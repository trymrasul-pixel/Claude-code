// Frame renderer: 2.5D plates (three.js) -> per-shot 2D canvas (particles, titles) -> WebGL2 post (transition, grade, bloom).
import * as THREE from 'three';
import { W, H, FPS, clamp, smooth, easeInOut, easeIn, easeOut, rng, canvas, radial, hex, rgba } from './util.js';
import { makeMotes, drawMotes, drawStreaks, drawSmoke } from './env.js';
import { createPost } from './post.js';
import { Plate, setCamera, project } from './layer25d.js';
import { era, year, caption, finale, presents, title, credit } from './text.js';
import { SHOTS as FILM_SHOTS, DURATION as FILM_DURATION, mixGrade } from './shots.js';
const INTRO = new URLSearchParams(location.search).has('intro');
const { INTRO_SHOTS, INTRO_DURATION } = INTRO ? await import('./intro.js') : {};
const SHOTS = INTRO ? INTRO_SHOTS : FILM_SHOTS, DURATION = INTRO ? INTRO_DURATION : FILM_DURATION;

window.FPS = FPS; window.DURATION = DURATION;
const out = document.getElementById('out');
const post = createPost(out);
const glc = canvas(W, H);
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: false, preserveDrawingBuffer: true, alpha: false });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 200);
const cvA = canvas(W, H), cvB = canvas(W, H);
const plates = new Map();
const motes = makeMotes(70, 11);

const EASE = { io: u => 0.45 * u + 0.55 * u * u * (3 - 2 * u), in: u => u * u * (0.4 + 0.6 * u), out: u => 1 - (1 - u) * (1 - u) * (0.4 + 0.6 * (1 - u)), lin: u => u };
function camAt(shot, t) {
  const k = shot.cam; if (t <= k[0].t) return k[0]; if (t >= k[k.length - 1].t) return k[k.length - 1];
  let i = 0; while (t > k[i + 1].t) i++;
  const a = k[i], b = k[i + 1]; const u = EASE[b.ease || 'io']((t - a.t) / (b.t - a.t)); const o = {};
  for (const key of ['x', 'y', 'z', 'yaw', 'pitch', 'roll']) o[key] = (a[key] || 0) + ((b[key] || 0) - (a[key] || 0)) * u;
  o.zoom = (a.zoom || 1.08) + ((b.zoom || 1.08) - (a.zoom || 1.08)) * u; return o;
}
async function plateOf(shot) {
  let p = plates.get(shot.id); if (!p) { p = new Plate(shot); plates.set(shot.id, p); } await p.load(); return p;
}
const P = (u, v, d = 0.5) => project(cam, u, v, d);

