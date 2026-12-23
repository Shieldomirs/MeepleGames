// Подбор вечера. Два правила не нарушаются никогда: игра подходит по числу людей, а весь вечер укладывается во время.
// Дальше идут факты: жанр, миниатюры и сложность. От жанра и фигурок отступаем, только если иначе показать нечего.
// Характер игры (смех, дуэль, удача…) записан тремя ступенями: мало, средне, много. Это мнение, поэтому он решает только порядок.

export const ROLES = { warm: 'Разогрев', main: 'Основная игра', more: 'Ещё одна', last: 'Финал' };
export const MOODS = ['поржать', 'атмосферно', 'подумать', 'дуэль', 'хаос', 'кооператив'];
export const TIMES = [30, 45, 60, 90, 120, 180, 240, 300, 360, 480, 600];
export const PEOPLE = [2, 3, 4, 5, 6, 7, 8];
const RULE_PACE = { new: 1.3, mix: 1, pro: .6 };

// Характер игры: ключ, колонка в таблице, что значит «мало» и что значит «много».
export const STEPS = ['', 'мало', 'средне', 'много'];
export const AXES = [
  ['laugh', 'Смех', 'серьёзная', 'хохот весь вечер'], ['vibe', 'Атмосфера', 'голые правила', 'погружает с головой'], ['think', 'Раздумья', 'думать не нужно', 'скрипят мозги'], ['duel', 'Дуэль', 'не для двоих', 'лучшая схватка один на один'],
  ['chaos', 'Хаос', 'всё под контролем', 'шум и сюрпризы'], ['coop', 'Вместе', 'каждый сам за себя', 'все заодно'], ['luck', 'Удача', 'решает голова', 'решает кубик'], ['mean', 'Вредность', 'мирная', 'подставы и предательства'],
];
export const MOOD_AXIS = { 'поржать': 'laugh', 'атмосферно': 'vibe', 'подумать': 'think', 'дуэль': 'duel', 'хаос': 'chaos', 'кооператив': 'coop' };

// Порядок жанров менять нельзя: по нему собраны ссылки на вечера. Новые добавлять в конец.
export const GENRES = [
  ['Стратегия', 'Планируете на много ходов вперёд, и ранняя ошибка помнится до конца.'], ['Евро', 'Добываете ресурсы, строите и считаете очки. Удачи мало, драк почти нет: соседу мешают тем, что занимают нужное место.'],
  ['Приключение', 'Герои, чудовища и история, которая каждый раз складывается по-новому. Много кубиков и эмоций.'], ['Карточная', 'Почти всё решают карты на руке: комбинации, взятки, удачный момент.'],
  ['Колодострой', 'Все начинают с одинаковой слабой колодой и по ходу партии покупают в неё карты получше.'], ['Война', 'Армии, захват земель и прямые столкновения. Здесь нападают, и на это не обижаются.'],
  ['Экономика', 'Деньги, рынок и торги. Выигрывает тот, кто дешевле купил и дороже продал.'], ['Детектив', 'Улики, допросы и загадки. Чаще всего ищете ответ все вместе.'],
  ['Блеф и роли', 'Кто-то за столом врёт, и это часть игры. Тайные роли, обвинения и честные глаза.'], ['Вечеринка', 'Простые правила, много людей и громкий смех. Очки никто не помнит.'],
  ['Слова', 'Объясняете, угадываете и придумываете ассоциации. Нужны друзья, которые говорят на одном языке.'], ['Логика', 'Чистая головоломка: фигуры, узоры и ходы, без сюжета.'],
  ['Ловкость', 'Решают руки и реакция: хватать, щёлкать, строить и не уронить.'], ['Семейная', 'Понятна за десять минут и ребёнку, и бабушке. Хорошая первая игра.'],
];
export const GENRE_NAMES = GENRES.map(([n]) => n);

