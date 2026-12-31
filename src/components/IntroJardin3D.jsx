import React, { useRef, useMemo, useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

const DURACION_VUELO = 6.2;

/* ================== TEXTURAS DE RELIEVE PROCEDURALES (LÍNEAS PROFUNDAS) ================== */
function crearBumpCabello() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 256);

  // Surcos profundos y continuos estilo cabello esculpido en arcilla
  for (let i = 0; i < 64; i++) {
    const x = (i / 64) * 256;
    const grad = ctx.createLinearGradient(x - 3, 0, x + 3, 0);
    grad.addColorStop(0, "#1c1c1c");
    grad.addColorStop(0.5, "#f2f2f2");
    grad.addColorStop(1, "#1c1c1c");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    for (let y = 0; y <= 256; y += 16) {
      const wave = Math.sin((y / 256) * Math.PI * 2 + i * 0.45) * 4.5;
      if (y === 0) ctx.moveTo(x + wave, y);
      else ctx.lineTo(x + wave, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function crearBumpTela() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.14)";
    ctx.fillRect(0, y, 128, 1);
  }
  for (let x = 0; x < 128; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)";
    ctx.fillRect(x, 0, 1, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function crearBumpMadera() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 36; i++) {
    const x = (i / 36) * 128;
    ctx.strokeStyle = i % 2 === 0 ? "rgba(35,35,35,0.55)" : "rgba(225,225,225,0.45)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 4, 85, x - 4, 170, x, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  return tex;
}

const BUMP_CABELLO = crearBumpCabello();
const BUMP_TELA = crearBumpTela();
const BUMP_MADERA = crearBumpMadera();

/* ================== GENERADORES DE GEOMETRÍA ESCULPIDA ================== */
function crearTuboOrganico(puntos, radioFn, segTubular = 26, segRadial = 14, achatarN = 1, achatarB = 1) {
  const curve = new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p)));
  const frames = curve.computeFrenetFrames(segTubular, false);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segTubular; i++) {
    const u = i / segTubular;
    const P = curve.getPointAt(u);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const cap =
      u < 0.05
        ? Math.sin((u / 0.05) * (Math.PI / 2))
        : u > 0.95
        ? Math.sin(((1 - u) / 0.05) * (Math.PI / 2))
        : 1;
    const r = Math.max(0.0008, radioFn(u) * cap);

    for (let j = 0; j <= segRadial; j++) {
      const v = j / segRadial;
      const theta = v * Math.PI * 2;
      const cos = Math.cos(theta) * achatarN;
      const sin = Math.sin(theta) * achatarB;
      positions.push(
        P.x + r * (cos * N.x + sin * B.x),
        P.y + r * (cos * N.y + sin * B.y),
        P.z + r * (cos * N.z + sin * B.z)
      );
      uvs.push(v, u);
    }
  }

  const stride = segRadial + 1;
  for (let i = 0; i < segTubular; i++) {
    for (let j = 0; j < segRadial; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Cabeza anatómica estilizada con perfil suave (nariz redondeada, mejillas llenas, mandíbula limpia)
function evaluarPuntoCabeza(ux, uy, uz, esNovia) {
  const R = esNovia ? 0.222 : 0.236;
  let x = ux * R;
  let y = uy * R;
  let z = uz * R;

  // Proporción ovalada anatómica (nada de pelota)
  x *= 0.86;
  y *= esNovia ? 1.12 : 1.15;
  if (uz < 0 && uy > -0.15) {
    z *= 1.09;
  }

  // Frente ligeramente plana y sienes estilizadas
  if (uy > 0.25 && uz > 0.18) {
    z -= (uy - 0.25) * uz * 0.02;
  }
  const sienes =
    Math.exp(-Math.pow((uy - 0.15) / 0.3, 2)) *
    Math.exp(-Math.pow((Math.abs(ux) - 0.84) / 0.22, 2));
  x -= Math.sign(x) * sienes * 0.014;

  // Cuenca ocular y arco superciliar con profundidad
  if (uz > 0.42) {
    const cuenca =
      Math.exp(-Math.pow((Math.abs(ux) - 0.34) / 0.19, 2)) *
      Math.exp(-Math.pow((uy - 0.06) / 0.15, 2));
    z -= cuenca * 0.016 * uz;

    const arcoCeja =
      Math.exp(-Math.pow((Math.abs(ux) - 0.32) / 0.23, 2)) *
      Math.exp(-Math.pow((uy - 0.24) / 0.1, 2));
    z += arcoCeja * 0.013 * uz;
  }

  // Nariz redondeada y suave (sin pico afilado)
  if (uz > 0.42) {
    const puntaY = esNovia ? -0.055 : -0.075;
    const puente =
      Math.exp(-ux * ux * 20) *
      Math.exp(-Math.pow((uy - (puntaY + 0.09)) / 0.17, 2));
    const punta =
      Math.exp(-ux * ux * 15) *
      Math.exp(-Math.pow((uy - puntaY) / 0.125, 2));
    z += (puente * 0.016 + punta * (esNovia ? 0.027 : 0.029)) * Math.max(0, uz);
  }

  // Mejillas esculpidas y pómulos suaves
  if (uz > 0.12) {
    const mejilla =
      Math.exp(-Math.pow((Math.abs(ux) - 0.48) / 0.26, 2)) *
      Math.exp(-Math.pow((uy + 0.2) / 0.24, 2));
    z += mejilla * 0.023;
    x += Math.sign(x) * mejilla * 0.014;
  }

  // Labios y mentón definidos
  if (uz > 0.35) {
    const labios =
      Math.exp(-ux * ux * 14) *
      Math.exp(-Math.pow((uy + 0.37) / 0.11, 2));
    z += labios * 0.019;

    const menton =
      Math.exp(-ux * ux * 9) *
      Math.exp(-Math.pow((uy + 0.67) / 0.19, 2));
    z += menton * (esNovia ? 0.028 : 0.026);
    y -= menton * 0.012;
  }

  // Mandíbula afinada
  if (uy < -0.15) {
    const tJaw = Math.min(1, (-0.15 - uy) / 0.85);
    x *= 1 - tJaw * (esNovia ? 0.32 : 0.21);
  }
  if (uy < -0.52 && uz < 0.22) {
    y += (-0.52 - uy) * (0.22 - uz) * 0.055;
  }

  return [x, y, z];
}

function crearCabezaAnatomica(esNovia = false) {
  const geo = new THREE.SphereGeometry(1, 64, 52);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = evaluarPuntoCabeza(pos.getX(i), pos.getY(i), pos.getZ(i), esNovia);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Casco de cabello con surcos profundos y recorte LIMPIO (sin manchar barbilla ni cuello)
function crearCascoCabello(esNovia = false) {
  const geo = new THREE.SphereGeometry(1, 72, 56);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);
    let [x, y, z] = evaluarPuntoCabeza(ux, uy, uz, esNovia);

    // 1. Despejar frente, cara, mejillas, mandíbula y TODA la barbilla/cuello frontal
    const lineaFrente = (esNovia ? 0.44 : 0.38) - Math.abs(ux) * 0.28;
    const zonaCaraFrente =
      THREE.MathUtils.smoothstep(lineaFrente - uy, -0.05, 0.14) *
      THREE.MathUtils.smoothstep(uz - (0.14 - Math.pow(Math.abs(ux), 1.5) * 0.5), -0.08, 0.14);

    // Corte estricto debajo de las orejas/barbilla para que nunca salga pelo bajo el mentón
    const zonaBarbillaCuello = THREE.MathUtils.smoothstep(-0.28 - uy, -0.06, 0.14) * THREE.MathUtils.smoothstep(uz + 0.38, -0.1, 0.22);
    const zonaNucaBaja = THREE.MathUtils.smoothstep(-0.52 - uy, -0.06, 0.14);

    const despeje = Math.max(zonaCaraFrente, zonaBarbillaCuello, zonaNucaBaja);
    const mascaraPelo = Math.max(0, 1 - despeje);

    // 2. Surcos profundos esculpidos peinados hacia atrás
    const angulo = Math.atan2(ux, uy + 0.55);
    const surcoPrincipal = Math.sin(angulo * 22 + uz * 5.2) * 0.0085;
    const surcoSecundario = Math.cos(ux * 28 - uz * 6.5) * 0.0045;
    const surcos = (surcoPrincipal + surcoSecundario) * mascaraPelo;

    const grosorBase = esNovia ? 0.029 : 0.038;
    const copete = !esNovia && uy > 0.25 && uz > -0.12 ? (uy - 0.25) * 0.048 : 0;
    const desplazamiento = THREE.MathUtils.lerp(-0.032, grosorBase + copete, mascaraPelo) + surcos;

    x += ux * desplazamiento;
    y += uy * desplazamiento + mascaraPelo * (!esNovia ? 0.012 : 0.006);
    z += uz * desplazamiento;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Genera vestidos/trajes con sección ovalada y PLIEGUES PROFUNDOS opcionales
function crearLathePlisado(puntos2D, escalaX = 1, escalaZ = 1, pliegues = 0, profundidadPliegue = 0, segs = 56) {
  const v2 = puntos2D.map(([x, y]) => new THREE.Vector2(Math.max(0.001, x), y));
  const curve = new THREE.SplineCurve(v2);
  const sample = curve.getPoints(44).map((p) => new THREE.Vector2(Math.max(0.0005, p.x), p.y));
  const geo = new THREE.LatheGeometry(sample, segs);

  const pos = geo.attributes.position;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const rangoY = Math.max(0.001, maxY - minY);

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * escalaX;
    let y = pos.getY(i);
    let z = pos.getZ(i) * escalaZ;

    if (pliegues > 0) {
      const tAbajo = 1 - (y - minY) / rangoY; // más profundos hacia el vuelo de la falda
      const theta = Math.atan2(z, x);
      const onda =
        Math.sin(theta * pliegues) * 0.72 +
        Math.cos(theta * (pliegues * 0.5) + 0.6) * 0.28;
      const factor = 1 + onda * profundidadPliegue * Math.pow(tAbajo, 0.85);
      x *= factor;
      z *= factor;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Escote corazón drapeado continuo (sin dos bolas pegadas)
function crearCorsageCorazon() {
  const geo = crearLathePlisado(
    [
      [0.01, 0.77],
      [0.166, 0.785],
      [0.186, 0.91],
      [0.194, 1.01],
      [0.165, 1.065],
      [0.01, 1.07],
    ],
    1.07,
    0.88,
    0,
    0,
    56
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    if (z > 0.04 && y > 0.92) {
      // Escote corazón sutil en el centro y pliegues radiales finos
      const centro = Math.exp(-Math.pow(x / 0.055, 2));
      const alturaT = Math.max(0, (y - 0.92) / 0.15);
      y -= centro * 0.042 * alturaT;

      const angPliegue = Math.atan2(y - 0.95, x);
      const drapeado = Math.sin(angPliegue * 16) * 0.0055 * alturaT;
      z += drapeado + Math.exp(-Math.pow((Math.abs(x) - 0.075) / 0.065, 2)) * 0.016 * alturaT;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/* ================== MATERIALES CLAY MATE / SATINADO (SIN BRILLO PLÁSTICO) ================== */
const C = {
  // Jardín Clay con tonos más ricos y profundos
  pasto: new THREE.MeshStandardMaterial({ color: "#739E3B", roughness: 0.88, bumpMap: BUMP_TELA, bumpScale: 0.008 }),
  pastoBrote: new THREE.MeshStandardMaterial({ color: "#88B544", roughness: 0.72 }),
  hojaArbolBase: new THREE.MeshStandardMaterial({ color: "#6A9930", roughness: 0.78 }),
  hojaArbolRelieve: new THREE.MeshStandardMaterial({ color: "#86B840", roughness: 0.72 }),
  setoJardin: new THREE.MeshStandardMaterial({ color: "#527F2B", roughness: 0.82 }),
  tronco: new THREE.MeshStandardMaterial({ color: "#6E4730", roughness: 0.86, bumpMap: BUMP_MADERA, bumpScale: 0.025 }),
  adoquin1: new THREE.MeshStandardMaterial({ color: "#C9B8A7", roughness: 0.84 }),
  adoquin2: new THREE.MeshStandardMaterial({ color: "#B6A391", roughness: 0.88 }),
  adoquinBase: new THREE.MeshStandardMaterial({ color: "#8F7D6D", roughness: 0.92 }),
  florPetaloRosa: new THREE.MeshStandardMaterial({ color: "#EF6588", roughness: 0.68 }),
  florPetaloCoral: new THREE.MeshStandardMaterial({ color: "#E0456B", roughness: 0.68 }),
  florCentro: new THREE.MeshStandardMaterial({ color: "#F7B232", roughness: 0.62 }),
  hojaFlor: new THREE.MeshStandardMaterial({ color: "#4E7E24", roughness: 0.76 }),
  maderaArco: new THREE.MeshStandardMaterial({ color: "#B98153", roughness: 0.76, bumpMap: BUMP_MADERA, bumpScale: 0.024 }),
  telaArco: new THREE.MeshPhysicalMaterial({ color: "#FFFBF5", roughness: 0.74, sheen: 0.4, sheenColor: "#FFFFFF", transparent: true, opacity: 0.86, side: THREE.DoubleSide }),
  pedestal: new THREE.MeshStandardMaterial({ color: "#F2EAE0", roughness: 0.72 }),
  sombrillaTela: new THREE.MeshStandardMaterial({ color: "#FAF7F2", roughness: 0.76, bumpMap: BUMP_TELA, bumpScale: 0.008 }),
  sillaBlanca: new THREE.MeshStandardMaterial({ color: "#FAF5ED", roughness: 0.62 }),
  cojin: new THREE.MeshStandardMaterial({ color: "#E5D3BE", roughness: 0.82, bumpMap: BUMP_TELA, bumpScale: 0.01 }),
  alfombra: new THREE.MeshStandardMaterial({ color: "#FBF7F0", roughness: 0.85, bumpMap: BUMP_TELA, bumpScale: 0.01 }),
  dorado: new THREE.MeshStandardMaterial({ color: "#DFB054", roughness: 0.34, metalness: 0.65 }),
  cable: new THREE.MeshBasicMaterial({ color: "#3A2C22" }),
  foquito: new THREE.MeshStandardMaterial({ color: "#FFF6D9", emissive: "#FFB84D", emissiveIntensity: 2.2 }),
  nube: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.92 }),

  // Materiales de los Novios (arcilla mate suave estilo Pixar/Blender — CERO plástico mojado)
  pielNovios: new THREE.MeshPhysicalMaterial({
    color: "#E9AE8F",
    roughness: 0.74,
    sheen: 0.3,
    sheenColor: "#FFDCC8",
    sheenRoughness: 0.8,
  }),
  pielMedia: new THREE.MeshPhysicalMaterial({ color: "#DC9B7B", roughness: 0.76, sheen: 0.25, sheenColor: "#F5C6AB" }),
  rubor: new THREE.MeshStandardMaterial({ color: "#DF756D", roughness: 0.88, transparent: true, opacity: 0.44 }),
  cabelloCastano: new THREE.MeshStandardMaterial({
    color: "#5D3B26",
    roughness: 0.76,
    bumpMap: BUMP_CABELLO,
    bumpScale: 0.032,
  }),
  cabelloCastanoLuz: new THREE.MeshStandardMaterial({
    color: "#6C462E",
    roughness: 0.72,
    bumpMap: BUMP_CABELLO,
    bumpScale: 0.028,
  }),
  ojoClay: new THREE.MeshPhysicalMaterial({ color: "#1E1714", roughness: 0.16, clearcoat: 0.9 }),
  brilloOjo: new THREE.MeshBasicMaterial({ color: "#FFFFFF" }),
  sonrisa: new THREE.MeshStandardMaterial({ color: "#B85D55", roughness: 0.68 }),
  dientes: new THREE.MeshStandardMaterial({ color: "#FFFDFB", roughness: 0.35 }),
  trajeNegro: new THREE.MeshPhysicalMaterial({
    color: "#1B1C20",
    roughness: 0.82,
    sheen: 0.32,
    sheenColor: "#464954",
    sheenRoughness: 0.7,
    bumpMap: BUMP_TELA,
    bumpScale: 0.012,
  }),
  solapaNegra: new THREE.MeshPhysicalMaterial({
    color: "#111216",
    roughness: 0.46,
    sheen: 0.28,
    sheenColor: "#3A3D47",
  }),
  camisaBlanca: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.62, bumpMap: BUMP_TELA, bumpScale: 0.008 }),
  vestidoNovia: new THREE.MeshPhysicalMaterial({
    color: "#FAFBFD",
    roughness: 0.7,
    sheen: 0.45,
    sheenColor: "#FFFFFF",
    sheenRoughness: 0.65,
    bumpMap: BUMP_TELA,
    bumpScale: 0.01,
  }),
  cinturonVestido: new THREE.MeshStandardMaterial({ color: "#E4ECEE", roughness: 0.55 }),
  veloNovia: new THREE.MeshPhysicalMaterial({
    color: "#F9FCFF",
    transparent: true,
    opacity: 0.78,
    roughness: 0.65,
    side: THREE.DoubleSide,
  }),
  perla: new THREE.MeshPhysicalMaterial({ color: "#FFFDF8", roughness: 0.2, clearcoat: 0.85 }),
  florAzulChongo: new THREE.MeshStandardMaterial({ color: "#AEE3F2", roughness: 0.62 }),
  zapato: new THREE.MeshStandardMaterial({ color: "#151518", roughness: 0.42 }),
  rosaBlanca: new THREE.MeshStandardMaterial({ color: "#FFFDF9", roughness: 0.66 }),
};

/* ================== MANOS ESCULPIDAS SUAVES ================== */
function ManoEsculpida({ position, rotation = [0, 0, 0], scale = 1, espejo = false }) {
  const dedos = useMemo(() => {
    const s = espejo ? -1 : 1;
    const specs = [
      { pts: [[0.02 * s, 0.012, 0.01], [0.052 * s, 0.04, 0.022], [0.072 * s, 0.064, 0.026]], r: 0.0175 },
      { pts: [[0.028 * s, 0.03, 0], [0.034 * s, 0.072, 0.014], [0.035 * s, 0.106, 0.028]], r: 0.0165 },
      { pts: [[0.008 * s, 0.034, 0], [0.01 * s, 0.08, 0.016], [0.01 * s, 0.116, 0.03]], r: 0.017 },
      { pts: [[-0.013 * s, 0.031, 0], [-0.015 * s, 0.073, 0.015], [-0.016 * s, 0.105, 0.028]], r: 0.016 },
      { pts: [[-0.03 * s, 0.022, 0], [-0.035 * s, 0.058, 0.014], [-0.038 * s, 0.086, 0.025]], r: 0.0145 },
    ];
    return specs.map((d) => crearTuboOrganico(d.pts, (u) => d.r * (1 - u * 0.18), 12, 10, 1, 0.9));
  }, [espejo]);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={C.pielNovios} scale={[1.08, 1.12, 0.62]} castShadow>
        <sphereGeometry args={[0.047, 18, 18]} />
      </mesh>
      {dedos.map((geo, idx) => (
        <mesh key={idx} geometry={geo} material={C.pielNovios} castShadow />
      ))}
    </group>
  );
}

/* ================== VELO FLUIDO CON PLIEGUES ================== */
function VeloEsculpido() {
  const meshRef = useRef();
  const { geo, basePos } = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.4, 1.32, 18, 28);
    const p = g.attributes.position;
    const orig = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const normY = (0.66 - y) / 1.32;
      const nx = x * (0.4 + normY * 0.85);
      const pliegue = Math.cos((x / 0.2) * Math.PI * 2.0) * 0.024 * (0.35 + normY);
      const curva = -Math.pow(nx * 1.45, 2) * 0.34 + pliegue - normY * 0.06;
      p.setXYZ(i, nx, y - 0.62, curva);
      orig[i * 3] = nx;
      orig[i * 3 + 1] = y - 0.62;
      orig[i * 3 + 2] = curva;
    }
    g.computeVertexNormals();
    return { geo: g, basePos: orig };
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!meshRef.current) return;
    const p = meshRef.current.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const bx = basePos[i * 3];
      const by = basePos[i * 3 + 1];
      const bz = basePos[i * 3 + 2];
      const abajo = Math.max(0, -by / 1.28);
      p.setXYZ(
        i,
        bx + Math.cos(t * 1.7 - by * 2.4) * 0.015 * abajo,
        by,
        bz + Math.sin(t * 2.2 - by * 3.1 + bx * 2.0) * 0.03 * abajo
      );
    }
    p.needsUpdate = true;
    meshRef.current.geometry.computeVertexNormals();
  });

  return <mesh ref={meshRef} geometry={geo} material={C.veloNovia} castShadow />;
}

