// Welt 6 Karibik-Atoll: Frachthafen auf eigener Insel vor dem Riff (Südost-Ecke).
// Statischer Teil (Kai, Kräne, Lager, Türme) als VB, bewegte Teile (Frachter, Krankatzen, Lkw, Hubwagen) mit tick().
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import * as M from './models.js';
import { PORT, PORT_ROAD, heightAt, waterAt } from './map.js';

const Y = PORT.y, SEA = 0.15;
const LIGHT = { x: PORT.x1 + 7, z: 213 };
const CONT = [0xc0392b, 0x2f6fc0, 0x2a8a5a, 0xe07a2a, 0x8a8a8a, 0xe8e4da, 0x1f8a9a, 0x6a3a8a, 0xd8b030, 0x3a4a6a];
const CRANE = 0xe0502a, CRANE2 = 0xf0eee8;
const rr = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const contCol = (a, b) => CONT[Math.floor(rr(a, b) * CONT.length)];

/** Ein Container in Metern: len entlang lokal x */
export function container(b, x, y, z, len, col, alongZ = false) {
  const w = alongZ ? 2.5 : len, d = alongZ ? len : 2.5;
  b.box(x, y, z, w, 2.55, d, col);
  // Türende und Rippen etwas dunkler
  const dk = new THREE.Color(col).multiplyScalar(0.72).getHex();
  if (alongZ) { b.box(x, y + 0.1, z - len / 2 + 0.06, 2.52, 2.4, 0.14, dk); b.box(x, y + 2.55, z, 2.3, 0.06, len - 0.4, dk); }
  else { b.box(x - len / 2 + 0.06, y + 0.1, z, 0.14, 2.4, 2.52, dk); b.box(x, y + 2.55, z, len - 0.4, 0.06, 2.3, dk); }
}

/** Containerbrücke (Ship-to-Shore). Lokal: Schienen bei z = -3.5 / +3.5, Ausleger Richtung +z (Wasser). */
export function stsCrane(b, x, z, rot, big = false, y = Y) {
  b.at(x, y, z, rot, 1);
  const H = big ? 24 : 20, s = big ? 1.15 : 1;
  for (const lx of [-5, 5]) for (const lz of [-3.5, 3.5]) { b.box(lx, 0, lz, 1, H, 1, CRANE); b.box(lx, 0, lz, 1.6, 0.8, 1.8, 0x3a3a3a); }
  for (const lz of [-3.5, 3.5]) { b.box(0, H * 0.55, lz, 11, 0.9, 0.9, CRANE); b.box(0, H - 0.9, lz, 11, 0.9, 0.9, CRANE); }
  for (const lx of [-5, 5]) b.box(lx, H * 0.55, 0, 0.8, 0.8, 7, CRANE);
  // Ausleger: zwei Träger, hinten Maschinenhaus, vorne über dem Schiff
  for (const lx of [-2.2, 2.2]) b.box(lx, H + 0.2, 6 * s, 0.9, 1.5, 44 * s, CRANE);
  for (let lz = -14; lz <= 27 * s; lz += 5) b.box(0, H + 0.2, lz, 4.4, 0.4, 0.4, CRANE);
  b.box(0, H + 1.7, -12 * s, 5, 2.6, 4.6, CRANE2); b.box(0, H + 2.2, -9.65 * s, 4.4, 0.8, 0.12, 0x22303f, 'g');
  // A-Bock mit Abspannung
  for (const lx of [-2.2, 2.2]) { b.box(lx, H + 1.6, -2.5, 0.8, 11, 0.8, CRANE, 'm', { tilt: 0.12 }); b.box(lx, H + 1.6, 2.5, 0.8, 11, 0.8, CRANE, 'm', { tilt: -0.12 }); }
  b.box(0, H + 12.2, 0, 5.2, 0.9, 1.6, CRANE);
  for (const lx of [-2.2, 2.2]) { b.box(lx, H + 7, 13 * s, 0.25, 0.25, 30 * s, 0x5a5a5a, 'c', { tilt: -0.36 }); b.box(lx, H + 7.6, -8, 0.25, 0.25, 16, 0x5a5a5a, 'c', { tilt: 0.56 }); }
  b.box(0, H + 13.2, 0, 0.6, 0.6, 0.6, 0xff3a3a, 'e'); b.box(0, H + 1.7, 27 * s, 0.6, 0.6, 0.6, 0xff3a3a, 'e');
  b.box(-6.2, 3, 3.5, 0.3, 1.4, 2.2, 0xd8b030); b.box(6.2, 3, 3.5, 0.3, 1.4, 2.2, 0xd8b030);
  b.at(0, 0, 0, 0, 1);
}

