// Privat-Marina am Strand vor der Residenz: Steg, Bootshaus, Yachten, Mole mit Leuchtfeuer, Clubhaus.
import * as M from './models.js';
import { heightAt } from './map.js';
import { MARINA } from '../sim/data.js';

const SEA = 0.15, DECK = 1.05, WOOD = 0x9a7a58, WOOD2 = 0x8a6a44, WHITE = 0xf4f4f0, GLASS = 0x22303f;

/** Speedboot, Nase nach +z (Voxel) */
export function speedboat(b, col = 0x2a5fc0) {
  b.box(0, 0, 0, 8, 3, 22, WHITE); b.box(0, 0.4, 12, 5, 2.6, 4, WHITE); b.box(0, 0, 14, 2, 2.2, 2, WHITE);
  b.box(0, 1, 0, 8.1, 1, 22.1, col); b.box(0, 3, 2, 7, 0.4, 12, 0xd8c8a8); b.box(0, 3.4, 7, 6, 2.2, 0.3, 0x8fc4d8, 'g', { tilt: -0.5 });
  b.box(0, 3.4, -9, 2.4, 2, 2.4, 0x2a2a2a);
}
/** Yacht: len in Voxeln (64 = 16 m, 160 = 40 m), Nase nach +z */
export function yacht(b, len = 64, heli = false, accent = 0x1d2433) {
  const w = len * 0.2, hl = len / 2;
  const seg = (hl * 0.79) / 6;
  for (let k = 0; k < 6; k++) { const t = (k + 0.5) / 6; b.box(0, 0.4 * k, hl * 0.21 + (k + 0.5) * seg, w * (1 - t * t * 0.8), 6 - 0.4 * k, seg + 0.4, WHITE); }
  b.box(0, 0, -hl * 0.15, w, 6, len * 0.72, WHITE);
  b.box(0, 2.6, -hl * 0.15, w + 0.2, 1, len * 0.72, accent);
  const decks = len >= 120 ? 3 : 2;
  for (let d = 0; d < decks; d++) {
    const dl = len * (0.5 - d * 0.1), dw = w * (0.86 - d * 0.12), y = 6 + d * 5;
    b.box(0, y, -hl * 0.1 + d * len * 0.02, dw, 5, dl, WHITE);
    b.box(0, y + 1.4, -hl * 0.1 + d * len * 0.02, dw + 0.15, 2.2, dl - 2, GLASS, 'g');
  }
  const ty = 6 + decks * 5;
  b.box(0, ty, len * 0.02, 2, 6, 2, WHITE); b.box(0, ty + 6, len * 0.02, 6, 0.6, 1, WHITE); b.box(0, ty + 6.6, len * 0.02, 1.4, 1.4, 1.4, 0xd8d6cc);
  if (heli) {
    const hz = -hl * 0.62;
    b.box(0, 6, hz, w * 0.9, 1, len * 0.18, 0x2a2f3a); b.box(0, 7, hz, w * 0.7, 0.1, w * 0.7, 0xffffff); b.box(0, 7.05, hz, w * 0.62, 0.1, w * 0.62, 0x2a2f3a);
    for (const dx of [-2.4, 2.4]) b.box(dx, 7.1, hz, 1.6, 0.1, 9, 0xffffff); b.box(0, 7.1, hz, 4, 0.1, 1.6, 0xffffff);
  }
  b.box(w / 2 + 0.05, 1.2, hl * 0.1, 0.1, 0.6, 0.6, 0x3cff7a, 'e'); b.box(-w / 2 - 0.05, 1.2, hl * 0.1, 0.1, 0.6, 0.6, 0xff3a3a, 'e');
}
function jetski(b, col) { b.box(0, 0, 0, 4, 2, 10, col); b.box(0, 2, -1, 2, 1.6, 3, 0x2a2a2a); b.box(0, 2, 3, 3, 1.4, 1, 0x2a2a2a); }
function pier(b, x0, z0, x1, z1, w = 3) {
  const along = Math.abs(z1 - z0) > Math.abs(x1 - x0), L = Math.hypot(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  b.boxM(cx, DECK, cz, along ? w : L, 0.25, along ? L : w, WOOD);
  for (let t = 0; t <= L; t += 4) for (const s of [-1, 1]) { const x = along ? x0 + s * (w / 2 - 0.2) : x0 + (x1 > x0 ? t : -t), z = along ? z0 + (z1 > z0 ? t : -t) : z0 + s * (w / 2 - 0.2); b.boxM(x, -1, z, 0.35, DECK + 1, 0.35, WOOD2); }
}

export function buildMarina(b, s) {
  const L = s.marina?.level ?? 0; if (!L) return;
  const x = MARINA.x;
  // Weg vom Prunktor über die Straße zum Strand
  for (let z = 91; z <= 112; z += 1.5) b.boxM(x, heightAt(x, z) + 0.04, z, 3, 0.08, 1.5, z % 3 < 1.5 ? 0xd8d0c0 : 0xcfc6b4);
  for (let z = 98; z <= 110; z += 4) for (const dx of [-2.4, 2.4]) { const y = heightAt(x + dx, z); b.boxM(x + dx, y, z, 0.18, 2.4, 0.18, 0x2a2a2a); b.boxM(x + dx, y + 2.4, z, 0.4, 0.4, 0.4, 0xfff0b0, 'e'); }
  const end = [0, 135, 145, 152, 160][L];
  pier(b, x, 112, x, end);
  b.at(x + 4, SEA - 0.3, 126, 0); speedboat(b, 0x2a5fc0);
  if (L >= 2) {
    pier(b, x - 8, end - 1.5, x + 8, end - 1.5, 3);
    b.at(x - 10, 0.5, 106, 0); b.box(0, 0, 0, 30, 14, 22, WOOD); b.box(0, 14, 0, 33, 1, 25, 0x2f5fa8); b.box(0, 15, 0, 26, 3, 18, 0x2f5fa8); b.box(0, 1, 11.1, 14, 10, 0.3, 0x3a3a3a);
    b.at(x + 6, SEA - 0.5, end - 8, 0); yacht(b, 64, false, 0x1d2433);
  }
  if (L >= 3) {
    for (let k = 0; k <= 12; k++) { const t = k / 12, mx = -182 + Math.sin(t * 1.3) * 6, mz = 116 + t * 46; b.boxM(mx, -1, mz, 4.5, 2.4, 4.5, [0x9a9488, 0x8a8478, 0xa8a094][k % 3]); }
    const lx = -176, lz = 162; b.boxM(lx, -1, lz, 4, 2.4, 4, 0x8a8478);
    for (let k = 0; k < 8; k++) b.boxM(lx, 1.4 + k * 1.1, lz, 2.4 - k * 0.1, 1.1, 2.4 - k * 0.1, k % 2 ? 0xc0392b : 0xf2f2f2);
    b.boxM(lx, 10.2, lz, 2, 1.4, 2, 0x8fc4d8, 'g'); b.boxM(lx, 10.5, lz, 1, 0.8, 1, 0xfff6c0, 'e'); b.boxM(lx, 11.6, lz, 2.4, 0.4, 2.4, 0x2a2a2a);
    b.at(x - 6, SEA - 0.6, end + 5, -Math.PI / 2); yacht(b, 160, true, 0x2a3a5a);
    b.at(x + 6.4, SEA - 0.6 + 1.85, end + 5, -Math.PI / 2 + 0.3); M.helicopter(b);
  }
  if (L >= 4) {
    pier(b, x + 14, 114, x + 14, 158); pier(b, x + 14, 158, x + 26, 158);
    b.at(x + 22, SEA - 0.6, 140, 0); yacht(b, 150, false, 0x5a1a2a);
    b.at(x + 14, 0.5, 106, 0); b.box(0, 0, 0, 40, 12, 22, 0xf2ece0); b.box(0, 1, 11.1, 36, 9, 0.2, 0x8fc4d8, 'g'); b.box(0, 12, 0, 44, 1, 26, 0xd8b04a, 'c'); b.box(0, 13, 0, 20, 3, 14, 0xf2ece0);
    for (let k = 0; k < 4; k++) { b.at(x + 9 + k * 1.6, SEA, 120 + (k % 2) * 3, 0.3 * k); jetski(b, [0xf4b23a, 0xc0392b, 0x2fb36a, 0x2a5fc0][k]); }
    for (let z = 114; z <= end; z += 2.5) for (const xx of [x - 1.6, x + 1.6]) b.boxM(xx, DECK + 0.25, z, 0.16, 0.16, 0.16, [0xfff0b0, 0x8ad0ff][Math.round(z) % 2], 'e');
  }
}
