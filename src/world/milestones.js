// Spätspiel-Optik: was die Gebäude ab bestimmten Stufen dazubekommen (bis Stufe 15).
// Alles in Welt-Metern (boxM) rund um die bestehenden Gebäude, damit die alten Modelle unverändert bleiben.
import * as M from './models.js';
import { FARM } from './map.js';

const LAMP = 0xfff0b0, STEEL = 0x9a9a92, DARK = 0x2a2f3a, GLASS = 0x8fc4d8;

function floodMast(b, x, y, z, h = 9, dir = 0) {
  b.boxM(x, y, z, 0.3, h, 0.3, STEEL, 'c');
  b.boxM(x, y + h, z, 1.6, 0.25, 0.4, STEEL, 'c');
  for (const dx of [-0.5, 0.5]) b.boxM(x + dx, y + h - 0.35, z + (dir || 0.25), 0.55, 0.45, 0.2, LAMP, 'e');
}
function chimney(b, x, y, z, h, w = 1.4) {
  for (let k = 0; k < h; k += 1.5) b.boxM(x, y + k, z, w, 1.5, w, (k / 1.5) % 2 ? 0xf2f2f2 : 0xc0392b);
  b.boxM(x, y + h, z, w + 0.3, 0.3, w + 0.3, DARK); b.boxM(x, y + h + 0.3, z, 0.25, 0.25, 0.25, 0xff3a3a, 'e');
}
function tank(b, x, y, z, r, h, col = 0xd8d6cc) {
  b.boxM(x, y, z, r * 2, h, r * 1.4, col, 'c'); b.boxM(x, y, z, r * 1.4, h, r * 2, col, 'c');
  b.boxM(x, y + h, z, r * 1.6, 0.3, r * 1.6, darker(col));
}
const darker = (c) => (Math.round(((c >> 16) & 255) * 0.8) << 16) | (Math.round(((c >> 8) & 255) * 0.8) << 8) | Math.round((c & 255) * 0.8);
function stringLights(b, ax, az, bx, bz, y) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(L / 1.2));
  for (let k = 0; k <= n; k++) { const t = k / n, sag = Math.sin(t * Math.PI) * 0.6; b.boxM(ax + (bx - ax) * t, y - sag, az + (bz - az) * t, 0.18, 0.18, 0.18, [LAMP, 0xffb05a, 0xff8ad0][k % 3], 'e'); }
}

