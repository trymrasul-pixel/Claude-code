// Edit decision list, locked to the narration (data/timing.json). Times in seconds.
// tin = transition into this shot from the previous one; overlap = prev.t1 - this.t0.
// modes: 1 crossfade, 2 sand wind, 3 light, 4 whip, 5 ink/burn, 6 smoke/storm
export const DURATION = 97.33;
const LB = 138; // 2.39:1 letterbox for the historical eras

const G = {
  class:   { exposure: 1.0, lift: [0.025, 0.025, 0.03], gamma: [1, 1, 1], gain: [1.0, 0.985, 0.96], sat: 0.9, contrast: 0.2, bloom: 0.35, hal: 0.1, vig: 0.42, rays: 0.32, raysPos: [330, 260], raysCol: [1, 0.95, 0.85], raysThr: 0.78, grain: 0.03 },
  book:    { exposure: 1.0, lift: [0.03, 0.02, 0.01], gain: [1.05, 0.97, 0.86], sat: 1.0, contrast: 0.28, bloom: 0.55, hal: 0.22, vig: 0.6, rays: 0.0, raysPos: [1110, 540], grain: 0.035 },
  steppe:  { exposure: 0.98, lift: [0.03, 0.025, 0.04], gain: [1.05, 0.98, 0.88], sat: 1.04, contrast: 0.34, bloom: 0.38, hal: 0.25, vig: 0.55, rays: 0.6, raysPos: [1660, 610], raysCol: [1, 0.8, 0.52], raysThr: 0.78, grain: 0.035 },
  map:     { exposure: 1.0, lift: [0.02, 0.015, 0.01], gain: [1.03, 0.98, 0.9], sat: 0.95, contrast: 0.2, bloom: 0.22, hal: 0.06, vig: 0.62, ca: 0.3, grain: 0.03 },
  karakhan:{ exposure: 1.0, lift: [0.015, 0.025, 0.05], gain: [1.0, 0.97, 1.0], sat: 1.0, contrast: 0.3, bloom: 0.6, hal: 0.35, vig: 0.6, rays: 0.0, grain: 0.04 },
  science: { exposure: 1.0, lift: [0.02, 0.03, 0.06], gain: [1.05, 0.96, 0.86], sat: 1.0, contrast: 0.26, bloom: 0.7, hal: 0.3, vig: 0.65, grain: 0.04 },
  silk:    { exposure: 1.02, lift: [0.045, 0.025, 0.03], gain: [1.08, 0.95, 0.82], sat: 1.05, contrast: 0.28, bloom: 0.55, hal: 0.3, vig: 0.5, rays: 0.9, raysPos: [1400, 560], raysCol: [1, 0.75, 0.5], raysThr: 0.72, grain: 0.035 },
  mongol:  { exposure: 1.0, lift: [0.03, 0.035, 0.05], gain: [0.93, 0.97, 1.04], sat: 0.72, contrast: 0.36, bloom: 0.45, hal: 0.15, vig: 0.6, rays: 0.75, raysPos: [1250, 300], raysCol: [0.95, 0.92, 0.85], raysThr: 0.66, grain: 0.045 },
  otrar:   { exposure: 1.0, lift: [0.02, 0.03, 0.06], gain: [1.06, 0.92, 0.84], sat: 1.0, contrast: 0.3, bloom: 0.75, hal: 0.45, vig: 0.6, rays: 0.2, raysPos: [900, 480], raysCol: [1, 0.6, 0.3], raysThr: 0.75, grain: 0.045 },
  timur:   { exposure: 0.9, lift: [0.02, 0.03, 0.045], gain: [1.03, 0.99, 0.94], sat: 1.05, contrast: 0.34, bloom: 0.45, hal: 0.18, vig: 0.5, rays: 0.6, raysPos: [300, 380], raysCol: [1, 0.86, 0.66], raysThr: 0.74, grain: 0.035 },
  zhetysu: { exposure: 0.95, lift: [0.02, 0.03, 0.05], gain: [1.03, 1.0, 0.95], sat: 1.0, contrast: 0.32, bloom: 0.32, hal: 0.12, vig: 0.45, rays: 0.35, raysPos: [520, 250], raysCol: [1, 0.92, 0.75], raysThr: 0.76, grain: 0.03 },
};

