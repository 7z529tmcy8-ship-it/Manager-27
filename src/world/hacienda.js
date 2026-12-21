// Welt 8 San Delgado: Hacienda del Sol auf dem Berg über der Stadt. 8 Ausbaustufen des Haupthauses
// (Landhaus bis Imperio del Sol) und 25 einzeln kaufbare Bauteile, Farben frei wählbar. Pferde laufen auf der Koppel.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import * as M from './models.js';
import { HAC, HAC_COLORS } from '../sim/data.js';
import { heightAt } from './map.js';

const CX = (HAC.x0 + HAC.x1) / 2, CZ = (HAC.z0 + HAC.z1) / 2, Y = HAC.y, HW = (HAC.x1 - HAC.x0) / 2, HD = (HAC.z1 - HAC.z0) / 2;
const darker = M.darker;
const GLASS = 0x2a3440;

export function hacColors(h) { const c = h?.colors ?? {}; const o = {}; for (const k of Object.keys(HAC_COLORS)) o[k] = HAC_COLORS[k][c[k] ?? 0][1]; return o; }

export function buildHaciendaStatic(h) {
  const b = new VB(), L = h?.level ?? 0, parts = new Set(h?.parts ?? []), C = hacColors(h);
  // Kasten in Plot-Koordinaten (x nach Osten, z nach Süden = Richtung Stadt), y über dem Plateau
  const bx = (x, y, z, w, hh, d, col, mat = 'm', opt) => b.boxM(CX + x, Y + y, CZ + z, w, hh, d, col, mat, opt);
  const at = (x, z, rot = 0, unit) => b.at(CX + x, Y, CZ + z, rot, unit);
  if (!L) {   // Bauplatz: Pflöcke, Schild, Felsen
    for (const [x, z] of [[-HW, -HD], [HW, -HD], [-HW, HD], [HW, HD]]) { bx(x, 0, z, 0.3, 1.5, 0.3, 0xeeeeee); bx(x, 1.1, z, 0.35, 0.35, 0.35, 0xd02020); }
    bx(0, 0, HD - 2, 0.4, 4, 0.4, 0x6a4a30); bx(0, 2.4, HD - 1.8, 7, 2.2, 0.2, 0xff5a3c); bx(0, 3.4, HD - 1.65, 5, 0.35, 0.05, 0xffffff); bx(0, 2.8, HD - 1.65, 3.6, 0.3, 0.05, 0xffffff);
    for (let k = 0; k < 14; k++) { at(-40 + (k * 37) % 80, -26 + (k * 19) % 52, k); if (k % 3) M.cactus(b, k * 31); else M.rock(b, k); }
    b.at(0, 0, 0, 0, 1); return b;
  }
  const F = C.fassade, R = C.dach, FR = C.rahmen, A = C.akzent, BD = C.boden, POOL = C.pool;
  // Boden: Plateau mit Pflaster um das Haus, Rasen außen
  bx(0, 0.01, 0, HW * 2 - 1, 0.05, HD * 2 - 1, 0x8a9a4a);
  bx(0, 0.03, 4, 40, 0.06, 40, BD);
  // Mauer rund um das Grundstück, Tor im Süden
  const wc = darker(F, 0.9);
  for (const [x, z, w, d] of [[0, -HD, HW * 2, 0.6], [-HW, 0, 0.6, HD * 2], [HW, 0, 0.6, HD * 2], [-(HW + 5) / 2 - 2.5, HD, HW - 5, 0.6], [(HW + 5) / 2 + 2.5, HD, HW - 5, 0.6]]) { bx(x, 0, z, w, 2.4, d, wc); bx(x, 2.4, z, w + 0.2, 0.25, d + 0.2, R); }
  for (let x = -HW + 6; x < HW; x += 12) if (Math.abs(x) > 6) bx(x, 2.65, HD, 0.5, 0.5, 0.5, 0xfff0b0, 'e');
  if (parts.has('tor')) {   // Monumentales Tor: zwei Pfeiler, Bogen mit Sonnenwappen
    for (const sx of [-1, 1]) { bx(sx * 4.2, 0, HD, 2.2, 7, 2.2, F); bx(sx * 4.2, 7, HD, 2.6, 0.5, 2.6, A, 'c'); bx(sx * 4.2, 7.5, HD, 1, 1, 1, A, 'c'); }
    bx(0, 6, HD, 6.4, 1.6, 1.6, F); bx(0, 7.6, HD, 4, 0.8, 1.4, R); bx(0, 6.2, HD + 0.82, 2.2, 1.2, 0.08, A, 'c');
    for (let k = 0; k < 9; k++) bx(-3.2 + k * 0.8, 0, HD + 0.3, 0.1, 5.4, 0.1, 0x1a1a1a);
  } else for (const sx of [-1, 1]) bx(sx * 3.2, 0, HD, 1, 3, 1, F);
  // Auffahrt
  bx(0, 0.06, HD - 8, 6, 0.06, 16, parts.has('auffahrt') ? BD : 0x9a8a70);
  if (parts.has('auffahrt')) for (let z = HD - 2; z > HD - 17; z -= 4) for (const sx of [-1, 1]) { at(sx * 4.5, z, z); M.palm(b, 30 + (Math.abs(z) % 3) * 3, Math.round(z * 7 + sx)); }
  b.at(0, 0, 0, 0, 1);

  // ---------- Haupthaus nach Stufe ----------
  const win = (x, y, z, w, hh, nx, nz) => { bx(x, y, z, nx ? 0.08 : w, hh, nz ? 0.08 : w, GLASS, 'w'); bx(x, y + hh, z, nx ? 0.14 : w + 0.3, 0.2, nz ? 0.14 : w + 0.3, FR); bx(x, y - 0.12, z, nx ? 0.14 : w + 0.3, 0.12, nz ? 0.14 : w + 0.3, FR); };
  const block = (x, z, w, d, fl, opt = {}) => {
    const hh = fl * 3.4; bx(x, 0, z, w, hh, d, F); bx(x, 0, z, w + 0.1, 0.6, d + 0.1, darker(F, 0.8));
    for (let f = 0; f < fl; f++) { const n = Math.max(1, Math.floor(w / 3)); for (let k = 0; k < n; k++) { const t = -w / 2 + (k + 0.5) * w / n; win(x + t, f * 3.4 + 0.9, z + d / 2 + 0.04, 1.2, f ? 1.6 : 1.9, 0, 1); win(x + t, f * 3.4 + 0.9, z - d / 2 - 0.04, 1.1, 1.5, 0, -1); }
      const m = Math.max(1, Math.floor(d / 3.4)); for (let k = 0; k < m; k++) { const t = -d / 2 + (k + 0.5) * d / m; win(x + w / 2 + 0.04, f * 3.4 + 0.9, z + t, 1.1, 1.5, 1, 0); win(x - w / 2 - 0.04, f * 3.4 + 0.9, z + t, 1.1, 1.5, 1, 0); } }
    roofOf(x, z, w, d, hh, opt.flat);
    return hh;
  };
  function roofOf(x, z, w, d, hh, flat) {
    if (parts.has('dach') && !flat && d > w * 1.2) {   // langer Flügel: First entlang z
      const slope = 0.42, half = w / 2 + 0.6, len = half / Math.cos(slope), rise = Math.tan(slope) * half;
      bx(x - half / 2, hh + rise / 2 - 0.1, z, d + 1.2, 0.25, len, R, 'm', { tilt: -slope, yaw: Math.PI / 2 }); bx(x + half / 2, hh + rise / 2 - 0.1, z, d + 1.2, 0.25, len, R, 'm', { tilt: slope, yaw: Math.PI / 2 });
      bx(x, hh + rise - 0.1, z, 0.4, 0.3, d + 1.2, darker(R, 0.8));
      for (const sz of [-1, 1]) for (let k = 0; k < 4; k++) bx(x, hh + k * rise / 4, z + sz * (d / 2 + 0.05), w * (1 - (k + 0.5) / 4), rise / 4, 0.1, F);
    } else if (parts.has('dach') && !flat) {   // Terrakotta: geneigte Ziegelflächen, Traufe
      const slope = 0.42, half = d / 2 + 0.6, len = half / Math.cos(slope), rise = Math.tan(slope) * half;
      bx(x, hh + rise / 2 - 0.1, z - half / 2, w + 1.2, 0.25, len, R, 'm', { tilt: -slope }); bx(x, hh + rise / 2 - 0.1, z + half / 2, w + 1.2, 0.25, len, R, 'm', { tilt: slope });
      bx(x, hh + rise - 0.1, z, w + 1.2, 0.3, 0.4, darker(R, 0.8));
      for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) bx(x + sx * (w / 2 + 0.05), hh + k * rise / 4, z, 0.1, rise / 4, d * (1 - (k + 0.5) / 4), F);   // Giebel in Stufen
    } else { bx(x, hh, z, w + 0.4, 0.3, d + 0.4, darker(F, 0.85)); for (const [px, pz, pw, pd] of [[0, d / 2, w, 0.3], [0, -d / 2, w, 0.3], [w / 2, 0, 0.3, d], [-w / 2, 0, 0.3, d]]) bx(x + px, hh + 0.3, z + pz, pw, 0.7, pd, F); }
  }
  let mainH = 0;
  if (L === 1) { mainH = block(0, -6, 16, 8, 1); for (const sx of [-6, -2, 2, 6]) bx(sx, 0, -1.2, 0.35, 3.2, 0.35, 0x6a4a30); bx(0, 3.2, -1, 16, 0.25, 2.6, R); }
  else if (L === 2) { mainH = block(0, -7, 22, 10, 2); for (let k = -3; k <= 3; k++) bx(k * 3.2, 0, -1.2, 0.4, 3.2, 0.4, F); bx(0, 3.2, -1, 22, 0.3, 2.8, darker(F, 0.85)); }
  else {
    const wingL = L >= 4 ? 18 : 12, mainFl = L >= 4 ? 2 : 2;
    mainH = block(0, -9, 26, 10, mainFl);
    for (const sx of [-1, 1]) block(sx * 10, -4 + wingL / 2, 6, wingL, L >= 4 ? 2 : 1);
    // Arkaden um den Innenhof
    for (let z = -2.5; z < -4 + wingL; z += 3) for (const sx of [-1, 1]) { bx(sx * 6.6, 0, z, 0.5, 3, 0.5, F); bx(sx * 6.6, 3, z, 0.6, 0.4, 3, F); }
    if (L >= 4) { bx(0, mainH, -13, 3, 5, 3, F); bx(0, mainH + 1.6, -11.48, 1.4, 2, 0.06, 0x3a3020); bx(0, mainH + 2.2, -11.6, 0.8, 0.8, 0.8, 0xc8a040, 'c'); roofOf(0, -13, 3, 3, mainH + 5); }
    if (L >= 5) { block(0, -9, 12, 8, 3, { flat: true }); for (let k = 0; k < 10; k++) bx(-5.4 + k * 1.2, 10.5, -5, 0.3, 0.9, 0.3, 0xf2f2ee); bx(0, 10.2 + 0.9, -5, 12, 0.2, 0.4, 0xf2f2ee); for (let k = 0; k < 4; k++) bx(0, k * 0.25, -3.6 + k * 0.6, 8 - k * 0.6, 0.25, 0.6, BD); }
    if (L >= 6) {
      block(0, -4 + wingL + 1.5, 26, 3, 1); bx(0, 0, -4 + wingL + 3.06, 4, 3, 0.1, 0x3a3020);
      for (const [x, z] of [[-13, -14], [13, -14], [-13, -4 + wingL + 1.5], [13, -4 + wingL + 1.5]]) { bx(x, 0, z, 4, 11, 4, F); roofOf(x, z, 4, 4, 11); if (L >= 8) { for (let k = 0; k < 4; k++) bx(x, 11.3 + k * 0.6, z, 3 - k * 0.7, 0.6, 3 - k * 0.7, A, 'c'); } win(x, 7, z + 2.04, 1.2, 2, 0, 1); }
    }
    if (L >= 7) {   // Goldene Sonne an der Fassade, Terrassen in Stufen
      const sz = -4.96; bx(0, 6, sz, 3.2, 3.2, 0.15, A, 'c'); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; bx(Math.cos(a) * 2.6, 7.6 + Math.sin(a) * 2.6, sz - 0.02, 0.6, 0.6, 0.1, A, 'c'); }
      for (let k = 0; k < 3; k++) bx(0, 0, -4 + wingL + 4 + k * 2.4, 34 - k * 6, 0.4 + k * 0.01, 2.4, BD);
    }
    if (L >= 8) {   // Riesige Sonnenscheibe auf dem Dach, Lichtband
      const ty = (L >= 5 ? 10.2 : mainH) + 1.2;
      for (let k = 0; k < 6; k++) { const w = 6 - Math.abs(k - 2.5) * 1.4; bx(0, ty + k * 1.1, -9, w, 1.1, 0.5, A, 'c'); }
      bx(0, ty, -9, 0.6, 7, 0.6, A, 'c');
      for (const z of [-14.2, -3.8]) bx(0, mainH - 0.4, z, 26, 0.15, 0.1, 0xfff0b0, 'e');
    }
  }
  const roofTop = L >= 5 ? 10.2 : mainH;
  // ---------- Bauteile ----------
  if (parts.has('saeulen')) { const z0 = L >= 3 ? -3.6 : L === 2 ? -1.2 : -1; const w = L >= 3 ? 26 : L === 2 ? 22 : 16; for (let x = -w / 2 + 1; x <= w / 2 - 1; x += 2.6) { bx(x, 0, z0 + 0.6, 0.6, 3.2, 0.6, 0xf2f2ee); bx(x, 3.2, z0 + 0.6, 0.9, 0.3, 0.9, A, 'c'); } bx(0, 3.5, z0 + 0.6, w, 0.6, 1.4, 0xf2f2ee); }
  if (parts.has('fluegel') && L >= 3) for (const sx of [-1, 1]) block(sx * 18, -5, 8, 14, 2);
  if (parts.has('innenhof') && L >= 3) { bx(0, 0.08, 4, 10, 0.08, 10, 0x5a9a3a); for (const [x, z] of [[-3, 1], [3, 1], [-3, 7], [3, 7]]) { at(x, z, x + z, 0.25); b.box(0, 0, 0, 1.2, 6, 1.2, 0x6a4a30); b.box(0, 6, 0, 7, 5, 7, 0x3a8a3a); for (let q = 0; q < 5; q++) b.box(-2.5 + q * 1.2, 8 + (q % 2) * 2, 3.6, 0.8, 0.8, 0.4, 0xf2a030); b.at(0, 0, 0, 0, 1); } bx(0, 0, 4, 2.4, 0.7, 2.4, 0xd8c8a8); bx(0, 0.7, 4, 2, 0.06, 2, POOL, 'g'); bx(0, 0, 4, 0.4, 1.5, 0.4, 0xf2f2ee); }
  if (parts.has('dachterrasse') && L >= 2) { const y = roofTop + 0.3; for (let k = 0; k < 4; k++) bx(-6 + k * 4, y, -8, 1.2, 0.35, 2.4, 0xffffff); for (const [x, z] of [[-9, -10], [9, -10], [-9, -6], [9, -6]]) bx(x, y, z, 0.15, 2.6, 0.15, 0x6a4a30); bx(0, y + 2.6, -8, 19, 0.08, 5, 0xf2ead8); for (let k = 0; k < 4; k++) bx(-7.5 + k * 5, y, -11, 0.6, 0.7, 0.6, 0x3a8a3a); }
  if (parts.has('brunnen')) { const z = 20; bx(0, 0, z, 7, 0.9, 7, 0xd8c8a8); bx(0, 0.9, z, 6.2, 0.1, 6.2, POOL, 'g'); bx(0, 0, z, 0.8, 3, 0.8, 0xf2f2ee); bx(0, 2, z, 3, 0.3, 3, 0xd8c8a8); bx(0, 2.3, z, 2.6, 0.06, 2.6, POOL, 'g'); bx(0, 3, z, 1.4, 0.25, 1.4, 0xd8c8a8); bx(0, 3.6, z, 0.3, 0.6, 0.3, 0xd8f0ff, 'e'); }
  if (parts.has('statue')) { const z = 27; bx(0, 0, z, 3, 2, 3, 0xd8c8a8); bx(0, 2, z, 2.4, 0.3, 2.4, 0xc8a040, 'c'); bx(0, 2.3, z, 1, 1.6, 2.6, 0xd8a830, 'c'); bx(0, 3.4, z + 1.3, 0.8, 1, 0.6, 0xd8a830, 'c'); for (const [x, zz] of [[-0.35, -1], [0.35, -1], [-0.35, 1], [0.35, 1]]) bx(x, 2.3, z + zz, 0.25, 1.1, 0.25, 0xd8a830, 'c'); bx(0, 3.9, z, 0.6, 1.4, 0.6, 0xd8a830, 'c'); bx(0, 5.3, z, 0.4, 0.4, 0.4, 0xd8a830, 'c'); bx(0, 5.6, z, 1.1, 0.12, 1.1, 0xd8a830, 'c'); }
  if (parts.has('garage')) { const x = -13, z = 28; bx(x, 0, z, 9, 3.6, 6, F); roofOf(x, z, 9, 6, 3.6); for (let k = 0; k < 3; k++) bx(x - 3 + k * 3, 0.2, z - 3.04, 2.5, 2.8, 0.08, 0x8fc4d8, 'g'); for (let k = 0; k < 3; k++) { at(x - 3 + k * 3, z - 5.5, Math.PI); M.sportsCar(b, [0xc0392b, 0x1a1a1a, 0xd8a830][k]); } b.at(0, 0, 0, 0, 1); }
  if (parts.has('infinity')) { const x = 30, z = 25; bx(x, 0, z, 17, 0.9, 10, 0xf2f2ee); bx(x, 0.85, z, 16, 0.1, 9, POOL, 'g'); bx(x, -1.4, z + 5.2, 17, 2.3, 0.4, POOL, 'g'); for (let k = 0; k < 5; k++) bx(x - 6 + k * 3, 0.1, z - 7, 1.1, 0.35, 2.4, 0xffffff); for (const dx of [-8, 8]) { at(x + dx, z - 8, dx); M.palm(b, 26, dx); } b.at(0, 0, 0, 0, 1); }
  if (parts.has('poolbar')) { const x = 19.5, z = 25; bx(x, 0, z, 3, 1.2, 7, 0x6a4a30); bx(x, 1.2, z, 3.3, 0.15, 7.3, BD); for (const dz of [-3, 3]) bx(x, 0, z + dz, 0.2, 3.2, 0.2, 0x6a4a30); bx(x, 3.2, z, 4, 0.3, 8, 0xd8b878); for (let k = 0; k < 4; k++) bx(x + 2.2, 0, z - 2.4 + k * 1.6, 0.6, 0.9, 0.6, A); for (let k = 0; k < 5; k++) bx(x - 1, 1.35, z - 2.8 + k * 1.4, 0.3, 0.5, 0.3, [0xd84a6a, 0xf2a030, 0x3ab0a8][k % 3], 'g'); }
  if (parts.has('party')) { const x = 30, z = 13; bx(x, 0, z, 17, 0.4, 8, 0x8a6440); for (const [dx, dz] of [[-8, -3.6], [8, -3.6], [-8, 3.6], [8, 3.6]]) bx(x + dx, 0.4, z + dz, 0.2, 3.6, 0.2, 0x3a3a3a); for (const dz of [-3.6, 3.6]) for (let k = 0; k < 16; k++) bx(x - 7.5 + k, 3.7, z + dz, 0.25, 0.25, 0.25, [0xffe080, 0xff8ad8, 0x8ae8ff][k % 3], 'e'); for (let k = 0; k < 3; k++) bx(x - 5 + k * 5, 0.4, z + 1, 3, 0.7, 1.4, 0xf2ead8); bx(x + 6, 0.4, z - 2, 2.4, 1.1, 1.2, 0x1a1a1a); bx(x + 6, 1.5, z - 2, 2, 0.1, 0.9, 0x3cff7a, 'e'); }
  if (parts.has('wasserfall')) { const x = -31, z = 24; bx(x, 0, z, 15, 0.8, 10, 0xd8c8a8); bx(x, 0.75, z, 14, 0.1, 9, POOL, 'g'); for (let k = 0; k < 6; k++) bx(x - 6 + k * 2.4, 0.8, z - 4.8, 2.6, 2 + (k % 3) * 1.4, 2.2, [0x8a7a6a, 0x9a8a78, 0x7a6a5a][k % 3]); bx(x, 1.2, z - 3.7, 3, 2.8, 0.3, 0xd8f4ff, 'g'); bx(x, 0.86, z - 3, 3.4, 0.06, 1.6, 0xffffff); at(x - 6, z - 6, 1); M.palm(b, 28, 7); at(x + 6, z - 6, 2); M.palm(b, 24, 9); b.at(0, 0, 0, 0, 1); }
  if (parts.has('fussball')) { const x = -31, z = 10; bx(x, 0.06, z, 22, 0.06, 10, 0x4a9a3a); bx(x, 0.13, z, 0.15, 0.02, 10, 0xf2f2ee); for (const sx of [-1, 1]) { bx(x + sx * 10.8, 0, z - 1.6, 0.15, 1.8, 0.15, 0xffffff); bx(x + sx * 10.8, 0, z + 1.6, 0.15, 1.8, 0.15, 0xffffff); bx(x + sx * 10.8, 1.8, z, 0.15, 0.15, 3.3, 0xffffff); } for (const [dx, dz] of [[-11.5, -5.5], [11.5, 5.5]]) { bx(x + dx, 0, z + dz, 0.25, 8, 0.25, 0x8a8e92, 'c'); bx(x + dx, 8, z + dz, 1, 0.5, 0.5, 0xfff0b0, 'e'); } }
  if (parts.has('gaeste')) { const x = -33, z = -6; bx(x, 0, z, 12, 3.4, 9, F); roofOf(x, z, 12, 9, 3.4); win(x - 3, 0.9, z + 4.54, 1.4, 1.8, 0, 1); win(x + 3, 0.9, z + 4.54, 1.4, 1.8, 0, 1); bx(x, 0, z + 4.55, 1.3, 2.4, 0.08, FR); bx(x, 0.03, z + 7, 12, 0.06, 4, BD); bx(x + 3, 0.1, z + 7, 4, 0.3, 2.4, POOL, 'g'); }
  if (parts.has('turm')) { const x = -45, z = 29; bx(x, 0, z, 4, 16, 4, F); for (let k = 1; k < 4; k++) win(x, k * 4, z + 2.04, 1, 1.6, 0, 1); bx(x, 16, z, 5, 0.4, 5, darker(F, 0.85)); for (const [dx, dz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) bx(x + dx, 16.4, z + dz, 0.4, 2.6, 0.4, F); bx(x, 19, z, 5.4, 0.4, 5.4, R); bx(x, 19.4, z, 3, 1, 3, R); bx(x, 20.4, z, 0.2, 2, 0.2, 0x3a3a3a); bx(x + 0.6, 21.6, z, 1.2, 0.7, 0.06, A); }
  if (parts.has('kakteen')) for (let k = 0; k < 12; k++) { at(-46 + (k % 2) * 2.6, -22 + k * 3.6, k); if (k % 3 === 2) M.agave(b, k); else M.cactus(b, k * 77); b.at(0, 0, 0, 0, 1); }
  if (parts.has('stall')) { const x = -40, z = -27; bx(x, 0, z, 11, 4, 7, 0x9a6a44); roofOf(x, z, 11, 7, 4); for (let k = 0; k < 3; k++) { bx(x - 3.5 + k * 3.5, 0, z + 3.54, 2.2, 1.4, 0.08, 0x6a4a30); bx(x - 3.5 + k * 3.5, 1.4, z + 3.54, 2.2, 1.2, 0.04, 0x2a2020); } bx(x + 6.5, 0, z, 2, 1.2, 3, 0xd8c070); }
  if (parts.has('koppel')) { const x = -23, z = -26, w = 16, d = 12; bx(x, 0.04, z, w, 0.06, d, 0x8aa04a); for (const [px, pz, pw, pd] of [[0, -d / 2, w, 0.12], [0, d / 2, w, 0.12], [-w / 2, 0, 0.12, d], [w / 2, 0, 0.12, d]]) { bx(x + px, 0.6, z + pz, pw, 0.12, pd, 0xf2ead8); bx(x + px, 1.2, z + pz, pw, 0.12, pd, 0xf2ead8); } for (let k = -w / 2; k <= w / 2; k += 2) for (const sz of [-1, 1]) bx(x + k, 0, z + sz * d / 2, 0.2, 1.4, 0.2, 0xf2ead8); bx(x + 5, 0, z + 3, 2, 0.6, 1, 0x6a4a30); bx(x + 5, 0.6, z + 3, 1.8, 0.1, 0.8, 0x43b9bd, 'g'); }
  if (parts.has('kino')) { const x = -4, z = -28; bx(x, 0, z - 2.5, 0.3, 6, 0.3, 0x3a3a3a); bx(x - 7, 0, z - 2.5, 0.3, 6, 0.3, 0x3a3a3a); bx(x + 7, 0, z - 2.5, 0.3, 6, 0.3, 0x3a3a3a); bx(x, 1.5, z - 2.6, 13, 4.5, 0.12, 0xf2f2ee); bx(x, 1.5, z - 2.5, 12.4, 4, 0.06, 0x8ad8ff, 'e'); for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) bx(x - 5 + k * 3.3, 0.1, z + 1 + r * 2.6, 1.8, 0.4, 2, [0xc0392b, 0xe3bd63][r]); }
  if (parts.has('see')) { const x = 16, z = -26; for (let k = 0; k < 4; k++) bx(x, 0.04 - k * 0.01, z, 18 - k * 1.6, 0.08, 11 - k * 1.4, k === 0 ? 0xd8c8a8 : POOL, k ? 'g' : 'm'); bx(x - 4, 0.2, z + 3, 1.4, 0.15, 6, 0x8a6440); bx(x + 2, 0.1, z - 1, 1.4, 0.4, 3.4, 0xc0392b); for (const [dx, dz] of [[-9, -4], [9, 4]]) { at(x + dx, z + dz, dx); M.palm(b, 24, dx + 3); } b.at(0, 0, 0, 0, 1); }
  if (parts.has('tennis')) { const x = 37, z = -9; bx(x, 0.05, z, 22, 0.06, 10, 0xc8673f); bx(x, 0.12, z, 0.1, 0.02, 10, 0xffffff); bx(x, 0.12, z - 4.5, 22, 0.02, 0.1, 0xffffff); bx(x, 0.12, z + 4.5, 22, 0.02, 0.1, 0xffffff); bx(x, 0, z, 0.08, 1, 10, 0xf2f2f2); bx(x, 0, z - 5.2, 22, 2.6, 0.06, 0x3a6a4a); }
  if (parts.has('basketball')) { const x = 32, z = 4; bx(x, 0.05, z, 12, 0.06, 7, 0x6a6f78); bx(x, 0.12, z, 0.08, 0.02, 7, 0xffffff); for (const sx of [-1, 1]) { bx(x + sx * 5.8, 0, z, 0.2, 3.2, 0.2, 0x3a3a3a); bx(x + sx * 5.6, 3.2, z, 0.1, 1.1, 1.8, 0xffffff); bx(x + sx * 5.3, 3.1, z, 0.5, 0.06, 0.5, 0xf28a3a); } }
  if (parts.has('helipad')) { const x = 38, z = -27; bx(x, 0, z, 10, 0.3, 10, 0x2a2f3a); bx(x, 0.31, z, 8.6, 0.04, 8.6, 0xffffff); bx(x, 0.32, z, 8, 0.05, 8, 0x2a2f3a); for (const dx of [-1.4, 1.4]) bx(x + dx, 0.36, z, 0.5, 0.04, 3.6, 0xffffff); bx(x, 0.36, z, 2.4, 0.04, 0.5, 0xffffff); for (const [dx, dz] of [[-4.8, -4.8], [4.8, -4.8], [-4.8, 4.8], [4.8, 4.8]]) bx(x + dx, 0.3, z + dz, 0.4, 0.3, 0.4, 0xfff0b0, 'e'); at(x, z, 0.6); b.oy += 0.35; M.helicopter(b); b.at(0, 0, 0, 0, 1); }
  b.at(0, 0, 0, 0, 1);
  return b;
}

