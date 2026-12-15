import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {EASE_CAM, EASE_IN, EASE_OUT, SANS, UNIT, clamp} from '../GoldInsight/theme';
import {Bokeh, Flash} from './fx';

/**
 * Global Gold Insights — weekly results recap, "proof" cut.
 *
 * Built to be checked, not just admired: each day shows the channel's own
 * posted signal log next to the number it adds up to. Numbers come only from
 * the props; the component refuses to render when the days do not add up to
 * the net, or when a day's signals do not equal TP + SL + cancel.
 */
export type Day = {day: string; date: string; pips: number; signals: number; tp: number; sl: number; cancel: number; shot?: string | null; ratio?: number};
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
  /** Brand: display name, round mark and full logo (paths under public/). */
  brand?: {name: string; mark: string; logo: string};
};

// Flat, warm, restrained: a finance product, not a slot machine.
const C = {
  gold: '#ffd27a',
  goldDim: 'rgba(255,214,140,0.92)',
  ink: '#ffffff',
  dim: 'rgba(255,248,235,0.88)',
  faint: 'rgba(255,248,235,0.66)',
  tp: '#43f0a4',
  sl: '#ff6b6b',
  // glass: lighter than the stage, so panels lift off it instead of sinking
  card: 'linear-gradient(160deg, rgba(255,236,200,0.16) 0%, rgba(255,220,160,0.07) 100%)',
  line: 'rgba(255,214,140,0.45)',
};
// readable on any part of the stage without looking outlined
const LIFT = '0 2px 18px rgba(0,0,0,0.45)';
const GLOW = '0 0 28px rgba(255,200,110,0.45), 0 2px 10px rgba(0,0,0,0.35)';

const DAY_LEN = 240;
const NOSHOT_LEN = 170;

const ease = (f: number, r: readonly [number, number], fn = EASE_IN) => interpolate(f, r, [0, 1], {...clamp, easing: fn});
const fmt = (n: number) => n.toLocaleString('en-US');

const timeline = (days: Day[]) => {
  const intro: [number, number] = [0, 160];
  const hero: [number, number] = [160, 420];
  let t = hero[1];
  const dayR = days.map((d) => {
    const r: [number, number] = [t, t + (d.shot ? DAY_LEN : NOSHOT_LEN)];
    t = r[1];
    return r;
  });
  const totals: [number, number] = [t, t + 280];
  const close: [number, number] = [totals[1], totals[1] + 380];
  return {intro, hero, dayR, totals, close, end: close[1]};
};

export const weeklyDuration = (p: WeeklyProps) => timeline(p.days).end;

