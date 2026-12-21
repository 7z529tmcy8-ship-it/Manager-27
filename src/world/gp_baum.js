// Baumhausimperium am Amazonas (Terra Grande, Großprojekt 6): fünf Urwaldriesen mit Brettwurzeln,
// Plattformen auf mehreren Ebenen, Hängebrücken, Wendeltreppen um die Stämme, Bootssteg am Fluss, gläserner
// Aufzug und der Kronenpalast im höchsten Baum. Holz, Palmstroh, Seile – alles aus dem Wald gewachsen.
import { VB } from './voxel.js';
import * as M from './models.js';
import { heightAt } from './map.js';
import { TERRA_OFF } from './terra.js';
import { hash, oct, cone, track } from './gp_kit.js';

const O = TERRA_OFF;
const BARK = 0x7a6a52, BARK2 = 0x6a5a44, LEAF = [0x1f6a28, 0x2a7a30, 0x18602a, 0x34883a], WOOD = 0x8a6a44, WOOD2 = 0x6e5034, THATCH = 0xb8975a, ROPE = 0xc8b088, GLASS = 0x2a3440;
// Bäume: x, z, Höhe
export const TREES = [[330, -160, 40], [350, -138, 44], [352, -182, 42], [324, -128, 36], [370, -160, 50]];
const PAL = 4;

function giant(K, [x, z, h], seed, cf = 0.76) {
  const g = K.ground(x, z), w = 3.4 + h / 25;
  K.box(x, g - 0.5, z, w, h * 0.8, w, BARK); K.box(x, g - 0.5, z, w * 0.8, h * 0.8, w * 0.8, BARK2, 'm', { yaw: Math.PI / 4 });
  for (let k = 0; k < 5; k++) { const a = k * 1.26 + seed; K.box(x + Math.sin(a) * w * 0.8, g - 0.5, z + Math.cos(a) * w * 0.8, 0.9, 5 + hash(k, seed) * 3, w * 1.4, BARK, 'm', { yaw: a }); }
  for (let k = 0; k < 4; k++) { const a = k * 1.57 + seed * 0.7; K.box(x + Math.sin(a) * 4, g + h * 0.62, z + Math.cos(a) * 4, 1.2, 1.2, 10, BARK2, 'm', { yaw: a, tilt: -0.45 }); }
  const cy = g + h * cf;
  for (const [dx, dy, dz, s] of [[-12, 0, 5, 0.45], [12, 1.5, -4, 0.45], [3, 3, 13, 0.4], [-5, 4, -12, 0.4], [11, 5, 10, 0.3]]) { const r = 14 * s; K.box(x + dx, cy + dy, z + dz, r * 2, 3.6, r * 1.8, LEAF[Math.floor(hash(seed, dx + dy) * 4)]); K.box(x + dx, cy + dy + 3.6, z + dz, r * 1.4, 1.6, r * 1.3, LEAF[Math.floor(hash(dy, seed) * 4)]); }
  for (let k = 0; k < 8; k++) { const a = k * 0.8 + seed, r = 6 + (k % 3) * 3; K.box(x + Math.sin(a) * r, g + h * 0.35, z + Math.cos(a) * r, 0.3, h * 0.4, 0.3, 0x2f6a24); }   // Lianen
}
/** Ringplattform um den Stamm mit Geländer */
function deck(K, x, z, y, r, rail = true) {
  oct(K, x, y, z, r, 0.4, WOOD);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; K.box(x + Math.cos(a) * r * 0.62, y - 2.2, z + Math.sin(a) * r * 0.62, 0.3, 2.2, 0.3, WOOD2, 'm', { yaw: -a, tilt: 0.5 }); }
  if (rail) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; K.box(x + Math.cos(a) * r * 0.97, y + 0.4, z + Math.sin(a) * r * 0.97, 0.15, 1.1, 0.15, WOOD2); }
  if (rail) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; K.box(x + Math.cos(a) * r * 0.93, y + 1.4, z + Math.sin(a) * r * 0.93, 0.15, 0.15, r * 0.78, ROPE, 'm', { yaw: -a + Math.PI / 2 }); }
}
/** Hütte auf einer Plattform (Rundhütte mit Strohdach) */
function hut(K, x, z, y, r = 2.6) { oct(K, x, y + 0.4, z, r, 2.6, 0xc8a878); K.box(x, y + 0.4, z + r * 0.85, 1.0, 2.0, 0.12, WOOD2); for (const a of [0.7, 2.4, 4.0]) K.box(x + Math.cos(a) * r * 0.85, y + 1.4, z + Math.sin(a) * r * 0.85, 0.8, 0.8, 0.8, GLASS, 'g', { yaw: -a }); cone(K, x, y + 3.0, z, r + 1.0, 2.8, THATCH, 5); }
/** Hängebrücke mit Durchhang */
function bridge(K, [ax, ay, az], [bx, by, bz]) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 1.2), yaw = Math.atan2(bx - ax, bz - az), sag = L * 0.05;
  for (let k = 0; k <= n; k++) { const u = k / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u, y = ay + (by - ay) * u - Math.sin(u * Math.PI) * sag; K.box(x, y, z, 1.8, 0.15, 0.5, WOOD, 'm', { yaw }); for (const s of [-1, 1]) K.box(x + Math.cos(yaw) * s * 0.95, y, z - Math.sin(yaw) * s * 0.95, 0.08, 1.1, 0.08, ROPE); }
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, x = ax + (bx - ax) * u + Math.cos(yaw) * s * 0.95, z = az + (bz - az) * u - Math.sin(yaw) * s * 0.95, y = ay + (by - ay) * u - Math.sin(u * Math.PI) * sag + 1.05; K.box(x, y, z, 0.07, 0.07, L / n + 0.05, ROPE, 'm', { yaw }); }
}
/** Wendeltreppe um den Stamm */
function spiral(K, x, z, y0, y1, r) { const n = Math.ceil((y1 - y0) / 0.4); for (let k = 0; k < n; k++) { const a = k * 0.32, y = y0 + k * 0.4; K.box(x + Math.cos(a) * r, y, z + Math.sin(a) * r, 1.3, 0.15, 0.6, WOOD, 'm', { yaw: -a }); if (k % 4 === 0) K.box(x + Math.cos(a) * (r + 0.7), y, z + Math.sin(a) * (r + 0.7), 0.12, 1.1, 0.12, WOOD2); } }
const at = (i, f) => { const [x, z, h] = TREES[i]; return [x, heightAt(x + O.x, z + O.z) + h * f, z]; };