/* ================== PAREJA DE NOVIOS DETALLADA (TRAJE NEGRO + CABELLO CASTAÑO IGUAL) ================== */
function ParejaNoviosEsculpidos() {
  const parejaRef = useRef();
  const cabezaNovioRef = useRef();
  const cabezaNoviaRef = useRef();
  const ojosNovioRef = useRef();
  const ojosNoviaRef = useRef();
  const brazoNoviaRef = useRef();
  const brazoNovioRef = useRef();
  const mechonesCaraRef = useRef();

  const geos = useMemo(() => {
    const cabezaNovio = crearCabezaAnatomica(false);
    const cabezaNovia = crearCabezaAnatomica(true);
    const cascoNovio = crearCascoCabello(false);
    const cascoNovia = crearCascoCabello(true);

    const cejaIzq = crearTuboOrganico(
      [[-0.104, 0.072, 0.214], [-0.072, 0.086, 0.226], [-0.04, 0.078, 0.223]],
      () => 0.0155, 12, 10, 1.0, 0.62
    );
    const cejaDer = crearTuboOrganico(
      [[0.04, 0.078, 0.223], [0.072, 0.086, 0.226], [0.104, 0.072, 0.214]],
      () => 0.0155, 12, 10, 1.0, 0.62
    );

    // Mechones profundos y escalonados para el Novio (peinado hacia atrás estilo SVG)
    const mechonesNovio = [
      [[0.1, 0.16, 0.185], [0.02, 0.285, 0.15], [-0.06, 0.305, 0.0], [-0.06, 0.22, -0.21]],
      [[-0.03, 0.175, 0.195], [-0.09, 0.285, 0.09], [-0.12, 0.265, -0.09], [-0.08, 0.16, -0.24]],
      [[0.06, 0.18, 0.175], [0.095, 0.295, 0.08], [0.095, 0.265, -0.1], [0.07, 0.16, -0.24]],
      [[0.01, 0.22, 0.195], [0.01, 0.305, 0.05], [0.0, 0.255, -0.16]],
      [[-0.145, 0.13, 0.14], [-0.215, 0.17, 0.01], [-0.21, 0.105, -0.16], [-0.12, -0.01, -0.24]],
      [[0.145, 0.13, 0.14], [0.215, 0.17, 0.01], [0.21, 0.105, -0.16], [0.12, -0.01, -0.24]],
      // Patillas cortas bien delineadas
      [[-0.188, 0.06, 0.065], [-0.2, -0.015, 0.05], [-0.192, -0.075, 0.03]],
      [[0.188, 0.06, 0.065], [0.2, -0.015, 0.05], [0.192, -0.075, 0.03]],
    ].map((pts, idx) =>
      crearTuboOrganico(
        pts,
        (u) => (idx >= 6 ? 0.023 : 0.049) * (0.68 + Math.sin(u * Math.PI) * 0.48),
        24, 12, 1.28, 0.58
      )
    );

    // Mechones profundos y chongo trenzado de la Novia
    const mechonesNoviaCorona = [
      [[-0.02, 0.2, 0.16], [-0.085, 0.245, 0.01], [-0.095, 0.15, -0.18], [-0.045, -0.02, -0.25]],
      [[0.02, 0.2, 0.16], [0.085, 0.245, 0.01], [0.095, 0.15, -0.18], [0.045, -0.02, -0.25]],
      [[-0.11, 0.16, 0.13], [-0.195, 0.15, -0.03], [-0.18, 0.02, -0.19], [-0.07, -0.06, -0.25]],
      [[0.11, 0.16, 0.13], [0.195, 0.15, -0.03], [0.18, 0.02, -0.19], [0.07, -0.06, -0.25]],
    ].map((pts) =>
      crearTuboOrganico(pts, (u) => 0.046 * (0.72 + Math.sin(u * Math.PI) * 0.42), 24, 12, 1.3, 0.55)
    );

    const mechonNoviaDer = crearTuboOrganico(
      [[0.04, 0.175, 0.175], [0.15, 0.105, 0.165], [0.18, -0.02, 0.125], [0.145, -0.135, 0.08]],
      (u) => 0.031 * (1 - u * 0.55), 22, 10, 1.25, 0.52
    );
    const mechonNoviaIzq = crearTuboOrganico(
      [[-0.04, 0.175, 0.175], [-0.15, 0.105, 0.165], [-0.18, -0.02, 0.125], [-0.145, -0.135, 0.08]],
      (u) => 0.031 * (1 - u * 0.55), 22, 10, 1.25, 0.52
    );
    const mechonSueltoNuca = crearTuboOrganico(
      [[0.05, -0.08, -0.22], [0.085, -0.155, -0.21], [0.1, -0.225, -0.18]],
      (u) => 0.018 * (1 - u * 0.7), 14, 8
    );

    const ptsChongo = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const a = t * Math.PI * 2.7;
      const r = 0.092 - t * 0.036;
      ptsChongo.push([Math.cos(a) * r, -0.075 + Math.sin(a) * r, -0.268 - t * 0.042]);
    }
    const chongoNovia = crearTuboOrganico(ptsChongo, () => 0.055, 34, 12);

    // Saco NEGRO con caída sastre, cuello, solapas y moño detallados
    const sacoNovio = crearLathePlisado(
      [
        [0.01, 0.51],
        [0.215, 0.525],
        [0.194, 0.73],
        [0.186, 0.94],
        [0.22, 1.13],
        [0.158, 1.24],
        [0.065, 1.265],
      ],
      1.1,
      0.84,
      6,
      0.018,
      48
    );
    const pantalonNovio = crearLathePlisado(
      [
        [0.01, 0.04],
        [0.075, 0.05],
        [0.084, 0.3],
        [0.094, 0.56],
        [0.01, 0.58],
      ],
      1.0,
      0.95,
      0,
      0,
      26
    );
    const solapaIzq = crearTuboOrganico(
      [[-0.072, 1.245, 0.118], [-0.104, 1.11, 0.162], [-0.02, 0.945, 0.172]],
      (u) => 0.032 * (0.78 + Math.sin(u * Math.PI) * 0.4), 18, 10, 1.45, 0.38
    );
    const solapaDer = crearTuboOrganico(
      [[0.072, 1.245, 0.118], [0.104, 1.11, 0.162], [0.02, 0.945, 0.172]],
      (u) => 0.032 * (0.78 + Math.sin(u * Math.PI) * 0.4), 18, 10, 1.45, 0.38
    );
    const monoIzq = crearTuboOrganico(
      [[0, 1.205, 0.164], [-0.048, 1.224, 0.178], [-0.058, 1.188, 0.178], [0, 1.202, 0.164]],
      () => 0.022, 16, 10, 1.25, 0.52
    );
    const monoDer = crearTuboOrganico(
      [[0, 1.205, 0.164], [0.048, 1.224, 0.178], [0.058, 1.188, 0.178], [0, 1.202, 0.164]],
      () => 0.022, 16, 10, 1.25, 0.52
    );

    // Vestido de la novia con PLIEGUES PROFUNDOS en la falda y escote corazón drapeado
    const faldaNovia = crearLathePlisado(
      [
        [0.01, 0.01],
        [0.45, 0.02],
        [0.35, 0.28],
        [0.24, 0.56],
        [0.166, 0.78],
        [0.175, 0.81],
        [0.01, 0.82],
      ],
      1.05,
      0.94,
      14,
      0.048,
      64
    );
    const corsageNovia = crearCorsageCorazon();
    const torsoPielNovia = crearLathePlisado(
      [
        [0.01, 0.99],
        [0.158, 1.02],
        [0.154, 1.135],
        [0.086, 1.22],
        [0.078, 1.335],
        [0.01, 1.35],
      ],
      1.04,
      0.86,
      0,
      0,
      36
    );

    // Brazos curvos embebidos dentro de los hombros (sin cortes ni extremos planos visibles)
    const brazoNoviaFrente = crearTuboOrganico(
      [[0.27, 1.1, 0.06], [0.27, 0.98, 0.18], [0.19, 0.89, 0.25], [0.06, 0.96, 0.235], [-0.045, 1.07, 0.19]],
      (u) => 0.052 - u * 0.008, 28, 14
    );
    const brazoNoviaAtras = crearTuboOrganico(
      [[0.2, 1.1, -0.08], [0.15, 0.99, -0.15], [0.04, 0.96, -0.175], [-0.08, 0.97, -0.14]],
      (u) => 0.048 - u * 0.007, 20, 12
    );
    const mangaNovioFrente = crearTuboOrganico(
      [[-0.28, 1.15, 0.06], [-0.3, 1.0, 0.19], [-0.21, 0.87, 0.255], [-0.06, 0.83, 0.24], [0.06, 0.83, 0.215]],
      (u) => 0.068 - u * 0.009, 28, 14
    );
    const mangaNovioEspalda = crearTuboOrganico(
      [[-0.18, 1.15, -0.09], [-0.04, 0.98, -0.19], [0.19, 0.89, -0.17], [0.34, 0.87, -0.04]],
      (u) => 0.064 - u * 0.008, 24, 14
    );

    return {
      cabezaNovio, cabezaNovia, cascoNovio, cascoNovia, cejaIzq, cejaDer,
      mechonesNovio, mechonesNoviaCorona, mechonNoviaDer, mechonNoviaIzq, mechonSueltoNuca, chongoNovia,
      sacoNovio, pantalonNovio, solapaIzq, solapaDer, monoIzq, monoDer,
      faldaNovia, corsageNovia, torsoPielNovia,
      brazoNoviaFrente, brazoNoviaAtras, mangaNovioFrente, mangaNovioEspalda,
    };
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (parejaRef.current) {
      parejaRef.current.rotation.y = Math.sin(t * 0.85) * 0.085;
      parejaRef.current.rotation.z = Math.sin(t * 1.1) * 0.02;
      parejaRef.current.position.y = 0.1 + Math.sin(t * 2.0) * 0.012;
    }

    const caricia = (Math.sin(t * 1.35) + 1) * 0.5;
    if (cabezaNovioRef.current) {
      cabezaNovioRef.current.rotation.x = 0.11 + caricia * 0.055;
      cabezaNovioRef.current.rotation.z = -0.03 - caricia * 0.02;
    }
    if (cabezaNoviaRef.current) {
      cabezaNoviaRef.current.rotation.x = -0.22 - caricia * 0.05;
      cabezaNoviaRef.current.rotation.z = 0.035 + caricia * 0.02;
    }

    const ciclo = t % 3.4;
    const blink = ciclo > 3.12 && ciclo < 3.28 ? Math.max(0.08, Math.abs(ciclo - 3.2) / 0.08) : 1;
    if (ojosNovioRef.current) ojosNovioRef.current.scale.y = blink;
    if (ojosNoviaRef.current) {
      ojosNoviaRef.current.scale.y = caricia > 0.72 ? THREE.MathUtils.lerp(blink, 0.2, 0.6) : blink;
    }

    if (brazoNoviaRef.current) brazoNoviaRef.current.position.y = Math.sin(t * 2.0) * 0.007;
    if (brazoNovioRef.current) brazoNovioRef.current.rotation.y = Math.sin(t * 1.5) * 0.02;
    if (mechonesCaraRef.current) mechonesCaraRef.current.rotation.z = Math.sin(t * 2.2) * 0.032;
  });

  return (
    <group ref={parejaRef} position={[0, 0.1, 0.12]} scale={1.12}>
      {/* ==================== NOVIO (Traje NEGRO · Cabello castaño profundo) ==================== */}
      <group position={[-0.238, 0, 0]} rotation={[0, 1.02, 0]}>
        <mesh position={[-0.085, 0.038, 0.03]} scale={[1, 0.7, 1.45]} material={C.zapato} castShadow>
          <sphereGeometry args={[0.078, 18, 18]} />
        </mesh>
        <mesh position={[0.085, 0.038, 0.03]} scale={[1, 0.7, 1.45]} material={C.zapato} castShadow>
          <sphereGeometry args={[0.078, 18, 18]} />
        </mesh>
        <mesh position={[-0.082, 0, 0]} geometry={geos.pantalonNovio} material={C.trajeNegro} castShadow />
        <mesh position={[0.082, 0, 0]} geometry={geos.pantalonNovio} material={C.trajeNegro} castShadow />

        {/* Saco negro con solapas satinadas, pañuelo blanco, botones y moño */}
        <mesh geometry={geos.sacoNovio} material={C.trajeNegro} castShadow receiveShadow />
        <mesh position={[0, 1.13, 0.038]} scale={[0.74, 1, 0.88]} material={C.camisaBlanca}>
          <sphereGeometry args={[0.155, 20, 20]} />
        </mesh>
        <mesh geometry={geos.solapaIzq} material={C.solapaNegra} castShadow />
        <mesh geometry={geos.solapaDer} material={C.solapaNegra} castShadow />
        {/* Botones del saco */}
        <mesh position={[0, 0.89, 0.174]} material={C.solapaNegra}><sphereGeometry args={[0.012, 10, 10]} /></mesh>
        <mesh position={[0, 0.78, 0.171]} material={C.solapaNegra}><sphereGeometry args={[0.012, 10, 10]} /></mesh>
        {/* Pañuelo blanco en el bolsillo */}
        <mesh position={[0.1, 1.045, 0.155]} rotation={[0, 0.35, -0.22]} material={C.camisaBlanca}>
          <boxGeometry args={[0.045, 0.02, 0.012]} />
        </mesh>
        {/* Moño */}
        <mesh geometry={geos.monoIzq} material={C.solapaNegra} castShadow />
        <mesh geometry={geos.monoDer} material={C.solapaNegra} castShadow />
        <mesh position={[0, 1.204, 0.178]} material={C.solapaNegra}>
          <sphereGeometry args={[0.022, 12, 12]} />
        </mesh>

        {/* Cuello */}
        <mesh position={[0, 1.31, 0.005]} material={C.pielNovios}>
          <cylinderGeometry args={[0.09, 0.104, 0.17, 22]} />
        </mesh>

        {/* Cabeza anatómica del Novio */}
        <group ref={cabezaNovioRef} position={[0, 1.545, 0.02]}>
          <mesh geometry={geos.cabezaNovio} material={C.pielNovios} castShadow />
          <mesh geometry={geos.cascoNovio} material={C.cabelloCastano} castShadow />
          {geos.mechonesNovio.map((g, i) => (
            <mesh key={i} geometry={g} material={i % 2 === 0 ? C.cabelloCastanoLuz : C.cabelloCastano} castShadow />
          ))}

          <mesh position={[-0.2, -0.015, -0.01]} rotation={[0, -0.22, 0]} scale={[0.42, 0.85, 0.62]} material={C.pielNovios} castShadow>
            <sphereGeometry args={[0.066, 16, 16]} />
          </mesh>
          <mesh position={[0.2, -0.015, -0.01]} rotation={[0, 0.22, 0]} scale={[0.42, 0.85, 0.62]} material={C.pielNovios} castShadow>
            <sphereGeometry args={[0.066, 16, 16]} />
          </mesh>

          <mesh position={[-0.115, -0.055, 0.194]} scale={[1.15, 0.72, 0.3]} material={C.rubor}>
            <sphereGeometry args={[0.046, 14, 14]} />
          </mesh>
          <mesh position={[0.115, -0.055, 0.194]} scale={[1.15, 0.72, 0.3]} material={C.rubor}>
            <sphereGeometry args={[0.046, 14, 14]} />
          </mesh>

          <group ref={ojosNovioRef} position={[0, 0.022, 0.221]}>
            <mesh position={[-0.072, 0, 0]} scale={[0.78, 1.15, 0.52]} material={C.ojoClay}>
              <sphereGeometry args={[0.024, 16, 16]} />
            </mesh>
            <mesh position={[0.072, 0, 0]} scale={[0.78, 1.15, 0.52]} material={C.ojoClay}>
              <sphereGeometry args={[0.024, 16, 16]} />
            </mesh>
            <mesh position={[-0.066, 0.008, 0.012]} material={C.brilloOjo}>
              <sphereGeometry args={[0.0055, 8, 8]} />
            </mesh>
            <mesh position={[0.078, 0.008, 0.012]} material={C.brilloOjo}>
              <sphereGeometry args={[0.0055, 8, 8]} />
            </mesh>
          </group>
          <mesh geometry={geos.cejaIzq} material={C.cabelloCastano} />
          <mesh geometry={geos.cejaDer} material={C.cabelloCastano} />
          <mesh position={[0, -0.095, 0.224]} rotation={[0.18, 0, Math.PI]} material={C.sonrisa}>
            <torusGeometry args={[0.04, 0.008, 10, 20, Math.PI * 0.85]} />
          </mesh>
          <mesh position={[0, -0.101, 0.227]} scale={[1.3, 0.4, 0.32]} material={C.dientes}>
            <sphereGeometry args={[0.019, 12, 12]} />
          </mesh>
        </group>
      </group>

      {/* ==================== NOVIA (Vestido plisado + Escote corazón continuo + Chongo limpio) ==================== */}
      <group position={[0.238, 0, 0.01]} rotation={[0, -1.04, 0]}>
        <mesh geometry={geos.faldaNovia} material={C.vestidoNovia} castShadow receiveShadow />
        <mesh geometry={geos.corsageNovia} material={C.vestidoNovia} castShadow receiveShadow />
        <mesh geometry={geos.torsoPielNovia} material={C.pielNovios} castShadow />

        {/* Cinturón delicado separando corsage y falda plisada */}
        <mesh position={[0, 0.805, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.05, 0.9, 1]} material={C.cinturonVestido}>
          <torusGeometry args={[0.172, 0.012, 12, 36]} />
        </mesh>

        {/* Collar de oro bien apoyado sobre la clavícula con perla */}
        <mesh position={[0, 1.18, 0.015]} rotation={[Math.PI / 2 + 0.25, 0, 0]} scale={[1.05, 0.92, 1]} material={C.dorado}>
          <torusGeometry args={[0.102, 0.0055, 10, 32]} />
        </mesh>
        <mesh position={[0, 1.125, 0.125]} scale={[0.85, 1.18, 0.85]} material={C.perla}>
          <sphereGeometry args={[0.02, 14, 14]} />
        </mesh>

        {/* Cabeza anatómica limpia de la Novia */}
        <group ref={cabezaNoviaRef} position={[0, 1.455, 0.018]}>
          <mesh geometry={geos.cabezaNovia} material={C.pielNovios} castShadow />
          <mesh geometry={geos.cascoNovia} material={C.cabelloCastano} castShadow />
          {geos.mechonesNoviaCorona.map((g, i) => (
            <mesh key={i} geometry={g} material={i % 2 === 0 ? C.cabelloCastanoLuz : C.cabelloCastano} castShadow />
          ))}

          <group ref={mechonesCaraRef}>
            <mesh geometry={geos.mechonNoviaDer} material={C.cabelloCastanoLuz} castShadow />
            <mesh geometry={geos.mechonNoviaIzq} material={C.cabelloCastanoLuz} castShadow />
          </group>
          <mesh geometry={geos.mechonSueltoNuca} material={C.cabelloCastano} />
          <mesh geometry={geos.chongoNovia} material={C.cabelloCastano} castShadow />

          {/* Orejas + aretes de oro y perla */}
          {[-1, 1].map((lado) => (
            <group key={lado} position={[lado * 0.192, -0.018, -0.01]}>
              <mesh rotation={[0, lado * 0.22, 0]} scale={[0.42, 0.82, 0.6]} material={C.pielNovios}>
                <sphereGeometry args={[0.062, 16, 16]} />
              </mesh>
              <mesh position={[lado * 0.008, -0.048, 0.01]} material={C.dorado}>
                <cylinderGeometry args={[0.004, 0.004, 0.038, 8]} />
              </mesh>
              <mesh position={[lado * 0.008, -0.075, 0.01]} scale={[0.82, 1.2, 0.82]} material={C.perla}>
                <sphereGeometry args={[0.016, 12, 12]} />
              </mesh>
            </group>
          ))}

          <mesh position={[-0.108, -0.05, 0.184]} scale={[1.15, 0.72, 0.3]} material={C.rubor}>
            <sphereGeometry args={[0.044, 14, 14]} />
          </mesh>
          <mesh position={[0.108, -0.05, 0.184]} scale={[1.15, 0.72, 0.3]} material={C.rubor}>
            <sphereGeometry args={[0.044, 14, 14]} />
          </mesh>

          <group ref={ojosNoviaRef} position={[0, 0.018, 0.211]}>
            <mesh position={[-0.068, 0, 0]} scale={[0.76, 1.1, 0.52]} material={C.ojoClay}>
              <sphereGeometry args={[0.022, 16, 16]} />
            </mesh>
            <mesh position={[0.068, 0, 0]} scale={[0.76, 1.1, 0.52]} material={C.ojoClay}>
              <sphereGeometry args={[0.022, 16, 16]} />
            </mesh>
            <mesh position={[-0.062, 0.007, 0.011]} material={C.brilloOjo}>
              <sphereGeometry args={[0.005, 8, 8]} />
            </mesh>
            <mesh position={[0.074, 0.007, 0.011]} material={C.brilloOjo}>
              <sphereGeometry args={[0.005, 8, 8]} />
            </mesh>
          </group>
          <mesh geometry={geos.cejaIzq} scale={0.92} material={C.cabelloCastano} />
          <mesh geometry={geos.cejaDer} scale={0.92} material={C.cabelloCastano} />
          <mesh position={[0, -0.088, 0.213]} rotation={[0.18, 0, Math.PI]} material={C.sonrisa}>
            <torusGeometry args={[0.036, 0.0078, 10, 20, Math.PI * 0.85]} />
          </mesh>

          {/* Florecitas azul cielo sobre el chongo */}
          {[
            [0, 0.024, -0.252],
            [-0.044, 0.014, -0.248],
            [0.044, 0.014, -0.248],
            [0.018, 0.042, -0.238],
          ].map((fp, idx) => (
            <group key={idx} position={fp}>
              <mesh material={C.florAzulChongo} castShadow>
                <sphereGeometry args={[0.024, 12, 12]} />
              </mesh>
              <mesh position={[0, 0, -0.015]} material={C.cinturonVestido}>
                <sphereGeometry args={[0.013, 10, 10]} />
              </mesh>
            </group>
          ))}

          <group position={[0, -0.08, -0.24]}>
            <VeloEsculpido />
          </group>
        </group>
      </group>

      {/* ==================== BRAZOS Y HOMBROS INTEGRADOS ABRAZÁNDOSE ==================== */}
      <group ref={brazoNoviaRef}>
        {/* Hombros suavizados sin cortes */}
        <mesh position={[0.275, 1.095, 0.085]} material={C.pielNovios} castShadow>
          <sphereGeometry args={[0.058, 16, 16]} />
        </mesh>
        <mesh geometry={geos.brazoNoviaFrente} material={C.pielNovios} castShadow />
        <ManoEsculpida position={[-0.06, 1.09, 0.188]} rotation={[0.18, 0.36, 0.52]} scale={0.86} />
        <mesh geometry={geos.brazoNoviaAtras} material={C.pielNovios} castShadow />
      </group>

      <group ref={brazoNovioRef}>
        {/* Hombro negro redondeado integrado */}
        <mesh position={[-0.285, 1.145, 0.085]} material={C.trajeNegro} castShadow>
          <sphereGeometry args={[0.075, 18, 18]} />
        </mesh>
        <mesh geometry={geos.mangaNovioFrente} material={C.trajeNegro} castShadow />
        <mesh position={[0.068, 0.83, 0.214]} rotation={[0.1, 0.2, -1.45]} material={C.camisaBlanca} castShadow>
          <cylinderGeometry args={[0.052, 0.054, 0.046, 18]} />
        </mesh>
        <ManoEsculpida position={[0.12, 0.828, 0.208]} rotation={[0.12, -0.3, -1.48]} scale={0.94} espejo />

        <mesh geometry={geos.mangaNovioEspalda} material={C.trajeNegro} castShadow />
        <ManoEsculpida position={[0.355, 0.868, -0.02]} rotation={[0, -1.35, -1.5]} scale={0.86} />
      </group>
    </group>
  );
}

