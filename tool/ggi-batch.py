"""Batch-render Global Gold Insights pattern breakdowns.

    python tool/ggi-batch.py --count 50 --date 2026-12-01 --workers 3 [--gia 4120]

Rotates 20 constructed patterns x 4 timeframes x 3 music beds so neighbouring
videos never repeat. Re-running skips videos already rendered. Each video gets
a .txt with an English title, description and hashtags.
"""
import argparse
import json
import os
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENGINE = ROOT / "video-engine"

# Interleaved: bull/bear and families alternate so a feed never shows two of a
# kind in a row.
ORDER = [
    "Bull Flag", "Head & Shoulders", "Ascending Triangle", "Double Top", "Cup & Handle",
    "Rising Wedge", "Inverse Head & Shoulders", "Bear Flag", "Falling Wedge", "Descending Triangle",
    "Double Bottom", "Bear Pennant", "Symmetrical Triangle (Bullish)", "Triple Top", "Bullish Rectangle",
    "Inverted Cup & Handle", "Bull Pennant", "Symmetrical Triangle (Bearish)", "Triple Bottom", "Bearish Rectangle",
]
TFS = ["15m", "1H", "30m", "4H"]
MUSIC = ["ggi-ambient-01.wav", "ggi-ambient-02.wav", "ggi-ambient-03.wav"]

TITLES = [
    "{p} on Gold (XAUUSD {tf}) — Breakout Explained",
    "How to Trade the {p} | Gold XAUUSD {tf}",
    "{p}: Entry, Stop & Target on Gold {tf}",
    "Gold {tf} {p} — Spot It Before the Breakout",
    "{p} Explained in 35 Seconds | XAUUSD",
    "The {p} Setup Every Gold Trader Should Know",
    "XAUUSD {tf}: {p} — Break, Retest, Target",
    "{p} Chart Pattern — Gold Trading Lesson",
]


def plain(s: str) -> str:
    return s.replace("**", "")


def note(cfg: dict, title: str, path: Path) -> None:
    ins = cfg["insight"]
    p = ins["pattern"]
    tag = "#" + re.sub(r"[^a-z]", "", p.lower())
    lines = [
        f"FILE: {path.with_suffix('.mp4').name}",
        "",
        "TITLE:",
        title,
        "",
        "DESCRIPTION:",
        f"{p} on a simulated XAU/USD {cfg['timeframe']} chart, step by step:",
        "",
    ]
    for k, n in enumerate(ins["notes"], 1):
        lines.append(f"0{k} {n['tag']} — {plain(n['text'])}")
    lines += [
        "",
        f"Key takeaway: {ins['lesson']}",
        "",
        "Follow Global Gold Insights for daily gold chart breakdowns.",
        "Simulated chart for education. Not financial advice.",
        "",
        "HASHTAGS:",
        f"#gold #xauusd #chartpatterns #technicalanalysis #trading #forex #priceaction {tag} #shorts",
        "",
    ]
    path.write_text("\n".join(lines), encoding="utf-8")


def job(k: int, args, out: Path):
    name = ORDER[k % len(ORDER)]
    tf = TFS[(k + k // len(ORDER)) % len(TFS)]
    seed = int(args.date.replace("-", "")) % 100000 * 100 + k
    vid = f"ggi-{args.date}-{k + 1:02d}"
    mp4 = out / f"{vid}.mp4"
    if mp4.exists() and mp4.stat().st_size > 1_000_000:
        return vid, "skip"
    props = out / "props" / f"{vid}.json"
    env = dict(os.environ, GGI_GIA=str(args.gia))
    subprocess.run([sys.executable, "scripts/make_pattern.py", "--pattern", name, "--seed", str(seed),
                    "--timeframe", tf, "--out", str(props)], cwd=ENGINE, check=True, env=env,
                   capture_output=True)
    cfg = json.loads(props.read_text())
    cfg["nhac"] = MUSIC[k % len(MUSIC)]
    props.write_text(json.dumps(cfg))
    # offset per lap of ORDER: 8 templates and 20 patterns line up every 40 videos
    title = TITLES[(k + k // len(ORDER)) % len(TITLES)].format(p=cfg["insight"]["pattern"], tf=tf)
    tmp = out / f".{vid}.part.mp4"
    r = subprocess.run(["npx", "remotion", "render", "src/index.ts", "GoldInsight", str(tmp),
                        f"--props={props}", "--log=error", "--concurrency=2"],
                       cwd=ENGINE, capture_output=True, text=True)
    if r.returncode != 0 or not tmp.exists():
        return vid, "FAIL " + (r.stderr or r.stdout)[-300:]
    tmp.rename(mp4)
    note(cfg, title, mp4.with_suffix(".txt"))
    return vid, f"ok  {name} · {tf}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--count", type=int, default=50)
    ap.add_argument("--date", required=True)
    ap.add_argument("--workers", type=int, default=3)
    ap.add_argument("--gia", type=float, default=4120)
    ap.add_argument("--out", default=None)
    args = ap.parse_args()
    out = Path(args.out) if args.out else ENGINE / "out" / "ggi" / args.date
    (out / "props").mkdir(parents=True, exist_ok=True)
    done = 0
    with ThreadPoolExecutor(args.workers) as ex:
        for vid, status in ex.map(lambda k: job(k, args, out), range(args.count)):
            done += 1
            print(f"[{done:2d}/{args.count}] {vid}  {status}", flush=True)
    print(f"Videos: {out}")


if __name__ == "__main__":
    main()
