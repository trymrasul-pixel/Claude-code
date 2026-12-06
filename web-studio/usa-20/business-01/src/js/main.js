import '../styles/base.css';
import '../styles/chrome.css';
import '../styles/sections.css';

import { runLoader } from './loader.js';
import { initHours } from './hours.js';
import { initConsent, initMapGate, initialConsent, applyConsent } from './consent.js';
import { initHeader, initMenu, initReveal, initYear } from './ui.js';
import { initPlate } from './plate.js';

const plateEl = document.querySelector('[data-plate]');

const plateReady = new Promise((resolve) => {
  if (!plateEl) return resolve();
  window.addEventListener('tce:plate-ready', () => resolve(), { once: true });
});
const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
const domReady = document.readyState === 'loading'
  ? new Promise((r) => document.addEventListener('DOMContentLoaded', r, { once: true }))
  : Promise.resolve();
const loaded = document.readyState === 'complete'
  ? Promise.resolve()
  : new Promise((r) => window.addEventListener('load', r, { once: true }));

let plate = null;
if (plateEl) {
  try { plate = initPlate(plateEl); }
  catch (e) { plateEl.classList.add('no-canvas'); window.dispatchEvent(new Event('tce:plate-ready')); }
}

initHours();
initHeader();
initMenu();
initYear();
initMapGate();
applyConsent(initialConsent());

runLoader([domReady, fontsReady, plateReady, loaded]).then(() => {
  document.documentElement.classList.add('is-ready');
  initReveal();
  initConsent();
  plateReady.then(() => plate && plate.reveal && plate.reveal());
});
