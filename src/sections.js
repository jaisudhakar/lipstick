import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SHADES, MUSES, REELS, SKINS } from './data.js';
import { mix } from './art.js';

// Photoreal art made with Kling (see tools/prepare_images.py)
const IMG = 'assets/img/';
const pad2 = (n) => String(n).padStart(2, '0');
export const shopImg = (s) => `${IMG}shop-${s.id}.jpg`;
const museImg = (i) => `${IMG}muse-${pad2(i + 1)}.jpg`;
const reelImg = (i) => `${IMG}reel-${pad2(i + 1)}.jpg`;

const $ = (s, r = document) => r.querySelector(s);
const isMobile = () => window.innerWidth < 820;

// ---------------- Bag ----------------
let bagCount = 0;
export function addToBag() {
  bagCount++;
  const b = $('#bag');
  $('#bag-count').textContent = bagCount;
  b.classList.add('has');
  b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
}

// Shared "drift + drag + flick" strip controller used by the ring and reels.
function strip(el, { speed, onFrame, step = 1, pxPer = 300 }) {
  const st = { pos: 0, vel: 0, hover: false, drag: false, paused: false, lastX: 0, lastT: 0 };
  el.addEventListener('pointerenter', () => { st.hover = true; });
  el.addEventListener('pointerleave', () => { st.hover = false; });
  el.addEventListener('pointerdown', (e) => {
    st.drag = true; st.lastX = e.clientX; st.lastT = performance.now(); st.vel = 0; st.moved = 0;
    el.setPointerCapture && el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!st.drag) return;
    const dx = e.clientX - st.lastX, now = performance.now();
    st.pos -= (dx / pxPer) * step;
    st.vel = -(dx / pxPer) * step / Math.max(1, now - st.lastT) * 1000;
    st.moved += Math.abs(dx);
    st.lastX = e.clientX; st.lastT = now;
  });
  const up = () => { st.drag = false; };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); st.vel += (e.deltaX / pxPer) * 6; }
  }, { passive: false });
  let last = performance.now();
  st.tick = () => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!st.drag) {
      st.pos += st.vel * dt;
      st.vel *= Math.pow(0.04, dt);
      if (!st.hover && !st.paused) st.pos += speed * dt;
    }
    onFrame(st.pos, dt);
  };
  return st;
}

// ---------------- Muse arc ----------------
export function initMuse(snaps) {
  const ring = $('#ring');
  const N = MUSES.length;
  const cards = MUSES.map((m, i) => {
    const s = SHADES[m.s];
    const c = document.createElement('article');
    c.className = 'mcard';
    c.innerHTML = `
      <img class="photo" src="${museImg(i)}" alt="${m.t}: ${s.name} lipstick" loading="lazy" decoding="async">
      <span class="tint" style="background:linear-gradient(180deg, ${s.deep}00 40%, ${s.deep}cc)"></span>
      <span class="num">${String(i + 1).padStart(2, '0')}</span>
      <div class="txt">
        <div class="tag">${m.tag} · ${s.finish}</div>
        <h4>${m.t}</h4>
        <p>${m.b}</p>
        <div class="row"><div class="shade">${s.name}<b>$${s.price}</b></div><button class="add">Add +</button></div>
      </div>`;
    c.querySelector('.add').addEventListener('click', (e) => { e.stopPropagation(); addToBag(); });
    ring.appendChild(c);
    return c;
  });

  // marquee along the curve
  const phrase = '<tspan class="b">Kiss often.</tspan> <tspan class="i">Stay bold.</tspan> ✦ <tspan class="b">One swipe.</tspan> <tspan class="i">All eyes.</tspan> ✦ <tspan class="b">Ten muses.</tspan> <tspan class="i">Eight shades.</tspan> ✦ ';
  const tp = $('#mq-text');
  tp.innerHTML = phrase.repeat(4);

  const wrap = $('#ring-wrap');
  let R = 640;
  const st = strip(wrap, {
    speed: 0.16, pxPer: 260,
    onFrame(pos) {
      const mob = isMobile();
      R = mob ? 430 : 660;
      const step = 360 / N;
      cards.forEach((c, i) => {
        const a = (i - pos) * step;
        c.style.transform = `translateZ(${R - (mob ? 160 : 120)}px) rotateY(${a}deg) translateZ(${-R}px) rotateZ(${Math.sin((i - pos) * 0.9) * 4}deg)`;
      });
      ring.style.transform = `rotateZ(-3deg)`;
      tp.setAttribute('startOffset', `${-((pos * 180) % 1450)}`);
    },
  });
  return st;
}

