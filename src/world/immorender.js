// Welt 12 „A New Life“: Darstellung des Immobilienbesitzes auf der Paris-Karte.
//  - Eigenes Viertel (frühere Plantage): Dachfelder werden Dachpools, Dachgärten und Sportplätze, die Betriebsgebäude
//    werden Wohn- und Geschäftshäuser mit Dachterrasse, das Stadtpalais bleibt dein Firmensitz.
//  - Gekaufte Stadthäuser zeigen jeden Umbau: neue Fenster, Balkone, gläserner Aufzug im Hof, Dachterrasse, Penthouse,
//    Dachpool, Lobby mit Vordach, Innenhofgarten, Fassadenlicht, Solardach. Während der Bauzeit: Gerüst mit grünem Netz und Bauarbeitern.
//  - Nutzung: Läden mit Schildern, Restaurant mit Markise und Terrasse, Hotel mit Vordach und Fahnen, Club mit Neon.
//  - Luxusviertel (ganzer Block im Besitz): Innenhof wird Garten mit Brunnen.
import { VB } from './voxel.js';
import { hausmann, P } from './pariscity.js';
import { parisRoofHouse, parisLift, parisBridge } from './parisroof.js';
import { parisBuilding } from './parisfarm.js';
import { PY, PARIS_SITES, PARIS_PLOTS, parisBlocks } from './paris.js';
import { ALL_RECTS } from '../sim/data.js';
import { immoOf, immoById, luxuryBlock, blockHouses, workPhase, IMMO_CX } from '../sim/immo.js';
import { UNIT_TYPES } from '../sim/immoplan.js';

const EG = 4, OG = 3.2, MS = 2.8, INS = MS * Math.sin(0.36);
const GOLD = 0xd8b04a, IRON = 0x1f2428, GREEN = 0x3f7a34, WATER = 0x43b9bd;
const SHIRT = [0xc0392b, 0x2f5fa8, 0xf2f2ee, 0x1a1a1e, 0x3a8a5a, 0xe8c04a, 0x8a5a3a, 0x5a3a8a];
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Fassade: Punkt auf der Straßenseite f, t = Lage entlang, o = Abstand vor der Wand */
function face(r, f) {
  const [x0, z0, x1, z1] = r, along = f === 'n' || f === 's', nx = f === 'e' ? 1 : f === 'w' ? -1 : 0, nz = f === 's' ? 1 : f === 'n' ? -1 : 0;
  const len = along ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const at = (t, o) => [along ? cx + t : (nx > 0 ? x1 : x0) + nx * o, along ? (nz > 0 ? z1 : z0) + nz * o : cz + t];
  const box = (b, t, o, y, w, h, dep, c, m = 'm', opt) => { const [px, pz] = at(t, o); b.boxM(px, y, pz, along ? w : dep, h, along ? dep : w, c, m, opt); };
  const n = Math.max(1, Math.round((len - 1.4) / 3)), step = (len - 1.4) / n;
  const bays = Array.from({ length: n }, (_, k) => -len / 2 + 0.7 + (k + 0.5) * step);
  return { along, nx, nz, len, at, box, bays, step };
}
function person(b, x, y, z, c, sit = false) {
  if (!sit) { b.boxM(x - 0.13, y, z, 0.2, 0.85, 0.24, 0x2a2e3a); b.boxM(x + 0.13, y, z, 0.2, 0.85, 0.24, 0x2a2e3a); }
  const yy = sit ? y + 0.45 : y + 0.85; b.boxM(x, yy, z, 0.5, 0.6, 0.3, c); b.boxM(x, yy + 0.62, z, 0.3, 0.3, 0.3, 0xd8a880);
}
function planter(b, x, y, z, w, d) { b.boxM(x, y, z, w, 0.6, d, 0x8a8478); b.boxM(x, y + 0.6, z, w - 0.2, 0.5, d - 0.2, GREEN); }
function smallTree(b, x, y, z, s = 1) { b.boxM(x, y, z, 0.25 * s, 1.6 * s, 0.25 * s, 0x7a5a3a); b.boxM(x, y + 1.4 * s, z, 1.6 * s, 1.4 * s, 1.6 * s, 0x4f8a3a); }
function lounger(b, x, y, z, along) { b.boxM(x, y, z, along ? 1.8 : 0.7, 0.35, along ? 0.7 : 1.8, 0xf2f2ee); }
function umbrella(b, x, y, z, c) { b.boxM(x, y, z, 0.1, 2.2, 0.1, 0xdddddd); b.boxM(x, y + 2.2, z, 2.2, 0.12, 2.2, c); }

/** Dachfläche eines Feld-Hauses als Freizeitbereich: Pool, Garten oder Sportplatz */
function leisureRoof(b, r, i) {
  const y = r.y + 0.02, x0 = r.x - r.w / 2, z0 = r.z - r.d / 2, kind = i % 3;
  b.boxM(r.x, r.y - 0.1, r.z, r.w, 0.14, r.d, 0xd8cdb6);   // Holz-/Steindeck
  if (kind === 0) {   // Dachpool mit Liegen und Schirmen
    b.boxM(r.x, y, r.z, r.w * 0.6, 0.45, r.d * 0.5, 0xf2f2ee); b.boxM(r.x, y + 0.05, r.z, r.w * 0.6 - 0.6, 0.42, r.d * 0.5 - 0.6, WATER, 'g');
    for (let k = 0; k < 4; k++) lounger(b, x0 + 2 + k * (r.w - 4) / 3, y, z0 + 1.6, false);
    for (let k = 0; k < 2; k++) umbrella(b, x0 + 3 + k * (r.w - 6), y, r.z + r.d / 2 - 2, k ? 0xf2f2ee : 0xa8323a);
    for (let k = 0; k < 3; k++) person(b, x0 + 3 + k * 5, y, r.z + r.d / 2 - 3.5, SHIRT[(i + k) % SHIRT.length], true);
  } else if (kind === 1) {   // Dachgarten: Rasen, Bäume, Pergola, Bänke
    b.boxM(r.x, y, r.z, r.w - 2, 0.12, r.d - 2, 0x6f9a4a);
    for (let k = 0; k < 4; k++) smallTree(b, x0 + 2.5 + k * (r.w - 5) / 3, y, z0 + 2.5 + (k % 2) * (r.d - 5), 1.1);
    for (const dx of [-3, 3]) for (const dz of [-2, 2]) b.boxM(r.x + dx, y, r.z + dz, 0.2, 2.6, 0.2, 0x8a6440);
    for (let k = 0; k < 5; k++) b.boxM(r.x, y + 2.6, r.z - 2 + k, 6.4, 0.12, 0.14, 0x8a6440);
    for (const s of [-1, 1]) { b.boxM(r.x + s * 5, y + 0.45, r.z, 0.5, 0.1, 1.8, 0x3a5a40); b.boxM(r.x + s * 5, y, r.z, 0.4, 0.45, 1.6, 0x2a2a2a); }
    person(b, r.x - 5, y, r.z + 0.5, SHIRT[i % SHIRT.length], true);
  } else {   // Padel-Platz mit Glaswänden
    b.boxM(r.x, y, r.z, r.w - 3, 0.06, r.d - 3, 0x2f6aa8);
    b.boxM(r.x, y + 0.07, r.z, 0.1, 0.02, r.d - 3.2, 0xffffff); b.boxM(r.x, y, r.z, 0.08, 0.9, r.d - 3, 0x2a2a2a);
    for (const [xx, zz, w, d] of [[r.x, z0 + 1.5, r.w - 3, 0.08], [r.x, z0 + r.d - 1.5, r.w - 3, 0.08], [x0 + 1.5, r.z, 0.08, r.d - 3], [x0 + r.w - 1.5, r.z, 0.08, r.d - 3]]) b.boxM(xx, y, zz, w, 2.6, d, 0xcfe6ee, 'g');
    person(b, r.x - 4, y, r.z - 1, SHIRT[(i + 2) % SHIRT.length]); person(b, r.x + 4, y, r.z + 1, SHIRT[(i + 5) % SHIRT.length]);
  }
}

