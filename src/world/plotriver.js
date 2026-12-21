// Amazonas (Welt 7): Außengelände am Fluss bekommen einen Holzsteg zum Ufer und einen Bootsanleger statt Parkplatz.
// Das Logistikzentrum am Fluss verlädt auf Frachtboote statt auf Lkw.
import { waterAt, riverX, riverHalf as riverHalfAt, heightAt, THEME } from './map.js';

const WOOD = 0x8a6440, DARKW = 0x5a3e24, SEA = 0.15;
/** Nächster Uferpunkt am Fluss (oder null, wenn weiter als 48 m) */
export function riverSpot(P) {
  if (THEME !== 'dschungel') return null;
  let best = null;
  for (let a = 0; a < 6.283; a += 0.05) for (let r = 2; r < 60; r += 1) {
    const x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r;
    if (waterAt(x, z) === 'fluss') { const edge = Math.max(0, r - Math.min(Math.abs(P.w / 2 / (Math.sin(a) || 1e-6)), Math.abs(P.d / 2 / (Math.cos(a) || 1e-6)))); if (!best || edge < best.edge) best = { x, z, a, edge, r }; break; }
  }
  return best && best.edge < 48 ? best : null;
}
/** Steg vom Grundstücksrand ans Wasser, Anleger mit Booten, Bootsschuppen. cargo = Logistik (Frachtboote) */
export function riverDock(b, P, L, cargo) {
  const R = riverSpot(P); if (!R) return false;
  const dx = Math.sin(R.a), dz = Math.cos(R.a), along = Math.abs(dx) > Math.abs(dz);
  if (R.z > 86) return false;   // nicht an der Klappbrücke / in der Einfahrt der Frachter
  // Startpunkt am Grundstücksrand, Steg bis 2 m ins Wasser
  const sx = P.x + dx * (along ? P.w / 2 : Math.abs(dx) * P.w / 2), sz = P.z + dz * (along ? Math.abs(dz) * P.d / 2 : P.d / 2);
  let tb = 0; while (tb < 80 && !waterAt(sx + dx * tb, sz + dz * tb)) tb += 0.5;
  const len = tb + 2, yaw = Math.atan2(dx, dz), ey = 1.3;
  b.at(sx, 0, sz, yaw, 1);
  for (let t = 0; t < len; t += 1) {
    const wx = sx + dx * (t + 0.5), wz = sz + dz * (t + 0.5), wet = !!waterAt(wx, wz), g = wet ? SEA : heightAt(wx, wz), y = Math.max(g + 0.5, ey);
    b.box(0, y - 0.15, t + 0.5, 2.2, 0.15, 1.02, t % 2 ? WOOD : 0x9a7448);
    if (t % 2 === 0) for (const s of [-1, 1]) { b.box(s, wet ? -1.5 : g - 0.2, t + 0.5, 0.22, y - (wet ? -1.5 : g - 0.2), 0.22, DARKW); b.box(s, y, t + 0.5, 0.1, 0.9, 0.1, DARKW); }
  }
  // Anleger längs zum Ufer, Boote längsseits festgemacht (ragen kaum in den Fluss)
  const hw = cargo ? 14 : 9;
  b.box(0, ey - 0.15, len + 0.6, hw, 0.15, 1.5, WOOD); for (let s = -hw / 2 + 0.5; s <= hw / 2; s += 3) b.box(s, -1.5, len + 0.6, 0.25, ey + 1.5, 0.25, DARKW);
  for (const s of [-hw / 2 + 1, hw / 2 - 1]) b.box(s, ey, len + 1.2, 0.25, 0.45, 0.25, 0x2a2a2a);
  const boats = cargo ? Math.min(2, 1 + Math.floor(L / 3)) : 1, bwid = cargo ? 3 : 1.6, bz = len + 1.35 + 0.3 + bwid / 2;
  for (let k = 0; k < boats; k++) {
    const bx = boats === 1 ? 0 : (k ? 3.4 : -3.4);
    if (cargo) { b.box(bx, -0.4, bz, 6.4, 1.2, 3, 0x8a2a22); b.box(bx, 0.8, bz, 6.4, 0.15, 3.1, 0x2a2a2a); b.box(bx - 2.3, 0.95, bz, 1.6, 1.7, 2.4, 0xf2f2ee); b.box(bx - 2.3, 2.65, bz, 1.9, 0.15, 2.7, 0x2f5fa8); for (let q = 0; q < 4; q++) b.box(bx - 0.6 + Math.floor(q / 2) * 2, 0.95, bz + (q % 2 ? 0.65 : -0.65), 1.7, 0.9 + (q % 3) * 0.3, 1.1, [0xc0392b, 0x2f5fa8, 0x3a8a5a, 0xe3bd63][(q + k) % 4]); }
    else { b.box(bx, -0.4, bz, 7, 0.9, 1.6, 0x6a4a2a); b.box(bx, 0.5, bz, 7, 0.12, 1.7, 0x2f7a8a); b.box(bx + 1, 0.55, bz, 1.1, 0.5, 1.1, 0xc8a860); b.box(bx - 0.4, 2.0, bz, 3.6, 0.12, 1.9, 0xc8a860); for (const s of [-1.4, 0.6]) b.box(bx + s, 0.6, bz, 0.1, 1.4, 0.1, DARKW); }
  }
  // Bootsschuppen auf Stelzen neben dem Steg am Ufer (Logistik: Halle mit Ladekran)
  const sw = cargo ? 7 : 4.5, szz = Math.max(1.5, tb - 2.5);
  b.box(sw / 2 + 1.6, 0.8, szz, sw, cargo ? 3.6 : 2.8, 4, 0x9a7a58); b.box(sw / 2 + 1.6, cargo ? 4.4 : 3.6, szz, sw + 0.6, 0.2, 4.6, 0xa8b0b8, 'c');
  for (const [px, pz] of [[1.8, szz - 1.8], [sw + 1.4, szz - 1.8], [1.8, szz + 1.8], [sw + 1.4, szz + 1.8]]) b.box(px, -1.5, pz, 0.28, 2.3, 0.28, DARKW);
  if (cargo && L >= 3) { b.box(-hw / 2 + 1.5, ey, len + 0.6, 0.45, 6.5, 0.45, 0xd8b030); b.box(-hw / 2 + 1.5, ey + 6.5, len + 1.6, 0.45, 0.45, 2.6, 0xd8b030); b.box(-hw / 2 + 1.5, ey + 4.2, bz, 0.05, 2.3, 0.05, 0x2a2a2a); b.box(-hw / 2 + 1.5, ey + 3.7, bz, 1, 0.5, 1, 0xc8a070); }
  b.box(hw / 2 - 0.4, ey, len + 0.2, 0.15, 1.8, 0.15, 0x3a3a3a); b.box(hw / 2 - 0.4, ey + 1.8, len + 0.2, 0.4, 0.4, 0.4, 0xfff0b0, 'e');
  b.at(0, 0, 0, 0);
  return true;
}

