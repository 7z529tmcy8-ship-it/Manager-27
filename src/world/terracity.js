// Welt 10 Terra Grande: die Hauptstadt – Blöcke zwischen den Stadtstraßen, je Viertel eigene Bebauung:
// Zentrum (bunte Stadthäuser), Geschäftsviertel (Hochhäuser), Wohnviertel (Häuser mit Gärten), Villenviertel
// (Villen mit Pool), Altstadt am Hafen (schmale Reihenhäuser), Stadtpark mit Stadion, Strandpromenade.
import * as M from './models.js';
import { DISTRICTS, SITES } from './terraplan.js';
import { TERRA_OFF, terraRoadAt, terraWater, terraRailAt, shoreDistP } from './terra.js';

const O = TERRA_OFF;
/** Kaufbare Immobilien in der Hauptstadt (Spielkoordinaten); ihre Blöcke bleiben frei */
export const TERRA_PROPS = { dorfhaus: [42, 336], marktstand: [82, 372], werkstatt_dorf: [2, 444], olivenhain: [-118, 300], fischerboot: [112, 520], cafe: [122, 444], gaestehaus: [-38, 444] };
const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const pip = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const districtAt = (px, pz) => DISTRICTS.find((d) => pip(d.poly, px, pz))?.id ?? 'wohnen';
const FAC = [0xe7dfca, 0xd8bc8a, 0xe3bd63, 0x58a99e, 0xd68b80, 0x6595b6, 0xc46b45, 0xf2ece0, 0xb8d0a0, 0xe8a87a];
const pick = (a, r) => a[Math.floor(r * a.length) % a.length];

/** Stadthaus: Baukörper, Fensterbänder je Geschoss, Tür, Dachrand (Meter, Mitte unten) */
function townHouse(b, w, d, floors, col, r) {
  const H = floors * 3.2;
  b.box(0, 0, 0, w, H, d, col); b.box(0, H, 0, w + 0.2, 0.35, d + 0.2, M.darker(col, 0.8));
  for (let f = 0; f < floors; f++) for (const sz of [-1, 1]) for (let x = -w / 2 + 1.4; x < w / 2 - 0.8; x += 2.2) b.box(x, 1.0 + f * 3.2, sz * (d / 2 + 0.02), 1.1, 1.5, 0.06, 0x2a3a4a, 'g');
  b.box(0, 0, d / 2 + 0.03, 1.4, 2.3, 0.08, 0x5a3e24);
  if (r > 0.5) { b.box(w / 4, H + 0.35, 0, w / 3, 1.2, d / 3, 0xd8d0bc); b.box(w / 4, H + 1.55, 0, w / 3 + 0.3, 0.12, d / 3 + 0.3, 0xc0392b); }   // Dachaufbau mit Markise
  if (r < 0.3) for (let f = 1; f < floors; f++) b.box(0, f * 3.2 - 0.1, d / 2 + 0.5, w * 0.5, 0.15, 1.0, M.darker(col, 0.7));   // Balkone
}
function tower(b, w, d, floors, r) {
  const H = floors * 3.4, glass = pick([0x4a6a8a, 0x5a7a8a, 0x3a5a6a], r);
  b.box(0, 0, 0, w, H, d, glass, 'g');
  for (let f = 0; f <= floors; f++) b.box(0, f * 3.4, 0, w + 0.15, 0.4, d + 0.15, 0xd8d6cc);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(sx * (w / 2 - 0.3), 0, sz * (d / 2 - 0.3), 0.7, H, 0.7, 0xd8d6cc);
  b.box(0, H + 0.4, 0, w * 0.5, 2.4, d * 0.5, 0x9a9a92); b.box(0, 0, d / 2 + 1, w * 0.6, 3.6, 2, 0xd8d6cc); b.box(0, 3.6, d / 2 + 1, w * 0.6 + 0.4, 0.2, 2.4, 0x3a3a3a);
}
function villa(b, r) {
  const col = pick([0xf2ece0, 0xe8dcc0, 0xf6f0e6], r);
  b.box(-2, 0, -2, 14, 3.4, 9, col); b.box(-4, 3.4, -3, 9, 3.2, 7, col); b.box(-2, 3.4, -2, 14.4, 0.25, 9.4, 0xb8b4aa); b.box(-4, 6.6, -3, 9.4, 0.25, 7.4, 0xb8b4aa);
  for (let x = -7; x < 5; x += 2.4) b.box(x, 0.8, 2.52, 1.6, 2.0, 0.06, 0x3a5a6a, 'g');
  b.box(4, 0, 5.5, 8, 0.3, 4.5, 0xe8e2d0); b.box(4, 0.05, 5.5, 6.6, 0.3, 3.2, 0x3fb6d6, 'g');   // Pool mit Rand
}
function rowHouses(b, n, w, d, r) {
  for (let i = 0; i < n; i++) { const fl = 2 + ((hash(r * 99, i) * 2) | 0), col = pick(FAC, hash(i, r * 77)), x = -((n - 1) * w) / 2 + i * w;
    b.box(x, 0, 0, w - 0.1, fl * 3, d, col); b.box(x, fl * 3, 0, w + 0.1, 0.3, d + 0.2, M.darker(col, 0.8));
    for (let f = 0; f < fl; f++) b.box(x, 1 + f * 3, d / 2 + 0.03, w * 0.45, 1.4, 0.06, 0x2a3a4a, 'g'); b.box(x - w * 0.25, 0, d / 2 + 0.04, 1, 2.2, 0.06, pick([0x2f6fd8, 0x3aa84a, 0xc0392b], hash(i, r)));
  }
}

