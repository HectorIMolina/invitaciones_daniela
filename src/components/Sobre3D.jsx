import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { BODA } from "../config";

function crearTexturasPapel(colorBase, intensidadFibras = 18) {
  const size = 512;

  const cDiff = document.createElement("canvas");
  cDiff.width = size;
  cDiff.height = size;
  const ctx = cDiff.getContext("2d");
  ctx.fillStyle = colorBase;
  ctx.fillRect(0, 0, size, size);

  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * intensidadFibras;
    img.data[i] = Math.min(255, Math.max(0, img.data[i] + n));
    img.data[i + 1] = Math.min(255, Math.max(0, img.data[i + 1] + n));
    img.data[i + 2] = Math.min(255, Math.max(0, img.data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 450; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 4 + Math.random() * 14;
    const ang = Math.random() * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const cBump = document.createElement("canvas");
  cBump.width = size;
  cBump.height = size;
  const bCtx = cBump.getContext("2d");
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);
  const bImg = bCtx.getImageData(0, 0, size, size);
  for (let i = 0; i < bImg.data.length; i += 4) {
    const v = 112 + Math.random() * 32;
    bImg.data[i] = v;
    bImg.data[i + 1] = v;
    bImg.data[i + 2] = v;
    bImg.data[i + 3] = 255;
  }
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(cDiff);
  const bumpMap = new THREE.CanvasTexture(cBump);
  [map, bumpMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
  });

  return { map, bumpMap };
}

function dibujarCartaEnCanvas(canvas) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#FAF6EE";
  ctx.fillRect(0, 0, w, h);

  const img = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 10;
    img.data[i] = Math.min(255, Math.max(0, img.data[i] + n));
    img.data[i + 1] = Math.min(255, Math.max(0, img.data[i + 1] + n));
    img.data[i + 2] = Math.min(255, Math.max(0, img.data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = "rgba(184, 147, 88, 0.55)";
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, w - 72, h - 72);
  ctx.strokeStyle = "rgba(184, 147, 88, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(48, 48, w - 96, h - 96);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#9C7A54";
  ctx.font = '500 22px "Jost", sans-serif';
  ctx.fillText("N U E S T R A   B O D A", w / 2, h * 0.25);

  ctx.fillStyle = "#2E221E";
  ctx.font = '400 84px "Bodoni Moda", Georgia, serif';
  ctx.fillText(BODA.novia, w / 2 - 195, h * 0.49);
  ctx.fillText(BODA.novio, w / 2 + 195, h * 0.49);

  ctx.fillStyle = "#A84A3E";
  ctx.font = 'italic 400 72px "Bodoni Moda", Georgia, serif';
  ctx.fillText("&", w / 2, h * 0.5);

  ctx.strokeStyle = "rgba(168, 74, 62, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 110, h * 0.65);
  ctx.lineTo(w / 2 + 110, h * 0.65);
  ctx.stroke();

  ctx.fillStyle = "#5E524A";
  ctx.font = '500 24px "Jost", sans-serif';
  ctx.fillText("2 3  ·  A B R I L  ·  2 0 2 7", w / 2, h * 0.74);

  ctx.fillStyle = "#8C7D72";
  ctx.font = 'italic 400 24px "Bodoni Moda", Georgia, serif';
  ctx.fillText(BODA.ciudad, w / 2, h * 0.83);
}

function dibujarSelloEnCanvas(canvas) {
  const s = canvas.width;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, s, s);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#F7E2D8";
  ctx.font = 'italic 600 112px "Bodoni Moda", Georgia, serif';
  ctx.fillText("D&J", s / 2, s / 2 + 6);
}

