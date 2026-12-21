(function (root) {
"use strict";
const C = 7, R = 9, BS = "\\";
const DIRS = { ">": [1, 0], "<": [-1, 0], "^": [0, -1], "v": [0, 1] };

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

function trace(g) {
  const segs = [], lit = new Set(), vis = new Set(), seen = new Set(), st = [];
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const c = g[y][x]; if (DIRS[c]) st.push([x, y, DIRS[c]]); }
  while (st.length) {
    let [x, y, d] = st.pop();
    for (;;) {
      const k = x + "," + y + "," + d[0] + "," + d[1];
      if (seen.has(k)) break; seen.add(k);
      const nx = x + d[0], ny = y + d[1];
      if (nx < 0 || ny < 0 || nx >= C || ny >= R || g[ny][nx] === "#") { segs.push([x, y, x + d[0] * 0.5, y + d[1] * 0.5]); break; }
      segs.push([x, y, nx, ny]);
      const c = g[ny][nx]; x = nx; y = ny; vis.add(x + "," + y);
      if (c === "o") lit.add(x + "," + y);
      else if (c === "/" || c === "a") d = [-d[1], -d[0]];
      else if (c === BS || c === "b") d = [d[1], d[0]];
      else if (c === "S") st.push([x, y, [-d[1], -d[0]]]);
      else if (DIRS[c]) break;
    }
  }
  return { segs, lit, vis };
}

const TIERS = ["Росток", "Побег", "Бутон", "Цветок", "Сад", "Оранжерея", "Дендрарий"];
function tierName(n) { return TIERS[Math.min(TIERS.length - 1, Math.floor(n / 6))]; }

function levelParams(n) {
  return {
    mirrors: Math.min(3 + Math.floor(n * 0.5), 11),
    walls: Math.min(2 + Math.floor(n / 2), 9),
    splitters: n < 3 ? 0 : Math.min(1 + Math.floor((n - 3) / 4), 4),
    crystals: Math.min(2 + Math.floor(n / 2.5), 8),
    emitters: n < 8 ? 1 : n < 20 ? 2 : 3,
    fixed: Math.min(1 + Math.floor(n / 6), 4)
  };
}

function genOnce(r, p, relaxPar) {
  const g = Array.from({ length: R }, () => Array(C).fill("."));
  const sides = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sides[i], sides[j]] = [sides[j], sides[i]]; }
  const used = new Set();
  for (let i = 0; i < p.emitters; i++) {
    const s = sides[i]; let x, y, ch;
    if (s === 0) { x = 0; y = 1 + Math.floor(r() * (R - 2)); ch = ">"; }
    else if (s === 1) { x = 1 + Math.floor(r() * (C - 2)); y = 0; ch = "v"; }
    else if (s === 2) { x = C - 1; y = 1 + Math.floor(r() * (R - 2)); ch = "<"; }
    else { x = 1 + Math.floor(r() * (C - 2)); y = R - 1; ch = "^"; }
    if (g[y][x] !== ".") return null;
    g[y][x] = ch; used.add(x + "," + y);
  }
  const cells = [];
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (g[y][x] === ".") cells.push([x, y]);
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  const put = (n, f) => { for (let i = 0; i < n; i++) { const c = cells.pop(); if (!c) return false; g[c[1]][c[0]] = f(); } return true; };
  put(p.walls, () => "#"); put(p.splitters, () => "S");
  put(p.mirrors, () => (r() < 0.5 ? "/" : BS));
  put(p.fixed, () => (r() < 0.5 ? "a" : "b"));
  const vis = trace(g).vis, cand = [];
  vis.forEach(k => { const [x, y] = k.split(",").map(Number); if (g[y][x] === ".") cand.push([x, y]); });
  if (cand.length < p.crystals + 2) return null;
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
  for (let i = 0; i < p.crystals; i++) g[cand[i][1]][cand[i][0]] = "o";
  if (trace(g).lit.size !== p.crystals) return null;
  const rot = [];
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (g[y][x] === "/" || g[y][x] === BS) rot.push([x, y]);
  if (rot.length < 2 || rot.length > 11) return null;
  const sol = g.map(row => row.slice());
  const hh = g.map(row => row.slice()), masks = [];
  for (let m = 0; m < (1 << rot.length); m++) {
    rot.forEach(([x, y], i) => { hh[y][x] = (m >> i) & 1 ? (g[y][x] === "/" ? BS : "/") : g[y][x]; });
    if (trace(hh).lit.size === p.crystals) masks.push(m);
  }
  const pop = v => { let c = 0; while (v) { c += v & 1; v >>= 1; } return c; };
  for (let t = 0; t < 14; t++) {
    const h = g.map(row => row.slice()); let sm = 0;
    rot.forEach(([x, y], i) => { if (r() < 0.6) { h[y][x] = h[y][x] === "/" ? BS : "/"; sm |= 1 << i; } });
    let best = 99, bm = 0;
    for (const m of masks) { const d = pop(m ^ sm); if (d < best) { best = d; bm = m; } }
    if (best >= (relaxPar ? 1 : 2) && best < 99) {
      rot.forEach(([x, y], i) => { sol[y][x] = (bm >> i) & 1 ? (g[y][x] === "/" ? BS : "/") : g[y][x]; });
      return { rows: h.map(row => row.join("")), sol: sol.map(row => row.join("")), par: best };
    }
  }
  return null;
}

function generate(seed, params) {
  let p = Object.assign({}, params);
  for (let k = 0; k < 900; k++) {
    if (k === 300) p.crystals = Math.max(2, p.crystals - 1);
    if (k === 600) { p.walls = Math.max(0, p.walls - 2); p.splitters = Math.max(0, p.splitters - 1); }
    const res = genOnce(rng((seed + k * 104729) >>> 0), p, k > 450);
    if (res) { res.params = p; res.seed = seed; return res; }
  }
  const rows = [".......", ">./....", ".......", "..o....", ".......", ".......", ".......", ".......", "......."];
  const sol = rows.slice(); sol[1] = ">.\\....";
  return { rows, sol, par: 1, params: p, seed, fallback: true };
}

const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const DAYS = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];
function dailyInfo(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const wd = new Date(y, m - 1, d).getDay();
  const diff = (wd + 6) % 7;
  const n = 6 + diff * 2;
  return { seed: hashStr("lg-daily-" + dateStr), params: levelParams(n), diff, n, hue: (30 + diff * 38) % 360, label: d + " " + MONTHS[m - 1] + ", " + DAYS[wd] };
}

function emojiArt(g, vis) {
  let out = [];
  for (let y = 0; y < R; y++) {
    let row = "";
    for (let x = 0; x < C; x++) {
      const c = g[y][x];
      row += c === "o" ? "💎" : c === "#" ? "⬜" : DIRS[c] ? "🔦" : c === "S" ? "🔷" : "/\\ab".includes(c) ? "🪞" : vis.has(x + "," + y) ? "🟦" : "⬛";
    }
    out.push(row);
  }
  return out.join("\n");
}

const API = { C, R, BS, DIRS, trace, generate, levelParams, tierName, dailyInfo, emojiArt, hashStr, rng };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.LG = API;
})(typeof window !== "undefined" ? window : globalThis);
