// Offline play, for the multi-file version (dist/). The single-file version at the root uses its own sw.js. tools/vite-game.ts fills in BUILD, FILES and CORE at build time.
// Each game version has its own cache holding every file of exactly that version, so offline play never mixes files from two versions.
const BUILD = '@build@', CORE = ['@core@'], FILES = ['@files@']; // CORE: enough to enter the game with Boxing; FILES: the rest
const PRE = 'punching-bag', CACHE = PRE + '-' + BUILD, HASHED = /\/assets\/[^/]+$/; // files in assets/ carry a content hash in the name: same name means same content

async function keep(cache, file) {
  const old = HASHED.test(new URL(file, self.registration.scope).pathname) && await caches.match(file); // if the previous version has it, copy it over instead of downloading again
  const res = old || await fetch(file, { cache: old === false ? 'no-cache' : 'default' });
  if (!res.ok) throw new Error(file + ' ' + res.status);
  await cache.put(file, res);
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), saver = navigator.connection && navigator.connection.saveData; // data saver: a chunk is cached only once play reaches it
  await Promise.all([...CORE, ...saver ? [] : FILES].map(f => keep(cache, f)));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const mine = (await caches.keys()).filter(k => k.startsWith(PRE) && k !== CACHE);
  await Promise.all(mine.slice(0, -1).map(k => caches.delete(k))); // keep the previous version: a tab still open needs its chunks, and the server has deleted them
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (HASHED.test(url.pathname)) {
      const hit = await cache.match(e.request) || await caches.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) e.waitUntil(cache.put(e.request, res.clone()));
      return res;
    }
    // Page, icons: online take the new one, offline use the cached one. The new page is not stored in this cache, because its chunks may not all be cached
    try { return await fetch(e.request) } catch (err) {
      const hit = await cache.match(e.request, { ignoreSearch: true }) || e.request.mode === 'navigate' && await cache.match('index.html');
      if (hit) return hit;
      throw err;
    }
  })());
});
