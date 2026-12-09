// Parchment map of the Eurasian steppe, drawn from Natural Earth data, with animated overlays.
import { W, H, clamp, lerp, smooth, easeOut, easeInOut, rng, fbm2, hex, rgba, canvas, radial } from './util.js';
import { SERIF, SC, SANS } from './text.js';

const LON0 = 15, LAT1 = 62, KX = Math.cos(45 * Math.PI / 180), S = 44;
export const BW = Math.ceil(115 * KX * S), BH = Math.ceil(40 * S);
export const proj = (lon, lat) => [(lon - LON0) * KX * S, (LAT1 - lat) * S];

export const PLACES = {
  taraz: [71.37, 42.9], otrar: [68.3, 42.85], turkistan: [68.27, 43.3], samarkand: [66.96, 39.65], karakorum: [102.8, 47.2],
  xian: [108.95, 34.27], dunhuang: [94.66, 40.14], turfan: [89.19, 42.95], almaliq: [80.8, 43.9], suyab: [75.2, 42.8], sayram: [69.77, 42.3],
  bukhara: [64.42, 39.77], merv: [62.19, 37.66], baghdad: [44.4, 33.3], constantinople: [28.97, 41.0], altai: [88, 48.5], balasagun: [75.25, 42.75],
};

function ringsPath(rings) { const p = new Path2D(); for (const r of rings) { r.forEach(([lo, la], i) => { const [x, y] = proj(lo, la); i ? p.lineTo(x, y) : p.moveTo(x, y); }); p.closePath(); } return p; }
function linesPath(rings) { const p = new Path2D(); for (const r of rings) r.forEach(([lo, la], i) => { const [x, y] = proj(lo, la); i ? p.lineTo(x, y) : p.moveTo(x, y); }); return p; }