function SobrePapelReal({ abierto, onAbrir }) {
  const grupoRef = useRef();
  const solapaRef = useRef();
  const cartaRef = useRef();
  const selloRef = useRef();
  const liston1Ref = useRef();
  const liston2Ref = useRef();
  const liston1MatRef = useRef();
  const liston2MatRef = useRef();
  const progresoRef = useRef(0);

  const W = 3.8;
  const H = 2.48;
  const diagLen = Math.hypot(W, H) - 0.08;
  const diagAngle = Math.atan2(H, W);

  const papelSobre = useMemo(() => crearTexturasPapel("#7E8C75", 16), []);
  const papelCarta = useMemo(() => crearTexturasPapel("#FAF6EE", 10), []);

  const { cartaTex, selloTex } = useMemo(() => {
    const cCarta = document.createElement("canvas");
    cCarta.width = 1024;
    cCarta.height = 660;
    dibujarCartaEnCanvas(cCarta);
    const tCarta = new THREE.CanvasTexture(cCarta);
    tCarta.anisotropy = 8;

    const cSello = document.createElement("canvas");
    cSello.width = 256;
    cSello.height = 256;
    dibujarSelloEnCanvas(cSello);
    const tSello = new THREE.CanvasTexture(cSello);
    tSello.anisotropy = 4;

    return { cartaTex: tCarta, selloTex: tSello };
  }, []);

  useEffect(() => {
    let activo = true;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!activo) return;
        dibujarCartaEnCanvas(cartaTex.image);
        cartaTex.needsUpdate = true;
        dibujarSelloEnCanvas(selloTex.image);
        selloTex.needsUpdate = true;
      });
    }
    return () => {
      activo = false;
    };
  }, [cartaTex, selloTex]);

  const geometrias = useMemo(() => {
    const bevel = { depth: 0.012, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2 };

    const sIzq = new THREE.Shape();
    sIzq.moveTo(-W / 2, H / 2);
    sIzq.lineTo(0.08, -0.05);
    sIzq.lineTo(-W / 2, -H / 2);
    sIzq.closePath();

    const sDer = new THREE.Shape();
    sDer.moveTo(W / 2, H / 2);
    sDer.lineTo(W / 2, -H / 2);
    sDer.lineTo(-0.08, -0.05);
    sDer.closePath();

    const sInf = new THREE.Shape();
    sInf.moveTo(-W / 2, -H / 2);
    sInf.lineTo(W / 2, -H / 2);
    sInf.lineTo(0.28, 0.14);
    sInf.quadraticCurveTo(0, 0.28, -0.28, 0.14);
    sInf.closePath();

    const sSup = new THREE.Shape();
    sSup.moveTo(-W / 2, 0);
    sSup.lineTo(W / 2, 0);
    sSup.lineTo(0.25, -H * 0.5);
    sSup.quadraticCurveTo(0, -H * 0.62, -0.25, -H * 0.5);
    sSup.closePath();

    return {
      izq: new THREE.ExtrudeGeometry(sIzq, bevel),
      der: new THREE.ExtrudeGeometry(sDer, bevel),
      inf: new THREE.ExtrudeGeometry(sInf, bevel),
      sup: new THREE.ExtrudeGeometry(sSup, bevel),
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (abierto) {
      progresoRef.current = Math.min(1, progresoRef.current + dt * 0.29);
    }
    const p = progresoRef.current;

    const pSello = THREE.MathUtils.smoothstep(p, 0.0, 0.11);
    const pListon1 = THREE.MathUtils.smoothstep(p, 0.08, 0.24);
    const pListon2 = THREE.MathUtils.smoothstep(p, 0.18, 0.34);
    const pSolapa = THREE.MathUtils.smoothstep(p, 0.33, 0.56);
    const pSubida = THREE.MathUtils.smoothstep(p, 0.55, 0.80);
    const pFrente = THREE.MathUtils.smoothstep(p, 0.80, 1.0);

    // Pulso orgánico de invitación (el sobre y el sello laten juntos sin que la solapa cruce el listón)
    const ciclo = (t % 2.4) / 2.4;
    const pulso = abierto ? 0 : Math.pow(Math.max(0, Math.sin(ciclo * Math.PI)), 5);

    if (grupoRef.current) {
      const targetY = abierto ? -pSubida * 0.82 + pFrente * 0.45 : pulso * 0.06;
      const targetRotY = abierto ? 0 : Math.sin(t * 0.65) * 0.13;
      const targetRotX = abierto ? 0.05 : 0.08 + Math.cos(t * 0.5) * 0.045 - pulso * 0.04;
      const targetRotZ = abierto ? 0 : Math.sin(t * 0.45) * 0.02;
      const targetScale = 1 + pulso * 0.032;

      grupoRef.current.position.y = THREE.MathUtils.lerp(grupoRef.current.position.y, targetY, dt * 6);
      grupoRef.current.rotation.y = THREE.MathUtils.lerp(grupoRef.current.rotation.y, targetRotY, dt * 4);
      grupoRef.current.rotation.x = THREE.MathUtils.lerp(grupoRef.current.rotation.x, targetRotX, dt * 4);
      grupoRef.current.rotation.z = THREE.MathUtils.lerp(grupoRef.current.rotation.z, targetRotZ, dt * 4);
      grupoRef.current.scale.setScalar(THREE.MathUtils.lerp(grupoRef.current.scale.x, targetScale, dt * 10));
    }

    if (liston1Ref.current && liston1MatRef.current) {
      liston1Ref.current.scale.x = Math.max(0.001, 1 - pListon1);
      liston1Ref.current.visible = pListon1 < 0.99;
      liston1MatRef.current.opacity = 1 - pListon1;
    }

    if (liston2Ref.current && liston2MatRef.current) {
      liston2Ref.current.scale.x = Math.max(0.001, 1 - pListon2);
      liston2Ref.current.visible = pListon2 < 0.99;
      liston2MatRef.current.opacity = 1 - pListon2;
    }

    // La solapa se mantiene cerrada (0 rad) mientras los listones están puestos; al abrir gira 184° (-1.02 * PI) hacia atrás
    if (solapaRef.current) {
      solapaRef.current.rotation.x = abierto ? -pSolapa * Math.PI * 1.02 : 0;
    }

    if (selloRef.current) {
      const s = abierto ? Math.max(0.0001, 1 - pSello) : 1 + pulso * 0.14;
      selloRef.current.scale.setScalar(s);
      selloRef.current.position.z = 0.135 + pulso * 0.02;
      selloRef.current.visible = !abierto || pSello < 0.98;
    }

    if (cartaRef.current) {
      const ySubida = pSubida * 2.38;
      const yFinal = THREE.MathUtils.lerp(ySubida, 0.34, pFrente);
      const zFinal = THREE.MathUtils.lerp(-0.01, 0.26, pFrente);
      const scaleCarta = THREE.MathUtils.lerp(1, 1.07, pFrente);

      cartaRef.current.position.y = yFinal;
      cartaRef.current.position.z = zFinal;
      cartaRef.current.scale.setScalar(scaleCarta);
    }
  });

  return (
    <Float speed={abierto ? 0 : 1.6} rotationIntensity={0.04} floatIntensity={0.18}>
      <group
        ref={grupoRef}
        onClick={(e) => {
          e.stopPropagation();
          if (!abierto) onAbrir();
        }}
        onPointerOver={() => {
          document.body.style.cursor = abierto ? "default" : "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "default";
        }}
      >
        {/* 1. Respaldo del sobre */}
        <mesh position={[0, 0, -0.07]} castShadow receiveShadow>
          <boxGeometry args={[W, H, 0.025]} />
          <meshStandardMaterial map={papelSobre.map} bumpMap={papelSobre.bumpMap} bumpScale={0.02} roughness={0.92} />
        </mesh>

        {/* Forro interior crema */}
        <mesh position={[0, 0, -0.054]}>
          <planeGeometry args={[W - 0.08, H - 0.08]} />
          <meshStandardMaterial map={papelCarta.map} color="#EFE7DA" roughness={0.9} />
        </mesh>

        {/* 2. Carta interior con tipografía Bodoni Moda + Jost */}
        <group ref={cartaRef} position={[0, 0, -0.01]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[W - 0.34, H - 0.3, 0.014]} />
            <meshStandardMaterial map={papelCarta.map} bumpMap={papelCarta.bumpMap} bumpScale={0.012} roughness={0.88} />
          </mesh>
          <mesh position={[0, 0, 0.008]}>
            <planeGeometry args={[W - 0.36, H - 0.32]} />
            <meshStandardMaterial map={cartaTex} bumpMap={papelCarta.bumpMap} bumpScale={0.008} roughness={0.86} />
          </mesh>
        </group>

        {/* 3. Bolsillo frontal */}
        <mesh geometry={geometrias.izq} position={[0, 0, 0.02]} castShadow receiveShadow>
          <meshStandardMaterial map={papelSobre.map} bumpMap={papelSobre.bumpMap} bumpScale={0.02} roughness={0.92} color="#E6ECE1" />
        </mesh>
        <mesh geometry={geometrias.der} position={[0, 0, 0.032]} castShadow receiveShadow>
          <meshStandardMaterial map={papelSobre.map} bumpMap={papelSobre.bumpMap} bumpScale={0.02} roughness={0.92} color="#E6ECE1" />
        </mesh>
        <mesh geometry={geometrias.inf} position={[0, 0, 0.048]} castShadow receiveShadow>
          <meshStandardMaterial map={papelSobre.map} bumpMap={papelSobre.bumpMap} bumpScale={0.02} roughness={0.9} color="#F2F6EF" />
        </mesh>

        {/* 4. Solapa superior: pivote en el pliegue trasero (z = -0.04) para que al abrir quede completamente detrás de la carta */}
        <group ref={solapaRef} position={[0, H / 2, -0.04]}>
          <mesh geometry={geometrias.sup} position={[0, 0, 0.112]} castShadow receiveShadow>
            <meshStandardMaterial map={papelSobre.map} bumpMap={papelSobre.bumpMap} bumpScale={0.02} roughness={0.9} color="#FFFFFF" />
          </mesh>
        </group>

        {/* 5. Listones satinados dorados cruzados en X (siempre por delante de la solapa cerrada) */}
        <mesh ref={liston1Ref} position={[0, 0, 0.104]} rotation={[0, 0, -diagAngle]} castShadow>
          <boxGeometry args={[diagLen, 0.044, 0.006]} />
          <meshStandardMaterial ref={liston1MatRef} color="#DEC592" metalness={0.55} roughness={0.28} transparent />
        </mesh>
        <mesh ref={liston2Ref} position={[0, 0, 0.112]} rotation={[0, 0, diagAngle]} castShadow>
          <boxGeometry args={[diagLen, 0.044, 0.006]} />
          <meshStandardMaterial ref={liston2MatRef} color="#E5CFA0" metalness={0.55} roughness={0.28} transparent />
        </mesh>

        {/* 6. Sello de lacre terracota */}
        <group ref={selloRef} position={[0, 0, 0.135]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.33, 0.37, 0.055, 36]} />
            <meshStandardMaterial color="#A84A3E" roughness={0.38} metalness={0.08} />
          </mesh>
          <mesh position={[0, 0, 0.028]}>
            <torusGeometry args={[0.24, 0.018, 16, 48]} />
            <meshStandardMaterial color="#C87568" roughness={0.35} metalness={0.12} />
          </mesh>
          <mesh position={[0, 0, 0.031]}>
            <circleGeometry args={[0.22, 32]} />
            <meshStandardMaterial map={selloTex} transparent roughness={0.4} />
          </mesh>
        </group>
      </group>
    </Float>
  );
}

