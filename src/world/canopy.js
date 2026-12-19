// Welt 7 Amazonas: Baumhausimperium in Riesenbäumen unter dem Tafelberg, westlich vom Wasserfall.
// Statischer Teil je Ausbaustufe als eigener VB (für die Aufbau-Animation), bewegte Teile mit tick().
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import * as M from './models.js';
import { CANOPY, TEPUI } from './map.js';
import { rainAt } from './jungle.js';

const Y = CANOPY.y;
const ST = CANOPY.station;
// Riesenbäume: A Haupt-, B Wasserfall-, C Pool-, D Lounge-Baum, E Zentralbaum (nur Stufe 8)
export const TREES = {
  A: { x: -48, z: -170, r: 2.6, h: 44 }, B: { x: -21, z: -175, r: 2.3, h: 38 },
  C: { x: -25, z: -152, r: 2.1, h: 36 }, D: { x: -56, z: -151, r: 2.1, h: 34 },
  E: { x: -38, z: -163, r: 4, h: 58 },
};
// Plattformen: Baum, Höhe über Boden, halbe Kantenlänge, ab Stufe
const PLAT = {
  A10: { t: 'A', y: 10, hs: 4.6, L: 1 }, B12: { t: 'B', y: 12, hs: 4.4, L: 2 }, C14: { t: 'C', y: 14, hs: 5, L: 3 },
  A20: { t: 'A', y: 20, hs: 3.8, L: 4 }, D16: { t: 'D', y: 16, hs: 4.6, L: 4 },
  C24: { t: 'C', y: 24, hs: 4, L: 5 }, D23: { t: 'D', y: 23, hs: 3.8, L: 5 },
  B22: { t: 'B', y: 22, hs: 4.6, L: 6 }, E24: { t: 'E', y: 24, hs: 7, L: 8 },
};
// Brücken: von, nach, Art, ab Stufe
const BRIDGES = [
  ['A10', 'B12', 'rope', 2], ['B12', 'C14', 'rope', 3], ['C14', 'D16', 'rope', 4], ['D16', 'A10', 'rope', 4],
  ['C24', 'D23', 'rope', 5], ['A20', 'B22', 'rope', 7], ['E24', 'A20', 'glass', 8], ['E24', 'B22', 'glass', 8], ['E24', 'C24', 'glass', 8], ['E24', 'D23', 'glass', 8],
];
const WOOD = [0x9a7448, 0x8a6a40], DARK = [0x5a3a26, 0x4a3020], GOLD = 0xd8b04a, THATCH = 0xc8a860, GLASS = 0x8fc8e0;
const tier = (L) => (L >= 7 ? 3 : L >= 4 ? 2 : 1);
const pos = (id) => { const p = PLAT[id], T = TREES[p.t]; return { x: T.x, z: T.z, y: Y + p.y, hs: p.hs }; };
const rr = (a, b = 0) => { const x = Math.sin(a * 91.7 + b * 47.3) * 43758.5; return x - Math.floor(x); };

