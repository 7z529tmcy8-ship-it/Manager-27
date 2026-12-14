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
