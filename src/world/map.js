// Die Region Marsa Taziri – von Hand angelegt: Küste mit Hafenbucht, Fluss, Hügel im Norden, Plantage, Dorf, Hafen,
// Olivenhaine, Straßen. Rauschen sorgt nur für sanfte Unebenheiten, nicht für die Anordnung.

// Kartenstil: 'gruen' (Rif-Gebirge) oder 'wueste' (Wüste) – gleiche Orte und Wege, andere Natur
export let THEME = 'gruen';
export function setTheme(t) {
  THEME = ['wueste', 'lagune', 'russland', 'tropen', 'atoll', 'dschungel', 'mexiko', 'thai', 'terra', 'paris', 'napoli'].includes(t) ? t : 'gruen';
  if (THEME === 'terra') { N = 560; HALF = 560; CX = TERRA_OFF.x; CZ = TERRA_OFF.z; } else { N = 280; HALF = 280; CX = 0; CZ = 0; }
  const P = PALETTES[THEME]; if (P) Object.assign(C, P);
  // San Delgado: Felder liegen als Dachgärten auf Häusern verschiedener Höhe; Residenz- und Clubfläche werden Stadt
  if (THEME === 'mexiko') {
    const roofOf = (r, i) => r.y + ROOF_H[(((i + Math.round(r.x / 7) + Math.round(r.z / 5)) % ROOF_H.length) + ROOF_H.length) % ROOF_H.length];
    for (const k of ['hof', ...LAND_ORDER]) LAND[k].rects.forEach((r, i) => { r.ground = r.ground ?? r.y; r.y = roofOf({ ...r, y: r.ground }, i); });
    for (const r of ALL_RECTS) { const src = LAND[r.parcel].rects[+r.key.split(':')[1]]; r.ground = src.ground; r.y = src.y; }
    delete PADS.club; delete PADS.residenz;
    PADS.hacienda = { x0: HAC.x0, z0: HAC.z0, x1: HAC.x1, z1: HAC.z1 + 34, y: HAC.y }; FLATS.push([HAC.x0, HAC.z0, HAC.x1, HAC.z1, HAC.y, 12]);   // Berggrundstück der Hacienda (+ Zufahrt)
    PADS.bahnhof = { x0: RAIL.x0, z0: RAIL.z0, x1: RAIL.tunE + 20, z1: RAIL.z1, y: RAIL.y }; FLATS.push([RAIL.x0, RAIL.z0, RAIL.x1, RAIL.z1, RAIL.y, 4]);   // Güterbahnhof an der Autobahn
    const north = ROADS.find((r) => r.p.at(-1)[1] === -182); if (north) north.p = north.p.filter(([, z]) => z > -140);   // keine Schotterstraße den Hang hinauf zur Autobahn
  }
  // Welt 6: Hängebrücke vom Hafenort hinaus zur Hafeninsel
  if (THEME === 'atoll' && !ROADS.includes(PORT_ROAD)) ROADS.push(PORT_ROAD);
  if (THEME === 'thai') setupThai();
  if (THEME === 'terra') setupTerra();
  if (THEME === 'paris') setupParis();
  RG.cache.clear();
  // Dschungel: vor dem Wasserfall kein Nachbarfeld, dort liegt das Becken
  if (THEME === 'dschungel') { const i = GREEN_FIELDS.findIndex((g) => g.z === -170); if (i >= 0) GREEN_FIELDS.splice(i, 1);
    // Der Amazonas ist breiter: Flächen am Westufer enden 3 m vor dem Wasser statt im Fluss
    const fitPlot = (id, x1) => { const p = PLOTS[id]; if (!p || p.x + p.w / 2 <= x1) return; const old = [p.x - p.w / 2, p.z - p.d / 2, p.x + p.w / 2, p.z + p.d / 2], x0 = old[0];
      p.w = x1 - x0; p.x = (x0 + x1) / 2; PADS[`plot_${id}`].x1 = x1; const f = FLATS.find((q) => q[0] === old[0] && q[1] === old[1] && q[2] === old[2] && q[3] === old[3]); if (f) f[2] = x1; };
    fitPlot('tal', 6.5); fitPlot('nord', -12.5);
    const fl = LAND.fluss; if (fl.region.x1 > 0.5) { fl.region.x1 = 0.5;
      const lay = [[-21.5, 15], [-6.5, 12]]; fl.rects.forEach((r, i) => { const [x, w] = lay[i % 2]; r.x = x; r.w = w; });
      for (const r of ALL_RECTS) if (r.parcel === 'fluss') { const src = fl.rects[+r.key.split(':')[1]]; r.x = src.x; r.w = src.w; } }
    // Flusshafen an der Flussbiegung (Ostufer): freier, ebener Platz
    PADS.flusshafen = { x0: 44, z0: 44, x1: 76, z1: 94, y: 1.5 }; FLATS.push([44, 44, 76, 94, 1.5, 6]);
    PADS.sammler = { x0: GARDEN.x0, z0: GARDEN.z0, x1: GARDEN.x1, z1: GARDEN.z1, y: 2.5 }; }   // unter dem Sammlergarten (Plattform in den Baumkronen) keine Bäume
  // Versandzentrum am Kartenrand: eingeebnete Fläche, Zufahrt, Lkw-Weg aus der Karte hinaus
  { for (let i = ROADS.length - 1; i >= 0; i--) if (ROADS[i].vz) ROADS.splice(i, 1); for (let i = FLATS.length - 1; i >= 0; i--) if (FLATS[i].vz) FLATS.splice(i, 1); delete PADS.vz; delete VZSITE.bridge;
    if (THEME === 'mexiko') {   // nordwestlich an der Autobahn, Ausfahrt nach Süden, Lkw fahren auf der Autobahn nach Westen raus
      Object.assign(VZSITE, { x0: -250, x1: -198, z0: -256, z1: -222, y: 10.5, gate: 'S', path: [[-224, -232], [-224, -218], [-224, -209], [-300, -209]] });
    } else if (THEME === 'terra') {   // Industriegebiet Ost: Zufahrt von der Industriestraße, Lkw über die Autobahn nach Osten
      const o = TERRA_OFF; Object.assign(VZSITE, { x0: 262, x1: 314, z0: 382, z1: 416, gate: 'W', path: [[288, 399], [262, 399], [257, 399], [257, 306], [352, 306], [352, 240], [460, 240], [612, 234]] });
      VZSITE.y = terraHeight(288 , 399); void o;
    } else if (THEME === 'paris') {   // Nordosten an der Rue Haute, Lkw fahren nach Osten aus der Stadt
      Object.assign(VZSITE, { x0: 196, x1: 248, z0: -180, z1: -146, y: 2, gate: 'W', path: [[222, -163], [185, -163], [185, -193], [300, -193]] });
    } else if (THEME === 'thai') {   // Hafeninsel, nördlicher Teil: Lkw fahren über die Brücke ins Dorf
      Object.assign(VZSITE, { x0: 196, x1: 248, z0: 54, z1: 88, y: 2, gate: 'W', path: [[226, 76], [196, 76], [186, 64], [182, 56], [160, 58], [130, 64], [100, 70]] });
      ROADS.push({ t: 'dirt', vz: true, p: [[182, 56], [188, 70], [196, 76]] });
    } else if (THEME === 'atoll') {   // Palmeninsel am Ostrand, Kaimauer rundum, Brücke zur Straße
      Object.assign(VZSITE, { x0: 196, x1: 248, z0: 54, z1: 88, y: 2, gate: 'W', bridge: [[188.6, 76, 197, 76]], path: [[226, 76], [196, 76], [188, 76], [182.6, 57]] });   // Brücke mündet in die Hängebrücke zum Hafen
    } else {   // Ostrand am Ende der Straße: Zufahrt im Westen, Fernstraße nach Osten aus der Karte hinaus
      Object.assign(VZSITE, { x0: 196, x1: 248, z0: 37, z1: 71, gate: 'WE', path: [[226, 59], [248, 59], [262, 59], [300, 59]] });
      VZSITE.y = Math.max(1.5, Math.round(heightAt(222, 54) * 2) / 2);
      ROADS.push({ t: 'dirt', vz: true, p: [[182, 56], [196, 59]] }, { t: 'dirt', vz: true, p: [[248, 59], [280, 59]] });
    }
    PADS.vz = { x0: VZSITE.x0, z0: VZSITE.z0, x1: VZSITE.x1, z1: VZSITE.z1, y: VZSITE.y };
    if (THEME !== 'atoll' && THEME !== 'terra' && THEME !== 'paris') { const f = [VZSITE.x0, VZSITE.z0, VZSITE.x1, VZSITE.z1, VZSITE.y, THEME === 'mexiko' ? 5 : 8]; f.vz = true; FLATS.push(f); }
  }
}
/** Versandzentrum: Gelände je Karte (wird in setTheme gesetzt) */
export const VZSITE = { x0: 196, x1: 248, z0: 37, z1: 71, y: 2, gate: 'WE', path: [] };
// Frachthafen (nur Atoll): flache Insel in der Südost-Ecke außerhalb des Riffs, Kai im Süden
export const PORT = { x0: 186, z0: 186, x1: 270, z1: 240, y: 2, berth: { x: 233, z: 250 }, berth2: { x: 172, z: 252 } };
export const PORT_ROAD = { t: 'dirt', port: true, p: [[182, 56], [194, 104], [202, 150], [206, 186], [206, 196]] };
export const inPort = (x, z, pad = 0) => x > PORT.x0 - pad && x < PORT.x1 + pad && z > PORT.z0 - pad && z < PORT.z1 + pad;
const portDist = (x, z) => { const ex = Math.max(PORT.x0 - x, 0, x - PORT.x1), ez = Math.max(PORT.z0 - z, 0, z - PORT.z1); return ex || ez ? Math.hypot(ex, ez) : -Math.min(x - PORT.x0, PORT.x1 - x, z - PORT.z0, PORT.z1 - z); };
// Farbpaletten der späteren Welten (überschreiben die Grundfarben C)
const PALETTES = {
  lagune: { grass: 0x5f8f3a, redGrass: 0x6a7f3a, olive: 0x4a7a3a, field: [0x3f8a2e, 0x47902f, 0x4f9a34, 0x579f38, 0x5fa83c], redSoil: 0x5a4a34, plaza: 0xd8d0c0,
    sand: [0xf0e6c8, 0xece0c0], coastSand: 0xd8c8a0, dirt: [0x8a7a5a, 0x827252], mud: 0x5a5038, ocean: 0x2a8a8a, shallow: 0x5ac8b8, river: 0x4a8a6a,
    adobe: [0xf2d8c8, 0xc8e0e8, 0xf0e8c0, 0xe8c8d8, 0xd0e8d0, 0xf4f0e8] },
  russland: { grass: 0xe6ecf0, redGrass: 0xd4dee6, olive: 0x4a5a4e, field: [0xdfe6ec, 0xd8e0e6, 0xe4eaee, 0xd2dae2, 0xe8eef2], redSoil: 0x5a4a3a, plaza: 0xb8b4ac,
    sand: [0xd8d4c8, 0xd0ccc0], coastSand: 0xb8b4a8, dirt: [0x7a6a5a, 0x726252], mud: 0x5a4a3a, ocean: 0x2a5a7a, shallow: 0x5a8aa0, river: 0x4a7a90,
    adobe: [0x8a5a3a, 0x7a4a2e, 0x9a6a44, 0x6a3e26, 0xa87a50, 0x8a6a4a] },
  atoll: { grass: 0x5cc24a, redGrass: 0x6ab84a, olive: 0x3a9a40, field: [0x48b034, 0x50b838, 0x58be3c, 0x60c440, 0x68ca44], redSoil: 0x8a5a38, plaza: 0xe8dcc0,
    sand: [0xfaf3dc, 0xf4ecd0], coastSand: 0xeee2c0, dirt: [0xd8c8a0, 0xd0c098], mud: 0xc8b088, ocean: 0x0f7fb8, shallow: 0x3fe0d0, river: 0x3fe0d0,
    adobe: [0xf28c8c, 0x8cd2e8, 0xf6d860, 0x9ce0a8, 0xf4b07a, 0xffffff] },
  dschungel: { grass: 0x2f8a2e, redGrass: 0x3a7a2a, olive: 0x1f6a26, field: [0x3a9a2a, 0x42a02e, 0x4aa632, 0x36922a, 0x52aa36], redSoil: 0x5a3a22, plaza: 0xb8a47a,
    sand: [0xc8a878, 0xc0a070], coastSand: 0xa88a5a, dirt: [0x8a5a34, 0x82542f], mud: 0x6a4428, ocean: 0x3a6a5a, shallow: 0x8a7a4a, river: 0x8a6a3a,
    adobe: [0xc89a68, 0xa8d0a0, 0xe8c070, 0x88b8c8, 0xd88a6a, 0xe8dcc0] },
  mexiko: { grass: 0x9a9a5a, redGrass: 0xb77b4c, olive: 0x84934a, field: [0x5a8a3a, 0x62923e, 0x6a9a42, 0x5a823a, 0x72a046], redSoil: 0x6a4428, plaza: 0xd8bc8a,
    sand: [0xead6a4, 0xe6d09c], coastSand: 0xd8bc8a, dirt: [0x48494b, 0x4c4d4f], mud: 0x48494b, ocean: 0x218fa7, shallow: 0x43b9bd, river: 0x3a9aa0,
    adobe: [0xd8bc8a, 0xe7dfca, 0xe3bd63, 0x58a99e, 0xd68b80, 0x6595b6, 0xc46b45, 0xb65c3e] },
  terra: { grass: 0x8fa858, redGrass: 0x9a8a5a, olive: 0x7a9a4a, field: [0x5f9a3a, 0x679f3e, 0x6fa642, 0x77ab46, 0x7fb24a], redSoil: 0x8a5a38, plaza: 0xcfc0a0,
    sand: [0xecd9a8, 0xe6d2a0], coastSand: 0xcab98a, dirt: [0xa87a52, 0xa0744c], mud: 0x8a6a48, ocean: 0x2a8fa8, shallow: 0x58c0c4, river: 0x4fa0b0,
    adobe: [0xd8bc8a, 0xe7dfca, 0xe3cfa0, 0xc8a878, 0xefe4cc, 0xd8c8a8] },
  paris: { grass: 0x6f9a4a, redGrass: 0x7a8a5a, olive: 0x5a7a46, field: [0x5f9a3a, 0x679f3e, 0x6fa642, 0x5a903a, 0x72a046], redSoil: 0x5a4030, plaza: 0xc8bfae,
    sand: [0xd8cdb6, 0xd0c5ae], coastSand: 0xc8bca4, dirt: [0x45474b, 0x484a4e], mud: 0x8e8578, ocean: 0x4a7a86, shallow: 0x5a8a94, river: 0x56828c,
    adobe: [0xe9dfc8, 0xe3d6bb, 0xeee6d2, 0xd9ccb0, 0xe6dcc4, 0xf0e8d6],
    // Stadtfarben aus San Delgado in Pariser Stein, Zink und Schiefer umfärben
    extra: { 0xd68b80: 0xe6dac0, 0xe3bd63: 0xeadfc6, 0x58a99e: 0xd9ccb0, 0x6595b6: 0xe0d4ba, 0xc46b45: 0xb9ad98, 0xb65c3e: 0xcfc2a8, 0xa84e34: 0xcbbda2, 0x9e5236: 0xc4b69a,
      0xd8bc8a: 0xe3d7bd, 0xe7dfca: 0xeee6d4, 0xf2ead8: 0xf1eadb, 0x99978c: 0x8f949a, 0xc0392b: 0x2f4a6a, 0x9a6ad8: 0x5a8a3e } },   // Jacaranda → Linde
  thai: { grass: 0x8baa54, redGrass: 0x8baa54, olive: 0x638c42, field: [0x7fa64e, 0x86ac52, 0x79a04a, 0x8cb258, 0x74a04a], redSoil: 0x7a5534, plaza: 0xd8c8a4,
    sand: [0xe1d2af, 0xe1d2af], coastSand: 0xd2c29c, dirt: [0xb08d64, 0xb08d64], mud: 0xa58460, ocean: 0x468f82, shallow: 0x7bc6ae, river: 0x7bc6ae,
    adobe: [0xeee4cc, 0xe8dcc0, 0xd8c8a4, 0xf2ead6, 0xe4d6b8, 0xf6f0e0] },
  // Porto Vesta (Neapel-Stil): trockenes Mittelmeer-Grün, dunkler Lavastein auf den Wegen, Pastellfassaden
  napoli: { grass: 0x8fa04e, redGrass: 0x9a9658, olive: 0x5f7a3a, field: [0x5f8f36, 0x67963a, 0x6f9c3e, 0x5a8834, 0x77a242], redSoil: 0x8a5234, plaza: 0xd6c6a2,
    sand: [0xd9c6a0, 0xd2be98], coastSand: 0x9a8f80, dirt: [0x6c6762, 0x66615c], mud: 0x8a7e6a, ocean: 0x1d6ea6, shallow: 0x3aa6c4, river: 0x4a9ab0,
    adobe: [0xe8b85a, 0xd9785a, 0xf0d9a8, 0xe9a3a0, 0xc8604a, 0xf2e2b8, 0xe6c26e, 0xb9c69a, 0xd98a5c, 0xefc9a2, 0xc87a52, 0xf4ead0, 0xe0a070] },
  tropen: { grass: 0x4ab83a, redGrass: 0x5aa83a, olive: 0x2a8a3a, field: [0x3faa2e, 0x47b033, 0x4fb836, 0x57bc3a, 0x5fc23e], redSoil: 0x7a4a2a, plaza: 0xe8d8b8,
    sand: [0xf6ecc8, 0xf8f0d0], coastSand: 0xe8d8a8, dirt: [0xa86a3c, 0xa06236], mud: 0x7a5234, ocean: 0x10a0c0, shallow: 0x40e0d0, river: 0x30b0b0,
    adobe: [0xf4e4c4, 0xe8a868, 0x88c8b8, 0xf0d070, 0xe89090, 0xd8e8f0] },
};
/** Lehm- und Sandfarben der Farm-Gebäude in die Hausfarben der Welt umfärben */
const EARTH = [0xcbb184, 0xc2a06a, 0xd4bd90, 0xbd9a62, 0xc8ad7a, 0xd8c59a, 0xe8dcc0, 0xb89a6a, 0xa88a5a, 0xd8ccb0, 0xbd9a62, 0xe6d2a0, 0xd8c8a8];
export function themeColorMap(t) {
  const P = PALETTES[t]; if (!P) return null;
  const m = {}; EARTH.forEach((c, i) => { m[c] = P.adobe[i % P.adobe.length]; });
  if (P.extra) Object.assign(m, P.extra);
  return m;
}
/** Farbe der Weite hinter dem Kartenrand und Himmel je Welt */
export const THEME_SKY = { napoli: 0x9ccbe8, paris: 0xb4d2e6, terra: 0xa4d6ee, gruen: 0x9fd4ec, wueste: 0xc4dde8, lagune: 0xa8dcf0, russland: 0xc8d4e0, tropen: 0x8ad8f8, atoll: 0x7fd0f8, dschungel: 0xa8cab8, mexiko: 0x9fd4ec, thai: 0xa6dcef };
export const THEME_FAR = { napoli: 0x6f7f5a, paris: 0x9aa0a4, terra: 0x8a9a6a, gruen: 0x7da84a, wueste: 0xd8b880, lagune: 0x5f8f3a, russland: 0xe6ecf0, tropen: 0x3a9a3a, atoll: 0x0f7fb8, dschungel: 0x1f5a26, mexiko: 0xb88a5a, thai: 0x468f82 };
export const TILE = 2;            // Meter pro Bodenkachel
export let N = 280;               // Kacheln je Seite → 560 m (Terra Grande: 560 → 1.120 m)
export let HALF = (N * TILE) / 2;
/** Kartenmitte (Terra Grande liegt verschoben, damit die Farm an ihrer gewohnten Stelle bleibt) */
export let CX = 0, CZ = 0;

