// Environment building blocks: skies, terrain ridges, grass, particles, smoke and the teacher plate.
import { W, H, clamp, lerp, smooth, rng, noise2, fbm1, fbm2, ridged1, hex, mixc, rgba, canvas, vgrad, radial } from './util.js';
const TAU = Math.PI * 2;

// ---------- sky ----------
// stops: [[pos, '#hex'], ...] top->bottom. sun: {x,y,r,color,glow}. clouds: {cover, scale, y0, y1, lit, shade, seed, streak}
export function bakeSky(w, h, o) {
  const c = canvas(w, h), x = c.getContext('2d');
  x.fillStyle = vgrad(x, 0, h, o.stops.map(([p, k]) => [p, k])); x.fillRect(0, 0, w, h);
  if (o.sun) {
    const s = o.sun, sc = hex(s.color || '#fff4d6');
    x.globalCompositeOperation = 'lighter';
    x.fillStyle = radial(x, s.x, s.y, s.glow || 900, [[0, rgba(sc, 0.55)], [0.15, rgba(sc, 0.22)], [0.5, rgba(sc, 0.06)], [1, rgba(sc, 0)]]); x.fillRect(0, 0, w, h);
    x.fillStyle = radial(x, s.x, s.y, s.r * 1.9, [[0, rgba([255, 255, 250], 1)], [0.5, rgba([255, 252, 235], 0.95)], [1, rgba(sc, 0)]]); x.fillRect(s.x - s.r * 2, s.y - s.r * 2, s.r * 4, s.r * 4);
    x.globalCompositeOperation = 'source-over';
  }
  if (o.clouds) cloudLayer(x, w, h, o.clouds, o.sun);
  if (o.stars) { const r = rng(o.stars.seed || 3); for (let i = 0; i < o.stars.n; i++) { const sx = r() * w, sy = r() * h * o.stars.ymax; const a = (1 - sy / (h * o.stars.ymax)) * (0.3 + r() * 0.7) * o.stars.a; x.fillStyle = `rgba(235,240,255,${a})`; x.fillRect(sx, sy, r() < 0.1 ? 2 : 1.2, r() < 0.1 ? 2 : 1.2); } }
  return c;
}

function cloudLayer(x, w, h, o, sun) {
  const q = 4, cw = Math.ceil(w / q), ch = Math.ceil(h / q);
  const cc = canvas(cw, ch), cx = cc.getContext('2d'); const img = cx.createImageData(cw, ch); const d = img.data;
  const lit = hex(o.lit), shade = hex(o.shade), sc = o.scale || 1, seed = o.seed || 0;
  const st = o.streak || 3; // horizontal stretch
  for (let j = 0; j < ch; j++) {
    const yy = j * q; const band = smooth(o.y0, o.y0 + (o.y1 - o.y0) * 0.3, yy) * (1 - smooth(o.y1 - (o.y1 - o.y0) * 0.3, o.y1, yy));
    if (band <= 0) continue;
    for (let i = 0; i < cw; i++) {
      const u = i * q / 900 * sc, v = yy / 900 * sc * st;
      let n = fbm2(u + seed, v + seed * 0.7, 6) * 0.5 + 0.5;
      const dens = clamp((n - (1 - o.cover)) * 3.2) * band;
      if (dens <= 0.002) continue;
      const n2 = fbm2(u + seed + 0.03, v + seed * 0.7 + 0.06, 4) * 0.5 + 0.5; // offset sample -> fake lighting from above/sun
      let l = clamp(0.5 + (n - n2) * 6);
      if (sun) { const dx = i * q - sun.x, dy = yy - sun.y; const dist = Math.sqrt(dx * dx + dy * dy); l = clamp(l * 0.6 + 0.6 * Math.exp(-dist / 700)); }
      const k = mixc(shade, lit, l); const p = (j * cw + i) * 4;
      d[p] = k[0]; d[p + 1] = k[1]; d[p + 2] = k[2]; d[p + 3] = Math.min(255, dens * 255 * (o.alpha || 0.9));
    }
  }
  cx.putImageData(img, 0, 0);
  x.imageSmoothingQuality = 'high'; x.drawImage(cc, 0, 0, w, h);
}

