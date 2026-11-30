import { useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../lib/env.js';

const ITEMS = ['Beyond Performance', '911 GT3 RS', 'Engineered for the apex', '525 PS'];

/** Two counter-moving rows of type, driven by scroll position and skewed by scroll velocity. */
export default function Marquee({ reduced }) {
  const root = useRef(null);

  useGSAP(
    () => {
      if (reduced) return;
      const st = { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true };
      gsap.fromTo('.marquee__row--a', { xPercent: 0 }, { xPercent: -35, ease: 'none', scrollTrigger: st });
      gsap.fromTo('.marquee__row--b', { xPercent: -35 }, { xPercent: 0, ease: 'none', scrollTrigger: { ...st } });

      const skew = gsap.quickTo('.marquee__row', 'skewX', { duration: 0.5, ease: 'power3.out' });
      ScrollTrigger.create({
        trigger: root.current, start: 'top bottom', end: 'bottom top',
        onUpdate: (self) => skew(gsap.utils.clamp(-12, 12, self.getVelocity() / -260)),
        onLeave: () => skew(0), onLeaveBack: () => skew(0),
      });
    },
    { scope: root, dependencies: [reduced] },
  );

  const row = (mod) => (
    <div className={`marquee__row marquee__row--${mod}`}>
      {[0, 1, 2].map((k) =>
        ITEMS.map((t, i) => (
          <span key={`${k}-${i}`} className={i % 2 ? 'is-outline' : ''}>
            {t}<i aria-hidden="true">✕</i>
          </span>
        )),
      )}
    </div>
  );

  return (
    <section className="marquee" ref={root} aria-hidden="true">
      {row('a')}
      {row('b')}
    </section>
  );
}
