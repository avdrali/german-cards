import { C, g, path, circle, rect, solid, head, person, sun, tick, cross, bubble, arrow, floor, arm, torso, save } from './lib.mjs';
const u = (slug, body, bg) => save(`u01-${slug}`, body, bg);
const moon = (x, y) => g(path('M10 -26a28 28 0 1 0 18 46a24 24 0 0 1 -18 -46Z', C.sun), x, y);
const star = (x, y) => g(path('M0 -9l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z', C.sun, ' stroke-width="3"'), x, y);
const cup = (x, y, fill = C.coral) => g(path('M-20 -18h40l-5 36h-30Z', fill) + path('M19 -10q18 2 -3 18'), x, y);

u('hallo', floor + person(95, 90, { color: C.coral, mood: 'open', arms: 'M-28 46l-14 28M26 44q34 -6 34 -52' }) +
  path('M170 30q14 6 16 20M182 18q22 12 24 36'));

u('guten-morgen', sun(62, 138, 26) + path('M20 168q50 -34 100 0t100 0v52h-200Z', C.sage) +
  // rooster on a fence post
  rect(152, 150, 18, 54, C.sand, 4) +
  path('M140 118q-6 30 26 32q34 0 34 -36l14 -22q-20 -4 -30 12q-12 14 -26 8Z', C.white) +
  path('M140 118q-12 -34 12 -40q18 2 14 24', C.white) +
  path('M140 80q0 -16 9 -6q6 -14 12 -1q12 -6 6 10', C.coral) + circle(150, 92, 3, C.ink, solid) +
  path('M137 96l-20 5 20 9', C.sun) + path('M118 66l-12 -8M122 54l-6 -12') +
  arrow('M58 82v-48', 'M42 50l16 -18 16 18'));

u('guten-tag', sun(120, 42, 20) + floor +
  person(62, 100, { color: C.slate, arms: 'M-28 46l-10 30M26 46l30 16', s: 0.95 }) +
  person(178, 100, { color: C.sage, hair: C.coral, arms: 'M28 46l10 30M-26 46l-32 16', s: 0.95 }) +
  circle(120, 160, 11, C.skin));

u('guten-abend', rect(10, 10, 220, 150, C.plum, 18, solid) + path('M36 160a50 50 0 0 1 100 0Z', C.coral) +
  path('M20 160h200') + path('M20 160h200v52h-200Z', C.slate) + path('M58 178h56M70 194h34', 'none', ' stroke="#ffd166"') +
  path('M188 200V66', 'none', ' stroke-width="9"') + path('M168 66h40l-8 -28h-24Z', C.sun) + path('M168 82l-6 10M208 82l6 10M188 84v10', 'none', ' stroke="#ffd166"') +
  arrow('M86 34v42', 'M71 62l15 16 15 -16'));

u('gute-nacht', rect(10, 10, 220, 220, C.slate, 18, solid) + moon(52, 56) + star(120, 40) + star(160, 76) + star(196, 36) +
  path('M30 108v100M210 160v48', 'none', ' stroke-width="9"') + rect(30, 160, 180, 30, C.white, 6) +
  rect(42, 138, 56, 24, C.white, 12) +
  g(circle(0, 0, 22, C.skin) + path('M-22 -3C-22 -30 22 -30 22 -3C10 -14 -10 -10 -22 -3Z', C.ink) + path('M-13 2q5 4 10 0M3 2q5 4 10 0') + path('M-5 12h10'), 72, 132) +
  path('M94 164q30 -34 74 -16q30 -4 42 14v18h-116Z', C.coral));

u('tschuess', floor +
  // walking away to the right, looking back
  g(path('M-10 88l-26 36M12 88l22 36', 'none', ' stroke-width="10"') + rect(18, 34, 28, 46, C.sage, 10) + arm('M-26 44q-34 -4 -36 -44') + torso(C.coral) + head('smile'), 140, 90) +
  path('M62 62q-8 8 -8 20M48 52q-14 12 -12 32') + arrow('M178 40h38', 'M204 28l14 12 -14 12'));

u('auf-wiedersehen', floor + rect(158, 56, 58, 158, C.sand, 6) + circle(170, 138, 5, C.ink, solid) +
  person(92, 92, { color: C.slate, arms: 'M-28 46l-12 34M26 44q32 -8 34 -46' }) +
  g(path('M-36 0h72') + path('M-22 0v-22q22 -12 44 0v22Z', C.ink), 92, 68) +
  rect(32, 170, 42, 30, C.coral, 5) + path('M44 170v-9h18v9') +
  g(path('M-20 0a20 20 0 1 1 8 16', 'none', ' stroke-width="7"') + path('M-30 16h19v-18', 'none', ' stroke-width="7"'), 44, 44));

