import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { DepthPhoto, Grade } from '../components/DepthPhoto';
import { Glow, Haze, LightSweep, SCOPE_H, SCOPE_TOP, Scrim, Vignette } from '../components/Overlays';
import { KeywordStack, Title } from '../components/Type';
import { cue } from '../timeline';
import { ease, prog } from '../theme';

export type SceneProps = { len: number; from: number; curl?: number };
// camera progress: eased over the whole visible span of the shot (incl. transition overlaps)
const useP = (len: number, e: (t: number) => number = ease.inOutSine) => e(prog(useCurrentFrame(), 0, len));
/** typography frame (film clock) -> local frame */
const L = (from: number, name: Parameters<typeof cue>[0], d = 0) => cue(name) - from + d;

const COOL: Grade = { lift: [0.02, 0.035, 0.065], gain: [0.97, 0.99, 1.0], sat: 0.84, contrast: 0.2, warm: -0.3 };
const NEUTRAL: Grade = { lift: [0.02, 0.03, 0.055], gain: [1.0, 0.985, 0.955], sat: 0.88, contrast: 0.18, warm: 0.1 };
const WARM: Grade = { lift: [0.03, 0.022, 0.03], gain: [1.02, 0.98, 0.9], sat: 0.92, contrast: 0.16, warm: 0.65 };
const GOLDEN: Grade = { lift: [0.025, 0.02, 0.045], gain: [1.02, 0.98, 0.92], sat: 0.92, contrast: 0.2, warm: 0.35 };
const SCOPE = { width: 1920, height: SCOPE_H, style: { top: SCOPE_TOP } as React.CSSProperties };

// ---------- 01 Astana: aerial dolly-back at sunrise ----------
export const S01: React.FC<SceneProps> = ({ len, from }) => {
  const f = useCurrentFrame();
  const p = useP(len, ease.outCubic);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <DepthPhoto img="img/01_astana.jpg" depth="depth/01_astana.png" progress={p}
        from={{ zoom: 1.22, cx: 0.43, cy: 0.5, px: -0.012, pfocus: 0.25, rot: -0.6 }}
        to={{ zoom: 1.06, cx: 0.53, cy: 0.5, px: 0.012, pfocus: 0.25, rot: 0.2 }}
        grade={GOLDEN} ambient={{ sky: 0.0022, breathe: 1 }} />
      <Glow x={20} y={38} r={34} a={0.22 + 0.04 * Math.sin(f / 22)} />
      <Haze a={0.1} y={70} />
      <Scrim side="bottom" strength={0.78} size={52} />
      <Vignette strength={0.5} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 742, textAlign: 'center' }}>
        <OpeningTitle from={from} />
      </div>
    </AbsoluteFill>
  );
};

const OpeningTitle: React.FC<{ from: number }> = ({ from }) => {
  const f = useCurrentFrame();
  const a = L(from, 'title_qyqyq'), b = L(from, 'title_negizi');
  const out = undefined;
  return (
    <div>
      <Title lines={['ҚҰҚЫҚ']} at={a} out={out} size={150} align="center" underline={false} weight={600} />
      <div style={{ height: 6 }} />
      <Title lines={['— ҚОҒАМНЫҢ НЕГІЗІ']} at={b} out={out} size={64} align="center" underline={false} weight={500} stagger={5} />
      <div style={{ margin: '26px auto 0', width: 260 * ease.inOutCubic(prog(f, b + 10, b + 50)), height: 1.5, background: 'linear-gradient(90deg, rgba(212,175,103,0), #D4AF67, rgba(212,175,103,0))' }} />
    </div>
  );
};