export function bakeMap(geo) {
  const c = canvas(BW, BH), x = c.getContext('2d');
  // parchment at half res
  const q = 2, pw = BW / q | 0, ph = BH / q | 0; const pc = canvas(pw, ph), px = pc.getContext('2d'); const id = px.createImageData(pw, ph), d = id.data;
  const r0 = hex('#e9d9b4'), r1 = hex('#cdb07c'), r2 = hex('#f4e8cc');
  for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
    const n = fbm2(i / 220, j / 220, 5), f = fbm2(i / 9, j / 60, 2) * 0.5, st = fbm2(i / 70 + 9, j / 70, 4);
    let k = n * 0.6 + f * 0.15; let cc = k > 0 ? [lerp(r0[0], r2[0], k), lerp(r0[1], r2[1], k), lerp(r0[2], r2[2], k)] : [lerp(r0[0], r1[0], -k), lerp(r0[1], r1[1], -k), lerp(r0[2], r1[2], -k)];
    const stain = clamp((st - 0.28) * 4); cc = cc.map((v, ii) => v * (1 - stain * 0.18) - (ii === 2 ? stain * 10 : 0));
    const p = (j * pw + i) * 4; d[p] = cc[0]; d[p + 1] = cc[1]; d[p + 2] = cc[2]; d[p + 3] = 255;
  }
  px.putImageData(id, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(pc, 0, 0, BW, BH);
  const land = ringsPath(geo.land);
  // sea: cool wash + concentric coast ripples (engraved-map look)
  x.save(); x.fillStyle = 'rgba(70,95,110,0.16)'; x.fillRect(0, 0, BW, BH); x.restore();
  x.save(); x.strokeStyle = 'rgba(60,70,75,0.10)'; for (const w of [34, 22, 12]) { x.lineWidth = w; x.stroke(land); } x.restore();
  x.save(); x.clip(land, 'evenodd'); x.fillStyle = '#e6d4ab'; x.globalAlpha = 0.9; x.fillRect(0, 0, BW, BH); x.globalAlpha = 1;
  // relief: soft brown wash in mountain belts
  const belts = [[75, 42, 9, 2.2], [87, 48.5, 4, 2], [73, 38.6, 3, 1.4], [59, 56, 1.2, 5], [44, 42.8, 4, 1], [70, 35.6, 5, 1.3], [84, 36.2, 9, 1.6], [95, 37.5, 6, 1.8], [100, 49, 5, 2], [82.5, 45, 2.5, 0.8]];
  for (const [lo, la, rl, rb] of belts) { const [bx, by] = proj(lo, la); x.save(); x.translate(bx, by); x.scale(rl * KX * S, rb * S); x.fillStyle = radial(x, 0, 0, 1, [[0, 'rgba(120,80,40,0.28)'], [1, 'rgba(120,80,40,0)']]); x.fillRect(-1, -1, 2, 2); x.restore(); }
  x.restore();
  // mountain glyphs
  const r = rng(77);
  x.save(); x.strokeStyle = 'rgba(70,45,25,0.55)'; x.fillStyle = 'rgba(70,45,25,0.18)'; x.lineWidth = 1.6;
  for (const [lo, la, rl, rb] of belts) for (let i = 0; i < rl * rb * 9; i++) {
    const a = r() * Math.PI * 2, rr = Math.sqrt(r()); const [gx, gy] = proj(lo + Math.cos(a) * rr * rl, la + Math.sin(a) * rr * rb); const s = 9 + r() * 10;
    x.beginPath(); x.moveTo(gx - s, gy); x.lineTo(gx - s * 0.1, gy - s * 1.1); x.lineTo(gx + s, gy); x.stroke();
    x.beginPath(); x.moveTo(gx - s * 0.1, gy - s * 1.1); x.lineTo(gx + s, gy); x.lineTo(gx + s * 0.2, gy); x.closePath(); x.fill();
  }
  x.restore();
  // coast & lakes & rivers
  x.save(); x.strokeStyle = 'rgba(58,38,22,0.85)'; x.lineWidth = 2.2; x.lineJoin = 'round'; x.stroke(land); x.restore();
  const lakes = ringsPath(geo.lakes); x.save(); x.fillStyle = 'rgba(80,110,120,0.35)'; x.fill(lakes, 'evenodd'); x.strokeStyle = 'rgba(58,38,22,0.7)'; x.lineWidth = 1.6; x.stroke(lakes); x.restore();
  x.save(); x.strokeStyle = 'rgba(70,95,110,0.55)'; x.lineWidth = 1.5; x.lineJoin = 'round'; x.stroke(linesPath(geo.rivers)); x.restore();
  // graticule
  x.save(); x.strokeStyle = 'rgba(90,60,30,0.10)'; x.lineWidth = 1;
  for (let lo = 20; lo <= 130; lo += 10) { const [a] = proj(lo, 0); x.beginPath(); x.moveTo(a, 0); x.lineTo(a, BH); x.stroke(); }
  for (let la = 25; la <= 60; la += 5) { const [, b] = proj(0, la); x.beginPath(); x.moveTo(0, b); x.lineTo(BW, b); x.stroke(); }
  x.restore();
  // static water labels
  const lab = (s, lo, la, size, rot = 0) => { const [lx, ly] = proj(lo, la); x.save(); x.translate(lx, ly); x.rotate(rot); x.font = `italic 500 ${size}px ${SERIF}`; x.letterSpacing = `${size * 0.12}px`; x.textAlign = 'center'; x.fillStyle = 'rgba(50,70,80,0.75)'; x.fillText(s, 0, 0); x.restore(); };
  lab('Каспий теңізі', 50.6, 42.2, 34, -1.35); lab('Арал', 59.8, 45.0, 26); lab('Балқаш', 75.4, 45.9, 24, -0.25); lab('Ыстықкөл', 77.3, 41.85, 18);
  // vignette burn
  x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = radial(x, BW / 2, BH / 2, BW * 0.62, [[0.55, 'rgba(255,255,255,1)'], [1, 'rgba(150,110,70,1)']]); x.fillRect(0, 0, BW, BH); x.restore();
  c.kz = ringsPath(geo.kz);
  return c;
}