/* ================== JARDÍN DETALLADO (ARCO DRAPEADO, LUCES, INVITADOS VISIBLES, SIN CASA) ================== */
function MechonPasto({ position, escala = 1, rotY = 0 }) {
  return (
    <group position={position} scale={escala} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.16, 0]} material={C.pastoBrote} castShadow>
        <capsuleGeometry args={[0.045, 0.24, 8, 12]} />
      </mesh>
      <mesh position={[-0.08, 0.12, 0.02]} rotation={[0, 0, 0.42]} material={C.pastoBrote} castShadow>
        <capsuleGeometry args={[0.04, 0.18, 8, 12]} />
      </mesh>
      <mesh position={[0.08, 0.12, -0.02]} rotation={[0, 0, -0.42]} material={C.pastoBrote} castShadow>
        <capsuleGeometry args={[0.04, 0.18, 8, 12]} />
      </mesh>
    </group>
  );
}

function FlorChunky({ position, escala = 1, variante = 0 }) {
  const matPetalo = variante % 2 === 0 ? C.florPetaloRosa : C.florPetaloCoral;
  return (
    <group position={position} scale={escala}>
      <mesh position={[0, 0.05, 0]} scale={[1, 0.7, 1]} material={C.florCentro} castShadow>
        <sphereGeometry args={[0.058, 12, 12]} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.078, 0.035, Math.sin(a) * 0.078]}
            rotation={[0, -a, 0]}
            scale={[1.28, 0.56, 0.84]}
            material={matPetalo}
            castShadow
          >
            <sphereGeometry args={[0.054, 12, 12]} />
          </mesh>
        );
      })}
    </group>
  );
}

