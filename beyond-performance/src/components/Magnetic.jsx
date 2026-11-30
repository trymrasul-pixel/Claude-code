import { useEffect, useRef } from 'react';
import { gsap, isFinePointer, prefersReducedMotion } from '../lib/env.js';

/**
 * Pulls its child towards the pointer. The element moves; an optional
 * [data-magnetic-inner] child moves further for a layered, physical feel.
 */
export default function Magnetic({ children, strength = 0.35, className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !isFinePointer() || prefersReducedMotion()) return undefined;
    const inner = el.querySelector('[data-magnetic-inner]');

    const move = (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      gsap.to(el, { x: dx * strength, y: dy * strength, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
      if (inner) gsap.to(inner, { x: dx * strength * 0.5, y: dy * strength * 0.5, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
    };
    const leave = () => {
      gsap.to([el, inner].filter(Boolean), { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' });
    };

    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [strength]);

  return (
    <div ref={ref} className={`magnetic ${className}`}>
      {children}
    </div>
  );
}
