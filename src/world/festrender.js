// Welt 12 „Festival Empire“: Darstellung der frei gebauten Anlage, Vorschau (grün/rot) und Schriftzüge.
// Jedes Bauteil wird in seinem eigenen Koordinatensystem gebaut: u = quer (rechts), v = nach vorne (zum Publikum),
// y = Höhe. Drehung in 90°-Schritten. Stahlgerüste als feine Gitter (Gurte, Sprossen, Diagonalen).
import * as THREE from '../../vendor/three.module.min.js';
import { VB, disposeGroup } from './voxel.js';
import { PY, FEST } from './paris.js';
import { FC, graffiti } from './festsite.js';
import { FEST_ITEMS, FEST_COLORS, festOf, frontDir, footprint, baseY } from '../sim/festival.js';

const STEEL = FC.steel, BLACK = 0x16181b, WOOD = FC.wood, GLASS = 0xbfe0ea, WARM = 0xffd890;
const SHIRT = [0xc0392b, 0x2f5fa8, 0xf2f2ee, 0x1a1a1e, 0x3a8a5a, 0xe8c04a, 0x8a5a3a, 0x5a3a8a];
const col = (it, d = 0) => FEST_COLORS[it.c ?? d] ?? FEST_COLORS[d];

/** Lokales Koordinatensystem eines Bauteils */
function frame(b, it, y0) {
  const [fx, fz] = frontDir(it.r), rx = -fz, rz = fx, yaw = Math.atan2(fx, fz);
  const L = (u, y, v, w, h, d, c, m = 'm', o = {}) => b.boxM(it.x + u * rx + v * fx, y0 + y, it.z + u * rz + v * fz, w, h, d, c, m, { yaw: yaw + (o.side ? Math.PI / 2 : 0), tilt: o.tilt ?? 0 });
  return L;
}
/** Gitterstütze (vier Gurte, Sprossen, Diagonalen) */
function trussCol(L, u, v, y, h, s = 0.45) {
  for (const du of [-s / 2, s / 2]) for (const dv of [-s / 2, s / 2]) L(u + du, y, v + dv, 0.07, h, 0.07, STEEL);
  for (let k = 0.5; k < h; k += 0.75) { L(u, y + k, v - s / 2, s, 0.05, 0.05, STEEL); L(u, y + k, v + s / 2, s, 0.05, 0.05, STEEL); L(u - s / 2, y + k, v, 0.05, 0.05, s, STEEL); L(u + s / 2, y + k, v, 0.05, 0.05, s, STEEL); }
  for (let k = 0.5; k < h - 0.8; k += 1.5) L(u, y + k, v - s / 2, 0.04, Math.hypot(0.75, s), 0.04, STEEL, 'm', { side: true, tilt: Math.atan2(s, 0.75) });
}
/** Gitterträger entlang u (von u0 bis u1) bei v, Unterkante y */
function trussU(L, u0, u1, v, y, s = 0.45) {
  const len = u1 - u0, m = (u0 + u1) / 2;
  for (const dy of [0, s]) for (const dv of [-s / 2, s / 2]) L(m, y + dy, v + dv, len, 0.07, 0.07, STEEL);
  const n = Math.max(1, Math.round(len / s));
  for (let k = 0; k < n; k++) { const uu = u0 + (k + 0.5) * len / n, t = (k % 2 ? 1 : -1) * Math.atan2(len / n, s); for (const dv of [-s / 2, s / 2]) L(uu, y, v + dv, 0.04, Math.hypot(len / n, s), 0.04, STEEL, 'm', { side: true, tilt: t }); }
}
/** Gitterträger entlang v */
function trussV(L, v0, v1, u, y, s = 0.45) {
  const len = v1 - v0, m = (v0 + v1) / 2;
  for (const dy of [0, s]) for (const du of [-s / 2, s / 2]) L(u + du, y + dy, m, 0.07, 0.07, len, STEEL);
  const n = Math.max(1, Math.round(len / s));
  for (let k = 0; k < n; k++) { const vv = v0 + (k + 0.5) * len / n, t = (k % 2 ? 1 : -1) * Math.atan2(len / n, s); for (const du of [-s / 2, s / 2]) L(u + du, y, vv, 0.04, Math.hypot(len / n, s), 0.04, STEEL, 'm', { tilt: t }); }
}
function person(L, u, y, v, c, sit = false) {
  if (!sit) { L(u - 0.13, y, v, 0.2, 0.85, 0.24, 0x2a2e3a); L(u + 0.13, y, v, 0.2, 0.85, 0.24, 0x2a2e3a); }
  const yy = sit ? y + 0.45 : y + 0.85; L(u, yy, v, 0.5, 0.6, 0.3, c); L(u, yy + 0.62, v, 0.3, 0.3, 0.3, 0xd8a880);
}
/** Lautsprecher-Array (hängend oder gestapelt) */
function lineArray(L, u, v, yTop, n, tiltBy = 0.04) { for (let k = 0; k < n; k++) { L(u, yTop - (k + 1) * 0.55, v + k * 0.04, 1.2, 0.5, 0.75, BLACK, 'm', { tilt: -k * tiltBy }); L(u, yTop - (k + 1) * 0.55 + 0.08, v + k * 0.04 + 0.38, 1.0, 0.34, 0.03, 0x3a3e44); } L(u, yTop, v, 1.3, 0.12, 0.9, STEEL); }
function subStack(L, u, v, n = 2) { for (let k = 0; k < n; k++) { L(u, k * 1.0, v, 1.4, 0.96, 1.1, BLACK); L(u, k * 1.0 + 0.2, v + 0.56, 0.6, 0.6, 0.02, 0x3a3e44); } }
/** LED-Fläche: Paneele im Raster, zwei Farben im Muster (Phase 3 macht sie bunt und bewegt) */
function ledWall(L, u, y, v, w, h, c1, c2, seed = 0) {
  L(u, y - 0.1, v - 0.12, w + 0.3, h + 0.2, 0.12, BLACK);
  const nx = Math.max(2, Math.round(w / 1.0)), ny = Math.max(2, Math.round(h / 1.0));
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const on = ((i + j + seed) % 3 === 0) || (j === Math.floor(ny / 2)); L(u - w / 2 + (i + 0.5) * w / nx, y + j * h / ny, v, w / nx - 0.04, h / ny - 0.04, 0.06, on ? c1 : (i + j) % 2 ? c2 : 0x141824, 'e'); }
}
function movingHead(L, u, y, v, c) { L(u, y, v, 0.35, 0.25, 0.35, BLACK); L(u, y - 0.45, v, 0.3, 0.42, 0.3, 0x2a2e34); L(u, y - 0.42, v + 0.16, 0.2, 0.2, 0.04, c, 'e'); }

