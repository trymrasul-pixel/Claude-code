// 2.5D camera-projection layer: a depth-displaced background mesh (people removed) + a rigid, undistorted
// foreground plane for the teacher (her face is never warped). At the rest camera the frame equals the source image.
import * as THREE from 'three';

const NEAR = 2.0, FAR = 40.0;        // distance of depth=1 (nearest) and depth=0 (sky)
export const TAN_Y = Math.tan(THREE.MathUtils.degToRad(19)); // half-height of the image at distance 1
const ASPECT = 1672 / 941;
export const distOf = d => 1 / (1 / FAR + d * (1 / NEAR - 1 / FAR));

const MAXR = 6; // max effect regions per shot
const VS_BG = /* glsl */`
uniform sampler2D depthMap; uniform float tanY, aspect, nearI, farI, over;
varying vec2 vUv; varying float vD;
void main(){
  vec2 uv = (uv - 0.5) * (1.0 + 2.0 * over) + 0.5;           // overscan: extend past the frame edges
  vec2 cu = clamp(uv, 0.0, 1.0);
  float d = texture2D(depthMap, cu).r;
  float dist = 1.0 / (farI + d * (nearI - farI));
  vec2 ndc = uv * 2.0 - 1.0;
  vec3 p = vec3(ndc.x * tanY * aspect, ndc.y * tanY, -1.0) * dist;
  vUv = cu; vD = d;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const FX = /* glsl */`
uniform float time; uniform vec4 rBox[${MAXR}]; uniform vec4 rPar[${MAXR}]; uniform int rKind[${MAXR}]; uniform int nR;
uniform vec4 sky; // x: depth threshold, y: max v (from top, 0..1), z: amount, w: speed
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a * vnoise(p); p *= 2.03; a *= .5; } return s; }
float boxMask(vec2 uv, vec4 b, float soft){ // b = x0,y0,x1,y1 in image coords (y down)
  vec2 q = vec2(uv.x, 1.0 - uv.y);
  vec2 lo = smoothstep(b.xy - soft, b.xy + soft, q), hi = 1.0 - smoothstep(b.zw - soft, b.zw + soft, q);
  return lo.x * lo.y * hi.x * hi.y; }
