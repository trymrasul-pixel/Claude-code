import { useRef } from 'react';
import { gsap, useGSAP, POSTER } from '../lib/env.js';

// Reference image geometry (1376 × 768) — used to frame detail crops.
const IMG_RATIO = 768 / 1376;
const PANEL_RATIO = (4 / 3) * 1.2; // parallax layer height / width (panel is 3:4, layer is 120% tall)

const DETAILS = [
  { n: '01', title: 'Swan-neck rear wing', body: 'Mounted from above to keep the underside clean — where the downforce is made.', x: 0.795, y: 0.4, zoom: 3.4 },
  { n: '02', title: 'Vented front lid', body: 'Exposed carbon, cut open to let pressure escape and keep the nose planted.', x: 0.3, y: 0.46, zoom: 3.2 },
  { n: '03', title: 'Red-lined wheels', body: 'Racing red traces the rims and calipers — the only colour the car needs.', x: 0.545, y: 0.675, zoom: 4.2 },
];

/** Position an oversized copy of the reference image so (x, y) sits in the panel centre. */
const cropStyle = ({ x, y, zoom }) => {
  const w = zoom; // image width in panel widths
  const h = zoom * IMG_RATIO; // image height in panel widths
  const left = Math.min(0, Math.max(1 - w, 0.5 - x * w));
  const top = Math.min(0, Math.max(PANEL_RATIO - h, PANEL_RATIO / 2 - y * h));
  return { width: `${w * 100}%`, left: `${left * 100}%`, top: `${(top / PANEL_RATIO) * 100}%` };
};

export default function Design({ reduced }) {
  const root = useRef(null);

  useGSAP(
    () => {
      if (reduced) return;

      gsap.from('.design__head .line > span', {
        yPercent: 115, duration: 1.3, ease: 'expo.out', stagger: 0.1,
        scrollTrigger: { trigger: '.design__head', start: 'top 80%' },
      });
      gsap.from('.design__intro', {
        y: 30, opacity: 0, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: '.design__head', start: 'top 70%' },
      });

      // Full-bleed plate: opens from a letterboxed window to the full frame.
      const plate = { trigger: '.design__plate', start: 'top bottom', end: 'top top', scrub: true };
      gsap.fromTo('.design__plate-clip', { clipPath: 'inset(16% 12% 16% 12%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: plate });
      gsap.fromTo('.design__plate img', { scale: 1.35 }, { scale: 1, ease: 'none', scrollTrigger: { ...plate } });
      gsap.fromTo('.design__plate img', { yPercent: 0 }, {
        yPercent: 8, ease: 'none',
        scrollTrigger: { trigger: '.design__plate', start: 'top top', end: 'bottom top', scrub: true },
      });
      gsap.from('.design__plate-caption > *', {
        y: 30, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: '.design__plate', start: 'top 20%' },
      });

      gsap.utils.toArray('.detail', root.current).forEach((d, i) => {
        const q = gsap.utils.selector(d);
        gsap.timeline({ scrollTrigger: { trigger: d, start: 'top 85%' } })
          .fromTo(q('.detail__frame'), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', delay: i * 0.08 })
          .from(q('.detail__frame img'), { scale: 1.3, duration: 1.8, ease: 'expo.out' }, '<0.2')
          .from(q('.detail__text > *'), { y: 24, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.06 }, '<0.3');
        gsap.fromTo(q('.detail__parallax'), { yPercent: -6 }, {
          yPercent: 6, ease: 'none',
          scrollTrigger: { trigger: d, start: 'top bottom', end: 'bottom top', scrub: true },
        });
      });
    },
    { scope: root, dependencies: [reduced] },
  );

  return (
    <section id="design" className="design" ref={root} aria-labelledby="design-title">
      <div className="design__head">
        <p className="eyebrow"><span className="dot" />03 — Design</p>
        <h2 id="design-title" className="display design__title">
          <span className="line"><span>Form follows</span></span>
          <span className="line"><span><em>downforce.</em></span></span>
        </h2>
        <p className="design__intro">
          Black paint. Exposed carbon. A single red line that tells you everything. The GT3 RS wears its function on the outside.
        </p>
      </div>

      <figure className="design__plate">
        <div className="design__plate-clip">
          <img
            src={POSTER}
            alt="Front three-quarter view of the black 911 GT3 RS: vented carbon front lid, swan-neck wing and red GT3 RS graphic"
            loading="lazy"
            decoding="async"
          />
          <div className="design__plate-shade" aria-hidden="true" />
        </div>
        <figcaption className="design__plate-caption">
          <span className="eyebrow"><span className="dot" />Reference plate</span>
          <span className="design__plate-line">Studio Noir — 911 GT3 RS</span>
        </figcaption>
      </figure>

      <div className="details">
        {DETAILS.map((d) => (
          <article className="detail" key={d.n}>
            <div className="detail__frame">
              <div className="detail__parallax">
                <img src={POSTER} alt="" loading="lazy" decoding="async" style={cropStyle(d)} />
              </div>
              <span className="detail__n" aria-hidden="true">{d.n}</span>
            </div>
            <div className="detail__text">
              <h3>{d.title}</h3>
              <p>{d.body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
