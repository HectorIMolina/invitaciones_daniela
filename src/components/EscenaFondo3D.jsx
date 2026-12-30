import React, { useMemo, useRef, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, Sparkles, Environment } from "@react-three/drei";
import * as THREE from "three";

/* ───── 1. ANILLO DE COMPROMISO CON DIAMANTE ───── */
function AnilloCompromiso({ position, rotation, scale = 1 }) {
  const ref = useRef();

  const diamondGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.24),
      new THREE.Vector2(0.28, 0.02),
      new THREE.Vector2(0.29, 0.055),
      new THREE.Vector2(0.17, 0.15),
      new THREE.Vector2(0.0, 0.15),
    ];
    const geo = new THREE.LatheGeometry(pts, 12);
    geo.computeVertexNormals();
    return geo;
  }, []);

  const prongs = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return {
          x: Math.cos(a) * 0.21,
          z: Math.sin(a) * 0.21,
          rotZ: -Math.cos(a) * 0.36,
          rotX: Math.sin(a) * 0.36,
        };
      }),
    []
  );

  const paveStones = useMemo(() => {
    const angles = [-0.42, -0.32, -0.22, 0.22, 0.32, 0.42];
    const R = 0.915;
    return angles.map((a) => ({ x: Math.sin(a) * R, y: Math.cos(a) * R, rotZ: -a }));
  }, []);

  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.22;
  });

  return (
    <group ref={ref} position={position} rotation={rotation} scale={scale}>
      <mesh>
        <torusGeometry args={[0.85, 0.068, 32, 96]} />
        <meshStandardMaterial color="#E0BD63" metalness={0.96} roughness={0.14} />
      </mesh>
      <mesh>
        <torusGeometry args={[0.81, 0.032, 20, 72]} />
        <meshStandardMaterial color="#F2D788" metalness={0.95} roughness={0.18} />
      </mesh>
      {paveStones.map((p, idx) => (
        <mesh key={idx} position={[p.x, p.y, 0]} rotation={[0, 0, p.rotZ]}>
          <octahedronGeometry args={[0.042, 0]} />
          <meshPhysicalMaterial color="#FFFFFF" transmission={0.92} ior={2.4} thickness={0.3} roughness={0.04} iridescence={0.8} flatShading />
        </mesh>
      ))}
      <group position={[0, 0.96, 0]}>
        <mesh position={[0, -0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.16, 0.028, 16, 36]} />
          <meshStandardMaterial color="#E5C675" metalness={0.96} roughness={0.14} />
        </mesh>
        {prongs.map((pr, idx) => (
          <mesh key={idx} position={[pr.x, 0.08, pr.z]} rotation={[pr.rotX, 0, pr.rotZ]}>
            <cylinderGeometry args={[0.024, 0.03, 0.3, 12]} />
            <meshStandardMaterial color="#EAD084" metalness={0.96} roughness={0.12} />
          </mesh>
        ))}
        <mesh geometry={diamondGeo} position={[0, 0.14, 0]}>
          <meshPhysicalMaterial
            color="#FFFFFF"
            transmission={0.96}
            ior={2.42}
            thickness={0.8}
            roughness={0.02}
            metalness={0.04}
            reflectivity={1}
            clearcoat={1}
            iridescence={0.9}
            flatShading
          />
        </mesh>
      </group>
    </group>
  );
}

/* ───── 2. ARGOLLA DE MATRIMONIO ───── */
function ArgollaMatrimonio({ position, rotation, scale = 1 }) {
  const ref = useRef();
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y -= delta * 0.18;
  });

  return (
    <group ref={ref} position={position} rotation={rotation} scale={scale}>
      <mesh>
        <torusGeometry args={[0.92, 0.085, 32, 96]} />
        <meshStandardMaterial color="#DDA69E" metalness={0.94} roughness={0.18} />
      </mesh>
      <mesh>
        <torusGeometry args={[0.985, 0.022, 16, 84]} />
        <meshStandardMaterial color="#F7DFD8" metalness={0.98} roughness={0.1} />
      </mesh>
      <mesh position={[0, 1.0, 0]}>
        <octahedronGeometry args={[0.065, 0]} />
        <meshPhysicalMaterial color="#FFFFFF" transmission={0.95} ior={2.42} thickness={0.4} roughness={0.02} iridescence={0.85} flatShading />
      </mesh>
    </group>
  );
}

