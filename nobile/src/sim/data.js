// Terra Nobile – alle Zahlen und Inhalte (Welten, Rebsorten, Trüffel, Zutaten, Ausbauten).
// Alle Orte, Personen und Firmen sind erfunden. Rebsorten- und Trüffelnamen sind echte Gattungsnamen, keine Marken.

export const HOUR_SEC = 1.25;          // Echtzeit-Sekunden pro Spielstunde bei 1×
export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
// Ein Spieljahr = 12 Tage (ein Tag pro Monat). Rebstadium je Monat (0 Winterruhe … 7 reif, 9 Herbstlaub)
export const VINE_STAGE = [0, 0, 1, 2, 3, 4, 5, 6, 7, 7, 9, 9];
export const STAGE_NAME = ['Winterruhe', 'Austrieb', 'Erste Blätter', 'Volles Laub', 'Blüte', 'Fruchtansatz', 'Traubenfärbung', 'Reif', 'Gelesen', 'Herbstlaub'];
export const SEASON = (m) => (m < 2 || m === 11 ? 'Winter' : m < 5 ? 'Frühling' : m < 8 ? 'Sommer' : 'Herbst');

export const WORLDS = [
  {
    id: 'riviera', name: 'Riviera di Lucentera', land: 'Italien', town: 'Lucentera', cap: 5, price: 0,
    blurb: 'Steile Terrassen über dem Meer, bunte Häuser, Zitronengärten und eine Küstenbahn.',
    grapes: ['vermentino', 'moscato', 'pigato', 'rossese', 'barbera', 'sangiovese', 'bosco', 'nebbiolo'],
    truffles: ['sommer', 'bianchetto', 'burgunder'], wild: 'weiss',
    start: { cash: 30000, plots: ['v1', 'v2'], plant: { v1: 'vermentino', v2: 'rossese' } },
    market: 'Wochenmarkt Lucentera', marketMul: 1.0,
    restaurants: ['Trattoria del Porto', 'Hotel Belvedere', 'Ristorante La Lanterna', 'Osteria dei Limoni', 'Yacht Club Lucentera', 'Albergo Miramare'],
  },
  {
    id: 'lavandes', name: 'Côte des Lavandes', land: 'Frankreich', town: 'Saint-Aurèle', cap: 10, price: 1200000,
    blurb: 'Rote Felsen am Meer, Lavendelfelder auf dem Hochland, steinerne Höfe und der große Trüffelmarkt.',
    grapes: ['rolle', 'clairette', 'cinsault', 'tibouren', 'grenache', 'syrah', 'mourvedre'],
    truffles: ['sommer', 'burgunder', 'perigord'], wild: null,
    start: { cash: 0, plots: ['v1', 'v2'], plant: { v1: 'cinsault', v2: 'grenache' } },
    market: 'Trüffelmarkt Saint-Aurèle', marketMul: 1.3,
    restaurants: ['Bistrot du Vieux Port', 'Hôtel des Roches Rouges', 'Le Mas Fleuri', 'Brasserie de la Plage', 'Club Nautique Aurèle', 'Auberge des Lavandes'],
  },
];

/** Rebsorten. yield = Ertrag je Lage (kg), price = Grundpreis je Flasche (€), peak = beste Reife in Jahren,
 * sugar/acid 0–10, late = späte Lese (Oktober statt September), frost/mildew = Widerstand 0–1 */
