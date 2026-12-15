"""Turn a week spec + screenshots into render-ready data for the WeeklyRecap video.

    python scripts/prepare.py week.json            # validate, crop, write data
    python scripts/prepare.py week.json --preview  # also save a contact sheet of the crops

week.json (written by Claude from what the user sends):
{
  "id": "2026-12-07",                      # folder name for this week
  "week": "DEC 07 – 11, 2026",             # shown on screen
  "days": [
    {"day": "Monday", "date": "DEC 07", "pips": 1580, "signals": 16, "tp": 14, "sl": 2, "cancel": 0,
     "shot": "/path/to/monday.png",        # optional; omit or null if there is no screenshot
     "crop": {"top": 205}}                 # optional; pixels to cut (top/bottom/left/right)
  ],
  "net": 5640,
  "lead": "...", "words": ["Exclusivity", "Discipline", "Consistency"],
  "quote": "**PRIVATE** is not just about trading — ...", "inside": "...", "outside": "...",
  "cta": "DM THE ADMIN", "ctaSub": "...",
  "brand": {"name": "Global Gold Insights", "mark": "brand/ggi-mark.png", "logo": "brand/ggi-logo-emboss.png"},
  "nhac": "ggi-ambient-01-40s.wav"
}

Refuses to write anything when the numbers do not add up.
"""
import argparse
import json
import shutil
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent / "project"
PUBLIC = PROJECT / "public"


def bubble_columns(im: Image.Image) -> tuple[int, int]:
    """Left/right edge of the light message bubble in a chat screenshot.

    Telegram draws posts on a light bubble over a coloured wallpaper; the
    wallpaper strips at the sides are what make a screenshot look like a
    screenshot. A column belongs to the bubble when most of its middle pixels
    are near-white and grey (low saturation).
    """
    g = im.convert("RGB")
    w, h = g.size
    px = g.load()
    rows = range(int(h * 0.3), int(h * 0.7), 6)
    good = []
    for x in range(0, w, 2):
        light = 0
        n = 0
        for y in rows:
            r, gg, b = px[x, y]
            n += 1
            if min(r, gg, b) > 200 and max(r, gg, b) - min(r, gg, b) < 40:
                light += 1
        good.append(light / n > 0.55)
    xs = [i * 2 for i, ok in enumerate(good) if ok]
    if not xs:
        return 0, w
    # step a few pixels inside: the bubble edge is anti-aliased into the wallpaper
    return min(w, xs[0] + 4), max(0, xs[-1] - 2)


def crop_shot(src: Path, crop: dict | None) -> Image.Image:
    im = Image.open(src).convert("RGB")
    w, h = im.size
    crop = dict(crop or {})
    if "left" not in crop or "right" not in crop:
        l, r = bubble_columns(im)
        crop.setdefault("left", l)
        crop.setdefault("right", w - r)
    box = (crop.get("left", 0), crop.get("top", 0), w - crop.get("right", 0), h - crop.get("bottom", 0))
    return im.crop(box)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("spec")
    ap.add_argument("--preview", action="store_true")
    a = ap.parse_args()
    spec = json.loads(Path(a.spec).read_text(encoding="utf-8"))

    problems = []
    days = spec["days"]
    for d in days:
        if d["signals"] != d["tp"] + d["sl"] + d["cancel"]:
            problems.append(f"{d['day']}: {d['signals']} signals but TP {d['tp']} + SL {d['sl']} + cancel {d['cancel']}")
    total = sum(d["pips"] for d in days)
    if total != spec["net"]:
        problems.append(f"net {spec['net']} but the days add up to {total}")
    if problems:
        print("NUMBERS DO NOT ADD UP — nothing written:")
        for p in problems:
            print("  -", p)
        sys.exit(1)

    wid = spec.get("id") or "week"
    out_dir = PUBLIC / "proof" / wid
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True)
    crops = []
    for d in days:
        shot = d.pop("shot", None)
        crop = d.pop("crop", None)
        if shot:
            im = crop_shot(Path(shot), crop)
            name = d["day"].lower()[:3] + ".png"
            im.save(out_dir / name)
            d["shot"] = f"proof/{wid}/{name}"
            d["ratio"] = round(im.size[1] / im.size[0], 4)
            crops.append((d["day"], im))
        else:
            d["shot"] = None

    data = {k: v for k, v in spec.items() if k != "id"}
    data.setdefault("nhac", "ggi-ambient-01-40s.wav")
    data.setdefault("words", ["Exclusivity", "Discipline", "Consistency"])
    out = PROJECT / "data" / f"{wid}.json"
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")

    t = {k: sum(d[k] for d in days) for k in ("signals", "tp", "sl", "cancel")}
    print(f"OK  {out.relative_to(PROJECT.parent)}")
    print(f"    net +{total} pips · {t['signals']} signals · {t['tp']} TP · {t['sl']} SL · {t['cancel']} cancel")
    for d in days:
        print(f"    {d['day']:<10} +{d['pips']:<5} {d['signals']} sig · {d['tp']} TP · {d['sl']} SL · {d['cancel']} cancel · {'screenshot' if d['shot'] else 'NO screenshot'}")

    if a.preview and crops:
        th = [im.copy() for _, im in crops]
        for im in th:
            im.thumbnail((360, 800))
        sheet = Image.new("RGB", (370 * len(th), 810), (30, 30, 30))
        for i, im in enumerate(th):
            sheet.paste(im, (i * 370 + 5, 5))
        pv = PROJECT / "out" / f"{wid}-crops.png"
        pv.parent.mkdir(exist_ok=True)
        sheet.save(pv)
        print(f"    crop preview: {pv}")


if __name__ == "__main__":
    main()
