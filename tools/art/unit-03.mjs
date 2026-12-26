import { C, g, path, circle, rect, solid, sun, qmark, line, digits, floor, save } from './lib.mjs';
const u = (s, b) => save(`u03-${s}`, b);
const apple = (x, y, s = 1) => g(path('M0 -10q18 -12 24 6t-10 30q-8 6 -14 0q-6 6 -14 0q-16 -12 -10 -30t24 -6Z', C.coral) + line('M0 -10q0 -10 8 -14') + path('M6 -20q14 -8 18 0q-10 10 -18 0Z', C.sage), x, y, s);
const rows = [[1], [2], [3], [2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [5, 4], [5, 5]];
['eins', 'zwei', 'drei', 'vier', 'fuenf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'].forEach((name, i) => {
  const layout = rows[i];
  const s = layout[0] >= 5 ? 0.78 : layout[0] >= 4 ? 0.92 : 1.1;
  u(name, digits(i + 1, 120, 24, 1.35) + layout.map((n, r) => Array.from({ length: n }, (_, k) =>
    apple(120 + (k - (n - 1) / 2) * 50 * s, (layout.length === 1 ? 168 : 146 + r * 54), s)).join('')).join(''));
});
const dots = (cols, rowsN, x, y, dx, dy, r, fill) => Array.from({ length: cols * rowsN }, (_, i) => circle(x + (i % cols) * dx, y + Math.floor(i / cols) * dy, r, fill, ' stroke-width="2"')).join('');
u('zwanzig', digits(20, 120, 30, 1.35) + dots(10, 2, 30, 156, 20, 32, 8, C.coral));
u('hundert', digits(100, 120, 20, 1) + dots(10, 10, 57, 98, 14, 13.4, 5, C.coral));

const page = (x, y, w, h, fill = C.white, head = C.coral) => rect(x, y, w, h, fill, 10) + rect(x, y, w, h * 0.24, head, 10) + line(`M${x + w * 0.28} ${y - 8}v16M${x + w * 0.72} ${y - 8}v16`);
const clock = (cx, cy, r, extra = '', hands = `M${cx} ${cy - r * 0.62}V${cy}l${r * 0.42} ${r * 0.2}`) => circle(cx, cy, r, C.white) + extra + Array.from({ length: 12 }, (_, i) => {
  const a = i * Math.PI / 6, p = (k) => `${(cx + Math.sin(a) * r * k).toFixed(0)} ${(cy - Math.cos(a) * r * k).toFixed(0)}`;
  return line(`M${p(0.8)}L${p(0.9)}`, 4);
}).join('') + line(hands, 8) + circle(cx, cy, 6, C.ink);
u('zahl', [[16, 92, C.coral, 3], [88, 60, C.sun, 7], [160, 100, C.sage, 5]].map(([x, y, f, n]) => rect(x, y, 64, 88, f, 12) + digits(n, x + 32, y + 20, 0.75)).join('') + floor);
u('uhr', clock(120, 120, 90));
u('stunde', clock(120, 120, 86, circle(120, 120, 62, C.sun, solid)) + line('M196 46q30 30 28 66M210 108l14 8 10 -14', 7));
u('minute', rect(106, 14, 28, 22, C.slate, 4) + line('M178 58l14 -14') + clock(120, 132, 86, path('M120 132V70A62 62 0 0 1 126.5 70.3Z', C.coral, ' stroke="#f4845f" stroke-width="10"'), 'M120 132L130 72'));
u('tag', page(40, 46, 160, 160) + sun(120, 144, 26));
u('woche', rect(10, 70, 220, 100, C.white, 12) + rect(10, 70, 220, 30, C.coral, 12) + Array.from({ length: 7 }, (_, i) => rect(17 + i * 30, 112, 24, 44, i > 4 ? C.sun : C.sand, 6)).join('') + line('M20 188v10h200v-10'));
u('monat', page(30, 40, 180, 172) + Array.from({ length: 30 }, (_, i) => rect(42 + (i % 7) * 23, 92 + Math.floor(i / 7) * 23, 17, 17, C.sand, 4, ' stroke-width="3"')).join('') + path('M196 186a22 22 0 1 0 14 34a18 18 0 0 1 -14 -34Z', C.sun));
u('jahr', circle(120, 120, 82, 'none', ' stroke-dasharray="4 14"') + sun(120, 120, 28) + circle(120, 38, 24, C.slate) + path('M104 32q14 -10 20 2t18 4q-4 14 -20 10t-18 -16Z', C.sage) + line('M164 40q36 22 40 66M192 98l13 12 11 -16', 8));
const three = (hi) => [0, 1, 2].map((i) => {
  const big = i === hi, x = 14 + i * 74, y = big ? 72 : 92;
  return page(x, y, 64, big ? 116 : 88, big ? C.sun : C.white, big ? C.coral : C.sand);
}).join('') + path(`M${46 + hi * 74} 58l-16 -26h32Z`, C.ink) + circle(120, 148, 8, C.ink) + line('M58 214h124M70 204l-14 10 14 10M170 204l14 10 -14 10', 4);
u('heute', three(1));
u('morgen', three(2));
u('gestern', three(0));
u('jetzt', clock(108, 104, 80) + path('M166 222v-30l-16 -22q-6 -12 6 -12l14 12v-48q9 -12 18 0v36q26 2 30 14v30l-8 20Z', C.skin) + line('M150 106l-14 -10M178 96v-18M204 106l14 -10'));
u('wann', page(20, 64, 116, 130) + Array.from({ length: 9 }, (_, i) => rect(34 + (i % 3) * 32, 108 + Math.floor(i / 3) * 26, 24, 18, C.sand, 4, ' stroke-width="3"')).join('') + clock(174, 158, 46) + qmark(182, 58, 1.4));