function MacizoFlores({ position, rotY = 0, escala = 1 }) {
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={escala}>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.16, 0.04, Math.sin(a) * 0.16]}
            rotation={[0.2, -a, 0]}
            scale={[1.4, 0.35, 0.85]}
            material={C.hojaFlor}
            castShadow
          >
            <sphereGeometry args={[0.11, 10, 10]} />
          </mesh>
        );
      })}
      <FlorChunky position={[0, 0.11, 0]} escala={1.08} variante={0} />
      <FlorChunky position={[-0.14, 0.07, 0.08]} escala={0.88} variante={1} />
      <FlorChunky position={[0.14, 0.07, 0.06]} escala={0.9} variante={0} />
      <FlorChunky position={[0.02, 0.07, -0.13]} escala={0.84} variante={1} />
    </group>
  );
}

function SetoFloral({ position, escala = 1 }) {
  return (
    <group position={position} scale={escala}>
      <mesh position={[0, 0.52, 0]} scale={[1.35, 0.88, 0.95]} material={C.setoJardin} castShadow receiveShadow>
        <sphereGeometry args={[0.72, 20, 20]} />
      </mesh>
      <mesh position={[-0.55, 0.42, 0.1]} scale={[1.05, 0.85, 0.9]} material={C.hojaArbolBase} castShadow>
        <sphereGeometry args={[0.56, 18, 18]} />
      </mesh>
      <mesh position={[0.55, 0.44, 0.08]} scale={[1.1, 0.85, 0.9]} material={C.hojaArbolRelieve} castShadow>
        <sphereGeometry args={[0.54, 18, 18]} />
      </mesh>
    </group>
  );
}

