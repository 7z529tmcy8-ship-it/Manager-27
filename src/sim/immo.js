// Welt 12 „A New Life“: Immobilien-Tycoon in Saint-Valéry. Einfach gehalten:
// Häuser kaufen → renovieren (6 Stufen, sichtbar) → vermieten. Zwei Regler (Miethöhe, Instandhaltung) gelten für alle Häuser.
// Nutzung pro Haus: Wohnen, Büros & Läden, Restaurant, Hotel, Nachtclub. Ganzer Block im Besitz + Ausbau → Luxusviertel.
// Keine Ereignisse, keine Bürokratie: Einnahmen und Kosten laufen stündlich, Bauarbeiten dauern ein paar Tage.
import { parisCityHouses, parisBlocks, parisStreet, ETOILE, PARIS_LANDMARKS, RIVER } from '../world/paris.js';
import { footprint } from '../world/parisroof.js';
import { ALL_RECTS, HOURS } from './data.js';
import { note, pay, gain, emptyDay } from './economy.js';
import { portalMods, portalHour } from './portal.js';

export const IMMO_WORLD = 11;
export const isImmo = (s) => (s?.world ?? 0) === IMMO_WORLD;

/** Ausbaustufen: Mietfaktor, Kosten (Anteil am Kaufpreis), Bauzeit in Tagen */
export const IMMO_LEVELS = [
  { name: 'Altbau', mult: 0.8, text: 'So gekauft, wie es ist: graue Fassade, alte Fenster.' },
  { name: 'Renoviert', mult: 1.0, cost: 0.15, days: 3, text: 'Fassade gereinigt, neue Fenster, Blumenkästen.' },
  { name: 'Modernisiert', mult: 1.25, cost: 0.25, days: 4, text: 'Schmiedeeiserne Balkone auf allen Etagen, Aufzug, neue Bäder.' },
  { name: 'Dachterrasse', mult: 1.5, cost: 0.4, days: 5, text: 'Begrünte Dachterrasse mit Pergola für alle Mieter.' },
  { name: 'Penthouse', mult: 1.85, cost: 0.6, days: 6, text: 'Gläsernes Penthouse auf dem Dach – mehr Wohnfläche, beste Aussicht.' },
  { name: 'Luxus', mult: 2.3, cost: 0.9, days: 7, text: 'Goldene Gesimse, Concierge, Fassadenbeleuchtung, Dachpool.' },
];
/** Nutzungen: Mietfaktor, nötige Ausbaustufe */
export const IMMO_USES = {
  wohnen:     { name: 'Wohnungen', mult: 1, min: 0, text: 'Mietwohnungen für Familien und Paare.' },
  gewerbe:    { name: 'Büros & Läden', mult: 1.15, min: 1, text: 'Läden im Erdgeschoss, Büros darüber.' },
  restaurant: { name: 'Restaurant', mult: 1.5, min: 2, text: 'Restaurant mit Terrasse auf dem Gehweg.' },
  hotel:      { name: 'Hotel', mult: 1.8, min: 3, text: 'Boutique-Hotel mit Vordach, Fahnen und Leuchtschild.' },
  club:       { name: 'Nachtclub', mult: 2.1, min: 3, text: 'Club mit Neonfassade – voll ab dem Abend.' },
};
/** Bauablauf: Gerüst aufbauen (erste 15 %), Bauarbeiten, Gerüst abbauen (letzte 20 %) – stage 0–9 für die Darstellung */
export function workPhase(o) {
  const w = o?.work; if (!w) return null;
  const p = Math.max(0, Math.min(1, 1 - w.h / w.total));
  const phase = p < 0.15 ? 'aufbau' : p < 0.8 ? 'arbeit' : 'abbau';
  return { p, phase, stage: Math.min(9, Math.floor(p * 10)), name: { aufbau: 'Gerüst wird aufgebaut', arbeit: w.kind === 'lv' ? 'Handwerker bei der Arbeit' : 'Umbau läuft', abbau: 'Gerüst wird abgebaut' }[phase] };
}
export const USE_COST = 0.2, USE_DAYS = 3, UNIT_PRICE = 1.2e7, BLOCK_DISCOUNT = 0.1, SELL = 0.85;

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
  return s.immo;
}
const own = (s, id) => immoOf(s).b[id] ?? null;
export const buildingValue = (B, o) => Math.round(B.price * (1 + 0.3 * (o?.lv ?? 0)) * (o && o.use !== 'wohnen' ? 1.1 : 1));
export const immoValue = (s) => (s.immo ? Object.entries(s.immo.b).reduce((a, [id, o]) => { const B = immoById(id); return a + (B ? buildingValue(B, o) : 0); }, 0) : 0);

/** Ist der Block komplett im Besitz und im Schnitt mindestens Stufe 3? */
export function luxuryBlock(s, blk) {
  const H = blockHouses(blk); if (!H.length) return false;
  const I = immoOf(s); if (!H.every((B) => I.b[B.id])) return false;
  return H.reduce((a, B) => a + I.b[B.id].lv, 0) / H.length >= 3;
}

