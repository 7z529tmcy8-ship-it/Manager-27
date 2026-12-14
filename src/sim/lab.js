// Untergrund-Labor: Räume ausbauen, Wissenschaftler einstellen, im DNA-Editor eigene Sorten entwerfen.
// Jede Gen-Änderung kostet Stabilität; die Synthese dauert und kann scheitern. Reine Spielmechanik.

import { clamp, rand, pay, note, freeCash } from './economy.js';
import { strainOf, setCustom, STRAINS, UPGRADES } from './data.js';

export const ROOMS = [
  { name: 'Kein Labor', cost: 0 },
  { name: 'Bunker mit Aufzug', cost: 30000, text: 'Ein Schacht unter dem Hof, Aufzug, Lagerraum. Der DNA-Editor wird freigeschaltet.', bonus: 0, edits: 3 },
  { name: 'Gen-Labor', cost: 60000, text: 'Mikroskope, Sequenzer, Kühlschränke. Mehr Gen-Änderungen pro Entwurf, stabilere Synthesen.', bonus: 8, edits: 5 },
  { name: 'Klimakammern', cost: 110000, text: 'Gläserne Wachstumskammern mit Speziallicht. Synthesen gehen schneller.', bonus: 14, edits: 6 },
  { name: 'Hochsicherheits-Labor', cost: 200000, text: 'Zentrifugen, Serverraum, Reinraum. Maximale Stabilität und alle Gene frei.', bonus: 22, edits: 8 },
];
export const SCI_WAGE = 420;            // DH pro Wissenschaftler und Tag
export const MAX_SCI = 6;

/** Gene: Stufe −2 … +2 gegenüber der Basis-Sorte */
export const GENES = [
  { id: 'tempo', name: 'Wachstumstempo', low: 'langsam', high: 'schnell' },
  { id: 'ertrag', name: 'Ertrag', low: 'wenig', high: 'viel' },
  { id: 'potenz', name: 'Potenz', low: 'mild', high: 'stark' },
  { id: 'frost', name: 'Frost', low: 'matt', high: 'glitzernd' },
  { id: 'wuchs', name: 'Wuchs', low: 'kompakt', high: 'riesig' },
  { id: 'robust', name: 'Robustheit', low: 'empfindlich', high: 'robust' },
  { id: 'geruch', name: 'Geruch', low: 'geruchlos', high: 'stechend' },
];
/** Farb-Gene: Blatt- und Blütenfarbe */
export const COLORS = [
  { id: 'basis', name: 'Original', leaf: null, bud: null },
  { id: 'smaragd', name: 'Smaragd', leaf: [0.1, 0.55, 0.3], bud: [0.55, 0.95, 0.6] },
  { id: 'mitternacht', name: 'Mitternacht', leaf: [0.08, 0.16, 0.3], bud: [0.35, 0.45, 0.95] },
  { id: 'amethyst', name: 'Amethyst', leaf: [0.34, 0.16, 0.48], bud: [0.78, 0.45, 1.0] },
  { id: 'gold', name: 'Gold', leaf: [0.6, 0.55, 0.16], bud: [1.0, 0.82, 0.22] },
  { id: 'feuer', name: 'Feuer', leaf: [0.5, 0.2, 0.08], bud: [1.0, 0.42, 0.12] },
  { id: 'eis', name: 'Eis', leaf: [0.6, 0.78, 0.82], bud: [0.92, 1.0, 1.0] },
  { id: 'rosa', name: 'Rosa', leaf: [0.32, 0.5, 0.3], bud: [1.0, 0.5, 0.8] },
  { id: 'neon', name: 'Neon', leaf: [0.2, 0.95, 0.3], bud: [0.6, 1.0, 0.2] },
  { id: 'schatten', name: 'Schatten', leaf: [0.1, 0.12, 0.1], bud: [0.3, 0.32, 0.3] },
];

export function ensureLab(s) { return (s.lab ??= { level: 0, sci: 0, job: null, made: 0 }); }

/** Kosten, Stabilität, Dauer und Ergebnis eines Entwurfs */
export function design(s, baseId, genes, colorId) {
  const lab = ensureLab(s), b = strainOf(baseId);
  const g = (id) => genes[id] ?? 0;
  let instab = 0, changes = 0;
  for (const G of GENES) { const v = g(G.id); if (v) { changes += Math.abs(v); instab += v > 0 ? v * v * 9 : Math.abs(v) * 3; } }
  if (colorId && colorId !== 'basis') { changes += 1; instab += 6; }
  const stability = clamp(100 - instab + ROOMS[lab.level]?.bonus * 0.6 + lab.sci * 2.5, 5, 98);
  const col = COLORS.find((c) => c.id === colorId) ?? COLORS[0];
  const st = {
    ...b,
    growth: b.growth * [1.25, 1.12, 1, 0.9, 0.8][g('tempo') + 2],
    yield: b.yield * (1 + g('ertrag') * 0.12 + g('wuchs') * 0.04),
    price: b.price * (1 + g('potenz') * 0.12),
    frost: clamp(b.frost + g('frost') * 0.25, 0, 1),
    attn: b.attn * (1 + g('geruch') * 0.13),
    care: Math.round(clamp(b.care - g('robust') * 8 + g('potenz') * 3, 5, 90)),
    h: b.h * (1 + g('wuchs') * 0.15), w: b.w * (1 - g('wuchs') * 0.05),
    tint: col.leaf ?? b.tint, bud: col.bud ?? b.bud, late: col.leaf ? null : b.late,
  };
  const cost = 3000 + changes * 1500;
  const days = Math.max(1, (1 + changes * 0.55) * (lab.level >= 3 ? 0.7 : 1) / (1 + lab.sci * 0.15));
  return { st, stability, cost, days, changes, maxEdits: ROOMS[lab.level]?.edits ?? 0 };
}