// ---------------- Swatch bar ----------------
export function initShop(snaps) {
  const track = $('#track');
  const cards = SHADES.map((s, i) => {
    const c = document.createElement('article');
    c.className = 'scard';
    c.style.background = s.deep;
    const labels = ['Hydration', 'Shine', 'Pigment', 'Wear'];
    c.innerHTML = `
      <img class="photo" src="${shopImg(s)}" alt="${s.name} lipstick, ${s.finish.toLowerCase()} finish" loading="lazy" decoding="async">
      <span class="shade-top" style="background:linear-gradient(180deg, ${s.deep}e6, ${s.deep}00)"></span>
      <span class="shade-bot" style="background:linear-gradient(0deg, ${s.deep} 26%, ${s.deep}d9 52%, ${s.deep}00)"></span>
      <span class="idx">${String(i + 1).padStart(2, '0')} / ${String(SHADES.length).padStart(2, '0')}</span>
      <span class="fin">${s.finish}</span>
      <div class="sname">${s.name.split(' ').join('<br>')}</div>
      <div class="notes"><span>${s.notes[0]}</span><span>${s.notes[1]}</span></div>
      <div class="stats">${labels.map((l, k) => `<div>${l}<span><i style="width:${s.stats[k]}%"></i></span></div>`).join('')}</div>
      <div class="price">$${s.price}</div>
      <button class="plus" aria-label="Add ${s.name} to bag">+</button>`;
    c.querySelector('.plus').addEventListener('click', addToBag);
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      c.dataset.tx = String(px); c.dataset.ty = String(py);
    });
    c.addEventListener('pointerleave', () => { c.dataset.tx = '0'; c.dataset.ty = '0'; });
    track.appendChild(c);
    return c;
  });

  const pin = $('.shop-pin');
  const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
  const tween = gsap.to(track, { x: () => -dist(), ease: 'none' });
  ScrollTrigger.create({
    trigger: pin, start: 'top top', end: () => '+=' + dist() * (isMobile() ? 1.2 : 1), pin: true, scrub: 0.6,
    animation: tween, invalidateOnRefresh: true, id: 'shop', refreshPriority: -1,
  });
  // tilt every card by its distance to the centre of the screen
  return () => {
    const cx = window.innerWidth / 2;
    cards.forEach((c, i) => {
      const r = c.getBoundingClientRect();
      const d = (r.left + r.width / 2 - cx) / window.innerWidth;
      const tx = parseFloat(c.dataset.tx || 0), ty = parseFloat(c.dataset.ty || 0);
      c.style.transform = `perspective(1200px) translateY(${Math.abs(d) * 60}px) rotate(${d * 9 + (i % 2 ? 1.5 : -1.5)}deg) rotateY(${tx * 14}deg) rotateX(${-ty * 10}deg)`;
    });
  };
}

// ---------------- Lip reels ----------------
function reelCard(r, i, snaps) {
  const s = SHADES[r.s];
  const c = document.createElement('article');
  c.className = 'rcard';
  c.innerHTML = `
    <div class="scene" style="background:${s.deep}"><img src="${reelImg(i)}" alt="${r.t}" loading="lazy" decoding="async"></div>
    <div class="sheen"></div>
    <span class="chipr"><i></i>Reel ${String(i + 1).padStart(2, '0')}</span>
    <span class="time">0:${String(r.d).padStart(2, '0')}</span>
    <span class="play"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg></span>
    <div class="txt"><small><i></i>${s.name}</small><h4>${r.t}</h4><p>${r.sub}</p><div class="prog"><i></i></div></div>`;
  return c;
}

