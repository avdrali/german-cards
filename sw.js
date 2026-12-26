'use strict';
// Stamped by `node tools/validate.mjs --stamp` from the content of every cached file.
const VERSION = 'ff22cdd3ec';
const SHELL = `gc-shell-${VERSION}`;
const AUDIO = 'gc-audio';

const CORE = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'data/units.json',
  'icons/icon.svg', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'];

const fresh = (url) => new Request(url, { cache: 'reload' });

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await cache.addAll(CORE.map(fresh));
    const units = await (await cache.match('data/units.json')).json();
    for (const u of units.filter((x) => x.ready)) {
      const url = `data/unit-${String(u.n).padStart(2, '0')}.json`;
      await cache.add(fresh(url));
      const cards = await (await cache.match(url)).json();
      await cache.addAll(cards.map((c) => fresh(`img/${c.id}.svg`)));
    }
    await cache.add(fresh('audio/manifest.json'));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('gc-shell-') && key !== SHELL) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;

  if (url.pathname.endsWith('/audio/manifest.json')) {
    // Network first, so newly generated recordings appear without a new app version.
    event.respondWith((async () => {
      const cache = await caches.open(SHELL);
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res.ok) await cache.put('audio/manifest.json', res.clone());
        return res;
      } catch {
        return (await cache.match('audio/manifest.json')) || Response.error();
      }
    })());
    return;
  }
  if (url.pathname.endsWith('.mp3')) {
    // Cache on first play. The ?h= hash changes when a recording is replaced.
    event.respondWith((async () => {
      const cache = await caches.open(AUDIO);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.status === 200) await cache.put(req, res.clone());
      return res;
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(SHELL);
    return (await cache.match(req)) || fetch(req);
  })());
});
