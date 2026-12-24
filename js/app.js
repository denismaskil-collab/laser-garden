(function () {
"use strict";
const { C, R, BS, DV, tutorialLevel, trace, generate, levelParams, chaosParams, masterParams, eventParams, seasonOf, weekKey, SEASONS, MONTH_NAMES, CHAPTER_START, EVENT_TOTAL, monthKey, daysInMonth, chapterOf, chapterLevels, eventGoal, eventName, tierName, dailyInfo, emojiArt, hashStr, rng, modelOf, encodeLevel, decodeLevel, scramble, countCrystals, isRot } = LG;
const { THEMES, ACHIEVEMENTS, TIPS, CBL, MASK_HUE } = LGMeta;
const $ = id => document.getElementById(id);
const cv = $("cv"); let g = cv.getContext("2d");
const rootEl = document.documentElement, KEY = "laser-garden-v2";

const DEF = () => ({ inf: { level: 0, stars: {} }, daily: {}, streak: { count: 0, last: "", best: 0 }, sound: true, music: true, vib: true, cb: false, rm: false, theme: "neon", tut: false, seen: {}, achv: {}, perfectRun: 0, noHintRun: 0, chaosBest: 0, wkBase: { k: "", v: 0 }, sent: {}, published: 0, solved: 0, notify: false, tut2: false, freezes: 0, freezeUsed: 0, unlock: {}, event: {}, master: { level: 0, best: 0 }, nick: "", pid: "", friends: [], rmUser: false, lowres: false, perfChecked: false, newThemes: [], offer: null, eventRew: {}, badges: {} });
let S = DEF();
try { S = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
if (!S.pid) { const al = "abcdefghjkmnpqrstuvwxyz23456789"; S.pid = Array.from({ length: 8 }, () => al[Math.floor(Math.random() * al.length)]).join(""); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} syncState(); };
LGAudio.enabled = S.sound; LGAudio.music = S.music; LGAudio.setTheme(S.theme);
const pad = n => String(n).padStart(2, "0");
const ds = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
let nowOv = null; const nowD = () => nowOv || new Date();
const today = () => ds(nowD());
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return ds(d); };
const dayNum = s => { const [y, m, d] = s.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
const dayDiff = (a, b) => dayNum(b) - dayNum(a);
const streakAlive = () => { if (!S.streak.last) return false; const g = dayDiff(S.streak.last, today()); return g <= 1 || (g === 2 && S.freezes > 0); };
const apiBase = () => { const c = window.LG_CONFIG || {}; return (c.API_URL || c.PUSH_URL || "").replace(/\/$/, ""); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const vib = p => { if (S.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
function syncState() {
  try {
    const t = today();
    if ("caches" in window) caches.open("lg-state").then(c => c.put(new URL("lg-state.json", location.href).href, new Response(JSON.stringify({ done: S.daily[t] ? t : "", streak: (S.streak.last === t || S.streak.last === yesterday()) ? S.streak.count : 0 }), { headers: { "content-type": "application/json" } }))).catch(() => {});
    if (navigator.setAppBadge) { if (S.notify && !S.daily[t]) navigator.setAppBadge(1).catch(() => {}); else if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); }
  } catch (e) {}
}
const theme = () => THEMES.find(t => t.id === (cur && cur.kind === "event" ? seasonOf(today()) : S.theme)) || THEMES[0];
const totalStars = () => Object.values(S.inf.stars).reduce((a, b) => a + b, 0);
function weekStars() { const k = weekKey(today()); if (!S.wkBase || S.wkBase.k !== k) { S.wkBase = { k, v: totalStars() }; save(); } return Math.max(0, totalStars() - S.wkBase.v); }
const baseUrl = () => location.href.split("#")[0].split("?")[0];

let W, H, D, cs, ox, oy, T = 0, cur = null, hue = 190, flash = 0, chaos = null, tutHand = null, vig = null, bloomC = null, bloomG = null;
const parts = [], rings = [], flies = [];
for (let i = 0; i < 60; i++) flies.push({ x: Math.random(), y: Math.random(), v: 0.008 + Math.random() * 0.03, p: Math.random() * 6.28, s: 0.8 + Math.random() * 2 });

let sabProbe = null;
function safeBottom() {
  try { if (!sabProbe) { sabProbe = document.createElement("div"); sabProbe.style.cssText = "position:fixed;left:0;bottom:0;width:1px;height:0;visibility:hidden;pointer-events:none;padding-bottom:env(safe-area-inset-bottom,0px)"; document.body.appendChild(sabProbe); } return parseFloat(getComputedStyle(sabProbe).paddingBottom) || 0; } catch (e) { return 0; }
}
function viewH() {
  let vh = innerHeight;
  if (isIOS && standalone() && typeof screen !== "undefined" && innerHeight > innerWidth) { const sh = Math.max(screen.width, screen.height); if (sh > vh && sh - vh < 120) vh = sh; }
  return vh;
}
function layout() {
  D = Math.min(devicePixelRatio || 1, S.lowres ? 1.5 : 2.5);
  const vw = innerWidth, vh = viewH();
  cv.style.width = vw + "px"; cv.style.height = vh + "px";
  W = cv.width = Math.round(vw * D); H = cv.height = Math.round(vh * D);
  const top = ($("hud").hidden ? 0 : $("hud").offsetHeight * D) + 10 * D, sab = safeBottom() * D;
  const bot = ($("editBar").hidden ? 24 * D + sab : $("editBar").offsetHeight * D + 12 * D);
  cs = Math.min(W / (C + 0.5), (H - top - bot) / (R + 0.2));
  ox = (W - cs * C) / 2; oy = top + ((H - top - bot) - cs * R) / 2;
  vig = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.78);
  vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(0,0,0,.5)");
  bloomC = bloomC || document.createElement("canvas"); bloomC.width = Math.max(8, W >> 3); bloomC.height = Math.max(8, H >> 3); bloomG = bloomC.getContext("2d");
}
addEventListener("resize", layout);
addEventListener("orientationchange", () => { setTimeout(layout, 120); setTimeout(layout, 500); });
if (window.visualViewport) visualViewport.addEventListener("resize", layout);
function setHue(h) { hue = h; rootEl.style.setProperty("--h", h); }
function cellXY(x, y) { return [ox + (x + 0.5) * cs, oy + (y + 0.5) * cs]; }

let tipTimer = 0;
function setTip(text, ms) { const t = $("tip"); clearTimeout(tipTimer); if (!text) { t.hidden = true; return; } t.innerHTML = "<div></div>"; t.firstChild.textContent = text; t.hidden = false; if (ms) tipTimer = setTimeout(() => { t.hidden = true; }, ms); }
let toastTimer = 0;
function toast(text, onClick) {
  const t = $("toast"); t.innerHTML = "<div></div>"; t.firstChild.textContent = text; t.hidden = false;
  if (onClick) { t.firstChild.className = "click"; t.firstChild.onclick = () => { t.hidden = true; clearTimeout(toastTimer); onClick(); }; }
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, onClick ? 9000 : 3800);
}

function show(name) {
  $("menu").hidden = name !== "menu"; $("hud").hidden = name === "menu"; $("editBar").hidden = name !== "edit";
  const ed = name === "edit"; const ms = cur && cur.kind === "master"; $("hUndo").hidden = ed || ms; $("hHint").hidden = ed || ms || (cur && cur.kind === "chaos"); $("hReset").hidden = ed;
  if (name === "menu") { LGAudio.setBoost(1); cur = null; chaos = null; tutHand = null; setTip(null); refreshMenu(); LGAudio.setMode("menu"); LGAudio.setTheme(S.theme); LGAudio.setTier(0); LGAudio.setBoost(1); LGAudio.setMood(false); setHue(theme().base); if (S.solved >= 3 && !S.seen.gardenHint) { S.seen.gardenHint = 1; save(); setTimeout(() => toast("🌱 Тапни по цветку в саду: он зазвучит. А если звёзд меньше трёх, тап по подписи откроет уровень, чтобы улучшить результат"), 700); } }
  else { LGAudio.setMode("play"); LGAudio.setProgress(0); }
  layout();
}
function featuresOf(lv) {
  const flat = lv.rows.join(""), cols = new Set(lv.em.map(e => e[3]));
  return { colors: cols.size > 1 || !cols.has(7) || /[RGB]/.test(flat), filter: /[RGB]/.test(flat), portal: /[1-4]/.test(flat), splitter: /S/.test(flat), fixed: /[ab]/.test(flat), multi: lv.em.length > 1, prism: /P/.test(flat), oneway: /[wx]/.test(flat), timed: /T/.test(flat) };
}
function buildCur(kind, arg, lv, title, sub) {
  const m = modelOf(lv), ang = c => (c === "/" ? -Math.PI / 4 : Math.PI / 4);
  const o = { kind, arg, lv, m, total: countCrystals(m.g), title, sub, moves: 0, undo: [], hintUsed: false, hint: null, over: false, stars: 0,
    rot: m.g.map(r => r.map(c => ({ a: ang(c), t: ang(c) }))), lit: new Set(trace(m).lit), feat: featuresOf(lv), charge: {}, t0: T };
  m.g.forEach((r, y) => r.forEach((c, x) => { if (c === "T") o.charge[x + "," + y] = 0; }));
  o.hasTimed = Object.keys(o.charge).length > 0; return o;
}
function musicFor(kind, arg) {
  let th = S.theme, tier = 0, boost = 1, tense = false;
  if (kind === "inf") tier = Math.floor(arg / 12);
  else if (kind === "daily") tier = dailyInfo(arg).diff;
  else if (kind === "chaos") boost = 1.2;
  else if (kind === "master") { tier = Math.floor(arg / 6); boost = 0.92; tense = true; }
  else if (kind === "event") { th = seasonOf(today()); tier = Math.floor(arg / 10) * 2 + (arg % 10) % 2; }
  LGAudio.setTheme(th); LGAudio.setTier(tier); LGAudio.setBoost(boost); LGAudio.setMood(tense);
}
function unlockTheme(id) { S.newThemes = S.newThemes || []; if (S.newThemes.indexOf(id) < 0) S.newThemes.push(id); S.offer = id; }
function offerTheme() {
  const id = S.offer; if (!id) return; S.offer = null; save();
  const t = THEMES.find(x => x.id === id); if (!t) return;
  LGAudio.achieve();
  sheet("<h2>Открыта тема «" + t.name + "»</h2><p>" + (t.season ? "Награда сезонного сада: у темы свои цвета и своя музыка." : "У каждой темы свои цвета и своя музыка.") + '</p><div class="btns"><button class="btn pri" id="thOn">Включить</button><button class="btn" id="thLater">Позже</button></div>');
  $("thOn").onclick = () => { S.theme = id; S.newThemes = (S.newThemes || []).filter(x => x !== id); save(); LGAudio.setTheme(cur && cur.kind === "event" ? seasonOf(today()) : id); if (!cur) setHue(t.base); $("sheet").hidden = true; toast("🎨 Тема «" + t.name + "» включена"); };
  $("thLater").onclick = () => { $("sheet").hidden = true; };
}
function openLevel(kind, arg, custom) {
  if (kind === "event" && Math.floor(arg / 10) > chapterOf(today())) { toast("Эта глава откроется " + CHAPTER_START[Math.floor(arg / 10)] + " числа"); return false; }
  if (kind === "daily" && arg === today() && S.daily[arg]) { toast("✅ Сегодняшний сад уже пройден. Следующий откроется через " + nextDailyIn()); return false; }
  let lv, title, sub, h; musicFor(kind, arg);
  if (kind === "inf") { lv = arg <= 1 ? tutorialLevel(arg) : generate(hashStr("inf-" + arg), levelParams(arg)); title = arg <= 1 ? "Обучение" : "Уровень " + (arg + 1); sub = arg === 0 ? "уровень 1" : arg === 1 ? "цвета" : tierName(arg); h = (theme().base + arg * 23) % 360; }
  else if (kind === "daily") { const di = dailyInfo(arg); lv = generate(di.seed, di.params); title = "Ежедневный сад"; sub = di.label; h = di.hue; }
  else if (kind === "chaos") { lv = generate(hashStr("chaos-" + chaos.seed + "-" + arg), chaosParams(arg)); title = "⚡ Хаос"; sub = ""; h = (arg * 41 + 300) % 360; }
  else if (kind === "master") { lv = generate(hashStr("master-" + arg), masterParams(arg)); title = "🎯 Мастер · " + (arg + 1); sub = ""; h = (arg * 29 + 260) % 360; }
  else if (kind === "event") { const t0 = today(), c = Math.floor(arg / 10), i = arg % 10; lv = generate(hashStr("event-" + monthKey(t0) + "-" + c + "-" + i), eventParams(c, i)); title = eventName(t0) + " · гл. " + (c + 1); sub = i >= 5 ? "🏁 финал месяца" : "уровень " + (i + 1) + "/" + chapterLevels(c); h = THEMES.find(t => t.id === seasonOf(t0)).base; }
  else { lv = custom; title = "Уровень друга"; sub = "идеал " + lv.par; h = 160; }
  cur = buildCur(kind, arg, lv, title, sub);
  if (kind === "master") cur.budget = lv.par + 1;
  if (kind === "event") cur.evMonth = monthKey(today());
  if (kind === "custom") cur.enc = encodeLevel(lv);
  parts.length = 0; rings.length = 0; flash = 0; tutHand = null;
  setHue(h); $("win").hidden = true; $("wMenu").hidden = false; show("play"); updateHUD(); LGAudio.setProgress(cur.lit.size / cur.total);
  if (kind === "master" && !S.seen.master) { S.seen.master = 1; save(); setTip("🎯 Мастер: ходов в обрез: идеал + 1. Без подсказок и отмены", 6000); }
  else if (kind === "inf" && arg === 0 && !S.tut) { cur.tutorial = 1; tutStage(); }
  else if (kind === "inf" && arg === 1 && !S.tut2) { cur.tutorial = 2; tutStage(); }
  else { setTip(null); const order = ["color", "filter", "portal", "prism", "oneway", "timed", "splitter", "fixed", "multi"], k = order.find(x => cur.feat[x] && !S.seen[x]); if (k) { S.seen[k] = 1; save(); setTip(TIPS[k], 7000); } }
}
function tutStage() {
  tutHand = null; const sol = cur.lv.sol;
  for (let y = 0; y < R && !tutHand; y++) for (let x = 0; x < C; x++) { const c = cur.m.g[y][x]; if (isRot(c) && sol[y][x] !== c) { tutHand = [x, y]; break; } }
  if (!tutHand) { setTip(null); return; }
  const T1 = ["👆 Тапни по зеркалу, чтобы повернуть его", "✨ Первый кристалл горит! Теперь поверни второе зеркало, чтобы зажечь и его"], T2 = ["🌈 Лучи бывают цветными. Кристалл просит пурпур (красный + синий). Поверни зеркало, чтобы направить красный луч в кристалл", "🔴 Одного красного мало: кристалл всё ещё тёмный. Теперь направь в него синий луч вторым зеркалом"];
  setTip((cur.tutorial === 2 ? T2 : T1)[cur.moves === 0 ? 0 : 1], 0);
}
function updateHUD() {
  if (!cur) return;
  if (cur.kind === "chaos" && chaos) { $("hTitle").textContent = "⚡ Хаос · " + Math.max(0, Math.ceil(chaos.t)) + " с"; $("hSub").textContent = "решено " + chaos.score + " · рекорд " + S.chaosBest; }
  else if (cur.kind === "master") { $("hTitle").textContent = cur.title; $("hSub").textContent = "ходы " + cur.moves + " из " + cur.budget + " · идеал " + cur.lv.par; }
  else if (cur.kind === "edit") { $("hTitle").textContent = "Редактор"; $("hSub").textContent = "кристаллов " + countCrystals(cur.m.g) + " · светятся " + cur.lit.size; }
  else { $("hTitle").textContent = cur.title; $("hSub").textContent = cur.sub + " · ходы " + cur.moves + " / идеал " + cur.lv.par; }
  $("hUndo").disabled = !cur.undo.length || cur.over; $("hHint").disabled = cur.over; $("hHint").classList.toggle("pulse", !!cur.hint);
}
function burst(x, y, n, h, sp) { if (S.rm) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = (30 + Math.random() * (sp || 220)) * D; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, h: h + Math.random() * 50 - 25, r: (1 + Math.random() * 2.5) * D }); } }
function ring(x, y, h, mx) { if (!S.rm) rings.push({ x, y, r: 0, l: 1, h, mx: mx || cs * 1.3 }); }

