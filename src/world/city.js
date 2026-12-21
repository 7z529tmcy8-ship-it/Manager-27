// Welt 8 San Delgado: dichte Stadt im Raster. Zentrum mit Kirche und Platz, Hangviertel aus Backstein, Industrie,
// Strandpromenade, Villen am Berg, Stadtrand mit Kakteen und Autobahn. Alles aus Quadern, nach Stücken gesammelt.

import * as M from './models.js';
import { CITY, cityCell, district, coastZ, riverX, riverHalf, waterAt, rnd, fbm, HALF, highwayY, PLAZAS, inFarm, inParcel, roadAt, HW_EXITS, atExit } from './map.js';

const PAL = {
  putz: [0xd8bc8a, 0xe7dfca, 0xe3bd63, 0x58a99e, 0xd68b80, 0x6595b6, 0xc46b45, 0xd9a56b, 0xe8c9a0, 0x8fb8a0],
  brick: [0xb65c3e, 0xa84e34, 0xb06040, 0x9e5236],
  beton: [0x99978c, 0xa8a69a, 0x8e8c82],
  roofTile: 0xc46b45, trim: 0xf2ead8, dark: 0x2a2a2e, mural: [0xe3bd63, 0x58a99e, 0xd68b80, 0x6595b6, 0xc0392b, 0x3a8a5a, 0xf28c3a],
  awning: [0xc0392b, 0x2f8a5a, 0xe3bd63, 0x2f5fa8, 0xd68b80, 0xf28c3a],
};
const pick = (arr, r) => arr[Math.floor(r * arr.length) % arr.length];
const darker = M.darker;

/**
 * Baut die Stadt. ctx: { chunkOf, smallOf, free, mark, tileTop, houses }
 * Gibt Kennzahlen und Wegpunkte (für späteres Stadtleben) zurück.
 */
