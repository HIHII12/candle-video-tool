import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {EASE_CAM, EASE_IN, EASE_OUT, G, SANS, SERIF, UNIT, clamp} from '../GoldInsight/theme';
import {Bokeh, Flare, Flash, GodRays, Shockwave, Sparks, metal} from './fx';

/**
 * Global Gold Insights — weekly results recap (Telegram cut, full frame).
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
  quote: string;
  inside: string;
  outside: string;
  cta: string;
  ctaSub: string;
  note?: string;
  nhac?: string | null;
};

export const WDURATION = 2040; // 34 s
const S = {
  logo: [0, 190],
  hero: [190, 480],
  days: [480, 1140],
  totals: [1140, 1440],
  words: [1440, 1660],
  close: [1660, WDURATION],
} as const;
const CUTS = [S.hero[0], S.days[0], S.totals[0], S.words[0], S.close[0]];

const ease = (f: number, r: readonly [number, number], fn = EASE_IN) => interpolate(f, r, [0, 1], {...clamp, easing: fn});
const fmt = (n: number) => n.toLocaleString('en-US');

/**
 * Push-through transition: the outgoing scene rushes past the lens (scale up,
 * blur, fade) while the incoming one arrives from depth (scale up from 0.86,
 * de-blurs). The cut itself is hidden under a flash and a flare sweep.
 */
