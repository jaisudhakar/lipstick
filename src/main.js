import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { SHADES, CHAPTERS } from './data.js';
import { renderSnapshots } from './snapshots.js';
import { loadStudio } from './lipstick.js';
import studioURL from '../assets/img/studio-env.jpg';
import { createHero, heroText } from './hero.js';
import { createStory, state as story } from './story.js';
import { runPreloader } from './preloader.js';
import { initMuse, initShop, initReels, initFinder, initEdit } from './sections.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const params = new URLSearchParams(location.search);
const CAPTURE = params.has('capture');
const SKIP_PRELOAD = params.has('nopreload');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const isMobile = () => window.innerWidth < 820;

// ---------- word-by-word split ----------
function split(el) {
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span');
          w.className = 'w';
          const i = document.createElement('span');
          i.textContent = part;
          w.appendChild(i);
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(el);
  return $$('.w > span', el);
}

// ---------- Inside: chapters, hotspots, tabs ----------
function buildInside() {
  const titles = $('#ch-titles'), bodies = $('#ch-bodies'), tabs = $('#ch-tabs'), spots = $('#spots');
  const icons = [
    '<rect x="21" y="15" width="8" height="20" rx="2" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M21 22h8" stroke="#fff" stroke-width="1.6"/>',
    '<path d="M25 34V17m-5 5 5-5 5 5" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M19 35h12" stroke="#fff" stroke-width="1.6"/>',
    '<circle cx="25" cy="25" r="5" fill="none" stroke="#fff" stroke-width="1.6"/><circle cx="25" cy="25" r="9" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="2 3"/>',
    '<path d="m25 15 3 7 7 .6-5.3 4.6 1.6 7L25 30.5 18.7 34l1.6-7L15 22.6l7-.6z" fill="none" stroke="#fff" stroke-width="1.5"/>',
  ];
  CHAPTERS.forEach((c, i) => {
    const t = document.createElement('div');
    t.className = 'ch-title';
    t.innerHTML = c.title.map((l, k) => (k ? '<br>' : '') + l).join('');
    titles.appendChild(t);
    split(t);
    const b = document.createElement('p');
    b.className = 'ch-body';
    b.textContent = c.body;
    bodies.appendChild(b);
    const tab = document.createElement('button');
    tab.className = 'ch-tab';
    tab.innerHTML = `<svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="23" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="1.5"/><circle class="r" cx="25" cy="25" r="23" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="144.5" stroke-dashoffset="144.5" transform="rotate(-90 25 25)"/>${icons[i]}</svg><div><small>${c.n} ${c.key}</small><strong>${c.short}</strong></div>`;
    tab.addEventListener('click', () => {
      const st = ScrollTrigger.getById('inside');
      if (st) scrollTo(st.start + (st.end - st.start) * (i / 4 + 0.02));
    });
    tabs.appendChild(tab);
    c.spots.forEach(([a, b2]) => {
      const s = document.createElement('div');
      s.className = 'spot';
      s.style.opacity = '0';
      s.innerHTML = `<b>${a}</b><span>${b2}</span>`;
      spots.appendChild(s);
      const d = document.createElement('i');
      d.className = 'dotp';
      d.style.opacity = '0';
      spots.appendChild(d);
    });
  });
}

let currentCh = -1;
function setChapter(k) {
  if (k === currentCh) return;
  const prev = currentCh;
  currentCh = k;
  const c = CHAPTERS[k];
  $('#ch-num').textContent = c.n;
  $('#ch-eyebrow').textContent = `Chapter ${c.n} — ${c.key}`;
  $$('.ch-tab').forEach((t, i) => t.classList.toggle('on', i === k));
  const titles = $$('.ch-title'), bodies = $$('.ch-body');
  if (prev >= 0) {
    gsap.to($$('.w > span', titles[prev]), { yPercent: -110, duration: 0.5, stagger: 0.04, ease: 'power3.in', overwrite: true });
    gsap.to(bodies[prev], { opacity: 0, y: -10, duration: 0.35, overwrite: true });
  }
  gsap.fromTo($$('.w > span', titles[k]), { yPercent: 110, y: 0 }, { yPercent: 0, duration: 0.8, stagger: 0.06, delay: prev >= 0 ? 0.25 : 0, ease: 'power4.out', overwrite: true });
  gsap.fromTo(bodies[k], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, delay: 0.35, overwrite: true });
}

