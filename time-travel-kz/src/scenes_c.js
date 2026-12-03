// Silk Road caravan, Mongol storm (1206), Otrar siege (1219), Timur & Yasawi mausoleum (1370), Zhetysu (1465–1466).
import { W, H, clamp, lerp, smooth, easeInOut, easeOut, easeIn, rng, fbm1, fbm2, hex, rgba, mixc, canvas, vgrad, radial, blurred } from './util.js';
import { bakeSky, bakeRidge, makeGrass, drawGrass, makeMotes, drawMotes, drawSmoke, drawStreaks } from './env.js';
import { horse, person, yurt, bird, banner, camel } from './shapes.js';
import { bigText, eraTitle, annot, line, SERIF, SC, SANS } from './text.js';
import { L, inLayer, toScreen } from './scenes_b.js';
const TAU = Math.PI * 2;

function texturize(c, amt = 0.25, sc = 40, seed = 0) { // multiply a baked layer by low-frequency noise (breaks flat fills)
  const x = c.getContext('2d'), w = c.width, h = c.height; const id = x.getImageData(0, 0, w, h), d = id.data;
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i++) { const p = (j * w + i) * 4; if (!d[p + 3]) continue; const k = 1 + fbm2(i / sc + seed, j / sc, 3) * amt; d[p] *= k; d[p + 1] *= k; d[p + 2] *= k; }
  x.putImageData(id, 0, 0); return c;
}

// ================================================================ SILK ROAD
export function silk(G) {
  const BWs = 3900;
  const sky = bakeSky(BWs, H, { stops: [[0, '#241d36'], [0.3, '#5e4558'], [0.5, '#b8695a'], [0.6, '#eca06a'], [0.68, '#f9cf8f'], [1, '#f9cf8f']], sun: { x: 2950, y: 660, r: 62, color: '#ffd28e', glow: 800 }, clouds: { cover: 0.4, scale: 1.0, y0: 150, y1: 520, lit: '#f6a877', shade: '#4b3346', streak: 6, seed: 12, alpha: 0.85 } });
  const dunesFar = bakeRidge(BWs, H, { baseY: 720, amp: 70, freq: 0.5, seed: 5.5, color: '#8a4d3c', light: '#c27a55', dark: '#5a3028', haze: '#e39a6e', hazeBase: 0.5, lightDir: -1, detail: 3, rock: 0.4 });
  const crest = bakeRidge(BWs, H, { baseY: 830, amp: 120, freq: 0.32, seed: 2.2, color: '#5a3022', light: '#c98652', dark: '#2a160f', haze: '#b9714c', hazeBase: 0.12, lightDir: -1, detail: 3, rock: 0.5 });
  const fg = bakeRidge(BWs, H, { baseY: 1060, amp: 160, freq: 0.25, seed: 9.1, color: '#6b3a24', light: '#d79a62', dark: '#2a160c', haze: '#a8603e', hazeBase: 0.0, lightDir: -1, detail: 3, rock: 0.45, shape: (u, h) => h * (u < 0.45 ? 1.3 : 0.4) });
  const motes = makeMotes(80, 41);
  const top = x => crest.profile[clamp(Math.round(x), 0, BWs - 1)];
  const camels = Array.from({ length: 11 }, (_, i) => ({ x0: 3500 - i * 130, ph: i * 0.17, s: 0.78 + (i % 3) * 0.04, person: i % 4 === 0 }));
  return {
    draw(ctx, t, lt) {
      const whip = easeInOut((t - 38.42) / 0.62);
      const cam = { x: lerp(0, 2150, whip) + (t - 37.75) * 20, y: 0, z: 1.0 + smooth(39, 41.8, t) * 0.04 };
      G.fx.mblur = Math.sin(Math.PI * clamp((t - 38.42) / 0.62)) * 120;
      L(ctx, sky, 0.12, cam);
      L(ctx, dunesFar, 0.3, cam);
      L(ctx, crest, 0.5, cam);
      inLayer(ctx, 0.5, cam, () => {
        for (const c of camels) { const x = c.x0 - (t - 37.75) * 34; camel(ctx, x, top(x) + 6, c.s, t * 0.55 + c.ph, { color: '#1e110c', dir: -1, load: true, loadColor: 'rgba(160,60,40,0.6)' }); if (c.person) person(ctx, x - 70, top(x - 70) + 6, 0.95, t * 0.9 + c.ph, { walk: 1, dir: -1, color: '#1e110c', hat: 'turban', staff: true }); }
        drawStreaks(ctx, t, { n: 24, color: '#ffd29a', alpha: 0.06, ymin: 0.62, ymax: 0.12, speed: -120, len: 260, dir: -1, seed: 9 });
      });
      L(ctx, fg, 0.9, cam);
      G.teacher.draw(ctx, 'silk', 560 - cam.x * 0.95, H + 70, 940, t, {});
      drawMotes(ctx, motes, t, { color: '#ffd29a', size: 2.6, alpha: 0.4, vx: -0.004, vy: -0.002, light: { x: 1100, y: 620, r: 900 } });
      const k = smooth(39.25, 40.6, t);
      if (k > 0) bigText(ctx, 'ҰЛЫ ЖІБЕК ЖОЛЫ', W / 2, 400, t, 39.25, 42, { size: 112, font: SC, weight: 600, color: '#fff0d8', glow: '#ff9a50', trackFrom: 0.6, track: 0.16, settle: 2.4 });
      line(ctx, 'Шығыс пен Батысты жалғаған керуен жолы', W / 2, 470, t, 39.9, 42, { size: 34, font: SANS, weight: 400, align: 'center', track: 0.12, color: '#f3dcc0' });
    },
  };
}

