// Residenz: Prunk-Anwesen am Meer, aus Teilen zusammengesetzt. Alles in Welt-Metern (boxM) bzw. Voxeln nach b.at().
import * as M from './models.js';
import { RES, RES_PARTS, RES_COLORS, CAR_COLORS } from '../sim/data.js';

const Y = RES.y;
const darker = (c, f) => (Math.round(((c >> 16) & 255) * f) << 16) | (Math.round(((c >> 8) & 255) * f) << 8) | Math.round((c & 255) * f);

/** Kuppel aus gestapelten Quadern (Mitte x/z, Fuß y, Radius r) */
function dome(b, x, y, z, r, col, acc) {
  for (let k = 0; k < 5; k++) { const w = r * 2 * Math.cos(k / 5 * Math.PI / 2); b.boxM(x, y + k * r * 0.22, z, w, r * 0.24, w, col); }
  b.boxM(x, y + r * 1.1, z, 0.25, r * 0.6, 0.25, acc, 'c'); b.boxM(x, y + r * 1.7, z, 0.45, 0.45, 0.45, acc, 'c');
}
/** Satteldach über einem Rechteck (Breite in x, Tiefe in z) */
function gable(b, x, y, z, w, d, col) {
  const s = 0.42, half = d / 2 + 0.6, len = half / Math.cos(s);
  b.boxM(x, y + Math.sin(s) * half / 2, z - half / 2, w + 1.2, 0.3, len, col, 'm', { tilt: s });
  b.boxM(x, y + Math.sin(s) * half / 2, z + half / 2, w + 1.2, 0.3, len, col, 'm', { tilt: -s });
}
/** Ein Gebäudeblock im gewählten Stil. Front zeigt nach +z (Meer). */
function block(b, style, x, z, w, d, floors, C, opts = {}) {
  const fh = style === 'modern' ? 3.6 : 4.2;
  for (let f = 0; f < floors; f++) {
    const y = Y + f * fh, ww = style === 'modern' && f ? w * 0.85 : w, ox = style === 'modern' && f ? w * 0.12 : 0;
    b.boxM(x + ox, y, z, ww, fh, d, C.wall);
    if (style === 'modern') {
      b.boxM(x + ox, y + 0.5, z + d / 2 + 0.05, ww - 1, fh - 1, 0.1, 0x8fc4d8, 'g');
      b.boxM(x + ox, y + fh - 0.25, z, ww + 0.6, 0.3, d + 0.6, darker(C.wall, 0.85));
      b.boxM(x + ox - ww / 2 - 0.05, y + 0.6, z, 0.1, fh - 1.2, d - 1.5, 0x8fc4d8, 'g');
    } else {
      // Fenster bzw. Bögen
      const n = Math.max(2, Math.floor(w / 3));
      for (let k = 0; k < n; k++) {
        const wx = x - w / 2 + (k + 0.5) * w / n;
        if (style === 'palast' && f === 0) { b.boxM(wx, y, z + d / 2 + 0.05, 1.6, 2.8, 0.12, 0x2a2420); b.boxM(wx, y + 2.8, z + d / 2 + 0.05, 1.1, 0.4, 0.14, 0x2a2420); b.boxM(wx, y + 3.2, z + d / 2 + 0.1, 2, 0.25, 0.2, C.acc); }
        else { b.boxM(wx, y + 1.2, z + d / 2 + 0.05, 1.1, 1.8, 0.12, 0x2f3a48, 'g'); b.boxM(wx, y + 1.05, z + d / 2 + 0.15, 1.4, 0.15, 0.3, darker(C.wall, 0.8)); }
      }
      b.boxM(x, y + fh - 0.2, z, w + 0.4, 0.25, d + 0.4, darker(C.wall, 0.88));
    }
  }
  const top = Y + floors * fh;
  if (style === 'palast') {
    for (let k = -w / 2; k <= w / 2; k += 1.2) for (const zz of [z - d / 2, z + d / 2]) b.boxM(x + k, top, zz, 0.6, 0.7, 0.4, C.wall);
    for (let k = -d / 2; k <= d / 2; k += 1.2) for (const xx of [x - w / 2, x + w / 2]) b.boxM(xx, top, z + k, 0.4, 0.7, 0.6, C.wall);
    if (opts.domes) for (const dx of opts.domes) dome(b, x + dx, top, z, Math.min(3.2, d / 4), C.roof, C.acc);
    b.boxM(x, Y + 0.02, z + d / 2 + 0.2, w * 0.7, 0.05, 0.25, C.acc);
  } else if (style === 'hacienda') {
    gable(b, x, top, z, w, d, C.roof);
    if (opts.arcade) {   // Arkaden vor dem Erdgeschoss
      for (let k = -w / 2 + 1; k <= w / 2 - 1; k += 3) b.boxM(x + k, Y, z + d / 2 + 1.6, 0.5, 3.6, 0.5, C.wall);
      b.boxM(x, Y + 3.6, z + d / 2 + 1.6, w, 0.35, 3.4, C.roof, 'm', { tilt: -0.12 });
    }
  } else {
    b.boxM(x + (floors > 1 ? w * 0.12 : 0), top, z, (floors > 1 ? w * 0.85 : w) + 0.8, 0.35, d + 0.8, C.roof);
    b.boxM(x, Y + 0.02, z + d / 2 + 1.2, w + 2, 0.06, 2.4, 0xd8d6cc);
  }
  return top;
}