// ---------- Bühnen ----------
function stageL(L, it, c1, c2) {
  const P = it.parts ?? {}, H = 15;
  L(0, 0, 0.5, 22, 1.8, 11, 0x2a2d31); L(0, 0, 6.02, 22, 1.75, 0.06, 0x101012); L(0, 1.8, 6.0, 22, 0.06, 0.12, c1, 'e'); for (let k = 0; k < 5; k++) L(-8 + k * 4, 1.8, 3.5, 0.5, 0.01, 0.06, 0xf2f2ee);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) L(s * 9.5, (k + 1) * 0.3 - 0.3, -5.4 - k * 0.35, 2, 0.3, 0.35, STEEL);   // Treppen hinten
  for (const u of [-11.5, 11.5]) for (const v of [-4.5, 5.5]) trussCol(L, u, v, 0, H, 0.6);
  for (const v of [-4.5, 5.5]) trussU(L, -11.8, 11.8, v, H - 0.6, 0.6);
  for (const u of [-11.5, 11.5]) trussV(L, -4.5, 5.5, u, H - 0.6, 0.6);
  trussU(L, -11.8, 11.8, 2.5, H - 2.2, 0.45);   // Lichtträger
  for (let i = 0; i < 6; i++) { const a0 = Math.PI * i / 6, a1 = Math.PI * (i + 1) / 6, v0 = -5 + 11 * (1 - Math.cos(a0)) / 2, v1 = -5 + 11 * (1 - Math.cos(a1)) / 2, y0 = H + 2.2 * Math.sin(a0), y1 = H + 2.2 * Math.sin(a1); L(0, (y0 + y1) / 2, (v0 + v1) / 2, 24.4, 0.12, Math.hypot(v1 - v0, y1 - y0) + 0.05, i % 2 ? 0x5a6066 : 0x4e545a, 'm', { tilt: -Math.atan2(y1 - y0, v1 - v0) }); }   // Dach als flacher Bogen (Membran)
  L(0, H - 0.9, 5.9, 23.6, 1.2, 0.08, c1); L(0, H - 0.55, 5.96, 20, 0.5, 0.04, 0xf2f2ee);   // Bühnenbanner vorne
  for (let k = 0; k < 6; k++) { L(-8.5 + k * 3.4, H - 2.6, 3.0, 0.6, 0.35, 0.5, BLACK); L(-8.5 + k * 3.4, H - 2.8, 3.2, 0.5, 0.2, 0.05, WARM, 'e'); }   // Fluter (warmes Arbeitslicht)
  for (const s of [-1, 1]) { lineArray(L, s * 12.9, 6.2, H - 1.2, 9); subStack(L, s * 8.5, 7.2, 2); }
  for (let k = 0; k < 10; k++) movingHead(L, -10 + k * 2.2, H - 0.7, 5.5, k % 2 ? c1 : c2);
  L(0, 1.8, -4.6, 22, 0.08, 0.2, STEEL);
  if (P.led) { ledWall(L, 0, 2.4, -4.3, 14, 7.5, c1, c2, it.id); for (const s of [-1, 1]) ledWall(L, s * 9.2, 3.0, -3.6, 3.4, 6.4, c2, c1, it.id + s); ledWall(L, 0, H - 3.4, 5.9, 12, 1.4, c1, c2, it.id + 3); }
  else L(0, 1.8, -4.4, 22, 9, 0.1, 0x111114);   // schwarzer Molton statt LED
  if (P.wings) for (const s of [-1, 1]) {   // Seitenflügel: Podest, Gerüstwand mit Netz, Lautsprecher
    L(s * 13.4, 0, 0.5, 3.4, 1.8, 10, 0x1a1a1e); trussCol(L, s * 14.6, -3, 0, 11, 0.45); trussCol(L, s * 14.6, 4, 0, 11, 0.45); trussV(L, -3, 4, s * 14.6, 10.5);
    L(s * 14.75, 2, 0.5, 0.06, 8.5, 7, 0x22262a); subStack(L, s * 13.4, 4.6, 1);
    for (let k = 0; k < 3; k++) L(s * 13.4, 1.8, -2 + k * 2.6, 1.2, 1.6, 0.8, BLACK);
  }
  if (P.runway) { L(0, 0, 8.0, 3, 1.4, 4, 0x1a1a1e); for (const s of [-1.5, 1.5]) L(s, 1.4, 8.0, 0.06, 0.05, 4, c1, 'e'); L(0, 1.4, 10, 3, 0.05, 0.06, c1, 'e'); }
  if (P.rig) {   // Lichttechnik: Lichttürme vorn, Fluter am Dach, Blinder unter dem Dach
    for (const s of [-1, 1]) { trussCol(L, s * 14.2, 8.8, 0, 9, 0.45); for (let k = 0; k < 4; k++) movingHead(L, s * 14.2 + (k % 2 ? 0.3 : -0.3), 3 + k * 1.6, 9.15, k % 2 ? c1 : c2); }
    for (let k = 0; k < 8; k++) { L(-9 + k * 2.6, H - 2.4, 2.5, 0.5, 0.3, 0.3, BLACK); L(-9 + k * 2.6, H - 2.4, 2.66, 0.36, 0.2, 0.02, WARM, 'e'); }
  }
  if (P.backstage) {   // Backstage: Container, Zelt, Kabelbrücke
    for (const [u, cc] of [[-6, 0xd8d8d0], [6, 0x5a5e62]]) { L(u, 0, -8.2, 6, 2.6, 2.4, cc); for (let k = 0; k < 7; k++) L(u - 2.6 + k * 0.86, 0, -7.0, 0.06, 2.6, 0.04, 0x8a8a8a); L(u + 1.5, 0, -6.98, 0.9, 2.1, 0.04, 0x3a3e44); }
    L(0, 0, -8.5, 4, 3, 3, 0xf2f2ee); L(0, 3, -8.5, 4.3, 0.1, 3.3, 0xe8e8e0, 'm', { tilt: 0.1 });
    for (let k = 0; k < 4; k++) L(-1.5 + k, 0, -6.2, 0.8, 0.12, 0.5, 0xe8c040);
  }
}
function stageM(L, it, c1, c2) {
  const P = it.parts ?? {}, H = 10;
  L(0, 0, -1, 14, 1.5, 7, 0x1a1a1e); L(0, 0, 2.52, 14, 1.45, 0.06, 0x101012);
  for (let k = 0; k < 5; k++) L(6.2, k * 0.3, -4.7 - k * 0.0, 1.4, 0.3, 0.3, STEEL);
  for (const u of [-7.2, 7.2]) for (const v of [-4.3, 2.3]) trussCol(L, u, v, 0, H, 0.5);
  for (const v of [-4.3, 2.3]) trussU(L, -7.5, 7.5, v, H - 0.5, 0.5);
  for (const u of [-7.2, 7.2]) trussV(L, -4.3, 2.3, u, H - 0.5, 0.5);
  L(0, H + 0.05, -1, 15.6, 0.12, 7.8, 0x4e545a, 'm', { tilt: 0.06 }); L(0, H - 0.9, 2.35, 14.8, 0.9, 0.08, c1);
  for (const s of [-1, 1]) { lineArray(L, s * 8.2, 2.6, H - 0.8, 6); subStack(L, s * 8.2, 3.6, 1); }
  if (P.led) ledWall(L, 0, 1.8, -3.9, 9, 5, c1, c2, it.id); else L(0, 1.5, -4.0, 14, 7.5, 0.1, 0x111114);
  if (P.rig) { for (let k = 0; k < 7; k++) movingHead(L, -6 + k * 2, H - 0.6, 2.3, k % 2 ? c1 : c2); trussU(L, -7.5, 7.5, 0, H - 1.6, 0.4); }
  L(0, 1.5, 1.6, 2.2, 1.0, 0.7, BLACK); L(0, 2.5, 1.6, 2.3, 0.06, 0.8, 0x3a3e44);
}
function stageS(L, it, c1, c2) {
  const P = it.parts ?? {};
  L(0, 0, -0.5, 8, 1.0, 5, 0x1a1a1e); L(0, 0, 2.02, 8, 0.95, 0.06, 0x101012);
  for (const u of [-3.9, 3.9]) for (const v of [-2.8, 1.8]) trussCol(L, u, v, 0, 5.4, 0.35);
  for (const v of [-2.8, 1.8]) trussU(L, -4.1, 4.1, v, 5.1, 0.35); for (const u of [-3.9, 3.9]) trussV(L, -2.8, 1.8, u, 5.1, 0.35);
  L(0, 5.5, -0.5, 8.6, 0.1, 5.2, 0x4e545a, 'm', { tilt: 0.08 });
  L(0, 1.0, -2.9, 7.6, 4.0, 0.08, c1);   // Bühnenbanner
  L(0, 1.0, 0.4, 2.4, 1.0, 0.8, BLACK); L(0, 2.0, 0.4, 2.5, 0.06, 0.9, 0x3a3e44); for (const s of [-0.7, 0.7]) L(s, 2.06, 0.4, 0.5, 0.04, 0.5, 0x2a2a2a); L(0, 2.06, 0.4, 0.4, 0.08, 0.3, c2, 'e');
  for (const s of [-1, 1]) { L(s * 4.5, 0, 2.4, 1.0, 1.0, 0.9, BLACK); L(s * 4.5, 1.0, 2.4, 0.8, 1.2, 0.7, BLACK); L(s * 4.5, 1.4, 2.76, 0.4, 0.4, 0.02, 0x3a3e44); }
  if (P.rig) for (let k = 0; k < 6; k++) movingHead(L, -3.2 + k * 1.3, 5.0, 1.8, k % 2 ? c1 : c2);
}

