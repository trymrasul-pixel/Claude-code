// Frame renderer entry: loads assets, bakes scenes, exposes window.renderFrame(i) for the headless renderer.
import { W, H, FPS, canvas } from './util.js';
import { Teacher } from './env.js';
import { createPost } from './post.js';
import { SHOTS, DURATION, mixGrade, barsAt } from './timeline.js';
import { classroom, book } from './scenes_a.js';
import * as B from './scenes_b.js';
import * as C from './scenes_c.js';
import * as M from './scenes_map.js';
import { bakeMap } from './map.js';

const LOOKS = {
  class:    { mul: [1.0, 0.98, 0.95], sat: 0.95, rim: { side: -1, color: [235, 242, 255], width: 7, a: 0.55, blur: 3 }, shade: { side: 1, a: 0.28 } },
  steppe:   { mul: [0.86, 0.74, 0.62], add: [0.02, 0.0, 0.0], sat: 0.92, contrast: 1.05, rim: { side: 1, color: [255, 196, 120], width: 8, a: 0.85, blur: 3 }, shade: { side: -1, a: 0.4 } },
  karakhan: { mul: [0.74, 0.62, 0.55], add: [0.0, 0.01, 0.05], sat: 0.9, rim: { side: 1, color: [120, 160, 255], width: 9, a: 0.85, blur: 4 }, shade: { side: 1, a: 0.5 } },
  silk:     { mul: [1.02, 0.86, 0.72], add: [0.02, 0.0, 0.0], sat: 0.95, rim: { side: 1, color: [255, 190, 120], width: 10, a: 1.0, blur: 5 }, shade: { side: -1, a: 0.4 } },
  mongol:   { mul: [0.68, 0.7, 0.74], add: [0.0, 0.01, 0.03], sat: 0.6, contrast: 1.1, rim: { side: 1, color: [235, 235, 245], width: 7, a: 0.7, blur: 3 }, shade: { side: -1, a: 0.45 } },
  otrar:    { mul: [0.6, 0.48, 0.44], add: [0.0, 0.0, 0.04], sat: 0.9, rim: { side: 1, color: [130, 160, 255], width: 7, a: 0.55, blur: 4 }, shade: { side: 1, a: 0.5 } },
  timur:    { mul: [0.92, 0.84, 0.76], add: [0.0, 0.01, 0.02], sat: 0.98, rim: { side: -1, color: [255, 222, 170], width: 9, a: 0.85, blur: 4 }, shade: { side: 1, a: 0.3 } },
  zhetysu:  { mul: [1.02, 0.97, 0.9], add: [0.01, 0.01, 0.02], sat: 1.0, rim: { side: -1, color: [255, 238, 200], width: 9, a: 0.8, blur: 4 }, shade: { side: 1, a: 0.26 } },
};

window.FPS = FPS; window.DURATION = DURATION;
const yieldUI = () => new Promise(r => setTimeout(r, 0));
async function init() {
  const fams = ['300 80px "Cormorant Garamond"', '400 80px "Cormorant Garamond"', '500 80px "Cormorant Garamond"', '600 80px "Cormorant Garamond"', 'italic 400 80px "Cormorant Garamond"', 'italic 500 80px "Cormorant Garamond"', 'italic 600 80px "Cormorant Garamond"', '500 80px "Cormorant SC"', '600 80px "Cormorant SC"', '400 80px Inter', '500 80px Inter', '600 80px Inter'];
  await Promise.all(fams.map(f => document.fonts.load(f, 'ӘәҒғҚқҢңӨөҰұҮүІі Аа 0123')));
  const geo = await (await fetch('data/geo.json')).json();
  const img = new Image(); img.src = window.TEACHER_SRC || 'assets/teacher_crop.png'; await img.decode();
  const teacher = new Teacher(img); for (const [k, L] of Object.entries(LOOKS)) teacher.bake(k, L);
  const Gx = { geo, teacher, mapBase: bakeMap(geo), fx: {} };
  const want = new Set((new URLSearchParams(location.search).get('scenes') || '').split(',').filter(Boolean));
  const ctor = { class: classroom, book, steppe: B.steppe, karakhan: B.karakhan, science: B.science, silk: C.silk, mongol: C.mongol, otrar: C.otrar, timur: C.timur, zhetysu: C.zhetysu, mapTurk: M.mapTurk, mapSilk: M.mapSilk, mapMongol: M.mapMongol, mapTimur: M.mapTimur };
  const S = {};
  for (const [k, f] of Object.entries(ctor)) { if (!f || (want.size && !want.has(k))) continue; const t0 = performance.now(); S[k] = f(Gx); await yieldUI(); console.log('baked', k, Math.round(performance.now() - t0), 'ms'); }
  const cvA = canvas(), cvB = canvas(); const xA = cvA.getContext('2d'), xB = cvB.getContext('2d');
  const out = document.getElementById('out'); const post = createPost(out);
  const drawShot = (x, s, t) => { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); const sc = S[s.scene]; if (sc) sc.draw(x, t, t - s.t0, s.v); };
  window.stateAt = t => { const act = SHOTS.filter(s => t >= s.t0 && t < s.t1); return act; };
  window.renderFrame = (i, q = 0.92) => {
    const t = i / FPS; let act = window.stateAt(t); if (!act.length) act = [SHOTS[SHOTS.length - 1]];
    const A = act[0], Bs = act[1];
    Gx.fx = {}; drawShot(xA, A, t); let f;
    if (Bs) { drawShot(xB, Bs, t); const p = (t - Bs.t0) / (A.t1 - Bs.t0); f = { ...mixGrade(A.g, Bs.g, Math.min(1, Math.max(0, p))), mix: p, mode: Bs.tin.mode, bars: barsAt(A, t) + (barsAt(Bs, t) - barsAt(A, t)) * p }; }
    else f = { ...A.g, bars: barsAt(A, t) };
    f.mblur = Gx.fx.mblur || 0; f.time = t; f.fade = Math.max(0, (t - (DURATION - 0.45)) / 0.45);
    post(cvA, Bs ? cvB : null, f);
    return out.toDataURL('image/jpeg', q);
  };
  window.READY = true;
}
init().catch(e => { console.error(e); window.ERR = String(e.stack || e); });