// Тонкие настройки: 0 — неважно, дальше варианты по порядку.
export const TUNES = {
  minis: ['Миниатюры', ['Неважно', 'С ними', 'Без них']], mean: ['Подставы и ссоры', ['Неважно', 'Мирно', 'Пожёстче']],
  luck: ['Удача', ['Неважно', 'Поменьше', 'Побольше']], shape: ['Сколько игр', ['Неважно', 'Одна большая', 'Несколько']],
};
export const EXTRAS = { genres: [], minis: 0, mean: 0, luck: 0, shape: 0 };
export const answers = (a) => ({ ...EXTRAS, ...a });
// Насколько игра про это: 0, половина или 1.
const has = (g, axis) => (g.s[axis] - 1) / 2;
export const tuned = (a) => (a.genres?.length || 0) + Object.keys(TUNES).filter((k) => a[k]).length;
export const isAnswers = (a) => !!a && PEOPLE.includes(a.players) && TIMES.includes(a.time) && a.skill in RULE_PACE && MOODS.includes(a.mood) && [1, 2, 3].includes(a.level)
  && Array.isArray(a.genres) && a.genres.every((g) => GENRE_NAMES.includes(g)) && Object.keys(TUNES).every((k) => [0, 1, 2].includes(a[k]));

export const fits = (g, players) => g.min <= players && players <= g.max;

// Сколько займёт игра у этой компании вместе с правилами. Округляем вверх до пяти минут.
export function minutes(g, a) {
  const share = g.max > g.min ? (Math.min(a.players, g.max) - g.min) / (g.max - g.min) : .5;
  return Math.ceil((g.tmin + (g.tmax - g.tmin) * share + g.rules * RULE_PACE[a.skill]) / 5) * 5;
}

// На сколько человек компания отстоит от лучшего состава. Игра на восьмерых вдвоём формально возможна, но скучна.
const off = (g, a) => Math.max(0, g.best[0] - a.players, a.players - g.best[1]);
const isBest = (g, a) => !off(g, a);
const inGenre = (g, a) => !a.genres.length || a.genres.some((x) => g.genres.includes(x));
const minisOk = (g, a) => !a.minis || g.minis === (a.minis === 1);
const LEVEL_WORD = ['', 'лёгкая', 'средняя', 'сложная'];

// Что совпало с просьбой: строки «просили — что у игры — совпало ли». Сначала факты, потом характер.
export function parts(g, given) {
  const a = answers(given), step = (k) => STEPS[g.s[k]], axis = MOOD_AXIS[a.mood], name = AXES.find(([k]) => k === axis)[1].toLowerCase();
  const out = [['Время', `≈ ${short(minutes(g, a))} с правилами`, minutes(g, a) <= a.time, 1], [a.players === 8 ? 'Вас 8 или больше' : `Вас ${a.players}`, isBest(g, a) ? 'лучший состав' : off(g, a) < 3 ? 'играть можно' : 'можно, но маловато людей', off(g, a) < 3, 1]];
  if (a.genres.length) out.push([`Жанр: ${a.genres.join(' или ').toLowerCase()}`, g.genres.join(', ').toLowerCase(), inGenre(g, a), 1]);
  if (a.minis) out.push([a.minis === 1 ? 'С миниатюрами' : 'Без миниатюр', g.minis ? 'миниатюры есть' : 'миниатюр нет', minisOk(g, a), 1]);
  out.push([`Сложность: ${LEVEL_WORD[a.level]}`, LEVEL_WORD[g.level], g.level === a.level, 1], [`Настроение: ${a.mood}`, `${name}: ${step(axis)}`, g.s[axis] === 3, 0]);
  if (a.mean) out.push([a.mean === 1 ? 'Мирно' : 'Пожёстче', `вредность: ${step('mean')}`, a.mean === 1 ? g.s.mean === 1 : g.s.mean === 3, 0]);
  if (a.luck) out.push([a.luck === 1 ? 'Поменьше удачи' : 'Побольше удачи', `удача: ${step('luck')}`, a.luck === 1 ? g.s.luck === 1 : g.s.luck === 3, 0]);
  return out.map(([label, value, ok, fact]) => ({ label, value, ok, fact: !!fact }));
}

