import React from 'react';
import { C } from '../theme';

/**
 * Original "қошқар мүйіз" (ram's horn) ornament, constructed geometrically:
 * a central stem flanked by two mirrored logarithmic spirals, with a lozenge crown.
 * Drawn as strokes so it can be animated "on" with stroke-dashoffset.
 */
const spiral = (cx: number, cy: number, r0: number, turns: number, dir: 1 | -1, start: number) => {
  const pts: [number, number][] = [];
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const th = start + dir * t * turns * Math.PI * 2;
    const r = r0 * Math.pow(0.22, t);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  return 'M' + pts.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join(' L');
};

export const hornUnitPaths = (): string[] => {
  // unit box 200 x 120, centred at x=100
  const L = spiral(58, 52, 34, 1.15, -1, -0.1);
  const R = spiral(142, 52, 34, 1.15, 1, Math.PI + 0.1);
  return [
    // stem rising from base, splitting into the two horns
    'M100 118 C100 96 100 84 100 74 C100 58 86 48 70 42 C62 39 56 36 58 30',
    'M100 74 C100 58 114 48 130 42 C138 39 144 36 142 30',
    L, R,
    // lower counter-curls
    'M100 102 C88 102 74 106 68 114 C64 119 70 124 76 120',
    'M100 102 C112 102 126 106 132 114 C136 119 130 124 124 120',
    // crown lozenge
    'M100 4 L110 16 L100 28 L90 16 Z',
  ];
};

export const HornMotif: React.FC<{ size?: number; draw?: number; color?: string; strokeWidth?: number; style?: React.CSSProperties }> = ({ size = 200, draw = 1, color = C.gold, strokeWidth = 2.2, style }) => {
  const paths = hornUnitPaths();
  return (
    <svg width={size} height={size * 0.64} viewBox="0 -2 200 128" style={style}>
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
          pathLength={1} strokeDasharray={1} strokeDashoffset={1 - Math.max(0, Math.min(1, draw * 1.25 - i * 0.04))} />
      ))}
    </svg>
  );
};

/** Horizontal ornamental band: repeated horn units between hairlines. */
export const OrnamentBand: React.FC<{ width: number; unit?: number; draw?: number; color?: string; opacity?: number; flip?: boolean }> = ({ width, unit = 110, draw = 1, color = C.gold, opacity = 1, flip = false }) => {
  const n = Math.max(1, Math.floor(width / unit));
  const w = n * unit;
  const paths = hornUnitPaths();
  const s = unit / 200;
  const lineP = Math.max(0, Math.min(1, draw * 1.4));
  return (
    <svg width={w} height={unit * 0.7 + 20} viewBox={`0 0 ${w} ${unit * 0.7 + 20}`} style={{ opacity, transform: flip ? 'scaleY(-1)' : undefined, overflow: 'visible' }}>
      <line x1={w / 2 - (w / 2) * lineP} x2={w / 2 + (w / 2) * lineP} y1={2} y2={2} stroke={color} strokeWidth={1.2} />
      <line x1={w / 2 - (w / 2) * lineP} x2={w / 2 + (w / 2) * lineP} y1={unit * 0.7 + 18} y2={unit * 0.7 + 18} stroke={color} strokeWidth={1.2} />
      {Array.from({ length: n }).map((_, k) => {
        // draw outward from the centre unit
        const dist = Math.abs(k - (n - 1) / 2) / ((n - 1) / 2 || 1);
        const local = Math.max(0, Math.min(1, (draw - dist * 0.45) / 0.55));
        return (
          <g key={k} transform={`translate(${k * unit} 9) scale(${s})`}>
            {paths.map((d, i) => (
              <path key={i} d={d} fill="none" stroke={color} strokeWidth={2.4 / s * 0.55} strokeLinecap="round" strokeLinejoin="round"
                pathLength={1} strokeDasharray={1} strokeDashoffset={1 - local} />
            ))}
          </g>
        );
      })}
    </svg>
  );
};
