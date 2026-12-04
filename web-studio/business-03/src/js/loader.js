/*
 * First-visit loader: a squeegee blade clears a beaded plate to reveal the
 * wordmark. The blade's travel follows real readiness (web fonts + first WebGL
 * frame): it eases toward ~60% while waiting and only completes once ready.
 * Never longer than ~3s even on a slow connection; shown once per session;
 * skipped entirely for reduced motion (decided before paint in <head>).
 */
export function runLoader(readyPromise) {
  const html = document.documentElement;
  const loader = document.querySelector('[data-loader]');
  if (!html.classList.contains('is-loading')) return Promise.resolve();
  if (!loader) { html.classList.remove('is-loading'); return Promise.resolve(); }

  const plate = loader.querySelector('.loader__plate');
  const label = loader.querySelector('[data-loader-state]');
  let p = 0;
  let target = 0.6;
  let isReady = false;
  const t0 = performance.now();

  const cap = new Promise((r) => setTimeout(r, 3000));
  Promise.race([readyPromise, cap]).then(() => {
    isReady = true;
    target = 1;
    if (label) label.textContent = 'Ready';
  });

  return new Promise((resolve) => {
    function tick(now) {
      const k = isReady ? 0.16 : 0.045;
      p += (target - p) * k;
      plate.style.setProperty('--p', p.toFixed(4));
      if (isReady && p > 0.994) {
        plate.style.setProperty('--p', '1');
        finish();
        return;
      }
      if (now - t0 > 5000) { finish(); return; }
      requestAnimationFrame(tick);
    }
    function finish() {
      try { sessionStorage.setItem('us.loader', '1'); } catch (e) {}
      loader.classList.add('is-leaving');
      const done = () => {
        html.classList.remove('is-loading');
        loader.remove();
        resolve();
      };
      loader.addEventListener('transitionend', done, { once: true });
      setTimeout(done, 1000);
      // let the page start its own entrance while the plate lifts
      setTimeout(resolve, 250);
    }
    requestAnimationFrame(tick);
  });
}
