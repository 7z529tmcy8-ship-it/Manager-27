// Töne ohne Dateien (WebAudio): Motor-Brummen je Tempo, Sirene wenn Verfolger nah, Münze, Aufprall, Turbo.
let ctx = null, engine = null, siren = null, on = true;

function audio() {
  if (!on) return null;
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
export function setSound(v) { on = v; if (!v) stopLoops(); }
export function unlock() { audio(); }

function tone(freq, dur, type = 'square', gain = 0.08, slide = 0) {
  const c = audio(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.25, freq = 800) {
  const c = audio(); if (!c) return;
  const len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination); src.start();
}

export const sfx = {
  coin: () => { tone(988, 0.08, 'square', 0.06); setTimeout(() => tone(1318, 0.12, 'square', 0.06), 60); },
  crash: (p = 1) => { noise(0.35 + p * 0.3, 0.2 + p * 0.3, 500 + p * 600); tone(90, 0.3, 'sawtooth', 0.08 * p, -40); },
  hit: (p = 1) => noise(0.2 + p * 0.2, 0.12 + p * 0.2, 1200),
  wreck: () => { noise(0.9, 0.45, 400); tone(160, 0.7, 'sawtooth', 0.1, -120); },
  turbo: () => tone(300, 0.5, 'sawtooth', 0.07, 600),
  repair: () => { tone(523, 0.1, 'triangle', 0.08); setTimeout(() => tone(784, 0.18, 'triangle', 0.08), 90); },
  level: () => { tone(660, 0.12, 'square', 0.06); setTimeout(() => tone(880, 0.16, 'square', 0.06), 120); },
  tap: () => tone(700, 0.05, 'triangle', 0.05),
  shot: () => { noise(0.07, 0.22, 2600); tone(180, 0.05, 'square', 0.04, -80); },
  over: () => { tone(440, 0.25, 'triangle', 0.08, -200); setTimeout(() => tone(260, 0.5, 'triangle', 0.08, -120), 220); },
};

/** Motor und Sirene je Bild nachführen: speed 0..1, sirenNear 0..1 */
export function loops(speed, sirenNear, t) {
  const c = audio(); if (!c) return;
  if (!engine) {
    const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0;
    o.connect(f); o2.connect(f); f.connect(g).connect(c.destination); o.start(); o2.start();
    engine = { o, o2, g };
  }
  engine.o.frequency.setTargetAtTime(48 + speed * 70, c.currentTime, 0.1);
  engine.o2.frequency.setTargetAtTime(24 + speed * 35, c.currentTime, 0.1);
  engine.g.gain.setTargetAtTime(0.025 + speed * 0.03, c.currentTime, 0.2);
  if (!siren) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; g.gain.value = 0; o.connect(g).connect(c.destination); o.start();
    siren = { o, g };
  }
  siren.o.frequency.setTargetAtTime(Math.floor(t * 1.6) % 2 ? 960 : 720, c.currentTime, 0.02);
  siren.g.gain.setTargetAtTime(sirenNear * 0.035, c.currentTime, 0.2);
}
export function stopLoops() {
  if (engine) engine.g.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
  if (siren) siren.g.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
}

// ---------- Kisten-Töne ----------
function sweep(f0, f1, dur, gain = 0.2) {
  const c = audio(); if (!c) return;
  const len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
  src.buffer = buf; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.value = gain; src.connect(f).connect(g).connect(c.destination); src.start();
}
export const crateSfx = {
  whoosh: () => sweep(400, 2400, 0.45, 0.35),
  thump: () => { noise(0.25, 0.35, 220); tone(70, 0.25, 'sine', 0.2, -30); },
  crack: (n) => { noise(0.12, 0.3, 1800 + n * 700); tone(300 + n * 160, 0.08, 'square', 0.05); },
  boom: () => { noise(0.8, 0.5, 900); tone(110, 0.6, 'sawtooth', 0.12, -80); },
  fanfare: (level) => {
    const notes = [523, 659, 784, 1047, 1319, 1568].slice(0, 3 + level);
    notes.forEach((f, i) => setTimeout(() => { tone(f, 0.22 + (i === notes.length - 1 ? 0.5 : 0), 'square', 0.06); tone(f / 2, 0.22, 'triangle', 0.05); }, i * 110));
  },
  tick: () => tone(1500 + Math.random() * 300, 0.04, 'square', 0.035),
  stamp: () => { noise(0.15, 0.4, 600); tone(160, 0.12, 'square', 0.08, -60); },
};
