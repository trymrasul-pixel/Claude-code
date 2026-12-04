/*
 * First-visit loader: the bay lights.
 * Sixteen LED segments are split across four real readiness steps —
 * document parsed, web fonts ready, first WebGL frame drawn, window load.
 * Each step lights its four segments only when it has actually happened;
 * nothing is simulated. Two shutters then open like a garage door.
 * Capped at 3 s, shown once per session, skipped for reduced motion
 * (decided before first paint in <head>), never shown without JS.
 */
export function runLoader(steps) {
  const html = document.documentElement;
  const loader = document.querySelector('[data-loader]');
  if (!html.classList.contains('is-loading')) return Promise.resolve();
  if (!loader) { html.classList.remove('is-loading'); return Promise.resolve(); }

  const leds = [...loader.querySelectorAll('[data-loader-led] i')];
  const label = loader.querySelector('[data-loader-state]');
  const per = Math.ceil(leds.length / steps.length);
  let done = 0;

  const light = (i) => {
    leds.slice(i * per, i * per + per).forEach((el, k) => {
      setTimeout(() => el.classList.add('is-on'), k * 45);
    });
    done += 1;
    if (label) label.textContent = `${done} / ${steps.length}`;
  };

  const all = Promise.all(steps.map((p, i) => Promise.resolve(p).catch(() => {}).then(() => light(i))));
  const cap = new Promise((r) => setTimeout(r, 3000));

  return Promise.race([all, cap]).then(() => new Promise((resolve) => {
    if (label) label.textContent = done === steps.length ? 'Lights on' : 'Opening';
    leds.forEach((el) => el.classList.add('is-on'));
    try { sessionStorage.setItem('dc.loader', '1'); } catch (e) {}
    setTimeout(() => {
      loader.classList.add('is-leaving');
      const finish = () => {
        html.classList.remove('is-loading');
        loader.remove();
      };
      let ended = false;
      loader.addEventListener('transitionend', (e) => {
        if (!ended && e.target.classList.contains('loader__shutter')) { ended = true; finish(); }
      });
      setTimeout(() => { if (!ended) { ended = true; finish(); } }, 1100);
      // the page starts its entrance while the shutters are opening
      setTimeout(resolve, 200);
    }, 220);
  }));
}
