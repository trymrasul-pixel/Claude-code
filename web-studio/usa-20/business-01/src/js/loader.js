/*
 * First-visit loader: measure twice, cut once.
 * A tailor's tape is drawn across the card. Each of its four inch marks is
 * inked only when a real readiness step has happened — document parsed,
 * web fonts ready, the hair plate's first frame drawn, window load — so the
 * marks never run ahead of the page. Then one clean cut: the card lifts away.
 * Capped at 3 s; once per session; skipped for reduced motion (decided in
 * <head>); never shown without JS.
 */
export function runLoader(steps) {
  const html = document.documentElement;
  const loader = document.querySelector('[data-loader]');
  if (!html.classList.contains('is-loading')) return Promise.resolve();
  if (!loader) { html.classList.remove('is-loading'); return Promise.resolve(); }

  const tape = loader.querySelector('[data-loader-tape]');
  const label = loader.querySelector('[data-loader-state]');
  let done = 0;
  const mark = () => {
    done += 1;
    tape.style.setProperty('--done', String(done));
    const m = tape.querySelector(`[data-mark="${done}"]`);
    if (m) m.classList.add('is-on');
    if (label) label.textContent = `${done} of ${steps.length}`;
  };

  const all = Promise.all(steps.map((p) => Promise.resolve(p).catch(() => {}).then(mark)));
  const cap = new Promise((r) => setTimeout(r, 3000));

  return Promise.race([all, cap]).then(() => new Promise((resolve) => {
    if (label) label.textContent = done === steps.length ? 'Cut' : 'Ready';
    tape.style.setProperty('--done', String(steps.length));
    loader.classList.add('is-cut');
    try { sessionStorage.setItem('tce.loader', '1'); } catch (e) {}
    setTimeout(() => {
      loader.classList.add('is-leaving');
      let ended = false;
      const finish = () => {
        if (ended) return;
        ended = true;
        html.classList.remove('is-loading');
        loader.remove();
      };
      loader.addEventListener('transitionend', (e) => { if (e.target === loader) finish(); });
      setTimeout(finish, 1000);
      setTimeout(resolve, 150);
    }, 380);
  }));
}
