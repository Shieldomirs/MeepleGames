// Открыть /tests/ при запущенном сервере. Перебирает все сочетания ответов.
import { parseTable, toGame, goodGame, search, upcoming } from '../js/data.js';
import { evening, swaps, fits, minutes, parts, tasteOf, TRAITS, pack, unpack, answers, exact, byPlace, MOODS, TIMES, PEOPLE, AXES, GENRES, GENRE_NAMES } from '../js/pick.js';
import { cover } from '../js/covers.js';
import worker from '../bot/worker.js';

const log = []; let bad = 0;
const ok = (name, yes, more = '') => { if (!yes) bad++; log.push(`${yes ? '✓' : '✗ ОШИБКА'} ${name}${more ? ` — ${more}` : ''}`); };
const rows = parseTable(await (await fetch('../data/games.csv')).text());
const games = rows.map(toGame).filter(goodGame), byId = new Map(games.map((g) => [g.id, g]));
ok('все строки таблицы прочитаны', rows.length === games.length, `${games.length} игр`);
ok('у каждой игры есть своя обложка', new Set(games.map((g) => cover(g.id, g.genres))).size === games.length);
ok('у каждой игры есть характер, жанр и настроение', games.every((g) => AXES.every(([k]) => [1, 2, 3].includes(g.s[k])) && g.genres.length && g.moods.length));

const shelves = new Set(parseTable(await (await fetch('../data/clubs/demo/shelves.csv')).text()).filter((r) => !/^нет/i.test(r['На месте'])).map((r) => r['Игра']));
for (const [name, pool] of [['вся база', games], ['демо-клуб', games.filter((g) => shelves.has(g.title))]]) {
  let n = 0, empty = [], late = 0, crowd = 0, twice = 0, single = 0, relaxed = 0, mainMood = 0, swapBad = 0, noSwap = 0, three = 0; const used = new Set();
  for (const players of PEOPLE) for (const time of TIMES) for (const skill of ['new', 'mix', 'pro']) for (const mood of MOODS) for (const level of [1, 2, 3]) {
    const a = { players, time, skill, mood, level }, e = evening(pool, a); n++;
    if (!e) { empty.push(JSON.stringify(a)); continue; }
    if (e.slots.reduce((t, s) => t + minutes(byId.get(s.id), a), 0) > time) late++;
    if (e.slots.some((s) => !fits(byId.get(s.id), players))) crowd++;
    if (new Set(e.slots.map((s) => s.id)).size !== e.slots.length) twice++;
    if (e.slots.length === 1) single++; if (e.slots.length > 2) three++; if (e.notes.length) relaxed++;
    if (byId.get(e.slots.find((s) => s.role === 'main').id).moods.includes(mood)) mainMood++;
    e.slots.forEach((s) => used.add(s.id));
    if (n % 5 === 0) for (const s of e.slots) { const alt = swaps(pool, a, e.slots, s.role); if (!alt.length) noSwap++; for (const x of alt) if (e.slots.filter((y) => y.role !== s.role).reduce((t, y) => t + y.minutes, x.minutes) > time || !fits(byId.get(x.id), players)) swapBad++; }
  }
  ok(`${name}: вечер есть всегда`, !empty.length, `${n} сочетаний${empty.length ? `, пусто: ${empty.length}, например ${empty[0]}` : ''}`);
  ok(`${name}: ни один вечер не длиннее, чем просили`, !late); ok(`${name}: число людей подходит всегда`, !crowd); ok(`${name}: игры не повторяются`, !twice); ok(`${name}: замена не ломает время и состав`, !swapBad);
  log.push(`   три игры и больше: ${pc(three, n)}, одна игра: ${pc(single, n)}, настроение угадано: ${pc(mainMood, n)}, с пояснением: ${pc(relaxed, n)}, нечем заменить: ${noSwap}, в подборках побывало игр: ${used.size} из ${pool.length}`);
}
function pc(a, b) { return `${Math.round(a / b * 100)}%`; }

