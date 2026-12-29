// Welt 12 Porto Vesta: der Großhafen. Darsena der Fischer mit Markthalle, Marina, Damm und Seefestung auf dem Felsen,
// Molo Vesta mit Fährterminal und zwei Fähren, Tragflügelboot, Containerterminal mit Containerbrücken, Stapeln und Frachter,
// Hafengelände mit Zollhaus, Silos, Lagerhallen und Gleisen, dazu der lange Wellenbrecher mit Leuchtturm.
// Alles in Metern (VB-Einheit 1) außer den Voxel-Modellen aus models.js.
import * as M from './models.js';
import { VOX } from './voxel.js';
import * as NP from './napoli.js';
import { yacht } from './marina.js';
import { container, stsCrane, straddle } from './port.js';
/** Stapelblöcke, die für dein Schmuggel-Terminal frei bleiben (eigene Container, Halle) */
export const VESTA_FREE = [[243, 120], [256, 120], [256, 136]];

const SEA = 0.15, Q = 1.5, WHITE = 0xf4f4f0, GLASS = 0x22303f, STEEL = 0x8a8e92, TUF = 0xb8a477, TUF2 = 0xa8955f;
const CONT = [0xc0392b, 0x2f6fc0, 0x2a8a5a, 0xe07a2a, 0x8a8a8a, 0xe8e4da, 0x1f8a9a, 0x6a3a8a, 0xd8b030, 0x3a4a6a, 0x9a3a2a, 0x2a5a8a];
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const pick = (a, r) => a[Math.floor(r * a.length) % a.length];