u('bitte', path('M10 148q40 -6 66 8l30 2q14 8 0 20h-40', C.skin) + path('M10 148v48q30 4 50 -8l16 -10', C.skin) + rect(4, 140, 28, 66, C.slate, 6) +
  cup(116, 128) + path('M106 98q-8 -10 0 -20M124 98q-8 -10 0 -20') +
  path('M230 152q-30 -10 -54 2l-28 6q-14 8 2 18h34', C.skin) + path('M230 152v44q-26 6 -44 -8l-4 -10', C.skin) + rect(208, 144, 28, 66, C.sage, 6) +
  arrow('M142 78h42', 'M170 64l16 14 -16 14'));

u('danke', floor + person(110, 72, { color: C.sage, mood: 'open', arms: 'M-28 46l10 44M28 46l-10 44' }) +
  rect(80, 134, 60, 50, C.coral, 6) + rect(104, 134, 12, 50, C.sun, 0) + path('M110 134q-30 -24 -16 -2M110 134q30 -24 16 -2', C.sun) +
  g(path('M0 14C-30 -6 -18 -30 0 -13C18 -30 30 -6 0 14Z', C.coral), 186, 60) + g(path('M0 14C-30 -6 -18 -30 0 -13C18 -30 30 -6 0 14Z', C.coral), 50, 46, 0.7));

u('entschuldigung', floor + person(82, 88, { color: C.slate, mood: 'sorry', arms: 'M-28 46l-12 30M26 46l34 6' }) +
  path('M108 58q-10 14 0 16q10 -2 0 -16Z', C.slate) +
  g(cup(0, 0, C.white), 166, 134, 0.9).replace('translate(166 134)', 'translate(168 136) rotate(70)') +
  path('M186 150q18 10 14 30q-12 -4 -14 -30Z', C.coral) + circle(202, 194, 5, C.coral) + path('M158 212q30 -14 62 0Z', C.coral));

u('ja', g(head('smile'), 78, 120, 2) + tick(178, 68, 1.3) + path('M150 140v42M136 168l14 16 14 -16'));

u('nein', g(head('flat'), 100, 130, 2) + cross(184, 56, 1.3) + path('M38 130q-20 0 -20 -2M162 130q20 0 20 -2') +
  arrow('M54 204h92', 'M68 190l-16 14 16 14M132 190l16 14 -16 14'));

u('vielleicht', floor + person(120, 92, { color: C.plum, mood: 'flat', arms: 'M-28 48q-16 24 -34 -4M28 48q16 24 34 -4' }) +
  path('M48 132h22M170 132h22') + tick(50, 76, 0.9) + cross(190, 76, 0.9) +
  path('M62 36q58 -28 116 0', 'none', ' stroke-dasharray="4 14"'));

u('ich', circle(120, 120, 100, C.sun, solid) +
  g(arm('M-28 46l-12 40') + torso(C.coral) + head() + path('M26 44Q66 70 40 80L14 64', 'none', ' stroke-width="11"') +
    circle(8, 58, 11, C.skin) + path('M2 56l-10 -4', 'none', ' stroke-width="8"'), 112, 76, 1.45));

u('du', floor + circle(174, 118, 62, C.sun, solid) + floor +
  person(56, 92, { color: C.slate, arms: 'M-28 46l-10 30M26 46l44 4' }) + path('M126 138h16', 'none', ' stroke-width="9"') + circle(124, 138, 9, C.skin) +
  person(176, 92, { color: C.coral, hair: C.plum }));

u('sie-formal', floor + circle(170, 112, 66, C.sun, solid) + floor +
  person(62, 94, { color: C.sage, arms: 'M-28 46l-10 30M26 46l28 20' }) +
  person(172, 82, { color: C.ink, hair: C.sand, arms: 'M28 46l10 34M-26 46l-32 30' }) +
  path('M160 114l12 16 12 -16Z', C.white) + path('M172 122l-6 30 6 8 6 -8Z', C.coral) + circle(116, 162, 11, C.skin));

