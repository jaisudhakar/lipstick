// The lipstick is code, not a model: lathed profiles that stay round at any zoom.
// One object carries the cap, the case, the gold rings, the sleeve and the bullet,
// with an "open" value (cap lifted) and a "twist" value (bullet raised).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
const SEG = 64;

export const GOLD = '#e9b796';

const FINISH = {
  Matte:  { roughness: 0.72, clearcoat: 0.0, sheen: 0.4 },
  Velvet: { roughness: 0.55, clearcoat: 0.1, sheen: 0.8 },
  Satin:  { roughness: 0.38, clearcoat: 0.35, sheen: 0.3 },
  Cream:  { roughness: 0.32, clearcoat: 0.45, sheen: 0.2 },
  Gloss:  { roughness: 0.12, clearcoat: 1.0, sheen: 0.0 },
};

// A real photo studio (a Kling render, see tools/prepare_images.py) used as the
// reflection map. The JPG is inlined in the bundle so it works from file:// too.
// LDR photos make dull reflections, so the softboxes are pushed up into a
// pseudo-HDR range before the map is prefiltered.
let studio = null;
export function loadStudio(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth, h = img.naturalHeight;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      const src = g.getImageData(0, 0, w, h).data;
      const data = new Float32Array(w * h * 4);
      const lin = (v) => Math.pow(v / 255, 2.2);
      // flip rows: canvas is top-down, DataTexture is bottom-up
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = ((h - 1 - y) * w + x) * 4, o = (y * w + x) * 4;
          let r = lin(src[i]), gg = lin(src[i + 1]), b = lin(src[i + 2]);
          const l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
          const k = l > 0.62 ? 1 + Math.pow((l - 0.62) / 0.38, 2) * 14 : 1;
          data[o] = r * k * 1.0; data[o + 1] = gg * k * 0.9; data[o + 2] = b * k * 0.86; data[o + 3] = 1;
        }
      }
      const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      studio = tex;
      resolve(tex);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function makeEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  if (studio) {
    const t = pmrem.fromEquirectangular(studio).texture;
    pmrem.dispose();
    return t;
  }
  const room = new RoomEnvironment();
  // Warm the studio up a little so gold reads as rose gold.
  room.traverse((o) => {
    if (o.isMesh && o.material && o.material.color && o.material.color.r > 0.9 && o.material.emissive) {
      o.material.emissive.multiply(new THREE.Color(1.0, 0.86, 0.82));
    }
  });
  const tex = pmrem.fromScene(room, 0.035).texture;
  pmrem.dispose();
  return tex;
}

function lathe(points, segs = SEG) {
  const g = new THREE.LatheGeometry(points, segs);
  g.computeVertexNormals();
  return g;
}

// Bullet: a lathed cylinder cut by a slanted plane, with a separate flat face
// so the bevel edge stays crisp.
function bulletGeometry(r = 0.215, h = 0.74, drop = 0.26) {
  const pts = [V2(0.0, 0), V2(r * 0.96, 0)];
  for (let i = 0; i <= 40; i++) pts.push(V2(r, 0.02 + (h - 0.02) * (i / 40)));
  const wall = new THREE.LatheGeometry(pts, SEG);
  const cut = (x) => h - drop * ((x + r) / (2 * r));
  const pos = wall.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const c = cut(x);
    if (y > c) pos.setY(i, c);
  }
  wall.computeVertexNormals();
  const nrm = wall.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
    if (y > 0.01) {
      const l = Math.hypot(x, z) || 1;
      nrm.setXYZ(i, x / l, 0, z / l);
    }
  }
  const face = new THREE.CircleGeometry(r, SEG);
  face.rotateX(-Math.PI / 2);
  const fp = face.attributes.position;
  for (let i = 0; i < fp.count; i++) fp.setY(i, cut(fp.getX(i)));
  const s = drop / (2 * r);
  const n = new THREE.Vector3(s, 1, 0).normalize();
  const fn = face.attributes.normal;
  for (let i = 0; i < fn.count; i++) fn.setXYZ(i, n.x, n.y, n.z);
  return { wall, face };
}

function logoTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 512;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 512);
  g.translate(64, 256);
  g.rotate(-Math.PI / 2);
  g.fillStyle = 'rgba(255,226,210,0.78)';
  g.font = 'italic 600 58px "Bodoni Moda", Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.letterSpacing = '6px';
  g.fillText('ROSELLE', 0, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

let sharedLogo = null;

export function createLipstick(shade, { logo = true } = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group(); // pivot at the middle so poses rotate nicely
  body.position.y = -1.2;
  root.add(body);

  const lacquer = new THREE.MeshPhysicalMaterial({
    color: shade.caseC, roughness: 0.3, metalness: 0.0, clearcoat: 0.8, clearcoatRoughness: 0.1,
  });
  const gold = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.2 });
  const darkGold = new THREE.MeshStandardMaterial({ color: '#8a5a44', metalness: 1, roughness: 0.35 });
  const bulletMat = new THREE.MeshPhysicalMaterial({ color: shade.bullet, roughness: 0.4, clearcoat: 0.3, sheen: 0.4, sheenColor: new THREE.Color('#ffd6de') });
  const inner = new THREE.MeshStandardMaterial({ color: '#2a0a10', roughness: 0.6, side: THREE.BackSide });

  // Case
  const caseG = lathe([V2(0, 0), V2(0.29, 0), V2(0.318, 0.018), V2(0.322, 0.06), V2(0.322, 1.02), V2(0.3, 1.03), V2(0.27, 1.03)]);
  const caseM = new THREE.Mesh(caseG, lacquer);
  body.add(caseM);
  // Bottom gold foot ring
  const foot = new THREE.Mesh(lathe([V2(0.3, -0.005), V2(0.327, 0.0), V2(0.327, 0.05), V2(0.3, 0.055)]), gold);
  body.add(foot);
  // Gold band with a groove
  const band = new THREE.Mesh(lathe([
    V2(0.28, 0.99), V2(0.336, 0.995), V2(0.338, 1.07), V2(0.326, 1.082), V2(0.338, 1.094),
    V2(0.338, 1.18), V2(0.326, 1.192), V2(0.338, 1.204), V2(0.336, 1.24), V2(0.27, 1.245),
  ]), gold);
  body.add(band);

  // Riser: sleeve + bullet, raised by twist
  const riser = new THREE.Group();
  body.add(riser);
  const sleeve = new THREE.Mesh(lathe([V2(0.0, 0.42), V2(0.248, 0.42), V2(0.25, 1.46), V2(0.262, 1.47), V2(0.262, 1.5), V2(0.22, 1.505)]), gold);
  riser.add(sleeve);
  const { wall, face } = bulletGeometry();
  const bullet = new THREE.Group();
  bullet.position.y = 1.44;
  bullet.add(new THREE.Mesh(wall, bulletMat));
  bullet.add(new THREE.Mesh(face, bulletMat));
  riser.add(bullet);

  // Logo decal on the case
  let logoMesh = null;
  if (logo) {
    if (!sharedLogo) sharedLogo = logoTexture();
    const lg = new THREE.CylinderGeometry(0.3235, 0.3235, 0.78, 24, 1, true, -0.32, 0.64);
    logoMesh = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ map: sharedLogo, transparent: true, depthWrite: false }));
    logoMesh.position.y = 0.52;
    body.add(logoMesh);
  }

  // Cap: lacquer shell, closed top, gold ring at the mouth, dark inside
  const cap = new THREE.Group();
  const capBase = 1.215;
  const capOuter = lathe([V2(0.318, 0), V2(0.336, 0.012), V2(0.338, 1.16), V2(0.33, 1.2), V2(0.3, 1.215), V2(0, 1.22)]);
  const capM = new THREE.Mesh(capOuter, lacquer);
  const capIn = new THREE.Mesh(lathe([V2(0.31, 0.0), V2(0.31, 1.18), V2(0, 1.19)], 48), inner);
  const capRing = new THREE.Mesh(lathe([V2(0.31, -0.004), V2(0.341, 0.0), V2(0.341, 0.075), V2(0.336, 0.085)]), gold);
  const capTop = new THREE.Mesh(lathe([V2(0.0, 1.222), V2(0.26, 1.222), V2(0.3, 1.214)]), darkGold);
  cap.add(capM, capIn, capRing, capTop);
  const capPivot = new THREE.Group();
  capPivot.position.y = capBase;
  capPivot.add(cap);
  body.add(capPivot);

  const api = {
    root, body, cap: capPivot, riser, bullet, materials: { lacquer, gold, bulletMat },
    open: 0, twist: 0, finishMix: null,
    setOpen(v) {
      api.open = v;
      capPivot.position.set(v * 0.42, capBase + v * 1.55, v * 0.05);
      capPivot.rotation.set(0, 0, -v * 0.42);
      // Hide the cap when fully lifted far away? Keep it visible: it is part of the look.
    },
    setTwist(v) {
      api.twist = v;
      riser.position.y = v * 0.56;
      bullet.rotation.y = v * Math.PI * 1.5;
    },
    setShade(s) {
      lacquer.color.set(s.caseC);
      bulletMat.color.set(s.bullet);
      api.setFinish(s.finish);
    },
    setFinish(name) {
      const f = FINISH[name] || FINISH.Satin;
      bulletMat.roughness = f.roughness;
      bulletMat.clearcoat = f.clearcoat;
      bulletMat.sheen = f.sheen;
    },
    // 0 = matte, 1 = gloss, smoothly
    setGloss(t) {
      bulletMat.roughness = THREE.MathUtils.lerp(0.75, 0.08, t);
      bulletMat.clearcoat = THREE.MathUtils.lerp(0, 1, t);
      bulletMat.clearcoatRoughness = 0.05;
      bulletMat.sheen = THREE.MathUtils.lerp(0.8, 0, t);
    },
    // world-space anchor points for hotspot labels
    anchors: {
      band: new THREE.Vector3(0.34, 1.13, 0),
      lacquer: new THREE.Vector3(0.33, 0.55, 0),
      base: new THREE.Vector3(0.33, 0.05, 0),
    },
  };
  api.setShade(shade);
  api.setOpen(0);
  api.setTwist(0);
  return api;
}

