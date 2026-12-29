// Voxel-Modelle (Einheit = 0,25 m). Jede Funktion zeichnet in einen VB, dessen Ursprung vorher mit b.at(...) gesetzt ist.
import { NEW_EXO, exoShape } from './exotics.js';

export const K = {
  door: 0x6a4a2e, doorBlue: 0x2f5fa8, doorGreen: 0x3a7a5a, win: 0x2e2a28, frame: 0x3a6ab0, white: 0xeee8dc,
  tank: 0xd8d6cc, trunk: 0x8a6a44, trunk2: 0x9a7a58, palm: [0x4f8a2e, 0x5f9a36, 0x3f7a28], olive: [0x7a8a4a, 0x8a9a52, 0x9aa86a],
  bush: [0x5a7a34, 0x667f38], rock: [0xa89a84, 0x988a74, 0xb8aa92], agave: 0x6a9a7a, skin: [0x9a6a48, 0x8a5a3a, 0xb07a52],
  boatBlue: 0x2a6fc0, boatRed: 0xc0392b, boatIn: 0x6a4a2e, plank: 0x8a6440, dark: 0x2a2a2a, accent: 0xff5a3c,
};
/** Nachtfarbe eines Fensters: meist warmes Licht, manche bleiben dunkel */
const winCol = (seed, k) => { const q = R(seed, k * 1.7 + 3); return q < 0.62 ? [0xffd27a, 0xffc060, 0xffe2a8][Math.floor(q * 4.8) % 3] : 0x1a2028; };
export const darker = (c, f = 0.82) => (((c >> 16 & 255) * f) << 16) | (((c >> 8 & 255) * f) << 8) | ((c & 255) * f);
const R = (seed, k) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** Lehmhaus: w/d in Voxeln, floors 1–3, Front = +z */
export function adobeHouse(b, w, d, floors, color, seed = 1, o = {}) {
  if (TREE_THEME === 'thai') return thaiHouse(b, w, d, floors, color, seed, o);
  if (TREE_THEME === 'napoli') return napoliHouse(b, w, d, floors, color, seed, o);
  if (TREE_THEME === 'lagune' || TREE_THEME === 'russland' || TREE_THEME === 'tropen' || TREE_THEME === 'atoll' || TREE_THEME === 'dschungel') return styledHouse(b, w, d, floors, color, seed, o);
  const H = floors * 12, dk = darker(color, 0.86);
  b.box(0, 0, 0, w + 1, 2, d + 1, dk);
  b.box(0, 0, 0, w, H, d, color);
  // Brüstung
  b.box(0, H, d / 2 - 0.5, w, 2, 1, color); b.box(0, H, -d / 2 + 0.5, w, 2, 1, color);
  b.box(w / 2 - 0.5, H, 0, 1, 2, d - 2, color); b.box(-w / 2 + 0.5, H, 0, 1, 2, d - 2, color);
  b.box(0, H, 0, w - 2, 0.3, d - 2, dk);
  // Tür
  const doorCol = [K.doorBlue, K.door, K.doorGreen, K.doorBlue][Math.floor(R(seed, 1) * 4)];
  const dx = (R(seed, 2) - 0.5) * (w - 8);
  b.box(dx, 0, d / 2 + 0.15, 4, 8, 0.4, doorCol);
  b.box(dx, 8, d / 2 + 0.2, 5, 0.6, 0.6, dk);
  // Fenster
  for (let f = 0; f < floors; f++) {
    const y = f * 12 + (f === 0 ? 5 : 4);
    for (let x = -w / 2 + 4; x <= w / 2 - 4; x += 7) {
      if (f === 0 && Math.abs(x - dx) < 5) continue;
      if (R(seed, x + f * 9) < 0.25) continue;
      b.box(x, y, d / 2 + 0.15, 2, 3, 0.3, winCol(seed, x + y), 'w');
      if (R(seed, x * 3 + f) > 0.6) b.box(x, y - 0.6, d / 2 + 0.3, 3, 0.6, 0.6, K.frame);
    }
    for (let z = -d / 2 + 4; z <= d / 2 - 4; z += 8) {
      if (R(seed, z + 50 + f) < 0.4) continue;
      b.box(w / 2 + 0.15, y, z, 0.3, 3, 2, winCol(seed, z + y), 'w'); b.box(-w / 2 - 0.15, y, z, 0.3, 3, 2, winCol(seed, z - y), 'w');
    }
  }
  // Dachaufbauten
  const r = R(seed, 7);
  if (r > 0.45 && w >= 14) { b.box(-w / 2 + 5, H, -d / 2 + 5, 6, 7, 6, color); b.box(-w / 2 + 5, H + 2, -d / 2 + 8.1, 2, 4, 0.3, K.door); }
  if (R(seed, 8) > 0.4) { b.box(w / 2 - 4, H, -d / 2 + 4, 3, 1, 3, K.dark); b.box(w / 2 - 4, H + 1, -d / 2 + 4, 3, 3, 3, K.tank, 'c'); }
  if (R(seed, 9) > 0.65) { // Wäscheleine
    b.box(0, H + 3, 0, w - 6, 0.2, 0.2, K.white);
    for (let i = 0; i < 4; i++) b.box(-w / 2 + 5 + i * 3, H + 1.6, 0, 2, 1.4, 0.2, [0xd8584a, 0xeee8dc, 0x4a8ac0, 0xe8c04a][i]);
  }
  if (o.awning) { b.box(0, 9, d / 2 + 2, w - 2, 0.5, 4, o.awning, 'm', { tilt: -0.2 }); }
}

/** Porto Vesta (Neapel-Stil): schmale, hohe Stadthäuser in Pastell, grüne Fensterläden, kleine Eisenbalkone,
 *  Wäscheleinen, Gesims je Etage, oben Dachterrasse mit Brüstung oder flaches Ziegeldach. Front = +z */
export function napoliHouse(b, w, d, floors, color, seed = 1, o = {}) {
  const F = Math.min(5, floors + 1 + (R(seed, 21) > 0.5 ? 1 : 0)), FH = 11, H = F * FH, dk = darker(color, 0.8), trim = 0xf2ead8;
  const shut = [0x3f6a3a, 0x2f5a52, 0x4a6a3a, 0x6a4a32][Math.floor(R(seed, 22) * 4)], iron = 0x2a2a2c;
  b.box(0, 0, 0, w + 0.6, 3, d + 0.6, darker(color, 0.62));   // Sockel aus Lavastein
  b.box(0, 0, 0, w, H, d, color);
  for (let f = 1; f < F; f++) b.box(0, f * FH - 0.6, 0, w + 0.5, 0.6, d + 0.5, trim);   // Gesims je Etage
  b.box(0, H - 0.2, 0, w + 1, 1, d + 1, trim);
  // Tür (Bogen angedeutet) und Laden im Erdgeschoss
  const dx = (R(seed, 2) - 0.5) * (w - 8), shop = R(seed, 23) > 0.55 && w >= 14;
  b.box(dx, 0, d / 2 + 0.15, 4, 7.5, 0.4, [0x3a4a3a, 0x5a3a26, 0x2f4a5a][Math.floor(R(seed, 1) * 3)]); b.box(dx, 7.5, d / 2 + 0.2, 5, 1.2, 0.5, trim);
  if (shop) { const sx = dx > 0 ? dx - 8 : dx + 8; b.box(sx, 1, d / 2 + 0.15, 6, 6, 0.3, winCol(seed, 5), 'w'); b.box(sx, 7.2, d / 2 + 1.6, 7, 0.4, 3, [0xc0392b, 0x2f7a4a, 0xe8c04a, 0x2f5a8a][Math.floor(R(seed, 24) * 4)], 'm', { tilt: -0.25 }); }
  const cols = []; for (let x = -w / 2 + 3.5; x <= w / 2 - 3.5; x += 6) cols.push(x);
  for (let f = 0; f < F; f++) {
    const y = f * FH + (f === 0 ? 4 : 3);
    const balc = f > 0 && R(seed, f * 5 + 31) > 0.45;
    for (const x of cols) {
      if (f === 0 && (Math.abs(x - dx) < 4 || (shop && Math.abs(x - (dx > 0 ? dx - 8 : dx + 8)) < 5))) continue;
      b.box(x, y, d / 2 + 0.15, 2.2, 4.6, 0.3, winCol(seed, x * 3 + f), 'w');
      b.box(x, y - 0.4, d / 2 + 0.3, 3, 0.4, 0.6, trim);   // Fensterbank
      if (R(seed, x + f * 13) > 0.25) { b.box(x - 1.8, y, d / 2 + 0.35, 1.2, 4.6, 0.3, shut); b.box(x + 1.8, y, d / 2 + 0.35, 1.2, 4.6, 0.3, shut); }   // Fensterläden
      if (balc) {
        b.box(x, y - 0.6, d / 2 + 1.1, 3.6, 0.5, 2, trim);
        b.box(x, y - 0.1, d / 2 + 2.05, 3.6, 2.2, 0.15, iron); b.box(x - 1.75, y - 0.1, d / 2 + 1.1, 0.15, 2.2, 2, iron); b.box(x + 1.75, y - 0.1, d / 2 + 1.1, 0.15, 2.2, 2, iron);
        if (R(seed, x * 7 + f) > 0.6) { b.box(x - 1, y, d / 2 + 1.5, 0.9, 0.9, 0.9, 0xb85a3a); b.box(x - 1, y + 0.9, d / 2 + 1.5, 1.1, 0.7, 1.1, 0x4f8a3a); b.box(x - 1, y + 1.6, d / 2 + 1.5, 0.5, 0.4, 0.5, 0xd83a4a); }
      }
    }
    // Wäscheleine quer über die Fassade
    if (f > 0 && cols.length > 1 && R(seed, f * 7 + 41) > 0.55) {
      const ly = y + 4.4; b.box(0, ly, d / 2 + 1.4, w - 4, 0.12, 0.12, 0xe8e4d8);
      for (let x = -w / 2 + 3; x < w / 2 - 3; x += 2.2) if (R(seed, x + f * 3) > 0.35) b.box(x, ly - 1.6, d / 2 + 1.4, 1.6, 1.6, 0.15, [0xf2f2ec, 0xd8584a, 0x4a8ac0, 0xe8c04a, 0xe890b0, 0x6ab06a][Math.floor(R(seed, x * 5 + f) * 6)]);
    }
    for (let z = -d / 2 + 4; z <= d / 2 - 4; z += 7) {
      if (R(seed, z + 50 + f) < 0.35) continue;
      for (const s of [1, -1]) { b.box(s * (w / 2 + 0.15), y, z, 0.3, 4.6, 2.2, winCol(seed, z * s + y), 'w'); if (R(seed, z * s + f) > 0.3) { b.box(s * (w / 2 + 0.35), y, z - 1.8, 0.3, 4.6, 1.2, shut); b.box(s * (w / 2 + 0.35), y, z + 1.8, 0.3, 4.6, 1.2, shut); } }
    }
  }
  // Dach: Terrasse mit Brüstung (Wassertank, Pflanzen, Antenne) oder flaches Ziegeldach
  if (R(seed, 7) > 0.35) {
    b.box(0, H + 0.8, d / 2 - 0.5, w, 2, 1, color); b.box(0, H + 0.8, -d / 2 + 0.5, w, 2, 1, color);
    b.box(w / 2 - 0.5, H + 0.8, 0, 1, 2, d - 2, color); b.box(-w / 2 + 0.5, H + 0.8, 0, 1, 2, d - 2, color);
    b.box(0, H + 0.8, 0, w - 2, 0.2, d - 2, 0xc8a890);
    if (R(seed, 8) > 0.4) { b.box(w / 2 - 4, H + 1, -d / 2 + 4, 3, 1, 3, K.dark); b.box(w / 2 - 4, H + 2, -d / 2 + 4, 3, 3, 3, K.tank, 'c'); }
    if (R(seed, 25) > 0.5) { b.box(-w / 2 + 3, H + 1, d / 2 - 3, 1.4, 1.4, 1.4, 0xb85a3a); b.box(-w / 2 + 3, H + 2.4, d / 2 - 3, 2.2, 2.2, 2.2, 0x4f8a3a); }
    if (R(seed, 26) > 0.6 && w >= 14) { b.box(-w / 2 + 6, H + 0.8, -d / 2 + 5, 7, 7, 7, darker(color, 0.92)); b.box(-w / 2 + 6, H + 2.5, -d / 2 + 8.6, 2, 4.5, 0.3, K.door); }   // Treppenhaus-Aufbau
    if (R(seed, 9) > 0.5) { b.box(0, H + 4, 0, w - 6, 0.15, 0.15, 0xe8e4d8); for (let i = 0; i < 4; i++) b.box(-w / 2 + 5 + i * 3, H + 2.6, 0, 2, 1.4, 0.15, [0xf2f2ec, 0xd8584a, 0x4a8ac0, 0xe8c04a][i]); }
  } else {
    const g = gable(b, w, d, H + 0.8, 0.28, [0xb85a3a, 0xa84e34, 0xc0643e][Math.floor(R(seed, 6) * 3)], 1.5); gableEnds(b, w, d, H + 0.8, g.rise, dk);
  }
  if (o.awning) b.box(0, 8, d / 2 + 2, w - 2, 0.5, 4, o.awning, 'm', { tilt: -0.2 });
}
/** Schirmpinie: hoher, leicht schräger Stamm mit flacher, breiter Krone */
export function stonePine(b, h = 30, seed = 1) {
  let x = 0, z = 0; const lean = (R(seed, 1) - 0.5) * 0.5, dir = R(seed, 2) * Math.PI * 2;
  for (let y = 0; y < h; y += 2) { x += Math.sin(dir) * lean; z += Math.cos(dir) * lean; b.box(x, y, z, 1.6, 2.05, 1.6, (y / 2) & 1 ? 0x8a5a3e : 0x7a4e34); }
  for (const [ox, oy, oz, s] of [[0, 0, 0, 15], [-3, 1.5, 2, 10], [3, 1.2, -2, 11], [1, 2.6, 1, 9]]) b.box(x + ox, h + oy, z + oz, s, 3, s * 0.9, oy > 2 ? 0x4f7a3a : 0x3f6a32);
}
/** Zitronenbaum: kurzer Stamm, runde Krone mit gelben Früchten */
export function lemonTree(b, seed = 1) {
  b.box(0, 0, 0, 1.4, 4, 1.4, 0x6a5240);
  b.box(0, 4, 0, 7, 5, 7, 0x3f7a34); b.box(0, 8.5, 0, 5, 2, 5, 0x4a8a3a);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + seed; b.box(Math.sin(a) * 3.4, 5 + (i % 3) * 1.3, Math.cos(a) * 3.4, 0.9, 0.9, 0.9, 0xf2d03a); }
}

