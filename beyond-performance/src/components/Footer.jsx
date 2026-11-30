import { useRef } from 'react';
import { gsap, useGSAP } from '../lib/env.js';
import { useScroll } from '../lib/scroll.jsx';
import Magnetic from './Magnetic.jsx';
import { useFitText } from '../lib/useFitText.js';

export default function Footer({ reduced }) {
  const root = useRef(null);
  const { scrollTo } = useScroll();
  const wordRef = useRef(null);
  useFitText(wordRef, '.is-red');

  useGSAP(
    () => {
      if (reduced) return;
      gsap.from('.footer__word .char-line', {
        yPercent: 100, duration: 1.4, ease: 'expo.out', stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: 'top 75%' },
      });
    },
    { scope: root, dependencies: [reduced] },
  );

  return (
    <footer className="footer" ref={root}>
      <div className="footer__top">
        <p className="footer__lead">
          The film ends here. <br />The road doesn&rsquo;t.
        </p>
        <Magnetic strength={0.45} className="footer__cta">
          <button type="button" className="circle-btn" onClick={() => scrollTo(0)}>
            <span data-magnetic-inner>Replay<br />the film <i aria-hidden="true">↑</i></span>
          </button>
        </Magnetic>
      </div>

      <div className="footer__word" aria-hidden="true" ref={wordRef}>
        <span className="mask"><span className="char-line">Beyond</span></span>
        <span className="mask"><span className="char-line is-red">Performance</span></span>
      </div>

      <div className="footer__bottom">
        <p className="footer__disclaimer">Unofficial independent design concept. Not affiliated with Porsche.</p>
        <p>Beyond Performance — {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}
