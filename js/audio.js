(function (root) {
"use strict";
let fbG, wetG, delayN, lp, hiddenMute = false, AC, master, enabled = true, musicOn = true, bus = {}, timer = 0, nextT = 0, step = 0, mode = "off", prog = 0, boost = 1, themeId = "neon";

// Музыкальные темы. Шкала scale задана в полутонах от до первой октавы (261.63 Гц), аккорды в полутонах от ля (220 Гц).
const THEMES = {
  neon: { bpm: 100, swing: 0, lp: 2400, fb: 0.34, wet: 0.4,
    chords: [[0, [0, 3, 7, 10]], [8, [0, 4, 7, 11]], [3, [0, 4, 7, 11]], [10, [0, 4, 7, 9]]],
    scale: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21],
    pad: { type: "sine", att: 0.7, vol: 0.16 }, bass: { type: "sine", vol: 0.38 }, arp: { pos: [0, 2, 4, 6], type: "triangle", oct: 12, len: 2.2, att: 0.012, vol: 0.12 }, lead: { th: 0.35, type: "sine", vol: 0.12 } },
  ocean: { bpm: 84, swing: 0, lp: 1800, fb: 0.45, wet: 0.55,
    chords: [[5, [0, 4, 7, 11]], [7, [0, 4, 7]], [2, [0, 3, 7, 10]], [10, [0, 4, 7, 11]]],
    scale: [2, 4, 6, 9, 11, 14, 16, 18, 21, 23],
    pad: { type: "sine", att: 1.2, vol: 0.2 }, bass: { type: "sine", vol: 0.34 }, arp: { pos: [1, 3, 6], type: "sine", oct: 24, len: 1.3, att: 0.004, vol: 0.11 }, lead: { th: 0.55, type: "sine", vol: 0.1 } },
  sunset: { bpm: 96, swing: 0.28, lp: 2200, fb: 0.36, wet: 0.42,
    chords: [[8, [0, 4, 7, 11]], [5, [0, 3, 7, 10]], [1, [0, 4, 7, 11]], [3, [0, 4, 7, 10]]],
    scale: [5, 7, 9, 12, 14, 17, 19, 21, 24, 26],
    pad: { type: "triangle", att: 0.5, vol: 0.13 }, bass: { type: "sine", vol: 0.38 }, arp: { pos: [0, 2, 3, 5, 6], type: "triangle", oct: 12, len: 1.6, att: 0.012, vol: 0.12 }, lead: { th: 0.4, type: "sine", vol: 0.11 } },
  space: { bpm: 66, swing: 0, lp: 1500, fb: 0.5, wet: 0.6,
    chords: [[7, [0, 7, 10, 14]], [8, [0, 7, 11]], [3, [0, 7, 10]], [5, [0, 7, 14]]],
    scale: [4, 7, 9, 11, 14, 16, 19, 21, 23, 26],
    pad: { type: "sine", att: 1.8, vol: 0.22 }, bass: { type: "sine", vol: 0.3 }, arp: { pos: [0, 5], type: "sine", oct: 24, len: 3.5, att: 0.01, vol: 0.1 }, lead: { th: 0.75, type: "sine", vol: 0.1 } },
  forest: { bpm: 76, swing: 0.1, lp: 2000, fb: 0.42, wet: 0.5,
    chords: [[2, [0, 4, 7, 11]], [9, [0, 3, 7, 10]], [5, [0, 4, 7, 11]], [7, [0, 4, 7, 9]]],
    scale: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21],
    pad: { type: "sine", att: 1.0, vol: 0.18 }, bass: { type: "sine", vol: 0.34 }, arp: { pos: [0, 3, 5, 7], type: "triangle", oct: 12, len: 1.8, att: 0.01, vol: 0.11 }, lead: { th: 0.5, type: "sine", vol: 0.1 } },
  sakura: { bpm: 70, swing: 0, lp: 3000, fb: 0.48, wet: 0.55,
    chords: [[0, [0, 3, 7, 10]], [8, [0, 4, 7, 11]], [5, [0, 3, 7]], [3, [0, 4, 7, 11]]],
    scale: [0, 2, 3, 7, 8, 12, 14, 15, 19, 20],
    pad: { type: "sine", att: 1.4, vol: 0.16 }, bass: { type: "sine", vol: 0.28 }, arp: { pos: [1, 4, 6], type: "sine", oct: 24, len: 2.2, att: 0.005, vol: 0.12 }, lead: { th: 0.6, type: "sine", vol: 0.11 } },
  volcano: { bpm: 90, swing: 0.2, lp: 1900, fb: 0.3, wet: 0.35,
    chords: [[3, [0, 3, 7, 10]], [0, [0, 3, 7, 10]], [10, [0, 4, 7, 11]], [8, [0, 4, 7]]],
    scale: [0, 3, 5, 7, 10, 12, 15, 17, 19, 22],
    pad: { type: "triangle", att: 0.6, vol: 0.14 }, bass: { type: "sine", vol: 0.42 }, arp: { pos: [0, 2, 3, 5, 7], type: "triangle", oct: 12, len: 1.3, att: 0.01, vol: 0.12 }, lead: { th: 0.35, type: "sine", vol: 0.11 } },
  winter: { bpm: 72, swing: 0, lp: 3200, fb: 0.5, wet: 0.55,
    chords: [[3, [0, 4, 7, 11]], [0, [0, 3, 7, 10]], [8, [0, 4, 7, 11]], [10, [0, 5, 7, 10]]],
    scale: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21],
    pad: { type: "sine", att: 1.5, vol: 0.17 }, bass: { type: "sine", vol: 0.28 }, arp: { pos: [0, 3, 5], type: "sine", oct: 24, len: 2.6, att: 0.004, vol: 0.12 }, lead: { th: 0.5, type: "sine", vol: 0.11 } },
  spring: { bpm: 108, swing: 0.12, lp: 2800, fb: 0.32, wet: 0.38,
    chords: [[10, [0, 4, 7, 11]], [7, [0, 3, 7, 10]], [3, [0, 4, 7, 11]], [5, [0, 4, 7]]],
    scale: [7, 9, 11, 14, 16, 19, 21, 23, 26, 28],
    pad: { type: "triangle", att: 0.5, vol: 0.12 }, bass: { type: "sine", vol: 0.36 }, arp: { pos: [0, 2, 3, 4, 6], type: "triangle", oct: 12, len: 1.4, att: 0.01, vol: 0.12 }, lead: { th: 0.35, type: "sine", vol: 0.11 } },
  summer: { bpm: 112, swing: 0.2, lp: 2600, fb: 0.3, wet: 0.36,
    chords: [[0, [0, 4, 7, 11]], [5, [0, 4, 7, 9]], [9, [0, 3, 7, 10]], [7, [0, 4, 7]]],
    scale: [9, 11, 13, 16, 18, 21, 23, 25, 28, 30],
    pad: { type: "triangle", att: 0.4, vol: 0.12 }, bass: { type: "sine", vol: 0.4 }, arp: { pos: [0, 2, 3, 5, 6, 7], type: "triangle", oct: 12, len: 1.2, att: 0.008, vol: 0.12 }, lead: { th: 0.3, type: "sine", vol: 0.11 } },
  autumn: { bpm: 78, swing: 0.15, lp: 2000, fb: 0.4, wet: 0.45,
    chords: [[5, [0, 3, 7, 10]], [1, [0, 4, 7, 11]], [10, [0, 3, 7, 10]], [0, [0, 4, 7, 10]]],
    scale: [2, 5, 7, 9, 12, 14, 17, 19, 21, 24],
    pad: { type: "sine", att: 0.9, vol: 0.18 }, bass: { type: "sine", vol: 0.36 }, arp: { pos: [0, 2, 4, 6], type: "triangle", oct: 12, len: 2.0, att: 0.014, vol: 0.12 }, lead: { th: 0.45, type: "sine", vol: 0.11 } }
};
const cfg = () => THEMES[themeId] || THEMES.neon;
const TIER_SHIFT = [0, 2, 5, -2, 3, -4];
let tier = 0, shift = 0, moodLp = 1, moodFb = 0;
const hz = s => 220 * Math.pow(2, (s + shift) / 12);
const stepLen = () => 60 / (cfg().bpm * boost) / 2;

