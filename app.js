'use strict';

const KEY = 'germancards';
const SCHEMA = 1;
const DAY_INTERVALS = [0, 1, 3, 7, 14, 30, 60]; // box 0 is ten minutes
const TEN_MIN = 10 * 60 * 1000;
const AUDIO_CACHE = 'gc-audio';

const app = document.getElementById('app');
const $ = (sel, root = app) => root.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

let UNITS = [];
let CARDS = [];
const BY_ID = new Map();
let AUDIO = { files: {} };
let state;
let keyHandler = null;

/* ---------- storage ---------- */
function newProfile(n) {
  return { name: `Learner ${n}`, settings: { newPerDay: 10, direction: 'de-en', autoplay: true, theme: 'auto' }, cards: {}, today: { date: '', fresh: 0 } };
}
function loadState() {
  const fresh = { v: SCHEMA, active: 0, profiles: [newProfile(1), newProfile(2)] };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh;
    const data = JSON.parse(raw);
    if (data.v !== SCHEMA || !Array.isArray(data.profiles)) throw new Error('unknown schema');
    fresh.active = data.active === 1 ? 1 : 0;
    fresh.profiles = fresh.profiles.map((def, i) => {
      const p = data.profiles[i] || {};
      const cards = {};
      for (const [id, c] of Object.entries(p.cards || {})) {
        if (c && Number.isInteger(c.box) && c.box >= 0 && c.box < 7 && Number.isFinite(c.due)) cards[id] = { box: c.box, due: c.due };
      }
      return { name: String(p.name || def.name), settings: { ...def.settings, ...p.settings }, cards, today: { ...def.today, ...p.today } };
    });
  } catch (e) {
    console.warn('Saved progress could not be read', e);
    try { localStorage.setItem(`${KEY}.broken`, localStorage.getItem(KEY)); } catch { /* storage unavailable */ }
    notice('Saved progress could not be read, so the app started fresh.');
  }
  return fresh;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { notice('Progress cannot be saved in this browser (private mode or storage full).'); }
}
const me = () => state.profiles[state.active];

function notice(text) {
  const el = document.getElementById('notice');
  el.textContent = text;
  el.hidden = !text;
}

/* ---------- scheduling ---------- */
const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const startOfDay = (offset) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + offset); return d.getTime(); };
function freshToday() {
  const t = me().today;
  if (t.date !== dayKey()) { t.date = dayKey(); t.fresh = 0; }
  return t;
}
const nextBox = (id, grade) => {
  const box = me().cards[id]?.box ?? 0;
  return grade === 'again' ? 0 : Math.min(6, box + (grade === 'good' ? 1 : 2));
};
function rate(id, grade) {
  if (!me().cards[id]) freshToday().fresh++;
  const box = nextBox(id, grade);
  me().cards[id] = { box, due: box === 0 ? Date.now() + TEN_MIN : startOfDay(DAY_INTERVALS[box]) };
  save();
}
const dueCards = () => CARDS.filter((c) => me().cards[c.id] && me().cards[c.id].due <= Date.now())
  .sort((a, b) => me().cards[a.id].due - me().cards[b.id].due);
const seenCards = () => CARDS.filter((c) => me().cards[c.id]);
/* Units 1-9 and 12 in order; every sixth new card comes from unit 10 or 11, alternating. */
function newOrder() {
  const main = CARDS.filter((c) => c.unit <= 9 || c.unit === 12);
  const u10 = CARDS.filter((c) => c.unit === 10);
  const u11 = CARDS.filter((c) => c.unit === 11);
  const glue = [];
  for (let i = 0; i < Math.max(u10.length, u11.length); i++) { if (u10[i]) glue.push(u10[i]); if (u11[i]) glue.push(u11[i]); }
  const out = [];
  while (main.length || glue.length) {
    for (let i = 0; i < 5 && main.length; i++) out.push(main.shift());
    if (glue.length) out.push(glue.shift());
  }
  return out;
}
const newCards = () => newOrder().filter((c) => !me().cards[c.id]).slice(0, Math.max(0, me().settings.newPerDay - freshToday().fresh));

