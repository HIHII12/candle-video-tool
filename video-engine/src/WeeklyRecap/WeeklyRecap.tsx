import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {SAFE} from '../safeArea';
import {EASE_CAM, EASE_IN, EASE_OUT, G, SANS, SERIF, UNIT, clamp} from '../GoldInsight/theme';

/**
 * Global Gold Insights — weekly results recap.
 *
 * Every number on screen comes from the props, which carry the figures the
 * group posted. Nothing is derived beyond sums of those figures, and the
 * component refuses to render a total that does not match its days.
 */
export type Day = {day: string; date: string; pips: number; signals: number; tp: number; sl: number; cancel: number};
export type WeeklyProps = {
  week: string;
  days: Day[];
  net: number;
  lead: string;
  words: string[];
  cta: string;
  note: string;
  nhac?: string | null;
};

export const WDURATION = 1620; // 27 s
const S = {
  // Back to back, never overlapping: two scenes on screen at once read as a
  // glitch, not a transition.
  logo: [0, 172],
  hero: [172, 440],
  days: [440, 1090],
  totals: [1090, 1380],
  close: [1380, WDURATION],
} as const;

const ease = (f: number, r: readonly [number, number], fn = EASE_IN) => interpolate(f, r, [0, 1], {...clamp, easing: fn});
const fmt = (n: number) => n.toLocaleString('en-US');

/** A scene's presence: eased in, held, eased out — with a slight push. */
const scene = (f: number, [a, b]: readonly [number, number], last = false) => {
  const i = ease(f, [a, a + UNIT]);
  const o = last ? 0 : ease(f, [b - 20, b], EASE_OUT);
  return {opacity: i * (1 - o), scale: 0.97 + 0.03 * i + 0.02 * ease(f, [a, b], EASE_CAM), on: f >= a && f < b};
};

const Dust: React.FC<{frame: number}> = ({frame}) => {
  // ≤ 36 dim specks rising slowly: texture, never subject.
  const specks = Array.from({length: 36}, (_, k) => {
    const seed = Math.sin(k * 91.7) * 10000;
    const r = seed - Math.floor(seed);
    const x = (k * 137.5) % 1080;
    const speed = 0.25 + r * 0.5;
    const y = 1920 - ((frame * speed + k * 211) % 2100);
    return {x: x + 18 * Math.sin(frame / 90 + k), y, s: 1.5 + r * 2.5, o: 0.12 + r * 0.25};
  });
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      {specks.map((p, k) => (
        <circle key={k} cx={p.x} cy={p.y} r={p.s} fill={G.goldHi} opacity={p.o} />
      ))}
    </svg>
  );
};

