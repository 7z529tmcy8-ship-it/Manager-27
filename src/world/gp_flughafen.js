// Flughafen Terra Grande (Großprojekt 8): Wüstenflughafen im Nordwesten. Piste West–Ost am Nordrand (Anflug über die
// leere Wüste), parallel der Rollweg, davor Vorfeld, Terminal, Tower, Hangars und Frachtzentrum. Anbindung: Wüstenstraße
// endet am Tor (-330, -395), eigener Bahnhalt an der vorbeiführenden Strecke mit überdachtem Weg zum Terminal.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import * as M from './models.js';
import { heightAt } from './map.js';
import { TERRA_OFF } from './terra.js';
import { strip } from './gp_kit.js';

const O = TERRA_OFF, Y = 3;
const ASPH = 0x44474c, CONC = 0xb8b4aa, MARK = 0xf2f2ee, YEL = 0xe8c030, GRASS = 0x8aa05a, GLASS = 0x2a3a48, WHITE = 0xe8e6e0, STEEL = 0x8a9098, ROOF = 0x5a6068, SAND = 0xd8c08a;
export const RWY = { x0: -530, x1: -230, z: -512, w: 30 }, TWY = { z: -482, w: 14 };
const APRON = [-410, -472, -270, -440], TERM = [-400, -438, -280, -414];

