// Wirtschafts-Simulation (rein, ohne Anzeige). Ein Schritt = eine Spielstunde.
// Regler wirken sofort auf die Schätzung (estimate), der echte Zustand bewegt sich aber nur langsam dorthin.

import { HOURS, FIELD_SLOTS, CYCLE_DAYS, YIELD_PER_FIELD, BASE_PRICE, UPGRADES, PROPERTIES, FIRST_NAMES, LAST_INITIALS, ROLES, fieldCost, STRAINS, START_STRAINS, strainOf, setCustom, RARITY, LAND, LAND_ORDER, fieldRects, maxFields, GREENHOUSE, GH_BASE, EXTRAS, ARMS, GUARD, guardMax, protection, armsAttn, PLOTS, PLOT_TYPES, CLUB, CLUB_LEVELS, CLUB_WALL, CLUB_NEON, MARINA_LEVELS, WORLDS, allowedLevel, worldFor, worldLabel, FLEET_LEVELS, PORT_LEVELS, PORT_WORLD, CANOPY_LEVELS, CANOPY_WORLD, GARDEN, VZ_LEVELS, vzCost, HASH_LINES, BRAND_LEVELS, BRAND_SYMBOLS, BRAND_COLORS, RES, RES_STYLES, RES_COLORS, RES_PARTS, RES_CARS, CAR_COLORS, prestige, rivalOf, MEX_WORLD, worldOf, RIVER_WORLD, RAIL_WORLD, portLevels, portName, HAC_LEVELS, HAC_PARTS, HAC_COLORS , localOf, THAI_WORLD, TRUCK_WORLD, TERRA_WORLD, GP, GP_COLORS, PARIS_WORLD, CONCERT_LEVELS, gpIncome, upFor, plotTypesFor } from './data.js';
import { isImmo, immoValue, immoHour, startImmo, IMMO_WORLD, IMMO_START } from './immo.js';

export const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));

/** Zufall mit gespeichertem Zustand (Spielstand bleibt reproduzierbar) */
export function rand(s) {
  s.rng = (s.rng + 0x6D2B79F5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), 1 | t);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const emptyDay = () => ({ income: { verkauf: 0, online: 0, immobilien: 0, sonstiges: 0 }, exp: { loehne: 0, qualitaet: 0, wartung: 0, automation: 0, betrieb: 0, zinsen: 0, ereignisse: 0 }, invest: { ausbau: 0, kaeufe: 0 }, soldKg: 0, harvestKg: 0 });

export function newGame(seed = (Date.now() % 1e9) | 0) {
  const s = {
    v: 1, wv: 1, world: 0, archive: [], seed, rng: seed | 0, day: 1, hour: 7,
    cash: 30000, loan: 0, debt: 0, overLimitDays: 0,
    sliders: { lohn: 50, personal: 50, qualitaet: 40, wartung: 45, automation: 10, ausbau: 15, reserve: 15, risiko: 30 },
    fields: [{ stage: 0.35, strain: 'beldia' }, { stage: 0.72, strain: 'beldia' }],
    inventory: 60, invMult: 0.9, strains: [...START_STRAINS],
    company: '', player: null, goal: 0, custom: [], land: [], ext: [], hashLines: [], brand: { level: 0, sym: 'stern', col: 0 }, plots: {}, marina: { level: 0 }, fleet: { level: 0, trips: 0, caught: 0 }, port: { level: 0, trips: 0, kg: 0, dh: 0 }, canopy: { level: 0 }, club: { owned: false, level: 0, name: 'Club Taziri', wall: 0, neon: 0, pool: false }, res: { owned: false, style: 'palast', parts: [], cars: [], colors: { ...RES_STYLES.palast.colors } }, sec: { guards: [], arms: {}, nid: 1 },
    quality: 45, equipment: 68, satisfaction: 58, reputation: 32, attention: 12,
    upgrades: { lager: 0, bewaesserung: 0, trockner: 0, werkstatt: 0, unterkunft: 0, sicherung: 0, anwesen: 0, presse: 0, brunnen: 0, solar: 0, fuhrpark: 0, ernte: 0, sprinkler: 0 },
    workers: [], nextWorkerId: 1,
    properties: {},
    market: { price: BASE_PRICE, demand: 0.66, trend: 0 },
    fund: 0, mods: [], flags: {}, halted: 0,
    today: emptyDay(), history: [],
    eventCd: 30, event: null, log: [], bankrupt: false,
    stats: { harvests: 0, soldKg: 0, events: 0 }, lagen: [], nid: 0, readId: 0,
  };
  for (let i = 0; i < 4; i++) hireWorker(s, true);
  setCustom(s.custom);
  return s;
}

export const absHour = (s) => s.day * HOURS + s.hour;
export const lvl = (s, key) => UPGRADES[key].levels[s.upgrades[key]];
/** Summe eines Effekts aller gekauften Extras */
export const ext = (s, k) => (s.ext ?? []).reduce((a, id) => a + (EXTRAS[id]?.fx[k] ?? 0), 0);
/** Hasch-Linien: zusätzlicher Bonus auf den Wert gepresster Ernte */
export const hashPress = (s) => ((s.upgrades.presse ?? 0) ? (s.hashLines ?? []).reduce((a, id) => a + (HASH_LINES[id]?.press ?? 0), 0) : 0);
/** Marke: Preisaufschlag */
export const brandPrice = (s) => BRAND_LEVELS[s.brand?.level ?? 0]?.price ?? 0;
/** Sprinkler wirken nur auf offenen Feldern (nicht unter Folie, Glas oder Halle) */
const sprinklerGrow = (s, f) => ((f?.gh ?? 0) >= 1 && (f?.gh ?? 0) <= 3 ? 0 : lvl(s, 'sprinkler').grow);
export function buyHashLine(s, id) {
  const h = HASH_LINES[id];
  if (!h) return { ok: false };
  s.hashLines ??= [];
  if (s.hashLines.includes(id)) return { ok: false, why: 'Linie läuft schon.' };
  if ((s.upgrades.presse ?? 0) < h.need) return { ok: false, why: `Braucht Haschpresse Stufe ${h.need}.` };
  if (freeCash(s) < h.cost) return { ok: false, why: `Zu wenig freies Geld (${h.cost.toLocaleString('de-DE')} DH).` };
  pay(s, h.cost, 'ausbau');
  s.hashLines.push(id);
  note(s, `Manufaktur: Linie „${h.name}“ läuft an.`, 'good');
  return { ok: true };
}
export function buyBrand(s) {
  s.brand ??= { level: 0, sym: 'stern', col: 0 };
  const next = BRAND_LEVELS[s.brand.level + 1];
  if (!next) return { ok: false, why: 'Höchste Stufe erreicht.' };
  { const g = gate(s, BRAND_LEVELS.length - 1, s.brand.level + 1); if (g) return g; }
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'ausbau');
  s.brand.level++;
  note(s, `Eigene Marke: ${next.name}.`, 'good');
  return { ok: true };
}
export function setBrand(s, sym, col) {
  s.brand ??= { level: 0, sym: 'stern', col: 0 };
  if (sym != null && BRAND_SYMBOLS[sym]) s.brand.sym = sym;
  if (col != null && BRAND_COLORS[col]) s.brand.col = col;
  return { ok: true };
}
/** Welt-Grenze: Stufe lvl von len erlaubt? Sonst Grund */
export function gate(s, len, lvl) {
  if (lvl > 20 && worldOf(s).cap < 25) return { ok: false, locked: true, why: `Erst in ${worldLabel(worldFor(len, lvl))}.` };
  if (lvl > 25 && worldOf(s).cap < 30) return { ok: false, locked: true, why: `Erst in ${worldLabel(worldFor(len, lvl))}.` };
  if (lvl > 30 && worldOf(s).cap < 35) return { ok: false, locked: true, why: `Erst in ${worldLabel(worldFor(len, lvl))}.` };
  if (lvl <= allowedLevel(s, len)) return null;
  return { ok: false, locked: true, why: `Erst in ${worldLabel(worldFor(len, lvl))}.` };
}
/** In San Delgado (Welt 8) gibt es keine Residenz, keinen Club und keine Marina */
/** Terra Grande: Marina und Schmuggel-Bucht kommen erst mit dem Yachthafen der Luxusinsel (Phase 3) */
export const notInTerra = (s, what) => ((s.world ?? 0) === TERRA_WORLD ? { ok: false, why: `${what} kommt in Terra Grande später an die Küste (Luxusinsel und Frachthafen).` } : null);
export const notInCity = (s, what) => ((s.world ?? 0) === MEX_WORLD ? { ok: false, why: `${what} gibt es in San Delgado nicht.` }
  : (s.world ?? 0) === PARIS_WORLD && what !== 'Den Nachtclub' ? { ok: false, why: `${what} gibt es in Saint-Valéry nicht – hier gibt es das Dachkonzert.` } : null);
