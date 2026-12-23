// Bonuswelt Saint-Valéry: Pariser Stadthäuser (Haussmann-Stil), Boulevard, Rue des Ateliers, Quais, Steinbrücken
// und die ruhige Stadtkulisse für die späteren Phasen. Meter-Boxen (boxM), y = Unterkante.
// Gebäude: Erdgeschoss 4 m mit Läden oder Toreinfahrt, Obergeschosse 3,2 m, Gesims, Mansarde 2,8 m aus grauem Zink
// mit Dachgauben, Schornsteine auf den Brandwänden, schmiedeeiserne Balkone im 2. und obersten Geschoss.
import * as M from './models.js';
import { PY, RIVER, BRIDGES, STREETS, WALK, QUARTER, CONCERT, PARIS_FILL, PARIS_COURTS, parisStreet, parisCityHouses, parisBlocks, PARIS_PLOTS, PARIS_LANDMARKS, FOOTBRIDGE, LAMP_POS } from './paris.js';
import { buildStreetDetails, buildFootbridge } from './parisstreets.js';
import { ALL_RECTS } from '../sim/data.js';
import { footprint } from './parisroof.js';
import { buildEtoile } from './parisetoile.js';
import { buildBasilica, buildTower } from './parislandmarks.js';
import { buildJardin, buildSquare } from './parisparks.js';
import { buildFestSite } from './festsite.js';

const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const pick = (a, r) => a[Math.floor(r * a.length) % a.length];
export const P = {
  stone: [0xe9dfc8, 0xe3d6bb, 0xeee6d2, 0xdfd2b6, 0xe6dcc4], trim: 0xf3ecdc, base: 0xcfc2a6, zinc: 0x8a9298, zinc2: 0x7c848a, slate: 0x5e666e,
  iron: 0x1f2428, glass: 0x2c3a46, door: [0x2f4a3a, 0x3a2a24, 0x1f2f4a, 0x5a2a2a, 0x6a1f2a, 0x1f3f8a, 0x1a1a1e, 0x2a5a3a], chimney: 0xb07a5a, pot: 0xa0603e,
  awning: [0xa8323a, 0x2f5a3a, 0x24406a, 0x8a2a4a, 0xc0803a, 0x1f3f8a, 0x6a2a5a, 0x3a6a6a, 0xd8a03a, 0x2a2a2a], shop: [0x2f4a3a, 0x5a2a2a, 0x1f2f4a, 0x3a3a3a, 0x6a4a2a],
};
// Viertel mit eigenem Grundton: klassisch (Creme), warm (Sand, Ocker, Honig), Künstlerviertel (Rosé, Pfirsich), kühl (Hellgrau, Salbei)
const DISTRICT = [
  [0xe9dfc8, 0xe3d6bb, 0xeee6d2, 0xdfd2b6, 0xf0e8d6],
  [0xe8d2a6, 0xdcc08a, 0xe6c898, 0xd8b884, 0xecd8ac],
  [0xecd0c0, 0xe8c4b0, 0xf0dccc, 0xe4bca4, 0xeed8c4],
  [0xdcdad2, 0xd2d6cc, 0xe2e0d8, 0xc8cebe, 0xd8dccf],
];
/** Fassadenfarbe: Grundton des Viertels (Kacheln à 90 m), dazu selten ein Ausreißer aus einem anderen Viertel */
export function parisStone(x, z, seed) {
  const dk = Math.floor(hash(Math.floor(x / 90) * 7.3, Math.floor(z / 90) * 3.1) * DISTRICT.length), r = hash(seed, 41);
  const pal = r < 0.18 ? DISTRICT[Math.floor(hash(seed, 43) * DISTRICT.length)] : DISTRICT[dk];
  return pick(pal, hash(seed, 1));
}
// Dächer: Zink hell/dunkel, Schiefer blaugrau und anthrazit, selten Ziegel, an Eckhäusern ab und zu Kupfer mit Patina
const ROOFS = [[0x8a9298, 0x7c848a], [0x9aa2a8, 0x8a9298], [0x6e7a86, 0x5e6a76], [0x585e66, 0x4a5058]];
export function parisRoof(seed, corner) {
  const r = hash(seed, 51);
  if (corner && r < 0.1) return [0x5a9a88, 0x7c848a, 0x4a8a78];      // Kupfer mit Patina (nur die Schrägen, flaches Dach bleibt Zink)
  if (r > 0.94) return [0xa0583c, 0x7c848a, 0x8a4a32];               // Ziegel
  return ROOFS[Math.floor(hash(seed, 53) * ROOFS.length)];
}
const SHUTTER = [0x8a9298, 0x7a8e7a, 0x4a6a8a, 0x5e7a6a];
const FLOWER = [0xd83a3a, 0xe86a9a, 0xc82a4a];
const EG = 4, OG = 3.2, MS = 2.8, TILT = 0.36;

