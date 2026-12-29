// Spieldaten: Ausbaustufen, Immobilien, Namen. Alle Personen, Orte und Firmen sind erfunden.

export const HOURS = 24;
export const FIELD_SLOTS = 8;          // Parzellen auf dem Start-Hof (mit Landkauf bis zu 30)
export const CYCLE_DAYS = 5;           // Tage von Aussaat bis Ernte (bei voller Effizienz)
export const YIELD_PER_FIELD = 100;     // kg pro Ernte und Parzelle (bei mittlerer Qualität)
export const BASE_PRICE = 70;          // DH pro kg, Mittelwert des Marktes

/** Kosten der nächsten Parzelle (n = Anzahl vorhandener Parzellen) */
export const fieldCost = (n) => Math.round(9000 * (1 + Math.max(0, n - 2) * 0.45) / 100) * 100 * (n >= 30 ? 25 : 1);   // ab Feld 31 (nur Mega-Farm) deutlich teurer

// ---------- Land: Hof + kaufbare Landstücke (Meter, Weltkoordinaten) ----------
const R = (x, z, w, d, y = 2) => ({ x, z, w, d, y });
export const LAND = {
  hof: { id: 'hof', name: 'Hof', region: { x0: -155, z0: -56, x1: -30, z1: 28 }, cost: 0,
    rects: [[1, 1], [1, 2], [0, 1], [0, 2], [1, 0], [1, 3], [0, 0], [0, 3]].map(([c, r]) => R(-140 + c * 25, -40 + r * 19, 22, 15)) },
  fluss: { id: 'fluss', name: 'Flussufer', region: { x0: -30, z0: 2, x1: 14, z1: 38 }, cost: 25000, grow: 0.1,
    text: 'Fruchtbarer Boden am Fluss. Pflanzen hier wachsen 10 % schneller.', rects: [R(-17, 12, 20, 14), R(2, 12, 16, 14), R(-17, 28, 20, 14), R(2, 28, 16, 14)] },
  west: { id: 'west', name: 'Westebene', region: { x0: -209, z0: -30, x1: -155, z1: 28 }, cost: 40000,
    text: 'Weite, ebene Fläche westlich vom Hof. Viel Platz für sechs Felder.', rects: [R(-170, -1, 22, 15), R(-170, 18, 22, 15), R(-195, -1, 22, 15), R(-195, 18, 22, 15), R(-170, -20, 22, 15), R(-195, -20, 22, 15)] },
  sued: { id: 'sued', name: 'Südwiese', region: { x0: -118, z0: 28, x1: -50, z1: 74 }, cost: 55000,
    text: 'Sonnige Wiese Richtung Küste. Sechs Felder mit Meeresbrise.', rects: [R(-62, 46, 20, 13), R(-84, 46, 20, 13), R(-106, 46, 20, 13), R(-62, 63, 20, 13), R(-84, 63, 20, 13), R(-106, 63, 20, 13)] },
  nord: { id: 'nord', name: 'Bergterrasse', region: { x0: -66, z0: -110, x1: -30, z1: -56 }, cost: 80000, price: 0.12,
    text: 'Terrassen am Hang. Die Höhenlage macht die Ernte 12 % wertvoller.', rects: [R(-57, -68, 14, 13, 3), R(-40, -68, 14, 13, 3), R(-57, -84, 14, 13, 4.5), R(-40, -84, 14, 13, 4.5), R(-57, -100, 14, 13, 6), R(-40, -100, 14, 13, 6)] },
};
// Welt 10: vier Mega-Feld-Blöcke mit zusammen 70 weiteren Feldern (Lage und Felder setzt die Karte, siehe map.js setupTerra)
const MEGA = (id, name, cost, text) => ({ id, name, region: { x0: 0, z0: 0, x1: 0, z1: 0 }, cost, text, rects: [] });
Object.assign(LAND, {
  mega1: MEGA('mega1', 'Mega-Felder Süd', 3e8, 'Erster Block der Mega-Farm südlich vom Hof.'),
  mega2: MEGA('mega2', 'Mega-Felder Südost', 6e8, 'Weite Felder bis zum Bahndamm.'),
  mega3: MEGA('mega3', 'Mega-Felder Ost', 1.2e9, 'Felder zwischen Hof und Bergfluss.'),
  mega4: MEGA('mega4', 'Mega-Felder Nordost', 2.4e9, 'Der letzte Block – damit hat die Mega-Farm 100 Felder.'),
});
export const MEGA_LANDS = ['mega1', 'mega2', 'mega3', 'mega4'];
export const LAND_ORDER = ['fluss', 'west', 'sued', 'nord'];
/** Felder in Kauf-Reihenfolge: erst der Hof, dann die Landstücke in der Reihenfolge, in der sie gekauft wurden */
export const fieldRects = (s) => ['hof', ...(s.land ?? [])].flatMap((k) => LAND[k].rects.map((r, i) => ({ ...r, parcel: k, key: `${k}:${i}` })));
export const maxFields = (s) => fieldRects(s).length;
export const ALL_RECTS = ['hof', ...LAND_ORDER].flatMap((k) => LAND[k].rects.map((r, i) => ({ ...r, parcel: k, key: `${k}:${i}` })));

// Gewächshäuser pro Feld
export const GREENHOUSE = [
  { name: 'Freiland', cost: 0, grow: 0, yield: 0 },
  { name: 'Folientunnel', cost: 6000, grow: 0.1, yield: 0.05 },
  { name: 'Glashaus', cost: 14000, grow: 0.2, yield: 0.1 },
  { name: 'Hightech-Halle', cost: 30000, grow: 0.35, yield: 0.18 },
  { name: 'Lichtgerüst', cost: 90000, grow: 0.5, yield: 0.28, text: 'Die Halle wird zum offenen Stahlgerüst mit Pflanzenlampen – man sieht jede Pflanze, nachts leuchtet das Feld.' },
  { name: 'Hydro-Becken', cost: 260000, grow: 0.65, yield: 0.38, text: 'Die Pflanzen stehen in leuchtenden Wasserbecken mit Blubbern, darüber das Lichtgerüst.' },
  { name: 'Terrassen', cost: 750000, grow: 0.85, yield: 0.5, text: 'Das Feld wird in drei Stufen hochgebaut – mit Wasserbecken und Lichtgerüst.' },
  { name: 'Biodom', cost: 300e6, grow: 1.05, yield: 0.62, text: 'Eine gläserne Kuppel aus Sechsecken über dem Feld. Tropenklima das ganze Jahr.' },
  { name: 'Schwebegarten', cost: 1500e6, grow: 1.25, yield: 0.75, text: 'Die Beete schweben auf Plattformen über dem Feld, Wasser rieselt von oben.' },
];
/** Gewächshaus-Stufen vor Welt 6 */
export const GH_BASE = 6;

export const SLIDERS = {
  lohn:       { name: 'Löhne', low: 'Mindestlohn', high: 'Großzügig', tab: 'personal' },
  personal:   { name: 'Arbeitsintensität', low: 'Kurze Schichten', high: 'Überstunden', tab: 'personal' },
  qualitaet:  { name: 'Qualitätsinvestition', low: 'Sparen', high: 'Premium', tab: 'plantage' },
  wartung:    { name: 'Wartungsbudget', low: 'Nur Notfälle', high: 'Vorsorge', tab: 'plantage' },
  automation: { name: 'Automatisierung', low: 'Handarbeit', high: 'Maschinen', tab: 'plantage' },
  ausbau:     { name: 'Ausbauinvestition', low: 'Keine', high: 'Aggressiv', tab: 'finanzen' },
  reserve:    { name: 'Finanzreserve', low: 'Alles investieren', high: 'Vorsichtig', tab: 'finanzen' },
  risiko:     { name: 'Risikobereitschaft', low: 'Diskret', high: 'Offensiv', tab: 'finanzen' },
};

export const UPGRADES = {
  lager: {
    name: 'Lagerhalle', icon: 'crate',
    text: 'Mehr Lagerplatz. Was nicht ins Lager passt, verdirbt nach der Ernte.',
    levels: [{ cost: 0, cap: 240 }, { cost: 8500, cap: 480 }, { cost: 21000, cap: 850 }, { cost: 46000, cap: 1400 }, { cost: 85000, cap: 2200 }, { cost: 150000, cap: 3400 }],
    effect: (l) => `${l.cap} kg Lager`,
  },
  bewaesserung: {
    name: 'Bewässerung', icon: 'drop',
    text: 'Wasserturm und Leitungen – die Pflanzen wachsen schneller.',
    levels: [{ cost: 0, grow: 0 }, { cost: 7500, grow: 0.15 }, { cost: 18500, grow: 0.3 }],
    effect: (l) => `+${Math.round(l.grow * 100)} % Wachstum`,
  },
  trockner: {
    name: 'Trockenhaus', icon: 'leaf',
    text: 'Bessere Verarbeitung nach der Ernte hebt die Qualität.',
    levels: [{ cost: 0, q: 0 }, { cost: 8500, q: 6 }, { cost: 20000, q: 12 }],
    effect: (l) => `+${l.q} Qualität`,
  },
  werkstatt: {
    name: 'Werkstatt', icon: 'gear',
    text: 'Maschinen und Traktor. Ohne Werkstatt wirkt Automatisierung kaum.',
    levels: [{ cost: 0, auto: 0.25 }, { cost: 11000, auto: 0.6 }, { cost: 25000, auto: 1 }],
    effect: (l) => `Automatisierung wirkt zu ${Math.round(l.auto * 100)} %${l.wear ? `, ${Math.round(l.wear * 100)} % weniger Verschleiß` : ''}`,
  },
  unterkunft: {
    name: 'Unterkünfte', icon: 'house',
    text: 'Betten und Küche für die Belegschaft. Mehr Platz, bessere Stimmung.',
    levels: [{ cost: 0, beds: 6, sat: 0 }, { cost: 7500, beds: 11, sat: 5 }, { cost: 19000, beds: 18, sat: 10 }, { cost: 42000, beds: 30, sat: 12 }, { cost: 80000, beds: 46, sat: 15 }],
    effect: (l) => `${l.beds} Betten, +${l.sat} Stimmung`,
  },
  anwesen: {
    name: 'Dein Anwesen', icon: 'immobilien', luxus: true,
    text: 'Aus dem Bauernhaus wird ein Landsitz. Bringt jeden Tag Ruf – Luxus fällt aber auch auf.',
    levels: [{ cost: 0, name: 'Bauernhaus' }, { cost: 24000, name: 'Landhaus mit Terrasse' }, { cost: 65000, name: 'Villa mit Pool' }, { cost: 160000, name: 'Luxus-Anwesen mit Hubschrauber' }],
    effect: (l) => l.name,
  },
  presse: {
    name: 'Haschpresse', icon: 'crate',
    text: 'Ein Teil der Ernte wird gesiebt und zu Platten gepresst. Platten bringen deutlich mehr pro Kilo.',
    levels: [{ cost: 0, bonus: 0 }, { cost: 9000, bonus: 0.2 }, { cost: 22000, bonus: 0.4 }],
    effect: (l) => (l.bonus ? `+${Math.round(l.bonus * 100)} % Wert der Ernte` : 'Keine Presse'),
  },
  brunnen: {
    name: 'Tiefbrunnen', icon: 'brunnen',
    text: 'Eigener Brunnen mit Wasserbecken nördlich vom Hof. Schützt die Felder bei Hitzewellen und gibt etwas mehr Wachstum.',
    levels: [{ cost: 0, heat: 0, grow: 0 }, { cost: 12000, heat: 0.5, grow: 0.04 }, { cost: 28000, heat: 0.8, grow: 0.08 }, { cost: 52000, heat: 1, grow: 0.12 }],
    effect: (l) => (l.heat ? `Hitze-Schaden −${Math.round(l.heat * 100)} %, +${Math.round(l.grow * 100)} % Wachstum` : 'Kein Brunnen'),
  },
  solar: {
    name: 'Solarfeld', icon: 'solar',
    text: 'Paneele und Batteriespeicher. Weniger Betriebskosten, und das Labor bekommt mehr Strom.',
    levels: [{ cost: 0, save: 0, lab: 0 }, { cost: 16000, save: 0.2, lab: 0.15 }, { cost: 36000, save: 0.35, lab: 0.3 }, { cost: 70000, save: 0.5, lab: 0.5 }],
    effect: (l) => (l.save ? `Betriebskosten −${Math.round(l.save * 100)} %, Labor +${Math.round(l.lab * 100)} % schneller` : 'Kein Solarfeld'),
  },
  fuhrpark: {
    name: 'Fuhrpark', icon: 'truck',
    text: 'Eigene Fahrzeuge vor dem Tor. Mehr Ware kommt pro Tag zu den Abnehmern, volle Lager leeren sich schneller.',
    levels: [{ cost: 0, cap: 0, name: 'Eselskarren' }, { cost: 10000, cap: 0.25, name: 'Zwei Pick-ups' }, { cost: 26000, cap: 0.5, name: 'Lkw-Flotte' }, { cost: 60000, cap: 0.8, name: 'Große Flotte mit Tankstelle' }, { cost: 130000, cap: 1.2, name: 'Landepiste mit Frachtflieger' }],
    effect: (l) => (l.cap ? `${l.name}: +${Math.round(l.cap * 100)} % Verkauf pro Tag` : l.name),
  },
  ernte: {
    name: 'Erntemaschinen', icon: 'ernte',
    text: 'Bessere Maschinen holen mehr aus jedem Feld. Bei jeder Ernte fährt die Maschine sichtbar übers Feld.',
    levels: [{ cost: 0, yield: 0, name: 'Handkorb' }, { cost: 14000, yield: 0.05, name: 'Erntewagen' }, { cost: 45000, yield: 0.09, name: 'Traktor mit Anhänger' }, { cost: 140000, yield: 0.14, name: 'Mähdrescher' }, { cost: 420000, yield: 0.19, name: 'Großmähdrescher' }, { cost: 1300000, yield: 0.25, name: 'Drohnen-Ernte' }],
    effect: (l) => (l.yield ? `${l.name}: +${Math.round(l.yield * 100)} % Ertrag pro Ernte` : l.name),
  },
  sprinkler: {
    name: 'Sprinkler', icon: 'sprinkler',
    text: 'Regner auf allen offenen Feldern. Die Pflanzen wachsen schneller, und ab der letzten Stufe steht ein Regenbogen über den Feldern.',
    levels: [{ cost: 0, grow: 0, name: 'Keine Regner' }, { cost: 11000, grow: 0.04, name: 'Kreisregner' }, { cost: 38000, grow: 0.08, name: 'Regnerreihen' }, { cost: 120000, grow: 0.12, name: 'Großregner' }, { cost: 380000, grow: 0.17, name: 'Regenbogen-Anlage' }],
    effect: (l) => (l.grow ? `${l.name}: +${Math.round(l.grow * 100)} % Wachstum` : l.name),
  },
  sicherung: {
    name: 'Sicherung', icon: 'shield',
    text: 'Mauer, Tor und Wachtürme. Weniger neugierige Blicke, Schutz vor Sabotage.',
    levels: [{ cost: 0, calm: 0 }, { cost: 9500, calm: 0.4 }, { cost: 23000, calm: 0.8 }],
    effect: (l) => `Aufmerksamkeit sinkt ${Math.round(l.calm * 100)} % schneller`,
  },
};