// Чем игра запоминается: жанры, всё, чего в ней много, и длина партии. По этим чертам переносим вашу оценку на похожие игры.
export const LENGTHS = ['Короткая партия', 'Партия на час-два', 'Длинная партия'];
export const TRAITS = [...GENRE_NAMES, ...AXES.map(([, name]) => name), ...LENGTHS];
export const traits = (g) => [...g.genres, ...AXES.filter(([k]) => g.s[k] === 3).map(([, name]) => name), LENGTHS[g.tmax <= 45 ? 0 : g.tmax <= 120 ? 1 : 2]];
// Ваш вкус от −1 до 1 по каждой черте. Если у игры отмечено, что именно понравилось, верим отметкам. Если нет, общая оценка ложится на все её черты.
// marks: код игры → { номер черты: 1 или −1 }.
export function tasteOf(games, rates, marks = {}) {
  const sum = {}, add = (x, n) => { const s = sum[x] ||= [0, 0]; s[0] += n; s[1]++; };
  for (const g of games) {
    const own = Object.entries(marks[g.id] || {});
    if (own.length) own.forEach(([i, n]) => TRAITS[i] && add(TRAITS[i], n)); else if (rates[g.id]) traits(g).forEach((x) => add(x, (rates[g.id] - 3) / 2));
  }
  return Object.fromEntries(Object.entries(sum).map(([x, [n, k]]) => [x, n / Math.max(2, k)]));
}

function weigh(g, role, a, rates, taste) {
  const rate = rates[g.id] || 0, d = off(g, a); let w = !rate ? 0 : rate > 3 ? 1.5 : rate < 3 ? -40 : 0;
  const own = traits(g); w += own.reduce((n, x) => n + (taste[x] || 0), 0) / own.length * 6;
  if (a.skill === 'new') w -= Math.max(0, g.rules - 10) * .3;
  const mood = has(g, MOOD_AXIS[a.mood]), mean = !a.mean ? 0 : a.mean === 1 ? 1 - has(g, 'mean') : has(g, 'mean'), luck = !a.luck ? 0 : a.luck === 1 ? 1 - has(g, 'luck') : has(g, 'luck');
  if (role === 'main' || role === 'more') {
    // Сложность сдвигаем на ступень, только если иначе от настроения не останется совсем ничего.
    return w + mood * 10 + (mean + luck) * 5 + (d < 3 ? 4 - d * 2 : -6) - Math.abs(g.level - a.level) * 8 - (inGenre(g, a) ? 0 : 30) - (minisOk(g, a) ? 0 : 30);
  }
  w += (d < 3 ? 2 - d : -4) + mood * 4.5 + (mean + luck) * 2 - (g.level - 1) * 3 - g.rules * (a.skill === 'new' ? .4 : .2) + (a.genres.length && inGenre(g, a) ? 1.5 : 0) - (a.minis === 2 && g.minis ? 30 : 0);
  if (role === 'warm' && g.s.think === 3 && a.mood !== 'подумать') w -= 1;
  if (role === 'last' && (g.s.laugh === 3 || g.s.vibe === 3)) w += 1;
  return w;
}

const canBe = {
  main: (g, a) => minutes(g, a) >= Math.min(20, a.time * .4),
  warm: (g, a) => g.level < 3 && g.rules <= 8 && minutes(g, a) <= Math.max(15, Math.min(35, a.time * .4)),
};
canBe.last = canBe.warm; canBe.more = canBe.main;

// Одинаковый ответ на одинаковые вопросы. Равные игры разводит жребий: он зависит от самих ответов, а кнопка «Другой вечер» бросает его заново.
const roll = (id, seed) => (Math.sin(id * 127.1 + seed * 311.7) * 43758.5453 % 1 + 1) % 1;
const noise = (id, seed, a) => (seed ? roll(id, seed) * 5 : roll(id, a.players * 7 + a.time + a.level * 3 + MOODS.indexOf(a.mood) * 11));
// Чем больше времени, тем важнее его занять: на восемь часов нужна большая игра, а не три по полчаса.
const fill = (a) => (a.shape === 1 ? 10 : 5) + Math.max(0, a.time - 180) / 30;

function candidates(games, role, a, { rates, taste }, seed, n, limit = a.time) {
  const big = role === 'main' && a.shape !== 2 ? fill(a) / 1.6 : 0;
  return games.filter((g) => fits(g, a.players) && canBe[role](g, a)).map((g) => ({ g, m: minutes(g, a), w: 0, sort: 0 })).filter((x) => x.m <= limit)
    .map((x) => { x.w = weigh(x.g, role, a, rates, taste) + noise(x.g.id, seed, a); x.sort = x.w + big * x.m / a.time; return x; }).sort((x, y) => y.sort - x.sort || x.g.id - y.g.id).slice(0, n);
}