const old = { players: 2, time: 90, skill: 'mix', mood: 'поржать', level: 2 }, fixed = evening(games, old);
ok('старая ошибка: 2 человека, 90 минут, средняя', fixed.total <= 90 && fixed.slots.every((s) => byId.get(s.id).level < 3), `${fixed.slots.map((s) => byId.get(s.id).title).join(' → ')}, ${fixed.total} мин`);
ok('«Другой вечер» и правда другой', JSON.stringify(evening(games, old, { seed: 1 }).slots) !== JSON.stringify(fixed.slots));
ok('плохая оценка убирает игру из подбора', !evening(games, old, { rates: { [fixed.slots[0].id]: 1 } }).slots.some((s) => s.id === fixed.slots[0].id));
// Точные настройки: жанр, фигурки, удача, подставы и число игр.
{
  let n = 0, late = 0, lost = 0, liar = 0, minis = 0, minisAsked = 0, genre = 0, one = 0, broken = 0; const silent = [];
  for (const players of [2, 4, 6]) for (const time of [60, 120, 240, 480]) for (const mood of MOODS) for (const g of [[], ...GENRE_NAMES.map((x) => [x]), ['Стратегия', 'Карточная']]) for (const [m, me, l, sh] of [[0, 0, 0, 0], [1, 0, 0, 0], [2, 1, 1, 2], [0, 2, 2, 1]]) {
    const a = answers({ players, time, skill: 'mix', mood, level: 2, genres: g, minis: m, mean: me, luck: l, shape: sh }), e = evening(games, a); n++;
    if (!e) { lost++; continue; }
    const main = byId.get(e.slots.find((s) => s.role === 'main').id);
    if (e.total > time || e.slots.some((s) => !fits(byId.get(s.id), players))) late++;
    if (g.length) { if (g.some((x) => main.genres.includes(x))) genre++; else if (!e.notes.some((x) => x.includes('жанре'))) liar++; }
    if (m) { minisAsked++; if (main.minis === (m === 1)) minis++; else if (!e.notes.some((x) => x.includes('миниатюр'))) silent.push(main.title); }
    if (sh === 1 && e.slots.length > 1) one++;
    const back = unpack(pack(a, e.slots), byId); if (!back || pack(back.a, back.slots) !== pack(a, e.slots) || back.total !== e.total) broken++;
  }
  ok('с точными настройками вечер есть всегда и укладывается во время', !lost && !late, `${n} сочетаний, пусто ${lost}, мимо ${late}`);
  ok('если жанра нет, об этом сказано', !liar, `жанр совпал: ${pc(genre, n * 15 / 16)}`); ok('если фигурок нет, об этом сказано', !silent.length, `совпало: ${pc(minis, minisAsked)} ${silent.slice(0, 3)}`);
  ok('«Одна большая» — это одна игра', !one); ok('ссылка на вечер помнит все настройки', !broken);
}
ok('старые ссылки на вечера открываются', unpack('4_90_1_0_1_w17-m42-l22', byId)?.slots.length === 3);
const epic = evening(games, { players: 6, time: 600, skill: 'pro', mood: 'подумать', level: 3, genres: ['Война', 'Стратегия'], shape: 1 });
ok('на весь день советуем игру на весь день', epic.total >= 300, `${byId.get(epic.slots[0].id).title}, ${epic.total} мин`);
const duel = games.find((g) => g.title === '7 чудес. Дуэль'), forDuel = { players: 2, time: 60, skill: 'mix', mood: 'дуэль', level: 2 };
ok('список совпадений честный', parts(duel, forDuel).every((p) => p.ok) && parts(duel, { ...forDuel, mood: 'поржать' }).filter((p) => !p.ok).length === 1);
{ let bad = 0, n = 0; for (const mood of MOODS) for (const level of [1, 2, 3]) for (const time of TIMES) { const e = evening(games, { players: 2, time, skill: 'mix', mood, level }); for (const s of e?.slots || []) { n++; if (byId.get(s.id).best[0] > 4) bad++; } } ok('вдвоём не советуем игры для толпы', bad / n < .02, `${bad} из ${n}`); }
{ const cards = Object.fromEntries(games.filter((g) => g.genres[0] === 'Карточная').slice(0, 8).map((g) => [g.id, 5])), q = { players: 4, time: 60, skill: 'mix', mood: 'подумать', level: 1 }; let was = 0, now = 0; for (let seed = 0; seed < 30; seed++) for (const [r, add] of [[{}, (n) => { was += n; }], [cards, (n) => { now += n; }]]) add(evening(games, q, { rates: r, taste: tasteOf(games, r), seed }).slots.filter((s) => byId.get(s.id).genres.includes('Карточная')).length); ok('любите карточные — советуем их чаще', now > was && tasteOf(games, cards)['Карточная'] === 1 && tasteOf(games, { 11: 5 })['Дуэль'] > 0, `было ${was}, стало ${now}`); }
{ const t = tasteOf(games, { 11: 5 }, { 11: { [TRAITS.indexOf('Дуэль')]: 1, [TRAITS.indexOf('Удача')]: -1 } }); ok('отметки важнее общей оценки', t['Дуэль'] > 0 && t['Удача'] < 0 && !('Карточная' in t)); }
ok('счётчик точных совпадений сужается', exact(games, forDuel) > exact(games, { ...forDuel, genres: ['Детектив'] }));
ok('в каждом жанре хотя бы десять игр', GENRES.every(([x]) => games.filter((g) => g.genres.includes(x)).length >= 10), GENRES.map(([x]) => `${x} ${games.filter((g) => g.genres.includes(x)).length}`).join(', '));
const first = (q) => search(games, q)[0]?.title;
for (const [q, want] of [['котята', 'Взрывные котята'], ['каркасон', 'Каркассон'], ['Codenames', 'Кодовые имена'], ['rfhrfccjy', 'Каркассон'], ['елка', undefined], ['манчкен', 'Манчкин'], ['7 чуд', '7 чудес'], ['корова 006', '6 берёт!'], ['тайное послание', 'Любовное письмо'], ['gloomhaven', 'Мрачная гавань']]) ok(`поиск «${q}»`, first(q) === want, first(q) || 'ничего');
ok('кавычки и запятые в таблице', parseTable('a,b\n"x, ""y""",2\n')[0].a === 'x, "y"');
const wed = new Date(2026, 11, 23, 20, 0), ev = upcoming([{ 'Когда': 'среда', 'Время': '19:00', 'Событие': 'А' }, { 'Когда': '2026-12-01', 'Время': '19:00', 'Событие': 'Б' }, { 'Когда': 'пятница', 'Время': '19:00', 'Событие': 'В' }], wed);
ok('прошедшие события скрыты, еженедельные перенесены', ev.map((x) => x.title + x.at.getDate()).join() === 'В25,А30');
const pl = new Map([[1, { shelf: 'B', cell: 2 }], [2, { shelf: 'A', cell: 10 }], [3, { shelf: 'A', cell: 9 }]]);
ok('обход полок по порядку', [1, 4, 2, 3].sort(byPlace(pl)).join() === '3,2,1,4');
const hook = (text, secret = 's', type = 'private') => worker.fetch(new Request('https://x.test/', { method: 'POST', headers: { 'X-Telegram-Bot-Api-Secret-Token': secret }, body: JSON.stringify({ message: { text, chat: { id: 7, type } } }) }), { HOOK_SECRET: 's', APP_URL: 'https://app.test/' });
const btn = async (r) => (await r.json()).reply_markup.inline_keyboard[0][0];
ok('бот отвечает на /start кнопкой', (await btn(await hook('/start'))).web_app.url === 'https://app.test/');
ok('бот передаёт приглашение в приложение', (await btn(await hook('/start e_4_90_1_0_1_w17-m72'))).web_app.url.endsWith('?startapp=e_4_90_1_0_1_w17-m72'));
ok('бот не верит чужим запросам и мусору', (await hook('/start', 'чужой'.length + '')).status === 403 && (await btn(await hook('/start "><b>'))).web_app.url === 'https://app.test/' && (await (await hook('/start', 's', 'group')).text()) === 'ok');
document.getElementById('out').textContent = `${bad ? `Ошибок: ${bad}` : 'Всё в порядке'}\n\n${log.join('\n')}`; document.title = bad ? 'ОШИБКИ' : 'OK';