/** Fügt die Meilenstein-Bauten aller Gebäude in b ein. */
export function buildMilestones(b, s, SP, Y, rects = [], sh = () => {}) {
  const u = s.upgrades;
  sh('lager');
  // ---------- Lagerhalle (Halle: x -54..-42, z -18..-2, Dach bei ~Y+6,8) ----------
  const L = u.lager, top = Y + 6.8;
  if (L >= 6) { b.boxM(-48, top, -7, 9, 2.6, 5, 0xe8e4da); b.boxM(-48, top + 0.6, -4.45, 8.4, 1.4, 0.1, GLASS, 'g'); b.boxM(-48, top + 2.6, -7, 9.4, 0.25, 5.4, STEEL, 'c'); }
  if (L >= 8) for (let z = -17; z <= -11; z += 2) { b.boxM(-48, top + 0.2, z, 11, 0.2, 2.1, 0x8a8a84, 'c', { tilt: -0.4 }); b.boxM(-48, top + 0.6, z + 0.75, 10.6, 0.7, 0.1, GLASS, 'g'); }
  if (L >= 11) {
    const tx = -57.5, tz = -6;
    b.boxM(tx, Y, tz, 7, 15, 7, 0xc8ccd0); for (let k = 1; k < 15; k += 1.5) b.boxM(tx, Y + k, tz, 7.1, 0.12, 7.1, STEEL, 'c');
    b.boxM(tx, Y + 15, tz, 7.4, 0.4, 7.4, DARK); b.boxM(tx + 3.56, Y + 10, tz, 0.1, 2, 5, 0x3a6ab0);
    for (let k = 0; k < 3; k++) b.boxM(tx + 3.56, Y + 0.2, tz - 2 + k * 2, 0.1, 2.6, 1.4, DARK);
  }
  if (L >= 13) {
    b.boxM(-52.5, Y + 8, -6, 4, 1.6, 1.8, STEEL, 'c'); b.boxM(-52.5, Y + 8.6, -6, 3.8, 0.8, 1.9, GLASS, 'g');
    floodMast(b, -55, Y, -20, 11); floodMast(b, -41, Y, -20, 11); floodMast(b, -41, Y, 0.5, 11);
  }
  if (L >= 15) {
    b.boxM(-48, top + 3.3, -9.5, 0.3, 1.8, 13, 0x1d2433); for (let z = -15; z <= -4; z += 1.1) b.boxM(-47.8, top + 3.5 + ((z * 7) % 3 === 0 ? 0.3 : 0), z, 0.12, 1.2, 0.8, 0xffd24a, 'e');
    for (let z = -17.5; z <= -2.5; z += 1.5) for (const x of [-54.2, -41.8]) b.boxM(x, top - 0.2, z, 0.2, 0.2, 0.2, LAMP, 'e');
    b.boxM(-57.5, Y + 15.4, -6, 0.3, 4, 0.3, 0xc0c0c0, 'c'); b.boxM(-57.5, Y + 19.4, -6, 0.6, 0.6, 0.6, 0xff3a3a, 'e');
  }
  sh('bewaesserung');
  // ---------- Bewässerung (Turm bei -60/-50) ----------
  const W = u.bewaesserung, bp = SP.bewaesserung;
  if (W >= 3) { b.boxM(bp.x + 5, Y, bp.z - 1.5, 3.4, 2.6, 2.6, 0xc2a06a); b.boxM(bp.x + 5, Y + 2.6, bp.z - 1.5, 3.8, 0.3, 3, 0x8a6440); b.boxM(bp.x + 2.5, Y + 0.5, bp.z - 1.5, 2, 0.4, 0.4, STEEL, 'c'); }
  if (W >= 6) { const x = bp.x - 5, z = bp.z - 3; for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.boxM(x + dx, Y, z + dz, 0.25, 6, 0.25, 0x8a6a44); b.boxM(x, Y + 6, z, 3, 2.4, 3, 0xd8d6cc, 'c'); b.boxM(x, Y + 8.4, z, 2.2, 0.5, 2.2, 0x3a6ab0); }
  sh(); if (W >= 9) for (const r of rects.slice(0, s.fields.length).filter((r) => r.parcel === 'hof')) { b.boxM(r.x, Y + 0.02, r.z - r.d / 2 - 0.6, r.w, 0.35, 0.6, 0x8a8478); b.boxM(r.x, Y + 0.25, r.z - r.d / 2 - 0.6, r.w - 0.2, 0.12, 0.35, 0x3fa0c8, 'g'); }
  sh('bewaesserung'); if (W >= 12) { tank(b, bp.x + 6, Y, bp.z + 3.5, 1.3, 3.2, 0xb8c4cc); tank(b, bp.x + 9, Y, bp.z + 3.5, 1.3, 3.2, 0xb8c4cc); b.boxM(bp.x + 7.5, Y + 2.8, bp.z + 3.5, 2, 0.25, 0.25, STEEL, 'c'); }
  if (W >= 15) { b.boxM(bp.x, Y + 9.5, bp.z, 3.2, 0.3, 3.2, 0x3fb6bf, 'e'); b.boxM(bp.x, Y + 9.9, bp.z, 0.8, 1.6, 0.8, 0xf2f2f2); b.boxM(bp.x, Y + 11.5, bp.z, 1.1, 0.7, 1.1, 0xffe08a, 'e'); }
  sh('trockner');
  // ---------- Trockenhaus (Halle x -49..-45, z 9..19) ----------
  const T = u.trockner, tp = SP.trockner;
  if (T >= 3) for (const z of [-3, 0, 3]) { b.boxM(tp.x, Y + 3.8, tp.z + z, 1.2, 0.9, 1.2, STEEL, 'c'); b.boxM(tp.x, Y + 4.7, tp.z + z, 1, 0.1, 1, DARK); }
  if (T >= 6) { b.boxM(-57, Y, 14, 5, 3.6, 9, 0x9a7a58); b.boxM(-57, Y + 3.6, 14, 5.6, 0.3, 9.6, 0x8a6440); for (let z = 10; z <= 18; z += 2) b.boxM(-54.45, Y + 0.6, z, 0.1, 2.4, 1.2, 0x6a4a2e); }
  if (T >= 9) for (const z of [10.5, 14, 17.5]) { for (let k = 0; k < 4; k++) { const w = 2.6 * Math.cos(k / 4 * Math.PI / 2); b.boxM(-57, Y + 3.9 + k * 0.4, z, w, 0.42, w, 0xe8e4da); } }
  if (T >= 12) { b.boxM(-57, Y, 22.5, 5, 3.4, 4, 0xd8d6cc); b.boxM(-57, Y + 0.5, 24.55, 4.4, 2.4, 0.1, 0xe8f2d0, 'g'); for (let k = 0; k < 4; k++) b.boxM(-58.5 + k, Y + 0.5, 24, 0.5, 0.6, 0.5, 0x5fae3e); }
  if (T >= 15) { chimney(b, -59, Y, 9, 11, 1); b.boxM(-54.4, Y + 2.6, 14, 0.15, 0.9, 5, 0x1d2433); b.boxM(-54.3, Y + 2.75, 14, 0.1, 0.6, 4.4, 0x6aff9a, 'e'); }
  sh('werkstatt');
  // ---------- Werkstatt (x -42..-34, z 25.5..30.5) ----------
  const K = u.werkstatt, kp = SP.werkstatt;
  if (K >= 3) { b.boxM(kp.x + 5.5, Y, kp.z - 1, 0.3, 2.4, 0.3, 0xf4b23a); b.boxM(kp.x + 5.5, Y, kp.z + 1.6, 0.3, 2.4, 0.3, 0xf4b23a); b.boxM(kp.x + 5.5, Y + 1.6, kp.z + 0.3, 2, 0.15, 3.2, 0xf4b23a); b.at(kp.x + 5.5, Y + 1.75, kp.z + 0.3, 0); M.pickup(b, 0x3a6ab0); }
  if (K >= 6) { b.boxM(kp.x, Y, 33.3, 8, 3, 3.6, 0xd8d6cc); b.boxM(kp.x, Y + 3, 33.3, 8.4, 0.3, 4, 0xc0392b); b.boxM(kp.x - 2, Y + 0.2, 35.15, 3, 2.4, 0.1, 0x5a5a5a, 'c'); }
  if (K >= 9) for (let x = -41; x <= -35; x += 2) { b.boxM(x, Y + 3.3, kp.z, 2.1, 0.15, 5, 0x8a8a84, 'c', { tilt: 0 }); b.boxM(x + 0.7, Y + 3.45, kp.z, 0.1, 0.8, 4.6, GLASS, 'g'); }
  if (K >= 12) { for (const x of [-43.5, -32.5]) { b.boxM(x, Y, 22, 0.5, 7, 0.5, 0xf4b23a); b.boxM(x, Y, 30, 0.5, 7, 0.5, 0xf4b23a); b.boxM(x, Y + 7, 26, 0.6, 0.6, 8.5, 0xf4b23a); } b.boxM(-38, Y + 7.3, 26, 11.6, 0.6, 0.8, 0xf4b23a); b.boxM(-38, Y + 5.8, 26, 0.8, 1.5, 0.8, DARK); }
  if (K >= 15) { chimney(b, -33, Y, 25.5, 14); floodMast(b, -42.5, Y, 31, 10); }
  sh('unterkunft');
  // ---------- Unterkünfte (x -43..-33, z -52..-48) ----------
  const UK = u.unterkunft, up = SP.unterkunft, uh = Y + Math.min(4, UK) * 3;
  if (UK >= 5) { for (let x = -41; x <= -35; x += 3) for (let f = 1; f < Math.min(4, UK); f++) { b.boxM(x, Y + f * 3, up.z + 2.6, 2.2, 0.2, 0.9, 0xd8c59a); b.boxM(x, Y + f * 3 + 0.2, up.z + 3.0, 2.2, 0.7, 0.08, 0x6a4a2e); } tank(b, -40, uh + 0.5, up.z, 0.6, 1.2, 0xe8e4da); tank(b, -36, uh + 0.5, up.z, 0.6, 1.2, 0xe8e4da); }
  if (UK >= 8) { b.boxM(up.x, Y, up.z + 7, 4, 0.6, 4, 0xe8e0d0); b.boxM(up.x, Y + 0.5, up.z + 7, 3.2, 0.2, 3.2, 0x3fb6bf, 'g'); b.boxM(up.x, Y, up.z + 7, 0.6, 1.8, 0.6, 0xd8c59a); }
  if (UK >= 11) { b.at(-51, Y, -52.5, 0); M.adobeHouse(b, 22, 14, 3, 0xe0cca0, 71); }
  if (UK >= 13) { for (let x = -42; x <= -34; x += 2) b.boxM(x, uh + 0.5, up.z - 1, 1.2, 0.6, 1.2, 0x4f8a3a); b.boxM(-38, uh + 0.5, up.z + 1, 0.15, 2.4, 0.15, STEEL, 'c'); b.boxM(-38, uh + 2.9, up.z + 1, 1.4, 1.4, 0.2, 0xe8e4da, 'c'); }
  if (UK >= 15) { stringLights(b, -43, up.z + 4, -33, up.z + 4, Y + 3); stringLights(b, -43, up.z + 9, -33, up.z + 9, Y + 3); for (const x of [-44, -32]) { b.boxM(x, Y, up.z + 6.5, 0.2, 3, 0.2, DARK); b.boxM(x, Y + 3, up.z + 6.5, 0.45, 0.45, 0.45, LAMP, 'e'); } for (let x = -41.5; x <= -34.5; x += 1.75) for (let f = 0; f < Math.min(4, UK); f++) b.boxM(x, Y + f * 3 + 1.2, up.z + 2.3, 0.7, 0.8, 0.06, 0xffd890, 'e'); }
  sh('presse');
  // ---------- Haschpresse (x -41..-35, z 9.75..14.25) ----------
  const P = u.presse ?? 0, pp = SP.presse;
  if (P >= 3) { b.boxM(pp.x, Y, 17.6, 6, 2.6, 3, 0xbd9a62); b.boxM(pp.x, Y + 2.6, 17.6, 6.4, 0.3, 3.4, 0x8a6440); }
  if (P >= 6) { b.boxM(pp.x + 1.5, Y + 4.8, pp.z, 2, 3, 2, STEEL, 'c'); b.boxM(pp.x + 1.5, Y + 7.8, pp.z, 2.4, 0.4, 2.4, DARK); b.boxM(pp.x + 1.5, Y + 5.5, pp.z + 1.05, 0.6, 0.6, 0.1, 0x3cff7a, 'e'); }
  if (P >= 9) { b.boxM(pp.x, Y + 0.8, 6.5, 1.2, 0.3, 6, DARK); for (let k = 0; k < 4; k++) b.boxM(pp.x, Y + 1.1, 4.2 + k * 1.5, 0.8, 0.5, 0.8, 0xc8a070); for (const z of [4, 9]) b.boxM(pp.x, Y, z, 0.3, 0.8, 0.3, STEEL, 'c'); }
  if (P >= 12) chimney(b, pp.x - 2.5, Y + 4.5, pp.z - 1.5, 7, 0.9);
  if (P >= 15) { b.boxM(pp.x, Y + 4.6, pp.z + 2.4, 5, 0.9, 0.15, 0x1d2433); b.boxM(pp.x, Y + 4.75, pp.z + 2.5, 4.4, 0.6, 0.08, 0xffb84a, 'e'); }
  sh();
  // ---------- Sicherung: Flutlicht ab 6, Suchscheinwerfer ab 15 ----------
  const S = u.sicherung;
  if (S >= 6) for (const [x, z] of [[FARM.x0 + 2, FARM.z0 + 2], [FARM.x1 - 2, FARM.z0 + 2], [FARM.x0 + 2, FARM.z1 - 2], [FARM.x1 - 2, FARM.z1 - 2]]) floodMast(b, x, Y, z, 10);
  if (S >= 15) for (const [x, z, a] of [[FARM.x0, FARM.z0, 0.8], [FARM.x1, FARM.z0, -0.8], [FARM.x0, FARM.z1, 2.3], [FARM.x1, FARM.z1, -2.3]]) {
    b.boxM(x, Y + 9.6, z, 1.2, 0.8, 1.2, DARK); b.boxM(x + Math.sin(a) * 0.65, Y + 9.7, z + Math.cos(a) * 0.65, 0.9, 0.6, 0.9, 0xfff6d0, 'e');
  }
  // ---------- Tiefbrunnen (Technik-Platz, Westteil x -150..-120) ----------
  const B = u.brunnen ?? 0, Yt = 3.5;
  if (B >= 4) { b.boxM(-128, Yt, -64, 13, 0.8, 6, 0xbdb6a4); b.boxM(-128, Yt + 0.4, -64, 12, 0.45, 5, 0x3fa0c8, 'g'); }
  if (B >= 7) { const x = -144, z = -64; for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) b.boxM(x + dx, Yt, z + dz, 0.35, 9, 0.35, STEEL, 'c'); b.boxM(x, Yt + 9, z, 4.2, 3.4, 4.2, 0xe8e4da, 'c'); b.boxM(x, Yt + 12.4, z, 3, 0.6, 3, 0x3a6ab0); }
  if (B >= 10) { b.boxM(-138, Yt, -72, 5, 3, 4, 0xb8b4aa); b.boxM(-138, Yt + 3, -72, 5.4, 0.3, 4.4, STEEL, 'c'); for (let k = 0; k < 3; k++) b.boxM(-139.2 + k * 1.2, Yt + 3.3, -72, 0.5, 1.2, 0.5, DARK); b.boxM(-133, Yt + 0.6, -68, 0.5, 0.5, 6, STEEL, 'c'); }
  if (B >= 13) for (let x = -148; x <= -126; x += 4) { b.boxM(x, Yt, -59.5, 0.9, 3.6, 0.9, 0xd4bd90); b.boxM(x + 2, Yt + 3.6, -59.5, 4, 0.7, 1.2, 0xd4bd90); b.boxM(x + 2, Yt + 4.3, -59.5, 4, 0.3, 0.6, 0x3fa0c8, 'g'); }
  if (B >= 15) { const x = -127, z = -75; b.boxM(x, Yt, z, 7, 0.5, 7, 0xe8e4da); for (const [dx, dz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) b.boxM(x + dx, Yt + 0.5, z + dz, 0.6, 4, 0.6, 0xf2ece0); for (let k = 0; k < 5; k++) { const w = 6.4 * Math.cos(k / 5 * Math.PI / 2); b.boxM(x, Yt + 4.5 + k * 0.6, z, w, 0.62, w, 0x3a8a9a); } b.boxM(x, Yt + 0.5, z, 2.6, 0.5, 2.6, 0x3fb6bf, 'e'); }
  // ---------- Solarfeld (Erweiterungen im Westteil) ----------
  const O = u.solar ?? 0;
  if (O >= 4) for (let k = 0; k < 3; k++) { b.boxM(-146, Yt, -82 + k * 3, 2.2, 2.4, 2.6, 0x3a6a4a); b.boxM(-144.85, Yt + 1.6, -82 + k * 3, 0.1, 0.4, 0.8, 0x3cff7a, 'e'); }
  if (O >= 7) for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const x = -144 + c * 6, z = -88 - r * 4.2; for (const dx of [-2.4, 2.4]) b.boxM(x + dx, Yt, z, 0.15, 0.8, 0.15, STEEL, 'c'); b.boxM(x, Yt + 0.8, z, 5.5, 0.1, 2.2, 0x1f3a78, 'g', { tilt: -0.45 }); }
  if (O >= 10) { const x = -118, z = -92; b.boxM(x, Yt, z, 0.9, 22, 0.9, 0xf2f2f2); b.boxM(x, Yt + 22, z + 0.6, 1.2, 1.2, 2, 0xf2f2f2); for (const a of [0, 2.09, 4.19]) b.boxM(x + Math.sin(a) * 4, Yt + 22.6 + Math.cos(a) * 4, z + 1.7, 0.6, 8, 0.15, 0xf2f2f2); b.boxM(x, Yt + 22.6, z + 1.8, 0.6, 0.6, 0.4, 0xff3a3a, 'e'); }
  if (O >= 13) { const x = -120, z = -84; b.boxM(x, Yt, z, 6, 0.3, 6, 0x8a8478); for (const [dx, dz] of [[-1.5, -1.5], [1.5, 1.5]]) { b.boxM(x + dx, Yt + 0.3, z + dz, 1.6, 2.4, 1.6, 0x9aa0a0, 'c'); b.boxM(x + dx, Yt + 2.7, z + dz, 0.4, 1.2, 0.4, 0xc87a3a); } for (const zz of [z - 3, z + 3]) { b.boxM(x - 4, Yt, zz, 0.3, 8, 0.3, STEEL, 'c'); b.boxM(x - 4, Yt + 7.5, zz, 2.6, 0.2, 0.2, STEEL, 'c'); } }
  // ---------- Flugfeld (Fuhrpark ab Stufe 5, Piste z -49,5..-38,5) ----------
  const F = u.fuhrpark ?? 0, Yp = 2.5;
  if (F >= 5) { b.boxM(-232, Yp, -60, 9, 4.2, 6, 0xd8d6cc); b.boxM(-232, Yp + 4.2, -60, 9.4, 0.3, 6.4, 0xc0392b); b.boxM(-232, Yp + 0.2, -56.95, 5, 3.2, 0.1, 0x5a5a5a, 'c'); }
  if (F >= 7) { const w = F >= 13 ? 22 : 12, h = F >= 13 ? 10 : 7; b.boxM(-247, Yp, -59, w, h, 9, 0xb8b4aa); for (let k = 0; k < 6; k++) b.boxM(-247, Yp + h + k * 0.25, -59, w + 0.4, 0.25, 9.2 - k * 1.5, 0x8a8a84, 'c'); b.boxM(-247, Yp, -54.45, w - 2, h - 1, 0.1, 0x6a6a6a, 'c'); b.boxM(-247, Yp + h - 0.6, -54.4, w - 2, 0.3, 0.1, LAMP, 'e'); }
  if (F >= 9) { b.boxM(-262, Yp, -58, 3, 12, 3, 0xd8d6cc); b.boxM(-262, Yp + 12, -58, 4.6, 2.4, 4.6, GLASS, 'g'); b.boxM(-262, Yp + 14.4, -58, 5, 0.4, 5, DARK); b.boxM(-262, Yp + 14.8, -58, 0.2, 3, 0.2, 0xc0c0c0, 'c'); b.boxM(-262, Yp + 17.8, -58, 0.5, 0.5, 0.5, 0xff3a3a, 'e'); b.boxM(-246, Yp + 0.02, -51.5, 30, 0.06, 4, 0x6a6a68); }
  if (F >= 11) { b.at(-256, Yp, -44, Math.PI / 2); jet(b); }
  if (F >= 15) {
    b.boxM(-212, Yp, -63, 14, 4, 5, 0xe8e4da); b.boxM(-212, Yp + 0.4, -60.45, 13, 3, 0.1, GLASS, 'g'); b.boxM(-212, Yp + 4, -63, 15, 0.4, 6, 0x1d2433);
    b.boxM(-212, Yp + 4.4, -60.6, 8, 0.9, 0.15, 0x1d2433); b.boxM(-212, Yp + 4.55, -60.5, 7.4, 0.6, 0.08, 0x8ad0ff, 'e');
    for (let x = -266; x <= -182; x += 3) for (const z of [-50.2, -37.8]) b.boxM(x, Yp + 0.1, z, 0.3, 0.2, 0.3, (x / 3) % 2 ? 0x6ab0ff : LAMP, 'e');
  }
  if (O >= 15) { const x = -136, z = -80; b.boxM(x, Yt, z, 2.6, 26, 2.6, 0xd8d6cc); b.boxM(x, Yt + 26, z, 3.6, 3, 3.6, 0xffe08a, 'e'); b.boxM(x, Yt + 29, z, 1, 2, 1, 0xd8d6cc); }
}