// A round two-tier pedestal (hero)
export function createPedestal() {
  const g = new THREE.Group();
  const stone = new THREE.MeshPhysicalMaterial({ color: '#8f0f24', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
  const gold = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.25 });
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.6, 0.26, 96), stone);
  t1.position.y = -0.13;
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.022, 12, 128), gold);
  r1.rotation.x = Math.PI / 2; r1.position.y = 0.0;
  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.12, 0.22, 96), stone);
  t2.position.y = 0.11;
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.11, 0.02, 12, 128), gold);
  r2.rotation.x = Math.PI / 2; r2.position.y = 0.22;
  const r3 = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.016, 12, 128), gold);
  r3.rotation.x = Math.PI / 2; r3.position.y = -0.26;
  g.add(t1, r1, t2, r2, r3);
  return g;
}

// Curved petal: a teardrop shape cupped in z.
export function petalGeometry(size = 0.16) {
  const s = new THREE.Shape();
  s.moveTo(0, -size);
  s.bezierCurveTo(size * 0.9, -size * 0.6, size * 0.85, size * 0.6, size * 0.18, size);
  s.quadraticCurveTo(0, size * 0.78, -size * 0.18, size);
  s.bezierCurveTo(-size * 0.85, size * 0.6, -size * 0.9, -size * 0.6, 0, -size);
  const g = new THREE.ShapeGeometry(s, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / size, y = p.getY(i) / size;
    p.setZ(i, (x * x) * size * 0.45 - y * size * 0.12);
  }
  g.computeVertexNormals();
  return g;
}

export function petalMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: '#f4a6b4', roughness: 0.45, sheen: 1, sheenColor: new THREE.Color('#ffe3ea'),
    side: THREE.DoubleSide, transparent: true, opacity: 0.95,
  });
}
