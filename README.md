# FRAME ZERO - Ayushman Singh portfolio

A cinematic, scroll-driven portfolio built as a **3D video-editing timeline**.
Scroll = move the playhead through a short film. Vite + vanilla JS + Three.js
+ custom GLSL + GSAP/ScrollTrigger + Lenis.

## Project structure

```
portfoilio-website/
├── index.html                 # markup, SEO/OG tags, importmap, loader, HUD, cinema
├── vite.config.js             # base './' + three/addons alias
├── package.json
├── video1..5.mp4              # your existing clips (REUSED from the repo root)
├── your-image.png             # your photo (REUSED in the 3D monitor)
├── public/
│   ├── works.json             # <-- ADD NEW WORKS HERE
│   └── favicon.svg
├── scripts/
│   ├── copy-media.mjs         # copies root media into dist/ after build
│   └── compress-videos.sh     # ffmpeg: 8-14 MB clips -> ~2-4 MB
└── src/
    ├── main.js                # orchestration: loader, scroll, HUD, form, cinema
    ├── styles.css             # dark cinematic UI, HUD, cursor, layout
    ├── config.js              # <-- colours, text, roles, counters, socials, endpoint
    ├── shaders/shaders.js     # post (grain/CA), wipe, duotone, liquid, particles
    ├── three/
    │   ├── Stage.js           # renderer, composer (bloom), hero/about/services chapters
    │   └── reel.js            # Works "Screening Room": curved video film-strip
    └── ui/
        ├── cursor.js          # camera-viewfinder cursor (PLAY / DRAG)
        ├── hud.js             # timecode, loader, scramble, magnetic, counters
        ├── lab.js             # 6 code-driven motion-graphics loops
        ├── confetti.js        # export-complete burst
        └── audio.js           # optional ambient score + UI clicks (off by default)
```

> This repo is a **Vite project** at the root. The old single-file `index.html`
> is replaced by the FRAME ZERO build entry in this branch.

## Setup & run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # vite build + copy root videos/png into dist/
npm run preview    # serve the production build locally
```

## How to add a new video to Works

Open **`public/works.json`** and append one object - no code changes:

```json
{
  "id": "w6",
  "title": "Your New Piece",
  "category": "REELS",
  "year": "2026",
  "client": "Client name",
  "role": "Edit - Color",
  "src": "./video6.mp4",
  "poster": "./your-image.png",
  "description": "One line about it."
}
```

- Put `video6.mp4` at the **repo root** (same level as `video1.mp4`) and the
  build will copy it into `dist/`. Or drop it in `public/` and use `./video6.mp4`.
- `category` must be one of **REELS - MOTION GRAPHICS - GRAPHICS - WEB** (these
  power the filter chips). The gallery, chips and the accessible fallback list
  all rebuild from this file automatically.

## Compress your videos (~2-4 MB)

Your current clips are 8-14 MB. From the repo root:

```bash
mkdir -p raw && cp ~/Downloads/video*.mp4 raw/
bash scripts/compress-videos.sh          # writes video1.mp4 + video1.webm + posters
```

Single manual command:

```bash
ffmpeg -i raw/video1.mp4 -c:v libx264 -preset slow -crf 23 -profile:v high \
  -pix_fmt yuv420p -movflags +faststart -vf "scale='min(1080,iw)':-2" -an video1.mp4
ffmpeg -i raw/video1.mp4 -c:v libvpx-vp9 -crf 34 -b:v 0 -row-mt 1 \
  -deadline good -cpu-used 2 -vf "scale='min(1080,iw)':-2" -an video1.webm
```

## How to change colours & text

- **Colours** - two places (CSS can't feed WebGL):
  1. `src/styles.css` -> `:root` (`--bg`, `--neon`, `--rec`).
  2. `src/config.js` -> `COLORS` (the same values for the 3D scene).
- **Name / rotator roles / counters / socials / photo path / Formspree ID**
  -> all in `src/config.js`.
- **Scene copy** (About sentences, service tracks, section headings) -> `index.html`.

## Motion Lab

Six loops run live: kinetic type, logo reveal with particles, shape morph,
glitch/RGB pack, 3D camera fly-through, audio visualizer. Replace a loop with a
real render by setting its `video` field in `src/config.js`:

```js
{ id: 'lab1', title: 'KINETIC TYPE', type: 'typography', fps: '25',
  video: './lab-kinetic.mp4' },   // now renders your mp4 instead
```

## Deploy

**GitHub Pages** (already wired via `.github/workflows/deploy-pages.yml`):
push to `main`, then set **Settings -> Pages -> Source = GitHub Actions**. The
relative `base` means it works at `https://<user>.github.io/portfoilio-website/`.

**Vercel / Netlify**: build command `npm run build`, output directory `dist`.

---

### Accessibility & SEO

- Semantic landmarks, keyboard-focusable nav/chips/cinema, visible focus ring,
  `Esc` closes the player, hidden real work list for screen readers/crawlers.
- Title, meta description, canonical and Open Graph / Twitter tags in `index.html`.

> Replace the placeholder links in `src/config.js` (`socials`) and confirm the
> canonical/OG URLs in `index.html` before going live.
