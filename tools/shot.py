"""Снимки экранов в Chrome для проверки, все сразу. Нужен запущенный сервер: python tools/serve.py

python tools/shot.py папка имя=адрес[@ширинаxвысота][!full][!dark] ...
"""
import asyncio
import re
import sys
import time
from pathlib import Path

from playwright.async_api import async_playwright


async def shot(browser, out, job):
    name, url = job.split("=", 1)
    full, dark = "!full" in url, "!dark" in url
    url = url.replace("!full", "").replace("!dark", "")
    size = re.search(r"@(\d+)x(\d+)$", url)
    w, h = map(int, size.groups()) if size else (390, 844)
    began = time.time()
    page = await browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=1.5, is_mobile=w < 700, has_touch=w < 700, color_scheme="dark" if dark else "light", reduced_motion="reduce")
    page.set_default_timeout(7000)
    page.on("console", lambda m: m.type == "error" and print(name, "console:", m.text, m.location.get("url")))
    page.on("pageerror", lambda e: print(name, "error:", e))
    try:
        await page.goto(url[: size.start()] if size else url, wait_until="domcontentloaded")
        await page.wait_for_selector(".page, #out, body > div > svg")
        await asyncio.wait_for(page.evaluate("document.fonts.ready.then(() => 1)"), 6)
        await page.wait_for_timeout(200)
        wide = await page.evaluate("document.documentElement.scrollWidth - innerWidth")
        if wide > 0:
            print(name, f"вылезает вбок на {wide}px")
        await page.screenshot(path=str(out / f"{name}.png"), full_page=full)
    except Exception as e:
        print(name, "не снято:", type(e).__name__, str(e)[:160])
    finally:
        await page.close()
    if time.time() - began > 6:
        print(name, f"медленно: {time.time() - began:.1f} с")


async def main():
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="chrome")
        gate = asyncio.Semaphore(4)

        async def one(job):
            async with gate:
                try:
                    await asyncio.wait_for(shot(browser, out, job), 15)
                except asyncio.TimeoutError:
                    print(job.split("=")[0], "не снято: страница зависла")
        await asyncio.gather(*map(one, sys.argv[2:]))
        sys.stdout.flush()
        try:
            await asyncio.wait_for(browser.close(), 4)
        except asyncio.TimeoutError:
            pass  # Chrome иногда не закрывается сам, снимки уже готовы

asyncio.run(main())
