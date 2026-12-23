import { CONFIG } from './config.js';
import * as tg from './tg.js';
import { loadGames, loadClub, search, LEVEL_NAME } from './data.js';
import { evening, swaps, reasons, minutes, fits, byPlace, plural, span, ROLES, MOODS, TIMES, PEOPLE } from './pick.js';
import { cover, coverColor, guide, pawn } from './covers.js';
import { icon } from './icons.js';

const $ = (s, root = document) => root.querySelector(s);
const view = $('#view'), tabs = $('#tabs'), sheet = $('#sheet'), toast = $('#toast');
// Тексты таблиц пишут люди, поэтому всё, что приходит оттуда, проходит через h().
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const SKILLS = [['new', 'Новички'], ['mix', 'Смешанная компания'], ['pro', 'Опытные игроки']];
const PRESETS = [
  ['Вечер вдвоём', { players: 2, time: 60, skill: 'mix', mood: 'дуэль', level: 1 }],
  ['Компания друзей', { players: 5, time: 90, skill: 'mix', mood: 'поржать', level: 1 }],
  ['Большая вечеринка', { players: 8, time: 120, skill: 'new', mood: 'хаос', level: 1 }],
  ['Мозговой штурм', { players: 4, time: 180, skill: 'pro', mood: 'подумать', level: 3 }],
];
const FILTERS = [
  ['На двоих', (g) => g.best[0] === 2 || g.max === 2], ['Для компании от 7', (g) => g.max >= 7], ['До 30 минут', (g) => g.tmax <= 30], ['Лёгкие', (g) => g.level === 1],
  ['Играем вместе', (g) => g.moods.includes('кооператив')], ['Посмеяться', (g) => g.moods.includes('поржать')], ['Сложные', (g) => g.level === 3],
];

const st = {
  all: [], byId: new Map(), club: null, evenings: [], rates: {}, tab: 'home', query: '', filters: new Set(), section: 'about', staff: [], done: new Set(), seed: 0,
  answers: { players: 4, time: 90, skill: 'mix', mood: 'поржать', level: 1 },
};
const pool = () => (st.club ? st.all.filter((g) => st.club.places.has(g.id)) : st.all);
const game = (id) => st.byId.get(+id);
const people = (n) => (n >= 8 ? '8 и больше человек' : `${n} ${plural(n, 'человек', 'человека', 'человек')}`);
const seats = (g) => (g.min === g.max ? `${g.min}` : `${g.min}–${g.max}`);
const mins = (g) => (g.tmin === g.tmax ? `${g.tmin} мин` : `${g.tmin}–${g.tmax} мин`);
const count = (n) => `${n} ${plural(n, 'игра', 'игры', 'игр')}`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/* Вечер целиком помещается в короткий код: его можно сохранить, отправить другу и открыть где угодно. */
const SK = SKILLS.map(([k]) => k), RO = { warm: 'w', main: 'm', last: 'l' };
const pack = (a, slots) => [a.players, a.time, SK.indexOf(a.skill), MOODS.indexOf(a.mood), a.level, slots.map((s) => RO[s.role] + s.id).join('-')].join('_');
function unpack(code) {
  const [p, t, s, m, l, list = ''] = String(code).split('_');
  const a = { players: +p, time: +t, skill: SK[s], mood: MOODS[m], level: +l };
  if (!PEOPLE.includes(a.players) || !TIMES.includes(a.time) || !a.skill || !a.mood || ![1, 2, 3].includes(a.level)) return null;
  const slots = list.split('-').map((x) => ({ role: Object.keys(RO).find((r) => RO[r] === x[0]), id: +x.slice(1) })).filter((x) => x.role && game(x.id)).slice(0, 3).map((x) => ({ ...x, minutes: minutes(game(x.id), a) }));
  return slots.length ? { a, slots, total: slots.reduce((n, x) => n + x.minutes, 0) } : null;
}
const linkTo = (payload) => { const full = payload + (st.club ? `_at-${st.club.code}` : ''); return CONFIG.bot ? `https://t.me/${CONFIG.bot}?startapp=${full}` : `${location.origin}${location.pathname}?startapp=${full}`; };

/* Общие куски */
const hero = (pose, title, text, extra = '') => `<header class="hero ${extra}"><div class="txt"><p class="eye">${h(st.club ? st.club.name : 'Meeple Games')}</p><h1 tabindex="-1">${title}</h1>${text}</div>${guide(pose)}</header>`;
const back = (cls = '') => (stack.length > 1 ? `<button class="back ${cls}" data-act="back">${icon('back')}Назад</button>` : `<a class="back ${cls}" href="#/">${icon('home')}На главную</a>`);
const place = (id, cls = 'place') => { const p = st.club?.places.get(id); return p ? `<span class="${cls}">${icon('pin')}Полка ${h(p.shelf)}, ячейка ${p.cell}</span>` : ''; };
const metaLine = (g) => `<p class="meta"><span>${icon('users')}<span class="sr">Игроков: </span>${seats(g)}</span><span>${icon('clock')}${mins(g)}</span><span>${LEVEL_NAME[g.level]}</span></p>`;
const row = (g) => `<li><a class="row" href="#/game/${g.id}"><div class="pic">${cover(g.id)}</div><div><h2 class="name">${h(g.title)}</h2>${metaLine(g)}${st.club ? place(g.id) : `<p>${h(g.pitch)}</p>`}</div></a></li>`;
const shelfRow = (list) => `<div class="shelfrow">${list.map((g) => `<a href="#/game/${g.id}"><div class="pic">${cover(g.id)}</div>${h(g.title)}</a>`).join('')}</div>`;
const empty = (pose, title, text, button = '') => `<div class="empty">${guide(pose)}<h2>${title}</h2><p>${text}</p>${button}</div>`;
const evTitle = (e) => e.slots.map((s) => game(s.id).title).join(', ');