/** Push transition: out-going scene drifts toward the lens, in-coming settles. */
const Scene: React.FC<{frame: number; range: readonly [number, number]; last?: boolean; children: React.ReactNode}> = ({frame, range: [a, b], last, children}) => {
  if (frame < a - 1 || frame >= b + 1) return null;
  const i = ease(frame, [a, a + 22]);
  const o = last ? 0 : ease(frame, [b - 14, b], EASE_OUT);
  const scale = (0.94 + 0.06 * i) * (1 + 0.08 * o);
  const blur = 8 * (1 - i) + 10 * o;
  return (
    <AbsoluteFill style={{opacity: i * (1 - o), transform: `scale(${scale})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined}}>
      {children}
    </AbsoluteFill>
  );
};

const Label: React.FC<{children: React.ReactNode; color?: string; size?: number}> = ({children, color = C.gold, size = 22}) => (
  <div style={{fontSize: size, letterSpacing: size * 0.22, fontWeight: 800, color, textTransform: 'uppercase', textShadow: LIFT}}>{children}</div>
);

/** An iPhone-like device with the channel's screenshot inside, scrolling slowly. */
const Phone: React.FC<{frame: number; at: number; len: number; src: string; ratio: number; width?: number}> = ({frame, at, len, src, ratio, width = 620}) => {
  const screenW = width - 28;
  const screenH = 1120;
  const t = frame - at;
  const scroll = ease(frame, [at + 40, at + len - 30], EASE_CAM);
  const imgH = screenW * ratio;
  const travel = Math.max(0, imgH - (screenH - 64));
  // handheld: two slow incommensurate sines, never perfectly still
  const rx = 3 + 1.2 * Math.sin(t / 47);
  const ry = -7 + 2.2 * Math.sin(t / 61 + 1);
  const ty = 6 * Math.sin(t / 53);
  return (
    <div style={{perspective: 1800}}>
      <div
        style={{
          width,
          height: screenH + 28,
          borderRadius: 74,
          padding: 14,
          background: 'linear-gradient(145deg, #3b3a3f 0%, #141417 40%, #2a292e 100%)',
          boxShadow: '0 50px 120px rgba(0,0,0,0.75), 0 0 0 2px #4b4a50, inset 0 0 0 2px #0a0a0c',
          transform: `rotateX(${rx}deg) rotateY(${ry}deg) translateY(${ty}px)`,
          position: 'relative',
        }}
      >
        <div style={{position: 'relative', width: screenW, height: screenH, borderRadius: 60, overflow: 'hidden', background: '#e9f2e4'}}>
          <Img src={staticFile(src)} style={{position: 'absolute', top: 64 - travel * scroll, left: 0, width: screenW, height: imgH}} />
          <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 64, background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 46px', fontSize: 24, fontWeight: 700, color: '#111'}}>
            <span>9:41</span>
            <span style={{fontSize: 20, letterSpacing: 2}}>5G</span>
          </div>
          <div style={{position: 'absolute', top: 14, left: screenW / 2 - 70, width: 140, height: 38, borderRadius: 20, background: '#000'}} />
          <div style={{position: 'absolute', inset: 0, background: `linear-gradient(${120 + 6 * Math.sin(t / 70)}deg, rgba(255,255,255,0) 30%, rgba(255,255,255,0.16) 42%, rgba(255,255,255,0) 52%)`, pointerEvents: 'none'}} />
        </div>
      </div>
    </div>
  );
};

const Stat: React.FC<{n: number; label: string; color: string}> = ({n, label, color}) => (
  <span style={{display: 'inline-flex', alignItems: 'baseline', gap: 8}}>
    <b style={{fontSize: 42, fontWeight: 800, color, fontVariantNumeric: 'tabular-nums', textShadow: LIFT}}>{n}</b>
    <span style={{fontSize: 26, letterSpacing: 2, fontWeight: 700, color: C.dim, textShadow: LIFT}}>{label}</span>
  </span>
);

export const WeeklyRecap: React.FC<WeeklyProps> = (props) => {
  const frame = useCurrentFrame();
  const brand = props.brand ?? {name: 'GLOBAL GOLD INSIGHTS', mark: 'brand/ggi-mark.png', logo: 'brand/ggi-logo-emboss.png'};
  const T = timeline(props.days);
  const totals = props.days.reduce(
    (t, d) => ({pips: t.pips + d.pips, signals: t.signals + d.signals, tp: t.tp + d.tp, sl: t.sl + d.sl, cancel: t.cancel + d.cancel}),
    {pips: 0, signals: 0, tp: 0, sl: 0, cancel: 0},
  );
  if (totals.pips !== props.net) throw new Error(`Net ${props.net} does not match the days (${totals.pips}).`);
  for (const d of props.days) {
    if (d.signals !== d.tp + d.sl + d.cancel) throw new Error(`${d.day}: ${d.signals} signals but ${d.tp}+${d.sl}+${d.cancel}.`);
  }
  const land = T.hero[0] + 130;
  const cuts = [T.hero[0], ...T.dayR.map((r) => r[0]), T.totals[0], T.close[0]];
  const header = ease(frame, [T.hero[0], T.hero[0] + UNIT]) * (1 - ease(frame, [T.close[0] - 14, T.close[0]], EASE_OUT));
  // the camera breathes for the whole piece: nothing is ever locked off
  const camX = 4 * Math.sin(frame / 97);
  const camY = 3 * Math.sin(frame / 83 + 2);

  return (
    <AbsoluteFill style={{background: '#241a0f', fontFamily: SANS, overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          background: [
            `radial-gradient(ellipse 95% 55% at ${50 + 5 * Math.sin(frame / 240)}% 40%, rgba(255,196,110,0.42) 0%, rgba(214,150,70,0.16) 50%, transparent 80%)`,
            'radial-gradient(ellipse 130% 50% at 50% 105%, rgba(214,150,70,0.38) 0%, transparent 72%)',
            'radial-gradient(ellipse 120% 40% at 50% -5%, rgba(255,214,150,0.22) 0%, transparent 70%)',
            'linear-gradient(180deg, #3a2a16 0%, #241a0f 45%, #33240f 100%)',
          ].join(','),
        }}
      />
      <div style={{position: 'absolute', inset: 0, opacity: 0.8}}>
        <Bokeh frame={frame} count={16} />
      </div>

      <AbsoluteFill style={{transform: `translate(${camX}px, ${camY}px)`}}>
        {header > 0 && (
          <div style={{position: 'absolute', top: 92, left: 56, right: 56, display: 'flex', alignItems: 'center', gap: 18, opacity: header}}>
            <Img src={staticFile(brand.mark)} style={{width: 76, height: 76, borderRadius: 38, boxShadow: `0 0 0 2px ${C.line}, 0 0 30px rgba(255,200,110,0.35)`}} />
            <div style={{flex: 1}}>
              <div style={{fontSize: 32, fontWeight: 900, letterSpacing: 4, color: C.ink, textShadow: LIFT}}>{brand.name.toUpperCase()}</div>
              <div style={{marginTop: 4, fontSize: 21, fontWeight: 700, letterSpacing: 4, color: C.goldDim, textShadow: LIFT}}>WEEKLY RESULTS · {props.week}</div>
            </div>
          </div>
        )}

        {/* 1 — open on the logo */}
        <Scene frame={frame} range={T.intro}>
          <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 80}}>
            <Img
              src={staticFile(brand.logo)}
              style={{width: 640, height: 640, WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 34%, transparent 64%)', maskImage: 'radial-gradient(circle at 50% 50%, #000 34%, transparent 64%)', transform: `scale(${0.95 + 0.05 * ease(frame, [0, 150], EASE_CAM)})`}}
            />
            <div style={{marginTop: -30, opacity: ease(frame, [40, 40 + UNIT]), textAlign: 'center'}}>
              <Label size={28}>Weekly results</Label>
              <div style={{marginTop: 12, fontSize: 48, fontWeight: 900, letterSpacing: 2, color: C.ink, textShadow: LIFT}}>{props.week}</div>
            </div>
          </AbsoluteFill>
        </Scene>

        {/* 2 — the headline number */}
        <Scene frame={frame} range={T.hero}>
          <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 60}}>
            <Label size={26}>Net profit this week</Label>
            <div style={{marginTop: 10, fontSize: 250, fontWeight: 900, letterSpacing: -8, lineHeight: 1, color: C.gold, fontVariantNumeric: 'tabular-nums', textShadow: `0 0 ${30 + 40 * interpolate(frame, [land, land + 6, land + 40], [0, 1, 0], clamp)}px rgba(255,190,90,0.6), 0 6px 24px rgba(0,0,0,0.4)`}}>
              +{fmt(Math.round(props.net * ease(frame, [T.hero[0] + 6, land], EASE_CAM)))}
            </div>
            <div style={{fontSize: 64, fontWeight: 900, letterSpacing: 22, color: C.ink, textShadow: LIFT}}>PIPS</div>
            <div style={{marginTop: 40, display: 'flex', gap: 34, opacity: ease(frame, [land, land + UNIT])}}>
              <Stat n={totals.signals} label="signals" color={C.ink} />
              <Stat n={totals.tp} label="TP" color={C.tp} />
              <Stat n={totals.sl} label="SL" color={C.sl} />
              <Stat n={totals.cancel} label="cancel" color={C.ink} />
            </div>
            <div style={{marginTop: 46, maxWidth: 880, textAlign: 'center', fontSize: 42, lineHeight: 1.4, fontWeight: 600, color: C.ink, textShadow: LIFT, opacity: ease(frame, [land + 30, land + 30 + UNIT])}}>
              {props.lead}
            </div>
          </AbsoluteFill>
        </Scene>

        {/* 3 — each day, with the channel's own post as proof */}
        {props.days.map((d, k) => {
          const r = T.dayR[k];
          const count = ease(frame, [r[0] + 20, r[0] + 120], EASE_CAM);
          const running = props.days.slice(0, k).reduce((a, x) => a + x.pips, 0) + d.pips * count;
          return (
            <Scene key={d.day} frame={frame} range={r}>
              <div style={{position: 'absolute', top: 210, left: 56, right: 56}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
                  <div>
                    <Label size={22}>
                      Day {k + 1} of {props.days.length} · {d.date}
                    </Label>
                    <div style={{marginTop: 6, fontSize: 76, fontWeight: 900, letterSpacing: -1, color: C.ink, textShadow: LIFT}}>{d.day}</div>
                  </div>
                  <div style={{textAlign: 'right'}}>
                    <div style={{fontSize: 108, fontWeight: 900, letterSpacing: -3, lineHeight: 1, color: C.gold, fontVariantNumeric: 'tabular-nums', textShadow: GLOW}}>+{fmt(Math.round(d.pips * count))}</div>
                    <div style={{fontSize: 26, fontWeight: 800, letterSpacing: 6, color: C.goldDim, textShadow: LIFT}}>PIPS</div>
                  </div>
                </div>
                <div style={{marginTop: 18, paddingTop: 18, borderTop: `1px solid ${C.line}`, display: 'flex', gap: 26}}>
                  <Stat n={d.signals} label="signals" color={C.ink} />
                  <Stat n={d.tp} label="TP" color={C.tp} />
                  <Stat n={d.sl} label="SL" color={d.sl ? C.sl : C.dim} />
                  <Stat n={d.cancel} label="cancel" color={C.ink} />
                </div>
                <div style={{marginTop: 12, fontSize: 27, fontWeight: 700, color: C.faint, letterSpacing: 1.5, fontVariantNumeric: 'tabular-nums', textShadow: LIFT}}>
                  Week so far: <span style={{color: C.gold}}>+{fmt(Math.round(running))} pips</span>
                </div>
              </div>
              {d.shot ? (
                <div style={{position: 'absolute', top: 560, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: ease(frame, [r[0] + 10, r[0] + 40]), transform: `translateY(${60 * (1 - ease(frame, [r[0] + 10, r[0] + 50]))}px)`}}>
                  <Phone frame={frame} at={r[0]} len={r[1] - r[0]} src={d.shot} ratio={d.ratio ?? 2.24} width={700} />
                </div>
              ) : (
                <div style={{position: 'absolute', top: 640, left: 56, right: 56, height: 700, borderRadius: 32, background: C.card, backdropFilter: 'blur(6px)', boxShadow: '0 20px 50px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,240,210,0.25)', border: `1px solid ${C.line}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 34}}>
                  {[
                    {n: d.tp, label: 'Take-profits', color: C.tp},
                    {n: d.sl, label: 'Stop-losses', color: d.sl ? C.sl : C.dim},
                    {n: d.cancel, label: 'Cancelled', color: C.ink},
                  ].map((s) => (
                    <div key={s.label} style={{display: 'flex', alignItems: 'baseline', gap: 22}}>
                      <span style={{fontSize: 120, fontWeight: 900, color: s.color, lineHeight: 1}}>{s.n}</span>
                      <span style={{fontSize: 34, fontWeight: 800, letterSpacing: 4, color: C.ink, textTransform: 'uppercase', textShadow: LIFT}}>{s.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </Scene>
          );
        })}

        {/* 4 — the week as a chart */}
        <Scene frame={frame} range={T.totals}>
          <div style={{position: 'absolute', top: 230, left: 56, right: 56}}>
            <Label size={24}>The week, day by day</Label>
            <div style={{marginTop: 8, fontSize: 84, fontWeight: 900, letterSpacing: -1, color: C.gold, textShadow: GLOW}}>+{fmt(props.net)} pips</div>
          </div>
          {(() => {
            const maxP = Math.max(...props.days.map((d) => d.pips));
            const base = 1240;
            const H = 620;
            const w = (1080 - 112) / props.days.length;
            return props.days.map((d, k) => {
              const g = ease(frame, [T.totals[0] + 30 + k * 12, T.totals[0] + 100 + k * 12], EASE_CAM);
              const h = (H * d.pips * g) / maxP;
              return (
                <div key={d.day} style={{position: 'absolute', left: 56 + k * w, width: w, top: base - h - 70, height: h + 70, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
                  <div style={{fontSize: 36, fontWeight: 900, color: C.ink, fontVariantNumeric: 'tabular-nums', opacity: g, textShadow: LIFT}}>+{fmt(Math.round(d.pips * g))}</div>
                  <div style={{marginTop: 14, width: w * 0.62, flex: 1, borderRadius: '14px 14px 4px 4px', background: 'linear-gradient(180deg, #f3d18e 0%, #b98a3a 100%)', boxShadow: '0 0 30px rgba(233,195,122,0.18)'}} />
                </div>
              );
            });
          })()}
          <div style={{position: 'absolute', top: 1252, left: 56, right: 56, display: 'flex', borderTop: `1px solid ${C.line}`, paddingTop: 16}}>
            {props.days.map((d) => (
              <div key={d.day} style={{flex: 1, textAlign: 'center', fontSize: 28, fontWeight: 800, letterSpacing: 3, color: C.dim, textShadow: LIFT}}>
                {d.day.slice(0, 3).toUpperCase()}
              </div>
            ))}
          </div>
          <div style={{position: 'absolute', top: 1380, left: 56, right: 56, padding: '30px 36px', borderRadius: 28, background: C.card, backdropFilter: 'blur(6px)', boxShadow: '0 20px 50px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,240,210,0.25)', border: `1px solid ${C.line}`, display: 'flex', justifyContent: 'space-between', opacity: ease(frame, [T.totals[0] + 130, T.totals[0] + 130 + UNIT])}}>
            <Stat n={totals.signals} label="signals" color={C.ink} />
            <Stat n={totals.tp} label="TP" color={C.tp} />
            <Stat n={totals.sl} label="SL" color={C.sl} />
            <Stat n={totals.cancel} label="cancel" color={C.ink} />
          </div>
        </Scene>

        {/* 5 — the close: the group's own words, then the call to action */}
        <Scene frame={frame} range={T.close} last>
          <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: '0 64px'}}>
            <Img src={staticFile(brand.mark)} style={{width: 180, height: 180, borderRadius: 90, boxShadow: `0 0 0 2px ${C.line}, 0 0 70px rgba(255,200,110,0.45)`, opacity: ease(frame, [T.close[0], T.close[0] + UNIT])}} />
            <div style={{marginTop: 40, display: 'flex', gap: 22, opacity: ease(frame, [T.close[0] + 10, T.close[0] + 10 + UNIT])}}>
              {props.words.map((w, k) => (
                <React.Fragment key={w}>
                  {k > 0 && <span style={{color: C.gold, fontSize: 30}}>·</span>}
                  <Label size={30} color={k === 1 ? C.gold : C.ink}>
                    {w}
                  </Label>
                </React.Fragment>
              ))}
            </div>
            <div style={{marginTop: 40, textAlign: 'center', fontSize: 62, lineHeight: 1.22, fontWeight: 900, letterSpacing: -0.5, color: C.ink, textShadow: LIFT, opacity: ease(frame, [T.close[0] + 24, T.close[0] + 24 + UNIT])}}>
              {props.quote.split('**').map((p, i) => (i % 2 ? <span key={i} style={{color: C.gold, textShadow: GLOW}}>{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>))}
            </div>
            {[
              {tag: 'To those inside', text: props.inside, at: T.close[0] + 90},
              {tag: 'To those outside', text: props.outside, at: T.close[0] + 150},
            ].map((r) => {
              const inT = ease(frame, [r.at, r.at + UNIT]);
              return (
                <div key={r.tag} style={{marginTop: 34, width: '100%', padding: '32px 38px', borderRadius: 28, background: C.card, backdropFilter: 'blur(6px)', boxShadow: '0 20px 50px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,240,210,0.25)', border: `1px solid ${C.line}`, opacity: inT, transform: `translateY(${24 * (1 - inT)}px)`}}>
                  <Label size={24}>{r.tag}</Label>
                  <div style={{marginTop: 12, fontSize: 42, lineHeight: 1.3, fontWeight: 700, color: C.ink, textShadow: LIFT}}>{r.text}</div>
                </div>
              );
            })}
            {(() => {
              const at = T.close[0] + 220;
              const inT = ease(frame, [at, at + UNIT]);
              const pulse = 0.5 + 0.5 * Math.sin((frame - at) / 10);
              return (
                <div style={{marginTop: 48, textAlign: 'center', opacity: inT, transform: `translateY(${20 * (1 - inT)}px)`}}>
                  <div style={{display: 'inline-block', padding: '34px 84px', borderRadius: 999, background: 'linear-gradient(180deg, #ffe7ad 0%, #ffd27a 50%, #e9ad4e 100%)', color: '#1a1206', fontSize: 54, fontWeight: 900, letterSpacing: 2, boxShadow: `0 0 ${24 + 30 * pulse}px rgba(233,195,122,${0.3 + 0.3 * pulse}), 0 16px 40px rgba(0,0,0,0.5)`}}>
                    {props.cta}
                  </div>
                  <div style={{marginTop: 24, fontSize: 34, fontWeight: 700, color: C.ink, textShadow: LIFT}}>{props.ctaSub}</div>
                </div>
              );
            })()}
          </AbsoluteFill>
        </Scene>
      </AbsoluteFill>

      {/* soft flash on each cut, no lens-flare theatrics */}
      {cuts.map((c) => (
        <div key={c} style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.6}}>
          <Flash frame={frame} at={c} />
        </div>
      ))}

      {/* film grain + vignette: what separates footage from a render */}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: 0.05, mixBlendMode: 'overlay', pointerEvents: 'none'}}>
        <filter id="wgrain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={frame % 6} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width={1080} height={1920} filter="url(#wgrain)" />
      </svg>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 50%, transparent 62%, rgba(10,6,2,0.22) 100%)', pointerEvents: 'none'}} />

      {props.note ? <div style={{position: 'absolute', bottom: 22, left: 40, right: 40, textAlign: 'center', fontSize: 18, color: C.faint}}>{props.note}</div> : null}

      {props.nhac ? <Audio src={staticFile('audio/nhac/' + props.nhac)} volume={(f) => interpolate(f, [0, 20, T.end - 90, T.end - 2], [0, 0.85, 0.85, 0], clamp)} /> : null}
      {cuts.map((c) => (
        <Sequence key={c} from={Math.max(0, c - 10)}>
          <Audio src={staticFile('audio/whoosh.wav')} volume={0.3} />
        </Sequence>
      ))}
      <Sequence from={land}>
        <Audio src={staticFile('audio/thud.wav')} volume={0.5} />
      </Sequence>
      <Sequence from={T.close[0] + 220}>
        <Audio src={staticFile('audio/win.wav')} volume={0.45} />
      </Sequence>
    </AbsoluteFill>
  );
};
