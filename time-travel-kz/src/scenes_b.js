// Türk Khaganate steppe (552), Karakhanid city (942/960), science & culture insert.
import { W, H, clamp, lerp, smooth, easeInOut, easeOut, rng, fbm1, fbm2, hex, rgba, mixc, canvas, vgrad, radial, blurred } from './util.js';
import { bakeSky, bakeRidge, makeGrass, drawGrass, makeMotes, drawMotes, drawSmoke, drawStreaks } from './env.js';
import { horse, person, yurt, bird, banner, camel } from './shapes.js';
import { bigText, eraTitle, annot, line, SERIF, SC, SANS } from './text.js';
const TAU = Math.PI * 2;

// draw a baked layer with parallax `par` for camera {x,y,z}
export function L(ctx, img, par, cam, ox = 0, oy = 0) {
  const z = 1 + (cam.z - 1) * par;
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2 - cam.x * par + ox, -H / 2 - cam.y * par + oy); ctx.drawImage(img, 0, 0); ctx.restore();
}
export function inLayer(ctx, par, cam, fn) { const z = 1 + (cam.z - 1) * par; ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2 - cam.x * par, -H / 2 - cam.y * par); fn(); ctx.restore(); }
export const toScreen = (x, y, par, cam) => { const z = 1 + (cam.z - 1) * par; return [(x - cam.x * par - W / 2) * z + W / 2, (y - cam.y * par - H / 2) * z + H / 2]; };

