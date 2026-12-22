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
import { immoOf, immoById, luxuryBlock, blockHouses, workPhase } from '../sim/immo.js';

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
const ROOF_MODS = ['dach', 'penthouse', 'pool', 'solar'];
/** Ausbau eines gekauften Stadthauses (über das Grundhaus der Stadt gelegt): jeder fertige Umbau ist zu sehen */
function upgradeHouse(b, B, o, y0, brand) {
  const [x0, z0, x1, z1] = B.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, top = y0 + EG + B.floors * OG, roof = top + MS + 0.13;
  // Während des Gerüstabbaus ist der neue Zustand schon zu sehen
  const ph = workPhase(o), done = ph?.phase === 'abbau';
  const mods = new Set([...(o.mods ?? []), ...(done && o.work.kind === 'mod' ? [o.work.to] : [])]), m = (k) => mods.has(k);
  const rw = w - 2 * INS - 0.8, rd = d - 2 * INS - 0.8, use = done && o.work.kind === 'use' ? o.work.to : o.use;
  const roofWork = o.work?.kind === 'mod' && ROOF_MODS.includes(o.work.to);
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
  // Dach
  const pent = m('penthouse');
  if (m('dach')) {
    for (const [xx, zz, ww, dd] of [[cx, cz - rd / 2 + 0.4, rw, 0.8], [cx, cz + rd / 2 - 0.4, rw, 0.8]]) planter(b, xx, roof, zz, ww, dd);
    smallTree(b, cx - rw / 3, roof, cz, 0.9);
    if (!pent) { if (!m('solar')) smallTree(b, cx + rw / 3, roof, cz, 0.9); for (const dx of [-1.5, 1.5]) for (const dz of [-1.2, 1.2]) b.boxM(cx + dx, roof, cz + dz, 0.15, 2.3, 0.15, 0x8a6440); for (let k = 0; k < 4; k++) b.boxM(cx, roof + 2.3, cz - 1.2 + k * 0.8, 3.4, 0.1, 0.12, 0x8a6440); }
    b.boxM(cx, roof + 0.9, cz - rd / 2 + 0.05, rw, 0.06, 0.05, IRON);
  }
  const pw = Math.min(rw * 0.55, 10), pd = Math.min(rd * 0.6, 7), ppx = cx + rw * 0.18;
  if (pent) {   // Aufstockung: gläsernes Penthouse mit Terrasse und Geländer
    b.boxM(ppx, roof, cz, pw, 2.8, pd, 0xbfe0ea, 'g'); b.boxM(ppx, roof + 2.8, cz, pw + 0.6, 0.25, pd + 0.6, 0xe8e4da);
    for (const sx of [-1, 1]) for (const q of [-1, 1]) b.boxM(ppx + sx * pw / 2, roof, cz + q * pd / 2, 0.15, 2.8, 0.15, IRON);
    b.boxM(ppx, roof, cz, pw - 1, 2.6, 0.12, 0xe8e4da);   // Trennwand der zwei Wohnungen
    for (const q of [-1, 1]) { b.boxM(ppx, roof + 0.95, cz + q * (pd / 2 + 0.9), pw + 1.6, 0.06, 0.06, IRON); lounger(b, ppx - pw / 4, roof, cz + q * (pd / 2 + 0.6), true); }
  }
  if (m('pool')) { const qw = Math.min(rw * 0.3, 5); b.boxM(cx - rw * 0.25, roof, cz, qw, 0.4, Math.min(rd * 0.5, 4), 0xf2f2ee); b.boxM(cx - rw * 0.25, roof + 0.05, cz, qw - 0.4, 0.38, Math.min(rd * 0.5, 4) - 0.4, WATER, 'g'); umbrella(b, cx - rw * 0.25 - qw / 2 - 0.8, roof, cz + 1, 0xf2f2ee); }
  if (m('solar')) {   // Solarpaneele: auf dem Penthouse-Dach oder auf dem Hausdach
    const sy = pent ? roof + 3.05 : roof, sx = pent ? ppx : cx + rw * 0.3, sw = pent ? pw - 0.6 : Math.min(rw * 0.3, 5), n = Math.max(1, Math.floor((pent ? pd : rd - 2.4) / 1.5));
    for (let k = 0; k < n; k++) { const zz = cz - (n - 1) * 0.75 + k * 1.5; b.boxM(sx, sy, zz + 0.4, sw, 0.5, 0.1, 0x8a8a8a); b.boxM(sx, sy + 0.25, zz, sw, 0.06, 1.2, 0x1d2f5a, 'g', { tilt: -0.45 }); }
  }
  if (use === 'hotel' || use === 'club') b.boxM(cx, roof + (pent ? 3.1 : 0.1), cz + rd / 2 - 0.6, Math.min(rw - 1, 8), 1.2, 0.2, use === 'club' ? 0xff4fd8 : brand, 'e');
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
    upgradeHouse(b, B, o, y0 < PY - 0.01 ? y0 : PY, brand);
    const P = s.portal;
    if (P?.open && !o.work) {   // Vermietung: Top-Inserat als Banner, Ferienwohnung mit Gästen und Koffern
      const F = face(B.r, B.fronts[0]), yb = (y0 < PY - 0.01 ? y0 : PY);
      if (P.top[id]) { F.box(b, F.len / 2 - 1.6, 0.25, yb + EG + 0.6, 0.12, 4.2, 0.12, 0xdddddd); F.box(b, F.len / 2 - 1.6, 0.6, yb + EG + 1.2, 0.08, 2.6, 1.6, 0x2f6aa8); F.box(b, F.len / 2 - 1.6, 0.66, yb + EG + 2.6, 0.04, 0.5, 1.2, 0xffffff); F.box(b, F.len / 2 - 1.6, 0.66, yb + EG + 1.8, 0.04, 0.3, 1.0, 0xffffff); }
      if (P.ferien[id]) for (let k = 0; k < 2; k++) { const [px, pz] = F.at(1.5 + k * 1.2, 1.6); person(b, px, yb, pz, SHIRT[(k + B.nr) % SHIRT.length]); const [qx, qz] = F.at(1.5 + k * 1.2 + 0.5, 1.9); b.boxM(qx, yb, qz, 0.45, 0.65, 0.3, k ? 0x2f5fa8 : 0xc0392b); b.boxM(qx, yb + 0.65, qz, 0.06, 0.35, 0.06, 0x2a2a2a); }
    }
    if (!lux.has(B.block) && luxuryBlock(s, B.block)) lux.add(B.block);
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