// ---------- Französische Details: Trikolore, Straßenschilder, typische Läden ----------
export const TRI = [0x1f3f8a, 0xf4f4f0, 0xc8282e];
/** Trikolore: hängt ab Oberkante y, Streifen ab (x, z) entlang der Achse (ux, uz) */
export function tricolore(b, x, y, z, ux, uz, w = 1.8, h = 1.2) {
  for (let k = 0; k < 3; k++) { const t = (k + 0.5) * w / 3, wv = (k % 2) * 0.07; b.boxM(x + ux * t + uz * wv, y - h, z + uz * t + ux * wv, ux ? w / 3 : 0.05, h, uz ? w / 3 : 0.05, TRI[k]); }
}
/** Fahnenmast mit Trikolore */
export function flagMast(b, x, y, z, ux, uz, H = 8, w = 1.8) {
  b.boxM(x, y, z, 0.16, H, 0.16, 0xd8d8d8, 'c'); b.boxM(x, y + H, z, 0.28, 0.28, 0.28, 0xd8b04a);
  tricolore(b, x + ux * 0.1, y + H - 0.15, z + uz * 0.1, ux, uz, w, w * 0.66);
}
/** Fahne an der Fassade: Stange waagrecht aus der Wand (Normale nx, nz), Fahne hängt darunter */
export function wallFlag(b, x, y, z, nx, nz, L = 2.2) {
  b.boxM(x + nx * L / 2, y, z + nz * L / 2, nx ? L : 0.1, 0.1, nz ? L : 0.1, 0xd8d8d8, 'c'); b.boxM(x + nx * L, y - 0.05, z + nz * L, 0.2, 0.2, 0.2, 0xd8b04a);
  tricolore(b, x + nx * 0.35, y - 0.02, z + nz * 0.35, nx, nz, L - 0.5, 1.4);
}
/** Typische Läden: Schildfarbe und Auslage vor dem Laden (o = Abstand vor der Wand, t = Lage entlang der Fassade) */
const SHOPS = ['boulangerie', 'fromagerie', 'fleuriste', 'patisserie', 'cafe', 'primeur', 'librairie', 'creperie'];
const FASCIA = { boulangerie: 0x7a5230, fromagerie: 0x2f4a3a, fleuriste: 0x3a5a40, patisserie: 0xd890a8, cafe: 0x8a2030, primeur: 0x5a7a2a, librairie: 0x1f2f4a, creperie: 0x24406a };
function shopFront(b, kind, at, box, y0, w, seed) {
  box(0, 0.12, y0 + 3.05, w, 0.6, 0.16, FASCIA[kind]); box(0, 0.22, y0 + 3.2, w * 0.7, 0.28, 0.05, 0xe8d08a, 'e');   // Schild mit goldener Schrift
  const put = (t, o, y, ww, h, dd, c, m) => box(t, o, y0 + y, ww, h, dd, c, m);
  if (kind === 'boulangerie') { put(0, 0.2, 1.0, w * 0.8, 0.08, 0.35, 0xf2efe6); for (let k = 0; k < 6; k++) put(-w * 0.35 + k * w * 0.14, 0.25, 1.08, 0.12, 0.7, 0.12, 0xd8a060); put(w * 0.3, 0.7, 0, 0.6, 0.7, 0.6, 0x8a6440); for (let k = 0; k < 4; k++) put(w * 0.3 - 0.2 + k * 0.13, 0.7, 0.7, 0.1, 0.6, 0.1, 0xd8a060); }
  else if (kind === 'fromagerie') { put(0, 0.75, 0, w * 0.6, 0.85, 0.8, 0x6a4a2a); for (let k = 0; k < 3; k++) put(-w * 0.2 + k * w * 0.2, 0.75, 0.85, 0.55, 0.3, 0.55, [0xf2c94a, 0xe8b830, 0xf4e0a0][k]); put(w * 0.2, 0.75, 1.15, 0.45, 0.25, 0.45, 0xf2c94a); }
  else if (kind === 'fleuriste') { for (let k = 0; k < 6; k++) { const t = -w * 0.38 + k * w * 0.15, o = 0.5 + (k % 2) * 0.45; put(t, o, 0, 0.4, 0.45 + (k % 2) * 0.2, 0.4, 0x3a4a3a); put(t, o, 0.45 + (k % 2) * 0.2, 0.55, 0.4, 0.55, [0xe84a8a, 0xb8322a, 0xf2c23a, 0xf4f4f0, 0xa05ad8, 0xff8a3a][(k + seed) % 6]); } }
  else if (kind === 'patisserie') { put(0, 0.2, 1.0, w * 0.8, 0.08, 0.4, 0xf4f4f0); for (let k = 0; k < 8; k++) put(-w * 0.35 + k * w * 0.1, 0.25, 1.08, 0.18, 0.14, 0.18, [0xf2b8c8, 0xb8e0c8, 0xf2e0a0, 0xc8b8f0][k % 4]); put(0, 0.2, 1.6, w * 0.8, 0.08, 0.4, 0xf4f4f0); for (let k = 0; k < 5; k++) put(-w * 0.3 + k * w * 0.15, 0.25, 1.68, 0.35, 0.3, 0.35, [0xf4f4f0, 0x8a4a2a, 0xe84a8a][k % 3]); }
  else if (kind === 'cafe') { for (let k = 0; k < 2; k++) { const t = -w * 0.25 + k * w * 0.5; put(t, 0.9, 0, 0.08, 0.72, 0.08, 0x2a2a2a); put(t, 0.9, 0.72, 0.65, 0.05, 0.65, 0xd8d0c0); for (const d of [-0.55, 0.55]) { put(t + d, 0.9, 0, 0.4, 0.45, 0.4, 0xb08a50); put(t + d, 0.9 + (d > 0 ? 0.18 : -0.18), 0.45, 0.4, 0.45, 0.06, 0xb08a50); } } }
  else if (kind === 'primeur') { for (let k = 0; k < 4; k++) { const t = -w * 0.33 + k * w * 0.22; put(t, 0.6, 0, 0.75, 0.55, 0.7, 0x9a7a4a); put(t, 0.6, 0.55, 0.65, 0.15, 0.6, [0xc8282e, 0xff8a2a, 0x6ab040, 0xf2c23a][(k + seed) % 4]); } }
  else if (kind === 'librairie') { put(0, 0.7, 0, w * 0.55, 0.9, 0.7, 0x5a3a2a); for (let k = 0; k < 9; k++) put(-w * 0.24 + k * w * 0.06, 0.7, 0.9, w * 0.05, 0.3, 0.55, [0x8a2030, 0x24406a, 0x3a5a40, 0xe8c04a, 0xf4f4f0][k % 5]); }
  else { put(0, 0.12, 1.0, w * 0.5, 0.9, 0.3, 0xe8e0d0); put(0, 0.18, 1.9, w * 0.5, 0.06, 0.4, 0x3a3a3a); put(w * 0.35, 0.8, 0, 0.08, 1.05, 0.08, 0x2a2a2a); put(w * 0.35, 0.8, 1.05, 0.6, 0.05, 0.6, 0xd8d0c0); }
}
/** Blaues Straßenschild an einer Hausecke */
function streetPlate(box, t, y) { box(t, 0.04, y, 1.25, 0.5, 0.06, 0xf4f4f0); box(t, 0.07, y + 0.06, 1.13, 0.38, 0.04, 0x24508a); box(t, 0.09, y + 0.18, 0.8, 0.1, 0.02, 0xf4f4f0); }