function flip(x, y, isUndo) {
  const c = cur.m.g[y][x]; cur.m.g[y][x] = c === "/" ? BS : "/"; cur.rot[y][x].t += Math.PI / 2;
  if (isUndo) { cur.moves = Math.max(0, cur.moves - 1); LGAudio.undo(); } else { cur.moves++; cur.undo.push([x, y]); LGAudio.click(); }
  vib(8); cur.hint = null;
  const [cx, cy] = cellXY(x, y); burst(cx, cy, 6, hue, 120); ring(cx, cy, hue, cs * 0.7);
  if (cur.tutorial) tutStage();
  check(); updateHUD();
  if (cur.kind === "master" && !cur.over && cur.moves >= cur.budget) failMaster();
}
function chargedAll() { for (const k in cur.charge) if (cur.charge[k] < 1) return false; return true; }
function tryWin() { if (cur && !cur.over && cur.kind !== "edit" && cur.total > 0 && cur.lit.size >= cur.total && chargedAll()) winLevel(); }
function updateCharge(dt) {
  for (const k in cur.charge) {
    const was = cur.charge[k], v = cur.lit.has(k) ? Math.min(1, was + dt / 1.5) : Math.max(0, was - dt * 1.2); cur.charge[k] = v;
    if (was < 1 && v >= 1) { const [x, y] = k.split(",").map(Number), [cx, cy] = cellXY(x, y); burst(cx, cy, 40, hue + 60); ring(cx, cy, hue + 60, cs * 1.6); LGAudio.note(x + y * 2 + 3, 2, 0.2); vib([20]); }
  }
  tryWin();
}
function failMaster() {
  cur.over = true; cur.failed = true; LGAudio.fail(); vib([60, 40, 60]);
  $("wStars").hidden = true; $("wTitle").textContent = "Ходы закончились";
  $("wText").textContent = "Уровень " + (cur.arg + 1) + "\nидеал: " + cur.lv.par + " · лимит: " + cur.budget; $("wText").style.whiteSpace = "pre-line";
  $("wNext").hidden = false; $("wNext").textContent = "Ещё раз"; $("wShare").hidden = $("wCard").hidden = true; $("wNote").textContent = ""; $("win").hidden = false;
}
function check() {
  const r = trace(cur.m), prev = cur.lit;
  r.lit.forEach(k => { if (!prev.has(k)) { const [x, y] = k.split(",").map(Number), [cx, cy] = cellXY(x, y); burst(cx, cy, 30, hue + 30); ring(cx, cy, hue + 30); LGAudio.note(x + y * 2, 1.6); vib(15); } });
  cur.lit = r.lit; LGAudio.setProgress(cur.total ? cur.lit.size / cur.total : 0);
  tryWin();
}
function checkAch(extra) {
  const ctx = Object.assign({ totalStars: totalStars(), colors: false, portal: false }, extra || {});
  ACHIEVEMENTS.forEach(a => { if (!S.achv[a.id] && a.ok(S, ctx)) { S.achv[a.id] = Date.now(); LGAudio.achieve(); toast("🏆 " + a.n + ": " + a.d); } });
}
function winLevel() {
  cur.over = true; weekStars(); const starsBefore = totalStars();
  const par = cur.lv.par; let stars = cur.moves <= par ? 3 : cur.moves <= par + 2 ? 2 : 1;
  if (cur.hintUsed) stars = Math.min(stars, 2);
  cur.stars = stars; flash = S.rm ? 0 : 1; vib([30, 50, 30, 50, 90]); if (cur.tutorial) { tutHand = null; setTip(null); }
  const n = S.rm ? 2 : 6;
  for (let i = 0; i < n; i++) setTimeout(() => { const x = ox + Math.random() * cs * C, y = oy + Math.random() * cs * R; burst(x, y, 45, hue + i * 35, 300); ring(x, y, hue + i * 35, cs * 2); }, i * 130);
  if (cur.kind === "chaos") {
    chaos.score++; chaos.t = Math.min(130, chaos.t + 8); LGAudio.chord(0);
    if (chaos.score > S.chaosBest) { S.chaosBest = chaos.score; if (!chaos.rec) { chaos.rec = true; if (chaos.prevBest > 0) toast("🏆 Новый рекорд «Хаоса»!"); } checkAch(); save(); }
    updateHUD();
    setTimeout(() => { if (cur && cur.kind === "chaos" && chaos && !chaos.done) { chaos.k++; openLevel("chaos", chaos.k); } }, 700); return;
  }
  LGAudio.chord(2);
  if (cur.kind === "inf") { S.inf.stars[cur.arg] = Math.max(S.inf.stars[cur.arg] || 0, stars); S.inf.level = Math.max(S.inf.level, cur.arg + 1); S.solved++; if (cur.arg === 0) S.tut = true; if (cur.arg === 1) { S.tut2 = true; S.seen.color = 1; } setTimeout(submitStars, 600); }
  else if (cur.kind === "daily") {
    const date = cur.arg, prev = S.daily[date];
    if (!prev && date === today()) {
      const gap = S.streak.last ? dayDiff(S.streak.last, date) : 99;
      if (gap === 1) S.streak.count++;
      else if (gap === 2 && S.freezes > 0) { S.freezes--; S.freezeUsed = (S.freezeUsed || 0) + 1; S.streak.count++; setTimeout(() => toast("❄️ Заморозка спасла твою серию!"), 600); }
      else if (gap !== 0) S.streak.count = 1;
      S.streak.last = date; S.streak.best = Math.max(S.streak.best || 0, S.streak.count);
      if (S.streak.count > 0 && S.streak.count % 7 === 0 && S.freezes < 3) { S.freezes++; setTimeout(() => toast("❄️ Новая заморозка серии! Теперь их " + S.freezes), 2200); }
    }
    if (!prev || stars > prev.stars || (stars === prev.stars && cur.moves < prev.moves)) S.daily[date] = { stars, moves: cur.moves, par };
    S.solved++;
    if (date === today()) submitScore("daily", date, { moves: cur.moves, stars });
  }
  else if (cur.kind === "master") { S.master.level = Math.max(S.master.level, cur.arg + 1); S.master.best = Math.max(S.master.best, cur.arg + 1); S.solved++; }
  else if (cur.kind === "event") eventWin(stars);
  S.perfectRun = stars === 3 ? S.perfectRun + 1 : 0; S.noHintRun = cur.hintUsed ? 0 : S.noHintRun + 1;
  THEMES.filter(t => !t.season && t.need > 0 && starsBefore < t.need && totalStars() >= t.need).forEach(t => unlockTheme(t.id));
  checkAch({ colors: cur.feat.colors, portal: cur.feat.portal, prism: cur.feat.prism, timed: cur.feat.timed }); save(); updateHUD(); setTimeout(showWin, 1200);
}
function eventWin(stars) {
  const mk = cur.evMonth, c = Math.floor(cur.arg / 10), i = cur.arg % 10, sn = seasonOf(mk + "-01");
  const st = S.event[mk] = S.event[mk] || [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]];
  const sum = a => a.reduce((x, y) => x + y, 0), was = st[c].every(v => v > 0), wasGold = sum(st[c]) >= eventGoal(c);
  st[c][i] = Math.max(st[c][i], stars); S.solved++;
  const done = st[c].every(v => v > 0), gold = done && sum(st[c]) >= eventGoal(c), rk = mk + ":" + c; S.eventRew = S.eventRew || {};
  if (done && !was) { S.eventRew[rk] = { gold: false }; setTimeout(() => toast("🌼 Глава " + (c + 1) + " пройдена: в саду вырос сезонный цветок!"), 1500); }
  if (gold && !(done && wasGold && was)) { (S.eventRew[rk] = S.eventRew[rk] || {}).gold = true; setTimeout(() => toast("✨ Золотой цветок главы " + (c + 1) + "!"), done && !was ? 4500 : 1500); }
  if (st.every(ch => ch.every(v => v > 0)) && !S.badges[mk]) {
    S.badges[mk] = 1; if (!S.unlock[sn]) { S.unlock[sn] = 1; unlockTheme(sn); }
    setTimeout(() => LGAudio.chord(4), 1400); setTimeout(() => toast("🏅 Значок месяца «" + MONTH_NAMES[+mk.split("-")[1] - 1] + "» получен!"), 7500);
  }
}
function leaveChaos() { if (chaos && !chaos.done && chaos.score > 0) { chaos.done = true; submitScore("chaos", weekKey(today()), { score: chaos.score }); } }
function startChaos() { chaos = { seed: (Math.random() * 1e9) | 0, t: 90, score: 0, k: 0, done: false, prevBest: S.chaosBest, rec: false }; openLevel("chaos", 0); setTip("⚡ 90 секунд. Каждый решённый уровень добавляет 8 секунд", 5000); }
function endChaos() {
  if (!chaos || chaos.done) return; chaos.done = true; cur.over = true;
  S.chaosBest = Math.max(S.chaosBest, chaos.score); checkAch(); save(); submitScore("chaos", weekKey(today()), { score: chaos.score }); $("wShare").hidden = $("wCard").hidden = false; LGAudio.fail(); vib([60, 40, 60]);
  $("wStars").hidden = true; $("wTitle").textContent = "Время вышло ⏱";
  $("wText").textContent = "Решено: " + chaos.score + "\nРекорд: " + S.chaosBest + (chaos.rec && chaos.prevBest > 0 ? "\n🏆 Новый рекорд!" : ""); $("wText").style.whiteSpace = "pre-line";
  $("wNext").hidden = false; $("wNext").textContent = "Ещё раз"; $("wNote").textContent = ""; $("win").hidden = false;
}
function showWin() {
  if (!cur) return;
  $("wStars").hidden = false; $("wNext").textContent = "Дальше"; $("wMenu").hidden = !!cur.fromGarden; $("wShare").hidden = $("wCard").hidden = false;
  const st = $("wStars").children; for (let i = 0; i < 3; i++) { st[i].classList.remove("on"); void st[i].offsetWidth; if (i < cur.stars) st[i].classList.add("on"); }
  $("wTitle").textContent = cur.tutorial === 1 ? "Обучение пройдено!" : cur.tutorial === 2 ? "Цвета освоены!" : cur.stars === 3 ? "Идеально!" : "Свет найден";
  let t = "Ходов: " + cur.moves + " · идеал: " + cur.lv.par;
  if (cur.tutorial === 1) t += "\n⭐ Три звезды дают за идеальное число ходов\n💡 Подсказка и ↶ отмена всегда сверху\n🌱 За каждый уровень в меню вырастет цветок";
  if (cur.tutorial === 2) t += "\n🔴 + 🔵 = пурпур\n🟢 + 🔴 = жёлтый, 🟢 + 🔵 = голубой\n⚪ все три цвета = белый\nКристалл светится, только когда цвет совпал с нарисованным";
  if (cur.hintUsed) t += "\nПодсказка использована: максимум 2 звезды";
  if (cur.kind === "daily") t += "\nСерия дней: " + S.streak.count + " 🔥";
  if (cur.challenge) t += "\nЦель друга: " + cur.challenge + " ход." + (cur.moves <= cur.challenge ? " Побит! 🏁" : "");
  $("wText").textContent = t; $("wText").style.whiteSpace = "pre-line";
  if (S.offer) setTimeout(offerTheme, 700);
  $("wNext").hidden = ["inf", "master", "event"].indexOf(cur.kind) < 0 && !cur.fromGarden; if (cur.fromGarden) $("wNext").textContent = "В меню"; else if (cur.kind === "event" && (cur.arg % 10) + 1 >= chapterLevels(Math.floor(cur.arg / 10))) $("wNext").textContent = "К сезону"; $("wNote").textContent = ""; $("win").hidden = false;
}

