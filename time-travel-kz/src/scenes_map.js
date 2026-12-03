// Animated parchment maps: Great Steppe (VI c.), Silk Road, Mongol conquest 1219, Timur's campaigns.
import { W, H, clamp, lerp, smooth, easeInOut, easeOut, rgba, radial, vgrad } from './util.js';
import { mapView, curve, pointAt, drawRoute, city, mapLabel, territory, drawTerritory, PLACES as P, proj } from './map.js';
import { bigText, line, SERIF, SC, SANS } from './text.js';
import { drawMotes, makeMotes } from './env.js';

const camLerp = (a, b, k) => ({ lon: lerp(a.lon, b.lon, k), lat: lerp(a.lat, b.lat, k), z: a.z * Math.pow(b.z / a.z, k), rot: lerp(a.rot || 0, b.rot || 0, k) });
function frame(ctx, t) { // candle-lit desk feel around the parchment
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = radial(ctx, W * 0.45, H * 0.45, W * 0.75, [[0.45, 'rgba(255,255,255,1)'], [1, 'rgba(120,80,50,1)']]); ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const f = 0.9 + 0.1 * Math.sin(t * 7) * Math.sin(t * 3.1); ctx.fillStyle = radial(ctx, W * 0.15, H * 0.2, 900, [[0, `rgba(255,190,110,${0.12 * f})`], [1, 'rgba(255,190,110,0)']]); ctx.fillRect(0, 0, W, H); ctx.restore();
}
function kzOutline(ctx, base, z, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(140,40,30,0.85)'; ctx.lineWidth = 3.2 / z; ctx.setLineDash([14 / z, 9 / z]); ctx.stroke(base.kz); ctx.setLineDash([]); ctx.fillStyle = 'rgba(160,60,40,0.06)'; ctx.fill(base.kz); ctx.restore(); }

export function mapTurk(G) {
  const base = G.mapBase; const motes = makeMotes(50, 3);
  const terr = territory([[124, 45], [121, 49], [114, 51], [104, 52.5], [92, 52.8], [80, 53.5], [66, 53], [54, 51.5], [44, 49], [36, 47], [35, 45.3], [42, 43.8], [52, 42.4], [60, 40.5], [68, 39.8], [76, 39.5], [86, 40.6], [98, 41.2], [108, 41.4], [118, 42.4]]);
  return { draw(ctx, t) {
    const k = easeInOut((t - 19.3) / 4.3); const cam = camLerp({ lon: 88, lat: 47.6, z: 1.15, rot: -0.03 }, { lon: 79, lat: 46.5, z: 0.62, rot: 0.0 }, k);
    const done = mapView(ctx, base, cam);
    drawTerritory(ctx, terr, '#b06a3c', 0.32, P.altai, lerp(0, 3600, easeOut((t - 19.45) / 3.2)));
    mapLabel(ctx, 'ҰЛЫ ДАЛА', 70, 51.2, cam.z, t, 19.9, 24, { size: 120, track: 0.42, color: '#4a2410' });
    mapLabel(ctx, 'Түрік қағанаты · VI ғасыр', 82, 45.6, cam.z, t, 20.7, 24, { size: 50, font: SERIF, weight: 600, track: 0.08, color: '#6b2a12' });
    city(ctx, 'Алтай', ...P.altai, cam.z, t, 19.5, { size: 34, color: '#4a2412' });
    done(); frame(ctx, t);
  } };
}

export function mapSilk(G) {
  const base = G.mapBase;
  const route = curve([P.xian, P.dunhuang, P.turfan, P.almaliq, P.suyab, P.taraz, P.sayram, P.otrar, P.bukhara, P.merv, P.baghdad, P.constantinople]);
  const caravans = Array.from({ length: 9 }, (_, i) => i / 9);
  return { draw(ctx, t) {
    let cam = camLerp({ lon: 72, lat: 40.5, z: 0.6 }, { lon: 69.6, lat: 43.0, z: 1.7 }, easeInOut((t - 44.4) / 1.4));
    cam = camLerp(cam, { lon: 70.2, lat: 43.0, z: 1.25 }, easeInOut((t - 47.2) / 2.2));
    const done = mapView(ctx, base, cam);
    const p = easeInOut((t - 41.65) / 3.0);
    drawRoute(ctx, route, p, cam.z, { color: '#a3341f', glow: '#ffb05a', width: 6, dash: [26, 12], spark: true });
    if (p >= 1) for (const c of caravans) { const u = (c + (t - 44.6) * 0.03) % 1; const [x, y] = pointAt(route, 1 - u); ctx.save(); ctx.translate(x, y); ctx.scale(1 / cam.z, 1 / cam.z); ctx.fillStyle = '#3a1a0c'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fill(); ctx.restore(); }
    city(ctx, 'ШЫҒЫС', ...P.xian, cam.z, t, 42.45, { size: 54, dy: 60, align: 'center', color: '#5a2210' });
    city(ctx, 'БАТЫС', ...P.constantinople, cam.z, t, 43.15, { size: 54, dy: 60, align: 'center', color: '#5a2210' });
    city(ctx, 'Тараз', ...P.taraz, cam.z, t, 45.15, { size: 46, color: '#3a1608' });
    city(ctx, 'Отырар', ...P.otrar, cam.z, t, 45.8, { size: 46, align: 'right', color: '#3a1608' });
    mapLabel(ctx, 'Ұлы Жібек жолы', 79, 38.6, cam.z, t, 42.0, 50, { size: 58, font: SERIF, weight: 600, track: 0.1, color: '#6b2a12', rot: -0.04 });
    done(); frame(ctx, t);
  } };
}

export function mapMongol(G) {
  const base = G.mapBase;
  const a1 = curve([P.karakorum, [96, 47.4], [88, 48.2], [82.5, 48.2], [76, 46.2], [71, 44.2], P.otrar]);
  const a2 = curve([[96, 45.2], [87, 44.6], P.almaliq, [77, 43.5], P.taraz]);
  return { draw(ctx, t) {
    const cam = camLerp({ lon: 86, lat: 46.4, z: 0.72, rot: 0.02 }, { lon: 78, lat: 46.0, z: 0.86, rot: 0 }, easeInOut((t - 56.75) / 5.4));
    const done = mapView(ctx, base, cam);
    kzOutline(ctx, base, cam.z, smooth(57.1, 57.9, t));
    mapLabel(ctx, 'Қазақстан аумағы', 68, 49.2, cam.z, t, 57.4, 63, { size: 48, font: SERIF, weight: 600, track: 0.08, color: '#8a2a1c' });
    drawRoute(ctx, a1, easeInOut((t - 57.5) / 2.6), cam.z, { color: '#8e1c12', glow: '#ff6a3a', width: 16, arrow: true, head: 46 });
    drawRoute(ctx, a2, easeInOut((t - 58.0) / 2.4), cam.z, { color: '#8e1c12', glow: '#ff6a3a', width: 12, arrow: true, head: 38 });
    city(ctx, 'Қарақорым', ...P.karakorum, cam.z, t, 57.2, { size: 38, color: '#3a1608' });
    city(ctx, 'Отырар', ...P.otrar, cam.z, t, 60.0, { size: 46, align: 'right', color: '#8e1c12' });
    done(); frame(ctx, t);
    bigText(ctx, '1219', 1640, 330, t, 57.1, 62.5, { size: 220, color: '#5a1a0e', glow: null, alpha: 0.9, hi: '#b0482a' });
  } };
}

export function mapTimur(G) {
  const base = G.mapBase;
  const c1 = curve([P.samarkand, [69.2, 41.3], [72.8, 42.6], [76.5, 43.4], [79.5, 43.9]]);
  const c2 = curve([P.samarkand, [69.2, 41.3], [67.6, 45.2], [67.0, 48.6], [63.5, 52.3], [56, 53.6], [50.5, 53.5]]);
  return { draw(ctx, t) {
    const cam = camLerp({ lon: 66, lat: 45.5, z: 0.78 }, { lon: 65, lat: 46.6, z: 0.9 }, easeInOut((t - 74.55) / 4.8));
    const done = mapView(ctx, base, cam);
    kzOutline(ctx, base, cam.z, 0.55 * smooth(74.6, 75.3, t));
    drawRoute(ctx, c1, easeInOut((t - 75.2) / 2.0), cam.z, { color: '#1f4f7a', glow: '#7ec8ff', width: 12, arrow: true, head: 38 });
    drawRoute(ctx, c2, easeInOut((t - 75.6) / 2.6), cam.z, { color: '#1f4f7a', glow: '#7ec8ff', width: 12, arrow: true, head: 38 });
    city(ctx, 'Самарқанд', ...P.samarkand, cam.z, t, 74.9, { size: 42, color: '#1f2f4a' });
    city(ctx, 'Жетісу', 79.5, 44.3, cam.z, t, 76.9, { size: 40, color: '#1f2f4a', pulse: 0 });
    mapLabel(ctx, 'Әмір Темір жорықтары', 62.5, 47.6, cam.z, t, 75.9, 80, { size: 54, font: SERIF, weight: 600, track: 0.08, color: '#1f3555', rot: -0.03 });
    done(); frame(ctx, t);
  } };
}
