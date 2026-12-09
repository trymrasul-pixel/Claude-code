// Hand-authored silhouette figures with procedural gaits. Local units: ground at y=0, facing +x.
import { clamp } from './util.js';
const TAU = Math.PI * 2;

function limb(ctx, x, y, a1, a2, L1, L2, w1, w2) {
  const kx = x + Math.sin(a1) * L1, ky = y + Math.cos(a1) * L1;
  const fx = kx + Math.sin(a1 + a2) * L2, fy = ky + Math.cos(a1 + a2) * L2;
  ctx.lineCap = 'round';
  ctx.lineWidth = w1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(kx, ky); ctx.stroke();
  ctx.lineWidth = w2; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
  ctx.lineWidth = w2 * 1.35; ctx.beginPath(); ctx.moveTo(fx - 1, fy - 2); ctx.lineTo(fx + 1.5, fy); ctx.stroke();
  return [fx, fy];
}

// gait -> per-leg angles. kind: gallop | canter | walk | stand
function legAngles(kind, ph, off, front) {
  const th = TAU * (ph + off);
  if (kind === 'stand') return front ? [0.06, -0.02] : [-0.05, 0.12];
  const A = kind === 'gallop' ? 0.62 : kind === 'canter' ? 0.45 : 0.3;
  const s = Math.sin(th), lift = Math.max(0, Math.sin(th + 1.1));
  if (front) return [0.12 + A * s, -(0.15 + (kind === 'walk' ? 0.7 : 1.5) * lift)];
  return [-0.1 + A * 0.9 * s, 0.2 + (kind === 'walk' ? 0.5 : 1.0) * lift];
}

export function horse(ctx, x, y, s, ph, o = {}) {
  const kind = o.gait || 'gallop', dir = o.dir || 1, c = o.color || '#000';
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
  ctx.fillStyle = c; ctx.strokeStyle = c;
  const run = kind === 'gallop' ? 1 : kind === 'canter' ? 0.7 : 0.25;
  const bob = kind === 'stand' ? Math.sin(ph * TAU) * 0.4 : -Math.abs(Math.sin(ph * TAU)) * 5 * run;
  const pitch = kind === 'stand' ? 0 : Math.sin(ph * TAU + 0.6) * 0.05 * run;
  ctx.translate(0, bob); ctx.rotate(pitch);
  const offs = kind === 'walk' ? [0, 0.5, 0.25, 0.75] : [0, 0.08, 0.38, 0.47];
  // far legs first (thinner illusion handled by same colour)
  limb(ctx, -30, -46, ...legAngles(kind, ph, offs[1], false), 24, 27, 9, 4.2);
  limb(ctx, 28, -44, ...legAngles(kind, ph, offs[3], true), 23, 27, 8, 4.2);
  // body
  const nu = kind === 'gallop' ? 4 : 0; // head stretched forward when galloping
  ctx.beginPath();
  ctx.moveTo(-42, -52);
  ctx.bezierCurveTo(-44, -58, -42, -62, -38, -63);
  ctx.bezierCurveTo(-30, -67, -18, -66, -8, -62);
  ctx.bezierCurveTo(2, -59, 12, -61, 22, -67);
  ctx.bezierCurveTo(30, -77, 36, -92 + nu, 42 + nu, -100 + nu);
  ctx.lineTo(42 + nu, -108 + nu); ctx.lineTo(47 + nu, -101 + nu);
  ctx.bezierCurveTo(54 + nu, -96 + nu, 63 + nu * 1.5, -84 + nu * 1.6, 70 + nu * 2, -74 + nu * 2);
  ctx.quadraticCurveTo(73 + nu * 2, -67 + nu * 2, 66 + nu * 2, -66 + nu * 2);
  ctx.bezierCurveTo(60 + nu, -68 + nu, 54 + nu, -72 + nu, 50 + nu, -79 + nu);
  ctx.bezierCurveTo(46, -70, 41, -58, 38, -48);
  ctx.quadraticCurveTo(37, -41, 30, -39);
  ctx.bezierCurveTo(16, -35, -6, -34, -22, -38);
  ctx.bezierCurveTo(-34, -40, -44, -44, -42, -52);
  ctx.closePath(); ctx.fill();
  // mane: a soft wavy fringe behind the crest
  ctx.beginPath(); ctx.moveTo(22, -67);
  for (let i = 0; i <= 8; i++) { const u = i / 8; const cx = 22 + u * (20 + nu), cy = -67 - u * (33 - nu); ctx.lineTo(cx - 5 - run * 4 - Math.sin(ph * TAU * 2 + i * 1.3) * 2, cy + 3 + Math.cos(ph * TAU + i) * 1.5); }
  ctx.lineTo(42 + nu, -100 + nu); ctx.closePath(); ctx.fill();
  // tail
  const tw = Math.sin(ph * TAU * 2) * 4 * (0.3 + run);
  ctx.beginPath(); ctx.moveTo(-40, -62); ctx.quadraticCurveTo(-58 - run * 10, -60 + tw - run * 6, -66 - run * 14, -40 + tw * 1.5 - run * 14);
  ctx.quadraticCurveTo(-56 - run * 8, -50 + tw, -42, -54); ctx.fill();
  // near legs
  limb(ctx, -28, -44, ...legAngles(kind, ph, offs[0], false), 24, 27, 10, 4.6);
  limb(ctx, 30, -44, ...legAngles(kind, ph, offs[2], true), 23, 27, 9, 4.6);
  if (o.rider) rider(ctx, ph, run, o.rider, c);
  ctx.restore();
}

