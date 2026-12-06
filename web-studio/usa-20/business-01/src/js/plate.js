/*
 * Plate I — The edge.
 * An engraving-like field of hair drawn in ink on a 2D canvas. The pointer is
 * the trimmer: every strand it passes is cut to exactly the height of the
 * pointer, so a crisp edge appears — the line-up. Clippings fall away, and the
 * hair grows back slowly so the plate can be cut again.
 * A tailor's chalk line follows the pointer and reads the edge height off the
 * plate's ruler (the plate is 6 in tall).
 *
 * Budget: Canvas 2D, one path per strand colour per frame, redraws only while
 * something changes, DPR capped, paused off-screen; reduced motion → one still.
 */

const INK = '29, 26, 22';
const OX = '110, 38, 28';

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function initPlate(plate) {
  const canvas = plate.querySelector('[data-plate-canvas]');
  const chalk = plate.querySelector('[data-plate-chalk]');
  const read = plate.querySelector('[data-plate-read]');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ready = () => window.dispatchEvent(new CustomEvent('tce:plate-ready'));
  const ctx = canvas.getContext('2d');
  if (!ctx) { plate.classList.add('no-canvas'); ready(); return { reveal() {} }; }

  let W = 0, H = 0, dpr = 1;
  let strands = [];
  const clippings = [];

  // ---- the hair ------------------------------------------------------------
  function build() {
    const r = rng(1974);
    strands = [];
    const gap = W < 420 ? 2.3 : 2.6;
    const n = Math.floor(W / gap);
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < n; i++) {
        const x = (i + r() * 0.9 + layer * 0.5) * gap;
        // overgrown and uneven: a soft wave plus per-strand variation
        const u = x / W;
        const wave = 0.70 + 0.10 * Math.sin(u * 5.1 + 0.7) + 0.06 * Math.sin(u * 13.7);
        const full = H * Math.min(0.94, Math.max(0.42, wave + (r() - 0.5) * 0.16));
        strands.push({
          x,
          full,
          len: full,
          lean: (r() - 0.5) * 0.22 + 0.06 * Math.sin(u * 7.0),
          curl: (r() - 0.5) * 0.5,
          w: layer ? 0.55 + r() * 0.35 : 0.8 + r() * 0.5,
          a: layer ? 0.45 + r() * 0.3 : 0.75 + r() * 0.25,
          cut: -1e9,                       // time of last cut (for the fresh-cut tint); never at start
        });
      }
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, rect.width < 700 ? 2 : 1.75);
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w === W && h === H) return;
    const old = strands.length ? { W, H, strands } : null;
    W = w; H = h;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    if (old) {
      // keep the visitor's work across resizes (match by relative position)
      strands.forEach((s) => {
        const j = Math.min(old.strands.length - 1, Math.round((s.x / W) * old.strands.length));
        const o = old.strands[j];
        if (o) s.len = Math.min(s.full, (o.len / o.H) * H || s.full);
      });
    }
    dirty = true;
    request();
  }

  // ---- drawing ---------------------------------------------------------------
  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    const base = H;
    ctx.lineCap = 'round';
    // weight at the root: an engraver's tone that thins as the hair rises
    const g = ctx.createLinearGradient(0, H, 0, H * 0.62);
    g.addColorStop(0, `rgba(${INK}, 0.16)`);
    g.addColorStop(1, `rgba(${INK}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, H * 0.62, W, H * 0.38);
    // two passes: settled strands in ink, fresh cuts briefly in oxblood at the tip
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (const s of strands) {
        if (pass === 1 && now - s.cut > 900) continue;
        const L = s.len;
        const tx = s.x + s.lean * L;
        const ty = base - L;
        if (pass === 0) {
          ctx.moveTo(s.x, base);
          ctx.quadraticCurveTo(s.x + s.curl * L * 0.35, base - L * 0.55, tx, ty);
        } else {
          ctx.moveTo(tx - s.lean * 6, ty + 6);
          ctx.lineTo(tx, ty);
        }
      }
      ctx.lineWidth = pass ? 1.2 : 0.75;
      ctx.strokeStyle = pass ? `rgba(${OX}, 0.9)` : `rgba(${INK}, 0.78)`;
      ctx.stroke();
    }
    // a second, finer ink pass for depth (every other strand, offset)
    ctx.beginPath();
    for (let i = 1; i < strands.length; i += 3) {
      const s = strands[i];
      const L = s.len * 0.92;
      ctx.moveTo(s.x + 0.8, base);
      ctx.quadraticCurveTo(s.x + 0.8 + s.curl * L * 0.5, base - L * 0.5, s.x + 0.8 + s.lean * L * 1.2, base - L);
    }
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = `rgba(${INK}, 0.35)`;
    ctx.stroke();

    // clippings
    if (clippings.length) {
      ctx.beginPath();
      for (const c of clippings) {
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x + Math.cos(c.r) * c.l, c.y + Math.sin(c.r) * c.l);
      }
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = `rgba(${INK}, 0.6)`;
      ctx.stroke();
    }
  }

  // ---- trimming -----------------------------------------------------------------
  let edge = null;                 // current edge height in px from the base
  let last = null;
  function trim(x0, x1, y, now) {
    const h = Math.max(H * 0.08, Math.min(H * 0.96, H - y));
    edge = h;
    const a = Math.min(x0, x1) - 7, b = Math.max(x0, x1) + 7;
    let cut = 0;
    for (const s of strands) {
      if (s.x < a || s.x > b) continue;
      // the tip leans, so trim by the tip's vertical height
      if (s.len > h + 0.5) {
        if (!calm && clippings.length < 260 && Math.random() < 0.35) {
          clippings.push({ x: s.x + s.lean * s.len, y: H - s.len, l: 4 + Math.random() * 10, r: Math.random() * Math.PI, vx: (Math.random() - 0.5) * 0.6, vy: Math.random() * 0.4, vr: (Math.random() - 0.5) * 0.15 });
        }
        s.len = h;
        s.cut = now;
        cut++;
      }
    }
    if (cut) dirty = true;
    return cut;
  }

  function setChalk(y) {
    if (!chalk) return;
    if (y == null) { plate.classList.remove('is-measuring'); return; }
    plate.classList.add('is-measuring');
    chalk.style.transform = `translateY(${y.toFixed(1)}px)`;
    const inches = ((H - y) / H) * 6;
    const whole = Math.floor(inches);
    const eighths = Math.round((inches - whole) * 8);
    const frac = eighths === 0 ? '' : eighths === 8 ? '' : ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'][eighths];
    const w = eighths === 8 ? whole + 1 : whole;
    read.textContent = `${w}${frac} in`;
  }

  let interacted = false;
  function local(e) {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  canvas.addEventListener('pointermove', (e) => {
    const [x, y] = local(e);
    if (y < 0 || y > H) return;
    setChalk(y);
    const now = performance.now();
    if (last) trim(last[0], x, y, now);
    last = [x, y];
    if (!interacted) { interacted = true; plate.classList.add('is-touched'); }
    request();
  }, { passive: true });
  canvas.addEventListener('pointerdown', (e) => { last = local(e); }, { passive: true });
  ['pointerleave', 'pointercancel', 'pointerup'].forEach((t) => canvas.addEventListener(t, () => {
    last = null;
    if (t === 'pointerleave') setChalk(null);
  }, { passive: true }));

  // a demonstration pass: one steady line-up across the plate
  let demo = null;
  function startDemo() {
    if (calm) return;
    demo = { t0: performance.now(), prev: null, dur: 2200, y: H * (0.38 + Math.random() * 0.1) };
    request();
  }
  function stepDemo(now) {
    if (!demo) return;
    const k = Math.min(1, (now - demo.t0) / demo.dur);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const x = -10 + e * (W + 20);
    const y = demo.y + Math.sin(e * Math.PI) * 4;
    if (demo.prev != null) trim(demo.prev, x, y, now);
    demo.prev = x;
    setChalk(y);
    if (k >= 1) { demo = null; setTimeout(() => { if (!last) setChalk(null); }, 900); }
  }

  // ---- loop -----------------------------------------------------------------------
  let raf = 0;
  let dirty = true;
  let visible = true;
  let first = true;
  let lastT = performance.now();
  let lastGrow = performance.now();

  function frame(now) {
    raf = 0;
    const dt = Math.min(64, now - lastT);
    lastT = now;
    stepDemo(now);

    // clippings fall
    for (let i = clippings.length - 1; i >= 0; i--) {
      const c = clippings[i];
      c.vy += 0.025 * dt * 0.06;
      c.x += c.vx * dt * 0.06;
      c.y += c.vy * dt * 0.06 * 3;
      c.r += c.vr;
      if (c.y > H + 12) clippings.splice(i, 1);
    }
    if (clippings.length) dirty = true;

    // hair grows back, slowly, once nobody is cutting
    if (!calm && !last && !demo && now - lastGrow > 120) {
      lastGrow = now;
      let grew = false;
      for (const s of strands) {
        if (s.len < s.full) { s.len = Math.min(s.full, s.len + 0.12 + Math.random() * 0.1); grew = true; }
      }
      if (grew) dirty = true;
    }
    const fresh = strands.some((s) => now - s.cut < 950);
    if (dirty || fresh) { draw(now); dirty = false; }

    if (first) {
      first = false;
      plate.classList.add('is-live');
      ready();
    }
    if (visible && !document.hidden && !calm) request();
  }
  function request() {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) request(); }, { threshold: 0.01 }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) request(); });
  new ResizeObserver(resize).observe(canvas);
  resize();

  if (calm) {
    // reduced motion: a considered still — the left half already lined up
    const now = performance.now() - 2000;
    trim(0, W * 0.52, H * 0.44, now);
    dirty = true;
  }
  request();

  const coarse = window.matchMedia('(pointer: coarse)').matches;
  let timer = 0;
  function schedule(delay) {
    clearTimeout(timer);
    if (calm) return;
    timer = setTimeout(() => {
      if (visible && !document.hidden && !interacted) startDemo();
      if (coarse && !interacted) schedule(9000);
    }, delay);
  }
  return {
    reveal() { schedule(500); },
  };
}