export function initReels(snaps) {
  const flow = $('#flow');
  const N = REELS.length;
  const cards = REELS.map((r, i) => {
    const c = reelCard(r, i, snaps);
    flow.appendChild(c);
    return c;
  });
  let playT = 0;
  const st = strip(flow, {
    speed: 0.11, pxPer: 280,
    onFrame(pos, dt) {
      const mob = isMobile();
      const gap = mob ? 170 : 300;
      const center = ((Math.round(pos) % N) + N) % N;
      if (!st.paused) playT += dt;
      cards.forEach((c, i) => {
        let d = i - pos;
        d = ((d % N) + N + N / 2) % N - N / 2;
        const ad = Math.abs(d);
        const x = Math.sign(d) * (Math.min(ad, 1) * gap + Math.max(0, ad - 1) * gap * 0.82);
        c.style.transform = `translateX(${x}px) translateZ(${-ad * (mob ? 110 : 170)}px) rotateY(${-d * 16}deg) scale(${1 - Math.min(ad, 3) * 0.04})`;
        c.style.opacity = String(Math.max(0, 1 - Math.max(0, ad - 1.6) * 0.9));
        c.style.zIndex = String(100 - Math.round(ad * 10));
        c.style.filter = `brightness(${1 - Math.min(ad, 3) * 0.12})`;
        c.classList.toggle('center', i === center);
        const prog = c.querySelector('.prog i');
        prog.style.width = i === center ? `${((playT % REELS[i].d) / REELS[i].d) * 100}%` : '0%';
      });
    },
  });
  $('#reel-prev').addEventListener('click', () => gsap.to(st, { pos: Math.round(st.pos) - 1, duration: 0.7, ease: 'power3.inOut' }));
  $('#reel-next').addEventListener('click', () => gsap.to(st, { pos: Math.round(st.pos) + 1, duration: 0.7, ease: 'power3.inOut' }));
  $('#reel-pause').addEventListener('click', () => { st.paused = !st.paused; });
  flow.addEventListener('click', (e) => {
    const c = e.target.closest('.rcard');
    if (c && c.classList.contains('center') && !(st.moved > 6)) openViewer(cards.indexOf(c), snaps);
  });
  return st;
}

// ---------------- Reel viewer ----------------
let viewerState = null;
function openViewer(i, snaps) {
  const v = $('#viewer'), stage = $('#viewer-stage');
  v.hidden = false;
  const show = (k) => {
    k = (k + REELS.length) % REELS.length;
    const r = REELS[k], s = SHADES[r.s];
    stage.innerHTML = `<div class="bars">${REELS.map((_, j) => `<span><i style="width:${j < k ? 100 : 0}%"></i></span>`).join('')}</div>`;
    const c = reelCard(r, k, snaps);
    c.classList.add('center');
    c.querySelector('.play').remove();
    c.querySelector('.txt').insertAdjacentHTML('beforeend', `<div class="buy" style="position:static;margin-top:14px"><button class="add">Add to bag · $${s.price}</button><a class="mono small" href="#shop" style="margin-left:auto">All shades →</a></div>`);
    c.querySelector('.add').addEventListener('click', (e) => { e.stopPropagation(); addToBag(); });
    $('#viewer-bg').style.background = `radial-gradient(circle at 50% 40%, ${s.caseC}cc, rgba(30,0,8,.85))`;
    stage.appendChild(c);
    const bar = stage.querySelectorAll('.bars i')[k];
    viewerState && viewerState.tween && viewerState.tween.kill();
    viewerState = { k, tween: gsap.to(bar, { width: '100%', duration: 6, ease: 'none', onComplete: () => show(k + 1) }) };
    gsap.fromTo(c, { scale: 0.94, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'power3.out' });
  };
  show(i);
  stage.onpointerdown = (e) => {
    stage._down = { x: e.clientX, y: e.clientY, t: performance.now() };
    viewerState.tween.pause();
  };
  stage.onpointerup = (e) => {
    const d = stage._down; if (!d) return;
    const dy = e.clientY - d.y, held = performance.now() - d.t;
    if (dy > 90) return closeViewer();
    viewerState.tween.resume();
    if (held < 250) {
      const r = stage.getBoundingClientRect();
      show(viewerState.k + (e.clientX - r.left < r.width / 3 ? -1 : 1));
    }
  };
}
function closeViewer() {
  viewerState && viewerState.tween && viewerState.tween.kill();
  $('#viewer').hidden = true;
  $('#viewer-stage').innerHTML = '';
}
$('#viewer-close')?.addEventListener('click', closeViewer);
$('#viewer-bg')?.addEventListener('click', closeViewer);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeViewer(); });

