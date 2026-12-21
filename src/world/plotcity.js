// Welt 8 San Delgado: Außengelände als Stadtversionen. Baulücke mit Bauzaun, Hinterhof-Gärten statt Außenfarm,
// Taquería & Markthalle statt Rinderfarm, Backstein-Lagerhallen, Garagenhöfe statt Logistikzentrum.
import * as M from './models.js';
import { PLOT_TYPES } from '../sim/data.js';

const BRICK = 0xb65c3e, BRICK2 = 0xa84e34, BETON = 0x99978c, GLASS = 0x2a3440, DARK = 0x2a2a2e;
const AW = [0xc0392b, 0x2f8a5a, 0xe3bd63, 0x2f5fa8, 0xd68b80];

function rollDoor(b, x, y, z, w, h, col = 0x8a8e92) { b.boxM(x, y, z, w, h, 0.1, col, 'c'); for (let k = 1; k < 6; k++) b.boxM(x, y + h * k / 6, z + 0.03, w, 0.05, 0.1, 0x5a5e62, 'c'); }
function wallRing(b, x0, z0, x1, z1, y, h, col, gateZ) {
  const cx = (x0 + x1) / 2;
  b.boxM(cx, y, z0, x1 - x0, h, 0.35, col); b.boxM(x0, y, (z0 + z1) / 2, 0.35, h, z1 - z0, col); b.boxM(x1, y, (z0 + z1) / 2, 0.35, h, z1 - z0, col);
  const gw = 4; b.boxM((x0 + cx - gw / 2) / 2, y, gateZ ?? z1, cx - gw / 2 - x0, h, 0.35, col); b.boxM((x1 + cx + gw / 2) / 2, y, gateZ ?? z1, x1 - cx - gw / 2, h, 0.35, col);
  b.boxM(cx, y, gateZ ?? z1, gw, h - 0.2, 0.12, DARK);
}
function house(b, x, y, z, w, d, fl, col) {
  b.boxM(x, y, z, w, fl * 3 + 0.3, d, col); b.boxM(x, y + fl * 3 + 0.3, z, w + 0.2, 0.15, d + 0.2, M.darker(col, 0.75));
  for (let f = 0; f < fl; f++) for (let k = 0; k < Math.max(1, Math.floor(w / 2.6)); k++) b.boxM(x - w / 2 + 1.3 + k * 2.6, y + f * 3 + 0.9, z + d / 2 + 0.03, 1, 1.3, 0.08, GLASS, 'w');
  b.boxM(x + w / 4, y + fl * 3 + 0.45, z - d / 4, 1, 1.2, 1, 0x1e1e20);
}

