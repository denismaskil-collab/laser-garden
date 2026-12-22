const BUILD = "__BUILD__";
const CACHE = "laser-garden-" + BUILD;
const STATE = "lg-state";
const FILES = ["./", "index.html", "css/style.css", "js/config.js", "js/engine.js", "js/audio.js", "js/meta.js", "js/app.js", "manifest.webmanifest", "icons/favicon-32.png", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: "reload" })).catch(() => {})))));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("laser-garden-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", e => { if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting(); });

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req, { cache: "no-cache" }).then(res => {
      if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match("index.html")))
  );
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
