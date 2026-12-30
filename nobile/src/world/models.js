// Terra Nobile – eigene Voxel-Modelle (1 Einheit = 0,25 m). Front eines Gebäudes zeigt nach +z.
import { rnd as R } from './map.js';
export const darker = (c, f = 0.82) => (((c >> 16 & 255) * f) << 16) | (((c >> 8 & 255) * f) << 8) | ((c & 255) * f);
const pick = (arr, seed, k = 1) => arr[Math.floor(R(seed, k) * arr.length) % arr.length];
const winNight = (seed, k) => (R(seed, k * 1.3 + 7) < 0.6 ? pick([0xffd48a, 0xffc468, 0xffe2b0], seed, k + 3) : 0x1c2430);

/** Satteldach: First entlang x, Neigung a */
export function gable(b, w, d, y, a, col, ov = 1.5, wall = 0xd8c8a8) {
  const span = d / 2 + ov, L = span / Math.cos(a), rise = (d / 2) * Math.tan(a), yc = y + (rise - ov * Math.tan(a)) / 2;
  for (const s of [1, -1]) b.box(0, yc, s * span / 2, w + ov * 2, 1, L, col, 'm', { tilt: s * a });
  // Giebelwand in Stufen
  for (let k = 0; k < 6; k++) { const hh = rise * k / 6, ww = d * (1 - (k + 0.5) / 6); b.box(0, y + hh, 0, w, rise / 6, ww, wall); }
  return rise;
}
/** Walmdach in Stufen (für Villen und Türme) */
export function hip(b, w, d, y, col, steps = 4, rise = 1.4) { for (let k = 0; k < steps; k++) b.box(0, y + k * rise, 0, w + 2 - k * (w / steps) * 0.9, rise, d + 2 - k * (d / steps) * 0.9, k % 2 ? darker(col, 0.92) : col); }

export const RIV_COLORS = [0xd9a441, 0xdc8a72, 0xe8c25a, 0xd8743a, 0xc2583e, 0xe8d6ae, 0xe0a8a0, 0xd8b070, 0xc8a878, 0xe6b24a];
export const SHUTTER = [0x3f6a3a, 0x2f5a46, 0x4a7a44, 0x355e50];

