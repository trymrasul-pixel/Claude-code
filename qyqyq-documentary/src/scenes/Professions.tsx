import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { Grain } from '../components/Overlays';
import { Eyebrow, Label } from '../components/Type';
import { C, ease, lerp, prog } from '../theme';
import { SceneProps } from './PhotoScenes';

/**
 * 07 — Dignity of work. Editorial triptych on midnight navy: three portraits rise out of
 * masks; the engineer panel (a crop of the factory plate) then expands to full frame and
 * becomes shot 08 — a shared-element match cut.
 */
const PW = 520, PH = 790, GAP = 48, TOP = 118;
const X0 = (1920 - (PW * 3 + GAP * 2)) / 2;

// factory plate is 2880x1620; inside the panel it is shown so that the foreman fills it
const PLATE = { w: 2880, h: 1620 };
const panelScale = PH / (0.92 * PLATE.h);
const panelImg = { w: PLATE.w * panelScale, h: PLATE.h * panelScale };
const panelOff = { x: PW / 2 - 0.2 * panelImg.w, y: -0.035 * panelImg.h };

export const S07: React.FC<SceneProps & { expandLen: number }> = ({ len, expandLen }) => {
  const f = useCurrentFrame();
  const exStart = len - expandLen;
  const ex = ease.inOutCubic(prog(f, exStart, len));
  const drift = prog(f, 0, len);
  const panels = [
    { img: 'img/07b_doctor.jpg', label: 'ДӘРІГЕР', pos: '50% 22%' },
    { img: 'img/07c_entrepreneur.jpg', label: 'КӘСІПКЕР', pos: '50% 18%' },
    { img: 'img/08_workplace_safety.jpg', label: 'ИНЖЕНЕР', pos: '' },
  ];
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 70% at 50% 45%, ${C.deep} 0%, ${C.midnight} 70%)` }}>
      {/* fine architectural grid lines, barely visible */}
      <AbsoluteFill style={{ opacity: 0.06 * (1 - ex), backgroundImage: 'linear-gradient(90deg, rgba(212,175,103,0.6) 1px, transparent 1px)', backgroundSize: `${(PW + GAP) / 2}px 100%`, backgroundPosition: `${X0}px 0` }} />
      <div style={{ position: 'absolute', left: X0, top: 56, opacity: 1 - ex }}>
        <Eyebrow n={2} at={4} />
      </div>
      {panels.map((pn, i) => {
        const at = 6 + i * 7;
        const rise = ease.outQuart(prog(f, at, at + 26));
        const x = X0 + i * (PW + GAP);
        const isLast = i === 2;
        // expansion of the third panel to full frame
        const cx = isLast ? lerp(x, 0, ex) : x;
        const cy = isLast ? lerp(TOP, 0, ex) : TOP;
        const cw = isLast ? lerp(PW, 1920, ex) : PW;
        const ch = isLast ? lerp(PH, 1080, ex) : PH;
        const fade = isLast ? 1 : 1 - ease.inOutSine(prog(f, exStart - 4, exStart + expandLen * 0.6));
        const shift = isLast ? 0 : (i === 0 ? -1 : -0.6) * 80 * ex;
        const clipTop = (1 - rise) * 100;
        const inner = 1.08 - 0.06 * ease.inOutSine(drift);
        return (
          <div key={i} style={{ position: 'absolute', left: cx + shift, top: cy, width: cw, height: ch, overflow: 'hidden', clipPath: `inset(${clipTop}% 0 0 0)`, opacity: fade, boxShadow: '0 30px 80px rgba(0,0,0,0.45)' }}>
            {isLast ? (
              <Img src={staticFile(pn.img)} style={{
                position: 'absolute',
                left: lerp(panelOff.x, 0, ex), top: lerp(panelOff.y, 0, ex),
                width: lerp(panelImg.w, 1920, ex), height: lerp(panelImg.h, 1080, ex),
                transform: `scale(${lerp(inner, 1, ex)})`, transformOrigin: '30% 40%',
                filter: 'saturate(0.84) contrast(1.06) brightness(0.98)',
              }} />
            ) : (
              <Img src={staticFile(pn.img)} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: pn.pos, transform: `scale(${inner}) translateY(${(1 - rise) * 6}%)`, filter: 'saturate(0.86) contrast(1.05)' }} />
            )}
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(0deg, rgba(7,20,38,0.55) 0%, rgba(7,20,38,0) 35%)', opacity: 1 - ex }} />
          </div>
        );
      })}
      {panels.map((pn, i) => {
        const x = X0 + i * (PW + GAP);
        return (
          <div key={'l' + i} style={{ position: 'absolute', left: x, top: TOP + PH + 26, width: PW, opacity: 1 - ease.inOutSine(prog(f, exStart - 6, exStart + 8)) }}>
            <div style={{ width: 36 * ease.inOutCubic(prog(f, 24 + i * 7, 50 + i * 7)), height: 1.5, background: C.gold, marginBottom: 14 }} />
            <Label text={pn.label} at={26 + i * 7} size={34} />
          </div>
        );
      })}
      <Grain opacity={0.05} />
    </AbsoluteFill>
  );
};
