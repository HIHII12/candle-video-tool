import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import type {Candle, ForexChartProps} from '../data/types';
import {Soundtrack} from '../audio/Soundtrack';
import type {Cue} from '../audio/Soundtrack';
import {SAFE} from '../safeArea';
import {CARD_TOP, CHART, EASE_CAM, EASE_IN, EASE_OUT, G, GB, GDURATION, SANS, SERIF, UNIT, clamp} from './theme';

export type Insight = {
  pattern: string;
  bias: string;
  hook: string;
  notes: {tag: string; text: string; focus: 'points' | 'neckline' | 'stop' | 'plan'}[];
  rr: number;
  verdict: {head: string; text: string; tone: 'win' | 'loss' | 'flat'};
  lesson: string;
};

export type GoldInsightProps = ForexChartProps & {insight: Insight};

type View = {i0: number; i1: number; lo: number; hi: number};

const ease = (frame: number, range: readonly [number, number], fn = EASE_IN) =>
  interpolate(frame, range, [0, 1], {...clamp, easing: fn});

const lerpView = (a: View, b: View, t: number): View => ({
  i0: a.i0 + (b.i0 - a.i0) * t,
  i1: a.i1 + (b.i1 - a.i1) * t,
  lo: a.lo + (b.lo - a.lo) * t,
  hi: a.hi + (b.hi - a.hi) * t,
});

/** A window around some candles and prices, with headroom for labels. */
const frameAround = (cs: Candle[], i0: number, i1: number, extra: number[], pad = 0.12, upto = Infinity): View => {
  // `upto` is the last candle the viewer has seen. Sizing the window from bars
  // still to come leaves empty room exactly where price is about to go — which
  // gives the answer away before the reveal.
  const ps = [...cs.slice(Math.max(0, Math.floor(i0)), Math.min(Math.ceil(i1), upto) + 1).flatMap((c) => [c.high, c.low]), ...extra];
  const lo = Math.min(...ps);
  const hi = Math.max(...ps);
  const p = (hi - lo) * pad || 1;
  return {i0, i1, lo: lo - p, hi: hi + p * 1.15};
};

/** **bold** spans become gold. */
const Rich: React.FC<{text: string}> = ({text}) => (
  <>
    {text.split('**').map((part, i) =>
      i % 2 ? (
        <span key={i} style={{color: G.goldHi, fontWeight: 700}}>
          {part}
        </span>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      ),
    )}
  </>
);

const fmt = (x: number) => x.toLocaleString('en-US', {minimumFractionDigits: 1, maximumFractionDigits: 1});

