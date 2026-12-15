import {Easing} from 'remotion';
import {TEXT_FONT} from './fonts';

export const SANS = TEXT_FONT;
export const UNIT = 27;
export const EASE_IN = Easing.bezier(0.22, 1, 0.36, 1);
export const EASE_OUT = Easing.bezier(0.55, 0, 1, 0.45);
export const EASE_CAM = Easing.bezier(0.65, 0, 0.35, 1);
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