/** Zufahrt vom Tor hinunter zur Stadtstraße (Asphalt mit Laternen) */
export function buildHaciendaRoad(b) {
  const pts = [[HAC.gate.x, HAC.gate.z + 0.5], [HAC.gate.x, -100], [-182.5, -90.5]];
  for (let k = 0; k < pts.length - 1; k++) {
    const [ax, az] = pts[k], [bx2, bz] = pts[k + 1], L = Math.hypot(bx2 - ax, bz - az), n = Math.ceil(L / 1.6);
    for (let i = 0; i <= n; i++) { const x = ax + (bx2 - ax) * i / n, z = az + (bz - az) * i / n, y = heightAt(x, z), ux = Math.abs(bx2 - ax) > Math.abs(bz - az);
      b.boxM(x, y + 0.02, z, ux ? 1.8 : 5.4, 0.12, ux ? 5.4 : 1.8, 0x48494b);
      if (i % 7 === 3) { const lx = ux ? x : x + 3.3, lz = ux ? z + 3.3 : z; b.boxM(lx, heightAt(lx, lz), lz, 0.16, 4, 0.16, 0x2a2a2a); b.boxM(lx, heightAt(lx, lz) + 3.8, lz, 0.4, 0.3, 0.4, 0xffe2a0, 'e'); } }
  }
  return b;
}

