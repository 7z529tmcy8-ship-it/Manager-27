// Welt 12 „A New Life“: Immobilien-Tycoon in Saint-Valéry. Einfach gehalten:
// Häuser kaufen → Umbauten als Bausteine (Fassade, Balkone, Aufzug, Penthouse …, sichtbar) → vermieten. Zwei Regler (Miethöhe, Instandhaltung) gelten für alle Häuser.
// Nutzung pro Haus: Wohnen, Büros & Läden, Restaurant, Hotel, Nachtclub. Ganzer Block im Besitz + Ausbau → Luxusviertel.
// Keine Ereignisse, keine Bürokratie: Einnahmen und Kosten laufen stündlich, Bauarbeiten dauern ein paar Tage.
import { parisCityHouses, parisBlocks, parisStreet, ETOILE, PARIS_LANDMARKS, RIVER } from '../world/paris.js';
import { footprint } from '../world/parisroof.js';
import { ALL_RECTS, HOURS } from './data.js';
import { note, pay, gain, emptyDay } from './economy.js';
import { portalMods, portalHour } from './portal.js';
import { festHour } from './festevents.js';
import { planIncome, finishPlan, syncPlan, planApartments } from './immoplan.js';

export const IMMO_WORLD = 11;
export const isImmo = (s) => (s?.world ?? 0) === IMMO_WORLD;