function lightsAlong(K, x0, x1, z, step, c) { for (let x = x0; x <= x1; x += step) K.box(x, Y + 0.06, z, 0.4, 0.25, 0.4, c, 'e'); }
function hangar(K, x, z, w, d) {
  K.box(x, Y, z, w, 7, d, 0xc8c4b8); for (let k = 0; k < 6; k++) K.box(x, Y + 7 + k * 0.5, z, w + 0.4, 0.52, d * (1 - k / 6.5), ROOF);
  K.box(x, Y + 0.1, z - d / 2 - 0.05, w - 2, 6.4, 0.1, 0x8a8e94); for (let xx = -w / 2 + 2; xx < w / 2 - 1; xx += 3) K.box(x + xx, Y + 0.1, z - d / 2 - 0.1, 0.15, 6.4, 0.1, 0x6a6e74);
}
function tower(K, x, z, h) {
  K.box(x, Y, z, 6, 2, 6, CONC); K.box(x, Y + 2, z, 3.6, h - 6, 3.6, WHITE);
  K.box(x, Y + h - 4, z, 7, 0.6, 7, WHITE); K.box(x, Y + h - 3.4, z, 6.6, 2.6, 6.6, 0x7ab8d0, 'g'); for (const [dx, dz] of [[-3.3, -3.3], [3.3, -3.3], [-3.3, 3.3], [3.3, 3.3]]) K.box(x + dx, Y + h - 3.4, z + dz, 0.3, 2.6, 0.3, ROOF);
  K.box(x, Y + h - 0.8, z, 7.6, 0.6, 7.6, ROOF); K.box(x, Y + h - 0.2, z, 1.2, 2.2, 1.2, STEEL); K.box(x, Y + h + 2, z, 0.4, 0.4, 0.4, 0xff4a3a, 'e');
}
function terminalBig(K) {
  const [x0, z0, x1, z1] = TERM, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  K.box(cx, Y, cz, w, 1.2, d, CONC); K.box(cx, Y + 1.2, cz, w - 1, 9, d - 1, 0xd8d6d0);
  K.box(cx, Y + 1.6, z0 + 0.4, w - 3, 8, 0.2, 0x6a9ab0, 'g'); K.box(cx, Y + 1.6, z1 - 0.4, w - 3, 8, 0.2, 0x6a9ab0, 'g');
  for (let x = x0 + 4; x < x1 - 2; x += 6) for (const z of [z0 + 0.3, z1 - 0.3]) K.box(x, Y + 1.2, z, 0.4, 9, 0.4, WHITE);
  for (let k = 0; k < 5; k++) K.box(cx, Y + 10.2 + k * 0.5, cz, w + 3 - k * 4, 0.5, d + 3 - k * 3, k ? 0xd0ccc4 : WHITE);   // geschwungenes Dach
  K.box(cx, Y + 12.4, cz, w * 0.4, 0.4, 3, 0x9aa0a8);
  // Fluggastbrücken zum Vorfeld
  for (const x of [-385, -355, -325, -295]) { K.box(x, Y + 4, z0 - 8, 2.6, 2.6, 16, 0xc8c8c4); K.box(x, Y, z0 - 14, 0.6, 4, 0.6, STEEL); K.box(x, Y + 4.2, z0 - 15.8, 3.4, 2.8, 2, 0x8a8e94); }
}
export function buildFlughafen(K, L) {
  // Piste
  if (L === 1) { strip(K, RWY.x0 + 50, RWY.z - 9, RWY.x1 - 50, RWY.z + 9, SAND); for (let x = RWY.x0 + 60; x < RWY.x1 - 50; x += 20) K.box(x, Y + 0.08, RWY.z, 8, 0.03, 0.6, MARK); for (const x of [RWY.x0 + 50, RWY.x1 - 50]) for (let dz = -8; dz <= 8; dz += 4) K.box(x, Y + 0.08, RWY.z + dz, 1.2, 0.03, 1.2, MARK); }
  else {
    K.box((RWY.x0 + RWY.x1) / 2, Y - 0.3, RWY.z, RWY.x1 - RWY.x0, 0.4, RWY.w, ASPH);
    for (let x = RWY.x0 + 30; x < RWY.x1 - 30; x += 18) K.box(x, Y + 0.1, RWY.z, 9, 0.03, 0.7, MARK);
    for (const s of [-1, 1]) { K.box((RWY.x0 + RWY.x1) / 2, Y + 0.1, RWY.z + s * (RWY.w / 2 - 1), RWY.x1 - RWY.x0 - 4, 0.03, 0.5, MARK); for (const [x, dir] of [[RWY.x0 + 4, 1], [RWY.x1 - 4, -1]]) for (let k = 0; k < 4; k++) K.box(x + dir * 3, Y + 0.1, RWY.z + s * (3 + k * 2.6), 6, 0.03, 1.2, MARK); }
    for (const [x, t] of [[RWY.x0 + 14, '27'], [RWY.x1 - 14, '09']]) { K.box(x, Y + 0.1, RWY.z, 2.4, 0.03, 4, MARK); }
    if (L >= 5) { lightsAlong(K, RWY.x0 + 2, RWY.x1 - 2, RWY.z - RWY.w / 2 + 0.6, 12, 0xfff2c0); lightsAlong(K, RWY.x0 + 2, RWY.x1 - 2, RWY.z + RWY.w / 2 - 0.6, 12, 0xfff2c0); for (let x = RWY.x1 + 6; x < RWY.x1 + 14; x += 4) K.box(x, Y, RWY.z, 0.5, 1.2, 6, 0xff8a3a, 'e'); }
  }
  // Zufahrt vom Tor, Vorplatz
  strip(K, -336, -412, -324, -395, ASPH);
  if (L <= 1) {
    hangar(K, -480, -462, 22, 16); strip(K, -492, -490, -468, -470, SAND);
    strip(K, -336, -470, -324, -412, SAND);
    { const x = -346, z = -414; K.box(x, Y, z, 8, 3, 6, 0xe8dcc4); K.box(x, Y + 3, z, 8.6, 0.3, 6.6, ROOF); K.box(x, Y + 3.3, z, 2.4, 1.6, 2.4, 0xe8dcc4); K.box(x, Y + 4.9, z, 2.8, 0.2, 2.8, ROOF); K.box(x + 2.6, Y + 3.3, z, 0.12, 4, 0.12, STEEL); K.box(x + 3.1, Y + 6.8, z, 1, 0.5, 0.06, 0xe8573a); }
    return;
  }
  // Stufe 2: Asphalt, kleines Terminal, Tower, Zaun, Parkplatz
  strip(K, -380, -472, -280, -440, CONC);
  strip(K, -337, -497, -323, -472, ASPH);
  if (L < 4) { const cx = -340, cz = -428; K.box(cx, Y, cz, 44, 1, 16, CONC); K.box(cx, Y + 1, cz, 42, 6, 14, 0xd8d6d0); K.box(cx, Y + 1.5, cz - 7.05, 38, 4.4, 0.1, 0x6a9ab0, 'g'); K.box(cx, Y + 7, cz, 44, 0.6, 16, WHITE); K.box(cx, Y + 7.6, cz - 2, 18, 1.6, 6, 0xd8d6d0); }
  tower(K, -268, -430, L >= 4 ? 32 : 16);
  hangar(K, -480, -462, 26, 18);
  strip(K, -506, -472, -454, -452, CONC);
  // Zaun um das Flugfeld
  for (const [x0, z0, x1, z1] of [[-544, -544, -216, -544], [-544, -544, -544, -398], [-216, -544, -216, -398], [-544, -398, -340, -398], [-317, -398, -216, -398]]) {
    const L2 = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L2 / 6), along = Math.abs(x1 - x0) > 1;
    K.box((x0 + x1) / 2, Y + 2.2, (z0 + z1) / 2, along ? L2 : 0.08, 0.08, along ? 0.08 : L2, STEEL);
    for (let k = 0; k <= n; k++) K.box(x0 + (x1 - x0) * k / n, Y, z0 + (z1 - z0) * k / n, 0.15, 2.3, 0.15, STEEL);
    K.box((x0 + x1) / 2, Y + 0.2, (z0 + z1) / 2, along ? L2 : 0.03, 1.9, along ? 0.03 : L2, 0x9aa0a8, 'g');
  }
  // Parkplatz östlich der Zufahrt
  strip(K, -318, -412, -268, -398, ASPH); for (let x = -316; x < -270; x += 3) K.box(x, Y + 0.1, -405, 0.15, 0.03, 9, MARK);
  for (let k = 0; k < 8; k++) K.model(-313 + k * 5.5, -401 - (k % 2) * 7, k % 2 ? 0 : Math.PI, (b) => M.sportsCar(b, [0xc0392b, 0xf2f2ee, 0x2f5fa8, 0x1a1a1a, 0xe8c030][k % 5]), Y + 0.1);
  if (L >= 3) {
    // Rollweg parallel zur Piste mit drei Abrollwegen, großes Vorfeld, zweiter Hangar
    K.box((RWY.x0 + RWY.x1) / 2 + 10, Y - 0.3, TWY.z, RWY.x1 - RWY.x0 - 40, 0.4, TWY.w, ASPH);
    for (const x of [-500, -380, -260]) K.box(x, Y - 0.3, (RWY.z + TWY.z) / 2, TWY.w, 0.4, TWY.z - RWY.z, ASPH);
    K.box((RWY.x0 + RWY.x1) / 2 + 10, Y + 0.12, TWY.z, RWY.x1 - RWY.x0 - 44, 0.02, 0.4, YEL);
    for (const x of [-500, -380, -260]) K.box(x, Y + 0.12, (RWY.z + TWY.z) / 2, 0.4, 0.02, TWY.z - RWY.z, YEL);
    strip(K, APRON[0], APRON[1], APRON[2], APRON[3], CONC);
    for (const x of [-385, -355, -325, -295]) K.box(x, Y + 0.12, -456, 0.4, 0.02, 28, YEL);
    hangar(K, -508, -462, 26, 18);
    // Bahnhalt an der Strecke südlich des Tors, überdachter Weg zum Terminal
    { const pz = -387, px = -302; K.box(px, Y - 0.6, pz, 40, 1.4, 4, CONC); K.box(px, Y + 0.8, pz, 40, 0.1, 0.3, YEL);
      for (let x = px - 16; x <= px + 16; x += 8) K.box(x, Y + 0.8, pz - 1, 0.3, 3, 0.3, STEEL); K.box(px, Y + 3.8, pz - 0.6, 36, 0.3, 3.4, ROOF);
      K.box(px, Y + 0.8, pz - 1.6, 6, 2.4, 0.1, 0x6a9ab0, 'g'); K.box(px, Y + 2.4, pz - 1.75, 3, 0.6, 0.1, 0x2f5fa8);
      for (let z = pz - 3.5; z > -414; z -= 3) { K.box(-320.6, Y, z, 2.8, 0.2, 3.1, CONC); for (const s of [-1.25, 1.25]) K.box(-320.6 + s, Y + 0.2, z, 0.2, 2.6, 0.2, STEEL); K.box(-320.6, Y + 2.8, z, 3.2, 0.2, 3.1, ROOF); } }
  }
  if (L >= 4) {
    terminalBig(K);
    // Parkhaus statt Parkplatz-Erweiterung
    { const x = -250, z = -408; for (let k = 0; k < 4; k++) { K.box(x, Y + k * 3, z, 30, 0.4, 16, CONC); for (const [dx, dz] of [[-14, -7], [14, -7], [-14, 7], [14, 7], [0, -7], [0, 7]]) K.box(x + dx, Y + k * 3, z + dz, 0.6, 3, 0.6, CONC); } K.box(x, Y + 12, z, 30, 0.4, 16, CONC); K.box(x - 13, Y + 12.4, z, 4, 1.2, 4, 0x2f5fa8); }
  }
  if (L >= 5) {
    // Frachtzentrum mit Ladeeinheiten, Flughafenhotel am Tor
    { const x = -250, z = -455; K.box(x, Y, z, 40, 10, 24, 0xc8c4b8); for (let k = 0; k < 4; k++) K.box(x, Y + 10 + k * 0.5, z, 40.4, 0.52, 24 * (1 - k / 5), ROOF); for (let xx = -16; xx <= 16; xx += 8) K.box(x + xx, Y + 0.1, z - 12.05, 6, 7, 0.1, 0x8a8e94); K.box(x, Y + 7.6, z - 12.1, 20, 1.6, 0.1, 0xe8573a);
      for (let k = 0; k < 14; k++) K.box(x - 18 + (k % 7) * 6, Y, z - 18 - Math.floor(k / 7) * 3.4, 2.6, 2, 2.6, [0x8a8e94, 0xc0c4c8, 0x6a6e74][k % 3]); }
    { const x = -420, z = -406, h = 22; K.box(x, Y, z, 22, h, 12, 0xe8dcc4); for (let f = 1; f < 7; f++) for (let xx = -9; xx <= 9; xx += 3) { K.box(x + xx, Y + f * 3, z + 6.02, 1.6, 1.8, 0.1, GLASS, 'g'); K.box(x + xx, Y + f * 3, z - 6.02, 1.6, 1.8, 0.1, GLASS, 'g'); } K.box(x, Y + h, z, 22.6, 0.6, 12.6, ROOF); K.box(x, Y, z + 7.5, 10, 3.2, 3, 0x6a9ab0, 'g'); K.box(x, Y + 3.2, z + 8, 12, 0.3, 4, WHITE); K.box(x, Y + h + 0.6, z, 12, 1.6, 0.3, 0xe8b030); }
  }
}

