import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { continueRender, delayRender, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { clamp01 } from '../theme';

/**
 * Depth-aware 2.5D photograph (WebGL2).
 *  - parallax: per-pixel offset proportional to (depth - parallaxFocus); depth maps are
 *    bilateral-smoothed upstream so faces/hands/text move as rigid layers (no warping)
 *  - depth of field with focus pulls (poisson-disc gather weighted by circle of confusion)
 *  - ambient life: sky drift (far plane only), cloth ripple (flag), light breathing
 *  - unified colour grade (lift/gain, saturation, contrast, warmth)
 *  - cylinder page-curl (Constitution page turn) revealing the scene below
 * Falls back to a CSS-transformed <Img> if WebGL2 is unavailable.
 */
export type Cam = {
  zoom: number; cx: number; cy: number; rot?: number;   // framing (cx/cy = image uv of view centre)
  px?: number; py?: number;                              // parallax vector (uv units at depth extremes)
  pfocus?: number;                                       // depth that stays fixed under parallax
  focus?: number; blur?: number;                         // DOF: focus depth (0 far..1 near), max blur px
};
export type Grade = { lift?: [number, number, number]; gain?: [number, number, number]; sat?: number; contrast?: number; warm?: number; exposure?: number };
export type Ambient = { sky?: number; cloth?: number; breathe?: number };

type Props = {
  img: string; depth?: string;
  from: Cam; to: Cam; mid?: Cam; midAt?: number;
  progress: number;           // 0..1 over the shot (caller controls easing)
  grade?: Grade; ambient?: Ambient;
  curl?: number;              // -1 = off, 0..1 page curl progress
  width?: number; height?: number;
  style?: React.CSSProperties;
};

const VS = `#version 300 es
in vec2 p; out vec2 vUv;
void main(){ vUv = p*0.5+0.5; vUv.y = 1.0 - vUv.y; gl_Position = vec4(p,0.,1.); }`;

const FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uImg, uDep;
uniform vec2 uRes; uniform float uImgA;
uniform float uZoom, uRot; uniform vec2 uCen, uPar; uniform float uPF, uFocus, uBlur, uT;
uniform vec3 uAmb; uniform vec3 uLift, uGain; uniform float uSat, uCon, uWarm, uExp;
uniform float uCurl, uHasDep;

float dep(vec2 uv){ return uHasDep > 0.5 ? texture(uDep, uv).r : 0.5; }

vec2 viewToImg(vec2 uv){
  float V = uRes.x/uRes.y;
  vec2 q = (uv-0.5)*vec2(V,1.0);
  float c = cos(uRot), s = sin(uRot);
  q = vec2(c*q.x - s*q.y, s*q.x + c*q.y);
  vec2 r = vec2(min(1.0, V/uImgA)/V, min(1.0, uImgA/V));
  return uCen + q*r/uZoom;
}

vec3 grade(vec3 c, vec2 iuv, float d){
  c *= uExp;
  // gentle filmic shoulder
  c = c/(1.0+0.18*c);
  c *= 1.18;
  float l = dot(c, vec3(0.2126,0.7152,0.0722));
  c = mix(vec3(l), c, uSat);
  c = c*uGain + uLift*(1.0-c);
  c = mix(c, c*c*(3.0-2.0*c), uCon);
  c.r *= 1.0+0.07*uWarm; c.b *= 1.0-0.08*uWarm; c.g *= 1.0+0.015*uWarm;
  return clamp(c,0.0,1.0);
}

vec3 sampleScene(vec2 uv){
  vec2 iuv = viewToImg(uv);
  // parallax (two iterations of offset mapping)
  float d = dep(iuv);
  vec2 off = uPar*(d-uPF);
  float d2 = dep(iuv+off);
  off = uPar*(mix(d,d2,0.5)-uPF);
  iuv += off;
  float dd = dep(iuv);
  // ambient: far-plane sky drift
  float far = smoothstep(0.22, 0.04, dd);
  iuv.x += uAmb.x*uT*far;
  // ambient: cloth ripple (near layers), very small to protect the emblem
  float near = smoothstep(0.35, 0.65, dd);
  float w = sin(iuv.x*11.0 - uT*2.4 + iuv.y*4.0);
  iuv.y += uAmb.y*near*w*0.0016;
  iuv.x += uAmb.y*near*cos(iuv.y*9.0 - uT*1.9)*0.0008;
  // depth of field
  vec3 col;
  if (uBlur > 0.05) {
    float coc = uBlur*smoothstep(0.03, 0.42, abs(dd-uFocus));
    float Vv = uRes.x/uRes.y;
    vec2 rr = vec2(min(1.0, Vv/uImgA)/Vv, min(1.0, uImgA/Vv));
    const vec2 P[12] = vec2[12](vec2(-0.326,-0.406),vec2(-0.840,-0.074),vec2(-0.696,0.457),vec2(-0.203,0.621),
      vec2(0.962,-0.195),vec2(0.473,-0.480),vec2(0.519,0.767),vec2(0.185,-0.893),vec2(0.507,0.064),
      vec2(0.896,0.412),vec2(-0.322,-0.933),vec2(-0.792,-0.598));
    vec3 acc = texture(uImg, iuv).rgb; float wsum = 1.0;
    vec2 scale = vec2(coc/uRes.y)*rr/uZoom;
    for (int i=0;i<12;i++){
      vec2 t = iuv + P[i]*scale;
      float td = dep(t);
      float tw = mix(0.35, 1.0, smoothstep(0.0, 0.25, abs(td-uFocus)));
      acc += texture(uImg, t).rgb*tw; wsum += tw;
    }
    col = acc/wsum;
  } else col = texture(uImg, iuv).rgb;
  // light breathing on far plane (sun glow)
  col *= 1.0 + uAmb.z*far*0.06*sin(uT*0.9);
  col *= 1.0 + uAmb.y*near*0.05*w;
  return grade(col, iuv, dd);
}

void main(){
  vec2 uv = vUv;
  if (uCurl < 0.0) { o = vec4(sampleScene(uv),1.0); return; }
  // ---- cylinder page curl: fold line sweeps right->left at an angle ----
  float A = uRes.x/uRes.y;
  vec2 P = vec2(uv.x*A, uv.y);
  vec2 n = normalize(vec2(1.0, 0.28));                 // direction toward the turned side
  float R = 0.16;
  float span = dot(vec2(A,1.0), n) + 2.6*R;
  float lineD = mix(dot(vec2(A,1.0),n) + 0.05, -2.6*R, uCurl);   // fold line position
  float d = dot(P, n) - lineD;
  vec4 outc = vec4(0.0);
  if (d < 0.0) {
    vec3 c = sampleScene(uv);
    float sh = smoothstep(-0.35, 0.0, d)*0.22;           // shading as the page lifts
    outc = vec4(c*(1.0-sh),1.0);
  } else if (d < R) {
    float a1 = asin(d/R);
    vec2 Pb = P - n*d + n*(R*(3.14159265 - a1));         // back face (top of the roll)
    vec2 ub = vec2(Pb.x/A, Pb.y);
    if (ub.x>=0.0 && ub.x<=1.0 && ub.y>=0.0 && ub.y<=1.0) {
      vec3 paper = vec3(0.93,0.90,0.83);
      vec3 ghost = sampleScene(vec2(1.0-ub.x, ub.y));
      float l = dot(ghost, vec3(0.33));
      float shade = 0.72 + 0.28*sin(a1);
      outc = vec4((paper*0.86 + l*0.14)*shade, 1.0);
    } else {
      vec2 Pf = P - n*d + n*(R*a1);
      vec2 uf = vec2(Pf.x/A, Pf.y);
      vec3 c = sampleScene(uf);
      outc = vec4(c*(0.55+0.45*cos(a1)), 1.0);
    }
  } else {
    // cast shadow of the curl onto the revealed scene
    float sh = (1.0 - smoothstep(R, R+0.22, d))*0.42;
    outc = vec4(0.0,0.0,0.0,sh);
  }
  o = vec4(outc.rgb*outc.a, outc.a);
}`;

const caches = new Map<string, HTMLImageElement>();
const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    if (caches.has(src)) return res(caches.get(src)!);
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => { caches.set(src, im); res(im); };
    im.onerror = rej;
    im.src = src;
  });

const mixCam = (a: Cam, b: Cam, t: number): Required<Cam> => {
  const m = (x: number | undefined, y: number | undefined, dflt: number) => (x ?? dflt) + ((y ?? dflt) - (x ?? dflt)) * t;
  return {
    zoom: m(a.zoom, b.zoom, 1), cx: m(a.cx, b.cx, 0.5), cy: m(a.cy, b.cy, 0.5), rot: m(a.rot, b.rot, 0),
    px: m(a.px, b.px, 0), py: m(a.py, b.py, 0), pfocus: m(a.pfocus, b.pfocus, 0.5),
    focus: m(a.focus, b.focus, 0.5), blur: m(a.blur, b.blur, 0),
  };
};

export const DepthPhoto: React.FC<Props> = ({ img, depth, from, to, mid, midAt = 0.5, progress, grade = {}, ambient = {}, curl = -1, width, height, style }) => {
  const frame = useCurrentFrame();
  const { width: vw, height: vh, fps } = useVideoConfig();
  const W = width ?? vw, H = height ?? vh;
  const canvas = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<{ gl: WebGL2RenderingContext; prog: WebGLProgram; imgA: number; hasDep: boolean } | null>(null);
  const [handle] = useState(() => delayRender('DepthPhoto ' + img));
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [im, dm] = await Promise.all([loadImage(staticFile(img)), depth ? loadImage(staticFile(depth)) : Promise.resolve(null)]);
        if (cancelled) return;
        const cv = canvas.current!;
        const gl = cv.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, alpha: true });
        if (!gl) throw new Error('no webgl2');
        const sh = (type: number, src: string) => {
          const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
          if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
          return s;
        };
        const prog = gl.createProgram()!;
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
        gl.useProgram(prog);
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        const tex = (unit: number, source: HTMLImageElement, mip: boolean) => {
          const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
          if (mip) gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
        };
        tex(0, im, true);
        if (dm) tex(1, dm, false);
        gl.uniform1i(gl.getUniformLocation(prog, 'uImg'), 0);
        gl.uniform1i(gl.getUniformLocation(prog, 'uDep'), 1);
        glRef.current = { gl, prog, imgA: im.naturalWidth / im.naturalHeight, hasDep: !!dm };
        setReady(true);
      } catch (e) {
        console.warn('DepthPhoto fallback', img, e);
        setFailed(true);
      }
      continueRender(handle);
    })();
    return () => {
      cancelled = true;
      const g = glRef.current?.gl;
      g?.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [img, depth, handle]);

  const t = clamp01(progress);
  const cam = mid ? (t < midAt ? mixCam(from, mid, t / midAt) : mixCam(mid, to, (t - midAt) / (1 - midAt))) : mixCam(from, to, t);

  useLayoutEffect(() => {
    const g = glRef.current;
    if (!g || failed) return;
    const { gl, prog } = g;
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniform2f(u('uRes'), W, H);
    gl.uniform1f(u('uImgA'), g.imgA);
    gl.uniform1f(u('uZoom'), cam.zoom);
    gl.uniform1f(u('uRot'), (cam.rot * Math.PI) / 180);
    gl.uniform2f(u('uCen'), cam.cx, cam.cy);
    gl.uniform2f(u('uPar'), cam.px, cam.py);
    gl.uniform1f(u('uPF'), cam.pfocus);
    gl.uniform1f(u('uFocus'), cam.focus);
    gl.uniform1f(u('uBlur'), cam.blur);
    gl.uniform1f(u('uT'), frame / fps);
    gl.uniform3f(u('uAmb'), ambient.sky ?? 0, ambient.cloth ?? 0, ambient.breathe ?? 0);
    const lift = grade.lift ?? [0.018, 0.03, 0.06];
    const gain = grade.gain ?? [1, 0.985, 0.95];
    gl.uniform3f(u('uLift'), lift[0], lift[1], lift[2]);
    gl.uniform3f(u('uGain'), gain[0], gain[1], gain[2]);
    gl.uniform1f(u('uSat'), grade.sat ?? 0.9);
    gl.uniform1f(u('uCon'), grade.contrast ?? 0.18);
    gl.uniform1f(u('uWarm'), grade.warm ?? 0);
    gl.uniform1f(u('uExp'), grade.exposure ?? 1);
    gl.uniform1f(u('uCurl'), curl);
    gl.uniform1f(u('uHasDep'), g.hasDep ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  });

  if (failed) {
    // Polished fallback: CSS camera move on the plain photograph
    return (
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', width: W, height: H, ...style }}>
        <Img src={staticFile(img)} style={{
          position: 'absolute', width: '100%', height: '100%', objectFit: 'cover',
          transform: `scale(${cam.zoom}) translate(${(0.5 - cam.cx) * 100}%, ${(0.5 - cam.cy) * 100}%) rotate(${cam.rot}deg)`,
          filter: `saturate(${grade.sat ?? 0.9})`,
        }} />
      </div>
    );
  }
  return <canvas ref={canvas} width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: ready ? 1 : 0, ...style }} />;
};
