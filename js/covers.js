// Обложки: наш мипл играет роль в каждой игре. Всё рисуется кодом, поэтому стиль один и чужие коробки не нужны.
// Поле 100×100. Мипл стоит по центру: голова (50, 38), ладони (22, 60) и (78, 60), ноги на 96.

const C = {
  o: '#ff5a20', k: '#1a1917', w: '#fff6e9', t: '#1f8a84', b: '#2f63b0', n: '#22304f', g: '#3f8a4c', y: '#ffc23c',
  p: '#f58ba0', r: '#d2382a', v: '#6b4ba3', s: '#8a5a3a', e: '#a39b90', a: '#8ccbe8', l: '#b9d67a', d: '#5b2333', c: '#f2dcb8',
};
const col = (x) => C[x] || x;
const o = (x, y, r, f, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col(f)}" ${more}/>`;
const e = (x, y, rx, ry, f) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${col(f)}"/>`;
const q = (x, y, w, h, f, rx = 0, turn = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${col(f)}"${turn ? ` transform="rotate(${turn} ${x + w / 2} ${y + h / 2})"` : ''}/>`;
const p = (d, f) => `<path d="${d}" fill="${col(f)}"/>`;
const s = (d, f, w = 3) => `<path d="${d}" fill="none" stroke="${col(f)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const at = (x, y, k, inner, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${inner}</g>`;

export const BODY = 'M50 25C57.5 25 63 30.500 63 38C63 41 62 44 60.500 46C67 48 77 51.500 81 55.500C85 59.500 82 66 76.500 66L66 66C68 74 72.500 82 76 88.500C78.500 93 76 96.500 71.500 96.500L59 96.500C55.800 96.500 54.500 95 53.500 92.500L50 84L46.500 92.500C45.500 95 44.200 96.500 41 96.500L28.500 96.500C24 96.500 21.500 93 24 88.500C27.500 82 32 74 34 66L23.500 66C18 66 15 59.500 19 55.500C23 51.500 33 48 39.500 46C38 44 37 41 37 38C37 30.500 42.500 25 50 25Z';

const FACES = {
  glad: (f) => o(45.4, 37, 1.7, f) + o(54.6, 37, 1.7, f) + s('M45.800 41.600Q50 45.400 54.200 41.600', f, 1.9),
  wink: (f) => o(45.4, 37, 1.7, f) + s('M52.600 37.400Q54.600 35.600 56.600 37.400', f, 1.9) + s('M45.800 41.600Q50 45.400 54.200 41.600', f, 1.9),
  wow: (f) => o(45.4, 36.4, 1.9, f) + o(54.6, 36.4, 1.9, f) + e(50, 42.6, 2, 2.5, f),
  sad: (f) => o(45.4, 38, 1.7, f) + o(54.6, 38, 1.7, f) + s('M46 44Q50 41 54 44', f, 1.9),
  calm: (f) => s('M43.400 37.400Q45.400 39.200 47.400 37.400', f, 1.8) + s('M52.600 37.400Q54.600 39.200 56.600 37.400', f, 1.8) + s('M47 42.400Q50 44.200 53 42.400', f, 1.8),
  sly: (f) => s('M43 35.400L47.600 36.800', f, 1.9) + s('M57 35.400L52.400 36.800', f, 1.9) + s('M46 42.600Q51 44.600 54.600 41', f, 1.9),
  none: () => '',
};

export function meeple(color = 'o', face = 'glad', ink = 'k') {
  return p(BODY, color) + FACES[face](col(ink));
}

// Шапки сидят на голове: макушка на высоте 25.
const HAT = {
  crown: p('M37 30L34.500 13L43 20.500L50 9.500L57 20.500L65.500 13L63 30Z', 'y') + o(50, 23, 2, 'r'),
  cone: p('M50 2L61 29Q50 33 39 29Z', 'v') + o(50, 3, 3, 'y') + o(47, 20, 1.800, 'y') + o(53, 25, 1.800, 'y'),
  wizard: p('M54 0L62 27H38Z', 'n') + e(50, 28, 20, 3.800, 'n') + o(50, 16, 2, 'y'),
  cowboy: p('M39 27Q38 11 45 13Q50 17 55 13Q62 11 61 27Z', 's') + p('M26 23Q32 30 50 29Q68 30 74 23Q70 35 50 34Q30 35 26 23Z', 's') + q(39, 23.500, 22, 3, 'y'),
  fedora: p('M39 27Q39 12 46 14Q50 17 54 14Q61 12 61 27Z', 'n') + e(50, 28.500, 20, 3.600, 'n') + q(39, 22, 22, 4, 'e'),
  space: `<circle cx="50" cy="37" r="18" fill="#fff" fill-opacity=".28" stroke="#fff6e9" stroke-width="4"/>` + s('M40 28Q43 24 47 23.500', 'w', 2.4),
  chef: o(42, 17, 7, 'w') + o(58, 17, 7, 'w') + o(50, 13, 8.500, 'w') + q(40, 19, 20, 11, 'w', 2) + s('M40 28H60', 'c', 1.5),
  pirate: p('M26 28Q32 9 50 10Q68 9 74 28Q50 20 26 28Z', 'k') + o(50, 17, 3, 'w') + q(48.500, 19, 3, 3, 'w'),
  viking: p('M37 31Q37 16 50 16Q63 16 63 31Z', 'e') + p('M38 27Q26 26 26 12Q32 20 39 20Z', 'w') + p('M62 27Q74 26 74 12Q68 20 61 20Z', 'w') + q(36, 28, 28, 4, 's', 1),
  cat: p('M37 34L36 14L49 25Z', 'k') + p('M63 34L64 14L51 25Z', 'k') + p('M39.500 27L39.300 20L44 24Z', 'p') + p('M60.500 27L60.700 20L56 24Z', 'p'),
  top: q(39, 6, 22, 21, 'k', 2) + q(31, 25, 38, 5, 'k', 2.500) + q(39, 19, 22, 4, 'r'),
  pith: p('M36 28Q36 11 50 11Q64 11 64 28Z', 'c') + e(50, 28.500, 20, 3.800, 'c') + q(37, 23, 26, 3, 's'),
  kasa: p('M50 9L75 29Q50 35 25 29Z', 'c') + s('M50 10L42 30M50 10L58 30', 's', 1),
  turban: e(50, 25, 17, 9, 'w') + s('M34 27Q46 14 64 20M36 31Q52 20 66 26', 'c', 2.4) + e(50, 17, 10, 6, 'w') + o(50, 24, 3.4, 'r') + s('M50 20Q48 12 54 8', 'y', 2.6),
  bow: p('M50 22L34 12V31Z', 'w') + p('M50 22L66 12V31Z', 'w') + o(50, 22, 4, 'y'),
  knight: p('M35 46V34Q35 18 50 18Q65 18 65 34V46Q57 50 50 50Q43 50 35 46Z', 'e') + q(39, 34, 22, 4.500, 'k', 1) + p('M50 18Q52 4 66 8Q58 11 55 19Z', 'r'),
  sleep: p('M36 31Q38 14 54 13Q70 13 74 26Q64 20 62 31Z', 'v') + o(75, 28, 4, 'w') + q(35, 28, 29, 5, 'w', 2.500),
  band: q(36.500, 28, 27, 5, 'r', 1) + p('M63 30L75 24L73 31L78 35L63 33Z', 'r'),
  cap: p('M37 29Q37 15 50 15Q63 15 63 29Z', 'b') + p('M58 26Q72 26 73 31Q64 32 50 30Z', 'n') + o(50, 15.500, 2, 'n'),
  hard: p('M36 29Q36 13 50 13Q64 13 64 29Z', 'y') + q(33, 27, 34, 4.500, 'y', 2) + o(50, 21, 4, 'w'),
  leaf: p('M50 27Q38 22 40 9Q51 12 50 27Z', 'g') + p('M50 27Q62 23 62 12Q51 14 50 27Z', 'l'),
  wreath: [196, 216, 236, 256, 284, 304, 324, 344].map((a) => { const x = 50 + 13.5 * Math.cos(a * Math.PI / 180), y = 38 + 13.5 * Math.sin(a * Math.PI / 180); return `<g transform="rotate(${a < 270 ? a + 125 : a + 55} ${x} ${y})">${e(x, y, 2.6, 5.2, 'g')}</g>`; }).join(''),
  beret: p('M33 26Q34 13 52 13Q69 14 67 24Q58 30 33 26Z', 'r') + s('M51 13L52 9', 'r', 2.4),
  jester: p('M37 30Q32 14 20 20Q28 8 42 14L50 24L58 14Q72 8 80 20Q68 14 63 30Z', 'r') + p('M50 24L58 14Q72 8 80 20Q68 14 63 30H50Z', 'y') + o(20, 21, 3, 'y') + o(80, 21, 3, 'r'),
  antenna: s('M45 26L40 12M55 26L60 12', 'k', 2.4) + o(40, 11, 3, 'y') + o(60, 11, 3, 'y'),
  hood: p('M32 50Q30 18 50 13Q70 18 68 50L60 46Q63 30 50 29Q37 30 40 46Z', 'd'),
  spikes: p('M37 30L35 19L42 23L45 12L50 21L55 12L58 23L65 19L63 30Z', 'l'),
  bandit: q(35.500, 34, 29, 6, 'k', 3) + o(45, 37, 1.700, 'w') + o(55, 37, 1.700, 'w'),
  ear: p('M41 27Q34 8 42 6Q48 8 48 25Z', 'w') + p('M59 27Q66 8 58 6Q52 8 52 25Z', 'w'),
};

// Предметы держит правая рука (78, 58); через L() то же самое в левой.
// Метки [ ] отделяют то, что принадлежит миплу: на широкой обложке фон повторяется по бокам, а это нет.
const L = (x) => `<!--[--><g transform="translate(100 0) scale(-1 1)">${x}</g><!--]-->`;
const card = (f = 'w', mark = 'r', turn = 12, x = 72, y = 38) => q(x, y, 16, 23, f, 2.500, turn) + o(x + 8, y + 11.5, 3.600, mark);
const die = (x, y, k = 16, f = 'w', turn = 10, dot = 'k') => `<g transform="rotate(${turn} ${x + k / 2} ${y + k / 2})">${q(x, y, k, k, f, k * .22)}${[[.28, .28], [.72, .72], [.5, .5], [.72, .28], [.28, .72]].map(([a, b]) => o(x + k * a, y + k * b, k * .085, dot)).join('')}</g>`;
const IT = {
  card: card(), cards: card('w', 'b', -14, 68, 38) + card('w', 'r', 10, 76, 37),
  blank: q(72, 38, 17, 22, 'w', 2.500, 10) + s('M76.500 45L84 46.400M75.600 49.500L83 51', 'e', 1.8),
  dice: die(70, 40), bomb: o(79, 51, 9.500, 'k') + s('M84 43Q87 37 92 39', 'c', 2.4) + o(92, 38.500, 3, 'y') + s('M74 47.500Q76 44.500 79 44.600', 'e', 1.8),
  sword: q(77, 22, 4.500, 34, 'w', 1) + p('M77 22L79.250 16L81.500 22Z', 'w') + q(71, 53, 16.500, 4, 'y', 2) + q(77, 56, 4.500, 9, 's', 2),
  shield: p('M68 44H90V56Q90 67 79 72Q68 67 68 56Z', 'w') + p('M79 44H90V56Q90 67 79 72Z', 'b'),
  coin: o(80, 50, 8.500, 'y') + o(80, 50, 5.500, '#e79f1c'), coins: o(76, 60, 6, 'y') + o(84, 55, 6, '#e79f1c') + o(78, 48, 6, 'y'),
  letter: q(68, 42, 24, 17, 'w', 2, -8) + s('M69.500 45.500L80 52L89.500 42.500', 'p', 2) + o(80, 52, 2.800, 'r'),
  lens: s('M82 60L88 70', 's', 5) + `<circle cx="78" cy="51" r="10" fill="#dff1f7" stroke="${C.k}" stroke-width="3.600"/>`,
  brush: q(77, 30, 4.500, 32, 's', 2, 18) + p('M80 31Q82 20 89 20Q90 28 85 33Z', 'r'),
  pencil: `<g transform="rotate(22 80 48)">${q(76.500, 32, 7, 30, 'y')}${p('M76.500 32L80 24L83.500 32Z', 'c')}${q(76.500, 60, 7, 4, 'p')}</g>`,
  hammer: q(77, 40, 4.500, 28, 's', 2, 10) + q(70, 34, 20, 10, 'e', 2, 10),
  wheat: s('M80 66Q80 44 82 30', 'y', 2.4) + [34, 41, 48].map((y) => e(77.500, y + 3, 2.300, 4.600, 'y') + e(85, y, 2.300, 4.600, 'y')).join(''),
  sushi: e(80, 53, 12, 6.500, 'w') + p('M67 50Q80 38 93 50Q80 47 67 50Z', 'o') + q(77.500, 43.500, 5, 14, 'k', 1),
  gem: p('M70 46L75 39H86L91 46L80.500 60Z', 'a') + p('M75 46H86L80.500 60Z', '#5faed2'),
  flower: s('M80 66V52', 'g', 2.6) + [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a} 80 47)">${e(80, 41, 4, 5.600, 'p')}</g>`).join('') + o(80, 47, 3.600, 'y'),
  skull: o(80, 48, 10, 'w') + q(75, 54, 10, 8, 'w', 2) + o(76.300, 48.500, 2.700, 'k') + o(83.700, 48.500, 2.700, 'k') + p('M80 52L78.500 55H81.500Z', 'k'),
  tile: q(70, 41, 18, 18, 'g', 2, 10) + s('M72 51.500Q80 47 86.500 52.500', 'c', 4),
  bird: p('M68 50Q72 40 82 42Q90 43 90 50Q86 60 76 58Q70 57 68 50Z', 'a') + p('M89 47L96 49L89 51.500Z', 'y') + o(85, 47.500, 1.500, 'k') + p('M74 49Q80 45 84 52Q78 57 74 49Z', 'b'),
  key: `<circle cx="80" cy="42" r="6" fill="none" stroke="${C.y}" stroke-width="4"/>` + s('M80 48V66M80 60H86M80 66H85', 'y', 4),
  mic: s('M80 66V54', 'k', 4) + o(80, 46, 7, 'e') + s('M75 43H85M75 48H85', 'k', 1.4),
  talk: p('M66 22H92Q96 22 96 26V38Q96 42 92 42H80L72 50V42H66Q62 42 62 38V26Q62 22 66 22Z', 'w'),
  sand: q(71, 34, 18, 4, 's', 2) + q(71, 60, 18, 4, 's', 2) + p('M73.500 38H86.500Q86.500 46 81.500 49Q86.500 52 86.500 60H73.500Q73.500 52 78.500 49Q73.500 46 73.500 38Z', 'w') + p('M75 60Q80 52 85 60Z', 'y') + p('M76 43H84Q83 46.500 80 48Q77 46.500 76 43Z', 'y'),
  block: q(68, 46, 25, 8, 'c', 1.500, -10), gun: p('M68 48H92V54H80L77 65H70L73 54H68Z', 'k'),
  hex: p('M80 39L90 44.500V55.500L80 61L70 55.500V44.500Z', 'y') + p('M80 44L85.500 47V53L80 56L74.500 53V47Z', 's'),
  beetle: e(80, 51, 8, 10, 'k') + o(80, 41, 4.500, 'k') + s('M80 44V60', 'e', 1.5) + s('M72 47L67 44M72 52H66M73 57L68 60M88 47L93 44M88 52H94M87 57L92 60', 'k', 2),
  bag: p('M69 49Q80 42 91 49Q96 68 80 69Q64 68 69 49Z', 's') + q(73, 42, 14, 6, 'c', 2), beer: q(70, 44, 16, 20, 'y', 2) + s('M86 49H91V58H86', 'y', 3) + o(73, 44, 4, 'w') + o(79, 42, 5, 'w') + o(84.500, 44.500, 3.600, 'w'),
  pig: o(80, 52, 10, 'p') + e(80, 54, 4.800, 3.600, '#e2657f') + o(78.300, 54, 1, 'k') + o(81.700, 54, 1, 'k') + o(76, 48.500, 1.300, 'k') + o(84, 48.500, 1.300, 'k') + p('M71 46L70 39L77 43Z', 'p') + p('M89 46L90 39L83 43Z', 'p'),
  sheep: o(76, 50, 6, 'w') + o(84, 50, 6, 'w') + o(80, 46, 6, 'w') + o(80, 54, 6, 'w') + e(90, 50, 4, 5, 'k') + s('M76 58V63M84 58V63', 'k', 2.4),
  torch: q(77.500, 46, 5, 22, 's', 2) + p('M80 24Q90 36 87 43Q84 49 80 49Q76 49 73 43Q70 36 80 24Z', 'y') + p('M80 34Q85 40 83 44Q82 47 80 47Q78 47 77 44Q75 40 80 34Z', 'o'),
  camera: q(68, 44, 24, 16, 'k', 3) + o(80, 52, 5.500, 'a') + q(72, 40.500, 8, 5, 'k', 1), domino: q(68, 44, 26, 13, 'w', 2, -8) + s('M80.200 44.500L81.800 57', 'e', 1.5) + o(74.500, 51.500, 2.200, 'g') + o(87.500, 49.500, 2.200, 'y'),
  panda: o(80, 50, 10, 'w') + o(72, 42, 4, 'k') + o(88, 42, 4, 'k') + e(76, 49.500, 2.600, 3.400, 'k') + e(84, 49.500, 2.600, 3.400, 'k') + e(80, 54.500, 2, 1.400, 'k'),
  steak: p('M66 50Q68 40 80 41Q93 42 92 52Q90 61 78 59Q66 60 66 50Z', 'r') + o(84, 49, 3.500, 'w'), virus: o(80, 50, 8, 'l') + [0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a} 80 50)">${q(79, 37.500, 2, 6, 'l')}${o(80, 37.500, 2.200, 'l')}</g>`).join('') + o(77, 48, 1.800, 'g') + o(83, 52, 2.200, 'g'),
  hat: q(66, 40, 26, 4, 'n', 2) + q(71, 26, 16, 15, 'n', 1), wand: s('M74 64L88 36', 'k', 3.4) + p('M88 28L90 34L96 35L91.500 39L93 45L88 41.500L83 45L84.500 39L80 35L86 34Z', 'y'),
  umbrella: p('M64 44Q66 28 80 27Q94 28 96 44Q91 40 88 44Q84 40 80 44Q76 40 72 44Q69 40 64 44Z', 'r') + s('M80 44V64Q80 68 84 67', 'k', 2.6), apple: o(76.500, 52, 6.500, 'r') + o(83, 52, 6.500, 'r') + s('M80 46Q80 41 84 40', 'g', 2.4),
  camel: p('M10 104V86Q8 70 24 70Q34 60 46 70Q58 60 68 70Q76 72 78 62V50Q78 42 86 42H95Q99 42 99 47Q99 51 94 51H88V68Q88 82 78 86V104H68V88H22V104Z', 's') + o(88, 46, 1.5, 'k') + q(38, 68, 22, 13, 'v', 4),
  uno: q(66, 38, 15, 22, 'b', 2.500, -16) + q(73, 36, 15, 22, 'y', 2.500, 0) + q(80, 38, 15, 22, 'g', 2.500, 16),
};

