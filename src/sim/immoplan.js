// Welt 12: Individuelle Gebäudeaufteilung. Jede Etage eines Hauses (Keller, Erdgeschoss, Obergeschosse, Penthouse, Dach)
// bekommt Einheiten mit eigener Nutzung, Größe und Ausstattung. Häuser ohne eigene Planung (o.plan fehlt) rechnen exakt wie
// bisher; ihr „Standardplan“ wird nur berechnet, nie gespeichert. Erst wenn der Spieler umplant, landet o.plan im Spielstand.
// IDs der Einheiten sind stabil (Etage + Buchstabe bzw. u<n> nach Zusammenlegen/Teilen), damit Namen und Logis-Bezüge halten.
import { HOURS } from './data.js';
import { pay, note } from './economy.js';
import { IMMO_MODS, IMMO_USES, IMMO_CX, hasMod, unitMix, immoOf, immoById, blockHouses } from './immo.js';

/** Nutzungen einzelner Einheiten. mult = Miete je Platz gegenüber einer normalen Wohnung, conv = Umbaukosten je Platz (Anteil am Preis einer Wohnung) */
export const UNIT_TYPES = {
  miete:      { name: 'Mietwohnung', short: 'Miete', mult: 1, conv: 0.05, at: ['eg', 'og', 'pent'], live: true, icon: 'house' },
  ferien:     { name: 'Ferienwohnung', short: 'Ferien', mult: 1, conv: 0.08, at: ['eg', 'og', 'pent'], live: true, ferien: true, icon: 'star' },
  buero:      { name: 'Büro', short: 'Büro', mult: 1.15, conv: 0.10, need: ['fassade'], at: ['eg', 'og', 'pent'], icon: 'gear' },
  laden:      { name: 'Laden', short: 'Laden', mult: 1.15, conv: 0.10, need: ['fassade'], at: ['eg'], shop: true, icon: 'stand' },
  cafe:       { name: 'Café', short: 'Café', mult: 1.4, conv: 0.14, need: ['fassade'], at: ['eg'], shop: true, terrace: true, icon: 'cafe' },
  restaurant: { name: 'Restaurant', short: 'Restaurant', mult: 1.5, conv: 0.16, need: ['fassade'], at: ['eg', 'og'], terrace: true, icon: 'cafe' },
  hotel:      { name: 'Hotelzimmer', short: 'Hotel', mult: 1.8, conv: 0.18, need: ['fassade', 'aufzug', 'lobby'], at: ['eg', 'og', 'pent'], hotel: true, icon: 'hotel' },
  suite:      { name: 'Suite', short: 'Suite', mult: 2.6, conv: 0.30, need: ['fassade', 'aufzug', 'lobby', 'luxus'], at: ['og', 'pent'], hotel: true, icon: 'hotel' },
  club:       { name: 'Nachtclub', short: 'Club', mult: 2.1, conv: 0.20, need: ['fassade', 'licht'], at: ['eg', 'og'], icon: 'star' },
};
export const TYPE_ORDER = Object.keys(UNIT_TYPES);
/** Ausstattung je Einheit */
export const CLASSES = [
  { name: 'Standard', mult: 1, conv: 0 },
  { name: 'Gehoben', mult: 1.12, conv: 0.06, need: ['fassade'] },
  { name: 'Luxus', mult: 1.3, conv: 0.14, need: ['luxus'] },
];
/** Dach und Keller: eine Nutzung für die ganze Fläche */
export const ROOF_TYPES = {
  terrasse:   { name: 'Gemeinschaftsterrasse', need: ['dach'], inc: 0, conv: 0, text: 'Für alle Bewohner, steckt in der Miete.' },
  bar:        { name: 'Dachbar', need: ['dach'], inc: 1.5, conv: 0.4, text: 'Kleine Bar mit Stehtischen und Lichterketten.' },
  restaurant: { name: 'Dachrestaurant', need: ['dach', 'dachrest'], inc: 3, conv: 0.6, text: 'Eigener Restaurantbetrieb im Glaspavillon.' },
};
export const CELLAR_TYPES = {
  garage: { name: 'Tiefgarage', need: ['garage'], extra: 1, conv: 0, text: 'Stellplätze für Mieter und Nachbarn.' },
  lager:  { name: 'Lagerräume', need: ['garage'], extra: 0.75, conv: 0.2, text: 'Abstellräume und Weinkeller zum Vermieten.' },
  club:   { name: 'Kellerclub', need: ['garage', 'licht'], extra: 1.8, conv: 0.6, text: 'Gewölbekeller mit Bar und Tanzfläche.' },
};
const USE_TYPE = { wohnen: 'miete', gewerbe: 'buero', restaurant: 'restaurant', hotel: 'hotel', club: 'club', passage: 'laden', halle: 'club' };
const L = 'abcdefghijklmnopqrstuvwxyz';

