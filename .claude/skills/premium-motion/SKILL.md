---
name: premium-motion
description: Art direction rules for premium / luxury finance shorts (Global Gold Insights and any brand that must look high-end). Use before designing or reviewing any composition that should not look cheap, templated or "slide-like".
---

# Premium motion — the rules this repo renders by

Distilled (2026-11-30) from: iart-ai/motion-design-skills (motion-art-direction,
animation-principles, shot-composition, logo-animation, color-motion),
bangtutorial/bang-motion (anti-ppt), remotion-dev/skills (timing, light-leaks,
motion-blur). Paraphrased, not copied. Re-read the sources only if a rule here
is unclear.

## 1. Lock a motion language before animating
One of each, used everywhere:

| Property | Premium finance choice |
|---|---|
| Easing (enter/landing) | `cubic-bezier(0.22, 1, 0.36, 1)` — decelerate, soft landing |
| Easing (exit) | `cubic-bezier(0.55, 0, 1, 0.45)` — faster than the entrance |
| Base unit | 0.45 s (27 f @60). Big moves = 2×, micro = 0.5× |
| Overshoot | **0 %.** Bounce on money content reads as a toy |
| Travel | ≤ 40 px for text; scale 0.96 → 1.0 |
| Stagger | 70 ms, top → bottom |
| Hold | ≥ 0.4 s of stillness after every beat |

Entrances slow and firm, exits quick (asymmetric). Two curves maximum.

## 2. One hero per frame
Rank every element: hero / support / texture. If two things fight for the
eye, demote one. Order of attention inside a beat: **sentence → object →
detail**, never reversed.

## 3. Anti-slide laws
- One beat = one statement, ≤ 6–10 words. Long text is a bug: split it or
  turn it into a visual (line, zone, arrow, number).
- Not three text tiers (kicker + title + body) on one card.
- The camera tells the story: push in to the element being discussed
  (scale 1.3–1.8, 0.8–1.2 s ease-in-out), pull back to wide when the whole
  structure matters. Never a static camera with text popping on and off.
- One "wow" per video (e.g. logo light sweep). A second one cancels the first.
- Same transition on every cut = a template, just a more expensive one.

## 4. Light, colour, texture
- Background ≥ 2 layers: near-black top → warm horizon glow, plus 3–5 %
  grain, drifting slowly (8–20 s cycles). Flat single-colour = cheap.
- Glow belongs to objects (logo, the highlighted price zone), not to body
  text. Text = clean, high contrast, thin shadow at most.
- Restrained palette: one accent (gold), one up colour, one down colour,
  neutrals. Interpolate colour in OKLCH/Lab if animating between hues.
- Contrast is the cheapest production value: when unsure, darken the
  background and enlarge the text.

## 5. Typography
- Display: an engraved serif (Cinzel) only for brand-voice titles, few words.
- Data and notes: a clean sans (Inter) — numbers tabular.
- Sentence case for notes; caps only for short labels. No full stops on
  fragments.

## 6. Quick self-check on any still
- Could this frame be a corporate slide unchanged? → redo it.
- Does the eye know where to look within 0.2 s? → if not, remove elements.
- Hide all text: is the background still alive but quiet? → must be yes.
- Is something moving because of the camera, not only because elements
  animate themselves? → must be yes at every beat.
- Is any candle, label or line hidden behind another element or an edge
  fade? → must be no (owner complaint, 2026-11).

## 7. Honesty rules that outrank all of the above
Simulated charts say so on screen. No win rates, no profit promises, no
"most traders get this wrong" claims without data. A losing outcome is shown
as a loss with its lesson.