// In Russland werden Zier-Palmen zu Fichten und Birken, Agaven zu Schneebüschen
let TREE_THEME = 'gruen';
export const setTreeTheme = (t) => { TREE_THEME = t; };

/** Satteldach über einem Haus (First entlang x). a = Neigung, ov = Überstand (Voxel) */
function gable(b, w, d, H, a, col, ov = 2, snow = 0) {
  const span = d / 2 + ov, L = span / Math.cos(a), rise = (d / 2) * Math.tan(a), yc = H + (rise - ov * Math.tan(a)) / 2;
  for (const s of [1, -1]) {
    b.box(0, yc, s * span / 2, w + ov * 2, 1, L, col, 'm', { tilt: s * a });
    if (snow) b.box(0, yc + 0.9, s * span / 2, w + ov * 2 - 1, 0.6, L - 1.5, 0xf2f6fa, 'm', { tilt: s * a });
  }
  return { rise };
}
/** Giebel-Dreieck aus Stufen an beiden Seiten */
function gableEnds(b, w, d, H, rise, col) {
  const n = Math.max(2, Math.round(rise / 1.5));
  for (let i = 0; i < n; i++) { const dd = d * (1 - (i + 0.5) / n); b.box(w / 2 - 0.5, H + i * rise / n, 0, 1, rise / n + 0.05, dd, col); b.box(-w / 2 + 0.5, H + i * rise / n, 0, 1, rise / n + 0.05, dd, col); }
}
/** Thailändisches Holzhaus (Koh Sawan): Pfahlsockel, helle Wände mit dunklem Tropenholz-Rahmen,
 *  steiles Giebeldach mit umlaufendem Vordach (zweistufig), Veranda vorn. Höchstens zwei Geschosse. */