// ---------- 02 Flag: low-angle push with living cloth ----------
export const S02: React.FC<SceneProps> = ({ len }) => {
  const f = useCurrentFrame();
  const p = useP(len);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <DepthPhoto img="img/02_kazakhstan_flag.jpg" depth="depth/02_kazakhstan_flag.png" progress={p}
        from={{ zoom: 1.08, cx: 0.5, cy: 0.5, rot: -0.9, px: 0.006, pfocus: 0.6 }}
        to={{ zoom: 1.2, cx: 0.54, cy: 0.47, rot: 0.5, px: -0.006, pfocus: 0.6 }}
        grade={{ ...NEUTRAL, sat: 0.9, warm: 0.15 }} ambient={{ sky: 0.004, cloth: 1 }} />
      <Glow x={97} y={42} r={30} a={0.28 + 0.05 * Math.sin(f / 18)} color="255,236,200" />
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

// ---------- 03 Constitution (closed): controlled light, dimensional dolly ----------
export const S03: React.FC<SceneProps> = ({ len }) => {
  const f = useCurrentFrame();
  const p = useP(len);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <DepthPhoto img="img/03_constitution.jpg" depth="depth/03_constitution.png" progress={p}
        from={{ zoom: 1.04, cx: 0.5, cy: 0.54, rot: 0.8, px: 0.01, pfocus: 0.7, focus: 0.75, blur: 3 }}
        to={{ zoom: 1.16, cx: 0.52, cy: 0.56, rot: -0.2, px: -0.008, pfocus: 0.7, focus: 0.75, blur: 3.5 }}
        grade={{ lift: [0.02, 0.015, 0.03], gain: [1.03, 0.98, 0.94], sat: 0.95, contrast: 0.22, warm: 0.2 }} />
      <LightSweep p={prog(f, 8, len - 4)} intensity={0.2} width={14} />
      <Scrim side="bottomLeft" strength={0.7} />
      <Vignette strength={0.6} />
    </AbsoluteFill>
  );
};

// ---------- 04 Constitution (open): turning pages, curl transition into citizens ----------
export const S04: React.FC<SceneProps> = ({ len, curl = -1 }) => {
  const f = useCurrentFrame();
  const p = useP(len);
  return (
    <AbsoluteFill style={{ background: curl >= 0 ? 'transparent' : '#000' }}>
      <DepthPhoto img="img/04_constitution_open.jpg" depth="depth/04_constitution_open.png" progress={p} curl={curl}
        from={{ zoom: 1.12, cx: 0.47, cy: 0.52, rot: -0.5, px: -0.008, pfocus: 0.6, focus: 0.7, blur: 2.5 }}
        to={{ zoom: 1.02, cx: 0.52, cy: 0.5, rot: 0.3, px: 0.008, pfocus: 0.6, focus: 0.7, blur: 3 }}
        grade={{ lift: [0.02, 0.016, 0.03], gain: [1.03, 0.985, 0.94], sat: 0.95, contrast: 0.2, warm: 0.2 }} ambient={{ cloth: 0.55 }} />
      {curl < 0 && <LightSweep p={prog(f, 0, len)} angle={70} intensity={0.14} width={20} />}
      {curl < 0 && <Scrim side="bottomLeft" strength={0.7} />}
      {curl < 0 && <Vignette strength={0.55} />}
    </AbsoluteFill>
  );
};

// ---------- 05 Citizens: lateral track, generations and professions ----------
export const S05: React.FC<SceneProps> = ({ len, from }) => {
  const p = useP(len);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <DepthPhoto img="img/05_citizens.jpg" depth="depth/05_citizens.png" progress={p}
        from={{ zoom: 1.13, cx: 0.56, cy: 0.42, px: 0.01, pfocus: 0.55, focus: 0.7, blur: 2.5 }}
        to={{ zoom: 1.05, cx: 0.47, cy: 0.46, px: -0.01, pfocus: 0.55, focus: 0.7, blur: 3 }}
        grade={{ ...GOLDEN, warm: 0.25 }} ambient={{ sky: 0.002, cloth: 0.4 }} />
      <Scrim side="bottom" strength={0.82} size={36} />
      <Vignette strength={0.42} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 918 }}>
        <KeywordStack direction="row" align="center" size={58} items={[
          { text: 'АДАМ ҚҰҚЫҚТАРЫ', at: L(from, 'adam') },
          { text: 'БОСТАНДЫҚ', at: L(from, 'bostandyq') },
          { text: 'ӘДІЛЕТТІЛІК', at: L(from, 'adilettilik') },
        ]} dimTo={0.55} />
      </div>
    </AbsoluteFill>
  );
};