export function rider(ctx, ph, run, r, c) {
  const lean = 0.12 + run * 0.28;
  ctx.save(); ctx.translate(2, -62); ctx.rotate(lean); ctx.scale(1.18, 1.18);
  ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineCap = 'round';
  // leg
  ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(12, 10); ctx.stroke();
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(12, 10); ctx.lineTo(8, 25); ctx.stroke();
  // torso (robe flares at hip)
  ctx.beginPath(); ctx.moveTo(-9, 2); ctx.lineTo(10, 2); ctx.lineTo(9, -24); ctx.quadraticCurveTo(2, -30, -5, -25); ctx.closePath(); ctx.fill();
  // cape / sash streaming
  if (r.cape) { const w = Math.sin(ph * TAU * 2) * 3; ctx.beginPath(); ctx.moveTo(-4, -24); ctx.quadraticCurveTo(-22 - run * 10, -16 + w, -30 - run * 12, -4 + w); ctx.lineTo(-6, -6); ctx.fill(); }
  // head
  ctx.beginPath(); ctx.arc(3, -32, 6.2, 0, TAU); ctx.fill();
  // headwear
  ctx.beginPath();
  if (r.hat === 'turk') { ctx.moveTo(-4, -34); ctx.quadraticCurveTo(0, -46, 5, -50); ctx.quadraticCurveTo(9, -42, 10, -34); ctx.closePath(); }
  else if (r.hat === 'helmet') { ctx.moveTo(-4, -33); ctx.quadraticCurveTo(3, -46, 4, -52); ctx.quadraticCurveTo(6, -44, 10, -33); ctx.lineTo(10, -26); ctx.lineTo(-5, -26); ctx.closePath(); }
  else if (r.hat === 'mongol') { ctx.ellipse(3, -35, 10, 2.6, 0, 0, TAU); ctx.moveTo(-3, -35); ctx.quadraticCurveTo(3, -46, 9, -35); }
  else if (r.hat === 'borik') { ctx.ellipse(3, -37, 8, 5, 0, Math.PI, TAU); ctx.rect(-5, -37, 16, 3); ctx.moveTo(3, -41); ctx.lineTo(3.5, -46); ctx.lineTo(4.5, -41); }
  else if (r.hat === 'turban') { ctx.ellipse(3, -37, 8, 5.5, 0, 0, TAU); }
  ctx.fill();
  // arms
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(4, -22); ctx.lineTo(16, -12); ctx.lineTo(24, -10); ctx.stroke();
  if (r.weapon === 'spear') { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, 8); ctx.lineTo(44, -72); ctx.stroke(); ctx.beginPath(); ctx.moveTo(44, -72); ctx.lineTo(41, -62); ctx.lineTo(50, -80); ctx.lineTo(46, -64); ctx.fill(); }
  if (r.weapon === 'bow') { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(18, -40); ctx.quadraticCurveTo(30, -18, 18, 4); ctx.stroke(); }
  ctx.restore();
  if (r.banner) banner(ctx, 2, -80, r.banner, ph, c);
}