export function buildRoom(s) {
  const lab = ensureLab(s), next = ROOMS[lab.level + 1];
  if (!next) return { ok: false, why: 'Das Labor ist voll ausgebaut.' };
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'kaeufe'); lab.level++;
  note(s, `Untergrund-Labor: ${next.name} fertig.`, 'good', 'betrieb');
  return { ok: true };
}
export function hireScientist(s, d = 1) {
  const lab = ensureLab(s);
  if (!lab.level) return { ok: false, why: 'Erst das Labor bauen.' };
  const n = clamp(lab.sci + d, 0, Math.min(MAX_SCI, lab.level * 2));
  if (n === lab.sci) return { ok: false, why: d > 0 ? 'Mehr Platz gibt es erst mit dem nächsten Raum.' : '' };
  lab.sci = n; return { ok: true };
}

export function startSynthesis(s, baseId, genes, colorId, name) {
  const lab = ensureLab(s);
  if (!lab.level) return { ok: false, why: 'Erst das Labor bauen.' };
  if (lab.job) return { ok: false, why: 'Es läuft schon eine Synthese.' };
  if (!s.strains.includes(baseId)) return { ok: false, why: 'Die Basis-Sorte muss dir gehören.' };
  const nm = String(name ?? '').trim().slice(0, 24);
  if (nm.length < 2) return { ok: false, why: 'Gib der neuen Sorte einen Namen.' };
  if ([...STRAINS, ...(s.custom ?? [])].some((x) => x.name.toLowerCase() === nm.toLowerCase())) return { ok: false, why: 'Diesen Namen gibt es schon.' };
  if ((s.custom?.length ?? 0) >= 16) return { ok: false, why: 'Dein Sortenbuch hat schon 16 eigene Sorten.' };
  const d = design(s, baseId, genes, colorId);
  if (!d.changes) return { ok: false, why: 'Verändere mindestens ein Gen.' };
  if (d.changes > d.maxEdits) return { ok: false, why: `Dein Labor schafft höchstens ${d.maxEdits} Änderungen.` };
  if (freeCash(s) < d.cost) return { ok: false, why: `Zu wenig freies Geld (${d.cost.toLocaleString('de-DE')} DH).` };
  pay(s, d.cost, 'kaeufe');
  lab.job = { base: baseId, genes: { ...genes }, color: colorId, name: nm, progress: 0, hours: Math.round(d.days * 24), stability: d.stability };
  note(s, `Synthese von „${nm}“ gestartet – Stabilität ${Math.round(d.stability)} %.`, 'info', 'betrieb');
  return { ok: true };
}

/** Stündlich: Laborkosten und Fortschritt der Synthese */
export function labHour(s) {
  const lab = ensureLab(s), out = [];
  if (!lab.level) return out;
  pay(s, (lab.level * 120 + lab.sci * SCI_WAGE) / 24, 'betrieb');
  const j = lab.job;
  if (!j) return out;
  j.progress += 1 + UPGRADES.solar.levels[s.upgrades.solar ?? 0].lab;
  if (j.progress < j.hours) return out;
  lab.job = null;
  if (rand(s) * 100 > j.stability) {
    out.push(note(s, `Synthese von „${j.name}“ ist instabil geworden – die Proben sind unbrauchbar.`, 'bad', 'betrieb'));
    out.push({ kind: 'labfail' });
    return out;
  }
  // Bei knapper Stabilität driftet ein Gen etwas ab
  const genes = { ...j.genes };
  if (j.stability < 60) { const k = Object.keys(genes).filter((x) => genes[x] > 0); if (k.length) { const g = k[Math.floor(rand(s) * k.length)]; genes[g]--; } }
  const st = { ...design(s, j.base, genes, j.color).st, id: `g${Date.now().toString(36)}${Math.floor(rand(s) * 1e4)}`, name: j.name, rarity: 'eigen', cost: 0, rep: 0,
    origin: `Gen-Labor · Basis ${strainOf(j.base).name}`, text: `Im Untergrund-Labor entworfen. Basis: ${strainOf(j.base).name}.` };
  s.custom = [...(s.custom ?? []), st]; setCustom(s.custom); s.strains.push(st.id); lab.made++;
  out.push(note(s, `Neue Sorte synthetisiert: ${j.name}.`, 'good', 'betrieb'));
  out.push({ kind: 'labdone', strain: st.id });
  return out;
}
