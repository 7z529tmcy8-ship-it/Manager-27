// Welt 10 Terra Grande: hochwertiges Beispielviertel „Centro Histórico“ rund um den Zócalo.
// Geschlossene Häuserzeilen (Blockrandbebauung) mit individuellen Fassaden, Arkaden (Portales) zum Platz,
// Läden und Cafés im Erdgeschoss, schmiedeeiserne Balkone, Dachterrassen oder Ziegeldächer, Innenhöfe (Patios).
// Maßstab: Erdgeschoss 3,8 m, Obergeschoss 3,2 m, Tür 1,1 × 2,3 m, Fenster 0,9 × 1,7 m, Brüstung 1 m.
import { TERRA_OFF, terraRoadAt } from './terra.js';
import * as M from './models.js';
/** Bebauungsstil je Viertel: Geschosse (f0 + Schwellen), Läden, Cafés, Ziegeldach-Anteil, Garten im Hof */
export const STYLES = {
  zentrum: { f0: 1, f1: 0.25, f2: 0.8, shop: 0.38, cafe: 0.15, tile: 0.4 },
  geschaeft: { f0: 2, f1: 0.45, f2: 0.95, shop: 0.62, cafe: 0.12, tile: 0.3 },
  hafenviertel: { f0: 1, f1: 0.2, f2: 0.7, shop: 0.3, cafe: 0.22, tile: 0.5 },
  wohnen: { f0: 1, f1: 0.45, f2: 0.97, shop: 0.08, cafe: 0.04, tile: 0.65, garden: true },
};

const O = TERRA_OFF;
const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const pick = (a, r) => a[Math.floor(r * a.length) % a.length];
const darker = (c, f) => (((c >> 16 & 255) * f) << 16) | (((c >> 8 & 255) * f) << 8) | ((c & 255) * f);
const lighter = (c, f) => { const m = (v) => Math.min(255, Math.round(v + (255 - v) * f)); return (m(c >> 16 & 255) << 16) | (m(c >> 8 & 255) << 8) | m(c & 255); };
// Gedeckte, warme Kolonialfarben (Ocker, Siena, Ziegelrot, Safran, Koralle, Türkis, Indigo, Kalkweiß, Altrosa, Moosgrün)
export const FACADES = [0xd99a4e, 0xc2603e, 0xa8432f, 0xe8b84a, 0xe0846a, 0x3f9a92, 0x4a6aa0, 0xf1e6d2, 0xd98a96, 0x8aa05a, 0xe9cf9a, 0xb86a4a];
const SHUTTERS = [0x2f5a44, 0x2a4a7a, 0x6a2f24, 0x3a7a7a, 0x5a3a22];
const TILES = [0xa9512e, 0xb85d34, 0x9a4a2a];
const AWN = [0xa8322a, 0x2f7a52, 0xd0a030, 0x2a5a9a, 0xc8642a, 0xf2ece0];
const IRON = 0x2a2624, STONE = 0xc9b899, TERR = 0xb86a42;

/**
 * Haus mit Front nach +z (lokal), Mitte unten. w = Breite (Front), d = Tiefe.
 * s: { floors, col, ground: 'door'|'shop'|'cafe'|'arcade', roof: 'flat'|'tile', side: 0|±1 (zweite Fassade an der Ecke), r }
 */