export const THAI_ROOFS = [0x9c4635, 0xa85438, 0x3f6a4a, 0x8a3e30, 0x4a5f78];
function thaiHouse(b, w, d, floors, color, seed, o) {
  floors = Math.min(2, floors);
  const E = 5, H = E + floors * 11, wood = 0x4e3624, teak = 0x94704b, roofCol = o.roof ?? THAI_ROOFS[Math.floor(R(seed, 6) * THAI_ROOFS.length)];
  const wall = o.wall ?? (R(seed, 11) < 0.6 ? [0x94704b, 0x86603e, 0xa07a50][Math.floor(R(seed, 12) * 3)] : color);
  // Pfähle (gut sichtbar), Holzboden, Treppe zur Tür
  b.box(0, 0, 0, w + 1, 0.5, d + 1, 0x8f8470);
  for (let x = -w / 2; x <= w / 2 + 0.1; x += Math.max(4, w / 4)) for (let z = -d / 2; z <= d / 2 + 0.1; z += Math.max(4, d / 3)) b.box(x, 0.5, z, 1, E - 0.5, 1, wood);
  b.box(0, E, 0, w + 1, 0.6, d + 1, teak);
  b.box(0, E + 0.6, 0, w, H - E - 0.6, d, wall);
  // Bretterfugen (Holzwände) bzw. Rahmen (helle Wände)
  if (wall !== color) for (let x = -w / 2 + 2; x < w / 2; x += 2.5) { b.box(x, E + 0.6, d / 2 + 0.06, 0.25, H - E - 0.6, 0.15, darker(wall, 0.8)); b.box(x, E + 0.6, -d / 2 - 0.06, 0.25, H - E - 0.6, 0.15, darker(wall, 0.8)); }
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.box(x, E, z, 1, H - E, 1, wood);
  for (let f = 1; f < floors; f++) b.box(0, E + f * 11 - 0.5, 0, w + 0.4, 0.8, d + 0.4, wood);
  b.box(0, H - 0.8, 0, w + 0.4, 0.8, d + 0.4, wood);
  // Tür mit Treppe, Fenster mit Holzläden
  const dx = (R(seed, 2) - 0.5) * Math.max(0, w - 10);
  b.box(dx, E + 0.6, d / 2 + 0.2, 4, 7.5, 0.4, wood);
  for (let k = 0; k < 3; k++) b.box(dx, E - 1.6 * (k + 1), d / 2 + 1.4 + k * 1.3 + (w >= 14 && !o.noPorch ? 4 : 0), 3.6, 0.5, 1.3, teak);
  for (let f = 0; f < floors; f++) {
    const y = E + f * 11 + 3.2;
    for (let x = -w / 2 + 4; x <= w / 2 - 4; x += 6.5) {
      if (f === 0 && Math.abs(x - dx) < 4.5) continue;
      b.box(x, y, d / 2 + 0.2, 2.4, 3.4, 0.3, winCol(seed, x + f * 7), 'w');
      b.box(x - 1.9, y, d / 2 + 0.3, 1.2, 3.4, 0.3, wood); b.box(x + 1.9, y, d / 2 + 0.3, 1.2, 3.4, 0.3, wood);
    }
    for (let z = -d / 2 + 4; z <= d / 2 - 4; z += 7) { if (R(seed, z + 50 + f) < 0.35) continue; b.box(w / 2 + 0.2, y, z, 0.3, 3.4, 2.2, winCol(seed, z + f), 'w'); b.box(-w / 2 - 0.2, y, z, 0.3, 3.4, 2.2, winCol(seed, z - f + 9), 'w'); }
  }
  // Veranda auf Pfählen mit Geländer und eigenem Vordach
  if (w >= 14 && !o.noPorch) {
    b.box(0, E, d / 2 + 3, w - 2, 0.5, 5, teak);
    for (const x of [-w / 2 + 1.5, w / 2 - 1.5]) { b.box(x, 0.5, d / 2 + 5, 0.8, E + 8, 0.8, wood); }
    b.box(0, E + 1.8, d / 2 + 5.3, w - 3, 0.35, 0.3, wood);
    b.box(0, E + 8.2, d / 2 + 3.2, w + 1, 0.6, 6.4, roofCol, 'm', { tilt: -0.36 });
  }
  // Dach: umlaufendes, ausgestelltes Vordach + sehr steiles Giebeldach, Giebelzierden an den Firstenden
  for (const s of [1, -1]) {
    b.box(0, H - 0.8, s * (d / 2 + 1.8), w + 6, 0.6, 4, darker(roofCol, 0.88), 'm', { tilt: s * 0.36 });
    b.box(s * (w / 2 + 1.6), H - 0.8, 0, 3.6, 0.6, d + 2, darker(roofCol, 0.88));
  }
  const g = gable(b, w - 1, d - 1, H + 0.4, 0.9, roofCol, 2.2);
  gableEnds(b, w - 1, d - 1, H + 0.4, g.rise, o.gable ?? (wall === color ? teak : darker(wall, 0.9)));
  b.box(0, H + 0.4 + g.rise - 0.3, 0, w + 3, 0.8, 1.1, darker(roofCol, 0.65));
  for (const sx of [-1, 1]) {
    const x = sx * (w + 3) / 2, gc = o.gold ? 0xc8a040 : wood, gm = o.gold ? 'c' : 'm';
    b.box(x, H + 0.4 + g.rise, 0, 0.7, 2.4, 0.7, gc, gm, { tilt: -sx * 0.5 });                              // Giebelspitze (hochgebogen)
    b.box(x, H - 0.2, d / 2 + 2.4, 0.5, 1.2, 0.5, gc, gm); b.box(x, H - 0.2, -d / 2 - 2.4, 0.5, 1.2, 0.5, gc, gm);   // Traufenden
  }
  if (o.awning) b.box(0, E + 6, d / 2 + 2, w - 2, 0.5, 4, o.awning, 'm', { tilt: -0.2 });
}
/** Häuser der späteren Welten: Florida-Holzhaus, russisches Blockhaus, Tropen-Kolonialhaus */
function styledHouse(b, w, d, floors, color, seed, o) {
  const T = TREE_THEME === 'atoll' ? 'lagune' : TREE_THEME, H = floors * 12, dk = darker(color, 0.82);
  const trim = T === 'russland' ? 0xf2efe6 : 0xffffff;
  // Sockel: Florida auf Pfählen, sonst Stein
  if (T === 'dschungel') { b.box(0, 1.6, 0, w + 2, 0.6, d + 2, 0x6a4a30); for (let x = -w / 2; x <= w / 2; x += 4) for (const z of [-d / 2, d / 2]) b.box(x, -1, z, 1, 2.8, 1, 0x4a3420); }
  else if (T === 'lagune') { b.box(0, 1.6, 0, w + 1, 0.6, d + 1, 0x8a7a64); for (let x = -w / 2; x <= w / 2; x += 4) for (const z of [-d / 2, d / 2]) b.box(x, 0, z, 0.8, 1.8, 0.8, 0x6a5a48); }
  else b.box(0, 0, 0, w + 1, 2, d + 1, T === 'russland' ? 0x6a6a68 : 0xd8d0c0);
  b.box(0, 2, 0, w, H - 2, d, color);
  // Wandstruktur
  if (T === 'dschungel') {
    for (let x = -w / 2 + 1; x < w / 2; x += 2) { b.box(x, 2, d / 2 + 0.08, 0.3, H - 2, 0.2, dk); b.box(x, 2, -d / 2 - 0.08, 0.3, H - 2, 0.2, dk); }
    for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.box(x, 2, z, 1, H - 2, 1, 0x5a3e24);
  } else if (T === 'russland') {
    for (let y = 3; y < H; y += 2) { b.box(0, y, d / 2 + 0.1, w + 1.6, 0.6, 0.5, dk); b.box(0, y, -d / 2 - 0.1, w + 1.6, 0.6, 0.5, dk); b.box(w / 2 + 0.1, y, 0, 0.5, 0.6, d + 1.6, dk); b.box(-w / 2 - 0.1, y, 0, 0.5, 0.6, d + 1.6, dk); }
  } else if (T === 'lagune') {
    for (let y = 4; y < H; y += 1.5) { b.box(0, y, d / 2 + 0.08, w, 0.25, 0.2, dk); b.box(0, y, -d / 2 - 0.08, w, 0.25, 0.2, dk); b.box(w / 2 + 0.08, y, 0, 0.2, 0.25, d, dk); b.box(-w / 2 - 0.08, y, 0, 0.2, 0.25, d, dk); }
    for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.box(x, 2, z, 0.9, H - 2, 0.9, trim);
  } else {
    b.box(0, 2, 0, w + 0.4, 1, d + 0.4, trim); b.box(0, H - 1, 0, w + 0.4, 1, d + 0.4, trim);
    for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.box(x, 2, z, 0.9, H - 2, 0.9, trim);
  }
  // Tür
  const dx = (R(seed, 2) - 0.5) * (w - 8);
  const doorCol = T === 'russland' ? 0x5a3a22 : [0x2f7a8a, 0xc05a3a, 0x3a7a5a, 0xe8b040][Math.floor(R(seed, 1) * 4)];
  b.box(dx, 2, d / 2 + 0.2, 4, 7, 0.4, doorCol); b.box(dx, 9, d / 2 + 0.25, 5, 0.6, 0.6, trim);
  // Fenster mit Rahmen / Fensterläden
  for (let f = 0; f < floors; f++) {
    const y = f * 12 + (f === 0 ? 5 : 4);
    for (let x = -w / 2 + 4; x <= w / 2 - 4; x += 7) {
      if (f === 0 && Math.abs(x - dx) < 5) continue;
      if (R(seed, x + f * 9) < 0.25) continue;
      b.box(x, y, d / 2 + 0.2, 2.4, 3, 0.3, winCol(seed, x + f * 7), 'w');
      if (T === 'russland') { b.box(x, y - 0.5, d / 2 + 0.35, 3.4, 0.5, 0.4, trim); b.box(x, y + 3, d / 2 + 0.35, 3.6, 1, 0.4, trim); b.box(x - 1.5, y, d / 2 + 0.35, 0.4, 3, 0.4, 0x3a6ab0); b.box(x + 1.5, y, d / 2 + 0.35, 0.4, 3, 0.4, 0x3a6ab0); }
      else if (T === 'tropen') { const sc = [0x2f9a8a, 0x3a7ac0, 0xe86a4a][Math.floor(R(seed, x) * 3)]; b.box(x - 2, y - 0.2, d / 2 + 0.3, 1.2, 3.4, 0.3, sc); b.box(x + 2, y - 0.2, d / 2 + 0.3, 1.2, 3.4, 0.3, sc); }
      else b.box(x, y - 0.4, d / 2 + 0.3, 3, 0.4, 0.4, trim);
    }
    for (let z = -d / 2 + 4; z <= d / 2 - 4; z += 8) { if (R(seed, z + 50 + f) < 0.4) continue; b.box(w / 2 + 0.2, y, z, 0.3, 3, 2, winCol(seed, z + f), 'w'); b.box(-w / 2 - 0.2, y, z, 0.3, 3, 2, winCol(seed, z - f + 9), 'w'); }
  }
  // Veranda (Florida) / Vordach (Tropen)
  if (T === 'lagune' && w >= 14) {
    b.box(0, 1.6, d / 2 + 3, w - 2, 0.6, 5, 0x9a8a70);
    for (let x = -w / 2 + 2; x <= w / 2 - 2; x += Math.max(4, (w - 4) / 4)) b.box(x, 2.2, d / 2 + 5.2, 0.5, 7, 0.5, trim);
    b.box(0, 4.6, d / 2 + 5.2, w - 3, 0.4, 0.3, trim);
    b.box(0, 9.2, d / 2 + 3, w - 1, 0.5, 6, 0xb8c0c8, 'c', { tilt: -0.12 });
  }
  if (T === 'dschungel' && w >= 14) { b.box(0, 1.6, d / 2 + 3, w, 0.6, 5, 0x7a5a38); for (const x of [-w / 2 + 1, w / 2 - 1]) b.box(x, 2.2, d / 2 + 5, 0.6, 7, 0.6, 0x5a3e24); b.box(0, 9, d / 2 + 3, w + 2, 0.9, 7, 0xb89a58, 'm', { tilt: -0.3 }); b.box(-w / 4, 6, d / 2 + 4.5, w / 3, 0.3, 0.3, 0xd84a3a); }
  if (T === 'tropen' && w >= 14) { for (const x of [-w / 2 + 2, w / 2 - 2]) b.box(x, 2, d / 2 + 4, 0.6, 8, 0.6, 0x8a6a44); b.box(0, 10, d / 2 + 2.5, w, 0.6, 6, 0xc8a858, 'm', { tilt: -0.25 }); }
  // Dach
  const a = T === 'russland' ? 0.62 : T === 'lagune' ? 0.32 : T === 'dschungel' ? 0.7 : 0.45;
  const roofCol = TREE_THEME === 'atoll' ? [0xd84a3a, 0x2f9a9a, 0xf2f2f2, 0x3a6ab0][Math.floor(R(seed, 6) * 4)] : T === 'russland' ? [0x3a5a4a, 0x8a3a2a, 0x4a5a6a][Math.floor(R(seed, 6) * 3)] : T === 'lagune' ? 0xb8c0c8 : T === 'dschungel' ? [0xc8a860, 0xb89a50, 0xa88a48][Math.floor(R(seed, 6) * 3)] : 0xc8a858;
  const g = gable(b, w, d, H, a, roofCol, T === 'tropen' ? 3 : T === 'dschungel' ? 3.5 : 2, T === 'russland');
  gableEnds(b, w, d, H, g.rise, T === 'russland' ? dk : color);
  if (T === 'russland') { b.box(w / 4, H, -d / 6, 2.4, g.rise + 4, 2.4, 0x7a6a62); b.box(w / 4, H + g.rise + 4, -d / 6, 2.8, 0.6, 2.8, 0xf2f6fa); }
  if (T === 'tropen') b.box(0, H + g.rise - 0.4, 0, w + 6, 1, 1.6, darker(0xc8a858, 0.8));
  if (T === 'dschungel') { b.box(0, H + g.rise - 0.6, 0, w + 7, 1.4, 2, darker(roofCol, 0.75)); for (let x = -w / 2; x <= w / 2; x += 3) b.box(x, H - 1.2, d / 2 + 3.3, 0.5, 1.4, 0.4, darker(roofCol, 0.7)); }
  if (o.awning) b.box(0, 9, d / 2 + 2, w - 2, 0.5, 4, o.awning, 'm', { tilt: -0.2 });
}
/** Echte Palme, auch in Welten, die Palmen sonst ersetzen (Porto Vesta: Promenade) */
export function palmReal(b, h = 22, seed = 1) { const t = TREE_THEME; TREE_THEME = 'gruen'; palm(b, h, seed); TREE_THEME = t; }
export function palm(b, h = 22, seed = 1) {
  if (TREE_THEME === 'russland') return R(seed, 8) > 0.4 ? spruce(b, h + 2, seed) : birch(b, h, seed);
  if (TREE_THEME === 'napoli') return R(seed, 8) > 0.35 ? stonePine(b, h + 6, seed) : cypress(b, h + 6, seed);
  if (TREE_THEME === 'paris') {   // Saint-Valéry: Linden und Platanen statt Palmen
    b.box(0, 0, 0, 1.8, h * 0.6, 1.8, 0x8a7a62);
    for (const [x, y, z, w] of [[0, h * 0.55, 0, 13], [-3, h * 0.7, 2, 9], [3, h * 0.72, -2, 9], [0, h * 0.85, 0, 8]]) b.box(x, y, z, w, 6, w, y > h * 0.8 ? 0x5f8f3e : 0x4f7f36);
    return;
  }
  let x = 0, z = 0;
  const lean = (R(seed, 1) - 0.5) * 0.35, dir = R(seed, 2) * Math.PI * 2;
  for (let y = 0; y < h; y += 2) {
    x += Math.sin(dir) * lean; z += Math.cos(dir) * lean;
    b.box(x, y, z, 2, 2.05, 2, (y / 2) & 1 ? K.trunk : K.trunk2);
  }
  b.box(x, h, z, 3, 2, 3, 0x6a5a34);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + R(seed, 3);
    b.box(x + Math.sin(a) * 5, h + 1.2, z + Math.cos(a) * 5, 2.4, 0.8, 10, K.palm[i % 3], 'm', { tilt: 0.38, yaw: a });
  }
  if (R(seed, 4) > 0.5) b.box(x, h - 1, z + 1.5, 1.5, 1.5, 1.5, 0xc08a3a);
}