// banner pole held by a rider (or planted). kind: wolf | tug | flag
export function banner(ctx, x, y, b, ph, c) {
  const h = b.h || 120;
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineCap = 'round';
  ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, -h); ctx.stroke();
  const t = ph * TAU * (b.speed || 1.2);
  if (b.kind === 'tug') {
    ctx.beginPath(); ctx.moveTo(-6, -h); ctx.lineTo(0, -h - 16); ctx.lineTo(6, -h); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -h + 2, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = b.hair || c; ctx.strokeStyle = b.hair || c;
    for (let i = 0; i < 14; i++) { const a = (i / 13 - 0.5) * 1.4; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(Math.sin(a) * 5, -h + 4); ctx.quadraticCurveTo(Math.sin(a) * 12 - 6 + Math.sin(t + i) * 3, -h + 24, Math.sin(a) * 9 - 12 + Math.sin(t * 1.3 + i) * 5, -h + 46); ctx.stroke(); }
  } else {
    const fw = b.w || 46, fh = b.fh || 26;
    ctx.fillStyle = b.cloth || c;
    ctx.beginPath(); ctx.moveTo(0, -h + 2);
    for (let i = 0; i <= 12; i++) { const u = i / 12; ctx.lineTo(-u * fw, -h + 2 + Math.sin(t - u * 5) * 5 * u + u * 4); }
    for (let i = 12; i >= 0; i--) { const u = i / 12; ctx.lineTo(-u * fw - (b.tails && i === 12 ? 8 : 0), -h + fh + Math.sin(t - u * 5 + 0.5) * 5 * u + u * 6); }
    ctx.closePath(); ctx.fill();
    if (b.kind === 'wolf') { // golden wolf-head finial
      ctx.fillStyle = b.gold || c; ctx.beginPath();
      ctx.moveTo(-3, -h); ctx.lineTo(-4, -h - 10); ctx.lineTo(-1, -h - 14); ctx.lineTo(1, -h - 19); ctx.lineTo(3, -h - 14); ctx.lineTo(11, -h - 10); ctx.lineTo(12, -h - 7); ctx.lineTo(4, -h - 5); ctx.lineTo(3, -h); ctx.closePath(); ctx.fill();
    } else { ctx.beginPath(); ctx.moveTo(-3, -h); ctx.lineTo(0, -h - 10); ctx.lineTo(3, -h); ctx.fill(); }
  }
  ctx.restore();
}

export function camel(ctx, x, y, s, ph, o = {}) {
  const dir = o.dir || 1, c = o.color || '#000';
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); ctx.fillStyle = c; ctx.strokeStyle = c;
  const bob = Math.sin(ph * TAU * 2) * 1.2; ctx.translate(0, bob);
  const leg = (hx, off, front, w) => { const th = TAU * (ph + off); const a1 = 0.26 * Math.sin(th) + (front ? 0.04 : -0.04); const a2 = (front ? -1 : 1) * 0.55 * Math.max(0, Math.sin(th + 1.2)); limb(ctx, hx, -58, a1, a2, 30, 32, 9, 4.5); };
  leg(-30, 0.5, false); leg(30, 0.5, true);
  ctx.beginPath();
  ctx.moveTo(-46, -66);
  ctx.bezierCurveTo(-44, -88, -36, -110, -22, -110);
  ctx.bezierCurveTo(-12, -110, -10, -92, -2, -92);
  ctx.bezierCurveTo(4, -92, 6, -114, 18, -114);
  ctx.bezierCurveTo(30, -114, 30, -90, 34, -82);
  ctx.bezierCurveTo(44, -70, 54, -72, 60, -84);
  ctx.bezierCurveTo(64, -96, 68, -106, 76, -106);
  ctx.bezierCurveTo(84, -106, 90, -102, 92, -98);
  ctx.lineTo(91, -94); ctx.bezierCurveTo(86, -94, 80, -95, 76, -92);
  ctx.bezierCurveTo(70, -80, 64, -62, 50, -58);
  ctx.bezierCurveTo(40, -54, 34, -50, 26, -50);
  ctx.bezierCurveTo(8, -46, -20, -46, -34, -52);
  ctx.bezierCurveTo(-42, -56, -47, -60, -46, -66);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(77, -105); ctx.lineTo(75, -110); ctx.stroke();
  // tail
  ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-46, -66); ctx.quadraticCurveTo(-52, -56, -50, -44 + Math.sin(ph * TAU) * 2); ctx.stroke();
  // packs
  if (o.load) { ctx.beginPath(); ctx.roundRect(-20, -98, 30, 34, 5); ctx.fill(); ctx.beginPath(); ctx.roundRect(-16, -104, 22, 10, 3); ctx.fill(); if (o.loadColor) { ctx.fillStyle = o.loadColor; ctx.fillRect(-19, -86, 28, 3); ctx.fillStyle = c; } }
  leg(-28, 0, false); leg(32, 0, true);
  if (o.rider) { ctx.save(); ctx.translate(-2, -30); rider(ctx, ph, 0.05, o.rider, c); ctx.restore(); }
  ctx.restore();
}

