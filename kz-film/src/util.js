// Shared math, noise, colour and canvas helpers.
export const W = 1920, H = 1080, FPS = 30;

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, x) => clamp((x - a) / (b - a));
export const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
export const easeInOut = t => (t = clamp(t), t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = t => Math.pow(clamp(t), 3);
export const easeOutExpo = t => (t = clamp(t), t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
// window helper: 0 before a, ramps to 1 over fadeIn, holds, ramps back to 0 ending at b
export const win = (t, a, b, fi = 0.5, fo = 0.5) => Math.min(smooth(a, a + fi, t), 1 - smooth(b - fo, b, t));

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---- value noise (fast, deterministic) ----
const P = new Uint8Array(512); { const r = rng(1337); const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const G = new Float32Array(256); { const r = rng(99); for (let i = 0; i < 256; i++) G[i] = r() * 2 - 1; }
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
export function noise1(x) { const i = Math.floor(x), f = x - i; const a = G[P[i & 255]], b = G[P[(i + 1) & 255]]; return lerp(a, b, fade(f)); }
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const X = xi & 255, Y = yi & 255;
  const a = G[P[P[X] + Y]], b = G[P[P[X + 1] + Y]], c = G[P[P[X] + Y + 1]], d = G[P[P[X + 1] + Y + 1]];
  const u = fade(xf), v = fade(yf);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
export function fbm1(x, oct = 5, lac = 2.03, gain = 0.5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * noise1(x * f + i * 17.3); f *= lac; a *= gain; } return s; }
export function fbm2(x, y, oct = 5, lac = 2.02, gain = 0.5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * noise2(x * f + i * 31.7, y * f - i * 11.1); f *= lac; a *= gain; } return s; }
export function ridged1(x, oct = 6) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * (1 - Math.abs(noise1(x * f + i * 7.7))); f *= 2.1; a *= 0.5; } return s; }

// ---- colour ----
export function hex(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
export const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const col = (h, a = 1) => rgba(typeof h === 'string' ? hex(h) : h, a);

export function canvas(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function ctx2d(c) { return c.getContext('2d', { willReadFrequently: false }); }

export function vgrad(ctx, y0, y1, stops) { const g = ctx.createLinearGradient(0, y0, 0, y1); for (const [o, c] of stops) g.addColorStop(o, c); return g; }
export function radial(ctx, x, y, r, stops) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); for (const [o, c] of stops) g.addColorStop(o, c); return g; }

// soft blurred copy of a canvas (used for depth of field on baked layers)
export function blurred(src, px) { const c = canvas(src.width, src.height); const x = c.getContext('2d'); x.filter = `blur(${px}px)`; x.drawImage(src, 0, 0); return c; }
