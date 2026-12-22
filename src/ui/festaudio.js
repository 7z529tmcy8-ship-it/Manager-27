// Welt 12 „Festival Empire“: Konzertmusik und Publikum, komplett selbst erzeugt (WebAudio, lizenzfrei).
// Ein kleiner Sequenzer spielt je Musikrichtung ein eigenes Muster (Kick, Snare/Clap, Hi-Hat, Bass, Akkorde).
// Lautstärke = Einstellung × Nähe der Kamera × Phase (Soundcheck beim Einlass, voll live, lauter im Finale).
import { audioCtx, soundOn } from './sound.js';

const STYLE = {
  ug:      { bpm: 150, kick: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], hat: 'trap', bass: 'sub', chord: 'bell', root: [0, 0, 3, -2] },
  plugg:   { bpm: 150, kick: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], hat: 'trap', bass: 'sub', chord: 'bell', root: [0, 3, 5, 3] },
  rap:     { bpm: 140, kick: [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], hat: 'trap', bass: 'sub', chord: 'pad', root: [0, -4, -2, -5] },
  techno:  { bpm: 132, kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: 'off', bass: 'roll', chord: 'stab', root: [0, 0, 0, -2] },
  house:   { bpm: 124, kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: 'off', bass: 'off', chord: 'piano', root: [0, 5, 3, -2] },
  electro: { bpm: 128, kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: 'eighth', bass: 'saw', chord: 'stab', root: [0, 3, 5, 3] },
  pop:     { bpm: 116, kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: 'eighth', bass: 'pluck', chord: 'pad', root: [0, 7, 9, 5] },
  rnb:     { bpm: 94, kick: [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: 'swing', bass: 'sub', chord: 'pad', root: [0, -3, 5, -2] },
  rock:    { bpm: 150, kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: 'eighth', bass: 'pluck', chord: 'power', root: [0, 5, 7, 5] },
};
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