// ---------- Spätspiel: alle Plantagen-Gebäude bis Stufe 15 ----------
// Preise wachsen gleichmäßig bis zum Zielpreis der Stufe 15. look = neues Aussehen ab dieser Stufe (wird im Menü angekündigt).
export const MAX_LEVEL = 15;
const LOOKS = {
  lager: { 6: 'Bürotrakt mit Glasband', 8: 'Industriedach mit Oberlichtern', 11: 'Hochregal-Turm', 13: 'Förderbrücke und Flutlicht', 15: 'Logistik-Palast mit Leuchtschrift' },
  bewaesserung: { 3: 'Pumpenhaus', 6: 'Zweiter Wasserturm', 9: 'Bewässerungskanäle', 12: 'Filteranlage', 15: 'Wasserwerk mit Leuchtturm' },
  trockner: { 3: 'Trockenhalle mit Lüftern', 6: 'Zweite Halle', 9: 'Klima-Kuppeln', 12: 'Reiferaum mit Glasfront', 15: 'Veredelungswerk' },
  werkstatt: { 3: 'Hebebühne und Kran', 6: 'Lackierhalle', 9: 'Maschinenhalle mit Sheddach', 12: 'Portalkran', 15: 'Fabrik mit Schornstein' },
  unterkunft: { 5: 'Balkone und Dachtanks', 8: 'Innenhof mit Brunnen', 11: 'Zweiter Wohnblock', 13: 'Dachgarten', 15: 'Lichterketten und Laternen' },
  presse: { 3: 'Siebhalle', 6: 'Hydraulik-Presse', 9: 'Verpackungsstraße', 12: 'Presswerk mit Schornstein', 15: 'Haschisch-Manufaktur' },
  sicherung: { 3: 'Steinmauer mit Zinnen', 6: 'Flutlichtmasten', 9: 'Wachtürme aus Stein', 12: 'Festungsmauer', 15: 'Zitadelle mit Suchscheinwerfern' },
  brunnen: { 4: 'Zweites Becken', 7: 'Wasserturm', 10: 'Pumpstation', 13: 'Aquädukt', 15: 'Quellpalast' },
  solar: { 4: 'Batteriespeicher', 7: 'Großfeld', 10: 'Windrad', 13: 'Umspannwerk', 15: 'Kraftwerk mit Solarturm' },
  fuhrpark: { 5: 'Werkstatt-Halle', 7: 'Zweiter Hangar', 9: 'Tower und Vorfeld', 11: 'Frachtjet', 13: 'Großer Hangar', 15: 'Privatflughafen' },
};
function extendTo15(key, target, fn) {
  const u = UPGRADES[key], L = u.levels, last = L.length - 1, c0 = L[last].cost;
  const r = Math.pow(target / c0, 1 / (MAX_LEVEL - last));
  for (let k = last + 1; k <= MAX_LEVEL; k++) L.push({ ...fn(k, L[k - 1]), cost: Math.round(c0 * r ** (k - last) / 1000) * 1000 });
  for (const [k, t] of Object.entries(LOOKS[key] ?? {})) if (L[k]) L[k].look = t;
}
extendTo15('lager', 60e6, (k, p) => ({ cap: Math.round(p.cap * 1.32 / 50) * 50 }));
extendTo15('bewaesserung', 30e6, (k, p) => ({ grow: +(p.grow + 0.03).toFixed(3) }));
extendTo15('trockner', 32e6, (k, p) => ({ q: p.q + 1.5 }));
extendTo15('werkstatt', 36e6, (k, p) => ({ auto: 1, wear: +((p.wear ?? 0) + 0.05).toFixed(2) }));
extendTo15('unterkunft', 40e6, (k, p) => ({ beds: p.beds + 12, sat: p.sat + 1 }));
extendTo15('presse', 42e6, (k, p) => ({ bonus: +(p.bonus + 0.04).toFixed(2) }));
extendTo15('sicherung', 45e6, (k, p) => ({ calm: +(p.calm + 0.1).toFixed(2) }));
extendTo15('brunnen', 28e6, (k, p) => ({ heat: 1, grow: +(p.grow + 0.015).toFixed(3) }));
extendTo15('solar', 38e6, (k, p) => ({ save: +(p.save + 0.025).toFixed(3), lab: +(p.lab + 0.08).toFixed(2) }));
const FP_NAMES = { 5: 'Piste mit Werkstatt-Halle', 7: 'Zwei Hangars', 9: 'Flugfeld mit Tower', 11: 'Frachtjet', 13: 'Großhangar', 15: 'Privatflughafen' };
extendTo15('fuhrpark', 150e6, (k, p) => ({ cap: +(p.cap + 0.18).toFixed(2), name: FP_NAMES[k] ?? p.name }));

// ---------- Welt 6 (Karibik-Atoll): Gebäude bis Stufe 20, mehr Anbau-Technik ----------
// base = höchste Stufe vor Welt 6 – alles darüber gibt es erst im Atoll
for (const u of Object.values(UPGRADES)) u.base = u.levels.length - 1;
export const MAX_LEVEL_ATOLL = 20;
const LOOKS20 = {
  lager: { 17: 'Gläserne Lagerkuppel', 20: 'Lager-Arkologie mit Dachgarten' }, bewaesserung: { 17: 'Entsalzungsanlage', 20: 'Wasserpalast mit Fontänen' },
  trockner: { 17: 'Sonnentrockner-Spiegel', 20: 'Goldene Reifekammern' }, werkstatt: { 17: 'Roboter-Werkstatt', 20: 'Maschinenhalle mit Kranbrücke' },
  unterkunft: { 17: 'Strandbungalows', 20: 'Ferienanlage mit Pool' }, presse: { 17: 'Edelstahl-Presswerk', 20: 'Manufaktur mit Goldkuppel' },
  sicherung: { 17: 'Radarturm', 20: 'Festung mit Leuchtfeuer' }, brunnen: { 17: 'Wasserturm aus Glas', 20: 'Quell-Tempel' },
  solar: { 17: 'Schwimmende Paneele', 20: 'Sonnenturm-Kraftwerk' }, fuhrpark: { 17: 'Wasserflugzeug-Rampe', 20: 'Insel-Flughafen mit Terminal' },
};
function extendTo20(key, mult, fn) {
  const u = UPGRADES[key], L = u.levels, last = L.length - 1, c0 = L[last].cost, r = Math.pow(mult, 1 / (MAX_LEVEL_ATOLL - last));
  for (let k = last + 1; k <= MAX_LEVEL_ATOLL; k++) L.push({ ...fn(k, L[k - 1]), cost: Math.round(c0 * r ** (k - last) / 1e6) * 1e6 });
  for (const [k, t] of Object.entries(LOOKS20[key] ?? {})) if (L[k]) L[k].look = t;
}
extendTo20('lager', 40, (k, p) => ({ cap: Math.round(p.cap * 1.3 / 50) * 50 }));
extendTo20('bewaesserung', 40, (k, p) => ({ grow: +(p.grow + 0.03).toFixed(3) }));
extendTo20('trockner', 40, (k, p) => ({ q: p.q + 1.5 }));
extendTo20('werkstatt', 40, (k, p) => ({ auto: 1, wear: +((p.wear ?? 0) + 0.05).toFixed(2) }));
extendTo20('unterkunft', 40, (k, p) => ({ beds: p.beds + 15, sat: p.sat + 1 }));
extendTo20('presse', 40, (k, p) => ({ bonus: +(p.bonus + 0.05).toFixed(2) }));
extendTo20('sicherung', 40, (k, p) => ({ calm: +(p.calm + 0.12).toFixed(2) }));
extendTo20('brunnen', 40, (k, p) => ({ heat: 1, grow: +(p.grow + 0.015).toFixed(3) }));
extendTo20('solar', 40, (k, p) => ({ save: +Math.min(0.8, p.save + 0.025).toFixed(3), lab: +(p.lab + 0.08).toFixed(2) }));
extendTo20('fuhrpark', 40, (k, p) => ({ cap: +(p.cap + 0.2).toFixed(2), name: { 17: 'Wasserflugzeug-Rampe', 20: 'Insel-Flughafen' }[k] ?? p.name }));
// ---------- Welt 8 (San Delgado): Hauptgebäude bis Stufe 25 ----------
export const MAX_LEVEL_CITY = 25;
const LOOKS25 = { 21: 'Neue Fassade und größerer Vorplatz', 22: 'Neuer Gebäudeflügel mit Dachaufbau', 23: 'Zwei Geschosse obendrauf', 24: 'Glasfront und grüner Innenhof', 25: 'Luxuskomplex mit Dachgarten' };
function extendTo25(key, mult, fn) {
  const u = UPGRADES[key], L = u.levels, last = L.length - 1; if (last !== MAX_LEVEL_ATOLL) return;
  const c0 = L[last].cost, r = Math.pow(mult, 1 / (MAX_LEVEL_CITY - last));
  for (let k = last + 1; k <= MAX_LEVEL_CITY; k++) L.push({ ...fn(k, L[k - 1]), cost: Math.round(c0 * r ** (k - last) / 1e6) * 1e6, look: LOOKS25[k] });
}
extendTo25('lager', 12, (k, p) => ({ cap: Math.round(p.cap * 1.25 / 50) * 50 }));
extendTo25('bewaesserung', 12, (k, p) => ({ grow: +(p.grow + 0.03).toFixed(3) }));
extendTo25('trockner', 12, (k, p) => ({ q: p.q + 1.5 }));
extendTo25('werkstatt', 12, (k, p) => ({ auto: 1, wear: +((p.wear ?? 0) + 0.05).toFixed(2) }));
extendTo25('unterkunft', 12, (k, p) => ({ beds: p.beds + 15, sat: p.sat + 1 }));
extendTo25('presse', 12, (k, p) => ({ bonus: +(p.bonus + 0.05).toFixed(2) }));
extendTo25('sicherung', 12, (k, p) => ({ calm: +(p.calm + 0.12).toFixed(2) }));
extendTo25('brunnen', 12, (k, p) => ({ heat: 1, grow: +(p.grow + 0.015).toFixed(3) }));
extendTo25('solar', 12, (k, p) => ({ save: +Math.min(0.85, p.save + 0.02).toFixed(3), lab: +(p.lab + 0.08).toFixed(2) }));
extendTo25('fuhrpark', 12, (k, p) => ({ cap: +(p.cap + 0.2).toFixed(2), name: { 25: 'Stadt-Logistikzentrum' }[k] ?? p.name }));
// ---------- Welt 9 (Koh Sawan): Hauptgebäude bis Stufe 30 ----------
export const MAX_LEVEL_THAI = 30;
const LOOKS30 = { 26: 'Teakholz-Galerie und Steinsockel', 27: 'Zweiter Flügel mit gestuftem Dach', 28: 'Hof mit Lotusbecken', 29: 'Gartenpavillon im Hof', 30: 'Palastanlage mit goldenen Giebelzierden' };
function extendTo30(key, mult, fn) {
  const u = UPGRADES[key], L = u.levels, last = L.length - 1; if (last !== MAX_LEVEL_CITY) return;
  const c0 = L[last].cost, r = Math.pow(mult, 1 / (MAX_LEVEL_THAI - last));
  for (let k = last + 1; k <= MAX_LEVEL_THAI; k++) L.push({ ...fn(k, L[k - 1]), cost: Math.round(c0 * r ** (k - last) / 1e6) * 1e6, look: LOOKS30[k] });
}
extendTo30('lager', 6, (k, p) => ({ cap: Math.round(p.cap * 1.2 / 50) * 50 }));
extendTo30('bewaesserung', 6, (k, p) => ({ grow: +(p.grow + 0.025).toFixed(3) }));
extendTo30('trockner', 6, (k, p) => ({ q: p.q + 1.2 }));
extendTo30('werkstatt', 6, (k, p) => ({ auto: 1, wear: +((p.wear ?? 0) + 0.04).toFixed(2) }));
extendTo30('unterkunft', 6, (k, p) => ({ beds: p.beds + 15, sat: p.sat + 1 }));
extendTo30('presse', 6, (k, p) => ({ bonus: +(p.bonus + 0.04).toFixed(2) }));
extendTo30('sicherung', 6, (k, p) => ({ calm: +(p.calm + 0.1).toFixed(2) }));
extendTo30('brunnen', 6, (k, p) => ({ heat: 1, grow: +(p.grow + 0.012).toFixed(3) }));
extendTo30('solar', 6, (k, p) => ({ save: +Math.min(0.88, p.save + 0.006).toFixed(3), lab: +(p.lab + 0.06).toFixed(2) }));
extendTo30('fuhrpark', 6, (k, p) => ({ cap: +(p.cap + 0.18).toFixed(2), name: { 30: 'Insel-Logistikhafen' }[k] ?? p.name }));
// ---------- Welt 10 (Terra Grande): Hauptgebäude bis Stufe 35 ----------
export const MAX_LEVEL_TERRA = 35;
const LOOKS35 = { 31: 'Natursteinsockel rund ums Gebäude', 32: 'Fassade aus Holzlamellen', 33: 'Pflanzbeete an den Längsseiten', 34: 'Glas-Vordach am Eingang', 35: 'Kupferverkleidete Gebäudeecken' };
function extendTo35(key, mult, fn) {
  const u = UPGRADES[key], L = u.levels, last = L.length - 1; if (last !== MAX_LEVEL_THAI) return;
  const c0 = L[last].cost, r = Math.pow(mult, 1 / (MAX_LEVEL_TERRA - last));
  for (let k = last + 1; k <= MAX_LEVEL_TERRA; k++) L.push({ ...fn(k, L[k - 1]), cost: Math.round(c0 * r ** (k - last) / 1e6) * 1e6, look: LOOKS35[k] });
}
extendTo35('lager', 5, (k, p) => ({ cap: Math.round(p.cap * 1.2 / 50) * 50 }));
extendTo35('bewaesserung', 5, (k, p) => ({ grow: +(p.grow + 0.02).toFixed(3) }));
extendTo35('trockner', 5, (k, p) => ({ q: p.q + 1 }));
extendTo35('werkstatt', 5, (k, p) => ({ auto: 1, wear: +((p.wear ?? 0) + 0.03).toFixed(2) }));
extendTo35('unterkunft', 5, (k, p) => ({ beds: p.beds + 20, sat: p.sat + 1 }));
extendTo35('presse', 5, (k, p) => ({ bonus: +(p.bonus + 0.03).toFixed(2) }));
extendTo35('sicherung', 5, (k, p) => ({ calm: +(p.calm + 0.08).toFixed(2) }));
extendTo35('brunnen', 5, (k, p) => ({ heat: 1, grow: +(p.grow + 0.01).toFixed(3) }));
extendTo35('solar', 5, (k, p) => ({ save: +Math.min(0.9, p.save + 0.004).toFixed(3), lab: +(p.lab + 0.05).toFixed(2) }));
extendTo35('fuhrpark', 5, (k, p) => ({ cap: +(p.cap + 0.15).toFixed(2), name: { 35: 'Mega-Logistikzentrum' }[k] ?? p.name }));
UPGRADES.ernte.levels.push({ cost: 400e6, yield: 0.32, name: 'Ernte-Roboter' }, { cost: 2000e6, yield: 0.4, name: 'Schwarm-Ernte' });
UPGRADES.sprinkler.levels.push({ cost: 300e6, grow: 0.22, name: 'Nebelanlage' }, { cost: 1500e6, grow: 0.28, name: 'Regenmacher' });

// ---------- Hasch-Manufaktur: Edel-Linien neben der normalen Platte ----------
// need = nötige Presse-Stufe, press = Bonus auf den Wert der Ernte, price = Preisfaktor im Online-Shop (normale Platte: 1,55)
export const HASH_LINES = {
  gold:    { name: 'Gold-Siegel', need: 2, cost: 60000, press: 0.05, price: 1.9, color: 0xd8b04a, text: 'Platten mit goldenem Prägesiegel.' },
  atlas:   { name: 'Atlas-Kristall', need: 4, cost: 260000, press: 0.08, price: 2.3, color: 0x8fd0e8, text: 'Fein gesiebt, glänzt wie Bergkristall.' },
  sultan:  { name: 'Sultan-Reserve', need: 6, cost: 950000, press: 0.12, price: 2.9, color: 0x8a2a4a, text: 'Lange gereift, in Samt eingeschlagen.' },
  sahara:  { name: 'Saharastern', need: 9, cost: 3600000, press: 0.16, price: 3.6, color: 0xe88a3a, text: 'Sternförmig gepresst, nur kleine Mengen.' },
  mond:    { name: 'Mondsiegel', need: 12, cost: 12000000, press: 0.22, price: 4.5, color: 0xd8d8f0, text: 'Die Krone der Manufaktur. Silbernes Siegel, nummeriert.' },
};
export const HASH_ORDER = Object.keys(HASH_LINES);

// ---------- Eigene Marke: Logo und Farbe auf der Ware ----------
// price = Verkaufspreis +, rep = Ruf pro Tag (bis zu einem Deckel)
export const BRAND_LEVELS = [
  { name: 'Keine Marke', cost: 0, price: 0, rep: 0 },
  { name: 'Stempel', cost: 15000, price: 0.02, rep: 0.2, text: 'Ein Stempel mit deinem Zeichen auf jedem Sack.' },
  { name: 'Bedruckte Säcke', cost: 60000, price: 0.04, rep: 0.35, text: 'Säcke und Kisten in deiner Farbe.' },
  { name: 'Prägefolie', cost: 250000, price: 0.07, rep: 0.5, text: 'Platten in Folie mit geprägtem Logo.' },
  { name: 'Designer-Box', cost: 1000000, price: 0.1, rep: 0.7, text: 'Edle Boxen mit Magnetdeckel. Kunden heben sie auf.' },
  { name: 'Kultmarke', cost: 5000000, price: 0.14, rep: 1, text: 'Dein Zeichen ist überall bekannt. Leuchtschilder an allen Hallen.' },
];
export const BRAND_SYMBOLS = { stern: 'Stern', mond: 'Halbmond', krone: 'Krone', blatt: 'Blatt', diamant: 'Diamant', sonne: 'Sonne', hand: 'Hand', auge: 'Auge' };
export const BRAND_COLORS = ['#d8b04a', '#e5484d', '#3fb8e8', '#46c46e', '#b469ff', '#ff8a3c', '#f2f2f2', '#ff4fd8'];

