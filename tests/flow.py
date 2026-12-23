"""Живые сценарии: нажимаем всё, как человек. Нужен сервер: python tools/serve.py 5191

python tests/flow.py [адрес]
"""
import asyncio
import json
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5191"
log, failed = [], []


def ok(name, yes, more=""):
    log.append(("✓ " if yes else "✗ ОШИБКА ") + name + (f" — {more}" if more != "" else ""))
    if not yes:
        failed.append(name)


async def page_at(browser, path="/", init=None, **kw):
    ctx = await browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, reduced_motion="reduce", permissions=["clipboard-read", "clipboard-write"], **kw)
    ctx.set_default_timeout(6000)
    page = await ctx.new_page()
    page.on("pageerror", lambda e: ok(f"без ошибок на {path}", False, str(e)))
    await page.add_init_script("delete Navigator.prototype.share")  # системное окно «Поделиться» в тесте не нужно
    if init:
        await page.add_init_script(init)
    await page.route("**/fonts.g*/**", lambda r: r.abort())
    await page.goto(BASE + path, wait_until="domcontentloaded")
    await page.wait_for_selector(".page")
    return page


text = lambda p, s: p.inner_text(s)


async def guest(b):
    p = await page_at(b); paper = "getComputedStyle(document.body).backgroundColor"; light = await p.evaluate(paper)
    await p.click("[data-act=theme]"); dark = await p.evaluate(paper); await p.reload(); await p.wait_for_selector(".page")
    ok("тёмная тема включается и переживает перезагрузку", dark != light and await p.evaluate(paper) == dark)
    await p.click("[data-act=theme]"); ok("светлая тема возвращается", await p.evaluate(paper) == light)
    await p.click("a.start"); await p.click("label:has-text('6') >> nth=0")
    await p.locator("input[name=time]").evaluate("e => { e.value = 2; e.dispatchEvent(new Event('input', {bubbles: true})) }")
    ok("ползунок меняет время", "1 ЧАС" in (await text(p, "legend:has(output)")).upper())
    await p.click("label:has-text('Хаос')"); before = await text(p, "#hint")
    await p.click("#genres label:has-text('Вечеринка')"); ok("жанр объясняется и сужает выбор", len(await text(p, "#genres")) > 200 and await text(p, "#hint") != before, await text(p, "#hint"))
    await p.click(".tune summary"); await p.click(".tune label:has-text('Без них')")
    await p.click("[data-act=build]"); await p.wait_for_selector(".slot")
    ok("жанр виден в вечере", "вечеринка" in (await text(p, ".hero")).lower())
    await p.click("[data-act=why] >> nth=0"); ok("«Почему она» показывает факты и характер", await p.locator("dialog .ticks li").count() >= 6); await p.click("[data-act=close]")
    ok("вечер собрался под ответы", "6 человек" in await text(p, ".hero") and "дольше" not in await text(p, ".time"))
    before, url = await text(p, ".slot >> nth=1"), p.url
    await p.click("[data-act=swap] >> nth=1"); await p.click("[data-act=take] >> nth=0"); await p.wait_for_timeout(100)
    ok("замена поменяла только одну игру", before != await text(p, ".slot >> nth=1") and not await p.locator("dialog[open]").count())
    await p.click("#toast button"); await p.wait_for_timeout(100)
    ok("«Вернуть» возвращает игру", p.url == url)
    await p.click("[data-act=again]"); await p.wait_for_timeout(100)
    ok("«Другой вечер» даёт другой", p.url != url)
    await p.click("[data-act=save]"); ok("сохранение видно на кнопке", "сохранён" in await text(p, "[data-act=save]"))
    await p.click("[data-act=share]"); await p.wait_for_timeout(100)
    invite = await p.evaluate("navigator.clipboard.readText()")
    ok("приглашение скопировано", "Собираемся играть" in invite and "startapp=e_" in invite, invite.replace("\n", " | "))
    names = await p.locator(".slot h2").all_inner_texts()
    await p.click(".slot .btn.dark >> nth=0"); await p.wait_for_selector(".poster")
    ok("вкладка меню не сбивается на карточке", "ПОДБОР" in (await text(p, "#tabs [aria-current]")).upper())
    await p.click(".paws label >> nth=3"); ok("оценка запомнилась", await p.locator(".paws .on").count() == 4)
    await p.click("[data-act=mark][data-n='1'] >> nth=0"); await p.click("[data-act=mark][data-n='-1'] >> nth=1"); hint = await text(p, "#ratehint")
    ok("отметки «нравится» и «не нравится» меняют совет", "Чаще" in hint and "Реже" in hint, hint)
    await p.click("[data-k=faq]"); await p.click("summary >> nth=0"); ok("вопросы открываются", await p.locator("details[open]").count() == 1)
    await p.go_back(); await p.wait_for_selector(".slot"); ok("«назад» ведёт к вечеру", names == await p.locator(".slot h2").all_inner_texts())
    await p.reload(); await p.wait_for_selector(".slot"); ok("обновление страницы не теряет вечер", "сохранён" in await text(p, "[data-act=save]"))
    await p.goto(BASE + "/#/saved"); await p.wait_for_selector(".hero"); ok("вечер лежит в «Моих»", await p.locator("[data-act=forget]").count() == 1 and "понравились" in await text(p, "#view"))
    await p.click("[data-act=forget]"); await p.click("#toast button"); ok("удаление можно отменить", await p.locator("[data-act=forget]").count() == 1)
    friend = await page_at(b, invite.split("\n")[-1].replace(BASE, ""))
    ok("друг видит тот же вечер", "ЗОВУТ" in (await text(friend, "h1")).upper() and names == await friend.locator(".slot h2").all_inner_texts())
    await friend.click("#tabs a >> nth=0"); await friend.reload(); await friend.wait_for_selector(".page")
    ok("ссылка не открывает вечер повторно", "СЫГРАТЬ" in (await text(friend, "h1")).upper())