// ================================================================ MONGOL STORM 1206
export function mongol(G) {
  const BWm = 2600;
  const sky = bakeSky(BWm, H, { stops: [[0, '#11151b'], [0.32, '#2c333c'], [0.52, '#6a6c6c'], [0.62, '#b8ae98'], [0.66, '#d8ccb0'], [1, '#d8ccb0']], sun: { x: 1380, y: 330, r: 26, color: '#fff1d0', glow: 380 }, clouds: { cover: 0.72, scale: 1.4, y0: 0, y1: 560, lit: '#b9b2a4', shade: '#171b21', streak: 2.4, seed: 21, alpha: 0.96 } });
  const far = bakeRidge(BWm, H, { baseY: 700, amp: 60, freq: 0.7, seed: 3.3, color: '#3b4048', light: '#6b6f72', dark: '#272b31', haze: '#a59f92', hazeBase: 0.5, lightDir: 1, detail: 3 });
  const horde = bakeRidge(BWm, H, { baseY: 790, amp: 46, freq: 0.5, seed: 6.6, color: '#2a2a29', light: '#575249', dark: '#181816', haze: '#7d776c', hazeBase: 0.28, lightDir: 1, detail: 3 });
  const hill = bakeRidge(BWm, H, { baseY: 860, amp: 170, freq: 0.35, seed: 1.7, color: '#2b2924', light: '#4f4a40', dark: '#151412', haze: '#5f5a50', hazeBase: 0.12, lightDir: 1, detail: 4, shape: (u, h) => h * Math.exp(-Math.pow((u - 0.55) / 0.16, 2)) });
  const near = bakeRidge(BWm, H, { baseY: 1030, amp: 80, freq: 0.6, seed: 8.2, color: '#2a261f', light: '#5b5240', dark: '#12100c', haze: '#3b362d', hazeBase: 0.0, lightDir: 1, detail: 4 });
  const grass = makeGrass(700, 61, -200, W + 300, 930, 1110, 40, 110);
  const hTop = x => horde.profile[clamp(Math.round(x), 0, BWm - 1)], kTop = x => hill.profile[clamp(Math.round(x), 0, BWm - 1)];
  const r = rng(66); const riders = []; for (let i = 0; i < 150; i++) riders.push({ x: r() * (BWm + 800) - 400, s: 0.28 + r() * 0.18, ph: r(), row: r(), tug: r() < 0.04, sp: 120 + r() * 60 });
  riders.sort((a, b) => a.s - b.s);
  const leaderX = 1430;
  return {
    draw(ctx, t, lt) {
      const cam = { x: lerp(-40, 160, (t - 48.85) / 8.3), y: 0, z: lerp(1.0, 1.07, easeInOut((t - 48.85) / 8.3)) };
      const shake = Math.sin(t * 31) * Math.sin(t * 7.7) * 1.2; ctx.save(); ctx.translate(0, shake);
      L(ctx, sky, 0.05, cam);
      // lightning-free storm light breaking through
      inLayer(ctx, 0.1, cam, () => { bigText(ctx, 'XIII ғасыр', 1000, 470, t, 49.55, 52.3, { size: 200, color: '#f2ece0', glow: '#ffffff', alpha: 0.9 }); bigText(ctx, '1206', 1000, 520, t, 52.35, 57.4, { size: 330, color: '#f6f1e6', glow: '#fff7e0', alpha: 0.92 }); });
      L(ctx, far, 0.18, cam);
      L(ctx, horde, 0.35, cam);
      inLayer(ctx, 0.35, cam, () => {
        for (const q of riders) { const x = ((q.x - (t - 48.85) * q.sp * 0.25) % (BWm + 800) + BWm + 800) % (BWm + 800) - 400; horse(ctx, x, hTop(x) + 4 + q.row * 8, q.s, t * 2.2 + q.ph, { gait: 'gallop', dir: -1, color: '#16130f', rider: { hat: 'mongol', weapon: q.row < 0.5 ? 'spear' : 'bow', banner: q.tug ? { kind: 'tug', h: 110, hair: '#1a1612' } : null } }); }
        drawStreaks(ctx, t, { n: 40, color: '#b8ad98', alpha: 0.1, ymin: 0.55, ymax: 0.25, speed: -500, dir: -1, len: 280, seed: 12, mode: 'source-over' });
      });
      L(ctx, hill, 0.55, cam);
      inLayer(ctx, 0.55, cam, () => {
        const y = kTop(leaderX) + 3;
        banner(ctx, leaderX + 70, y + 26, { kind: 'tug', h: 200, hair: '#e9e4d8', speed: 1.6 }, t, '#1a1713');
        horse(ctx, leaderX, y, 0.95, t * 0.3, { gait: 'stand', dir: -1, color: '#8a8478', rider: { hat: 'mongol', cape: true } });
        for (const k of [-1, 1]) horse(ctx, leaderX + k * 80 + 40, kTop(leaderX + k * 80 + 40) + 4, 0.8, t * 0.3 + k, { gait: 'stand', dir: -1, color: '#17140f', rider: { hat: 'mongol', weapon: 'spear' } });
      });
      L(ctx, near, 0.85, cam);
      G.teacher.draw(ctx, 'mongol', 470 - cam.x * 0.9, H + 60, 900, t, {});
      drawGrass(ctx, grass, t, { stem: 'rgba(60,54,44,0.95)', stem2: 'rgba(96,86,68,0.95)', plume: 'rgba(170,160,140,0.6)', wind: -1.1, dir: 1, ox: -cam.x });
      drawStreaks(ctx, t, { n: 50, color: '#c9bea6', alpha: 0.09, speed: -900, dir: -1, len: 340, width: 3, seed: 4, mode: 'source-over' });
      ctx.restore();
      const [ax, ay] = toScreen(leaderX + 4, kTop(leaderX) - 130, 0.55, cam);
      annot(ctx, 'Шыңғыс хан', ax, ay, ax + 170, ay - 150, t, 52.9, 56.9, { size: 34 });
      eraTitle(ctx, 'Моңғол империясы', '1206 жыл', 1780, 845, t, 53.6, 57.2, { align: 'right', size: 58, rule: 300 });
    },
  };
}

