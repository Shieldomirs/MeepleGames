// Таблицы: база игр и данные клуба. Разделитель (; или ,) определяется сам, поэтому годится и файл из Excel, и ссылка на Google Таблицу.
import { CONFIG } from './config.js';
import { AXES, MOODS, MOOD_AXIS, GENRE_NAMES } from './pick.js';

export function parseTable(text) {
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const head = text.slice(0, text.indexOf('\n') >>> 0);
  const sep = (head.match(/;/g) || []).length >= (head.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += ch; }
    else if (ch === '"' && !cell) quoted = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [names, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  return (body || []).map((r) => Object.fromEntries(names.map((n, i) => [n.trim(), (r[i] || '').trim()])));
}

const LEVEL = { 'лёгкая': 1, 'легкая': 1, 'средняя': 2, 'сложная': 3 };
export const LEVEL_NAME = ['', 'Лёгкая', 'Средняя', 'Сложная'];
const range = (s) => { const [a, b = a] = String(s).split(/[-–]/).map(Number); return [a, b]; };

const list = (s) => (s || '').split(/\s*,\s*/).filter(Boolean);
const STEP = { 'мало': 1, 'средне': 2, 'много': 3 };
// Настроения не пишем в таблицу отдельно: чего в игре много, про то она и есть.
function moodsOf(s) {
  const order = [...MOODS].sort((a, b) => s[MOOD_AXIS[b]] - s[MOOD_AXIS[a]]), strong = order.filter((m) => s[MOOD_AXIS[m]] === 3);
  return strong.length ? strong : order.slice(0, 1);
}

export function toGame(r) {
  const s = Object.fromEntries(AXES.map(([k, name]) => [k, STEP[(r[name] || '').toLowerCase()] || 1]));
  const min = +r['От'], max = +r['До'], best = r['Лучше'] ? range(r['Лучше']) : [min, max];
  return {
    id: +r['Код'], title: r['Игра'], orig: r['Оригинал'], min, max, best, tmin: +r['Мин'], tmax: +r['Макс'], level: LEVEL[r['Сложность'].toLowerCase()] || 2,
    s, moods: moodsOf(s), genres: list(r['Жанры']).filter((g) => GENRE_NAMES.includes(g)), minis: /^да/i.test(r['Миниатюры'] || ''), photos: [], rules: +r['Правила'] || 5, pitch: r['Коротко'], about: r['Описание'], yes: r['Подойдёт'], no: r['Не подойдёт'], tip: r['Совет'],
  };
}
// Строка с ошибкой не должна ронять приложение: пропускаем её, а про ошибку скажет tools/check.py.
export const goodGame = (g) => g.id && g.title && g.min <= g.max && g.tmin <= g.tmax && g.genres.length;

async function get(url, kind = 'text') {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res[kind]();
}

export async function loadGames() {
  const [table, photos] = await Promise.all([get(CONFIG.games), get(CONFIG.photos, 'json').catch(() => ({}))]);
  return parseTable(table).map(toGame).filter(goodGame).map((g) => ({ ...g, photos: photos[g.id] || [] }));
}

export async function loadClub(code, games) {
  if (!CONFIG.clubs[code]) return null;
  const club = await get(CONFIG.clubs[code], 'json');
  const base = new URL(CONFIG.clubs[code], document.baseURI);
  const [shelves, events] = await Promise.all([get(new URL(club.shelves, base)), get(new URL(club.events, base))]);
  const byTitle = new Map(games.map((g) => [norm(g.title), g]));
  const places = new Map();
  for (const r of parseTable(shelves)) {
    const g = byTitle.get(norm(r['Игра']));
    if (g && !/^нет/i.test(r['На месте'] || '')) places.set(g.id, { shelf: r['Полка'].toUpperCase(), cell: +r['Ячейка'] });
  }
  return { ...club, code, places, events: upcoming(parseTable(events)) };
}

const DAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
// «Когда» — дата 2027-01-15 или день недели. Прошедшее не показываем, еженедельное всегда переносится на ближайший день.
export function upcoming(rows, now = new Date()) {
  return rows.map((r) => {
    const [h, m] = (r['Время'] || '19:00').split(':').map(Number);
    const day = DAYS.indexOf(r['Когда'].toLowerCase()); let at;
    if (day >= 0) { at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m); at.setDate(at.getDate() + (day - at.getDay() + 7) % 7); if (at < now) at.setDate(at.getDate() + 7); }
    else { const [y, mo, d] = r['Когда'].split('-').map(Number); at = new Date(y, mo - 1, d, h, m); }
    return { title: r['Событие'], at, weekly: day >= 0, about: r['Описание'], who: r['Кому подойдёт'], games: (r['Игры'] || '').split(/\s*,\s*/).filter(Boolean) };
  }).filter((x) => x.at >= now).sort((a, b) => a.at - b.at);
}

export const norm = (s) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim();

// Поиск прощает опечатку, лишнюю букву и чужую раскладку.
const EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.", RU = 'йцукенгшщзхъфывапролджэячсмитьбю';
const flip = (s) => [...s].map((c) => (EN.includes(c) ? RU[EN.indexOf(c)] : c)).join('');
function near(a, b) { // отличие не больше чем в одной букве
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}
export function search(games, query) {
  const raw = query.toLowerCase().trim(); if (!raw) return games;
  const score = (g, qn) => {
    const title = norm(g.title), orig = norm(g.orig || ''), words = `${title} ${orig}`.split(' ');
    if (title === qn || orig === qn) return 6;
    if (title.startsWith(qn) || orig.startsWith(qn)) return 5;
    if (words.some((w) => w.startsWith(qn))) return 4;
    if (title.includes(qn) || orig.includes(qn)) return 3;
    if ([...g.moods, ...g.genres].some((m) => norm(m).startsWith(qn)) || (g.minis && qn.length > 3 && ['миниатюры', 'фигурки'].some((m) => m.startsWith(qn)))) return 2;
    if (qn.length > 3 && words.some((w) => near(w.slice(0, qn.length), qn) || near(w, qn))) return 1;
    return 0;
  };
  for (const qn of new Set([norm(raw), norm(flip(raw))])) {
    if (!qn) continue;
    const hit = games.map((g) => [score(g, qn), g]).filter(([x]) => x).sort((a, b) => b[0] - a[0]);
    if (hit.length) return hit.map(([, g]) => g);
  }
  return [];
}
