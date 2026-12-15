import {Easing} from 'remotion';
import {SERIF_FONT, TEXT_FONT} from '../fonts';
import {SAFE} from '../safeArea';

/**
 * Global Gold Insights — premium pattern breakdown.
 *
 * Motion language (see .claude/skills/premium-motion): one landing curve, one
 * exit curve, no overshoot, base unit 27 frames (0.45 s at 60 fps), holds of at
 * least 24 frames after every beat. The camera tells the story; text does not
 * pop on a static frame.
 */
export const G = {
  bg: '#07060a',
  ink: '#f6f1e7',
  inkDim: 'rgba(246,241,231,0.62)',
  inkFaint: 'rgba(246,241,231,0.32)',
  gold: '#d9b25f',
  goldHi: '#f3d79a',
  goldDeep: '#9c7426',
  up: '#36c98e',
  down: '#e5534b',
  grid: 'rgba(246,241,231,0.055)',
};

export const SERIF = SERIF_FONT;
export const SANS = TEXT_FONT;

export const FPS = 60;
export const UNIT = 27;
export const EASE_IN = Easing.bezier(0.22, 1, 0.36, 1); // landings / entrances
export const EASE_OUT = Easing.bezier(0.55, 0, 1, 0.45); // exits, faster
export const EASE_CAM = Easing.bezier(0.65, 0, 0.35, 1); // camera moves

// Frame layout. The chart keeps clear of the platform's button column on the
// right; the note card lives between the chart and the caption band.
export const CHART = {x: 40, y: 486, w: 1080 - 40 - SAFE.right + 6, h: 760};
export const CARD_TOP = CHART.y + CHART.h + 26;

/** Beats, in frames. 35 s at 60 fps. */
export const GB = {
  hook: [0, 170] as const,
  build: [0, 280] as const,
  notes: [
    [290, 560],
    [560, 820],
    [820, 1070],
    [1070, 1350],
  ] as const,
  reveal: [1370, 1670] as const,
  verdict: [1670, 1890] as const,
  lesson: [1890, 2100] as const,
  end: [1990, 2100] as const,
};
export const GDURATION = 2100;

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