export function needWorld(s, w) { return (s.world ?? 0) >= w ? null : { ok: false, locked: true, why: `Erst in ${worldLabel(w)}.` }; }
/** In die nächste Welt ziehen: kostet viel Geld, neue Farm mit 10 % vom Vermögen als Startgeld */
/** Welt 11 (Saint-Valéry) ist ein Bonus: aus Terra Grande kann man direkt nach Welt 12 springen */
export const canSkipTo = (s, w) => (s.world ?? 0) === TERRA_WORLD && w === IMMO_WORLD;
export function advanceWorld(s, target) {
  const w = target != null && canSkipTo(s, target) ? target : (s.world ?? 0) + 1, W = WORLDS[w];
  if (!W) return { ok: false, why: 'Das ist schon die letzte Welt.' };
  if (freeCash(s) < W.cost) return { ok: false, why: `Zu wenig freies Geld (${W.cost.toLocaleString('de-DE')} DH).` };
  pay(s, W.cost, 'kaeufe');
  const worth = netWorth(s), n = newGame();
  n.world = w; n.map = W.theme; n.cash = Math.max(n.cash, Math.round(worth * 0.1));
  if (w === IMMO_WORLD) { startImmo(n); n.cash = IMMO_START; }   // Welt 12: neues Leben als Immobilienunternehmer, festes Startgeld
  n.company = s.company; n.player = s.player;   // eigene Sorten bleiben in der alten Welt – die neue fängt bei null an
  n.archive = [...(s.archive ?? []), { world: s.world ?? 0, worth, day: s.day, playSec: Math.round(s.playSec ?? 0) }];
  n.playPrev = (s.playPrev ?? 0) + (s.playSec ?? 0);   // Spielzeit der früheren Welten
  return { ok: true, next: n, start: n.cash };
}
/** Entwickler-Code: direkt in Welt 12 einsteigen (frischer Immobilien-Start, Firma und Name bleiben) */
export function jumpToImmo(s) {
  const n = newGame(); n.world = IMMO_WORLD; n.map = WORLDS[IMMO_WORLD].theme; startImmo(n); n.cash = IMMO_START;
  n.company = s.company; n.player = s.player; n.archive = s.archive ?? []; n.playPrev = (s.playPrev ?? 0) + (s.playSec ?? 0);
  return n;
}
/** Welt 12 von vorn: frisches Immobilienleben mit Startgeld, Firma, Name und frühere Welten bleiben */
export function restartImmo(s) {
  if ((s.world ?? 0) !== IMMO_WORLD) return { ok: false, why: 'Neustart gibt es nur in Welt 12.' };
  return { ok: true, next: jumpToImmo(s) };
}
export const storageCap = (s) => Math.round(lvl(s, 'lager').cap * (1 + ext(s, 'cap')) + plotSum(s, 'lager', (L, p) => L.cap * (1 + (p.bonus.lager ?? 0))));
// ---------- Außengelände ----------
/** Summe über gebaute Außengelände eines Typs */
export function plotSum(s, type, f) {
  let t = 0;
  for (const [id, o] of Object.entries(s.plots ?? {})) if (o.type === type && o.level > 0) t += f(PLOT_TYPES[type].levels[o.level - 1], PLOTS[id], o);
  return t;
}
const plotPrice = (s) => Object.entries(s.plots ?? {}).reduce((a, [id, o]) => a + (o.type ? (PLOTS[id].bonus.price ?? 0) : 0), 0);
/** Tagesertrag einer Außenfarm in kg */
export function plotFarmKg(s, id) {
  const o = s.plots?.[id]; if (!o || o.type !== 'farm' || !o.level) return 0;
  const st = strainOf(o.strain ?? 'beldia'), L = PLOT_TYPES.farm.levels[o.level - 1];
  return L.fields * YIELD_PER_FIELD * st.yield * (0.85 + s.quality / 100 * 0.3) / (CYCLE_DAYS * st.growth) * 0.9 * (1 + (PLOTS[id].bonus.yield ?? 0));
}
export function buyPlot(s, id) {
  const p = PLOTS[id]; s.plots ??= {};
  if (!p || s.plots[id]) return { ok: false };
  { const g = gate(s, Object.keys(PLOTS).length, Object.keys(s.plots).length + 1); if (g) return g; }
  if (freeCash(s) < p.cost) return { ok: false, why: `Zu wenig freies Geld (${p.cost.toLocaleString('de-DE')} DH).` };
  pay(s, p.cost, 'kaeufe');
  s.plots[id] = { type: null, level: 0, strain: 'beldia', since: s.day };
  note(s, `${p.name} gekauft. Die Straße dorthin ist gebaut – jetzt entscheiden, was entsteht.`, 'good');
  return { ok: true };
}
export function buildPlot(s, id, type) {
  const o = s.plots?.[id], T = PLOT_TYPES[type ?? o?.type];
  if (!o || !T) return { ok: false };
  if (o.type && type && o.type !== type) return { ok: false, why: 'Hier steht schon etwas anderes.' };
  const next = T.levels[o.level];
  if (!next) return { ok: false, why: 'Höchste Stufe erreicht.' };
  { const g = gate(s, T.levels.length, o.level + 1); if (g) return g; }
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'kaeufe');
  o.type = type ?? o.type; o.level++;
  note(s, `${PLOTS[id].name}: ${plotTypesFor(s)[o.type].name} ${o.level > 1 ? `auf Stufe ${o.level} ausgebaut` : 'gebaut'}.`, 'good');
  return { ok: true };
}
// ---------- Residenz ----------
const resOf = (s) => (s.res ??= { owned: false, style: 'palast', parts: [], cars: [], colors: { ...RES_STYLES.palast.colors } });
export function buyResidenz(s) {
  const r = resOf(s);
  if (r.owned) return { ok: false };
  { const g = notInCity(s, 'Die Residenz') ?? ((s.world ?? 0) === THAI_WORLD ? { ok: false, why: 'Auf Koh Sawan baust du statt der Residenz den Jade Palace auf der Luxusinsel.' } : null) ?? needWorld(s, 1); if (g) return g; }
  if (freeCash(s) < RES.cost) return { ok: false, why: `Zu wenig freies Geld (${RES.cost.toLocaleString('de-DE')} DH).` };
  pay(s, RES.cost, 'kaeufe'); r.owned = true;
  note(s, 'Grundstück für deine Residenz gekauft – direkt am Meer.', 'good', 'luxus');
  return { ok: true };
}
export function buildResPart(s, id) {
  const r = resOf(s), P = RES_PARTS[id];
  if (!r.owned || !P) return { ok: false, why: 'Erst das Grundstück kaufen.' };
  if (r.parts.includes(id)) return { ok: false, why: 'Schon gebaut.' };
  { const g = gate(s, Object.keys(RES_PARTS).length, r.parts.length + 1); if (g) return g; }
  if (P.need && !r.parts.includes(P.need)) return { ok: false, why: `Braucht zuerst: ${RES_PARTS[P.need].name}.` };
  if (freeCash(s) < P.cost) return { ok: false, why: `Zu wenig freies Geld (${P.cost.toLocaleString('de-DE')} DH).` };
  pay(s, P.cost, 'kaeufe'); r.parts.push(id);
  note(s, `Residenz: ${P.name} fertig.`, 'good', 'luxus');
  return { ok: true };
}
export function setResStyle(s, style) {
  const r = resOf(s); if (!RES_STYLES[style] || r.style === style) return { ok: false };
  const fee = r.parts.includes('haus') ? 150000 : 0;
  if (fee && freeCash(s) < fee) return { ok: false, why: `Umbau kostet ${fee.toLocaleString('de-DE')} DH.` };
  if (fee) pay(s, fee, 'kaeufe');
  r.style = style; r.colors = { ...RES_STYLES[style].colors };
  return { ok: true };
}
export function setResColor(s, key, i) {
  const r = resOf(s); if (!RES_COLORS[key]?.[i]) return { ok: false };
  r.colors[key] = i; return { ok: true };
}
export function buyCar(s, type, color) {
  const r = resOf(s), C = RES_CARS[type];
  if (!C || !CAR_COLORS[color]) return { ok: false };
  if (!r.parts.includes('garage')) return { ok: false, why: 'Erst die Garage bauen.' };
  if (r.cars.length >= 8) return { ok: false, why: 'Die Garage ist voll.' };
  if (freeCash(s) < C.cost) return { ok: false, why: `Zu wenig freies Geld (${C.cost.toLocaleString('de-DE')} DH).` };
  pay(s, C.cost, 'kaeufe'); r.cars.push({ type, color });
  note(s, `Neuer ${C.name} in ${CAR_COLORS[color][0]} in der Garage.`, 'good', 'luxus');
  return { ok: true };
}
export function sellCar(s, i) {
  const r = resOf(s), c = r.cars[i]; if (!c) return { ok: false };
  r.cars.splice(i, 1); gain(s, RES_CARS[c.type].cost * 0.6, 'sonstiges');
  return { ok: true };
}
// ---------- Nachtclub ----------
const clubOf = (s) => (s.club ??= { owned: false, level: 0, name: `Club ${localOf(s).village}`, wall: 0, neon: 0, pool: false });
export const clubIncome = (s) => (s.club?.owned ? CLUB_LEVELS[s.club.level - 1].income * (s.club.pool ? 1.15 : 1) * (0.7 + s.reputation / 100 * 0.6) : 0);
export function buildClub(s) {
  const c = clubOf(s), next = CLUB_LEVELS[c.level];
  if (!next) return { ok: false, why: 'Höchste Stufe erreicht.' };
  { const g = notInCity(s, 'Den Nachtclub') ?? needWorld(s, 1) ?? gate(s, CLUB_LEVELS.length, c.level + 1); if (g) return g; }
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'kaeufe'); c.owned = true; c.level++;
  note(s, (s.world ?? 0) === PARIS_WORLD ? (c.level === 1 ? `Dachkonzert „${c.name}“ eröffnet.` : `${c.name}: ${CONCERT_LEVELS[c.level - 1].name}.`) : c.level === 1 ? `Nachtclub „${c.name}“ eröffnet.` : `${c.name}: Ausbau zum ${next.name}.`, 'good', 'luxus');
  return { ok: true };
}
export function buildMarina(s) {
  const m = (s.marina ??= { level: 0 }), next = MARINA_LEVELS[m.level];
  if (!next) return { ok: false, why: 'Höchste Stufe erreicht.' };
  { const g = notInCity(s, 'Die Marina') ?? notInTerra(s, 'Die Marina') ?? needWorld(s, 2) ?? gate(s, MARINA_LEVELS.length, m.level + 1); if (g) return g; }
  if (!s.res?.owned) return { ok: false, why: 'Erst die Residenz am Meer kaufen.' };
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'kaeufe'); m.level++;
  note(s, `Privat-Marina: ${next.name} fertig.`, 'good', 'luxus');
  return { ok: true };
}
export function buildFleet(s) {
  const f = (s.fleet ??= { level: 0, trips: 0, caught: 0 }), next = FLEET_LEVELS[f.level];
  if (!next) return { ok: false, why: 'Höchste Stufe erreicht.' };
  { const g = notInTerra(s, 'Die Schmuggel-Bucht') ?? ((s.world ?? 0) === PARIS_WORLD ? { ok: false, why: 'In Saint-Valéry gibt es keine Bucht – nur den Fluss.' } : null) ?? gate(s, FLEET_LEVELS.length, f.level + 1); if (g) return g; }
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'ausbau'); f.level++;
  note(s, `Schmuggel-Bucht: ${next.name}.`, 'good');
  return { ok: true };
}
// ---------- Frachthafen (Welt 6) ----------
export const portDay = (s) => { const L = portLevels(s)[(s.port?.level ?? 0) - 1]; return !!L && s.day % L.every === 0; };
export function buildPort(s) {
  const p = (s.port ??= { level: 0, trips: 0, kg: 0, dh: 0 }), next = portLevels(s)[p.level];
  if (![PORT_WORLD, RIVER_WORLD, RAIL_WORLD, TRUCK_WORLD].includes(s.world ?? 0)) return { ok: false, why: 'Einen Hafen gibt es nur im Karibik-Atoll (Welt 6) und am Amazonas (Welt 7), einen Güterbahnhof in San Delgado (Welt 8).' };
  if (!next) return { ok: false, why: 'Höchste Stufe erreicht.' };
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'ausbau'); p.level++;
  note(s, `${portName(s)}: ${next.name} fertig.`, 'good');
  return { ok: true };
}
// ---------- Hacienda del Sol (Welt 8) ----------
export const hacOf = (s) => (s.hacienda ??= { level: 0, parts: [], colors: { fassade: 0, dach: 0, rahmen: 0, boden: 0, akzent: 0, pool: 0 } });
export function buildHacienda(s) {
  const h = hacOf(s), next = HAC_LEVELS[h.level];
  if ((s.world ?? 0) !== MEX_WORLD) return { ok: false, why: 'Die Hacienda del Sol gibt es nur in San Delgado (Welt 8).' };
  if (!next) return { ok: false, why: 'Höchste Stufe erreicht.' };
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'kaeufe'); h.level++;
  note(s, `Hacienda del Sol: ${next.name} fertig.`, 'good', 'luxus');
  return { ok: true };
}
export function buildHacPart(s, id) {
  const h = hacOf(s), P = HAC_PARTS[id];
  if (!P || h.parts.includes(id)) return { ok: false };
  if ((s.world ?? 0) !== MEX_WORLD) return { ok: false, why: 'Nur in San Delgado.' };
  if (!h.level) return { ok: false, why: 'Erst das Landhaus bauen.' };
  if (P.lvl && h.level < P.lvl) return { ok: false, why: `Erst ab Stufe ${P.lvl} (${HAC_LEVELS[P.lvl - 1].name}).` };
  if (P.need && !h.parts.includes(P.need)) return { ok: false, why: `Braucht zuerst: ${HAC_PARTS[P.need].name}.` };
  if (freeCash(s) < P.cost) return { ok: false, why: `Zu wenig freies Geld (${P.cost.toLocaleString('de-DE')} DH).` };
  pay(s, P.cost, 'kaeufe'); h.parts.push(id);
  note(s, `Hacienda del Sol: ${P.name} gebaut.`, 'good', 'luxus');
  return { ok: true };
}
export function setHacColor(s, key, i) { const h = hacOf(s); if (!HAC_COLORS[key]?.[i]) return { ok: false }; h.colors[key] = i; return { ok: true }; }
// ---------- Großprojekte (Welt 10, Terra Grande) ----------
export function buildGP(s, id) {
  const P = GP[id]; if (!P) return { ok: false };
  if ((s.world ?? 0) !== (P.world ?? TERRA_WORLD)) return { ok: false, why: P.world === THAI_WORLD ? 'Den Jade Palace gibt es nur auf Koh Sawan (Welt 9).' : 'Großprojekte gibt es nur in Terra Grande (Welt 10).' };
  const g = (s.gp ??= {}), L = g[id] ?? 0, next = P.levels[L];
  if (!next) return { ok: false, why: 'Höchste Stufe erreicht.' };
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'kaeufe'); g[id] = L + 1;
  note(s, `${P.name}: ${next.name} fertig.`, 'good', 'luxus');
  return { ok: true };
}
export function setGPColor(s, key, i) { if (!GP_COLORS[key]?.[i]) return { ok: false }; (s.gpCol ??= {})[key] = i; return { ok: true }; }
// ---------- Baumhausimperium (Welt 7) ----------
export function buildCanopy(s) {
  const c = (s.canopy ??= { level: 0 }), next = CANOPY_LEVELS[c.level];
  if ((s.world ?? 0) !== CANOPY_WORLD) return { ok: false, why: 'Das Baumhausimperium gibt es nur im Amazonas-Dschungel (Welt 7).' };
  if (!next) return { ok: false, why: 'Höchste Stufe erreicht.' };
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'kaeufe'); c.level++;
  note(s, `Baumhausimperium: ${next.name} fertig.`, 'good', 'luxus');
  return { ok: true };
}
/** Versandzentrum am Kartenrand: zusätzliche Pack-Kapazität für den Shop (jede Welt, Preis je Welt) */
export function buildVZ(s) {
  const v = (s.vz ??= { level: 0 }), next = VZ_LEVELS[v.level];
  if (!s.shop) return { ok: false, why: 'Erst den Online-Shop eröffnen.' };
  if (!next) return { ok: false, why: 'Höchste Stufe erreicht.' };
  const cost = vzCost(s, v.level);
  if (freeCash(s) < cost) return { ok: false, why: `Zu wenig freies Geld (${cost.toLocaleString('de-DE')} DH).` };
  pay(s, cost, 'ausbau'); v.level++;
  note(s, `Versandzentrum: ${next.name} fertig – +${next.cap.toLocaleString('de-DE')} Pakete pro Tag.`, 'good', 'markt');
  return { ok: true };
}
/** Sammlergarten: Ausstellung der entdeckten Exoten auf der Lichtung im Baumhausimperium */
export function buildGarden(s) {
  const c = (s.canopy ??= { level: 0 });
  if ((s.world ?? 0) !== CANOPY_WORLD) return { ok: false, why: 'Den Sammlergarten gibt es nur im Baumhausimperium (Welt 7).' };
  if (c.garden) return { ok: false, why: 'Steht schon.' };
  if (c.level < GARDEN.need) return { ok: false, why: `Erst ab Stufe ${GARDEN.need} (${CANOPY_LEVELS[GARDEN.need - 1].name}).` };
  if (freeCash(s) < GARDEN.cost) return { ok: false, why: `Zu wenig freies Geld (${GARDEN.cost.toLocaleString('de-DE')} DH).` };
  pay(s, GARDEN.cost, 'kaeufe'); c.garden = true;
  // ältere Funde (eigene Exoten-Sorten) kommen gleich mit in die Ausstellung
  s.collection ??= {}; for (const st of s.custom ?? []) if (st.mutation && st.rarity && /^(kristall|regenbogen|drache|goldregen|neonpuls|herz|galaxie|diamantkrone|phoenix)$/.test(st.mutation)) s.collection[st.mutation] ??= { day: null, name: st.name, id: st.id };
  note(s, 'Sammlergarten eröffnet: deine Exoten stehen jetzt auf der Lichtung.', 'good', 'luxus');
  return { ok: true };
}
/** Erwartete Ladung beim nächsten Ablegen */
export function portEstimate(s, e = estimate(s)) {
  const L = portLevels(s)[(s.port?.level ?? 0) - 1];
  if (!L) return { kg: 0, value: 0 };
  const kg = Math.min(L.cap, Math.max(0, s.inventory) * 0.8);
  return { kg, value: kg * e.priceBase * L.price, L, inDays: (L.every - (s.day % L.every)) % L.every };
}
/** Luftfracht: erwartete Ladung beim nächsten Abflug */
export function airEstimate(s, e = estimate(s)) {
  const L = GP.flughafen.levels[(s.gp?.flughafen ?? 0) - 1];
  if (!L) return { kg: 0, value: 0 };
  const kg = Math.min(L.cap, Math.max(0, s.inventory) * 0.7);
  return { kg, value: kg * e.priceBase * L.price, L, inDays: (L.every - (s.day % L.every)) % L.every };
}
/** Luftfracht: grob, was eine Stufe pro Tag einbringt (Tagesernte, höchstens die Ladung pro Flug) */
export function airPerDay(s, L, e = estimate(s)) {
  if (!L) return 0;
  const kg = Math.min(L.cap, Math.max(0, e.productionKg) * 0.7);
  return kg * e.priceBase * L.price * (1 - L.risk) / L.every;
}
/** Erwarteter Export pro Nacht (kg, DH) – für Menü und Prognose */
export function fleetEstimate(s, e = estimate(s)) {
  const L = FLEET_LEVELS[(s.fleet?.level ?? 0) - 1];
  if (!L) return { kg: 0, value: 0 };
  const kg = Math.min(L.cap, Math.max(0, s.inventory) * 0.6 + 1);
  return { kg, value: kg * e.priceBase * L.price * (1 - L.risk), L };
}
export function buildClubPool(s) {
  const c = clubOf(s);
  if (c.level < 4) return { ok: false, why: 'Braucht zuerst die Dachterrasse.' };
  if (c.pool) return { ok: false };
  if (freeCash(s) < CLUB.pool) return { ok: false, why: `Zu wenig freies Geld (${CLUB.pool.toLocaleString('de-DE')} DH).` };
  pay(s, CLUB.pool, 'kaeufe'); c.pool = true; note(s, `${c.name}: Pool auf dem Dach eröffnet.`, 'good', 'luxus');
  return { ok: true };
}
export function setClubLook(s, { name, wall, neon }) {
  const c = clubOf(s);
  if (name != null) c.name = String(name).replace(/[<>&"]/g, '').trim().slice(0, 18) || `Club ${localOf(s).village}`;
  if (wall != null && CLUB_WALL[wall]) c.wall = wall;
  if (neon != null && CLUB_NEON[neon]) c.neon = neon;
  return { ok: true };
}
export function setPlotStrain(s, id, strain) {
  const o = s.plots?.[id]; if (!o || !s.strains.includes(strain) && !(s.custom ?? []).some((c) => c.id === strain)) return { ok: false };
  o.strain = strain; return { ok: true };
}
// ---------- Gegen die Gegner-Familie (je Welt): Überfall-Minispiel (kostenlos) ----------
export const rivalQuiet = (s) => (s.rival?.until ?? 0) > s.day;
export const raidReadyIn = (s) => Math.max(0, (s.rival?.next ?? 0) - s.day);
/** Wie schwer der Überfall ist: Leben und Zeit hängen an Wachen und Waffen */
export function raidSetup(s) {
  const g = s.sec?.guards.length ?? 0, P = protection(s), R = rivalOf(s);
  return { place: R.place, acc: R.acc, men: R.men, leader: R.leader, first: R.first, lives: Math.min(8, 2 + Math.floor(g / 2) + Math.floor(P / 12)), need: 14 + (s.rival?.beaten ?? 0) * 2, secs: 40, speed: 1 + (s.rival?.beaten ?? 0) * 0.08, guards: g };
}
export function raidResult(s, win) {
  s.rival ??= { beaten: 0 };
  s.rival.next = s.day + (win ? 7 : 2);
  if (!win) { s.attention = clamp(s.attention + 5); note(s, `Überfall auf ${rivalOf(s).acc} gescheitert. Deine Leute haben sich zurückgezogen.`, 'warn', 'unterwelt'); return { ok: true, win: false }; }
  const loot = Math.round(Math.min(2000000, 25000 + netWorth(s) * 0.04));
  gain(s, loot, 'sonstiges');
  s.rival.beaten = (s.rival.beaten ?? 0) + 1; s.rival.until = s.day + 30;
  s.reputation = clamp(s.reputation + 5); s.attention = clamp(s.attention + 12);
  s.lagen = s.lagen.filter((l) => l.id !== 'konkurrenz');
  note(s, `Überfall gelungen! ${rivalOf(s).leader} ist geflohen. Aus seinem Tresor: ${loot.toLocaleString('de-DE')} DH. 30 Tage Ruhe vor ihm.`, 'good', 'unterwelt');
  return { ok: true, win: true, loot };
}
export function hireGuard(s) {
  s.sec ??= { guards: [], arms: {}, nid: 1 };
  if (s.sec.guards.length >= guardMax(s)) return { ok: false, why: 'Mehr Wachen brauchen eine bessere Sicherung.' };
  if (freeCash(s) < GUARD.hire) return { ok: false, why: `Zu wenig freies Geld (${GUARD.hire} DH).` };
  pay(s, GUARD.hire, 'betrieb');
  const name = `${FIRST_NAMES[Math.floor(rand(s) * FIRST_NAMES.length)]} ${LAST_INITIALS[Math.floor(rand(s) * LAST_INITIALS.length)]}.`;
  s.sec.guards.push({ id: s.sec.nid++, name, since: s.day });
  note(s, `${name} bewacht jetzt die Plantage.`, 'good');
  return { ok: true };
}
export function fireGuard(s, id) {
  const i = s.sec?.guards.findIndex((g) => g.id === id) ?? -1;
  if (i < 0) return { ok: false };
  const [g] = s.sec.guards.splice(i, 1);
  note(s, `${g.name} hat den Wachdienst verlassen.`, 'info');
  return { ok: true };
}
export function buyArm(s, id, n = 1) {
  const a = ARMS[id];
  if (!a) return { ok: false };
  if ((s.upgrades.sicherung ?? 0) < a.need) return { ok: false, why: `Braucht Sicherung Stufe ${a.need}.` };
  if (freeCash(s) < a.cost * n) return { ok: false, why: `Zu wenig freies Geld (${(a.cost * n).toLocaleString('de-DE')} DH).` };
  s.sec ??= { guards: [], arms: {}, nid: 1 };
  pay(s, a.cost * n, 'kaeufe');
  s.sec.arms[id] = (s.sec.arms[id] ?? 0) + n;
  s.attention = clamp(s.attention + a.attn * 4 * n);
  note(s, `${n}× ${a.name} ins Arsenal gelegt.`, 'good');
  return { ok: true };
}
export function sellArm(s, id) {
  if (!(s.sec?.arms[id] > 0)) return { ok: false };
  s.sec.arms[id]--; gain(s, ARMS[id].cost * 0.5, 'sonstiges');
  return { ok: true };
}
export function buyExtra(s, id) {
  const x = EXTRAS[id];
  if (!x) return { ok: false };
  s.ext ??= [];
  if (s.ext.includes(id)) return { ok: false, why: 'Schon gebaut.' };
  if ((s.upgrades[x.b] ?? 0) < x.need) return { ok: false, why: `Braucht ${UPGRADES[x.b].name} Stufe ${x.need}.` };
  if (freeCash(s) < x.cost) return { ok: false, why: `Zu wenig freies Geld (${x.cost.toLocaleString('de-DE')} DH).` };
  pay(s, x.cost, 'kaeufe');
  s.ext.push(id);
  note(s, `${UPGRADES[x.b].name}: ${x.name} eingebaut.`, 'good');
  return { ok: true };
}
export const beds = (s) => lvl(s, 'unterkunft').beds;
const modSum = (s, key) => s.mods.reduce((a, m) => a + (m.key === key ? m.value : 0), 0);
export function addMod(s, key, value, hours, label) { s.mods.push({ key, value, until: absHour(s) + hours, label }); }

/** Geld, das ausgegeben werden darf (Reserve bleibt unangetastet) */
export const reserveAmount = (s) => Math.max(0, s.cash) * s.sliders.reserve / 100;
export const freeCash = (s) => Math.max(0, s.cash - reserveAmount(s));

export function upgradesValue(s) {
  let v = 0;
  for (const k in UPGRADES) for (let i = 1; i <= s.upgrades[k]; i++) v += UPGRADES[k].levels[i].cost;
  return v;
}
export const propertyValue = (s) => Object.values(s.properties).reduce((a, p) => a + p.value, 0);
/** Wert des eigenen Hofs (Land, Gebäude, Parzellen) */
export const farmValue = (s) => Math.round(28000 + s.fields.length * 7500 + upgradesValue(s) * 0.6 + (s.land ?? []).reduce((a, k) => a + LAND[k].cost * 0.8, 0) + s.fields.reduce((a, f) => a + (f.gh ? GREENHOUSE.slice(1, f.gh + 1).reduce((x, g) => x + g.cost, 0) * 0.6 : 0), 0));
export const marinaValue = (s) => MARINA_LEVELS.slice(0, s.marina?.level ?? 0).reduce((a, l) => a + l.cost, 0) * 0.6;
export const clubValue = (s) => (s.club?.owned ? CLUB_LEVELS.slice(0, s.club.level).reduce((a, l) => a + l.cost, 0) * 0.6 + (s.club.pool ? CLUB.pool * 0.6 : 0) : 0);
export const netWorth = (s) => isImmo(s) ? Math.round(s.cash + immoValue(s) - s.loan - s.debt) : Math.round(s.cash + farmValue(s) + propertyValue(s) + clubValue(s) + marinaValue(s) + s.inventory * s.market.price * 0.5 - s.loan - s.debt);
export const creditLimit = (s) => Math.round(15000 + (farmValue(s) + propertyValue(s) + immoValue(s)) * 0.4);

/** Tages-Einnahmen aus Immobilien (ohne Zufall – für die Schätzung) */
export function propertyIncome(s, p, withChance = false) {
  let inc = p.income;
  if (p.repFactor) inc *= 0.6 + s.reputation / 100 * 0.8;
  if (p.seasonal) inc *= 0.65 + 0.35 * (1 + Math.sin(s.day / 9)) ;
  if (p.volatile && withChance) inc *= 0.3 + rand(s) * 1.4;
  return inc;
}

/**
 * Schätzung pro Tag für die aktuellen (oder vorgeschlagenen) Regler. Wird stündlich auch für die echten Kosten genutzt.
 */
export function estimate(s, sl = s.sliders) {
  const n = s.fields.length, W = s.workers.length;
  const auto = sl.automation / 100, int = sl.personal / 100;
  const autoEff = auto * 0.7 * lvl(s, 'werkstatt').auto;
  const laborNeed = n * 2 * (1 - autoEff);
  const labor = W * (0.6 + 0.8 * int) * (0.75 + 0.5 * s.satisfaction / 100);
  const coverage = laborNeed <= 0 ? 1 : Math.min(1, labor / laborNeed);
  const equipFactor = 1 - (1 - s.equipment / 100) * (0.3 + 0.5 * autoEff);
  const growBonus = 1 + lvl(s, 'bewaesserung').grow + lvl(s, 'brunnen').grow + lvl(s, 'sprinkler').grow + modSum(s, 'growth');
  const effBase = Math.max(0, coverage * equipFactor * (s.halted > 0 ? 0 : 1));
  const efficiency = Math.max(0, effBase * growBonus);
  // Pro Feld: Sorte bestimmt Dauer, Ertrag, Preis und Auffälligkeit; Land und Gewächshaus geben Boni
  let productionKg = 0, prodValue = 0, attnFields = 0;
  const rects = fieldRects(s);
  for (let i = 0; i < s.fields.length; i++) {
    const f = s.fields[i], st = strainOf(f.strain), kg = fieldYield(s, f) / (CYCLE_DAYS * st.growth) * effBase * fieldGrow(s, f, rects[i]);
    productionKg += kg; prodValue += kg * st.price * (1 + (LAND[rects[i]?.parcel]?.price ?? 0)); attnFields += st.attn * (f.gh ? 0.85 : 1);
  }
  // Außenfarmen
  for (const [id, o] of Object.entries(s.plots ?? {})) {
    const kg = plotFarmKg(s, id); if (!kg) continue;
    const st = strainOf(o.strain ?? 'beldia');
    productionKg += kg; prodValue += kg * st.price; attnFields += PLOT_TYPES.farm.levels[o.level - 1].fields * st.attn * 0.6 * (1 + (PLOTS[id].bonus.attn ?? 0));
  }
  const mixMult = productionKg > 0 ? prodValue / productionKg : s.invMult;

  // Kosten
  const wage = 160 * (0.55 + 0.9 * sl.lohn / 100) * (0.8 + 0.4 * int);
  const sumLv = Object.values(s.upgrades).reduce((a, b) => a + b, 0) - (s.upgrades.solar ?? 0);   // Solar kostet keinen Betrieb
  const costs = {
    loehne: W * wage + (s.sec?.guards.length ?? 0) * GUARD.wage + plotSum(s, 'farm', (L) => L.fields * 150),
    qualitaet: n * 420 * Math.pow(sl.qualitaet / 100, 1.5),
    wartung: (200 + 70 * sumLv + 60 * n) * sl.wartung / 100 * 1.6,
    automation: n * 180 * auto * (s.upgrades.werkstatt > 0 ? 1 : 0.6),
    betrieb: (200 + 90 * s.upgrades.lager + 45 * (sumLv - s.upgrades.lager) + PROPERTIES.reduce((a, p) => a + (s.properties[p.id] ? p.upkeep : 0), 0)) * (1 - lvl(s, 'solar').save) + Object.values(s.plots ?? {}).reduce((a, o) => a + 60 + o.level * 110, 0),
    zinsen: s.loan * (modSum(s, 'zinsrabatt') > 0 ? 0.004 : 0.006) + s.debt * 0.015,
  };
  const costTotal = Object.values(costs).reduce((a, b) => a + b, 0);
  const invest = sl.ausbau / 100 * (600 + 250 * n);

  // Verkauf
  const risk = sl.risiko / 100;
  const demand = clamp(s.market.demand + modSum(s, 'demand'), 0.1, 1.5);
  const salesCap = demand * (20 + s.reputation * 0.6 + n * 20) * (0.55 + risk * 0.9) * (1 + lvl(s, 'fuhrpark').cap + ext(s, 'sales') + plotSum(s, 'logistik', (L, p) => L.sales * (1 + (p.bonus.logi ?? 0))));
  const priceBase = s.market.price * (1 + modSum(s, 'price') + ext(s, 'price') + brandPrice(s) + plotSum(s, 'logistik', (L) => L.price) + plotPrice(s) + Math.min(0.12, prestige(s) * 0.0015)) * (0.7 + s.quality / 100 * 0.6) * (0.9 + risk * 0.3);
  const price = priceBase * (s.inventory > productionKg ? s.invMult : mixMult);
  const salesKg = Math.min(salesCap, productionKg + Math.max(0, s.inventory - productionKg) * 0.25 * (1 + lvl(s, 'fuhrpark').cap));
  const propIncome = PROPERTIES.reduce((a, p) => a + (s.properties[p.id] ? propertyIncome(s, p) : 0), 0);
  const tourIncome = gpTourism(s);
  const income = salesKg * price + propIncome + clubIncome(s) + plotSum(s, 'ranch', (L) => L.income) + tourIncome;

  // Ziele, auf die sich der Zustand zubewegt
  const crowd = Math.max(0, W - beds(s)) * 6;
  const satTarget = clamp(50 + (sl.lohn - 50) * 0.75 - (sl.personal - 50) * 0.55 + lvl(s, 'unterkunft').sat + ext(s, 'sat') - crowd + modSum(s, 'sat'));
  const qualityTarget = clamp(20 + sl.qualitaet * 0.5 + lvl(s, 'trockner').q + ext(s, 'q') + (s.equipment - 50) * 0.15 + (s.satisfaction - 50) * 0.12 + modSum(s, 'quality'));
  const equipPerDay = (sl.wartung / 100 * 0.29 - 0.13 * (1 + autoEff * 1.2) * (0.7 + 0.6 * int) * Math.max(0.2, 1 + ext(s, 'equip') - (lvl(s, 'werkstatt').wear ?? 0))) * HOURS;
  const legal = Object.keys(s.properties).length;
  // Aufmerksamkeit: Grundrauschen durch Größe, Verkäufe treiben sie hoch, sie kühlt anteilig wieder ab
  const attnBase = (0.012 * attnFields + 0.006 * W + 0.004 * (s.upgrades.anwesen ?? 0) + (armsAttn(s) + prestige(s) * 0.03 + (s.club?.level ?? 0) * 0.3) / HOURS) * HOURS * (1 + modSum(s, 'attention'));
  const attnDecay = 0.06 * (1 + lvl(s, 'sicherung').calm + ext(s, 'calm') + (s.res?.parts.includes('torhaus') ? 0.1 : 0)) * (1 + legal * 0.08 + plotSum(s, 'ranch', (L) => L.cover));
  const attnSales = (0.03 * (0.4 + risk)) * (1 + ext(s, 'attnSales'));
  const attnPerDay = attnBase + salesKg * attnSales - attnDecay * s.attention;

  return { effBase, costs, costTotal, invest, income, salesIncome: salesKg * price, propIncome, profit: income - costTotal, salesKg, salesCap, price, priceBase,
    productionKg, efficiency, coverage, equipFactor, autoEff, laborNeed, labor, wage, satTarget, qualityTarget, equipPerDay, attnPerDay, attnBase, attnDecay, attnSales, demand };
}

/** Ertrag einer Ernte (kg): Sorte × Qualität; anspruchsvolle Sorten verlieren unter ihrer Pflegestufe */
export function fieldYield(s, f) {
  const st = strainOf(f.strain);
  const care = s.quality >= st.care ? 1 : Math.max(0.45, 1 - (st.care - s.quality) * 0.02);
  return YIELD_PER_FIELD * st.yield * (0.85 + s.quality / 100 * 0.3) * care * (1 + (GREENHOUSE[f.gh ?? 0]?.yield ?? 0)) * (1 + (lvl(s, 'ernte')?.yield ?? 0));
}
/** Wachstums-Faktor eines Feldes: Bewässerung, Gewächshaus, Landstück; Gewächshäuser trotzen schlechtem Wetter */
export function fieldGrow(s, f, rect) {
  const mod = modSum(s, 'growth'), gh = GREENHOUSE[f.gh ?? 0];
  return Math.max(0.1, 1 + lvl(s, 'bewaesserung').grow + lvl(s, 'brunnen').grow + sprinklerGrow(s, f) + gh.grow + (LAND[rect?.parcel]?.grow ?? 0) + (f.gh ? Math.max(0, mod) : mod));
}

/** Landstück kaufen: neue Flächen für Felder */
export function buyLand(s, id) {
  const L = LAND[id];
  s.land ??= [];
  if (!L || id === 'hof' || s.land.includes(id)) return { ok: false };
  { const g = gate(s, LAND_ORDER.length, s.land.length + 1); if (g) return g; }
  if (freeCash(s) < L.cost) return { ok: false, why: `Zu wenig freies Geld (${L.cost.toLocaleString('de-DE')} DH).` };
  pay(s, L.cost, 'kaeufe'); s.land.push(id);
  note(s, `Land gekauft: ${L.name} – Platz für ${L.rects.length} neue Felder.`, 'good');
  return { ok: true };
}
/** Gewächshaus auf einem Feld bauen oder ausbauen */
export function buildGreenhouse(s, i) {
  const f = s.fields[i]; if (!f) return { ok: false };
  const next = GREENHOUSE[(f.gh ?? 0) + 1];
  if (!next) return { ok: false, why: 'Höchste Stufe erreicht.' };
  { const g = gate(s, GH_BASE, (f.gh ?? 0) + 1); if (g) return g; }
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'kaeufe'); f.gh = (f.gh ?? 0) + 1;
  note(s, `Feld ${i + 1}: ${next.name} gebaut.`, 'good');
  return { ok: true };
}

/** Alle Gewächshäuser eine Stufe hoch: was eine Stufe gehen darf, Kosten zusammen */
export function ghAllPlan(s) {
  const list = []; let cost = 0, min = Infinity;
  s.fields.forEach((f, i) => { const lv = (f.gh ?? 0) + 1, next = GREENHOUSE[lv]; if (!next || gate(s, GH_BASE, lv)) return; list.push(i); cost += next.cost; min = Math.min(min, next.cost); });
  return { list, cost, min };
}
export function upgradeAllGreenhouses(s) {
  const { list } = ghAllPlan(s);
  if (!list.length) return { ok: false, why: 'Alle Gewächshäuser sind auf der höchsten Stufe, die diese Welt erlaubt.' };
  // billigste zuerst, so weit das Geld reicht
  list.sort((a, b) => (s.fields[a].gh ?? 0) - (s.fields[b].gh ?? 0));
  let n = 0, paid = 0;
  for (const i of list) { const f = s.fields[i], next = GREENHOUSE[(f.gh ?? 0) + 1]; if (freeCash(s) < next.cost) break; pay(s, next.cost, 'kaeufe'); f.gh = (f.gh ?? 0) + 1; n++; paid += next.cost; }
  if (!n) return { ok: false, why: 'Zu wenig freies Geld für das nächste Gewächshaus.' };
  note(s, `${n} ${n === 1 ? 'Gewächshaus' : 'Gewächshäuser'} ausgebaut für ${Math.round(paid).toLocaleString('de-DE')} DH${n < list.length ? ` (${list.length - n} warten noch auf Geld)` : ''}.`, 'good');
  return { ok: true, n };
}

export function unlockStrain(s, id) {
  const st = STRAINS.find((x) => x.id === id);
  if (!st || s.strains.includes(id)) return { ok: false };
  if (st.crop === 'koka') { const g = needWorld(s, 2); if (g) return g; }
  if (s.reputation < st.rep) return { ok: false, why: `Der Saatgut-Händler verlangt Ruf ${st.rep}.` };
  if (freeCash(s) < st.cost) return { ok: false, why: `Zu wenig freies Geld (${st.cost.toLocaleString('de-DE')} DH).` };
  pay(s, st.cost, 'kaeufe'); s.strains.push(id);
  note(s, `Saatgut „${st.name}“ gekauft – jetzt auf deinen Feldern pflanzbar.`, 'good');
  return { ok: true };
}
/** Sorte auf einem Feld (oder allen) wechseln: Feld wird neu bepflanzt, Wachstum beginnt von vorn */
export function plantStrain(s, idx, id) {
  if (!s.strains.includes(id)) return { ok: false, why: 'Diese Sorte hast du noch nicht.' };
  if (strainOf(id).crop === 'koka') { const g = needWorld(s, 2); if (g) return g; }
  const list = idx === 'all' ? s.fields : [s.fields[idx]].filter(Boolean);
  let n = 0;
  for (const f of list) if (f.strain !== id) { f.strain = id; f.stage = 0; n++; }
  if (!n) return { ok: false, why: 'Dort wächst diese Sorte schon.' };
  note(s, `${n === 1 ? 'Ein Feld' : `${n} Felder`} neu mit ${strainOf(id).name} bepflanzt.`, 'good');
  return { ok: true };
}

/** Zwei eigene Sorten kreuzen: Werte und Aussehen mischen sich, mit etwas Zufall. Kosten steigen mit jeder Kreuzung. */
export const crossCost = (s) => 4000 + (s.custom?.length ?? 0) * 2500;
export function crossStrains(s, aId, bId, name) {
  if (aId === bId) return { ok: false, why: 'Wähle zwei verschiedene Sorten.' };
  if (!s.strains.includes(aId) || !s.strains.includes(bId)) return { ok: false, why: 'Beide Sorten müssen dir gehören.' };
  if ((s.custom?.length ?? 0) >= 40) return { ok: false, why: 'Dein Sortenbuch hat schon 40 eigene Sorten.' };
  const nm = String(name ?? '').trim().slice(0, 24);
  if (nm.length < 2) return { ok: false, why: 'Gib der neuen Sorte einen Namen.' };
  if ([...STRAINS, ...(s.custom ?? [])].some((x) => x.name.toLowerCase() === nm.toLowerCase())) return { ok: false, why: 'Diesen Namen gibt es schon.' };
  const c = crossCost(s);
  if (freeCash(s) < c) return { ok: false, why: `Zu wenig freies Geld (${c.toLocaleString('de-DE')} DH).` };
  pay(s, c, 'kaeufe');
  const A = strainOf(aId), B = strainOf(bId);
  const mix = (x, y, spread, lo, hi) => Math.max(lo, Math.min(hi, ((x + y) / 2) * (1 + (rand(s) - 0.4) * spread)));
  const col = (x, y) => x.map((v, k) => Math.max(0, Math.min(1, (v + y[k]) / 2 + (rand(s) - 0.5) * 0.08)));
  const late = A.late && B.late ? col(A.late, B.late) : (A.late || B.late) && rand(s) < 0.5 ? (A.late || B.late) : null;
  const id = `x${Date.now().toString(36)}${Math.floor(rand(s) * 1e4)}`;
  const st = {
    id, name: nm, origin: `Kreuzung ${A.name} × ${B.name}`, rarity: 'eigen',
    growth: mix(A.growth, B.growth, 0.12, 0.7, 1.5), yield: mix(A.yield, B.yield, 0.16, 0.7, 1.6), price: mix(A.price, B.price, 0.16, 0.7, 2.1),
    attn: mix(A.attn, B.attn, 0.1, 0.7, 1.4), care: Math.round(mix(A.care, B.care, 0.1, 10, 80) + 3), cost: 0, rep: 0,
    tint: col(A.tint, B.tint), bud: col(A.bud, B.bud), late, h: mix(A.h, B.h, 0.1, 0.7, 1.55), w: mix(A.w, B.w, 0.1, 0.75, 1.35),
    frost: Math.min(1, Math.max(A.frost, B.frost) * (0.9 + rand(s) * 0.25)), text: `Deine eigene Züchtung aus ${A.name} und ${B.name}.`,
  };
  s.custom = [...(s.custom ?? []), st]; setCustom(s.custom); s.strains.push(id);
  note(s, `Neue Sorte gezüchtet: ${nm} (${A.name} × ${B.name}).`, 'good', 'betrieb');
  return { ok: true, strain: st };
}

// ---------- Aktionen ----------
const CAT_OF = { harvest: 'betrieb', sale: 'markt', day: 'finanzen', good: 'betrieb', bad: 'betrieb', info: 'betrieb', goal: 'betrieb' };
/** Nachricht in den Verlauf schreiben (Kategorie für den Nachrichten-Bereich) */
function note(s, text, kind = 'info', cat) {
  s.nid = (s.nid ?? 0) + 1;
  const n = { id: s.nid, day: s.day, hour: s.hour, text, kind, cat: cat ?? CAT_OF[kind] ?? 'betrieb' };
  s.log.unshift(n); if (s.log.length > 120) s.log.length = 120;
  return n;
}
export function removeMod(s, label) { s.mods = s.mods.filter((m) => m.label !== label); }
export { note };

export function pay(s, amount, cat = 'ereignisse') {
  s.cash -= amount;
  if (cat === 'shop') s.today.exp[cat] = (s.today.exp[cat] ?? 0) + amount;
  else if (cat in s.today.exp) s.today.exp[cat] += amount; else s.today.invest[cat] = (s.today.invest[cat] ?? 0) + amount;
}
/** Touristen-Einnahmen aller Großprojekte dieser Welt pro Tag */
export function gpTourism(s) { let sum = 0; for (const [id, L] of Object.entries(s.gp ?? {})) if (L && (GP[id]?.world ?? TERRA_WORLD) === (s.world ?? 0)) sum += gpIncome(id, L); return sum; }
export function gain(s, amount, cat = 'sonstiges') { s.cash += amount; s.today.income[cat] = (s.today.income[cat] ?? 0) + amount; }

export function hireWorker(s, free = false) {
  if (!free) {
    if (s.workers.length >= beds(s) + 4) return { ok: false, why: 'Kein Platz mehr – baue Unterkünfte aus.' };
    if (freeCash(s) < 400) return { ok: false, why: 'Zu wenig freies Geld (400 DH Anwerbung).' };
    pay(s, 400, 'betrieb');
  }
  const r = rand(s);
  const name = `${FIRST_NAMES[Math.floor(r * FIRST_NAMES.length)]} ${LAST_INITIALS[Math.floor(rand(s) * LAST_INITIALS.length)]}.`;
  const w = { id: s.nextWorkerId++, name, role: ROLES[Math.floor(rand(s) * ROLES.length)], mood: Math.round((rand(s) - 0.5) * 20), since: s.day, skill: 0.85 + rand(s) * 0.3 };
  s.workers.push(w);
  if (!free) note(s, `${w.name} arbeitet jetzt für dich.`, 'good');
  return { ok: true, worker: w };
}

export function fireWorker(s, id) {
  const i = s.workers.findIndex((w) => w.id === id);
  if (i < 0) return { ok: false };
  const [w] = s.workers.splice(i, 1);
  pay(s, 300, 'loehne');
  s.satisfaction = clamp(s.satisfaction - 4);
  note(s, `${w.name} wurde entlassen (300 DH Abfindung). Die anderen sind verunsichert.`, 'warn');
  return { ok: true };
}

export const workerSat = (s, w) => clamp(Math.round(s.satisfaction + w.mood));

export function buyField(s) {
  if (s.fields.length >= maxFields(s)) return { ok: false, why: 'Alle Parzellen sind bepflanzt – kaufe mehr Land.' };
  const c = fieldCost(s.fields.length);
  if (freeCash(s) < c) return { ok: false, why: `Zu wenig freies Geld (${c.toLocaleString('de-DE')} DH).` };
  pay(s, c, 'kaeufe');
  s.fields.push({ stage: 0, strain: s.fields.at(-1)?.strain ?? 'beldia' });
  note(s, `Neue Parzelle angelegt – jetzt ${s.fields.length} Felder.`, 'good');
  return { ok: true };
}

export function buyUpgrade(s, key) {
  const u = UPGRADES[key], next = u.levels[s.upgrades[key] + 1];
  if (!next) return { ok: false, why: 'Höchste Stufe erreicht.' };
  { const g = gate(s, u.base ?? u.levels.length - 1, s.upgrades[key] + 1); if (g) return g; }
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'kaeufe');
  s.upgrades[key]++;
  note(s, `${upFor(s, key).name} auf Stufe ${s.upgrades[key]} ausgebaut.`, 'good');
  return { ok: true };
}

