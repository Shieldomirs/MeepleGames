import { CONFIG } from './config.js';
import * as tg from './tg.js';
import { loadGames, loadClub, search, LEVEL_NAME } from './data.js';
import { evening, swaps, reasons, parts, tasteOf, traits, TRAITS, exact, similar, pack, unpack as decode, answers, isAnswers, byPlace, plural, span, short, STEPS, ROLES, MOODS, TIMES, PEOPLE, AXES, GENRES, TUNES } from './pick.js';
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
  ['Мозговой штурм', { players: 4, time: 180, skill: 'pro', mood: 'подумать', level: 3, genres: ['Евро'] }],
  ['Поход с героями', { players: 4, time: 240, skill: 'mix', mood: 'кооператив', level: 2, genres: ['Приключение'], minis: 1 }],
  ['Эпик на весь день', { players: 6, time: 600, skill: 'pro', mood: 'подумать', level: 3, genres: ['Война', 'Стратегия'], shape: 1 }],
];
// Фильтры каталога. Внутри группы подходит любой из отмеченных, а разные группы должны совпасть все сразу.
const GROUPS = [
  ['Жанр', GENRES.map(([name]) => [name, (g) => g.genres.includes(name)])],
  ['Сколько вас', [['На двоих', (g) => g.best[0] === 2 || g.max === 2], ['3–4', (g) => g.min <= 4 && g.max >= 3 && g.best[0] <= 4 && g.best[1] >= 3], ['5–6', (g) => g.max >= 5 && g.best[1] >= 4], ['От 7', (g) => g.max >= 7]]],
  ['Время', [['До 30 минут', (g) => g.tmax <= 30], ['До часа', (g) => g.tmax > 30 && g.tmax <= 60], ['1–2 часа', (g) => g.tmax > 60 && g.tmax <= 120], ['2–4 часа', (g) => g.tmax > 120 && g.tmax < 240], ['4 часа и дольше', (g) => g.tmax >= 240]]],
  ['Сложность', [1, 2, 3].map((l) => [['', 'Лёгкие', 'Средние', 'Сложные'][l], (g) => g.level === l])],
  ['Миниатюры', [['С миниатюрами', (g) => g.minis], ['Без миниатюр', (g) => !g.minis]]],
  ['Настроение', MOODS.map((m) => [m === 'кооператив' ? 'Играем вместе' : m[0].toUpperCase() + m.slice(1), (g) => g.moods.includes(m)])],
];
const FILTERS = Object.fromEntries(GROUPS.flatMap(([, list], i) => list.map(([name, test], j) => [`${i}.${j}`, { name, test }])));
const QUICK = ['Стратегия', 'Карточная', 'Евро', 'На двоих', 'С миниатюрами', 'Играем вместе', 'До 30 минут', 'От 7', 'Приключение', '4 часа и дольше'].map((name) => Object.keys(FILTERS).find((k) => FILTERS[k].name === name));

const st = {
  all: [], byId: new Map(), club: null, evenings: [], rates: {}, marks: {}, tab: 'home', query: '', filters: new Set(), section: 'about', staff: [], done: new Set(), seed: 0, shown: 40, tuneOpen: false,
  answers: answers({ players: 4, time: 90, skill: 'mix', mood: 'поржать', level: 1 }),
};
const pool = () => (st.club ? st.all.filter((g) => st.club.places.has(g.id)) : st.all);
const game = (id) => st.byId.get(+id);
const people = (n) => (n >= 8 ? '8 и больше человек' : `${n} ${plural(n, 'человек', 'человека', 'человек')}`);
const seats = (g) => (g.min === g.max ? `${g.min}` : `${g.min}–${g.max}`);
const hrs = (m) => String(Math.round(m / 30) / 2).replace('.', ',');
const mins = (g) => (g.tmax >= 180 ? (hrs(g.tmin) === hrs(g.tmax) ? `${hrs(g.tmax)} ч` : `${hrs(g.tmin)}–${hrs(g.tmax)} ч`) : g.tmin === g.tmax ? `${g.tmin} мин` : `${g.tmin}–${g.tmax} мин`);
const count = (n) => `${n} ${plural(n, 'игра', 'игры', 'игр')}`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);

const unpack = (code) => decode(code, st.byId);
const linkTo = (payload) => { const full = payload + (st.club ? `_at-${st.club.code}` : ''); return CONFIG.bot ? `https://t.me/${CONFIG.bot}?startapp=${full}` : `${location.origin}${location.pathname}?startapp=${full}`; };