function shareLink() {
  const b = baseUrl();
  if (cur.kind === "master" || cur.kind === "event") return b;
  if (cur.kind === "inf") return b + "#l=" + cur.arg + "&m=" + cur.moves;
  if (cur.kind === "daily") return b + "#d=" + cur.arg + "&m=" + cur.moves;
  if (cur.kind === "custom") return b + "#e=" + cur.enc;
  return b + (chaos ? "#x=" + chaos.score : "");
}
function shareText() {
  if (cur.kind === "chaos") return "⚡ Laser Garden · Хаос\nРешено уровней за время: " + chaos.score + " (рекорд " + S.chaosBest + ")\n" + shareLink();
  const star = "⭐".repeat(cur.stars), vis = trace(cur.m).vis;
  const head = cur.kind === "master" ? "🎯 Laser Garden · Мастер, уровень " + (cur.arg + 1) : cur.kind === "event" ? "🎄 Laser Garden · " + cur.title + ", уровень " + (cur.arg + 1) : cur.kind === "inf" ? "🔦 Laser Garden · уровень " + (cur.arg + 1) : cur.kind === "daily" ? "🔦 Laser Garden · ежедневный " + cur.arg.split("-").reverse().join(".") : "🔦 Laser Garden · уровень друга";
  return head + "\n" + star + " · " + cur.moves + " ход. (идеал " + cur.lv.par + ")" + (cur.kind === "daily" ? " · серия " + S.streak.count + "🔥" : "") + "\n\n" + emojiArt(cur.m, vis) + "\n\nПобей мой результат: " + shareLink();
}
async function share() {
  const text = shareText();
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); $("wNote").textContent = "Скопировано в буфер обмена"; } catch (e) { $("wNote").textContent = "Не удалось скопировать"; }
}
function renderCard() {
  const cw = 1080, chh = 1350, c2 = document.createElement("canvas"); c2.width = cw; c2.height = chh;
  const sv = { g, W, H, D, cs, ox, oy, T };
  g = c2.getContext("2d"); W = cw; H = chh; D = 2.4; T = 3;
  const bg = g.createRadialGradient(cw / 2, chh * 0.42, 0, cw / 2, chh * 0.42, chh * 0.9); bg.addColorStop(0, "hsl(" + hue + ",55%,14%)"); bg.addColorStop(1, theme().bg); g.fillStyle = bg; g.fillRect(0, 0, cw, chh);
  g.globalCompositeOperation = "lighter"; const r = rng(7);
  for (let i = 0; i < 90; i++) { g.fillStyle = "hsla(" + (hue + 20) + ",90%,70%," + (0.1 + r() * 0.3) + ")"; g.beginPath(); g.arc(r() * cw, r() * chh, 1 + r() * 3, 0, 6.28); g.fill(); }
  g.globalCompositeOperation = "source-over"; g.textAlign = "center"; g.fillStyle = "#fff"; g.font = "bold 84px system-ui,sans-serif"; g.fillText("Laser Garden", cw / 2, 130);
  g.font = "38px system-ui,sans-serif"; g.fillStyle = "#b9a7d1"; g.fillText(cur.kind === "daily" ? "Ежедневный · " + cur.sub : cur.kind === "inf" ? "Уровень " + (cur.arg + 1) + " · " + cur.sub : cur.kind === "chaos" ? "Режим «Хаос»" : cur.kind === "master" ? "Мастер · уровень " + (cur.arg + 1) : cur.kind === "event" ? cur.title : "Уровень друга", cw / 2, 195);
  cs = Math.min(cw * 0.9 / C, chh * 0.56 / R); ox = (cw - cs * C) / 2; oy = 250; drawBoard(0);
  const yy = oy + cs * R + 100; g.fillStyle = "#fff"; g.font = "bold 92px system-ui,sans-serif";
  if (cur.kind === "chaos") g.fillText("⚡ " + chaos.score + " уровней", cw / 2, yy); else g.fillText("⭐".repeat(cur.stars), cw / 2, yy);
  g.font = "42px system-ui,sans-serif"; g.fillStyle = "#d8cdf2";
  g.fillText(cur.kind === "chaos" ? "за 90 секунд хаоса" : cur.moves + " ход. · идеал " + cur.lv.par + (cur.kind === "daily" ? " · серия " + S.streak.count + " 🔥" : ""), cw / 2, yy + 70);
  g.font = "32px system-ui,sans-serif"; g.fillStyle = "#8f82b3"; g.fillText("Направь свет — разбуди кристаллы", cw / 2, chh - 60);
  g = sv.g; W = sv.W; H = sv.H; D = sv.D; cs = sv.cs; ox = sv.ox; oy = sv.oy; T = sv.T; return c2;
}
function shareCard() {
  let c2; try { c2 = renderCard(); } catch (e) { $("wNote").textContent = "Не удалось нарисовать картинку"; return; }
  c2.toBlob(async blob => {
    if (!blob) { $("wNote").textContent = "Не удалось сохранить"; return; }
    try { const file = new File([blob], "laser-garden.png", { type: "image/png" }); if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: shareText() }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "laser-garden.png"; a.click(); $("wNote").textContent = "Картинка сохранена";
  }, "image/png");
}
function doHint() {
  if (!cur || cur.over || cur.kind === "edit" || cur.kind === "chaos") return;
  const sol = cur.lv.sol, cand = [];
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const c = cur.m.g[y][x]; if (isRot(c) && sol[y][x] !== c) cand.push([x, y]); }
  if (!cand.length) return;
  const [x, y] = cand[0]; cur.hint = { x, y }; cur.hintUsed = true; LGAudio.hint(); vib(12); updateHUD();
}
function doUndo() { if (!cur || cur.over || !cur.undo.length) return; const [x, y] = cur.undo.pop(); flip(x, y, true); }

