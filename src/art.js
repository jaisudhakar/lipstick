// SVG art: a photoreal-ish lip try-on drawn as stacked layers (gradients, noise
// filters, gloss). Colours come from CSS custom properties so JS can tween them.
let uid = 0;

export function mix(a, b, t) {
  const pa = hex(a), pb = hex(b);
  const r = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return '#' + r.map((v) => v.toString(16).padStart(2, '0')).join('');
}
export function hex(c) {
  const h = c.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

export function lipVars(lip, skin, gloss = 0.6) {
  return {
    '--lip': lip,
    '--lipD': mix(lip, '#1a0006', 0.5),
    '--lipDD': mix(lip, '#0a0003', 0.72),
    '--lipL': mix(lip, '#ffffff', 0.28),
    '--skin': skin,
    '--skinD': mix(skin, '#2a0c04', 0.28),
    '--skinL': mix(skin, '#ffffff', 0.18),
    '--gloss': String(gloss),
  };
}
export function applyVars(el, vars) {
  for (const k in vars) el.style.setProperty(k, vars[k]);
}

const UPPER = 'M70 215 C140 192 214 120 298 108 C344 102 374 126 400 140 C426 126 456 102 502 108 C586 120 660 192 730 215 C640 226 520 228 400 234 C280 228 160 226 70 215 Z';
const LOWER = 'M70 215 C160 230 280 238 400 242 C520 238 640 230 730 215 C684 292 566 356 400 360 C234 356 116 292 70 215 Z';
const LINE = 'M70 215 C160 228 280 234 400 238 C520 234 640 228 730 215';

// skin: draw a face crop behind the lips. Returns an SVG string.
export function lipsSVG({ skin = true, viewBox = '0 0 800 450', className = '' } = {}) {
  const id = 'l' + (++uid);
  const S = (s) => `${s}${id}`;
  return `<svg class="${className}" viewBox="${viewBox}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <radialGradient id="${S('sk')}" cx="50%" cy="42%" r="70%">
      <stop offset="0" style="stop-color:var(--skinL)"/><stop offset=".55" style="stop-color:var(--skin)"/><stop offset="1" style="stop-color:var(--skinD)"/>
    </radialGradient>
    <linearGradient id="${S('up')}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--lip)"/><stop offset=".7" style="stop-color:var(--lipD)"/><stop offset="1" style="stop-color:var(--lipDD)"/>
    </linearGradient>
    <radialGradient id="${S('lo')}" cx="50%" cy="38%" r="62%">
      <stop offset="0" style="stop-color:var(--lipL)"/><stop offset=".55" style="stop-color:var(--lip)"/><stop offset="1" style="stop-color:var(--lipD)"/>
    </radialGradient>
    <radialGradient id="${S('edge')}" cx="50%" cy="50%" r="50%">
      <stop offset=".65" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/>
    </radialGradient>
    <filter id="${S('pores')}" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/>
      <feColorMatrix values="0 0 0 0 .3  0 0 0 0 .15  0 0 0 0 .1  0 0 0 -1.3 .78"/>
      <feComposite in2="SourceGraphic" operator="in"/>
    </filter>
    <filter id="${S('crease')}" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".11 .007" numOctaves="2" seed="9"/>
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.25"/>
      <feComposite in2="SourceGraphic" operator="in"/>
    </filter>
    <filter id="${S('soft')}" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="${S('soft2')}" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
    <clipPath id="${S('cl')}"><path d="${UPPER}"/><path d="${LOWER}"/></clipPath>
  </defs>
  ${skin ? `<rect width="800" height="450" fill="url(#${S('sk')})"/>
  <rect width="800" height="450" fill="#fff" filter="url(#${S('pores')})" opacity=".55"/>
  <ellipse cx="400" cy="70" rx="34" ry="44" style="fill:var(--skinD)" opacity=".16" filter="url(#${S('soft')})"/>
  <ellipse cx="400" cy="384" rx="210" ry="22" style="fill:var(--skinD)" opacity=".55" filter="url(#${S('soft')})"/>
  <path d="M58 214 C40 205 40 224 58 222" style="stroke:var(--skinD)" stroke-width="5" fill="none" opacity=".6" filter="url(#${S('soft2')})"/>
  <path d="M742 214 C760 205 760 224 742 222" style="stroke:var(--skinD)" stroke-width="5" fill="none" opacity=".6" filter="url(#${S('soft2')})"/>` : ''}
  <path d="${UPPER}" fill="url(#${S('up')})"/>
  <path d="${LOWER}" fill="url(#${S('lo')})"/>
  <g clip-path="url(#${S('cl')})">
    <rect width="800" height="450" fill="#fff" filter="url(#${S('crease')})" opacity=".22"/>
    <rect x="40" y="90" width="720" height="290" fill="url(#${S('edge')})"/>
    <path d="${LINE}" stroke="#000" stroke-opacity=".55" stroke-width="16" fill="none" filter="url(#${S('soft')})"/>
    <ellipse cx="400" cy="292" rx="150" ry="26" fill="#fff" filter="url(#${S('soft')})" style="opacity:calc(var(--gloss) * .75)"/>
    <ellipse cx="372" cy="286" rx="54" ry="8" fill="#fff" filter="url(#${S('soft2')})" style="opacity:var(--gloss)"/>
    <ellipse cx="300" cy="150" rx="40" ry="7" fill="#fff" filter="url(#${S('soft2')})" transform="rotate(-14 300 150)" style="opacity:calc(var(--gloss) * .6)"/>
    <ellipse cx="502" cy="150" rx="40" ry="7" fill="#fff" filter="url(#${S('soft2')})" transform="rotate(14 502 150)" style="opacity:calc(var(--gloss) * .6)"/>
  </g>
  <path d="${LINE}" stroke="#1a0006" stroke-opacity=".8" stroke-width="3" fill="none"/>
</svg>`;
}

export function swatchSVG() {
  return `<svg viewBox="0 0 200 82" preserveAspectRatio="none" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%">
    <rect width="200" height="82" style="fill:var(--skin)"/>
    <path d="M22 44 C55 14 90 62 120 40 S170 20 182 30" fill="none" style="stroke:var(--lip)" stroke-width="12" stroke-linecap="round"/>
    <path d="M30 40 C60 20 88 56 118 37" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;
}

export const PROPS = {
  cherry: `<svg viewBox="0 0 80 80"><defs><radialGradient id="ch" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#ff6a7a"/><stop offset=".5" stop-color="#b3001e"/><stop offset="1" stop-color="#4a0010"/></radialGradient></defs><path d="M28 44 C30 24 40 12 52 6 M54 46 C52 28 50 16 52 6" stroke="#5a3a1a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M52 6 C60 2 70 6 72 12 C64 14 56 12 52 6Z" fill="#4d7a2a"/><circle cx="26" cy="56" r="17" fill="url(#ch)"/><circle cx="56" cy="58" r="16" fill="url(#ch)"/><ellipse cx="20" cy="50" rx="5" ry="3" fill="#fff" opacity=".7"/><ellipse cx="50" cy="52" rx="5" ry="3" fill="#fff" opacity=".7"/></svg>`,
  heart: `<svg viewBox="0 0 80 80"><defs><radialGradient id="ht" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ffc0d0"/><stop offset=".45" stop-color="#ff4f86"/><stop offset="1" stop-color="#8a0a3a"/></radialGradient></defs><path d="M40 70 C14 52 6 38 10 26 C14 14 30 10 40 24 C50 10 66 14 70 26 C74 38 66 52 40 70Z" fill="url(#ht)"/><ellipse cx="24" cy="26" rx="7" ry="4" fill="#fff" opacity=".75" transform="rotate(-30 24 26)"/></svg>`,
  compact: `<svg viewBox="0 0 80 80"><defs><radialGradient id="cp" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff0e0"/><stop offset=".5" stop-color="#e9b796"/><stop offset="1" stop-color="#8a5a44"/></radialGradient></defs><ellipse cx="40" cy="44" rx="32" ry="26" fill="#7a4a36"/><ellipse cx="40" cy="40" rx="32" ry="26" fill="url(#cp)"/><ellipse cx="40" cy="40" rx="22" ry="17" fill="#f6c5bd" stroke="#c89478" stroke-width="2"/><ellipse cx="33" cy="35" rx="8" ry="4" fill="#fff" opacity=".6"/></svg>`,
};