export function evening(games, given, { rates = {}, taste = {}, seed = 0 } = {}) {
  const me = { rates, taste }, a = answers(given), none = [{ g: null, m: 0, w: -2.5 }], solo = a.shape === 1, many = a.shape === 2, full = fill(a);
  const main = candidates(games, 'main', a, me, seed, 24), warm = solo ? [] : candidates(games, 'warm', a, me, seed, 14), last = solo ? [] : candidates(games, 'last', a, me, seed + 7 * !!seed, 14);
  let top = null;
  for (const M of main) for (const W of [...warm, ...none]) {
    if (W.g === M.g || W.m + M.m > a.time) continue;
    for (const F of [...last, ...none]) {
      if (F.g && (F.g === M.g || F.g === W.g)) continue;
      const total = W.m + M.m + F.m; if (total > a.time) continue;
      const same = W.g && F.g && W.g.moods[0] === F.g.moods[0] ? -1 : 0;
      const w = M.w * 1.6 + W.w + F.w + same + Math.min(1, total / a.time) * full - (W.m > M.m || F.m > M.m ? 2 : 0) - (many && M.m > Math.max(45, a.time * .5) ? 8 : 0);
      if (!top || w > top.w) top = { w, total, M, W, F };
    }
  }
  if (!top) return null;
  const list = [['warm', top.W], ['main', top.M], ['last', top.F]].filter(([, x]) => x.g);
  // Осталось много времени — добавляем ещё одну полноценную игру.
  const left = a.time - top.total;
  if (!solo && left >= (many ? 30 : 60)) {
    const busy = new Set(list.map(([, x]) => x.g)), more = candidates(games.filter((g) => !busy.has(g) && minisOk(g, a)), 'more', a, me, seed, 12, left).sort((x, y) => y.w + y.m / left * 4 - x.w - x.m / left * 4)[0];
    if (more) { list.splice(list.findIndex(([r]) => r === 'main') + 1, 0, ['more', more]); top.total += more.m; }
  }
  return { slots: list.map(([role, x]) => ({ role, id: x.g.id, minutes: x.m })), total: top.total, notes: notes(games, a, top.M.g, top.total) };
}

const LEVELS = ['', 'лёгких', 'средних', 'сложных'];
// Если пришлось отступить от просьбы, говорим об этом прямо.
function notes(games, a, g, total) {
  const out = [], pool = games.filter((x) => fits(x, a.players) && minutes(x, a) <= a.time);
  if (!inGenre(g, a)) out.push(`В жанре «${a.genres.join(', ').toLowerCase()}» под такую компанию и время ничего нет. Взяли самую близкую игру.`);
  if (!minisOk(g, a)) out.push(a.minis === 1 ? 'Игры с миниатюрами под ваши условия не нашлось. Взяли ближайшую без них.' : 'Без фигурок ничего близкого не нашлось.');
  if (g.s[MOOD_AXIS[a.mood]] < 3) out.push(g.s[MOOD_AXIS[a.mood]] === 2 ? `Настроение «${a.mood}» попало наполовину: игры, где его больше, не прошли по остальным ответам.` : `Под настроение «${a.mood}» основной игры не нашлось. Взяли самую близкую.`);
  if (g.level !== a.level) out.push(pool.some((x) => x.level === a.level) ? `Взяли игру ${g.level < a.level ? 'полегче' : 'посложнее'}: она лучше попала в настроение.` : `${LEVELS[a.level][0].toUpperCase() + LEVELS[a.level].slice(1)} игр на ${span(a.time)} для такой компании нет. Взяли ближайшую.`);
  if (a.time >= 180 && total < a.time * .6) out.push('Останется время. Можно сыграть ещё раз или взять игру подлиннее.');
  return out.slice(0, 2);
}

// Чем заменить одну игру, не сломав вечер.
export function swaps(games, given, slots, role, { rates = {}, taste = {}, n = 4 } = {}) {
  const a = answers(given), busy = new Set(slots.map((s) => s.id)), free = a.time - slots.filter((s) => s.role !== role).reduce((t, s) => t + s.minutes, 0);
  return candidates(games.filter((g) => !busy.has(g.id)), role, a, { rates, taste }, 0, n, free).map((x) => ({ role, id: x.g.id, minutes: x.m }));
}