export function buyProperty(s, id) {
  const p = PROPERTIES.find((q) => q.id === id);
  if (!p || s.properties[id]) return { ok: false };
  if (s.reputation < p.minRep) return { ok: false, why: `Verkäufer verlangt Ruf ${p.minRep}.` };
  if (freeCash(s) < p.price) return { ok: false, why: `Zu wenig freies Geld (${p.price.toLocaleString('de-DE')} DH).` };
  pay(s, p.price, 'kaeufe');
  s.properties[id] = { value: p.price, since: s.day, earned: 0 };
  s.reputation = clamp(s.reputation + 2);
  note(s, `${p.name} gekauft.`, 'good');
  return { ok: true };
}

export function sellProperty(s, id) {
  const o = s.properties[id]; if (!o) return { ok: false };
  const p = PROPERTIES.find((q) => q.id === id), got = Math.round(o.value * 0.92);
  delete s.properties[id];
  gain(s, got, 'sonstiges');
  note(s, `${p.name} für ${got.toLocaleString('de-DE')} DH verkauft.`, 'info');
  return { ok: true, got };
}

export function takeLoan(s, amount) {
  const room = creditLimit(s) - s.loan - s.debt;
  if (amount > room) return { ok: false, why: 'Die Bank gibt nicht mehr Kredit.' };
  s.loan += amount; s.cash += amount;
  if ((s.flags.sonderkredit ?? 0) >= s.day) { addMod(s, 'zinsrabatt', 1, 24 * 30, 'Sonderkredit'); delete s.flags.sonderkredit; }
  note(s, `Kredit über ${amount.toLocaleString('de-DE')} DH aufgenommen (0,6 % Zinsen pro Tag).`, 'info');
  return { ok: true };
}
export function repayLoan(s, amount) {
  const a = Math.min(amount, s.loan + s.debt, Math.max(0, s.cash));
  if (a <= 0) return { ok: false, why: 'Nichts zu tilgen oder kein Geld.' };
  const d = Math.min(a, s.debt); s.debt -= d; s.loan -= a - d; s.cash -= a;
  note(s, `${Math.round(a).toLocaleString('de-DE')} DH getilgt.`, 'good');
  return { ok: true };
}

