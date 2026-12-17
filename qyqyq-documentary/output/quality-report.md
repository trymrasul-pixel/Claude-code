# Quality report: ҚҰҚЫҚ — ҚОҒАМНЫҢ НЕГІЗІ

Verification date: 2026-12-17. File checked: `output/QYQYQ_FINAL.mp4`.

## 1. Before the screening: one item for the client to confirm by ear

The ElevenLabs narration contains **one more spoken sentence than the script provided**.

| Narration time | What is heard | How the film uses it |
|---|---|---|
| 75.24–79.05 s | Тарих-құқық қоғамдастығының он күндігі осымен аяқталды. | Line 1 of the closing card, revealed word by word |
| 79.72–84.10 s | Matched to "Тыңдап, атсалысқандарыңызға үлкен рақмет!" | Line 2 of the closing card (gold italic) |
| 84.55–87.36 s | **A short closing phrase that is not in the reference script** | No new text shown. The full closing card stays on screen while it plays. |

No Kazakh speech recogniser was reachable from the production environment, so this match was made by acoustic analysis (§4), not by transcription. If the 79.7 s sentence turns out to be different, only one value in `scripts/build_timeline.py` (the PHRASES table) needs changing. Then run `npm run timeline && npm run render`.

The narration audio itself was **not** sped up, slowed down, cut or edited.

## 2. Technical verification of the delivered file

| Check | Result | Status |
|---|---|---|
| Container / codecs | MP4, H.264 High@4.1 + AAC-LC | ✅ |
| Resolution / frame rate | 1920×1080, 16:9, 30 fps (constant) | ✅ |
| Frames / duration | 2778 frames, 92.608 s | ✅ (narration 87.56 s + 0.25 s lead-in + ~5 s hold) |
| Colour | yuv420p, BT.709, limited (TV) range, so projector PCs won't crush contrast | ✅ |
| Video bitrate | 24.5 Mbit/s (capped), file size 284 MB | ✅ |
| Audio | AAC 48 kHz stereo, 320 kbit/s | ✅ |
| Integrated loudness (EBU R128) | **−16.0 LUFS** (target −16) | ✅ |
| True peak | **−1.5 dBTP** (limit ≤ −1) | ✅ |
| Loudness range | 2.9 LU (intelligible speech on any PA) | ✅ |
| Black frames (`blackdetect`, pix_th 0.05) | none; the only near-black is the intended fade on the last frames (last frame mean luma 9/255) | ✅ |
| Frozen frames (`freezedetect`, > 1.5 s) | none, including the closing card | ✅ |
| Decode errors (full decode pass) | 0 | ✅ |
| Closing message in rendered pixels | Both lines fully on screen from 84.1 s to 92.0 s, then a fade to black | ✅ |
| Master vs delivery colour parity | mean RGB difference < 0.4 / 255 | ✅ |

A 39 Mbit/s full-range master render (`out/master/`, not delivered) is kept for any future re-encode.

## 3. Review rounds and corrections

The brief asked for a seven-role review. Three review passes covered all seven roles:

- **Kazakh Language Editor + Legal Content Reviewer:** an independent agent checked every on-screen string, its Unicode code points and the narration script.
- **Creative Director + Motion Designer + Visual Inspector:** an independent agent reviewed a one-frame-per-second sheet of the preview, then each claim was re-checked at full resolution.
- **Technical Director + Audio Engineer:** the measured checks in §2, run on the delivered file.

### Language and legal content
- Every letter is in the Cyrillic block. The Kazakh-specific letters (Ә Ғ Қ Ң Ө Ұ Ү Һ І) are the correct code points, with no Russian or Latin look-alikes.
- The legal terms are the standard Kazakh ones.
- **No dates, article numbers or legal quotations appear anywhere on screen.**
- "ЖАҢА КОНСТИТУЦИЯ" is grounded in the client's own narration ("Жаңа Конституцияның маңызын түсіну…"). It is not an editorial claim.
- **Fixed:** the profession label "МАМАН" (vague) became **"КӘСІПКЕР"**, matching the image of a businessman.
- **Kept on purpose:** the reviewer suggested adding "әділетті" to the opening title and rewording keywords. These titles are mandated by the client's storyboard (ҚҰҚЫҚ — ҚОҒАМНЫҢ НЕГІЗІ, ҚАМҚОРЛЫҚ / ЖАУАПКЕРШІЛІК, ҚҰҚЫҚТЫҚ МӘДЕНИЕТ), so they were kept verbatim.