// ---------- mountains / hills ----------
// profile(xn) -> height in px above baseY. Shaded with rock noise + optional snow, then hazed toward `haze` colour.
export function bakeRidge(w, h, o) {
  const c = canvas(w, h), x = c.getContext('2d');
  const img = x.createImageData(w, h), d = img.data;
  const base = hex(o.color), light = hex(o.light || o.color), dark = hex(o.dark || o.color), haze = hex(o.haze || o.color);
  const snow = o.snow ? hex(o.snowColor || '#f1f4f8') : null, snowShade = o.snow ? hex(o.snowShade || '#9fb3c8') : null;
  const seed = o.seed || 0, amp = o.amp, fq = o.freq || 1;
  const prof = new Float32Array(w);
  for (let i = 0; i < w; i++) {
    const u = i / 1000 * fq + seed;
    let hgt = o.ridged ? ridged1(u, 7) * 1.25 - 0.35 : fbm1(u, 6) + 0.5;
    if (o.shape) hgt = o.shape(i / w, hgt);
    prof[i] = o.baseY - hgt * amp;
  }
  const lx = o.lightDir || 1, sc = o.texScale || 320, K = o.relief ?? (o.ridged ? 1 : 0.35), sl = o.spur ?? 0.8;
  const e = 0.01;
  for (let i = 0; i < w; i++) {
    const top = prof[i];
    for (let j = Math.max(0, Math.floor(top)); j < h; j++) {
      const depth = (j - top), elev = o.baseY - j;
      // spurs: ridges descending diagonally both ways from the crest; their x-slope decides lit vs shadow faces
      const a1 = (i + depth * sl) / sc + seed * 5, a2 = (i - depth * sl) / sc - seed * 3;
      const d1 = (fbm1(a1 + e, 3) - fbm1(a1, 3)) / e, d2 = (fbm1(a2 + e, 3) - fbm1(a2, 3)) / e;
      const wv = smooth(-0.12, 0.12, fbm2(i / 260 + seed, j / 220, 2));
      const rough = fbm2(i / 22 + seed, j / 22, 3);
      let shade = clamp(0.5 + lx * (d1 * wv + d2 * (1 - wv)) * 0.22 * (o.rock || 1) * K + rough * 0.2 + fbm2(i / 120 + seed, j / 120, 3) * 0.25);
      shade = clamp(shade - clamp(depth / 500) * 0.1 + (depth < 4 ? 0.1 : 0));
      let k = shade > 0.5 ? mixc(base, light, (shade - 0.5) * 2) : mixc(dark, base, shade * 2);
      if (snow) {
        const sline = (1 - (o.snowLine || 0.35)) * amp + fbm1(i / 90 + seed, 3) * amp * 0.22 + (shade - 0.5) * amp * 0.25;
        const s = clamp((elev - sline) / 12);
        if (s > 0) k = mixc(k, mixc(snowShade, snow, clamp((shade - 0.2) * 1.6)), s);
      }
      const hz = clamp((o.hazeBase || 0.35) + (o.hazeGrad || 0) * (depth / Math.max(1, h - top)));
      k = mixc(k, haze, hz);
      const p = (j * w + i) * 4; d[p] = k[0]; d[p + 1] = k[1]; d[p + 2] = k[2]; d[p + 3] = 255 * clamp(j - top + 1);
    }
  }
  x.putImageData(img, 0, 0);
  c.profile = prof;
  return c;
}

