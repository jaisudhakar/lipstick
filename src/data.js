// Roselle is a made-up label. Every shade is just a colour set.
export const SHADES = [
  { id: 'cherry-kiss',   name: 'Cherry Kiss',   finish: 'Velvet', bullet: '#e3263f', caseC: '#d61f3a', deep: '#7d0a1e', notes: ['Black cherry', 'Vitamin E'],  price: 28, stats: [78, 46, 92, 80] },
  { id: 'barely-blush',  name: 'Barely Blush',  finish: 'Satin',  bullet: '#f3a5b4', caseC: '#f2a0b2', deep: '#b8546d', notes: ['Peach', 'Pearl powder'],     price: 24, stats: [88, 64, 58, 62] },
  { id: 'ruby-rouge',    name: 'Ruby Rouge',    finish: 'Matte',  bullet: '#a8132c', caseC: '#a0122a', deep: '#4f0613', notes: ['Rose hip', 'Shea'],          price: 26, stats: [60, 22, 96, 94] },
  { id: 'hot-flamingo',  name: 'Hot Flamingo',  finish: 'Gloss',  bullet: '#ff3f8e', caseC: '#f73b88', deep: '#9b0f4c', notes: ['Mango butter', 'Jojoba'],   price: 26, stats: [92, 96, 70, 54] },
  { id: 'coral-crush',   name: 'Coral Crush',   finish: 'Cream',  bullet: '#ff6a5c', caseC: '#f8665a', deep: '#a3291f', notes: ['Papaya', 'Squalane'],       price: 24, stats: [84, 70, 74, 68] },
  { id: 'berry-noir',    name: 'Berry Noir',    finish: 'Matte',  bullet: '#6e1133', caseC: '#6a0f31', deep: '#2b0414', notes: ['Blackcurrant', 'Cocoa'],    price: 28, stats: [58, 20, 98, 96] },
  { id: 'mauve-velvet',  name: 'Mauve Velvet',  finish: 'Velvet', bullet: '#c8679c', caseC: '#c4639a', deep: '#6e2552', notes: ['Violet', 'Silk powder'],    price: 26, stats: [76, 44, 82, 78] },
  { id: 'rose-petal',    name: 'Rose Petal',    finish: 'Cream',  bullet: '#ec4f92', caseC: '#e44c8d', deep: '#8a1650', notes: ['Rose oil', 'Shea'],         price: 26, stats: [86, 66, 76, 70] },
];

export const SALE = 0.3;
export const salePrice = (p) => (p * (1 - SALE)).toFixed(2);

export const CHAPTERS = [
  {
    n: '01', key: 'The Case', title: ['Dressed', 'in gold'], short: 'Rose-gold case',
    body: 'A weighted rose-gold case, lacquered in the shade it holds. The cap shuts with a magnetic click you can feel.',
    spots: [['Magnetic click', 'No snap, no wear'], ['Lacquer', 'Seven coats, hand-polished'], ['Weighted base', 'Solid zinc core']],
  },
  {
    n: '02', key: 'The Twist', title: ['Twist', 'it up'], short: 'Twist it up',
    body: 'Half a turn lifts the bullet on a silent gold sleeve. The cap floats off, the colour rises to meet you.',
    spots: [['Bevelled bullet', 'Cut at 42°'], ['Gold sleeve', 'Silent twist track'], ['Floating cap', 'Magnet-held']],
  },
  {
    n: '03', key: 'The Formula', title: ['Pressed', 'pigment'], short: 'Ruby Rouge',
    body: 'Three things, nothing else: pressed pigment for colour, shea butter for slip and rose-hip oil to keep the shine.',
    spots: [['Pigment powder', '32% pure colour'], ['Shea butter', 'Cold-whipped'], ['Rose-hip oil', 'Keeps lips soft']],
  },
  {
    n: '04', key: 'The Finish', title: ['Matte', 'to gloss'], short: 'Matte to gloss',
    body: 'One bullet, every finish. Blot it for a velvet matte, layer it for satin, top it up for a glass gloss.',
    spots: [['Velvet', 'Blot once'], ['Satin', 'Two swipes'], ['Gloss', 'Layer and press']],
  },
];

export const MUSES = [
  { t: 'Bare, with bite', tag: 'Off duty', s: 1, b: 'A barely-there nude, worn with chrome and a straight face.' },
  { t: 'Red carpet, red mouth', tag: 'Evening', s: 0, b: 'Satin dress, velvet lip. Same red, head to toe.' },
  { t: 'Hush', tag: 'Macro', s: 5, b: 'Berry noir, close enough to read the finish.' },
  { t: 'Loud & glossy', tag: 'Play', s: 3, b: 'Mirror gloss in hot fuchsia. Laughing is part of the look.' },
  { t: 'Hands off', tag: 'Studio', s: 2, b: 'Leather glove, red bullet. Ruby rouge, nothing else.' },
  { t: 'Golden hour', tag: 'Outdoor', s: 4, b: 'Coral on warm skin, last light of the day.' },
  { t: 'Soft focus', tag: 'Portrait', s: 6, b: 'Mauve velvet, blurred at the edges on purpose.' },
  { t: 'First date', tag: 'Night', s: 7, b: 'Rose petal, blotted once, kissed twice.' },
  { t: 'Monday red', tag: 'Office', s: 0, b: 'The red that survives coffee and three meetings.' },
  { t: 'After hours', tag: 'Club', s: 5, b: 'Noir under neon, still there at 3 a.m.' },
];

export const REELS = [
  { t: 'The eternal red', sub: 'Gold & black', s: 2, d: 27 },
  { t: 'Love at first swipe', sub: 'Five muses', s: 0, d: 15 },
  { t: 'Six on one arm', sub: 'The swatch bar', s: 6, d: 19 },
  { t: 'Velvet, two ways', sub: 'Studio pink', s: 7, d: 15 },
  { t: 'Nude, off duty', sub: 'Leather & liner', s: 1, d: 29 },
  { t: 'Fuchsia, up close', sub: 'White room', s: 3, d: 24 },
];

export const SKINS = [
  { name: 'Porcelain', c: '#f4dccd' },
  { name: 'Sand', c: '#e9c2a0' },
  { name: 'Honey', c: '#d29a72' },
  { name: 'Caramel', c: '#ad7247' },
  { name: 'Mocha', c: '#7f4d2e' },
  { name: 'Espresso', c: '#4f2e1c' },
];
