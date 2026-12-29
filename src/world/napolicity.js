// Welt 12 Porto Vesta: Altstadt im Neapel-Stil. Dichte Häuserzeilen in der Ebene (Front nach Süden zur Straße),
// am Hang Terrasse über Terrasse, dazwischen Gassen mit Wäscheleinen, Treppen, Kirchen mit Majolika-Kuppeln,
// die Piazza Grande mit Kolonnade, Castel Vesta am Hafen, die Sternfestung oben und die Promenade am Meer.
// Häuser in Voxeln (0,25 m), Front = +z. Sichtbar sind vor allem Süd- und Ostseiten (Kamera schaut nach Nordwesten).
import * as M from './models.js';
import { VOX } from './voxel.js';
import * as NP from './napoli.js';

const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const pick = (a, r) => a[Math.floor(r * a.length) % a.length];
/** Fassadenfarben: Ocker, Pompeji-Rot, Lachs, Hellgelb, Creme, Terrakotta, selten Salbei und Himmelblau */
export const FACADE = [0xd9a54a, 0xe2b35e, 0xd49a3a, 0xb5523a, 0xc4603f, 0xa8432f, 0xe39a86, 0xd98e78, 0xe8a08a, 0xeed49a, 0xf0d080, 0xf0dca6, 0xf0e2c2, 0xd77a48, 0xe08a58, 0xcf6e44, 0xd9a3a0, 0xe0b0a0, 0xd8d2c4, 0xb5bf98, 0xa9c4cf, 0xe6c46a];
const TRIM = 0xf2ead8, PIPERNO = 0x6f6a64, IRON = 0x24262a, SHUT = [0x3f6a3a, 0x2f5a46, 0x4a6e3a, 0x355a3a, 0x6a4a32, 0x3a5a6a];
const TERRACE = [0xc9b8a2, 0xb8a894, 0xd2c4ae, 0xa89888, 0xc08a6a];
const CLOTH = [0xf4f2ea, 0xf4f2ea, 0xd8584a, 0x4a8ac0, 0xe8c04a, 0xe890b0, 0x6ab06a, 0x2a3a6a, 0xf0e0c0];
const LIT = [0xffd27a, 0xffc060, 0xffe2a8, 0x1a2028, 0x1a2028];
const shade = (c, f) => (((c >> 16 & 255) * f) << 16) | (((c >> 8 & 255) * f) << 8) | ((c & 255) * f);

