// sw.js без подстановки хеша (деплой «просто файлами») обязан кэшировать приложение
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8");
if (!src.includes("__BUILD__")) { console.log("placeholder missing"); process.exit(1); }
const handlers = {}, opened = [], added = [];
const files = { "index.html": new Response("<html>ok</html>") };
const caches = { open: async n => { opened.push(n); return { match: async k => { const key = typeof k === "string" ? k : new URL(k.url).pathname.replace(/^.*\/laser-garden\//, ""); return files[key] ? files[key].clone() : undefined; }, add: async () => {}, put: async () => {}, addAll: async r => { added.push(r.length); } }; }, keys: async () => [], match: async () => undefined };
const selfObj = { addEventListener: (t, f) => { handlers[t] = f; }, registration: { scope: "https://x.github.io/laser-garden/" }, navigator: {}, clients: { claim() {} }, location: { hostname: "x.github.io", origin: "https://x.github.io" } };
new Function("self", "caches", "location", "URL", "Request", "Response", "fetch", "clients", src)(selfObj, caches, selfObj.location, URL, class { constructor(u) { this.url = u; } }, Response, async () => { throw new Error("offline"); }, selfObj.clients);
(async () => {
  let pr; handlers.install({ waitUntil: x => { pr = x; } }); await pr;
  let nr; handlers.fetch({ request: { method: "GET", url: "https://x.github.io/laser-garden/", mode: "navigate" }, respondWith: x => { nr = x; } });
  const txt = await (await nr).text();
  const ok = opened[0] === "laser-garden-5.3.2" && added[0] >= 8 && txt.includes("ok");
  console.log(JSON.stringify({ opened: opened[0], added: added[0], txt }));
  process.exit(ok ? 0 : 1);
})();