export const GRAPES = {
  vermentino: { name: 'Vermentino', type: 'weiss', berry: 0xc8d06a, autumn: 0xe0b83a, yield: 4200, price: 9, peak: 2, sugar: 6, acid: 7, aroma: ['Zitrus', 'Salz'], rar: 0, cost: 0 },
  moscato: { name: 'Moscato', type: 'weiss', berry: 0xd8c860, autumn: 0xe8c040, yield: 5200, price: 7, peak: 1, sugar: 8, acid: 5, aroma: ['Pfirsich', 'Blüten'], rar: 0, cost: 0 },
  pigato: { name: 'Pigato', type: 'weiss', berry: 0xc0b858, autumn: 0xd8a838, yield: 3800, price: 11, peak: 3, sugar: 6, acid: 6, aroma: ['Kräuter', 'Birne'], rar: 1, cost: 6000 },
  rossese: { name: 'Rossese', type: 'rot', berry: 0x5a2a4a, autumn: 0xb84a2a, yield: 4000, price: 10, peak: 3, sugar: 6, acid: 5, aroma: ['Erdbeere', 'Rose'], rar: 0, cost: 0 },
  barbera: { name: 'Barbera', type: 'rot', berry: 0x3a1a3a, autumn: 0xa83a2a, yield: 4600, price: 11, peak: 5, sugar: 6, acid: 8, aroma: ['Kirsche', 'Pflaume'], rar: 1, cost: 9000 },
  sangiovese: { name: 'Sangiovese', type: 'rot', berry: 0x3a1636, autumn: 0xc04428, yield: 4100, price: 13, peak: 6, sugar: 7, acid: 7, aroma: ['Kirsche', 'Veilchen'], rar: 1, cost: 15000, late: 1 },
  bosco: { name: 'Bosco', type: 'weiss', berry: 0xbcc060, autumn: 0xd8b030, yield: 3400, price: 14, peak: 4, sugar: 7, acid: 6, aroma: ['Honig', 'Salz'], rar: 2, cost: 32000 },
  nebbiolo: { name: 'Nebbiolo', type: 'rot', berry: 0x2e1430, autumn: 0xc8502c, yield: 3000, price: 19, peak: 10, sugar: 7, acid: 9, aroma: ['Rose', 'Teer'], rar: 3, cost: 80000, late: 1 },
  rolle: { name: 'Rolle', type: 'weiss', berry: 0xc8d06a, autumn: 0xe0b83a, yield: 4300, price: 12, peak: 2, sugar: 6, acid: 7, aroma: ['Zitrus', 'Fenchel'], rar: 0, cost: 0 },
  clairette: { name: 'Clairette', type: 'weiss', berry: 0xd0c870, autumn: 0xe8c048, yield: 4800, price: 10, peak: 2, sugar: 7, acid: 5, aroma: ['Apfel', 'Blüten'], rar: 0, cost: 0 },
  cinsault: { name: 'Cinsault', type: 'rose', berry: 0x6a2a4e, autumn: 0xc8502a, yield: 5000, price: 12, peak: 1, sugar: 6, acid: 6, aroma: ['Himbeere', 'Blüten'], rar: 0, cost: 0 },
  tibouren: { name: 'Tibouren', type: 'rose', berry: 0x5a2648, autumn: 0xc04a30, yield: 4200, price: 16, peak: 2, sugar: 6, acid: 6, aroma: ['Grapefruit', 'Kräuter'], rar: 2, cost: 60000 },
  grenache: { name: 'Grenache', type: 'rot', berry: 0x48183c, autumn: 0xb8482a, yield: 4700, price: 14, peak: 5, sugar: 8, acid: 5, aroma: ['Erdbeere', 'Gewürz'], rar: 0, cost: 0 },
  syrah: { name: 'Syrah', type: 'rot', berry: 0x2a1030, autumn: 0xa8402a, yield: 4000, price: 18, peak: 7, sugar: 7, acid: 6, aroma: ['Pfeffer', 'Brombeere'], rar: 1, cost: 40000 },
  mourvedre: { name: 'Mourvèdre', type: 'rot', berry: 0x24102c, autumn: 0xb04a2c, yield: 3400, price: 24, peak: 10, sugar: 7, acid: 7, aroma: ['Leder', 'Brombeere'], rar: 2, cost: 140000, late: 1 },
};
export const TYPE_NAME = { weiss: 'Weißwein', rot: 'Rotwein', rose: 'Rosé' };
export const RAR = ['Klassisch', 'Selten', 'Edel', 'Legendär', 'Mythisch'];
export const RAR_COL = ['#8a8070', '#3f7a5a', '#3a5f9a', '#b07a1a', '#9a2a6a'];

