"""Проверка таблиц перед публикацией: python tools/check.py. Пишет, в какой строке и что не так."""
import csv
import io
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GENRES = {"Стратегия", "Евро", "Приключение", "Карточная", "Колодострой", "Война", "Экономика", "Детектив", "Блеф и роли", "Вечеринка", "Слова", "Логика", "Ловкость", "Семейная"}
SCORES = ("Смех", "Атмосфера", "Раздумья", "Дуэль", "Хаос", "Вместе", "Удача", "Вредность")
LEVELS = {"лёгкая", "легкая", "средняя", "сложная"}
DAYS = {"понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"}
problems = []


def table(path):
    text = path.read_text(encoding="utf-8-sig")
    head = text.split("\n", 1)[0]
    return list(csv.DictReader(io.StringIO(text), delimiter=";" if head.count(";") >= head.count(",") else ","))


def norm(s):
    return re.sub(r"[^a-zа-я0-9]+", " ", s.lower().replace("ё", "е")).strip()


def bad(path, line, what):
    problems.append(f"{path.relative_to(ROOT)}, строка {line}: {what}")


games_file = ROOT / "data/games.csv"
games, ids, titles = table(games_file), set(), set()
for n, g in enumerate(games, 2):
    try:
        code, lo, hi, a, b, _ = (int(g[k]) for k in ("Код", "От", "До", "Мин", "Макс", "Правила"))
    except (TypeError, ValueError):
        bad(games_file, n, f"«{g['Игра']}»: в числовой колонке не число"); continue
    if code in ids: bad(games_file, n, f"код {code} уже занят")
    if norm(g["Игра"]) in titles: bad(games_file, n, f"«{g['Игра']}» уже есть")
    ids.add(code); titles.add(norm(g["Игра"]))
    if lo > hi: bad(games_file, n, f"«{g['Игра']}»: игроков от {lo} до {hi}")
    if a > b: bad(games_file, n, f"«{g['Игра']}»: время от {a} до {b}")
    if g["Лучше"] and not all(lo <= int(x) <= hi for x in re.findall(r"\d+", g["Лучше"])): bad(games_file, n, f"«{g['Игра']}»: лучший состав {g['Лучше']} вне {lo}–{hi}")
    if g["Сложность"].lower() not in LEVELS: bad(games_file, n, f"«{g['Игра']}»: сложность «{g['Сложность']}»")
    if not g["Жанры"]: bad(games_file, n, f"«{g['Игра']}»: не указан жанр")
    elif extra := {x.strip() for x in g["Жанры"].split(",")} - GENRES: bad(games_file, n, f"«{g['Игра']}»: не знаю жанр {extra}")
    if g["Миниатюры"].lower() not in ("да", "нет"): bad(games_file, n, f"«{g['Игра']}»: в колонке «Миниатюры» нужно да или нет")
    for k in SCORES:
        if g[k].lower() not in ("мало", "средне", "много"): bad(games_file, n, f"«{g['Игра']}»: в колонке «{k}» нужно мало, средне или много, а стоит «{g[k]}»")
    if hi == 2 and "много" not in (g["Дуэль"].lower(), g["Вместе"].lower()): bad(games_file, n, f"«{g['Игра']}»: игра только на двоих, а ни «Дуэль», ни «Вместе» не «много»")
    for k in ("Коротко", "Описание", "Подойдёт", "Не подойдёт"):
        if not g[k]: bad(games_file, n, f"«{g['Игра']}»: пустая колонка «{k}»")

for club_file in sorted((ROOT / "data/clubs").glob("*/club.json")):
    club, spots = json.loads(club_file.read_text(encoding="utf-8")), {}
    if not club["shelves"].startswith("http"):
        path = club_file.parent / club["shelves"]
        for n, r in enumerate(table(path), 2):
            if norm(r["Игра"]) not in titles: bad(path, n, f"игры «{r['Игра']}» нет в базе")
            if not r["Ячейка"].isdigit(): bad(path, n, f"«{r['Игра']}»: ячейка «{r['Ячейка']}»")
            if (spot := (r["Полка"].upper(), r["Ячейка"])) in spots: bad(path, n, f"на месте {'·'.join(spot)} уже лежит «{spots[spot]}»")
            spots[spot] = r["Игра"]
    if not club["events"].startswith("http"):
        path = club_file.parent / club["events"]
        for n, r in enumerate(table(path), 2):
            if r["Когда"].lower() not in DAYS and not re.fullmatch(r"\d{4}-\d\d-\d\d", r["Когда"]): bad(path, n, f"дата «{r['Когда']}»: нужен день недели или 2027-01-15")
            if not re.fullmatch(r"\d{1,2}:\d\d", r["Время"]): bad(path, n, f"время «{r['Время']}»: нужно 19:00")

photos = json.loads((ROOT / "data/photos.json").read_text(encoding="utf-8")) if (ROOT / "data/photos.json").exists() else {}
for code, shots in photos.items():
    if int(code) not in ids: problems.append(f"data/photos.json: игры с кодом {code} нет")
    for s in shots:
        if not (ROOT / "photos" / s["f"]).exists(): problems.append(f"data/photos.json: нет файла photos/{s['f']}")
        if not (s["by"] and s["lic"] and s["page"].startswith("https://")): problems.append(f"data/photos.json: у {s['f']} не указан автор или лицензия")
    if not (ROOT / f"photos/s/{code}.webp").exists(): problems.append(f"data/photos.json: нет превью photos/s/{code}.webp")

print("\n".join(problems) or f"Всё в порядке: {len(games)} игр, {sum(map(len, photos.values()))} фото."); sys.exit(bool(problems))
