import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Grain, Letterbox } from './components/Overlays';
import { Title } from './components/Type';
import { S12 } from './scenes/City3D';
import { S18 } from './scenes/Final';
import { S01, S02, S03, S04, S05, S06, S08, S09, S10, S11, S13, S15, S16, S17 } from './scenes/PhotoScenes';
import { S07 } from './scenes/Professions';
import { S14 } from './scenes/Scales3D';
import { cue, scene, scenes, TRANSITIONS, TransitionType } from './timeline';
import { C, ease, fontFaceCss, prog } from './theme';

const COMPONENTS: Record<string, React.FC<any>> = {
  '01_astana': S01, '02_kazakhstan_flag': S02, '03_constitution': S03, '04_constitution_open': S04, '05_citizens': S05,
  '06_employment_contract': S06, '07_professions': S07, '08_workplace_safety': S08, '09_family': S09,
  '10_parents_children': S10, '11_childrens_rights': S11, '12_public_order': S12, '13_government': S13,
  '14_justice_scales': S14, '15_courtroom': S15, '16_legal_responsibility': S16, '17_students': S17, '18_final': S18,
};

type Tr = [TransitionType, number];

/** Applies the incoming/outgoing halves of each transition to a shot layer. */
const Shot: React.FC<{ id: string; from: number; len: number; tin: Tr; tout: Tr; children: (p: { curl: number }) => React.ReactNode }> = ({ len, tin, tout, children }) => {
  const f = useCurrentFrame();
  const [ti, di] = tin, [to, dout] = tout;
  const pin = di ? prog(f, 0, di) : 1;
  const pout = dout ? prog(f, len - dout, len) : 0;
  const st: React.CSSProperties = { position: 'absolute', inset: 0 };
  const over: React.ReactNode[] = [];
  let curl = -1;
  let filter = '';
  let transform = '';
  // ---- incoming half ----
  if (pin < 1) {
    const e = ease.inOutSine(pin);
    switch (ti) {
      case 'dissolve': st.opacity = e; break;
      case 'zoomDissolve': st.opacity = e; transform += ` scale(${1.05 - 0.05 * ease.outCubic(pin)})`; filter += ` blur(${(1 - pin) * 6}px)`; break;
      case 'light': st.opacity = ease.inOutSine(prog(pin, 0.3, 0.75)); over.push(<AbsoluteFill key="lt" style={{ background: 'radial-gradient(circle at 50% 45%, rgba(255,236,205,1) 0%, rgba(255,214,160,0.85) 45%, rgba(255,200,140,0.6) 100%)', opacity: Math.sin(Math.PI * pin) * 0.72, mixBlendMode: 'screen' }} />); break;
      case 'dark': st.opacity = 1; over.push(<AbsoluteFill key="dk" style={{ background: C.midnight, opacity: 1 - ease.inOutSine(prog(pin, 0.45, 1)) }} />); break;
      case 'rackFocus': st.opacity = e; filter += ` blur(${(1 - ease.outCubic(pin)) * 12}px)`; break;
      case 'slideLeft': { const x = ease.inOutQuint(pin); transform += ` translateX(${(1 - x) * 100}%)`; st.boxShadow = '-40px 0 80px rgba(0,0,0,0.5)'; break; }
      case 'expand': st.opacity = ease.inOutSine(prog(pin, 0.55, 1)); break;
      case 'pageCurl': st.opacity = 1; break;
      case 'goldWipe': {
        const x = ease.inOutQuint(pin);
        st.clipPath = `inset(0 ${100 - x * 100}% 0 0)`;
        over.push(<div key="gw" style={{ position: 'absolute', top: 0, bottom: 0, left: `calc(${x * 100}% - 1px)`, width: 2, background: C.gold, boxShadow: '0 0 18px 3px rgba(212,175,103,0.55), 0 0 60px 12px rgba(212,175,103,0.18)', opacity: Math.sin(Math.PI * pin) * 1.4 }} />);
        break;
      }
      case 'riseWipe': {
        const y = ease.inOutQuint(pin);
        st.clipPath = `inset(${100 - y * 100}% 0 0 0)`;
        over.push(<div key="rw" style={{ position: 'absolute', left: 0, right: 0, top: `calc(${100 - y * 100}% - 1px)`, height: 2, background: C.gold, boxShadow: '0 0 18px 3px rgba(212,175,103,0.5)', opacity: Math.sin(Math.PI * pin) * 1.4 }} />);
        break;
      }
      default: break;
    }
  }
  // ---- outgoing half ----
  if (pout > 0) {
    const e = ease.inOutSine(pout);
    switch (to) {
      case 'light': filter += ` brightness(${1 + 0.5 * e}) saturate(${1 - 0.2 * e})`; break;
      case 'zoomDissolve': transform += ` scale(${1 + 0.04 * e})`; break;
      case 'rackFocus': filter += ` blur(${e * 12}px)`; break;
      case 'slideLeft': transform += ` translateX(${-28 * ease.inOutQuint(pout)}%)`; filter += ` brightness(${1 - 0.45 * e})`; break;
      case 'pageCurl': curl = ease.inOutCubic(pout); break;
      case 'goldWipe': case 'riseWipe': transform += ` scale(${1 + 0.015 * e})`; filter += ` brightness(${1 - 0.25 * e})`; break;
      default: break;
    }
  }
  if (transform) st.transform = transform.trim();
  if (filter) st.filter = filter.trim();
  return (
    <AbsoluteFill>
      <div style={st}>{children({ curl })}</div>
      {over}
    </AbsoluteFill>
  );
};