/** Ausbaugrad 0–5 (nur zur Anzeige, ergibt sich aus der Zahl der Umbauten) */
export const IMMO_LEVELS = [
  { name: 'Altbau', text: 'So gekauft, wie es ist.' }, { name: 'Renoviert', text: 'Erste Umbauten sind fertig.' }, { name: 'Modernisiert', text: 'Viele Umbauten, modern ausgestattet.' },
  { name: 'Gehoben', text: 'Gehobene Ausstattung.' }, { name: 'Premium', text: 'Fast alles umgebaut.' }, { name: 'Luxus', text: 'Alle Umbauten fertig.' },
];
/** Umbauten als Bausteine: Kosten (Anteil am Kaufpreis), Bauzeit in Tagen, Mietplus, Qualitätspunkte, Voraussetzungen */
export const IMMO_MODS = {
  fassade:   { name: 'Fassade & Fenster', cost: 0.10, days: 3, rent: 0.10, q: 10, text: 'Fassade gereinigt, neue Holzfenster, Blumenkästen.' },
  balkone:   { name: 'Balkone', cost: 0.12, days: 4, rent: 0.08, q: 8, text: 'Schmiedeeiserne Balkone auf allen Etagen.' },
  aufzug:    { name: 'Aufzug', cost: 0.10, days: 4, rent: 0.06, q: 6, text: 'Gläserner Aufzug im Hof – wichtig für die oberen Etagen.' },
  dach:      { name: 'Dachterrasse', cost: 0.10, days: 4, rent: 0.08, q: 8, text: 'Begrünte Dachterrasse mit Pergola für alle Mieter.' },
  penthouse: { name: 'Penthouse', cost: 0.30, days: 6, rent: 0, q: 5, units: 2, need: ['aufzug'], text: 'Aufstockung: gläsernes Geschoss mit zwei Penthouse-Wohnungen (dreifache Miete).' },
  pool:      { name: 'Dachpool', cost: 0.12, days: 4, rent: 0.06, q: 5, need: ['dach'], text: 'Pool auf dem Dach.' },
  lobby:     { name: 'Lobby & Concierge', cost: 0.08, days: 3, rent: 0.08, q: 6, text: 'Vordach, Messinglampen, Portier – zieht zuverlässige Mieter an.' },
  hof:       { name: 'Innenhofgarten', cost: 0.06, days: 3, rent: 0.05, q: 8, text: 'Rasen, Bäume und Bänke im Hof.' },
  licht:     { name: 'Fassadenlicht', cost: 0.04, days: 2, rent: 0.03, q: 3, text: 'Goldene Gesimse und warmes Licht an der Fassade.' },
  solar:     { name: 'Solardach', cost: 0.06, days: 3, rent: 0, q: 2, save: 0.15, text: 'Paneele auf der Mansarde – 15 % weniger Nebenkosten.' },
  // Große Ausbauten: teuer, lange Bauzeit, prägen das ganze Haus
  luxus:      { name: 'Luxusapartments', big: true, cost: 0.35, days: 6, rent: 0.25, q: 12, need: ['fassade', 'aufzug'], text: 'Große Wohnungen mit gläsernen Erkern, Naturstein und Concierge-Service.' },
  maisonette: { name: 'Maisonette-Wohnungen', big: true, cost: 0.25, days: 5, rent: 0, q: 6, need: ['aufzug'], minFloors: 3, text: 'Die zwei obersten Etagen werden Wohnungen über zwei Ebenen mit hohen Atelierfenstern (2,4-fache Miete).' },
  wellness:   { name: 'Wellness & Fitness', big: true, cost: 0.30, days: 6, rent: 0.12, q: 10, need: ['dach'], text: 'Glashalle auf dem Dach mit Fitnessgeräten, Sauna und Ruhebereich.' },
  garage:     { name: 'Tiefgarage', big: true, cost: 0.30, days: 7, rent: 0.04, q: 4, extra: 0.0016, text: 'Zwei Ebenen unter dem Haus mit Rampe und Autoaufzug. Die Stellplätze bringen jeden Monat extra.' },
  dachrest:   { name: 'Dachrestaurant', big: true, cost: 0.22, days: 5, rent: 0.12, q: 6, need: ['dach', 'aufzug'], text: 'Glaspavillon über den Dächern mit Terrasse und Lichterketten.' },
  suiten:     { name: 'Luxus-Suiten', big: true, cost: 0.30, days: 6, rent: 0.30, q: 8, need: ['luxus'], use: 'hotel', text: 'Aus dem Hotel wird ein Luxushotel mit eigenen Suiten, fünf Sternen und rotem Teppich.' },
  vip:        { name: 'VIP-Lounge', big: true, cost: 0.25, days: 5, rent: 0.30, q: 4, need: ['dach'], use: 'club', text: 'Exklusiver Club: Lounge auf dem Dach, Türsteher, Lichtsäulen in den Himmel.' },
};
export const MOD_ORDER = Object.keys(IMMO_MODS);
export const BASE_MODS = MOD_ORDER.filter((k) => !IMMO_MODS[k].big), BIG_MODS = MOD_ORDER.filter((k) => IMMO_MODS[k].big);
const LV_MODS = [[], ['fassade'], ['fassade', 'balkone', 'aufzug'], ['fassade', 'balkone', 'aufzug', 'dach'], ['fassade', 'balkone', 'aufzug', 'dach', 'penthouse'], BASE_MODS.filter((k) => k !== 'solar' && k !== 'hof')];
/** Zusammenlegung eigener Nachbarhäuser */
export const IMMO_CX = {
  komplex: { name: 'Wohnkomplex', cost: 0.10, days: 5, rent: 0.10, q: 6, text: 'Die Häuser werden eine Résidence: gemeinsamer Eingang mit Torbogen, durchgehendes Gesims, eine Verwaltung. +10 % Miete.' },
  passage: { name: 'Einkaufspassage', cost: 0.22, days: 7, use: 'passage', text: 'Glasüberdachte Passage durch die Erdgeschosse: Boutiquen, Cafés, Feinkost. Läden zahlen 1,6-fache Miete.' },
  halle:   { name: 'Veranstaltungshalle', cost: 0.30, days: 7, use: 'halle', text: 'Große Halle unter einem Tonnendach für Konzerte, Messen und Galas. Doppelte Miete.' },
};
const CX_NAMES = { komplex: ['Résidence Lumière', 'Résidence des Lilas', 'Résidence Valmont', 'Résidence du Parc', 'Résidence Saint-Hubert'], passage: ['Passage des Lilas', 'Galerie Saint-Valéry', 'Passage des Arts', 'Galerie du Marché', 'Passage Lumière'], halle: ['Salle Valmont', 'Le Grand Hall', 'Halle des Fêtes', 'Salle Lumière', 'Théâtre du Pont'] };
export const CX_MAX = 6;
export const hasMod = (o, k) => !!o?.mods?.includes(k);
export const levelOf = (o) => Math.min(5, Math.round((o?.mods?.length ?? 0) / 2));
/** Nutzungen: Mietfaktor, nötige Umbauten */
export const IMMO_USES = {
  wohnen:     { name: 'Wohnungen', mult: 1, need: [], text: 'Mietwohnungen für Familien und Paare.' },
  gewerbe:    { name: 'Büros & Läden', mult: 1.15, need: ['fassade'], text: 'Läden im Erdgeschoss, Büros darüber.' },
  restaurant: { name: 'Restaurant', mult: 1.5, need: ['fassade'], text: 'Restaurant mit Terrasse auf dem Gehweg.' },
  hotel:      { name: 'Hotel', mult: 1.8, need: ['fassade', 'aufzug', 'lobby'], text: 'Boutique-Hotel mit Vordach, Fahnen und Leuchtschild.' },
  club:       { name: 'Nachtclub', mult: 2.1, need: ['fassade', 'licht'], text: 'Club mit Neonfassade – voll ab dem Abend.' },
  passage:    { name: 'Einkaufspassage', mult: 1.6, need: [], cx: true, text: 'Teil einer überdachten Einkaufspassage.' },
  halle:      { name: 'Veranstaltungshalle', mult: 2.0, need: [], cx: true, text: 'Teil einer Veranstaltungshalle.' },
};
/** Startgeld in Welt 12 (Ersparnisse für das neue Leben) */
export const IMMO_START = 4e7;
/** Bauablauf: Gerüst aufbauen (erste 15 %), Bauarbeiten, Gerüst abbauen (letzte 20 %) – stage 0–9 für die Darstellung */
export function workPhase(o) {
  const w = o?.work; if (!w) return null;
  const p = Math.max(0, Math.min(1, 1 - w.h / w.total));
  const phase = p < 0.15 ? 'aufbau' : p < 0.8 ? 'arbeit' : 'abbau';
  return { p, phase, stage: Math.min(9, Math.floor(p * 10)), name: { aufbau: 'Gerüst wird aufgebaut', arbeit: w.kind === 'mod' ? 'Handwerker bei der Arbeit' : 'Umbau läuft', abbau: 'Gerüst wird abgebaut' }[phase] };
}
export const USE_COST = 0.2, USE_DAYS = 3, UNIT_PRICE = 4e6, BLOCK_DISCOUNT = 0.1, SELL = 0.85;