function bigCat(b, x, z, rot, col, spot) {
  b.at(x, Y + 0.1, z, rot);
  b.box(0, 3, 0, 3.4, 3, 8, col); b.box(0, 4.2, 4.8, 3, 3, 3, col); b.box(0, 4, 6.6, 1.6, 1.2, 1, darker(col, 0.8));
  for (const [lx, lz] of [[-1.2, 2.6], [1.2, 2.6], [-1.2, -2.6], [1.2, -2.6]]) b.box(lx, 0, lz, 0.9, 3, 0.9, col);
  b.box(0, 4.6, -4.8, 0.6, 0.6, 4, col, 'm', { tilt: 0.5 });
  if (spot != null) for (let k = -3; k <= 3; k += 2) b.box(0, 6.05, k, 3.5, 0.1, 0.6, spot);
}
function flamingo(b, x, z, rot) {
  b.at(x, Y, z, rot);
  b.box(0, 0, 0, 0.3, 4, 0.3, 0xf08aa0); b.box(0.5, 0, 0, 0.3, 4, 0.3, 0xf08aa0);
  b.box(0.25, 4, 0, 2, 1.8, 3.2, 0xf6a0b4); b.box(0.25, 5.4, 1.4, 0.4, 3.2, 0.4, 0xf6a0b4); b.box(0.25, 8.4, 1.8, 0.8, 0.8, 1.2, 0xf6a0b4); b.box(0.25, 8.2, 2.6, 0.35, 0.35, 0.8, 0x2a2a2a);
}
function giraffe(b, x, z, rot) {
  b.at(x, Y, z, rot);
  const c = 0xe8b04a, p = 0x8a5a2a;
  for (const [lx, lz] of [[-1, 2], [1, 2], [-1, -2], [1, -2]]) b.box(lx, 0, lz, 0.8, 7, 0.8, c);
  b.box(0, 7, 0, 3, 3, 7, c); b.box(0, 9, 3, 1.4, 9, 1.4, c, 'm', { tilt: 0.25 }); b.box(0, 17.4, 5.2, 1.6, 1.6, 3, c);
  b.box(-0.5, 19, 4.6, 0.3, 1, 0.3, p); b.box(0.5, 19, 4.6, 0.3, 1, 0.3, p);
  for (const [px, py, pz] of [[1.55, 8, 1], [1.55, 8.4, -2], [-1.55, 8.2, 0], [-1.55, 7.8, 2.4], [0, 10.05, -1]]) b.box(px, py, pz, 0.1, 0.9, 1.2, p);
}

