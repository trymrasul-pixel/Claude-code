import '../styles/base.css';
import '../styles/chrome.css';
import '../styles/sections.css';

import { runLoader } from './loader.js';
import { initHours } from './hours.js';
import { initConsent, initMapGate, initialConsent, applyConsent } from './consent.js';

function initConsentEarly() { applyConsent(initialConsent()); }
import { initHeader, initMenu, initReveal, initWipe, initYear } from './ui.js';
import { initHeroGL } from './hero-gl.js';

const panel = document.querySelector('[data-gl-panel]');

const glReady = new Promise((resolve) => {
  if (!panel) return resolve();
  window.addEventListener('ultrashine:gl-ready', () => resolve(), { once: true });
});
const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();

let hero = null;
if (panel) {
  try { hero = initHeroGL(panel); }
  catch (e) { panel.classList.add('no-gl'); window.dispatchEvent(new Event('ultrashine:gl-ready')); }
}

initHours();
initHeader();
initMenu();
initYear();
initMapGate();
initConsentEarly();
initWipe();

runLoader(Promise.all([fontsReady, glReady])).then(() => {
  initReveal();
  initConsent();
  glReady.then(() => hero && hero.reveal && hero.reveal());
});
