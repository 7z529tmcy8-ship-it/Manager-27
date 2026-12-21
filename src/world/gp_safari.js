// Safari-Reservat (Terra Grande, Großprojekt 2): weite Savanne mit zwei Wasserstellen, Lodge am Hügel über dem
// Wasserloch, Rundhütten auf Stelzen mit Holzstegen, Beobachtungshütte, Löwenfelsen, Ballonplatz.
// Natürliche Materialien: Riedgras-Dächer, dunkles Holz, Bruchstein, Zeltleinwand.
import { VB } from './voxel.js';
import * as M from './models.js';
import { heightAt } from './map.js';
import { TERRA_OFF } from './terra.js';
import { giraffe, zebra, elephant } from './terralife.js';
import { hash, strip, track, oct, cone, post } from './gp_kit.js';

const O = TERRA_OFF;
const THATCH = 0xb8975a, THATCH2 = 0xa48448, WOOD = 0x6e4e32, WOOD2 = 0x8a6a44, STONE = 0xa89880, CANVAS = 0xe6dcc2, DIRT = 0xc8a878, MUD = 0x8a6a48, WATER = 0x4a9ab0, REED = 0x8a9a4a;
// Wasserstellen (Plan): eingeebnet in GP_FLATS
export const WH1 = { x: -495, z: 4, rx: 11, rz: 7, y: 2 }, WH2 = { x: -490, z: -120, rx: 16, rz: 9, y: 2 };
const GATE = [-440, 20], LODGE = [-498, 34];

