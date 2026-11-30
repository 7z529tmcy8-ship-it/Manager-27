// Spielstand in localStorage: Münzen, Bestwert, Rekorde, Boote, Karte, Optionen, Spielername.
const KEY = 'wj-save-v1';
const DEF = {
  coins: 0, best: 0, records: { level: 0, destroyed: 0, time: 0 }, owned: ['nachtwal'], boat: 'nachtwal',
  map: 'gemischt', seed: 7, name: '',
  opts: { sound: true, vibe: true, shadows: true, cam: 'mittel', randomWorld: true, hint: true },
};
export function loadSave() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw) return { ...DEF, ...raw, records: { ...DEF.records, ...raw.records }, opts: { ...DEF.opts, ...raw.opts }, owned: raw.owned?.length ? raw.owned : DEF.owned };
  } catch { /* kaputt oder gesperrt */ }
  return structuredClone(DEF);
}
export function storeSave(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ohne Speicher */ } }
export function resetSave() { try { localStorage.removeItem(KEY); } catch { /* egal */ } return structuredClone(DEF); }

/** Ergebnis einer Runde eintragen. Gibt zurück, ob ein neuer Bestwert erreicht wurde. */
export function applyRun(s, r) {
  const score = Math.round(r.score);
  const newBest = score > s.best;
  s.best = Math.max(s.best, score);
  // Münzen der Runde + Bonus aus den Punkten (1 Münze je 100 Punkte)
  r.earned = r.coins + Math.floor(score / 100);
  s.coins += r.earned;
  s.records.level = Math.max(s.records.level, r.maxLevel);
  s.records.destroyed = Math.max(s.records.destroyed, r.destroyed);
  s.records.time = Math.max(s.records.time, Math.round(r.t));
  storeSave(s);
  return newBest;
}