async def finder(b):
    p = await page_at(b, "/#/catalog"); n = p.locator(".rows .row")
    total = int((await text(p, "#found p")).split()[0]); ok("в каталоге все игры, показаны первые сорок", total == 274 and await n.count() == 40, total)
    await p.click("[data-act=more]"); ok("«Показать ещё» добавляет игры", await n.count() == 80)
    await p.fill("#q", "каркасон"); ok("поиск прощает опечатку", "КАРКАССОН" in (await n.first.inner_text()).upper())
    await p.fill("#q", "ыыыы"); ok("пустой поиск предлагает выход", await p.locator(".empty [data-act=reset]").count() == 1)
    await p.click("[data-act=reset]"); found = lambda: p.evaluate("+document.querySelector('#found p').textContent.split(' ')[0]")
    await p.click("[data-act=filter]:has-text('Стратегия')"); many = await found(); await p.click("[data-act=allfilters]")
    await p.click("dialog label:has-text('С миниатюрами')"); await p.click("dialog label:has-text('4 часа и дольше')"); told = await text(p, "#seen"); await p.click("#seen"); few = await found()
    ok("фильтры складываются", 0 < few < many < total and str(few) in told, f"{total} → {many} → {few}")
    await p.click("[data-act=allfilters]"); await p.click("[data-act=nofilters]"); await p.click("#seen"); ok("«Сбросить» возвращает всё", await found() == total)
    await p.goto(BASE + "/#/catalog/" + "Детектив"); await p.wait_for_timeout(80); ok("ссылка на жанр открывает жанр", 9 < await found() < 40)
    await p.click("[data-act=filter][aria-pressed=true]"); await p.evaluate("scrollTo(0, 500)"); await n.nth(6).click(); await p.wait_for_selector(".poster"); ok("карточка открывается сверху", await p.evaluate("scrollY") == 0)
    await p.click("[data-act=back]"); await p.wait_for_selector("#q"); await p.wait_for_timeout(80)
    ok("«назад» возвращает на то же место", abs(await p.evaluate("scrollY") - 500) < 60, await p.evaluate("scrollY"))
    for bad in ("/#/game/999", "/#/evening/мусор", "/#/evening/4_90_1_0_1_w999", "/#/constructor", "/#/staff"):
        await p.goto(BASE + bad); await p.wait_for_timeout(60); ok(f"битый адрес {bad}", await p.locator(".empty").count() == 1)