function drawSpots(o) {
  const spots = $$('.spot'), dots = $$('.dotp');
  const svg = $('#leaders');
  let lines = '';
  const mob = isMobile();
  const W = window.innerWidth;
  const placed = [];
  spots.forEach((s, i) => {
    const ch = Math.floor(i / 3), k = i % 3;
    const vis = ch === o.chapter ? o.chapterVis : 0;
    s.style.opacity = String(vis);
    dots[i].style.opacity = String(vis);
    if (vis <= 0.01 || !o.anchors[k]) return;
    const a = o.anchors[k];
    const right = ch === 2 && a.x > o.center.x + 30;
    const gap = mob ? 40 : 110;
    const sw = s.offsetWidth, sh = s.offsetHeight;
    let lx = right ? a.x + (mob ? 30 : 60) : Math.min(a.x - gap, o.center.x - (mob ? 50 : 110));
    // keep labels on screen and clear of the chapter text
    if (!right) lx = Math.max(lx, sw + (mob ? 14 : 40));
    else lx = Math.max(a.x + 24, Math.min(lx, (mob ? W - 14 : W * 0.575) - sw));
    // keep labels on the same side from stacking on top of each other
    let ly = a.y;
    for (const p of placed) if (p.right === right && Math.abs(p.y - ly) < sh + 8) ly = p.y + (ly >= p.y ? 1 : -1) * (sh + 8);
    placed.push({ right, y: ly });
    s.style.left = `${lx}px`;
    s.style.top = `${ly}px`;
    s.style.transform = right ? 'translate(0,-50%)' : 'translate(-100%,-50%)';
    s.style.textAlign = right ? 'left' : 'right';
    dots[i].style.left = `${a.x}px`;
    dots[i].style.top = `${a.y}px`;
    const mx = right ? lx - 20 : lx + 20;
    lines += `<polyline points="${lx},${ly} ${mx},${ly} ${a.x},${a.y}" fill="none" stroke="rgba(255,235,230,${0.55 * vis})" stroke-width="1"/>`;
  });
  svg.innerHTML = lines;
}

// ---------- Nav ----------
function setNav(id) {
  const links = $$('.pill a');
  const a = links.find((l) => l.dataset.sec === id);
  if (!a) return;
  links.forEach((l) => l.classList.toggle('on', l === a));
  const g = $('#pill-glow');
  g.style.width = `${a.offsetWidth}px`;
  g.style.transform = `translateX(${a.offsetLeft - 5}px)`;
}

let lenis = null;
function scrollTo(y, immediate = false) {
  if (lenis) lenis.scrollTo(y, { immediate, duration: 1.4 });
  else window.scrollTo(0, y);
}