export function buildTerraCity({ chunkOf, smallOf, mark, tileTop }) {
  const [sx0, sz0, sx1, sz1] = SITES.stadt.r; let n = 0;
  const lotFree = (x0, z0, x1, z1) => { if (Object.values(TERRA_PROPS).some(([px, pz]) => px - O.x > x0 - 9 && px - O.x < x1 + 9 && pz - O.z > z0 - 9 && pz - O.z < z1 + 9)) return false; for (let x = x0; x <= x1; x += 3) for (let z = z0; z <= z1; z += 3) { const gx = x + O.x, gz = z + O.z; if (terraRoadAt(gx, gz) || terraWater(gx, gz) || terraRailAt(gx, gz, 3) || shoreDistP(x, z) < 12) return false; } return true; };
  const place = (px, pz, rot, draw, r) => { const gx = px + O.x, gz = pz + O.z, b = chunkOf(gx, gz); b.at(gx, tileTop(gx, gz), gz, rot, 1); draw(b, r); b.at(0, 0, 0, 0); n++; };
  // Blöcke zwischen den Stadtstraßen (Raster wie in terraplan.js: x alle 40 m, z alle 36 m)
  for (let x0 = -230; x0 < 170; x0 += 40) for (let z0 = 82; z0 < 262; z0 += 36) {
    const bx0 = x0 + 6, bx1 = x0 + 34, bz0 = z0 + 6, bz1 = z0 + 30, cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2, D = districtAt(cx, cz), r = hash(x0, z0);
    if (cx < sx0 || cx > sx1 || cz < sz0 || cz > sz1) continue;
    if (D === 'freizeit') continue;
    const lots = D === 'geschaeft' ? [[cx - 6.5, cz, 11, 20], [cx + 6.5, cz, 11, 20]] : D === 'luxus' ? [[cx, cz, 26, 22]]
      : [[cx - 7, cz - 6, 13, 11], [cx + 7, cz - 6, 13, 11], [cx - 7, cz + 6, 13, 11], [cx + 7, cz + 6, 13, 11]];
    lots.forEach(([lx, lz, w, d], i) => {
      if (!lotFree(lx - w / 2, lz - d / 2, lx + w / 2, lz + d / 2)) return;
      const rr = hash(lx * 3.1, lz * 1.7), front = lz > cz ? 0 : Math.PI;
      if (D === 'geschaeft') place(lx, lz, 0, (b) => tower(b, w - 1, d - 3, 6 + Math.floor(rr * 7), rr), rr);
      else if (D === 'luxus') place(lx, lz, front, (b) => villa(b, rr), rr);
      else if (D === 'hafenviertel' || (D === 'zentrum' && rr < 0.35)) place(lx, lz, front, (b) => rowHouses(b, 3, w / 3, d - 2, rr), rr);
      else if (D === 'zentrum') place(lx, lz, front, (b) => townHouse(b, w - 1.5, d - 2, 3 + Math.floor(rr * 3), pick(FAC, rr), rr), rr);
      else if (rr < 0.82) { place(lx, lz, front, (b) => townHouse(b, w - 4, d - 4, 2 + Math.floor(rr * 2), pick(FAC, rr), rr), rr);   // Wohnhaus mit Garten
        const gx = lx + (i % 2 ? 4.5 : -4.5) + O.x, gz = lz + O.z, s = smallOf(gx, gz); s.at(gx, tileTop(gx, gz), gz, rr * 6, 1); M.oliveTree(s, rr, 0.8); s.at(0, 0, 0, 0); }
      else { const gx = lx + O.x, gz = lz + O.z, s = smallOf(gx, gz); s.boxM(gx, tileTop(gx, gz), gz, w - 2, 0.1, d - 2, 0x6aa04a); for (let k = 0; k < 3; k++) { s.at(gx - 3 + k * 3, tileTop(gx, gz), gz, k, 1); M.oliveTree(s, k + rr, 0.9); } s.at(0, 0, 0, 0); }   // kleiner Platz mit Bäumen
      mark(lx + O.x, lz + O.z, Math.max(w, d) / 2);
    });
  }
  // Stadtpark mit Stadion
  { const P = DISTRICTS.find((d) => d.id === 'freizeit').poly, xs = P.map((q) => q[0]), zs = P.map((q) => q[1]); let cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    // Stadion dorthin, wo keine Straße durch das Oval führt
    search: for (let rr = 0; rr < 40; rr += 4) for (let a = 0; a < 6.28; a += 0.5) { const tx = cx + Math.cos(a) * rr, tz = cz + Math.sin(a) * rr; if (pip(P, tx, tz) && lotFree(tx - 24, tz - 17, tx + 24, tz + 17)) { cx = tx; cz = tz; break search; } }
    const gx = cx + O.x, gz = cz + O.z, y = tileTop(gx, gz), b = chunkOf(gx, gz);
    b.boxM(gx, y, gz, 30, 0.1, 20, 0x4f9a3a); for (let k = -1; k <= 1; k += 2) b.boxM(gx, y + 0.1, gz + k * 9.6, 30, 0.02, 0.15, 0xf2f2ee); b.boxM(gx, y + 0.1, gz, 0.15, 0.02, 19.4, 0xf2f2ee);
    for (let a = 0; a < 32; a++) { const t = a / 32 * Math.PI * 2, x = gx + Math.cos(t) * 21, z = gz + Math.sin(t) * 15; b.at(x, y, z, -t + Math.PI / 2, 1); b.box(0, 0, 0, 4.4, 2, 3, 0xd8d6cc); b.box(0, 2, -0.8, 4.4, 2, 1.6, a % 4 ? 0xc0392b : 0xf2f2ee); b.box(0, 4, -1.4, 4.4, 1.6, 0.6, 0xd8d6cc); }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.boxM(gx + sx * 19, y, gz + sz * 13, 0.4, 14, 0.4, 0x8a8e92); b.boxM(gx + sx * 19, y + 14, gz + sz * 13, 2.4, 1.2, 0.4, 0xfff0b0, 'e'); }
    b.at(0, 0, 0, 0); mark(gx, gz, 24); n++;
    for (let i = 0; i < 40; i++) { const px = Math.min(...xs) + hash(i, 5) * (Math.max(...xs) - Math.min(...xs)), pz = Math.min(...zs) + hash(i, 6) * (Math.max(...zs) - Math.min(...zs)); if (!pip(P, px, pz) || Math.hypot(px - cx, (pz - cz) * 1.3) < 28) continue;
      const qx = px + O.x, qz = pz + O.z; if (terraRoadAt(qx, qz)) continue; const s = chunkOf(qx, qz); s.at(qx, tileTop(qx, qz), qz, i, 1); if (i % 3) M.oliveTree(s, i, 1.1); else M.palm(s, 22, i); s.at(0, 0, 0, 0); mark(qx, qz, 1.5); }
  }
  // Strandpromenade: Palmen an der Küstenstraße, Sonnenschirme und Strandbars am Strand
  for (let px = sx0 + 6; px < sx1 - 6; px += 8) {
    let pz = 0; for (let z = 300; z > 260; z -= 1) { if (terraRoadAt(px + O.x, z + O.z)) { pz = z; break; } } if (!pz) continue;
    const gx = px + O.x, gz = pz - 7 + O.z; if (!terraRoadAt(gx, gz) && !terraWater(gx, gz)) { const s = smallOf(gx, gz); s.at(gx, tileTop(gx, gz), gz, px, 1); M.palm(s, 24, Math.floor(px)); s.at(0, 0, 0, 0); mark(gx, gz, 1); }
    for (let z = pz + 6; z < pz + 30; z += 1) { const bx = px + O.x, bz = z + O.z, sd = shoreDistP(px, z); if (sd < 2) break; if (sd > 9 || terraRoadAt(bx, bz)) continue;
      const s = smallOf(bx, bz), y = tileTop(bx, bz), r = hash(px, 9);
      if (r < 0.6) { s.boxM(bx, y, bz, 0.1, 2.2, 0.1, 0xdddddd); s.boxM(bx, y + 2.2, bz, 2.4, 0.15, 2.4, pick([0xc0392b, 0x2f6fd8, 0xe8c030, 0x3aa84a], r)); s.boxM(bx + 1.2, y, bz + 0.4, 0.6, 0.2, 1.6, 0xffffff); }
      else if (r < 0.75) { s.boxM(bx, y, bz, 4, 2.6, 3, 0x9a7a52); s.boxM(bx, y + 2.6, bz, 4.6, 0.3, 3.6, 0xd8c890); }
      mark(bx, bz, 1.5); break;
    }
  }
  return n;
}