u('heissen', floor + person(84, 90, { color: C.slate, mood: 'open', arms: 'M-28 46l-12 30M28 46q34 22 6 20' }) +
  rect(70, 138, 34, 24, C.white, 4) + path('M76 146h22M76 154h14') +
  bubble(128, 34, 96, 62) + circle(154, 65, 12, C.skin) + path('M176 58h32M176 73h24'));

u('name', rect(26, 58, 188, 130, C.white, 16) + rect(26, 58, 188, 30, C.coral, 16) + circle(78, 128, 24, C.skin) + path('M54 122q4 -28 48 0q-24 -10 -48 0Z', C.ink) +
  circle(70, 128, 2.5, C.ink, solid) + circle(86, 128, 2.5, C.ink, solid) + path('M70 140q8 6 16 0') + path('M46 174q32 -24 64 0') +
  path('M120 126q8 -18 14 0t16 -2q8 -14 14 0t18 -4') + path('M120 144h74') + path('M160 188l32 -34 12 11 -32 34 -16 4Z', C.sun));

u('sein', floor + g(torso(C.coral) + head(), 58, 112, 1.1) + path('M108 108h36M108 134h36', 'none', ' stroke-width="11"') +
  g(path('M0 18C-34 -6 -20 -36 0 -15C20 -36 34 -6 0 18Z', C.coral), 190, 62) +
  path('M190 98l8 17 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2Z', C.sun) + g(head(), 190, 180));

u('kommen', floor + rect(160, 48, 62, 166, C.sand, 4) + rect(172, 60, 50, 154, C.sun, 2) +
  person(186, 100, { color: C.sage, hair: C.coral, s: 0.9, arms: 'M-26 46l-24 -6M28 46l8 28' }) +
  g(path('M-6 88l-30 36M8 88l26 36', 'none', ' stroke-width="10"') + arm('M-28 46l-18 22M28 46l20 14') + torso(C.coral) + head(), 62, 90) +
  arrow('M58 40h82', 'M124 24l18 16 -18 16'));

u('sprechen', g(head('open'), 58, 160) + g(torso(C.slate, 48), 58, 160) + g(head('smile', C.coral), 182, 160) + g(torso(C.sage, 48), 182, 160) +
  bubble(20, 24, 108, 66) + path('M38 46h70M38 68h48') + bubble(116, 68, 106, 54, 'right', C.sun) + path('M134 86h66M134 104h44'));

u('verstehen', g(head('smile'), 120, 156, 1.6) + circle(120, 56, 30, C.sun) + rect(106, 82, 28, 18, C.slate, 4) +
  path('M112 54l8 10 8 -10M120 64v16') + path('M76 56h-20M164 56h20M86 24l-14 -12M154 24l14 -12M120 14v-4') + path('M68 214q52 -32 104 0'));

u('woher', floor + person(172, 88, { color: C.sage, arms: 'M28 46l12 30M-28 46l-6 38' }) + rect(114, 170, 46, 38, C.coral, 6) + path('M126 170v-10h22v10') +
  g(path('M0 32C-46 -14 -20 -44 0 -44S46 -14 0 32Z', C.plum) + path('M-9 -22q0 -12 10 -12q11 0 11 10q0 7 -11 11v5M1 5v1', 'none', ' stroke="#ffffff"'), 50, 90) +
  path('M50 134q10 62 56 58', 'none', ' stroke-dasharray="3 13" stroke-width="7"') + path('M92 178l18 14 -18 12'));

u('wie', g(head('flat'), 58, 138) + g(torso(C.slate), 58, 138) +
  path('M110 120h34v-10a12 12 0 1 1 20 0v10h16v34h-10a12 12 0 1 0 0 20h10v26h-70Z', C.sage) +
  path('M160 36h56v52h-18a13 13 0 1 0 -22 0h-16Z', C.sun) +
  path('M156 96q-12 2 -12 12M136 100l8 12 10 -10') +
  path('M58 58q0 -20 20 -20t20 17q0 12 -20 20v10M78 98v1', 'none', ' stroke-width="8"'));

u('gut', circle(120, 120, 92, C.sage, solid) +
  path('M86 116q28 -20 32 -62q2 -18 18 -12q18 10 4 52h40q20 2 16 18q-2 12 -14 12q12 10 4 22q-4 8 -12 8q8 12 -2 20q-4 5 -12 5q4 14 -12 17h-32q-18 0 -30 -12Z', C.skin) +
  rect(50, 108, 36, 92, C.slate, 8));