/* Общие куски */
const hero = (pose, title, text, extra = '') => `<header class="hero ${extra}"><div class="txt"><p class="eye">${h(st.club ? st.club.name : 'Meeple Games')}</p><h1 tabindex="-1">${title}</h1>${text}</div>${guide(pose)}</header>`;
const themeBtn = () => { const dark = tg.theme() === 'dark'; return `<button class="theme" data-act="theme" aria-label="${dark ? 'Включить светлую тему' : 'Включить тёмную тему'}">${icon(dark ? 'sun' : 'moon')}</button>`; };
const back = (cls = '') => { const b = stack.length > 1 ? `<button class="back ${cls}" data-act="back">${icon('back')}Назад</button>` : `<a class="back ${cls}" href="#/">${icon('home')}На главную</a>`; return cls ? b : `<div class="topline">${b}${themeBtn()}</div>`; };
// Картинка игры: настоящее фото, если оно есть, иначе наша рисованная обложка.
// В списках у всех игр рисованная обложка: фото партий в таком размере не читаются, они живут в карточке.
const pic = (g) => cover(g.id, g.genres);
const place = (id, cls = 'place') => { const p = st.club?.places.get(id); return p ? `<span class="${cls}">${icon('pin')}Полка ${h(p.shelf)}, ячейка ${p.cell}</span>` : ''; };
const metaLine = (g) => `<p class="meta"><span>${icon('users')}<span class="sr">Игроков: </span>${seats(g)}</span><span>${icon('clock')}${mins(g)}</span><span>${LEVEL_NAME[g.level]}</span>${g.minis ? `<span>${icon('fig')}миниатюры</span>` : ''}</p>`;
const row = (g) => `<li><a class="row" href="#/game/${g.id}"><div class="pic">${pic(g)}</div><div><h2 class="name">${h(g.title)}</h2>${metaLine(g)}${st.club ? place(g.id) : `<p>${h(g.pitch)}</p>`}</div></a></li>`;
const shelfRow = (list) => `<div class="shelfrow">${list.map((g) => `<a href="#/game/${g.id}"><div class="pic">${pic(g)}</div>${h(g.title)}</a>`).join('')}</div>`;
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
      ${hero('hello', 'Во что сыграть?', '<p>Соберу вечер из настолок под вашу компанию, время и настроение.</p>', 'big').replace('</header>', `${themeBtn()}</header>`)}
      <a class="start" href="#/quiz"><span>Подобрать игры<small>${count(list.length)} на выбор</small></span>${icon('spark')}</a>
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
    return `<div class="page">${back()}${hero('pick', 'Соберём вечер', '<p>Ответьте на вопросы или возьмите готовый вариант.</p>')}
      <h2 style="margin-top:8px">Быстрый старт</h2>
      <div class="presets">${PRESETS.map(([t, x], i) => `<button class="preset" data-act="preset" data-i="${i}">${t}<span>${x.players === 8 ? '8+' : x.players} чел. · ${hrs(x.time)} ч · ${x.genres ? x.genres[0].toLowerCase() : x.mood}</span></button>`).join('')}</div>
      <form id="quiz" class="page" style="margin-top:8px">
        <fieldset><legend>Сколько вас?</legend>${radio('players', PEOPLE.map((n) => [n, n === 8 ? '8+' : n]), a.players, 'num')}</fieldset>
        <fieldset><legend>Сколько есть времени? · <output id="time">${span(a.time)}</output></legend><div><input type="range" name="time" min="0" max="${TIMES.length - 1}" step="1" value="${TIMES.indexOf(a.time)}" aria-label="Сколько есть времени"><div class="ends" aria-hidden="true"><span>30 минут</span><span>весь день</span></div></div></fieldset>
        <fieldset><legend>Кто играет?</legend>${radio('skill', SKILLS, a.skill)}</fieldset>
        <fieldset><legend>Какое настроение?</legend>${radio('mood', MOODS.map((m) => [m, m === 'кооператив' ? 'Играть вместе' : cap(m)]), a.mood)}</fieldset>
        <fieldset><legend>Какая сложность?</legend>${radio('level', [1, 2, 3].map((l) => [l, LEVEL_NAME[l]]), a.level)}</fieldset>
        <fieldset id="genres"><legend>Какой жанр?</legend>${genrePick()}</fieldset>
        <details class="tune"${st.tuneOpen || Object.keys(TUNES).some((k) => a[k]) ? ' open' : ''}><summary>${icon('tune')}Настроить точнее</summary><div>${Object.entries(TUNES).map(([k, [name, list]]) => `<div class="tri" role="radiogroup" aria-label="${name}"><b>${name}</b><div>${list.map((t, i) => `<label><input type="radio" name="${k}" value="${i}"${a[k] === i ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></div>`).join('')}</div></details>
        <a class="link small how" href="#/how">Как я подбираю игры</a>
      </form></div>
      <div class="dockbar"><button class="btn go" data-act="build"><span>Собрать вечер<small id="hint">${hint()}</small></span></button></div>`;
  },

  evening(code) {
    const e = unpack(code); if (!e) return screens.lost('Этот вечер не открылся', 'Ссылка неполная или игры больше нет в базе.');
    const { a, slots, total } = e, saved = st.evenings.some((x) => x.code === code), left = a.time - total;
    const notes = st.notes?.code === code ? st.notes.list : [], gift = st.gift === code;
    return `<div class="page">${back()}
      ${hero('route', gift ? 'Вас зовут играть' : 'Ваш вечер', `<p class="strong">${people(a.players)} · ${span(a.time)}</p><p>${cap(wish(a))}</p>`)}
      <div class="time"><p>Примерно ${short(total)}<span>${left > 0 ? `запас ${short(left)}` : left ? `на ${short(-left)} дольше` : 'ровно по времени'}</span></p><div class="bar" aria-hidden="true">${slots.map((s) => `<i style="flex:${s.minutes};--c:${bar(s.id)}"></i>`).join('')}${left > 0 ? `<span style="flex:${left}"></span>` : ''}</div></div>
      ${notes.map((n) => `<p class="note">${icon('spark')}<span>${h(n)}</span></p>`).join('')}
      <ol class="page">${slots.map((s, i) => { const g = game(s.id), why = reasons(g, a), big = s.role === 'main' || s.role === 'more'; return `<li class="slot">
        <p class="role"><b>${i + 1}</b>${ROLES[s.role]}<span>≈ ${short(s.minutes)}</span></p>
        <div class="what"><a class="pic" href="#/game/${g.id}" tabindex="-1" aria-hidden="true">${pic(g)}</a><div><h2 class="name">${h(g.title)}</h2>${metaLine(g)}<p class="small">${h(g.pitch)}</p>${why.length ? `<p class="why">${cap(why.join(', '))}</p>` : ''}${place(g.id)}</div></div>
        ${big ? `<button class="fit" data-act="why" data-id="${g.id}" data-code="${code}">${fitLine(g, a)}<u>Почему она</u></button>` : ''}<div class="pair"><button class="btn soft mini" data-act="swap" data-role="${s.role}">${icon('swap')}Заменить</button><a class="btn dark mini" href="#/game/${g.id}">Подробнее${icon('next')}</a></div></li>`; }).join('')}</ol>
      ${st.club ? `<a class="btn line" href="#/staff/${slots.map((s) => s.id).join('-')}">${icon('pin')}Где взять эти игры</a>` : ''}
      <button class="btn go" data-act="save"${saved ? ' aria-pressed="true"' : ''}>${icon(saved ? 'check' : 'mark')}${saved ? 'Вечер сохранён' : 'Сохранить вечер'}</button>
      <div class="pair"><button class="btn line mini" data-act="share">${icon('send')}Позвать</button><button class="btn line mini" data-act="again">${icon('swap')}Другой вечер</button></div></div>`;
  },

  catalog(only) {
    if (only) { const k = Object.keys(FILTERS).find((x) => FILTERS[x].name === only); if (k) { st.filters = new Set([k]); st.query = ''; st.shown = 40; } history.replaceState(null, '', '#/catalog'); current = 'catalog/'; if (stack.length) stack.at(-1).key = current; }
    return `<div class="page">${back()}${hero('find', st.club ? 'Игры клуба' : 'Все игры', `<p>${st.club ? 'Сразу видно, на какой полке лежит.' : 'Ищите по названию, жанру или настроению.'}</p>`)}
      <div class="find"><input id="q" type="search" placeholder="Название или жанр" aria-label="Поиск игры" autocomplete="off" enterkeyhint="search" value="${h(st.query)}">${icon('search')}<button data-act="clear" aria-label="Очистить поиск">${icon('x')}</button></div>
      <div class="filters" id="chips" role="group" aria-label="Фильтры">${chips()}</div>
      <div id="found" class="page">${found()}</div></div>`;
  },

  game(id) {
    const g = game(id); if (!g) return screens.lost('Такой игры нет', 'Возможно, её убрали из базы.');
    const rate = st.rates[g.id] || 0, like = similar(pool(), g);
    const pane = {
      about: () => `<section><h2>Описание</h2><p>${h(g.about)}</p></section><section><h2>Подойдёт, если</h2><p>${h(g.yes)}</p></section><section><h2>Не понравится, если</h2><p>${h(g.no)}</p></section>${character(g)}${g.tip ? `<p class="tip"><b>Совет ведущего.</b> ${h(g.tip)}</p>` : ''}`,
      faq: () => `<div>${faq(g).map(([q, x]) => `<details><summary>${q}</summary><p>${x}</p></details>`).join('')}</div>`,
      links: () => `<div>${[['play', 'Как играть: видео', `https://www.youtube.com/results?search_query=${encodeURIComponent(`${g.title} настольная игра правила`)}`], ['book', 'Правила текстом', `https://www.google.com/search?q=${encodeURIComponent(`${g.title} настольная игра правила pdf`)}`], ['bars', 'Отзывы на BoardGameGeek', `https://boardgamegeek.com/geeksearch.php?action=search&objecttype=boardgame&q=${encodeURIComponent((g.orig || g.title).split(' · ')[0])}`]].map(([i, t, u]) => `<a class="go-out" target="_blank" rel="noopener" data-act="open" href="${h(u)}">${icon(i)}${t}${icon('out')}</a>`).join('')}</div>`,
    };
    const p = st.club?.places.get(g.id);
    return `<div class="page">${back('overback')}<div class="poster">${cover(g.id, g.genres, true)}</div>
      <header class="top">${g.orig && g.orig !== g.title ? `<p class="orig">${h(g.orig)}</p>` : ''}<h1 tabindex="-1">${h(g.title)}</h1><p>${h(g.pitch)}</p>
        <dl class="stats"><div><dt>${icon('users')}Игроки</dt><dd>${seats(g)}</dd></div><div><dt>${icon('clock')}Время</dt><dd>${mins(g)}</dd></div><div><dt>${icon('bars')}Сложность</dt><dd>${LEVEL_NAME[g.level]}</dd></div></dl>
        <ul class="tags" aria-label="Жанр и настроение">${g.genres.map((x) => `<li><a href="#/catalog/${encodeURIComponent(x)}">${x}</a></li>`).join('')}${g.minis ? `<li><a href="#/catalog/${encodeURIComponent('С миниатюрами')}">С миниатюрами</a></li>` : ''}${g.moods.map((m) => `<li class="soft">${m}</li>`).join('')}</ul></header>
      ${gallery(g)}
      ${p ? `<p class="where"><span>Где лежит:<br>полка ${h(p.shelf)}, ячейка ${p.cell}</span><b aria-hidden="true">${h(p.shelf)} · ${p.cell}</b></p>` : st.club ? `<p class="where">Сейчас этой игры нет на полках клуба.</p>` : ''}
      <div class="seg" role="tablist">${[['about', 'Описание'], ['faq', 'Вопросы'], ['links', 'Ссылки']].map(([k, t]) => `<button role="tab" data-act="section" data-k="${k}" aria-selected="${st.section === k}">${t}</button>`).join('')}</div>
      <div class="body" role="tabpanel">${pane[st.section]()}</div>
      <section class="rate"><h2>Играли? Оцените!</h2><p class="small mut" id="ratehint">${rateHint(rate, g)}</p><div class="paws" role="radiogroup" aria-label="Ваша оценка">${[1, 2, 3, 4, 5].map((n) => `<label class="${n <= rate ? 'on' : ''}"><input type="radio" name="rate" value="${n}" aria-label="${n} из 5"${n === rate ? ' checked' : ''}>${pawn()}</label>`).join('')}</div><div id="marks" class="marks">${marksBox(g)}</div></section>
      <a class="btn dark" target="_blank" rel="noopener" data-act="open" href="${h(shopUrl(g))}" style="min-height:64px">Понравилась игра?<br>Найти в магазине${icon('bag')}</a>
      <button class="btn line mini" data-act="sharegame" data-id="${g.id}">${icon('send')}Отправить игру другу</button>
      ${like.length ? `<h2 style="margin-top:12px">Похожие игры</h2>${shelfRow(like)}` : ''}</div>`;
  },

  saved() {
    const list = st.evenings.map((x) => [x, unpack(x.code)]).filter(([, e]) => e), loved = Object.entries(st.rates).filter(([id, n]) => n >= 4 && game(id)).sort((x, y) => y[1] - x[1]).map(([id]) => game(id));
    return `<div class="page">${back()}${hero('saved', 'Мои вечера', '<p>Сохранённые подборки и любимые игры.</p>')}
      ${list.length ? `<ul class="rows">${list.map(([x, e]) => `<li class="slot" style="padding:12px"><a class="row" style="border:0;padding:0" href="#/evening/${x.code}"><div class="pic">${pic(game((e.slots.find((s) => s.role === 'main') || e.slots[0]).id))}</div><div><h2 class="h3" style="font:600 16px/1.3 Golos,sans-serif">${h(evTitle(e))}</h2><p>${people(e.a.players)} · ${span(e.a.time)}</p></div></a><div class="pair" style="margin-top:10px"><button class="btn soft mini" data-act="sharecode" data-code="${x.code}">${icon('send')}Позвать</button><button class="btn line mini" data-act="forget" data-code="${x.code}">Удалить</button></div></li>`).join('')}</ul>` : empty('pick', 'Пока пусто', 'Соберите вечер и нажмите «Сохранить». Он появится здесь.', '<a class="btn dark" href="#/quiz">Собрать вечер</a>')}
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

  how() {
    const g = st.all.find((x) => x.title === '7 чудес. Дуэль') || st.all[0];
    return `<div class="page">${back()}${hero('find', 'Как я подбираю', '<p>Сначала факты, потом характер, потом ваш вкус.</p>')}
      <section class="box steps"><h2>По шагам</h2><ol>
        <li><b>Отбираю по фактам.</b> Число игроков и время вместе с объяснением правил не нарушаю никогда. Потом смотрю на жанр, миниатюры и сложность.</li>
        <li><b>Ставлю по порядку.</b> Из подходящих вперёд выходят те, у кого нужный характер: просите дуэль, и первой будет игра, где дуэли много.</li>
        <li><b>Подстраиваюсь под вас.</b> Оцените игру в её карточке и отметьте, что понравилось: жанр, характер или длина партии. От этих отметок я и отталкиваюсь. Если их нет, общая оценка переходит на всё сразу. Игры с 1 и 2 больше не предлагаю.</li>
        <li><b>Складываю вечер.</b> К главной игре добавляю разогрев и финал, чтобы время не пустовало.</li></ol></section>
      <p class="note">${icon('spark')}<span>Если всё сразу не сошлось, я беру самую близкую игру и пишу, в чём уступил.</span></p>
      ${likes()}
      <section class="box"><h2>Что такое характер</h2><p class="mut">Это наше мнение, поэтому ступеней всего три и решают они только порядок. Вот, например, «${h(g.title)}»:</p>${bars(g)}<dl class="terms" style="margin-top:18px">${AXES.map(([, name, low, high]) => `<div><dt>${name}</dt><dd>Мало: ${low}. Много: ${high}.</dd></div>`).join('')}</dl></section>
      <section class="box"><h2>Что значат жанры</h2>${terms()}</section>
      <a class="btn go" href="#/quiz">Подобрать игры</a></div>`;
  },

  noclub: () => `<div class="page">${back()}${empty('lost', 'Вы не в клубе', 'Полки, цены и события видны, если открыть бота по QR-коду клуба.', '<button class="btn dark" data-act="demo">Посмотреть пример</button>')}</div>`,
  lost: (title = 'Тут ничего нет', text = 'Страница потерялась, как кубик под диваном.') => `<div class="page">${back()}${empty('lost', title, text, '<a class="btn dark" href="#/quiz">Собрать вечер</a>')}</div>`,
};