/** Etagen-Schlüssel eines Hauses von unten nach oben (nur die, die das Haus wirklich hat) */
export function levelKeys(B, o) {
  const k = [];
  if (hasMod(o, 'garage')) k.push('keller');
  k.push('eg'); for (let f = 1; f <= B.floors; f++) k.push(`o${f}`);
  if (hasMod(o, 'penthouse')) k.push('pent');
  if (hasMod(o, 'dach')) k.push('dach');
  return k;
}
export const levelName = (k) => (k === 'keller' ? 'Keller' : k === 'eg' ? 'Erdgeschoss' : k === 'pent' ? 'Penthouse' : k === 'dach' ? 'Dach' : `${k.slice(1)}. Obergeschoss`);
export const levelShort = (k) => (k === 'keller' ? 'UG' : k === 'eg' ? 'EG' : k === 'pent' ? 'PH' : k === 'dach' ? 'Dach' : `${k.slice(1)}. OG`);
const zone = (k) => (k === 'eg' ? 'eg' : k === 'pent' ? 'pent' : 'og');
/** Plätze (Grundeinheiten) je Wohnetage: alle Wohnungen des Hauses verteilt auf Erdgeschoss und Obergeschosse */
export function slotsOf(B) {
  const n = B.floors + 1, base = Math.floor(B.units / n), rest = B.units - base * n, out = {};
  for (let i = 0; i < n; i++) out[i ? `o${i}` : 'eg'] = base + (n - 1 - i < rest ? 1 : 0);   // Rest auf die oberen Etagen
  return out;
}
/** Kann diese Nutzung auf dieser Etage stehen (Umbauten, Etage)? null = ja, sonst Grund */
export function typeBlock(o, k, t) {
  const T = UNIT_TYPES[t]; if (!T) return 'Unbekannt.';
  if (!T.at.includes(zone(k))) return `${T.name} geht hier nicht.`;
  const miss = (T.need ?? []).filter((m) => !hasMod(o, m)); return miss.length ? `Braucht ${miss.map((m) => IMMO_MODS[m].name).join(', ')}.` : null;
}
export function classBlock(o, c) { const C = CLASSES[c]; if (!C) return 'Unbekannt.'; const miss = (C.need ?? []).filter((m) => !hasMod(o, m)); return miss.length ? `Braucht ${miss.map((m) => IMMO_MODS[m].name).join(', ')}.` : null; }
export function areaBlock(o, k, t) {
  const T = (k === 'dach' ? ROOF_TYPES : CELLAR_TYPES)[t]; if (!T) return 'Unbekannt.';
  const miss = (T.need ?? []).filter((m) => !hasMod(o, m)); return miss.length ? `Braucht ${miss.map((m) => IMMO_MODS[m].name).join(', ')}.` : null;
}
/** Plan bearbeitbar? (Passagen und Hallen gehören fest zu ihrem Komplex) */
export const planLocked = (o) => !!IMMO_USES[o?.use]?.cx;