/** Ligurisches Haus: hoch und schmal, bunt, grüne Fensterläden, gemalte Fensterrahmen, flaches Schieferdach */
export function rivHouse(b, w, d, floors, color, seed = 1, o = {}) {
  const FH = 11, H = floors * FH, trim = pick([0xf2e8d2, 0xeadcc0, 0xf6eee0], seed, 2), shut = pick(SHUTTER, seed, 3), dk = darker(color, 0.75);
  b.box(0, -6, 0, w, 6 + 2.2, d, darker(color, 0.62));                                   // Sockel (reicht in die Terrasse)
  b.box(0, 2, 0, w, H - 2, d, color);
  for (const s of [-1, 1]) b.box(s * (w / 2 - 0.8), 2, d / 2 + 0.05, 1.6, H - 2, 0.3, trim);   // gemalte Ecksteine
  b.box(0, H - 1.4, 0, w + 0.8, 1.4, d + 0.8, trim);                                     // Gesims
  for (let f = 1; f < floors; f++) b.box(0, f * FH, d / 2 + 0.1, w, 0.6, 0.3, trim);
  const cols = []; for (let x = -w / 2 + 4; x <= w / 2 - 4 + 0.01; x += Math.max(6, (w - 8) / Math.max(1, Math.round((w - 8) / 7)))) cols.push(x);
  const doorX = cols.length > 1 ? cols[Math.floor(R(seed, 4) * cols.length)] : 0, shop = o.shop && w >= 16;
  for (let f = 0; f < floors; f++) {
    const y = f * FH + (f === 0 ? 3.4 : 3);
    for (const x of cols) {
      if (f === 0 && Math.abs(x - doorX) < 0.1) {
        b.box(x, 2, d / 2 + 0.1, 3.6, 6.8, 0.4, pick([0x3a5a3a, 0x5a3a26, 0x2f4a5a], seed, 5));
        b.box(x, 8.8, d / 2 + 0.2, 4.6, 1, 0.5, trim); continue;
      }
      if (f === 0 && shop) { b.box(x, 2.4, d / 2 + 0.1, 4.6, 5.6, 0.3, winNight(seed, x + 9), 'w'); b.box(x, 8, d / 2 + 1.4, 5.6, 0.4, 2.6, pick([0x2f6a4a, 0xc0392b, 0x2f5a8a, 0xe0b040, 0xe8e2d0], seed, x + 11), 'm', { tilt: -0.3 }); continue; }
      b.box(x, y - 0.5, d / 2 + 0.08, 3.6, 5.8, 0.25, trim);                               // gemalter Rahmen
      const closed = R(seed, x * 3 + f) < 0.28;
      if (closed) b.box(x, y, d / 2 + 0.2, 2.6, 4.6, 0.3, shut);
      else {
        b.box(x, y, d / 2 + 0.15, 2.4, 4.6, 0.3, winNight(seed, x * 5 + f), 'w');
        b.box(x - 2, y, d / 2 + 0.3, 1.3, 4.6, 0.25, shut); b.box(x + 2, y, d / 2 + 0.3, 1.3, 4.6, 0.25, shut);
      }
      if (f > 0 && R(seed, x + f * 17) > 0.72) {                                           // Eisenbalkon mit Blumen
        b.box(x, y - 0.6, d / 2 + 0.9, 3.4, 0.4, 1.6, 0x3a3a3c); b.box(x, y - 0.2, d / 2 + 1.7, 3.4, 1.8, 0.15, 0x2a2a2c);
        if (R(seed, x - f) > 0.4) b.box(x + 1, y + 0.2, d / 2 + 1.2, 1, 0.8, 0.8, 0xd8384a);
      }
    }
    // Seitenfenster
    for (const s of [-1, 1]) if (d > 18 && f > 0 && R(seed, s * 9 + f) > 0.4) { b.box(s * (w / 2 + 0.1), y, 0, 0.3, 4.6, 2.4, winNight(seed, s * 13 + f), 'w'); b.box(s * (w / 2 + 0.25), y, -2, 0.3, 4.6, 1.3, shut); b.box(s * (w / 2 + 0.25), y, 2, 0.3, 4.6, 1.3, shut); }
  }
  // Bougainvillea an der Fassade
  if (R(seed, 31) > 0.62) { const bx = (R(seed, 32) - 0.5) * (w - 4); for (let k = 0; k < 5; k++) b.box(bx + (R(seed, k + 40) - 0.5) * 4, 2 + k * 2.4, d / 2 + 0.5, 3 + R(seed, k) * 2, 2.6, 1, k % 2 ? 0xc0307a : 0xd84090); b.box(bx, 0, d / 2 + 0.5, 0.6, 3, 0.6, 0x5a4a32); }
  // Wäscheleine
  if (floors > 2 && R(seed, 33) > 0.6 && w > 12) { const ly = FH * 2 + 1; b.box(0, ly + 3, d / 2 + 1.2, w - 3, 0.12, 0.12, 0xe8e4d8); for (let x = -w / 2 + 2.5; x < w / 2 - 2; x += 2.2) if (R(seed, x + 50) > 0.3) b.box(x, ly + 1.4, d / 2 + 1.2, 1.6, 1.6, 0.15, pick([0xf2f2ec, 0xd8584a, 0x4a8ac0, 0xe8c04a, 0xe890b0], seed, x * 3)); }
  // Dach: flaches Schieferdach, manchmal Dachterrasse
  if (R(seed, 7) > 0.78) {
    b.box(0, H, 0, w, 0.4, d, 0xb8a890); for (const s of [-1, 1]) { b.box(0, H + 0.4, s * (d / 2 - 0.4), w, 2.2, 0.8, color); b.box(s * (w / 2 - 0.4), H + 0.4, 0, 0.8, 2.2, d, color); }
    b.box(-w / 4, H + 0.4, 0, 1.4, 1.4, 1.4, 0xb85a3a); b.box(-w / 4, H + 1.8, 0, 2.2, 2, 2.2, 0x4f8a3a); b.box(w / 4, H + 0.4, -d / 4, 4, 4, 4, darker(color, 0.92));
  } else {
    const roof = o.tile ? pick([0xb8603e, 0xa8563a, 0xc26a44], seed, 8) : pick([0x5c5e66, 0x64666e, 0x56585e, 0xa8563a], seed, 8);
    gable(b, w, d, H, 0.24, roof, 1.2, color);
    if (R(seed, 9) > 0.4) b.box(w / 4, H + 1, -d / 5, 2, 4.5, 2, dk);
  }
}