/* Мелкая логика экранов */
const bar = (id) => { const c = coverColor(id); return ['#fff6e9', '#f2dcb8'].includes(c) ? '#ffc23c' : c === '#1a1917' ? '#a39b90' : c; };
const shopUrl = (g) => (st.club?.shop || 'https://www.google.com/search?q={игра}').replace('{игра}', encodeURIComponent(st.club?.shop ? g.title : `купить настольную игру ${g.title}`));
// Черты игры человеческими словами: «Чаще посоветую: дуэль, раздумья».
const TRAIT = { 'Вместе': 'играть на одной стороне', 'Удача': 'много удачи', 'Вредность': 'подставы', 'Смех': 'много смеха', 'Хаос': 'хаос', 'Дуэль': 'дуэль', 'Раздумья': 'раздумья', 'Атмосфера': 'атмосфера', 'Короткая партия': 'короткие партии', 'Партия на час-два': 'партии на час-два', 'Длинная партия': 'длинные партии' };
const traitName = (x) => TRAIT[x] || `жанр «${x.toLowerCase()}»`;
const taste = () => tasteOf(st.all, st.rates, st.marks);
const marked = (g, n) => traits(g).filter((x) => st.marks[g.id]?.[TRAITS.indexOf(x)] === n).map(traitName).join(', ');
function rateHint(n, g) {
  const up = marked(g, 1), down = marked(g, -1);
  if (up || down) return `${up ? `Чаще посоветую: ${up}. ` : ''}${down ? `Реже: ${down}.` : ''}${n && n < 3 ? ' Саму игру больше не предложу.' : ''}`;
  return ['Ваша оценка меняет подбор: она влияет и на похожие игры.', 'Эту больше не предложу, а похожие буду советовать реже.', 'Эту не предложу, а похожие буду советовать реже.', 'Нормально так нормально. Подбор не меняю.', 'Буду чаще советовать похожие.', 'В любимые! Похожие буду советовать чаще.'][n];
}
const marksBox = (g) => (st.rates[g.id] ? `<p class="small">А что именно? Отметьте, и подбор станет точнее. Можно пропустить.</p><ul>${traits(g).map((x) => { const i = TRAITS.indexOf(x), now = st.marks[g.id]?.[i], name = cap(traitName(x)); return `<li><span>${name}</span>${[[1, 'нравится'], [-1, 'не нравится']].map(([n, t]) => `<button data-act="mark" data-id="${g.id}" data-i="${i}" data-n="${n}" aria-pressed="${now === n}" aria-label="${name}: ${t}">${icon('up')}</button>`).join('')}</li>`; }).join('')}</ul>` : '');
const fitLine = (g, a) => { const list = parts(g, a), n = list.filter((p) => p.ok).length; return `<span class="dots" aria-hidden="true">${list.map((p) => `<i${p.ok ? ' class="on"' : ''}></i>`).join('')}</span><span>Совпало ${n} из ${list.length}</span>`; };
const wish = (a) => [a.mood, `${LEVEL_NAME[a.level].toLowerCase()} сложность`, ...a.genres.map((x) => x.toLowerCase()), a.minis && ['', 'с миниатюрами', 'без фигурок'][a.minis], a.mean && ['', 'мирно', 'пожёстче'][a.mean], a.luck && ['', 'поменьше удачи', 'побольше удачи'][a.luck]].filter(Boolean).join(', ');
const terms = () => `<dl class="terms">${GENRES.map(([name, about]) => `<div><dt><a href="#/catalog/${encodeURIComponent(name)}">${name}</a></dt><dd>${about}</dd></div>`).join('')}</dl>`;
function genrePick() {
  const a = st.answers, now = GENRES.filter(([n]) => a.genres.includes(n));
  return `<div><div class="opts"><label><input type="checkbox" name="genre" value=""${now.length ? '' : ' checked'}><span>Любой</span></label>${GENRES.map(([n]) => `<label><input type="checkbox" name="genre" value="${n}"${a.genres.includes(n) ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div><p class="small mut about" role="status">${now.length ? now.map(([n, about]) => (now.length > 1 ? `<b>${n}.</b> ${about}` : about)).join('<br>') : 'Можно выбрать несколько. Нажмите на жанр, и я объясню, что это.'}</p></div>`;
}
const bars = (g) => `<dl class="bars">${AXES.map(([k, name]) => `<div><dt>${name}</dt><dd><i data-n="${g.s[k]}" aria-hidden="true"><u></u><u></u><u></u></i>${STEPS[g.s[k]]}</dd></div>`).join('')}</dl>`;
function likes() {
  const list = Object.entries(taste()).sort((a, b) => b[1] - a[1]), up = list.filter(([, n]) => n > .2).slice(0, 3), down = list.filter(([, n]) => n < -.2).slice(-3), names = (x) => x.map(([n]) => traitName(n)).join(', ');
  return up.length || down.length ? `<section class="box"><h2>Что я понял про вас</h2>${up.length ? `<p>Чаще советую: ${names(up)}.</p>` : ''}${down.length ? `<p>Реже советую: ${names(down)}.</p>` : ''}</section>` : '';
}
const character = (g) => `<section class="char"><h2>Характер игры</h2>${bars(g)}<a class="link small" href="#/how" style="display:inline-grid;align-items:center">Как это влияет на подбор</a></section>`;
const gallery = (g) => (g.photos.length ? `<section class="photos"><h2>Фото</h2><div class="strip">${g.photos.map((p, i) => `<button data-act="photo" data-id="${g.id}" data-i="${i}" aria-label="Открыть фото ${i + 1} из ${g.photos.length}"><img src="photos/${h(p.f)}" alt="" loading="lazy" width="${p.w}" height="${p.h}"></button>`).join('')}</div></section>` : '');
function chips() {
  const on = [...st.filters], list = [...on, ...QUICK.filter((k) => !st.filters.has(k))];
  return `<button class="all" data-act="allfilters">${icon('tune')}Фильтры${on.length ? ` · ${on.length}` : ''}</button>${list.map((k) => `<button data-act="filter" data-k="${k}" aria-pressed="${st.filters.has(k)}">${FILTERS[k].name}</button>`).join('')}`;
}
const passes = (g) => GROUPS.every((_, i) => { const on = [...st.filters].filter((k) => k.startsWith(`${i}.`)); return !on.length || on.some((k) => FILTERS[k].test(g)); });
const filterSheet = () => `${GROUPS.map(([name, list], i) => `<fieldset class="flat"><legend>${name}</legend><div class="opts">${list.map(([t], j) => `<label><input type="checkbox" name="f" value="${i}.${j}"${st.filters.has(`${i}.${j}`) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`).join('')}<div class="pair stick"><button class="btn line" data-act="nofilters">Сбросить</button><button class="btn dark" data-act="close" id="seen">${seen()}</button></div>`;
const seen = () => { const n = pool().filter(passes).length; return n ? `Показать ${n}` : 'Ничего нет'; };
function refilter() { st.shown = 40; $('#chips').innerHTML = chips(); $('#found').innerHTML = found(); }
function hint() {
  const n = exact(pool(), st.answers);
  return n ? `Точно подходит ${count(n)}` : 'Точных совпадений нет, найду близкие';
}
function found() {
  const list = search(pool().filter(passes), st.query);
  if (!st.query.trim()) list.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  return list.length ? `<p class="mut small" role="status">${count(list.length)}</p><ul class="rows">${list.slice(0, st.shown).map(row).join('')}</ul>${list.length > st.shown ? `<button class="btn line" data-act="more">Показать ещё ${Math.min(40, list.length - st.shown)}</button>` : ''}`
    : empty('lost', 'Ничего не нашлось', st.filters.size ? 'Попробуйте убрать фильтры.' : 'Проверьте название или поищите по настроению: «подумать», «хаос».', '<button class="btn dark" data-act="reset">Сбросить всё</button>');
}
function faq(g) {
  const [b1, b2] = g.best, best = b1 === b2 ? `${b1}` : `${b1}–${b2}`;
  return [
    ['Подойдёт новичкам?', g.level === 1 ? `Да. Правила объясняются примерно за ${g.rules} ${plural(g.rules, 'минуту', 'минуты', 'минут')}.` : g.level === 2 ? `Да, если есть терпение: на правила уйдёт около ${g.rules} минут. Лучше, когда за столом есть кто-то опытный.` : `Лучше начать с игр попроще. Одни правила займут около ${g.rules} минут.`],
    ['Сколько человек лучше всего?', g.min === g.max ? `Только ${g.min}, это игра-дуэль.` : `Играть можно от ${g.min} до ${g.max}, но интереснее всего, когда вас ${best}.`],
    ['Можно играть вдвоём?', g.min > 2 ? `Нет, нужно хотя бы ${g.min} ${plural(g.min, 'человек', 'человека', 'человек')}.` : b1 <= 2 ? 'Да, и это один из лучших составов.' : 'Можно, но большой компанией веселее.'],
    ['Мы играем друг против друга?', g.s.coop === 3 && g.s.mean === 1 ? 'Нет, вы заодно и вместе пытаетесь победить игру.' : g.s.coop === 3 ? 'Вроде бы вы заодно, но у кого-то за столом может быть своя тайная цель.' : g.s.coop === 2 ? 'Сторонами: свои вместе, чужие против.' : 'Да, победитель один.'],
    ['Много ли решает удача?', g.s.luck === 3 ? 'Много. Зато у новичка есть шанс обыграть опытного.' : g.s.luck === 2 ? 'Удача помогает, но хорошие решения важнее.' : 'Почти ничего не решает: выигрывает тот, кто лучше думал.'],
    ['Не поссоримся?', g.s.mean === 3 ? 'Можете. Здесь подставляют и отбирают, поэтому играйте с теми, кто не обижается.' : g.s.mean === 2 ? 'Мешать друг другу придётся, но без жестокости.' : 'Нет, игра мирная.'],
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
const TABS = { home: 'home', quiz: 'quiz', evening: 'quiz', catalog: 'catalog', how: 'quiz', events: 'events', saved: 'saved', prices: 'home', staff: 'home' };
const parse = () => { const [, name = '', arg = ''] = (location.hash.startsWith('#/') ? location.hash : '#/').split('/'); return [name || 'home', decodeURIComponent(arg)]; };
const go = (to, replace) => { if (replace) { history.replaceState(null, '', to); show(); } else if (location.hash === to) show(); else location.hash = to; };

function show(keep = false) {
  const [name, arg] = parse(), key = `${name}/${arg}`;
  const y = scrollY; let to = 0;
  if (key !== current) {
    const top = stack.at(-1);
    if (top) top.y = y;
    if (stack.at(-2)?.key === key) { stack.pop(); to = stack.at(-1).y; } else if (name === 'home') { stack.length = 0; stack.push({ key, y: 0 }); } else stack.push({ key, y: 0 });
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
  const e = evening(pool(), a, { rates: st.rates, taste: taste(), seed });
  if (!e) return say('Для такой компании и времени игр не нашлось. Попробуйте добавить времени.');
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
  theme: () => { tg.write('theme', tg.setTheme(tg.theme() === 'dark' ? 'light' : 'dark')); tg.buzz('pick'); document.querySelectorAll('.theme').forEach((b) => { b.outerHTML = themeBtn(); }); $('.theme')?.focus({ preventScroll: true }); },
  why: (b) => {
    const g = game(b.dataset.id), { a } = unpack(b.dataset.code), list = parts(g, a), part = (fact) => `<ul class="ticks">${list.filter((p) => p.fact === fact).map((p) => `<li class="${p.ok ? 'on' : ''}">${icon(p.ok ? 'check' : 'x')}<span>${h(p.label)}<small>${h(p.value)}</small></span><span class="sr">${p.ok ? 'совпало' : 'не совпало'}</span></li>`).join('')}</ul>`;
    modal(`Почему «${h(g.title)}»`, `<h3>По фактам</h3>${part(true)}<h3>По характеру</h3>${part(false)}<a class="btn line mini" href="#/how">Как я подбираю игры</a>`);
  },
  photo: (b) => {
    const g = game(b.dataset.id), start = +b.dataset.i;
    modal(h(g.title), `<div class="viewer" tabindex="0" aria-label="Фотографии, листайте вбок">${g.photos.map((p, i) => `<figure><img src="photos/${h(p.f)}" alt="${h(g.title)}, фото ${i + 1}" width="${p.w}" height="${p.h}"><figcaption>${i + 1} из ${g.photos.length} · Фото: ${h(p.by)}, <a target="_blank" rel="noopener" data-act="open" href="${h(p.page)}">${h(p.lic)}</a></figcaption></figure>`).join('')}</div>${g.photos.length > 1 ? `<div class="pair"><button class="btn line mini" data-act="flip" data-by="-1">${icon('back')}Назад</button><button class="btn line mini" data-act="flip" data-by="1">Дальше${icon('next')}</button></div>` : ''}`);
    const v = $('.viewer', sheet); v.scrollTo({ left: start * v.clientWidth, behavior: 'instant' });
  },
  flip: (b) => { const v = $('.viewer', sheet), n = v.children.length, at = Math.round(v.scrollLeft / v.clientWidth); v.scrollTo({ left: (at + +b.dataset.by + n) % n * v.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); },
  mark: (b) => {
    const { id, i, n } = b.dataset, now = { ...st.marks[id] }; if (now[i] === +n) delete now[i]; else now[i] = +n;
    if (Object.keys(now).length) st.marks[id] = now; else delete st.marks[id];
    tg.write('marks', st.marks); tg.buzz('pick'); $('#marks').innerHTML = marksBox(game(id)); $('#ratehint').textContent = rateHint(st.rates[id], game(id)); $(`#marks [data-i="${i}"][data-n="${n}"]`).focus({ preventScroll: true });
  },
  allfilters: () => modal('Фильтры', filterSheet()),
  nofilters: () => { st.filters.clear(); refilter(); acts.allfilters(); },
  more: () => { const n = st.shown; st.shown += 40; $('#found').innerHTML = found(); $(`#found li:nth-child(${n + 1}) a`)?.focus({ preventScroll: true }); },
  preset: (b) => { st.answers = answers(PRESETS[b.dataset.i][1]); tg.write('answers', st.answers); acts.build(); },
  build: () => { const code = openEvening(st.answers); if (code) { tg.buzz('medium'); go(`#/evening/${code}`); } },
  again: () => { const { a } = unpack(parse()[1]); let code, n = 0; do code = openEvening(a, ++st.seed); while (code === parse()[1] && ++n < 6); if (code) { tg.buzz(); go(`#/evening/${code}`, true); scrollTo({ top: 0, behavior: 'smooth' }); } },
  swap: (b) => {
    const e = unpack(parse()[1]), role = b.dataset.role, list = swaps(pool(), e.a, e.slots, role, { rates: st.rates, taste: taste(), n: 5 });
    st.swap = { e, role };
    modal(`Чем заменить «${h(game(e.slots.find((s) => s.role === role).id).title)}»?`, list.length ? `<ul class="rows">${list.map((s) => { const g = game(s.id), why = reasons(g, e.a); return `<li><button class="row" data-act="take" data-id="${g.id}"><div class="pic">${pic(g)}</div><div><span class="name">${h(g.title)}</span><p class="meta"><span>${icon('clock')}≈ ${short(s.minutes)}</span><span>${LEVEL_NAME[g.level]}</span></p>${why.length ? `<p class="why">${cap(why.join(', '))}</p>` : ''}</div></button></li>`; }).join('')}</ul>` : empty('lost', 'Замены нет', 'В оставшееся время больше ничего не помещается. Добавьте времени или соберите другой вечер.'));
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
  filter: (b) => { const k = b.dataset.k; st.filters.has(k) ? st.filters.delete(k) : st.filters.add(k); tg.buzz('pick'); refilter(); $('#chips').scrollTo({ left: 0, behavior: 'smooth' }); $(`#chips [data-k="${k}"]`)?.focus({ preventScroll: true }); },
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
  if (t.id === 'q') { st.shown = 40; st.query = t.value; $('#found').innerHTML = found(); }
  else if (t.id === 'sq') hits(t.value);
  else if (t.dataset.id && t.type === 'checkbox') { const id = +t.dataset.id; t.checked ? st.done.add(id) : st.done.delete(id); keepStaff(); tg.buzz(st.done.size === st.staff.length ? 'ok' : 'pick'); $('#pull h2').textContent = st.staff.length - st.done.size ? `Осталось взять: ${st.staff.length - st.done.size}` : 'Всё собрано!'; }
  else if (t.name === 'rate') { const id = +parse()[1]; st.rates[id] = +t.value; tg.write('rates', st.rates); tg.buzz('pick'); t.closest('.paws').querySelectorAll('label').forEach((l, i) => l.classList.toggle('on', i < t.value)); $('#ratehint').textContent = rateHint(+t.value, game(id)); $('#marks').innerHTML = marksBox(game(id)); }
  else if (t.name === 'f') { t.checked ? st.filters.add(t.value) : st.filters.delete(t.value); tg.buzz('pick'); refilter(); $('#seen').textContent = seen(); }
  else if (t.closest('#quiz')) {
    const v = t.value;
    if (t.name === 'genre') {
      st.answers.genres = !v ? [] : t.checked ? [...st.answers.genres, v] : st.answers.genres.filter((x) => x !== v);
      const box = $('#genres'); box.innerHTML = `<legend>Какой жанр?</legend>${genrePick()}`; $(`input[value="${v}"]`, box).focus({ preventScroll: true });
    } else st.answers[t.name] = t.name === 'time' ? TIMES[v] : t.name in TUNES || ['players', 'level'].includes(t.name) ? +v : v;
    if (t.name === 'time') { $('#time').textContent = span(st.answers.time); paintRange(); }
    $('#hint').textContent = hint(); tg.buzz('pick'); tg.write('answers', st.answers);
  }
});
document.addEventListener('submit', (ev) => ev.preventDefault());
document.addEventListener('keydown', (ev) => { if (ev.key !== 'Enter') return; if (ev.target.id === 'sq') $('#hits button')?.click(); if (ev.target.id === 'q') ev.target.blur(); });

async function freshen() {
  if (tg.tab.get('mg_fresh')) return false;
  try {
    const own = ['app', 'config', 'covers', 'data', 'icons', 'pick', 'tg'].map((f) => `js/${f}.js`);
    const all = await Promise.all([...own, 'css/app.css', 'data/games.csv', location.pathname].map((u) => fetch(u, { cache: 'reload' })));
    if (all.some((r) => !r.ok)) return false;
    tg.tab.set('mg_fresh', '1'); if (!tg.tab.get('mg_fresh')) return false;
    location.reload(); return true;
  } catch { return false; }
}
async function boot() {
  view.innerHTML = `<div class="wait" role="status"><span class="hop">${guide('hello')}</span><p>Раскладываю игры…</p></div>`;
  try {
    await tg.start();
    const [games, evenings, rates, club, mine, theme, marks] = await Promise.all([loadGames(), tg.read('evenings', []), tg.read('rates', {}), tg.read('club', ''), tg.read('answers', null), tg.read('theme', ''), tg.read('marks', {})]);
    tg.useTheme(theme);
    if (!games.length) throw new Error('пустая база');
    Object.assign(st, { all: games, byId: new Map(games.map((g) => [g.id, g])), evenings: Array.isArray(evenings) ? evenings : [], rates: rates || {}, marks: marks || {} });
    if (mine && isAnswers(answers(mine))) st.answers = answers(mine);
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
    // Файлы скачались, но не подошли друг к другу: браузер держит старый код. Обновляем его и один раз открываемся заново.
    if (await freshen()) return;
    view.innerHTML = `<div class="page">${empty('lost', 'Не получилось загрузить игры', 'Проверьте интернет и попробуйте ещё раз.', '<button class="btn dark" id="retry">Повторить</button>')}</div>`;
    $('#retry').onclick = boot;
  }
}
boot();

// На складе часто нет связи: последняя загруженная версия открывается и без интернета.
try { if (location.protocol === 'https:') navigator.serviceWorker?.register('sw.js').catch(() => {}); } catch { /* браузер запретил, работаем без этого */ }
