# Уақыт саяхаты — 2.5D cinematic edition

Educational short (6th grade, Kazakh narration, 97.33 s, 1920×1080, 30 fps, H.264) built from 20 still images
arranged in historical order. Motion is 2.5D camera projection, not character animation:

1. `tools/prep.py` — per image: Depth Anything V2 (small) depth map, BiRefNet portrait mask of the teacher,
   a background plate with the figure removed (mirror fill) and a filled background depth map.
2. `src/layer25d.js` — three.js: the background is a depth-displaced mesh seen by a moving perspective camera;
   the teacher is a rigid, undeformed plane at her own depth (uniform ±0.35 % "breath" scale only, so her face
   is never warped). Shader regions animate flags, fire, water, foliage, the portal ring and the sky.
3. `src/shots.js` — the edit decision list locked to the narration timing: camera keys, effect regions,
   grade, titles and transitions (dissolve, sand, light bloom, whip pan, ink edge, smoke, portal).
4. `src/post.js` — WebGL2 transitions, bloom/halation, god rays, grade, grain, vignette.
5. `src/text.js` — titles (Montserrat + PT Serif, full Kazakh glyph coverage), never placed over faces.
6. `tools/audio.py` — synthesized score (dombra, kobyz-like bowed line, ney, drums, throat drone) and SFX
   (wind, hooves, caravan bells, crowd, fire); ducked under the narration, which is mixed at unity gain.

Source images, narration and rendered output live in `assets/` and `out/` and are not committed.

```
python3 tools/prep.py <image-name>      # once per image (writes assets/prep/)
node render.js stills out/stills 12.5   # spot-check frames
./render_all.sh 3                       # picture, 3 parallel workers
./finalize.sh                           # soundtrack + mux -> out/Uaqyt_sayahaty_2_5D_1080p.mp4
```
