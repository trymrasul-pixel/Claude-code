import { staticFile } from 'remotion';

export const C = {
  midnight: '#071426',
  deep: '#102A43',
  gold: '#D4AF67',
  ivory: '#F5F2EA',
  turquoise: '#00AFCA',
  burgundy: '#800020',
  bar: '#040b16',
};

export const SERIF = "'Cormorant', 'Cormorant Garamond', serif";
export const SANS = "'InterKZ', 'Inter', sans-serif";

export const fontFaceCss = `
@font-face { font-family: 'Cormorant'; src: url('${staticFile('fonts/CormorantGaramond[wght].ttf')}') format('truetype'); font-weight: 300 700; font-style: normal; }
@font-face { font-family: 'Cormorant'; src: url('${staticFile('fonts/CormorantGaramond-Italic[wght].ttf')}') format('truetype'); font-weight: 300 700; font-style: italic; }
@font-face { font-family: 'InterKZ'; src: url('${staticFile('fonts/Inter[opsz,wght].ttf')}') format('truetype'); font-weight: 100 900; font-style: normal; }
`;

// Easing curves (cinematic, no linear motion anywhere)
export const ease = {
  outExpo: (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOutSine: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inCubic: (t: number) => t * t * t,
  outQuart: (t: number) => 1 - Math.pow(1 - t, 4),
  inOutQuint: (t: number) => (t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2),
};

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const prog = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