const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
let memo = null;
/** Alle kaufbaren Häuser der Stadt (fest, aus dem Stadtplan) */
export function immoBuildings() {
  if (memo) return memo;
  const houses = parisCityHouses(ALL_RECTS.map((r) => footprint(r, ALL_RECTS))), blocks = parisBlocks();
  const near = (x, z, L) => { const r = L.r; return Math.hypot(x - (r[0] + r[2]) / 2, z - (r[1] + r[3]) / 2) < 70; };
  memo = houses.map((h, i) => {
    const [x0, z0, x1, z1] = h.r, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    const fp = (f) => (f === 'n' ? [x, z0 - 1] : f === 's' ? [x, z1 + 1] : f === 'w' ? [x0 - 1, z] : [x1 + 1, z]);
    const st = h.fronts.map((f) => parisStreet(...fp(f))).find(Boolean) ?? null;
    const street = st?.[5] ?? (Math.hypot(x - ETOILE.x, z - ETOILE.z) < 45 ? 'Place de l\'Étoile' : z < -250 ? 'Rue de la Butte' : z > 250 ? 'Rue du Midi' : x < 0 ? 'Rue du Couchant' : 'Rue du Levant');
    let loc = 1;
    if (st?.[4] === 'boulevard') loc += 0.4;
    if (st?.[4] === 'quai' || (z > RIVER.quayN - 25 && z < RIVER.quayS + 25)) loc += 0.3;
    if (Math.hypot(x - ETOILE.x, z - ETOILE.z) < 60) loc += 0.35;
    if (['square', 'jardin', 'tour', 'butte'].some((k) => near(x, z, PARIS_LANDMARKS[k]))) loc += 0.2;
    const units = Math.max(2, Math.round((x1 - x0) * (z1 - z0) * (h.floors + 1) / 140));
    const block = blocks.findIndex((B) => x > B.r[0] && x < B.r[2] && z > B.r[1] && z < B.r[3]);
    return { id: `h${i}`, r: h.r, x, z, fronts: h.fronts, floors: h.floors, shop: h.shop, seed: h.seed, units, loc: +loc.toFixed(2), block, street, nr: 1 + Math.floor(hash(x, z) * 140), price: Math.round(units * UNIT_PRICE * loc / 1e5) * 1e5 };
  });
  return memo;
}
export const immoById = (id) => immoBuildings().find((b) => b.id === id) ?? null;
/** Häuser je Block */
export function blockHouses(blk) { return immoBuildings().filter((b) => b.block === blk); }

