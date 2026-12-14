# Roselle Lip Lab · 3D lipstick site (HTML version)

A scroll-driven 3D concept site for **Roselle**, a made-up lipstick label, built in **plain HTML, CSS and JavaScript** with Three.js, GSAP ScrollTrigger and Lenis. It follows the section plan and prompts in [`alagappan567/lipstick-3d-site-notes`](https://github.com/alagappan567/lipstick-3d-site-notes). That repo has notes and screenshots only, so everything here is built from scratch.

▶ **Showcase reel (desktop + mobile, 1080×1920):** [`video/roselle-desktop-mobile-reel.mp4`](video/roselle-desktop-mobile-reel.mp4)
Separate screen recordings: [`video/roselle-desktop.mp4`](video/roselle-desktop.mp4) · [`video/roselle-mobile.mp4`](video/roselle-mobile.mp4)

## Run it

No build is needed to view it. `assets/app.js` is already bundled as a classic script, so you can **double-click `index.html`** and it works from `file://`.

For a local server:

```bash
npm install
npm run serve        # http://localhost:5173
```

## Sections

| # | Section | What moves |
|---|---------|------------|
| 1 | **Preloader** | Coded liquid: lipstick floods the screen, the logo surfaces, arches push up and drain it away, and the logo flies into the nav |
| 2 | **Sale hero** | Its own WebGL scene (renders only while on screen): pedestals, BLACK FRIDAY light boxes, the main lipstick uncapped, other shades fanned out, prev/next cycles the shade |
| 3 | **Inside** (pinned, 4 chapters) | One fixed 3D canvas. The lipstick blends between poses: the cap lifts, the bullet twists up, ingredients orbit, matte turns to gloss. Hotspot labels and leader lines follow the 3D parts, and chapter tabs show progress rings |
| 4 | **Ribbon swirl** | A glossy ribbon tube along a spiral pours from the top down as you scroll (draw range), with an instanced petal tornado |
| 5 | **Muse arc** | A ring of 10 cards seen from inside. It drifts, pauses on hover, and can be dragged or flicked. Text runs along a curve underneath |
| 7 | **Swatch bar** | Pinned horizontal carousel. Cards tilt toward the pointer, hovering paints a swatch, and `+` adds to the bag (live count in the nav) |
| 8 | **Lip reels** | 9:16 coverflow that drifts, pauses on hover, and can be dragged. Prev, pause and next controls |
| 9 | **Reel viewer** | Tap the centre reel: stories-style full screen with progress bars. Tap the sides to skip, hold to pause, swipe down or press Esc to close |
| 10 | **Shade finder** | SVG lip try-on (skin, pores, creases, gloss) with 6 skin tones × 8 shades. Colours tween smoothly. "See it in 3D" jumps back to the hero shade |
| 11 | **The edit** | "Top 7" still life built in container-query units, with lipsticks on pedestals and a hover card |

The muse film (section 6 in the notes) is left out because it needs real video footage.

### How it works

- **The lipstick is code, not a model.** It is built from lathed profiles (case, gold bands, sleeve, bevelled bullet, cap) with `open` and `twist` values. Each shade is just a colour set. See `src/lipstick.js`.
- **No photos.** Every lipstick image in the cards, reels and edit is rendered from the same 3D model at load (`src/snapshots.js`). The lips are layered SVG (`src/art.js`).
- **Scroll is the timeline.** ScrollTrigger writes 0–1 numbers (`inside`, `swirlIn`, `swirl`) and both the 3D scene and the DOM read them every frame (`src/story.js`, `src/main.js`).
- **Mobile** gets its own poses, camera and layout (`< 820px`).

## Project layout

```
index.html          page markup
css/style.css       all styles (desktop + mobile)
src/                ES-module sources
  main.js           boot, scroll triggers, nav, HUD, Inside chapters
  lipstick.js       procedural lipstick, pedestal, petals
  hero.js           sale hero scene
  story.js          fixed story scene: poses, ingredients, ribbon, petals
  sections.js       muse arc, swatch bar, reels + viewer, finder, edit
  preloader.js      liquid intro
  snapshots.js      renders every shade to images
  art.js            SVG lips, swatch, props
  data.js           shades, chapters, muses, reels
assets/app.js       bundled build (npm run build)
fonts/              Bodoni Moda, Inter, JetBrains Mono (OFL, via Fontsource)
video/              showcase reel + the recorder that made it
```

Edit `src/` and then run `npm run build`, or `npm run watch` while working.

## Re-recording the video

```bash
npm install
npm run video
```

`video/capture.mjs` drives the page on Playwright's fake clock, so every frame is exact even on a slow machine. It records a 1600×900 desktop pass and a 390×844 phone pass, composites them in `video/showcase.html` (tags, "Desktop + Mobile build" pill, browser and phone frames), then encodes with ffmpeg. You need Playwright's Chromium and `ffmpeg` installed.
