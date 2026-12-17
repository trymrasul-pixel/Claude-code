import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Glow, SCOPE_H, SCOPE_TOP, Scrim, Vignette } from '../components/Overlays';
import { Title } from '../components/Type';
import { cue } from '../timeline';
import { C, ease, prog } from '../theme';
import { SceneProps } from './PhotoScenes';

/** 14 — Procedural golden justice scales, physically-based brushed metal, studio lighting. */

const gold = () => new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#d9b26a'), metalness: 1, roughness: 0.3, clearcoat: 0.35, clearcoatRoughness: 0.25, anisotropy: 0.6, envMapIntensity: 1.25 });
const darkGold = () => new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#a8823f'), metalness: 1, roughness: 0.42, envMapIntensity: 1.0 });

const lathe = (pts: [number, number][], seg = 96) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

const Env: React.FC = () => {
  const { gl, scene } = useThree();
  useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.035).texture;
    scene.environment = env;
    scene.fog = new THREE.Fog('#0b1d33', 5.5, 11);
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
  }, [gl, scene]);
  return null;
};

const Chain: React.FC<{ from: THREE.Vector3; to: THREE.Vector3; mat: THREE.Material }> = ({ from, to, mat }) => {
  const links = useMemo(() => {
    const d = to.clone().sub(from); const len = d.length(); const n = Math.max(4, Math.round(len / 0.07));
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    return Array.from({ length: n }).map((_, i) => ({ p: from.clone().add(d.clone().multiplyScalar((i + 0.5) / n)), q, r: i % 2 ? Math.PI / 2 : 0 }));
  }, [from, to]);
  const geo = useMemo(() => new THREE.TorusGeometry(0.026, 0.0065, 8, 16), []);
  return (
    <group>
      {links.map((l, i) => (
        <group key={i} position={l.p} quaternion={l.q}>
          <mesh geometry={geo} material={mat} rotation={[0, l.r, Math.PI / 2]} scale={[1, 1.5, 1]} castShadow />
        </group>
      ))}
    </group>
  );
};

const Pan: React.FC<{ mat: THREE.Material; chainMat: THREE.Material }> = ({ mat, chainMat }) => {
  const bowl = useMemo(() => lathe([[0, -0.06], [0.18, -0.055], [0.3, -0.03], [0.36, 0.01], [0.37, 0.02], [0.362, 0.026], [0.3, -0.016], [0.18, -0.04], [0, -0.045]]), []);
  const top = new THREE.Vector3(0, 0.82, 0);
  const anchors = [0, 1, 2].map((k) => new THREE.Vector3(Math.cos(k * 2.094 + 0.5) * 0.33, 0.02, Math.sin(k * 2.094 + 0.5) * 0.33));
  return (
    <group>
      <mesh geometry={bowl} material={mat} castShadow receiveShadow />
      {anchors.map((a, i) => <Chain key={i} from={a} to={top} mat={chainMat} />)}
      <mesh position={[0, 0.84, 0]} material={chainMat}><torusGeometry args={[0.04, 0.012, 12, 24]} /></mesh>
    </group>
  );
};

