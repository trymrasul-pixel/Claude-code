export function initHeader() {
  const header = document.querySelector('[data-header]');
  if (!header) return;
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

export function initMenu() {
  const btn = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-mobile-menu]');
  if (!btn || !menu) return;
  const label = btn.querySelector('.menu-toggle__label');
  const set = (open) => {
    btn.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Close' : 'Menu';
    menu.hidden = !open;
    menu.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) menu.querySelector('a')?.focus();
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  window.matchMedia('(min-width: 901px)').addEventListener('change', (m) => { if (m.matches) set(false); });
}

export function initReveal() {
  const items = document.querySelectorAll('[data-reveal], [data-reveal-up]');
  if (!('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  items.forEach((el) => io.observe(el));
}

/* Seasons: each word is wiped clean as it travels up the viewport. */
export function initWipe() {
  const rows = [...document.querySelectorAll('[data-wipe]')];
  if (!rows.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    rows.forEach((r) => r.classList.add('is-static'));
    return;
  }
  let ticking = false;
  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    rows.forEach((row) => {
      const r = row.getBoundingClientRect();
      const w = Math.min(1, Math.max(0, (vh * 0.86 - r.top) / (vh * 0.42)));
      // once wiped, a word stays clean
      const prev = Number(row.dataset.w || 0);
      if (w > prev) { row.dataset.w = String(w); row.style.setProperty('--w', w.toFixed(3)); }
    });
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  update();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
}

export function initYear() {
  const y = new Date().getFullYear();
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(y); });
}
