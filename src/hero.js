// Sale hero: a spot-lit room with two glowing BLACK FRIDAY light boxes, a stack
// of round pedestals, the main lipstick in the middle and the other shades
// fanned out on both sides. A separate small WebGL scene that only renders while
// it is on screen.
import * as THREE from 'three';
import gsap from 'gsap';
import { createLipstick, createPedestal, makeEnvironment } from './lipstick.js';
import { addStudioLights } from './snapshots.js';
import { SHADES, salePrice } from './data.js';

function lightBoxTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 640;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 256, 0);
  gr.addColorStop(0, '#fff8e6'); gr.addColorStop(0.5, '#fffdf4'); gr.addColorStop(1, '#fff3d8');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 640);
  g.save();
  g.translate(128, 320); g.rotate(Math.PI / 2);
  g.fillStyle = '#c9a98d';
  g.font = '700 92px "Bodoni Moda", Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('BLACK', 0, -48);
  g.fillStyle = '#dcc0a6';
  g.fillText('FRIDAY', 0, 52);
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createHero(canvas, { onShade } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(renderer);
  scene.environmentIntensity = 0.55;
  addStudioLights(scene);
  const spot = new THREE.SpotLight('#ffd9cf', 40, 30, 0.5, 0.6);
  spot.position.set(0, 9, 6);
  spot.target.position.set(0, -1, 0);
  scene.add(spot, spot.target);

  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const world = new THREE.Group();
  scene.add(world);

  // Light boxes with a dark frame
  const tex = lightBoxTexture();
  const boxes = [];
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.55, 0.12), new THREE.MeshStandardMaterial({ color: '#2a0408', roughness: 0.5 }));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 3.36), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    face.position.z = 0.065;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.4), new THREE.MeshBasicMaterial({ color: '#ffb09a', transparent: true, opacity: 0.14, depthWrite: false }));
    glow.position.z = -0.1;
    glow.visible = false;
    g.add(glow, frame, face);
    g.userData.side = side;
    boxes.push(g);
    world.add(g);
  }

  const pedestal = createPedestal();
  world.add(pedestal);

  let idx = 0;
  const main = createLipstick(SHADES[idx]);
  main.setTwist(1);
  main.cap.visible = false;
  world.add(main.root);
  // the main cap floats up by the headline
  const floatCap = createLipstick(SHADES[idx], { logo: false });
  floatCap.body.children.forEach((c) => { if (c !== floatCap.cap) c.visible = false; });
  world.add(floatCap.root);

  const fanSlots = [
    { x: -1.9, y: -0.25, z: 0.9, rz: 0.06, ry: 0.4 },
    { x: 1.95, y: -0.2, z: 0.7, rz: -0.08, ry: -0.3 },
    { x: -3.55, y: -0.6, z: -0.2, rz: 0.12, ry: 0.2 },
    { x: 3.5, y: -0.35, z: -0.4, rz: -0.32, ry: -0.5 },
    { x: -5.4, y: -1.1, z: -0.3, rz: -0.02, ry: 0.1 },
    { x: 5.35, y: -0.9, z: -0.6, rz: -0.6, ry: -0.2 },
  ];
  const fan = fanSlots.map((slot, i) => {
    const L = createLipstick(SHADES[(i + 1) % SHADES.length]);
    L.slot = slot;
    world.add(L.root);
    return L;
  });

  let mobile = false;
  function layout() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    mobile = w < 820;
    if (mobile) {
      cam.fov = 40;
      cam.position.set(0, 0.9, 14.5);
      cam.lookAt(0, -0.2, 0);
    } else {
      cam.fov = 30;
      cam.position.set(0, 1.25, 12.2);
      cam.lookAt(0, 0.05, 0);
    }
    cam.updateProjectionMatrix();
    const sx = mobile ? 0.48 : 1;
    boxes.forEach((b) => {
      b.position.set(b.userData.side * (mobile ? 1.55 : 2.62), mobile ? 0.9 : -0.05, mobile ? -3.2 : -2.3);
      b.scale.setScalar(mobile ? 0.82 : 1);
    });
    pedestal.position.set(0, mobile ? -2.15 : -2.2, 0.6);
    pedestal.scale.setScalar(mobile ? 0.8 : 1);
    main.root.position.set(0, mobile ? -0.55 : -0.62, 0.6);
    main.root.scale.setScalar(mobile ? 1.0 : 1.06);
    fan.forEach((L, i) => {
      const s = L.slot;
      L.base = { x: s.x * sx, y: s.y + (mobile ? 0.5 + (i > 1 ? -0.2 : 0) : 0), z: s.z - (mobile ? 0.8 : 0) };
      L.root.scale.setScalar(mobile ? 0.62 : 0.9);
      L.root.visible = !mobile || i < 2;
      if (mobile && i >= 2) L.base.y += 2.6 * (i === 2 ? 1 : 0.92), L.base.x *= 0.82;
    });
  }

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', (e) => {
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
  });

  let active = true;
  new IntersectionObserver((es) => { active = es[0].isIntersecting; }, { threshold: 0 }).observe(canvas);

  const intro = { t: 0 };
  const spin = { r: 0, s: 1 };

  function setIdx(n) {
    idx = (n + SHADES.length) % SHADES.length;
    const s = SHADES[idx];
    gsap.timeline()
      .to(spin, { s: 0.88, duration: 0.18, ease: 'power2.in' })
      .add(() => {
        main.setShade(s); floatCap.setShade(s);
        fan.forEach((L, i) => L.setShade(SHADES[(idx + 1 + i) % SHADES.length]));
      })
      .to(spin, { s: 1, duration: 0.6, ease: 'back.out(2.2)' });
    gsap.to(spin, { r: spin.r + Math.PI * 2, duration: 1.1, ease: 'power3.inOut' });
    onShade && onShade(idx, s);
  }

  function tick(t) {
    if (!active) return;
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    world.rotation.y = mouse.x * 0.06;
    world.rotation.x = mouse.y * 0.025;
    const k = intro.t;
    const e = 1 - Math.pow(1 - k, 3);

    main.root.rotation.y = Math.sin(t * 0.6) * 0.35 + spin.r - 0.25;
    main.root.rotation.z = 0;
    const ms = (mobile ? 1.0 : 1.06) * spin.s * (0.6 + 0.4 * e);
    main.root.scale.setScalar(ms);
    main.root.position.y = (mobile ? -0.55 : -0.62) - (1 - e) * 3;

    const capBase = mobile ? new THREE.Vector3(0.2, 2.35, -0.2) : new THREE.Vector3(0.15, 1.42, -0.6);
    floatCap.root.position.set(capBase.x, capBase.y + Math.sin(t * 1.3) * 0.08 + (1 - e) * 4, capBase.z);
    floatCap.root.rotation.set(0.2, t * 0.25, -0.32);
    floatCap.root.scale.setScalar(mobile ? 0.7 : 0.86);

    fan.forEach((L, i) => {
      const b = L.base, s = L.slot;
      const d = Math.max(0, Math.min(1, k * 1.6 - i * 0.09));
      const de = 1 - Math.pow(1 - d, 3);
      L.root.position.set(b.x * (0.5 + 0.5 * de), b.y + Math.sin(t * 0.9 + i * 1.7) * 0.12 - (1 - de) * 3.5, b.z);
      L.root.rotation.set(0.08, s.ry + Math.sin(t * 0.5 + i) * 0.25, s.rz + Math.sin(t * 0.7 + i * 2) * 0.05);
    });
        renderer.render(scene, cam);
  }

  layout();
  window.addEventListener('resize', layout);
  return {
    tick, layout,
    next: () => setIdx(idx + 1),
    prev: () => setIdx(idx - 1),
    get index() { return idx; },
    intro: () => gsap.to(intro, { t: 1, duration: 1.8, ease: 'power2.out' }),
    skipIntro: () => { intro.t = 1; },
  };
}

export function heroText(i, s) {
  const $ = (id) => document.getElementById(id);
  const tl = gsap.timeline();
  const els = [$('hero-index'), $('hero-name'), $('hero-old'), $('hero-new')];
  tl.to(els, { y: -14, opacity: 0, duration: 0.25, stagger: 0.03, ease: 'power2.in' })
    .add(() => {
      $('hero-index').textContent = `${String(i + 1).padStart(2, '0')} / ${String(SHADES.length).padStart(2, '0')} · ${s.finish.toUpperCase()}`;
      $('hero-name').textContent = s.name;
      $('hero-old').textContent = `$${s.price}`;
      $('hero-new').textContent = `$${salePrice(s.price)}`;
    })
    .fromTo(els, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: 'power3.out' });
}