const Scales: React.FC<{ t: number; tilt: number }> = ({ tilt }) => {
  const m = useMemo(gold, []); const md = useMemo(darkGold, []);
  const base = useMemo(() => lathe([[0, 0], [0.62, 0], [0.62, 0.05], [0.56, 0.08], [0.5, 0.08], [0.48, 0.12], [0.4, 0.15], [0.32, 0.17], [0.3, 0.21], [0.22, 0.24], [0.14, 0.27], [0, 0.27]]), []);
  const column = useMemo(() => lathe([[0, 0.27], [0.085, 0.27], [0.09, 0.32], [0.07, 0.36], [0.06, 0.5], [0.05, 1.5], [0.06, 1.56], [0.085, 1.6], [0.06, 1.64], [0.05, 1.9], [0.07, 1.95], [0.1, 1.99], [0.07, 2.03], [0, 2.03]]), []);
  const finial = useMemo(() => lathe([[0, 2.03], [0.05, 2.06], [0.075, 2.12], [0.06, 2.18], [0.02, 2.24], [0.012, 2.34], [0, 2.4]]), []);
  const beamGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1.05, -0.012); s.quadraticCurveTo(0, -0.085, 1.05, -0.012); s.lineTo(1.05, 0.018); s.quadraticCurveTo(0, -0.02, -1.05, 0.018); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 48 });
    g.translate(0, 0, -0.025); return g;
  }, []);
  const pivotY = 1.96;
  const arm = 1.02;
  return (
    <group>
      <mesh geometry={base} material={md} castShadow receiveShadow />
      <mesh geometry={column} material={m} castShadow />
      <mesh geometry={finial} material={m} castShadow />
      <group position={[0, pivotY, 0]} rotation={[0, 0, tilt]}>
        <mesh geometry={beamGeo} material={m} castShadow />
        <mesh material={m}><sphereGeometry args={[0.07, 32, 24]} /></mesh>
        {[-1, 1].map((sgn) => (
          <group key={sgn} position={[sgn * arm, 0, 0]}>
            <mesh material={m} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.045, 0.014, 12, 28]} /></mesh>
            {/* pans hang plumb regardless of beam tilt */}
            <group rotation={[0, 0, -tilt]} position={[0, -0.9, 0]}>
              <Pan mat={m} chainMat={md} />
            </group>
          </group>
        ))}
      </group>
    </group>
  );
};

const Camera: React.FC<{ t: number }> = ({ t }) => {
  const { camera } = useThree();
  const a = -0.62 + 0.42 * t;               // slow orbit
  const r = 5.6 - 0.8 * t;                 // dolly in
  camera.position.set(Math.sin(a) * r, 1.05 + 0.35 * t, Math.cos(a) * r);
  camera.lookAt(-0.62 + 0.08 * t, 1.18, 0);
  return null;
};

export const S14: React.FC<SceneProps> = ({ len, from }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = ease.inOutSine(prog(f, 0, len));
  const s = f / fps;
  // beam settles toward equilibrium: damped oscillation
  const tilt = 0.075 * Math.exp(-s * 0.65) * Math.cos(s * 2.1 + 0.4);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <div style={{ position: 'absolute', left: 0, top: SCOPE_TOP, width: 1920, height: SCOPE_H, background: `radial-gradient(ellipse 60% 75% at 62% 45%, #173a5e 0%, ${C.deep} 35%, ${C.midnight} 80%)` }}>
        <ThreeCanvas width={1920} height={SCOPE_H} camera={{ fov: 30, near: 0.1, far: 50, position: [0, 1.4, 6] }} gl={{ antialias: true, preserveDrawingBuffer: true, alpha: true }}>
          <Env />
          <Camera t={t} />
          <ambientLight intensity={0.15} color="#88a8d0" />
          <spotLight position={[-3.2, 5.5, 3.5]} angle={0.42} penumbra={0.85} intensity={95} color="#ffe2b0" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
          <directionalLight position={[3, 2.2, -3.5]} intensity={2.4} color="#7fd8e8" />
          <pointLight position={[0.5, 0.6, 2.2]} intensity={2.2} color="#ffd49a" distance={6} />
          <group position={[0.3, 0, 0]} rotation={[0, 0.25, 0]} scale={1.08}>
            <Scales t={t} tilt={tilt} />
          </group>
          {/* polished dark floor catching soft shadow */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
            <circleGeometry args={[30, 64]} />
            <meshStandardMaterial color="#0a1726" roughness={0.55} metalness={0.1} />
          </mesh>
        </ThreeCanvas>
      </div>
      {/* volumetric key-light shaft */}
      <AbsoluteFill style={{ background: 'linear-gradient(118deg, rgba(255,226,170,0) 28%, rgba(255,226,170,0.07) 40%, rgba(255,226,170,0) 54%)', mixBlendMode: 'screen' }} />
      <Glow x={64} y={40} r={30} a={0.08} color="255,214,150" />
      <Scrim side="left" strength={0.55} size={46} />
      <Vignette strength={0.5} />
      <div style={{ position: 'absolute', left: 120, top: 640 }}>
        <Title lines={['ҚЫЛМЫСТЫҚ', 'ҚҰҚЫҚ']} at={cue('qylmystyq') - from} out={len - 20} size={112} eyebrow={{ n: 5 }} />
      </div>
    </AbsoluteFill>
  );
};