/* ---------- editor ---------- */
const ECOL = [[7, "белый"], [1, "красный"], [2, "зелёный"], [4, "синий"]];
function openEditor() {
  const gg = Array.from({ length: R }, () => Array(C).fill("."));
  cur = { kind: "edit", arg: 0, lv: { par: 0, sol: [] }, m: { g: gg, em: [], req: {} }, total: 0, title: "Редактор", sub: "", moves: 0, undo: [], hintUsed: false, hint: null, over: false, stars: 0, lit: new Set(), feat: {}, tool: "mir", brush: 0,
    rot: gg.map(r => r.map(() => ({ a: Math.PI / 4, t: Math.PI / 4 }))) };
  parts.length = 0; rings.length = 0; setHue(165); $("win").hidden = true; show("edit"); selTool("mir"); updateHUD();
  setTip("🛠 Собери рабочий уровень: лучи должны попадать во все кристаллы. Зеркала потом запутаются автоматически.", 7000);
}
function selTool(t) { cur.tool = t; document.querySelectorAll("#editBar [data-tool]").forEach(b => b.classList.toggle("sel", b.dataset.tool === t)); }
function setCell(x, y, ch) {
  const m = cur.m; if (m.g[y][x] === "E") m.em = m.em.filter(e => e[0] !== x || e[1] !== y);
  m.g[y][x] = ch; const a = ch === "/" || ch === "a" ? -Math.PI / 4 : Math.PI / 4; cur.rot[y][x] = { a, t: a };
}
function editTap(x, y) {
  const m = cur.m, c = m.g[y][x], t = cur.tool; LGAudio.click(); vib(6);
  if (t === "erase") setCell(x, y, ".");
  else if (t === "emit") {
    if (c === "E") { const e = m.em.find(q => q[0] === x && q[1] === y); e[2] = (e[2] + 1) % 4; e[3] = ECOL[cur.brush][0]; }
    else { if (m.em.length >= 4) { setTip("Максимум 4 эмиттера", 2000); return; } setCell(x, y, "E"); const d = x === 0 ? 0 : x === C - 1 ? 2 : y === 0 ? 1 : y === R - 1 ? 3 : x < C / 2 ? 0 : 2; m.em.push([x, y, d, ECOL[cur.brush][0]]); }
  }
  else if (t === "mir") { if (c === "/") { m.g[y][x] = BS; cur.rot[y][x].t += Math.PI / 2; } else if (c === BS) { m.g[y][x] = "/"; cur.rot[y][x].t += Math.PI / 2; } else setCell(x, y, "/"); }
  else if (t === "fix") setCell(x, y, c === "a" ? "b" : "a");
  else if (t === "wall") setCell(x, y, c === "#" ? "." : "#");
  else if (t === "split") setCell(x, y, c === "S" ? "." : "S");
  else if (t === "crys") setCell(x, y, c === "o" ? "T" : c === "T" ? "." : "o");
  else if (t === "prism") setCell(x, y, c === "P" ? "." : "P");
  else if (t === "oneway") setCell(x, y, c === "w" ? "x" : c === "x" ? "." : "w");
  else if (t === "filt") setCell(x, y, c === "R" ? "G" : c === "G" ? "B" : c === "B" ? "." : "R");
  else if (t === "port") {
    if (c >= "1" && c <= "4") setCell(x, y, ".");
    else { const cnt = {}; m.g.forEach(r => r.forEach(q => { if (q >= "1" && q <= "4") cnt[q] = (cnt[q] || 0) + 1; })); const d = "1234".split("").find(k => (cnt[k] || 0) < 2); if (!d) { setTip("Максимум 4 пары... то есть 4 номера по 2 портала", 2200); return; } setCell(x, y, d); }
  }
  cur.lit = trace(m).lit; updateHUD();
}
function publish() {
  const m = cur.m, tot = countCrystals(m.g);
  if (!m.em.length) { setTip("Поставь хотя бы один эмиттер 🔦", 2500); return; }
  if (tot < 1) { setTip("Поставь хотя бы один кристалл 💎", 2500); return; }
  const tr = trace(m), req = {}; let bad = false;
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (m.g[y][x] === "o" || m.g[y][x] === "T") { const k = x + "," + y, a = tr.arr.get(k) || 0; if (!a) bad = true; req[k] = a; }
  if (bad) { setTip("Не все кристаллы освещены в твоём решении", 3000); return; }
  let nr = 0; m.g.forEach(r => r.forEach(c => { if (isRot(c)) nr++; }));
  if (nr < 1 || nr > 11) { setTip("Нужно от 1 до 11 поворотных зеркал 🪞", 3000); return; }
  const mm = { g: m.g.map(r => r.slice()), em: m.em.map(e => e.slice()), req };
  const lv = scramble(mm, rng(hashStr(JSON.stringify([m.g, m.em]))), 1);
  if (!lv) { setTip("Не получилось запутать уровень. Добавь больше поворотных зеркал", 3500); return; }
  lv.params = {}; lv.seed = 0;
  const enc = encodeLevel(lv), url = baseUrl() + "#e=" + enc;
  S.published++; checkAch(); save(); LGAudio.chord(2);
  sheet('<h2>Уровень готов 🎉</h2><p>Идеал: ' + lv.par + ' ход.. Отправь ссылку друзьям.</p><div class="link" id="pLink"></div><div class="btns"><button class="btn pri" id="pPlay">Сыграть самому</button><button class="btn" id="pShare">Поделиться ссылкой</button></div><div class="note" id="pNote"></div>');
  $("pLink").textContent = url;
  $("pPlay").onclick = () => { $("sheet").hidden = true; openLevel("custom", 0, lv); };
  $("pShare").onclick = async () => { try { if (navigator.share) { await navigator.share({ text: "Мой уровень в Laser Garden", url }); return; } } catch (e) { if (e && e.name === "AbortError") return; } try { await navigator.clipboard.writeText(url); $("pNote").textContent = "Ссылка скопирована"; } catch (e) { $("pNote").textContent = "Скопируй ссылку вручную"; } };
}

