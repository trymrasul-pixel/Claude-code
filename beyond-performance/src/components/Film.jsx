import { useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP, POSTER } from '../lib/env.js';
import { useScroll } from '../lib/scroll.jsx';
import SplitChars from './SplitChars.jsx';
import Magnetic from './Magnetic.jsx';
import { useFitText } from '../lib/useFitText.js';

const FPS = 24;
const SCROLL_LENGTH = 4.2; // viewport heights of scroll that drive the full film

const CHAPTERS = [
  {
    n: '01', tag: 'Overview', pos: 'tl',
    lines: ['Built for', 'the apex.'],
    body: 'A road-legal instrument tuned for the circuit. Every surface, every vent, every millimetre exists to go faster.',
  },
  {
    n: '02', tag: 'Aerodynamics', pos: 'tr',
    lines: ['Air,', 'weaponised.'],
    body: 'A swan-neck rear wing and active aero turn the atmosphere into grip — downforce you feel through the wheel.',
  },
  {
    n: '03', tag: 'Intent', pos: 'tl',
    lines: ['Nothing', 'wasted.'],
    body: 'Carbon where it counts. Red where it matters. Black everywhere else.',
  },
];

const pad = (n, l = 2) => String(n).padStart(l, '0');
const timecode = (t) => {
  const s = Math.floor(t);
  return `00:00:${pad(s)}:${pad(Math.floor((t - s) * FPS))}`;
};