/** Zeichnet ein Außengelände in Stadtform. plotPts bekommt die Pflanzenpunkte der Gärten (wie auf dem Land). */
export function cityPlot(b, P, o, plotPts, strain = 'beldia') {
  const y = P.y, x0 = P.x - P.w / 2, x1 = P.x + P.w / 2, z0 = P.z - P.d / 2, z1 = P.z + P.d / 2;
  if (!o) {   // Baulücke: Bauzaun aus Blech mit Graffiti, Schutt, Unkraut
    for (let x = x0; x < x1 - 0.1; x += 2) for (const z of [z0, z1]) b.boxM(x + 1, y, z, 2, 2, 0.08, (Math.round(x / 2) & 1) ? 0x6a7a8a : 0x5a6a78, 'c');
    for (let z = z0; z < z1 - 0.1; z += 2) for (const x of [x0, x1]) b.boxM(x, y, z + 1, 0.08, 2, 2, (Math.round(z / 2) & 1) ? 0x6a7a8a : 0x5a6a78, 'c');
    for (let k = 0; k < 5; k++) b.boxM(x0 + 3 + k * (P.w - 6) / 4, y + 0.4, z1 + 0.06, 1.6, 1, 0.04, AW[k % AW.length]);
    for (let k = 0; k < 6; k++) b.boxM(x0 + 4 + (k * 13) % (P.w - 8), y, z0 + 4 + (k * 7) % (P.d - 8), 2 + (k % 3), 0.6 + (k % 2) * 0.5, 2, k % 2 ? 0x8a7a6a : 0xa09080);
    b.boxM(P.x, y + 2.2, z1 + 0.05, Math.min(10, P.w - 4), 2, 0.1, 0xff5a3c); b.boxM(P.x, y + 3.4, z1 + 0.12, Math.min(7, P.w - 6), 0.4, 0.04, 0xffffff); b.boxM(P.x, y + 2.7, z1 + 0.12, Math.min(5, P.w - 8), 0.35, 0.04, 0xffffff);
    return;
  }
  b.boxM(P.x, y + 0.01, P.z, P.w, 0.05, P.d, BETON);
  const L = o.level ?? 0;
  if (!o.type) {   // gekauft, noch nichts gebaut: Baustelle
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) b.boxM(x, y, z, 0.2, 1.8, 0.2, 0xd8b030);
    b.boxM(x0 + 4, y, z0 + 3, 6, 2.6, 2.4, 0xe8e4da); b.boxM(x0 + 4, y + 2.6, z0 + 3, 6.2, 0.15, 2.6, 0x5a5a5e); b.boxM(x0 + 4, y + 1, z0 + 4.22, 1.6, 1, 0.06, GLASS, 'w');
    for (let k = 0; k < 4; k++) b.boxM(P.x - 3 + k * 2, y, P.z, 1.6, 0.6, 3, 0xc8a070);
    return;
  }
  if (o.type === 'farm') {   // Hinterhof-Gärten: Mauer, Hochbeete, Wohnhaus, Wassertanks
    const nf = Math.min(9, PLOT_TYPES.farm.levels[L - 1].fields), cols = 3, fw = (P.w - 8) / cols, fd = (P.d - 10) / 3;
    wallRing(b, x0 + 0.3, z0 + 0.3, x1 - 0.3, z1 - 0.3, y, 1.8, BRICK);
    for (let k = 0; k < nf; k++) {
      const cx = x0 + 3 + fw / 2 + (k % cols) * fw, cz = z0 + 8 + fd / 2 + Math.floor(k / cols) * fd;
      b.boxM(cx, y, cz, fw - 1.2, 0.35, fd - 1.2, 0x8a6440); b.boxM(cx, y + 0.35, cz, fw - 1.6, 0.05, fd - 1.6, 0x5a3e28);
      for (let pz = cz - fd / 2 + 1.4; pz < cz + fd / 2 - 0.9; pz += 1.6) for (let px = cx - fw / 2 + 1.2; px < cx + fw / 2 - 0.8; px += 1.3) plotPts.push([px + ((pz * 7) % 1) * 0.2, y + 0.4, pz, strain, L >= 4, plotPts.length]);
      if (L >= 4) {   // Glasdächer
        const gw = fw - 1.2, gd = fd - 1.2;
        for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.boxM(cx + px * gw / 2, y, cz + pz * gd / 2, 0.15, 2.6, 0.15, 0xe8e8e8, 'c');
        b.boxM(cx, y + 2.6, cz, gw, 0.08, gd, 0xd8eef2, 'g'); if (L >= 6) b.boxM(cx, y + 2.4, cz, gw - 1, 0.1, 0.15, 0xff4fd8, 'e');
      }
    }
    house(b, x0 + 5, y, z0 + 3.4, 7, 5, 2, 0xd68b80);
    for (let k = 0; k < 2; k++) { b.boxM(x1 - 3 - k * 2.2, y, z0 + 3, 0.15, 2.2, 0.15, 0x5a5a5e); b.boxM(x1 - 3 - k * 2.2, y + 2.2, z0 + 3, 1.8, 2, 1.8, 0x1e1e20); }
    if (L >= 2) { const px = P.x, pz = z0 + 3.5; for (const [dx, dz] of [[-3, -1.5], [3, -1.5], [-3, 1.5], [3, 1.5]]) b.boxM(px + dx, y, pz + dz, 0.2, 2.6, 0.2, 0x6a4a30); for (let k = 0; k < 7; k++) b.boxM(px - 3 + k, y + 2.6, pz, 0.12, 0.12, 3.2, 0x6a4a30); b.boxM(px, y + 2.7, pz, 6.4, 0.06, 3.4, 0x5a9a3a); }
    if (L >= 3) for (let k = 0; k < 4; k++) b.boxM(x0 + 10 + k * 1.2, y, z0 + 6.2, 1, 1.1, 1, k % 2 ? 0x2f5fa8 : 0x3a8a5a);
    if (L >= 5) { const vx = x1 - 6, vz = z0 + 3.6; b.boxM(vx, y, vz, 8, 12, 5.4, 0xe8e4da); for (let f = 0; f < 4; f++) { b.boxM(vx, y + 1 + f * 3, vz + 2.72, 7, 2, 0.08, 0x8fc4d8, 'g'); b.boxM(vx, y + 1.2 + f * 3, vz + 2.6, 6.6, 1.4, 0.1, 0x3ab04a); b.boxM(vx, y + 2.85 + f * 3, vz + 2.6, 6.6, 0.08, 0.15, 0xff4fd8, 'e'); } b.boxM(vx, y + 12, vz, 8.4, 0.3, 5.8, 0x3a3f48); }
    if (L >= 6) { b.boxM(P.x, y + 1.9, z1 - 0.1, 6, 1.2, 0.15, 0x1d2433); b.boxM(P.x, y + 2.1, z1 - 0.2, 5.4, 0.8, 0.06, 0x3cff7a, 'e'); }
    return;
  }
  if (o.type === 'ranch') {   // Taquería & Markthalle (legales Geschäft): Stand, Halle, Kühlwagen, Metzgerei, Räucherei
    for (let k = 0; k < 3; k++) { const tx = x0 + 4 + k * 5, tz = z1 - 4; b.boxM(tx, y, tz, 0.1, 2.3, 0.1, 0xdddddd); b.boxM(tx, y + 2.3, tz, 2.4, 0.12, 2.4, AW[k]); b.boxM(tx, y + 0.75, tz, 1, 0.08, 1, 0xf2f2ee); b.boxM(tx, y, tz, 0.1, 0.75, 0.1, DARK); for (const dx of [-0.8, 0.8]) b.boxM(tx + dx, y, tz, 0.4, 0.45, 0.4, 0x6a4a30); }
    b.boxM(x0 + 4, y, z1 - 9, 5, 2.4, 3, 0xe3bd63); b.boxM(x0 + 4, y + 2.4, z1 - 9, 5.6, 0.12, 3.8, 0xc0392b, 'm', { tilt: 0.1 }); b.boxM(x0 + 4, y + 1, z1 - 7.48, 4, 0.6, 0.06, 0xf2ead8);
    if (L >= 2) { const hx = P.x + 3, hz = z0 + 6, hw = Math.min(18, P.w - 14), hd = Math.min(10, P.d - 12); b.boxM(hx, y, hz, hw, 6, hd, BRICK); b.boxM(hx, y + 6, hz, hw + 0.4, 0.3, hd + 0.4, BETON); for (let k = 0; k < Math.floor(hw / 3.5); k++) { const ax = hx - hw / 2 + 1.75 + k * 3.5; b.boxM(ax, y, hz + hd / 2 + 0.05, 2.4, 3.6, 0.08, GLASS, 'w'); b.boxM(ax, y + 3.6, hz + hd / 2 + 0.05, 2.8, 0.5, 0.12, 0xf2ead8); } b.boxM(hx, y + 4.4, hz + hd / 2 + 0.1, hw * 0.6, 1, 0.12, 0xf2ead8); b.boxM(hx, y + 4.6, hz + hd / 2 + 0.18, hw * 0.5, 0.6, 0.04, 0xc0392b); }
    if (L >= 3) { const nx = x1 - 4, nz = z1 - 6; b.boxM(nx, y, nz, 6, 3.2, 5, 0x58a99e); b.boxM(nx, y + 3.2, nz, 6.4, 0.2, 5.4, 0x2a2a2a); b.boxM(nx, y + 2.4, nz + 2.56, 4.6, 0.7, 0.06, 0xff4f8a, 'e'); for (let k = 0; k < 6; k++) b.boxM(nx - 2.5 + k, y + 3.3, nz + 2.7, 0.18, 0.18, 0.18, [0xffe080, 0x8ae8ff][k % 2], 'e'); }
    if (L >= 4) for (let k = 0; k < 2; k++) { b.at(x1 - 3 - k * 3.6, y, z0 + 4, Math.PI); M.truck(b, 0xf2f2f2, 0xf2f2f2); b.at(0, 0, 0, 0, 1); }
    if (L >= 5) house(b, x0 + 5, y, z0 + 4, 8, 6, 2, 0xe7dfca);
    if (L >= 6) { b.boxM(x0 + 9.5, y, z0 + 4, 1.4, 11, 1.4, BRICK2); b.boxM(x0 + 9.5, y + 11, z0 + 4, 1.7, 0.4, 1.7, DARK); b.boxM(P.x, y + 7, z0 + 1, Math.min(14, P.w - 8), 1.6, 0.2, 0x1d2433); b.boxM(P.x, y + 7.3, z0 + 1.12, Math.min(13, P.w - 9), 1, 0.06, 0xffb84a, 'e'); }
    return;
  }
  if (o.type === 'lager') {   // Backstein-Lagerhallen mit Sheddach und Rolltoren
    const L3 = Math.min(3, L), w = Math.min(P.w - 4, [11, 16, 21][L3 - 1] + (L >= 6 ? 4 : 0)), d = Math.min(P.d - 6, [8, 11, 14][L3 - 1]), h = [4.5, 5.5, 6.5][L3 - 1], hz = P.z + 1;
    b.boxM(P.x, y, hz, w, h, d, BRICK); for (let k = 1; k < 3; k++) b.boxM(P.x, y + k * h / 3, hz, w + 0.06, 0.15, d + 0.06, BETON);
    for (let q = 0; q < 3; q++) { const qz = hz - d / 2 + (q + 0.5) * d / 3; b.boxM(P.x, y + h, qz, w, 0.12, d / 3 * 0.92, 0x7a7a7e, 'c', { tilt: 0.42 }); b.boxM(P.x, y + h + 0.5, qz - d / 12, w - 0.4, 0.6, 0.08, 0x8fc4d8, 'g'); }
    for (let k = 0; k < 1 + L3; k++) rollDoor(b, P.x - w / 2 + 2 + k * 3.4, y, hz + d / 2 + 0.06, 2.6, 3.2);
    if (L >= 4) { const bz = z0 + 2.6; b.boxM(P.x, y, bz, w * 0.8, 4.4, 4, BRICK2); b.boxM(P.x, y + 4.4, bz, w * 0.8 + 0.3, 0.25, 4.3, BETON); }
    if (L >= 5) { const tx = x1 - 3.2; b.boxM(tx, y, P.z, 5, 12, 5, BRICK); for (let f = 0; f < 4; f++) b.boxM(tx - 2.53, y + 1 + f * 3, P.z, 0.08, 1.4, 3.6, GLASS, 'w'); b.boxM(tx, y + 12, P.z, 5.4, 0.3, 5.4, BETON); b.boxM(tx - 2.6, y + 10, P.z, 0.12, 1.2, 4, 0x2f6fc0); }
    if (L >= 6) for (const [x, z] of [[x0 + 1, z0 + 1], [x1 - 1, z1 - 1]]) { b.boxM(x, y, z, 0.25, 8, 0.25, 0x8a8e92, 'c'); b.boxM(x, y + 8, z, 1, 0.5, 0.5, 0xfff0b0, 'e'); }
    for (let k = 0; k < 2 + Math.min(3, L) * 2; k++) b.boxM(x0 + 1.8 + (k % 2) * 2.7, y + Math.floor(k / 6) * 2.6, z1 - 2 - Math.floor(k / 2) % 3 * 2.8, 2.4, 2.5, 2.4, [0xb83a2a, 0x2f5fa8, 0x3a7a3a][k % 3]);
    return;
  }
  if (o.type === 'logistik') {   // Garagenhof: Reihe bunter Garagen, Lieferwagen, später Büro obendrauf und Lkw-Hof
    const L3 = Math.min(3, L), n = 3 + L3 * 2, gw = Math.min(3.4, (P.w - 4) / n), gz = z0 + 4;
    b.boxM(P.x, y, gz, n * gw + 0.4, 3.4, 5.4, 0xd8bc8a); b.boxM(P.x, y + 3.4, gz, n * gw + 0.8, 0.25, 5.8, BETON);
    for (let k = 0; k < n; k++) rollDoor(b, P.x - n * gw / 2 + gw / 2 + k * gw, y, gz + 2.76, gw - 0.5, 2.6, AW[k % AW.length]);
    for (let k = 0; k < Math.min(n, 4); k++) { b.at(P.x - n * gw / 2 + gw / 2 + k * gw * 1.4, y, gz + 6, 0); M.pickup(b, [0xf2f2f2, 0xe3bd63, 0x2f5fa8, 0xc0392b][k]); b.at(0, 0, 0, 0, 1); }
    if (L >= 3) { b.boxM(x1 - 4, y, z1 - 4, 6, 3.4, 5, 0x58a99e); b.boxM(x1 - 4, y + 3.4, z1 - 4, 6.4, 0.2, 5.4, 0x2a2a2a); for (let k = 0; k < 3; k++) b.boxM(x1 - 6 + k * 2, y + 2.6, z1 - 1.48, 1.2, 0.5, 0.06, 0x8ae8ff, 'e'); }
    if (L >= 4) for (let k = 0; k < 2; k++) { b.at(x0 + 5 + k * 4.5, y, z1 - 5, Math.PI); M.truck(b, [0xd8a040, 0x3a6ab0][k], 0x9a9a92); b.at(0, 0, 0, 0, 1); }
    if (L >= 5) { b.boxM(P.x, y + 3.65, gz - 0.5, n * gw * 0.7, 3.2, 4.2, 0xe7dfca); for (let k = 0; k < Math.floor(n * gw * 0.7 / 2.4); k++) b.boxM(P.x - n * gw * 0.35 + 1.2 + k * 2.4, y + 4.5, gz + 1.62, 1.2, 1.4, 0.08, GLASS, 'w'); b.boxM(P.x, y + 6.85, gz - 0.5, n * gw * 0.7 + 0.3, 0.2, 4.5, 0x5a5a5e); }
    if (L >= 6) { b.boxM(P.x, y + 7.1, gz - 0.5, 6, 1.4, 0.2, 0x1d2433); b.boxM(P.x, y + 7.35, gz - 0.38, 5.4, 0.9, 0.06, 0x8ad0ff, 'e'); b.boxM(x1 - 1.5, y, z0 + 1.5, 0.25, 12, 0.25, 0x8a8e92, 'c'); b.boxM(x1 - 1.5, y + 12, z0 + 1.5, 0.4, 0.4, 0.4, 0xff3a3a, 'e'); }
  }
}