/** Kirche im ligurischen Stil: schwarz-weiß gestreifte Fassade, Fensterrose, Glockenturm mit Pyramide */
export function stripedChurch(b) {
  const W = 26, D = 44, Hn = 30, A = 0xf2eee4, B2 = 0x4a4a50;
  for (let y = 0; y < Hn; y += 2) b.box(0, y, 0, W, 2, D, (y / 2) % 2 ? B2 : A);
  gable(b, W, D, Hn, 0.42, 0x5c5e66, 1, A);
  b.box(0, 0, D / 2 + 0.3, 7, 11, 0.6, 0x3a2a20); b.box(0, 11, D / 2 + 0.5, 9, 2, 0.6, A);
  for (const [x, y] of [[0, 21], [-1.5, 21], [1.5, 21], [0, 19.5], [0, 22.5]]) b.box(x, y, D / 2 + 0.3, 1.4, 1.4, 0.5, 0xffd48a, 'w');
  b.box(0, 21.6, D / 2 + 0.2, 6, 6, 0.3, A); b.box(0, 21.6, D / 2 + 0.25, 4.6, 4.6, 0.3, 0x2e2a30, 'w');
  for (let z = -D / 2 + 6; z < D / 2 - 4; z += 8) for (const s of [-1, 1]) b.box(s * (W / 2 + 0.1), 14, z, 0.3, 8, 2.4, 0xffd48a, 'w');
  // Turm
  const tx = W / 2 + 6, tz = -D / 2 + 8, TH = 66;
  for (let y = 0; y < TH; y += 2) b.box(tx, y, tz, 11, 2, 11, (y / 2) % 2 ? B2 : A);
  for (const [dx, dz] of [[0, 5.6], [0, -5.6], [5.6, 0], [-5.6, 0]]) b.box(tx + dx, TH - 14, tz + dz, dx ? 0.4 : 4, 8, dz ? 0.4 : 4, 0x1e1e22);
  b.box(tx, TH - 15, tz, 3, 3, 3, 0xb08a3a, 'c');
  b.box(tx, TH, tz, 12.5, 1.2, 12.5, A);
  for (let k = 0; k < 6; k++) b.box(tx, TH + 1.2 + k * 2.2, tz, 11 - k * 1.8, 2.2, 11 - k * 1.8, 0x5c5e66);
  b.box(tx, TH + 14.4, tz, 0.4, 4, 0.4, 0x2a2a2a); b.box(tx, TH + 16.4, tz, 2, 0.4, 0.4, 0x2a2a2a);
}

/** Leuchtturm am Molenkopf */
export function lighthouse(b) {
  b.box(0, 0, 0, 10, 4, 10, 0xb0a690);
  for (let y = 4; y < 34; y += 3) b.box(0, y, 0, 6 - y * 0.04, 3, 6 - y * 0.04, (y / 3) % 2 ? 0xf2eee4 : 0xe6e0d4);
  b.box(0, 34, 0, 8, 1, 8, 0x3a3a3c); b.box(0, 35, 0, 4.4, 4, 4.4, 0xfff0b0, 'e'); b.box(0, 39, 0, 5.2, 1.6, 5.2, 0xb8402e); b.box(0, 40.6, 0, 1, 1.6, 1, 0x3a3a3c);
}

