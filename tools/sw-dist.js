// Chơi được khi mất mạng, cho bản nhiều tệp (dist/). Bản một tệp ở gốc dùng sw.js riêng của nó. tools/vite-game.ts điền BUILD, FILES và CORE lúc dựng.
// Mỗi bản game có một kho riêng, chứa đủ mọi tệp của đúng bản đó, nên lúc mất mạng không bao giờ lẫn tệp của hai bản.
const BUILD = '@build@', CORE = ['@core@'], FILES = ['@files@']; // CORE: đủ để vào game bằng Boxing; FILES: phần còn lại
const PRE = 'punching-bag', CACHE = PRE + '-' + BUILD, HASHED = /\/assets\/[^/]+$/; // tệp trong assets/ có dấu nội dung trong tên: cùng tên là cùng nội dung

async function keep(cache, file) {
  const old = HASHED.test(new URL(file, self.registration.scope).pathname) && await caches.match(file); // bản trước đã có thì chép sang, khỏi tải lại
  const res = old || await fetch(file, { cache: old === false ? 'no-cache' : 'default' });
  if (!res.ok) throw new Error(file + ' ' + res.status);
  await cache.put(file, res);
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), saver = navigator.connection && navigator.connection.saveData; // tiết kiệm dữ liệu: gói nào chơi tới thì mới lưu
  await Promise.all([...CORE, ...saver ? [] : FILES].map(f => keep(cache, f)));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const mine = (await caches.keys()).filter(k => k.startsWith(PRE) && k !== CACHE);
  await Promise.all(mine.slice(0, -1).map(k => caches.delete(k))); // giữ lại bản liền trước: thẻ đang mở dở còn cần gói của nó, mà máy chủ đã xoá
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
    // Trang, biểu tượng: có mạng thì lấy bản mới, mất mạng thì dùng bản đã lưu. Không cất trang mới vào kho này, vì các gói của nó chưa chắc đã lưu đủ
    try { return await fetch(e.request) } catch (err) {
      const hit = await cache.match(e.request, { ignoreSearch: true }) || e.request.mode === 'navigate' && await cache.match('index.html');
      if (hit) return hit;
      throw err;
    }
  })());
});