// ---------- übrige Bauteile ----------
function container(L, u, v, w, d, h, c, openFront) {
  L(u, 0, v, w, h, d, c); L(u, h - 0.12, v, w + 0.04, 0.12, d + 0.04, 0x2a2e32);
  const n = Math.round(w / 0.5); for (let k = 0; k <= n; k++) { if (openFront && k > 0 && k < n) continue; L(u - w / 2 + k * w / n, 0.1, v + d / 2 + 0.03, 0.08, h - 0.25, 0.05, c); }
  for (const s of [-1, 1]) L(u + s * (w / 2 - 0.08), 0, v, 0.16, h, d + 0.06, 0x2a2e32);
}
function build(L, it, s) {
  const D = FEST_ITEMS[it.k], c = col(it, D.color ?? 0), c1 = FEST_COLORS[s.fest?.brand?.c1 ?? 6], c2 = FEST_COLORS[s.fest?.brand?.c2 ?? 8], hw = D.w / 2, hd = D.d / 2;
  switch (it.k) {
    case 'stage_l': return stageL(L, it, c1, c2);
    case 'stage_m': return stageM(L, it, c1, c2);
    case 'stage_s': return stageS(L, it, c1, c2);
    case 'truss': trussCol(L, 0, 0, 0, 8, 0.5); L(0, 0, 0, 1.0, 0.12, 1.0, STEEL); movingHead(L, 0, 8.0, 0.3, c1); return;
    case 'roof': for (const u of [-3.7, 3.7]) for (const v of [-2.7, 2.7]) trussCol(L, u, v, 0, 5.4, 0.4); for (const v of [-2.7, 2.7]) trussU(L, -3.9, 3.9, v, 5.0, 0.4); for (const u of [-3.7, 3.7]) trussV(L, -2.7, 2.7, u, 5.0, 0.4); L(0, 5.5, 0, 8.2, 0.1, 6.2, c, 'm', { tilt: 0.06 }); return;
    case 'dj': L(0, 0, 0, 2.8, 1.0, 1.0, BLACK); L(0, 1.0, 0, 2.9, 0.06, 1.1, 0x3a3e44); for (const sx of [-0.85, 0.85]) { L(sx, 1.06, 0, 0.7, 0.05, 0.7, 0x2a2a2a); L(sx, 1.11, 0, 0.5, 0.02, 0.5, 0x111111); } L(0, 1.06, 0, 0.5, 0.1, 0.5, 0x3a3e44); L(0, 1.16, 0, 0.3, 0.02, 0.3, c1, 'e'); L(0, 0.2, 0.52, 2.6, 0.6, 0.02, c2, 'e'); return;
    case 'runway': L(0, 0, 0, 3, 1.2, 8, 0x1a1a1e); for (const sx of [-1.5, 1.5]) L(sx, 1.2, 0, 0.06, 0.05, 8, c1, 'e'); return;
    case 'speaker': subStack(L, 0, 0, 2); for (let k = 0; k < 4; k++) { L(0, 2 + k * 0.62, -0.05, 1.1, 0.58, 0.8, BLACK); L(0, 2.1 + k * 0.62, 0.36, 0.8, 0.4, 0.02, 0x3a3e44); } return;
    case 'led': for (const sx of [-2.9, 2.9]) L(sx, 0, 0, 0.25, 5, 0.6, STEEL); L(0, 0, 0, 6, 0.3, 0.9, STEEL); ledWall(L, 0, 0.6, 0.1, 5.4, 4.2, c1, c2, it.id); return;
    case 'spot': for (const a of [0, 2.1, 4.2]) L(Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25, 0.05, 2.9, 0.05, STEEL, 'm', { tilt: 0.12 * (a ? 1 : -1) }); L(0, 2.8, 0, 0.12, 0.6, 0.12, STEEL); movingHead(L, 0, 3.8, 0, c1); return;
    case 'laser': L(0, 0, 0, 0.5, 1.2, 0.5, STEEL); L(0, 1.2, 0, 0.6, 0.35, 0.7, BLACK); L(0, 1.25, 0.36, 0.15, 0.15, 0.02, 0x3aff6a, 'e'); return;
    case 'fog': L(0, 0, 0, 0.7, 0.5, 0.9, 0x2a2e34); L(0, 0.15, 0.46, 0.3, 0.2, 0.04, 0x8a8a8a); return;
    case 'fx': L(-0.5, 0, 0, 0.8, 0.5, 0.8, 0x5a2a2a); for (let k = 0; k < 4; k++) L(-0.5 + (k % 2 ? 0.2 : -0.2), 0.5, k > 1 ? 0.2 : -0.2, 0.12, 0.25, 0.12, 0xe8c040); L(0.5, 0, 0, 0.5, 0.4, 0.5, STEEL); L(0.5, 0.4, 0.1, 0.25, 1.0, 0.25, 0x3a3e44, 'm', { tilt: -0.3 }); return;
    case 'vipdeck': for (const u of [-hw + 0.3, 0, hw - 0.3]) for (const v of [-hd + 0.3, hd - 0.3]) L(u, 0, v, 0.2, 1.5, 0.2, STEEL); L(0, 1.5, 0, D.w, 0.12, D.d, WOOD); for (let k = 0; k < 10; k++) L(-hw + (k + 0.5) * D.w / 10, 1.62, 0, 0.04, 0.02, D.d, 0x6e5238);
      for (const v of [hd - 0.05]) { L(0, 1.62, v, D.w, 1.0, 0.05, GLASS, 'g'); L(0, 2.62, v, D.w, 0.06, 0.1, STEEL); }
      for (const u of [-hw + 0.05, hw - 0.05]) { L(u, 1.62, 0, 0.05, 1.0, D.d, GLASS, 'g'); L(u, 2.62, 0, 0.1, 0.06, D.d, STEEL); }
      for (let k = 0; k < 3; k++) L(-hw + 1 + k * 3, 0.3, hd - 0.1, 0.2, 0.2, 0.05, WARM, 'e'); return;
    case 'lounge': L(0, 0, 0, 4, 0.06, 3, 0x3a2a2a); L(0, 0, -1.1, 3.6, 0.45, 0.8, c); L(0, 0.45, -1.4, 3.6, 0.45, 0.2, c); for (const sx of [-1.6, 1.6]) L(sx, 0, 0.2, 0.8, 0.45, 1.8, c); L(0, 0, 0.2, 1.2, 0.35, 0.8, WOOD); L(0, 0.35, 0.2, 0.2, 0.15, 0.2, WARM, 'e'); return;
    case 'vipzone': L(0, 0, 0, D.w - 0.2, 0.04, D.d - 0.2, 0x5a2030); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; } for (const [u, v] of [[-hw + 0.2, -hd + 0.2], [hw - 0.2, -hd + 0.2], [-hw + 0.2, hd - 0.2], [hw - 0.2, hd - 0.2], [0, -hd + 0.2], [-hw + 0.2, 0], [hw - 0.2, 0]]) L(u, 0, v, 0.12, 1.0, 0.12, 0xd8b04a);
      L(-hw / 2, 0.85, -hd + 0.2, hw, 0.05, 0.05, 0x8a2030); L(hw / 2, 0.85, -hd + 0.2, hw, 0.05, 0.05, 0x8a2030); for (const u of [-hw + 0.2, hw - 0.2]) L(u, 0.85, 0, 0.05, 0.05, D.d - 0.4, 0x8a2030); return;
    case 'sunroof': for (const u of [-2.8, 2.8]) for (const v of [-2.8, 2.8]) L(u, 0, v, 0.2, 3.4, 0.2, WOOD); for (const u of [-2.8, 2.8]) L(u, 3.3, 0, 0.2, 0.2, 6, WOOD); for (let k = 0; k < 6; k++) L(0, 3.5, -2.5 + k, 6, 0.12, 0.12, WOOD); L(0, 3.65, 0, 5.8, 0.05, 5.8, c, 'm', { tilt: 0.04 }); return;
    case 'vipbar': L(0, 0, 0.4, 3.8, 1.1, 0.6, WOOD); L(0, 1.1, 0.4, 4.0, 0.08, 0.8, 0x2a2a2a); L(0, 0, -0.8, 3.8, 2.6, 0.3, 0x2a2228); for (const y of [1.2, 1.8]) { L(0, y, -0.6, 3.6, 0.05, 0.3, WOOD); for (let k = 0; k < 9; k++) L(-1.6 + k * 0.4, y + 0.05, -0.6, 0.1, 0.32, 0.1, [0x3a7a4a, 0xb8a040, 0x8a2030][k % 3]); } L(0, 2.3, -0.62, 3.4, 0.08, 0.06, WARM, 'e'); for (const sx of [-1, 0, 1]) L(sx, 0, 1.0, 0.35, 0.75, 0.35, 0x3a3e44); return;
    case 'stairs': for (let k = 0; k < 6; k++) L(0, 0, 1.5 - (k + 0.5) * 0.5, 2, (k + 1) * 0.27, 0.5, k % 2 ? STEEL : 0x3a3e44); for (const sx of [-1, 1]) L(sx, 0.9, 0, 0.06, 0.06, Math.hypot(3, 1.6), STEEL, 'm', { tilt: Math.atan2(1.6, 3) }); return;
    case 'bridge': for (const v of [-3.6, 0, 3.6]) for (const sx of [-0.8, 0.8]) L(sx, 0, v, 0.15, 1.5, 0.15, STEEL); L(0, 1.5, 0, 2, 0.12, 8, WOOD); for (const sx of [-0.98, 0.98]) { L(sx, 1.62, 0, 0.04, 1.0, 8, GLASS, 'g'); L(sx, 2.62, 0, 0.08, 0.06, 8, STEEL); } return;
    case 'contbar':
      container(L, 0, -0.25, 6, 2.44, 2.6, c, true);
      L(0, 2.5, 1.2, 5.6, 0.08, 1.3, c, 'm', { tilt: -0.35 });   // aufgeklappte Seite als Vordach
      for (const sx of [-2.6, 2.6]) L(sx, 1.5, 1.6, 0.05, 1.2, 0.05, STEEL, 'm', { tilt: 0.4 });
      L(0, 0, 1.15, 5.8, 1.05, 0.5, WOOD); L(0, 1.05, 1.15, 5.9, 0.07, 0.6, 0x2a2a2a);
      for (const y of [1.0, 1.6]) { L(0, y, -1.2, 5.4, 0.05, 0.35, WOOD); for (let k = 0; k < 12; k++) L(-2.5 + k * 0.45, y + 0.05, -1.2, 0.1, 0.3, 0.1, [0x3a7a4a, 0xe8c040, 0x8a2030, 0xf2f2ee][k % 4]); }
      L(0, 2.25, -1.3, 5.4, 0.08, 0.06, WARM, 'e'); L(-2, 1.12, 1.15, 0.5, 0.35, 0.25, 0xc8c8c8); return;
    case 'truck': {
      L(0, 0.55, -0.1, 6, 2.3, 2.5, c); L(0, 2.85, -0.1, 6.04, 0.1, 2.54, 0xf2f2ee); L(-2.4, 0.55, -0.1, 1.2, 1.6, 2.52, 0xf2f2ee);
      L(-2.95, 1.3, -0.1, 0.06, 0.8, 2.2, 0x2c3a46, 'g'); for (const u of [-2, 1.8]) for (const v of [-1.35, 1.15]) L(u, 0, v, 0.8, 0.8, 0.3, 0x1a1a1e);
      L(0.6, 1.2, 1.17, 3.4, 1.2, 0.04, 0x2a2228); L(0.6, 2.4, 1.6, 3.6, 0.06, 0.9, c, 'm', { tilt: -0.3 }); L(0.6, 1.15, 1.35, 3.6, 0.06, 0.45, 0xd8d0c0); L(0.6, 2.0, 1.19, 1.6, 0.3, 0.02, WARM, 'e');
      const k = (it.v ?? 0) % 5, top = [[0xe8c890, 1.4, 0.15], [0x8a4a2a, 0.9, 0.6], [0xe85a2a, 1.4, 0.12], [0xe8c040, 1.0, 0.5], [0xf2b8c8, 0.6, 0.8]][k];
      L(0.6, 2.95, -0.1, top[1], top[2], top[1], top[0]); return;
    }
    case 'resto': L(0, 0, -1.6, 7.6, 3.0, 2.6, 0xa55239); L(0, 3.0, -1.6, 7.8, 0.15, 2.8, FC.zinc); for (const u of [-3.7, 0, 3.7]) L(u, 0, 1.4, 0.18, 3.2, 0.18, WOOD); L(0, 3.2, 0.2, 8, 0.12, 3.4, c, 'm', { tilt: -0.08 }); L(0, 0, 1.0, 7.6, 0.12, 4.0, WOOD);
      for (let k = 0; k < 3; k++) { const u = -2.6 + k * 2.6; L(u, 0.12, 1.2, 0.1, 0.72, 0.1, 0x2a2a2a); L(u, 0.84, 1.2, 0.9, 0.05, 0.9, 0xf2f2ee); for (const s of [-0.65, 0.65]) L(u + s, 0.12, 1.2, 0.4, 0.45, 0.4, WOOD); }
      L(0, 2.6, -0.28, 4, 0.5, 0.04, WARM, 'e'); for (let k = 0; k < 8; k++) L(-3.5 + k, 2.9 - (k % 2) * 0.1, 3.0, 0.12, 0.12, 0.12, WARM, 'e'); return;
    case 'drinks': L(0, 0, -0.2, 2.8, 2.2, 1.4, c); L(0, 2.2, 0.1, 3.1, 0.12, 2.0, 0xf2f2ee, 'm', { tilt: -0.1 }); L(0, 0, 0.6, 2.8, 1.05, 0.4, WOOD); for (let k = 0; k < 3; k++) L(-0.6 + k * 0.6, 1.05, 0.6, 0.08, 0.35, 0.08, 0xc8c8c8); L(0, 1.8, 0.52, 1.6, 0.3, 0.02, WARM, 'e'); return;
    case 'seats': for (const v of [-1, 1]) { L(0, 0, v, 5, 0.75, 0.7, WOOD); for (const s of [-0.6, 0.6]) L(0, 0, v + s, 5, 0.45, 0.25, 0x6e5238); } return;
    case 'gate': for (const s of [-1, 1]) { trussCol(L, s * 3.6, 0, 0, 5, 0.5); L(s * 3.6, 0, 0, 0.9, 0.15, 0.9, STEEL); } trussU(L, -3.9, 3.9, 0, 4.4, 0.5); L(0, 3.2, 0, 6.6, 1.1, 0.12, c); return;
    case 'tickets': container(L, 0, -0.5, 6, 2, 2.6, c, false); for (const u of [-1.8, 0, 1.8]) { L(u, 1.0, 0.52, 1.1, 0.9, 0.04, 0x2c3a46, 'g'); L(u, 0.95, 0.6, 1.2, 0.06, 0.25, WOOD); } for (const u of [-2, 0, 2]) { L(u, 0, 1.25, 0.25, 1.0, 0.25, 0x8a8a8a); L(u, 0.8, 1.25, 0.6, 0.05, 0.05, 0xc8c8c8); } L(0, 2.65, -0.5, 5, 0.3, 0.08, WARM, 'e'); return;
    case 'backst': L(0, 0, 0, 12, 3.6, 8, 0xe8e8e0); L(0, 3.6, -2, 12.2, 0.1, Math.hypot(4, 1.4), 0xd8d8d0, 'm', { tilt: Math.atan2(1.4, 4) }); L(0, 3.6, 2, 12.2, 0.1, Math.hypot(4, 1.4), 0xd8d8d0, 'm', { tilt: -Math.atan2(1.4, 4) });
      for (const sx of [-6.05, 6.05]) for (let k = 0; k < 6; k++) { const h = 1.4 * (1 - Math.abs((k + 0.5) / 6 * 2 - 1)); L(sx, 3.6, -4 + (k + 0.5) * 8 / 6, 0.08, h, 8 / 6, 0xe8e8e0); }
      L(0, 0, 4.03, 2.4, 2.6, 0.06, 0x3a3e44); for (let k = 0; k < 4; k++) L(-4.5 + k * 3, 0, 4.03, 0.15, 3.6, 0.06, STEEL); return;
    case 'artist': container(L, -1.5, -1.5, 5, 2.4, 2.6, c, false); L(-1.5, 1.0, -0.28, 2.6, 1.1, 0.04, 0x2c3a46, 'g'); L(1, 0, 1.4, 6, 0.3, 3, WOOD); L(2.2, 0.3, 1.6, 0.1, 2.4, 0.1, 0xdddddd); L(2.2, 2.6, 1.6, 2.4, 0.1, 2.4, 0xf2f2ee); for (const s of [-0.7, 0.7]) L(2.2 + s, 0.3, 1.6, 0.45, 0.45, 0.45, WOOD); return;
    case 'bus': L(0, 0.5, 0, 2.55, 3.0, 11.8, c); L(0, 1.9, 0, 2.6, 0.9, 11.4, 0x1a1e24, 'g'); L(0, 0.5, 5.92, 2.4, 2.6, 0.04, 0x1a1e24, 'g'); for (const v of [-4.2, 4.0]) for (const sx of [-1.15, 1.15]) L(sx, 0, v, 0.35, 1.0, 1.0, 0x1a1a1e); L(0, 3.5, 0, 2.2, 0.1, 6, 0x8a8a8a); return;
    case 'wc': for (let k = 0; k < 6; k++) { const u = -2.5 + k; L(u, 0, 0, 0.96, 2.2, 1.6, k % 2 ? 0x2f5f8a : 0x3a6e9a); L(u, 2.2, 0, 1.0, 0.12, 1.7, 0xf2f2ee); L(u, 0.1, 0.82, 0.7, 1.9, 0.04, 0x24405a); L(u + 0.3, 1.0, 0.85, 0.06, 0.12, 0.04, 0xd8d8d0); } return;
    case 'parking': L(0, 0, 0, 10, 0.05, 10, FC.asphalt); for (let k = 0; k < 5; k++) L(-4 + k * 2.4, 0.05, -2.5, 0.1, 0.02, 4.5, 0xf2f2ee); L(0, 0.05, 0, 9.6, 0.02, 0.1, 0xf2f2ee);
      for (let k = 0; k < 4; k++) if ((it.id + k) % 3) { const u = -2.8 + k * 2.4; L(u, 0.05, -2.6, 1.8, 0.7, 4.2, SHIRT[(it.id + k) % SHIRT.length]); L(u, 0.75, -2.9, 1.6, 0.55, 2.1, 0x2c3a46, 'g'); }
      L(4.6, 0, 4.6, 0.12, 2.4, 0.12, STEEL); L(4.6, 2.0, 4.6, 0.8, 0.8, 0.06, 0x24508a, 'e'); return;
    case 'path': L(0, 0, 0, D.w, 0.08, D.d, FC.beton); for (let k = 1; k < 6; k++) L(0, 0.08, -hd + k, D.w, 0.01, 0.04, 0x8a877e); return;
    case 'fence': for (let k = 0; k < 3; k++) { const u = -2 + k * 2; L(u, 0, 0, 0.6, 0.1, 0.5, 0x5a5e62); L(u, 0.1, 0, 1.96, 0.06, 0.06, 0xb8bcc0); L(u, 1.1, 0, 1.96, 0.06, 0.06, 0xb8bcc0); for (const sx of [-0.95, 0.95]) L(u + sx, 0.1, 0, 0.06, 1.06, 0.06, 0xb8bcc0); for (let q = 1; q < 10; q++) L(u - 0.95 + q * 0.19, 0.15, 0, 0.02, 0.95, 0.02, 0x9a9ea2); } return;
    case 'banner': for (const sx of [-2.9, 2.9]) { L(sx, 0, 0, 0.12, 4, 0.12, STEEL); L(sx, 0, 0, 0.6, 0.1, 0.6, STEEL); } L(0, 1.5, 0, 5.6, 2.4, 0.05, c); return;
    case 'sign': L(0, 0, 0, 0.12, 2.6, 0.12, STEEL); L(0, 1.6, 0.08, 1.8, 0.9, 0.06, c); return;
    case 'graffiti': L(0, 0, 0, 6, 3, 0.4, FC.beton); L(0, 3, 0, 6.1, 0.15, 0.5, FC.beton2); graffiti({ boxM: (x, y, z, w, h, d, cc) => L(x, y, z, w, h, d, cc) }, 0, 0.5, 0.2, 1, 0, 0, 1, 5.2, it.id * 7 + (it.c ?? 0)); graffiti({ boxM: (x, y, z, w, h, d, cc) => L(x, y, z, w, h, d, cc) }, 0, 0.5, -0.2, 1, 0, 0, -1, 5.2, it.id * 13 + 5); return;
    case 'lights': for (const sx of [-3.9, 3.9]) L(sx, 0, 0, 0.12, 4, 0.12, STEEL); for (let k = 0; k < 13; k++) { const t = -3.6 + k * 0.6, sag = 0.7 * (1 - (t / 3.9) ** 2); L(t, 3.8 - sag, 0, 0.16, 0.2, 0.16, WARM, 'e'); } return;
    case 'lamp': L(0, 0, 0, 0.5, 0.3, 0.5, STEEL); L(0, 0.3, 0, 0.14, 3.6, 0.14, STEEL); L(0, 3.9, 0.3, 0.1, 0.1, 0.7, STEEL); L(0, 3.6, 0.6, 0.6, 0.3, 0.6, STEEL); L(0, 3.55, 0.6, 0.45, 0.06, 0.45, WARM, 'e'); return;
    case 'plant': L(0, 0, 0, 1.8, 0.7, 1.8, WOOD); L(0, 0.7, 0, 1.6, 0.25, 1.6, 0x4a3a28); for (let k = 0; k < 5; k++) L(-0.5 + (k % 3) * 0.5, 0.9, -0.4 + (k % 2) * 0.8, 0.4, 0.6 + (k % 2) * 0.3, 0.4, k % 2 ? 0x6a9a4a : 0x8aa85a); L(0.3, 0.9, 0.2, 0.15, 1.0, 0.15, 0x6a4a30); L(0.3, 1.8, 0.2, 0.9, 0.7, 0.9, 0x4f8a3a); return;
    case 'tree': L(0, 0, 0, 2.8, 0.3, 2.8, FC.beton); L(0, 0.3, 0, 2.4, 0.05, 2.4, 0x4a3a28); L(0, 0.3, 0, 0.45, 3.6, 0.45, 0x8a7a64); L(0, 3.4, 0, 3.4, 2.4, 3.4, 0x5a8a3a); L(0.6, 5.0, 0.4, 2.2, 1.2, 2.2, 0x4f7a34); return;
    case 'sail': for (const [u, v, h] of [[-3.8, -3.8, 4.4], [3.8, -3.8, 3.4], [-3.8, 3.8, 3.4], [3.8, 3.8, 4.4]]) L(u, 0, v, 0.14, h, 0.14, STEEL);
      L(-1, 3.9, -1, 5.4, 0.04, 5.4, c, 'm', { tilt: 0.1 }); L(1.2, 3.2, 1.2, 5.0, 0.04, 5.0, FEST_COLORS[((it.c ?? 4) + 3) % FEST_COLORS.length], 'm', { tilt: -0.1 }); return;
    case 'f_beton': L(0, 0, 0, 4, 0.08, 4, 0xb8b5ab); L(0, 0.08, 0, 0.04, 0.01, 4, 0x8a877e); L(0, 0.08, 0, 4, 0.01, 0.04, 0x8a877e); return;
    case 'f_asph': L(0, 0, 0, 4, 0.06, 4, FC.asphalt); return;
    case 'f_holz': L(0, 0, 0, 4, 0.12, 4, WOOD); for (let k = 0; k < 8; k++) L(-1.75 + k * 0.5, 0.12, 0, 0.04, 0.01, 4, 0x6e5238); return;
    case 'f_back': L(0, 0, 0, 4, 0.08, 4, 0xa55239); for (let k = 1; k < 8; k++) L(0, 0.08, -2 + k * 0.5, 4, 0.01, 0.04, 0x8a4430); return;
    case 'f_gras': L(0, 0, 0, 4, 0.08, 4, 0x6f9a4a); return;
    default: L(0, 0, 0, D.w, D.h, D.d, 0x888888);
  }
}