/** Kleines Fischerboot (Gozzo): Holzrumpf, bunte Bordwand */
export function gozzo(b, seed = 1) {
  const hull = pick([0xf2f0ea, 0x2f6aa8, 0x3a7a5a, 0xe0c040, 0xc0402e], seed, 1), band = pick([0x2f6aa8, 0xc0402e, 0xe8c040, 0x3a7a5a], seed, 2);
  b.box(0, 0, 0, 6, 2.4, 18, hull); b.box(0, 0, 9.5, 4, 2.6, 2, hull); b.box(0, 0, -9.5, 4, 2.4, 2, hull);
  b.box(0, 2, 0, 6.3, 0.6, 18.3, band); b.box(0, 1.2, 0, 4.8, 1.4, 16, 0x8a6440);
  b.box(0, 2.2, 1, 5, 0.4, 1.4, 0x9a7450); b.box(0, 2.2, -4, 5, 0.4, 1.4, 0x9a7450);
  if (R(seed, 4) > 0.5) b.box(0, 2.4, -6.5, 1, 1.4, 1.6, 0x3a3a3c);
  if (R(seed, 5) > 0.6) { b.box(0, 2.6, 3, 0.4, 9, 0.4, 0x8a6440); b.box(0, 3.6, 4.6, 0.2, 7, 3, 0xf4eee0); }
}
/** Segelyacht */
export function yacht(b, seed = 1) {
  b.box(0, -0.5, 0, 9, 3.5, 32, 0xf4f4f0); b.box(0, -0.5, 17, 6, 3.4, 3, 0xf4f4f0); b.box(0, 2.6, 0, 9.2, 0.5, 32.2, 0x2a3a5a);
  b.box(0, 3, -4, 6, 2.4, 10, 0xe8e8e2); b.box(0, 3.6, 0, 6.2, 1.2, 4, 0x2a3440, 'g');
  b.box(0, 3, 2, 0.6, 46, 0.6, 0xd8d8d8, 'c'); b.box(0, 9, -3, 0.3, 34, 10, 0xf6f2ea, 'm', { tilt: 0.12 });
  b.box(0, 3, -14, 7, 0.4, 3, 0x9a7450);
}

/** Regionalzug (ein Wagen, 14 m), Front nach +x */
export function trainCar(b, head = false, seed = 1) {
  const L = 56, Wd = 11, body = 0xe8e6e0, band = 0x2f6a4a, low = 0x3a3e44;
  b.box(0, 1.6, 0, L, 2, Wd, low); b.box(0, 3.6, 0, L, 9, Wd, body); b.box(0, 5.6, Wd / 2 + 0.05, L - 4, 0.8, 0.2, band); b.box(0, 5.6, -Wd / 2 - 0.05, L - 4, 0.8, 0.2, band);
  for (let x = -L / 2 + 5; x < L / 2 - 4; x += 5) for (const s of [1, -1]) b.box(x, 7.4, s * (Wd / 2 + 0.05), 3.6, 3, 0.2, 0xffe2b0, 'w');
  b.box(0, 12.6, 0, L - 2, 1, Wd - 2, 0x9a9a98);
  for (const x of [-L / 2 + 8, L / 2 - 8]) for (const s of [1, -1]) b.box(x, 0, s * 3.2, 5, 1.8, 1, 0x2a2a2a);
  if (head) { b.box(L / 2 + 1.5, 3.6, 0, 3, 8, Wd - 1, body); b.box(L / 2 + 3.1, 7, 0, 0.3, 4, Wd - 3, 0x2a3440, 'g'); b.box(L / 2 + 3.2, 4, 3, 0.3, 1, 1.2, 0xfff2c0, 'e'); b.box(L / 2 + 3.2, 4, -3, 0.3, 1, 1.2, 0xfff2c0, 'e'); }
}

