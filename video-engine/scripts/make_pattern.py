"""Construct a textbook chart pattern on a simulated gold series.

For the Global Gold Insights breakdowns. The pattern is built on purpose rather
than searched for: every touch, line and level is placed, then candles are
grown around a path with noise and clamped so no bar breaks the structure early.
The follow-through is the textbook one — break, retest, measured move — so the
video teaches the clean version of the pattern. The video labels the chart as
simulated.

    python scripts/make_pattern.py --pattern "Bull Flag" --seed 7 --timeframe 15m --out x.json
    python scripts/make_pattern.py --list
"""
import argparse
import json
import math
import os
import random

SETUP = 42
FUTURE = 22
STEP_MIN = {"5m": 5, "15m": 15, "30m": 30, "1H": 60, "H1": 60, "4H": 240, "H4": 240}
# One pattern height in fractions of price, by timeframe.
AMP = {"5m": 0.0032, "15m": 0.0050, "30m": 0.0068, "1H": 0.0090, "H1": 0.0090, "4H": 0.0150, "H4": 0.0150}


def lin(a, b):
    (i0, p0), (i1, p1) = a, b
    return lambda i: p0 + (p1 - p0) * (i - i0) / (i1 - i0)


def const(v):
    return lambda i: v


# ---------------------------------------------------------------------------
# Bullish templates, in units of pattern height H, with the trigger level at 0
# at the breakout bar (index 42). Bearish patterns are mirrors of these.
# ---------------------------------------------------------------------------

def double_bottom(r):
    lo = -1.0
    return dict(
        family="reversal", target=1.0,
        way=[(0, 0.9), (4, 0.6), (9, -0.45), (14, lo), (18, -0.35), (22, 0.0), (26, -0.5), (31, lo), (36, -0.45), (41, -0.1)],
        touch=[(14, "lo", lo), (31, "lo", lo), (22, "hi", 0.0)],
        upper=[(10, 41, const(0.0))], lower=[(10, 41, const(lo))],
        points=[(14, lo, "BOTTOM 1", "below"), (31, lo, "BOTTOM 2", "below")],
        lines=[], trigger=((10, 0.0), (45, 0.0), "NECKLINE"),
    )


def triple_bottom(r):
    lo = -1.0
    return dict(
        family="reversal", target=1.0,
        way=[(0, 0.8), (5, -0.4), (10, lo), (15, 0.0), (21, lo), (27, 0.0), (33, lo), (38, -0.4), (41, -0.1)],
        touch=[(10, "lo", lo), (21, "lo", lo), (33, "lo", lo), (15, "hi", -0.02), (27, "hi", 0.0)],
        upper=[(7, 41, const(0.0))], lower=[(7, 41, const(lo))],
        points=[(10, lo, "LOW 1", "below"), (21, lo, "LOW 2", "below"), (33, lo, "LOW 3", "below")],
        lines=[((8, lo), (36, lo), "SUPPORT")], trigger=((8, 0.0), (45, 0.0), "NECKLINE"),
    )


def inverse_hs(r):
    s, h = -0.64, -1.0
    return dict(
        family="reversal", target=1.0,
        way=[(0, 0.6), (5, -0.2), (9, s), (13, -0.06), (17, -0.6), (21, h), (25, -0.45), (28, 0.0), (31, -0.35), (34, s + 0.02), (38, -0.3), (41, -0.1)],
        touch=[(9, "lo", s), (21, "lo", h), (34, "lo", s + 0.02), (28, "hi", 0.0), (13, "hi", -0.03)],
        upper=[(7, 41, const(0.0))],
        lower=[(6, 14, const(s)), (15, 27, const(h)), (29, 41, const(s + 0.02))],
        points=[(9, s, "LEFT SHOULDER", "below"), (21, h, "HEAD", "below"), (34, s + 0.02, "RIGHT SHOULDER", "below")],
        lines=[], trigger=((6, 0.0), (45, 0.0), "NECKLINE"),
    )


