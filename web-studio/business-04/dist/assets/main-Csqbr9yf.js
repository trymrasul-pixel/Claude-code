function oe(e){const t=document.documentElement,o=document.querySelector("[data-loader]");if(!t.classList.contains("is-loading"))return Promise.resolve();if(!o)return t.classList.remove("is-loading"),Promise.resolve();const n=[...o.querySelectorAll("[data-loader-led] i")],r=o.querySelector("[data-loader-state]"),u=Math.ceil(n.length/e.length);let i=0;const p=h=>{n.slice(h*u,h*u+u).forEach((a,d)=>{setTimeout(()=>a.classList.add("is-on"),d*45)}),i+=1,r&&(r.textContent=`${i} / ${e.length}`)},f=Promise.all(e.map((h,a)=>Promise.resolve(h).catch(()=>{}).then(()=>p(a)))),x=new Promise(h=>setTimeout(h,3e3));return Promise.race([f,x]).then(()=>new Promise(h=>{r&&(r.textContent=i===e.length?"Lights on":"Opening"),n.forEach(a=>a.classList.add("is-on"));try{sessionStorage.setItem("dc.loader","1")}catch{}setTimeout(()=>{o.classList.add("is-leaving");const a=()=>{t.classList.remove("is-loading"),o.remove()};let d=!1;o.addEventListener("transitionend",R=>{!d&&R.target.classList.contains("loader__shutter")&&(d=!0,a())}),setTimeout(()=>{d||(d=!0,a())},1100),setTimeout(h,200)},220)}))}const I={0:null,1:[480,1140],2:[480,1140],3:[480,1140],4:[480,1140],5:[480,1140],6:[480,1140]},ne=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],ae={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};function b(e){const t=Math.floor(e/60),o=e%60,n=(t+11)%12+1;return o?`${n}:${String(o).padStart(2,"0")} ${t<12?"AM":"PM"}`:`${n} ${t<12?"AM":"PM"}`}function W(e=new Date){const t=new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",weekday:"short",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(e),o=i=>{var p;return(p=t.find(f=>f.type===i))==null?void 0:p.value},n=o("hour"),r=o("minute"),u=o("second");return{day:ae[o("weekday")],minutes:Number(n)*60+Number(r),clock:`${n}:${r}:${u}`}}function re(e){for(let t=1;t<=7;t++){const o=(e+t)%7;if(I[o])return{d:o,i:t,at:I[o][0]}}return null}function se({day:e,minutes:t}){const o=I[e];if(o&&t>=o[0]&&t<o[1])return{open:!0,short:`Open · until ${b(o[1])}`,long:`Open now — until ${b(o[1])}`};if(o&&t<o[0])return{open:!1,short:`Closed · opens ${b(o[0])}`,long:`Opens today at ${b(o[0])}`};const n=re(e),r=n.i===1?"tomorrow":ne[n.d];return{open:!1,short:`Closed · opens ${r} ${b(n.at)}`,long:`Closed — opens ${r} at ${b(n.at)}`}}function ie(){let e;try{e=W()}catch{return}if(e.day===void 0||Number.isNaN(e.minutes))return;const t=se(e);document.querySelectorAll("[data-status]").forEach(n=>{n.classList.add(t.open?"is-open":"is-closed");const r=n.querySelector("[data-status-text]");r&&(r.textContent=t.short)}),document.querySelectorAll("[data-today-status]").forEach(n=>{n.textContent=t.long,(n.parentElement||n).classList.add(t.open?"is-open":"is-closed")}),document.querySelectorAll(`[data-hours] [data-day="${e.day}"]`).forEach(n=>{n.classList.add("is-today"),n.setAttribute("aria-current","date")});const o=document.querySelectorAll("[data-clock]");if(o.length){const n=()=>{const r=W().clock;o.forEach(u=>{u.textContent=r})};n(),setInterval(n,1e3)}}const G="dc.consent",q=2;function H(){try{const e=JSON.parse(localStorage.getItem(G)||"null");return e&&e.v===q?e:null}catch{return null}}function V(e){const t={v:q,maps:!!e,at:new Date().toISOString()};try{localStorage.setItem(G,JSON.stringify(t))}catch{}return t}const X=new Set;let L=null;function ce(e){X.add(e),L&&e(L)}function le(e){S(e)}function S(e){L=e,X.forEach(t=>t(e)),document.documentElement.dataset.maps=e.maps?"on":"off"}function de(){const e=H();if(e)return e;const t=navigator.globalPrivacyControl===!0;return{v:q,maps:!t,at:null}}function ue(){const e=document.querySelector("[data-consent]"),t=document.querySelector("[data-consent-dialog]");if(!e||!t)return;const o=navigator.globalPrivacyControl===!0,n=t.querySelector("[data-pref-maps]"),r=H();r?S(r):(S({v:q,maps:!o,at:null}),o&&(e.querySelector("[data-consent-gpc]").hidden=!1),e.hidden=!1,requestAnimationFrame(()=>e.classList.add("is-in")));const u=()=>{e.hidden=!0},i=f=>{S(V(f)),u()};e.querySelector("[data-consent-accept]").addEventListener("click",()=>i(!0)),e.querySelector("[data-consent-reject]").addEventListener("click",()=>i(!1));const p=()=>{n.checked=!!(L&&L.maps),typeof t.showModal=="function"?t.showModal():t.setAttribute("open","")};e.querySelector("[data-consent-manage]").addEventListener("click",p),document.querySelectorAll("[data-consent-open]").forEach(f=>f.addEventListener("click",p)),t.addEventListener("close",()=>{const f=t.returnValue;f==="accept"?i(!0):f==="reject"?i(!1):f==="save"&&i(n.checked),t.returnValue=""})}function fe(){document.querySelectorAll("[data-map]").forEach(he)}function he(e){const t=e.dataset.map,o=e.querySelector("[data-map-gate]"),n=e.querySelector("[data-map-allow]");let r=null;function u(i){i.maps&&!r?(r=document.createElement("iframe"),r.src=t,r.title="Google Map showing DC Auto Spa & Detailing at 5835 W Grand Ave, Chicago",r.loading="lazy",r.referrerPolicy="no-referrer-when-downgrade",e.appendChild(r),o.hidden=!0):!i.maps&&r&&(r.remove(),r=null,o.hidden=!1)}ce(u),n==null||n.addEventListener("click",()=>{S(V(!0));const i=document.querySelector("[data-consent]");i&&(i.hidden=!0)})}function me(){const e=document.querySelector("[data-header]");if(!e)return;const t=()=>e.classList.toggle("is-scrolled",window.scrollY>8);t(),window.addEventListener("scroll",t,{passive:!0})}function pe(){const e=document.querySelector("[data-menu-toggle]"),t=document.querySelector("[data-mobile-menu]");if(!e||!t)return;const o=e.querySelector(".menu-toggle__label"),n=r=>{var u;if(e.setAttribute("aria-expanded",String(r)),o.textContent=r?"Close":"Menu",r){const i=document.querySelector("[data-header]");i&&(t.style.top=Math.max(0,Math.round(i.getBoundingClientRect().bottom))+"px")}t.hidden=!r,t.classList.toggle("is-open",r),document.body.style.overflow=r?"hidden":"",r&&((u=t.querySelector("a"))==null||u.focus())};e.addEventListener("click",()=>n(e.getAttribute("aria-expanded")!=="true")),document.addEventListener("keydown",r=>{r.key==="Escape"&&e.getAttribute("aria-expanded")==="true"&&(n(!1),e.focus())}),t.addEventListener("click",r=>{r.target.closest("a")&&n(!1)}),window.matchMedia("(min-width: 901px)").addEventListener("change",r=>{r.matches&&n(!1)})}function ge(){const e=document.querySelectorAll("[data-reveal], [data-reveal-up]");if(!("IntersectionObserver"in window)){e.forEach(o=>o.classList.add("is-in"));return}const t=new IntersectionObserver(o=>{o.forEach(n=>{n.isIntersecting&&(n.target.classList.add("is-in"),t.unobserve(n.target))})},{rootMargin:"0px 0px -12% 0px"});e.forEach(o=>t.observe(o))}function ve(){const e=new Date().getFullYear();document.querySelectorAll("[data-year]").forEach(t=>{t.textContent=String(e)})}const ye=`
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`,we=`
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uLight;
uniform float uSplit;
uniform float uPower;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

// What the door of a black car reflects in a dark bay: ceiling tubes in the
// upper panel, the crease of the character line, the floor and an amber
// strip lamp low down. 'soft' widens everything (a dirty, hazed finish).
vec3 bay(vec2 uv, float soft) {
  float x = uv.x;
  // tumblehome: the upper door leans in, so reflections bend and compress
  float y = uv.y + 0.035 * sin(x * 2.6 + 0.6) + 0.05 * smoothstep(0.62, 1.0, uv.y) * (x - 0.5);
  vec3 col = mix(vec3(0.010, 0.011, 0.014), vec3(0.020, 0.022, 0.028), smoothstep(0.62, 1.0, y));
  float w = 1.0 + soft * 3.5;
  // ceiling tubes, in segments
  float f1 = fract(x * 1.35 + 0.08), f2 = fract(x * 1.35 + 0.55);
  float seg1 = smoothstep(0.10, 0.16 + 0.14 * soft, f1) * smoothstep(1.0, 0.97 - 0.14 * soft, f1);
  float seg2 = smoothstep(0.16, 0.22 + 0.14 * soft, f2) * smoothstep(1.0, 0.97 - 0.14 * soft, f2);
  float t1 = smoothstep(0.016 * w, 0.0, abs(y - 0.835)) * seg1;
  float t2 = smoothstep(0.010 * w, 0.0, abs(y - 0.905 + 0.02 * x)) * seg2;
  col += vec3(0.80, 0.86, 0.92) * (t1 * 0.85 + t2 * 0.55) / w;
  // a broad soft panel glow above the crease
  col += vec3(0.10, 0.11, 0.13) * smoothstep(0.25, 0.0, abs(y - 0.74)) * 0.6;
  // the character line: a crisp crease highlight with shadow beneath
  float crease = smoothstep(0.0035 * w, 0.0, abs(y - 0.615));
  col += vec3(0.85, 0.88, 0.95) * crease * 0.5 / w;
  col *= 1.0 - 0.55 * smoothstep(0.0, 0.05, 0.612 - y) * smoothstep(0.12, 0.05, 0.612 - y);
  // lower door: floor, and the amber strip lamp by the bay door
  float amber = smoothstep(0.012 * w, 0.0, abs(y - 0.205 - 0.03 * x)) * smoothstep(0.95, 0.35, abs(x - 0.42));
  col += vec3(0.96, 0.62, 0.12) * amber * 0.55 / w;
  col += vec3(0.05, 0.04, 0.03) * smoothstep(0.45, 0.0, y) * 0.5;
  return col;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 lp = vec2(uLight.x * aspect, uLight.y);
  vec2 d = p - lp;
  float r = length(d);
  float px = uRes.y;                        // pixels per unit of p

  float dirty = 1.0 - smoothstep(-1.5, 1.5, (uv.x - uSplit) * uRes.x);

  // --- the finish --------------------------------------------------------
  vec3 clean = bay(uv, 0.0) * 1.12;
  vec3 hazed = bay(uv + vec2(0.0, (fbm(p * 6.0) - 0.5) * 0.012), 1.0);

  // road film: heavier low on the door, patchy everywhere
  float grime = fbm(p * 3.2 + 4.0);
  float film = clamp(smoothstep(0.62, 0.02, uv.y) * 0.75 + grime * 0.45 - 0.12, 0.0, 1.0);
  vec3 filmCol = vec3(0.075, 0.066, 0.055) * (0.7 + grime * 0.6);
  hazed = mix(hazed, filmCol, film * 0.75);

  // water spots: faint mineral rings
  vec2 g = p * 17.0;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5 - (vec2(hash(id + 3.1), hash(id + 8.7)) - 0.5) * 0.5;
  float rr = mix(0.10, 0.26, hash(id + 1.3));
  float spot = step(0.72, hash(id + 5.5)) * smoothstep(0.03, 0.0, abs(length(f) - rr));
  float lightNear = smoothstep(0.55, 0.0, r);
  hazed += vec3(0.20, 0.19, 0.17) * spot * (0.015 + 0.5 * lightNear * lightNear);

  // --- the inspection light ------------------------------------------------
  float on = uPower;
  // clean paint: a crisp reflection of the LED head, tight bloom
  float core = smoothstep(0.024, 0.017, r);
  float ringLed = smoothstep(0.004, 0.0, abs(r - 0.030)) * 0.35;
  float bloom = exp(-r * r * 260.0) * 0.30 + exp(-r * r * 22.0) * 0.07;
  clean += (vec3(1.0, 0.98, 0.94) * (core * 1.6 + ringLed) + vec3(0.95, 0.9, 0.85) * bloom) * on;
  // metallic flake: tiny sparks inside the light's halo
  vec2 cell = floor(gl_FragCoord.xy / 1.5);
  float flake = step(0.9965, hash(cell + 0.37)) * smoothstep(0.24, 0.03, r) * hash(cell + 2.9);
  clean += vec3(0.9, 0.85, 0.75) * flake * 0.7 * on;

  // dirty paint: a dull, spread-out blob
  float blob = exp(-r * r * 55.0) * 0.32 + exp(-r * r * 400.0) * 0.30;
  hazed += vec3(0.95, 0.9, 0.82) * blob * on;

  // swirl marks: fine arcs concentric around the reflection
  float ang = atan(d.y, d.x) + 3.14159265;
  float ringId = floor(r * px / 2.2);
  float density = 10.0 + floor(hash(vec2(ringId, 1.0)) * 40.0);
  float arc = step(0.80, hash(vec2(ringId, floor(ang / 6.2831853 * density + hash(vec2(ringId, 9.0)) * 7.0))));
  float arcW = hash(vec2(ringId, 4.0));
  float swirlFall = smoothstep(0.50, 0.05, r) * smoothstep(0.022, 0.045, r);
  hazed += vec3(0.92, 0.92, 0.95) * arc * arcW * swirlFall * 0.42 * on;
  // holograms: a faint rainbow ring of buffer marks
  float holo = smoothstep(0.03, 0.0, abs(r - 0.16 - 0.02 * sin(ang * 3.0))) * 0.08;
  hazed += vec3(0.6 + 0.4 * sin(ang * 2.0), 0.6 + 0.4 * sin(ang * 2.0 + 2.1), 0.6 + 0.4 * sin(ang * 2.0 + 4.2)) * holo * on;

  // dust: specks that sparkle near the light
  vec2 dcell = floor(gl_FragCoord.xy / 3.0);
  float dust = step(0.9975, hash(dcell + 7.7)) * (0.25 + 0.75 * smoothstep(0.45, 0.0, r));
  hazed += vec3(0.85, 0.8, 0.7) * dust * 0.45;

  vec3 col = mix(clean, hazed, dirty);

  // the seam itself casts a thin shadow
  col *= 1.0 - 0.35 * exp(-pow((uv.x - uSplit) * uRes.x / 6.0, 2.0));

  // cinema finish: vignette, filmic curve, a little grain
  vec2 vq = uv - vec2(0.5, 0.55);
  col *= 1.0 - dot(vq, vq) * 0.9;
  col = col / (col + vec3(0.55)) * 1.45;
  col = pow(col, vec3(0.94));
  col += (hash(gl_FragCoord.xy + fract(uTime * 7.0) * 113.0) - 0.5) * 0.028;
  gl_FragColor = vec4(col, 1.0);
}
`;function B(e,t,o){const n=e.createShader(t);if(e.shaderSource(n,o),e.compileShader(n),!e.getShaderParameter(n,e.COMPILE_STATUS)){const r=e.getShaderInfoLog(n);throw e.deleteShader(n),new Error(r||"shader compile failed")}return n}function be(e){const t=e.querySelector("[data-gl]"),o=e.querySelector("[data-split]"),n=window.matchMedia("(prefers-reduced-motion: reduce)").matches,r=window.matchMedia("(hover: hover) and (pointer: fine)").matches,u=()=>window.dispatchEvent(new CustomEvent("dc:gl-ready"));let i=.5,p=()=>{};function f(s,l){if(i=Math.min(.92,Math.max(.08,s)),e.style.setProperty("--split",(i*100).toFixed(2)+"%"),o){const m=Math.round(i*100);o.setAttribute("aria-valuenow",String(m)),l!==!1&&o.setAttribute("aria-valuetext",`${m}% before, ${100-m}% after`)}p()}if(f(.5,!1),o){o.addEventListener("keydown",c=>{const y=c.shiftKey?.1:.04,U={ArrowLeft:-y,ArrowDown:-y,ArrowRight:y,ArrowUp:y,PageDown:-.2,PageUp:.2};c.key in U?(c.preventDefault(),f(i+U[c.key]),h()):c.key==="Home"?(c.preventDefault(),f(0),h()):c.key==="End"&&(c.preventDefault(),f(1),h())});let s=!1;const l=c=>{const y=t.getBoundingClientRect();f((c.clientX-y.left)/y.width)};o.addEventListener("pointerdown",c=>{s=!0,o.setPointerCapture(c.pointerId),e.classList.add("is-dragging"),l(c),h()}),o.addEventListener("pointermove",c=>{s&&l(c)});const m=()=>{s=!1,e.classList.remove("is-dragging")};o.addEventListener("pointerup",m),o.addEventListener("pointercancel",m)}let x=!1;function h(){x||(x=!0,e.classList.add("is-touched"))}let a;try{a=t.getContext("webgl",{antialias:!1,alpha:!1,powerPreference:"low-power",preserveDrawingBuffer:!1})}catch{a=null}if(!a)return e.classList.add("no-gl"),u(),{reveal(){}};let d;try{if(d=a.createProgram(),a.attachShader(d,B(a,a.VERTEX_SHADER,ye)),a.attachShader(d,B(a,a.FRAGMENT_SHADER,we)),a.linkProgram(d),!a.getProgramParameter(d,a.LINK_STATUS))throw new Error(a.getProgramInfoLog(d))}catch(s){return console.warn("[dc] WebGL unavailable, using static fallback.",s),e.classList.add("no-gl"),u(),{reveal(){}}}a.useProgram(d);const R=a.createBuffer();a.bindBuffer(a.ARRAY_BUFFER,R),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),a.STATIC_DRAW);const D=a.getAttribLocation(d,"aPos");a.enableVertexAttribArray(D),a.vertexAttribPointer(D,2,a.FLOAT,!1,0,0);const K=a.getUniformLocation(d,"uRes"),j=a.getUniformLocation(d,"uTime"),J=a.getUniformLocation(d,"uLight"),Z=a.getUniformLocation(d,"uSplit"),Q=a.getUniformLocation(d,"uPower");let E=0,A=0;function $(){const s=t.getBoundingClientRect(),l=s.width<700?1.5:1.6,m=Math.min(window.devicePixelRatio||1,l),c=Math.max(1,Math.round(s.width*m)),y=Math.max(1,Math.round(s.height*m));c===E&&y===A||(E=t.width=c,A=t.height=y,a.viewport(0,0,E,A),a.uniform2f(K,E,A),v())}const w=[.66,.58],g=[.66,.58];let M=-1e9,T=n?1:0,O=n?1:0;const _=performance.now();function ee(s){const l=s*22e-5;return[.5+.3*Math.sin(l*2),.56+.16*Math.sin(l*3.1+.8)]}r&&t.parentElement.addEventListener("pointermove",s=>{if(s.pointerType!=="mouse"&&s.pointerType!=="pen")return;const l=t.getBoundingClientRect(),m=(s.clientX-l.left)/l.width,c=1-(s.clientY-l.top)/l.height;c<0||c>1||(g[0]=m,g[1]=c,M=performance.now(),h(),v())},{passive:!0}),t.addEventListener("click",s=>{const l=t.getBoundingClientRect();g[0]=(s.clientX-l.left)/l.width,g[1]=1-(s.clientY-l.top)/l.height,M=performance.now(),h(),v()}),p=()=>v();let F=!0,P=0,N=!0,z=!1;function te(s){P=0;const l=s-M>3500;if(!n&&z&&l){const c=ee(s-_);g[0]=c[0],g[1]=c[1]}const m=l?.04:.18;w[0]+=(g[0]-w[0])*m,w[1]+=(g[1]-w[1])*m,T+=(O-T)*.08,a.uniform1f(j,n?0:(s-_)/1e3),a.uniform2f(J,w[0],w[1]),a.uniform1f(Z,i),a.uniform1f(Q,T),a.drawArrays(a.TRIANGLES,0,3),N&&(N=!1,e.classList.add("is-live"),u()),(!n&&F&&!document.hidden||Math.abs(g[0]-w[0])+Math.abs(g[1]-w[1])>.001)&&v()}function v(){P||(P=requestAnimationFrame(te))}return t.addEventListener("webglcontextlost",s=>{s.preventDefault(),cancelAnimationFrame(P),e.classList.remove("is-live"),e.classList.add("no-gl")}),new IntersectionObserver(([s])=>{F=s.isIntersecting,F&&v()},{threshold:.01}).observe(t),document.addEventListener("visibilitychange",()=>{document.hidden||v()}),new ResizeObserver($).observe(t),$(),v(),{reveal(){z=!0,O=1,v()}}}const C=document.querySelector("[data-gl-panel]"),Y=new Promise(e=>{if(!C)return e();window.addEventListener("dc:gl-ready",()=>e(),{once:!0})}),Se=document.fonts&&document.fonts.ready?document.fonts.ready.catch(()=>{}):Promise.resolve(),Le=document.readyState==="loading"?new Promise(e=>document.addEventListener("DOMContentLoaded",e,{once:!0})):Promise.resolve(),xe=document.readyState==="complete"?Promise.resolve():new Promise(e=>window.addEventListener("load",e,{once:!0}));let k=null;if(C)try{k=be(C)}catch{C.classList.add("no-gl"),window.dispatchEvent(new Event("dc:gl-ready"))}ie();me();pe();ve();fe();le(de());oe([Le,Se,Y,xe]).then(()=>{document.documentElement.classList.add("is-ready"),ge(),ue(),Y.then(()=>k&&k.reveal&&k.reveal())});
