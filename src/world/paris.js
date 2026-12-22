// Bonuswelt Saint-Valéry („Paris Rooftops“): Stadtplan, Gelände, Wasser und Bodenfarben.
// Spielkoordinaten = Plankoordinaten (Mitte 0/0, Karte ±280 m). Straßenniveau y = 2.0.
//
// Gesamtplan (wird in Phasen gebaut):
//   - Fluss „l'Argent“ quer durch den Süden (Wasser z 115…145), tiefe Uferpromenaden (y 0.8) und obere Quais,
//     drei Steinbrücken mit Bögen (x −120, 20, 160).
//   - Boulevard Saint-Valéry (Ost–West, z 42…58) mit Bäumen, Cafés und Metro, Rue du Nord (z −118…−108),
//     Rue des Ateliers (x −164…−154, urbanes Viertel), Rue de l'Est (x 0…10), weitere Straßen im Raster,
//     eine diagonale Avenue zum Hügel im Nordosten (Butte mit Kirche, später).
//   - Häuserblocks als Blockrand mit Innenhöfen, 2–4 Geschosse (Erdgeschoss 4 m, Obergeschoss 3,2 m) plus Mansarde.
// Phase 1 (Testviertel x −216…0, z −118…110): Hof-Block mit Dachfarm, Westblock (kaufbare Häuser), Südblock mit
// Dachkonzert, Boulevard, Rue des Ateliers, Quai am Fluss. Der Rest der Stadt erscheint zunächst als ruhige Kulisse.

export const PY = 2.0;                       // Straßenniveau
export const RIVER = { z0: 115, z1: 145, low: 0.8, quayN: 110, quayS: 150 };
export const BRIDGES = [-120, 20, 160].map((x) => ({ x, w: 14 }));
/** Straßen als Rechtecke [x0, z0, x1, z1, Art, Name]. Art: boulevard, rue, ruelle, quai */
export const STREETS = [
  [-280, 42, 280, 58, 'boulevard', 'Boulevard Saint-Valéry'],
  [-280, -118, 280, -108, 'rue', 'Rue du Nord'],
  [-280, 100, 280, 110, 'quai', 'Quai du Nord'],
  [-280, 150, 280, 160, 'quai', 'Quai du Sud'],
  [-164, -118, -154, 100, 'ruelle', 'Rue des Ateliers'],
  [0, -280, 10, 100, 'rue', "Rue de l'Est"],
  [-226, -280, -216, 100, 'rue', 'Rue de la Fontaine'],
  [88, -280, 98, 100, 'rue', 'Rue Valmont'],
  [178, -280, 188, 100, 'rue', 'Rue des Lilas'],
  [-280, -198, 280, -188, 'rue', 'Rue Haute'],
  [-280, -38, 280, -30, 'rue', 'Rue de la Ferme'],
  [-82, -280, -74, 46.5, 'rue', 'Rue du Marché'],
  [-280, 222, 280, 232, 'rue', 'Rue du Sud'],
  [-60, 160, -50, 280, 'rue', 'Rue de la Gare'],
  [100, 160, 110, 280, 'rue', 'Rue des Arts'],
];
/** Gehwegbreite je Straßenart (beidseitig) */
export const WALK = { boulevard: 4.5, rue: 2, ruelle: 1.6, quai: 2.5 };
/** Testviertel (Phase 1) */
export const QUARTER = [-216, -118, 0, 110];
/** Häuserblocks im Testviertel (Blockkanten an den Gehwegen) */
export const BLOCKS = {
  a1: [-154, -108, -82, -38],        // Nordwest: vier Dachfelder, Lager, Trockner, Presse, Brunnen, Bewässerung
  a2: [-74, -108, 0, -38],           // Nordost: Dachgärten Nord, Stadtpalais (Wohnhaus), Fuhrpark
  a3: [-154, -30, -82, 42],          // Südwest: vier Dachfelder, Werkstatt, Unterkünfte, Labor, Solar, Versandhaus
  a4: [-74, -30, 0, 42],             // Südost: Wohn- und Geschäftshäuser um einen Garten
  west: [-216, -108, -164, 42],      // Westblock: kaufbare Nachbarhäuser
  sued: [-216, 58, 0, 100],          // Südblock: Häuser am Boulevard, Eckhaus mit Dachkonzert
};
/** Dachkonzert auf dem Eckhaus am Boulevard / Rue de l'Est */
export const CONCERT = { x: -32, z: 79, x0: -50, z0: 62, x1: -14, z1: 96, floors: 4 };
/** Höhe der Dachterrassen über Straßenniveau: Erdgeschoss 4 m, Obergeschosse 3,2 m, Mansarde 2,8 m (2–4 Geschosse) */
export const PARIS_ROOF = [10, 13.2, 10, 6.8, 13.2, 10, 6.8, 13.2];

