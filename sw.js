const BUILD = "__BUILD__";                         // подставляет GitHub Actions (хеш коммита)
const VERSION = "5.0.0";                           // запасная версия кэша: офлайн работает, даже если хеш не подставили
const STAMPED = BUILD.indexOf("__") !== 0;
const LOCAL = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(String(self.location && self.location.hostname || location.hostname || ""));
const DEV = LOCAL && !STAMPED;                     // кэш выключен только при локальной разработке
const CACHE = "laser-garden-" + (STAMPED ? BUILD : VERSION);
const STATE = "lg-state";
const CORE = ["./", "index.html", "css/style.css", "js/config.js", "js/engine.js", "js/audio.js", "js/meta.js", "js/app.js", "manifest.webmanifest"];
const EXTRA = ["icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon-32.png"];

// Установка: все основные файлы обязаны попасть в кэш. Если хоть один не скачался, установка падает и повторится позже,
// а не оставляет «частично закэшированное» приложение, которое не запустится без сети.
self.addEventListener("install", e => {
  if (DEV) return;
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(CORE.map(f => new Request(f, { cache: "reload" })));
    await Promise.all(EXTRA.map(f => c.add(new Request(f, { cache: "reload" })).catch(() => {})));
  }));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("laser-garden-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", e => { if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting(); });

// Приложение целиком берётся из кэша своей версии (cache-first): запуск мгновенный и работает без сети.
// Новая версия приезжает как новый service worker (хеш сборки меняется при каждом деплое) и включается кнопкой «Обновить» или при следующем запуске.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (DEV || req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === "navigate") {
      const page = (await cache.match("index.html")) || (await cache.match("./"));
      if (page) return page;
      try { return await fetch(req); } catch (err) { return new Response("Нет сети. Открой игру один раз с интернетом.", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } }); }
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) { return Response.error(); }
  })());
});

function today() { const d = new Date(), p = n => String(n).padStart(2, "0"); return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
async function readState() {
  try { const c = await caches.open(STATE), r = await c.match(new URL("lg-state.json", self.registration.scope)); return r ? await r.json() : {}; } catch (e) { return {}; }
}
self.addEventListener("push", e => {
  e.waitUntil((async () => {
    const st = await readState(), done = st.done === today(), streak = st.streak || 0;
    const title = done ? "Серия: " + streak + " 🔥" : "Ежедневный сад готов 🌱";
    const body = done ? "Сегодняшний сад уже пройден. Загляни в «Хаос» ⚡" : streak ? "Новая головоломка ждёт. Не потеряй серию из " + streak + " дн.!" : "Новая головоломка на сегодня. Разбуди кристаллы!";
    if (!done && self.navigator && self.navigator.setAppBadge) try { await self.navigator.setAppBadge(1); } catch (err) {}
    await self.registration.showNotification(title, { body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: "daily-garden", renotify: false, data: { url: done ? "./#chaos" : "./#daily" } });
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "./#daily";
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) { if ("focus" in c) { await c.focus(); c.postMessage({ type: url.includes("chaos") ? "open-chaos" : "open-daily" }); return; } }
    if (clients.openWindow) await clients.openWindow(url);
  })());
});