/** Riesenbaum: dicker Stamm, Brettwurzeln, Äste, flache weite Krone, Lianen */
function giantTree(b, T, seed) {
  const { x, z, r, h } = T, y = Y;
  b.boxM(x, y - 0.5, z, r * 2, h * 0.86, r * 2, 0x7a6248); b.boxM(x, y + h * 0.3, z, r * 2.1, 1.2, r * 2.1, 0x6a5440);
  for (let k = 0; k < 5; k++) { const a = k * 1.26 + seed; b.at(x + Math.sin(a) * r * 1.3, y - 0.3, z + Math.cos(a) * r * 1.3, a, 1); b.box(0, 0, 0, 0.9, 4.5, r * 1.6, 0x6a5440); b.box(0, 0, r * 0.9, 0.7, 2, 1.6, 0x5a4636); }
  for (let k = 0; k < 4; k++) { const a = k * 1.57 + seed * 2; b.at(x + Math.sin(a) * (r + 3), y + h * 0.72, z + Math.cos(a) * (r + 3), a, 1); b.box(0, 0, 0, 1.1, 1.1, 7, 0x6a5440, 'm', { tilt: -0.45 }); }
  // Krone: einzelne Blätterbüschel an Astenden statt einer großen Platte – von oben sieht man die Plattformen
  const G = [0x1f7a2a, 0x2a8a30, 0x18682a, 0x34983a];
  for (let k = 0; k < 6; k++) { const a = k * 1.047 + seed * 0.7, d = r + 3.2 + (k % 2) * 1.6, cy = y + h * (0.78 + (k % 3) * 0.05), s = 4.2 + (k % 3) * 0.9; b.boxM(x + Math.sin(a) * d, cy, z + Math.cos(a) * d, s, 2.2, s * 0.9, G[(k + seed) % 4]); b.boxM(x + Math.sin(a) * d, cy + 2.2, z + Math.cos(a) * d, s * 0.6, 1.2, s * 0.55, G[(k + seed + 1) % 4]); }
  b.boxM(x, y + h * 0.86, z, r * 3.2, 3, r * 3.2, G[seed % 4]); b.boxM(x, y + h * 0.86 + 3, z, r * 2, 1.6, r * 2, G[(seed + 2) % 4]);
  for (let k = 0; k < 7; k++) { const a = k * 0.9 + seed, d = r + 2 + (k % 3) * 2.5; b.boxM(x + Math.sin(a) * d, y + h * 0.32, z + Math.cos(a) * d, 0.22, h * 0.46, 0.22, 0x2f6a24); }
}
/** Plattform rund um den Stamm mit Streben und Geländer */
function platform(b, id, L, gold) {
  const P = pos(id), T = TREES[PLAT[id].t], t = tier(L), deck = t === 1 ? WOOD : DARK;
  b.boxM(P.x, P.y - 0.45, P.z, P.hs * 2, 0.45, P.hs * 2, deck[0]);
  for (let k = -P.hs + 0.6; k < P.hs; k += 1.2) b.boxM(P.x + k, P.y - 0.02, P.z, 0.05, 0.03, P.hs * 2, deck[1]);
  for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { b.at(P.x + sx * (T.r + P.hs) / 2, P.y - 3.2, P.z + sz * (T.r + P.hs) / 2, Math.atan2(sx, sz), 1); b.box(0, 0, 0, 0.4, 0.4, P.hs - T.r + 1.6, deck[1], 'm', { tilt: -0.75 }); }
  const rail = gold ? GOLD : t === 1 ? 0x7a5a34 : 0x3a2618;
  for (const s of [-1, 1]) { b.boxM(P.x, P.y, P.z + s * (P.hs - 0.1), P.hs * 2, 1.1, 0.12, rail, gold ? 'c' : 'm', { noBottom: false }); b.boxM(P.x + s * (P.hs - 0.1), P.y, P.z, 0.12, 1.1, P.hs * 2, rail, gold ? 'c' : 'm'); }
  b.boxM(P.x, P.y + 1.05, P.z + P.hs - 0.1, P.hs * 2 + 0.1, 0.12, 0.2, gold ? GOLD : deck[1], gold ? 'c' : 'm'); b.boxM(P.x, P.y + 1.05, P.z - P.hs + 0.1, P.hs * 2 + 0.1, 0.12, 0.2, gold ? GOLD : deck[1], gold ? 'c' : 'm');
}
/** Hütte, Villa oder Turm auf einer Plattform (Seite +x vom Stamm) */
function hut(b, P, w, d, h, kind, seed) {
  const x = P.x + P.hs - w / 2 - 0.4, z = P.z + (seed % 2 ? 1 : -1) * 0.6, y = P.y;
  if (kind === 'hut') {
    b.boxM(x, y, z, w, h, d, 0xb08a58); for (let k = -w / 2 + 0.5; k < w / 2; k += 0.8) b.boxM(x + k, y, z + d / 2 + 0.05, 0.12, h, 0.08, 0x8a6a40);
    b.boxM(x + w / 2 + 0.03, y + h * 0.4, z, 0.06, 1, 1.2, 0x3a2a1a); b.boxM(x, y + h * 0.45, z + d / 2 + 0.05, 1, 1.4, 0.08, 0x2a3a48);
    for (const s of [-1, 1]) b.boxM(x, y + h - 0.2, z + s * d / 4, w + 1.2, 0.5, d / 2 + 0.9, THATCH, 'm', { tilt: s * 0.55 });
    b.boxM(x, y + h + d * 0.22, z, w + 1.4, 0.4, 0.7, 0x9a7a40);
  } else if (kind === 'villa' || kind === 'tower') {
    const floors = kind === 'tower' ? 2 : 1;
    for (let f = 0; f < floors; f++) {
      const fy = y + f * h;
      b.boxM(x, fy, z, w, h, d, 0x4a3020); b.boxM(x + 0.1, fy + 0.6, z + d / 2 + 0.02, w - 0.8, h - 1.2, 0.1, GLASS, 'g'); b.boxM(x + w / 2 + 0.02, fy + 0.6, z, 0.1, h - 1.2, d - 0.8, GLASS, 'g');
      b.boxM(x, fy + h, z, w + 0.8, 0.35, d + 0.8, 0x2a1c12);
    }
    b.boxM(x, y + floors * h + 0.35, z, w * 0.5, 0.8, d * 0.5, 0x6a8a3a);   // Dachgarten
  }
}
/** Hängebrücke (Seil, Durchhang) oder gläserne Brücke (gerade) */
export function bridgePts(a, c, kind) {
  const A = pos(a), C = pos(c), dx = C.x - A.x, dz = C.z - A.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  const p0 = [A.x + ux * A.hs, A.y, A.z + uz * A.hs], p1 = [C.x - ux * C.hs, C.y, C.z - uz * C.hs], len = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
  const sag = kind === 'rope' ? Math.min(1.6, len * 0.06) : 0;
  return { p0, p1, len, yaw: Math.atan2(ux, uz), at: (t) => [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t - Math.sin(t * Math.PI) * sag, p0[2] + (p1[2] - p0[2]) * t] };
}
function bridge(b, a, c, kind, gold, lanterns) {
  const B = bridgePts(a, c, kind), n = Math.max(2, Math.ceil(B.len / 0.9));
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = B.at(i / n), [x2, y2, z2] = B.at(Math.min(1, (i + 1) / n));
    const tilt = -Math.atan2(y2 - y, Math.hypot(x2 - x, z2 - z));
    b.at(x, y - 0.15, z, B.yaw, 1);
    if (kind === 'rope') { b.box(0, 0, 0, 1.8, 0.14, 0.75, i % 2 ? 0x9a7448 : 0x8a6a40, 'm', { tilt }); if (i % 2 === 0) for (const s of [-1, 1]) b.box(s * 0.95, 0, 0, 0.08, 1.2, 0.08, 0x6a4a2a); }
    else { b.box(0, 0, 0, 2.2, 0.12, 0.95, GLASS, 'g', { tilt }); if (i % 2 === 0) for (const s of [-1, 1]) b.box(s * 1.1, 0, 0, 0.1, 1.15, 0.1, GOLD, 'c'); }
    if (lanterns && i % 6 === 3) b.box(0.95, 1.2, 0, 0.3, 0.35, 0.3, 0xffc060, 'e');
  }
  // Handläufe
  const m = 8;
  for (let i = 0; i < m; i++) { const [x, y, z] = B.at((i + 0.5) / m), seg = B.len / m; b.at(x, y + 1.05, z, B.yaw, 1); for (const s of [-1, 1]) b.box(s * (kind === 'rope' ? 0.95 : 1.1), 0, 0, 0.07, 0.07, seg + 0.1, kind === 'rope' ? (gold ? GOLD : 0xd8c8a0) : GOLD, kind === 'rope' && !gold ? 'm' : 'c'); }
  b.at(0, 0, 0, 0, 1);
}
function planter(b, x, y, z, w, d, glow, seed) {
  b.boxM(x, y, z, w, 0.6, d, 0x5a3a26); b.boxM(x, y + 0.6, z, w - 0.2, 0.08, d - 0.2, 0x3a2a1a);
  const FL = [0xff4f8a, 0xffb02a, 0xb469ff, 0xff3b3b, 0xfff070, 0x3fc8f0];
  for (let k = 0; k < Math.round(w * d * 1.6); k++) { const fx = x + (rr(seed, k) - 0.5) * (w - 0.4), fz = z + (rr(k, seed) - 0.5) * (d - 0.4); b.boxM(fx, y + 0.65, fz, 0.12, 0.35 + rr(k, 3) * 0.4, 0.12, 0x3a8a2a); b.boxM(fx, y + 1, fz, 0.28, 0.24, 0.28, FL[(k + seed) % FL.length], glow ? 'e' : 'm'); }
}