/** Stadthaus. W, D in Voxeln, F Geschosse. o.east/o.west: Seite frei (Fenster), o.back: Rückseite sichtbar, o.grand: Hotel/Palazzo */
export function vHouse(b, W, D, F, col, seed, o = {}) {
  const G = 16, FH = o.grand ? 14 : 12, H = G + (F - 1) * FH, f2 = D / 2;
  const dk = shade(col, 0.86), shut = pick(SHUT, hash(seed, 2)), trim = hash(seed, 9) < 0.8 ? TRIM : shade(col, 1.12) & 0xffffff;
  b.box(0, 0, 0, W + 0.4, 4.5, D + 0.4, o.grand ? 0x8a847a : PIPERNO);   // Sockel
  b.box(0, 0, 0, W, H, D, col);
  b.box(0, G - 0.6, f2 + 0.05, W + 0.3, 1.1, 0.6, trim);                 // Gurtgesims über dem Erdgeschoss
  b.box(0, H - 0.4, 0, W + 1.2, 1.4, D + 1.2, trim);                      // Kranzgesims
  if (W >= 22 || o.grand) for (const s of [-1, 1]) b.box(s * (W / 2 - 0.8), 4.5, f2 + 0.1, 1.8, H - 5, 0.5, trim);   // Ecklisenen
  // Erdgeschoss: großes Portal, Läden („Bassi“) mit Rollladen oder offen, manchmal Markise
  const pd = (hash(seed, 3) - 0.5) * Math.max(0, W - 14);
  b.box(pd, 0, f2 + 0.1, 7, 12.5, 0.5, trim); b.box(pd, 0, f2 + 0.25, 5.4, 11.5, 0.4, pick([0x2f4a3a, 0x4a3022, 0x3a2a24, 0x24304a], hash(seed, 4)));
  for (let x = -W / 2 + 4.5; x <= W / 2 - 4.5; x += 9) {
    if (Math.abs(x - pd) < 7) continue;
    const r = hash(seed, x + 7);
    if (r < 0.45) { b.box(x, 0.5, f2 + 0.15, 6, 10, 0.4, r < 0.2 ? 0x8a8c8a : 0x9a9a96); b.box(x, 10.5, f2 + 0.2, 6.4, 1.2, 0.6, 0x5a5a5a); }
    else { b.box(x, 0.5, f2 + 0.1, 6, 10, 0.4, pick(LIT, r), 'w'); if (r > 0.75) b.box(x, 10.5, f2 + 2, 7, 0.5, 4, pick([0xb83a2a, 0x2f6a3a, 0xd8a03a, 0x2a4a7a, 0xe8e0d0], hash(seed, x)), 'm', { tilt: -0.28 }); }
  }
  if (hash(seed, 5) < 0.45) b.box(pd + 5, 10, f2 + 0.9, 0.9, 1.2, 0.9, 0xffe2a0, 'e');   // Laterne an der Wand
  if (hash(seed, 6) < 0.08) { b.box(pd - 6, 6, f2 + 0.3, 2.4, 3.4, 0.6, 0xe8e0d0); b.box(pd - 6, 6.6, f2 + 0.45, 1.6, 2.2, 0.5, 0x3a6ab0); }   // Heiligenschrein
  // Obergeschosse: Fenster mit Läden (offen = Glas mit Licht, zu = grüne Persiane), Balkone mit Eisengitter
  const cols = []; const n = Math.max(1, Math.floor((W - 3) / 7)); for (let i = 0; i < n; i++) cols.push(-W / 2 + W / (2 * n) + i * W / n);
  for (let f = 1; f < F; f++) {
    const y = G + (f - 1) * FH + 2.2, wh = FH - 4.6, bal = (o.grand ? 0.7 : 0.42) > hash(seed, f * 5 + 31), line = hash(seed, f * 7 + 41) < 0.35;
    for (const x of cols) {
      const op = hash(seed, x * 3 + f) < 0.55;
      b.box(x, y - 0.8, f2 + 0.1, 4.8, wh + 1.6, 0.4, trim);                                  // Rahmen
      b.box(x, y, f2 + 0.3, 3.4, wh, 0.4, op ? pick(LIT, hash(seed, x + f * 9)) : shut, op ? 'w' : 'm');
      if (bal) {
        b.box(x, y - 1.2, f2 + 1.2, 5.2, 0.6, 2.4, trim);
        b.box(x, y - 0.6, f2 + 2.3, 5.2, 3.2, 0.25, IRON);
        if (hash(seed, x * 7 + f) < 0.4) b.box(x - 1.6, y - 0.6, f2 + 1.4, 1.2, 1.6, 1.2, hash(seed, x + f) < 0.5 ? 0x4f8a3a : 0xd83a4a);
      }
    }
    if (line && cols.length) {   // Wäsche vor der Fassade
      const ly = y + wh + 0.4; b.box(0, ly, f2 + 2.6, W - 3, 0.2, 0.2, 0xe8e4d8);
      for (let x = -W / 2 + 2.5; x < W / 2 - 2; x += 2.6) if (hash(seed, x + f * 3) < 0.7) b.box(x, ly - 2.2, f2 + 2.6, 1.9, 2.1, 0.2, pick(CLOTH, hash(seed, x * 5 + f)));
    }
    // Seiten und Rückseite: schlichte Fenster
    const sideN = Math.max(1, Math.floor((D - 4) / 9));
    for (let i = 0; i < sideN; i++) {
      const z = -D / 2 + D / (2 * sideN) + i * D / sideN;
      if (o.east) { b.box(W / 2 + 0.1, y - 0.8, z, 0.4, wh + 1.6, 4.6, trim); b.box(W / 2 + 0.3, y, z, 0.4, wh, 3.2, hash(seed, z + f) < 0.5 ? pick(LIT, hash(z, f)) : shut, 'w'); }
      if (o.west) b.box(-W / 2 - 0.2, y, z, 0.4, wh, 3.2, shut);
    }
    if (o.back) for (const x of cols) b.box(x, y, -f2 - 0.2, 3.2, wh, 0.4, hash(seed, x - f) < 0.5 ? shut : pick(LIT, hash(x, f)), 'w');
  }
  // Dach
  const r = hash(seed, 7);
  if (r < 0.86 || o.flat) {
    const tc = pick(TERRACE, hash(seed, 8));
    b.box(0, H + 1, 0, W - 0.6, 0.3, D - 0.6, tc);
    b.box(0, H + 1, f2 - 0.3, W, 2.4, 0.8, col); b.box(0, H + 1, -f2 + 0.3, W, 2.4, 0.8, dk);
    b.box(W / 2 - 0.3, H + 1, 0, 0.8, 2.4, D - 1.4, col); b.box(-W / 2 + 0.3, H + 1, 0, 0.8, 2.4, D - 1.4, dk);
    const q = hash(seed, 10);
    if (q < 0.55) { b.box(W / 2 - 4, H + 1.3, -f2 + 4, 4, 1, 4, 0x3a3a3a); b.box(W / 2 - 4, H + 2.3, -f2 + 4, 3.4, 3.6, 3.4, q < 0.3 ? 0xd8d6cc : 0x2a2c30, 'c'); }   // Wassertank
    if (q > 0.35 && W >= 18) { b.box(-W / 2 + 5, H + 1.3, -f2 + 5, 7, 7.5, 7, dk); b.box(-W / 2 + 5, H + 1.3, -f2 + 8.6, 2.6, 5.5, 0.3, 0x4a3a2a); }   // Treppenaufgang
    if (hash(seed, 11) < 0.5) { const ly = H + 5; b.box(0, ly, 2, W - 5, 0.2, 0.2, 0xe8e4d8); for (let x = -W / 2 + 3.5; x < W / 2 - 3; x += 2.6) if (hash(seed, x + 77) < 0.75) b.box(x, ly - 2.1, 2, 1.9, 2, 0.2, pick(CLOTH, hash(seed, x + 99))); }
    if (hash(seed, 12) < 0.35) { for (const [x, z] of [[W / 2 - 3, f2 - 3], [W / 2 - 6, f2 - 3], [-W / 2 + 3, f2 - 3]]) { b.box(x, H + 1.3, z, 1.6, 1.6, 1.6, 0xb85a3a); b.box(x, H + 2.9, z, 2.2, 2, 2.2, hash(seed, x) < 0.5 ? 0x4f8a3a : 0x5f9a42); } }
    if (hash(seed, 13) < 0.18 && W >= 18) { for (const [x, z] of [[-3, -1], [5, -1], [-3, 7], [5, 7]]) b.box(x, H + 1.3, z, 0.6, 7, 0.6, 0x5a4a3a); b.box(1, H + 8.3, 3, 10, 0.8, 10, 0x4f8a3a); }   // Pergola mit Wein
    if (hash(seed, 14) < 0.25) b.box(-W / 2 + 3, H + 3.4, 0, 0.3, 6, 0.3, 0x6a6a6a, 'c');   // Antenne
  } else {
    const rc = pick([0xb05a3a, 0xa04e32, 0xc0663e, 0x9a4a30], hash(seed, 15)), rise = D * 0.22;
    for (let i = 0; i < 4; i++) { const t = i / 4, dd = D + 1.4 - t * D; b.box(0, H + 0.8 + i * rise / 4, 0, W + 1.4, rise / 4 + 0.05, dd, i % 2 ? rc : shade(rc, 0.92)); }
    if (hash(seed, 16) < 0.5) b.box(W / 2 - 4, H + 0.8, -2, 2, rise + 3, 2, 0xa0603e);   // Schornstein
  }
  return H * VOX;
}

