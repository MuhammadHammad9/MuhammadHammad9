// Small SVG toolkit. Text is drawn as outlines so it looks the same on every device,
// because images in a README cannot load web fonts.
import { readFileSync } from 'node:fs';

const here = (p) => new URL(p, import.meta.url);
const GLYPHS = JSON.parse(readFileSync(here('./glyphs.json'), 'utf8'));

export const THEMES = {
  dark: { ink: '#efeae0', soft: '#a9a399', line: '#343a43', well: '#161a20', signal: '#ff5a36', onInk: '#08090b', heat: ['#1b1f26', '#55231a', '#96371f', '#d24a2b', '#ff6a47'] },
  light: { ink: '#14161a', soft: '#5d6068', line: '#d3d0c9', well: '#f3f1ec', signal: '#d93a16', onInk: '#ffffff', heat: ['#ebe9e4', '#ffc9ba', '#ff977c', '#ee5f3b', '#b92c0c'] },
};

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const glyph = (font, ch) => GLYPHS[font][ch] ?? GLYPHS[font]['?'];
export const width = (s, size, font = 'body', track = 0) => [...String(s)].reduce((w, c) => w + (glyph(font, c)[0] / 1000) * size + track, 0);

export function text(s, x, y, size, { font = 'body', fill, anchor = 'start', track = 0 } = {}) {
  const w = width(s, size, font, track);
  let cx = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
  const k = size / 1000;
  let out = '';
  for (const ch of String(s)) {
    const [adv, d] = glyph(font, ch);
    if (d) out += `<path transform="translate(${cx.toFixed(1)} ${y}) scale(${k.toFixed(4)})" d="${d}"/>`;
    cx += adv * k + track;
  }
  return `<g fill="${fill}">${out}</g>`;
}

export const svg = (w, h, title, css, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>` +
  `<style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${body}</svg>\n`;