export default function Film({ media, ready, reduced }) {
  const root = useRef(null);
  const videoRef = useRef(null);
  const tcRef = useRef(null);
  const frameRef = useRef(null);
  const fitRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const { scrollTo } = useScroll();
  useFitText(fitRef, '.split', { maxVh: 19 });

  const isStatic = reduced || failed || media.mode === 'static';
  const hasVideo = !isStatic && !!media.src;

  /* ── Intro: plays once when the loader opens ───────────────────────── */
  useGSAP(
    () => {
      if (!ready || reduced) return;
      gsap
        .timeline({ defaults: { ease: 'expo.out' } })
        .from('.film__media', { scale: 1.22, duration: 3, ease: 'power3.out' }, 0)
        .from('.film__vignette', { opacity: 0, duration: 2 }, 0)
        .from('.hero-word .char', { yPercent: 115, rotate: 6, duration: 1.5, stagger: 0.04 }, 0.2)
        .from('.hero-meta > *', { y: 24, opacity: 0, duration: 1.1, stagger: 0.09 }, 0.8)
        .from('.scroll-cue', { opacity: 0, x: -20, duration: 1.2 }, 1.1);
    },
    { scope: root, dependencies: [ready, reduced] },
  );

  /* ── Scroll-driven film: pin + scrub video.currentTime + overlays ──── */
  useGSAP(
    () => {
      if (!ready || !hasVideo) return undefined;
      const video = videoRef.current;
      const state = { target: 0, current: 0, lastFrame: -1 };

      // iOS Safari only paints seeks after the element has played once.
      video.play().then(() => video.pause()).catch(() => {});

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: () => `+=${window.innerHeight * SCROLL_LENGTH}`,
          pin: true,
          scrub: 0.6,
          refreshPriority: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => { state.target = self.progress; },
        },
      });

      // 0 → 1.2  Hero leaves, letterbox closes in, HUD arrives
      tl.to('.hero__top', { yPercent: -60, autoAlpha: 0, ease: 'power2.in', duration: 1.1 }, 0)
        .to('.hero__bottom', { yPercent: 60, autoAlpha: 0, ease: 'power2.in', duration: 1.1 }, 0)
        .to('.hero__cue', { autoAlpha: 0, duration: 0.4 }, 0)
        .fromTo('.film__bar', { scaleY: 0 }, { scaleY: 1, ease: 'power2.inOut', duration: 1.2 }, 0.1)
        .fromTo('.film__hud', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 0.6)
        .fromTo('.film__dolly', { scale: 1 }, { scale: 1.09, duration: 10 }, 0)
        .fromTo('.film__progress i', { scaleX: 0 }, { scaleX: 1, duration: 10 }, 0);

      // Chapters: in, hold, out — always in the empty bands above/below the car
      const slots = [[1.5, 3.6], [4.2, 6.3], [6.9, 9.0]];
      gsap.utils.toArray('.chapter', root.current).forEach((ch, i) => {
        const [tin, tout] = slots[i];
        const q = gsap.utils.selector(ch);
        tl.fromTo(ch, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, tin)
          .fromTo(q('.chapter__label'), { xPercent: -30, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, ease: 'power3.out', duration: 0.5 }, tin)
          .fromTo(q('.line > span'), { yPercent: 115 }, { yPercent: 0, ease: 'power3.out', duration: 0.7, stagger: 0.12 }, tin)
          .fromTo(q('.chapter__body'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, ease: 'power2.out', duration: 0.5 }, tin + 0.35)
          .to(q('.line > span'), { yPercent: -115, ease: 'power3.in', duration: 0.55, stagger: 0.08 }, tout)
          .to([q('.chapter__label'), q('.chapter__body')], { autoAlpha: 0, duration: 0.4 }, tout)
          .set(ch, { autoAlpha: 0 }, tout + 0.7);
      });

      // 9.2 → 10  Hand-off: the stage dims and a red seam opens into the next section
      tl.to('.film__fade', { opacity: 0.88, ease: 'power1.in', duration: 0.8 }, 9.2)
        .fromTo('.film__seam', { scaleX: 0 }, { scaleX: 1, ease: 'expo.inOut', duration: 0.8 }, 9.2)
        .to({}, { duration: 0.01 }, 10);

      // Ease the video toward the scroll position every frame. Seeks are only
      // issued when the previous one has landed, so fast scrolling never stalls.
      const tick = (_t, delta) => {
        const d = video.duration;
        if (!d || Number.isNaN(d)) return;
        const goal = state.target * (d - 1 / FPS);
        const k = 1 - Math.pow(1 - 0.22, delta / 16.67);
        state.current += (goal - state.current) * k;
        if (Math.abs(goal - state.current) < 0.0005) state.current = goal;
        if (!video.seeking && Math.abs(video.currentTime - state.current) > 1 / (FPS * 2)) {
          video.currentTime = state.current;
        }
        const frame = Math.round(state.current * FPS);
        if (frame !== state.lastFrame) {
          state.lastFrame = frame;
          tcRef.current.textContent = timecode(state.current);
          frameRef.current.textContent = `${pad(frame, 3)} / ${pad(Math.round(d * FPS), 3)}`;
        }
      };
      gsap.ticker.add(tick);

      // The pin is created after other triggers: put it first and re-measure.
      ScrollTrigger.sort();
      ScrollTrigger.refresh();

      return () => gsap.ticker.remove(tick);
    },
    { scope: root, dependencies: [ready, hasVideo], revertOnUpdate: true },
  );

  /* ── Static fallback: gentle parallax on the still (motion allowed) ── */
  useGSAP(
    () => {
      if (!ready || !isStatic || reduced) return;
      gsap.to('.film__dolly', {
        yPercent: 12, ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      });
    },
    { scope: root, dependencies: [ready, isStatic, reduced] },
  );

  const enter = () => scrollTo(window.innerHeight * 1.4);

  return (
    <section
      id="overview"
      ref={root}
      className={`film ${isStatic ? 'film--static' : 'film--video'}`}
      data-cursor={hasVideo ? 'Scroll' : undefined}
      aria-label="Overview"
    >
      <div className="film__stage">
        <div className="film__backdrop" style={{ backgroundImage: `url(${POSTER})` }} aria-hidden="true" />

        <div className="film__media">
          <div className="film__dolly">
            {isStatic ? (
              <img
                className="film__frame"
                src={POSTER}
                alt="Black Porsche 911 GT3 RS with a red GT3 RS side graphic, parked in a dark industrial studio lit in red"
                fetchPriority="high"
                decoding="async"
              />
            ) : (
              <video
                ref={videoRef}
                className="film__frame"
                src={media.src || undefined}
                poster={POSTER}
                muted
                playsInline
                preload="auto"
                disablePictureInPicture
                disableRemotePlayback
                aria-label="Cinematic film of the 911 GT3 RS, controlled by scrolling"
                onError={() => media.src && setFailed(true)}
              />
            )}
          </div>
        </div>

        <div className="film__vignette" aria-hidden="true" />
        <span className="film__bar film__bar--top" aria-hidden="true" />
        <span className="film__bar film__bar--bottom" aria-hidden="true" />
        <div className="film__fade" aria-hidden="true" />
        <span className="film__seam" aria-hidden="true" />

        <header className="hero">
          <div className="hero__top">
            <h1 className="hero__title">
              <span className="hero-word hero-word--top"><SplitChars text="Beyond" /></span>
              <span className="visually-hidden"> Performance</span>
            </h1>
            <div className="hero-meta">
              <p className="eyebrow"><span className="dot" />Porsche 911 GT3 RS</p>
              <p className="hero-meta__copy">A cinematic study in speed. Scroll to drive the film — forwards and back.</p>
              <Magnetic className="hero-cta-wrap">
                <button type="button" className="btn" onClick={enter}>
                  <span data-magnetic-inner>Enter the film <i aria-hidden="true">↓</i></span>
                </button>
              </Magnetic>
            </div>
          </div>

          <div className="hero__bottom" aria-hidden="true" ref={fitRef}>
            <span className="hero-word hero-word--bottom"><SplitChars text="Performance" /></span>
          </div>

          <div className="hero__cue">
            <div className="scroll-cue" aria-hidden="true">
              <span className="scroll-cue__track"><i /></span>
              <span className="scroll-cue__label">Scroll</span>
            </div>
          </div>
        </header>

        {hasVideo &&
          CHAPTERS.map((c) => (
            <article className={`chapter chapter--${c.pos}`} key={c.n}>
              <p className="chapter__label"><span>{c.n}</span>{c.tag}</p>
              <div className="chapter__row">
                <h2 className="chapter__title">
                  {c.lines.map((l) => (
                    <span className="line" key={l}><span>{l}</span></span>
                  ))}
                </h2>
                <p className="chapter__body">{c.body}</p>
              </div>
            </article>
          ))}

        {hasVideo && (
          <div className="film__hud" aria-hidden="true">
            <span className="film__hud-left"><span className="rec" />SEQ 01 — Studio Noir</span>
            <span className="film__progress"><i /></span>
            <span className="film__hud-right">
              <span>TC <b ref={tcRef}>00:00:00:00</b></span>
              <span>F <b ref={frameRef}>000 / 000</b></span>
            </span>
          </div>
        )}
      </div>

      {isStatic && (
        <div className="chapters-static">
          {CHAPTERS.map((c) => (
            <article className="chapter-static" key={c.n}>
              <p className="chapter__label"><span>{c.n}</span>{c.tag}</p>
              <h2 className="chapter__title">{c.lines.join(' ')}</h2>
              <p className="chapter__body">{c.body}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