// Декорации позади мипла.
const sky = [[12, 14, 1.4], [27, 8, 1], [76, 9, 1.3], [90, 21, 1], [8, 34, 1], [92, 40, 1.4], [20, 26, .9], [66, 16, .9]];
const BACK = {
  stars: sky.map(([x, y, r]) => o(x, y, r, 'w')).join(''), moon: o(80, 20, 11, 'y') + o(75, 17, 9.500, 'var(--bg)'), sun: o(80, 20, 11, 'y'),
  ground: e(50, 101, 62, 16, '#00000022'), hill: p('M0 78Q26 60 52 74T100 68V100H0Z', '#00000022'),
  castle: p('M8 96V40H14V46H20V40H26V46H32V40H38V96ZM62 96V40H68V46H74V40H80V46H86V40H92V96ZM36 96V58H64V96Z', '#00000026'),
  city: p('M4 96V50H18V38H32V62H44V96ZM56 96V44H66V30H78V54H96V96Z', '#00000026'),
  trees: p('M14 34L28 66H0ZM14 50L30 84H-2ZM86 34L100 66H72ZM86 50L102 84H70Z', '#00000026'),
  waves: p('M0 74Q12 66 25 74T50 74T75 74T100 74V100H0Z', '#ffffff30') + p('M0 84Q12 76 25 84T50 84T75 84T100 84V100H0Z', '#ffffff40'),
  desert: p('M0 72Q30 54 60 72T100 66V100H0Z', '#00000018') + p('M0 84Q40 70 100 86V100H0Z', '#00000018'),
  rails: s('M-4 90H104M-4 97H104', '#00000040', 2.6) + s('M6 87V100M22 87V100M38 87V100M54 87V100M70 87V100M86 87V100', '#00000040', 2.6),
  train: '<!--[-->' + q(2, 46, 34, 26, 'k', 3) + q(8, 34, 9, 14, 'k', 1) + q(20, 38, 14, 12, 'k', 2) + q(23, 50, 9, 9, 'y', 1) + o(10, 75, 6, 'k') + o(26, 75, 6, 'k') + o(12, 26, 5, '#ffffff80') + o(20, 18, 7, '#ffffff60') + '<!--]-->',
  mars: o(16, 80, 30, '#00000022') + o(86, 24, 9, '#ffffff40') + e(86, 24, 15, 2.600, '#ffffff60'), planet: o(20, 26, 12, 'y') + s('M4 32Q20 32 36 18', 'w', 2.6),
  robot: q(4, 26, 26, 24, 'k', 4) + q(8, 50, 7, 30, 'k', 2) + q(20, 50, 7, 30, 'k', 2) + q(9, 32, 16, 6, 'y', 2) + q(24, 38, 14, 5, 'k', 2),
  tower: [0, 1, 2, 3, 4, 5].map((i) => q(4 + (i % 2) * 3, 86 - i * 9, 26 - (i % 2) * 3, 7.500, i % 2 ? 'c' : '#e2bd86', 1.500, i === 5 ? -9 : 0)).join(''),
  sheet: q(4, 14, 40, 30, 'w', 3, -8) + s('M12 34Q18 18 24 30T38 24', 'o', 2.6), picture: q(4, 16, 34, 40, 'w', 3, -7) + p('M8 50Q18 26 24 40T36 32L38 48Z', 'v') + o(16, 28, 4, 'y'),
  tiles: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((i) => q((i % 4) * 25 + 1.5, Math.floor(i / 4) * 25 + 1.5, 22, 22, ['#ffffff30', '#00000018', '#ffc23c70', '#ffffff18'][(i * 3 + (i >> 2)) % 4], 4)).join(''),
  patch: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => q((i % 3) * 33.4, Math.floor(i / 3) * 33.4, 33.4, 33.4, ['#f58ba0', '#ffc23c', '#8ccbe8', '#b9d67a', '#fff6e9'][(i * 2 + (i > 4)) % 5])).join('') + s('M33.400 0V100M66.800 0V100M0 33.400H100M0 66.800H100', '#ffffff90', 1.4),
  cards: q(6, 20, 20, 28, '#ffffff45', 3, -14) + q(74, 14, 20, 28, '#ffffff45', 3, 12) + q(8, 58, 20, 28, '#ffffff30', 3, 8),
  words: [[4, 12, 26], [36, 8, 28], [70, 14, 26], [2, 74, 24], [74, 78, 24]].map(([x, y, w], i) => q(x, y, w, 11, i === 1 ? 'r' : i === 2 ? 'b' : '#ffffff70', 2.500)).join(''),
  marks: s('M12 26Q12 16 20 16T27 25Q26 31 20 33V38', 'w', 4) + o(20, 45, 2.600, 'w') + s('M78 14Q78 7 84.500 7T91 14Q90 19 84.500 21V25', '#ffffff80', 3) + o(84.5, 30.5, 2, '#ffffff80'),
  fire: p('M0 100V76Q8 82 10 66Q20 78 24 60Q34 78 40 70Q50 86 62 68Q66 78 76 58Q80 78 90 66Q94 82 100 74V100Z', 'y') + p('M0 100V88Q12 92 16 80Q26 94 40 84Q52 96 64 84Q76 94 84 80Q92 94 100 88V100Z', 'r'),
  tentacle: s('M2 100Q14 72 4 50Q-2 34 12 28Q22 26 20 36', 't', 8) + s('M98 100Q84 78 94 54Q100 40 88 32', 't', 8),
  door: o(50, 56, 46, '#00000030') + o(50, 56, 37, '#00000030') + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<g transform="rotate(${a} 50 56)">${o(50, 14.500, 2.400, '#ffffff80')}</g>`).join(''),
  snow: sky.map(([x, y, r]) => o(x, y + 4, r * 2, 'w')).join('') + p('M0 84Q30 74 60 84T100 82V100H0Z', 'w'), web: s('M0 0L40 40M0 22Q14 20 22 0M0 42Q30 38 42 0', '#ffffff60', 1.6),
  hexes: [[14, 22], [86, 22], [14, 60], [86, 60], [50, 4]].map(([x, y]) => p(`M${x} ${y - 13}L${x + 11} ${y - 6.5}V${y + 6.5}L${x} ${y + 13}L${x - 11} ${y + 6.5}V${y - 6.5}Z`, '#ffffff38')).join(''),
  island: p('M10 88Q50 60 90 88Z', 'c') + s('M16 84Q18 58 12 44', 's', 4) + p('M12 44Q0 36 -4 46Q6 44 12 46Q10 34 22 34Q18 40 14 45Q28 40 30 50Q20 46 12 46Z', 'g'),
  boom: p('M50 -4L60 18L82 4L78 28L104 28L86 46L104 66L78 64L80 90L50 74L20 90L22 64L-4 66L14 46L-4 28L22 28L18 4L40 18Z', '#ffffff38'),
  salute: [[18, 24, 'y'], [84, 18, 'a'], [80, 74, 'p']].map(([x, y, f]) => [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<g transform="rotate(${a} ${x} ${y})">${q(x - 1, y - 14, 2, 8, f, 1)}</g>`).join('')).join(''),
  ghosts: at(-2, 14, .38, p(BODY, '#ffffff60')) + at(64, 10, .38, p(BODY, '#ffffff60')), numbers: s('M10 20L16 15V36', 'w', 4) + s('M78 18Q90 10 90 20Q90 26 78 36H92', 'w', 4), maze: s('M8 8H40V24H24V40H8V60M92 8H64V24H78V40H92V70M8 92V76H24', '#ffffff50', 4),
};
const PAL = { // Соперник рядом
  duel: (f) => `<!--[-->${at(56, 34, .62, `<g transform="translate(100 0) scale(-1 1)">${meeple(f, 'sly')}</g>`)}<!--]-->`,
};