/** Pferde: laufen auf der Koppel oder stehen vor dem Stall */
export function buildHaciendaDynamic(h, mats) {
  const group = new THREE.Group(), parts = new Set(h?.parts ?? []);
  if (!(h?.level) || !parts.has('stall')) return { group, tick() {} };
  const horses = [0x6a4428, 0x2a1e16, 0xe8dcc8].map((col, i) => {
    const v = new VB(); v.at(0, 0, 0, 0, 1);
    v.box(0, 1.1, 0, 0.7, 0.8, 2, col); v.box(0, 1.6, 1.1, 0.45, 0.9, 0.5, col, 'm', { tilt: 0.5 }); v.box(0, 2.0, 1.55, 0.4, 0.4, 0.8, col);
    v.box(0, 1.85, 0.95, 0.12, 0.7, 0.4, 0x1a1410); v.box(0, 1.3, -1.05, 0.15, 0.7, 0.15, 0x1a1410, 'm', { tilt: -0.4 });
    for (const [x, z] of [[-0.22, 0.75], [0.22, 0.75], [-0.22, -0.75], [0.22, -0.75]]) v.box(x, 0, z, 0.18, 1.1, 0.18, darker(col, 0.8));
    const g = v.build(mats); group.add(g); return { g, i };
  });
  const koppel = parts.has('koppel');
  function tick(time) {
    for (const H of horses) {
      let x, z, yaw;
      if (koppel) { const t = time * 0.08 + H.i * 2.1, kx = CX - 23, kz = CZ - 26; x = kx + Math.sin(t) * 5.5; z = kz + Math.sin(t * 1.7 + H.i) * 3.6; const dx = Math.cos(t) * 5.5, dz = Math.cos(t * 1.7 + H.i) * 1.7 * 3.6; yaw = Math.atan2(dx, dz); }
      else { x = CX - 43.5 + H.i * 3.5; z = CZ - 22.5; yaw = Math.sin(time * 0.3 + H.i) * 0.3; }
      H.g.position.set(x, Y + Math.abs(Math.sin(time * 4 + H.i)) * (koppel ? 0.05 : 0), z); H.g.rotation.y = yaw;
    }
  }
  return { group, tick };
}
export const HAC_CENTER = { x: CX, z: CZ, y: Y };