// ---------- Rauschen ----------
function hash(i, j) { let h = (i * 374761393 + j * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const sm = (t) => t * t * (3 - 2 * t);
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = sm(x - i), fz = sm(z - j);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return (a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz) * 2 - 1;
}
export function fbm(x, z, o = 3) { let s = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { s += a * noise(x * f + k * 17.3, z * f - k * 9.1); f *= 2; a *= 0.5; } return s; }
export const rnd = (x, z) => hash(Math.floor(x * 7.31), Math.floor(z * 3.17));
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return sm(t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- Großformen ----------
const coastBase = (x) => 118 + 10 * Math.sin(x / 45) + 6 * Math.sin(x / 19 + 1) - 22 * Math.exp(-(((x - 100) / 28) ** 2));
export const coastZ = (x) => (THEME === 'napoli' ? NP.napCoast(x, coastBase(x)) : coastBase(x));
export const riverX = (z) => 12 + 18 * Math.sin(z / 60) + 7 * Math.sin(z / 23 + 0.5);
export const riverHalf = (z) => (3.6 + Math.max(0, z + 60) / 180 * 2.6) * (THEME === 'dschungel' ? 2.8 : 1);   // Dschungel: breiter Amazonas

// Plantage (Spieler): 8 Parzellen in zwei Spalten, Hof im Osten
import { LAND, LAND_ORDER, PLOTS, RES, CLUB, ALL_RECTS, HAC, RAIL, GARDEN, MEGA_LANDS } from '../sim/data.js';
import { TERRA_OFF, terraInit, terraHeight, terraWater, terraColor, terraRoadAt, terraRailAt } from './terra.js';
import * as NP from './napoli.js';
import { parisHeight, parisWater, parisColor, parisRoadAt, PARIS_ROOF, PY as PARIS_Y, CONCERT, HOF_FIELDS, PARIS_PLOTS } from './paris.js';
/** Dachhöhen der Feld-Häuser in San Delgado (Meter über Boden: 1–3 Stockwerke) */
export const ROOF_H = [6.5, 4, 9, 6.5, 4, 6.5, 9, 4];
export const FARM = { x0: -155, z0: -56, x1: -30, z1: 28, gate: { x: -30, z: -4 } };
export const inRegion = (x, z, r, pad = 0) => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad;
/** Liegt der Punkt auf Hof oder einem (kaufbaren) Landstück? */
export const inParcel = (x, z, pad = 0) => LAND_ORDER.some((k) => inRegion(x, z, LAND[k].region, pad));
export const FIELD_RECTS = LAND.hof.rects;
/** Bauplätze außerhalb der Mauer: Technik (Brunnen, Solar) im Norden, Fuhrpark östlich vom Tor */
export const PADS = { technik: { x0: -150, z0: -98, x1: -88, z1: -58, y: 3.5 }, fuhrpark: { x0: -31, z0: -58, x1: -14, z1: -31, y: 2.0 }, piste: { x0: -268, z0: -66, x1: -180, z1: -34, y: 2.5 } };
PADS.club = { x0: CLUB.x0, z0: CLUB.z0, x1: CLUB.x1, z1: CLUB.z1, y: CLUB.y };
PADS.bucht = { x0: -244, z0: 104, x1: -206, z1: 131, y: 1.5 };   // nur frei halten, nicht eingeebnet
PADS.residenz = { x0: RES.x0, z0: RES.z0, x1: RES.x1, z1: RES.z1, y: RES.y };
for (const [k, p] of Object.entries(PLOTS)) PADS[`plot_${k}`] = { x0: p.x - p.w / 2, z0: p.z - p.d / 2, x1: p.x + p.w / 2, z1: p.z + p.d / 2, y: p.y };
export const inPad = (x, z, pad = 0) => Object.values(PADS).some((r) => inRegion(x, z, r, pad));
/** Abstand zum nächsten Straßenstück eines Außengeländes (auch vor dem Kauf frei gehalten) */
export const nearPlotRoad = (x, z, r = 3) => Object.values(PLOTS).some((p) => [...p.road, [p.x, p.z]].some((a, i, L) => i < L.length - 1 && segDist(x, z, a[0], a[1], L[i + 1][0], L[i + 1][1]) < r));

export const PLACES = {
  plantage: { name: 'Deine Plantage', x: -66, z: -8 },
  taziri: { name: 'Dorf Taziri', x: 46, z: -26 },
  hafen: { name: 'Hafen Marsa', x: 100, z: 84 },
  oliven: { name: 'Olivenhaine', x: 112, z: -108 },
  driss: { name: 'Gut El Mansouri', x: -122, z: -122 },
  strand: { name: 'Strand', x: 40, z: 106 },
};

// Flache Bauplätze: [x0, z0, x1, z1, Höhe]
const FLATS = [
  [FARM.x0 - 4, FARM.z0 - 4, FARM.x1 + 2, FARM.z1 + 4, 2.0],
  [18, -56, 78, 4, 1.5],          // Dorf
  [62, 50, 140, 98, 0.5],         // Hafenort
  [-146, -148, -96, -96, 5.5],    // Gut El Mansouri
  [92, -126, 128, -92, 4],        // Gehöft am Olivenhain
  [-30, 2, 14, 38, 2.0, 6],        // Flussufer
  [-209, -30, -155, 28, 2.0, 10],  // Westebene
  [-118, 28, -50, 74, 2.0, 10],    // Südwiese
  [-66, -76, -30, -56, 3.0, 1.5],  // Bergterrassen (Stufen)
  [-66, -92, -30, -76, 4.5, 1.5],
  [-66, -112, -30, -92, 6.0, 4],
  [-150, -98, -88, -58, 3.5, 6],   // Technik-Platz (Brunnen, Solarfeld)
  [-31, -58, -14, -31, 2.0, 3],    // Fuhrpark
  [-268, -66, -180, -34, 2.5, 10], // Landepiste
  [RES.x0, RES.z0, RES.x1, RES.z1, RES.y, 10],     // Residenz
  [CLUB.x0, CLUB.z0, CLUB.x1, CLUB.z1, CLUB.y, 6], // Nachtclub
  ...Object.values(PLOTS).map((p) => [p.x - p.w / 2, p.z - p.d / 2, p.x + p.w / 2, p.z + p.d / 2, p.y, 12]),
];

// Porto Vesta: Hafenort auf Kaihöhe, Dorf und Gehöft ohne weichen Rand (sonst Rampen in den Terrassen)
Object.assign(FLATS[1], { nap: 1.5, napFe: 1 }); Object.assign(FLATS[2], { nap: 1.5, napFe: 2 }); Object.assign(FLATS[4], { nap: 'lvl', napFe: 1 });
// Straßen: Punkte in Metern, Typ dirt (rot) oder mud (Lehm)
export const ROADS = [
  { t: 'dirt', p: [[-30, -4], [-14, -6], [2, -8], [16, -10], [28, -18], [38, -24]] },
  { t: 'dirt', p: [[56, -18], [66, -4], [74, 18], [80, 40], [90, 60], [100, 70]] },
  { t: 'dirt', p: [[52, -38], [64, -60], [84, -84], [104, -100]] },
  { t: 'dirt', p: [[100, 70], [130, 64], [160, 58], [182, 56]] },
  { t: 'dirt', p: [[34, -36], [30, -80], [26, -130], [24, -182]] },
  { t: 'mud', p: [[-72, -56], [-84, -82], [-104, -104], [-118, -116]] },
  { t: 'mud', p: [[-182, 94], [-130, 97], [-70, 99], [-20, 101], [8, 100], [36, 96], [62, 88], [84, 76], [100, 70]] },
  { t: 'mud', p: [[-44, 36], [-42, 64], [-40, 98]] },
  { t: 'dirt', p: [[34, -36], [30, -30], [38, -24], [35, -16], [40, -15], [52, -15], [56, -18]] },   // Ring um den Marktplatz (die Stände bleiben frei), verbindet alle Dorfstraßen
  { t: 'dirt', p: [[-22, -30], [-22, -12], [-28, -5], [-30, -4]] },   // Zufahrt vom Fuhrpark zum Hoftor
];

function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
  const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l)) : 0;
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
export function roadAt(x, z) {
  if (THEME === 'paris') return parisRoadAt(x, z) ? 'dirt' : null;
  if (THEME === 'terra') { const t = terraRoadAt(x, z); if (t) return t === 'side' ? 'mud' : 'dirt'; }
  for (const r of ROADS) if (!r.off) for (let k = 0; k < r.p.length - 1; k++) {
    if (segDist(x, z, r.p[k][0], r.p[k][1], r.p[k + 1][0], r.p[k + 1][1]) < 2.4) return r.t;
  }
  return null;
}