/** Steineiche / Flaumeiche (Trüffelbaum). s = Größe 0,3–1 */
export function oak(b, seed = 1, s = 1) {
  const th = 10 * s + 2, tw = 1.2 + s * 1.4;
  b.box(0, 0, 0, tw, th, tw, 0x5a4a3a); b.box(0.8 * s, th * 0.6, 0, tw * 0.7, th * 0.5, tw * 0.7, 0x5a4a3a, 'm', { tilt: 0.4, yaw: R(seed, 1) * 6 });
  const greens = [0x4a6230, 0x56703a, 0x3f5a2c, 0x5e7a40];
  for (let k = 0; k < 6; k++) { const a = R(seed, k + 2) * 6.28, r = (2 + R(seed, k + 9) * 4) * s; b.box(Math.cos(a) * r, th + (R(seed, k + 20) * 4 - 1) * s, Math.sin(a) * r, (7 + R(seed, k) * 4) * s, (4 + R(seed, k + 3) * 3) * s, (7 + R(seed, k + 5) * 4) * s, greens[k % 4]); }
  b.box(0, th + 3 * s, 0, 9 * s, 5 * s, 9 * s, greens[Math.abs(seed | 0) % 4]);
}
/** Schirmpinie mit flacher Krone */
export function pine(b, h = 34, seed = 1) {
  let x = 0, z = 0; const lean = (R(seed, 1) - 0.5) * 0.6, dir = R(seed, 2) * 6.28;
  for (let y = 0; y < h; y += 2) { x += Math.sin(dir) * lean; z += Math.cos(dir) * lean; b.box(x, y, z, 1.6, 2.05, 1.6, (y / 2) & 1 ? 0x8a5a3e : 0x7a4e34); }
  for (const [ox, oy, oz, sz] of [[0, 0, 0, 17], [-4, 1.6, 3, 11], [4, 1.2, -2, 12], [1, 2.8, 1, 10]]) b.box(x + ox, h + oy, z + oz, sz, 3, sz * 0.9, oy > 2 ? 0x4f7a3a : 0x3f6a32);
}
export function cypress(b, h = 32, seed = 1) {
  b.box(0, 0, 0, 1.4, 3, 1.4, 0x5a4a38);
  for (let k = 0; k < 7; k++) { const t = k / 7, w = 4.6 * Math.sin(Math.PI * (0.15 + t * 0.85)) + 0.8; b.box((R(seed, k) - 0.5) * 0.6, 2 + t * h, 0, w, h / 7 + 0.4, w, k % 2 ? 0x2f4a2a : 0x34522e); }
}
export function olive(b, seed = 1, s = 1) {
  b.box(0, 0, 0, 1.8 * s, 5 * s, 1.8 * s, 0x6a5a44); b.box(0.8 * s, 3.6 * s, 0, 1.3 * s, 3 * s, 1.3 * s, 0x6a5a44, 'm', { tilt: 0.35 });
  for (const [x, y, z, w, hh, d] of [[0, 5, 0, 9, 4, 8], [-3, 7, 2, 6, 3.4, 6], [3, 6.4, -2, 6, 3.4, 7], [1, 8.6, 0, 6, 2.6, 5]]) b.box(x * s, y * s, z * s, w * s, hh * s, d * s, pick([0x7a8a4a, 0x8a9a58, 0x95a468], seed, x + y));
}
export function lemonTree(b, seed = 1) {
  b.box(0, 0, 0, 1.2, 3.4, 1.2, 0x6a5240);
  b.box(0, 3.4, 0, 6.4, 4.4, 6.4, 0x3a7232); b.box(0, 7.4, 0, 4.4, 1.8, 4.4, 0x468036);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + seed; b.box(Math.sin(a) * 3.2, 4.4 + (i % 3) * 1.2, Math.cos(a) * 3.2, 0.9, 0.9, 0.9, 0xf2d03a); }
}
export function shrub(b, seed = 1, col = 0x4f6a34) { const s = 0.7 + R(seed, 1) * 0.6; b.box(0, 0, 0, 4 * s, 2.4 * s, 3.6 * s, col); b.box(R(seed, 2) * 2 - 1, 1.6 * s, R(seed, 3) * 2 - 1, 2.6 * s, 1.6 * s, 2.6 * s, darker(col, 0.88)); }
export function agave(b, seed = 1) { for (let k = 0; k < 6; k++) { const a = k * 1.05 + R(seed, 1); b.box(Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2, 0.8, 3.6, 0.8, 0x6a9a7a, 'm', { tilt: 0.7, yaw: -a + Math.PI / 2 }); } }
export function rockLump(b, seed = 1, col = 0xa89a84) { b.box(0, 0, 0, 4 + R(seed, 1) * 4, 2 + R(seed, 2) * 3, 4 + R(seed, 3) * 3, col); b.box(1, 1, 1, 3, 2, 3, darker(col, 0.9)); }