/** Gerüst vor einer Fassade je nach Bauabschnitt */
function scaffold(b, F, y0, top, ph, main, roofWork) {
  const full = top - y0 + 1, H = ph.phase === 'aufbau' ? Math.max(2, Math.ceil(full * ph.p / 0.15 / 2) * 2) : ph.phase === 'abbau' ? Math.max(0, Math.floor(full * (1 - (ph.p - 0.8) / 0.2) / 2) * 2) : full;
  if (H <= 0) return;
  for (let t = -F.len / 2; t <= F.len / 2 + 0.01; t += 2.5) for (const off of [1.0, 2.0]) { const [px, pz] = F.at(t, off); b.boxM(px, y0, pz, 0.08, H, 0.08, 0xb8bcc0); }
  for (let yy = y0 + 2; yy <= y0 + H + 0.01; yy += 2) { F.box(b, 0, 1.5, yy, F.len, 0.08, 1.2, 0xa87a4a); F.box(b, 0, 2.0, yy + 1, F.len, 0.06, 0.06, 0xd8dcd0); }
  if (ph.phase === 'arbeit') {
    F.box(b, 0, 2.1, y0 + 2, F.len, H - 2, 0.04, 0x3a8a5a, 'g');   // grünes Schutznetz
    for (let k = 0; k < 3; k++) {   // Bauarbeiter auf den Gerüstlagen (orange Weste, gelber Helm)
      const wy = y0 + 2.08 + k * 4; if (wy > y0 + H - 1) break;
      const [px, pz] = F.at(-F.len / 3 + k * F.len / 3, 1.5);
      b.boxM(px - 0.13, wy, pz, 0.2, 0.85, 0.24, 0x2f4a7a); b.boxM(px + 0.13, wy, pz, 0.2, 0.85, 0.24, 0x2f4a7a);
      b.boxM(px, wy + 0.85, pz, 0.5, 0.6, 0.3, 0xff7a1a); b.boxM(px, wy + 1.47, pz, 0.3, 0.3, 0.3, 0xd8a880); b.boxM(px, wy + 1.77, pz, 0.36, 0.16, 0.36, 0xf2d23a);
    }
  }
  if (!main) return;
  // Am Boden: Bauschild, Absperrung, Paletten, Container mit Schuttrutsche, Bauaufzug
  const sl = F.len / 2 - 1.2;
  { const [px, pz] = F.at(-sl, 2.6); b.boxM(px, y0, pz, 0.12, 2.2, 0.12, 0x5a5a5a); b.boxM(px, y0 + 1.4, pz, F.along ? 1.8 : 0.06, 1.1, F.along ? 0.06 : 1.8, 0xf2f2ee); b.boxM(px, y0 + 2.2, pz, F.along ? 1.8 : 0.08, 0.25, F.along ? 0.08 : 1.8, 0xff7a1a); }
  for (let k = 0; k < 4; k++) { const [px, pz] = F.at(-F.len / 2 + 2 + k * (F.len - 4) / 3, 2.5); b.boxM(px, y0, pz, 0.5, 0.9, 0.5, k % 2 ? 0xf2f2ee : 0xe8602a); }
  if (ph.phase !== 'abbau') { const [px, pz] = F.at(-sl + 3, 1.2); b.boxM(px, y0, pz, 1.2, 0.2, 1.0, 0x8a6440); b.boxM(px, y0 + 0.2, pz, 1.0, 0.7, 0.9, ph.phase === 'aufbau' ? 0xb8bcc0 : 0xd8cdb6); }
  if (ph.phase === 'arbeit') {
    const [cxp, czp] = F.at(sl - 1, 1.4); b.boxM(cxp, y0, czp, F.along ? 2.4 : 1.6, 1.3, F.along ? 1.6 : 2.4, 0xe0782a);   // Schuttcontainer
    for (let k = 0; k < Math.floor((H - 2) / 1.2); k++) { const [px, pz] = F.at(sl - 1, 1.4); b.boxM(px, y0 + 1.3 + k * 1.2, pz, 0.6, 1.0, 0.6, 0xe8c040); }   // Schuttrutsche
    const [hx, hz] = F.at(0, 2.4); b.boxM(hx, y0, hz, 0.3, H + 1, 0.3, 0xe8c040); b.boxM(hx, y0 + H * 0.5, hz, 1.2, 1.0, 1.2, 0xd8dcd0);   // Bauaufzug
    if (roofWork) { const [px, pz] = F.at(-sl + 3, 2.6); b.boxM(px, y0, pz, 0.8, 0.6, 0.8, 0x5a5e62); }
  }
}