export function casaHQ(b, w, d, s) {
  const r = s.r, col = s.col, trim = lighter(col, 0.45), sh = pick(SHUTTERS, hash(r, 3)), G = s.ground === 'arcade' ? 4.2 : 3.8, U = 3.2;
  const H = G + (s.floors - 1) * U, fz = d / 2;
  const arc = s.ground === 'arcade', inset = arc ? 2.8 : 0;
  // Baukörper (beim Arkadenhaus springt das Erdgeschoss zurück)
  b.box(0, -1.4, 0, w, 1.4, d, darker(col, 0.72));                                           // Fundament am Hang
  b.box(0, 0, -inset / 2, w, G, d - inset, col); if (s.floors > 1) b.box(0, G, 0, w, H - G, d, col);
  b.box(0, 0, fz - inset + 0.01, w + 0.02, 0.6, 0.12, darker(col, 0.72));                    // Sockel
  for (const x of [-w / 2 + 0.18, w / 2 - 0.18]) b.box(x, arc ? G : 0.6, fz + 0.05, 0.36, H - (arc ? G : 0.6), 0.12, trim);   // Pilaster an den Hauskanten
  for (let f = 1; f < s.floors; f++) b.box(0, G + (f - 1) * U - 0.12, fz + 0.08, w, 0.24, 0.2, trim);   // Gesimsbänder
  // Obergeschosse: hohe Fenster mit Rahmung, Fensterläden, teils schmiedeeiserne Balkone
  const bays = Math.max(1, Math.floor((w - 0.8) / 2.3)), bw = (w - 0.8) / bays;
  for (let f = 1; f < s.floors; f++) for (let k = 0; k < bays; k++) {
    const x = -w / 2 + 0.4 + bw * (k + 0.5), y = G + (f - 1) * U + 0.55, bal = hash(r * 7 + f, k) < 0.55;
    b.box(x, y - 0.12, fz + 0.04, 1.18, 2.0, 0.08, trim); b.box(x, y, fz + 0.09, 0.86, 1.72, 0.05, 0x22303a, 'g');
    b.box(x - 0.62, y, fz + 0.1, 0.36, 1.72, 0.06, sh); b.box(x + 0.62, y, fz + 0.1, 0.36, 1.72, 0.06, sh);
    b.box(x, y + 1.72, fz + 0.12, 1.3, 0.14, 0.16, trim);
    if (bal) { b.box(x, y - 0.18, fz + 0.32, 1.5, 0.1, 0.62, STONE); b.box(x, y - 0.08, fz + 0.6, 1.5, 0.9, 0.04, IRON); for (const sx of [-0.73, 0.73]) b.box(x + sx, y - 0.08, fz + 0.33, 0.04, 0.9, 0.56, IRON);
      if (hash(r, f * 3 + k) < 0.6) { b.box(x - 0.5, y - 0.08, fz + 0.45, 0.32, 0.3, 0.26, TERR); b.box(x - 0.5, y + 0.22, fz + 0.45, 0.42, 0.32, 0.34, pick([0x4f8a3a, 0xd83a5a, 0xe86a9a], hash(r, k))); } }
  }
  // Erdgeschoss
  if (arc) {
    // Portales: Säulen mit Bögen (gestufte Bogenlaibung), dahinter Läden/Café
    const n = Math.max(2, Math.round(w / 3.2)), step = w / n;
    for (let k = 0; k <= n; k++) { const x = -w / 2 + k * step; b.box(x, 0, fz - 0.25, 0.5, G - 0.9, 0.5, STONE); b.box(x, 0, fz - 0.25, 0.7, 0.35, 0.7, darker(STONE, 0.85)); }
    for (let k = 0; k < n; k++) { const x = -w / 2 + (k + 0.5) * step; b.box(x, G - 0.9, fz - 0.25, step, 0.9, 0.5, trim); b.box(x - step / 2 + 0.45, G - 1.3, fz - 0.25, 0.4, 0.4, 0.5, trim); b.box(x + step / 2 - 0.45, G - 1.3, fz - 0.25, 0.4, 0.4, 0.5, trim); }
    b.box(0, 0, fz - inset / 2, w, 0.06, inset, 0xd8c8a4);                                     // Boden unter den Arkaden
    for (let k = 0; k < n; k++) { const x = -w / 2 + (k + 0.5) * step; b.box(x, 0.06, fz - inset + 0.05, step * 0.6, 2.6, 0.06, k % 2 ? 0x22303a : 0x5a3a22, k % 2 ? 'g' : 'm'); }
  } else if (s.ground === 'shop' || s.ground === 'cafe') {
    const ow = Math.min(w - 1.4, 4.2);
    b.box(0, 0.6, fz + 0.04, ow, 2.4, 0.06, 0x2a3a44, 'g'); b.box(0, 3.0, fz + 0.06, ow + 0.4, 0.55, 0.1, pick(AWN, hash(r, 9)));   // Schaufenster, Ladenschild
    for (let k = 0; k < Math.floor(ow / 0.7); k++) b.box(-ow / 2 + 0.35 + k * 0.7, 3.12, fz + 0.12, 0.42, 0.3, 0.02, 0xf2ece0);      // Schriftzug (stilisiert)
    b.box(0, 2.75, fz + 0.75, ow + 0.6, 0.1, 1.5, pick(AWN, hash(r, 11)), 'm', { tilt: -0.22 });                                     // Markise
    if (w - ow > 2.2) b.box(w / 2 - 0.75, 0.05, fz + 0.04, 1.0, 2.3, 0.08, 0x5a3a22);
  } else {
    b.box(-w / 2 + 1.4, 0.05, fz + 0.04, 1.1, 2.4, 0.08, 0x5a3a22); b.box(-w / 2 + 1.4, 2.45, fz + 0.06, 1.4, 0.3, 0.1, trim);   // Holztür mit Sturz
    for (let x = -w / 2 + 3.2; x < w / 2 - 0.6; x += 2.2) { b.box(x, 1.1, fz + 0.04, 1.0, 1.5, 0.06, 0x22303a, 'g'); for (let q = -0.4; q <= 0.41; q += 0.2) b.box(x + q, 1.05, fz + 0.12, 0.04, 1.6, 0.04, IRON); b.box(x, 0.98, fz + 0.12, 1.1, 0.06, 0.12, STONE); }   // vergitterte Fenster
  }
  // Ecke: zweite, einfachere Fassade
  if (s.side) { const sx = s.side * (w / 2 + 0.04); for (let f = 1; f < s.floors; f++) for (let z = -d / 2 + 1.4; z < d / 2 - 1; z += 2.4) { const y = G + (f - 1) * U + 0.55; b.box(sx, y - 0.12, z, 0.08, 2.0, 1.18, trim); b.box(sx + s.side * 0.05, y, z, 0.05, 1.72, 0.86, 0x22303a, 'g'); } }
  // Dach
  if (s.roof === 'tile') {
    for (let k = 0; k < 4; k++) b.box(0, H + k * 0.34, 0.15, w + 0.3, 0.36, (d + 0.9) * (1 - k * 0.23), k === 3 ? darker(pick(TILES, hash(r, 5)), 0.85) : pick(TILES, hash(r, 5)));
    b.box(0, H - 0.25, fz + 0.4, w + 0.3, 0.25, 0.5, lighter(col, 0.6));                                                          // Traufe
  } else {
    b.box(0, H, fz - 0.15, w, 1.0, 0.3, col); b.box(0, H, -fz + 0.15, w, 1.0, 0.3, col); for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) b.box(x, H, 0, 0.3, 1.0, d, col); b.box(0, H + 1.0, fz - 0.06, w + 0.04, 0.16, 0.3, trim); b.box(0, H, 0, w - 0.6, 0.06, d - 0.6, 0xc98a62);   // Brüstung, Terrakotta-Fliesen
    if (hash(r, 13) < 0.7) {                                                                                                        // Dachterrasse
      const t = hash(r, 15);
      if (t < 0.35) { b.box(-w / 4, H, -d / 4, 0.08, 2.3, 0.08, 0xd8d8d8); b.box(-w / 4, H + 2.3, -d / 4, 2.4, 0.1, 2.4, pick(AWN, t)); b.box(-w / 4, H, -d / 4, 0.8, 0.75, 0.8, 0xe8e2d0); }
      else if (t < 0.65) { b.box(0, H, -d / 4, w - 1.2, 0.06, 0.04, 0xd8d8d8); for (const x of [-w / 2 + 0.8, w / 2 - 0.8]) b.box(x, H, -d / 4, 0.06, 1.8, 0.06, 0x8a8a84); b.box(0, H + 1.75, -d / 4, w - 1.6, 0.02, 0.02, 0xd8d8d8); for (let x = -w / 2 + 1.4; x < w / 2 - 1; x += 0.9) b.box(x, H + 1.1, -d / 4, 0.5, 0.65, 0.04, pick([0xf2f2ee, 0xc0392b, 0x2f6fd8, 0xe8b030], hash(x, r))); }   // Wäscheleine
      else { for (const x of [-w / 2 + 0.9, w / 2 - 0.9]) { b.box(x, H, d / 2 - 0.9, 0.6, 0.5, 0.6, TERR); b.box(x, H + 0.5, d / 2 - 0.9, 0.8, 0.7, 0.8, 0x4f8a3a); } }   // Kübelpflanzen
      if (hash(r, 17) < 0.5) b.box(w / 2 - 1.1, H, -d / 2 + 1.1, 1.0, 1.3, 1.0, 0x1e1e1e);   // Wassertank (Tinaco)
    }
  }
}