/** Mansarde rundum: geneigte Zinkflächen, oben flaches Dach; gauben = Gauben an Straßenseiten */
export function mansard(b, x, z, w, d, y, sides, seed, flatTop = true, roofCol = null) {
  const ins = MS * Math.sin(TILT), RZ = roofCol?.[0] ?? P.zinc, RZ2 = roofCol?.[1] ?? P.zinc2, RG = roofCol?.[2] ?? RZ2;   // RG: Dächer der Gauben
  b.boxM(x, y + MS - 0.05, z, w - 2 * ins, 0.12, d - 2 * ins, P.slate);
  if (flatTop) b.boxM(x, y + MS + 0.05, z, w - 2 * ins - 0.6, 0.08, d - 2 * ins - 0.6, RZ2);
  // vier Schrägen (tilt kippt die Platte nach innen)
  b.boxM(x, y, z + d / 2 - 0.15, w, MS / Math.cos(TILT), 0.3, RZ, 'm', { tilt: -TILT });
  b.boxM(x, y, z - d / 2 + 0.15, w, MS / Math.cos(TILT), 0.3, RZ, 'm', { tilt: TILT });
  b.boxM(x + w / 2 - 0.15, y, z, d, MS / Math.cos(TILT), 0.3, RZ, 'm', { tilt: -TILT, yaw: Math.PI / 2 });
  b.boxM(x - w / 2 + 0.15, y, z, d, MS / Math.cos(TILT), 0.3, RZ, 'm', { tilt: TILT, yaw: Math.PI / 2 });
  // Gauben (Dachfenster mit kleinem Dach) auf den Straßenseiten
  for (const sd of sides) {
    const along = sd === 'n' || sd === 's', len = along ? w : d, n = Math.max(1, Math.floor((len - 2) / 3.2));
    for (let k = 0; k < n; k++) {
      const t = -len / 2 + 1 + (k + 0.5) * (len - 2) / n, nx = sd === 'e' ? 1 : sd === 'w' ? -1 : 0, nz = sd === 's' ? 1 : sd === 'n' ? -1 : 0;
      const px = along ? x + t : x + nx * (w / 2 - 0.55), pz = along ? z + nz * (d / 2 - 0.55) : z + t;
      b.boxM(px, y + 0.3, pz, along ? 1.3 : 1.1, 1.7, along ? 1.1 : 1.3, P.trim);
      b.boxM(px + nx * 0.56, y + 0.55, pz + nz * 0.56, along ? 0.8 : 0.06, 1.1, along ? 0.06 : 0.8, P.glass, 'w');
      b.boxM(px, y + 2.0, pz, along ? 1.5 : 1.3, 0.35, along ? 1.3 : 1.5, RG);
    }
  }
  // Schornsteine auf den Brandwänden (Ost/West)
  const cs = hash(seed, 9) > 0.3 ? [-1, 1] : [1];
  for (const sx of cs) { const cx = x + sx * (w / 2 - 0.8), cz = z + (hash(seed, sx) - 0.5) * d * 0.4; b.boxM(cx, y + MS - 0.3, cz, 1.1, 2.0, 2.6, P.chimney); for (let k = 0; k < 4; k++) b.boxM(cx, y + MS + 1.7, cz - 0.9 + k * 0.6, 0.3, 0.45, 0.3, P.pot); }
}

/** Pariser Stadthaus. fronts: Straßenseiten ('n','s','e','w'). floors = Obergeschosse (1–3). opts.shop: Läden im EG */
export function hausmann(b, x0, z0, x1, z1, fronts, floors, seed, opts = {}) {
  const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2, y0 = opts.y ?? PY;
  const col = opts.col ?? parisStone(x, z, seed), H = EG + floors * OG;
  b.boxM(x, y0, z, w, H, d, col);
  b.boxM(x, y0, z, w + 0.06, 0.6, d + 0.06, P.base);                                    // Sockel
  b.boxM(x, y0 + EG - 0.35, z, w + 0.2, 0.35, d + 0.2, P.trim);                          // Gurtgesims über dem EG
  b.boxM(x, y0 + H - 0.45, z, w + 0.45, 0.45, d + 0.45, P.trim);                         // Kranzgesims
  b.boxM(x, y0 + H - 0.75, z, w + 0.25, 0.3, d + 0.25, darkerC(col));
  const balc2 = floors >= 2 ? 1 : 0, top = floors;                                        // Balkone: 2. OG (Etage noble) und oberstes OG
  for (const sd of fronts) {
    const along = sd === 'n' || sd === 's', len = along ? w : d, nx = sd === 'e' ? 1 : sd === 'w' ? -1 : 0, nz = sd === 's' ? 1 : sd === 'n' ? -1 : 0;
    const fx = (t, off = 0.03) => (along ? x + t : x + nx * (w / 2 + off)), fz = (t, off = 0.03) => (along ? z + nz * (d / 2 + off) : z + t);
    const n = Math.max(1, Math.round((len - 1.4) / 3)), step = (len - 1.4) / n;
    // Erdgeschoss: Fugen (Rustika), Läden mit Markise oder Fenster, mittig eine Toreinfahrt
    for (let k = 1; k < 4; k++) b.boxM(fx(0, 0.05), y0 + k, fz(0, 0.05), along ? len : 0.05, 0.08, along ? 0.05 : len, darkerC(col, 0.9));
    const door = Math.floor(n / 2);
    for (let k = 0; k < n; k++) {
      const t = -len / 2 + 0.7 + (k + 0.5) * step;
      if (k === door && !opts.noDoor) {                     // Porte-cochère
        b.boxM(fx(t, 0.06), y0, fz(t, 0.06), along ? 2.4 : 0.1, 3.3, along ? 0.1 : 2.4, pick(P.door, hash(seed, 3)));
        b.boxM(fx(t, 0.09), y0 + 3.3, fz(t, 0.09), along ? 2.8 : 0.12, 0.35, along ? 0.12 : 2.8, P.trim);
        continue;
      }
      if (opts.shop) {                                       // Ladenfront mit Markise
        const sc = pick(P.shop, hash(seed + k, 4)), aw = pick(P.awning, hash(seed + k, 5));
        b.boxM(fx(t, 0.05), y0 + 0.4, fz(t, 0.05), along ? step - 0.5 : 0.08, 2.8, along ? 0.08 : step - 0.5, P.glass, 'w');
        b.boxM(fx(t, 0.08), y0 + 3.2, fz(t, 0.08), along ? step - 0.3 : 0.1, 0.5, along ? 0.1 : step - 0.3, sc);
        b.boxM(fx(t, 0.9), y0 + 2.75, fz(t, 0.9), along ? step - 0.5 : 1.6, 0.1, along ? 1.6 : step - 0.5, aw, 'm', along ? { tilt: nz * -0.25 } : { tilt: nx * -0.25, yaw: Math.PI / 2 });
      } else {
        b.boxM(fx(t), y0 + 1.1, fz(t), along ? 1.1 : 0.06, 2.2, along ? 0.06 : 1.1, P.glass, 'w');
        b.boxM(fx(t, 0.06), y0 + 1.0, fz(t, 0.06), along ? 1.4 : 0.08, 0.12, along ? 0.08 : 1.4, P.trim);
      }
    }
    // Obergeschosse: hohe Fenster mit Faschen, Brüstungsgitter, durchgehende Balkone
    for (let f = 0; f < floors; f++) {
      const wy = y0 + EG + f * OG + 0.55, longB = (f === balc2 && floors >= 2) || f === top - 1;
      b.boxM(fx(0, 0.04), y0 + EG + f * OG - 0.1, fz(0, 0.04), along ? len : 0.05, 0.14, along ? 0.05 : len, P.trim);   // Gurtgesims
      for (let k = 0; k < n; k++) {
        const t = -len / 2 + 0.7 + (k + 0.5) * step;
        b.boxM(fx(t), wy, fz(t), along ? 1.1 : 0.06, 2.1, along ? 0.06 : 1.1, P.glass, 'w');
        b.boxM(fx(t, 0.05), wy + 2.1, fz(t, 0.05), along ? 1.45 : 0.1, 0.25, along ? 0.1 : 1.45, P.trim);            // Verdachung
        for (const s of [-0.68, 0.68]) b.boxM(fx(t + s, 0.05), wy, fz(t + s, 0.05), along ? 0.18 : 0.08, 2.1, along ? 0.08 : 0.18, P.trim);
        if (!longB) { b.boxM(fx(t, 0.25), wy, fz(t, 0.25), along ? 1.3 : 0.06, 0.8, along ? 0.06 : 1.3, P.iron); }      // französisches Fenster
      }
      if (longB) {   // durchgehender Balkon mit Gitter
        b.boxM(fx(0, 0.5), wy - 0.18, fz(0, 0.5), along ? len - 0.8 : 1, 0.16, along ? 1 : len - 0.8, P.trim);
        for (const ry of [0.05, 0.5, 0.9]) b.boxM(fx(0, 0.98), wy - 0.02 + ry, fz(0, 0.98), along ? len - 0.8 : 0.06, 0.07, along ? 0.06 : len - 0.8, P.iron);   // Geländer aus drei Stäben (Fenster bleiben sichtbar)
        for (let q = 0; q < n; q++) { const tq = -len / 2 + 0.7 + q * step; b.boxM(fx(tq, 0.98), wy - 0.02, fz(tq, 0.98), 0.06, 0.95, 0.06, P.iron); }
        b.boxM(fx(0, 0.98), wy + 0.9, fz(0, 0.98), along ? len - 0.8 : 0.08, 0.06, along ? 0.08 : len - 0.8, P.iron);
        if (hash(seed, f + 20) > 0.5) for (let k = 0; k < n; k += 2) { const t = -len / 2 + 0.7 + (k + 0.5) * step; b.boxM(fx(t + 0.5, 0.75), wy - 0.02, fz(t + 0.5, 0.75), 0.4, 0.4, 0.4, hash(seed, k) > 0.5 ? 0xb0302a : 0x3f7a34); }
      }
    }
  }
  if (!opts.noRoof) mansard(b, x, z, w, d, y0 + H, fronts, seed, true, parisRoof(seed, fronts.length > 1));
  return y0 + H;
}
const darkerC = (c, f = 0.86) => M.darker(c, f);