/** Mensch (Erntehelfer usw.), Ursprung = Füße */
export function person(b, shirt, seed = 1, o = {}) {
  const skin = pick([0xc89a78, 0xa87a58, 0xe0b090, 0x8a5a3a], seed, 1), pants = pick([0x3a4a6a, 0x4a3a2a, 0x2a2a2e], seed, 2);
  b.box(-0.6, 0, 0, 1, 3, 1, pants); b.box(0.6, 0, 0, 1, 3, 1, pants);
  b.box(0, 3, 0, 2.6, 3.4, 1.6, shirt); b.box(0, 6.4, 0, 1.8, 1.8, 1.8, skin);
  if (o.hat) b.box(0, 8.1, 0, 3.2, 0.4, 3.2, 0xd8c070), b.box(0, 8.4, 0, 1.8, 0.8, 1.8, 0xd8c070);
  if (o.basket) { b.box(0, 3.4, -1.6, 2.4, 3, 1.6, 0x9a7444); if (o.full) b.box(0, 6.2, -1.6, 2, 0.8, 1.2, o.full); }
}
/** Trüffelhund (lockiges Fell) */
export function dog(b, seed = 1) {
  const c = pick([0x8a5a3a, 0xd8c4a0, 0x6a4a32, 0xb89a72], seed, 1), c2 = darker(c, 0.85);
  b.box(0, 1.6, 0, 2.2, 2, 5, c); b.box(0, 2.8, 2.8, 2, 2, 2, c2); b.box(0, 2.6, 4, 1, 1, 1, 0x2a2420);
  for (const [x, z] of [[-0.7, 1.6], [0.7, 1.6], [-0.7, -1.6], [0.7, -1.6]]) b.box(x, 0, z, 0.7, 1.6, 0.7, c2);
  b.box(0, 3.2, -2.6, 0.6, 1.4, 0.6, c, 'm', { tilt: -0.6 }); b.box(-1.1, 3.4, 2.8, 0.4, 1.4, 1, c2); b.box(1.1, 3.4, 2.8, 0.4, 1.4, 1, c2);
}
/** Dreirad-Lieferwagen (Front +z) */
export function threeWheeler(b, col = 0x5a8aa8) {
  b.box(0, 1.2, 3, 4.2, 4.6, 3.6, col); b.box(0, 3.4, 4.85, 3.8, 2, 0.2, 0x2a3440, 'g'); b.box(0, 1.2, -2.4, 4.6, 1.4, 7.2, darker(col, 0.8)); b.box(0, 2.6, -2.4, 4.6, 2, 7, 0x9a7444);
  b.box(0, 0, 4.2, 0.8, 1.6, 1.6, 0x222222); for (const s of [1, -1]) b.box(s * 2, 0, -3, 0.8, 1.6, 1.6, 0x222222);
}
export function van(b, col = 0xf0f0ec, cool = false) {
  b.box(0, 1.2, 0, 7, 7.4, 18, col); b.box(0, 5, 8.6, 6.4, 2.6, 1, 0x2a3440, 'g'); b.box(0, 1.6, 9.05, 6.6, 1.6, 0.2, 0x3a3a3a);
  if (cool) b.box(0, 8.6, -6, 5, 1.6, 4, 0xd8d8d8, 'c');
  for (const z of [6, -6]) for (const s of [1, -1]) b.box(s * 3.4, 0, z, 1, 2.2, 2.2, 0x1e1e1e);
}
export function truck(b, col = 0x2f6a4a) {
  b.box(0, 1.6, 12, 8, 8, 7, col); b.box(0, 6, 15.6, 7.4, 3, 0.4, 0x2a3440, 'g');
  b.box(0, 2, -4, 8.6, 10, 24, 0xe8e4da); b.box(0, 7, 8.2, 8.7, 2, 0.3, col);
  for (const z of [12, -2, -10]) for (const s of [1, -1]) b.box(s * 3.8, 0, z, 1.2, 2.6, 2.6, 0x1e1e1e);
}
/** Kleiner Raupentraktor für steile Weinberge */
export function crawler(b, col = 0xc8402e) {
  for (const s of [1, -1]) b.box(s * 2.2, 0, 0, 1.4, 1.8, 7, 0x2a2a2a);
  b.box(0, 1.6, 0.6, 4, 2.6, 5, col); b.box(0, 4.2, -1, 2.6, 2.6, 2.4, 0x2a3440, 'g'); b.box(0, 4.2, 1.6, 0.4, 2.2, 0.4, 0x3a3a3a);
  b.box(0, 1.8, -4.4, 3.6, 2, 3, 0x9a7444);
}
/** Traubenvollernter (fährt über die Rebzeile) */
export function harvester(b, col = 0x3a7a3a) {
  for (const s of [1, -1]) { b.box(s * 4, 0, 3, 1.4, 2.4, 2.4, 0x1e1e1e); b.box(s * 4, 0, -3, 1.4, 2.4, 2.4, 0x1e1e1e); b.box(s * 4, 2, 0, 1.4, 9, 9, col); }
  b.box(0, 11, 0, 9.4, 3, 9, col); b.box(0, 14, 2, 4, 3.4, 3.4, 0x2a3440, 'g'); b.box(-2.5, 14, -2, 3, 2.4, 4, 0x9a2a4a);
}
/** Ernte-Drohne */
export function drone(b) {
  b.box(0, 0, 0, 2.4, 0.8, 2.4, 0x2a2a2e); for (const [x, z] of [[2, 2], [-2, 2], [2, -2], [-2, -2]]) { b.box(x * 0.7, 0.2, z * 0.7, 0.4, 0.3, 0.4, 0x2a2a2e); b.box(x, 0.6, z, 2.6, 0.12, 0.4, 0xd8d8d8); }
  b.box(0, -1.4, 0, 1.6, 1.2, 1.6, 0x9a7444);
}
export function bench(b) { b.box(0, 1.6, 0, 6, 0.4, 1.6, 0x8a6440); b.box(-2.4, 0, 0, 0.4, 1.6, 1.4, 0x3a3a3a); b.box(2.4, 0, 0, 0.4, 1.6, 1.4, 0x3a3a3a); }
export function umbrella(b, col = 0xf2eee4) { b.box(0, 0, 0, 0.4, 8, 0.4, 0xd8d8d0); b.box(0, 8, 0, 9, 0.6, 9, col); b.box(0, 8.6, 0, 6, 0.6, 6, col); b.box(0, 0, 0, 5, 3, 5, 0xe8e0d0); b.box(0, 3, 0, 5.4, 0.3, 5.4, 0xf4f0e8); }
export function barrel(b) { b.box(0, 0, 0, 3.4, 4, 3.4, 0x8a5a34); b.box(0, 0.6, 0, 3.6, 0.4, 3.6, 0x3a3a3c); b.box(0, 3, 0, 3.6, 0.4, 3.6, 0x3a3a3c); b.box(0, 1.6, 0, 3.8, 0.8, 3.8, 0x9a6a3e); }
export function steelTank(b, h = 14) { b.box(0, 0, 0, 1, 2, 1, 0x8a8a8a); b.box(0, 2, 0, 6, h, 6, 0xc8ccd0, 'c'); b.box(0, 2 + h, 0, 4.4, 1.4, 4.4, 0xb8bcc0, 'c'); b.box(0, 6, 3.05, 1.4, 1.4, 0.3, 0x4a4a4a); }
export function amphora(b) { b.box(0, 0, 0, 1.6, 1, 1.6, 0xa85a3a); b.box(0, 1, 0, 3.4, 4, 3.4, 0xb8643e); b.box(0, 5, 0, 2.2, 1.4, 2.2, 0xa85a3a); b.box(0, 6.4, 0, 1.4, 0.8, 1.4, 0xb8643e); }
export function crate(b, full = 0) { b.box(0, 0, 0, 2.4, 1.4, 1.8, 0xb08a58); if (full) b.box(0, 1.2, 0, 2, 0.6, 1.4, full); }