/** Standardplan aus der bisherigen Nutzung – ergibt exakt die bisherigen Einnahmen */
export function defaultPlan(s, B, o) {
  const fer = !!s?.portal?.ferien?.[B.id] && (o?.use ?? 'wohnen') === 'wohnen', t = fer ? 'ferien' : USE_TYPE[o?.use ?? 'wohnen'] ?? 'miete';
  const slots = slotsOf(B), mix = unitMix(B, o), levels = [];
  let mais = mix.mais;
  for (const k of levelKeys(B, o)) {
    if (k === 'keller') { levels.push({ k, t: 'garage' }); continue; }
    if (k === 'dach') { levels.push({ k, t: 'terrasse' }); continue; }
    if (k === 'pent') { levels.push({ k, u: [{ id: 'p-a', t, n: 1, c: 0, kind: 'pent' }, { id: 'p-b', t, n: 1, c: 0, kind: 'pent' }] }); continue; }
    levels.push({ k, u: [] });
  }
  // Maisonetten (je 2 Plätze) von oben nach unten in die Obergeschosse, Rest normale Einheiten
  const wl = levels.filter((l) => l.u && l.k !== 'pent');
  for (const l of wl) l.free = slots[l.k] ?? 0;
  for (let i = wl.length - 1; i >= 1 && mais > 0; i--) { const l = wl[i]; while (mais > 0 && l.free >= 2) { l.u.push({ id: `${l.k}-m${L[l.u.length]}`, t, n: 2, c: 0, kind: 'mais' }); l.free -= 2; mais--; } }
  for (const l of wl) { const m = l.u.length; for (let j = 0; j < l.free; j++) l.u.push({ id: `${l.k}-${L[(m + j) % 26]}${m + j >= 26 ? m + j : ''}`, t: l.k === 'eg' && t === 'buero' ? 'laden' : t, n: 1, c: 0, kind: 'std' }); delete l.free; }
  return { levels, nid: 0 };
}
/** Neue Etagen nach einem Umbau ergänzen (Penthouse, Dach, Keller), weggefallene entfernen – ohne bestehende Einheiten anzufassen */
export function syncPlan(s, B, o) {
  if (!o?.plan) return;
  const keys = levelKeys(B, o), D = defaultPlan(s, B, o), P = o.plan;
  P.levels = keys.map((k) => P.levels.find((l) => l.k === k) ?? D.levels.find((l) => l.k === k));
}
/** Aktueller Plan (gespeichert oder Standard) */
export const planOf = (s, B, o) => o?.plan ?? defaultPlan(s, B, o);
export const allUnits = (P) => P.levels.flatMap((l) => (l.u ?? []).map((u) => ({ ...u, lk: l.k })));
const kindW = (u) => (u.kind === 'pent' ? 3 : u.kind === 'mais' ? 2.4 : u.n);
/** Mietgewicht einer Einheit ohne Nutzungsfaktor (Lage, Größe, Ausstattung) */
export const unitBase = (u) => kindW(u) * (CLASSES[u.c ?? 0]?.mult ?? 1);
export const unitWeight = (u) => unitBase(u) * (UNIT_TYPES[u.t]?.mult ?? 1);

/** Einnahmen eines geplanten Hauses (gleiche Bausteine wie buildingStats, nur je Einheit) */
export function planIncome(s, B, o, X) {
  const P = o.plan, busy = o.work?.kind === 'plan' ? new Set(o.work.units ?? []) : null;
  const U = allUnits(P).filter((u) => !busy?.has(u.id));
  const longU = U.filter((u) => !UNIT_TYPES[u.t]?.ferien), ferU = U.filter((u) => UNIT_TYPES[u.t]?.ferien);
  const wL = longU.reduce((a, u) => a + unitWeight(u), 0), wF = ferU.reduce((a, u) => a + unitBase(u), 0);
  const allFer = !longU.length && ferU.length > 0;
  const occL = Math.min(X.targetL, o.fill ?? X.targetL), occF = Math.min(X.targetF, (allFer ? o.fill : o.ffill) ?? X.targetF);
  const roof = P.levels.find((l) => l.k === 'dach'), cellar = P.levels.find((l) => l.k === 'keller');
  const roofInc = roof ? X.rentUnit * (ROOF_TYPES[roof.t]?.inc ?? 0) * Math.max(occL, occF, 0.5) : 0;
  const extra = cellar ? B.price * X.extraSum * (CELLAR_TYPES[cellar.t]?.extra ?? 1) : 0;
  const income = (X.rentMonth * wL * occL * X.inc + X.night * 30 * wF * occF + roofInc) * (1 - X.loss) + extra;
  const nAll = allUnits(P).length, ferShare = nAll ? allUnits(P).filter((u) => UNIT_TYPES[u.t]?.ferien).length / nAll : 0;
  return { income, occL, occF, units: nAll, weight: wL + wF, nL: longU.length, nF: ferU.length, allFer, ferShare, extra, roofInc };
}