export function buildBaum(K, L) {
  const used = L >= 5 ? 5 : L >= 3 ? 4 : L >= 2 ? 3 : 1;
  for (let i = 0; i < used; i++) giant(K, TREES[i], i + 1);
  track(K, [[300, -160], [318, -160]], 3, 0x8a6a44);
  // Stufe 1: Plattform im ersten Baum, Leiter, Hütte
  { const [x, y, z] = at(0, 0.3); deck(K, x, z, y, 7); hut(K, x + 3.4, z + 2.4, y); const g = K.ground(x - 5, z); for (let h = g; h < y; h += 0.5) K.box(x - 5.6, h, z, 0.9, 0.08, 0.12, WOOD); K.box(x - 5.6, g, z - 0.45, 0.12, y - g + 1, 0.12, WOOD2); K.box(x - 5.6, g, z + 0.45, 0.12, y - g + 1, 0.12, WOOD2); }
  if (L >= 2) {
    for (const i of [1, 2]) { const [x, y, z] = at(i, 0.32); deck(K, x, z, y, 7); hut(K, x - 3.4, z - 2, y); hut(K, x + 3, z + 2.6, y, 2.2); }
    const a = at(0, 0.3), b1 = at(1, 0.32), b2 = at(2, 0.32);
    bridge(K, [a[0] + 4.6, a[1] + 0.4, a[2] + 3.6], [b1[0] - 4.6, b1[1] + 0.4, b1[2] - 3.6]);
    bridge(K, [a[0] + 4.6, a[1] + 0.4, a[2] - 3.6], [b2[0] - 4.6, b2[1] + 0.4, b2[2] + 3.6]);
  }
  if (L >= 3) {
    // Kronendorf: zweite Ebene, Wendeltreppen, vierter Baum
    for (const i of [0, 1, 2]) { const [x, y, z] = at(i, 0.55); deck(K, x, z, y, 6); hut(K, x + 2.6, z - 2.4, y, 2.2); const [, y0] = at(i, i === 0 ? 0.3 : 0.32); spiral(K, x, z, y0 + 0.4, y, 3.1); }
    { const [x, y, z] = at(3, 0.34); deck(K, x, z, y, 6.5); hut(K, x, z + 2.6, y); const a = at(0, 0.3); bridge(K, [x + 1.6, y + 0.4, z - 6], [a[0] - 1.6, a[1] + 0.4, a[2] + 6.6]); spiral(K, x, z, K.ground(x, z) + 0.2, y, 3.0); }
    { const a = at(1, 0.55), b = at(2, 0.55); bridge(K, [a[0], a[1] + 0.4, a[2] - 6], [b[0], b[1] + 0.4, b[2] + 6]); }
  }
  if (L >= 4) {
    // Flusssteg: Bohlenweg vom fünften Baum zum Amazonas, Anleger, gläserner Aufzug
    giant(K, TREES[PAL], 9, 0.62);
    const [x, , z] = at(PAL, 0), rx = (() => { for (let xx = x; xx < x + 60; xx++) if (heightAt(xx + O.x, z + O.z) < 1 || heightAt(xx + 1 + O.x, z + O.z) < 0.9) return xx; return x + 30; })();
    for (let xx = x + 5; xx < rx + 14; xx += 2) { const g = Math.max(K.ground(xx, z - 2), 0.5), y = Math.max(g + 0.8, 1.8); K.box(xx, y, z - 2, 2.1, 0.25, 3, WOOD); if (xx % 4 === 0) for (const s of [-1.4, 1.4]) K.box(xx, -1.2, z - 2 + s, 0.3, y + 1.2, 0.3, WOOD2); }
    K.box(rx + 12, 1.8, z - 6, 6, 0.25, 6, WOOD); K.box(rx + 12, 2.05, z - 8.9, 6, 2.2, 0.1, ROPE);
    const g = K.ground(x, z); K.box(x - 3.8, g, z + 2.4, 2.4, 0.4, 2.4, WOOD2); for (const [dx, dz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) K.box(x - 3.8 + dx, g, z + 2.4 + dz, 0.2, 50 * 0.58 + 1, 0.2, 0xd8d0c0);
  }
  if (L >= 5) {
    // Kronenpalast im höchsten Baum: zweistöckiges Haupthaus mit Galerie, Aussichtsdeck über dem Regenwald
    const [x, y, z] = at(PAL, 0.84);
    deck(K, x, z, y, 11);
    for (const [dx, dz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) K.box(x + dx, y - 6, z + dz, 0.6, 6, 0.6, WOOD2);
    K.local(x, y + 0.4, z, 0, (b) => {
      b.box(0, 0, 0, 14, 3.2, 10, 0xd8c09a); b.box(0, 3.2, 0, 15, 0.3, 11, WOOD); b.box(0, 3.5, 0, 12, 2.8, 8, 0xd8c09a);
      for (const s of [-1, 1]) { b.box(0, 0.4, s * 5.02, 11, 2.2, 0.08, GLASS, 'g'); b.box(0, 3.9, s * 4.02, 9, 1.8, 0.08, GLASS, 'g'); }
      for (let k = 0; k < 5; k++) b.box(0, 6.3 + k * 0.8, 0, 16 * (1 - k / 5) + 1, 0.82, 12 * (1 - k / 5) + 1, THATCH);
      b.box(0, 3.2, 6.2, 15, 0.25, 2.4, WOOD); for (let xx = -7; xx <= 7; xx += 1) b.box(xx, 3.45, 7.35, 0.12, 1.0, 0.12, WOOD2);
    });
    const [, ym] = at(PAL, 0.55); deck(K, x, z, ym, 6.5); spiral(K, x, z, ym + 0.4, y, 3.4);
    const a = at(1, 0.55); bridge(K, [x - 5, ym + 0.4, z + 4], [a[0] + 4, a[1] + 0.4, a[2] - 4]);
  }
}

/** Bewegung: gläserner Aufzug (Stufe 4+), Flussboot am Anleger (Stufe 4+) */
export function baumDynamic(L, mats, group) {
  if (L < 4) return null;
  const mk = (draw) => { const b = new VB(); b.at(0, 0, 0, 0, 1); draw(b); const g = b.build(mats); group.add(g); return g; };
  const [x, z] = TREES[PAL], g = heightAt(x + O.x, z + O.z);
  const cab = mk((b) => { b.box(0, 0, 0, 2.0, 0.2, 2.0, WOOD2); b.box(0, 0.2, 0, 2.0, 2.2, 2.0, 0x9ad0e0, 'g'); b.box(0, 2.4, 0, 2.1, 0.2, 2.1, WOOD2); });
  const boat = mk((b) => { b.box(0, -0.3, 0, 2.2, 0.8, 9, 0x6a4a2a); b.box(0, 0.5, -1, 2.3, 0.12, 5, THATCH); for (const [dx, dz] of [[-1, -3.4], [1, -3.4], [-1, 1.4], [1, 1.4]]) b.box(dx, 0.4, dz, 0.12, 1.8, 0.12, WOOD2); b.box(0, 2.2, -1, 2.6, 0.2, 5.4, THATCH); });
  const top = L >= 5 ? 50 * 0.84 : 50 * 0.3;
  return { group, tick(t) { const c = (t * 0.05) % 1, h = c < 0.4 ? c / 0.4 : c < 0.5 ? 1 : c < 0.9 ? 1 - (c - 0.5) / 0.4 : 0; cab.position.set(x - 3.8 + O.x, g + 0.4 + h * (top - 0.5), z + 2.4 + O.z);
    boat.position.set(x + 38 + O.x + Math.sin(t * 0.3) * 0.4, 0.2 + Math.sin(t * 1.4) * 0.06, z - 7 + O.z); } };
}
