import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);
ScrollTrigger.config({ ignoreMobileResize: true });

export { gsap, ScrollTrigger, useGSAP };

/** Media paths. Files live in /public/assets and are served from /assets. */
export const POSTER = '/assets/porsche.jpg';
export const VIDEO = '/assets/porsche.mp4';

const mq = (q) => typeof window !== 'undefined' && window.matchMedia(q).matches;

export const prefersReducedMotion = () => mq('(prefers-reduced-motion: reduce)');
export const isFinePointer = () => mq('(hover: hover) and (pointer: fine)');

/** Data-saver or a very slow connection: skip the video, show the still. */
export const prefersStaticMedia = () => {
  const c = navigator.connection;
  return !!(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')));
};

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
