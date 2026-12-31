import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { BODA } from "../config";


function crearTexturaFloralInterior() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");

  // Base crema cálido editorial
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "#FAF5EC");
  grad.addColorStop(1, "#EFE4D4");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Grano sutil de papel
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    ctx.fillStyle = i % 2 === 0 ? "rgba(120, 96, 78, 0.035)" : "rgba(255, 255, 255, 0.06)";
    ctx.fillRect(x, y, 2, 2);
  }

  const dibujarFlor = (cx, cy, radio, rot, petaloColor, centroColor) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.ellipse(0, -radio * 0.55, radio * 0.34, radio * 0.58, 0, 0, Math.PI * 2);
      ctx.fillStyle = petaloColor;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, radio * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = centroColor;
    ctx.fill();
    ctx.restore();
  };

  const dibujarRama = (x0, y0, angle, len) => {
    ctx.save();
    ctx.translate(x0, y0);
    ctx.rotate(angle);
    ctx.strokeStyle = "rgba(122, 138, 118, 0.52)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -18, len, 0);
    ctx.stroke();

    for (let t = 0.22; t <= 0.9; t += 0.22) {
      const lx = len * t;
      const ly = -18 * 4 * t * (1 - t);
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(dir * 0.65);
        ctx.beginPath();
        ctx.ellipse(14, 0, 16, 7, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(134, 151, 129, 0.45)";
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  };

  // Ramas y flores distribuidas con equilibrio
  const posiciones = [
    [180, 220, 0.5, 220, "rgba(218, 177, 173, 0.55)", "#C89A78"],
    [820, 240, 2.4, 210, "rgba(247, 242, 235, 0.72)", "#C89A78"],
    [512, 190, 1.5, 190, "rgba(224, 188, 183, 0.48)", "#B88B6C"],
    [230, 740, -0.7, 220, "rgba(247, 242, 235, 0.68)", "#C89A78"],
    [790, 760, -2.3, 220, "rgba(218, 177, 173, 0.52)", "#C89A78"],
    [512, 520, 0.9, 170, "rgba(235, 214, 208, 0.45)", "#C89A78"],
  ];

  posiciones.forEach(([x, y, ang, len, pCol, cCol], idx) => {
    dibujarRama(x, y, ang, len);
    dibujarRama(x + 40, y - 35, ang + 0.8, len * 0.72);
    dibujarFlor(x, y, 42 + (idx % 2) * 10, idx * 0.4, pCol, cCol);
  });

  // Marco interior sutil
  ctx.strokeStyle = "rgba(156, 124, 96, 0.25)";
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}


function crearForroFloralSolapa() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "#FAF4EA");
  grad.addColorStop(1, "#EFE3D2");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 2200; i++) {
    const x = (i * 73) % canvas.width;
    const y = (i * 197) % canvas.height;
    ctx.fillStyle = i % 2 === 0 ? "rgba(120, 96, 78, 0.03)" : "rgba(255, 255, 255, 0.05)";
    ctx.fillRect(x, y, 2, 2);
  }

  const flor = (cx, cy, r, rot, color) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.55, r * 0.34, r * 0.58, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = "#C69A7B";
    ctx.fill();
    ctx.restore();
  };

  const rama = (x0, y0, ang, len) => {
    ctx.save();
    ctx.translate(x0, y0);
    ctx.rotate(ang);
    ctx.strokeStyle = "rgba(118, 134, 114, 0.52)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -16, len, 0);
    ctx.stroke();
    for (let t = 0.2; t <= 0.9; t += 0.23) {
      const lx = len * t;
      const ly = -16 * 4 * t * (1 - t);
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(dir * 0.65);
        ctx.beginPath();
        ctx.ellipse(13, 0, 15, 6.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(130, 148, 126, 0.45)";
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  };

  const puntos = [
    [200, 260, 0.4, 210, "rgba(214, 172, 168, 0.58)"],
    [512, 210, 1.55, 190, "rgba(246, 240, 232, 0.75)"],
    [824, 260, 2.5, 210, "rgba(214, 172, 168, 0.54)"],
    [340, 680, -0.6, 200, "rgba(246, 240, 232, 0.72)"],
    [684, 680, -2.4, 200, "rgba(222, 184, 180, 0.52)"],
  ];

  puntos.forEach(([x, y, ang, len, col], idx) => {
    rama(x, y, ang, len);
    rama(x + 25, y - 20, ang + 0.7, len * 0.75);
    flor(x, y, 42 + (idx % 2) * 8, idx * 0.5, col);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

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

  ctx.fillStyle = "#D9A8A5";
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

  const papelSobre = useMemo(() => crearTexturasPapel("#EFE6D8", 16), []);
  const papelCarta = useMemo(() => crearTexturasPapel("#FAF6EE", 10), []);

      const forroFloralTex = useMemo(() => crearForroFloralSolapa(), []);
const [texInterior, setTexInterior] = React.useState(null);
  React.useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load("/sobre-abierto.png", (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.flipY = false;
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.needsUpdate = true;
      setTexInterior(t);
    });
  }, []);
  const floralSolapaTex = useMemo(() => {
    const base = texInterior || papelCarta.map;
    const tex = base.clone();
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    tex.flipY = base.flipY;
    tex.center.set(0.5, 0.5);
    tex.rotation = 0;
    return tex;
  }, [texInterior, papelCarta.map]);
const [texSobre, setTexSobre] = React.useState(null);
  const [texSello, setTexSello] = React.useState(null);

  React.useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load("/sobre-cerrado.png", (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      setTexSobre(t);
    });
    loader.load("/sobre-abierto.png", (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.flipY = true;
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.needsUpdate = true;
      setTexInterior(t);
    });
    loader.load("/sello-lacre.png", (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.needsUpdate = true;
      setTexSello(t);
    });
  }, []);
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
        const imgSello = new Image();
        imgSello.crossOrigin = "anonymous";
        imgSello.onload = () => {
          const ctx = selloTex.image.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, selloTex.image.width, selloTex.image.height);
            ctx.drawImage(imgSello, 0, 0, selloTex.image.width, selloTex.image.height);
            selloTex.needsUpdate = true;
          }
        };
        imgSello.onerror = () => {
          dibujarSelloEnCanvas(selloTex.image);
          selloTex.needsUpdate = true;
        };
        imgSello.src = "/sello-lacre.png";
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
          <meshStandardMaterial map={papelCarta.map} color="#F4EAE0" roughness={0.9} />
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
          <meshStandardMaterial map={papelSobre.map} bumpMap={papelSobre.bumpMap} bumpScale={0.02} roughness={0.92} color="#EFE6D8" />
        </mesh>
        <mesh geometry={geometrias.der} position={[0, 0, 0.032]} castShadow receiveShadow>
          <meshStandardMaterial map={papelSobre.map} bumpMap={papelSobre.bumpMap} bumpScale={0.02} roughness={0.92} color="#EFE6D8" />
        </mesh>
        <mesh geometry={geometrias.inf} position={[0, 0, 0.048]} castShadow receiveShadow>
          <meshStandardMaterial map={papelSobre.map} bumpMap={papelSobre.bumpMap} bumpScale={0.02} roughness={0.9} color="#F7F1E7" />
        </mesh>

        {/* 4. Solapa superior: pivote en el pliegue trasero (z = -0.04) para que al abrir quede completamente detrás de la carta */}
        <group ref={solapaRef} position={[0, H / 2, -0.04]}>
          <mesh geometry={geometrias.sup} position={[0, 0, 0.112]} castShadow receiveShadow>
            <meshStandardMaterial map={papelSobre.map} bumpMap={papelSobre.bumpMap} bumpScale={0.02} roughness={0.9} color="#F5EDE0" />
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
            <meshStandardMaterial color="#D9A8A5" roughness={0.38} metalness={0.08} />
          </mesh>
          <mesh position={[0, 0, 0.028]}>
            <torusGeometry args={[0.24, 0.018, 16, 48]} />
            <meshStandardMaterial color="#E6BDB9" roughness={0.35} metalness={0.12} />
          </mesh>
          <mesh position={[0, 0, 0.031]}>
            <circleGeometry args={[0.22, 32]} />
            <meshStandardMaterial map={texSello || selloTex} transparent alphaTest={0.15} roughness={0.42} />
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
