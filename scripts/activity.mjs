// The contribution graph, drawn in this profile's own colours.
import { text, svg, THEMES } from './svg.mjs';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function renderActivity({ total, days }, theme, mobile) {
  const c = THEMES[theme];
  const first = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
  const cells = days.map((d, i) => ({ ...d, col: Math.floor((i + first) / 7), row: (i + first) % 7 }));
  const weeks = cells.at(-1).col + 1;
  const show = mobile ? 26 : weeks;
  const from = weeks - show;
  const pad = mobile ? 18 : 0; // the phone version sits on its own panel, so it works on any background
  const W = mobile ? 390 : 846;
  const inner = W - pad * 2;
  const step = inner / show;
  const size = step - (mobile ? 2.6 : 2.8);
  const top = pad + (mobile ? 86 : 78);
  const H = Math.ceil(top + 7 * step + 2 + pad);
  const best = days.reduce((a, b) => (b.count > a.count ? b : a));
  const bd = new Date(best.date + 'T00:00:00Z');
  const css =
    `.w{animation:w .5s ease-out both}@keyframes w{from{opacity:.2;transform:translateY(-6px)}}` +
    `.p{transform-box:fill-box;transform-origin:center;animation:p 2.8s ease-in-out infinite}@keyframes p{50%{transform:scale(1.28)}}`;

  let body = mobile ? `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" fill="${c.well}" stroke="${c.line}"/>` : '';
  body += text(`${total.toLocaleString('en-US')} contributions in the last year`, pad, pad + 20, mobile ? 18 : 19, { font: 'bold', fill: c.ink });
  const note = `Busiest day: ${best.count} on ${bd.getUTCDate()} ${LONG[bd.getUTCMonth()]}`;
  body += mobile ? text(note, pad, pad + 44, 15.5, { fill: c.soft }) : text(note, W, 20, 15, { fill: c.soft, anchor: 'end' });

  const groups = new Map();
  let lastMonth = -1;
  const marks = [];
  for (const d of cells) {
    if (d.col < from) continue;
    const x = pad + (d.col - from) * step;
    const m = Number(d.date.slice(5, 7)) - 1;
    if (m !== lastMonth && d.row === 0) {
      marks.push([x, m]);
      lastMonth = m;
    }
    const hot = d === cells.find((q) => q.date === best.date);
    const r = `<rect x="${x.toFixed(1)}" y="${(top + d.row * step).toFixed(1)}" width="${size.toFixed(1)}" height="${size.toFixed(1)}" fill="${c.heat[d.level]}"${hot ? ' class="p"' : ''}/>`;
    groups.set(d.col, (groups.get(d.col) ?? '') + r);
  }
  marks.forEach(([x, m], i) => { // skip a month that has no room before the next one
    if (x > W - pad - 26 || (marks[i + 1] && marks[i + 1][0] - x < 34)) return;
    body += text(MONTHS[m], x, top - 12, mobile ? 14 : 13, { fill: c.soft });
  });
  for (const [col, g] of groups) body += `<g class="w" style="animation-delay:${((col - from) * 0.022).toFixed(3)}s">${g}</g>`;
  return svg(W, H, `${total} contributions in the last year. ${note}.`, css, body);
}