export function createFestAudio() {
  let c = null, out = null, noise = null, nextT = 0, step = 0, bar = 0, style = STYLE.ug, target = 0, cur = 0, crowdG = null, crowdSrc = null;
  const vol = () => { try { return Math.max(0, Math.min(1, +(localStorage.getItem('rif.festVol') ?? 70) / 100)); } catch { return 0.7; } };
  function init() {
    if (c) return true; c = audioCtx(); if (!c) return false;
    out = c.createGain(); out.gain.value = 0; const comp = c.createDynamicsCompressor(); out.connect(comp).connect(c.destination);
    const len = c.sampleRate; noise = c.createBuffer(1, len, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // Publikum: gefiltertes Rauschen in Schleife (Gemurmel), wird im Finale lauter (Jubel)
    crowdSrc = c.createBufferSource(); crowdSrc.buffer = noise; crowdSrc.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6;
    crowdG = c.createGain(); crowdG.gain.value = 0; crowdSrc.connect(bp).connect(crowdG).connect(out); crowdSrc.start();
    return true;
  }
  const env = (g, t, a, v, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dec); };
  function kick(t) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); env(g, t, 0.004, 0.9, 0.32); o.connect(g).connect(out); o.start(t); o.stop(t + 0.35); }
  function nz(t, f, type, v, dec) { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; fl.type = type; fl.frequency.value = f; env(g, t, 0.002, v, dec); s.connect(fl).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dec + 0.02); }
  function note(t, f, type, v, dec, cutoff = 0) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; env(g, t, 0.01, v, dec); if (cutoff) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff; o.connect(lp).connect(g).connect(out); } else o.connect(g).connect(out); o.start(t); o.stop(t + dec + 0.05); }
  function play(t, i) {
    const S = style, r = 45 + S.root[bar % 4], sp = 60 / S.bpm / 4;
    if (S.kick[i]) kick(t);
    if (S.snare[i]) { nz(t, 1800, 'bandpass', 0.45, 0.18); if (S.hat === 'off' || S.chord === 'piano') nz(t + 0.01, 1200, 'bandpass', 0.25, 0.12); }
    const hat = S.hat === 'trap' ? (i % 2 === 0 || (i > 11 && bar % 2)) : S.hat === 'off' ? i % 4 === 2 : S.hat === 'swing' ? i % 4 === 0 || i % 4 === 3 : i % 2 === 0;
    if (hat) nz(t, 8000, 'highpass', S.hat === 'off' ? 0.16 : 0.09, 0.05);
    if (S.bass === 'sub' && (i === 0 || i === 10)) note(t, midi(r - 12), 'sine', 0.55, sp * 7);
    if (S.bass === 'roll' && i % 4 !== 0) note(t, midi(r - 12), 'sawtooth', 0.22, sp * 0.9, 380);
    if (S.bass === 'off' && i % 4 === 2) note(t, midi(r - 12), 'square', 0.22, sp * 1.6, 500);
    if (S.bass === 'saw' && i % 2 === 0) note(t, midi(r - 12 + (i % 8 === 6 ? 12 : 0)), 'sawtooth', 0.2, sp * 1.5, 900);
    if (S.bass === 'pluck' && i % 4 === 0) note(t, midi(r - 12), 'triangle', 0.4, sp * 3);
    const ch = [r + 12, r + 15 + (S.chord === 'power' ? 4 : 0), r + 19];
    if (S.chord === 'pad' && i === 0) for (const n of ch) note(t, midi(n), 'triangle', 0.07, sp * 15);
    if (S.chord === 'stab' && (i === 3 || i === 11)) for (const n of ch) note(t, midi(n), 'sawtooth', 0.06, sp * 1.2, 2200);
    if (S.chord === 'piano' && (i === 2 || i === 6 || i === 10 || i === 14)) for (const n of ch) note(t, midi(n), 'square', 0.035, sp * 1.4, 1800);
    if (S.chord === 'bell' && (i === 0 || i === 3 || i === 6 || i === 8 || i === 12)) note(t, midi(ch[(i + bar) % 3] + 12), 'sine', 0.12, sp * 2.5);
    if (S.chord === 'power' && i % 4 === 0) for (const n of [r, r + 7, r + 12]) note(t, midi(n), 'sawtooth', 0.06, sp * 3.6, 1500);
  }
  return {
    /** jedes Bild: phase = 'einlass'|'live'|'finale'|… , near = 0…1 (Nähe der Kamera), genre */
    update(phase, near, genre) {
      const want = phase === 'live' ? 1 : phase === 'finale' ? 1.15 : phase === 'einlass' ? 0.25 : phase === 'abbau' ? 0.15 : 0;
      target = soundOn() ? want * near * vol() * 0.5 : 0;
      if (!target && !c) return;
      if (!init()) return;
      cur += (target - cur) * 0.06; out.gain.setTargetAtTime(cur, c.currentTime, 0.1);
      crowdG.gain.setTargetAtTime((phase === 'finale' ? 0.5 : phase === 'live' ? 0.16 : phase === 'einlass' || phase === 'abbau' ? 0.22 : 0) * Math.min(1, near * 1.5), c.currentTime, 0.3);
      style = STYLE[genre] ?? STYLE.ug;
      if (cur < 0.002 || (phase !== 'live' && phase !== 'finale' && phase !== 'einlass')) { nextT = c.currentTime + 0.05; return; }
      const sp = 60 / style.bpm / 4;
      if (nextT < c.currentTime) nextT = c.currentTime + 0.05;
      while (nextT < c.currentTime + 0.15) { if (phase !== 'einlass' || step % 4 === 0) play(nextT, step); step = (step + 1) % 16; if (step === 0) bar++; nextT += sp; }
    },
    /** kurzer Jubel (Finale, Feuerwerk) */
    cheer(near = 1) { if (!soundOn() || !init()) return; const t = c.currentTime; for (let k = 0; k < 3; k++) nz(t + k * 0.12, 1100 + k * 300, 'bandpass', 0.35 * near * vol(), 1.4); },
    boom(near = 1) { if (!soundOn() || !init()) return; const t = c.currentTime; nz(t, 300, 'lowpass', 0.6 * near * vol(), 0.9); },
    get bpm() { return style.bpm; },
  };
}
