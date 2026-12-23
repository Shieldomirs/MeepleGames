// Открыть /tests/ при запущенном сервере. Перебирает все сочетания ответов.
import { parseTable, toGame, goodGame, search, upcoming } from '../js/data.js';
import { evening, swaps, fits, minutes, byPlace, MOODS, TIMES, PEOPLE } from '../js/pick.js';
import { hasCover } from '../js/covers.js';
import worker from '../bot/worker.js';

const log = []; let bad = 0;
const ok = (name, yes, more = '') => { if (!yes) bad++; log.push(`${yes ? '✓' : '✗ ОШИБКА'} ${name}${more ? ` — ${more}` : ''}`); };
const rows = parseTable(await (await fetch('../data/games.csv')).text());
const games = rows.map(toGame).filter(goodGame), byId = new Map(games.map((g) => [g.id, g]));
ok('все строки таблицы прочитаны', rows.length === games.length, `${games.length} игр`);
ok('у каждой игры есть обложка', games.every((g) => hasCover(g.id)));

const shelves = new Set(parseTable(await (await fetch('../data/clubs/demo/shelves.csv')).text()).filter((r) => !/^нет/i.test(r['На месте'])).map((r) => r['Игра']));
for (const [name, pool] of [['вся база', games], ['демо-клуб', games.filter((g) => shelves.has(g.title))]]) {
  let n = 0, empty = [], late = 0, crowd = 0, twice = 0, single = 0, relaxed = 0, mainMood = 0, swapBad = 0, noSwap = 0, three = 0; const used = new Set();
  for (const players of PEOPLE) for (const time of TIMES) for (const skill of ['new', 'mix', 'pro']) for (const mood of MOODS) for (const level of [1, 2, 3]) {
    const a = { players, time, skill, mood, level }, e = evening(pool, a); n++;
    if (!e) { empty.push(JSON.stringify(a)); continue; }
    if (e.slots.reduce((t, s) => t + minutes(byId.get(s.id), a), 0) > time) late++;
    if (e.slots.some((s) => !fits(byId.get(s.id), players))) crowd++;
    if (new Set(e.slots.map((s) => s.id)).size !== e.slots.length) twice++;
    if (e.slots.length === 1) single++; if (e.slots.length === 3) three++; if (e.notes.length) relaxed++;
    if (byId.get(e.slots.find((s) => s.role === 'main').id).moods.includes(mood)) mainMood++;
    e.slots.forEach((s) => used.add(s.id));
    if (n % 5 === 0) for (const s of e.slots) { const alt = swaps(pool, a, e.slots, s.role); if (!alt.length) noSwap++; for (const x of alt) if (e.slots.filter((y) => y.role !== s.role).reduce((t, y) => t + y.minutes, x.minutes) > time || !fits(byId.get(x.id), players)) swapBad++; }
  }
  ok(`${name}: вечер есть всегда`, !empty.length, `${n} сочетаний${empty.length ? `, пусто: ${empty.length}, например ${empty[0]}` : ''}`);
  ok(`${name}: ни один вечер не длиннее, чем просили`, !late); ok(`${name}: число людей подходит всегда`, !crowd); ok(`${name}: игры не повторяются`, !twice); ok(`${name}: замена не ломает время и состав`, !swapBad);
  log.push(`   три игры: ${pc(three, n)}, одна игра: ${pc(single, n)}, настроение угадано: ${pc(mainMood, n)}, с пояснением: ${pc(relaxed, n)}, нечем заменить: ${noSwap}, в подборках побывало игр: ${used.size} из ${pool.length}`);
}
function pc(a, b) { return `${Math.round(a / b * 100)}%`; }

const old = { players: 2, time: 90, skill: 'mix', mood: 'поржать', level: 2 }, fixed = evening(games, old);
ok('старая ошибка: 2 человека, 90 минут, средняя', fixed.total <= 90 && fixed.slots.every((s) => byId.get(s.id).level < 3), `${fixed.slots.map((s) => byId.get(s.id).title).join(' → ')}, ${fixed.total} мин`);
ok('«Другой вечер» и правда другой', JSON.stringify(evening(games, old, { seed: 1 }).slots) !== JSON.stringify(fixed.slots));
ok('плохая оценка убирает игру из подбора', !evening(games, old, { rates: { [fixed.slots[0].id]: 1 } }).slots.some((s) => s.id === fixed.slots[0].id));
const first = (q) => search(games, q)[0]?.title;
for (const [q, want] of [['котята', 'Взрывные котята'], ['каркасон', 'Каркассон'], ['Codenames', 'Кодовые имена'], ['rfhrfccjy', 'Каркассон'], ['елка', undefined], ['манчкен', 'Манчкин'], ['7 чуд', '7 чудес']]) ok(`поиск «${q}»`, first(q) === want, first(q) || 'ничего');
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
