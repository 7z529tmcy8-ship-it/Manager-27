// Welt 10 Terra Grande: Estadio mit Sportviertel (Plankoordinaten, 1 Einheit = 1 m).
// Geschlossene Schüssel mit 3D-Sitzreihen, Teildach über allen vier Tribünen, Fassade mit Eingängen,
// Vorplatz zur Stadt (Norden), Parkplatz am Fluss (Osten), Trainingsplätze, Sporthalle und Park zur Promenade (Süden).
import * as M from './models.js';
import { TERRA_OFF, terraWater } from './terra.js';

const O = TERRA_OFF;
const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
/** Mitte des Stadions (Plan) und Spielfeld-Halbmaße */
export const STADIUM = { cx: 119, cz: 214, hx: 33, hz: 21 };
const ROWS = 10, RD = 1.0, RH = 0.5, GAP = 4;   // Reihen, Tiefe und Stufenhöhe je Reihe, Abstand Spielfeld–Tribüne
const C = { concrete: 0xc9c4b8, concrete2: 0xb8b2a4, grass: 0x4f9a3a, grass2: 0x5aa844, line: 0xf2f2ee, blue: 0x2f5fa8, navy: 0x1f3a6a, orange: 0xe8742a,
  white: 0xeeeeea, facade: 0xeadfc8, rib: 0xc2603e, glass: 0x2a3a4a, dark: 0x2a2f36, roof: 0xe6e6e2, steel: 0x8a8e92, pave: 0xd8c8a4, pave2: 0xc8b48e, asphalt: 0x4a4b4d };