// ---------- 06 Employment contract: close-up -> rack focus -> both parties ----------
export const S06: React.FC<SceneProps> = ({ len, from }) => {
  const f = useCurrentFrame();
  const sw = L(from, 'contract_closeup');
  const x = ease.inOutSine(prog(f, sw - 8, sw + 12));
  const p1 = prog(f, 0, sw + 12), p2 = prog(f, sw - 8, len);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {x < 1 && <DepthPhoto img="img/06b_contract_closeup.jpg" depth="depth/06b_contract_closeup.png" progress={ease.inOutSine(p1)}
        from={{ zoom: 1.1, cx: 0.42, cy: 0.56, rot: -0.4, px: 0.008, pfocus: 0.6, focus: 0.62, blur: 4 }}
        to={{ zoom: 1.22, cx: 0.39, cy: 0.58, rot: 0.2, px: -0.004, pfocus: 0.6, focus: 0.62 - 0.3 * x, blur: 4 + 8 * x }}
        grade={NEUTRAL} />}
      {x > 0 && <div style={{ position: 'absolute', inset: 0, opacity: x }}>
        <DepthPhoto img="img/06_employment_contract.jpg" depth="depth/06_employment_contract.png" progress={ease.outCubic(p2)}
          from={{ zoom: 1.16, cx: 0.48, cy: 0.5, px: -0.008, pfocus: 0.5, focus: 0.75, blur: 8 }}
          mid={{ zoom: 1.12, cx: 0.49, cy: 0.5, px: -0.002, pfocus: 0.5, focus: 0.75, blur: 2.5 }} midAt={0.2}
          to={{ zoom: 1.05, cx: 0.51, cy: 0.49, px: 0.008, pfocus: 0.5, focus: 0.7, blur: 2.5 }}
          grade={NEUTRAL} />
      </div>}
      <Scrim side="bottomLeft" strength={0.75 * (1 - x * 0.6)} />
      <Vignette strength={0.5} />
      <div style={{ position: 'absolute', left: 120, top: 760 }}>
        <Title lines={['ЕҢБЕК ҚҰҚЫҒЫ']} at={L(from, 'enbek_title')} out={sw + 4} size={118} eyebrow={{ n: 2 }} />
      </div>
    </AbsoluteFill>
  );
};

// ---------- 08 Workplace safety: industrial push-in, steel grade ----------
export const S08: React.FC<SceneProps> = ({ len, from }) => {
  const p = useP(len);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <DepthPhoto img="img/08_workplace_safety.jpg" depth="depth/08_workplace_safety.png" progress={p}
        from={{ zoom: 1.0, cx: 0.5, cy: 0.5, px: 0.0, pfocus: 0.6, focus: 0.7, blur: 2.5 }}
        to={{ zoom: 1.13, cx: 0.56, cy: 0.45, px: -0.012, pfocus: 0.6, focus: 0.7, blur: 4 }}
        grade={COOL} />
      <Haze color="180,210,235" a={0.07} y={30} />
      <Scrim side="bottomLeft" strength={0.85} />
      <Vignette strength={0.5} />
      <div style={{ position: 'absolute', left: 120, top: 712 }}>
        <KeywordStack size={56} items={[
          { text: 'ҚАУІПСІЗ ЕҢБЕК ЖАҒДАЙЫ', at: L(from, 'qauipsiz') },
          { text: 'ЕҢБЕКАҚЫ', at: L(from, 'enbekaqy') },
          { text: 'ДЕМАЛЫС', at: L(from, 'demalys') },
        ]} />
      </div>
    </AbsoluteFill>
  );
};

