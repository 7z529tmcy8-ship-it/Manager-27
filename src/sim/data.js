// Spieldaten: Ausbaustufen, Immobilien, Namen. Alle Personen, Orte und Firmen sind erfunden.

export const HOURS = 24;
export const FIELD_SLOTS = 8;          // so viele Parzellen passen auf das Gelände
export const CYCLE_DAYS = 5;           // Tage von Aussaat bis Ernte (bei voller Effizienz)
export const YIELD_PER_FIELD = 100;     // kg pro Ernte und Parzelle (bei mittlerer Qualität)
export const BASE_PRICE = 70;          // DH pro kg, Mittelwert des Marktes

/** Kosten der nächsten Parzelle (n = Anzahl vorhandener Parzellen) */
export const fieldCost = (n) => Math.round(9000 * Math.pow(1.38, Math.max(0, n - 2)) / 100) * 100;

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
    levels: [{ cost: 0, cap: 240 }, { cost: 8500, cap: 480 }, { cost: 21000, cap: 850 }, { cost: 46000, cap: 1400 }],
    effect: (l) => `${l.cap} kg Lager`,
  },
  bewaesserung: {
    name: 'Bewässerung', icon: 'drop',
    text: 'Wasserturm und Leitungen – die Pflanzen wachsen schneller und trotzen Hitze.',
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
    effect: (l) => `Automatisierung wirkt zu ${Math.round(l.auto * 100)} %`,
  },
  unterkunft: {
    name: 'Unterkünfte', icon: 'house',
    text: 'Betten und Küche für die Belegschaft. Mehr Platz, bessere Stimmung.',
    levels: [{ cost: 0, beds: 6, sat: 0 }, { cost: 7500, beds: 11, sat: 5 }, { cost: 19000, beds: 18, sat: 10 }],
    effect: (l) => `${l.beds} Betten, +${l.sat} Stimmung`,
  },
  anwesen: {
    name: 'Dein Anwesen', icon: 'immobilien', luxus: true,
    text: 'Aus dem Bauernhaus wird ein Landsitz. Bringt jeden Tag Ruf – Luxus fällt aber auch auf.',
    levels: [{ cost: 0, name: 'Bauernhaus' }, { cost: 24000, name: 'Landhaus mit Terrasse' }, { cost: 65000, name: 'Villa mit Pool' }, { cost: 160000, name: 'Luxus-Anwesen mit Hubschrauber' }],
    effect: (l) => l.name,
  },
  sicherung: {
    name: 'Sicherung', icon: 'shield',
    text: 'Mauer, Tor und Wachtürme. Weniger neugierige Blicke, Schutz vor Sabotage.',
    levels: [{ cost: 0, calm: 0 }, { cost: 9500, calm: 0.4 }, { cost: 23000, calm: 0.8 }],
    effect: (l) => `Aufmerksamkeit sinkt ${Math.round(l.calm * 100)} % schneller`,
  },
};

