// Welt 10 Terra Grande: Natur-Details – Seeufer (Röhricht, Seerosen, Oasen-Palmen, Uferfelsen),
// Felswände der Wasserfälle (das fallende Wasser selbst bewegt sich in terralife.js) und Felsformationen.
// Plankoordinaten aus terraplan.js, Meter-Boxen (Einheit 1).
import * as M from './models.js';
import { TERRA_OFF, terraLakes, terraWater, terraRoadAt, terraRailAt, terraRegion } from './terra.js';
import { VOX } from './voxel.js';
import { heightAt, fbm } from './map.js';
import { WATERFALLS, ROCKS } from './terraplan.js';

const O = TERRA_OFF;
const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const ROCK = { sand: [0xc0703e, 0xd8955a, 0xb5603a, 0xe0a870], granite: [0xa89a86, 0x9a8c78, 0xb8ab96], grey: [0x8e8c86, 0x7e7c76, 0x9a9892], wet: [0x5a5a52, 0x4e4e48] };

/** Umfang eines Polygons in gleichmäßigen Schritten: fn(x, z, ox, oz) mit Richtung nach außen */
function perimeter(poly, step, fn) {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length], L = Math.hypot(bx - ax, bz - az);
    for (let s = 0; s < L; s += step) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L, d = Math.hypot(x - cx, z - cz) || 1; fn(x, z, (x - cx) / d, (z - cz) / d); }
  }
}
function reeds(b, r) {
  const n = 4 + Math.floor(r * 5);
  for (let k = 0; k < n; k++) {
    const x = (hash(r, k) - 0.5) * 2.2, z = (hash(k, r) - 0.5) * 2.2, h = 1.6 + hash(r + k, 3) * 1.3;
    b.box(x, 0, z, 0.14, h, 0.14, k % 2 ? 0x6a8a3a : 0x7f9a46, 'm', { tilt: (hash(k, 5) - 0.5) * 0.3, yaw: hash(k, 6) * 6 });
    if (k % 3 === 0) b.box(x, h - 0.1, z, 0.24, 0.55, 0.24, 0x6a4a2a);
  }
}
function boulder(b, s, cols, r) {
  b.box(0, -0.4, 0, 2.6 * s, 1.6 * s, 2.2 * s, cols[Math.floor(r * cols.length) % cols.length], 'm', { yaw: r * 6 });
  b.box(0.2 * s, 1.1 * s, -0.1 * s, 1.8 * s, 0.7 * s, 1.5 * s, cols[(Math.floor(r * 7) + 1) % cols.length], 'm', { yaw: r * 6 + 0.4 });
}
/** Felsformationen in Metern, Fuß bei y = 0 */
function formation(b, kind, s, seed) {
  const R = (k) => hash(seed, k);
  if (kind === 'turm') {      // Sandstein-Türme in Gruppen mit Bändern und Deckstein
    const n = 2 + Math.floor(R(1) * 3);
    for (let i = 0; i < n; i++) {
      const x = (R(i + 2) - 0.5) * 12 * s, z = (R(i + 9) - 0.5) * 10 * s, H = (9 + R(i + 4) * 10) * s, w = (3 + R(i + 6) * 2.5) * s;
      let y = -1;
      for (let k = 0; y < H; k++) { const t = y / H, h = (1.6 + R(i * 7 + k) * 1.8) * s, ww = w * (1 - t * 0.45) * (0.88 + R(k + i) * 0.24);
        b.box(x, y, z, ww, h + 0.05, ww * 0.9, ROCK.sand[(k + i) % 4], 'm', { yaw: R(i) * 0.6 }); y += h; }
      b.box(x, y, z, w * 0.75, 1.2 * s, w * 0.7, 0x8a4a2a, 'm', { yaw: R(i) * 0.6 });
    }
  } else if (kind === 'bogen') {   // Felsbogen
    const W = 16 * s, H = 11 * s, P = 4.5 * s;
    for (const t of [-1, 1]) { let y = -1; for (let k = 0; y < H; k++) { const h = 2.2 * s; b.box(t * (W / 2 - P / 2), y, 0, P * (1 - k * 0.04), h + 0.05, P * 1.1, ROCK.sand[k % 4]); y += h; } }
    b.box(0, H, 0, W + 1.5 * s, 3.2 * s, P * 1.2, ROCK.sand[1]); b.box(0, H - 1 * s, 0, W - 2 * P, 1.1 * s, P, ROCK.sand[3]);
    b.box(0, H + 3.2 * s, 0, W * 0.7, 1 * s, P, ROCK.sand[2]);
  } else if (kind === 'kopje') {   // Granitkuppe: aufgetürmte gerundete Blöcke
    const n = 6 + Math.floor(R(1) * 4);
    for (let i = 0; i < n; i++) { const a = R(i + 3) * 6.28, d = R(i + 5) * 6 * s, sc = (1.2 + R(i + 7) * 1.5) * s; const x = Math.cos(a) * d, z = Math.sin(a) * d, y = Math.max(0, (6 * s - d) * 0.55) - 0.6;
      b.box(x, y, z, 3.4 * sc, 2.2 * sc, 3 * sc, ROCK.granite[i % 3], 'm', { yaw: a }); b.box(x, y + 2.2 * sc - 0.1, z, 2.4 * sc, 0.9 * sc, 2.1 * sc, ROCK.granite[(i + 1) % 3], 'm', { yaw: a + 0.3 }); }
  } else {                    // Bergzacken: schräge graue Spitzen, oben Schnee
    const n = 3 + Math.floor(R(1) * 3);
    for (let i = 0; i < n; i++) { const x = (R(i + 2) - 0.5) * 10 * s, z = (R(i + 4) - 0.5) * 8 * s, H = (8 + R(i + 6) * 12) * s, w = (3 + R(i + 8) * 2) * s, tl = (R(i + 9) - 0.5) * 0.35, yw = R(i + 10) * 6;
      b.box(x, -1, z, w, H * 0.6, w * 0.9, ROCK.grey[i % 3], 'm', { tilt: tl, yaw: yw });
      b.box(x, H * 0.55 - 1, z, w * 0.62, H * 0.35, w * 0.55, ROCK.grey[(i + 1) % 3], 'm', { tilt: tl * 1.3, yaw: yw });
      b.box(x, H * 0.86 - 1, z, w * 0.4, H * 0.16, w * 0.36, 0xeef2f4, 'm', { tilt: tl * 1.5, yaw: yw }); }
  }
}