function applySession() {
  try {
    if (typeof document !== "undefined" && document.hidden) { if (navigator.audioSession) navigator.audioSession.type = "auto"; return; }
    if (navigator.audioSession) navigator.audioSession.type = (enabled && musicOn) ? "playback" : "ambient";
  } catch (e) {}
}
function applyFx(fast) {
  if (!AC) return; const c = cfg(), t = AC.currentTime, k = fast ? 0.02 : 0.4;
  try {
    delayN.delayTime.setTargetAtTime(0.75 * 60 / (c.bpm * boost), t, k);
    fbG.gain.setTargetAtTime(c.fb + moodFb, t, k); wetG.gain.setTargetAtTime(c.wet, t, k); lp.frequency.setTargetAtTime(c.lp * moodLp, t, k);
  } catch (e) {}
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
    delayN = AC.createDelay(); delayN.delayTime.value = 0.45;
    fbG = AC.createGain(); wetG = AC.createGain();
    master.connect(AC.destination); master.connect(delayN); delayN.connect(fbG); fbG.connect(delayN); delayN.connect(wetG); wetG.connect(AC.destination);
    lp = AC.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.5; lp.frequency.value = 2400; lp.connect(master);
    ["bass", "pad", "arp", "lead"].forEach(n => { const g = AC.createGain(); g.gain.value = 0; g.connect(lp); bus[n] = g; });
    applyFx(true); setMode(mode); if (!timer) timer = setInterval(sched, 40);
  } catch (e) { AC = null; }
}
function tone(dest, type, f, t, len, v, att) {
  if (!AC || AC.state !== "running" || hiddenMute) return;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.value = f; att = att || 0.01;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(len, att + 0.05));
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + Math.max(len, att + 0.05) + 0.05);
}
function sched() {
  if (!AC || AC.state !== "running" || hiddenMute || !musicOn || !enabled || mode === "off") return;
  if (nextT < AC.currentTime - 0.5) nextT = AC.currentTime + 0.05;
  while (nextT < AC.currentTime + 0.2) { play(step, nextT); nextT += stepLen(); step++; }
}
function play(s, t) {
  const c = cfg(), L = stepLen(), bar = Math.floor(s / 8) % c.chords.length, pos = s % 8, [root, iv] = c.chords[bar];
  if (c.swing && pos % 2 === 1) t += L * c.swing;
  if (pos === 0) {
    tone(bus.bass, c.bass.type, hz(root - 24), t, L * 7.5, c.bass.vol, 0.04);
    iv.forEach(i => tone(bus.pad, c.pad.type, hz(root + i), t, L * 8.5, c.pad.vol, c.pad.att));
    tone(bus.pad, c.pad.type, hz(root + iv[0] + 12), t, L * 8.5, c.pad.vol * 0.6, c.pad.att);
  }
  if (pos === 4) tone(bus.bass, c.bass.type, hz(root - 12), t, L * 2, c.bass.vol * 0.55, 0.02);
  if (c.arp.pos.indexOf(pos) >= 0) {
    const idx = (pos * 3 + bar + Math.floor(s / 32)) % iv.length;
    tone(bus.arp, c.arp.type, hz(root + iv[idx] + c.arp.oct + (pos % 4 === 3 ? 12 : 0)), t, L * c.arp.len, c.arp.vol, c.arp.att);
  }
  if (pos % 2 === 1 && Math.sin(s * 12.9898 + themeId.length * 3.1) > c.lead.th) {
    const n = c.scale[(s * 7) % c.scale.length];
    tone(bus.lead, c.lead.type, hz(n + 3 + 12), t, L * 3, c.lead.vol, 0.006);
  }
}
function setMode(m) {
  mode = m; if (!AC) return;
  const tt = AC.currentTime;
  const t = m === "menu" ? { bass: 0, pad: 0.9, arp: 0.35, lead: 0 } : m === "play" ? { bass: 0.8, pad: 0, arp: 0, lead: 0 } : { bass: 0, pad: 0, arp: 0, lead: 0 };
  for (const n in bus) bus[n].gain.setTargetAtTime(enabled && musicOn ? t[n] : 0, tt, 1.2);
  if (m !== "off" && !timer) timer = setInterval(sched, 40);
}
function setProgress(p) {
  prog = p; if (!AC || mode !== "play") return;
  const tt = AC.currentTime, on = enabled && musicOn;
  bus.pad.gain.setTargetAtTime(on && p >= 0.3 ? 0.9 : 0, tt, 0.6);
  bus.arp.gain.setTargetAtTime(on && p >= 0.6 ? 0.8 : 0, tt, 0.5);
  bus.lead.gain.setTargetAtTime(on && p >= 1 ? 0.9 : 0, tt, 0.3);
}
function setTheme(id) {
  if (!THEMES[id] || id === themeId) return; themeId = id;
  step = Math.ceil(step / 8) * 8; if (AC) { nextT = AC.currentTime + 0.05; applyFx(false); }
}
function setTier(n) {
  n = Math.max(0, n | 0); if (n === tier) return; tier = n; shift = TIER_SHIFT[n % TIER_SHIFT.length];
  step = Math.ceil(step / 8) * 8; if (AC) nextT = AC.currentTime + 0.05;
}
function setMood(tense) { const l = tense ? 0.72 : 1, f = tense ? 0.12 : 0; if (l === moodLp && f === moodFb) return; moodLp = l; moodFb = f; applyFx(false); }
function setBoost(x) { if (x === boost) return; boost = x; applyFx(false); }
function note(i, len = 1.4, v = 0.22) {
  if (!AC || !enabled) return;
  const sc = cfg().scale, f = 261.63 * Math.pow(2, (sc[((i % sc.length) + sc.length) % sc.length] + shift) / 12), t = AC.currentTime;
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
  init, note, chord, setMode, setProgress, setTheme, setBoost, setTier, setMood, tierShift: () => shift,
  click: () => blip(900, 300, 0.06, 0.05), tick: () => blip(500, 700, 0.05, 0.04, "sine"),
  hint: () => { note(7, 0.8, 0.12); setTimeout(() => note(9, 0.8, 0.12), 120); },
  undo: () => blip(400, 200, 0.08, 0.05, "triangle"),
  portal: () => blip(300, 1200, 0.18, 0.05, "sine"),
  fail: () => { blip(300, 80, 0.5, 0.08, "sawtooth"); },
  achieve: () => [0, 4, 7, 12].forEach((n, i) => setTimeout(() => note(n, 1, 0.14), i * 80)),
  set enabled(v) { enabled = v; applySession(); if (AC) setMode(mode); }, get enabled() { return enabled; },
  set music(v) { musicOn = v; applySession(); if (AC) { setMode(mode); setProgress(prog); } }, get music() { return musicOn; },
  get state() { return AC ? AC.state : "none"; }, get theme() { return themeId; }
};
if (typeof document !== "undefined" && document.addEventListener) {
  ["pointerdown", "pointerup", "touchend", "click", "keydown"].forEach(ev => document.addEventListener(ev, () => { if (!document.hidden) init(); }, { capture: true, passive: true }));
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
    level(master, 0.65, 0.05); level(wetG, cfg().wet, 0.05); level(fbG, cfg().fb, 0.05); nextT = AC.currentTime + 0.1;
    setTimeout(() => { try { if (AC && !document.hidden && AC.state === "running" && AC.currentTime === t0) AC.suspend().then(() => AC.resume()).catch(() => {}); } catch (e) {} }, 400);
  };
  document.addEventListener("visibilitychange", () => (document.hidden ? hide() : show()));
  document.addEventListener("freeze", hide); document.addEventListener("resume", () => { if (!document.hidden) show(); });
  window.addEventListener("pagehide", hide);
  window.addEventListener("pageshow", () => { if (!document.hidden) show(); });
  window.addEventListener("focus", () => { if (!document.hidden && AC && AC.state !== "running") show(); });
}
})(window);