// ---------- Bearbeiten (immer auf einer Kopie, angewendet wird über applyPlan) ----------
export const clonePlan = (P) => JSON.parse(JSON.stringify(P));
const newId = (P) => `u${++P.nid}`;
/** Einheit finden */
export function findUnit(P, id) { for (const l of P.levels) { const i = (l.u ?? []).findIndex((u) => u.id === id); if (i >= 0) return { l, i, u: l.u[i] }; } return null; }
/** Zwei nebeneinanderliegende Einheiten derselben Etage zusammenlegen (Größe addiert, Typ der ersten) */
export function mergeUnits(P, id) {
  const f = findUnit(P, id); if (!f || f.u.kind === 'pent') return false;
  const nb = f.l.u[f.i + 1]; if (!nb || nb.kind === 'pent') return false;
  const n = (f.u.kind === 'mais' ? 2 : f.u.n) + (nb.kind === 'mais' ? 2 : nb.n);
  f.l.u.splice(f.i, 2, { id: newId(P), t: f.u.t, n, c: Math.max(f.u.c ?? 0, nb.c ?? 0), kind: 'std' }); return true;
}
/** Einheit in einzelne Plätze aufteilen */
export function splitUnit(P, id) {
  const f = findUnit(P, id); if (!f || f.u.kind === 'pent') return false;
  const n = f.u.kind === 'mais' ? 2 : f.u.n; if (n < 2) return false;
  f.l.u.splice(f.i, 1, ...Array.from({ length: n }, () => ({ id: newId(P), t: f.u.t, n: 1, c: f.u.c ?? 0, kind: 'std' }))); return true;
}
/** Zwei Plätze zu einer Maisonette (nur Obergeschosse, braucht den Umbau) */
export function makeMaisonette(P, id, o) {
  const f = findUnit(P, id); if (!f || !hasMod(o, 'maisonette') || zone(f.l.k) !== 'og' || f.u.kind === 'mais') return false;
  if (f.u.n === 2) { f.u.kind = 'mais'; f.u.id = newId(P); return true; }
  return false;
}
export function setUnitType(P, ids, t) { for (const id of ids) { const f = findUnit(P, id); if (f) f.u.t = t; } }
export function setUnitClass(P, ids, c) { for (const id of ids) { const f = findUnit(P, id); if (f) f.u.c = c; } }
export function setArea(P, k, t) { const l = P.levels.find((x) => x.k === k); if (l && !l.u) l.t = t; }

