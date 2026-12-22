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

import { festGround } from './festsite.js';
export const PY = 2.0;                       // Straßenniveau
/** Laternenköpfe [x, y, z] der Stadt (für den Lichtschein in der Nacht), wird beim Bau der Stadt gefüllt */
export const LAMP_POS = [];
export const RIVER = { z0: 115, z1: 145, low: 0.8, quayN: 110, quayS: 150 };
export const BRIDGES = [-120, 20, 160].map((x) => ({ x, w: 14 }));
/** Fußgängerbrücke mit Liebesschlössern (Treppen an beiden Quais) */
export const FOOTBRIDGE = { x: -35, w: 5 };
/** Straßen als Rechtecke [x0, z0, x1, z1, Art, Name]. Art: boulevard, rue, ruelle, quai */
export const STREETS = [
  [-280, 42, 280, 58, 'boulevard', 'Boulevard Saint-Valéry'],
  [-280, -118, 280, -108, 'rue', 'Rue du Nord'],
  [-280, 100, 280, 110, 'quai', 'Quai du Nord'],
  [-280, 150, 280, 160, 'quai', 'Quai du Sud'],
  [-164, -280, -154, 100, 'ruelle', 'Rue des Ateliers'],
  [0, -280, 10, 100, 'rue', "Rue de l'Est"],
  [-226, -280, -216, 100, 'rue', 'Rue de la Fontaine'],
  [88, -280, 98, 100, 'rue', 'Rue Valmont'],
  [178, -188, 188, 100, 'rue', 'Rue des Lilas'],          // endet an der Rue Haute: oben liegt die Butte
  [-280, -198, 280, -188, 'rue', 'Rue Haute'],
  [-280, -38, 280, -30, 'rue', 'Rue de la Ferme'],
  [-82, -280, -74, 46.5, 'rue', 'Rue du Marché'],
  [-280, 222, 280, 232, 'rue', 'Rue du Sud'],
  [-60, 160, -50, 280, 'rue', 'Rue de la Gare'],
  [100, 160, 110, 280, 'rue', 'Rue des Arts'],
  [-180, 160, -170, 280, 'rue', 'Rue Saint-Hubert'],
  [15, 160, 25, 280, 'rue', 'Rue du Pont'],                 // verlängert die mittlere Brücke
  [200, 160, 210, 232, 'rue', 'Avenue de la Tour'],        // endet an der Rue du Sud: dahinter liegt das alte Fabrikgelände (Festival)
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
  const H = PARIS_LANDMARKS.halle.r; if (x > H[0] - 2 && x < H[2] + 2 && z > H[1] - 2 && z < H[3] + 2) return PY;   // Markthalle eben
  const b = butte(x, z); return b > 0.5 ? PY + Math.round(b * 2) / 2 : PY;
}
const C = {
  asphalt: [0x45474b, 0x484a4e], walk: [0xb9b4aa, 0xb2ada3], kerb: 0xd2cdc2, pave: [0xc8bfae, 0xc0b7a6], cobble: [0x8e8578, 0x857d70],
  gravel: [0xc9b994, 0xc2b28c], court: [0xb8ae9a, 0xb0a692], grass: [0x6f9a4a, 0x68924a], quay: [0xb9ab8e, 0xb1a386], low: [0x9a8e78, 0x928670], stone: 0xd8cdb6,
};
/** Bodenfarbe (Gehwege, Fahrbahnen, Boulevard-Mittelstreifen, Höfe, Parks) */
export function parisColor(x, z, h) {
  if (inFest(x, z)) return festGround(x, z);
  const ck = (Math.floor(x / 2) + Math.floor(z / 2)) & 1;
  const et = etoileAt(x, z);
  if (et) { const d = Math.hypot(x - ETOILE.x, z - ETOILE.z); if (et === 'island') return d > ETOILE.island - 0.8 ? C.kerb : C.pave[ck]; if (et === 'walk') return d < ETOILE.r - ETOILE.walk + 0.35 ? C.kerb : C.walk[ck]; return C.asphalt[ck]; }
  if (Math.hypot(x - ETOILE.x, z - ETOILE.z) < 40 && !parisStreet(x, z)) return C.pave[ck];   // Platzecken am Sternplatz
  if (!parisStreet(x, z)) {
    const B = PARIS_LANDMARKS.butte.r, T = PARIS_LANDMARKS.tour.r;
    if (inR(x, z, B)) return (Math.abs(x - 190) < 6.5 && z > -216) || (Math.abs(x - 190) < 20 && z > -258 && z < -212) ? C.pave[ck] : C.grass[ck];   // Butte: Rasen, Treppe, Vorplatz
    const J = PARIS_LANDMARKS.jardin.r, Q = PARIS_LANDMARKS.square.r;
    if (inR(x, z, J)) { const cx = (J[0] + J[2]) / 2, cz = (J[1] + J[3]) / 2; return x - J[0] < 4.5 || J[2] - x < 4.5 || z - J[1] < 4.5 || J[3] - z < 4.5 || Math.abs(x - cx) < 4 || Math.abs(z - cz) < 4 || Math.hypot(x - cx, z - cz) < 11 ? C.gravel[ck] : C.grass[ck]; }
    if (inR(x, z, Q)) { const mx = 62, mz = 79; return x - Q[0] < 3.5 || Q[2] - x < 3.5 || z - Q[1] < 3.5 || Q[3] - z < 3.5 || Math.abs(z - mz) < 2.5 || Math.abs(x - (Q[0] + Q[2]) / 2) < 2.5 || Math.hypot(x - mx, z - mz) < 13 ? C.gravel[ck] : C.grass[ck]; }
    if (inR(x, z, T)) { const cx = (T[0] + T[2]) / 2, cz = (T[1] + T[3]) / 2; return Math.abs(x - cx) < 17 && Math.abs(z - cz) < 17 ? C.pave[ck] : Math.abs(x - cx) < 2.5 || Math.abs(z - cz) < 2.5 || Math.abs(z - T[1] - 4) < 1.5 || Math.abs(z - T[3] + 4) < 1.5 ? C.gravel[ck] : C.grass[ck]; }
  }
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
export const parisRoadAt = (x, z) => (parisStreet(x, z) || etoileAt(x, z) ? 'paris' : parisBridgeAt(x, z) ? 'paris' : null);

/** Sternplatz: Kreisverkehr um eine Mittelinsel mit dem Bogen (Kreuzung Rue Valmont / Rue de la Ferme) */
export const ETOILE = { x: 93, z: -34, r: 26, island: 11, walk: 3 };
/** Teil des Sternplatzes: 'island', 'road', 'walk' oder null */
export function etoileAt(x, z) {
  const d = Math.hypot(x - ETOILE.x, z - ETOILE.z);
  return d >= ETOILE.r ? null : d < ETOILE.island ? 'island' : d < ETOILE.r - ETOILE.walk || parisRoad(x, z) ? 'road' : 'walk';   // Einmündungen schneiden den Gehwegring
}
/** Fahrspur, die den Sternplatz quert, fährt gegen den Uhrzeigersinn (Norden oben) um die Insel */
function viaEtoile(P, R) {
  const out = [P[0]], E = ETOILE;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((E.x - ax) * dx + (E.z - az) * dz) / (L2 || 1))), px = ax + dx * t, pz = az + dz * t;
    if (Math.hypot(px - E.x, pz - E.z) > E.island + 1) { out.push(P[i]); continue; }
    const L = Math.sqrt(L2), ux = dx / L, uz = dz / L, off = Math.sqrt(Math.max(0, (E.r + 2) ** 2 - (px - E.x) ** 2 - (pz - E.z) ** 2));
    const ein = [px - ux * off, pz - uz * off], eout = [px + ux * off, pz + uz * off];
    let a0 = Math.atan2(ein[1] - E.z, ein[0] - E.x), a1 = Math.atan2(eout[1] - E.z, eout[0] - E.x);
    while (a1 >= a0) a1 -= 2 * Math.PI;   // abnehmender Winkel = gegen den Uhrzeigersinn mit Norden (−z) oben
    const o0 = R > 22 ? 0 : 0.2, o1 = R > 22 ? 0 : 0.1;
    out.push(ein); for (let a = a0 - o0; a > a1 + o1; a -= 0.26) out.push([E.x + R * Math.cos(a), E.z + R * Math.sin(a)]); if (R > 22) out.push([E.x + R * Math.cos(a1), E.z + R * Math.sin(a1)]); out.push(eout, P[i]);
  }
  return out.map(([x, z]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100]);
}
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
PARIS_ROUTES.drive = PARIS_ROUTES.drive.map((P) => viaEtoile(P, 17));
/** Gehwege der ganzen Stadt (Mitte des Gehwegs, beide Seiten jeder Straße); am Sternplatz um die Insel herum */
PARIS_ROUTES.city = STREETS.filter((s) => s[4] !== 'quai').flatMap((s) => {
  const [x0, z0, x1, z1, kind] = s, ns = x1 - x0 < z1 - z0, d = WALK[kind] / 2, lo = Math.max(ns ? z0 : x0, -278), hi = Math.min(ns ? z1 : x1, 278);
  return [-1, 1].map((side) => { const c = ns ? (side < 0 ? x0 + d : x1 - d) : (side < 0 ? z0 + d : z1 - d); const P = ns ? [[c, lo + 1], [c, hi - 1]] : [[lo + 1, c], [hi - 1, c]]; return viaEtoile(side < 0 ? P : P.reverse(), 24.5); });
});
/** Spazierwege im Jardin und auf dem Square (nur Kieswege) */
PARIS_ROUTES.park = [
  [[-163, 191], [-122, 191], ...Array.from({ length: 9 }, (_, k) => { const a = Math.PI + k * Math.PI / 8; return [-115 + Math.cos(a) * 9.5, 191 + Math.sin(a) * 9.5]; }), [-108, 191], [-67, 191]],
  [[-115, 164], [-115, 181], [-115, 201], [-115, 218]], [[-166, 163], [-64, 163], [-64, 219], [-166, 219], [-166, 163]],
  [[12, 60.5], [86, 60.5], [86, 97.5], [12, 97.5], [12, 60.5]], [[49, 60], [49, 98]],
];
PARIS_ROUTES.bike = PARIS_ROUTES.bike.map((P) => viaEtoile(P, 20.5));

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