### Visual and motion
| Finding | Action |
|---|---|
| **Scene 12 3D city (law-themed!):** a car queued *on* the zebra crossing and another drove through it while pedestrians crossed, because of a queue-ordering bug | **Fixed.** Cars now stop behind the stop line. A numerical simulation over every frame shows **zero** car/pedestrian conflicts once the walk signal is green. |
| Scene 12: the ivory blocks were close to clipping, and a dark void sat at the end of the boulevard | **Fixed.** Exposure is 0.86 and the sky/fog is a dusk tone. |
| Scene 11 → 12: a keyword fragment was visible during the gold wipe | **Fixed.** The keyword rhythm is tighter and the text exits as the wipe starts. |
| Scene 13: the dimmed keyword had weak contrast over a white shirt | **Fixed.** Stronger scrim; earlier keywords dim less. |
| Scene 15: a half-cropped officer's cap at the right edge | **Fixed.** The camera starts tighter. |
| Scene 17: the title underline crowded the letterbox | **Fixed.** Raised 32 px. |
| Scene 18: the first closing words sat over the bright sunset sky | **Fixed.** A soft shade sits under the words and the plate recedes earlier. |
| Scene 07: profession captions were small for a projector | **Fixed.** 27 → 34 px. |
| Thumbnail: the subtitle touched the book's gold lettering | **Fixed.** The fall-off was moved 6 % left. |
| "Keywords ~22 px" / "flag is static" / "end card jumps position" | **Rejected after full-resolution check.** These came from reading 384 px tiles. Keywords are 56–96 px at 1080p, the flag has an animated cloth ripple, and the closing line keeps the same position. |
| "End card is too long" | **Kept.** Its length follows the client's narration, which runs to 87.4 s, plus the requested ~5 s hold. |

## 4. How the narration was synchronised

1. **Pause detection:** FFmpeg `silencedetect` (−38 dB, 0.18 s) gave 29 speech segments.
2. **Syllable-nucleus detection:** band-pass energy peaks were fitted to the reference script by dynamic programming over syllable counts. Kazakh vowels are counted from the text.
3. **Verification:** an eSpeak-NG Kazakh voice was rendered for each candidate phrase and compared to the narration with MFCC-DTW (aeneas-style). Pitch-fall (pYIN) analysis confirmed the sentence ends.
4. **Timing:** scene cuts land on sentence boundaries. Titles and keywords land on the word that names them; per-word times come from a syllable clock inside each segment. Everything is exported in `narration-timeline.json`.

## 5. Assets

| Asset | Treatment |
|---|---|
| 12 full-resolution client images (1672×941) | Lanczos 1.72× + unsharp, to 2880×1620 |
| 6-panel collage | Panels cut on the detected separators (the separators themselves removed), then **Real-ESRGAN x4plus** → 2400 px wide (Akorda, courtroom, book & handcuffs, students, Astana sunset; the scales panel was used only as reference for the 3D model) |
| Profession cards (scene 07) | Crops from the citizens plate and the factory plate. The client supplied no separate profession photos. |
| Depth maps for 2.5D parallax | MiDaS v2.1 (ONNX, CPU), smoothed edge-aware so faces and text don't warp |

Fit and framing:
- No image is ever stretched. Every plate is fitted by cover-scale and framed by its camera move.
- The red Constitution book is preserved exactly; it is the only burgundy in the palette.
- Scenes 12 (city) and 14 (scales) are original procedural Three.js builds, as the storyboard requested.

## 6. Sound

Everything is original and synthesized in `scripts/make_audio.py`; there are no samples, loops or library music.
- **Score:** strings, modal piano, dombra-style strums in fourths (6/8 accent cell), restrained membrane drums and timpani, and convolution reverb.
- **Structure:** the chords follow the scene cuts, and the leitmotif returns at the finale, resolving to D major.
- **SFX:** wind, city air with passing cars and crossing-signal ticks, page flutter and turn, pen on paper, an industrial bed, a warm room tone for the family scenes, one gavel knock in the courtroom, transition whooshes and soft swells under chapter titles.
- **Mix:**
  - Side-chain ducking under the voice: music −9.5 dB, SFX −4 dB.
  - High-pass filters remove sub-bass rumble.
  - Two-pass loudnorm, then a limiter.

## 7. Licensing

- **Remotion** is free for individuals and companies with ≤ 3 employees. A larger organisation needs a Remotion company license: https://www.remotion.dev/license
- **Fonts:** Cormorant Garamond and Inter, both SIL Open Font License 1.1. Both were verified for full Kazakh Cyrillic coverage.
- **Images and narration** are the client's supplied materials.