export function oliveTree(b, seed = 1, s = 1) {
  b.box(0, 0, 0, 2 * s, 6 * s, 2 * s, 0x6a5a44);
  b.box(0.8 * s, 4 * s, 0, 1.5 * s, 3 * s, 1.5 * s, 0x6a5a44, 'm', { tilt: 0.3 });
  const parts = [[0, 6, 0, 9, 5, 9], [-3, 8, 2, 6, 4, 6], [3, 7, -2, 6, 4, 7], [1, 10, 0, 6, 3, 6]];
  parts.forEach(([x, y, z, w, h, d], i) => b.box(x * s, y * s, z * s, w * s, h * s, d * s, K.olive[(i + Math.floor(seed * 3)) % 3]));
}

export function bush(b, seed = 1) {
  const n = 2 + Math.floor(R(seed, 1) * 3);
  for (let i = 0; i < n; i++) b.box((R(seed, i) - 0.5) * 5, 0, (R(seed, i + 9) - 0.5) * 5, 3 + R(seed, i + 3) * 3, 2 + R(seed, i + 4) * 2.5, 3 + R(seed, i + 5) * 3, K.bush[i & 1]);
}
export function agave(b, seed = 1) {
  if (TREE_THEME === 'russland') { b.box(0, 0, 0, 4, 2, 4, 0x3a4a3e); b.box(0, 2, 0, 3, 0.6, 3, 0xf2f6fa); return; }
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + seed; b.box(Math.sin(a) * 1.2, 0, Math.cos(a) * 1.2, 1, 0.6, 5, K.agave, 'm', { tilt: -0.9, yaw: a }); }
}
/** Rind (Nase nach +z). col = Fell, spot = Flecken oder null */
export function cow(b, col = 0x8a5a38, spot = null) {
  b.box(0, 3, 0, 5, 4, 10, col);
  if (spot != null) { b.box(2.55, 4, -1, 0.1, 2, 3, spot); b.box(-2.55, 3.8, 2, 0.1, 1.8, 2.5, spot); b.box(0, 7.05, -2, 2.5, 0.1, 3, spot); }
  b.box(0, 5, 5.8, 3, 3, 3, col); b.box(0, 4.4, 7.6, 2.4, 1.6, 0.8, 0xd8a8a0);
  b.box(1.9, 7.6, 5.6, 1.2, 0.5, 0.5, 0xe8e0d0); b.box(-1.9, 7.6, 5.6, 1.2, 0.5, 0.5, 0xe8e0d0);
  for (const [x, z] of [[-1.6, 3.6], [1.6, 3.6], [-1.6, -3.6], [1.6, -3.6]]) b.box(x, 0, z, 1.2, 3, 1.2, col);
  b.box(0, 5.5, -5.3, 0.5, 0.5, 2.6, col, 'm', { tilt: 0.9 });
}
/** Säulenkaktus mit Armen (Wüste) */
export function cactus(b, seed = 1) {
  const h = 8 + Math.floor(R(seed, 1) * 10), c = [0x4f7a3a, 0x5a8a42][Math.floor(R(seed, 2) * 2)];
  b.box(0, 0, 0, 1.8, h, 1.8, c);
  if (R(seed, 3) > 0.3) { const y = h * 0.4; b.box(1.6, y, 0, 1.6, 1.2, 1.2, c); b.box(2.2, y, 0, 1.2, h * 0.35, 1.2, c); }
  if (R(seed, 4) > 0.5) { const y = h * 0.55; b.box(-1.6, y, 0, 1.6, 1.2, 1.2, c); b.box(-2.2, y, 0, 1.2, h * 0.3, 1.2, c); }
  if (R(seed, 5) > 0.7) b.box(0, h, 0, 1.2, 0.6, 1.2, 0xf08aa0);
}
/** Trockener Wüstenbusch */
export function shrub(b, seed = 1) {
  const n = 2 + Math.floor(R(seed, 1) * 3);
  for (let i = 0; i < n; i++) b.box((R(seed, i) - 0.5) * 4, 0, (R(seed, i + 9) - 0.5) * 4, 2 + R(seed, i + 3) * 2, 1 + R(seed, i + 4) * 1.5, 2 + R(seed, i + 5) * 2, [0x8a7a48, 0x9a8a52, 0x7a6a40][i % 3]);
}
export function rock(b, seed = 1) {
  b.box(0, -1, 0, 4 + R(seed, 1) * 6, 3 + R(seed, 2) * 3, 4 + R(seed, 3) * 5, K.rock[Math.floor(R(seed, 4) * 3)]);
  if (R(seed, 5) > 0.5) b.box(2, -1, 2, 3, 2, 3, K.rock[1]);
}

/** Marokkanisches Fischerboot (blau-weiß), Bug = +z */
export function fishBoat(b, color = K.boatBlue, seed = 1) {
  b.box(0, -1, 0, 4, 2, 18, color);
  b.box(0, 0.5, 0, 7, 2.5, 20, color);
  b.box(0, 0.5, 11, 4, 2.5, 3, color, 'm', { tilt: -0.5 });
  b.box(0, 3, 0, 7.2, 0.8, 20.2, K.white);
  b.box(0, 2.2, 0, 7.3, 0.6, 20.3, K.boatRed);
  b.box(0, 1, 0, 5.6, 2.2, 18, K.boatIn);
  b.box(0, 2.6, -2, 5.6, 0.4, 1.2, K.plank); b.box(0, 2.6, 4, 5.6, 0.4, 1.2, K.plank);
  b.box(0, 1, -10.5, 1.6, 4, 1.6, K.dark);
  if (R(seed, 1) > 0.5) { b.box(0, 3, 3, 3, 1, 3, 0xe8c04a); b.box(1.5, 3, -4, 2, 2, 2, 0x4a8a3a); }
}

export function pier(b, len) {
  for (let z = 0; z < len; z += 4) { b.box(-6, -8, z, 1.4, 10, 1.4, 0x5a4a34); b.box(6, -8, z, 1.4, 10, 1.4, 0x5a4a34); }
  b.box(0, 2, len / 2, 14, 1, len, K.plank);
  for (let z = 1; z < len; z += 3) b.box(0, 3, z, 14, 0.15, 0.3, darker(K.plank, 0.85));
}

export function stall(b, awning, seed = 1) {
  for (const [x, z] of [[-6, -4], [6, -4], [-6, 4], [6, 4]]) b.box(x, 0, z, 0.8, 9, 0.8, K.plank);
  b.box(0, 9, 0, 15, 0.6, 11, awning, 'm', { tilt: 0.12 });
  b.box(0, 9.4, 0, 15.2, 0.4, 1, K.white);
  b.box(0, 0, 2, 12, 4, 4, K.plank);
  const goods = [0xe88a2a, 0xc0392b, 0xe8c04a, 0x7a9a3a, 0x8a4a2a, 0xd8a040];
  for (let i = 0; i < 5; i++) b.box(-4.8 + i * 2.4, 4, 2, 2, 1.2, 3, goods[(i + Math.floor(seed * 6)) % 6]);
}

export function forSaleSign(b) {
  b.box(0, 0, 0, 0.8, 9, 0.8, K.plank);
  b.box(0, 6, 0.6, 8, 4, 0.6, K.accent);
  b.box(0, 7.5, 0.95, 6, 0.8, 0.2, K.white);
}
export function ownedFlag(b) {
  b.box(0, 0, 0, 0.6, 16, 0.6, 0xd8d6cc, 'c');
  b.box(2.6, 11, 0, 4.6, 3.6, 0.3, K.accent);
}

// ---------- Fahrzeuge (Bug/Front = +z) ----------
export function pickup(b, color = 0xe8e4da) {
  b.box(0, 1.2, 0, 7, 3, 17, color);
  b.box(0, 4.2, 2, 6.6, 3, 6, color);
  b.box(0, 4.6, 5.05, 6, 2.2, 0.2, 0x8fb4c8, 'g', { tilt: -0.3 });
  b.box(3.35, 4.6, 2, 0.2, 2, 4.4, 0x8fb4c8, 'g'); b.box(-3.35, 4.6, 2, 0.2, 2, 4.4, 0x8fb4c8, 'g');
  b.box(0, 4.2, -4.5, 6.6, 1.4, 7, darker(color, 0.7));
  for (const [x, z] of [[-3.6, 5], [3.6, 5], [-3.6, -5], [3.6, -5]]) b.box(x, 0, z, 1.4, 3, 3, K.dark);
  b.box(2.6, 2.6, 8.55, 1.4, 0.8, 0.2, 0xfff4c0, 'e'); b.box(-2.6, 2.6, 8.55, 1.4, 0.8, 0.2, 0xfff4c0, 'e');
  b.box(2.6, 2.6, -8.55, 1.2, 0.8, 0.2, 0xd02020, 'e'); b.box(-2.6, 2.6, -8.55, 1.2, 0.8, 0.2, 0xd02020, 'e');
}
export function truck(b, color = 0xd8a040, cargo = 0x9a7a58) {
  b.box(0, 1.5, 0, 8, 2, 24, K.dark);
  b.box(0, 3.5, 8, 8, 7, 7, color);
  b.box(0, 7, 11.55, 7, 2.6, 0.2, 0x8fb4c8, 'g');
  b.box(0, 3.5, -4, 8.4, 6, 15, cargo);
  b.box(0, 9.5, -4, 8.6, 0.6, 15.2, darker(cargo, 0.8));
  for (const [x, z] of [[-4, 8], [4, 8], [-4, -2], [4, -2], [-4, -8], [4, -8]]) b.box(x, 0, z, 1.4, 3.4, 3.4, K.dark);
}
export function tractor(b, color = 0xb83a2a) {
  b.box(0, 3, 1, 5, 4, 10, color);
  b.box(0, 3, -4, 6, 8, 5, color);
  b.box(0, 11, -4, 7, 0.6, 6, K.dark);
  b.box(0, 7, -1.4, 5.4, 3.4, 0.2, 0x8fb4c8, 'g');
  b.box(1.5, 7, 5, 0.8, 4, 0.8, K.dark);
  b.box(4, 0, -4, 2, 7, 7, K.dark); b.box(-4, 0, -4, 2, 7, 7, K.dark);
  b.box(3.4, 0, 4.5, 1.6, 4, 4, K.dark); b.box(-3.4, 0, 4.5, 1.6, 4, 4, K.dark);
}
export function policeCar(b) {
  b.box(0, 1.2, 0, 7, 3, 17, 0xf0f0f0);
  b.box(0, 4.2, -0.5, 6.6, 2.8, 8, 0xf0f0f0);
  b.box(0, 2.3, 0, 7.1, 1, 17.1, 0x1f4aa0);
  b.box(0, 4.6, 3.6, 6, 2.2, 0.2, 0x8fb4c8, 'g', { tilt: -0.35 });
  b.box(3.35, 4.5, -0.5, 0.2, 2, 6, 0x8fb4c8, 'g'); b.box(-3.35, 4.5, -0.5, 0.2, 2, 6, 0x8fb4c8, 'g');
  for (const [x, z] of [[-3.6, 5], [3.6, 5], [-3.6, -5], [3.6, -5]]) b.box(x, 0, z, 1.4, 3, 3, K.dark);
}
export function donkeyCart(b) {
  b.box(0, 4, 7, 2.6, 3, 6, 0x8a8070); b.box(0, 6, 10.5, 2, 2.4, 2.6, 0x8a8070); b.box(0.6, 8.2, 10.5, 0.5, 1.6, 0.5, 0x6a6050); b.box(-0.6, 8.2, 10.5, 0.5, 1.6, 0.5, 0x6a6050);
  for (const [x, z] of [[-0.8, 5], [0.8, 5], [-0.8, 9], [0.8, 9]]) b.box(x, 0, z, 0.7, 4, 0.7, 0x7a7060);
  b.box(0, 2.5, -2, 7, 1, 8, K.plank); b.box(3.4, 3.5, -2, 0.4, 2, 8, K.plank); b.box(-3.4, 3.5, -2, 0.4, 2, 8, K.plank);
  b.box(4, 0, -2, 0.8, 4, 4, 0x5a4a34); b.box(-4, 0, -2, 0.8, 4, 4, 0x5a4a34);
  b.box(1.2, 3.5, 4, 0.4, 0.4, 6, K.plank); b.box(-1.2, 3.5, 4, 0.4, 0.4, 6, K.plank);
  b.box(0, 3.5, -2, 5, 2, 5, 0xe88a2a);
}

