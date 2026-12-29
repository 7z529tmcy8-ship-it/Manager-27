// Welt 12 Porto Vesta: Grundriss der Hafenstadt im Neapel-Stil (reine Daten und Rechnungen, kein Three.js).
// Die Stadt liegt östlich vom Fluss: unten eine dichte Altstadt-Ebene bis zur Kaimauer, dahinter steigt der Hang
// in Terrassen an (je 14 m tief, 3,5 m hoch), oben die Sternfestung. Vor der Stadt der Großhafen: Darsena der Fischer,
// Marina mit Damm zur Seefestung, Fährmole, Containerterminal und der lange Wellenbrecher mit Leuchtturm.

/** Kaimauer der Stadt (z), dazwischen die Darsena als Einbuchtung */
export const QUAY_Z = 116;
export const DARSENA = { x0: 86, x1: 120, z: 106 };
/** Aufgeschüttete Hafenflächen im Meer */
export const QUAYS = [
  { id: 'faehre', x0: 144, z0: 110, x1: 166, z1: 182, y: 1.5 },     // Molo Vesta: Fährterminal
  { id: 'container', x0: 192, z0: 110, x1: 272, z1: 198, y: 1.5 },  // Containerterminal
  { id: 'damm', x0: 37, z0: 110, x1: 43, z1: 156, y: 1.5 },          // Damm zur Seefestung
  { id: 'moleO', x0: 120, z0: 100, x1: 125, z1: 148, y: 1.5 },       // Fischermole Ost
  { id: 'moleW', x0: 81, z0: 100, x1: 86, z1: 136, y: 1.5 },         // Fischermole West
];
export const DIGA = { x0: -24, z0: 232, x1: 150, z1: 239, y: 2.5 };  // Wellenbrecher
export const ISLE = { x: 40, z: 172, r: 19 };                          // Felsinsel der Seefestung
export const STEP = 14, RISE = 3.5, TOP_K = 8;
export const HILL_X1 = 150;                                            // Terrassen enden am Vulkanfuß
export const CITY_X1 = 274;
/** Unterkante des Hangs (Übergang Ebene → Terrassen) */
export const hillZ = (x) => -58 + 3 * Math.sin(x / 29 + 1);
/** Terrasse k (0 = unterste) oder -1 in der Ebene */
export const stripOf = (x, z) => { const t = hillZ(x) - z; return t < 0 ? -1 : Math.min(TOP_K + 1, Math.floor(t / STEP)); };
export const stripLevel = (k) => (k < 0 ? 1.5 : 1.5 + Math.min(k + 1, TOP_K + 1) * RISE);
/** Südkante (z) der Terrasse k */
export const stripSouth = (x, k) => hillZ(x) - k * STEP;
/** Stadthöhe ohne Natur: Ebene 1,5 m, Hang in Stufen */
export const cityLevel = (x, z) => stripLevel(stripOf(x, z));