// Код игры → фон, цвет мипла, лицо, шапка, предмет, декорация и друзья.
const G = {
  1: ['y', 'k', 'sly', 'cat', IT.bomb, ''], 2: ['c', 'o', 'glad', 'fedora', '', BACK.words], 3: ['p', 'o', 'wow', 'cone', IT.mic, BACK.boom], 4: ['a', 'w', 'calm', 'ear', '', BACK.picture + L(BACK.moon)], 5: ['v', 'y', 'wow', 'jester', '', BACK.picture],
  6: ['l', 'o', 'sly', 'viking', IT.sword, BACK.hill], 7: ['g', 'r', 'glad', '', IT.tile, BACK.tiles], 8: ['o', 'w', 'glad', '', IT.sheep, BACK.hexes], 9: ['a', 'r', 'glad', 'cap', '', BACK.rails + BACK.train], 10: ['y', 'b', 'glad', 'wreath', '', p('M-6 96L26 40L58 96Z', '#00000026') + p('M50 96L80 50L110 96Z', '#0000001c')],
  11: ['d', 'y', 'sly', 'wreath', '', PAL.duel('a')], 12: ['c', 't', 'glad', '', IT.bag, BACK.city], 13: ['n', 'w', 'wow', '', IT.virus, L(IT.virus)], 14: ['e', 'o', 'wow', 'hard', IT.torch, BACK.door], 15: ['n', 'e', 'sly', 'cat', '', BACK.stars + BACK.moon],
  16: ['r', 'w', 'wow', '', L(q(73, 36, 14, 24, 'g', 4) + q(77, 27, 6, 11, 'g', 2)) + q(69, 38, 21, 25, 'b', 2, 8) + s('M74 40.500L71 61.500', 'w', 1.8), BACK.web], 17: ['w', 'v', 'wow', '', '', o(18, 24, 15, '#ffc23c') + o(82, 24, 15, '#8ccbe8') + o(18, 78, 13, '#b9d67a') + o(84, 78, 13, '#f58ba0')], 18: ['t', 'y', 'wow', '', IT.block, BACK.tower], 19: ['b', 'y', 'glad', 'beret', IT.pencil, BACK.sheet], 20: ['a', 'r', 'sly', 'pirate', IT.coin, BACK.waves],
  21: ['l', 'v', 'sly', '', IT.pig, BACK.cards], 22: ['k', 'w', 'wow', '', IT.uno, ''], 23: ['t', 'w', 'wow', '', IT.sand, L(IT.talk)], 24: ['r', 'c', 'sly', 'fedora', IT.lens, BACK.marks], 25: ['p', 'r', 'glad', 'bow', IT.letter, ''], 26: ['k', 'o', 'sly', 'hood', IT.coin, BACK.city.replaceAll('#00000026', '#ffffff18')],
  27: ['b', 'e', 'none', 'knight', IT.sword, BACK.castle], 28: ['a', 'g', 'glad', '', IT.wheat, BACK.hill + BACK.robot], 29: ['a', 'g', 'calm', '', IT.bird, BACK.trees], 30: ['#d9593a', 'w', 'glad', 'space', '', BACK.stars + BACK.mars], 31: ['g', 'l', 'wow', 'spikes', IT.steak, BACK.trees], 32: ['k', 't', 'wow', 'space', IT.torch, BACK.stars],
  33: ['v', 'c', 'wow', 'fedora', '', BACK.stars + BACK.tentacle], 34: ['s', 'y', 'sly', 'viking', IT.hammer, BACK.castle], 35: ['t', 'y', 'wow', 'pith', IT.gem, BACK.waves], 36: ['v', 'y', 'sly', 'bandit', IT.bag, BACK.maze], 37: ['n', 'p', 'glad', '', '', BACK.salute], 38: ['k', 'w', 'calm', '', '', BACK.numbers + BACK.stars], 39: ['b', 'o', 'glad', 'space', '', BACK.stars + BACK.planet], 40: ['p', 'v', 'calm', 'sleep', '', BACK.moon.replace('var(--bg)', C.p)],
  41: ['b', 'w', 'glad', '', '', BACK.tiles], 42: ['d', 'c', 'glad', 'top', IT.gem, BACK.stars], 43: ['g', 'y', 'glad', 'crown', IT.domino, BACK.castle], 44: ['p', 'b', 'calm', '', '', BACK.patch], 45: ['y', 'r', 'sly', 'turban', '', PAL.duel('t')], 46: ['l', 'k', 'glad', 'antenna', IT.beetle, BACK.hexes], 47: ['w', 'k', 'wow', '', '', p('M8 24L18 12L28 24L18 36Z', 'r') + e(82, 24, 13, 7, 'g') + s('M8 74Q14 64 20 74T32 74', 'v', 7) + p('M74 74L84 64L94 74L84 84Z', 'v')], 48: ['l', 'r', 'glad', 'crown', IT.dice, BACK.castle],
  49: ['g', 'o', 'glad', 'pith', IT.wheat, BACK.hill], 50: ['e', 'k', 'glad', 'top', IT.beer, BACK.city], 51: ['g', 't', 'calm', 'leaf', IT.wand, BACK.trees + BACK.moon.replace('var(--bg)', C.g)], 52: ['b', 'y', 'glad', '', IT.shield, L(IT.sword) + BACK.hill], 53: ['v', 'y', 'sly', 'crown', IT.coins, BACK.castle], 54: ['#e9a24a', 'k', 'sly', 'cowboy', IT.gun, BACK.desert + BACK.sun], 55: ['c', 'r', 'sly', '', IT.apple, L(IT.coin) + BACK.city], 56: ['y', 'r', 'wow', '', IT.camel, BACK.desert],
  57: ['r', 'l', 'sly', 'spikes', '', BACK.city + BACK.boom], 58: ['a', 'v', 'sly', 'cone', IT.shield, BACK.hill], 59: ['p', 'w', 'glad', 'chef', IT.sushi, ''], 60: ['v', 'w', 'wow', '', IT.cards, BACK.cards], 61: ['d', 'p', 'sly', '', IT.skull, L(IT.flower)], 62: ['v', 'w', 'wow', 'none', '', BACK.stars + BACK.ghosts], 63: ['n', 'r', 'sly', 'space', '', BACK.stars + PAL.duel('a')], 64: ['r', 'e', 'none', 'knight', IT.sword, PAL.duel('l')],
  65: ['c', 'b', 'glad', 'top', IT.umbrella, ''], 66: ['g', 'c', 'calm', 'leaf', '', BACK.hexes + BACK.trees], 67: ['k', 'y', 'wow', '', IT.torch, BACK.web + BACK.castle.replaceAll('#00000026', '#ffffff1c')], 68: ['a', 'y', 'glad', '', IT.pencil, L(IT.blank)], 69: ['a', 'y', 'glad', 'fedora', '', BACK.words + PAL.duel('g')], 70: ['w', 'b', 'glad', '', '', q(4, 4, 14, 28, 'r') + q(18, 18, 14, 14, 'r') + q(68, 6, 28, 14, 'g') + q(82, 20, 14, 14, 'g') + q(2, 72, 14, 26, 'y') + q(84, 72, 14, 26, 'o')],
  71: ['#e3a457', 'n', 'sly', 'hood', IT.sword, BACK.desert + BACK.sun], 72: ['t', 'o', 'wow', 'bandit', IT.coins, BACK.fire], 73: ['a', 'o', 'glad', 'hard', IT.dice, BACK.city], 74: ['r', 'y', 'wow', '', IT.bomb, BACK.boom], 75: ['k', 'e', 'calm', 'hood', '', BACK.marks], 76: ['l', 'w', 'glad', 'kasa', IT.panda, BACK.trees], 77: ['a', 'p', 'calm', 'kasa', IT.umbrella, p('M-4 92L36 34L76 92Z', '#ffffff50')], 78: ['#e9a24a', 's', 'none', 'bandit', IT.bag, BACK.rails + BACK.train],
  79: ['#7fa3b8', 'g', 'sad', '', IT.torch, BACK.snow], 80: ['p', 'v', 'wow', '', IT.pencil, BACK.sheet],
};