/** Person: Körper (ohne Beine); Beine einzeln über personLeg */
export function personBody(b, shirt, skin, robe = false, hat = 0) {
  if (robe) { b.box(0, 0.2, 0, 2.2, 5, 1.6, shirt); b.box(0, 5, 0, 2.2, 0.8, 1.4, shirt); }
  else { b.box(0, 3, 0, 2, 2.8, 1.2, shirt); }
  b.box(1.35, 3.2, 0, 0.7, 2.6, 0.7, robe ? shirt : skin); b.box(-1.35, 3.2, 0, 0.7, 2.6, 0.7, robe ? shirt : skin);
  b.box(0, 5.8, 0, 1.3, 1.3, 1.3, skin);
  if (hat === 1) b.box(0, 7.1, 0, 1.4, 0.6, 1.4, 0xb8392b);
  if (hat === 2) { b.box(0, 6.9, 0, 3.2, 0.25, 3.2, 0xd8c070); b.box(0, 7.1, 0, 1.5, 0.8, 1.5, 0xd8c070); }
  if (hat === 3) b.box(0, 6.3, -0.15, 1.5, 1.2, 1.4, shirt);
}
export function personLeg(b, color) { b.box(0, -3, 0, 0.85, 3, 0.9, color); }

// ---------- Eigene Spielfigur ----------
export const LOOK = {
  skins: [0xe8bf96, 0xc89064, 0xa06c48, 0x6e4a32],
  colors: [0xe8e4da, 0x2f5fa8, 0xc0392b, 0x3a7a5a, 0x22252c, 0xd8a040, 0x8a5aa0, 0xff5a3c],
  outfits: ['Hemd', 'Djellaba', 'Anzug', 'Trainingsanzug'],
  hats: ['Keine', 'Kappe', 'Fes', 'Strohhut', 'Kapuze'],
  beards: ['Kein Bart', 'Vollbart', 'Schnurrbart'],
};
export const DEFAULT_LOOK = { name: 'Samir', skin: 1, outfit: 0, color: 1, pants: 4, hat: 0, beard: 1 };

/** Körper der eigenen Figur (Füße bei y=0, Beine extra über personLeg) */
export function playerBody(b, a) {
  const skin = LOOK.skins[a.skin] ?? LOOK.skins[1], c = LOOK.colors[a.color] ?? LOOK.colors[1], pc = LOOK.colors[a.pants] ?? LOOK.colors[4];
  if (a.outfit === 1) { // Djellaba: langes Gewand mit Spitzkapuze
    b.box(0, 0.2, 0, 2.3, 5.2, 1.7, c); b.box(1.4, 3.2, 0, 0.8, 2.6, 0.9, c); b.box(-1.4, 3.2, 0, 0.8, 2.6, 0.9, c);
    b.box(0, 3.4, 0.86, 0.3, 2, 0.1, darker(c, 0.75));
  } else {
    const top = a.outfit === 2 ? 0x22252c : c;
    b.box(0, 3, 0, 2, 2.8, 1.2, top); b.box(1.35, 3.2, 0, 0.7, 2.6, 0.7, top); b.box(-1.35, 3.2, 0, 0.7, 2.6, 0.7, top);
    if (a.outfit === 2) { b.box(0, 4.2, 0.62, 0.7, 1.6, 0.1, 0xeeeeee); b.box(0, 4.4, 0.66, 0.3, 1.3, 0.1, c); }
    if (a.outfit === 3) { b.box(0.7, 3, 0.62, 0.15, 2.8, 0.1, 0xeeeeee); b.box(-0.7, 3, 0.62, 0.15, 2.8, 0.1, 0xeeeeee); }
    b.box(0, 2.8, 0, 2.05, 0.4, 1.25, a.outfit === 3 ? c : pc);
  }
  b.box(1.35, 3.0, 0, 0.6, 0.5, 0.6, skin); b.box(-1.35, 3.0, 0, 0.6, 0.5, 0.6, skin);
  b.box(0, 5.8, 0, 1.4, 1.4, 1.4, skin);
  b.box(0.35, 6.55, 0.71, 0.25, 0.25, 0.05, 0x1a1a1a); b.box(-0.35, 6.55, 0.71, 0.25, 0.25, 0.05, 0x1a1a1a);
  if (a.beard === 1) { b.box(0, 5.75, 0.62, 1.45, 0.6, 0.3, 0x2a2018); b.box(0, 5.75, 0, 1.45, 0.8, 1.2, 0x2a2018); }
  if (a.beard === 2) b.box(0, 6.15, 0.72, 0.8, 0.2, 0.1, 0x2a2018);
  if (a.hat === 0 || a.hat === 3) b.box(0, 7.0, -0.1, 1.45, 0.35, 1.3, 0x2a2018);
  if (a.hat === 1) { b.box(0, 7.0, 0, 1.5, 0.6, 1.5, c); b.box(0, 7.0, 1.0, 1.4, 0.2, 0.8, c); }
  if (a.hat === 2) { b.box(0, 7.1, 0, 1.2, 1.0, 1.2, 0xb8392b); b.box(0.5, 7.6, -0.4, 0.15, 0.8, 0.15, 0x1a1a1a); }
  if (a.hat === 3) { b.box(0, 7.1, 0, 3.4, 0.25, 3.4, 0xd8c070); b.box(0, 7.3, 0, 1.6, 0.8, 1.6, 0xd8c070); }
  if (a.hat === 4 || a.outfit === 1) { b.box(0, 6.0, -0.2, 1.7, 1.6, 1.4, a.outfit === 1 ? c : 0x5a5a64); b.box(0, 7.4, -0.5, 0.9, 0.9, 0.9, a.outfit === 1 ? c : 0x5a5a64); }
}
export const playerPants = (a) => (a.outfit === 1 ? (LOOK.colors[a.color] ?? 0x8a7a5a) : a.outfit === 3 ? (LOOK.colors[a.color]) : (LOOK.colors[a.pants] ?? 0x22252c));

// ---------- Luxus ----------
export function sportsCar(b, color = 0xc0392b) {
  b.box(0, 1, 0, 7, 2, 17, color);
  b.box(0, 3, -1, 6, 1.6, 7, color);
  b.box(0, 3.1, 2.6, 5.6, 1.4, 0.2, 0x8fb4c8, 'g', { tilt: -0.9 });
  b.box(3.05, 3.1, -1, 0.2, 1.2, 5, 0x8fb4c8, 'g'); b.box(-3.05, 3.1, -1, 0.2, 1.2, 5, 0x8fb4c8, 'g');
  b.box(0, 3, -7.5, 7, 0.4, 2, 0x1a1a1a);
  for (const [x, z] of [[-3.4, 5], [3.4, 5], [-3.4, -5.5], [3.4, -5.5]]) b.box(x, 0, z, 1.2, 2.6, 3, K.dark);
  b.box(2.4, 1.8, 8.55, 1.6, 0.6, 0.2, 0xfff4c0, 'e'); b.box(-2.4, 1.8, 8.55, 1.6, 0.6, 0.2, 0xfff4c0, 'e');
}
/** Kleiner zweimotoriger Frachtflieger (eigenes Design), Nase zeigt nach +z */
export function cargoPlane(b, stripe = 0xc0392b) {
  b.box(0, 2.5, 0, 9, 9, 52, 0xeeeeea);                 // Rumpf
  b.box(0, 3.5, 27, 7, 7, 4, 0xeeeeea); b.box(0, 4.5, 30, 5, 5, 2, 0xd8d6cc);
  b.box(0, 8, 25.2, 7, 2.4, 0.4, 0x2a3550, 'g', { tilt: -0.5 });
  b.box(4.55, 5, 0, 0.2, 1.6, 50, stripe); b.box(-4.55, 5, 0, 0.2, 1.6, 50, stripe);
  for (let z = -16; z <= 18; z += 4) { b.box(4.6, 7, z, 0.2, 1.2, 1.6, 0x2a3550, 'g'); b.box(-4.6, 7, z, 0.2, 1.2, 1.6, 0x2a3550, 'g'); }
  b.box(0, 11, 4, 86, 1.2, 12, 0xe2e2dc);               // Tragflächen
  b.box(43, 11, 4, 2, 1.2, 12, stripe); b.box(-43, 11, 4, 2, 1.2, 12, stripe);
  for (const x of [-16, 16]) { b.box(x, 8.5, 9, 5, 5, 14, 0xd8d6cc); b.box(x, 8.5, 16.4, 2, 2, 1, 0x3a3a3a); b.box(x, 11, 17, 0.6, 16, 0.4, 0x2a2a2a); }
  b.box(0, 5, -27, 7, 6, 4, 0xeeeeea);                  // Heck
  b.box(0, 7, -29, 30, 1, 7, 0xe2e2dc); b.box(0, 8, -29, 1.2, 14, 8, 0xe2e2dc); b.box(0, 17, -30, 1.3, 4, 6, stripe);
  b.box(0, 0, 18, 1.2, 2.6, 1.2, 0x3a3a3a); b.box(6, 0, 3, 2, 2.6, 2, 0x2a2a2a); b.box(-6, 0, 3, 2, 2.6, 2, 0x2a2a2a);
  b.box(42, 11.5, 4, 0.6, 0.6, 0.6, 0x3cff7a, 'e'); b.box(-42, 11.5, 4, 0.6, 0.6, 0.6, 0xff3a3a, 'e');
}
export function helicopter(b) {
  b.box(0, 1.6, 2, 6, 6, 12, 0x1d2433);
  b.box(0, 3, 8.2, 5.4, 4, 0.4, 0x8fb4c8, 'g', { tilt: -0.5 });
  b.box(3.05, 3.6, 3, 0.2, 2.6, 6, 0x8fb4c8, 'g'); b.box(-3.05, 3.6, 3, 0.2, 2.6, 6, 0x8fb4c8, 'g');
  b.box(0, 4, -9, 1.6, 1.6, 14, 0x1d2433); b.box(0, 4.4, -16, 0.6, 4, 2.4, 0xff5a3c);
  b.box(0, 7.6, 2, 2, 1, 2, 0x5a5a5a, 'c');
  b.box(0, 8.6, 2, 1, 0.3, 36, 0x2a2a2a, 'm', { yaw: 0.5 }); b.box(0, 8.6, 2, 1, 0.3, 36, 0x2a2a2a, 'm', { yaw: 0.5 + Math.PI / 2 });
  b.box(3, 0, 2, 0.5, 0.5, 13, 0x9a9a92, 'c'); b.box(-3, 0, 2, 0.5, 0.5, 13, 0x9a9a92, 'c');
  for (const z of [-2, 6]) { b.box(3, 0.5, z, 0.4, 1.4, 0.4, 0x9a9a92, 'c'); b.box(-3, 0.5, z, 0.4, 1.4, 0.4, 0x9a9a92, 'c'); }
  b.box(0, 1.8, 2, 6.1, 0.6, 12.1, 0xff5a3c);
}

