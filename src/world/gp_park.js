// Freizeitpark (Terra Grande, Großprojekt 3): Eingangsplatz, Hauptallee, zentraler Platz mit Karussell,
// Riesenrad am See, Westernstadt mit Wildwasserbahn, Holzachterbahn, Tempel-Themenbereich mit Freifallturm.
// Fahrgeschäfte in unterschiedlichen Größen, verbunden durch Wege und belebte Plätze.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import * as M from './models.js';
import { heightAt } from './map.js';
import { TERRA_OFF } from './terra.js';
import { hash, strip, oct, cone } from './gp_kit.js';

const O = TERRA_OFF;
const PAVE = 0xd8c8a8, PAVE2 = 0xc8b48e, WHITE = 0xf2ece0, RED = 0xc0392b, BLUE = 0x2f5fa8, YEL = 0xe8b830, GREEN = 0x2f7a52, WOOD = 0x8a6a44, WOOD2 = 0x6e4e32, WATER = 0x4aa8c8, STONE = 0xb8a888;
const CX = -330, Y0 = 2.5;
// Platzierung (Plan)
const PLAZA = [-330, 118], WHEEL = { x: -292, z: 112, r: 19 }, LAKE = { x: -290, z: 134, rx: 16, rz: 11 }, CAROUSEL = [-330, 118];
const COASTER = [[-350, 150], [-320, 146], [-294, 152], [-282, 168], [-296, 184], [-326, 186], [-352, 182], [-362, 166]];
const COASTER_H = [3, 6, 16, 9, 13, 5, 10, 4];
const TOWER = [-372, 178];

function people(K, x0, z0, x1, z1, n, seed) {
  const SH = [0xc0392b, 0x2f5fa8, 0xe8b830, 0x2f7a52, 0xf2f2ee, 0xd86a9a, 0x7a4aa8];
  for (let k = 0; k < n; k++) { const x = x0 + hash(seed, k) * (x1 - x0), z = z0 + hash(k, seed) * (z1 - z0), y = K.ground(x, z) + 0.12; K.box(x, y, z, 0.4, 0.8, 0.3, 0x2a3a5a); K.box(x, y + 0.8, z, 0.5, 0.7, 0.32, SH[(k + seed) % SH.length]); K.box(x, y + 1.5, z, 0.3, 0.3, 0.3, 0xd8a880); }
}
function kiosk(K, x, z, rot, c) { K.local(x, K.ground(x, z) + 0.12, z, rot, (b) => { b.box(0, 0, 0, 3, 2.6, 2.4, WHITE); b.box(0, 0.9, 1.21, 2.4, 1.1, 0.05, 0x2a3440, 'g'); b.box(0, 2.0, 1.7, 3.4, 0.1, 1.2, c, 'm', { tilt: -0.3 }); b.box(0, 2.6, 0, 3.2, 0.3, 2.6, c); b.box(0, 2.9, 0.9, 2.2, 0.7, 0.1, WHITE); }); }
function tree(K, x, z) { K.model(x, z, hash(x, z) * 6, (b) => (hash(z, x) < 0.5 ? M.rainTree(b, 22, Math.floor(hash(x) * 99)) : M.broadLeaf(b, hash(x, z) * 99))); }
function water(K, W) {
  for (let x = -W.rx - 3; x <= W.rx + 3; x += 1.5) for (let z = -W.rz - 3; z <= W.rz + 3; z += 1.5) {
    const a = Math.atan2(z / W.rz, x / W.rx), n = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5), e = Math.hypot(x / W.rx, z / W.rz) / n;
    if (e < 1) K.box(W.x + x, Y0 + 0.05, W.z + z, 1.5, 0.06, 1.5, WATER, 'g'); else if (e < 1.18) K.box(W.x + x, Y0 + 0.05, W.z + z, 1.5, 0.35, 1.5, STONE);
  }
}
/** Punkte der Achterbahn (geschlossene Kurve, Catmull-Rom), Höhe über dem Gelände */
export function coasterPath(n = 220) {
  const P = COASTER, H = COASTER_H, out = [];
  for (let i = 0; i < n; i++) {
    const t = i / n * P.length, k = Math.floor(t), u = t - k, p = (j) => P[(k + j + P.length) % P.length], h = (j) => H[(k + j + H.length) % H.length];
    const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
    out.push([cr(p(-1)[0], p(0)[0], p(1)[0], p(2)[0]), cr(p(-1)[1], p(0)[1], p(1)[1], p(2)[1]), Y0 + Math.max(1.5, cr(h(-1), h(0), h(1), h(2)))]);
  }
  return out;
}