function waterhole(K, W) {
  // Organischer Umriss: Zellen in einer verrauschten Ellipse, außen ein Schlammrand
  for (let x = -W.rx - 4; x <= W.rx + 4; x += 1.5) for (let z = -W.rz - 4; z <= W.rz + 4; z += 1.5) {
    const a = Math.atan2(z / W.rz, x / W.rx), n = 1 + 0.16 * Math.sin(a * 3 + W.x) + 0.08 * Math.sin(a * 7 + W.z), e = Math.hypot(x / W.rx, z / W.rz) / n;
    if (e < 1) K.box(W.x + x, W.y + 0.04, W.z + z, 1.5, 0.06, 1.5, WATER, 'g');
    else if (e < 1.3) K.box(W.x + x, W.y + 0.02, W.z + z, 1.5, 0.06, 1.5, e < 1.15 ? MUD : 0xa88a5e);
  }
  for (let k = 0; k < 16; k++) { const a = hash(k, W.x) * 6.28, r = 1.02 + hash(W.z, k) * 0.12, x = W.x + Math.cos(a) * W.rx * r, z = W.z + Math.sin(a) * W.rz * r; K.box(x, W.y, z, 0.5, 1.1 + hash(k) * 0.8, 0.5, REED); K.box(x + 0.4, W.y, z + 0.3, 0.3, 0.9, 0.3, REED); }
}
function tent(K, x, z, rot) {
  const y = K.ground(x, z);
  K.local(x, y, z, rot, (b) => { b.box(0, 0, 0, 4.4, 0.3, 5.4, WOOD2); for (let k = 0; k < 4; k++) b.box(0, 0.3 + k * 0.55, 0, 3.8 - k * 0.95, 0.55, 4.6, CANVAS); b.box(0, 2.5, 0, 0.15, 0.15, 5.4, WOOD); b.box(0, 0.3, 2.31, 1.0, 1.6, 0.05, 0x5a4a32); b.box(0, 0.3, 3.6, 4.0, 0.1, 2.6, WOOD2); b.box(0, 2.3, 3.6, 4.4, 0.1, 2.8, THATCH2); for (const s of [-1.9, 1.9]) b.box(s, 0.3, 4.8, 0.12, 2.0, 0.12, WOOD); });
}
function rondavel(K, x, z, deck, r = 3) {
  for (const [dx, dz] of [[-r, -r], [r, -r], [-r, r], [r, r], [0, 0]]) post(K, x + dx * 0.7, z + dz * 0.7, deck, 0.35, WOOD);
  K.box(x, deck, z, r * 2.6, 0.3, r * 2.6, WOOD2);
  oct(K, x, deck + 0.3, z, r, 2.8, 0xd8c8a4); K.box(x, deck + 0.3, z + r * 0.83, 1.0, 2.1, 0.12, 0x4a3422);
  for (const a of [0.6, 2.2, 3.8, 5.2]) K.box(x + Math.cos(a) * r * 0.85, deck + 1.3, z + Math.sin(a) * r * 0.85, 0.8, 0.9, 0.8, 0x2a3440, 'g', { yaw: -a });
  cone(K, x, deck + 3.0, z, r + 1.0, 3.2, THATCH, 6); K.box(x, deck + 6.1, z, 0.2, 0.6, 0.2, WOOD);
}
/** Lodge-Haupthaus: Bruchstein-Sockel am Hang, Holzhalle mit großem Walmdach aus Ried, Aussichtsdeck nach Süden */
function lodge(K, L) {
  const [x, z] = LODGE, y = Math.max(K.ground(x, z), K.ground(x, z + 6)) + 0.6;
  K.box(x, y - 3, z, 22, 3.2, 12, STONE);
  K.box(x, y + 0.2, z, 20, 3.6, 10, WOOD2); K.box(x, y + 0.6, z + 5.02, 16, 2.6, 0.1, 0x2a3440, 'g');
  for (let k = 0; k < 5; k++) K.box(x, y + 3.8 + k * 0.8, z, 24 - k * 3.6, 0.8, 14 - k * 2.4, k % 2 ? THATCH2 : THATCH);
  K.box(x, y + 7.8, z, 6, 0.4, 2.4, THATCH2);
  // Aussichtsdeck auf Stelzen
  K.box(x, y + 0.1, z + 10, 20, 0.3, 9, WOOD2); for (let dx = -9; dx <= 9; dx += 4.5) for (const dz of [6.2, 14]) post(K, x + dx, z + dz, y + 0.1, 0.4, WOOD);
  K.box(x, y + 0.4, z + 14.4, 20, 1.0, 0.12, WOOD); K.box(x - 10, y + 0.4, z + 10, 0.12, 1.0, 9, WOOD); K.box(x + 10, y + 0.4, z + 10, 0.12, 1.0, 9, WOOD);
  for (let k = 0; k < 4; k++) { K.box(x - 6 + k * 4, y + 0.4, z + 10.5, 1.2, 0.75, 1.2, WOOD); K.box(x - 6 + k * 4, y + 1.15, z + 10.5, 1.4, 0.08, 1.4, 0xe8dcc0); }
  K.box(x + 13, y - 3, z - 2, 4, 3.2 + 4, 4, STONE); K.box(x + 13, y + 4.2, z - 2, 2.4, 1.2, 2.4, STONE);     // Kamin aus Bruchstein
  return y;
}
function jeep(b) {   // offenes Safari-Fahrzeug (Meter, Nase +z)
  b.box(0, 0.5, 0, 1.9, 0.8, 4.2, 0x5a6a3a); b.box(0, 1.3, 1.4, 1.8, 0.5, 1.1, 0x5a6a3a); b.box(0, 1.3, 1.95, 1.7, 0.7, 0.08, 0x2a3440, 'g');
  for (const z of [-0.6, -1.6]) b.box(0, 1.3, z, 1.7, 0.6, 0.6, 0x8a6a44);
  for (const [x, z] of [[-0.8, -1.9], [0.8, -1.9], [-0.8, 1.9], [0.8, 1.9]]) b.box(x, 2.0, z, 0.08, 0.9, 0.08, 0x2a2a2a); b.box(0, 2.9, 0, 2.0, 0.08, 4.0, 0xd8c8a0);
  for (const [x, z] of [[-0.95, 1.3], [0.95, 1.3], [-0.95, -1.3], [0.95, -1.3]]) b.box(x, 0, z, 0.35, 0.8, 0.8, 0x1a1a1a);
  b.box(0, 0.5, -2.2, 0.8, 0.8, 0.3, 0x1a1a1a);
}
export const JEEP_ROUTE = [[-445, 20], [-470, 14], [-480, 4], [-482, -40], [-470, -100], [-472, -130], [-500, -140], [-520, -100], [-520, -70], [-505, -42], [-500, -10], [-470, 14], [-445, 20]];