vec2 warp(vec2 uv, float d, out float light){
  light = 1.0; vec2 o = vec2(0.0); vec2 q = vec2(uv.x, 1.0 - uv.y);
  // drifting, slowly boiling sky
  if (sky.z > 0.0){ float m = (1.0 - smoothstep(sky.x * 0.6, sky.x, d)) * (1.0 - smoothstep(sky.y - 0.06, sky.y, q.y));
    vec2 f = vec2(fbm(q * 3.0 + vec2(time * sky.w, 0.0)), fbm(q * 3.0 + vec2(5.2, time * sky.w * 0.7))) - 0.5;
    o += m * (f * sky.z + vec2(-sky.z * 0.25 * sin(time * 0.05), 0.0)); }
  for (int i = 0; i < ${MAXR}; i++){ if (i >= nR) break;
    vec4 b = rBox[i], P = rPar[i]; int k = rKind[i];
    if (k == 1){ // flag / banner: travelling wave growing away from the pole side (P.x: pole side 0=left 1=right 2=top, P.y amp, P.z freq, P.w speed)
      float m = boxMask(uv, b, 0.015); if (m <= 0.0) continue;
      float s = P.x < 0.5 ? (q.x - b.x) / (b.z - b.x) : P.x < 1.5 ? (b.z - q.x) / (b.z - b.x) : (q.y - b.y) / (b.w - b.y);
      s = clamp(s, 0.0, 1.0);
      float ph = s * P.z - time * P.w + q.y * 3.0;
      o += m * s * P.y * vec2(0.35 * sin(ph * 0.7 + 1.0), sin(ph));
      light *= 1.0 + m * s * 0.18 * cos(ph);
    } else if (k == 2){ // fire / lamp flicker (light only)
      float m = boxMask(uv, b, 0.03); float fl = 0.75 + 0.25 * sin(time * 13.0 + P.z) * sin(time * 7.3) + 0.2 * (vnoise(vec2(time * 9.0, P.z)) - 0.5);
      light *= 1.0 + m * P.y * fl;
      o += m * vec2(0.0, 0.004 * P.x * (vnoise(q * 40.0 + vec2(0.0, time * 6.0)) - 0.5));
    } else if (k == 3){ // rotating portal ring (P.xy radii, P.z angular speed, P.w ring inner fraction); b.xy = centre
      vec2 c = b.xy; vec2 dv = (q - c) / P.xy; float r = length(dv);
      float ring = smoothstep(P.w - 0.15, P.w + 0.05, r) * (1.0 - smoothstep(1.05, 1.35, r));
      float a = ring * P.z * (0.07 * sin(r * 11.0 - time * 2.4) + 0.05 * (fbm(vec2(atan(dv.y, dv.x) * 1.6, r * 4.0 - time * 0.5)) - 0.5));
      vec2 rd = mat2(cos(a), -sin(a), sin(a), cos(a)) * dv;
      vec2 nq = c + rd * P.xy; o += (nq - q) * vec2(1.0, -1.0);
      light *= 1.0 + ring * 0.25 * (0.5 + 0.5 * sin(time * 2.0 + r * 9.0));
    } else if (k == 4){ // water shimmer / heat haze
      float m = boxMask(uv, b, 0.02); o += m * P.y * vec2(sin(q.y * 220.0 + time * P.w), 0.35 * sin(q.x * 90.0 - time * P.w * 0.7));
      light *= 1.0 + m * P.x * (vnoise(q * vec2(60.0, 240.0) + vec2(time * 2.0, 0.0)) - 0.4);
    } else if (k == 5){ // foliage / cloth sway
      float m = boxMask(uv, b, 0.03); o += m * P.y * vec2(sin(time * P.w + q.y * P.z) + 0.5 * sin(time * P.w * 1.7 + q.x * P.z), 0.3 * cos(time * P.w * 1.3 + q.x * P.z));
    }
  }
  return uv + o;
}`;
const FS_BG = /* glsl */`
uniform sampler2D map; uniform vec3 tint; uniform float bright;
varying vec2 vUv; varying float vD;
${FX}
void main(){ float L; vec2 uv = warp(vUv, vD, L); vec3 c = texture2D(map, clamp(uv, 0.001, 0.999)).rgb * L * bright * tint;
  gl_FragColor = vec4(c, 1.0); }`;
const VS_FG = /* glsl */`
uniform float tanY, aspect, dist, breathe; uniform vec2 pivot; varying vec2 vUv;
void main(){ vUv = uv; vec2 u = uv;
  u = pivot + (u - pivot) * breathe;                          // uniform scale only: no deformation of the face
  vec2 ndc = u * 2.0 - 1.0; vec3 p = vec3(ndc.x * tanY * aspect, ndc.y * tanY, -1.0) * dist;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const FS_FG = /* glsl */`
uniform sampler2D map, mask; uniform vec3 tint; uniform float bright; varying vec2 vUv;
void main(){ float a = smoothstep(0.25, 0.75, texture2D(mask, vUv).r); if (a < 0.003) discard;
  gl_FragColor = vec4(texture2D(map, vUv).rgb * bright * tint, a); }`;

const loader = new THREE.TextureLoader();
const tex = async (url, color = true) => { const t = await loader.loadAsync(url); t.colorSpace = THREE.NoColorSpace; /* raw in, raw out */ t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.generateMipmaps = true; return t; };

export class Plate {
  // spec: { img, fx: [{kind, box:[x0,y0,x1,y1], par:[a,b,c,d]}], sky: [thr, vmax, amt, speed], fgDepth (optional) }
  constructor(spec) { this.spec = spec; this.ready = null; }
  load() {
    if (this.ready) return this.ready;
    const p = `assets/prep/${this.spec.img}`;
    this.ready = (async () => {
      const [src, bg, dep, bgdep, mask] = await Promise.all([tex(`assets/src/${this.spec.img}.png`), tex(`${p}_bg.jpg`), tex(`${p}_depth.png`, false), tex(`${p}_bgdepth.png`, false), tex(`${p}_mask.png`, false)]);
      // teacher plane distance: median depth under the mask (sampled on CPU from the depth image)
      const fgD = this.spec.fgDepth ?? await medianDepthUnderMask(dep.image, mask.image);
      this.fgDist = distOf(fgD);
      const fx = this.spec.fx || [];
      const box = [], par = [], kind = [];
      for (let i = 0; i < MAXR; i++) { const f = fx[i]; box.push(new THREE.Vector4(...(f ? f.box : [0, 0, 0, 0]))); par.push(new THREE.Vector4(...(f ? f.par : [0, 0, 0, 0]))); kind.push(f ? f.kind : 0); }
      const common = { time: { value: 0 }, rBox: { value: box }, rPar: { value: par }, rKind: { value: kind }, nR: { value: fx.length }, sky: { value: new THREE.Vector4(...(this.spec.sky || [0, 0, 0, 0])) }, tint: { value: new THREE.Color(1, 1, 1) }, bright: { value: 1 } };
      this.bgMat = new THREE.ShaderMaterial({ vertexShader: VS_BG, fragmentShader: FS_BG, uniforms: { ...common, map: { value: bg }, depthMap: { value: bgdep }, tanY: { value: TAN_Y }, aspect: { value: ASPECT }, nearI: { value: 1 / NEAR }, farI: { value: 1 / FAR }, over: { value: 0.12 } } });
      this.fgMat = new THREE.ShaderMaterial({ vertexShader: VS_FG, fragmentShader: FS_FG, transparent: true, depthTest: false, depthWrite: false,
        uniforms: { map: { value: src }, mask: { value: mask }, tanY: { value: TAN_Y }, aspect: { value: ASPECT }, dist: { value: this.fgDist }, breathe: { value: 1 }, pivot: { value: new THREE.Vector2(0.5, 0) }, tint: common.tint, bright: common.bright } });
      this.scene = new THREE.Scene();
      this.bgMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 384, 216), this.bgMat); this.bgMesh.frustumCulled = false;
      this.fgMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1), this.fgMat); this.fgMesh.frustumCulled = false; this.fgMesh.renderOrder = 1;
      this.scene.add(this.bgMesh, this.fgMesh);
      this.pivot = await maskPivot(mask.image); this.fgMat.uniforms.pivot.value.set(this.pivot[0], this.pivot[1]);
      this.textures = [src, bg, dep, bgdep, mask];
    })();
    return this.ready;
  }
  dispose() { if (!this.textures) return; for (const t of this.textures) t.dispose(); this.bgMat.dispose(); this.fgMat.dispose(); this.bgMesh.geometry.dispose(); this.fgMesh.geometry.dispose(); this.textures = null; this.ready = null; }
  update(t, look = {}) {
    this.bgMat.uniforms.time.value = t;
    const b = 1 + 0.0035 * Math.sin(t * 2 * Math.PI / 4.6); this.fgMat.uniforms.breathe.value = 1 / b;
    this.bgMat.uniforms.bright.value = look.bright ?? 1; this.bgMat.uniforms.tint.value.setRGB(...(look.tint || [1, 1, 1]));
  }
}
function pixels(img, w) { const h = Math.round(img.height * w / img.width); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h); return [x.getImageData(0, 0, w, h).data, w, h]; }
async function medianDepthUnderMask(dimg, mimg) {
  const [d, w, h] = pixels(dimg, 256), [m] = pixels(mimg, 256); const v = [];
  for (let i = 0; i < w * h; i++) if (m[i * 4] > 200) v.push(d[i * 4] / 255);
  v.sort((a, b) => a - b); return v.length ? v[Math.floor(v.length * 0.5)] : 0.8;
}
async function maskPivot(mimg) { // bottom-centre of the masked figure (uv, y up)
  const [m, w, h] = pixels(mimg, 256); let sx = 0, n = 0, ymax = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[(y * w + x) * 4] > 128) { sx += x; n++; ymax = Math.max(ymax, y); }
  return n ? [sx / n / w, 1 - ymax / h] : [0.5, 0];
}
// camera with position/rotation offsets and zoom (fov) relative to the projection camera
export function setCamera(cam, c) {
  cam.position.set(c.x || 0, c.y || 0, c.z || 0);
  cam.rotation.set(c.pitch || 0, c.yaw || 0, c.roll || 0, 'YXZ');
  cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(TAN_Y / (c.zoom || 1.08))); cam.updateProjectionMatrix();
}
// project an image point (uv, y down) at a given depth into screen pixels
export function project(cam, u, v, d = 0.0) {
  const dist = distOf(d); const p = new THREE.Vector3((u * 2 - 1) * TAN_Y * ASPECT * dist, (1 - v * 2) * TAN_Y * dist, -dist).project(cam);
  return [(p.x * 0.5 + 0.5) * 1920, (1 - (p.y * 0.5 + 0.5)) * 1080];
}