/** Frachter in Metern, Bug +z, Wasserlinie y = 0 */
export function freighter(b, cls, seed = 1) {
  const L = [34, 48, 60, 74][cls], B = [8, 11, 13, 15][cls], tiers = [2, 3, 4, 5][cls];
  const hull = [0x1d2a44, 0x8a2a24, 0x1d3a3a, 0x24304a][(cls + seed) % 4];
  b.box(0, -2.4, -2, B, 2.4, L - 4, 0xa8322a);                        // Unterwasser-Anstrich
  b.box(0, 0, -2, B, 4.2, L - 4, hull);
  b.box(0, -1.6, L / 2 - 4, B * 0.8, 5.8, 4, hull); b.box(0, -0.8, L / 2 - 1, B * 0.5, 5, 3, hull); b.box(0, 0.2, L / 2 + 0.8, B * 0.2, 4, 1.2, hull);
  b.box(0, 4.2, L / 2 - 3, B * 0.85, 1.6, 5, hull);                   // Back
  b.box(0, 4.2, -2, B + 0.1, 0.3, L - 4, 0xe8e4da);                   // Relingkante
  // Brücke achtern
  const bz = -L / 2 + 4, bh = 6 + cls * 2;
  b.box(0, 4.2, bz, B - 1.5, bh, 5, 0xf2f2ee);
  b.box(0, 4.2 + bh - 1.6, bz + 2.55, B - 2, 1, 0.12, 0x22303f, 'g');
  b.box(0, 4.2 + bh, bz, B + 2, 0.5, 4, 0xf2f2ee);                     // Brückennock
  for (let k = 1; k < bh / 2.4; k++) b.box(0, 4.2 + k * 2.3, bz + 2.55, B - 2.5, 0.5, 0.1, 0x6a7a8a, 'g');
  b.box(0, 4.2 + bh + 0.5, bz - 0.5, 0.4, 4, 0.4, 0x3a3a3a); b.box(0, 4.2 + bh + 4.3, bz - 0.5, 0.5, 0.5, 0.5, 0xffffff, 'e');
  b.box(0, 4.2, bz - 4, 3, bh + 3, 3, 0x2a2a2a); b.box(0, 4.2 + bh, bz - 4, 3.1, 1.4, 3.1, [0xd8b030, 0xc0392b, 0x2f9a9a, 0xe07a2a][seed % 4]);
  b.box(-B / 2 - 0.05, 2.6, bz, 0.12, 0.8, 0.8, 0xff3a3a, 'e'); b.box(B / 2 + 0.05, 2.6, bz, 0.12, 0.8, 0.8, 0x3cff7a, 'e');
  // Containerladung
  const rows = Math.floor((B - 1) / 2.55), x0 = -(rows - 1) * 2.55 / 2;
  for (let bay = 0, z = bz + 9; z < L / 2 - 7; bay++, z += 12.6) {
    for (let r = 0; r < rows; r++) {
      const hgt = tiers - (rr(bay * 7 + seed, r) < 0.25 ? 1 : 0) - (r === 0 || r === rows - 1 ? (cls > 1 ? 1 : 0) : 0);
      for (let t = 0; t < hgt; t++) container(b, x0 + r * 2.55, 4.2 + t * 2.6, z, 12.2, contCol(bay * 13 + r + seed, t), true);
    }
    b.box(0, 4.2, z + 6.3, B - 0.6, tiers * 2.6 + 0.4, 0.25, 0xd8d6cc);   // Laschbrücke
  }
  b.box(0, 5.8, L / 2 - 1, 0.3, 7, 0.3, 0x3a3a3a); b.box(0, 12.8, L / 2 - 1, 0.5, 0.5, 0.5, 0xffffff, 'e');
  return L;
}

export function tug(b) {
  b.box(0, -1, 0, 4, 2.6, 10, 0x1d2433); b.box(0, 1.6, 0, 4.1, 0.6, 10.1, 0xc0392b);
  b.box(0, 1.6, 0.5, 3, 3, 4, 0xf2f2ee); b.box(0, 3.6, 2.55, 2.6, 0.8, 0.1, 0x22303f, 'g'); b.box(0, 4.6, -1, 1, 2, 1, 0x2a2a2a);
  for (const x of [-2.1, 2.1]) b.box(x, 0, 0, 0.4, 1, 9, 0x2a2a2a);
}
export function straddle(b, col) {
  for (const x of [-1.8, 1.8]) for (const z of [-2.6, 2.6]) { b.box(x, 0, z, 0.5, 9, 0.5, 0xd8b030); b.box(x, 0, z, 0.8, 1, 1.2, 0x2a2a2a); }
  for (const x of [-1.8, 1.8]) b.box(x, 8.6, 0, 0.6, 0.8, 6, 0xd8b030);
  b.box(0, 9.2, 2.2, 3, 2.2, 1.8, 0xf2f2ee); b.box(0, 10, 3.12, 2.6, 0.9, 0.1, 0x22303f, 'g');
  b.box(0, 9.4, 0, 4.2, 0.4, 0.5, 0xd8b030);
  container(b, 0, 3, 0, 12, col, true);
}