const OPP = { n: 's', s: 'n', e: 'w', w: 'e' };
const ROOF_MODS = ['dach', 'penthouse', 'pool', 'solar', 'wellness', 'dachrest', 'vip', 'maisonette'];
const CARS = [0x1a1a1e, 0xf2f2ee, 0x8a1f2a, 0x2f4a6a, 0x5a5e62, 0x3a5a40];
/** Auto (Länge entlang der Richtung (dx, dz)) */
function car(b, x, y, z, dx, dz, c, long = 4.2) {
  const yaw = Math.atan2(dx, dz), o = { yaw };
  b.boxM(x, y + 0.3, z, 1.8, 0.7, long, c, 'm', o); b.boxM(x - dx * 0.2, y + 1.0, z - dz * 0.2, 1.6, 0.55, long * 0.5, 0x2c3a46, 'g', o);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const ax = sz * long * 0.32, px = x + dx * ax + dz * sx * 0.85, pz = z + dz * ax - dx * sx * 0.85; b.boxM(px, y, pz, 0.3, 0.6, 0.6, 0x1a1a1e, 'm', o); }
}
/** Schräge Platte vor einer Fassade (Pultdach aus Glas): von der Wand (Höhe y1) bis Abstand dep (Höhe y2) */
function leanTo(b, F, y1, y2, dep, len, c, m = 'g') {
  const [px, pz] = F.at(0, dep / 2), yaw = Math.atan2(F.nx, F.nz), sl = Math.hypot(dep, y1 - y2);
  b.boxM(px, (y1 + y2) / 2, pz, len, 0.08, sl, c, m, { tilt: Math.atan2(y1 - y2, dep), yaw });
}
/** Ausbau eines gekauften Stadthauses (über das Grundhaus der Stadt gelegt): jeder fertige Umbau ist zu sehen */
function upgradeHouse(b, B, o, y0, brand) {
  const [x0, z0, x1, z1] = B.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, top = y0 + EG + B.floors * OG, roof = top + MS + 0.13;
  // Während des Gerüstabbaus ist der neue Zustand schon zu sehen
  const ph = workPhase(o), done = ph?.phase === 'abbau';
  const mods = new Set([...(o.mods ?? []), ...(done && o.work.kind === 'mod' ? [o.work.to] : [])]), m = (k) => mods.has(k);
  const plan = done && o.work.kind === 'plan' ? o.work.plan : o.plan;
  const rw = w - 2 * INS - 0.8, rd = d - 2 * INS - 0.8, use = plan ? 'plan' : done && o.work.kind === 'use' ? o.work.to : o.use;
  const roofWork = (o.work?.kind === 'mod' && ROOF_MODS.includes(o.work.to)) || (o.work?.kind === 'cx' && o.work.to === 'halle');
  for (const f of B.fronts) {
    const F = face(B.r, f);
    if (m('fassade')) for (const t of F.bays) {   // neue Fenster mit hellen Simsen, Blumenkästen im 1. Stock
      for (let k = 0; k < B.floors; k++) F.box(b, t, 0.12, y0 + EG + k * OG + 0.75, 1.25, 0.1, 0.22, 0xf2efe6);
      F.box(b, t, 0.35, y0 + EG + 0.35, 1.3, 0.3, 0.5, 0x8a5a3a); F.box(b, t, 0.35, y0 + EG + 0.65, 1.2, 0.25, 0.4, hash(t, B.seed) > 0.5 ? 0xb8322a : 0xe84a8a);
    }
    if (m('balkone')) for (let k = 0; k < B.floors; k++) { const yy = y0 + EG + k * OG + 0.4; F.box(b, 0, 0.5, yy, F.len - 0.8, 0.15, 1.0, P.trim); for (const ry of [0.1, 0.5, 0.88]) F.box(b, 0, 0.98, yy + 0.15 + ry, F.len - 0.8, 0.06, 0.06, IRON); for (const t of F.bays) F.box(b, t + F.step / 2, 0.98, yy + 0.15, 0.06, 0.95, 0.06, IRON); }
    if (m('licht')) { F.box(b, 0, 0.3, top - 0.45, F.len + 0.4, 0.2, 0.2, GOLD); F.box(b, 0, 0.2, y0 + EG - 0.35, F.len + 0.2, 0.12, 0.25, GOLD); for (const t of F.bays) { F.box(b, t, 0.3, y0 + 0.1, 0.3, 0.2, 0.3, 0xfff0c0, 'e'); F.box(b, t, 0.14, y0 + EG + 0.1, 0.12, B.floors * OG - 0.4, 0.04, 0xffe2a0, 'e'); } }
    if (m('lobby') && f === B.fronts[0]) {   // Lobby: Vordach, Messinglampen, Portier
      const canopy = use === 'wohnen' || use === 'gewerbe';
      if (canopy) { F.box(b, 0, 1.25, y0 + 3.15, 3.4, 0.18, 2.5, 0x1a1a1e); for (const sx of [-1.5, 1.5]) F.box(b, sx, 2.4, y0, 0.1, 3.15, 0.1, GOLD); F.box(b, 0, 0.12, y0 + 3.36, 2.4, 0.3, 0.05, GOLD, 'e'); }
      for (const sx of [-1.9, 1.9]) { F.box(b, sx, 0.2, y0 + 2.2, 0.25, 0.45, 0.25, 0xfff0c0, 'e'); }
      F.box(b, 0, 2.2, y0, 1.4, 0.04, 3.4, 0x8a2030);   // roter Teppich
      const [dx, dz] = F.at(2.3, 1.4); person(b, dx, y0, dz, 0x1a1a1e);
    }
    if (m('luxus')) {   // gläserner Erker über alle Obergeschosse, goldene Rahmen
      const ew = Math.min(4.4, F.len * 0.3), eh = B.floors * OG - 0.5, ey = y0 + EG + 0.2;
      F.box(b, 0, 0.75, ey, ew, eh, 1.5, 0xbfe0ea, 'g'); F.box(b, 0, 0.75, ey + eh, ew + 0.3, 0.3, 1.8, GOLD);
      for (const sx of [-ew / 2, ew / 2]) for (const so of [0.05, 1.5]) F.box(b, sx, so, ey, 0.12, eh, 0.12, GOLD);
      for (let k = 1; k < B.floors; k++) F.box(b, 0, 1.5, ey + k * OG - 0.2, ew, 0.12, 0.08, GOLD);
      F.box(b, 0, 0.06, y0 + 0.6, F.len - 1, 3.0, 0.08, 0x3a3e44);   // Naturstein im Erdgeschoss
    }
    if (m('maisonette') && B.floors >= 3) {   // hohe Atelierfenster über die zwei obersten Etagen
      const my = y0 + EG + (B.floors - 2) * OG + 0.35, mh = 2 * OG - 0.6;
      for (const t of F.bays) { F.box(b, t, 0.1, my, 1.9, mh, 0.08, 0x2c3a46, 'w'); for (const r of [0, mh / 3, 2 * mh / 3, mh]) F.box(b, t, 0.16, my + r - 0.04, 1.9, 0.08, 0.06, IRON); for (const q of [-0.95, 0, 0.95]) F.box(b, t + q, 0.16, my, 0.08, mh, 0.06, IRON); }
    }
    if (m('garage') && f === B.fronts[0]) {   // Einfahrt zur Tiefgarage mit Schranke, Schild und einfahrendem Auto
      const t = -F.len / 2 + 2.4;
      F.box(b, t, 0.08, y0, 3.2, 2.7, 0.14, 0x101014); for (let k = 0; k < 6; k++) F.box(b, t - 1.6 + 0.27 + k * 0.53, 0.2, y0 + 2.7, 0.53, 0.25, 0.1, k % 2 ? 0x1a1a1e : 0xe8c040);
      F.box(b, t + 2.1, 0.25, y0 + 2.2, 0.8, 0.8, 0.08, 0x24406a, 'e'); F.box(b, t + 2.1, 0.3, y0 + 2.4, 0.3, 0.45, 0.04, 0xffffff);
      F.box(b, t + 1.4, 1.5, y0, 0.25, 1.0, 0.25, 0xe8c040); F.box(b, t, 1.5, y0 + 0.95, 2.8, 0.1, 0.1, hash(B.seed, 9) > 0.5 ? 0xb8322a : 0xf2f2ee);
      const [ax, az] = F.at(t, 1.8); car(b, ax, y0, az, -F.nx, -F.nz, CARS[B.nr % CARS.length]);
    }
    if (m('suiten') && use === 'hotel' && f === B.fronts[0]) {   // Luxushotel: fünf Sterne, langer Teppich, Kordeln, Limousine
      for (let k = 0; k < 5; k++) F.box(b, -1.2 + k * 0.6, 0.2, y0 + EG + 0.15, 0.35, 0.35, 0.08, GOLD, 'e');
      F.box(b, 0, 2.6, y0, 1.6, 0.04, 4.6, 0x8a2030);
      for (const sx of [-1.1, 1.1]) for (let k = 0; k < 3; k++) { F.box(b, sx, 1.2 + k * 1.4, y0, 0.12, 0.9, 0.12, GOLD); if (k < 2) F.box(b, sx, 1.9 + k * 1.4, y0 + 0.75, 0.05, 0.05, 1.4, 0x8a2030); }
      const [lx, lz] = F.at(-F.len / 2 + 3.5, 5.2); car(b, lx, y0, lz, F.nz, -F.nx, 0x101014, 6.2);
    }
    if (m('vip') && use === 'club' && f === B.fronts[0]) {   // exklusiver Club: Kordel, Türsteher, lange Schlange
      for (let k = 0; k < 4; k++) { F.box(b, 2.8 + k * 1.3, 1.4, y0, 0.12, 0.95, 0.12, GOLD); if (k < 3) F.box(b, 3.45 + k * 1.3, 1.4, y0 + 0.8, 1.3, 0.05, 0.05, 0x8a2030); }
      for (const sx of [-0.9, 0.9]) { const [px, pz] = F.at(sx, 1.3); person(b, px, y0, pz, 0x101014); }
      for (let k = 0; k < 6; k++) { const [px, pz] = F.at(3.2 + k * 1.1, 2.1); person(b, px, y0, pz, SHIRT[(k + 1) % SHIRT.length]); }
    }
    // Nutzung
    if (use === 'gewerbe') { F.box(b, 0, 0.12, y0 + 3.3, F.len - 1, 0.6, 0.15, 0x1f2f4a); for (const t of F.bays) F.box(b, t, 0.22, y0 + 3.45, F.step * 0.6, 0.3, 0.05, 0xe8c04a, 'e'); }
    if (use === 'restaurant' && f === B.fronts[0]) {
      F.box(b, 0, 1.2, y0 + 3.0, F.len - 1, 0.12, 2.4, 0xa8323a, 'm');
      for (let k = 0; k < Math.floor((F.len - 2) / 2.6); k++) { const t = -F.len / 2 + 1.8 + k * 2.6, [px, pz] = F.at(t, 2.6); b.boxM(px, y0, pz, 0.12, 0.72, 0.12, IRON); b.boxM(px, y0 + 0.72, pz, 0.8, 0.05, 0.8, 0xd8d0c0); if (k % 2 === 0) { const [qx, qz] = F.at(t + 0.6, 2.6); person(b, qx, y0, qz, SHIRT[k % SHIRT.length], true); } }
      F.box(b, 0, 0.15, y0 + 3.4, Math.min(8, F.len - 4), 0.7, 0.2, 0x1a1a1e); F.box(b, 0, 0.27, y0 + 3.55, Math.min(6, F.len - 6), 0.4, 0.05, 0xe8c04a, 'e');
    }
    if (use === 'hotel' && f === B.fronts[0]) {
      F.box(b, 0, 1.6, y0 + 3.3, 4.2, 0.2, 3.2, 0x1a1a1e); for (const s of [-1.9, 1.9]) F.box(b, s, 3.1, y0, 0.12, 3.3, 0.12, GOLD);
      F.box(b, F.len / 2 - 1.2, 0.5, y0 + EG + 0.5, 0.6, Math.min(6, B.floors * OG), 0.6, 0x1a1a1e); F.box(b, F.len / 2 - 1.2, 0.82, y0 + EG + 0.8, 0.3, Math.min(5.4, B.floors * OG - 0.6), 0.05, 0xfff0c0, 'e');
      for (const t of [-F.len / 4, 0, F.len / 4]) { F.box(b, t, 0.6, y0 + EG + OG, 0.1, 0.1, 1.2, 0xdddddd); F.box(b, t, 1.2, y0 + EG + OG - 1.6, 0.05, 1.6, 0.9, brand); }
      const [dx, dz] = F.at(2.6, 2.4); person(b, dx, y0, dz, 0x1a1a1e);
    }
    if (use === 'club' && f === B.fronts[0]) {
      F.box(b, 0, 0.1, y0 + 0.2, F.len - 0.6, 3.6, 0.12, 0x1a1a24);
      F.box(b, 0, 0.2, y0 + 3.7, F.len - 1, 0.25, 0.06, 0xff4fd8, 'e'); F.box(b, 0, 0.2, y0 + 4.0, F.len - 2, 0.15, 0.06, 0x3fd8e8, 'e');
      F.box(b, -F.len / 2 + 1.4, 0.3, y0 + EG, 0.5, Math.min(7, B.floors * OG), 0.12, 0xb469ff, 'e');
      for (let k = 0; k < 5; k++) { const [px, pz] = F.at(-1 + k * 1.1, 2.4); person(b, px, y0, pz, SHIRT[(k + 3) % SHIRT.length]); }
      for (const t of [-2, 4]) { const [px, pz] = F.at(t, 1.6); b.boxM(px, y0, pz, 0.15, 0.9, 0.15, GOLD); }
    }
    if (plan) planFacade(b, B, plan, F, f === B.fronts[0], y0, brand);
    // Baustelle in drei Abschnitten: Gerüst wächst Etage für Etage, Bauarbeiten mit Netz, Aufzug und Schuttrutsche,
    // dann wird das Gerüst von oben abgebaut und die neue Fassade kommt zum Vorschein
    if (ph) scaffold(b, F, y0, top, ph, f === B.fronts[0], roofWork);
  }
  // Hofseite: gläserner Aufzug und Innenhofgarten
  const back = [OPP[B.fronts[0]], ...['n', 'e', 's', 'w']].find((f) => !B.fronts.includes(f));
  if (back && m('aufzug')) {
    const F = face(B.r, back), t = F.len / 2 - 2, h = roof + 1.2 - y0;
    F.box(b, t, 0.85, y0, 1.7, h, 1.5, 0xbfe0ea, 'g');
    for (const sx of [-0.85, 0.85]) for (const so of [0.1, 1.6]) F.box(b, t + sx, so, y0, 0.1, h, 0.1, IRON);
    F.box(b, t, 0.85, y0 + h, 1.9, 0.25, 1.7, IRON); F.box(b, t, 0.85, y0 + EG + OG * (B.seed % B.floors), 1.3, 2.2, 1.1, 0xe8d8b0, 'e');
  } else if (m('aufzug')) b.boxM(cx - rw * 0.4, roof, cz, 1.6, 2.4, 1.6, 0xbfe0ea, 'g');
  if (back && m('hof')) {
    const F = face(B.r, back), lw = Math.min(F.len - 2, 10);
    F.box(b, 0, 2.6, y0 + 0.01, lw, 0.1, 4.2, 0x6f9a4a);
    for (const t of [-lw / 3, lw / 3]) { const [px, pz] = F.at(t, 2.8); smallTree(b, px, y0, pz, 1.2); }
    F.box(b, 0, 1.6, y0, 1.8, 0.45, 0.5, 0x6a4a30); const [px, pz] = F.at(0.4, 1.6); person(b, px, y0, pz, SHIRT[B.nr % SHIRT.length], true);
    for (let k = 0; k < 3; k++) F.box(b, -lw / 2 + 1 + k * (lw - 2) / 2, 4.4, y0, 0.8, 0.5, 0.8, 0x9a8a70);
  }
  if (ph?.phase === 'arbeit' && roofWork) {   // Dacharbeiten: kleiner Baukran auf dem Dach
    const kx = cx + rw * 0.3, kz = cz;
    b.boxM(kx, roof, kz, 1.4, 0.4, 1.4, 0xd8b030); b.boxM(kx, roof + 0.4, kz, 0.5, 9, 0.5, 0xe8c040);
    b.boxM(kx - 4, roof + 9.4, kz, 11, 0.5, 0.5, 0xe8c040); b.boxM(kx + 2.2, roof + 8.4, kz, 1.4, 1, 1.2, 0x5a5a5a);
    b.boxM(kx - 7, roof + 4.4, kz, 0.06, 5, 0.06, 0x2a2a2a); b.boxM(kx - 7, roof + 3.6, kz, 1.2, 0.8, 1.2, 0xc8a070);
  }
  // Dach in zwei Zonen: rechts Penthouse / Dachrestaurant / Pergola, links Wellness-Halle / Pool; Solar und VIP, wo Platz ist
  const pent = m('penthouse'), well = m('wellness'), rest = m('dachrest'), vip = m('vip') && use === 'club';
  const pw = Math.min(rw * 0.55, 10), pd = Math.min(rd * 0.6, 7), ppx = cx + rw * 0.18, lx = cx - rw * 0.28, lw = Math.min(rw * 0.34, 7), ld = Math.min(rd * 0.62, 6);
  if (m('dach')) {
    for (const [xx, zz, ww, dd] of [[cx, cz - rd / 2 + 0.4, rw, 0.8], [cx, cz + rd / 2 - 0.4, rw, 0.8]]) planter(b, xx, roof, zz, ww, dd);
    if (!well) smallTree(b, cx - rw / 3, roof, cz, 0.9);
    if (!pent && !rest) { if (!m('solar')) smallTree(b, cx + rw / 3, roof, cz, 0.9); for (const dx of [-1.5, 1.5]) for (const dz of [-1.2, 1.2]) b.boxM(cx + dx, roof, cz + dz, 0.15, 2.3, 0.15, 0x8a6440); for (let k = 0; k < 4; k++) b.boxM(cx, roof + 2.3, cz - 1.2 + k * 0.8, 3.4, 0.1, 0.12, 0x8a6440); }
    b.boxM(cx, roof + 0.9, cz - rd / 2 + 0.05, rw, 0.06, 0.05, IRON);
  }
  if (pent) {   // Aufstockung: gläsernes Penthouse mit Terrasse und Geländer
    b.boxM(ppx, roof, cz, pw, 2.8, pd, 0xbfe0ea, 'g'); b.boxM(ppx, roof + 2.8, cz, pw + 0.6, 0.25, pd + 0.6, 0xe8e4da);
    for (const sx of [-1, 1]) for (const q of [-1, 1]) b.boxM(ppx + sx * pw / 2, roof, cz + q * pd / 2, 0.15, 2.8, 0.15, IRON);
    b.boxM(ppx, roof, cz, pw - 1, 2.6, 0.12, 0xe8e4da);   // Trennwand der zwei Wohnungen
    for (const q of [-1, 1]) { b.boxM(ppx, roof + 0.95, cz + q * (pd / 2 + 0.9), pw + 1.6, 0.06, 0.06, IRON); lounger(b, ppx - pw / 4, roof, cz + q * (pd / 2 + 0.6), true); }
  }
  if (rest) {   // Dachrestaurant: Glaspavillon mit Terrasse, Tischen und Lichterkette (auf dem Penthouse, falls vorhanden)
    const ry = pent ? roof + 3.05 : roof, rw2 = pent ? pw - 0.4 : Math.min(rw * 0.48, 9), rd2 = pent ? pd - 0.4 : Math.min(rd * 0.55, 5.5), gw = rw2 * 0.55;
    b.boxM(ppx + rw2 * 0.2, ry, cz, gw, 2.7, rd2, 0xcfe6ee, 'g'); b.boxM(ppx + rw2 * 0.2, ry + 2.7, cz, gw + 0.5, 0.2, rd2 + 0.5, 0xf2f2ee);
    b.boxM(ppx + rw2 * 0.2, ry + 0.9, cz, gw - 0.8, 0.06, rd2 - 1, 0xfff0c0, 'e');
    for (let k = 0; k < 3; k++) { const tx = ppx - rw2 * 0.35, tz = cz - rd2 / 2 + 0.9 + k * (rd2 - 1.8) / 2; b.boxM(tx, ry, tz, 0.1, 0.72, 0.1, IRON); b.boxM(tx, ry + 0.72, tz, 1.0, 0.06, 1.0, 0xf2f2ee); person(b, tx - 0.8, ry, tz, SHIRT[(k + B.nr) % SHIRT.length], true); }
    for (const q of [-1, 1]) { b.boxM(ppx - rw2 / 2 + 0.1, ry, cz + q * rd2 / 2, 0.08, 2.4, 0.08, IRON); for (let k = 0; k < 6; k++) b.boxM(ppx - rw2 / 2 + 0.3 + k * rw2 * 0.08, ry + 2.3 - (k % 2) * 0.12, cz + q * rd2 / 2, 0.12, 0.12, 0.12, 0xffe08a, 'e'); }
  }
  if (well) {   // Wellness & Fitness: Glashalle mit Laufbändern, Sauna aus Holz, Pool darin
    b.boxM(lx, roof, cz, lw, 3.0, ld, 0xcfe6ee, 'g'); b.boxM(lx, roof + 3.0, cz, lw + 0.4, 0.2, ld + 0.4, 0xe8e4da);
    for (const sx of [-1, 1]) for (const q of [-1, 1]) b.boxM(lx + sx * lw / 2, roof, cz + q * ld / 2, 0.14, 3.0, 0.14, IRON);
    if (m('pool')) { b.boxM(lx, roof, cz + ld * 0.12, lw - 1, 0.35, ld * 0.5, 0xf2f2ee); b.boxM(lx, roof + 0.04, cz + ld * 0.12, lw - 1.4, 0.33, ld * 0.5 - 0.4, WATER, 'g'); }
    for (let k = 0; k < 3; k++) { const tx = lx - lw / 2 + 1 + k * (lw - 2) / 2, tz = cz - ld / 2 + 0.9; b.boxM(tx, roof, tz, 0.7, 0.35, 1.6, 0x1a1a1e); b.boxM(tx, roof, tz - 0.7, 0.6, 1.2, 0.1, 0x3a3e44); if (k !== 1) person(b, tx, roof + 0.35, tz, SHIRT[(k + 4) % SHIRT.length]); }
    b.boxM(lx + lw / 2 - 1.1, roof, cz + ld / 2 - 1.0, 1.8, 2.2, 1.6, 0x9a6a3a); b.boxM(lx + lw / 2 - 1.1, roof + 2.2, cz + ld / 2 - 1.0, 2.0, 0.15, 1.8, 0x6a4a2a);
  } else if (m('pool')) { const qw = Math.min(rw * 0.3, 5); b.boxM(cx - rw * 0.25, roof, cz, qw, 0.4, Math.min(rd * 0.5, 4), 0xf2f2ee); b.boxM(cx - rw * 0.25, roof + 0.05, cz, qw - 0.4, 0.38, Math.min(rd * 0.5, 4) - 0.4, WATER, 'g'); umbrella(b, cx - rw * 0.25 - qw / 2 - 0.8, roof, cz + 1, 0xf2f2ee); }
  const leftFree = !well && !m('pool'), rightFree = !pent && !rest;
  if (m('solar')) {   // Solarpaneele: wo Platz ist (Penthouse-Dach, rechte oder linke Dachhälfte)
    const spot = pent && !rest ? [roof + 3.05, ppx, pw - 0.6, pd] : rightFree ? [roof, cx + rw * 0.3, Math.min(rw * 0.3, 5), rd - 2.4] : leftFree && !vip ? [roof, lx, lw, rd - 2.4] : null;
    if (spot) { const [sy, sx, sw, sd] = spot, n = Math.max(1, Math.floor(sd / 1.5)); for (let k = 0; k < n; k++) { const zz = cz - (n - 1) * 0.75 + k * 1.5; b.boxM(sx, sy, zz + 0.4, sw, 0.5, 0.1, 0x8a8a8a); b.boxM(sx, sy + 0.25, zz, sw, 0.06, 1.2, 0x1d2f5a, 'g', { tilt: -0.45 }); } }
  }
  if (vip) {   // VIP-Lounge auf dem Dach: Deck mit Neonkante, Bar, Sofas, Lichtsäulen
    const [vx, vy, vw] = leftFree ? [lx, roof, lw] : rightFree ? [ppx, roof, Math.min(rw * 0.48, 9)] : [ppx, roof + 3.05, pw - 0.6], vd = Math.min(rd * 0.6, 6);
    b.boxM(vx, vy, cz, vw, 0.2, vd, 0x1a1a24); for (const q of [-1, 1]) b.boxM(vx, vy + 0.2, cz + q * vd / 2, vw, 0.08, 0.08, q > 0 ? 0xff4fd8 : 0x3fd8e8, 'e');
    b.boxM(vx - vw / 2 + 0.8, vy + 0.2, cz, 0.8, 1.1, vd - 1.2, 0x2a2a34); b.boxM(vx - vw / 2 + 0.8, vy + 1.3, cz, 0.9, 0.08, vd - 1.1, 0xd8b04a, 'e');
    for (let k = 0; k < 2; k++) { b.boxM(vx + 0.6 + k * 1.8, vy + 0.2, cz + vd / 2 - 0.9, 1.6, 0.45, 0.8, 0x8a2030); person(b, vx + 0.6 + k * 1.8, vy + 0.2, cz + vd / 2 - 0.9, SHIRT[(k + 2) % SHIRT.length], true); }
    for (const [dx, tl] of [[-vw / 2 + 0.3, -0.18], [vw / 2 - 0.3, 0.18]]) b.boxM(vx + dx, vy + 0.2, cz - vd / 2 + 0.3, 0.3, 22, 0.3, 0xbfe8ff, 'e', { tilt: tl, yaw: Math.PI / 2 });
  }
  if (use === 'hotel' || use === 'club') b.boxM(cx, roof + (pent ? 3.1 : 0.1), cz + rd / 2 - 0.6, Math.min(rw - 1, 8), 1.2, 0.2, use === 'club' ? 0xff4fd8 : brand, 'e');
  if (plan) planRoof(b, B, plan, { cx, cz, rw, rd, roof, pent, rest, ppx, pw, pd, brand, y0 });
}

