// Welt 9 Koh Sawan: Fischerhafen an der Westküste der Hafeninsel (Kanal zur Hauptinsel).
// Kaimauer mit Pflaster, drei Holzstege, Stelzenhäuser über dem Wasser, Fischmarkt auf einer Plattform, Fähranleger,
// kleines Hafenfeuer, Netze, Kisten, Fischer und vertäute Longtail-Boote. Ab hier fahren Boote in den Kanal hinaus.
import { VB } from './voxel.js';
import * as M from './models.js';
import { waterAt, heightAt } from './map.js';

const SEA = 0.15, DECK = 1.6, WOOD = 0x8a6440, WOOD2 = 0x5e4228, BAMBOO = 0xc8a870, THATCH = 0xb8975a, ROOFR = 0xa65e3c, STONE = 0xa89e88, PAVE = 0xc2b498;
export const HARBOR = { x0: 146, z0: 124, x1: 188, z1: 186 };
export const inHarbor = (x, z, pad = 0) => x > HARBOR.x0 - pad && x < HARBOR.x1 + pad && z > HARBOR.z0 - pad && z < HARBOR.z1 + pad;
const shoreX = (z) => { for (let x = 196; x > 150; x -= 0.5) if (waterAt(x, z)) return x + 0.5; return 180; };
const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
export const PIERS = [134, 152, 170];

