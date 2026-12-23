// Cloudflare Worker: хранит push-подписки и раз в день шлёт пуш без payload.
// Текст уведомления показывает service worker приложения (sw.js).
const enc = new TextEncoder();
const ALLOWED = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

const b64u = buf => { let s = ""; new Uint8Array(buf).forEach(c => (s += String.fromCharCode(c))); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const b64uJson = o => b64u(enc.encode(JSON.stringify(o)));
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
const keyOf = async endpoint => "sub:" + hex(await crypto.subtle.digest("SHA-256", enc.encode(endpoint)));

export async function vapidHeader(endpoint, env, now = Date.now()) {
  const aud = new URL(endpoint).origin;
  const key = await crypto.subtle.importKey("jwk", JSON.parse(env.VAPID_PRIVATE_JWK), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = b64uJson({ typ: "JWT", alg: "ES256" });
  const body = b64uJson({ aud, exp: Math.floor(now / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT || "mailto:admin@example.com" });
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head + "." + body));
  return "vapid t=" + head + "." + body + "." + b64u(sig) + ", k=" + env.VAPID_PUBLIC;
}

export async function sendPush(sub, env) {
  const res = await fetch(sub.endpoint, { method: "POST", headers: { Authorization: await vapidHeader(sub.endpoint, env), TTL: "43200", Urgency: "normal" } });
  return res.status;
}

function validSub(s) {
  try {
    const u = new URL(s.endpoint);
    return u.protocol === "https:" && ALLOWED.test(u.hostname) && typeof s.keys === "object" && s.keys && typeof s.keys.p256dh === "string" && typeof s.keys.auth === "string";
  } catch (e) { return false; }
}

export async function runDaily(env) {
  let cursor, sent = 0, removed = 0;
  do {
    const page = await env.SUBS.list({ prefix: "sub:", cursor });
    for (let i = 0; i < page.keys.length; i += 20) {
      const chunk = page.keys.slice(i, i + 20);
      await Promise.all(chunk.map(async k => {
        const raw = await env.SUBS.get(k.name); if (!raw) return;
        let sub; try { sub = JSON.parse(raw); } catch (e) { await env.SUBS.delete(k.name); return; }
        let st = 0; try { st = await sendPush(sub, env); } catch (e) {}
        if (st === 404 || st === 410) { await env.SUBS.delete(k.name); removed++; } else if (st >= 200 && st < 300) sent++;
      }));
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return { sent, removed };
}

// ---------- рейтинг ----------
const TTL = 60 * 86400;
const NICK = /^[\p{L}\p{N} _.\-]{2,16}$/u;
const kindKey = { daily: /^\d{4}-\d{2}-\d{2}$/, chaos: /^\d{4}-W\d{2}$/, stars: /^(all|\d{4}-W\d{2})$/ };
const better = (kind, a, b) => (kind === "stars" ? (b.stars > a.stars) : kind === "chaos" ? (b.score > a.score) : (b.moves < a.moves || (b.moves === a.moves && b.stars > a.stars)));
const sortFn = kind => (kind === "stars" ? (x, y) => y.stars - x.stars || x.t - y.t : kind === "chaos" ? (x, y) => y.score - x.score || x.t - y.t : (x, y) => x.moves - y.moves || y.stars - x.stars || x.t - y.t);
const lbKey = (kind, key, pid) => "lb:" + kind + ":" + key + ":" + pid;

export async function postScore(body, env) {
  const kind = body.kind, key = body.key, pid = body.pid;
  if (!kindKey[kind] || !kindKey[kind].test(String(key))) return { st: 400, o: { error: "bad key" } };
  if (!/^[a-z0-9]{6,12}$/.test(String(pid))) return { st: 400, o: { error: "bad id" } };
  const nick = String(body.nick || "").trim();
  if (!NICK.test(nick)) return { st: 400, o: { error: "bad nick" } };
  const rec = { nick, t: Date.now() };
  if (kind === "daily") {
    rec.moves = Math.floor(+body.moves); rec.stars = Math.floor(+body.stars);
    if (!(rec.moves >= 1 && rec.moves <= 400 && rec.stars >= 1 && rec.stars <= 3)) return { st: 400, o: { error: "bad result" } };
  } else if (kind === "stars") {
    rec.stars = Math.floor(+body.stars);
    if (!(rec.stars >= 1 && rec.stars <= 1000000)) return { st: 400, o: { error: "bad result" } };
  } else {
    rec.score = Math.floor(+body.score);
    if (!(rec.score >= 0 && rec.score <= 500)) return { st: 400, o: { error: "bad result" } };
  }
  const k = lbKey(kind, key, pid), prev = await env.SUBS.get(k), ttl = key === "all" ? 400 * 86400 : TTL;
  let old = null; try { old = prev ? JSON.parse(prev) : null; } catch (e) {}
  if (old && !better(kind, old, rec)) { if (old.nick !== nick) { old.nick = nick; await env.SUBS.put(k, JSON.stringify(old), { expirationTtl: ttl, metadata: old }); } return { st: 200, o: { ok: true, kept: true } }; }
  await env.SUBS.put(k, JSON.stringify(rec), { expirationTtl: ttl, metadata: rec });
  return { st: 200, o: { ok: true } };
}

export async function getTop(params, env) {
  const kind = params.get("kind"), key = params.get("key"), me = params.get("pid") || "";
  if (!kindKey[kind] || !kindKey[kind].test(String(key))) return { st: 400, o: { error: "bad key" } };
  const prefix = "lb:" + kind + ":" + key + ":", rows = []; let cursor, guard = 0;
  do { const page = await env.SUBS.list({ prefix, cursor }); page.keys.forEach(k => { if (k.metadata) rows.push(Object.assign({ pid: k.name.slice(prefix.length) }, k.metadata)); }); cursor = page.list_complete ? undefined : page.cursor; } while (cursor && ++guard < 5);
  rows.sort(sortFn(kind));
  const limit = Math.min(50, Math.max(1, +params.get("limit") || 20));
  const clean = r => ({ nick: r.nick, moves: r.moves, stars: r.stars, score: r.score });
  const top = rows.slice(0, limit).map((r, i) => Object.assign({ rank: i + 1 }, clean(r)));
  const idx = rows.findIndex(r => r.pid === me);
  return { st: 200, o: { top, total: rows.length, me: idx >= 0 ? Object.assign({ rank: idx + 1 }, clean(rows[idx])) : null } };
}

export async function getFriends(params, env) {
  const kind = params.get("kind"), key = params.get("key");
  if (!kindKey[kind] || !kindKey[kind].test(String(key))) return { st: 400, o: { error: "bad key" } };
  const ids = (params.get("ids") || "").split(",").filter(x => /^[a-z0-9]{6,12}$/.test(x)).slice(0, 20), out = [];
  for (const id of ids) { const v = await env.SUBS.get(lbKey(kind, key, id)); if (v) { try { const r = JSON.parse(v); out.push({ id, nick: r.nick, moves: r.moves, stars: r.stars, score: r.score }); } catch (e) {} } }
  out.sort(sortFn(kind));
  return { st: 200, o: { friends: out } };
}

export default {
  async fetch(req, env) {
    const cors = { "Access-Control-Allow-Origin": env.ALLOW_ORIGIN || "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "content-type" };
    const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { ...cors, "content-type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url), path = url.pathname;
    if (req.method === "GET" && path === "/top") { const r = await getTop(url.searchParams, env); return json(r.o, r.st); }
    if (req.method === "GET" && path === "/friends") { const r = await getFriends(url.searchParams, env); return json(r.o, r.st); }
    if (req.method !== "POST" || (path !== "/subscribe" && path !== "/unsubscribe" && path !== "/score")) return json({ error: "not found" }, 404);
    const text = await req.text();
    if (text.length > 4000) return json({ error: "too large" }, 413);
    let sub; try { sub = JSON.parse(text); } catch (e) { return json({ error: "bad json" }, 400); }
    if (path === "/score") { const r = await postScore(sub || {}, env); return json(r.o, r.st); }
    if (path === "/unsubscribe") { if (sub && typeof sub.endpoint === "string") await env.SUBS.delete(await keyOf(sub.endpoint)); return json({ ok: true }); }
    if (!validSub(sub)) return json({ error: "bad subscription" }, 400);
    await env.SUBS.put(await keyOf(sub.endpoint), JSON.stringify({ endpoint: sub.endpoint, keys: sub.keys }));
    return json({ ok: true });
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(runDaily(env)); }
};