export function buildSafari(K, L) {
  // Tor mit Riedgras-Dach an der Zufahrt, Piste zum Camp
  { const [x, z] = GATE, y = K.ground(x, z); for (const s of [-1, 1]) { K.box(x, y, z + s * 4, 0.8, 5, 0.8, WOOD); K.box(x, y, z + s * 4, 1.4, 1.2, 1.4, STONE); } K.box(x, y + 5, z, 1.2, 0.6, 10, WOOD); for (let k = 0; k < 3; k++) K.box(x, y + 5.6 + k * 0.5, z, 3 - k * 0.9, 0.5, 11 - k, THATCH); K.box(x - 0.7, y + 3.6, z, 0.1, 1.0, 5, 0xe8dcc0); }
  track(K, [[-436, 20], [-470, 14], [-480, 4]], 4, DIRT);
  // Stufe 1: Wildhüter-Camp mit Zelten und Feuerstelle am ersten Wasserloch
  waterhole(K, WH1);
  const camp = [[-470, -4], [-462, 4], [-476, 6]];
  for (const [i, [x, z]] of camp.entries()) tent(K, x, z, Math.atan2(-468 - x, 2 - z) + Math.PI + i * 0.1);
  { const y = K.ground(-468, 2); oct(K, -468, y, 2, 1.2, 0.35, STONE); K.box(-468, y + 0.35, 2, 0.9, 0.4, 0.9, 0x3a2a1a); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; K.box(-468 + Math.cos(a) * 3, y, 2 + Math.sin(a) * 3, 1.8, 0.45, 0.5, WOOD2, 'm', { yaw: -a }); } }
  for (const [x, z, f] of [[-502, -6, zebra], [-506, 0, zebra], [-484, 10, giraffe], [-500, 13, zebra]]) K.local(x, K.ground(x, z), z, hash(x, z) * 6, f);
  for (const [x, z] of [[-455, -12], [-512, 12], [-478, -18]]) K.model(x, z, hash(x, z) * 6, (b) => M.rainTree(b, 26 + Math.floor(hash(z, x) * 8), Math.floor(hash(x) * 99)));
  if (L >= 2) { const y = lodge(K, L); track(K, [[-480, 4], [-486, 18], [-498, 24]], 3, DIRT);
    for (const [x, z] of [[-515, 34], [-482, 30]]) K.model(x, z, hash(x, z) * 6, (b) => M.rainTree(b, 30, Math.floor(hash(x) * 99))); }
  if (L >= 3) {
    // Rundhütten auf Stelzen am Hang, durch Holzstege mit der Lodge verbunden
    const huts = [[-524, 26], [-530, 40], [-474, 26], [-468, 40], [-520, 52], [-476, 52]];
    for (const [x, z] of huts) { const d = Math.max(K.ground(x, z), K.ground(x, z + 3)) + 1.6; rondavel(K, x, z, d); }
    for (const [ax, az, bx, bz] of [[-509, 34, -524, 26], [-524, 26, -530, 40], [-530, 40, -520, 52], [-487, 34, -474, 26], [-474, 26, -468, 40], [-468, 40, -476, 52]]) {
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2), yaw = Math.atan2(bx - ax, bz - az);
      for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, dy = Math.max(K.ground(x, z) + 1.2, (K.ground(ax, az) + K.ground(bx, bz)) / 2 + 1.4); K.box(x, dy, z, 1.6, 0.2, 2.2, WOOD2, 'm', { yaw }); if (k % 2 === 0) post(K, x, z, dy, 0.25, WOOD); }
    }
    for (const [x, z, f] of [[-460, -30, elephant], [-466, -36, elephant], [-516, -14, giraffe], [-522, -8, giraffe]]) K.local(x, K.ground(x, z), z, hash(x, z) * 6, f);
  }
  if (L >= 4) {
    // Großes Wasserloch mit Schilf und Beobachtungshütte
    waterhole(K, WH2);
    track(K, [[-482, 4], [-482, -40], [-470, -100], [-472, -130], [-500, -140], [-520, -100], [-520, -70], [-505, -42], [-500, -10], [-480, 4]], 3.4, DIRT);
    { const x = -466, z = -118, d = K.ground(x, z) + 2.4; for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) post(K, x + dx, z + dz, d, 0.35, WOOD); K.box(x, d, z, 6, 0.25, 6, WOOD2); K.box(x, d + 0.25, z, 5.4, 2.4, 5.4, WOOD2); K.box(x - 2.72, d + 1.2, z, 0.1, 0.8, 4, 0x1a1a1a); for (let k = 0; k < 3; k++) K.box(x, d + 2.65 + k * 0.45, z, 6.6 - k * 2, 0.45, 6.6 - k * 2, THATCH); for (let k = 0; k < 8; k++) K.box(x + 3.2, d - 0.2 * k, z + 3 + k * 0.7, 1.2, 0.15, 0.7, WOOD); }
    for (const [x, z, f] of [[-512, -126, zebra], [-516, -120, zebra], [-470, -132, giraffe], [-505, -106, elephant]]) K.local(x, K.ground(x, z), z, hash(x, z) * 6, f);
    for (const [x, z] of [[-525, -135], [-460, -100], [-530, -112]]) K.model(x, z, hash(x, z) * 6, (b) => M.rainTree(b, 28, Math.floor(hash(z) * 99)));
  }
  if (L >= 5) {
    // Infinity-Pool vor der Lodge, Restaurant-Pavillon, Löwenfelsen, Ballonplatz
    const [x, z] = LODGE, y = K.ground(x, z) + 0.6;
    K.box(x + 16, y - 2.6, z + 8, 14, 2.8, 8, STONE); K.box(x + 16, y + 0.2, z + 8, 12, 0.08, 6, 0x4ab0b8, 'g'); K.box(x + 16, y - 2.6, z + 12.05, 12, 2.8, 0.1, 0x4ab0b8, 'g');
    for (let k = 0; k < 3; k++) K.local(x + 12 + k * 3, y + 0.2, z + 3, 0, (b) => { b.box(0, 0, 0, 0.7, 0.35, 1.9, 0xe8dcc0); });
    { const px = -520, pz = 20, py = K.ground(px, pz) + 0.3; K.box(px, py - 0.3, pz, 12, 0.6, 10, STONE); for (const [dx, dz] of [[-5, -4], [5, -4], [-5, 4], [5, 4]]) K.box(px + dx, py + 0.3, pz + dz, 0.5, 3.4, 0.5, WOOD); for (let k = 0; k < 4; k++) K.box(px, py + 3.7 + k * 0.6, pz, 13 - k * 3, 0.6, 11 - k * 2.6, k % 2 ? THATCH2 : THATCH); for (let k = 0; k < 4; k++) { K.box(px - 3 + (k % 2) * 6, py + 0.3, pz - 1.5 + Math.floor(k / 2) * 3, 1.4, 0.75, 1.4, WOOD2); } }
    // Löwenfelsen (Kopje) mit Rudel
    { const rx = -507, rz = -57; for (let k = 0; k < 7; k++) { const a = k * 0.9, r = 3 + hash(k, 2) * 4; K.model(rx + Math.cos(a) * r, rz + Math.sin(a) * r, a, (b) => M.rock(b, k * 13 + 5)); }
      const ly = K.ground(rx, rz) + 1.6; K.box(rx, ly - 1.6, rz, 6, 1.8, 5, 0x9a8a72); K.box(rx + 1, ly + 0.2, rz, 4, 1.2, 3.4, 0x9a8a72);
      for (const [dx, dz, yaw] of [[0, 0, 0.4], [2, -1, 2.1], [-1.5, 1.2, -1]]) K.local(rx + dx, ly + 1.4, rz + dz, yaw, (b) => { b.box(0, 0, 0, 0.8, 0.7, 1.8, 0xc89a58); b.box(0, 0.3, 1.0, 0.8, 0.8, 0.7, 0xc89a58); b.box(0, 0.3, 0.85, 1.1, 1.0, 0.5, 0x8a5a28); b.box(0, 0, -1.1, 0.12, 0.12, 0.8, 0xc89a58); }); }
    // Ballonplatz
    { const bx = -458, bz = -40, by = K.ground(bx, bz); K.box(bx, by, bz, 14, 0.08, 14, 0xc8b880); K.box(bx + 5, by, bz - 5, 2.4, 1.2, 1.6, 0x8a6a44); K.box(bx - 5, by, bz + 5, 3, 2.4, 2, 0xe6dcc2); }
  }
}