// ---------- Zeit ----------
/** Eine Spielstunde. Gibt neue Meldungen zurück. */
export function tickHour(s) {
  if (s.bankrupt) return [];
  if (isImmo(s)) return immoHour(s);
  const out = [];
  const e = estimate(s);
  const h = 1 / HOURS;
  for (const k in e.costs) pay(s, e.costs[k] * h, k);
  if (e.invest > 0 && s.cash > 0) { const inv = e.invest * h; pay(s, inv, 'ausbau'); s.fund += inv; }

  // Wachstum und Ernte
  const grow = e.effBase / (CYCLE_DAYS * HOURS), rects = fieldRects(s), harv = [], fx = []; let spoiled = 0;
  s.fields.forEach((f, i) => {
    const st = strainOf(f.strain);
    f.stage += grow * fieldGrow(s, f, rects[i]) / st.growth * (0.92 + 0.16 * ((i * 37) % 10) / 10);
    if (f.stage >= 1) {
      f.stage = 0;
      const yieldKg = fieldYield(s, f);
      const cap = storageCap(s), room = Math.max(0, cap - s.inventory), got = Math.min(room, yieldKg);
      const press = (UPGRADES.presse ? UPGRADES.presse.levels[s.upgrades.presse ?? 0].bonus : 0) + ((s.upgrades.presse ?? 0) ? ext(s, 'press') : 0) + hashPress(s);
      if (got > 0) s.invMult = (s.inventory * s.invMult + got * st.price * (1 + press) * (1 + (LAND[rects[i]?.parcel]?.price ?? 0))) / (s.inventory + got);
      s.inventory += got; s.today.harvestKg += got; s.stats.harvests++;
      if (got < yieldKg - 0.5) spoiled += yieldKg - got;
      else harv.push([i, got, st.name]);
      fx.push({ kind: 'anim', field: i, kg: got, strain: st.id });
    }
  });
  // Ernten einer Stunde zu einer Meldung zusammenfassen (bei vielen Feldern und hoher Geschwindigkeit)
  if (harv.length === 1) out.push(note(s, `Feld ${harv[0][0] + 1} geerntet: ${Math.round(harv[0][1])} kg ${harv[0][2]} ins Lager.`, 'harvest'));
  else if (harv.length > 1) { const names = [...new Set(harv.map((h) => h[2]))]; out.push(note(s, `${harv.length} Felder geerntet: ${Math.round(harv.reduce((a, h) => a + h[1], 0)).toLocaleString('de-DE')} kg ins Lager (${names.slice(0, 3).join(', ')}${names.length > 3 ? ' …' : ''}).`, 'harvest')); }
  if (spoiled > 0.5) out.push(note(s, `Lager voll: ${Math.round(spoiled).toLocaleString('de-DE')} kg Ernte verdorben.`, 'bad'));
  out.push(...fx);
  // Nachtclub: Einnahmen nur nachts (20–4 Uhr, 9 Stunden)
  if (s.club?.owned && (s.hour >= 20 || s.hour <= 4)) gain(s, clubIncome(s) / 9, 'club');
  // Schmuggel-Boote: um 3 Uhr nachts geht die Ware raus
  if (s.hour === 3 && (s.fleet?.level ?? 0) > 0) {
    const L = FLEET_LEVELS[s.fleet.level - 1], kg = Math.min(L.cap, Math.max(0, s.inventory) * 0.6);
    if (kg >= 1) {
      s.inventory -= kg; s.fleet.trips = (s.fleet.trips ?? 0) + 1;
      if (rand(s) < L.risk * (0.6 + s.attention / 100)) {
        s.fleet.caught = (s.fleet.caught ?? 0) + 1; s.attention = clamp(s.attention + 6);
        out.push(note(s, `Küstenwache hat ein Boot abgefangen: ${Math.round(kg)} kg verloren.`, 'bad'));
      } else {
        const val = kg * e.priceBase * s.invMult * L.price;
        gain(s, val, 'export'); s.today.soldKg += kg; s.attention = clamp(s.attention + kg * 0.002);
        out.push(note(s, `Boote zurück: ${Math.round(kg)} kg im Ausland verkauft, +${Math.round(val).toLocaleString('de-DE')} DH.`, 'good'));
      }
    }
  }
  // Frachthafen: an Abfahrtstagen legen die Frachter um 18 Uhr ab
  if (s.hour === 18 && (s.port?.level ?? 0) > 0 && portDay(s)) {
    const L = portLevels(s)[s.port.level - 1], kg = Math.min(L.cap, Math.max(0, s.inventory) * 0.8);
    if (kg >= 1) {
      const val = kg * e.priceBase * s.invMult * L.price;
      s.inventory -= kg; s.port.trips = (s.port.trips ?? 0) + 1; s.port.kg = (s.port.kg ?? 0) + kg; s.port.dh = (s.port.dh ?? 0) + val;
      gain(s, val, 'export'); s.today.soldKg += kg; s.attention = clamp(s.attention + kg * 0.0006);
      out.push(note(s, (s.world ?? 0) === TRUCK_WORLD ? `Lkw-Kolonne fährt ab: ${L.ships} Sattelzüge bringen ${Math.round(kg).toLocaleString('de-DE')} kg aufs Festland, +${Math.round(val).toLocaleString('de-DE')} DH.` : (s.world ?? 0) === RAIL_WORLD ? `${L.ships > 1 ? 'Güterzüge fahren' : 'Güterzug fährt'} ab: ${Math.round(kg).toLocaleString('de-DE')} kg ins Hinterland, +${Math.round(val).toLocaleString('de-DE')} DH.` : (s.world ?? 0) === RIVER_WORLD ? `Flussfrachter ${L.ships > 1 ? 'legen' : 'legt'} ab: ${Math.round(kg).toLocaleString('de-DE')} kg flussabwärts verschifft, +${Math.round(val).toLocaleString('de-DE')} DH.` : `Frachter ${L.ships > 1 ? 'legen' : 'legt'} ab: ${Math.round(kg).toLocaleString('de-DE')} kg in Containern verschifft, +${Math.round(val).toLocaleString('de-DE')} DH.`, 'good'));
    }
  }
  // Flughafen (Terra Grande): an Abflugtagen startet um 21 Uhr die Frachtmaschine
  { const L = GP.flughafen.levels[(s.gp?.flughafen ?? 0) - 1];
    if (L && (s.world ?? 0) === TERRA_WORLD && s.hour === 21 && s.day % L.every === 0) {
      const kg = Math.min(L.cap, Math.max(0, s.inventory) * 0.7);
      if (kg >= 1) {
        s.inventory -= kg; const A = (s.air ??= { trips: 0, kg: 0, dh: 0, caught: 0 }); A.trips++;
        if (rand(s) < L.risk * (0.6 + s.attention / 100)) { A.caught++; s.attention = clamp(s.attention + 5); out.push(note(s, `Zollkontrolle am Flughafen: ${Math.round(kg).toLocaleString('de-DE')} kg Luftfracht beschlagnahmt.`, 'bad')); }
        else { const val = kg * e.priceBase * s.invMult * L.price; A.kg += kg; A.dh += val; gain(s, val, 'export'); s.today.soldKg += kg; s.attention = clamp(s.attention + kg * 0.0005); out.push(note(s, `Frachtmaschine gestartet: ${Math.round(kg).toLocaleString('de-DE')} kg per Luftfracht ins Ausland, +${Math.round(val).toLocaleString('de-DE')} DH.`, 'good')); }
      }
    } }
  // Großprojekte: Touristen zahlen jede Stunde Eintritt (Freizeitpark, Safari, Resort …)
  { const sum = gpTourism(s); if (sum) gain(s, sum / HOURS, 'tourismus'); }
  // Rinderfarmen: sauberes Geld aus Fleisch, stündlich
  { const meat = plotSum(s, 'ranch', (L) => L.income); if (meat) gain(s, meat / HOURS, 'fleisch'); }
  // Außenfarmen liefern einmal am Tag
  if (s.hour === 16) for (const [id, o] of Object.entries(s.plots ?? {})) {
    const kg = plotFarmKg(s, id); if (!kg) continue;
    const st = strainOf(o.strain ?? 'beldia'), cap = storageCap(s), got = Math.min(Math.max(0, cap - s.inventory), kg);
    if (got > 0) s.invMult = (s.inventory * s.invMult + got * st.price) / (s.inventory + got);
    s.inventory += got; s.today.harvestKg += got;
    out.push(note(s, `${PLOTS[id].name}: ${Math.round(got)} kg ${st.name} angeliefert${got < kg - 0.5 ? ' – Lager voll, Rest verdorben' : ''}.`, got < kg - 0.5 ? 'bad' : 'harvest'));
  }
  if (s.halted > 0) s.halted--;

  // Langsame Anpassung an die Ziele
  s.satisfaction += (e.satTarget - s.satisfaction) * 0.03;
  s.quality += (e.qualityTarget - s.quality) * 0.02;
  s.equipment = clamp(s.equipment + e.equipPerDay / HOURS);
  s.attention = clamp(s.attention + (e.attnBase - e.attnDecay * s.attention) / HOURS);

  // Verkauf am Abend
  // Für den Online-Shop reservierter Bestand geht nicht an die Händler
  const reserved = s.shop?.open ? Math.min(s.inventory, storageCap(s) * (s.shop.stockPct ?? 25) / 100) : 0;
  if (s.hour === 18 && s.inventory - reserved > 0) {
    const kg = Math.min(s.inventory - reserved, e.salesCap);
    if (kg > 0.5) {
      s.inventory -= kg; s.today.soldKg += kg; s.stats.soldKg += kg;
      gain(s, kg * e.price, 'verkauf');
      s.attention = clamp(s.attention + kg * e.attnSales);
      const sn = note(s, `${Math.round(kg)} kg an Händler verkauft – ${Math.round(kg * e.price).toLocaleString('de-DE')} DH.`, 'sale'); out.push({ ...sn, dh: kg * e.price });
    }
  }

  // Ausfall bei schlechter Ausrüstung
  if (s.equipment < 18 && s.halted === 0 && !ext(s, 'noBreak') && rand(s) < 0.03) {
    s.halted = 18;
    out.push(note(s, 'Die Wasserpumpe ist ausgefallen – 18 Stunden kein Wachstum. Mehr Wartung!', 'bad'));
  }

  s.hour++;
  if (s.hour >= HOURS) { s.hour = 0; out.push(...endOfDay(s)); }
  s.mods = s.mods.filter((m) => m.until > absHour(s));
  return out;
}