// ================================================================ OTRAR SIEGE
function bakeFortress(w, h) {
  const c = canvas(w, h), x = c.getContext('2d');
  // mound (töbe)
  x.fillStyle = vgrad(x, h * 0.55, h, [[0, '#3a281e'], [1, '#140d0a']]); x.beginPath(); x.moveTo(0, h); x.bezierCurveTo(w * 0.08, h * 0.62, w * 0.2, h * 0.58, w * 0.3, h * 0.58); x.lineTo(w * 0.75, h * 0.56); x.bezierCurveTo(w * 0.86, h * 0.58, w * 0.95, h * 0.7, w, h); x.closePath(); x.fill();
  // walls + towers
  const wallY = h * 0.58, wallH = h * 0.2; x.fillStyle = '#4a3226';
  x.fillRect(w * 0.12, wallY - wallH, w * 0.76, wallH + 4);
  for (let k = 0; k <= 8; k++) { const tx = w * 0.12 + k * w * 0.095; const th = wallH * (k % 4 === 0 ? 1.5 : 1.25); x.fillStyle = '#563a2b'; x.fillRect(tx - 34, wallY - th, 68, th + 4); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(tx + 10, wallY - th, 24, th); for (let m = -2; m <= 2; m++) { x.fillStyle = '#563a2b'; x.fillRect(tx + m * 14 - 5, wallY - th - 12, 10, 12); } }
  x.fillStyle = '#4e3528'; for (let xx = w * 0.12; xx < w * 0.88; xx += 22) x.fillRect(xx, wallY - wallH - 12, 12, 12);
  // gate
  x.fillStyle = '#1a0f0b'; x.beginPath(); x.moveTo(w * 0.47, wallY + 4); x.lineTo(w * 0.47, wallY - wallH * 0.55); x.quadraticCurveTo(w * 0.5, wallY - wallH * 0.85, w * 0.53, wallY - wallH * 0.55); x.lineTo(w * 0.53, wallY + 4); x.fill();
  // citadel and roofs behind
  x.fillStyle = '#3a271e'; x.fillRect(w * 0.55, wallY - wallH * 2.0, w * 0.16, wallH); x.beginPath(); x.ellipse(w * 0.63, wallY - wallH * 2.0, w * 0.05, w * 0.05, 0, Math.PI, TAU); x.fill();
  texturize(c, 0.45, 26, 3);
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = vgrad(x, 0, h, [[0, 'rgba(10,8,14,0.55)'], [0.5, 'rgba(10,8,14,0.35)'], [1, 'rgba(10,8,14,0.7)']]); x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
  return c;
}
export function otrar(G) {
  const sky = bakeSky(W + 300, H, { stops: [[0, '#05070d'], [0.4, '#121725'], [0.62, '#3a2421'], [0.72, '#8a3d1e'], [1, '#8a3d1e']], clouds: { cover: 0.55, scale: 1.2, y0: 80, y1: 700, lit: '#a24a24', shade: '#0b0d14', streak: 3, seed: 31, alpha: 0.95 }, stars: { n: 120, ymax: 0.3, a: 0.6 } });
  const fort = bakeFortress(2100, 900);
  const motes = makeMotes(160, 71);
  const r = rng(90); const arrows = Array.from({ length: 26 }, () => ({ t0: r() * 5, x0: -200 - r() * 300, y0: 700 + r() * 200, x1: 500 + r() * 1100, y1: 470 + r() * 80, h: 260 + r() * 200 }));
  const fires = [[520, 450], [760, 430], [1180, 440], [1420, 455], [980, 300], [1650, 470]];
  const defenders = Array.from({ length: 14 }, (_, i) => ({ x: 420 + i * 95 + r() * 30, ph: r(), bow: r() < 0.7 }));
  function flame(ctx, x, y, s, t, seed) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const f = 0.8 + 0.2 * Math.sin(t * 17 + seed) * Math.sin(t * 9.3 + seed * 2);
    ctx.fillStyle = radial(ctx, x, y - 40 * s, 320 * s, [[0, `rgba(255,120,40,${0.35 * f})`], [1, 'rgba(255,90,30,0)']]); ctx.fillRect(x - 320 * s, y - 360 * s, 640 * s, 640 * s);
    for (let k = 0; k < 9; k++) { const ph = t * 4 + k * 1.37 + seed; const life = ((t * 1.8 + k / 9 + seed) % 1); const fx = x + Math.sin(ph) * 14 * s + (k - 4) * 6 * s, fy = y - life * 90 * s, fr = (26 - life * 18) * s; ctx.fillStyle = radial(ctx, fx, fy, fr * 2, [[0, `rgba(255,235,170,${0.5 * (1 - life)})`], [0.35, `rgba(255,140,50,${0.35 * (1 - life)})`], [1, 'rgba(255,70,20,0)']]); ctx.fillRect(fx - fr * 2, fy - fr * 2, fr * 4, fr * 4); }
    ctx.restore();
  }
  return {
    draw(ctx, t, lt) {
      const cam = { x: lerp(0, 120, (t - 61.8) / 4.5), y: 0, z: lerp(1.04, 1.1, (t - 61.8) / 4.5) };
      L(ctx, sky, 0.08, cam);
      inLayer(ctx, 0.3, cam, () => { for (const [fx, fy] of fires) drawSmoke(ctx, fx + 120, fy + 60, t + fx, { n: 16, color: '#2a1d1a', alpha: 0.45, size: 40, rise: 520, drift: 260, rate: 0.06, seed: fx }); });
      inLayer(ctx, 0.45, cam, () => {
        ctx.drawImage(fort, -100, 120);
        for (const d of defenders) person(ctx, d.x, 120 + 900 * 0.58 - 900 * 0.2 - 10, 0.75, t * 0.5 + d.ph, { color: '#0d0806', bow: d.bow, draw: Math.sin(t * 2 + d.ph * 6) > 0.3, spear: !d.bow, hat: 'cap' });
        for (const [fx, fy] of fires) flame(ctx, fx, fy + 120, 1.0, t, fx);
        // flaming arrows
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        for (const a of arrows) { const u = ((t - 61.8 + a.t0) % 2.4) / 1.6; if (u > 1) continue; const px = lerp(a.x0, a.x1, u), py = lerp(a.y0, a.y1, u) - Math.sin(Math.PI * u) * a.h; const u2 = Math.max(0, u - 0.06); const qx = lerp(a.x0, a.x1, u2), qy = lerp(a.y0, a.y1, u2) - Math.sin(Math.PI * u2) * a.h; const g = ctx.createLinearGradient(qx, qy, px, py); g.addColorStop(0, 'rgba(255,120,40,0)'); g.addColorStop(1, 'rgba(255,220,150,0.95)'); ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(px, py); ctx.stroke(); ctx.fillStyle = 'rgba(255,230,170,0.9)'; ctx.beginPath(); ctx.arc(px, py, 3.5, 0, TAU); ctx.fill(); }
        ctx.restore();
      });
      inLayer(ctx, 0.5, cam, () => drawSmoke(ctx, 300, 760, t, { n: 18, color: '#1c1412', alpha: 0.35, size: 70, rise: 420, drift: 900, rate: 0.05, seed: 3 }));
      // foreground attackers' silhouettes & ground
      ctx.fillStyle = vgrad(ctx, 880, 1080, [[0, 'rgba(8,5,4,0)'], [0.4, 'rgba(8,5,4,0.85)'], [1, 'rgba(5,3,2,1)']]); ctx.fillRect(0, 860, W, 220);
      for (let i = 0; i < 9; i++) horse(ctx, 80 + i * 120 - (t - 61.8) * 30, 1000 + (i % 2) * 20, 0.9, t * 0.8 + i * 0.3, { gait: 'walk', color: '#050302', dir: 1, rider: { hat: 'mongol', weapon: i % 2 ? 'spear' : 'bow', banner: i === 3 ? { kind: 'tug', h: 120, hair: '#0a0806' } : null } });
      const f = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.1);
      G.teacher.draw(ctx, 'otrar', 1500 - cam.x * 0.9, H + 70, 940, t, { light: (tc, w, h) => { const g = tc.createLinearGradient(0, 0, w, 0); g.addColorStop(0, `rgba(255,120,40,${0.55 * f})`); g.addColorStop(0.7, 'rgba(255,120,40,0)'); tc.fillStyle = g; tc.fillRect(0, 0, w, h); } });
      drawMotes(ctx, motes, t, { color: '#ff9a40', size: 2.2, alpha: 0.8, vx: 0.01, vy: -0.03 });
      eraTitle(ctx, 'Отырар қорғанысы', '1219–1220 жж.', 140, 850, t, 62.3, 66.2, { size: 58, rule: 300, accent: '#e0873f' });
    },
  };
}