// ================================================================ STEPPE 552
export function steppe(G) {
  const BWs = 2700;
  const sky = bakeSky(BWs, H, { stops: [[0, '#1b2b3c'], [0.28, '#4b5565'], [0.47, '#9c7a62'], [0.57, '#dca06a'], [0.63, '#f3c98c'], [1, '#f3c98c']], sun: { x: 1680, y: 610, r: 40, color: '#ffd89a', glow: 650 }, clouds: { cover: 0.55, scale: 1.3, y0: 120, y1: 560, lit: '#ffcf8f', shade: '#4a4552', streak: 4, seed: 3, alpha: 0.9 } });
  const far = bakeRidge(BWs, H, { baseY: 668, amp: 190, ridged: true, freq: 1.4, seed: 2.3, color: '#55586a', light: '#8f8584', dark: '#3c3f50', haze: '#c99a6e', hazeBase: 0.42, snow: true, snowLine: 0.3, snowColor: '#fbe7c8', snowShade: '#b49d93', lightDir: 1, rock: 0.8 });
  const mid = bakeRidge(BWs, H, { baseY: 790, amp: 120, freq: 0.9, seed: 7.7, color: '#4a3c2b', light: '#a07a4c', dark: '#2c2419', haze: '#b48a60', hazeBase: 0.3, lightDir: 1, detail: 4, shape: (u, h) => h * 0.9 + 0.1 });
  const near = bakeRidge(BWs, H, { baseY: 1010, amp: 120, freq: 0.6, seed: 4.1, color: '#5c4628', light: '#b88c52', dark: '#261c10', haze: '#a07a4c', hazeBase: 0.05, lightDir: 1, detail: 4, rock: 0.6 });
  const farB = blurred(far, 1.6), midB = blurred(mid, 0.8);
  const grass = makeGrass(900, 9, -200, W + 400, 905, 1110, 70, 170);
  const grassMid = makeGrass(700, 19, -200, BWs, 860, 1000, 18, 42);
  const motes = makeMotes(120, 5);
  const crest = x => { const i = clamp(Math.round(x), 0, BWs - 1); return mid.profile[i]; };
  const r = rng(31);
  const yurts = [[880, 0.95], [980, 1.15], [1090, 0.9], [1190, 1.25], [1320, 1.0], [1420, 0.85], [760, 0.8]].map(([x, s]) => ({ x, s, y: crest(x) + 40 + r() * 20 }));
  // riders on the crest: the leader with the wolf banner, and clans that converge
  const leaderX = 1560;
  const clans = []; for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1; clans.push({ side, x0: leaderX + side * (420 + r() * 700), stop: leaderX + side * (60 + (i >> 1) * 26 + r() * 20), ph: r(), s: 0.62 + r() * 0.12, banner: r() < 0.2, hat: r() < 0.5 ? 'turk' : 'helmet', dy: r() * 10 }); }
  return {
    draw(ctx, t, lt) {
      const cam = { x: lerp(0, 300, easeInOut((t - 10.9) / 9)), y: 0, z: lerp(1.0, 1.06, (t - 10.9) / 9) };
      L(ctx, sky, 0.06, cam);
      // date in the sky, behind the mountains
      inLayer(ctx, 0.12, cam, () => bigText(ctx, '552', 1180, 560, t, 11.95, 14.9, { size: 360, color: '#fff4e0', glow: '#ffb860', alpha: 0.92 }));
      inLayer(ctx, 0.2, cam, () => { for (let i = 0; i < 2; i++) bird(ctx, 900 + Math.sin(t * 0.3 + i * 2) * 160 + t * 12, 300 + Math.cos(t * 0.4 + i) * 40 + i * 30, 1.6 - i * 0.4, t * 0.9 + i * 0.3, 'rgba(50,40,40,0.75)'); });
      L(ctx, farB, 0.15, cam);
      L(ctx, midB, 0.35, cam);
      const lc = this.lc || (this.lc = canvas()); const lx = lc.getContext('2d'); lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, W, H);
      inLayer(lx, 0.35, cam, () => { const ctx = lx;
        for (const y of yurts) { yurt(ctx, y.x, y.y, y.s, { felt: '#b9a184', shade: '#5c4b3b', lightDir: 1, band: 'rgba(40,20,12,0.5)', door: '#3b1d14' }); drawSmoke(ctx, y.x + 2, y.y - 46 * y.s, t + y.x, { n: 8, color: '#d8c2a2', alpha: 0.12, size: 6, rise: 160, drift: -60, rate: 0.08, seed: y.x }); }
        const c = '#2a1d16';
        // leader (Bumyn qagan) under the wolf banner, standing horse
        const ly = crest(leaderX) + 3;
        horse(ctx, leaderX, ly, 0.78, t * 0.3, { gait: 'stand', color: c, dir: -1, rider: { hat: 'turk', cape: true, banner: { kind: 'wolf', cloth: '#3a1f19', gold: '#e0b35a', h: 135, w: 58 } } });
        for (const k of [-1, 1]) horse(ctx, leaderX + k * 46, crest(leaderX + k * 46) + 4, 0.66, t * 0.3 + k, { gait: 'stand', color: c, dir: -1, rider: { hat: 'helmet', weapon: 'spear' } });
        // clans ride in from both sides and halt beside the banner
        for (const q of clans) {
          const k = easeInOut(clamp((t - 14.6 - Math.abs(q.x0 - leaderX) / 1600) / 3.4)); const x = lerp(q.x0, q.stop, k); const moving = k > 0 && k < 1;
          const gait = !moving ? (k >= 1 ? 'stand' : 'walk') : k < 0.8 ? 'gallop' : 'canter';
          const ph = moving ? t * (gait === 'gallop' ? 2.2 : 1.5) + q.ph : t * 0.4 + q.ph;
          horse(ctx, x, crest(x) + 4 + q.dy, q.s, ph, { gait, color: c, dir: -q.side, rider: { hat: q.hat, weapon: 'spear', banner: q.banner ? { kind: 'flag', cloth: '#5b2219', h: 90, w: 34 } : null } });
        }
      });
      lx.globalCompositeOperation = 'source-atop'; lx.fillStyle = 'rgba(205,160,110,0.28)'; lx.fillRect(0, 0, W, H); lx.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.filter = 'blur(0.9px)'; ctx.drawImage(lc, 0, 0); ctx.restore();
      drawStreaks(ctx, t, { n: 30, color: '#f3d9a6', alpha: 0.07, ymin: 0.55, ymax: 0.25, speed: 160, len: 300, seed: 3 });
      L(ctx, near, 0.8, cam);
      inLayer(ctx, 0.8, cam, () => drawGrass(ctx, grassMid, t, { stem: 'rgba(150,120,70,0.9)', stem2: 'rgba(196,160,96,0.9)', plume: 'rgba(250,232,190,0.85)', wind: 0.7 }));
      // teacher
      const walk = 1 - smooth(12.9, 13.8, t);
      const tx = lerp(430, 540, easeOut((t - 10.95) / 3)) - cam.x * 0.95;
      G.teacher.draw(ctx, 'steppe', tx + 60, H + 60, 960, t, { walk, stride: 0.55 });
      drawGrass(ctx, grass, t, { stem: 'rgba(150,120,72,0.95)', stem2: 'rgba(205,170,105,0.95)', plume: 'rgba(255,240,205,0.9)', wind: 0.75, ox: -cam.x * 1.15 });
      drawMotes(ctx, motes, t, { color: '#ffe0a0', size: 3.2, alpha: 0.55, vx: -0.006, vy: -0.004, light: { x: 1600, y: 560, r: 900 } });
      // annotation + era title
      const [ax, ay] = toScreen(leaderX, crest(leaderX) - 150, 0.35, cam);
      annot(ctx, 'Бумын қаған', ax, ay, ax - 260, ay - 110, t, 14.75, 18.6, { size: 34, sub: 'Түрік қағанатының негізін қалаушы' });
      eraTitle(ctx, 'Түрік қағанаты', '552 жыл · Ұлы дала', 1780, 845, t, 16.9, 19.9, { align: 'right', size: 58, rule: 300 });
    },
  };
}