/* Экраны */
const screens = {
  home() {
    const last = st.evenings[0] && unpack(st.evenings[0].code), day = Math.floor(Date.now() / 864e5), list = pool();
    const shown = Array.from({ length: 8 }, (_, i) => list[(day * 7 + i * 11) % list.length]).filter((g, i, all) => g && all.indexOf(g) === i);
    const club = st.club;
    return `<div class="page">
      ${club ? `<div class="clubbar"><span><b>Вы в клубе «${h(club.name)}»</b>${club.demo ? h(club.note) : 'Советую только то, что есть на полках.'}</span><button data-act="leave" aria-label="Выйти из клуба">${icon('x')}</button></div>` : ''}
      ${hero('hello', 'Во что сыграть?', '<p>Соберу вечер из настолок под вашу компанию, время и настроение.</p>', 'big')}
      <a class="start" href="#/quiz"><span>Подобрать игры<small>Пять простых вопросов</small></span>${icon('spark')}</a>
      ${last ? `<a class="tile wide" href="#/evening/${st.evenings[0].code}"><span>Ваш последний вечер<span class="mut">${h(evTitle(last))}</span></span></a>` : ''}
      <div class="tiles">
        <a class="tile" href="#/catalog">${icon('search')}<span>${club ? 'Найти игру в клубе' : 'Найти игру'}</span></a>
        ${club ? `<a class="tile" href="#/prices">${icon('gift')}<span>Тарифы и акции</span></a><a class="tile" href="#/events">${icon('cal')}<span>События в клубе</span></a><a class="tile" href="#/saved">${icon('mark')}<span>Мои вечера</span></a>
        <a class="tile wide" href="#/staff"><span>Для сотрудников<span class="mut">Собрать игры со склада за один обход</span></span></a>` : `<a class="tile" href="#/saved">${icon('mark')}<span>Мои вечера</span></a>
        <button class="tile wide" data-act="demo"><span>Вы в клубе настолок?<span class="mut">Откройте бота по QR-коду клуба, и я покажу полки, цены и события. Нажмите, чтобы посмотреть пример.</span></span></button>`}
      </div>
      <div class="sect"><h2>${club ? 'Сейчас на полках' : 'Наугад с полки'}</h2><a class="link small" href="#/catalog" style="display:grid;align-items:center">Все игры</a></div>
      ${shelfRow(shown)}</div>`;
  },

  quiz() {
    const a = st.answers;
    const radio = (name, list, now, cls = '') => `<div class="opts ${cls}">${list.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${String(v) === String(now) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
    return `<div class="page">${back()}${hero('pick', 'Соберём вечер', '<p>Ответьте на пять вопросов или возьмите готовый вариант.</p>')}
      <h2 style="margin-top:8px">Быстрый старт</h2>
      <div class="presets">${PRESETS.map(([t, x], i) => `<button class="preset" data-act="preset" data-i="${i}">${t}<span>${x.players === 8 ? '8+' : x.players} чел. · ${String(x.time / 60).replace('.', ',')} ч · ${x.mood}</span></button>`).join('')}</div>
      <form id="quiz" class="page" style="margin-top:8px">
        <fieldset><legend>Сколько вас?</legend>${radio('players', PEOPLE.map((n) => [n, n === 8 ? '8+' : n]), a.players, 'num')}</fieldset>
        <fieldset><legend>Сколько есть времени? · <output id="time">${span(a.time)}</output></legend><div><input type="range" name="time" min="0" max="${TIMES.length - 1}" step="1" value="${TIMES.indexOf(a.time)}" aria-label="Сколько есть времени"><div class="ends" aria-hidden="true"><span>30 минут</span><span>4 часа</span></div></div></fieldset>
        <fieldset><legend>Кто играет?</legend>${radio('skill', SKILLS, a.skill)}</fieldset>
        <fieldset><legend>Какое настроение?</legend>${radio('mood', MOODS.map((m) => [m, m === 'кооператив' ? 'Играть вместе' : cap(m)]), a.mood)}</fieldset>
        <fieldset><legend>Какая сложность?</legend>${radio('level', [1, 2, 3].map((l) => [l, LEVEL_NAME[l]]), a.level)}</fieldset>
      </form></div>
      <div class="dockbar"><button class="btn go" data-act="build"><span>Собрать вечер<small id="hint">${hint()}</small></span></button></div>`;
  },

  evening(code) {
    const e = unpack(code); if (!e) return screens.lost('Этот вечер не открылся', 'Ссылка неполная или игры больше нет в базе.');
    const { a, slots, total } = e, saved = st.evenings.some((x) => x.code === code), left = a.time - total;
    const notes = st.notes?.code === code ? st.notes.list : [], gift = st.gift === code;
    return `<div class="page">${back()}
      ${hero('route', gift ? 'Вас зовут играть' : 'Ваш вечер', `<p class="strong">${people(a.players)} · ${span(a.time)}</p><p>${cap(a.mood)}, ${LEVEL_NAME[a.level].toLowerCase()} сложность</p>`)}
      <div class="time"><p>Примерно ${span(total)}<span>${left > 0 ? `запас ${left} мин` : left ? `на ${-left} мин дольше` : 'ровно по времени'}</span></p><div class="bar" aria-hidden="true">${slots.map((s) => `<i style="flex:${s.minutes};--c:${bar(s.id)}"></i>`).join('')}${left > 0 ? `<span style="flex:${left}"></span>` : ''}</div></div>
      ${notes.map((n) => `<p class="note">${icon('spark')}<span>${h(n)}</span></p>`).join('')}
      <ol class="page">${slots.map((s, i) => { const g = game(s.id), why = reasons(g, a); return `<li class="slot">
        <p class="role"><b>${i + 1}</b>${ROLES[s.role]}<span>≈ ${s.minutes} мин</span></p>
        <div class="what"><a class="pic" href="#/game/${g.id}" tabindex="-1" aria-hidden="true">${cover(g.id)}</a><div><h2 class="name">${h(g.title)}</h2>${metaLine(g)}<p class="small">${h(g.pitch)}</p>${why.length ? `<p class="why">${cap(why.join(', '))}</p>` : ''}${place(g.id)}</div></div>
        <div class="pair"><button class="btn soft mini" data-act="swap" data-role="${s.role}">${icon('swap')}Заменить</button><a class="btn dark mini" href="#/game/${g.id}">Подробнее${icon('next')}</a></div></li>`; }).join('')}</ol>
      ${st.club ? `<a class="btn line" href="#/staff/${slots.map((s) => s.id).join('-')}">${icon('pin')}Где взять эти игры</a>` : ''}
      <button class="btn go" data-act="save"${saved ? ' aria-pressed="true"' : ''}>${icon(saved ? 'check' : 'mark')}${saved ? 'Вечер сохранён' : 'Сохранить вечер'}</button>
      <div class="pair"><button class="btn line mini" data-act="share">${icon('send')}Позвать</button><button class="btn line mini" data-act="again">${icon('swap')}Другой вечер</button></div></div>`;
  },

  catalog() {
    return `<div class="page">${back()}${hero('find', st.club ? 'Игры клуба' : 'Все игры', `<p>${st.club ? 'Сразу видно, на какой полке лежит.' : 'Ищите по названию или по настроению.'}</p>`)}
      <div class="find"><input id="q" type="search" placeholder="Название или настроение" aria-label="Поиск игры" autocomplete="off" enterkeyhint="search" value="${h(st.query)}">${icon('search')}<button data-act="clear" aria-label="Очистить поиск">${icon('x')}</button></div>
      <div class="filters" role="group" aria-label="Фильтры">${FILTERS.map(([t], i) => `<button data-act="filter" data-i="${i}" aria-pressed="${st.filters.has(i)}">${t}</button>`).join('')}</div>
      <div id="found" class="page">${found()}</div></div>`;
  },

  game(id) {
    const g = game(id); if (!g) return screens.lost('Такой игры нет', 'Возможно, её убрали из базы.');
    const rate = st.rates[g.id] || 0, like = similar(g);
    const pane = {
      about: () => `<section><h2>Описание</h2><p>${h(g.about)}</p></section><section><h2>Подойдёт, если</h2><p>${h(g.yes)}</p></section><section><h2>Не понравится, если</h2><p>${h(g.no)}</p></section>${g.tip ? `<p class="tip"><b>Совет ведущего.</b> ${h(g.tip)}</p>` : ''}`,
      faq: () => `<div>${faq(g).map(([q, x]) => `<details><summary>${q}</summary><p>${x}</p></details>`).join('')}</div>`,
      links: () => `<div>${[['play', 'Как играть: видео', `https://www.youtube.com/results?search_query=${encodeURIComponent(`${g.title} настольная игра правила`)}`], ['book', 'Правила текстом', `https://www.google.com/search?q=${encodeURIComponent(`${g.title} настольная игра правила pdf`)}`], ['bars', 'Отзывы на BoardGameGeek', `https://boardgamegeek.com/geeksearch.php?action=search&objecttype=boardgame&q=${encodeURIComponent(g.orig || g.title)}`]].map(([i, t, u]) => `<a class="go-out" target="_blank" rel="noopener" data-act="open" href="${h(u)}">${icon(i)}${t}${icon('out')}</a>`).join('')}</div>`,
    };
    const p = st.club?.places.get(g.id);
    return `<div class="page">${back('overback')}<div class="poster">${cover(g.id, true)}</div>
      <header class="top">${g.orig && g.orig !== g.title ? `<p class="orig">${h(g.orig)}</p>` : ''}<h1 tabindex="-1">${h(g.title)}</h1><p>${h(g.pitch)}</p>
        <dl class="stats"><div><dt>${icon('users')}Игроки</dt><dd>${seats(g)}</dd></div><div><dt>${icon('clock')}Время</dt><dd>${mins(g)}</dd></div><div><dt>${icon('bars')}Сложность</dt><dd>${LEVEL_NAME[g.level]}</dd></div></dl>
        <ul class="tags" aria-label="Настроение">${g.moods.map((m) => `<li>${m}</li>`).join('')}</ul></header>
      ${p ? `<p class="where"><span>Где лежит:<br>полка ${h(p.shelf)}, ячейка ${p.cell}</span><b aria-hidden="true">${h(p.shelf)} · ${p.cell}</b></p>` : st.club ? `<p class="where">Сейчас этой игры нет на полках клуба.</p>` : ''}
      <div class="seg" role="tablist">${[['about', 'Описание'], ['faq', 'Вопросы'], ['links', 'Ссылки']].map(([k, t]) => `<button role="tab" data-act="section" data-k="${k}" aria-selected="${st.section === k}">${t}</button>`).join('')}</div>
      <div class="body" role="tabpanel">${pane[st.section]()}</div>
      <section class="rate"><h2>Играли? Оцените!</h2><p class="small mut" id="ratehint">${rateHint(rate)}</p><div class="paws" role="radiogroup" aria-label="Ваша оценка">${[1, 2, 3, 4, 5].map((n) => `<label class="${n <= rate ? 'on' : ''}"><input type="radio" name="rate" value="${n}" aria-label="${n} из 5"${n === rate ? ' checked' : ''}>${pawn()}</label>`).join('')}</div></section>
      <a class="btn dark" target="_blank" rel="noopener" data-act="open" href="${h(shopUrl(g))}" style="min-height:64px">Понравилась игра?<br>Найти в магазине${icon('bag')}</a>
      <button class="btn line mini" data-act="sharegame" data-id="${g.id}">${icon('send')}Отправить игру другу</button>
      ${like.length ? `<h2 style="margin-top:12px">Похожие игры</h2>${shelfRow(like)}` : ''}</div>`;
  },

  saved() {
    const list = st.evenings.map((x) => [x, unpack(x.code)]).filter(([, e]) => e), loved = Object.entries(st.rates).filter(([id, n]) => n >= 4 && game(id)).sort((x, y) => y[1] - x[1]).map(([id]) => game(id));
    return `<div class="page">${back()}${hero('saved', 'Мои вечера', '<p>Сохранённые подборки и любимые игры.</p>')}
      ${list.length ? `<ul class="rows">${list.map(([x, e]) => `<li class="slot" style="padding:12px"><a class="row" style="border:0;padding:0" href="#/evening/${x.code}"><div class="pic">${cover(e.slots.find((s) => s.role === 'main')?.id || e.slots[0].id)}</div><div><h2 class="h3" style="font:600 16px/1.3 Golos,sans-serif">${h(evTitle(e))}</h2><p>${people(e.a.players)} · ${span(e.a.time)}</p></div></a><div class="pair" style="margin-top:10px"><button class="btn soft mini" data-act="sharecode" data-code="${x.code}">${icon('send')}Позвать</button><button class="btn line mini" data-act="forget" data-code="${x.code}">Удалить</button></div></li>`).join('')}</ul>` : empty('pick', 'Пока пусто', 'Соберите вечер и нажмите «Сохранить». Он появится здесь.', '<a class="btn dark" href="#/quiz">Собрать вечер</a>')}
      ${loved.length ? `<h2 style="margin-top:12px">Вам понравились</h2>${shelfRow(loved)}` : ''}</div>`;
  },

  events() {
    if (!st.club) return screens.noclub();
    const day = (d) => d.toLocaleDateString('ru', { weekday: 'long' }), month = (d) => d.toLocaleDateString('ru', { day: 'numeric', month: 'long' }).split(' ')[1];
    return `<div class="page">${back()}${hero('event', 'Ближайшие события', '<p>Приходите поиграть с ведущим и найти компанию.</p>')}
      ${st.club.events.length ? st.club.events.map((e, i) => `<article class="event"><div class="day"><div class="date"><span><b>${e.at.getDate()}</b></span>${month(e.at)}</div><div><h2>${h(e.title)}</h2><p class="mut small" style="margin-top:4px">${cap(day(e.at))}, ${e.at.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })}${e.weekly ? ' · каждую неделю' : ''}</p></div></div>
        <p>${h(e.about)}</p>${e.who ? `<p class="who"><b>Кому подойдёт</b>${h(e.who)}</p>` : ''}<button class="btn dark mini" data-act="join" data-i="${i}">Хочу прийти</button></article>`).join('') : empty('saved', 'Пока ничего не назначено', 'Загляните через пару дней.')}</div>`;
  },

  prices() {
    if (!st.club) return screens.noclub();
    const c = st.club;
    return `<div class="page">${back()}${hero('price', 'Тарифы и акции', '<p>Сколько стоит вечер и как заплатить меньше.</p>')}${c.demo ? `<p class="note">${icon('spark')}<span>${h(c.note)}</span></p>` : ''}
      <section class="box"><h2>Тарифы</h2>${c.prices.map((p) => `<div class="price"><span>${h(p.name)}</span><span><b>${p.price.toLocaleString('ru')} <i>${h(c.currency)}</i></b><br><span class="small mut">${h(p.unit)}</span></span></div>`).join('')}</section>
      <section class="box"><h2>Акции</h2>${c.deals.map((d) => `<div class="deal"><h3>${h(d.title)}</h3><p class="mut">${h(d.text)}</p></div>`).join('')}</section></div>`;
  },

  staff(ids) {
    if (!st.club) return screens.noclub();
    if (ids && ids !== st.staffFrom) { st.staffFrom = ids; st.staff = ids.split('-').map(Number).filter(game); st.done = new Set(); keepStaff(); }
    return `<div class="page">${back()}${hero('staff', 'Собрать со склада', '<p>Добавьте игры, и я выстрою полки по порядку.</p>')}
      <div class="find"><input id="sq" type="search" placeholder="Какую игру несём?" aria-label="Добавить игру в список" autocomplete="off" enterkeyhint="done">${icon('search')}<button data-act="sclear" aria-label="Очистить поиск">${icon('x')}</button></div>
      <div id="hits" class="hits"></div><div id="pull" class="page">${pullList()}</div></div>`;
  },

  noclub: () => `<div class="page">${back()}${empty('lost', 'Вы не в клубе', 'Полки, цены и события видны, если открыть бота по QR-коду клуба.', '<button class="btn dark" data-act="demo">Посмотреть пример</button>')}</div>`,
  lost: (title = 'Тут ничего нет', text = 'Страница потерялась, как кубик под диваном.') => `<div class="page">${back()}${empty('lost', title, text, '<a class="btn dark" href="#/quiz">Собрать вечер</a>')}</div>`,
};

/* Мелкая логика экранов */
const bar = (id) => { const c = coverColor(id); return ['#fff6e9', '#f2dcb8'].includes(c) ? '#ffc23c' : c === '#1a1917' ? '#a39b90' : c; };
const shopUrl = (g) => (st.club?.shop || 'https://www.google.com/search?q={игра}').replace('{игра}', encodeURIComponent(st.club?.shop ? g.title : `купить настольную игру ${g.title}`));
const rateHint = (n) => ['Чем больше оценок, тем точнее я советую.', 'Больше не посоветую.', 'Понял, буду советовать реже.', 'Нормально. Учту.', 'Отлично, запомнил!', 'В любимые!'][n];
function hint() {
  const a = st.answers, n = pool().filter((g) => fits(g, a.players) && minutes(g, a) <= a.time && g.moods.includes(a.mood) && g.level === a.level).length;
  return n ? `Точно подходит ${count(n)}` : 'Точных совпадений нет, найду близкие';
}
function found() {
  const list = search(pool().filter((g) => [...st.filters].every((i) => FILTERS[i][1](g))), st.query);
  if (!st.query.trim()) list.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  return list.length ? `<p class="mut small" role="status">${count(list.length)}</p><ul class="rows">${list.map(row).join('')}</ul>`
    : empty('lost', 'Ничего не нашлось', st.filters.size ? 'Попробуйте убрать фильтры.' : 'Проверьте название или поищите по настроению: «подумать», «хаос».', '<button class="btn dark" data-act="reset">Сбросить всё</button>');
}
const similar = (g) => pool().filter((x) => x !== g).map((x) => [x.moods.filter((m) => g.moods.includes(m)).length * 2 + (x.moods[0] === g.moods[0]) - Math.abs(x.level - g.level) * 1.5 - Math.abs(x.max - g.max) * .3 - Math.abs(x.tmax - g.tmax) / 40, x]).sort((a, b) => b[0] - a[0]).slice(0, 6).map(([, x]) => x);
function faq(g) {
  const [b1, b2] = g.best, best = b1 === b2 ? `${b1}` : `${b1}–${b2}`;
  return [
    ['Подойдёт новичкам?', g.level === 1 ? `Да. Правила объясняются примерно за ${g.rules} ${plural(g.rules, 'минуту', 'минуты', 'минут')}.` : g.level === 2 ? `Да, если есть терпение: на правила уйдёт около ${g.rules} минут. Лучше, когда за столом есть кто-то опытный.` : `Лучше начать с игр попроще. Одни правила займут около ${g.rules} минут.`],
    ['Сколько человек лучше всего?', g.min === g.max ? `Только ${g.min}, это игра-дуэль.` : `Играть можно от ${g.min} до ${g.max}, но интереснее всего, когда вас ${best}.`],
    ['Можно играть вдвоём?', g.min > 2 ? `Нет, нужно хотя бы ${g.min} ${plural(g.min, 'человек', 'человека', 'человек')}.` : b1 <= 2 ? 'Да, и это один из лучших составов.' : 'Можно, но большой компанией веселее.'],
    ['Мы играем друг против друга?', g.moods.includes('кооператив') ? 'Нет, вы заодно и вместе пытаетесь победить игру.' : 'Да, у победы один хозяин или одна команда.'],
  ];
}
const keepStaff = () => tg.write('staff', { club: st.club.code, ids: st.staff, done: [...st.done] });
function pullList() {
  if (!st.staff.length) return `<p class="note">${icon('spark')}<span>Начните писать название. Можно добавить сразу пять игр: маршрут пойдёт от полки к полке, без возвращений.</span></p>`;
  const ids = [...st.staff].sort(byPlace(st.club.places)), left = ids.filter((id) => !st.done.has(id)).length;
  return `<div class="sect" style="margin:0"><h2 role="status">${left ? `Осталось взять: ${left}` : 'Всё собрано!'}</h2><button class="link small" data-act="swipe">Очистить</button></div>
    <ul class="pull">${ids.map((id) => { const p = st.club.places.get(id); return `<li><label><input type="checkbox" data-id="${id}"${st.done.has(id) ? ' checked' : ''}><b><span class="sr">Полка </span>${p ? `${h(p.shelf)} · ${p.cell}` : '—'}</b><strong>${h(game(id).title)}${p ? '' : '<br><span class="small mut">нет на полках</span>'}</strong><span class="tick">${icon('check')}</span></label><button data-act="drop" data-id="${id}" aria-label="Убрать «${h(game(id).title)}»">${icon('x')}</button></li>`; }).join('')}</ul>`;
}
function hits(q) {
  const list = q.trim() ? search(pool().filter((g) => !st.staff.includes(g.id)), q).slice(0, 5) : [];
  $('#hits').innerHTML = list.map((g) => { const p = st.club.places.get(g.id); return `<button data-act="add" data-id="${g.id}">${icon('plus')}${h(g.title)}<b>${h(p.shelf)} · ${p.cell}</b></button>`; }).join('') || (q.trim() ? '<p class="mut small">Такой игры на полках нет или она уже в списке.</p>' : '');
}

/* Переходы. Адрес лежит в #, поэтому «назад» работает и в Telegram, и в браузере. */
const stack = []; let current = '';
const TABS = { home: 'home', quiz: 'quiz', evening: 'quiz', catalog: 'catalog', events: 'events', saved: 'saved', prices: 'home', staff: 'home' };
const parse = () => { const [, name = '', arg = ''] = (location.hash.startsWith('#/') ? location.hash : '#/').split('/'); return [name || 'home', decodeURIComponent(arg)]; };
const go = (to, replace) => { if (replace) { history.replaceState(null, '', to); show(); } else if (location.hash === to) show(); else location.hash = to; };

function show(keep = false) {
  const [name, arg] = parse(), key = `${name}/${arg}`;
  const y = scrollY; let to = 0;
  if (key !== current) {
    const at = stack.findIndex((s) => s.key === key), top = stack.at(-1);
    if (top) top.y = y;
    if (at >= 0 && at === stack.length - 2) { stack.pop(); to = stack.at(-1).y; } else if (name === 'home') { stack.length = 0; stack.push({ key, y: 0 }); } else stack.push({ key, y: 0 });
    if (name === 'game' && !keep) st.section = 'about';
  } else to = y;
  const same = key === current; current = key;
  if (sheet.open) sheet.close();
  if (TABS[name]) st.tab = st.club || TABS[name] !== 'events' ? TABS[name] : 'saved';
  if (st.club && name === 'saved') st.tab = 'home';
  view.innerHTML = (Object.hasOwn(screens, name) ? screens[name] : screens.lost)(...(arg ? [arg] : []));
  if (same) $('.page', view).style.animation = 'none';
  view.classList.toggle('dock', name === 'quiz');
  const items = [['home', 'Главная', 'home'], ['quiz', 'Подбор', 'spark'], ['catalog', 'Каталог', 'list'], st.club ? ['events', 'События', 'cal'] : ['saved', 'Мои', 'mark']];
  tabs.hidden = false; tabs.innerHTML = items.map(([k, t, i]) => `<a href="#/${k === 'home' ? '' : k}"${st.tab === k ? ' aria-current="page"' : ''}>${icon(i)}${t}</a>`).join('');
  document.title = name === 'home' ? 'Meeple Games' : `${$('h1, h2', view)?.textContent || 'Meeple Games'} · Meeple Games`;
  tg.backButton(name === 'home' ? null : goBack);
  scrollTo({ top: to, behavior: 'instant' });
  if (!same && stack.length > 1) $('h1', view)?.focus({ preventScroll: true });
  if (name === 'quiz') paintRange();
}
const goBack = () => (stack.length > 1 ? history.back() : go('#/'));

let toastTimer;
function say(text, label = '', fn = null) {
  toast.innerHTML = `<span>${h(text)}</span>${label ? `<button>${label}</button>` : ''}`; toast.classList.add('on');
  if (fn) $('button', toast).onclick = () => { toast.classList.remove('on'); fn(); };
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('on'), label ? 6000 : 3000);
}
const modal = (title, html) => { sheet.innerHTML = `<div class="cap"><h2 id="cap">${title}</h2><button data-act="close" aria-label="Закрыть">${icon('x')}</button></div>${html}`; sheet.setAttribute('aria-labelledby', 'cap'); sheet.showModal(); };

function openEvening(a, seed = 0) {
  const e = evening(pool(), a, { rates: st.rates, seed });
  if (!e) return say('Для такой компании игр не нашлось. Попробуйте добавить времени.');
  const code = pack(a, e.slots); st.notes = { code, list: e.notes }; st.gift = null; return code;
}
async function shareEvening(code) {
  const e = unpack(code), res = await tg.share(`Собираемся играть! ${people(e.a.players)}, ${span(e.a.time)}:\n${e.slots.map((s, i) => `${i + 1}. ${game(s.id).title}`).join('\n')}`, linkTo(`e_${code}`));
  if (res === 'copied') say('Приглашение скопировано. Вставьте его в чат.'); if (res === 'failed') say('Не получилось скопировать. Попробуйте ещё раз.');
}
async function enter(code, to = '#/') {
  try { const club = await loadClub(code, st.all); if (!club) throw new Error(code); st.club = club; tg.write('club', code); current = ''; go(to, true); return true; } catch (e) { console.error(e); say('Не получилось открыть клуб. Проверьте интернет.', 'Повторить', () => enter(code, to)); return false; }
}

const acts = {
  back: goBack, close: () => sheet.close(),
  demo: async () => { tg.buzz(); if (await enter('demo')) { scrollTo(0, 0); say('Это пример клуба. Выйти можно крестиком сверху.'); } },
  leave: () => { const code = st.club.code; st.club = null; tg.write('club', ''); current = ''; show(); say('Вы вышли из клуба', 'Вернуться', () => enter(code)); },
  preset: (b) => { st.answers = { ...PRESETS[b.dataset.i][1] }; tg.write('answers', st.answers); acts.build(); },
  build: () => { const code = openEvening(st.answers); if (code) { tg.buzz('medium'); go(`#/evening/${code}`); } },
  again: () => { const { a } = unpack(parse()[1]); let code, n = 0; do code = openEvening(a, ++st.seed); while (code === parse()[1] && ++n < 6); if (code) { tg.buzz(); go(`#/evening/${code}`, true); scrollTo({ top: 0, behavior: 'smooth' }); } },
  swap: (b) => {
    const e = unpack(parse()[1]), role = b.dataset.role, list = swaps(pool(), e.a, e.slots, role, { rates: st.rates, n: 5 });
    st.swap = { e, role };
    modal(`Чем заменить «${h(game(e.slots.find((s) => s.role === role).id).title)}»?`, list.length ? `<ul class="rows">${list.map((s) => { const g = game(s.id), why = reasons(g, e.a); return `<li><button class="row" data-act="take" data-id="${g.id}"><div class="pic">${cover(g.id)}</div><div><span class="name">${h(g.title)}</span><p class="meta"><span>${icon('clock')}≈ ${s.minutes} мин</span><span>${LEVEL_NAME[g.level]}</span></p>${why.length ? `<p class="why">${cap(why.join(', '))}</p>` : ''}</div></button></li>`; }).join('')}</ul>` : empty('lost', 'Замены нет', 'В оставшееся время больше ничего не помещается. Добавьте времени или соберите другой вечер.'));
  },
  take: (b) => { const { e, role } = st.swap, before = parse()[1], id = +b.dataset.id, slots = e.slots.map((s) => (s.role === role ? { ...s, id } : s)), code = pack(e.a, slots); tg.buzz(); go(`#/evening/${code}`, true); say(`Теперь «${game(id).title}»`, 'Вернуть', () => go(`#/evening/${before}`, true)); },
  save: async () => {
    const code = parse()[1], had = st.evenings.some((x) => x.code === code);
    st.evenings = had ? st.evenings.filter((x) => x.code !== code) : [{ code, at: Date.now() }, ...st.evenings].slice(0, 20);
    const kept = await tg.write('evenings', st.evenings); show();
    if (!kept) return say('Не получилось сохранить: память браузера закрыта.');
    if (had) say('Убрали из сохранённых'); else { tg.buzz('ok'); say('Вечер сохранён', 'Открыть', () => go('#/saved')); }
  },
  share: () => shareEvening(parse()[1]), sharecode: (b) => shareEvening(b.dataset.code),
  forget: (b) => { const old = st.evenings; st.evenings = old.filter((x) => x.code !== b.dataset.code); tg.write('evenings', st.evenings); show(); say('Вечер удалён', 'Вернуть', () => { st.evenings = old; tg.write('evenings', old); show(); }); },
  sharegame: async (b) => { const g = game(b.dataset.id), res = await tg.share(`Давай сыграем в «${g.title}»? ${g.pitch}`, linkTo(`g_${g.id}`)); if (res === 'copied') say('Ссылка скопирована. Вставьте её в чат.'); if (res === 'failed') say('Не получилось скопировать. Попробуйте ещё раз.'); },
  open: (b) => tg.open(b.href),
  section: (b) => { st.section = b.dataset.k; show(true); $(`[data-k=${st.section}]`).focus({ preventScroll: true }); },
  clear: () => { st.query = $('#q').value = ''; $('#found').innerHTML = found(); $('#q').focus(); },
  filter: (b) => { const i = +b.dataset.i; st.filters.has(i) ? st.filters.delete(i) : st.filters.add(i); b.setAttribute('aria-pressed', st.filters.has(i)); tg.buzz('pick'); $('#found').innerHTML = found(); },
  reset: () => { st.query = ''; st.filters.clear(); show(); },
  join: (b) => {
    const e = st.club.events[b.dataset.i], text = `Здравствуйте! Хочу прийти на «${e.title}», ${e.at.toLocaleDateString('ru', { day: 'numeric', month: 'long' })} в ${e.at.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })}. Есть места?`;
    if (st.club.contact) return tg.open(`https://t.me/${st.club.contact}?text=${encodeURIComponent(text)}`);
    modal('Так выглядит запись', `<p>В настоящем клубе откроется чат с администратором, а сообщение уже будет написано:</p><p class="note" style="margin-top:12px">${icon('send')}<span>${h(text)}</span></p>`);
  },
  add: (b) => { st.staff.push(+b.dataset.id); keepStaff(); tg.buzz('pick'); const q = $('#sq'); q.value = ''; hits(''); $('#pull').innerHTML = pullList(); q.focus(); },
  drop: (b) => { const id = +b.dataset.id; st.staff = st.staff.filter((x) => x !== id); st.done.delete(id); keepStaff(); $('#pull').innerHTML = pullList(); },
  sclear: () => { $('#sq').value = ''; hits(''); $('#sq').focus(); },
  swipe: () => { const old = [st.staff, st.done]; st.staff = []; st.done = new Set(); st.staffFrom = null; keepStaff(); $('#pull').innerHTML = pullList(); say('Список очищен', 'Вернуть', () => { [st.staff, st.done] = old; keepStaff(); if (parse()[0] === 'staff') $('#pull').innerHTML = pullList(); }); },
};

function paintRange() { const r = $('input[type=range]'); r.style.setProperty('--at', `${r.value / r.max * 100}%`); r.setAttribute('aria-valuetext', span(TIMES[r.value])); }

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (b) { if (b.dataset.act === 'open' && !tg.inTelegram()) return; ev.preventDefault(); acts[b.dataset.act](b); return; }
  if (ev.target === sheet) sheet.close();
  const m = ev.target.closest('.hero .guide'); if (m) { tg.buzz(); m.classList.remove('hopping'); void m.getBoundingClientRect(); m.classList.add('hopping'); }
});
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.id === 'q') { st.query = t.value; $('#found').innerHTML = found(); }
  else if (t.id === 'sq') hits(t.value);
  else if (t.dataset.id && t.type === 'checkbox') { const id = +t.dataset.id; t.checked ? st.done.add(id) : st.done.delete(id); keepStaff(); tg.buzz(st.done.size === st.staff.length ? 'ok' : 'pick'); $('#pull h2').textContent = st.staff.length - st.done.size ? `Осталось взять: ${st.staff.length - st.done.size}` : 'Всё собрано!'; }
  else if (t.name === 'rate') { const id = +parse()[1]; st.rates[id] = +t.value; tg.write('rates', st.rates); tg.buzz('pick'); t.closest('.paws').querySelectorAll('label').forEach((l, i) => l.classList.toggle('on', i < t.value)); $('#ratehint').textContent = rateHint(+t.value); }
  else if (t.closest('#quiz')) {
    const v = t.value; st.answers[t.name] = t.name === 'time' ? TIMES[v] : ['players', 'level'].includes(t.name) ? +v : v;
    if (t.name === 'time') { $('#time').textContent = span(st.answers.time); paintRange(); }
    $('#hint').textContent = hint(); tg.buzz('pick'); tg.write('answers', st.answers);
  }
});
document.addEventListener('submit', (ev) => ev.preventDefault());
document.addEventListener('keydown', (ev) => { if (ev.key !== 'Enter') return; if (ev.target.id === 'sq') $('#hits button')?.click(); if (ev.target.id === 'q') ev.target.blur(); });