// ---------- Straßenmöbel ----------
export function planeTree(b, x, z, s = 1) {
  b.boxM(x, PY, z, 0.5 * s, 5 * s, 0.5 * s, 0x8a7a62);
  for (const [dx, dy, dz, r] of [[0, 4.6, 0, 4.2], [-1.2, 5.6, 0.8, 3], [1.1, 5.8, -0.7, 3.2], [0.2, 6.8, 0.1, 2.6]]) b.boxM(x + dx * s, PY + dy * s, z + dz * s, r * s, 2.2 * s, r * s, dy > 6 ? 0x5f8f3e : 0x4f7f36);
  b.boxM(x, PY + 0.01, z, 1.6, 0.06, 1.6, 0x3a3a36);   // Baumgitter
}
export function lamp(b, x, z) {
  LAMP_POS.push([x, PY + 4.6, z]);
  b.boxM(x, PY, z, 0.5, 0.5, 0.5, 0x2a3a30); b.boxM(x, PY, z, 0.16, 4.4, 0.16, 0x2a3a30);
  b.boxM(x, PY + 4.3, z, 0.5, 0.7, 0.5, 0xffe2a8, 'e'); b.boxM(x, PY + 5.0, z, 0.7, 0.2, 0.7, 0x2a3a30);
}
export function bench(b, x, z, along) { b.boxM(x, PY + 0.45, z, along ? 1.8 : 0.5, 0.1, along ? 0.5 : 1.8, 0x3a5a40); b.boxM(x, PY, z, along ? 1.6 : 0.4, 0.45, along ? 0.4 : 1.6, 0x2a2a2a); }
export function cafe(b, x, z, n, along, aw) {   // Café-Terrasse: runde Tische, Bistro-Stühle
  for (let k = 0; k < n; k++) {
    const px = along ? x + k * 2.2 : x, pz = along ? z : z + k * 2.2;
    b.boxM(px, PY, pz, 0.12, 0.72, 0.12, P.iron); b.boxM(px, PY + 0.72, pz, 0.7, 0.05, 0.7, 0xd8d0c0);
    for (const [dx, dz] of [[-0.6, 0], [0.6, 0]]) { const cx = px + (along ? dx : dz), cz = pz + (along ? dz : dx); b.boxM(cx, PY, cz, 0.4, 0.45, 0.4, aw); b.boxM(cx + (along ? dx * 0.3 : 0), PY + 0.45, cz + (along ? 0 : dx * 0.3), along ? 0.06 : 0.4, 0.45, along ? 0.4 : 0.06, aw); }
  }
}
export function kiosk(b, x, z) {   // Litfaßsäule / Zeitungskiosk
  b.boxM(x, PY, z, 1.6, 3.2, 1.6, 0x2f4a3a); b.boxM(x, PY + 0.4, z, 1.68, 2.4, 1.68, 0xe8d8a0); for (let k = 0; k < 4; k++) b.boxM(x, PY + 0.6 + k * 0.6, z, 1.72, 0.35, 1.72, [0xc0392b, 0x2f5fa8, 0xe8a83a, 0x3a8a5a][k]);
  b.boxM(x, PY + 3.2, z, 1.9, 0.3, 1.9, 0x2f4a3a); b.boxM(x, PY + 3.5, z, 1.2, 0.6, 1.2, 0x2f4a3a); b.boxM(x, PY + 4.1, z, 0.3, 0.4, 0.3, 0x2f4a3a);
}
export function metro(b, x, z, along) {   // Metro-Eingang: Treppe nach unten, grünes Geländer, Bogen mit zwei Leuchten
  const L = 6, W = 2.6;
  b.boxM(x, PY - 0.02, z, along ? L : W, 0.06, along ? W : L, 0x2a2a2a);
  for (let k = 0; k < 6; k++) b.boxM(along ? x - L / 2 + 0.5 + k * 0.9 : x, PY - 0.3 - k * 0.3, along ? z : z - L / 2 + 0.5 + k * 0.9, along ? 0.9 : W - 0.3, 0.3, along ? W - 0.3 : 0.9, 0x9a9488);
  for (const s of [-1, 1]) { const ox = along ? 0 : s * W / 2, oz = along ? s * W / 2 : 0; b.boxM(x + ox, PY, z + oz, along ? L : 0.1, 1.0, along ? 0.1 : L, 0x2f5a3e); b.boxM(x + ox, PY + 1.0, z + oz, along ? L : 0.14, 0.08, along ? 0.14 : L, 0x2f5a3e); }
  const ex = along ? x - L / 2 : x, ez = along ? z : z - L / 2;
  for (const s of [-1, 1]) { const ox = along ? 0 : s * W / 2, oz = along ? s * W / 2 : 0; b.boxM(ex + ox, PY, ez + oz, 0.18, 3.2, 0.18, 0x2f5a3e); b.boxM(ex + ox, PY + 3.2, ez + oz, 0.45, 0.6, 0.45, 0xff9a3a, 'e'); }
  b.boxM(ex, PY + 2.9, ez, along ? 0.12 : W, 0.5, along ? W : 0.12, 0xe8d8a0); b.boxM(ex, PY + 3.05, ez, along ? 0.14 : W * 0.6, 0.2, along ? W * 0.6 : 0.14, 0x2f5a3e);
}
function graffiti(b, x, y, z, nx, nz, len, seed) {   // bunte Flächen und Schriftzüge an der Wand (abstrakt, keine echten Namen)
  const cols = [0xe84a8a, 0x3ac0e8, 0xf2d23a, 0x7ae84a, 0xa05aff, 0xff7a2a, 0xf2f2f2, 0x1a1a1a];
  for (let k = 0; k < 9; k++) {
    const t = (hash(seed, k) - 0.5) * (len - 2), h = 0.4 + hash(k, seed) * 1.4, ww = 0.6 + hash(seed + k, 3) * 2.2, yy = y + 0.3 + hash(k, seed + 2) * 2.2;
    b.boxM(x + (nz ? t : nx * 0.04), yy, z + (nx ? t : nz * 0.04), nz ? ww : 0.04, h, nx ? ww : 0.04, cols[(k + seed) % cols.length]);
  }
}
function scaffold(b, x0, z, x1, y0, H, nz) {   // Baugerüst vor einer Fassade (Südseite nz=1 / Nordseite nz=-1)
  const zz = z + nz * 1.0;
  for (let x = x0; x <= x1 + 0.01; x += 2.5) for (const o of [0, 1.1]) b.boxM(x, y0, zz + nz * o, 0.08, H, 0.08, 0xb8bcc0);
  for (let y = y0 + 2; y < y0 + H; y += 2) { b.boxM((x0 + x1) / 2, y, zz + nz * 0.55, x1 - x0, 0.08, 1.25, 0xa87a4a); b.boxM((x0 + x1) / 2, y + 1, zz + nz * 1.1, x1 - x0, 0.06, 0.06, 0xd8dcd0); }
  b.boxM((x0 + x1) / 2, y0 + H * 0.45, zz + nz * 1.2, x1 - x0, H * 0.5, 0.04, 0x3a8a5a, 'g');   // grünes Netz
}