// ---------- Provence ----------
export const PROV_STONE = [0xe0d0b0, 0xd8c49e, 0xe6d8bc, 0xd0b890, 0xe8d2a8, 0xdcc8a4];
export const PROV_SHUT = [0x8a9ab8, 0x9a8ac0, 0x6a8a9a, 0xa8b8a0, 0x5a7a8a, 0xc8a85a];
/** Provenzalisches Haus aus Bruchstein, Holzläden in Pastell, Ziegeldach (Mönch-und-Nonne) */
export function provHouse(b, w, d, floors, color, seed = 1, o = {}) {
  const FH = 11, H = floors * FH, shut = pick(PROV_SHUT, seed, 3), roof = pick([0xc26a44, 0xb8603e, 0xcc7a4c, 0xb05a3a], seed, 4);
  b.box(0, -6, 0, w, 6 + 1, d, darker(color, 0.72));
  b.box(0, 1, 0, w, H - 1, d, color);
  for (let k = 0; k < (w * H) / 30; k++) b.box((R(seed, k) - 0.5) * (w - 2), 1 + R(seed, k + 99) * (H - 3), d / 2 + 0.05, 1.6 + R(seed, k + 7), 0.9, 0.2, darker(color, 0.88));   // Steine
  const cols = []; for (let x = -w / 2 + 4; x <= w / 2 - 4 + 0.01; x += 7) cols.push(x);
  const doorX = cols[Math.floor(R(seed, 5) * cols.length)] ?? 0;
  for (let f = 0; f < floors; f++) {
    const y = f * FH + 3;
    for (const x of cols) {
      if (f === 0 && x === doorX) { b.box(x, 1, d / 2 + 0.1, 3.6, 7, 0.4, shut); b.box(x, 8, d / 2 + 0.15, 4.4, 0.8, 0.4, 0xeee4d0); continue; }
      if (R(seed, x * 5 + f) < 0.22) continue;
      b.box(x, y, d / 2 + 0.1, 2.4, 4.2, 0.3, winNight(seed, x * 7 + f), 'w');
      b.box(x - 2, y, d / 2 + 0.3, 1.3, 4.2, 0.25, shut); b.box(x + 2, y, d / 2 + 0.3, 1.3, 4.2, 0.25, shut);
    }
  }
  if (R(seed, 21) > 0.55) { const vx = (R(seed, 22) - 0.5) * (w - 6); for (let k = 0; k < 6; k++) b.box(vx + (R(seed, k + 30) - 0.5) * 5, 1 + k * 2.6, d / 2 + 0.5, 4, 2.8, 1, k % 2 ? 0x5a7a3a : 0x6a8a44); }   // Weinranke an der Wand
  const rise = gable(b, w, d, H, 0.3, roof, 1.6, color);
  for (let x = -w / 2; x <= w / 2; x += 1.6) b.box(x, H + rise * 0.15, d / 2 + 1.3, 0.8, 0.8, 0.8, darker(roof, 0.85));   // Ziegelkante (Génoise)
  if (R(seed, 9) > 0.35) b.box(w / 4, H + 1, 0, 2, 5, 2, darker(color, 0.85));
  if (o.lavender) for (let x = -w / 2 + 2; x < w / 2 - 1; x += 3) b.box(x, 0, d / 2 + 2.2, 2, 2, 2, 0x8a6ac8);
}
/** Glockenturm mit schmiedeeisernem Glockenkäfig (typisch für die Provence) */
export function provChurch(b) {
  const W = 22, D = 38, Hn = 24, st = 0xe0d0b0;
  b.box(0, 0, 0, W, Hn, D, st); gable(b, W, D, Hn, 0.32, 0xc26a44, 1, st);
  b.box(0, 0, D / 2 + 0.2, 6, 10, 0.5, 0x6a4a32); b.box(0, 10, D / 2 + 0.3, 8, 1.6, 0.5, 0xeee4d0);
  b.box(0, 15, D / 2 + 0.2, 3, 3, 0.3, 0xffd48a, 'w');
  const tx = 0, tz = -D / 2 - 4, TH = 52; b.box(tx, 0, tz, 10, TH, 10, st); b.box(tx, TH - 10, tz + 5.1, 3, 5, 0.3, 0x2a2420); b.box(tx, TH, tz, 11, 1, 11, 0xeee4d0);
  // Eisenkäfig
  for (const [dx, dz] of [[4, 4], [-4, 4], [4, -4], [-4, -4]]) b.box(tx + dx * 0.8, TH + 1, tz + dz * 0.8, 0.4, 10, 0.4, 0x2a2a2c, 'm', { tilt: dz > 0 ? -0.25 : 0.25 });
  b.box(tx, TH + 5, tz, 3, 3, 3, 0xb08a3a, 'c'); b.box(tx, TH + 10.5, tz, 1.4, 0.5, 1.4, 0x2a2a2c); b.box(tx, TH + 11, tz, 0.3, 4, 0.3, 0x2a2a2c);
}
/** Platane mit gefleckter Rinde */
export function plane(b, seed = 1) {
  b.box(0, 0, 0, 2.6, 14, 2.6, 0xb8b098); b.box(0.6, 4, 1.35, 1, 3, 0.1, 0x8a8a70); b.box(-1.35, 8, 0, 0.1, 3, 1.4, 0x8a8a70);
  for (let k = 0; k < 7; k++) { const a = k * 0.9 + R(seed, 1), r = 3 + R(seed, k) * 4; b.box(Math.cos(a) * r, 14 + R(seed, k + 3) * 5, Math.sin(a) * r, 9, 5, 9, k % 2 ? 0x5a7a3a : 0x66843e); }
}