/* ---------- menu & sheets ---------- */
function sheet(html) { $("sheetBody").innerHTML = html; $("sheet").hidden = false; }
function nextDailyIn() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = Math.floor((m - n) / 1000); return pad(Math.floor(s / 3600)) + ":" + pad(Math.floor(s % 3600 / 60)) + ":" + pad(s % 60); }
const EMO = { winter: "❄️", spring: "🌷", summer: "🌻", autumn: "🍂" };
function monthLeftMs() { const n = nowD(); return new Date(n.getFullYear(), n.getMonth() + 1, 1) - n; }
function leftText() { const ms = monthLeftMs(); if (ms > 3 * 86400000) return "ещё " + Math.ceil(ms / 86400000) + " дн."; const s = Math.floor(ms / 1000); return Math.floor(s / 86400) + "д " + pad(Math.floor(s % 86400 / 3600)) + ":" + pad(Math.floor(s % 3600 / 60)) + ":" + pad(s % 60); }
function eventSubText() { const el = $("eventSub"); if (el) el.style.color = monthLeftMs() <= 3 * 86400000 ? "#ff9a9a" : ""; const st = S.event[monthKey(today())], n = st ? st.reduce((a, ch) => a + ch.filter(v => v > 0).length, 0) : 0; return n + "/" + EVENT_TOTAL + " · " + leftText(); }
let menuDay = "", menuTick = 0;
function refreshMenu() {
  const lv = S.inf.level; $("infSub").textContent = "Уровень " + (lv + 1) + " · " + tierName(lv);
  const t = today(), di = dailyInfo(t), d = S.daily[t];
  menuDay = t; $("btnDaily").classList.toggle("done", !!d);
  $("dailySub").textContent = d ? "✓ " + "⭐".repeat(d.stars) + " · следующий через " + nextDailyIn() : di.label + " · сложность " + (di.diff + 1) + "/7";
  $("chaosSub").textContent = "рекорд " + S.chaosBest;
  const sn = seasonOf(t), emo = { winter: "🎄", spring: "🌷", summer: "☀️", autumn: "🍂" }[sn];
  $("eventT").textContent = emo + " " + MONTH_NAMES[+t.split("-")[1] - 1]; $("eventSub").textContent = eventSubText();
  $("masterSub").textContent = "ур. " + (S.master.level + 1) + " · рекорд " + S.master.best;
  $("btnSet").textContent = "Настройки" + (S.newThemes && S.newThemes.length ? " ●" : "");
  $("achSub").textContent = Object.keys(S.achv).length + "/" + ACHIEVEMENTS.length;
  const solvedInf = Object.keys(S.inf.stars).length, bloom = solvedInf ? Math.round(100 * totalStars() / (3 * solvedInf)) : 0;
  $("statline").textContent = "Пройдено " + S.solved + " · ⭐ " + totalStars() + " · 🔥 " + (streakAlive() ? S.streak.count : 0) + " · ❄️ " + S.freezes + " · цветение " + bloom + "%";
}
setInterval(() => {
  if ($("menu").hidden) return; const t = today();
  if (t !== menuDay || ++menuTick % 30 === 0) refreshMenu();
  else { if (monthLeftMs() <= 3 * 86400000) { $("eventSub").textContent = eventSubText(); } if (S.daily[t]) $("dailySub").textContent = "✓ " + "⭐".repeat(S.daily[t].stars) + " · следующий через " + nextDailyIn(); }
}, 1000);
function openSettings() {
  const sc0 = document.querySelectorAll("#sheetBody .scroll")[0], keepTop = sc0 ? sc0.scrollTop : 0;
  const tg = (id, label, on) => '<div class="tog" id="' + id + '"><span>' + label + '</span><div class="sw ' + (on ? "on" : "") + '"></div></div>';
  const fresh = new Set(S.newThemes || []), ts = totalStars(), lk = t => (t.season ? !S.unlock[t.id] : ts < t.need);
  sheet('<h2>Настройки</h2><div class="scroll">' + tg("tS", "Звук", S.sound) + tg("tM", "Музыка", S.music) + tg("tV", "Вибрация", S.vib) + tg("tC", "Режим для дальтоников", S.cb) + tg("tR", "Меньше эффектов", S.rm)
    + '<div style="text-align:left;margin-top:12px;color:var(--mu);font-size:13px">Тема (откроется за звёзды: у тебя ' + ts + '⭐)</div><div class="th">' + THEMES.map(t => '<button data-th="' + t.id + '" class="' + (S.theme === t.id ? "sel " : "") + (lk(t) ? "lock" : "") + '">' + t.name + "<br><small>" + (lk(t) ? (t.season ? "🔒 сезон" : "🔒 " + t.need + "⭐") : (fresh.has(t.id) ? "новая ✨" : "✓")) + "</small></button>").join("") + '</div>'
    + tg("tN", "🔔 Уведомления о ежедневном саде", S.notify) + '<div class="note" style="text-align:left">' + (cfgPush() ? "Придёт в 09:00 по Москве." : "Напоминание покажется внутри приложения.") + '</div><div class="tog" id="tU"><span>Проверить обновление</span><span>⟳</span></div><div class="tog" id="tX"><span>Сбросить прогресс</span><span>🗑</span></div><div class="note" id="offNote" style="text-align:left">Офлайн-режим: проверяю…</div><div class="note">Laser Garden v5.4.0</div></div>');
  { const sc1 = document.querySelectorAll("#sheetBody .scroll")[0]; if (sc1 && keepTop) sc1.scrollTop = keepTop; }
  offlineStatus().then(t => { const n = $("offNote"); if (n) n.textContent = "Офлайн-режим: " + t; });
  const bind = (id, key, after) => { $(id).onclick = () => { S[key] = !S[key]; save(); if (after) after(); openSettings(); LGAudio.init(); LGAudio.tick(); }; };
  bind("tS", "sound", () => { LGAudio.enabled = S.sound; }); bind("tM", "music", () => { LGAudio.music = S.music; }); bind("tV", "vib", () => vib(20)); bind("tC", "cb"); bind("tR", "rm", () => { S.rmUser = true; S.lowres = S.rm; layout(); });
  if (fresh.size) { S.newThemes = []; save(); refreshMenu(); }
  document.querySelectorAll("#sheetBody [data-th]").forEach(b => { b.onclick = () => { const t = THEMES.find(x => x.id === b.dataset.th); if (lk(t)) { toast(t.season ? "Пройди сезонный сад" : "Нужно " + t.need + "⭐"); return; } S.theme = t.id; save(); LGAudio.setTheme(t.id); if (!cur) setHue(t.base); openSettings(); }; });
  $("tN").onclick = async () => { if (S.notify) await disableNotify(); else await enableNotify(); openSettings(); };
  $("tU").onclick = checkUpdate;
  $("tX").onclick = () => { if (confirm("Стереть весь прогресс?")) { const k = { sound: S.sound, music: S.music, vib: S.vib }; S = Object.assign(DEF(), k); save(); refreshMenu(); $("sheet").hidden = true; } };
}
/* ---------- notifications & updates ---------- */
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = () => navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
const cfgPush = () => { const c = window.LG_CONFIG || {}; return !!(c.PUSH_URL && c.VAPID_PUBLIC); };
function u8(b64) { const p = "=".repeat((4 - b64.length % 4) % 4), r = atob((b64 + p).replace(/-/g, "+").replace(/_/g, "/")), a = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }
async function enableNotify() {
  if (isIOS && !standalone()) { sheet('<h2>Сначала на экран «Домой»</h2><div class="scroll"><p>На iPhone уведомления работают только в приложении с домашнего экрана (iOS 16.4+).</p><p>1. Открой игру в Safari.<br>2. Нажми «Поделиться» ⬆️.<br>3. «На экран “Домой”».<br>4. Запусти игру с новой иконки и включи уведомления в настройках.</p></div>'); return; }
  if (!("Notification" in window)) { toast("Этот браузер не поддерживает уведомления"); return; }
  const perm = await Notification.requestPermission();
  if (perm !== "granted") { toast("Уведомления запрещены. Разреши их в настройках устройства"); return; }
  S.notify = true; save();
  if (cfgPush() && "PushManager" in window) {
    try {
      const reg = await navigator.serviceWorker.ready, cfg = window.LG_CONFIG;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(cfg.VAPID_PUBLIC) });
      const r = await fetch(cfg.PUSH_URL.replace(/\/$/, "") + "/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sub) });
      if (!r.ok) throw new Error("subscribe failed");
      toast("🔔 Уведомления включены: напишем в 09:00");
    } catch (e) { toast("Не удалось подписаться. Напоминания останутся внутри приложения"); }
  } else toast("🔔 Напоминания включены");
}
async function disableNotify() {
  S.notify = false; save();
  try {
    if (cfgPush() && navigator.serviceWorker) { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (sub) { fetch(window.LG_CONFIG.PUSH_URL.replace(/\/$/, "") + "/unsubscribe", { method: "POST", body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {}); await sub.unsubscribe(); } }
  } catch (e) {}
  toast("Уведомления выключены");
}
async function offlineStatus() {
  try {
    if (!("caches" in window) || !("serviceWorker" in navigator)) return "не поддерживается браузером";
    if (!/^https?:/.test(location.protocol)) return "работает только по https";
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return "не готов: service worker не зарегистрирован (проверь, что sw.js открывается по адресу игры)";
    if (reg.installing) return "ещё не готов: идёт скачивание файлов. Подожди пару секунд";
    const k = (await caches.keys()).find(x => x.indexOf("laser-garden-") === 0 && x !== "lg-state");
    if (!k) return "не готов: кэш пуст. Открой игру с интернетом и подожди";
    const c = await caches.open(k), need = ["index.html", "js/app.js", "js/engine.js", "js/audio.js", "js/meta.js", "css/style.css", "manifest.webmanifest"];
    const miss = []; for (const n of need) if (!(await c.match(n))) miss.push(n);
    if (miss.length) return "кэш неполный (нет: " + miss.join(", ") + "). Открой игру с интернетом";
    if (!navigator.serviceWorker.controller) return "кэш готов, но страницу ещё не держит service worker. Закрой игру полностью и открой снова";
    return "готов ✓ (" + k.replace("laser-garden-", "") + ")";
  } catch (e) { return "не удалось проверить: " + (e && e.message || e); }
}
let swReg = null, reloading = false;
function offerUpdate(worker) { $("upd").hidden = false; $("updBtn").onclick = () => { $("updBtn").textContent = "…"; worker.postMessage({ type: "SKIP_WAITING" }); }; }
async function checkUpdate() {
  if (!swReg) { toast("Обновления работают после установки по https"); return; }
  toast("Проверяю обновления…");
  try { await swReg.update(); } catch (e) {}
  if (swReg.waiting) offerUpdate(swReg.waiting); else toast("У тебя последняя версия ✓");
}
function registerSW() {
  if (!("serviceWorker" in navigator) || !/^https?:/.test(location.protocol)) return;
  navigator.serviceWorker.register("sw.js").then(reg => {
    swReg = reg; if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
    reg.addEventListener("updatefound", () => { const nw = reg.installing; if (nw) nw.addEventListener("statechange", () => { if (nw.state === "installed" && navigator.serviceWorker.controller) offerUpdate(nw); }); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
    setInterval(() => reg.update().catch(() => {}), 3600000);
  }).catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (reloading) return; reloading = true; location.reload(); });
  navigator.serviceWorker.addEventListener("message", e => { const t = e.data && e.data.type; if (t === "open-daily") openLevel("daily", today()); else if (t === "open-chaos") startChaos(); });
}

function openEvent() {
  const t = today(), mk = monthKey(t), cNow = chapterOf(t), sn = seasonOf(t), th = THEMES.find(x => x.id === sn), dim = daysInMonth(t);
  const st = S.event[mk] || [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]], rew = S.eventRew || {};
  const done = st.reduce((a, ch) => a + ch.filter(v => v > 0).length, 0), pct = Math.max(2, Math.min(100, Math.round(100 * done / EVENT_TOTAL)));
  let h = "<h2>" + EMO[sn] + " " + eventName(t) + "</h2><p>" + MONTH_NAMES[+t.split("-")[1] - 1] + ": " + leftText().replace(/\.$/, "") + ". Проходи главы и собирай сезонные цветки. За все " + EVENT_TOTAL + " уровней: тема «" + th.name + "» и значок месяца." + (S.badges[mk] ? " 🏅 Значок получен!" : "") + '</p><div class="bar"><i style="width:' + pct + '%"></i></div><div class="note" style="margin:0 0 6px">Пройдено ' + done + "/" + EVENT_TOTAL + '</div><div class="scroll">';
  for (let c = 0; c < 4; c++) {
    const n = chapterLevels(c), sum = st[c].reduce((a, b) => a + b, 0), done = st[c].every(v => v > 0), rw = rew[mk + ":" + c], goal = eventGoal(c), max = n * 3;
    const status = c > cNow ? "🔒 откроется " + CHAPTER_START[c] + " числа" : rw ? (rw.gold ? "✨ золотой цветок" : "🌼 цветок получен") : "открыта";
    h += '<div class="chh"><b>Глава ' + (c + 1) + "</b><span>" + status + '</span></div><div class="lvgrid" style="grid-template-columns:repeat(' + n + ',1fr)">';
    for (let i = 0; i < n; i++) { const open = c <= cNow && (i === 0 || st[c][i - 1] > 0); h += '<button data-ev="' + (c * 10 + i) + '"' + (open ? "" : " disabled") + ">" + (i === 5 ? "🏁" : i + 1) + "<small>" + (st[c][i] ? "⭐".repeat(st[c][i]) : open ? "играть" : "🔒") + "</small></button>"; }
    h += '</div><div class="note" style="margin:0">⭐ ' + sum + "/" + max + " · золотой цветок от " + goal + (done && !(rw && rw.gold) ? " (улучши звёзды)" : "") + "</div>";
  }
  sheet(h + "</div>");
  document.querySelectorAll("#sheetBody [data-ev]").forEach(b => { b.onclick = () => { $("sheet").hidden = true; LGAudio.init(); openLevel("event", +b.dataset.ev); }; });
}
let rankTab = "week";
function fetchT(url, opt, ms) { const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms); return fetch(url, Object.assign({}, opt, { signal: ac.signal })).finally(() => clearTimeout(tm)); }
async function apiGet(p) { const r = await fetchT(apiBase() + p, {}, 8000); if (!r.ok) throw new Error("api"); return r.json(); }
async function apiPost(p, b) { const r = await fetchT(apiBase() + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }, 10000); return r.ok; }
const RC = "lg-rank-cache";
function rcGet(k) { try { return (JSON.parse(localStorage.getItem(RC) || "{}"))[k] || ""; } catch (e) { return ""; } }
function rcSet(k, h) { try { const o = JSON.parse(localStorage.getItem(RC) || "{}"); o[k] = h; localStorage.setItem(RC, JSON.stringify(o)); } catch (e) {} }
function submitScore(kind, key, extra) {
  if (!apiBase()) return null;
  if (!S.nick) { setTimeout(() => toast("Задай ник в «Рейтинге», чтобы попасть в таблицу"), 2500); return null; }
  return apiPost("/score", Object.assign({ kind, key, pid: S.pid, nick: S.nick }, extra)).catch(() => false);
}
function submitStars() {
  const a = totalStars(), w = weekStars(), wk = weekKey(today()) + ":" + w; if (!a) return; S.sent = S.sent || {};
  if (S.sent.a !== a) { const p = submitScore("stars", "all", { stars: a }); if (p) p.then(ok => { if (ok) { S.sent.a = a; save(); } }); }
  if (w > 0 && S.sent.w !== wk) { const p = submitScore("stars", weekKey(today()), { stars: w }); if (p) p.then(ok => { if (ok) { S.sent.w = wk; save(); } }); }
}
function lbTable(list, kind, mineFn) {
  if (!list.length) return '<div class="note">Пока пусто. Будь первым!</div>';
  return '<table class="lb">' + list.map((r, i) => '<tr class="' + (mineFn && mineFn(r) ? "me" : "") + '"><td>' + (r.rank || i + 1) + "</td><td>" + esc(r.nick) + "</td><td>" + (kind === "stars" ? r.stars + " ⭐" : kind === "chaos" ? r.score + " ур." : r.moves + " ход. " + "⭐".repeat(r.stars || 0)) + "</td></tr>").join("") + "</table>";
}
async function fillRank() {
  const body = $("lbBody"), t = today(), wk = weekKey(t), ck = rankTab + (rankTab === "week" ? wk : ""), cached = rankTab === "friends" ? "" : rcGet(ck);
  if (cached) body.innerHTML = cached + '<div class="note">Обновляю…</div>';
  try {
    if (rankTab === "friends") {
      const ids = S.friends.slice(0, 20);
      let h = '<div class="frow"><input id="frIn" maxlength="12" placeholder="Код друга"><button id="frAdd">+</button></div>';
      if (ids.length) { const j = await apiGet("/friends?kind=daily&key=" + t + "&ids=" + ids.join(",")); h += '<div class="note" style="text-align:left">Результаты друзей сегодня</div>' + lbTable(j.friends, "daily") + '<div class="note">Не играли сегодня: ' + (ids.length - j.friends.length) + "</div>"; }
      else h += '<div class="note">Добавь друзей по коду, и тут появятся их результаты.</div>';
      body.innerHTML = h;
      $("frAdd").onclick = () => { const v = $("frIn").value.trim().toLowerCase(); if (!/^[a-z0-9]{6,12}$/.test(v) || v === S.pid) { toast("Неверный код"); return; } if (S.friends.indexOf(v) < 0) S.friends.push(v); save(); fillRank(); };
    } else {
      const kind = rankTab === "chaos" ? "chaos" : "stars", key = rankTab === "all" ? "all" : wk, j = await apiGet("/top?kind=" + kind + "&key=" + key + "&pid=" + S.pid);
      let h = lbTable(j.top, kind, r => r.nick === S.nick);
      if (j.me && j.me.rank > j.top.length) h += lbTable([j.me], kind, () => true);
      h += '<div class="note">Участников: ' + j.total + "</div>"; rcSet(ck, h); body.innerHTML = h;
    }
  } catch (e) { body.innerHTML = (cached || "") + '<div class="note">' + (cached ? "Нет связи с сервером, показан сохранённый рейтинг." : "Сервер не отвечает. Проверь интернет.") + ' <a id="rkRetry" style="color:#9cf;text-decoration:underline">Повторить</a></div>'; if ($("rkRetry")) $("rkRetry").onclick = () => { body.innerHTML = "Загрузка…"; fillRank(); }; }
}
function openRank() {
  const code = S.pid.toUpperCase();
  if (!apiBase()) { sheet('<h2>Рейтинг</h2><p>Онлайн-рейтинг заработает после подключения сервера (инструкция в push-worker/README.md). Пока результаты хранятся на этом устройстве.</p><div class="note">Твой код друга: <b>' + code + "</b></div>"); return; }
  const tabs = [["week", "⭐ Неделя"], ["all", "⭐ Всего"], ["chaos", "⚡ Хаос"], ["friends", "Друзья"]];
  let h = '<h2>Рейтинг</h2><div class="scroll">';
  if (!S.nick) h += '<p>Придумай ник (2–16 символов), чтобы попасть в таблицу.</p><div class="frow"><input id="nickIn" maxlength="16" placeholder="Ник"><button id="nickOk">OK</button></div>';
  else h += '<div class="note" style="text-align:left">Ты: <b>' + esc(S.nick) + "</b> · код друга: <b>" + code + '</b> <a id="nickEdit" style="color:#9cf;text-decoration:underline">изменить</a></div>';
  h += '<div class="tabs">' + tabs.map(t => '<button data-rt="' + t[0] + '" class="' + (rankTab === t[0] ? "sel" : "") + '">' + t[1] + "</button>").join("") + '</div><div id="lbBody">Загрузка…</div></div>';
  sheet(h);
  document.querySelectorAll("#sheetBody [data-rt]").forEach(b => { b.onclick = () => { rankTab = b.dataset.rt; openRank(); }; });
  if ($("nickOk")) $("nickOk").onclick = () => {
    const v = $("nickIn").value.trim();
    if (!/^[\p{L}\p{N} _.\-]{2,16}$/u.test(v)) { toast("Ник: 2–16 букв, цифр, пробел, _ . -"); return; }
    S.nick = v; S.sent = {}; save(); const d = S.daily[today()]; if (d) submitScore("daily", today(), { moves: d.moves, stars: d.stars }); if (S.chaosBest) submitScore("chaos", weekKey(today()), { score: S.chaosBest }); submitStars(); openRank();
  };
  if ($("nickEdit")) $("nickEdit").onclick = () => { S.nick = ""; save(); openRank(); };
  if (S.nick) submitStars();
  fillRank();
}
function openHow() {
  sheet('<h2>Как играть</h2><div class="scroll"><p>Из эмиттера бьёт лазер. Тапай по белым зеркалам 🪞, чтобы повернуть их, и направь свет во все кристаллы 💎.</p><p>Серые зеркала неподвижны. Стеклянный куб 🔷 делит луч. Стены ⬛ поглощают свет.</p><p>Лучи бывают цветными: красный, зелёный и синий смешиваются. Кристалл зажигается только своим цветом. Фильтр 🔶 пропускает лишь свой цвет, а порталы 🌀 телепортируют луч к паре.</p><p>Звёзды: 3 за идеальное число ходов, 2 за идеал +2. Подсказка 💡 ограничивает результат двумя звёздами.</p><p>⚡ Хаос: 90 секунд, каждый уровень даёт +8 секунд. 🛠 Редактор: собери свой уровень и отправь ссылку.</p></div>');
}
function openAch() {
  const ctxs = { totalStars: totalStars() };
  sheet('<h2>Награды</h2><div class="scroll">' + ACHIEVEMENTS.map(a => '<div class="ach ' + (S.achv[a.id] ? "on" : "") + '"><div class="i">🏆</div><div><b>' + a.n + "</b><span>" + a.d + "</span></div></div>").join("") + "</div>");
}