/* ---------- audio ---------- */
let ctx = null;
let source = null;
let playToken = 0;
function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      ctx = new AC();
    }
    if (ctx.state !== 'running') ctx.resume();
  } catch { /* speech synthesis still works */ }
}
addEventListener('pointerdown', unlockAudio, true);
addEventListener('keydown', unlockAudio, true);

const audioUrl = (key) => `audio/${key}.mp3?h=${AUDIO.files[key].hash}`;
function stopAudio() {
  playToken++;
  try { source?.stop(); } catch { /* already stopped */ }
  source = null;
  window.speechSynthesis?.cancel();
}
/* key is "words/<id>" or "sentences/<id>" */
async function play(key, text) {
  stopAudio();
  const token = playToken;
  const entry = AUDIO.files[key];
  if (entry && entry.text === text) {
    try {
      unlockAudio();
      const res = await fetch(audioUrl(key));
      if (!res.ok) throw new Error(res.status);
      const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
      if (token !== playToken) return;
      source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start();
      return;
    } catch (e) { console.warn('Audio file unavailable, using device voice', e); }
  }
  speak(text, token);
}
function germanVoices() {
  return new Promise((resolve) => {
    const find = () => speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('de'));
    if (speechSynthesis.getVoices().length) return resolve(find());
    const done = () => { clearTimeout(timer); speechSynthesis.removeEventListener('voiceschanged', done); resolve(find()); };
    const timer = setTimeout(done, 1500);
    speechSynthesis.addEventListener('voiceschanged', done);
  });
}
async function speak(text, token) {
  if (!('speechSynthesis' in window)) return notice('This browser cannot read text aloud, and there is no recording for this item yet.');
  const voices = await germanVoices();
  if (token !== playToken) return;
  if (!voices.length) return notice('No German voice on this device, so this item stays silent. You can add one in your system\'s speech settings.');
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voices.find((v) => v.lang.replace('_', '-') === 'de-DE') || voices[0];
  u.lang = 'de-DE';
  u.rate = 0.9;
  speechSynthesis.speak(u);
}
async function downloadAllAudio(status) {
  const keys = Object.keys(AUDIO.files);
  if (!keys.length) { status.textContent = 'There are no recordings to download yet.'; return; }
  if (!('caches' in window)) { status.textContent = 'This browser cannot store audio for offline use.'; return; }
  const cache = await caches.open(AUDIO_CACHE);
  let done = 0, failed = 0;
  for (const key of keys) {
    const url = audioUrl(key);
    // The host sometimes answers 503 during a long run of requests, so wait and try again.
    for (let attempt = 1; !(await cache.match(url)); attempt++) {
      try { await cache.add(url); } catch {
        if (attempt === 3) { failed++; break; }
        await new Promise((r) => setTimeout(r, attempt * 1500));
      }
    }
    status.textContent = `${++done} / ${keys.length} files`;
  }
  status.textContent = failed ? `Done, but ${failed} files failed. Try again when online.` : `All ${keys.length} recordings are stored.`;
}

/* ---------- helpers ---------- */
const germanHtml = (c) => `<span lang="de" class="${c.article ? `art-${c.article}` : ''}">${esc(c.speak)}</span>`;
const img = (c, alt = c.alt) => `<img src="img/${c.id}.svg" alt="${esc(alt)}" width="240" height="240">`;
const speaker = (label, cls) => `<button type="button" class="${cls}" aria-label="${label}">🔊 ${label}</button>`;
const playWord = (c) => play(`words/${c.id}`, c.speak);
const unitCards = (n) => CARDS.filter((c) => c.unit === n);

function screen(html, keys = null) {
  stopAudio();
  keyHandler = keys;
  app.innerHTML = html;
  document.getElementById('profile-btn').textContent = `👤 ${me().name}`;
  const heading = $('h1');
  if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  scrollTo(0, 0);
}

