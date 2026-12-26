// ElevenLabs audio generator (Node 20, no packages).
//   node tools/generate-audio.mjs [--unit 1,2] [--kind words|sentences] [--max-credits N]   estimate only
//   add --run to generate. --sample makes the voice trial. --voice ID, --model ID override.
import { readFileSync, writeFileSync, existsSync, renameSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const API = 'https://api.elevenlabs.io';
const RESERVE = 200;
const FORMAT = 'mp3_44100_64';
const VOICES = { lea: 'pMrwpTuGOma7Nubxs5jo', helmut: 'TUKJhQmz3RPYBNAgC5A1' };
const SAMPLE_TEXTS = ['der Schlüssel', 'die Universität', 'ich', 'sprechen'];
const SAMPLE_CAP = 150;

const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const die = (m) => { console.error(m); process.exit(1); };

const known = ['run', 'sample', 'unit', 'kind', 'max-credits', 'voice', 'model'];
for (const a of args) if (a.startsWith('--') && !known.includes(a.slice(2))) die(`Unknown option ${a}`);

function apiKey() {
  if (!existsSync(root + '.env')) return '';
  const line = readFileSync(root + '.env', 'utf8').split('\n').find((l) => l.trim().startsWith('ELEVENLABS_API_KEY='));
  return line ? line.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '') : '';
}
const KEY = apiKey();
const MODEL = opt('model', 'eleven_v4');
const VOICE = opt('voice', VOICES.helmut);
const maxCredits = Number(opt('max-credits', Infinity));
if (Number.isNaN(maxCredits) || maxCredits < 0) die('--max-credits needs a number');

async function remainingCredits() {
  if (!KEY) return null;
  const res = await fetch(`${API}/v1/user/subscription`, { headers: { 'xi-api-key': KEY } });
  if (!res.ok) { console.error(`Could not read the quota: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`); return null; }
  const s = await res.json();
  if (!Number.isFinite(s.character_count) || !Number.isFinite(s.character_limit)) return null;
  // Only the included quota counts. Usage-based billing is never used.
  return s.character_limit - s.character_count;
}

async function tts(voice, text) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${API}/v1/text-to-speech/${voice}?output_format=${FORMAT}`, {
      method: 'POST',
      headers: { 'xi-api-key': KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ text, model_id: MODEL, language_code: 'de' }),
    });
    if (res.status === 429 && attempt <= 4) {
      const wait = Number(res.headers.get('retry-after')) || attempt * 10;
      console.log(`Rate limited, waiting ${wait}s`);
      await new Promise((r) => setTimeout(r, wait * 1000));
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 400)}`);
    const data = Buffer.from(await res.arrayBuffer());
    const mp3 = data.length > 800 && (data.subarray(0, 3).toString() === 'ID3' || (data[0] === 0xff && (data[1] & 0xe0) === 0xe0));
    if (!mp3) throw new Error(`The response is not a usable mp3 (${data.length} bytes). Nothing saved.`);
    const cost = Number(res.headers.get('character-cost'));
    return { data, cost: Number.isFinite(cost) && res.headers.has('character-cost') ? cost : text.length };
  }
}
const write = (path, data) => { writeFileSync(`${path}.part`, data); renameSync(`${path}.part`, path); };

/* ---------- what to make ---------- */
const manifestPath = root + 'audio/manifest.json';
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const digest = (voice, text) => createHash('sha256').update(`${MODEL}|${voice}|de|${FORMAT}|${text}`).digest('hex').slice(0, 12);

let jobs = [];
if (flag('sample')) {
  for (const [name, voice] of Object.entries(VOICES)) {
    SAMPLE_TEXTS.forEach((text, i) => jobs.push({ voice, text, path: `tools/samples/${name}-${MODEL}-${i + 1}.mp3`, label: `${name}: ${text}` }));
  }
  jobs = jobs.filter((j) => !existsSync(root + j.path));
} else {
  const units = JSON.parse(readFileSync(root + 'data/units.json', 'utf8')).filter((u) => u.ready).map((u) => u.n);
  const wanted = opt('unit') ? opt('unit').split(',').map(Number) : units;
  for (const n of wanted) if (!units.includes(n)) die(`Unit ${n} has no data yet`);
  const kinds = opt('kind') ? [opt('kind')] : ['words', 'sentences'];
  if (kinds.some((k) => !['words', 'sentences'].includes(k))) die('--kind must be words or sentences');
  // All words first, then sentences, each in unit order.
  for (const kind of ['words', 'sentences'].filter((k) => kinds.includes(k))) {
    for (const n of [...wanted].sort((a, b) => a - b)) {
      for (const c of JSON.parse(readFileSync(`${root}data/unit-${String(n).padStart(2, '0')}.json`, 'utf8'))) {
        const key = `${kind}/${c.id}`;
        const text = kind === 'words' ? c.speak : c.sentence.de;
        const old = manifest.files[key];
        // An existing file is kept unless its text changed. A different --voice or --model alone never re-buys it.
        if (old && old.text === text && existsSync(`${root}audio/${key}.mp3`)) continue;
        jobs.push({ voice: VOICE, text, key, path: `audio/${key}.mp3` });
      }
    }
  }
}

const chars = jobs.reduce((n, j) => n + j.text.length, 0);
const remaining = await remainingCredits();
console.log(`${jobs.length} files, ${chars} characters (estimate: 1 credit each). Model ${MODEL}.`);
console.log(remaining === null
  ? `Remaining credits: unknown${KEY ? '' : ' (no ELEVENLABS_API_KEY in .env)'}.`
  : `Remaining credits: ${remaining}; spendable after the ${RESERVE} reserve: ${Math.max(0, remaining - RESERVE)}.`);

if (!flag('run')) { console.log('Estimate only. Add --run to generate.'); process.exit(0); }
if (remaining === null) die('The remaining quota cannot be read, so nothing is generated.');
let budget = Math.max(0, Math.min(remaining - RESERVE, maxCredits, flag('sample') ? SAMPLE_CAP : Infinity));

mkdirSync(root + 'tools/samples', { recursive: true });
let spent = 0, made = 0;
for (const job of jobs) {
  if (job.text.length > budget) { console.log('Budget reached.'); break; }
  let result;
  try { result = await tts(job.voice, job.text); }
  catch (e) { die(`Stopped at ${job.path}: ${e.message}\n${made} files made, ${spent} credits used.`); }
  write(root + job.path, result.data);
  made++;
  spent += result.cost;
  budget -= result.cost;
  if (job.key) {
    manifest.files[job.key] = { text: job.text, voice: job.voice, model: MODEL, hash: digest(job.voice, job.text) };
    write(manifestPath, JSON.stringify(manifest, null, 1) + '\n');
  }
  console.log(`${job.path}  (${result.cost} credits)`);
}
console.log(`Done: ${made}/${jobs.length} files, ${spent} credits used. Remaining now: ${await remainingCredits() ?? 'unknown'}.`);

if (flag('sample')) {
  const rows = Object.keys(VOICES).map((v) => `<h2>${v}</h2>` + SAMPLE_TEXTS.map((t, i) => `<p>${t}<br><audio controls src="${v}-${MODEL}-${i + 1}.mp3"></audio></p>`).join('')).join('');
  write(root + 'tools/samples/index.html', `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Voice trial</title><body style="font:16px system-ui">${rows}`);
  console.log('Listen: tools/samples/index.html');
}
