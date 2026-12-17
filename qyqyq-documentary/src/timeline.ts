import data from './timeline.generated.json';

export const FPS = data.fps;
export const DURATION = data.durationInFrames;
export type SceneId = (typeof data.scenes)[number]['id'];

export const scene = (id: string) => {
  const s = data.scenes.find((x) => x.id === id);
  if (!s) throw new Error('scene ' + id);
  return s;
};
/** cue time in frames (film clock) */
export const cue = (name: keyof typeof data.cues) => Math.round(data.cues[name] * FPS);
export const sec = (s: number) => Math.round(s * FPS);
export const scenes = data.scenes;
export const timeline = data;

/** Transition design for each cut: [type, duration (frames)] keyed by incoming scene.
 *  The overlap is centred on the cut so the edit point stays locked to the narration. */
export type TransitionType =
  | 'cut' | 'dissolve' | 'light' | 'dark' | 'zoomDissolve' | 'pageCurl'
  | 'goldWipe' | 'rackFocus' | 'slideLeft' | 'expand' | 'riseWipe';
export const TRANSITIONS: Record<string, [TransitionType, number]> = {
  '02_kazakhstan_flag': ['light', 30],
  '03_constitution': ['dark', 34],
  '04_constitution_open': ['zoomDissolve', 22],
  '05_citizens': ['pageCurl', 30],
  '06_employment_contract': ['goldWipe', 26],
  '07_professions': ['slideLeft', 22],
  '08_workplace_safety': ['expand', 24],
  '09_family': ['goldWipe', 30],
  '10_parents_children': ['dissolve', 22],
  '11_childrens_rights': ['dissolve', 24],
  '12_public_order': ['goldWipe', 30],
  '13_government': ['riseWipe', 26],
  '14_justice_scales': ['goldWipe', 26],
  '15_courtroom': ['rackFocus', 20],
  '16_legal_responsibility': ['dissolve', 20],
  '17_students': ['goldWipe', 26],
  '18_final': ['light', 30],
};