// ---------- Gemischte Häuser: jede Einheit zeigt ihre Nutzung an ihrem Fassadenabschnitt ----------
const SHOPC = [0x1f4a3a, 0x5a2a2a, 0x1f2f4a, 0x3a2a4a, 0x6a4a2a];
const AWN = [0xa8323a, 0x2f5a3a, 0x24406a, 0xd8a03a, 0x6a2a5a];
/** Abschnitte einer Etage entlang der Fassade: [Einheit, Anfang, Ende] (t-Koordinaten) */
function segments(F, l) {
  const tot = l.u.reduce((a, u) => a + (u.kind === 'mais' ? 2 : u.kind === 'pent' ? 1 : u.n), 0) || 1; let a = -F.len / 2 + 0.4;
  return l.u.map((u) => { const len = (F.len - 0.8) * (u.kind === 'mais' ? 2 : u.kind === 'pent' ? 1 : u.n) / tot, s = [u, a, a + len]; a += len; return s; });
}
function planFacade(b, B, P, F, main, y0, brand) {
  for (const l of P.levels) {
    if (!l.u || l.k === 'pent') continue;
    const fl = l.k === 'eg' ? 0 : +l.k.slice(1), y = l.k === 'eg' ? y0 : y0 + EG + (fl - 1) * OG;
    for (const [u, a, e] of segments(F, l)) {
      const T = UNIT_TYPES[u.t] ?? {}, mid = (a + e) / 2, len = e - a, col = u.c === 2 ? GOLD : null, hs = hash(B.seed, mid);
      if (l.k === 'eg') {
        if (T.shop || u.t === 'restaurant' || u.t === 'buero') {   // Schaufenster, Schild über dem Eingang
          F.box(b, mid, 0.07, y + 0.35, len - 0.5, 2.7, 0.08, 0x3a5468, 'g');
          F.box(b, mid, 0.13, y + 0.3, len - 0.3, 0.12, 0.12, SHOPC[Math.floor(hs * SHOPC.length)]);
          F.box(b, mid, 0.15, y + 3.15, Math.min(len - 0.6, 5), 0.5, 0.14, u.t === 'buero' ? 0x2a3340 : SHOPC[Math.floor(hs * SHOPC.length)]);
          F.box(b, mid, 0.24, y + 3.27, Math.min(len - 1.4, 3.6), 0.26, 0.05, u.t === 'buero' ? 0xdfe6ee : 0xe8c04a, 'e');
        }
        if (T.terrace && main) {   // Café/Restaurant: Markise, Tische mit Stühlen, Gäste
          F.box(b, mid, 1.1, y + 2.9, len - 0.4, 0.12, 2.2, AWN[Math.floor(hs * AWN.length)]);
          const n = Math.max(1, Math.floor((len - 0.6) / 1.8));
          for (let k = 0; k < n; k++) { const tt = a + (k + 0.5) * len / n - 0.3, [px, pz] = F.at(tt, 2.5); b.boxM(px, y, pz, 0.1, 0.72, 0.1, IRON); b.boxM(px, y + 0.72, pz, 0.75, 0.05, 0.75, 0xd8d0c0); if ((k + fl) % 2 === 0) { const [qx, qz] = F.at(tt + 0.55, 2.5); person(b, qx, y, qz, SHIRT[(k + B.nr) % SHIRT.length], true); } }
          if (u.t === 'cafe') { const [ux, uz] = F.at(mid, 3.6); umbrella(b, ux, y, uz, 0xf2f2ee); }
        }
        if (T.hotel && main) {   // Hoteleingang: Vordach, Messingstützen, Portier und ankommende Gäste mit Koffern
          F.box(b, mid, 1.5, y + 3.2, Math.min(len, 4.2), 0.2, 3.0, 0x1a1a1e); for (const sx of [-1.6, 1.6]) F.box(b, mid + sx, 2.9, y, 0.12, 3.2, 0.12, GOLD);
          F.box(b, mid, 0.14, y + 3.45, Math.min(len - 0.6, 3), 0.35, 0.05, 0xfff0c0, 'e');
          const [dx, dz] = F.at(mid + 1.9, 1.6); person(b, dx, y, dz, 0x1a1a1e);
          for (let k = 0; k < 2; k++) { const [gx, gz] = F.at(mid - 1.2 + k * 1.1, 3.6); person(b, gx, y, gz, SHIRT[(k + B.seed) % SHIRT.length]); const [kx, kz] = F.at(mid - 0.8 + k * 1.1, 3.9); b.boxM(kx, y, kz, 0.45, 0.6, 0.25, k ? 0x2f5fa8 : 0x8a2030); }
        }
        if (u.t === 'club') { F.box(b, mid, 0.1, y + 0.2, len - 0.4, 3.4, 0.1, 0x1a1a24); F.box(b, mid, 0.2, y + 3.6, len - 0.6, 0.2, 0.06, 0xff4fd8, 'e'); }
        continue;
      }
      // Obergeschosse: Büros mit blauem Fensterband, Hotel mit Fahnen, Luxus mit Goldrahmen, Ferien mit Blumen
      const wy = y + 0.55;
      if (u.t === 'buero') F.box(b, mid, 0.06, wy - 0.1, len - 0.5, 2.3, 0.05, 0x5a7a9a, 'g');
      if (T.hotel && main && fl === 1) { F.box(b, mid, 0.6, y + OG - 0.2, 0.1, 0.1, 1.2, 0xdddddd); F.box(b, mid, 1.2, y + OG - 1.7, 0.05, 1.5, 0.9, brand); }
      if (u.t === 'ferien') F.box(b, mid, 0.32, wy - 0.15, Math.min(len - 0.6, 1.4), 0.28, 0.36, hs > 0.5 ? 0xd83a3a : 0xe86a9a);
      if (col) { F.box(b, mid, 0.1, wy - 0.25, len - 0.4, 0.14, 0.14, col); F.box(b, mid, 0.1, wy + 2.25, len - 0.4, 0.14, 0.14, col); for (const sx of [a + 0.25, e - 0.25]) F.box(b, sx, 0.1, wy - 0.25, 0.12, 2.6, 0.12, col); }
      else if (u.c === 1) F.box(b, mid, 0.1, wy - 0.22, len - 0.6, 0.1, 0.16, 0xf2efe6);
      if (u.t === 'restaurant' || u.t === 'club') F.box(b, mid, 0.05, wy + 0.2, len - 0.8, 1.6, 0.04, u.t === 'club' ? 0xb469ff : 0xffd890, 'e');
    }
  }
}
/** Dach und Keller nach Plan: Dachbar, sichtbare Tische des Dachrestaurants, Kellerclub-Eingang */
function planRoof(b, B, P, R) {
  const roofL = P.levels.find((l) => l.k === 'dach'), cel = P.levels.find((l) => l.k === 'keller');
  const { cx, cz, rw, rd, roof, pent, rest, ppx, y0 } = R;
  if (roofL?.t === 'bar' || (roofL?.t === 'restaurant' && !rest)) {   // Bar: Theke, Hocker, Lichterkette, Sonnenschirme
    const bx = pent ? cx - rw * 0.25 : ppx, bw = Math.min(rw * 0.42, 8);
    b.boxM(bx, roof, cz - rd / 4, bw, 1.1, 0.7, 0x6a4a30); b.boxM(bx, roof + 1.1, cz - rd / 4, bw + 0.2, 0.08, 0.9, 0xd8b04a);
    for (let k = 0; k < 3; k++) { const ux = bx - bw / 2 + 1 + k * (bw - 2) / 2; umbrella(b, ux, roof, cz + rd / 5, k % 2 ? 0xf2f2ee : 0xa8323a); person(b, ux + 0.6, roof, cz + rd / 5, SHIRT[(k + B.nr) % SHIRT.length], true); }
    for (let k = 0; k < 8; k++) b.boxM(bx - bw / 2 + k * bw / 7, roof + 2.4 - (k % 2) * 0.15, cz, 0.12, 0.12, 0.12, 0xffe08a, 'e');
  }
  if (roofL?.t === 'restaurant' && rest) {   // Dachrestaurant als eigener Betrieb: Terrassentische vor dem Pavillon
    for (let k = 0; k < 3; k++) { const tx = cx - rw * 0.3 + k * 2.2, tz = cz + rd / 2 - 1.5; b.boxM(tx, roof, tz, 0.1, 0.72, 0.1, IRON); b.boxM(tx, roof + 0.72, tz, 0.9, 0.06, 0.9, 0xf2f2ee); umbrella(b, tx, roof, tz, 0xf2f2ee); person(b, tx + 0.7, roof, tz, SHIRT[(k + 3) % SHIRT.length], true); }
  }
  if (cel && cel.t !== 'garage') {   // Kellerclub / Lagerräume: Treppenabgang mit Schild an der Hauptfassade
    const F = face(B.r, B.fronts[0]), t = F.len / 2 - 2;
    F.box(b, t, 0.6, y0, 1.6, 0.1, 1.2, 0x2a2a2a); F.box(b, t, 0.14, y0 + 2.4, 1.8, 0.5, 0.1, cel.t === 'club' ? 0xff4fd8 : 0x24406a, 'e');
  }
}

