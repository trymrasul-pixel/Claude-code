/*
 * SC.01 — Under the light.
 * A detailer checks paint with a hand-held LED inspection light: under it,
 * every flaw shows — swirl marks circle the reflection of the lamp, dust
 * sparkles, road film dulls the reflections, water spots ring the surface.
 * This single fragment shader (WebGL 1, no libraries) draws the side of a
 * black car in a dark bay. Left of the line: as it pulled in. Right: after.
 * The visitor moves the light (pointer / auto path on touch) and drags the
 * line (pointer or keyboard — it is a real role="slider").
 *
 * Budget: one draw call, DPR capped, paused off-screen and in hidden tabs,
 * one still frame for reduced motion, CSS fallback when WebGL is missing.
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
  const split = panel.querySelector('[data-split]');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const ready = () => window.dispatchEvent(new CustomEvent('dc:gl-ready'));

  // --- the split works with or without WebGL (CSS fallback shows it too) ----
  let splitX = 0.5;
  let onSplit = () => {};
  function setSplit(v, announce) {
    splitX = Math.min(0.92, Math.max(0.08, v));
    panel.style.setProperty('--split', (splitX * 100).toFixed(2) + '%');
    if (split) {
      const pct = Math.round(splitX * 100);
      split.setAttribute('aria-valuenow', String(pct));
      if (announce !== false) {
        split.setAttribute('aria-valuetext', `${pct}% before, ${100 - pct}% after`);
      }
    }
    onSplit();
  }
  setSplit(0.5, false);
  if (split) {
    split.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 0.1 : 0.04;
      const map = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step, PageDown: -0.2, PageUp: 0.2 };
      if (e.key in map) { e.preventDefault(); setSplit(splitX + map[e.key]); touched(); }
      else if (e.key === 'Home') { e.preventDefault(); setSplit(0); touched(); }
      else if (e.key === 'End') { e.preventDefault(); setSplit(1); touched(); }
    });
    let dragging = false;
    const fromEvent = (e) => {
      const r = canvas.getBoundingClientRect();
      setSplit((e.clientX - r.left) / r.width);
    };
    split.addEventListener('pointerdown', (e) => {
      dragging = true;
      split.setPointerCapture(e.pointerId);
      panel.classList.add('is-dragging');
      fromEvent(e);
      touched();
    });
    split.addEventListener('pointermove', (e) => { if (dragging) fromEvent(e); });
    const stop = () => { dragging = false; panel.classList.remove('is-dragging'); };
    split.addEventListener('pointerup', stop);
    split.addEventListener('pointercancel', stop);
  }
  let interacted = false;
  function touched() {
    if (!interacted) { interacted = true; panel.classList.add('is-touched'); }
  }

  // --- WebGL ----------------------------------------------------------------
  let gl;
  try {
    gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  } catch (e) { gl = null; }
  if (!gl) { panel.classList.add('no-gl'); ready(); return { reveal() {} }; }

  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (err) {
    console.warn('[dc] WebGL unavailable, using static fallback.', err);
    panel.classList.add('no-gl');
    ready();
    return { reveal() {} };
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
  const uSplit = gl.getUniformLocation(prog, 'uSplit');
  const uPower = gl.getUniformLocation(prog, 'uPower');

  let W = 0, H = 0;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dprCap = rect.width < 700 ? 1.5 : 1.6;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (w === W && h === H) return;
    W = canvas.width = w;
    H = canvas.height = h;
    gl.viewport(0, 0, W, H);
    gl.uniform2f(uRes, W, H);
    requestFrame();
  }

  // --- the light ------------------------------------------------------------
  // light & target in canvas uv (y up)
  const light = [0.66, 0.58];
  const target = [0.66, 0.58];
  let lastPointer = -1e9;
  let power = calm ? 1 : 0;
  let powerTarget = calm ? 1 : 0;
  const t0 = performance.now();

  function autoPath(t) {
    // a slow, deliberate pass back and forth across the seam, like a detailer would
    const s = t * 0.00022;
    return [0.5 + 0.30 * Math.sin(s * 2.0), 0.56 + 0.16 * Math.sin(s * 3.1 + 0.8)];
  }

  if (fine) {
    canvas.parentElement.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = 1 - (e.clientY - r.top) / r.height;
      if (y < 0 || y > 1) return;
      target[0] = x; target[1] = y;
      lastPointer = performance.now();
      touched();
      requestFrame();
    }, { passive: true });
  }
  // touch: tap the scene to put the light there (dragging is reserved for scrolling)
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    target[0] = (e.clientX - r.left) / r.width;
    target[1] = 1 - (e.clientY - r.top) / r.height;
    lastPointer = performance.now();
    touched();
    requestFrame();
  });

  onSplit = () => requestFrame();

  // --- loop -------------------------------------------------------------------
  let visible = true;
  let raf = 0;
  let firstFrame = true;
  let revealed = false;

  function draw(now) {
    raf = 0;
    const idle = now - lastPointer > 3500;
    if (!calm && revealed && idle) {
      const a = autoPath(now - t0);
      target[0] = a[0]; target[1] = a[1];
    }
    const k = idle ? 0.04 : 0.18;
    light[0] += (target[0] - light[0]) * k;
    light[1] += (target[1] - light[1]) * k;
    power += (powerTarget - power) * 0.08;

    gl.uniform1f(uTime, calm ? 0 : (now - t0) / 1000);
    gl.uniform2f(uLight, light[0], light[1]);
    gl.uniform1f(uSplit, splitX);
    gl.uniform1f(uPower, power);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (firstFrame) {
      firstFrame = false;
      panel.classList.add('is-live');
      ready();
    }
    if (!calm && visible && !document.hidden) requestFrame();
    else if (Math.abs(target[0] - light[0]) + Math.abs(target[1] - light[1]) > 0.001) requestFrame();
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
  }, { threshold: 0.01 }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) requestFrame(); });
  new ResizeObserver(resize).observe(canvas);
  resize();
  requestFrame();

  return {
    // after the loader: the inspection light switches on
    reveal() {
      revealed = true;
      powerTarget = 1;
      requestFrame();
    },
  };
}