/** Schriftzüge (Tor, Banner, Schild, LED): Ort und Text je Bauteil */
function labelsOf(it, s, y0) {
  const D = FEST_ITEMS[it.k], [fx, fz] = frontDir(it.r), yaw = Math.atan2(fx, fz), at = (v, y) => [it.x + fx * v, y0 + y, it.z + fz * v];
  const name = s.fest?.brand?.name || 'FESTIVAL', c1 = FEST_COLORS[s.fest?.brand?.c1 ?? 6];
  if (it.k === 'gate') return [{ p: at(0.08, 3.75), yaw, w: 6.4, h: 1.0, text: !it.t || it.t === 'FESTIVAL' ? name : it.t, bg: col(it), two: true }];
  if (it.k === 'banner') return [{ p: at(0.04, 2.7), yaw, w: 5.4, h: 2.2, text: it.t || name, bg: col(it), two: true }];
  if (it.k === 'sign') return [{ p: at(0.12, 2.05), yaw, w: 1.7, h: 0.8, text: it.t || 'INFO', bg: col(it), two: true }];
  if (it.k === 'stage_l' && it.parts?.led) return [{ p: at(-4.2, 6.15), yaw, w: 13.8, h: 2.4, text: name, bg: 0x0a0c14, fg: c1, glow: true }];
  if (it.k === 'stage_m' && it.parts?.led) return [{ p: at(-3.82, 4.3), yaw, w: 8.8, h: 1.6, text: name, bg: 0x0a0c14, fg: c1, glow: true }];
  if (it.k === 'stage_s') return [{ p: at(-2.84, 3.2), yaw, w: 7.4, h: 1.2, text: name, bg: col(it, 6) }];
  if (it.k === 'led') return [{ p: at(0.14, 2.7), yaw, w: 5.2, h: 1.0, text: name, bg: 0x0a0c14, fg: c1, glow: true }];
  void D; return [];
}
const texCache = new Map();
function textTex(text, bg, fg = 0xffffff, glow = 0) {
  const key = `${text}|${bg}|${fg}|${glow}`; if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
  g.fillStyle = hex(bg); g.fillRect(0, 0, 512, 128);
  g.fillStyle = hex(fg); g.font = '800 72px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = 72; while (g.measureText(text).width > 470 && size > 24) { size -= 4; g.font = `800 ${size}px system-ui, sans-serif`; }
  if (glow) { g.shadowColor = hex(glow); g.shadowBlur = 22; g.fillText(text, 256, 68); g.shadowBlur = 0; }
  g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t); if (texCache.size > 80) texCache.delete(texCache.keys().next().value);
  return t;
}