export function buildPark(K, L) {
  // Eingang: Torgebäude mit Bögen und Kassen, Eingangsplatz, Hauptallee zum zentralen Platz
  strip(K, CX - 14, 72, CX + 14, 88, PAVE); strip(K, CX - 5, 88, CX + 5, 108, PAVE);
  K.local(CX, Y0, 84, 0, (b) => {
    b.box(0, 0, 0, 26, 0.2, 6, PAVE2);
    for (const s of [-1, 1]) { b.box(s * 9, 0.2, 0, 8, 6.5, 5, YEL); b.box(s * 9, 6.7, 0, 8.6, 0.5, 5.6, WHITE); for (let k = 0; k < 3; k++) b.box(s * 9, 7.2 + k * 0.6, 0, 7.6 - k * 2.2, 0.6, 4.8 - k * 1.2, RED); b.box(s * 9, 0.4, -2.55, 5, 1.4, 0.1, 0x2a3440, 'g'); }
    b.box(0, 0.2, 0, 10, 0.6, 5, WHITE); b.box(0, 6.0, 0, 10.4, 2.2, 5.2, RED); b.box(0, 8.2, 0, 10.8, 0.4, 5.6, WHITE); b.box(0, 6.6, -2.65, 8, 1.2, 0.1, YEL);
    for (const s of [-4.8, 4.8]) b.box(s, 0.2, 0, 0.6, 5.8, 0.6, WHITE);
  });
  for (let z = 92; z < 108; z += 5) for (const s of [-1, 1]) tree(K, CX + s * 7, z);
  // Zentraler Platz mit Brunnen und Karussell (Stufe 1)
  { const [x, z] = PLAZA; strip(K, x - 18, z - 12, x + 18, z + 14, PAVE); for (let k = -2; k <= 2; k++) K.box(x + k * 7, Y0 + 0.08, z + 1, 0.5, 0.03, 26, PAVE2);
    oct(K, x, Y0 + 0.06, z, 8, 0.5, STONE); K.box(x, Y0 + 0.56, z, 0.1, 0.1, 0.1, STONE); }
  { const [x, z] = CAROUSEL; oct(K, x, Y0 + 0.5, z, 6.4, 0.6, WHITE); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; K.box(x + Math.cos(a) * 6, Y0 + 1.1, z + Math.sin(a) * 6, 0.25, 3.2, 0.25, YEL); } K.box(x, Y0 + 1.1, z, 1.6, 3.6, 1.6, RED); cone(K, x, Y0 + 4.3, z, 7.2, 2.8, RED, 5); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.39; K.box(x + Math.cos(a) * 6.6, Y0 + 4.0, z + Math.sin(a) * 6.6, 1.4, 0.5, 0.2, k % 2 ? WHITE : YEL, 'm', { yaw: -a }); } K.box(x, Y0 + 7.1, z, 0.2, 1.2, 0.2, YEL); }
  for (const [x, z, r, c] of [[-346, 108, 0, RED], [-314, 108, 0, BLUE], [-348, 128, Math.PI, GREEN], [-312, 128, Math.PI, YEL]]) kiosk(K, x, z, r, c);
  for (const [x, z] of [[-347, 117], [-313, 117], [-340, 130], [-320, 130]]) tree(K, x, z);
  people(K, CX - 14, 90, CX + 14, 130, 46, 1);
  if (L >= 2) {
    // Riesenrad am See (Stützen statisch, Rad dreht sich)
    water(K, LAKE);
    strip(K, -312, 104, -272, 120, PAVE); strip(K, -315, 112, -312, 120, PAVE);
    const { x, z, r } = WHEEL, hub = Y0 + r + 3;
    for (const s of [-1, 1]) for (const d of [-1, 1]) K.box(x + d * 5.2, Y0, z + s * 2.6, 0.8, 0.8, 0.8, STONE);
    for (const s of [-1, 1]) for (const d of [-1, 1]) { const len = Math.hypot(5.2, hub - Y0), th = Math.atan2(5.2, hub - Y0); K.box(x + d * 5.2, Y0 + 0.4, z + s * 2.6, 0.7, len, 0.7, WHITE, 'm', { tilt: -d * th, yaw: Math.PI / 2 }); }
    K.box(x, hub - 0.5, z, 1.2, 1.2, 6, 0x8a8a8a);
    K.box(x, Y0, z - 7, 8, 1.0, 4, WHITE); K.box(x, Y0 + 1, z - 7, 8, 0.2, 4, RED);   // Einstiegsplattform
    people(K, -310, 104, -280, 112, 16, 2);
  }
  if (L >= 3) {
    // Westernstadt: Holzfassaden an einer Hauptstraße, Wasserturm, Wildwasserbahn
    strip(K, -382, 96, -350, 144, 0xc8a878);
    const facades = [0x8a5a3a, 0xa8784a, 0x6e5a42, 0xb88a5a, 0x7a4a2a, 0x9a6a3a];
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) {
      const z = 100 + k * 7, x = -366 + s * 9, h = 5 + hash(k, s) * 3, c = facades[(k + (s > 0 ? 3 : 0)) % 6];
      K.local(x, Y0, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, (b) => { b.box(0, 0, 0, 6.4, h, 7, c); b.box(0, h, 3.2, 6.4, 2, 0.4, c); b.box(0, 0, 4.2, 6.4, 0.3, 2, WOOD); for (const xx of [-3, 3]) b.box(xx, 0.3, 5.1, 0.2, 3, 0.2, WOOD2); b.box(0, 3.3, 4.6, 6.6, 0.15, 2.4, WOOD2); b.box(-1.5, 0.3, 3.52, 1.2, 2.2, 0.05, 0x3a2a1a); b.box(1.5, 1.0, 3.52, 1.4, 1.2, 0.05, 0x2a3440, 'g'); b.box(1.5, h - 1.5, 3.52, 1.0, 1.0, 0.05, 0x2a3440, 'g'); b.box(0, h + 0.5, 3.45, 4, 0.8, 0.06, 0xe8d8a8); });
    }
    { const x = -372, z = 150, y = Y0; for (const [dx, dz] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) K.box(x + dx, y, z + dz, 0.4, 9, 0.4, WOOD2); oct(K, x, y + 9, z, 3.0, 3.4, WOOD); cone(K, x, y + 12.4, z, 3.4, 1.8, WOOD2, 3); }
    // Wildwasserbahn: Rinne mit Rampe und Becken
    { const pts = [[-384, 100], [-384, 140], [-378, 146], [-358, 146]]; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, hh = i === 0 ? 1 + (k / n) * 9 : i === 1 ? 10 : 10 - (k / n) * 9.5; K.box(x, Y0 + hh - 0.4, z, 2.6, 0.4, 2.2, WOOD); K.box(x, Y0 + hh, z, 2.0, 0.12, 2.2, WATER, 'g'); if (hh > 1.5 && k % 2 === 0) K.box(x, Y0, z, 0.4, hh - 0.4, 0.4, WOOD2); } } water(K, { x: -358, z: 152, rx: 6, rz: 4 }); }
    people(K, -372, 98, -360, 142, 18, 3);
  }
  if (L >= 4) {
    // Holzachterbahn: Fachwerk-Stützen, Schienen, Station
    const P = coasterPath(220);
    for (let i = 0; i < P.length; i++) {
      const [x, z, y] = P[i], [nx, nz, ny] = P[(i + 1) % P.length], yaw = Math.atan2(nx - x, nz - z), seg = Math.hypot(nx - x, nz - z), tilt = -Math.atan2(ny - y, seg);
      K.box(x, y, z, 2.2, 0.25, seg + 0.1, WOOD2, 'm', { yaw, tilt }); for (const s of [-0.75, 0.75]) K.box(x + Math.cos(yaw) * s, y + 0.25, z - Math.sin(yaw) * s, 0.18, 0.18, seg + 0.1, 0x9a9a9a, 'm', { yaw, tilt });
      if (i % 3 === 0) { const g = heightAt(x + O.x, z + O.z); if (y - g > 1) { for (const s of [-0.9, 0.9]) K.box(x + Math.cos(yaw) * s, g, z - Math.sin(yaw) * s, 0.3, y - g, 0.3, 0xd8c8a0); for (let hh = g + 2.5; hh < y - 0.5; hh += 2.5) K.box(x, hh, z, 2.0, 0.2, 0.2, 0xd8c8a0, 'm', { yaw }); } }
    }
    { const [x, z] = COASTER[0]; K.local(x - 2, Y0, z + 4, 0, (b) => { b.box(0, 0, 0, 14, 0.8, 6, WOOD); b.box(0, 0.8, -2.8, 14, 3, 0.3, WOOD2); for (const xx of [-6.8, 0, 6.8]) b.box(xx, 0.8, 2.6, 0.3, 3.4, 0.3, WOOD2); b.box(0, 4.2, 0, 15, 0.3, 7, RED); }); }
    people(K, -350, 132, -300, 144, 18, 4);
    strip(K, -340, 130, -318, 146, PAVE);
  }
  if (L >= 5) {
    // Tempel-Themenbereich: Stufentempel aus Stein mit Lianen, Bootsfahrt, Freifallturm, Festplatz
    strip(K, -382, 150, -356, 186, 0xb8a078);
    { const [x, z] = [-372, 166]; for (let k = 0; k < 5; k++) K.box(x, Y0 + k * 1.8, z, 14 - k * 2.4, 1.8, 12 - k * 2.2, k % 2 ? 0x9a9078 : 0xaaa088); K.box(x, Y0 + 9, z, 3.2, 3, 3, 0x8a8068); K.box(x, Y0, z + 6.2, 3, 9, 1.6, 0x9a9078); for (let k = 0; k < 10; k++) K.box(x - 6 + hash(k) * 12, Y0 + hash(k, 1) * 8, z - 6.1, 0.4, 2.4, 0.2, 0x3f7a34); }
    { const [x, z] = TOWER; K.box(x, Y0, z, 4, 0.6, 4, STONE); K.box(x, Y0 + 0.6, z, 1.8, 46, 1.8, 0xd8d8d8); for (let hh = 4; hh < 46; hh += 4) K.box(x, Y0 + hh, z, 2.2, 0.3, 2.2, RED); K.box(x, Y0 + 46.6, z, 3.4, 1.2, 3.4, RED); K.box(x, Y0 + 47.8, z, 1.0, 1.2, 1.0, 0xffffff); }
    water(K, { x: -312, z: 170, rx: 10, rz: 6 });
    strip(K, -356, 150, -340, 190, PAVE); people(K, -356, 150, -340, 188, 20, 5);
    for (const [x, z, r, c] of [[-352, 160, Math.PI / 2, RED], [-352, 176, Math.PI / 2, BLUE]]) kiosk(K, x, z, r, c);
  }
}