/** Fähre (Ro-Ro), Meter, Bug +z, Heckklappe -z, Wasserlinie y = 0 */
export function ferry(b, L, B, acc, seed = 1) {
  const hl = L / 2 - 3;
  b.box(0, -2.4, 0, B - 0.4, 2.4, L - 8, 0x9a2e26);
  b.box(0, 0, 0, B, 5.2, L - 6, WHITE);
  for (let k = 0; k < 4; k++) b.box(0, 0.4 + k * 0.4, hl + 0.8 + k * 1.5, B * (0.86 - k * 0.2), 5.2 - k * 0.3, 1.6, WHITE);
  b.box(0, 1.4, 0, B + 0.1, 1.2, L - 6.2, acc); b.box(0, 3.3, 0, B + 0.1, 0.3, L - 6.2, acc);
  const s0 = -L * 0.3, s1 = L * 0.28, sl = s1 - s0, sc = (s0 + s1) / 2;
  for (let d = 0; d < 3; d++) {
    const w = B - 0.6 - d * 1.4, l = sl - d * 5, y = 5.2 + d * 2.8, zc = sc + d * 1.5;
    b.box(0, y, zc, w, 2.8, l, WHITE); b.box(0, y + 1, zc, w + 0.1, 1.1, l - 1, GLASS, 'g');
  }
  b.box(0, 13.6, s1 - 4, B - 3, 2.2, 5, WHITE); b.box(0, 14.2, s1 - 1.45, B - 3.4, 1, 0.12, GLASS, 'g');   // Brücke
  b.box(0, 13.6, s1 - 4, B + 1.2, 0.4, 3, WHITE);
  b.box(0, 13.6, s0 + 5, 3.2, 6, 4.2, acc); b.box(0, 19.6, s0 + 5, 3.3, 1, 4.3, 0x1a1a1e);   // Schornstein
  b.box(0, 15.8, s1 - 5, 0.3, 5, 0.3, 0xd8d8d8); b.box(0, 20.8, s1 - 5, 0.5, 0.5, 0.5, 0xffffff, 'e');
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(s * (B / 2 - 0.9), 8, s0 + 6 + i * 6, 1.6, 1.4, 4.4, 0xe8702a);   // Rettungsboote
  b.box(0, 0.6, -hl - 0.6, B - 3, 4.8, 0.6, 0x5a5a5a);                                    // Heckklappe
  b.box(-B / 2 - 0.05, 3.6, s1 - 4, 0.1, 0.6, 0.6, 0xff3a3a, 'e'); b.box(B / 2 + 0.05, 3.6, s1 - 4, 0.1, 0.6, 0.6, 0x3cff7a, 'e');
}
/** Tragflügelboot, Meter, Bug +z */
function hydrofoil(b) {
  b.box(0, -0.6, 0, 5.4, 2.4, 22, WHITE); b.box(0, 0.2, 11.6, 3.6, 1.6, 2, WHITE); b.box(0, 0.6, 0, 5.5, 0.5, 22.1, 0x2a5a9a);
  b.box(0, 1.8, -1, 4.6, 2.2, 15, WHITE); b.box(0, 2.6, -1, 4.7, 0.9, 14, GLASS, 'g'); b.box(0, 4, 4, 3, 1, 3, WHITE); b.box(0, 4.3, 5.55, 2.6, 0.6, 0.1, GLASS, 'g');
  for (const z of [-7, 7]) b.box(0, -1.6, z, 7, 0.3, 1.2, STEEL, 'c');
}
/** Fischkutter, Meter, Bug +z */
function trawler(b, col, seed) {
  b.box(0, -1.2, 0, 4.6, 1.6, 16, col); b.box(0, 0.4, 0, 5.2, 1.8, 17, col); b.box(0, 0.6, 9, 3.2, 1.8, 2, col);
  b.box(0, 2.2, 0, 5.3, 0.4, 17.1, WHITE); b.box(0, 2.6, 3, 3.6, 3, 4, WHITE); b.box(0, 4.4, 5.05, 3.2, 0.9, 0.1, GLASS, 'g'); b.box(0, 5.6, 3, 4, 0.3, 4.6, col);
  b.box(0, 2.6, -5, 0.3, 7, 0.3, 0x3a3a3a); b.box(0, 7, -5, 5, 0.3, 0.3, 0x3a3a3a); b.box(0, 2.6, 7, 0.25, 6, 0.25, 0x3a3a3a);
  b.box(0, 2.6, -2, 3, 1.6, 1.6, 0x2f6a3a); b.box(0, 2.6, -7, 3.4, 0.8, 1.6, 0xe8702a);
  if (hash(seed, 1) < 0.5) for (let i = 0; i < 4; i++) b.box(-1.5 + i, 2.6, -3.6, 0.9, 0.5, 0.9, 0x2f5aa8);
}
/** Segelboot (Mast, Baum, eingerolltes Segel), Meter, Bug +z */
function sailboat(b, len, col, seed) {
  const w = len * 0.32;
  b.box(0, -0.5, 0, w, 1.6, len - 2, WHITE); b.box(0, -0.3, len / 2 - 0.5, w * 0.5, 1.4, 1.6, WHITE);
  b.box(0, 0.6, 0, w + 0.05, 0.3, len - 2, col);
  b.box(0, 1.1, -0.5, w * 0.6, 0.8, len * 0.36, 0xece8dc); b.box(0, 1.4, 0.6, w * 0.62, 0.4, 0.1, GLASS, 'g');
  const mh = len * 1.3; b.box(0, 1.1, 1, 0.18, mh, 0.18, 0xe8e8e8, 'c');
  b.box(0, 2.6, -1.8, 0.16, 0.16, len * 0.45, 0xc8c8c8, 'c'); b.box(0, 2.8, -1.8, 0.4, 0.4, len * 0.4, hash(seed, 2) < 0.5 ? 0x2a4a7a : 0xf2f0e8);
  b.box(0, 1.1 + mh, 1, 0.25, 0.25, 0.25, 0xffffff, 'e');
}
const bollard = (b, x, y, z) => { b.boxM(x, y, z, 0.5, 0.5, 0.5, 0x2a2c30); b.boxM(x, y + 0.5, z, 0.7, 0.16, 0.7, 0x2a2c30); };