/** Trüffel: months = Fundzeit, price = €/kg frisch */
export const TRUFFLES = {
  sommer: { name: 'Sommertrüffel', months: [4, 5, 6, 7], price: 380, yield: 16000, skin: 0x3a2a20, inner: 0xc8b088, rar: 0, cost: 0 },
  bianchetto: { name: 'Bianchetto', months: [0, 1, 2, 3], price: 520, yield: 11000, skin: 0xb89a6a, inner: 0xa8805a, rar: 1, cost: 18000 },
  burgunder: { name: 'Burgundertrüffel', months: [8, 9, 10, 11], price: 640, yield: 10000, skin: 0x2e221c, inner: 0x8a6a48, rar: 1, cost: 24000 },
  perigord: { name: 'Schwarzer Wintertrüffel', months: [11, 0, 1, 2], price: 1150, yield: 6500, skin: 0x1e1814, inner: 0x3a2a26, rar: 2, cost: 90000 },
  weiss: { name: 'Weißer Trüffel (wild)', months: [9, 10, 11], price: 4200, yield: 0, skin: 0xd8c8a0, inner: 0xc8a880, rar: 3, cost: 0, wild: 1 },
};

/** Zutaten für die Rebschule (Kreuzen). fx: Wirkung auf die neue Sorte */
export const ZUTATEN = {
  meersalz: { name: 'Meersalz', cost: 400, fx: { acid: 1, pts: 1 }, aroma: 'Salz', col: '#e8eef2' },
  zitrone: { name: 'Zitronenschale', cost: 600, fx: { acid: 2 }, aroma: 'Zitrus', col: '#f2d03a' },
  honig: { name: 'Akazienhonig', cost: 900, fx: { sugar: 2 }, aroma: 'Honig', col: '#e8a830' },
  rosmarin: { name: 'Rosmarin', cost: 700, fx: { mildew: 0.25 }, aroma: 'Kräuter', col: '#5a7a4a' },
  kirsche: { name: 'Kirschkerne', cost: 1100, fx: { red: 1 }, aroma: 'Kirsche', col: '#a8203a' },
  rose: { name: 'Rosenblätter', cost: 1500, fx: { rose: 1 }, aroma: 'Rose', col: '#e888a8' },
  eiche: { name: 'Eichenspäne', cost: 2500, fx: { peak: 2 }, aroma: 'Vanille', col: '#a8784a' },
  lavendel: { name: 'Lavendel', cost: 2200, fx: { price: 0.12 }, aroma: 'Lavendel', col: '#8a6ac8' },
  vulkan: { name: 'Vulkanasche', cost: 6000, fx: { peak: 2, pts: 2 }, aroma: 'Rauch', col: '#4a4448' },
  eisblume: { name: 'Eisblume', cost: 5000, fx: { frost: 0.4 }, aroma: 'Minze', col: '#a8d8f0' },
  kristall: { name: 'Bergkristall', cost: 15000, fx: { pts: 4 }, aroma: 'Feuerstein', col: '#d8e8f8' },
  mondstaub: { name: 'Mondstaub', cost: 40000, fx: { mut: 0.3, glow: 1 }, aroma: 'Nacht', col: '#b8c8ff' },
  goldstaub: { name: 'Goldstaub', cost: 250000, fx: { mut: 0.2, gold: 1, price: 0.5 }, aroma: 'Gold', col: '#f0c040' },
};

