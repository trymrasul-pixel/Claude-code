import { useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../lib/env.js';
import { useScroll } from '../lib/scroll.jsx';
import Magnetic from './Magnetic.jsx';

const LINKS = [
  { id: 'overview', label: 'Overview', n: '01' },
  { id: 'performance', label: 'Performance', n: '02' },
  { id: 'design', label: 'Design', n: '03' },
];

export default function Nav({ ready }) {
  const { scrollTo } = useScroll();
  const [active, setActive] = useState('overview');
  const root = useRef(null);

  useEffect(() => {
    if (!ready) return undefined;
    gsap.fromTo(root.current.querySelectorAll('[data-nav-in]'),
      { yPercent: -140 }, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.06, delay: 0.5 });

    // Created after the film pin exists, so positions include its spacer.
    const triggers = LINKS.map(({ id }) =>
      ScrollTrigger.create({
        trigger: `#${id}`,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => self.isActive && setActive(id),
      }),
    );
    // Get out of the way while reading downwards; return on any upward scroll.
    triggers.push(
      ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: (self) => {
          root.current?.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > window.innerHeight * 0.6);
        },
      }),
    );
    return () => triggers.forEach((t) => t.kill());
  }, [ready]);

  const go = (e, id) => {
    e.preventDefault();
    scrollTo(id === 'overview' ? 0 : `#${id}`);
  };

  return (
    <header className="nav" ref={root}>
      <a href="#overview" className="nav__brand" onClick={(e) => go(e, 'overview')} aria-label="Beyond Performance — back to top">
        <span className="mask"><span data-nav-in><b>BP</b><i>Beyond<br />Performance</i></span></span>
      </a>
      <nav aria-label="Primary">
        <ul className="nav__links">
          {LINKS.map((l) => (
            <li key={l.id}>
              <Magnetic strength={0.4}>
                <a
                  href={`#${l.id}`}
                  className={`nav__link ${active === l.id ? 'is-active' : ''}`}
                  aria-current={active === l.id ? 'true' : undefined}
                  onClick={(e) => go(e, l.id)}
                >
                  <span className="mask"><span data-nav-in data-magnetic-inner><sup>{l.n}</sup>{l.label}</span></span>
                </a>
              </Magnetic>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