// ---------- feather grass (kovyl) ----------
export function makeGrass(n, seed, x0, x1, y0, y1, hmin, hmax) {
  const r = rng(seed), b = [];
  for (let i = 0; i < n; i++) { const y = lerp(y0, y1, Math.pow(r(), 0.7)); const d = (y - y0) / (y1 - y0 + 1e-6); b.push({ x: lerp(x0, x1, r()), y, h: lerp(hmin, hmax, r()) * (0.6 + d * 0.6), lean: (r() - 0.5) * 0.5, ph: r() * TAU, w: 0.8 + r() * 1.8 * (0.5 + d), plume: r() < 0.55, k: r() }); }
  b.sort((a, c) => a.y - c.y); return b;
}
// colors: {stem, tip, plume}
export function drawGrass(ctx, blades, t, o) {
  const wind = o.wind ?? 1, ox = o.ox || 0, oy = o.oy || 0;
  ctx.lineCap = 'round';
  for (const g of blades) {
    const x = g.x + ox, y = g.y + oy; if (x < -60 || x > W + 60) continue;
    const gust = 0.5 + 0.5 * Math.sin(t * 0.9 - g.x * 0.004) * Math.sin(t * 0.37 + g.x * 0.0013);
    const bend = (g.lean + wind * (0.35 + 0.45 * gust) + 0.08 * Math.sin(t * 2.3 + g.ph)) * (o.dir || 1);
    const tx = x + Math.sin(bend) * g.h, ty = y - Math.cos(bend) * g.h;
    const mx = x + Math.sin(bend * 0.4) * g.h * 0.55, my = y - g.h * 0.6;
    ctx.strokeStyle = g.k < 0.5 ? o.stem : o.stem2 || o.stem; ctx.lineWidth = g.w;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(mx, my, tx, ty); ctx.stroke();
    if (g.plume && o.plume) {
      const px = tx + Math.sin(bend + 0.6) * g.h * 0.45, py = ty - Math.cos(bend + 0.6) * g.h * 0.2 + g.h * 0.1;
      ctx.strokeStyle = o.plume; ctx.lineWidth = g.w * 1.7;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + (px - tx) * 0.6, ty - 6, px, py); ctx.stroke();
    }
  }
}

// ---------- particles ----------
export function makeMotes(n, seed) { const r = rng(seed); return Array.from({ length: n }, () => ({ x: r(), y: r(), z: r(), s: r(), p: r() * TAU })); }
// bokeh dust in light: additive soft discs; o: {color, size, speed:[vx,vy], area, alpha, light:{x,y,r}}
export function drawMotes(ctx, motes, t, o) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const c = hex(o.color || '#ffe9b8');
  for (const m of motes) {
    const z = 0.3 + m.z * 0.7;
    let x = ((m.x + t * (o.vx || 0.004) * z + Math.sin(t * 0.5 + m.p) * 0.01) % 1 + 1) % 1 * W;
    let y = ((m.y + t * (o.vy || -0.006) * z + Math.cos(t * 0.4 + m.p) * 0.01) % 1 + 1) % 1 * H;
    let a = (o.alpha || 0.5) * (0.4 + 0.6 * Math.sin(t * 1.3 + m.p * 3) ** 2);
    if (o.light) { const dx = x - o.light.x, dy = y - o.light.y; a *= Math.exp(-(dx * dx + dy * dy) / (o.light.r * o.light.r)); }
    if (a < 0.01) continue;
    const r = (o.size || 3) * (0.4 + z * z * 2.2) * (0.6 + m.s);
    ctx.fillStyle = radial(ctx, x, y, r, [[0, rgba(c, a)], [0.55, rgba(c, a * 0.45)], [1, rgba(c, 0)]]);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}

// streaks of wind-blown sand/dust
export function drawStreaks(ctx, t, o) {
  const r = rng(o.seed || 5); ctx.save(); ctx.globalCompositeOperation = o.mode || 'lighter'; ctx.lineCap = 'round';
  const c = hex(o.color || '#e8c993');
  for (let i = 0; i < o.n; i++) {
    const sp = (0.6 + r() * 0.8) * (o.speed || 900); const y = r() * H * (o.ymax || 1) + (o.ymin || 0) * H;
    const len = 40 + r() * (o.len || 220); const x = ((r() * (W + 600) + t * sp) % (W + 600)) - 300;
    const a = (o.alpha || 0.12) * (0.3 + r() * 0.7);
    ctx.strokeStyle = rgba(c, a); ctx.lineWidth = 0.6 + r() * (o.width || 2.2);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len * (o.dir || 1), y - len * 0.06 + Math.sin(t * 3 + i) * 3); ctx.stroke();
  }
  ctx.restore();
}

// soft smoke column built from drifting puffs
export function drawSmoke(ctx, x, y, t, o) {
  const n = o.n || 14, c = hex(o.color || '#b9b1a5'); const r = rng(o.seed || 7);
  ctx.save(); ctx.globalCompositeOperation = o.mode || 'source-over';
  for (let i = 0; i < n; i++) {
    const life = ((t * (o.rate || 0.12) + i / n) % 1);
    const px = x + life * (o.drift || 120) + Math.sin(life * 6 + i) * 10 * life;
    const py = y - life * (o.rise || 260);
    const rad = (o.size || 18) * (0.4 + life * 2.6) * (0.8 + r() * 0.4);
    const a = (o.alpha || 0.25) * Math.sin(Math.PI * Math.min(1, life * 1.4)) * (1 - life * 0.6);
    ctx.fillStyle = radial(ctx, px, py, rad, [[0, rgba(c, a)], [1, rgba(c, 0)]]);
    ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }
  ctx.restore();
}

