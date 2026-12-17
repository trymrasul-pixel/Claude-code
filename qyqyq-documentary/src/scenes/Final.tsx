import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { DepthPhoto } from '../components/DepthPhoto';
import { Glow, SCOPE_H, SCOPE_TOP, Vignette } from '../components/Overlays';
import { HornMotif, OrnamentBand } from '../components/Ornament';
import { MaskWord } from '../components/Type';
import { cue, timeline } from '../timeline';
import { C, SERIF, ease, prog } from '../theme';
import { SceneProps } from './PhotoScenes';

/**
 * 18 — Closing ceremony. Sunset over Astana (scope), the image recedes into deep blue,
 * gold ornamental bands draw on, and the two closing sentences are revealed word-by-word
 * in sync with the narrator. Ends on a slow fade to black.
 */
const LINE1 = ['Тарих-құқық', 'қоғамдастығының', 'он', 'күндігі', 'осымен', 'аяқталды.'];
const LINE2 = ['Тыңдап,', 'атсалысқандарыңызға', 'үлкен', 'рақмет!'];

// word timings from the narration alignment (film clock, frames)
const wordFrames = (segIdx: number, n: number) => {
  const ws = timeline.words.filter((w) => w.segment === segIdx);
  return ws.slice(0, n).map((w) => Math.round((w.start + timeline.audioOffset) * timeline.fps));
};

export const S18: React.FC<SceneProps> = ({ len, from }) => {
  const f = useCurrentFrame();
  const F = f + from; // film clock
  const l1 = [...wordFrames(25, 2), ...wordFrames(26, 4)];
  const l2 = wordFrames(27, 4);
  const end = from + len;
  // image recedes into deep blue as the ceremony begins
  const recede = ease.inOutSine(prog(F, cue('final_line1') + 10, cue('final_line1b') + 10));
  // shade under the first words while they still sit over the bright sky
  const shade = ease.inOutSine(prog(F, cue('final_line1') - 24, cue('final_line1') + 4)) * (1 - recede);
  const bands = ease.inOutSine(prog(F, cue('final_line1') + 10, cue('final_line1') + 110));
  const motif = ease.inOutSine(prog(F, cue('final_line1') + 40, cue('final_line1') + 120));
  const fadeOut = ease.inOutSine(prog(F, end - 52, end - 2));
  const breathe = 1 + 0.012 * Math.sin(f / 40);
  const line2Glow = ease.inOutSine(prog(F, l2[0], l2[0] + 60));
  return (
    <AbsoluteFill style={{ background: C.midnight }}>
      {/* deep-blue ceremonial field */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 60% at 50% 50%, #13355a 0%, ${C.deep} 38%, ${C.midnight} 78%)` }} />
      <Glow x={50} y={50} r={55} a={0.1 * recede} color="0,175,202" />
      <Glow x={50} y={46} r={36} a={0.12 * recede * breathe} color="212,175,103" />
      {/* large watermark motif, slow rotation-free drift */}
      <div style={{ position: 'absolute', left: 960 - 450, top: 540 - 300, opacity: 0.05 * recede, transform: `scale(${1.02 + 0.03 * prog(f, 0, len)})` }}>
        <HornMotif size={900} draw={1} strokeWidth={1.2} />
      </div>
      {/* sunset plate */}
      <div style={{ position: 'absolute', inset: 0, opacity: 1 - recede, filter: `blur(${recede * 10}px)` }}>
        <DepthPhoto width={1920} height={SCOPE_H} style={{ top: SCOPE_TOP }} img="img/18_final.jpg" depth="depth/18_final.png" progress={ease.outCubic(prog(f, 0, 140))}
          from={{ zoom: 1.04, cx: 0.48, cy: 0.52, px: 0.008, pfocus: 0.3 }}
          to={{ zoom: 1.12, cx: 0.47, cy: 0.5, px: -0.004, pfocus: 0.3 }}
          grade={{ lift: [0.03, 0.02, 0.05], gain: [1.03, 0.97, 0.92], sat: 0.92, contrast: 0.2, warm: 0.3 }} ambient={{ sky: 0.003, cloth: 0.6, breathe: 1 }} />
      </div>
      <AbsoluteFill style={{ opacity: shade, background: 'radial-gradient(ellipse 46% 17% at 50% 43%, rgba(7,20,38,0.62) 0%, rgba(7,20,38,0.32) 55%, rgba(7,20,38,0) 100%)' }} />
      {/* ornamental bands */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 96, display: 'flex', justifyContent: 'center' }}>
        <OrnamentBand width={1200} unit={96} draw={bands} opacity={0.85} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 96, display: 'flex', justifyContent: 'center' }}>
        <OrnamentBand width={1200} unit={96} draw={bands} opacity={0.85} flip />
      </div>
      {/* central crown motif */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 268, display: 'flex', justifyContent: 'center' }}>
        <HornMotif size={120} draw={motif} strokeWidth={2.4} />
      </div>
      {/* closing text */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 392, textAlign: 'center', fontFamily: SERIF, color: C.ivory, textShadow: '0 2px 30px rgba(4,11,22,0.7)' }}>
        <div style={{ fontSize: 76, fontWeight: 500, lineHeight: 1.2 }}>
          <div>{LINE1.slice(0, 4).map((w, i) => <React.Fragment key={i}><MaskWord text={w} at={l1[i]} f={F} dur={26} tracking={[0.06, 0.01]} />{i < 3 ? ' ' : ''}</React.Fragment>)}</div>
          <div>{LINE1.slice(4).map((w, i) => <React.Fragment key={i}><MaskWord text={w} at={l1[i + 4]} f={F} dur={26} tracking={[0.06, 0.01]} />{i < 1 ? ' ' : ''}</React.Fragment>)}</div>
        </div>
        <div style={{ margin: '34px auto 34px', width: 220 * ease.inOutCubic(prog(F, l2[0] - 14, l2[0] + 20)), height: 1.5, background: 'linear-gradient(90deg, rgba(212,175,103,0), #D4AF67, rgba(212,175,103,0))' }} />
        <div style={{ fontSize: 70, fontWeight: 500, fontStyle: 'italic', color: C.gold, lineHeight: 1.2, textShadow: `0 0 ${30 * line2Glow}px rgba(212,175,103,${0.25 * line2Glow}), 0 2px 26px rgba(4,11,22,0.7)` }}>
          {LINE2.map((w, i) => <React.Fragment key={i}><MaskWord text={w} at={l2[i]} f={F} dur={26} tracking={[0.06, 0.01]} />{i < LINE2.length - 1 ? ' ' : ''}</React.Fragment>)}
        </div>
      </div>
      <Vignette strength={0.55} />
      <AbsoluteFill style={{ background: '#000', opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
