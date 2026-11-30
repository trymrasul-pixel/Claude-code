# BEYOND PERFORMANCE

A cinematic, scroll-driven design concept for the Porsche 911 GT3 RS.
React + Vite, GSAP + ScrollTrigger, Lenis smooth scrolling. Ready for Netlify.

> Unofficial independent design concept. Not affiliated with Porsche.

---

## 1. Where the image and video go

Both files live in **`public/assets/`**, with these exact names:

```
beyond-performance/
└── public/
    └── assets/
        ├── porsche.jpg   ← reference image (poster, fallback, design section)
        └── porsche.mp4   ← cinematic film (scroll-scrubbed hero)
```

Vite copies everything in `public/` to the site root, so they are served as
`/assets/porsche.jpg` and `/assets/porsche.mp4`.

**Both files are already in the project**, taken from the files you attached:

- `porsche.jpg` is your image, unchanged (1376 × 768).
- `porsche.mp4` is your film re-encoded for scrubbing: the same 1280 × 720 / 24 fps
  picture, a keyframe every 4 frames so **reverse** scrolling stays smooth, no audio
  track (the film is always muted), and fast-start enabled.

### Swapping in a different video

Re-encode it the same way (needs `ffmpeg`), or reverse scrubbing will stutter:

```bash
./scripts/optimize-video.sh path/to/your-video.mp4   # writes public/assets/porsche.mp4
```

To swap the image, overwrite `public/assets/porsche.jpg`. If the car sits somewhere
very different in the frame, adjust the detail crops in
`src/components/Design.jsx` (`DETAILS` — `x`, `y` are 0–1 positions in the image).

## 2. Run locally

Requires Node 18+ (20 recommended).

```bash
cd beyond-performance
npm install
npm run dev       # http://localhost:5173
npm run build     # production build → dist/
npm run preview   # serve the production build
```

## 3. Deploy to Netlify

`netlify.toml` already holds the build command, the publish folder, cache headers
and security headers.

**Option A: from Git (recommended)**
1. Push this repository to GitHub/GitLab/Bitbucket.
2. In Netlify: *Add new site → Import an existing project →* pick the repo.
3. Set **Base directory** to `beyond-performance` (the repo holds other projects).
   Build command `npm run build` and publish directory `dist` are read from `netlify.toml`.
4. Deploy.

**Option B: drag and drop**
1. `npm install && npm run build`
2. Drag the generated **`dist/`** folder onto <https://app.netlify.com/drop>.

**Option C: Netlify CLI**
```bash
npm i -g netlify-cli
npm run build
netlify deploy --prod --dir=dist
```

## 4. What is in it

| Feature | Where |
| --- | --- |
| Cinematic loader with real download progress, shutter reveal | `src/components/Loader.jsx` |
| Full-screen hero film, pinned; `video.currentTime` follows scroll in both directions | `src/components/Film.jsx` |
| Chapter typography, timed so it never covers the car; letterbox bars; timecode HUD | `src/components/Film.jsx` |
| 525 PS / 3.2 s / 296 km/h counters (0–100 counts *down*), tachometer ticks | `src/components/Performance.jsx` |
| Velocity-skewed marquee | `src/components/Marquee.jsx` |
| Clip-path reveal plate, parallax detail crops of the reference image | `src/components/Design.jsx` |
| Magnetic buttons | `src/components/Magnetic.jsx` |
| Custom cursor (desktop, fine pointer only) | `src/components/Cursor.jsx` |
| Lenis + GSAP ticker integration | `src/lib/scroll.jsx` |
| Footer with disclaimer | `src/components/Footer.jsx` |

### How the scroll-scrubbing works

- The loader downloads the film into memory (a Blob URL) while showing real progress.
  Seeking an in-memory file is instant, which is what keeps scrubbing smooth. If the
  download takes longer than 15 s, the site streams the file instead.
- A ScrollTrigger pins the hero for 4.2 viewport heights and records scroll progress.
- Every frame, the playhead eases toward that progress. A new seek is only issued once
  the previous one has landed, so fast scrolling never queues seeks or freezes.

### Fallbacks and accessibility

- **Reduced motion** (`prefers-reduced-motion: reduce`): no Lenis, no pinning, no
  scrubbing, no cursor, no grain. The hero shows the still image, the chapters appear
  as a static row, and counters show their final values.
- **Static image fallback**: used if the video fails to load or play, and on
  Data Saver / 2G connections. The film is never downloaded in those cases.
- **Mobile / portrait**: the 16:9 film sits in a band in the middle of the screen
  over a blurred backdrop, so the car is never cropped away; type sits above and below it.
- Real headings, `aria-label`s on split text, a `<noscript>` fallback and visible focus styles.

## 5. Notes before showing clients

- The secondary spec strip (4.0 L flat-six, 9,000 rpm, 7-speed PDK, 860 kg downforce
  at 285 km/h) uses publicly quoted 992 GT3 RS figures. Check them against the official
  spec sheet for your market before presenting.
- No Porsche logos or crest are used. Keep the footer disclaimer if you publish it.
