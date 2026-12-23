// Die Plantage des Spielers: wird bei jedem Ausbau neu gebaut. Pflanzen sind Instanzen und wachsen live.

import * as THREE from '../../vendor/three.module.min.js';
import { VB, disposeGroup, setShift } from './voxel.js';
import * as M from './models.js';
import { buildResidenz } from './residenz.js';
import { buildMilestones, buildMilestones20 } from './milestones.js';
import { buildClubModel, buildClubLot } from './club.js';
import { buildMarina } from './marina.js';
import { buildFleetStatic, buildFleetBoats } from './fleet.js';
import { buildPortStatic, buildPortDynamic } from './port.js';
import { buildRiverStatic, buildRiverDynamic, RIVERPORT } from './riverport.js';
import { buildRailStatic, buildRailDynamic } from './railyard.js';
import { buildTruckStatic, buildTruckDynamic } from './truckyard.js';
import { exoShape } from './exotics.js';
import { buildGardenStatic, buildGardenDynamic } from './sammler.js';
import { buildVZStatic, buildVZDynamic } from './vz.js';
import { buildHalleStatic } from './parishalle.js';
import { riverDock, jungleFleet } from './plotriver.js';
import { buildHaciendaStatic, buildHaciendaRoad, buildHaciendaDynamic } from './hacienda.js';
import { buildCanopyStatic, buildCanopyDynamic } from './canopy.js';
import { buildGPStatic, buildGPDynamic, buildGPWild } from './terragp.js';
import { GP_ORDER, GP_THAI } from '../sim/data.js';
import { urbanBuilding, patioItem, tree, cityPlus, cityMilestones } from './urbanbase.js';
import { thaiBuilding, thaiPlot, thaiFarmPlot } from './thaibase.js';
import { cityPlot } from './plotcity.js';
import { parisPlot } from './parisplot.js';
import { buildImmoWorld } from './immorender.js';
import { isImmo, workPhase } from '../sim/immo.js';
import { roofHouse, renoLevel, stairs as roofStairs, bridge as roofBridge, neighbours, saleBanner } from './barrio.js';
import { parisRoofHouse, parisLift, parisBridge } from './parisroof.js';
import { parisBuilding, parisSpot, PARIS_BUILDINGS } from './parisfarm.js';
import { buildConcert, buildConcertLot } from './concert.js';
import { buildSprinklers, buildHarvesters, hashDisplay, brandSign } from './agri.js';
import { FIELD_RECTS, FARM, C, heightAt, inRegion, rnd, waterAt, HALF, TILE, THEME, PORT, CANOPY, VZSITE, roadAt, channelAt, PADS } from './map.js';
import { FIELD_SLOTS, strainOf, ALL_RECTS, fieldRects, LAND, LAND_ORDER, GREENHOUSE, PLOTS, PLOT_TYPES, RES, RES_COLORS, PORT_LEVELS, BRAND_COLORS, portLevels, HAC, RAIL } from '../sim/data.js';

const Y = 2.0;
// Standorte für Markenschilder, Hasch-Paletten und den Maschinen-Parkplatz
const BRAND_AT = { lager: { x: -46, z: -12.5, r: 0 }, presse: { x: -52.5, z: 4.2, r: Math.PI }, versand: { x: -34, z: 4.2, r: Math.PI }, hash: { x: -65, z: 5.5 } };
// Erntehof hinter der Villa: Maschinen-Parkplatz und Koka-Trockenplatz
const PARK = { x: -77, y: 2.0, z: -50.5, rot: 0 };
const DRY = { x: -88, z: -50.8 };            // Höhe des Hofs (eingeebnet)
// Gebäude-Grundpositionen (so sind die Modelle gezeichnet). Der Hof ist doppelt so breit geworden:
// MOVE setzt jedes Gebäude samt Ausbauten und Extras auf seinen Bauplatz an der Hauptstraße.
const BASE = {
  haus: { x: -46, z: -36 }, lager: { x: -48, z: -10 }, trockner: { x: -47, z: 14 }, werkstatt: { x: -38, z: 28 },
  unterkunft: { x: -38, z: -50 }, bewaesserung: { x: -60, z: -50 }, presse: { x: -38, z: 12 }, versand: { x: -57, z: 30 }, labor: { x: -60, z: -17 },
  brunnen: { x: -111, z: -70 }, solar: { x: -100, z: -82 }, fuhrpark: { x: -22, z: -44 }, piste: { x: -222, z: -50 },
};
export const MOVE = {
  haus: { x: -39.2, z: 11.5 }, lager: { x: -5, z: -12 }, trockner: { x: -22.5, z: 0 }, werkstatt: { x: -51.5, z: -12.5 },
  unterkunft: { x: 1, z: 0 }, bewaesserung: { x: -4, z: 0 }, presse: { x: -21, z: 1 }, versand: { x: 15, z: -12.5 }, labor: { x: 25.5, z: -13 },
};
/** Tatsächliche Gebäude-Mitten (für Figuren, Kamera, Partikel) */
export const SPOTS = Object.fromEntries(Object.entries(BASE).map(([k, p]) => [k, { x: p.x + (MOVE[k]?.x ?? 0), z: p.z + (MOVE[k]?.z ?? 0) }]));
/** Versandhaus Stufe 10–15: Hochregallager, Roboter, LKW-Hof, Fracht, zweiter Turm, Leuchtturm (Weltkoordinaten) */
function versandBig(b, p, Y, top, L, acc) {
  const rx = p.x - 2, rz = p.z + 6.6, rh = 11.5;               // Hochregallager hinter der Halle
  b.boxM(rx, Y, rz, 12, rh, 4.6, 0xb8bcc4); b.boxM(rx, Y + rh, rz, 12.4, 0.35, 5, 0x5a6270);
  for (let k = 0; k < 4; k++) b.boxM(rx, Y + 1.6 + k * 2.6, rz, 12.1, 0.22, 4.7, 0x8a919c);
  for (const sx of [-1, 1]) for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {     // Kisten in den Regalen, seitlich sichtbar
    b.boxM(rx + sx * 6.08, Y + 0.4 + r * 2.6, rz - 1 + c * 2, 0.12, 1.1, 1.6, (r + c) % 3 ? 0xc8a070 : acc);
  }
  for (let k = 0; k < 5; k++) b.boxM(rx - 4.8 + k * 2.4, Y + 0.9, rz - 2.36, 1.8, rh - 2, 0.08, 0x3a4a5a, 'w');
  b.boxM(rx, Y + rh - 1.6, rz - 2.36, 8, 1.1, 0.12, acc, 'e');
  if (L >= 11) {                                               // Roboter-Packstraße auf dem Dach + Förderbrücke
    b.boxM(rx + 1, top - 1.6, p.z + 3.1, 1.2, 1, 2.4, 0x4a525e); b.boxM(rx + 1, top - 0.7, p.z + 3.1, 1.2, 0.1, 2.4, 0x2a2a2a);
    for (const [x, a] of [[rx - 3.5, 0.6], [rx + 0.5, -0.5], [rx + 4, 0.4]]) {
      const yy = Y + rh + 0.35; b.boxM(x, yy, rz, 1.1, 0.5, 1.1, 0x3a3a3a); b.boxM(x, yy + 0.5, rz, 0.5, 1.8, 0.5, 0xf08a20, 'm', { tilt: a });
      b.boxM(x, yy + 2.1, rz + a * 1.2, 0.45, 0.45, 1.6, 0xf08a20); b.boxM(x, yy + 1.9, rz + a * 1.2 + 0.8, 0.6, 0.35, 0.3, 0x2a2a2a, 'c');
    }
    b.boxM(rx, Y + rh + 0.35, rz + 1.5, 10, 0.3, 0.9, 0x2a2a2a); for (let k = 0; k < 5; k++) b.boxM(rx - 4 + k * 2, Y + rh + 0.65, rz + 1.5, 0.8, 0.5, 0.6, 0xc8a070);
  }
  if (L >= 12) {                                               // LKW-Hof mit Ladetoren an der Ostseite
    b.boxM(p.x + 7.6, Y + 0.02, p.z - 0.3, 6.2, 0.08, 7.6, 0x4a4d52);
    for (let k = 0; k < 3; k++) b.boxM(p.x + 7.6, Y + 0.1, p.z - 3.6 + k * 3.3, 5.8, 0.02, 0.15, 0xe8e2d0);
    for (const z of [p.z - 1.9, p.z + 1.4]) { b.boxM(p.x + 4.4, Y, z, 0.2, 2.6, 2.2, 0x2a2f3a); b.boxM(p.x + 4.45, Y + 2.6, z, 0.25, 0.3, 2.6, acc); }
    b.at(p.x + 8.2, Y, p.z - 0.2, Math.PI); M.truck(b, acc, 0xe8e8e8);
  }
  if (L >= 13) {                                               // Frachtflieger-Vertrag: Container, Funkmast, Windsack
    const cx = p.x - 10.5, cz = p.z + 6;
    [[0, 0, 0xd8382a], [0, 1, 0x2f7fa8], [2.6, 0, 0x3a9a5a], [2.6, 1, acc], [5.2, 0, 0xe8b040]].forEach(([dz, l, c]) => { b.boxM(cx, Y + l * 2.5, cz - 2.6 + dz, 2.3, 2.4, 2.4, c); b.boxM(cx + 1.16, Y + l * 2.5 + 0.3, cz - 2.6 + dz, 0.04, 1.8, 2.0, M.darker(c)); });
  }
  if (L >= 14) {                                               // Flache Versandhalle mit Drohnen-Landeplatz auf dem Dach
    const tx = p.x + 9, tz = p.z + 7.2;
    b.boxM(tx, Y, tz, 6.4, 6, 5.6, 0xe8e4dc); for (let k = 0; k < 3; k++) b.boxM(tx - 2 + k * 2, Y + 3.6, tz - 2.82, 1.4, 1.2, 0.08, 0x3a4a5a, 'w'); b.boxM(tx, Y, tz - 2.84, 3, 3, 0.08, 0x5a5f68, 'c');
    b.boxM(tx, Y + 6, tz, 6.8, 0.3, 6, 0x2a2f3a); b.boxM(tx, Y + 6.32, tz, 4.2, 0.04, 0.4, 0xffffff); b.boxM(tx, Y + 6.32, tz, 0.4, 0.04, 4.2, 0xffffff);
    b.boxM((rx + 6 + tx - 3.2) / 2, Y + 4.4, (rz + tz) / 2, tx - 3.2 - rx - 6, 1.2, 1.4, 0x9aa0aa);
  }
  if (L >= 15) {                                               // Fracht-Hub: überdachte Ladezone vor dem Regallager
    b.boxM(rx, Y + 4.6, rz + 5, 12, 0.3, 4, 0x5a5f68, 'c'); for (const dx of [-5.6, 0, 5.6]) b.boxM(rx + dx, Y, rz + 6.8, 0.3, 4.6, 0.3, 0x8a8e92, 'c');
  }
}
/** Hauptstraße vom Tor nach Westen bis zu den Feldern */
export const MAIN_ROAD = { x0: -103, x1: -30, z0: -8, z1: 0 };
const sh = (k) => setShift(MOVE[k]?.x ?? 0, MOVE[k]?.z ?? 0);

/** Anwesen: alle eigenen Flächen (Hof, Land, Residenz, Grundstücke). connected = hängt über gemeinsame Kanten am Hof. */
const touches = (a, b) => (Math.abs(a.x1 - b.x0) < 0.6 || Math.abs(b.x1 - a.x0) < 0.6) && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 1
  || (Math.abs(a.z1 - b.z0) < 0.6 || Math.abs(b.z1 - a.z0) < 0.6) && Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1;
export function estateLayout(s) {
  const regs = [{ ...LAND.hof.region, id: 'hof' }, ...(s.land ?? []).map((k) => ({ ...LAND[k].region, id: k }))];
  if (s.res?.owned) regs.push({ x0: RES.x0, z0: RES.z0, x1: RES.x1, z1: RES.z1, id: 'res' });
  for (const [id, o] of Object.entries(s.plots ?? {})) if (o) { const P = PLOTS[id]; regs.push({ x0: P.x - P.w / 2, z0: P.z - P.d / 2, x1: P.x + P.w / 2, z1: P.z + P.d / 2, id: `plot:${id}`, plot: id }); }
  // Nahe beieinander liegende eigene Flächen (Lücke bis 10 m) mit einem Zwischenstück verbinden: eine gemeinsame
  // Außenmauer statt zweier Mauern mit Gasse. Nicht über Straßen, Wasser, Bäche oder fremde Bauplätze hinweg.
  const own = regs.slice(), blocked = (r) => {
    for (let x = r.x0 + 0.5; x < r.x1; x += 1.5) for (let z = r.z0 + 0.5; z < r.z1; z += 1.5) if (roadAt(x, z) || waterAt(x, z) || channelAt(x, z, 0.5)) return true;
    return Object.entries(PADS).some(([k, p]) => !own.some((o) => o.plot && k === `plot_${o.plot}`) && Math.min(p.x1, r.x1) - Math.max(p.x0, r.x0) > 0.3 && Math.min(p.z1, r.z1) - Math.max(p.z0, r.z0) > 0.3);
  };
  for (let i = 0; i < own.length; i++) for (let j = i + 1; j < own.length; j++) {
    const a = own[i], b = own[j], ox0 = Math.max(a.x0, b.x0), ox1 = Math.min(a.x1, b.x1), oz0 = Math.max(a.z0, b.z0), oz1 = Math.min(a.z1, b.z1);
    let c = null;
    if (ox1 - ox0 > 6) { const g0 = Math.min(a.z1, b.z1), g1 = Math.max(a.z0, b.z0); if (g1 - g0 > 0.6 && g1 - g0 <= 10) c = { x0: ox0, x1: ox1, z0: g0, z1: g1 }; }
    else if (oz1 - oz0 > 6) { const g0 = Math.min(a.x1, b.x1), g1 = Math.max(a.x0, b.x0); if (g1 - g0 > 0.6 && g1 - g0 <= 10) c = { x0: g0, x1: g1, z0: oz0, z1: oz1 }; }
    if (c && !blocked(c)) regs.push({ ...c, id: `link:${a.id}:${b.id}`, link: true });
  }
  const conn = new Set(['hof']); let grew = true;
  while (grew) { grew = false; for (const r of regs) if (!conn.has(r.id) && regs.some((o) => conn.has(o.id) && touches(r, o))) { conn.add(r.id); grew = true; } }
  return { regs, connected: conn };
}