async def club(b):
    p = await page_at(b); await p.click("[data-act=demo]"); await p.wait_for_selector(".clubbar")
    await p.click("a[href='#/events']:visible >> nth=0"); await p.wait_for_selector(".event")
    ok("события будущие и по порядку", await p.locator(".event").count() == 4)
    await p.click("[data-act=join] >> nth=0"); ok("запись показывает готовое сообщение", "Хочу прийти" in await text(p, "dialog")); await p.click("[data-act=close]")
    await p.goto(BASE + "/#/catalog"); await p.wait_for_selector(".place"); ok("в каталоге видны полки", await p.locator(".row .place").count() == await p.locator(".rows .row").count())
    await p.goto(BASE + "/#/staff"); await p.wait_for_selector("#sq")
    for q in ("уно", "диксит", "азул", "бэнг"):
        await p.fill("#sq", q); await p.press("#sq", "Enter")
    spots = [s.replace("Полка", "").strip().split(" · ") for s in await p.locator(".pull b").all_inner_texts()]; keys = [(a.strip(), int(c)) for a, c in spots]
    ok("четыре игры за четыре ввода, полки по порядку", len(keys) == 4 and keys == sorted(keys), keys)
    await p.click(".pull label >> nth=0"); ok("отметка уменьшает остаток", "3" in await text(p, "#pull h2"))
    await p.reload(); await p.wait_for_selector(".pull"); ok("список пережил перезагрузку", await p.locator(".pull input:checked").count() == 1)
    await p.click("[data-act=swipe]"); await p.click("#toast button"); ok("очистку можно отменить", await p.locator(".pull li").count() == 4)
    await p.goto(BASE + "/#/"); await p.wait_for_selector("[data-act=leave]"); await p.click("[data-act=leave]"); ok("из клуба можно выйти", await p.locator(".clubbar").count() == 0)
    staff = await page_at(b, "/?startapp=staff_demo"); ok("ссылка для сотрудника", "СКЛАДА" in (await text(staff, "h1")).upper())


async def rough(b):
    # Нет сети, битая таблица, вредный текст в таблице.
    # sw.js включается только на https и загружает таблицу сам, мимо подмены, поэтому здесь он отключён.
    ctx = await b.new_context(service_workers="block"); ctx.set_default_timeout(6000); p = await ctx.new_page(); broken = True

    async def games(route):
        await (route.abort() if broken else route.continue_())
    await p.route("**/games.csv", games); await p.goto(BASE); await p.wait_for_selector("#retry"); broken = False
    await p.click("#retry"); await p.wait_for_selector("a.start"); ok("после обрыва связи помогает «Повторить»", True)
    q = await ctx.new_page(); head = "Код,Игра,Оригинал,От,До,Лучше,Мин,Макс,Сложность,Правила,Жанры,Дуэль,Коротко,Описание,Подойдёт,Не подойдёт,Совет\n"
    rows = head + '1,"<img src=x onerror=window.hacked=1>",,2,6,4,10,20,лёгкая,3,Вечеринка,мало,"а, б",в,г,д,\n' + "2,Кривая строка,,,,,,,,,,,,,,,\n" + "3,Своя игра,,2,8,4,20,40,средняя,5,Логика,много,к,о,п,н,\n"
    await q.route("**/games.csv", lambda r: r.fulfill(body=rows, content_type="text/csv")); await q.goto(BASE + "/#/catalog"); await q.wait_for_selector(".row")
    ok("кривая строка таблицы не роняет приложение", await q.locator(".row").count() == 2); ok("текст из таблицы не выполняется как код", not await q.evaluate("window.hacked"))


FAKE = """
window.TelegramWebviewProxy = {}; window.calls = [];
const cloud = {}; const cb = {};
window.Telegram = { WebApp: { platform: 'ios', colorScheme: 'dark', initDataUnsafe: { start_param: 'g_10_at-demo' }, isVersionAtLeast: () => true, ready() { calls.push('ready') }, expand() {}, onEvent(n, f) { cb[n] = f }, disableVerticalSwipes() {},
  setHeaderColor(c) { calls.push('head ' + c) }, setBackgroundColor() {}, openLink(u) { calls.push('link ' + u) }, openTelegramLink(u) { calls.push('tg ' + u) },
  HapticFeedback: { impactOccurred() {}, selectionChanged() {}, notificationOccurred() {} }, BackButton: { on: false, show() { this.on = true }, hide() { this.on = false }, onClick(f) { this.f = f }, offClick() { this.f = null } },
  CloudStorage: { getItem(k, f) { f(null, cloud[k] || '') }, setItem(k, v, f) { cloud[k] = v; f(null, true) } } } }; window.cloud = cloud;
"""