export function buildTerraNature({ chunkOf, smallOf, mark, tileTop }) {
  const lakes = terraLakes(); let n = 0;
  const G = (px, pz) => [px + O.x, pz + O.z];
  // ---------- Seeufer ----------
  for (const L of lakes) {
    if (!L.shore) continue;
    const y = L.y;
    perimeter(L.poly, L.shore === 'sand' ? 4.5 : 2.6, (px, pz, ox, oz) => {
      const r = hash(px, pz);
      if (L.shore === 'reed') {
        if (r < 0.55) { const [x, z] = G(px - ox * 0.8, pz - oz * 0.8), b = smallOf(x, z); b.at(x, y - 0.3, z, r * 6, 1); reeds(b, r); b.at(0, 0, 0, 0); }
        if (r > 0.7) { const [x, z] = G(px - ox * (3 + r * 4), pz - oz * (3 + r * 4)); if (terraWater(x, z)) { const b = smallOf(x, z); b.at(x, y + 0.04, z, r * 6, 1); b.box(0, 0, 0, 1.3, 0.05, 1.1, 0x3f8a3a); b.box(1.4, 0, 0.6, 1, 0.05, 0.9, 0x4f9a44); if (r > 0.85) b.box(0.1, 0.05, 0.1, 0.35, 0.25, 0.35, 0xe88aa8); b.at(0, 0, 0, 0); } }
      } else if (L.shore === 'rock') {
        if (r < 0.5) { const [x, z] = G(px + ox * (r * 2 - 0.5), pz + oz * (r * 2 - 0.5)), b = chunkOf(x, z); b.at(x, Math.max(y, tileTop(x, z)) - 0.2, z, r * 6, 1); boulder(b, 0.6 + r * 1.2, ROCK.grey, r); b.at(0, 0, 0, 0); }
      } else {   // Oase: Dattelpalmen im grünen Ring, Büsche
        const d = 4 + r * 4, [x, z] = G(px + ox * d, pz + oz * d), b = smallOf(x, z); b.at(x, tileTop(x, z), z, r * 6);
        if (r < 0.75) M.palm(b, 22 + Math.floor(r * 14), Math.floor(r * 999)); else M.bush(b, r * 77); b.at(0, 0, 0, 0);
        mark(x, z, 1.5);
      }
    });
    n++;
  }
  // ---------- Felswände der Wasserfälle ----------
  for (const F of WATERFALLS) {
    const L = lakes.find((q) => q.id === F.lake); if (!L) continue;
    const [nx, nz] = F.n, [x, z] = G(F.at[0] - nx * 4.5, F.at[1] - nz * 4.5), b = chunkOf(x, z), rot = Math.atan2(nx, nz), y0 = L.y - 1.2, H = F.h + 1.2;
    b.at(x, y0, z, rot, 1);
    for (let k = -4; k <= 4; k++) {   // Säulen nebeneinander, in der Mitte die Rinne für das Wasser
      const notch = Math.abs(k) <= 1 && Math.abs(k * 2.4) < F.w / 2 + 1.2, h = notch ? H - 0.6 : H * (0.82 + hash(k, F.h) * 0.4) * (1 - Math.abs(k) * 0.05), dep = 9 - Math.abs(k) * 0.6;
      const xx = k * 2.4, zz = notch ? -1.2 : (hash(k, 3) - 0.5) * 1.6;
      b.box(xx, 0, zz, 2.6, h * 0.55, dep, ROCK.grey[(k + 9) % 3], 'm', { yaw: (hash(k, 7) - 0.5) * 0.2 });
      b.box(xx, h * 0.55 - 0.05, zz - 0.4, 2.4, h * 0.45, dep - 1.2, ROCK.grey[(k + 10) % 3], 'm', { yaw: (hash(k, 8) - 0.5) * 0.25 });
      if (!notch && hash(k, 9) > 0.4) b.box(xx, h, zz - 1, 2.2, 0.6, dep - 2.4, 0x4f7a3a);   // Moos und Gras oben
    }
    b.box(0, H - 0.6, -3.5, F.w + 0.6, 0.35, 5, 0x5ab0c8, 'g');                                   // Bach oben in der Rinne
    for (let k = 0; k < 7; k++) b.box((hash(k, 1) - 0.5) * F.w * 1.4, 0.95, 1.4 + hash(k, 2) * 2.4, 1 + hash(k, 3), 0.35, 0.8 + hash(k, 4), 0xf4f8f8);   // Schaum unten
    for (const t of [-1, 1]) b.box(t * (F.w / 2 + 1.4), 0, 1.2, 2.4, 1.6, 2.2, ROCK.wet[(t + 1) / 2]);
    b.at(0, 0, 0, 0);
    mark(x, z, 10); n++;
  }
  // ---------- Felsformationen ----------
  for (const [px, pz, kind, s, seed] of ROCKS) {
    const [x, z] = G(px, pz); if (terraWater(x, z)) continue;
    const b = chunkOf(x, z); b.at(x, tileTop(x, z) - 0.3, z, hash(seed) * 6.28, 1); formation(b, kind, s, seed); b.at(0, 0, 0, 0);
    mark(x, z, 9 * s); n++;
  }
  return n;
}