// ================================================================ KARAKHANID CITY 942 / 960
function bakeMausoleum(w, h) { // Aisha-Bibi–inspired terracotta brick monument with patterned facade
  const c = canvas(w, h), x = c.getContext('2d');
  const base = x.createLinearGradient(0, 0, w, 0); base.addColorStop(0, '#a35a35'); base.addColorStop(0.5, '#c27a4a'); base.addColorStop(1, '#8a4a2c');
  const top = 120;
  x.fillStyle = base; x.fillRect(40, top, w - 80, h - top);
  // fluted corner columns
  for (const cx of [40, w - 110]) { const g = x.createLinearGradient(cx, 0, cx + 70, 0); g.addColorStop(0, '#7a3e22'); g.addColorStop(0.5, '#d48c58'); g.addColorStop(1, '#6e381f'); x.fillStyle = g; x.fillRect(cx, top - 30, 70, h - top + 30); x.strokeStyle = 'rgba(60,25,12,0.6)'; x.lineWidth = 2; for (let k = 1; k < 6; k++) { x.beginPath(); x.moveTo(cx + k * 12, top - 30); x.lineTo(cx + k * 12, h); x.stroke(); } }
  // patterned terracotta field: lattice of small carved tiles
  const r = rng(12);
  for (let yy = top + 20; yy < h - 20; yy += 26) for (let xx = 120; xx < w - 120; xx += 26) {
    const k = ((xx / 26 | 0) + (yy / 26 | 0)) % 4; x.fillStyle = k === 0 ? 'rgba(80,35,18,0.55)' : k === 2 ? 'rgba(240,170,110,0.35)' : 'rgba(120,55,28,0.25)';
    x.save(); x.translate(xx + 13, yy + 13); x.rotate(Math.PI / 4); x.fillRect(-7, -7, 14, 14); x.restore();
    if (r() < 0.25) { x.fillStyle = 'rgba(255,210,150,0.12)'; x.fillRect(xx, yy, 26, 2); }
  }
  // portal arch with deep shadow
  const ax = w / 2, aw = w * 0.32, ah = h * 0.62, ay = h - ah;
  x.fillStyle = '#5c2a17'; x.beginPath(); x.moveTo(ax - aw / 2 - 26, h); x.lineTo(ax - aw / 2 - 26, ay + 40); x.quadraticCurveTo(ax - aw / 2 - 26, ay - 70, ax, ay - 110); x.quadraticCurveTo(ax + aw / 2 + 26, ay - 70, ax + aw / 2 + 26, ay + 40); x.lineTo(ax + aw / 2 + 26, h); x.closePath(); x.fill();
  const g2 = x.createLinearGradient(0, ay - 80, 0, h); g2.addColorStop(0, '#22100a'); g2.addColorStop(1, '#3b1a0e');
  x.fillStyle = g2; x.beginPath(); x.moveTo(ax - aw / 2, h); x.lineTo(ax - aw / 2, ay + 40); x.quadraticCurveTo(ax - aw / 2, ay - 50, ax, ay - 84); x.quadraticCurveTo(ax + aw / 2, ay - 50, ax + aw / 2, ay + 40); x.lineTo(ax + aw / 2, h); x.closePath(); x.fill();
  // carved border frame
  x.strokeStyle = 'rgba(245,190,130,0.45)'; x.lineWidth = 3; x.strokeRect(100, top + 10, w - 200, h - top - 10);
  // inscription band (abstract carved knotwork)
  x.fillStyle = '#7a3a1e'; x.fillRect(100, top + 10, w - 200, 46); x.strokeStyle = 'rgba(250,200,140,0.55)'; x.lineWidth = 2.5;
  x.beginPath(); for (let xx = 110; xx < w - 110; xx += 6) x.lineTo(xx, top + 33 + Math.sin(xx * 0.18) * 12 * Math.sin(xx * 0.031)); x.stroke();
  // little dome
  x.fillStyle = '#9a5532'; x.beginPath(); x.ellipse(w / 2, top, w * 0.22, 95, 0, Math.PI, TAU); x.fill();
  x.fillStyle = '#b06a40'; x.beginPath(); x.ellipse(w / 2 - 30, top - 10, w * 0.1, 60, 0, Math.PI, TAU); x.fill();
  return c;
}
function minaret(ctx, x, y, h, s, c, lit) { // tapering brick minaret with ornamental bands and lantern
  const b = 46 * s, tp = 26 * s; ctx.save();
  const g = ctx.createLinearGradient(x - b, 0, x + b, 0); g.addColorStop(0, c[0]); g.addColorStop(0.55, c[1]); g.addColorStop(1, c[2]); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(x - b, y); ctx.lineTo(x - tp, y - h); ctx.lineTo(x + tp, y - h); ctx.lineTo(x + b, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(40,18,10,0.35)'; for (let k = 1; k < 9; k++) { const yy = y - h * k / 9; const ww = lerp(b, tp, k / 9); ctx.fillRect(x - ww, yy, ww * 2, 5 * s); }
  ctx.fillStyle = c[1]; ctx.fillRect(x - tp * 1.5, y - h - 18 * s, tp * 3, 18 * s);
  ctx.fillStyle = c[0]; ctx.fillRect(x - tp * 1.1, y - h - 60 * s, tp * 2.2, 42 * s);
  ctx.fillStyle = lit; for (let k = -1; k <= 1; k++) ctx.fillRect(x + k * tp * 0.6 - 4 * s, y - h - 52 * s, 8 * s, 26 * s);
  ctx.fillStyle = c[0]; ctx.beginPath(); ctx.ellipse(x, y - h - 60 * s, tp * 1.15, 24 * s, 0, Math.PI, TAU); ctx.fill();
  ctx.restore();
}
function skyline(w, h, seed, col, win) {
  const c = canvas(w, h), x = c.getContext('2d'); const r = rng(seed); x.fillStyle = col;
  let xx = 0; const base = h;
  while (xx < w) { const bw = 60 + r() * 120, bh = 40 + r() * 90; x.fillRect(xx, base - bh, bw, bh); if (r() < 0.3) { x.beginPath(); x.ellipse(xx + bw / 2, base - bh, bw * 0.3, bw * 0.3, 0, Math.PI, TAU); x.fill(); } if (r() < 0.08) { x.fillRect(xx + bw / 2 - 8, base - bh - 160, 16, 160); x.beginPath(); x.ellipse(xx + bw / 2, base - bh - 160, 12, 14, 0, Math.PI, TAU); x.fill(); }
    if (win) for (let k = 0; k < 3; k++) if (r() < 0.5) { x.fillStyle = win; x.fillRect(xx + 10 + r() * (bw - 24), base - bh + 12 + r() * (bh - 30), 5, 8); x.fillStyle = col; }
    xx += bw - 6; }
  return c;
}

function shadeArch(c) {
  const x = c.getContext('2d'), w = c.width, h = c.height; const id = x.getImageData(0, 0, w, h), d = id.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (j * w + i) * 4; if (!d[p + 3]) continue;
    const row = j % 9 === 0 ? 0.72 : 1, off = ((j / 9 | 0) % 2) * 14, col = (i + off) % 28 === 0 ? 0.8 : 1; const n = 0.82 + fbm2(i / 30, j / 30, 3) * 0.35 + fbm2(i / 3, j / 3, 1) * 0.08;
    const k = row * col * n * (0.55 + 0.45 * (j / h)); d[p] *= k * 0.92; d[p + 1] *= k * 0.86; d[p + 2] = Math.min(255, d[p + 2] * k + 18); }
  x.putImageData(id, 0, 0); return c;
}
export function karakhan(G) {
  const BWk = 2400, BHk = 1500;
  const sky = bakeSky(BWk, BHk, { stops: [[0, '#050a17'], [0.38, '#10213f'], [0.6, '#2c3a5b'], [0.72, '#8a5446'], [0.8, '#d0885a'], [1, '#d0885a']], clouds: { cover: 0.38, scale: 1.1, y0: 320, y1: 960, lit: '#c2735c', shade: '#1a2440', streak: 5, seed: 8, alpha: 0.75 }, stars: { n: 320, ymax: 0.5, a: 0.95, seed: 4 } });
  const city2 = blurred(skyline(BWk, 380, 3, '#252a43', 'rgba(255,190,110,0.7)'), 1.6), city1 = blurred(skyline(BWk, 300, 7, '#151525', 'rgba(255,170,90,0.9)'), 0.8);
  const maus = shadeArch(bakeMausoleum(900, 760));
  const groundC = canvas(BWk, 420); { const x = groundC.getContext('2d'); x.fillStyle = vgrad(x, 0, 420, [[0, '#4a2e22'], [1, '#160e0c']]); x.fillRect(0, 0, BWk, 420); const r = rng(5); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${120 + r() * 60},${80 + r() * 30},${50},${0.1 + r() * 0.15})`; x.fillRect(r() * BWk, r() * 420, 30 + r() * 60, 3 + r() * 4); } }
  const motes = makeMotes(70, 9);
  const r = rng(12); const walkers = Array.from({ length: 9 }, (_, i) => ({ x: r() * BWk, sp: (r() < 0.5 ? -1 : 1) * (18 + r() * 20), s: 0.9 + r() * 0.5, hat: r() < 0.6 ? 'turban' : 'cap', lamp: r() < 0.4 }));
  return {
    draw(ctx, t, lt) {
      const tilt = easeInOut((t - 29.0) / 3.2); // camera cranes up toward the minaret on "ислам"
      const cam = { x: lerp(0, 200, (t - 23) / 11), y: lerp(140, -180, tilt), z: lerp(1.0, 1.08, (t - 23) / 11) };
      L(ctx, sky, 0.1, cam, 0, -160);
      // crescent moon
      inLayer(ctx, 0.1, cam, () => { const mx = 1500, my = 210; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = radial(ctx, mx, my, 120, [[0, 'rgba(255,240,210,0.25)'], [1, 'rgba(255,240,210,0)']]); ctx.fillRect(mx - 120, my - 120, 240, 240); ctx.restore(); ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(mx, my, 22, 0, TAU); ctx.fill(); ctx.fillStyle = '#1a2d4d'; ctx.beginPath(); ctx.arc(mx + 9, my - 5, 20, 0, TAU); ctx.fill(); });
      // dates
      inLayer(ctx, 0.15, cam, () => {
        bigText(ctx, '942', 760, 430, t, 26.15, 29.55, { fadeOut: 0.45, size: 300, color: '#ffe9c8', glow: '#ffb46a', alpha: 0.9 });
        bigText(ctx, '960', 760, 430, t, 29.4, 34, { size: 300, color: '#ffe9c8', glow: '#ffb46a', alpha: 0.9 });
      });
      L(ctx, city2, 0.3, cam, 0, 820);
      inLayer(ctx, 0.42, cam, () => minaret(ctx, 1560, 1040, 640, 1.25, ['#5a3020', '#b8744a', '#4a2618'], `rgba(255,200,120,${0.75 + 0.25 * smooth(29.2, 30.4, t)})`));
      L(ctx, city1, 0.5, cam, -100, 900);
      inLayer(ctx, 0.62, cam, () => {
        // receding side wall for volume, then the facade
        ctx.drawImage(maus, 420, 511, 648, 547);
        // lamp-lit interior of the portal
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = radial(ctx, 744, 990, 200, [[0, 'rgba(255,170,80,0.6)'], [1, 'rgba(255,140,60,0)']]); ctx.fillRect(540, 780, 420, 280); ctx.restore();
        // torch light on the facade
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [lx, ly] of [[470, 1000], [1030, 1000]]) { const f = 0.85 + 0.15 * Math.sin(t * 13 + lx) * Math.sin(t * 7.3); ctx.fillStyle = radial(ctx, lx, ly, 520, [[0, `rgba(255,150,70,${0.45 * f})`], [1, 'rgba(255,150,70,0)']]); ctx.fillRect(lx - 520, ly - 520, 1040, 1040); ctx.fillStyle = radial(ctx, lx, ly - 40, 40, [[0, 'rgba(255,240,200,0.95)'], [1, 'rgba(255,170,80,0)']]); ctx.fillRect(lx - 40, ly - 80, 80, 80); } ctx.restore();
        ctx.drawImage(groundC, -100, 1058);
        for (const w of walkers) { const x = ((w.x + t * w.sp) % BWk + BWk) % BWk; person(ctx, x, 1068, w.s, t * 0.9 + w.x, { walk: 1, dir: Math.sign(w.sp), color: '#140b08', hat: w.hat }); if (w.lamp) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = radial(ctx, x + 18 * Math.sign(w.sp), 1008, 60, [[0, 'rgba(255,200,120,0.8)'], [1, 'rgba(255,160,80,0)']]); ctx.fillRect(x - 80, 948, 200, 120); ctx.restore(); } }
      });
      // low haze
      ctx.fillStyle = vgrad(ctx, 700, 1080, [[0, 'rgba(60,50,70,0)'], [1, 'rgba(40,30,40,0.45)']]); ctx.fillRect(0, 700, W, 380);
      G.teacher.draw(ctx, 'karakhan', 1480 - cam.x * 0.2, H + 70 - (cam.y - 140) * 0.2, 900, t, { light: (tc, w, h, tt) => { const f = 0.85 + 0.15 * Math.sin(tt * 11) * Math.sin(tt * 6.1); const g = tc.createLinearGradient(0, 0, w, 0); g.addColorStop(0, `rgba(255,150,70,${0.32 * f})`); g.addColorStop(0.6, 'rgba(255,150,70,0)'); tc.fillStyle = g; tc.fillRect(0, 0, w, h); } });
      drawMotes(ctx, motes, t, { color: '#ffc27a', size: 2.4, alpha: 0.45, vx: 0.003, vy: -0.01, light: { x: 700, y: 800, r: 700 } });
      eraTitle(ctx, 'Қарахан мемлекеті', '942 жыл', 140, 850, t, 23.6, 29.0, { size: 58, rule: 300 });
      eraTitle(ctx, 'Ислам — мемлекеттік дін', '960 жыл', 140, 850, t, 29.5, 33.9, { size: 52, rule: 300 });
    },
  };
}

// ================================================================ SCIENCE / CULTURE insert
export function science(G) {
  const bg = canvas(W, H); { const x = bg.getContext('2d'); x.fillStyle = radial(x, W * 0.45, H * 0.5, 1200, [[0, '#1f2f4f'], [1, '#070b16']]); x.fillRect(0, 0, W, H); }
  // girih-like star lattice: precomputed segments
  const segs = []; const S = 150;
  for (let j = -1; j < 9; j++) for (let i = -1; i < 15; i++) {
    const cx = i * S + (j % 2) * S / 2, cy = j * S * 0.866;
    for (let k = 0; k < 8; k++) { const a1 = k * TAU / 8, a2 = (k + 3) * TAU / 8; segs.push([cx + Math.cos(a1) * S * 0.5, cy + Math.sin(a1) * S * 0.5, cx + Math.cos(a2) * S * 0.5, cy + Math.sin(a2) * S * 0.5, Math.hypot(cx - W / 2, cy - H / 2)]); }
  }
  segs.sort((a, b) => a[4] - b[4]);
  const motes = makeMotes(80, 33);
  function astrolabe(ctx, x, y, R, rot, a) {
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a;
    const gold = ctx.createLinearGradient(-R, -R, R, R); gold.addColorStop(0, '#f7d996'); gold.addColorStop(0.45, '#a8772d'); gold.addColorStop(0.7, '#f1cd82'); gold.addColorStop(1, '#7c561e');
    ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2b1a0c'; ctx.beginPath(); ctx.arc(0, 0, R * 0.9, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#d9b46a'; ctx.lineWidth = 2; for (let k = 0; k < 360; k += 5) { const a2 = k * Math.PI / 180; const l = k % 30 === 0 ? 0.08 : 0.04; ctx.beginPath(); ctx.moveTo(Math.cos(a2) * R * 0.9, Math.sin(a2) * R * 0.9); ctx.lineTo(Math.cos(a2) * R * (0.9 - l), Math.sin(a2) * R * (0.9 - l)); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(217,180,106,0.55)'; ctx.lineWidth = 1.4; for (let k = 1; k < 7; k++) { ctx.beginPath(); ctx.arc(0, R * 0.12 * k * 0.5, R * (0.2 + k * 0.1), 0, TAU); ctx.stroke(); }
    for (let k = 0; k < 12; k++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(k * TAU / 12) * R * 0.8, Math.sin(k * TAU / 12) * R * 0.8); ctx.stroke(); }
    ctx.rotate(rot); ctx.strokeStyle = gold; ctx.fillStyle = gold; ctx.lineWidth = 5; // rete
    ctx.beginPath(); ctx.arc(0, R * 0.18, R * 0.55, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R * 0.78, 0, TAU); ctx.stroke();
    for (let k = 0; k < 9; k++) { const a2 = k * TAU / 9 + 0.3; const rr = R * (0.4 + (k % 3) * 0.13); ctx.beginPath(); ctx.moveTo(Math.cos(a2) * rr * 0.6, Math.sin(a2) * rr * 0.6); ctx.quadraticCurveTo(Math.cos(a2 + 0.3) * rr, Math.sin(a2 + 0.3) * rr, Math.cos(a2) * rr * 1.1, Math.sin(a2) * rr * 1.1); ctx.stroke(); ctx.beginPath(); ctx.arc(Math.cos(a2) * rr * 1.1, Math.sin(a2) * rr * 1.1, 5, 0, TAU); ctx.fill(); }
    ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-R * 0.86, 0); ctx.lineTo(R * 0.86, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.fill();
    ctx.restore();
  }
  return {
    draw(ctx, t, lt) {
      ctx.drawImage(bg, 0, 0);
      const z = lerp(1.0, 1.12, lt / 4.5);
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.rotate(lt * 0.01); ctx.translate(-W / 2, -H / 2);
      const n = Math.floor(segs.length * easeOut((t - 33.7) / 3.2));
      ctx.strokeStyle = 'rgba(216,178,104,0.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); for (let i = 0; i < n; i++) { const s = segs[i]; ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); } ctx.stroke();
      ctx.restore();
      ctx.fillStyle = radial(ctx, W * 0.36, H * 0.52, 700, [[0, 'rgba(5,8,16,0.85)'], [1, 'rgba(5,8,16,0)']]); ctx.fillRect(0, 0, W, H);
      astrolabe(ctx, W * 0.34, H * 0.52 + Math.sin(lt * 0.8) * 6, 330, lt * 0.18, smooth(33.6, 34.4, t));
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const f = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5.3); ctx.fillStyle = radial(ctx, W * 0.2, H * 0.3, 900, [[0, `rgba(255,170,80,${0.22 * f})`], [1, 'rgba(255,170,80,0)']]); ctx.fillRect(0, 0, W, H); ctx.restore();
      drawMotes(ctx, motes, t, { color: '#ffd38a', size: 2.4, alpha: 0.5, vx: 0.002, vy: -0.008 });
      const words = [['Ғылым', 33.8], ['Мәдениет', 34.5], ['Сәулет өнері', 35.45]];
      words.forEach(([w, t0], i) => line(ctx, w, 1080, 430 + i * 118, t, t0, 38.2, { size: 92, weight: 400, blur: 12, color: i === 2 ? '#f1cf86' : '#f6ecd6', track: 0.01 }));
      ctx.save(); ctx.globalAlpha = smooth(36.0, 36.8, t); ctx.fillStyle = '#d9b46a'; ctx.fillRect(1084, 715, 300 * easeOut((t - 36) / 1), 2); ctx.restore();
      line(ctx, 'Қарахан дәуірі', 1084, 770, t, 36.2, 38.2, { size: 30, font: SANS, weight: 500, track: 0.14, color: '#cdbfa6' });
    },
  };
}
