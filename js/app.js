(function () {
"use strict";
const { C, R, BS, DV, trace, generate, levelParams, chaosParams, tierName, dailyInfo, emojiArt, hashStr, rng, modelOf, encodeLevel, decodeLevel, scramble, countCrystals, isRot } = LG;
const { THEMES, ACHIEVEMENTS, TIPS, CBL, MASK_HUE } = LGMeta;
const $ = id => document.getElementById(id);
const cv = $("cv"); let g = cv.getContext("2d");
const rootEl = document.documentElement, KEY = "laser-garden-v2";

const DEF = () => ({ inf: { level: 0, stars: {} }, daily: {}, streak: { count: 0, last: "", best: 0 }, sound: true, music: true, vib: true, cb: false, rm: false, theme: "neon", tut: false, seen: {}, achv: {}, perfectRun: 0, noHintRun: 0, chaosBest: 0, published: 0, solved: 0, notify: false });
let S = DEF();
try { S = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} syncState(); };
LGAudio.enabled = S.sound; LGAudio.music = S.music; LGAudio.setTheme(S.theme);
const pad = n => String(n).padStart(2, "0");
const ds = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const today = () => ds(new Date());
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return ds(d); };
const vib = p => { if (S.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
function syncState() {
  try {
    const t = today();
    if ("caches" in window) caches.open("lg-state").then(c => c.put(new URL("lg-state.json", location.href).href, new Response(JSON.stringify({ done: S.daily[t] ? t : "", streak: (S.streak.last === t || S.streak.last === yesterday()) ? S.streak.count : 0 }), { headers: { "content-type": "application/json" } }))).catch(() => {});
    if (navigator.setAppBadge) { if (S.notify && !S.daily[t]) navigator.setAppBadge(1).catch(() => {}); else if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); }
  } catch (e) {}
}
const theme = () => THEMES.find(t => t.id === S.theme) || THEMES[0];
const totalStars = () => Object.values(S.inf.stars).reduce((a, b) => a + b, 0);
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
  D = Math.min(devicePixelRatio || 1, 2.5);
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
function toast(text) { const t = $("toast"); t.innerHTML = "<div></div>"; t.firstChild.textContent = text; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3800); }