// Extras: einmalige Zusatz-Ausbauten für einzelne Gebäude. need = nötige Stufe des Gebäudes.
// fx: cap (Lagerplatz ×), price (Verkaufspreis ×), sales (Absatz ×), attnSales (Aufmerksamkeit durch Verkauf ×),
//     q (Qualität +), equip (Verschleiß ×), noBreak (keine Pumpenausfälle), sat (Stimmung +), sabotage (Risiko ×), calm (Abkühlen ×), press (Hasch-Bonus +)
export const EXTRAS = {
  hochregal:  { b: 'lager', name: 'Hochregale', icon: 'crate', cost: 6000, need: 1, fx: { cap: 0.25 }, text: 'Stahlregale bis unters Dach. +25 % Lagerplatz.' },
  stapler:    { b: 'lager', name: 'Gabelstapler', icon: 'truck', cost: 9000, need: 1, fx: { sales: 0.12 }, text: 'Paletten sind schneller verladen. +12 % Absatz pro Tag.' },
  klima:      { b: 'lager', name: 'Klimaraum', icon: 'drop', cost: 18000, need: 2, fx: { price: 0.06 }, text: 'Kühl und trocken gelagert bleibt die Ware frisch. +6 % Verkaufspreis.' },
  keller:     { b: 'lager', name: 'Geheimer Keller', icon: 'shield', cost: 26000, need: 3, fx: { attnSales: -0.25, cap: 0.15 }, text: 'Ein Teil der Ware verschwindet unter der Halle. Verkäufe fallen 25 % weniger auf, +15 % Lagerplatz.' },
  verpackung: { b: 'lager', name: 'Vakuum-Verpackung', icon: 'gem', cost: 34000, need: 4, fx: { price: 0.08 }, text: 'Eingeschweißt, beschriftet, geruchsdicht. +8 % Verkaufspreis.' },
  ventilator: { b: 'trockner', name: 'Umluft-Ventilatoren', icon: 'leaf', cost: 5500, need: 1, fx: { q: 4 }, text: 'Gleichmäßig getrocknet. +4 Qualität.' },
  glaeser:    { b: 'trockner', name: 'Curing-Raum', icon: 'gem', cost: 15000, need: 2, fx: { price: 0.05, q: 2 }, text: 'Die Blüten reifen in Gläsern nach. +5 % Preis, +2 Qualität.' },
  ersatz:     { b: 'werkstatt', name: 'Ersatzteillager', icon: 'gear', cost: 7000, need: 1, fx: { equip: -0.25 }, text: 'Kaputtes ist sofort getauscht. Ausrüstung verschleißt 25 % langsamer.' },
  notstrom:   { b: 'werkstatt', name: 'Notstrom-Aggregat', icon: 'solar', cost: 12000, need: 2, fx: { noBreak: 1 }, text: 'Die Pumpen laufen immer. Keine Ausfälle mehr.' },
  kantine:    { b: 'unterkunft', name: 'Kantine', icon: 'cafe', cost: 6500, need: 1, fx: { sat: 5 }, text: 'Warmes Essen für alle. +5 Stimmung.' },
  hof:        { b: 'unterkunft', name: 'Innenhof mit Schatten', icon: 'leaf', cost: 14000, need: 3, fx: { sat: 4 }, text: 'Sonnensegel, Tee und Musik nach Feierabend. +4 Stimmung.' },
  kameras:    { b: 'sicherung', name: 'Kameras', icon: 'police', cost: 8000, need: 1, fx: { sabotage: -0.6 }, text: 'Jede Ecke im Blick. Sabotage wird viel seltener.' },
  hunde:      { b: 'sicherung', name: 'Wachhunde', icon: 'shield', cost: 11000, need: 2, fx: { calm: 0.15, sabotage: -0.3 }, text: 'Niemand kommt nachts unbemerkt rein. Aufmerksamkeit sinkt 15 % schneller.' },
  siebe:      { b: 'presse', name: 'Feine Siebe', icon: 'gem', cost: 9500, need: 1, fx: { press: 0.1 }, text: 'Reineres Harz. +10 % Wert der Ernte.' },
};

// Wachschutz: Waffen im Arsenal. Wachleute nehmen sich automatisch die stärkste freie Waffe.
// power = Schutz pro Wache, attn = zusätzliche Aufmerksamkeit pro Tag, die eine so ausgerüstete Wache verursacht
export const ARMS = {
  gewehr:   { name: 'Sturmgewehr', short: 'Gewehr', icon: 'shield', cost: 9000, power: 8, attn: 0.35, need: 2, text: 'Schwer bewaffnet. Schreckt jeden ab, fällt aber auf.' },
  flinte:   { name: 'Schrotflinte', short: 'Flinte', icon: 'shield', cost: 4500, power: 5, attn: 0.2, need: 1, text: 'Laut und eindeutig. Gut für die Tore.' },
  pistole:  { name: 'Pistole', short: 'Pistole', icon: 'shield', cost: 2400, power: 3, attn: 0.1, need: 0, text: 'Unauffällig unter der Jacke getragen.' },
  knueppel: { name: 'Schlagstock', short: 'Stock', icon: 'shield', cost: 300, power: 1, attn: 0, need: 0, text: 'Billig und unauffällig.' },
};
export const GUARD = { hire: 800, wage: 240, base: 0.6 };
export const guardMax = (s) => 2 + (s.upgrades.sicherung ?? 0) * 3;
/** Wer trägt was: Wachen in Reihenfolge, stärkste Waffen zuerst verteilt */
export function loadout(s) {
  const g = s.sec?.guards ?? [], left = { ...(s.sec?.arms ?? {}) };
  return g.map((w) => { const id = Object.keys(ARMS).find((k) => (left[k] ?? 0) > 0); if (id) left[id]--; return { ...w, arm: id ?? null }; });
}
/** Gesamtschutz der Wachen */
export const protection = (s) => loadout(s).reduce((a, w) => a + GUARD.base + (w.arm ? ARMS[w.arm].power : 0), 0);
export const armsAttn = (s) => loadout(s).reduce((a, w) => a + (w.arm ? ARMS[w.arm].attn : 0), 0);

// Außengelände: weit entfernte Grundstücke. Nach dem Kauf wird eine Straße gebaut, dann wählt man, was dort entsteht.
// x/z = Mitte, w/d = Größe in Metern, y = eingeebnete Höhe, road = Straßenverlauf vom bestehenden Netz zum Tor.
// bonus: attn (Auffälligkeit der Außenfarm ×), yield (Ertrag +), lager (Lagerplatz +), logi (Logistik +), price (Preis +)
export const PLOTS = {
  // Alle Grundstücke liegen direkt am Anwesen. Grenzen sie an Hof, Land oder Residenz, wachsen sie mit einer gemeinsamen Mauer zusammen.
  kueste:    { name: 'Westwiese', x: -236, z: 20, w: 54, d: 16, y: 2.5, cost: 28000, bonus: { logi: 0.2 }, perk: 'Direkt am Hof: Logistikzentrum +20 %',
    road: [], text: 'Langer Streifen am Westrand, zwischen Westfeld und Palmengarten.' },
  ost:       { name: 'Nordterrasse', x: -48, z: -125, w: 36, d: 30, y: 6.5, cost: 36000, bonus: { lager: 0.3 }, perk: 'Kühl am Berg: Lager +30 %',
    road: [[-72, -57], [-70, -72], [-70, -110], [-67, -124]], text: 'Terrasse oberhalb der Bergterrasse.' },   // Zufahrt westlich an der Bergterrasse vorbei (nicht durch die Felder)
  tal:       { name: 'Flussgarten', x: -8, z: 56, w: 44, d: 36, y: 2, cost: 40000, bonus: { yield: 0.15 }, perk: 'Flusswasser: Außenfarm +15 % Ertrag',
    road: [[-43, 52], [-31, 52]], text: 'Fruchtbarer Garten südlich vom Flussufer.' },
  nord:      { name: 'Nordhang', x: -18, z: -125, w: 24, d: 30, y: 7, cost: 46000, bonus: { attn: -0.5 }, perk: 'Versteckt am Hang: Außenfarm fällt nur halb so auf',
    road: [[29, -110], [10, -121], [-5, -123]], text: 'Steiler Hang neben der Nordterrasse, kaum einsehbar.' },   // Zufahrt vom Feldweg im Osten
  hafen:     { name: 'Strandweg', x: -101, z: 84, w: 34, d: 20, y: 2, cost: 52000, bonus: { price: 0.04, logi: 0.1 }, perk: 'Nah am Strand: +4 % Preis',
    road: [[-100, 99], [-100, 95]], text: 'Zwischen Südwiese, Residenz und Strandstraße.' },
  westhang:  { name: 'Südwiese Ost', x: -67, z: 84, w: 34, d: 20, y: 2, cost: 90000, bonus: { yield: 0.1, attn: -0.3 }, perk: '+10 % Ertrag, fällt weniger auf',
    road: [[-67, 100], [-67, 95]], text: 'Saftige Wiese südlich der Südwiese.' },
  feigenhof: { name: 'Strandgarten', x: -15, z: 84, w: 30, d: 20, y: 1.5, cost: 120000, bonus: { price: 0.03 }, perk: 'Alter Feigengarten: +3 % Preis',
    road: [[-15, 101], [-15, 95]], text: 'Feigenbäume zwischen Flussgarten und Strand.' },
  weinberg:  { name: 'Westfeld', x: -233, z: -9, w: 48, d: 42, y: 3, cost: 160000, bonus: { yield: 0.2 }, perk: 'Bester Boden: Außenfarm +20 % Ertrag',
    road: [[-155, -31.5], [-215, -31.5]], text: 'Großes Feld westlich der Westebene, nah am Flugfeld.' },
  palmen:    { name: 'Palmengarten', x: -208, z: 45, w: 44, d: 34, y: 2.5, cost: 220000, bonus: { lager: 0.2, logi: 0.15 }, perk: 'Lager +20 %, Logistik +15 %',
    road: [[-182, 94], [-200, 80], [-208, 63]], text: 'Palmenhain direkt westlich der Residenz.' },
  steinfeld: { name: 'Pistenrand', x: -161, z: -78, w: 22, d: 44, y: 3.5, cost: 280000, bonus: { logi: 0.25 }, perk: 'Zwischen Technik und Flugfeld: Logistik +25 %',
    road: [], text: 'Streifen zwischen Hof, Technik-Platz und Flugfeld.' },
};
export const PLOT_TYPES = {
  farm: { name: 'Außenfarm', icon: 'plantage', text: 'Eigene Felder mit Pächter-Crew. Liefert jeden Tag Ware ins Lager.',
    levels: [{ cost: 30000, fields: 4 }, { cost: 48000, fields: 6 }, { cost: 75000, fields: 9 }, { cost: 4000000, fields: 12, look: 'Gewächshaus-Hallen' }, { cost: 15000000, fields: 15, look: 'Glas-Farm mit Kühlhaus' }, { cost: 45000000, fields: 18, look: 'Agrar-Komplex' }], effect: (l) => `${l.fields} Felder` },
  lager: { name: 'Außenlager', icon: 'crate', text: 'Große Halle für Ware. Mehr Platz, weniger verdirbt.',
    levels: [{ cost: 20000, cap: 800 }, { cost: 38000, cap: 1800 }, { cost: 65000, cap: 3200 }, { cost: 6000000, cap: 6500, look: 'Zweite Halle und Portalkran' }, { cost: 20000000, cap: 11000, look: 'Lager-Campus' }, { cost: 55000000, cap: 18000, look: 'Mega-Lagerkomplex' }], effect: (l) => `+${l.cap} kg Lager` },
  logistik: { name: 'Logistikzentrum', icon: 'truck', text: 'Verladerampen, Lkw und Container. Mehr Absatz, bessere Preise.',
    levels: [{ cost: 35000, sales: 0.3, price: 0.03 }, { cost: 60000, sales: 0.6, price: 0.05 }, { cost: 95000, sales: 1, price: 0.08 }, { cost: 9000000, sales: 1.4, price: 0.1, look: 'Containerkran' }, { cost: 28000000, sales: 1.9, price: 0.12, look: 'Verteilzentrum' }, { cost: 70000000, sales: 2.5, price: 0.15, look: 'Logistik-Drehkreuz' }], effect: (l) => `+${Math.round(l.sales * 100)} % Absatz, +${Math.round(l.price * 100)} % Preis` },
  ranch: { name: 'Rinderfarm', icon: 'kuh', text: 'Legales Tarngeschäft: Rinder auf der Weide, sauberes Geld aus Fleisch. Lässt die Aufmerksamkeit schneller sinken.',
    levels: [{ cost: 50000, income: 1800, cover: 0.04, herd: 6, look: 'Weide mit Hausrindern' }, { cost: 150000, income: 4500, cover: 0.07, herd: 8, look: 'Stall und Futtersilo' },
      { cost: 450000, income: 11000, cover: 0.1, herd: 10, look: 'Schwarze Angus-Herde' }, { cost: 1500000, income: 28000, cover: 0.14, herd: 12, look: 'Wagyu-Herde mit Massage-Stall' },
      { cost: 5000000, income: 65000, cover: 0.18, herd: 14, look: 'Wagyu-Premium mit eigener Metzgerei' }, { cost: 15000000, income: 150000, cover: 0.24, herd: 16, look: 'Schinken-Manufaktur mit Räucherei' }],
    effect: (l) => `${l.herd} Rinder · ${l.income.toLocaleString('de-DE')} DH/Tag · Aufmerksamkeit sinkt ${Math.round(l.cover * 100)} % schneller` },
};
export const PLOT_ORDER = ['kueste', 'ost', 'tal', 'nord', 'hafen', 'westhang', 'feigenhof', 'weinberg', 'palmen', 'steinfeld'];