// ---- smooth polyline helpers ----
export function curve(lonlats, steps = 18) {
  const P = lonlats.map(([lo, la]) => proj(lo, la)); const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) { const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); }
  }
  out.push(P[P.length - 1]);
  const L = [0]; for (let i = 1; i < out.length; i++) L.push(L[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
  out.len = L; return out;
}
export function pointAt(cv, u) { const T = cv.len[cv.len.length - 1] * clamp(u); let i = 1; while (i < cv.length - 1 && cv.len[i] < T) i++; const a = cv.len[i - 1], b = cv.len[i]; const k = (T - a) / Math.max(1e-6, b - a); return [lerp(cv[i - 1][0], cv[i][0], k), lerp(cv[i - 1][1], cv[i][1], k), Math.atan2(cv[i][1] - cv[i - 1][1], cv[i][0] - cv[i - 1][0])]; }
function strokePart(ctx, cv, u0, u1) { const T0 = cv.len[cv.len.length - 1] * u0, T1 = cv.len[cv.len.length - 1] * u1; ctx.beginPath(); let started = false; for (let i = 0; i < cv.length; i++) { if (cv.len[i] < T0) continue; if (cv.len[i] > T1) { const p = pointAt(cv, u1); ctx.lineTo(p[0], p[1]); break; } if (!started) { const p = pointAt(cv, u0); ctx.moveTo(p[0], p[1]); started = true; } ctx.lineTo(cv[i][0], cv[i][1]); } ctx.stroke(); }

// ---- per-frame map drawing ----
// cam: {lon, lat, z (screen px per base px), rot}
export function mapView(ctx, base, cam) {
  const [cx, cy] = proj(cam.lon, cam.lat);
  ctx.save(); ctx.fillStyle = '#2a1d12'; ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2); ctx.rotate(cam.rot || 0); ctx.scale(cam.z, cam.z); ctx.translate(-cx, -cy);
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(base, 0, 0);
  return () => ctx.restore();
}

export function drawRoute(ctx, cv, p, z, o = {}) {
  if (p <= 0) return; const c = hex(o.color || '#b0372a');
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.glow) { ctx.strokeStyle = rgba(hex(o.glow), 0.35); ctx.lineWidth = (o.width || 5) * 3.2 / z; ctx.filter = `blur(${4}px)`; strokePart(ctx, cv, 0, p); ctx.filter = 'none'; }
  ctx.strokeStyle = rgba(c, o.alpha || 0.95); ctx.lineWidth = (o.width || 5) / z;
  if (o.dash) ctx.setLineDash(o.dash.map(v => v / z));
  strokePart(ctx, cv, 0, p); ctx.setLineDash([]);
  if (o.arrow && p > 0.02) { const [hx, hy, a] = pointAt(cv, p); const s = (o.head || 26) / z; ctx.fillStyle = rgba(c, 1); ctx.translate(hx, hy); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.7, -s * 0.75); ctx.lineTo(-s * 0.35, 0); ctx.lineTo(-s * 0.7, s * 0.75); ctx.closePath(); ctx.fill(); }
  if (o.spark && p < 1) { const [hx, hy] = pointAt(cv, p); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = radial(ctx, hx, hy, 30 / z, [[0, 'rgba(255,240,200,0.9)'], [1, 'rgba(255,200,120,0)']]); ctx.fillRect(hx - 30 / z, hy - 30 / z, 60 / z, 60 / z); }
  ctx.restore();
}