export const GoldInsight: React.FC<GoldInsightProps> = (props) => {
  const frame = useCurrentFrame();
  const {candles, setupCount, insight} = props;
  const pat = props.pattern!;
  const tr = props.patternTrade!;
  const out = props.patternOutcome;
  const long = props.patternSide === 'LONG';
  const total = candles.length;
  const outIdx = out.index === null ? total - 1 : Math.min(out.index, total - 1);
  const lastIdx = Math.min(total - 1, outIdx + 2);
  const pts = pat.points;
  const pMin = Math.min(...pts.map((p) => p.index));
  const pMax = Math.max(...pts.map((p) => p.index));

  // --- how many candles are drawn ------------------------------------------
  const shown =
    frame < GB.reveal[0]
      ? Math.max(1, (0.82 + 0.18 * ease(frame, GB.build)) * setupCount)
      : setupCount + ease(frame, GB.reveal, EASE_CAM) * (lastIdx + 1 - setupCount);

  // --- camera ----------------------------------------------------------------
  const seen = setupCount - 1; // last candle the viewer has been shown before the reveal
  const room = 15; // empty slots on the right for the plan and the reveal
  // Wide starts a little before the pattern, not at the first candle: the leg
  // that led into it is context, and showing all of it shrank the pattern.
  const wideFrom = Math.max(-1.5, pMin - 15);
  const plan = frameAround(candles, wideFrom, setupCount + room, [tr.stop, tr.target, pat.neckline], 0.13, setupCount - 1);
  // Only once the reveal starts may the window make room for what follows.
  const wide = frameAround(candles, wideFrom, setupCount + room, [tr.stop, tr.target, pat.neckline], 0.13, lastIdx);
  // Before the plan is drawn there is nothing below the pattern to show, so the
  // opening frame fits the setup alone instead of leaving half the chart empty.
  const intro = frameAround(candles, wideFrom, setupCount + room, [pat.neckline], 0.18, seen);
  const onPoints = frameAround(candles, pMin - 6, Math.min(setupCount + 2, pMax + 7), [pat.neckline], 0.16, seen);
  const onNeck = frameAround(candles, pMin - 5, setupCount + 6, [pat.neckline], 0.16, seen);
  // Extra room on the right: the invalidation label lives there, clear of the candles.
  const onStop = frameAround(candles, pMin - 7, setupCount + 17, [pat.neckline, tr.stop], 0.14, seen);
  const vx = out.result === 'TP' ? tr.target : out.result === 'SL' ? tr.stop : candles[outIdx].close;
  const onVerdict = frameAround(candles, Math.max(-1, outIdx - 22), outIdx + 7, [vx, pat.neckline, tr.stop, tr.target], 0.1);

  const keys: [number, View][] = [
    [0, intro],
    [GB.notes[0][0], intro],
    [GB.notes[0][0] + 2 * UNIT + 10, onPoints],
    [GB.notes[1][0], onPoints],
    [GB.notes[1][0] + 2 * UNIT + 10, onNeck],
    [GB.notes[2][0], onNeck],
    [GB.notes[2][0] + 2 * UNIT + 10, onStop],
    [GB.notes[3][0], onStop],
    [GB.notes[3][0] + 2 * UNIT + 20, plan],
    [GB.reveal[0], plan],
    [GB.reveal[0] + 3 * UNIT, wide],
    [GB.verdict[0], wide],
    [GB.verdict[0] + 2 * UNIT + 10, onVerdict],
    [GB.lesson[0] + 40, onVerdict],
    [GB.lesson[0] + 40 + 3 * UNIT, wide],
  ];
  let view = keys[0][1];
  for (let k = 1; k < keys.length; k++) {
    const [f0, v0] = keys[k - 1];
    const [f1, v1] = keys[k];
    if (frame >= f0) view = f1 > f0 ? lerpView(v0, v1, ease(frame, [f0, f1], EASE_CAM)) : v1;
  }
  // A slow breath under everything, so no frame is ever perfectly still.
  const breath = 1 - 0.018 * Math.sin((frame / GDURATION) * Math.PI);
  const mid = (view.lo + view.hi) / 2;
  view = {...view, lo: mid - ((mid - view.lo) * breath), hi: mid + (view.hi - mid) * breath};

  const X = (i: number) => CHART.x + ((i - view.i0) / (view.i1 - view.i0)) * CHART.w;
  const Y = (p: number) => CHART.y + ((view.hi - p) / (view.hi - view.lo)) * CHART.h;
  const slot = CHART.w / (view.i1 - view.i0);
  const bodyW = Math.max(2, slot * 0.62);

  // --- beats -----------------------------------------------------------------
  const noteIdx = GB.notes.findIndex(([a, b]) => frame >= a && frame < b);
  const after = (k: number) => frame >= GB.notes[k][0];
  const drawPts = ease(frame, [GB.notes[0][0] + 30, GB.notes[0][0] + 30 + 3 * UNIT]);
  const drawNeck = ease(frame, [GB.notes[1][0] + 24, GB.notes[1][0] + 24 + 3 * UNIT]);
  const drawStop = ease(frame, [GB.notes[2][0] + 24, GB.notes[2][0] + 24 + 2 * UNIT]);
  const drawPlan = ease(frame, [GB.notes[3][0] + 40, GB.notes[3][0] + 40 + 4 * UNIT]);
  const planGhost = interpolate(frame, [GB.reveal[0], GB.reveal[0] + 60], [1, 0.28], clamp);
  const focusDim = (k: number) => (noteIdx === k || noteIdx === -1 ? 1 : 0.55);

  const hookOut = 1 - ease(frame, [GB.hook[1] - 30, GB.hook[1]], EASE_OUT);
  const scrim = 0.42 * hookOut;

  // --- path of the textbook plan ---------------------------------------------
  const lastClose = candles[setupCount - 1].close;
  const dir = long ? 1 : -1;
  const reach = Math.abs(tr.target - pat.neckline);
  const planPts: [number, number][] = [
    [setupCount - 1, lastClose],
    [setupCount + 3, pat.neckline + dir * reach * 0.42],
    [setupCount + 6, pat.neckline + dir * reach * 0.08],
    [setupCount + 12, tr.target],
  ];
  const planD = planPts.map(([i, p], k) => `${k ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p).toFixed(1)}`).join(' ');

  const visible = candles.slice(0, Math.ceil(shown));
  const live = visible[visible.length - 1];
  const frac = shown - Math.floor(shown) || 1;

  // price grid
  const step = (() => {
    const raw = (view.hi - view.lo) / 5;
    const mag = 10 ** Math.floor(Math.log10(raw));
    return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  })();
  const gridLines: number[] = [];
  for (let v = Math.ceil(view.lo / step) * step; v < view.hi; v += step) gridLines.push(v);

  const labelPill = (x: number, y: number, text: string, color: string, anchor: 'start' | 'end' = 'start', o = 1) => {
    const w = text.length * 11.2 + 26;
    const xx = Math.max(CHART.x + 4, Math.min(anchor === 'end' ? x - w : x, CHART.x + CHART.w - w - 84));
    const yy = Math.max(CHART.y + 4, Math.min(y - 17, CHART.y + CHART.h - 38));
    return (
      <g opacity={o}>
        <rect x={xx} y={yy} width={w} height={34} rx={17} fill="rgba(10,8,6,0.82)" stroke={color} strokeOpacity={0.55} strokeWidth={1} />
        <text x={xx + w / 2} y={yy + 23} textAnchor="middle" fill={color} fontFamily={SANS} fontSize={19} fontWeight={700} letterSpacing={1.6}>
          {text}
        </text>
      </g>
    );
  };

  /**
   * Where a pill can sit on a horizontal level without covering a candle:
   * scan along the level, on both sides of it, and take the right-most spot
   * whose box meets no wick. Falls back to the future area on the right.
   */
  const clearSpot = (price: number, text: string, prefer: 1 | -1) => {
    const w = text.length * 11.2 + 26;
    const shownN = Math.ceil(shown);
    const xMax = CHART.x + CHART.w - w - 84;
    for (const dir of [prefer, -prefer] as const) {
      const yc = Y(price) + dir * 26;
      const top = yc - 17 - 6;
      const bot = yc + 17 + 6;
      for (let x = xMax; x >= CHART.x + 8; x -= 8) {
        const hit = candles.slice(0, shownN).some((c, i) => {
          const cx = X(i);
          if (cx < x - bodyW || cx > x + w + bodyW) return false;
          return Y(c.high) < bot && Y(c.low) > top;
        });
        if (!hit) return {x, y: yc};
      }
    }
    return {x: xMax, y: Y(price) + prefer * 26};
  };

  const cues: Cue[] = [
    ...GB.notes.map(([a]) => ({at: a + 24, sound: 'whoosh' as const, gain: 0.35})),
    {at: GB.reveal[1] - 156, sound: 'riser', gain: 0.55},
    {at: GB.reveal[1], sound: out.result === 'TP' ? 'win' : 'loss', gain: 0.7},
  ];

  return (
    <AbsoluteFill style={{background: G.bg, fontFamily: SANS, overflow: 'hidden'}}>
      {/* Two-layer background: warm horizon glow under the chart and a cool
          falloff above, drifting slowly. Grain keeps the gradient from banding. */}
      <AbsoluteFill
        style={{
          background: [
            `radial-gradient(ellipse 90% 42% at ${50 + 6 * Math.sin(frame / 400)}% 64%, rgba(217,178,95,0.16) 0%, rgba(217,178,95,0.05) 45%, transparent 72%)`,
            'radial-gradient(ellipse 120% 60% at 50% 0%, rgba(40,30,18,0.9) 0%, transparent 70%)',
            'linear-gradient(180deg, #0b0906 0%, #07060a 55%, #050406 100%)',
          ].join(','),
        }}
      />
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: 0.06, mixBlendMode: 'screen'}}>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame % 4} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width={1080} height={1920} filter="url(#grain)" />
      </svg>

      {/* ----- header: mark + wordmark ----- */}
      <div style={{position: 'absolute', top: SAFE.top - 6, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22}}>
        <Img src={staticFile('brand/ggi-mark.png')} style={{width: 84, height: 84, borderRadius: 42, boxShadow: '0 0 0 1.5px rgba(217,178,95,0.55), 0 8px 30px rgba(217,178,95,0.25)'}} />
        <div>
          <div
            style={{
              fontFamily: SERIF,
              fontWeight: 700,
              fontSize: 40,
              letterSpacing: 3,
              lineHeight: 1,
              backgroundImage: `linear-gradient(100deg, ${G.goldDeep} 0%, ${G.goldHi} ${30 + 140 * ease(frame, [10, 130])}%, ${G.gold} ${45 + 140 * ease(frame, [10, 130])}%, ${G.goldDeep} 100%)`,
              WebkitBackgroundClip: 'text',
              color: 'transparent',
            }}
          >
            GLOBAL GOLD
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 12, marginTop: 8}}>
            <span style={{width: 34, height: 1.5, background: G.gold, opacity: 0.7}} />
            <span style={{fontFamily: SERIF, fontWeight: 600, fontSize: 20, letterSpacing: 9, color: G.gold}}>INSIGHTS</span>
            <span style={{width: 34, height: 1.5, background: G.gold, opacity: 0.7}} />
          </div>
        </div>
      </div>

      {/* ----- title: the pattern ----- */}
      <div style={{position: 'absolute', top: SAFE.top + 112, left: 40, right: SAFE.right - 10, textAlign: 'center'}}>
        <div
          style={{
            fontFamily: SERIF,
            fontWeight: 700,
            fontSize: Math.min(64, Math.floor(1500 / insight.pattern.length)),
            letterSpacing: 2,
            color: G.ink,
            lineHeight: 1.1,
            opacity: ease(frame, [6, 6 + UNIT]),
            transform: `translateY(${16 * (1 - ease(frame, [6, 6 + UNIT]))}px)`,
          }}
        >
          {insight.pattern.toUpperCase()}
        </div>
        <div style={{marginTop: 10, display: 'flex', justifyContent: 'center', gap: 16, alignItems: 'center', fontSize: 21, letterSpacing: 3.5, fontWeight: 600, color: G.inkDim, opacity: ease(frame, [20, 20 + UNIT])}}>
          <span style={{width: 9, height: 9, borderRadius: 5, background: long ? G.up : G.down}} />
          <span>{insight.bias.toUpperCase()}</span>
          <span style={{color: G.inkFaint}}>·</span>
          <span>XAU/USD {props.timeframe.toUpperCase()}</span>
        </div>
      </div>

      {/* ----- chart ----- */}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <defs>
          <clipPath id="chartClip">
            <rect x={CHART.x} y={CHART.y} width={CHART.w} height={CHART.h} rx={6} />
          </clipPath>
          {/* userSpaceOnUse: with the default bounding-box units a perfectly
              horizontal line has zero height, so the filter region is empty and
              the glowing neckline vanished exactly when it was being explained. */}
          <filter id="glow" filterUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}>
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <marker id="arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill={G.goldHi} />
          </marker>
          <linearGradient id="fadeR" x1="0" x2="1">
            <stop offset="0" stopColor="#000" />
            <stop offset="0.05" stopColor="#fff" />
            <stop offset="0.86" stopColor="#fff" />
            <stop offset="1" stopColor="#000" />
          </linearGradient>
          <mask id="edgeMask">
            <rect x={CHART.x} y={CHART.y} width={CHART.w} height={CHART.h} fill="url(#fadeR)" />
          </mask>
        </defs>

        <g clipPath="url(#chartClip)">
          {gridLines.map((v) => (
            <g key={v}>
              <line x1={CHART.x} x2={CHART.x + CHART.w} y1={Y(v)} y2={Y(v)} stroke={G.grid} strokeWidth={1} />
              <text x={CHART.x + CHART.w - 8} y={Y(v) - 7} textAnchor="end" fill={G.inkFaint} fontSize={18} fontFamily={SANS} fontWeight={500}>
                {fmt(v)}
              </text>
            </g>
          ))}

          {/* target zone, behind the candles */}
          {after(3) && (
            <rect
              x={X(setupCount - 0.5)}
              y={Math.min(Y(pat.neckline), Y(tr.target))}
              width={Math.max(0, (X(setupCount + room - 1) - X(setupCount - 0.5)) * drawPlan)}
              height={Math.abs(Y(tr.target) - Y(pat.neckline))}
              fill={long ? 'rgba(54,201,142,0.07)' : 'rgba(229,83,75,0.07)'}
              opacity={planGhost < 1 ? 0.8 : 1}
            />
          )}

          {/* candles */}
          <g mask="url(#edgeMask)">
            {visible.map((c, i) => {
              const grow = i === visible.length - 1 && frame >= GB.reveal[0] ? frac : 1;
              const up = c.close >= c.open;
              const col = up ? G.up : G.down;
              const close = c.open + (c.close - c.open) * grow;
              const hi = Math.max(c.open, close) + (c.high - Math.max(c.open, c.close)) * grow;
              const lo = Math.min(c.open, close) - (Math.min(c.open, c.close) - c.low) * grow;
              const x = X(i);
              const yTop = Y(Math.max(c.open, close));
              const yBot = Y(Math.min(c.open, close));
              const dimmed = i >= setupCount ? 1 : 0.94;
              return (
                <g key={i} opacity={dimmed}>
                  <line x1={x} x2={x} y1={Y(hi)} y2={Y(lo)} stroke={col} strokeWidth={1.6} />
                  <rect x={x - bodyW / 2} y={yTop} width={bodyW} height={Math.max(1.5, yBot - yTop)} rx={1.2} fill={col} />
                </g>
              );
            })}
          </g>

          {/* trigger line: a horizontal neckline, or a sloped triangle / flag /
              wedge edge, which stops a few bars past the break instead of
              running on into empty space at its own angle */}
          {after(1) && (() => {
            const t = pat.trigger;
            const [ia, pa] = t ? t.a : [pMin - 3, pat.neckline];
            const [ib, pb] = t ? t.b : [setupCount + room - 1, pat.neckline];
            const flat = Math.abs(pb - pa) < 1e-6;
            const iEnd = flat ? setupCount + room - 1 : ib + 1;
            const pAt = (i: number) => pa + ((pb - pa) * (i - ia)) / (ib - ia || 1);
            const iNow = ia + (iEnd - ia) * drawNeck;
            const label = (t?.label ?? 'NECKLINE').toUpperCase();
            return (
              <g opacity={focusDim(1)}>
                <line x1={X(ia)} x2={X(iNow)} y1={Y(pa)} y2={Y(pAt(iNow))} stroke={G.gold} strokeWidth={2} strokeLinecap="round" filter={noteIdx === 1 ? 'url(#glow)' : undefined} />
                {(() => {
                  // On the free side of the line (candles sit on the other),
                  // at the spot furthest from any labelled point, priced where
                  // it stands — the number on a sloped line changes along it.
                  const text = `${label}  ${fmt(pat.neckline)}`;
                  const w = text.length * 11.2 + 26;
                  const side = long ? 'above' : 'below';
                  // Point labels on the same side of the chart are the only
                  // ones this pill can collide with; measure in pixels.
                  const rivals = pts
                    .filter((q) => (q.pos ?? (long ? 'below' : 'above')) === side)
                    .map((q) => {
                      const hw = (q.label.length * 11.2 + 26) / 2;
                      return [X(q.index) - hw - 10, X(q.index) + hw + 10] as const;
                    });
                  let far = Math.ceil(ia) + 1;
                  let best = -Infinity;
                  for (let i = Math.ceil(ia) + 1; i <= setupCount - 4; i++) {
                    const x0 = X(i);
                    const x1 = x0 + w;
                    if (x1 > X(setupCount - 1)) break;
                    const clear = Math.min(1e4, ...rivals.map(([r0, r1]) => (x1 < r0 ? r0 - x1 : x0 > r1 ? x0 - r1 : -Math.min(x1, r1) + Math.max(x0, r0))));
                    if (clear > best) {
                      best = clear;
                      far = i;
                    }
                  }
                  return labelPill(X(far), Y(pAt(far)) + (long ? -30 : 30), `${label}  ${fmt(pAt(far))}`, G.goldHi, 'start', ease(frame, [GB.notes[1][0] + 70, GB.notes[1][0] + 70 + UNIT]));
                })()}
              </g>
            );
          })()}

          {/* invalidation */}
          {after(2) && (
            <g opacity={focusDim(2)}>
              <line
                x1={X(pMin - 3)}
                x2={X(pMin - 3) + (X(setupCount + room - 1) - X(pMin - 3)) * drawStop}
                y1={Y(tr.stop)}
                y2={Y(tr.stop)}
                stroke={G.down}
                strokeWidth={1.6}
                strokeDasharray="8 7"
              />
              {(() => { const sp = clearSpot(tr.stop, `INVALIDATION  ${fmt(tr.stop)}`, long ? 1 : -1); return labelPill(sp.x, sp.y, `INVALIDATION  ${fmt(tr.stop)}`, G.down, 'start', ease(frame, [GB.notes[2][0] + 60, GB.notes[2][0] + 60 + UNIT])); })()}
            </g>
          )}

          {/* the plan */}
          {after(3) && (
            <g opacity={planGhost * focusDim(3)}>
              <line x1={X(setupCount - 0.5)} x2={X(setupCount - 0.5) + (X(setupCount + room - 1) - X(setupCount - 0.5)) * drawPlan} y1={Y(tr.target)} y2={Y(tr.target)} stroke={long ? G.up : G.down} strokeOpacity={0.8} strokeWidth={1.6} />
              <clipPath id="planReveal">
                <rect x={X(setupCount - 1) - 4} y={CHART.y} width={(X(setupCount + 12) - X(setupCount - 1) + 30) * drawPlan} height={CHART.h} />
              </clipPath>
              <path d={planD} fill="none" stroke={G.goldHi} strokeWidth={2.4} strokeDasharray="10 8" strokeLinejoin="round" markerEnd="url(#arrow)" clipPath="url(#planReveal)" />
            </g>
          )}
          {after(3) && labelPill(X(setupCount + room - 1), Y(tr.target) + (long ? 26 : -26), `TARGET  ${fmt(tr.target)}`, long ? G.up : G.down, 'end', ease(frame, [GB.notes[3][0] + 140, GB.notes[3][0] + 140 + UNIT]) * (1 - ease(frame, [GB.reveal[1] - 20, GB.reveal[1]], EASE_OUT)))}

          {/* structure points */}
          {after(0) && (
            <g opacity={focusDim(0)}>
              {(pat.lines ?? []).map((l, k) => (
                <line
                  key={`l${k}`}
                  x1={X(l.a[0])}
                  y1={Y(l.a[1])}
                  x2={X(l.a[0]) + (X(l.b[0]) - X(l.a[0])) * drawPts}
                  y2={Y(l.a[1]) + (Y(l.b[1]) - Y(l.a[1])) * drawPts}
                  stroke={G.gold}
                  strokeOpacity={0.7}
                  strokeWidth={1.6}
                  strokeLinecap="round"
                />
              ))}
              <polyline
                points={pts.map((p) => `${X(p.index)},${Y(p.price)}`).join(' ')}
                fill="none"
                stroke={G.gold}
                strokeWidth={1.6}
                strokeOpacity={0.75}
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - drawPts}
              />
              {pts.map((p, k) => {
                const on = ease(frame, [GB.notes[0][0] + 30 + k * 12, GB.notes[0][0] + 30 + k * 12 + UNIT]);
                const isLow = p.pos ? p.pos === 'below' : long;
                const label = p.label.toUpperCase();
                return (
                  <g key={k} opacity={on}>
                    <circle cx={X(p.index)} cy={Y(p.price)} r={13} fill="none" stroke={G.goldHi} strokeWidth={2} filter={noteIdx === 0 ? 'url(#glow)' : undefined} />
                    <circle cx={X(p.index)} cy={Y(p.price)} r={3} fill={G.goldHi} />
                    {labelPill(X(p.index) - (label.length * 11.2 + 26) / 2, Y(p.price) + (isLow ? 40 : -40), label, G.goldHi, 'start', 1 - ease(frame, [GB.notes[3][0], GB.notes[3][0] + UNIT], EASE_OUT))}
                  </g>
                );
              })}
            </g>
          )}

          {/* live price */}
          {live && frame >= GB.reveal[0] && frame < GB.verdict[0] && (
            <circle cx={X(visible.length - 1)} cy={Y(live.open + (live.close - live.open) * frac)} r={7 + 3 * Math.sin(frame / 5)} fill={G.goldHi} opacity={0.85} filter="url(#glow)" />
          )}

          {/* verdict ring */}
          {frame >= GB.reveal[1] && (
            <circle cx={X(outIdx)} cy={Y(vx)} r={20 * ease(frame, [GB.reveal[1], GB.reveal[1] + UNIT])} fill="none" stroke={out.result === 'TP' ? G.up : G.down} strokeWidth={2.4} filter="url(#glow)" />
          )}
        </g>
      </svg>

      {/* ----- hook ----- */}
      {hookOut > 0 && (
        <>
          <div style={{position: 'absolute', left: 0, right: 0, top: CHART.y - 80, height: CHART.h + 160, background: `radial-gradient(ellipse 70% 45% at 50% 50%, rgba(7,6,10,${scrim + 0.2}) 0%, rgba(7,6,10,${scrim}) 55%, transparent 100%)`}} />
          <div
            style={{
              position: 'absolute',
              left: CHART.x,
              width: CHART.w,
              top: CHART.y + CHART.h * 0.38,
              textAlign: 'center',
              opacity: hookOut * ease(frame, [4, 4 + UNIT]),
              transform: `translateY(${20 * (1 - ease(frame, [4, 4 + UNIT]))}px)`,
            }}
          >
            <div style={{fontFamily: SANS, fontWeight: 800, fontSize: Math.min(70, Math.floor(1700 / insight.hook.length)), color: G.ink, lineHeight: 1.12, textShadow: '0 4px 30px rgba(0,0,0,0.8)'}}>
              {insight.hook}
            </div>
            <div style={{marginTop: 18, fontSize: 22, letterSpacing: 5, color: G.gold, fontWeight: 600}}>WATCH THE BREAKDOWN</div>
          </div>
        </>
      )}

      {/* ----- note card ----- */}
      <NoteCard frame={frame} insight={insight} />

      {/* ----- end card ----- */}
      <EndCard frame={frame} />

      <div style={{position: 'absolute', bottom: 22, left: 40, right: 40, textAlign: 'center', fontSize: 19, color: 'rgba(246,241,231,0.28)', letterSpacing: 1}}>
        Simulated chart for education · Not financial advice
      </div>
      <Soundtrack nhac={props.nhac} bed="dark" cues={cues} durationInFrames={GDURATION} fps={60} />
    </AbsoluteFill>
  );
};