// ---------------- Shade finder ----------------
// A real photo per skin tone (lips shot in a classic red). The lips are
// recoloured on a canvas with blend modes only: shading x shade colour, plus a
// highlight pass for the finish, cut out by a soft mask. No pixel reads, so it
// also runs from file://.
const loadImg = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
function tryonSet(i) {
  const b = `${IMG}tryon-${i}`;
  return Promise.all([`${b}.jpg`, `${b}-shade.jpg`, `${b}-spec.jpg`, `${b}-mask.png`].map(loadImg))
    .then(([photo, shade, spec, mask]) => ({ photo, shade, spec, mask }));
}

export function initFinder({ onSee } = {}) {
  const tryon = $('#tryon');
  tryon.innerHTML = `<canvas width="1440" height="810" aria-label="Lip try-on preview"></canvas>
    <div class="armchip"><img alt=""><small>THE BULLET</small></div>`;
  const cv = tryon.querySelector('canvas');
  const g = cv.getContext('2d');
  const lay = document.createElement('canvas');
  lay.width = cv.width; lay.height = cv.height;
  const L = lay.getContext('2d');
  const sets = SKINS.map((_, i) => tryonSet(i));
  const cur = { lip: SHADES[0].bullet, gloss: 0.6, set: null };
  const sel = { shade: 0, skin: 2 };
  const glossOf = (s) => ({ Matte: 0.12, Velvet: 0.3, Satin: 0.55, Cream: 0.65, Gloss: 1 }[s.finish] ?? 0.5);

  function paint() {
    const S = cur.set;
    if (!S || !S.photo) return;
    const W = cv.width, H = cv.height;
    // lips layer
    L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1;
    L.drawImage(S.shade, 0, 0, W, H);
    L.globalCompositeOperation = 'lighter';
    L.drawImage(S.shade, 0, 0, W, H);            // x2: the average lip tone becomes white
    L.globalCompositeOperation = 'multiply';
    L.fillStyle = cur.lip; L.fillRect(0, 0, W, H); // x the shade colour
    L.globalCompositeOperation = 'lighter';
    L.globalAlpha = 0.06 + cur.gloss * 0.42;
    L.drawImage(S.spec, 0, 0, W, H);             // highlights for the finish
    L.globalAlpha = 1;
    L.globalCompositeOperation = 'destination-in';
    L.drawImage(S.mask, 0, 0, W, H);             // keep only the lips
    g.globalCompositeOperation = 'source-over';
    g.drawImage(S.photo, 0, 0, W, H);
    g.drawImage(lay, 0, 0);
  }

  const skins = $('#skins'), pills = $('#pills');
  SKINS.forEach((k, i) => {
    const b = document.createElement('button');
    b.className = 'skin' + (i === sel.skin ? ' on' : '');
    b.style.background = k.c;
    b.dataset.name = k.name;
    b.setAttribute('aria-label', k.name);
    b.addEventListener('click', () => setSkin(i));
    skins.appendChild(b);
  });
  SHADES.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'pillb' + (i === sel.shade ? ' on' : '');
    b.innerHTML = `<i style="background:${s.bullet}"></i>${s.name}`;
    b.addEventListener('click', () => setShade(i));
    pills.appendChild(b);
  });

  let tw = null;
  function tweenTo(lip, gloss) {
    const from = { lip: cur.lip, gloss: cur.gloss };
    const o = { t: 0 };
    tw && tw.kill();
    tw = gsap.to(o, {
      t: 1, duration: 0.8, ease: 'power2.inOut',
      onUpdate: () => {
        cur.lip = mix(from.lip, lip, o.t);
        cur.gloss = from.gloss + (gloss - from.gloss) * o.t;
        paint();
      },
    });
  }
  function setShade(i) {
    sel.shade = i;
    const s = SHADES[i];
    [...pills.children].forEach((p, k) => p.classList.toggle('on', k === i));
    $('#fi-name').textContent = s.name;
    $('#fi-name').style.color = mix(s.bullet, '#ffffff', 0.25);
    $('#fi-meta').textContent = `${s.finish} · ${s.notes.join(' · ')} · $${s.price}`.toUpperCase();
    tryon.querySelector('.armchip img').src = shopImg(s);
    tweenTo(s.bullet, glossOf(s));
  }
  function setSkin(i) {
    sel.skin = i;
    [...skins.children].forEach((p, k) => p.classList.toggle('on', k === i));
    sets[i].then((S) => {
      if (sel.skin !== i) return;
      cur.set = S;
      paint();
      gsap.fromTo(cv, { opacity: 0.35 }, { opacity: 1, duration: 0.5, ease: 'power2.out' });
    });
  }
  $('#see3d').addEventListener('click', (e) => { e.preventDefault(); onSee && onSee(sel.shade); });
  setSkin(sel.skin);
  setShade(0);
  return { setShade, setSkin, ready: sets[sel.skin] };
}

