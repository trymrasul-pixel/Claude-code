// Opening title sequence (rendered with ?intro). Strings come from assets/intro.json, which is not committed.
// Timeline is locked to the intro narration placement in tools/intro_audio.py.
export const INTRO_DURATION = 15.0;
const T = await (await fetch('assets/intro.json')).json();
const G = { exposure: 1.0, lift: [0.012, 0.01, 0.012], gain: [1.05, 0.99, 0.92], sat: 1.0, contrast: 0.17, bloom: 0.5, hal: 0.26, vig: 0.55, grain: 0.03, ca: 0.25, thr: 0.62 };
export const INTRO_SHOTS = [
  { id: 'intro_black', img: null, t0: 0, g: { ...G, bloom: 0.6, thr: 0.5 },
    over: { motes: { color: '#ffd89a', alpha: 0.32, size: 2.6, light: [0.5, 0.5, 700] } },
    text: [{ type: 'presents', text: T.presents, x: 0.5, y: 0.52, t0: 0.6, t1: 3.9 }] },
  { id: 'intro_steppe', img: '17_zhetysu_camp', t0: 3.5, tin: { mode: 1, dur: 1.2 }, g: G,
    cam: [{ t: 3.5, z: 0.08, y: -0.03, pitch: -0.01, zoom: 1.12 }, { t: 15.0, z: -0.14, y: 0.015, pitch: 0.005, zoom: 1.1 }],
    // rack focus: a defocused golden field under the title, sharp when her name is spoken
    blur: [[3.5, 26], [8.2, 22], [9.6, 0]], bright: [[3.5, 0.55], [8.2, 0.62], [9.6, 1.0]],
    fx: [{ kind: 1, box: [0.05, 0.0, 0.22, 0.26], par: [0, 0.008, 8, 2.6] }, { kind: 1, box: [0.56, 0.17, 0.67, 0.31], par: [0, 0.008, 9, 3] },
         { kind: 5, box: [0.0, 0.74, 0.3, 1.0], par: [0, 0.0025, 30, 2.2] }, { kind: 5, box: [0.68, 0.7, 1.0, 1.0], par: [0, 0.0025, 30, 2.0] }],
    sky: [0.06, 0.25, 0.005, 0.03], sun: [0.9, 0.22, 0.02], rays: 0.55, raysCol: [1, 0.82, 0.55],
    over: { motes: { color: '#ffe0a0', alpha: 0.45, size: 3.2, light: [0.85, 0.3, 1100] },
            sparks: { cx: 0.43, cy: 0.42, rx: 0.2, ry: 0.5, color: '#ffd28a', n: 70, window: [8.1, 11.2] } },
    text: [{ type: 'title', kicker: T.kicker, title: T.title, x: 0.5, y: 0.5, t0: 4.2, t1: 8.7 },
           { type: 'credit', name: T.name, role: T.role, x: 0.04, y: 0.835, t0: 9.0, t1: 14.6, roleDelay: 2.75 }] },
];
for (let i = 0; i < INTRO_SHOTS.length; i++) { const n = INTRO_SHOTS[i + 1]; INTRO_SHOTS[i].t1 = n ? n.t0 + n.tin.dur : INTRO_DURATION; }