const Card: React.FC<{frame: number; at: number; until: number; tag: string; accent: string; children: React.ReactNode; index?: string}> = ({
  frame,
  at,
  until,
  tag,
  accent,
  children,
  index,
}) => {
  if (frame < at || frame >= until) return null;
  const inT = ease(frame, [at, at + UNIT]);
  const outT = until >= GDURATION ? 0 : ease(frame, [until - 14, until], EASE_OUT);
  return (
    <div
      style={{
        position: 'absolute',
        top: CARD_TOP,
        left: 40,
        right: SAFE.right - 10,
        padding: '22px 30px 26px',
        borderRadius: 20,
        background: 'linear-gradient(180deg, rgba(28,22,14,0.92) 0%, rgba(14,11,8,0.92) 100%)',
        border: '1px solid rgba(217,178,95,0.30)',
        boxShadow: '0 20px 60px rgba(0,0,0,0.55), inset 0 1px 0 rgba(243,215,154,0.08)',
        opacity: inT * (1 - outT),
        transform: `translateY(${24 * (1 - inT)}px)`,
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', gap: 14, fontSize: 20, letterSpacing: 4.5, fontWeight: 700, color: accent}}>
        {index && <span style={{fontFamily: SERIF, fontSize: 24, letterSpacing: 1}}>{index}</span>}
        {index && <span style={{width: 26, height: 1.5, background: accent, opacity: 0.6}} />}
        <span>{tag.toUpperCase()}</span>
      </div>
      <div style={{marginTop: 12, fontSize: 40, fontWeight: 600, color: G.ink, lineHeight: 1.28}}>{children}</div>
    </div>
  );
};

const NoteCard: React.FC<{frame: number; insight: Insight}> = ({frame, insight}) => (
  <>
    {insight.notes.map((n, k) => (
      <Card key={k} frame={frame} at={GB.notes[k][0] + 10} until={GB.notes[k][1]} tag={n.tag} accent={G.gold} index={`0${k + 1}`}>
        <Rich text={n.text} />
      </Card>
    ))}
    <Card frame={frame} at={GB.reveal[0] + 6} until={GB.reveal[1] - 10} tag="What happened next" accent={G.inkDim}>
      Same chart, the candles that followed
    </Card>
    <Card
      frame={frame}
      at={GB.verdict[0]}
      until={GB.verdict[1]}
      tag="Result"
      accent={insight.verdict.tone === 'win' ? G.up : insight.verdict.tone === 'loss' ? G.down : G.gold}
    >
      <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 52, color: insight.verdict.tone === 'win' ? G.up : insight.verdict.tone === 'loss' ? G.down : G.gold, lineHeight: 1.1}}>
        {insight.verdict.head}
      </div>
      <div style={{marginTop: 8, fontSize: 32, color: G.inkDim, fontWeight: 500}}>{insight.verdict.text}</div>
    </Card>
    <Card frame={frame} at={GB.lesson[0]} until={GDURATION} tag="Key takeaway" accent={G.goldHi}>
      {insight.lesson}
    </Card>
  </>
);

const EndCard: React.FC<{frame: number}> = ({frame}) => {
  const t = ease(frame, GB.end);
  if (t <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: CHART.x,
        top: CHART.y,
        width: CHART.w,
        height: CHART.h,
        background: `rgba(7,6,10,${0.78 * t})`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: t,
      }}
    >
      <Img src={staticFile('brand/ggi-mark.png')} style={{width: 230, height: 230, borderRadius: 115, boxShadow: '0 0 0 2px rgba(217,178,95,0.6), 0 20px 70px rgba(217,178,95,0.30)', transform: `scale(${0.96 + 0.04 * t})`}} />
      <div style={{marginTop: 30, fontFamily: SERIF, fontWeight: 700, fontSize: 50, letterSpacing: 4, color: G.goldHi}}>GLOBAL GOLD</div>
      <div style={{marginTop: 6, fontFamily: SERIF, fontWeight: 600, fontSize: 24, letterSpacing: 12, color: G.gold}}>INSIGHTS</div>
      <div style={{marginTop: 28, fontSize: 26, color: G.inkDim, letterSpacing: 1.5}}>Follow for daily gold breakdowns</div>
    </div>
  );
};
