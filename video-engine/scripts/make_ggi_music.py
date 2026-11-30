"""Synthesize the Global Gold Insights music bed — owned outright, no licence.

Calm-cinematic: warm detuned pads on a minor progression, a soft low pulse that
enters after the hook, sparse bell arpeggios, a long feedback-delay tail.
Deterministic per --seed so a batch can rotate a few variations.

    python scripts/make_ggi_music.py --seed 1 --out public/audio/nhac/ggi-ambient-01.wav
"""
import argparse
import wave

import numpy as np

SR = 48000


def note(n: str) -> float:
    names = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}
    name, octave = n[:-1], int(n[-1])
    return 440.0 * 2 ** ((names[name] + 12 * (octave + 1) - 69) / 12)


PROGRESSIONS = [
    [["A2", "E3", "A3", "C4", "E4", "B4"], ["F2", "C3", "A3", "C4", "E4", "G4"],
     ["C3", "G3", "C4", "E4", "G4", "D5"], ["G2", "D3", "B3", "D4", "G4", "A4"]],
    [["D2", "A2", "F3", "A3", "C4", "E4"], ["A#1", "F2", "D3", "F3", "A3", "C4"],
     ["F2", "C3", "A3", "C4", "E4", "G4"], ["C2", "G2", "E3", "G3", "C4", "D4"]],
    [["E2", "B2", "G3", "B3", "D4", "F#4"], ["C2", "G2", "E3", "G3", "B3", "D4"],
     ["G2", "D3", "B3", "D4", "F#4", "A4"], ["D2", "A2", "F#3", "A3", "C#4", "E4"]],
]


def lowpass(x: np.ndarray, cutoff: float) -> np.ndarray:
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):  # small enough at 48 kHz × 40 s per voice group
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def pad_voice(f: float, dur: float, rng) -> np.ndarray:
    t = np.arange(int(dur * SR)) / SR
    sig = np.zeros_like(t)
    for det in (-0.07, 0.0, 0.06):
        ff = f * 2 ** (det / 12)
        ph = rng.uniform(0, 2 * np.pi)
        for h in range(1, 9):
            sig += np.sin(2 * np.pi * ff * h * t + ph * h) / h ** 1.35
    env = np.minimum(1, t / 1.6) * np.minimum(1, (dur - t) / 1.8).clip(0, 1)
    return sig * env


def bell(f: float, dur: float) -> np.ndarray:
    t = np.arange(int(dur * SR)) / SR
    env = np.exp(-t * 3.2)
    return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.01 * t) + 0.3 * np.sin(2 * np.pi * f * 3.02 * t) + 0.18 * np.sin(2 * np.pi * f * 4.03 * t) * np.exp(-t * 4)) * env


def kick(dur: float = 0.6) -> np.ndarray:
    t = np.arange(int(dur * SR)) / SR
    f = 46 + 50 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--seconds", type=float, default=36.0)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()
    rng = np.random.default_rng(args.seed)
    prog = PROGRESSIONS[(args.seed - 1) % len(PROGRESSIONS)]
    bpm = 80
    beat = 60 / bpm
    bar = 4 * beat
    chord_len = 2 * bar  # 6 s
    n = int(args.seconds * SR)
    L = np.zeros(n)
    R = np.zeros(n)

    # pads
    k = 0
    start = 0.0
    while start < args.seconds:
        chord = prog[k % len(prog)]
        seg = chord_len + 1.8
        for j, nm in enumerate(chord):
            v = pad_voice(note(nm), seg, rng) * (0.42 if j < 2 else 0.6)
            v = lowpass(v, 900 if j < 2 else 4200)
            i0 = int(start * SR)
            i1 = min(n, i0 + len(v))
            pan = 0.5 + 0.35 * np.sin(j * 1.7)
            L[i0:i1] += v[: i1 - i0] * (1 - pan)
            R[i0:i1] += v[: i1 - i0] * pan
        start += chord_len
        k += 1

    # low pulse from bar 2 (after the hook), beats 1 and 3
    kk = kick()
    tpos = bar
    while tpos < args.seconds - 2.5:
        for b in (0, 2):
            i0 = int((tpos + b * beat) * SR)
            i1 = min(n, i0 + len(kk))
            L[i0:i1] += kk[: i1 - i0] * 0.8
            R[i0:i1] += kk[: i1 - i0] * 0.8
        tpos += bar

    # sparse bell arpeggio on eighths, from bar 3
    tpos = 2 * bar
    step = beat / 2
    i = 0
    while tpos < args.seconds - 3:
        chord = prog[int(tpos // chord_len) % len(prog)]
        if rng.random() < 0.55:
            nm = chord[2 + (i * 3 + int(rng.integers(0, 2))) % 4]
            f = note(nm) * 2
            b = bell(f, 2.5) * 0.75
            i0 = int(tpos * SR)
            i1 = min(n, i0 + len(b))
            pan = rng.uniform(0.25, 0.75)
            L[i0:i1] += b[: i1 - i0] * (1 - pan)
            R[i0:i1] += b[: i1 - i0] * pan
        tpos += step
        i += 1

    # brushed hats on eighths from bar 3: phones reproduce almost nothing under
    # 300 Hz, so a bed without highs reads as silence on the device it is for
    hat_len = int(0.09 * SR)
    th = np.arange(hat_len) / SR
    tpos = 2 * bar
    while tpos < args.seconds - 2.5:
        noise = rng.standard_normal(hat_len)
        hp = noise - lowpass(noise, 7000)
        h = hp * np.exp(-th * 45) * (0.55 if int(round(tpos / step)) % 2 else 0.32)
        i0 = int(tpos * SR)
        i1 = min(n, i0 + hat_len)
        L[i0:i1] += h[: i1 - i0] * 0.8
        R[i0:i1] += h[: i1 - i0]
        tpos += step

    # feedback delay tail (dotted eighth), cross-fed for width
    d = int(0.75 * beat * SR)
    for _ in range(5):
        L[d:] += 0.33 * R[:-d]
        R[d:] += 0.33 * L[:-d]

    t = np.arange(n) / SR
    fade = np.minimum(1, t / 1.0) * np.minimum(1, (args.seconds - t) / 2.5).clip(0, 1)
    st = np.stack([L * fade, R * fade], axis=1)
    st -= st.mean(axis=0)
    rms = np.sqrt((st ** 2).mean())
    st *= 10 ** (-18 / 20) / max(rms, 1e-9)
    peak = np.abs(st).max()
    if peak > 0.89:
        st *= 0.89 / peak
    pcm = (st * 32767).astype("<i2")
    with wave.open(args.out, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"{args.out}: {args.seconds}s, rms -18 dBFS, peak {20*np.log10(np.abs(st).max()):.1f} dBFS")


if __name__ == "__main__":
    main()