/** Fuhrpark im Amazonas: kleiner Hof nur auf dem Land, Bootssteg am Ufer mit Flussbooten statt Parkplatz über dem Wasser */
export function jungleFleet(b, p, Y, L) {
  const x0 = p.x - 7.75, bank = (z) => riverX(z) - riverHalfAt(z), z0 = p.z - 12.5, z1 = p.z + 12.5;
  let xe = 1e9; for (let z = z0; z <= z1; z += 1) xe = Math.min(xe, bank(z) - 1.5);   // Hof endet vor dem Ufer
  const cx = (x0 + xe) / 2, w = xe - x0;
  b.boxM(cx, Y, p.z, w, 0.1, z1 - z0, 0x8a7a60);
  for (let z = z0 + 3; z < z1 - 2; z += 3.2) b.boxM(cx, Y + 0.1, z, w - 1, 0.02, 0.12, 0xd8d0b8);
  for (const [z, c] of [[p.z - 6, 0xe8e4da], [p.z - 2.8, 0xb83a2a]]) { b.at(cx, Y + 0.1, z, Math.PI / 2); M_pickup(b, c); }
  b.at(0, 0, 0, 0);
  // Steg entlang des Ufers mit Pfählen, Boote längsseits
  const sx = xe + 1.5;
  for (let z = z0; z <= z1; z += 1) { const bx = bank(z) + 0.5; b.boxM((sx + bx) / 2 + 0.2, 1.15, z, bx - sx + 1.6, 0.15, 1.02, (z | 0) % 2 ? WOOD : 0x9a7448); if ((z | 0) % 3 === 0) for (const xx of [sx, bx + 1]) b.boxM(xx, -1.5, z, 0.25, 2.8, 0.25, DARKW); }
  const boats = L >= 2 ? 3 : 2;
  for (let k = 0; k < boats; k++) {
    const z = z0 + 4 + k * 8, bx = bank(z) + 2.6;
    if (k === 2) { b.boxM(bx + 0.5, -0.4, z, 3, 1.2, 9, 0x8a2a22); b.boxM(bx + 0.5, 0.8, z, 3.1, 0.15, 9, 0x2a2a2a); b.boxM(bx + 0.5, 0.95, z - 3.2, 2.4, 1.7, 2, 0xf2f2ee); b.boxM(bx + 0.5, 2.65, z - 3.2, 2.7, 0.15, 2.3, 0x2f5fa8); for (let q = 0; q < 4; q++) b.boxM(bx + 0.5 + (q % 2 ? 0.6 : -0.6), 0.95, z - 0.6 + Math.floor(q / 2) * 2.2, 1, 1, 1.8, [0xc0392b, 0x3a8a5a, 0xe3bd63, 0x2f5fa8][q]); }
    else { b.boxM(bx, -0.4, z, 1.6, 0.9, 7, 0x6a4a2a); b.boxM(bx, 0.5, z, 1.7, 0.12, 7, k ? 0xc05a3a : 0x2f7a8a); b.boxM(bx, 2.0, z + 0.4, 1.9, 0.12, 3.4, 0xc8a860); for (const s of [-1.2, 1.6]) b.boxM(bx, 0.6, z + s, 0.1, 1.4, 0.1, DARKW); b.boxM(bx, 0.55, z - 2.4, 0.5, 0.6, 0.5, 0x3a3a3a); }
  }
  // Bootshaus auf Stelzen (ab Stufe 2), Tankponton (ab Stufe 3)
  if (L >= 2) { const hz = z1 - 5; b.boxM(x0 + 4, Y, hz, 7, 3.6, 6, 0x9a7a58); b.boxM(x0 + 4, Y + 3.6, hz, 7.8, 0.25, 6.8, 0x7a6a40); b.boxM(x0 + 4, Y + 3.85, hz, 6, 1.2, 4, 0x8a7a48); b.boxM(x0 + 7.52, Y, hz, 0.05, 2.6, 3, 0x3a2a1a); }
  if (L >= 3) { const z = z1 - 2, bx = bank(z) + 2.2; b.boxM(bx, 0.15, z, 2.6, 0.6, 3, 0x5a5f68, 'c'); b.boxM(bx, 0.75, z, 1, 1.4, 1, 0xd02020); b.boxM(bx, 2.15, z, 1.3, 0.2, 1.3, 0x2a2a2a); }
}
/** kleiner Pick-up in Metern (Front +z) */
function M_pickup(b, c) { b.box(0, 0.3, 0, 7, 3.2, 17.6, c); b.box(0, 3.5, 3.2, 6.8, 3, 6.4, c); b.box(0, 3.9, 6.45, 6, 2, 0.2, 0x2a3440); for (const [x, z] of [[-3.4, 5.6], [3.4, 5.6], [-3.4, -5.6], [3.4, -5.6]]) b.box(x, 0, z, 1.2, 2.4, 3, 0x1a1a1a); }