// ---------------- The edit ----------------
export function initEdit(snaps) {
  const host = $('#podiums');
  const card = $('#edit-card');
  // [centre x, width, box height] in container-query units, plus the shade and number
  const D = [
    { c: 50, w: 25, h: 31, s: 4, n: '01' }, { c: 34, w: 19, h: 19, s: 7, n: '08' }, { c: 66, w: 17, h: 19, s: 3, n: '05' },
    { c: 17, w: 18, h: 9, s: 2, n: '03' }, { c: 83, w: 22, h: 9, s: 6, n: '07' }, { c: 42, w: 20, h: 5, s: 1, n: '04' }, { c: 64, w: 19, h: 3, s: 5, n: '06' },
  ];
  const M = [
    { c: 50, w: 36, h: 64, s: 4, n: '01' }, { c: 22, w: 30, h: 44, s: 7, n: '08' }, { c: 78, w: 30, h: 44, s: 3, n: '05' },
    { c: 17, w: 32, h: 20, s: 2, n: '03' }, { c: 83, w: 32, h: 20, s: 6, n: '07' }, { c: 38, w: 34, h: 7, s: 1, n: '04' }, { c: 68, w: 32, h: 4, s: 5, n: '06' },
  ];
  let items = [];
  const build = () => {
    host.innerHTML = '';
    const L = isMobile() ? M : D;
    items = L.map((p, i) => {
      const s = SHADES[p.s];
      const el = document.createElement('div');
      el.className = 'pod';
      el.style.cssText = `left:${p.c - p.w / 2}cqw;width:${p.w}cqw;height:${p.h}cqw;z-index:${i < 3 ? 1 : 2 + i}`;
      el.innerHTML = `<div class="box" style="height:${p.h}cqw"><span>Nº ${p.n}</span></div><img src="${snaps.stand[p.s]}" alt="${s.name}" style="bottom:${p.h + 0.6}cqw">`;
      const img = el.querySelector('img');
      img.addEventListener('pointerenter', () => show(i));
      img.addEventListener('click', () => show(i));
      host.appendChild(el);
      return { el, img, p, s };
    });
  };
  function show(i) {
    const it = items[i]; if (!it) return;
    const set = $('#set').getBoundingClientRect();
    const r = it.img.getBoundingClientRect();
    card.hidden = false;
    card.innerHTML = `<small>Nº ${it.p.n} · ${it.s.finish.toUpperCase()}</small><h5>${it.s.name}</h5><p><span>${it.s.notes.join(' · ')}</span><b>$${it.s.price}</b></p><button class="add-r" aria-label="Add to bag">+</button>`;
    card.querySelector('.add-r').addEventListener('click', addToBag);
    card.style.left = `${r.left - set.left + r.width / 2}px`;
    card.style.top = `${r.top - set.top - 10}px`;
    gsap.fromTo(card, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' });
  }
  build();
  let wasMobile = isMobile();
  window.addEventListener('resize', () => { if (isMobile() !== wasMobile) { wasMobile = isMobile(); build(); } });
  $('#set').addEventListener('pointerleave', () => { card.hidden = true; });
  return { show };
}