// У новых игр обложка собирается сама: фон, шапка и предмет берутся из набора жанра, а код игры выбирает сочетание.
const KIT = {
  'Стратегия': [['crown', 'wreath', 'top', 'beret'], ['hammer', 'coins', 'letter', 'hex'], ['castle', 'hexes', 'island', 'hill']], 'Евро': [['hard', 'leaf', 'kasa', 'cap', 'beret'], ['wheat', 'hammer', 'coins', 'sheep', 'bag'], ['hill', 'trees', 'tiles', 'waves']],
  'Приключение': [['pith', 'wizard', 'hood', 'cowboy', 'viking'], ['torch', 'sword', 'key', 'bag'], ['castle', 'web', 'trees', 'desert']], 'Карточная': [['jester', 'top', 'bow', 'cone'], ['cards', 'card'], ['cards', 'stars', 'salute']],
  'Колодострой': [['wizard', 'turban', 'antenna'], ['cards', 'wand', 'gem'], ['stars', 'cards', 'planet']], 'Война': [['viking', 'knight', 'band', 'spikes'], ['sword', 'shield', 'bomb'], ['castle', 'fire', 'hill', 'boom']],
  'Экономика': [['top', 'hard', 'fedora'], ['coins', 'coin', 'bag', 'letter'], ['city', 'rails', 'waves']], 'Детектив': [['fedora', 'cap', 'hood'], ['lens', 'letter', 'key', 'camera'], ['door', 'city', 'maze', 'marks']],
  'Блеф и роли': [['bandit', 'hood', 'fedora'], ['skull', 'letter', 'cards'], ['moon', 'marks', 'door']], 'Вечеринка': [['cone', 'jester', 'beret'], ['mic', 'talk', 'beer', 'sand'], ['salute', 'boom', 'stars']],
  'Слова': [['beret', 'bow', 'cone'], ['talk', 'pencil', 'letter', 'sand'], ['words', 'sheet', 'marks']], 'Логика': [['', 'antenna', 'cap'], ['tile', 'hex', 'block', 'domino'], ['tiles', 'hexes', 'maze', 'patch']],
  'Ловкость': [['band', 'cap', 'cat'], ['block', 'sand', 'apple'], ['boom', 'tower', 'stars']], 'Семейная': [['leaf', 'bow', 'cat', 'cap'], ['dice', 'apple', 'flower', 'sheep', 'bird'], ['sun', 'hill', 'trees', 'waves']],
};
const PAINT = [['t', 'y'], ['g', 'w'], ['v', 'y'], ['b', 'o'], ['r', 'w'], ['a', 'r'], ['p', 'n'], ['l', 'r'], ['c', 't'], ['y', 'n'], ['d', 'y'], ['n', 'a'], ['s', 'y'], ['e', 'r']];
const own = {}, taken = new Set();
function made(code, genres, salt = 0) {
  const n = (k) => Math.floor((Math.sin(code * 12.9898 + k * 78.233 + salt * 3.7) * 43758.5453 % 1 + 1) % 1 * 997), pick = (list, k) => list[n(k) % list.length];
  const [hats, items, backs] = KIT[genres[0]] || KIT['Семейная'], second = KIT[genres[1]], [bg, body] = PAINT[code % PAINT.length], hat = pick(hats, 1);
  const face = hat === 'knight' ? 'none' : pick(['glad', 'wink', 'wow', 'calm', 'sly'], 2), item = pick(second && n(5) % 2 ? second[1] : items, 3), scene = pick(backs, 4), key = [bg, hat, item, scene].join();
  if (taken.has(key) && salt < 40) return made(code, genres, salt + 1);
  taken.add(key); return [bg, body, face, hat, IT[item] || '', BACK[scene] || ''];
}

