(function (root) {
"use strict";
const C = 7, R = 9, BS = "\\";
const DV = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const FCOL = { R: 1, G: 2, B: 4 };

function hashStr(s) {
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}
function rng(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const copyG = g => g.map(r => r.slice());
const isRot = c => c === "/" || c === BS;

function modelOf(lv, rows) { return { g: (rows || lv.rows).map(r => r.split("")), em: lv.em, req: lv.req }; }

function trace(m) {
  const g = m.g, segs = [], arr = new Map(), seen = new Set(), st = [], portals = {};
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const c = g[y][x]; if (c >= "1" && c <= "4") (portals[c] || (portals[c] = [])).push([x, y]); }
  m.em.forEach(([x, y, d, c]) => st.push([x, y, DV[d], c]));
  while (st.length) {
    let [x, y, d, mk] = st.pop();
    for (;;) {
      const k = x + "," + y + "," + d[0] + "," + d[1] + "," + mk;
      if (seen.has(k)) break; seen.add(k);
      const nx = x + d[0], ny = y + d[1];
      if (nx < 0 || ny < 0 || nx >= C || ny >= R || g[ny][nx] === "#") { segs.push([x, y, x + d[0] * 0.5, y + d[1] * 0.5, mk]); break; }
      segs.push([x, y, nx, ny, mk]);
      const c = g[ny][nx]; x = nx; y = ny;
      let key = x + "," + y; arr.set(key, (arr.get(key) || 0) | mk);
      if (c === "E") break;
      if (c === "/" || c === "a") d = [-d[1], -d[0]];
      else if (c === BS || c === "b") d = [d[1], d[0]];
      else if (c === "S") st.push([x, y, [-d[1], -d[0]], mk]);
      else if (c === "w") { if (d[0] !== 0) d = [-d[1], -d[0]]; }
      else if (c === "x") { if (d[0] !== 0) d = [d[1], d[0]]; }
      else if (c === "P") {
        const ps = []; if (mk & 1) ps.push([d, 1]); if (mk & 2) ps.push([[d[1], -d[0]], 2]); if (mk & 4) ps.push([[-d[1], d[0]], 4]);
        if (!ps.length) break;
        for (let i = 1; i < ps.length; i++) st.push([x, y, ps[i][0], ps[i][1]]);
        d = ps[0][0]; mk = ps[0][1];
      }
      else if (FCOL[c]) { mk &= FCOL[c]; if (!mk) break; }
      else if (c >= "1" && c <= "4") {
        const o = (portals[c] || []).find(q => q[0] !== x || q[1] !== y); if (!o) break;
        x = o[0]; y = o[1]; key = x + "," + y; arr.set(key, (arr.get(key) || 0) | mk);
      }
    }
  }
  const lit = new Set();
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (g[y][x] === "o" || g[y][x] === "T") {
    const key = x + "," + y, a = arr.get(key) || 0, rq = m.req && m.req[key];
    if (rq ? a === rq : a > 0) lit.add(key);
  }
  return { segs, lit, arr, vis: new Set(arr.keys()) };
}
function countCrystals(g) { let n = 0; g.forEach(r => r.forEach(c => { if (c === "o" || c === "T") n++; })); return n; }

const pop = v => { let c = 0; while (v) { c += v & 1; v >>= 1; } return c; };
function solveMasks(m) {
  const rot = []; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (isRot(m.g[y][x])) rot.push([x, y]);
  const tot = countCrystals(m.g), hh = { g: copyG(m.g), em: m.em, req: m.req }, masks = [];
  for (let k = 0; k < (1 << rot.length); k++) {
    rot.forEach(([x, y], i) => { hh.g[y][x] = (k >> i) & 1 ? BS : "/"; });
    if (trace(hh).lit.size === tot) masks.push(k);
  }
  return { rot, masks };
}
function solveInfo(m) {
  const { rot, masks } = solveMasks(m);
  if (!masks.length || rot.length > 12) return null;
  let sm = 0; rot.forEach(([x, y], i) => { if (m.g[y][x] === BS) sm |= 1 << i; });
  let best = 99, bm = 0; for (const k of masks) { const d = pop(k ^ sm); if (d < best) { best = d; bm = k; } }
  const sol = copyG(m.g); rot.forEach(([x, y], i) => { sol[y][x] = (bm >> i) & 1 ? BS : "/"; });
  return { par: best, sol: sol.map(r => r.join("")) };
}

const TIERS = ["Росток", "Побег", "Бутон", "Цветок", "Сад", "Оранжерея", "Дендрарий"];
function tierName(n) { return TIERS[Math.min(TIERS.length - 1, Math.floor(n / 6))]; }
function levelParams(n) {
  return {
    mirrors: Math.min(3 + Math.floor(n * 0.5), 11), walls: Math.min(2 + Math.floor(n / 2), 9),
    splitters: n < 3 ? 0 : Math.min(1 + Math.floor((n - 3) / 4), 4), crystals: Math.min(2 + Math.floor(n / 2.5), 8),
    emitters: n < 8 ? 1 : n < 20 ? 2 : 3, fixed: Math.min(1 + Math.floor(n / 6), 4),
    colors: n >= 5, filters: n >= 12 ? Math.min(1 + Math.floor((n - 12) / 6), 3) : 0, portals: n >= 10 ? (n >= 24 ? 2 : 1) : 0,
    prisms: n >= 9 ? (n >= 24 ? 2 : 1) : 0, oneway: n >= 7 ? Math.min(1 + Math.floor((n - 7) / 8), 3) : 0, timed: n >= 11 ? Math.min(1 + Math.floor((n - 11) / 10), 2) : 0
  };
}
function masterParams(k) { return Object.assign(levelParams(Math.min(26, 4 + Math.floor(k * 1.1))), { timed: 0 }); }
function eventParams(c, i) { return levelParams(i >= 5 ? 32 : 6 + c * 5 + i * 2); }

function scramble(m, r, minPar) {
  const rot = []; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (isRot(m.g[y][x])) rot.push([x, y]);
  if (rot.length < 1 || rot.length > 11) return null;
  const tot = countCrystals(m.g);
  if (trace(m).lit.size !== tot || tot < 1) return null;
  const { masks } = solveMasks(m);
  for (let t = 0; t < 16; t++) {
    const h = copyG(m.g); let sm = 0;
    rot.forEach(([x, y], i) => { if (r() < 0.6) h[y][x] = h[y][x] === "/" ? BS : "/"; if (h[y][x] === BS) sm |= 1 << i; });
    let best = 99, bm = 0; for (const k of masks) { const d = pop(k ^ sm); if (d < best) { best = d; bm = k; } }
    if (best >= minPar && best < 99) {
      const sol = copyG(m.g); rot.forEach(([x, y], i) => { sol[y][x] = (bm >> i) & 1 ? BS : "/"; });
      return { rows: h.map(row => row.join("")), sol: sol.map(row => row.join("")), em: m.em, req: m.req, par: best };
    }
  }
  return null;
}

function genOnce(r, p, relax) {
  const g = Array.from({ length: R }, () => Array(C).fill("."));
  const sides = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sides[i], sides[j]] = [sides[j], sides[i]]; }
  const em = [], pal = [1, 2, 4, 7];
  for (let i = 0; i < p.emitters; i++) {
    const s = sides[i]; let x, y, d;
    if (s === 0) { x = 0; y = 1 + Math.floor(r() * (R - 2)); d = 0; }
    else if (s === 1) { x = 1 + Math.floor(r() * (C - 2)); y = 0; d = 1; }
    else if (s === 2) { x = C - 1; y = 1 + Math.floor(r() * (R - 2)); d = 2; }
    else { x = 1 + Math.floor(r() * (C - 2)); y = R - 1; d = 3; }
    g[y][x] = "E"; em.push([x, y, d, p.colors ? pal[Math.floor(r() * 4)] : 7]);
  }
  const cells = [];
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (g[y][x] === ".") cells.push([x, y]);
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  const put = (n, f) => { for (let i = 0; i < n; i++) { const c = cells.pop(); if (!c) return; g[c[1]][c[0]] = f(i); } };
  put(p.walls, () => "#"); put(p.splitters, () => "S");
  for (let i = 0; i < p.portals; i++) put(2, () => String(i + 1));
  put(p.filters, () => "RGB"[Math.floor(r() * 3)]);
  put(p.prisms || 0, () => "P"); put(p.oneway || 0, () => (r() < 0.5 ? "w" : "x"));
  put(p.mirrors, () => (r() < 0.5 ? "/" : BS)); put(p.fixed, () => (r() < 0.5 ? "a" : "b"));
  const m = { g, em, req: {} }, tr = trace(m), cand = [];
  tr.vis.forEach(k => { const [x, y] = k.split(",").map(Number); if (g[y][x] === ".") cand.push([x, y]); });
  if (cand.length < p.crystals + 2) return null;
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
  for (let i = 0; i < p.crystals; i++) { const [x, y] = cand[i]; g[y][x] = i < Math.min(p.timed || 0, p.crystals - 1) ? "T" : "o"; m.req[x + "," + y] = tr.arr.get(x + "," + y); }
  if (trace(m).lit.size !== p.crystals) return null;
  return scramble(m, r, relax ? 1 : 2);
}