/** Kirche mit Kuppel. W, D in Voxeln, Front +z. kind 0 Majolika gelb/grün, 1 Blei grau, 2 Terrakotta */
function church(b, W, D, kind, seed) {
  const H = 46, wall = pick([0xf0e6d0, 0xe8d8b8, 0xeed49a], hash(seed, 1)), stone = 0x8a847a, f2 = D / 2;
  b.box(0, 0, 0, W + 1, 5, D + 1, stone); b.box(0, 0, 0, W, H, D, wall);
  // Fassade: Pilaster, Portal, Rosette, Giebel in Stufen, Voluten
  b.box(0, 0, f2 + 0.3, W - 2, H + 4, 1.2, 0xf6efe0);
  for (const x of [-W / 2 + 3, -W / 6, W / 6, W / 2 - 3]) b.box(x, 5, f2 + 1, 2.4, H - 4, 1, 0xe2d6bc);
  b.box(0, 0, f2 + 1, 9, 18, 0.8, 0xe2d6bc); b.box(0, 0, f2 + 1.4, 6.6, 16, 0.6, 0x3a2a22);
  b.box(0, 26, f2 + 1.2, 6, 6, 0.6, 0x3a5a8a, 'w');
  for (let i = 0; i < 4; i++) b.box(0, H + 4 + i * 3, f2 + 0.6, W - 4 - i * (W - 8) / 4, 3, 1.4, i === 3 ? 0xe2d6bc : 0xf6efe0);
  b.box(0, H + 16, f2 + 0.6, 1, 5, 1, 0x8a847a); b.box(0, H + 18, f2 + 0.6, 3, 1, 1, 0x8a847a);
  // Dach des Schiffs
  b.box(0, H, -2, W - 2, 3, D - 6, 0xb05a3a);
  // Tambour und Kuppel hinten
  const cz = -f2 * 0.15, R = Math.min(W * 0.3, D * 0.42), tiles = kind === 0 ? [0xe8c43a, 0x3a8a5a] : kind === 1 ? [0x8a929a, 0x7c848c] : [0xc0663e, 0xa85434];
  b.box(0, H, cz, R * 2, 12, R * 2, wall); b.box(0, H, cz, R * 2, 12, R * 2, wall, 'm', { yaw: Math.PI / 4 });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; b.box(Math.sin(a) * R * 1.01, H + 4, cz + Math.cos(a) * R * 1.01, 2.4, 5, 0.6, 0x3a4a5a, 'w', { yaw: a }); }
  b.box(0, H + 11.5, cz, R * 2 + 2, 1.2, R * 2 + 2, TRIM);
  for (let i = 0; i < 6; i++) {
    const t = i / 6, rr = R * Math.cos(t * Math.PI / 2) * 1.02, hh = R * 0.95 / 6;
    for (const yaw of [0, Math.PI / 4]) b.box(0, H + 12.7 + i * hh, cz, rr * 2, hh + 0.1, rr * 2, tiles[(i + (yaw ? 1 : 0)) % 2], 'm', { yaw });
  }
  const top = H + 12.7 + R * 0.95;
  b.box(0, top, cz, 3.4, 5, 3.4, TRIM); b.box(0, top + 5, cz, 4.2, 1, 4.2, tiles[0]); b.box(0, top + 6, cz, 0.8, 4, 0.8, 0xc8a04a, 'c');
  // Glockenturm an der Ostseite
  const tx = W / 2 + 5, tz = -f2 + 8;
  b.box(tx, 0, tz, 10, H + 26, 10, wall); b.box(tx, H + 14, tz, 10.6, 1.2, 10.6, TRIM);
  for (const [x, z, w, d] of [[0, 5.1, 3.4, 0.4], [5.1, 0, 0.4, 3.4]]) b.box(tx + x, H + 16, tz + z, w, 7, d, 0x1a1a1e);
  b.box(tx, H + 26, tz, 11, 1.2, 11, TRIM);
  for (let i = 0; i < 3; i++) b.box(tx, H + 27.2 + i * 2.4, tz, 9 - i * 3, 2.4, 9 - i * 3, i === 2 ? 0xc8a04a : tiles[1]);
}