def ascending_triangle(r):
    sup = lin((6, -1.0), (42, -0.15))
    return dict(
        family="triangle", target=0.95,
        way=[(0, -1.7), (6, -1.0), (11, 0.0), (16, sup(16)), (21, 0.0), (26, sup(26)), (31, 0.0), (36, sup(36)), (41, -0.06)],
        touch=[(6, "lo", sup(6)), (16, "lo", sup(16)), (26, "lo", sup(26)), (36, "lo", sup(36)), (11, "hi", 0.0), (21, "hi", 0.0), (31, "hi", 0.0)],
        upper=[(6, 41, const(0.0))], lower=[(6, 41, sup)],
        points=[(16, sup(16), "HIGHER LOW", "below"), (26, sup(26), "HIGHER LOW", "below"), (36, sup(36), "HIGHER LOW", "below")],
        lines=[((6, sup(6)), (41, sup(41)), "RISING SUPPORT")], trigger=((8, 0.0), (45, 0.0), "RESISTANCE"),
    )


def symmetrical_triangle(r):
    up = lin((8, 0.8), (42, 0.0))
    lo = lin((10, -0.95), (42, -0.18))
    return dict(
        family="triangle", target=1.0,
        way=[(0, -1.5), (8, 0.8), (13, lo(13)), (18, up(18)), (23, lo(23)), (28, up(28)), (33, lo(33)), (38, up(38)), (41, up(41) - 0.1)],
        touch=[(8, "hi", up(8)), (18, "hi", up(18)), (28, "hi", up(28)), (38, "hi", up(38)), (13, "lo", lo(13)), (23, "lo", lo(23)), (33, "lo", lo(33))],
        upper=[(8, 41, up)], lower=[(10, 41, lo)],
        points=[(18, up(18), "LOWER HIGH", "above"), (23, lo(23), "HIGHER LOW", "below"), (28, up(28), "LOWER HIGH", "above"), (33, lo(33), "HIGHER LOW", "below")],
        lines=[((10, lo(10)), (41, lo(41)), "")], trigger=((8, up(8)), (44, up(44)), "TRIANGLE LINE"),
    )


def bull_flag(r):
    up = lin((15, 0.6), (42, 0.0))
    lo = lambda i: up(i) - 0.72
    return dict(
        family="flag", target=1.7,
        way=[(0, -2.6), (4, -2.5), (9, -1.2), (15, 0.6), (19, lo(19)), (24, up(24)), (29, lo(29)), (34, up(34)), (38, lo(38)), (41, up(41) - 0.12)],
        touch=[(4, "lo", -2.5), (15, "hi", 0.6), (19, "lo", lo(19)), (24, "hi", up(24)), (29, "lo", lo(29)), (34, "hi", up(34)), (38, "lo", lo(38))],
        upper=[(15, 41, up)], lower=[(16, 41, lo)],
        points=[(4, -2.5, "POLE BASE", "below"), (15, 0.6, "POLE TOP", "above")],
        lines=[((16, lo(16)), (41, lo(41)), "")], trigger=((15, 0.6), (44, up(44)), "FLAG LINE"),
    )


def bull_pennant(r):
    up = lin((14, 0.55), (42, 0.0))
    lo = lin((16, -0.55), (42, -0.12))
    return dict(
        family="flag", target=1.6,
        way=[(0, -2.4), (4, -2.3), (9, -1.0), (14, 0.55), (18, lo(18)), (23, up(23)), (28, lo(28)), (33, up(33)), (37, lo(37)), (41, up(41) - 0.08)],
        touch=[(4, "lo", -2.3), (14, "hi", 0.55), (18, "lo", lo(18)), (23, "hi", up(23)), (28, "lo", lo(28)), (33, "hi", up(33)), (37, "lo", lo(37))],
        upper=[(14, 41, up)], lower=[(16, 41, lo)],
        points=[(4, -2.3, "POLE BASE", "below"), (14, 0.55, "POLE TOP", "above")],
        lines=[((16, lo(16)), (41, lo(41)), "")], trigger=((14, 0.55), (44, up(44)), "PENNANT LINE"),
    )