function BolaFollajeChunky({ position, radio = 0.75 }) {
  const hojitas = useMemo(() => {
    const arr = [];
    const n = 20;
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 1.15;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = i * 2.39996;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const normal = new THREE.Vector3(x, y, z).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
      arr.push({ pos: [x * radio * 0.96, y * radio * 0.92, z * radio * 0.96], quat });
    }
    return arr;
  }, [radio]);

  return (
    <group position={position}>
      <mesh scale={[1.08, 0.88, 1.08]} material={C.hojaArbolBase} castShadow receiveShadow>
        <sphereGeometry args={[radio, 24, 24]} />
      </mesh>
      {hojitas.map((h, idx) => (
        <mesh key={idx} position={h.pos} quaternion={h.quat} scale={[1.1, 0.48, 0.85]} material={C.hojaArbolRelieve} castShadow>
          <sphereGeometry args={[radio * 0.24, 12, 12]} />
        </mesh>
      ))}
    </group>
  );
}

function ArbolClay({ position, escala = 1 }) {
  const copaRef = useRef();
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (copaRef.current) copaRef.current.rotation.z = Math.sin(t * 1.15 + position[0]) * 0.022;
  });

  return (
    <group position={position} scale={escala}>
      <mesh position={[0, 0.95, 0]} material={C.tronco} castShadow>
        <cylinderGeometry args={[0.17, 0.28, 1.9, 16]} />
      </mesh>
      <mesh position={[-0.28, 1.45, 0.05]} rotation={[0, 0, 0.68]} material={C.tronco} castShadow>
        <capsuleGeometry args={[0.09, 0.55, 8, 12]} />
      </mesh>
      <mesh position={[0.3, 1.52, -0.04]} rotation={[0, 0, -0.62]} material={C.tronco} castShadow>
        <capsuleGeometry args={[0.09, 0.55, 8, 12]} />
      </mesh>
      <group ref={copaRef}>
        <BolaFollajeChunky position={[0, 2.35, 0]} radio={0.82} />
        <BolaFollajeChunky position={[-0.65, 1.85, 0.12]} radio={0.58} />
        <BolaFollajeChunky position={[0.68, 1.92, -0.08]} radio={0.62} />
        <BolaFollajeChunky position={[0.12, 1.82, 0.52]} radio={0.52} />
      </group>
    </group>
  );
}

