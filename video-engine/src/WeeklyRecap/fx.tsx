import React from 'react';
import {interpolate} from 'remotion';
import {clamp} from '../GoldInsight/theme';

/**
 * Cinematic light: rays, anamorphic flares, bokeh, sparks, shockwaves, flash.
 * Everything is a pure function of the frame, so renders are deterministic.
 */

const rnd = (k: number) => {
  const s = Math.sin(k * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Volumetric rays fanning down from a point above the frame. */
export const GodRays: React.FC<{frame: number; x?: number; y?: number; strength?: number}> = ({frame, x = 540, y = -200, strength = 1}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      mixBlendMode: 'screen',
      opacity: 0.55 * strength,
      background: `conic-gradient(from ${160 + 6 * Math.sin(frame / 160)}deg at ${x}px ${y}px, transparent 0deg, rgba(255,214,140,0.22) 6deg, transparent 12deg, transparent 18deg, rgba(255,214,140,0.16) 23deg, transparent 30deg, rgba(255,224,170,0.26) 36deg, transparent 43deg, transparent 50deg, rgba(255,214,140,0.14) 55deg, transparent 62deg, transparent 360deg)`,
      WebkitMaskImage: `radial-gradient(ellipse 70% 75% at ${x}px ${y + 200}px, #000 10%, transparent 75%)`,
      maskImage: `radial-gradient(ellipse 70% 75% at ${x}px ${y + 200}px, #000 10%, transparent 75%)`,
      filter: 'blur(6px)',
    }}
  />
);

/** Soft out-of-focus gold discs drifting at three depths. */
export const Bokeh: React.FC<{frame: number; count?: number}> = ({frame, count = 26}) => (
  <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'screen'}}>
    {Array.from({length: count}, (_, k) => {
      const depth = rnd(k) ;
      const size = 18 + depth * 90;
      const x = rnd(k + 7) * 1080 + 40 * Math.sin(frame / (120 + k * 9) + k);
      const y = ((rnd(k + 3) * 2200 - frame * (0.2 + depth * 0.6)) % 2200 + 2200) % 2200 - 140;
      const tw = 0.6 + 0.4 * Math.sin(frame / 40 + k * 1.7);
      return (
        <div
          key={k}
          style={{
            position: 'absolute',
            left: x - size / 2,
            top: y - size / 2,
            width: size,
            height: size,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,226,160,0.55) 0%, rgba(255,200,110,0.18) 55%, transparent 72%)',
            opacity: (0.18 + 0.32 * (1 - depth)) * tw,
            filter: `blur(${1 + depth * 3}px)`,
          }}
        />
      );
    })}
  </div>
);

/** Anamorphic flare: a long horizontal streak and a hot core. (Ghost rings read as dirt on the lens.) */
export const Flare: React.FC<{x: number; y: number; intensity: number; width?: number}> = ({x, y, intensity, width = 1500}) => {
  if (intensity <= 0.01) return null;
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'screen', opacity: Math.min(1, intensity)}}>
      <div style={{position: 'absolute', left: x - width / 2, top: y - 3, width, height: 6, background: 'linear-gradient(90deg, transparent, rgba(255,200,120,0.6) 35%, rgba(255,250,230,1) 50%, rgba(255,200,120,0.6) 65%, transparent)', filter: 'blur(1.5px)'}} />
      <div style={{position: 'absolute', left: x - width / 2, top: y - 26, width, height: 52, background: 'linear-gradient(90deg, transparent, rgba(255,170,70,0.25) 40%, rgba(255,220,150,0.5) 50%, rgba(255,170,70,0.25) 60%, transparent)', filter: 'blur(14px)'}} />
      <div style={{position: 'absolute', left: x - 120, top: y - 120, width: 240, height: 240, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,240,0.95) 0%, rgba(255,210,130,0.45) 25%, transparent 65%)'}} />
    </div>
  );
};

/** A burst of sparks from a point, starting at `at`. */
export const Sparks: React.FC<{frame: number; at: number; x: number; y: number; count?: number; spread?: number}> = ({frame, at, x, y, count = 46, spread = 520}) => {
  const t = frame - at;
  if (t < 0 || t > 90) return null;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'screen'}}>
      {Array.from({length: count}, (_, k) => {
        const a = rnd(k + 11) * Math.PI * 2;
        const v = (0.35 + rnd(k + 5) * 0.65) * spread;
        const p = 1 - Math.pow(1 - Math.min(1, t / 70), 3);
        const px = x + Math.cos(a) * v * p;
        const py = y + Math.sin(a) * v * p * 0.8 + 140 * (t / 90) ** 2;
        const life = interpolate(t, [0, 8, 90], [0, 1, 0], clamp);
        const len = 10 * (1 - p) + 2;
        return (
          <line
            key={k}
            x1={px}
            y1={py}
            x2={px - Math.cos(a) * len}
            y2={py - Math.sin(a) * len}
            stroke={k % 3 ? '#ffd98a' : '#fff4d6'}
            strokeWidth={k % 4 ? 2.2 : 3.4}
            strokeLinecap="round"
            opacity={life}
          />
        );
      })}
    </svg>
  );
};

/** An expanding ring of light. */
export const Shockwave: React.FC<{frame: number; at: number; x: number; y: number; max?: number}> = ({frame, at, x, y, max = 520}) => {
  const t = frame - at;
  if (t < 0 || t > 45) return null;
  const p = 1 - Math.pow(1 - t / 45, 3);
  const r = 40 + p * max;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - r,
        top: y - r * 0.55,
        width: 2 * r,
        height: 1.1 * r,
        borderRadius: '50%',
        border: `${3 * (1 - p) + 1}px solid rgba(255,220,150,${0.7 * (1 - p)})`,
        boxShadow: `0 0 40px rgba(255,200,120,${0.5 * (1 - p)})`,
        pointerEvents: 'none',
      }}
    />
  );
};

/** Gold-white flash for a cut, peaking at `at`. */
export const Flash: React.FC<{frame: number; at: number}> = ({frame, at}) => {
  const o = interpolate(frame, [at - 6, at, at + 16], [0, 0.75, 0], clamp);
  if (o <= 0) return null;
  return <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse 80% 55% at 50% 48%, rgba(255,246,220,1) 0%, rgba(255,205,120,0.6) 45%, rgba(255,180,80,0) 80%)', opacity: o, mixBlendMode: 'screen'}} />;
};

/** Metallic gold text fill with a moving specular band. */
export const metal = (frame: number, speed = 1, offset = 0): React.CSSProperties => {
  const pos = ((frame * speed + offset) % 260) - 60;
  return {
    backgroundImage: [
      `linear-gradient(110deg, transparent ${pos}%, rgba(255,255,245,0.95) ${pos + 6}%, transparent ${pos + 12}%)`,
      'linear-gradient(180deg, #fff1c4 0%, #f4cf7a 28%, #c9952f 52%, #f7d98c 70%, #9c6b1c 100%)',
    ].join(','),
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    color: 'transparent',
  };
};
