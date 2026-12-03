// WebGL2 post: transitions between two scene canvases, bloom + halation, god rays, grade, grain, letterbox.
import { W, H } from './util.js';

const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;
const COMMON = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p*=2.03; a*=.5; } return s; }
float luma(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
`;
const COMP = COMMON + `
uniform sampler2D A, B; uniform float mixp, mblur, time; uniform int mode; uniform vec2 res, ctr; uniform vec3 ringCol;
vec3 sA(vec2 u){ return texture(A, vec2(u.x, 1.-u.y)).rgb; }
vec3 sB(vec2 u){ return texture(B, vec2(u.x, 1.-u.y)).rgb; }
vec3 blurA(vec2 u, float r){ if(r<0.5) return sA(u); vec3 s=vec3(0); for(int i=0;i<12;i++){ float k=float(i)/11.-.5; s+=sA(u+vec2(k*r/res.x,0.)); } return s/12.; }
vec3 blurB(vec2 u, float r){ if(r<0.5) return sB(u); vec3 s=vec3(0); for(int i=0;i<12;i++){ float k=float(i)/11.-.5; s+=sB(u+vec2(k*r/res.x,0.)); } return s/12.; }
void main(){
  vec2 u = uv; float p = mixp; vec3 c;
  if(mode==0){ c = blurA(u, mblur); }
  else if(mode==1){ c = mix(blurA(u,mblur), blurB(u,mblur), smoothstep(0.,1.,p)); }
  else if(mode==2 || mode==5 || mode==6){
    float sc = mode==6 ? 2.2 : 4.0;
    float n = fbm(u*vec2(sc, sc*1.8) + vec2(time*0.15, 0.));
    float v = mode==6 ? n : 0.62*u.x + 0.38*n;
    float e = p*1.24 - 0.12; float soft = mode==6 ? 0.12 : 0.05;
    float m = smoothstep(v-soft, v+soft, e);
    float edge = 1. - abs(m*2.-1.);
    vec2 disp = mode==2 ? vec2(edge*0.05 + (1.-m)*p*0.03, -edge*0.01) : vec2(0.);
    vec3 a = blurA(u - disp, mblur + edge*40.), b = blurB(u, mblur);
    c = mix(a, b, m);
    if(mode==2) c += vec3(1.0,0.82,0.55)*edge*edge*0.3;
    if(mode==5) c = mix(c, vec3(0.16,0.09,0.04), edge*0.85) + vec3(1.,0.72,0.3)*pow(edge,6.)*1.6;
    if(mode==6){ float f = sin(3.14159*clamp(p,0.,1.)); c = mix(c, vec3(0.62,0.6,0.58)*(0.7+0.5*n), f*0.75*(0.4+0.6*n)); }
  }
  else if(mode==3){ vec3 a=blurA(u,mblur), b=blurB(u,mblur); c = mix(a,b,smoothstep(.42,.58,p)); float w = pow(sin(3.14159*clamp(p,0.,1.)),1.4); c = mix(c, vec3(1.,.93,.78)*1.1, w*0.68); }
  else if(mode==4){ float e = p; float sh = e*e*(3.-2.*e); vec3 a=blurA(u+vec2(sh*0.6,0.), 80.+mblur), b=blurB(u-vec2((1.-sh)*0.6,0.), 80.+mblur); c = mix(a,b,smoothstep(.35,.65,p)); }
  else if(mode==7){ // portal: A swirls and is pulled into the centre, B opens as a glowing disc
    vec2 asp = vec2(res.x/res.y, 1.); vec2 dv = (u - ctr) * asp; float r = length(dv);
    float pp = p*p; float ang = pp * 4.0 * exp(-r * 1.6); float zm = 1.0 - 0.65 * pp;
    vec2 ra = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * dv * zm;
    vec3 a = blurA(ctr + ra / asp, mblur + pp * 26.);
    float R = smoothstep(0.32, 1.0, p) * 2.1; float k = smoothstep(0.32, 0.36, p);
    vec2 rb = dv * mix(0.7, 1.0, smoothstep(0.3, 1.0, p));
    float tw = (1.0 - smoothstep(0.55, 1.0, p)) * 1.6 * exp(-r*2.0); vec2 rbb = mat2(cos(-tw), -sin(-tw), sin(-tw), cos(-tw)) * rb;
    vec2 bc = mix(vec2(0.5), ctr, smoothstep(0.35, 1.0, p)); vec3 b = blurB(bc + rbb / asp, mblur + (1.0 - p) * 18.);
    float inside = k * (1.0 - smoothstep(R - 0.03, R + 0.03, r));
    c = mix(a, b, inside);
    float ring = exp(-pow((r - R) / (0.018 + 0.05 * p), 2.)) * k * (1.0 - smoothstep(0.85, 1.0, p));
    float spark = pow(vn(vec2(atan(dv.y, dv.x) * 12.0, time * 4.0)), 3.0);
    c += ringCol * ring * (1.4 + 2.0 * spark) + ringCol * pp * 0.35 * exp(-r * 3.0) * (1.0 - k);
  }
  o = vec4(c,1.);
}`;
const BRIGHT = COMMON + `uniform sampler2D T; uniform float thr; void main(){ vec3 c=texture(T,uv).rgb; float l=luma(c); o=vec4(c*smoothstep(thr, thr+0.25, l),1.); }`;
const BLUR = COMMON + `uniform sampler2D T; uniform vec2 dir; void main(){ vec3 s=texture(T,uv).rgb*0.227; s+=(texture(T,uv+dir*1.38).rgb+texture(T,uv-dir*1.38).rgb)*0.316; s+=(texture(T,uv+dir*3.23).rgb+texture(T,uv-dir*3.23).rgb)*0.07; o=vec4(s,1.); }`;
const RAYS = COMMON + `uniform sampler2D T; uniform vec2 pos; uniform float thr; void main(){ vec2 d=(uv-pos)/48.*0.9; vec2 q=uv; float w=1.; vec3 s=vec3(0); float jit=h21(uv*913.); q-=d*jit; for(int i=0;i<48;i++){ vec3 c=texture(T,q).rgb; s+=c*smoothstep(thr,thr+.2,luma(c))*w; w*=0.955; q-=d; } o=vec4(s/18.,1.); }`;
const FINAL = COMMON + `
uniform sampler2D C, BL, BL2, R; uniform vec2 res; uniform float time, exposure, contrast, sat, bloom, hal, rays, vig, grain, ca, bars, fade, flash;
uniform vec3 lift, gamma, gain, raysCol;
vec3 tex(vec2 u){ return texture(C,u).rgb; }
void main(){
  vec2 u = uv; vec2 cc = u-.5;
  float r2 = dot(cc,cc);
  vec3 c; if(ca>0.){ vec2 off = cc*r2*ca*0.02; c = vec3(tex(u-off).r, tex(u).g, tex(u+off).b); } else c = tex(u);
  vec3 b1 = texture(BL,u).rgb, b2 = texture(BL2,u).rgb;
  c *= exposure;
  c += (b1*0.6+b2*0.6)*bloom;
  c += (b2*1.2)*vec3(1.,.38,.18)*hal;
  c += texture(R,u).rgb*raysCol*rays;
  c += flash;
  c = c/(1.+max(c-0.8,0.)*1.1);
  c = pow(max(c,0.), 1./gamma);
  c = c*gain + lift*(1.-c);
  float l = luma(c); c = mix(vec3(l), c, sat);
  c = clamp(c,0.,1.); c = mix(c, c*c*(3.-2.*c), contrast);
  c *= mix(1., smoothstep(0.95, 0.2, r2*2.2), vig);
  float g = h21(u*res + fract(time*61.7)*vec2(97.,31.)) + h21(u*res*0.5 + fract(time*13.1)*vec2(11.,57.)) - 1.;
  c += g*grain*(1.-l*0.55);
  c *= 1.-fade;
  float py = u.y*res.y; if(py < bars || py > res.y-bars) c = vec3(0.);
  c += (h21(u*res+time)-.5)/255.;
  o = vec4(c,1.);
}`;

export function createPost(cv) {
  const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false });
  if (!gl) throw new Error('webgl2 unavailable');
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const prog = fs => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const P = { comp: prog(COMP), bright: prog(BRIGHT), blur: prog(BLUR), rays: prog(RAYS), final: prog(FINAL) };
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const fbo = (w, h) => { const t = tex(w, h); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  const texA = tex(W, H), texB = tex(W, H);
  const comp = fbo(W, H), half = fbo(W / 2, H / 2), q1 = fbo(W / 4, H / 4), q2 = fbo(W / 4, H / 4), e1 = fbo(W / 8, H / 8), e2 = fbo(W / 8, H / 8), rays = fbo(W / 2, H / 2);
  const upload = (t, src) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); };
  const bindT = (unit, t, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); };
  const pass = (pr, target) => { gl.useProgram(pr.p); gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null); gl.viewport(0, 0, target ? target.w : W, target ? target.h : H); };
  const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  const blur = (src, tmp, dst, s) => { pass(P.blur, tmp); bindT(0, src.t, P.blur.u.T); gl.uniform2f(P.blur.u.dir, s / src.w, 0); draw(); pass(P.blur, dst); bindT(0, tmp.t, P.blur.u.T); gl.uniform2f(P.blur.u.dir, 0, s / src.h); draw(); };

  return function render(canvasA, canvasB, f) {
    upload(texA, canvasA); if (canvasB) upload(texB, canvasB);
    pass(P.comp, comp); bindT(0, texA, P.comp.u.A); bindT(1, canvasB ? texB : texA, P.comp.u.B);
    gl.uniform1f(P.comp.u.mixp, f.mix || 0); gl.uniform1i(P.comp.u.mode, canvasB ? f.mode : 0); gl.uniform1f(P.comp.u.mblur, f.mblur || 0); gl.uniform1f(P.comp.u.time, f.time); gl.uniform2f(P.comp.u.res, W, H); gl.uniform2f(P.comp.u.ctr, ...(f.ctr || [0.5, 0.5])); gl.uniform3fv(P.comp.u.ringCol, f.ringCol || [1, 0.8, 0.45]); draw();
    pass(P.bright, half); bindT(0, comp.t, P.bright.u.T); gl.uniform1f(P.bright.u.thr, f.thr ?? 0.62); draw();
    blur(half, q1, q2, 1.6); blur(q2, q1, q2, 2.6);
    blur(q2, e1, e2, 2.0); blur(e2, e1, e2, 3.2);
    if (f.rays > 0) { pass(P.rays, rays); bindT(0, comp.t, P.rays.u.T); gl.uniform2f(P.rays.u.pos, f.raysPos[0] / W, 1 - f.raysPos[1] / H); gl.uniform1f(P.rays.u.thr, f.raysThr ?? 0.6); draw(); }
    const u = P.final.u; pass(P.final, null);
    bindT(0, comp.t, u.C); bindT(1, q2.t, u.BL); bindT(2, e2.t, u.BL2); bindT(3, rays.t, u.R);
    gl.uniform2f(u.res, W, H); gl.uniform1f(u.time, f.time);
    gl.uniform1f(u.exposure, f.exposure ?? 1); gl.uniform1f(u.contrast, f.contrast ?? 0.2); gl.uniform1f(u.sat, f.sat ?? 1);
    gl.uniform1f(u.bloom, f.bloom ?? 0.4); gl.uniform1f(u.hal, f.hal ?? 0.15); gl.uniform1f(u.rays, f.rays || 0); gl.uniform3fv(u.raysCol, f.raysCol || [1, 0.85, 0.6]);
    gl.uniform1f(u.vig, f.vig ?? 0.45); gl.uniform1f(u.grain, f.grain ?? 0.035); gl.uniform1f(u.ca, f.ca ?? 0.6); gl.uniform1f(u.bars, f.bars || 0); gl.uniform1f(u.fade, f.fade || 0); gl.uniform1f(u.flash, f.flash || 0);
    gl.uniform3fv(u.lift, f.lift || [0, 0, 0]); gl.uniform3fv(u.gamma, f.gamma || [1, 1, 1]); gl.uniform3fv(u.gain, f.gain || [1, 1, 1]);
    draw();
  };
}