function backHtml(c) {
  const forms = c.forms ? `<p lang="de">${esc(c.forms.ich)} · ${esc(c.forms.du)} · ${esc(c.forms.er)}<br>Perfekt: ${esc(c.forms.perfekt)}</p>${c.forms.separable ? '<p class="muted">Separable verb: the prefix moves to the end.</p>' : ''}` : '';
  const plural = c.type === 'noun' && c.plural ? `<p>Plural: <span lang="de">${esc(c.plural)}</span></p>` : '';
  const kind = { cognate: 'Related word', 'false-friend': 'Watch out', mnemonic: 'Memory hook' };
  return `<div class="back">
    <p class="meaning">${esc(c.en)}</p>
    <p>/${esc(c.ipa)}/ · <span class="muted">say:</span> ${esc(c.say)}</p>
    ${plural}${forms}
    <div class="box"><p lang="de"><strong>${esc(c.sentence.de)}</strong></p><p>${esc(c.sentence.en)}</p>${speaker('Sentence', 'say-sentence')}</div>
    ${c.note ? `<div class="box"><p>${esc(c.note)}</p></div>` : ''}
    ${c.bridge ? `<div class="box"><p><strong>${kind[c.bridge.kind]}:</strong> ${esc(c.bridge.text)}</p></div>` : ''}
    ${c.family?.length ? `<div class="box"><strong>Word family</strong><ul>${c.family.map((f) => `<li lang="de">${esc(f)}</li>`).join('')}</ul></div>` : ''}
  </div>`;
}

/* ---------- home ---------- */
function home() {
  const due = dueCards().length;
  const fresh = newCards().length;
  const locked = seenCards().length < 4;
  const mode = (href, label, hint) => `<li>${locked
    ? `<button type="button" class="btn" disabled><strong>${label}</strong><span class="muted">${hint}</span></button>`
    : `<a class="btn" href="${href}"><strong>${label}</strong><span class="muted">${hint}</span></a>`}</li>`;
  screen(`<h1>Today</h1>
    <div class="counts"><div><b id="due">${due}</b>to review</div><div><b id="fresh">${fresh}</b>new</div></div>
    <a class="btn primary big" id="start" href="#/study">Start</a>
    <p class="muted">On iPhone or iPad, add the app to your Home Screen first and study from there. <a href="#/help">How and why</a></p>
    <h2>Practise</h2>
    <ul class="modes">
      ${mode('#/listen', 'Listen & pick', 'hear, then choose')}
      ${mode('#/article', 'der / die / das', 'article quiz')}
      ${mode('#/type', 'Type it', 'write the German')}
    </ul>
    ${locked ? '<p class="muted">Practice modes open once you have studied 4 cards.</p>' : ''}
    <h2>Units</h2>
    <ul class="units">${UNITS.map((u) => {
      const cards = unitCards(u.n);
      const seen = cards.filter((c) => me().cards[c.id]).length;
      const body = `<strong>${u.n}. ${esc(u.title)}</strong><br><span class="muted">${cards.length ? `${seen} of ${cards.length} started` : 'Coming soon'}</span>${cards.length ? `<progress max="${cards.length}" value="${seen}" aria-label="Unit ${u.n} progress"></progress>` : ''}`;
      return `<li>${cards.length ? `<a href="#/unit/${u.n}">${body}</a>` : `<span class="row">${body}</span>`}</li>`;
    }).join('')}</ul>`);
}

/* ---------- flashcards ---------- */
function study() {
  const queue = [...dueCards(), ...newCards()];
  let done = 0;
  const next = () => {
    if (!queue.length) {
      // A card rated "Again" whose ten minutes are running is not waited for.
      return screen(`<h1>${done ? 'Well done' : 'Nothing due'}</h1><p>${done ? `You answered ${done} times.` : 'Come back later, or practise a unit.'}</p><a class="btn primary big" href="#/">Home</a>`);
    }
    const c = queue.shift();
    flashcard(c, {
      title: `${queue.length + 1} left`,
      onRate: (grade) => {
        rate(c.id, grade);
        done++;
        if (grade === 'again') queue.splice(Math.min(3, queue.length), 0, c);
        next();
      },
    });
  };
  next();
}