/** Statischer Hafen je Stufe (0 = noch nicht gekauft) */
export function buildPortStatic(b, L, brand) {
  const { x0, z0, x1, z1 } = PORT;
  // Kante rund um die Insel: grob gemauert, ab Stufe 2 Beton mit Fendern
  const wall = L >= 2 ? 0xc8c6be : 0x8a8478;
  b.boxM((x0 + x1) / 2, -2, z1 + 0.3, x1 - x0 + 1.2, Y + 2.05, 0.6, wall); b.boxM((x0 + x1) / 2, -2, z0 - 0.3, x1 - x0 + 1.2, Y + 2.05, 0.6, wall);
  b.boxM(x0 - 0.3, -2, (z0 + z1) / 2, 0.6, Y + 2.05, z1 - z0, wall); b.boxM(x1 + 0.3, -2, (z0 + z1) / 2, 0.6, Y + 2.05, z1 - z0, wall);
  if (!L) {
    for (let z = z1; z < z1 + 16; z += 2) b.boxM(214, Y - 0.6, z + 1, 3, 0.25, 1.6, 0x6a5a44);
    for (let k = 0; k < 5; k++) container(b.at(0, 0, 0, 0, 1), 200 + k * 3, Y, 205 + (k % 2) * 6, 12, [0x8a5a3a, 0x6a6a5a, 0x7a4a2a][k % 3], true);
    b.at(212, Y, 196, 0.3); M.forSaleSign(b); b.at(0, 0, 0, 0);
    return;
  }
  b.at(0, 0, 0, 0, 1);
  // Bodenplatten: ab Stufe 2 Beton-Vorfeld mit gelber Kante und Asphaltring
  if (L >= 2) {
    b.boxM((x0 + x1) / 2, Y, z1 - 5, x1 - x0, 0.05, 10, 0xb4b2aa); b.boxM((x0 + x1) / 2, Y, z1 - 0.7, x1 - x0, 0.07, 1.2, 0xe8c840);
    for (const [cx, cz, w, d] of [[228, 199, 72, 6], [228, 227, 72, 6], [195, 213, 6, 34], [261, 213, 6, 34], [206, 191, 6, 10]]) b.boxM(cx, Y, cz, w, 0.06, d, 0x4a4e54);
    for (let x = 200; x < 258; x += 6) for (const z of [199, 227]) b.boxM(x, Y, z, 2.4, 0.075, 0.25, 0xf2f2ee);
    if (L >= 4) b.boxM(231, Y, 213, 58, 0.045, 22, 0xa8a69e);
  } else b.boxM(206, Y, 196, 5, 0.05, 20, 0x8a7a5a);
  // Kai-Ausstattung
  if (L === 1) {   // Holzsteg ins tiefe Wasser
    b.boxM(208, Y - 0.4, z1 + 12, 4, 0.3, 24, 0x8a6a44);
    for (let z = z1 + 2; z < z1 + 24; z += 4) for (const s of [-1, 1]) b.boxM(208 + s * 1.8, -2, z, 0.4, Y + 1.6, 0.4, 0x5a4a34);
  } else {
    for (let x = x0 + 4; x < x1; x += 8) { b.boxM(x, Y, z1 - 0.8, 0.8, 0.9, 0.8, 0x2a2a2a); b.boxM(x + 4, -0.6, z1 + 0.7, 2.4, 2.4, 0.5, 0x1a1a1a); }
    // Kranschienen
    for (const z of [z1 - 9, z1 - 2]) b.boxM((x0 + x1) / 2, Y, z, x1 - x0 - 2, 0.12, 0.5, 0x6a6a6a, 'c');
    // Flutlichtmasten
    for (const [x, z] of floods(L)) {
      b.boxM(x, Y, z, 0.6, 22, 0.6, 0x8a8a84, 'c'); b.boxM(x, Y + 22, z, 3.4, 0.6, 1.4, 0x5a5a5a); b.boxM(x, Y + 21.6, z, 3, 0.4, 1, 0xfff4c0, 'e');
    }
  }
  // Zollhaus (bis Stufe 3) bzw. Torhaus mit Schranke
  b.at(L >= 4 ? 218 : 214, Y, 191, 0); M.adobeHouse(b, 30, 20, 1, 0xe8e4da, 61); b.at(0, 0, 0, 0, 1);
  b.boxM(L >= 4 ? 218 : 214, Y + 3.4, 193.6, 6, 0.6, 0.2, 0x2f6fc0);
  // Lose Container (Stufe 1–3) bzw. Stapelfelder
  if (L < 4) {
    for (let k = 0; k < 4 + L * 4; k++) container(b, 206 + (k % 4) * 14, Y + (k >= 8 ? 2.6 : 0), 206 + Math.floor((k % 8) / 4) * 3, 12, contCol(k, 3));
  } else {
    const maxH = L >= 8 ? 5 : L >= 5 ? 4 : 2;
    for (const bx of [210, 224, 238, 252]) for (let lane = 0; lane < 6; lane++) {
      const z = 205.5 + lane * 3;
      const h = 1 + Math.floor(rr(bx, lane) * maxH);
      for (let t = 0; t < h; t++) container(b, bx, Y + t * 2.6, z, 12.2, contCol(bx + lane * 3, t));
    }
    // Zaun an der Nordkante, Tor mit Schranke
    for (let x = x0 + 1; x < x1; x += 3) if (Math.abs(x - 206) > 5) { b.boxM(x, Y, z0 + 0.6, 0.2, 2.6, 0.2, 0x7a7a74, 'c'); b.boxM(x + 1.5, Y + 0.2, z0 + 0.6, 3, 2.3, 0.05, 0x9aa0a0, 'g'); }
    b.boxM(202, Y, z0 + 1, 0.8, 1.4, 0.8, 0xd8b030); b.boxM(206, Y + 1.1, z0 + 1, 7, 0.3, 0.3, 0xc0392b);
    b.boxM(210.5, Y, z0 + 2.5, 3, 3, 3, 0xf2f2ee); b.boxM(210.5, Y + 1.6, z0 + 4.05, 2.4, 1, 0.1, 0x22303f, 'g');
  }
  // Containerbrücken (Gestell statisch, Katze bewegt sich)
  for (const cx of craneXs(L)) stsCrane(b, cx, z1 - 5.5, 0, L >= 8);
  // Stufe 5: Portalkran über einem Stapelfeld
  if (L >= 5) {
    for (const x of [230.5, 245.5]) { for (const z of [203.1, 222.9]) b.boxM(x, Y, z, 0.8, 16, 0.8, 0x2f6fc0); b.boxM(x, Y + 15, 213, 0.9, 1.2, 20.6, 0x2f6fc0); }
    b.boxM(238, Y + 16, 213, 16, 1, 1.4, 0x2f6fc0); b.boxM(238, Y + 16.6, 209, 3, 2, 3, 0xf2f2ee);
  }
  // Stufe 6: Kontrollturm und Leuchtturm auf der Mole
  if (L >= 6) {
    const tx = 264, tz = 191;
    b.boxM(tx, Y, tz, 4, 26, 4, 0xd8d6cc); b.boxM(tx, Y + 26, tz, 9, 1, 9, 0xd8d6cc); b.boxM(tx, Y + 27, tz, 8.6, 3.4, 8.6, 0x6a9ab0, 'g');
    b.boxM(tx, Y + 30.4, tz, 9.4, 0.8, 9.4, 0xf2f2ee); b.boxM(tx + 2, Y + 31.2, tz, 0.3, 5, 0.3, 0x5a5a5a, 'c'); b.boxM(tx - 2, Y + 31.2, tz + 1, 2.6, 0.3, 0.6, 0x5a5a5a, 'c');
    b.boxM(tx + 2, Y + 36.2, tz, 0.6, 0.6, 0.6, 0xff3a3a, 'e');
    // Kurze Mole nach Osten mit Leuchtturm (weit weg von der Ausfahrt)
    for (let k = 0; k < 3; k++) b.boxM(x1 + 1.5 + k * 3, -1.5, 213 + (k % 2) * 0.6, 3.4, 3.2 + (k % 2) * 0.4, 7 - k * 0.4, [0x8a8478, 0x7a746a, 0x9a9488][k % 3]);
    const lx = LIGHT.x, lz = LIGHT.z;
    b.boxM(lx, 1.6, lz, 6, 1, 6, 0xd8d6cc);
    for (let k = 0; k < 6; k++) b.boxM(lx, 2.6 + k * 3.4, lz, 3.4 - k * 0.15, 3.4, 3.4 - k * 0.15, k % 2 ? 0xc0392b : 0xf2f2ee);
    b.boxM(lx, 23, lz, 3.6, 0.6, 3.6, 0x2a2a2a); b.boxM(lx, 23.6, lz, 2.4, 2.4, 2.4, 0xfff0b0, 'e'); b.boxM(lx, 26, lz, 3.2, 1, 3.2, 0xc0392b);
  }
  // Stufe 7: zweite Mole im Westen, große Lagerhalle
  if (L >= 7) {
    b.boxM(186, Y - 4, 258, 12, 4 + 0.01, 36, 0xc8c6be); b.boxM(186, Y, 258, 12, 0.05, 36, 0xb4b2aa);
    for (let z = 244; z < 276; z += 8) { b.boxM(180.6, Y, z, 0.8, 0.9, 0.8, 0x2a2a2a); b.boxM(179.6, -0.6, z + 4, 0.5, 2.4, 2.4, 0x1a1a1a); }
    for (const cz of [250, 268]) stsCrane(b, 186, cz, -Math.PI / 2, false);
    const hx = 243, hz = 191;
    b.boxM(hx, Y, hz, 26, 9, 8, 0xd8d6cc); b.boxM(hx, Y + 9, hz, 26.4, 1.2, 8.4, 0x5a6a7a);
    for (let k = 0; k < 4; k++) b.boxM(hx - 9 + k * 6, Y, hz + 4.05, 4, 5, 0.12, 0x5a5a5a, 'c');
    b.boxM(hx, Y + 6.5, hz + 4.1, 24, 0.6, 0.1, 0x2f6fc0);
  }
  // Stufe 8: Logo auf der Halle, Hubschrauberlandeplatz, Mega-Lichter
  if (L >= 8) {
    const hx = 243, hz = 191, c = new THREE.Color(brand?.color ?? '#ff5a3c').getHex();
    b.boxM(hx, Y + 10.2, hz + 2, 12, 6, 0.6, 0x1d2433); b.boxM(hx, Y + 11.2, hz + 2.35, 10, 4, 0.2, c, 'e');
    b.boxM(hx, Y + 12.2, hz + 2.5, 3, 2, 0.2, 0xffffff, 'e');
    b.boxM(hx + 8, Y + 10.2, hz - 1, 8, 0.2, 6, 0x3a3a3a); b.boxM(hx + 8, Y + 10.4, hz - 1, 0.8, 0.05, 3.4, 0xf2f2ee); b.boxM(hx + 6.8, Y + 10.4, hz - 1, 0.5, 0.05, 3.4, 0xf2f2ee); b.boxM(hx + 9.2, Y + 10.4, hz - 1, 0.5, 0.05, 3.4, 0xf2f2ee);
    for (let x = x0 + 8; x < x1 - 4; x += 12) b.boxM(x, Y + 0.05, z1 - 1.2, 2, 0.1, 0.3, 0xfff4c0, 'e');
  }
  b.at(0, 0, 0, 0);
}
const floods = (L) => { const { x0, z0, x1, z1 } = PORT; return [[x0 + 3, z1 - 3], [x1 - 3, z1 - 3], [x0 + 3, z0 + 3], [(x0 + x1) / 2 - 2, z0 + 3], ...(L >= 6 ? [] : [[x1 - 3, z0 + 3]])]; };
export const craneXs = (L) => (L >= 7 ? [206, 224, 242, 260] : L >= 3 ? [220, 246] : []);
export const shipClass = (L) => (L >= 7 ? 3 : L >= 5 ? 2 : L >= 3 ? 1 : 0);

