(function () {
"use strict";
const { C, R, BS, DIRS, trace, generate, levelParams, tierName, dailyInfo, emojiArt, hashStr } = LG;
const $ = id => document.getElementById(id);
const cv = $("cv"), g = cv.getContext("2d"), rootEl = document.documentElement;
const KEY = "laser-garden-v2";

let S = { inf: { level: 0, stars: {} }, daily: {}, streak: { count: 0, last: "", best: 0 }, sound: true, vib: true, solved: 0 };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const pad = n => String(n).padStart(2, "0");
const ds = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const today = () => ds(new Date());
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return ds(d); };
LGAudio.enabled = S.sound;
const vib = p => { if (S.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };

let W, H, D, cs, ox, oy, T = 0, cur = null, hue = 190, flash = 0;
const parts = [], rings = [], flies = [];
for (let i = 0; i < 60; i++) flies.push({ x: Math.random(), y: Math.random(), v: 0.008 + Math.random() * 0.03, p: Math.random() * 6.28, s: 0.8 + Math.random() * 2 });

function layout() {
  D = Math.min(devicePixelRatio || 1, 2.5);
  W = cv.width = Math.round(innerWidth * D); H = cv.height = Math.round(innerHeight * D);
  const top = ($("hud").hidden ? 0 : $("hud").offsetHeight * D) + 10 * D, bot = 24 * D;
  cs = Math.min(W / (C + 0.5), (H - top - bot) / (R + 0.2));
  ox = (W - cs * C) / 2; oy = top + ((H - top - bot) - cs * R) / 2;
}
addEventListener("resize", layout);

function setHue(h) { hue = h; rootEl.style.setProperty("--h", h); }
function show(name) {
  $("menu").hidden = name !== "menu"; $("hud").hidden = name !== "play";
  if (name === "menu") { cur = null; refreshMenu(); }
  layout();
}

function openLevel(kind, arg) {
  let lv, title, sub, h;
  if (kind === "inf") { lv = generate(hashStr("inf-" + arg), levelParams(arg)); title = "Уровень " + (arg + 1); sub = tierName(arg); h = (arg * 23 + 170) % 360; }
  else { const di = dailyInfo(arg); lv = generate(di.seed, di.params); title = "Ежедневный сад"; sub = di.label; h = di.hue; }
  const grid = lv.rows.map(r => r.split(""));
  let total = 0; grid.forEach(r => r.forEach(c => { if (c === "o") total++; }));
  const ang = c => (c === "/" ? -Math.PI / 4 : Math.PI / 4);
  cur = { kind, arg, lv, grid, total, title, sub, moves: 0, undo: [], hintUsed: false, hint: null, over: false, stars: 0,
    rot: grid.map(r => r.map(c => ({ a: ang(c), t: ang(c) }))), lit: new Set(trace(grid).lit) };
  parts.length = 0; rings.length = 0; flash = 0;
  setHue(h); $("win").hidden = true; show("play"); updateHUD();
}

function updateHUD() {
  if (!cur) return;
  $("hTitle").textContent = cur.title;
  $("hSub").textContent = cur.sub + " · ходы " + cur.moves + " / идеал " + cur.lv.par;
  $("hUndo").disabled = !cur.undo.length || cur.over; $("hHint").disabled = cur.over;
  $("hHint").classList.toggle("pulse", !!cur.hint);
}

function cellXY(x, y) { return [ox + (x + 0.5) * cs, oy + (y + 0.5) * cs]; }
function burst(x, y, n, h, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = (30 + Math.random() * (sp || 220)) * D; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, h: h + Math.random() * 50 - 25, r: (1 + Math.random() * 2.5) * D }); } }
function ring(x, y, h, mx) { rings.push({ x, y, r: 0, l: 1, h, mx: mx || cs * 1.3 }); }

function flip(x, y, isUndo) {
  const c = cur.grid[y][x]; cur.grid[y][x] = c === "/" ? BS : "/"; cur.rot[y][x].t += Math.PI / 2;
  if (isUndo) { cur.moves = Math.max(0, cur.moves - 1); LGAudio.undo(); } else { cur.moves++; cur.undo.push([x, y]); LGAudio.click(); }
  vib(8); cur.hint = null;
  const [cx, cy] = cellXY(x, y); burst(cx, cy, 6, hue, 120); ring(cx, cy, hue, cs * 0.7);
  check(); updateHUD();
}

