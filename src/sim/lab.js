// Untergrund-Labor: Räume ausbauen, Wissenschaftler einstellen, im DNA-Editor eigene Sorten entwerfen.
// Jede Gen-Änderung kostet Stabilität; die Synthese dauert und kann scheitern. Reine Spielmechanik.

import { clamp, rand, pay, note, freeCash, absHour, gate, needWorld } from './economy.js';
import { strainOf, setCustom, STRAINS, UPGRADES } from './data.js';

export const ROOMS = [
  { name: 'Kein Labor', cost: 0 },
  { name: 'Bunker mit Aufzug', cost: 30000, text: 'Ein Schacht unter dem Hof, Aufzug und der Mischkessel. Ab jetzt kannst du Sorten mischen.', bonus: 0, edits: 3 },
  { name: 'Gen-Labor', cost: 60000, text: 'Mikroskope, Sequenzer, Kühlschränke. Weniger Fehlschläge, öfter Mutationen, kürzere Abkühlung.', bonus: 8, edits: 5 },
  { name: 'Klimakammern', cost: 110000, text: 'Gläserne Wachstumskammern mit Speziallicht. Noch mehr Mutationen, der Kessel ist schneller bereit.', bonus: 14, edits: 6 },
  { name: 'Hochsicherheits-Labor', cost: 200000, text: 'Zentrifugen, Serverraum, Reinraum. Die besten Chancen auf mythische Sorten.', bonus: 22, edits: 8 },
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
  { const g = gate(s, ROOMS.length - 1, lab.level + 1); if (g) return g; }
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

// ---------- Mischkessel: Sorten reinwerfen, mischen, überraschen lassen ----------
export const MAX_CUSTOM = 40, MIX_MAX = 8;
export const MUTATIONS = {
  neon:   { name: 'Neonblüte', text: 'Leuchtend grüne Buds, die nachts schimmern.', bud: [0.55, 1, 0.25], tint: [0.15, 0.85, 0.35], fx: { price: 1.15 } },
  gold:   { name: 'Goldblüte', text: 'Goldene Buds. Händler zahlen deutlich mehr.', bud: [1, 0.8, 0.2], tint: [0.55, 0.5, 0.15], fx: { price: 1.4 } },
  riese:  { name: 'Riesenwuchs', text: 'Wächst riesig und bringt viel mehr Ertrag.', fx: { h: 1.45, w: 1.25, yield: 1.35, growth: 1.08 } },
  frost:  { name: 'Frostkönig', text: 'Eisblaue Blätter, dick mit Kristallen besetzt.', bud: [0.9, 1, 1], tint: [0.45, 0.68, 0.8], fx: { frost: 1, care: -10 } },
  geist:  { name: 'Geisterpflanze', text: 'Dunkel und fast geruchlos – fällt kaum auf.', bud: [0.4, 0.42, 0.45], tint: [0.1, 0.13, 0.12], fx: { attn: 0.55 } },
  feuer:  { name: 'Feuerblüte', text: 'Glutrote Buds, wächst im Eiltempo.', bud: [1, 0.35, 0.12], tint: [0.45, 0.2, 0.1], fx: { growth: 0.78 } },
  // Exoten: eigenes Aussehen auf dem Feld, selten (etwa jede 15. Mischung mit passendem Zeug)
  kristall:  { name: 'Kristallblüte', exotic: true, text: 'Aus den Blüten wachsen durchsichtige, leuchtende Kristalle.', bud: [0.75, 0.92, 1], tint: [0.32, 0.55, 0.6], fx: { price: 1.3, frost: 0.6 } },
  regenbogen:{ name: 'Regenbogen', exotic: true, text: 'Jede Blütenetage in einer anderen Farbe – von Rot bis Violett.', bud: [1, 0.55, 0.3], tint: [0.36, 0.62, 0.3], fx: { price: 1.22, yield: 1.08 } },
  drache:    { name: 'Drachenfrucht', exotic: true, text: 'Pinke Blüten mit grünen Stacheln, wie eine Drachenfrucht.', bud: [1, 0.25, 0.6], tint: [0.3, 0.6, 0.28], fx: { yield: 1.18, price: 1.12 } },
  goldregen: { name: 'Goldregen', exotic: true, top: true, text: 'Blüten aus purem Gold mit Diamant-Spitzen – von jeder Pflanze tropft goldener Regen.', bud: [1, 0.78, 0.22], tint: [0.5, 0.48, 0.18], fx: { price: 1.6, yield: 1.05 }, minPrice: 2.4 },
  neonpuls:  { name: 'Neonpuls', exotic: true, text: 'Die Blüten leuchten und pulsieren im Takt.', bud: [0.2, 1, 0.9], tint: [0.12, 0.35, 0.4], fx: { price: 1.35, attn: 1.12 } },
  // Sammler-Exoten (Welt 7, nur per Rezept, immer mythisch): eigene Optik, leuchten nachts, Platz im Sammlergarten
  herz:      { name: 'Amazonas-Herz', exotic: true, top: true, collector: true, text: 'Türkis leuchtende Blätter, ein pulsierender Lichtkern und schwebende Funken.', bud: [0.3, 1, 0.92], tint: [0.1, 0.62, 0.6], fx: { price: 1.45, yield: 1.1 }, minPrice: 2.5 },
  galaxie:   { name: 'Galaxieblüte', exotic: true, top: true, collector: true, text: 'Dunkelviolette Blätter voller kleiner Sterne, ein Lichtring kreist um die Blüte.', bud: [0.62, 0.38, 1], tint: [0.2, 0.08, 0.32], fx: { price: 1.5, attn: 0.85 }, minPrice: 2.6 },
  diamantkrone: { name: 'Diamantkrone', exotic: true, top: true, collector: true, text: 'Durchsichtige Kristallblätter an einem silbernen Stamm, die in der Sonne funkeln.', bud: [0.92, 0.98, 1], tint: [0.72, 0.8, 0.86], fx: { price: 1.6, frost: 1 }, minPrice: 2.7 },
  phoenix:   { name: 'Phönixblüte', exotic: true, top: true, collector: true, text: 'Orange-goldene Blätter, aus der Blüte steigen Glutfunken auf.', bud: [1, 0.55, 0.12], tint: [0.78, 0.36, 0.08], fx: { price: 1.55, growth: 0.85 }, minPrice: 2.8 },
};
export const isExotic = (st) => !!MUTATIONS[st?.mutation]?.exotic;
/** Alle Exoten in fester Reihenfolge (Plätze im Sammlergarten) */
export const EXOTICS = Object.keys(MUTATIONS).filter((k) => MUTATIONS[k].exotic);
/** Entdeckte Exoten dieses Spielstands: { mutation: { day, name, id } } – auch aus älteren Spielständen (eigene Sorten) */
export function collectionOf(s) {
  const c = { ...(s.collection ?? {}) };
  for (const st of s.custom ?? []) if (MUTATIONS[st.mutation]?.exotic && !c[st.mutation]) c[st.mutation] = { day: null, name: st.name, id: st.id };
  return c;
}
// ---------- Aromen: werden vererbt und gemischt, färben die Blüte leicht ein, wirken ein wenig auf die Werte ----------
export const AROMAS = {
  zitrus:   { name: 'Zitrus', word: ['Lemon', 'Zitrus', 'Lime', 'Citron'], col: [0.92, 0.9, 0.45], fx: { price: 1.04 } },
  beere:    { name: 'Beere', word: ['Berry', 'Blueberry', 'Beeren', 'Grape'], col: [0.6, 0.38, 0.72], fx: { price: 1.03, yield: 1.02 } },
  diesel:   { name: 'Diesel', word: ['Diesel', 'Fuel', 'Gas', 'Sour'], col: [0.62, 0.7, 0.5], fx: { yield: 1.05, attn: 1.05 } },
  erde:     { name: 'Erde', word: ['Earth', 'Hash', 'Kush', 'Moos'], col: [0.66, 0.56, 0.38], fx: { care: -3 } },
  kiefer:   { name: 'Kiefer', word: ['Pine', 'Kiefer', 'Forest', 'Cedar'], col: [0.55, 0.78, 0.5], fx: { frost: 0.1 } },
  suess:    { name: 'Süß', word: ['Candy', 'Sugar', 'Gelato', 'Cake'], col: [0.95, 0.66, 0.78], fx: { price: 1.06 } },
  wuerzig:  { name: 'Würzig', word: ['Spice', 'Pepper', 'Chili', 'Zimt'], col: [0.86, 0.5, 0.32], fx: { growth: 0.97 } },
  tropisch: { name: 'Tropisch', word: ['Mango', 'Papaya', 'Tropic', 'Ananas'], col: [0.96, 0.62, 0.28], fx: { yield: 1.04 } },
};
const AROMA_KEYS = Object.keys(AROMAS);
/** Aromen aus der Zutatenkiste */
const ITEM_AROMA = { minze: 'kiefer', honig: 'suess', kaffee: 'erde', chili: 'wuerzig', rose: 'beere', orange: 'zitrus', safran: 'wuerzig', knoblauch: 'wuerzig', gummi: 'suess', altoel: 'diesel', lavendel: 'beere', vanille: 'suess', zimt: 'wuerzig', kakao: 'erde', kokos: 'tropisch', energy: 'zitrus', asche: 'diesel', batterie: 'diesel', sternfrucht: 'tropisch', pitaya: 'tropisch', eis: 'kiefer', salz: 'kiefer', tinte: 'erde' };
/** Aroma einer Sorte (Grundsorten und alte eigene Sorten bekommen ein festes, aus dem Namen abgeleitetes Aroma) */
export function aromaOf(st) {
  if (st?.aroma?.length) return st.aroma;
  let h = 0; for (const c of String(st?.id ?? '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return [AROMA_KEYS[h % 8], AROMA_KEYS[(h >>> 3) % 8 === h % 8 ? (h + 3) % 8 : (h >>> 3) % 8]];
}
export const aromaText = (st) => aromaOf(st).map((k) => AROMAS[k].name).join(' & ');
// Namen: Teile der Eltern, Aromawörter, typische Endungen
const NAME_PRE = ['Atlas', 'Rif', 'Sahara', 'Mond', 'Kasbah', 'Zeder', 'Saphir', 'Sturm', 'Taziri', 'Oasen', 'Medina', 'Mitternachts', 'Gewitter', 'Kobalt', 'Smaragd', 'Purple', 'White', 'Black', 'Golden', 'Royal', 'Wedding', 'Sunset', 'Cosmic', 'Super', 'Northern', 'Velvet', 'Dutch', 'Thunder', 'Electric', 'Sky'];
const NAME_SUF = ['Kush', 'Haze', 'OG', 'Cookies', 'Gelato', 'Runtz', 'Cake', 'Dream', 'Diesel', 'Glue', 'Punch', 'Sherbet', 'Skunk', 'Widow', 'Cheese', 'Breath', 'Mints', 'Pie', 'Cream', 'Zkittlez', 'Frost', 'Glow', 'Express', 'Fire', 'Cherry', 'Banana', 'Truffle', 'Sorbet', 'Wreck', 'Jack'];
const NAME_TAIL = [...Array(24).fill(''), ' #2', ' #5', ' #7', ' Auto', ' XL', ' Reserve', ' V2', ' Extra'];
function strainName(s, P, aroma, mut) {
  const pick = (a) => a[Math.floor(rand(s) * a.length)], words = (n) => String(n).replace(/^Koka /, '').split(/\s+/).filter((w) => w.length > 1 && !/^#|\d/.test(w));
  const pw = P.flatMap((p) => words(p.name)), aw = AROMAS[aroma[0]].word;
  const r = rand(s);
  let n;
  if (mut) n = `${pick(rand(s) < 0.5 ? aw : NAME_PRE)} ${MUTATIONS[mut].name.replace(/blüte|wuchs|könig|pflanze/i, '') || pick(NAME_SUF)}`;
  else if (r < 0.25 && pw.length >= 2) n = `${pw[0]} ${pw[pw.length - 1]}`;                         // Mischung der Elternnamen
  else if (r < 0.5) n = `${pick(aw)} ${pick(NAME_SUF)}`;                                             // Aroma + Endung
  else if (r < 0.7 && pw.length) n = `${pick(pw)} ${pick(NAME_SUF)}`;                                // Elternteil + Endung
  else if (r < 0.85) n = `${pick(NAME_PRE)} ${pick(aw)}`;                                           // Vorsilbe + Aroma
  else n = `${pick(NAME_PRE)} ${pick(NAME_SUF)}`;
  n = n.replace(/\b(\w+) \1\b/i, '$1') + pick(NAME_TAIL);
  return n.trim();
}
const NAME_A = ['Atlas', 'Rif', 'Sahara', 'Nebel', 'Mond', 'Kasbah', 'Zeder', 'Saphir', 'Sturm', 'Wüsten', 'Taziri', 'Oasen', 'Kristall', 'Dünen', 'Medina', 'Mitternachts', 'Gewitter', 'Safran', 'Kobalt', 'Smaragd'];
const NAME_B = ['Kush', 'Haze', 'Frost', 'Traum', 'Glut', 'Diesel', 'Blüte', 'Nebel', 'Sorbet', 'Fieber', 'Zauber', 'Krone', 'Funke', 'Wolke', 'Rausch', 'Juwel', 'Sturm', 'Glanz'];
/** Wann der Kessel wieder bereit ist (absolute Spielstunde) und wie lange eine Abkühlung dauert */
export const mixCooldown = (s) => Math.max(1, Math.round(8 / (1 + (ensureLab(s).level - 1) * 0.35) / (1 + ensureLab(s).sci * 0.12) / (1 + (UPGRADES.solar.levels[s.upgrades.solar ?? 0].lab ?? 0))));
export const mixReadyIn = (s) => Math.max(0, (ensureLab(s).mixReady ?? 0) - absHour(s));

/** ids = Sorten im Kessel (Wiederholungen erlaubt). Ergebnis: neue Sorte, Mutation oder Fehlschlag. */
// Zeug aus der Kiste: liegt immer gratis bereit. Spielnamen, alles erfunden.
// col = Farbe in der Brühe, fx = Multiplikator (frost/care werden addiert), chaos/junk/mut = mehr Wildheit, Fehlschläge, Mutationen, pref = bevorzugte Mutation
export const ITEMS = {
  minze:     { name: 'Minze', col: [0.55, 0.95, 0.7], fx: { frost: 0.15 }, pref: 'frost' },
  honig:     { name: 'Honig', col: [1, 0.75, 0.2], fx: { price: 1.05 }, pref: 'gold' },
  kaffee:    { name: 'Kaffeebohnen', col: [0.35, 0.2, 0.1], fx: { growth: 0.94 } },
  chili:     { name: 'Chili', col: [1, 0.15, 0.1], fx: { price: 1.04, attn: 1.08 }, pref: 'feuer' },
  rose:      { name: 'Rosenblätter', col: [1, 0.45, 0.65], fx: { attn: 0.95 } },
  salz:      { name: 'Meersalz', col: [0.92, 0.96, 1], fx: { frost: 0.2 } },
  orange:    { name: 'Orangenschale', col: [1, 0.55, 0.1], fx: { yield: 1.05 } },
  safran:    { name: 'Safran', col: [0.95, 0.6, 0.1], fx: { price: 1.06 }, pref: 'gold' },
  knoblauch: { name: 'Knoblauch', col: [0.95, 0.93, 0.85], fx: { yield: 1.03, attn: 1.1 } },
  glitzer:   { name: 'Glitzerstaub', col: [0.7, 1, 0.4], mut: 0.06, pref: 'neon' },
  gummi:     { name: 'Gummibärchen', col: [1, 0.3, 0.4], chaos: 0.05 },
  altoel:    { name: 'Altöl', col: [0.15, 0.12, 0.08], chaos: 0.04, junk: 0.12 },
  kristalle: { name: 'Blaue Kristalle', col: [0.3, 0.75, 1], fx: { price: 1.07, attn: 1.2 }, chaos: 0.18, junk: 0.08, mut: 0.06, wild: true },
  pulver:    { name: 'Weißes Pulver', col: [1, 1, 1], fx: { price: 1.05, attn: 1.25 }, chaos: 0.12, junk: 0.05, mut: 0.03, wild: true },
  pillen:    { name: 'Rote Pillen', col: [1, 0.2, 0.3], chaos: 0.1, junk: 0.06, mut: 0.1, wild: true },
  schleim:   { name: 'Grüner Schleim', col: [0.4, 1, 0.2], chaos: 0.1, junk: 0.04, pref: 'neon', wild: true },
  lavendel:  { name: 'Lavendel', col: [0.65, 0.5, 1], fx: { attn: 0.93 } },
  vanille:   { name: 'Vanille', col: [0.98, 0.9, 0.7], fx: { price: 1.04 }, pref: 'gold' },
  zimt:      { name: 'Zimtstangen', col: [0.6, 0.35, 0.15], fx: { yield: 1.03 } },
  kakao:     { name: 'Kakao', col: [0.4, 0.22, 0.12], fx: { growth: 0.95 } },
  kokos:     { name: 'Kokosraspel', col: [0.96, 0.94, 0.9], fx: { yield: 1.04 } },
  eis:       { name: 'Eiswürfel', col: [0.75, 0.92, 1], fx: { frost: 0.25 }, pref: 'frost' },
  goldflock: { name: 'Goldflocken', col: [1, 0.85, 0.3], fx: { price: 1.08 }, pref: 'gold' },
  duenger:   { name: 'Riesen-Dünger', col: [0.45, 0.6, 0.2], fx: { yield: 1.08 }, chaos: 0.04, pref: 'riese' },
  energy:    { name: 'Energydrink', col: [0.2, 0.9, 0.95], fx: { growth: 0.9, attn: 1.05 }, chaos: 0.06 },
  asche:     { name: 'Vulkanasche', col: [0.3, 0.28, 0.3], fx: { price: 1.03 }, chaos: 0.05, pref: 'feuer' },
  knicklicht:{ name: 'Knicklicht', col: [0.9, 1, 0.2], mut: 0.07, pref: 'neon' },
  nebel:     { name: 'Flasche Nebel', col: [0.85, 0.88, 0.95], fx: { attn: 0.9 }, mut: 0.05, pref: 'geist' },
  mondstaub: { name: 'Mondstaub', col: [0.8, 0.8, 1], mut: 0.08, pref: 'geist' },
  tinte:     { name: 'Tintenfisch-Tinte', col: [0.1, 0.1, 0.2], chaos: 0.08, pref: 'geist' },
  batterie:  { name: 'Alte Batterie', col: [0.2, 0.6, 0.3], chaos: 0.12, junk: 0.1, mut: 0.08, wild: true },
  sternfrucht:{ name: 'Sternfrucht', col: [1, 0.9, 0.3], fx: { price: 1.03, yield: 1.02 } },
  quarz:     { name: 'Bergkristall', col: [0.85, 0.95, 1], pref: 'kristall' },
  prisma:    { name: 'Prisma-Splitter', col: [1, 0.6, 0.9], pref: 'regenbogen' },
  pitaya:    { name: 'Drachenfrucht', col: [1, 0.2, 0.55], fx: { yield: 1.03 }, pref: 'drache' },
  neonroehre:{ name: 'Neonröhre', col: [0.2, 1, 0.9], pref: 'neonpuls' },
  diamant:   { name: 'Diamantstaub', col: [0.92, 0.98, 1], fx: { price: 1.02 }, pref: 'goldregen' },
  leuchtmoos:{ name: 'Leuchtmoos', col: [0.3, 1, 0.9], fx: { yield: 1.02 }, pref: 'herz' },
  sternenstaub:{ name: 'Sternenstaub', col: [0.55, 0.38, 1], fx: { attn: 0.96 }, pref: 'galaxie' },
  silbererz: { name: 'Silbererz', col: [0.85, 0.88, 0.92], fx: { price: 1.02 }, pref: 'diamantkrone' },
  phoenixfeder:{ name: 'Phönixfeder', col: [1, 0.5, 0.1], fx: { growth: 0.97 }, pref: 'phoenix' },
};
// ---------- Rezeptbuch: gekaufte Rezepte garantieren eine Mutation oder eine Mindest-Seltenheit ----------
// n = Anzahl verschiedener eigener Sorten, items = nötiges Zeug aus der Kiste, world = ab welcher Welt (Index)
export const RECIPES = [
  { id: 'goldrausch', name: 'Goldrausch', crop: 'hanf', n: 2, items: ['goldflock', 'honig'], mut: 'gold', cost: 200000, world: 0 },
  { id: 'eiszeit', name: 'Eiszeit', crop: 'hanf', n: 2, items: ['eis', 'minze'], mut: 'frost', cost: 200000, world: 0 },
  { id: 'neonnacht', name: 'Neon-Nacht', crop: 'hanf', n: 2, items: ['knicklicht', 'glitzer'], mut: 'neon', cost: 300000, world: 0 },
  { id: 'feuerkuss', name: 'Feuerkuss', crop: 'hanf', n: 2, items: ['chili', 'asche'], mut: 'feuer', cost: 300000, world: 0 },
  { id: 'geisterstunde', name: 'Geisterstunde', crop: 'hanf', n: 2, items: ['mondstaub', 'nebel'], mut: 'geist', cost: 450000, world: 0 },
  { id: 'riesenwuchs', name: 'Riesenwuchs', crop: 'hanf', n: 2, items: ['duenger', 'kokos'], mut: 'riese', cost: 450000, world: 0 },
  { id: 'meisterstueck', name: 'Meisterstück', crop: 'hanf', n: 3, items: ['safran', 'vanille'], min: 2, safe: true, cost: 1200000, world: 1 },
  { id: 'kronjuwel', name: 'Kronjuwel', crop: 'hanf', n: 4, items: ['goldflock', 'safran', 'sternfrucht'], min: 3, safe: true, cost: 4000000, world: 2 },
  { id: 'mythos', name: 'Mythos', crop: 'hanf', n: 3, items: ['mondstaub', 'knicklicht', 'kristalle'], min: 3, anyMut: true, safe: true, cost: 9000000, world: 3 },
  { id: 'kristallnacht', name: 'Kristallnacht', crop: 'hanf', n: 2, items: ['quarz', 'eis'], mut: 'kristall', cost: 1500000, world: 0 },
  { id: 'prisma', name: 'Prisma', crop: 'hanf', n: 2, items: ['prisma', 'glitzer'], mut: 'regenbogen', cost: 1500000, world: 0 },
  { id: 'drachenei', name: 'Drachenei', crop: 'hanf', n: 2, items: ['pitaya', 'chili'], mut: 'drache', cost: 3000000, world: 1 },
  { id: 'goldregen', name: 'Goldregen', crop: 'hanf', n: 3, items: ['diamant', 'goldflock'], mut: 'goldregen', min: 4, safe: true, cost: 40000000, world: 5 },
  { id: 'neonrausch', name: 'Neonrausch', crop: 'hanf', n: 2, items: ['neonroehre', 'knicklicht'], mut: 'neonpuls', cost: 3000000, world: 1 },
  { id: 'waldherz', name: 'Herz des Waldes', crop: 'hanf', n: 3, items: ['leuchtmoos', 'kokos'], mut: 'herz', min: 4, safe: true, cost: 25e6, world: 6 },
  { id: 'sternennacht', name: 'Sternennacht', crop: 'hanf', n: 3, items: ['sternenstaub', 'mondstaub'], mut: 'galaxie', min: 4, safe: true, cost: 35e6, world: 6 },
  { id: 'kronschliff', name: 'Kronschliff', crop: 'hanf', n: 3, items: ['silbererz', 'diamant', 'quarz'], mut: 'diamantkrone', min: 4, safe: true, cost: 50e6, world: 6 },
  { id: 'phoenixfeuer', name: 'Phönixfeuer', crop: 'hanf', n: 4, items: ['phoenixfeder', 'asche', 'goldflock'], mut: 'phoenix', min: 4, safe: true, cost: 75e6, world: 6 },
  { id: 'andensonne', name: 'Andensonne', crop: 'koka', n: 2, items: ['goldflock', 'sternfrucht'], mut: 'gold', cost: 1500000, world: 2 },
  { id: 'nebelgeist', name: 'Nebelgeist', crop: 'koka', n: 2, items: ['nebel', 'lavendel'], mut: 'geist', cost: 1500000, world: 2 },
  { id: 'kokakoenig', name: 'Koka-König', crop: 'koka', n: 3, items: ['safran', 'vanille'], min: 2, safe: true, cost: 3000000, world: 2 },
];
const RAR_NAME = ['Gewöhnlich', 'Selten', 'Episch', 'Legendär', 'Mythisch'];
/** Kurzbeschreibung der Wirkung */
export const recipeEffect = (r) => [r.mut ? `${MUTATIONS[r.mut].name} garantiert` : r.anyMut ? 'Mutation garantiert' : '', r.min ? `mind. ${RAR_NAME[r.min]}` : '', r.safe ? 'kein Fehlschlag' : ''].filter(Boolean).join(' · ');
export function buyRecipe(s, id) {
  const r = RECIPES.find((x) => x.id === id);
  if (!r) return { ok: false };
  s.recipes ??= [];
  if (s.recipes.includes(id)) return { ok: false, why: 'Hast du schon.' };
  { const g = needWorld(s, r.world); if (g) return g; }
  if (freeCash(s) < r.cost) return { ok: false, why: `Zu wenig freies Geld (${r.cost.toLocaleString('de-DE')} DH).` };
  pay(s, r.cost, 'kaeufe'); s.recipes.push(id);
  note(s, `Rezeptbuch: „${r.name}“ gekauft.`, 'good', 'betrieb');
  return { ok: true };
}
/** Welches gekaufte Rezept passt zum Kessel-Inhalt? (das genaueste) */
export function matchRecipe(s, ids) {
  const sIds = [...new Set((ids ?? []).filter((id) => !isItem(id)))], its = new Set((ids ?? []).filter(isItem).map((id) => String(id).slice(3)));
  const crop = sIds.length && sIds.every((id) => strainOf(id).crop === 'koka') ? 'koka' : 'hanf';
  return RECIPES.filter((r) => (s.recipes ?? []).includes(r.id) && r.crop === crop && sIds.length >= r.n && r.items.every((k) => its.has(k)))
    .sort((a, b) => b.items.length + b.n - a.items.length - a.n)[0] ?? null;
}
/** Zutaten für ein Rezept: die besten eigenen Sorten der passenden Art plus das Zeug */
export function recipeFill(s, id) {
  const r = RECIPES.find((x) => x.id === id); if (!r) return null;
  const own = [...new Set(s.strains)].filter((x) => (strainOf(x).crop === 'koka') === (r.crop === 'koka'));
  if (own.length < r.n) return { why: `Du brauchst ${r.n} verschiedene ${r.crop === 'koka' ? 'Koka-Sorten' : 'Hanf-Sorten'}.` };
  const best = own.map(strainOf).sort((a, b) => b.price * b.yield / b.growth - a.price * a.yield / a.growth).slice(0, r.n).map((x) => x.id);
  return { ids: [...best, ...r.items.map((k) => `it:${k}`)] };
}
export const isItem = (id) => typeof id === 'string' && id.startsWith('it:');
export const itemOf = (id) => ITEMS[String(id).slice(3)];

/** ids = Sorten und Zeug im Kessel (Wiederholungen erlaubt). Ergebnis: neue Sorte, Mutation oder Fehlschlag. */
export function mixStrains(s, ids) {
  const lab = ensureLab(s);
  if (!lab.level) return { ok: false, why: 'Erst das Labor bauen.' };
  const sIds = (ids ?? []).filter((id) => !isItem(id)), its = (ids ?? []).filter(isItem).map(itemOf);
  if (!sIds.length || ids.length < 2) return { ok: false, why: 'Mindestens eine Sorte und noch etwas dazu.' };
  if (ids.length > MIX_MAX) return { ok: false, why: `Höchstens ${MIX_MAX} Sachen passen in den Kessel.` };
  if (its.some((x) => !x)) return { ok: false, why: 'Unbekanntes Zeug.' };
  if (sIds.some((id) => !s.strains.includes(id))) return { ok: false, why: 'Nur eigene Sorten können gemischt werden.' };
  { const kinds = new Set(sIds.map((id) => strainOf(id).crop === 'koka')); if (kinds.size > 1) return { ok: false, why: 'Koka nur mit Koka mischen – Hanf und Koka vertragen sich nicht im Kessel.' }; }
  if (mixReadyIn(s) > 0) return { ok: false, why: `Der Kessel kühlt noch ${mixReadyIn(s)} h ab.` };
  if ((s.custom?.length ?? 0) >= MAX_CUSTOM) return { ok: false, why: `Dein Sortenbuch ist voll (${MAX_CUSTOM} eigene Sorten). Verwirf eine im Sortenbuch.` };
  lab.mixReady = absHour(s) + mixCooldown(s);
  const P = sIds.map(strainOf), distinct = new Set(ids).size, n = P.length;
  const sum = (k) => its.reduce((a, x) => a + (x[k] ?? 0), 0);
  const avg = (k) => P.reduce((a, p) => a + p[k], 0) / n;
  const chaos = 0.06 + 0.05 * (distinct - 1) + 0.015 * (ids.length - 2) + sum('chaos');
  const jit = () => (rand(s) + rand(s) + rand(s) - 1.5) * 2 * chaos;   // grob normalverteilt, wilder mit mehr Zeug
  // Fehlschlag?
  const junk = 0.05 + 0.025 * (distinct - 1) - lab.level * 0.01 + sum('junk');
  const rec = matchRecipe(s, ids);
  if (!rec?.safe && rand(s) < junk) { lab.fails = (lab.fails ?? 0) + 1; return { ok: true, junk: true, text: ['Grüner Rauch. Riecht nach nassem Teppich.', 'Der Kessel hustet einen braunen Klumpen aus.', 'Blubb. Das war wohl nichts.', 'Eine Stinkwolke zieht durchs Labor.', 'Es zischt, es knallt – übrig bleibt eine schwarze Pfütze.'][Math.floor(rand(s) * 5)] }; }
  const colMix = (k) => [0, 1, 2].map((c) => clamp((P.reduce((a, p) => a + (p[k] ?? p.tint)[c], 0) + its.reduce((a, x) => a + x.col[c] * (k === 'bud' ? 1 : 0.5), 0)) / (n + its.length * (k === 'bud' ? 1 : 0.5)) + (rand(s) - 0.5) * Math.min(0.5, chaos) * 0.9, 0, 1));
  // Vererbung: jede Eigenschaft kommt von einem Elternteil (nicht der Durchschnitt), manchmal ein Ausreißer
  const inh = (k) => { const v = P[Math.floor(rand(s) * n)][k], r = rand(s); return r < 0.06 ? v * (0.72 + rand(s) * 0.12) : r < 0.12 ? v * (1.16 + rand(s) * 0.22) : v; };
  void avg;
  let st = {
    growth: clamp(inh('growth') * (1 + jit() * 0.7), 0.6, 1.6), yield: clamp(inh('yield') * (1 + jit() * 0.7), 0.6, 2.2), price: clamp(inh('price') * (1 + jit() * 0.8), 0.6, 2.8),
    attn: clamp(inh('attn') * (1 + jit() * 0.7), 0.4, 1.6), care: Math.round(clamp(inh('care') * (1 + jit() * 0.5), 5, 85)), h: clamp(inh('h') * (1 + jit() * 0.6), 0.6, 1.9), w: clamp(inh('w') * (1 + jit() * 0.5), 0.7, 1.6),
    frost: clamp(Math.max(...P.map((p) => p.frost)) * (0.85 + rand(s) * 0.35), 0, 1), tint: colMix('tint'), bud: colMix('bud'), late: rand(s) < 0.3 ? P.find((p) => p.late)?.late ?? null : null,
  };
  for (const x of its) for (const [k, v] of Object.entries(x.fx ?? {})) st[k] = k === 'frost' ? clamp(st.frost + v, 0, 1) : k === 'care' ? st.care + v : st[k] * v;
  // Aroma: Eltern (Hauptaroma zählt doppelt) und Zutaten, selten taucht ein ganz neues auf
  const aw = {}; for (const p of P) { const a = aromaOf(p); aw[a[0]] = (aw[a[0]] ?? 0) + 2; if (a[1]) aw[a[1]] = (aw[a[1]] ?? 0) + 1; }
  for (const id of ids.filter(isItem)) { const a = ITEM_AROMA[String(id).slice(3)]; if (a) aw[a] = (aw[a] ?? 0) + 2.5; }
  if (rand(s) < 0.1) { const a = AROMA_KEYS[Math.floor(rand(s) * 8)]; aw[a] = (aw[a] ?? 0) + 3; }
  const wpick = (ex) => { const L = Object.entries(aw).filter(([k]) => k !== ex), sum = L.reduce((a, [, v]) => a + v, 0); let r = rand(s) * sum; for (const [k, v] of L) { r -= v; if (r <= 0) return k; } return L[0]?.[0] ?? AROMA_KEYS[Math.floor(rand(s) * 8)]; };
  const a1 = wpick(null), aroma = [a1, wpick(a1)];
  for (const k of aroma.slice(0, 1)) for (const [f, v] of Object.entries(AROMAS[k].fx)) st[f] = f === 'frost' ? clamp(st.frost + v, 0, 1) : f === 'care' ? st.care + v : st[f] * v;
  st.bud = st.bud.map((v, i) => clamp(v * 0.7 + AROMAS[a1].col[i] * 0.3, 0, 1));   // Blüte färbt sich leicht nach dem Aroma
  // Mutation?
  let mut = null;
  if (rec?.mut || rec?.anyMut || rand(s) < 0.1 + 0.02 * Math.min(8, distinct) + lab.level * 0.02 + sum('mut')) {
    const keys = Object.keys(MUTATIONS).filter((k) => !MUTATIONS[k].exotic), prefs = its.map((x) => x.pref).filter((k) => k && !MUTATIONS[k]?.exotic);
    mut = rec?.mut ?? (prefs.length && rand(s) < 0.6 ? prefs[Math.floor(rand(s) * prefs.length)] : keys[Math.floor(rand(s) * keys.length)]);
  }
  // Exoten: mit passendem Zeug etwa jede 15. Mischung, sonst sehr selten (nicht bei Koka)
  if (!rec?.mut && P[0].crop !== 'koka') {
    const ex = its.map((x) => x.pref).filter((k) => MUTATIONS[k]?.exotic && !MUTATIONS[k].top);   // Goldregen nur per Rezept
    if (rand(s) < (ex.length ? 0.068 : 0.006)) mut = ex.length ? ex[Math.floor(rand(s) * ex.length)] : ['kristall', 'regenbogen', 'drache', 'neonpuls'][Math.floor(rand(s) * 4)];
  }
  if (mut) {
    const m = MUTATIONS[mut];
    for (const [k, v] of Object.entries(m.fx)) st[k] = k === 'frost' ? v : k === 'care' ? Math.max(5, st.care + v) : st[k] * v;
    if (m.tint) st.tint = m.tint; if (m.bud) st.bud = m.bud;
    if (m.minPrice) st.price = Math.max(st.price, m.minPrice + rand(s) * 0.25);
  }
  if (P[0].crop !== 'koka') naturalize(s, st, P, mut);
  const score = (st.price * st.yield / st.growth) / (P.reduce((a, p) => a + p.price * p.yield / p.growth, 0) / n);
  const TIERS = ['gewoehnlich', 'selten', 'episch', 'legendaer', 'mythisch'];
  let tier = score > 1.4 ? 3 : score > 1.22 ? 2 : score > 1.08 ? 1 : 0;
  if (mut) tier = Math.max(1, tier + 1);
  if (MUTATIONS[mut]?.exotic) tier = Math.max(3, tier);
  if (tier >= 4 && !(mut && score > 1.3)) tier = 3;
  if (rec?.min) tier = Math.max(tier, rec.min);
  if (rec && !rec.anyMut && !MUTATIONS[mut]?.top) tier = Math.min(tier, 3);   // Mythisch gibt es per Rezept nur mit „Mythos“
  const rarity = TIERS[Math.min(4, tier)];
  let name = '';
  for (let k = 0; k < 30 && (!name || [...STRAINS, ...(s.custom ?? [])].some((x) => x.name === name)); k++) name = strainName(s, P, aroma, mut);
  void NAME_A; void NAME_B;
  if ([...STRAINS, ...(s.custom ?? [])].some((x) => x.name === name)) name += ` ${lab.made + 2}`;
  st = { ...st, aroma, ...(P[0].crop === 'koka' ? { crop: 'koka', frost: 0 } : {}), id: `m${Date.now().toString(36)}${Math.floor(rand(s) * 1e4)}`, name: P[0].crop === 'koka' ? `Koka ${name}` : name, rarity, mutation: mut, cost: 0, rep: 0,
    origin: `Mischkessel · ${[...new Set([...P.map((p) => p.name), ...its.map((x) => x.name)])].slice(0, 3).join(' + ')}${distinct > 3 ? ' …' : ''}`,
    text: `Aroma: ${aroma.map((k) => AROMAS[k].name).join(' & ')}. ${mut ? `${MUTATIONS[mut].name}: ${MUTATIONS[mut].text}` : `Aus dem Mischkessel: ${[...new Set([...P.map((p) => p.name), ...its.map((x) => x.name)])].join(', ')}.`}` };
  s.custom = [...(s.custom ?? []), st]; setCustom(s.custom); s.strains.push(st.id); lab.made++;
  if (MUTATIONS[mut]?.exotic) { s.collection ??= {}; s.collection[mut] ??= { day: s.day, name: st.name, id: st.id }; }   // Sammlung: erster Fund zählt
  note(s, `Mischkessel: ${name} (${({ gewoehnlich: 'Gewöhnlich', selten: 'Selten', episch: 'Episch', legendaer: 'Legendär', mythisch: 'Mythisch' })[rarity]})${mut ? ` – Mutation ${MUTATIONS[mut].name}!` : ''}`, 'good', 'betrieb');
  return { ok: true, strain: st, mutation: mut, recipe: rec?.name ?? null };
}
export function renameCustom(s, id, name) {
  const c = (s.custom ?? []).find((x) => x.id === id); const nm = String(name ?? '').replace(/[<>&"]/g, '').trim().slice(0, 24);
  if (!c || nm.length < 2) return { ok: false, why: 'Mindestens zwei Zeichen.' };
  if ([...STRAINS, ...s.custom].some((x) => x !== c && x.name.toLowerCase() === nm.toLowerCase())) return { ok: false, why: 'Diesen Namen gibt es schon.' };
  c.name = nm; setCustom(s.custom); return { ok: true };
}
/** Verworfene Sorten wiederherstellen (für „Rückgängig“) */
// ---------- Natürliche Pflanzenoptik für neue Sorten ----------
// Blattfarben und Blütenfarben aus einer natürlichen Palette, Wuchsform (kompakt / mittel / schlank) und Blütenform
// (dicht, lang, luftig, rund). Ersetzt bunte Mischfarben durch die nächste natürliche Farbe mit leichter Abweichung.
export const NAT_LEAF = [[0.3, 0.55, 0.2], [0.2, 0.42, 0.17], [0.42, 0.62, 0.22], [0.26, 0.48, 0.34], [0.36, 0.4, 0.24], [0.33, 0.3, 0.34], [0.48, 0.58, 0.2], [0.24, 0.36, 0.2],
  [0.36, 0.22, 0.42], [0.28, 0.18, 0.3], [0.13, 0.17, 0.13], [0.55, 0.75, 0.25], [0.24, 0.42, 0.48], [0.46, 0.3, 0.38]];   // dazu lila, dunkellila, fast schwarz, hellgrün, bläulich, rötlich
export const NAT_BUD = [[0.78, 0.84, 0.52], [0.86, 0.9, 0.74], [0.62, 0.74, 0.4], [0.6, 0.44, 0.62], [0.84, 0.66, 0.4], [0.72, 0.52, 0.64], [0.46, 0.32, 0.5], [0.7, 0.78, 0.6],
  [0.55, 0.3, 0.7], [0.95, 0.6, 0.25], [0.95, 0.6, 0.75], [0.95, 0.97, 0.95], [0.38, 0.2, 0.48], [0.8, 0.55, 0.3], [0.9, 0.85, 0.35]];   // dazu lila, orange, rosa, weiß bereift, violett, bernstein, gelb
export const BUD_SHAPES = ['dicht', 'lang', 'luftig', 'rund'];
export const LEAF_SHAPES = ['normal', 'schmal', 'breit', 'gezackt'];
export const FORM_NAMES = ['kompakt', 'mittel', 'schlank', 'Busch', 'Tannenbaum'];
const nearest = (c, pal) => pal.reduce((a, p) => (Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) ? p : a), pal[0]);
function naturalize(s, st, P, mut) {
  const j = (c, a) => c.map((v) => clamp(v + (rand(s) - 0.5) * a, 0, 1));
  // Mutationen und Exoten behalten ihre Effektfarben (Neon, Gold, Frost, Kristall …); nur gewöhnliche Mischungen werden natürlich eingefärbt
  const M = MUTATIONS[mut];
  // Farben fließend: nächste natürliche Farbe, aber mit einem Teil der Mischfarbe und etwas Streuung
  const blend = (c, pal, k) => { const nn = nearest(c, pal); return nn.map((v, i) => v * (1 - k) + c[i] * k); };
  // ab und zu springt eine ganz andere Naturfarbe heraus (lila Blätter, rosa Blüten …), sonst bleibt es nah an den Eltern
  const pick = (pal) => pal[Math.floor(rand(s) * pal.length)];
  if (!M?.tint) st.tint = j(rand(s) < 0.16 ? pick(NAT_LEAF) : blend(st.tint, NAT_LEAF, 0.35), 0.08);
  if (!M?.bud) st.bud = j(rand(s) < 0.3 ? pick(NAT_BUD) : blend(st.bud, NAT_BUD, 0.4), 0.09);
  if (st.late) st.late = j(nearest(st.late, [[0.56, 0.5, 0.22], [0.5, 0.3, 0.4], [0.62, 0.46, 0.2]]), 0.05);
  st.leaf2 = st.tint.map((v, i) => clamp(v * (0.82 + rand(s) * 0.1) + (i === 2 ? 0.02 : 0), 0, 1));
  const pf = P.map((p) => p.form).filter((x) => x != null);
  st.form = pf.length && rand(s) < 0.5 ? pf[Math.floor(rand(s) * pf.length)] : rand(s) < 0.5 ? (st.h > 1.25 ? 4 : st.h > 1.12 ? 2 : st.w > 1.25 ? 3 : st.w > 1.18 ? 0 : 1) : Math.floor(rand(s) * 5);
  const pl = P.map((p) => p.leaf).filter(Boolean);
  st.leaf = pl.length && rand(s) < 0.55 ? pl[Math.floor(rand(s) * pl.length)] : st.form === 2 || st.form === 4 ? (rand(s) < 0.6 ? 'schmal' : LEAF_SHAPES[Math.floor(rand(s) * 4)]) : LEAF_SHAPES[Math.floor(rand(s) * 4)];
  const ps = P.map((p) => p.budShape).filter(Boolean);
  st.budShape = ps.length && rand(s) < 0.6 ? ps[Math.floor(rand(s) * ps.length)] : BUD_SHAPES[Math.floor(rand(s) * BUD_SHAPES.length)];
  st.pistil = [0xd08a4a, 0xe8e0c8, 0xc0643a, 0xe88aa0, 0xf4f0e8, 0xb8322a][Math.floor(rand(s) * 6)];
  st.h = clamp(st.h, 0.7, 1.6); st.w = clamp(st.w, 0.75, 1.4);
  if (mut === 'riese') { st.h = clamp(st.h * 1.15, 0.7, 1.9); }
  st.nat = 1;
}
/** Mehrere eigene Sorten löschen; Sorten, die gerade wachsen, bleiben (Felder werden nie verändert) */
export function discardMany(s, ids) {
  const gone = [], kept = [];
  for (const id of ids ?? []) { const st = (s.custom ?? []).find((x) => x.id === id); if (!st) continue; (discardCustom(s, id).ok ? gone : kept).push(st); }
  return { ok: gone.length > 0, gone, kept };
}
export function toggleFav(s, id) { s.favs ??= []; const i = s.favs.indexOf(id); if (i >= 0) s.favs.splice(i, 1); else s.favs.push(id); return { ok: true, on: i < 0 }; }
/** Basissorten aus- oder einblenden (nur ungenutzte; Besitz bleibt erhalten) */
export function setHidden(s, ids, on) {
  s.hidden ??= []; let n = 0;
  for (const id of ids ?? []) {
    if (!STRAINS.some((x) => x.id === id)) continue;
    if (on) { if (isPlanted(s, id) || s.hidden.includes(id)) continue; s.hidden.push(id); n++; }
    else if (s.hidden.includes(id)) { s.hidden = s.hidden.filter((x) => x !== id); n++; }
  }
  return { ok: n > 0, n };
}
export function restoreCustom(s, list) {
  for (const st of list ?? []) { if ((s.custom ?? []).some((x) => x.id === st.id)) continue; s.custom = [...(s.custom ?? []), st]; if (!s.strains.includes(st.id)) s.strains.push(st.id); }
  setCustom(s.custom); return { ok: true };
}
export const isPlanted = (s, id) => s.fields.some((f) => f.strain === id) || Object.values(s.plots ?? {}).some((o) => o.strain === id);
export function discardCustom(s, id) {
  if (!(s.custom ?? []).some((x) => x.id === id)) return { ok: false };
  if (s.fields.some((f) => f.strain === id) || Object.values(s.plots ?? {}).some((o) => o.strain === id)) return { ok: false, why: 'Die Sorte wächst gerade noch auf einem Feld.' };
  s.custom = s.custom.filter((x) => x.id !== id); setCustom(s.custom); s.strains = s.strains.filter((x) => x !== id);
  if (s.favs) s.favs = s.favs.filter((x) => x !== id);
  return { ok: true };
}