/** Ausbauten. base = Preis Stufe 1, Faktor je Stufe 2,05. Bis zu 10 Stufen (Welt-Grenze cap). */
export const COST_K = 1.85;
export const UPGRADES = {
  haus: { name: 'Gutshaus', grp: 'Weingut', base: 12000, steps: ['Bauernhaus', 'Landhaus', 'Gutshaus mit Loggia', 'Villa', 'Villa mit Turm', 'Herrenhaus', 'Palazzo', 'Palazzo mit Park', 'Palast am Meer', 'Residenz Nobile'], info: 'Mehr Ruf: bessere Preise und mehr Besucher.' },
  keller: { name: 'Weinkeller', grp: 'Keller', base: 9000, steps: ['Gewölbekeller', 'Großer Keller', 'Doppelkeller', 'Kellerei', 'Kellerei mit Halle', 'Felsenkeller', 'Kathedralkeller', 'Großkellerei', 'Kellerstadt', 'Weinberg-Tresor'], info: 'Platz für mehr Flaschen. Ist der Keller voll, geht der Rest billig als Fassware weg.' },
  kelter: { name: 'Kelterhaus', grp: 'Keller', base: 10000, steps: ['Korbpresse', 'Spindelpresse', 'Pneumatische Presse', 'Edelstahl-Tanks', 'Kühl-Gärung', 'Sortiertisch', 'Optische Sortierung', 'Schwerkraft-Kellerei', 'Labor-Kellerei', 'Meister-Kellerei'], info: 'Bessere Weine: mehr Punkte für jeden Jahrgang.' },
  fass: { name: 'Fasskeller', grp: 'Keller', base: 15000, steps: ['Alte Fässer', 'Eichenfässer', 'Barrique-Reihe', 'Fasshalle', 'Tonamphoren', 'Fass-Gewölbe', 'Klimakeller', 'Fass-Kathedrale', 'Meister-Böttcher', 'Ewiges Fass'], info: 'Jahrgänge gewinnen beim Lagern schneller an Wert.' },
  lese: { name: 'Weinlese', grp: 'Weinberg', base: 8000, steps: ['Erntehelfer mit Körben', 'Mehr Helfer', 'Monorail-Bahn', 'Raupen-Traktor', 'Traubenvollernter', 'Doppel-Vollernter', 'Seilbahn-Körbe', 'Ernte-Drohnen', 'Drohnen-Schwarm', 'Lese-Roboter'], info: 'Schnellere Lese, weniger Trauben gehen verloren.' },
  pflege: { name: 'Weinbergpflege', grp: 'Weinberg', base: 9000, steps: ['Rebschere', 'Laubarbeit', 'Frostkerzen', 'Hagelnetze', 'Wetterstation', 'Pflanzenschutz-Kräuter', 'Windräder gegen Frost', 'Sensoren im Boden', 'Wetter-Radar', 'Klima-Schirme'], info: 'Schützt vor Frost, Hagel und Mehltau und hebt die Qualität.' },
  wasser: { name: 'Bewässerung', grp: 'Weinberg', base: 7000, steps: ['Zisterne', 'Gießkannen-Team', 'Tropfschläuche', 'Pumpenhaus', 'Regenspeicher', 'Tropfcomputer', 'Quellfassung', 'Nebeldüsen', 'Tiefbrunnen', 'Wasserwerk'], info: 'Mehr Ertrag, vor allem in heißen Jahren.' },
  hunde: { name: 'Hundezwinger', grp: 'Trüffel', base: 11000, steps: ['Ein Trüffelhund', 'Zwei Hunde', 'Hundestaffel', 'Zwinger mit Auslauf', 'Spürnasen-Schule', 'Sensor-Halsbänder', 'Boden-Radar', 'Such-Drohne', 'Hunde-Akademie', 'Schwarm-Suche'], info: 'Mehr Hunde finden mehr Trüffel. Ab Stufe 4 finden sie auch wilde Weiße Trüffel.' },
  kuehl: { name: 'Kühlkette', grp: 'Trüffel', base: 9000, steps: ['Kühlbox', 'Kühlschrank', 'Kühlraum', 'Kühl-Lieferwagen', 'Klima-Lager', 'Kühl-Luftfracht', 'Schock-Kühler', 'Vakuum-Lager', 'Kälte-Tresor', 'Ewige Frische'], info: 'Frische Trüffel verlieren langsamer an Wert.' },
  manu: { name: 'Manufaktur', grp: 'Trüffel', base: 14000, steps: ['Trüffelsalz', 'Trüffelöl', 'Trüffelbutter', 'Trüffelhonig', 'Feinkost-Gläser', 'Geschenkboxen', 'Pasta-Werkstatt', 'Feinkost-Halle', 'Export-Feinkost', 'Haute Cuisine'], info: 'Macht aus alten Trüffeln haltbare Feinkost.' },
  vino: { name: 'Vinothek', grp: 'Verkauf', base: 13000, steps: ['Probiertisch', 'Verkostung unter der Pergola', 'Vinothek', 'Terrasse mit Meerblick', 'Weinbar', 'Restaurant', 'Gästezimmer', 'Wein-Hotel', 'Spa im Weinberg', 'Grand Hotel'], info: 'Gäste kaufen direkt am Gut zum vollen Preis.' },
  shop: { name: 'Online-Weinhandlung', grp: 'Verkauf', base: 16000, steps: ['Webseite', 'Online-Shop', 'Versandlager', 'Abo-Kisten', 'Weinclub', 'Express-Versand', 'Europa-Versand', 'Welt-Versand', 'Sammler-Börse', 'Wein-Imperium'], info: 'Bestellungen aus dem Netz, täglich, zu guten Preisen.' },
  fuhr: { name: 'Fuhrpark', grp: 'Verkauf', base: 10000, steps: ['Dreirad-Lieferwagen', 'Lieferwagen', 'Kleinlaster', 'Lastwagen', 'Kühl-Laster', 'Flotte', 'Frachtkahn', 'Küstenfrachter', 'Export-Schiff', 'Eigene Reederei'], info: 'Händler nehmen mehr Flaschen ab. Ab Stufe 7 Export per Schiff.' },
  rebschule: { name: 'Rebschule', grp: 'Weingut', base: 20000, steps: ['Veredelungs-Tisch', 'Glashaus', 'Großes Glashaus', 'Labor', 'Klimakammer', 'Gen-Archiv', 'Mutations-Labor', 'Sternen-Kammer', 'Gold-Labor', 'Ursprungs-Labor'], info: 'Neue Rebsorten kreuzen. Höhere Stufen: mehr Zutaten, mehr Glück bei Mutationen.' },
};
export const UPG_GROUPS = ['Weingut', 'Weinberg', 'Keller', 'Trüffel', 'Verkauf'];
export const upgCost = (id, lvl) => Math.round(UPGRADES[id].base * COST_K ** lvl / 100) * 100;   // Preis für Stufe lvl+1