/** Linie als dünne Platte zwischen zwei Punkten */
function seg(b, x0, z0, x1, z1, y, w, col) {
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < 0.01) return;
  b.box((x0 + x1) / 2, y, (z0 + z1) / 2, w, 0.02, L + w * 0.5, col, 'm', { yaw: Math.atan2(dx, dz) });
}
function arc(b, cx, cz, r, a0, a1, y, n = 24) {
  for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n, c = a0 + ((a1 - a0) * (i + 1)) / n; seg(b, cx + Math.cos(a) * r, cz + Math.sin(a) * r, cx + Math.cos(c) * r, cz + Math.sin(c) * r, y, 0.15, C.line); }
}
/** Rasenfeld mit Mähstreifen und Markierungen (x = Länge). full = Profi-Markierung */
function pitch(b, hx, hz, y, full = true) {
  const n = full ? 12 : 8, sw = (hx * 2) / n;
  for (let k = 0; k < n; k += 2) b.box(-hx + sw * (k + 0.5), y, 0, sw, 0.02, hz * 2, C.grass2);
  const L = y + 0.025, W = 0.15;
  seg(b, -hx, -hz, hx, -hz, L, W, C.line); seg(b, -hx, hz, hx, hz, L, W, C.line); seg(b, -hx, -hz, -hx, hz, L, W, C.line); seg(b, hx, -hz, hx, hz, L, W, C.line);
  seg(b, 0, -hz, 0, hz, L, W, C.line);
  const cr = hz * 0.27; arc(b, 0, 0, cr, 0, Math.PI * 2, L, full ? 32 : 20); b.box(0, L, 0, 0.4, 0.02, 0.4, C.line);
  const pd = hx * 0.157, pw = hz * 0.59, gd = hx * 0.052, gw = hz * 0.27, ps = hx * 0.105;
  for (const s of [-1, 1]) {
    const gx = s * hx;
    seg(b, gx, -pw, gx - s * pd, -pw, L, W, C.line); seg(b, gx, pw, gx - s * pd, pw, L, W, C.line); seg(b, gx - s * pd, -pw, gx - s * pd, pw, L, W, C.line);
    seg(b, gx, -gw, gx - s * gd, -gw, L, W, C.line); seg(b, gx, gw, gx - s * gd, gw, L, W, C.line); seg(b, gx - s * gd, -gw, gx - s * gd, gw, L, W, C.line);
    b.box(gx - s * ps, L, 0, 0.35, 0.02, 0.35, C.line);
    if (full) { const a = Math.acos(Math.min(1, (pd - ps) / cr)); s > 0 ? arc(b, gx - s * ps, 0, cr, Math.PI - a, Math.PI + a, L, 10) : arc(b, gx - s * ps, 0, cr, -a, a, L, 10); }
    goal(b, gx, y, s, full ? hz * 0.18 : hz * 0.2);
    for (const t of [-1, 1]) { b.box(gx, y, t * hz, 0.1, 1.5, 0.1, C.white); b.box(gx, y + 1.2, t * hz + 0.25, 0.04, 0.35, 0.5, C.orange); }
  }
}
/** Tor mit Pfosten, Latte, Netz (halbdurchsichtig), Öffnung zum Feld (−s) */
function goal(b, gx, y, s, hw) {
  const H = 2.3, D = 1.8, P = 0.14;
  for (const t of [-1, 1]) { b.box(gx, y, t * hw, P, H, P, C.white); b.box(gx + s * D, y, t * hw, 0.08, H * 0.6, 0.08, C.white); b.box(gx + s * D / 2, y + H * 0.6 - 0.06, t * hw, D, 0.06, 0.06, C.white, 'm', { tilt: 0 }); }
  b.box(gx, y + H, 0, P, P, hw * 2 + P, C.white);
  b.box(gx + s * D, y + H * 0.6 - 0.06, 0, 0.06, 0.06, hw * 2, C.white);
  b.box(gx + s * D, y, 0, 0.03, H * 0.6, hw * 2, 0xf4f4f4, 'g');                // Netz hinten
  for (let k = 1; k < 6; k++) b.box(gx + s * (D + 0.03), y, -hw + (hw * 2 * k) / 6, 0.03, H * 0.6, 0.04, 0xdedede);
  for (const t of [-1, 1]) for (let k = 1; k < 3; k++) b.box(gx + s * D * k / 3, y, t * hw, 0.04, H * (1 - 0.4 * k / 3), 0.04, 0xdedede);
}
/** Sitzstreifen mit Treppenaufgängen: von a bis b (entlang der Achse), Treppen bei jeweils `step` */
function seatRow(b, a0, a1, cross, y, depth, col, horiz) {
  const step = 11, gapW = 1.2;
  const cuts = []; for (let p = Math.ceil(a0 / step) * step; p < a1; p += step) cuts.push(p);
  let s = a0;
  for (const c of [...cuts, a1]) {
    const e = c === a1 ? a1 : c - gapW / 2;
    if (e - s > 0.6) { const m = (s + e) / 2, L = e - s; horiz ? b.box(m, y, cross, L, 0.32, depth, col) : b.box(cross, y, m, depth, 0.32, L, col); }
    s = c + gapW / 2;
  }
}