// walking / standing person in a long robe. o.walk (0..1), o.hat, o.staff, o.spear
export function person(ctx, x, y, s, ph, o = {}) {
  const dir = o.dir || 1, c = o.color || '#000';
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineCap = 'round';
  const w = o.walk ?? 0, th = ph * TAU;
  ctx.translate(0, -Math.abs(Math.sin(th)) * 1.5 * w);
  ctx.lineWidth = 5;
  for (const k of [0, Math.PI]) { const a = Math.sin(th + k) * 0.45 * w; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(Math.sin(a) * 30, -30 + Math.cos(a) * 30); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-9, -18); ctx.lineTo(9, -18); ctx.lineTo(7, -58); ctx.quadraticCurveTo(0, -64, -7, -58); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(1, -68, 6, 0, TAU); ctx.fill();
  if (o.hat === 'turban') { ctx.beginPath(); ctx.ellipse(1, -72, 8, 5.5, 0, 0, TAU); ctx.fill(); }
  if (o.hat === 'cap') { ctx.beginPath(); ctx.moveTo(-6, -70); ctx.quadraticCurveTo(1, -84, 8, -70); ctx.fill(); }
  if (o.hat === 'helmet') { ctx.beginPath(); ctx.moveTo(-6, -69); ctx.quadraticCurveTo(1, -80, 2, -86); ctx.quadraticCurveTo(3, -78, 8, -69); ctx.fill(); }
  ctx.lineWidth = 4; const sw = Math.sin(th) * 0.4 * w;
  ctx.beginPath(); ctx.moveTo(2, -56); ctx.lineTo(2 + Math.sin(sw) * 20, -56 + Math.cos(sw) * 20); ctx.stroke();
  if (o.staff) { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(14, -48); ctx.lineTo(18, 0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(14, -48); ctx.lineTo(12, -80); ctx.stroke(); }
  if (o.spear) { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(13, -110); ctx.stroke(); ctx.beginPath(); ctx.moveTo(11, -108); ctx.lineTo(13, -122); ctx.lineTo(15, -108); ctx.fill(); }
  if (o.bow) { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(14, -86); ctx.quadraticCurveTo(26, -60, 14, -36); ctx.stroke(); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(14, -86); ctx.lineTo(o.draw ? 0 : 14, -61); ctx.lineTo(14, -36); ctx.stroke(); }
  ctx.restore();
}

// yurt (kiiz uy). lit: 0..1 side light, felt colour, shade colour
export function yurt(ctx, x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const felt = o.felt || '#e8dcc4', shade = o.shade || '#8d7f6c';
  const g = ctx.createLinearGradient(-36, 0, 36, 0);
  const L = o.lightDir || -1;
  g.addColorStop(0, L < 0 ? felt : shade); g.addColorStop(1, L < 0 ? shade : felt);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(-36, -24); ctx.quadraticCurveTo(-35, -27, -31, -28); ctx.quadraticCurveTo(-16, -38, -7, -45); ctx.lineTo(7, -45); ctx.quadraticCurveTo(16, -38, 31, -28); ctx.quadraticCurveTo(35, -27, 36, -24); ctx.lineTo(36, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = o.band || 'rgba(60,30,20,0.55)'; ctx.fillRect(-36, -24, 72, 3); ctx.fillRect(-36, -12, 72, 2);
  ctx.fillStyle = o.door || '#5b2b1e'; ctx.fillRect(-7, -17, 14, 17);
  ctx.fillStyle = 'rgba(30,20,15,0.8)'; ctx.fillRect(-7, -46.5, 14, 2);
  ctx.restore();
}

export function wolfHead(ctx, x, y, s, c) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = c; ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(-4, -18); ctx.lineTo(2, -12); ctx.lineTo(8, -26); ctx.lineTo(12, -12); ctx.lineTo(34, -6); ctx.lineTo(38, 0); ctx.lineTo(24, 4); ctx.lineTo(12, 12); ctx.closePath(); ctx.fill(); ctx.restore();
}

export function bird(ctx, x, y, s, ph, c) {
  const f = Math.sin(ph * TAU) * 0.8;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-10, -f * 6); ctx.quadraticCurveTo(-4, -3 - f * 2, 0, 0); ctx.quadraticCurveTo(4, -3 - f * 2, 10, -f * 6); ctx.stroke(); ctx.restore();
}
export { clamp };