// ---------- Welt 6: Stufen 16–20 (vor allem nach oben gebaut, damit nichts mit den alten Bauten kollidiert) ----------
const GOLD = 0xe8b84a;
function dome(b, x, y, z, r, col, mat = 'm', steps = 5) { for (let k = 0; k < steps; k++) { const w = r * 2 * Math.cos((k / steps) * Math.PI / 2); b.boxM(x, y + k * r / steps, z, w, r / steps + 0.02, w, col, mat); } b.boxM(x, y + r, z, 0.15, r * 0.4, 0.15, col, mat); }
function goldBand(b, x, y, z, w, d) { b.boxM(x, y, z, w + 0.3, 0.25, d + 0.3, GOLD, 'c'); }
export function buildMilestones20(b, s, SP, Y, sh = () => {}) {
  const u = s.upgrades, Yt = 3.5;
  sh('lager');
  // Lager: Glaskuppel (17), Dachgarten + höherer Turm (20); Goldkante ab 16
  { const L = u.lager, top = Y + 6.8;
    if (L >= 16) goldBand(b, -48, top - 0.3, -10, 12, 16);
    if (L >= 17) { dome(b, -48, top + 0.2, -12.5, 3.4, GLASS, 'g', 6); b.boxM(-48, top, -12.5, 7, 0.25, 7, STEEL, 'c'); }
    if (L >= 18) for (const x of [-53, -43]) b.boxM(x, top, -3.5, 1.6, 1.6, 1.6, STEEL, 'c');
    if (L >= 20) { b.boxM(-48, top, -5, 11, 0.4, 5, 0x6ab84a); for (let k = 0; k < 4; k++) { b.at(-52 + k * 2.6, top + 0.4, -5, k); M.bush(b, k * 13); } b.at(0, 0, 0, 0);
      b.boxM(-57.5, Y + 15.4, -6, 6.4, 8, 6.4, 0xd8e4ec); for (let k = 1; k < 8; k += 2) b.boxM(-57.5, Y + 15.4 + k, -6, 6.5, 0.8, 6.5, GLASS, 'g'); b.boxM(-57.5, Y + 23.4, -6, 7, 0.4, 7, GOLD, 'c'); }
  }
  sh('bewaesserung');
  // Bewässerung: Glastank auf dem Turm (17), Goldkuppel mit Wasserring (20)
  { const W = u.bewaesserung, bp = SP.bewaesserung;
    if (W >= 17) { b.boxM(bp.x, Y + 12.4, bp.z, 2.6, 2.4, 2.6, GLASS, 'g'); b.boxM(bp.x, Y + 12.6, bp.z, 2.2, 1.6, 2.2, 0x3fb6bf, 'e'); }
    if (W >= 20) { dome(b, bp.x, Y + 14.8, bp.z, 1.6, GOLD, 'c'); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; b.boxM(bp.x + Math.cos(a) * 2.4, Y + 12.4, bp.z + Math.sin(a) * 2.4, 0.2, 1.2 + (k % 2) * 0.6, 0.2, 0x8ae8ff, 'e'); } }
  }
  sh('trockner');
  // Trockner: Spiegel auf dem Dach (17), Goldkuppeln (20)
  { const T = u.trockner, tp = SP.trockner;
    if (T >= 17) for (const z of [-4, -1.5, 1, 3.5]) b.boxM(tp.x - 1, Y + 4.9, tp.z + z, 2.6, 0.08, 1.8, 0xe0e8f0, 'c', { tilt: 0.5 });
    if (T >= 20) for (const z of [-3.5, 0, 3.5]) dome(b, tp.x + 1.2, Y + 4.8, tp.z + z, 0.9, GOLD, 'c');
  }
  sh('werkstatt');
  // Werkstatt: Roboterarme (17), hohe Kranbrücke (20)
  { const K = u.werkstatt, kp = SP.werkstatt;
    if (K >= 17) for (const x of [-2.5, 2.5]) { b.boxM(kp.x + x, Y + 3.6, kp.z, 0.8, 0.6, 0.8, 0xf4b23a); b.boxM(kp.x + x, Y + 4.2, kp.z, 0.35, 2, 0.35, 0xf4b23a, 'm', { tilt: 0.4 }); b.boxM(kp.x + x, Y + 5.8, kp.z + 0.7, 0.5, 0.5, 0.9, DARK); }
    if (K >= 20) { for (const x of [-45, -31]) { b.boxM(x, Y, kp.z - 3, 0.8, 12, 0.8, 0xc0392b); b.boxM(x, Y, kp.z + 3, 0.8, 12, 0.8, 0xc0392b); } b.boxM(-38, Y + 12, kp.z - 3, 15, 1, 1, 0xc0392b); b.boxM(-38, Y + 12, kp.z + 3, 15, 1, 1, 0xc0392b); b.boxM(-36, Y + 11, kp.z, 2, 1.2, 7, 0x2a2a2a); b.boxM(-36, Y + 12.2, kp.z, 0.6, 0.6, 0.6, 0xffb84a, 'e'); }
  }
  sh('unterkunft');
  // Unterkunft: Palmen und Schirme auf dem Dach (17), Dachpool (20)
  { const UK = u.unterkunft, up = SP.unterkunft, uh = Y + Math.min(4, UK) * 3;
    if (UK >= 17) { for (const x of [-42, -34]) { b.at(x, uh + 0.3, up.z, x); M.palm(b, 14, x); } b.at(0, 0, 0, 0); for (const x of [-40, -36]) { b.boxM(x, uh + 0.3, up.z + 1, 0.1, 1.6, 0.1, DARK); b.boxM(x, uh + 1.9, up.z + 1, 1.8, 0.12, 1.8, [0xff5a3c, 0x3fb6bf][x & 1 ? 0 : 1]); } }
    if (UK >= 20) { b.boxM(-38, uh + 0.3, up.z - 1, 5, 0.6, 2.6, 0xf2f2f2); b.boxM(-38, uh + 0.75, up.z - 1, 4.4, 0.2, 2, 0x3fe0d0, 'e'); stringLights(b, -43, up.z - 2.5, -33, up.z - 2.5, uh + 2.5); }
  }
  sh('presse');
  // Presse: Edelstahl-Aufbau (17), Goldkuppel (20)
  { const P = u.presse ?? 0, pp = SP.presse;
    if (P >= 17) { b.boxM(pp.x - 1.5, Y + 4.6, pp.z, 3, 3.2, 3, 0xd8dce0, 'c'); for (let k = 0; k < 3; k++) b.boxM(pp.x - 1.5, Y + 5 + k, pp.z + 1.55, 2.6, 0.3, 0.1, GLASS, 'g'); }
    if (P >= 20) dome(b, pp.x - 1.5, Y + 7.8, pp.z, 1.8, GOLD, 'c', 6);
  }
  sh();
  // Sicherung: Radarturm (17), Leuchtfeuer an den Ecken (20)
  { const S = u.sicherung;
    if (S >= 17) { const x = FARM.x1 - 6, z = FARM.z0 + 6; b.boxM(x, Y, z, 1.2, 14, 1.2, 0xd8d6cc); b.boxM(x, Y + 14, z, 2.4, 1, 2.4, DARK); b.boxM(x, Y + 15, z, 4, 1.8, 0.3, 0xe8e8e8, 'c', { tilt: 0.3 }); b.boxM(x, Y + 13.5, z, 0.4, 0.4, 0.4, 0xff3a3a, 'e'); }
    if (S >= 20) for (const [x, z] of [[FARM.x0, FARM.z0], [FARM.x1, FARM.z0], [FARM.x0, FARM.z1], [FARM.x1, FARM.z1]]) { b.boxM(x, Y + 10.4, z, 1.6, 1.4, 1.6, 0xfff2b0, 'e'); b.boxM(x, Y + 11.8, z, 2, 0.3, 2, GOLD, 'c'); }
  }
  // Tiefbrunnen: Glas-Wasserturm (17), Quell-Tempel mit Goldkuppel (20)
  { const B = u.brunnen ?? 0, x = -127, z = -75;
    if (B >= 17) { b.boxM(x, Yt + 4.5, z, 4, 4, 4, GLASS, 'g'); b.boxM(x, Yt + 4.7, z, 3.4, 3, 3.4, 0x3fb6bf, 'e'); }
    if (B >= 20) { dome(b, x, Yt + 8.5, z, 2.4, GOLD, 'c', 6); for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) b.boxM(x + dx, Yt + 4.5, z + dz, 0.5, 4, 0.5, 0xf2f2f2); }
  }
  // Solar: aufgeständerte Paneele (17), Spiegelkranz um den Solarturm (20)
  { const O = u.solar ?? 0;
    if (O >= 17) for (let c = 0; c < 4; c++) { const x = -148 + c * 5; for (const dz of [-1.5, 1.5]) b.boxM(x, Yt, -95 + dz, 0.2, 3, 0.2, STEEL, 'c'); b.boxM(x, Yt + 3, -95, 4.6, 0.15, 3.4, 0x2a4a8a, 'c', { tilt: -0.25 }); }
    if (O >= 20) for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, x = -136 + Math.cos(a) * 7, z = -80 + Math.sin(a) * 7; b.boxM(x, Yt, z, 0.2, 1.2, 0.2, STEEL, 'c'); b.boxM(x, Yt + 1.2, z, 1.6, 0.1, 1.6, 0xe8f0f8, 'c', { tilt: 0.6, yaw: -a + Math.PI / 2 }); }
  }
  // Fuhrpark: Wasserflugzeug-Rampe (17), Terminal (20)
  { const F = u.fuhrpark ?? 0, Yp = 2.5;
    if (F >= 17) { b.boxM(-200, Yp - 0.6, -30, 10, 0.3, 14, 0x8a6440, 'm', { tilt: -0.12 }); for (let z = -36; z <= -24; z += 4) for (const x of [-204.5, -195.5]) b.boxM(x, Yp - 2, z, 0.4, 2.6, 0.4, 0x6a5034); }
    if (F >= 20) { b.boxM(-196, Yp, -60, 22, 6, 8, 0xf2f2f2); b.boxM(-196, Yp + 1, -55.9, 20, 4, 0.2, GLASS, 'g'); b.boxM(-196, Yp + 6, -60, 24, 0.5, 10, GOLD, 'c'); b.boxM(-196, Yp + 6.5, -55.8, 12, 1.2, 0.2, 0x1d2433); b.boxM(-196, Yp + 6.7, -55.7, 11, 0.8, 0.1, 0x8ad0ff, 'e'); }
  }
}