export function city(ctx, name, lon, lat, z, t, t0, o = {}) {
  const a = smooth(t0, t0 + 0.6, t) * (o.alpha ?? 1); if (a <= 0) return; const [x, y] = proj(lon, lat); const k = easeOut((t - t0) / 0.8);
  ctx.save(); ctx.translate(x, y); ctx.scale(1 / z, 1 / z);
  const c = hex(o.color || '#4a2412');
  ctx.globalAlpha = a; ctx.fillStyle = rgba(c, 1); ctx.strokeStyle = rgba(c, 1);
  const pr = ((t - t0) % 1.4) / 1.4; ctx.lineWidth = 2; ctx.globalAlpha = a * (1 - pr) * (o.pulse ?? 1); ctx.beginPath(); ctx.arc(0, 0, 8 + pr * 34, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = a;
  ctx.beginPath(); ctx.arc(0, 0, 9 * k, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#f1e2bf'; ctx.beginPath(); ctx.arc(0, 0, 3.5 * k, 0, Math.PI * 2); ctx.fill();
  ctx.font = `600 ${o.size || 40}px ${SC}`; ctx.letterSpacing = `${(o.size || 40) * 0.14}px`; ctx.textAlign = o.align || 'left'; ctx.fillStyle = rgba(c, 1);
  ctx.shadowColor = 'rgba(244,232,204,0.9)'; ctx.shadowBlur = 10;
  ctx.fillText(name, o.align === 'right' ? -18 : o.align === 'center' ? 0 : 18, o.dy ?? -14);
  ctx.restore();
}

export function mapLabel(ctx, s, lon, lat, z, t, t0, t1, o = {}) {
  const a = Math.min(smooth(t0, t0 + 0.8, t), 1 - smooth(t1 - 0.5, t1, t)); if (a <= 0) return; const [x, y] = proj(lon, lat); const k = easeOut((t - t0) / 1.6);
  ctx.save(); ctx.translate(x, y); ctx.scale(1 / z, 1 / z); ctx.rotate(o.rot || 0);
  const size = o.size || 64; ctx.font = `${o.weight || 500} ${size}px ${o.font || SC}`; ctx.letterSpacing = `${size * lerp(0.6, o.track ?? 0.3, k)}px`; ctx.textAlign = 'center';
  ctx.fillStyle = rgba(hex(o.color || '#5a2c14'), a * (o.alpha ?? 0.9)); ctx.shadowColor = 'rgba(244,232,204,0.8)'; ctx.shadowBlur = 12; ctx.fillText(s, 0, 0); ctx.restore();
}

// soft territory wash revealed from a centre point. blob: [[lon,lat],...]
export function territory(blob) {
  const q = 4, c = canvas(BW / q | 0, BH / q | 0), x = c.getContext('2d'); x.scale(1 / q, 1 / q);
  x.beginPath(); blob.forEach(([lo, la], i) => { const [px, py] = proj(lo, la); i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath();
  const tmp = canvas(c.width, c.height), tx = tmp.getContext('2d'); tx.scale(1 / q, 1 / q); tx.fillStyle = '#fff'; tx.fill(new Path2D()); tx.beginPath(); blob.forEach(([lo, la], i) => { const [px, py] = proj(lo, la); i ? tx.lineTo(px, py) : tx.moveTo(px, py); }); tx.closePath(); tx.fill();
  const out = canvas(c.width, c.height), ox = out.getContext('2d'); ox.filter = 'blur(10px)'; ox.drawImage(tmp, 0, 0); return out;
}
export function drawTerritory(ctx, terr, color, alpha, center, radius) {
  const tmp = drawTerritory.tmp || (drawTerritory.tmp = canvas(BW / 4 | 0, BH / 4 | 0)); const tx = tmp.getContext('2d');
  tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, tmp.width, tmp.height); tx.drawImage(terr, 0, 0);
  tx.globalCompositeOperation = 'source-in'; tx.fillStyle = color; tx.fillRect(0, 0, tmp.width, tmp.height);
  const [cx, cy] = proj(...center); tx.globalCompositeOperation = 'destination-in';
  tx.fillStyle = radial(tx, cx / 4, cy / 4, Math.max(1, radius / 4), [[0, 'rgba(0,0,0,1)'], [0.85, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']]); tx.fillRect(0, 0, tmp.width, tmp.height);
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(tmp, 0, 0, BW, BH); ctx.restore();
}