const GlobalOverlays: React.FC = () => {
  const f = useCurrentFrame();
  const s12 = scene('12_public_order').startFrame;
  const s18 = scene('18_final').startFrame;
  const lbIn = ease.inOutCubic(prog(f, s12 - 14, s12 + 16));
  const lbOut = ease.inOutCubic(prog(f, cue('final_line1') + 40, cue('final_line1b') + 30));
  const amount = f < s18 ? lbIn : 1 - lbOut;
  // Constitution chapter title floats across shots 03 -> 04
  const konstAt = cue('title_konst');
  const konstOut = scene('05_citizens').startFrame - 22;
  return (
    <>
      <Letterbox amount={amount} />
      {f > konstAt - 10 && f < konstOut + 30 && (
        <Sequence from={0} layout="none">
          <div style={{ position: 'absolute', left: 120, top: 760 }}>
            <KonstTitle at={konstAt} out={konstOut} />
          </div>
        </Sequence>
      )}
    </>
  );
};
const KonstTitle: React.FC<{ at: number; out: number }> = ({ at, out }) => (
  <Title lines={['ЖАҢА КОНСТИТУЦИЯ']} at={at} out={out} size={118} eyebrow={{ n: 1 }} />
);

export const Documentary: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <style>{fontFaceCss}</style>
      {scenes.map((s, i) => {
        const tin: Tr = TRANSITIONS[s.id] ?? ['cut', 0];
        const next = scenes[i + 1];
        const tout: Tr = next ? TRANSITIONS[next.id] ?? ['cut', 0] : ['cut', 0];
        const from = s.startFrame - Math.floor(tin[1] / 2);
        const to = s.endFrame + Math.ceil(tout[1] / 2);
        const len = to - from;
        const Comp = COMPONENTS[s.id];
        // the outgoing page must sit above the revealed shot during the curl
        const z = tout[0] === 'pageCurl' ? 100 : i;
        return (
          <Sequence key={s.id} from={from} durationInFrames={len} name={s.id} style={{ zIndex: z }}>
            <Shot id={s.id} from={from} len={len} tin={tin} tout={tout}>
              {({ curl }) => <Comp len={len} from={from} curl={curl} expandLen={tout[1]} />}
            </Shot>
          </Sequence>
        );
      })}
      <AbsoluteFill style={{ zIndex: 200, pointerEvents: 'none' }}>
        <GlobalOverlays />
        <Grain opacity={0.07} />
      </AbsoluteFill>
      <Audio src={staticFile('audio/master.wav')} />
    </AbsoluteFill>
  );
};