/** Platzhalter-Natur für noch nicht gebaute Projektflächen: Bewuchs der Landschaft in lockeren Gruppen, Felsen, Wiesenbüsche.
 *  rects in Plankoordinaten, b = VB in Spielkoordinaten. Verschwindet, sobald das Projekt gebaut wird. */
export function wildFill(b, rects, seed = 1) {
  let n = 0;
  for (const [x0, z0, x1, z1] of rects) for (let pz = z0 + 3; pz < z1 - 2; pz += 7) for (let px = x0 + 3; px < x1 - 2; px += 7) {
    const x = px + O.x + (hash(px, pz + seed) - 0.5) * 6, z = pz + O.z + (hash(pz, px - seed) - 0.5) * 6;
    if (terraWater(x, z) || terraRoadAt(x, z) || terraRailAt(x, z, 4) || terraWater(x + 3, z) || terraWater(x, z + 3)) continue;
    const r = hash(x * 1.7, z * 0.9), grp = fbm(x / 45 + seed, z / 45, 2), dens = 0.35 + 1.2 * Math.max(0, Math.min(1, (grp + 0.15) / 0.4)), y = heightAt(x, z), rot = r * 6.28;
    const sc = VOX * (0.8 + hash(z, x) * 0.5), put = (fn) => { b.at(x, y, z, rot, sc); fn(b); n++; };
    switch (terraRegion(x, z)) {
      case 'russland': if (r < 0.22 * dens) put((t) => M.spruce(t, 18 + Math.floor(r * 80), r * 99, y > 10)); else if (r > 0.97) put((t) => M.rock(t, r * 99)); break;
      case 'wueste': if (r < 0.025 * dens) put((t) => M.cactus(t, Math.floor(r * 9999))); else if (r < 0.05) put((t) => M.rock(t, r * 99)); else if (r < 0.05 + 0.06 * dens) put((t) => M.shrub(t, r * 77)); break;
      case 'safari': if (r < 0.05 * dens) put((t) => M.rainTree(t, 16 + Math.floor(r * 200), r * 99)); else if (r < 0.12) put((t) => M.shrub(t, r * 77)); else if (r > 0.985) put((t) => M.rock(t, r * 99)); break;
      case 'amazonas': if (r < 0.34 * dens) put((t) => (r < 0.1 ? M.rainTree(t, 24, r * 99) : M.jungleTree(t, 26 + Math.floor(r * 50), r * 99))); else if (r < 0.5) put((t) => (r < 0.43 ? M.fern(t, r * 9) : M.banana(t, r * 9))); break;
      case 'florida': if (r < 0.25 * dens) put((t) => (y < 2 ? M.mangrove(t, r * 99) : M.cypress(t, 24, r * 99))); break;
      case 'mexiko': if (r < 0.05 * dens) put((t) => M.palm(t, 20 + Math.floor(r * 200), Math.floor(r * 500))); else if (r < 0.12) put((t) => M.bush(t, r * 77)); break;
      default: if (r < 0.06 * dens) put((t) => (r < 0.02 ? M.cypress(t, 26, r * 99) : M.oliveTree(t, r, 1))); else if (r < 0.15) put((t) => M.bush(t, r * 77)); else if (r > 0.99) put((t) => M.rock(t, r * 99));
    }
  }
  b.at(0, 0, 0, 0);
  return n;
}