/** Baut die Residenz in den VoxelBuilder b. money = Kontostand (für den Tresor). */
export function buildResidenz(b, s) {
  const r = s.res, has = (id) => r.parts.includes(id);
  const C = { wall: RES_COLORS.wall[r.colors.wall][1], roof: RES_COLORS.roof[r.colors.roof][1], acc: RES_COLORS.accent[r.colors.accent][1], pool: RES_COLORS.pool[r.colors.pool][1] };
  const st = r.style, cx = (RES.x0 + RES.x1) / 2, gz = RES.z1;
  // Rasen und Mauer
  b.boxM(cx, Y, (RES.z0 + RES.z1) / 2, RES.x1 - RES.x0, 0.04, RES.z1 - RES.z0, 0x6aa040);
  // Die Außenmauer ist gemeinsam mit der Farm (farm.js). Hier: Privatstraße am Ostrand mit Laternen
  for (let z = RES.z1 - 1; z >= RES.z0; z -= 2) b.boxM(RES.service.x, Y + 0.03, z, 3, 0.06, 2, (z & 2) ? 0x5a5a5c : 0x545456);
  for (let z = RES.z1 - 4; z >= RES.z0 + 2; z -= 8) { b.boxM(RES.x1 - 0.6, Y, z, 0.2, 2.6, 0.2, 0x2a2a2a); b.boxM(RES.x1 - 0.6, Y + 2.6, z, 0.45, 0.45, 0.45, 0xfff0b0, 'e'); }
  if (has('haus')) {
    const floors = has('aufstockung') ? 3 : 2, fh = st === 'modern' ? 3.6 : 4.2;
    const top = block(b, st, -154, 50, 22, 14, floors, C, { domes: has('grosskuppel') ? [-8, 8] : [-5, 5], arcade: true });
    if (has('aufstockung')) for (const z of [43, 57]) { b.boxM(-154, Y + 2 * fh, z + (z > 50 ? 0.7 : -0.7), 22.6, 0.25, 1.4, C.acc); for (let x = -164.5; x <= -143.5; x += 1.5) b.boxM(x, Y + 2 * fh + 0.25, z + (z > 50 ? 1.3 : -1.3), 0.15, 1, 0.15, C.acc, 'c'); }
    if (has('grosskuppel')) {
      const ty = st === 'hacienda' ? top + 3.2 : top;
      b.boxM(-154, ty, 50, 9, 2.4, 9, C.wall); for (let k = -4; k <= 4; k += 2) for (const z of [45.45, 54.55]) b.boxM(-154 + k, ty + 0.6, z, 0.8, 1.4, 0.12, 0x2f3a48, 'g');
      if (st === 'modern') { for (let k = 0; k < 5; k++) { const w = 8.6 * Math.cos(k / 5 * Math.PI / 2); b.boxM(-154, ty + 2.4 + k * 0.9, 50, w, 0.95, w, 0xbfe4ee, 'g'); } }
      else dome(b, -154, ty + 2.4, 50, 4.3, C.roof, C.acc);
    }
    if (has('goldfassade')) {
      const gold = 0xd8b04a;
      for (let x = -164.6; x <= -143.4; x += 2.65) b.boxM(x, Y, 57.15, 0.45, floors * fh, 0.3, gold, 'c');
      for (let f = 1; f <= floors; f++) b.boxM(-154, Y + f * fh - 0.35, 57.2, 22.4, 0.3, 0.4, gold, 'c');
      b.boxM(-154, Y + 2.8, 57.4, 3.6, 0.5, 0.4, gold, 'c'); b.boxM(-154, Y + 3.3, 57.4, 1.4, 1.4, 0.3, gold, 'c');
    }
    if (has('illumination')) {
      for (let x = -164; x <= -144; x += 2.5) { b.boxM(x, Y, 57.9, 0.5, 0.3, 0.5, 0x2a2a2a); b.boxM(x, Y + 0.3, 57.9, 0.35, 0.12, 0.35, 0xfff0b0, 'e'); }
      for (let f = 0; f < floors; f++) for (let x = -163; x <= -145; x += 2.75) b.boxM(x, Y + f * fh + 1.5, 57.12, 1, 1.3, 0.05, 0xffd890, 'e');
      for (const z of [43, 57]) b.boxM(-154, top + 0.05, z, 22, 0.1, 0.1, 0xfff0b0, 'e');
    }
    b.boxM(-154, Y, 57.6, 3, 0.3, 1.6, 0xe8e4da); b.boxM(-154, Y, 57.05, 2.2, 3, 0.1, st === 'modern' ? 0x2a2f3a : 0x5a3a22);
    if (has('dachbar')) {
      const ty = st === 'hacienda' ? top - 4.2 + 4.2 : top + 0.35;
      if (st === 'hacienda') { b.boxM(-154, Y + 8.4, 59.5, 14, 0.3, 4, 0xd8c59a); }
      const by = st === 'hacienda' ? Y + 8.7 : ty, bz = st === 'hacienda' ? 59.5 : 50;
      b.boxM(-157, by, bz, 4, 1.1, 1.2, darker(C.acc, 0.8)); b.boxM(-157, by + 1.1, bz, 4.2, 0.15, 1.4, 0x2a2a2a);
      for (let k = 0; k < 3; k++) { b.boxM(-151 + k * 2, by, bz - 1, 1.4, 0.5, 1.4, 0xf2f2f2); }
      b.boxM(-150, by, bz + 1.5, 0.12, 2.6, 0.12, 0x9a9a92, 'c'); b.boxM(-150, by + 2.6, bz + 1.5, 2.6, 0.15, 2.6, C.acc);
      for (let k = -5; k <= 5; k++) b.boxM(-154 + k, by + 2.4, bz - 2, 0.2, 0.2, 0.2, [0xfff0b0, 0xff8ad0, 0x8ad0ff][(k + 6) % 3], 'e');
    }
    if (has('ostfluegel')) { block(b, st, -137.5, 51, 9, 12, st === 'modern' ? 1 : 2, C, { domes: [0], arcade: false }); }
    if (has('westfluegel')) { block(b, st, -170.5, 51, 9, 12, st === 'modern' ? 1 : 2, C, { domes: [0], arcade: false }); }
    if (has('turm')) {
      const tx = -145, tz = 45, th = 16;
      b.boxM(tx, Y, tz, 4, th, 4, C.wall); for (let k = 2; k < th; k += 3) b.boxM(tx, Y + k, tz + 2.05, 0.9, 1.4, 0.1, 0x2f3a48, 'g');
      if (st === 'palast') dome(b, tx, Y + th, tz, 2.4, C.roof, C.acc);
      else if (st === 'hacienda') { b.boxM(tx, Y + th, tz, 4.8, 0.4, 4.8, C.roof); for (let k = 0; k < 4; k++) b.boxM(tx, Y + th + 0.4 + k * 0.6, tz, 4 - k, 0.6, 4 - k, C.roof); }
      else { b.boxM(tx, Y + th, tz, 4.6, 2.6, 4.6, 0x8fc4d8, 'g'); b.boxM(tx, Y + th + 2.6, tz, 5, 0.3, 5, C.roof); }
      b.boxM(tx + 1.5, Y + th + 2.8, tz, 0.1, 3, 0.1, 0xc0c0c0, 'c'); b.boxM(tx + 2.2, Y + th + 5, tz, 1.4, 0.9, 0.06, C.acc);
    }
  } else if (r.owned) {
    // Baustelle
    b.boxM(-154, Y, 50, 22, 0.3, 14, 0x9a9a92); b.at(-150, Y, 48, 0); b.box(0, 0, 0, 1, 40, 1, 0xf4b23a); b.box(-12, 40, 0, 32, 1, 1, 0xf4b23a);
    b.at(-160, Y, 50, 0); for (let k = 0; k < 6; k++) b.box((k % 3) * 5, Math.floor(k / 3) * 3, 0, 4, 3, 8, 0xc8a070);
  }
  // Wasser
  if (has('pool') && !has('infinity')) { b.boxM(-154, Y, 64, 16, 0.4, 8, 0xe8e4da); b.boxM(-154, Y + 0.05, 64, 14, 0.4, 6, C.pool, 'g'); for (let k = -2; k <= 2; k++) b.boxM(-154 + k * 3, Y, 69.2, 1.2, 0.5, 2, 0xffffff); }
  if (has('infinity')) {
    b.boxM(-154, Y, 66, 24, 0.5, 10, 0xe8e4da); b.boxM(-154, Y + 0.1, 66, 22, 0.45, 8, C.pool, 'g'); b.boxM(-154, Y + 0.1, 70.9, 22, 0.42, 0.2, 0xbfe8f0, 'g');
    b.boxM(-166, Y, 64, 3, 4.5, 3, 0x8a8478); b.boxM(-164.4, Y + 0.5, 64, 0.2, 4, 1.8, 0x8ad8f0, 'g'); b.boxM(-164.2, Y + 0.3, 64, 1, 0.3, 2.4, 0xe8f8ff, 'e');
    for (let k = -3; k <= 3; k++) { b.boxM(-154 + k * 3, Y, 72.4, 1.2, 0.5, 2, 0xffffff); b.boxM(-154 + k * 3, Y + 0.5, 73.2, 1.2, 0.6, 0.4, 0xffffff, 'm', { tilt: -0.5 }); }
  }
  if (has('lagune')) {
    for (const [x, z, w, d] of [[-134, 76, 16, 10], [-134, 76, 12, 14], [-131, 72, 8, 6]]) b.boxM(x, Y - 0.1, z, w, 0.35, d, C.pool, 'g');
    b.boxM(-134, Y, 77, 5, 0.6, 5, 0xe6d2a0); b.at(-134, Y + 0.6, 77, 0); M.palm(b, 22, 7); b.at(-133, Y + 0.6, 78, 1); M.palm(b, 17, 3);
    b.boxM(-139.5, Y + 0.45, 77, 6, 0.2, 1.4, 0x8a6440); b.boxM(-139.5, Y + 0.65, 76.3, 6, 0.6, 0.1, 0x6a4a2e); b.boxM(-139.5, Y + 0.65, 77.7, 6, 0.6, 0.1, 0x6a4a2e);
  }
  // Eingang
  if (has('auffahrt')) { b.boxM(-154, Y + 0.02, 79, 5, 0.06, 22, 0xe8e4da); for (let z = 70; z <= 89; z += 2) b.boxM(-154, Y + 0.09, z, 5, 0.02, 0.1, 0xc8c4b8); }
  if (has('palmen')) for (let z = 72; z <= 88; z += 4) for (const x of [-158.5, -149.5]) { b.at(x, Y, z, z); M.palm(b, 20 + (z % 8), z + x); }
  if (has('brunnen')) {
    b.boxM(-154, Y, 80, 6, 0.9, 6, 0xe8e4da); b.boxM(-154, Y + 0.2, 80, 5.2, 0.75, 5.2, C.pool, 'g'); b.boxM(-154, Y, 80, 1.4, 2.2, 1.4, 0xe8e4da);
    b.at(-154, Y + 2.2, 80, Math.PI); b.box(0, 0, 0, 3, 2.4, 5, 0xd8b04a, 'c'); b.box(0, 1.6, -2.6, 2.6, 3, 2.4, 0xd8b04a, 'c'); b.box(0, 3, -3.2, 3.4, 2.6, 2.4, 0xc89a3a, 'c');
    for (const [lx, lz] of [[-1, -1.5], [1, -1.5], [-1, 1.5], [1, 1.5]]) b.box(lx, -1.5, lz, 0.8, 1.6, 0.8, 0xd8b04a, 'c');
    b.box(0, 3, -4.6, 0.6, 0.6, 2, 0x8ad8f0, 'g', { tilt: 0.6 });
  }
  if (has('tor')) {
    for (const x of [-158.2, -149.8]) { b.boxM(x, Y, gz, 1.4, 4.4, 1.4, C.wall); b.boxM(x, Y + 4.4, gz, 1.7, 0.4, 1.7, C.acc); b.boxM(x, Y + 4.8, gz, 0.8, 0.8, 0.8, C.acc, 'c'); }
    for (let k = -3; k <= 3; k += 0.6) b.boxM(-154 + k, Y, gz, 0.1, 3.2 + Math.cos(k / 3 * 1.5) * 0.6, 0.1, 0x1a1a1a);
    b.boxM(-154, Y + 3.6, gz, 7.4, 0.2, 0.15, 0x1a1a1a); b.boxM(-154, Y + 4.2, gz + 0.1, 1.6, 1.6, 0.12, C.acc, 'c'); b.boxM(-154, Y + 4.5, gz + 0.2, 0.8, 0.8, 0.1, C.roof);
  }
  if (has('torhaus')) { b.boxM(-145, Y, 86.5, 4, 3, 3, C.wall); b.boxM(-145, Y + 3, 86.5, 4.6, 0.3, 3.6, C.roof); b.boxM(-145, Y + 1.2, 88.05, 2.6, 1.2, 0.1, 0x2f3a48, 'g'); b.boxM(-149.5, Y + 1, 88.5, 0.3, 1, 0.3, 0x5a5a5a); b.boxM(-151.5, Y + 1.9, 88.5, 4, 0.15, 0.15, 0xc0392b); }
  if (has('labyrinth')) {
    b.boxM(-176, Y, 76, 14, 0.05, 14, 0xc8ad7a);
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
      const x = -183 + i * 2.33, z = 69 + j * 2.33, h = (i + j * 3) % 4;
      if (i === 0 || i === 6 || j === 0 || j === 6 ? !(j === 6 && i === 3) && !(j === 0 && i === 3) : h < 2) b.boxM(x, Y, z, 2.33, 1.8, 2.33, 0x2f6a2a);
    }
  }
  if (has('rosen')) for (let k = 0; k < 3; k++) { b.boxM(-176, Y, 60 + k * 2.2, 10, 0.4, 1.4, 0x5a3a22); for (let x = -180.5; x <= -171.5; x += 1) b.boxM(x, Y + 0.4, 60 + k * 2.2, 0.7, 0.6, 0.7, k === 1 ? 0xf2f2f2 : C.acc === 0xd8b04a ? 0xc0392b : C.acc); }
  // Extras
  if (has('garage')) {
    b.boxM(-174, Y, 32.5, 24, 4.6, 7, st === 'modern' ? 0xd8d6cc : C.wall); b.boxM(-174, Y + 4.6, 32.5, 24.6, 0.4, 7.6, C.roof);
    b.boxM(-174, Y + 0.3, 36.05, 22, 3.8, 0.1, 0x8fc4d8, 'g'); b.boxM(-174, Y, 40.5, 25, 0.05, 6, 0x3a3a3c);
    r.cars.forEach((c, i) => { const x = -184.5 + i * 3, col = CAR_COLORS[c.color][1]; b.at(x, Y, 40.5, Math.PI); if (c.type === 'sport') M.sportsCar(b, col); else if (c.type === 'suv') { M.pickup(b, col); b.box(0, 4.2, -4.5, 6.8, 3.2, 7.2, col); } else M.pickup(b, col); });
  }
  if (has('helipad')) {
    const hx = -127, hz = 50;
    b.boxM(hx, Y, hz, 8, 0.3, 8, 0x2a2f3a); b.boxM(hx, Y + 0.3, hz, 7.2, 0.04, 7.2, 0xffffff); b.boxM(hx, Y + 0.3, hz, 6.6, 0.06, 6.6, 0x2a2f3a);
    b.boxM(hx - 1.1, Y + 0.36, hz, 0.45, 0.04, 3, 0xffffff); b.boxM(hx + 1.1, Y + 0.36, hz, 0.45, 0.04, 3, 0xffffff); b.boxM(hx, Y + 0.36, hz, 2.2, 0.04, 0.45, 0xffffff);
    for (const [ax, az] of [[-3.8, -3.8], [3.8, -3.8], [-3.8, 3.8], [3.8, 3.8]]) b.boxM(hx + ax, Y + 0.3, hz + az, 0.3, 0.25, 0.3, 0xfff0b0, 'e');
    b.at(hx, Y + 0.35, hz, 0.4); M.helicopter(b);
  }
  if (has('katzen')) {
    b.boxM(-155, Y, 33.5, 10, 0.05, 8, 0xc8ad7a); b.boxM(-157, Y, 31, 3, 1.4, 2.5, 0x8a8478);
    for (let k = -5; k <= 5; k += 1) for (const z of [29.5, 37.5]) b.boxM(-155 + k, Y, z, 0.12, 3, 0.12, 0x3a3a3a);
    for (let k = -4; k <= 4; k += 1) for (const x of [-160, -150]) b.boxM(x, Y, 33.5 + k, 0.12, 3, 0.12, 0x3a3a3a);
    b.boxM(-155, Y + 1, 37.55, 9.6, 2, 0.06, 0xbfe0f0, 'g');
    bigCat(b, -153, 34, 0.6, 0xf08a2a, 0x1a1a1a); bigCat(b, -157.5, 35, -1.2, 0x1e1e22, null);
  }
  if (has('flamingos')) {
    b.boxM(-144, Y, 33.5, 8, 0.05, 8, 0x8ab060); b.boxM(-144, Y + 0.02, 34, 5.6, 0.25, 5, 0x4ab0c0, 'g');
    for (const [x, z, rr] of [[-145.5, 33, 0.3], [-143, 35, -0.5], [-142.5, 32.4, 1.2], [-146, 35.5, 2], [-144, 34, -1.5]]) flamingo(b, x, z, rr);
    for (let k = -4; k <= 4; k += 2) for (const z of [29.5, 37.5]) b.boxM(-144 + k, Y, z, 0.15, 1, 0.15, 0x8a6440);
  }
  if (has('giraffen')) {
    b.boxM(-130.5, Y, 34, 13, 0.05, 9, 0xc8ad7a); b.at(-126, Y, 32, 0); M.oliveTree(b, 3, 1.4);
    for (let k = -6; k <= 6; k += 2) for (const z of [29.5, 38.5]) b.boxM(-130.5 + k, Y, z, 0.2, 1.8, 0.2, 0x8a6440);
    b.boxM(-130.5, Y + 1.2, 38.5, 13, 0.15, 0.1, 0x8a6440);
    giraffe(b, -133, 34, 0.5); giraffe(b, -129, 33, -0.8);
  }
  if (has('tresor')) {
    const tx = -128, tz = 64, n = Math.min(48, Math.floor(Math.max(0, s.cash) / 100000));
    b.boxM(tx, Y, tz, 7, 0.4, 7, 0x8a8478);
    for (const [x, z] of [[-3.3, -3.3], [3.3, -3.3], [-3.3, 3.3], [3.3, 3.3]]) b.boxM(tx + x, Y + 0.4, tz + z, 0.3, 3.4, 0.3, C.acc, 'c');
    b.boxM(tx, Y + 3.8, tz, 6.6, 0.08, 6.6, 0xcfeaf5, 'g'); for (const [x, z, w, d] of [[0, -3.4, 7.2, 0.4], [0, 3.4, 7.2, 0.4], [-3.4, 0, 0.4, 7.2], [3.4, 0, 0.4, 7.2]]) b.boxM(tx + x, Y + 3.8, tz + z, w, 0.3, d, C.acc, 'c');
    for (const [x, z, w, d] of [[0, -3.3, 6.6, 0.08], [0, 3.3, 6.6, 0.08], [-3.3, 0, 0.08, 6.6], [3.3, 0, 0.08, 6.6]]) b.boxM(tx + x, Y + 0.4, tz + z, w, 3.4, d, 0xcfeaf5, 'g');
    for (let k = 0; k < n; k++) { const gx = k % 4, gz2 = Math.floor(k / 4) % 4, lay = Math.floor(k / 16); const gold = (k % 5) === 4;
      b.boxM(tx - 2.1 + gx * 1.4, Y + 0.4 + lay * 0.55, tz - 2.1 + gz2 * 1.4, 1.1, 0.5, gold ? 0.5 : 0.7, gold ? 0xd8b04a : 0x4a8a3a, gold ? 'c' : 'm'); }
  }
}