export function buildNapoliCity(ctx) {
  const { chunkOf, smallOf, free, mark, tileTop, houses, riverEdge } = ctx;
  let nHouse = 0;
  const L = NP.LANDMARKS;
  const inR = (x, z, r, p = 0) => x > r.x0 - p && x < r.x1 + p && z > r.z0 - p && z < r.z1 + p;
  const blocked = (x, z) => inR(x, z, L.piazza, 1) || inR(x, z, L.castello, 2) || (inR(x, z, L.porto) && z > 70) || inR(x, z, L.lungo) || Math.hypot(x - L.elmo.x, z - L.elmo.z) < L.elmo.r + 4;
  /** Rechteck frei (alle 2 m geprüft), gleiche Höhe? */
  const lotOk = (x0, z0, x1, z1, y) => {
    for (let x = x0 + 0.8; x <= x1 - 0.7; x += 1.8) for (let z = z0 + 0.8; z <= z1 - 0.7; z += 1.8) {
      if (!free(x, z, 0.4) || blocked(x, z) || NP.cityMask(x, z, riverEdge(z)) < 0.98) return false;
      if (y != null && z > z0 + 1.8 && z < z1 - 0.9 && Math.abs(tileTop(x, z) - y) > 0.8) return false;
    }
    return true;
  };
  // eigene Häuser erst am Ende eintragen: 2-m-Kacheln würden sonst das Nachbarhaus blockieren
  const pend = [], markRect = (x0, z0, x1, z1) => pend.push([x0, z0, x1, z1]);
  const churchSpots = NP.CHURCHES.map(([x, z, k]) => ({ x, z, k, done: false }));
  const rowsDone = new Map();   // Zeile → [{x0, x1, h}]
  const put = (key, x0, x1, top) => { let a = rowsDone.get(key); if (!a) rowsDone.set(key, (a = [])); a.push({ x0, x1, top }); };

  /** Eine Häuserzeile von xa bis xb, Front bei zf (nach Süden), Tiefe d (m), Gassen gaps */
  function row(key, xa, xb, zfOf, d, y, gaps, floors, opts = {}) {
    let x = xa;
    while (x < xb - 4) {
      const gap = gaps.find((g) => g > x - 1.2 && g < x + 9);
      let w = 5 + Math.floor(hash(x * 1.7, d + y) * 4) * 1.2;
      if (gap != null) { if (gap - 1.3 - x < 4.2) { x = gap + 1.3; continue; } w = Math.min(w, gap - 1.3 - x); }
      w = Math.min(w, xb - x);
      const x0 = x, x1 = x + w, cx = (x0 + x1) / 2, zf = typeof zfOf === 'function' ? zfOf(cx) : zfOf, cz = zf - d / 2, seed = Math.floor(cx * 13 + zf * 7);
      x = x1;
      if (!lotOk(x0, zf - d, x1, zf, y)) { x = x0 + 2; continue; }
      // Kirche statt Haus?
      const ch = churchSpots.find((c) => !c.done && Math.abs(c.x - cx) < 6 && c.z < zf && c.z > zf - d - 2);
      if (ch) {
        const cw = opts.hill ? 14 : 18;
        if (lotOk(x0, zf - d, x0 + cw + 3, zf, y)) {
          ch.done = true; const b = chunkOf(x0 + cw / 2, cz); b.at(x0 + cw / 2, y, cz, 0, VOX); church(b, cw / VOX, d / VOX, ch.k, seed);
          markRect(x0, zf - d, x0 + cw + 3, zf); houses.push({ x: x0 + cw / 2, z: cz, r: cw / 2 }); put(key, x0, x0 + cw + 3, y + 12);
          x = x0 + cw + 3; continue;
        }
      }
      if (opts.hill && hash(cx, zf * 3) < 0.1) {   // Terrassengarten statt Haus: Zitronen, Pergola
        const b = smallOf(cx, cz);
        b.boxM(cx, y, zf - 0.3, w, 1, 0.5, 0xe8e0d0);
        for (let i = 0; i < Math.floor(w / 2.6); i++) { const tx = x0 + 1.4 + i * 2.6, tz = cz - 1 + (i % 2) * 2; b.at(tx, y, tz, i, VOX); if (hash(tx, i) < 0.7) M.lemonTree(b, tx); else M.cypress(b, 22, tx); }
        markRect(x0, zf - d, x1, zf); continue;
      }
      const F = floors(cx, hash(cx * 3.1, zf * 1.3)), col = pick(FACADE, hash(cx * 0.7, zf * 2.3));
      const W = Math.round(w / VOX) - 0.4, D = Math.round(d / VOX);
      const nextGap = gaps.some((g) => g > x1 - 0.5 && g < x1 + 3) || x1 >= xb - 4.5, prevGap = gaps.some((g) => g < x0 + 0.5 && g > x0 - 3);
      const b = chunkOf(cx, cz); b.at(cx, y, cz, 0, VOX);
      const top = vHouse(b, W, D, F, col, seed, { east: nextGap, west: prevGap, back: opts.back, grand: opts.grand, flat: opts.flat });
      markRect(x0 + 0.3, zf - d + 0.3, x1 - 0.3, zf - 0.3); houses.push({ x: cx, z: cz, r: Math.max(w, d) / 2 }); put(key, x0, x1, y + top);
      nHouse++;
    }
  }

  // ---------- Ebene: acht Zeilen zwischen Hangfuß und Hafen ----------
  for (let i = 0; i < NP.PLAIN_ST.length; i++) {
    const zf = NP.PLAIN_ST[i] - NP.ST_W / 2, zn = i === 0 ? -55 : NP.PLAIN_ST[i - 1] + NP.ST_W / 2 + 1.5, d = Math.min(13, zf - zn);
    const gaps = NP.vicoli(i);
    row(`p${i}`, 20, NP.CITY_X1 - 2, zf, d, 1.5, gaps, (x, r) => (x > 190 ? 3 + Math.floor(r * 2) : 4 + Math.floor(r * 3)));
  }
  // Grand Hotels an der Promenade (Front zum Meer)
  row('hotel', 28, 81, 100, 11, 1.5, [52], (x, r) => 6 + Math.floor(r * 2), { grand: true, flat: true });
  // ---------- Hang: Terrasse über Terrasse ----------
  for (let k = 0; k <= NP.TOP_K; k++) {
    const y = NP.stripLevel(k), zs = NP.stripSouth(100, k);
    // Häuser stehen hinter der Straße, Rücken an der nächsten Stützmauer
    const segs = []; let a = null;
    for (let x = 20; x < NP.HILL_X1 - 3; x += 2) { const ok = NP.cityMask(x, NP.stripSouth(x, k) - 8, riverEdge(NP.stripSouth(x, k) - 8)) > 0.98; if (ok && a == null) a = x; if (!ok && a != null) { segs.push([a, x]); a = null; } }
    if (a != null) segs.push([a, NP.HILL_X1 - 3]);
    for (const [xa, xb] of segs) row(`h${k}`, xa, xb, (x) => NP.stripSouth(x, k) - NP.ST_W + 0.6, 10.4, y, NP.STAIRS, (x, r) => 4 + Math.floor(r * 3), { hill: true });
    // Brüstung oben an der Stützmauer (über der Straße der Terrasse darunter), ausgespart an den Treppen
    const b = smallOf(80, zs);
    for (const [xa, xb] of segs) {
      let x0 = xa;
      for (const sx of [...NP.STAIRS.filter((s) => s > xa && s < xb), xb]) {
        const x1 = Math.min(sx - 1.6, xb); if (x1 - x0 > 1) b.boxM((x0 + x1) / 2, y, zs - 0.3, x1 - x0, 1.0, 0.45, 0xe6dcc6);
        x0 = sx + 1.6;
      }
    }
    // Treppen von der Terrasse darunter herauf
    for (const sx of NP.STAIRS) {
      const zc = NP.stripSouth(sx, k), lo = NP.stripLevel(k - 1), bb = chunkOf(sx, zc);
      if (NP.cityMask(sx, zc - 2, riverEdge(zc)) < 0.9) continue;
      const n = 7;
      for (let s = 0; s < n; s++) bb.boxM(sx, lo, zc + 5.6 - s * 0.8 - 0.4, 2.6, (s + 1) * (NP.RISE / n), 0.8, s % 2 ? 0xa69e8e : 0x9a9284);
      for (const e of [-1.45, 1.45]) bb.boxM(sx + e, lo, zc + 2.4, 0.3, NP.RISE + 1, 6.4, 0xd8ccb0);
      mark(sx, zc + 2.5, 2);
    }
  }
  // ---------- Wäscheleinen über Straßen und Gassen ----------
  const lines = smallOf(100, 0);
  for (let i = 1; i < NP.PLAIN_ST.length; i++) {
    const north = rowsDone.get(`p${i}`) ?? [], south = rowsDone.get(`p${i + 1}`) ?? [], z0 = NP.PLAIN_ST[i] - NP.ST_W / 2 + 0.2, z1 = NP.PLAIN_ST[i] + NP.ST_W / 2 + 1.6;
    if (!south.length) continue;
    for (const h of north) {
      if (hash(h.x0, i) > 0.45) continue;
      const x = (h.x0 + h.x1) / 2, s = south.find((q) => q.x0 < x && q.x1 > x); if (!s) continue;
      const y = Math.min(h.top, s.top) - 2.5 - hash(x, 5) * 4; if (y < 6) continue;
      lines.boxM(x, y, (z0 + z1) / 2, 0.06, 0.06, z1 - z0, 0xe8e4d8);
      for (let z = z0 + 0.5; z < z1 - 0.4; z += 0.7) if (hash(x + z, i) < 0.75) lines.boxM(x, y - 0.55, z, 0.06, 0.55, 0.5, pick(CLOTH, hash(z * 3, x)));
    }
  }
  for (const [key, arr] of rowsDone) {   // quer über die Gassen (zwischen Nachbarhäusern einer Zeile)
    if (key === 'hotel') continue;
    arr.sort((p, q) => p.x0 - q.x0);
    for (let j = 1; j < arr.length; j++) {
      const a = arr[j - 1], c = arr[j], gap = c.x0 - a.x1; if (gap < 1.5 || gap > 4 || hash(a.x1, j) > 0.6) continue;
      const zf = key.startsWith('h') ? NP.stripSouth(a.x1, +key.slice(1)) - NP.ST_W - 1.5 : NP.PLAIN_ST[+key.slice(1)] - NP.ST_W / 2 - 1.2;
      for (let q = 0; q < 2; q++) {
        const y = Math.min(a.top, c.top) - 2.2 - q * 3 - hash(a.x1, q) * 1.5, zz = zf - q * 3.5; if (y < tileTop(a.x1 + gap / 2, zz) + 5) continue;
        lines.boxM(a.x1 + gap / 2, y, zz, gap, 0.06, 0.06, 0xe8e4d8);
        for (let x = a.x1 + 0.4; x < c.x0 - 0.3; x += 0.65) if (hash(x, zz) < 0.8) lines.boxM(x, y - 0.55, zz, 0.5, 0.55, 0.06, pick(CLOTH, hash(x * 7, zz)));
      }
    }
  }
  for (const [x0, z0, x1, z1] of pend) for (let x = x0 + 0.7; x < x1; x += 1.4) for (let z = z0 + 0.7; z < z1; z += 1.4) mark(x, z, 0.3);
  buildPiazza(chunkOf, smallOf, mark, tileTop);
  buildCastello(chunkOf, mark, tileTop);
  buildElmo(chunkOf, smallOf, mark, tileTop);
  buildLungomare(chunkOf, smallOf, free, mark, tileTop);
  nHouse += buildVorstadt(ctx, houses);
  return nHouse;
}