/* ---------- input & wiring ---------- */
cv.addEventListener("pointerdown", e => {
  e.preventDefault(); LGAudio.init();
  if (!cur) { gardenTap(e); return; }
  if (cur.over) return;
  const x = Math.floor((e.clientX * D - ox) / cs), y = Math.floor((e.clientY * D - oy) / cs);
  if (x < 0 || y < 0 || x >= C || y >= R) return;
  if (cur.kind === "edit") { editTap(x, y); return; }
  if (isRot(cur.m.g[y][x])) flip(x, y, false);
});
$("btnInf").onclick = () => { LGAudio.init(); LGAudio.tick(); openLevel("inf", S.inf.level); };
$("btnDaily").onclick = () => { LGAudio.init(); LGAudio.tick(); openLevel("daily", today()); };
$("btnEvent").onclick = () => { LGAudio.init(); LGAudio.tick(); openEvent(); };
$("btnMaster").onclick = () => { LGAudio.init(); LGAudio.tick(); openLevel("master", S.master.level); };
$("btnRank").onclick = () => { LGAudio.init(); LGAudio.tick(); openRank(); };
$("btnChaos").onclick = () => { LGAudio.init(); LGAudio.tick(); startChaos(); };
$("btnEdit").onclick = () => { LGAudio.init(); LGAudio.tick(); openEditor(); };
$("btnSet").onclick = openSettings; $("btnHow").onclick = openHow; $("btnAch").onclick = openAch;
$("sheetClose").onclick = () => { $("sheet").hidden = true; };
$("hBack").onclick = () => { $("win").hidden = true; leaveChaos(); show("menu"); };
$("hUndo").onclick = doUndo; $("hHint").onclick = doHint;
$("hReset").onclick = () => { if (cur && cur.kind !== "edit") { const ch = cur.challenge, fg = cur.fromGarden; if (cur.kind === "custom") openLevel("custom", 0, cur.lv); else openLevel(cur.kind, cur.arg); if (ch) cur.challenge = ch; if (fg) cur.fromGarden = true; } };
$("wMenu").onclick = () => { $("win").hidden = true; leaveChaos(); show("menu"); };
$("wNext").onclick = () => { $("win").hidden = true; if (cur.fromGarden) { show("menu"); return; } if (cur.kind === "chaos") startChaos(); else if (cur.kind === "master") openLevel("master", cur.failed ? cur.arg : cur.arg + 1); else if (cur.kind === "event") { if ((cur.arg % 10) + 1 < chapterLevels(Math.floor(cur.arg / 10))) openLevel("event", cur.arg + 1); else { show("menu"); openEvent(); } } else openLevel("inf", cur.arg + 1); };
$("wShare").onclick = share; $("wCard").onclick = shareCard;
document.querySelectorAll("#editBar [data-tool]").forEach(b => { b.onclick = () => selTool(b.dataset.tool); });
$("eColor").onclick = () => { cur.brush = (cur.brush + 1) % ECOL.length; $("eColor").textContent = "Цвет: " + ECOL[cur.brush][1]; };
$("ePub").onclick = publish;