function flashcard(c, { title, onRate, onStep }) {
  const dir = me().settings.direction;
  const reverse = dir === 'en-de' || (dir === 'mixed' && Math.random() < 0.5);
  let open = false;
  const front = reverse
    ? `${img(c, 'Picture clue')}<p class="word">${esc(c.en)}</p><p class="muted">Say it in German</p>`
    : `${img(c, 'Picture clue')}<p class="word">${germanHtml(c)}</p><div class="row-center">${speaker('Listen', 'say-word')}</div>`;
  const flip = () => {
    if (open) return;
    open = true;
    if (reverse) {
      $('.answer').innerHTML = `<p class="word">${germanHtml(c)}</p>${speaker('Listen', 'say-word')}`;
      if (me().settings.autoplay) playWord(c);
    }
    $('img').alt = c.alt;
    $('.answer').insertAdjacentHTML('beforeend', backHtml(c));
    $('.flip').hidden = true;
    const rateBar = $('.rate');
    if (rateBar) rateBar.hidden = false;
    wire();
  };
  const wire = () => {
    app.querySelectorAll('.say-word').forEach((b) => { b.onclick = () => playWord(c); });
    app.querySelectorAll('.say-sentence').forEach((b) => { b.onclick = () => play(`sentences/${c.id}`, c.sentence.de); });
  };
  const when = (g) => { const b = nextBox(c.id, g); return b === 0 ? '10 min' : `${DAY_INTERVALS[b]} d`; };
  screen(`<h1 class="muted">${esc(title)}</h1>
    <div class="card">${front}<div class="answer"></div></div>
    <p><button type="button" class="primary big flip">Show answer</button></p>
    ${onRate
      ? `<div class="rate" hidden>${['again', 'good', 'easy'].map((g, i) => `<button type="button" class="${g}" data-g="${g}">${i + 1} · ${g[0].toUpperCase() + g.slice(1)}<small>${when(g)}</small></button>`).join('')}</div>`
      : '<div class="row-center"><button type="button" class="prev">← Previous</button><button type="button" class="next">Next →</button></div>'}`,
  (e) => {
    if (e.code === 'Space') { e.preventDefault(); flip(); }
    else if (e.key.toLowerCase() === 's') { if (!reverse || open) playWord(c); }
    else if (onRate && open && ['1', '2', '3'].includes(e.key)) onRate(['again', 'good', 'easy'][e.key - 1]);
    else if (onStep && e.key === 'ArrowRight') onStep(1);
    else if (onStep && e.key === 'ArrowLeft') onStep(-1);
  });
  $('.flip').onclick = flip;
  if (onRate) app.querySelectorAll('.rate button').forEach((b) => { b.onclick = () => onRate(b.dataset.g); });
  else { $('.prev').onclick = () => onStep(-1); $('.next').onclick = () => onStep(1); }
  wire();
  if (!reverse && me().settings.autoplay) playWord(c);
}

/* ---------- unit page and free practice ---------- */
function unitPage(n) {
  const u = UNITS.find((x) => x.n === n);
  const cards = unitCards(n);
  if (!u || !cards.length) return home();
  screen(`<h1>${n}. ${esc(u.title)}</h1>
    ${u.tip ? `<div class="box">${esc(u.tip)}</div>` : ''}
    <p><a class="btn primary big" href="#/free/${n}">Browse the cards</a></p>
    <p class="muted">Browsing does not change your review schedule.</p>
    <table><tbody>${cards.map((c) => `<tr><td>${germanHtml(c)}</td><td>${esc(c.en)}</td><td class="muted">${me().cards[c.id] ? 'started' : 'new'}</td></tr>`).join('')}</tbody></table>`);
}
function freeStudy(n) {
  const cards = unitCards(n);
  if (!cards.length) return home();
  let i = 0;
  const step = (d) => { i = (i + d + cards.length) % cards.length; show(); };
  const show = () => flashcard(cards[i], { title: `Card ${i + 1} of ${cards.length}`, onStep: step });
  show();
}