export function buildCity(ctx) {
  const { chunkOf, smallOf, free, mark, tileTop, houses } = ctx;
  const t0 = performance.now();
  let n = 0;
  const lamps = [], plazaSpots = [], acSpots = [];
  let pending = [];

  // ---------- Kirche mit Glockenturm am Hauptplatz ----------
  const P0 = PLAZAS[0];
  { const x = P0.x, z = P0.z - P0.d / 2 - 9, y = tileTop(x, z), b = chunkOf(x, z);
    church(b, smallOf(x, z), x, y, z); mark(x, z, 10); houses.push({ x, z, r: 10, floors: 4 }); }

  // ---------- Häuser je Block ----------
  const { S, ox, oz } = CITY;
  for (let j = Math.floor((-HALF - oz) / S); j <= Math.ceil((HALF - oz) / S); j++) for (let i = Math.floor((-HALF - ox) / S); i <= Math.ceil((HALF - ox) / S); i++) {
    const bx0 = i * S + ox, bz0 = j * S + oz, cxm = bx0 + S / 2, czm = bz0 + S / 2;
    const D = district(cxm, czm); if (D === 'rand' || D === 'meer') continue;
    // Innenfläche des Blocks (Straße liegt am unteren Rand jeder Zelle)
    const c = cityCell(cxm, czm); if (c.street) continue;
    const sw = c.sw, x0 = bx0 + sw + 0.8, z0 = bz0 + sw + 0.8, x1 = bx0 + S - 0.8, z1 = bz0 + S - 0.8;
    const seed = i * 131 + j * 71;
    if (D === 'industrie') { industryBlock(x0, z0, x1, z1, seed); continue; }
    if (D === 'berg') { villaBlock(x0, z0, x1, z1, seed); continue; }
    rowBlock(x0, z0, x1, z1, D, seed);
  }

  /** Reihenhäuser rund um den Block, Hof in der Mitte */
  function rowBlock(x0, z0, x1, z1, D, seed) {
    pending = [];
    const dep = D === 'hang' ? 7 + rnd(seed, 3) * 3 : 8 + rnd(seed, 4) * 3;
    const sides = [
      { ax: x0, az: z0, bx: x1, bz: z0, rot: Math.PI },          // Nordseite, Front nach Norden (−z)
      { ax: x0, az: z1, bx: x1, bz: z1, rot: 0 },                // Südseite, Front nach Süden (+z)
      { ax: x0, az: z0 + dep, bx: x0, bz: z1 - dep, rot: -Math.PI / 2 },   // Westseite
      { ax: x1, az: z0 + dep, bx: x1, bz: z1 - dep, rot: Math.PI / 2 },    // Ostseite
    ];
    for (const [si, sd] of sides.entries()) {
      const len = Math.hypot(sd.bx - sd.ax, sd.bz - sd.az); if (len < 5) continue;
      const ux = (sd.bx - sd.ax) / len, uz = (sd.bz - sd.az) / len, nx = Math.sin(sd.rot), nz = Math.cos(sd.rot);
      let s = 0, k = 0;
      while (s < len - 4) {
        const w = Math.min(len - s, (D === 'hang' ? 5 : 6) + Math.floor(rnd(seed + k, si) * 4) * 1.5);
        const mx = sd.ax + ux * (s + w / 2) - nx * dep / 2, mz = sd.az + uz * (s + w / 2) - nz * dep / 2;
        s += w; k++;
        if (!free(mx, mz, 1)) continue; if ( !free(mx + ux * (w / 2 - 1), mz + uz * (w / 2 - 1), 0.5) || !free(mx - ux * (w / 2 - 1), mz - uz * (w / 2 - 1), 0.5) || waterAt(mx, mz)) continue;
        if (Math.abs(tileTop(mx - ux * w / 2, mz - uz * w / 2) - tileTop(mx + ux * w / 2, mz + uz * w / 2)) > 0.6) continue;
        const r = rnd(mx * 1.7, mz * 2.3);
        const floors = D === 'zentrum' ? 2 + Math.floor(r * 2.2) : D === 'kueste' ? 1 + Math.floor(r * 2.2) : D === 'hang' ? 1 + Math.floor(r * 3.3) : 1 + Math.floor(r * 3);
        const along = Math.abs(ux) > 0.5;          // Front liegt an der langen Kante
        const W = along ? w - 0.15 : dep, Dd = along ? dep : w - 0.15;
        house(mx, tileTop(mx, mz), mz, along ? w - 0.15 : w - 0.15, dep, Math.min(4, floors), sd.rot, D, seed * 7 + k * 13 + si);
        void W; void Dd;
      }
    }
    for (const [px, pz, pr] of pending) mark(px, pz, pr); pending = [];
    // Innenhof: Baum, Wäscheleine oder Fußballplatz (Hangviertel)
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, iw = x1 - x0 - dep * 2, id = z1 - z0 - dep * 2;
    if (iw > 4 && id > 4 && free(cx, cz, 1.5)) {
      const b = smallOf(cx, cz), y = tileTop(cx, cz), r = rnd(cx, cz);
      if (D === 'hang' && r < 0.18 && iw > 9 && id > 7) { soccer(b, cx, y, cz, Math.min(14, iw - 1), Math.min(9, id - 1)); }
      else if (r < 0.55) { b.at(cx, y, cz, r * 6); if (D === 'kueste') M.palm(b, 18 + Math.floor(r * 10), Math.floor(r * 99)); else bloomTree(b, r); b.at(0, 0, 0, 0); }
      else if (r < 0.8) { b.boxM(cx, y + 0.02, cz, iw - 1, 0.06, id - 1, 0xc46b45); b.boxM(cx - 1.5, y, cz, 0.12, 2.2, 0.12, 0x5a5a5a); b.boxM(cx + 1.5, y, cz, 0.12, 2.2, 0.12, 0x5a5a5a); b.boxM(cx, y + 2.1, cz, 3, 0.03, 0.03, 0xdddddd); for (let q = 0; q < 4; q++) b.boxM(cx - 1.1 + q * 0.7, y + 1.5, cz, 0.5, 0.6, 0.04, pick(PAL.mural, rnd(q, cx))); }
    }
  }

  /** Ein Stadthaus. Front zeigt in Richtung rot (0 = +z). */
  function house(x, y, z, w, d, floors, rot, D, seed) {
    const b = chunkOf(x, z), sb = smallOf(x, z), r1 = rnd(seed, 1), r2 = rnd(seed, 2), r3 = rnd(seed, 3);
    const brick = D === 'hang' && r1 < 0.7, fh = 3, H = floors * fh + 0.3;
    const col = brick ? pick(PAL.brick, r2) : D === 'industrie' ? pick(PAL.beton, r2) : pick(PAL.putz, r2);
    b.at(x, y, z, rot, 1); sb.at(x, y, z, rot, 1);
    b.box(0, 0, 0, w, H, d, col);
    b.box(0, 0, 0, w + 0.06, 0.45, d + 0.06, darker(col, 0.78));                                  // Sockel
    if (!brick) for (let f = 1; f < floors; f++) b.box(0, f * fh, d / 2 + 0.03, w, 0.18, 0.08, darker(col, 0.86));   // Geschossband
    else for (let f = 1; f <= floors; f++) b.box(0, f * fh - 0.1, 0, w + 0.04, 0.2, d + 0.04, 0x99978c);            // Betondecken sichtbar
    // Dach: Brüstung, bei manchen Ziegel-Vordach
    b.box(0, H, 0, w, 0.12, d, darker(col, 0.7));
    for (const [px, pz, pw, pd] of [[0, d / 2 - 0.12, w, 0.24], [0, -d / 2 + 0.12, w, 0.24], [w / 2 - 0.12, 0, 0.24, d], [-w / 2 + 0.12, 0, 0.24, d]]) b.box(px, H, pz, pw, 0.55, pd, darker(col, 0.92));
    if ((D === 'zentrum' || D === 'kueste') && r3 < 0.35) b.box(0, H - 0.4, d / 2 + 0.45, w + 0.2, 0.18, 1.1, PAL.roofTile, 'm', { tilt: -0.35 });
    // Fenster vorn je Geschoss, Tür unten
    const nw = Math.max(1, Math.floor(w / 2.3));
    for (let f = 0; f < floors; f++) for (let k = 0; k < nw; k++) {
      const wx = -w / 2 + (k + 0.5) * w / nw;
      if (f === 0 && k === Math.floor(nw / 2)) { b.box(wx, 0.05, d / 2 + 0.02, 1.1, 2.15, 0.1, 0x5a3a26); continue; }
      b.box(wx, f * fh + 0.95, d / 2 + 0.02, 0.9, 1.25, 0.08, 0x2a3440, 'w');
      if (!brick && r1 > 0.55) sb.box(wx, f * fh + 0.85, d / 2 + 0.06, 1.15, 0.12, 0.12, PAL.trim);
      if (f > 0 && r3 > 0.7 && k % 2 === 0) { sb.box(wx, f * fh + 0.45, d / 2 + 0.4, 1.3, 0.12, 0.8, darker(col, 0.8)); sb.box(wx, f * fh + 0.57, d / 2 + 0.78, 1.3, 0.55, 0.05, 0x2a2a2a); if (rnd(seed, k) < 0.5) sb.box(wx + 0.4, f * fh + 0.57, d / 2 + 0.5, 0.35, 0.35, 0.35, 0x3a8a3a); }
    }
    // Klimagerät unter einem Fenster der Straßenseite (Ventilator dreht sich, siehe citylife)
    if (floors >= 2 && rnd(seed, 5) < 0.55) for (let f = 1; f < floors; f++) {
      if (rnd(seed, 6 + f) > 0.6) continue;
      const k = nw > 1 ? 1 + Math.floor(rnd(seed, 9 + f) * (nw - 1)) : 0; if (r3 > 0.7 && k % 2 === 0) continue;
      const lx = -w / 2 + (k + 0.5) * w / nw, ly = f * fh + 0.2, lz = d / 2 + 0.3, c = Math.cos(rot), s = Math.sin(rot);
      acSpots.push({ x: x + lx * c + lz * s, y: y + ly, z: z - lx * s + lz * c, yaw: rot });
    }
    // Hinten und seitlich ein paar Fenster
    for (let f = 0; f < floors; f++) { b.box(0, f * fh + 0.95, -d / 2 - 0.02, 0.9, 1.2, 0.08, 0x2a3440, 'w'); if (r2 > 0.5) b.box(w / 2 + 0.02, f * fh + 0.95, 0, 0.08, 1.2, 0.9, 0x2a3440, 'w'); }
    // Laden im Erdgeschoss mit Markise (Zentrum, Küste)
    if ((D === 'zentrum' || D === 'kueste') && r1 < 0.55) { b.box(0, 0.05, d / 2 + 0.03, w * 0.7, 2.3, 0.08, 0x3a4a58, 'w'); sb.box(0, 2.45, d / 2 + 0.7, w * 0.8, 0.12, 1.4, pick(PAL.awning, r3), 'm', { tilt: -0.25 }); }
    // Wandbild an der Seite
    if (r3 < 0.12 && w > 5) { const mc = pick(PAL.mural, r2); sb.box(-w / 2 - 0.03, 0.8, 0, 0.06, Math.min(H - 1.2, 4), d * 0.7, mc); sb.box(-w / 2 - 0.05, 1.6, d * 0.1, 0.06, 1.2, d * 0.3, pick(PAL.mural, r1)); }
    // Dachaufbauten: Wassertank, Schüssel, Klimagerät, Dachterrasse, Bewehrung (Hang)
    if (r1 < 0.6) { sb.box(-w / 4, H, -d / 4, 1, 1.2, 1, 0x1e1e20); sb.box(-w / 4, H + 1.2, -d / 4, 0.7, 0.15, 0.7, 0x2a2a2a); }
    if (r2 < 0.35) { sb.box(w / 4, H, d / 4, 0.12, 0.6, 0.12, 0x9a9a9a); sb.box(w / 4, H + 0.6, d / 4, 0.7, 0.7, 0.08, 0xdddddd, 'm', { tilt: 0.5 }); }
    if (r3 > 0.45) sb.box(w / 2 + 0.3, fh * Math.max(0, floors - 1) + 1.8, d / 4, 0.55, 0.5, 0.7, 0xd8d8d0);
    if (D === 'hang' && r2 > 0.6) for (const [px, pz] of [[-w / 2 + 0.3, -d / 2 + 0.3], [w / 2 - 0.3, -d / 2 + 0.3], [-w / 2 + 0.3, d / 2 - 0.3], [w / 2 - 0.3, d / 2 - 0.3]]) sb.box(px, H, pz, 0.25, 1.2, 0.25, 0x8a8a84);
    if (r2 > 0.8 && floors >= 2) { sb.box(0, H + 1.6, 0, w - 1, 0.1, 0.1, 0xdddddd); sb.box(0, H + 0.55, -d / 2 + 0.6, w * 0.6, 1.6, 0.05, 0xe8e0d0); for (let q = 0; q < 3; q++) sb.box(-w / 4 + q, H + 1.05, 0, 0.6, 0.5, 0.04, pick(PAL.mural, rnd(q, seed))); }
    else if (r1 > 0.75) { sb.box(0, H + 0.55, d / 2 - 1.2, 3, 0.08, 1.8, 0xe3bd63); for (const sx of [-1.4, 1.4]) sb.box(sx, H, d / 2 - 1.2, 0.1, 2.4, 0.1, 0x6a4a30); sb.box(0, H + 2.4, d / 2 - 1.2, 3.2, 0.1, 2, 0xe8e0d0); }
    b.at(0, 0, 0, 0); sb.at(0, 0, 0, 0);
    pending.push([x, z, Math.min(w, d) / 2 - 0.6]); houses.push({ x, z, r: Math.min(w, d) / 2, floors }); n++;
  }

  function industryBlock(x0, z0, x1, z1, seed) {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (!free(cx, cz, 4)) return;
    const y = tileTop(cx, cz), b = chunkOf(cx, cz), sb = smallOf(cx, cz), r = rnd(seed, 9), kind = Math.floor(rnd(seed, 11) * 3);
    b.boxM(cx, y + 0.02, cz, w, 0.06, d, 0x6a6b6d);                         // Asphalthof
    const halls = kind === 1 ? [[x0 + w * 0.28, z0 + d * 0.3, w * 0.5, d * 0.5], [x0 + w * 0.72, z0 + d * 0.7, w * 0.5, d * 0.5]] : kind === 2 ? [[cx, z0 + d * 0.38, w * 0.85, d * 0.62]] : [[x0 + w * 0.32, cz, w * 0.6, d * 0.72]];
    halls.forEach(([hx, hz, hw, hd], hi) => {
      const hh = 5 + rnd(seed, hi + 4) * 4, rot = kind === 2 ? 1 : 0;
      const col = r < 0.5 ? pick(PAL.brick, r * 2 + hi) : pick(PAL.beton, r + hi * 0.3);
      b.boxM(hx, y, hz, hw, hh, hd, col); b.boxM(hx, y + hh, hz, hw + 0.3, 0.3, hd + 0.3, 0x5a5a5e);
      if (rot) { // Tonnendach (alte Fabrik)
        for (let q = 0; q < 4; q++) b.boxM(hx, y + hh + 0.3 + q * 0.45, hz, hw - q * 0.2, 0.45, hd * Math.cos((q + 1) / 5 * Math.PI / 2), 0x8a6a58);
        for (let q = 0; q < Math.floor(hw / 2.2); q++) b.boxM(hx - hw / 2 + 1.1 + q * 2.2, y + 1.2, hz + hd / 2 + 0.04, 1.2, 2.2, 0.08, 0x2a3440, 'w');
      } else for (let q = 0; q < 4; q++) { const qz = hz - hd / 2 + (q + 0.5) * hd / 4; b.boxM(hx, y + hh + 0.3, qz, hw, 0.12, hd / 4 * 0.9, 0x7a7a7e, 'c', { tilt: 0.45 }); sb.boxM(hx, y + hh + 0.8, qz - hd / 16, hw - 0.6, 0.7, 0.08, 0x8fc4d8, 'g'); }
      for (let q = 0; q < Math.max(1, Math.floor(hw / 7)); q++) b.boxM(hx - hw / 2 + 2 + q * 6, y, hz + hd / 2 + 0.05, 3, 3.6, 0.1, 0x4a4d52, 'c');
      for (let q = 0; q < Math.floor(hw / 3); q++) b.boxM(hx - hw / 2 + 1.5 + q * 3, y + hh - 2, hz - hd / 2 - 0.05, 1.8, 1.2, 0.08, 0x2a3440, 'w');
      sb.boxM(hx + hw / 4, y + hh + 0.3, hz, 1.4, 1, 1.4, 0x9a9a9e, 'c'); if (rnd(seed, hi) < 0.5) { sb.boxM(hx - hw / 4, y + hh + 0.3, hz - 1, 1, 2.6, 1, 0x8a8a8e, 'c'); sb.boxM(hx - hw / 4, y + hh + 2.9, hz - 1, 1.3, 0.2, 1.3, 0x5a5a5e, 'c'); }
      if (hi === 0 && (r < 0.4 || kind === 2)) { const ch = hh + 8 + r * 6; b.boxM(hx + hw / 2 - 1.4, y, hz - hd / 2 + 1.4, 1.5, ch, 1.5, PAL.brick[1]); b.boxM(hx + hw / 2 - 1.4, y + ch, hz - hd / 2 + 1.4, 1.8, 0.4, 1.8, 0x3a3a3a); for (let q = 1; q < 4; q++) b.boxM(hx + hw / 2 - 1.4, y + ch * q / 4, hz - hd / 2 + 1.4, 1.6, 0.25, 1.6, 0x99978c); }
      houses.push({ x: hx, z: hz, r: Math.max(hw, hd) / 2, floors: 2 });
    });
    // Container, Paletten und abgestellte Fahrzeuge im Hof
    const yx = kind === 1 ? x0 + w * 0.75 : x1 - 3, yz = kind === 1 ? z0 + 4 : z1 - 4;
    const nC = 1 + Math.floor(rnd(seed, 13) * 4);
    for (let q = 0; q < nC; q++) { const cc = pick([0xc0392b, 0x2f5fa8, 0x3a8a5a, 0xe3bd63, 0x8a8a8a], rnd(q, seed)); const qx = kind === 1 ? yx - 3 + (q % 2) * 2.6 : yx, qz = kind === 1 ? yz : z0 + 3.5 + (q % 2) * 6.4, qy = y + (q >= 2 ? 2.6 : 0); b.boxM(qx, qy, qz, kind === 1 ? 2.4 : 2.4, 2.5, kind === 1 ? 6 : 6, cc); sb.boxM(qx + 1.22, qy + 0.3, qz, 0.04, 1.9, 5.6, darker(cc)); }
    for (let q = 0; q < 3; q++) sb.boxM(cx - w / 2 + 2 + q * 1.4, y, z1 - 1.2, 1.2, 0.3 + (q % 2) * 0.3, 1.2, 0xa8844a);
    sb.at(kind === 1 ? x0 + 4 : x1 - 3.5, y, kind === 1 ? z1 - 4 : cz + 2, Math.PI / 2 * (r < 0.5 ? 1 : -1), 0.25); if (r < 0.6) M.truck(sb, pick([0xd8a040, 0x2f5fa8, 0xe8e4da, 0xc0392b], rnd(seed, 2)), 0x9a7a58); else M.pickup(sb, 0x8a8a8a); sb.at(0, 0, 0, 0);
    // Zaun an der Straße
    for (const [px, pz, pw, pd] of [[cx, z1 + 0.5, w, 0.08], [x0 - 0.5, cz, 0.08, d]]) sb.boxM(px, y, pz, pw, 2, pd, 0x8a8e92, 'c');
    mark(cx, cz, Math.min(w, d) / 2); n++;
  }

  function villaBlock(x0, z0, x1, z1, seed) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (!free(cx, cz, 4)) return;
    const y = tileTop(cx, cz), b = chunkOf(cx, cz), sb = smallOf(cx, cz), r = rnd(seed, 5), w = Math.min(14 + r * 8, x1 - x0 - 6), d = Math.min(9 + r * 4, z1 - z0 - 12);
    if (w < 6 || d < 5) return;
    const col = pick([0xe7dfca, 0xf2ead8, 0xe3bd63, 0xd68b80, 0xd8bc8a], r);
    // Mauer mit Tor, Garten
    for (const [px, pz, pw, pd] of [[cx, z0, x1 - x0, 0.4], [cx, z1, x1 - x0, 0.4], [x0, cz, 0.4, z1 - z0], [x1, cz, 0.4, z1 - z0]]) b.boxM(px, y, pz, pw, 1.8, pd, darker(col, 0.85));
    b.boxM(cx, y, z1, 3, 1.85, 0.5, 0x3a3a3a);
    b.boxM(cx, y + 0.02, cz, x1 - x0 - 0.6, 0.05, z1 - z0 - 0.6, 0x6a9a42);
    const vz = cz - 2;
    b.boxM(cx, y, vz, w, 3.4, d, col); b.boxM(cx - w / 4, y + 3.4, vz - 0.5, w / 2 + 1, 3, d - 1, col);
    b.boxM(cx, y + 3.4, vz, w + 0.6, 0.25, d + 0.6, PAL.trim); b.boxM(cx - w / 4, y + 6.4, vz - 0.5, w / 2 + 1.6, 0.25, d, PAL.roofTile);
    for (let q = 0; q < Math.floor(w / 2.4); q++) b.boxM(cx - w / 2 + 1.2 + q * 2.4, y + 0.6, vz + d / 2 + 0.03, 1.4, 2.2, 0.08, 0x3a4a58, 'w');
    b.boxM(cx - w / 4, y + 4.2, vz + d / 2 - 0.45, w / 2 - 1, 1.6, 0.08, 0x3a4a58, 'w');
    // Pool mit Liegen und Palmen
    const pz = vz + d / 2 + 4.2; b.boxM(cx + 1, y, pz, 8, 0.35, 3.6, 0xf2ead8); b.boxM(cx + 1, y + 0.3, pz, 7.2, 0.08, 2.9, 0x43b9bd, 'g');
    for (let q = 0; q < 3; q++) sb.boxM(cx - 4.6, y + 0.3, pz - 1.2 + q * 1.2, 1.6, 0.25, 0.6, 0xffffff);
    for (const [dx, dz] of [[-(x1 - x0) / 2 + 2, z1 - z0 > 18 ? 5 : 3], [(x1 - x0) / 2 - 2, -4]]) { sb.at(cx + dx, y, cz + dz, r * 5); M.palm(sb, 20 + Math.floor(r * 10), Math.floor(r * 99 + dx)); sb.at(0, 0, 0, 0); }
    sb.at(cx + w / 2 - 1, y, z1 - 3, 0.2); if (r < 0.5) M.sportsCar(sb, pick([0xc0392b, 0x1a1a1a, 0xe8e4da], r)); sb.at(0, 0, 0, 0);
    mark(cx, cz, Math.min(x1 - x0, z1 - z0) / 2); houses.push({ x: cx, z: vz, r: w / 2 + 1, floors: 2 }); n++;
  }

  // ---------- Strand: Sonnenschirme, Strandbars, Fischerboote, Promenade mit Palmen ----------
  for (let x = -HALF + 10; x < HALF - 10; x += 6) {
    const zc = coastZ(x), zs = zc - 5;
    if (inFarm(x, zs, 2) || inParcel(x, zs, 2) || roadAt(x, zs)) continue;
    const r = rnd(x, 77);
    // Palmen und Laternen an der Promenade
    const zp = zc - 13; if (!waterAt(x, zp) && free(x, zp, 0.6)) { const b = smallOf(x, zp), y = tileTop(x, zp);
      if ((Math.round(x / 6) & 1) === 0) { b.at(x, y, zp, r * 6); M.palm(b, 22 + Math.floor(r * 8), Math.floor(r * 99)); b.at(0, 0, 0, 0); } else { lampAt(b, x, y, zp); } mark(x, zp, 0.6); }
    if (!free(x, zs, 1) || waterAt(x, zs)) continue;
    const b = smallOf(x, zs), y = tileTop(x, zs);
    if (r < 0.45) { const c = pick(PAL.awning, rnd(x, 3)); b.boxM(x, y, zs, 0.1, 2.2, 0.1, 0xdddddd); b.boxM(x, y + 2.2, zs, 2.4, 0.15, 2.4, c); b.boxM(x, y + 2.35, zs, 1.4, 0.15, 1.4, c); b.boxM(x + 1.2, y, zs + 0.4, 0.6, 0.2, 1.6, 0xffffff); }
    else if (r < 0.52) { beachBar(chunkOf(x, zs), x, y, zs - 1, r); mark(x, zs - 1, 3); }
    else if (r > 0.9) { const bz = zc + 4; const bb = chunkOf(x, bz); bb.at(x, 0.05, bz, 0.3 + r); M.fishBoat(bb, pick([0x2f5fa8, 0xc0392b, 0x3a8a5a, 0xe3bd63], r), 3); bb.at(0, 0, 0, 0); }
  }

  // ---------- Straßen: Laternen, Ampeln am Zentrum, Strommasten im Hangviertel, parkende Autos ----------
  for (let j = Math.floor((-HALF - oz) / S); j <= Math.ceil((HALF - oz) / S); j++) for (let i = Math.floor((-HALF - ox) / S); i <= Math.ceil((HALF - ox) / S); i++) {
    const x = i * S + ox + 0.6, z = j * S + oz + 0.6;   // Ecke der Kreuzung (Gehweg)
    const D = district(x + 3, z + 3); if (D === 'rand' || D === 'meer' || waterAt(x, z) || inFarm(x, z, 1) || inParcel(x, z, 1)) continue;
    const c = cityCell(x, z); if (!c.street) continue;
    const b = smallOf(x, z), y = tileTop(x, z);
    if (D === 'zentrum' && (i + j) % 2 === 0) { trafficLight(b, x, y, z); }
    else if (D === 'hang') { b.boxM(x, y, z, 0.22, 7, 0.22, 0x6a5a48); b.boxM(x, y + 6.6, z, 1.6, 0.12, 0.12, 0x5a4a38); lamps.push({ x, z, y: y + 6.6 }); }
    else if ((i + j) % 2 === 0) { lampAt(b, x, y, z); lamps.push({ x, z, y: y + 4 }); }
    // Parkende Autos am Straßenrand der Zelle
    const px = x + 6 + rnd(i, j) * (S - 14), pz = z + 2.2;
    if (D !== 'hang' && rnd(j, i) < 0.55 && !waterAt(px, pz) && cityCell(px, pz).street && cityCell(px, pz).v > 1.5 && !roadAt(px, pz)) { b.at(px, tileTop(px, pz), pz, Math.PI / 2, 0.25); M.pickup(b, pick([0xc0392b, 0xe8e4da, 0x2f5fa8, 0xe3bd63, 0x3a8a5a, 0x1a1a1a], rnd(px, pz))); b.at(0, 0, 0, 0); }
  }
  // Stromkabel zwischen den Masten im Hangviertel
  for (const a of lamps) for (const o of lamps) {
    if (o === a || o.x <= a.x || Math.abs(o.z - a.z) > 0.5 || o.x - a.x > S + 1) continue;
    const L = o.x - a.x, b = smallOf((a.x + o.x) / 2, a.z), dy = o.y - a.y;
    b.boxM((a.x + o.x) / 2, (a.y + o.y) / 2 - 0.35, a.z, L, 0.04, 0.04, 0x1a1a1a, 'm', { tilt: 0 }); void dy;
  }

  // ---------- Brücken der Stadtstraßen über den Fluss ----------
  for (let z = -186; z < 130; z += 2) {
    const rx = riverX(z), rh = riverHalf(z);
    for (let x = rx - rh - 2; x <= rx + rh + 2; x += 2) {
      if (waterAt(x, z) !== 'fluss') continue; const c = cityCell(x, z); if (!c.street || c.side) continue;
      if (roadAt(x, z) || district(x, z) === 'rand') continue;
      const b = chunkOf(x, z); b.boxM(x, 1.0, z, 2.02, 0.35, 2.02, 0x99978c);
      const up = cityCell(x, z - 2).street, dn = cityCell(x, z + 2).street;
      if (!up) b.boxM(x, 1.35, z - 0.9, 2.02, 0.7, 0.2, 0xd8d0bc); if (!dn) b.boxM(x, 1.35, z + 0.9, 2.02, 0.7, 0.2, 0xd8d0bc);
      if (((x / 2) | 0) % 4 === 0) b.boxM(x, -1.2, z, 0.6, 2.2, 0.6, 0x8a8a84);
    }
  }

  // ---------- Autobahn: Leitplanken, Mittelstreifen, Tunnelportal, Brückenpfeiler ----------
  // Tunnelberg setzt sich jenseits des Kartenrands fort (die Autobahn verschwindet im Berg statt in der Luft zu enden)
  for (const sx of [-1, 1]) for (let k = 0; k < 8; k++) {
    const x = sx * (HALF + 4 + k * 8), top = highwayY(sx * (HALF - 4)) + 16 - k * 2.4, b = chunkOf(sx * (HALF - 1), CITY.hwZ);
    for (let q = 0; q < 3; q++) b.boxM(x, 0, CITY.hwZ + (q - 1) * 24, 8.2, Math.max(2, top - Math.abs(q - 1) * 5 - rnd(k, q) * 3), 24.2 + (q === 1 ? 0 : 2), [0xa8684a, 0xb77b4c, 0x9a6042][(k + q) % 3]);
  }
  for (let x = -HALF + 2; x < HALF - 2; x += 2) {
    const yh = highwayY(x), zc = CITY.hwZ, b = chunkOf(x, zc);
    const ground = tileTop(x, zc);
    if (ground > yh + 12) {   // im Berg: Tunnel – Portal an den Übergängen
      const prev = tileTop(x - 2, zc) <= highwayY(x - 2) + 12, next = tileTop(x + 2, zc) <= highwayY(x + 2) + 12;
      if (prev || next) { b.boxM(x, yh, zc - CITY.hwW / 2 - 0.8, 2.4, 7, 1.6, 0x99978c); b.boxM(x, yh, zc + CITY.hwW / 2 + 0.8, 2.4, 7, 1.6, 0x99978c); b.boxM(x, yh + 5.6, zc, 2.4, 1.8, CITY.hwW + 3, 0x99978c); b.boxM(x + (prev ? -1.25 : 1.25), yh, zc, 0.12, 5.6, CITY.hwW, 0x1a1a1c); }
      continue;
    }
    // Fahrbahn liegt glatt auf der Trassenhöhe: kleine Lücken füllen, über Tälern eine Brücke mit Pfeilern
    if (ground < yh - 0.03) {
      if (yh - ground > 1.5) {
        b.boxM(x, yh - 1.0, zc, 2.02, 1.0, CITY.hwW + 1.2, 0x99978c); b.boxM(x, yh - 0.06, zc, 2.02, 0.08, CITY.hwW, 0x48494b);
        if (((x / 2) | 0) % 5 === 0) for (const sz of [-1, 1]) b.boxM(x, ground - 0.5, zc + sz * (CITY.hwW / 2 - 2), 1.4, yh - 1.0 - ground + 0.5, 1.4, 0x8a8a84);
        for (const sz of [-1, 1]) b.boxM(x, yh, zc + sz * (CITY.hwW / 2 + 0.35), 2.02, 0.75, 0.4, 0x99978c);
      } else b.boxM(x, ground - 0.02, zc, 2.02, yh - ground + 0.04, CITY.hwW, 0x48494b);
    }
    for (const sz of [-1, 1]) { if (sz < 0 && atExit(x)) continue; b.boxM(x, yh + 0.45, zc + sz * (CITY.hwW / 2 - 0.3), 2.02, 0.28, 0.12, 0xc8ccd0, 'c'); if (((x / 2) | 0) % 2 === 0) b.boxM(x, yh, zc + sz * (CITY.hwW / 2 - 0.3), 0.12, 0.6, 0.12, 0x8a8e92, 'c'); }
    if (((x / 2) | 0) % 3 === 0) for (const sz of [-1, 1]) b.boxM(x, yh + 0.03, zc + sz * 3.4, 1.2, 0.03, 0.16, 0xf2f2ee);
    if (((x / 2) | 0) % 18 === 0) { b.boxM(x, yh, zc - CITY.hwW / 2 - 1, 0.3, 6.5, 0.3, 0x8a8e92, 'c'); b.boxM(x, yh + 6.5, zc - 1, 0.3, 0.3, CITY.hwW - 2, 0x8a8e92, 'c'); b.boxM(x, yh + 5.2, zc - 3.5, 0.15, 1.4, 4.4, 0x2f7a4a); b.boxM(x + 0.09, yh + 5.6, zc - 3.5, 0.02, 0.15, 3, 0xffffff); }
  }

  // Ausfahrten: Asphaltrampe von der Fahrbahn hinauf/hinab zur Fläche, Randlinien, Hinweisschild
  for (const e of HW_EXITS) {
    const z0 = CITY.hwZ - CITY.hwW / 2, len = z0 - e.z;
    for (let x = e.x0 + 1; x < e.x1; x += 2) {
      const yh = highwayY(x), b = chunkOf(x, z0);
      for (let k = 0; k < 4; k++) { const u = (k + 0.5) / 4, y = yh + (e.y - yh) * u; b.boxM(x, Math.min(yh, e.y) - 0.6, z0 - len * u, 2.02, y - Math.min(yh, e.y) + 0.65, len / 4 + 0.05, 0x3a3a3e); }
    }
    const b = chunkOf(e.x0, z0); for (const x of [e.x0, e.x1]) b.boxM(x, Math.min(highwayY(x), e.y) - 0.6, z0 - len / 2, 0.15, Math.max(highwayY(x), e.y) - Math.min(highwayY(x), e.y) + 0.72, len, 0xf2f2ee);
    const sx = e.x1 + 1.5, sy = highwayY(sx); b.boxM(sx, sy, z0 + 0.6, 0.15, 2.4, 0.15, 0x8a8e92, 'c'); b.boxM(sx, sy + 2.2, z0 + 0.6, 1.6, 0.9, 0.08, 0x2f5fa8); b.boxM(sx, sy + 2.55, z0 + 0.66, 0.9, 0.2, 0.02, 0xffffff);
  }

  // Treppe vom Güterbahnhof (Westende) den Hang hinauf zur Seilbahn-Bergstation
  { const z = -226.5, xb = 121.6, xt = 110.2, yb = 12.5, yt = 28.5, n = Math.max(1, Math.round((yt - yb) / 0.4)), b = chunkOf(xb, z);
    for (let k = 0; k < n; k++) { const x = xb - (k + 0.5) * (xb - xt) / n, y = yb + (k + 1) * (yt - yb) / n, g = Math.min(tileTop(x, z), y) - 1; b.boxM(x, g, z, (xb - xt) / n + 0.02, y - g, 2, k % 2 ? 0xb8b0a0 : 0xc8c0ae); }
    for (const s of [-1.05, 1.05]) for (let k = 0; k <= n; k += 2) { const x = xb - k * (xb - xt) / n, y = yb + k * (yt - yb) / n; b.boxM(x, y, z + s, 0.12, 1, 0.12, 0x5a5a5e, 'c'); b.boxM(x - (xb - xt) / n, y + 0.95 + 0.2, z + s, 2 * (xb - xt) / n + 0.1, 0.08, 0.1, 0x8a8e92, 'c'); }
    b.boxM(xt - 1, yt, z, 2.4, 0.05, 2.6, 0xc8c0ae); }

  // ---------- Stadtrand: Kakteen, Agaven, Felsen ----------
  for (let z = -HALF + 4; z < HALF; z += 6) for (let x = -HALF + 4; x < HALF; x += 6) {
    const jx = x + (rnd(x, z) - 0.5) * 4, jz = z + (rnd(z, x) - 0.5) * 4;
    if (district(jx, jz) !== 'rand' || waterAt(jx, jz) || !free(jx, jz, 1)) continue;
    if (Math.abs(jz - CITY.hwZ) < CITY.hwW / 2 + 1.5) continue;
    const r = rnd(jx * 1.3, jz * 0.7), y = tileTop(jx, jz), b = chunkOf(jx, jz), rot = rnd(jz, jx) * 6.28;
    b.at(jx, y, jz, rot);
    if (r < 0.12) M.cactus(b, Math.floor(r * 9999)); else if (r < 0.24) M.agave(b, r * 9); else if (r < 0.32) M.rock(b, r * 99); else if (r < 0.4) M.shrub(b, r * 77); else if (r > 0.985) bloomTree(b, r);
    b.at(0, 0, 0, 0);
  }

  function lampAt(b, x, y, z) { b.boxM(x, y, z, 0.16, 4, 0.16, 0x2a2a2a); b.boxM(x, y + 4, z, 0.9, 0.12, 0.16, 0x2a2a2a); b.boxM(x + 0.4, y + 3.75, z, 0.4, 0.25, 0.3, 0xffe2a0, 'e'); }
  function trafficLight(b, x, y, z) { b.boxM(x, y, z, 0.16, 3.4, 0.16, 0x3a3a3a); b.boxM(x, y + 2.4, z + 0.12, 0.38, 1, 0.22, 0x1a1a1a); b.boxM(x, y + 3.05, z + 0.24, 0.2, 0.2, 0.04, 0xd83a2a, 'e'); b.boxM(x, y + 2.75, z + 0.24, 0.2, 0.2, 0.04, 0x6a5a20); b.boxM(x, y + 2.45, z + 0.24, 0.2, 0.2, 0.04, 0x205a30); }
  function soccer(b, x, y, z, w, d) {
    b.boxM(x, y + 0.02, z, w, 0.06, d, 0x5a8a3a); b.boxM(x, y + 0.09, z, 0.1, 0.02, d, 0xf2f2ee);
    for (const sx of [-1, 1]) { b.boxM(x + sx * (w / 2 - 0.2), y, z - 1, 0.1, 1.4, 0.1, 0xffffff); b.boxM(x + sx * (w / 2 - 0.2), y, z + 1, 0.1, 1.4, 0.1, 0xffffff); b.boxM(x + sx * (w / 2 - 0.2), y + 1.4, z, 0.1, 0.1, 2.1, 0xffffff); }
    plazaSpots.push({ x, z, y, w, d, kind: 'fussball' });
  }
  function bloomTree(b, r) { b.box(0, 0, 0, 1.6, 10, 1.6, 0x6a4a30); const c = r < 0.33 ? 0x9a6ad8 : r < 0.66 ? 0xe87aa8 : 0x5a8a3a; for (const [x, y, z, s] of [[0, 10, 0, 9], [-3, 9, 2, 6], [3, 9.5, -2, 6], [1, 13, 1, 6]]) b.box(x, y, z, s, s * 0.6, s, c); }
  function beachBar(b, x, y, z, r) {
    b.boxM(x, y, z, 5, 0.3, 3.6, 0x9a7a58); for (const [dx, dz] of [[-2.3, -1.6], [2.3, -1.6], [-2.3, 1.6], [2.3, 1.6]]) b.boxM(x + dx, y, z + dz, 0.2, 2.8, 0.2, 0x7a5a3a);
    b.boxM(x, y + 2.8, z, 5.6, 0.5, 4.2, 0xd8b878, 'm', { tilt: 0.05 }); b.boxM(x, y + 0.3, z - 1, 4, 1.1, 0.6, pick(PAL.awning, r)); b.boxM(x, y + 1.4, z - 1, 4.2, 0.1, 0.8, 0xe8e0d0);
    for (let q = 0; q < 3; q++) b.boxM(x - 1.5 + q * 1.5, y + 0.3, z - 2.2, 0.5, 0.75, 0.5, 0xf2f2ee);
  }
  function church(b, sb, x, y, z) {
    const col = 0xf2ead8, acc = 0xe3bd63;
    b.boxM(x, y, z, 10, 9, 16, col); b.boxM(x, y + 9, z, 10.4, 0.4, 16.4, darker(col, 0.85));
    b.boxM(x, y + 9.4, z - 3, 10, 1.6, 0.4, acc); b.boxM(x, y + 9, z + 7.9, 10, 3.5, 0.4, col); b.boxM(x, y + 12.5, z + 7.9, 3, 1.4, 0.4, col);
    b.boxM(x, y + 13.9, z + 7.9, 0.3, 1.6, 0.3, 0x5a4a38); b.boxM(x, y + 14.8, z + 7.9, 1.1, 0.3, 0.3, 0x5a4a38);
    b.boxM(x, y, z + 8.05, 2.4, 4, 0.2, 0x5a3a26); b.boxM(x, y + 5.5, z + 8.05, 1.6, 1.6, 0.15, 0x6595b6, 'w');
    for (const sz of [-4, 0, 4]) for (const sx of [-5.05, 5.05]) b.boxM(x + sx, y + 4, z + sz, 0.12, 3, 1.1, 0x6595b6, 'w');
    // Glockenturm
    const tx = x + 6.5, tz = z + 6;
    b.boxM(tx, y, tz, 4, 14, 4, col); b.boxM(tx, y + 14, tz, 4.4, 0.4, 4.4, acc);
    b.boxM(tx, y + 14.4, tz, 3.6, 3.2, 3.6, col); for (const [dx, dz] of [[0, 1.81], [0, -1.81], [1.81, 0], [-1.81, 0]]) b.boxM(tx + dx, y + 14.9, tz + dz, dx ? 0.1 : 1.6, 2.2, dz ? 0.1 : 1.6, 0x3a3020);
    b.boxM(tx, y + 15.6, tz, 1.1, 1.1, 1.1, 0xc8a040, 'c');
    b.boxM(tx, y + 17.6, tz, 3, 0.8, 3, PAL.roofTile); b.boxM(tx, y + 18.4, tz, 2, 0.8, 2, PAL.roofTile); b.boxM(tx, y + 19.2, tz, 1, 0.8, 1, PAL.roofTile); b.boxM(tx, y + 20, tz, 0.2, 1.4, 0.2, 0x5a4a38); b.boxM(tx, y + 20.9, tz, 0.9, 0.2, 0.2, 0x5a4a38);
    for (let q = 0; q < 4; q++) sb.boxM(x - 5.6 + q * 3.7, y, z + 9.5, 1.2, 0.6, 1.2, 0x3a8a3a);
  }

  console.info(`Stadt: ${n} Gebäude, ${Math.round(performance.now() - t0)} ms`);
  return { lamps, plazaSpots, acSpots };
}