// ---------- Komplexe aus mehreren Nachbarhäusern ----------
const backOf = (B) => [OPP[B.fronts[0]], 'n', 'e', 's', 'w'].find((f) => !B.fronts.includes(f));
/** Wohnkomplex: durchgehendes Sockelband mit Goldleiste, Torbogen mit Laternen und Fahnen am ersten Haus */
function complexResidence(b, H, yOf, brand) {
  H.forEach(([B], i) => {
    const y0 = yOf(B);
    for (const f of B.fronts) { const F = face(B.r, f); F.box(b, 0, 0.1, y0 + 3.35, F.len + 0.1, 0.55, 0.14, 0x2f4a3a); F.box(b, 0, 0.18, y0 + 3.5, F.len + 0.1, 0.12, 0.06, GOLD, 'e'); }
    if (i) return;
    const F = face(B.r, B.fronts[0]);
    for (const sx of [-2.2, 2.2]) { F.box(b, sx, 0.5, y0, 0.9, 5.0, 0.9, 0xe9dfc8); F.box(b, sx, 0.5, y0 + 5.0, 1.1, 0.3, 1.1, P.trim); F.box(b, sx, 1.1, y0 + 3.0, 0.35, 0.5, 0.35, 0xfff0c0, 'e'); }
    F.box(b, 0, 0.5, y0 + 4.2, 5.4, 1.1, 0.9, 0xe9dfc8); F.box(b, 0, 0.98, y0 + 4.4, 3.2, 0.6, 0.05, 0x2f4a3a); F.box(b, 0, 1.0, y0 + 4.55, 2.6, 0.3, 0.04, GOLD, 'e');
    for (const sx of [-2.2, 2.2]) { F.box(b, sx, 0.6, y0 + 5.3, 0.1, 3.0, 0.1, 0xdddddd); F.box(b, sx, 1.0, y0 + 6.4, 0.05, 1.8, 1.2, brand); }
  });
}
/** Einkaufspassage: gläsernes Vordach entlang aller Straßenfronten, hell erleuchtete Schaufenster, verglaste Galerie zum Hof */
function complexPassage(b, H, yOf, first) {
  for (const [B] of H) {
    const y0 = yOf(B), F = face(B.r, B.fronts[0]);
    leanTo(b, F, y0 + 3.9, y0 + 3.5, 2.4, F.len - 0.4, 0xcfe6ee);
    for (const t of [-F.len / 2 + 0.4, ...F.bays.map((x) => x + F.step / 2).slice(0, -1), F.len / 2 - 0.4]) F.box(b, t, 1.2, y0 + 3.1, 0.08, 0.7, 2.4, IRON);
    for (const t of F.bays) { F.box(b, t, 0.1, y0 + 0.5, F.step * 0.75, 2.5, 0.06, 0xffe8b0, 'e'); F.box(b, t, 0.15, y0 + 2.9, F.step * 0.75, 0.35, 0.05, pickC(t + B.nr), 'm'); }
    for (let k = 0; k < Math.floor(F.len / 4); k++) { const [px, pz] = F.at(-F.len / 2 + 2 + k * 4, 1.6 + (k % 2) * 0.8); person(b, px, y0, pz, SHIRT[(k + B.nr) % SHIRT.length]); b.boxM(px + 0.35, y0 + 0.5, pz, 0.3, 0.4, 0.15, [0xe84a8a, 0xe8c040, 0xf2f2ee][k % 3]); }
    const back = backOf(B); if (back) { const G = face(B.r, back); leanTo(b, G, y0 + 5.4, y0 + 4.5, 4.5, G.len, 0xcfe6ee); G.box(b, 0, 2.25, y0, G.len, 0.06, 4.5, 0xe8e0d0); for (let k = 0; k <= Math.floor(G.len / 3); k++) G.box(b, -G.len / 2 + k * (G.len / Math.max(1, Math.floor(G.len / 3))), 4.4, y0, 0.12, 4.5, 0.12, IRON); for (let k = 0; k < 2; k++) { const [px, pz] = G.at(-2 + k * 4, 2.2); person(b, px, y0, pz, SHIRT[(k + 5) % SHIRT.length]); } }
    if (B.id === first) { F.box(b, 0, 0.3, y0, 3.6, 4.6, 0.25, 0x1a1a1e); F.box(b, 0, 0.45, y0 + 4.0, 3.2, 0.5, 0.06, GOLD, 'e'); for (const sx of [-1.9, 1.9]) F.box(b, sx, 0.4, y0, 0.4, 4.8, 0.4, GOLD); }
  }
}
const pickC = (v) => [0x2f4a3a, 0x5a2a2a, 0x1f2f4a, 0x8a2a4a, 0x6a4a2a][Math.floor(hash(v, 3) * 5)];
/** Veranstaltungshalle: neuer Baukörper über den Häusern mit hohen Bogenfenstern und Tonnendach aus Platten, Vordach mit Glühbirnen */
function complexHall(b, H, yOf, brand) {
  const R = H.map(([B]) => B.r), bb = [Math.min(...R.map((r) => r[0])), Math.min(...R.map((r) => r[1])), Math.max(...R.map((r) => r[2])), Math.max(...R.map((r) => r[3]))];
  const area = R.reduce((a, r) => a + (r[2] - r[0]) * (r[3] - r[1]), 0), straight = area >= 0.85 * (bb[2] - bb[0]) * (bb[3] - bb[1]);
  const y0 = Math.min(...H.map(([B]) => yOf(B))), top = Math.max(...H.map(([B]) => yOf(B) + EG + B.floors * OG)) + MS + 0.3;
  const parts = straight ? [[bb, H[0][0]]] : H.map(([B]) => [B.r, B]);
  for (const [r, B] of parts) {
    // Straßenseiten 1,2 m vorziehen (deckt die Balkone der alten Häuser), Hofseiten bündig
    const fr = new Set(H.flatMap(([X]) => X.fronts)), pd = (f) => (fr.has(f) ? 1.2 : 0.25);
    const x0 = r[0] - pd('w'), z0 = r[1] - pd('n'), x1 = r[2] + pd('e'), z1 = r[3] + pd('s'), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, hh = top - y0;
    b.boxM(cx, y0, cz, w, hh, d, 0xe3d6bb); b.boxM(cx, y0, cz, w + 0.1, 1.0, d + 0.1, P.base); b.boxM(cx, top - 0.6, cz, w + 0.5, 0.6, d + 0.5, P.trim);
    for (const f of ['n', 's', 'e', 'w']) {   // hohe Fenster rundum
      const F = face([x0, z0, x1, z1], f), n = Math.max(1, Math.floor(F.len / 4.5));
      for (let k = 0; k < n; k++) { const t = -F.len / 2 + (k + 0.5) * F.len / n; F.box(b, t, 0.04, y0 + 2.2, 2.0, hh - 4.2, 0.06, 0x2c3a46, 'w'); F.box(b, t, 0.08, y0 + hh - 2.2, 2.4, 0.35, 0.08, P.trim); }
    }
    // Tonnendach quer zur langen Seite: Platten entlang des Bogens, Glasbänder dazwischen
    const alongX = w >= d, L = alongX ? w : d, W = alongX ? d : w, rise = W * 0.42, N = 12;
    for (let i = 0; i < N; i++) {
      const a0 = Math.PI * i / N, a1 = Math.PI * (i + 1) / N, u0 = -W / 2 * Math.cos(a0), u1 = -W / 2 * Math.cos(a1), v0 = rise * Math.sin(a0), v1 = rise * Math.sin(a1);
      const du = u1 - u0, dv = v1 - v0, um = (u0 + u1) / 2, vm = (v0 + v1) / 2, sl = Math.hypot(du, dv) + 0.05;
      const glass = i > 1 && i < N - 2 && i % 2 === 0;
      if (alongX) b.boxM(cx, top + vm, cz + um, L, 0.14, sl, glass ? 0xcfe6ee : 0x7c848a, glass ? 'g' : 'm', { tilt: -Math.atan2(dv, du) });
      else b.boxM(cx + um, top + vm, cz, L, 0.14, sl, glass ? 0xcfe6ee : 0x7c848a, glass ? 'g' : 'm', { tilt: -Math.atan2(dv, du), yaw: Math.PI / 2 });
    }
    for (const e of [-1, 1]) for (let k = 0; k < 8; k++) {   // Giebelfelder aus senkrechten Glasstreifen
      const u = -W / 2 + (k + 0.5) * W / 8, hk = rise * Math.sqrt(Math.max(0, 1 - (2 * u / W) ** 2));
      if (alongX) b.boxM(cx + e * L / 2, top, cz + u, 0.15, hk, W / 8 - 0.1, k % 2 ? 0xcfe6ee : 0xe3d6bb, k % 2 ? 'g' : 'm');
      else b.boxM(cx + u, top, cz + e * L / 2, W / 8 - 0.1, hk, 0.15, k % 2 ? 0xcfe6ee : 0xe3d6bb, k % 2 ? 'g' : 'm');
    }
    if (B !== H[0][0] && !straight) continue;
    // Eingang an der Straße: Vordach mit Glühbirnen, Plakate, Schlange
    const F = face([x0, z0, x1, z1], H[0][0].fronts[0]), mw = Math.min(F.len - 2, 14);
    F.box(b, 0, 1.6, y0 + 4.2, mw, 0.7, 3.2, 0x1a1a1e); F.box(b, 0, 3.2, y0 + 4.3, mw, 0.5, 0.08, 0xffe08a, 'e');
    for (let k = 0; k < Math.floor(mw / 0.8); k++) F.box(b, -mw / 2 + 0.4 + k * 0.8, 3.25, y0 + 4.95, 0.18, 0.18, 0.18, 0xfff0c0, 'e');
    F.box(b, 0, 0.1, y0 + 5.4, Math.min(mw, 9), 1.6, 0.1, brand, 'e');
    for (const t of [-mw / 2 - 1.5, mw / 2 + 1.5]) if (Math.abs(t) < F.len / 2 - 1) F.box(b, t, 0.08, y0 + 1.2, 1.8, 2.6, 0.05, [0xe84a8a, 0x3fd8e8, 0xe8c040][Math.floor(hash(t, B.seed) * 3)]);
    for (let k = 0; k < 10; k++) { const [px, pz] = F.at(-mw / 2 + 1 + k * (mw - 2) / 9, 2.2 + (k % 2) * 0.6); person(b, px, y0, pz, SHIRT[(k + 3) % SHIRT.length]); }
  }
}

