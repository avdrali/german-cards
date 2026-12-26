// Checks card data, pictures and audio. Run: node tools/validate.mjs [--stamp]
// --stamp writes the content hash into sw.js so browsers pick up a new version.
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(root + p, 'utf8');
const errors = [];
const warnings = [];
const fail = (m) => errors.push(m);

const prompt = read('tools/wordlist.md');
const block = prompt.split('<!-- WORDLIST START -->')[1].split('<!-- WORDLIST END -->')[0];
const wordlist = Object.fromEntries([...block.matchAll(/\*\*U(\d\d) [^*]*:\*\* (.+)/g)].map((m) => [Number(m[1]), m[2].split(';').map((s) => s.trim())]));

const units = JSON.parse(read('data/units.json'));
const ids = new Set();
let total = 0;
const families = [];
for (const u of units) {
  if (!u.ready) { warnings.push(`unit ${u.n} is not written yet`); continue; }
  if (!u.tip) fail(`unit ${u.n}: grammar tip missing`);
  if (u.tip.split(/\s+/).length > 80) fail(`unit ${u.n}: grammar tip over 80 words`);
  const cards = JSON.parse(read(`data/unit-${String(u.n).padStart(2, '0')}.json`));
  total += cards.length;
  if (cards.length !== 25) fail(`unit ${u.n}: ${cards.length} cards, expected 25`);
  const got = cards.map((c) => (c.article ? `${c.article} ` : '') + c.de);
  wordlist[u.n].forEach((w, i) => { if (got[i] !== w) fail(`unit ${u.n} #${i + 1}: expected "${w}", found "${got[i]}"`); });
  for (const c of cards) {
    const at = c.id;
    if (ids.has(c.id)) fail(`${at}: duplicate id`);
    ids.add(c.id);
    if (!new RegExp(`^u${String(u.n).padStart(2, '0')}-[a-z0-9-]+$`).test(c.id)) fail(`${at}: bad id`);
    for (const k of ['type', 'de', 'en', 'ipa', 'say', 'alt', 'speak']) if (!c[k]) fail(`${at}: ${k} is empty`);
    if (c.unit !== u.n) fail(`${at}: wrong unit number`);
    if (!c.sentence?.de || !c.sentence?.en) fail(`${at}: sentence missing`);
    else if (c.sentence.de.split(/\s+/).length > 8) fail(`${at}: sentence over 8 words`);
    if (c.type === 'noun') {
      if (!['der', 'die', 'das'].includes(c.article)) fail(`${at}: noun without article`);
      if (!c.plural && !c.note) fail(`${at}: no plural and no note explaining why`);
    }
    if (c.speak !== (c.article ? `${c.article} ` : '') + c.de) fail(`${at}: speak differs from article + word`);
    if (c.type === 'verb') for (const k of ['ich', 'du', 'er', 'perfekt']) if (!c.forms?.[k]) fail(`${at}: verb form ${k} missing`);
    if (c.type === 'verb' && typeof c.forms?.separable !== 'boolean') fail(`${at}: separable flag missing`);
    if (c.bridge && !['cognate', 'false-friend', 'mnemonic'].includes(c.bridge.kind)) fail(`${at}: unknown bridge kind`);
    if (c.family) { families.push(c.id); if (c.family.length > 3) fail(`${at}: more than 3 family words`); }
    const svg = `img/${c.id}.svg`;
    if (!existsSync(root + svg)) { fail(`${at}: picture missing`); continue; }
    const s = read(svg);
    if (!s.startsWith('<svg') || !s.includes('viewBox="0 0 240 240"') || !s.trim().endsWith('</svg>')) fail(`${at}: not a valid card SVG`);
    if (/<text|<script|href=/.test(s)) fail(`${at}: SVG contains text, script or links`);
    const tags = [];
    for (const [, close, name, self] of s.matchAll(/<(\/?)([a-zA-Z]+)[^<>]*?(\/?)>/g)) {
      if (close) { if (tags.pop() !== name) fail(`${at}: unbalanced SVG tags`); } else if (!self) tags.push(name);
    }
    if (tags.length) fail(`${at}: unclosed SVG tags`);
    if (Buffer.byteLength(s) > 4096) warnings.push(`${at}: picture is over 4 KB`);
  }
}
if (units.every((u) => u.ready) && total !== 300) fail(`${total} cards, expected 300`);

const manifest = JSON.parse(read('audio/manifest.json'));
for (const [key, e] of Object.entries(manifest.files)) {
  const file = `${root}audio/${key}.mp3`;
  if (!existsSync(file) || statSync(file).size < 800) fail(`audio ${key}: file missing or empty`);
  if (!e.text || !e.voice || !e.model || !e.hash) fail(`audio ${key}: manifest entry incomplete`);
}

// Version stamp: hash of everything the service worker keeps.
const cached = ['index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'data', 'img', 'icons'];
const hash = createHash('sha256').update(read('sw.js').replace(/const VERSION = '[^']*';/, ''));
for (const entry of cached) {
  const files = statSync(root + entry).isDirectory() ? readdirSync(root + entry).sort().map((f) => `${entry}/${f}`) : [entry];
  for (const f of files) hash.update(f).update(readFileSync(root + f));
}
const version = hash.digest('hex').slice(0, 10);
const sw = read('sw.js');
if (!sw.includes(`const VERSION = '${version}';`)) {
  if (process.argv.includes('--stamp')) writeFileSync(root + 'sw.js', sw.replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`));
  else fail('sw.js version is out of date: run node tools/validate.mjs --stamp');
}

console.log(`${total} cards, ${families.length} with a word family, ${Object.keys(manifest.files).length} audio files`);
for (const w of warnings) console.log(`note: ${w}`);
for (const e of errors) console.log(`ERROR: ${e}`);
console.log(errors.length ? `${errors.length} errors` : 'OK');
process.exit(errors.length ? 1 : 0);