/* ---------- rendering ---------- */
const mhue = mk => (MASK_HUE[mk] === undefined ? hue : MASK_HUE[mk]);
function passPath(segs) { g.beginPath(); for (const s of segs) { const [a, b] = cellXY(s[0], s[1]); g.moveTo(a, b); g.lineTo(ox + (s[2] + 0.5) * cs, oy + (s[3] + 0.5) * cs); } }
function drawBeams(segs, k) {
  const by = {}; segs.forEach(s => { (by[s[4]] || (by[s[4]] = [])).push(s); });
  g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.lineJoin = "round";
  const sc = (cs / (60 * D) + 0.5) * 0.5 * D * k;
  for (const mk in by) {
    const h = mhue(+mk);
    [[22, 0.06, 55], [10, 0.18, 60], [3.4, 0.95, 88]].forEach(([w, a, l]) => { g.strokeStyle = "hsla(" + h + ",100%," + l + "%," + a + ")"; g.lineWidth = w * sc; passPath(by[mk]); g.stroke(); });
  }
  g.setLineDash([8 * D, 24 * D]); g.lineDashOffset = -T * 80 * D; g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1.3 * D; passPath(segs); g.stroke(); g.setLineDash([]);
  g.globalCompositeOperation = "source-over";
}
function particles(dt) {
  g.globalCompositeOperation = "lighter";
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; p.l -= dt * 1.1; if (p.l <= 0) { parts.splice(i, 1); continue; } g.fillStyle = "hsla(" + p.h + ",100%,65%," + p.l + ")"; g.beginPath(); g.arc(p.x, p.y, p.r * p.l + 0.5, 0, 6.28); g.fill(); }
  for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.r += (q.mx - q.r) * Math.min(1, dt * 5); q.l -= dt * 1.6; if (q.l <= 0) { rings.splice(i, 1); continue; } g.strokeStyle = "hsla(" + q.h + ",100%,70%," + q.l * 0.8 + ")"; g.lineWidth = 2.5 * D * q.l; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 6.28); g.stroke(); }
  g.globalCompositeOperation = "source-over";
}
function drawBg(dt) {
  const th = theme(), bg = g.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, H * 0.95);
  bg.addColorStop(0, "hsl(" + hue + "," + th.sat + "%,11%)"); bg.addColorStop(1, th.bg); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "lighter";
  for (const f of flies) { f.y -= f.v * dt; f.x += Math.sin(T * 0.7 + f.p) * 0.0004; if (f.y < -0.05) { f.y = 1.05; f.x = Math.random(); } g.fillStyle = "hsla(" + (hue + 20) + ",90%,70%," + (0.15 + 0.2 * Math.sin(T * 2 + f.p)) + ")"; g.beginPath(); g.arc(f.x * W, f.y * H, f.s * D, 0, 6.28); g.fill(); }
  g.globalCompositeOperation = "source-over";
}
const gardenHits = []; window.__gardenHits = gardenHits;
const NAMES = ["Аврора", "Лира", "Нова", "Эхо", "Мираж", "Искра", "Заря", "Луми", "Вега", "Рея", "Сириус", "Луна", "Орион", "Кассия", "Мира", "Зефир", "Алиса", "Нокс", "Фея", "Пикси"];
const plantName = (k, n) => NAMES[hashStr("nm" + k + n) % NAMES.length] + " " + (k === "d" ? "Д" : "№") + (k === "d" ? "" : n + 1);
function gardenTap(e) {
  const px = e.clientX * D, py = e.clientY * D; let best = null, bd = 40 * D;
  for (const p of gardenHits) { const d = Math.hypot(p.x - px, p.y - py); if (d < bd) { bd = d; best = p; } }
  if (!best) return;
  burst(best.x, best.y, 26, best.h); ring(best.x, best.y, best.h, 70 * D); LGAudio.note(best.n % 10, 1.6, 0.2); vib(10);
  if (best.k === "e") { const [mk, c] = best.ek.split(":"); toast(EMO[seasonOf(mk + "-01")] + " " + eventName(mk + "-01") + " · " + MONTH_NAMES[+mk.split("-")[1] - 1] + ", глава " + (+c + 1) + (best.gold ? " · золотой цветок ✨" : " · сезонный цветок")); return; }
  const label = best.k === "d" ? "ежедневный сад " + best.d.split("-").reverse().join(".") : "уровень " + (best.n + 1);
  toast("🌸 " + plantName(best.k, best.n) + " · " + label + " · " + "⭐".repeat(best.s) + (best.s >= 3 || (best.k === "d" && best.d === today()) ? "" : "\n👆 Тапни здесь, чтобы перепройти и улучшить цветок"), best.s >= 3 || (best.k === "d" && best.d === today()) ? null : () => { LGAudio.init(); LGAudio.tick(); if (best.k === "d") openLevel("daily", best.d); else openLevel("inf", best.n); if (cur) cur.fromGarden = true; });
}
function drawGarden() {
  gardenHits.length = 0;
  const sl = $("statline"), slB = sl && sl.getBoundingClientRect && !$("menu").hidden ? sl.getBoundingClientRect().bottom * D : H * 0.8, zoneH = Math.min(H * 0.3, Math.max(H * 0.1, H * 0.985 - slB - 30 * D));
  const list = []; Object.keys(S.inf.stars).forEach(n => list.push({ n: +n, s: S.inf.stars[n], k: "i" })); Object.keys(S.daily).forEach(d => list.push({ n: hashStr(d) % 1000, s: S.daily[d].stars, k: "d", d }));
  list.sort((a, b) => a.n - b.n); const arr = list.slice(-(S.rm ? 36 : 56)); g.globalCompositeOperation = "lighter";
const seasonBloom = (sn, x, y, gold, ph) => {
    const u = D * (gold ? 1.15 : 1), ro = S.rm ? 0 : Math.sin(ph) * 0.08; g.save(); g.translate(x, y); g.rotate(ro); g.globalAlpha = 0.9;
    if (sn === "winter") { g.strokeStyle = "hsla(195,95%,88%,.9)"; g.lineWidth = 1.3 * D; g.lineCap = "round"; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -9 * u); g.moveTo(0, -5.5 * u); g.lineTo(-3 * u, -8 * u); g.moveTo(0, -5.5 * u); g.lineTo(3 * u, -8 * u); g.stroke(); } g.fillStyle = "hsla(195,100%,92%,.95)"; g.beginPath(); g.arc(0, 0, 1.8 * u, 0, 6.28); g.fill(); }
    else if (sn === "spring") { g.fillStyle = "hsla(335,85%,78%,.85)"; for (let i = 0; i < 5; i++) { g.rotate(1.2566); g.beginPath(); g.ellipse(0, -5.2 * u, 3.6 * u, 5 * u, 0, 0, 6.28); g.fill(); } g.fillStyle = "hsla(48,100%,70%,.95)"; g.beginPath(); g.arc(0, 0, 2.2 * u, 0, 6.28); g.fill(); }
    else if (sn === "summer") { g.fillStyle = "hsla(46,100%,62%,.85)"; for (let i = 0; i < 12; i++) { g.rotate(0.5236); g.beginPath(); g.ellipse(0, -7 * u, 1.8 * u, 4.2 * u, 0, 0, 6.28); g.fill(); } g.fillStyle = "hsla(28,80%,38%,.95)"; g.beginPath(); g.arc(0, 0, 3.6 * u, 0, 6.28); g.fill(); }
    else { for (let i = 0; i < 5; i++) { g.rotate(1.2566); g.fillStyle = "hsla(" + (18 + i * 7) + ",90%,58%,.85)"; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(3.8 * u, -5 * u, 0, -10 * u); g.quadraticCurveTo(-3.8 * u, -5 * u, 0, 0); g.fill(); } g.fillStyle = "hsla(40,100%,70%,.9)"; g.beginPath(); g.arc(0, 0, 1.6 * u, 0, 6.28); g.fill(); }
    if (gold) { g.fillStyle = "hsla(48,100%,80%,.95)"; g.beginPath(); g.moveTo(0, -3.4 * u); g.lineTo(1 * u, -1 * u); g.lineTo(3.4 * u, 0); g.lineTo(1 * u, 1 * u); g.lineTo(0, 3.4 * u); g.lineTo(-1 * u, 1 * u); g.lineTo(-3.4 * u, 0); g.lineTo(-1 * u, -1 * u); g.closePath(); g.fill(); }
    g.restore();
  };
  const rewardPlants = () => {
    Object.keys(S.eventRew || {}).forEach(k => {
      const rw = S.eventRew[k], r = rng(hashStr("rw" + k)), mk = k.split(":")[0], c = +k.split(":")[1], sn = seasonOf(mk + "-01");
      const x = (0.06 + r() * 0.88) * W, base = H * (0.955 + r() * 0.03), hgt = zoneH * (0.34 + r() * 0.3), hh = rw.gold ? 45 : THEMES.find(q => q.id === sn).base, sw = Math.sin((S.rm ? 0 : T * 0.6) * 0.8 + c) * hgt * 0.1;
      g.save(); g.strokeStyle = "hsla(" + hh + ",70%,50%,.4)"; g.lineWidth = 1.2 * D; g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + sw * 0.5, base - hgt * 0.5, x + sw, base - hgt); g.stroke();
      const tx = x + sw, ty = base - hgt; g.globalCompositeOperation = "source-over"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "hsla(" + hh + ",90%,65%," + (rw.gold ? 0.16 : 0.1) + ")"; g.beginPath(); g.arc(tx, ty, (rw.gold ? 17 : 13) * D * (1 + 0.1 * Math.sin((S.rm ? 0 : T * 0.6) * 1.5 + c)), 0, 6.28); g.fill(); seasonBloom(sn, tx, ty, rw.gold, T * 0.5 + c); g.globalAlpha = 1;
      g.restore(); gardenHits.push({ x: tx, y: ty, n: 0, k: "e", s: rw.gold ? 3 : 2, h: hh, ek: k, gold: rw.gold });
    });
  };
  const gg = g.createLinearGradient(0, H, 0, H - zoneH * 0.8); gg.addColorStop(0, "hsla(" + hue + ",90%,50%,.14)"); gg.addColorStop(1, "hsla(" + hue + ",90%,50%,0)"); g.fillStyle = gg; g.fillRect(0, H - zoneH * 0.8, W, zoneH * 0.8);
  arr.forEach(p => { p.dep = rng(hashStr("dp" + p.k + p.n))(); }); arr.sort((a, b) => a.dep - b.dep);
  const tb = theme().base;
  arr.forEach(p => {
    const r = rng(hashStr("pl" + p.k + p.n)), dep = p.dep, x = (0.03 + 0.94 * ((p.n * 0.61803 + (p.k === "d" ? 0.3 : 0) + r() * 0.04) % 1)) * W, base = H * (0.95 + dep * 0.035), hill = 1, hgt = zoneH * (0.26 + p.s * 0.13 + r() * 0.18) * (0.72 + 0.3 * dep) * hill;
    const h = p.k === "d" ? 45 : (tb + ((p.n * 37) % 120) - 60 + 360) % 360, ts = S.rm ? 0 : T * 0.6, sw = Math.sin(ts * 0.8 + p.n) * hgt * 0.1, kind = p.k === "d" ? 0 : p.n % 3, sz = (0.8 + 0.2 * p.s) * (0.75 + 0.35 * dep), al = 0.3 + 0.45 * dep;
    g.globalCompositeOperation = "source-over"; g.globalAlpha = al * 0.7; g.strokeStyle = "hsla(" + h + ",70%,50%,.7)"; g.lineWidth = 1.2 * D; g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + sw * 0.5, base - hgt * 0.5, x + sw, base - hgt); g.stroke();
    g.fillStyle = "hsla(" + (h + 25) + ",65%,50%,.45)";
    [0.4, 0.68].forEach((t, li) => { const u = 1 - t, lx = u * u * x + 2 * u * t * (x + sw * 0.5) + t * t * (x + sw), ly = u * u * base + 2 * u * t * (base - hgt * 0.5) + t * t * (base - hgt), d = li ? 1 : -1; g.beginPath(); g.ellipse(lx + d * 5 * D * sz, ly, 6 * D * sz, 2.4 * D * sz, d * -0.6, 0, 6.28); g.fill(); });
    g.globalAlpha = al; const tx = x + sw, ty = base - hgt; gardenHits.push({ x: tx, y: ty, n: p.n, k: p.k, s: p.s, h, d: p.d });
    g.fillStyle = "hsla(" + h + ",80%,70%,.85)";
    if (kind === 0) { const np = p.s + 3; for (let i = 0; i < np; i++) { const a = i / np * 6.283 + ts * 0.3; g.beginPath(); g.ellipse(tx + Math.cos(a) * 7 * D * sz, ty + Math.sin(a) * 7 * D * sz, 5 * D * sz, 3 * D * sz, a, 0, 6.28); g.fill(); } }
    else if (kind === 1) { for (let q = -1; q <= 1; q++) { g.beginPath(); g.ellipse(tx + q * 3.6 * D * sz, ty - 3 * D * sz, 3.2 * D * sz, 7 * D * sz, q * 0.35, 0, 6.28); g.fill(); } }
    else { g.strokeStyle = "hsla(" + h + ",90%,75%,.7)"; g.lineWidth = 1.3 * D; g.beginPath(); g.arc(tx, ty, (5 + p.s * 1.5) * D * sz, 0, 6.28); g.stroke(); }
    g.beginPath(); g.arc(tx, ty, (p.s >= 3 ? 4 : 2.8) * D * sz, 0, 6.28); g.fill();
    g.globalAlpha = 1;
  });
  rewardPlants();
  g.globalCompositeOperation = "source-over";
}
function drawMenuScene() {
  const segs = []; for (let i = 0; i < 3; i++) { const a = T * 0.12 * (i + 1) + i * 2.1, x0 = (i % 2 ? 7 : 0), y0 = i * 3; segs.push([x0, y0, x0 + Math.cos(a) * 12, y0 + Math.sin(a) * 12, 7]); }
  drawBeams(segs, 0.7); drawGarden();
}
const FHUE = { R: 0, G: 125, B: 225 }, PHUE = { 1: 285, 2: 40, 3: 160, 4: 335 };
function drawBoard(dt) {
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const [cx, cy] = cellXY(x, y); g.fillStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.arc(cx, cy, 1.5 * D, 0, 6.28); g.fill(); }
  const m = cur.m, r = trace(m), pulse = 0.7 + 0.3 * Math.sin(T * 3), emap = {}; m.em.forEach(e => { emap[e[0] + "," + e[1]] = e; });
  drawBeams(r.segs, 1 + flash * 0.6);
  g.textAlign = "center"; g.textBaseline = "middle";
  const label = (txt, cx, cy, sz) => { if (!S.cb) return; g.fillStyle = "#fff"; g.font = "bold " + sz * D + "px system-ui,sans-serif"; g.fillText(txt, cx, cy + 1 * D); };
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) {
    const c = m.g[y][x]; if (c === ".") continue; const [cx, cy] = cellXY(x, y), s = cs * 0.38, key = x + "," + y;
    if (c === "#") { g.fillStyle = "#150f26"; g.strokeStyle = "rgba(150,120,255,.38)"; g.lineWidth = 1.5 * D; const q = cs * 0.42; g.beginPath(); g.roundRect(cx - q, cy - q, q * 2, q * 2, 8 * D); g.fill(); g.stroke(); }
    else if (c === "E") {
      const e = emap[key] || [x, y, 0, 7], h = mhue(e[3]);
      g.fillStyle = "hsl(" + h + ",100%," + (e[3] === 7 ? 80 : 68) + "%)"; g.shadowColor = "hsl(" + h + ",100%,60%)"; g.shadowBlur = 24 * D; g.beginPath(); g.arc(cx, cy, cs * 0.2 * pulse + cs * 0.08, 0, 6.28); g.fill(); g.shadowBlur = 0;
      g.save(); g.translate(cx, cy); g.rotate(e[2] * Math.PI / 2); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(cs * 0.34, 0); g.lineTo(cs * 0.2, -cs * 0.09); g.lineTo(cs * 0.2, cs * 0.09); g.closePath(); g.fill(); g.restore();
      label(LGMeta.CBL[e[3]], cx, cy, cs / D * 0.2);
    }
    else if (c === "o" || c === "T") {
      const on = cur.lit.has(key), rq = (m.req && m.req[key]) || 7, h = rq === 7 ? hue + 30 : mhue(rq), q = cs * 0.3 * (on ? 1 + 0.08 * Math.sin(T * 6) : 1);
      g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4 + (on ? T * 0.5 : 0));
      g.fillStyle = on ? "hsl(" + h + ",100%,76%)" : "hsla(" + h + ",50%,50%,.18)"; g.strokeStyle = on ? "#fff" : "hsla(" + h + ",90%,70%,.75)"; g.lineWidth = 2 * D;
      if (on) { g.shadowColor = "hsl(" + h + ",100%,60%)"; g.shadowBlur = 32 * D; }
      g.beginPath(); g.roundRect(-q, -q, q * 2, q * 2, q * 0.25); g.fill(); g.stroke(); g.restore(); g.shadowBlur = 0;
      if (c === "T") { const ch = cur.charge && cur.charge[key] !== undefined ? cur.charge[key] : 1; g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 1.5 * D; g.beginPath(); g.arc(cx, cy, cs * 0.44, 0, 6.28); g.stroke(); g.strokeStyle = "hsla(" + h + ",100%,75%,.95)"; g.lineWidth = 3.2 * D; g.beginPath(); g.arc(cx, cy, cs * 0.44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ch); g.stroke(); }
      if (S.cb) label(LGMeta.CBL[rq], cx, cy, cs / D * 0.26);
    }
    else if (c === "P") {
      g.save(); g.translate(cx, cy); const q = cs * 0.36; g.beginPath(); g.moveTo(0, -q); g.lineTo(q * 0.95, q * 0.7); g.lineTo(-q * 0.95, q * 0.7); g.closePath();
      const gr = g.createLinearGradient(-q, 0, q, 0); gr.addColorStop(0, "rgba(255,80,80,.6)"); gr.addColorStop(0.5, "rgba(80,255,120,.5)"); gr.addColorStop(1, "rgba(80,140,255,.6)");
      g.fillStyle = gr; g.fill(); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 2 * D; g.stroke(); g.restore();
    }
    else if (c === "w" || c === "x") {
      g.save(); g.translate(cx, cy); g.rotate((c === "w" ? -Math.PI / 4 : Math.PI / 4) + Math.PI / 2); g.lineCap = "round"; g.strokeStyle = "rgba(255,190,255,.9)"; g.lineWidth = 4.5 * D; g.setLineDash([7 * D, 5 * D]);
      g.beginPath(); g.moveTo(0, -s * 1.05); g.lineTo(0, s * 1.05); g.stroke(); g.setLineDash([]); g.restore();
      g.fillStyle = "rgba(255,255,255,.85)"; g.font = "bold " + Math.round(cs * 0.2) + "px system-ui,sans-serif"; g.fillText("↔", cx + cs * 0.3, cy - cs * 0.3);
    }
    else if (c === "S") { g.save(); g.translate(cx, cy); g.strokeStyle = "rgba(190,230,255,.9)"; g.fillStyle = "rgba(150,200,255,.15)"; g.lineWidth = 2 * D; const q = cs * 0.34; g.beginPath(); g.rect(-q, -q, q * 2, q * 2); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-q, q); g.lineTo(q, -q); g.stroke(); g.restore(); }
    else if (c === "R" || c === "G" || c === "B") {
      const h = FHUE[c]; g.fillStyle = "hsla(" + h + ",100%,55%,.25)"; g.strokeStyle = "hsl(" + h + ",100%,65%)"; g.lineWidth = 3 * D; g.shadowColor = "hsl(" + h + ",100%,60%)"; g.shadowBlur = 10 * D;
      g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; g.lineTo(cx + Math.cos(a) * cs * 0.36, cy + Math.sin(a) * cs * 0.36); } g.closePath(); g.fill(); g.stroke(); g.shadowBlur = 0;
      label(c === "R" ? "К" : c === "G" ? "З" : "С", cx, cy, cs / D * 0.24);
    }
    else if (c >= "1" && c <= "4") {
      const h = PHUE[c]; g.lineWidth = 3 * D; for (let i = 0; i < 3; i++) { g.strokeStyle = "hsla(" + h + ",100%," + (60 + i * 8) + "%," + (0.9 - i * 0.2) + ")"; g.beginPath(); g.arc(cx, cy, cs * (0.12 + i * 0.1), T * (i % 2 ? -2 : 2) + i, T * (i % 2 ? -2 : 2) + i + 4.2); g.stroke(); }
      g.fillStyle = "#fff"; g.font = "bold " + Math.round(cs * 0.2) + "px system-ui,sans-serif"; g.fillText(c, cx, cy);
    }
    else {
      const fixed = c === "a" || c === "b"; let an;
      if (fixed) an = c === "a" ? -Math.PI / 4 : Math.PI / 4; else { const o = cur.rot[y][x]; o.a += (o.t - o.a) * Math.min(1, dt * 18); an = o.a; }
      g.save(); g.translate(cx, cy); g.rotate(an + Math.PI / 2); g.lineCap = "round";
      if (!fixed) { g.strokeStyle = "hsla(" + hue + ",100%,70%,.3)"; g.lineWidth = 12 * D; g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s); g.stroke(); }
      g.strokeStyle = fixed ? "#7d7a9a" : "#fff"; g.lineWidth = (fixed ? 5 : 6) * D; if (!fixed) { g.shadowColor = "hsl(" + hue + ",100%,70%)"; g.shadowBlur = 14 * D; }
      g.beginPath(); g.moveTo(0, -s * 1.05); g.lineTo(0, s * 1.05); g.stroke(); g.shadowBlur = 0;
      if (fixed) { g.fillStyle = "#3a3652"; [-1, 1].forEach(k => { g.beginPath(); g.arc(0, k * s * 1.05, 4 * D, 0, 6.28); g.fill(); }); }
      g.restore();
    }
  }
  if (cur.hint && !cur.over) { const [cx, cy] = cellXY(cur.hint.x, cur.hint.y), k = 0.85 + 0.15 * Math.sin(T * 6); g.strokeStyle = "rgba(255,210,90," + (0.6 + 0.3 * Math.sin(T * 6)) + ")"; g.lineWidth = 3 * D; g.beginPath(); g.arc(cx, cy, cs * 0.5 * k, 0, 6.28); g.stroke(); }
  if (tutHand && !cur.over) {
    const [cx, cy] = cellXY(tutHand[0], tutHand[1]), b = Math.sin(T * 5) * 0.06 * cs;
    g.strokeStyle = "rgba(255,255,255," + (0.5 + 0.4 * Math.sin(T * 5)) + ")"; g.lineWidth = 3 * D; g.beginPath(); g.arc(cx, cy, cs * 0.46 + b, 0, 6.28); g.stroke();
    g.font = Math.round(cs * 0.6) + "px serif"; g.fillText("👆", cx + cs * 0.15, cy + cs * 0.5 + b);
  }
}
let last = performance.now();
let perfN = 0, perfSum = 0;
function perfWatch(r) {
  if (S.perfChecked || S.rmUser || !cur || cur.over || document.hidden || r > 0.5) return;
  if (++perfN <= 30) return; perfSum += r;
  if (perfN === 180) { const avg = perfSum / 150; S.perfChecked = true; if (avg > 0.034 && !S.rm) { S.rm = true; S.lowres = true; layout(); toast("⚡ Включил «Меньше эффектов» для плавности"); } save(); }
}
function loop(n) {
  const rawDt = (n - last) / 1000, dt = Math.min(0.05, rawDt); last = n; T += dt; perfWatch(rawDt);
  if (cur && cur.kind === "chaos" && chaos && !chaos.done && $("win").hidden && $("sheet").hidden) {
    chaos.t -= dt; const sec = Math.ceil(chaos.t); if (sec !== chaos.lastSec) { chaos.lastSec = sec; updateHUD(); if (sec <= 10 && sec > 0) LGAudio.tick(); } if (chaos.t <= 0) endChaos();
  }
  drawBg(dt);
  if (cur) {
    const k = Math.min(1, (T - (cur.t0 || 0)) / 0.5), e2 = 1 - Math.pow(1 - k, 3);
    if (k < 1) { g.save(); g.globalAlpha = 0.2 + 0.8 * e2; g.translate(W / 2, H / 2); g.scale(0.9 + 0.1 * e2, 0.9 + 0.1 * e2); g.translate(-W / 2, -H / 2); drawBoard(dt); g.restore(); } else drawBoard(dt);
    if (cur.hasTimed && !cur.over) updateCharge(dt);
  } else drawMenuScene();
  particles(dt);
  if (!S.rm && bloomG) { bloomG.clearRect(0, 0, bloomC.width, bloomC.height); bloomG.drawImage(cv, 0, 0, bloomC.width, bloomC.height); g.globalCompositeOperation = "lighter"; g.globalAlpha = cur ? 0.55 : 0.2; g.drawImage(bloomC, 0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
  if (vig) { g.fillStyle = vig; g.fillRect(0, 0, W, H); }
  if (flash > 0) { g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(255,255,255," + flash * 0.16 + ")"; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over"; flash = Math.max(0, flash - dt * 1.4); }
  requestAnimationFrame(loop);
}

/* ---------- start & deep links ---------- */
function handleHash() {
  const h = location.hash.slice(1); if (!h) return false;
  const q = {}; h.split("&").forEach(kv => { const i = kv.indexOf("="); if (i > 0) q[kv.slice(0, i)] = kv.slice(i + 1); });
  try { history.replaceState(null, "", baseUrl()); } catch (e) {}
  if (h === "daily") { openLevel("daily", today()); return true; }
  if (h === "chaos") { startChaos(); return true; }
  const mv = /^\d{1,3}$/.test(q.m || "") ? +q.m : 0;
  if (/^\d{1,4}$/.test(q.l || "")) { openLevel("inf", +q.l); if (mv) { cur.challenge = mv; setTip("🏁 Друг прошёл за " + mv + " ход. Побей!", 6000); } return true; }
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.d || "")) { if (openLevel("daily", q.d) !== false && mv) { cur.challenge = mv; setTip("🏁 Друг прошёл за " + mv + " ход. Побей!", 6000); } return true; }
  if (q.e) { const lv = decodeLevel(q.e); if (lv) { openLevel("custom", 0, lv); setTip("🎁 Уровень от друга. Идеал: " + lv.par + " ход.", 6000); return true; } toast("Ссылка на уровень повреждена"); }
  if (/^\d{1,3}$/.test(q.x || "")) toast("⚡ Друг набрал " + q.x + " в «Хаосе». Попробуешь больше?");
  return false;
}
layout(); show("menu"); syncState();
if (!handleHash() && S.notify && !S.daily[today()]) setTimeout(() => setTip("🌱 Ежедневный сад ждёт тебя", 6000), 500);
requestAnimationFrame(loop); registerSW();
document.addEventListener("visibilitychange", () => { if (!document.hidden && S.sound && LGAudio.state !== "none" && LGAudio.state !== "running") setTimeout(() => { if (LGAudio.state !== "running") toast("🔇 Тапни по экрану, чтобы вернуть звук"); }, 700); });
window.__LG = { setNow: d => { nowOv = d; }, offerTheme, openEvent, openRank, gardenTap, updateCharge, tryWin, openLevel, openEditor, startChaos, flip, doHint, editTap, selTool, publish, renderCard, handleHash, S: () => S, cur: () => cur, chaos: () => chaos, endChaos };
})();