async def telegram(b):
    ctx = await b.new_context(viewport={"width": 390, "height": 844}); ctx.set_default_timeout(6000); p = await ctx.new_page(); await p.add_init_script(FAKE)
    p.on("pageerror", lambda e: ok("без ошибок в Telegram", False, str(e)))
    await p.route("https://telegram.org/**", lambda r: r.fulfill(body="", content_type="text/javascript")); await p.goto(BASE); await p.wait_for_selector(".poster")
    ok("Telegram: ссылка открыла игру в клубе", await p.locator(".where").count() == 1); ok("Telegram: тёмная тема", await p.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(23, 21, 19)")
    ok("Telegram: работает его кнопка «назад», своей нет", await p.evaluate("Telegram.WebApp.BackButton.on") and not await p.locator(".back").is_visible())
    await p.evaluate("Telegram.WebApp.BackButton.f()"); await p.wait_for_selector("a.start"); ok("Telegram: на главной кнопка «назад» скрыта", not await p.evaluate("Telegram.WebApp.BackButton.on"))
    await p.goto(BASE + "/#/evening/4_90_1_0_1_w17-m42-l22"); await p.wait_for_selector(".slot"); await p.click("[data-act=save]"); await p.click("[data-act=share]")
    ok("Telegram: вечер ушёл в облако", len(json.loads(await p.evaluate("cloud.evenings"))) == 1); sent = (await p.evaluate("calls")); ok("Telegram: «Позвать» открывает выбор чата", any(x.startswith("tg https://t.me/share/url") and "_at-demo" in x for x in sent))


async def photos(b):
    p = await page_at(b); data = await p.evaluate("fetch('data/photos.json').then(r => r.ok ? r.json() : {}).catch(() => ({}))")
    if not data: return ok("фотографий пока нет", True)
    code = max(data, key=lambda k: len(data[k])); await p.goto(BASE + "/#/game/" + code); await p.wait_for_selector(".strip img")
    ok("в карточке есть лента фото", await p.locator(".strip button").count() == len(data[code]))
    await p.click(".strip button >> nth=1"); at = "(v => Math.round(v.scrollLeft / v.clientWidth))(document.querySelector('.viewer'))"
    ok("фото открывается то, на которое нажали", await p.evaluate(at) == 1); await p.click("[data-act=flip][data-by='1']"); await p.wait_for_timeout(80); ok("фото листаются", await p.evaluate(at) == 2 % len(data[code]))
    ok("у каждого фото указан автор", await p.locator(".viewer figcaption a[href^='https://']").count() == len(data[code]))
    ok("фото загрузились", await p.evaluate("Promise.all([...document.querySelectorAll('.viewer img')].map(i => i.decode().then(() => 1, () => 0))).then(x => x.every(Boolean))"))


async def cloud(b):
    # Нет связи с облаком Telegram: оценка остаётся на устройстве и уходит в облако при следующем открытии.
    ctx = await b.new_context(service_workers="block", viewport={"width": 390, "height": 844}); ctx.set_default_timeout(6000); down = "true"; p = await ctx.new_page()
    await p.route("https://telegram.org/**", lambda r: r.fulfill(body="", content_type="text/javascript"))
    await p.add_init_script(FAKE + "const set = Telegram.WebApp.CloudStorage.setItem; Telegram.WebApp.CloudStorage.setItem = (k, v, f) => localStorage.getItem('test_down') ? f('нет сети') : set(k, v, f);")
    await p.goto(BASE); await p.wait_for_selector(".poster"); await p.evaluate("localStorage.setItem('test_down', '1')")
    await p.click(".paws label >> nth=4"); await p.wait_for_timeout(100); lost = await p.evaluate("cloud.rates || ''")
    await p.evaluate("localStorage.removeItem('test_down')"); await p.reload(); await p.wait_for_selector(".poster"); await p.wait_for_timeout(100)
    ok("Telegram: оценка без связи не теряется и доезжает в облако", lost == "" and '"10":5' in (await p.evaluate("cloud.rates || ''")) and await p.locator(".paws .on").count() == 5)


async def locked(b):
    # Встроенное окно, где браузер запретил память и офлайн-режим.
    p = await page_at(b, init="for (const k of ['sessionStorage', 'localStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('нельзя', 'SecurityError') } }); Object.defineProperty(Navigator.prototype, 'serviceWorker', { get() { throw new DOMException('нельзя', 'SecurityError') } });")
    await p.click("a.start"); await p.click("[data-act=build]"); await p.wait_for_selector(".slot"); ok("без памяти браузера вечер собирается", True)
    await p.click(".slot .btn.dark >> nth=0"); await p.wait_for_selector(".poster"); await p.click("[data-k=links]")
    ok("внешние ссылки настоящие, а не кнопки", await p.locator("a.go-out[href^='https://']").count() == 3)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="chrome")
        for r, f in zip(await asyncio.gather(*(asyncio.wait_for(f(b), 40) for f in (guest, finder, club, rough, photos, telegram, cloud, locked)), return_exceptions=True), ("гость", "каталог", "клуб", "сбои", "фото", "telegram", "облако", "без памяти")):
            if isinstance(r, BaseException):
                ok(f"сценарий «{f}» дошёл до конца", False, f"{type(r).__name__}: {str(r)[:90]} … {str(r)[-420:]}")
        await b.close()
    print("\n".join(log)); print(f"\nПроверок: {len(log)}, ошибок: {len(failed)}"); sys.exit(bool(failed))

asyncio.run(main())