// ---------- Welt 6 Karibik-Atoll: jeder Ort wird eine Insel, dazwischen Lagune, außen ein Riff-Ring ----------
export const ATOLL = { x: -20, z: 0, r: 248 };
let ISL = null;
function islandsList() {
  if (ISL) return ISL;
  const L = [], add = (x0, z0, x1, z1, m) => L.push([x0, z0, x1, z1, m]);
  add(FARM.x0, FARM.z0, FARM.x1, FARM.z1, 9);
  for (const f of FLATS) add(f[0], f[1], f[2], f[3], 6);
  for (const p of Object.values(PADS)) add(p.x0, p.z0, p.x1, p.z1, 6);
  for (const g of GREEN_FIELDS) add(g.x - g.w / 2, g.z - g.d / 2, g.x + g.w / 2, g.z + g.d / 2, 5);
  for (const g of OLIVE_GROVES) add(g.x - g.w / 2, g.z - g.d / 2, g.x + g.w / 2, g.z + g.d / 2, 4);
  add(46, -26, 46, -26, 40); add(100, 74, 100, 74, 30);                      // Dorf und Hafenort
  for (const r of ROADS) for (const p of [r.p[0], r.p[r.p.length - 1]]) add(p[0], p[1], p[0], p[1], 9);   // Inselchen an jedem Straßenende
  return (ISL = L);
}
/** Abstand zur nächsten Insel-Kante (negativ = an Land) */
export function islandDist(x, z) {
  if (THEME === 'thai') return thaiDist(x, z);
  let d = 1e9;
  for (const [x0, z0, x1, z1, m] of islandsList()) {
    const ex = Math.max(x0 - x, 0, x - x1), ez = Math.max(z0 - z, 0, z - z1); if (ex > 80 || ez > 80) continue;
    d = Math.min(d, (ex || ez ? Math.hypot(ex, ez) : -Math.min(x - x0, x1 - x, z - z0, z1 - z)) - m);   // innen: Abstand zur Kante (negativ)
  }
  d += fbm(x / 16, z / 16, 2) * 5;
  const rr = Math.hypot(x - ATOLL.x, z - ATOLL.z), ring = Math.abs(rr - ATOLL.r) - 7 + Math.max(0, fbm(x / 26, z / 26, 2)) * 26;
  const islet = (0.4 - fbm(x / 22 + 40, z / 22 - 30, 2)) * 60;              // kleine Sandinseln in der Lagune
  const v = Math.min(d, ring, rr < ATOLL.r - 30 ? islet : 99, portDist(x, z) + 0.01);
  // Schmuggel-Bucht: Fahrrinne nach Süden durch das Riff frei halten (Steg und Boote liegen im Wasser)
  if (x > -250 && x < -200 && z > 128) return Math.max(v, 4 + Math.min(10, (z - 128) * 0.6));
  return v;
}
export function waterAt(x, z) {
  if (THEME === 'terra') return terraWater(x, z);
  if (THEME === 'paris') return parisWater(x, z);
  if (THEME === 'thai') { const d = thaiDist(x, z); return d < 0 ? null : d > 26 ? 'meer' : 'flach'; }
  if (THEME === 'atoll') {
    const d = islandDist(x, z); if (d < 0) return null;
    return Math.hypot(x - ATOLL.x, z - ATOLL.z) > ATOLL.r + 10 ? 'meer' : d > 34 ? 'meer' : 'flach';
  }
  if (THEME === 'napoli' && (NP.inQuay(x, z) || NP.inDiga(x, z) || NP.isleDist(x, z) < 0)) return null;
  const d = coastZ(x) - z;
  if (d < 0) return d > (THEME === 'napoli' && x > 16 ? -3 : -16) ? 'flach' : 'meer';
  if (Math.abs(x - riverX(z)) < riverHalf(z) && z > -186) return 'fluss';
  return null;
}