/** Bewegung: Karussell dreht sich, Riesenrad mit hängenden Gondeln, Achterbahnzug, Freifallgondel */
export function parkDynamic(L, mats, group) {
  const ticks = [], mk = (draw, unit = 1) => { const b = new VB(); b.at(0, 0, 0, 0, unit); draw(b); const g = b.build(mats); group.add(g); return g; };
  const G = (x, z) => [x + O.x, z + O.z];
  // Karussell: Pferdchen auf und ab
  { const [cx, cz] = G(...CAROUSEL), hub = new THREE.Group(); hub.position.set(cx, Y0 + 1.1, cz); group.add(hub);
    const horses = []; for (let k = 0; k < 8; k++) { const g = mk((b) => { b.box(0, 0, 0, 0.5, 0.8, 1.4, k % 2 ? WHITE : 0x8a5a3a); b.box(0, 0.6, 0.6, 0.4, 0.7, 0.4, k % 2 ? WHITE : 0x8a5a3a); b.box(0, -0.4, 0, 0.08, 3.0, 0.08, YEL); }); const a = k * Math.PI / 4 + 0.39; g.position.set(Math.cos(a) * 4.8, 1, Math.sin(a) * 4.8); g.rotation.y = -a; group.remove(g); hub.add(g); horses.push(g); }
    ticks.push((t) => { hub.rotation.y = t * 0.6; horses.forEach((h, k) => { h.position.y = 1 + Math.sin(t * 2 + k) * 0.35; }); }); }
  if (L >= 2) {
    const { x, z, r } = WHEEL, [gx, gz] = G(x, z), hubY = Y0 + r + 3, wheel = new THREE.Group(); wheel.position.set(gx, hubY, gz); group.add(wheel);
    const rim = mk((b) => { const n = 32; for (let k = 0; k < n; k++) { const m = (k + 0.5) / n * Math.PI * 2, len = 2 * r * Math.sin(Math.PI / n) + 0.25; for (const s of [-1.6, 1.6]) b.box(s, r * Math.cos(m), r * Math.sin(m), 0.3, 0.45, len, WHITE, 'm', { tilt: m }); }
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; for (const s of [-1.6, 1.6]) b.box(s, 0, 0, 0.15, r, 0.15, 0xd8d8d8, 'm', { tilt: a }); }
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; b.box(0, r * Math.cos(a), r * Math.sin(a), 3.4, 0.2, 0.2, 0xd8d8d8, 'm', { tilt: a }); } });
    group.remove(rim); rim.rotation.y = Math.PI / 2; wheel.add(rim);
    const gons = []; for (let k = 0; k < 16; k++) { const g = mk((b) => { b.box(0, -2.2, 0, 1.6, 1.8, 1.6, [RED, BLUE, YEL, GREEN][k % 4]); b.box(0, -0.4, 0, 1.8, 0.2, 1.8, WHITE); b.box(0, -0.6, 0, 0.1, 0.6, 0.1, 0x8a8a8a); }); gons.push(g); }
    ticks.push((t) => { const w = t * 0.08; gons.forEach((g, k) => { const a = w + k / 16 * Math.PI * 2; g.position.set(gx + Math.cos(a) * r, hubY + Math.sin(a) * r, gz); }); wheel.rotation.z = w; });
  }
  if (L >= 4) {
    const P = coasterPath(440).map(([x, z, y]) => [x + O.x, y + 0.45, z + O.z]), n = P.length;
    const cars = [0, 1, 2, 3].map((k) => ({ g: mk((b) => { b.box(0, 0, 0, 1.8, 0.9, 2.6, k ? RED : YEL); b.box(0, 0.9, -0.6, 1.6, 0.6, 0.3, 0x2a2a2a); b.box(0, 0.9, 0.3, 1.0, 0.6, 0.4, 0xd8a880); }), k }));
    let s = 0;
    ticks.push((t, dt) => { const i0 = Math.floor(s) % n, slope = P[(i0 + 1) % n][1] - P[i0][1]; s += Math.max(3, 12 - slope * 22) * (dt || 0.016) * (n / 600); for (const C of cars) { const f = (s - C.k * 1.6 + n * 10) % n, i = Math.floor(f), u = f - i, a = P[i], b = P[(i + 1) % n]; C.g.position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u); C.g.rotation.set(0, 0, 0); C.g.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]); C.g.rotateX(-Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]))); } });
  }
  if (L >= 5) {
    const [tx, tz] = G(...TOWER), ring = mk((b) => { b.box(0, 0, 0, 4.4, 1.2, 4.4, YEL); for (const [x, z] of [[-1.7, 0], [1.7, 0], [0, -1.7], [0, 1.7]]) b.box(x, -0.6, z, 0.8, 0.8, 0.8, 0x2a3a5a); });
    ticks.push((t) => { const c = (t * 0.08) % 1, h = c < 0.6 ? c / 0.6 * 40 : c < 0.7 ? 40 : Math.max(0, 40 - (c - 0.7) / 0.08 * 40); ring.position.set(tx, Y0 + 2.4 + h, tz); });
  }
  return { group, tick(t, dt) { for (const f of ticks) f(t, dt); } };
}