// ---------- Ganze Stadt: Blocks, Freiflächen für spätere Wahrzeichen, Zukauf-Grundstücke, Blockrand-Häuser ----------
/** Freiflächen für die nächsten Ausbauschritte (Rechteck [x0,z0,x1,z1] oder Kreis {x,z,r}) */
/** Welt 12: ehemaliges Fabrikgelände am Südrand (Festival Empire). Zwei kaufbare Teile, feste Altbauten am Rand,
 *  dazwischen freie Baufläche. Haupteingang an der Rue du Sud (Ende der Avenue de la Tour), Nebeneingang an der Rue des Arts. */
export const FEST = {
  r: [110, 232, 280, 280],
  lots: { ost: { r: [200, 232, 280, 279], name: 'Kesselhof (Ost)' }, west: { r: [110, 232, 200, 279], name: 'Webereihof (West)' } },
  halls: [{ id: 'weberei', r: [116, 266, 196, 279.4], h: 10, name: 'Alte Weberei' }, { id: 'kessel', r: [268, 240, 279.4, 272], h: 12, name: 'Kesselhaus' }],
  canopy: [120, 258, 192, 266],          // Stahlvordach vor der Weberei (Laderampe)
  gates: [{ x: 205, z: 232.5, f: 'n', lot: 'ost', main: true }, { x: 110.5, z: 250, f: 'w', lot: 'west' }],
  wall: 0.6,
};
export const inFest = (x, z, pad = 0) => x > FEST.r[0] - pad && x < FEST.r[2] + pad && z > FEST.r[1] - pad && z < FEST.r[3] + pad;
export const PARIS_LANDMARKS = {
  etoile: { x: 93, z: -34, r: 26, name: 'Place de l\'Étoile (Sternplatz mit Bogen)' },
  butte:  { r: [140, -280, 240, -198], name: 'Butte mit Kuppelkirche' },
  tour:   { r: [210, 160, 280, 222], name: 'Aussichtsturm am Fluss' },
  jardin: { r: [-170, 160, -60, 222], name: 'Jardin (großer Park)' },
  square: { r: [10, 58, 88, 100], name: 'Square mit Musikpavillon' },
  halle:  { r: [192, -184, 252, -142], name: 'Markthalle (Versandzentrum)' },
};
/** Zukauf-Grundstücke als Pariser Häuser am Blockrand: [x0, z0, x1, z1], Straßenseite */
export const PARIS_PLOTS = {
  kueste:    { r: [34, -108, 62, -86], f: ['n'] },
  ost:       { r: [10, -84, 32, -58], f: ['w'] },
  westhang:  { r: [36, -60, 64, -38], f: ['s'] },
  nord:      { r: [66, -4, 88, 18], f: ['e'] },
  hafen:     { r: [54, 20, 82, 42], f: ['s'] },
  tal:       { r: [118, 20, 146, 42], f: ['s'] },
  palmen:    { r: [118, -108, 146, -86], f: ['n'] },
  feigenhof: { r: [34, -140, 62, -118], f: ['s'] },
  weinberg:  { r: [-50, -140, -22, -118], f: ['s'] },
  steinfeld: { r: [-130, -140, -102, -118], f: ['s'] },
};
/** Kaufbare Immobilien in Saint-Valéry: Häuser am Blockrand (r, Straßenseiten) oder freie Punkte (x, z) */
export const PARIS_PROPS = {
  dorfhaus:       { r: [130, -60, 152, -38], f: ['s'] },
  cafe:           { r: [98, 58, 120, 76], f: ['n', 'w'] },
  gaestehaus:     { r: [40, 160, 66, 180], f: ['n'] },
  werkstatt_dorf: { r: [188, -10, 210, 12], f: ['w'] },
  marktstand:     { x: 40, z: 79 },           // auf dem Square
  olivenhain:     { x: -150, z: 178 },        // Ecke im Jardin
  fischerboot:    { x: 90, z: 120 },          // im Fluss vor dem Nordufer
};
let blocksMemo = null;
/** Häuserblocks der ganzen Stadt = zusammenhängende Flächen zwischen Straßen und Fluss (1-m-Raster) */
export function parisBlocks() {
  if (blocksMemo) return blocksMemo;
  const N = 560, seen = new Uint8Array(N * N), free = (i, j) => { const x = i - 280 + 0.5, z = j - 280 + 0.5; return !(z > RIVER.quayN && z < RIVER.quayS) && !parisStreet(x, z); };
  const out = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (seen[j * N + i] || !free(i, j)) continue;
    let x0 = i, x1 = i, z0 = j, z1 = j, n = 0; const st = [j * N + i]; seen[j * N + i] = 1;
    while (st.length) { const k = st.pop(), a = k % N, c = (k - a) / N; n++; if (a < x0) x0 = a; if (a > x1) x1 = a; if (c < z0) z0 = c; if (c > z1) z1 = c;
      for (const [da, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const aa = a + da, cc = c + dc; if (aa < 0 || cc < 0 || aa >= N || cc >= N) continue; const q = cc * N + aa; if (!seen[q] && free(aa, cc)) { seen[q] = 1; st.push(q); } } }
    out.push({ r: [x0 - 280, z0 - 280, x1 + 1 - 280, z1 + 1 - 280], rect: n === (x1 - x0 + 1) * (z1 - z0 + 1) });
  }
  return (blocksMemo = out);
}
const inQuarter = (r) => r[0] >= QUARTER[0] - 0.5 && r[2] <= QUARTER[2] + 0.5 && r[1] >= QUARTER[1] - 0.5 && r[3] <= QUARTER[3] + 0.5;
/** Überdeckung eines Bandes (Achse a von a0..a1, quer b0..b1) durch ein Hindernis → Intervall auf a oder null */
function cut(o, alongX, b0, b1) {
  if (Array.isArray(o.r)) { const [ox0, oz0, ox1, oz1] = o.r, ob0 = alongX ? oz0 : ox0, ob1 = alongX ? oz1 : ox1; if (ob1 <= b0 + 0.05 || ob0 >= b1 - 0.05) return null; return alongX ? [ox0, ox1] : [oz0, oz1]; }
  const cb = alongX ? o.z : o.x, ca = alongX ? o.x : o.z, db = Math.max(b0 - cb, 0, cb - b1); if (db >= o.r) return null;
  const h = Math.sqrt(o.r * o.r - db * db); return [ca - h, ca + h];
}
let houseMemo = null;
/** Blockrand-Häuser der ganzen Stadt außerhalb des eigenen Viertels. obstacles: weitere Rechtecke (z. B. Feld-Häuser) */
export function parisCityHouses(obstacles = []) {
  if (houseMemo && houseMemo.key === obstacles.length) return houseMemo.list;
  const obs = [{ r: FEST.r }, ...Object.values(PARIS_LANDMARKS).map((l) => ({ ...(Array.isArray(l.r) ? { r: l.r } : l), open: true })), ...Object.values(PARIS_PLOTS).map((p) => ({ r: p.r })), ...Object.values(PARIS_PROPS).filter((p) => p.r).map((p) => ({ r: p.r })), ...obstacles.map((r) => ({ r }))];
  const list = [], D = 13;
  for (const B of parisBlocks()) {
    const [x0, z0, x1, z1] = B.r; if (!B.rect || inQuarter(B.r) || x1 - x0 < 12 || z1 - z0 < 12) continue;
    const blv = (z) => Math.abs(z - 42) < 0.5 || Math.abs(z - 58) < 0.5;
    const solidX = z1 - z0 < 2 * D + 8, solidZ = x1 - x0 < 2 * D + 8;
    // Reihen: [Anfang, Ende, quer0, quer1, längs x?, Straßenseite, Ecke am Anfang, Ecke am Ende]
    const rows = solidX ? [[x0, x1, z0, z1, true, 'n', 'w', 'e', 's']] : [[x0, x1, z0, z0 + D, true, 'n', 'w', 'e'], [x0, x1, z1 - D, z1, true, 's', 'w', 'e']];
    if (!solidX && !solidZ) rows.push([z0 + D, z1 - D, x0, x0 + D, false, 'w'], [z0 + D, z1 - D, x1 - D, x1, false, 'e']);
    for (const [a0, a1, b0, b1, alongX, side, c0, c1, extra] of rows) {
      // Intervalle [von, bis, offen am Anfang, offen am Ende]: offen = Nachbar ist ein Platz/Park, dort bekommt das Haus eine Fassade
      let iv = [[a0, a1, false, false]];
      for (const o of obs) { const c = cut(o, alongX, b0, b1); if (!c) continue; const nv = []; for (const [p, q, op, oq] of iv) { if (c[1] <= p || c[0] >= q) { nv.push([p, q, op, oq]); continue; } if (c[0] > p) nv.push([p, c[0], op, !!o.open]); if (c[1] < q) nv.push([c[1], q, !!o.open, oq]); } iv = nv; }
      const [sA, sB] = alongX ? ['w', 'e'] : ['n', 's'];
      for (const [p, q, openP, openQ] of iv) {
        if (q - p < 6) continue;
        let a = p, k = 0;
        while (a < q - 0.01) {
          let w = 12 + hash(a * 1.3 + b0, k + a1) * 8; if (q - a - w < 7) w = q - a;
          const ha = a, hb = a + w, fronts = [side];
          if (extra) fronts.push(extra);
          if (Math.abs(ha - a0) < 0.01 && c0) fronts.push(c0); if (Math.abs(hb - a1) < 0.01 && c1) fronts.push(c1);
          if (Math.abs(ha - p) < 0.01 && openP && !fronts.includes(sA)) fronts.push(sA); if (Math.abs(hb - q) < 0.01 && openQ && !fronts.includes(sB)) fronts.push(sB);
          const r = alongX ? [ha, b0, hb, b1] : [b0, ha, b1, hb], seed = Math.round(r[0] * 7 + r[1] * 13);
          const onBlv = alongX && (blv(side === 'n' ? b0 : b1));
          list.push({ r, fronts, floors: onBlv ? 4 : 3 + (hash(seed, 2) > 0.6 ? 1 : 0), seed, shop: onBlv || hash(seed, 5) > 0.45 });
          a = hb; k++;
        }
      }
    }
  }
  houseMemo = { key: obstacles.length, list };
  return list;
}
