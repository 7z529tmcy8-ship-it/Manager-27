// Kleine, selbst erzeugte Töne (WebAudio) – kein Download, abschaltbar im Menü.
let ctx = null, on = true;
export const setSound = (v) => { on = v; };
export const soundOn = () => on;
/** gemeinsamer AudioContext (für die Konzertmusik) */
export const audioCtx = () => ac();
function ac() {
  if (!on) return null;
  try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { return null; }
  return ctx;
}
addEventListener('pointerdown', () => { if (on && ctx?.state === 'suspended') ctx.resume(); }, { passive: true });
function tone(freq, dur, type = 'sine', vol = 0.08, when = 0, slide = 0) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
/** Ernte: Welle aus weichen, steigenden Pops, dann ein Akkord */
export function harvestSound(vol = 1) {
  for (let k = 0; k < 9; k++) tone(420 + k * 46, 0.09, 'triangle', 0.045 * vol, k * 0.2, 1.6);
  [660, 830, 990].forEach((f, k) => tone(f, 0.5, 'sine', 0.05 * vol, 1.9 + k * 0.06));
}
/** Blüte kommt im Trockenhaus an */
export function tickSound(vol = 1) { tone(1250 + Math.random() * 300, 0.05, 'sine', 0.025 * vol); }
/** Verkauf: Münzklingeln */
export function coinSound(vol = 1) { [1320, 1760, 2093].forEach((f, k) => tone(f, 0.22, 'triangle', 0.04 * vol, k * 0.07)); }
/** Ausbau fertig */
export function buildSound() { tone(220, 0.18, 'square', 0.03, 0, 1.5); [523, 659, 784, 1046].forEach((f, k) => tone(f, 0.3, 'triangle', 0.05, 0.12 + k * 0.08)); }
/** Tiefes Grollen (Vulkan): gefiltertes Rauschen, langsam an- und abschwellend */
export function rumbleSound(dur = 2.5, vol = 0.12) {
  const c = ac(); if (!c) return;
  const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  let last = 0; for (let i = 0; i < n; i++) { last = last * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = last * 6; }
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
  src.buffer = buf; f.type = 'lowpass'; f.frequency.value = 110;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
/** Explosion (Vulkan): kurzer tiefer Schlag mit Nachhall */
export function boomSound(vol = 0.2) {
  const c = ac(); if (!c) return;
  const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(28, t + 0.9);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.3);
  rumbleSound(1.6, vol * 0.6);
}