function generate(seed, params) {
  const p = Object.assign({}, params);
  for (let k = 0; k < 900; k++) {
    if (k === 300) p.crystals = Math.max(2, p.crystals - 1);
    if (k === 600) { p.walls = Math.max(0, p.walls - 2); p.splitters = Math.max(0, p.splitters - 1); p.filters = 0; }
    const res = genOnce(rng((seed + k * 104729) >>> 0), p, k > 450);
    if (res) { res.params = p; res.seed = seed; return res; }
  }
  return { rows: [".......", "E./....", ".......", "..o....", ".......", ".......", ".......", ".......", "......."], sol: [".......", "E.\\....", ".......", "..o....", ".......", ".......", ".......", ".......", "......."], em: [[0, 1, 0, 7]], req: { "2,3": 7 }, par: 1, params: p, seed, fallback: true };
}

function levelFromRows(rows, em, req) {
  const m = { g: rows.map(r => r.split("")), em, req }, si = solveInfo(m);
  if (!si) return null; return { rows, em, req, sol: si.sol, par: si.par, params: {}, seed: 0 };
}
function b64e(s) { const t = unescape(encodeURIComponent(s)); return (typeof btoa !== "undefined" ? btoa(t) : Buffer.from(t, "binary").toString("base64")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function b64d(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const t = typeof atob !== "undefined" ? atob(s) : Buffer.from(s, "base64").toString("binary"); return decodeURIComponent(escape(t)); }
function encodeLevel(lv) { return b64e(JSON.stringify({ r: lv.rows, e: lv.em, q: lv.req })); }
function decodeLevel(s) {
  try {
    const o = JSON.parse(b64d(s));
    if (!Array.isArray(o.r) || o.r.length !== R || o.r.some(r => typeof r !== "string" || r.length !== C || /[^.#/\\abSEoTRGBPwx1-4]/.test(r))) return null;
    if (!Array.isArray(o.e) || !o.e.length || o.e.length > 4) return null;
    return levelFromRows(o.r, o.e.map(a => a.map(Number)), o.q || {});
  } catch (e) { return null; }
}

const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const DAYS = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];
function dailyInfo(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number), wd = new Date(y, m - 1, d).getDay(), diff = (wd + 6) % 7, n = 6 + diff * 2;
  return { seed: hashStr("lg-daily-" + dateStr), params: levelParams(n), diff, n, hue: (30 + diff * 38) % 360, label: d + " " + MONTHS[m - 1] + ", " + DAYS[wd] };
}
function chaosParams(k) { return Object.assign(levelParams(Math.min(14, Math.floor(k * 0.7))), { timed: 0 }); }

function emojiArt(m, vis) {
  const out = [], col = { 1: "🟥", 2: "🟩", 4: "🟦", 3: "🟨", 5: "🟪", 6: "🟦", 7: "⬜" };
  for (let y = 0; y < R; y++) {
    let row = "";
    for (let x = 0; x < C; x++) {
      const c = m.g[y][x], k = x + "," + y;
      row += c === "o" || c === "T" ? "💎" : c === "#" ? "⬛" : c === "E" ? "🔦" : c === "S" ? "🔷" : (c >= "1" && c <= "4") ? "🌀" : FCOL[c] ? "🔶" : c === "P" ? "🔺" : (c === "w" || c === "x") ? "↔️" : "/\\ab".includes(c) ? "🪞" : vis.has(k) ? "✨" : "▪️";
    }
    out.push(row);
  }
  return out.join("\n");
}

const SEASONS = { winter: "Зимний сад", spring: "Весенний сад", summer: "Летний сад", autumn: "Осенний сад" };
function seasonOf(ds) { const m = +ds.split("-")[1]; return m === 12 || m <= 2 ? "winter" : m <= 5 ? "spring" : m <= 8 ? "summer" : "autumn"; }
function weekKey(ds) {
  const [y, m, d] = ds.split("-").map(Number), dt = new Date(Date.UTC(y, m - 1, d)), day = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1)), wk = Math.ceil(((dt - y0) / 86400000 + 1) / 7);
  return dt.getUTCFullYear() + "-W" + String(wk).padStart(2, "0");
}
const MONTH_NAMES = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
const CHAPTER_START = [1, 8, 15, 22], EVENT_TOTAL = 21;
const monthKey = ds => ds.slice(0, 7);
const daysInMonth = ds => { const [y, m] = ds.split("-").map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
const chapterOf = ds => { const d = +ds.split("-")[2]; return d <= 7 ? 0 : d <= 14 ? 1 : d <= 21 ? 2 : 3; };
const chapterLevels = c => (c === 3 ? 6 : 5);
const eventGoal = c => (c === 3 ? 15 : 12);
const eventName = ds => (+ds.split("-")[1] === 12 ? "Новогодний сад" : SEASONS[seasonOf(ds)]);
// Обучающие уровни. 0: два зеркала и два кристалла. 1: цвета (красный + синий = пурпур).
function tutorialLevel(k) {
  const g = Array.from({ length: R }, () => Array(C).fill(".")); let em, req;
  if (k === 1) { g[6][0] = "E"; g[6][3] = BS; g[2][6] = "E"; g[2][3] = BS; g[4][3] = "o"; em = [[0, 6, 0, 1], [6, 2, 2, 4]]; req = { "3,4": 5 }; }
  else { g[6][0] = "E"; g[6][3] = BS; g[4][3] = "o"; g[2][3] = BS; g[2][5] = "o"; em = [[0, 6, 0, 7]]; req = { "3,4": 7, "5,2": 7 }; }
  const lv = levelFromRows(g.map(r => r.join("")), em, req);
  lv.tutorial = k === 1 ? 2 : 1; return lv;
}
const API = { tutorialLevel, masterParams, eventParams, seasonOf, weekKey, SEASONS, MONTH_NAMES, CHAPTER_START, EVENT_TOTAL, monthKey, daysInMonth, chapterOf, chapterLevels, eventGoal, eventName, C, R, BS, DV, FCOL, trace, generate, levelParams, chaosParams, tierName, dailyInfo, emojiArt, hashStr, rng, modelOf, solveInfo, levelFromRows, encodeLevel, decodeLevel, scramble, countCrystals, isRot };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.LG = API;
})(typeof window !== "undefined" ? window : globalThis);