function check() {
  const r = trace(cur.grid), prev = cur.lit;
  r.lit.forEach(k => { if (!prev.has(k)) { const [x, y] = k.split(",").map(Number), [cx, cy] = cellXY(x, y); burst(cx, cy, 30, hue + 30); ring(cx, cy, hue + 30); LGAudio.note(x + y * 2, 1.6); vib(15); } });
  cur.lit = r.lit;
  if (cur.lit.size >= cur.total) winLevel();
}

function winLevel() {
  cur.over = true;
  const par = cur.lv.par; let stars = cur.moves <= par ? 3 : cur.moves <= par + 2 ? 2 : 1;
  if (cur.hintUsed) stars = Math.min(stars, 2);
  cur.stars = stars; flash = 1; vib([30, 50, 30, 50, 90]); LGAudio.chord(2);
  for (let i = 0; i < 6; i++) setTimeout(() => { const x = ox + Math.random() * cs * C, y = oy + Math.random() * cs * R; burst(x, y, 45, hue + i * 35, 300); ring(x, y, hue + i * 35, cs * 2); }, i * 130);
  if (cur.kind === "inf") {
    S.inf.stars[cur.arg] = Math.max(S.inf.stars[cur.arg] || 0, stars); S.inf.level = Math.max(S.inf.level, cur.arg + 1); S.solved++;
  } else {
    const date = cur.arg, prev = S.daily[date];
    if (!prev) {
      if (S.streak.last === yesterday()) S.streak.count++; else if (S.streak.last !== date) S.streak.count = 1;
      S.streak.last = date; S.streak.best = Math.max(S.streak.best || 0, S.streak.count);
    }
    if (!prev || stars > prev.stars || (stars === prev.stars && cur.moves < prev.moves)) S.daily[date] = { stars, moves: cur.moves, par };
  }
  save(); updateHUD(); setTimeout(showWin, 1200);
}

function showWin() {
  if (!cur) return;
  const st = $("wStars").children; for (let i = 0; i < 3; i++) { st[i].classList.remove("on"); void st[i].offsetWidth; if (i < cur.stars) st[i].classList.add("on"); }
  $("wTitle").textContent = cur.stars === 3 ? "Идеально!" : "Свет найден";
  let t = "Ходов: " + cur.moves + " · идеал: " + cur.lv.par;
  if (cur.hintUsed) t += "\nПодсказка использована: максимум 2 звезды";
  if (cur.kind === "daily") t += "\nСерия дней: " + S.streak.count + " 🔥";
  $("wText").textContent = t; $("wText").style.whiteSpace = "pre-line";
  $("wNext").hidden = cur.kind !== "inf"; $("wNote").textContent = ""; $("win").hidden = false;
}

function shareText() {
  const star = "⭐".repeat(cur.stars), vis = trace(cur.grid).vis;
  const head = cur.kind === "inf" ? "🔦 Лазерный сад · уровень " + (cur.arg + 1) : "🔦 Лазерный сад · ежедневный " + cur.arg.split("-").reverse().join(".");
  return head + "\n" + star + " · " + cur.moves + " ход. (идеал " + cur.lv.par + ")" + (cur.kind === "daily" ? " · серия " + S.streak.count + "🔥" : "") + "\n\n" + emojiArt(cur.grid, vis);
}
async function share() {
  const text = shareText();
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); $("wNote").textContent = "Скопировано в буфер обмена"; } catch (e) { $("wNote").textContent = "Не удалось скопировать"; }
}

function doHint() {
  if (!cur || cur.over) return;
  const sol = cur.lv.sol, cand = [];
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const c = cur.grid[y][x]; if ((c === "/" || c === BS) && sol[y][x] !== c) cand.push([x, y]); }
  if (!cand.length) return;
  const [x, y] = cand[0]; cur.hint = { x, y }; cur.hintUsed = true; LGAudio.hint(); vib(12); updateHUD();
}
function doUndo() { if (!cur || cur.over || !cur.undo.length) return; const [x, y] = cur.undo.pop(); flip(x, y, true); }

cv.addEventListener("pointerdown", e => {
  e.preventDefault(); LGAudio.init();
  if (!cur || cur.over) return;
  const x = Math.floor((e.clientX * D - ox) / cs), y = Math.floor((e.clientY * D - oy) / cs);
  if (x < 0 || y < 0 || x >= C || y >= R) return;
  const c = cur.grid[y][x]; if (c === "/" || c === BS) flip(x, y, false);
});

