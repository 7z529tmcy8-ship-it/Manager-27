// Welt 12 Porto Vesta: Monte Vesta als seltenes Naturereignis (reine Logik, kein Three.js).
// Ablauf in Spieltagen: ruhig (60–120 Tage) → A Unruhe (3 Tage) → B Ausbruch (1 Tag) → C Auswirkungen (4 Tage)
// → D Erholung (5 Tage) → wieder ruhig. Der Ausbruch zerstört keinen Besitz: nur der Hafen läuft zeitweise eingeschränkt.

export const VESTA_PHASES = [
  { id: 'A', days: 3, name: 'Unruhe' },
  { id: 'B', days: 2, name: 'Ausbruch' },
  { id: 'C', days: 4, name: 'Auswirkungen' },
  { id: 'D', days: 5, name: 'Erholung' },
];
export const VESTA_CALM = [60, 120];
const LEAD = VESTA_PHASES[0].days, SPAN = VESTA_PHASES.reduce((a, p) => a + p.days, 0);
const r01 = (n, k = 0) => { const v = Math.sin((n + 1) * 91.73 + k * 17.31) * 43758.5453; return v - Math.floor(v); };
/** Tag (mit Bruchteil), an dem Phase B beginnt, wenn die Ruhe ab `from` zählt */
const nextFrom = (from, n) => Math.floor(from + VESTA_CALM[0] + r01(n, 1) * (VESTA_CALM[1] - VESTA_CALM[0])) + 0.25 + r01(n, 2) * 0.5;

/** Zustand anlegen oder ergänzen (alte Spielstände haben noch keinen) */
export function vestaInit(s) {
  if (!s.vesta || typeof s.vesta.next !== 'number') s.vesta = { next: nextFrom(s.day ?? 1, 0), n: 0 };
  return s.vesta;
}
/** Aktuelle Phase: { id: 'calm'|'A'|'B'|'C'|'D', t: 0…1 innerhalb der Phase, n: Zahl der vergangenen Ausbrüche, cur: Nummer dieses Ausbruchs } */
export function vestaPhase(s, hourF = s.hour ?? 0) {
  const v = s.vesta; if (!v) return { id: 'calm', t: 0, n: 0, cur: 0 };
  const T = (s.day ?? 1) + hourF / 24;
  let a = v.next - LEAD;
  if (T < a) return { id: 'calm', t: 0, n: v.n, cur: v.n, inDays: v.next - T };
  for (const p of VESTA_PHASES) { if (T < a + p.days) return { id: p.id, t: (T - a) / p.days, n: v.n, cur: v.n, inDays: v.next - T }; a += p.days; }
  return { id: 'calm', t: 0, n: v.n + 1, cur: v.n + 1 };
}
/** Hafenbetrieb: 0 = gesperrt (Ausbruch), 0,5 = halb (Aufräumen), sonst 1 */
export function vestaPortFactor(s) {
  const p = vestaPhase(s).id;
  return p === 'B' ? 0 : p === 'C' ? 0.5 : 1;
}
const TEXT = {
  A: 'Am Monte Vesta steigt dichter Rauch auf, in der Stadt wackeln die Gläser. Die Tiere sind unruhig.',
  B: 'Der Monte Vesta bricht aus! Glühende Lava am Hang, Asche über Porto Vesta. Der Hafen ist gesperrt.',
  C: 'Der Ascheregen lässt nach. Einige Straßen sind gesperrt, der Hafen arbeitet nur halb, Rettungstrupps räumen auf.',
  D: 'Porto Vesta räumt auf: Läden öffnen wieder, der Verkehr läuft an, der Hafen ist frei.',
  end: 'Der Vesta ist wieder ruhig. Die erkaltete Lava liegt jetzt als dunkler Fels am Hang.',
};
/** Stündlich in Welt 12: Phasenwechsel melden, nach der Erholung den nächsten Ausbruch planen. note(text, kind) schreibt eine Nachricht. */
export function vestaTick(s, note) {
  const v = vestaInit(s), before = v.last ?? 'calm', now = vestaPhase(s);
  const T = (s.day ?? 1) + (s.hour ?? 0) / 24, over = T >= v.next - LEAD + SPAN;
  if (over) {   // Ausbruch vorbei (auch nach langem Vorspulen): nächsten planen
    v.n++; v.next = nextFrom(Math.max(Math.floor(T), Math.floor(v.next - LEAD + SPAN)), v.n);
    if (before !== 'calm') note(TEXT.end, 'info');
  } else if (now.id !== before && now.id !== 'calm') note(TEXT[now.id], now.id === 'B' ? 'bad' : now.id === 'A' ? 'warn' : 'info');   // A und B als kurzer Hinweis, der Rest still im Verlauf
  v.last = vestaPhase(s).id;
  return v.last;
}