// ---------- overlays (drawn in screen space, anchored through the shot camera) ----------
function sparks(ctx, t, o) {
  const r = rng(o.seed || 3); const c = hex(o.color); ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const dis = o.dissolve ? smooth(o.dissolve[0], o.dissolve[1], t) : 0; const win = o.window ? Math.min(smooth(o.window[0], o.window[0] + 0.8, t), 1 - smooth(o.window[1] - 1.2, o.window[1], t)) : 1; if (win <= 0) { ctx.restore(); return; }
  for (let i = 0; i < o.n; i++) {
    const th0 = r() * Math.PI * 2, sp = (0.15 + r() * 0.35) * (r() < 0.5 ? 1 : -1) * 0.6, rad = 0.82 + r() * 0.32, ph = r() * 7, sz = 1.2 + r() * 2.6;
    const th = th0 + t * sp; const grow = 1 + dis * (0.4 + r() * 1.4);
    const u = o.cx + Math.cos(th) * o.rx * rad * grow, v = o.cy + Math.sin(th) * o.ry * rad * grow - dis * r() * 0.25;
    const [x, y] = P(u, v, 0.5);
    const a = (0.35 + 0.65 * Math.sin(t * (2 + r() * 3) + ph) ** 2) * (1 - dis) * win;
    if (a < 0.02) continue; const R = sz * 3.2;
    ctx.fillStyle = radial(ctx, x, y, R, [[0, rgba(c, a)], [0.3, rgba(c, a * 0.4)], [1, rgba(c, 0)]]); ctx.fillRect(x - R, y - R, R * 2, R * 2);
  }
  ctx.restore();
}
function embers(ctx, t, o) {
  const r = rng(o.seed || 9); ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const [bx, by] = P(o.x, o.y, o.d ?? 0.5);
  for (let i = 0; i < o.n; i++) {
    const rate = 0.18 + r() * 0.25, off = r(), sx = (r() - 0.5) * (o.spread || 120), sw = 20 + r() * 40, ph = r() * 6;
    const life = (t * rate + off) % 1; const x = bx + sx + Math.sin(life * 5 + ph) * sw * life, y = by - life * (180 + r() * 260);
    const a = Math.sin(Math.PI * life) * (0.5 + 0.5 * Math.sin(t * 17 + ph * 3)) * 0.9; const R = 2.2 + r() * 3;
    ctx.fillStyle = radial(ctx, x, y, R * 2.4, [[0, `rgba(255,214,140,${a})`], [0.35, `rgba(255,140,50,${a * 0.5})`], [1, 'rgba(255,90,20,0)']]);
    ctx.fillRect(x - R * 2.4, y - R * 2.4, R * 4.8, R * 4.8);
  }
  ctx.restore();
}
function sandstorm(ctx, t, a, b) {
  const k = smooth(a, b, t); if (k <= 0) return;
  ctx.save(); const g = ctx.createLinearGradient(W, 0, 0, H); g.addColorStop(0, `rgba(214,170,110,${0.55 * k})`); g.addColorStop(1, `rgba(170,120,70,${0.25 * k})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  drawStreaks(ctx, t, { n: Math.round(40 + 160 * k), alpha: 0.25 * k + 0.05, ymin: 0, speed: 1400, len: 380, width: 3, color: '#f0d7a6', seed: 21 });
  drawStreaks(ctx, t * 1.3, { n: Math.round(30 * k), alpha: 0.35 * k, ymin: 0.2, speed: 2200, len: 600, width: 6, color: '#e2bd85', seed: 22, mode: 'source-over' });
}
function overlays(ctx, shot, t) {
  const o = shot.over || {};
  if (o.smoke) for (const s of o.smoke) { const [x, y] = P(s.x, s.y, s.d ?? 0.5); drawSmoke(ctx, x, y, t, { n: 16, color: s.color, alpha: s.alpha, size: s.size, rise: s.rise, drift: s.drift, rate: 0.07, seed: Math.round(s.x * 100) }); }
  if (o.streaks) drawStreaks(ctx, t, { len: 200, width: 2, ...o.streaks });
  if (o.embers) embers(ctx, t, o.embers);
  if (o.sparks) sparks(ctx, t, o.sparks);
  if (o.motes) { const m = o.motes; drawMotes(ctx, motes, t, { color: m.color, alpha: m.alpha, size: m.size, vx: 0.004, vy: -0.005, light: m.light ? { x: m.light[0] * W, y: m.light[1] * H, r: m.light[2] } : null }); }
  if (o.sandstorm) sandstorm(ctx, t, ...o.sandstorm);
}
function titles(ctx, shot, t) {
  for (const x of shot.text || []) {
    const o = { ...x, x: x.x * W, y: x.y * H };
    if (x.type === 'era') era(ctx, t, o); else if (x.type === 'year') year(ctx, t, o); else if (x.type === 'caption') caption(ctx, t, o); else if (x.type === 'finale') finale(ctx, t, o); else if (x.type === 'presents') presents(ctx, t, o); else if (x.type === 'title') title(ctx, t, o); else if (x.type === 'credit') credit(ctx, t, o);
  }
}
// draw one shot into a 2D canvas; returns its camera state for rays/portal anchoring
const keyed = (k, t, d) => { if (!k) return d; if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const u = easeInOut((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * u; } return k[k.length - 1][1]; };
async function drawShot(cv, shot, t) {
  const ctx = cv.getContext('2d'); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  if (!shot.img) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); overlays(ctx, shot, t); titles(ctx, shot, t); return { sun: null, rays: 0, cam: cam.clone() }; }
  const plate = await plateOf(shot); const c = camAt(shot, t); setCamera(cam, c);
  plate.update(t, { ...(shot.look || {}), bright: keyed(shot.bright, t, shot.look?.bright ?? 1) }); renderer.render(plate.scene, cam);
  const bl = keyed(shot.blur, t, 0);
  if (bl > 0.3) { ctx.filter = `blur(${bl.toFixed(1)}px)`; ctx.drawImage(glc, -bl * 2, -bl * 2, W + bl * 4, H + bl * 4); ctx.filter = 'none'; } else ctx.drawImage(glc, 0, 0);
  overlays(ctx, shot, t); titles(ctx, shot, t);
  const sun = shot.sun ? P(shot.sun[0], shot.sun[1], shot.sun[2]) : null;
  return { sun, rays: shot.rays || 0, raysCol: shot.raysCol, cam: cam.clone() };
}
function stateAt(t) {
  let k = 0; for (let i = 0; i < SHOTS.length; i++) if (SHOTS[i].t0 <= t) k = i;
  const cur = SHOTS[k], prev = k > 0 && t < cur.t0 + cur.tin.dur ? SHOTS[k - 1] : null;
  const p = prev ? clamp((t - cur.t0) / cur.tin.dur) : 1; return { cur, prev, p, k };
}
window.stateAt = t => { const s = stateAt(t); return { shot: s.cur.id, st: {} }; };
window.events = () => SHOTS.map(s => ({ id: s.id, t0: s.t0, mode: s.tin?.mode || 0, dur: s.tin?.dur || 0 }));

window.renderFrame = async (i, q = 0.92) => {
  const t = i / FPS; const { cur, prev, p } = stateAt(t);
  const fade = Math.max(1 - smooth(0.0, 1.4, t), smooth(DURATION - 0.75, DURATION - 0.05, t));
  let f;
  if (!prev) {
    const s = await drawShot(cvA, cur, t);
    f = { ...cur.g, fade, mix: 0, mode: 0, time: t, rays: s.sun ? s.rays : 0, raysPos: s.sun || [0, 0], raysCol: s.raysCol };
    post(cvA, null, f);
  } else {
    const sp = await drawShot(cvA, prev, t);
    // portal centre: where the outgoing shot's portal sits on screen right now
    let ctr = [0.5, 0.5];
    if (cur.tin.mode === 7 && cur.tin.from) { const [x, y] = project(sp.cam, cur.tin.from[0], cur.tin.from[1], 0.5); ctr = [x / W, 1 - y / H]; }
    const sc = await drawShot(cvB, cur, t);
    const pe = easeInOut(p);
    const g = mixGrade(prev.g, cur.g, pe);
    const rays = pe < 0.5 ? (sp.sun ? sp.rays * (1 - 2 * pe) : 0) : (sc.sun ? sc.rays * (2 * pe - 1) : 0);
    const raysPos = pe < 0.5 ? (sp.sun || [0, 0]) : (sc.sun || [0, 0]);
    f = { ...g, fade, mix: cur.tin.mode === 7 ? p : pe, mode: cur.tin.mode, time: t, rays, raysPos, raysCol: (pe < 0.5 ? sp.raysCol : sc.raysCol), ctr, ringCol: cur.tin.ring };
    post(cvA, cvB, f);
  }
  // free plates that are no longer needed
  const { k } = stateAt(t); const keep = new Set([SHOTS[k].id, SHOTS[k + 1]?.id, SHOTS[k - 1]?.id]);
  for (const [id, pl] of plates) if (!keep.has(id)) { pl.dispose(); plates.delete(id); }
  return out.toDataURL('image/jpeg', q);
};

(async () => {
  try {
    const sample = 'ТҮРІК ҚАҒАНАТЫ Әмір Темір Өткенді білу болашақты түсіну 1465–1466 жылдар • —';
    await Promise.all(['400', '500', '600'].map(w => document.fonts.load(`${w} 40px "Montserrat"`, sample)).concat([document.fonts.load('400 40px "PT Serif"', sample)]));
    await document.fonts.ready;
    window.READY = true;
  } catch (e) { window.ERR = String(e.stack || e); }
})();
