// Documentary-epic typography: Montserrat (wide-tracked caps) for titles, PT Serif for years. All strings Kazakh.
import { W, H, clamp, smooth, easeOut, easeInOut, canvas } from './util.js';
export const SANS = '"Montserrat"', SERIF = '"PT Serif"';
const off = canvas(W, 360), ox = off.getContext('2d');
const vis = (t, t0, t1, fi = 0.7, fo = 0.6) => Math.min(smooth(t0, t0 + fi, t), 1 - smooth(t1 - fo, t1, t));

// soft dark scrim behind a text block (keeps titles legible without boxes)
export function scrim(ctx, x, y, w, h, a) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, Math.max(w, h) * 0.62);
  g.addColorStop(0, 'rgba(8,6,4,0.55)'); g.addColorStop(0.6, 'rgba(8,6,4,0.28)'); g.addColorStop(1, 'rgba(8,6,4,0)');
  ctx.fillStyle = g; ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(1, h / w); ctx.translate(-(x + w / 2), -(y + h / 2)); ctx.fillRect(x - w, y + h / 2 - w, w * 3, w * 2); ctx.restore(); ctx.restore();
}
// text revealed left->right with a soft edge, tracking settling, slight rise
function reveal(ctx, str, x, y, t, t0, t1, o) {
  const a = vis(t, t0, t1, o.fi ?? 0.8, o.fo ?? 0.6); if (a <= 0) return 0;
  const k = easeOut((t - t0) / (o.dur ?? 1.4));
  const size = o.size; const track = (o.track ?? 0.3) + (o.trackFrom ?? 0.25) * (1 - k);
  ox.clearRect(0, 0, W, 360); ox.font = `${o.weight ?? 600} ${size}px ${o.font ?? SANS}`; ox.letterSpacing = `${track * size}px`; ox.textBaseline = 'alphabetic';
  const tw = ox.measureText(str).width; const pad = 40;
  ox.fillStyle = o.color ?? '#f6efe2'; ox.shadowColor = 'rgba(0,0,0,0.55)'; ox.shadowBlur = size * 0.35; ox.shadowOffsetY = size * 0.04;
  ox.fillText(str, pad, 250);
  if (o.gold) { ox.globalCompositeOperation = 'source-atop'; const g = ox.createLinearGradient(pad, 250 - size, pad, 250); g.addColorStop(0, '#fff3cf'); g.addColorStop(0.55, '#e7c27a'); g.addColorStop(1, '#b8873f'); ox.shadowColor = 'transparent'; ox.fillStyle = g; ox.fillRect(0, 0, W, 360); ox.globalCompositeOperation = 'source-over'; }
  // left->right reveal mask
  const edge = (tw + 2 * pad) * clamp((t - t0) / (o.wipe ?? 1.1) * 1.15, 0, 1.2);
  ox.globalCompositeOperation = 'destination-in'; const m = ox.createLinearGradient(edge - 160, 0, edge, 0); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  ox.fillStyle = m; ox.fillRect(0, 0, W, 360); ox.globalCompositeOperation = 'source-over';
  const dx = o.align === 'right' ? x - tw - pad : o.align === 'center' ? x - tw / 2 - pad : x - pad;
  ctx.save(); ctx.globalAlpha = a; ctx.drawImage(off, dx, y - 250 + (1 - k) * (o.rise ?? 10)); ctx.restore();
  return tw;
}
// era block: small kicker line, big tracked title, thin gold rule, optional year in serif
export function era(ctx, t, o) {
  const { x, y, t0, t1 } = o, al = o.align || 'left';
  const a = vis(t, t0, t1); if (a <= 0) return;
  scrim(ctx, al === 'right' ? x - 820 : al === 'center' ? x - 450 : x - 80, y - 170, 900, o.year ? 330 : 260, a * (o.scrim ?? 0.9));
  if (o.kicker) reveal(ctx, o.kicker, x, y - o.size * 1.25, t, t0, t1, { size: 22, weight: 500, track: 0.42, trackFrom: 0.2, align: al, color: '#e9d2a0', wipe: 0.9 });
  const tw = reveal(ctx, o.title, x, y, t, t0 + 0.15, t1, { size: o.size || 62, weight: 600, track: 0.24, align: al, wipe: 1.3 });
  // rule
  const k = easeInOut((t - t0 - 0.6) / 1.2) * a; const len = Math.min(tw, 520) * k;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#d9b46a';
  const ry = y + (o.size || 62) * 0.38; const rx = al === 'right' ? x - len : al === 'center' ? x - len / 2 : x; ctx.fillRect(rx, ry, len, 2); ctx.restore();
  if (o.year) reveal(ctx, o.year, x, y + (o.size || 62) * 0.38 + (o.yearSize || 74) * 1.12, t, t0 + (o.yearDelay ?? 0.5), t1, { size: o.yearSize || 74, font: SERIF, weight: 400, track: 0.04, trackFrom: 0.12, align: al, gold: true, wipe: 1.0 });
  if (o.sub) reveal(ctx, o.sub, x, y + (o.size || 62) * 0.38 + (o.year ? (o.yearSize || 74) * 1.12 : 0) + 48, t, t0 + (o.subDelay ?? 0.9), t1, { size: o.subSize || 30, font: SERIF, weight: 400, track: 0.02, trackFrom: 0.06, align: al, color: '#efe6d6', wipe: 1.4 });
}
// standalone year (+ optional description line under it)
export function year(ctx, t, o) {
  const { x, y, t0, t1 } = o, al = o.align || 'left'; const a = vis(t, t0, t1); if (a <= 0) return;
  scrim(ctx, al === 'right' ? x - 900 : al === 'center' ? x - 480 : x - 80, y - 150, 980, o.sub ? 300 : 210, a * (o.scrim ?? 0.85));
  reveal(ctx, o.text, x, y, t, t0, t1, { size: o.size || 96, font: SERIF, weight: 400, track: 0.04, trackFrom: 0.15, align: al, gold: true, wipe: 1.0 });
  if (o.sub) for (let i = 0; i < o.sub.length; i++) reveal(ctx, o.sub[i], x, y + 62 + i * 44, t, t0 + 0.55 + i * 0.25, t1, { size: o.subSize || 32, weight: 500, track: 0.06, trackFrom: 0.1, align: al, color: '#f3ebdd', wipe: 1.3 });
}
// small name caption with a short rule
export function caption(ctx, t, o) {
  const { x, y, t0, t1 } = o, al = o.align || 'left'; const a = vis(t, t0, t1, 0.5, 0.5); if (a <= 0) return;
  scrim(ctx, al === 'right' ? x - 520 : x - 60, y - 90, 580, 150, a * 0.75);
  const tw = reveal(ctx, o.text, x, y, t, t0, t1, { size: o.size || 30, weight: 600, track: 0.3, trackFrom: 0.18, align: al, wipe: 0.9, fi: 0.5, fo: 0.5 });
  const k = easeOut((t - t0 - 0.2) / 0.8) * a; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#d9b46a';
  const len = 60 * k; ctx.fillRect(al === 'right' ? x - len : x, y + 16, len, 2); ctx.restore();
}
// the closing line
export function finale(ctx, t, o) {
  const { x, y, t0, t1 } = o; const a = vis(t, t0, t1, 1.0, 0.6); if (a <= 0) return;
  scrim(ctx, x - 80, y - 160, 1000, 300, a * 0.9);
  reveal(ctx, 'Өткенді білу —', x, y, t, t0, t1, { size: 68, font: SERIF, weight: 400, track: 0.02, trackFrom: 0.1, wipe: 1.2, fi: 1.0 });
  reveal(ctx, 'болашақты түсіну', x, y + 86, t, t0 + 0.75, t1, { size: 68, font: SERIF, weight: 400, track: 0.02, trackFrom: 0.1, gold: true, wipe: 1.3, fi: 1.0 });
}
// ---- opening titles ----
// "X PRESENTS": small wide-tracked caps between two hairlines that draw outward
export function presents(ctx, t, o) {
  const { x, y, t0, t1 } = o; const a = vis(t, t0, t1, 1.0, 0.8); if (a <= 0) return;
  const tw = reveal(ctx, o.text, x, y, t, t0, t1, { size: 32, weight: 500, track: 0.58, trackFrom: 0.35, align: 'center', color: '#f2dcab', wipe: 1.6, dur: 2.4, fi: 1.0, fo: 0.8, rise: 4 });
  const k = easeInOut((t - t0 - 0.3) / 1.8) * a, len = 140 * k, gap = tw / 2 + 46;
  ctx.save(); ctx.globalAlpha = a * 0.9; ctx.fillStyle = '#c9a25c';
  ctx.fillRect(x - gap - len, y - 9, len, 1.5); ctx.fillRect(x + gap, y - 9, len, 1.5); ctx.restore();
}
// main title: tracked kicker line over a large title, centred, with a gold rule between
export function title(ctx, t, o) {
  const { x, y, t0, t1 } = o; const a = vis(t, t0, t1, 1.0, 0.9); if (a <= 0) return;
  scrim(ctx, x - 760, y - 190, 1520, 360, a * 0.6);
  reveal(ctx, o.kicker, x, y - 78, t, t0, t1, { size: 30, weight: 500, track: 0.52, trackFrom: 0.3, align: 'center', color: '#f1e3c6', wipe: 1.3, dur: 2.0, fi: 1.0, fo: 0.9 });
  const k = easeInOut((t - t0 - 0.5) / 1.6) * a, len = 420 * k;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#d9b46a'; ctx.fillRect(x - len / 2, y - 50, len, 1.5); ctx.restore();
  reveal(ctx, o.title, x, y + 48, t, t0 + 0.45, t1, { size: 94, weight: 600, track: 0.14, trackFrom: 0.12, align: 'center', gold: true, wipe: 1.6, dur: 2.6, fi: 1.1, fo: 0.9, rise: 14 });
}
// teacher credit: name in serif, rule, role in tracked caps
export function credit(ctx, t, o) {
  const { x, y, t0, t1 } = o; const a = vis(t, t0, t1, 0.9, 0.8); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; const gy = ctx.createLinearGradient(0, y - 150, 0, H); gy.addColorStop(0, 'rgba(10,7,4,0)'); gy.addColorStop(0.45, 'rgba(10,7,4,0.5)'); gy.addColorStop(1, 'rgba(10,7,4,0.72)');
  ctx.fillStyle = gy; ctx.fillRect(0, y - 150, W, H - y + 150);
  const gx = ctx.createLinearGradient(0, 0, W, 0); gx.addColorStop(0, 'rgba(10,7,4,0.35)'); gx.addColorStop(0.45, 'rgba(10,7,4,0.12)'); gx.addColorStop(0.7, 'rgba(10,7,4,0)');
  ctx.fillStyle = gx; ctx.fillRect(0, y - 150, W, H - y + 150); ctx.restore();
  const tw = reveal(ctx, o.name, x, y, t, t0, t1, { size: 58, font: SERIF, weight: 400, track: 0.02, trackFrom: 0.08, color: '#f6efe2', wipe: 1.4, dur: 2.0, fi: 0.9, fo: 0.8 });
  const k = easeInOut((t - t0 - 0.6) / 1.4) * a; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#d9b46a'; ctx.fillRect(x, y + 24, Math.min(tw, 560) * k, 1.5); ctx.restore();
  reveal(ctx, o.role, x, y + 78, t, t0 + (o.roleDelay ?? 0.9), t1, { size: 29, weight: 600, track: 0.36, trackFrom: 0.2, color: '#f0d49a', wipe: 1.2, dur: 1.8, fi: 0.8, fo: 0.8 });
}