function nextDailyIn() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); const s = Math.floor((m - n) / 1000); return pad(Math.floor(s / 3600)) + ":" + pad(Math.floor(s % 3600 / 60)); }
function refreshMenu() {
  const lv = S.inf.level; $("infSub").textContent = "Уровень " + (lv + 1) + " · " + tierName(lv);
  const t = today(), di = dailyInfo(t), d = S.daily[t];
  $("dailySub").textContent = d ? "✓ " + "⭐".repeat(d.stars) + " · следующий через " + nextDailyIn() : di.label + " · сложность " + (di.diff + 1) + "/7";
  const stars = Object.values(S.inf.stars).reduce((a, b) => a + b, 0);
  $("statline").textContent = "Пройдено: " + S.solved + " · звёзд: " + stars + " · серия: " + (S.streak.last === t || S.streak.last === yesterday() ? S.streak.count : 0) + " 🔥 (рекорд " + (S.streak.best || 0) + ")";
  setHue(190);
}
setInterval(() => { if (!$("menu").hidden) refreshMenu(); }, 30000);

function sheet(html) { $("sheetBody").innerHTML = html; $("sheet").hidden = false; }
function openSettings() {
  sheet('<h2>Настройки</h2><div class="tog" id="tS"><span>Звук</span><div class="sw ' + (S.sound ? "on" : "") + '"></div></div><div class="tog" id="tV"><span>Вибрация</span><div class="sw ' + (S.vib ? "on" : "") + '"></div></div><div class="tog" id="tR"><span>Сбросить прогресс</span><span>🗑</span></div><div class="note">Лазерный сад v2.0</div>');
  $("tS").onclick = () => { S.sound = !S.sound; LGAudio.enabled = S.sound; save(); openSettings(); LGAudio.init(); LGAudio.tick(); };
  $("tV").onclick = () => { S.vib = !S.vib; save(); openSettings(); vib(20); };
  $("tR").onclick = () => { if (confirm("Стереть весь прогресс?")) { S = { inf: { level: 0, stars: {} }, daily: {}, streak: { count: 0, last: "", best: 0 }, sound: S.sound, vib: S.vib, solved: 0 }; save(); refreshMenu(); $("sheet").hidden = true; } };
}
function openHow() {
  sheet('<h2>Как играть</h2><p>Из эмиттера бьёт лазер. Тапай по белым зеркалам, чтобы повернуть их, и направь луч во все кристаллы 💎.</p><p>Серые зеркала с болтами неподвижны. Стеклянный куб делит луч надвое. Стены поглощают свет.</p><p>Звёзды зависят от числа ходов: 3 за идеал, 2 за идеал +2. Подсказка 💡 ограничивает результат двумя звёздами.</p><p>В ежедневном саду у всех одна и та же головоломка. Чем ближе к воскресенью, тем она сложнее.</p>');
}

$("btnInf").onclick = () => { LGAudio.init(); LGAudio.tick(); openLevel("inf", S.inf.level); };
$("btnDaily").onclick = () => { LGAudio.init(); LGAudio.tick(); openLevel("daily", today()); };
$("btnSet").onclick = openSettings; $("btnHow").onclick = openHow;
$("sheetClose").onclick = () => { $("sheet").hidden = true; };
$("hBack").onclick = () => { $("win").hidden = true; show("menu"); };
$("hUndo").onclick = doUndo; $("hHint").onclick = doHint;
$("hReset").onclick = () => { if (cur) openLevel(cur.kind, cur.arg); };
$("wMenu").onclick = () => { $("win").hidden = true; show("menu"); };
$("wNext").onclick = () => { openLevel("inf", cur.arg + 1); };
$("wShare").onclick = share;