// Точные совпадения: столько игр отвечают на всё сразу.
export const exact = (games, given) => { const a = answers(given); return games.filter((g) => fits(g, a.players) && parts(g, a).every((p) => p.ok)).length; };

// Почему советуем: коротко и только правду из таблицы.
export function reasons(g, given) {
  const a = answers(given), out = [];
  if (isBest(g, a)) out.push(a.players === 2 ? 'лучше всего вдвоём' : `хороша, когда вас ${a.players}`);
  if (g.moods.includes(a.mood)) out.push({ 'поржать': 'посмеётесь', 'атмосферно': 'создаёт атмосферу', 'подумать': 'есть над чем подумать', 'дуэль': 'честная борьба', 'хаос': 'будет хаос', 'кооператив': 'играете вместе' }[a.mood]);
  if (g.rules <= 5) out.push(`правила за ${g.rules} ${plural(g.rules, 'минуту', 'минуты', 'минут')}`);
  return out.slice(0, 2);
}

// Похожие: близкий характер, общие жанры, похожая длина.
export const similar = (games, g, n = 6) => games.filter((x) => x !== g).map((x) => [AXES.reduce((d, [k]) => d + Math.abs(x.s[k] - g.s[k]), 0) * .6 + Math.abs(x.level - g.level) * 1.5 + Math.abs(x.max - g.max) * .2 + Math.abs(Math.log2(x.tmax / g.tmax)) - x.genres.filter((y) => g.genres.includes(y)).length * 1.6, x]).sort((p, q) => p[0] - q[0]).slice(0, n).map(([, x]) => x);

export const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
export function span(min) {
  if (min < 60) return `${min} минут`;
  const h = Math.floor(min / 60), m = min % 60;
  return `${h} ${plural(h, 'час', 'часа', 'часов')}${m ? ` ${m} минут` : ''}`;
}

export const short = (min) => (min < 100 ? `${min} мин` : `${Math.floor(min / 60)} ч${min % 60 ? ` ${min % 60} мин` : ''}`);

/* Вечер целиком помещается в короткий код: его можно сохранить, отправить другу и открыть где угодно. Старые коды без хвоста тоже читаются. */
const SKILL_KEYS = Object.keys(RULE_PACE), RO = { warm: 'w', main: 'm', more: 'x', last: 'l' };
export function pack(given, slots) {
  const a = answers(given), mask = a.genres.reduce((n, g) => n | 1 << GENRE_NAMES.indexOf(g), 0);
  return [a.players, a.time, SKILL_KEYS.indexOf(a.skill), MOODS.indexOf(a.mood), a.level, slots.map((s) => RO[s.role] + s.id).join('-'), ...(tuned(a) ? [`${mask.toString(36)}-${a.minis}${a.mean}${a.luck}${a.shape}`] : [])].join('_');
}
export function unpack(code, byId) {
  const [p, t, s, m, l, list = '', more = '0-0000'] = String(code).split('_'), [mask, tail = ''] = more.split('-'), bits = parseInt(mask, 36) || 0;
  const a = { players: +p, time: +t, skill: SKILL_KEYS[s], mood: MOODS[m], level: +l, genres: GENRE_NAMES.filter((_, i) => bits >> i & 1), ...Object.fromEntries(Object.keys(TUNES).map((k, i) => [k, +(tail[i] || 0)])) };
  if (!isAnswers(a)) return null;
  const seen = new Set(), slots = list.split('-').map((x) => ({ role: Object.keys(RO).find((r) => RO[r] === x[0]), id: +x.slice(1) })).filter((x) => x.role && byId.has(x.id) && !seen.has(x.role) && seen.add(x.role)).map((x) => ({ ...x, minutes: minutes(byId.get(x.id), a) }));
  return slots.length ? { a, slots, total: slots.reduce((n, x) => n + x.minutes, 0) } : null;
}

// Обход кладовой: полки по алфавиту, ячейки по порядку.
export const byPlace = (places) => (x, y) => { const a = places.get(x), b = places.get(y); return !a - !b || (a && (a.shelf.localeCompare(b.shelf, 'ru') || a.cell - b.cell)) || 0; };