// ---------- the teacher plate ----------
// The plate is a cut-out still photo for now; a talking video (HeyGen) can replace `source` later.
export class Teacher {
  constructor(img) { this.img = img; this.looks = {}; this.tmp = canvas(img.width, img.height); }
  // look: {mul:[r,g,b], add:[r,g,b], sat, contrast, rim:{side, color, width, a}, shade:{side, a}}
  bake(name, L) {
    const { img } = this; const w = img.width, h = img.height;
    const c = canvas(w, h), x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const id = x.getImageData(0, 0, w, h), d = id.data;
    const mul = L.mul || [1, 1, 1], add = L.add || [0, 0, 0], sat = L.sat ?? 1, con = L.contrast ?? 1;
    for (let p = 0; p < d.length; p += 4) {
      let r = d[p] / 255, g = d[p + 1] / 255, b = d[p + 2] / 255;
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat;
      r = (r - 0.5) * con + 0.5; g = (g - 0.5) * con + 0.5; b = (b - 0.5) * con + 0.5;
      d[p] = clamp(r * mul[0] + add[0]) * 255; d[p + 1] = clamp(g * mul[1] + add[1]) * 255; d[p + 2] = clamp(b * mul[2] + add[2]) * 255;
    }
    x.putImageData(id, 0, 0);
    if (L.shade) { // darken the side away from the key light
      x.globalCompositeOperation = 'source-atop';
      const g = x.createLinearGradient(0, 0, w, 0); const s = L.shade.side; const a = L.shade.a;
      g.addColorStop(0, `rgba(10,8,12,${s > 0 ? 0 : a})`); g.addColorStop(1, `rgba(10,8,12,${s > 0 ? a : 0})`);
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
    if (L.rim) { // rim light: alpha minus alpha shifted away from the light, blurred, added on top
      const R = L.rim; const m = canvas(w, h), mx = m.getContext('2d');
      mx.drawImage(img, 0, 0); mx.globalCompositeOperation = 'destination-out'; mx.drawImage(img, -R.side * R.width, R.width * 0.35);
      mx.globalCompositeOperation = 'source-in'; mx.fillStyle = rgba(R.color, 1); mx.fillRect(0, 0, w, h);
      const mb = canvas(w, h), mbx = mb.getContext('2d'); mbx.filter = `blur(${R.blur || 3}px)`; mbx.drawImage(m, 0, 0);
      x.globalCompositeOperation = 'source-atop'; x.globalAlpha = R.a; x.drawImage(mb, 0, 0); x.globalAlpha = 1;
    }
    x.globalCompositeOperation = 'source-over';
    this.looks[name] = c; return c;
  }
  // draw with bottom-centre anchor at (x, y), height h. m: {walk, breath, light(ctx,w,h)}
  draw(ctx, look, x, y, h, t, m = {}) {
    const src = this.looks[look]; const w = h * src.width / src.height;
    let bob = 0, rot = 0;
    const br = Math.sin(t * TAU / 4.2);
    if (m.walk) { const ph = t / (m.stride || 0.56); bob = -Math.abs(Math.sin(ph * Math.PI)) * 9 * m.walk; rot = Math.sin(ph * Math.PI) * 0.012 * m.walk; }
    rot += Math.sin(t * 0.7) * 0.004 * (m.sway ?? 1);
    let img = src;
    if (m.light) { const tx = this.tmp.getContext('2d'); tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, src.width, src.height); tx.drawImage(src, 0, 0); tx.globalCompositeOperation = 'source-atop'; m.light(tx, src.width, src.height, t); tx.globalCompositeOperation = 'source-over'; img = this.tmp; }
    ctx.save(); ctx.translate(x, y + bob); ctx.rotate(rot); ctx.scale(1, 1 + br * 0.004);
    if (m.alpha !== undefined) ctx.globalAlpha = m.alpha;
    if (m.blur) ctx.filter = `blur(${m.blur}px)`;
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
  }
}