/** Bewegung: Safari-Jeeps auf der Pistenrunde (ab Stufe 4), Flusspferde im großen Wasserloch, Heißluftballon (Stufe 5) */
export function safariDynamic(L, mats, group) {
  const ticks = [];
  const mk = (draw) => { const b = new VB(); b.at(0, 0, 0, 0, 1); draw(b); const g = b.build(mats); group.add(g); return g; };
  if (L >= 4) {
    const R = JEEP_ROUTE.map(([x, z]) => [x + O.x, z + O.z]), seg = []; let tot = 0;
    for (let i = 0; i < R.length - 1; i++) { const l = Math.hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]); seg.push(l); tot += l; }
    const jeeps = [0, 0.5].map((o) => ({ g: mk(jeep), o }));
    ticks.push((t) => { for (const J of jeeps) { let d = ((t * 5 / tot + J.o) % 1) * tot, i = 0; while (d > seg[i]) { d -= seg[i]; i++; } const [ax, az] = R[i], [bx, bz] = R[i + 1], u = d / seg[i], x = ax + (bx - ax) * u, z = az + (bz - az) * u; J.g.position.set(x, heightAt(x, z) + 0.07, z); J.g.rotation.y = Math.atan2(bx - ax, bz - az); } });
    const hippos = [0, 1, 2].map((i) => ({ g: mk((b) => { b.box(0, 0, 0, 1.4, 0.9, 2.6, 0x6a5a5a); b.box(0, 0.2, 1.5, 1.1, 0.7, 0.8, 0x7a6a6a); for (const s of [-0.35, 0.35]) b.box(s, 0.8, 1.6, 0.2, 0.2, 0.2, 0x5a4a4a); }), i }));
    ticks.push((t) => { for (const H of hippos) { const a = t * 0.05 + H.i * 2.1; H.g.position.set(WH2.x + O.x + Math.cos(a) * WH2.rx * 0.5, WH2.y - 0.45 + Math.sin(t * 0.8 + H.i) * 0.12, WH2.z + O.z + Math.sin(a) * WH2.rz * 0.5); H.g.rotation.y = -a; } });
  }
  if (L >= 5) {
    const balloon = mk((b) => { for (let k = 0; k < 8; k++) { const r = 4.2 * Math.sin((k + 1) / 9 * Math.PI) + 0.4; b.box(0, 4 + k * 1.1, 0, r * 1.66, 1.12, r * 1.66, k % 2 ? 0xd8642a : 0xe8c040); b.box(0, 4 + k * 1.1, 0, r * 1.66, 1.12, r * 1.66, k % 2 ? 0xe8c040 : 0xd8642a, 'm', { yaw: Math.PI / 4 }); } b.box(0, 0, 0, 1.4, 1.1, 1.4, 0x8a6a44); for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) b.box(x, 1.1, z, 0.05, 3.2, 0.05, 0x2a2a2a); });
    const bx = -458 + O.x, bz = -40 + O.z;
    ticks.push((t) => { const c = (t * 0.01) % 1, up = Math.sin(c * Math.PI); balloon.position.set(bx - up * 60 + Math.sin(t * 0.1) * 4, heightAt(bx, bz) + up * 70, bz + up * 25); });
  }
  if (!ticks.length) return null;
  return { group, tick(t) { for (const f of ticks) f(t); } };
}