// ---------- Piazza Grande: Basilika mit Säulenvorhalle und großer Kuppel, halbrunde Kolonnade, Reiterstandbilder ----------
function buildPiazza(chunkOf, smallOf, mark, tileTop) {
  const P = NP.LANDMARKS.piazza, cx = (P.x0 + P.x1) / 2, y = tileTop(cx, (P.z0 + P.z1) / 2), b = chunkOf(cx, P.z0);
  const bz = P.z0 + 6, STONE = 0xeee6d2, COL = 0xf4eee0;
  // Basilika (Mitte Nordseite)
  b.boxM(cx, y, bz, 22, 1.2, 12, 0x9a948a); b.boxM(cx, y, bz - 1, 18, 14, 10, STONE);
  for (let i = 0; i < 6; i++) b.boxM(cx - 7.5 + i * 3, y + 1.2, bz + 5, 1.1, 10, 1.1, COL);   // Säulen der Vorhalle
  b.boxM(cx, y + 11.2, bz + 3.2, 19, 1.4, 5, STONE);
  for (let i = 0; i < 4; i++) b.boxM(cx, y + 12.6 + i * 0.8, bz + 3.6, 18 - i * 4.4, 0.8, 4, i === 3 ? 0xe2d6bc : STONE);   // Giebel
  b.boxM(cx, y + 1.2, bz + 0.2, 4, 6, 0.4, 0x3a2a22);
  const R = 7.5, dy = y + 14;
  for (const yaw of [0, Math.PI / 4]) b.boxM(cx, dy, bz - 2, R * 2, 5, R * 2, STONE, 'm', { yaw });
  for (let i = 0; i < 7; i++) { const t = i / 7, rr = R * Math.cos(t * Math.PI / 2) + 0.2, hh = R / 7; for (const yaw of [0, Math.PI / 4]) b.boxM(cx, dy + 5 + i * hh, bz - 2, rr * 2, hh + 0.05, rr * 2, i % 2 ? 0x8a929a : 0x7c848c, 'm', { yaw }); }
  b.boxM(cx, dy + 5 + R, bz - 2, 2, 2.6, 2, COL); b.boxM(cx, dy + 7.6 + R, bz - 2, 0.3, 1.6, 0.3, 0xc8a04a, 'c');
  for (const s of [-1, 1]) { b.boxM(cx + s * 11, y, bz - 1, 5, 12, 5, STONE); b.boxM(cx + s * 11, y + 12, bz - 1, 3.6, 4, 3.6, STONE); b.boxM(cx + s * 11, y + 16, bz - 1, 2.4, 1.6, 2.4, 0x8a929a); }
  // Kolonnade im Halbkreis zu beiden Seiten
  const ox = cx, oz = bz + 10, Rr = 18;
  for (let i = 0; i <= 22; i++) {
    const a = Math.PI * (i / 22), x = ox - Math.cos(a) * Rr, z = oz - Math.sin(a) * Rr * 0.55;
    if (Math.abs(x - cx) < 12) continue;
    b.boxM(x, y, z, 1, 7, 1, COL); b.boxM(x, y, z + 1.6, 1, 7, 1, COL); b.boxM(x, y + 7, z + 0.8, 2.4, 1, 3, STONE); b.boxM(x, y + 8, z + 0.8, 2.4, 0.6, 3, 0xe2d6bc);
  }
  // Reiterstandbilder, Brunnen, Laternen
  for (const s of [-1, 1]) { const x = cx + s * 9, z = P.z1 - 9; b.boxM(x, y, z, 3, 3.2, 5, 0xe2d6bc); b.boxM(x, y + 3.2, z, 1.2, 1.6, 3.4, 0x3a4a3e); b.boxM(x, y + 4.8, z + 1.4, 0.9, 1.2, 1, 0x3a4a3e); b.boxM(x, y + 4.8, z - 0.4, 0.7, 1.8, 0.7, 0x3a4a3e); }
  const s = smallOf(cx, P.z1);
  s.boxM(cx, y, P.z1 - 9, 6, 0.7, 6, 0xe2d6bc); s.boxM(cx, y + 0.7, P.z1 - 9, 5.2, 0.1, 5.2, 0x5ab6c8, 'g'); s.boxM(cx, y, P.z1 - 9, 1, 3, 1, 0xe2d6bc); s.boxM(cx, y + 3, P.z1 - 9, 1.8, 0.4, 1.8, 0xe2d6bc);
  for (let x = P.x0 + 3; x < P.x1; x += 10) for (const z of [P.z1 - 2]) { s.boxM(x, y, z, 0.25, 4.4, 0.25, IRON); s.boxM(x, y + 4.4, z, 0.6, 0.7, 0.6, 0xffe2a0, 'e'); }
  mark(cx, (P.z0 + P.z1) / 2, (P.x1 - P.x0) / 2);
}