function boat(b, col) {   // Longtail (Meter, Bug +z)
  b.box(0, -0.35, 0, 1.3, 0.75, 8, 0x8a5a34); b.box(0, 0.1, 4.2, 0.6, 1.1, 0.8, 0x8a5a34, 'm', { tilt: -0.5 }); b.box(0, 0.4, 0, 1.4, 0.12, 7.6, col);
  b.box(0, 0.9, 4.4, 0.5, 0.3, 0.3, 0xe86a9a); b.box(0, 0.4, -4, 0.5, 0.5, 0.7, 0x3a3a3a); b.box(0, 0.15, -6, 0.1, 0.1, 3.6, 0x6a6a6a, 'm', { tilt: 0.12 });
}
export { boat as harborBoat };
function person(b, x, y, z, shirt) { b.boxM(x, y, z, 0.4, 0.8, 0.3, 0x3a3a4a); b.boxM(x, y + 0.8, z, 0.5, 0.65, 0.32, shirt); b.boxM(x, y + 1.45, z, 0.3, 0.3, 0.3, 0xc89a72); b.boxM(x, y + 1.75, z, 0.6, 0.12, 0.6, 0xd8c890); }
function pier(b, x0, x1, z, w = 3) {
  const L = x0 - x1; b.boxM((x0 + x1) / 2, DECK, z, L, 0.25, w, WOOD);
  for (let x = x1; x <= x0; x += 3) for (const s of [-1, 1]) b.boxM(x, -1.2, z + s * (w / 2 - 0.2), 0.3, DECK + 1.3, 0.3, WOOD2);
  for (let x = x1; x <= x0; x += 6) b.boxM(x, DECK + 0.25, z + w / 2 - 0.1, 0.25, 0.5, 0.25, WOOD2);
}
function stiltHouse(b, x, z, rot, seed) {
  b.at(x, 0, z, rot, 1);
  for (const [dx, dz] of [[-2.8, -2.4], [2.8, -2.4], [-2.8, 2.4], [2.8, 2.4], [0, -2.4], [0, 2.4]]) b.box(dx, -1.2, dz, 0.3, DECK + 1.3, 0.3, WOOD2);
  b.box(0, DECK, 0, 6.6, 0.25, 6, WOOD); b.box(0, DECK, 3.8, 6.6, 0.22, 1.8, WOOD);   // Plattform und Veranda zum Steg
  b.box(0, DECK + 0.25, -0.4, 6, 2.6, 4.8, hash(seed) < 0.5 ? BAMBOO : 0xd8c8a4);
  b.box(-1.6, DECK + 0.25, 2.02, 1.0, 2.0, 0.08, WOOD2); b.box(1.4, DECK + 1.1, 2.02, 1.4, 0.9, 0.08, 0x2a2420);
  const roof = hash(seed, 2) < 0.5 ? THATCH : ROOFR;
  for (let k = 0; k < 5; k++) b.box(0, DECK + 2.85 + k * 0.5, -0.4, 7.4 - k * 1.45, 0.52, 6.2, roof);
  for (const s of [-1, 1]) b.box(s * 3.9, DECK + 4.9, -0.4, 0.15, 0.9, 0.15, 0xc9a24a);
  b.box(2.2, DECK + 0.22, 4.3, 1.2, 0.5, 0.8, 0x3a7ac0); b.box(-2.6, DECK + 0.22, 4.4, 0.6, 1.0, 0.6, 0x7a4a2a);
  b.at(0, 0, 0, 0);
}
/** Statische Teile (wird einmal beim Aufbau der Welt erzeugt) */
export function buildThaiHarbor({ chunkOf, smallOf, tileTop }) {
  const b = chunkOf(170, 155), s = smallOf(170, 155);
  // Kaimauer mit Pflaster entlang der Küste
  for (let z = HARBOR.z0 + 2; z < HARBOR.z1 - 2; z += 2) { const sx = shoreX(z), g = tileTop(sx + 3, z); b.boxM(sx - 0.8, SEA - 1.2, z, 1.6, g - SEA + 1.4, 2.05, STONE); b.boxM(sx + 2.6, g - 0.3, z, 5.2, 0.36, 2.05, PAVE); }
  // Stege, Fähranleger (Nord), Fischmarkt (Mitte), Hafenfeuer (Süd)
  for (const z of PIERS) { const sx = shoreX(z); pier(b, sx, sx - 28, z); }
  { const z = PIERS[0], sx = shoreX(z) - 28; b.boxM(sx + 2, DECK, z - 3.5, 8, 0.25, 4, WOOD);
    b.at(sx + 2, DECK + 0.25, z - 3.5, 0, 1); for (const [dx, dz] of [[-3.6, -1.6], [3.6, -1.6], [-3.6, 1.6], [3.6, 1.6]]) b.box(dx, 0, dz, 0.25, 2.6, 0.25, WOOD2); for (let k = 0; k < 4; k++) b.box(0, 2.6 + k * 0.4, 0, 8.6 - k * 2, 0.42, 4.6, ROOFR); b.box(0, 0, -1.8, 3, 1.1, 0.6, WOOD); b.box(0, 3.9, 0, 0.12, 0.8, 0.12, 0xc9a24a); b.at(0, 0, 0, 0);
    b.at(sx - 4, SEA - 0.1, z - 5.5, Math.PI / 2, 1); b.box(0, -0.4, 0, 3.4, 1.4, 14, 0xf2ece0); b.box(0, 0.6, 3, 3.6, 0.2, 2, 0x2f6fd8); b.box(0, 1.0, -1, 3, 2, 7, 0xf2ece0); b.box(0, 1.6, -1, 3.05, 0.9, 6.6, 0x2a3440, 'g'); b.box(0, 3.0, -1, 3.6, 0.2, 7.6, 0x2f6fd8); b.at(0, 0, 0, 0); }
  { const z = PIERS[1], sx = shoreX(z) - 22; b.boxM(sx, DECK, z, 14, 0.25, 12, WOOD);
    for (let x = -6; x <= 6; x += 4) for (const dz of [-5.4, 5.4]) b.boxM(sx + x, DECK + 0.25, z + dz, 0.3, 3, 0.3, WOOD2);
    for (let k = 0; k < 6; k++) b.boxM(sx, DECK + 3.25 + k * 0.55, z, 15.4 - (k > 3 ? 1 : 0), 0.57, 13.4 - k * 2.2, k === 5 ? 0x8c4a30 : ROOFR);
    for (const x of [-7.8, 7.8]) b.boxM(sx + x, DECK + 5, z, 0.15, 0.9, 0.15, 0xc9a24a);
    for (let k = 0; k < 6; k++) { const x = sx - 4.5 + (k % 3) * 4.5, zz = z - 2.5 + Math.floor(k / 3) * 5; b.boxM(x, DECK + 0.25, zz, 2.4, 0.8, 1.2, WOOD); for (let q = 0; q < 3; q++) b.boxM(x - 0.8 + q * 0.8, DECK + 1.05, zz, 0.7, 0.25, 0.9, [0x3a7ac0, 0xf2f2ee, 0x8ac0d8][q]); for (let q = 0; q < 4; q++) b.boxM(x - 0.8 + q * 0.5, DECK + 1.3, zz + (hash(k, q) - 0.5) * 0.4, 0.4, 0.12, 0.14, [0xb8c0c8, 0xd87a5a, 0x9aa8b0][q % 3]); }
    for (let k = 0; k < 7; k++) person(s, sx - 5 + hash(k) * 10, DECK + 0.25, z - 4 + hash(k, 3) * 8, [0xc0392b, 0x2f5fa8, 0xe8c030, 0x3aa84a, 0xe86a9a][k % 5]); }
  { const z = PIERS[2], sx = shoreX(z) - 29; b.boxM(sx, -0.6, z, 3.4, DECK + 0.85, 3.4, STONE); b.boxM(sx, DECK + 0.25, z, 1.6, 3.2, 1.6, 0xf2f2ee); b.boxM(sx, DECK + 1.4, z, 1.7, 0.6, 1.7, 0xc0392b); b.boxM(sx, DECK + 3.45, z, 1.2, 0.8, 1.2, 0xfff0b0, 'e'); b.boxM(sx, DECK + 4.25, z, 1.6, 0.4, 1.6, 0xc0392b); }
  // Stelzenhäuser zwischen den Stegen, verbunden durch Bohlen
  const houses = [[143, 8], [143, 18], [161, 8], [161, 17], [179, 9], [179, 19]];
  for (const [i, [z, off]] of houses.entries()) { const sx = shoreX(z); stiltHouse(b, sx - off, z, i % 2 ? Math.PI : 0, i + 3); const pz = z + (i % 2 ? -4.4 : 4.4); const near = PIERS.reduce((a, p) => (Math.abs(p - pz) < Math.abs(a - pz) ? p : a), PIERS[0]); if (Math.abs(near - pz) < 6) b.boxM(sx - off, DECK - 0.02, (pz + near) / 2, 1.4, 0.22, Math.abs(near - pz) + 0.4, WOOD); }
  // Netze, Kisten, Fässer und Fischer auf dem Kai
  for (let k = 0; k < 6; k++) { const z = 128 + k * 9, sx = shoreX(z), g = tileTop(sx + 3, z); if (k % 2 === 0) { for (const dz of [-1.5, 1.5]) s.boxM(sx + 3, g, z + dz, 0.15, 2.2, 0.15, WOOD2); s.boxM(sx + 3, g + 1.0, z, 0.05, 1.2, 3, 0x6a8a7a); } else { s.boxM(sx + 2.5, g, z, 1.0, 0.8, 1.0, WOOD); s.boxM(sx + 3.6, g, z + 0.6, 0.7, 1.0, 0.7, 0x7a4a2a); } person(s, sx + 1.5, g, z + 2, [0x2f5fa8, 0xe8c030, 0xc0392b][k % 3]); }
  // Vertäute Boote an den Stegen
  for (const [i, z] of PIERS.entries()) { const sx = shoreX(z); for (let k = 0; k < 2; k++) { b.at(sx - 8 - k * 9, SEA + 0.15, z + (k % 2 ? 2.4 : -2.4), Math.PI / 2 + (k ? 0.08 : -0.05), 1); boat(b, [0xc0392b, 0x2f6fd8, 0xe8c030, 0x3aa84a, 0xe86a9a, 0x8a4ab0][(i * 2 + k) % 6]); b.at(0, 0, 0, 0); } }
  for (const [x, z] of [[188, 130], [190, 150], [188, 176]]) if (!waterAt(x, z)) { b.at(x, heightAt(x, z), z, hash(x, z) * 6); M.palm(b, 22, Math.floor(hash(z) * 99)); b.at(0, 0, 0, 0); }
}
/** Boote, die aus dem Hafen in den Kanal hinaus und zurück fahren */
export const HARBOR_ROUTES = [
  [[150, 143], [156, 170], [160, 205], [166, 240]],
  [[150, 161], [154, 190], [158, 220], [158, 236]],
];