def falling_wedge(r):
    up = lin((4, 1.45), (42, 0.0))
    lo = lin((9, 0.25), (42, -0.5))
    return dict(
        family="wedge", target=1.1,
        way=[(0, 1.9), (4, 1.45), (9, lo(9)), (14, up(14)), (20, lo(20)), (26, up(26)), (32, lo(32)), (37, up(37)), (40, lo(40) + 0.05), (41, -0.12)],
        touch=[(4, "hi", up(4)), (14, "hi", up(14)), (26, "hi", up(26)), (37, "hi", up(37)), (9, "lo", lo(9)), (20, "lo", lo(20)), (32, "lo", lo(32))],
        upper=[(4, 41, up)], lower=[(9, 41, lo)],
        points=[(9, lo(9), "LOW", "below"), (20, lo(20), "LOWER LOW", "below"), (32, lo(32), "LOWER LOW", "below")],
        lines=[((9, lo(9)), (41, lo(41)), "")], trigger=((4, up(4)), (44, up(44)), "WEDGE LINE"),
    )


def cup_handle(r):
    return dict(
        family="cup", target=1.0,
        way=[(0, -0.7), (5, 0.0), (8, -0.4), (12, -0.8), (15, -0.97), (18, -1.0), (21, -0.97), (24, -0.8), (28, -0.4), (31, 0.0), (35, -0.3), (38, -0.15), (41, -0.07)],
        touch=[(5, "hi", 0.0), (18, "lo", -1.0), (31, "hi", 0.0), (35, "lo", -0.3)],
        upper=[(5, 41, const(0.0))], lower=[(6, 30, const(-1.0)), (32, 41, const(-0.3))],
        points=[(5, 0.0, "LEFT RIM", "above"), (18, -1.0, "CUP LOW", "below"), (31, 0.0, "RIGHT RIM", "above"), (35, -0.3, "HANDLE", "below")],
        lines=[], trigger=((3, 0.0), (45, 0.0), "RIM"),
    )


def rectangle(r):
    lo = -0.8
    return dict(
        family="range", target=0.85,
        way=[(0, -1.9), (5, -0.9), (7, lo), (12, 0.0), (17, lo), (22, 0.0), (27, lo), (32, 0.0), (37, lo), (41, -0.1)],
        touch=[(7, "lo", lo), (17, "lo", lo), (27, "lo", lo), (37, "lo", lo), (12, "hi", 0.0), (22, "hi", 0.0), (32, "hi", 0.0)],
        upper=[(7, 41, const(0.0))], lower=[(7, 41, const(lo))],
        points=[(17, lo, "TEST 1", "below"), (27, lo, "TEST 2", "below"), (37, lo, "TEST 3", "below")],
        lines=[((7, lo), (41, lo), "RANGE LOW")], trigger=((7, 0.0), (45, 0.0), "RANGE HIGH"),
    )


TEMPLATES = {
    "Double Bottom": (double_bottom, False),
    "Double Top": (double_bottom, True),
    "Triple Bottom": (triple_bottom, False),
    "Triple Top": (triple_bottom, True),
    "Inverse Head & Shoulders": (inverse_hs, False),
    "Head & Shoulders": (inverse_hs, True),
    "Ascending Triangle": (ascending_triangle, False),
    "Descending Triangle": (ascending_triangle, True),
    "Symmetrical Triangle (Bullish)": (symmetrical_triangle, False),
    "Symmetrical Triangle (Bearish)": (symmetrical_triangle, True),
    "Bull Flag": (bull_flag, False),
    "Bear Flag": (bull_flag, True),
    "Bull Pennant": (bull_pennant, False),
    "Bear Pennant": (bull_pennant, True),
    "Falling Wedge": (falling_wedge, False),
    "Rising Wedge": (falling_wedge, True),
    "Cup & Handle": (cup_handle, False),
    "Inverted Cup & Handle": (cup_handle, True),
    "Bullish Rectangle": (rectangle, False),
    "Bearish Rectangle": (rectangle, True),
}