function show(name) {
  $("menu").hidden = name !== "menu"; $("hud").hidden = name === "menu"; $("editBar").hidden = name !== "edit";
  const ed = name === "edit"; $("hUndo").hidden = ed; $("hHint").hidden = ed || (cur && cur.kind === "chaos"); $("hReset").hidden = ed;
  if (name === "menu") { LGAudio.setBoost(1); cur = null; chaos = null; tutHand = null; setTip(null); refreshMenu(); LGAudio.setMode("menu"); setHue(theme().base); }
  else { LGAudio.setMode("play"); LGAudio.setProgress(0); }
  layout();
}
function featuresOf(lv) {
  const flat = lv.rows.join(""), cols = new Set(lv.em.map(e => e[3]));
  return { colors: cols.size > 1 || !cols.has(7) || /[RGB]/.test(flat), filter: /[RGB]/.test(flat), portal: /[1-4]/.test(flat), splitter: /S/.test(flat), fixed: /[ab]/.test(flat), multi: lv.em.length > 1 };
}
function buildCur(kind, arg, lv, title, sub) {
  const m = modelOf(lv), ang = c => (c === "/" ? -Math.PI / 4 : Math.PI / 4);
  return { kind, arg, lv, m, total: countCrystals(m.g), title, sub, moves: 0, undo: [], hintUsed: false, hint: null, over: false, stars: 0,
    rot: m.g.map(r => r.map(c => ({ a: ang(c), t: ang(c) }))), lit: new Set(trace(m).lit), feat: featuresOf(lv) };
}
function openLevel(kind, arg, custom) {
  let lv, title, sub, h; LGAudio.setBoost(kind === "chaos" ? 1.2 : 1);
  if (kind === "inf") { lv = generate(hashStr("inf-" + arg), levelParams(arg)); title = "Уровень " + (arg + 1); sub = tierName(arg); h = (theme().base + arg * 23) % 360; }
  else if (kind === "daily") { const di = dailyInfo(arg); lv = generate(di.seed, di.params); title = "Ежедневный сад"; sub = di.label; h = di.hue; }
  else if (kind === "chaos") { lv = generate(hashStr("chaos-" + chaos.seed + "-" + arg), chaosParams(arg)); title = "⚡ Хаос"; sub = ""; h = (arg * 41 + 300) % 360; }
  else { lv = custom; title = "Уровень друга"; sub = "идеал " + lv.par; h = 160; }
  cur = buildCur(kind, arg, lv, title, sub);
  if (kind === "custom") cur.enc = encodeLevel(lv);
  parts.length = 0; rings.length = 0; flash = 0; tutHand = null;
  setHue(h); $("win").hidden = true; show("play"); updateHUD(); LGAudio.setProgress(cur.lit.size / cur.total);
  if (kind === "inf" && arg === 0 && !S.tut) { tutStage(0); }
  else { setTip(null); const order = ["color", "filter", "portal", "splitter", "fixed", "multi"], k = order.find(x => cur.feat[x] && !S.seen[x]); if (k) { S.seen[k] = 1; save(); setTip(TIPS[k], 7000); } }
}
function tutStage(n) {
  if (n === 0) { const sol = cur.lv.sol; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const c = cur.m.g[y][x]; if (isRot(c) && sol[y][x] !== c) { tutHand = [x, y]; setTip("👆 Тапни по зеркалу, чтобы повернуть его", 0); return; } } }
  else if (n === 1) { tutHand = null; setTip("💎 Направь луч во все кристаллы", 7000); }
}
function updateHUD() {
  if (!cur) return;
  if (cur.kind === "chaos" && chaos) { $("hTitle").textContent = "⚡ Хаос · " + Math.max(0, Math.ceil(chaos.t)) + " с"; $("hSub").textContent = "решено " + chaos.score + " · рекорд " + S.chaosBest; }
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
  if (tutHand) { tutHand = null; tutStage(1); }
  check(); updateHUD();
}
function check() {
  const r = trace(cur.m), prev = cur.lit;
  r.lit.forEach(k => { if (!prev.has(k)) { const [x, y] = k.split(",").map(Number), [cx, cy] = cellXY(x, y); burst(cx, cy, 30, hue + 30); ring(cx, cy, hue + 30); LGAudio.note(x + y * 2, 1.6); vib(15); } });
  cur.lit = r.lit; LGAudio.setProgress(cur.total ? cur.lit.size / cur.total : 0);
  if (cur.lit.size >= cur.total && cur.total > 0) winLevel();
}
function checkAch(extra) {
  const ctx = Object.assign({ totalStars: totalStars(), colors: false, portal: false }, extra || {});
  ACHIEVEMENTS.forEach(a => { if (!S.achv[a.id] && a.ok(S, ctx)) { S.achv[a.id] = Date.now(); LGAudio.achieve(); toast("🏆 " + a.n + ": " + a.d); } });
}
function winLevel() {
  cur.over = true;
  const par = cur.lv.par; let stars = cur.moves <= par ? 3 : cur.moves <= par + 2 ? 2 : 1;
  if (cur.hintUsed) stars = Math.min(stars, 2);
  cur.stars = stars; flash = S.rm ? 0 : 1; vib([30, 50, 30, 50, 90]);
  const n = S.rm ? 2 : 6;
  for (let i = 0; i < n; i++) setTimeout(() => { const x = ox + Math.random() * cs * C, y = oy + Math.random() * cs * R; burst(x, y, 45, hue + i * 35, 300); ring(x, y, hue + i * 35, cs * 2); }, i * 130);
  if (cur.kind === "chaos") {
    chaos.score++; chaos.t = Math.min(130, chaos.t + 8); LGAudio.chord(0); updateHUD();
    setTimeout(() => { if (cur && cur.kind === "chaos" && chaos && !chaos.done) { chaos.k++; openLevel("chaos", chaos.k); } }, 700); return;
  }
  LGAudio.chord(2);
  if (cur.kind === "inf") { S.inf.stars[cur.arg] = Math.max(S.inf.stars[cur.arg] || 0, stars); S.inf.level = Math.max(S.inf.level, cur.arg + 1); S.solved++; if (cur.arg === 0) S.tut = true; }
  else if (cur.kind === "daily") {
    const date = cur.arg, prev = S.daily[date];
    if (!prev && date === today()) { if (S.streak.last === yesterday()) S.streak.count++; else if (S.streak.last !== date) S.streak.count = 1; S.streak.last = date; S.streak.best = Math.max(S.streak.best || 0, S.streak.count); }
    if (!prev || stars > prev.stars || (stars === prev.stars && cur.moves < prev.moves)) S.daily[date] = { stars, moves: cur.moves, par };
    S.solved++;
  }
  S.perfectRun = stars === 3 ? S.perfectRun + 1 : 0; S.noHintRun = cur.hintUsed ? 0 : S.noHintRun + 1;
  checkAch({ colors: cur.feat.colors, portal: cur.feat.portal }); save(); updateHUD(); setTimeout(showWin, 1200);
}
function startChaos() { chaos = { seed: (Math.random() * 1e9) | 0, t: 90, score: 0, k: 0, done: false }; openLevel("chaos", 0); setTip("⚡ 90 секунд. Каждый решённый уровень добавляет 8 секунд", 5000); }
function endChaos() {
  if (!chaos || chaos.done) return; chaos.done = true; cur.over = true;
  S.chaosBest = Math.max(S.chaosBest, chaos.score); checkAch(); save(); LGAudio.fail(); vib([60, 40, 60]);
  $("wStars").hidden = true; $("wTitle").textContent = "Время вышло ⏱";
  $("wText").textContent = "Решено: " + chaos.score + "\nРекорд: " + S.chaosBest; $("wText").style.whiteSpace = "pre-line";
  $("wNext").hidden = false; $("wNext").textContent = "Ещё раз"; $("wNote").textContent = ""; $("win").hidden = false;
}
function showWin() {
  if (!cur) return;
  $("wStars").hidden = false; $("wNext").textContent = "Дальше";
  const st = $("wStars").children; for (let i = 0; i < 3; i++) { st[i].classList.remove("on"); void st[i].offsetWidth; if (i < cur.stars) st[i].classList.add("on"); }
  $("wTitle").textContent = cur.stars === 3 ? "Идеально!" : "Свет найден";
  let t = "Ходов: " + cur.moves + " · идеал: " + cur.lv.par;
  if (cur.hintUsed) t += "\nПодсказка использована: максимум 2 звезды";
  if (cur.kind === "daily") t += "\nСерия дней: " + S.streak.count + " 🔥";
  if (cur.challenge) t += "\nЦель друга: " + cur.challenge + " ход." + (cur.moves <= cur.challenge ? " Побит! 🏁" : "");
  $("wText").textContent = t; $("wText").style.whiteSpace = "pre-line";
  $("wNext").hidden = cur.kind !== "inf"; $("wNote").textContent = ""; $("win").hidden = false;
}