/** Geländehöhe (Oberkante Boden) in Metern, auf 0,5 m gerastert */
/** Grundhöhe einer Stadtzelle (Blockmitte), ohne Terrassen – für ebene Blöcke */
function natCityH(x, z) {
  let h = 1.4 + 2.0 * fbm(x / 70, z / 70, 3) + Math.max(0, -z - 30) / 150 * 10;
  h += 4 * Math.exp(-((x + 160) ** 2 + (z - 10) ** 2) / (2 * 28 * 28)) + 3 * Math.exp(-((x - 150) ** 2 + (z + 20) ** 2) / (2 * 26 * 26));
  for (const [px, pz, ph, pr] of [[-150, -235, 16, 42], [-30, -255, 20, 50], [110, -230, 14, 40], [230, -180, 10, 36], [-240, -150, 11, 38]]) h += ph * Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / (2 * pr * pr));
  h = 1.5 + (h - 1.4) * 0.8; if (z < -40 && x > -40 && x < 170) h += Math.min(6, (-40 - z) / 140 * 6);
  h = lerp(0.5, h, smooth(4, 48, coastZ(x) - z));
  return Math.max(1, h);
}
/** Höhe einer Straße an einem Punkt: gemitteltes Gelände entlang der Straße (gemeinsam für Gelände und Fahrzeuge) */
const RG = { cache: new Map() };
export function roadGrade(x, z) {
  if (THEME === 'terra' || THEME === 'paris') return null;
  let best = null;
  for (const r of ROADS) for (let k = 0; k < r.p.length - 1; k++) {
    const [ax, az] = r.p[k], [bx, bz] = r.p[k + 1]; if (Math.min(ax, bx) - 6 > x || Math.max(ax, bx) + 6 < x || Math.min(az, bz) - 6 > z || Math.max(az, bz) + 6 < z) continue;
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < 5 && (!best || d < best.d)) best = { d, px: ax + dx * t, pz: az + dz * t, ux: dx / l, uz: dz / l };
  }
  if (!best) return null;
  const key = `${Math.round(best.px * 2)}:${Math.round(best.pz * 2)}`; let y = RG.cache.get(key);
  if (y === undefined) {
    let a = 0, w = 0;
    for (const k of [-12, -8, -4, 0, 4, 8, 12]) { const sx = best.px + best.ux * k, sz = best.pz + best.uz * k; if (waterAt(sx, sz)) continue; const wk = 1 / (1 + Math.abs(k) / 6); a += rawHeightAt(sx, sz) * wk; w += wk; }
    y = w ? a / w : null; RG.cache.set(key, y);
  }
  return y == null ? null : { d: best.d, y };
}
export function heightAt(x, z) {
  const h = rawHeightAt(x, z); if (THEME === 'terra' || THEME === 'paris' || THEME === 'atoll' && inPort(x, z, 0.01)) return h;
  if (THEME === 'mexiko' && Math.abs(z - CITY.hwZ) < CITY.hwW / 2 + 1) return h;
  const g = roadGrade(x, z); if (!g) return h;
  return Math.max(0.5, Math.round(lerp(g.y, h, smooth(2.6, 5, g.d)) * 2) / 2);
}
function rawHeightAt(x, z) {
  if (THEME === 'terra') return terraHeight(x, z);
  if (THEME === 'paris') return parisHeight(x, z, PADS.technik);
  if (THEME === 'thai') return thaiHeight(x, z);
  if (THEME === 'atoll') {
    const d = islandDist(x, z);
    let h = lerp(0.6, 1.6 + 1.2 * Math.max(0, fbm(x / 40, z / 40, 2)), smooth(0, 12, -d));
    for (const [x0, z0, x1, z1, fh, fe = 14] of FLATS) { const ex = Math.max(x0 - x, 0, x - x1), ez = Math.max(z0 - z, 0, z - z1); const w = 1 - smooth(0, fe, Math.hypot(ex, ez)); if (w > 0) h = lerp(h, fh, w); }
    if (inPort(x, z, 0.01)) return PORT.y;
    return Number.isFinite(h) ? Math.max(0.5, Math.round(h * 2) / 2) : 0.5;
  }
  if (THEME === 'napoli') { const q = NP.QUAYS.find((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1); if (q) return q.y; if (NP.inDiga(x, z)) return NP.DIGA.y;
    const di = NP.isleDist(x, z); if (di < 0) return Math.round((2 + Math.min(6, -di * 0.45) + Math.max(0, fbm(x / 6, z / 6)) * 2) * 2) / 2; }
  let h = 1.4 + 2.0 * fbm(x / 70, z / 70, 3);
  h += Math.max(0, -z - 30) / 150 * 10;
  h += 4 * Math.exp(-((x + 160) ** 2 + (z - 10) ** 2) / (2 * 28 * 28));
  h += 3 * Math.exp(-((x - 150) ** 2 + (z + 20) ** 2) / (2 * 26 * 26));
  // Rif-Gebirge im Norden: einzelne Gipfel hinter den Hügeln
  if (THEME !== 'dschungel') for (const [px, pz, ph, pr] of [[-150, -235, 16, 42], [-30, -255, 20, 50], [110, -230, 14, 40], [230, -180, 10, 36], [-240, -150, 11, 38]]) h += ph * Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / (2 * pr * pr));
  h += 4 * Math.max(0, fbm(x / 34, z / 34, 2)) * Math.min(1, Math.max(0, -z - 150) / 60);
  if (THEME === 'lagune') h = 1.2 + (h - 1.2) * 0.45;
  if (THEME === 'tropen') h += 26 * Math.exp(-((x + 30) ** 2 + (z + 235) ** 2) / (2 * 34 * 34));
  if (THEME === 'napoli') h += napoliRelief(x, z);
  // Wüste: Dünen abseits von Fluss und Küste
  if (THEME === 'wueste') { const dr = Math.abs(x - riverX(z)) - riverHalf(z), dc = coastZ(x) - z; const w = smooth(14, 40, dr) * smooth(25, 60, dc); h += w * (1.6 * Math.abs(Math.sin(x / 13 + fbm(x / 40, z / 40) * 3)) + 1.2 * Math.max(0, fbm(x / 28, z / 28, 2))); }
  // Dschungel: flacher Regenwald, im Norden ein Tafelberg, von dem der Fluss als Wasserfall stürzt
  if (THEME === 'dschungel') { h = 1.4 + (h - 1.4) * 0.35 + 1.2 * Math.max(0, fbm(x / 22, z / 22, 2)); const tep = tepuiMask(x, z); if (tep > 0) h = lerp(h, TEPUI.y, tep); const ex = Math.max(CANOPY.x0 - x, 0, x - CANOPY.x1), ez = Math.max(CANOPY.z0 - z, 0, z - CANOPY.z1); if (z > -189) h = lerp(h, CANOPY.y, 1 - smooth(0, 8, Math.hypot(ex, ez))); }
  // San Delgado: Stadtblöcke als ebene Terrassen, Straßen folgen dem Hang; Autobahn auf eigener Trasse
  if (THEME === 'mexiko') {
    h = 1.5 + (h - 1.4) * 0.8;
    if (z < -40 && x > -40 && x < 170) h += Math.min(6, (-40 - z) / 140 * 6);        // Hangviertel steiler
    if (x < -150 && z < -100) h += 4 * Math.max(0, fbm(x / 30, z / 30, 2));              // Felsen am Stadtrand
    if (onHighway(x, z) && h < hwY(x) + 14) h = hwY(x);
    else if (z < CITY.hwZ - CITY.hwW / 2 && z > -226) { const e = HW_EXITS.find((q) => x > q.x0 - 1 && x < q.x1 + 1 && z > q.z - 1.5); if (e) h = hwY(x) + (e.y - hwY(x)) * Math.min(1, (CITY.hwZ - CITY.hwW / 2 - z) / (CITY.hwZ - CITY.hwW / 2 - e.z)); }   // Rampe der Ausfahrt
    if (x > 109 && x < 122.5 && Math.abs(z + 226.5) < 2.6) h = 12.5 + (28.5 - 12.5) * Math.min(1, Math.max(0, (122 - x) / (122 - 110.2)));   // Treppe zur Bergstation
    else if (Math.abs(z - CITY.hwZ) < CITY.hwW / 2 + 6) h = lerp(h, hwY(x), 1 - smooth(CITY.hwW / 2, CITY.hwW / 2 + 6, Math.abs(z - CITY.hwZ)));
    else if (isCity(x, z)) { const c = cityCell(x, z); if (!c.street) { const hc = natCityH(c.cx, c.cz); h = hc; } }
  }
  // San Delgado: an beiden Kartenenden verschwindet die Autobahn in einem Tunnelberg
  const hwEnd = THEME === 'mexiko' && Math.abs(z - CITY.hwZ) < 40 && Math.abs(x) > HALF - 44;
  if (THEME === 'mexiko' && Math.abs(z - CITY.hwZ) < 36) { const m = smooth(HALF - 30, HALF - 20, Math.abs(x)) * (1 - smooth(24, 36, Math.abs(z - CITY.hwZ))); if (m > 0) h = Math.max(h, lerp(h, hwY(x) + 16, m)); }
  // Zum Kartenrand hin sanft auslaufen
  const edge = Math.max(Math.abs(x), Math.abs(z)) - (HALF - 40);
  if (edge > 0 && !hwEnd && !(THEME === 'dschungel' && tepuiMask(x, z) > 0.5)) h = lerp(h, 1.5, Math.min(1, edge / 36));
  const d = coastZ(x) - z;
  h = lerp(0.5, h, smooth(4, 48, d));
  // Porto Vesta: Altstadt-Ebene und Terrassen am Hang ersetzen das Gelände östlich vom Fluss
  if (THEME === 'napoli') {
    const m = NP.cityMask(x, z, riverX(z) + riverHalf(z)); if (m > 0) h = lerp(h, NP.cityLevel(x, z), m);
    const v = NP.vorMask(x, z); if (v > 0 && m < 0.5) h = lerp(h, Math.round(h / NP.VOR_STEP) * NP.VOR_STEP + 0.01, v);   // Vorstadt-Absätze
  }
  const dr = Math.abs(x - riverX(z));
  if (!(THEME === 'dschungel' && z < -188)) h = lerp(0.5, h, smooth(riverHalf(z) + 1, riverHalf(z) + 14, dr));
  if (THEME === 'napoli') for (const [vx, vz, vy] of NP.VILLEN) { const ex = Math.max(Math.abs(x - vx) - 13, 0), ez = Math.max(Math.abs(z - vz - 3) - 16, 0), w = 1 - smooth(0, 9, Math.hypot(ex, ez)); if (w > 0) h = lerp(h, vy, w); }   // Porto Vesta: Villengrundstücke
  for (const f of FLATS) {
    const [x0, z0, x1, z1] = f; let [, , , , fh, fe = 14] = f;
    if (THEME === 'napoli' && f.nap != null) { fh = f.nap === 'lvl' ? NP.cityLevel((x0 + x1) / 2, (z0 + z1) / 2) : f.nap; fe = f.napFe ?? fe; }
    const ex = Math.max(x0 - x, 0, x - x1), ez = Math.max(z0 - z, 0, z - z1);
    const w = 1 - smooth(0, fe, Math.hypot(ex, ez));
    if (w > 0) h = lerp(h, fh, w);
  }
  // Autobahn-Fahrbahn knapp unter der Fahrbahnhöhe (die glatte Fahrbahn liegt darüber); Täler und Berge bleiben (Brücke/Tunnel)
  if (THEME === 'mexiko' && Math.abs(z - CITY.hwZ) < CITY.hwW / 2 && h > hwY(x) - 1.5 && h < hwY(x) + 12) return Math.floor(hwY(x) * 2) / 2;
  return Math.max(0.5, Math.round(h * 2) / 2);
}

// ---------- Welt 12 Porto Vesta: Vulkan Monte Vesta im Nordosten, steilere Hänge hinter der Stadt ----------
export const VESTA = { x: 175, z: -205, r: 95, h: 52, crater: 16 };
/** Lage zum Vulkan: ash = 0 (Fuß) … 1 (Gipfel), crater = im Krater */
export function volcanoInfo(x, z) { const d = Math.hypot(x - VESTA.x, z - VESTA.z), q = Math.max(0, 1 - d / VESTA.r); return { d, ash: Math.min(1, q * 1.4), crater: d < VESTA.crater }; }
function napoliRelief(x, z) {
  const v = volcanoInfo(x, z), q = Math.min(1, Math.max(0, 1 - v.d / VESTA.r) / (1 - (VESTA.crater + 4) / VESTA.r));
  let h = VESTA.h * (q ** 1.6) * (1 + 0.06 * fbm(x / 14, z / 14, 2));   // Kegel mit leichten Rinnen, oben flacher Rand
  h -= 14 * (1 - smooth(VESTA.crater - 6, VESTA.crater + 3, v.d));   // Krater
  h += 3.5 * Math.max(0, fbm(x / 40 + 3, z / 40 - 5, 2)) * smooth(-40, -140, z);   // hügeliges Hinterland
  return h;
}

// ---------- Welt 8 San Delgado: Stadt im Raster, Viertel, Autobahn ----------
export const CITY = { S: 32, SW: 7, ox: 6, oz: 2, hwZ: -206, hwW: 14 };
/** Viertel an einem Punkt: zentrum, kueste, hang, industrie, berg, wohnen oder rand (Natur) */
export function district(x, z) {
  const dc = coastZ(x) - z;
  if (dc < 0) return 'meer';
  if (Math.abs(z - CITY.hwZ) < CITY.hwW / 2 + 8 || z < CITY.hwZ - 4 || x > 238 || x < -232 || (x < -150 && z < -100)) return 'rand';
  if (dc < 42) return 'kueste';
  if (Math.hypot(x - 46, z + 26) < 64) return 'zentrum';
  if (x > 148 && z > -96) return 'industrie';
  if (z < -96 && x < -24) return 'berg';
  if (z < -48) return 'hang';
  return 'wohnen';
}
/** Rasterzelle: Index, Mitte, Lage im Block. street = Fahrbahn, side = Gehweg */
export function cityCell(x, z) {
  const { S, SW, ox, oz } = CITY;
  const wob = THEME === 'mexiko' && z < -48 && x > -24 ? fbm(x / 60 + 7, z / 60, 2) * 5 : 0;   // Hangviertel: leicht gewundene Gassen
  const gx = x - ox + wob, gz = z - oz - wob * 0.6, i = Math.floor(gx / S), j = Math.floor(gz / S), u = gx - i * S, v = gz - j * S;
  const D = district(i * S + ox + S / 2, j * S + oz + S / 2);
  // Industrie und Bergviertel: jede zweite Querstraße fällt weg (große Höfe, große Grundstücke)
  const skipX = (D === 'industrie' || D === 'berg') && (i & 1), skipZ = (D === 'industrie' || D === 'berg') && (j & 1);
  const sw = D === 'hang' ? SW - 2.5 : SW;
  const onX = u < sw && !skipX, onZ = v < sw && !skipZ;
  const street = onX || onZ, edge = Math.min(onX ? Math.min(u, sw - u) : 99, onZ ? Math.min(v, sw - v) : 99);
  return { i, j, u, v, D, street, side: street && edge < 1.3, cx: i * S + ox + S / 2 + sw / 2, cz: j * S + oz + S / 2 + sw / 2, sw };
}
const hwY = (x) => 11 + 2.5 * Math.sin(x / 90) + 1.5 * Math.sin(x / 37 + 1);
export const highwayY = hwY;
/** Ausfahrten von der Autobahn nach Norden (San Delgado): Lücke in der Leitplanke + Rampe bis zur Fläche */
export const HW_EXITS = [
  { x0: 226, x1: 236, z: -216.5, y: 12.5 },    // Güterbahnhof Einfahrt (Osten)
  { x0: 138, x1: 148, z: -216.5, y: 12.5 },    // Güterbahnhof Ausfahrt (Westen)
  { x0: -230, x1: -218, z: -222, y: 10.5 },    // Versandzentrum
];
export const atExit = (x) => HW_EXITS.some((e) => x > e.x0 - 1 && x < e.x1 + 1);
export const onHighway = (x, z) => THEME === 'mexiko' && Math.abs(z - CITY.hwZ) < CITY.hwW / 2 && Math.abs(x) < HALF;
/** Ist hier Stadtfläche (Straße oder Block)? */
export function isCity(x, z) {
  if (THEME !== 'mexiko') return false;
  const D = district(x, z); return D !== 'rand' && D !== 'meer';
}