MIRROR_LABEL = {
    "BOTTOM 1": "TOP 1", "BOTTOM 2": "TOP 2", "LOW 1": "HIGH 1", "LOW 2": "HIGH 2", "LOW 3": "HIGH 3",
    "HIGHER LOW": "LOWER HIGH", "LOWER HIGH": "HIGHER LOW", "LOW": "HIGH", "LOWER LOW": "HIGHER HIGH",
    "POLE TOP": "POLE LOW", "CUP LOW": "CUP HIGH",
    "RESISTANCE": "SUPPORT", "RISING SUPPORT": "FALLING RESISTANCE", "SUPPORT": "RESISTANCE",
    "RANGE HIGH": "RANGE LOW", "RANGE LOW": "RANGE HIGH",
}


# ---------------------------------------------------------------------------
# Copy. Short, true to the construction, no win rates, no promises.
# ---------------------------------------------------------------------------

LESSONS = {
    "reversal": [
        "Trade the neckline close, not the first touch",
        "The failed retest is the tell — the other side is out of fuel",
        "Measured targets keep exits objective, not emotional",
        "Reversals are confirmed at the line, not guessed at the low",
    ],
    "triangle": [
        "Each touch tightens the coil. The break releases it",
        "Wait for the candle to close outside the triangle",
        "The widest part of the triangle sets the target",
    ],
    "flag": [
        "The pullback is a pause, not a reversal",
        "Measure the pole before you enter — it sets the target",
        "Shallow, orderly pullbacks signal strong hands",
    ],
    "wedge": [
        "Weaker pushes warn you before price turns",
        "Wedge breaks often travel back to where the wedge began",
        "Converging lines mean momentum is running out",
    ],
    "cup": [
        "Rounded bases build slowly and break fast",
        "The handle is the last shakeout before the move",
        "Patience at the rim beats chasing the breakout",
    ],
    "range": [
        "A range is a decision being made — trade the break, not the middle",
        "The range height sets the target",
        "Every test of the edge weakens the other side",
    ],
}

HOOKS = [
    "Spot this before the breakout",
    "The cleanest setup on the chart",
    "This pattern pays the patient",
    "Don't miss the retest",
    "Read it before price does",
    "One line decides this trade",
    "Pressure is building — which way?",
    "Watch what happens at the line",
    "Textbook setup. Textbook move",
    "Gold is coiling. Are you ready?",
]


def p(x):
    return f"{x:,.1f}"


def structure_text(name, long_, pts, trig, other):
    if name in ("Double Bottom", "Double Top"):
        lvl = pts[0]["price"]
        return (f"Two lows hold at **{p(lvl)}** — sellers failed twice" if long_
                else f"Two highs reject **{p(lvl)}** — buyers failed twice")
    if name in ("Triple Bottom", "Triple Top"):
        return (f"Three tests of **{p(pts[0]['price'])}**, three rejections — sellers are spent" if long_
                else f"Three tests of **{p(pts[0]['price'])}**, three rejections — buyers are spent")
    if "Head" in name:
        return ("Right shoulder holds a **higher low** — sellers are fading" if long_
                else "Right shoulder prints a **lower high** — buyers are fading")
    if name in ("Ascending Triangle", "Descending Triangle"):
        return (f"Flat ceiling at **{p(trig)}**, lows keep rising — pressure builds" if long_
                else f"Flat floor at **{p(trig)}**, highs keep falling — pressure builds")
    if name.startswith("Symmetrical"):
        return "Higher lows meet lower highs — **the coil tightens**"
    if "Flag" in name:
        return ("A sharp pole, then an **orderly pullback** — buyers are resting" if long_
                else "A sharp drop, then a **weak bounce** — sellers are resting")
    if "Pennant" in name:
        return "A strong pole, then a **tight pennant** — momentum pauses"
    if "Wedge" in name:
        return ("Lower lows, but **each push is weaker** — sellers are tiring" if long_
                else "Higher highs, but **each push is weaker** — buyers are tiring")
    if "Cup" in name:
        return ("A rounded base, then a **shallow handle** — supply dries up" if long_
                else "A rounded top, then a **shallow handle** — demand dries up")
    return f"Price coils between **{p(trig)}** and **{p(other)}** — trend paused, not over"