/** Einzelne Pflanze einer Sorte (Meter-Einheiten, b.at(..., unit = 1)). stage 0–1, locked = dunkle Silhouette */
export function plantModel(b, st, stage = 1, locked = false) {
  const g = 0.12 + Math.min(1, stage * 1.05) * 1.35, H = g * st.h, W = (0.55 + g * 0.55) * st.w;
  const mul = (c, f) => { const r = Math.min(255, Math.round(c[0] * 255 * f)), gg = Math.min(255, Math.round(c[1] * 255 * f)), bl = Math.min(255, Math.round(c[2] * 255 * f)); return (r << 16) | (gg << 8) | bl; };
  if (st.crop === 'koka') {
    // Koka-Strauch: runder Busch, kleine ovale Blätter, rote Beeren
    const leaf = (f) => (locked ? 0x1d2433 : mul(st.tint, f)), K2 = Math.min(1.9, H) * 0.85, KW = (0.6 + g * 0.5) * st.w;
    b.box(0, 0, 0, 0.12 * KW, 0.35 * K2, 0.12 * KW, locked ? 0x1d2433 : 0x6a5a48);
    for (const [x, y, z, w, h, d, f] of [[0, 0.22, 0, 0.95, 0.3, 0.9, 0.7], [0, 0.45, 0, 1.1, 0.35, 1.05, 0.82], [0.12, 0.75, -0.08, 0.85, 0.3, 0.8, 0.95], [-0.18, 0.72, 0.14, 0.62, 0.3, 0.6, 0.9], [0.02, 0.98, 0.02, 0.5, 0.2, 0.5, 1.05]]) b.box(x * KW, y * K2, z * KW, w * KW, h * K2, d * KW, leaf(f));
    for (let k = 0; k < 10; k++) { const a = k * 0.63 + (k % 2) * 0.3, rr = 0.52 + (k % 3) * 0.04; b.box(Math.sin(a) * rr * KW, (0.35 + (k % 4) * 0.17) * K2, Math.cos(a) * rr * KW, 0.16 * KW, 0.04, 0.26 * KW, leaf(k % 2 ? 1 : 0.88), 'm', { tilt: 0.5, yaw: a }); }
    if (stage > 0.45 && !locked) for (const [x, y, z] of [[0.5, 0.55, 0.12], [-0.48, 0.5, -0.2], [0.18, 0.86, 0.42], [-0.22, 0.9, -0.38], [0.36, 0.42, -0.42], [-0.3, 0.4, 0.44], [0.05, 1.08, 0.18], [0.55, 0.78, -0.1]]) b.box(x * KW, y * K2, z * KW, 0.09 * KW, 0.09 * K2, 0.09 * KW, mul(st.bud, 1));
    return;
  }
  if (st.nat) return natPlant(b, st, stage, locked, g, mul);
  const late = st.late && stage > 0.7 ? st.late : st.tint;
  const leaf = (f) => (locked ? 0x1d2433 : mul(late, f)), bud = (f) => (locked ? 0x262f44 : mul(st.bud, f));
  b.box(0, 0, 0, 0.18 * W, 0.5 * H, 0.18 * W, locked ? 0x1d2433 : 0x6a5a3a);
  b.box(0, 0.25 * H, 0, 0.9 * W, 0.35 * H, 0.9 * W, leaf(0.72)); b.box(0, 0.55 * H, 0, 0.7 * W, 0.35 * H, 0.7 * W, leaf(0.85)); b.box(0, 0.85 * H, 0, 0.45 * W, 0.35 * H, 0.45 * W, leaf(0.95));
  b.box(0, 1.15 * H, 0, 0.22 * W, 0.25 * H, 0.22 * W, leaf(1.05));
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; for (const d of [0, 0.35, -0.35]) b.box(Math.sin(a + d) * (d ? 0.42 : 0.5) * W, 0.49 * H, Math.cos(a + d) * (d ? 0.42 : 0.5) * W, (d ? 0.08 : 0.12) * W, 0.05, (d ? 0.32 : 0.42) * W, leaf(0.8), 'm', { tilt: 0.35, yaw: a + d }); }
  if (stage > 0.45) {
    const k = Math.min(1, (stage - 0.45) / 0.5), bw = W * (0.4 + k * 0.75);
    b.box(0, 1.0 * H, 0, 0.32 * bw, 0.55 * H, 0.32 * bw, bud(1)); b.box(0, 1.5 * H, 0, 0.2 * bw, 0.18 * H, 0.2 * bw, bud(0.96));
    for (const [x, z] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) b.box(x * bw, 0.68 * H, z * bw, 0.2 * bw, 0.26 * H, 0.2 * bw, bud(0.92));
    if (k > 0.5 && !locked) for (const [x, y, z] of [[0.17, 1.25, 0.05], [-0.17, 1.12, -0.06], [0.05, 1.4, 0.17], [-0.06, 1.32, -0.17], [0.32, 0.82, 0.08], [0.1, 1.55, 0.02]]) b.box(x * bw, y * H, z * bw, 0.07, 0.07, 0.07, 0xff8a3a);
    plantEffects(b, st, k, bw, H, locked, mul);
  }
}