/** Baumhausimperium (nur Dschungel): Grundstück unter dem Tafelberg, westlich vom Wasserfall; Seilbahn-Station oben auf dem Berg */
export const CANOPY = { x0: -66, x1: -8, z0: -186, z1: -142, y: 2.5, station: { x: -40, z: -206 } };
export const inCanopy = (x, z, pad = 0) => THEME === 'dschungel' && ((x > CANOPY.x0 - pad && x < CANOPY.x1 + pad && z > CANOPY.z0 - pad && z < CANOPY.z1 + pad) || Math.hypot(x - CANOPY.station.x, z - CANOPY.station.z) < 9 + pad);
/** Tafelberg im Dschungel (Norden), Kante direkt am Flussanfang */
export const TEPUI = { x0: -70, x1: 95, z0: -262, z1: -189, y: 20 };
function tepuiMask(x, z) {
  const ex = Math.max(TEPUI.x0 - x, 0, x - TEPUI.x1), ez = Math.max(TEPUI.z0 - z, 0, z - TEPUI.z1);
  const d = Math.hypot(ex, ez) - Math.max(0, fbm(x / 18, z / 18, 2)) * 6;
  return 1 - smooth(0, 3.5, d);
}
export const inRect = (x, z, r, pad = 0) => x > r.x - r.w / 2 - pad && x < r.x + r.w / 2 + pad && z > r.z - r.d / 2 - pad && z < r.z + r.d / 2 + pad;
export const inFarm = (x, z, pad = 0) => x > FARM.x0 - pad && x < FARM.x1 + pad && z > FARM.z0 - pad && z < FARM.z1 + pad;

// Bodenfarben
export const C = {
  adobe: [0xcbb184, 0xc2a06a, 0xd4bd90, 0xbd9a62, 0xc8ad7a, 0xd8c59a],
  dirt: [0xb0683c, 0xa85f36], mud: 0x8a5a34, bridge: 0x8a6440,
  sand: [0xe4d09c, 0xe6d2a0], coastSand: 0xcaa870,
  ocean: 0x1c84a6, shallow: 0x3fb6bf, river: 0x3fa0a8,
  field: [0x3f9a2e, 0x479f33, 0x4fa636, 0x57ab3a, 0x5fb23e], olive: 0x8a9a52, grass: 0x74a442,
  redSoil: 0x8a5a38, redGrass: 0x7a8a46, wood: [0x9a7a58, 0x8a6a44], plaza: 0xc8ad7a,
};

// Grüne Nachbarfelder und Olivenhaine (Rechtecke)
export const GREEN_FIELDS = [
  { x: -150, z: -132, w: 30, d: 22 }, { x: -150, z: -104, w: 30, d: 18 }, { x: -118, z: -150, w: 26, d: 16 },
  { x: 92, z: -32, w: 26, d: 18 }, { x: 118, z: -34, w: 22, d: 18 }, { x: 100, z: 12, w: 28, d: 20 },
  // Weite Felder im Umland
  { x: 200, z: 10, w: 36, d: 24 }, { x: 236, z: 10, w: 28, d: 24 }, { x: 214, z: -50, w: 40, d: 22 },
  { x: 20, z: -170, w: 34, d: 20 },
];
export const OLIVE_GROVES = [{ x: 140, z: -120, w: 50, d: 50 }, { x: 70, z: -128, w: 34, d: 38 }, { x: 150, z: -64, w: 40, d: 30 }, 
  { x: -230, z: -90, w: 40, d: 44 }, { x: 220, z: 70, w: 40, d: 30 }, { x: -200, z: 120, w: 36, d: 26 }];
export const PLAZAS = [{ x: 46, z: -26, w: 22, d: 16 }, { x: 102, z: 82, w: 18, d: 12 }];

const DESERT = { sand: [0xe2c48a, 0xdcbb7e], dune: 0xe8cc94, rock: 0xb8724a, rock2: 0xa86440, dry: 0xc9a46a, oasis: [0x6aa040, 0x7aac46], yard: 0xcfae78 };
export function groundColor(x, z, h) {
  if (THEME === 'terra') return terraColor(x, z, h, farmGround);
  if (THEME === 'paris') return parisColor(x, z, h);
  if (THEME === 'thai') return thaiColor(x, z, h);
  if (THEME === 'napoli') { const c = napColor(x, z, h); if (c != null) return c; }
  if (THEME === 'wueste') return desertColor(x, z, h);
  if (THEME === 'mexiko') return mexColor(x, z, h);
  if (THEME === 'atoll') {
    if (inPort(x, z)) return portColor(x, z);
    if (roadAt(x, z)) return roadAt(x, z) === 'dirt' ? C.dirt[(Math.floor(x / 2) + Math.floor(z / 2)) & 1] : C.mud;
    const d = islandDist(x, z);
    if (d > -5) return C.sand[(Math.floor(x / 2) + Math.floor(z / 2)) & 1];
    if (d > -8) return C.coastSand;
    for (const p of PLAZAS) if (inRect(x, z, p)) return C.plaza;
    for (const r of FIELD_RECTS) if (inRect(x, z, r)) return C.redSoil;
    if (inFarm(x, z)) return (fbm(x / 9, z / 9) > 0.1 ? C.redGrass : 0xc8b888);
    for (const g of GREEN_FIELDS) if (inRect(x, z, g)) return C.field[Math.floor(rnd(g.x, g.z) * 5)];
    const n = fbm(x / 26, z / 26, 2) + (rnd(Math.floor(x / 2) * 7, Math.floor(z / 2) * 3) - 0.5) * 0.09;   // gezackte, natürliche Übergänge
    return n > 0.28 ? C.olive : n < -0.3 ? C.redGrass : C.grass;
  }
  if (roadAt(x, z)) return roadAt(x, z) === 'dirt' ? C.dirt[(Math.floor(x / 2) + Math.floor(z / 2)) & 1] : C.mud;
  const d = coastZ(x) - z + (rnd(Math.floor(x / 2), Math.floor(z / 2) * 5) - 0.5) * 4;
  if (d < 9) return C.sand[(Math.floor(x / 2) + Math.floor(z / 2)) & 1];
  if (d < 20) return C.coastSand;
  for (const p of PLAZAS) if (inRect(x, z, p)) return C.plaza;
  for (const r of FIELD_RECTS) if (inRect(x, z, r)) return C.redSoil;
  if (inFarm(x, z)) return (fbm(x / 9, z / 9) > 0.1 ? C.redGrass : 0x9a8a5a);
  for (const g of GREEN_FIELDS) if (inRect(x, z, g)) return C.field[Math.floor(rnd(g.x, g.z) * 5)];
  for (const g of OLIVE_GROVES) if (inRect(x, z, g)) return C.olive;
  const dr = Math.abs(x - riverX(z));
  if (dr < riverHalf(z) + 2.5) return C.coastSand;
  const n = fbm(x / 26, z / 26, 2) + (rnd(Math.floor(x / 2) * 7, Math.floor(z / 2) * 3) - 0.5) * 0.09;   // gezackte, natürliche Übergänge
  if (THEME === 'napoli' && h > 9) { const v = volcanoInfo(x, z); if (v.ash > 0.5) return v.crater ? 0x4a403c : rnd(Math.floor(x / 2), Math.floor(z / 2)) < 0.5 ? 0x6a5e56 : 0x5e534c; if (v.ash > 0.25) return n > 0 ? 0x7a6a58 : 0x6f7a48; }
  if (THEME === 'dschungel' && h > 6) return h < TEPUI.y - 0.5 ? (rnd(Math.floor(x / 2), Math.floor(z / 2)) < 0.5 ? 0x7a6a58 : 0x6a5a4a) : n > 0.1 ? 0x3a8a3a : n < -0.2 ? 0x8a7a62 : 0x4a9a42;
  if (h > 7 && n < 0.05) return THEME === 'napoli' ? (n < -0.15 ? 0xa89a5e : 0x9a9a56) : C.redSoil;   // Porto Vesta: Macchia statt roter Erde
  if (n > 0.28) return C.olive;
  if (n < -0.3) return C.redGrass;
  return C.grass;
}

// Porto Vesta: Pflaster aus dunklem Basalt, helle Promenade, Kais aus Stein, Terminal aus Asphalt
function napColor(x, z, h) {
  const ck = (Math.floor(x / 2) + Math.floor(z / 2)) & 1;
  if (NP.inDiga(x, z)) return ck ? 0x8a8780 : 0x7e7b74;
  if (NP.vorMask(x, z) > 0.6) {   // Vorstadt: Gassen aus Tuffpflaster, dazwischen Gärten
    const r = rnd(Math.floor(x / 2), Math.floor(z / 2)), lane = Math.abs(((x + 7) % 23) - 11.5) < 1 || Math.abs(((z + 160) % 13) - 6.5) < 0.9;
    if (lane) return ck ? 0xb8a88c : 0xae9e82;
    return r < 0.35 ? 0x6a7a3e : r < 0.6 ? 0x758448 : r < 0.8 ? 0xa89a7c : 0x7f8a4a;
  }
  if (NP.isleDist(x, z) < 0) return h > 3.5 ? (rnd(Math.floor(x / 2), Math.floor(z / 2)) < 0.5 ? 0xb59f70 : 0xa8935f) : 0x8f8a7e;
  for (const q of NP.QUAYS) if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) {
    if (q.id !== 'container') return x - q.x0 < 2 || q.x1 - x < 2 || q.z1 - z < 2 ? 0x8a847a : ck ? 0xb2aa9a : 0xaaa292;
    if (q.z1 - z < 3) return 0x8a847a;
    if (Math.abs(((x - q.x0) % 20) - 10) < 0.6 && z > q.z0 + 8) return 0xe8d24a;   // Fahrspuren
    return ck ? 0x606164 : 0x5a5b5e;
  }
  const m = NP.cityMask(x, z, riverX(z) + riverHalf(z)); if (m < 0.5) return null;
  if (roadAt(x, z)) return ck ? 0x4c4b4a : 0x484746;
  for (const p of PLAZAS) if (inRect(x, z, p)) return ck ? 0xcdbf9e : 0xc6b896;
  const L = NP.LANDMARKS;
  if (x > L.piazza.x0 && x < L.piazza.x1 && z > L.piazza.z0 && z < L.piazza.z1) return ck ? 0xd6ccb4 : 0xcfc5ac;
  if (x > L.lungo.x0 && x < L.lungo.x1 && z > L.lungo.z0 && z < coastZ(x)) return z > coastZ(x) - 2 ? 0x9a948a : ck ? 0xddd1b6 : 0xd5c9ae;
  const s = NP.streetAt(x, z);
  if (s === 'st') return ck ? 0x5a5753 : 0x53504c;
  if (s === 'vic') return 0x4a4744;
  if (s === 'stair') return 0x9a9284;
  if (x > L.porto.x0 && z > L.porto.z0) return ck ? 0x8e8a82 : 0x88847c;
  if (z > coastZ(x) - 3) return 0x8a847a;
  return 0x8f8470;
}
const MX = { asphalt: [0x48494b, 0x4c4d4f], walk: [0x99978c, 0xa3a196], tile: [0xc46b45, 0xbc6440], earth: [0xb77b4c, 0xae7346], dry: 0xc89a62, olive: 0x84934a, rock: 0xa8684a, yard: [0xc98a62, 0xc2835c], pave: [0xc9ae86, 0xc2a67e] };
function mexColor(x, z, h) {
  const ck = (Math.floor(x / 2) + Math.floor(z / 2)) & 1, n = fbm(x / 26, z / 26, 2) + (rnd(Math.floor(x / 2) * 7, Math.floor(z / 2) * 3) - 0.5) * 0.09;
  if (onHighway(x, z) && Math.abs(h - hwY(x)) < 1) return Math.abs(z - CITY.hwZ) < 0.7 ? 0xe8e2d0 : MX.asphalt[ck];
  if (onHighway(x, z)) return MX.rock;
  if (roadAt(x, z)) return MX.asphalt[ck];
  const d = coastZ(x) - z + (rnd(Math.floor(x / 2), Math.floor(z / 2) * 5) - 0.5) * 3;
  if (d < 9) return C.sand[ck];
  if (d < 17) return MX.walk[ck];                                   // Strandpromenade
  if (Math.abs(x - riverX(z)) < riverHalf(z) + 2.5) return MX.walk[ck];
  for (const p of PLAZAS) if (inRect(x, z, p)) return MX.tile[ck];
  if (inFarm(x, z)) return MX.yard[ck];
  if (inParcel(x, z)) return MX.walk[ck];
  const D = district(x, z);
  if (D === 'rand') return h > 12 && n < 0.05 ? MX.rock : n > 0.3 ? MX.olive : n < -0.25 ? MX.dry : MX.earth[ck];
  const c = cityCell(x, z);
  if (c.street) return c.side ? MX.walk[ck] : MX.asphalt[ck];
  if (D === 'industrie') return MX.walk[ck];
  if (D === 'berg') return n > 0.05 ? MX.olive : MX.earth[ck];
  if (D === 'hang') return n > 0.35 ? MX.olive : MX.earth[ck];
  return n > 0.36 ? MX.olive : MX.pave[ck];
}
/** Hafenboden: Beton, Asphaltring, Kai-Streifen */
function portColor(x, z) {
  // Schotter; Asphalt, Kai-Vorfeld und Markierungen kommen je Ausbaustufe als flache Platten dazu
  const n = rnd(Math.floor(x / 2), Math.floor(z / 2));
  return n < 0.33 ? 0xb8ae98 : n < 0.66 ? 0xb0a690 : 0xc0b6a0;
}
function desertColor(x, z, h) {
  if (roadAt(x, z)) return roadAt(x, z) === 'dirt' ? C.dirt[(Math.floor(x / 2) + Math.floor(z / 2)) & 1] : C.mud;
  const d = coastZ(x) - z;
  if (d < 9) return C.sand[(Math.floor(x / 2) + Math.floor(z / 2)) & 1];
  if (d < 20) return C.coastSand;
  for (const p of PLAZAS) if (inRect(x, z, p)) return C.plaza;
  for (const r of FIELD_RECTS) if (inRect(x, z, r)) return C.redSoil;
  if (inFarm(x, z)) return (fbm(x / 9, z / 9) > 0.1 ? DESERT.yard : 0xc8a46e);
  for (const g of GREEN_FIELDS) if (inRect(x, z, g)) return C.field[Math.floor(rnd(g.x, g.z) * 5)];
  for (const g of OLIVE_GROVES) if (inRect(x, z, g)) return DESERT.dry;
  const dr = Math.abs(x - riverX(z)) - riverHalf(z);
  if (dr < 2.5) return C.coastSand;
  if (dr < 12) return DESERT.oasis[(Math.floor(x / 2) + Math.floor(z / 2)) & 1];          // grüner Saum am Wasser (Oase)
  const n = fbm(x / 26, z / 26, 2) + (rnd(Math.floor(x / 2) * 7, Math.floor(z / 2) * 3) - 0.5) * 0.09;   // gezackte, natürliche Übergänge
  if (h > 8 && n < 0.15) return n < -0.1 ? DESERT.rock2 : DESERT.rock;                     // rote Felsen in den Bergen
  if (n > 0.3) return DESERT.dry;
  return h > 3.5 ? DESERT.dune : DESERT.sand[(Math.floor(x / 2) + Math.floor(z / 2)) & 1];
}


