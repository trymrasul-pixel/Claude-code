function re(e){const o=document.documentElement,a=document.querySelector("[data-loader]");if(!o.classList.contains("is-loading"))return Promise.resolve();if(!a)return o.classList.remove("is-loading"),Promise.resolve();const r=a.querySelector(".loader__plate"),n=a.querySelector("[data-loader-state]");let t=0,i=.6,f=!1;const d=performance.now(),$=new Promise(E=>setTimeout(E,3e3));return Promise.race([e,$]).then(()=>{f=!0,i=1,n&&(n.textContent="Ready")}),new Promise(E=>{function q(c){const S=f?.16:.045;if(t+=(i-t)*S,r.style.setProperty("--p",t.toFixed(4)),f&&t>.994){r.style.setProperty("--p","1"),m();return}if(c-d>5e3){m();return}requestAnimationFrame(q)}function m(){try{sessionStorage.setItem("us.loader","1")}catch{}a.classList.add("is-leaving");const c=()=>{o.classList.remove("is-loading"),a.remove(),E()};a.addEventListener("transitionend",c,{once:!0}),setTimeout(c,1e3),setTimeout(E,250)}requestAnimationFrame(q)})}const I={0:[480,1080],1:[480,1140],2:[480,1140],3:[480,1140],4:[480,1140],5:[480,1185],6:[480,1185]},se=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],ie={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};function g(e){const o=Math.floor(e/60),a=e%60;return`${(o+11)%12+1}:${String(a).padStart(2,"0")} ${o<12?"AM":"PM"}`}function ce(e=new Date){const o=new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",weekday:"short",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(e),a=r=>{var n;return(n=o.find(t=>t.type===r))==null?void 0:n.value};return{day:ie[a("weekday")],minutes:Number(a("hour"))*60+Number(a("minute"))}}function le({day:e,minutes:o}){const[a,r]=I[e];if(o>=a&&o<r){const t=r-o;return{open:!0,short:`Open · until ${g(r)}`,long:t<=45?`Open — closes at ${g(r)}`:`Open until ${g(r)}`}}if(o<a)return{open:!1,short:`Closed · opens ${g(a)}`,long:`Opens today at ${g(a)}`};const n=(e+1)%7;return{open:!1,short:`Closed · opens ${g(I[n][0])}`,long:`Closed — opens ${n===0?"Sunday":"tomorrow"} at ${g(I[n][0])}`}}function de(){let e;try{e=ce()}catch{return}if(e.day===void 0||Number.isNaN(e.minutes))return;const o=le(e),[a,r]=I[e.day];document.querySelectorAll("[data-status]").forEach(n=>{n.classList.add(o.open?"is-open":"is-closed");const t=n.querySelector("[data-status-text]");t&&(t.textContent=o.short)}),document.querySelectorAll("[data-today-hours]").forEach(n=>{n.textContent=`${se[e.day]}, ${g(a)} – ${g(r)}`}),document.querySelectorAll("[data-today-status]").forEach(n=>{n.textContent=o.long,n.classList.add(o.open?"is-open":"is-closed")}),document.querySelectorAll(`[data-hours] tr[data-day="${e.day}"]`).forEach(n=>n.classList.add("is-today"))}const J="us.consent",O=2;function K(){try{const e=JSON.parse(localStorage.getItem(J)||"null");return e&&e.v===O?e:null}catch{return null}}function Z(e){const o={v:O,maps:!!e,at:new Date().toISOString()};try{localStorage.setItem(J,JSON.stringify(o))}catch{}return o}const Q=new Set;let R=null;function ue(e){Q.add(e),R&&e(R)}function fe(e){A(e)}function A(e){R=e,Q.forEach(o=>o(e)),document.documentElement.dataset.maps=e.maps?"on":"off"}function he(){const e=K();if(e)return e;const o=navigator.globalPrivacyControl===!0;return{v:O,maps:!o,at:null}}function me(){const e=document.querySelector("[data-consent]"),o=document.querySelector("[data-consent-dialog]");if(!e||!o)return;const a=navigator.globalPrivacyControl===!0,r=o.querySelector("[data-pref-maps]"),n=K();n?A(n):(A({v:O,maps:!a,at:null}),a&&(e.querySelector("[data-consent-gpc]").hidden=!1),e.hidden=!1,requestAnimationFrame(()=>e.classList.add("is-in")));const t=()=>{e.hidden=!0},i=d=>{A(Z(d)),t()};e.querySelector("[data-consent-accept]").addEventListener("click",()=>i(!0)),e.querySelector("[data-consent-reject]").addEventListener("click",()=>i(!1));const f=()=>{r.checked=!!(R&&R.maps),typeof o.showModal=="function"?o.showModal():o.setAttribute("open","")};e.querySelector("[data-consent-manage]").addEventListener("click",f),document.querySelectorAll("[data-consent-open]").forEach(d=>d.addEventListener("click",f)),o.addEventListener("close",()=>{const d=o.returnValue;d==="accept"?i(!0):d==="reject"?i(!1):d==="save"&&i(r.checked),o.returnValue=""})}function pe(){document.querySelectorAll("[data-map]").forEach(ve)}function ve(e){const o=e.dataset.map,a=e.querySelector("[data-map-gate]"),r=e.querySelector("[data-map-allow]");let n=null;function t(i){i.maps&&!n?(n=document.createElement("iframe"),n.src=o,n.title="Google Map showing Ultrashine at 4558 N Elston Ave, Chicago",n.loading="lazy",n.referrerPolicy="no-referrer-when-downgrade",e.appendChild(n),a.hidden=!0):!i.maps&&n&&(n.remove(),n=null,a.hidden=!1)}ue(t),r==null||r.addEventListener("click",()=>{A(Z(!0));const i=document.querySelector("[data-consent]");i&&(i.hidden=!0)})}function ge(){const e=document.querySelector("[data-header]");if(!e)return;const o=()=>e.classList.toggle("is-scrolled",window.scrollY>8);o(),window.addEventListener("scroll",o,{passive:!0})}function ye(){const e=document.querySelector("[data-menu-toggle]"),o=document.querySelector("[data-mobile-menu]");if(!e||!o)return;const a=e.querySelector(".menu-toggle__label"),r=n=>{var t;e.setAttribute("aria-expanded",String(n)),a.textContent=n?"Close":"Menu",o.hidden=!n,o.classList.toggle("is-open",n),document.body.style.overflow=n?"hidden":"",n&&((t=o.querySelector("a"))==null||t.focus())};e.addEventListener("click",()=>r(e.getAttribute("aria-expanded")!=="true")),document.addEventListener("keydown",n=>{n.key==="Escape"&&e.getAttribute("aria-expanded")==="true"&&(r(!1),e.focus())}),o.addEventListener("click",n=>{n.target.closest("a")&&r(!1)}),window.matchMedia("(min-width: 901px)").addEventListener("change",n=>{n.matches&&r(!1)})}function we(){const e=document.querySelectorAll("[data-reveal], [data-reveal-up]");if(!("IntersectionObserver"in window)){e.forEach(a=>a.classList.add("is-in"));return}const o=new IntersectionObserver(a=>{a.forEach(r=>{r.isIntersecting&&(r.target.classList.add("is-in"),o.unobserve(r.target))})},{rootMargin:"0px 0px -12% 0px"});e.forEach(a=>o.observe(a))}function Ee(){const e=[...document.querySelectorAll("[data-wipe]")];if(!e.length)return;if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){e.forEach(n=>n.classList.add("is-static"));return}let o=!1;const a=()=>{o=!1;const n=window.innerHeight;e.forEach(t=>{const i=t.getBoundingClientRect(),f=Math.min(1,Math.max(0,(n*.86-i.top)/(n*.42))),d=Number(t.dataset.w||0);f>d&&(t.dataset.w=String(f),t.style.setProperty("--w",f.toFixed(3)))})},r=()=>{o||(o=!0,requestAnimationFrame(a))};a(),window.addEventListener("scroll",r,{passive:!0}),window.addEventListener("resize",r,{passive:!0})}function Se(){const e=new Date().getFullYear();document.querySelectorAll("[data-year]").forEach(o=>{o.textContent=String(e)})}const xe=`
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`,Le=`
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
`;function V(e,o,a){const r=e.createShader(o);if(e.shaderSource(r,a),e.compileShader(r),!e.getShaderParameter(r,e.COMPILE_STATUS)){const n=e.getShaderInfoLog(r);throw e.deleteShader(r),new Error(n||"shader compile failed")}return r}function be(e){const o=e.querySelector("[data-gl]"),a=window.matchMedia("(prefers-reduced-motion: reduce)").matches,r=window.matchMedia("(pointer: coarse)").matches,n=()=>window.dispatchEvent(new CustomEvent("ultrashine:gl-ready"));let t;try{t=o.getContext("webgl",{antialias:!1,alpha:!1,powerPreference:"low-power",preserveDrawingBuffer:!1})}catch{t=null}if(!t){e.classList.add("no-gl"),n();return}let i;try{if(i=t.createProgram(),t.attachShader(i,V(t,t.VERTEX_SHADER,xe)),t.attachShader(i,V(t,t.FRAGMENT_SHADER,Le)),t.linkProgram(i),!t.getProgramParameter(i,t.LINK_STATUS))throw new Error(t.getProgramInfoLog(i))}catch(s){console.warn("[ultrashine] WebGL unavailable, using static fallback.",s),e.classList.add("no-gl"),n();return}t.useProgram(i);const f=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,f),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW);const d=t.getAttribLocation(i,"aPos");t.enableVertexAttribArray(d),t.vertexAttribPointer(d,2,t.FLOAT,!1,0,0);const $=t.getUniformLocation(i,"uRes"),E=t.getUniformLocation(i,"uTime"),q=t.getUniformLocation(i,"uLight");t.uniform1i(t.getUniformLocation(i,"uMask"),0);const m=document.createElement("canvas"),c=m.getContext("2d"),S=t.createTexture();t.bindTexture(t.TEXTURE_2D,S),t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!0),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE);let M=0,P=0,h=256,p=256,x=!0;function X(){const s=e.getBoundingClientRect(),l=s.width<700?1.5:1.75,u=Math.min(window.devicePixelRatio||1,l),b=Math.max(1,Math.round(s.width*u)),T=Math.max(1,Math.round(s.height*u));if(b===M&&T===P)return;M=o.width=b,P=o.height=T,t.viewport(0,0,M,P),t.uniform2f($,M,P);const w=m.width?c.getImageData(0,0,m.width,m.height):null;if(h=256,p=Math.max(64,Math.round(256*s.height/s.width)),m.width=h,m.height=p,c.fillStyle="#000",c.fillRect(0,0,h,p),w){const F=document.createElement("canvas");F.width=w.width,F.height=w.height,F.getContext("2d").putImageData(w,0,0),c.drawImage(F,0,0,h,p)}x=!0,y()}let L=null,C=[.72,.78];function B(s,l){const u=e.getBoundingClientRect();return[(s-u.left)/u.width*h,(l-u.top)/u.height*p,(s-u.left)/u.width,1-(l-u.top)/u.height]}function G(s,l){c.save(),c.strokeStyle="#fff",c.lineCap="round",c.lineJoin="round",c.lineWidth=h*.13,c.shadowColor="#fff",c.shadowBlur=h*.05,c.beginPath(),c.moveTo(s[0],s[1]),c.lineTo(l[0],l[1]),c.stroke(),c.restore(),x=!0}let _=!1;function ee(s){const l=B(s.clientX,s.clientY);C=[l[2],l[3]],(s.pointerType==="mouse"||s.buttons||s.pointerType==="pen"||s.pointerType==="touch")&&(L&&G(L,l),L=l,_||(_=!0,e.classList.add("is-touched"))),y()}e.addEventListener("pointermove",ee,{passive:!0}),e.addEventListener("pointerdown",s=>{L=B(s.clientX,s.clientY)},{passive:!0}),["pointerleave","pointercancel","pointerup"].forEach(s=>e.addEventListener(s,()=>{L=null},{passive:!0}));let v=null;function te(){v={t0:performance.now(),prev:null,dur:1700},y()}function oe(s){if(!v)return;const l=Math.min(1,(s-v.t0)/v.dur),u=l<.5?4*l*l*l:1-Math.pow(-2*l+2,3)/2,b=(-.05+u*1.1)*h,T=(.62+Math.sin(u*Math.PI*1.6)*.16)*p,w=[b,T];v.prev&&G(v.prev,w),v.prev=w,C=[b/h,1-T/p+.1],l>=1&&(v=null)}let k=!0,D=0,W=0;const ne=performance.now();let z=!0;function ae(s){D=0,oe(s),W++,!a&&W%5===0&&(c.fillStyle="rgba(0,0,0,0.035)",c.fillRect(0,0,h,p),x=!0),x&&(t.bindTexture(t.TEXTURE_2D,S),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,m),x=!1),t.uniform1f(E,a?0:(s-ne)/1e3),t.uniform2f(q,C[0],C[1]),t.drawArrays(t.TRIANGLES,0,3),z&&(z=!1,e.classList.add("is-live"),n()),(!a&&k&&!document.hidden||v)&&y()}function y(){D||(D=requestAnimationFrame(ae))}o.addEventListener("webglcontextlost",s=>{s.preventDefault(),cancelAnimationFrame(D),e.classList.remove("is-live"),e.classList.add("no-gl")}),new IntersectionObserver(([s])=>{k=s.isIntersecting,k&&y()},{threshold:.01}).observe(e),document.addEventListener("visibilitychange",()=>{document.hidden||y()}),new ResizeObserver(X).observe(e),X(),a&&G([-10,p*.66],[h*.62,p*.5]),y();let H=0;function Y(s){clearTimeout(H),!a&&(H=setTimeout(()=>{k&&!document.hidden&&!(_&&!r)&&te(),r&&!_&&Y(7e3)},s))}return{reveal(){Y(250)}}}function Te(){fe(he())}const U=document.querySelector("[data-gl-panel]"),j=new Promise(e=>{if(!U)return e();window.addEventListener("ultrashine:gl-ready",()=>e(),{once:!0})}),Ae=document.fonts&&document.fonts.ready?document.fonts.ready.catch(()=>{}):Promise.resolve();let N=null;if(U)try{N=be(U)}catch{U.classList.add("no-gl"),window.dispatchEvent(new Event("ultrashine:gl-ready"))}de();ge();ye();Se();pe();Te();Ee();re(Promise.all([Ae,j])).then(()=>{we(),me(),j.then(()=>N&&N.reveal&&N.reveal())});