/** Baut alles für Welt 12. add(vb) fügt eine fertige Gruppe hinzu, heightAt für Häuser am Hang. */
export function buildImmoWorld(s, add, heightAt, brand = 0xa8323a) {
  // Frühere Plantage: Feld-Häuser mit Freizeit-Dächern, Stege und Aufzüge
  { const b = new VB(); ALL_RECTS.forEach((r, i) => { parisRoofHouse(b, r, 4, i, { all: ALL_RECTS }); leisureRoof(b, r, i); }); add(b); }
  { const b = new VB(); ALL_RECTS.forEach((r, i) => parisLift(b, r, 4, ALL_RECTS, i)); add(b); }
  // Betriebsgebäude → Wohn- und Geschäftshäuser mit Dachterrasse, Stadtpalais als Firmensitz
  { const b = new VB();
    for (const [id, S] of Object.entries(PARIS_SITES)) {
      if (id === 'haus') { parisBuilding(b, 'haus', 3, brand); continue; }
      const [x0, z0, x1, z1] = S.r, top = hausmann(b, x0, z0, x1, z1, S.f, 3, 900 + x0, { shop: true }), ry = top + MS + 0.13, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      planter(b, cx, ry, cz - (z1 - z0) / 2 + INS + 1, x1 - x0 - 2 * INS - 1.5, 0.8); smallTree(b, cx - 3, ry, cz, 0.9); smallTree(b, cx + 3, ry, cz + 1, 0.9);   // Mansarde mit Dachgarten
    }
    for (const [, S] of Object.entries(PARIS_PLOTS)) { const [x0, z0, x1, z1] = S.r; hausmann(b, x0, z0, x1, z1, S.f, 3, 700 + x0, { shop: true }); }
    add(b); }
  // Besitz in der Stadt
  const I = immoOf(s), b = new VB(), lux = new Set();
  for (const [id, o] of Object.entries(I.b)) {
    const B = immoById(id); if (!B) continue;
    const [x0, z0, x1, z1] = B.r, y0 = Math.min(PY, ...[[x0 + 0.5, z0 + 0.5], [x1 - 0.5, z0 + 0.5], [x0 + 0.5, z1 - 0.5], [x1 - 0.5, z1 - 0.5]].map(([px, pz]) => heightAt(px, pz)));
    if (!(o.cx && I.cx?.[o.cx]?.kind === 'halle' && !o.work)) upgradeHouse(b, B, o, y0 < PY - 0.01 ? y0 : PY, brand);   // in der Halle verschwinden die Einzelhäuser
    const P = s.portal;
    if (P?.open && !o.work) {   // Vermietung: Top-Inserat als Banner, Ferienwohnung mit Gästen und Koffern
      const F = face(B.r, B.fronts[0]), yb = (y0 < PY - 0.01 ? y0 : PY);
      if (P.top[id]) { F.box(b, F.len / 2 - 1.6, 0.25, yb + EG + 0.6, 0.12, 4.2, 0.12, 0xdddddd); F.box(b, F.len / 2 - 1.6, 0.6, yb + EG + 1.2, 0.08, 2.6, 1.6, 0x2f6aa8); F.box(b, F.len / 2 - 1.6, 0.66, yb + EG + 2.6, 0.04, 0.5, 1.2, 0xffffff); F.box(b, F.len / 2 - 1.6, 0.66, yb + EG + 1.8, 0.04, 0.3, 1.0, 0xffffff); }
      if (P.ferien[id]) for (let k = 0; k < 2; k++) { const [px, pz] = F.at(1.5 + k * 1.2, 1.6); person(b, px, yb, pz, SHIRT[(k + B.nr) % SHIRT.length]); const [qx, qz] = F.at(1.5 + k * 1.2 + 0.5, 1.9); b.boxM(qx, yb, qz, 0.45, 0.65, 0.3, k ? 0x2f5fa8 : 0xc0392b); b.boxM(qx, yb + 0.65, qz, 0.06, 0.35, 0.06, 0x2a2a2a); }
    }
    if (!lux.has(B.block) && luxuryBlock(s, B.block)) lux.add(B.block);
  }
  // Zusammengelegte Häuser: Wohnkomplex, Einkaufspassage, Veranstaltungshalle
  for (const C of Object.values(I.cx ?? {})) {
    const H = C.ids.map((k) => [immoById(k), I.b[k]]).filter(([B, o]) => B && o);
    if (H.length < 2 || H.some(([, o]) => o.work?.kind === 'cx' && workPhase(o).phase !== 'abbau')) continue;
    const yOf = (B) => { const [x0, z0, x1, z1] = B.r, y = Math.min(PY, ...[[x0 + 0.5, z0 + 0.5], [x1 - 0.5, z0 + 0.5], [x0 + 0.5, z1 - 0.5], [x1 - 0.5, z1 - 0.5]].map(([px, pz]) => heightAt(px, pz))); return y < PY - 0.01 ? y : PY; };
    if (C.kind === 'komplex') complexResidence(b, H, yOf, brand);
    else if (C.kind === 'passage') complexPassage(b, H, yOf, C.ids[0]);
    else complexHall(b, H, yOf, brand);
  }
  // Luxusviertel: Innenhof als Garten mit Brunnen
  const blocks = parisBlocks();
  for (const k of lux) {
    const [x0, z0, x1, z1] = blocks[k].r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, iw = x1 - x0 - 28, id = z1 - z0 - 28; if (iw < 8 || id < 8) continue;
    const busy = [...ALL_RECTS.map((r) => [r.x - r.w / 2 - 2, r.z - r.d / 2 - 2, r.x + r.w / 2 + 2, r.z + r.d / 2 + 2]), ...Object.values(PARIS_PLOTS).map((p) => p.r)];
    if (busy.some((q) => q[0] < cx + iw / 2 && q[2] > cx - iw / 2 && q[1] < cz + id / 2 && q[3] > cz - id / 2)) continue;   // Innenhof mit anderen Häusern: kein Garten
    b.boxM(cx, PY, cz, iw, 0.1, id, 0x6f9a4a);
    b.boxM(cx, PY, cz, 5, 0.6, 5, 0xd8cdb6); b.boxM(cx, PY + 0.6, cz, 4.4, 0.08, 4.4, WATER, 'g'); b.boxM(cx, PY, cz, 0.6, 1.8, 0.6, 0xd8cdb6);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) smallTree(b, cx + dx * iw * 0.32, PY, cz + dz * id * 0.32, 1.3);
    void blockHouses;
  }
  if (!b.empty) add(b);
}