// ---------- Residenz: eigenes Prunk-Anwesen mit Meerblick (Baukasten) ----------
export const RES = { cost: 400000, x0: -186, z0: 28, x1: -118, z1: 90, y: 3, gate: { x: -154, z: 90 }, service: { x: -120.5, z: 90 } };
export const RES_STYLES = {
  palast:   { name: 'Maurischer Palast', text: 'Bögen, Kuppeln, Mosaik und Zinnen.', colors: { wall: 0, roof: 4, accent: 0, pool: 0 } },
  hacienda: { name: 'Hacienda', text: 'Rote Ziegel, Arkaden und ein schattiger Innenhof.', colors: { wall: 1, roof: 0, accent: 2, pool: 1 } },
  modern:   { name: 'Glasvilla', text: 'Sichtbeton, riesige Glasfronten, flache Dächer.', colors: { wall: 0, roof: 2, accent: 1, pool: 0 } },
};
export const RES_COLORS = {
  wall: [['Weiß', 0xf2ece0], ['Sand', 0xe0cca0], ['Terrakotta', 0xd88a5a], ['Grau', 0xb8c4cc], ['Rosé', 0xf0d0c8], ['Anthrazit', 0x3a3f4a]],
  roof: [['Rot', 0xc0392b], ['Blau', 0x2f5fa8], ['Schwarz', 0x22252c], ['Grün', 0x3a7a5a], ['Gold', 0xd8b04a], ['Weiß', 0xe8e4da]],
  accent: [['Gold', 0xd8b04a], ['Silber', 0xc8c8c8], ['Schwarz', 0x1a1a1a], ['Rot', 0xc0392b], ['Lila', 0x7a4ab0], ['Smaragd', 0x2fb36a]],
  pool: [['Türkis', 0x3fb6bf], ['Blau', 0x2a6fc0], ['Mint', 0x4ad0a0], ['Nacht', 0x1d3a5a]],
};
export const RES_PARTS = {
  haus:      { g: 'Haus', name: 'Haupthaus', cost: 600000, p: 10, text: 'Zwei Etagen im gewählten Stil. Das Herz der Residenz.' },
  ostfluegel:{ g: 'Haus', name: 'Ostflügel', cost: 250000, p: 4, need: 'haus', text: 'Gästesuiten und ein Spielzimmer.' },
  westfluegel:{ g: 'Haus', name: 'Westflügel', cost: 250000, p: 4, need: 'haus', text: 'Büro, Bibliothek und Weinkeller.' },
  turm:      { g: 'Haus', name: 'Aussichtsturm', cost: 320000, p: 5, need: 'haus', text: 'Vom Turm sieht man das ganze Rif und das Meer.' },
  dachbar:   { g: 'Haus', name: 'Dachterrasse mit Bar', cost: 120000, p: 3, need: 'haus', text: 'Lounge, Bar und Lichterketten auf dem Dach.' },
  pool:      { g: 'Wasser', name: 'Pool', cost: 90000, p: 3, text: 'Klassischer Pool mit Liegen.' },
  infinity:  { g: 'Wasser', name: 'Infinity-Pool mit Wasserfall', cost: 300000, p: 5, need: 'pool', text: 'Der Rand verschwindet Richtung Meer.' },
  lagune:    { g: 'Wasser', name: 'Lagune mit Insel', cost: 700000, p: 8, need: 'infinity', text: 'Eigene Lagune mit Palmeninsel und Brücke.' },
  palmen:    { g: 'Garten', name: 'Palmenallee', cost: 50000, p: 1, text: 'Palmen säumen die Auffahrt.' },
  brunnen:   { g: 'Garten', name: 'Brunnen mit Goldstatue', cost: 180000, p: 3, text: 'Ein Löwe aus Gold speit Wasser.' },
  labyrinth: { g: 'Garten', name: 'Heckenlabyrinth', cost: 160000, p: 2, text: 'Grüne Gänge für Spaziergänge und Verstecke.' },
  rosen:     { g: 'Garten', name: 'Rosengarten', cost: 60000, p: 1, text: 'Beete in deiner Akzentfarbe.' },
  tor:       { g: 'Eingang', name: 'Prunktor mit Wappen', cost: 120000, p: 2, text: 'Schmiedeeisen, Säulen und dein Wappen.' },
  auffahrt:  { g: 'Eingang', name: 'Gepflasterte Auffahrt', cost: 80000, p: 1, text: 'Marmorplatten vom Tor bis zum Haus.' },
  torhaus:   { g: 'Eingang', name: 'Torhaus mit Wachen', cost: 200000, p: 3, need: 'tor', text: 'Kontrollpunkt mit Schranke. Weniger Neugierige.' },
  garage:    { g: 'Extras', name: 'Garage für 8 Autos', cost: 260000, p: 3, text: 'Halle mit Glasfront. Ohne Garage keine Autosammlung.' },
  helipad:   { g: 'Extras', name: 'Helipad mit Hubschrauber', cost: 350000, p: 4, text: 'Dein Hubschrauber pendelt zwischen Residenz und Farm.' },
  katzen:    { g: 'Zoo', name: 'Raubkatzen-Gehege', cost: 400000, p: 5, text: 'Zwei Großkatzen hinter Glas und Gitter.' },
  flamingos: { g: 'Zoo', name: 'Flamingo-Teich', cost: 140000, p: 2, text: 'Rosa Vögel am eigenen Teich.' },
  giraffen:  { g: 'Zoo', name: 'Giraffen-Gehege', cost: 450000, p: 5, text: 'Die höchsten Bewohner des Rif.' },
  aufstockung:{ g: 'Palast', name: 'Palast-Aufstockung', cost: 20000000, p: 15, need: 'haus', text: 'Ein drittes Geschoss mit Galerie für das Haupthaus.' },
  grosskuppel:{ g: 'Palast', name: 'Große Mittelkuppel', cost: 45000000, p: 25, need: 'aufstockung', text: 'Eine riesige Kuppel über dem Mittelbau, weithin sichtbar.' },
  goldfassade:{ g: 'Palast', name: 'Goldene Fassade', cost: 60000000, p: 30, need: 'haus', text: 'Goldene Gesimse, Säulen und Fensterrahmen.' },
  illumination:{ g: 'Palast', name: 'Fassadenbeleuchtung', cost: 12000000, p: 10, need: 'haus', text: 'Strahler, leuchtende Fenster und Lichtkanten – nachts ein Juwel.' },
  tresor:    { g: 'Extras', name: 'Tresorraum', cost: 300000, p: 4, text: 'Glaspavillon über dem Tresor. Die Geldstapel wachsen mit deinem Kontostand.' },
};
export const RES_CARS = {
  sport:   { name: 'Sportwagen', cost: 180000, p: 2 },
  suv:     { name: 'Geländewagen', cost: 90000, p: 1 },
  pickup:  { name: 'Pick-up', cost: 45000, p: 0.5 },
};
export const CAR_COLORS = [['Rot', 0xc0392b], ['Schwarz', 0x1a1a1a], ['Weiß', 0xf2f2f2], ['Gold', 0xd8b04a], ['Blau', 0x2a5fc0], ['Grün', 0x2f8a4a], ['Lila', 0x7a4ab0], ['Orange', 0xf08a2a]];
// Baumhausimperium (nur Welt 7, Amazonas): Luxusanwesen in Riesenbäumen unter dem Tafelberg
export const CANOPY_WORLD = 6;
export const CANOPY_LEVELS = [
  { name: 'Baumhaus', cost: 5e6, p: 6, text: 'Holzplattform im ersten Riesenbaum, kleines Wohnhaus mit Palmstroh, Strickleiter.' },
  { name: 'Dschungel-Lodge', cost: 12e6, p: 10, text: 'Zweites Baumhaus, Hängebrücke, Aussichtsterrasse mit Blick auf den Wasserfall.' },
  { name: 'Canopy-Villa', cost: 25e6, p: 16, text: 'Luxuswohnhaus mit Glasfronten, schwebender Pool im dritten Baum.' },
  { name: 'Baumkronen-Resort', cost: 50e6, p: 24, text: 'Wohntürme, Lounge im vierten Baum und eine private Seilbahn hinauf auf den Tafelberg.' },
  { name: 'Sky Garden', cost: 85e6, p: 32, text: 'Exotische Schaugärten auf mehreren Ebenen, hängende Gärten an den Stämmen.' },
  { name: 'Dschungelpalast', cost: 150e6, p: 45, text: 'Infinitypool mit Wasserfallterrasse, Goldverzierungen, Helipad ganz oben.' },
  { name: 'Canopy City', cost: 250e6, p: 60, text: 'Ein privates Baumkronendorf mit Personal, Besuchern, Laternen und vielen Brücken.' },
  { name: 'Amazonas-Krone', cost: 500e6, p: 90, text: 'Ein monumentaler Zentralbaum, gläserne Brücken, leuchtende Gärten und ein goldener Kronenpalast.' },
];
// ---------- Versandzentrum am Kartenrand (jede Welt): mehr Pack-Kapazität für den Online-Shop ----------
// cap = zusätzliche Pakete pro Tag, cost = Grundpreis (× Weltfaktor), trucks = Lkw im Umlauf
export const VZ_LEVELS = [
  { name: 'Umschlaghalle', cost: 1.5e6, cap: 250, trucks: 1, text: 'Eine Halle mit vier Laderampen am Kartenrand, eigene Zufahrt, der erste Sattelzug.' },
  { name: 'Sortieranlage', cost: 4e6, cap: 500, trucks: 1, text: 'Ein Sortiergebäude und ein Förderband in luftiger Höhe zwischen den Hallen.' },
  { name: 'Lkw-Hof', cost: 9e6, cap: 800, trucks: 2, text: 'Großer Hof mit Parkplätzen, Pförtnerhaus und Schranke. Zwei Lkw im Umlauf.' },
  { name: 'Hochregallager', cost: 18e6, cap: 1200, trucks: 2, text: 'Ein 18 Meter hohes Regallager mit deinem Zeichen.' },
  { name: 'Paketroboter', cost: 35e6, cap: 1700, trucks: 3, text: 'Roboterarme auf dem Dach, Drohnen-Landeplatz. Drei Lkw.' },
  { name: 'Kühlhalle & Werkstatt', cost: 65e6, cap: 2400, trucks: 3, text: 'Eine zweite Halle mit Kühlung und eine Werkstatt für die Flotte.' },
  { name: 'Drohnenturm', cost: 120e6, cap: 3200, trucks: 4, text: 'Ein Turm, von dem Paketdrohnen starten und kreisen.' },
  { name: 'Mega-Verteilzentrum', cost: 220e6, cap: 4500, trucks: 4, text: 'Ein Stahldach über dem ganzen Hof, Lichtmasten und eine riesige Leuchtwand mit deinem Logo.' },
];
/** Saint-Valéry: das Versandzentrum ist eine Markthalle aus Gusseisen und Glas (gleiche Werte, eigene Namen) */
export const HALLE_LEVELS = [
  { name: 'Erster Pavillon', text: 'Ein Glaspavillon auf Backsteinsockel an der Ladestraße, der erste Sattelzug.' },
  { name: 'Zweiter Pavillon', text: 'Ein zweiter Pavillon gegenüber, dazwischen die Ladestraße.' },
  { name: 'Glasdach & Markt', text: 'Ein Glasdach über der Ladestraße und Marktstände am Eingang. Zwei Lkw im Umlauf.' },
  { name: 'Große Halle', text: 'Die Osthälfte kommt dazu: vier Pavillons wie eine echte Pariser Markthalle.' },
  { name: 'Banner & Laternen', text: 'Banner in deiner Markenfarbe an den Giebeln, Laternen am Platz. Drei Lkw.' },
  { name: 'Kühlpavillon & Werkstatt', text: 'Ein Pavillon mit blauem Kühlglas und eine Werkstatt aus Backstein.' },
  { name: 'Uhrturm', text: 'Ein Uhrturm aus Gusseisen, oben landen die Paketdrohnen.' },
  { name: 'Prunktor', text: 'Ein Tor mit Steinpfeilern, Eisenbogen, Uhr und Leuchtschrift in deiner Farbe.' },
];
/** Stufen des Versandzentrums passend zur Welt */
export const vzLevels = (s) => (s?.world === PARIS_WORLD ? VZ_LEVELS.map((l, i) => ({ ...l, ...HALLE_LEVELS[i] })) : VZ_LEVELS);
/** Preis passend zur Welt: frühe Welten günstiger, späte teurer */
export const VZ_FACTOR = [0.3, 0.45, 0.7, 1, 1.5, 2.2, 3, 4.2];
export const vzCost = (s, i) => Math.round(VZ_LEVELS[i].cost * (VZ_FACTOR[s?.world ?? 0] ?? 1) / 1e5) * 1e5;
export const vzCap = (s) => VZ_LEVELS[(s?.vz?.level ?? 0) - 1]?.cap ?? 0;
/** Sammlergarten im Baumhausimperium: Ausstellung aller entdeckten Exoten auf einer Plattform in den Baumkronen */
export const GARDEN = { cost: 30e6, need: 2, p: 15, pEach: 4, x0: -48.5, x1: -31, z0: -149.4, z1: -141.4, h: 14 };   // h = Deckhöhe über dem Baumhaus-Boden
// ---------- Hacienda del Sol (nur Welt 8, San Delgado): Luxusresidenz auf dem Berg über der Stadt ----------
export const HAC = { x0: -246, x1: -146, z0: -193, z1: -125, y: 15.5, gate: { x: -196, z: -125 } };
export const HAC_LEVELS = [
  { name: 'Landhaus', cost: 10e6, p: 8, text: 'Ein einstöckiges Landhaus mit Veranda und niedriger Mauer auf dem Berg.' },
  { name: 'Mexikanische Villa', cost: 25e6, p: 12, text: 'Zwei Geschosse, Bogenfenster und eine schattige Veranda.' },
  { name: 'Hacienda', cost: 50e6, p: 18, text: 'Zwei Seitenflügel um einen Innenhof – die klassische Hacienda.' },
  { name: 'Luxus-Hacienda', cost: 100e6, p: 26, text: 'Längere Flügel, ein Obergeschoss im Haupthaus und ein kleiner Glockenturm.' },
  { name: 'Privatpalast', cost: 180e6, p: 36, text: 'Ein hoher Mittelbau mit Balustrade und großer Freitreppe.' },
  { name: 'Grand Hacienda', cost: 300e6, p: 48, text: 'Ein geschlossener Hof mit vier Ecktürmen.' },
  { name: 'Palacio del Sol', cost: 500e6, p: 64, text: 'Eine goldene Sonne an der Fassade, Terrassen in Stufen und ein Prunksaal.' },
  { name: 'Imperio del Sol', cost: 800e6, p: 90, text: 'Zweiter Hof, riesige Sonnenscheibe auf dem Dach und Licht über der ganzen Stadt.' },
];
export const HAC_PARTS = {
  tor:        { g: 'Eingang', name: 'Monumentales Eingangstor', cost: 12e6, p: 4, text: 'Steinbogen mit Sonnenwappen und schmiedeeisernem Tor.' },
  auffahrt:   { g: 'Eingang', name: 'Lange Palmenauffahrt', cost: 8e6, p: 3, text: 'Gepflasterte Auffahrt mit hohen Palmen links und rechts.' },
  statue:     { g: 'Eingang', name: 'Goldene Statue', cost: 40e6, p: 8, text: 'Ein goldener Reiter auf einem Sockel am Ende der Auffahrt.' },
  garage:     { g: 'Eingang', name: 'Luxusgarage', cost: 30e6, p: 5, text: 'Garage mit Glastoren und drei Sportwagen davor.' },
  saeulen:    { g: 'Haus', name: 'Große Säulengänge', cost: 25e6, p: 5, text: 'Arkaden mit Rundbögen vor dem ganzen Haus.' },
  dach:       { g: 'Haus', name: 'Terrakottadächer', cost: 15e6, p: 3, text: 'Ziegeldächer in deiner Dachfarbe statt flacher Dächer.' },
  fluegel:    { g: 'Haus', name: 'Zusätzliche Gebäudeflügel', cost: 60e6, p: 8, lvl: 3, text: 'Zwei weitere Flügel außen an den Seiten.' },
  innenhof:   { g: 'Haus', name: 'Innenhof mit Garten', cost: 20e6, p: 4, lvl: 3, text: 'Orangenbäume, Beete und ein kleiner Brunnen im Hof.' },
  dachterrasse:{ g: 'Haus', name: 'Begehbare Dachterrasse', cost: 18e6, p: 4, lvl: 2, text: 'Liegen, Sonnensegel und Blick über die ganze Stadt.' },
  gaeste:     { g: 'Haus', name: 'Gästevilla', cost: 45e6, p: 6, text: 'Eigene kleine Villa für Gäste im Westen.' },
  turm:       { g: 'Haus', name: 'Aussichtsturm', cost: 35e6, p: 6, text: 'Schlanker Turm an der Mauerecke mit Blick bis zum Meer.' },
  brunnen:    { g: 'Wasser', name: 'Zentraler Springbrunnen', cost: 14e6, p: 4, text: 'Großer Brunnen mit drei Schalen vor dem Haupthaus.' },
  infinity:   { g: 'Wasser', name: 'Infinitypool', cost: 55e6, p: 8, text: 'Der Rand verschwindet über der Stadt.' },
  wasserfall: { g: 'Wasser', name: 'Wasserfallpool', cost: 50e6, p: 7, text: 'Pool mit Felsen, von denen Wasser herabfällt.' },
  poolbar:    { g: 'Wasser', name: 'Poolbar', cost: 12e6, p: 3, need: 'infinity', text: 'Bar mit Hockern direkt am Infinitypool.' },
  see:        { g: 'Wasser', name: 'Privater See', cost: 70e6, p: 8, text: 'Ein kleiner See mit Steg und Ruderboot.' },
  kakteen:    { g: 'Garten', name: 'Kaktusgarten', cost: 6e6, p: 2, text: 'Riesige Säulenkakteen, Agaven und Steine.' },
  party:      { g: 'Garten', name: 'Partyterrasse', cost: 28e6, p: 5, text: 'Holzdeck mit Lichterketten, Lounge und DJ-Pult.' },
  kino:       { g: 'Garten', name: 'Open-Air-Kino', cost: 22e6, p: 4, text: 'Große Leinwand und Liegen unter dem Sternenhimmel.' },
  stall:      { g: 'Pferde', name: 'Pferdestall', cost: 40e6, p: 6, text: 'Stall mit Boxen und drei Pferden.' },
  koppel:     { g: 'Pferde', name: 'Pferdekoppel', cost: 25e6, p: 4, need: 'stall', text: 'Eingezäunte Weide, auf der die Pferde laufen.' },
  fussball:   { g: 'Sport', name: 'Privater Fußballplatz', cost: 35e6, p: 5, text: 'Rasenplatz mit Toren und Flutlicht.' },
  tennis:     { g: 'Sport', name: 'Tennisplatz', cost: 20e6, p: 4, text: 'Sandplatz mit Netz und Zaun.' },
  basketball: { g: 'Sport', name: 'Basketballplatz', cost: 15e6, p: 3, text: 'Betonplatz mit zwei Körben.' },
  helipad:    { g: 'Sport', name: 'Helikopterlandeplatz', cost: 60e6, p: 7, text: 'Landeplatz mit Lichtern und eigenem Hubschrauber.' },
};
export const HAC_COLORS = {
  fassade: [['Weiß', 0xf2ead8], ['Ocker', 0xd9a56b], ['Terrakotta', 0xc46b45], ['Rosa', 0xe0a090], ['Gelb', 0xe3bd63], ['Türkis', 0x58a99e]],
  dach: [['Terrakotta', 0xb8553a], ['Rot', 0x9a2f22], ['Braun', 0x6a4a30], ['Grün', 0x3a6a4a], ['Schiefer', 0x3a3f48]],
  rahmen: [['Holz', 0x6a4a30], ['Weiß', 0xf2f2ee], ['Schwarz', 0x1a1a1a], ['Grün', 0x2f6a4a], ['Blau', 0x2f5fa8]],
  boden: [['Terrakotta', 0xc46b45], ['Sandstein', 0xd8c8a8], ['Marmor', 0xece8e0], ['Schiefer', 0x5a5f68]],
  akzent: [['Gold', 0xd8a830], ['Kobalt', 0x2f4fa8], ['Rot', 0xc0392b], ['Grün', 0x2f8a5a], ['Türkis', 0x2fb0a8]],
  pool: [['Türkis', 0x43b9bd], ['Blau', 0x2f7fc8], ['Smaragd', 0x2fa88a], ['Lagune', 0x7fd8e0]],
};
export const hacPrestige = (s) => { const h = s.hacienda; if (!h?.level) return 0; return HAC_LEVELS.slice(0, h.level).reduce((a, l) => a + l.p, 0) + (h.parts ?? []).reduce((a, id) => a + (HAC_PARTS[id]?.p ?? 0), 0); };
/** Prestige der Residenz */
export function prestige(s) {
  const r = s.res, c = s.club;
  const club = hacPrestige(s) + gpPrestige(s) + (c?.owned ? CLUB_LEVELS.slice(0, c.level).reduce((a, l) => a + l.p, 0) + (c.pool ? 4 : 0) : 0) + MARINA_LEVELS.slice(0, s.marina?.level ?? 0).reduce((a, l) => a + l.p, 0) + CANOPY_LEVELS.slice(0, s.canopy?.level ?? 0).reduce((a, l) => a + l.p, 0) + (s.canopy?.garden ? GARDEN.p + Object.keys(s.collection ?? {}).length * GARDEN.pEach : 0);
  if (!r?.owned) return club;
  return club + r.parts.reduce((a, id) => a + (RES_PARTS[id]?.p ?? 0), 0) + r.cars.reduce((a, c2) => a + (RES_CARS[c2.type]?.p ?? 0), 0);
}

