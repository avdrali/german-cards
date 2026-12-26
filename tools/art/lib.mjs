// Shared drawing style for the hand-written card pictures: one palette, one line width.
import { writeFileSync } from 'node:fs';

export const C = {
  ink: '#2b2d42', bg: '#fff8ec', white: '#ffffff', skin: '#f2c29b', sun: '#ffd166',
  coral: '#f4845f', slate: '#6a8eae', sage: '#8ab17d', plum: '#9d7bb0', sand: '#d9c3a3',
};
export const g = (body, x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y})${s === 1 ? '' : ` scale(${s})`}">${body}</g>`;
export const path = (d, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
export const circle = (cx, cy, r, fill = 'none', extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${extra}/>`;
export const rect = (x, y, w, h, fill = 'none', rx = 8, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"${extra}/>`;
export const solid = ' stroke="none"';

/** Face centred on 0,0 with radius 26. mood: smile | flat | sorry | open */
export function head(mood = 'smile', hair = C.ink) {
  const mouth = {
    smile: path('M-10 8q10 10 20 0'),
    flat: path('M-8 12h16'),
    sorry: path('M-10 15q10 -9 20 0'),
    open: circle(0, 11, 6, C.ink),
  }[mood];
  return circle(0, 0, 26, C.skin) + path('M-26 -4C-28 -36 28 -36 26 -4C14 -18 -10 -12 -26 -4Z', hair) +
    circle(-9, 0, 3, C.ink, solid) + circle(9, 0, 3, C.ink, solid) + mouth;
}
/** Upper body below a head at 0,0. */
export const torso = (color, h = 56) => path(`M-30 ${32 + h}v-${h - 14}q0 -18 30 -18t30 18v${h - 14}Z`, color);
export const legs = (h = 36, y = 88) => path(`M-13 ${y}v${h}M13 ${y}v${h}`, 'none', ' stroke-width="10"');
export const arm = (d) => path(d, 'none', ' stroke-width="10"');
/** Simple standing figure with the head at x,y. */
export function person(x, y, { color = C.slate, mood = 'smile', arms = 'M-28 46l-12 30M28 46l12 30', hair = C.ink, s = 1, leg = true } = {}) {
  return g((leg ? legs() : '') + arm(arms) + torso(color) + head(mood, hair), x, y, s);
}
export const sun = (x, y, r = 22) => g(circle(0, 0, r, C.sun) +
  path([0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
    const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
    return `M${(c * (r + 8)).toFixed(0)} ${(s * (r + 8)).toFixed(0)}L${(c * (r + 18)).toFixed(0)} ${(s * (r + 18)).toFixed(0)}`;
  }).join('')), x, y);
export const tick = (x, y, s = 1) => g(circle(0, 0, 30, C.sage) + path('M-15 1l10 11 20 -23', 'none', ' stroke="#ffffff" stroke-width="9"'), x, y, s);
export const cross = (x, y, s = 1) => g(circle(0, 0, 30, C.coral) + path('M-12 -12l24 24M12 -12l-24 24', 'none', ' stroke="#ffffff" stroke-width="9"'), x, y, s);
export const bubble = (x, y, w, h, tail = 'left', fill = C.white) => path(
  `M${x + 14} ${y}h${w - 28}q14 0 14 14v${h - 28}q0 14 -14 14` +
  (tail === 'left' ? `h-${w - 56}l-20 18 4 -18h-12` : `h-12l4 18 -20 -18h-${w - 56}`) +
  `q-14 0 -14 -14v-${h - 28}q0 -14 14 -14Z`, fill);
export const arrow = (d, headD) => path(d, 'none', ' stroke-width="8"') + path(headD, 'none', ' stroke-width="8"');
export const floor = path('M20 214h200');

export function save(id, body, bg = C.bg) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><rect width="240" height="240" rx="24" fill="${bg}"/><g stroke="${C.ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>\n`;
  writeFileSync(new URL(`../../img/${id}.svg`, import.meta.url), svg);
}

// ---- figures and props shared by later units ----
export const longHair = (c = C.ink) => path('M-28 -6C-34 -40 34 -40 28 -6L32 34Q18 40 14 24L-14 24Q-18 40 -32 34Z', c);
/** Person with optional long hair, grey hair, beard or glasses. Feet stand at y + 124*s. */
export function folk(x, y, { color = C.slate, hair = C.ink, long = false, mood = 'smile', s = 1, beard = false, glasses = false, arms = 'M-28 46l-12 30M28 46l12 30', leg = true } = {}) {
  return g((long ? longHair(hair) : '') + (leg ? legs() : '') + arm(arms) + torso(color) + head(mood, hair) +
    (beard ? path('M-20 8q2 30 20 30t20 -30q-20 14 -40 0Z', hair) + path('M-8 14q8 6 16 0') : '') +
    (glasses ? circle(-9, 0, 8) + circle(9, 0, 8) + path('M-1 0h2') : ''), x, y, s);
}
export const halo = (x, y, r = 58) => circle(x, y, r, C.sun, solid);
export const heart = (x, y, s = 1, fill = C.coral) => g(path('M0 18C-34 -6 -20 -36 0 -15C20 -36 34 -6 0 18Z', fill), x, y, s);
export const star = (x, y, s = 1) => g(path('M0 -20l6 13 14 2-10 10 3 14-13-7-13 7 3-14-10-10 14-2Z', C.sun), x, y, s);
export const house = (x, y, s = 1, fill = C.sand, roof = C.coral) => g(rect(-46, -20, 92, 70, fill, 4) + path('M-58 -18l58 -48 58 48Z', roof) + rect(-12, 12, 24, 38, C.slate, 3) + rect(-36, -4, 18, 18, C.sun, 3) + rect(18, -4, 18, 18, C.sun, 3), x, y, s);
export const qmark = (x, y, s = 1, color = C.ink) => g(path('M-14 -16q0 -18 16 -18t16 15q0 10 -16 18v10M2 24v1', 'none', ` stroke="${color}" stroke-width="9"`), x, y, s);
export const line = (d, w = 5, extra = '') => path(d, 'none', ` stroke-width="${w}"${extra}`);
// Digits as strokes (cards never contain text), 40 wide and 64 tall from 0,0.
const DIGITS = ['M20 0C-7 0 -7 64 20 64S47 0 20 0', 'M6 14L26 0V64', 'M4 16C4 -6 38 -6 38 17C38 32 4 52 2 64H40', 'M4 6C40 -12 48 30 16 30C50 30 42 74 2 58', 'M30 64V0L0 44H40', 'M36 0H8L5 29C50 14 48 70 3 62', 'M32 2C10 6 2 30 3 44C6 72 40 70 39 46C38 24 8 24 4 42', 'M2 0H40L16 64', 'M20 30C-2 30 -2 0 20 0S42 30 20 30C-6 30 -6 64 20 64S46 30 20 30', 'M36 22C32 40 2 40 1 18C0 -6 34 -8 37 20C38 34 30 58 8 62'];
export function digits(n, cx, y, s = 1) {
  const str = String(n), w = str.length * 52 - 12;
  return g([...str].map((d, i) => g(path(DIGITS[d], 'none', ' stroke-width="10"'), i * 52, 0)).join(''), cx - (w * s) / 2, y, s);
}