export function immoOf(s) {
  s.immo ??= { b: {}, rent: 100, care: 50, cond: 70, earned: 0, bought: 0 };
  if (!s.immo.v2) {   // ältere Stände: Stufen in Umbauten umrechnen
    for (const o of Object.values(s.immo.b)) { o.mods ??= [...LV_MODS[Math.min(5, o.lv ?? 0)]]; if (o.work?.kind === 'lv') { const k = MOD_ORDER.find((m) => !o.mods.includes(m)); if (k) o.work = { ...o.work, kind: 'mod', to: k }; else o.work = null; } o.lv = levelOf(o); }
    s.immo.v2 = true;
  }
  s.immo.cx ??= {}; s.immo.ncx ??= 0;
  if (!s.immo.v3) {   // Häuser auf dem späteren Festivalgelände wurden abgerissen: Kaufpreis plus Umbauten zurück
    for (const [id, o] of Object.entries(s.immo.b)) if (GONE[id] && !immoById(id)) { const v = Math.round(GONE[id] * (1 + 0.8 * (o.mods ?? []).reduce((a, k) => a + (IMMO_MODS[k]?.cost ?? 0), 0))); s.cash += v; delete s.immo.b[id]; for (const C of Object.values(s.immo.cx)) C.ids = C.ids.filter((k) => k !== id); }
    for (const [k, C] of Object.entries(s.immo.cx)) if (C.ids.length < 2) { for (const id of C.ids) { const m = s.immo.b[id]; if (m) { delete m.cx; if (IMMO_USES[m.use]?.cx) m.use = 'wohnen'; } } delete s.immo.cx[k]; }
    s.immo.v3 = true;
  }
  return s.immo;
}
const own = (s, id) => immoOf(s).b[id] ?? null;
/** Kaufpreise der Häuser, die für das Festivalgelände abgerissen wurden (alte Spielstände bekommen das Geld zurück) */
const GONE = {"h431":28000000,"h432":28000000,"h433":32000000,"h434":36000000,"h435":32000000,"h436":24000000,"h437":28000000,"h438":28000000,"h439":24000000,"h440":24000000,"h441":28000000,"h442":40000000,"h443":24000000,"h444":12000000,"h445":33600000,"h446":28800000,"h447":28800000,"h448":38400000,"h449":20000000,"h450":24000000,"h451":28000000,"h452":24000000,"h453":12000000,"h454":32000000,"h455":40000000};
/** Ein Umbau wirkt nur, wenn er zur Nutzung passt (Suiten nur im Hotel, VIP nur im Club) */
const active = (o, k) => !IMMO_MODS[k]?.use || IMMO_MODS[k].use === (o?.use ?? 'wohnen');
/** Wohnungsmix: normale Wohnungen, Maisonetten (2 Etagen), Penthouses; weight = Mietgewicht */
export function unitMix(B, o) {
  const per = Math.max(1, Math.round(B.units / B.floors));
  const mais = hasMod(o, 'maisonette') && B.floors >= 3 ? Math.max(0, Math.min(per, Math.floor((B.units - 1) / 2))) : 0, pent = hasMod(o, 'penthouse') ? 2 : 0;
  const normal = B.units - 2 * mais;
  return { per, normal, mais, pent, units: normal + mais + pent, weight: normal + mais * 2.4 + pent * 3 };
}
export const cxOf = (s, o) => (o?.cx ? immoOf(s).cx[o.cx] ?? null : null);
export const buildingValue = (B, o) => Math.round(B.price * (1 + 0.8 * (o?.mods ?? []).reduce((a, k) => a + (IMMO_MODS[k]?.cost ?? 0), 0) + (o?.cx ? 0.15 : 0)) * (o && o.use !== 'wohnen' ? 1.1 : 1));
export const immoValue = (s) => (s.immo ? Object.entries(s.immo.b).reduce((a, [id, o]) => { const B = immoById(id); return a + (B ? buildingValue(B, o) : 0); }, 0) : 0);

/** Ist der Block komplett im Besitz und im Schnitt mindestens Stufe 3? */
export function luxuryBlock(s, blk) {
  const H = blockHouses(blk); if (!H.length) return false;
  const I = immoOf(s); if (!H.every((B) => I.b[B.id])) return false;
  return H.reduce((a, B) => a + (I.b[B.id].mods?.length ?? 0), 0) / H.length >= 4;
}

/** Wohnqualität (0–100), Auslastung (0–1), Einnahmen und Kosten pro Tag eines Hauses */
export function buildingStats(s, B, o = own(s, B.id)) {
  const I = immoOf(s), rentF = I.rent / 100, mods = (o?.mods ?? []).filter((k) => active(o, k)), use = IMMO_USES[o?.use ?? 'wohnen'];
  const lux = o && luxuryBlock(s, B.block), sum = (f) => mods.reduce((a, k) => a + (IMMO_MODS[k]?.[f] ?? 0), 0);
  const C = cxOf(s, o), K = C ? IMMO_CX[C.kind] : null;
  const quality = Math.max(0, Math.min(100, 30 + sum('q') + (K?.q ?? 0) + (I.cond - 50) * 0.4 + (lux ? 8 : 0)));
  const M = portalMods(s, B.id, o);
  // Ziel-Auslastung (wie viele Mieter das Haus bei dieser Miete und Qualität halten kann); die echte Belegung (fill) folgt langsam
  const nightRef0 = B.price / B.units * 0.006 * (1 + sum('rent') + (K?.rent ?? 0)) * (lux ? 1.2 : 1) / 30 * 2;   // empfohlener Übernachtungspreis je Wohnung
  const night = Math.round(nightRef0 * (M.npf ?? 100) / 100 / 10) * 10;
  const targetF = Math.max(0.05, Math.min(0.98, 0.85 - 0.9 * ((M.npf ?? 100) / 100 - 1) + M.occAdd + (quality - 65) / 220)), targetL = Math.max(0.15, Math.min(1, 0.95 - (rentF > 1 ? 1.3 * (rentF - 1) * (1 - M.tol) : -0.15 * (1 - rentF)) + (quality - 60) / 250 + M.occAdd));
  if (o?.plan) return planStats(s, B, o, { quality, M, nightRef0, night, targetF, targetL, rentF, lux, K, use, sum, I, mods });
  const target = M.ferien ? targetF : targetL;
  const occ = o ? Math.min(target, o.fill ?? target) : target;
  const mix = unitMix(B, o), units = mix.units;
  const work = !!o?.work, rentUnit = B.price / B.units * 0.006;   // Monatsmiete einer normalen Wohnung (1 Spieltag = 1 Monat)
  const rentMonth = rentUnit * (1 + sum('rent') + (K?.rent ?? 0)) * use.mult * rentF * (lux ? 1.2 : 1);
  const extra = work || !o ? 0 : B.price * sum('extra');   // Stellplätze der Tiefgarage
  // Ferienwohnungen: Übernachtungspreis × 30 Nächte × Belegung aus dem Buchungskalender
  const income = work || !o ? 0 : (M.ferien ? night * 30 * mix.weight * occ : rentMonth * mix.weight * occ * M.inc) * (1 - M.loss) + extra;
  const costs = o ? buildingValue(B, o) * 0.0006 * (0.4 + 1.6 * I.care / 100) * M.cost * (mods.includes('solar') ? 0.85 : 1) : 0;
  return { quality: Math.round(quality), occ, target, units, income, costs, profit: income - costs, lux, ferien: M.ferien, rentMonth, extra, mix, night, nightRef: Math.round(nightRef0 / 10) * 10, targetL: target, targetF: target, occL: occ, occF: occ };
}
/** Geplantes Haus: Einnahmen je Einheit (Nutzung, Größe, Ausstattung), gemeinsame Umbauten zählen einmal für das ganze Haus */
function planStats(s, B, o, Y) {
  const { quality, M, nightRef0, night, targetF, targetL, rentF, lux, K, sum, I, mods } = Y;
  const full = !!o.work && o.work.kind !== 'plan';   // andere Baustellen legen das ganze Haus still, Umplanungen nur die betroffenen Einheiten
  const rentUnit = B.price / B.units * 0.006, rentMonth = rentUnit * (1 + sum('rent') + (K?.rent ?? 0)) * rentF * (lux ? 1.2 : 1);
  const X = { targetL, targetF, rentUnit, rentMonth, night, inc: M.inc, loss: M.loss, extraSum: sum('extra') };
  const R = planIncome(s, B, o, X), income = full ? 0 : R.income;
  const costs = buildingValue(B, o) * 0.0006 * (0.4 + 1.6 * I.care / 100) * (1 + 0.6 * R.ferShare) * (mods.includes('solar') ? 0.85 : 1);
  const occ = R.nL + R.nF ? (R.occL * R.nL + R.occF * R.nF) / (R.nL + R.nF) : 0;
  const mix = unitMix(B, o);
  return { quality: Math.round(quality), occ, target: R.nL ? targetL : targetF, targetL, targetF, occL: R.occL, occF: R.occF, units: R.units, income, costs, profit: income - costs, lux, ferien: R.nF > 0, allFer: R.allFer, nL: R.nL, nF: R.nF,
    rentMonth, extra: full ? 0 : R.extra, roofInc: R.roofInc, mix: { ...mix, units: R.units, weight: R.weight }, night, nightRef: Math.round(nightRef0 / 10) * 10, planned: true };
}

