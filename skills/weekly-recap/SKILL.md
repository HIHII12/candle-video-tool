---
name: weekly-recap
description: Make the premium weekly-results video (1080x1920 MP4, ~35 s) for a Telegram signals channel from the week's summary text and the daily signal screenshots. Use when the user sends a weekly summary ("WEEKLY SUMMARY", "NET PROFIT ... PIPS", daily pips/TP/SL lines) and/or daily signal-summary screenshots and asks for the weekly video, or says "làm video tổng kết tuần" / "weekly recap video".
---

# Weekly recap video

The user sends (in any order, any language):
1. **The week's summary text** — net pips, and per day: pips, signals, TP, SL, cancel.
2. **Daily screenshots** of the channel's own signal-summary posts (one per trading day). Some days may be missing.
3. Optionally: closing lines / CTA text, a different brand name or logo, the week's dates.

You produce `project/out/<id>.mp4` and give it to the user.

Everything lives next to this file:
- `project/` — Remotion project (composition `WeeklyRecap`). Assets in `project/public/`.
- `scripts/prepare.py` — validates numbers, crops screenshots, writes `project/data/<id>.json`.
- `examples/week-example.json` + `examples/shots/` — a complete worked example.

## Steps

### 1. Read the numbers — and check them against the screenshots
- Parse the summary text into days: `day`, `date` (e.g. `DEC 07`), `pips`, `signals`, `tp`, `sl`, `cancel`.
- **Open every screenshot and recount it**: count TP / SL / CANCEL lines, add TP pips, subtract SL pips. The screenshot is the channel's own record and the video shows it on screen, so **the screenshot wins** over the summary text when they disagree.
- If anything disagrees, use the screenshot's numbers **and tell the user exactly what differed** (day, field, text vs screenshot). Never invent or round numbers. Never add claims the user did not make (no win rates, no "guaranteed").
- Dates: use the dates on the screenshots. If none are given anywhere, ask.

### 2. Write the week spec
Create `week.json` (anywhere, e.g. `project/out/week.json`) following `examples/week-example.json`:
- `id`: the Monday's date, `YYYY-MM-DD`.
- `week`: on-screen range, e.g. `DEC 07 – 11, 2026`.
- each day: numbers + `shot` (absolute path to the screenshot the user sent) + optional `crop`.
- `net` = sum of the days' pips.
- texts: `lead`, `quote` (wrap the word to highlight in `**`), `inside`, `outside`, `cta`, `ctaSub`, `words` (3 words). Reuse the user's own wording; keep each line short. No emoji in these texts (the renderer has no emoji font; they would show as boxes) — emoji belong in the Telegram caption.
- `brand`: keep the default unless the user gives another name/logo. A new logo goes in `project/public/brand/` (a round crop for `mark`, the full logo for `logo`).

### 3. Crop the screenshots
Left/right are detected automatically (the chat wallpaper is cut off). **Look at each screenshot yourself**: if something covers the top of the post (a reaction bar, a pinned banner, another message), set `crop.top` to the pixel row just above the post's first useful line (usually the date). Then:

```bash
python scripts/prepare.py <week.json> --preview
```
It stops with a list of problems if the numbers do not add up. Open `project/out/<id>-crops.png` and check every crop: date visible, nothing covered, no wallpaper strip. Adjust `crop` and re-run until clean.

### 4. Render
First time on a machine: `cd project && npm install` (needs internet; Remotion downloads a headless Chrome on the first render if none is installed).

```bash
cd project
npx remotion render WeeklyRecap out/<id>.mp4 --props=data/<id>.json
```
About 5–8 minutes. Before handing it over, grab 3 frames and look at them (e.g. with ffmpeg at 9 s, 20 s and the last second): numbers right, screenshots readable, nothing cut off.

### 5. Deliver
Give the MP4 and a short report: the final numbers used, any differences found between text and screenshots, days without a screenshot. Offer a ready Telegram caption built from the user's own text (emoji welcome there).

## What the video does (so you can explain it)
Logo → net pips count-up → one scene per day (the day's screenshot in a hand-held phone, the day's pips counting up, "week so far") → bar chart of the week → closing lines and the CTA button. Duration adapts to the number of days and screenshots.

## Do not
- Do not change numbers to make a week look better, and do not hide a stop-loss.
- Do not invent a day that the user did not send.
- Do not use screenshots that belong to another channel.
