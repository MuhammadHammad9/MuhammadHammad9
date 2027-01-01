// Badges and link buttons. Edit STACK or LINKS, then run: node scripts/badges.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { text, svg, width, THEMES } from './svg.mjs';

const ICONS = JSON.parse(readFileSync(new URL('./icons.json', import.meta.url), 'utf8'));

const STACK = [
  ['Cloud', [['aws', 'AWS'], ['k8s', 'Kubernetes'], ['docker', 'Docker'], ['terraform', 'Terraform'], ['jenkins', 'Jenkins'], ['actions', 'GitHub Actions']]],
  ['Backend', [['python', 'Python'], ['fastapi', 'FastAPI'], ['node', 'Node.js'], ['express', 'Express'], ['postgres', 'PostgreSQL'], ['supabase', 'Supabase'], ['redis', 'Redis'], ['prisma', 'Prisma']]],
  ['Interface', [['figma', 'Figma'], ['react', 'React'], ['next', 'Next.js'], ['ts', 'TypeScript'], ['tailwind', 'Tailwind CSS'], ['gsap', 'GSAP'], ['three', 'Three.js']]],
  ['Testing', [['playwright', 'Playwright'], ['vitest', 'Vitest'], ['pytest', 'pytest'], ['lighthouse', 'Lighthouse']]],
  ['Hardware', [['riscv', 'RISC-V'], [null, 'Verilog'], ['cpp', 'C++'], [null, 'MATLAB']]],
];
const LINKS = [['portfolio', 'Explore my portfolio', true], ['linkedin', 'LinkedIn', false], ['email', 'Email me', false], ['request', 'Send a request', true]];

function stack(theme, mobile) {
  const c = THEMES[theme];
  const W = mobile ? 390 : 846;
  const s = mobile ? 15.5 : 15;
  const h = 36;
  const pad = mobile ? 18 : 0; // the phone version sits on its own panel, so it works on any background
  const x0 = mobile ? pad : 128;
  const right = W - pad;
  let y = pad;
  let body = '';
  let i = 0;
  const all = STACK.reduce((n, [, items]) => n + items.length, 0);
  const css = `.g{animation:g ${all * 0.42}s linear infinite}@keyframes g{0%{fill:${c.signal};stroke:${c.signal}}5%{fill:${c.ink};stroke:${c.line}}100%{fill:${c.ink};stroke:${c.line}}}.i{stroke:none!important}.b{fill:none!important}`;
  STACK.forEach(([name, items], r) => {
    if (r) { body += `<path d="M${pad} ${y + 0.5}H${right}" stroke="${c.line}"/>`; y += 18; }
    body += text(name, pad, y + (mobile ? 16 : 23.5), mobile ? 16 : 15.5, { font: 'bold', fill: c.ink });
    if (mobile) y += 30;
    let x = x0;
    for (const [icon, label] of items) {
      const w = Math.ceil(width(label, s) + (icon && ICONS[icon] ? 46 : 26));
      if (x + w > right) { x = x0; y += h + 8; }
      const d = `style="animation-delay:${(i * 0.42).toFixed(2)}s"`;
      body += `<rect class="g b" ${d} x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" fill="none" stroke="${c.line}"/>`;
      let tx = x + 13;
      if (icon && ICONS[icon]) { body += `<path class="g i" ${d} transform="translate(${x + 12} ${y + 9.5}) scale(.7083)" fill="${c.ink}" d="${ICONS[icon]}"/>`; tx = x + 36; }
      body += text(label, tx, y + 23.4, s, { fill: c.ink });
      x += w + 8;
      i++;
    }
    y += h + 18;
  });
  const H = mobile ? y : y - 16;
  if (mobile) body = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" fill="${c.well}" stroke="${c.line}"/>` + body;
  return svg(W, H, 'Tools: ' + STACK.map(([n, it]) => `${n}: ${it.map((t) => t[1]).join(', ')}`).join('. '), css, body);
}

function button(label, solid, theme) {
  const c = THEMES[theme];
  const w = Math.ceil(width(label, 16, 'bold') + 44);
  const box = solid ? `<rect width="${w}" height="46" fill="${c.ink}"/>` : `<rect x=".75" y=".75" width="${w - 1.5}" height="44.5" fill="none" stroke="${c.ink}" stroke-width="1.5"/>`;
  return svg(w, 46, label, '', box + text(label, w / 2, 28.8, 16, { font: 'bold', fill: solid ? c.onInk : c.ink, anchor: 'middle' }));
}

const out = (p) => new URL('../assets/' + p, import.meta.url);
mkdirSync(out('links/'), { recursive: true });
writeFileSync(out('stack-mobile.svg'), stack('dark', true));
for (const theme of ['dark', 'light']) {
  writeFileSync(out(`stack-${theme}.svg`), stack(theme, false));
  for (const [id, label, solid] of LINKS) writeFileSync(out(`links/${id}-${theme}.svg`), button(label, solid, theme));
}
