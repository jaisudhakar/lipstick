// One shared 3D scene on a fixed canvas. Every scroll section gives the lipstick
// a "pose" and the scene blends between poses as you scroll. The DOM reads the
// same numbers (story, swirl) every frame.
import * as THREE from 'three';
import { createLipstick, makeEnvironment, petalGeometry, petalMaterial, GOLD } from './lipstick.js';
import { addStudioLights } from './snapshots.js';
import { SHADES } from './data.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

export const state = {
  inside: 0,   // 0..1 across the pinned Inside section
  swirlIn: 0,  // 0..1 as the swirl section scrolls into place
  swirl: 0,    // 0..1 across the pinned swirl section
  visible: 0,
};

// Maps the Inside progress to a pose index with holds on each chapter.
export function storyT() {
  const u = clamp(state.inside) * 4;
  const k = Math.min(3, Math.floor(u));
  const f = u - k;
  const t = k < 3 ? k + smooth(clamp((f - 0.62) / 0.38)) : 3;
  return t + smooth(clamp(state.swirlIn));
}

function ribbonGeometry(N = 700) {
  const pos = new Float32Array((N + 1) * 2 * 3);
  const nor = new Float32Array((N + 1) * 2 * 3);
  const idx = [];
  const P = new THREE.Vector3(), Pn = new THREE.Vector3(), T = new THREE.Vector3(), R = new THREE.Vector3(), W = new THREE.Vector3(), Nn = new THREE.Vector3();
  const curve = (t, out) => {
    const a = t * Math.PI * 2 * 2.15 + 0.6;
    const r = 1.05 + 0.55 * Math.sin(t * Math.PI) + 0.12 * Math.sin(t * 9);
    out.set(Math.cos(a) * r, lerp(3.1, -3.1, t), Math.sin(a) * r * 0.85);
    return out;
  };
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    curve(t, P);
    curve(Math.min(1, t + 1 / N), Pn);
    if (i === N) { curve(t - 1 / N, Pn); T.subVectors(P, Pn); } else T.subVectors(Pn, P);
    T.normalize();
    R.set(P.x, 0, P.z).normalize();
    W.crossVectors(T, R).normalize();
    // gentle twist so the tape catches light
    W.applyAxisAngle(T, Math.sin(t * 7.0) * 0.55);
    Nn.crossVectors(W, T).normalize();
    const hw = 0.23 * (0.55 + 0.45 * Math.sin(Math.min(1, t * 1.15) * Math.PI));
    for (let s = 0; s < 2; s++) {
      const o = (i * 2 + s) * 3;
      const sg = s ? hw : -hw;
      pos[o] = P.x + W.x * sg; pos[o + 1] = P.y + W.y * sg; pos[o + 2] = P.z + W.z * sg;
      nor[o] = Nn.x; nor[o + 1] = Nn.y; nor[o + 2] = Nn.z;
    }
    if (i < N) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx);
  g.userData.segments = N;
  return g;
}

function sheaGeometry() {
  const g = new THREE.IcosahedronGeometry(0.34, 4);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = 1 + 0.12 * Math.sin(v.x * 9) * Math.cos(v.y * 7) + 0.08 * Math.sin(v.z * 11 + v.x * 3);
    v.multiplyScalar(n);
    v.y *= 0.72;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

function dropGeometry() {
  const pts = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const a = t * Math.PI;
    const r = Math.sin(a) * (0.5 - 0.42 * Math.pow(1 - t, 2.4)) * 0.62;
    pts.push(new THREE.Vector2(Math.max(0.0001, r), 0.55 - t * 0.8));
  }
  const g = new THREE.LatheGeometry(pts, 48);
  g.computeVertexNormals();
  return g;
}