// ---------- Welt 9 Koh Sawan (Thailand): sechs Inseln im Jademeer, Kalkfelsen-Gruppen am Rand ----------
// Inselformen: grobe Rechtecke, aber großräumig verzerrt (Buchten, Halbinseln), feines Rauschen an der Küste,
// eigene Buchten und felsige Landzungen. Spielflächen (Farm, Grundstücke, Dorf, Bauplätze) sind geschützt
// und bleiben immer Land. Kalkfelsen sind eigene Voxel-Modelle (karst.js); hier nur ihr Fuß.
export const THAI = {
  isl: [
    // Hauptinsel
    [-155, -56, -30, 28, 10], [-209, -30, -155, 28, 10], [-118, 28, -50, 74, 10], [-30, 2, 14, 38, 6], [-30, -56, 10, 2, 6], [-150, -112, -30, -56, 10],
    [-146, -150, -96, -96, 10], [-268, -66, -180, -34, 10], [-262, -66, -150, 28, 12], [-186, 28, -118, 90, 10], [-250, 28, -186, 96, 8], [-190, 60, 10, 100, 8],
    [-118, 2, 12, 100, 8], [-262, -110, -180, -66, 12],
    // Terrasseninsel, Hafeninsel, Tempelinsel, Luxusinsel
    [58, -250, 262, -82, 9], [178, 40, 262, 244, 9], [-270, -262, -172, -178, 10], [-100, 150, 60, 238, 9],
  ],
  channels: [[10, -70, 40, 112], [34, -84, 160, -54], [148, 28, 182, 250]],
  bays: [[-280, 4, 22], [-84, -146, 13], [164, -28, 13], [120, -268, 16], [272, -196, 13], [168, 140, 12], [-226, 112, 14], [244, 252, 10]],
  heads: [[-262, 60, -280, 86, 5], [150, 96, 170, 114, 5], [258, -238, 276, -262, 5], [-100, 206, -124, 220, 6], [-232, -250, -242, -274, 5], [262, 40, 280, 22, 4], [-262, -104, -282, -122, 5]],
  lagoon: { x: 22, z: 204, r: 22 },
  steps: [-126, -176, -226], spineX: 62, terrace: [58, -250, 262, -82],
  // Kalkfelsen-Gruppen [x, z, Radius, Höhe, Form] – große am Kartenrand, kleine an der Lagune
  karst: [
    [-262, -146, 14, 40, 1], [-246, -166, 8, 26, 2], [-276, -122, 7, 19, 3],
    [-266, 178, 15, 42, 4], [-246, 198, 9, 27, 5], [-278, 150, 6, 17, 6],
    [-150, 264, 13, 34, 7], [-128, 252, 7, 20, 8], [-172, 272, 8, 23, 9],
    [136, 262, 14, 38, 10], [114, 270, 8, 22, 11], [154, 246, 5, 13, 12],
    [-6, -262, 12, 33, 13], [-28, -270, 7, 21, 14], [16, -268, 6, 17, 15],
    [272, -146, 8, 24, 16], [278, -120, 5, 15, 17], [276, -24, 9, 27, 18], [280, -48, 5, 15, 19],
    [-62, -214, 10, 28, 20], [-80, -228, 6, 17, 21], [-284, 92, 8, 21, 22], [104, 190, 9, 24, 23], [90, 200, 5, 12, 24],
    [36, 214, 3, 7, 25], [70, 228, 3.5, 9, 26], [-124, 174, 4, 10, 27],
  ],
  temple: [-270, -262, -172, -178], harborIsl: [178, 40, 262, 244], luxury: [-100, 150, 60, 238],
  protect: [],
};
export const PADS_THAI = { jade: { x0: -95, z0: 152, x1: -5, z1: 200, y: 2.5 }, tempel: { x0: -255, z0: -246, x1: -198, z1: -196, y: 3 } };
export const terraceLevel = (z) => (z > -126 ? 2.5 : z > -176 ? 6 : z > -226 ? 9.5 : 13);
const rectD = (x, z, [x0, z0, x1, z1, m = 0]) => { const ex = Math.max(x0 - x, 0, x - x1), ez = Math.max(z0 - z, 0, z - z1); return (ex || ez ? Math.hypot(ex, ez) : -Math.min(x - x0, x1 - x, z - z0, z1 - z)) - m; };
/** Fuß eines Kalkfelsens (negativ = unter dem Felsen) */
export function karstDist(x, z) {
  let d = 1e9;
  for (const [kx, kz, r] of THAI.karst) { const q = Math.hypot(x - kx, z - kz); if (q < r * 2 + 4) d = Math.min(d, q - r * 1.05); }
  return d;
}
/** Abstand zur nächsten geschützten Spielfläche (Farm, Grundstücke, Dorf, Bauplätze) */
export function protDist(x, z) { let d = 1e9; for (const r of THAI.protect) { if (x < r[0] - 40 || x > r[2] + 40 || z < r[1] - 40 || z > r[3] + 40) continue; d = Math.min(d, rectD(x, z, r)); } return d; }
const chanAtt = (x, z) => (THAI.channels.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1) ? 0.25 : 1);
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, u = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return Math.hypot(x - ax - dx * u, z - az - dz * u); };
/** Felsige Küste statt Sandstrand? (großräumig) */
export const rockyCoast = (x, z) => fbm(x / 40 + 5, z / 40 - 3, 2) > 0.2 || THAI.heads.some(([ax, az, bx, bz, w]) => segD(x, z, ax, az, bx, bz) < w + 6);
function thaiDist(x, z) {
  const att = chanAtt(x, z), W = 15 * att;
  const wx = x + fbm(x / 70 + 3, z / 70, 2) * W, wz = z + fbm(x / 70, z / 70 - 5, 2) * W;     // großräumig verzerrt
  let d = 1e9;
  for (const r of THAI.isl) { if (wx < r[0] - 70 || wx > r[2] + 70 || wz < r[1] - 70 || wz > r[3] + 70) continue; d = Math.min(d, rectD(wx, wz, r) + (att < 1 ? r[4] - 5 : 0)); }
  { const dd = Math.max(34 - wx, wx - 150, -58 - wz) - (att < 1 ? 5 : 8); d = Math.min(d, Math.max(dd, z - coastZ(x) - 3)); }   // Dorfinsel: Südküste = alte Hafenbucht
  d += fbm(x / 13, z / 13, 2) * 4 * att;
  for (const [ax, az, bx, bz, w] of THAI.heads) d = Math.min(d, segD(x, z, ax, az, bx, bz) - w + fbm(x / 6, z / 6) * 2);
  for (const [bx, bz, br] of THAI.bays) d = Math.max(d, br - Math.hypot(x - bx, z - bz) + fbm(x / 9, z / 9) * 3);
  const L = THAI.lagoon, lq = Math.hypot(x - L.x, z - L.z) - fbm(x / 10 + 4, z / 10, 2) * 7;   // Lagune: unregelmäßig, Durchfahrt nach Süden
  if (lq < L.r || (Math.abs(x - L.x - (z - L.z) * 0.15) < 4 + fbm(z / 8, x / 8) * 1.5 && z > L.z)) d = Math.max(d, 1.5 + Math.max(0, L.r - lq) * 0.25);
  d = Math.min(d, protDist(x, z) - 3);                                                        // Spielflächen bleiben Land
  if (karstDist(x, z) < 0) d = Math.min(d, -0.1);                                             // Felsfuß
  return d;
}
const lerpC = (a, b, t) => { t = Math.max(0, Math.min(1, t)); const r = ((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * t), g = ((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * t), bl = (a & 255) + (((b & 255) - (a & 255)) * t); return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl); };
/** Reisterrassen: auf der obersten Stufe der Terrasseninsel und an den Hängen dort */
export function paddyAt(x, z) {
  const T = THAI.terrace; if (x < T[0] + 6 || x > T[2] - 4 || z > T[3] - 2 || z < T[1] + 4) return false;
  return (z < -229 || (z < -186 && x > 200) || (x > 250)) && protDist(x, z) > 3 && !roadAt(x, z);
}
function hills(x, z) { return Math.max(0, fbm(x / 46 + 11, z / 46 - 7, 3) + 0.18) * 10; }
function thaiHeight(x, z) {
  if (karstDist(x, z) < 0) return 0.5;
  const d = thaiDist(x, z), pd = protDist(x, z), open = smooth(4, 28, pd), rocky = rockyCoast(x, z);
  const inland = smooth(0, rocky ? 4 : 14, -d);
  let base = 1.8 + hills(x, z) * open * smooth(2, 26, -d);
  const T = THAI.terrace;
  if (x > T[0] - 12 && z < T[3] + 12 && z > T[1] - 14) {                                     // Terrasseninsel: vier Stufen + Hügel, Rampen an der Hauptstraße
    const step = terraceLevel(z); let ramp = 2.5; for (const b of THAI.steps) ramp += 3.5 * smooth(b + 10, b - 10, z);
    base = lerp(ramp, step, smooth(6, 9, Math.abs(x - THAI.spineX))) + hills(x, z) * 0.5 * open;
    if (paddyAt(x, z)) base = Math.floor(base);                                                 // kleine Reisterrassen in 1-m-Stufen
  }
  if (rectD(x, z, THAI.temple) < 12) base = 3 + 1.5 * Math.exp(-((x + 226) ** 2 + (z + 221) ** 2) / 500);   // gepflegter Garten, sanfter Hügel
  if (rectD(x, z, THAI.luxury) < 12) base = 2.2 + Math.max(0, fbm(x / 20, z / 20)) * 1.6 * open;          // Dünen
  if (rectD(x, z, THAI.harborIsl) < 12) base = 2 + hills(x, z) * 0.45 * open;
  let h = lerp(0.6, base, inland);
  if (rocky && d > -6 && d < 0) h = Math.max(h, 2 + (-d) * 0.15);                              // kleine Felsklippen
  for (const [x0, z0, x1, z1, fh, fe = 14] of FLATS) { const ex = Math.max(x0 - x, 0, x - x1), ez = Math.max(z0 - z, 0, z - z1); const w = 1 - smooth(0, fe, Math.hypot(ex, ez)); if (w > 0) h = lerp(h, fh, w); }
  if (inPort(x, z, 0.01)) return PORT.y;
  return Number.isFinite(h) ? Math.max(0.5, Math.round(h * 2) / 2) : 0.5;
}
const TH_C = { meadow: 0x8baa54, green: 0x638c42, forest: 0x345d35, lime: 0xb5b3a0, lime2: 0xa9a691, path: 0xb08d64, sand: 0xe1d2af, wet: 0xd2c29c, lawn: 0x8fb35a, gravel: 0xd8ccb0, paddy: 0x9cbf63, paddy2: 0x86ad56, wall: 0xa8a28c };
/** Wald-Anteil (0 = offene Wiese, 1 = dichter Wald) – auch für die Bepflanzung */
export function forestAt(x, z) { return smooth(-0.05, 0.35, fbm(x / 58 + 21, z / 58 - 13, 3)) * smooth(6, 30, protDist(x, z)); }
function thaiColor(x, z, h) {
  if (inPort(x, z)) return portColor(x, z);
  if (karstDist(x, z) < 0) return TH_C.lime2;
  if (roadAt(x, z)) return roadAt(x, z) === 'dirt' ? TH_C.path : 0xa58460;
  const d = thaiDist(x, z);
  if (rockyCoast(x, z) && d > -5) return fbm(x / 5, z / 5) > 0 ? TH_C.lime : TH_C.lime2;
  if (d > -3) return TH_C.wet; if (d > -7) return TH_C.sand;
  if (d > -10) return lerpC(TH_C.sand, TH_C.meadow, (-d - 7) / 3);
  for (const p of PLAZAS) if (inRect(x, z, p)) return C.plaza;
  for (const r of FIELD_RECTS) if (inRect(x, z, r)) return C.redSoil;
  if (inFarm(x, z)) return fbm(x / 9, z / 9) > 0.15 ? 0x9aae68 : 0xc4b791;
  if (rectD(x, z, THAI.temple) < 8) { const P = PADS_THAI.tempel, pd2 = rectD(x, z, [P.x0, P.z0, P.x1, P.z1]); return pd2 < 3.2 && (pd2 > 0 || Math.abs(x + 226.5) < 1.8 || Math.abs(z + 221) < 1.8) ? TH_C.gravel : TH_C.lawn; }
  if (paddyAt(x, z)) return (Math.floor(h) & 1) ? TH_C.paddy : TH_C.paddy2;
  for (const g of OLIVE_GROVES) if (inRect(x, z, g)) return TH_C.green;
  // große, weiche Farbbereiche: Wiese → Tropengrün → Wald
  const f = forestAt(x, z), m = fbm(x / 34 - 9, z / 34 + 4, 2), m2 = fbm(x / 21 + 31, z / 21 - 17, 2);
  let c = lerpC(TH_C.meadow, TH_C.green, smooth(-0.25, 0.2, m));
  c = lerpC(c, 0xa0ad62, smooth(0.15, 0.4, m2) * 0.7);                                         // trockene, sonnige Stellen
  c = lerpC(c, 0x55803c, smooth(-0.15, -0.4, m2) * 0.6);                                        // feuchte, sattgrüne Mulden
  c = lerpC(c, TH_C.forest, f * 0.9);
  if (h > 7 && !paddyAt(x, z)) c = lerpC(c, TH_C.green, 0.3);
  return c;
}
/** Wasserlauf an dieser Stelle (Koh Sawan: Bach über die Reisterrassen) – Mauern lassen ihn frei */
export function channelAt(x, z, pad = 1.5) {
  if (THEME !== 'thai' || x < THAI.terrace[0] || z > -60) return false;
  return Math.abs(x - (z < -126 ? 192 : 201)) < 0.8 + pad;
}
/** Farbe der Kachel-Seitenwände: Klippen und Terrassenmauern aus Kalkstein */
export function sideColor(x, z, h, base) {
  if (THEME === 'napoli') {
    if (NP.inQuay(x, z, 1) || NP.inDiga(x, z, 1) || (x > 24 && Math.abs(z - coastZ(x)) < 3)) return (Math.floor(h * 2) & 1) ? 0x5e5a54 : 0x56524c;   // Kaimauer aus Lavastein
    if (NP.isleDist(x, z) < 1) return (Math.floor(h) & 1) ? 0xb39c6a : 0xa58f5e;
    if (NP.cityMask(x, z, riverX(z) + riverHalf(z)) > 0.4 || NP.vorMask(x, z) > 0.5) return (Math.floor(h / 1.5) & 1) ? 0xc8b07a : 0xbca46e;   // Tuffstein der Terrassen
    return base;
  }
  if (THEME !== 'thai') return base;
  if (paddyAt(x, z)) return 0x8a7a58;                                                         // Lehmdämme der Reisfelder
  if (x > THAI.terrace[0] - 4 && z < THAI.terrace[3] + 4 && h > 2.5) return TH_C.wall;
  if (rockyCoast(x, z) || h > 5) return (Math.floor(h) & 1) ? TH_C.lime : TH_C.lime2;
  return base;
}
let thaiDone = false;
function setupThai() {
  if (thaiDone) return; thaiDone = true;
  // Außengrundstücke ziehen auf die Terrasseninsel: drei Stufen mit Querstraßen, gemeinsame Hauptstraße bei x = 62
  const L1 = -84, L2 = -131, L3 = -181;
  const NEW = { hafen: [83, -100, L1], westhang: [145, -100, L1], feigenhof: [183, -100, L1], kueste: [231, -100, L1],
    weinberg: [98, -154, L2], tal: [162, -154, L2], palmen: [222, -154, L2], ost: [92, -201, L3], nord: [136, -201, L3], steinfeld: [173, -204, L3] };
  for (const [id, [x, z, road]] of Object.entries(NEW)) {
    const p = PLOTS[id]; if (!p) continue;
    const old = [p.x - p.w / 2, p.z - p.d / 2, p.x + p.w / 2, p.z + p.d / 2];
    const fi = FLATS.findIndex((q) => q[0] === old[0] && q[1] === old[1] && q[2] === old[2] && q[3] === old[3]); if (fi >= 0) FLATS.splice(fi, 1);
    p.x = x; p.z = z; p.y = terraceLevel(z);
    p.road = [[x, road], [x, z + p.d / 2]];
    PADS[`plot_${id}`] = { x0: x - p.w / 2, z0: z - p.d / 2, x1: x + p.w / 2, z1: z + p.d / 2, y: p.y };
    FLATS.push([x - p.w / 2, z - p.d / 2, x + p.w / 2, z + p.d / 2, p.y, 2.5]);
  }
  // Straßen: Dorf → Terrasseninsel (Hauptstraße), drei Querstraßen, Brücken zum Tempel und zur Luxusinsel
  ROADS[2].p = [[52, -38], [58, -56], [62, -84], [62, L2], [62, L3], [62, -236]];
  ROADS[4].p = [[62, L1], [110, L1], [160, L1], [210, L1], [256, L1]];
  ROADS.push({ t: 'dirt', p: [[62, L2], [120, L2], [180, L2], [244, L2]] }, { t: 'dirt', p: [[62, L3], [120, L3], [186, L3]] });
  ROADS.push({ t: 'mud', p: [[-118, -116], [-136, -140], [-160, -166], [-185, -190], [-196, -200]] });   // Holzbrücke zur Tempelinsel
  ROADS.push({ t: 'mud', p: [[-40, 98], [-40, 130], [-42, 162], [-50, 176]] });                          // Brücke zur Luxusinsel
  if (!ROADS.includes(PORT_ROAD)) ROADS.push(PORT_ROAD);
  ROADS.push({ t: 'dirt', p: [[262, 213], [276, 213], [345, 213]] });   // Festlandbrücke vom Lkw-Terminal nach Osten
  // Reisfelder auf der obersten Terrasse und im Westen, Bananen- und Palmenhaine
  GREEN_FIELDS.length = 0;   // Reisfelder sind Gelände (paddyAt), keine Feld-Rechtecke
  OLIVE_GROVES.length = 0;
  OLIVE_GROVES.push({ x: 222, z: 130, w: 40, d: 50 }, { x: 128, z: -34, w: 34, d: 30 });
  PADS.jade = PADS_THAI.jade; PADS.tempel = PADS_THAI.tempel;
  FLATS.push([PADS.jade.x0, PADS.jade.z0, PADS.jade.x1, PADS.jade.z1, PADS.jade.y, 16], [PADS.tempel.x0, PADS.tempel.z0, PADS.tempel.x1, PADS.tempel.z1, PADS.tempel.y, 6]);
  PLACES.oliven.x = 160; PLACES.oliven.z = -236; PLACES.driss.x = -122; PLACES.driss.z = -122;
  // Geschützte Spielflächen: bleiben Land, bekommen keine Hügel und keinen Wald
  const P = THAI.protect; P.length = 0;
  P.push([FARM.x0, FARM.z0, FARM.x1, FARM.z1]);
  for (const k of LAND_ORDER) { const r = LAND[k].region; P.push([r.x0, r.z0, r.x1, r.z1]); }
  for (const [k, r] of Object.entries(PADS)) if (k !== 'bucht' && k !== 'residenz') P.push([r.x0, r.z0, r.x1, r.z1]);
  P.push([34, -56, 78, 4], [CLUB.x0, CLUB.z0, CLUB.x1, CLUB.z1], [62, 50, 140, 92], [-146, -148, -96, -96], [196, 54, 248, 88], [PORT.x0, PORT.z0, PORT.x1, PORT.z1]);
  for (const [x, z, r] of [[64, -8, 6], [38, -30, 4], [86, 28, 7], [110, -110, 9], [92, 82, 7], [46, 108, 9]]) P.push([x - r, z - r, x + r, z + r]);
  for (const p of PLAZAS) P.push([p.x - p.w / 2, p.z - p.d / 2, p.x + p.w / 2, p.z + p.d / 2]);
  P.push([-190, 90, 12, 102], [96, 52, 150, 72], [-150, 80, -130, 98]);   // Küstenstraße im Süden, Straße zur Hafenbrücke, Marina-Zugang
}

// ---------- Welt 10 Terra Grande: Farm bleibt an ihrer Stelle, Umland aus dem Masterplan ----------
/** Bodenfarbe der Farm (null = Landschaft) */
function farmGround(x, z) {
  for (const r of ROADS) if (!r.off) for (let k = 0; k < r.p.length - 1; k++) if (segDist(x, z, r.p[k][0], r.p[k][1], r.p[k + 1][0], r.p[k + 1][1]) < 2.4) return r.t === 'dirt' ? C.dirt[(Math.floor(x / 2) + Math.floor(z / 2)) & 1] : C.mud;
  for (const r of FIELD_RECTS) if (inRect(x, z, r)) return C.redSoil;
  if (inFarm(x, z)) return (fbm(x / 9, z / 9) > 0.1 ? C.redGrass : 0x9a8a5a);
  return null;
}
let terraDone = false;
function setupTerra() {
  if (terraDone) return; terraDone = true;
  // Dorf, Hafenort und Nachbargüter gibt es hier nicht: deren Flächen fallen weg
  for (const r of [[18, -56, 78, 4], [62, 50, 140, 98], [-146, -148, -96, -96], [92, -126, 128, -92]]) { const i = FLATS.findIndex((q) => q[0] === r[0] && q[1] === r[1] && q[2] === r[2] && q[3] === r[3]); if (i >= 0) FLATS.splice(i, 1); }
  ROADS[4].p = [[34, -36], [30, -80], [26, -130]];   // Feldweg endet vor der Farm-Nordmauer
  // Feldwege ohne Ziel (altes Dorf, Nachbargüter, Hafenort) entfallen; der Lehmweg beginnt an der Farmzufahrt Süd
  ROADS[6].p = [[-8, 100.5], [8, 100], [36, 96], [62, 88], [84, 76], [100, 70]];
  for (const i of [3, 4, 5]) ROADS[i].off = true;
  GREEN_FIELDS.length = 0; OLIVE_GROVES.length = 0; PLAZAS.length = 0;
  delete PADS.bucht;
  const o = TERRA_OFF, at = (k, x, z, name) => Object.assign(PLACES[k], { x: x + o.x, z: z + o.z, name });
  at('taziri', 10, 150, 'Hauptstadt Terra Grande'); at('hafen', 255, 270, 'Frachthafen'); at('oliven', 62, -450, 'Bergsee & Staudamm');
  at('driss', 343, -160, 'Regenwald am Amazonas'); at('strand', 0, 295, 'Strandpromenade');
  terraInit(FLATS);
  // Mega-Farm: 70 weitere Felder (22 × 15 m im 25 × 18-m-Raster) in vier Blöcken südlich und östlich vom Hof
  { const F = { x0: -278, z0: -166, x1: 192, z1: 185 }, cells = [];
    const own = (x, z) => LAND_ORDER.some((k) => inRegion(x, z, LAND[k].region, 2)) || inFarm(x, z, 3) || Object.values(PLOTS).some((p) => Math.abs(x - p.x) < p.w / 2 + 3 && Math.abs(z - p.z) < p.d / 2 + 3) || inPad(x, z, 3);
    const freeCell = (cx, cz) => { for (let dx = -13; dx <= 13; dx += 3.25) for (let dz = -9; dz <= 9; dz += 3) { const x = cx + dx, z = cz + dz; if (x < F.x0 || x > F.x1 || z < F.z0 || z > F.z1 || waterAt(x, z) || roadAt(x, z) || own(x, z) || terraRailAt(x, z, 4)) return false; } return true; };
    for (let cz = 112; cz < 182; cz += 18) for (let cx = -265; cx < 180; cx += 25) if (freeCell(cx, cz)) cells.push([cx, cz]);    // Süden, zeilenweise
    for (let cx = 120; cx < 186; cx += 25) for (let cz = -150; cz < 104; cz += 18) if (freeCell(cx, cz)) cells.push([cx, cz]);    // Osten
    // Blöcke: je eine Feldreihe im Süden, der Rest (Osten) ist der letzte Block; insgesamt genau 70 Felder
    const east = cells.filter((c) => c[1] <= 86).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 16);
    // Süden spaltenweise von Ost nach West: ganze Spalten je Block (keine überlappenden Grundstücke)
    const cols = [...new Set(cells.filter((c) => c[1] > 104).map((c) => c[0]))].sort((a, b) => b - a).map((x) => cells.filter((c) => c[1] > 104 && c[0] === x));
    const need = 70 - east.length, groups = [[], [], []]; let g = 0, n = 0;
    for (const col of cols) { if (n >= need) break; const take = col.slice(0, need - n); groups[g].push(...take); n += take.length; if (groups[g].length >= need / 3 && g < 2) g++; }
    groups.push(east);
    MEGA_LANDS.forEach((id, i) => {
      const L = LAND[id], mine = groups[i];
      if (!mine.length) return;
      const x0 = Math.min(...mine.map((c) => c[0])) - 12.5, x1 = Math.max(...mine.map((c) => c[0])) + 12.5, z0 = Math.min(...mine.map((c) => c[1])) - 9, z1 = Math.max(...mine.map((c) => c[1])) + 9;
      const y = Math.max(2, Math.round(heightAt((x0 + x1) / 2, (z0 + z1) / 2) * 2) / 2);
      L.region = { x0, z0, x1, z1 }; L.rects.length = 0; mine.forEach(([x, z]) => L.rects.push({ x, z, w: 22, d: 15, y }));
      for (const [x, z] of mine) FLATS.push([x - 12.5, z - 9, x + 12.5, z + 9, y, 6]);
      if (!LAND_ORDER.includes(id)) LAND_ORDER.push(id);
      L.rects.forEach((r, j) => ALL_RECTS.push({ ...r, parcel: id, key: `${id}:${j}` }));
    });
    terraInit(FLATS);
  }
}