// ================================================================ TIMUR / YASAWI MAUSOLEUM
function tileBand(x, x0, y0, w, h, seed) {
  const r = rng(seed); x.fillStyle = '#1d4f8a'; x.fillRect(x0, y0, w, h);
  for (let xx = x0; xx < x0 + w; xx += h) { x.fillStyle = r() < 0.5 ? '#2fa3a0' : '#e6dcc4'; x.save(); x.translate(xx + h / 2, y0 + h / 2); x.rotate(Math.PI / 4); x.fillRect(-h * 0.28, -h * 0.28, h * 0.56, h * 0.56); x.restore(); x.fillStyle = '#163d6c'; x.fillRect(xx, y0, 2, h); }
}
function bakeYasawi(w, h) {
  const c = canvas(w, h), x = c.getContext('2d');
  const brick = '#c49a6c', brickD = '#8e6a46', brickL = '#e2bd8c';
  const gy = h; // ground
  // ribbed turquoise dome on drum (behind, right)
  const dx = w * 0.78, dyB = h * 0.36; const dg = x.createLinearGradient(dx - 170, 0, dx + 170, 0); dg.addColorStop(0, '#7fd3cf'); dg.addColorStop(0.45, '#2a9d9a'); dg.addColorStop(1, '#0f4c55');
  x.fillStyle = '#b48a5e'; x.fillRect(dx - 150, dyB, 300, 120); tileBand(x, dx - 150, dyB + 30, 300, 36, 5);
  x.fillStyle = dg; x.beginPath(); x.moveTo(dx - 160, dyB); x.bezierCurveTo(dx - 165, dyB - 150, dx - 60, dyB - 230, dx, dyB - 250); x.bezierCurveTo(dx + 60, dyB - 230, dx + 165, dyB - 150, dx + 160, dyB); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(10,50,60,0.55)'; x.lineWidth = 3; for (let k = -6; k <= 6; k++) { x.beginPath(); x.moveTo(dx + k * 26, dyB); x.quadraticCurveTo(dx + k * 18, dyB - 170, dx, dyB - 248); x.stroke(); }
  // body walls
  const bx = w * 0.06, by = h * 0.46; const wg = x.createLinearGradient(0, by, 0, gy); wg.addColorStop(0, brickL); wg.addColorStop(1, brick);
  x.fillStyle = wg; x.fillRect(bx, by, w * 0.9, gy - by);
  tileBand(x, bx, by + 40, w * 0.9, 30, 9);
  // lancet niches along the side walls
  for (let k = 0; k < 7; k++) { const nx = bx + 60 + k * (w * 0.9 - 120) / 6; if (Math.abs(nx - w * 0.42) < 230) continue; x.fillStyle = '#6d4f34'; x.beginPath(); x.moveTo(nx - 26, gy - 40); x.lineTo(nx - 26, by + 160); x.quadraticCurveTo(nx, by + 110, nx + 26, by + 160); x.lineTo(nx + 26, gy - 40); x.fill(); }
  // main portal (pishtaq), unfinished, with protruding scaffold beams
  const px = w * 0.42, pw = 430, ptop = h * 0.08;
  const pg = x.createLinearGradient(px - pw / 2, 0, px + pw / 2, 0); pg.addColorStop(0, brickL); pg.addColorStop(0.6, brick); pg.addColorStop(1, brickD);
  x.fillStyle = pg; x.fillRect(px - pw / 2, ptop, pw, gy - ptop);
  for (const sx of [-1, 1]) { const tx = px + sx * (pw / 2 + 34); const tg = x.createLinearGradient(tx - 40, 0, tx + 40, 0); tg.addColorStop(0, brickD); tg.addColorStop(0.4, brickL); tg.addColorStop(1, brickD); x.fillStyle = tg; x.fillRect(tx - 40, ptop + 70, 80, gy - ptop - 70); x.fillStyle = '#2a7f86'; for (let yy = ptop + 120; yy < gy - 40; yy += 90) x.fillRect(tx - 40, yy, 80, 10); }
  x.strokeStyle = '#6b4a2c'; x.lineWidth = 7; x.lineCap = 'butt'; for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(px - pw / 2 + 25 + k * 48, ptop + 10); x.lineTo(px - pw / 2 + 25 + k * 48, ptop - 34); x.stroke(); }
  for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(px - pw / 2 - 30, ptop + 60 + k * 70); x.lineTo(px - pw / 2 + 4, ptop + 60 + k * 70); x.stroke(); x.beginPath(); x.moveTo(px + pw / 2 - 4, ptop + 60 + k * 70); x.lineTo(px + pw / 2 + 30, ptop + 60 + k * 70); x.stroke(); }
  // deep iwan arch
  const aw = 250, atop = ptop + 150; x.fillStyle = '#5a3d27'; x.beginPath(); x.moveTo(px - aw / 2 - 18, gy); x.lineTo(px - aw / 2 - 18, atop + 140); x.quadraticCurveTo(px - aw / 2 - 18, atop - 10, px, atop - 70); x.quadraticCurveTo(px + aw / 2 + 18, atop - 10, px + aw / 2 + 18, atop + 140); x.lineTo(px + aw / 2 + 18, gy); x.fill();
  const ig = x.createLinearGradient(0, atop, 0, gy); ig.addColorStop(0, '#2b1c13'); ig.addColorStop(1, '#4a3220'); x.fillStyle = ig; x.beginPath(); x.moveTo(px - aw / 2, gy); x.lineTo(px - aw / 2, atop + 140); x.quadraticCurveTo(px - aw / 2, atop + 10, px, atop - 50); x.quadraticCurveTo(px + aw / 2, atop + 10, px + aw / 2, atop + 140); x.lineTo(px + aw / 2, gy); x.fill();
  tileBand(x, px - pw / 2 + 20, ptop + 30, pw - 40, 34, 3); x.fillStyle = '#24160e'; x.beginPath(); x.moveTo(px - 46, gy); x.lineTo(px - 46, gy - 190); x.quadraticCurveTo(px, gy - 250, px + 46, gy - 190); x.lineTo(px + 46, gy); x.fill();
  texturize(c, 0.22, 18, 7);
  x.globalCompositeOperation = 'source-atop'; const lg = x.createLinearGradient(0, 0, w, 0); lg.addColorStop(0, 'rgba(255,200,140,0.10)'); lg.addColorStop(0.5, 'rgba(40,30,40,0.12)'); lg.addColorStop(1, 'rgba(30,25,45,0.45)'); x.fillStyle = lg; x.fillRect(0, 0, w, h);
  x.fillStyle = vgrad(x, 0, h, [[0, 'rgba(0,0,0,0)'], [0.7, 'rgba(30,20,20,0.05)'], [1, 'rgba(30,20,20,0.35)']]); x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
  return c;
}
export function timur(G) {
  const BWt = 2500;
  const sky = bakeSky(BWt, 1300, { stops: [[0, '#294466'], [0.35, '#6d86a0'], [0.55, '#cfac88'], [0.64, '#e9c497'], [1, '#e9c497']], sun: { x: 360, y: 780, r: 36, color: '#ffe0b0', glow: 600 }, clouds: { cover: 0.32, scale: 1.0, y0: 100, y1: 700, lit: '#ffe0bc', shade: '#8c8f9e', streak: 5, seed: 41, alpha: 0.8 } });
  const city = bakeRidge(BWt, 1300, { baseY: 1000, amp: 30, freq: 2, seed: 2.9, color: '#9c8a7c', light: '#c8b29a', dark: '#776a62', haze: '#e9d2b6', hazeBase: 0.62, lightDir: -1, detail: 2 });
  const maus = bakeYasawi(1300, 1050);
  const motes = makeMotes(70, 77);
  const r = rng(5); const pilgrims = Array.from({ length: 10 }, () => ({ x: 600 + r() * 1500, sp: (r() < 0.5 ? -1 : 1) * (10 + r() * 14), ph: r(), hat: r() < 0.6 ? 'turban' : 'cap' }));
  return {
    draw(ctx, t, lt) {
      const cam = { x: lerp(-60, 120, (t - 65.6) / 9.4), y: lerp(160, -40, easeInOut((t - 65.6) / 9.4)), z: lerp(1.0, 1.06, (t - 65.6) / 9.4) };
      L(ctx, sky, 0.08, cam, 0, -150);
      L(ctx, city, 0.25, cam, 0, -150);
      inLayer(ctx, 0.5, cam, () => {
        ctx.drawImage(maus, 760, 60);
        ctx.fillStyle = vgrad(ctx, 1100, 1300, [[0, '#b89472'], [1, '#6d5440']]); ctx.fillRect(-200, 1110, BWt, 300);
        for (const p of pilgrims) { const x = p.x + (t - 65.6) * p.sp; person(ctx, x, 1125, 0.85, t * 0.8 + p.ph, { walk: 1, dir: Math.sign(p.sp), color: '#3a2a20', hat: p.hat }); }
        // warm sun grazing the left faces
        ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = radial(ctx, 200, 700, 1600, [[0, 'rgba(255,200,140,0.35)'], [1, 'rgba(255,210,150,0)']]); ctx.fillRect(-200, -200, BWt, 1500); ctx.restore();
      });
      ctx.fillStyle = vgrad(ctx, 760, 1080, [[0, 'rgba(120,90,60,0)'], [1, 'rgba(60,40,30,0.5)']]); ctx.fillRect(0, 760, W, 320);
      bigText(ctx, '1370', 740, 330, t, 69.35, 75.2, { size: 230, color: '#fffaf0', glow: '#2a1a10', alpha: 0.96, hi: '#ffe2b0' });
      G.teacher.draw(ctx, 'timur', 460 - cam.x * 0.9, H + 70 + (cam.y - 160) * -0.1, 950, t, {});
      drawMotes(ctx, motes, t, { color: '#fff0cc', size: 2.6, alpha: 0.4, vx: 0.004, vy: -0.004, light: { x: 300, y: 500, r: 900 } });
      eraTitle(ctx, 'Әмір Темір дәуірі', 'XIV ғасыр', 1780, 845, t, 66.2, 69.4, { align: 'right', size: 60, rule: 300 });
      const [ax, ay] = toScreen(760 + 1300 * 0.3, 60 + 1050 * 0.3, 0.5, cam);
      annot(ctx, 'Қожа Ахмет Ясауи кесенесі', ax, ay, ax + 80, ay - 70, t, 71.1, 74.9, { size: 26, sub: 'Түркістан · Әмір Темірдің бұйрығымен салынған' });
    },
  };
}