/** Baut alles Bewegliche des Festivals; Rückgabe steuert Vorschau und Auswahl */
export function createFestival(mats, parent) {
  const root = new THREE.Group(); parent.add(root);
  let group = null, ver = -1, lotsKey = '', ghost = null, ghostKey = '', sel = null, selKey = '', grid = null, pop = null;
  const s0 = { fest: null };
  function rebuild(s) {
    if (group) disposeGroup(group);
    group = new THREE.Group(); root.add(group);
    const F = festOf(s), b = new VB(), floors = new VB();
    // Noch nicht gekaufte Teile: Bauzaun vor den Toren, Verkaufsschild, Trennzaun zwischen den Höfen
    for (const G of FEST.gates) if (!F.lots.includes(G.lot)) {
      const alongX = G.f === 'n'; for (let k = 0; k < 4; k++) { const t = -3.75 + k * 2.5; b.boxM(alongX ? G.x + t : G.x, PY, alongX ? G.z : G.z + t, alongX ? 2.4 : 0.08, 2.2, alongX ? 0.08 : 2.4, 0x9aa0a4); b.boxM(alongX ? G.x + t : G.x, PY, alongX ? G.z : G.z + t, alongX ? 0.6 : 0.5, 0.15, alongX ? 0.5 : 0.6, 0x5a5e62); }
    }
    if (F.lots.length === 1) for (let z = FEST.r[1] + 1.5; z < FEST.canopy[3] + 12; z += 2.5) b.boxM(200, PY, z, 0.08, 2.2, 2.4, 0x9aa0a4);
    const labels = [];
    for (const it of F.items) {
      if (pop && pop.id === it.id) continue;
      const D = FEST_ITEMS[it.k], y0 = PY + baseY(s, it); build(frame(D.floor ? floors : b, it, y0), it, s); labels.push(...labelsOf(it, s, y0));
    }
    for (const G of FEST.gates) if (!F.lots.includes(G.lot)) labels.push({ p: G.f === 'n' ? [G.x, PY + 1.6, G.z - 0.1] : [G.x - 0.1, PY + 1.6, G.z], yaw: G.f === 'n' ? Math.PI : -Math.PI / 2, w: 3, h: 1.2, text: 'À VENDRE', bg: 0xb8322a });
    if (!floors.empty) group.add(floors.build(mats, { shadow: false }));
    if (!b.empty) group.add(b.build(mats));
    for (const L of labels) {
      const m = new THREE.MeshBasicMaterial({ map: textTex(L.text, L.bg, L.glow ? 0xffffff : L.fg ?? 0xffffff, L.glow ? L.fg : 0), side: L.two ? THREE.DoubleSide : THREE.FrontSide, toneMapped: !L.glow });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(L.w, L.h), m); mesh.position.set(...L.p); mesh.rotation.y = L.yaw; group.add(mesh);
    }
  }
  /** Raster über dem eigenen Gelände (nur im Baumodus) */
  function setGrid(s, on) {
    if (grid) { grid.geometry.dispose(); grid.material.dispose(); grid.removeFromParent(); grid = null; }
    const F = festOf(s); if (!on || !F.lots.length) return;
    const x0 = F.lots.includes('west') ? FEST.r[0] : FEST.lots.ost.r[0], x1 = FEST.r[2], z0 = FEST.r[1], z1 = FEST.r[3], w = x1 - x0, d = z1 - z0;
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2; g.strokeRect(0, 0, 64, 64); g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1; for (const q of [16, 32, 48]) { g.beginPath(); g.moveTo(q, 0); g.lineTo(q, 64); g.moveTo(0, q); g.lineTo(64, q); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 4, d / 4);
    grid = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.9 }));
    grid.rotation.x = -Math.PI / 2; grid.position.set(x0 + w / 2, PY + 0.06, z0 + d / 2); root.add(grid);
  }
  function outline(r, color, y = PY + 0.12) {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false });
    const [x0, z0, x1, z1] = r, t = 0.18;
    for (const [x, z, w, d] of [[(x0 + x1) / 2, z0, x1 - x0, t], [(x0 + x1) / 2, z1, x1 - x0, t], [x0, (z0 + z1) / 2, t, z1 - z0], [x1, (z0 + z1) / 2, t, z1 - z0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), mat); m.position.set(x, y, z); g.add(m); }
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, depthWrite: false })); fill.rotation.x = -Math.PI / 2; fill.position.set((x0 + x1) / 2, y - 0.02, (z0 + z1) / 2); g.add(fill);
    return g;
  }
  const clear = (g) => { if (g) disposeGroup(g); return null; };
  return {
    /** jedes Bild: neu bauen, wenn sich die Anlage geändert hat; kleine Bau-Animation für das zuletzt gesetzte Teil */
    update(s, dt) {
      const F = s.fest; if (!F) { if (group) { disposeGroup(group); group = null; } return; }
      if (F.ver !== ver) { ver = F.ver; rebuild(s); }
      if (pop) {
        pop.t += dt; const k = Math.min(1, pop.t / 0.35), e = 1 - (1 - k) ** 3, sc = 0.6 + 0.4 * e + Math.sin(k * Math.PI) * 0.08;
        pop.g.scale.set(1, sc, 1);
        if (k >= 1) { pop.g = clear(pop.g); pop = null; rebuild(s); }
      }
    },
    /** neues Teil hüpft kurz in die Höhe (Rückmeldung beim Einrasten) */
    popIn(s, it) {
      if (pop?.g) clear(pop.g); const b = new VB(); build(frame(b, it, 0), it, s);
      const g = b.build(mats); g.position.y = PY + baseY(s, it); root.add(g); pop = { id: it.id, t: 0, g }; rebuild(s);
    },
    setGhost(s, it, ok) {
      const key = it ? `${it.k}:${it.x}:${it.z}:${it.r}:${it.c}:${ok}` : ''; if (key === ghostKey) return; ghostKey = key;
      ghost = clear(ghost); if (!it) return;
      const b = new VB(); build(frame(b, it, 0), it, s);
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true, color: ok ? 0x8aff9a : 0xff7a6a, transparent: true, opacity: 0.6, depthWrite: false });
      ghost = new THREE.Group(); const m = new THREE.Mesh(b.geometry(), mat); m.position.y = PY + baseY(s, it) + 0.04; ghost.add(m); ghost.add(outline(footprint(it), ok ? 0x3fe06a : 0xff4a3a)); root.add(ghost);
    },
    setSelected(s, it) {
      const key = it ? `${it.id}:${it.x}:${it.z}:${it.r}` : ''; if (key === selKey) return; selKey = key;
      sel = clear(sel); if (!it) return; sel = outline(footprint(it), 0xff9a3a, PY + baseY(s, it) + FEST_ITEMS[it.k].h * 0 + 0.14); root.add(sel);
    },
    setGrid, get root() { return root; }, s0,
  };
}