// ---------- Bonuswelt Saint-Valéry: Dachfarm auf Pariser Häuserblocks (Plan in paris.js) ----------
let parisDone = false;
function setupParis() {
  if (parisDone) return; parisDone = true;
  // Kaufbare Nachbarhäuser rücken an die Blockkanten: Westblock jenseits der Rue des Ateliers, Südblock hinter dem Boulevard, Ostblock jenseits der Rue de l'Est
  const shift = (k, dx, dz) => { const L = LAND[k]; L.rects.forEach((r) => { r.x += dx; r.z += dz; }); L.region = { x0: L.region.x0 + dx, z0: L.region.z0 + dz, x1: L.region.x1 + dx, z1: L.region.z1 + dz }; };
  shift('west', -7, 0); shift('sued', 0, 21); shift('fluss', 39, -12);
  shift('nord', -1, 1.5);
  // Hof: keine freie Hoffläche mehr – je vier Dachfelder in zwei Häuserblocks, die Betriebsgebäude sind Stadthäuser (parisfarm.js)
  LAND.hof.rects.forEach((r, i) => { r.x = HOF_FIELDS[i][0]; r.z = HOF_FIELDS[i][1]; });
  LAND.west.name = 'Häuser Rue des Ateliers'; LAND.sued.name = 'Häuser am Boulevard'; LAND.fluss.name = "Häuser Rue de l'Est"; LAND.nord.name = 'Dachgärten Nord';
  LAND.west.text = 'Sechs Dachfelder auf den Häusern jenseits der Rue des Ateliers.'; LAND.sued.text = 'Sechs Dachfelder hinter dem Boulevard, viel Sonne auf den Zinkdächern.';
  LAND.fluss.text = "Dachfelder in der Rue de l'Est, nah am Fluss. Pflanzen hier wachsen 10 % schneller."; LAND.nord.text = 'Hohe Dachgärten im Norden. Die Höhenlage macht die Ernte 12 % wertvoller.';
  // Zukauf-Häuser: Pariser Adressen statt Wiesen, Hänge und Pisten (Boni bleiben gleich)
  const PN = { kueste: ['Rue des Lilas 4', 'Eckhaus an der Rue des Lilas, gleich beim Hof.', 'Direkt am Hof: Logistikzentrum +20 %'], ost: ['Rue Haute 12', 'Hohes Haus an der Rue Haute mit kühlem Keller.', 'Kühler Keller: Lager +30 %'],
    tal: ['Quai de l\'Argent 7', 'Haus am Quai mit Blick auf den Fluss.', 'Flusswasser: Außenfarm +15 % Ertrag'], nord: ['Impasse du Moulin 3', 'Ruhiges Haus in einer Sackgasse, kaum einsehbar.', 'Versteckt in der Sackgasse: Außenfarm fällt nur halb so auf'],
    hafen: ['Boulevard Saint-Valéry 21', 'Haus am Boulevard zwischen Cafés und Läden.', 'Gute Lage am Boulevard: +4 % Preis'], westhang: ['Rue des Ateliers 9', 'Altes Atelierhaus mit großem Dach.', '+10 % Ertrag, fällt weniger auf'],
    feigenhof: ['Rue du Marché 5', 'Haus an der Marktstraße, Feigenbaum im Hinterhof.', 'Alter Feigenhof: +3 % Preis'], weinberg: ['Rue de la Ferme 14', 'Breites Haus mit dem größten Dach im Viertel.', 'Größtes Dach: Außenfarm +20 % Ertrag'],
    palmen: ['Passage des Arts 2', 'Haus an der Passage, mit Hof für Lieferungen.', 'Lager +20 %, Logistik +15 %'], steinfeld: ["Rue de l'Est 30", 'Haus an der Ausfallstraße Richtung Osten.', 'Schnell aus der Stadt: Logistik +25 %'] };
  for (const [id, [name, text, perk]] of Object.entries(PN)) if (PLOTS[id]) Object.assign(PLOTS[id], { name, text, perk });
  // Flaches Stadtgelände: jedes Feld liegt auf dem Dach eines Hauses mit 2–4 Geschossen
  for (const k of ['hof', ...LAND_ORDER]) LAND[k].rects.forEach((r, i) => { r.ground = PARIS_Y; r.y = PARIS_Y + PARIS_ROOF[(((i + Math.round(r.x / 7) + Math.round(r.z / 5)) % PARIS_ROOF.length) + PARIS_ROOF.length) % PARIS_ROOF.length]; });
  for (const r of ALL_RECTS) { const src = LAND[r.parcel].rects[+r.key.split(':')[1]]; r.x = src.x; r.z = src.z; r.ground = src.ground; r.y = src.y; }
  // Keine Residenz, kein Strand, keine Bucht, kein Flugfeld – dafür das Dachkonzert auf dem Eckhaus am Boulevard
  delete PADS.residenz; delete PADS.bucht; delete PADS.piste; delete PADS.technik; delete PADS.fuhrpark;
  Object.assign(CLUB, { x: CONCERT.x, z: CONCERT.z, x0: CONCERT.x0, z0: CONCERT.z0, x1: CONCERT.x1, z1: CONCERT.z1, y: PARIS_Y });
  PADS.club = { x0: CLUB.x0, z0: CLUB.z0, x1: CLUB.x1, z1: CLUB.z1, y: PARIS_Y };
  // Außengelände: freie Hinterhof-Grundstücke in den späteren Stadtvierteln (östlich und nördlich vom Testviertel)
  // Zukauf-Grundstücke: Pariser Häuser am Blockrand (Plan in paris.js)
  for (const [id, S] of Object.entries(PARIS_PLOTS)) { const p = PLOTS[id]; if (!p) continue; const [x0, z0, x1, z1] = S.r; Object.assign(p, { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, y: PARIS_Y, road: [], fronts: S.f }); PADS[`plot_${id}`] = { x0, z0, x1, z1, y: PARIS_Y }; }
  // Versandzentrum im Nordosten, Lkw fahren über die Rue Haute nach Osten aus der Stadt
  Object.assign(VZSITE, { x0: 196, x1: 248, z0: -180, z1: -146, y: PARIS_Y, gate: 'W', path: [[222, -163], [185, -163], [185, -193], [300, -193]] });   // Lkw über Rue des Lilas und Rue Haute
  PADS.vz = { x0: VZSITE.x0, z0: VZSITE.z0, x1: VZSITE.x1, z1: VZSITE.z1, y: VZSITE.y };
  for (const r of ROADS) r.off = true;   // keine Feldwege in der Stadt
  GREEN_FIELDS.length = 0; OLIVE_GROVES.length = 0; PLAZAS.length = 0;
  Object.assign(PLACES.taziri, { x: -90, z: 50, name: 'Boulevard Saint-Valéry' }); Object.assign(PLACES.hafen, { x: 20, z: 130, name: "Quai de l'Argent" });
  Object.assign(PLACES.oliven, { x: -32, z: 79, name: 'Dachkonzert' }); Object.assign(PLACES.strand, { x: -159, z: -40, name: 'Rue des Ateliers' }); Object.assign(PLACES.driss, { x: 190, z: -235, name: 'Butte' });
}
