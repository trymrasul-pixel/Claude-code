import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, SANS, SERIF, clamp01, ease, prog } from '../theme';

const shadow = '0 2px 30px rgba(4,11,22,0.55), 0 1px 3px rgba(4,11,22,0.35)';

/** Fade/blur exit shared by all typography. */
const exitStyle = (f: number, out?: number, len = 16): React.CSSProperties => {
  if (out === undefined || f < out) return {};
  const t = ease.inOutSine(prog(f, out, out + len));
  return { opacity: 1 - t, filter: `blur(${t * 6}px)`, transform: `translateY(${-t * 10}px)` };
};

/** Word that rises out of a mask; tracking settles as it lands. */
export const MaskWord: React.FC<{ text: string; at: number; f: number; dur?: number; tracking?: [number, number]; style?: React.CSSProperties }> = ({ text, at, f, dur = 24, tracking = [0.16, 0.05], style }) => {
  const t = ease.outExpo(prog(f, at, at + dur));
  const tr = tracking[0] + (tracking[1] - tracking[0]) * ease.outCubic(prog(f, at, at + dur * 1.8));
  return (
    <span style={{ display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom', paddingBottom: '0.12em', marginBottom: '-0.12em', paddingTop: '0.08em' }}>
      <span style={{ display: 'inline-block', transform: `translateY(${(1 - t) * 105}%)`, letterSpacing: `${tr}em`, opacity: clamp01(t * 1.6), whiteSpace: 'nowrap', ...style }}>{text}</span>
    </span>
  );
};

/** Chapter index eyebrow: "02 — 06" style numerals + hairline. Language-neutral by design. */
export const Eyebrow: React.FC<{ n: number; of?: number; at: number; out?: number; align?: 'left' | 'center' | 'right' }> = ({ n, of = 6, at, out, align = 'left' }) => {
  const f = useCurrentFrame();
  const t = ease.outCubic(prog(f, at, at + 26));
  const line = ease.inOutCubic(prog(f, at + 4, at + 40));
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18, justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start', opacity: t, ...exitStyle(f, out) }}>
      <span style={{ fontFamily: SANS, fontWeight: 500, fontSize: 19, letterSpacing: '0.36em', color: C.gold, fontVariantNumeric: 'tabular-nums' }}>{String(n).padStart(2, '0')}</span>
      <span style={{ width: 64 * line, height: 1, background: C.gold, opacity: 0.8 }} />
      <span style={{ fontFamily: SANS, fontWeight: 400, fontSize: 19, letterSpacing: '0.36em', color: 'rgba(245,242,234,0.55)' }}>{String(of).padStart(2, '0')}</span>
    </div>
  );
};

/** Main title: serif capitals, masked rise per word, settling tracking, gold hairline underline. */
export const Title: React.FC<{
  lines: string[]; at: number; out?: number; size?: number; align?: 'left' | 'center' | 'right';
  gap?: number; underline?: boolean; color?: string; weight?: number; stagger?: number; eyebrow?: { n: number }; lineGap?: number;
}> = ({ lines, at, out, size = 132, align = 'left', underline = true, color = C.ivory, weight = 600, stagger = 4, eyebrow, lineGap = 0.98 }) => {
  const f = useCurrentFrame();
  let k = 0;
  const words = lines.map((ln) => ln.split(' ').map((w) => ({ w, i: k++ })));
  const ul = ease.inOutCubic(prog(f, at + 14, at + 50));
  return (
    <div style={{ textAlign: align, ...exitStyle(f, out, 18) }}>
      {eyebrow && <div style={{ marginBottom: 22 }}><Eyebrow n={eyebrow.n} at={at - 6} align={align} /></div>}
      {words.map((ws, li) => (
        <div key={li} style={{ fontFamily: SERIF, fontWeight: weight, fontSize: size, lineHeight: lineGap, color, textShadow: shadow, whiteSpace: 'nowrap' }}>
          {ws.map(({ w, i }, wi) => (
            <React.Fragment key={wi}>
              <MaskWord text={w} at={at + i * stagger} f={f} />
              {wi < ws.length - 1 ? ' ' : ''}
            </React.Fragment>
          ))}
        </div>
      ))}
      {underline && (
        <div style={{ marginTop: size * 0.2, height: 2, width: size * 2.2, background: `linear-gradient(90deg, ${C.gold}, rgba(212,175,103,0.15))`, transform: `scaleX(${ul})`, transformOrigin: align === 'right' ? 'right' : align === 'center' ? 'center' : 'left', marginLeft: align === 'center' ? 'auto' : align === 'right' ? 'auto' : 0, marginRight: align === 'center' ? 'auto' : 0 }} />
      )}
    </div>
  );
};

/** Kinetic keyword list, each synced to a spoken word; earlier words recede. */
export const KeywordStack: React.FC<{
  items: { text: string; at: number }[]; out?: number; size?: number; direction?: 'column' | 'row'; align?: 'left' | 'center' | 'right';
  dimTo?: number; serif?: boolean; numbered?: boolean;
}> = ({ items, out, size = 64, direction = 'column', align = 'left', dimTo = 0.42, serif = true, numbered = true }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ display: 'flex', flexDirection: direction, alignItems: direction === 'row' ? 'baseline' : align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start', justifyContent: align === 'center' ? 'center' : 'flex-start', gap: direction === 'row' ? 54 : 6, ...exitStyle(f, out, 18) }}>
      {items.map((it, i) => {
        const next = items[i + 1]?.at;
        const dim = next !== undefined ? 1 - (1 - dimTo) * ease.inOutSine(prog(f, next, next + 18)) : 1;
        const bar = ease.inOutCubic(prog(f, it.at + 6, it.at + 30));
        const vis = prog(f, it.at - 1, it.at + 8);
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'baseline', gap: 18, opacity: dim, flexDirection: align === 'right' ? 'row-reverse' : 'row' }}>
            {numbered && <span style={{ fontFamily: SANS, fontSize: size * 0.26, fontWeight: 500, letterSpacing: '0.2em', color: C.gold, opacity: vis, fontVariantNumeric: 'tabular-nums', transform: `translateY(-${size * 0.18}px)` }}>{String(i + 1).padStart(2, '0')}</span>}
            <div style={{ position: 'relative' }}>
              <div style={{ fontFamily: serif ? SERIF : SANS, fontWeight: serif ? 600 : 600, fontSize: size, lineHeight: 1.06, color: C.ivory, textShadow: shadow, whiteSpace: 'nowrap' }}>
                <MaskWord text={it.text} at={it.at} f={f} dur={22} tracking={serif ? [0.14, 0.045] : [0.34, 0.2]} />
              </div>
              <div style={{ position: 'absolute', left: align === 'right' ? 'auto' : 0, right: align === 'right' ? 0 : 'auto', bottom: -4, height: 1.5, width: '100%', background: C.gold, transform: `scaleX(${bar})`, transformOrigin: align === 'right' ? 'right' : 'left', opacity: 0.85 * (next !== undefined ? 1 - 0.7 * prog(f, next, next + 18) : 1) }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Small tracked sans label (e.g. profession captions). */
export const Label: React.FC<{ text: string; at: number; out?: number; size?: number; color?: string }> = ({ text, at, out, size = 22, color = C.ivory }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: size, color, textShadow: shadow, ...exitStyle(f, out) }}>
      <MaskWord text={text} at={at} f={f} dur={20} tracking={[0.6, 0.32]} />
    </div>
  );
};
