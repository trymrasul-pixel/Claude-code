import { useCallback, useEffect, useMemo, useState } from 'react';
import { SmoothScroll } from './lib/scroll.jsx';
import { prefersReducedMotion, ScrollTrigger } from './lib/env.js';
import Loader from './components/Loader.jsx';
import Nav from './components/Nav.jsx';
import Cursor from './components/Cursor.jsx';
import Film from './components/Film.jsx';
import Performance from './components/Performance.jsx';
import Marquee from './components/Marquee.jsx';
import Design from './components/Design.jsx';
import Footer from './components/Footer.jsx';

export default function App() {
  const reduced = useMemo(prefersReducedMotion, []);
  const [media, setMedia] = useState({ mode: 'pending', src: null });
  const [revealed, setRevealed] = useState(false);
  const [loaderGone, setLoaderGone] = useState(false);

  const onLoaded = useCallback((m) => setMedia(m), []);
  const onReveal = useCallback(() => setRevealed(true), []);
  const onDone = useCallback(() => setLoaderGone(true), []);

  // Fonts change line heights → re-measure every trigger once they are in.
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    document.fonts?.addEventListener('loadingdone', refresh);
    return () => document.fonts?.removeEventListener('loadingdone', refresh);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', reduced);
  }, [reduced]);

  return (
    <SmoothScroll enabled={!reduced} locked={!revealed}>
      {!loaderGone && <Loader reduced={reduced} onLoaded={onLoaded} onReveal={onReveal} onDone={onDone} />}
      <Cursor reduced={reduced} />
      <div className="grain" aria-hidden="true" />
      <Nav ready={revealed} />
      <main>
        <Film media={media} ready={revealed} reduced={reduced} />
        <Performance reduced={reduced} />
        <Marquee reduced={reduced} />
        <Design reduced={reduced} />
      </main>
      <Footer reduced={reduced} />
    </SmoothScroll>
  );
}