export function buildNapoliPort(ctx) {
  const { chunkOf, smallOf, mark, tileTop, harborBoats, free } = ctx;
  const top = (x, z) => tileTop(x, z);
  // ---------- Kaimauern: Poller und Fender entlang der Stadt und um alle Kais ----------
  {
    const b = smallOf(150, 116);
    for (let x = 30; x < 272; x += 7) {
      const z = x >= NP.DARSENA.x0 && x <= NP.DARSENA.x1 ? NP.DARSENA.z : NP.QUAY_Z;
      if (x < 82 || NP.inQuay(x, z + 1)) continue;
      bollard(b, x, Q, z - 0.6); b.boxM(x + 3, Q - 1.1, z + 0.12, 0.9, 0.9, 0.3, 0x1a1a1a);
    }
    for (const q of NP.QUAYS) {
      const sides = q.id === 'container' ? [[q.x0, q.z1, q.x1, q.z1], [q.x0, q.z0, q.x0, q.z1], [q.x1, q.z0, q.x1, q.z1]] : [[q.x0, q.z0, q.x0, q.z1], [q.x1, q.z0, q.x1, q.z1], [q.x0, q.z1, q.x1, q.z1]];
      for (const [ax, az, bx, bz] of sides) {
        const L = Math.hypot(bx - ax, bz - az), nx = ax === bx ? (ax === q.x0 ? 0.6 : -0.6) : 0, nz = az === bz ? -0.6 : 0;
        for (let t = 4; t < L - 2; t += 9) { const x = ax + (bx - ax) * t / L + nx, z = az + (bz - az) * t / L + nz; if (z > NP.QUAY_Z + 1 || q.id !== 'container') bollard(b, x, Q, z); }
      }
    }
  }
  // ---------- Darsena: Holzstege, Fischerboote (schaukeln im Leben-Modul), Kutter, Markthalle ----------
  for (const px of [93, 103, 113]) { const b = chunkOf(px, 118); b.at(px, 0, NP.DARSENA.z - 2, 0); M.pier(b, 88); mark(px, NP.DARSENA.z + 9, 2); }
  const GOZZI = [0xf2f2ec, 0x2a6fc0, 0x3a8a5a, 0xf2f2ec, 0xc0392b, 0xe8c04a, 0x2a5fa8, 0xf2f2ec];
  let gi = 0;
  for (const px of [93, 103, 113]) for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    if (hash(px + k, s) < 0.2) continue;
    harborBoats.push({ x: px + s * 3.4, z: NP.DARSENA.z + 3 + k * 5.4, rot: (hash(px, k + s) - 0.5) * 0.12, color: GOZZI[gi % GOZZI.length], seed: gi + 40 }); gi++;
  }
  for (const [x, z, c, s] of [[117.4, 128, 0x2a5a9a, 1], [117.4, 141, 0x3a7a5a, 2]]) { const b = chunkOf(x, z); b.at(x, SEA - 0.2, z, 0, 1); trawler(b, c, s); }
  { // Fischmarkt: offene Halle mit Ziegeldach, Stände mit Kisten, Sonnenschirme
    const x0 = 96, x1 = 118, z0 = 90, z1 = 102, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = top(cx, cz), b = chunkOf(cx, cz);
    for (let x = x0; x <= x1; x += 5.5) for (const z of [z0, z1]) { b.boxM(x, y, z, 0.7, 5.2, 0.7, 0xe8e0d0); }
    b.boxM(cx, y + 5.2, cz, x1 - x0 + 2, 0.5, z1 - z0 + 2, 0xe8e0d0);
    for (let i = 0; i < 4; i++) b.boxM(cx, y + 5.7 + i * 0.5, cz, x1 - x0 + 2 - i * 0.6, 0.5, z1 - z0 + 2 - i * 3, i % 2 ? 0xb05a3a : 0xa84e34);
    for (let i = 0; i < 6; i++) { const x = x0 + 2.5 + i * 3.6; b.boxM(x, y, cz, 2.6, 0.9, 1.6, 0xd8d0c0); for (let k = 0; k < 3; k++) { b.boxM(x - 0.9 + k * 0.9, y + 0.9, cz, 0.8, 0.3, 1.2, 0x2f5aa8); b.boxM(x - 0.9 + k * 0.9, y + 1.2, cz, 0.6, 0.1, 1, k % 2 ? 0xc8ccd0 : 0xe07a5a); } }
    for (const [x, c] of [[99, 0xc0392b], [107, 0x2f6a3a], [115, 0xe8c04a]]) { b.boxM(x, y, z1 + 2.6, 0.12, 2.4, 0.12, 0xe8e8e8); b.boxM(x, y + 2.4, z1 + 2.6, 2.6, 0.2, 2.6, c); b.boxM(x, y, z1 + 2.6, 0.9, 0.75, 0.9, 0xe8e0d0); }
    mark(cx, cz + 1, 12);
  }
  // ---------- Marina zwischen Damm und Fischermole ----------
  for (const px of [55, 68]) {
    const b = chunkOf(px, 132), L = 30;
    b.boxM(px, 0.9, NP.QUAY_Z + L / 2, 2.4, 0.25, L, 0x9a7a58);
    for (let t = 0; t < L; t += 4) for (const s of [-1, 1]) b.boxM(px + s * 1.1, -1, NP.QUAY_Z + t, 0.3, 2.3, 0.3, 0x5a4a34);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const z = NP.QUAY_Z + 4 + i * 5.6, x = px + s * (s < 0 ? 4.2 : 4.2), bb = chunkOf(x, z);
      if (i === 4 && s > 0 && px === 68) { bb.at(x + 1.5, SEA, z + 4, 0, VOX); yacht(bb, 72, false, 0x1d2433); continue; }
      bb.at(x, SEA - 0.1, z, s > 0 ? 0.05 : -0.05, 1); sailboat(bb, 9 + hash(px + i, s) * 4, pick([0x2a4a7a, 0xc0392b, 0x2a6a4a, 0x1d2433, 0xd8b030], hash(i, px + s)), i + px);
    }
    mark(px, NP.QUAY_Z + L / 2, 2);
  }
  // ---------- Damm, Borgo der Fischer und Seefestung auf dem Felsen ----------
  {
    const D = NP.QUAYS.find((q) => q.id === 'damm'), b = smallOf(40, 130);
    for (let z = D.z0 + 4; z < D.z1; z += 8) for (const s of [-1, 1]) { const x = (D.x0 + D.x1) / 2 + s * 2.6; b.boxM(x, Q, z, 0.2, 3.8, 0.2, 0x24262a); b.boxM(x, Q + 3.8, z, 0.5, 0.5, 0.5, 0xffe2a0, 'e'); }
    for (let z = D.z0 + 1; z < D.z1; z += 2) for (const s of [-1, 1]) b.boxM((D.x0 + D.x1) / 2 + s * 2.9, Q, z, 0.3, 0.9, 1.9, 0xd8ccb0);
    const I = NP.ISLE, c = chunkOf(I.x, I.z), y = top(I.x, I.z - 4), y0 = top(I.x, I.z - 14);
    // Borgo: kleine bunte Häuser mit Restaurant-Schirmen an der Nordseite
    for (let i = 0; i < 4; i++) {
      const x = I.x - 12 + i * 6 + (i > 1 ? 4 : 0), z = I.z - 15, yy = top(x, z); if (Math.abs(x - I.x) < 4) continue;
      c.at(x, yy, z, Math.PI, VOX); M.napoliHouse(c, 20, 22, 1, pick([0xe39a86, 0xeed49a, 0xd9a54a, 0xf0e2c2], hash(i, 3)), 300 + i);
      c.boxM(x, yy, z + 4.2, 0.1, 2.3, 0.1, 0xe8e8e8); c.boxM(x, yy + 2.3, z + 4.2, 2.6, 0.15, 2.6, pick([0xf2f2ec, 0xc0392b, 0x2f6a3a], hash(i, 5)));
    }
    // Festung: äußerer Bastionsring, hoher Bergfried im Norden, runder Turm zum Meer
    const fx = I.x, fz = I.z + 2, W = 22, Dd = 24, PI_ = 0x8a7e66;
    for (const [x, z, w, d] of [[0, -Dd / 2, W, 2.4], [0, Dd / 2, W, 2.4], [-W / 2, 0, 2.4, Dd], [W / 2, 0, 2.4, Dd]]) {
      c.boxM(fx + x, y0 - 2, fz + z, w, y - y0 + 9, d, TUF2);
      for (let t = -Math.max(w, d) / 2 + 1; t < Math.max(w, d) / 2; t += 2.2) c.boxM(fx + x + (w > d ? t : 0), y + 7, fz + z + (w > d ? 0 : t), w > d ? 1.1 : w + 0.2, 1.1, w > d ? d + 0.2 : 1.1, TUF);
    }
    c.boxM(fx, y + 6.6, fz, W - 3, 0.4, Dd - 3, 0xc8bca4);
    c.boxM(fx - 2, y, fz - 5, 12, 17, 9, TUF); c.boxM(fx - 2, y + 17, fz - 5, 12.6, 0.8, 9.6, PI_);
    for (let i = 0; i < 4; i++) c.boxM(fx - 6.5 + i * 3, y + 13.5, fz - 0.45, 1, 1.8, 0.2, 0x2a2420);
    for (let i = 0; i < 6; i++) c.boxM(fx - 7.4 + i * 2.2 + 0.5, y + 17.8, fz - 9.6, 1.1, 1, 0.6, TUF);
    for (const yaw of [0, Math.PI / 4]) c.boxM(fx + 3, y0 - 2, fz + Dd / 2 + 2, 10, y - y0 + 13, 10, TUF2, 'm', { yaw });
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c.boxM(fx + 3 + Math.sin(a) * 4.4, y + 11, fz + Dd / 2 + 2 + Math.cos(a) * 4.4, 1.3, 1.2, 1.3, TUF); }
    c.boxM(fx - 2, y + 17.8, fz - 5, 0.16, 6, 0.16, 0xd8d8d8, 'c'); for (let k = 0; k < 3; k++) c.boxM(fx - 1.4 + k * 0.6, y + 22.4, fz - 5, 0.6, 1.4, 0.06, [0x2a8a4a, 0xf2f2ee, 0xc8282e][k]);
    c.boxM(fx, y0 - 1, fz - Dd / 2 - 1.2, 4, 6, 1, 0x3a2a22);
    mark(I.x, I.z, I.r + 2);
  }
  // ---------- Molo Vesta: Stazione Marittima mit Uhrturm, zwei Fähren, Tragflügelboot ----------
  {
    const P = NP.QUAYS.find((q) => q.id === 'faehre'), cx = (P.x0 + P.x1) / 2, b = chunkOf(cx, 130);
    const z0 = 118, z1 = 148, zc = (z0 + z1) / 2;
    b.boxM(cx, Q, zc, 16, 9, z1 - z0, 0xf2eee4); b.boxM(cx, Q + 9, zc, 16.6, 0.6, z1 - z0 + 0.6, 0xd8d0c0);
    for (const s of [-1, 1]) { b.boxM(cx + s * 8.05, Q + 1, zc, 0.12, 2.8, z1 - z0 - 3, GLASS, 'g'); b.boxM(cx + s * 8.05, Q + 5, zc, 0.12, 2.6, z1 - z0 - 3, GLASS, 'g'); }
    b.boxM(cx, Q + 9.6, zc + 4, 12, 4, 12, 0xf2eee4); b.boxM(cx, Q + 10.4, zc + 10.05, 10, 2.4, 0.12, GLASS, 'g');
    b.boxM(cx + 4, Q, z0 + 3, 6, 26, 6, 0xf2eee4); b.boxM(cx + 4, Q + 26, z0 + 3, 6.6, 0.8, 6.6, 0xd8d0c0);
    b.boxM(cx + 4, Q + 21, z0 + 6.05, 3, 3, 0.15, 0xf8f4e8); b.boxM(cx + 4, Q + 22.4, z0 + 6.15, 0.2, 1.3, 0.1, 0x1a1a1a); b.boxM(cx + 4.4, Q + 22.4, z0 + 6.15, 1, 0.2, 0.1, 0x1a1a1a);
    b.boxM(cx, Q + 3.4, z1 + 3, 14, 0.35, 6, 0xd8d0c0); for (const s of [-1, 1]) b.boxM(cx + s * 6.4, Q, z1 + 5.6, 0.3, 3.4, 0.3, STEEL, 'c');
    for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) { const x = cx - 6 + i * 3, z = z1 + 12 + k * 6; b.at(x, Q, z, 0, VOX); M.pickup(b, pick([0xc0392b, 0xe8e4da, 0x2f5fa8, 0x2a2a2a, 0xd8b030], hash(i, k))); }
    b.at(0, 0, 0, 0, 1);
    for (let z = z1 + 8; z < P.z1 - 1; z += 4) b.boxM(cx, Q + 0.01, z, 0.3, 0.02, 2, 0xf2f2ee);
    // Gangway zur großen Fähre
    b.boxM(P.x1 + 1.2, Q + 6, 150, 2.6, 0.4, 2, STEEL, 'c'); b.boxM(P.x1 - 0.4, Q, 150, 0.6, 6, 0.6, STEEL, 'c');
    const f1 = chunkOf(179, 150); f1.at(179, SEA, 150, 0, 1); ferry(f1, 58, 14, 0x1f4a8a, 1);
    const f2 = chunkOf(134, 146); f2.at(134, SEA, 146, 0, 1); ferry(f2, 40, 11, 0x2a7a6a, 2);
    const h = chunkOf(cx, P.z1 + 4); h.at(cx, SEA + 0.4, P.z1 + 4.6, Math.PI / 2, 1); hydrofoil(h);
    mark(cx, 146, 12);
  }
  // ---------- Containerterminal ----------
  {
    const C = NP.QUAYS.find((q) => q.id === 'container'), b = chunkOf(232, 150), s = chunkOf(232, 120); s.at(0, 0, 0, 0, 1);
    for (const x of [206, 226, 246, 264]) stsCrane(b, x, C.z1 - 6, 0, true, Q);
    b.at(0, 0, 0, 0, 1);
    for (const lz of [C.z1 - 9.5, C.z1 - 2.5]) b.boxM((C.x0 + C.x1) / 2, Q + 0.01, lz, C.x1 - C.x0 - 2, 0.12, 0.3, 0x5a5a5a, 'c');
    // Frachter und Schlepper am Liegeplatz sind bewegt (vesta.js): an Abfahrtstagen legt dort dein eigenes Schiff an
    // Stapel: Blöcke aus vier Reihen, bis zu vier hoch (Stück wird mit Schiff und Kränen geteilt: Ursprung neu setzen)
    s.at(0, 0, 0, 0, 1);
    for (const zb of [120, 136, 152, 168]) for (const x of [204, 217, 230, 243, 256]) for (let r = 0; r < 4; r++) {
      const z = zb + r * 2.6, hgt = Math.floor(hash(x + r, zb) * 4.6); if (VESTA_FREE.some(([fx, fz]) => fx === x && fz === zb) || hgt === 0) continue;
      for (let t = 0; t < hgt; t++) container(s, x, Q + t * 2.6, z, 12.2, pick(CONT, hash(x * 3 + t, z)));
    }
    // Portalkräne über zwei Blöcken
    for (const [x, zb] of [[230, 136], [217, 168]]) {
      for (const dx of [-7, 7]) for (const z of [zb - 2.4, zb + 10.2]) { s.boxM(x + dx, Q, z, 0.9, 15, 0.9, 0xd8b030); s.boxM(x + dx, Q, z, 1.4, 0.9, 2.2, 0x2a2a2a); }
      for (const z of [zb - 2.4, zb + 10.2]) s.boxM(x, Q + 15, z, 15, 1, 1, 0xd8b030);
      for (const dx of [-7, 7]) s.boxM(x + dx, Q + 15, zb + 3.9, 1, 1, 13.6, 0xd8b030);
      s.boxM(x + 2, Q + 13, zb + 3.9, 2.6, 2, 2.6, WHITE); s.boxM(x + 2, Q + 8, zb + 3.9, 0.15, 5, 0.15, 0x3a3a3a);
    }
    for (const [x, z, c] of [[236, 184, 0x2f6fc0], [212, 183, 0xc0392b], [251, 112.5, 0x2a8a5a]]) { s.at(x, Q, z, Math.PI / 2, 1); straddle(s, c); }
    s.at(0, 0, 0, 0, 1);
    for (const [x, z] of [[198, 118], [198, 176], [270, 118], [270, 176], [236, 128.5], [236, 160.5]]) { s.boxM(x, Q, z, 0.5, 24, 0.5, 0x8a8e92, 'c'); s.boxM(x, Q + 24, z, 2.6, 0.8, 0.8, 0x3a3a3a); s.boxM(x, Q + 23.6, z, 2.4, 0.4, 0.6, 0xfff2c8, 'e'); }
    s.boxM(196, Q, 113.5, 6, 14, 5, 0xe8e4da); for (let k = 0; k < 4; k++) s.boxM(196, Q + 2 + k * 3, 116.05, 5, 1.6, 0.1, GLASS, 'g'); s.boxM(196, Q + 14, 113.5, 7, 3, 6, 0xe8e4da); s.boxM(196, Q + 14.6, 113.5, 7.1, 1.8, 6.1, GLASS, 'g');
    mark(232, 154, 44);
  }
  // ---------- Hafengelände: Zollhaus, Silos, Lagerhallen, Gleise mit Güterwagen, Zolltor ----------
  {
    const b = chunkOf(200, 90); b.at(0, 0, 0, 0, 1);
    { const x = 135, z = 96, y = top(x, z); b.boxM(x, y, z, 14, 11, 12, 0xd8d0bc); for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) { b.boxM(x - 5 + i * 3.3, y + 1.5 + f * 3.4, z + 6.05, 1.4, 2, 0.12, f ? GLASS : 0x3a2a22, f ? 'g' : 'm'); }
      b.boxM(x, y + 11, z, 14.8, 0.8, 12.8, 0xe8e0cc); b.boxM(x, y + 11.8, z + 4, 6, 2.4, 1, 0xe8e0cc); b.boxM(x + 6.5, y + 11.8, z - 4, 0.16, 5, 0.16, 0xd8d8d8, 'c'); for (let k = 0; k < 3; k++) b.boxM(x + 7.1 + k * 0.6, y + 15.6, z - 4, 0.6, 1.2, 0.06, [0x2a8a4a, 0xf2f2ee, 0xc8282e][k]); mark(x, z, 8); }
    { const x0 = 182, z0 = 78, y = top(186, 88); for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) { const x = x0 + i * 7.4, z = z0 + k * 7.4; for (const yaw of [0, Math.PI / 4]) b.boxM(x, y, z, 6.6, 28, 6.6, 0xd2ccc0, 'm', { yaw }); b.boxM(x, y + 28, z, 4, 1.2, 4, 0xb8b2a6); }
      b.boxM(x0 + 3.7, y + 29, z0 + 7.4, 10, 4, 20, 0xc8c2b6); mark(x0 + 3.7, z0 + 7.4, 12); }
    for (const [z, c] of [[80, 0xb5603e], [91.5, 0xc8884e], [103, 0xa85a3c]]) {
      const x0 = 200, x1 = 268, y = top(234, z); b.boxM((x0 + x1) / 2, y, z, x1 - x0, 7, 8, c);
      for (let x = x0 + 3; x < x1; x += 6) { b.boxM(x, y + 7, z, 6, 2.2, 8.2, 0x8a8a86, 'm', { tilt: 0 }); b.boxM(x + 1.6, y + 7, z, 2.6, 2.2, 8.3, 0x2a3a46, 'g'); }
      for (let x = x0 + 6; x < x1 - 4; x += 12) b.boxM(x, y, z + 4.05, 4, 4.6, 0.12, 0x6a6e72, 'c');
      mark((x0 + x1) / 2, z, 4.5);
    }
    // Gleise entlang des Hafens mit Güterwagen
    const ry = top(220, 72);
    for (const dz of [-0.75, 0.75]) b.boxM(222, ry + 0.05, 71.8 + dz, 96, 0.14, 0.14, 0x6a6a6a, 'c');
    for (let x = 175; x < 270; x += 1.2) b.boxM(x, ry, 71.8, 0.3, 0.08, 2.4, 0x5a4a3a);
    b.at(0, 0, 0, 0, 1);
    for (let i = 0; i < 4; i++) { const x = 208 + i * 13.6; b.boxM(x, ry + 0.6, 71.8, 13, 0.6, 2.6, 0x2a2a2a); if (i % 2) { b.boxM(x, ry + 1.2, 71.8, 12.6, 3.2, 2.7, pick([0x8a3a2a, 0x5a6a3a, 0x4a5a6a], hash(i, 7))); } else container(b, x, ry + 1.2, 71.8, 12.2, pick(CONT, hash(i, 9))); }
    // Zolltor
    { const y = top(194, 108); b.boxM(190, y, 108, 0.5, 5, 0.5, 0xe8e4da); b.boxM(198, y, 108, 0.5, 5, 0.5, 0xe8e4da); b.boxM(194, y + 5, 108, 9, 1.2, 3, 0xe8e4da); b.boxM(192, y + 1.1, 108, 4, 0.15, 0.15, 0xc0392b); b.boxM(196.5, y, 109.5, 1.6, 2.6, 1.6, 0xf2f2ee); }
    for (let i = 0; i < 6; i++) { const x = 140 + i * 4.6, z = 108; if (!free(x, z, 1)) continue; b.at(x, top(x, z), z, Math.PI / 2, VOX); M.truck(b, pick([0xd8a040, 0x2f5fa8, 0xc0392b, 0xe8e4da], hash(i, 3)), pick(CONT, hash(i, 4))); mark(x, z, 1.4); }
    b.at(0, 0, 0, 0, 1);
  }
  // ---------- Wellenbrecher mit Leuchtturm und Hafenfeuern ----------
  {
    const D = NP.DIGA, b = chunkOf(60, 236), zc = (D.z0 + D.z1) / 2;
    b.boxM((D.x0 + D.x1) / 2, D.y, D.z0 + 1.4, D.x1 - D.x0, 1.6, 1.4, 0xb8b4aa);
    for (let x = D.x0 + 1; x < D.x1; x += 2.2) for (const s of [-1, 1]) { const r = hash(x, s); b.boxM(x, SEA - 1, zc + s * (4.4 + r), 2.2 + r, 2.2 + r, 2.4, pick([0x9a968c, 0x8a867c, 0xaaa69c], r), 'm', { yaw: r * 2 }); }
    const lx = D.x0 + 3; b.boxM(lx, D.y, zc, 5, 2, 5, 0xd8d6cc);
    for (let i = 0; i < 6; i++) b.boxM(lx, D.y + 2 + i * 2.6, zc, 3.4 - i * 0.12, 2.6, 3.4 - i * 0.12, i % 2 ? 0xc0392b : 0xf2f2ee);
    b.boxM(lx, D.y + 17.6, zc, 3.6, 0.5, 3.6, 0x2a2a2a); b.boxM(lx, D.y + 18.1, zc, 2.2, 2.2, 2.2, 0xfff0b0, 'e'); b.boxM(lx, D.y + 20.3, zc, 2.8, 0.8, 2.8, 0xc0392b);
    const ex = D.x1 - 2; b.boxM(ex, D.y, zc, 2.6, 8, 2.6, 0x2f8a4a); b.boxM(ex, D.y + 8, zc, 1.6, 1.4, 1.6, 0x6aff8a, 'e');
    for (const [x, z, c] of [[122.5, 146.5, 0xff3a3a], [83.5, 134.5, 0x3cff7a]]) { b.boxM(x, Q, z, 1.6, 5, 1.6, c === 0xff3a3a ? 0xc0392b : 0x2f8a4a); b.boxM(x, Q + 5, z, 1, 1, 1, c, 'e'); }
  }
}