/** Effekte der Sorten: Frost-Glitzer und Exoten-Formen (Kristall, Regenbogen, Drache, Goldregen, Neonpuls, Sammler-Exoten) */
function plantEffects(b, st, k, bw, H, locked, mul) {
    if (st.frost > 0.4 && !locked) for (let q = 0; q < Math.round(st.frost * 10); q++) { const a = q * 2.4; b.box(Math.sin(a) * 0.17 * bw, (1.05 + (q % 4) * 0.12) * H, Math.cos(a) * 0.17 * bw, 0.04, 0.04, 0.04, 0xffffff, 'e'); }
  // Exoten aus dem Mischkessel
  if (!locked && k > 0.3) {
    const m = st.mutation;
    if (m === 'kristall') { for (let i = 0; i < 9; i++) { const a = i * 2.39, rr = 0.16 + (i % 3) * 0.06, y = 0.85 + (i % 4) * 0.17; b.box(Math.sin(a) * rr * bw, y * H, Math.cos(a) * rr * bw, 0.07 * bw, (0.34 + (i % 3) * 0.1) * H, 0.07 * bw, 0xbfeaff, 'g', { tilt: 0.5 + (i % 2) * 0.3, yaw: a }); } b.box(0, 1.55 * H, 0, 0.09 * bw, 0.42 * H, 0.09 * bw, 0xe0f6ff, 'e'); }
    if (m === 'regenbogen') [0xff3b3b, 0xff8a2a, 0xffe03a, 0x46d46e, 0x3fc8f0, 0x4a6aff, 0xb469ff].forEach((c, i) => { const y = 0.72 + i * 0.13, w = 0.4 - i * 0.035; b.box(0, y * H, 0, w * bw, 0.13 * H, w * bw, c); b.box(w * 0.75 * bw, (y - 0.05) * H, 0, w * 0.45 * bw, 0.12 * H, w * 0.45 * bw, c); b.box(-w * 0.75 * bw, (y - 0.02) * H, 0, w * 0.45 * bw, 0.12 * H, w * 0.45 * bw, c); });
    if (m === 'drache') for (let i = 0; i < 16; i++) { const a = i * 2.39, y = 0.85 + (i % 5) * 0.15, rr = 0.17 - (y - 0.85) * 0.12; b.box(Math.sin(a) * rr * bw, y * H, Math.cos(a) * rr * bw, 0.05 * bw, 0.05 * H, 0.2 * bw, i % 2 ? 0x5ad04a : 0x8ae85a, 'm', { tilt: -0.5, yaw: a }); }
    if (m === 'goldregen') {
      b.box(0, 0.92 * H, 0, 0.44 * bw, 0.7 * H, 0.44 * bw, 0xf0b020); b.box(0, 1.2 * H, 0, 0.38 * bw, 0.42 * H, 0.38 * bw, 0xffc83a); b.box(0, 1.55 * H, 0, 0.28 * bw, 0.24 * H, 0.28 * bw, 0xffe060); b.box(0, 1.62 * H, 0, 0.18 * bw, 0.18 * H, 0.18 * bw, 0xfff2a8, 'e');
      for (const [x, z] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) { b.box(x * bw, 0.62 * H, z * bw, 0.23 * bw, 0.3 * H, 0.23 * bw, 0xe0a018); b.box(x * bw, 0.86 * H, z * bw, 0.15 * bw, 0.08 * H, 0.15 * bw, 0xffe27a, 'e'); b.box(x * bw, 0.94 * H, z * bw, 0.05 * bw, 0.07 * H, 0.05 * bw, 0xffffff, 'e', { yaw: 0.785 }); }
      b.box(0, 1.8 * H, 0, 0.08 * bw, 0.11 * H, 0.08 * bw, 0xf0faff, 'e', { yaw: 0.785 }); b.box(0, 1.9 * H, 0, 0.04 * bw, 0.05 * H, 0.04 * bw, 0xffffff, 'e');
      for (let i = 0; i < 7; i++) { const a = i * 0.9; b.box(Math.sin(a) * 0.3 * bw, (0.35 + (i % 4) * 0.12) * H, Math.cos(a) * 0.3 * bw, 0.05, 0.12, 0.05, 0xffd24a, 'e'); }
    }
    if (m === 'neonpuls') { b.box(0, 0.95 * H, 0, 0.46 * bw, 0.72 * H, 0.46 * bw, mul(st.bud, 1), 'e'); b.box(0, 1.6 * H, 0, 0.3 * bw, 0.26 * H, 0.3 * bw, mul(st.bud, 1.1), 'e'); }
    if (NEW_EXO.includes(m)) exoShape(b, m, bw, H, null, m === 'diamantkrone' ? 'g' : 'm', 'e');
  }
}
/** Natürliche Pflanze (neue Sorten aus dem Mischkessel): Wuchsform, Fächerblätter in zwei Grüntönen, Blütenform */
function natPlant(b, st, stage, locked, g, mul) {
  const form = st.form ?? 1, H = g * st.h * ([0.86, 1, 1.16, 0.76, 1.3][form] ?? 1), W = (0.55 + g * 0.55) * st.w * ([1.14, 1, 0.8, 1.32, 0.72][form] ?? 1);
  const lf = st.leaf ?? 'normal', bwF = lf === 'schmal' ? 0.045 : lf === 'breit' ? 0.12 : 0.07, blF = lf === 'schmal' ? 1.15 : lf === 'breit' ? 0.85 : 1;
  const base = st.late && stage > 0.7 ? st.late : st.tint;
  const leaf = (f, alt) => (locked ? 0x1d2433 : mul(alt && st.leaf2 ? st.leaf2 : base, f)), bud = (f) => (locked ? 0x262f44 : mul(st.bud, f));
  b.box(0, 0, 0, 0.14 * W, 0.6 * H, 0.14 * W, locked ? 0x1d2433 : 0x5e6a3a);
  // Laubstockwerke: je Etage ein Blattpolster (abwechselnd zwei Grüntöne, leicht verdreht) und ein Kranz aus Fächerblättern
  const tiers = form === 4 ? 6 : form === 2 ? 5 : form === 0 || form === 3 ? 3 : 4, n = form === 0 || form === 3 ? 7 : 5;
  for (let t = 0; t < tiers; t++) {
    const u = t / tiers, y = (0.16 + u * 0.92) * H, r = (1 - u * 0.78) * (form === 0 ? 0.95 : 0.85) * W, th = (1.05 / tiers) * H;
    b.box(0, y, 0, r * 0.82, th * 0.9, r * 0.82, leaf(0.7 + u * 0.3, t % 2), 'm', { yaw: t % 2 ? 0.785 : 0 });
    for (let k = 0; k < n; k++) {
      const a = k * (2 * Math.PI / n) + t * 0.5;
      for (const [d, l0] of lf === 'schmal' ? [[0, 1], [0.24, 0.8], [-0.24, 0.8], [0.46, 0.55], [-0.46, 0.55]] : [[0, 1], [0.3, 0.7], [-0.3, 0.7]]) { const l = l0 * blF; b.box(Math.sin(a + d) * r * 0.42 * l, y + th * 0.15, Math.cos(a + d) * r * 0.42 * l, bwF * W, 0.04, r * 0.62 * l, leaf(0.8 + u * 0.15, (k + t) % 2), 'm', { tilt: 0.45, yaw: a + d });
        if (lf === 'gezackt' && d === 0) for (const q of [-1, 1]) b.box(Math.sin(a + q * 0.22) * r * 0.36, y + th * 0.18, Math.cos(a + q * 0.22) * r * 0.36, 0.05 * W, 0.04, r * 0.18, leaf(0.85, 1), 'm', { tilt: 0.45, yaw: a + q * 0.9 }); }
    }
  }
  if (stage <= 0.45) return;
  const k = Math.min(1, (stage - 0.45) / 0.5), bw = W * (0.35 + k * 0.6), sh = st.budShape ?? 'dicht';
  if (sh === 'lang') { for (let i = 0; i < 7; i++) { const y = (0.68 + i * 0.12) * H, o = (i % 2 ? 0.05 : -0.05) * bw, w = (0.27 - i * 0.016) * bw; b.box(o, y, -o, w, 0.13 * H, w, bud(0.9 + i * 0.02)); } }
  else if (sh === 'luftig') { for (let i = 0; i < 6; i++) { const a = i * 1.05, rr = 0.24 * bw; b.box(Math.sin(a) * rr, (0.72 + (i % 3) * 0.17) * H, Math.cos(a) * rr, 0.14 * bw, 0.16 * H, 0.14 * bw, bud(0.92)); } b.box(0, 1.05 * H, 0, 0.16 * bw, 0.32 * H, 0.16 * bw, bud(1)); }
  else if (sh === 'rund') { b.box(0, 0.95 * H, 0, 0.3 * bw, 0.36 * H, 0.3 * bw, bud(1)); b.box(0, 1.02 * H, 0, 0.38 * bw, 0.2 * H, 0.24 * bw, bud(0.94)); b.box(0, 1.02 * H, 0, 0.24 * bw, 0.2 * H, 0.38 * bw, bud(0.94)); b.box(0, 1.3 * H, 0, 0.16 * bw, 0.12 * H, 0.16 * bw, bud(0.97)); }
  else { b.box(0, 0.84 * H, 0, 0.28 * bw, 0.6 * H, 0.28 * bw, bud(1)); b.box(0, 1.42 * H, 0, 0.17 * bw, 0.14 * H, 0.17 * bw, bud(0.95)); for (const [x, z] of [[0.28, 0], [-0.28, 0], [0, 0.28], [0, -0.28]]) b.box(x * bw, 0.62 * H, z * bw, 0.16 * bw, 0.22 * H, 0.16 * bw, bud(0.9)); }
  if (k > 0.5 && !locked) for (const [x, y, z] of [[0.12, 1.18, 0.05], [-0.1, 1.04, -0.08], [0.04, 1.3, 0.12]]) b.box(x * bw, y * H, z * bw, 0.05, 0.05, 0.05, st.pistil ?? 0xd08a4a);
  plantEffects(b, st, k, bw, H, locked, mul);
}

// ---------- Bäume der anderen Welten ----------
/** Fichte (Russland), mit Schnee auf den Ästen */
export function spruce(b, h = 26, seed = 1, snow = true) {
  b.box(0, 0, 0, 1.6, h * 0.3, 1.6, 0x5a4030);
  const layers = 5, g = [0x2a4a32, 0x2f5236, 0x24402c];
  for (let i = 0; i < layers; i++) {
    const y = h * 0.18 + i * h * 0.16, w = 11 - i * 2 + R(seed, i) * 1.5;
    b.box(0, y, 0, w, h * 0.17, w, g[i % 3]);
    if (snow) b.box(0, y + h * 0.17, 0, w * 0.7, 0.5, w * 0.7, 0xf2f6fa);
  }
  b.box(0, h * 0.98, 0, 1.4, 2.4, 1.4, g[0]);
}
/** Birke: weißer Stamm mit dunklen Flecken, lichte Krone */
export function birch(b, h = 24, seed = 1) {
  b.box(0, 0, 0, 1.4, h * 0.75, 1.4, 0xe8e6e0);
  for (let y = 2; y < h * 0.7; y += 3) b.box(R(seed, y) > 0.5 ? 0.45 : -0.45, y, 0, 0.6, 0.5, 1.45, 0x2a2a2a);
  const c = [0xb8c860, 0xd8c040, 0x9ab84a][Math.floor(R(seed, 9) * 3)];
  for (const [x, y, z, w, hh, d] of [[0, h * 0.62, 0, 7, 5, 7], [-2, h * 0.75, 1, 5, 4, 5], [2, h * 0.8, -1, 4, 4, 5], [0, h * 0.92, 0, 4, 3, 4]]) b.box(x, y, z, w, hh, d, c);
}
/** Mangrove: Stelzwurzeln, flache dunkle Krone (Lagune) */
export function mangrove(b, seed = 1) {
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + R(seed, i); b.box(Math.sin(a) * 2.4, -1, Math.cos(a) * 2.4, 0.6, 4, 0.6, 0x6a5a40, 'm', { tilt: 0.45, yaw: a + Math.PI }); }
  b.box(0, 2.5, 0, 1.4, 5, 1.4, 0x6a5a40);
  for (const [x, y, z, w, hh, d] of [[0, 7, 0, 11, 3, 10], [-3, 8.5, 2, 6, 2.5, 6], [3, 8.5, -2, 6, 2.5, 6], [0, 10, 0, 5, 2, 5]]) b.box(x, y, z, w, hh, d, [0x2f5a2a, 0x3a6a30, 0x2a5026][(x + 3) % 3]);
}
/** Sumpfzypresse mit hängendem Moos (Lagune) */
export function cypress(b, h = 30, seed = 1) {
  b.box(0, 0, 0, 3.4, 2, 3.4, 0x6a5a48); b.box(0, 2, 0, 2, h * 0.7, 2, 0x6a5a48);
  for (let i = 0; i < 4; i++) {
    const y = h * 0.45 + i * h * 0.13, w = 8 - i * 1.4;
    b.box((R(seed, i) - 0.5) * 2, y, (R(seed, i + 4) - 0.5) * 2, w, h * 0.12, w, [0x4a6a38, 0x56763e][i % 2]);
    b.box(w / 2 - 0.5, y - 3, 0, 0.5, 3, 0.5, 0x9aa890); b.box(-w / 2 + 0.5, y - 2.4, 0.8, 0.5, 2.4, 0.5, 0x9aa890);
  }
}
/** Dschungelbaum: hoher Stamm, breite Etagen-Krone, Lianen (Tropen) */
export function jungleTree(b, h = 34, seed = 1) {
  b.box(0, 0, 0, 2.6, h * 0.8, 2.6, 0x7a5a3a);
  for (const a of [0, 1.6, 3.2, 4.8]) b.box(Math.sin(a) * 1.8, 0, Math.cos(a) * 1.8, 0.8, 3, 2.4, 0x7a5a3a, 'm', { yaw: a });
  const g = [0x2a8a32, 0x34a03a, 0x228028];
  for (const [x, y, z, w, hh, d] of [[0, h * 0.72, 0, 15, 4, 14], [-4, h * 0.82, 3, 9, 3.5, 9], [4, h * 0.85, -3, 9, 3.5, 8], [0, h * 0.95, 0, 8, 3, 8]]) b.box(x, y, z, w, hh, d, g[Math.floor(R(seed, x + y) * 3)]);
  for (let i = 0; i < 3; i++) b.box(-6 + i * 6, h * 0.45, 5 - i * 4, 0.4, h * 0.27, 0.4, 0x3a7a2a);
  if (R(seed, 7) > 0.5) b.box(5, h * 0.7, 4, 1.4, 1.4, 1.4, 0xe84a3a);
}
/** Kapokbaum: Urwaldriese mit Brettwurzeln und Schirmkrone, Lianen und Bromelien */
export function kapok(b, h = 60, seed = 1) {
  b.box(0, 0, 0, 3.6, h * 0.78, 3.6, 0x8a7a62);
  for (const a of [0.3, 1.9, 3.4, 5]) { b.box(Math.sin(a) * 2.6, 0, Math.cos(a) * 2.6, 1, 6, 3.6, 0x8a7a62, 'm', { yaw: a }); b.box(Math.sin(a) * 4, 0, Math.cos(a) * 4, 0.8, 2.6, 2.4, 0x7a6a52, 'm', { yaw: a }); }
  for (const a of [0.8, 2.9, 4.6]) b.box(Math.sin(a) * 4, h * 0.62, Math.cos(a) * 4, 1, 1, 9, 0x7a6a52, 'm', { yaw: a, tilt: -0.5 });
  const g = [0x1f7a2a, 0x2a8a30, 0x18682a, 0x34983a];
  for (const [x, y, z, w, hh, d] of [[0, h * 0.78, 0, 26, 4, 24], [-7, h * 0.86, 4, 14, 4, 13], [7, h * 0.88, -4, 15, 4, 12], [0, h * 0.94, 0, 12, 3.4, 12], [5, h * 0.8, 8, 10, 3, 8]]) b.box(x, y, z, w, hh, d, g[Math.floor(R(seed, x + y) * 4)]);
  for (let i = 0; i < 6; i++) { const a = i * 1.1 + seed, r = 8 + (i % 3) * 3; b.box(Math.sin(a) * r, h * 0.42, Math.cos(a) * r, 0.35, h * 0.36, 0.35, 0x2f6a24); }
  for (let i = 0; i < 3; i++) b.box(Math.sin(i * 2.1) * 2.1, h * (0.3 + i * 0.15), Math.cos(i * 2.1) * 2.1, 1.6, 1.2, 1.6, [0xe84a7a, 0xf0a030, 0xd8302a][i]);
}
/** Bananenstaude */
export function banana(b, seed = 1) {
  b.box(0, 0, 0, 0.9, 7, 0.9, 0x6a8a3a);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + seed; b.box(Math.sin(a) * 2.2, 6.4, Math.cos(a) * 2.2, 1.6, 0.3, 5.4, [0x4aa040, 0x5ab04a][i % 2], 'm', { tilt: -0.45, yaw: a }); }
  if (R(seed, 3) > 0.4) { b.box(0.7, 4.6, 0.3, 1, 1.6, 1, 0x9ab83a); b.box(0.9, 3.8, 0.4, 0.4, 0.8, 0.4, 0x7a2a4a); }
}
/** Großer Farn (Tropen-Unterholz) */
export function fern(b, seed = 1) {
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + seed; b.box(Math.sin(a) * 2, 0.6, Math.cos(a) * 2, 1.4, 0.5, 6, [0x3aa040, 0x48b04a][i % 2], 'm', { tilt: -0.5, yaw: a }); }
}
/** Pizza-Roller mit Fahrer und Warmhaltebox (Nase nach +z) */
export function pizzaScooter(b, rider = true) {
  b.box(0, 1.2, 0, 1.8, 0.8, 6, 0xd8382a); b.box(0, 2, 1.6, 1.6, 2.2, 1.4, 0xd8382a);
  b.box(0, 4.2, 2.4, 3, 0.4, 0.4, 0x2a2a2a); b.box(0, 2.4, -0.6, 1.4, 0.6, 2.6, 0x2a2a2a);
  for (const z of [2.6, -2.4]) b.box(0, 0, z, 0.8, 2.2, 2.2, 0x1d1d1d);
  b.box(0, 3.4, 3.2, 0.8, 0.6, 0.3, 0xfff0b0, 'e');
  // Warmhaltebox mit Pizza-Stück
  b.box(0, 2.6, -2.6, 3, 3, 3, 0xd8382a); b.box(0, 5.6, -2.6, 3.1, 0.3, 3.1, 0xf2f2f2);
  b.box(1.56, 3.4, -2.6, 0.1, 1.6, 1.6, 0xf0c040); b.box(1.6, 3.6, -2.6, 0.1, 0.8, 0.8, 0xd8382a);
  b.box(-1.56, 3.4, -2.6, 0.1, 1.6, 1.6, 0xf0c040); b.box(-1.6, 3.6, -2.6, 0.1, 0.8, 0.8, 0xd8382a);
  if (rider) { b.box(0, 2.6, -0.4, 1.6, 3, 1.2, 0xf2f2f2); b.box(0, 5.6, -0.2, 1.4, 1.4, 1.4, 0xd8382a); b.box(0, 5.6, 0.4, 1, 0.6, 0.3, 0x22303f, 'g'); }
}
/** Stapel Pizzakartons */
export function pizzaBoxes(b, n = 5) {
  for (let i = 0; i < n; i++) { b.box(0, i * 0.7, 0, 3.4, 0.65, 3.4, 0xe8d8b8); b.box(0, i * 0.7 + 0.66, 0, 1.6, 0.05, 1.6, 0xd8382a); }
}

