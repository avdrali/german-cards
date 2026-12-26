# German Cards

Picture and sound flashcards for absolute beginners in German, with an English interface. Plain HTML, CSS and JavaScript; no accounts, no tracking. Progress stays on your device.

## Put it on your phone

- **iPhone / iPad:** open the page in Safari, tap Share, then **Add to Home Screen**, and study from that icon. Do this **first**: the Home Screen app and the Safari tab keep separate progress, and Safari may delete data of sites left unopened for a while.
- **Android:** open in Chrome, menu, **Install app** or **Add to Home screen**.

## Audio

Items without a recording use the device's German voice. To add ElevenLabs recordings, put `ELEVENLABS_API_KEY=...` in a `.env` file (never committed). The key needs text to speech, user (read) and voices (read) access; give it its own credit limit.

    node tools/generate-audio.mjs                      # estimate only
    node tools/generate-audio.mjs --run --kind words   # generate
    node tools/validate.mjs --stamp                    # check and bump the app version

The script skips existing files, keeps 200 credits in reserve and never uses usage-based billing.

## Development

    python3 -m http.server 8765
    node tools/validate.mjs

Picture previews: `tools/contact-sheet.html`.