// ================================================================ ZHETYSU 1465–1466
export function zhetysu(G) {
  const BWz = 2600;
  const sky = bakeSky(BWz, H, { stops: [[0, '#1f4f86'], [0.3, '#4f86ba'], [0.5, '#9fc2dc'], [0.6, '#cfdfea'], [1, '#d6e3ea']], sun: { x: 420, y: 160, r: 30, color: '#fffbe8', glow: 420 }, clouds: { cover: 0.3, scale: 0.9, y0: 60, y1: 420, lit: '#ffffff', shade: '#9fb5cc', streak: 3, seed: 51, alpha: 0.5 } });
  const peaks = bakeRidge(BWz, H, { baseY: 640, amp: 360, ridged: true, freq: 1.1, seed: 8.8, color: '#56657e', light: '#b4c0d0', dark: '#2e3a52', haze: '#b9cfe0', hazeBase: 0.08, snow: true, snowLine: 0.55, snowColor: '#ffffff', snowShade: '#8fa6c6', lightDir: -1, rock: 1.0, relief: 2.2, texScale: 260 });
  const hills = bakeRidge(BWz, H, { baseY: 760, amp: 150, freq: 0.8, seed: 3.6, color: '#5e6544', light: '#a39c66', dark: '#323823', haze: '#9fb4b8', hazeBase: 0.36, lightDir: -1, detail: 4, relief: 0.7 });
  const valley = bakeRidge(BWz, H, { baseY: 860, amp: 50, freq: 0.6, seed: 6.4, color: '#717743', light: '#b3a965', dark: '#414524', haze: '#a2b09a', hazeBase: 0.2, lightDir: -1, detail: 4 });
  const ridge = bakeRidge(BWz, H, { baseY: 1010, amp: 150, freq: 0.4, seed: 1.2, color: '#5b6230', light: '#aaa05a', dark: '#283012', haze: '#7d8a4e', hazeBase: 0.0, lightDir: -1, detail: 4, shape: (u, h) => h * (0.5 + 0.6 * Math.exp(-Math.pow((u - 0.34) / 0.18, 2))) });
  // spruce on the hills + river in the valley baked into the layers
  { const x = hills.getContext('2d'); const r = rng(7); for (let i = 0; i < 900; i++) { const px = r() * BWz; const top = hills.profile[px | 0]; const py = top + 20 + r() * 90; if (fbm2(px / 300, 3) < -0.05) continue; const s = 3 + r() * 5; x.fillStyle = `rgba(${30 + r() * 15},${52 + r() * 16},${44},0.75)`; x.beginPath(); x.moveTo(px, py - s * 2.6); x.lineTo(px - s * 0.7, py); x.lineTo(px + s * 0.7, py); x.fill(); } }
  { const x = valley.getContext('2d'); x.strokeStyle = 'rgba(190,215,230,0.75)'; x.lineWidth = 3; x.beginPath(); for (let px = 0; px < BWz; px += 8) { const py = valley.profile[px] + 46 + Math.sin(px / 210) * 14 + fbm1(px / 400) * 30; px ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 1.5; x.stroke(); }
  const grass = makeGrass(800, 81, -200, W + 300, 930, 1110, 40, 100);
  const motes = makeMotes(80, 91);
  const vTop = x => valley.profile[clamp(Math.round(x), 0, BWz - 1)], rTop = x => ridge.profile[clamp(Math.round(x), 0, BWz - 1)];
  const r = rng(17);
  const auls = Array.from({ length: 12 }, (_, i) => ({ x: 900 + i * 70 + r() * 40, s: 0.55 + r() * 0.2 }));
  const herd = Array.from({ length: 16 }, () => ({ x: 300 + r() * 600, ph: r(), c: ['#5a3a22', '#3a2418', '#8a6a4a', '#2a1c14'][(r() * 4) | 0] }));
  const gather = Array.from({ length: 22 }, (_, i) => ({ x: 1250 + i * 34 + r() * 20, ph: r(), s: 0.38 + r() * 0.08 }));
  const kX = 820, zX = 930;
  return {
    draw(ctx, t, lt) {
      const cam = { x: lerp(-80, 140, (t - 78.8) / 12.8), y: lerp(40, 0, easeOut((t - 78.8) / 4)), z: lerp(1.0, 1.07, easeInOut((t - 78.8) / 12.8)) };
      L(ctx, sky, 0.05, cam);
      inLayer(ctx, 0.1, cam, () => { bigText(ctx, '1465–1466', 760, 330, t, 82.35, 89.1, { size: 210, color: '#fffaf0', glow: '#0e2238', alpha: 0.97, hi: '#ffe8b8' }); bigText(ctx, 'ҚАЗАҚ ХАНДЫҒЫ', 640, 380, t, 89.3, 92, { size: 104, font: SC, weight: 600, color: '#fff9ec', glow: '#3a2408', trackFrom: 0.5, track: 0.12 }); });
      L(ctx, peaks, 0.14, cam);
      L(ctx, hills, 0.3, cam);
      L(ctx, valley, 0.45, cam);
      inLayer(ctx, 0.45, cam, () => {
        for (const a of auls) { const y = vTop(a.x) + 30; yurt(ctx, a.x, y, a.s, { felt: '#f4efe2', shade: '#b9ae99', lightDir: -1 }); drawSmoke(ctx, a.x, y - 44 * a.s, t + a.x, { n: 7, color: '#ffffff', alpha: 0.18, size: 5, rise: 120, drift: 40, rate: 0.08, seed: a.x }); }
        for (const h of herd) horse(ctx, h.x + Math.sin(t * 0.2 + h.ph * 9) * 6, vTop(h.x) + 40, 0.3, t * 0.2 + h.ph, { gait: 'stand', color: h.c, dir: h.ph < 0.5 ? 1 : -1 });
        for (const g of gather) horse(ctx, g.x, vTop(g.x) + 36, g.s, t * 0.3 + g.ph, { gait: 'stand', color: '#2a1d14', dir: -1, rider: { hat: 'borik', weapon: g.ph < 0.3 ? 'spear' : null, banner: g.ph > 0.9 ? { kind: 'flag', cloth: '#7a2a1a', h: 90, w: 30 } : null } });
      });
      L(ctx, ridge, 0.7, cam);
      inLayer(ctx, 0.7, cam, () => {
        const arrive = easeOut((t - 83.5) / 3.2);
        horse(ctx, lerp(kX - 380, kX, arrive), rTop(kX) + 4, 1.05, arrive < 1 ? t * 1.6 : t * 0.3, { gait: arrive < 1 ? 'canter' : 'stand', color: '#24170f', dir: 1, rider: { hat: 'borik', cape: true, banner: { kind: 'tug', h: 170, hair: '#1a120c' } } });
        horse(ctx, lerp(zX - 420, zX, arrive), rTop(zX) + 6, 1.05, arrive < 1 ? t * 1.6 + 0.3 : t * 0.3 + 1, { gait: arrive < 1 ? 'canter' : 'stand', color: '#5a3820', dir: 1, rider: { hat: 'borik', cape: true, banner: { kind: 'flag', cloth: '#8a2f1c', gold: '#d9b46a', h: 170, w: 62 } } });
      });
      G.teacher.draw(ctx, 'zhetysu', 1520 - cam.x * 0.9, H + 70, 950, t, {});
      drawGrass(ctx, grass, t, { stem: 'rgba(70,96,40,0.95)', stem2: 'rgba(120,140,60,0.95)', plume: 'rgba(235,240,210,0.8)', wind: 0.5, ox: -cam.x });
      drawMotes(ctx, motes, t, { color: '#fffbe6', size: 2.4, alpha: 0.35, vx: 0.003, vy: -0.003, light: { x: 500, y: 300, r: 900 } });
      const [k1x, k1y] = toScreen(kX, rTop(kX) - 165, 0.7, cam), [k2x, k2y] = toScreen(zX + 10, rTop(zX) - 165, 0.7, cam);
      annot(ctx, 'Керей хан', k1x, k1y, k1x - 190, k1y - 110, t, 86.65, 89.6, { size: 34 });
      annot(ctx, 'Жәнібек хан', k2x, k2y, k2x + 190, k2y - 130, t, 87.4, 89.6, { size: 34 });
      line(ctx, 'Ж Е Т І С У', W / 2 - 40, 800, t, 88.3, 91.5, { size: 64, font: SC, weight: 600, align: 'center', track: 0.3, color: '#fffaf0' });
    },
  };
}
