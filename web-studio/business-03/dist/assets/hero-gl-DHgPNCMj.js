const Y=`
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`,K=`
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uLight;
uniform sampler2D uMask;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Studio reflections on a gently curved panel: two softboxes, a fill, and the
// faint red of a street signal. q is in panel space (x scaled by aspect).
vec3 env(vec2 q, float aspect) {
  float x = q.x / aspect - 0.5;
  float y = q.y + 0.06 * sin(x * 2.4 + 0.4) + 0.16 * x * x;
  vec3 col = mix(vec3(0.020, 0.026, 0.032), vec3(0.006, 0.008, 0.010), smoothstep(0.0, 0.9, y));
  float box1 = smoothstep(0.075, 0.0, abs(y - 0.70)) * smoothstep(0.62, 0.30, abs(x + 0.04));
  float box1core = smoothstep(0.03, 0.0, abs(y - 0.70)) * smoothstep(0.55, 0.25, abs(x + 0.04));
  float box2 = smoothstep(0.016, 0.0, abs(y - 0.545)) * smoothstep(0.6, 0.1, abs(x - 0.1));
  float fill = smoothstep(0.32, 0.0, abs(y - 0.18)) * 0.22;
  vec3 sky = vec3(0.62, 0.83, 0.93);
  col += sky * (box1 * 0.55 + box2 * 0.5) + vec3(0.92, 0.97, 1.0) * box1core * 0.55;
  col += vec3(0.16, 0.22, 0.27) * fill;
  float sig = smoothstep(0.010, 0.0, abs(y - 0.33 - 0.05 * x)) * smoothstep(0.42, 0.05, abs(x - 0.22));
  col += vec3(0.85, 0.10, 0.07) * sig * 0.55;
  return col;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * aspect, uv.y);

  float dry = texture2D(uMask, uv).r;
  float wet = 1.0 - smoothstep(0.18, 0.62, dry);

  // --- beads: three layers of jittered cells -------------------------------
  vec3 n = vec3(0.0, 0.0, 1.0);
  float inDrop = 0.0;
  float rim = 0.0;
  float shadow = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float scale = 7.0 + fi * fi * 6.5 + fi * 4.0;   // 7, 17.5, 40
    vec2 g = p * scale + vec2(fi * 13.7, fi * 7.1);
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float keep = step(0.22 + fi * 0.08, hash(id + fi * 31.0));
    vec2 c = (vec2(hash(id + 1.7), hash(id + 9.3)) - 0.5) * 0.46;
    float r = mix(0.10, 0.34, hash(id + 4.2 + fi)) * keep;
    vec2 d = f - c;
    d.y *= 1.0 + 0.18 * hash(id + 2.0);              // gravity: slightly taller
    float dist = length(d) / max(r, 1e-3);
    float m = (1.0 - step(1.0, dist)) * keep;
    if (m > 0.5 && inDrop < 0.5) {
      float h = sqrt(max(1.0 - dist * dist, 0.0));
      n = normalize(vec3(d / max(r, 1e-3) * 0.9, h));
      inDrop = 1.0;
      rim = smoothstep(0.55, 1.0, dist);
    }
    vec2 ds = d - vec2(0.05, -0.09) * r;
    shadow = max(shadow, keep * (1.0 - smoothstep(0.75, 1.15, length(ds) / max(r, 1e-3))) * 0.35);
  }
  inDrop *= wet;
  shadow *= wet * (1.0 - inDrop);

  // --- shading -------------------------------------------------------------
  vec2 refr = n.xy * -0.11 * inDrop;                 // a bead is a tiny inverted lens
  vec3 col = env(p + refr, aspect);

  // the wet film: unwiped paint is slightly hazed, wiped paint is deep and crisp
  vec3 hazed = col * 0.78 + vec3(0.028, 0.034, 0.04);
  col = mix(col * 1.08, hazed, wet * (1.0 - inDrop));
  col *= 1.0 - shadow;

  if (inDrop > 0.5) {
    col = col * mix(0.42, 1.06, 1.0 - rim);
    vec3 L = normalize(vec3(uLight - uv, 0.9));
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(n, H), 0.0), 90.0);
    float spec2 = pow(max(dot(n, normalize(vec3(0.3, 0.55, 1.0))), 0.0), 26.0) * 0.22;
    col += vec3(1.0) * spec * 1.25 + vec3(0.7, 0.86, 0.95) * spec2;
    col += vec3(0.62, 0.83, 0.93) * rim * 0.07;
  }

  // metallic flake: a few sparkles that drift with the light
  vec2 fc = floor(gl_FragCoord.xy / 2.0);
  float fl = hash(fc + floor(uTime * 0.7));
  float flake = step(0.9965, fl) * (0.35 + 0.65 * hash(fc + 3.3));
  col += vec3(0.75, 0.85, 0.95) * flake * (0.25 + 0.75 * (1.0 - wet)) * 0.5;

  // a fresh-wipe sheen at the edge of the dry area
  float edge = smoothstep(0.08, 0.35, dry) * (1.0 - smoothstep(0.35, 0.7, dry));
  col += vec3(0.55, 0.78, 0.92) * edge * 0.12;

  // vignette + gentle filmic curve
  vec2 vq = uv - 0.5;
  col *= 1.0 - dot(vq, vq) * 0.55;
  col = col / (col + vec3(0.62)) * 1.55;
  col = pow(col, vec3(0.92));
  gl_FragColor = vec4(col, 1.0);
}
`;function X(o,p,h){const l=o.createShader(p);if(o.shaderSource(l,h),o.compileShader(l),!o.getShaderParameter(l,o.COMPILE_STATUS)){const v=o.getShaderInfoLog(l);throw o.deleteShader(l),new Error(v||"shader compile failed")}return l}function j(o){const p=o.querySelector("[data-gl]"),h=window.matchMedia("(prefers-reduced-motion: reduce)").matches,l=window.matchMedia("(pointer: coarse)").matches,v=()=>window.dispatchEvent(new CustomEvent("ultrashine:gl-ready"));let e;try{e=p.getContext("webgl",{antialias:!1,alpha:!1,powerPreference:"low-power",preserveDrawingBuffer:!1})}catch{e=null}if(!e){o.classList.add("no-gl"),v();return}let s;try{if(s=e.createProgram(),e.attachShader(s,X(e,e.VERTEX_SHADER,Y)),e.attachShader(s,X(e,e.FRAGMENT_SHADER,K)),e.linkProgram(s),!e.getProgramParameter(s,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(s))}catch(t){console.warn("[ultrashine] WebGL unavailable, using static fallback.",t),o.classList.add("no-gl"),v();return}e.useProgram(s);const B=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,B),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);const P=e.getAttribLocation(s,"aPos");e.enableVertexAttribArray(P),e.vertexAttribPointer(P,2,e.FLOAT,!1,0,0);const G=e.getUniformLocation(s,"uRes"),q=e.getUniformLocation(s,"uTime"),z=e.getUniformLocation(s,"uLight");e.uniform1i(e.getUniformLocation(s,"uMask"),0);const u=document.createElement("canvas"),a=u.getContext("2d"),M=e.createTexture();e.bindTexture(e.TEXTURE_2D,M),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let T=0,y=0,n=256,c=256,g=!0;function S(){const t=o.getBoundingClientRect(),i=t.width<700?1.5:1.75,r=Math.min(window.devicePixelRatio||1,i),x=Math.max(1,Math.round(t.width*r)),E=Math.max(1,Math.round(t.height*r));if(x===T&&E===y)return;T=p.width=x,y=p.height=E,e.viewport(0,0,T,y),e.uniform2f(G,T,y);const m=u.width?a.getImageData(0,0,u.width,u.height):null;if(n=256,c=Math.max(64,Math.round(256*t.height/t.width)),u.width=n,u.height=c,a.fillStyle="#000",a.fillRect(0,0,n,c),m){const A=document.createElement("canvas");A.width=m.width,A.height=m.height,A.getContext("2d").putImageData(m,0,0),a.drawImage(A,0,0,n,c)}g=!0,d()}let w=null,R=[.72,.78];function k(t,i){const r=o.getBoundingClientRect();return[(t-r.left)/r.width*n,(i-r.top)/r.height*c,(t-r.left)/r.width,1-(i-r.top)/r.height]}function D(t,i){a.save(),a.strokeStyle="#fff",a.lineCap="round",a.lineJoin="round",a.lineWidth=n*.13,a.shadowColor="#fff",a.shadowBlur=n*.05,a.beginPath(),a.moveTo(t[0],t[1]),a.lineTo(i[0],i[1]),a.stroke(),a.restore(),g=!0}let b=!1;function N(t){const i=k(t.clientX,t.clientY);R=[i[2],i[3]],(t.pointerType==="mouse"||t.buttons||t.pointerType==="pen"||t.pointerType==="touch")&&(w&&D(w,i),w=i,b||(b=!0,o.classList.add("is-touched"))),d()}o.addEventListener("pointermove",N,{passive:!0}),o.addEventListener("pointerdown",t=>{w=k(t.clientX,t.clientY)},{passive:!0}),["pointerleave","pointercancel","pointerup"].forEach(t=>o.addEventListener(t,()=>{w=null},{passive:!0}));let f=null;function W(){f={t0:performance.now(),prev:null,dur:1700},d()}function H(t){if(!f)return;const i=Math.min(1,(t-f.t0)/f.dur),r=i<.5?4*i*i*i:1-Math.pow(-2*i+2,3)/2,x=(-.05+r*1.1)*n,E=(.62+Math.sin(r*Math.PI*1.6)*.16)*c,m=[x,E];f.prev&&D(f.prev,m),f.prev=m,R=[x/n,1-E/c+.1],i>=1&&(f=null)}let L=!0,_=0,U=0;const O=performance.now();let I=!0;function V(t){_=0,H(t),U++,!h&&U%5===0&&(a.fillStyle="rgba(0,0,0,0.035)",a.fillRect(0,0,n,c),g=!0),g&&(e.bindTexture(e.TEXTURE_2D,M),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,u),g=!1),e.uniform1f(q,h?0:(t-O)/1e3),e.uniform2f(z,R[0],R[1]),e.drawArrays(e.TRIANGLES,0,3),I&&(I=!1,o.classList.add("is-live"),v()),(!h&&L&&!document.hidden||f)&&d()}function d(){_||(_=requestAnimationFrame(V))}p.addEventListener("webglcontextlost",t=>{t.preventDefault(),cancelAnimationFrame(_),o.classList.remove("is-live"),o.classList.add("no-gl")}),new IntersectionObserver(([t])=>{L=t.isIntersecting,L&&d()},{threshold:.01}).observe(o),document.addEventListener("visibilitychange",()=>{document.hidden||d()}),new ResizeObserver(S).observe(o),S(),h&&D([-10,c*.66],[n*.62,c*.5]),d();let F=0;function C(t){clearTimeout(F),!h&&(F=setTimeout(()=>{L&&!document.hidden&&!(b&&!l)&&W(),l&&!b&&C(7e3)},t))}return{reveal(){C(250)}}}export{j as initHeroGL};
