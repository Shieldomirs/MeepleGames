"""Ни один экран не должен быть шире телефона. python tests/width.py [адрес]"""
import asyncio
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5191"
ROUTES = ["", "quiz", "catalog", "saved", "game/10", "game/34", "game/67", "game/15", "game/81", "game/210", "how", "evening/8_240_1_0_3_w17-m33-l22", "evening/4_90_1_0_1_w17-m72-l22", "events", "prices", "staff/17-72-22-34-15", "нет"]
FIND = """w => { const out = []; for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.width && r.right > w + 1 && !e.closest('.shelfrow, .filters, .strip, .viewer, svg')) out.push(e.tagName + '.' + e.className + ' ' + Math.round(r.right)); } return [document.documentElement.scrollWidth, out.slice(0, 3)] }"""


async def walk(browser, width, start, fonts):
    ctx = await browser.new_context(viewport={"width": width, "height": 700}, is_mobile=True, has_touch=True, reduced_motion="reduce")
    page = await ctx.new_page(); page.set_default_timeout(6000); bad = 0
    if not fonts:
        await page.route("**/fonts.g*/**", lambda r: r.abort())
    await page.goto(BASE + start, wait_until="domcontentloaded"); await page.wait_for_selector(".page")
    await page.evaluate("Promise.race([document.fonts.ready.then(() => 1), new Promise(r => setTimeout(r, 4000))])")
    for r in ROUTES:
        await page.evaluate("r => { location.hash = '#/' + r }", r); await page.wait_for_timeout(60)
        full, wide = await page.evaluate(FIND, width)
        if full > width or wide:
            bad += 1; print(f"✗ {width}px{'' if fonts else ' без Google Fonts'} /{r}: {full}px {wide}")
        for el in ("[data-act=swap]", "[data-act=join]", "[data-act=why]", "[data-act=allfilters]", "[data-act=photo]"):
            if await page.locator(el).count():
                await page.evaluate("s => document.querySelector(s).click()", el); full, wide = await page.evaluate(FIND, width)
                if full > width or wide:
                    bad += 1; print(f"✗ {width}px /{r} шторка: {full}px {wide}")
                await page.evaluate("document.querySelector('dialog').close()")
    await ctx.close(); return bad


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="chrome")
        n = sum(await asyncio.gather(*(walk(b, w, s, f) for w, f in ((320, True), (390, True), (320, False), (360, False)) for s in ("/", "/?startapp=club_demo"))))
        await b.close()
    print(f"Экранов: {len(ROUTES) * 8}, вылезает: {n}"); sys.exit(bool(n))

asyncio.run(main())