export function createFarm(mats, root) {
  if (THEME === 'paris') for (const id of PARIS_BUILDINGS) Object.assign(SPOTS[id] ??= {}, parisSpot(id));   // Saint-Valéry: Betriebsgebäude sind Stadthäuser
  const group = new THREE.Group(); root.add(group);
  let built = null, sig = '', clubDyn = null, sprDyn = null, harvDyn = null, fleetDyn = null, portDyn = null, canopyDyn = null, canopyPrev = null, canopyAnim = null, hacDyn = null, gardenDyn = null, vzDyn = null, gpDyn = [];
  const pickables = [];

  // ---------- Pflanzen: Körper + Blüten + Härchen als Instanzen ----------
  // Graustufen – die Farbe kommt pro Sorte als Instanzfarbe dazu
  const pb = new VB(); pb.at(0, 0, 0, 0, 1);
  pb.box(0, 0, 0, 0.18, 0.5, 0.18, 0x9a9a8a);
  pb.box(0, 0.25, 0, 0.9, 0.35, 0.9, 0xb8b8b8); pb.box(0, 0.55, 0, 0.7, 0.35, 0.7, 0xd8d8d8); pb.box(0, 0.85, 0, 0.45, 0.35, 0.45, 0xf0f0f0);
  pb.box(0, 1.15, 0, 0.22, 0.25, 0.22, 0xffffff);
  // Blätter mit Fingern an den Seiten (gefächert)
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; pb.box(Math.sin(a) * 0.5, 0.5, Math.cos(a) * 0.5, 0.3, 0.05, 0.42, 0xc8c8c8, 'm', { tilt: 0.35, yaw: a }); }
  const plantGeo = pb.geometry();
  const bb = new VB(); bb.at(0, 0, 0, 0, 1);
  bb.box(0, 1.0, 0, 0.32, 0.55, 0.32, 0xffffff); bb.box(0, 1.5, 0, 0.2, 0.18, 0.2, 0xf4f4f4);
  bb.box(0, 0.68, 0, 0.8, 0.24, 0.16, 0xf0f0f0); bb.box(0, 0.62, 0, 0.16, 0.24, 0.8, 0xf0f0f0);
  const budGeo = bb.geometry();
  const hb = new VB(); hb.at(0, 0, 0, 0, 1);
  for (const [x, y, z] of [[0.17, 1.25, 0.05], [-0.06, 1.32, -0.17], [0.32, 0.82, 0.08], [0.1, 1.55, 0.02]]) hb.box(x, y, z, 0.07, 0.07, 0.07, 0xff8a3a);
  const hairGeo = hb.geometry();
  // Koka-Strauch: runder, dichter Busch mit kleinen ovalen Blättern, rote Beeren als eigene Instanzen
  const kb = new VB(); kb.at(0, 0, 0, 0, 1);
  kb.box(0, 0, 0, 0.12, 0.35, 0.12, 0x8a7a6a); kb.box(0.12, 0.1, 0.05, 0.08, 0.3, 0.08, 0x8a7a6a, 'm', { tilt: 0.4, yaw: 1.2 }); kb.box(-0.1, 0.1, -0.05, 0.08, 0.3, 0.08, 0x8a7a6a, 'm', { tilt: 0.4, yaw: -2 });
  for (const [x, y, z, w, h, d, c] of [[0, 0.22, 0, 0.95, 0.3, 0.9, 0xa8a8a8], [0, 0.45, 0, 1.1, 0.35, 1.05, 0xc0c0c0], [0.12, 0.75, -0.08, 0.85, 0.3, 0.8, 0xd8d8d8], [-0.18, 0.72, 0.14, 0.62, 0.3, 0.6, 0xcccccc], [0.02, 0.98, 0.02, 0.5, 0.2, 0.5, 0xf0f0f0]]) kb.box(x, y, z, w, h, d, c);
  for (let k = 0; k < 9; k++) { const a = k * 1.4 + (k % 2) * 0.3, rr = 0.5 + (k % 3) * 0.05, y = 0.3 + (k % 5) * 0.16; kb.box(Math.sin(a) * rr, y, Math.cos(a) * rr, 0.2, 0.04, 0.34, k % 2 ? 0xf4f4f4 : 0xd8d8d8, 'm', { tilt: 0.55, yaw: a }); }
  for (let k = 0; k < 4; k++) { const a = k * 1.57; kb.box(Math.sin(a) * 0.22, 1.12, Math.cos(a) * 0.22, 0.16, 0.04, 0.26, 0xffffff, 'm', { tilt: -0.35, yaw: a }); }
  const kokaGeo = kb.geometry();
  // Fern-Versionen (wenige Quader) – springen ein, wenn weit herausgezoomt ist
  const lo = (fn) => { const v = new VB(); v.at(0, 0, 0, 0, 1); fn(v); return v.geometry(); };
  const plantLo = lo((v) => { v.box(0, 0, 0, 0.18, 0.5, 0.18, 0x9a9a8a); v.box(0, 0.25, 0, 0.9, 0.35, 0.9, 0xb8b8b8); v.box(0, 0.55, 0, 0.7, 0.35, 0.7, 0xd8d8d8); v.box(0, 0.85, 0, 0.45, 0.45, 0.45, 0xf0f0f0); });
  const budLo = lo((v) => { v.box(0, 1.0, 0, 0.34, 0.62, 0.34, 0xffffff); });
  const kokaLo = lo((v) => { v.box(0, 0, 0, 0.12, 0.3, 0.12, 0x8a7a6a); v.box(0, 0.22, 0, 1, 0.5, 0.95, 0xb8b8b8); v.box(0, 0.7, 0, 0.8, 0.4, 0.78, 0xd8d8d8); v.box(0, 1.05, 0, 0.45, 0.2, 0.45, 0xf0f0f0); });
  const berryLo = lo((v) => { for (const [x, y, z] of [[0.45, 0.5, 0], [-0.4, 0.7, 0.2], [0.1, 0.9, -0.42], [-0.1, 0.4, 0.46]]) v.box(x, y, z, 0.16, 0.16, 0.16, 0xffffff); });
  const kbb = new VB(); kbb.at(0, 0, 0, 0, 1);
  for (let k = 0; k < 10; k++) { const a = k * 2.399, y = 0.38 + (k % 5) * 0.15, rr = 0.5 + 0.12 * Math.sin(y * 3) - (y > 0.9 ? 0.2 : 0); kbb.box(Math.sin(a) * rr, y, Math.cos(a) * rr, 0.15, 0.15, 0.15, 0xffffff); }
  const kokaBerryGeo = kbb.geometry();
  // Natürliche Sorten (neue Mischkessel-Sorten): Laubstockwerke mit Fächerblättern, Blütenformen dicht / lang / luftig / rund
  // Blattformen: normal, schmal (lange dünne Finger), breit (kurze breite Finger), gezackt (Zacken an den Fingern)
  const natGeoOf = (shape) => {
    const nb = new VB(); nb.at(0, 0, 0, 0, 1);
    nb.box(0, 0, 0, 0.14, 0.6, 0.14, 0x9a9a8a);
    const bw = shape === 'schmal' ? 0.045 : shape === 'breit' ? 0.12 : 0.07, bl = shape === 'schmal' ? 1.15 : shape === 'breit' ? 0.85 : 1, fingers = shape === 'schmal' ? [[0, 1], [0.24, 0.8], [-0.24, 0.8], [0.46, 0.55], [-0.46, 0.55]] : [[0, 1], [0.3, 0.7], [-0.3, 0.7]];
    for (let t = 0; t < 4; t++) { const u = t / 4, y = 0.16 + u * 0.92, r = (1 - u * 0.78) * 0.85, th = 0.26;
      nb.box(0, y, 0, r * 0.82, th * 0.9, r * 0.82, t % 2 ? 0xb4b4b4 : 0xd0d0d0, 'm', { yaw: t % 2 ? 0.785 : 0 });
      for (let k = 0; k < 5; k++) { const a = k * 1.2566 + t * 0.5; for (const [d, l0] of fingers) { const l = l0 * bl; nb.box(Math.sin(a + d) * r * 0.42 * l, y + th * 0.15, Math.cos(a + d) * r * 0.42 * l, bw, 0.04, r * 0.62 * l, (k + t) % 2 ? 0xc4c4c4 : 0xe4e4e4, 'm', { tilt: 0.45, yaw: a + d });
        if (shape === 'gezackt' && d === 0) for (const q of [-1, 1]) nb.box(Math.sin(a + q * 0.22) * r * 0.36, y + th * 0.18, Math.cos(a + q * 0.22) * r * 0.36, 0.05, 0.04, r * 0.18, 0xd4d4d4, 'm', { tilt: 0.45, yaw: a + q * 0.9 }); } } }
    return nb.geometry();
  };
  const natGeo = natGeoOf('normal'), natGeos = { normal: natGeo, schmal: natGeoOf('schmal'), breit: natGeoOf('breit'), gezackt: natGeoOf('gezackt') };
  const budShapeGeo = {
    lang: lo((v) => { for (let i = 0; i < 7; i++) { const w = 0.27 - i * 0.016, o = (i % 2 ? 0.05 : -0.05); v.box(o, 0.68 + i * 0.12, -o, w, 0.13, w, i % 2 ? 0xf0f0f0 : 0xffffff); } }),
    luftig: lo((v) => { for (let i = 0; i < 6; i++) { const a = i * 1.05; v.box(Math.sin(a) * 0.24, 0.72 + (i % 3) * 0.17, Math.cos(a) * 0.24, 0.14, 0.16, 0.14, 0xf0f0f0); } v.box(0, 1.05, 0, 0.16, 0.32, 0.16, 0xffffff); }),
    rund: lo((v) => { v.box(0, 0.95, 0, 0.3, 0.36, 0.3, 0xffffff); v.box(0, 1.02, 0, 0.38, 0.2, 0.24, 0xf0f0f0); v.box(0, 1.02, 0, 0.24, 0.2, 0.38, 0xf0f0f0); v.box(0, 1.3, 0, 0.16, 0.12, 0.16, 0xf4f4f4); }),
  };
  const plantMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const budMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 });
  const hairMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const plantsPerField = [], offset = [];
  let total = 0;
  for (const r of ALL_RECTS) {
    const pts = [];
    for (let z = r.z - r.d / 2 + 1.2; z < r.z + r.d / 2 - 0.6; z += 1.7) for (let x = r.x - r.w / 2 + 1; x < r.x + r.w / 2 - 0.5; x += 1.3) pts.push([x + ((z * 7) % 1) * 0.2, z, (x - (r.x - r.w / 2)) / r.w, (z - (r.z - r.d / 2)) / r.d]);
    plantsPerField.push(pts); offset.push(total); total += pts.length;
  }
  const mk = (geo, mat, shadow) => { const m = new THREE.InstancedMesh(geo, mat, total); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; group.add(m); return m; };
  const plants = mk(plantGeo, plantMat, true), buds = mk(budGeo, budMat, true), hairs = mk(hairGeo, hairMat, false);
  const natPs = Object.fromEntries(Object.entries(natGeos).map(([k, g]) => [k, mk(g, plantMat, true)])), natP = natPs.normal, natB = { lang: mk(budShapeGeo.lang, budMat, true), luftig: mk(budShapeGeo.luftig, budMat, true), rund: mk(budShapeGeo.rund, budMat, true) };
  const NAT_LIST = [...Object.values(natPs), ...Object.values(natB)];
  const kokas = mk(kokaGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.02 }), true), berries = mk(kokaBerryGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), false);
  // Exoten aus dem Mischkessel: eigene Zusatzformen über den Blüten
  const xb = (fn) => { const v = new VB(); v.at(0, 0, 0, 0, 1); fn(v); return v.geometry(); };
  const kristallGeo = xb((v) => { for (let i = 0; i < 9; i++) { const a = i * 2.39, rr = 0.16 + (i % 3) * 0.06, y = 0.85 + (i % 4) * 0.17; v.box(Math.sin(a) * rr, y, Math.cos(a) * rr, 0.07, 0.34 + (i % 3) * 0.1, 0.07, 0xffffff, 'm', { tilt: 0.5 + (i % 2) * 0.3, yaw: a }); } v.box(0, 1.55, 0, 0.09, 0.42, 0.09, 0xffffff); });
  const RAINBOW = [0xff3b3b, 0xff8a2a, 0xffe03a, 0x46d46e, 0x3fc8f0, 0x4a6aff, 0xb469ff];
  const regenGeo = xb((v) => { RAINBOW.forEach((c, i) => { const y = 0.72 + i * 0.13, w = 0.4 - i * 0.035; v.box(0, y, 0, w, 0.13, w, c); v.box(w * 0.75, y - 0.05, 0, w * 0.45, 0.12, w * 0.45, c); v.box(-w * 0.75, y - 0.02, 0, w * 0.45, 0.12, w * 0.45, c); }); });
  const dracheGeo = xb((v) => { for (let i = 0; i < 16; i++) { const a = i * 2.39, y = 0.85 + (i % 5) * 0.15, rr = 0.17 - (y - 0.85) * 0.12; v.box(Math.sin(a) * rr, y, Math.cos(a) * rr, 0.05, 0.05, 0.2, i % 2 ? 0x5ad04a : 0x8ae85a, 'm', { tilt: -0.5, yaw: a }); } });
  const neonGeo = xb((v) => { v.box(0, 0.95, 0, 0.44, 0.7, 0.44, 0xffffff); v.box(0, 1.6, 0, 0.3, 0.26, 0.3, 0xffffff); v.box(0, 0.64, 0, 0.95, 0.3, 0.24, 0xffffff); v.box(0, 0.6, 0, 0.24, 0.3, 0.95, 0xffffff); });
  // Goldregen: Blüte aus Metall-Gold, Diamant-Spitzen leuchten
  const goldGeo = xb((v) => { v.box(0, 0.92, 0, 0.42, 0.7, 0.42, 0xd89a1a); v.box(0, 1.2, 0, 0.36, 0.42, 0.36, 0xf0b828); v.box(0, 1.55, 0, 0.27, 0.24, 0.27, 0xffd84a); v.box(0, 1.62, 0, 0.18, 0.18, 0.18, 0xfff0a0); for (const [x, z] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) { v.box(x, 0.62, z, 0.22, 0.3, 0.22, 0xc88a14); v.box(x, 0.86, z, 0.14, 0.08, 0.14, 0xffe27a); } for (let i = 0; i < 8; i++) { const a = i * 0.785; v.box(Math.sin(a) * 0.23, 0.95 + (i % 4) * 0.14, Math.cos(a) * 0.23, 0.07, 0.05, 0.07, 0xfff4b0); } });
  const diaGeo = xb((v) => { v.box(0, 1.8, 0, 0.07, 0.1, 0.07, 0xf0faff, 'm', { yaw: 0.785 }); v.box(0, 1.9, 0, 0.035, 0.05, 0.035, 0xffffff); for (const [x, z] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) v.box(x, 0.94, z, 0.045, 0.06, 0.045, 0xd8f0ff, 'm', { yaw: 0.785 }); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4; v.box(Math.sin(a) * 0.24, 1.15 + (i % 3) * 0.14, Math.cos(a) * 0.24, 0.03, 0.03, 0.03, i % 2 ? 0xffffff : 0xfff0a0); } });
  const goldMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.7, envMap: mats.c.envMap ?? null, envMapIntensity: 1.3, emissive: 0x3a2600, emissiveIntensity: 0.4 });
  const diaMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const neonMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const exo = (m, part) => xb((v) => exoShape(v, m, 1, 1, part));
  const herzMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), phoenixMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const ringMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const sparkMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, toneMapped: false });
  const EXO = {
    herz: mk(exo('herz'), herzMat, false),
    galaxie: mk(exo('galaxie', 'body'), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: 0x1a0830, emissiveIntensity: 0.6 }), true),
    galaxie_r: mk(exo('galaxie', 'glow'), ringMat, false),
    diamantkrone: mk(exo('diamantkrone', 'body'), new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.8, roughness: 0.05, metalness: 0.5, envMap: mats.c.envMap ?? null, envMapIntensity: 1.5, emissive: 0x8ac8ff, emissiveIntensity: 0.3 }), false),
    diamantkrone_s: mk(exo('diamantkrone', 'glow'), sparkMat, false),
    phoenix: mk(exo('phoenix'), phoenixMat, false),
    kristall: mk(kristallGeo, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.78, roughness: 0.05, metalness: 0.2, emissive: 0x4ab8ff, emissiveIntensity: 0.55 }), false),
    regenbogen: mk(regenGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), true),
    drache: mk(dracheGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), false),
    neonpuls: mk(neonGeo, neonMat, false),
    goldregen: mk(goldGeo, goldMat, true),
    goldregen_d: mk(diaGeo, diaMat, false),
  };
  const goldTips = []; let goldAcc = 0;   // Spitzen der Goldregen-Pflanzen je Feld (für die fallenden Tropfen)
  let lodFar = false;
  /** Detailstufe der Pflanzen je nach Kameraabstand */
  function setLod(far) {
    if (far === lodFar) return; lodFar = far;
    plants.geometry = far ? plantLo : plantGeo; buds.geometry = far ? budLo : budGeo; for (const [k, m] of Object.entries(natPs)) m.geometry = far ? plantLo : natGeos[k]; for (const [k, m] of Object.entries(natB)) m.geometry = far ? budLo : budShapeGeo[k]; kokas.geometry = far ? kokaLo : kokaGeo; berries.geometry = far ? berryLo : kokaBerryGeo;
    hairs.material.visible = !far;
    for (const m of ALLM) m.castShadow = !far && SHADOW.has(m);   // aus der Höhe werfen Pflanzen keine Schatten (sieht man kaum, kostet viel)
  }
  plants.name = 'plants'; buds.name = 'buds'; hairs.name = 'hairs'; kokas.name = 'kokas'; berries.name = 'berries'; for (const [k, m] of Object.entries(EXO)) m.name = 'exo-' + k;
  const EXO_LIST = Object.entries(EXO), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const tmp = new THREE.Object3D(), tint = new THREE.Color(), tint2 = new THREE.Color(), tint3 = new THREE.Color(), bodyM = new THREE.Matrix4(), budM = new THREE.Matrix4(), hairM = new THREE.Matrix4();
  const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  // Glitzernder Frost auf reifen Blüten
  const NF = 700, fpos = new Float32Array(NF * 3);
  const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(fpos, 3));
  const frost = new THREE.Points(fgeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.11, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
  frost.frustumCulled = false; group.add(frost);

  const GH_TOP = [99, 2.5, 2.9, 4.0, 99, 99, 99, 99, 99];   // freie Höhe unter dem Dach je Gewächshaus-Stufe
  const anims = [];         // laufende Ernte-Wellen je Feld
  let lastS = null;
  /** Ein Feld zeichnen. ov = Ernte-Animation (zeigt die alte, reife Pflanze, bis die Welle sie erreicht). */
  // Feld-Index ↔ Rechteck (die Reihenfolge der Felder hängt davon ab, welches Land zuerst gekauft wurde)
  let rmapKey = '', rToField = new Map(), fToR = [], fieldKey = '';
  // Jedes Modell bekommt nur Plätze für die Felder, die es wirklich braucht (vorher zeichnete jedes Modell alle Pflanzen, unsichtbar skaliert)
  const ALLM = [plants, buds, hairs, kokas, berries, ...NAT_LIST, ...EXO_LIST.map(([, m]) => m)], MID = new Map(ALLM.map((m, i) => [m, i])), EXO_KEY = new Map(EXO_LIST.map(([k, m]) => [m, k.split('_')[0]]));
  const SHADOW = new Set(ALLM.filter((m) => m.castShadow));
  for (const m of ALLM) { m.count = 0; m.setColorAt(0, tint.setRGB(1, 1, 1)); }
  const slots = ALL_RECTS.map(() => new Map());
  const meshesOf = (look, out) => {
    if (look.crop === 'koka') { out.add(kokas); out.add(berries); return out; }
    out.add(look.nat ? natPs[look.leaf] ?? natP : plants); out.add(look.nat ? natB[look.budShape] ?? buds : buds); out.add(hairs);
    if (look.mutation) for (const [key, m] of EXO_LIST) if (key.split('_')[0] === look.mutation) out.add(m);
    return out;
  };
  /** Gibt true zurück, wenn sich die Platzverteilung geändert hat (dann müssen alle Felder neu gezeichnet werden) */
  function maps(s) {
    const lk = `${(s.land ?? []).join(',')}|${s.fields.length}`;
    if (lk !== fieldKey) { fieldKey = lk; const fr = fieldRects(s); rToField = new Map(fr.map((r, i) => [r.key, i])); fToR = fr.map((r) => ALL_RECTS.findIndex((a) => a.key === r.key)); }
    const sets = s.fields.map((f, fi) => { const ri = fToR[fi], set = meshesOf(strainOf(f.strain), new Set()); if (ri >= 0 && anims[ri]) meshesOf(strainOf(anims[ri].strain), set); return set; });
    const key = lk + '|' + sets.map((set) => [...set].map((m) => MID.get(m)).join('.')).join(',');
    if (key === rmapKey) return false;
    rmapKey = key;
    const cnt = new Map(ALLM.map((m) => [m, 0]));
    for (const sl of slots) sl.clear();
    sets.forEach((set, fi) => { const ri = fToR[fi]; if (ri < 0) return; for (const m of set) { slots[ri].set(m, cnt.get(m)); cnt.set(m, cnt.get(m) + plantsPerField[ri].length); } });
    for (const m of ALLM) m.count = cnt.get(m);
    return true;
  }
  const riOf = (s, f) => { maps(s); return fToR[f]; };
  function drawField(s, ri, time, ov) {
    const fi = rToField.get(ALL_RECTS[ri].key), f = fi ?? 1e9, Y = ALL_RECTS[ri].y;
    const owned = f < s.fields.length;
    goldTips[ri] = null;
    const sl = slots[ri];
    if (!owned || !sl.size) return;
    const pts = plantsPerField[ri], tipsHere = (goldTips[ri] = []);
    for (let i = 0; i < pts.length; i++) {
      const v = ((i * 2654435761) >>> 0) % 1000 / 1000;
      let stage = owned ? s.fields[f].stage : 0, look = strainOf(owned ? s.fields[f].strain : 'beldia'), pop = 1;
      if (ov) {
        const reach = ov.t / ov.dur * 1.15 - (pts[i][2] * 0.82 + pts[i][3] * 0.18);
        if (reach < 0) { stage = 1; look = strainOf(ov.strain); }
        else if (reach < 0.07) { stage = 1; look = strainOf(ov.strain); pop = 1 + Math.sin(reach / 0.07 * Math.PI) * 0.25 - reach / 0.07; if (!ov.popped[i]) { ov.popped[i] = 1; spawnPlantBurst(pts[i][0], pts[i][1], look, i % 3 === 0, Y); } }
      }
      const g = owned ? (0.12 + Math.min(1, stage * 1.05) * (1.15 + v * 0.45)) * Math.max(0, pop) : 0;
      const w = (0.55 + g * 0.55) * look.w, show = owned && g > 0.01;
      // Im Gewächshaus: Pflanze bleibt unter dem Dach (Pflanzenmodell ist ~1,7 Einheiten hoch)
      const ghL = owned ? s.fields[f].gh ?? 0 : 0, sy = ghL ? Math.min(g * look.h, GH_TOP[ghL] / 1.7) : g * look.h;
      const lift = ghL >= 8 ? 1.3 + Math.min(2, Math.floor(pts[i][3] * 3)) * 0.9 : ghL >= 6 ? 0.3 + Math.min(2, Math.floor(pts[i][3] * 3)) * 0.75 : ghL >= 5 ? 0.3 : 0;
      tmp.position.set(pts[i][0], Y + lift, pts[i][1]);
      tmp.rotation.set(0, v * 6, Math.sin(time * 1.4 + pts[i][0] * 0.4) * 0.05 * g);
      // Natürliche Sorten: eigener Körper, Wuchsform über die Skalierung, Blütenform als eigene Instanz
      const nat = look.nat && look.crop !== 'koka', FW = [1.14, 1, 0.8, 1.32, 0.72], FH = [0.86, 1, 1.16, 0.76, 1.3], fw = nat ? FW[look.form ?? 1] ?? 1 : 1, fh = nat ? FH[look.form ?? 1] ?? 1 : 1;
      tmp.scale.set(show ? w * fw : 0.001, show ? sy * fh : 0.001, show ? w * fw : 0.001);
      tmp.updateMatrix(); const koka = look.crop === 'koka', pm = koka ? kokas : nat ? natPs[look.leaf] ?? natP : plants; bodyM.copy(tmp.matrix);
      const bloom = show ? smooth(0.45, 0.95, stage) : 0;
      tmp.scale.set(bloom > 0.02 ? w * fw * (0.38 + bloom * 0.62) : 0.001, show ? sy * fh : 0.001, bloom > 0.02 ? w * fw * (0.38 + bloom * 0.62) : 0.001);
      tmp.updateMatrix();
      const bm = koka ? berries : nat ? natB[look.budShape] ?? buds : buds;
      budM.copy(tmp.matrix);
      if (look.mutation === 'goldregen' && bloom > 0.5 && i % 2 === 0) tipsHere.push(pts[i][0], Y + lift + sy * 1.5, pts[i][1]);
      if (bloom < 0.55) tmp.scale.set(0.001, 0.001, 0.001);
      tmp.updateMatrix(); hairM.copy(tmp.matrix);
      // Farbe: Blätter färben sich zur Ernte hin (z. B. lila), Blüten in Sortenfarbe
      const j = 0.9 + v * 0.2, late = look.late ? smooth(0.6, 0.97, stage) : 0, yel = smooth(0.85, 1, stage) * 0.12;
      const c = look.tint, L = look.late ?? c;
      tint.setRGB((c[0] + (L[0] - c[0]) * late) * j + yel * 0.5, (c[1] + (L[1] - c[1]) * late) * j + yel * 0.3, (c[2] + (L[2] - c[2]) * late) * j).convertSRGBToLinear();
      const b = look.bud, bj = 0.92 + v * 0.16;
      tint2.setRGB(Math.min(1, b[0] * bj), Math.min(1, b[1] * bj), Math.min(1, b[2] * bj)).convertSRGBToLinear();
      // Koka: Strauch statt Hanf (eigene Modelle für Busch und Beeren)
      if (koka) {
        tmp.position.set(pts[i][0], Y + lift, pts[i][1]); tmp.rotation.set(0, v * 6, Math.sin(time * 1.1 + pts[i][0] * 0.4) * 0.03 * g);
        const kw = show ? (0.6 + g * 0.5) * look.w : 0.001, kh = show ? Math.min(sy, 1.9) * 1.05 + 0.05 : 0.001;
        tmp.scale.set(kw, kh, kw); tmp.updateMatrix(); bodyM.copy(tmp.matrix);
        tmp.scale.set(bloom > 0.05 ? kw : 0.001, bloom > 0.05 ? kh : 0.001, bloom > 0.05 ? kw : 0.001); tmp.updateMatrix(); budM.copy(tmp.matrix);
        tint2.setRGB(look.bud[0] * (0.4 + bloom * 0.6), look.bud[1] * (0.4 + bloom * 0.6) + (1 - bloom) * 0.3, look.bud[2] * (0.4 + bloom * 0.6)).convertSRGBToLinear();
      }
      // In die eigenen Plätze schreiben: das passende Modell zeigt die Pflanze, die anderen Plätze dieses Felds bleiben leer
      for (const [m, o] of sl) {
        const k = o + i;
        if (m === pm) { m.setMatrixAt(k, bodyM); m.setColorAt(k, tint); }
        else if (m === bm) { m.setMatrixAt(k, budM); m.setColorAt(k, tint2); }
        else if (m === hairs) m.setMatrixAt(k, koka ? ZERO : hairM);
        else if (EXO_KEY.has(m)) {
          m.setMatrixAt(k, EXO_KEY.get(m) === look.mutation && bloom > 0.25 && !koka ? budM : ZERO);
          if (m === EXO.neonpuls && look.mutation === 'neonpuls') m.setColorAt(k, tint3.setRGB(look.bud[0], look.bud[1], look.bud[2]));
          if (m === EXO.kristall && look.mutation === 'kristall') m.setColorAt(k, tint3.setRGB(0.85, 0.95, 1));
        } else m.setMatrixAt(k, ZERO);
      }
    }
  }
  function flush() {
    for (const m of [plants, buds, hairs, kokas, berries, ...Object.values(EXO), ...NAT_LIST]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  let plotPlants = null;
  /** Außenfarm-Pflanzen: Stadium folgt der Uhr (0 direkt nach der Lieferung um 16 Uhr, reif kurz davor) */
  function updatePlotPlants(s, time) {
    const P = plotPlants; if (!P) return;
    const stage = ((s.hour - 16 + 24) % 24 + 0.5) / 24, key = `${s.hour}|${Math.floor(time * 2)}`;
    if (key === P.key) return; P.key = key;
    for (const [x, y, z, sid, gh, i] of P.pts) {
      const look = strainOf(sid), v = ((i * 2654435761) >>> 0) % 1000 / 1000;
      const g = (0.12 + Math.min(1, stage * 1.05) * (1.15 + v * 0.45)), w = (0.55 + g * 0.55) * look.w, sy = gh ? Math.min(g * look.h, 2.3 / 1.7) : g * look.h;
      tmp.position.set(x, y, z); tmp.rotation.set(0, v * 6, Math.sin(time * 1.4 + x * 0.4) * 0.05 * g);
      tmp.scale.set(w, sy, w); tmp.updateMatrix(); P.p.setMatrixAt(i, tmp.matrix);
      const bloom = smooth(0.45, 0.95, stage);
      tmp.scale.set(bloom > 0.02 ? w * (0.38 + bloom * 0.62) : 0.001, sy, bloom > 0.02 ? w * (0.38 + bloom * 0.62) : 0.001); tmp.updateMatrix(); P.b.setMatrixAt(i, tmp.matrix);
      if (bloom < 0.55) tmp.scale.set(0.001, 0.001, 0.001); tmp.updateMatrix(); P.h.setMatrixAt(i, tmp.matrix);
      const j = 0.9 + v * 0.2, c = look.tint, L2 = look.late ?? c, late = look.late ? smooth(0.6, 0.97, stage) : 0;
      tint.setRGB((c[0] + (L2[0] - c[0]) * late) * j, (c[1] + (L2[1] - c[1]) * late) * j, (c[2] + (L2[2] - c[2]) * late) * j).convertSRGBToLinear(); P.p.setColorAt(i, tint);
      const bb = look.bud; tint.setRGB(bb[0] * j, bb[1] * j, bb[2] * j).convertSRGBToLinear(); P.b.setColorAt(i, tint); P.h.setColorAt(i, tint.setRGB(1, 0.55, 0.25));
    }
    for (const m of [P.p, P.b, P.h]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  let rr = 0;
  /** parts > 1: pro Aufruf nur jedes n-te Feld neu zeichnen (verteilt die Arbeit, sonst Ruckler alle 0,25 s) */
  function updatePlants(s, time = 0, parts = 1) {
    lastS = s;
    // Nur Zusatzformen zeichnen, die gerade gebraucht werden (spart sonst Millionen leere Dreiecke)
    { const used = new Set(), koka = s.fields.some((f) => strainOf(f.strain).crop === 'koka'), hanf = s.fields.some((f) => strainOf(f.strain).crop !== 'koka');
      for (const f of s.fields) { const m = strainOf(f.strain).mutation; if (m) used.add(m); }
      kokas.visible = berries.visible = koka; plants.visible = buds.visible = hairs.visible = hanf || !s.fields.length;
      for (const [key, m] of EXO_LIST) m.visible = used.has(key.split('_')[0]); }
    updatePlotPlants(s, time);
    const full = maps(s) || parts <= 1; rr = (rr + 1) % Math.max(1, parts);
    for (let ri = 0; ri < ALL_RECTS.length; ri++) if (!anims[ri] && (full || ri % parts === rr)) drawField(s, ri, time);
    flush();
    // Frost: zufällige Funkelpunkte über reifen Blüten
    let n = 0;
    for (let f = 0; f < s.fields.length && n < NF; f++) {
      const st = s.fields[f].stage, look = strainOf(s.fields[f].strain);
      if (st < 0.75) continue;
      const ri = riOf(s, f), pts = plantsPerField[ri], Y = ALL_RECTS[ri].y, want = Math.floor(pts.length * look.frost * 0.35 * smooth(0.75, 1, st));
      for (let q = 0; q < want && n < NF; q++) {
        const p = pts[Math.floor(Math.random() * pts.length)], h = (0.12 + Math.min(1, st) * 1.4) * look.h;
        fpos[n * 3] = p[0] + (Math.random() - 0.5) * 0.4; fpos[n * 3 + 1] = Y + h * (0.75 + Math.random() * 0.4); fpos[n * 3 + 2] = p[1] + (Math.random() - 0.5) * 0.4; n++;
      }
    }
    fgeo.setDrawRange(0, n); fgeo.attributes.position.needsUpdate = true;
  }

  // ---------- Partikel: Blätter, fliegende Blüten, Funken ----------
  const NP = 1400;
  const pgeo = new THREE.BoxGeometry(1, 1, 1);
  const parts = new THREE.InstancedMesh(pgeo, new THREE.MeshStandardMaterial({ roughness: 0.7 }), NP);
  parts.frustumCulled = false; parts.castShadow = false; group.add(parts);
  const P = Array.from({ length: NP }, () => ({ life: 0 }));
  let pi = 0;
  const pc = new THREE.Color();
  for (let k = 0; k < NP; k++) { tmp.position.set(0, -50, 0); tmp.scale.setScalar(0.001); tmp.updateMatrix(); parts.setMatrixAt(k, tmp.matrix); parts.setColorAt(k, pc.set(0xffffff)); }
  function spawn(o) { const k = pi, p = P[k]; pi = (pi + 1) % NP; Object.assign(p, { t: 0, delay: 0, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 10 }, o); pc.setRGB(...o.col).convertSRGBToLinear(); parts.setColorAt(k, pc); parts.instanceColor.needsUpdate = true; }
  let target = { x: SPOTS.lager.x, z: SPOTS.lager.z };
  function spawnPlantBurst(x, z, look, fly, gy = Y) {
    const top = gy + 1.3 * look.h;
    if (look.mutation === 'goldregen') for (let q = 0; q < 3; q++) spawn({ mode: 0, gy, x, y: top, z, vx: (Math.random() - 0.5) * 3.4, vy: 4 + Math.random() * 3.5, vz: (Math.random() - 0.5) * 3.4, life: 1.4 + Math.random() * 0.6, size: 0.26, flat: true, col: [1, 0.82, 0.25] });
    for (let q = 0; q < 2; q++) spawn({ mode: 0, gy, x, y: top - 0.3, z, vx: (Math.random() - 0.5) * 2.4, vy: 2.5 + Math.random() * 2.5, vz: (Math.random() - 0.5) * 2.4, life: 0.9 + Math.random() * 0.4, size: 0.16 + Math.random() * 0.08, col: look.tint });
    if (fly) spawn({ mode: 1, x, y: top, z, sx: x, sy: top, sz: z, life: 1.1 + Math.random() * 0.5, size: 0.22, col: look.bud, delay: Math.random() * 0.25 });
  }
  function updateParticles(dt) {
    let arrivals = 0;
    for (let k = 0; k < NP; k++) {
      const p = P[k];
      if (p.life <= 0) continue;
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.t += dt; p.rot += p.spin * dt;
      let sc = p.size;
      if (p.mode === 0) {
        p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < (p.gy ?? Y) + 0.05) { p.y = (p.gy ?? Y) + 0.05; p.vx *= 0.5; p.vz *= 0.5; p.vy = 0; }
        sc *= Math.min(1, (p.life - p.t) * 3);
      } else if (p.mode === 1) {
        // Bogen zum Trockenhaus / Lager
        const u = Math.min(1, p.t / p.life), e = u * u * (3 - 2 * u);
        p.x = p.sx + (target.x - p.sx) * e; p.z = p.sz + (target.z - p.sz) * e; p.y = p.sy + (Y + 4 - p.sy) * e + Math.sin(u * Math.PI) * 9;
        if (u >= 1) { p.life = 0; arrivals++; for (let q = 0; q < 2; q++) spawn({ mode: 2, x: target.x, y: Y + 4, z: target.z, vx: (Math.random() - 0.5) * 4, vy: 2 + Math.random() * 3, vz: (Math.random() - 0.5) * 4, life: 0.45, size: 0.12, col: [1, 0.92, 0.6] }); }
      } else if (p.mode === 3) { p.y -= 1.1 * dt; sc *= Math.min(1, (p.life - p.t) * 2.5); }   // Goldtropfen: langsam nach unten
      else { p.vy -= 6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; sc *= 1 - p.t / p.life; }
      if (p.mode !== 1 && p.t >= p.life) { p.life = 0; sc = 0.001; }
      tmp.position.set(p.x, p.y, p.z); tmp.rotation.set(p.flat ? Math.sin(p.rot) * 0.6 : p.rot, p.rot * 0.7, 0); tmp.scale.setScalar(Math.max(0.001, sc)); if (p.flat) tmp.scale.y *= 0.22; if (p.mode === 3) tmp.scale.y *= 1.8;
      if (p.life <= 0 && p.mode === 1) tmp.scale.setScalar(0.001);
      tmp.updateMatrix(); parts.setMatrixAt(k, tmp.matrix);
    }
    parts.instanceMatrix.needsUpdate = true;
    return arrivals;
  }

  // ---------- Lagerbestand: Ballen und Hasch-Platten auf Paletten ----------
  const NS = 150, STACK0 = { x: -39.5 + MOVE.lager.x, z: -16 + MOVE.lager.z };
  const sb = new VB(); sb.at(0, 0, 0, 0, 1); sb.box(0, 0, 0, 0.9, 0.42, 0.6, 0xffffff); sb.box(0, 0.42, 0, 0.92, 0.04, 0.62, 0xd8d8d8);
  const stock = new THREE.InstancedMesh(sb.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), NS);
  stock.castShadow = true; stock.receiveShadow = true; stock.frustumCulled = false; group.add(stock);
  const stockScale = new Float32Array(NS);
  const slot = (k) => { const pal = Math.floor(k / 50), r = k % 50, layer = Math.floor(r / 10), c = r % 10; return [STACK0.x + (c % 2) * 0.95 + pal * 2.4, Y + 0.18 + layer * 0.47, STACK0.z + Math.floor(c / 2) * 0.65 + 0.3]; };
  for (let k = 0; k < NS; k++) { const pal = Math.floor(k / 50); pc.set(k % 7 < 3 ? 0x6a4a2e : 0x8a8a4a); stock.setColorAt(k, pc); }
  function updateStock(s, dt) {
    const want = Math.min(NS, Math.round(s.inventory / 10));
    const plateShare = (s.upgrades.presse ?? 0) * 0.4;
    let changed = false;
    for (let k = 0; k < NS; k++) {
      const goal = k < want ? 1 : 0, cur = stockScale[k];
      if (cur === goal) continue;
      stockScale[k] = goal ? Math.min(1, cur + dt * 4) : Math.max(0, cur - dt * 5);
      const e = goal ? stockScale[k] + Math.sin(stockScale[k] * Math.PI) * 0.25 : stockScale[k];
      const [x, y, z] = slot(k), plate = ((k * 37) % 100) / 100 < plateShare;
      tmp.position.set(x, y + (goal ? (1 - stockScale[k]) * 1.2 : 0), z); tmp.rotation.set(0, 0, 0);
      tmp.scale.set(Math.max(0.001, e), Math.max(0.001, e) * (plate ? 0.45 : 1), Math.max(0.001, e));
      tmp.updateMatrix(); stock.setMatrixAt(k, tmp.matrix);
      if (cur === 0 && goal) { stock.setColorAt(k, pc.set(plate ? 0x5a3a22 : [0x8a8a4a, 0x7a8a42, 0x9a8a52][k % 3])); stock.instanceColor.needsUpdate = true; }
      changed = true;
    }
    if (changed) stock.instanceMatrix.needsUpdate = true;
  }
  for (let k = 0; k < NS; k++) { tmp.position.set(0, -50, 0); tmp.scale.setScalar(0.001); tmp.updateMatrix(); stock.setMatrixAt(k, tmp.matrix); }

  /** Ernte-Animation starten (die Ernte selbst ist schon passiert) */
  function harvestFx(f, strain) {
    if (!lastS) return;
    const ri = riOf(lastS, f); if (ri == null || ri < 0) return;
    anims[ri] = { t: 0, dur: 2.6, strain, popped: new Uint8Array(plantsPerField[ri].length) };
  }
  /** Jedes Bild: Wellen, Partikel, Lagerstapel. Gibt zurück, wie viele Blüten gerade angekommen sind (für Ton). */
  function update(dt, time, s, hf = s.hour) {
    target = s.upgrades.trockner > 0 ? { x: SPOTS.trockner.x + 2, z: SPOTS.trockner.z } : { x: SPOTS.lager.x + 5, z: SPOTS.lager.z };
    let any = false;
    if (anims.some(Boolean) && maps(s)) { for (let ri = 0; ri < ALL_RECTS.length; ri++) if (!anims[ri]) drawField(s, ri, time); any = true; }   // neue Platzverteilung: alles neu
    for (let ri = 0; ri < ALL_RECTS.length; ri++) {
      const a = anims[ri]; if (!a) continue;
      a.t += dt; any = true;
      drawField(s, ri, time, a.t < a.dur * 1.25 ? a : null);
      if (a.t >= a.dur * 1.25) anims[ri] = null;
    }
    if (any) flush();
    updateStock(s, dt);
    clubDyn?.tick(time);
    neonMat.opacity = 0.25 + 0.45 * Math.sin(time * 3.2) ** 2;
    herzMat.color.setScalar(0.7 + 0.3 * Math.sin(time * 2.4) ** 2); phoenixMat.color.setScalar(0.85 + 0.15 * Math.sin(time * 9) * Math.sin(time * 5.3)); ringMat.opacity = 0.55 + 0.35 * Math.sin(time * 1.7) ** 2; sparkMat.opacity = 0.4 + 0.6 * Math.abs(Math.sin(time * 6.1));     // Neonpuls: alle leuchten im Takt
    sprDyn?.tick(time, s.hour);
    // Goldregen: goldene Tropfen fallen von den Blütenspitzen
    goldAcc += dt * 14;
    while (goldAcc > 1) { goldAcc -= 1; const tips = goldTips.filter((t) => t?.length); if (!tips.length) { goldAcc = 0; break; } const T = tips[Math.floor(Math.random() * tips.length)], j = Math.floor(Math.random() * (T.length / 3)) * 3; spawn({ mode: 3, x: T[j] + (Math.random() - 0.5) * 0.3, y: T[j + 1], z: T[j + 2] + (Math.random() - 0.5) * 0.3, life: 1.1 + Math.random() * 0.4, size: 0.07, col: [1, 0.86, 0.3] }); }
    harvDyn?.tick(anims, ALL_RECTS, time, any ? null : PARK);
    fleetDyn?.tick(time, hf);
    canopyDyn?.tick(time, hf, s.day, dt);
    gardenDyn?.tick(time, dt);
    vzDyn?.tick(time);
    if (canopyAnim) {   // Aufbau-Animation: wächst mit Überschwung aus dem Boden, Funken fliegen
      const A = canopyAnim; A.t += dt; const u = Math.min(1, A.t / 1.4), e = 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
      A.g.scale.set(Math.max(0.01, e), Math.max(0.01, u < 0.6 ? u / 0.6 * e : e), Math.max(0.01, e));
      if (u < 0.8) for (let q = 0; q < 3; q++) spawn({ mode: 0, gy: CANOPY.y, x: A.box.min.x + Math.random() * (A.box.max.x - A.box.min.x), y: A.box.min.y + Math.random() * (A.box.max.y - A.box.min.y) * u, z: A.box.min.z + Math.random() * (A.box.max.z - A.box.min.z), vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, vz: (Math.random() - 0.5) * 3, life: 0.9, size: 0.3, col: [1, 0.85, 0.4] });
      if (u >= 1) { A.g.scale.setScalar(1); canopyAnim = null; }
    }
    hacDyn?.tick(time);
    for (const D of gpDyn) D.tick(time, dt);
    if (portDyn) { const L = portLevels(s)[(s.port?.level ?? 0) - 1]; portDyn.tick(time, hf, !!L && s.day % L.every === 0, hf >= 19.5 || hf < 6 ? 1 : 0); }
    return updateParticles(dt);
  }
  const fieldCenter = (f) => (lastS ? fieldRects(lastS)[f] : ALL_RECTS[0]) ?? ALL_RECTS[0];

  /** Gewächshaus über einem Feld: 1 Folientunnel, 2 Glashaus, 3 Hightech-Halle mit Pflanzenlicht */
  function greenhouse(b, r, L) {
    if (!L) return;
    if (L >= 4) return openSystem(b, r, L);
    const Yr = r.y, x0 = r.x - r.w / 2 - 0.3, x1 = r.x + r.w / 2 + 0.3, z0 = r.z - r.d / 2 - 0.3, z1 = r.z + r.d / 2 + 0.3, W = x1 - x0, D = z1 - z0;
    if (L === 1) {
      const h = 3.4;
      for (let x = x0; x <= x1 + 0.01; x += 2.5) {
        b.boxM(x, Yr, z0 + 0.1, 0.12, h * 0.75, 0.12, 0xdadada, 'c'); b.boxM(x, Yr, z1 - 0.1, 0.12, h * 0.75, 0.12, 0xdadada, 'c');
        b.boxM(x, Yr + h, r.z, 0.12, 0.12, D * 0.62, 0xdadada, 'c');
      }
      b.at(r.x, Yr + h * 0.72, z0 + D * 0.12, 0, 1); b.box(0, 0, 0, W, 0.06, D * 0.32, 0xf2f6f8, 'g', { tilt: 0.55 });
      b.at(r.x, Yr + h * 0.72, z1 - D * 0.12, 0, 1); b.box(0, 0, 0, W, 0.06, D * 0.32, 0xf2f6f8, 'g', { tilt: -0.55 });
      b.at(0, 0, 0, 0, 1);
      b.boxM(r.x, Yr + h - 0.05, r.z, W, 0.06, D * 0.42, 0xf2f6f8, 'g');
      b.boxM(r.x, Yr, z0 + 0.05, W, h * 0.75, 0.05, 0xf2f6f8, 'g'); b.boxM(r.x, Yr, z1 - 0.05, W, h * 0.75, 0.05, 0xf2f6f8, 'g');
      return;
    }
    const h = L === 2 ? 3.2 : 4.6;
    for (let x = x0; x <= x1 + 0.01; x += 3) for (const z of [z0, z1]) b.boxM(x, Yr, z, 0.18, h, 0.18, L === 3 ? 0x2a2f3a : 0xe8e8e8, 'c');
    for (let z = z0; z <= z1 + 0.01; z += 3) for (const x of [x0, x1]) b.boxM(x, Yr, z, 0.18, h, 0.18, L === 3 ? 0x2a2f3a : 0xe8e8e8, 'c');
    b.boxM(r.x, Yr, z0, W, h, 0.06, 0xbfe4ee, 'g'); b.boxM(r.x, Yr, z1, W, h, 0.06, 0xbfe4ee, 'g');
    b.boxM(x0, Yr, r.z, 0.06, h, D, 0xbfe4ee, 'g'); b.boxM(x1, Yr, r.z, 0.06, h, D, 0xbfe4ee, 'g');
    if (L === 2) {
      b.at(r.x, Yr + h, z0 + D * 0.25, 0, 1); b.box(0, 0, 0, W, 0.06, D * 0.56, 0xbfe4ee, 'g', { tilt: 0.38 });
      b.at(r.x, Yr + h, z1 - D * 0.25, 0, 1); b.box(0, 0, 0, W, 0.06, D * 0.56, 0xbfe4ee, 'g', { tilt: -0.38 });
      b.at(0, 0, 0, 0, 1);
      b.boxM(r.x, Yr + h + D * 0.2, r.z, W + 0.2, 0.18, 0.18, 0xe8e8e8, 'c');
    } else {
      b.boxM(r.x, Yr + h, r.z, W + 0.2, 0.12, D + 0.2, 0xbfe4ee, 'g');
      for (let x = x0 + 1.5; x < x1; x += 3) b.boxM(x, Yr + h - 0.05, r.z, 0.12, 0.1, D, 0x2a2f3a, 'c');
      for (let z = z0 + 2; z < z1 - 1; z += 2.5) b.boxM(r.x, Yr + h - 0.45, z, W - 1.5, 0.12, 0.22, 0xff4fd8, 'e');
      b.boxM(x1 + 0.6, Yr + 1, r.z - 2, 1, 1.6, 1.6, 0x5a5a5a, 'c'); b.boxM(x1 + 0.6, Yr + 1, r.z + 2, 1, 1.6, 1.6, 0x5a5a5a, 'c');
      b.boxM(x1 + 1.15, Yr + 1.8, r.z - 2, 0.1, 1.1, 1.1, 0x2a2a2a); b.boxM(x1 + 1.15, Yr + 1.8, r.z + 2, 0.1, 1.1, 1.1, 0x2a2a2a);
    }
  }

  /** Offene Stufen 4–6: Lichtgerüst, Hydro-Becken, Terrassen – die Pflanzen bleiben sichtbar */
  function openSystem(b, r, L) {
    const Yr = r.y, x0 = r.x - r.w / 2 - 0.4, x1 = r.x + r.w / 2 + 0.4, z0 = r.z - r.d / 2 - 0.4, z1 = r.z + r.d / 2 + 0.4, W = x1 - x0, D = z1 - z0;
    const ST = 0x5a5f68, H = 5.2;
    // Terrassen: drei Stufen quer über das Feld, mit Stützmauern
    if (L >= 6 && L < 8) for (let t = 1; t < 3; t++) { const za = z0 + D * t / 3, dd = D - D * t / 3; b.boxM(r.x, Yr, za + dd / 2, W, t * 0.75, dd, 0x8a5a38); b.boxM(r.x, Yr, za, W + 0.1, t * 0.75 + 0.1, 0.3, 0xb8a888); }
    // Hydro-Becken: Rinnen entlang der Pflanzreihen mit leuchtendem Wasser
    if (L >= 5) for (let z = r.z - r.d / 2 + 1.2; z < r.z + r.d / 2 - 0.6; z += 1.7) {
      const zf = (z - (r.z - r.d / 2)) / r.d, lift = L >= 8 ? 1.3 + Math.min(2, Math.floor(zf * 3)) * 0.9 : L >= 6 ? Math.min(2, Math.floor(zf * 3)) * 0.75 : 0;
      b.boxM(r.x, Yr + lift, z, r.w - 0.6, 0.32, 1.1, 0x3a3f48, 'c'); b.boxM(r.x, Yr + lift + 0.24, z, r.w - 0.9, 0.06, 0.85, 0x3fd8e8, 'e');
      for (let x = r.x - r.w / 2 + 1.6; x < r.x + r.w / 2 - 1; x += 2.6) b.boxM(x, Yr + lift + 0.3, z + 0.3, 0.12, 0.12, 0.12, 0xe8ffff, 'e');
    }
    // Lichtgerüst: Stützen, Längsträger, Lampenleisten quer – kein Dach
    for (let x = x0; x <= x1 + 0.01; x += W / Math.max(2, Math.round(W / 5))) for (const z of [z0, z1]) b.boxM(x, Yr, z, 0.22, H, 0.22, ST, 'c');
    for (const z of [z0, z1]) b.boxM(r.x, Yr + H, z, W, 0.22, 0.22, ST, 'c');
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { b.boxM(x, Yr + H + 0.2, z, 0.6, 0.4, 0.6, 0x2a2a2a); b.boxM(x, Yr + H + 0.15, z, 0.4, 0.1, 0.4, 0xfff0b0, 'e'); }
    for (let z = z0 + 1.6; z < z1 - 0.8; z += 2.4) { b.boxM(r.x, Yr + H, z, W, 0.12, 0.12, ST, 'c'); b.boxM(r.x, Yr + H - 0.2, z, W - 1, 0.08, 0.14, L >= 5 ? 0xff4fd8 : 0xb469ff, 'e'); }
    
    // Stufe 7 Biodom: Glas-Tonnengewölbe (Pariser Gewächshaus-Stil) – glatter Bogen aus schräg gestellten Glasplatten, Eisenbögen, Fächer-Giebel, Firstlaterne
    if (L >= 7) {
      const Yb = Yr + H + 0.22, R = D / 2 + 0.1, Hh = Math.min(D * 0.42, 6.5), n = 10, IRON = THEME === 'paris' ? 0x2f4a3a : 0xe8e8e8, GL = 0xbfe8f2;
      const pt = (a) => [r.z - Math.cos(a) * R, Yb + Math.sin(a) * Hh];
      // Stück von (z0,y0) nach (z1,y1) als geneigte Platte; drehen um die Mitte der Unterkante
      const seg = (x, w, za, ya, zb, yb, th, c, m) => { const dz = zb - za, dy = yb - ya, len = Math.hypot(dz, dy); b.boxM(x, (ya + yb) / 2, (za + zb) / 2, w, th, len + 0.04, c, m, { tilt: -Math.atan2(dy, dz) }); };
      for (let k = 0; k < n; k++) {
        const [za, ya] = pt(Math.PI * k / n), [zb, yb] = pt(Math.PI * (k + 1) / n);
        seg(r.x, W + 0.3, za, ya, zb, yb, 0.06, GL, 'g');                                       // Glashaut
        for (let x = x0; x <= x1 + 0.01; x += W / Math.max(2, Math.round(W / 3))) seg(x, 0.14, za, ya - 0.02, zb, yb - 0.02, 0.16, IRON, 'c');   // Eisenbögen
        // Giebel vorn und hinten: senkrechte Glasstreifen bis unter den Bogen
        const zm = (za + zb) / 2, hm = (ya + yb) / 2 - Yb;
        for (const x of [x0 - 0.15, x1 + 0.15]) b.boxM(x, Yb, zm, 0.06, hm, zb - za + 0.02, GL, 'g');
      }
      // Fächer-Sprossen in den Giebeln
      for (const x of [x0 - 0.2, x1 + 0.2]) {
        b.boxM(x, Yb, r.z, 0.12, 0.16, D + 0.2, IRON, 'c');
        for (let k = 1; k < 6; k++) { const [ze, ye] = pt(Math.PI * k / 6); let za = r.z, ya = Yb, zb = ze, yb = ye; if (zb < za) [za, ya, zb, yb] = [zb, yb, za, ya]; seg(x, 0.1, za, ya, zb, yb, 0.1, IRON, 'c'); }
      }
      // Firstlaterne mit Lüftungsklappen und Licht
      const top = Yb + Hh;
      b.boxM(r.x, top - 0.1, r.z, W * 0.6, 0.7, 1.4, GL, 'g'); b.boxM(r.x, top + 0.6, r.z, W * 0.6 + 0.3, 0.14, 1.8, IRON, 'c');
      for (let x = r.x - W * 0.3; x <= r.x + W * 0.3 + 0.01; x += W * 0.15) b.boxM(x, top - 0.1, r.z, 0.12, 0.72, 1.45, IRON, 'c');
      b.boxM(r.x, top + 0.74, r.z, 0.5, 0.5, 0.5, 0x7affc8, 'e');
    }
    // Stufe 8 Schwebegarten: drei Plattformen auf Säulen, Wasserfälle an den Kanten
    if (L >= 8) for (let t = 0; t < 3; t++) {
      const za = r.z - r.d / 2 + r.d * t / 3, zc = za + r.d / 6, ly = Yr + 1.3 + t * 0.9;
      b.boxM(r.x, ly - 0.3, zc, r.w + 0.4, 0.3, r.d / 3 - 0.3, 0xf2efe6); b.boxM(r.x, ly - 0.35, za + 0.15, r.w + 0.5, 0.12, 0.12, 0xe8b84a, 'c');
      for (const x of [r.x - r.w / 2 + 0.5, r.x + r.w / 2 - 0.5]) b.boxM(x, Yr, zc, 0.35, ly - 0.3 - Yr, 0.35, 0xd8dce0, 'c');
      for (let x = r.x - r.w / 2 + 2; x < r.x + r.w / 2 - 1; x += 4) b.boxM(x, Yr, za + 0.2, 0.5, ly - 0.3 - Yr, 0.08, 0x8ae8ff, 'e');
    }
  }
  /** (alt) Gewächshaus-Stufen 4–6 als Hallen – nicht mehr verwendet */
  function bigGreenhouse(b, r, L) {
    const Yr = r.y, x0 = r.x - r.w / 2 - 0.4, x1 = r.x + r.w / 2 + 0.4, z0 = r.z - r.d / 2 - 0.4, z1 = r.z + r.d / 2 + 0.4, W = x1 - x0, D = z1 - z0;
    const GL = 0xcfeaf2, FR = L === 6 ? 0xd8b04a : L === 5 ? 0xe8e8e8 : 0x9aa0a8, fm = 'c';
    const wall = L === 4 ? 5 : L === 5 ? 4.6 : 6.4;
    // Rahmen und Glaswände
    for (let x = x0; x <= x1 + 0.01; x += 2.4) for (const z of [z0, z1]) b.boxM(x, Yr, z, 0.16, wall, 0.16, FR, fm);
    for (let z = z0; z <= z1 + 0.01; z += 2.4) for (const x of [x0, x1]) b.boxM(x, Yr, z, 0.16, wall, 0.16, FR, fm);
    b.boxM(r.x, Yr, z0, W, wall, 0.06, GL, 'g'); b.boxM(r.x, Yr, z1, W, wall, 0.06, GL, 'g');
    b.boxM(x0, Yr, r.z, 0.06, wall, D, GL, 'g'); b.boxM(x1, Yr, r.z, 0.06, wall, D, GL, 'g');
    b.boxM(r.x, Yr + wall, r.z, W + 0.3, 0.2, D + 0.3, FR, fm);
    if (L === 4) {
      // Flachdach mit Solarpaneelen, Lüfter an der Seite, Sprühnebel-Leitungen
      for (let x = x0 + 2; x < x1 - 1; x += 3.2) b.boxM(x, Yr + wall + 0.3, r.z, 2.8, 0.12, D - 1, 0x1f3a78, 'g', { tilt: 0 });
      for (let z = r.z - D / 2 + 2; z < r.z + D / 2 - 1; z += 3) { b.boxM(x1 + 0.5, Yr + 1.5, z, 0.9, 1.8, 1.8, 0x5a5a5a, 'c'); b.boxM(x1 + 0.97, Yr + 1.6, z, 0.06, 1.5, 1.5, 0x2a2a2a); }
      for (let z = z0 + 2; z < z1 - 1; z += 3) b.boxM(r.x, Yr + wall - 0.5, z, W - 1, 0.1, 0.1, 0x3fb6d8, 'e');
    } else if (L === 5) {
      // Stufenkuppel aus Glas mit Pflanzenlicht
      const steps = 5;
      for (let k = 0; k < steps; k++) { const t = (k + 1) / steps, ww = W * Math.cos(t * Math.PI / 2.4), dd = D * Math.cos(t * Math.PI / 2.4); b.boxM(r.x, Yr + wall + k * 0.9, r.z, ww, 0.9, dd, GL, 'g'); b.boxM(r.x, Yr + wall + k * 0.9 + 0.88, r.z, ww + 0.1, 0.06, dd + 0.1, FR, fm); }
      b.boxM(r.x, Yr + wall + steps * 0.9, r.z, 0.3, 1.2, 0.3, FR, fm); b.boxM(r.x, Yr + wall + steps * 0.9 + 1.2, r.z, 0.5, 0.5, 0.5, 0xb469ff, 'e');
      for (let z = z0 + 2; z < z1 - 1; z += 2.5) b.boxM(r.x, Yr + wall - 0.4, z, W - 1.5, 0.12, 0.22, 0xb469ff, 'e');
    } else {
      // Kristallpalast: Satteldach aus Glas, goldener First, Lichtturm, Lichtkanten
      const s2 = 0.5, half = D / 2 + 0.3, len = half / Math.cos(s2);
      b.boxM(r.x, Yr + wall + Math.sin(s2) * half / 2, r.z - half / 2, W + 0.4, 0.08, len, GL, 'g', { tilt: s2 });
      b.boxM(r.x, Yr + wall + Math.sin(s2) * half / 2, r.z + half / 2, W + 0.4, 0.08, len, GL, 'g', { tilt: -s2 });
      b.boxM(r.x, Yr + wall + Math.sin(s2) * half, r.z, W + 0.6, 0.3, 0.3, FR, fm);
      const tx = x0 + 1.2; b.boxM(tx, Yr, z0 + 1.2, 1.6, wall + 6, 1.6, GL, 'g'); b.boxM(tx, Yr + wall + 6, z0 + 1.2, 2, 0.4, 2, FR, fm); b.boxM(tx, Yr + wall + 6.4, z0 + 1.2, 0.8, 1.6, 0.8, 0xffe08a, 'e');
      for (const z of [z0 - 0.05, z1 + 0.05]) b.boxM(r.x, Yr + wall - 0.1, z, W, 0.1, 0.08, 0xffe08a, 'e');
      for (let z = z0 + 2; z < z1 - 1; z += 2.5) b.boxM(r.x, Yr + wall - 0.5, z, W - 1.5, 0.12, 0.22, 0xffd24a, 'e');
    }
    // Tor an der Stirnseite
    b.boxM(x0 - 0.05, Yr, r.z, 0.1, 2.6, 2.4, FR, fm); b.boxM(x0 - 0.08, Yr + 0.1, r.z, 0.06, 2.4, 2.1, 0x2a2f3a, 'g');
  }

  function pickGroup(b, pick) { setShift(); const g = b.build(mats); g.userData.pick = pick; g.traverse((o) => { o.userData.pick = pick; }); built.add(g); pickables.push(g); return g; }

  function rebuild(s) {
    const key = JSON.stringify([isImmo(s) ? Object.entries(s.immo?.b ?? {}).map(([k, o]) => `${k}:${(o.mods ?? []).join(".")}:${o.lv}:${o.use}:${o.cx ?? ""}:${o.work ? o.work.kind + o.work.to + workPhase(o).stage : ''}:${o.plan ? o.plan.levels.map((l) => l.t ?? l.u.map((u) => u.t[0] + u.t[1] + (u.c ?? 0) + u.n).join('')).join('/') : ''}`).join() + JSON.stringify([s.portal?.open, s.portal?.top, s.portal?.ferien, Object.keys(s.immo?.cx ?? {})]) : 0, s.fields.length, s.upgrades, s.company, s.shop?.open, s.shop?.capacity, s.shop?.color, s.shop?.ship, s.land, s.fields.map((f) => f.gh ?? 0), s.lab?.level ?? 0, s.ext ?? [], s.plots ?? {}, s.res ?? {}, s.club ?? {}, s.marina ?? {}, (s.rival?.until ?? 0) > s.day, s.res?.parts?.includes('tresor') ? Math.min(48, Math.floor(Math.max(0, s.cash) / 100000)) : 0, s.brand ?? null, s.hashLines ?? [], s.fleet?.level ?? 0, s.port?.level ?? 0, s.shop ? s.vz?.level ?? 0 : -1, s.canopy?.level ?? 0, s.canopy?.garden ? Object.keys(s.collection ?? {}).join() : 0, s.hacienda ?? null, THEME === 'terra' || THEME === 'thai' ? [s.gp ?? {}, s.gpCol ?? {}] : 0, s.fields.some((f) => strainOf(f.strain).crop === 'koka')]);
    if (key === sig) return false;
    sig = key;
    if (built) disposeGroup(built);
    clubDyn?.dispose(); clubDyn = null; sprDyn = null; harvDyn = null; fleetDyn = null; portDyn = null; canopyDyn = null; canopyAnim = null; hacDyn = null; gardenDyn = null; vzDyn = null; gpDyn = [];
    pickables.length = 0;
    built = new THREE.Group(); group.add(built);
    const u = s.upgrades;
    const st = new VB();
    if (isImmo(s)) { buildImmoWorld(s, (b) => built.add(b.build(mats)), heightAt, BRAND_COLORS[s.brand?.col ?? 0] ?? 0xa8323a); return true; }   // Welt 12: Immobilien statt Plantage

    // Felder: Beete, Bewässerung, Gewächshäuser / freie Parzelle mit Schild / gepflügte Reserve
    const rects = fieldRects(s), PARIS = THEME === 'paris', MEX = THEME === 'mexiko' || PARIS, THAI = THEME === 'thai', RENO = MEX ? renoLevel(s) : 0;   // Saint-Valéry nutzt die Dachfarm von San Delgado
    rects.forEach((r, i) => {
      const b = new VB(), Yr = r.y;
      if (PARIS) parisRoofHouse(b, r, RENO, i, { all: ALL_RECTS }); else if (MEX) roofHouse(b, r, RENO, i, { accent: BRAND_COLORS[s.brand?.col ?? 0] ?? 0xc0392b });
      if (i < s.fields.length) {
        for (let z = r.z - r.d / 2 + 1.2; z < r.z + r.d / 2 - 0.6; z += 1.7) b.boxM(r.x, Yr, z, r.w - 1, 0.18, 1.1, 0x6a4428);
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.boxM(r.x + dx * (r.w / 2), Yr, r.z + dz * (r.d / 2), 0.25, 1.1, 0.25, 0x7a5a3a);
        if (u.bewaesserung > 0) { b.boxM(r.x, Yr + 0.05, r.z - r.d / 2 + 0.2, r.w, 0.25, 0.25, 0x5a5a5a, 'c'); for (let x = r.x - r.w / 2 + 2; x < r.x + r.w / 2; x += 4) b.boxM(x, Yr, r.z - r.d / 2 + 0.2, 0.2, 0.5, 0.2, 0x3a6ab0); }
        greenhouse(b, r, s.fields[i].gh ?? 0);
        pickGroup(b, { kind: 'field', idx: i });
      } else {
        for (let z = r.z - r.d / 2 + 1; z < r.z + r.d / 2; z += 3) b.boxM(r.x, Yr, z, r.w - 2, 0.12, 0.5, 0x7a5032);
        if (i === s.fields.length) { b.at(r.x + r.w / 2 - 2, Yr, r.z + r.d / 2 - 1, 0.2); M.forSaleSign(b); pickGroup(b, { kind: 'buyfield', idx: i }); }
        else built.add(b.build(mats));
      }
    });
    // San Delgado: Treppen hinauf und Brücken zwischen benachbarten Dächern
    if (MEX) {
      const b = new VB();
      if (PARIS) { rects.forEach((r, i) => parisLift(b, r, RENO, ALL_RECTS, i)); for (const [a, c] of neighbours(rects)) parisBridge(b, a, c, RENO); }
      else { rects.forEach((r, i) => { if (i % 2 === 0) roofStairs(b, r, RENO); });
      for (const [a, c] of neighbours(rects)) roofBridge(b, a, c, RENO); }
      if (!b.empty) built.add(b.build(mats));
    }
    // Sprinkler auf offenen Feldern (nicht unter Folie, Glas oder Halle)
    if ((u.sprinkler ?? 0) > 0) {
      const open = rects.map((r, i) => ({ r, gh: i < s.fields.length ? s.fields[i].gh ?? 0 : -1 })).filter(({ gh }) => gh === 0 || gh >= 4).map(({ r, gh }) => ({ ...r, lift: gh >= 6 ? 1.05 : gh >= 5 ? 0.3 : 0 }));
      sprDyn = buildSprinklers(Math.min(6, u.sprinkler), open, mats); built.add(sprDyn.group);
    }
    // Erntemaschine: parkt neben der Werkstatt, fährt bei jeder Ernte übers Feld
    if ((u.ernte ?? 0) > 0 && !PARIS) { harvDyn = buildHarvesters(Math.min(7, u.ernte), mats); built.add(harvDyn.group); }
    // Eigene Marke: Schilder vor Lager, Presse und Versandhaus
    if ((s.brand?.level ?? 0) > 0 && !PARIS) {
      const sc = 1 + (s.brand.level >= 4 ? 0.3 : 0);
      built.add(brandSign(s, mats, BRAND_AT.lager.x, Y, BRAND_AT.lager.z, BRAND_AT.lager.r, sc));
      if ((u.presse ?? 0) > 0) built.add(brandSign(s, mats, BRAND_AT.presse.x, Y, BRAND_AT.presse.z, BRAND_AT.presse.r, sc));
      if (s.shop?.open) built.add(brandSign(s, mats, BRAND_AT.versand.x, Y, BRAND_AT.versand.z, BRAND_AT.versand.r, sc));
    }
    // Schmuggel-Bucht westlich der Residenz
    if (!PARIS) { const b = new VB(), L = s.fleet?.level ?? 0; buildFleetStatic(b, L); pickGroup(b, { kind: 'fleet' }); fleetDyn = buildFleetBoats(L, mats); built.add(fleetDyn.group); }
    // Frachthafen auf der Hafeninsel (nur Karibik-Atoll)
    if (THEME === 'atoll') {
      const b = new VB(), L = s.port?.level ?? 0;
      buildPortStatic(b, L, { color: BRAND_COLORS[s.brand?.col ?? 0] });
      const g = pickGroup(b, { kind: 'port' });
      const hit = new THREE.Mesh(new THREE.BoxGeometry(PORT.x1 - PORT.x0, 1, PORT.z1 - PORT.z0), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set((PORT.x0 + PORT.x1) / 2, PORT.y + 0.4, (PORT.z0 + PORT.z1) / 2); hit.userData.pick = { kind: 'port' }; g.add(hit);
      portDyn = buildPortDynamic(L, mats); built.add(portDyn.group);
    }
    // Lkw-Terminal auf der Hafeninsel (nur Koh Sawan)
    if (THEME === 'thai') {
      const b = new VB(), L = s.port?.level ?? 0;
      buildTruckStatic(b, L, BRAND_COLORS[s.brand?.col ?? 0]);
      const g = pickGroup(b, { kind: 'port' });
      const hit = new THREE.Mesh(new THREE.BoxGeometry(PORT.x1 - PORT.x0, 4, PORT.z1 - PORT.z0), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set((PORT.x0 + PORT.x1) / 2, PORT.y + 2, (PORT.z0 + PORT.z1) / 2); hit.userData.pick = { kind: 'port' }; g.add(hit);
      portDyn = buildTruckDynamic(L, mats, portLevels(s)); built.add(portDyn.group);
    }
    // Hacienda del Sol auf dem Berg (Welt 8)
    if (THEME === 'mexiko') {
      const g = pickGroup(buildHaciendaStatic(s.hacienda), { kind: 'hacienda' });
      const hit = new THREE.Mesh(new THREE.BoxGeometry(HAC.x1 - HAC.x0, 8, HAC.z1 - HAC.z0), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set((HAC.x0 + HAC.x1) / 2, HAC.y + 4, (HAC.z0 + HAC.z1) / 2); hit.userData.pick = { kind: 'hacienda' }; g.add(hit);
      if ((s.hacienda?.level ?? 0) > 0) built.add(buildHaciendaRoad(new VB()).build(mats));
      hacDyn = buildHaciendaDynamic(s.hacienda, mats); built.add(hacDyn.group);
    }
    // Großprojekte in Terra Grande (Welt 10)
    if (THEME === 'terra' || THEME === 'thai') for (const id of THEME === 'thai' ? GP_THAI : GP_ORDER) {
      const L = s.gp?.[id] ?? 0;
      if (!L) { if (THEME === 'terra') built.add(buildGPWild(id).build(mats)); continue; }
      pickGroup(buildGPStatic(id, L, s), { kind: 'gp', id });
      const D = buildGPDynamic(id, L, mats); built.add(D.group); gpDyn.push(D);
    }
    // Versandzentrum am Kartenrand (jede Welt, sobald der Shop existiert)
    if (s.shop) {
      const b = new VB(), L = s.vz?.level ?? 0, col = BRAND_COLORS[s.brand?.col ?? 0];
      if (THEME === 'paris') buildHalleStatic(b, L, col); else buildVZStatic(b, L, col);   // Saint-Valéry: Markthalle
      const g = pickGroup(b, { kind: 'vz' });
      const hit = new THREE.Mesh(new THREE.BoxGeometry(VZSITE.x1 - VZSITE.x0, 8, VZSITE.z1 - VZSITE.z0), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set((VZSITE.x0 + VZSITE.x1) / 2, VZSITE.y + 4, (VZSITE.z0 + VZSITE.z1) / 2); hit.userData.pick = { kind: 'vz' }; g.add(hit);
      vzDyn = buildVZDynamic(L, mats, col); built.add(vzDyn.group);
    }
    // Güterbahnhof an der Autobahn (Welt 8)
    if (THEME === 'mexiko') {
      const b = new VB(), L = s.port?.level ?? 0;
      buildRailStatic(b, L, BRAND_COLORS[s.brand?.col ?? 0]);
      const g = pickGroup(b, { kind: 'port' });
      const hit = new THREE.Mesh(new THREE.BoxGeometry(RAIL.x1 - RAIL.x0, 6, RAIL.z1 - RAIL.z0), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set((RAIL.x0 + RAIL.x1) / 2, RAIL.y + 3, (RAIL.z0 + RAIL.z1) / 2); hit.userData.pick = { kind: 'port' }; g.add(hit);
      portDyn = buildRailDynamic(L, mats); built.add(portDyn.group);
    }
    // Flusshafen im Amazonas (Welt 7): Ostufer der Flussbiegung, Klappbrücke an der Küstenstraße
    if (THEME === 'dschungel') {
      const b = new VB(), L = s.port?.level ?? 0;
      buildRiverStatic(b, L, BRAND_COLORS[s.brand?.col ?? 0]);
      const g = pickGroup(b, { kind: 'port' }), R = RIVERPORT;
      const hit = new THREE.Mesh(new THREE.BoxGeometry(R.x1 - R.x0 + 12, 4, R.z1 - R.z0), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set((R.x0 + R.x1) / 2 - 6, R.y + 1.5, (R.z0 + R.z1) / 2); hit.userData.pick = { kind: 'port' }; g.add(hit);
      portDyn = buildRiverDynamic(L, mats); built.add(portDyn.group);
    }
    // Baumhausimperium im Amazonas (Welt 7): jede Stufe eigene Gruppe, die neue setzt sich animiert zusammen
    if (THEME === 'dschungel') {
      const L = s.canopy?.level ?? 0, parts = buildCanopyStatic(L);
      parts.forEach((vb, i) => {
        const g = pickGroup(vb, { kind: 'canopy' });
        if (i === 0) { const hit = new THREE.Mesh(new THREE.BoxGeometry(CANOPY.x1 - CANOPY.x0, 30, CANOPY.z1 - CANOPY.z0), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set((CANOPY.x0 + CANOPY.x1) / 2, CANOPY.y + 15, (CANOPY.z0 + CANOPY.z1) / 2); hit.userData.pick = { kind: 'canopy' }; g.add(hit); }
        if (i === L && canopyPrev != null && L > canopyPrev) {
          const box = new THREE.Box3().setFromObject(g), c = new THREE.Vector3(); box.getCenter(c); c.y = box.min.y;
          g.children.forEach((m) => m.position.sub(c)); g.position.copy(c); g.scale.setScalar(0.01);
          canopyAnim = { g, t: 0, box };
        }
      });
      canopyPrev = L;
      canopyDyn = buildCanopyDynamic(L, mats, s.player); built.add(canopyDyn.group);
      if (s.canopy?.garden) { const gb = new VB(); buildGardenStatic(gb, (x, z) => heightAt(x, z)); pickGroup(gb, { kind: 'canopy' }); gardenDyn = buildGardenDynamic(s, mats); built.add(gardenDyn.group); }
    }
    // Koka-Trockenplatz: Planen mit ausgebreiteten Blättern, Körbe, Schutzdach
    if (s.fields.some((f) => strainOf(f.strain).crop === 'koka') && !PARIS) {
      const b = new VB(), x = DRY.x, z = DRY.z;
      for (const [dx, col] of [[-1.9, 0x2f6fc0], [1.9, 0x3a8a8a]]) {
        b.boxM(x + dx, Y, z, 3.4, 0.05, 5.2, col);
        for (let k = 0; k < 46; k++) { const lx = x + dx + (rnd(k, dx) - 0.5) * 3, lz = z + (rnd(dx, k) - 0.5) * 4.8; b.boxM(lx, Y + 0.05, lz, 0.22, 0.03, 0.32, [0x4a9a3a, 0x5aac42, 0x6ab84a, 0x3f8a32][k % 4]); }
      }
      // Kleiner Unterstand mit Wellblechdach über den Körben, daneben ein Rechen
      const sx = x - 7, sz = z;
      for (const [px, pz] of [[-1.7, -1], [1.7, -1], [-1.7, 1], [1.7, 1]]) b.boxM(sx + px, Y, sz + pz, 0.18, 2.4, 0.18, 0x7a5a3a);
      b.boxM(sx, Y + 2.4, sz, 3.8, 0.1, 2.6, 0xa8b0b8, 'c'); for (let k = -1; k <= 1; k++) b.boxM(sx + k * 1.2, Y + 2.52, sz, 0.08, 0.05, 2.6, 0x8a9098, 'c');
      for (const [bx, bz] of [[sx - 1, sz], [sx, sz], [sx + 1, sz - 0.2]]) { b.boxM(bx, Y, bz, 0.8, 0.7, 0.8, 0xa8844a); b.boxM(bx, Y + 0.7, bz, 0.7, 0.15, 0.7, 0x5aac42); }
      b.boxM(sx + 2.6, Y, sz, 0.8, 1, 1, 0x8a6440); b.boxM(sx + 2.6, Y + 1, sz, 0.7, 0.12, 0.9, 0x6ab84a);
      b.boxM(x, Y + 0.05, z + 2.9, 0.08, 0.06, 2.2, 0x8a6440);
      pickGroup(b, { kind: 'building', id: 'trockner' });
    }
    // Hasch-Linien: Ausstellungspaletten an der Presse
    if ((u.presse ?? 0) > 0 && (s.hashLines ?? []).length && !PARIS) { const b = new VB(); hashDisplay(b, s.hashLines, BRAND_AT.hash.x, Y, BRAND_AT.hash.z); pickGroup(b, { kind: 'building', id: 'presse' }); }
    // Unverkauftes Land: Wildwuchs, Grenzpflöcke, Verkaufsschild
    for (const k of LAND_ORDER) {
      if ((s.land ?? []).includes(k)) continue;
      const L = LAND[k], R0 = L.region, b = new VB();
      if (THEME === 'paris') {   // ungekauftes Nachbarhaus: verwitterte Fassade, Verkaufsbanner
        L.rects.forEach((r, i) => { parisRoofHouse(b, r, 0, i + 3, { ruin: true, all: ALL_RECTS }); if (i === 0) saleBanner(b, r); });
        pickGroup(b, { kind: 'land', id: k }); continue;
      }
      if (THEME === 'mexiko') {   // ungekaufter Häuserblock: alte Backsteinhäuser mit Verkaufsbanner
        L.rects.forEach((r, i) => { roofHouse(b, r, 0, i + 3, { ruin: true }); if (i === 0) saleBanner(b, r); });
        pickGroup(b, { kind: 'land', id: k }); continue;
      }
      for (let q = 0; q < 70; q++) {
        const x = R0.x0 + 2 + rnd(q, k.length * 7) * (R0.x1 - R0.x0 - 4), z = R0.z0 + 2 + rnd(k.length * 3, q * 1.7) * (R0.z1 - R0.z0 - 4), y = heightAt(x, z), r = rnd(x, z);
        b.at(x, y, z, r * 6);
        if (r < 0.45) M.bush(b, r * 50); else if (r < 0.6) M.rock(b, r * 30); else if (r < 0.75) M.agave(b, r * 9);
        else { b.box(0, 0, 0, 0.6, 2 + r * 2, 0.6, 0x8a9a52); b.box(0.8, 0, 0.4, 0.5, 1.5 + r, 0.5, 0x9aa860); }
      }
      for (const [x, z] of [[R0.x0, R0.z0], [R0.x1, R0.z0], [R0.x0, R0.z1], [R0.x1, R0.z1]]) { const y = heightAt(x, z); b.boxM(x, y, z, 0.25, 1.4, 0.25, 0xeeeeee); b.boxM(x, y + 1, z, 0.3, 0.3, 0.3, 0xd02020); }
      const cx = (R0.x0 + R0.x1) / 2, cz = (R0.z0 + R0.z1) / 2;
      b.at(cx, heightAt(cx, cz), cz, 0.3); b.box(0, 0, 0, 1, 14, 1, 0x7a5a3a); b.box(0, 9, 0.8, 16, 6, 0.6, 0xff5a3c); b.box(0, 11, 1.15, 12, 1, 0.2, 0xffffff); b.box(0, 13, 1.15, 8, 1, 0.2, 0xffffff);
      pickGroup(b, { kind: 'land', id: k });
    }
    // Wohnhaus (immer)
    if (!MEX && !THAI) { sh('haus'); const b = new VB(), p = BASE.haus, A = u.anwesen ?? 0;
      if (A === 0) { b.at(p.x, Y, p.z, Math.PI / 2); M.adobeHouse(b, 36, 26, 2, 0xd4bd90, 101); b.at(p.x + 6, Y, p.z + 6, 0); M.pickup(b, 0xe8e4da); }
      else {
        // Hofplatz aus Stein
        b.boxM(p.x + 1, Y, p.z, A >= 2 ? 22 : 16, 0.08, A >= 2 ? 18 : 14, 0xd8c59a);
        if (A === 1) {
          b.at(p.x, Y, p.z, Math.PI / 2); M.adobeHouse(b, 44, 30, 2, 0xe0cca0, 102, { awning: 0x3a7a5a });
          b.box(-12, 24, -6, 14, 0.5, 12, 0xc0392b, 'm', { tilt: 0.06 }); for (const [x, z] of [[-18, -11], [-6, -11], [-18, -1], [-6, -1]]) b.box(x, 24, z, 0.5, 6, 0.5, 0x8a6440);
          b.at(p.x + 8, Y, p.z + 5, 0.1); M.pickup(b, 0xf2f2f2);
        } else {
          // Weiße Villa: Erdgeschoss mit Glasfront, zurückgesetztes Obergeschoss, Dachterrasse
          b.at(p.x, Y, p.z, Math.PI / 2);
          b.box(0, 0, 0, 52, 1.2, 36, 0xd8c59a);
          b.box(0, 1.2, -2, 48, 12, 30, 0xf2ece0);
          b.box(0, 3, 13.1, 40, 8, 0.4, 0x8fc4d8, 'g'); for (let x = -20; x <= 20; x += 8) b.box(x, 1.2, 13.3, 0.8, 12, 0.8, 0xf2ece0);
          b.box(-6, 13.2, -4, 32, 10, 22, 0xf2ece0); b.box(-6, 15, 7.1, 28, 6, 0.4, 0x8fc4d8, 'g');
          b.box(0, 13.2, -2, 50, 0.6, 32, 0xe0d8c8); b.box(-6, 23.2, -4, 34, 0.8, 24, 0xe0d8c8);
          b.box(14, 13.8, 8, 10, 0.5, 8, 0xff5a3c, 'm'); b.box(14, 13.8, 8, 0.4, 6, 0.4, 0x9a9a92, 'c');
          for (const x of [-22, 22]) b.box(x, 13.8, 12, 0.4, 3, 0.4, 0xfff0b0, 'e');
          // Pool mit Liegen vor dem Haus
          b.at(p.x + 11, Y, p.z, Math.PI / 2);
          b.box(0, 0, 0, 40, 1.4, 18, 0xe8e0d0); b.box(0, 0.4, 0, 36, 1.05, 14, 0x3fb6bf, 'g');
          for (let i = -2; i <= 2; i++) { b.box(i * 7, 1.4, 11, 3, 1, 7, 0xffffff); b.box(i * 7, 2.4, 13.5, 3, 1.4, 2, 0xffffff, 'm', { tilt: -0.6 }); }
          b.box(-17, 1.4, 11, 0.5, 8, 0.5, 0x9a9a92, 'c'); b.box(-17, 9, 11, 9, 0.4, 9, 0x2f5fa8);
          b.at(p.x + 7, Y, p.z + 9, 0); M.sportsCar(b, 0xc0392b);
          for (const [dx, dz, h] of [[-6, -9, 26], [6, -9, 30], [16, -7, 24], [16, 7, 28]]) { b.at(p.x + dx, Y, p.z + dz, dx); M.palm(b, h, dx + dz); }
          if (A >= 3) {
            // Hubschrauberlandeplatz, Brunnen, zweites Auto, Laternen
            const hx = -58, hz = -26;
            b.boxM(hx, Y, hz, 7, 0.25, 7, 0x2a2f3a); b.boxM(hx, Y + 0.25, hz, 6.4, 0.04, 6.4, 0xffffff); b.boxM(hx, Y + 0.25, hz, 5.8, 0.06, 5.8, 0x2a2f3a);
            b.boxM(hx - 1, Y + 0.3, hz, 0.4, 0.04, 2.6, 0xffffff); b.boxM(hx + 1, Y + 0.3, hz, 0.4, 0.04, 2.6, 0xffffff); b.boxM(hx, Y + 0.3, hz, 2, 0.04, 0.4, 0xffffff);
            for (const [ax, az] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]]) b.boxM(hx + ax, Y + 0.25, hz + az, 0.3, 0.2, 0.3, 0xfff0b0, 'e');
            b.at(hx, Y + 0.3, hz, 0.6); M.helicopter(b);
            b.at(p.x + 2, Y, p.z + 12, 0); b.box(0, 0, 0, 12, 2, 12, 0xe8e0d0); b.box(0, 2, 0, 10, 0.4, 10, 0x3fb6bf, 'g'); b.box(0, 0, 0, 2, 7, 2, 0xf2ece0); b.box(0, 7, 0, 4, 0.8, 4, 0xd8b04a, 'c');
            b.at(p.x + 7, Y, p.z - 9, Math.PI); M.sportsCar(b, 0x1a1a1a);
            for (let k = 0; k < 6; k++) { b.boxM(p.x + 14, Y, p.z - 10 + k * 4, 0.25, 2.2, 0.25, 0x2a2a2a); b.boxM(p.x + 14, Y + 2.2, p.z - 10 + k * 4, 0.5, 0.5, 0.5, 0xfff0b0, 'e'); }
          }
        }
      }
      pickGroup(b, { kind: 'building', id: 'haus' }); }

    // Lagerhalle: wächst mit der Stufe
    if (!MEX && !THAI) {
      sh('lager'); const b = new VB(), p = BASE.lager, L = Math.min(5, u.lager);
      const w = [24, 32, 40, 48, 56, 64][L], d = [20, 26, 32, 40, 44, 48][L], h = [12, 14, 16, 20, 22, 24][L];
      b.at(p.x, Y, p.z, Math.PI / 2);
      b.box(0, 0, 0, w + 1, 1, d + 1, 0x8a6a44);
      b.box(0, 0, 0, w, h, d, L >= 2 ? 0xc2a06a : M.K.trunk2);
      for (let x = -w / 2 + 2; x < w / 2; x += 3) b.box(x, 0, d / 2 + 0.15, 0.4, h, 0.3, 0x7a5a3a);
      b.box(0, 0, d / 2 + 0.25, 10, 10, 0.4, 0x6a4a2e);
      b.box(0, h, 0, w + 2, 1, d + 2, L >= 2 ? 0x9a9a92 : 0x7a5a3a, L >= 2 ? 'c' : 'm');
      b.box(0, h + 1, 0, w - 2, 2, d / 2, L >= 2 ? 0x9a9a92 : 0x7a5a3a, L >= 2 ? 'c' : 'm', { tilt: 0 });
      for (let i = 0; i < 2 + L * 2; i++) { b.box(-w / 2 - 3, i * 0 + (i % 2) * 3, -d / 2 + 3 + Math.floor(i / 2) * 4.5, 4, 3, 4, 0x9a7a58); }
      if (L >= 3) { b.box(w / 2 + 6, 0, 0, 8, 5, 10, 0xe8e4da); b.box(w / 2 + 6, 5, 0, 8.4, 0.4, 10.4, 0x3a6ab0); }
      pickGroup(b, { kind: 'building', id: 'lager' });
    }
    // Trockenhaus
    if (!MEX && !THAI) {
      sh('trockner'); const b = new VB(), p = BASE.trockner, L = Math.min(2, u.trockner);
      b.at(p.x, Y, p.z, Math.PI / 2);
      if (L === 0) { b.box(0, 0, 0, 14, 0.5, 10, 0x9a8a6a); for (const [x, z] of [[-6, -4], [6, -4], [-6, 4], [6, 4]]) b.box(x, 0, z, 0.8, 7, 0.8, 0x7a5a3a); b.box(0, 7, 0, 15, 0.5, 11, 0xd8c59a); }
      else {
        const w = L === 1 ? 26 : 38;
        b.box(0, 0, 0, w, 10, 16, 0x9a7a58);
        for (let x = -w / 2 + 1.5; x < w / 2; x += 2) b.box(x, 1, 8.1, 1, 8, 0.3, 0x7a5a3a);
        b.box(0, 10, 0, w + 2, 1, 18, 0x8a6440); b.box(0, 11, 0, w, 3, 10, 0x8a6440);
        if (L === 2) { b.box(w / 2 - 4, 14, 0, 3, 4, 3, 0x9a9a92, 'c'); b.box(-w / 2 + 4, 14, 0, 3, 4, 3, 0x9a9a92, 'c'); }
      }
      pickGroup(b, { kind: 'building', id: 'trockner' });
    }
    // Werkstatt + Traktor
    if (!MEX && !THAI) {
      sh('werkstatt'); const b = new VB(), p = BASE.werkstatt, L = Math.min(2, u.werkstatt);
      b.at(p.x, Y, p.z, 0);
      if (L === 0) { b.box(0, 0, 0, 12, 7, 10, 0x9a7a58); b.box(0, 7, 0, 13, 0.6, 11, 0x7a5a3a); b.box(0, 0, 5.2, 6, 5, 0.3, 0x3a2a20); }
      else {
        M.adobeHouse(b, L === 1 ? 24 : 34, 20, 1, 0xc2a06a, 55);
        b.box(0, 0, 10.2, 12, 9, 0.4, 0x6a6a6a, 'c'); b.box(0, 12, 0, (L === 1 ? 26 : 36), 0.6, 22, 0x9a9a92, 'c');
        b.at(p.x - 10, Y, p.z + 3, 0.3); M.tractor(b);
        if (L === 2) { b.at(p.x, Y, p.z - 7, Math.PI / 2); M.truck(b, 0xd8a040, 0x8a6440); }
      }
      pickGroup(b, { kind: 'building', id: 'werkstatt' });
    }
    // Unterkünfte
    if (!MEX && !THAI) {
      sh('unterkunft'); const b = new VB(), p = BASE.unterkunft, L = Math.min(4, u.unterkunft);
      b.at(p.x, Y, p.z, 0);
      if (L === 0) { b.box(0, 0, 0, 18, 0.4, 12, 0xbd9a62); b.box(-4, 0, 0, 7, 6, 8, 0xe8dcc0); b.box(-4, 6, 0, 0.4, 2, 0.4, 0x7a5a3a); b.box(5, 0, 0, 7, 6, 8, 0xd8c070); }
      else { M.adobeHouse(b, L === 1 ? 28 : 40, 18, L, 0xd8c59a, 66); b.box(0, 0, 12, 10, 0.4, 6, 0xc8ad7a); b.box(0, 0, 13, 8, 3, 2, 0x8a6440); }
      pickGroup(b, { kind: 'building', id: 'unterkunft' });
    }
    // Wasserturm (Bewässerung)
    if (!MEX && !THAI) {
      sh('bewaesserung'); const b = new VB(), p = BASE.bewaesserung, L = Math.min(2, u.bewaesserung);
      b.at(p.x, Y, p.z, 0);
      if (L === 0) { b.box(0, 0, 0, 6, 3, 6, 0xbd9a62); b.box(0, 3, 0, 4, 0.4, 4, 0x3fa0a8); b.box(3, 3, 0, 0.4, 5, 0.4, 0x7a5a3a); b.box(1.5, 8, 0, 3.4, 0.4, 0.4, 0x7a5a3a); }
      else {
        const hgt = L === 1 ? 20 : 28;
        for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) b.box(x, 0, z, 1, hgt, 1, 0x8a6a44);
        b.box(0, hgt * 0.5, 0, 9, 0.6, 9, 0x8a6a44);
        b.box(0, hgt, 0, 11, 9, 11, L === 2 ? 0xd8d6cc : 0x9a7a58, L === 2 ? 'c' : 'm');
        b.box(0, hgt + 9, 0, 8, 2, 8, 0xc0392b);
      }
      pickGroup(b, { kind: 'building', id: 'bewaesserung' });
    }
    // Koh Sawan: Thai-Versionen der Hofgebäude (gleiche Plätze, gleiche Stufen, eigenes Wachstum bis Stufe 30)
    if (THAI) {
      for (const [id, L] of [['haus', u.anwesen ?? 0], ['lager', u.lager ?? 0], ['trockner', u.trockner ?? 0], ['werkstatt', u.werkstatt ?? 0], ['unterkunft', u.unterkunft ?? 0], ['bewaesserung', u.bewaesserung ?? 0], ['presse', u.presse ?? 0]]) {
        if (id === 'presse' && !L) continue;
        sh(id); const b = new VB(); thaiBuilding(b, id, Y, L); pickGroup(b, { kind: 'building', id });
      }
    }
    // San Delgado: Stadtversionen der Hofgebäude (gleiche Plätze, gleiche Stufen)
    if (MEX && !PARIS) {
      const acc = BRAND_COLORS[s.brand?.col ?? 0] ?? 0xc0392b;
      for (const [id, L] of [['haus', u.anwesen ?? 0], ['lager', u.lager ?? 0], ['trockner', u.trockner ?? 0], ['werkstatt', u.werkstatt ?? 0], ['unterkunft', u.unterkunft ?? 0], ['bewaesserung', u.bewaesserung ?? 0], ['presse', u.presse ?? 0]]) {
        if (id === 'presse' && !L) continue;
        sh(id); const bp = id === 'presse' ? { x: BASE.presse.x + 2.5, z: BASE.presse.z } : BASE[id];   // Presse etwas abgerückt, sonst wächst sie in den Trockner
        const b = new VB(), dim = urbanBuilding(b, id, bp, Y, L, s, acc); if (id !== 'haus') { cityMilestones(b, bp.x, bp.z, Y, dim, L, acc); cityPlus(b, bp.x, bp.z, Y, dim, L, id === 'presse' ? 1 : -1); } pickGroup(b, { kind: 'building', id });
      }
    }
    // Haschpresse
    if (!MEX && !THAI && (u.presse ?? 0) > 0) {
      sh('presse'); const b = new VB(), p = BASE.presse, L = Math.min(2, u.presse);
      b.at(p.x, Y, p.z, 0);
      M.adobeHouse(b, L === 1 ? 20 : 26, 18, 1, 0xbd9a62, 88);
      b.box(0, 0, 9.2, 8, 8, 0.4, 0x3a2a20);
      b.at(p.x + (L === 1 ? 3.8 : 4.6), Y, p.z, 0);
      b.box(0, 0, 0, 5, 1, 5, 0x5a5a5a, 'c'); b.box(-1.8, 1, 0, 0.6, 7, 0.6, 0x9a9a92, 'c'); b.box(1.8, 1, 0, 0.6, 7, 0.6, 0x9a9a92, 'c');
      b.box(0, 7.5, 0, 5, 1, 2, 0x9a9a92, 'c'); b.box(0, 4.5, 0, 0.8, 3, 0.8, 0xc0c0b8, 'c'); b.box(0, 3.2, 0, 3.6, 0.8, 3.6, 0x7a7a72, 'c');
      for (let k = 0; k < (L === 1 ? 4 : 8); k++) b.box(-1 + (k % 2) * 2.2, 1 + Math.floor(k / 2) * 0.55, 3.8, 2, 0.5, 1.4, 0x5a3a22);
      if (L === 2) { b.at(p.x - 4, Y, p.z + 5, 0); b.box(0, 0, 0, 4, 3, 4, 0x8a6440); b.box(0, 3, 0, 4.4, 0.4, 4.4, 0x5a3a22); }
      pickGroup(b, { kind: 'building', id: 'presse' });
    }
    // Versandhaus des Online-Shops
    if (s.shop?.open && !PARIS) {
      sh('versand'); const b = new VB(), p = BASE.versand, L = s.shop.capacity ?? 0;
      const acc = parseInt((['#ff5a3c', '#2fb36a', '#3a7bff', '#b469ff', '#f4b23a', '#1d2433', '#e5484d', '#14b8a6', '#ec4899', '#84cc16'][s.shop.color] ?? '#ff5a3c').slice(1), 16);
      const fl = L >= 6 ? 3 : L >= 2 ? 2 : 1, top = Y + fl * 3;
      b.at(p.x, Y, p.z, Math.PI);
      M.adobeHouse(b, 22 + Math.min(3, L) * 4, 16, fl, 0xe8dcc0, 77);
      b.box(0, 0, 8.2, 8, 8, 0.4, 0x2a2f3a); b.box(0, 9, 8.4, 14, 2.4, 0.4, acc);
      b.box(-6, 0, 11, 8, 3, 5, 0x8a6440);
      for (let k = 0; k < 6 + L * 3; k++) b.box(-9 + (k % 4) * 2.2, 3 + Math.floor(k / 4) * 1.6, 11 + (k % 2) * 1.2 - 0.6, 1.8, 1.5, 1.8, k % 3 ? 0xc8a070 : 0xb89060);
      if (L >= 1) { b.at(p.x + 7, Y, p.z - 3, Math.PI / 2); M.pickup(b, 0xf2f2f2); }
      // Pizza-Versand: Roller vor dem Versandhaus, Kartonstapel und Schild
      if (s.shop.ship === 'pizza') {
        for (let k = 0; k < 3; k++) { b.at(p.x - 2 + k * 1.3, Y, p.z - 6.5, Math.PI); M.pizzaScooter(b, false); }
        b.at(p.x - 7.5, Y, p.z - 5, 0.2); M.pizzaBoxes(b, 6); b.at(p.x - 6.4, Y, p.z - 6.2, -0.3); M.pizzaBoxes(b, 4);
        b.at(0, 0, 0, 0, 1); b.boxM(p.x + 3.5, Y, p.z - 6.6, 0.15, 2.6, 0.15, 0x3a3a3a); b.boxM(p.x + 3.5, Y + 2.6, p.z - 6.6, 1.8, 1.2, 0.15, 0xd8382a); b.boxM(p.x + 3.5, Y + 2.9, p.z - 6.7, 0.9, 0.6, 0.05, 0xf0c040, 'e');
      }
      // Ausbaustufen 4–9
      if (L >= 4) { b.boxM(p.x - 6.5, Y, p.z, 3, 3.2, 4, 0xd8ccb0); b.boxM(p.x - 6.5, Y + 3.2, p.z, 3.3, 0.25, 4.3, 0x8a6440);
        b.boxM(p.x - 1, Y + 0.7, p.z - 3.2, 11, 0.25, 0.9, 0x3a3a3a); for (let x = p.x - 6; x <= p.x + 4; x += 2) { b.boxM(x, Y, p.z - 3.2, 0.15, 0.7, 0.8, 0x9a9a92, 'c'); b.boxM(x + 0.8, Y + 0.95, p.z - 3.2, 0.6, 0.45, 0.6, 0xc8a070); } }
      if (L >= 5) { b.boxM(p.x, Y + 2.8, p.z - 2.9, 9, 0.2, 2, acc); for (const x of [p.x - 4.3, p.x + 4.3]) b.boxM(x, Y, p.z - 3.8, 0.15, 2.8, 0.15, 0x2a2a2a); if (L < 12) { b.at(p.x + 9.5, Y, p.z + 3, Math.PI / 2); M.pickup(b, acc); } }
      if (L >= 7) { for (const x of [p.x - 2.5, p.x + 2]) { b.boxM(x, top + 0.5, p.z, 2, 1.6, 2, 0x9a9a92, 'c'); b.boxM(x, top + 2.1, p.z, 0.6, 1, 0.6, 0x5a5a5a, 'c'); } b.boxM(p.x - 5, top - 1.5, p.z - 1.5, 1, 0.8, 3, 0x9a9a92, 'c', { tilt: 0.5 }); }
      if (L >= 8) for (const x of [p.x - 3, p.x + 0.5, p.x + 3.4]) { b.boxM(x, top + 0.5, p.z + 1.1, 2.2, 0.1, 2.2, 0x2a2f3a); b.boxM(x, top + 0.6, p.z + 1.1, 1.6, 0.04, 0.3, 0xffffff); b.boxM(x, top + 0.6, p.z + 1.1, 0.3, 0.04, 1.6, 0xffffff); b.boxM(x, top + 0.7, p.z + 1.1, 0.8, 0.25, 0.8, 0x1d2433); b.boxM(x, top + 0.95, p.z + 1.1, 0.25, 0.12, 0.25, 0x3ccf7a, 'e'); }
      if (L >= 9) { b.boxM(p.x, top - 1.1, p.z - 2.15, 7, 0.9, 0.12, 0x1d2433); b.boxM(p.x, top - 0.95, p.z - 2.25, 6.4, 0.6, 0.06, acc, 'e'); for (const z of [p.z - 2.1, p.z + 2.1]) b.boxM(p.x, top + 0.45, z, 8.6, 0.1, 0.1, 0xfff0b0, 'e'); }
      if (L >= 10) versandBig(b, p, Y, top, L, acc);
      pickGroup(b, { kind: 'shop' });
    }
    // Tiefbrunnen mit Wasserbecken (Technik-Platz nördlich der Mauer)
    if ((u.brunnen ?? 0) > 0 && !PARIS) {
      const b = new VB(), p = BASE.brunnen, L = Math.min(3, u.brunnen), Yt = 3.5;
      b.at(p.x, Yt, p.z, 0);
      // Brunnenhaus mit Seilwinde
      b.box(0, 0, 0, 12, 4, 12, 0x9a9a92); b.box(0, 4, 0, 9, 0.5, 9, 0x2f7fa8, 'g');
      for (const [x, z] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) b.box(x, 4, z, 1, 9, 1, 0x7a5a3a);
      b.box(0, 13, 0, 13, 1, 13, 0x8a4a2a); b.box(0, 14, 0, 8, 2, 8, 0x8a4a2a); b.box(0, 10, 0, 10, 0.8, 0.8, 0x5a3a22);
      // Becken: wird mit der Stufe größer
      const bw = [0, 22, 32, 40][L], bd = [0, 14, 18, 22][L];
      b.at(p.x + 0.5, Yt, p.z + 6.5, 0);
      b.box(0, 0, 0, bw, 1.6, bd, 0x3fa0c8, 'g');
      for (const sg of [-1, 1]) { b.box(0, 0, sg * (bd / 2 + 0.5), bw + 2, 2.4, 1, 0xbdb6a4); b.box(sg * (bw / 2 + 0.5), 0, 0, 1, 2.4, bd, 0xbdb6a4); }
      if (L >= 2) { b.at(p.x - 6, Yt, p.z + 1, 0); b.box(0, 0, 0, 8, 7, 7, 0xc2a06a); b.box(0, 7, 0, 9, 0.6, 8, 0x9a9a92, 'c'); b.box(4.2, 2, 0, 0.4, 2, 2, 0x3a3a3a); }
      if (L >= 3) { b.at(p.x - 7, Yt, p.z - 7, 0); for (const z of [-3, 3]) { b.box(0, 0, z, 6, 12, 6, 0xd8d6cc, 'c'); b.box(0, 12, z, 4, 1, 4, 0x3a6ab0); } }
      if (MEX) cityPlus(b, p.x, p.z, Yt, { w: 3, d: 3, top: Yt + 4, col: 0x99978c, small: true }, u.brunnen);
      pickGroup(b, { kind: 'building', id: 'brunnen' });
    }
    // Solarfeld: Reihen mit Paneelen, ab Stufe 3 Batteriecontainer
    if ((u.solar ?? 0) > 0 && !PARIS) {
      const b = new VB(), p = BASE.solar, L = Math.min(3, u.solar), Yt = 3.5, rows = [0, 2, 4, 6][L];
      for (let r = 0; r < rows; r++) for (let c = 0; c < 4; c++) {
        b.at(p.x - 9 + c * 6, Yt, p.z + 8 - r * 4.2, 0);   // 2 m Abstand zum Brunnenhaus
        b.box(-6, 0, 0, 0.6, 3, 0.6, 0x8a8a84, 'c'); b.box(6, 0, 0, 0.6, 3, 0.6, 0x8a8a84, 'c');
        b.box(0, 3, 0, 22, 0.4, 9, 0x1f3a78, 'g', { tilt: -0.45 });
        for (let k = -1; k <= 1; k++) b.box(k * 7.3, 3.3, 0, 0.3, 0.2, 9, 0xb8c4e0, 'c', { tilt: -0.45 });
      }
      b.at(p.x + 11, Yt, p.z + 12, 0); b.box(0, 0, 0, 6, 6, 5, 0xe8e4da); b.box(0, 6, 0, 6.4, 0.4, 5.4, 0x9a9a92, 'c'); b.box(3.1, 3, 0, 0.2, 1, 1, 0x3cff7a, 'e');
      if (L >= 3) { b.at(p.x + 11, Yt, p.z, 0); b.box(0, 0, 0, 9, 9, 22, 0x3a6a4a); b.box(4.6, 6, 0, 0.2, 1, 3, 0xf4cc4a, 'e'); }
      if (MEX) cityPlus(b, p.x + 13.75, p.z + 3, Yt, { w: 2.2, d: 5, top: Yt + 2.25, col: 0x3a6a4a, small: true }, u.solar);
      pickGroup(b, { kind: 'building', id: 'solar' });
    }
    // Fuhrpark östlich vom Tor
    if ((u.fuhrpark ?? 0) > 0 && !PARIS) {
      const b = new VB(), p = BASE.fuhrpark, L = u.fuhrpark;
      if (THEME === 'dschungel') { jungleFleet(b, p, Y, L); pickGroup(b, { kind: 'building', id: 'fuhrpark' }); }
      else {
      b.at(p.x, Y, p.z, 0);
      b.box(0, 0, 0, 62, 0.4, 100, 0x8a8478);
      for (let k = -2; k <= 2; k++) b.box(k * 12, 0.4, -20, 0.5, 0.1, 30, 0xe8e4da);
      const cars = [[-18, 0xe8e4da], [-6, 0xb83a2a]];
      for (const [x, c] of cars) { b.at(p.x + x * 0.25, Y + 0.1, p.z - 5, 0); M.pickup(b, c); }
      if (L >= 2) {
        b.at(p.x + 1.5, Y + 0.1, p.z - 5, 0); M.truck(b, 0x3a6ab0, 0x8a6440); b.at(p.x + 4.5, Y + 0.1, p.z - 5, 0); M.truck(b, 0xd8a040, 0x9a7a58);
        b.at(p.x, Y, p.z + 6, 0); M.adobeHouse(b, 40, 22, 1, 0xc2a06a, 44); b.box(-8, 0, 11.2, 12, 9, 0.4, 0x6a6a6a, 'c'); b.box(8, 0, 11.2, 12, 9, 0.4, 0x6a6a6a, 'c');
      }
      if (L >= 3) {
        b.at(p.x + 5.5, Y, p.z + 3, 0); b.box(0, 0, 0, 6, 0.4, 14, 0xbdb6a4); b.box(0, 0.4, 0, 3, 5, 3, 0xd02020); b.box(0, 5.4, 0, 3.4, 0.6, 3.4, 0x2a2a2a);
        b.box(0, 0, -9, 2, 14, 2, 0xd8d6cc, 'c'); b.box(0, 14, -9, 8, 3, 1, 0xd02020); b.box(0, 14.8, -8.4, 6, 1.4, 0.2, 0xfff4c0, 'e');
        b.at(p.x - 5.5, Y + 0.1, p.z + 3, Math.PI); M.truck(b, 0x2a2f3a, 0x7a7a72);
      }
      pickGroup(b, { kind: 'building', id: 'fuhrpark' });
      }
    }
    // Landepiste mit Hangar und Frachtflieger (Fuhrpark Stufe 4)
    if ((u.fuhrpark ?? 0) >= 4 && !PARIS) {   // Saint-Valéry: kein Flugfeld in der Stadt
      const b = new VB(), Yp = 2.5, cz = -44;
      b.boxM(-224, Yp, cz, 80, 0.12, 11, 0x4a4a4c);
      for (let x = -260; x <= -190; x += 7) b.boxM(x, Yp + 0.12, cz, 3.5, 0.02, 0.35, 0xf2f2ee);
      for (const x of [-263, -185]) for (let k = -2; k <= 2; k++) b.boxM(x, Yp + 0.12, cz + k * 1.8, 0.6, 0.02, 1, 0xf2f2ee);
      for (let x = -262; x <= -186; x += 6) for (const z of [cz - 5.8, cz + 5.8]) { b.boxM(x, Yp, z, 0.3, 0.5, 0.3, 0x3a3a3a); b.boxM(x, Yp + 0.5, z, 0.35, 0.25, 0.35, 0xfff0b0, 'e'); }
      b.boxM(-205, Yp, -55, 20, 0.1, 9, 0x6a6a68);   // Vorfeld
      b.at(-196, Yp, -59, 0); b.box(0, 0, 0, 44, 22, 30, 0xb8b4aa); b.box(0, 22, 0, 46, 3, 32, 0x8a8a84, 'c'); b.box(0, 0, 15.2, 34, 18, 0.4, 0x6a6a6a, 'c');
      b.box(-26, 0, 0, 6, 24, 6, 0xd8d6cc); b.box(-26, 24, 0, 8, 4, 8, 0x2a3550, 'g'); b.box(-26, 28, 0, 0.4, 6, 0.4, 0xc0c0c0, 'c'); b.box(-26, 34, 0, 1.2, 1.2, 1.2, 0xff3a3a, 'e');
      b.at(-182, Yp, -54, 0); b.box(0, 0, 0, 0.6, 18, 0.6, 0xd8d6cc, 'c'); b.box(-2.5, 16, 0, 5, 1.6, 1.6, 0xff8a2a);
      b.at(-220, Yp, -54, -Math.PI / 2 + 0.2); M.cargoPlane(b);
      b.at(-214, Yp, -60.5, 0); for (let k = 0; k < 6; k++) b.box((k % 3) * 5, Math.floor(k / 3) * 4, 0, 4.4, 3.6, 4.4, 0xc8a070);
      pickGroup(b, { kind: 'building', id: 'fuhrpark' });
    }
    // Nachtclub in Taziri
    if (PARIS) { clubDyn = s.club?.owned ? buildConcert(mats, s) : null; if (clubDyn) { const pick = { kind: 'club' }; clubDyn.group.userData.pick = pick; clubDyn.group.traverse((o) => { o.userData.pick = pick; }); built.add(clubDyn.group); pickables.push(clubDyn.group); } else { const b = new VB(); buildConcertLot(b); pickGroup(b, { kind: 'club' }); } }
    else if (s.club?.owned) { clubDyn = buildClubModel(mats, s); const pick = { kind: 'club' }; clubDyn.group.userData.pick = pick; clubDyn.group.traverse((o) => { o.userData.pick = pick; }); built.add(clubDyn.group); pickables.push(clubDyn.group); }
    else { const b = new VB(); buildClubLot(b); pickGroup(b, { kind: 'club' }); }
    // Gut El Mansouri nach dem Überfall: deine Flagge am Tor, Tor mit Brettern vernagelt
    if ((s.rival?.until ?? 0) > s.day && !PARIS) { const b = new VB(), gx = -122, gz = -100.4, y = heightAt(gx, gz + 2);
      b.boxM(gx + 6, y, gz + 1.5, 0.25, 8, 0.25, 0x9a9a92, 'c'); b.boxM(gx + 7.3, y + 6.6, gz + 1.5, 2.4, 1.4, 0.06, 0x1d2433); b.boxM(gx + 7.3, y + 7, gz + 1.52, 1.4, 0.5, 0.06, 0xff5a3c);
      for (const k of [-1, 0, 1]) b.boxM(gx, y + 1.2 + k * 0.9, gz, 4.6, 0.35, 0.15, 0x8a6440, 'm', { yaw: k * 0.08 });
      built.add(b.build(mats)); }
    // Residenz
    if (!PARIS) { const b = new VB();
      if (s.res?.owned) buildResidenz(b, s);
      else {
        for (const [cx, cz] of [[RES.x0, RES.z0], [RES.x1, RES.z0], [RES.x0, RES.z1], [RES.x1, RES.z1]]) { b.boxM(cx, RES.y, cz, 0.3, 1.6, 0.3, 0xd8c070); b.boxM(cx, RES.y + 1.6, cz, 0.35, 0.3, 0.35, 0xd8b04a); }
        for (const [x, z, w, d] of [[(RES.x0 + RES.x1) / 2, RES.z0, RES.x1 - RES.x0, 0.05], [(RES.x0 + RES.x1) / 2, RES.z1, RES.x1 - RES.x0, 0.05], [RES.x0, (RES.z0 + RES.z1) / 2, 0.05, RES.z1 - RES.z0], [RES.x1, (RES.z0 + RES.z1) / 2, 0.05, RES.z1 - RES.z0]]) b.boxM(x, RES.y + 1.3, z, w, 0.08, d, 0xd8b04a);
        b.at(RES.gate.x, RES.y, RES.gate.z - 3, 0); M.forSaleSign(b);
      }
      b.boxM(RES.gate.x, RES.y - 0.2, RES.gate.z + 3, 6, 0.25, 6, C.dirt[0]);
      pickGroup(b, { kind: 'res' }); }
    // Privat-Marina (Strand vor der Residenz)
    if (s.res?.owned && !PARIS) { const b = new VB();
      if ((s.marina?.level ?? 0) > 0) buildMarina(b, s);
      else { b.at(-154, heightAt(-154, 106), 106, 0); M.forSaleSign(b); for (const [x, z] of [[-160, 104], [-148, 104], [-160, 116], [-148, 116]]) b.boxM(x, heightAt(x, z), z, 0.3, 1.4, 0.3, 0xd8b04a); }
      pickGroup(b, { kind: 'marina' }); }
    // Außengelände
    const plotPts = [], estate = estateLayout(s);
    for (const [id, P] of Object.entries(PLOTS)) {
      const o = s.plots?.[id], b = new VB(), y = P.y, x0 = P.x - P.w / 2, x1 = P.x + P.w / 2, z0 = P.z - P.d / 2, z1 = P.z + P.d / 2;
      const gate = P.road.at(-1), gz = gate && Math.abs(gate[1] - P.z) > Math.abs(gate[0] - P.x) ? (gate[1] < P.z ? z0 : z1) : null, gx = gate && gz == null ? (gate[0] < P.x ? x0 : x1) : null;
      const merged = o && estate.connected.has(`plot:${id}`);
      if (PARIS) { parisPlot(b, P, o, plotPts, o?.strain ?? 'beldia'); pickGroup(b, { kind: 'plot', id }); continue; }   // Saint-Valéry: Grundstück = Pariser Haus
      if (!o && MEX) { cityPlot(b, P, null, plotPts); pickGroup(b, { kind: 'plot', id }); continue; }
      if (!o) {
        // Zu verkaufen: Pflöcke, Absperrband, Schild
        for (const [cx, cz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { b.boxM(cx, y, cz, 0.3, 1.6, 0.3, 0xd8c070); b.boxM(cx, y + 1.6, cz, 0.35, 0.3, 0.35, 0xff5a3c); }
        b.boxM(P.x, y + 1.3, z0, P.w, 0.08, 0.05, 0xff5a3c); b.boxM(P.x, y + 1.3, z1, P.w, 0.08, 0.05, 0xff5a3c); b.boxM(x0, y + 1.3, P.z, 0.05, 0.08, P.d, 0xff5a3c); b.boxM(x1, y + 1.3, P.z, 0.05, 0.08, P.d, 0xff5a3c);
        b.at(P.x, y, P.z, 0); M.forSaleSign(b);
        pickGroup(b, { kind: 'plot', id });
        continue;
      }
      // Amazonas: Außengelände am Fluss bekommen Steg und Bootsanleger (Logistik verlädt dort auf Frachtboote)
      const riverBoats = THEME === 'dschungel' && o.type && riverDock(b, P, o.level ?? 1, o.type === 'logistik') && o.type === 'logistik';
      // Straße vom Netz bis zum Tor (nur wenn das Grundstück nicht am Anwesen hängt)
      const pts = merged || !gate ? [] : [...P.road, gz != null ? [P.x, gz] : [gx, P.z]], tiles = new Set();
      for (let k = 0; k < pts.length - 1; k++) {
        const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az);
        for (let t = 0; t <= L; t += 0.8) { const px = ax + (bx - ax) * t / L, pz = az + (bz - az) * t / L;
          for (let dx = -2; dx <= 2; dx += 2) for (let dz = -2; dz <= 2; dz += 2) { const i = Math.floor((px + dx + HALF) / TILE), j = Math.floor((pz + dz + HALF) / TILE); const cx = -HALF + i * TILE + 1, cz = -HALF + j * TILE + 1; if (Math.hypot(cx - px, cz - pz) < 2.3) tiles.add(`${i}:${j}`); } }
      }
      for (const key of tiles) { const [i, j] = key.split(':').map(Number), cx = -HALF + i * TILE + 1, cz = -HALF + j * TILE + 1; if (waterAt(cx, cz) || inRegion(cx, cz, { x0, z0, x1, z1 })) continue; b.boxM(cx, heightAt(cx, cz), cz, TILE, 0.06, TILE, C.dirt[(i + j) & 1]); }
      if (MEX) { cityPlot(b, P, o, plotPts, o.strain ?? 'beldia'); pickGroup(b, { kind: 'plot', id }); continue; }
      if (THAI && o.type && o.type !== 'farm') { b.boxM(P.x, y, P.z, P.w, 0.05, P.d, 0xb9a682); if (thaiPlot(b, P, o)) { pickGroup(b, { kind: 'plot', id }); continue; } }
      // Kiesfläche (die Mauer kommt von der gemeinsamen Außenmauer)
      b.boxM(P.x, y, P.z, P.w, 0.05, P.d, 0x9a8a6a);
      const L = o.level;
      if (!o.type) { b.at(P.x, y, P.z, 0); b.box(0, 0, 0, 10, 0.4, 8, 0x8a6440); for (let k = 0; k < 4; k++) b.box(-3 + k * 2, 0.4, 0, 1.6, 1.6, 6, 0xc8a070); b.at(P.x + 5, y, P.z - 4, 0); M.forSaleSign(b); }
      else if (o.type === 'farm') {
        const st = strainOf(o.strain ?? 'beldia'), rgb = (c) => (Array.isArray(c) ? (Math.round(c[0] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[2] * 255) : c), leafA = rgb(st.tint), leafB = rgb(st.late ?? st.bud ?? st.tint), nf = Math.min(9, PLOT_TYPES.farm.levels[L - 1].fields), cols = 3, fw = (P.w - 8) / cols, fd = (P.d - 10) / 3;
        for (let k = 0; k < nf; k++) { const cx = x0 + 3 + fw / 2 + (k % cols) * fw, cz = z0 + 8 + fd / 2 + Math.floor(k / cols) * fd;
          b.boxM(cx, y, cz, fw - 1.4, 0.15, fd - 1.4, C.redSoil);
          // Echte Pflanzen wie auf dem Hof (Instanzen, wachsen täglich bis zur Lieferung um 16 Uhr)
          for (let pz = cz - fd / 2 + 1.4; pz < cz + fd / 2 - 0.9; pz += 1.6) for (let px = cx - fw / 2 + 1.2; px < cx + fw / 2 - 0.8; px += 1.3) plotPts.push([px + ((pz * 7) % 1) * 0.2, y + 0.15, pz, o.strain ?? 'beldia', L >= 4, plotPts.length]); }
        b.at(x0 + 7, y, z0 + 3.5, 0); M.adobeHouse(b, 22, 16, 1, 0xd8c59a, 13);
        if (THAI) thaiFarmPlot(b, P, L, x0, x1, z0, z1);
        else { b.at(x1 - 5, y, z0 + 3.5, 0); for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) b.box(x, 0, z, 0.8, 12, 0.8, 0x8a6a44); b.box(0, 12, 0, 9, 7, 9, 0x9a7a58); }
        if (L >= 2) { b.at(x1 - 12, y, z0 + 3.5, Math.PI / 2); M.tractor(b, 0x3a7a3a); }
        if (L >= 4) for (let k = 0; k < nf; k++) {   // Glasdächer über allen Feldern
          const cx = x0 + 3 + fw / 2 + (k % cols) * fw, cz = z0 + 8 + fd / 2 + Math.floor(k / cols) * fd, gw = fw - 1.2, gd = fd - 1.2;
          for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.boxM(cx + px * gw / 2, y, cz + pz * gd / 2, 0.15, 2.6, 0.15, 0xe8e8e8, 'c');
          if (L >= 6 && !THAI) b.boxM(cx, y + 2.4, cz, gw - 1, 0.1, 0.15, 0xff4fd8, 'e');
          b.boxM(cx, y + 2.6, cz, gw, 0.08, gd, 0xd8eef2, 'g'); b.boxM(cx, y + 0.1, cz - gd / 2, gw, 2.5, 0.06, 0xd8eef2, 'g'); b.boxM(cx, y + 0.1, cz + gd / 2, gw, 2.5, 0.06, 0xd8eef2, 'g');
        }
        if (L >= 5 && !THAI) { b.at(x1 - 5, y, z1 - 4, 0); b.box(0, 0, 0, 30, 14, 22, 0xe8e4da); b.box(0, 14, 0, 31, 1, 23, 0x3a6ab0); for (let k = -1; k <= 1; k++) b.box(k * 9, 15, 0, 4, 3, 4, 0x9a9a92, 'c'); }
        if (L >= 6 && !THAI) { for (const dz of [0, 4]) { b.at(x0 + 2.5, y, z1 - 3 - dz, 0); b.box(0, 0, 0, 12, 40, 12, 0xd8d6cc, 'c'); b.box(0, 40, 0, 8, 4, 8, 0x9a9a92, 'c'); } b.at(P.x, y, z0 + 0.6, 0); b.box(0, 8, 0, 40, 6, 1, 0x1d2433); b.box(0, 9, 0.6, 36, 4, 0.3, 0x6aff9a, 'e'); for (const dx of [-16, 16]) b.box(dx, 0, 0, 1, 8, 1, 0x5a5a5a, 'c'); }
      } else if (o.type === 'lager') {
        const L3 = Math.min(3, L), w = L >= 6 ? Math.round(P.w * 4 - 64) : [44, 64, 84][L3 - 1], d = L >= 6 ? Math.round(P.d * 4 - 50) : [32, 44, 56][L3 - 1], h = L >= 6 ? 40 : [16, 20, 26][L3 - 1];
        b.at(P.x, y, P.z + 1, 0); b.box(0, 0, 0, w + 2, 1, d + 2, 0x8a8478); b.box(0, 1, 0, w, h, d, 0xc2b8a4);
        for (let x = -w / 2 + 3; x < w / 2; x += 4) b.box(x, 1, d / 2 + 0.15, 0.4, h, 0.3, 0x8a8478);
        b.box(0, h + 1, 0, w + 2, 1, d + 2, 0x8a8a84, 'c'); for (let k = -1; k <= 1; k += 2) b.box(k * w / 4, 1, d / 2 + 0.3, 10, 11, 0.4, 0x5a5a5a, 'c');
        if (L >= 4) {   // zweite Halle hinten, Portalkran über den Containern
          b.at(P.x, y, z0 + 3.2, 0); b.box(0, 0, 0, P.w * 4 - 40, 18, 20, 0xb8b4aa); b.box(0, 18, 0, P.w * 4 - 38, 1, 22, 0x8a8a84, 'c');
          for (const dz of [-2, 12]) { b.at(x0 + 4.6, y, z1 - 5 - dz, 0); b.box(-9, 0, 0, 1.6, 40, 1.6, 0xf4b23a); b.box(9, 0, 0, 1.6, 40, 1.6, 0xf4b23a); b.box(0, 40, 0, 20, 2.4, 2, 0xf4b23a); }
          b.at(x0 + 4.6, y, z1 - 10, 0); b.box(0, 41, 0, 2, 2, 60, 0xf4b23a); b.box(0, 34, -4, 3, 4, 3, 0x2a2a2a);
        }
        if (L >= 5) { b.at(x1 - 3.5, y, P.z, 0); b.box(0, 0, 0, 12, 56, 12, 0xd8d6cc); for (let k = 4; k < 56; k += 6) b.box(0, k, 6.1, 10, 3, 0.2, 0x8fc4d8, 'g'); b.box(0, 56, 0, 13, 1, 13, 0x1d2433); }
        if (L >= 6) { b.at(P.x, y + h * 0.25 + 1.4, P.z + 1 + d * 0.125 + 0.2, 0); b.box(0, -4, 0, 60, 4, 0.4, 0x1d2433); b.box(0, -3.4, 0.25, 56, 2.8, 0.2, 0xe8c04a); }
        for (let k = 0; k < 2 + Math.min(3, L) * 2; k++) { b.at(x0 + 3 + (k % 2) * 3.2, y + Math.floor(k / 6) * 2.6, z1 - 5 - Math.floor(k / 2) % 3 * 6, 0); b.box(0, 0, 0, 10, 10, 22, [0xb83a2a, 0x2f5fa8, 0x3a7a3a][k % 3]); }
      } else if (o.type === 'ranch') {
        // Weide (auch in der Wüste grün bewässert), Zaun, Stallungen nach Stufe
        const pz0 = z0 + 9, GR = 0x6aa040, WD = 0x8a6440;
        b.boxM(P.x, y + 0.03, (pz0 + z1) / 2, P.w - 1, 0.05, z1 - pz0 - 1, GR);
        for (let x = x0 + 0.8; x <= x1 - 0.8; x += 2.5) { b.boxM(x, y, pz0, 0.2, 1.3, 0.2, WD); b.boxM(x + 1.25, y + 1, pz0, 2.5, 0.12, 0.08, WD); b.boxM(x + 1.25, y + 0.55, pz0, 2.5, 0.12, 0.08, WD); }
        b.boxM(x0 + 6, y, z1 - 2, 4, 0.6, 1, 0x7a7a72, 'c'); b.boxM(x0 + 6, y + 0.45, z1 - 2, 3.6, 0.1, 0.7, 0x3fa0c8, 'g');
        for (let k = 0; k < 3 + L; k++) b.boxM(x1 - 3 - (k % 3) * 1.6, y + Math.floor(k / 3) * 1, z1 - 2.5 - (Math.floor(k / 3) % 2) * 1.2, 1.4, 1, 1.4, 0xd8b860);
        if (L === 1) { b.boxM(x0 + 5, y, z0 + 4, 7, 0.2, 5, 0x9a8a6a); for (const [dx, dz] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) b.boxM(x0 + 5 + dx, y, z0 + 4 + dz, 0.25, 2.6, 0.25, WD); b.boxM(x0 + 5, y + 2.6, z0 + 4, 7.4, 0.25, 5.4, 0x9a7a58); }
        if (L >= 2) {   // roter Holzstall mit Satteldach, Silo
          b.at(x0 + 7, y, z0 + 4.2, 0); b.box(0, 0, 0, 40, 18, 22, 0xa83a2a); b.box(0, 18, 0, 41, 1, 23, 0xe8e0d0);
          b.box(0, 19, -6, 42, 1, 12, 0x5a3a2a, 'm', { tilt: 0.5 }); b.box(0, 19, 6, 42, 1, 12, 0x5a3a2a, 'm', { tilt: -0.5 });
          b.box(0, 0, 11.1, 14, 14, 0.3, 0x6a2a1e); b.box(0, 7, 11.25, 14, 0.6, 0.1, 0xf2ece0);
          b.at(x0 + 15.5, y, z0 + 4.2, 0); b.box(0, 0, 0, 10, 40, 10, 0xd8d6cc, 'c'); b.box(0, 40, 0, 8, 3, 8, 0x9a9a92, 'c');
        }
        if (L >= 3) { b.at(x0 + 20, y, z0 + 4.2, 0); b.box(0, 0, 0, 10, 46, 10, 0xb8b4aa, 'c'); b.box(0, 46, 0, 8, 3, 8, 0x9a9a92, 'c'); b.boxM(P.x, y, pz0 + 1.5, P.w - 6, 0.8, 0.8, 0x8a6440); }
        if (L >= 4) {   // Wagyu-Stall: modern, dunkles Dach, Laternen
          b.at(x1 - 9, y, z0 + 4.2, 0); b.box(0, 0, 0, 44, 16, 22, 0xf2ece0); b.box(0, 16, 0, 46, 1.4, 24, 0x2a2f3a); b.box(0, 3, 11.1, 36, 9, 0.3, 0x8fc4d8, 'g');
          for (let k = -2; k <= 2; k++) { b.box(k * 8, 13, 11.4, 1.6, 2, 1.6, 0xc0392b); b.box(k * 8, 13.4, 12.1, 1, 1.2, 0.2, 0xffd890, 'e'); }
        }
        if (L >= 5) { b.at(P.x, y, z0 + 4.2, 0); b.box(0, 0, 0, 26, 14, 20, 0xf4f4f0); b.box(0, 14, 0, 27, 1, 21, 0x3a6ab0); b.box(0, 9, 10.1, 20, 3, 0.3, 0x1d2433); b.box(0, 9.5, 10.3, 18, 2, 0.2, 0xff5a3c, 'e');
          for (const dx of [-8, 8]) b.box(dx, 15, 0, 5, 3, 5, 0x9a9a92, 'c'); b.at(P.x + 5, y, z0 + 8.2, Math.PI / 2); M.truck(b, 0xf2f2f2, 0xf2f2f2); }
        if (L >= 6) {   // Räucherei mit Schornstein, Rinderschinken unter dem Vordach
          const rx = x1 - 3.5, rz = (pz0 + z1) / 2;
          b.at(rx, y, rz, 0); b.box(0, 0, 0, 12, 14, 18, 0x8a6a4a); b.box(0, 14, 0, 13, 1, 19, 0x3a2a20); b.box(0, 15, -4, 3, 12, 3, 0x6a5a4a); b.box(0, 27, -4, 3.6, 1, 3.6, 0x2a2a2a);
          b.box(-7, 9, 0, 4, 0.5, 16, 0x5a3a2a); for (let k = -3; k <= 3; k++) { b.box(-7.5, 7, k * 2.2, 0.2, 2, 0.2, 0x2a2a2a); b.box(-7.5, 5, k * 2.2, 1.4, 2.6, 1.4, 0x8a3a24); }
          b.box(-6.2, 11, 0, 0.3, 2.4, 10, 0x1d2433); b.box(-6.4, 11.3, 0, 0.1, 1.8, 9, 0xffb84a, 'e');
        }
      } else if (o.type === 'logistik') {
        const L3 = Math.min(3, L), w = [52, 70, 88][L3 - 1];
        b.at(P.x, y, z0 + 8, 0); b.box(0, 0, 0, w, 18, 26, 0xe8e4da); b.box(0, 18, 0, w + 2, 1, 28, 0x3a6ab0);
        const docks = 2 + L3; for (let k = 0; k < docks; k++) { const dx = -w / 2 + 6 + k * (w - 12) / Math.max(1, docks - 1); b.box(dx, 2, 13.2, 7, 9, 0.4, 0x3a3a3a); b.box(dx, 0, 15, 8, 2, 4, 0x8a8478); }
        if (!riverBoats) for (let k = 0; k < Math.min(docks, 4); k++) { b.at(x0 + 6 + k * 8, y, P.z + 5, Math.PI); M.truck(b, [0xd8a040, 0x3a6ab0, 0xc0392b, 0xe8e4da][k], 0x9a9a92); }
        if (L >= 4) { b.at(x1 - 4, y, z1 - 8, 0); for (const dz of [-14, 14]) { b.box(-12, 0, dz, 2, 50, 2, 0xc0392b); b.box(12, 0, dz, 2, 50, 2, 0xc0392b); } b.box(0, 50, 0, 30, 3, 34, 0xc0392b); b.box(0, 44, 0, 4, 5, 4, 0x2a2a2a); }
        if (L >= 5) { b.at(P.x - 4, y, z1 - 4, 0); b.box(0, 0, 0, P.w * 4 - 60, 22, 22, 0xd8d6cc); b.box(0, 22, 0, P.w * 4 - 58, 1, 24, 0x3a6ab0); for (let k = 0; k < 5; k++) b.box(-30 + k * 15, 2, -11.2, 8, 10, 0.4, 0x3a3a3a); }
        for (let k = 0; k < L3 * 3; k++) { b.at(x1 - 4, y + Math.floor(k / 3) * 2.6, z1 - 4 - (k % 3) * 3.2, 0); b.box(0, 0, 0, 22, 10, 10, [0xb83a2a, 0x2f5fa8, 0x3a7a3a, 0xd8a040][k % 4]); }
      }
      pickGroup(b, { kind: 'plot', id });
    }
    // Pflanzen der Außenfarmen als Instanzen
    plotPlants = null;
    if (plotPts.length) {
      const n = plotPts.length, mkP = (geo, mat) => { const m = new THREE.InstancedMesh(geo.clone(), mat, n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; built.add(m); return m; };
      plotPlants = { pts: plotPts, p: mkP(plantGeo, plantMat), b: mkP(budGeo, budMat), h: mkP(hairGeo, hairMat), key: '' };
      updatePlotPlants(s, 0);
    }
    // Saint-Valéry: Betriebsgebäude als Pariser Stadthäuser; Meilensteine, Extras, Hofwege und Mauern entfallen (die Häuser zeigen den Ausbau)
    if (PARIS) {
      const acc = BRAND_COLORS[s.brand?.col ?? 0] ?? 0xa8323a;
      const lv = { haus: u.anwesen ?? 0, labor: s.lab?.level ?? 0, versand: s.shop?.open ? Math.max(1, s.shop.capacity ?? 0) : 0 };
      for (const id of PARIS_BUILDINGS) { const b = new VB(); parisBuilding(b, id, lv[id] ?? u[id] ?? 0, acc); pickGroup(b, id === 'versand' ? { kind: 'shop' } : { kind: 'building', id }); }
      built.add(st.build(mats));
      return true;
    }
    // Spätspiel-Meilensteine der Gebäude
    // Jeder Meilenstein landet beim eigenen Gebäude (Antippen wählt das Gebäude, Prüfung der Bauplätze sieht alles)
    {
      const rest = new VB(), parts = {}; let cur = rest;
      const B = new Proxy({}, { get: (_, k) => { const v = cur[k]; return typeof v === 'function' ? v.bind(cur) : v; } });
      const swap = (k) => { sh(k); cur = k ? (parts[k] ??= new VB()) : rest; };
      buildMilestones(B, s, BASE, Y, fieldRects(s), swap); swap(); buildMilestones20(B, s, BASE, Y, swap); swap(); setShift();
      const URBAN = new Set(['lager', 'bewaesserung', 'trockner', 'werkstatt', 'unterkunft', 'presse']);   // San Delgado: eigene Stadt-Meilensteine
      for (const [k, v] of Object.entries(parts)) if (!v.empty && !((MEX || THEME === 'thai') && URBAN.has(k))) pickGroup(v, k === 'versand' ? { kind: 'shop' } : { kind: 'building', id: k });
      if (!rest.empty) built.add(rest.build(mats));
    }
    // Terra Grande: Stufen 31–35 veredeln die Hülle der Hauptgebäude (bleibt im eigenen Grundriss)
    if (THEME === 'terra') {
      const ids = ['lager', 'trockner', 'werkstatt', 'unterkunft', 'bewaesserung', 'presse'], box = {};
      for (const g of pickables) { const pk = g.userData.pick; if (pk?.kind !== 'building' || !ids.includes(pk.id)) continue; g.updateWorldMatrix(true, true); g.traverse((m) => { if (!m.isMesh) return; m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); (box[pk.id] ??= q.clone()).union(q); }); }
      const ray = new THREE.Raycaster(), groups = (id) => pickables.filter((g) => g.userData.pick?.kind === 'building' && g.userData.pick.id === id);
      for (const id of ids) {
        const L = u[id] ?? 0, q = box[id]; if (L < 31 || !q) continue;
        const G = groups(id), b = new VB(), y0 = q.min.y, cx = (q.min.x + q.max.x) / 2, cz = (q.min.z + q.max.z) / 2;
        const hit = (o, d, far) => { ray.set(o, d); ray.far = far; const h = ray.intersectObjects(G, true).find((e) => e.object.material?.visible !== false); return h?.point ?? null; };
        const roofAt = (x, z) => hit(new THREE.Vector3(x, q.max.y + 2, z), new THREE.Vector3(0, -1, 0), q.max.y - y0 + 2)?.y ?? y0 + 3;
        // Wandflächen per Strahl finden: von außen auf jede Seite, in 1,1-m-Schritten, auf 1,5 m Höhe
        const faces = [];
        for (const [ax, sz, nx, nz] of [['x', q.min.z - 2, 0, 1], ['x', q.max.z + 2, 0, -1], ['z', q.min.x - 2, 1, 0], ['z', q.max.x + 2, -1, 0]]) {
          const [lo, hi] = ax === 'x' ? [q.min.x, q.max.x] : [q.min.z, q.max.z];
          for (let t = lo + 0.8; t < hi - 0.6; t += 1.1) { const o = ax === 'x' ? new THREE.Vector3(t, y0 + 1.5, sz) : new THREE.Vector3(sz, y0 + 1.5, t); const p = hit(o, new THREE.Vector3(nx, 0, nz), (ax === 'x' ? q.max.z - q.min.z : q.max.x - q.min.x) / 2 + 2); if (p) faces.push({ x: p.x, z: p.z, nx: -nx, nz: -nz, side: nz ? (nz > 0 ? 'n' : 's') : 'w', along: ax }); }
        }
        for (const f of faces) {
          const w = f.along === 'x' ? 1.12 : 0.3, d = f.along === 'x' ? 0.3 : 1.12, ox = f.nx * 0.15, oz = f.nz * 0.15;
          b.boxM(f.x + ox, y0, f.z + oz, w, 1.0, d, 0x9a8f7a);                                                               // 31: Natursteinsockel
          const top = roofAt(f.x - f.nx * 0.5, f.z - f.nz * 0.5);
          if (L >= 32 && top - y0 > 2.6) b.boxM(f.x + f.nx * 0.06, y0 + 1.0, f.z + f.nz * 0.06, f.along === 'x' ? 0.14 : 0.08, top - y0 - 1.3, f.along === 'x' ? 0.08 : 0.14, 0x9a6a3e);   // 32: Holzlamellen
          if (L >= 33 && f.along === 'x') { b.boxM(f.x + f.nx * 0.85, y0, f.z + f.nz * 0.85, 1.12, 0.5, 0.8, 0x8a8478); b.boxM(f.x + f.nx * 0.85, y0 + 0.5, f.z + f.nz * 0.85, 0.8, 0.45 + (Math.round(f.x) % 3) * 0.12, 0.6, (Math.round(f.x) & 1) ? 0x4f8a3a : 0x5f9a42); }   // 33: Pflanzbeete
          if (L >= 35 && top - y0 > 2.6) b.boxM(f.x + f.nx * 0.1, top - 0.45, f.z + f.nz * 0.1, f.along === 'x' ? 1.12 : 0.2, 0.45, f.along === 'x' ? 0.2 : 1.12, 0xb8733a, 'c');   // 35: Kupferkante
        }
        if (L >= 34) {   // 34: Glas-Vordach an der Südseite, in der Mitte der Fassade
          const sf = faces.filter((f) => f.side === 's'); if (sf.length >= 4) { const m = sf.slice(Math.floor(sf.length / 2) - 2, Math.floor(sf.length / 2) + 2), zf = Math.max(...m.map((f) => f.z)), xa = m[0].x, xb = m[m.length - 1].x;
            b.boxM((xa + xb) / 2, y0 + 3.1, zf + 0.9, xb - xa + 1.2, 0.12, 1.8, 0x9ad0e0, 'g'); for (const x of [xa - 0.4, xb + 0.4]) b.boxM(x, y0, zf + 1.65, 0.14, 3.1, 0.14, 0x3a3a3a); }
        }
        void cx; void cz;
        pickGroup(b, { kind: 'building', id });
      }
    }
    // Sichtbare Extras
    const X = new Set(s.ext ?? []);
    if (X.size) {
      sh('lager'); const b = new VB(), pl = BASE.lager, L = Math.min(5, u.lager), hh = [12, 14, 16, 20, 22, 24][L] * 0.25, dd = [20, 26, 32, 40, 44, 48][L] * 0.25 / 2;
      if (X.has('klima')) for (const z of [-3, 0, 3]) { b.boxM(pl.x + 1, Y + hh + 0.25, pl.z + z, 1.4, 0.9, 1.4, 0xd8d6cc, 'c'); b.boxM(pl.x + 1, Y + hh + 1.15, pl.z + z, 1, 0.1, 1, 0x3a3a3a); }
      if (X.has('stapler')) { b.at(pl.x + dd + 3, Y, pl.z + 4, Math.PI / 2); b.box(0, 0, 0, 5, 3, 7, 0xf4b23a); b.box(0, 3, -1, 4.6, 4, 0.3, 0x2a2a2a); b.box(-1.8, 0, 4.4, 0.4, 9, 0.6, 0x5a5a5a, 'c'); b.box(1.8, 0, 4.4, 0.4, 9, 0.6, 0x5a5a5a, 'c'); b.box(0, 0.6, 6, 4.4, 0.4, 3, 0x5a5a5a, 'c'); b.box(0, 1, 6, 4, 3, 3, 0xc8a070); }
      if (X.has('keller')) { b.boxM(pl.x + dd + 2, Y, pl.z - 6, 2.4, 0.25, 2, 0x5a5a5a, 'c'); b.boxM(pl.x + dd + 2, Y + 0.25, pl.z - 6, 0.2, 0.15, 1.6, 0x9a9a92, 'c'); }
      if (X.has('hochregal')) { b.boxM(pl.x - dd - 2.2, Y, pl.z, 3.6, hh * 0.8, 8, 0xc2a06a); b.boxM(pl.x - dd - 2.2, Y + hh * 0.8, pl.z, 4, 0.3, 8.4, 0x9a9a92, 'c'); }
      if (X.has('verpackung')) { b.boxM(pl.x + dd + 1, Y, pl.z - 2, 1.2, 1.2, 6, 0x5a5a5a, 'c'); for (let k = 0; k < 4; k++) b.boxM(pl.x + dd + 1, Y + 1.2, pl.z - 4.5 + k * 1.6, 0.8, 0.5, 0.8, 0xe8e4da); }
      setShift();
      if (X.has('kameras')) for (const [x, z] of [[FARM.x0 + 1, FARM.z0 + 1], [FARM.x1 - 1, FARM.z0 + 1], [FARM.x0 + 1, FARM.z1 - 1], [FARM.x1 - 1, FARM.z1 - 1]]) { b.boxM(x, Y, z, 0.25, 5, 0.25, 0x5a5a5a, 'c'); b.boxM(x, Y + 5, z, 0.7, 0.45, 0.45, 0x2a2a2a); b.boxM(x, Y + 5.1, z + 0.25, 0.12, 0.12, 0.05, 0xff3a3a, 'e'); }
      if (X.has('hunde')) { const kx = FARM.x1 - 6, kz = FARM.gate.z + 8; b.boxM(kx, Y, kz, 3, 2, 2.4, 0x8a6440); b.boxM(kx, Y + 2, kz, 3.4, 0.3, 2.8, 0x6a4a2e); b.boxM(kx, Y, kz + 1.21, 1, 1.2, 0.05, 0x2a1a10); }
      sh('unterkunft'); const pu = BASE.unterkunft;
      if (X.has('kantine')) { b.boxM(pu.x - 12.5, Y, pu.z + 6, 6, 3, 4.6, 0xe8dcc0); b.boxM(pu.x - 12.5, Y + 3, pu.z + 6, 6.4, 0.3, 5, 0xc0392b); for (let k = 0; k < 3; k++) { b.boxM(pu.x - 14.5 + k * 2, Y, pu.z + 9.6, 1.4, 0.8, 0.9, 0x8a6440); } }
      if (X.has('hof')) for (let k = 0; k < 3; k++) { const x = pu.x - 8 + k * 4; b.boxM(x, Y, pu.z + 10, 0.2, 3.2, 0.2, 0x8a6440); b.boxM(x + 1.5, Y + 3.2, pu.z + 10.5, 3.6, 0.08, 3, [0xf4cc4a, 0xe8e4da, 0x3a8a5a][k]); }
      sh('werkstatt'); const pw = BASE.werkstatt;
      if (X.has('notstrom')) { b.boxM(pw.x + 6, Y, pw.z - 4, 3, 2, 1.8, 0x3a6a4a); b.boxM(pw.x + 6, Y + 2, pw.z - 4.4, 0.3, 1.2, 0.3, 0x5a5a5a, 'c'); }
      if (X.has('ersatz')) for (let k = 0; k < 3; k++) b.boxM(pw.x - 7, Y + k * 0.7, pw.z - 4, 2.4, 0.6, 1.4, [0x9a9a92, 0x5a5a5a, 0xb83a2a][k], 'c');
      sh('trockner'); const pt = BASE.trockner;
      if (X.has('ventilator')) for (const z of [-3, 3]) { b.boxM(pt.x, Y + 3.6, pt.z + z, 1.2, 0.6, 1.2, 0x9a9a92, 'c'); }
      if (X.has('glaeser')) for (let k = 0; k < 6; k++) b.boxM(pt.x + 5 + (k % 3) * 0.6, Y + Math.floor(k / 3) * 0.6, pt.z - 4, 0.45, 0.55, 0.45, 0x9ad0c0, 'g');
      sh('presse'); if (X.has('siebe') && (u.presse ?? 0) > 0) { const pp = BASE.presse; b.boxM(pp.x - 5, Y, pp.z + 3, 2, 1, 1.4, 0x8a6440); b.boxM(pp.x - 5, Y + 1, pp.z + 3, 1.6, 0.1, 1.2, 0xc0c0b8, 'c'); }
      setShift(); if (!b.empty) built.add(b.build(mats));
    }
    // Eingang zum Untergrund-Labor: Betonhäuschen mit Stahltür, Lüftung, Antenne
    if ((s.lab?.level ?? 0) > 0) {
      sh('labor'); const b = new VB(), p = BASE.labor, L = s.lab.level;
      b.at(p.x, Y, p.z, Math.PI / 2);
      b.box(0, 0, 0, 16, 1, 14, 0x7a7a72); b.box(0, 1, -1, 12, 10, 10, 0x9a9a92); b.box(0, 11, -1, 13, 0.8, 11, 0x6a6a64);
      b.box(0, 1, 4.1, 6, 8, 0.4, 0x5a5a5a, 'c'); b.box(0, 9.4, 4.2, 6.4, 0.6, 0.3, 0xe8c04a);
      for (let k = 0; k < 5; k++) b.box(-2.5 + k * 1.25, 9.4, 4.35, 0.6, 0.6, 0.1, k % 2 ? 0x1d2433 : 0xe8c04a);
      b.box(-6, 1, 5, 2.4, 3 + L, 2.4, 0x8a8a84, 'c'); b.box(-6, 4 + L, 5, 3, 0.6, 3, 0x5a5a5a);
      b.box(4, 11.8, -3, 0.4, 8 + L * 2, 0.4, 0xc0c0c0, 'c'); b.box(4, 19.8 + L * 2, -3, 1.4, 0.4, 1.4, 0xff3a3a, 'e');
      b.box(3.6, 1, 4.3, 0.6, 0.6, 0.1, 0x3cff7a, 'e');
      pickGroup(b, { kind: 'building', id: 'labor' });
    }
    // Paletten unter dem Lagerbestand
    { sh('lager'); const b = new VB(); for (let pal = 0; pal < 3; pal++) { b.boxM(-39.02 + pal * 2.4, Y, -14.4, 2.1, 0.18, 3.4, 0x8a6440); for (let q = 0; q < 3; q++) b.boxM(-39.02 + pal * 2.4, Y, -15.8 + q * 1.4, 2.1, 0.05, 0.3, 0x6a4a30); } setShift(); built.add(b.build(mats)); }
    // Sicherung: EINE gemeinsame Außenmauer um Hof, gekauftes Land und Residenz – innere Mauern entfallen, Tore wo Wege hinausführen
    if (!PARIS) {   // Saint-Valéry: die Häuserblocks selbst bilden den Rand
      const b = new VB(), L = Math.min(2, u.sicherung), LS = u.sicherung, gate = FARM.gate, estate = !!s.res?.owned;
      const resReg = { x0: RES.x0, z0: RES.z0, x1: RES.x1, z1: RES.z1 };
      const lay = estateLayout(s), regs = lay.regs;
      const Lw = estate ? Math.max(1, L) : L;
      const hh = Lw === 0 ? (MEX ? 1.4 : 1.3) : Lw === 1 ? (estate ? 2.6 : 2.2) : LS >= 12 ? 4.4 : 3, col = MEX ? (LS >= 3 ? 0xe7dfca : 0xd68b80) : THAI ? (LS >= 21 ? 0xe9dfc6 : 0xb8ab8e) : estate || LS >= 3 ? 0xc8b48a : 0xc2a06a;
      const capC = estate ? RES_COLORS.accent[s.res.colors?.accent ?? 0][1] : col;
      const westX = Math.min(...regs.filter((r) => r.z0 <= -50 && r.z1 >= -50).map((r) => r.x0));
      // Öffnungen: [Mitte, halbe Breite, Seite]
      const gates = [];
      gates.push({ x: FARM.x1, z: gate.z, w: 5, side: 'e' });
      if (estate) { gates.push({ x: RES.gate.x, z: RES.z1, w: 4.4, side: 's' }); gates.push({ x: RES.service.x, z: RES.z1, w: 2, side: 's' }); }
      // Tore für Grundstücke, die nicht am Anwesen hängen (dort endet ihre Straße)
      for (const r of regs) if (r.plot && !lay.connected.has(r.id)) { const P = PLOTS[r.plot], g = P.road.at(-1); if (!g) continue;
        if (Math.abs(g[1] - P.z) > Math.abs(g[0] - P.x)) gates.push({ x: P.x, z: g[1] < P.z ? r.z0 : r.z1, w: 3, side: g[1] < P.z ? 'n' : 's', posts: true });
        else gates.push({ x: g[0] < P.x ? r.x0 : r.x1, z: P.z, w: 3, side: g[0] < P.x ? 'w' : 'e', posts: true }); }
      if ((u.brunnen ?? 0) > 0 || (u.solar ?? 0) > 0) gates.push({ x: -102.6, z: FARM.z0, w: 2.6, side: 'n', posts: true });
      if ((u.fuhrpark ?? 0) >= 4) gates.push({ x: westX, z: -50, w: 2.8, side: 'w', posts: true });
      const isGate = (x, z, nx, nz) => gates.some((g) => (g.side === 'e' && nx === 1 || g.side === 'w' && nx === -1 ? Math.abs(x - g.x) < 0.5 && Math.abs(z - g.z) < g.w : (g.side === 's' && nz === 1 || g.side === 'n' && nz === -1) && Math.abs(z - g.z) < 0.5 && Math.abs(x - g.x) < g.w));
      const groundY = (x, z) => (inRegion(x, z, resReg, 0.5) && estate ? RES.y : Math.min(heightAt(x, z), inRegion(x, z, LAND.hof.region, 0.5) ? Y : 99));
      const ranch = (R) => !!R.plot && s.plots?.[R.plot]?.type === 'ranch';
      regs.forEach((R0, ri) => {
        // Zwischenstück zweier Flächen: gemeinsamer Innenhof mit Kiesboden
        if (R0.link) for (let x = R0.x0 + 1; x < R0.x1; x += 2) for (let z = R0.z0 + 1; z < R0.z1; z += 2) b.boxM(x, groundY(x, z) + 0.01, z, 2.02, 0.06, 2.02, MEX ? 0x99978c : THAI ? 0xc9b896 : 0xb8a882);
        const edges = [[R0.x0, R0.z0, R0.x1, R0.z0, 0, -1], [R0.x0, R0.z1, R0.x1, R0.z1, 0, 1], [R0.x0, R0.z0, R0.x0, R0.z1, -1, 0], [R0.x1, R0.z0, R0.x1, R0.z1, 1, 0]];
        for (const [ax, az, bx, bz, nx, nz] of edges) {
          const len = Math.hypot(bx - ax, bz - az), steps = Math.max(1, Math.round(len / 2));
          for (let q = 0; q < steps; q++) {
            const t = (q + 0.5) / steps, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
            if (regs.some((o, oi) => oi !== ri && inRegion(x + nx * 1.2, z + nz * 1.2, o))) continue;      // gemeinsame Kante: keine innere Mauer
            if (isGate(x, z, nx, nz)) continue;
            if (waterAt(x, z) || channelAt(x, z) || (roadAt(x + nx * 2.5, z + nz * 2.5) && roadAt(x - nx * 2.5, z - nz * 2.5))) continue;   // Straßen und Wasser bleiben frei
            const y = groundY(x - nx * 0.5, z - nz * 0.5), along = nz !== 0, yl = Math.min(y, groundY(x + nx * 0.8, z + nz * 0.8)) - 0.15;   // Mauerfuß folgt dem Gelände
            if (ranch(R0)) {   // Rinderfarm: Weidezaun aus Holz statt Mauer
              if (q % 2 === 0) b.boxM(x, yl, z, 0.22, y - yl + 1.4, 0.22, 0x6a4a30);
              for (const ry of [0.55, 1.05]) b.boxM(x, y + ry, z, along ? len / steps + 0.05 : 0.1, 0.12, along ? 0.1 : len / steps + 0.05, 0x8a6440);
              continue;
            }
            if (Lw === 0 && MEX) { b.boxM(x, y, z, along ? len / steps + 0.05 : 0.4, 0.9, along ? 0.4 : len / steps + 0.05, col); if (q % 2 === 0) b.boxM(x, y + 0.9, z, 0.08, 0.6, 0.08, 0x2a2a2a); b.boxM(x, y + 1.45, z, along ? len / steps : 0.06, 0.06, along ? 0.06 : len / steps, 0x2a2a2a); }
            else if (Lw === 0) { if (q % 2 === 0) b.boxM(x, y, z, 0.25, hh, 0.25, 0x7a5a3a); b.boxM(x, y + 1, z, along ? len / steps : 0.08, 0.08, along ? 0.08 : len / steps, 0x5a4a34); }
            else {
              const th = LS >= 12 ? 1.2 : 0.6;
              b.boxM(x, yl, z, along ? len / steps + 0.05 : th, hh + (y - yl), along ? th : len / steps + 0.05, col);
              if (estate) b.boxM(x, y + hh, z, along ? len / steps + 0.1 : th + 0.15, 0.2, along ? th + 0.15 : len / steps + 0.1, capC);
              if (THAI) { b.boxM(x, y + hh, z, along ? len / steps + 0.06 : th + 0.7, 0.22, along ? th + 0.7 : len / steps + 0.06, 0xa65e3c); b.boxM(x, y + hh + 0.22, z, along ? len / steps + 0.06 : 0.35, 0.18, along ? 0.35 : len / steps + 0.06, 0x8c4a30); if (q % 5 === 2) b.boxM(x, y + 0.3, z, along ? 0.5 : th + 0.12, hh - 0.6, along ? th + 0.12 : 0.5, 0x9a8f74); }   // Ziegelkappe statt Zinnen, Pfeilervorlagen
              if (MEX && LS >= 23 && q % 3 === 1) b.boxM(x, y + hh, z, along ? len / steps * 0.8 : th + 0.3, 0.5, along ? th + 0.3 : len / steps * 0.8, 0x4a9a3a);
              if (MEX && LS >= 21 && q % 9 === 0) b.boxM(x + nx * (th / 2 + 0.05), y + hh - 0.5, z + nz * (th / 2 + 0.05), along ? len / steps : 0.08, 0.12, along ? 0.08 : len / steps, 0xfff0b0, 'e');
              if (MEX) { if (q % 9 === 4) b.boxM(x + nx * (th / 2 + 0.02), y + 0.4, z + nz * (th / 2 + 0.02), along ? len / steps * 3 : 0.04, hh - 0.8, along ? 0.04 : len / steps * 3, [0xe3bd63, 0x58a99e, 0x6595b6, 0xc0392b][(q + ri) % 4]); if (LS >= 3) b.boxM(x, y + hh, z, along ? len / steps : 0.08, 0.35, along ? 0.08 : len / steps, 0x7a7e82, 'c'); }
              else if (!THAI && LS >= 3) b.boxM(x, y + hh + (estate ? 0.2 : 0), z, along ? len / steps + 0.06 : th + 0.3, 0.22, along ? th + 0.3 : len / steps + 0.06, M.darker(col, 0.85));   // durchgehende Mauerkrone statt Zinnen
            }
          }
        }
        if (L === 2) for (const [x, z] of [[R0.x0, R0.z0], [R0.x1, R0.z0], [R0.x0, R0.z1], [R0.x1, R0.z1]]) {
          const inside = [[-1, -1], [1, -1], [-1, 1], [1, 1]].filter(([dx, dz]) => regs.some((o) => inRegion(x + dx, z + dz, o))).length;
          if (inside !== 1 && inside !== 3) continue;                                   // nur echte Außenecken
          if (regs.slice(0, ri).some((o) => [[R0.x0, R0.z0], [R0.x1, R0.z0], [R0.x0, R0.z1], [R0.x1, R0.z1]].length && Math.abs(o.x0 - x) + Math.abs(o.z0 - z) < 0.1 || Math.abs(o.x1 - x) + Math.abs(o.z0 - z) < 0.1 || Math.abs(o.x0 - x) + Math.abs(o.z1 - z) < 0.1 || Math.abs(o.x1 - x) + Math.abs(o.z1 - z) < 0.1)) continue;   // Ecke schon gebaut
          const y = groundY(x, z);
          // Eckpfeiler statt Ecktürmen: kräftiger Pfeiler mit Abdeckung in der Art der Mauer (alle Welten)
          if (ranch(R0)) { b.boxM(x, y, z, 0.35, 1.6, 0.35, 0x6a4a30); continue; }
          if (THAI) { b.boxM(x, y, z, 1.5, hh + 0.9, 1.5, 0x9a8f74); b.boxM(x, y + hh + 0.9, z, 2.2, 0.25, 2.2, 0xa65e3c); b.boxM(x, y + hh + 1.15, z, 1.4, 0.3, 1.4, 0xa65e3c); b.boxM(x, y + hh + 1.45, z, 0.6, 0.35, 0.6, 0x8c4a30); continue; }
          b.boxM(x, y, z, 1.3, hh + 0.8, 1.3, col); b.boxM(x, y + hh + 0.8, z, 1.6, 0.25, 1.6, MEX ? (LS >= 25 ? 0xc8a040 : 0x99978c) : capC);
        }
      });
      // Torpfeiler mit Laternen
      if (Lw > 0) {
        const x1 = FARM.x1;
        b.boxM(x1, Y, gate.z - 5.4, 1.2, hh + 1.2, 1.2, MEX ? col : 0xd4bd90); b.boxM(x1, Y, gate.z + 5.4, 1.2, hh + 1.2, 1.2, MEX ? col : 0xd4bd90);
        if (MEX) for (const sg of [-1, 1]) { for (let q = 0; q < 9; q++) b.boxM(x1 + 0.3, Y, gate.z + sg * (0.4 + q * 0.5), 0.08, hh - 0.2, 0.08, 0x2a2a2a); b.boxM(x1 + 0.3, Y + hh - 0.4, gate.z + sg * 2.5, 0.1, 0.1, 4.6, 0x2a2a2a); b.boxM(x1 + 0.3, Y + 0.3, gate.z + sg * 2.5, 0.1, 0.1, 4.6, 0x2a2a2a); }
        else { b.boxM(x1 + 0.3, Y, gate.z - 2.5, 0.3, hh - 0.2, 4.6, 0x6a4a2e); b.boxM(x1 + 0.3, Y, gate.z + 2.5, 0.3, hh - 0.2, 4.6, 0x6a4a2e); }
        for (const g of gates) {
          if (!g.posts && !(g.x === RES.service.x) && !(g.x === RES.gate.x && !s.res.parts.includes('tor'))) continue;
          const alongX = g.side === 'n' || g.side === 's';
          for (const sg of [-1, 1]) { const px = alongX ? g.x + sg * (g.w + 0.6) : g.x, pz = alongX ? g.z : g.z + sg * (g.w + 0.6), y = groundY(px - (g.side === 'w' ? -0.6 : 0), pz - (g.side === 's' ? 0.6 : g.side === 'n' ? -0.6 : 0));
            b.boxM(px, y, pz, 1.1, hh + 1, 1.1, 0xd4bd90); b.boxM(px, y + hh + 1, pz, 1.3, 0.25, 1.3, capC); b.boxM(px, y + hh + 1.25, pz, 0.45, 0.45, 0.45, 0xfff0b0, 'e'); }
        }
      }
      pickGroup(b, { kind: 'building', id: 'sicherung' });
    }
    // Private Wege zwischen den Teilen des Anwesens (Asphalt mit Laternen)
    {
      const b = new VB(), estate = !!s.res?.owned;
      const path = (pts, w, col, lamps) => {
        for (let k = 0; k < pts.length - 1; k++) {
          const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 1.6);
          for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, y = inRegion(x, z, LAND.hof.region, 0.5) ? Y : estate && inRegion(x, z, { x0: RES.x0, z0: RES.z0, x1: RES.x1, z1: RES.z1 }, 0.5) ? RES.y : heightAt(x, z);
            const ux = Math.abs(bx - ax) > Math.abs(bz - az);
            b.boxM(x, y + 0.03, z, ux ? 1.8 : w, 0.07, ux ? w : 1.8, (i & 1) ? col : col - 0x060606);
            if (lamps && i % 10 === 5) { const lx = ux ? x : x + w / 2 + 0.5, lz = ux ? z + w / 2 + 0.5 : z; b.boxM(lx, y, lz, 0.18, 2.6, 0.18, 0x2a2a2a); b.boxM(lx, y + 2.6, lz, 0.4, 0.4, 0.4, 0xfff0b0, 'e'); }
          }
        }
      };
      if (estate) path([[-124, 36], [-124, 26.3], [-102.6, 26.3], [-102.6, -4]], 2.6, 0x5a5a5c, true);   // Residenz ↔ Hof: zwischen den Feldern zur Hauptstraße
      if ((u.brunnen ?? 0) > 0 || (u.solar ?? 0) > 0) path([[-102.6, -8], [-102.6, -64], [-112, -66]], 2.6, 0x9a8a6a, false);   // Hof ↔ Technik
      if ((u.fuhrpark ?? 0) >= 4) { const regs = [LAND.hof.region, ...(s.land ?? []).map((k) => LAND[k].region)]; const wx = Math.min(...regs.filter((r) => r.z0 <= -50 && r.z1 >= -50).map((r) => r.x0)); path([[-106, -50], [wx, -50], [-186, -50], [-198, -54]], 3.2, 0x5a5a5c, true); }
      if (!b.empty) built.add(b.build(mats));
    }
    // Der Hof wächst mit: Steinwege und Laternen, Arbeiterlager vor dem Tor, Fahrzeuge und Fahnen
    {
      const n = s.fields.length, b = new VB();
      if (n >= 9 && !MEX) {
        const cx = -24, cz = -22;
        for (let k = 0; k < 3; k++) { b.at(cx + k * 5 - 5, Y, cz - (k % 2) * 3, 0.2 * k); b.box(0, 0, 0, 12, 0.4, 16, 0x8a6440); b.box(-3, 0.4, 0, 0.5, 9, 16, [0xd8c8a0, 0x6a8a5a, 0xc0a070][k], 'm', { tilt: 0 }); b.box(0, 7, 0, 13, 0.6, 16.4, [0xd8c8a0, 0x6a8a5a, 0xc0a070][k]); b.box(0, 0.4, 0, 11, 7, 15, [0xe8d8b0, 0x7a9a6a, 0xd0b080][k]); }
        b.at(cx, Y, cz + 9, 0); b.box(0, 0, 0, 4, 1, 4, 0x5a5a5a); b.box(0, 1, 0, 2, 1.2, 2, 0xff8a2a, 'e');
        for (let k = 0; k < 2; k++) { b.at(cx + 10, Y, cz - 6 + k * 6, 0); b.box(0, 0, 0, 1, 6, 1, 0x8a6440); b.box(0, 6, 0, 9, 9, 9, 0xe8e8e8, 'c'); b.box(0, 15, 0, 7, 1, 7, 0x3a6ab0); }
      }
      if (n >= 16) {
        if (!s.upgrades.fuhrpark) { b.at(-20, Y, -40, Math.PI / 2); M.truck(b, 0x3a6ab0, 0x8a6440); b.at(-20, Y, -47, Math.PI / 2); M.truck(b, 0xd8a040, 0x9a7a58); }
        for (const z of [-12, -16]) { b.boxM(-28, Y, z, 0.25, 9, 0.25, 0xd8d6cc, 'c'); b.boxM(-27, Y + 7, z, 1.8, 1.2, 0.08, 0xff5a3c); }
      }
      if (n >= 22 && !s.upgrades.fuhrpark) { b.at(-27, Y, -40, 0.4); M.sportsCar(b, 0x1a1a1a); b.at(-27, Y, -34, -0.3); M.pickup(b, 0x22252c); }
      if (!b.empty) built.add(b.build(mats));
    }
    // Firmenschild am Tor
    if (s.company) {
      const sb = new VB(), gx = FARM.x1 + 1.2, gz = FARM.gate.z - 7.6;
      sb.boxM(gx, Y, gz - 2.2, 0.3, 4.2, 0.3, 0x5a4a34); sb.boxM(gx, Y, gz + 2.2, 0.3, 4.2, 0.3, 0x5a4a34);
      sb.boxM(gx, Y + 2.4, gz, 0.2, 1.7, 5, 0x1d2433);
      built.add(sb.build(mats));
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 170;
      const g = cv.getContext('2d');
      g.fillStyle = '#192338'; g.fillRect(0, 0, 512, 170);
      g.fillStyle = '#ff5a3c'; g.fillRect(0, 150, 512, 20);
      g.fillStyle = '#eef2fb'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = 74; g.font = `800 ${fs}px system-ui, sans-serif`;
      while (g.measureText(s.company).width > 470 && fs > 30) { fs -= 4; g.font = `800 ${fs}px system-ui, sans-serif`; }
      g.fillText(s.company, 256, 76);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.6), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      plane.position.set(gx + 0.12, Y + 3.25, gz); plane.rotation.y = Math.PI / 2;
      built.add(plane);
    }
    // Umgebung: ein Schild je Gebäude (ab Stufe 3), ab Stufe 6 zwei Pflanzkübel – keine generischen Laternen, Poller oder Parkplätze
    {
      const boxes = new Map();
      for (const g of pickables) { const p = g.userData.pick; if (p?.kind !== 'building' || p.id === 'sicherung') continue; const bx = new THREE.Box3().setFromObject(g); if (!Number.isFinite(bx.min.x)) continue; const o = boxes.get(p.id); if (o) o.union(bx); else boxes.set(p.id, bx); }
      const all = [...boxes.values()], frs = fieldRects(s), R = MAIN_ROAD;
      const blocked = (x, z, pad = 0.6) => all.some((q) => x > q.min.x - pad && x < q.max.x + pad && z > q.min.z - pad && z < q.max.z + pad) || (x > R.x0 - 1.2 && x < R.x1 + 1.2 && z > R.z0 - 1.8 && z < R.z1 + 1.8) || frs.some((f) => Math.abs(x - f.x) < f.w / 2 + 0.8 && Math.abs(z - f.z) < f.d / 2 + 0.8) || !inRegion(x, z, LAND.hof?.region ?? { x0: FARM.x0, x1: FARM.x1, z0: FARM.z0, z1: FARM.z1 }) && !(s.land ?? []).some((k) => inRegion(x, z, LAND[k].region));
      const SIGN = { haus: 0xc0392b, lager: 0x2f6fc0, trockner: 0xd8a040, werkstatt: 0x6a6a6a, unterkunft: 0x3a8a5a, bewaesserung: 0x2f9ab8, presse: 0x8a4ab0, brunnen: 0x2f9ab8 };
      const env = new VB(); env.at(0, 0, 0, 0, 1); const taken = [];
      const put = (x, z, r, fn) => { if (blocked(x, z, r) || taken.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + r)) return false; taken.push([x, z, r]); fn(x, z); return true; };
      for (const [id, bx] of boxes) {
        const L = u[id] ?? 0; if (L < 3 || !SIGN[id]) continue;
        const c = [[bx.min.x - 1, bx.max.z + 1], [bx.max.x + 1, bx.max.z + 1], [bx.max.x + 1, bx.min.z - 1], [bx.min.x - 1, bx.min.z - 1]];
        // Schild am Weg (ab 3), ab 8 mit Leuchtrahmen
        for (const [x, z] of c) if (put(x, z, 0.8, (x, z) => { env.boxM(x, Y, z, 0.2, 2.2, 0.2, 0x3a3a3a); env.boxM(x, Y + 2.2, z, 1.6, 0.9, 0.12, SIGN[id]); env.boxM(x, Y + 2.35, z + 0.07, 1.1, 0.12, 0.02, 0xf2f2ee); env.boxM(x, Y + 2.6, z + 0.07, 0.8, 0.12, 0.02, 0xf2f2ee); })) break;
        // Pflanzkübel mit Blumen (ab 6)
        if (L >= 6) for (const [x, z] of [[(bx.min.x + bx.max.x) / 2 - 2, bx.max.z + 1.2], [(bx.min.x + bx.max.x) / 2 + 2, bx.max.z + 1.2]]) put(x, z, 0.8, (x, z) => { env.boxM(x, Y, z, 1.3, 0.6, 0.8, 0x9a8a70); env.boxM(x, Y + 0.6, z, 1.1, 0.08, 0.6, 0x3a2a1a); for (let q = 0; q < 4; q++) env.boxM(x - 0.4 + q * 0.27, Y + 0.68, z, 0.18, 0.3, 0.18, [0xff4f8a, 0xffb02a, 0xb469ff, 0x3a8a3a][q]); });
      }
      // San Delgado: Innenhof füllt sich mit Bänken, Bäumen, Café-Tischen und Wäscheleinen
      if (MEX) { const want = 6 + s.fields.length * 2; let k = 0;
        for (let gz = FARM.z0 + 5; gz < FARM.z1 - 3 && k < want; gz += 6.5) for (let gx = -100; gx < FARM.x1 - 3 && k < want; gx += 6.5) {
          const x = gx + (rnd(gx, gz) - 0.5) * 2, z = gz + (rnd(gz, gx) - 0.5) * 2;
          if (put(x, z, 1.6, (x, z) => patioItem(env, x, Y, z, k + Math.floor(rnd(x, z) * 5)))) k++;
        } }
      built.add(env.build(mats));
    }
    // Hauptstraße vom Tor zu den Feldern: Pflaster mit Bordstein, Allee aus Palmen und Laternen
    {
      const R = MAIN_ROAD, zc = (R.z0 + R.z1) / 2;
      if (MEX) {   // echte Stadtstraße: Asphalt, Mittellinie, Gehwege, Laternen, Bäume
        st.boxM((R.x0 + R.x1) / 2, Y, zc, R.x1 - R.x0, 0.07, R.z1 - R.z0, 0x48494b);
        for (let x = R.x0 + 2; x < R.x1; x += 4) st.boxM(x, Y + 0.07, zc, 1.6, 0.02, 0.18, 0xf2f2ee);
        for (const z of [R.z0 - 1, R.z1 + 1]) { st.boxM((R.x0 + R.x1) / 2, Y, z, R.x1 - R.x0, 0.18, 2, 0x99978c); st.boxM((R.x0 + R.x1) / 2, Y, z + (z < zc ? 0.95 : -0.95), R.x1 - R.x0, 0.2, 0.12, 0xd8d4c8); }
        for (let x = R.x1 - 5, k = 0; x > R.x0 + 3; x -= 9, k++) for (const z of [R.z0 - 1.5, R.z1 + 1.5]) {
          if (k % 2 === 0) { st.boxM(x, Y, z, 0.16, 4, 0.16, 0x2a2a2a); st.boxM(x, Y + 4, z + (z < zc ? 0.4 : -0.4), 0.16, 0.12, 0.9, 0x2a2a2a); st.boxM(x, Y + 3.75, z + (z < zc ? 0.8 : -0.8), 0.3, 0.25, 0.4, 0xffe2a0, 'e'); }
          else if (s.fields.length >= 4) { st.at(x, Y + 0.18, z, x, 0.25); tree(st); st.at(0, 0, 0, 0); }
        }
        // Zebrastreifen am Tor
        for (let q = 0; q < 6; q++) st.boxM(R.x1 - 2, Y + 0.08, R.z0 + 0.6 + q * 1.3, 2.4, 0.02, 0.6, 0xf2f2ee);
      } else {
      for (let x = R.x0; x < R.x1; x += 2) st.boxM(x + 1, Y, zc, 2, 0.07, R.z1 - R.z0, (Math.round(x / 2) & 1) ? 0xcfc2a4 : 0xc4b696);
      for (const z of [R.z0 - 0.2, R.z1 + 0.2]) st.boxM((R.x0 + R.x1) / 2, Y, z, R.x1 - R.x0, 0.14, 0.4, 0xe8e0d0);
      for (let x = R.x1 - 5, k = 0; x > R.x0 + 3; x -= 10, k++) for (const z of [R.z0 - 1.3, R.z1 + 1.3]) {
        if (k % 2 === 0) { st.boxM(x, Y, z, 0.2, 3.2, 0.2, 0x2a2a2a); st.boxM(x, Y + 3.2, z, 0.5, 0.45, 0.5, 0xfff0b0, 'e'); }
        else if (s.fields.length >= 5) { st.at(x, Y, z, x); M.palm(st, 20 + (k % 3) * 3, Math.round(x)); st.at(0, 0, 0, 0); }
      }
      }
    }
    built.add(st.build(mats));
    return true;
  }

  return { group, rebuild, updatePlants, pickables, plants, harvestFx, update, fieldCenter, anims, setLod };
}