function passPath(segs) { g.beginPath(); for (const s of segs) { const [a, b] = cellXY(s[0], s[1]); g.moveTo(a, b); g.lineTo(ox + (s[2] + 0.5) * cs, oy + (s[3] + 0.5) * cs); } }
function glowSegs(segs, k) {
  g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.lineJoin = "round";
  const sc = (cs / (60 * D) + 0.5) * 0.5 * D * k;
  [[22, 0.06, 55], [10, 0.18, 60], [3.4, 0.95, 88]].forEach(([w, a, l]) => { g.strokeStyle = "hsla(" + hue + ",100%," + l + "%," + a + ")"; g.lineWidth = w * sc; passPath(segs); g.stroke(); });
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
  const bg = g.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, H * 0.95);
  bg.addColorStop(0, "hsl(" + hue + ",55%,11%)"); bg.addColorStop(1, "#05030c"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "lighter";
  for (const f of flies) { f.y -= f.v * dt; f.x += Math.sin(T * 0.7 + f.p) * 0.0004; if (f.y < -0.05) { f.y = 1.05; f.x = Math.random(); } g.fillStyle = "hsla(" + (hue + 20) + ",90%,70%," + (0.15 + 0.2 * Math.sin(T * 2 + f.p)) + ")"; g.beginPath(); g.arc(f.x * W, f.y * H, f.s * D, 0, 6.28); g.fill(); }
  g.globalCompositeOperation = "source-over";
}
function drawMenuScene() {
  const segs = [];
  for (let i = 0; i < 3; i++) { const a = T * 0.12 * (i + 1) + i * 2.1, x0 = (i % 2 ? 7 : 0), y0 = i * 3; segs.push([x0, y0, x0 + Math.cos(a) * 12, y0 + Math.sin(a) * 12]); }
  glowSegs(segs, 0.7);
}
function drawBoard(dt) {
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const [cx, cy] = cellXY(x, y); g.fillStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.arc(cx, cy, 1.5 * D, 0, 6.28); g.fill(); }
  const r = trace(cur.grid), pulse = 0.7 + 0.3 * Math.sin(T * 3);
  glowSegs(r.segs, 1 + flash * 0.6);
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) {
    const c = cur.grid[y][x]; if (c === ".") continue; const [cx, cy] = cellXY(x, y), s = cs * 0.38;
    if (c === "#") { g.fillStyle = "#150f26"; g.strokeStyle = "rgba(150,120,255,.38)"; g.lineWidth = 1.5 * D; const q = cs * 0.42; g.beginPath(); g.roundRect(cx - q, cy - q, q * 2, q * 2, 8 * D); g.fill(); g.stroke(); }
    else if (DIRS[c]) { g.fillStyle = "hsl(" + hue + ",100%,72%)"; g.shadowColor = "hsl(" + hue + ",100%,60%)"; g.shadowBlur = 24 * D; g.beginPath(); g.arc(cx, cy, cs * 0.2 * pulse + cs * 0.08, 0, 6.28); g.fill(); g.shadowBlur = 0; }
    else if (c === "o") {
      const on = cur.lit.has(x + "," + y), q = cs * 0.3 * (on ? 1 + 0.08 * Math.sin(T * 6) : 1);
      g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4 + (on ? T * 0.5 : 0));
      g.fillStyle = on ? "hsl(" + (hue + 30) + ",100%,76%)" : "rgba(120,100,180,.25)"; g.strokeStyle = on ? "#fff" : "hsla(" + hue + ",60%,70%,.6)"; g.lineWidth = 2 * D;
      if (on) { g.shadowColor = "hsl(" + (hue + 30) + ",100%,60%)"; g.shadowBlur = 32 * D; }
      g.beginPath(); g.roundRect(-q, -q, q * 2, q * 2, q * 0.25); g.fill(); g.stroke(); g.restore(); g.shadowBlur = 0;
    }
    else if (c === "S") { g.save(); g.translate(cx, cy); g.strokeStyle = "rgba(190,230,255,.9)"; g.fillStyle = "rgba(150,200,255,.15)"; g.lineWidth = 2 * D; const q = cs * 0.34; g.beginPath(); g.rect(-q, -q, q * 2, q * 2); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-q, q); g.lineTo(q, -q); g.stroke(); g.restore(); }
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
}
let last = performance.now();
function loop(n) {
  const dt = Math.min(0.05, (n - last) / 1000); last = n; T += dt;
  drawBg(dt);
  if (cur) drawBoard(dt); else drawMenuScene();
  particles(dt);
  if (flash > 0) { g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(255,255,255," + flash * 0.16 + ")"; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over"; flash = Math.max(0, flash - dt * 1.4); }
  requestAnimationFrame(loop);
}
layout(); show("menu"); requestAnimationFrame(loop);
if ("serviceWorker" in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
window.__LG = { openLevel, flip, doHint, S: () => S, cur: () => cur };
})();