/** Bewegte Teile. tick(time, hf, sailing): sailing = heute ist Abfahrtstag */
export function buildPortDynamic(L, mats) {
  const group = new THREE.Group();
  if (!L) return { group, tick() {} };
  const cls = shipClass(L);
  // Kielwasser
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 64; const g2 = cv.getContext('2d');
  const gr = g2.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.8, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,.9)');
  g2.fillStyle = gr; g2.fillRect(0, 0, 16, 64); g2.clearRect(0, 0, 2, 64); g2.clearRect(14, 0, 2, 64);
  const wakeMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false });

  // Liegeplätze: Hauptkai (Bug nach Westen), ab Stufe 7 die West-Mole (Bug nach Norden)
  const berths = [{ x: PORT.berth.x, z: PORT.berth.z, nose: [-1, 0], side: [0, 1], cls, seed: 1 }];
  if (L >= 7) berths.push({ x: PORT.berth2.x, z: PORT.berth2.z, nose: [0, -1], side: [-1, 0], cls: 2, seed: 2, delay: 0.6 });
  const ships = berths.map((B) => {
    const v = new VB(); v.at(0, 0, 0, 0, 1); const len = freighter(v, B.cls, B.seed);
    const g = new THREE.Group(); g.add(v.build(mats));
    const wake = new THREE.Mesh(new THREE.PlaneGeometry([8, 11, 13, 15][B.cls], 1), wakeMat); wake.rotation.x = -Math.PI / 2; g.add(wake);
    const tv = new VB(); tv.at(0, 0, 0, 0, 1); tug(tv);
    const tugs = [0, 1].map(() => { const t = tv.build(mats); group.add(t); return t; });
    group.add(g); return { ...B, g, wake, len, tugs };
  });
  const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const bez = (p0, p1, p2, t) => lerp2(lerp2(p0, p1, t), lerp2(p1, p2, t), t);
  const add = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k];
  /** Lage des Schiffs: {p, yaw, move: -1 rückwärts / 0 / 1 vorwärts, vis} */
  function shipPose(S, hf, sailing) {
    const B = [S.x, S.z], n = S.nose, sd = S.side, yawN = Math.atan2(n[0], n[1]);
    const h = hf - (S.delay ?? 0);
    if (!sailing || h < 3 || h >= 21.5) return { vis: false };
    if (h < 7) {     // Anfahrt in weitem Bogen, bremst ab
      const u = (h - 3) / 4, e = 1 - (1 - u) * (1 - u);
      const S0 = add(add(B, n, -320), sd, 170), C = add(B, n, -150);
      const p = bez(S0, C, B, e), q = bez(S0, C, B, Math.min(1, e + 0.01));
      return { vis: true, p, yaw: Math.atan2(q[0] - p[0], q[1] - p[1]) || yawN, move: u < 0.97 ? 1 - u * 0.7 : 0, tug: u > 0.75 };
    }
    if (h < 18) return { vis: true, p: B, yaw: yawN, move: 0, docked: true, tug: h > 17.5 };
    const u = (h - 18) / 3.5;
    const Q = add(B, n, -95);
    if (u < 0.3) { const e = u / 0.3, ee = e * e * (3 - 2 * e); return { vis: true, p: lerp2(B, Q, ee), yaw: yawN, move: -1, tug: true }; }
    if (u < 0.5) { const e = (u - 0.3) / 0.2, ee = e * e * (3 - 2 * e), sideYaw = Math.atan2(sd[0], sd[1]); let d = sideYaw - yawN; d = Math.atan2(Math.sin(d), Math.cos(d)); return { vis: true, p: Q, yaw: yawN + d * 2 * ee, move: 0, tug: true }; }
    const e = (u - 0.5) / 0.5, ee = e * e;
    const P1 = add(Q, n, -110), P2 = add(add(Q, n, -260), sd, 160);
    const p = bez(Q, P1, P2, ee), q = bez(Q, P1, P2, Math.min(1, ee + 0.01));
    return { vis: true, p, yaw: Math.atan2(q[0] - p[0], q[1] - p[1]), move: 0.4 + e, tug: e < 0.15 };
  }

  // Krankatzen: fahren zwischen Kai und Schiff, Container hängt mal dran, mal nicht
  const trolleys = [];
  const addTrolleys = (xs, zq, rot, sIdx, big) => xs.forEach((cx, k) => {
    const v = new VB(); v.at(0, 0, 0, 0, 1);
    v.box(0, 0, 0, 4.4, 1.6, 3.4, 0xf2f2ee); v.box(0, -1.6, 1, 2.6, 1.6, 2, 0xf2f2ee); v.box(0, -1.2, 2.02, 2.2, 0.9, 0.1, 0x22303f, 'g');
    const tg = v.build(mats);
    const sv = new VB(); sv.at(0, 0, 0, 0, 1); sv.box(0, 0, 0, 2.6, 0.5, 12.2, 0xd8b030); const spreader = sv.build(mats);
    const cv2 = new VB(); cv2.at(0, 0, 0, 0, 1); container(cv2, 0, -2.6, 0, 12.2, contCol(cx, k), true); const box = cv2.build(mats);
    const cable = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1, 0.15), mats.c);
    const holder = new THREE.Group(); holder.add(spreader); holder.add(box);
    const root = new THREE.Group(); root.add(tg); root.add(holder); root.add(cable);
    root.position.set(cx, Y, zq); root.rotation.y = rot; group.add(root);
    // Container quer zur Katze: entlang der Kaikante (lokal x)
    spreader.rotation.y = Math.PI / 2; box.rotation.y = Math.PI / 2;
    trolleys.push({ root, tg, holder, cable, box, k, sIdx, H: (big ? 24 : 20) + 0.2, s: big ? 1.15 : 1 });
  });
  addTrolleys(craneXs(L), PORT.z1 - 5.5, 0, 0, L >= 8);
  if (L >= 7) addTrolleys([250, 268].map((z) => z), 0, 0, 1, false);
  if (L >= 7) trolleys.slice(-2).forEach((t, i) => { t.root.position.set(186, Y, [250, 268][i]); t.root.rotation.y = -Math.PI / 2; });

  // Lkw: Ring auf der Insel, einer pendelt über die Brücke zum Hafenort
  const ring = [[195, 199], [261, 199], [261, 227], [195, 227]];
  const loop = []; for (let i = 0; i < ring.length; i++) { const a = ring[i], c = ring[(i + 1) % ring.length]; const n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2); for (let k = 0; k < n; k++) loop.push(lerp2(a, c, k / n)); }
  const road = [[100, 70], [130, 64], [160, 58], ...PORT_ROAD.p, [206, 199]];
  const roadPts = []; for (let i = 0; i < road.length - 1; i++) { const a = road[i], c = road[i + 1], n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2); for (let k = 0; k < n; k++) roadPts.push(lerp2(a, c, k / n)); }
  roadPts.push(road[road.length - 1]);
  const gy = (x, z) => (waterAt(x, z) ? 1.35 : heightAt(x, z));
  const trucks = [];
  const nT = L >= 7 ? 6 : L >= 4 ? 4 : L >= 2 ? 2 : 0;
  const mkTruck = (k) => { const v = new VB(); v.at(0, 0, 0, 0); M.truck(v, [0xf2f2ee, 0x2f6fc0, 0xc0392b, 0xd8b030][k % 4], contCol(k, 9)); const g = v.build(mats); group.add(g); return g; };
  // Lkw pendeln zwischen Kai und Containerlager: Fahrt, Halt zum Be-/Entladen, zurück – nur wenn ein Schiff liegt
  const LANES = [200, 252, 214, 266, 232, 244];
  for (let k = 0; k < nT; k++) trucks.push({ g: mkTruck(k), shuttle: { x: LANES[k % LANES.length], z0: 197, z1: 223 }, off: k * 0.37, speed: 7 });
  trucks.push({ g: mkTruck(7), path: roadPts, loop: false, off: 0, speed: 9 });
  // Portalhubwagen pendeln zwischen Stapel und Kai
  const strads = [];
  if (L >= 5) for (let k = 0; k < (L >= 7 ? 4 : 2); k++) { const v = new VB(); v.at(0, 0, 0, 0, 1); straddle(v, contCol(k, 21)); const g = v.build(mats); group.add(g); strads.push({ g, x: 214 + k * 12, k }); }
  // Leuchtturm-Strahl
  let beam = null;
  if (L >= 6) {
    const bm = new THREE.MeshBasicMaterial({ color: 0xfff4c0, transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    beam = new THREE.Group(); const m = new THREE.Mesh(new THREE.ConeGeometry(4, 60, 10, 1, true), bm); m.rotation.z = Math.PI / 2; m.position.x = 30; beam.add(m);
    beam.position.set(LIGHT.x, 24.7, LIGHT.z); group.add(beam);
  }

  // Flutlicht: warme Lichtkegel auf dem Boden, nur nachts
  const glows = [];
  if (L >= 2) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,236,180,.9)'); rg.addColorStop(0.5, 'rgba(255,220,150,.35)'); rg.addColorStop(1, 'rgba(255,220,150,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    const gm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (const [x, z] of floods(L)) { const m = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), gm); m.rotation.x = -Math.PI / 2; m.position.set(x + (x < 228 ? 8 : -8), Y + 0.15, z + (z > 220 ? -8 : 8)); group.add(m); glows.push(m); }
  }
  function along(path, d, loopIt) {
    const n = path.length; let i = Math.floor(d), f = d - i;
    if (loopIt) { i = ((i % n) + n) % n; const a = path[i], b = path[(i + 1) % n]; return [lerp2(a, b, f), b]; }
    i = Math.max(0, Math.min(n - 2, i)); const a = path[i], b = path[i + 1]; return [lerp2(a, b, f), b];
  }
  function tick(time, hf, sailing, night = 0) {
    let docked = [false, false];
    ships.forEach((S, i) => {
      const P = shipPose(S, hf, sailing);
      S.g.visible = !!P.vis; S.tugs.forEach((t) => { t.visible = !!P.vis && !!P.tug; });
      if (!P.vis) return;
      docked[i] = !!P.docked;
      S.g.position.set(P.p[0], SEA + Math.sin(time * 0.6 + i) * 0.05, P.p[1]); S.g.rotation.y = P.yaw;
      S.g.rotation.z = Math.sin(time * 0.5 + i) * 0.006;
      const mv = Math.abs(P.move ?? 0);
      S.wake.visible = mv > 0.05; const wl = 10 + mv * 30;
      S.wake.scale.set(1, wl, 1); S.wake.position.set(0, 0.06, P.move > 0 ? -S.len / 2 - wl / 2 + 2 : S.len / 2 + wl / 2 - 2);
      S.wake.rotation.z = P.move > 0 ? 0 : Math.PI;
      // Schlepper: einer am Bug, einer am Heck, seitlich
      const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), sx = fz, sz = -fx;
      S.tugs.forEach((t, k) => {
        const along2 = (k ? -1 : 1) * (S.len / 2 - 4), off = 12 + Math.sin(time * 0.8 + k) * 0.6;
        t.position.set(P.p[0] + fx * along2 + sx * off, SEA + Math.sin(time * 1.3 + k) * 0.08, P.p[1] + fz * along2 + sz * off);
        t.rotation.y = P.yaw + (k ? 0.4 : -0.4);
      });
    });
    for (const T of trolleys) {
      const on = docked[T.sIdx];
      const cyc = on ? ((time * 0.11 + T.k * 0.27) % 1) : 0;
      // 0–0.4 raus (leer), 0.4–0.5 runter/hoch, 0.5–0.9 zurück (mit Container), 0.9–1 absetzen
      let z = -2, drop = 0, carry = false;
      const out = 14 * T.s + (T.k % 2) * 4;
      if (on) {
        if (cyc < 0.4) { const e = cyc / 0.4; z = -2 + (out + 2) * (e * e * (3 - 2 * e)); }
        else if (cyc < 0.5) { const e = (cyc - 0.4) / 0.1; z = out; drop = Math.sin(e * Math.PI); carry = e > 0.5; }
        else if (cyc < 0.9) { const e = (cyc - 0.5) / 0.4; z = out - (out + 2) * (e * e * (3 - 2 * e)); carry = true; }
        else { const e = (cyc - 0.9) / 0.1; z = -2; drop = Math.sin(e * Math.PI); carry = e < 0.5; }
      }
      const hang = 6 + drop * (T.H - 9);
      T.tg.position.set(0, T.H - 1.4, z);
      T.holder.position.set(0, T.H - 1.4 - hang, z); T.box.visible = carry;
      T.cable.position.set(0, T.H - 1.4 - hang / 2, z); T.cable.scale.set(1, hang, 1);
    }
    for (const T of trucks) {
      if (T.shuttle) {   // Pendelfahrt: 0–0.35 zum Kai, 0.35–0.5 laden, 0.5–0.85 zum Lager, 0.85–1 abladen
        const Sh = T.shuttle, on = docked[0] || docked[1], c = on ? (time * 0.035 + T.off) % 1 : 0.9;
        let u, toQuay;
        if (c < 0.35) { const e = c / 0.35; u = e * e * (3 - 2 * e); toQuay = true; } else if (c < 0.5) { u = 1; toQuay = true; } else if (c < 0.85) { const e = (c - 0.5) / 0.35; u = 1 - e * e * (3 - 2 * e); toQuay = false; } else { u = 0; toQuay = false; }
        const z = Sh.z0 + (Sh.z1 - Sh.z0) * u;
        T.g.position.set(Sh.x, Y, z); T.g.rotation.y = toQuay ? 0 : Math.PI;
        continue;
      }
      let d, fwd = true;
      if (T.loop) d = time * T.speed / 2 + T.off * T.path.length;
      else { const n = T.path.length - 1, t = (time * T.speed / 2) % (2 * n + 40); d = t < n ? t : t < n + 20 ? n : t < 2 * n + 20 ? 2 * n + 20 - t : 0; fwd = t < n + 20; }
      const [p, nx] = along(T.path, d, T.loop);
      T.g.position.set(p[0], gy(p[0], p[1]), p[1]);
      const dx = nx[0] - p[0], dz = nx[1] - p[1];
      if (dx * dx + dz * dz > 1e-4) T.g.rotation.y = Math.atan2(dx, dz) + (fwd ? 0 : Math.PI);
    }
    for (const S of strads) {
      const c = (time * 0.07 + S.k * 0.31) % 1, e = c < 0.5 ? c * 2 : 2 - c * 2, ee = e * e * (3 - 2 * e);
      const z = S.k % 2 ? 227 : 234.5, x0 = 200 + (S.k >> 1) * 6, x1 = 262 - (S.k >> 1) * 6, x = x0 + (x1 - x0) * ee;
      S.g.position.set(x, Y, z); S.g.rotation.y = Math.PI / 2 + (c < 0.5 ? 0 : Math.PI);
    }
    if (beam) { beam.rotation.y = time * 0.9; beam.visible = night > 0.3; }
    for (const m of glows) m.visible = night > 0.3;
  }
  return { group, tick };
}
