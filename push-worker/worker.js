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

export default {
  async fetch(req, env) {
    const cors = { "Access-Control-Allow-Origin": env.ALLOW_ORIGIN || "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type" };
    const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { ...cors, "content-type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const path = new URL(req.url).pathname;
    if (req.method !== "POST" || (path !== "/subscribe" && path !== "/unsubscribe")) return json({ error: "not found" }, 404);
    const text = await req.text();
    if (text.length > 4000) return json({ error: "too large" }, 413);
    let sub; try { sub = JSON.parse(text); } catch (e) { return json({ error: "bad json" }, 400); }
    if (path === "/unsubscribe") { if (sub && typeof sub.endpoint === "string") await env.SUBS.delete(await keyOf(sub.endpoint)); return json({ ok: true }); }
    if (!validSub(sub)) return json({ error: "bad subscription" }, 400);
    await env.SUBS.put(await keyOf(sub.endpoint), JSON.stringify({ endpoint: sub.endpoint, keys: sub.keys }));
    return json({ ok: true });
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(runDaily(env)); }
};