/* ───── 3. SILUETA 3D DE NOVIO Y NOVIA ───── */
function SiluetaNovios3D({ position, rotation, scale = 1 }) {
  const { novioGeo, noviaGeo, cabezaNovioGeo, cabezaNoviaGeo, chongoGeo, corazonGeo } = useMemo(() => {
    const bevel = { depth: 0.07, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 4 };

    const sNovio = new THREE.Shape();
    sNovio.moveTo(-0.46, -0.82);
    sNovio.lineTo(-0.46, 0.12);
    sNovio.quadraticCurveTo(-0.54, 0.42, -0.52, 0.56);
    sNovio.quadraticCurveTo(-0.45, 0.64, -0.32, 0.64);
    sNovio.quadraticCurveTo(-0.18, 0.64, -0.11, 0.52);
    sNovio.lineTo(-0.04, 0.24);
    sNovio.lineTo(-0.16, 0.08);
    sNovio.lineTo(-0.18, -0.82);
    sNovio.lineTo(-0.29, -0.82);
    sNovio.lineTo(-0.32, -0.2);
    sNovio.lineTo(-0.36, -0.82);
    sNovio.closePath();

    const cNovio = new THREE.Shape();
    cNovio.absarc(-0.32, 0.82, 0.135, 0, Math.PI * 2, false);

    const sNovia = new THREE.Shape();
    sNovia.moveTo(-0.06, -0.82);
    sNovia.quadraticCurveTo(0.06, -0.32, 0.12, 0.16);
    sNovia.lineTo(0.02, 0.34);
    sNovia.quadraticCurveTo(0.11, 0.54, 0.22, 0.57);
    sNovia.quadraticCurveTo(0.34, 0.57, 0.38, 0.45);
    sNovia.quadraticCurveTo(0.37, 0.26, 0.36, 0.14);
    sNovia.bezierCurveTo(0.48, -0.22, 0.66, -0.58, 0.78, -0.82);
    sNovia.quadraticCurveTo(0.36, -0.87, -0.06, -0.82);
    sNovia.closePath();

    const cNovia = new THREE.Shape();
    cNovia.absarc(0.22, 0.74, 0.125, 0, Math.PI * 2, false);

    const cChongo = new THREE.Shape();
    cChongo.absarc(0.36, 0.78, 0.062, 0, Math.PI * 2, false);

    const sCor = new THREE.Shape();
    sCor.moveTo(0, 0.03);
    sCor.bezierCurveTo(0, 0.09, -0.09, 0.09, -0.09, 0.02);
    sCor.bezierCurveTo(-0.09, -0.04, 0, -0.09, 0, -0.12);
    sCor.bezierCurveTo(0, -0.09, 0.09, -0.04, 0.09, 0.02);
    sCor.bezierCurveTo(0.09, 0.09, 0, 0.09, 0, 0.03);

    return {
      novioGeo: new THREE.ExtrudeGeometry(sNovio, bevel),
      noviaGeo: new THREE.ExtrudeGeometry(sNovia, bevel),
      cabezaNovioGeo: new THREE.ExtrudeGeometry(cNovio, bevel),
      cabezaNoviaGeo: new THREE.ExtrudeGeometry(cNovia, bevel),
      chongoGeo: new THREE.ExtrudeGeometry(cChongo, bevel),
      corazonGeo: new THREE.ExtrudeGeometry(sCor, { ...bevel, depth: 0.04 }),
    };
  }, []);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh position={[0.06, 0.06, -0.04]}>
        <torusGeometry args={[1.05, 0.022, 20, 96]} />
        <meshStandardMaterial color="#D9B35C" metalness={0.94} roughness={0.2} />
      </mesh>
      <mesh geometry={novioGeo}><meshStandardMaterial color="#C89F5D" metalness={0.88} roughness={0.24} /></mesh>
      <mesh geometry={cabezaNovioGeo}><meshStandardMaterial color="#C89F5D" metalness={0.88} roughness={0.24} /></mesh>
      <mesh geometry={noviaGeo} position={[0, 0, 0.015]}><meshStandardMaterial color="#E7B7B3" metalness={0.82} roughness={0.22} /></mesh>
      <mesh geometry={cabezaNoviaGeo} position={[0, 0, 0.015]}><meshStandardMaterial color="#E7B7B3" metalness={0.82} roughness={0.22} /></mesh>
      <mesh geometry={chongoGeo} position={[0, 0, 0.015]}><meshStandardMaterial color="#E7B7B3" metalness={0.82} roughness={0.22} /></mesh>
      <mesh geometry={corazonGeo} position={[-0.04, 1.06, 0.02]}><meshStandardMaterial color="#D96A70" metalness={0.5} roughness={0.25} /></mesh>
    </group>
  );
}