/** Erstellt das Testviertel, die Quais und Brücken und die Stadtkulisse */
export function buildParisCity({ chunkOf, smallOf, mark, tileTop, free, reserved = [] }) {
  let n = 0; RESERVED.length = 0; RESERVED.push(...reserved); LAMP_POS.length = 0;
  const H = (x0, z0, x1, z1, fronts, floors, seed, o) => { const b = chunkOf((x0 + x1) / 2, (z0 + z1) / 2); hausmann(b, x0, z0, x1, z1, fronts, floors, seed, o); mark((x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2); n++; };
  // Häuserzeile: teilt eine Strecke in einzelne Häuser verschiedener Breite und Höhe
  const row = (x0, z0, x1, z1, fronts, seed, o = {}) => {
    const along = x1 - x0 > z1 - z0, L = along ? x1 - x0 : z1 - z0; let a = 0, k = 0;
    while (a < L - 0.5) { const w = Math.min(L - a, 12 + hash(seed, k) * 8), fl = o.floors ?? (1 + Math.floor(hash(k, seed) * 3)); if (L - a - w < 7) { H(along ? x0 + a : x0, along ? z0 : z0 + a, along ? x1 : x1, along ? z1 : z0 + L, fronts, fl, seed * 31 + k, o); break; }
      H(along ? x0 + a : x0, along ? z0 : z0 + a, along ? x0 + a + w : x1, along ? z1 : z0 + a + w, fronts, fl, seed * 31 + k, o); a += w; k++; }
  };
  // ---------- Westblock (jenseits der Rue des Ateliers): Blockrand im Norden, Innenhof, kaufbare Häuser im Süden (Farm) ----------
  // Hinterhof: Bäume, Mülltonnen, Fahrräder
  { const b = chunkOf(-190, -62); for (const [x, z] of [[-196, -80], [-184, -50], [-192, -40]]) planeTree(b, x, z, 0.8); for (let k = 0; k < 4; k++) b.boxM(-200 + k * 1.3, PY, -88, 1.1, 1.2, 0.9, [0x2f5a3a, 0x3a3a3a, 0xe8c04a, 0x2f5a3a][k]); }
  // ---------- Hof-Viertel: Blockrand-Häuser zwischen Dachfeldern und Betriebsgebäuden (parisfarm.js), begrünte Innenhöfe ----------
  for (const [x0, z0, x1, z1, f, seed, o] of PARIS_FILL) row(x0, z0, x1, z1, f, seed, o ?? {});
  for (const [x0, z0, x1, z1] of PARIS_COURTS) {
    const b = chunkOf((x0 + x1) / 2, (z0 + z1) / 2), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    b.boxM(cx, PY, cz, x1 - x0 - 2, 0.05, z1 - z0 - 2, 0xd2c8b4);
    for (const [x, z] of [[x0 + 4, z0 + 4], [x1 - 4, z1 - 4], [x0 + 4, z1 - 4], [x1 - 4, z0 + 4]]) planeTree(b, x, z, 0.7);
    b.boxM(cx, PY, cz, 4, 0.6, 4, 0xcfc3a6); b.boxM(cx, PY + 0.6, cz, 3.4, 0.08, 3.4, 0x5ab0c8, 'g'); b.boxM(cx, PY, cz, 0.6, 1.8, 0.6, 0xcfc3a6);   // Brunnen
    bench(b, cx - 5, cz, false); bench(b, cx + 5, cz, false);
    for (let k = 0; k < 3; k++) b.boxM(x0 + 2 + k * 1.2, PY, z1 - 1.6, 1, 1.1, 0.8, [0x2f5a3a, 0x3a3a3a, 0xe8c04a][k]);
  }
  // ---------- Südblock: Ecke Boulevard / Rue des Ateliers, Quai-Zeile, Eckhaus mit Dachkonzert ----------
  // Eckhaus mit Dachkonzert: vier Geschosse, Dachterrasse statt Mansarde (Bühne kommt aus concert.js)
  { const C = CONCERT, b = chunkOf(C.x, C.z); hausmann(b, C.x0, C.z0, C.x1, C.z1, ['n', 'e', 's'], 3, 77, { shop: true, noRoof: true });
    for (const x of [C.x0 + 6, C.x, C.x1 - 6]) wallFlag(b, x, PY + EG + OG + 2.4, C.z0, 0, -1);   // Trikoloren über dem Eingang
    const top = PY + EG + 3 * OG; b.boxM(C.x, top, C.z, C.x1 - C.x0 - 0.2, 0.15, C.z1 - C.z0 - 0.2, 0x8a8478);
    for (const [x, z, w, d] of [[C.x, C.z0 + 0.2, C.x1 - C.x0, 0.4], [C.x, C.z1 - 0.2, C.x1 - C.x0, 0.4], [C.x0 + 0.2, C.z, 0.4, C.z1 - C.z0], [C.x1 - 0.2, C.z, 0.4, C.z1 - C.z0]]) { b.boxM(x, top, z, w, 1.0, d, P.trim); b.boxM(x, top + 1.0, z, w + 0.1, 0.12, d + 0.1, P.base); }
    mark(C.x, C.z, 18); n++; }
  // Westlicher Südblock (zwischen Rue de la Fontaine und Rue des Ateliers)
  // ---------- Boulevard Saint-Valéry im Testviertel: Platanen, Laternen, Bänke, Kiosk, Metro, Café-Terrassen ----------
  { const xa = QUARTER[0], xb = QUARTER[2];
    for (let x = xa + 4; x < xb; x += 9) for (const z of [43.9, 56.1]) { const b = chunkOf(x, z); if (Math.abs(x + 159) < 8 || Math.abs(x - 5) < 8 || Math.abs(x + 78) < 7) continue; if (Math.round(x / 9) % 2) planeTree(b, x, z); else lamp(b, x, z); }
    let b = chunkOf(-120, 50); kiosk(b, -128, 56.3); metro(b, -96, 56.0, true); bench(b, -138, 56.4, true); bench(b, -60, 43.6, true);
    cafe(b, -150, 57.3, 5, true, 0xa8323a); cafe(b, -136, 57.3, 4, true, 0x24406a); cafe(b, -208, 57.3, 6, true, 0x2f5a3a); cafe(b, -46, 57.3, 6, true, 0x8a2a4a); cafe(b, -66, 42.8, 6, true, 0x2f5a3a); cafe(b, -36, 42.8, 5, true, 0xa8323a);
    // Zebrastreifen an den Kreuzungen
    for (const x of [-159, 5, -221, -78]) for (let k = 0; k < 6; k++) { b = chunkOf(x, 50); b.boxM(x + (k - 2.5) * 1.4, PY + 0.02, 50, 0.7, 0.02, 7, 0xeeeeea); }
    for (const z of [40, 60]) for (const x of [-159, 5]) for (let k = 0; k < 4; k++) { b = chunkOf(x, z); b.boxM(x, PY + 0.02, z + (k - 1.5) * 1.1, 6, 0.02, 0.5, 0xeeeeea); }
    // Mittellinie
    for (let x = xa; x < xb; x += 6) { b = chunkOf(x, 50); b.boxM(x, PY + 0.02, 50, 3, 0.02, 0.15, 0xeeeeea); }
  }
  // ---------- Rue des Ateliers: Kopfsteinpflaster, Graffiti, Baugerüst, Container, kleine Läden ----------
  { let b = chunkOf(-159, -60);
    graffiti(b, -164.02, PY, -60, 1, 0, 30, 3); graffiti(b, -164.02, PY, -47, 1, 0, 10, 7); graffiti(b, -176.03 + 12, PY, -84, 1, 0, 16, 11);
    graffiti(b, -153.98, PY, 82, -1, 0, 18, 5);
    scaffold(b, -214, -108, -200, PY, 13, -1);                     // Gerüst an der Rue du Nord
    b = chunkOf(-190, -60); b.boxM(-192, PY, -60, 2.2, 1.6, 4.2, 0xd0782a); b.boxM(-192, PY + 1.6, -60, 2.0, 0.6, 4.0, 0x8a7a6a);   // Bauschuttcontainer im Hinterhof
    b = chunkOf(-207, -109); for (let k = 0; k < 4; k++) b.boxM(-215 + k * 4.5, PY, -109.3, 0.4, 0.7, 0.4, k % 2 ? 0xf2f2ee : 0xe8602a);   // Leitkegel am Gerüst
    for (let k = 0; k < 5; k++) { b = chunkOf(-162, -70 + k * 3); b.boxM(-162.6, PY, -70 + k * 3, 0.5, 1.0, 1.6, [0x3a8a3a, 0xe8a83a, 0xc0392b, 0x3a8a3a, 0xe8c04a][k]); }   // Obstkisten der Épicerie
    for (let k = 0; k < 6; k++) { b = chunkOf(-155.2, -90 + k * 1.1); b.boxM(-155.2, PY + 0.4, -90 + k * 1.1, 0.06, 0.9, 1.2, 0x2a2a2a); }   // Fahrräder (vereinfacht)
    for (let z = -110; z < 98; z += 14) { if (z > 38 && z < 62) continue; b = chunkOf(-155.4, z); lamp(b, -155.4, z); }
  }
  // ---------- Fluss: Quaimauern, Uferpromenade, Bäume, Bücherkisten, Treppen, Hausboote ----------
  for (let x = -280; x < 280; x += 10) {
    const b = chunkOf(x + 5, (RIVER.z0 + RIVER.z1) / 2);
    for (const [zq, s] of [[RIVER.quayN, 1], [RIVER.quayS, -1]]) {
      if (BRIDGES.some((q) => Math.abs(x + 5 - q.x) < q.w / 2 + 5) || Math.abs(x + 5 - FOOTBRIDGE.x) < 3) { b.boxM(x + 5, RIVER.low, zq, 10, PY - RIVER.low, 0.6, 0xcfc3a6); continue; }
      b.boxM(x + 5, RIVER.low, zq, 10, PY - RIVER.low + 0.9, 0.6, 0xcfc3a6); b.boxM(x + 5, PY + 0.9, zq, 10, 0.18, 0.8, 0xe2d8c0);   // Brüstung
      const zw = s > 0 ? RIVER.z0 : RIVER.z1; b.boxM(x + 5, -1.4, zw, 10, RIVER.low + 1.4, 0.8, 0xbfb398);                             // Kaimauer unten
      if (Math.round(x / 10) % 2 === 0) for (const dx of [2.6, 5, 7.4]) {   // Bücherkisten der Bouquinistes auf der Brüstung, manche geöffnet
        const bx = x + dx, open = hash(bx, zq) > 0.45;
        b.boxM(bx, PY + 1.08, zq, 2.2, 0.7, 0.7, 0x2f5a3e);
        if (open) { for (let k = 0; k < 5; k++) b.boxM(bx - 0.88 + k * 0.44, PY + 1.78, zq, 0.36, 0.22, 0.5, [0xc0392b, 0xe8c04a, 0x2f5fa8, 0xf2f2ee, 0x3a8a5a][(k + Math.round(bx)) % 5]); b.boxM(bx, PY + 1.78, zq + s * 0.45, 2.3, 0.9, 0.08, 0x2f5a3e, 'm', { tilt: s * 0.35 }); }
        else b.boxM(bx, PY + 1.78, zq, 2.3, 0.1, 0.8, 0x2f5a3e);
      }
      if (Math.round(x / 10) % 2 === 0) planeTree(b, x + 5, zq - s * 3.5, 0.9);
      if (Math.round(x / 10) % 7 === 3) for (let k = 0; k < 8; k++) b.boxM(x + 2 + k * 0.45, RIVER.low + (PY - RIVER.low) * (1 - k / 8), zq + s * 1.6, 0.45, (PY - RIVER.low) / 8 + 0.02, 1.8, 0xb8ac90);   // Treppe hinab
    }
  }
  // Hausboote (Péniches) am Nordufer
  // Hausboote (Péniches) an beiden Ufern: Rumpf, Deck, Wohnaufbau mit Fenstern zur Flussmitte, Topfpflanzen
  for (const [x, c, sd] of [[-190, 0x2f4a3a, 1], [-60, 0x5a2a2a, 1], [110, 0x1f2f4a, 1], [-150, 0x3a2f4a, -1], [60, 0x2f4a3a, -1], [230, 0x6a3a2a, -1]]) { const z = sd > 0 ? RIVER.z0 + 3.5 : RIVER.z1 - 3.5, b = chunkOf(x, z); b.boxM(x, 0.0, z, 22, 1.1, 4.2, c); b.boxM(x, 1.1, z, 22, 0.15, 4.2, 0x8a6a44); b.boxM(x + 2, 1.25, z, 12, 1.8, 3.2, 0xe8e0cc); for (let k = 0; k < 5; k++) b.boxM(x - 3 + k * 2.4, 1.85, z + sd * 1.62, 1, 0.8, 0.06, P.glass, 'w'); for (let k = 0; k < 4; k++) b.boxM(x - 8 + k * 1.2, 1.25, z, 0.6, 0.5, 0.6, 0x3f7a34); }
  // ---------- Steinbrücken mit drei Bögen ----------
  for (const B of BRIDGES) {
    const b = chunkOf(B.x, (RIVER.z0 + RIVER.z1) / 2), z0 = RIVER.quayN - 1, z1 = RIVER.quayS + 1, L = z1 - z0, zc = (z0 + z1) / 2, stone = 0xd6cbb2, stone2 = 0xc8bc9f;
    // Fahrbahn (leicht gewölbt) aus Abschnitten
    for (let k = 0; k < 12; k++) { const z = z0 + (k + 0.5) * L / 12, t = (z - zc) / (L / 2), y = PY + 1.2 * (1 - t * t); b.boxM(B.x, y - 0.6, z, B.w, 0.62, L / 12 + 0.05, 0x8e8578); b.boxM(B.x, y - 2.2, z, B.w + 0.6, 1.6, L / 12 + 0.05, stone);
      for (const s of [-1, 1]) { b.boxM(B.x + s * (B.w / 2 - 0.2), y, z, 0.4, 1.0, L / 12 + 0.05, stone2); b.boxM(B.x + s * (B.w / 2 - 1.1), y, z, 1.4, 0.12, L / 12 + 0.05, 0xb9b4aa); } }
    // Pfeiler und Bögen
    const spans = [RIVER.z0, RIVER.z0 + 10, RIVER.z0 + 20, RIVER.z1];
    for (const zp of [RIVER.z0 + 10, RIVER.z0 + 20]) { b.boxM(B.x, -1.4, zp, B.w + 0.8, 3.0, 2.6, stone2); b.boxM(B.x, -1.4, zp, B.w + 1.6, 1.4, 1.6, stone2); }
    for (let i = 0; i < 3; i++) { const za = spans[i], zb = spans[i + 1], c = (za + zb) / 2, r = (zb - za) / 2 - 0.2;
      for (let k = 1; k < 8; k++) { const a = (k / 8) * Math.PI, zz = c - Math.cos(a) * r, yy = 1.6 + Math.sin(a) * 1.3, top = PY + 1.2 * (1 - ((zz - zc) / (L / 2)) ** 2) - 0.6;
        b.boxM(B.x, yy, zz, B.w + 0.62, Math.max(0.2, top - yy), r / 3.2, stone); } }
    for (const s of [-1, 1]) for (const z of [z0 + 4, zc, z1 - 4]) { const t = (z - zc) / (L / 2), y = PY + 1.2 * (1 - t * t); b.boxM(B.x + s * (B.w / 2 - 0.2), y + 1.0, z, 0.3, 3.6, 0.3, 0x2a3a30); b.boxM(B.x + s * (B.w / 2 - 0.2), y + 4.5, z, 0.55, 0.6, 0.55, 0xffe2a8, 'e'); }
    mark(B.x, (RIVER.z0 + RIVER.z1) / 2, 8);
  }
  // ---------- Ganze Stadt: Blockrand-Häuser, Sternplatz, Wahrzeichen, Grünflächen, Straßendetails, Fußgängerbrücke ----------
  n += cityBlocks({ chunkOf, mark, tileTop });
  n += buildFestSite({ chunkOf, mark });   // altes Fabrikgelände am Südrand (Festival in Welt 12)
  buildEtoile({ chunkOf, mark, houses: parisCityHouses(parisObstacles()) }); n++;
  buildBasilica({ chunkOf, mark, tileTop }); buildTower({ chunkOf, mark }); buildJardin({ chunkOf, mark }); buildSquare({ chunkOf, mark }); n += 4;
  n += buildStreetDetails({ chunkOf }); buildFootbridge({ chunkOf, mark });
  return n;
}

/** Hindernisse für die Blockrand-Bebauung: alle Feld-Häuser (gekauft oder nicht) */
export const parisObstacles = () => ALL_RECTS.map((r) => footprint(r, ALL_RECTS));

/** Leichtes Haussmann-Haus für die Stadt (gleiche Gliederung, weniger Teile): Läden, Fensterachsen, Balkone, Mansarde */
export function hausLite(b, x0, z0, x1, z1, fronts, floors, seed, y0, shop) {
  const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2, col = parisStone(x, z, seed), H = EG + floors * OG;
  const shut = hash(seed, 61) < 0.3 ? pick(SHUTTER, hash(seed, 62)) : 0, flowers = hash(seed, 63) < 0.4 ? pick(FLOWER, hash(seed, 64)) : 0;
  b.boxM(x, y0 - 1.5, z, w, H + 1.5, d, col);
  b.boxM(x, y0, z, w + 0.06, 0.6, d + 0.06, P.base);
  b.boxM(x, y0 + EG - 0.35, z, w + 0.2, 0.35, d + 0.2, P.trim);
  b.boxM(x, y0 + H - 0.45, z, w + 0.45, 0.45, d + 0.45, P.trim);
  for (const sd of fronts) {
    const along = sd === 'n' || sd === 's', len = along ? w : d, nx = sd === 'e' ? 1 : sd === 'w' ? -1 : 0, nz = sd === 's' ? 1 : sd === 'n' ? -1 : 0;
    const fx = (t, o = 0.03) => (along ? x + t : x + nx * (w / 2 + o)), fz = (t, o = 0.03) => (along ? z + nz * (d / 2 + o) : z + t);
    const n = Math.max(1, Math.round((len - 1.4) / 3)), step = (len - 1.4) / n, door = Math.floor(n / 2);
    for (let k = 0; k < n; k++) {
      const t = -len / 2 + 0.7 + (k + 0.5) * step;
      if (k === door) { b.boxM(fx(t, 0.06), y0, fz(t, 0.06), along ? 2.4 : 0.1, 3.3, along ? 0.1 : 2.4, pick(P.door, hash(seed, 3))); continue; }
      if (shop) {
        b.boxM(fx(t, 0.05), y0 + 0.4, fz(t, 0.05), along ? step - 0.5 : 0.08, 2.8, along ? 0.08 : step - 0.5, P.glass, 'w');
        if ((k + seed) % 3 !== 0) b.boxM(fx(t, 0.9), y0 + 2.75, fz(t, 0.9), along ? step - 0.5 : 1.6, 0.1, along ? 1.6 : step - 0.5, pick(P.awning, hash(seed + k, 5)), 'm', along ? { tilt: nz * -0.25 } : { tilt: nx * -0.25, yaw: Math.PI / 2 });
      } else b.boxM(fx(t), y0 + 1.1, fz(t), along ? 1.1 : 0.06, 2.2, along ? 0.06 : 1.1, P.glass, 'w');
    }
    const box = (t, o, y, ww, h, dd, c, m = 'm') => b.boxM(fx(t, o), y, fz(t, o), along ? ww : dd, h, along ? dd : ww, c, m);
    if (fronts.length > 1) {   // Eckhaus: blaues Straßenschild an der Ecke
      const end = along ? (fronts.includes('e') ? 1 : fronts.includes('w') ? -1 : 0) : (fronts.includes('s') ? 1 : fronts.includes('n') ? -1 : 0);
      if (end) streetPlate(box, end * (len / 2 - 1), y0 + EG + 0.25);
    }
    if (shop && sd === fronts[0] && n > 1) {   // ein typischer Laden pro Haus
      const k = door === 0 ? 1 : 0, t = -len / 2 + 0.7 + (k + 0.5) * step;
      shopFront(b, SHOPS[Math.floor(hash(seed, 31) * SHOPS.length)], null, (tt, o, y, ww, h, dd, c, m) => box(t + tt, o, y, ww, h, dd, c, m), y0, step - 0.5, seed);
    }
    for (let f = 0; f < floors; f++) {
      const wy = y0 + EG + f * OG + 0.55;
      b.boxM(fx(0, 0.04), y0 + EG + f * OG - 0.1, fz(0, 0.04), along ? len : 0.05, 0.14, along ? 0.05 : len, P.trim);
      for (let k = 0; k < n; k++) { const t = -len / 2 + 0.7 + (k + 0.5) * step; b.boxM(fx(t), wy, fz(t), along ? 1.1 : 0.06, 2.1, along ? 0.06 : 1.1, P.glass, 'w');
        if (shut && f !== 1 && f !== floors - 1) for (const sgn of [-1, 1]) b.boxM(fx(t + sgn * 0.85, 0.06), wy, fz(t + sgn * 0.85, 0.06), along ? 0.55 : 0.06, 2.1, along ? 0.06 : 0.55, shut); }   // Fensterläden
      if (flowers && f === 1) for (let k = 0; k < n; k++) { const t = -len / 2 + 0.7 + (k + 0.5) * step; b.boxM(fx(t, 0.75), wy - 0.02, fz(t, 0.75), along ? 0.9 : 0.35, 0.3, along ? 0.35 : 0.9, flowers); }   // Geranien auf dem Balkon
      if (f === 1 || f === floors - 1) {   // durchgehender Balkon (Etage noble und oberstes Geschoss)
        b.boxM(fx(0, 0.5), wy - 0.18, fz(0, 0.5), along ? len - 0.8 : 1, 0.16, along ? 1 : len - 0.8, P.trim);
        for (const ry of [0.05, 0.5, 0.9]) b.boxM(fx(0, 0.98), wy - 0.02 + ry, fz(0, 0.98), along ? len - 0.8 : 0.06, 0.07, along ? 0.06 : len - 0.8, P.iron);   // Geländer aus drei Stäben (Fenster bleiben sichtbar)
        for (let q = 0; q < n; q++) { const tq = -len / 2 + 0.7 + q * step; b.boxM(fx(tq, 0.98), wy - 0.02, fz(tq, 0.98), 0.06, 0.95, 0.06, P.iron); }
      }
    }
  }
  mansard(b, x, z, w, d, y0 + H, fronts, seed, true, parisRoof(seed, fronts.length > 1));
  return y0 + H;
}

/** Blockrand-Bebauung der ganzen Stadt (außer eigenem Viertel), Innenhöfe mit Bäumen */
function cityBlocks({ chunkOf, mark, tileTop }) {
  const obst = parisObstacles(), list = parisCityHouses(obst), busy = [...obst, ...Object.values(PARIS_PLOTS).map((p) => p.r), ...Object.values(PARIS_LANDMARKS).filter((l) => Array.isArray(l.r)).map((l) => l.r)];
  for (const h of list) {
    const [x0, z0, x1, z1] = h.r, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    const y0 = Math.min(PY, ...[[x0 + 0.5, z0 + 0.5], [x1 - 0.5, z0 + 0.5], [x0 + 0.5, z1 - 0.5], [x1 - 0.5, z1 - 0.5]].map(([px, pz]) => tileTop(px, pz)));
    hausLite(chunkOf(x, z), x0, z0, x1, z1, h.fronts, h.floors, h.seed, Math.max(y0, PY) === PY ? PY : y0, h.shop);
    mark(x, z, Math.max(x1 - x0, z1 - z0) / 2);
  }
  // Innenhöfe: zwei Platanen, wo der Hof groß genug und eben ist
  for (const B of parisBlocks()) {
    const [x0, z0, x1, z1] = B.r; if (x1 - x0 < 50 || z1 - z0 < 50 || (x0 >= QUARTER[0] && x1 <= QUARTER[2] && z0 >= QUARTER[1] && z1 <= QUARTER[3])) continue;
    for (const [tx, tz] of [[x0 + (x1 - x0) * 0.38, (z0 + z1) / 2], [x0 + (x1 - x0) * 0.62, (z0 + z1) / 2 + 4]]) {
      if (busy.some((r) => tx > r[0] - 3 && tx < r[2] + 3 && tz > r[1] - 3 && tz < r[3] + 3) || list.some((h) => tx > h.r[0] - 3 && tx < h.r[2] + 3 && tz > h.r[1] - 3 && tz < h.r[3] + 3) || Math.abs(tileTop(tx, tz) - PY) > 0.2) continue;
      planeTree(chunkOf(tx, tz), tx, tz, 0.8);
    }
  }
  return list.length;
}
/** Flächen, die die Kulisse frei lässt: Außengelände, Versandzentrum, Butte (später Kirche) */
export const RESERVED = [];
