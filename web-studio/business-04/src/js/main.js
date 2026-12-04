import '../styles/base.css';
import '../styles/chrome.css';
import '../styles/sections.css';

import { runLoader } from './loader.js';
import { initHours } from './hours.js';
import { initConsent, initMapGate, initialConsent, applyConsent } from './consent.js';
import { initHeader, initMenu, initReveal, initYear } from './ui.js';
import { initHeroGL } from './hero-gl.js';

const panel = document.querySelector('[data-gl-panel]');

const glReady = new Promise((resolve) => {
  if (!panel) return resolve();
  window.addEventListener('dc:gl-ready', () => resolve(), { once: true });
});
const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
const domReady = document.readyState === 'loading'
  ? new Promise((r) => document.addEventListener('DOMContentLoaded', r, { once: true }))
  : Promise.resolve();
const loaded = document.readyState === 'complete'
  ? Promise.resolve()
  : new Promise((r) => window.addEventListener('load', r, { once: true }));

let hero = null;
if (panel) {
  try { hero = initHeroGL(panel); }
  catch (e) { panel.classList.add('no-gl'); window.dispatchEvent(new Event('dc:gl-ready')); }
}

initHours();
initHeader();
initMenu();
initYear();
initMapGate();
applyConsent(initialConsent());

runLoader([domReady, fontsReady, glReady, loaded]).then(() => {
  document.documentElement.classList.add('is-ready');
  initReveal();
  initConsent();
  glReady.then(() => hero && hero.reveal && hero.reveal());
});
