"""Добавляет фото игры с Викисклада: скачивает, сжимает, записывает автора и лицензию.

python tools/photos.py 81 "File:Название снимка.jpg" ["File:Ещё один.jpg" ...]
python tools/photos.py --list список.json     # {"81": ["File:…", "File:…"], …}

Первое фото игры становится её превью в списках. Нужен Pillow: pip install pillow
Качаем в один поток и с паузой: Викисклад просит не спешить.
"""
import html
import io
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT, SMALL, BOOK = ROOT / "photos", ROOT / "photos/s", ROOT / "data/photos.json"
FREE = re.compile(r"CC0|CC BY(-SA)? \d|Public domain|FAL", re.I)  # всё, что можно показывать с указанием автора
WIDE = 960


def fetch(url):
    wait = 1.0
    for _ in range(8):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "BoardGamePhotos/1.0 (python-urllib)"}), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404: raise
            wait = max(int(e.headers.get("retry-after") or 0), 3) * 1.3
        except OSError:
            wait = 4
    raise RuntimeError(f"не скачалось: {url}")


def about(names):
    """Адрес, автор и лицензия снимков."""
    found = {}
    for i in range(0, len(names), 40):
        q = urllib.parse.urlencode({"action": "query", "format": "json", "maxlag": 5, "prop": "imageinfo", "iiprop": "url|size|extmetadata", "iiurlwidth": WIDE,
                                    "iiextmetadatafilter": "LicenseShortName|Artist", "titles": "|".join(names[i:i + 40])})
        data = json.loads(fetch("https://commons.wikimedia.org/w/api.php?" + q))["query"]
        real = {n["from"]: n["to"] for n in data.get("normalized", [])}
        pages = {p["title"]: p["imageinfo"][0] for p in data["pages"].values() if p.get("imageinfo")}
        for n in names[i:i + 40]:
            if info := pages.get(real.get(n, n)): found[n] = info
    return found


def plain(info, key):
    text = html.unescape(re.sub("<[^>]+>", " ", info.get("extmetadata", {}).get(key, {}).get("value", "")))
    return re.sub(r"\s+", " ", text).strip()


def add(code, names, infos, book):
    shots = []
    for n in names:
        info = infos.get(n)
        if not info: print(f"  {code}: нет снимка «{n}»"); continue
        lic, by = plain(info, "LicenseShortName"), plain(info, "Artist")[:60] or "автор не указан"
        if not FREE.match(lic): print(f"  {code}: у «{n}» лицензия «{lic}», пропускаю"); continue
        name = f"{code}-{len(shots) + 1}.webp"
        img = ImageOps.exif_transpose(Image.open(io.BytesIO(fetch(info.get("thumburl") or info["url"])))).convert("RGB")
        img.thumbnail((WIDE, WIDE)); img.save(OUT / name, quality=74, method=6)
        if not shots: ImageOps.fit(img, (240, 240)).save(SMALL / f"{code}.webp", quality=74, method=6)
        shots.append({"f": name, "w": img.width, "h": img.height, "by": by, "lic": lic, "page": info["descriptionurl"].split("?")[0]})
    if shots: book[str(code)] = shots


def main():
    if len(sys.argv) < 3: sys.exit(__doc__)
    want = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8")) if sys.argv[1] == "--list" else {sys.argv[1]: sys.argv[2:]}
    SMALL.mkdir(parents=True, exist_ok=True)
    book = json.loads(BOOK.read_text(encoding="utf-8")) if BOOK.exists() else {}
    infos = about([n for names in want.values() for n in names])
    for i, (code, names) in enumerate(want.items(), 1):
        add(code, names, infos, book)
        BOOK.write_text("{\n" + ",\n".join(f'"{k}": {json.dumps(book[k], ensure_ascii=False)}' for k in sorted(book, key=int)) + "\n}\n", encoding="utf-8")
        print(f"{i} из {len(want)}", flush=True)
    print("Готово. Проверьте: python tools/check.py")


if __name__ == "__main__":
    main()