function laurel(b, x, y, z, s = 1) { b.boxM(x, y, z, 0.35, 2.0 * s, 0.35, 0x6a5038); b.boxM(x, y + 1.9 * s, z, 2.8 * s, 1.4 * s, 2.8 * s, 0x3f7a34); b.boxM(x, y + 3.3 * s, z, 2.0 * s, 0.8 * s, 2.0 * s, 0x4a8a3c); b.boxM(x, y + 1.6 * s, z, 2.2 * s, 0.4 * s, 2.2 * s, 0x356a2c); }
function bench(b, x, y, z, rot) { const c = Math.abs(Math.cos(rot)) > 0.5; b.boxM(x, y + 0.42, z, c ? 1.8 : 0.5, 0.08, c ? 0.5 : 1.8, 0x7a5a3a); b.boxM(x, y, z, c ? 1.6 : 0.4, 0.42, c ? 0.4 : 1.6, IRON); }
function cafeTable(b, x, y, z, col, U = 2.4) { b.boxM(x, y, z, 0.8, 0.74, 0.8, 0xe8e2d0); for (const [dx, dz] of [[-0.75, 0], [0.75, 0]]) b.boxM(x + dx, y, z + dz, 0.42, 0.45, 0.42, IRON); if (U) { b.boxM(x, y, z, 0.06, 2.4, 0.06, 0xd8d8d8); b.boxM(x, y + 2.4, z, U, 0.12, U, col); b.boxM(x, y + 2.52, z, U / 2, 0.1, U / 2, col); } }
function stall(b, x, y, z, r) { b.boxM(x, y, z, 2.6, 0.9, 1.3, 0x8a6440); for (const [dx, dz] of [[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.6], [1.2, 0.6]]) b.boxM(x + dx, y, z + dz, 0.08, 2.3, 0.08, 0x6a5038); b.boxM(x, y + 2.3, z, 3.0, 0.1, 1.9, pick(AWN, r));
  for (let k = 0; k < 4; k++) b.boxM(x - 0.9 + k * 0.6, y + 0.9, z, 0.5, 0.28, 0.9, [0xe88a2a, 0xc0392b, 0xe8c04a, 0x7a9a3a, 0xd86a9a][(k + Math.floor(r * 5)) % 5]); }

