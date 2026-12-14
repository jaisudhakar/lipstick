// Render every shade once into still images (used by the swatch cards, muse
// portraits, reels and the edit). The real 3D lipstick, no product photos.
import * as THREE from 'three';
import { createLipstick, makeEnvironment } from './lipstick.js';

export function addStudioLights(scene) {
  const key = new THREE.DirectionalLight('#fff1ea', 2.4);
  key.position.set(-3, 5, 6);
  const rim = new THREE.DirectionalLight('#ff8aa6', 2.2);
  rim.position.set(5, 2, -4);
  const fill = new THREE.DirectionalLight('#ffd2c0', 0.7);
  fill.position.set(4, -2, 5);
  scene.add(key, rim, fill, new THREE.AmbientLight('#ff9fb0', 0.25));
}

export function renderSnapshots(shades) {
  const W = 360, H = 680;
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(renderer);
  scene.environmentIntensity = 0.55;
  addStudioLights(scene);
  const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 100);

  const out = { card: [], stand: [] };
  const L = createLipstick(shades[0]);
  scene.add(L.root);

  for (const s of shades) {
    L.setShade(s);
    // Card: bullet up, cap floating above it
    L.setTwist(1);
    L.cap.visible = true;
    L.cap.position.set(0.04, 1.215 + 1.95, 0.0);
    L.cap.rotation.set(0.12, 0, -0.16);
    L.root.rotation.set(0.05, -0.38, 0.0);
    L.root.position.set(0, -0.2, 0);
    cam.position.set(0, 1.4, 12.4);
    cam.lookAt(0, 0.62, 0);
    renderer.render(scene, cam);
    out.card.push(trim(canvas));

    // Stand: uncapped, upright, three-quarter view for pedestals
    L.cap.visible = false;
    L.root.rotation.set(0.0, -0.42, 0);
    L.root.position.set(0, 0, 0);
    cam.position.set(0, 2.6, 10.2);
    cam.lookAt(0, 0.05, 0);
    renderer.render(scene, cam);
    out.stand.push(trim(canvas));
  }
  L.cap.visible = true;
  renderer.dispose();
  renderer.forceContextLoss && renderer.forceContextLoss();
  return out;
}

// Crop the transparent margins so images sit exactly on whatever they stand on.
function trim(src) {
  const w = src.width, h = src.height;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(src, 0, 0);
  const d = g.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  if (x1 <= x0 || y1 <= y0) return src.toDataURL('image/png');
  const pad = 2;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
  x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const o = document.createElement('canvas');
  o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
  o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return o.toDataURL('image/png');
}