// ---------- Privat-Marina am Strand vor der Residenz (braucht die Residenz) ----------
export const MARINA = { x: -154, z0: 98, pier: 150 };
export const MARINA_LEVELS = [
  { name: 'Bootssteg mit Speedboot', cost: 12000000, p: 10, text: 'Holzsteg ins Meer, ein schnelles Motorboot und ein Weg vom Tor zum Strand.' },
  { name: 'Bootshaus und Yacht', cost: 35000000, p: 18, text: 'Bootshaus am Strand, längerer Steg, eine weiße Yacht.' },
  { name: 'Superyacht und Mole', cost: 90000000, p: 30, text: 'Steinmole mit Leuchtfeuer und eine Superyacht mit Hubschrauberdeck.' },
  { name: 'Yachthafen mit Clubhaus', cost: 200000000, p: 50, text: 'Eigener Hafen mit Clubhaus, zweiter Superyacht, Jetskis und Lichtern.' },
];

// ---------- Welten: jede Welt hat eine Obergrenze für Ausbau-Stufen ----------
// cap = höchste Gebäude-Stufe (von 15). Alles andere wird anteilig begrenzt.
export const WORLDS = [
  { id: 'gruen', name: 'Marokko – Rif', theme: 'gruen', cap: 4, cost: 0, town: 'Marsa Taziri', text: 'Grüne Hügel, Olivenhaine und das Rif-Gebirge. Hier fängt alles an.' },
  { id: 'wueste', name: 'Marokko – Wüste', theme: 'wueste', cap: 7, cost: 5e6, town: 'Ksar Tamdult', text: 'Sanddünen, rote Felsen und eine Oase am Fluss. Residenz und Nachtclub werden möglich.' },
  { id: 'lagune', name: 'Florida-Lagune', theme: 'lagune', cap: 10, cost: 2.5e7, town: 'Mangrove Key', text: 'Sumpf, Mangroven und warme Lagunen. Jetzt geht auch die Privat-Marina.' },
  { id: 'russland', name: 'Russland – Taiga', theme: 'russland', cap: 13, cost: 7e7, town: 'Beresowka', text: 'Schnee, Birkenwälder und Holzhäuser. Fast alles lässt sich ausbauen.' },
  { id: 'tropen', name: 'Tropen-Insel', theme: 'tropen', cap: 15, cost: 2e8, town: 'Isla Verde', text: 'Dschungel, Vulkan und türkises Meer. Alle bisherigen Stufen voll ausbaubar.' },
  { id: 'atoll', name: 'Karibik-Atoll', theme: 'atoll', cap: 20, cost: 3.5e8, town: 'Coral Cay', text: 'Inseln in einer türkisen Lagune, verbunden durch Hängebrücken, Fähren und Wasserflugzeuge. Gebäude bis Stufe 20.' },
  { id: 'dschungel', name: 'Amazonas-Dschungel', theme: 'dschungel', cap: 20, cost: 6e8, town: 'Puerto Selva', text: 'Dichter Regenwald an einem riesigen braunen Fluss, Wasserfall vom Tafelberg, Papageien und Affen in den Baumkronen, schwüle Regenschauer.' },
  { id: 'mexiko', name: 'Mexiko – San Delgado', theme: 'mexiko', cap: 25, cost: 1.2e9, town: 'San Delgado', text: 'Eine bunte Küstenstadt am Hang: enge Gassen, Flachdächer, Strandpromenade und Villen am Berg. Dein Anbau wandert auf die Dächer – kaufe Nachbarhäuser und ganze Blocks.' },
  { id: 'thai', name: 'Thailand – Koh Sawan', theme: 'thai', cap: 30, cost: 3e9, town: 'Koh Sawan', text: 'Sechs Inseln im jadegrünen Meer zwischen hohen Kalkfelsen: Hauptinsel, Dorf, Reisterrassen, Hafen, Tempel und eine Luxusinsel für den Jade Palace. Gebäude bis Stufe 30.' },
  { id: 'terra', name: 'Terra Grande', theme: 'terra', cap: 35, cost: 1e10, town: 'Terra Grande', text: 'Die letzte und größte Welt: doppelt so groß, alle Landschaften auf einer Karte – Schneegebirge, Wüste, Savanne, Regenwald, Mangroven, Küstenstadt und Inseln. Autobahn, Eisenbahn und Platz für die Mega-Farm.' },
  { id: 'paris', name: 'Saint-Valéry (Bonus)', theme: 'paris', cap: 35, cost: 1.5e10, town: 'Saint-Valéry', text: 'Bonuswelt: eine Stadt nach Pariser Vorbild – cremefarbene Steinfassaden, graue Mansarddächer, Boulevards mit Cafés, ein Fluss mit Steinbrücken. Deine Farm liegt auf den Dachterrassen ganzer Häuserblocks, dazu ein eigenes Dachkonzert.' },
  { id: 'napoli', name: 'Italien – Porto Vesta', theme: 'napoli', cap: 35, cost: 3e10, town: 'Porto Vesta', text: 'Welt 12: eine Hafenstadt am Golf, bunte Häuser übereinander am Hang, Wäsche über den Gassen, Fischerboote und Fähren, dahinter der Vulkan Monte Vesta. Hier regiert der Clan Vitale.' },
];
export const worldOf = (s) => WORLDS[s?.world ?? 0] ?? WORLDS[0];
// Ortsnamen je Welt (Texte, Sprungziele, Kunden-Städte). Alles erfunden bzw. nur grobe Regionen.
export const LOCAL = {
  gruen:     { village: 'Taziri', port: 'Hafen Marsa', grove: 'Olivenhaine', region: 'Rif', bank: 'Banque Populaire du Rif', press: 'Rabat', cities: ['Tanger', 'Casablanca', 'Rabat', 'Fès', 'Marrakesch', 'Agadir', 'Tétouan', 'Oujda'] },
  wueste:    { village: 'Tamdult', port: 'Flusshafen Tamdult', grove: 'Dattelpalmen', region: 'Süden', bank: 'Banque du Sud', press: 'Marrakesch', cities: ['Marrakesch', 'Ouarzazate', 'Zagora', 'Errachidia', 'Agadir', 'Tinghir', 'Merzouga', 'Guelmim'] },
  lagune:    { village: 'Mangrove Key', port: 'Bootshafen Key', grove: 'Zitrushaine', region: 'Lagune', bank: 'Gulf Coast Savings', press: 'Miami', cities: ['Miami', 'Tampa', 'Orlando', 'Key West', 'Naples', 'Fort Myers', 'Sarasota', 'Tallahassee'] },
  russland:  { village: 'Beresowka', port: 'Hafen Beresowka', grove: 'Birkenwald', region: 'Taiga', bank: 'Taiga-Kreditbank', press: 'Nowosibirsk', cities: ['Moskau', 'Nowosibirsk', 'Omsk', 'Tomsk', 'Krasnojarsk', 'Irkutsk', 'Jekaterinburg', 'Kasan'] },
  tropen:    { village: 'Isla Verde', port: 'Hafen Isla Verde', grove: 'Bananenhaine', region: 'Insel', bank: 'Banco Isleño', press: 'der Hauptstadt', cities: ['Puerto Sol', 'Bahía Azul', 'San Lucas', 'Playa Roja', 'Cayo Largo', 'Vista Mar', 'El Faro', 'Monte Verde'] },
  atoll:     { village: 'Coral Cay', port: 'Frachthafen Coral Cay', grove: 'Kokospalmen', region: 'Atoll', bank: 'Caribbean Reef Bank', press: 'Nassau', cities: ['Nassau', 'Kingston', 'Bridgetown', 'Havanna', 'Santo Domingo', 'Port of Spain', 'San Juan', 'Willemstad'] },
  dschungel: { village: 'Puerto Selva', port: 'Flusshafen Puerto Selva', grove: 'Regenwald', region: 'Amazonas', bank: 'Banco del Río', press: 'Manaus', cities: ['Manaus', 'Iquitos', 'Belém', 'Leticia', 'Santarém', 'Pucallpa', 'Porto Velho', 'Tabatinga'] },
  thai:      { village: 'Ban Sawan', port: 'Hafen Koh Sawan', grove: 'Reisterrassen', region: 'Inseln', bank: 'Siam Island Bank', press: 'Bangkok', cities: ['Bangkok', 'Phuket', 'Krabi', 'Chiang Mai', 'Pattaya', 'Hua Hin', 'Surat Thani', 'Ko Samui'] },
  terra:     { village: 'Terra Grande', port: 'Frachthafen Terra Grande', grove: 'Olivenhügel', region: 'Terra Grande', bank: 'Banco Grande', press: 'der Hauptstadt', cities: ['Puerto Alto', 'Villa Norte', 'San Ramón', 'Costa Real', 'Monte Claro', 'Río Verde', 'Bahía Grande', 'Sierra Blanca'] },
  paris:     { village: 'Saint-Valéry', port: 'Quai Saint-Valéry', grove: 'Dachgärten', region: 'Stadt', bank: 'Banque de la Rive', press: 'Saint-Valéry', cities: ['Lyon-sur-Rive', 'Marbourg', 'Port-Lune', 'Belleroche', 'Valmont', 'Saint-Aubin', 'Rocheval', 'Clairmont'] },
  mexiko:    { village: 'San Delgado', port: 'Hafen San Delgado', grove: 'Agavenfelder', region: 'Küste', bank: 'Banco del Pacífico', press: 'Guadalajara', cities: ['Guadalajara', 'Monterrey', 'Puebla', 'Oaxaca', 'Mazatlán', 'Acapulco', 'Mérida', 'Tijuana'] },
  napoli:    { village: 'Porto Vesta', port: 'Porto Vesta', grove: 'Zitronenhaine', region: 'Golf', bank: 'Banca del Golfo', press: 'Porto Vesta', cities: ['Napoli', 'Roma', 'Salerno', 'Bari', 'Palermo', 'Milano', 'Genova', 'Marseille'] },
};
export const localOf = (s) => LOCAL[worldOf(s).id] ?? LOCAL.gruen;
/** Höchste erlaubte Stufe in der aktuellen Welt für etwas mit len Stufen */
// Gegner-Familie je Welt: Welt 1–3 El Mansouri, Welt 4 die Göttings, Welt 5–6 Familie Ayri
export const RIVALS = [
  { family: 'El Mansouri', leader: 'Driss El Mansouri', first: 'Driss', place: 'Gut El Mansouri', acc: 'das Gut El Mansouri', men: 'Männer von El Mansouri' },
  { family: 'die Göttings', leader: 'Viktor Götting', first: 'Viktor', place: 'Hof Götting', acc: 'den Hof Götting', men: 'Leute der Göttings' },
  { family: 'Familie Ayri', leader: 'Samir Ayri', first: 'Samir', place: 'Anwesen Ayri', acc: 'das Anwesen Ayri', men: 'Männer der Familie Ayri' },
  { family: 'die Varelas', leader: 'Ramón Varela', first: 'Ramón', place: 'Villa Varela', acc: 'die Villa Varela', men: 'Leute der Varelas' },
  { family: 'Familie Kittisak', leader: 'Anan Kittisak', first: 'Anan', place: 'Anwesen Kittisak', acc: 'das Anwesen Kittisak', men: 'Leute der Kittisaks' },
  { family: 'der Clan Vitale', leader: 'Don Salvo Vitale', first: 'Salvo', place: 'Villa Vitale', acc: 'die Villa Vitale', men: 'Männer des Clans Vitale' },
];
/** Welt 8 (Index 7): Stadtwelt San Delgado – keine Residenz, kein Club, keine Marina */
export const MEX_WORLD = 7;
/** Welt 10 (Index 9): Terra Grande – 1.120 m Karte mit allen Landschaften */
export const TERRA_WORLD = 9;
/** Welt 9 (Index 8): Thailand – Koh Sawan, sechs Inseln, Jade Palace statt Residenz */
export const THAI_WORLD = 8;
/** Welt 11 (Index 10): Bonuswelt Saint-Valéry – Pariser Dächer, Dachfarm wie in San Delgado, Dachkonzert statt Nachtclub */
export const PARIS_WORLD = 10;
/** Welt 12 (Index 11): Hafenstadt Porto Vesta im Neapel-Stil */
export const NAPOLI_WORLD = 11;
/** Dachkonzert in Saint-Valéry: gleiche Kosten und Einnahmen wie der Nachtclub, eigene Stufen */
export const rivalOf = (s) => RIVALS[(s?.world ?? 0) <= 2 ? 0 : s.world === 3 ? 1 : s.world === 7 ? 3 : s.world === 10 ? 3 : s.world === NAPOLI_WORLD ? 5 : s.world >= 8 ? 4 : 2];
export const allowedLevel = (s, len) => (worldOf(s).cap >= 20 ? Infinity : Math.ceil(len * worldOf(s).cap / 15 - 1e-9));
/** Ab welcher Welt (Index) ist Stufe lvl von len erlaubt? */
export const worldFor = (len, lvl) => (lvl > 30 ? WORLDS.findIndex((w) => w.cap >= 35) : lvl > 25 ? WORLDS.findIndex((w) => w.cap >= 30) : lvl > 20 ? WORLDS.findIndex((w) => w.cap >= 25) : lvl > len ? WORLDS.findIndex((w) => w.cap >= 20) : Math.max(0, WORLDS.findIndex((w) => Math.ceil(len * w.cap / 15 - 1e-9) >= lvl)));
export const worldLabel = (w) => `Welt ${w + 1}: ${WORLDS[w].name}`;

