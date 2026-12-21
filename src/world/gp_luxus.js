// Private Luxusinsel (Terra Grande, Großprojekt 1): monumentaler Palast mit Ehrenhof, Parterre-Garten,
// Poollandschaft in Terrassen, Gästevillen am Weststrand, Yachthafen, Golfplatz, Orangerie, Helipad,
// Autogalerie und Sammlergarten. Palastachse x = 26 (Plan), Front nach Norden zur Fähre und zur Stadt.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import * as M from './models.js';
import { yacht } from './marina.js';
import { heightAt, waterAt } from './map.js';
import { TERRA_OFF } from './terra.js';

const O = TERRA_OFF;
const AX = 26, PY = 4;                     // Palastachse, Plateauhöhe (GP_FLATS)
const TRIM = 0xf6f2ea, STONE = 0xd2c6ae, GRAVEL = 0xe6dcc4, PAVE = 0xdcd0b4, HEDGE = 0x3f6a34, LAWN = 0x6f9e4a, GLASS = 0x2a3a48, WOOD = 0x9a7a58, SAND = 0xe8d8a8;
const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const isWater = (px, pz) => !!waterAt(px + O.x, pz + O.z);

// ---------- Bauteile ----------
/** Flächen, die dem Gelände folgen: 2-m-Kacheln (Kachelraster des Geländes) */
function strip(K, x0, z0, x1, z1, c, lift = 0.06) {
  for (let x = Math.floor(x0 / 2) * 2; x < x1; x += 2) for (let z = Math.floor(z0 / 2) * 2; z < z1; z += 2) {
    const ax = Math.max(x, x0), bx = Math.min(x + 2, x1), az = Math.max(z, z0), bz = Math.min(z + 2, z1); if (bx - ax < 0.1 || bz - az < 0.1) continue;
    if (isWater((ax + bx) / 2, (az + bz) / 2)) continue;
    K.box((ax + bx) / 2, K.ground(x + 1, z + 1), (az + bz) / 2, bx - ax, lift, bz - az, c);
  }
}
/** Weg entlang einer Linie */
function path(K, pts, w, c) {
  for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    if (Math.abs(ax - bx) < 0.01) strip(K, ax - w / 2, Math.min(az, bz) - w / 2, ax + w / 2, Math.max(az, bz) + w / 2, c);
    else strip(K, Math.min(ax, bx) - w / 2, az - w / 2, Math.max(ax, bx) + w / 2, az + w / 2, c); }
}
/** Palastblock mit Sockel, Fensterreihen auf allen Seiten, Gesims, Brüstung und flachem Walmdach */
function block(K, x0, z0, x1, z1, y, floors, C, o = {}) {
  const fh = o.fh ?? 5, base = 1.4, H = base + floors * fh, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  K.box(cx, y, cz, w, base, d, STONE); K.box(cx, y + base, cz, w - 0.2, H - base, d - 0.2, C.fassade);
  K.box(cx, y + base - 0.1, cz, w + 0.2, 0.25, d + 0.2, TRIM);
  for (let f = 1; f < floors; f++) K.box(cx, y + base + f * fh - 0.2, cz, w + 0.1, 0.3, d + 0.1, TRIM);   // Gurtgesims
  K.box(cx, y + H, cz, w + 0.8, 0.5, d + 0.8, TRIM);                                                      // Kranzgesims
  K.box(cx, y + H + 0.5, cz, w + 0.2, 1.0, d + 0.2, C.fassade); K.box(cx, y + H + 1.5, cz, w + 0.4, 0.2, d + 0.4, TRIM);   // Brüstung
  if (o.roof !== false) for (let k = 0; k < 3; k++) K.box(cx, y + H + 0.5 + k * 0.7, cz, Math.max(1, w - 2 - k * Math.min(w, d) * 0.28), 0.7, Math.max(1, d - 2 - k * Math.min(w, d) * 0.28), C.dach);
  // Fenster: hoch, mit Rahmen und Bogen-/Giebelverdachung
  const sides = o.sides ?? 'nsew';
  const win = (x, z, nx, nz, yy) => {
    const along = nz !== 0, fx = x + nx * 0.12, fz = z + nz * 0.12;
    K.box(fx, yy, fz, along ? 1.7 : 0.1, 3.0, along ? 0.1 : 1.7, TRIM); K.box(fx + nx * 0.03, yy + 0.1, fz + nz * 0.03, along ? 1.3 : 0.1, 2.8, along ? 0.1 : 1.3, GLASS, 'g');
    K.box(fx + nx * 0.06, yy + 3.05, fz + nz * 0.06, along ? 2.1 : 0.22, 0.35, along ? 0.22 : 2.1, TRIM);
  };
  for (let f = 0; f < floors; f++) {
    const yy = y + base + f * fh + 1.0;
    if (sides.includes('n')) for (let x = x0 + 2.2; x < x1 - 1.6; x += 3.6) if (!o.skipN || Math.abs(x - o.skipN[0]) > o.skipN[1]) win(x, z0 - 0.1, 0, -1, yy);
    if (sides.includes('s')) for (let x = x0 + 2.2; x < x1 - 1.6; x += 3.6) win(x, z1 + 0.1, 0, 1, yy);
    if (sides.includes('w')) for (let z = z0 + 2.2; z < z1 - 1.6; z += 3.6) win(x0 - 0.1, z, -1, 0, yy);
    if (sides.includes('e')) for (let z = z0 + 2.2; z < z1 - 1.6; z += 3.6) win(x1 + 0.1, z, 1, 0, yy);
  }
  // Ecklisenen
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) K.box(x, y + base, z, 0.9, H - base, 0.9, TRIM);
  return H;
}
/** Säulenportikus mit Gebälk und Dreiecksgiebel (Front nach −z) */
function portico(K, cx, zf, y, w, h, n, C) {
  const step = w / (n - 1);
  K.box(cx, y, zf - 2.6, w + 2, 0.5, 5.6, STONE);
  for (let k = 0; k < n; k++) { const x = cx - w / 2 + k * step; K.box(x, y + 0.5, zf - 4.6, 1.3, 0.5, 1.3, STONE); K.box(x, y + 1.0, zf - 4.6, 0.95, h - 1.6, 0.95, TRIM); K.box(x, y + h - 0.6, zf - 4.6, 1.4, 0.6, 1.4, TRIM); }
  K.box(cx, y + h, zf - 2.6, w + 1.6, 1.2, 5.6, TRIM); K.box(cx, y + h + 1.2, zf - 2.6, w + 2, 0.3, 6.0, TRIM);
  for (let k = 0; k < 5; k++) K.box(cx, y + h + 1.5 + k * 0.6, zf - 4.9 + 0.1, (w + 1.4) * (1 - k / 5.2), 0.6, 0.8, k ? TRIM : C.fassade);   // Giebeldreieck
  for (let k = 0; k < 5; k++) K.box(cx, y + h + 1.5 + k * 0.6, zf - 2.3, (w + 1.4) * (1 - k / 5.2), 0.6, 4.6, C.dach);
  K.box(cx, y + 0.5, zf - 0.05, 2.4, 4.4, 0.2, 0x6a4a30); K.box(cx, y + 4.9, zf - 0.1, 3.0, 0.4, 0.3, TRIM);      // Portal
  for (let k = 0; k < 4; k++) K.box(cx, y - 0.5 - k * 0.0 + 0.0 - (k * 0.25), zf - 5.6 - k * 0.6, w * 0.6, 0.5, 0.7, STONE);   // Freitreppe
}
/** Kuppel auf Tambour (Achteck aus zwei Quadraten) */
function dome(K, cx, cz, y, R, C) {
  const oct = (yy, r, h, c, m) => { K.box(cx, yy, cz, r * 1.66, h, r * 1.66, c, m); K.box(cx, yy, cz, r * 1.66, h, r * 1.66, c, m, { yaw: Math.PI / 4 }); };
  oct(y, R + 0.6, 0.6, TRIM); oct(y + 0.6, R, 3.6, C.fassade);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; K.box(cx + Math.cos(a) * R * 0.98, y + 1.2, cz + Math.sin(a) * R * 0.98, 0.9, 2.2, 0.9, GLASS, 'g', { yaw: -a }); }
  oct(y + 4.2, R + 0.4, 0.5, TRIM);
  const n = 10; for (let k = 0; k < n; k++) { const t = k / n, r = R * Math.cos(t * Math.PI / 2) + 0.1; oct(y + 4.7 + k * R / n * 1.05, r, R / n * 1.05, C.dach); }
  oct(y + 4.7 + R * 1.05, 1.0, 1.6, TRIM); oct(y + 6.3 + R * 1.05, 0.6, 0.6, C.dach); K.box(cx, y + 6.9 + R * 1.05, cz, 0.25, 1.4, 0.25, 0xd8b04a);
}
function fountain(K, cx, cz, y, r, C) {
  const oct = (yy, rr, h, c, m) => { K.box(cx, yy, cz, rr * 1.66, h, rr * 1.66, c, m); K.box(cx, yy, cz, rr * 1.66, h, rr * 1.66, c, m, { yaw: Math.PI / 4 }); };
  oct(y, r, 0.7, STONE); oct(y + 0.7, r - 0.4, 0.05, C.pool, 'g'); oct(y, 0.6, 2.4, STONE); oct(y + 2.4, r * 0.4, 0.3, STONE); oct(y + 2.7, r * 0.3, 0.05, C.pool, 'g'); oct(y + 2.7, 0.3, 1.2, STONE);
}
function cypress(K, x, z, y) { K.model(x, z, 0, (b) => M.cypress(b, 26 + Math.floor(hash(x, z) * 10), Math.floor(hash(z, x) * 99)), y); }
function palm(K, x, z, y) { K.model(x, z, hash(x, z) * 6, (b) => M.palm(b, 22 + Math.floor(hash(x, z) * 12), Math.floor(hash(z, x) * 999)), y); }
function lounger(K, x, z, y, rot) { K.local(x, y, z, rot, (b) => { b.box(0, 0, 0, 0.7, 0.35, 2.0, 0xf2f2ee); b.box(0, 0.35, -0.75, 0.7, 0.5, 0.5, 0xf2f2ee, 'm', { tilt: -0.6 }); }); }
function umbrella(K, x, z, y, c) { K.box(x, y, z, 0.1, 2.4, 0.1, 0xd8d8d8); K.box(x, y + 2.4, z, 2.6, 0.12, 2.6, c); K.box(x, y + 2.52, z, 1.3, 0.12, 1.3, c); }
/** Pool mit Steinrand */
function pool(K, x0, z0, x1, z1, y, C) { K.box((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0 + 1.2, 0.5, z1 - z0 + 1.2, PAVE); K.box((x0 + x1) / 2, y + 0.42, (z0 + z1) / 2, x1 - x0, 0.1, z1 - z0, C.pool, 'g'); }
/** Moderne Gästevilla (Front nach rot) */
function guestVilla(K, x, z, rot, C, seed) {
  const y = K.ground(x, z);
  K.local(x, y, z, rot, (b) => {
    b.box(0, -1, 0, 14, 1.4, 11, STONE);                                         // Sockel gegen den Hang
    b.box(-1.5, 0.4, -1, 10, 3.4, 8, C.fassade); b.box(2.5, 3.8, -1.5, 8, 3.0, 6, C.fassade);
    b.box(-1.5, 3.8, -1, 10.6, 0.3, 8.6, TRIM); b.box(2.5, 6.8, -1.5, 8.6, 0.3, 6.6, TRIM);
    b.box(-1.5, 0.6, 3.05, 8, 2.8, 0.1, GLASS, 'g'); b.box(2.5, 4.0, 1.55, 6.4, 2.4, 0.1, GLASS, 'g');
    b.box(0, 0.4, 5.0, 13, 0.2, 3, WOOD);                                         // Holzdeck
    b.box(-3, 0.62, 5.0, 5, 0.06, 2.2, C.pool, 'g');                              // kleiner Pool
    b.box(4, 0.6, 5.0, 0.7, 0.35, 1.8, 0xf2f2ee); b.box(5.2, 0.6, 5.0, 0.7, 0.35, 1.8, 0xf2f2ee);
    b.box(-6, 4.1, -4, 1.2, 1.4, 1.2, 0x4f8a3a);
  });
  palm(K, x + Math.cos(rot) * 7, z - Math.sin(rot) * 7, null);
}
/** Schiffsanleger: findet die Küstenlinie entlang z und baut einen Steg ins Meer */
function shoreX(z, from, to) { const st = from < to ? 1 : -1; for (let x = from; st > 0 ? x < to : x > to; x += st) if (isWater(x, z)) return x; return to; }

// ---------- Anlage ----------
export function buildLuxus(K, L, C) {
  const y = PY;
  // --- Zufahrt: Anleger der Fähre, Allee bis zum Palast ---
  const landZ = (() => { for (let z = 380; z < 440; z++) if (!isWater(AX, z)) return z; return 400; })();
  for (let z = landZ - 14; z < landZ + 1; z += 4) { K.box(AX, 1.0, z, 4, 0.25, 4.2, WOOD); for (const s of [-1, 1]) K.box(AX + s * 1.8, -1, z, 0.35, 2.1, 0.35, 0x7a5a3a); }
  K.box(AX, 1.25, landZ - 15.5, 6, 0.2, 2, WOOD);
  const front = L >= 3 ? 428 : L >= 2 ? 446 : 462;
  path(K, [[AX, landZ], [AX, front]], 6, GRAVEL);
  for (let z = landZ + 6; z < (L >= 2 ? 402 : front - 4); z += 9) for (const s of [-1, 1]) palm(K, AX + s * 6, z, null);
  // --- Palast ---
  if (L === 1) {
    // Inselvilla: zweigeschossig, Säulenportikus, Terrasse
    strip(K, AX - 18, 452, AX + 18, 488, PAVE);
    block(K, AX - 12, 462, AX + 12, 476, y, 2, C, { fh: 4, skipN: [AX, 4] });
    portico(K, AX, 462, y, 8, 8, 4, C);
    for (const s of [-1, 1]) { cypress(K, AX + s * 16, 458, y); cypress(K, AX + s * 16, 480, y); }
    pool(K, AX - 8, 480, AX + 8, 486, y, C); for (let k = 0; k < 4; k++) lounger(K, AX - 6 + k * 4, 489, y, 0);
    return;
  }
  // Mittelbau (ab Stufe 2): 46 × 20 m, zwei hohe Geschosse, Risalit mit Portikus, Kuppel
  strip(K, AX - 36, 456, AX + 36, 504, PAVE);
  block(K, AX - 23, 458, AX + 23, 478, y, 2, C, { skipN: [AX, 9] });
  block(K, AX - 9, 455, AX + 9, 478, y, 2, C, { sides: 'n', roof: false });          // Risalit
  portico(K, AX, 455, y, 14, 11.4, 6, C);
  dome(K, AX, 468, y + 13.9, 6.5, C);
  if (L >= 3) {
    // Seitenflügel um den Ehrenhof (nach Norden), Verbindungsbauten
    block(K, AX - 35, 436, AX - 23, 478, y, 2, C, { sides: 'nwe' });
    block(K, AX + 23, 436, AX + 35, 478, y, 2, C, { sides: 'new' });
    // Ehrenhof: Pflaster, Mittelbrunnen, Gitter mit Tor zur Allee
    strip(K, AX - 23, 436, AX + 23, 458, PAVE);
    for (let k = -2; k <= 2; k++) K.box(AX + k * 9, y + 0.06, 447, 0.6, 0.03, 22, STONE);
    fountain(K, AX, 446, y + 0.06, 4.2, C);
    for (const s of [-1, 1]) { for (let x = 3; x < 22; x += 1.2) K.box(AX + s * x, y, 436, 0.12, 2.4, 0.12, 0x2a2a2a); K.box(AX + s * 12.5, y + 2.4, 436, 19, 0.15, 0.15, 0x2a2a2a); K.box(AX + s * 3, y, 436, 1.4, 3.6, 1.4, STONE); K.box(AX + s * 3, y + 3.6, 436, 1.0, 1.0, 1.0, 0xd8b04a); }
    // Parterre-Garten vor dem Ehrenhof: Buchsbaum-Ornamente, Kieswege, Brunnen, Zypressen
    strip(K, AX - 30, 402, AX + 30, 432, GRAVEL);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const cx = AX + sx * 15, cz = 417 + sz * 7;
      K.box(cx, y + 0.06, cz, 22, 0.1, 10, LAWN);
      K.box(cx, y + 0.06, cz - 4.6, 22, 0.8, 0.8, HEDGE); K.box(cx, y + 0.06, cz + 4.6, 22, 0.8, 0.8, HEDGE); K.box(cx - 10.6, y + 0.06, cz, 0.8, 0.8, 10, HEDGE); K.box(cx + 10.6, y + 0.06, cz, 0.8, 0.8, 10, HEDGE);
      K.box(cx, y + 0.06, cz, 12, 0.7, 0.7, HEDGE); K.box(cx, y + 0.06, cz, 0.7, 0.7, 7, HEDGE);
      for (const [dx, dz] of [[-6, -2.4], [6, -2.4], [-6, 2.4], [6, 2.4]]) K.box(cx + dx, y + 0.06, cz + dz, 1.4, 0.5, 1.4, 0xd85a7a);
      K.model(cx, cz, 0, (b) => M.oliveTree(b, cx + cz, 0.7), y);
    }
    fountain(K, AX, 417, y + 0.06, 3.4, C);
    for (let z = 404; z <= 430; z += 6.5) for (const s of [-1, 1]) cypress(K, AX + s * 29, z, y);
    // Poolterrasse hinter dem Palast
    pool(K, AX - 16, 484, AX + 16, 494, y, C);
    for (let k = 0; k < 8; k++) lounger(K, AX - 14 + k * 4, 497.5, y, 0);
    for (const s of [-1, 1]) umbrella(K, AX + s * 20, 489, y, 0xf2ece0);
  } else {
    for (const s of [-1, 1]) for (let z = 404; z < 444; z += 8) cypress(K, AX + s * 7, z, null);
    fountain(K, AX, 430, K.ground(AX, 430) + 0.06, 3.4, C);
  }
  if (L >= 4) {
    // Untere Poollandschaft am Südhang: drei Becken auf zwei Ebenen, Wasserfall aus der Terrassenmauer
    const yl = K.ground(AX, 516);
    K.box(AX, yl, 503.5, 50, y - yl + 0.5, 1.4, STONE);
    K.box(AX + 8, yl + 0.4, 504.4, 6, y - yl - 0.2, 0.3, C.pool, 'g');                                  // Wasserfall
    pool(K, AX - 20, 506, AX + 4, 518, yl, C); pool(K, AX + 6, 506, AX + 20, 514, yl, C); pool(K, AX + 8, 516, AX + 22, 524, yl - 0.4, C);
    for (let k = 0; k < 5; k++) lounger(K, AX - 18 + k * 4, 521, yl, 0);
    for (const x of [AX - 24, AX + 26]) palm(K, x, 512, null);
    // Poolhaus mit Pergola
    K.local(AX - 30, yl, 512, Math.PI / 2, (b) => { b.box(0, 0, 0, 10, 3.2, 6, C.fassade); b.box(0, 3.2, 0, 10.6, 0.4, 6.6, TRIM); b.box(0, 0.2, 3.02, 6, 2.4, 0.1, GLASS, 'g'); for (let x = -4.5; x <= 4.5; x += 1.5) b.box(x, 3.0, 5, 0.2, 0.2, 4, WOOD); for (const x of [-4.8, 4.8]) b.box(x, 0, 6.8, 0.3, 3, 0.3, WOOD); });
    // Gästevillen am Weststrand, verbunden durch einen Uferweg
    const villas = [[-86, 448], [-92, 470], [-88, 492], [-74, 510]];
    for (const [i, [x, z]] of villas.entries()) guestVilla(K, x, z, -Math.PI / 2, C, i);
    path(K, [[-70, 448], [-70, 470], [-36, 470], [AX - 35, 470]], 3, GRAVEL);
    path(K, [[-70, 470], [-70, 500]], 3, GRAVEL);
  }
  if (L >= 5) {
    // Yachthafen an der Ostküste: Kai, drei Stege, Hafenmeisterei, Yachten, Leuchtturm
    const piers = [418, 434, 450];
    for (const [i, z] of piers.entries()) {
      const sx = Math.max(shoreX(z, 110, 230), shoreX(z + 8, 110, 230)), len = 38;
      K.box(sx - 4, 0.6, z, 8, 0.6, 5, STONE);
      for (let x = sx; x < sx + len; x += 4) { K.box(x + 2, 1.0, z, 4.2, 0.25, 3, WOOD); for (const s of [-1, 1]) K.box(x + 2, -1.5, z + s * 1.3, 0.35, 2.5, 0.35, 0x7a5a3a); }
      K.model(sx + 22, z + 7.5, Math.PI / 2, (b) => yacht(b, i === 1 ? 96 : 72, i === 1, [0x1d2433, 0x2a4a7a, 0x6a2a2a][i]), 0.1);
      if (i === 0) { const lx = sx + len + 1; K.box(lx, 0.6, z, 3, 1.2, 3, STONE); K.box(lx, 1.8, z, 2.2, 7, 2.2, 0xf2f2ee); K.box(lx, 4.2, z, 2.3, 1.2, 2.3, 0xc0392b); K.box(lx, 8.8, z, 1.6, 1.4, 1.6, 0xfff2b0, 'e'); K.box(lx, 10.2, z, 2.0, 0.6, 2.0, 0xc0392b); }
    }
    { const sx = shoreX(434, 110, 230) - 14, yh = K.ground(sx, 442); K.local(sx, yh, 442, -Math.PI / 2, (b) => { b.box(0, 0, 0, 12, 3.4, 8, C.fassade); b.box(0, 3.4, 0, 12.6, 0.4, 8.6, TRIM); b.box(0, 3.8, 0, 6, 2.6, 5, C.fassade); b.box(0, 6.4, 0, 6.6, 0.4, 5.6, TRIM); b.box(0, 0.3, 4.05, 9, 2.6, 0.1, GLASS, 'g'); b.box(0, 4.2, 2.55, 5, 1.8, 0.1, GLASS, 'g'); b.box(3, 6.8, 0, 0.15, 3, 0.15, 0xd8d8d8); }); }
    path(K, [[AX + 35, 452], [shoreX(434, 110, 230) - 6, 452]], 4, GRAVEL);
    // Golfplatz im Süden: Spielbahnen mit hellem Gras, Grüns mit Fahnen, Bunker, Teich und Clubhaus
    const holes = [[-80, 528, -40, 518], [-30, 538, 20, 530], [40, 540, 90, 528], [100, 522, 140, 512]];
    for (const [i, [ax, az, bx, bz]] of holes.entries()) {
      const n = 10; for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (isWater(x, z)) continue; K.box(x, K.ground(x, z) + 0.04, z, 6, 0.05, 5, 0x8cc25a); }
      if (!isWater(bx, bz)) { const gy = K.ground(bx, bz); K.box(bx, gy + 0.05, bz, 7, 0.06, 7, 0x9ad26a); K.box(bx, gy + 0.05, bz, 7, 0.06, 7, 0x9ad26a, 'm', { yaw: Math.PI / 4 }); K.box(bx, gy, bz, 0.08, 2.6, 0.08, 0xf2f2ee); K.box(bx + 0.4, gy + 2.0, bz, 0.8, 0.5, 0.04, [0xc0392b, 0xe8c030, 0x2f6fd8, 0xf2f2ee][i]); }
      const mx = (ax + bx) / 2 + 4, mz = (az + bz) / 2 + 4; if (!isWater(mx, mz)) K.box(mx, K.ground(mx, mz) + 0.03, mz, 4, 0.06, 3, SAND);
    }
    if (!isWater(0, 522)) { const ty = K.ground(0, 522); K.box(0, ty + 0.02, 522, 10, 0.1, 6, 0x4aa8c8, 'g'); }
    { const cy = K.ground(-40, 506); K.local(-40, cy, 506, Math.PI, (b) => { b.box(0, -0.6, 0, 16, 1, 10, STONE); b.box(0, 0.4, 0, 14, 3.6, 8, C.fassade); for (let k = 0; k < 3; k++) b.box(0, 4.0 + k * 0.5, 0, 15 - k * 3, 0.5, 9 - k * 2.4, C.dach); b.box(0, 0.6, 4.05, 10, 2.6, 0.1, GLASS, 'g'); b.box(0, 0.4, 6, 14, 0.2, 4, WOOD); for (const x of [-6, -2, 2, 6]) { b.box(x, 0.6, 6.5, 0.7, 0.75, 0.7, 0xe8e2d0); } });
      for (let k = 0; k < 3; k++) K.local(-50 + k * 3, cy, 500, 0, (b) => { b.box(0, 0.3, 0, 1.3, 0.8, 2.2, 0xf2f2ee); b.box(0, 1.6, 0, 1.4, 0.1, 2.0, 0x2f7a52); for (const z of [-0.8, 0.8]) b.box(0.6, 0.6, z, 0.08, 1.0, 0.08, 0xd8d8d8); }); }
    path(K, [[-40, 500], [-40, 470]], 3, GRAVEL);
  }
  if (L >= 6) {
    // Eckpavillons mit kleinen Kuppeln an den Flügelenden
    for (const s of [-1, 1]) { const cx = AX + s * 29; block(K, cx - 7, 424, cx + 7, 438, y, 2, C, { roof: false }); dome(K, cx, 431, y + 13.9, 4.2, C); }
    // Orangerie östlich des Palasts: Glashalle mit weißen Rahmen und Zitrusbäumen in Kübeln
    { const oy = K.ground(88, 464);
      K.local(88, oy, 464, 0, (b) => { b.box(0, -0.8, 0, 34, 1.2, 12, STONE); b.box(0, 0.4, 0, 32, 5.6, 10, 0xb8d4d8, 'g'); for (let x = -16; x <= 16; x += 2.66) b.box(x, 0.4, 0, 0.3, 5.8, 10.2, TRIM); b.box(0, 6.0, 0, 32.4, 0.4, 10.4, TRIM); b.box(0, 6.4, 0, 30, 1.6, 7, 0xb8d4d8, 'g'); b.box(0, 8.0, 0, 30.4, 0.3, 7.4, TRIM); b.box(0, 0.4, -5.2, 4, 4.2, 0.4, TRIM); });
      for (let k = 0; k < 7; k++) { const x = 74 + k * 4.6; K.box(x, oy + 0.4, 456, 1.0, 0.8, 1.0, 0xb86a42); K.box(x, oy + 1.2, 456, 1.6, 1.6, 1.6, 0x4f8a3a); K.box(x + 0.3, oy + 2.0, 455.3, 0.3, 0.3, 0.3, 0xe8a030); } }
    path(K, [[AX + 35, 464], [70, 464]], 4, GRAVEL);
    // Sammlergarten mit exotischen Pflanzen auf Rundwegen, kleiner Glaskuppel und Teich
    { const gx = 92, gz = 488; path(K, [[70, gz], [114, gz]], 2.4, GRAVEL); path(K, [[gx, 476], [gx, 500]], 2.4, GRAVEL);
      const gy = K.ground(gx, gz); K.box(gx, gy, gz, 5, 0.6, 5, STONE); K.box(gx, gy + 0.6, gz, 4, 3.2, 4, 0xb8d4d8, 'g'); K.box(gx, gy + 3.8, gz, 2.6, 1.2, 2.6, 0xb8d4d8, 'g'); K.box(gx, gy + 5.0, gz, 1.2, 0.6, 1.2, TRIM);
      for (let k = 0; k < 18; k++) { const x = 72 + hash(k, 3) * 40, z = 476 + hash(k, 5) * 24; if (Math.abs(x - gx) < 3.5 || Math.abs(z - gz) < 3) continue; const r = hash(k, 7); K.model(x, z, r * 6, (b) => { if (r < 0.25) M.banana(b, r * 99); else if (r < 0.45) M.frangipani(b, r * 77); else if (r < 0.6) M.cactus(b, r * 55); else if (r < 0.75) M.agave(b, r * 33); else M.flowerShrub(b, r * 11); }); } }
    // Helikopterlandeplatz und Autogalerie
    { const hx = 140, hz = 486, hy = K.ground(hx, hz); K.box(hx, hy, hz, 18, 0.5, 18, 0x4a4f58); K.box(hx, hy + 0.5, hz, 15, 0.04, 15, 0xf2f2ee); K.box(hx, hy + 0.52, hz, 13.4, 0.04, 13.4, 0x4a4f58); for (const dx of [-2.2, 2.2]) K.box(hx + dx, hy + 0.56, hz, 1.0, 0.04, 7, 0xf2f2ee); K.box(hx, hy + 0.56, hz, 4.4, 0.04, 1.0, 0xf2f2ee);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; K.box(hx + Math.cos(a) * 8.4, hy + 0.5, hz + Math.sin(a) * 8.4, 0.4, 0.3, 0.4, 0xffd24a, 'e'); }
      K.model(hx, hz, 0.6, (b) => M.helicopter(b), hy + 0.55); }
    { const ax = 132, az = 462, ay = K.ground(ax, az);
      K.local(ax, ay, az, 0, (b) => { b.box(0, -0.8, 0, 26, 1.2, 12, STONE); b.box(0, 0.4, 0, 24, 0.2, 10, 0xe8e4dc); b.box(0, 0.6, -4.9, 24, 4.2, 0.2, GLASS, 'g'); b.box(0, 0.6, 4.9, 24, 4.2, 0.4, C.fassade); for (const x of [-12, 12]) b.box(x, 0.6, 0, 0.4, 4.2, 10, C.fassade); b.box(0, 4.8, 0, 25, 0.5, 11, TRIM); for (let x = -11; x <= 11; x += 5.5) b.box(x, 0.6, -4.9, 0.3, 4.2, 0.4, TRIM); });
      for (let k = 0; k < 5; k++) K.model(ax - 9 + k * 4.5, az + 1, Math.PI, (b) => M.sportsCar(b, [0xc0392b, 0xe8c030, 0x1a1a1a, 0x2f6fd8, 0xf2f2ee][k]), ay + 0.6); }
    path(K, [[114, 474], [140, 474], [140, 476]], 3, GRAVEL);
  }
}

/** Bewegung: ab Stufe 5 kreuzt eine Yacht um die Insel */
export function luxusDynamic(L, mats, group) {
  if (L < 5) return null;
  const b = new VB(); b.at(0, 0, 0, 0); yacht(b, 72, false, 0x2a4a7a);
  const boat = b.build(mats); group.add(boat);
  return { group, tick(t) {
    const a = t * 0.02, cx = 40 + O.x, cz = 470 + O.z, rx = 190, rz = 112;
    const x = cx + Math.cos(a) * rx, z = cz + Math.sin(a) * rz;
    boat.position.set(x, 0.1 + Math.sin(t * 1.3) * 0.08, z); boat.rotation.y = Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz);
  } };
}