function SombrillaClay({ position, escala = 1 }) {
  return (
    <group position={position} scale={escala}>
      <mesh position={[0, 1.15, 0]} material={C.maderaArco} castShadow>
        <cylinderGeometry args={[0.065, 0.075, 2.3, 14]} />
      </mesh>
      <mesh position={[0, 2.15, 0]} material={C.sombrillaTela} castShadow>
        <coneGeometry args={[1.18, 0.62, 24]} />
      </mesh>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
        const a = (i / 10) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.06, 1.84, Math.sin(a) * 1.06]} scale={[1.1, 0.75, 1.1]} material={C.sombrillaTela} castShadow>
            <sphereGeometry args={[0.2, 12, 12]} />
          </mesh>
        );
      })}
      <mesh position={[0, 2.5, 0]} material={C.maderaArco}>
        <sphereGeometry args={[0.11, 14, 14]} />
      </mesh>
    </group>
  );
}

function GuirnaldaJardin({ z }) {
  const puntos = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const x = -3.3 + t * 6.6;
      const sag = Math.sin(t * Math.PI) * 0.42;
      pts.push(new THREE.Vector3(x, 3.45 - sag, z));
    }
    return pts;
  }, [z]);

  const cableGeo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos), 28, 0.011, 6, false), [puntos]);

  return (
    <group>
      <mesh position={[-3.3, 1.75, z]} material={C.maderaArco} castShadow>
        <cylinderGeometry args={[0.045, 0.06, 3.5, 12]} />
      </mesh>
      <mesh position={[3.3, 1.75, z]} material={C.maderaArco} castShadow>
        <cylinderGeometry args={[0.045, 0.06, 3.5, 12]} />
      </mesh>
      <mesh geometry={cableGeo} material={C.cable} />
      {puntos
        .filter((_, idx) => idx > 0 && idx < 16 && idx % 2 === 0)
        .map((p, i) => (
          <mesh key={i} position={[p.x, p.y - 0.055, p.z]} material={C.foquito}>
            <sphereGeometry args={[0.048, 10, 10]} />
          </mesh>
        ))}
    </group>
  );
}

function PasilloAdoquines() {
  const piedras = useMemo(() => {
    const arr = [];
    for (let z = -0.5; z <= 6.8; z += 0.34) {
      for (let x = -0.78; x <= 0.78; x += 0.38) {
        const offset = Math.round(z * 3) % 2 === 0 ? 0.14 : -0.05;
        arr.push({
          pos: [x + offset * 0.4, 0.02, z],
          alt: Math.abs(Math.round(x * 10 + z * 10)) % 2 === 0,
        });
      }
    }
    return arr;
  }, []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 3.1]} material={C.adoquinBase} receiveShadow>
        <planeGeometry args={[1.95, 7.8]} />
      </mesh>
      {piedras.map((p, i) => (
        <RoundedBox key={i} args={[0.33, 0.055, 0.29]} radius={0.022} smoothness={3} position={p.pos} material={p.alt ? C.adoquin1 : C.adoquin2} receiveShadow />
      ))}
      <RoundedBox args={[1.04, 0.028, 7.2]} radius={0.012} position={[0, 0.042, 3.1]} material={C.alfombra} receiveShadow />
      <mesh position={[-0.49, 0.058, 3.1]} rotation={[-Math.PI / 2, 0, 0]} material={C.dorado}>
        <planeGeometry args={[0.04, 7.15]} />
      </mesh>
      <mesh position={[0.49, 0.058, 3.1]} rotation={[-Math.PI / 2, 0, 0]} material={C.dorado}>
        <planeGeometry args={[0.04, 7.15]} />
      </mesh>
    </group>
  );
}

function RosaBlancaClay({ position, escala = 1 }) {
  return (
    <group position={position} scale={escala}>
      <mesh material={C.rosaBlanca} castShadow>
        <sphereGeometry args={[0.06, 12, 12]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.038, Math.sin(a) * 0.038, 0.012]} rotation={[0.3, 0, a]} scale={[1.05, 0.7, 0.52]} material={C.rosaBlanca}>
            <sphereGeometry args={[0.048, 10, 10]} />
          </mesh>
        );
      })}
    </group>
  );
}

