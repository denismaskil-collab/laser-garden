(function (root) {
"use strict";
let AC, master, enabled = true;
const SC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
function init() {
  if (AC) { if (AC.state === "suspended") AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = 0.65;
    const delay = AC.createDelay(); delay.delayTime.value = 0.33;
    const fb = AC.createGain(); fb.gain.value = 0.4;
    const wet = AC.createGain(); wet.gain.value = 0.5;
    master.connect(AC.destination); master.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(AC.destination);
    [55, 82.4, 110.2].forEach((f, i) => {
      const o = AC.createOscillator(), g = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain();
      o.type = "sine"; o.frequency.value = f; g.gain.value = 0.03;
      l.frequency.value = 0.07 + i * 0.04; lg.gain.value = 0.02; l.connect(lg); lg.connect(g.gain);
      o.connect(g); g.connect(master); o.start(); l.start();
    });
  } catch (e) { AC = null; }
}
function note(i, len = 1.4, v = 0.22) {
  if (!AC || !enabled) return;
  const f = 261.63 * Math.pow(2, SC[((i % SC.length) + SC.length) % SC.length] / 12), t = AC.currentTime;
  [["sine", 1, 1], ["triangle", 2, 0.4], ["sine", 3, 0.15]].forEach(([ty, m, a]) => {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = ty; o.frequency.value = f * m;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.1);
  });
}
function blip(f0, f1, dur, v, type) {
  if (!AC || !enabled) return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type || "square"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.02);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function chord(base) { [0, 2, 4, 6, 9].forEach((n, i) => setTimeout(() => note(base + n, 2.6, 0.18), i * 110)); }
root.LGAudio = {
  init, note, chord,
  click: () => blip(900, 300, 0.06, 0.05),
  tick: () => blip(500, 700, 0.05, 0.04, "sine"),
  hint: () => { note(7, 0.8, 0.12); setTimeout(() => note(9, 0.8, 0.12), 120); },
  undo: () => blip(400, 200, 0.08, 0.05, "triangle"),
  set enabled(v) { enabled = v; }, get enabled() { return enabled; }
};
})(window);
