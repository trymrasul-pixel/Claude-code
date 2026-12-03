// Classroom (present day) and the ancient book (the time portal).
import { W, H, clamp, lerp, smooth, easeInOut, easeOut, easeIn, rng, fbm2, hex, rgba, canvas, vgrad, radial, blurred } from './util.js';
import { drawMotes, makeMotes } from './env.js';
import { SERIF, SC, SANS, line } from './text.js';
import { proj, BW, BH } from './map.js';

// ---------------------------------------------------------------- classroom
export function classroom(G) {
  const BWc = 2300, BHc = 1300;
  const c = canvas(BWc, BHc), x = c.getContext('2d');
  // wall
  x.fillStyle = vgrad(x, 0, BHc, [[0, '#b9bcae'], [0.5, '#d3cfbd'], [0.62, '#cfc8b2'], [0.63, '#7e7a68'], [1, '#5e5546']]); x.fillRect(0, 0, BWc, BHc);
  // window with daylight + trees
  const wx = 40, wy = 110, ww = 620, wh = 700;
  x.fillStyle = vgrad(x, wy, wy + wh, [[0, '#f6fbff'], [0.55, '#eef6f1'], [1, '#d8e8d0']]); x.fillRect(wx, wy, ww, wh);
  const r = rng(4); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${90 + r() * 50},${130 + r() * 50},${80 + r() * 30},${0.35 + r() * 0.4})`; x.beginPath(); x.arc(wx + r() * ww, wy + wh * (0.45 + r() * 0.6), 40 + r() * 90, 0, 7); x.fill(); }
  x.fillStyle = '#ffffff'; x.globalAlpha = 0.5; x.fillRect(wx, wy, ww, wh * 0.4); x.globalAlpha = 1;
  x.fillStyle = '#ece8dc'; for (const fx of [0, ww / 2 - 9, ww - 18]) x.fillRect(wx + fx, wy, 18, wh); for (const fy of [0, wh * 0.38, wh - 18]) x.fillRect(wx, wy + fy, ww, 18);
  x.fillStyle = 'rgba(240,236,226,0.55)'; x.fillRect(wx + ww - 120, wy - 20, 150, wh + 40); // tulle curtain
  x.fillStyle = '#ddd6c4'; x.fillRect(wx - 20, wy + wh, ww + 40, 26); // sill
  x.fillStyle = '#3f6b3a'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(wx + 470 + Math.cos(i) * 40, wy + wh - 60 + Math.sin(i * 2) * 30, 26, 60, i * 0.7, 0, 7); x.fill(); } x.fillStyle = '#9a5b3a'; x.fillRect(wx + 440, wy + wh - 30, 70, 32);
  // chalkboard
  const bx = 800, by = 230, bw = 1000, bh = 430;
  x.fillStyle = '#6a4d31'; x.fillRect(bx - 22, by - 22, bw + 44, bh + 44);
  x.fillStyle = vgrad(x, by, by + bh, [[0, '#2f4b3f'], [1, '#253a31']]); x.fillRect(bx, by, bw, bh);
  x.fillStyle = 'rgba(255,255,255,0.06)'; for (let i = 0; i < 30; i++) x.fillRect(bx + r() * bw, by + r() * bh, 120 + r() * 200, 30 + r() * 50);
  x.fillStyle = 'rgba(245,245,235,0.82)'; x.font = `italic 600 70px ${SERIF}`; x.fillText('Қазақстан тарихы', bx + 70, by + 130);
  x.font = `italic 500 44px ${SERIF}`; x.fillText('6-сынып · Ортағасырлық кезең', bx + 70, by + 210);
  x.strokeStyle = 'rgba(245,245,235,0.6)'; x.lineWidth = 4; x.beginPath(); x.moveTo(bx + 70, by + 240); x.lineTo(bx + 620, by + 240); x.stroke();
  x.fillStyle = '#5a4430'; x.fillRect(bx - 30, by + bh + 22, bw + 60, 14);
  // wall map of Kazakhstan
  const mx = 1900, my = 220, mw = 360, mh = 250;
  x.fillStyle = '#5b4330'; x.fillRect(mx - 10, my - 10, mw + 20, mh + 20); x.fillStyle = '#7fa8c7'; x.fillRect(mx, my, mw, mh);
  if (G.geo) { x.save(); x.beginPath(); const [ax, ay] = proj(46, 56), [bx2, by2] = proj(88, 40); const sx = mw / (bx2 - ax), sy = mh / (by2 - ay); for (const rr of G.geo.kz) rr.forEach(([lo, la], i) => { const [px, py] = proj(lo, la); const qx = mx + (px - ax) * sx, qy = my + (py - ay) * sy; i ? x.lineTo(qx, qy) : x.moveTo(qx, qy); }); x.fillStyle = '#e8c86a'; x.fill(); x.strokeStyle = '#8a5a2a'; x.lineWidth = 2; x.stroke(); x.restore(); }
  // desks & chairs
  for (let row = 0; row < 3; row++) for (let k = 0; k < 4; k++) {
    const dy = 860 + row * 150, dx = 120 + k * 560 + row * 30, s = 1 + row * 0.35;
    x.fillStyle = '#3b3329'; x.fillRect(dx + 30 * s, dy + 30 * s, 12 * s, 150); x.fillRect(dx + 380 * s, dy + 30 * s, 12 * s, 150);
    x.fillStyle = '#c4a47a'; x.beginPath(); x.moveTo(dx, dy); x.lineTo(dx + 420 * s, dy); x.lineTo(dx + 440 * s, dy + 34 * s); x.lineTo(dx - 20 * s, dy + 34 * s); x.closePath(); x.fill();
    x.fillStyle = '#8c6c4a'; x.fillRect(dx - 20 * s, dy + 34 * s, 460 * s, 10 * s);
    x.fillStyle = '#2b2a2e'; x.fillRect(dx + 120 * s, dy - 120 * s, 150 * s, 110 * s);
  }
  // sun patch on wall & floor
  x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,236,200,0.18)';
  x.beginPath(); x.moveTo(700, 300); x.lineTo(1150, 320); x.lineTo(1250, 900); x.lineTo(820, 880); x.closePath(); x.fill(); x.restore();
  const bg = blurred(c, 11), bgSoft = blurred(c, 22);
  const beam = canvas(W, H); { const bx2 = beam.getContext('2d'); bx2.filter = 'blur(40px)'; const g = bx2.createLinearGradient(200, 150, 1100, 900); g.addColorStop(0, 'rgba(255,244,220,0.20)'); g.addColorStop(1, 'rgba(255,244,220,0)'); bx2.fillStyle = g; bx2.beginPath(); bx2.moveTo(60, 80); bx2.lineTo(560, 60); bx2.lineTo(1400, 1080); bx2.lineTo(420, 1080); bx2.closePath(); bx2.fill(); }
  const motes = makeMotes(90, 11);
  return {
    // shot variants: 'a' (open), 'b' (tight, book glow), 'end'
    draw(ctx, t, lt, v) {
      let z, cx, cy, img = bg;
      if (v === 'a') { z = lerp(1.0, 1.07, easeInOut(lt / 4.1)); cx = 180 + lt * 8; cy = 120; }
      else if (v === 'b') { z = 1.22 + lt * 0.03; cx = 260; cy = 150; img = bgSoft; }
      else { z = lerp(1.08, 1.0, easeOut(lt / 3)); cx = 200; cy = 120; }
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2 - cx, -H / 2 - cy); ctx.drawImage(img, 0, 0); ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(beam, 0, 0); ctx.restore();
      drawMotes(ctx, motes, t, { color: v === 'b' ? '#ffd58a' : '#fff1d6', size: 3, alpha: 0.5, vx: 0.003, vy: -0.004, light: { x: 600, y: 520, r: 700 } });
      // teacher
      const glow = v === 'b' ? smooth(0, 0.8, lt) : 0;
      const tx = v === 'b' ? 1180 : v === 'end' ? 1300 : 1330, th = v === 'b' ? 1180 : 1000;
      G.teacher.draw(ctx, 'class', tx, H + (v === 'b' ? 150 : 30), th, t, {
        light: glow > 0 ? (tc, w, h) => { const gg = tc.createLinearGradient(0, h, 0, h * 0.25); gg.addColorStop(0, `rgba(255,180,80,${0.55 * glow})`); gg.addColorStop(1, 'rgba(255,170,70,0)'); tc.globalCompositeOperation = 'source-atop'; tc.fillStyle = gg; tc.fillRect(0, 0, w, h); } : null,
      });
      if (v === 'b') { // warm bounce from the opened book (off-screen below)
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = radial(ctx, 1000, 1250, 900, [[0, `rgba(255,170,60,${0.35 * glow})`], [1, 'rgba(255,170,60,0)']]); ctx.fillRect(0, 0, W, H); ctx.restore();
      }
      if (v === 'end') {
        ctx.save(); ctx.fillStyle = vgrad(ctx, 0, H, [[0, 'rgba(10,8,6,0)'], [0.55, 'rgba(10,8,6,0.0)'], [1, 'rgba(10,8,6,0.55)']]); ctx.fillRect(0, 0, W, H); ctx.restore();
        ctx.save(); ctx.fillStyle = radial(ctx, 480, 560, 700, [[0, 'rgba(12,10,8,0.5)'], [1, 'rgba(12,10,8,0)']]); ctx.fillRect(0, 0, W, H); ctx.restore();
        line(ctx, 'Өткенді білу —', 150, 520, t, 94.55, 99, { size: 92, weight: 400, blur: 10, track: 0.01 });
        line(ctx, 'болашақты түсіну', 150, 630, t, 95.25, 99, { size: 92, weight: 400, font: SERIF, blur: 10, track: 0.01, color: '#f1cf86' });
        ctx.save(); ctx.globalAlpha = smooth(95.7, 96.4, t); ctx.fillStyle = '#d9b46a'; ctx.fillRect(154, 672, 260 * easeOut((t - 95.7) / 1), 2); ctx.restore();
      }
    },
  };
}

// ---------------------------------------------------------------- the book
function ramHorn(x, cx, cy, s, flip) { // қошқар мүйіз: symmetric spiral pair
  x.save(); x.translate(cx, cy); x.scale(s * (flip ? -1 : 1), s);
  for (const m of [1, -1]) { x.save(); x.scale(m, 1); x.beginPath(); x.moveTo(0, 18); x.bezierCurveTo(0, -10, 18, -26, 34, -18); x.bezierCurveTo(48, -10, 44, 8, 32, 8); x.bezierCurveTo(22, 8, 22, -4, 30, -6); x.stroke(); x.restore(); }
  x.beginPath(); x.moveTo(0, 18); x.lineTo(0, 40); x.stroke(); x.restore();
}

function bakeCover(w, h) {
  const c = canvas(w, h), x = c.getContext('2d');
  const id = x.createImageData(w, h), d = id.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = fbm2(i / 60, j / 60, 5), m = fbm2(i / 7, j / 7, 2); const k = 0.75 + n * 0.5 + m * 0.12; const p = (j * w + i) * 4; d[p] = 92 * k; d[p + 1] = 34 * k; d[p + 2] = 24 * k; d[p + 3] = 255; }
  x.putImageData(id, 0, 0);
  x.fillStyle = radial(x, w / 2, h / 2, w * 0.9, [[0.4, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.55)']]); x.fillRect(0, 0, w, h);
  const gold = x.createLinearGradient(0, 0, w, h); gold.addColorStop(0, '#f6dc94'); gold.addColorStop(0.35, '#b8862e'); gold.addColorStop(0.55, '#f3d48a'); gold.addColorStop(1, '#8e6420');
  const emb = (fn) => { x.save(); x.translate(2, 3); x.strokeStyle = 'rgba(20,6,4,0.7)'; x.fillStyle = 'rgba(20,6,4,0.7)'; fn(); x.restore(); x.save(); x.strokeStyle = gold; x.fillStyle = gold; fn(); x.restore(); };
  emb(() => { x.lineWidth = 3; x.strokeRect(46, 46, w - 92, h - 92); x.lineWidth = 1.5; x.strokeRect(60, 60, w - 120, h - 120); });
  emb(() => { x.lineWidth = 3; ramHorn(x, 110, 110, 1.1); ramHorn(x, w - 110, 110, 1.1); x.save(); x.translate(0, h); x.scale(1, -1); ramHorn(x, 110, 110, 1.1); ramHorn(x, w - 110, 110, 1.1); x.restore(); });
  emb(() => { x.lineWidth = 2.5; x.save(); x.translate(w / 2, h * 0.73); x.beginPath(); x.moveTo(0, -70); x.lineTo(70, 0); x.lineTo(0, 70); x.lineTo(-70, 0); x.closePath(); x.stroke(); x.restore(); ramHorn(x, w / 2, h * 0.73 - 18, 0.9); x.save(); x.translate(w / 2, h * 0.73 + 22); x.scale(1, -1); ramHorn(x, 0, 0, 0.9); x.restore(); });
  emb(() => { x.textAlign = 'center'; x.font = `600 112px ${SC}`; x.letterSpacing = '14px'; x.fillText('УАҚЫТ', w / 2, h * 0.27); x.fillText('САЯХАТЫ', w / 2, h * 0.27 + 122); });
  emb(() => { x.textAlign = 'center'; x.font = `italic 500 38px ${SERIF}`; x.letterSpacing = '1px'; x.fillText('Қазақстанның ортағасырлық', w / 2, h * 0.27 + 210); x.fillText('тарихы', w / 2, h * 0.27 + 256); x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2 - 120, h * 0.27 + 160); x.lineTo(w / 2 + 120, h * 0.27 + 160); x.stroke(); });
  return c;
}

function bakePage(w, h, geo, side) {
  const c = canvas(w, h), x = c.getContext('2d'); const id = x.createImageData(w, h), d = id.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = fbm2(i / 90 + side * 9, j / 90, 5); const e = Math.min(i, w - i, j, h - j); const burn = clamp(1 - e / 60); const k = 0.92 + n * 0.16 - burn * 0.25; const p = (j * w + i) * 4; d[p] = 238 * k; d[p + 1] = 222 * k; d[p + 2] = 182 * k * (1 - burn * 0.15); d[p + 3] = 255; }
  x.putImageData(id, 0, 0);
  x.fillStyle = 'rgba(60,35,15,0.85)';
  if (side === 0 && geo) { // the steppe map, printed onto the right-hand page
    const mb = geo.mapBase; const [ax, ay] = proj(28, 60), [bx, by] = proj(122, 30);
    const ox = 50, oy = 230, mw = w - 100, mh = mw * (by - ay) / (bx - ax);
    x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = 0.92; x.drawImage(mb, ax, ay, bx - ax, by - ay, ox, oy, mw, mh); x.restore();
    x.strokeStyle = 'rgba(60,35,15,0.7)'; x.lineWidth = 2; x.strokeRect(ox, oy, mw, mh); x.lineWidth = 1; x.strokeRect(ox - 8, oy - 8, mw + 16, mh + 16);
    x.fillStyle = 'rgba(60,35,15,0.85)'; x.textAlign = 'center'; x.font = `italic 600 58px ${SERIF}`; x.fillText('Ұлы Дала', w / 2, 160);
    x.font = `italic 400 30px ${SERIF}`; const L = ['Түрік қағанаты · Қарахан мемлекеті', 'Ұлы Жібек жолы · Отырар · Тараз', 'Әмір Темір · Қазақ хандығы'];
    L.forEach((s2, i) => x.fillText(s2, w / 2, oy + mh + 80 + i * 46));
    c.mapRect = { ox, oy, mw, mh, ax, ay, bx, by };
  } else {
    x.font = `italic 400 30px ${SERIF}`; x.textAlign = 'left'; const r = rng(side * 13 + 5);
    const words = 'Өткенді білу болашақты түсіну уақыт дала керуен қала тарих ел жер хан ғылым мәдениет жол сәулет кітап'.split(' ');
    for (let k = 0; k < 22; k++) { let s2 = ''; while (s2.length < 34) s2 += words[(r() * words.length) | 0] + ' '; x.fillText(s2, 60, 110 + k * 38); }
  }
  return c;
}

function bakeDesk(w, h) {
  const c = canvas(w, h), x = c.getContext('2d'); const q = 2, cw = w / q, ch = h / q; const s = canvas(cw, ch), sx = s.getContext('2d'); const id = sx.createImageData(cw, ch), d = id.data;
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const n = fbm2(i / 300, j / 18, 4); const g = Math.sin((j + n * 60) * 0.12) * 0.5 + 0.5; const k = 0.55 + n * 0.3 + g * 0.12; const p = (j * cw + i) * 4; d[p] = 92 * k; d[p + 1] = 58 * k; d[p + 2] = 34 * k; d[p + 3] = 255; }
  sx.putImageData(id, 0, 0); x.drawImage(s, 0, 0, w, h); return c;
}

export function book(G) {
  const CW = 760, CH = 1000;
  const desk = bakeDesk(2600, 1600), cover = bakeCover(CW, CH), page = bakePage(CW - 16, CH - 20, { ...G.geo, mapBase: G.mapBase }, 0), pageL = bakePage(CW - 16, CH - 20, null, 1), pageX = bakePage(CW - 16, CH - 20, null, 2);
  const inner = canvas(CW, CH); { const x = inner.getContext('2d'); x.drawImage(cover, 0, 0); x.drawImage(pageX, 26, 26, CW - 52, CH - 52); x.fillStyle = 'rgba(70,35,20,0.10)'; x.fillRect(26, 26, CW - 52, CH - 52); x.strokeStyle = 'rgba(110,60,30,0.35)'; x.lineWidth = 3; for (let k = 0; k < 4; k++) for (let j = 0; j < 5; j++) ramHorn(x, 120 + k * 170, 140 + j * 190, 1.2); }
  const motes = makeMotes(160, 21);
  // draw a hinged sheet (spine at sx), angle a in [0, PI]; front/back canvases
  function sheet(ctx, sx, cy, front, back, a, lift = 0.42) {
    const ca = Math.cos(a), sa = Math.sin(a); const img = ca >= 0 ? front : back; const N = 48; const w = front.width, h = front.height;
    for (let k = 0; k < N; k++) {
      const u0 = k / N, u1 = (k + 1) / N; const x0 = sx + u0 * w * ca, x1 = sx + u1 * w * ca; const m = 1 + lift * sa * (u0 + u1) / 2;
      const srcX = ca >= 0 ? u0 * w : (1 - u1) * w; const dx = Math.min(x0, x1), dw = Math.abs(x1 - x0) + 0.8;
      ctx.drawImage(img, srcX, 0, w / N, h, dx, cy - h * m / 2, dw, h * m);
    }
    const shade = (1 - Math.abs(ca)) * 0.55; if (shade > 0.01) { ctx.fillStyle = `rgba(0,0,0,${shade})`; const xe = sx + w * ca; ctx.beginPath(); ctx.moveTo(sx, cy - h / 2); ctx.lineTo(xe, cy - h * (1 + lift * sa) / 2); ctx.lineTo(xe, cy + h * (1 + lift * sa) / 2); ctx.lineTo(sx, cy + h / 2); ctx.closePath(); ctx.fill(); }
  }
  return {
    // v: 'a' (closed->opening), 'b' (flutter, burst, dive), 'r' (return: pages flip back, cover closes)
    draw(ctx, t, lt, v) {
      let open, rot, z, cx = 0, cy = 0, flut = 0, burst = 0;
      if (v === 'a') { open = easeInOut((t - 6.7) / 1.25) * Math.PI; rot = lerp(-0.07, -0.02, lt / 3.9); z = lerp(0.86, 0.98, easeInOut(lt / 3.9)); cx = lerp(380, 170, easeInOut((t - 6.6) / 1.5)); }
      else if (v === 'b') { open = Math.PI; rot = -0.02 + lt * 0.01; flut = clamp((t - 9.45) / 0.95); burst = smooth(9.9, 11.0, t); z = 1.0 * Math.pow(6.5, easeIn((t - 10.25) / 1.2)); cx = lerp(170, 500, smooth(10.1, 11.2, t)); cy = lerp(0, -117, smooth(10.1, 11.2, t)); }
      else { open = Math.PI * (1 - easeInOut((t - 92.55) / 0.95)); rot = 0.03 - lt * 0.01; flut = 1 - clamp((t - 91.6) / 0.9); burst = 1 - smooth(91.3, 92.4, t); z = lerp(3.2, 0.95, easeOut((t - 91.25) / 1.8)); cx = lerp(500, 380, smooth(91.25, 93.4, t)); cy = lerp(-117, 0, smooth(91.25, 93.4, t)); }
      ctx.save(); ctx.fillStyle = '#1b120b'; ctx.fillRect(0, 0, W, H);
      ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.rotate(rot); ctx.translate(-cx, -cy);
      ctx.drawImage(desk, -1300, -800);
      // warm desk lamp pool
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = radial(ctx, 200, -260, 1300, [[0, 'rgba(255,190,110,0.22)'], [1, 'rgba(255,190,110,0)']]); ctx.fillRect(-1300, -800, 2600, 1600); ctx.restore();
      const spine = 0; // book spine at x=0, centred vertically
      // shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.filter = 'blur(26px)'; ctx.fillRect(-CW * (open > 0.05 ? 1.0 : 0) - 10 + 24, -CH / 2 + 30, CW * (open > 0.05 ? 2 : 1) + 30, CH + 20); ctx.filter = 'none';
      // page block (right) with edge stripes
      ctx.fillStyle = '#d9c9a2'; ctx.fillRect(spine + 4, -CH / 2 + 8, CW - 6, CH - 8);
      ctx.fillStyle = 'rgba(120,95,60,0.5)'; for (let k = 0; k < 14; k++) ctx.fillRect(spine + CW - 6 + k * 0.0, -CH / 2 + 10 + k * 1.0, 6, CH - 14);
      ctx.drawImage(page, spine + 8, -CH / 2 + 10);
      // left side once opened: cover inside + left page
      if (open > Math.PI / 2) { ctx.drawImage(pageL, spine - CW + 8, -CH / 2 + 10); }
      // fluttering pages
      if (flut > 0 && flut < 1) for (let k = 0; k < 5; k++) { const a = clamp(flut * 1.9 - k * 0.2) * Math.PI; if (a > 0 && a < Math.PI) sheet(ctx, spine + 6, 0, pageX, pageL, a, 0.3); }
      // glow from the page
      if (burst > 0 || v !== 'a') {
        const gI = v === 'a' ? smooth(7.4, 8.0, t) * 0.4 : 0.4 + burst * 0.7;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = radial(ctx, spine + CW * 0.45, -20, 900 + burst * 900, [[0, `rgba(255,214,140,${0.32 * gI})`], [0.3, `rgba(255,180,90,${0.16 * gI})`], [1, 'rgba(255,150,60,0)']]); ctx.fillRect(-1300, -800, 2600, 1600); ctx.restore();
      }
      // cover
      if (open < Math.PI - 0.001) sheet(ctx, spine, 0, cover, inner, open, 0.45); else ctx.drawImage(inner, spine - CW, -CH / 2);
      // spine shadow line
      ctx.fillStyle = vgrad(ctx, 0, 1, [[0, 'rgba(0,0,0,0.5)'], [1, 'rgba(0,0,0,0.5)']]); if (open > 0.2) { const g = ctx.createLinearGradient(-40, 0, 40, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(30,15,5,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-40, -CH / 2, 80, CH); }
      ctx.restore();
      if (v !== 'a' || t > 7.2) drawMotes(ctx, motes, t, { color: '#ffd27a', size: 2.6 + burst * 3, alpha: 0.35 + burst * 0.6, vx: 0.002, vy: -0.03 - burst * 0.05, light: { x: W * 0.58, y: H * 0.5, r: 520 + burst * 600 } });
    },
  };
}