/** Prüft einen Plan gegen das Haus: unpassende Nutzungen/Ausstattungen → Liste von Gründen */
export function planProblems(B, o, P) {
  const out = [];
  for (const l of P.levels) {
    if (!levelKeys(B, o).includes(l.k)) { out.push(`${levelName(l.k)} gibt es an diesem Haus nicht.`); continue; }
    if (!l.u) { const w = areaBlock(o, l.k, l.t); if (w) out.push(`${levelName(l.k)}: ${w}`); continue; }
    const slots = l.k === 'pent' ? 2 : slotsOf(B)[l.k], used = l.u.reduce((a, u) => a + (u.kind === 'pent' ? 1 : u.kind === 'mais' ? 2 : u.n), 0);
    if (used !== slots) out.push(`${levelName(l.k)}: Aufteilung passt nicht.`);
    for (const u of l.u) { const w = typeBlock(o, l.k, u.t) ?? classBlock(o, u.c ?? 0); if (w) { out.push(`${levelName(l.k)}: ${w}`); break; } }
  }
  return out;
}
/** Unterschied zweier Pläne: geänderte Einheiten/Flächen, Kosten, Bauzeit */
export function planDiff(B, from, to) {
  const per = B.price / B.units, old = new Map(allUnits(from).map((u) => [u.id, u])), changed = [];
  let cost = 0, slots = 0;
  for (const u of allUnits(to)) {
    const p = old.get(u.id), n = u.kind === 'pent' ? 1.5 : u.kind === 'mais' ? 2 : u.n;
    if (p && p.t === u.t && (p.c ?? 0) === (u.c ?? 0) && p.n === u.n && p.kind === u.kind) continue;
    changed.push(u.id); slots += n;
    const T = UNIT_TYPES[u.t], tc = !p || p.t !== u.t || p.n !== u.n || p.kind !== u.kind ? T.conv : 0, cc = Math.max(0, (CLASSES[u.c ?? 0].conv) - (p && p.t === u.t ? CLASSES[p.c ?? 0].conv : 0));
    cost += per * n * (tc + cc + (p && p.n === u.n && p.kind === u.kind ? 0 : 0.02));
  }
  for (const l of to.levels) if (!l.u) { const p = from.levels.find((x) => x.k === l.k); if (!p || p.t !== l.t) { const T = (l.k === 'dach' ? ROOF_TYPES : CELLAR_TYPES)[l.t]; cost += B.price * (T?.conv ?? 0) * 0.1; changed.push(`area:${l.k}`); slots += 2; } }
  const days = changed.length ? Math.max(1, Math.min(6, Math.ceil(slots / 4) + 1)) : 0;
  return { changed, cost: Math.round(cost / 1e4) * 1e4, days };
}
// ---------- Anwenden ----------
/** Plan für ein Haus vorschlagen: Kosten, Bauzeit, Einnahmen vorher/nachher, Probleme */
export function previewPlan(s, id, P, statsFn) {
  const B = immoById(id), o = immoOf(s).b[id]; if (!B || !o) return { ok: false, why: 'Gehört dir nicht.' };
  const cur = planOf(s, B, o), d = planDiff(B, cur, P), probs = planProblems(B, o, P);
  const before = statsFn(s, B, o).income, after = statsFn(s, B, { ...o, plan: P, work: null, ffill: o.ffill ?? o.fill }).income;
  return { ok: !probs.length, why: probs[0] ?? null, problems: probs, ...d, before, after };
}
/** Umplanung starten: geänderte Einheiten werden zur Baustelle, der Rest bleibt vermietet */
export function applyPlan(s, id, P, statsFn) {
  const B = immoById(id), o = immoOf(s).b[id]; if (!B || !o) return { ok: false, why: 'Gehört dir nicht.' };
  if (planLocked(o)) return { ok: false, why: 'Gehört zu einer Passage oder Halle – die Aufteilung ist fest.' };
  if (o.work) return { ok: false, why: 'Hier wird schon gebaut.' };
  const pv = previewPlan(s, id, P, statsFn); if (!pv.ok) return pv;
  if (!pv.changed.length) return { ok: false, why: 'Nichts geändert.' };
  if (s.cash < pv.cost) return { ok: false, why: `Zu wenig Geld (${pv.cost.toLocaleString('de-DE')} DH).` };
  // Mieter in umgebauten Einheiten ziehen aus (nachvollziehbar in den Nachrichten), Buchungen in unveränderten Ferienwohnungen bleiben
  const cur = planOf(s, B, o);
  if (!o.plan) { o.plan = clonePlan(cur); o.ffill ??= o.fill; }
  const curU = allUnits(o.plan), longBefore = curU.filter((u) => !UNIT_TYPES[u.t]?.ferien).length, hit = curU.filter((u) => pv.changed.includes(u.id) && !UNIT_TYPES[u.t]?.ferien).length;
  const movedOut = Math.round(hit * Math.min(1, o.fill ?? 0.7));
  if (longBefore && hit && o.fill != null) o.fill = Math.max(0, o.fill * (longBefore - hit) / longBefore);
  pay(s, pv.cost, 'kaeufe');
  if (movedOut) note(s, `${o.pname ?? `${B.street} ${B.nr}`}: ${movedOut} ${movedOut === 1 ? 'Mietpartei zieht' : 'Mietparteien ziehen'} für den Umbau aus.`, 'info', 'immobilien');
  o.work = { kind: 'plan', plan: clonePlan(P), units: pv.changed, h: pv.days * HOURS, total: pv.days * HOURS };
  return { ok: true, ...pv, moved: movedOut };
}
/** Fertige Umplanung übernehmen (aus immoHour) */
export function finishPlan(s, id, o, w = o.work) {
  o.plan = w.plan; o.plan.nid = Math.max(o.plan.nid ?? 0, 0);
  const P = s.portal; if (P) { const fer = allUnits(o.plan).some((u) => UNIT_TYPES[u.t]?.ferien); if (fer) { P.ferien ??= {}; P.ferien[id] = true; } else if (P.ferien) delete P.ferien[id]; }
}
/** Namen für Einheiten und Projekte (kein Umbau, darum außerhalb des Plans gespeichert) */
export function setUnitName(s, id, uid, name) { const o = immoOf(s).b[id]; if (!o) return; o.names ??= {}; const t = String(name ?? '').trim().slice(0, 32); if (t) o.names[uid] = t; else delete o.names[uid]; if (!Object.keys(o.names).length) delete o.names; }
export function setProjectName(s, id, name) { const o = immoOf(s).b[id]; if (!o) return; const t = String(name ?? '').trim().slice(0, 36); if (t) o.pname = t; else delete o.pname; }
export const unitLabel = (o, u) => o?.names?.[u.id] ?? `${levelShort(u.lk ?? '')} ${u.kind === 'pent' ? (u.id.endsWith('a') ? 'West' : 'Ost') : u.id.split('-').pop().toUpperCase().replace(/^U/, '')}`.trim();