/* ───── 4. CINTAS DORADAS FLUIDAS EN 3D ───── */
function CintasFluidas() {
  const ref = useRef();

  const { cinta1, cinta2 } = useMemo(() => {
    const pts1 = [];
    const pts2 = [];
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * Math.PI * 2;
      pts1.push(new THREE.Vector3((i - 20) * 0.42, Math.sin(t * 1.4) * 1.6 + 0.6, Math.cos(t) * 1.4 - 3.6));
      pts2.push(new THREE.Vector3((i - 20) * 0.42, Math.cos(t * 1.2) * 1.5 - 1.2, Math.sin(t) * 1.2 - 4.0));
    }
    return {
      cinta1: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts1), 96, 0.018, 12, false),
      cinta2: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 96, 0.014, 12, false),
    };
  }, []);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.z = Math.sin(t * 0.25) * 0.06;
    ref.current.position.y = Math.sin(t * 0.4) * 0.25;
  });

  return (
    <group ref={ref}>
      <mesh geometry={cinta1}>
        <meshStandardMaterial color="#DFBA69" metalness={0.95} roughness={0.18} transparent opacity={0.65} />
      </mesh>
      <mesh geometry={cinta2}>
        <meshStandardMaterial color="#E6B2AE" metalness={0.85} roughness={0.22} transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

/* ───── 5. PÉTALOS / CRISTALES 3D FLOTANDO EN GPU ───── */
function Petalos3D({ count = 42 }) {
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const petaloGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.09, 0.07, 0.11, 0.22, 0, 0.28);
    s.bezierCurveTo(-0.11, 0.22, -0.09, 0.07, 0, 0);
    return new THREE.ShapeGeometry(s, 8);
  }, []);

  const particulas = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * 13,
        y: (Math.random() - 0.5) * 11,
        z: -1.2 - Math.random() * 4.5,
        speedY: 0.18 + Math.random() * 0.28,
        speedRot: 0.4 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        scale: 0.55 + Math.random() * 0.75,
      })),
    [count]
  );

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    particulas.forEach((p, i) => {
      p.y -= p.speedY * delta;
      if (p.y < -5.8) p.y = 5.8;

      dummy.position.set(p.x + Math.sin(t * 0.6 + p.phase) * 0.45, p.y, p.z);
      dummy.rotation.set(t * p.speedRot + p.phase, t * p.speedRot * 0.7, Math.sin(t + p.phase));
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[petaloGeo, null, count]}>
      <meshStandardMaterial color="#F2C6CC" roughness={0.35} metalness={0.25} side={THREE.DoubleSide} transparent opacity={0.72} />
    </instancedMesh>
  );
}