const inR = (x, z, r, p = 0) => x > r[0] - p && x < r[2] + p && z > r[1] - p && z < r[3] + p;
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export const parisStreet = (x, z) => STREETS.find((s) => inR(x, z, s)) ?? null;
/** Fahrbahn (ohne Gehweg)? */
export function parisRoad(x, z) {
  const s = parisStreet(x, z); if (!s) return null;
  const w = WALK[s[4]], ns = s[2] - s[0] < s[3] - s[1];   // Nord–Süd-Straße?
  const d = ns ? Math.min(x - s[0], s[2] - x) : Math.min(z - s[1], s[3] - z);
  if (s[4] === 'boulevard' && d >= w && d < w + 0.01) return null;
  return d >= w ? s : null;
}
export const parisWater = (x, z) => (z > RIVER.z0 && z < RIVER.z1 ? 'fluss' : null);
export const parisBridgeAt = (x, z) => z > RIVER.quayN - 1 && z < RIVER.quayS + 1 && BRIDGES.some((b) => Math.abs(x - b.x) < b.w / 2);
/** Fahrbahnhöhe der Brücken (leicht gewölbt, an den Quais auf Straßenniveau) */
export function parisDeckY(x, z) {
  if (!parisBridgeAt(x, z)) return null;
  const t = (z - (RIVER.quayN + RIVER.quayS) / 2) / ((RIVER.quayS - RIVER.quayN) / 2);
  return PY + 1.2 * (1 - t * t);
}
/** Butte im Nordosten (später mit Kirche und Treppen) */
const butte = (x, z) => 11 * Math.exp(-((x - 190) ** 2 + (z + 235) ** 2) / (2 * 38 * 38));
export function parisHeight(x, z, technik) {
  if (z > RIVER.z0 - 0.01 && z < RIVER.z1) return -1.4;
  if ((z >= RIVER.quayN && z <= RIVER.z0) || (z >= RIVER.z1 && z <= RIVER.quayS)) return RIVER.low;   // Uferpromenade unten
  if (technik && inR(x, z, [technik.x0, technik.z0, technik.x1, technik.z1])) return technik.y;
  const b = butte(x, z); return b > 0.5 ? PY + Math.round(b * 2) / 2 : PY;
}
const C = {
  asphalt: [0x45474b, 0x484a4e], walk: [0xb9b4aa, 0xb2ada3], kerb: 0xd2cdc2, pave: [0xc8bfae, 0xc0b7a6], cobble: [0x8e8578, 0x857d70],
  gravel: [0xc9b994, 0xc2b28c], court: [0xb8ae9a, 0xb0a692], grass: [0x6f9a4a, 0x68924a], quay: [0xb9ab8e, 0xb1a386], low: [0x9a8e78, 0x928670], stone: 0xd8cdb6,
};
/** Bodenfarbe (Gehwege, Fahrbahnen, Boulevard-Mittelstreifen, Höfe, Parks) */
export function parisColor(x, z, h) {
  const ck = (Math.floor(x / 2) + Math.floor(z / 2)) & 1;
  if (h < 1.2 && h > 0.5) return C.low[ck];
  if (h < 0) return C.low[ck];
  const s = parisStreet(x, z);
  if (s) {
    const w = WALK[s[4]], ns = s[2] - s[0] < s[3] - s[1], d = ns ? Math.min(x - s[0], s[2] - x) : Math.min(z - s[1], s[3] - z);
    if (s[4] === 'quai') return d < w ? C.quay[ck] : C.cobble[ck];
    if (d < 0.35) return C.kerb;
    if (d < w) return s[4] === 'boulevard' && d > 1.2 && d < 2.6 ? C.gravel[ck] : C.walk[ck];   // Baumstreifen auf dem Boulevard
    if (d < w + 0.3) return C.kerb;
    return s[4] === 'ruelle' ? C.cobble[ck] : C.asphalt[ck];
  }
  if (parisBridgeAt(x, z)) return C.pave[ck];
  // Innenhöfe und Plätze: helles Pflaster; Rasenflächen nur in den Höfen der späteren Viertel
  if (inR(x, z, QUARTER)) return C.court[ck];
  const g = hash(Math.floor(x / 24), Math.floor(z / 24));
  return g > 0.86 ? C.grass[ck] : C.court[ck];
}
/** Für Figuren und Logik: liegt der Punkt auf einer Straße? */
export const parisRoadAt = (x, z) => (parisStreet(x, z) ? 'paris' : parisBridgeAt(x, z) ? 'paris' : null);