// Straßen der Ebene (Mitte, 4 m breit) von Nord nach Süd; Häuserzeilen stehen nördlich jeder Straße, Front nach Süden
export const PLAIN_ST = [-40, -22, -4, 14, 32, 50, 68, 86];
export const ST_W = 4;
/** Treppengassen am Hang (x-Mitte) */
export const STAIRS = [44, 70, 98, 128];
const h1 = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Gassen (Vicoli, 2,5 m) je Häuserzeile der Ebene: x-Mitten, gleichmäßig mit Zufall */
const VIC = new Map();
export function vicoli(row) {
  if (row === 0) return STAIRS;
  let L = VIC.get(row); if (L) return L;
  L = []; for (let x = 30 + h1(row, 3) * 14; x < CITY_X1 - 8; x += 26 + h1(row, x) * 20) L.push(Math.round(x));
  VIC.set(row, L); return L;
}
export const inQuay = (x, z, pad = 0) => QUAYS.some((q) => x > q.x0 - pad && x < q.x1 + pad && z > q.z0 - pad && z < q.z1 + pad);
export const inDiga = (x, z, pad = 0) => x > DIGA.x0 - pad && x < DIGA.x1 + pad && z > DIGA.z0 - pad && z < DIGA.z1 + pad;
export const isleDist = (x, z) => Math.hypot(x - ISLE.x, (z - ISLE.z) * 1.15) - ISLE.r;
/** Kaimauer-Linie für x (nur östlich vom Fluss, sonst die alte Küste) */
export function napCoast(x, orig) {
  if (x < 16) return orig;
  const q = x >= DARSENA.x0 && x <= DARSENA.x1 ? DARSENA.z : QUAY_Z;
  if (x < 28) { const t = (x - 16) / 12; return orig + (q - orig) * t * t * (3 - 2 * t); }
  return q;
}
/** Liegt der Punkt in der Stadt (Ebene oder Hang)? riverEdge = Ostufer des Flusses an dieser z */
export function cityMask(x, z, riverEdge) {
  const w = Math.max(0, Math.min(1, (x - riverEdge - 6) / 10));
  if (w <= 0) return 0;
  if (z >= hillZ(x)) return w * Math.max(0, Math.min(1, (CITY_X1 + 6 - x) / 6));
  const e = Math.max(0, Math.min(1, (HILL_X1 + 14 - x) / 14)), n = Math.max(0, Math.min(1, (z + 236) / 10));
  return w * e * n;
}
/** Vorstadt am Vesta-Fuß (östlich der Hang-Terrassen): Gelände wird dort in 3-m-Absätze gestuft, damit Häuser stehen können */
export function vorMask(x, z) {
  if (x < HILL_X1 - 4 || x > CITY_X1 + 2 || z > -50 || z < -168) return 0;
  const dv = Math.hypot(x - 175, z + 205);
  const a = Math.min(1, (x - HILL_X1 + 4) / 10), b = Math.min(1, (CITY_X1 + 2 - x) / 8), c = Math.min(1, (dv - 66) / 10), e = Math.min(1, (-50 - z) / 6), f = Math.min(1, (z + 168) / 10);
  return Math.max(0, Math.min(a, b, c, e, f));
}
export const VOR_STEP = 3;
/** Straßenstück der Stadt? 'st' Straße, 'vic' Gasse, 'stair' Treppe, null sonst */
export function streetAt(x, z) {
  const k = stripOf(x, z);
  if (k >= 0) {
    if (k > TOP_K) return null;
    const zs = stripSouth(x, k);
    if (z > zs - ST_W) return 'st';
    if (x < HILL_X1 && STAIRS.some((sx) => Math.abs(x - sx) < 1.6)) return 'stair';
    return null;
  }
  for (const s of PLAIN_ST) if (Math.abs(z - s) < ST_W / 2) return 'st';
  const row = rowOf(z, x); if (row >= 0 && vicoli(row).some((vx) => Math.abs(x - vx) < 1.3)) return 'vic';
  return null;
}
/** Häuserzeile der Ebene, in der z liegt (Index der Straße südlich davon), sonst -1 */
export function rowOf(z, x = 100) {
  if (z < PLAIN_ST[0] - ST_W / 2 && z > hillZ(x)) return 0;
  for (let i = 1; i < PLAIN_ST.length; i++) if (z > PLAIN_ST[i - 1] + ST_W / 2 && z < PLAIN_ST[i] - ST_W / 2) return i;
  return -1;
}
/** Feste Bauplätze großer Bauten (bleiben frei von Häuserzeilen) */
export const LANDMARKS = {
  piazza: { x0: 104, z0: 16, x1: 150, z1: 48 },       // Piazza Grande mit Kolonnade und Basilika
  castello: { x0: 146, z0: 72, x1: 178, z1: 104 },    // Castel Vesta am Hafen
  elmo: { x: 70, z: -206, r: 26 },                    // Sternfestung auf dem Berg
  lungo: { x0: 28, z0: 100, x1: 81, z1: 116 },         // Lungomare (Promenade)
  porto: { x0: 126, z0: 58, x1: 274, z1: 116 },       // Hafengelände hinter den Kais
};
export const CHURCHES = [[58, 24, 0], [96, -32, 1], [182, 22, 2], [228, -14, 0], [62, -108, 1], [112, -153, 2]];
/** Villenviertel auf den Hügeln westlich vom Fluss: Mitte (x, z) und Höhe des eingeebneten Grundstücks */
export const VILLEN = [[-200, -190, 22], [-155, -207, 26], [-100, -214, 27.5], [-55, -205, 26], [-236, -160, 20], [-28, -176, 17]];