export default function Sobre3D({ fase, onAbrir, invitado }) {
  const abierto = fase >= 1;

  return (
    <div className={`sobre-3d-overlay sobre-papel-bg ${fase >= 3 ? "sobre-3d-overlay--oculto" : ""}`}>
      <div className="sobre-3d-header">
        <span className="pill-tag-papel">Invitación de Boda</span>
        <h2 className="sobre-3d-nombres-papel">
          {BODA.novia} <span>&</span> {BODA.novio}
        </h2>
        <p className="sobre-3d-invitado-papel">
          Para: <strong>{invitado?.nombre || "Invitado Especial"}</strong>
        </p>
      </div>

      <div className="sobre-3d-canvas">
        <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 0.3, 7.1], fov: 38 }}>
          <ambientLight intensity={0.72} />
          <directionalLight position={[4, 7, 6]} intensity={1.45} castShadow color="#FFF9F0" />
          <directionalLight position={[-4, 2, 4]} intensity={0.45} color="#EAE4DC" />
          <Environment preset="apartment" environmentIntensity={0.35} />
          <SobrePapelReal abierto={abierto} onAbrir={onAbrir} />
          <ContactShadows position={[0, -2.05, 0]} opacity={0.35} scale={9} blur={2.5} color="#4A4036" />
        </Canvas>
      </div>

      <p className="sobre-3d-hint-papel">
        {fase === 0 ? "Toca el sello de lacre para desatar y abrir" : "Abriendo invitación..."}
      </p>
    </div>
  );
}
