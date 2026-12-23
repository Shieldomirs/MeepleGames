// Подбор вечера. Два правила не нарушаются никогда: игра подходит по числу людей, а весь вечер укладывается во время.
// Настроение и сложность можно ослабить, но тогда мы прямо говорим, что изменили.

export const ROLES = { warm: 'Разогрев', main: 'Основная игра', last: 'Финал' };
export const MOODS = ['поржать', 'атмосферно', 'подумать', 'дуэль', 'хаос', 'кооператив'];
export const TIMES = [30, 45, 60, 90, 120, 180, 240];
export const PEOPLE = [2, 3, 4, 5, 6, 7, 8];
const RULE_PACE = { new: 1.3, mix: 1, pro: .6 };

export const fits = (g, players) => g.min <= players && players <= g.max;

// Сколько займёт игра у этой компании вместе с правилами. Округляем вверх до пяти минут.
export function minutes(g, a) {
  const share = g.max > g.min ? (Math.min(a.players, g.max) - g.min) / (g.max - g.min) : .5;
  return Math.ceil((g.tmin + (g.tmax - g.tmin) * share + g.rules * RULE_PACE[a.skill]) / 5) * 5;
}

const isBest = (g, a) => g.best[0] <= a.players && a.players <= g.best[1];

function weigh(g, role, a, rates) {
  const rate = rates[g.id] || 0;
  let w = isBest(g, a) ? 2 : 0;
  if (rate) w += rate > 3 ? 1.5 : rate < 3 ? -8 : 0;
  if (role === 'main') w += (g.moods.includes(a.mood) ? 6 + (g.moods[0] === a.mood) : 0) - Math.abs(g.level - a.level) * 4;
  else w += (g.moods.includes(a.mood) ? 3 : 0) - (g.level - 1) * 3 - g.rules * (a.skill === 'new' ? .4 : .2);
  if (role === 'warm' && g.moods.includes('подумать') && a.mood !== 'подумать') w -= 1;
  if (role === 'last' && (g.moods.includes('поржать') || g.moods.includes('атмосферно'))) w += 1;
  if (a.skill === 'new') w -= Math.max(0, g.rules - 10) * .3;
  return w;
}

const canBe = {
  main: (g, a) => minutes(g, a) >= Math.min(20, a.time * .4),
  warm: (g, a) => g.level < 3 && g.rules <= 8 && minutes(g, a) <= Math.max(15, Math.min(35, a.time * .4)),
};
canBe.last = canBe.warm;

// Одинаковый ответ на одинаковые вопросы: случайность только от кнопки «Другой вечер».
const noise = (id, seed) => (seed ? (Math.sin(id * 127.1 + seed * 311.7) * 43758.5453 % 1 + 1) % 1 : 0);

const candidates = (games, role, a, rates, seed, n) => games.filter((g) => fits(g, a.players) && minutes(g, a) <= a.time && canBe[role](g, a))
  .map((g) => ({ g, m: minutes(g, a), w: weigh(g, role, a, rates) + noise(g.id, seed) * 4 })).sort((x, y) => y.w - x.w || x.g.id - y.g.id).slice(0, n);

export function evening(games, a, { rates = {}, seed = 0 } = {}) {
  const main = candidates(games, 'main', a, rates, seed, 24), warm = candidates(games, 'warm', a, rates, seed, 14), last = candidates(games, 'last', a, rates, seed + 7 * !!seed, 14);
  let top = null;
  const none = [{ g: null, m: 0, w: -2.5 }];
  for (const M of main) for (const W of [...warm, ...none]) {
    if (W.g === M.g || W.m + M.m > a.time) continue;
    for (const F of [...last, ...none]) {
      if (F.g && (F.g === M.g || F.g === W.g)) continue;
      const total = W.m + M.m + F.m; if (total > a.time) continue;
      const same = W.g && F.g && W.g.moods[0] === F.g.moods[0] ? -1 : 0;
      const w = M.w * 1.6 + W.w + F.w + same + Math.min(1, total / a.time) * 5 - (W.m > M.m || F.m > M.m ? 2 : 0);
      if (!top || w > top.w) top = { w, total, slots: [['warm', W], ['main', M], ['last', F]].filter(([, x]) => x.g).map(([role, x]) => ({ role, id: x.g.id, minutes: x.m })) };
    }
  }
  if (!top) return null;
  const g = games.find((x) => x.id === top.slots.find((s) => s.role === 'main').id);
  return { slots: top.slots, total: top.total, notes: notes(games, a, g) };
}

const LEVELS = ['', 'лёгких', 'средних', 'сложных'];
function notes(games, a, g) {
  const out = [], pool = games.filter((x) => fits(x, a.players) && minutes(x, a) <= a.time);
  if (g.level !== a.level) out.push(pool.some((x) => x.level === a.level) ? `Взяли игру ${g.level < a.level ? 'полегче' : 'посложнее'}: она лучше попала в настроение.` : `${LEVELS[a.level][0].toUpperCase() + LEVELS[a.level].slice(1)} игр на ${span(a.time)} для такой компании нет. Взяли ближайшую.`);
  if (!g.moods.includes(a.mood)) out.push(`Под настроение «${a.mood}» подходящей основной игры не нашлось. Взяли самую близкую.`);
  return out;
}

// Чем заменить одну игру, не сломав вечер.
export function swaps(games, a, slots, role, { rates = {}, n = 4 } = {}) {
  const busy = new Set(slots.map((s) => s.id));
  const free = a.time - slots.filter((s) => s.role !== role).reduce((t, s) => t + s.minutes, 0);
  const pool = candidates(games.filter((g) => !busy.has(g.id)), role, a, rates, 0, 99).filter((x) => x.m <= free);
  return pool.slice(0, n).map((x) => ({ role, id: x.g.id, minutes: x.m }));
}

// Почему советуем: коротко и только правду из таблицы.
export function reasons(g, a) {
  const out = [];
  if (isBest(g, a)) out.push(a.players === 2 ? 'лучше всего вдвоём' : `хороша, когда вас ${a.players}`);
  if (g.moods.includes(a.mood)) out.push({ 'поржать': 'посмеётесь', 'атмосферно': 'создаёт атмосферу', 'подумать': 'есть над чем подумать', 'дуэль': 'честная борьба', 'хаос': 'будет хаос', 'кооператив': 'играете вместе' }[a.mood]);
  if (g.rules <= 5) out.push(`правила за ${g.rules} ${plural(g.rules, 'минуту', 'минуты', 'минут')}`);
  return out.slice(0, 2);
}

export const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
export function span(min) {
  if (min < 60) return `${min} минут`;
  const h = Math.floor(min / 60), m = min % 60;
  return `${h} ${plural(h, 'час', 'часа', 'часов')}${m ? ` ${m} минут` : ''}`;
}

// Обход кладовой: полки по алфавиту, ячейки по порядку.
export const byPlace = (places) => (x, y) => { const a = places.get(x), b = places.get(y); return !a - !b || (a && (a.shelf.localeCompare(b.shelf, 'ru') || a.cell - b.cell)) || 0; };