// ---------- Boot ----------
async function boot() {
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* ignore */ }
  await loadStudio(studioURL);
  const snaps = renderSnapshots(SHADES);

  const hero = createHero($('#hero-gl'), { onShade: (i, s) => heroText(i, s) });
  $('#hero-next').addEventListener('click', hero.next);
  $('#hero-prev').addEventListener('click', hero.prev);
  const st = createStory($('#story-gl'));
  buildInside();
  setChapter(0);

  const muse = initMuse(snaps);
  const shopTick = initShop(snaps);
  const reels = initReels(snaps);
  const finder = initFinder({
    onSee: (i) => {
      const top = $('#sale').offsetTop;
      scrollTo(top);
      const steps = (i - hero.index + SHADES.length) % SHADES.length;
      for (let k = 0; k < steps; k++) setTimeout(hero.next, 900 + k * 250);
    },
  });
  const edit = initEdit(snaps);

  // reveals
  $$('.reveal').forEach((el) => {
    const words = split(el);
    ScrollTrigger.create({
      trigger: el, start: 'top 88%', once: true,
      onEnter: () => gsap.to(words, { y: 0, duration: 1, stagger: 0.07, ease: 'power4.out' }),
    });
  });

  // Inside: pinned, four chapters
  ScrollTrigger.create({
    id: 'inside', trigger: '#inside', start: 'top top', end: () => '+=' + window.innerHeight * 3.2,
    pin: true, scrub: true,
    onUpdate: (self) => { story.inside = self.progress; },
  });
  ScrollTrigger.create({
    trigger: '#swirl', start: 'top bottom', end: 'top top', scrub: true,
    onUpdate: (self) => { story.swirlIn = self.progress; },
  });
  ScrollTrigger.create({
    id: 'swirl', trigger: '#swirl', start: 'top top', end: () => '+=' + window.innerHeight * 1.8,
    pin: true, scrub: true,
    onUpdate: (self) => { story.swirl = self.progress; },
  });

  // nav highlighting
  ['sale', 'inside', 'swirl', 'muse', 'shop', 'reels', 'finder', 'edit'].forEach((id) => {
    ScrollTrigger.create({
      trigger: '#' + id, start: 'top 55%', end: 'bottom 55%',
      onToggle: (self) => self.isActive && setNav(id === 'swirl' ? 'inside' : id),
    });
  });
  setNav('sale');
  $$('.pill a, a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (!id || id.length < 2) return;
    const el = $(id);
    if (!el) return;
    e.preventDefault();
    const pinned = ScrollTrigger.getById(id.slice(1));
    scrollTo(pinned ? pinned.start : el.getBoundingClientRect().top + window.scrollY);
  }));

  // smooth scrolling
  if (!CAPTURE && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // per-frame loop
  const canvas = $('#story-gl');
  let vis = 0;
  const hudS = $('#hud-scroll'), hudShade = $('#hud-shade');
  gsap.ticker.add(() => {
    const t = performance.now() / 1000;
    hero.tick(t);
    // story canvas fades in with the Inside section and out after the swirl
    // fixed canvas visibility: from Inside entering until the swirl has finished
    const sIn = ScrollTrigger.getById('inside'), sSw = ScrollTrigger.getById('swirl');
    story.active = window.scrollY > sIn.start - window.innerHeight * 0.85 && window.scrollY < sSw.end + 10;
    const target = story.active ? (1 - clamp((story.swirl - 0.86) / 0.14)) : 0;
    vis += (target - vis) * (CAPTURE ? 0.35 : 0.2);
    if (vis < 0.002 && target === 0) vis = 0;
    story.visible = vis;
    canvas.style.opacity = vis.toFixed(3);
    if (vis > 0.001) {
      const o = st.tick(t);
      if (o && o.anchors) {
        drawSpots(o);
        if (o.T < 3.5) setChapter(Math.max(0, Math.min(3, Math.round(o.T))));
        $$('.ch-tab .r').forEach((r, i) => {
          const p = clamp(story.inside * 4 - i);
          r.style.strokeDashoffset = String(144.5 * (1 - p));
        });
        $('#ch-bar').style.width = `${25 + 75 * clamp(story.inside)}%`;
      }
      hudShade.textContent = `SHADE ${String(hero.index + 1).padStart(2, '0')}/08 · TWIST ${String(o ? o.twistDeg : 0).padStart(3, '0')}°`;
    }
    $('.spots').style.opacity = $('.leaders').style.opacity = String(1 - clamp(story.swirlIn * 3));
    muse.tick();
    reels.tick();
    shopTick();
    const max = document.documentElement.scrollHeight - window.innerHeight;
    hudS.textContent = `SCROLL ${String(Math.round((window.scrollY / Math.max(1, max)) * 100)).padStart(3, '0')}%`;
  });

  window.addEventListener('resize', () => ScrollTrigger.refresh());
  ScrollTrigger.refresh();

  // hooks used by the showcase recorder (video/capture.mjs)
  window.__roselle = {
    ready: false,
    heroNext: hero.next,
    finder,
    editShow: edit.show,
    reelsNext: () => $('#reel-next').click(),
    scrollTo: (y) => { window.scrollTo(0, y); ScrollTrigger.update(); },
    anchors: () => {
      const r = (id) => ScrollTrigger.getById(id);
      const top = (sel, off = 0) => $(sel).getBoundingClientRect().top + window.scrollY + off;
      const vh = window.innerHeight;
      return {
        sale: 0,
        insideStart: r('inside').start, insideEnd: r('inside').end,
        swirlStart: r('swirl').start, swirlEnd: r('swirl').end,
        muse: top('#muse', isMobile() ? 20 : 30),
        shopStart: r('shop').start, shopEnd: r('shop').end,
        reels: top('#reels', isMobile() ? 0 : 10),
        finder: top('#finder', isMobile() ? 60 : 50),
        edit: top('#edit', isMobile() ? -30 : 0),
        max: document.documentElement.scrollHeight - vh,
      };
    },
  };

  const startHero = () => hero.intro();
  if (SKIP_PRELOAD) {
    $('#preloader').remove();
    document.body.classList.remove('is-loading');
    hero.skipIntro();
    window.__roselle.ready = true;
  } else {
    runPreloader({ onReveal: startHero, onDone: () => { window.__roselle.ready = true; } });
  }
  window.__roselle.booted = true;
}

boot();