/** Großer vierstrahliger Frachtjet (eigenes Design), Nase nach +z */
function jet(b) {
  b.box(0, 4, 0, 14, 14, 100, 0xf2f2ee); b.box(0, 6, 52, 11, 10, 6, 0xf2f2ee); b.box(0, 7, 56, 7, 6, 3, 0xe2e2dc);
  b.box(0, 13, 51, 10, 3, 0.5, 0x2a3550, 'g', { tilt: -0.6 });
  for (const sx of [-1, 1]) { b.box(sx * 7.05, 9, 0, 0.2, 2, 90, 0x2f5fa8); for (let z = -40; z <= 40; z += 5) b.box(sx * 7.05, 12, z, 0.2, 1.4, 2, 0x2a3550, 'g'); }
  b.box(0, 9, 8, 16, 2, 20, 0xe2e2dc); for (const sx of [-1, 1]) b.box(sx * 34, 9, 0, 56, 2, 15, 0xe2e2dc, 'm', { yaw: sx * 0.32 });
  for (const x of [-24, -44, 24, 44]) { b.box(x, 3, 12, 6, 6, 14, 0xd8d6cc); b.box(x, 3, 19.2, 5, 5, 0.4, DARK); }
  b.box(0, 12, -52, 2, 26, 14, 0xe2e2dc); b.box(0, 30, -56, 2.2, 8, 8, 0x2f5fa8); b.box(0, 12, -50, 44, 1.6, 10, 0xe2e2dc);
  for (const [x, z] of [[0, 40], [-7, 2], [7, 2]]) b.box(x, 0, z, 2.4, 4, 3, 0x2a2a2a);
  b.box(65, 10, 6, 1, 1, 1, 0x3cff7a, 'e'); b.box(-65, 10, 6, 1, 1, 1, 0xff3a3a, 'e');
}