/** Wege für Passanten und Fahrzeuge (Spielkoordinaten): Gehwege, Fahrspuren, Lieferweg vom Hof durch die Toreinfahrt */
export const PARIS_ROUTES = {
  walk: [
    [[-214, 44], [-2, 44]], [[-214, 56], [-2, 56]], [[-162.8, -116], [-162.8, 98]], [[-155.2, -116], [-155.2, 98]], [[-214, -109.6], [-2, -109.6]],
    [[-216, 112.4], [0, 112.4]], [[1.2, -116], [1.2, 98]], [[-214, 101.5], [-2, 101.5]], [[-152, -37], [-2, -37]], [[-150, -31], [-2, -31]],
    [[-80.8, -106], [-80.8, 40]], [[-75.2, -106], [-75.2, 40]],
  ],
  drive: [
    [[-159, -113], [7, -113], [7, 53], [-159, 53], [-159, -113]],
    [[-280, 47], [280, 47]], [[280, 53], [-280, 53]], [[3, -280], [3, 100]], [[-221, 100], [-221, -280]], [[-280, 105], [280, 105]],
    [[-159, -34], [-78, -34], [-78, 47], [-159, 47], [-159, -34]], [[-280, -35], [280, -35]], [[280, -33], [-280, -33]], [[-79, -280], [-79, 42]], [[-77, 42], [-77, -280]],
  ],
  bike: [
    [[-280, 47.2], [280, 47.2]], [[280, 52.8], [-280, 52.8]], [[-160, -116], [-160, 98]], [[-158, 98], [-158, -116]], [[2.8, 100], [2.8, -280]], [[7.2, -280], [7.2, 100]],
    [[-280, -110.8], [280, -110.8]], [[280, -115.2], [-280, -115.2]], [[-280, 103.2], [280, 103.2]], [[-280, -35.6], [280, -35.6]], [[280, -32.4], [-280, -32.4]], [[-79.6, -280], [-79.6, 42]], [[-76.4, 42], [-76.4, -280]],
  ],
  vans: [[[-280, 47.5], [280, 47.5]], [[280, 52.5], [-280, 52.5]], [[4.5, -280], [4.5, 100]]],
  van: [[-78, 31], [-78, 47], [-280, 47]],
  truck: [[3, -57], [3, 47], [280, 47]],
};

/** Felder des Hofs: je vier Dachfelder (2 × 2) im Nordwest- und im Südwest-Block (Feld 22 × 15 m, Haus 25 × 19 m) */
export const HOF_FIELDS = [[-141.5, -98.5], [-116.5, -98.5], [-141.5, -79.5], [-116.5, -79.5], [-141.5, 13.5], [-116.5, 13.5], [-141.5, 32.5], [-116.5, 32.5]];
/** Betriebsgebäude als Pariser Häuser: Grundriss [x0, z0, x1, z1], Straßenseiten */
export const PARIS_SITES = {
  lager:        { r: [-104, -108, -82, -84], f: ['n', 'e'] },
  trockner:     { r: [-104, -84, -82, -62], f: ['e'] },
  presse:       { r: [-104, -62, -82, -38], f: ['e', 's'] },
  brunnen:      { r: [-154, -52, -129, -38], f: ['s', 'w'] },
  bewaesserung: { r: [-129, -52, -104, -38], f: ['s'] },
  werkstatt:    { r: [-154, -30, -129, -14], f: ['n', 'w'] },
  unterkunft:   { r: [-129, -30, -104, -14], f: ['n'] },
  labor:        { r: [-104, -30, -82, -6], f: ['n', 'e'] },
  solar:        { r: [-104, -6, -82, 20], f: ['e'] },
  versand:      { r: [-104, 20, -82, 42], f: ['e', 's'] },
  haus:         { r: [-31, -108, 0, -76], f: ['n', 'e'] },
  fuhrpark:     { r: [-31, -76, 0, -38], f: ['e', 's'] },
};
/** Weitere Häuser im Hof-Viertel (Blockrand) und Innenhöfe */
export const PARIS_FILL = [
  [-216, -108, -164, -96, ['n'], 11, { shop: true }],
  [-216, 29, -164, 42, ['s'], 14, { shop: true, floors: 1 }],
  [-216, -96, -204, -38, ['w'], 12],
  [-176, -96, -164, -38, ['e'], 13, { shop: true }],
  [-154, 58, -119, 73, ['n'], 31, { shop: true }],
  [-154, 73, -142, 100, ['w', 's'], 32],
  [-142, 88, -119, 100, ['s'], 33],
  [-117, 93, -51, 100, ['s'], 34, { floors: 2 }],
  [-14, 62, 0, 96, ['e'], 35, { shop: true, floors: 2 }],
  [-216, 58, -164, 70, ['n'], 41, { shop: true }],
  [-216, 88, -164, 100, ['s'], 42],
  [-216, 70, -204, 88, ['w'], 43],
  [-74, -108, -67, -58, ['w'], 51], [-74, -58, -31, -38, ['s'], 52, { shop: true }],
  [-74, -30, 0, -18, ['n'], 53], [-74, 29, 0, 42, ['s'], 54, { shop: true }], [-74, -18, -62, 29, ['w'], 55, { shop: true }], [-12, -18, 0, 29, ['e'], 56, { shop: true }],
];
export const PARIS_COURTS = [[-154, -70, -104, -52], [-154, -14, -104, 4], [-62, -18, -12, 29]];
/** Streife der Wachen auf den Gehwegen rund um den Hof-Block */
export const PARIS_PATROL = [[-155, -109], [1, -109], [1, 43.2], [-155, 43.2]];