// Immobilien in der Welt. income = DH pro Tag (Grundwert), upkeep = DH pro Tag.
export const PROPERTIES = [
  { id: 'dorfhaus', name: 'Wohnhaus in Taziri', kind: 'Wohnhaus', price: 16000, income: 230, upkeep: 30, minRep: 0,
    text: 'Zwei Etagen, Dachterrasse, zuverlässige Mieter. Kleine, sichere Einnahme.' },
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
// Aussehen: tint = Farbton der Pflanze (RGB 0–1), h = Höhe, w = Breite. Werte sind reine Spielmechanik.
export const STRAINS = [
  { id: 'beldia', name: 'Beldia', origin: 'Marokkanische Landsorte', growth: 1.0, yield: 1.0, price: 0.9, attn: 0.8, care: 20, cost: 0, rep: 0, tint: [0.38, 0.66, 0.22], h: 1.0, w: 1.0,
    text: 'Die alte Sorte des Rif. Genügsam, unauffällig, solider Preis.' },
  { id: 'khardala', name: 'Khardala', origin: 'Rif-Hybride', growth: 0.85, yield: 1.35, price: 0.75, attn: 1.15, care: 15, cost: 0, rep: 0, tint: [0.47, 0.74, 0.2], h: 1.1, w: 1.15,
    text: 'Wächst schnell und üppig, bringt aber pro Kilo wenig.' },
  { id: 'skunk1', name: 'Skunk #1', origin: 'Klassiker', growth: 0.9, yield: 1.15, price: 1.0, attn: 1.3, care: 30, cost: 0, rep: 0, tint: [0.3, 0.56, 0.2], h: 0.95, w: 1.1,
    text: 'Zuverlässig und ertragreich – fällt aber auf.' },
  { id: 'northern', name: 'Northern Lights', origin: 'Indica', growth: 0.8, yield: 1.0, price: 1.1, attn: 0.9, care: 35, cost: 4500, rep: 0, tint: [0.2, 0.48, 0.27], h: 0.8, w: 1.25,
    text: 'Kompakt und schnell. Ideal, um mehr Ernten pro Monat zu schaffen.' },
  { id: 'critical', name: 'Critical', origin: 'Hybride', growth: 0.85, yield: 1.4, price: 0.95, attn: 1.2, care: 35, cost: 6500, rep: 10, tint: [0.42, 0.7, 0.16], h: 0.95, w: 1.2,
    text: 'Massenware mit Riesenertrag. Braucht viel Lagerplatz.' },
  { id: 'widow', name: 'White Widow', origin: 'Hybride', growth: 1.0, yield: 1.1, price: 1.25, attn: 1.0, care: 45, cost: 8000, rep: 25, tint: [0.66, 0.84, 0.62], h: 1.0, w: 1.05,
    text: 'Weiß überzuckerte Spitzen. Bei Händlern sehr gefragt.' },
  { id: 'lemon', name: 'Lemon Haze', origin: 'Sativa', growth: 1.2, yield: 1.1, price: 1.42, attn: 1.05, care: 50, cost: 12000, rep: 30, tint: [0.66, 0.8, 0.14], h: 1.3, w: 0.85,
    text: 'Hoch, hell und zitronengelb. Langsamer, aber teuer.' },
  { id: 'amnesia', name: 'Amnesia Haze', origin: 'Sativa', growth: 1.35, yield: 1.25, price: 1.45, attn: 1.1, care: 55, cost: 13500, rep: 35, tint: [0.4, 0.7, 0.24], h: 1.45, w: 0.8,
    text: 'Riesige Pflanzen, langer Zyklus, Spitzenpreise.' },
  { id: 'purple', name: 'Purple Haze', origin: 'Sativa', growth: 1.3, yield: 0.9, price: 1.6, attn: 1.0, care: 55, cost: 15000, rep: 40, tint: [0.46, 0.24, 0.62], h: 1.25, w: 0.9,
    text: 'Violette Blätter, kleiner Ertrag, Liebhaberpreise.' },
  { id: 'ogkush', name: 'OG Kush', origin: 'Hybride', growth: 1.1, yield: 1.0, price: 1.55, attn: 1.0, care: 60, cost: 16500, rep: 40, tint: [0.16, 0.4, 0.19], h: 0.9, w: 1.2,
    text: 'Dunkelgrün und dicht. Verlangt viel Pflege.' },
  { id: 'bluedream', name: 'Blue Dream', origin: 'Hybride', growth: 1.1, yield: 1.25, price: 1.35, attn: 1.0, care: 50, cost: 17000, rep: 45, tint: [0.22, 0.5, 0.56], h: 1.15, w: 1.0,
    text: 'Bläulich schimmernd. Guter Ertrag bei gutem Preis.' },
  { id: 'jack', name: 'Jack Herer', origin: 'Sativa', growth: 1.25, yield: 1.15, price: 1.5, attn: 1.0, care: 60, cost: 19000, rep: 45, tint: [0.5, 0.74, 0.3], h: 1.35, w: 0.9,
    text: 'Eine Legende unter den Sorten. Hoher Anspruch.' },
  { id: 'gelato', name: 'Gelato', origin: 'Hybride', growth: 1.15, yield: 0.95, price: 1.8, attn: 1.1, care: 70, cost: 26000, rep: 55, tint: [0.56, 0.34, 0.54], h: 0.95, w: 1.1,
    text: 'Die teuerste Sorte im Rif. Nur mit Top-Qualität rentabel.' },
];
export const START_STRAINS = ['beldia', 'khardala', 'skunk1'];
export const strainOf = (id) => STRAINS.find((x) => x.id === id) ?? STRAINS[0];