/* ───── ESCENA PRINCIPAL ───── */
function ElementosAmbientales() {
  const grupoRef = useRef();
  const nodoObjetivoRef = useRef(0);
  const impulsoRef = useRef(0);

  useEffect(() => {
    const onCambio = (e) => {
      const idx = e?.detail?.indice ?? 0;
      nodoObjetivoRef.current = idx;
      impulsoRef.current = 1;
    };
    window.addEventListener("boda:nodo-cambio", onCambio);
    return () => window.removeEventListener("boda:nodo-cambio", onCambio);
  }, []);
  const { viewport } = useThree();
  const esMovil = viewport.width < 6;
  const xOffset = esMovil ? 1.55 : 2.95;
  const escalaBase = esMovil ? 0.68 : 0.95;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const scrollY = window.scrollY || 0;
    const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
    const progreso = scrollY / maxScroll;

    if (grupoRef.current) {
      const idx = nodoObjetivoRef.current;
      const anguloCaja = idx < 0 ? 0 : (idx / 8) * Math.PI * 2;
      impulsoRef.current = Math.max(0, impulsoRef.current - dt * 1.35);
      const wave = Math.sin(impulsoRef.current * Math.PI);

      grupoRef.current.rotation.y = THREE.MathUtils.lerp(
        grupoRef.current.rotation.y,
        anguloCaja + state.pointer.x * 0.14,
        dt * 3.8
      );
      grupoRef.current.rotation.x = THREE.MathUtils.lerp(
        grupoRef.current.rotation.x,
        Math.sin(anguloCaja) * 0.22 - state.pointer.y * 0.08,
        dt * 3.8
      );
      grupoRef.current.position.z = THREE.MathUtils.lerp(
        grupoRef.current.position.z,
        idx < 0 ? -0.8 : wave * 0.95 - (idx % 2) * 0.25,
        dt * 4.2
      );
      grupoRef.current.position.y = THREE.MathUtils.lerp(
        grupoRef.current.position.y,
        idx < 0 ? 0 : Math.cos(anguloCaja) * 0.45,
        dt * 3.5
      );
    }
  });

  return (
    <>
      <CintasFluidas />
      <Petalos3D count={42} />

      <group ref={grupoRef}>
        <Float speed={1.4} rotationIntensity={0.3} floatIntensity={0.45}>
          <AnilloCompromiso position={[-xOffset, 0.95, -1.2]} rotation={[0.32, 0.45, -0.22]} scale={escalaBase * 1.05} />
        </Float>
        <Float speed={1.1} rotationIntensity={0.2} floatIntensity={0.35}>
          <SiluetaNovios3D position={[xOffset * 0.95, 1.35, -1.6]} rotation={[0.08, -0.28, -0.05]} scale={escalaBase * 0.82} />
        </Float>
        <Float speed={1.6} rotationIntensity={0.35} floatIntensity={0.4}>
          <ArgollaMatrimonio position={[xOffset, -1.15, -1.4]} rotation={[-0.35, -0.55, 0.25]} scale={escalaBase * 0.92} />
        </Float>
        <Sparkles count={75} scale={[13, 14, 6]} size={2.4} speed={0.35} color="#D4AF37" opacity={0.58} />
      </group>
    </>
  );
}

export default function EscenaFondo3D() {
  return (
    <div className="fondo-3d-fijo" aria-hidden="true">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 6.4], fov: 44 }} gl={{ alpha: true, antialias: true }}>
        <ambientLight intensity={0.68} />
        <directionalLight position={[5, 7, 6]} intensity={1.65} color="#FFF8EE" />
        <pointLight position={[-5, 3, 4]} intensity={1.1} color="#FFE4C4" />
        <pointLight position={[4, -3, 3]} intensity={0.85} color="#F2BACC" />
        <Environment preset="studio" environmentIntensity={0.85} />
        <ElementosAmbientales />
      </Canvas>
    </div>
  );
}
