import { useRef } from 'react';
import { gsap, useGSAP } from '../lib/env.js';

const TICKS = 40;

const STATS = [
  { n: '01', value: 525, from: 0, decimals: 0, unit: 'PS', label: 'Maximum power', note: 'Naturally aspirated flat-six, screaming to its limiter.' },
  { n: '02', value: 3.2, from: 9.9, decimals: 1, unit: 's', label: '0–100 km/h', note: 'Standstill to triple digits. Counted down, not up.' },
  { n: '03', value: 296, from: 0, decimals: 0, unit: 'km/h', label: 'Top speed', note: 'Where the aero work stops being theory.' },
];

const SPECS = [
  { v: '4.0 L', k: 'Flat-six, naturally aspirated' },
  { v: '9,000', k: 'rpm maximum engine speed' },
  { v: '7-speed', k: 'PDK dual-clutch' },
  { v: '860 kg', k: 'Downforce at 285 km/h' },
];

const fmt = (v, d) => v.toFixed(d);

export default function Performance({ reduced }) {
  const root = useRef(null);

  useGSAP(
    () => {
      if (reduced) return;

      // Giant outline word drifts against the scroll.
      gsap.fromTo('.perf__ghost', { xPercent: 8 }, {
        xPercent: -28, ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true },
      });

      gsap.from('.perf__head .line > span', {
        yPercent: 115, duration: 1.3, ease: 'expo.out', stagger: 0.1,
        scrollTrigger: { trigger: '.perf__head', start: 'top 80%' },
      });
      gsap.from('.perf__intro', {
        y: 30, opacity: 0, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: '.perf__head', start: 'top 75%' },
      });

      gsap.utils.toArray('.stat', root.current).forEach((row) => {
        const q = gsap.utils.selector(row);
        const numEl = q('.stat__num')[0];
        const { value, from, decimals } = row.dataset;
        const counter = { v: Number(from) };
        numEl.textContent = fmt(counter.v, Number(decimals));

        const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 78%' } });
        tl.fromTo(q('.stat__rule'), { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: 'expo.inOut' })
          .from(q('.stat__meta > *'), { y: 24, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06 }, 0.3)
          .from(q('.stat__figure'), { yPercent: 60, opacity: 0, duration: 1.3, ease: 'expo.out' }, 0.25)
          .to(counter, {
            v: Number(value), duration: 2.4, ease: 'power3.out',
            onUpdate: () => { numEl.textContent = fmt(counter.v, Number(decimals)); },
          }, 0.35)
          .to(q('.tick'), { backgroundColor: 'var(--red)', duration: 0.05, stagger: { each: 2.0 / TICKS, ease: 'power3.out' } }, 0.35)
          .from(q('.stat__note'), { opacity: 0, y: 16, duration: 1, ease: 'expo.out' }, 1);

        // Slight parallax between number and its label column.
        gsap.fromTo(q('.stat__figure'), { y: 40 }, {
          y: -40, ease: 'none',
          scrollTrigger: { trigger: row, start: 'top bottom', end: 'bottom top', scrub: true },
        });
      });

      gsap.from('.spec', {
        y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: '.perf__specs', start: 'top 85%' },
      });
    },
    { scope: root, dependencies: [reduced] },
  );

  return (
    <section id="performance" className="perf" ref={root} aria-labelledby="perf-title">
      <div className="perf__ghost" aria-hidden="true">Performance</div>

      <div className="perf__head">
        <p className="eyebrow"><span className="dot" />02 — Performance</p>
        <h2 id="perf-title" className="display perf__title">
          <span className="line"><span>Measured</span></span>
          <span className="line"><span>in <em>tenths.</em></span></span>
        </h2>
        <p className="perf__intro">
          Figures that read like a lap time. Rear-engined, naturally aspirated and completely focused on one thing.
        </p>
      </div>

      <div className="perf__stats">
        {STATS.map((s) => (
          <article className="stat" key={s.n} data-value={s.value} data-from={s.from} data-decimals={s.decimals}>
            <span className="stat__rule" aria-hidden="true" />
            <div className="stat__meta">
              <span className="stat__index">{s.n}</span>
              <h3 className="stat__label">{s.label}</h3>
            </div>
            <div className="stat__figure">
              <span className="stat__num" aria-hidden="true">{fmt(s.value, s.decimals)}</span>
              <span className="stat__unit" aria-hidden="true">{s.unit}</span>
              <span className="visually-hidden">{`${fmt(s.value, s.decimals)} ${s.unit}`}</span>
            </div>
            <div className="stat__side">
              <div className="ticks" aria-hidden="true">
                {Array.from({ length: TICKS }, (_, i) => <i className="tick" key={i} />)}
              </div>
              <p className="stat__note">{s.note}</p>
            </div>
          </article>
        ))}
      </div>

      <dl className="perf__specs">
        {SPECS.map((s) => (
          <div className="spec" key={s.k}>
            <dt>{s.v}</dt>
            <dd>{s.k}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
