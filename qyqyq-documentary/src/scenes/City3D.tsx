import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SCOPE_H, SCOPE_TOP, Scrim, Vignette } from '../components/Overlays';
import { Title } from '../components/Type';
import { cue } from '../timeline';
import { ease, prog } from '../theme';
import { SceneProps } from './PhotoScenes';

/**
 * 12 — Public order as an architectural maquette: ivory volumes, glass towers, a stylised
 * Baiterek, a signalised crossing. Cars brake and queue on red, pedestrians cross on green.
 * Tilt-shift depth of field is a custom post pass.
 */
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

const M = {
  ground: new THREE.MeshStandardMaterial({ color: '#a79f90', roughness: 0.95 }),
  road: new THREE.MeshStandardMaterial({ color: '#2b3440', roughness: 0.82 }),
  walk: new THREE.MeshStandardMaterial({ color: '#c4bcab', roughness: 0.92 }),
  paint: new THREE.MeshStandardMaterial({ color: '#f5f2ea', roughness: 0.7 }),
  ivory: new THREE.MeshStandardMaterial({ color: '#efe9de', roughness: 0.78 }),
  ivory2: new THREE.MeshStandardMaterial({ color: '#e3dccd', roughness: 0.8 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#1d3a5a', metalness: 0.55, roughness: 0.12, clearcoat: 1, envMapIntensity: 1.4 }),
  gold: new THREE.MeshPhysicalMaterial({ color: '#d4af67', metalness: 1, roughness: 0.28, envMapIntensity: 1.3 }),
  tree: new THREE.MeshStandardMaterial({ color: '#8d9873', roughness: 0.95 }),
  trunk: new THREE.MeshStandardMaterial({ color: '#7d6a52', roughness: 0.9 }),
  pole: new THREE.MeshStandardMaterial({ color: '#2a3442', roughness: 0.5, metalness: 0.4 }),
};
// architectural-model detailing: floor-slab grooves (and mullions on glass) in world space
const detail = (m: THREE.Material, floor: number, mull: number, dark: number) => {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <map_fragment>', `#include <map_fragment>
      float fl = step(fract(vWP.y*${floor.toFixed(1)}), 0.08) * step(0.06, vWP.y);
      float ml = ${mull.toFixed(1)} > 0.0 ? step(fract((vWP.x+vWP.z)*${mull.toFixed(1)}), 0.07) : 0.0;
      diffuseColor.rgb *= 1.0 - ${dark.toFixed(2)}*max(fl, ml);`);
  };
  return m;
};
detail(M.ivory, 7, 0, 0.16); detail(M.ivory2, 7, 0, 0.16); detail(M.glass, 9, 6, -0.6);
const carMats = ['#f5f2ea', '#102a43', '#d4af67', '#00afca', '#e9e3d6', '#800020'].map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, metalness: 0.3, clearcoat: 1, envMapIntensity: 1.2 }));
const pedMats = ['#f5f2ea', '#102a43', '#d4af67', '#3a5f7d', '#efe9de', '#00afca'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));

const T_RED = 1.9, T_PED = 2.5, T_CROSS_GO = 2.6;
const lampMat = (c: string, on: boolean) => new THREE.MeshStandardMaterial({ color: on ? c : '#1a1f27', emissive: on ? c : '#000', emissiveIntensity: on ? 2.6 : 0 });
const LAMPS: Record<string, THREE.Material> = {};
for (const c of ['#ff3b30', '#ffb020', '#2fe07a']) { LAMPS[c + '1'] = lampMat(c, true); LAMPS[c + '0'] = lampMat(c, false); }
const lamp = (on: boolean, c: string) => LAMPS[c + (on ? '1' : '0')];

const Setup: React.FC = () => {
  const { gl, scene } = useThree();
  useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.background = new THREE.Color('#1a3552');
    scene.fog = new THREE.Fog('#1a3552', 8, 19);
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 0.86;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  }, [gl, scene]);
  return null;
};

/** tilt-shift post pass: render to target, gather-blur outside the focus band */
const TiltShift: React.FC<{ focusY: number }> = ({ focusY }) => {
  const { gl, scene, camera, size } = useThree();
  const res = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(size.width, size.height, { samples: 4, type: THREE.HalfFloatType });
    const mat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: rt.texture }, uRes: { value: new THREE.Vector2(size.width, size.height) }, uFocus: { value: 0.5 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uFocus; varying vec2 vUv;
        void main(){ float d = max(0., abs(vUv.y-uFocus)-0.13); float r = d*26.0;
          vec4 c = texture2D(tDiffuse, vUv); float w=1.;
          for(int i=0;i<24;i++){ float a=float(i)*2.39996; float rr=sqrt(float(i)+0.5)/sqrt(24.)*r;
            vec2 o=vec2(cos(a),sin(a))*rr/uRes; c+=texture2D(tDiffuse,vUv+o); w+=1.; }
          gl_FragColor = c/w; }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    const qs = new THREE.Scene(); qs.add(quad);
    const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    return { rt, mat, qs, qc };
  }, [size.width, size.height]);
  useFrame(() => {
    res.mat.uniforms.uFocus.value = focusY;
    gl.setRenderTarget(res.rt); gl.render(scene, camera);
    gl.setRenderTarget(null); gl.render(res.qs, res.qc);
  }, 1);
  return null;
};

const Buildings: React.FC = () => {
  const items = useMemo(() => {
    const r = rng(11); const out: { x: number; z: number; w: number; d: number; h: number; m: THREE.Material; cap: boolean }[] = [];
    for (let gx = -9; gx <= 9; gx++) for (let gz = -7; gz <= 7; gz++) {
      const x = gx * 0.95, z = gz * 0.95;
      if (Math.abs(x) < 1.55 || Math.abs(z) < 1.55) continue;
      if (Math.hypot(x, z) > 9.5) continue;
      if (Math.hypot(x - 6.6, z + 2.4) < 1.0) continue;
      if (r() < 0.08) continue;
      const far = Math.hypot(x, z) / 8;
      const tower = r() < 0.2;
      const h = tower ? 1.8 + r() * 2.2 : 0.35 + r() * (0.7 + far * 1.5);
      out.push({ x, z, w: 0.55 + r() * 0.28, d: 0.55 + r() * 0.28, h, m: tower ? M.glass : r() < 0.5 ? M.ivory : M.ivory2, cap: !tower && r() < 0.14 });
    }
    return out;
  }, []);
  return (
    <group>
      {items.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]} castShadow receiveShadow material={b.m}><boxGeometry args={[b.w, b.h, b.d]} /></mesh>
          {b.cap && <mesh position={[0, b.h + 0.02, 0]} material={M.gold}><boxGeometry args={[b.w * 0.5, 0.04, b.d * 0.5]} /></mesh>}
        </group>
      ))}
      {/* stylised Baiterek: lattice trunk + golden sphere */}
      <group position={[6.6, 0, -2.4]}>
        <mesh position={[0, 1.4, 0]} material={M.ivory} castShadow><cylinderGeometry args={[0.09, 0.2, 2.8, 24]} /></mesh>
        {Array.from({ length: 10 }).map((_, k) => (
          <mesh key={k} position={[Math.cos(k * 0.628) * 0.24, 2.85, Math.sin(k * 0.628) * 0.24]} rotation={[Math.sin(k * 0.628) * 0.35, 0, -Math.cos(k * 0.628) * 0.35]} material={M.ivory}>
            <cylinderGeometry args={[0.012, 0.012, 0.6, 6]} />
          </mesh>
        ))}
        <mesh position={[0, 3.18, 0]} material={M.gold} castShadow><sphereGeometry args={[0.24, 40, 28]} /></mesh>
      </group>
    </group>
  );
};

const Trees: React.FC = () => {
  const pos = useMemo(() => {
    const p: [number, number][] = [];
    for (let k = -6; k <= 6; k++) { if (Math.abs(k) < 2) continue; const v = k * 0.72; p.push([v, -1.36], [v, 1.36], [-1.36, v], [1.36, v]); }
    return p;
  }, []);
  return <group>{pos.map(([x, z], i) => (
    <group key={i} position={[x, 0, z]}>
      <mesh position={[0, 0.06, 0]} material={M.trunk}><cylinderGeometry args={[0.012, 0.016, 0.12, 6]} /></mesh>
      <mesh position={[0, 0.17, 0]} material={M.tree} castShadow><sphereGeometry args={[0.09, 14, 10]} /></mesh>
    </group>
  ))}</group>;
};

const Streets: React.FC<{ s: number }> = ({ s }) => {
  const carRed = s > T_RED, amber = s > T_RED - 0.5 && s <= T_RED;
  const pedGreen = s > T_PED;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={M.ground}><circleGeometry args={[10, 64]} /></mesh>
      {/* roads */}
      <mesh position={[0, 0.005, 0]} receiveShadow material={M.road}><boxGeometry args={[20, 0.01, 1.6]} /></mesh>
      <mesh position={[0, 0.006, 0]} receiveShadow material={M.road}><boxGeometry args={[1.6, 0.01, 20]} /></mesh>
      {/* sidewalks */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <mesh key={i} position={[sx * 5.4, 0.025, sz * 5.4]} receiveShadow material={M.walk}><boxGeometry args={[9.2, 0.05, 9.2]} /></mesh>
      ))}
      {/* lane dashes */}
      {Array.from({ length: 22 }).map((_, k) => { const v = -10 + k * 0.95; if (Math.abs(v) < 2.2) return null; return (
        <group key={k}>
          <mesh position={[v, 0.012, 0]} material={M.paint}><boxGeometry args={[0.42, 0.004, 0.035]} /></mesh>
          <mesh position={[0, 0.012, v]} material={M.paint}><boxGeometry args={[0.035, 0.004, 0.42]} /></mesh>
        </group>); })}
      {/* zebra crossing across the main road, west of the junction */}
      {Array.from({ length: 8 }).map((_, k) => (
        <mesh key={k} position={[-1.3, 0.012, -0.7 + k * 0.2]} material={M.paint}><boxGeometry args={[0.5, 0.004, 0.1]} /></mesh>
      ))}
      <mesh position={[-1.68, 0.012, -0.4]} material={M.paint}><boxGeometry args={[0.04, 0.004, 0.8]} /></mesh>
      {/* signals */}
      {[[-1.66, -0.92], [-0.94, 0.92]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.28, 0]} material={M.pole}><cylinderGeometry args={[0.012, 0.012, 0.56, 8]} /></mesh>
          <mesh position={[0, 0.54, 0]} material={M.pole}><boxGeometry args={[0.07, 0.2, 0.07]} /></mesh>
          <mesh position={[i ? 0.04 : -0.04, 0.6, 0]} material={lamp(carRed, '#ff3b30')}><sphereGeometry args={[0.022, 10, 8]} /></mesh>
          <mesh position={[i ? 0.04 : -0.04, 0.54, 0]} material={lamp(amber, '#ffb020')}><sphereGeometry args={[0.022, 10, 8]} /></mesh>
          <mesh position={[i ? 0.04 : -0.04, 0.48, 0]} material={lamp(!carRed && !amber, '#2fe07a')}><sphereGeometry args={[0.022, 10, 8]} /></mesh>
          <mesh position={[0, 0.36, i ? -0.04 : 0.04]} material={lamp(pedGreen, '#2fe07a')}><boxGeometry args={[0.05, 0.05, 0.02]} /></mesh>
          <mesh position={[0, 0.42, i ? -0.04 : 0.04]} material={lamp(!pedGreen, '#ff3b30')}><boxGeometry args={[0.05, 0.05, 0.02]} /></mesh>
        </group>
      ))}
    </group>
  );
};

const carGeo = new RoundedBoxGeometry(0.5, 0.17, 0.26, 3, 0.06);
const cabGeo = new RoundedBoxGeometry(0.28, 0.12, 0.22, 3, 0.05);
const Car: React.FC<{ x: number; z: number; rotY: number; m: THREE.Material }> = ({ x, z, rotY, m }) => (
  <group position={[x, 0.1, z]} rotation={[0, rotY, 0]}>
    <mesh geometry={carGeo} material={m} castShadow />
    <mesh geometry={cabGeo} material={M.glass} position={[-0.02, 0.12, 0]} castShadow />
  </group>
);

const Traffic: React.FC<{ s: number }> = ({ s }) => {
  const cars: React.ReactNode[] = [];
  // Main road stops for the red. A car that cannot clear the zebra (x -1.55..-1.05)
  // before the walk signal queues behind the stop line (x -1.68), nose never past it.
  const GAP = 0.64;
  // eastbound (+x), lane z = +0.38 — listed front-first
  const stopE = -2.0;
  let qE = 0;
  [-3.0, -4.6, -7.0, -9.2].forEach((x0, i) => {
    const free = x0 + 1.55 * s;
    const passed = x0 + 1.55 * T_RED > stopE - 0.35; // already committed at the amber/red change
    const x = passed ? free : smin(free, stopE - GAP * qE++, 0.9);
    cars.push(<Car key={'e' + i} x={x} z={0.38} rotY={0} m={carMats[i % carMats.length]} />);
  });
  // westbound (-x), lane z = -0.38 — front-first; must be west of the zebra before T_PED
  const stopW = 1.95;
  let qW = 0;
  [1.0, 5.0, 6.6, 8.6].forEach((x0, i) => {
    const free = x0 - 1.5 * s;
    const passed = x0 - 1.5 * T_PED < -1.9;
    const x = passed ? free : -smin(-free, -(stopW + GAP * qW++), 0.9);
    cars.push(<Car key={'w' + i} x={x} z={-0.38} rotY={Math.PI} m={carMats[(i + 3) % carMats.length]} />);
  });
  // cross street gets green after the main road stops
  const go = Math.max(0, s - T_CROSS_GO);
  [-2.2, -3.0].forEach((z0, i) => {
    const z = z0 + 1.2 * go * go / (go + 0.6);
    cars.push(<Car key={'n' + i} x={-0.38} z={z} rotY={-Math.PI / 2} m={carMats[(i + 1) % carMats.length]} />);
  });
  [2.2, 3.1].forEach((z0, i) => {
    const z = z0 - 1.2 * go * go / (go + 0.6);
    cars.push(<Car key={'s' + i} x={0.38} z={z} rotY={Math.PI / 2} m={carMats[(i + 4) % carMats.length]} />);
  });
  // pedestrians cross on green (from north kerb to south kerb, along +z)
  const peds = [0, 1, 2, 3, 4, 5].map((k) => {
    const t = Math.max(0, s - T_PED - k * 0.14);
    const walk = t * 0.62;
    const z0 = -1.08 - (k % 2) * 0.12;
    const z = Math.min(z0 + walk, 1.2);
    const x = -1.42 + (k % 3) * 0.11;
    const bob = t > 0 && z < 1.2 ? Math.abs(Math.sin(t * 9 + k)) * 0.012 : 0;
    return (
      <group key={k} position={[x, 0.05 + bob, z]}>
        <mesh position={[0, 0.075, 0]} material={pedMats[k]} castShadow><capsuleGeometry args={[0.028, 0.08, 4, 10]} /></mesh>
        <mesh position={[0, 0.16, 0]} material={M.ivory} castShadow><sphereGeometry args={[0.024, 12, 10]} /></mesh>
      </group>
    );
  });
  return <group>{cars}{peds}</group>;
};

const Cam: React.FC<{ t: number }> = ({ t }) => {
  const { camera } = useThree();
  // elevated shot down the boulevard: buildings frame a canyon, crossing in the mid-ground
  camera.position.set(-7.6 + 2.2 * t, 2.7 - 0.55 * t, 0.85 - 0.35 * t);
  camera.lookAt(-0.2 - 0.5 * t, 0.15, -0.35 + 0.2 * t);
  return null;
};

export const S12: React.FC<SceneProps> = ({ len, from }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = ease.inOutSine(prog(f, 0, len));
  const s = f / fps;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <div style={{ position: 'absolute', left: 0, top: SCOPE_TOP, width: 1920, height: SCOPE_H }}>
        <ThreeCanvas width={1920} height={SCOPE_H} camera={{ fov: 32, near: 0.1, far: 60, position: [6, 5, 6] }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
          <Setup />
          <Cam t={t} />
          <hemisphereLight args={['#cfdcec', '#2e261c', 0.42]} />
          <directionalLight position={[-7, 3.4, 2.6]} intensity={3.2} color="#ffe6c8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0005} shadow-radius={4} />
          <directionalLight position={[6, 3, -6]} intensity={0.6} color="#8fd6e6" />
          <Streets s={s} />
          <Buildings />
          <Trees />
          <Traffic s={s} />
          <TiltShift focusY={0.5} />
        </ThreeCanvas>
      </div>
      <Scrim side="bottomLeft" strength={0.85} />
      <Vignette strength={0.5} />
      <div style={{ position: 'absolute', left: 120, top: 712 }}>
        <Title lines={['ӘКІМШІЛІК ҚҰҚЫҚ']} at={cue('akimshilik') - from} out={len - 26} size={110} eyebrow={{ n: 4 }} />
      </div>
    </AbsoluteFill>
  );
};
