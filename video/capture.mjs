// Records the site frame by frame on a fake clock (so every frame is exact,
// however slow the machine), on a desktop and a phone viewport, then composites
// both into one vertical 1080x1920 "Desktop + Mobile build" reel with ffmpeg.
//
//   npm run video                 -> video/roselle-desktop-mobile-reel.mp4
//   node video/capture.mjs --only=desktop|mobile|compose|encode
//
// Needs Playwright (with Chromium) and ffmpeg on the PATH.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const FRAMES = path.join(here, 'frames');
const FPS = 30;
const DURATION = Number(process.env.DURATION || 30);
const PORT = Number(process.env.PORT || 5181);
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const only = args.only;

const LAUNCH = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars'] };
const DEVICES = {
  desktop: { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true },
};

// Scroll keyframes: [time, anchor expression]. Anchors come from the page.
// Between keyframes the scroll eases in and out; equal values hold.
function keyframes(A) {
  const lerp = (a, b, t) => a + (b - a) * t;
  const ins = (p) => lerp(A.insideStart, A.insideEnd, p);
  const sw = (p) => lerp(A.swirlStart, A.swirlEnd, p);
  const sh = (p) => lerp(A.shopStart, A.shopEnd, p);
  return [
    [0, 0], [5.2, 0],
    [6.0, ins(0)],
    [7.3, ins(0.12)], [8.1, ins(0.25)], [9.3, ins(0.36)], [10.1, ins(0.5)], [11.3, ins(0.61)], [12.1, ins(0.75)], [13.2, ins(0.86)], [13.6, ins(1)],
    [14.5, sw(0)], [16.6, sw(0.82)], [17.1, sw(1)],
    [17.9, A.muse], [19.4, A.muse],
    [20.1, sh(0)], [22.5, sh(1)],
    [23.3, A.reels], [24.8, A.reels],
    [25.5, A.finder], [27.4, A.finder],
    [28.2, A.edit], [DURATION, A.edit],
  ];
}
const ACTIONS = [
  [4.0, 'heroNext'], [4.75, 'heroNext'],
  [23.9, 'reelsNext'],
  [26.0, 'finderShade:3'], [26.6, 'finderSkin:4'], [27.0, 'finderShade:5'],
  [28.8, 'editShow:1'],
];

const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function scrollAt(kf, t) {
  for (let i = 0; i < kf.length - 1; i++) {
    const [t0, y0] = kf[i], [t1, y1] = kf[i + 1];
    if (t >= t0 && t <= t1) return y0 + (y1 - y0) * easeIO((t - t0) / Math.max(1e-6, t1 - t0));
  }
  return kf[kf.length - 1][1];
}

async function record(name) {
  const dir = path.join(FRAMES, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch(LAUNCH);
  const ctx = await browser.newContext(DEVICES[name]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`[${name}] page error:`, e.message));
  await page.clock.install({ time: new Date('2026-11-27T10:00:00') });
  await page.clock.pauseAt(new Date('2026-11-27T10:00:01'));
  await page.goto(`http://localhost:${PORT}/index.html?capture`);
  // let the boot (fonts, snapshots) run without starting the preloader clock too early
  for (let i = 0; i < 200; i++) {
    if (await page.evaluate(() => !!(window.__roselle && window.__roselle.booted))) break;
    await page.clock.runFor(16);
    await page.waitForTimeout(20);
  }
  const A = await page.evaluate(() => window.__roselle.anchors());
  const kf = keyframes(A);
  console.log(`[${name}] anchors`, JSON.stringify(A));
  const total = Math.round(DURATION * FPS);
  const dt = 1000 / FPS;
  let ai = 0;
  const t0 = Date.now();
  for (let f = 0; f < total; f++) {
    const t = f / FPS;
    while (ai < ACTIONS.length && ACTIONS[ai][0] <= t) {
      const [, act] = ACTIONS[ai++];
      const [fn, v] = act.split(':');
      await page.evaluate(([fn, v]) => {
        const R = window.__roselle;
        if (fn === 'finderShade') R.finder.setShade(+v);
        else if (fn === 'finderSkin') R.finder.setSkin(+v);
        else if (fn === 'editShow') R.editShow(+v);
        else R[fn]();
      }, [fn, v]);
    }
    await page.evaluate((y) => window.__roselle.scrollTo(y), scrollAt(kf, t));
    await page.clock.runFor(dt);
    // CSS animations follow the fake clock too
    await page.evaluate(([ms, step]) => {
      for (const a of document.getAnimations()) {
        a.pause();
        if (a instanceof CSSAnimation) a.currentTime = ms;
        else a.currentTime = (a.currentTime || 0) + step;
      }
    }, [t * 1000 + dt, dt]);
    await page.screenshot({ path: path.join(dir, `${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
    if (f % 60 === 0) console.log(`[${name}] frame ${f}/${total}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  await browser.close();
}

async function compose() {
  const dir = path.join(FRAMES, 'reel');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch(LAUNCH);
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto(`http://localhost:${PORT}/video/showcase.html`);
  await page.evaluate(() => document.fonts.ready);
  const total = fs.readdirSync(path.join(FRAMES, 'desktop')).filter((f) => f.endsWith('.jpg')).length;
  for (let f = 0; f < total; f++) {
    const n = String(f).padStart(5, '0');
    await page.evaluate(([t, d, m]) => window.setFrame(t, d, m), [f / FPS, `/video/frames/desktop/${n}.jpg`, `/video/frames/mobile/${n}.jpg`]);
    await page.screenshot({ path: path.join(dir, `${n}.jpg`), type: 'jpeg', quality: 94 });
    if (f % 90 === 0) console.log(`[reel] frame ${f}/${total}`);
  }
  await browser.close();
}

function encode() {
  const enc = (src, out, extra = []) => {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(FRAMES, src, '%05d.jpg'), ...extra,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: 'inherit' });
    console.log('wrote', out);
  };
  enc('reel', path.join(here, 'roselle-desktop-mobile-reel.mp4'));
  enc('desktop', path.join(here, 'roselle-desktop.mp4'));
  enc('mobile', path.join(here, 'roselle-mobile.mp4'), ['-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2']);
}

const server = await serve(PORT);
try {
  if (!only || only === 'capture') await Promise.all([record('desktop'), record('mobile')]);
  else if (only === 'desktop' || only === 'mobile') await record(only);
  if (!only || only === 'compose') await compose();
  if (!only || only === 'encode') encode();
} finally {
  server.close();
}