// ---------- Koh Sawan: tropische Pflanzen (Einheit Voxel, 0,25 m) ----------
const TG = [0x3f6e34, 0x4f7f3a, 0x5a8c40, 0x345d35, 0x466f36];
/** Regenbaum: kurzer, kräftiger Stamm, sehr breite flache Schirmkrone */
export function rainTree(b, h = 26, seed = 1) {
  const tr = 0x6a5240;
  b.box(0, 0, 0, 2.4, h * 0.55, 2.4, tr);
  for (const a of [0.4, 2.5, 4.4]) b.box(Math.sin(a) * 3, h * 0.5, Math.cos(a) * 3, 1.2, 1.2, 7, tr, 'm', { yaw: a, tilt: -0.55 });
  const w = 20 + R(seed, 1) * 8;
  for (const [x, y, z, ww, hh, dd] of [[0, h * 0.62, 0, w, 3.4, w * 0.9], [-w * 0.25, h * 0.7, w * 0.15, w * 0.6, 3, w * 0.55], [w * 0.22, h * 0.72, -w * 0.18, w * 0.55, 2.8, w * 0.5], [0, h * 0.8, 0, w * 0.5, 2.4, w * 0.45]])
    b.box(x, y, z, ww, hh, dd, TG[Math.floor(R(seed, x + y) * TG.length)]);
}
/** Hoher Tropenbaum: schlanker heller Stamm, Krone in Etagen */
export function tallTree(b, h = 44, seed = 1) {
  b.box(0, 0, 0, 2, h * 0.75, 2, 0x9a8a72);
  for (const a of [0.5, 2.1, 3.7, 5.3]) b.box(Math.sin(a) * 1.5, 0, Math.cos(a) * 1.5, 0.7, 2.4, 2.2, 0x9a8a72, 'm', { yaw: a });
  const lv = [[0.62, 12], [0.76, 10], [0.9, 7]];
  lv.forEach(([t, s], i) => { const ox = (R(seed, i) - 0.5) * 3; b.box(ox, h * t, -ox * 0.6, s + R(seed, i + 4) * 3, 3, s, TG[(i + Math.floor(seed)) % TG.length]); });
  b.box(0, h * 0.98, 0, 5, 2, 5, TG[2]);
}
/** Frangipani: kleiner Baum mit gegabelten Ästen und weißen/rosa Blüten */
export function frangipani(b, seed = 1) {
  b.box(0, 0, 0, 1.2, 6, 1.2, 0x8a7a68);
  const fl = R(seed, 2) < 0.5 ? 0xf6f0e0 : 0xf2a8b8;
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + R(seed, i), x = Math.sin(a) * 2.4, z = Math.cos(a) * 2.4;
    b.box(x / 2, 5.4, z / 2, 0.8, 0.8, 3.6, 0x8a7a68, 'm', { yaw: a, tilt: -0.6 });
    b.box(x, 7.6, z, 3.4, 1.6, 3.4, 0x4f7f3a);
    for (let k = 0; k < 3; k++) b.box(x + (R(seed, i * 3 + k) - 0.5) * 2.6, 9.2, z + (R(seed, k * 5 + i) - 0.5) * 2.6, 0.7, 0.5, 0.7, fl);
  }
}
/** Bambushain: dichte Gruppe dünner Halme mit Blattbüscheln */
export function bamboo(b, seed = 1) {
  const n = 5 + Math.floor(R(seed, 1) * 4);
  for (let i = 0; i < n; i++) {
    const x = (R(seed, i) - 0.5) * 7, z = (R(seed, i + 30) - 0.5) * 7, h = 22 + R(seed, i + 60) * 18, lean = (R(seed, i + 90) - 0.5) * 0.25, a = R(seed, i + 120) * 6.28;
    b.box(x, 0, z, 0.55, h, 0.55, R(seed, i + 7) < 0.5 ? 0x8aa84a : 0x7a9a40, 'm', { tilt: lean, yaw: a });
    for (let k = 0; k < 2; k++) b.box(x + Math.sin(a) * lean * h * (0.7 + k * 0.15), h * (0.7 + k * 0.15), z + Math.cos(a) * lean * h * (0.7 + k * 0.1), 3.2 - k * 0.6, 1.2, 1.4, k & 1 ? 0x6a9a3a : 0x5a8c34, 'm', { yaw: a + k });
  }
}
/** Große Blattpflanze (Elefantenohr): breite, schräg stehende Blätter */
export function broadLeaf(b, seed = 1) {
  const n = 4 + Math.floor(R(seed, 1) * 3);
  for (let i = 0; i < n; i++) {
    const a = i * (6.28 / n) + R(seed, i), h = 2.5 + R(seed, i + 9) * 2;
    b.box(Math.sin(a) * 0.8, 0, Math.cos(a) * 0.8, 0.3, h, 0.3, 0x5a8a3a);
    b.box(Math.sin(a) * 2, h - 0.3, Math.cos(a) * 2, 2.6, 0.3, 3.4, i & 1 ? 0x3f7a34 : 0x4a8a3a, 'm', { yaw: a, tilt: -0.5 });
  }
}
/** Blühender Strauch (Hibiskus/Bougainvillea) */
export function flowerShrub(b, seed = 1) {
  const fl = [0xd8405a, 0xe86a9a, 0xf0b038, 0xe8e0d0, 0xc04ac0][Math.floor(R(seed, 1) * 5)];
  const n = 2 + Math.floor(R(seed, 2) * 2);
  for (let i = 0; i < n; i++) {
    const x = (R(seed, i) - 0.5) * 3.5, z = (R(seed, i + 9) - 0.5) * 3.5, w = 2.6 + R(seed, i + 3) * 1.6, h = 2 + R(seed, i + 4) * 1.4;
    b.box(x, 0, z, w, h, w, TG[(i + 1) % TG.length]);
    for (let k = 0; k < 3; k++) b.box(x + (R(seed, i * 4 + k) - 0.5) * w * 0.8, h - 0.2, z + (R(seed, k * 7 + i) - 0.5) * w * 0.8, 0.7, 0.5, 0.7, fl);
  }
}
/** Getrimmte Hecke (Tempelgarten) – w Voxel lang */
export function hedge(b, w = 12, seed = 1) { b.box(0, 0, 0, w, 3, 2.6, R(seed, 1) < 0.5 ? 0x4f7f3a : 0x466f36); }
/** Tuk-Tuk (Koh Sawan): dreirädriges Taxi mit Dach, Voxel-Einheiten wie pickup() */
export function tuktuk(b, color = 0x2f6fd8) {
  b.box(0, 1.6, 0, 5.6, 3.4, 10, color); b.box(0, 5, -1, 6.2, 0.6, 9, 0x1a1a1a);
  for (const x of [-2.9, 2.9]) b.box(x, 1.6, -1.5, 0.3, 3.8, 0.3, 0xd8d8d8);
  b.box(0, 2.4, 4.6, 3, 2.2, 1.4, 0xe8c030); b.box(0, 3.2, 5.2, 2.6, 0.9, 0.2, 0x8ac8e8, 'g');
  b.box(0, 0, 5.6, 1, 1.6, 1.6, 0x1a1a1a); for (const x of [-2.6, 2.6]) b.box(x, 0, -3, 1, 1.6, 1.6, 0x1a1a1a);
  b.box(0, 3.3, -2.4, 4.6, 0.6, 3, 0xc0392b);
}
