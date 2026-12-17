# ҚҰҚЫҚ — ҚОҒАМНЫҢ НЕГІЗІ

A cinematic educational documentary in Kazakh about the legal system of the Republic of Kazakhstan. It was made for the closing ceremony of the Тарих-құқық қоғамдастығының он күндігі (the History and Law community's ten-day event).

The whole film is generated in code: Remotion (React/TypeScript), Three.js through React Three Fiber, custom WebGL2 shaders, Python (NumPy, SciPy, OpenCV) and FFmpeg. No manual editor was used at any step.

| Deliverable | Path |
|---|---|
| Master, 1920×1080, 30 fps, H.264 High@4.1 (BT.709, 24 Mbit/s) + AAC 48 kHz 320 kbit/s | `output/QYQYQ_FINAL.mp4` |
| Review copy, 960×540 | `output/QYQYQ_PREVIEW.mp4` |
| Key art | `output/thumbnail.png` |
| One frame per scene | `output/contact-sheet.jpg` |
| Scene, cue and word timing against the narration | `output/narration-timeline.json` |
| QA findings and technical verification | `output/quality-report.md` |

## Rebuild from scratch

Requirements: Node 18+, Python 3.10+ with `numpy scipy opencv-python pillow onnxruntime librosa`, FFmpeg, and Chromium. The headless-shell path is set in `remotion.config.ts`.

```bash
npm install
npm run assets      # scene plates, collage panel extraction, upscaling, MiDaS depth maps
npm run timeline    # narration segmentation and alignment → src/timeline.generated.json
npm run audio       # original score + SFX + ducking + −16 LUFS master → public/audio/master.wav
npm run studio      # interactive preview
npm run preview     # quick half-resolution draft → out/QYQYQ_draft.mp4
npm run render      # master render + delivery encodes → output/QYQYQ_FINAL.mp4, output/QYQYQ_PREVIEW.mp4
npm run thumbnail   # output/thumbnail.png
```

`npm run assets` uses Real-ESRGAN (ncnn-vulkan, x4plus) if it can find it in `assets/work/tools`. Otherwise it falls back to Lanczos with an unsharp mask (`--skip-sr`).

## Structure

```
assets/source/        original client images and the ElevenLabs narration (renamed by content)
public/img, depth/    scene plates (numbered by storyboard) and their depth maps
public/audio/         master.wav, the final mixed soundtrack (48 kHz / 24-bit)
public/fonts/         Cormorant Garamond + Inter (SIL OFL, full Kazakh Cyrillic)
scripts/              Python pipeline: assets, alignment, timeline, audio; stills/contact-sheet tools
src/timeline.ts       scene table + transition table (reads timeline.generated.json)
src/Documentary.tsx   shot wrapper, transitions, letterbox, global grain, audio
src/scenes/           PhotoScenes (2.5D shots), Professions (triptych), City3D, Scales3D, Final
src/components/       DepthPhoto (WebGL2 parallax/DOF/page-curl shader), typography, overlays, ornament
```

## Notes

- **Narration:** the ElevenLabs track is used exactly as delivered. It is not re-timed, sped up or edited, and it starts 0.25 s into the film. All cuts and titles follow the timing in `narration-timeline.json`.
- **Music and sound:** all of it is synthesized from scratch in `scripts/make_audio.py`. No samples, loops or library music are used.
- **Licensing:**
  - Remotion is free for individuals and companies with up to 3 employees. Larger organisations need a [Remotion company license](https://www.remotion.dev/license).
  - The fonts are under the SIL Open Font License.