export const SHOTS = [
  { id: 'class_a',   scene: 'class',   v: 'a',   t0: 0.0,   t1: 4.1,   g: G.class, bars: 0 },
  { id: 'book_a',    scene: 'book',    v: 'a',   t0: 4.1,   t1: 8.0,   g: G.book, bars: 0 },
  { id: 'class_b',   scene: 'class',   v: 'b',   t0: 8.0,   t1: 9.35,  g: G.class, bars: 0 },
  { id: 'book_b',    scene: 'book',    v: 'b',   t0: 9.35,  t1: 11.6,  g: { ...G.book, rays: 0.7, raysPos: [1100, 520], raysThr: 0.7 }, bars: t => LB * smooth(10.6, 11.5, t) },
  { id: 'steppe',    scene: 'steppe',              t0: 10.95, t1: 19.8,  g: G.steppe, bars: LB, tin: { mode: 2 } },
  { id: 'map_turk',  scene: 'mapTurk',             t0: 19.3,  t1: 23.6,  g: G.map, bars: LB, tin: { mode: 5 } },
  { id: 'karakhan',  scene: 'karakhan',            t0: 23.0,  t1: 33.95, g: G.karakhan, bars: LB, tin: { mode: 5 } },
  { id: 'science',   scene: 'science',             t0: 33.55, t1: 38.15, g: G.science, bars: LB, tin: { mode: 3 } },
  { id: 'silk',      scene: 'silk',                t0: 37.75, t1: 41.8,  g: G.silk, bars: LB, tin: { mode: 2 } },
  { id: 'map_silk',  scene: 'mapSilk',             t0: 41.3,  t1: 49.45, g: G.map, bars: LB, tin: { mode: 5 } },
  { id: 'mongol',    scene: 'mongol',              t0: 48.85, t1: 57.2,  g: G.mongol, bars: LB, tin: { mode: 6 } },
  { id: 'map_mongol',scene: 'mapMongol',           t0: 56.75, t1: 62.2,  g: G.map, bars: LB, tin: { mode: 5 } },
  { id: 'otrar',     scene: 'otrar',               t0: 61.8,  t1: 66.3,  g: G.otrar, bars: LB, tin: { mode: 1 } },
  { id: 'timur',     scene: 'timur',               t0: 65.6,  t1: 75.0,  g: G.timur, bars: LB, tin: { mode: 6 } },
  { id: 'map_timur', scene: 'mapTimur',            t0: 74.55, t1: 79.35, g: G.map, bars: LB, tin: { mode: 5 } },
  { id: 'zhetysu',   scene: 'zhetysu',             t0: 78.8,  t1: 91.6,  g: G.zhetysu, bars: LB, tin: { mode: 3 } },
  { id: 'book_r',    scene: 'book',    v: 'r',     t0: 91.05, t1: 94.45, g: G.book, bars: t => LB * (1 - smooth(92.5, 93.5, t)), tin: { mode: 3 } },
  { id: 'class_end', scene: 'class',   v: 'end',   t0: 94.0,  t1: DURATION, g: { ...G.class, rays: 0.25 }, bars: 0, tin: { mode: 1 } },
];

function smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
const lerpArr = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export function mixGrade(a, b, k) {
  const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const va = a[key] ?? b[key], vb = b[key] ?? a[key];
    o[key] = Array.isArray(va) ? lerpArr(va, vb, k) : typeof va === 'number' ? va + (vb - va) * k : (k < 0.5 ? va : vb);
  }
  if (!a.rays && b.rays) { o.raysPos = b.raysPos; o.rays = b.rays * k; } if (a.rays && !b.rays) { o.raysPos = a.raysPos; o.rays = a.rays * (1 - k); }
  return o;
}
export const barsAt = (s, t) => typeof s.bars === 'function' ? s.bars(t) : s.bars;
