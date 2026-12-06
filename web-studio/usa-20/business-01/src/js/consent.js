/*
 * Privacy choices. This site sets no cookies of its own and runs no analytics.
 * The only third party is the embedded Google Map.
 *
 * US site → opt-out model: the map shows by default, the first-visit notice
 * says so, and visitors can turn it off (banner, footer "Privacy choices",
 * or in place). A Global Privacy Control signal turns it off by default.
 * For an EU/opt-in audience set MAPS_DEFAULT_ON = false: then nothing is
 * requested from Google until the visitor allows it.
 *
 * Choice is stored in localStorage under `tce.consent`.
 */
export const MAPS_DEFAULT_ON = true;
const KEY = 'tce.consent';
const VERSION = 2;

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    return v && v.v === VERSION ? v : null;
  } catch (e) { return null; }
}
function write(maps) {
  const v = { v: VERSION, maps: !!maps, at: new Date().toISOString() };
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* storage blocked: choice applies to this page view */ }
  return v;
}

const listeners = new Set();
let state = null;
export function onConsent(fn) { listeners.add(fn); if (state) fn(state); }
export function consentState() { return state; }
export function applyConsent(v) { apply(v); }
function apply(v) {
  state = v;
  listeners.forEach((fn) => fn(v));
  document.documentElement.dataset.maps = v.maps ? 'on' : 'off';
}

export function initialConsent() {
  const saved = read();
  if (saved) return saved;
  const gpc = navigator.globalPrivacyControl === true;
  return { v: VERSION, maps: MAPS_DEFAULT_ON && !gpc, at: null };
}

export function initConsent() {
  const banner = document.querySelector('[data-consent]');
  const dialog = document.querySelector('[data-consent-dialog]');
  if (!banner || !dialog) return;
  const gpc = navigator.globalPrivacyControl === true;
  const toggle = dialog.querySelector('[data-pref-maps]');

  const saved = read();
  if (saved) apply(saved);
  else {
    apply({ v: VERSION, maps: MAPS_DEFAULT_ON && !gpc, at: null }); // default until a choice is made
    if (gpc) banner.querySelector('[data-consent-gpc]').hidden = false;
    banner.hidden = false;
    requestAnimationFrame(() => banner.classList.add('is-in'));
  }

  const close = () => { banner.hidden = true; };
  const choose = (maps) => { apply(write(maps)); close(); };

  banner.querySelector('[data-consent-accept]').addEventListener('click', () => choose(true));
  banner.querySelector('[data-consent-reject]').addEventListener('click', () => choose(false));
  const openDialog = () => {
    toggle.checked = !!(state && state.maps);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  };
  banner.querySelector('[data-consent-manage]').addEventListener('click', openDialog);
  document.querySelectorAll('[data-consent-open]').forEach((b) => b.addEventListener('click', openDialog));

  dialog.addEventListener('close', () => {
    const r = dialog.returnValue;
    if (r === 'accept') choose(true);
    else if (r === 'reject') choose(false);
    else if (r === 'save') choose(toggle.checked);
    dialog.returnValue = '';
  });
}

/* Real Google Map, shown unless the visitor has turned it off */
export function initMapGate() {
  document.querySelectorAll('[data-map]').forEach(initOneMap);
}
function initOneMap(frame) {
  const src = frame.dataset.map;
  const gate = frame.querySelector('[data-map-gate]');
  const allowBtn = frame.querySelector('[data-map-allow]');
  let iframe = null;

  function render(v) {
    if (v.maps && !iframe) {
      iframe = document.createElement('iframe');
      iframe.src = src;
      iframe.title = 'Google Map showing The Custom Edge at 2613 Weisenberger St, Fort Worth';
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer-when-downgrade';
      frame.appendChild(iframe);
      gate.hidden = true;
    } else if (!v.maps && iframe) {
      iframe.remove();
      iframe = null;
      gate.hidden = false;
    }
  }
  onConsent(render);
  allowBtn?.addEventListener('click', () => {
    apply(write(true));
    const banner = document.querySelector('[data-consent]');
    if (banner) banner.hidden = true;
  });
}