/** Übersicht über den ganzen Besitz */
export function immoEstimate(s) {
  const I = immoOf(s); let income = 0, costs = 0, units = 0, occSum = 0, q = 0, n = 0, working = 0;
  const byUse = {};
  for (const [id, o] of Object.entries(I.b)) {
    const B = immoById(id); if (!B) continue;
    const st = buildingStats(s, B, o);
    income += st.income; costs += st.costs; units += st.units; occSum += st.occ * st.units; q += st.quality; n++; if (o.work) working++;
    byUse[o.use] = (byUse[o.use] ?? 0) + 1;
  }
  const zinsen = s.loan * 0.006 + s.debt * 0.015;
  return { income, costs: costs + zinsen, upkeep: costs, zinsen, profit: income - costs - zinsen, units, n, working, byUse, occ: units ? occSum / units : 0, quality: n ? Math.round(q / n) : 0, value: immoValue(s) };
}

// ---------- Aktionen ----------
export function buyBuilding(s, id) {
  const B = immoById(id), I = immoOf(s); if (!B) return { ok: false, why: 'Unbekanntes Haus.' };
  if (I.b[id]) return { ok: false, why: 'Gehört dir schon.' };
  if (s.cash < B.price) return { ok: false, why: `Zu wenig Geld (${B.price.toLocaleString('de-DE')} DH).` };
  pay(s, B.price, 'kaeufe'); I.b[id] = { lv: 0, mods: [], use: 'wohnen', since: s.day, fill: 0.7 }; I.bought++;
  note(s, `${B.street} ${B.nr} gekauft: ${B.units} Wohnungen.`, 'good', 'immobilien');
  return { ok: true };
}
/** Restliche Häuser eines Blocks auf einmal (10 % günstiger) */
export function blockPrice(s, blk) { const I = immoOf(s); return Math.round(blockHouses(blk).filter((B) => !I.b[B.id]).reduce((a, B) => a + B.price, 0) * (1 - BLOCK_DISCOUNT)); }
export function buyBlock(s, blk) {
  const I = immoOf(s), rest = blockHouses(blk).filter((B) => !I.b[B.id]);
  if (!rest.length) return { ok: false, why: 'Der Block gehört dir schon ganz.' };
  const price = blockPrice(s, blk); if (s.cash < price) return { ok: false, why: `Zu wenig Geld (${price.toLocaleString('de-DE')} DH).` };
  pay(s, price, 'kaeufe'); for (const B of rest) I.b[B.id] = { lv: 0, mods: [], use: 'wohnen', since: s.day, fill: 0.7 }; I.bought += rest.length;
  note(s, `Ganzer Block gekauft: ${rest.length} Häuser für ${price.toLocaleString('de-DE')} DH.`, 'good', 'immobilien');
  return { ok: true, n: rest.length };
}
export const modCost = (B, k) => Math.round(B.price * IMMO_MODS[k].cost / 1e4) * 1e4;
/** Warum ein Umbau (noch) nicht geht, oder null */
export function modBlock(B, o, k) {
  const M = IMMO_MODS[k]; if (!M) return 'Unbekannter Umbau.';
  if (hasMod(o, k)) return 'Schon fertig.';
  const miss = (M.need ?? []).filter((n) => !hasMod(o, n)); if (miss.length) return `Braucht erst: ${miss.map((n) => IMMO_MODS[n].name).join(', ')}.`;
  if (B.floors < (M.minFloors ?? (k === 'penthouse' ? 3 : 0))) return `Das Haus ist zu niedrig für ${M.name}.`;
  if (M.use && o?.use !== M.use) return `Nur für ${IMMO_USES[M.use].name}.`;
  return null;
}
export function buildMod(s, id, k) {
  const B = immoById(id), o = own(s, id); if (!B || !o) return { ok: false, why: 'Erst kaufen.' };
  if (o.work) return { ok: false, why: 'Hier wird schon gebaut.' };
  const why = modBlock(B, o, k); if (why) return { ok: false, why };
  const c = modCost(B, k); if (s.cash < c) return { ok: false, why: `Zu wenig Geld (${c.toLocaleString('de-DE')} DH).` };
  pay(s, c, 'kaeufe'); const d = IMMO_MODS[k].days; o.work = { kind: 'mod', to: k, h: d * HOURS, total: d * HOURS };
  return { ok: true };
}
/** Wohnungen eines Hauses einzeln: Etage, Größe, Miete, Mieter */
const TEN = ['Camille', 'Louis', 'Léa', 'Hugo', 'Chloé', 'Jules', 'Manon', 'Arthur', 'Inès', 'Lucas', 'Sarah', 'Nathan', 'Zoé', 'Adam', 'Jade', 'Yanis', 'Lina', 'Rayan', 'Emma', 'Théo'];
const TSN = ['Martin', 'Bernard', 'Dubois', 'Moreau', 'Laurent', 'Simon', 'Michel', 'Lefèvre', 'Garnier', 'Roux', 'Fontaine', 'Chevalier', 'Morel', 'Girard', 'Benali', 'Haddad'];
export function apartments(s, B, o = own(s, B.id)) {
  if (o?.plan) { const st = buildingStats(s, B, o); return planApartments(s, B, o, st, (i) => `${TEN[Math.floor(hash(B.x + i, B.z) * TEN.length)]} ${TSN[Math.floor(hash(B.z + i, B.x) * TSN.length)]}`); }
  const st = buildingStats(s, B, o), area = (B.r[2] - B.r[0]) * (B.r[3] - B.r[1]), mix = st.mix, per = mix.per, list = [], lx = hasMod(o, 'luxus');
  for (let k = 0; k < mix.normal; k++) { const fl = Math.min(1 + Math.floor(k / per), B.floors); list.push({ name: `${lx ? 'Luxusapartment ' : ''}${fl}. Etage ${String.fromCharCode(65 + (k % per))}`, size: Math.round(area * 0.78 / per * (lx ? 1.15 : 1)), rent: Math.round(st.rentMonth * (0.88 + 0.06 * fl) / 10) * 10, kind: 'normal' }); }
  for (let k = 0; k < mix.mais; k++) list.push({ name: `Maisonette ${B.floors - 1}./${B.floors}. Etage ${String.fromCharCode(65 + k)}`, size: Math.round(area * 0.78 / per * 2), rent: Math.round(st.rentMonth * 2.4 / 10) * 10, kind: 'mais' });
  for (let k = 0; k < mix.pent; k++) list.push({ name: `Penthouse ${k ? 'Ost' : 'West'}`, size: Math.round(area * 0.3), rent: Math.round(st.rentMonth * 3 / 10) * 10, kind: 'pent' });
  list.forEach((a) => { a.pent = a.kind === 'pent'; });
  const occ = Math.round(st.occ * list.length);
  list.forEach((a, i) => { a.tenant = i < occ && !o?.work ? `${TEN[Math.floor(hash(B.x + i, B.z) * TEN.length)]} ${TSN[Math.floor(hash(B.z + i, B.x) * TSN.length)]}` : null; });
  return list;
}
/** Suiten eines Luxushotels: Name, Größe, Preis pro Nacht, Gast */
const SUITES = ['Suite Royale', 'Suite Lumière', 'Suite Opéra', 'Suite Montmartre', 'Suite Rivoli', 'Suite Valmont', 'Suite des Arts', 'Suite Jardin'];
export function suites(s, B, o = own(s, B.id)) {
  if (o?.plan || !hasMod(o, 'suiten') || o?.use !== 'hotel') return [];
  const st = buildingStats(s, B, o), n = Math.min(SUITES.length, Math.max(3, Math.round(B.units / 2))), area = (B.r[2] - B.r[0]) * (B.r[3] - B.r[1]);
  return SUITES.slice(0, n).map((name, i) => ({ name, size: Math.round(area * (i ? 0.25 : 0.4)), night: Math.round(st.rentMonth / 30 * (i ? 2.2 : 3.5) / 10) * 10, guest: !o.work && hash(B.x + i, s.day) < st.occ ? `${TEN[Math.floor(hash(i, B.z + s.day) * TEN.length)]} ${TSN[Math.floor(hash(B.x, i + s.day) * TSN.length)]}` : null }));
}