/** Grundstücke je Welt: v = Weinlage, t = Trüffelhain. Rechteck in Metern (x0, z0, x1, z1), terroir 0–1 */
export const PLOTS = {
  riviera: [
    { id: 'v1', kind: 'v', r: [92, -4, 120, 22], terroir: 0.6, cost: 0 },
    { id: 'v2', kind: 'v', r: [32, 2, 58, 28], terroir: 0.55, cost: 0 },
    { id: 'v3', kind: 'v', r: [92, -40, 120, -12], terroir: 0.7, cost: 14000 },
    { id: 'v4', kind: 'v', r: [32, -30, 58, -4], terroir: 0.65, cost: 22000 },
    { id: 'v5', kind: 'v', r: [126, -24, 152, 12], terroir: 0.75, cost: 36000 },
    { id: 'v6', kind: 'v', r: [64, 6, 92, 30], terroir: 0.8, cost: 58000 },
    { id: 'v7', kind: 'v', r: [2, -24, 28, 8], terroir: 0.7, cost: 90000 },
    { id: 'v8', kind: 'v', r: [64, -76, 102, -48], terroir: 0.9, cost: 150000 },
    { id: 't1', kind: 't', r: [108, -118, 148, -86], terroir: 0.7, cost: 25000 },
    { id: 't2', kind: 't', r: [40, -122, 82, -92], terroir: 0.85, cost: 120000 },
  ],
  lavandes: [
    { id: 'v1', kind: 'v', r: [20, -10, 52, 16], terroir: 0.6, cost: 0 },
    { id: 'v2', kind: 'v', r: [-30, -10, 2, 16], terroir: 0.55, cost: 0 },
    { id: 'v3', kind: 'v', r: [20, 24, 52, 50], terroir: 0.7, cost: 60000 },
    { id: 'v4', kind: 'v', r: [-30, 24, 2, 50], terroir: 0.7, cost: 110000 },
    { id: 'v5', kind: 'v', r: [60, -10, 92, 18], terroir: 0.75, cost: 190000 },
    { id: 'v6', kind: 'v', r: [60, 26, 92, 54], terroir: 0.8, cost: 320000 },
    { id: 'v7', kind: 'v', r: [-72, -6, -40, 20], terroir: 0.75, cost: 480000 },
    { id: 'v8', kind: 'v', r: [-72, 28, -40, 54], terroir: 0.85, cost: 700000 },
    { id: 'v9', kind: 'v', r: [100, 10, 132, 40], terroir: 0.9, cost: 1100000 },
    { id: 't1', kind: 't', r: [-40, -78, 0, -46], terroir: 0.8, cost: 90000 },
    { id: 't2', kind: 't', r: [10, -82, 52, -50], terroir: 0.85, cost: 260000 },
    { id: 't3', kind: 't', r: [62, -80, 104, -48], terroir: 0.95, cost: 600000 },
  ],
};
/** Hof (Gebäude) je Welt: Rechteck in Metern */
export const YARD = { riviera: [60, -46, 92, -2], lavandes: [-24, -42, 46, -16] };

