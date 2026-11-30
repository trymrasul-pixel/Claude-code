import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from './env.js';

const ScrollContext = createContext({ lenis: null, scrollTo: () => {} });

const expoOut = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Lenis smooth scrolling driven by GSAP's ticker so ScrollTrigger and Lenis
 * share one clock. Disabled entirely for reduced motion (native scroll).
 */
export function SmoothScroll({ enabled, locked, children }) {
  const [lenis, setLenis] = useState(null);

  useEffect(() => {
    if (!enabled) return undefined;
    const instance = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, touchMultiplier: 1.3 });
    instance.on('scroll', ScrollTrigger.update);
    const raf = (time) => instance.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    setLenis(instance);
    return () => {
      gsap.ticker.remove(raf);
      instance.destroy();
      setLenis(null);
    };
  }, [enabled]);

  useEffect(() => {
    document.documentElement.classList.toggle('is-locked', locked);
    if (lenis) (locked ? lenis.stop() : lenis.start());
  }, [lenis, locked]);

  const scrollTo = useCallback(
    (target) => {
      if (lenis) {
        lenis.scrollTo(target, { duration: 1.8, easing: expoOut });
        return;
      }
      const behavior = enabled ? 'smooth' : 'auto';
      if (typeof target === 'number') window.scrollTo({ top: target, behavior });
      else document.querySelector(target)?.scrollIntoView({ behavior });
    },
    [lenis, enabled],
  );

  return <ScrollContext.Provider value={{ lenis, scrollTo }}>{children}</ScrollContext.Provider>;
}

export const useScroll = () => useContext(ScrollContext);