/** Viertel bauen. Blöcke als [x0, z0, x1, z1] (Plankoordinaten, bis an die Gehwegkante) */
export function buildQuarter({ chunkOf, smallOf, mark, tileTop }, blocks, plaza, isPlaza) {
  const placed = []; let n = 0;
  const G = (px, pz) => [px + O.x, pz + O.z];
  const street = (px, pz) => !!terraRoadAt(...G(px, pz)) || isPlaza(px, pz);
  const put = (px, pz, rot, draw) => { const [gx, gz] = G(px, pz), b = chunkOf(gx, gz); b.at(gx, tileTop(gx, gz), gz, rot, 1); draw(b); b.at(0, 0, 0, 0); };
  blocks.forEach(([x0, z0, x1, z1, ST = STYLES.zentrum], bi) => {
    const W = x1 - x0, Dz = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    // aktive Seiten: dort liegt eine Straße oder der Platz
    const act = { n: street(cx, z0 - 2.5), s: street(cx, z1 + 2.5), w: street(x0 - 2.5, cz), e: street(x1 + 2.5, cz) };
    const D = Math.max(5, Math.min(10, Math.min(W, Dz) / 2 - (Math.min(W, Dz) > 20 ? 1.5 : 0)));
    // Häuserzeilen je Seite: Ecken gehören zur Nord-/Südzeile
    const rows = [];
    if (act.n) rows.push({ a: x0, b: x1, fixed: z0 + D / 2, horiz: true, face: -1 });
    if (act.s) rows.push({ a: x0, b: x1, fixed: z1 - D / 2, horiz: true, face: 1 });
    if (act.w) rows.push({ a: z0 + (act.n ? D : 0), b: z1 - (act.s ? D : 0), fixed: x0 + D / 2, horiz: false, face: -1 });
    if (act.e) rows.push({ a: z0 + (act.n ? D : 0), b: z1 - (act.s ? D : 0), fixed: x1 - D / 2, horiz: false, face: 1 });
    for (const R of rows) {
      let u = R.a, k = 0;
      while (R.b - u > 3.5) {
        const r = hash(bi * 31 + k, R.fixed), rem = R.b - u;
        let w = 5 + Math.floor(r * 4.5); if (rem - w < 4.5) w = rem;                       // letztes Haus füllt die Zeile
        const mid = u + w / 2, q = D / 2 + 9, onPlaza = R.horiz ? isPlaza(mid, R.fixed + R.face * q) : isPlaza(R.fixed + R.face * q, mid);
        const hx = R.horiz ? mid : R.fixed, hz = R.horiz ? R.fixed : mid;
        const rot = R.horiz ? (R.face > 0 ? 0 : Math.PI) : (R.face > 0 ? Math.PI / 2 : -Math.PI / 2);
        // Eckhaus: Seitenfassade zur Querstraße (lokal +x = Welt +x bei Front +z, gespiegelt bei Front −z)
        const corner = !R.horiz ? 0 : (u === R.a && act.w) ? -R.face : (rem === w && act.e) ? R.face : 0;
        const floors = onPlaza ? 2 + (r > 0.35 ? 1 : 0) : ST.f0 + (r > ST.f1 ? 1 : 0) + (r > ST.f2 ? 1 : 0);
        const ground = onPlaza ? 'arcade' : hash(r, 2) < ST.shop ? 'shop' : hash(r, 3) < ST.cafe ? 'cafe' : 'door';
        const spec = { floors, col: pick(FACADES, hash(r, 4)), ground, roof: hash(r, 6) < ST.tile ? 'tile' : 'flat', side: corner, r };
        put(hx, hz, rot, (b) => casaHQ(b, w - 0.04, D, spec));
        placed.push(R.horiz ? [u, R.fixed - D / 2, u + w, R.fixed + D / 2] : [R.fixed - D / 2, u, R.fixed + D / 2, u + w]);
        // Café-Tische vor Cafés (auf dem Gehweg bzw. unter den Arkaden)
        if (ground === 'cafe' || (onPlaza && hash(r, 8) < 0.55)) { const o = onPlaza ? D / 2 - 1.4 : D / 2 + 0.7, ox = R.horiz ? 0 : R.face * o, oz = R.horiz ? R.face * o : 0; const [gx, gz] = G(hx + ox, hz + oz), bb = smallOf(gx, gz); const y = tileTop(gx, gz); const U = onPlaza ? 0 : 1.3; cafeTable(bb, gx - (R.horiz ? 1.1 : 0), y, gz - (R.horiz ? 0 : 1.1), pick(AWN, hash(r, 10)), U); cafeTable(bb, gx + (R.horiz ? 1.6 : 0), y, gz + (R.horiz ? 0 : 1.6), pick(AWN, hash(r, 12)), U); }
        u += w; k++; n++;
      }
    }
    // Innenhof (Patio): Fliesen, Baum, Brunnen oder Kübel; an Seiten ohne Häuser eine Gartenmauer mit Ziegelkappe
    const ix0 = x0 + (act.w ? D : 0), ix1 = x1 - (act.e ? D : 0), iz0 = z0 + (act.n ? D : 0), iz1 = z1 - (act.s ? D : 0);
    if (ix1 - ix0 > 3 && iz1 - iz0 > 3) {
      const [gx, gz] = G((ix0 + ix1) / 2, (iz0 + iz1) / 2), y = tileTop(gx, gz), b = smallOf(gx, gz);
      // Hofboden folgt dem Gelände (2-m-Kacheln): Fliesen im Zentrum, Rasen in den Wohnvierteln
      for (let x = ix0 + 0.1; x < ix1 - 0.1; x += 2) for (let z = iz0 + 0.1; z < iz1 - 0.1; z += 2) { const w = Math.min(2, ix1 - 0.1 - x), d = Math.min(2, iz1 - 0.1 - z), [qx, qz] = G(x + w / 2, z + d / 2); b.boxM(qx, tileTop(qx, qz) - 0.3, qz, w, 0.36, d, ST.garden ? 0x6f9a48 : 0xc98a62); }
      if (ST.garden) { const nT = Math.max(1, Math.floor((ix1 - ix0) * (iz1 - iz0) / 90)); for (let k = 0; k < nT; k++) { const tx = ix0 + 2 + hash(bi, k) * (ix1 - ix0 - 4), tz = iz0 + 2 + hash(k, bi) * (iz1 - iz0 - 4), [qx, qz] = G(tx, tz); if (hash(bi + k, 9) < 0.4) { b.at(qx, tileTop(qx, qz), qz, k); M.palm(b, 18 + k * 3 % 10, bi * 7 + k); b.at(0, 0, 0, 0); } else laurel(b, qx, tileTop(qx, qz), qz, 0.6 + hash(k, 2) * 0.3); } }
      else if ((ix1 - ix0) * (iz1 - iz0) > 60) { b.boxM(gx, y + 0.08, gz, 2.4, 0.5, 2.4, STONE); b.boxM(gx, y + 0.58, gz, 2.0, 0.06, 2.0, 0x3fb6d6, 'g'); b.boxM(gx, y + 0.08, gz, 0.4, 1.4, 0.4, STONE); laurel(b, gx + (ix1 - ix0) / 2 - 2.2, y, gz - (iz1 - iz0) / 2 + 2.2, 0.8); }
      else laurel(b, gx, y, gz, 0.7);
      if (!ST.garden) for (const [x, z] of [[ix0 + 0.8, iz0 + 0.8], [ix1 - 0.8, iz1 - 0.8]]) { const [qx, qz] = G(x, z); b.boxM(qx, y, qz, 0.6, 0.5, 0.6, TERR); b.boxM(qx, y + 0.5, qz, 0.8, 0.7, 0.8, 0x4f8a3a); }
      for (const [on, ax, az, bx, bz] of [[!act.n, x0, z0, x1, z0], [!act.s, x0, z1, x1, z1], [!act.w, x0, z0, x0, z1], [!act.e, x1, z0, x1, z1]]) if (on) { const [p0, q0] = G(ax, az), [p1, q1] = G(bx, bz); b.boxM((p0 + p1) / 2, y, (q0 + q1) / 2, Math.abs(p1 - p0) + 0.4, 2.6, Math.abs(q1 - q0) + 0.4, 0xe9dcc4); b.boxM((p0 + p1) / 2, y + 2.6, (q0 + q1) / 2, Math.abs(p1 - p0) + 0.6, 0.25, Math.abs(q1 - q0) + 0.6, TERR); }
    }
    mark(...G(cx, cz), Math.max(W, Dz) / 2);
  });
  // ---------- Zócalo ----------
  if (plaza) {
    const [a, c0, e, f] = plaza, cx = (a + e) / 2, cz = (c0 + f) / 2, [gx, gz] = G(cx, cz), y = tileTop(gx, gz), b = chunkOf(gx, gz);
    b.boxM(gx, y, gz, e - a, 0.14, f - c0, 0xd9c7a2);                                                                   // Pflaster
    for (let k = -2; k <= 2; k++) { b.boxM(gx + k * (e - a) / 5, y + 0.14, gz, 0.5, 0.02, f - c0 - 2, 0xc2ab84); b.boxM(gx, y + 0.14, gz + k * (f - c0) / 5, e - a - 2, 0.02, 0.5, 0xc2ab84); }
    // Kathedrale am Nordrand mit Atrium
    { const kz = c0 + 10, [qx, qz] = G(cx, kz), K = chunkOf(qx, qz); K.at(qx, y, qz, 0, 1);
      const Wc = 0xeee0c6, Tc = 0xc8a060;
      K.box(0, 0, -1, 14, 12, 16, Wc); K.box(0, 12, -1, 14.4, 0.4, 16.4, Tc); for (let k = 0; k < 3; k++) K.box(0, 12.4 + k * 0.7, -1, 12 - k * 4, 0.7, 16, 0xa9512e);
      K.box(0, 0, 7.1, 9, 14, 0.4, Wc); K.box(0, 14, 7.1, 6, 2.2, 0.4, Wc); K.box(0, 16.2, 7.1, 2.2, 1.2, 0.4, Wc);                   // Schaugiebel
      K.box(0, 0, 7.32, 2.8, 4.6, 0.1, 0x5a3a22); K.box(0, 4.6, 7.32, 2.0, 0.8, 0.1, 0x5a3a22); K.box(0, 4.6, 7.4, 3.6, 0.5, 0.2, Tc); K.box(0, 7.6, 7.35, 2.2, 2.2, 0.1, 0x5a7ab8, 'g');
      for (const s of [-1, 1]) { const x = s * 6; K.box(x, 0, 6, 4, 15, 4, Wc); K.box(x, 15, 6, 4.4, 0.4, 4.4, Tc); K.box(x, 15.4, 6, 3.2, 4, 3.2, Wc); K.box(x, 16.4, 7.62, 1.2, 2.2, 0.06, 0x2a2a2a); K.box(x + s * -1.62, 16.4, 6, 0.06, 2.2, 1.2, 0x2a2a2a); K.box(x, 19.4, 6, 3.6, 0.35, 3.6, Tc); K.box(x, 19.75, 6, 2.4, 1.6, 2.4, 0xd8b04a); K.box(x, 21.35, 6, 1.2, 0.9, 1.2, 0xd8b04a); K.box(x, 22.25, 6, 0.2, 1.2, 0.2, IRON); }
      K.box(0, 0, 10, 18, 0.5, 5, STONE); K.box(0, 0.5, 10, 17, 0.2, 4.6, 0xd9c7a2);                                                   // Atrium-Stufen
      K.at(0, 0, 0, 0); }
    // Großer Brunnen in der Mitte, Musikpavillon versetzt
    { const [qx, qz] = G(cx, cz + 4); b.boxM(qx, y, qz, 8, 0.8, 8, STONE); b.boxM(qx, y + 0.8, qz, 7.2, 0.1, 7.2, 0x3fb6d6, 'g'); b.boxM(qx, y, qz, 1.4, 2.0, 1.4, STONE); b.boxM(qx, y + 2.0, qz, 3.2, 0.4, 3.2, STONE); b.boxM(qx, y + 2.4, qz, 2.8, 0.06, 2.8, 0x3fb6d6, 'g'); b.boxM(qx, y + 2.4, qz, 0.6, 1.4, 0.6, STONE); b.boxM(qx, y + 3.8, qz, 1.0, 0.3, 1.0, STONE); }
    { const [qx, qz] = G(cx + 13, cz + 12); for (let k = 0; k < 8; k++) b.boxM(qx + Math.cos(k * 0.785) * 3.2, y + 0.8, qz + Math.sin(k * 0.785) * 3.2, 0.22, 3.0, 0.22, 0xf2f2ee); b.boxM(qx, y, qz, 8, 0.8, 8, STONE); b.boxM(qx, y + 0.8, qz, 7.4, 0.06, 7.4, 0x8a5a3a); b.boxM(qx, y + 3.8, qz, 8.2, 0.3, 8.2, 0x2f7a5a); b.boxM(qx, y + 4.1, qz, 5.4, 0.8, 5.4, 0x2f7a5a); b.boxM(qx, y + 4.9, qz, 2.2, 0.8, 2.2, 0x2f7a5a); }
    // Lorbeerbäume in Reihen mit Bänken, Marktstände auf der Westseite, Café-Tische an der Ostseite
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { const tz = c0 + 22 + k * 7, tx = cx + sx * ((e - a) / 2 - 5); const [qx, qz] = G(tx, tz); laurel(b, qx, y, qz, 1); bench(b, qx - sx * 2.2, y, qz, Math.PI / 2); }
    // Ring aus Lorbeerbäumen mit Bänken um den Brunnen, Rasenbeete an den Ecken
    for (let k = 0; k < 8; k++) { const ang = k * Math.PI / 4 + Math.PI / 8, [qx, qz] = G(cx + Math.cos(ang) * 10, cz + 4 + Math.sin(ang) * 10); if (Math.hypot(Math.cos(ang) * 10 - 13, Math.sin(ang) * 10 - 8) < 6) continue; laurel(b, qx, y, qz, 0.85); bench(b, qx - Math.cos(ang) * 2, y, qz - Math.sin(ang) * 2, ang); }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const [qx, qz] = G(cx + sx * ((e - a) / 2 - 3.5), cz + sz * ((f - c0) / 2 - 3.5) + (sz < 0 ? 18 : 0)); b.boxM(qx, y + 0.14, qz, 5, 0.3, 5, STONE); b.boxM(qx, y + 0.44, qz, 4.4, 0.06, 4.4, 0x5a8a3c); b.boxM(qx, y + 0.44, qz, 1.2, 0.5, 1.2, 0xd83a5a); }
    for (let k = 0; k < 6; k++) { const [qx, qz] = G(a + 12, c0 + 24 + k * 4); stall(b, qx, y, qz, hash(k, 4)); }
    for (let k = 0; k < 4; k++) { const [qx, qz] = G(e - 10, c0 + 26 + k * 5); cafeTable(b, qx, y, qz, pick(AWN, hash(k, 6))); }
    for (let k = 0; k < 5; k++) { const [qx, qz] = G(cx - 8 + k * 4, f - 4); cafeTable(b, qx, y, qz, pick(AWN, hash(k, 8))); }
    mark(gx, gz, Math.max(e - a, f - c0) / 2); n += 30;
  }
  return { placed, n };
}