// ---------- Castel Vesta: Hafenburg mit fünf runden Türmen und weißem Triumphbogen ----------
function buildCastello(chunkOf, mark, tileTop) {
  const C = NP.LANDMARKS.castello, cx = (C.x0 + C.x1) / 2, cz = (C.z0 + C.z1) / 2, y = tileTop(cx, cz), b = chunkOf(cx, cz);
  const S = 26, WH = 12, PI = 0x7a746c, TUF = 0xb8a477;
  b.boxM(cx, y - 1, cz, S + 8, 1.1, S + 8, 0x6f8a4a);   // Graben (grün)
  for (const [x, z, w, d] of [[0, -S / 2, S, 2.6], [0, S / 2, S, 2.6], [-S / 2, 0, 2.6, S], [S / 2, 0, 2.6, S]]) {
    b.boxM(cx + x, y, cz + z, w, WH * 0.45, d, PI); b.boxM(cx + x, y + WH * 0.45, cz + z, w, WH * 0.55, d, TUF);
    const n = Math.floor(Math.max(w, d) / 2.2);
    for (let i = 0; i < n; i++) { const t = -Math.max(w, d) / 2 + 1.1 + i * 2.2; if (i % 2) b.boxM(cx + x + (w > d ? t : 0), y + WH, cz + z + (w > d ? 0 : t), w > d ? 1.1 : w + 0.3, 1.2, w > d ? d + 0.3 : 1.1, TUF); }
  }
  for (const [x, z] of [[-S / 2, -S / 2], [S / 2, -S / 2], [-S / 2, S / 2], [S / 2, S / 2], [-4, S / 2]]) {
    const r = 3.8, h = WH + 5;
    for (const yaw of [0, Math.PI / 4]) { b.boxM(cx + x, y, cz + z, r * 2, h * 0.45, r * 2, PI, 'm', { yaw }); b.boxM(cx + x, y + h * 0.45, cz + z, r * 2 - 0.4, h * 0.55, r * 2 - 0.4, TUF, 'm', { yaw }); }
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; b.boxM(cx + x + Math.sin(a) * (r - 0.6), y + h, cz + z + Math.cos(a) * (r - 0.6), 1.3, 1.4, 1.3, TUF); }
    b.boxM(cx + x, y + h - 0.5, cz + z, r * 2 + 0.6, 0.6, r * 2 + 0.6, PI);
  }
  // Triumphbogen aus weißem Marmor zwischen zwei Türmen (Süden, zum Hafen)
  b.boxM(cx + 2, y, cz + S / 2 + 0.6, 5, 13, 1.4, 0xf2eee4); b.boxM(cx + 2, y, cz + S / 2 + 1.35, 2.6, 6, 0.2, 0x2a2420);
  for (let i = 0; i < 3; i++) b.boxM(cx + 2, y + 7 + i * 2, cz + S / 2 + 1.4, 4.4 - i, 0.4, 0.3, 0xd8d0c0);
  // Innenhof, Fahne
  b.boxM(cx, y, cz, S - 3, 0.2, S - 3, 0xc8bca4); b.boxM(cx + 6, y, cz - 4, 8, 9, 10, 0xd8c8a0); b.boxM(cx + 6, y + 9, cz - 4, 8.6, 0.6, 10.6, 0xb05a3a);
  b.boxM(cx + S / 2, y + WH + 5, cz - S / 2, 0.16, 6, 0.16, 0xd8d8d8, 'c');
  for (let k = 0; k < 3; k++) b.boxM(cx + S / 2 + 0.6 + k * 0.6, y + WH + 9.6, cz - S / 2, 0.6, 1.4, 0.06, [0x2a8a4a, 0xf2f2ee, 0xc8282e][k]);
  mark(cx, cz, S / 2 + 5);
}

// ---------- Sternfestung auf dem Berg (sechs Spitzen), Kaserne, Fahne; Kiefern rundum wachsen von selbst ----------
function buildElmo(chunkOf, smallOf, mark, tileTop) {
  const E = NP.LANDMARKS.elmo, y = tileTop(E.x, E.z), b = chunkOf(E.x, E.z), TUF = 0xbca878, TUF2 = 0xae9a6a, pts = [];
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.26, r = i % 2 ? E.r * 0.62 : E.r; pts.push([E.x + Math.sin(a) * r, E.z + Math.cos(a) * r * 0.8]); }
  b.boxM(E.x, y, E.z, E.r * 1.3, 7.4, E.r * 1.05, TUF2);   // Kern (Wallkörper)
  for (let i = 0; i < 12; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % 12], len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
    b.boxM((ax + bx) / 2, y - 3, (az + bz) / 2, 2.6, 11, len + 1.2, i % 2 ? TUF : TUF2, 'm', { yaw });
    b.boxM((ax + bx) / 2, y + 8, (az + bz) / 2, 1.4, 1, len, 0xd8c89a, 'm', { yaw });
  }
  for (let i = 0; i < 12; i += 2) { const [x, z] = pts[i]; b.boxM(x, y - 3, z, 4, 11.6, 4, TUF); b.boxM(x, y + 8.6, z, 2.2, 2.2, 2.2, 0xd8c89a); }
  b.boxM(E.x, y + 7.4, E.z, E.r * 1.25, 0.3, E.r * 1.0, 0x9a9a72);
  b.boxM(E.x - 4, y + 7.4, E.z - 3, 14, 6, 7, 0xe8dcc0); b.boxM(E.x - 4, y + 13.4, E.z - 3, 14.6, 0.6, 7.6, 0xb05a3a);
  for (let i = 0; i < 5; i++) b.boxM(E.x - 9 + i * 2.6, y + 9, E.z + 0.6, 1, 2, 0.2, 0x2a3040, 'w');
  b.boxM(E.x + 8, y + 7.4, E.z + 2, 0.2, 9, 0.2, 0xd8d8d8, 'c');
  for (let k = 0; k < 3; k++) b.boxM(E.x + 8.7 + k * 0.7, y + 14.6, E.z + 2, 0.7, 1.6, 0.06, [0x2a8a4a, 0xf2f2ee, 0xc8282e][k]);
  mark(E.x, E.z, E.r + 3);
}