/* ---------- quizzes ---------- */
function quiz(pool, render) {
  if (seenCards().length < 4 || !pool.length) {
    return screen('<h1>Not yet</h1><p>Study a few more flashcards first. This mode needs at least 4 cards you have seen (the article quiz also needs a noun among them).</p><a class="btn primary big" href="#/study">Study</a>');
  }
  const queue = shuffle(pool).slice(0, 20);
  const total = queue.length;
  let i = 0, score = 0;
  const next = () => {
    if (i >= total) return screen(`<h1>${score} of ${total} right</h1><p class="muted">Missed cards were added to your next review.</p><a class="btn primary big" href="#/">Home</a>`);
    const c = queue[i++];
    render(c, `${i} of ${total}`, (ok) => {
      if (ok) score++;
      else { me().cards[c.id].due = Date.now(); save(); }
      $('.after').hidden = false;
      $('.after button').onclick = next;
      $('.after button').focus();
    });
  };
  next();
}
const after = '<div class="after" hidden><p><button type="button" class="primary big">Next</button></p></div>';

function listen() {
  quiz(seenCards(), (c, count, answer) => {
    const others = shuffle(seenCards().filter((x) => x.id !== c.id)).slice(0, 3);
    const options = shuffle([c, ...others]);
    let done = false;
    screen(`<h1 class="muted">Listen & pick · ${count}</h1>
      <div class="row-center">${speaker('Play again', 'say-word primary')}</div>
      <div class="picks">${options.map((o, k) => `<button type="button" data-id="${o.id}">${img(o, o.alt)}</button>`).join('')}</div>
      <p class="result" role="status"></p>${after}`,
    (e) => { if (e.key.toLowerCase() === 's') playWord(c); });
    $('.say-word').onclick = () => playWord(c);
    app.querySelectorAll('.picks button').forEach((b) => {
      b.onclick = () => {
        if (done) return;
        done = true;
        const ok = b.dataset.id === c.id;
        $(`.picks [data-id="${c.id}"]`).classList.add('right');
        if (!ok) b.classList.add('wrong');
        $('.result').innerHTML = `${ok ? '✓ Right' : '✗ Not that one'}: ${germanHtml(c)} – ${esc(c.en)}`;
        answer(ok);
      };
    });
    playWord(c);
  });
}

function article() {
  quiz(seenCards().filter((c) => c.article), (c, count, answer) => {
    let done = false;
    screen(`<h1 class="muted">der / die / das · ${count}</h1>
      <div class="card">${img(c)}<p class="word" lang="de">___ ${esc(c.de)}</p><p>${esc(c.en)}</p></div>
      <div class="rate">${['der', 'die', 'das'].map((a) => `<button type="button" lang="de" class="art-${a}" data-a="${a}">${a}</button>`).join('')}</div>
      <p class="result" role="status"></p>${after}`);
    app.querySelectorAll('[data-a]').forEach((b) => {
      b.onclick = () => {
        if (done) return;
        done = true;
        const ok = b.dataset.a === c.article;
        $(`[data-a="${c.article}"]`).classList.add('right');
        if (!ok) b.classList.add('wrong');
        $('.result').innerHTML = `${ok ? '✓ Right' : '✗ It is'}: ${germanHtml(c)}`;
        playWord(c);
        answer(ok);
      };
    });
  });
}