/** Wohnqualität (0–100), Auslastung (0–1), Einnahmen und Kosten pro Tag eines Hauses */
export function buildingStats(s, B, o = own(s, B.id)) {
  const I = immoOf(s), rentF = I.rent / 100, lv = o?.lv ?? 0, use = IMMO_USES[o?.use ?? 'wohnen'];
  const lux = o && luxuryBlock(s, B.block);
  const quality = Math.max(0, Math.min(100, 35 + lv * 11 + (I.cond - 50) * 0.4 + (lux ? 8 : 0)));
  const M = portalMods(s, B.id, o);
  // Ziel-Auslastung (wie viele Mieter das Haus bei dieser Miete und Qualität halten kann); die echte Belegung (fill) folgt langsam
  const target = M.ferien ? Math.max(0.2, Math.min(1, 0.5 + quality / 220 + M.occAdd)) : Math.max(0.15, Math.min(1, 0.95 - (rentF > 1 ? 1.3 * (rentF - 1) * (1 - M.tol) : -0.15 * (1 - rentF)) + (quality - 60) / 250 + M.occAdd));
  const occ = o ? Math.min(target, o.fill ?? target) : target;
  const units = Math.round(B.units * (lv >= 4 ? 1.15 : 1));
  const work = !!o?.work;
  const income = work || !o ? 0 : units * B.price / B.units * 0.01 * IMMO_LEVELS[lv].mult * use.mult * rentF * occ * (lux ? 1.2 : 1) * M.inc * (1 - M.loss);
  const costs = o ? buildingValue(B, o) * 0.0012 * (0.4 + 1.6 * I.care / 100) * M.cost : 0;
  return { quality: Math.round(quality), occ, target, units, income, costs, profit: income - costs, lux, ferien: M.ferien };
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
  pay(s, B.price, 'kaeufe'); I.b[id] = { lv: 0, use: 'wohnen', since: s.day, fill: 0.7 }; I.bought++;
  note(s, `${B.street} ${B.nr} gekauft: ${B.units} Wohnungen.`, 'good', 'immobilien');
  return { ok: true };
}
/** Restliche Häuser eines Blocks auf einmal (10 % günstiger) */
export function blockPrice(s, blk) { const I = immoOf(s); return Math.round(blockHouses(blk).filter((B) => !I.b[B.id]).reduce((a, B) => a + B.price, 0) * (1 - BLOCK_DISCOUNT)); }
export function buyBlock(s, blk) {
  const I = immoOf(s), rest = blockHouses(blk).filter((B) => !I.b[B.id]);
  if (!rest.length) return { ok: false, why: 'Der Block gehört dir schon ganz.' };
  const price = blockPrice(s, blk); if (s.cash < price) return { ok: false, why: `Zu wenig Geld (${price.toLocaleString('de-DE')} DH).` };
  pay(s, price, 'kaeufe'); for (const B of rest) I.b[B.id] = { lv: 0, use: 'wohnen', since: s.day, fill: 0.7 }; I.bought += rest.length;
  note(s, `Ganzer Block gekauft: ${rest.length} Häuser für ${price.toLocaleString('de-DE')} DH.`, 'good', 'immobilien');
  return { ok: true, n: rest.length };
}
export function renoCost(B, o) { const L = IMMO_LEVELS[(o?.lv ?? 0) + 1]; return L ? Math.round(B.price * L.cost / 1e4) * 1e4 : null; }
export function renovate(s, id) {
  const B = immoById(id), o = own(s, id); if (!B || !o) return { ok: false, why: 'Erst kaufen.' };
  if (o.work) return { ok: false, why: 'Hier wird schon gebaut.' };
  const L = IMMO_LEVELS[o.lv + 1]; if (!L) return { ok: false, why: 'Schon auf der höchsten Stufe.' };
  const c = renoCost(B, o); if (s.cash < c) return { ok: false, why: `Zu wenig Geld (${c.toLocaleString('de-DE')} DH).` };
  pay(s, c, 'kaeufe'); o.work = { kind: 'lv', to: o.lv + 1, h: L.days * HOURS, total: L.days * HOURS };
  return { ok: true };
}
export function useCost(B) { return Math.round(B.price * USE_COST / 1e4) * 1e4; }
export function setUse(s, id, use) {
  const B = immoById(id), o = own(s, id), U = IMMO_USES[use]; if (!B || !o || !U) return { ok: false, why: 'Erst kaufen.' };
  if (o.work) return { ok: false, why: 'Hier wird schon gebaut.' };
  if (o.use === use) return { ok: false, why: 'Wird schon so genutzt.' };
  if (o.lv < U.min) return { ok: false, why: `${U.name} braucht mindestens Stufe ${U.min} (${IMMO_LEVELS[U.min].name}).` };
  const c = use === 'wohnen' ? 0 : useCost(B); if (s.cash < c) return { ok: false, why: `Zu wenig Geld (${c.toLocaleString('de-DE')} DH).` };
  if (c) pay(s, c, 'kaeufe');
  o.work = { kind: 'use', to: use, h: USE_DAYS * HOURS, total: USE_DAYS * HOURS };
  return { ok: true };
}
export function sellBuilding(s, id) {
  const B = immoById(id), o = own(s, id); if (!B || !o) return { ok: false, why: 'Gehört dir nicht.' };
  const v = Math.round(buildingValue(B, o) * SELL); gain(s, v, 'sonstiges'); delete immoOf(s).b[id];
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
    if (o.work) continue;
    const B = immoById(id); if (!B) continue;
    const st = buildingStats(s, B, o), f = o.fill ?? st.target;
    o.fill = f > st.target ? f - (f - st.target) * 0.04 : st.ferien ? st.target : f + (st.target - f) * 0.008;
  }
  portalHour(s);
  for (const [id, o] of Object.entries(I.b)) {
    if (!o.work) continue;
    if (--o.work.h > 0) continue;
    const B = immoById(id), w = o.work; o.work = null;
    if (w.kind === 'lv') { o.lv = w.to; out.push(note(s, `${B.street} ${B.nr}: ${IMMO_LEVELS[o.lv].name} fertig.`, 'good', 'immobilien')); }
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
