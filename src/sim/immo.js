// Welt 12 „A New Life“: Immobilien-Tycoon in Saint-Valéry. Einfach gehalten:
// Häuser kaufen → Umbauten als Bausteine (Fassade, Balkone, Aufzug, Penthouse …, sichtbar) → vermieten. Zwei Regler (Miethöhe, Instandhaltung) gelten für alle Häuser.
// Nutzung pro Haus: Wohnen, Büros & Läden, Restaurant, Hotel, Nachtclub. Ganzer Block im Besitz + Ausbau → Luxusviertel.
// Keine Ereignisse, keine Bürokratie: Einnahmen und Kosten laufen stündlich, Bauarbeiten dauern ein paar Tage.
import { parisCityHouses, parisBlocks, parisStreet, ETOILE, PARIS_LANDMARKS, RIVER } from '../world/paris.js';
import { footprint } from '../world/parisroof.js';
import { ALL_RECTS, HOURS } from './data.js';
import { note, pay, gain, emptyDay } from './economy.js';
import { portalMods, portalHour } from './portal.js';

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
};
export const MOD_ORDER = Object.keys(IMMO_MODS);
const LV_MODS = [[], ['fassade'], ['fassade', 'balkone', 'aufzug'], ['fassade', 'balkone', 'aufzug', 'dach'], ['fassade', 'balkone', 'aufzug', 'dach', 'penthouse'], MOD_ORDER.filter((k) => k !== 'solar' && k !== 'hof')];
export const hasMod = (o, k) => !!o?.mods?.includes(k);
export const levelOf = (o) => Math.min(5, Math.round((o?.mods?.length ?? 0) / 2));
/** Nutzungen: Mietfaktor, nötige Umbauten */
export const IMMO_USES = {
  wohnen:     { name: 'Wohnungen', mult: 1, need: [], text: 'Mietwohnungen für Familien und Paare.' },
  gewerbe:    { name: 'Büros & Läden', mult: 1.15, need: ['fassade'], text: 'Läden im Erdgeschoss, Büros darüber.' },
  restaurant: { name: 'Restaurant', mult: 1.5, need: ['fassade'], text: 'Restaurant mit Terrasse auf dem Gehweg.' },
  hotel:      { name: 'Hotel', mult: 1.8, need: ['fassade', 'aufzug', 'lobby'], text: 'Boutique-Hotel mit Vordach, Fahnen und Leuchtschild.' },
  club:       { name: 'Nachtclub', mult: 2.1, need: ['fassade', 'licht'], text: 'Club mit Neonfassade – voll ab dem Abend.' },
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
  return s.immo;
}
const own = (s, id) => immoOf(s).b[id] ?? null;
export const buildingValue = (B, o) => Math.round(B.price * (1 + 0.8 * (o?.mods ?? []).reduce((a, k) => a + (IMMO_MODS[k]?.cost ?? 0), 0)) * (o && o.use !== 'wohnen' ? 1.1 : 1));
export const immoValue = (s) => (s.immo ? Object.entries(s.immo.b).reduce((a, [id, o]) => { const B = immoById(id); return a + (B ? buildingValue(B, o) : 0); }, 0) : 0);

/** Ist der Block komplett im Besitz und im Schnitt mindestens Stufe 3? */
export function luxuryBlock(s, blk) {
  const H = blockHouses(blk); if (!H.length) return false;
  const I = immoOf(s); if (!H.every((B) => I.b[B.id])) return false;
  return H.reduce((a, B) => a + (I.b[B.id].mods?.length ?? 0), 0) / H.length >= 4;
}