function PedestalFloral({ position }) {
  return (
    <group position={position}>
      <RoundedBox args={[0.42, 0.62, 0.42]} radius={0.04} position={[0, 0.31, 0]} material={C.pedestal} castShadow receiveShadow />
      <mesh position={[0, 0.66, 0]} material={C.dorado}>
        <cylinderGeometry args={[0.22, 0.24, 0.06, 20]} />
      </mesh>
      <group position={[0, 0.84, 0]}>
        <mesh material={C.hojaArbolBase} castShadow><sphereGeometry args={[0.24, 16, 16]} /></mesh>
        <RosaBlancaClay position={[0, 0.16, 0.12]} escala={1.25} />
        <RosaBlancaClay position={[-0.14, 0.08, 0.14]} escala={1.05} />
        <RosaBlancaClay position={[0.14, 0.08, 0.14]} escala={1.05} />
        <group position={[0, 0.05, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
          <FlorChunky position={[0, 0, 0]} escala={0.92} variante={0} />
        </group>
      </group>
    </group>
  );
}

function ArcoAltarClay() {
  const cortinaIzq = useRef();
  const cortinaDer = useRef();

  const floresArco = useMemo(() => {
    const arr = [];
    for (let i = 0; i <= 26; i++) {
      const ang = (i / 26) * Math.PI;
      arr.push({
        pos: [Math.cos(ang) * 1.66, 1.64 + Math.sin(ang) * 1.5, 0.11],
        esRosa: i % 2 === 0,
      });
    }
    return arr;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (cortinaIzq.current) cortinaIzq.current.rotation.z = 0.09 + Math.sin(t * 1.8) * 0.024;
    if (cortinaDer.current) cortinaDer.current.rotation.z = -0.09 - Math.sin(t * 1.8 + 0.8) * 0.024;
  });

  return (
    <group position={[0, 0, -0.62]}>
      {/* Tarima escalonada con filo dorado */}
      <mesh position={[0, 0.05, 0.55]} material={C.sillaBlanca} receiveShadow castShadow>
        <cylinderGeometry args={[2.15, 2.32, 0.1, 44]} />
      </mesh>
      <mesh position={[0, 0.102, 0.55]} rotation={[Math.PI / 2, 0, 0]} material={C.dorado}>
        <torusGeometry args={[2.14, 0.022, 10, 48]} />
      </mesh>

      {/* Estructura doble de madera texturizada + aro dorado */}
      <mesh position={[-1.66, 0.86, 0]} material={C.maderaArco} castShadow>
        <cylinderGeometry args={[0.09, 0.11, 1.72, 16]} />
      </mesh>
      <mesh position={[1.66, 0.86, 0]} material={C.maderaArco} castShadow>
        <cylinderGeometry args={[0.09, 0.11, 1.72, 16]} />
      </mesh>
      <mesh position={[0, 1.64, 0]} material={C.maderaArco} castShadow>
        <torusGeometry args={[1.66, 0.095, 16, 48, Math.PI]} />
      </mesh>
      <mesh position={[0, 1.64, -0.14]} material={C.dorado}>
        <torusGeometry args={[1.82, 0.026, 12, 48, Math.PI]} />
      </mesh>

      {/* Cortinas drapeadas ondeando suavemente */}
      <mesh ref={cortinaIzq} position={[-1.52, 1.18, 0.08]} material={C.telaArco}>
        <cylinderGeometry args={[0.13, 0.25, 1.9, 18, 1, true]} />
      </mesh>
      <mesh ref={cortinaDer} position={[1.52, 1.18, 0.08]} material={C.telaArco}>
        <cylinderGeometry args={[0.13, 0.25, 1.9, 18, 1, true]} />
      </mesh>

      {/* Pedestales florales flanqueando el altar */}
      <PedestalFloral position={[-2.15, 0, 0.25]} />
      <PedestalFloral position={[2.15, 0, 0.25]} />

      {/* Guirnalda floral abundante */}
      {floresArco.map((f, i) => (
        <group key={i} position={f.pos}>
          <mesh material={i % 2 === 0 ? C.hojaArbolRelieve : C.hojaArbolBase} castShadow>
            <sphereGeometry args={[0.175, 12, 12]} />
          </mesh>
          {f.esRosa ? (
            <group position={[0, 0, 0.13]} rotation={[Math.PI / 2, 0, 0]}>
              <FlorChunky position={[0, 0, 0]} escala={0.95} variante={i} />
            </group>
          ) : (
            <RosaBlancaClay position={[0, 0, 0.14]} escala={1.18} />
          )}
        </group>
      ))}
    </group>
  );
}

/* ================== INVITADOS DETALLADOS EN SILLAS CHIAVARI ================== */
function InvitadoClay({ position, esMujer, colorRopa, colorPelo, pielMedia, fase, ladoIzq }) {
  const personaRef = useRef();
  const bIzq = useRef();
  const bDer = useRef();

  const matRopa = useMemo(
    () => new THREE.MeshStandardMaterial({ color: colorRopa, roughness: 0.76, bumpMap: BUMP_TELA, bumpScale: 0.01 }),
    [colorRopa]
  );
  const matPelo = useMemo(
    () => new THREE.MeshStandardMaterial({ color: colorPelo, roughness: 0.74, bumpMap: BUMP_CABELLO, bumpScale: 0.02 }),
    [colorPelo]
  );
  const matPiel = pielMedia ? C.pielMedia : C.pielNovios;
  const faldaGeo = useMemo(
    () => crearLathePlisado([[0.01, 0.22], [0.23, 0.24], [0.155, 0.62], [0.142, 0.78], [0.01, 0.8]], 1.06, 0.9, 8, 0.03, 28),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (personaRef.current) {
      personaRef.current.position.y = Math.abs(Math.sin(t * 2.9 + fase)) * 0.04;
      personaRef.current.rotation.y = Math.sin(t * 1.4 + fase) * 0.09;
    }
    const aplauso = Math.sin(t * 6.8 + fase) * 0.22;
    if (bIzq.current) bIzq.current.rotation.z = 0.45 + aplauso;
    if (bDer.current) bDer.current.rotation.z = -0.45 - aplauso;
  });

  return (
    <group position={position} rotation={[0, Math.PI + (ladoIzq ? -0.28 : 0.28), 0]}>
      {/* Silla Chiavari con barrotes en el respaldo */}
      <RoundedBox args={[0.42, 0.05, 0.42]} radius={0.02} position={[0, 0.4, 0]} material={C.sillaBlanca} castShadow />
      <RoundedBox args={[0.36, 0.04, 0.36]} radius={0.02} position={[0, 0.44, 0]} material={C.cojin} />
      {[-0.17, -0.085, 0, 0.085, 0.17].map((x, i) => (
        <mesh key={i} position={[x, 0.68, -0.18]} material={C.sillaBlanca} castShadow>
          <cylinderGeometry args={[0.015, 0.015, 0.5, 8]} />
        </mesh>
      ))}
      <RoundedBox args={[0.42, 0.045, 0.045]} radius={0.018} position={[0, 0.93, -0.18]} material={C.sillaBlanca} castShadow />
      {[[-0.16, 0.2, -0.16], [0.16, 0.2, -0.16], [-0.16, 0.2, 0.16], [0.16, 0.2, 0.16]].map((p, i) => (
        <mesh key={i} position={p} material={C.sillaBlanca} castShadow>
          <cylinderGeometry args={[0.024, 0.024, 0.4, 10]} />
        </mesh>
      ))}

      {/* Invitado aplaudiendo */}
      <group ref={personaRef} position={[0, 0.04, 0.02]}>
        {esMujer ? (
          <mesh geometry={faldaGeo} material={matRopa} castShadow />
        ) : (
          <mesh position={[0, 0.56, 0.02]} scale={[1.08, 1, 0.84]} material={matRopa} castShadow>
            <capsuleGeometry args={[0.155, 0.3, 12, 18]} />
          </mesh>
        )}
        <mesh ref={bIzq} position={[-0.17, 0.66, 0.12]} rotation={[0.75, 0, 0.45]} material={esMujer ? matPiel : matRopa}>
          <capsuleGeometry args={[0.036, 0.18, 8, 12]} />
        </mesh>
        <mesh ref={bDer} position={[0.17, 0.66, 0.12]} rotation={[0.75, 0, -0.45]} material={esMujer ? matPiel : matRopa}>
          <capsuleGeometry args={[0.036, 0.18, 8, 12]} />
        </mesh>
        <mesh position={[0, 0.98, 0.02]} scale={[0.9, 1.09, 0.94]} material={matPiel} castShadow>
          <sphereGeometry args={[0.195, 22, 22]} />
        </mesh>
        <mesh position={[0, 1.035, -0.015]} scale={[0.94, 1.06, 0.98]} material={matPelo} castShadow>
          <sphereGeometry args={[0.202, 20, 20]} />
        </mesh>
        {esMujer && (
          <mesh position={[0, 0.98, -0.21]} material={matPelo} castShadow>
            <sphereGeometry args={[0.09, 14, 14]} />
          </mesh>
        )}
      </group>
    </group>
  );
}

function NubesClay() {
  const nubes = [[-4.2, 9.0, 4.0], [4.4, 9.4, 2.8], [-2.0, 10.4, 8.5], [2.8, 8.4, 7.8]];
  return (
    <group>
      {nubes.map((p, i) => (
        <group key={i} position={p}>
          <mesh material={C.nube} scale={[1.4, 0.85, 1.0]}><sphereGeometry args={[0.75, 18, 18]} /></mesh>
          <mesh position={[0.65, -0.1, 0.05]} material={C.nube} scale={[1.1, 0.75, 0.9]}><sphereGeometry args={[0.62, 16, 16]} /></mesh>
          <mesh position={[-0.6, -0.12, 0.05]} material={C.nube} scale={[1.05, 0.7, 0.85]}><sphereGeometry args={[0.58, 16, 16]} /></mesh>
        </group>
      ))}
    </group>
  );
}

function PetalosClay({ cantidad = 46 }) {
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const datos = useMemo(
    () =>
      Array.from({ length: cantidad }, () => ({
        x: (Math.random() - 0.5) * 8.5,
        y: Math.random() * 5.8 + 0.5,
        z: Math.random() * 8 - 1.2,
        vel: 0.28 + Math.random() * 0.32,
        fase: Math.random() * Math.PI * 2,
      })),
    [cantidad]
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!meshRef.current) return;
    datos.forEach((p, i) => {
      let y = p.y - ((t * p.vel) % 5.6);
      if (y < 0.1) y += 5.6;
      dummy.position.set(p.x + Math.sin(t * 1.3 + p.fase) * 0.3, y, p.z);
      dummy.rotation.set(t + p.fase, t * 0.8, Math.sin(t + p.fase));
      dummy.scale.set(0.06, 0.022, 0.045);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, cantidad]} material={C.florPetaloRosa}>
      <sphereGeometry args={[1, 8, 8]} />
    </instancedMesh>
  );
}