// ---------- 09 Family: warm natural light ----------
export const S09: React.FC<SceneProps> = ({ len, from }) => {
  const f = useCurrentFrame();
  const p = useP(len);
  const at = L(from, 'otbasy_title');
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <DepthPhoto img="img/09_family.jpg" depth="depth/09_family.png" progress={p}
        from={{ zoom: 1.05, cx: 0.5, cy: 0.5, px: 0.007, pfocus: 0.6, focus: 0.55, blur: 2.5 }}
        to={{ zoom: 1.14, cx: 0.47, cy: 0.46, px: -0.006, pfocus: 0.6, focus: 0.55, blur: 3 }}
        grade={WARM} />
      <Glow x={36} y={30} r={30} a={0.12 + 0.02 * Math.sin(f / 30)} color="255,190,120" />
      <Scrim side="bottomLeft" strength={0.72} />
      <Vignette strength={0.5} color="18,10,4" />
      <div style={{ position: 'absolute', left: 120, top: 760 }}>
        <Title lines={['ОТБАСЫ ҚҰҚЫҒЫ']} at={at} out={len - 30} size={118} eyebrow={{ n: 3 }} />
      </div>
    </AbsoluteFill>
  );
};

// ---------- 10 Marriage registration ----------
export const S10: React.FC<SceneProps> = ({ len }) => {
  const p = useP(len);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <DepthPhoto img="img/10_parents_children.jpg" depth="depth/10_parents_children.png" progress={p}
        from={{ zoom: 1.14, cx: 0.4, cy: 0.5, px: -0.007, pfocus: 0.65, focus: 0.62, blur: 2.5 }}
        to={{ zoom: 1.06, cx: 0.46, cy: 0.5, px: 0.007, pfocus: 0.65, focus: 0.62, blur: 3 }}
        grade={{ ...WARM, warm: 0.45, sat: 0.9 }} />
      <Vignette strength={0.45} color="18,10,4" />
    </AbsoluteFill>
  );
};

// ---------- 11 Children's rights ----------
export const S11: React.FC<SceneProps> = ({ len, from }) => {
  const p = useP(len);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <DepthPhoto img="img/11_childrens_rights.jpg" depth="depth/11_childrens_rights.png" progress={p}
        from={{ zoom: 1.04, cx: 0.5, cy: 0.48, px: 0.008, pfocus: 0.55, focus: 0.62, blur: 2 }}
        to={{ zoom: 1.13, cx: 0.57, cy: 0.45, px: -0.006, pfocus: 0.55, focus: 0.55, blur: 3.5 }}
        grade={{ ...WARM, warm: 0.5 }} />
      <Scrim side="bottomLeft" strength={0.85} />
      <Vignette strength={0.45} color="18,10,4" />
      <div style={{ position: 'absolute', left: 120, top: 712 }}>
        <KeywordStack size={56} out={len - 30} items={[
          { text: 'БАЛАНЫҢ ҚҰҚЫҚТАРЫ', at: L(from, 'balanyng') },
          { text: 'ҚАМҚОРЛЫҚ', at: L(from, 'balanyng', 28) },
          { text: 'ЖАУАПКЕРШІЛІК', at: L(from, 'balanyng', 54) },
        ]} />
      </div>
    </AbsoluteFill>
  );
};

// ---------- 13 Government: Akorda (scope) -> public service ----------
export const S13: React.FC<SceneProps> = ({ len, from }) => {
  const f = useCurrentFrame();
  const sw = L(from, 'memleket_basqaru2') + 8;
  const x = ease.inOutSine(prog(f, sw - 12, sw + 12));
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {x < 1 && <DepthPhoto {...SCOPE} img="img/13_government.jpg" depth="depth/13_government.png" progress={ease.inOutSine(prog(f, 0, sw + 12))}
        from={{ zoom: 1.0, cx: 0.5, cy: 0.62, px: 0.008, pfocus: 0.4 }}
        to={{ zoom: 1.1, cx: 0.5, cy: 0.5, px: -0.006, pfocus: 0.4 }}
        grade={{ ...NEUTRAL, warm: 0.15 }} ambient={{ sky: 0.002 }} />}
      {x > 0 && <div style={{ position: 'absolute', inset: 0, opacity: x }}>
        <DepthPhoto {...SCOPE} img="img/13b_public_service.jpg" depth="depth/13b_public_service.png" progress={ease.inOutSine(prog(f, sw - 12, len))}
          from={{ zoom: 1.1, cx: 0.45, cy: 0.47, px: -0.006, pfocus: 0.6, focus: 0.65, blur: 3 }}
          to={{ zoom: 1.03, cx: 0.5, cy: 0.47, px: 0.006, pfocus: 0.6, focus: 0.65, blur: 3 }}
          grade={NEUTRAL} />
      </div>}
      <Scrim side="bottomLeft" strength={0.92} size={58} />
      <Vignette strength={0.4} />
      <div style={{ position: 'absolute', left: 120, top: 712 }}>
        <KeywordStack size={56} items={[
          { text: 'ҚОҒАМДЫҚ ТӘРТІП', at: L(from, 'qogamdyq_tartip') },
          { text: 'МЕМЛЕКЕТТІК БАСҚАРУ', at: L(from, 'memleket_basqaru2') },
        ]} dimTo={0.78} />
      </div>
    </AbsoluteFill>
  );
};