/** Wetter eines Jahrgangs */
export const VINTAGES = [
  { id: 'normal', name: 'Gutes Jahr', pts: 0, yield: 1, w: 5 },
  { id: 'traum', name: 'Traumjahr', pts: 5, yield: 1.05, w: 1.5 },
  { id: 'heiss', name: 'Heißer Sommer', pts: 2, yield: 0.85, w: 2 },
  { id: 'nass', name: 'Verregnetes Jahr', pts: -4, yield: 0.95, w: 1.5 },
  { id: 'mild', name: 'Mildes Jahr', pts: 1, yield: 1.1, w: 2 },
];

// Silben für Namen neuer Rebsorten
export const NAME_A = { riviera: ['Luce', 'Mare', 'Vento', 'Sole', 'Lim', 'Perla', 'Stella', 'Rocca', 'Onda', 'Brezza'], lavandes: ['Lavan', 'Roche', 'Mistral', 'Soleil', 'Azur', 'Garri', 'Ciel', 'Pierre', 'Brise', 'Lune'] };
export const NAME_B = { riviera: ['ina', 'ello', 'ara', 'one', 'etta', 'ino', 'olo', 'ea'], lavandes: ['elle', 'ine', 'ou', 'ane', 'ette', 'on', 'ard', 'ée'] };

export const fmt = (n) => Math.round(n).toLocaleString('de-DE');
export const eur = (n) => { const a = Math.abs(n), f = (v, d) => v.toLocaleString('de-DE', { maximumFractionDigits: d }); return (a >= 1e9 ? `${f(n / 1e9, 2)} Mrd` : a >= 1e6 ? `${f(n / 1e6, 2)} Mio` : fmt(n)) + ' €'; };