const tidy = (s) => s.normalize('NFC').trim().toLowerCase().replace(/[.!?,]/g, '').replace(/\s+/g, ' ');
const ascii = (s) => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
function typeIt() {
  quiz(seenCards(), (c, count, answer) => {
    screen(`<h1 class="muted">Type it · ${count}</h1>
      <div class="card">${img(c, 'Picture clue')}<p class="word">${esc(c.en)}</p>${c.article ? '<p class="muted">Include the article.</p>' : ''}</div>
      <form><input type="text" lang="de" aria-label="German word" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
      <div class="row-center keys">${[...'äöüß'].map((ch) => `<button type="button" data-ch="${ch}">${ch}</button>`).join('')}<button type="submit" class="primary">Check</button></div></form>
      <p class="result" role="status"></p>${after}`);
    const input = $('input');
    input.focus();
    app.querySelectorAll('[data-ch]').forEach((b) => {
      b.onclick = () => { if (!input.readOnly) { input.setRangeText(b.dataset.ch, input.selectionStart, input.selectionEnd, 'end'); input.focus(); } };
    });
    $('form').onsubmit = (e) => {
      e.preventDefault();
      if (input.readOnly || !input.value.trim()) return;
      input.readOnly = true;
      $('[type=submit]').disabled = true;
      const given = tidy(input.value);
      const want = tidy(c.speak);
      const exact = given === want;
      const ok = exact || ascii(given) === ascii(want);
      input.classList.add(ok ? 'right' : 'wrong');
      // Capitals are not graded, but the correct spelling is always shown.
      $('.result').innerHTML = `${exact ? '✓ Right' : ok ? '✓ Accepted. Correct spelling' : '✗ The answer is'}: <strong>${germanHtml(c)}</strong>`;
      playWord(c);
      answer(ok);
    };
  });
}