/** Bewegung: Flugzeuge starten und landen (Stufe 1 Propellermaschine, ab Stufe 2 Frachter, ab Stufe 5 zwei Maschinen) */
export function flughafenDynamic(L, mats, group) {
  const mk = (draw, unit) => { const b = new VB(); b.at(0, 0, 0, 0, unit); draw(b); const g = b.build(mats); group.add(g); return g; };
  const prop = () => mk((b) => { b.box(0, 1.2, 0, 1.4, 1.4, 8, WHITE); b.box(0, 2.0, 0.6, 11, 0.2, 1.6, WHITE); b.box(0, 1.4, -3.8, 4, 0.15, 1, WHITE); b.box(0, 1.6, -3.8, 0.15, 1.8, 1.2, 0xe8573a); b.box(0, 1.5, 4.1, 0.3, 0.3, 0.3, 0x2a2a2a); for (const x of [-0.8, 0.8]) b.box(x, 0, 0.4, 0.2, 1.2, 0.2, 0x2a2a2a); }, 1);
  const cargo = () => mk((b) => M.cargoPlane(b, 0xe8573a));
  const planes = L === 1 ? [{ g: prop(), o: 0 }] : L >= 5 ? [{ g: cargo(), o: 0 }, { g: cargo(), o: 0.5 }] : [{ g: cargo(), o: 0 }];
  const G = (x, z) => [x + O.x, z + O.z];
  const stand = L === 1 ? [-480, -478] : [-355, -458], rw = L === 1 ? [RWY.x0 + 60, RWY.x1 - 60] : [RWY.x0 + 10, RWY.x1 - 10], tz = L >= 3 ? TWY.z : RWY.z;
  // Ablauf (Sekunden): parken, rollen zur Piste (Ostende), Start nach Westen und Steigflug, Pause, Anflug von Osten, Landung, rollen zurück
  const T = 140;
  const pose = (t) => {
    const ex = rw[1], wx = rw[0], [sx, sz] = stand;
    const lerp = (a, b, u) => a + (b - a) * Math.min(1, Math.max(0, u));
    if (t < 20) return [sx, Y, sz, Math.PI];
    if (t < 34) { const u = (t - 20) / 14; return u < 0.4 ? [sx, Y, lerp(sz, tz, u / 0.4), Math.PI] : [lerp(sx, ex, (u - 0.4) / 0.6), Y, tz, Math.PI / 2]; }
    if (t < 38) { const u = (t - 34) / 4; return [ex, Y, lerp(tz, RWY.z, u), Math.PI]; }
    if (t < 52) { const u = (t - 38) / 14, d = u * u, x = lerp(ex, wx, d); const air = Math.max(0, (d - 0.6) / 0.4); return [x, Y + air * air * 14, RWY.z, -Math.PI / 2]; }
    if (t < 64) { const u = (t - 52) / 12; return [lerp(wx, wx - 260, u), Y + 14 + u * 70, RWY.z, -Math.PI / 2]; }
    if (t < 80) return null;
    if (t < 96) { const u = (t - 80) / 16; return [lerp(ex + 320, ex, u), Y + (1 - u) * 60 + 0.5, RWY.z, -Math.PI / 2]; }
    if (t < 106) { const u = (t - 96) / 10, d = 1 - (1 - u) * (1 - u); return [lerp(ex, wx + 80, d), Y, RWY.z, -Math.PI / 2]; }
    if (t < 126) { const u = (t - 106) / 20; return u < 0.15 ? [wx + 80, Y, lerp(RWY.z, tz, u / 0.15), 0] : [lerp(wx + 80, sx, (u - 0.15) / 0.75), Y, tz, Math.PI / 2]; }
    { const u = (t - 126) / 14; return [sx, Y, lerp(tz, sz, u), 0]; }
  };
  return { group, tick(t) {
    for (const P of planes) { const p = pose(((t / T + P.o) % 1) * T); if (!p) { P.g.visible = false; continue; } P.g.visible = true; const [x, y, z, r] = p, [gx, gz] = G(x, z); P.g.position.set(gx, y, gz); P.g.rotation.y = r; }
  } };
}
