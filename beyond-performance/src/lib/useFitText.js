import { useLayoutEffect } from 'react';

/**
 * Sizes `container` so the single line `measure` element exactly fills its width.
 * Children styled with `font-size: 1em` inherit the fitted size. `maxVh` caps
 * the size on short, wide screens.
 */
export function useFitText(containerRef, measureSelector, { maxVh = Infinity } = {}) {
  useLayoutEffect(() => {
    const box = containerRef.current;
    if (!box) return undefined;
    const fit = () => {
      const el = box.querySelector(measureSelector);
      if (!el) return;
      box.style.fontSize = '100px';
      const natural = el.getBoundingClientRect().width;
      const avail = box.clientWidth;
      if (!natural || !avail) return;
      const size = Math.min((avail / natural) * 100 * 0.995, (window.innerHeight * maxVh) / 100);
      box.style.fontSize = `${size}px`;
    };
    fit();
    // fonts.ready can resolve before the web font even starts loading, so also
    // refit whenever any font finishes and once the page has fully loaded.
    document.fonts?.ready.then(fit);
    document.fonts?.addEventListener('loadingdone', fit);
    window.addEventListener('load', fit);
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => {
      ro.disconnect();
      document.fonts?.removeEventListener('loadingdone', fit);
      window.removeEventListener('load', fit);
    };
  }, [containerRef, measureSelector, maxVh]);
}
