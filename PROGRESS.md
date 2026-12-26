# Progress

## Done
- Pilot approved 2026-12-26 (pictures, layout, voice Helmut).
- Content U01-U12: 300 cards, 300 SVGs (tools/art/), tips, 81 word families; validate.mjs passes.
- Proofreading pass over all German; 19 doubtful IPA entries checked on de.wiktionary (Tschüss has no entry there).
- Audio: all 300 words and 158 sentences (voice Helmut, eleven_v4). Stopped at the API key's own 1300-credit cap.
- Local browser test: modes, two profiles, date advance, phone/tablet/desktop, light/dark, offline incl. audio.

## Remaining
- Publish to GitHub Pages (approved 2026-12-26), then live test.
- After 2027-01-02: 142 example sentences (raise the key's credit limit first):
  `node tools/generate-audio.mjs --run && node tools/validate.mjs --stamp`, commit, push.
- Not public (in .gitignore): .env, SONNET_PROMPT.md, tools/samples/, .claude/.