/* ================== CÁMARA AÉREA QUE ATERRIZA MOSTRANDO NOVIOS + ARCO + INVITADOS ================== */
function CamaraVueloCielo({ activo, replayKey }) {
  const inicioRef = useRef(null);

  useEffect(() => {
    inicioRef.current = null;
  }, [activo, replayKey]);

  const curvaPos = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 12.8, 12.4),
        new THREE.Vector3(1.8, 7.5, 8.8),
        new THREE.Vector3(0.45, 3.25, 6.2),
        new THREE.Vector3(0.0, 2.08, 4.95),
      ]),
    []
  );

  const curvaLook = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 0.6, 2.0),
        new THREE.Vector3(0.0, 1.0, 1.2),
        new THREE.Vector3(0.0, 1.3, 0.5),
        new THREE.Vector3(0.0, 1.36, 0.25),
      ]),
    []
  );

  useFrame(({ camera, clock, size }) => {
    const aspect = size.width / Math.max(1, size.height);
    const extraZMovil = aspect < 1.05 ? (1.05 - aspect) * 2.4 : 0;
    const extraYMovil = aspect < 1.05 ? (1.05 - aspect) * 0.45 : 0;

    if (!activo) {
      camera.position.set(0, 12.8, 12.4 + extraZMovil);
      camera.lookAt(0.0, 0.6, 2.0);
      return;
    }
    if (inicioRef.current === null) inicioRef.current = clock.getElapsedTime();
    const transcurrido = clock.getElapsedTime() - inicioRef.current;
    const raw = Math.min(1, transcurrido / 4.4);
    const eased = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;

    const pos = curvaPos.getPointAt(eased);
    const look = curvaLook.getPointAt(eased);

    pos.z += extraZMovil * eased;
    pos.y += extraYMovil * eased;
    pos.x += Math.sin(transcurrido * 0.9) * 0.16 * eased;
    pos.y += Math.cos(transcurrido * 1.1) * 0.03 * eased;

    camera.position.copy(pos);
    camera.lookAt(look);
  });

  return null;
}

/* ================== COMPONENTE EMBEBIDO EN CAJA DENTRO DE LA INVITACIÓN ================== */
export default function IntroJardin3D({ activo = true }) {
  const [replayKey, setReplayKey] = useState(0);

  const paletaRopa = ["#E08496", "#6E9A7C", "#9674DD", "#2F3138", "#68B9C9", "#DFB172", "#D27995", "#65554D"];
  const paletaPelo = ["#3A2418", "#5D3B26", "#875938", "#231B17", "#6B432A"];
  const filasZ = [1.45, 2.35, 3.25, 4.15];
  const colsX = [-1.38, -2.02, -2.66, 1.38, 2.02, 2.66];

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        background: "linear-gradient(180deg, #39ABE6 0%, #6CC7F5 56%, #B8E5FC 100%)",
        overflow: "hidden",
      }}
    >
      {activo ? (
        <Canvas
          shadows
          camera={{ position: [0, 12.8, 12.4], fov: 42 }}
          dpr={[1, 1.5]}
          gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 }}
        >
          <fog attach="fog" args={["#8DD6F8", 16, 36]} />
          <hemisphereLight args={["#C4ECFF", "#688E35", 0.92]} />
          <directionalLight
            castShadow
            position={[8, 13, 9]}
            intensity={1.95}
            color="#FFF5E4"
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-far={32}
            shadow-camera-left={-9.5}
            shadow-camera-right={9.5}
            shadow-camera-top={9.5}
            shadow-camera-bottom={-9.5}
            shadow-bias={-0.0004}
          />
          <directionalLight position={[-6, 6, 4]} intensity={0.48} color="#FFE7CE" />
          <directionalLight position={[0, 5.5, -6]} intensity={0.85} color="#FFF3D6" />

          <CamaraVueloCielo activo={activo} replayKey={replayKey} />
          <NubesClay />

          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2.2]} material={C.pasto} receiveShadow>
            <circleGeometry args={[20, 56]} />
          </mesh>

          {[-5.2, -3.5, -1.8, 0.0, 1.8, 3.5, 5.2].map((x, idx) => (
            <SetoFloral key={idx} position={[x, 0, -3.6 - (idx % 2) * 0.35]} escala={1.08 + (idx % 3) * 0.1} />
          ))}

          <SombrillaClay position={[-4.0, 0, 2.1]} escala={1.0} />
          <SombrillaClay position={[4.0, 0, 2.3]} escala={1.0} />

          <GuirnaldaJardin z={1.35} />
          <GuirnaldaJardin z={3.1} />

          <PasilloAdoquines />
          {[0.85, 1.6, 2.35, 3.1, 3.85, 4.6, 5.35, 6.1].map((z, idx) => (
            <React.Fragment key={idx}>
              <MacizoFlores position={[-1.0, 0, z]} rotY={idx * 0.7} escala={0.95} />
              <MacizoFlores position={[1.0, 0, z]} rotY={-idx * 0.7} escala={0.95} />
            </React.Fragment>
          ))}

          {[
            [-2.3, 0, 0.5], [2.4, 0, 0.6], [-3.4, 0, 3.4], [3.4, 0, 3.6],
            [-1.6, 0, 5.8], [1.7, 0, 5.7], [-2.8, 0, -2.5], [0.0, 0, -2.7],
            [2.6, 0, -2.5], [-4.2, 0, -0.4], [4.2, 0, -0.3], [-3.1, 0, 1.1],
          ].map((pos, idx) => (
            <MechonPasto key={idx} position={pos} escala={1.05 + (idx % 3) * 0.18} rotY={idx * 0.9} />
          ))}

          <ArcoAltarClay />
          <ParejaNoviosEsculpidos />

          {filasZ.map((z, fIdx) =>
            colsX.map((x, cIdx) => {
              const seed = fIdx * 6 + cIdx;
              return (
                <InvitadoClay
                  key={`${fIdx}-${cIdx}`}
                  position={[x, 0, z]}
                  esMujer={seed % 2 === 0}
                  colorRopa={paletaRopa[seed % paletaRopa.length]}
                  colorPelo={paletaPelo[seed % paletaPelo.length]}
                  pielMedia={seed % 3 === 0}
                  fase={seed * 0.65}
                  ladoIzq={x < 0}
                />
              );
            })
          )}

          <ArbolClay position={[-3.3, 0, -2.0]} escala={1.22} />
          <ArbolClay position={[3.3, 0, -1.9]} escala={1.22} />
          <ArbolClay position={[-4.9, 0, 0.2]} escala={1.12} />
          <ArbolClay position={[4.9, 0, 0.4]} escala={1.1} />
          <ArbolClay position={[-4.8, 0, 4.3]} escala={1.08} />
          <ArbolClay position={[4.8, 0, 4.4]} escala={1.12} />
          <ArbolClay position={[0.0, 0, -4.4]} escala={1.32} />

          <PetalosClay cantidad={46} />
          <ContactShadows position={[0, 0.02, 1.8]} opacity={0.4} scale={16} blur={1.9} far={4.5} />
        </Canvas>
      ) : (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "grid",
            placeItems: "center",
            color: "#FFFFFF",
            fontSize: "0.85rem",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            fontWeight: 600,
            textShadow: "0 2px 10px rgba(32, 66, 94, 0.35)",
          }}
        >
          Escena 3D · Jardín
        </div>
      )}

      {activo && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setReplayKey((k) => k + 1);
          }}
          style={{
            position: "absolute",
            right: "12px",
            bottom: "12px",
            padding: "6px 13px",
            borderRadius: "999px",
            border: "1px solid rgba(255, 255, 255, 0.65)",
            background: "rgba(46, 34, 25, 0.42)",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            color: "#FFFFFF",
            fontSize: "0.7rem",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          ↻ Desde el cielo
        </button>
      )}
    </div>
  );
}
