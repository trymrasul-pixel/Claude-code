/*
 * Fig. 01 — water beading on clear coat.
 * A single full-screen fragment shader (WebGL 1, no libraries) draws wet black
 * paint with procedural water beads. A small 2D "dry mask" canvas records where
 * the visitor wipes; the shader removes beads there and the paint turns
 * mirror-clear. Beads slowly return — it is Chicago, after all.
 *
 * Budget: one draw call, a 256px-wide mask texture, DPR capped, paused when
 * off-screen or the tab is hidden, single static frame for reduced motion.
 */

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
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
`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(log || 'shader compile failed');
  }
  return s;
}

export function initHeroGL(panel) {
  const canvas = panel.querySelector('[data-gl]');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const ready = () => window.dispatchEvent(new CustomEvent('ultrashine:gl-ready'));

  let gl;
  try {
    gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  } catch (e) { gl = null; }
  if (!gl) { panel.classList.add('no-gl'); ready(); return; }

  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (err) {
    console.warn('[ultrashine] WebGL unavailable, using static fallback.', err);
    panel.classList.add('no-gl');
    ready();
    return;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, 'uRes');
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uLight = gl.getUniformLocation(prog, 'uLight');
  gl.uniform1i(gl.getUniformLocation(prog, 'uMask'), 0);

  // --- dry mask --------------------------------------------------------------
  const mask = document.createElement('canvas');
  const mctx = mask.getContext('2d');
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  let W = 0, H = 0, MW = 256, MH = 256;
  let maskDirty = true;

  function resize() {
    const rect = panel.getBoundingClientRect();
    const dprCap = rect.width < 700 ? 1.5 : 1.75;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (w === W && h === H) return;
    W = canvas.width = w;
    H = canvas.height = h;
    gl.viewport(0, 0, W, H);
    gl.uniform2f(uRes, W, H);
    // keep mask contents across resizes
    const old = mask.width ? mctx.getImageData(0, 0, mask.width, mask.height) : null;
    MW = 256;
    MH = Math.max(64, Math.round((256 * rect.height) / rect.width));
    mask.width = MW;
    mask.height = MH;
    mctx.fillStyle = '#000';
    mctx.fillRect(0, 0, MW, MH);
    if (old) {
      const tmp = document.createElement('canvas');
      tmp.width = old.width; tmp.height = old.height;
      tmp.getContext('2d').putImageData(old, 0, 0);
      mctx.drawImage(tmp, 0, 0, MW, MH);
    }
    maskDirty = true;
    requestFrame();
  }

  // --- wiping ----------------------------------------------------------------
  let last = null;
  let light = [0.72, 0.78];
  function toMask(clientX, clientY) {
    const r = panel.getBoundingClientRect();
    return [((clientX - r.left) / r.width) * MW, ((clientY - r.top) / r.height) * MH, (clientX - r.left) / r.width, 1 - (clientY - r.top) / r.height];
  }
  function stroke(a, b) {
    mctx.save();
    mctx.strokeStyle = '#fff';
    mctx.lineCap = 'round';
    mctx.lineJoin = 'round';
    mctx.lineWidth = MW * 0.13;
    mctx.shadowColor = '#fff';
    mctx.shadowBlur = MW * 0.05;
    mctx.beginPath();
    mctx.moveTo(a[0], a[1]);
    mctx.lineTo(b[0], b[1]);
    mctx.stroke();
    mctx.restore();
    maskDirty = true;
  }
  let interacted = false;
  function onMove(e) {
    const pt = toMask(e.clientX, e.clientY);
    light = [pt[2], pt[3]];
    if (e.pointerType === 'mouse' || e.buttons || e.pointerType === 'pen' || e.pointerType === 'touch') {
      if (last) stroke(last, pt);
      last = pt;
      if (!interacted) { interacted = true; panel.classList.add('is-touched'); }
    }
    requestFrame();
  }
  panel.addEventListener('pointermove', onMove, { passive: true });
  panel.addEventListener('pointerdown', (e) => { last = toMask(e.clientX, e.clientY); }, { passive: true });
  ['pointerleave', 'pointercancel', 'pointerup'].forEach((t) => panel.addEventListener(t, () => { last = null; }, { passive: true }));

  // a demonstration pass, like a squeegee pulled across the panel
  let sweep = null;
  function startSweep() {
    sweep = { t0: performance.now(), prev: null, dur: 1700 };
    requestFrame();
  }
  function stepSweep(now) {
    if (!sweep) return;
    const k = Math.min(1, (now - sweep.t0) / sweep.dur);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const x = (-0.05 + e * 1.1) * MW;
    const y = (0.62 + Math.sin(e * Math.PI * 1.6) * 0.16) * MH;
    const pt = [x, y];
    if (sweep.prev) stroke(sweep.prev, pt);
    sweep.prev = pt;
    light = [x / MW, 1 - y / MH + 0.1];
    if (k >= 1) sweep = null;
  }

  // --- loop --------------------------------------------------------------------
  let visible = true;
  let raf = 0;
  let frame = 0;
  const t0 = performance.now();
  let firstFrame = true;

  function draw(now) {
    raf = 0;
    stepSweep(now);
    frame++;
    if (!calm && frame % 5 === 0) {
      // beads return slowly
      mctx.fillStyle = 'rgba(0,0,0,0.035)';
      mctx.fillRect(0, 0, MW, MH);
      maskDirty = true;
    }
    if (maskDirty) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
      maskDirty = false;
    }
    gl.uniform1f(uTime, calm ? 0 : (now - t0) / 1000);
    gl.uniform2f(uLight, light[0], light[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (firstFrame) {
      firstFrame = false;
      panel.classList.add('is-live');
      ready();
    }
    if (!calm && visible && !document.hidden) requestFrame();
    else if (sweep) requestFrame();
  }
  function requestFrame() {
    if (!raf) raf = requestAnimationFrame(draw);
  }

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    panel.classList.remove('is-live');
    panel.classList.add('no-gl');
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) requestFrame();
  }, { threshold: 0.01 }).observe(panel);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) requestFrame(); });
  new ResizeObserver(resize).observe(panel);
  resize();

  if (calm) {
    // reduced motion: one considered still — a single clean stripe already wiped
    stroke([-10, MH * 0.66], [MW * 0.62, MH * 0.5]);
  }
  requestFrame();

  // Touch screens can't hover; replay the demonstration pass occasionally while
  // the panel is on screen and untouched.
  let timer = 0;
  function scheduleDemo(delay) {
    clearTimeout(timer);
    if (calm) return;
    timer = setTimeout(() => {
      if (visible && !document.hidden && !(interacted && !coarse)) startSweep();
      if (coarse && !interacted) scheduleDemo(7000);
    }, delay);
  }
  return {
    reveal() { scheduleDemo(250); },
  };
}
