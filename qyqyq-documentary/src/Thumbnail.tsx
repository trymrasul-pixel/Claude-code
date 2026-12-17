import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { C, SANS, SERIF, fontFaceCss } from './theme';
import { HornMotif } from './components/Ornament';

// Key art: the red Constitution on the left third, title set in the
// shadow on the right. One light source, one accent colour, no effects
// that would not survive a 320 px preview.
export const Thumbnail: React.FC = () => (
  <AbsoluteFill style={{ background: C.midnight }}>
    <style>{fontFaceCss}</style>
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Img
        src={staticFile('img/03_constitution.jpg')}
        style={{
          position: 'absolute', height: 1180, width: 'auto', left: -330, top: -40,
          filter: 'saturate(1.05) contrast(1.06) brightness(0.96)',
        }}
      />
    </AbsoluteFill>
    {/* fall-off into the title field */}
    <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(7,20,38,0) 28%, rgba(7,20,38,0.82) 46%, rgba(7,20,38,0.97) 56%, #071426 70%)' }} />
    <AbsoluteFill style={{ background: 'radial-gradient(120% 90% at 22% 45%, rgba(0,0,0,0) 45%, rgba(4,11,22,0.65) 100%)' }} />

    <div style={{ position: 'absolute', left: 1080, top: 300, width: 760 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 22, marginBottom: 34 }}>
        <div style={{ width: 64, height: 1.5, background: C.gold }} />
        <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 22, letterSpacing: '0.32em', color: C.gold }}>
          ДЕРЕКТІ ФИЛЬМ
        </div>
      </div>
      <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 196, lineHeight: 0.86, color: C.ivory, letterSpacing: '0.01em' }}>
        ҚҰҚЫҚ
      </div>
      <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 76, lineHeight: 1.05, color: C.gold, marginTop: 18 }}>
        — қоғамның негізі
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 400, fontSize: 25, lineHeight: 1.5, color: 'rgba(245,242,234,0.72)', marginTop: 46, letterSpacing: '0.04em', maxWidth: 600 }}>
        Қазақстан Республикасының құқықтық жүйесі
      </div>
    </div>

    <div style={{ position: 'absolute', right: 80, bottom: 64, opacity: 0.55 }}>
      <HornMotif size={92} color={C.gold} strokeWidth={2} />
    </div>
    <div style={{ position: 'absolute', left: 1080, bottom: 82, fontFamily: SANS, fontSize: 17, letterSpacing: '0.28em', color: 'rgba(212,175,103,0.75)' }}>
      ТАРИХ-ҚҰҚЫҚ ҚОҒАМДАСТЫҒЫНЫҢ ОН КҮНДІГІ
    </div>
  </AbsoluteFill>
);