// ---------- Zusammenlegung von Nachbarhäusern ----------
let NB = null;
const touch = (a, b) => { const ox = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), oz = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return (ox > 3 && oz > -0.8 && oz < 0.8) || (oz > 3 && ox > -0.8 && ox < 0.8); };
/** Direkte Nachbarhäuser (Wand an Wand im selben Block) */
export function neighbours(B) {
  if (!NB) { NB = new Map(); const L = immoBuildings(); for (const a of L) NB.set(a.id, L.filter((b) => b !== a && b.block === a.block && touch(a.r, b.r)).map((b) => b.id)); }
  return NB.get(B.id) ?? [];
}
/** Zusammenhängende eigene Nachbarhäuser ab diesem Haus (ohne Baustelle, noch in keinem Komplex), höchstens CX_MAX */
export function cxGroup(s, id) {
  const I = immoOf(s), ok = (k) => I.b[k] && !I.b[k].work && !I.b[k].cx, out = [];
  if (!ok(id)) return out;
  const q = [id], seen = new Set(q);
  while (q.length && out.length < CX_MAX) { const k = q.shift(); out.push(k); for (const n of neighbours(immoById(k))) if (!seen.has(n) && ok(n)) { seen.add(n); q.push(n); } }
  return out;
}
export const cxCost = (ids, kind) => Math.round(ids.reduce((a, k) => a + immoById(k).price, 0) * IMMO_CX[kind].cost / 1e4) * 1e4;
export function buildComplex(s, id, kind) {
  const K = IMMO_CX[kind], I = immoOf(s); if (!K) return { ok: false, why: 'Unbekannt.' };
  const ids = cxGroup(s, id); if (ids.length < 2) return { ok: false, why: 'Dafür brauchst du mindestens ein eigenes Nachbarhaus (Wand an Wand, ohne Baustelle).' };
  const c = cxCost(ids, kind); if (s.cash < c) return { ok: false, why: `Zu wenig Geld (${c.toLocaleString('de-DE')} DH).` };
  pay(s, c, 'kaeufe');
  const cid = `c${++I.ncx}`, names = CX_NAMES[kind];
  I.cx[cid] = { kind, ids, name: names[(I.ncx - 1) % names.length], since: s.day };
  for (const k of ids) I.b[k].work = { kind: 'cx', to: kind, cid, h: K.days * HOURS, total: K.days * HOURS };
  return { ok: true, cid, n: ids.length };
}
/** Haus verlässt seinen Komplex (Verkauf); unter zwei Häusern löst sich der Komplex auf */
function leaveComplex(s, id) {
  const I = immoOf(s), o = I.b[id], cid = o?.cx ?? (o?.work?.kind === 'cx' ? o.work.cid : null), C = cid && I.cx[cid]; if (!C) return;
  C.ids = C.ids.filter((k) => k !== id);
  if (C.ids.length < 2) { for (const k of C.ids) { const m = I.b[k]; if (!m) continue; delete m.cx; if (m.work?.kind === 'cx') m.work = null; if (IMMO_USES[m.use]?.cx) m.use = 'wohnen'; } delete I.cx[cid]; }
}
export function useCost(B) { return Math.round(B.price * USE_COST / 1e4) * 1e4; }
export function setUse(s, id, use) {
  const B = immoById(id), o = own(s, id), U = IMMO_USES[use]; if (!B || !o || !U) return { ok: false, why: 'Erst kaufen.' };
  if (o.work) return { ok: false, why: 'Hier wird schon gebaut.' };
  if (o.use === use) return { ok: false, why: 'Wird schon so genutzt.' };
  if (U.cx || IMMO_USES[o.use]?.cx) return { ok: false, why: 'Gehört zu einer Passage oder Halle – die Nutzung ist fest.' };
  if (o.plan) return { ok: false, why: 'Die Etagen sind einzeln geplant. Ändere die Nutzung unter „Etagen & Wohnungen“ oder setze die Aufteilung zurück.' };
  const miss = U.need.filter((n) => !hasMod(o, n)); if (miss.length) return { ok: false, why: `${U.name} braucht erst: ${miss.map((n) => IMMO_MODS[n].name).join(', ')}.` };
  const c = use === 'wohnen' ? 0 : useCost(B); if (s.cash < c) return { ok: false, why: `Zu wenig Geld (${c.toLocaleString('de-DE')} DH).` };
  if (c) pay(s, c, 'kaeufe');
  o.work = { kind: 'use', to: use, h: USE_DAYS * HOURS, total: USE_DAYS * HOURS };
  return { ok: true };
}
export function sellBuilding(s, id) {
  const B = immoById(id), o = own(s, id); if (!B || !o) return { ok: false, why: 'Gehört dir nicht.' };
  const v = Math.round(buildingValue(B, o) * SELL); gain(s, v, 'sonstiges'); leaveComplex(s, id); delete immoOf(s).b[id];
  note(s, `${B.street} ${B.nr} verkauft für ${v.toLocaleString('de-DE')} DH.`, 'info', 'immobilien');
  return { ok: true, value: v };
}
export function setRent(s, v) { immoOf(s).rent = Math.max(60, Math.min(160, Math.round(v))); }
export function setCare(s, v) { immoOf(s).care = Math.max(0, Math.min(100, Math.round(v))); }

