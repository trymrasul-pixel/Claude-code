import { useEffect, useRef, useState } from 'react';
import { gsap, isFinePointer } from '../lib/env.js';

const INTERACTIVE = 'a, button, [data-cursor]';

/** Desktop-only cursor: a precise red dot plus a lagging ring that grows on targets. */
export default function Cursor({ reduced }) {
  const [enabled] = useState(() => isFinePointer() && !reduced);
  const dot = useRef(null);
  const ring = useRef(null);
  const label = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    document.documentElement.classList.add('has-cursor');

    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.08, ease: 'power3.out' });
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.08, ease: 'power3.out' });
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.5, ease: 'power3.out' });
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.5, ease: 'power3.out' });

    const move = (e) => {
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      ring.current.classList.add('is-visible');
      dot.current.classList.add('is-visible');
    };
    const over = (e) => {
      const target = e.target.closest?.(INTERACTIVE);
      const text = target?.getAttribute('data-cursor') || '';
      const isLink = !!target && !text;
      ring.current.classList.toggle('is-link', isLink);
      ring.current.classList.toggle('is-label', !!text);
      label.current.textContent = text;
    };
    const hide = () => {
      ring.current.classList.remove('is-visible');
      dot.current.classList.remove('is-visible');
    };
    const down = () => ring.current.classList.add('is-down');
    const up = () => ring.current.classList.remove('is-down');

    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerover', over, { passive: true });
    document.documentElement.addEventListener('pointerleave', hide);
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    return () => {
      document.documentElement.classList.remove('has-cursor');
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerover', over);
      document.documentElement.removeEventListener('pointerleave', hide);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div className="cursor" aria-hidden="true">
      <div className="cursor__ring" ref={ring}>
        <span ref={label} />
      </div>
      <div className="cursor__dot" ref={dot} />
    </div>
  );
}