export const WeeklyRecap: React.FC<WeeklyProps> = (props) => {
  const frame = useCurrentFrame();
  const totals = props.days.reduce(
    (t, d) => ({pips: t.pips + d.pips, signals: t.signals + d.signals, tp: t.tp + d.tp, sl: t.sl + d.sl, cancel: t.cancel + d.cancel}),
    {pips: 0, signals: 0, tp: 0, sl: 0, cancel: 0},
  );
  if (totals.pips !== props.net) {
    throw new Error(`Net ${props.net} does not match the days (${totals.pips}). Fix the data before rendering.`);
  }
  const maxPips = Math.max(...props.days.map((d) => d.pips));

  const s1 = scene(frame, S.logo);
  const s2 = scene(frame, S.hero);
  const s3 = scene(frame, S.days);
  const s4 = scene(frame, S.totals);
  const s5 = scene(frame, S.close, true);
  const header = ease(frame, [S.hero[0], S.hero[0] + UNIT]) * (1 - ease(frame, [S.close[0], S.close[0] + 20], EASE_OUT));

  return (
    <AbsoluteFill style={{background: G.bg, fontFamily: SANS, overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          background: [
            `radial-gradient(ellipse 80% 40% at ${50 + 8 * Math.sin(frame / 300)}% 46%, rgba(217,178,95,0.14) 0%, transparent 70%)`,
            'radial-gradient(ellipse 120% 50% at 50% 100%, rgba(120,84,30,0.22) 0%, transparent 70%)',
            'linear-gradient(180deg, #0c0a07 0%, #07060a 50%, #0a0806 100%)',
          ].join(','),
        }}
      />
      <Dust frame={frame} />

      {/* persistent header from the hero on */}
      {header > 0 && (
        <div style={{position: 'absolute', top: SAFE.top - 4, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18, opacity: header}}>
          <Img src={staticFile('brand/ggi-mark.png')} style={{width: 66, height: 66, borderRadius: 33, boxShadow: '0 0 0 1.5px rgba(217,178,95,0.5)'}} />
          <div>
            <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 32, letterSpacing: 3, color: G.goldHi, lineHeight: 1}}>GLOBAL GOLD INSIGHTS</div>
            <div style={{marginTop: 6, fontSize: 17, letterSpacing: 6, color: G.inkDim, fontWeight: 600}}>PRIVATE WEEKLY SUMMARY · {props.week}</div>
          </div>
        </div>
      )}

      {/* 1 — logo reveal: the one "wow" of the piece */}
      {s1.on && (
        <AbsoluteFill style={{opacity: s1.opacity, alignItems: 'center', justifyContent: 'center'}}>
          <div style={{position: 'relative', width: 600, height: 600, transform: `scale(${0.94 + 0.06 * ease(frame, [0, 140], EASE_CAM)})`}}>
            <Img
              src={staticFile('brand/ggi-logo-emboss.png')}
              style={{
                width: 600,
                height: 600,
                WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 34%, transparent 64%)',
                maskImage: 'radial-gradient(circle at 50% 50%, #000 34%, transparent 64%)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `linear-gradient(115deg, transparent ${-30 + 160 * ease(frame, [20, 120], EASE_CAM)}%, rgba(255,236,190,0.55) ${-20 + 160 * ease(frame, [20, 120], EASE_CAM)}%, transparent ${-10 + 160 * ease(frame, [20, 120], EASE_CAM)}%)`,
                mixBlendMode: 'screen',
                WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 40%, transparent 62%)',
                maskImage: 'radial-gradient(circle at 50% 50%, #000 40%, transparent 62%)',
              }}
            />
          </div>
          <div style={{marginTop: 10, textAlign: 'center', opacity: ease(frame, [50, 50 + UNIT]), transform: `translateY(${18 * (1 - ease(frame, [50, 50 + UNIT]))}px)`}}>
            <div style={{fontSize: 30, letterSpacing: 10, fontWeight: 700, color: G.gold}}>PRIVATE WEEKLY SUMMARY</div>
            <div style={{marginTop: 14, fontFamily: SERIF, fontWeight: 600, fontSize: 38, letterSpacing: 3, color: G.ink}}>{props.week}</div>
          </div>
        </AbsoluteFill>
      )}

      {/* 2 — the headline number */}
      {s2.on && (
        <AbsoluteFill style={{opacity: s2.opacity, transform: `scale(${s2.scale})`, alignItems: 'center', justifyContent: 'center', paddingBottom: 120}}>
          <div style={{fontSize: 28, letterSpacing: 12, fontWeight: 700, color: G.gold}}>NET PROFIT</div>
          <div
            style={{
              marginTop: 10,
              fontFamily: SERIF,
              fontWeight: 700,
              fontSize: 210,
              lineHeight: 1,
              letterSpacing: 2,
              backgroundImage: `linear-gradient(180deg, ${G.goldHi} 0%, ${G.gold} 55%, ${G.goldDeep} 100%)`,
              WebkitBackgroundClip: 'text',
              color: 'transparent',
              filter: 'drop-shadow(0 10px 40px rgba(217,178,95,0.28))',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            +{fmt(Math.round(props.net * ease(frame, [S.hero[0] + 2, S.hero[0] + 140], EASE_CAM)))}
          </div>
          <div style={{marginTop: 6, fontSize: 46, letterSpacing: 18, fontWeight: 700, color: G.ink}}>PIPS</div>
          <div style={{marginTop: 26, display: 'flex', alignItems: 'center', gap: 16, opacity: ease(frame, [S.hero[0] + 90, S.hero[0] + 90 + UNIT])}}>
            <span style={{width: 60, height: 1.5, background: G.gold, opacity: 0.6}} />
            <span style={{fontSize: 26, color: G.inkDim, letterSpacing: 2}}>
              {totals.signals} SIGNALS · {props.days.length} TRADING DAYS
            </span>
            <span style={{width: 60, height: 1.5, background: G.gold, opacity: 0.6}} />
          </div>
          <div style={{marginTop: 40, maxWidth: 820, textAlign: 'center', fontSize: 34, lineHeight: 1.35, color: G.ink, fontWeight: 500, opacity: ease(frame, [S.hero[0] + 130, S.hero[0] + 130 + UNIT])}}>
            {props.lead}
          </div>
        </AbsoluteFill>
      )}

      {/* 3 — day by day, with a running total */}
      {s3.on && (
        <AbsoluteFill style={{opacity: s3.opacity}}>
          <div style={{position: 'absolute', top: SAFE.top + 110, left: 48, right: SAFE.right - 12, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
            <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 40, letterSpacing: 2, color: G.ink}}>DAILY PERFORMANCE</div>
            <div style={{fontSize: 22, color: G.inkDim, letterSpacing: 2}}>
              RUNNING{' '}
              <span style={{color: G.goldHi, fontWeight: 800, fontSize: 30, fontVariantNumeric: 'tabular-nums'}}>
                +
                {fmt(
                  Math.round(
                    props.days.reduce((acc, d, k) => {
                      const t0 = S.days[0] + 30 + k * 110;
                      return acc + d.pips * ease(frame, [t0 + 20, t0 + 80], EASE_CAM);
                    }, 0),
                  ),
                )}
              </span>
            </div>
          </div>
          {props.days.map((d, k) => {
            const t0 = S.days[0] + 30 + k * 110;
            const inT = ease(frame, [t0, t0 + UNIT]);
            const bar = ease(frame, [t0 + 20, t0 + 80], EASE_CAM);
            const top = SAFE.top + 180 + k * 196;
            return (
              <div
                key={d.day}
                style={{
                  position: 'absolute',
                  top,
                  left: 40,
                  right: SAFE.right - 10,
                  height: 176,
                  padding: '20px 28px',
                  borderRadius: 20,
                  background: 'linear-gradient(180deg, rgba(30,24,15,0.92) 0%, rgba(15,12,8,0.92) 100%)',
                  border: '1px solid rgba(217,178,95,0.26)',
                  boxShadow: '0 16px 44px rgba(0,0,0,0.45)',
                  opacity: inT,
                  transform: `translateY(${30 * (1 - inT)}px)`,
                }}
              >
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
                  <div>
                    <span style={{fontFamily: SERIF, fontWeight: 700, fontSize: 36, letterSpacing: 2, color: G.ink}}>{d.day.toUpperCase()}</span>
                    <span style={{marginLeft: 14, fontSize: 20, color: G.inkFaint, letterSpacing: 2}}>{d.date}</span>
                  </div>
                  <div style={{fontSize: 46, fontWeight: 800, color: G.goldHi, fontVariantNumeric: 'tabular-nums'}}>
                    +{fmt(Math.round(d.pips * bar))}
                    <span style={{fontSize: 22, marginLeft: 8, color: G.gold, letterSpacing: 3}}>PIPS</span>
                  </div>
                </div>
                <div style={{marginTop: 14, height: 8, borderRadius: 4, background: 'rgba(246,241,231,0.08)', overflow: 'hidden'}}>
                  <div style={{width: `${(100 * d.pips * bar) / maxPips}%`, height: '100%', borderRadius: 4, background: `linear-gradient(90deg, ${G.goldDeep}, ${G.goldHi})`}} />
                </div>
                <div style={{marginTop: 16, display: 'flex', gap: 28, fontSize: 27, fontWeight: 600, color: G.inkDim}}>
                  <span>
                    <b style={{color: G.ink}}>{d.signals}</b> signals
                  </span>
                  <span>
                    <b style={{color: G.up}}>{d.tp}</b> TP
                  </span>
                  <span>
                    <b style={{color: d.sl ? G.down : G.inkDim}}>{d.sl}</b> SL
                  </span>
                  <span>
                    <b style={{color: G.ink}}>{d.cancel}</b> cancel
                  </span>
                </div>
              </div>
            );
          })}
        </AbsoluteFill>
      )}

      {/* 4 — weekly totals */}
      {s4.on && (
        <AbsoluteFill style={{opacity: s4.opacity, transform: `scale(${s4.scale})`}}>
          <div style={{position: 'absolute', top: SAFE.top + 150, left: 0, right: 0, textAlign: 'center', fontFamily: SERIF, fontWeight: 700, fontSize: 46, letterSpacing: 3, color: G.ink}}>
            WEEKLY TOTALS
          </div>
          {[
            {n: totals.signals, label: 'SIGNALS EXECUTED', color: G.goldHi},
            {n: totals.tp, label: 'TAKE-PROFITS SECURED', color: G.up},
            {n: totals.sl, label: 'STOP-LOSSES TRIGGERED', color: G.down},
            {n: totals.cancel, label: 'CANCELLED', color: G.inkDim},
          ].map((t, k) => {
            const t0 = S.totals[0] + 30 + k * 18;
            const inT = ease(frame, [t0, t0 + UNIT]);
            const x = 40 + (k % 2) * 466;
            const y = SAFE.top + 260 + Math.floor(k / 2) * 330;
            return (
              <div
                key={t.label}
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  width: 444,
                  height: 300,
                  borderRadius: 24,
                  background: 'linear-gradient(180deg, rgba(30,24,15,0.92), rgba(15,12,8,0.92))',
                  border: '1px solid rgba(217,178,95,0.26)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: inT,
                  transform: `translateY(${26 * (1 - inT)}px)`,
                }}
              >
                <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 130, lineHeight: 1, color: t.color, fontVariantNumeric: 'tabular-nums'}}>
                  {Math.round(t.n * ease(frame, [t0 + 10, t0 + 90], EASE_CAM))}
                </div>
                <div style={{marginTop: 16, fontSize: 21, letterSpacing: 3.5, fontWeight: 700, color: G.inkDim, textAlign: 'center', padding: '0 20px'}}>{t.label}</div>
              </div>
            );
          })}
          {(() => {
            const w = ease(frame, [S.totals[0] + 120, S.totals[0] + 200], EASE_CAM);
            const all = totals.tp + totals.sl + totals.cancel;
            return (
              <div style={{position: 'absolute', top: SAFE.top + 960, left: 40, right: SAFE.right - 10}}>
                <div style={{display: 'flex', height: 14, borderRadius: 7, overflow: 'hidden', background: 'rgba(246,241,231,0.06)'}}>
                  <div style={{width: `${(100 * totals.tp * w) / all}%`, background: G.up}} />
                  <div style={{width: `${(100 * totals.sl * w) / all}%`, background: G.down}} />
                  <div style={{width: `${(100 * totals.cancel * w) / all}%`, background: G.inkFaint}} />
                </div>
                <div style={{marginTop: 14, display: 'flex', justifyContent: 'space-between', fontSize: 22, color: G.inkDim, letterSpacing: 1.5, opacity: w}}>
                  <span>
                    <b style={{color: G.up}}>{totals.tp}</b> TP · <b style={{color: G.down}}>{totals.sl}</b> SL · <b style={{color: G.ink}}>{totals.cancel}</b> cancel
                  </span>
                  <span>
                    NET <b style={{color: G.goldHi}}>+{fmt(props.net)} PIPS</b>
                  </span>
                </div>
              </div>
            );
          })()}
        </AbsoluteFill>
      )}

      {/* 5 — the three words, then the call to action */}
      {s5.on && (
        <AbsoluteFill style={{opacity: s5.opacity, alignItems: 'center', justifyContent: 'center', paddingBottom: 160}}>
          {props.words.map((w, k) => {
            const t0 = S.close[0] + 20 + k * 26;
            const inT = ease(frame, [t0, t0 + UNIT]);
            return (
              <React.Fragment key={w}>
                {k > 0 && <div style={{width: 46 * inT, height: 1.5, background: G.gold, opacity: 0.6, margin: '22px 0'}} />}
                <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 70, letterSpacing: 6, color: k === 1 ? G.goldHi : G.ink, opacity: inT, transform: `translateY(${22 * (1 - inT)}px)`}}>
                  {w.toUpperCase()}
                </div>
              </React.Fragment>
            );
          })}
          <div style={{marginTop: 70, display: 'flex', alignItems: 'center', gap: 22, opacity: ease(frame, [S.close[0] + 120, S.close[0] + 120 + UNIT])}}>
            <Img src={staticFile('brand/ggi-mark.png')} style={{width: 92, height: 92, borderRadius: 46, boxShadow: '0 0 0 1.5px rgba(217,178,95,0.6), 0 10px 40px rgba(217,178,95,0.3)'}} />
            <div
              style={{
                padding: '20px 34px',
                borderRadius: 999,
                background: `linear-gradient(90deg, ${G.goldDeep}, ${G.gold} 50%, ${G.goldHi})`,
                color: '#120d06',
                fontSize: 30,
                fontWeight: 800,
                letterSpacing: 1.5,
              }}
            >
              {props.cta}
            </div>
          </div>
        </AbsoluteFill>
      )}

      <div style={{position: 'absolute', bottom: 22, left: 40, right: 40, textAlign: 'center', fontSize: 18, color: 'rgba(246,241,231,0.30)', letterSpacing: 0.5}}>
        {props.note}
      </div>

      {props.nhac ? (
        <Audio
          src={staticFile('audio/nhac/' + props.nhac)}
          volume={(f) => interpolate(f, [0, 20, WDURATION - 90, WDURATION - 2], [0, 0.9, 0.9, 0], clamp)}
        />
      ) : null}
      <Sequence from={S.hero[0] + 20}>
        <Audio src={staticFile('audio/whoosh.wav')} volume={0.35} />
      </Sequence>
      <Sequence from={S.hero[0] + 140}>
        <Audio src={staticFile('audio/thud.wav')} volume={0.5} />
      </Sequence>
      {props.days.map((_, k) => (
        <Sequence key={k} from={S.days[0] + 30 + k * 110}>
          <Audio src={staticFile('audio/tick.wav')} volume={0.35} />
        </Sequence>
      ))}
      <Sequence from={S.totals[0] + 30}>
        <Audio src={staticFile('audio/whoosh.wav')} volume={0.35} />
      </Sequence>
      <Sequence from={S.close[0] + 120}>
        <Audio src={staticFile('audio/win.wav')} volume={0.45} />
      </Sequence>
    </AbsoluteFill>
  );
};