/** Eine Spielstunde in Welt 12 (ersetzt den Plantagen-Betrieb) */
export function immoHour(s) {
  const out = [], I = immoOf(s), e = immoEstimate(s), h = 1 / HOURS;
  if (e.income > 0) { gain(s, e.income * h, 'immobilien'); I.earned += e.income * h; }
  pay(s, e.upkeep * h, 'wartung'); if (e.zinsen) pay(s, e.zinsen * h, 'zinsen');
  // Belegung: Mieter ziehen langsam von selbst ein (Mundpropaganda), zu teure oder schlechte Häuser verlieren Mieter
  for (const [id, o] of Object.entries(I.b)) {
    if ((o.work && o.work.kind !== 'plan') || (s.portal?.ferien?.[id] && !o.plan)) continue;   // Ferienwohnungen: Belegung kommt aus dem Buchungskalender
    const B = immoById(id); if (!B) continue;
    const st = buildingStats(s, B, o); if (st.planned && !st.nL) continue;
    const f = o.fill ?? st.targetL;
    o.fill = f > st.targetL ? f - (f - st.targetL) * 0.04 : f + (st.targetL - f) * 0.008;
  }
  portalHour(s); festHour(s);
  for (const [id, o] of Object.entries(I.b)) {
    if (!o.work) continue;
    if (--o.work.h > 0) continue;
    const B = immoById(id), w = o.work; o.work = null;
    if (w.kind === 'mod') { o.mods = [...(o.mods ?? []), w.to]; o.lv = levelOf(o); syncPlan(s, B, o); out.push(note(s, `${B.street} ${B.nr}: ${IMMO_MODS[w.to].name} fertig.`, 'good', 'immobilien')); }
    else if (w.kind === 'plan') { finishPlan(s, id, o, w); out.push(note(s, `${o.pname ?? `${B.street} ${B.nr}`}: Umbau fertig – ${w.units.length} ${w.units.length === 1 ? 'Einheit' : 'Einheiten'} neu.`, 'good', 'immobilien')); }
    else if (w.kind === 'cx') { const C = I.cx[w.cid]; if (!C) continue; o.cx = w.cid; if (IMMO_CX[C.kind].use) o.use = IMMO_CX[C.kind].use; if (C.ids[0] === id) out.push(note(s, `${C.name} eröffnet (${IMMO_CX[C.kind].name} aus ${C.ids.length} Häusern).`, 'good', 'immobilien')); }
    else { o.use = w.to; out.push(note(s, `${B.street} ${B.nr}: ${IMMO_USES[o.use].name} eröffnet.`, 'good', 'immobilien')); }
  }
  s.hour++;
  if (s.hour >= HOURS) {
    s.hour = 0;
    I.cond = Math.max(0, Math.min(100, I.cond + ((30 + 0.7 * I.care) - I.cond) * 0.15));   // Zustand folgt dem Instandhaltungsbudget
    if (s.cash < 0) { s.debt += -s.cash; s.cash = 0; }
    const inc = Object.values(s.today.income).reduce((a, b) => a + b, 0), exp = Object.values(s.today.exp).reduce((a, b) => a + b, 0);
    s.history.push({ day: s.day, income: Math.round(inc), expenses: Math.round(exp), profit: Math.round(inc - exp), cash: Math.round(s.cash), worth: Math.round(s.cash + immoValue(s) - s.loan - s.debt), d: s.today });
    if (s.history.length > 30) s.history.shift();
    out.push(note(s, `Tag ${s.day}: ${inc - exp >= 0 ? '+' : '−'}${Math.round(Math.abs(inc - exp)).toLocaleString('de-DE')} DH · ${e.n} Häuser · ${Math.round(e.occ * 100)} % vermietet`, 'day', 'finanzen'));
    s.today = emptyDay();
    s.day++;
  }
  return out;
}

/** Start in Welt 12: keine Plantage mehr */
export function startImmo(s) {
  s.fields = []; s.workers = []; s.inventory = 0; s.plots = {}; s.lagen = []; s.sliders.reserve = 0; s.attention = 0;
  immoOf(s);
  return s;
}