function shareLink() {
  const b = baseUrl();
  if (cur.kind === "inf") return b + "#l=" + cur.arg + "&m=" + cur.moves;
  if (cur.kind === "daily") return b + "#d=" + cur.arg + "&m=" + cur.moves;
  if (cur.kind === "custom") return b + "#e=" + cur.enc;
  return b + (chaos ? "#x=" + chaos.score : "");
}
function shareText() {
  if (cur.kind === "chaos") return "⚡ Laser Garden · Хаос\nРешено уровней за время: " + chaos.score + " (рекорд " + S.chaosBest + ")\n" + shareLink();
  const star = "⭐".repeat(cur.stars), vis = trace(cur.m).vis;
  const head = cur.kind === "inf" ? "🔦 Laser Garden · уровень " + (cur.arg + 1) : cur.kind === "daily" ? "🔦 Laser Garden · ежедневный " + cur.arg.split("-").reverse().join(".") : "🔦 Laser Garden · уровень друга";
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
  g.font = "38px system-ui,sans-serif"; g.fillStyle = "#b9a7d1"; g.fillText(cur.kind === "daily" ? "Ежедневный · " + cur.sub : cur.kind === "inf" ? "Уровень " + (cur.arg + 1) + " · " + cur.sub : cur.kind === "chaos" ? "Режим «Хаос»" : "Уровень друга", cw / 2, 195);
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
  else if (t === "crys") setCell(x, y, c === "o" ? "." : "o");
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
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (m.g[y][x] === "o") { const k = x + "," + y, a = tr.arr.get(k) || 0; if (!a) bad = true; req[k] = a; }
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
function nextDailyIn() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = Math.floor((m - n) / 1000); return pad(Math.floor(s / 3600)) + ":" + pad(Math.floor(s % 3600 / 60)); }
function refreshMenu() {
  const lv = S.inf.level; $("infSub").textContent = "Уровень " + (lv + 1) + " · " + tierName(lv);
  const t = today(), di = dailyInfo(t), d = S.daily[t];
  $("dailySub").textContent = d ? "✓ " + "⭐".repeat(d.stars) + " · следующий через " + nextDailyIn() : di.label + " · сложность " + (di.diff + 1) + "/7";
  $("chaosSub").textContent = "рекорд " + S.chaosBest;
  $("statline").textContent = "Пройдено: " + S.solved + " · звёзд: " + totalStars() + " · серия: " + (S.streak.last === t || S.streak.last === yesterday() ? S.streak.count : 0) + " 🔥 (рекорд " + (S.streak.best || 0) + ")";
}
setInterval(() => { if (!$("menu").hidden) refreshMenu(); }, 30000);
function openSettings() {
  const tg = (id, label, on) => '<div class="tog" id="' + id + '"><span>' + label + '</span><div class="sw ' + (on ? "on" : "") + '"></div></div>';
  const ts = totalStars();
  sheet('<h2>Настройки</h2><div class="scroll">' + tg("tS", "Звук", S.sound) + tg("tM", "Музыка", S.music) + tg("tV", "Вибрация", S.vib) + tg("tC", "Режим для дальтоников", S.cb) + tg("tR", "Меньше эффектов", S.rm)
    + '<div style="text-align:left;margin-top:12px;color:var(--mu);font-size:13px">Тема (откроется за звёзды: у тебя ' + ts + '⭐)</div><div class="th">' + THEMES.map(t => '<button data-th="' + t.id + '" class="' + (S.theme === t.id ? "sel " : "") + (ts < t.need ? "lock" : "") + '">' + t.name + "<br><small>" + (ts < t.need ? "🔒 " + t.need + "⭐" : "✓") + "</small></button>").join("") + '</div>'
    + tg("tN", "🔔 Уведомления о ежедневном саде", S.notify) + '<div class="note" style="text-align:left">' + (cfgPush() ? "Придёт в 09:00 по Москве." : "Напоминание покажется внутри приложения.") + '</div><div class="tog" id="tU"><span>Проверить обновление</span><span>⟳</span></div><div class="tog" id="tX"><span>Сбросить прогресс</span><span>🗑</span></div><div class="note">Laser Garden v3.3.0</div></div>');
  const bind = (id, key, after) => { $(id).onclick = () => { S[key] = !S[key]; save(); if (after) after(); openSettings(); LGAudio.init(); LGAudio.tick(); }; };
  bind("tS", "sound", () => { LGAudio.enabled = S.sound; }); bind("tM", "music", () => { LGAudio.music = S.music; }); bind("tV", "vib", () => vib(20)); bind("tC", "cb"); bind("tR", "rm");
  document.querySelectorAll("#sheetBody [data-th]").forEach(b => { b.onclick = () => { const t = THEMES.find(x => x.id === b.dataset.th); if (ts < t.need) { toast("Нужно " + t.need + "⭐"); return; } S.theme = t.id; save(); LGAudio.setTheme(t.id); if (!cur) setHue(t.base); openSettings(); }; });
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
  if (!cur || cur.over) return;
  const x = Math.floor((e.clientX * D - ox) / cs), y = Math.floor((e.clientY * D - oy) / cs);
  if (x < 0 || y < 0 || x >= C || y >= R) return;
  if (cur.kind === "edit") { editTap(x, y); return; }
  if (isRot(cur.m.g[y][x])) flip(x, y, false);
});
$("btnInf").onclick = () => { LGAudio.init(); LGAudio.tick(); openLevel("inf", S.inf.level); };
$("btnDaily").onclick = () => { LGAudio.init(); LGAudio.tick(); openLevel("daily", today()); };
$("btnChaos").onclick = () => { LGAudio.init(); LGAudio.tick(); startChaos(); };
$("btnEdit").onclick = () => { LGAudio.init(); LGAudio.tick(); openEditor(); };
$("btnSet").onclick = openSettings; $("btnHow").onclick = openHow; $("btnAch").onclick = openAch;
$("sheetClose").onclick = () => { $("sheet").hidden = true; };
$("hBack").onclick = () => { $("win").hidden = true; show("menu"); };
$("hUndo").onclick = doUndo; $("hHint").onclick = doHint;
$("hReset").onclick = () => { if (cur && cur.kind !== "edit") { const ch = cur.challenge; if (cur.kind === "custom") openLevel("custom", 0, cur.lv); else openLevel(cur.kind, cur.arg); if (ch) cur.challenge = ch; } };
$("wMenu").onclick = () => { $("win").hidden = true; show("menu"); };
$("wNext").onclick = () => { $("win").hidden = true; if (cur.kind === "chaos") startChaos(); else openLevel("inf", cur.arg + 1); };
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
function drawGarden() {
  const list = []; Object.keys(S.inf.stars).forEach(n => list.push({ n: +n, s: S.inf.stars[n], k: "i" })); Object.keys(S.daily).forEach(d => list.push({ n: hashStr(d) % 1000, s: S.daily[d].stars, k: "d" }));
  list.sort((a, b) => a.n - b.n); const arr = list.slice(-110); g.globalCompositeOperation = "lighter";
  arr.forEach(p => {
    const r = rng(hashStr("pl" + p.k + p.n)), x = (0.04 + r() * 0.92) * W, base = H * (0.985 - r() * 0.04), hgt = H * (0.04 + p.s * 0.028 + r() * 0.05);
    const h = p.k === "d" ? 45 : (theme().base + p.n * 23) % 360, sw = Math.sin(T * 0.8 + p.n) * hgt * 0.12;
    g.strokeStyle = "hsla(" + h + ",80%,55%,.55)"; g.lineWidth = 2 * D; g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + sw * 0.5, base - hgt * 0.5, x + sw, base - hgt); g.stroke();
    const tx = x + sw, ty = base - hgt; g.fillStyle = "hsla(" + h + ",100%,70%,.85)";
    if (p.s >= 2) for (let i = 0; i < p.s + 3; i++) { const a = i / (p.s + 3) * 6.283 + T * 0.3; g.beginPath(); g.ellipse(tx + Math.cos(a) * 7 * D, ty + Math.sin(a) * 7 * D, 5 * D, 3 * D, a, 0, 6.28); g.fill(); }
    g.beginPath(); g.arc(tx, ty, (p.s >= 3 ? 4.5 : 3) * D, 0, 6.28); g.fill();
    if (p.s >= 3) { g.fillStyle = "hsla(" + h + ",100%,70%,.14)"; g.beginPath(); g.arc(tx, ty, 17 * D * (1 + 0.2 * Math.sin(T * 2 + p.n)), 0, 6.28); g.fill(); }
  });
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
    else if (c === "o") {
      const on = cur.lit.has(key), rq = (m.req && m.req[key]) || 7, h = rq === 7 ? hue + 30 : mhue(rq), q = cs * 0.3 * (on ? 1 + 0.08 * Math.sin(T * 6) : 1);
      g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4 + (on ? T * 0.5 : 0));
      g.fillStyle = on ? "hsl(" + h + ",100%,76%)" : "hsla(" + h + ",50%,50%,.18)"; g.strokeStyle = on ? "#fff" : "hsla(" + h + ",90%,70%,.75)"; g.lineWidth = 2 * D;
      if (on) { g.shadowColor = "hsl(" + h + ",100%,60%)"; g.shadowBlur = 32 * D; }
      g.beginPath(); g.roundRect(-q, -q, q * 2, q * 2, q * 0.25); g.fill(); g.stroke(); g.restore(); g.shadowBlur = 0;
      if (S.cb) label(LGMeta.CBL[rq], cx, cy, cs / D * 0.26);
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
function loop(n) {
  const dt = Math.min(0.05, (n - last) / 1000); last = n; T += dt;
  if (cur && cur.kind === "chaos" && chaos && !chaos.done && $("win").hidden && $("sheet").hidden) {
    chaos.t -= dt; const sec = Math.ceil(chaos.t); if (sec !== chaos.lastSec) { chaos.lastSec = sec; updateHUD(); if (sec <= 10 && sec > 0) LGAudio.tick(); } if (chaos.t <= 0) endChaos();
  }
  drawBg(dt);
  if (cur) drawBoard(dt); else drawMenuScene();
  particles(dt);
  if (!S.rm && bloomG) { bloomG.clearRect(0, 0, bloomC.width, bloomC.height); bloomG.drawImage(cv, 0, 0, bloomC.width, bloomC.height); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.55; g.drawImage(bloomC, 0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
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
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.d || "")) { openLevel("daily", q.d); if (mv) { cur.challenge = mv; setTip("🏁 Друг прошёл за " + mv + " ход. Побей!", 6000); } return true; }
  if (q.e) { const lv = decodeLevel(q.e); if (lv) { openLevel("custom", 0, lv); setTip("🎁 Уровень от друга. Идеал: " + lv.par + " ход.", 6000); return true; } toast("Ссылка на уровень повреждена"); }
  if (/^\d{1,3}$/.test(q.x || "")) toast("⚡ Друг набрал " + q.x + " в «Хаосе». Попробуешь больше?");
  return false;
}
layout(); show("menu"); syncState();
if (!handleHash() && S.notify && !S.daily[today()]) setTimeout(() => setTip("🌱 Ежедневный сад ждёт тебя", 6000), 500);
requestAnimationFrame(loop); registerSW();
document.addEventListener("visibilitychange", () => { if (!document.hidden && S.sound && LGAudio.state !== "none" && LGAudio.state !== "running") setTimeout(() => { if (LGAudio.state !== "running") toast("🔇 Тапни по экрану, чтобы вернуть звук"); }, 700); });
window.__LG = { openLevel, openEditor, startChaos, flip, doHint, editTap, selTool, publish, renderCard, handleHash, S: () => S, cur: () => cur, chaos: () => chaos, endChaos };
})();