// ---------- Schmuggel-Bucht: eigene Boote bringen Ware nachts ins Ausland ----------
// cap = kg pro Nacht, price = Preis gegenüber dem Inlandsverkauf, risk = Chance, dass die Küstenwache eine Fahrt abfängt
export const COVE = { x: -227, z0: 108, z1: 130, pier: 150 };
// Frachthafen (nur Welt 6, Karibik-Atoll): eigene Hafeninsel vor dem Riff.
// cap = kg pro Abfahrt, price = Preis gegenüber dem Inlandsverkauf, every = alle n Tage legt ein Frachter ab, ships = Liegeplätze
export const PORT_WORLD = 5;
export const PORT_LEVELS = [
  { name: 'Holzsteg & Zollhaus', cost: 5e6, cap: 1500, price: 1.4, every: 4, ships: 1, text: 'Ein langer Holzsteg ins tiefe Wasser und ein kleines Zollhaus. Alle 4 Tage legt ein Küstenfrachter an.' },
  { name: 'Betonkai', cost: 12e6, cap: 2500, price: 1.5, every: 4, ships: 1, text: 'Eine Kaimauer über die ganze Insel, Poller, Flutlicht und Lkw-Ring.' },
  { name: 'Containerkräne', cost: 25e6, cap: 4000, price: 1.6, every: 3, ships: 1, text: 'Zwei riesige Containerbrücken laden größere Feederschiffe. Alle 3 Tage.' },
  { name: 'Containerlager', cost: 45e6, cap: 6000, price: 1.7, every: 3, ships: 1, text: 'Stapelflächen, Zaun und Torhaus. Deine Ware verschwindet zwischen tausenden Containern.' },
  { name: 'Hochstapel & Portalhubwagen', cost: 75e6, cap: 8000, price: 1.8, every: 2, ships: 1, text: 'Vier Container hoch, Portalkran und flinke Hubwagen. Alle 2 Tage ein Panamax-Frachter.' },
  { name: 'Kontroll- & Leuchtturm', cost: 120e6, cap: 11000, price: 1.9, every: 2, ships: 1, text: 'Ein gläserner Kontrollturm und ein Leuchtturm auf der Mole. Nachts blinkt alles.' },
  { name: 'Doppelterminal', cost: 180e6, cap: 15000, price: 2.0, every: 1, ships: 2, text: 'Zweiter Liegeplatz an einer neuen Mole, vier Kräne, große Lagerhalle. Jeden Tag legen Schiffe ab.' },
  { name: 'Mega-Terminal', cost: 260e6, cap: 20000, price: 2.2, every: 1, ships: 2, text: 'Der größte Hafen der Karibik: Mega-Frachter, Halle mit deinem Logo, Hubschrauberlandeplatz.' },
];
// Flusshafen (nur Welt 7, Amazonas): eigener Hafen an der Flussbiegung, Flussfrachter und Schubverbände flussabwärts zum Meer
export const RIVER_WORLD = 6;
export const RIVER_LEVELS = [
  { name: 'Holzsteg & Bootsschuppen', cost: 8e6, cap: 2000, price: 1.5, every: 4, ships: 1, text: 'Ein Steg auf Holzpfählen, ein Schuppen mit Wellblech und ein kleines Flussboot. Alle 4 Tage legt es ab.' },
  { name: 'Ponton-Anleger', cost: 18e6, cap: 3500, price: 1.6, every: 4, ships: 1, text: 'Schwimmende Pontons, die mit dem Wasserstand steigen. Ein größerer Flussfrachter passt an.' },
  { name: 'Stelzenkran', cost: 35e6, cap: 5500, price: 1.7, every: 3, ships: 1, text: 'Ein Ladekran auf hohen Holzstelzen hebt Paletten direkt aufs Schiff. Alle 3 Tage.' },
  { name: 'Lagerhaus auf Stelzen', cost: 60e6, cap: 8000, price: 1.8, every: 3, ships: 1, text: 'Ein großes Lagerhaus über dem Ufer, Rampen und Förderband zum Anleger.' },
  { name: 'Schubverband', cost: 100e6, cap: 12000, price: 1.95, every: 2, ships: 1, text: 'Ein Schubschiff drückt drei Lastkähne flussabwärts. Alle 2 Tage.' },
  { name: 'Trockendock & Funkturm', cost: 160e6, cap: 16000, price: 2.1, every: 2, ships: 1, text: 'Eigene Werft, Funkturm mit Antennen, Flutlicht für die Nachtschicht.' },
  { name: 'Doppelanleger', cost: 300e6, cap: 22000, price: 2.3, every: 1, ships: 2, text: 'Zweiter Anleger, zwei Kräne, jeden Tag fahren zwei Verbände los.' },
  { name: 'Amazonas-Terminal', cost: 520e6, cap: 30000, price: 2.5, every: 1, ships: 2, text: 'Das größte Terminal am Fluss: Kranbrücke, Halle mit deinem Logo, Klappbrücke öffnet sich für deine Frachter.' },
];
// Güterbahnhof (nur Welt 8, San Delgado): Terrasse nördlich der Autobahn, Güterzüge fahren durch Tunnel ins Hinterland.
// Gleiche Felder wie beim Hafen; ships = Züge pro Abfahrtstag
export const RAIL_WORLD = 7;
export const RAIL = { x0: 122, x1: 240, z0: -252, z1: -216, y: 12.5, track: -233, track2: -239, tunW: 124, tunE: 238 };
export const RAIL_LEVELS = [
  { name: 'Abstellgleis & Laderampe', cost: 20e6, cap: 3000, price: 1.6, every: 4, ships: 1, text: 'Ein Gleis aus dem Tunnel, eine Laderampe aus Holz und eine alte Diesellok mit drei Güterwagen. Alle 4 Tage.' },
  { name: 'Lokschuppen & Signale', cost: 45e6, cap: 5000, price: 1.7, every: 3, ships: 1, text: 'Ein Lokschuppen aus Backstein, Formsignale und ein längerer Zug. Alle 3 Tage.' },
  { name: 'Verladekran', cost: 90e6, cap: 8000, price: 1.85, every: 3, ships: 1, text: 'Ein Portalkran über dem Gleis hebt Container auf die Wagen. Auf der Rampe stehen Lkw vom Highway.' },
  { name: 'Güterhalle', cost: 160e6, cap: 12000, price: 2.0, every: 2, ships: 1, text: 'Eine lange Halle mit Bahnsteig und Rolltoren. Alle 2 Tage ein voller Zug.' },
  { name: 'Stellwerk & zweites Gleis', cost: 280e6, cap: 17000, price: 2.15, every: 2, ships: 1, text: 'Ein Stellwerk mit Glaskanzel, zweites Gleis, Weichen und Prellböcke.' },
  { name: 'Containerterminal', cost: 450e6, cap: 23000, price: 2.3, every: 1, ships: 1, text: 'Containerstapel, Flutlichtmasten und ein Greifstapler. Jeden Tag fährt ein Zug.' },
  { name: 'Elektrifizierung', cost: 750e6, cap: 30000, price: 2.5, every: 1, ships: 2, text: 'Oberleitung über beiden Gleisen und E-Loks. Zwei Züge am Tag.' },
  { name: 'Zentralbahnhof San Delgado', cost: 1.2e9, cap: 40000, price: 2.8, every: 1, ships: 2, text: 'Eine große Bahnhofshalle mit Uhrturm und deinem Logo, extralange Züge mit zwölf Wagen.' },
];
// ---------- Lkw-Terminal (nur Koh Sawan): auf der Hafeninsel, Lkw fahren über die Festlandbrücke im Osten ----------
export const TRUCK_WORLD = 8;
export const TRUCK_LEVELS = [
  { name: 'Betriebshof', cost: 50e6, cap: 4000, price: 1.65, every: 4, ships: 2, text: 'Ein Schotterhof mit Büro unter Ziegeldach, eine Holzrampe und zwei Lkw. Alle 4 Tage fährt eine kleine Kolonne aufs Festland.' },
  { name: 'Laderampe & Lagerhalle', cost: 110e6, cap: 6500, price: 1.75, every: 3, ships: 3, text: 'Eine niedrige Lagerhalle mit vier Rampen unter weitem Vordach, Asphalt im Hof. Alle 3 Tage.' },
  { name: 'Speditionshof', cost: 220e6, cap: 10000, price: 1.9, every: 3, ships: 3, text: 'Markierte Lkw-Stellplätze, eine zweite Halle und Gabelstapler zwischen den Rampen.' },
  { name: 'Umschlaghalle', cost: 400e6, cap: 15000, price: 2.05, every: 2, ships: 4, text: 'Die große Halle wächst auf acht Rampen, davor stehen Container. Alle 2 Tage eine volle Kolonne.' },
  { name: 'Containerplatz', cost: 700e6, cap: 21000, price: 2.2, every: 2, ships: 4, text: 'Ein Containerplatz mit Greifstaplern und eine Wendeschleife für Sattelzüge.' },
  { name: 'Logistikzentrum', cost: 1.15e9, cap: 28000, price: 2.4, every: 1, ships: 5, text: 'Eine zweite große Halle mit durchgehendem Vordach und eine Lkw-Waschanlage. Jeden Tag fährt eine Kolonne.' },
  { name: 'Großterminal', cost: 1.9e9, cap: 37000, price: 2.6, every: 1, ships: 6, text: 'Torhaus mit Waage, Parkreihen für Sattelzüge und Containerfahrzeuge, zwei Ausfahrtsspuren.' },
  { name: 'Logistikterminal Koh Sawan', cost: 3e9, cap: 48000, price: 2.9, every: 1, ships: 8, text: 'Die ganze Insel ist Terminal: weiße Hallen mit gestuften Dächern, Gärten, ein Lotusbecken am Torhaus und lange Sattelzug-Kolonnen.' },
];
// ---------- Schmuggel-Terminal (nur Porto Vesta): eigener Block im Containerterminal, dein Frachter am Kai ----------
export const VESTA_PORT_LEVELS = [
  { name: 'Gemieteter Container', cost: 6e8, cap: 6000, price: 1.8, every: 4, ships: 1, text: 'Ein einziger Container in deiner Farbe zwischen tausend anderen. Alle 4 Tage nimmt ihn ein kleiner Feeder mit.' },
  { name: 'Eigene Containerreihe', cost: 1.3e9, cap: 9500, price: 1.9, every: 4, ships: 1, text: 'Ein ganzer Block mit gelber Markierung, zwei Container hoch. Keiner fragt, was drin ist.' },
  { name: 'Lagerhalle am Kai', cost: 2.6e9, cap: 14000, price: 2.05, every: 3, ships: 1, text: 'Eine Halle mit Sheddach, Rolltoren und deinem Schild. Der Block wächst auf drei Lagen. Alle 3 Tage.' },
  { name: 'Eigener Portalkran', cost: 4.6e9, cap: 20000, price: 2.2, every: 3, ships: 1, text: 'Ein gelber Portalkran über deinem Block, die Querträger in deiner Farbe.' },
  { name: 'Nachtschicht', cost: 8e9, cap: 27000, price: 2.4, every: 2, ships: 1, text: 'Flutlichtmasten über dem Block. Nachts flitzen Schnellboote aus der Darsena hinaus aufs Meer. Alle 2 Tage.' },
  { name: 'Eigener Liegeplatz', cost: 1.35e10, cap: 36000, price: 2.6, every: 2, ships: 1, text: 'Dein Frachter mit Streifen in deiner Farbe legt am großen Kai an. Fahnen am Kai, Dach in deiner Farbe.' },
  { name: 'Großer Frachter', cost: 2.2e10, cap: 48000, price: 2.85, every: 1, ships: 1, text: 'Ein Panamax-Frachter und drei Schnellboote. Jeden Tag legt dein Schiff ab.' },
  { name: 'Terminal Vesta', cost: 3.5e10, cap: 64000, price: 3.1, every: 1, ships: 1, text: 'Der ganze Containerhafen tanzt nach deiner Pfeife: alle Kranhäuser in deiner Farbe, der Clan Vitale schaut nur noch zu.' },
];
/** Hafen-Stufen der aktuellen Welt (Frachthafen im Atoll, Flusshafen im Amazonas, Güterbahnhof in San Delgado) */
export const portLevels = (s) => ((s?.world ?? 0) === NAPOLI_WORLD ? VESTA_PORT_LEVELS : (s?.world ?? 0) === TRUCK_WORLD ? TRUCK_LEVELS : (s?.world ?? 0) === RAIL_WORLD ? RAIL_LEVELS : (s?.world ?? 0) === RIVER_WORLD ? RIVER_LEVELS : PORT_LEVELS);
export const portName = (s) => ((s?.world ?? 0) === NAPOLI_WORLD ? 'Schmuggel-Terminal' : (s?.world ?? 0) === TRUCK_WORLD ? 'Lkw-Terminal' : (s?.world ?? 0) === RAIL_WORLD ? 'Güterbahnhof' : (s?.world ?? 0) === RIVER_WORLD ? 'Flusshafen' : 'Frachthafen');
export const FLEET_LEVELS = [
  { name: 'Umgebautes Fischerboot', cost: 250000, cap: 60, price: 1.3, risk: 0.1, boats: 1, text: 'Ein alter Kutter mit doppeltem Boden. Langsam, aber unauffällig.' },
  { name: 'Zwei Schnellboote', cost: 900000, cap: 150, price: 1.4, risk: 0.08, boats: 2, text: 'Zwei flache Motorboote, die nachts ohne Licht fahren.' },
  { name: 'Speedboot-Flotte', cost: 3000000, cap: 350, price: 1.5, risk: 0.06, boats: 3, text: 'Drei Boote, Bootshaus mit Rampe und Funkmast.' },
  { name: 'Offshore-Renner', cost: 10000000, cap: 800, price: 1.6, risk: 0.04, boats: 4, text: 'Lange Rennboote mit vier Motoren. Die Küstenwache sieht nur die Gischt.' },
  { name: 'Halbtaucher', cost: 35000000, cap: 1800, price: 1.75, risk: 0.02, boats: 5, text: 'Ein flaches, fast unsichtbares Boot, das knapp unter der Oberfläche fährt.' },
];

// ---------- Nachtclub in Marsa Taziri ----------
// Einnahmen fließen nur nachts (20–4 Uhr). income = DH pro Nacht.
export const CLUB = { x: 86, z: -10, x0: 72, z0: -22, x1: 100, z1: 2, y: 2, pool: 9000000 };
export const CLUB_LEVELS = [
  { name: 'Bar & Lounge', cost: 2500000, income: 9000, p: 4, text: 'Kleine Bar mit Neonschild, Türsteher und ein paar Parkplätzen.' },
  { name: 'Club mit Tanzfläche', cost: 6000000, income: 22000, p: 7, text: 'Höhere Halle, Glasfront mit Tanzfläche und DJ-Pult, LED-Streifen an der Fassade.' },
  { name: 'VIP-Club', cost: 15000000, income: 55000, p: 12, text: 'Gläserne VIP-Lounge, roter Teppich und Luxus-Parkplatz mit Sportwagen.' },
  { name: 'Club mit Dachterrasse', cost: 35000000, income: 120000, p: 20, text: 'Dachterrasse mit Bar, Palmen, Lichterketten und zweitem DJ.' },
  { name: 'Mega-Club', cost: 80000000, income: 260000, p: 35, text: 'Riesige LED-Wand, Laser über der Stadt, Suchscheinwerfer.' },
];
export const CLUB_WALL = [['Schwarz', 0x1a1a22], ['Weiß', 0xf2f2f2], ['Anthrazit', 0x3a3f4a], ['Gold', 0xc8a04a], ['Bordeaux', 0x5a1a2a], ['Marine', 0x1d2a4a]];
export const CLUB_NEON = [['Pink', 0xff4fd8], ['Cyan', 0x3ae8ff], ['Lila', 0xa05aff], ['Grün', 0x4aff8a], ['Gold', 0xffd24a], ['Rot', 0xff3a4a]];

// Immobilien in der Welt. income = DH pro Tag (Grundwert), upkeep = DH pro Tag.
export const PROPERTIES = [
  { id: 'dorfhaus', name: 'Wohnhaus im Ort', kind: 'Wohnhaus', price: 16000, income: 230, upkeep: 30, minRep: 0,
    text: 'Zwei Etagen, Dachterrasse, zuverlässige Mieter. Über die Miete fließt sauberes Geld.' },
  { id: 'marktstand', name: 'Stand am Souk', kind: 'Handel', price: 11000, income: 210, upkeep: 40, minRep: 0, repFactor: true,
    text: 'Gewürze und Trockenfrüchte. Läuft besser, je bekannter du bist.' },
  { id: 'werkstatt_dorf', name: 'Garage an der Landstraße', kind: 'Garage', price: 36000, income: 610, upkeep: 120, minRep: 30,
    text: 'Reparaturen für Pick-ups und Mopeds. Bringt auch Kontakte.' },
  { id: 'olivenhain', name: 'Olivenhain Aït Bou', kind: 'Plantage', price: 42000, income: 780, upkeep: 160, minRep: 25, seasonal: true,
    text: 'Alte Bäume, gutes Öl. Ertrag schwankt mit der Saison.' },
  { id: 'fischerboot', name: 'Fischerboot „Zahra“', kind: 'Fischerei', price: 24000, income: 480, upkeep: 90, minRep: 15, volatile: true,
    text: 'Fährt jeden Morgen raus. Mal voller Fang, mal leeres Netz.' },
  { id: 'cafe', name: 'Café am Hafen', kind: 'Gastronomie', price: 58000, income: 1050, upkeep: 260, minRep: 45, repFactor: true,
    text: 'Minztee und Fisch vom Grill mit Blick aufs Wasser. Treffpunkt des Hafens.' },
  { id: 'gaestehaus', name: 'Gästehaus am Strand', kind: 'Hotel', price: 110000, income: 2100, upkeep: 480, minRep: 60, repFactor: true,
    text: 'Zwölf Zimmer, Dachterrasse, Meerblick. Das erste Hotel deines Imperiums.' },
];

export const FIRST_NAMES = ['Youssef', 'Hamza', 'Amine', 'Rachid', 'Saïd', 'Karim', 'Omar', 'Mehdi', 'Khalid', 'Nabil', 'Fatima',
  'Khadija', 'Samira', 'Naïma', 'Hassan', 'Brahim', 'Mustapha', 'Aïcha', 'Zineb', 'Ayoub', 'Ilyas', 'Soufiane', 'Latifa',
  'Malika', 'Jamal', 'Tarik', 'Hicham', 'Yassine', 'Imane', 'Rida', 'Salah', 'Houda', 'Adil', 'Najat', 'Othmane'];
export const LAST_INITIALS = 'ABBEFHKLMNORSTZ';
export const ROLES = ['Feldarbeit', 'Feldarbeit', 'Feldarbeit', 'Ernte', 'Bewässerung', 'Lager', 'Technik'];

