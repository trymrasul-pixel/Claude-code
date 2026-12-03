// Typography: dates in the sky, era titles, museum-style annotations. All copy is Kazakh.
import { clamp, smooth, easeOut, lerp, rgba, hex } from './util.js';

export const SERIF = '"Cormorant Garamond"', SC = '"Cormorant SC"', SANS = 'Inter';

// big numerals with tracking-in, blur-in and a light sweep. o: {size, color, glow, align, weight, sweep}
export function bigText(ctx, str, x, y, t, t0, t1, o = {}) {
  const fi = o.fadeIn ?? 1.0, fo = o.fadeOut ?? 0.6;
  const a = Math.min(smooth(t0, t0 + fi, t), 1 - smooth(t1 - fo, t1, t)); if (a <= 0) return;
  const k = easeOut((t - t0) / (o.settle || 2.2));
  const size = o.size || 300, track = lerp(o.trackFrom ?? 0.35, o.track ?? 0.02, k) * size;
  ctx.save();
  ctx.font = `${o.weight || 300} ${size}px ${o.font || SERIF}`; ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = `${track}px`;
  const c = hex(o.color || '#fff3dc');
  if (o.glow) { ctx.shadowColor = rgba(hex(o.glow), 0.7 * a); ctx.shadowBlur = size * 0.18; }
  const blur = (1 - k) * (o.blurFrom ?? 14); if (blur > 0.3) ctx.filter = `blur(${blur}px)`;
  if (o.sweep !== false) {
    const m = ctx.measureText(str); const wdt = m.width; const left = o.align === 'left' ? x : o.align === 'right' ? x - wdt : x - wdt / 2;
    const sx = lerp(left - wdt * 0.6, left + wdt * 1.6, clamp((t - t0 - 0.2) / 2.4));
    const g = ctx.createLinearGradient(sx - wdt * 0.35, 0, sx + wdt * 0.35, 0);
    const hi = hex(o.hi || '#ffffff');
    g.addColorStop(0, rgba(c, a * (o.alpha || 1))); g.addColorStop(0.5, rgba(hi, a)); g.addColorStop(1, rgba(c, a * (o.alpha || 1)));
    ctx.fillStyle = g;
  } else ctx.fillStyle = rgba(c, a * (o.alpha || 1));
  ctx.fillText(str, x, y);
  ctx.restore();
}

// era title: small caps line + rule + subtitle. o: {align, color, size}
export function eraTitle(ctx, title, sub, x, y, t, t0, t1, o = {}) {
  const a = Math.min(smooth(t0, t0 + 0.9, t), 1 - smooth(t1 - 0.6, t1, t)); if (a <= 0) return;
  const k = easeOut((t - t0) / 1.8); const c = hex(o.color || '#f6ead2'); const align = o.align || 'left';
  const size = o.size || 54;
  ctx.save(); ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18;
  ctx.font = `500 ${size}px ${SC}`; ctx.letterSpacing = `${lerp(0.5, 0.18, k) * size}px`;
  ctx.fillStyle = rgba(c, a); ctx.fillText(title, x, y);
  const rw = (o.rule || 220) * k; const dir = align === 'right' ? -1 : 1; const rx = align === 'center' ? x - rw / 2 : x;
  ctx.shadowBlur = 0; ctx.fillStyle = rgba(hex(o.accent || '#d9b46a'), a * 0.9); ctx.fillRect(align === 'center' ? rx : (dir > 0 ? x : x - rw), y + size * 0.36, rw, 1.6);
  if (sub) { ctx.font = `400 ${size * 0.44}px ${SANS}`; ctx.letterSpacing = `${size * 0.44 * 0.22}px`; ctx.fillStyle = rgba(c, a * 0.85 * smooth(t0 + 0.4, t0 + 1.2, t)); ctx.fillText(sub, x, y + size * 0.36 + size * 0.62); }
  ctx.restore();
}

// annotation: dot on the subject, hairline to a label (documentary/museum style)
export function annot(ctx, label, px, py, lx, ly, t, t0, t1, o = {}) {
  const a = Math.min(smooth(t0, t0 + 0.5, t), 1 - smooth(t1 - 0.5, t1, t)); if (a <= 0) return;
  const k = easeOut((t - t0) / 0.9); const c = hex(o.color || '#fbf1dc');
  ctx.save(); ctx.strokeStyle = rgba(c, a * 0.85); ctx.fillStyle = rgba(c, a); ctx.lineWidth = 1.3;
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(px, py, 4 + 10 * ((t - t0) % 1.6) / 1.6, 0, Math.PI * 2); ctx.globalAlpha = (1 - ((t - t0) % 1.6) / 1.6) * a; ctx.stroke(); ctx.globalAlpha = 1;
  const ex = lerp(px, lx, k), ey = lerp(py, ly, k);
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ex, ey); ctx.stroke();
  const right = lx >= px; const tl = (o.tick || 60) * smooth(0.5, 1, k);
  ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + (right ? tl : -tl), ey); ctx.stroke();
  ctx.font = `500 ${o.size || 26}px ${SANS}`; ctx.letterSpacing = `${(o.size || 26) * 0.16}px`; ctx.textAlign = right ? 'left' : 'right'; ctx.textBaseline = 'bottom';
  ctx.globalAlpha = smooth(0.55, 1, k);
  ctx.fillText(label, ex + (right ? 4 : -4), ey - 8);
  if (o.sub) { ctx.font = `400 ${(o.size || 26) * 0.72}px ${SANS}`; ctx.textBaseline = 'top'; ctx.fillStyle = rgba(c, a * 0.75); ctx.fillText(o.sub, ex + (right ? 4 : -4), ey + 8); }
  ctx.restore();
}

// plain line of text with fade (subtitle-like serif statement)
export function line(ctx, str, x, y, t, t0, t1, o = {}) {
  const a = Math.min(smooth(t0, t0 + (o.fi || 0.7), t), 1 - smooth(t1 - (o.fo || 0.5), t1, t)); if (a <= 0) return;
  const k = easeOut((t - t0) / 1.4);
  ctx.save(); ctx.font = `${o.weight || 400} ${o.size || 40}px ${o.font || SERIF}`; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = `${(o.track || 0.02) * (o.size || 40)}px`;
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = o.shadow ?? 14;
  ctx.fillStyle = rgba(hex(o.color || '#f7eedc'), a); ctx.translate(0, (1 - k) * (o.rise ?? 14));
  if (o.blur && k < 1) ctx.filter = `blur(${(1 - k) * o.blur}px)`;
  ctx.fillText(str, x, y); ctx.restore();
}
