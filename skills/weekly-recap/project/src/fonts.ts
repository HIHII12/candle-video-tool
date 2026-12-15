import {INTER_VI_WOFF2, INTER_WOFF2} from './fontData';

const VI_RANGE = [
  'U+0102-0103', 'U+0110-0111', 'U+0128-0129', 'U+0168-0169',
  'U+01A0-01A1', 'U+01AF-01B0', 'U+0300-0301', 'U+0303-0304',
  'U+0308-0309', 'U+0323', 'U+0329', 'U+1EA0-1EF9', 'U+20AB',
].join(',');
const INTER = 'Inter Local';
if (typeof document !== 'undefined' && !document.getElementById('wr-fonts')) {
  const style = document.createElement('style');
  style.id = 'wr-fonts';
  style.textContent =
    `@font-face{font-family:"${INTER}";src:url(${INTER_WOFF2}) format("woff2");font-weight:100 900;font-display:block}` +
    `@font-face{font-family:"${INTER}";src:url(${INTER_VI_WOFF2}) format("woff2");font-weight:100 900;font-display:block;unicode-range:${VI_RANGE}}`;
  document.head.appendChild(style);
}
export const TEXT_FONT = `"${INTER}", system-ui, sans-serif`;