/** Liefert je Ausbaustufe einen VB (Index 0 = Grundstück/Wildbäume) */
export function buildCanopyStatic(L) {
  const out = [];
  const add = (fn) => { const b = new VB(); b.at(0, 0, 0, 0, 1); fn(b); b.at(0, 0, 0, 0); out.push(b); };
  const gold = L >= 6, glowG = L >= 8;
  // 0: Riesenbäume (stehen immer), Verkaufsschild solange nicht gekauft
  add((b) => {
    for (const [k, T] of Object.entries(TREES)) if (k !== 'E') giantTree(b, T, k.charCodeAt(0));
    if (!L) { b.at(CANOPY.x0 + 10, Y, CANOPY.z1 - 3, 0.3); M.forSaleSign(b); b.at(0, 0, 0, 0, 1); }
    // Weg vom Feldweg zum Grundstück
    for (let x = CANOPY.x0 + 2; x < -30; x += 2) b.boxM(x, Y, CANOPY.z1 - 2, 1.8, 0.06, 1.6, 0x8a6a44);
  });
  if (!L) return out;
  // 1: Baumhaus auf A, Strickleiter
  add((b) => {
    platform(b, 'A10', L, gold); const P = pos('A10'), T = TREES.A;
    if (L < 3) hut(b, P, 4, 3.4, 2.8, 'hut', 1);
    if (L < 4) { const lx = T.x - T.r - 0.5; for (const s of [-0.4, 0.4]) b.boxM(lx, Y, T.z + s, 0.07, P.y - Y, 0.07, 0xc8b890); for (let y = Y + 0.4; y < P.y; y += 0.45) b.boxM(lx, y, T.z, 0.12, 0.08, 0.9, 0x8a6a40); }
    b.boxM(P.x - P.hs + 1, P.y, P.z + P.hs - 1, 0.25, 0.35, 0.25, 0xffc060, 'e');
  });
  // 2: Lodge auf B, Hängebrücke, Aussichtsterrasse Richtung Wasserfall
  if (L >= 2) add((b) => {
    platform(b, 'B12', L, gold); const P = pos('B12');
    if (L < 6) hut(b, { ...P, x: P.x - 1.5 }, 3.6, 3.4, 2.6, 'hut', 2);
    b.boxM(P.x + P.hs + 2, P.y - 0.45, P.z, 4, 0.45, 5, (L >= 4 ? DARK : WOOD)[0]);   // Terrasse
    b.boxM(P.x + P.hs + 4, P.y, P.z, 0.12, 1.1, 5, gold ? GOLD : 0x7a5a34, gold ? 'c' : 'm'); for (const s of [-1, 1]) b.boxM(P.x + P.hs + 2, P.y, P.z + s * 2.45, 4, 1.1, 0.12, gold ? GOLD : 0x7a5a34, gold ? 'c' : 'm');
    for (const s of [-1, 1]) b.boxM(P.x + P.hs + 1.4, P.y, P.z + s * 1.5, 0.8, 0.5, 0.8, 0xe8dcc0);   // Liegen
    bridge(b, 'A10', 'B12', 'rope', gold, L >= 7);
  });
  // 3: Villa mit Glasfront auf A, schwebender Pool auf C
  if (L >= 3) add((b) => {
    hut(b, pos('A10'), 5, 4.2, 3, 'villa', 3);
    platform(b, 'C14', L, gold); const P = pos('C14');
    b.boxM(P.x - 0.8, P.y - 0.05, P.z + P.hs - 2.2, 6.4, 1.2, 3.6, 0xe8e4da); b.boxM(P.x - 0.8, P.y, P.z + P.hs - 2.2, 6, 1.25, 3.2, GLASS, 'g');
    b.boxM(P.x - 0.8, P.y - 1.4, P.z + P.hs - 2.2, 6.2, 1.3, 3.4, 0xd8d6cc);   // Pool-Wanne unter dem Deck
    for (const s of [-1, 1]) b.boxM(P.x + s * 2.6, P.y, P.z - 1, 0.9, 0.45, 1.8, 0xf2f2ee);
    bridge(b, 'B12', 'C14', 'rope', gold, L >= 7);
  });
  // 4: Turm auf A, Lounge auf D, Wendeltreppe, Seilbahn zum Tafelberg
  if (L >= 4) add((b) => {
    platform(b, 'A20', L, gold); hut(b, pos('A20'), 4.4, 3.6, 3, 'tower', 4);
    platform(b, 'D16', L, gold); const D = pos('D16');
    b.boxM(D.x - 1, D.y, D.z + 1.5, 4.6, 0.5, 1.2, 0x2a1c12); b.boxM(D.x - 1, D.y + 0.5, D.z + 2, 4.6, 0.7, 0.3, 0x2a1c12);   // Sofa
    for (let k = 0; k < 3; k++) b.boxM(D.x - 2.6 + k * 1.6, D.y + 0.5, D.z + 1.5, 1.4, 0.18, 1, [0xd84a3a, 0xe8b040, 0x2f9a9a][k]);
    b.boxM(D.x + 2.4, D.y, D.z - 1.6, 2.6, 1.1, 0.9, 0x5a3a26); b.boxM(D.x + 2.4, D.y + 1.1, D.z - 1.6, 2.8, 0.12, 1.1, gold ? GOLD : 0x8a6a40, gold ? 'c' : 'm');
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.boxM(D.x + x * (D.hs - 0.3), D.y, D.z + z * (D.hs - 0.3), 0.2, 3, 0.2, 0x3a2618);
    b.boxM(D.x, D.y + 3, D.z, D.hs * 2 + 0.6, 0.3, D.hs * 2 + 0.6, THATCH);
    bridge(b, 'C14', 'D16', 'rope', gold, L >= 7); bridge(b, 'D16', 'A10', 'rope', gold, L >= 7);
    // Wendeltreppe um Stamm A bis zur Plattform
    const T = TREES.A; for (let k = 0, y = Y; y < Y + 10; k++, y += 0.32) { const a = k * 0.38; b.at(T.x + Math.sin(a) * (T.r + 0.8), y, T.z + Math.cos(a) * (T.r + 0.8), a, 1); b.box(0, 0, 0, 0.5, 0.12, 1.6, 0x5a3a26); }
    b.at(0, 0, 0, 0, 1);
    // Seilbahn: Station am Turm und oben auf dem Tafelberg
    const A = pos('A20'), top = TEPUI.y + 0.5;
    b.boxM(A.x, A.y + 6.4, A.z - A.hs + 0.6, 3.2, 0.4, 2, 0x2a1c12); for (const s of [-1, 1]) b.boxM(A.x + s * 1.4, A.y + 3, A.z - A.hs + 0.6, 0.3, 3.4, 0.3, 0x3a2618);
    b.boxM(ST.x, top - 0.45, ST.z, 7, 0.45, 6, DARK[0]); for (const [x, z] of [[-3, -2.6], [3, -2.6], [-3, 2.6], [3, 2.6]]) b.boxM(ST.x + x, top, ST.z + z, 0.3, 3.2, 0.3, 0x3a2618);
    b.boxM(ST.x, top + 3.2, ST.z, 7.6, 0.35, 6.6, THATCH); b.boxM(ST.x, top, ST.z + 2.9, 7, 1.1, 0.12, gold ? GOLD : 0x7a5a34, gold ? 'c' : 'm');
    b.boxM(ST.x + 2, top, ST.z - 1, 0.9, 0.45, 1.8, 0xf2f2ee); b.boxM(ST.x - 2, top, ST.z - 1, 0.9, 0.45, 1.8, 0xf2f2ee);
    const c0 = [A.x, A.y + 6.2, A.z - A.hs + 0.6], c1 = [ST.x, top + 3, ST.z + 1], cl = Math.hypot(c1[0] - c0[0], c1[2] - c0[2]), cy = Math.atan2(c1[0] - c0[0], c1[2] - c0[2]);
    for (const s of [-0.5, 0.5]) { b.at((c0[0] + c1[0]) / 2 + Math.cos(cy) * s, (c0[1] + c1[1]) / 2, (c0[2] + c1[2]) / 2 - Math.sin(cy) * s, cy, 1); b.box(0, 0, 0, 0.06, 0.06, Math.hypot(cl, c1[1] - c0[1]), 0x2a2a2a, 'c', { tilt: -Math.atan2(c1[1] - c0[1], cl) }); }
    b.at(0, 0, 0, 0, 1);
  });
  // 5: Sky Garden – Pflanzkästen, obere Gartenplattformen, hängende Gärten
  if (L >= 5) add((b) => {
    for (const [id, s] of [['A10', 1], ['B12', 2], ['C14', 3], ['D16', 4]]) { const P = pos(id); planter(b, P.x - P.hs + 1, P.y, P.z - P.hs + 1, 1.6, 1.6, glowG, s); planter(b, P.x - P.hs + 1, P.y, P.z + P.hs - 1.2, 1.6, 1.2, glowG, s + 9); }
    for (const id of ['C24', 'D23']) { platform(b, id, L, gold); const P = pos(id); planter(b, P.x, P.y, P.z - P.hs + 1.2, P.hs * 2 - 1, 1.4, glowG, id.length * 3); planter(b, P.x + P.hs - 1.2, P.y, P.z + 1, 1.4, P.hs - 0.5, glowG, 17); }
    bridge(b, 'C24', 'D23', 'rope', gold, L >= 7);
    for (const k of ['A', 'B', 'C', 'D']) { const T = TREES[k]; for (let i = 0; i < 6; i++) { const a = i * 1.05, x = T.x + Math.sin(a) * (T.r + 0.1), z = T.z + Math.cos(a) * (T.r + 0.1), y0 = Y + 6 + (i % 3) * 3; b.boxM(x, y0, z, 0.3, 6, 0.3, 0x2f7a2a); for (let q = 0; q < 4; q++) b.boxM(x, y0 + 1 + q * 1.3, z, 0.4, 0.3, 0.4, [0xff4f8a, 0xffb02a, 0xb469ff, 0xfff070][(i + q) % 4], glowG ? 'e' : 'm'); } }
  });
  // 6: Dschungelpalast – Infinitypool auf B mit Blick zum Wasserfall, Gold, Helipad
  if (L >= 6) add((b) => {
    platform(b, 'B22', L, true); const P = pos('B22');
    b.boxM(P.x + 0.6, P.y - 1.3, P.z, P.hs * 2 - 1.6, 1.3, P.hs * 2 - 2.4, 0xd8d6cc); b.boxM(P.x + P.hs + 0.4, P.y - 1.3, P.z, 1.4, 1.35, P.hs * 2 - 2.4, 0xd8d6cc);   // Pool mit Überlaufkante
    hut(b, { ...pos('B12'), x: pos('B12').x - 1.5 }, 4.2, 3.6, 2.8, 'villa', 6);
    for (const id of ['A10', 'B12', 'C14', 'A20', 'D16']) { const Q = pos(id); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.boxM(Q.x + x * Q.hs, Q.y, Q.z + z * Q.hs, 0.3, 1.5, 0.3, GOLD, 'c'); b.boxM(Q.x + x * Q.hs, Q.y + 1.5, Q.z + z * Q.hs, 0.45, 0.45, 0.45, GOLD, 'c'); } }
    // Helipad auf der Krone von A
    const T = TREES.A, hy = Y + T.h * 0.995;
    b.boxM(T.x, hy, T.z, 10, 0.4, 10, 0x3a3a3a); b.boxM(T.x, hy + 0.4, T.z, 0.6, 0.04, 4, 0xf2f2ee); b.boxM(T.x - 1.3, hy + 0.4, T.z, 0.5, 0.04, 4, 0xf2f2ee); b.boxM(T.x + 1.3, hy + 0.4, T.z, 0.5, 0.04, 4, 0xf2f2ee);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.boxM(T.x + x * 4.7, hy + 0.4, T.z + z * 4.7, 0.3, 0.2, 0.3, 0x3cff7a, 'e');
    b.at(T.x + 2.5, hy + 0.4, T.z - 1, 0.6); M.helicopter(b); b.at(0, 0, 0, 0, 1);
  });
  // 7: Canopy City – kleine Häuser oben, Personal, Laternen, weitere Brücke
  if (L >= 7) add((b) => {
    hut(b, pos('C24'), 3.2, 3, 2.6, 'hut', 7); hut(b, { ...pos('D23'), x: pos('D23').x - 3.6 }, 3, 2.8, 2.4, 'hut', 8);
    bridge(b, 'A20', 'B22', 'rope', true, true);
    // Kleine Nebenplattformen mit Hütten an den Stämmen
    for (const [k, y, a] of [['A', 15, 2.4], ['C', 19, 4.2], ['D', 11, 0.8], ['B', 17, 3.6]]) { const T = TREES[k], x = T.x + Math.sin(a) * (T.r + 2.2), z = T.z + Math.cos(a) * (T.r + 2.2); b.boxM(x, Y + y - 0.4, z, 4, 0.4, 4, DARK[0]); hut(b, { x: x - 1.6, z, y: Y + y, hs: 2 }, 2.6, 2.4, 2.2, 'hut', y); b.boxM(x + 1.6, Y + y, z + 1.6, 0.25, 0.35, 0.25, 0xffc060, 'e'); }
    for (const id of Object.keys(PLAT)) { if (PLAT[id].L > 7) continue; const Q = pos(id); for (const [x, z] of [[-1, 1], [1, -1]]) b.boxM(Q.x + x * (Q.hs - 0.4), Q.y + 1.2, Q.z + z * (Q.hs - 0.4), 0.3, 0.4, 0.3, 0xffc060, 'e'); }
  });
  // 8: Amazonas-Krone – Zentralbaum, gläserne Brücken, Kronenpalast, leuchtende Gärten
  if (L >= 8) add((b) => {
    const T = TREES.E; giantTree(b, T, 69);
    platform(b, 'E24', L, true); const P = pos('E24');
    for (let k = 0; k < 8; k++) { const a = k * 0.785; planter(b, P.x + Math.sin(a) * (P.hs - 1), P.y, P.z + Math.cos(a) * (P.hs - 1), 1.2, 1.2, true, k + 30); }
    for (const [a, c] of BRIDGES.filter((q) => q[3] === 8)) bridge(b, a, c, 'glass', true, true);
    // Kronenpalast oben auf dem Zentralbaum
    const py = Y + T.h * 0.995;
    b.boxM(T.x, py, T.z, 20, 0.6, 20, 0x2a1c12);
    for (let k = 0; k < 12; k++) { const a = k * 0.5236; b.boxM(T.x + Math.sin(a) * 8.6, py + 0.6, T.z + Math.cos(a) * 8.6, 0.7, 5, 0.7, GOLD, 'c'); }
    b.boxM(T.x, py + 0.6, T.z, 12, 4.4, 12, 0xf2ead8); b.boxM(T.x, py + 1.2, T.z + 6.05, 9, 3, 0.1, GLASS, 'g'); b.boxM(T.x, py + 1.2, T.z - 6.05, 9, 3, 0.1, GLASS, 'g');
    for (let i = 0; i < 6; i++) { const w = 13 - i * 2.2; b.boxM(T.x, py + 5 + i * 0.9, T.z, w, 0.9, w, GOLD, 'c'); }
    b.boxM(T.x, py + 10.4, T.z, 0.6, 3, 0.6, GOLD, 'c'); b.boxM(T.x, py + 13.4, T.z, 1.2, 1.2, 1.2, 0xfff0a0, 'e');
    for (let k = 0; k < 16; k++) { const a = k * 0.3927; b.boxM(T.x + Math.sin(a) * 9.6, py + 0.6, T.z + Math.cos(a) * 9.6, 0.5, 0.5, 0.5, [0x3fe0d0, 0xff4fd8, 0xffe03a][k % 3], 'e'); }
    // Aufzug am Zentralstamm (Glasröhre)
    b.boxM(T.x + T.r + 1, Y, T.z, 2, P.y - Y, 2, GLASS, 'g'); b.boxM(T.x + T.r + 1, Y, T.z, 2.3, 0.3, 2.3, GOLD, 'c');
  });
  return out;
}