const Scene: React.FC<{frame: number; range: readonly [number, number]; last?: boolean; children: React.ReactNode}> = ({frame, range: [a, b], last, children}) => {
  if (frame < a - 2 || frame >= b + 2) return null;
  const i = ease(frame, [a, a + 26]);
  const o = last ? 0 : ease(frame, [b - 18, b], EASE_OUT);
  const scale = (0.86 + 0.14 * i) * (1 + 0.24 * o) * (1 + 0.025 * ease(frame, [a, b], EASE_CAM));
  const blur = 14 * (1 - i) + 18 * o;
  return (
    <AbsoluteFill style={{opacity: i * (1 - o), transform: `scale(${scale})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined}}>
      {children}
    </AbsoluteFill>
  );
};

const Card: React.CSSProperties = {
  borderRadius: 26,
  background: 'linear-gradient(160deg, rgba(58,42,20,0.92) 0%, rgba(24,17,9,0.94) 55%, rgba(40,28,12,0.92) 100%)',
  border: '1.5px solid rgba(243,207,122,0.45)',
  boxShadow: '0 24px 60px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,236,190,0.18), 0 0 40px rgba(217,178,95,0.12)',
};

/** A light band that crosses an element once, starting at `at`. */
const Sweep: React.FC<{frame: number; at: number; dur?: number}> = ({frame, at, dur = 40}) => {
  const p = ease(frame, [at, at + dur], EASE_CAM);
  if (p <= 0 || p >= 1) return null;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: 'inherit',
        pointerEvents: 'none',
        mixBlendMode: 'screen',
        background: `linear-gradient(105deg, transparent ${-30 + 160 * p}%, rgba(255,240,200,0.45) ${-18 + 160 * p}%, transparent ${-6 + 160 * p}%)`,
      }}
    />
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
  const land = S.hero[0] + 130; // the net figure finishes counting
  const header = ease(frame, [S.hero[0] + 10, S.hero[0] + 10 + UNIT]) * (1 - ease(frame, [S.words[0] - 18, S.words[0]], EASE_OUT));
  const raysStrength = 0.7 + 0.5 * (frame < S.hero[1] || frame >= S.words[0] ? 1 : 0.4);

  return (
    <AbsoluteFill style={{background: '#0c0805', fontFamily: SANS, overflow: 'hidden'}}>
      {/* warm, lit stage: brighter than the breakdowns — this is a celebration */}
      <AbsoluteFill
        style={{
          background: [
            `radial-gradient(ellipse 85% 45% at ${50 + 6 * Math.sin(frame / 260)}% 44%, rgba(255,196,96,0.30) 0%, rgba(214,150,60,0.10) 45%, transparent 75%)`,
            'radial-gradient(ellipse 120% 40% at 50% 104%, rgba(214,150,60,0.30) 0%, transparent 70%)',
            'linear-gradient(180deg, #1e150a 0%, #0f0a06 45%, #1a1209 100%)',
          ].join(','),
        }}
      />
      <GodRays frame={frame} strength={raysStrength} />
      <Bokeh frame={frame} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 60% at 50% 50%, transparent 55%, rgba(0,0,0,0.55) 100%)'}} />

      {header > 0 && (
        <div style={{position: 'absolute', top: 96, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 20, opacity: header}}>
          <Img src={staticFile('brand/ggi-mark.png')} style={{width: 78, height: 78, borderRadius: 39, boxShadow: '0 0 0 2px rgba(243,207,122,0.7), 0 0 30px rgba(255,200,110,0.45)'}} />
          <div>
            <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 38, letterSpacing: 3, lineHeight: 1, ...metal(frame, 0.6)}}>GLOBAL GOLD INSIGHTS</div>
            <div style={{marginTop: 8, fontSize: 19, letterSpacing: 6, color: 'rgba(255,240,210,0.75)', fontWeight: 600}}>PRIVATE WEEKLY SUMMARY · {props.week}</div>
          </div>
        </div>
      )}

      {/* 1 — logo reveal */}
      <Scene frame={frame} range={S.logo}>
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 60}}>
          <div style={{position: 'relative', width: 700, height: 700, transform: `scale(${0.9 + 0.1 * ease(frame, [0, 170], EASE_CAM)})`, filter: `drop-shadow(0 0 ${30 + 30 * ease(frame, [50, 90])}px rgba(255,200,110,0.35))`}}>
            <Img
              src={staticFile('brand/ggi-logo-emboss.png')}
              style={{width: 700, height: 700, WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 34%, transparent 64%)', maskImage: 'radial-gradient(circle at 50% 50%, #000 34%, transparent 64%)', filter: `brightness(${1.05 + 0.35 * ease(frame, [40, 80]) * (1 - ease(frame, [80, 140]))})`}}
            />
            <div style={{position: 'absolute', inset: 0, mixBlendMode: 'screen', background: `linear-gradient(115deg, transparent ${-30 + 170 * ease(frame, [20, 110], EASE_CAM)}%, rgba(255,240,200,0.7) ${-20 + 170 * ease(frame, [20, 110], EASE_CAM)}%, transparent ${-10 + 170 * ease(frame, [20, 110], EASE_CAM)}%)`, WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 40%, transparent 62%)', maskImage: 'radial-gradient(circle at 50% 50%, #000 40%, transparent 62%)'}} />
          </div>
          <div style={{marginTop: -20, textAlign: 'center', opacity: ease(frame, [60, 60 + UNIT]), transform: `translateY(${24 * (1 - ease(frame, [60, 60 + UNIT]))}px)`}}>
            <div style={{fontSize: 36, letterSpacing: 12, fontWeight: 800, ...metal(frame, 1.4)}}>PRIVATE WEEKLY SUMMARY</div>
            <div style={{marginTop: 16, fontFamily: SERIF, fontWeight: 700, fontSize: 44, letterSpacing: 4, color: G.ink, textShadow: '0 0 24px rgba(255,200,110,0.45)'}}>{props.week}</div>
          </div>
        </AbsoluteFill>
      </Scene>
      <Flare x={interpolate(frame, [30, 110], [140, 940], clamp)} y={700} intensity={interpolate(frame, [30, 60, 90, 120], [0, 1, 1, 0], clamp)} />

      {/* 2 — the headline number */}
      <Scene frame={frame} range={S.hero}>
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 40}}>
          <div style={{fontSize: 34, letterSpacing: 16, fontWeight: 800, ...metal(frame, 1.2)}}>NET PROFIT</div>
          <div
            style={{
              marginTop: 8,
              fontFamily: SERIF,
              fontWeight: 700,
              fontSize: 250,
              lineHeight: 1,
              letterSpacing: 2,
              fontVariantNumeric: 'tabular-nums',
              transform: `scale(${1 + 0.07 * interpolate(frame, [land, land + 8, land + 30], [0, 1, 0], clamp)})`,
              filter: `drop-shadow(0 0 ${24 + 50 * interpolate(frame, [land, land + 6, land + 40], [0, 1, 0], clamp)}px rgba(255,200,110,0.55))`,
              ...metal(frame, 1.6, 40),
            }}
          >
            +{fmt(Math.round(props.net * ease(frame, [S.hero[0] + 4, land], EASE_CAM)))}
          </div>
          <div style={{marginTop: 4, fontSize: 60, letterSpacing: 26, fontWeight: 800, color: '#fff7e6', textShadow: '0 0 30px rgba(255,210,130,0.6)'}}>PIPS</div>
          <div style={{marginTop: 34, display: 'flex', alignItems: 'center', gap: 18, opacity: ease(frame, [land, land + UNIT])}}>
            <span style={{width: 80, height: 2, background: 'linear-gradient(90deg, transparent, #f4cf7a)'}} />
            <span style={{fontSize: 30, color: '#fff1d0', letterSpacing: 3, fontWeight: 700}}>
              {totals.signals} SIGNALS · {props.days.length} TRADING DAYS
            </span>
            <span style={{width: 80, height: 2, background: 'linear-gradient(90deg, #f4cf7a, transparent)'}} />
          </div>
          <div style={{marginTop: 46, maxWidth: 900, textAlign: 'center', fontSize: 40, lineHeight: 1.35, color: '#fff7e6', fontWeight: 600, textShadow: '0 2px 20px rgba(0,0,0,0.6)', opacity: ease(frame, [land + 30, land + 30 + UNIT]), transform: `translateY(${20 * (1 - ease(frame, [land + 30, land + 30 + UNIT]))}px)`}}>
            {props.lead}
          </div>
        </AbsoluteFill>
      </Scene>
      <Shockwave frame={frame} at={land} x={540} y={800} max={560} />
      <Sparks frame={frame} at={land} x={540} y={800} count={60} spread={560} />
      <Flare x={540} y={800} intensity={interpolate(frame, [land - 2, land + 4, land + 50], [0, 1.1, 0], clamp)} width={1900} />

      {/* 3 — day by day, with a running total */}
      <Scene frame={frame} range={S.days}>
        <div style={{position: 'absolute', top: 236, left: 48, right: 48, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
          <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 50, letterSpacing: 2, ...metal(frame, 0.8)}}>DAILY PERFORMANCE</div>
          <div style={{fontSize: 24, color: 'rgba(255,240,210,0.8)', letterSpacing: 2, fontWeight: 700}}>
            TOTAL{' '}
            <span style={{fontWeight: 800, fontSize: 40, fontVariantNumeric: 'tabular-nums', ...metal(frame, 1.5)}}>
              +
              {fmt(
                Math.round(
                  props.days.reduce((acc, d, k) => {
                    const t0 = S.days[0] + 40 + k * 112;
                    return acc + d.pips * ease(frame, [t0 + 22, t0 + 82], EASE_CAM);
                  }, 0),
                ),
              )}
            </span>
          </div>
        </div>
        <div style={{position: 'absolute', inset: 0, perspective: 1600}}>
          {props.days.map((d, k) => {
            const t0 = S.days[0] + 40 + k * 112;
            const inT = ease(frame, [t0, t0 + 30]);
            const bar = ease(frame, [t0 + 22, t0 + 82], EASE_CAM);
            const top = 330 + k * 254;
            const tipX = (100 * d.pips * bar) / maxPips;
            return (
              <div
                key={d.day}
                style={{
                  ...Card,
                  position: 'absolute',
                  top,
                  left: 40,
                  right: 40,
                  height: 230,
                  padding: '26px 34px',
                  opacity: inT,
                  transformOrigin: '50% 0%',
                  transform: `rotateX(${(1 - inT) * 75}deg) translateY(${(1 - inT) * 40}px)`,
                  overflow: 'hidden',
                }}
              >
                <Sweep frame={frame} at={t0 + 26} />
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
                  <div>
                    <span style={{fontFamily: SERIF, fontWeight: 700, fontSize: 44, letterSpacing: 2, color: '#fff7e6'}}>{d.day.toUpperCase()}</span>
                    <span style={{marginLeft: 16, fontSize: 22, color: 'rgba(255,240,210,0.6)', letterSpacing: 3, fontWeight: 600}}>{d.date}</span>
                  </div>
                  <div style={{fontSize: 58, fontWeight: 800, fontVariantNumeric: 'tabular-nums', ...metal(frame, 1.3, k * 40)}}>
                    +{fmt(Math.round(d.pips * bar))}
                    <span style={{fontSize: 26, marginLeft: 10, letterSpacing: 4}}>PIPS</span>
                  </div>
                </div>
                <div style={{position: 'relative', marginTop: 18, height: 12, borderRadius: 6, background: 'rgba(255,240,210,0.10)'}}>
                  <div style={{width: `${tipX}%`, height: '100%', borderRadius: 6, background: 'linear-gradient(90deg, #8a5b16, #f4cf7a 70%, #fff1c4)', boxShadow: '0 0 18px rgba(255,200,110,0.6)'}} />
                  {bar > 0.02 && bar < 0.999 && (
                    <div style={{position: 'absolute', left: `calc(${tipX}% - 18px)`, top: -12, width: 36, height: 36, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,240,1) 0%, rgba(255,210,130,0.6) 35%, transparent 70%)'}} />
                  )}
                </div>
                <div style={{marginTop: 22, display: 'flex', gap: 30, fontSize: 30, fontWeight: 600, color: 'rgba(255,240,210,0.78)'}}>
                  <span>
                    <b style={{color: '#fff7e6'}}>{d.signals}</b> signals
                  </span>
                  <span>
                    <b style={{color: '#4fe0a2'}}>{d.tp}</b> TP
                  </span>
                  <span>
                    <b style={{color: d.sl ? '#ff6b61' : 'rgba(255,240,210,0.78)'}}>{d.sl}</b> SL
                  </span>
                  <span>
                    <b style={{color: '#fff7e6'}}>{d.cancel}</b> cancel
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </Scene>

      {/* 4 — weekly totals */}
      <Scene frame={frame} range={S.totals}>
        <div style={{position: 'absolute', top: 260, left: 0, right: 0, textAlign: 'center', fontFamily: SERIF, fontWeight: 700, fontSize: 60, letterSpacing: 4, ...metal(frame, 0.9)}}>WEEKLY TOTALS</div>
        <div style={{position: 'absolute', inset: 0, perspective: 1600}}>
          {[
            {n: totals.signals, label: 'SIGNALS EXECUTED', color: null},
            {n: totals.tp, label: 'TAKE-PROFITS SECURED', color: '#4fe0a2'},
            {n: totals.sl, label: 'STOP-LOSSES', color: '#ff6b61'},
            {n: totals.cancel, label: 'CANCELLED', color: '#e8dcc4'},
          ].map((t, k) => {
            const t0 = S.totals[0] + 34 + k * 16;
            const inT = ease(frame, [t0, t0 + 30]);
            const x = 40 + (k % 2) * 510;
            const y = 400 + Math.floor(k / 2) * 400;
            return (
              <div
                key={t.label}
                style={{
                  ...Card,
                  position: 'absolute',
                  left: x,
                  top: y,
                  width: 490,
                  height: 370,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: inT,
                  transform: `rotateY(${(1 - inT) * (k % 2 ? -70 : 70)}deg)`,
                  overflow: 'hidden',
                }}
              >
                <Sweep frame={frame} at={t0 + 40} />
                <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 170, lineHeight: 1, fontVariantNumeric: 'tabular-nums', ...(t.color ? {color: t.color, textShadow: `0 0 30px ${t.color}55`} : metal(frame, 1.4))}}>
                  {Math.round(t.n * ease(frame, [t0 + 10, t0 + 90], EASE_CAM))}
                </div>
                <div style={{marginTop: 20, fontSize: 26, letterSpacing: 4, fontWeight: 800, color: 'rgba(255,240,210,0.85)', textAlign: 'center'}}>{t.label}</div>
              </div>
            );
          })}
        </div>
        {(() => {
          const w = ease(frame, [S.totals[0] + 120, S.totals[0] + 200], EASE_CAM);
          const all = totals.tp + totals.sl + totals.cancel;
          return (
            <div style={{position: 'absolute', top: 1240, left: 40, right: 40}}>
              <div style={{display: 'flex', height: 18, borderRadius: 9, overflow: 'hidden', background: 'rgba(255,240,210,0.08)', boxShadow: '0 0 24px rgba(79,224,162,0.25)'}}>
                <div style={{width: `${(100 * totals.tp * w) / all}%`, background: 'linear-gradient(90deg,#1f9e6a,#4fe0a2)'}} />
                <div style={{width: `${(100 * totals.sl * w) / all}%`, background: '#ff6b61'}} />
                <div style={{width: `${(100 * totals.cancel * w) / all}%`, background: '#cfc3ab'}} />
              </div>
              <div style={{marginTop: 22, textAlign: 'center', fontSize: 40, fontWeight: 800, letterSpacing: 2, opacity: w, ...metal(frame, 1.2)}}>NET +{fmt(props.net)} PIPS</div>
            </div>
          );
        })()}
      </Scene>

      {/* 5 — the three words */}
      <Scene frame={frame} range={S.words}>
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
          {props.words.map((w, k) => {
            const t0 = S.words[0] + 16 + k * 30;
            const inT = ease(frame, [t0, t0 + UNIT]);
            return (
              <React.Fragment key={w}>
                {k > 0 && <div style={{width: 70 * inT, height: 2, background: 'linear-gradient(90deg, transparent, #f4cf7a, transparent)', margin: '30px 0'}} />}
                <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 92, letterSpacing: 8, opacity: inT, transform: `translateY(${26 * (1 - inT)}px) scale(${0.94 + 0.06 * inT})`, filter: 'drop-shadow(0 0 24px rgba(255,200,110,0.45))', ...metal(frame, 1.6, k * 60)}}>
                  {w.toUpperCase()}
                </div>
              </React.Fragment>
            );
          })}
        </AbsoluteFill>
      </Scene>
      {props.words.map((_, k) => {
        const t0 = S.words[0] + 16 + k * 30;
        const yy = 960 + (k - 1) * 172;
        return <Flare key={k} x={interpolate(frame, [t0, t0 + 40], [100, 980], clamp)} y={yy} intensity={interpolate(frame, [t0, t0 + 10, t0 + 30, t0 + 44], [0, 0.85, 0.85, 0], clamp)} width={1200} />;
      })}

      {/* 6 — the close: the group's own words, then the call to action */}
      <Scene frame={frame} range={S.close} last>
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: '0 70px'}}>
          <Img src={staticFile('brand/ggi-mark.png')} style={{width: 150, height: 150, borderRadius: 75, boxShadow: '0 0 0 2px rgba(243,207,122,0.75), 0 0 60px rgba(255,200,110,0.5)', opacity: ease(frame, [S.close[0] + 6, S.close[0] + 6 + UNIT])}} />
          <div style={{marginTop: 46, textAlign: 'center', fontSize: 46, lineHeight: 1.32, fontWeight: 600, color: '#fff7e6', textShadow: '0 2px 24px rgba(0,0,0,0.6)', opacity: ease(frame, [S.close[0] + 20, S.close[0] + 20 + UNIT])}}>
            {props.quote.split('**').map((p, i) => (i % 2 ? <span key={i} style={{fontWeight: 800, ...metal(frame, 1.4)}}>{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>))}
          </div>
          {[
            {tag: 'TO THOSE INSIDE', text: props.inside, at: S.close[0] + 90},
            {tag: 'TO THOSE OUTSIDE', text: props.outside, at: S.close[0] + 150},
          ].map((r) => {
            const inT = ease(frame, [r.at, r.at + UNIT]);
            return (
              <div key={r.tag} style={{...Card, marginTop: 34, width: '100%', padding: '26px 34px', opacity: inT, transform: `translateX(${(1 - inT) * 60}px)`, position: 'relative', overflow: 'hidden'}}>
                <Sweep frame={frame} at={r.at + 20} />
                <div style={{fontSize: 24, letterSpacing: 6, fontWeight: 800, ...metal(frame, 1.2)}}>{r.tag}</div>
                <div style={{marginTop: 10, fontSize: 36, lineHeight: 1.3, fontWeight: 600, color: '#fff7e6'}}>{r.text}</div>
              </div>
            );
          })}
          {(() => {
            const at = S.close[0] + 220;
            const inT = ease(frame, [at, at + UNIT]);
            const pulse = 0.5 + 0.5 * Math.sin((frame - at) / 9);
            return (
              <div style={{marginTop: 52, textAlign: 'center', opacity: inT, transform: `scale(${0.9 + 0.1 * inT})`}}>
                <div
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    display: 'inline-block',
                    padding: '30px 64px',
                    borderRadius: 999,
                    background: 'linear-gradient(180deg, #fff1c4 0%, #f4cf7a 35%, #c9952f 70%, #f0c86c 100%)',
                    color: '#1a1004',
                    fontSize: 46,
                    fontWeight: 900,
                    letterSpacing: 3,
                    boxShadow: `0 0 ${30 + 40 * pulse}px rgba(255,200,110,${0.45 + 0.35 * pulse}), 0 18px 40px rgba(0,0,0,0.5)`,
                  }}
                >
                  <Sweep frame={frame} at={at + 20 + 60 * Math.floor(Math.max(0, frame - at - 20) / 60)} dur={36} />
                  {props.cta}
                </div>
                <div style={{marginTop: 22, fontSize: 30, color: 'rgba(255,240,210,0.85)', letterSpacing: 1.5, fontWeight: 600}}>{props.ctaSub}</div>
              </div>
            );
          })()}
        </AbsoluteFill>
      </Scene>
      <Sparks frame={frame} at={S.close[0] + 226} x={540} y={1500} count={40} spread={420} />

      {/* cuts: flash + flare sweep hide every scene change */}
      {CUTS.map((c) => (
        <React.Fragment key={c}>
          <Flash frame={frame} at={c} />
          <Flare x={interpolate(frame, [c - 14, c + 20], [-200, 1280], clamp)} y={940} intensity={interpolate(frame, [c - 14, c - 4, c + 10, c + 20], [0, 1, 1, 0], clamp)} width={1700} />
        </React.Fragment>
      ))}

      {props.note ? (
        <div style={{position: 'absolute', bottom: 22, left: 40, right: 40, textAlign: 'center', fontSize: 18, color: 'rgba(246,241,231,0.30)'}}>{props.note}</div>
      ) : null}

      {props.nhac ? (
        <Audio src={staticFile('audio/nhac/' + props.nhac)} volume={(f) => interpolate(f, [0, 20, WDURATION - 90, WDURATION - 2], [0, 0.9, 0.9, 0], clamp)} />
      ) : null}
      {CUTS.map((c) => (
        <Sequence key={c} from={c - 12}>
          <Audio src={staticFile('audio/whoosh.wav')} volume={0.4} />
        </Sequence>
      ))}
      <Sequence from={land}>
        <Audio src={staticFile('audio/thud.wav')} volume={0.6} />
      </Sequence>
      {props.days.map((_, k) => (
        <Sequence key={k} from={S.days[0] + 40 + k * 112}>
          <Audio src={staticFile('audio/tick.wav')} volume={0.35} />
        </Sequence>
      ))}
      <Sequence from={S.close[0] + 220}>
        <Audio src={staticFile('audio/win.wav')} volume={0.5} />
      </Sequence>
    </AbsoluteFill>
  );
};

