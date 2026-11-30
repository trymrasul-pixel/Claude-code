import { useEffect, useRef } from 'react';
import { gsap, POSTER, VIDEO, prefersStaticMedia, wait } from '../lib/env.js';
import { loadImage, loadVideoBlob } from '../lib/media.js';

const MIN_DURATION = 2200; // ms — long enough to read as a title card, never longer than the load
const VIDEO_TIMEOUT = 15000; // ms — after this, stream the video instead of waiting for all of it

/**
 * Cinematic loading screen. Tracks real download progress of the film and
 * the still, then opens like a shutter onto the hero.
 */
export default function Loader({ reduced, onLoaded, onReveal, onDone }) {
  const root = useRef(null);
  const countRef = useRef(null);
  const barRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const ctrl = new AbortController();
    const started = performance.now();
    const proxy = { v: 0 };

    const render = () => {
      if (!countRef.current) return;
      countRef.current.textContent = String(Math.round(proxy.v)).padStart(3, '0');
      barRef.current.style.transform = `scaleX(${proxy.v / 100})`;
    };
    const setProgress = (p) =>
      gsap.to(proxy, { v: p * 100, duration: reduced ? 0.01 : 0.9, ease: 'power2.out', overwrite: true, onUpdate: render });

    const staticOnly = reduced || prefersStaticMedia();
    let vp = staticOnly ? 1 : 0;
    let ip = 0;
    const update = () => setProgress(0.85 * vp + 0.15 * ip);

    const image = loadImage(POSTER).then(() => {
      ip = 1;
      update();
    });

    const video = staticOnly
      ? Promise.resolve(null)
      : Promise.race([
          loadVideoBlob(VIDEO, (p) => { vp = p; update(); }, ctrl.signal),
          wait(VIDEO_TIMEOUT).then(() => 'timeout'),
        ]).catch(() => 'error');

    (async () => {
      const [, v] = await Promise.all([image, video]);
      if (cancelled) return;

      let result;
      if (staticOnly || v === 'error' || v === null) result = { mode: 'static', src: null };
      else if (v === 'timeout') {
        ctrl.abort();
        result = { mode: 'video', src: VIDEO }; // stream progressively instead
      } else result = { mode: 'video', src: v };

      vp = 1;
      ip = 1;
      update();
      await wait(reduced ? 150 : Math.max(900, MIN_DURATION - (performance.now() - started)));
      if (cancelled) return;
      onLoaded(result);
      exit();
    })();

    function exit() {
      if (reduced) {
        onReveal();
        gsap.to(root.current, { autoAlpha: 0, duration: 0.4, onComplete: onDone });
        return;
      }
      const q = gsap.utils.selector(root);
      gsap
        .timeline({ onComplete: onDone })
        .to(q('.loader__line'), { scaleX: 1, duration: 0.25, ease: 'power2.out' })
        .to(q('[data-loader-out]'), { yPercent: -120, duration: 0.8, ease: 'expo.in', stagger: 0.04 }, '<')
        .to(q('.loader__line'), { scaleY: 0, duration: 0.5, ease: 'expo.in' }, '-=0.3')
        .add(onReveal, '-=0.15')
        .to(q('.loader__panel--top'), { yPercent: -100, duration: 1.3, ease: 'expo.inOut' }, '-=0.15')
        .to(q('.loader__panel--bottom'), { yPercent: 100, duration: 1.3, ease: 'expo.inOut' }, '<');
    }

    return () => {
      cancelled = true;
      ctrl.abort();
      gsap.killTweensOf(proxy);
    };
  }, [reduced, onLoaded, onReveal, onDone]);

  return (
    <div className="loader" ref={root} role="status" aria-live="polite" aria-label="Loading Beyond Performance">
      <div className="loader__panel loader__panel--top" />
      <div className="loader__panel loader__panel--bottom" />

      <div className="loader__top">
        <span className="mask"><span data-loader-out>Loading cinematic sequence</span></span>
        <span className="mask"><span data-loader-out>911 GT3 RS — Concept</span></span>
      </div>

      <div className="loader__center">
        <span className="mask">
          <span className="loader__count" data-loader-out>
            <span ref={countRef}>000</span>
            <sup>%</sup>
          </span>
        </span>
      </div>

      <div className="loader__line">
        <span ref={barRef} />
      </div>

      <div className="loader__bottom">
        <span className="mask"><span className="loader__word" data-loader-out>Beyond</span></span>
        <span className="mask"><span className="loader__word loader__word--red" data-loader-out>Performance</span></span>
      </div>
    </div>
  );
}