// ---------- Lungomare: Balustrade am Wasser, Palmen, Laternen, Bänke, Kioske ----------
function buildLungomare(chunkOf, smallOf, free, mark, tileTop) {
  const Lg = NP.LANDMARKS.lungo, zq = NP.QUAY_Z, b = smallOf(55, zq), t = chunkOf(55, zq - 8);
  for (let x = Lg.x0 + 1; x < Lg.x1; x += 2) {
    if (x > 36.5 && x < 43.5) continue;   // Durchgang zum Damm
    const y = tileTop(x, zq - 1); b.boxM(x, y, zq - 0.7, 2, 0.25, 0.7, 0xf2eee4); b.boxM(x, y + 0.9, zq - 0.7, 2.05, 0.18, 0.8, 0xf2eee4);
    for (const dx of [-0.5, 0.2]) b.boxM(x + dx, y + 0.25, zq - 0.7, 0.22, 0.65, 0.22, 0xe6e0d2);
  }
  for (let x = Lg.x0 + 4; x < Lg.x1 - 2; x += 9) {
    const z = zq - 4, y = tileTop(x, z);
    if (free(x, z, 1)) { t.at(x, y, z, x, VOX); M.palmReal(t, 26 + Math.floor(hash(x, 1) * 10), Math.floor(x)); mark(x, z, 1); }
    const lz = zq - 1.8; if (free(x + 4.5, lz, 0.4)) { b.boxM(x + 4.5, y, lz, 0.22, 4.4, 0.22, IRON); b.boxM(x + 4.5, y + 4.4, lz, 1.6, 0.12, 0.12, IRON); for (const s of [-0.7, 0.7]) b.boxM(x + 4.5 + s, y + 3.9, lz, 0.4, 0.5, 0.4, 0xffe2a0, 'e'); }
    if (free(x + 4.5, zq - 7, 0.8)) { b.boxM(x + 4.5, y + 0.4, zq - 7, 1.8, 0.12, 0.55, 0x2a5a3a); b.boxM(x + 4.5, y + 0.52, zq - 7.25, 1.8, 0.5, 0.08, 0x2a5a3a); }
  }
  for (const x of [33, 62, 76]) { const z = zq - 10, y = tileTop(x, z); if (!free(x, z, 2)) continue; t.boxM(x, y, z, 3, 2.6, 2.4, 0xf2eee4); t.boxM(x, y + 2.6, z, 3.8, 0.3, 3.2, 0x2a6a4a); t.boxM(x, y + 1, z + 1.25, 2.4, 1, 0.1, 0x22303f, 'g'); mark(x, z, 2); }
}

// ---------- Vorstadt am Vesta-Fuß: Häusergruppen am Hang östlich der Altstadt, dazwischen Weinberge ----------
// Die freie Fläche zwischen Altstadt und Vulkan wirkte wie Land; hier stehen jetzt dichte Weiler auf kleinen Absätzen.
function buildVorstadt(ctx, houses) {
  const { chunkOf, smallOf, free, mark, tileTop } = ctx;
  let n = 0;
  const flatLot = (x, z, w, d) => {
    let lo = 1e9, hi = -1e9;
    for (let a = -w / 2; a <= w / 2; a += w / 2) for (let c = -d / 2; c <= d / 2; c += d / 2) {
      if (!free(x + a, z + c, 0.6)) return null;
      const h = tileTop(x + a, z + c); lo = Math.min(lo, h); hi = Math.max(hi, h);
    }
    return hi - lo < 3.2 && lo > 2 ? lo : null;   // ein Absatz darf unter dem Haus liegen: hinten steckt es im Hang
  };
  // Weiler-Zentren auf einem groben Raster, leicht verschoben
  for (let gx = 156; gx < 272; gx += 15) for (let gz = -160; gz < -56; gz += 13) {
    const ox = gx + (hash(gx, gz) - 0.5) * 8, oz = gz + (hash(gz, gx) - 0.5) * 7;
    if (Math.hypot(ox - 175, oz + 205) < 74 || hash(gx * 3, gz) < 0.12) continue;   // oberer Kegel bleibt Asche und Wald
    for (let i = 0; i < 14; i++) {
      const x = ox + (hash(i, gx + gz) - 0.5) * 15, z = oz + (hash(gz, i * 7) - 0.5) * 13;
      const w = 5.5 + Math.floor(hash(x, z) * 3) * 1.5, d = 6.5 + Math.floor(hash(z, x) * 2) * 1.5, y = flatLot(x, z, w + 1, d + 1);
      if (y == null) continue;
      const b = chunkOf(x, z); b.at(x, y, z, 0, VOX);
      vHouse(b, Math.round(w / VOX) - 0.4, Math.round(d / VOX), 2 + Math.floor(hash(x * 2, z) * 3), pick(FACADE, hash(x * 0.7, z * 2.3)), Math.floor(x * 13 + z * 7), { east: true, west: true, back: true });
      for (let a = -w / 2 - 0.7; a <= w / 2 + 0.8; a += 1.4) for (let c = -d / 2 - 0.7; c <= d / 2 + 0.8; c += 1.4) mark(x + a, z + c, 0.3);
      houses.push({ x, z, r: Math.max(w, d) / 2 }); n++;
    }
    // Weinberg-Reihen neben dem Weiler
    const vx = ox + 10, vz = oz + 4;
    if (hash(ox, oz * 2) < 0.6 && free(vx, vz, 4)) {
      const s = smallOf(vx, vz);
      for (let r = -3; r <= 3; r++) for (let k = -4; k <= 4; k += 2) {
        const x = vx + k, z = vz + r * 1.3, y = tileTop(x, z); if (!free(x, z, 0.3)) continue;
        s.boxM(x, y, z, 1.8, 0.9, 0.45, hash(x, z) < 0.5 ? 0x4f7a32 : 0x5e8a3a); s.boxM(x - 0.9, y, z, 0.1, 1.1, 0.1, 0x6a5034);
      }
      mark(vx, vz, 4);
    }
  }
  return n;
}