/** Bewegte Teile: Figuren auf Brücken, Seilbahn, Affen, Papageien, Pools, Laternenlicht, Regenrinnsale */
export function buildCanopyDynamic(L, mats, look) {
  const group = new THREE.Group();
  if (!L) return { group, tick() {} };
  const ticks = [];
  const pmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const person = (shirt, isPlayer) => {
    const b = new VB(); if (isPlayer && look) M.playerBody(b, look); else M.personBody(b, shirt, M.K.skin[Math.floor(rr(shirt) * 3)], false, 0);
    const g = new THREE.Group(), body = new THREE.Mesh(b.geometry(), pmat); g.add(body);
    const lb = new VB(); M.personLeg(lb, isPlayer && look ? M.playerPants(look) : 0x3a3a44); const lg = lb.geometry(), legs = [];
    for (const sx of [-0.13, 0.13]) { const l = new THREE.Mesh(lg, pmat); l.position.set(sx, 0.75, 0); g.add(l); legs.push(l); }
    g.scale.setScalar(1.05); group.add(g); return { g, legs };
  };
  // Rundweg über alle vorhandenen Brücken (hin und zurück)
  const route = [];
  for (const [a, c, kind, lv] of BRIDGES) { if (lv > L) continue; const B = bridgePts(a, c, kind), n = Math.ceil(B.len / 0.5); for (let i = 0; i <= n; i++) route.push(B.at(i / n)); const C = pos(c); route.push([C.x + C.hs * 0.5, C.y, C.z - C.hs * 0.5]); }
  const walkers = [];
  if (route.length > 4) {
    const n = 1 + (L >= 3 ? 1 : 0) + (L >= 5 ? 2 : 0) + (L >= 7 ? 5 : 0) + (L >= 8 ? 3 : 0);
    for (let i = 0; i < n; i++) walkers.push({ ...person([0xf2f2ee, 0x2f6fc0, 0xd84a3a, 0x2a8a5a, 0xe8b040, 0x6a3a8a][i % 6], i === 0), off: i / n, speed: 1.1 + rr(i) * 0.5 });
  }
  const along = (d) => { const n = route.length, per = n * 2 - 2, t = ((d % per) + per) % per, k = t < n - 1 ? t : per - t, i = Math.floor(k), f = k - i, a = route[Math.min(n - 1, i)], c = route[Math.min(n - 1, i + 1)]; return { p: [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2] + (c[2] - a[2]) * f], dir: t < n - 1 ? [c[0] - a[0], c[2] - a[2]] : [a[0] - c[0], a[2] - c[2]] }; };
  ticks.push((dt, t) => { for (const W of walkers) { const { p, dir } = along(t * W.speed * 2 + W.off * route.length * 2); W.g.position.set(p[0], p[1], p[2]); if (dir[0] || dir[1]) W.g.rotation.y = Math.atan2(dir[0], dir[1]); const s = Math.sin(t * 8 * W.speed); W.legs[0].rotation.x = s * 0.5; W.legs[1].rotation.x = -s * 0.5; } });

  // Seilbahn-Gondel
  if (L >= 4) {
    const A = pos('A20'), top = TEPUI.y + 0.5, c0 = [A.x, A.y + 6.2, A.z - A.hs + 0.6], c1 = [ST.x, top + 3, ST.z + 1];
    const v = new VB(); v.at(0, 0, 0, 0, 1);
    v.box(0, -0.2, 0, 0.15, 1.3, 0.15, 0x2a2a2a); v.box(0, -2.6, 0, 2, 2, 2.4, L >= 6 ? GOLD : 0xd84a3a, L >= 6 ? 'c' : 'm'); v.box(0, -2.2, 0, 2.06, 1, 2.2, GLASS, 'g'); v.box(0, -0.6, 0, 1.2, 0.3, 1.6, 0x3a3a3a, 'c');
    const g = v.build(mats); group.add(g);
    ticks.push((dt, t) => { const c = (t / 24) % 2, u0 = c < 1 ? c : 2 - c, u = Math.min(1, Math.max(0, (u0 - 0.1) / 0.8)), e = u * u * (3 - 2 * u); g.position.set(c0[0] + (c1[0] - c0[0]) * e, c0[1] + (c1[1] - c0[1]) * e - Math.sin(e * Math.PI) * 1.5, c0[2] + (c1[2] - c0[2]) * e); g.rotation.y = Math.atan2(c1[0] - c0[0], c1[2] - c0[2]); g.rotation.x = Math.sin(t * 1.2) * 0.03; });
  }
  // Affen klettern an den Stämmen
  for (const [k, n] of [['A', 2], ['B', 1], ['C', 1], ['D', 1], ...(L >= 8 ? [['E', 2]] : [])]) for (let i = 0; i < n; i++) {
    const T = TREES[k], v = new VB(); v.at(0, 0, 0, 0, 1);
    v.box(0, 0.6, 0, 0.5, 0.6, 0.4, 0x5a3a22); v.box(0, 1.2, 0.05, 0.42, 0.4, 0.38, 0x5a3a22); v.box(0, 1.2, 0.25, 0.3, 0.26, 0.05, 0xd8b088);
    for (const x of [-0.25, 0.25]) { v.box(x, 0, 0.1, 0.14, 0.6, 0.14, 0x4a2e1a); v.box(x, 1.3, 0.1, 0.12, 0.5, 0.14, 0x4a2e1a); } v.box(0, 0.6, -0.4, 0.08, 0.08, 0.8, 0x4a2e1a, 'm', { tilt: 0.7 });
    const g = v.build(mats); g.scale.setScalar(1.3); group.add(g);
    const a = rr(k.charCodeAt(0), i) * 6.28, ph = rr(i, 5) * 10;
    ticks.push((dt, t) => { const c = (t / 14 + ph) % 1, up = c < 0.5, e = up ? c * 2 : 2 - c * 2, ee = e * e * (3 - 2 * e); const ang = a + Math.sin(t * 0.2 + i) * 0.3; g.position.set(T.x + Math.sin(ang) * (T.r + 0.35), Y + 1 + ee * (T.h * 0.6), T.z + Math.cos(ang) * (T.r + 0.35)); g.rotation.y = ang + Math.PI; g.rotation.x = up ? -0.1 : 0.1; g.position.y += Math.abs(Math.sin(t * 7 + i)) * 0.12; });
  }
  // Papageien sitzen auf Geländern, fliegen ab und zu eine Runde
  const perches = Object.keys(PLAT).filter((id) => PLAT[id].L <= L).map((id) => { const P = pos(id); return [P.x + P.hs - 0.1, P.y + 1.15, P.z - P.hs * 0.4]; });
  perches.slice(0, 6).forEach((pp, i) => {
    const cols = [[0xd8302a, 0x2f6fc0], [0x2f9a3a, 0xd8302a], [0x2f6fc0, 0xf0c030]][i % 3], v = new VB(); v.at(0, 0, 0, 0, 1);
    v.box(0, 0, 0, 0.3, 0.42, 0.3, cols[0]); v.box(0, 0.42, 0.04, 0.24, 0.22, 0.24, cols[0]); v.box(0, 0.48, 0.2, 0.1, 0.1, 0.16, 0xe8d040); v.box(0, -0.2, -0.22, 0.12, 0.08, 0.5, cols[1], 'm', { tilt: 0.6 });
    const w = new VB(); w.at(0, 0, 0, 0, 1); w.box(0.35, 0.2, 0, 0.55, 0.05, 0.3, cols[1]);
    const g = new THREE.Group(), wl = w.build(mats), wr = w.build(mats); wr.scale.x = -1; g.add(v.build(mats), wl, wr); g.scale.setScalar(1.4); group.add(g);
    ticks.push((dt, t) => { const c = (t / 18 + i * 0.17) % 1; if (c < 0.8) { g.position.set(pp[0], pp[1] + Math.abs(Math.sin(t * 3 + i)) * 0.03, pp[2]); g.rotation.y = Math.PI / 2 + Math.sin(t * 0.7 + i) * 0.5; wl.rotation.z = 0.3; wr.rotation.z = -0.3; } else { const u = (c - 0.8) / 0.2, a = u * Math.PI * 2, r = 8; g.position.set(pp[0] + Math.sin(a) * r, pp[1] + Math.sin(u * Math.PI) * 6, pp[2] + (1 - Math.cos(a)) * r * 0.6); g.rotation.y = a + Math.PI / 2; const f = Math.sin(t * 16) * 0.8; wl.rotation.z = f; wr.rotation.z = -f; } });
  });
  // Pools: Wasser mit bewegter Oberfläche, Infinity-Überlauf als kleiner Wasserfall
  const wc = document.createElement('canvas'); wc.width = 32; wc.height = 64; const g2 = wc.getContext('2d'); g2.fillStyle = '#3fc8e0'; g2.fillRect(0, 0, 32, 64);
  for (let i = 0; i < 30; i++) { g2.fillStyle = `rgba(255,255,255,${0.2 + rr(i) * 0.5})`; g2.fillRect(Math.floor(rr(i, 1) * 32), Math.floor(rr(i, 2) * 64), 2 + Math.floor(rr(i, 3) * 4), 1); }
  const wtex = new THREE.CanvasTexture(wc); wtex.wrapS = wtex.wrapT = THREE.RepeatWrapping;
  const wmat = new THREE.MeshBasicMaterial({ map: wtex, transparent: true, opacity: 0.85, toneMapped: false });
  const pools = [];
  const addPool = (x, y, z, w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), wmat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); group.add(m); pools.push(m); };
  if (L >= 3) { const P = pos('C14'); addPool(P.x - 0.8, P.y + 0.95, P.z + P.hs - 2.2, 5.8, 3); }
  if (L >= 6) {
    const P = pos('B22'); addPool(P.x + 0.6, P.y - 0.15, P.z, P.hs * 2 - 1.8, P.hs * 2 - 2.6);
    const ft = wtex.clone(); ft.repeat.set(1, 3); const fm = new THREE.Mesh(new THREE.PlaneGeometry(P.hs * 2 - 2.6, 3), new THREE.MeshBasicMaterial({ map: ft, transparent: true, opacity: 0.7, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }));
    fm.rotation.y = Math.PI / 2; fm.position.set(P.x + P.hs + 1.15, P.y - 1.6, P.z); group.add(fm); ticks.push((dt, t) => { ft.offset.y = (t * 1.5) % 1; });
  }
  ticks.push((dt, t) => { wtex.offset.set((t * 0.03) % 1, (t * 0.05) % 1); });
  // Laternenlicht bei Nacht (warme Lichtkegel um Plattformen)
  const gc = document.createElement('canvas'); gc.width = gc.height = 64; const g3 = gc.getContext('2d'), rg = g3.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,200,120,.85)'); rg.addColorStop(1, 'rgba(255,200,120,0)'); g3.fillStyle = rg; g3.fillRect(0, 0, 64, 64);
  const gmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const glows = [];
  for (const id of Object.keys(PLAT)) { if (PLAT[id].L > L) continue; const P = pos(id), s = new THREE.Sprite(gmat); s.position.set(P.x, P.y + 1.6, P.z); s.scale.setScalar(P.hs * 3.2); group.add(s); glows.push(s); }
  // Regen: kleine Rinnsale laufen von den Plattformkanten
  const rmat = new THREE.MeshBasicMaterial({ map: wtex, transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false, side: THREE.DoubleSide });
  const drips = [];
  for (const id of Object.keys(PLAT)) { if (PLAT[id].L > L) continue; const P = pos(id), hgt = P.y - Y - 0.5; for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.35, hgt), rmat); m.position.set(P.x + s * (P.hs - 0.2), Y + hgt / 2, P.z + P.hs + 0.05); group.add(m); drips.push(m); } }
  function tick(time, hf, day, dt = 0.016) {
    for (const f of ticks) f(dt, time);
    const night = hf >= 19 || hf < 6;
    for (const s of glows) s.visible = night;
    const rain = rainAt(day, hf) > 0.3; for (const m of drips) m.visible = rain;
  }
  return { group, tick };
}
