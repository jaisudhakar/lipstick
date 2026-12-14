// Coded liquid intro: lipstick floods the screen, the logo surfaces on the
// glossy sheet, then arches push up through the liquid and drain it away.
// Everything is driven by performance.now(), so it plays the same every time.
import gsap from 'gsap';

export function runPreloader({ onReveal, onDone }) {
  const el = document.getElementById('preloader');
  const cv = document.getElementById('pl-canvas');
  const logo = el.querySelector('.pl-logo');
  const num = document.getElementById('pl-num');
  const g = cv.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = 0, H = 0;
  const size = () => {
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  window.addEventListener('resize', size);

  const FILL = 1150, LOGO_IN = 650, ARCH = 1850, ARCH_D = 950, END = 2950;
  const start = performance.now();
  let revealed = false, flown = false;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const outE = (t) => 1 - Math.pow(1 - t, 3);

  function liquid(level, t) {
    // level 0..1 = fraction of the screen covered from the bottom
    const top = H * (1 - level);
    const gr = g.createLinearGradient(0, top - 40, 0, H);
    gr.addColorStop(0, '#e0274a');
    gr.addColorStop(0.18, '#b8102f');
    gr.addColorStop(1, '#6c0820');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, H);
    const amp = 26 * (1 - level * 0.8);
    for (let x = 0; x <= W + 20; x += 20) {
      const y = top + Math.sin(x * 0.009 + t * 0.006) * amp + Math.sin(x * 0.021 - t * 0.004) * amp * 0.5;
      g.lineTo(x, y);
    }
    g.lineTo(W, H);
    g.closePath();
    g.fill();
    // glossy highlight band riding the surface
    const hl = g.createLinearGradient(0, top - 10, 0, top + 90);
    hl.addColorStop(0, 'rgba(255,190,205,0.0)');
    hl.addColorStop(0.25, 'rgba(255,200,212,0.38)');
    hl.addColorStop(1, 'rgba(255,200,212,0)');
    g.fillStyle = hl;
    g.fillRect(0, top - 10, W, 100);
    // soft sheen across the sheet
    const sh = g.createRadialGradient(W * 0.3, H * 0.35, 0, W * 0.3, H * 0.35, Math.max(W, H) * 0.7);
    sh.addColorStop(0, 'rgba(255,170,190,0.18)');
    sh.addColorStop(1, 'rgba(255,170,190,0)');
    g.fillStyle = sh;
    g.fillRect(0, top, W, H - top);
  }

  function arches(p) {
    // five arches push up from the bottom and cut the sheet away
    const n = W < 820 ? 3 : 5;
    const aw = W / n;
    g.save();
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < n; i++) {
      const order = [2, 1, 3, 0, 4][i % 5] ?? i;
      const d = Math.min(1, Math.max(0, (p - (order % n) * 0.09) / 0.7));
      const e = ease(d);
      const r = aw * 0.56;
      const cx = aw * i + aw / 2;
      const topY = H + r - e * (H + r * 2.6);
      g.beginPath();
      g.moveTo(cx - r, H + 10);
      g.lineTo(cx - r, topY);
      g.arc(cx, topY, r, Math.PI, 0);
      g.lineTo(cx + r, H + 10);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  function frame() {
    const t = performance.now() - start;
    g.clearRect(0, 0, W, H);
    const level = outE(Math.min(1, t / FILL)) * 1.08;
    liquid(level, t);
    if (t > ARCH) arches(Math.min(1, (t - ARCH) / ARCH_D) * 1.05);
    num.textContent = String(Math.min(100, Math.round((t / (FILL + 350)) * 100))).padStart(3, '0');

    if (t > ARCH + 120 && !revealed) {
      revealed = true;
      document.body.classList.remove('is-loading');
      onReveal && onReveal();
    }
    if (t > ARCH && !flown) {
      flown = true;
      const target = document.querySelector('.nav .logo');
      const a = logo.getBoundingClientRect();
      const b = target.getBoundingClientRect();
      const s = b.width / a.width;
      gsap.to(logo, {
        x: b.left + b.width / 2 - (a.left + a.width / 2),
        y: b.top + b.height / 2 - (a.top + a.height / 2),
        scale: Math.max(0.2, Math.min(1, s)),
        duration: 0.9, ease: 'power3.inOut',
        onComplete: () => gsap.to(logo, { opacity: 0, duration: 0.25 }),
      });
      gsap.to('.pl-count', { opacity: 0, duration: 0.3 });
      gsap.fromTo('.nav', { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, delay: 0.5, ease: 'power3.out' });
    }
    if (t < END) requestAnimationFrame(frame);
    else {
      el.remove();
      onDone && onDone();
    }
  }
  gsap.set('.nav', { opacity: 0 });
  gsap.fromTo(logo, { opacity: 0, scale: 0.86, y: 30, filter: 'blur(8px)' }, { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)', duration: 0.9, delay: LOGO_IN / 1000, ease: 'power3.out' });
  requestAnimationFrame(frame);
}
