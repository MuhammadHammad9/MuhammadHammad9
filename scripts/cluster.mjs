// The README game. Every request counts for seven days; every third one adds a pod.
import { text, svg, width, THEMES } from './svg.mjs';

export const WEEK = 7 * 24 * 60 * 60 * 1000;
export const MIN_PODS = 2;
export const MAX_PODS = 20;
export const PER_POD = 3;
export const DAILY_LIMIT = 10;

export const live = (taps, now) => taps.filter((t) => now - Date.parse(t.at) < WEEK);
export const podsFor = (n) => Math.min(MAX_PODS, MIN_PODS + Math.floor(n / PER_POD));

export function addTap(state, login, now) {
  const today = state.taps.filter((t) => t.by === login && now - Date.parse(t.at) < WEEK / 7).length;
  if (today >= DAILY_LIMIT) return { ok: false, state };
  const taps = [...live(state.taps, now), { by: login, at: new Date(now).toISOString() }];
  return { ok: true, state: { total: state.total + 1, taps } };
}

export function leaders(taps) {
  const by = new Map();
  for (const t of taps) by.set(t.by, (by.get(t.by) ?? 0) + 1);
  return [...by].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

const fit = (s, size, max) => {
  if (width(s, size) <= max) return s;
  while (width(s + '...', size) > max) s = s.slice(0, -1);
  return s + '...';
};

export function renderCluster(state, now, theme, mobile) {
  const c = THEMES[theme];
  const taps = live(state.taps, now);
  const n = taps.length;
  const pods = podsFor(n);
  const top = leaders(taps).slice(0, mobile ? 3 : 4);
  const left = pods >= MAX_PODS ? 0 : PER_POD - (n % PER_POD);
  const W = mobile ? 390 : 846;
  const cols = mobile ? 5 : 10;
  const cell = mobile ? 62 : 46;
  const gap = mobile ? 8 : 7;
  const gx = mobile ? 24 : 32;
  const gy = mobile ? 128 : 132;
  const rows = MAX_PODS / cols;
  const gridW = cols * cell + (cols - 1) * gap;
  const gridB = gy + rows * cell + (rows - 1) * gap;
  const H = mobile ? gridB + 64 + 46 + Math.max(1, top.length) * 30 + 20 : 304;
  const small = mobile ? 16 : 15;

  const spot = (i) => [gx + (i % cols) * (cell + gap), gy + Math.floor(i / cols) * (cell + gap)];
  let css =
    `.f{transform-box:fill-box;transform-origin:50% 100%;animation:f 3.6s ease-in-out infinite}@keyframes f{0%,100%{transform:scaleY(.34)}50%{transform:scaleY(.82)}}` +
    `.n{animation:n 2.4s ease-in-out infinite}@keyframes n{50%{opacity:.25}}`;
  let body = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" fill="${c.well}" stroke="${c.line}"/>`;

  // headline numbers
  const num = mobile ? 52 : 56;
  const nx = gx + (mobile ? 176 : 250);
  body += text(n, gx, 72, num, { font: 'display', fill: c.ink }) + text(n === 1 ? 'request this week' : 'requests this week', gx, 100, small, { fill: c.soft });
  body += text(pods, nx, 72, num, { font: 'display', fill: c.signal }) + text('pods running', nx, 100, small, { fill: c.soft });

  // pods
  for (let i = 0; i < MAX_PODS; i++) {
    const [x, y] = spot(i);
    if (i < pods) {
      body += `<rect x="${x + 2}" y="${y + 2}" width="${cell - 4}" height="${cell - 4}" fill="${c.signal}" fill-opacity=".85" class="f" style="animation-delay:-${((i * 0.77) % 3.6).toFixed(2)}s"/>`;
      body += `<rect x="${x + 0.75}" y="${y + 0.75}" width="${cell - 1.5}" height="${cell - 1.5}" fill="none" stroke="${c.ink}" stroke-width="1.5"/>`;
    } else if (i === pods) {
      body += `<rect class="n" x="${x + 0.75}" y="${y + 0.75}" width="${cell - 1.5}" height="${cell - 1.5}" fill="none" stroke="${c.ink}" stroke-width="1.5" stroke-dasharray="4 4"/>`;
    } else {
      body += `<rect x="${x + 0.5}" y="${y + 0.5}" width="${cell - 1}" height="${cell - 1}" fill="none" stroke="${c.line}"/>`;
    }
  }

  // requests arriving from the right, each aimed at a running pod
  const dots = Math.min(10, 3 + Math.floor(n / 2));
  for (let i = 0; i < dots; i++) {
    const [x, y] = spot((i * 7) % pods);
    const sy = gy + ((i * 3) % rows) * (cell + gap) + cell / 2;
    css += `@keyframes d${i}{0%{transform:translate(${gx + gridW}px,${sy}px);opacity:0}10%{opacity:1}90%{opacity:1}100%{transform:translate(${x + cell / 2}px,${y + cell / 2}px);opacity:0}}`;
    body += `<circle r="3.2" fill="${c.ink}" opacity="0" style="animation:d${i} ${(2.3 + (i % 4) * 0.45).toFixed(2)}s cubic-bezier(.4,0,.8,.7) ${(i * 0.53).toFixed(2)}s infinite"/>`;
  }

  // what happens next
  const next = left === 0 ? 'The cluster is at its limit of 20 pods' : `${left} more ${left === 1 ? 'request' : 'requests'} until the next pod`;
  body += text(next, gx, gridB + 36, small, { fill: c.ink });

  // who sent them
  const lx = mobile ? gx : 612;
  const lw = W - gx - lx;
  let ly = mobile ? gridB + 84 : 60;
  body += `<path d="${mobile ? `M${gx} ${gridB + 58.5}H${W - gx}` : `M585.5 32V${H - 32}`}" stroke="${c.line}"/>`;
  body += text('Most requests', lx, ly, small + 1, { font: 'bold', fill: c.ink });
  if (top.length === 0) {
    body += text('Nobody yet. Be the first.', lx, ly + 30, small, { fill: c.soft });
  } else {
    top.forEach(([who, k], i) => {
      const y = ly + 34 + i * 30;
      body += text(fit(who, small, lw - 40), lx, y, small, { fill: c.ink }) + text(k, lx + lw, y, small, { font: 'bold', fill: c.signal, anchor: 'end' });
    });
  }
  if (!mobile) {
    body += text(`${state.total.toLocaleString('en-US')} ${state.total === 1 ? 'request' : 'requests'} since launch`, lx, H - 40, small, { fill: c.soft });
  }
  const title = `A cluster with ${pods} of ${MAX_PODS} pods running, after ${n} ${n === 1 ? 'request' : 'requests'} from visitors this week.`;
  return svg(W, H, title, css, body);
}