/** Tagesabschluss: Immobilien, Markt, Ruf, Personal, Zinsen, Ausbau, Pleite */
export function endOfDay(s) {
  const out = [];
  for (const p of PROPERTIES) {
    const o = s.properties[p.id]; if (!o) continue;
    const inc = propertyIncome(s, p, true);
    gain(s, inc, 'immobilien'); o.earned += inc;
    o.value = Math.round(o.value * (1 + (rand(s) - 0.45) * 0.012 + (s.reputation - 50) / 100 * 0.002));
  }
  // Markt
  const m = s.market;
  m.trend = m.trend * 0.7 + (rand(s) - 0.5) * 0.6;
  m.price = Math.max(30, m.price + (BASE_PRICE - m.price) * 0.08 + m.trend * 4);
  m.demand = clamp(0.66 + 0.2 * Math.sin(s.day / 7 * Math.PI / 2) + (rand(s) - 0.5) * 0.12, 0.25, 1.1);
  // Ruf
  s.reputation = clamp(s.reputation + (s.quality - 55) * 0.02 + (s.satisfaction - 50) * 0.012 + (s.today.soldKg > 0 ? 0.1 : -0.15) + (s.upgrades.anwesen ?? 0) * 0.12 + Math.min(1.5, prestige(s) * 0.015) + (s.reputation < 90 ? BRAND_LEVELS[s.brand?.level ?? 0]?.rep ?? 0 : 0));
  // Personal: Kündigungen bei schlechter Stimmung
  if (s.workers.length && s.satisfaction < 30 && rand(s) < (30 - s.satisfaction) / 40) {
    const w = s.workers.reduce((a, b) => (workerSat(s, a) <= workerSat(s, b) ? a : b));
    s.workers.splice(s.workers.indexOf(w), 1);
    out.push(note(s, `${w.name} hat gekündigt – die Stimmung ist zu schlecht.`, 'bad'));
  }
  for (const w of s.workers) w.mood = clamp(w.mood + (rand(s) - 0.5) * 2, -15, 15);
  // Reserve bringt etwas Zins
  const r = reserveAmount(s) * 0.0004; if (r > 0) gain(s, r, 'sonstiges');
  // Minus wird zum Dispo
  if (s.cash < 0) { s.debt += -s.cash; s.cash = 0; out.push(note(s, `Konto im Minus – Dispo jetzt ${Math.round(s.debt).toLocaleString('de-DE')} DH (1,5 % pro Tag).`, 'bad')); }
  // Ausbau-Fonds baut automatisch neue Parzellen
  if (s.fields.length < maxFields(s) && s.fund >= fieldCost(s.fields.length)) {
    s.fund -= fieldCost(s.fields.length); s.fields.push({ stage: 0, strain: s.fields.at(-1)?.strain ?? 'beldia' });
    out.push(note(s, `Ausbau-Fonds: neue Parzelle angelegt (${s.fields.length} Felder).`, 'good'));
  }
  // Pleite?
  if (s.loan + s.debt > creditLimit(s)) {
    s.overLimitDays++;
    if (s.overLimitDays >= 3) { s.bankrupt = true; out.push(note(s, 'Die Bank kündigt alle Kredite. Dein Betrieb ist pleite.', 'bad')); }
    else out.push(note(s, `Schulden über dem Kreditrahmen! Noch ${3 - s.overLimitDays} Tag(e) bis zur Pleite.`, 'bad'));
  } else s.overLimitDays = 0;
  // Verlauf
  const inc = Object.values(s.today.income).reduce((a, b) => a + b, 0), exp = Object.values(s.today.exp).reduce((a, b) => a + b, 0);
  out.push(note(s, `Tag ${s.day} abgeschlossen: ${inc - exp >= 0 ? '+' : '−'}${Math.round(Math.abs(inc - exp)).toLocaleString('de-DE')} DH · ${Math.round(s.today.harvestKg)} kg geerntet · ${Math.round(s.today.soldKg)} kg verkauft`, 'day'));
  s.history.push({ day: s.day, income: Math.round(inc), expenses: Math.round(exp), profit: Math.round(inc - exp), cash: Math.round(s.cash), worth: netWorth(s), d: s.today });
  if (s.history.length > 30) s.history.shift();
  s.today = emptyDay();
  s.day++;
  return out;
}