export function buildTerraStadium({ chunkOf, smallOf, mark, tileTop }) {
  const { cx, cz, hx, hz } = STADIUM, gx = cx + O.x, gz = cz + O.z, y0 = tileTop(gx, gz), B = chunkOf(gx, gz);
  B.at(gx, y0, gz, 0, 1);
  const OX = hx + GAP + ROWS * RD, OZ = hz + GAP + ROWS * RD;    // Außenkante der Tribünen
  const FX = OX + 1, FZ = OZ + 1;                                   // Fassade
  // Grundplatte des Stadions und Rasen bis an die Tribünen
  B.box(0, -0.6, 0, FX * 2 + 2, 0.75, FZ * 2 + 2, C.concrete2);
  B.box(0, 0.15, 0, (hx + GAP) * 2, 0.15, (hz + GAP) * 2, C.grass);
  pitch(B, hx, hz, 0.3, true);
  // Tribünen: Stufenblöcke (Beton) mit Sitzstreifen, geschlossene Ecken
  const seatCol = (side, k, a) => {
    if (side === 'end') return k >= 7 ? C.navy : C.orange;
    if (Math.abs(a) < 9 && k >= 2 && k <= 7) return k % 2 ? C.white : C.orange;     // Vereinsfarben in der Mitte
    return k >= 7 ? C.navy : C.blue;
  };
  for (let k = 0; k < ROWS; k++) {
    const top = 0.3 + (k + 1) * RH, ex = hx + GAP + k * RD, ez = hz + GAP + k * RD;
    for (const s of [-1, 1]) {
      // Längsseiten (z = ±)
      B.box(0, 0, s * (ez + RD / 2), (ex + RD) * 2, top, RD, C.concrete);
      const zz = s * (ez + RD * 0.62);
      for (const [a0, a1] of [[-(ex + RD), -9], [-9, 9], [9, ex + RD]]) {
        const col = seatCol('long', k, (a0 + a1) / 2);
        seatRow(B, a0, a1, zz, top, 0.42, col, true);
      }
      // Hintertor-Tribünen (x = ±)
      B.box(s * (ex + RD / 2), 0, 0, RD, top, ez * 2, C.concrete);
      seatRow(B, -ez, ez, s * (ex + RD * 0.62), top, 0.42, seatCol('end', k, 0), false);
    }
  }
  const TOP = 0.3 + ROWS * RH;
  // Fassade: Wand, Lisenen in Terrakotta, Fensterband, orange Krone, Eingänge
  const FH = TOP + 3.2;
  for (const s of [-1, 1]) {
    B.box(0, 0, s * FZ, FX * 2 + 1, FH, 1, C.facade); B.box(s * FX, 0, 0, 1, FH, FZ * 2, C.facade);
    B.box(0, FH - 0.9, s * (FZ + 0.06), FX * 2 + 1.2, 0.9, 1.1, C.orange); B.box(s * (FX + 0.06), FH - 0.9, 0, 1.1, 0.9, FZ * 2 + 1.2, C.orange);
    B.box(0, 3.6, s * (FZ + 0.52), FX * 2 - 2, 1.6, 0.06, C.glass, 'g'); B.box(s * (FX + 0.52), 3.6, 0, 0.06, 1.6, FZ * 2 - 2, C.glass, 'g');
    for (let x = -FX + 2; x <= FX - 2; x += 4) B.box(x, 0, s * (FZ + 0.6), 0.8, FH - 0.9, 0.4, C.rib);
    for (let z = -FZ + 2; z <= FZ - 2; z += 4) B.box(s * (FX + 0.6), 0, z, 0.4, FH - 0.9, 0.8, C.rib);
    // Bodenstreifen (Sockel)
    B.box(0, 0, s * (FZ + 0.5), FX * 2 + 1.4, 0.6, 0.3, C.concrete2); B.box(s * (FX + 0.5), 0, 0, 0.3, 0.6, FZ * 2 + 1.4, C.concrete2);
  }
  const gate = (x, z, nx, nz, big = false) => {   // Eingang mit dunkler Öffnung, Vordach und Schild
    const w = big ? 7 : 4.6, yaw = Math.atan2(nx, nz);
    B.box(x + nx * 0.75, 0, z + nz * 0.75, w + 1.4, 3.6, 0.3, C.concrete, 'm', { yaw });
    B.box(x + nx * 0.92, 0.1, z + nz * 0.92, w, 3.2, 0.06, C.dark, 'm', { yaw });
    for (let i = 1; i < (big ? 5 : 3); i++) B.box(x + nx * 0.96 + nz * (-w / 2 + (w * i) / (big ? 5 : 3)), 0.1, z + nz * 0.96 + nx * (-w / 2 + (w * i) / (big ? 5 : 3)), 0.12, 3.2, 0.08, C.steel, 'm', { yaw });
    B.box(x + nx * 2.2, 3.7, z + nz * 2.2, w + 2.4, 0.3, 3.2, C.orange, 'm', { yaw });
    B.box(x + nx * 1.0, 4.2, z + nz * 1.0, w * 0.8, 0.8, 0.1, C.navy, 'm', { yaw });
  };
  for (const x of [-26, 0, 26]) gate(x, -FZ, 0, -1, x === 0);        // Norden: zur Stadt
  for (const x of [-14.5, 24.4]) gate(x, FZ, 0, 1);                        // Süden: Sportviertel und Promenade
  gate(-FX, 0, -1, 0); gate(FX, -10, 1, 0); gate(FX, 12, 1, 0);       // Westen: Straße, Osten: Parkplatz
  // Dach: umlaufendes Teildach über den hinteren Reihen, Glaskante vorne, Binder obendrauf
  const RY = FH + 2.6, RI = 5;                                         // Höhe, Reihen ohne Dach
  const rx0 = hx + GAP + RI * RD, rz0 = hz + GAP + RI * RD;
  for (const s of [-1, 1]) {
    B.box(0, RY, s * (rz0 + FZ + 1) / 2, (FX + 1) * 2, 0.45, FZ + 1 - rz0, C.roof);
    B.box(s * (rx0 + FX + 1) / 2, RY, 0, FX + 1 - rx0, 0.45, rz0 * 2, C.roof);
    B.box(0, RY - 0.1, s * (rz0 - 1), rx0 * 2 + 2, 0.3, 2, 0xd8e8f0, 'g'); B.box(s * (rx0 - 1), RY - 0.1, 0, 2, 0.3, rz0 * 2, 0xd8e8f0, 'g');
    B.box(0, RY - 0.4, s * (FZ + 1), (FX + 1) * 2, 0.9, 0.4, C.orange); B.box(s * (FX + 1), RY - 0.4, 0, 0.4, 0.9, (FZ + 1) * 2, C.orange);
    for (let x = -FX + 4; x <= FX - 4; x += 8) { B.box(x, RY + 0.45, s * (rz0 + FZ + 1) / 2, 0.4, 0.9, FZ + 1 - rz0, C.white); B.box(x, FH, s * (FZ + 0.2), 0.5, RY - FH, 0.5, C.steel); }
    for (let z = -FZ + 4; z <= FZ - 4; z += 8) { B.box(s * (rx0 + FX + 1) / 2, RY + 0.45, z, FX + 1 - rx0, 0.9, 0.4, C.white); B.box(s * (FX + 0.2), FH, z, 0.5, RY - FH, 0.5, C.steel); }
  }
  // VIP-Logen über der Haupttribüne (Norden) mit Glasfront und Anzeigetafel am Westdach
  B.box(0, TOP, -(OZ + 0.4), 30, 2.4, 0.8, C.glass, 'g'); B.box(0, TOP + 2.4, -(OZ + 0.4), 31, 0.3, 1.2, C.white);
  B.box(-(OX - 1), RY + 1.4, 0, 0.6, 3.6, 12, C.dark); B.box(-(OX - 1.35), RY + 1.8, 0, 0.1, 2.8, 11, 0x3a8ad8, 'e');
  // Flutlicht auf den Dachecken
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = sx * (FX - 1), z = sz * (FZ - 1);
    B.box(x, RY, z, 0.8, 9, 0.8, C.steel); B.box(x - sx * 0.6, RY + 9, z - sz * 0.6, 4, 2.2, 0.6, 0xfff0b0, 'e', { yaw: Math.atan2(-sx, -sz) + Math.PI / 2 });
  }
  // Trainerbänke und Spielertunnel an der Nordseite
  for (const s of [-1, 1]) { B.box(s * 7, 0.3, -(hz + 2.4), 6, 1.6, 1.4, 0xd8e8f0, 'g'); B.box(s * 7, 0.3, -(hz + 2.6), 5.6, 0.5, 0.6, C.blue); }
  B.box(0, 0.3, -(hz + 3.3), 3.4, 2.4, 1.4, C.dark);

  // ---------- Vorplatz Nord (bis zur Straße, z −48 … −FZ) ----------
  const NZ0 = -48;
  B.box(-3, 0, (NZ0 + -FZ) / 2, 108, 0.14, -FZ - NZ0, C.pave);
  for (let x = -54; x <= 50; x += 6) B.box(x, 0.14, (NZ0 + -FZ) / 2, 0.25, 0.01, -FZ - NZ0 - 0.5, C.pave2);
  for (const x of [-40, -13, 13, 40]) { B.box(x, 0.14, -43, 3, 2.6, 2.2, C.orange); B.box(x, 2.74, -43, 3.8, 0.25, 3, C.white); B.box(x, 1.2, -44.12, 2, 0.8, 0.06, C.glass, 'g'); }
  for (let x = -48; x <= 46; x += 8) { B.box(x, 0.14, -46.6, 0.18, 8, 0.18, C.steel); B.box(x + 0.9, 6.2, -46.6, 1.6, 1.6, 0.05, (x / 8) & 1 ? C.orange : C.navy); }
  // ---------- Parkplatz Ost (x 49 … 67) mit Zufahrt von Norden ----------
  const PX0 = 50, PX1 = 67;
  B.box((PX0 + PX1) / 2, 0, -2, PX1 - PX0, 0.13, 76, C.asphalt);
  B.box(60, 0, -42, 6, 0.13, 12, C.asphalt);
  for (let z = -36; z <= 32; z += 2.8) for (const x of [PX0 + 2.6, PX1 - 2.6]) B.box(x, 0.13, z, 5, 0.02, 0.12, C.line);
  for (const x of [PX0 + 5.3, PX1 - 5.3]) B.box(x, 0.13, -2, 0.15, 0.02, 72, 0xe8c04a);
  B.box(PX1 + 0.3, 0, -2, 0.4, 0.5, 76, C.concrete2);
  // ---------- Süden: Weg, zwei Trainingsplätze, Sporthalle, Park ----------
  B.box(0, 0, FZ + 3, FX * 2 + 2, 0.14, 5, C.pave);
  const trainers = [[-33, 53], [4, 53]], TW = 16.6, TD = 11.6;
  for (const [tx, tz] of trainers) {
    B.at(gx + tx, y0, gz + tz, 0, 1);
    B.box(0, 0, 0, TW * 2, 0.22, TD * 2, C.grass); pitch(B, 14.6, 10, 0.22, false);
    for (const [x, z, w, d] of [[0, -TD, TW * 2, 0.1], [0, TD, TW * 2, 0.1], [-TW, 0, 0.1, TD * 2], [TW, 0, 0.1, TD * 2]]) { B.box(x, 0.2, z, w, 0.12, d, 0x2f5a3a); B.box(x, 1.5, z, w, 0.12, d, 0x2f5a3a); }
    for (let x = -TW; x <= TW + 0.01; x += TW / 3) for (const z of [-TD, TD]) B.box(x, 0, z, 0.15, 1.6, 0.15, 0x2f5a3a);
    for (let z = -TD; z <= TD + 0.01; z += TD / 2) for (const x of [-TW, TW]) B.box(x, 0, z, 0.15, 1.6, 0.15, 0x2f5a3a);
    for (const [x, z] of [[-TW, -TD], [TW, -TD], [-TW, TD], [TW, TD]]) { B.box(x, 0, z, 0.3, 9, 0.3, C.steel); B.box(x - Math.sign(x) * 0.5, 8.6, z - Math.sign(z) * 0.4, 1.6, 0.8, 0.4, 0xfff0b0, 'e'); }
    B.at(gx, y0, gz, 0, 1);
  }
  B.box(-14.5, 0, 53, 3.4, 0.14, 24, C.pave);                                // Mittelweg zwischen den Plätzen
  // Sporthalle (Polideportivo)
  { const hx0 = 28, hx1 = 66, hz0 = 42, hz1 = 64, w = hx1 - hx0, d = hz1 - hz0, mx = (hx0 + hx1) / 2, mz = (hz0 + hz1) / 2;
    B.box(mx, 0, mz, w, 7.5, d, C.facade); B.box(mx, 7.5, mz, w - 0.4, 0.25, d - 0.4, 0xb8b4aa);
    for (const t of [-1, 1]) { B.box(mx, 6.9, mz + t * (d / 2 + 0.05), w + 0.6, 1.2, 0.6, C.orange); B.box(mx + t * (w / 2 + 0.05), 6.9, mz, 0.6, 1.2, d + 0.6, C.orange); }
    B.box(mx, 0, hz0 - 0.05, w - 4, 4.2, 0.1, C.glass, 'g');
    for (let x = hx0 + 2; x <= hx1 - 2; x += 4) { B.box(x, 0, hz0 - 0.25, 0.7, 7.5, 0.4, C.rib); B.box(x, 0, hz1 + 0.25, 0.7, 7.5, 0.4, C.rib); }
    B.box(mx, 5, hz1 + 0.06, w - 4, 1.4, 0.06, C.glass, 'g');
    B.box(mx - 12, 0, hz0 - 2.2, 8, 0.3, 4.2, C.concrete); B.box(mx - 12, 4.3, hz0 - 2, 9, 0.3, 4, C.navy);
    for (let k = 0; k < 4; k++) B.box(hx0 + 5 + k * 10, 8.1, mz, 6, 0.5, d - 6, 0xd8e8f0, 'g');
    B.box(mx + 10, 8.1, mz, 3, 1.2, 3, C.steel); }
  // Parkweg an der Promenade und Verbindung Stadion – Promenade
  B.box(5, 0, 68.5, 118, 0.14, 3.2, C.pave);
  B.box(-14.5, 0, 66, 3.4, 0.14, 3, C.pave); B.box(24.4, 0, 53, 3.6, 0.14, 24, C.pave);
  // Bänke und Laternen
  for (let x = -50; x <= 62; x += 8) { B.box(x, 0, 70.6, 2, 0.45, 0.6, 0x8a6440); B.box(x + 4, 0, 66.6, 0.15, 4, 0.15, 0x3a3a3a); B.box(x + 4, 4, 66.6, 0.6, 0.4, 0.6, 0xfff0b0, 'e'); }
  B.at(0, 0, 0, 0);
  // Bäume: Palmen am Vorplatz, Schattenbäume am Parkplatz und im Park
  const tree = (px, pz, k, kind) => { const x = px + O.x, z = pz + O.z; if (terraWater(x, z) || terraWater(x + 3, z)) return; const b = smallOf(x, z); b.at(x, tileTop(x, z), z, hash(k, 3) * 6.28);
    if (kind === 'palm') M.palm(b, 22 + Math.floor(hash(k) * 8), k); else if (kind === 'rain') M.rainTree(b, 20 + Math.floor(hash(k, 2) * 8), k); else M.flowerShrub(b, k); b.at(0, 0, 0, 0); };
  for (const x of [-52, -30, 30, 47]) tree(cx + x, cz - 41, x, 'palm');
  for (let z = -34; z <= 34; z += 8) tree(cx + 68.2, cz + z, z + 100, 'rain');
  for (let z = -30; z <= 30; z += 10) tree(cx - 50, cz + z, z + 200, 'rain');
  for (let x = -54; x <= 64; x += 9) tree(cx + x + hash(x) * 2, cz + 72, x + 300, hash(x, 5) < 0.5 ? 'palm' : 'rain');
  for (const [x, z] of [[-52, 40], [-52, 64], [27, 67], [-17, 66]]) tree(cx + x, cz + z, x * z, 'shrub');
  // Parkende Autos
  for (let i = 0; i < 50; i++) if (hash(i, 21) < 0.62) {
    const row = i < 25 ? 0 : 1, z = -35 + (i % 25) * 2.8 + 1.4, x = row ? PX1 - 2.6 : PX0 + 2.6, px = cx + x + O.x, pz = cz + z + O.z, b = smallOf(px, pz);
    b.at(px, tileTop(px, pz), pz, row ? -Math.PI / 2 : Math.PI / 2);
    (hash(i, 4) < 0.15 ? M.sportsCar : M.pickup)(b, [0xc0392b, 0xe8e4da, 0x2f5fa8, 0x1a1a1a, 0xe3bd63, 0x3a8a5a, 0x8a8e92][Math.floor(hash(i) * 7)]); b.at(0, 0, 0, 0);
  }
  for (let x = -52; x <= 68; x += 8) for (let z = -48; z <= 72; z += 8) mark(cx + x + O.x, cz + z + O.z, 5);
  return 1;
}
