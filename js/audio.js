(function (root) {
"use strict";
let fbG, wetG, hiddenMute = false, AC, master, enabled = true, musicOn = true, bus = {}, timer = 0, nextT = 0, step = 0, mode = "off", prog = 0, started = false;
const SC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const CH = [[0, [0, 3, 7]], [8, [0, 4, 7]], [3, [0, 4, 7]], [10, [0, 4, 7]]];
const STEP = 0.25;
const hz = s => 220 * Math.pow(2, s / 12);

function applySession() {
  try {
    if (typeof document !== "undefined" && document.hidden) { if (navigator.audioSession) navigator.audioSession.type = "auto"; return; } if (navigator.audioSession) navigator.audioSession.type = (enabled && musicOn) ? "playback" : "ambient"; } catch (e) {}
}
function init() {
  if (AC) { if (AC.state !== "running" && AC.resume) AC.resume().catch(() => {}); return; }
  try {
    applySession();
    AC = new (window.AudioContext || window.webkitAudioContext)();
    AC.onstatechange = () => { if (AC.state === "running") nextT = AC.currentTime + 0.05; };
    if (AC.resume) AC.resume().catch(() => {});
    try { const sb = AC.createBufferSource(); sb.buffer = AC.createBuffer(1, 1, 22050); sb.connect(AC.destination); sb.start(0); } catch (e) {}
    master = AC.createGain(); master.gain.value = 0.65;
    const delay = AC.createDelay(); delay.delayTime.value = 0.375;
    const fb = AC.createGain(); fb.gain.value = 0.38; const wet = AC.createGain(); wet.gain.value = 0.45; fbG = fb; wetG = wet;
    master.connect(AC.destination); master.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(AC.destination);
    ["bass", "pad", "arp", "lead"].forEach(n => { const g = AC.createGain(); g.gain.value = 0; g.connect(master); bus[n] = g; });
    started = true; setMode(mode); if (!timer) timer = setInterval(sched, 40);
  } catch (e) { AC = null; }
}
function tone(dest, type, f, t, len, v, att) {
  if (!AC || AC.state !== "running" || hiddenMute) return;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.value = f; att = att || 0.01;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + 0.05);
}
function sched() {
  if (!AC || AC.state !== "running" || hiddenMute || !musicOn || !enabled || mode === "off") return;
  if (nextT < AC.currentTime - 0.5) nextT = AC.currentTime + 0.05;
  while (nextT < AC.currentTime + 0.2) { play(step, nextT); nextT += STEP; step++; }
}
function play(s, t) {
  const bar = Math.floor(s / 8) % 4, pos = s % 8, [root, iv] = CH[bar];
  if (pos === 0) {
    tone(bus.bass, "triangle", hz(root - 24), t, 1.9, 0.5, 0.02);
    iv.forEach(i => tone(bus.pad, "sine", hz(root + i), t, 2.2, 0.16, 0.5));
    tone(bus.pad, "sine", hz(root + iv[0] + 12), t, 2.2, 0.1, 0.5);
  }
  if (pos === 4) tone(bus.bass, "triangle", hz(root - 12), t, 0.5, 0.3, 0.01);
  const a = iv[(pos * 3 + bar) % 3] + 12 + (pos % 4 === 3 ? 12 : 0);
  tone(bus.arp, "triangle", hz(root + a), t, 0.5, 0.2, 0.005);
  if (pos % 2 === 1 && Math.sin(s * 12.9898) > 0.1) { const n = SC[(s * 7) % SC.length]; tone(bus.lead, "sine", hz(n + 12), t, 0.9, 0.2, 0.005); }
}
function setMode(m) {
  mode = m; if (!AC) return;
  const k = 1.2, tt = AC.currentTime;
  const t = m === "menu" ? { bass: 0, pad: 0.9, arp: 0.35, lead: 0 } : m === "play" ? { bass: 0.8, pad: 0, arp: 0, lead: 0 } : { bass: 0, pad: 0, arp: 0, lead: 0 };
  for (const n in bus) bus[n].gain.setTargetAtTime(enabled && musicOn ? t[n] : 0, tt, k);
  if (m !== "off" && !timer) timer = setInterval(sched, 40);
}
function setProgress(p) {
  prog = p; if (!AC || mode !== "play") return;
  const tt = AC.currentTime, on = enabled && musicOn;
  bus.pad.gain.setTargetAtTime(on && p >= 0.3 ? 0.9 : 0, tt, 0.6);
  bus.arp.gain.setTargetAtTime(on && p >= 0.6 ? 0.8 : 0, tt, 0.5);
  bus.lead.gain.setTargetAtTime(on && p >= 1 ? 0.9 : 0, tt, 0.3);
}
function note(i, len = 1.4, v = 0.22) {
  if (!AC || !enabled) return;
  const f = 261.63 * Math.pow(2, SC[((i % SC.length) + SC.length) % SC.length] / 12), t = AC.currentTime;
  [["sine", 1, 1], ["triangle", 2, 0.4], ["sine", 3, 0.15]].forEach(([ty, m, a]) => tone(master, ty, f * m, t, len, v * a, 0.012));
}
function blip(f0, f1, dur, v, type) {
  if (!AC || !enabled || AC.state !== "running" || hiddenMute) return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type || "square"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.02);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function chord(base) { [0, 2, 4, 6, 9].forEach((n, i) => setTimeout(() => note(base + n, 2.6, 0.18), i * 110)); }
root.LGAudio = {
  init, note, chord, setMode, setProgress,
  click: () => blip(900, 300, 0.06, 0.05), tick: () => blip(500, 700, 0.05, 0.04, "sine"),
  hint: () => { note(7, 0.8, 0.12); setTimeout(() => note(9, 0.8, 0.12), 120); },
  undo: () => blip(400, 200, 0.08, 0.05, "triangle"),
  portal: () => blip(300, 1200, 0.18, 0.05, "sine"),
  fail: () => { blip(300, 80, 0.5, 0.08, "sawtooth"); },
  achieve: () => [0, 4, 7, 12].forEach((n, i) => setTimeout(() => note(n, 1, 0.14), i * 80)),
  set enabled(v) { enabled = v; applySession(); if (AC) setMode(mode); }, get enabled() { return enabled; },
  set music(v) { musicOn = v; applySession(); if (AC) { setMode(mode); setProgress(prog); } }, get music() { return musicOn; },
  get state() { return AC ? AC.state : "none"; }
};
if (typeof document !== "undefined" && document.addEventListener) {
  ["pointerdown", "pointerup", "touchend", "click", "keydown"].forEach(ev => document.addEventListener(ev, () => { if (!document.hidden) init(); }, { capture: true, passive: true }));
  // Свернули приложение: глушим контекст и снимаем режим playback, иначе iOS продолжит играть в фоне
  const level = (g, v, tc) => { try { g.gain.cancelScheduledValues(AC.currentTime); if (tc) g.gain.setTargetAtTime(v, AC.currentTime, tc); else g.gain.setValueAtTime(v, AC.currentTime); } catch (e) {} };
  const hide = () => {
    hiddenMute = true;
    if (AC) { level(master, 0); level(wetG, 0); level(fbG, 0); }
    try { if (AC && AC.state === "running" && AC.suspend) { const p = AC.suspend(); if (p && p.catch) p.catch(() => {}); } } catch (e) {}
    try { if (navigator.audioSession) navigator.audioSession.type = "auto"; } catch (e) {}
  };
  const show = () => {
    hiddenMute = false; applySession(); if (!AC) return;
    const t0 = AC.currentTime;
    try { const p = AC.resume && AC.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    level(master, 0.65, 0.05); level(wetG, 0.45, 0.05); level(fbG, 0.38, 0.05); nextT = AC.currentTime + 0.1;
    setTimeout(() => { try { if (AC && !document.hidden && AC.state === "running" && AC.currentTime === t0) AC.suspend().then(() => AC.resume()).catch(() => {}); } catch (e) {} }, 400);
  };
  document.addEventListener("visibilitychange", () => (document.hidden ? hide() : show()));
  document.addEventListener("freeze", hide); document.addEventListener("resume", () => { if (!document.hidden) show(); });
  window.addEventListener("pagehide", hide);
  window.addEventListener("pageshow", () => { if (!document.hidden) show(); });
  window.addEventListener("focus", () => { if (!document.hidden && AC && AC.state !== "running") show(); });
}
})(window);