export function cover(code, genres = [], wide = false) {
  const [bg, body, face, hat, item, back] = G[code] || (own[code] ||= made(code, genres));
  // На тёмном мипле лицо светлое.
  const ink = ['k', 'n', 'd', 'v', 'b', 't', 's', 'g', 'r'].includes(body) ? 'w' : 'k';
  const side = wide && back ? back.replace(/<!--\[-->.*?<!--\]-->/gs, '') : '';
  const sides = side && `<g transform="scale(-1 1)">${side}</g><g transform="translate(200 0) scale(-1 1)">${side}</g>`;
  const inner = `${sides}${back || ''}${meeple(body, face, ink)}${HAT[hat] || ''}${item || ''}`;
  return `<svg class="cover" viewBox="${wide ? '-42 -3 184 103' : '0 0 100 100'}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style="--bg:${col(bg)}"><path d="M-99 -99H199V199H-99Z" fill="${col(bg)}"/>${inner}</svg>`;
}
export const coverColor = (code) => col((G[code] || PAINT[code % PAINT.length])[0]);

// Мипл-проводник для шапок экранов, загрузки и пустых мест.
const POSE = {
  hello: () => meeple('o', 'glad') , pick: () => meeple('o', 'wink') + IT.wand, find: () => meeple('o', 'wow') + IT.lens, saved: () => meeple('o', 'calm') + IT.cards,
  event: () => meeple('o', 'glad') + HAT.cone + IT.mic, price: () => meeple('o', 'glad') + IT.coins, staff: () => meeple('o', 'wink') + HAT.cap + IT.blank, lost: () => meeple('o', 'sad') + BACK.marks.replaceAll('#fff6e9', C.o).replaceAll('#ffffff80', '#ff5a2080'), route: () => meeple('o', 'glad') + HAT.crown + IT.dice,
};
export const guide = (pose = 'hello') => `<svg class="guide" viewBox="0 0 100 100" aria-hidden="true">${(POSE[pose] || POSE.hello)()}</svg>`;
export const pawn = () => `<svg viewBox="12 22 76 77" aria-hidden="true"><path d="${BODY}"/></svg>`;