def build(name, seed, tf, base):
    rng = random.Random(seed)
    tmpl, bear = TEMPLATES[name]
    spec = tmpl(rng)
    long_ = not bear
    H = base * AMP.get(tf, 0.005) * rng.uniform(0.85, 1.2)
    level = base * rng.uniform(0.985, 1.015)
    sgn = -1 if bear else 1
    price = lambda x: level + sgn * x * H

    tr_a, tr_b, tr_label = spec["trigger"]
    trig = lin(tr_a, tr_b) if tr_a[1] != tr_b[1] else const(tr_a[1])
    entry_x = trig(42)
    tgt_x = entry_x + spec["target"]
    # Stop just beyond the retest zone: tight enough that the measured move pays
    # at least 1.8 times the risk, never inside the retest.
    stop_x = entry_x - min(0.45, spec["target"] / 2.0) * rng.uniform(0.85, 1.0)

    # future: break, retest, measured move, settle
    way = list(spec["way"]) + [
        (42, entry_x + 0.28), (43, entry_x + 0.42), (45, trig(45) + 0.06 if tr_a[1] != tr_b[1] else entry_x + 0.05),
        (47, entry_x + 0.45), (50, entry_x + 0.75 * spec["target"]), (53, tgt_x + 0.08),
        (56, tgt_x - 0.08), (60, tgt_x + 0.02), (63, tgt_x - 0.05),
    ]
    way.sort()

    def path(i):
        for (i0, p0), (i1, p1) in zip(way, way[1:]):
            if i0 <= i <= i1:
                t = (i - i0) / (i1 - i0) if i1 > i0 else 0
                t = (1 - math.cos(math.pi * t)) / 2
                return p0 + (p1 - p0) * t
        return way[-1][1]

    def bound(lst, i):
        vals = [f(i) for (a, b, f) in lst if a <= i <= b]
        return vals

    n = SETUP + FUTURE
    xs = []
    e = 0.0
    for i in range(n):
        e = 0.45 * e + rng.gauss(0, 0.09)
        xs.append(path(i) + e)

    candles = []
    prev = xs[0] - 0.05
    touch = {i: (k, v) for (i, k, v) in spec["touch"]}
    for i in range(n):
        ups = bound(spec["upper"], i) if i < SETUP else []
        los = bound(spec["lower"], i) if i < SETUP else []
        if i >= SETUP:
            los = [entry_x - 0.12]  # the retest holds well above the stop
        hi_cap = min(ups) if ups else math.inf
        lo_cap = max(los) if los else -math.inf
        o = min(max(prev, lo_cap), hi_cap)
        c = min(max(xs[i], lo_cap), hi_cap)
        if i == SETUP - 1:
            c = min(c, trig(i) - 0.06)
        if i == SETUP:
            c = max(c, entry_x + 0.2)
        h = max(o, c) + abs(rng.gauss(0, 0.07))
        lo = min(o, c) - abs(rng.gauss(0, 0.07))
        if i < SETUP:
            h = min(h, hi_cap)
            lo = max(lo, lo_cap)
        if i in touch:
            k, v = touch[i]
            if k == "hi":
                h = v
                o, c = min(o, v), min(c, v)
            else:
                lo = v
                o, c = max(o, v), max(c, v)
        h = max(h, o, c)
        lo = min(lo, o, c)
        candles.append([o, h, lo, c])
        prev = c

    # outcome: first bar after the break whose extreme reaches the target
    out_idx = next((i for i in range(SETUP, n) if candles[i][1] >= tgt_x), n - 1)
    out_idx = max(out_idx, SETUP + 8)

    def to_price(x):
        return round(price(x), 2)

    step = STEP_MIN.get(tf, 15) * 60
    t0 = 1_780_000_000 - (seed % 1000) * 86400
    cs = []
    for i, (o, h, lo, c) in enumerate(candles):
        po, ph, pl, pc = to_price(o), to_price(h), to_price(lo), to_price(c)
        if bear:
            ph, pl = pl, ph  # mirrored: a high in x is a low in price
        cs.append({"time": t0 + i * step, "open": po, "high": max(ph, pl, po, pc), "low": min(ph, pl, po, pc), "close": pc})

    def mlabel(s):
        return MIRROR_LABEL.get(s, s) if bear else s

    def mpos(s):
        return {"above": "below", "below": "above"}[s] if bear else s

    points = [{"index": i, "price": to_price(x), "label": mlabel(lbl), "pos": mpos(pos)} for (i, x, lbl, pos) in spec["points"]]
    lines = [{"a": [a[0], to_price(a[1])], "b": [b[0], to_price(b[1])], "label": mlabel(l)} for (a, b, l) in spec["lines"]]
    trigger = {"a": [tr_a[0], to_price(tr_a[1])], "b": [tr_b[0], to_price(tr_b[1])], "label": mlabel(tr_label)}

    entry, stop, target = to_price(entry_x), to_price(stop_x), to_price(tgt_x)
    rr = abs(target - entry) / abs(entry - stop)
    other = to_price(spec["lower"][0][2](30)) if spec["lower"] else entry

    tl = trigger["label"].lower()
    sloped = tr_a[1] != tr_b[1]
    if sloped:
        trig_text = (f"A close **above the {tl}** — near **{p(entry)}** — confirms it" if long_
                     else f"A close **below the {tl}** — near **{p(entry)}** — confirms it")
    else:
        trig_text = (f"A close **above {p(entry)}** — the {tl} — confirms it" if long_
                     else f"A close **below {p(entry)}** — the {tl} — confirms it")
    invalid = (f"Back **below {p(stop)}** and the breakout has failed" if long_
               else f"Back **above {p(stop)}** and the breakout has failed")
    fam = spec["family"]
    display = name.split(" (")[0]  # the bias line under the title carries the direction
    insight = {
        "pattern": display,
        "bias": ("Bullish " if long_ else "Bearish ") + ("reversal" if fam in ("reversal", "wedge") else "continuation" if fam in ("flag",) else "breakout"),
        "hook": HOOKS[seed % len(HOOKS)],
        "notes": [
            {"tag": "Structure", "text": structure_text(name, long_, points, entry, other), "focus": "points"},
            {"tag": "Trigger", "text": trig_text, "focus": "neckline"},
            {"tag": "Invalidation", "text": invalid, "focus": "stop"},
            {"tag": "The plan", "text": f"Break, retest, then the measured move to **{p(target)}**", "focus": "plan"},
        ],
        "rr": round(rr, 2),
        "verdict": {"head": f"Target reached  +{rr:.1f}R", "tone": "win",
                    "text": "Clean break, a retest that held, then straight to target"},
        "lesson": LESSONS[fam][(seed // 3) % len(LESSONS[fam])],
    }

    return {
        "kind": "goldInsight",
        "pair": "XAU/USD",
        "timeframe": tf,
        "note": "simulated",
        "candles": cs,
        "setupCount": SETUP,
        "pattern": {"name": display, "bias": "bullish" if long_ else "bearish", "neckline": entry,
                    "points": points, "lines": lines, "trigger": trigger},
        "patternTrade": {"entry": entry, "stop": stop, "target": target, "entryIndex": SETUP},
        "patternSide": "LONG" if long_ else "SHORT",
        "patternOutcome": {"result": "TP", "index": out_idx},
        "insight": insight,
        # fields the shared ForexChartProps type expects; unused by this format
        "levels": [], "riskReward": None, "structure": [], "fvgs": [], "orderBlock": None,
        "fibonacci": None, "outcome": {"result": "TP", "index": out_idx}, "side": "LONG" if long_ else "SHORT",
        "answer": "BUY" if long_ else "SELL",
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pattern")
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--timeframe", default="15m")
    ap.add_argument("--out")
    ap.add_argument("--list", action="store_true")
    args = ap.parse_args()
    if args.list:
        print("\n".join(TEMPLATES))
        return
    base = float(os.environ.get("GGI_GIA", "4120"))
    cfg = build(args.pattern, args.seed, args.timeframe, base)
    with open(args.out, "w") as f:
        json.dump(cfg, f)
    t = cfg["patternTrade"]
    print(f"{args.pattern}: entry {t['entry']} stop {t['stop']} target {t['target']} "
          f"R {cfg['insight']['rr']} · outcome bar {cfg['patternOutcome']['index']}")


if __name__ == "__main__":
    main()