// ---------- Villa Vitale: Sitz des Clans auf dem Plateau westlich vom Fluss ----------
// Tuffmauer mit Eisentor, Zypressen-Allee, rosa Villa mit Säulen-Loggia, Pool, Schirmpinien, schwarze Limousinen.
export function buildVillaVitale({ chunkOf, smallOf, mark, tileTop, houses }) {
  const cx = -122, cz = -122, y = tileTop(cx, cz), b = chunkOf(cx, cz), s = smallOf(cx, cz + 10);
  b.at(0, 0, 0, 0, 1);
  const WALL = 0xc8b07a, CAP = 0xe8dcc0, R = 22;
  // Mauer mit Abdeckung, Tor im Süden
  for (const [x, z, w, d] of [[cx, cz - R, 2 * R, 0.8], [cx - R, cz, 0.8, 2 * R], [cx + R, cz, 0.8, 2 * R], [cx - 12.5, cz + R, 19, 0.8], [cx + 12.5, cz + R, 19, 0.8]]) {
    b.boxM(x, y, z, w, 3.2, d, WALL); b.boxM(x, y + 3.2, z, w + 0.3, 0.3, d + 0.3, CAP);
  }
  for (const dx of [-3.2, 3.2]) { b.boxM(cx + dx, y, cz + R, 1.4, 4.6, 1.4, CAP); b.boxM(cx + dx, y + 4.6, cz + R, 1, 0.8, 1, 0xd8d0b8); }
  for (let k = -2.6; k <= 2.6; k += 0.5) b.boxM(cx + k, y, cz + R, 0.08, 3.6 - Math.abs(k) * 0.12, 0.08, IRON);   // Eisentor
  b.boxM(cx, y + 2.9, cz + R, 5.4, 0.12, 0.12, IRON); b.boxM(cx, y + 1.2, cz + R, 5.4, 0.12, 0.12, IRON);
  // Allee aus Kies mit Zypressen
  b.boxM(cx, y + 0.02, cz + 9, 5, 0.06, 26, 0xd8ccb0);
  for (let z = cz + 2; z <= cz + R - 3; z += 4) for (const dx of [-4, 4]) { s.at(cx + dx, y, z, 0, VOX); M.cypress(s, 26, z + dx); }
  // Villa: drei Geschosse, Säulen-Loggia vorn, Balustrade auf dem Dach
  const vx = cx, vz = cz - 8, W = 24, D = 13, PINK = 0xe0a596;
  b.boxM(vx, y, vz, W + 1, 0.8, D + 1, 0x8a8270);
  b.boxM(vx, y + 0.8, vz, W, 11.4, D, PINK);
  for (const h of [4.4, 8.2]) b.boxM(vx, y + 0.8 + h, vz, W + 0.4, 0.4, D + 0.4, TRIM);
  b.boxM(vx, y + 12.2, vz, W + 0.8, 0.6, D + 0.8, TRIM);
  for (let x = -W / 2 + 1; x <= W / 2 - 1; x += 1.2) b.boxM(vx + x, y + 12.8, vz + D / 2 + 0.2, 0.3, 0.9, 0.3, TRIM);   // Balustrade
  b.boxM(vx, y + 13.7, vz + D / 2 + 0.2, W + 0.8, 0.25, 0.5, TRIM);
  for (let fl = 0; fl < 3; fl++) for (let x = -W / 2 + 2; x <= W / 2 - 2; x += 2.6) {
    if (fl === 0 && Math.abs(x) < 4) continue;
    const yy = y + 2 + fl * 3.8, lit = hash(x, fl) < 0.5;
    b.boxM(vx + x, yy - 0.15, vz + D / 2 + 0.05, 1.3, 2.4, 0.12, TRIM);
    b.boxM(vx + x, yy, vz + D / 2 + 0.1, 1, 2.1, 0.1, lit ? 0xffd27a : 0x1a2028, lit ? 'w' : 'g');
    b.boxM(vx + x - 0.95, yy, vz + D / 2 + 0.12, 0.5, 2.1, 0.08, 0x3f6a3a); b.boxM(vx + x + 0.95, yy, vz + D / 2 + 0.12, 0.5, 2.1, 0.08, 0x3f6a3a);
  }
  // Loggia: vier Säulen, Dreiecksgiebel
  for (const x of [-3.6, -1.2, 1.2, 3.6]) { b.boxM(vx + x, y + 0.8, vz + D / 2 + 2.4, 0.7, 7.4, 0.7, 0xf4eee0); b.boxM(vx + x, y + 8.2, vz + D / 2 + 2.4, 0.95, 0.4, 0.95, TRIM); }
  b.boxM(vx, y + 8.6, vz + D / 2 + 1.3, 9.2, 0.6, 3, TRIM);
  for (let k = 0; k < 4; k++) b.boxM(vx, y + 9.2 + k * 0.45, vz + D / 2 + 2.6, 9 - k * 2.2, 0.45, 0.5, PINK);
  b.boxM(vx, y + 0.8, vz + D / 2 + 0.06, 2.2, 3.4, 0.1, 0x5a3a26);
  b.boxM(vx, y + 0.8, vz + D / 2 + 1.3, 9.2, 0.25, 3, 0xe8e0d0);
  for (let k = 0; k < 3; k++) b.boxM(vx, y + k * 0.27, vz + D / 2 + 3.4 + k * 0.5, 6 - k * 0.4, 0.27, 1, 0xe8e0d0);   // Freitreppe
  // Pool mit Liegen, Schirmpinien, Brunnen
  b.boxM(cx + 13, y, cz + 8, 9, 0.5, 14, 0xe8e0d0); b.boxM(cx + 13, y + 0.02, cz + 8, 7, 0.52, 12, 0x3fb6bf, 'g');
  for (let k = 0; k < 3; k++) b.boxM(cx + 8.2, y + 0.5, cz + 3 + k * 4, 1, 0.4, 2.2, 0xf4f2ea);
  b.boxM(cx - 13, y, cz + 8, 3.4, 0.7, 3.4, 0xe8e0d0); b.boxM(cx - 13, y + 0.7, cz + 8, 0.7, 1.8, 0.7, 0xe8e0d0); b.boxM(cx - 13, y + 0.05, cz + 8, 2.8, 0.7, 2.8, 0x4aa8c8, 'g');
  for (const [x, z, h] of [[cx - 16, cz - 16, 36], [cx + 16, cz - 15, 32], [cx - 17, cz + 15, 30], [cx + 17, cz + 17, 34]]) { s.at(x, y, z, x, VOX); M.stonePine(s, h, x + z); }
  for (let k = 0; k < 5; k++) { const x = cx - 18 + k * 2.5; s.at(x, y, cz - 2, 0, VOX); M.lemonTree(s, k + 40); }
  // schwarze Limousinen vor dem Haus
  for (const [x, rot] of [[cx - 7, 0.2], [cx + 6.5, -0.15]]) { s.at(x, y, cz + 3, rot, VOX); M.sportsCar(s, 0x15171c); }
  mark(cx, cz, R + 1); houses.push({ x: cx, z: cz, r: R });
}