// ---------- 15 Courtroom: measured push toward the bench ----------
export const S15: React.FC<SceneProps> = ({ len }) => {
  const p = useP(len);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <DepthPhoto {...SCOPE} img="img/15_courtroom.jpg" depth="depth/15_courtroom.png" progress={p}
        from={{ zoom: 1.07, cx: 0.485, cy: 0.5, px: 0.01, pfocus: 0.5, focus: 0.3, blur: 2.5 }}
        to={{ zoom: 1.15, cx: 0.49, cy: 0.42, px: -0.004, pfocus: 0.5, focus: 0.3, blur: 4 }}
        grade={{ ...NEUTRAL, warm: 0.2, sat: 0.84 }} />
      <Vignette strength={0.55} />
    </AbsoluteFill>
  );
};

// ---------- 16 Legal responsibility ----------
export const S16: React.FC<SceneProps> = ({ len, from }) => {
  const f = useCurrentFrame();
  const p = useP(len);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <DepthPhoto {...SCOPE} img="img/16_legal_responsibility.jpg" depth="depth/16_legal_responsibility.png" progress={p}
        from={{ zoom: 1.14, cx: 0.43, cy: 0.5, rot: 0.4, px: -0.006, pfocus: 0.6, focus: 0.7, blur: 3 }}
        to={{ zoom: 1.04, cx: 0.46, cy: 0.5, rot: -0.2, px: 0.006, pfocus: 0.6, focus: 0.7, blur: 3 }}
        grade={{ lift: [0.018, 0.02, 0.04], gain: [1.0, 0.98, 0.95], sat: 0.85, contrast: 0.22, warm: 0.1 }} />
      <LightSweep p={prog(f, 0, len)} angle={100} intensity={0.1} width={18} />
      <Scrim side="left" strength={0.7} size={50} />
      <Vignette strength={0.5} />
      <div style={{ position: 'absolute', left: 120, top: 300 }}>
        <KeywordStack size={76} items={[
          { text: 'ЗАҢ', at: L(from, 'zang') },
          { text: 'ЖАУАПТЫЛЫҚ', at: L(from, 'jauaptylyq') },
          { text: 'ӘДІЛЕТТІЛІК', at: L(from, 'adilet2') },
        ]} />
      </div>
    </AbsoluteFill>
  );
};

// ---------- 17 Legal literacy: students ----------
export const S17: React.FC<SceneProps> = ({ len, from }) => {
  const p = useP(len);
  const at = L(from, 'zangdy_bilu') - 6;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <DepthPhoto {...SCOPE} img="img/17_students.jpg" depth="depth/17_students.png" progress={p}
        from={{ zoom: 1.02, cx: 0.48, cy: 0.5, px: 0.008, pfocus: 0.6, focus: 0.7, blur: 2.5 }}
        to={{ zoom: 1.14, cx: 0.53, cy: 0.45, px: -0.006, pfocus: 0.6, focus: 0.7, blur: 3.5 }}
        grade={{ ...GOLDEN, warm: 0.2, sat: 0.88 }} />
      <Glow x={70} y={20} r={40} a={0.1} color="255,240,210" />
      <Scrim side="bottomLeft" strength={0.78} />
      <Vignette strength={0.42} />
      <div style={{ position: 'absolute', left: 120, top: 738 }}>
        <Title lines={['ҚҰҚЫҚТЫҚ МӘДЕНИЕТ']} at={at} out={len - 24} size={96} eyebrow={{ n: 6 }} />
      </div>
    </AbsoluteFill>
  );
};