// Sorten: growth = Dauer (1 = 5 Tage), yield = Ertrag, price = Preis, attn = Auffälligkeit, care = nötige Qualität für vollen Ertrag.
// Aussehen: tint = Blattfarbe, bud = Blütenfarbe, late = Blattfarbe kurz vor der Ernte (z. B. lila), h = Höhe, w = Breite,
// frost = wie stark die Blüten glitzern. Werte sind reine Spielmechanik.
export const RARITY = {
  gewoehnlich: { name: 'Gewöhnlich', color: '#9aa6c0' }, selten: { name: 'Selten', color: '#4aa8ff' },
  episch: { name: 'Episch', color: '#b469ff' }, legendaer: { name: 'Legendär', color: '#f4b23a' }, mythisch: { name: 'Mythisch', color: '#ff4fd8' }, eigen: { name: 'Eigene Kreuzung', color: '#ff5a3c' },
};
const S = (id, name, origin, rarity, [growth, yld, price, attn, care], [cost, rep], tint, bud, late, h, w, frost, text) =>
  ({ id, name, origin, rarity, growth, yield: yld, price, attn, care, cost, rep, tint, bud, late, h, w, frost, text });
const K = (id, name, origin, rarity, stats, price, tint, berry, h, w, text) => ({ ...S(id, name, origin, rarity, stats, price, tint, berry, null, h, w, 0, text), crop: 'koka' });
export const STRAINS = [
  S('beldia', 'Beldia', 'Marokkanische Landsorte', 'gewoehnlich', [1.0, 1.0, 0.9, 0.8, 20], [0, 0], [0.38, 0.66, 0.22], [0.8, 0.84, 0.5], null, 1.0, 1.0, 0.2,
    'Die alte Pflanze des Rif. Locker gewachsen, genügsam und unauffällig.'),
  S('khardala', 'Khardala', 'Rif-Hybride', 'gewoehnlich', [0.85, 1.35, 0.75, 1.15, 15], [0, 0], [0.47, 0.74, 0.2], [0.78, 0.82, 0.42], null, 1.1, 1.15, 0.15,
    'Wächst schnell und üppig, bringt aber pro Kilo wenig.'),
  S('skunk1', 'Skunk #1', 'Klassiker', 'gewoehnlich', [0.9, 1.15, 1.0, 1.3, 30], [0, 0], [0.3, 0.56, 0.2], [0.72, 0.8, 0.45], null, 0.95, 1.1, 0.3,
    'Zuverlässig und ertragreich – der Geruch fällt aber auf.'),
  S('ketama', 'Ketama Gold', 'Landsorte aus dem Rif', 'selten', [1.05, 1.05, 1.15, 0.85, 30], [3500, 0], [0.5, 0.66, 0.24], [0.92, 0.78, 0.38], [0.62, 0.6, 0.26], 1.05, 0.95, 0.35,
    'Goldene Blüten, die sich im Herbst gelb färben. Der Stolz der Berge.'),
  S('northern', 'Northern Lights', 'Indica', 'selten', [0.8, 1.0, 1.1, 0.9, 35], [4500, 0], [0.2, 0.48, 0.27], [0.62, 0.78, 0.55], null, 0.8, 1.25, 0.5,
    'Kompakt und schnell. Ideal, um mehr Ernten pro Monat zu schaffen.'),
  S('afghan', 'Afghan Kush', 'Indica aus dem Hindukusch', 'selten', [0.9, 1.1, 1.05, 0.95, 30], [5000, 5], [0.16, 0.38, 0.18], [0.5, 0.62, 0.38], null, 0.75, 1.3, 0.6,
    'Kurz, breit, fast schwarzgrün. Harzige Blüten wie gemacht für Hasch.'),
  S('critical', 'Critical', 'Hybride', 'selten', [0.85, 1.4, 0.95, 1.2, 35], [6500, 10], [0.42, 0.7, 0.16], [0.8, 0.86, 0.5], null, 0.95, 1.2, 0.35,
    'Massenware mit Riesenertrag. Braucht viel Lagerplatz.'),
  S('hindu', 'Hindu Kush', 'Indica', 'selten', [0.95, 1.05, 1.15, 0.9, 40], [7000, 15], [0.22, 0.46, 0.22], [0.66, 0.74, 0.5], null, 0.8, 1.2, 0.55,
    'Robuste Bergsorte mit dichten, duftenden Blüten.'),
  S('widow', 'White Widow', 'Hybride', 'episch', [1.0, 1.1, 1.25, 1.0, 45], [8000, 25], [0.4, 0.62, 0.34], [0.98, 0.99, 0.96], null, 1.0, 1.05, 1.0,
    'Weiß überzuckerte Blüten. Bei Händlern sehr gefragt.'),
  S('durban', 'Durban Poison', 'Sativa aus Südafrika', 'episch', [1.15, 1.15, 1.3, 1.05, 45], [10000, 25], [0.5, 0.78, 0.26], [0.86, 0.92, 0.6], null, 1.4, 0.8, 0.6,
    'Hoch und hellgrün, mit langen, lockeren Blütenständen.'),
  S('sour', 'Sour Diesel', 'Sativa', 'episch', [1.2, 1.15, 1.35, 1.25, 50], [11000, 30], [0.42, 0.64, 0.22], [0.78, 0.86, 0.48], null, 1.3, 0.9, 0.45,
    'Riecht kilometerweit – teuer, aber auffällig.'),
  S('lemon', 'Lemon Haze', 'Sativa', 'episch', [1.2, 1.1, 1.42, 1.05, 50], [12000, 30], [0.66, 0.8, 0.14], [0.98, 0.94, 0.38], null, 1.3, 0.85, 0.5,
    'Hoch, hell und zitronengelb. Langsamer, aber teuer.'),
  S('amnesia', 'Amnesia Haze', 'Sativa', 'episch', [1.35, 1.25, 1.45, 1.1, 55], [13500, 35], [0.4, 0.7, 0.24], [0.84, 0.92, 0.56], null, 1.45, 0.8, 0.55,
    'Riesige Pflanzen, langer Zyklus, Spitzenpreise.'),
  S('tangie', 'Tangie', 'Sativa', 'episch', [1.15, 1.1, 1.4, 1.05, 50], [14000, 35], [0.46, 0.7, 0.22], [1.0, 0.62, 0.22], null, 1.2, 0.95, 0.45,
    'Leuchtend orange Blüten, die nach Mandarinen duften.'),
  S('purple', 'Purple Haze', 'Sativa', 'episch', [1.3, 0.9, 1.6, 1.0, 55], [15000, 40], [0.36, 0.6, 0.3], [0.64, 0.36, 0.88], [0.46, 0.24, 0.6], 1.25, 0.9, 0.6,
    'Färbt sich in der Blüte tief violett. Kleiner Ertrag, Liebhaberpreise.'),
  S('ogkush', 'OG Kush', 'Hybride', 'legendaer', [1.1, 1.0, 1.55, 1.0, 60], [16500, 40], [0.16, 0.4, 0.19], [0.56, 0.74, 0.46], null, 0.9, 1.2, 0.8,
    'Dunkelgrün und dicht. Verlangt viel Pflege.'),
  S('bluedream', 'Blue Dream', 'Hybride', 'legendaer', [1.1, 1.25, 1.35, 1.0, 50], [17000, 45], [0.22, 0.5, 0.56], [0.62, 0.82, 0.95], null, 1.15, 1.0, 0.6,
    'Bläulich schimmernd. Guter Ertrag bei gutem Preis.'),
  S('supersilver', 'Super Silver Haze', 'Sativa', 'legendaer', [1.35, 1.2, 1.55, 1.05, 60], [18500, 45], [0.42, 0.68, 0.36], [0.94, 0.96, 0.96], null, 1.5, 0.8, 1.0,
    'Silbrig glitzernde Riesen. Eine Haze für Kenner.'),
  S('jack', 'Jack Herer', 'Sativa', 'legendaer', [1.25, 1.15, 1.5, 1.0, 60], [19000, 45], [0.5, 0.74, 0.3], [0.88, 0.92, 0.62], null, 1.35, 0.9, 0.7,
    'Eine Legende unter den Sorten. Hoher Anspruch.'),
  S('mango', 'Mango Kush', 'Hybride', 'legendaer', [1.05, 1.1, 1.5, 1.0, 55], [20000, 50], [0.3, 0.56, 0.22], [1.0, 0.76, 0.3], null, 0.95, 1.15, 0.55,
    'Gelb-orange Blüten mit tropischem Duft.'),
  S('gdp', 'Granddaddy Purple', 'Indica', 'legendaer', [1.0, 1.0, 1.65, 1.0, 60], [22000, 50], [0.26, 0.46, 0.28], [0.5, 0.3, 0.78], [0.36, 0.2, 0.5], 0.85, 1.25, 0.8,
    'Kurz, breit und in der Blüte fast schwarz-lila.'),
  S('wedding', 'Wedding Cake', 'Hybride', 'legendaer', [1.1, 1.0, 1.7, 1.05, 65], [24000, 55], [0.3, 0.5, 0.3], [0.98, 0.94, 0.98], [0.42, 0.4, 0.42], 0.95, 1.1, 1.0,
    'Weiß wie Zuckerguss. Nur mit Top-Qualität rentabel.'),
  S('gelato', 'Gelato', 'Hybride', 'legendaer', [1.15, 0.95, 1.8, 1.1, 70], [26000, 55], [0.34, 0.5, 0.3], [0.82, 0.56, 0.88], [0.5, 0.32, 0.52], 0.95, 1.1, 0.8,
    'Die teuerste Sorte im Rif. Lila Blüten mit weißem Frost.'),
  // ---------- Koka: Sträucher statt Hanf, ab Welt 3 (Florida). Werden als Blätter und Koka-Tee verkauft. ----------
  K('k_anden', 'Anden-Grün', 'Koka · Hochland-Strauch', 'gewoehnlich', [1.0, 1.2, 1.15, 1.05, 25], [120000, 30], [0.3, 0.62, 0.22], [0.86, 0.16, 0.12], 0.95, 1.15,
    'Robuster Strauch mit hellgrünen, glänzenden Blättern. Der Einstieg in den Koka-Anbau.'),
  K('k_yungas', 'Yungas-Rot', 'Koka · Talsorte', 'selten', [0.95, 1.1, 1.35, 1.1, 35], [400000, 40], [0.24, 0.54, 0.2], [0.98, 0.12, 0.1], 1.05, 1.1,
    'Trägt besonders viele leuchtend rote Beeren. Bringt gutes Geld.'),
  K('k_nebel', 'Nebelwald', 'Koka · Bergsorte', 'selten', [1.15, 1.05, 1.45, 0.95, 40], [650000, 45], [0.16, 0.42, 0.2], [0.78, 0.18, 0.2], 1.3, 1.0,
    'Hoch und dunkelgrün, wächst langsam im Nebel. Fällt wenig auf.'),
  K('k_inka', 'Inka-Gold', 'Koka · Tempelsorte', 'episch', [1.0, 1.05, 1.7, 1.15, 50], [1500000, 55], [0.5, 0.64, 0.2], [1.0, 0.62, 0.12], 1.0, 1.2,
    'Goldgrüne Blätter und orange Beeren. Sehr begehrt bei Teehändlern.'),
  K('k_condor', 'Kondorblatt', 'Koka · Hangsorte', 'episch', [0.9, 1.35, 1.55, 1.15, 50], [2500000, 60], [0.22, 0.58, 0.3], [0.9, 0.2, 0.3], 1.15, 1.3,
    'Breite Büsche mit riesigen Blättern. Der Ertragskönig.'),
  K('k_sonne', 'Sonnentempel', 'Koka · Legende der Anden', 'legendaer', [1.05, 1.15, 2.0, 1.2, 65], [6000000, 70], [0.34, 0.66, 0.28], [1.0, 0.85, 0.3], 1.1, 1.2,
    'Ein Strauch wie aus einer Sage. Die teuersten Blätter, die es gibt.'),
];
export const START_STRAINS = ['beldia', 'khardala', 'skunk1'];
/** Koka ist ab dieser Welt (Index) anbaubar */
export const KOKA_WORLD = 2;
export const isKoka = (st) => st?.crop === 'koka';
/** Eigene Kreuzungen (aus dem Spielstand, beim Laden gesetzt) */
export const CUSTOM = [];
export const allStrains = () => [...STRAINS, ...CUSTOM];
export const strainOf = (id) => STRAINS.find((x) => x.id === id) ?? CUSTOM.find((x) => x.id === id) ?? STRAINS[0];
export function setCustom(list) { CUSTOM.length = 0; for (const c of list ?? []) CUSTOM.push(c); }
// ---------- Terra Grande (Welt 10): Großprojekte – jede Stufe ergänzt neue Gebäudeflügel und Anlagen ----------
export const GP_ORDER = ['luxusinsel', 'safari', 'freizeitpark', 'staudamm', 'winterresort', 'baumhaus', 'jade', 'flughafen'];
export const GP = {
  luxusinsel: { name: 'Private Luxusinsel', short: 'Palast, Pools, Gärten, Yachthafen', text: 'Die größte Privatinsel vor der Küste: ein monumentaler Palast mit Ehrenhof, Poollandschaft, Gärten, Gästevillen und eigenem Yachthafen.', levels: [
    { name: 'Inselvilla', cost: 1.5e9, p: 40, text: 'Eine weiße Villa mit Säulenportikus, Terrasse und Steg zur Fähre.' },
    { name: 'Palazzo', cost: 3e9, p: 60, text: 'Der Mittelbau wächst zum Palast mit Kuppel; davor ein formaler Garten mit Brunnen.' },
    { name: 'Palast mit Seitenflügeln', cost: 5e9, p: 80, text: 'Zwei lange Flügel bilden den Ehrenhof; hinter dem Palast die erste Poolterrasse.' },
    { name: 'Poollandschaft & Gästevillen', cost: 8e9, p: 110, text: 'Pools in mehreren Ebenen mit Wasserfall und Poolhaus, dazu vier Gästevillen am Strand.' },
    { name: 'Yachthafen & Golfplatz', cost: 12e9, p: 150, text: 'Mole, Liegeplätze mit Yachten, Hafenmeisterei und ein Golfplatz mit Clubhaus.' },
    { name: 'Inselresidenz', cost: 20e9, p: 220, text: 'Eckpavillons, Orangerie, Helikopterlandeplatz, Autogalerie und Sammlergarten – die Insel ist vollendet.' },
  ] },
  safari: { name: 'Safari-Reservat', short: 'Savanne, Wasserstellen, Lodges', text: 'Weite Savanne im Westen mit Wasserstellen, Tierherden, Safari-Fahrzeugen und Lodges unter Strohdächern.', levels: [
    { name: 'Wildhüter-Camp', cost: 0.6e9, p: 20, text: 'Ein Camp mit Zelten, Feuerstelle und Wasserloch, Zebras und Antilopen ziehen vorbei.' },
    { name: 'Erste Lodge', cost: 1.2e9, p: 30, text: 'Ein Haupthaus mit Strohdach und Aussichtsdeck über der Wasserstelle.' },
    { name: 'Lodge-Dorf', cost: 2.5e9, p: 45, text: 'Rundhütten auf Stelzen, verbunden mit Holzstegen, dazu Elefanten und Giraffen.' },
    { name: 'Großes Wasserloch', cost: 4e9, p: 65, text: 'Ein zweiter See mit Schilf, Flusspferden, einer Beobachtungshütte und Safari-Fahrzeugen.' },
    { name: 'Savannen-Resort', cost: 7e9, p: 95, text: 'Infinity-Pool am Abhang, Restaurant-Pavillon, Löwenfelsen und Ballonstartplatz.' },
  ] },
  freizeitpark: { name: 'Freizeitpark', short: 'Riesenrad, Achterbahn, Themenwelten', text: 'Ein Freizeitpark mit belebten Plätzen, Themenbereichen und Fahrgeschäften in allen Größen.', levels: [
    { name: 'Rummelplatz', cost: 0.5e9, p: 18, text: 'Eingangstor, Karussell, Buden und ein kleiner Platz mit Brunnen.' },
    { name: 'Riesenrad', cost: 1e9, p: 28, text: 'Ein großes Riesenrad am See mit Gondeln, die sich wirklich drehen.' },
    { name: 'Westernstadt', cost: 2e9, p: 40, text: 'Ein Themenbereich mit Holzfassaden, Wasserturm und Wildwasserbahn.' },
    { name: 'Achterbahn', cost: 3.5e9, p: 60, text: 'Eine große Holzachterbahn mit Looping-freien Hügeln und fahrendem Zug.' },
    { name: 'Abenteuerpark', cost: 6e9, p: 85, text: 'Tempel-Themenbereich, Freifallturm, Bootsfahrt und ein großer Festplatz.' },
  ] },
  staudamm: { name: 'Staudamm & Bergsee', short: 'Bogenmauer, Kraftwerk, Wasserfall', text: 'Eine gewaltige Bogenstaumauer im Bergtal, dahinter der Bergsee, davor Kraftwerk und Wasserfall.', levels: [
    { name: 'Wehr', cost: 0.8e9, p: 22, text: 'Ein niedriges Steinwehr mit Überlauf und Wärterhaus.' },
    { name: 'Staumauer', cost: 1.8e9, p: 35, text: 'Die Mauer wächst in die Höhe: geneigte Luftseite, Felsflanken und eine Krone mit Straße.' },
    { name: 'Kraftwerk', cost: 3.2e9, p: 50, text: 'Maschinenhaus am Fuß der Mauer mit Druckrohren und Umspannwerk.' },
    { name: 'Hochwasserentlastung', cost: 5e9, p: 70, text: 'Breiter Überlauf, Tosbecken und tosender Wasserfall ins Tal.' },
    { name: 'Talsperre Terra Grande', cost: 8e9, p: 100, text: 'Volle Höhe, Kronenhaus, Aussichtsplattform und Schiffsanleger am Bergsee.' },
  ] },
  winterresort: { name: 'Winterresort', short: 'Chalets, Pisten, Seilbahn', text: 'Ein Bergdorf mit Holzchalets und verschneiten Dächern, Pisten und einer Seilbahn bis zum Gipfel.', levels: [
    { name: 'Berghütte', cost: 0.7e9, p: 20, text: 'Eine Holzhütte mit Schlepplift und erster Piste.' },
    { name: 'Chaletdorf', cost: 1.5e9, p: 32, text: 'Chalets um einen Dorfplatz mit Brunnen und Kirchlein.' },
    { name: 'Seilbahn', cost: 3e9, p: 50, text: 'Talstation, Stützen und Bergstation mit fahrenden Gondeln.' },
    { name: 'Grandhotel', cost: 5e9, p: 72, text: 'Ein großes Berghotel mit Holzbalkonen und Panoramaterrasse.' },
    { name: 'Alpenresort', cost: 8e9, p: 100, text: 'Gipfelrestaurant, Sessellift, Eislaufplatz und beleuchtete Pisten.' },
  ] },
  baumhaus: { name: 'Baumhausimperium', short: 'Plattformen und Brücken in den Baumkronen', text: 'Riesenbäume am Amazonas mit Plattformen, Hängebrücken und Häusern hoch in den Kronen.', levels: [
    { name: 'Baumplattform', cost: 0.6e9, p: 20, text: 'Eine Plattform in einem Riesenbaum mit Leiter und Strohdach.' },
    { name: 'Hängebrücken', cost: 1.3e9, p: 32, text: 'Drei Bäume, verbunden durch Hängebrücken, mit Baumhäusern.' },
    { name: 'Kronendorf', cost: 2.6e9, p: 48, text: 'Ein Dorf auf mehreren Ebenen mit Treppen um die Stämme.' },
    { name: 'Flusssteg', cost: 4e9, p: 66, text: 'Ein Bootssteg am Amazonas und ein Aufzug in die Kronen.' },
    { name: 'Kronenpalast', cost: 7e9, p: 95, text: 'Ein großes Haupthaus im höchsten Baum mit Aussichtsdeck über dem Regenwald.' },
  ] },
  jade: { name: 'Jade Palace', short: 'Thai-Palast in der Lagune', text: 'Ein thailändischer Palast auf der Jade-Insel mitten in der Lagune, mit gestaffelten Dächern, Pavillons und tropischen Gärten.', levels: [
    { name: 'Sala am Wasser', cost: 0.8e9, p: 22, text: 'Ein offener Pavillon auf Stelzen mit Steg.' },
    { name: 'Palasthalle', cost: 1.8e9, p: 36, text: 'Eine Halle mit drei gestaffelten Dächern und Giebelzierden.' },
    { name: 'Hofgalerien', cost: 3.2e9, p: 52, text: 'Galerien schließen den Hof; Lotosbecken und Tempelbäume.' },
    { name: 'Chedi & Gärten', cost: 5e9, p: 74, text: 'Eine goldene Chedi, Seitenpavillons und tropische Gärten am Ufer.' },
    { name: 'Jade Palace', cost: 8e9, p: 105, text: 'Thronhalle, Bootshaus mit Barke und Laternen über der Lagune.' },
  ] },
};
// Flughafen Terra Grande: Großprojekt mit Luftfracht-Export (wie der Frachthafen, abends startet eine Frachtmaschine)
GP.flughafen = { name: 'Flughafen', short: 'Luftfracht ins Ausland', cargo: true, text: 'Ein Flughafen in der Wüste im Nordwesten, mit eigenem Bahnhalt und Anschluss an die Wüstenstraße. Jeden Abend um 21 Uhr startet eine Frachtmaschine mit deiner Ware ins Ausland und verkauft sie teurer. Auf den ersten beiden Stufen kontrolliert kein Zoll.', levels: [
  { name: 'Flugfeld', cost: 2.5e8, p: 20, cap: 3000, price: 1.6, every: 1, risk: 0, text: 'Graspiste, ein Hangar und eine kleine Propellermaschine. Jeden Tag ein Frachtflug, kein Zoll.' },
  { name: 'Regionalflughafen', cost: 8e8, p: 30, cap: 6000, price: 1.75, every: 1, risk: 0, text: 'Asphaltpiste, kleines Terminal, Tower, Zaun und Parkplatz. Mehr Ladung, immer noch kein Zoll.' },
  { name: 'Rollfeld & Bahnhalt', cost: 2e9, p: 45, cap: 10000, price: 1.9, every: 1, risk: 0.015, text: 'Rollweg, Vorfeld, zweiter Hangar und ein eigener Bahnhalt mit überdachtem Weg zum Terminal.' },
  { name: 'Großes Terminal', cost: 5e9, p: 65, cap: 16000, price: 2.1, every: 1, risk: 0.012, text: 'Glasterminal mit vier Fluggastbrücken, hoher Tower und Parkhaus.' },
  { name: 'Internationaler Flughafen', cost: 1e10, p: 95, cap: 25000, price: 2.3, every: 1, risk: 0.01, text: 'Frachtzentrum mit Großraum-Frachtern, Flughafenhotel und Befeuerung der ganzen Piste.' },
] };
// Welt 9 (Koh Sawan): Jade Palace auf der Luxusinsel statt Residenz – gleiche Großprojekt-Mechanik
GP.jadepalast = { world: THAI_WORLD, name: 'Jade Palace', short: 'Thai-Palast auf der Luxusinsel', text: 'Ein Königspalast auf der Luxusinsel von Koh Sawan: Palasthallen mit gestaffelten Dächern, Hofgalerien, goldene Chedis, Lotusbecken, tropische Gärten und ein Bootshaus an der Lagune.', levels: [
  { name: 'Sala am Wasser', cost: 60e6, p: 10, text: 'Ein offener Pavillon auf Stelzen in der Lagune, Steg und Torbogen an der Brücke.' },
  { name: 'Palasthalle', cost: 150e6, p: 16, text: 'Die große Halle mit zweistufigem Dach, roten und grünen Ziegeln und goldenen Giebelzierden.' },
  { name: 'Hofgalerien', cost: 300e6, p: 24, text: 'Galerien umschließen den Palasthof, dazu Lotusbecken und ein Prunktor.' },
  { name: 'Goldene Chedis', cost: 550e6, p: 34, text: 'Zwei goldene Chedis, Seitenpavillons und tropische Gärten mit Frangipani und Palmen.' },
  { name: 'Thronhalle', cost: 900e6, p: 48, text: 'Eine zweite, höhere Thronhalle hinter dem Hof und ein Bootshaus mit königlicher Barke.' },
  { name: 'Jade Palace', cost: 1.5e9, p: 70, text: 'Vergoldete Dächer, Wächterfiguren, Laternen über der Lagune – der Palast ist vollendet.' },
] };
export const GP_THAI = ['jadepalast'];
export const GP_COLORS = {
  fassade: [['Sandstein', 0xe3cfa6], ['Weiß', 0xf2ece0], ['Rosé', 0xe8c4b4], ['Ocker', 0xdcb27a]],
  dach: [['Terrakotta', 0xb8553a], ['Schiefer', 0x4a5260], ['Kupfergrün', 0x5f9a86], ['Gold', 0xc9a040]],
  pool: [['Türkis', 0x43b9bd], ['Blau', 0x2f7fc8], ['Lagune', 0x7fd8e0]],
};
export const gpLevel = (s, id) => s?.gp?.[id] ?? 0;
/** Touristen-Einnahmen eines Großprojekts pro Spieltag: jede Stufe hat sich nach etwa 40 Tagen abbezahlt (Flughafen verdient über Luftfracht) */
export const GP_PAYBACK = 40;
export const gpIncome = (id, L) => { const P = GP[id]; if (!P || P.cargo || !L) return 0; return P.levels.slice(0, L).reduce((a, l) => a + l.cost, 0) / GP_PAYBACK; };
export const gpPrestige = (s) => [...GP_ORDER, ...GP_THAI].reduce((a, id) => a + GP[id].levels.slice(0, gpLevel(s, id)).reduce((b, l) => b + l.p, 0), 0);