async function boot() {
  view.innerHTML = `<div class="wait" role="status"><span class="hop">${guide('hello')}</span><p>Раскладываю игры…</p></div>`;
  try {
    await tg.start();
    const [games, evenings, rates, club, answers] = await Promise.all([loadGames(), tg.read('evenings', []), tg.read('rates', {}), tg.read('club', ''), tg.read('answers', null)]);
    if (!games.length) throw new Error('пустая база');
    Object.assign(st, { all: games, byId: new Map(games.map((g) => [g.id, g])), evenings: Array.isArray(evenings) ? evenings : [], rates: rates || {} });
    if (answers && PEOPLE.includes(answers.players) && TIMES.includes(answers.time) && SK.includes(answers.skill) && MOODS.includes(answers.mood)) st.answers = answers;
    // Ссылка вида e_…, g_12, club_demo или staff_demo; хвост _at-код открывает сразу нужный клуб.
    const [, body, at] = tg.startParam().match(/^(.*?)(?:_at-([a-z0-9]+))?$/i), [kind] = body.split('_'), rest = body.slice(kind.length + 1);
    const code = at || (['club', 'staff'].includes(kind) ? rest : '') || club;
    if (code) st.club = await loadClub(code, games).catch(() => null);
    if (st.club) { tg.write('club', st.club.code); const s = await tg.read('staff', null); if (s?.club === st.club.code) { st.staff = s.ids.filter(game); st.done = new Set(s.done); } }
    window.addEventListener('hashchange', () => show());
    const fresh = body && !location.hash.startsWith('#/') && tg.tab.get('mg_started') !== body;
    if (fresh) {
      tg.tab.set('mg_started', body);
      if (kind === 'e') { st.gift = rest; return go(`#/evening/${rest}`, true); }
      if (kind === 'g') return go(`#/game/${rest}`, true);
      if (kind === 'staff') return go('#/staff', true);
      return go('#/', true);
    }
    show();
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="page">${empty('lost', 'Не получилось загрузить игры', 'Проверьте интернет и попробуйте ещё раз.', '<button class="btn dark" id="retry">Повторить</button>')}</div>`;
    $('#retry').onclick = boot;
  }
}
boot();

// На складе часто нет связи: последняя загруженная версия открывается и без интернета.
try { if (location.protocol === 'https:') navigator.serviceWorker?.register('sw.js').catch(() => {}); } catch { /* браузер запретил, работаем без этого */ }