/* ---------- info pages and settings ---------- */
const SOUNDS = [
  ['ä', 'like e in "bed", often held longer', 'spät', ''], ['ö', 'say "ay" with rounded lips', 'schön', 'oe'],
  ['ü', 'say "ee" with rounded lips', 'Tschüss', 'ue'], ['ß', 'a sharp s, as in "miss"', 'heißen', 's'],
  ['ch after e, i, ä, ö, ü', 'a soft hiss, like the h in "huge"', 'ich', 'hy'], ['ch after a, o, u', 'a throaty sound, as in Scottish "loch"', 'Nacht', 'kh'],
  ['sch', 'like "sh"', 'Entschuldigung', 'sh'], ['sp, st at the start', '"shp", "sht"', 'sprechen', 'shp, sht'],
  ['w', 'like English v', 'wie', 'v'], ['v', 'usually like f', 'verstehen', 'f'], ['z', 'like "ts" in "cats"', 'Zug', 'ts'],
  ['ei', 'like "eye"', 'nein', 'ai'], ['ie', 'a long "ee"', 'Sie', 'ee'],
];
function sounds() {
  screen(`<h1>Sounds</h1>
    <p>Each card shows IPA, the reliable guide, and a rough "say" spelling for English readers. In "say", capitals mark the stressed syllable.</p>
    <table><thead><tr><th>Letters</th><th>Sound</th><th>Example</th><th>In "say"</th></tr></thead>
    <tbody>${SOUNDS.map(([l, d, ex, s], i) => `<tr><td lang="de"><strong>${l}</strong></td><td>${esc(d)}</td><td><button type="button" lang="de" data-i="${i}">🔊 ${ex}</button></td><td>${s}</td></tr>`).join('')}</tbody></table>`);
  app.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => play('', SOUNDS[b.dataset.i][2]); });
}
function help() {
  screen(`<h1>Help</h1>
    <h2>iPhone and iPad: add to Home Screen first</h2>
    <p>Open this page in Safari, tap Share, choose <strong>Add to Home Screen</strong>, then study from that icon. The Home Screen app and the Safari tab keep <strong>separate</strong> progress, and Safari may delete the data of sites you have not opened for a while.</p>
    <h2>Android and computers</h2><p>Use your browser's "Install app" or "Add to Home screen", or simply bookmark the page.</p>
    <h2>Your progress</h2><p>It is stored only on this device. There are no accounts and no syncing. Clearing browser data erases it.</p>
    <h2>Keyboard</h2><p>Space shows the answer, 1 / 2 / 3 rate it, S plays the sound.</p>`);
}
function settings() {
  const s = me().settings;
  const opt = (v, label, cur) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${label}</option>`;
  screen(`<h1>Settings</h1>
    <p class="muted">These settings belong to the current learner.</p>
    <label class="field">Name<input type="text" id="s-name" maxlength="24" value="${esc(me().name)}"></label>
    <label class="field">Card direction<select id="s-dir">${opt('de-en', 'German → English', s.direction)}${opt('en-de', 'English → German', s.direction)}${opt('mixed', 'Mixed', s.direction)}</select></label>
    <label class="field">New cards per day<select id="s-new">${Array.from({ length: 16 }, (_, i) => opt(i + 5, i + 5, s.newPerDay)).join('')}</select></label>
    <label class="field">Play sound automatically<input type="checkbox" id="s-auto" ${s.autoplay ? 'checked' : ''}></label>
    <label class="field">Theme<select id="s-theme">${opt('auto', 'Follow device', s.theme)}${opt('light', 'Light', s.theme)}${opt('dark', 'Dark', s.theme)}</select></label>
    <h2>Offline audio</h2>
    <p><button type="button" id="s-dl">Download all audio</button></p><p id="s-status" role="status" class="muted"></p>
    <p><a href="#/help">Help</a></p>`);
  $('#s-name').onchange = (e) => { me().name = e.target.value.trim() || `Learner ${state.active + 1}`; save(); document.getElementById('profile-btn').textContent = `👤 ${me().name}`; };
  $('#s-dir').onchange = (e) => { s.direction = e.target.value; save(); };
  $('#s-new').onchange = (e) => { s.newPerDay = Number(e.target.value); save(); };
  $('#s-auto').onchange = (e) => { s.autoplay = e.target.checked; save(); };
  $('#s-theme').onchange = (e) => { s.theme = e.target.value; save(); applyTheme(); };
  $('#s-dl').onclick = async (e) => { const b = e.currentTarget; b.disabled = true; await downloadAllAudio($('#s-status')); b.disabled = false; };
}
function applyTheme() {
  const t = me().settings.theme;
  if (t === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
}

/* ---------- routing ---------- */
function route() {
  const [, page = '', arg] = location.hash.split('/');
  notice('');
  applyTheme();
  const pages = { study, listen, article, type: typeIt, sounds, settings, help, unit: () => unitPage(Number(arg)), free: () => freeStudy(Number(arg)) };
  (pages[page] || home)();
}
addEventListener('keydown', (e) => {
  if (!keyHandler || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.target.matches('input, select, textarea')) return;
  if (e.code === 'Space' && e.target.matches('button, a')) return; // the control handles it itself
  keyHandler(e);
});

async function json(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
}
async function boot() {
  state = loadState();
  try {
    UNITS = await json('data/units.json');
    const lists = await Promise.all(UNITS.filter((u) => u.ready).map((u) => json(`data/unit-${String(u.n).padStart(2, '0')}.json`)));
    CARDS = lists.flat();
    CARDS.forEach((c) => BY_ID.set(c.id, c));
  } catch (e) {
    console.error(e);
    app.innerHTML = '<p>The cards could not be loaded. Check your connection and reload.</p>';
    return;
  }
  AUDIO = await json('audio/manifest.json').catch(() => ({ files: {} }));
  document.getElementById('profile-btn').onclick = () => { state.active = 1 - state.active; save(); if (location.hash.length > 2) location.hash = '#/'; else route(); };
  addEventListener('hashchange', route);
  // Another tab may have saved newer progress.
  addEventListener('storage', (e) => { if (e.key === KEY) state = loadState(); });
  route();
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Offline mode unavailable', e));
}
boot();