// ---------- Saint-Valéry (Welt 11): Ausbauten passend zur Stadt ----------
// Die Betriebe sind Pariser Häuser: kein Hangar, kein Traktor, keine Festungsmauer. Gleiche Werte, eigene Namen und Aussehen-Texte.
const P_FLOORS = { 7: 'Zweites Obergeschoss', 10: 'Frisch gestrichene, helle Fassade', 16: 'Drittes Obergeschoss' };
const PARIS_UP = {
  lager: { name: 'Entrepôt (Lager)', text: 'Lagerhaus mit grünen Toren im Hinterhof. Was nicht ins Lager passt, verdirbt nach der Ernte.', look: { 8: 'Dritte Toreinfahrt und Lastenaufzug', 20: 'Vierte Einfahrt und Glashalle auf dem Dach', 28: 'Lastenturm aus Zink' } },
  trockner: { name: 'Trockenboden', text: 'Unterm Dach wird getrocknet: Lamellenläden und Lüftungslaternen.', look: { 8: 'Zweite Lüftungslaterne', 20: 'Gläserner Trockensaal auf dem Dach', 24: 'Vierte Lüftungslaterne' } },
  presse: { name: 'Manufaktur (Presse)', look: { 12: 'Höherer Ziegelschornstein', 20: 'Kupferkessel auf dem Dach' } },
  brunnen: { name: 'Brunnenhaus', text: 'Brunnenhaus mit Wandbrunnen und Wasserturm auf dem Dach. Schützt die Dachfelder vor Hitze.', look: { 10: 'Hoher Wasserturm auf dem Dach', 20: 'Großer Wasserturm mit Kupferpatina' } },
  bewaesserung: { name: 'Dachbewässerung', text: 'Kupferrohre an der Fassade und Zisternen auf dem Dach versorgen alle Dachfelder.', look: { 10: 'Zweite Zisterne', 20: 'Dritte Zisterne und Wasserbecken aus Glas' } },
  werkstatt: { name: 'Atelier & Werkstatt', look: { 6: 'Sheddach-Atelier auf dem Dach', 16: 'Goldenes Werkstattschild', 22: 'Weitere Atelier-Dächer' } },
  unterkunft: { name: 'Wohnungen fürs Team', text: 'Ein Wohnhaus für deine Leute, mit Balkonen und Dachgarten.', look: { 10: 'Dachgarten mit Pergola', 20: 'Bäumchen in Kübeln auf dem Dach' } },
  solar: { name: 'Solardach', text: 'Solarpaneele auf den Zinkdächern senken die Betriebskosten.', look: { 4: 'Zweite Paneelreihe', 12: 'Ganzes Dach mit Paneelen', 25: 'Batteriespeicher auf dem Dach' }, noFloors: true },
  fuhrpark: { name: 'Kurierdienst & Garage', text: 'Lieferwagen und Kuriere aus der eigenen Garage. Mehr Ware kommt pro Tag zu den Abnehmern.', look: { 10: 'Glashalle auf dem Dach', 20: 'Hubschrauber-Landeplatz auf dem Dach' },
    names: [[0, 'Lastenfahrrad'], [1, 'Zwei Lieferwagen'], [2, 'Transporter-Flotte'], [3, 'Große Flotte mit Ladestation'], [4, 'Garage mit Einfahrt'], [6, 'Zweite Garage'], [10, 'Garage mit Glashalle'], [15, 'Kurierzentrale'], [20, 'Garage mit Hubschrauber-Landeplatz'], [30, 'Stadt-Logistikzentrum']] },
  ernte: { names: [[0, 'Handkorb'], [1, 'Erntewagen'], [2, 'Lastenaufzug'], [3, 'Dachkran'], [4, 'Großer Dachkran'], [5, 'Drohnen-Ernte'], [6, 'Ernte-Roboter'], [7, 'Schwarm-Ernte']] },
  sicherung: { name: 'Concierge & Sicherheit', text: 'Concierge, Kameras und Wachdienst halten neugierige Blicke von deinen Dächern fern.', look: { 3: 'Concierge in der Loge', 6: 'Kameras an den Fassaden', 9: 'Wachdienst auf den Dächern', 12: 'Gesicherte Hoftore', 15: 'Sicherheitszentrale', 17: 'Dachkameras mit Scheinwerfern', 20: 'Rundum gesichertes Viertel' }, noFloors: true },
  anwesen: { name: 'Dein Stadtpalais', names: [[0, 'Stadtwohnung'], [1, 'Stadtpalais'], [2, 'Palais mit Dachterrasse und Pool'], [3, 'Palais mit Eckkuppel und Fahnen']] },
};
const parisCache = new Map();
/** Ausbau für die aktuelle Welt: in Saint-Valéry mit Pariser Namen und Aussehen, sonst unverändert */
export function upFor(s, key) {
  const u = UPGRADES[key];
  if (!u || (s?.world ?? 0) !== PARIS_WORLD || !PARIS_UP[key]) return u;
  if (parisCache.has(key)) return parisCache.get(key);
  const X = PARIS_UP[key], look = X.look ? { ...(X.noFloors ? {} : P_FLOORS), ...X.look } : null;
  const nameAt = (i, l) => { if (!X.names) return l.name; let n = l.name; for (const [k, v] of X.names) if (i >= k) n = v; return n; };
  const v = { ...u, name: X.name ?? u.name, text: X.text ?? u.text, levels: u.levels.map((l, i) => ({ ...l, name: nameAt(i, l), look: look ? look[i] : l.look })) };
  parisCache.set(key, v); return v;
}
// Zukauf-Häuser in Saint-Valéry: Dachgarten, Entrepôt, Kurierdienst, Brasserie (statt Feld, Halle, Lkw-Hof, Weide)
const PARIS_PLOTS = {
  farm: { name: 'Dachgarten-Farm', text: 'Hochbeete auf dem Dach mit Pächter-Crew. Liefert jeden Tag Ware ins Lager.', looks: [null, null, null, 'Glasdächer über den Beeten', 'Kühlhaus auf dem Dach', 'Leuchtstreifen in Markenfarbe'] },
  lager: { name: 'Entrepôt', text: 'Lagerhaus mit Toren und Lastenaufzug. Mehr Platz, weniger verdirbt.', looks: [null, null, 'Glasdach im Hof', 'Schild über der Einfahrt', 'Drittes Obergeschoss', null] },
  logistik: { name: 'Kurierdienst', text: 'Garagentore, Lieferwagen und Kuriere. Mehr Absatz, bessere Preise.', looks: [null, 'Kurier-Leuchtschild', null, null, 'Glashalle auf dem Dach', null] },
  ranch: { name: 'Brasserie & Boucherie', text: 'Legales Tarngeschäft: Restaurant mit Metzgerei, sauberes Geld. Lässt die Aufmerksamkeit schneller sinken.',
    looks: ['Brasserie mit roter Markise', 'Terrasse auf dem Gehweg', 'Dach-Restaurant mit Sonnenschirmen', 'Räucherschornstein', 'Edle Boucherie', 'Goldenes Schild'],
    effect: (l) => `${l.income.toLocaleString('de-DE')} DH/Tag · Aufmerksamkeit sinkt ${Math.round(l.cover * 100)} % schneller` },
};
let parisPlotCache = null;
/** Grundstücks-Typen für die aktuelle Welt */
export function plotTypesFor(s) {
  if ((s?.world ?? 0) !== PARIS_WORLD) return PLOT_TYPES;
  parisPlotCache ??= Object.fromEntries(Object.entries(PLOT_TYPES).map(([k, T]) => { const X = PARIS_PLOTS[k]; if (!X) return [k, T]; return [k, { ...T, name: X.name, text: X.text, effect: X.effect ?? T.effect, levels: T.levels.map((l, i) => ({ ...l, look: X.looks?.[i] ?? undefined })) }]; }));
  return parisPlotCache;
}