// ---------- Vorlagen und Mehrfachbearbeitung ----------
// Eine Vorlage beschreibt Rollen statt fester Etagen, damit sie auf unterschiedlich hohe Häuser passt:
// eg, low (1. OG), mid (mittlere OGs), top (oberstes OG), pent, dach, keller – je { t, c } bzw. Flächen-Typ.
export const ROLES = [['eg', 'Erdgeschoss'], ['low', 'Unterste Etage(n)'], ['mid', 'Mittlere Etagen'], ['top', 'Oberste Etage'], ['pent', 'Penthouse'], ['dach', 'Dach'], ['keller', 'Keller']];
export function roleOf(B, k) { if (k === 'eg' || k === 'pent' || k === 'dach' || k === 'keller') return k; const f = +k.slice(1); return f === B.floors && B.floors > 1 ? 'top' : f === 1 ? 'low' : 'mid'; }
/** Rollen auf einen Plan anwenden; nur passende Etagen werden verändert. Gibt { plan, applied, skipped } zurück */
export function applyRoles(B, o, P0, roles) {
  const P = clonePlan(P0); let applied = 0, skipped = 0;
  for (const l of P.levels) {
    const r = roles[roleOf(B, l.k)]; if (!r) continue;
    if (!l.u) { if (r.area && !areaBlock(o, l.k, r.area)) { l.t = r.area; applied++; } else if (r.area) skipped++; continue; }
    if (r.t && typeBlock(o, l.k, r.t)) { skipped++; continue; }
    if (r.c != null && classBlock(o, r.c)) { skipped++; continue; }
    for (const u of l.u) { if (r.t) u.t = r.t; if (r.c != null) u.c = r.c; }
    applied++;
  }
  return { plan: P, applied, skipped };
}
/** Vorlage aus einem Haus ableiten (häufigste Nutzung und Ausstattung je Rolle) */
export function captureRoles(B, P) {
  const by = {};
  for (const l of P.levels) { const r = roleOf(B, l.k); by[r] ??= []; if (!l.u) by[r].push({ area: l.t }); else for (const u of l.u) by[r].push({ t: u.t, c: u.c ?? 0 }); }
  const out = {};
  for (const [r, list] of Object.entries(by)) {
    if (list[0]?.area) { out[r] = { area: list[0].area }; continue; }
    const cnt = (f) => { const m = new Map(); for (const x of list) m.set(x[f], (m.get(x[f]) ?? 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]; };
    out[r] = { t: cnt('t'), c: cnt('c') };
  }
  return out;
}
export function saveTemplate(s, name, roles) { const I = immoOf(s); I.tpl ??= []; const t = { id: `t${(I.ntpl = (I.ntpl ?? 0) + 1)}`, name: String(name || `Vorlage ${I.ntpl}`).slice(0, 30), roles }; I.tpl.push(t); if (I.tpl.length > 12) I.tpl.shift(); return t; }
export function deleteTemplate(s, tid) { const I = immoOf(s); I.tpl = (I.tpl ?? []).filter((t) => t.id !== tid); }
/** Rollen auf mehrere Häuser: Vorschau (Kosten, Tage, Einnahmen) und Anwenden. Inkompatible Häuser/Etagen bleiben unverändert. */
export function bulkPreview(s, ids, roles, statsFn) {
  let cost = 0, days = 0, before = 0, after = 0, n = 0, skippedHouses = 0, skippedFloors = 0; const list = [];
  for (const id of ids) {
    const B = immoById(id), o = immoOf(s).b[id]; if (!B || !o) continue;
    if (o.work || planLocked(o)) { skippedHouses++; continue; }
    const r = applyRoles(B, o, planOf(s, B, o), roles); skippedFloors += r.skipped;
    const pv = previewPlan(s, id, r.plan, statsFn); if (!pv.ok || !pv.changed.length) { if (!pv.ok) skippedHouses++; continue; }
    cost += pv.cost; days = Math.max(days, pv.days); before += pv.before; after += pv.after; n++; list.push([id, r.plan, pv]);
  }
  return { cost, days, before, after, n, skippedHouses, skippedFloors, list };
}
export function bulkApply(s, ids, roles, statsFn) {
  const pv = bulkPreview(s, ids, roles, statsFn); if (!pv.n) return { ok: false, why: pv.skippedHouses ? 'Keines der Häuser passt (Baustelle, Passage oder fehlende Umbauten).' : 'Nichts zu ändern.' };
  if (s.cash < pv.cost) return { ok: false, why: `Zu wenig Geld (${pv.cost.toLocaleString('de-DE')} DH).` };
  let done = 0; for (const [id, P] of pv.list) if (applyPlan(s, id, P, statsFn).ok) done++;
  return { ok: true, n: done, cost: pv.cost, skippedHouses: pv.skippedHouses, skippedFloors: pv.skippedFloors };
}
/** Zurück zur einfachen Nutzung des ganzen Hauses (kostenlos, die Einheiten werden wieder einheitlich) */
export function resetPlan(s, id) { const o = immoOf(s).b[id]; if (!o?.plan) return { ok: false, why: 'Das Haus hat keine eigene Aufteilung.' }; if (o.work) return { ok: false, why: 'Hier wird gerade gebaut.' }; delete o.plan; delete o.ffill; return { ok: true }; }
/** Wohnungsliste eines geplanten Hauses: belegte Einheiten zuerst je Art (stabile Reihenfolge nach Etage) */
export function planApartments(s, B, o, st, tenantName) {
  const P = o.plan, U = allUnits(P), area = (B.r[2] - B.r[0]) * (B.r[3] - B.r[1]), slotM2 = area * 0.78 / Math.max(1, slotsOf(B).o1 ?? 1);
  const busy = o.work?.kind === 'plan' ? new Set(o.work.units) : new Set();
  const longU = U.filter((u) => !UNIT_TYPES[u.t]?.ferien && !busy.has(u.id)), ferU = U.filter((u) => UNIT_TYPES[u.t]?.ferien && !busy.has(u.id));
  const occL = Math.round(st.occL * longU.length), occF = Math.round(st.occF * ferU.length);
  const taken = new Set([...longU.slice(0, occL), ...ferU.slice(0, occF)].map((u) => u.id));
  return U.map((u, i) => ({ id: u.id, name: unitLabel(o, u), t: u.t, c: u.c ?? 0, lk: u.lk, kind: u.kind === 'pent' ? 'pent' : u.kind === 'mais' ? 'mais' : 'normal', pent: u.kind === 'pent',
    size: Math.round(u.kind === 'pent' ? area * 0.3 : slotM2 * (u.kind === 'mais' ? 2 : u.n) * (u.c === 2 ? 1.1 : 1)),
    rent: Math.round((UNIT_TYPES[u.t]?.ferien ? st.night * 30 * unitBase(u) : st.rentMonth * unitWeight(u)) / 10) * 10, ferien: !!UNIT_TYPES[u.t]?.ferien,
    busy: busy.has(u.id), tenant: busy.has(u.id) ? null : taken.has(u.id) ? tenantName(i) : null }));
}
export const blockIds = (s, blk) => blockHouses(blk).filter((B) => immoOf(s).b[B.id]).map((B) => B.id);
export { IMMO_CX };