export function createStory(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(renderer);
  scene.environmentIntensity = 0.55;
  addStudioLights(scene);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  cam.position.set(0, 0, 10);

  const shade = SHADES[0];
  const L = createLipstick(shade);
  scene.add(L.root);

  // Ingredient cut-outs orbiting the lipstick (chapter 03)
  const ing = new THREE.Group();
  scene.add(ing);
  const pan = new THREE.Group();
  const panRim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 64), new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.25 }));
  const panFill = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.11, 64), new THREE.MeshPhysicalMaterial({ color: shade.bullet, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#ffc4cf') }));
  pan.add(panRim, panFill);
  pan.rotation.x = 1.1;
  const shea = new THREE.Mesh(sheaGeometry(), new THREE.MeshPhysicalMaterial({ color: '#f6e7cf', roughness: 0.45, clearcoat: 0.4, sheen: 0.6 }));
  const drop = new THREE.Mesh(dropGeometry(), new THREE.MeshPhysicalMaterial({ color: '#ff7a3d', roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.88, emissive: '#6a1500', emissiveIntensity: 0.25 }));
  drop.scale.setScalar(0.8);
  const ingItems = [pan, shea, drop];
  ingItems.forEach((m) => ing.add(m));

  // Ribbon
  const ribbonG = ribbonGeometry();
  const ribbon = new THREE.Mesh(ribbonG, new THREE.MeshPhysicalMaterial({
    color: '#c0102d', roughness: 0.26, metalness: 0.0, clearcoat: 0.9, clearcoatRoughness: 0.08, side: THREE.DoubleSide,
    specularIntensity: 0.7, emissive: '#3a020c', emissiveIntensity: 0.4,
  }));
  ribbonG.setDrawRange(0, 0);
  const ribbonGroup = new THREE.Group();
  ribbonGroup.add(ribbon);
  scene.add(ribbonGroup);

  // Petals: a few drifting through the Inside chapters, a tornado in the swirl
  const PN = 240;
  const petals = new THREE.InstancedMesh(petalGeometry(0.15), petalMaterial(), PN);
  petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(petals);
  const pd = Array.from({ length: PN }, (_, i) => {
    const r = (n) => { const x = Math.sin((i + 1) * 12.9898 * n) * 43758.5453; return x - Math.floor(x); };
    return {
      a: r(1) * Math.PI * 2, h: r(2) * 7 - 3.5, rad: 0.9 + r(3) * 2.6, sp: 0.4 + r(4) * 0.9,
      dx: r(5) * 16 - 8, dy: r(6) * 10, dz: r(7) * 4 - 3, rx: r(8) * 6, ry: r(9) * 6, s: 0.55 + r(10) * 0.75, ph: r(11) * 10,
    };
  });
  const dummy = new THREE.Object3D();

  let mobile = false, halfW = 4, halfH = 2.68;
  function layout() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    mobile = w < 820;
    cam.fov = mobile ? 42 : 30;
    cam.updateProjectionMatrix();
    halfH = 10 * Math.tan((cam.fov * Math.PI) / 360);
    halfW = halfH * cam.aspect;
  }
  layout();
  window.addEventListener('resize', layout);

  // Poses: x/y in NDC-ish units (scaled by the viewport), rotations, scale, open, twist
  function poses() {
    const X = (n) => n * halfW, Y = (n) => n * halfH;
    if (mobile) {
      return [
        { x: 0, y: Y(0.4), rz: 0.32, s: 0.95, open: 0, twist: 0, ing: 0, rib: 0, cap: 1 },
        { x: 0, y: Y(0.3), rz: 0.1, s: 0.8, open: 1, twist: 1, ing: 0, rib: 0, cap: 1 },
        { x: 0, y: Y(0.36), rz: 0, s: 0.74, open: 1, twist: 1, ing: 1, rib: 0, cap: 1 },
        { x: 0, y: Y(0.36), rz: -0.14, s: 0.95, open: 1, twist: 1, ing: 0, rib: 0, cap: 0 },
        { x: 0, y: Y(0.12), rz: 0.36, s: 0.9, open: 0, twist: 0, ing: 0, rib: 1, cap: 1 },
      ];
    }
    return [
      { x: X(-0.4), y: Y(0.0), rz: 0.32, s: 1.3, open: 0, twist: 0, ing: 0, rib: 0, cap: 1 },
      { x: X(-0.4), y: Y(-0.2), rz: 0.1, s: 1.0, open: 1, twist: 1, ing: 0, rib: 0, cap: 1 },
      { x: X(-0.46), y: Y(-0.1), rz: 0, s: 0.92, open: 1, twist: 1, ing: 1, rib: 0, cap: 1 },
      { x: X(-0.4), y: Y(-0.22), rz: -0.16, s: 1.12, open: 1, twist: 1, ing: 0, rib: 0, cap: 0 },
      { x: 0, y: Y(-0.02), rz: 0.36, s: 1.22, open: 0, twist: 0, ing: 0, rib: 1, cap: 1 },
    ];
  }

  const tmp = new THREE.Vector3();
  const out = { anchors: [], center: { x: 0, y: 0 }, T: 0, twistDeg: 0 };

  function project(v) {
    tmp.copy(v).project(cam);
    return { x: (tmp.x * 0.5 + 0.5) * window.innerWidth, y: (-tmp.y * 0.5 + 0.5) * window.innerHeight };
  }

  function tick(t) {
    if (state.visible <= 0.001) return out;
    const P = poses();
    const T = storyT();
    const i = Math.min(P.length - 2, Math.floor(T));
    const f = smooth(clamp(T - i));
    const A = P[i], B = P[i + 1];
    const g = (k) => lerp(A[k], B[k], f);

    const open = g('open'), twist = g('twist'), ingV = g('ing'), rib = g('rib');
    L.setOpen(open);
    L.setTwist(twist);
    // a gentler lift than the hero, so the cap stays in frame
    L.cap.position.set(open * 0.5, 1.215 + open * 1.2, open * 0.05);
    L.cap.rotation.set(0, 0, -open * 0.5);
    const away = 1 - g('cap');
    L.cap.position.x -= away * 2.2;
    L.cap.position.y += away * 3.2;
    L.cap.rotation.z -= away * 1.2;
    // Fly the cap further away while the formula orbits
    L.cap.position.x += ingV * 0.6;
    L.cap.position.y += ingV * 0.5;

    const swirlSpin = rib * (t * 0.9 + state.swirl * 6);
    L.root.position.set(g('x'), g('y') + Math.sin(t * 0.8) * 0.05, 0);
    L.root.rotation.set(0.08, Math.sin(t * 0.4) * 0.3 - 0.3 + T * 1.3 + swirlSpin, g('rz'));
    L.root.scale.setScalar(g('s'));

    // Finish chapter: matte -> gloss, else the shade's own finish
    const fin = clamp(1 - Math.abs(T - 3) * 1.6);
    if (fin > 0) L.setGloss(smooth(clamp((state.inside - 0.76) / 0.2)));
    else L.setFinish(shade.finish);

    // Ingredients orbit
    ing.visible = ingV > 0.01;
    ing.position.copy(L.root.position);
    ingItems.forEach((m, k) => {
      const a = t * 0.55 + (k * Math.PI * 2) / 3;
      const rr = (mobile ? 1.2 : 1.45) * (0.6 + 0.4 * ingV);
      m.position.set(Math.cos(a) * rr, Math.sin(a * 1.3) * 0.35 + (k - 1) * 0.55, Math.sin(a) * rr * 0.7);
      const sc = ingV * (mobile ? 0.8 : 1);
      m.scale.setScalar(k === 2 ? sc * 0.8 : sc);
      m.rotation.y = t * 0.8 + k;
      if (k === 0) m.rotation.x = 1.1 + Math.sin(t) * 0.2;
    });

    // Ribbon pours from the top down
    ribbonGroup.visible = rib > 0.01;
    ribbonGroup.position.copy(L.root.position);
    ribbonGroup.rotation.set(0.1, t * 0.25 + state.swirl * 2.2, g('rz') * 0.5);
    const rs = (mobile ? 0.8 : 1.0) * (0.85 + 0.15 * rib);
    ribbonGroup.scale.setScalar(rs);
    const reveal = smooth(clamp(state.swirl / 0.72)) * rib;
    ribbonG.setDrawRange(0, Math.floor(reveal * ribbonG.userData.segments) * 6);

    // Petals
    const insideVis = clamp(1 - Math.abs(T - 1.5) / 2.2) * 0.9;
    for (let k = 0; k < PN; k++) {
      const p = pd[k];
      const showDrift = k < 46 ? insideVis : 0;
      const showTor = rib;
      const vis = Math.max(showDrift * (1 - rib), showTor);
      // drift: falling across the screen
      const fy = ((p.dy - t * 0.35 * p.sp) % 10 + 10) % 10 - 5;
      const dxp = p.dx * (halfW / 8) + Math.sin(t * 0.6 + p.ph) * 0.4;
      // tornado
      const a = p.a + t * p.sp * 1.6 + state.swirl * 8;
      const hh = p.h;
      const rad = p.rad * (0.65 + 0.35 * Math.abs(hh) / 3.5) * (mobile ? 0.75 : 1.15);
      const tx = Math.cos(a) * rad, tz = Math.sin(a) * rad * 0.8, ty = hh + Math.sin(t + p.ph) * 0.2;
      dummy.position.set(lerp(dxp, tx + L.root.position.x, rib), lerp(fy, ty, rib), lerp(p.dz, tz, rib));
      dummy.rotation.set(p.rx + t * p.sp, p.ry + t * 0.7 * p.sp, t * 0.3 + p.ph);
      dummy.scale.setScalar(p.s * vis * (mobile ? 0.8 : 1));
      dummy.updateMatrix();
      petals.setMatrixAt(k, dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;

    renderer.render(scene, cam);

    // Hotspot anchors for the DOM
    L.root.updateMatrixWorld(true);
    const ch = Math.round(Math.min(3, T));
    const loc = [];
    if (ch === 0) {
      loc.push(L.body.localToWorld(new THREE.Vector3(-0.34, 1.13, 0.05)));
      loc.push(L.body.localToWorld(new THREE.Vector3(-0.33, 0.6, 0.05)));
      loc.push(L.body.localToWorld(new THREE.Vector3(-0.33, 0.05, 0.05)));
    } else if (ch === 1) {
      loc.push(L.bullet.localToWorld(new THREE.Vector3(-0.1, 0.55, 0.1)));
      loc.push(L.riser.localToWorld(new THREE.Vector3(-0.25, 1.4, 0.05)));
      loc.push(L.cap.localToWorld(new THREE.Vector3(-0.3, 0.6, 0.05)));
    } else if (ch === 2) {
      ingItems.forEach((m) => loc.push(m.getWorldPosition(new THREE.Vector3())));
    } else {
      loc.push(L.bullet.localToWorld(new THREE.Vector3(-0.2, 0.62, 0.05)));
      loc.push(L.bullet.localToWorld(new THREE.Vector3(-0.2, 0.32, 0.1)));
      loc.push(L.bullet.localToWorld(new THREE.Vector3(-0.2, 0.08, 0.1)));
    }
    out.anchors = loc.map(project);
    out.chapter = ch;
    out.chapterVis = clamp(1 - Math.abs(T - ch) * 3) * (1 - rib);
    out.center = project(L.root.position);
    out.T = T;
    out.twistDeg = Math.round(twist * 540);
    return out;
  }

  return { tick, layout, state };
}