/** Wohnqualität (0–100), Auslastung (0–1), Einnahmen und Kosten pro Tag eines Hauses */
export function buildingStats(s, B, o = own(s, B.id)) {
  const I = immoOf(s), rentF = I.rent / 100, mods = o?.mods ?? [], use = IMMO_USES[o?.use ?? 'wohnen'];
  const lux = o && luxuryBlock(s, B.block), sum = (f) => mods.reduce((a, k) => a + (IMMO_MODS[k]?.[f] ?? 0), 0);
  const quality = Math.max(0, Math.min(100, 30 + sum('q') + (I.cond - 50) * 0.4 + (lux ? 8 : 0)));
  const M = portalMods(s, B.id, o);
  // Ziel-Auslastung (wie viele Mieter das Haus bei dieser Miete und Qualität halten kann); die echte Belegung (fill) folgt langsam
  const target = M.ferien ? Math.max(0.2, Math.min(1, 0.5 + quality / 220 + M.occAdd)) : Math.max(0.15, Math.min(1, 0.95 - (rentF > 1 ? 1.3 * (rentF - 1) * (1 - M.tol) : -0.15 * (1 - rentF)) + (quality - 60) / 250 + M.occAdd));
  const occ = o ? Math.min(target, o.fill ?? target) : target;
  const pent = mods.includes('penthouse') ? 2 : 0, units = B.units + pent;
  const work = !!o?.work, rentUnit = B.price / B.units * 0.006;   // Monatsmiete einer normalen Wohnung (1 Spieltag = 1 Monat)
  const rentMonth = rentUnit * (1 + sum('rent')) * use.mult * rentF * (lux ? 1.2 : 1);
  const income = work || !o ? 0 : rentMonth * (B.units + pent * 3) * occ * M.inc * (1 - M.loss);
  const costs = o ? buildingValue(B, o) * 0.0006 * (0.4 + 1.6 * I.care / 100) * M.cost * (mods.includes('solar') ? 0.85 : 1) : 0;
  return { quality: Math.round(quality), occ, target, units, income, costs, profit: income - costs, lux, ferien: M.ferien, rentMonth };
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
  if (k === 'penthouse' && B.floors < 3) return 'Das Haus ist zu niedrig für ein Penthouse.';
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
  const st = buildingStats(s, B, o), area = (B.r[2] - B.r[0]) * (B.r[3] - B.r[1]), per = Math.max(1, Math.round(B.units / B.floors)), list = [];
  for (let k = 0; k < B.units; k++) { const fl = 1 + Math.floor(k / per); list.push({ name: `${Math.min(fl, B.floors)}. Etage ${String.fromCharCode(65 + (k % per))}`, size: Math.round(area * 0.78 / per), rent: Math.round(st.rentMonth * (0.88 + 0.06 * Math.min(fl, B.floors)) / 10) * 10, pent: false }); }
  if (hasMod(o, 'penthouse')) for (let k = 0; k < 2; k++) list.push({ name: `Penthouse ${k ? 'Ost' : 'West'}`, size: Math.round(area * 0.3), rent: Math.round(st.rentMonth * 3 / 10) * 10, pent: true });
  const occ = Math.round(st.occ * list.length);
  list.forEach((a, i) => { a.tenant = i < occ && !o?.work ? `${TEN[Math.floor(hash(B.x + i, B.z) * TEN.length)]} ${TSN[Math.floor(hash(B.z + i, B.x) * TSN.length)]}` : null; });
  return list;
}
export function useCost(B) { return Math.round(B.price * USE_COST / 1e4) * 1e4; }
export function setUse(s, id, use) {
  const B = immoById(id), o = own(s, id), U = IMMO_USES[use]; if (!B || !o || !U) return { ok: false, why: 'Erst kaufen.' };
  if (o.work) return { ok: false, why: 'Hier wird schon gebaut.' };
  if (o.use === use) return { ok: false, why: 'Wird schon so genutzt.' };
  const miss = U.need.filter((n) => !hasMod(o, n)); if (miss.length) return { ok: false, why: `${U.name} braucht erst: ${miss.map((n) => IMMO_MODS[n].name).join(', ')}.` };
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
    if (w.kind === 'mod') { o.mods = [...(o.mods ?? []), w.to]; o.lv = levelOf(o); out.push(note(s, `${B.street} ${B.nr}: ${IMMO_MODS[w.to].name} fertig.`, 'good', 'immobilien')); }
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
