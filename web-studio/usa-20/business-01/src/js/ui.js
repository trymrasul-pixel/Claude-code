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
    if (open) {
      // sit right under the header, wherever it is (the preview ribbon can push it down)
      const h = document.querySelector('[data-header]');
      if (h) menu.style.top = Math.max(0, Math.round(h.getBoundingClientRect().bottom)) + 'px';
    }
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

export function initYear() {
  const y = new Date().getFullYear();
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(y); });
}
