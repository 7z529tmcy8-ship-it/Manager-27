// Koh Sawan (Welt 9): Lkw-Terminal im Süden der Hafeninsel – Gegenstück zum Frachthafen (Karibik)
// und zum Güterbahnhof (San Delgado). 8 Stufen vom Betriebshof bis zum Logistikterminal Koh Sawan.
// Lkw holen die Ware über die Inselbrücken von der Farm (Zubringer), um 18 Uhr fährt die Sattelzug-Kolonne
// über die lange Brücke im Osten aufs Festland und kommt morgens leer zurück. Alles niedrig (≤ 8 m).
// Koordinaten in Metern; Gelände: PORT-Rechteck (x 186–270, z 186–240), Einfahrt Nord (x 206), Ausfahrt Ost (z 213).
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { PORT, ROADS, PORT_ROAD, heightAt, waterAt } from './map.js';
import { frame, hall, roofOn, lotusPond, pavilion, planter } from './thaibase.js';

const Y = PORT.y, ASPH = [0x55555a, 0x5a5a5f], LINE = 0xe8e2d0, CONC = 0xb9b2a0, DARK = 0x4e3624, TEAK = 0x94704b, WHITE = 0xf1ead8, CREAM = 0xe9dfc6;
const ROOF = 0xa65e3c, ROOF2 = 0x8c4a30, STEEL = 0x8a8e92;
export const TERM = { gateX: 206, exitZ: 213, laneZ: 226, laneE: 262, dockZ: 204.5, stallZ: 216, stalls: [218, 224.5, 231, 237.5, 244, 250.5, 257] };
const F0 = (b) => frame(b, { cx: 0, cz: 0, f: 1 }, Y);   // Rahmen in Weltmetern

/** Niedrige Thai-Lagerhalle: Steinsockel, helle Wände, Rolltore zur Rampe (Süden), flaches Ziegeldach mit ausgestellter Traufe */
function warehouse(b, x0, z0, w, d, h, docks, o = {}) {
  const cx = x0 + w / 2, cz = z0 + d / 2, side = o.north ? -1 : 1, wall = o.lux ? WHITE : CREAM;
  b.boxM(cx, Y, cz, w + 0.6, 0.6, d + 0.6, CONC);
  b.boxM(cx, Y + 0.6, cz, w, h - 0.6, d, wall);
  for (let x = x0; x <= x0 + w + 0.01; x += w / Math.max(1, Math.round(w / 5))) for (const z of [z0, z0 + d]) b.boxM(x, Y + 0.6, z, 0.4, h - 0.6, 0.4, DARK);
  b.boxM(cx, Y + h - 0.3, cz, w + 0.1, 0.3, d + 0.1, DARK);
  const fz = side > 0 ? z0 + d : z0;
  for (let k = 0; k < docks; k++) {   // Rolltore mit Rampenpuffern
    const x = x0 + (k + 0.5) * w / docks;
    b.boxM(x, Y + 0.6, fz + side * 0.04, 3, 3.4, 0.1, 0x8a8478); for (let q = 1; q < 6; q++) b.boxM(x, Y + 0.6 + q * 0.57, fz + side * 0.07, 3, 0.05, 0.08, 0x6e6a62);
    for (const s of [-1.7, 1.7]) b.boxM(x + s, Y + 0.6, fz + side * 0.25, 0.25, 0.6, 0.3, 0x2a2a2a);
  }
  // Fensterband oben (Oberlicht)
  for (let x = x0 + 2; x < x0 + w - 1.5; x += 3) b.boxM(x, Y + h - 1.6, z0 + (side > 0 ? 0 : d) - side * 0.03, 1.8, 0.7, 0.06, 0x2a2420, 'w');
  // Vordach über der Rampe auf Holzstützen
  b.boxM(cx, Y, fz + side * 2, w, 0.6, 4, CONC);
  for (let x = x0 + 0.5; x <= x0 + w - 0.4; x += w / Math.max(1, Math.round(w / 6))) b.boxM(x, Y + 0.6, fz + side * 3.8, 0.3, h - 1.2, 0.3, DARK);
  b.boxM(cx, Y + h - 0.45, fz + side * 2.1, w + 0.6, 0.2, 4.6, ROOF2, 'm', { tilt: side * -0.12 });
  // Dach: flacher Giebel (First entlang x), Thai-Traufe und kleine Giebelzierden
  const F = F0(b);
  roofOn(F, cx, cz, w, d, Y + h, { pitch: 0.3, roof: o.lux ? ROOF : ROOF, lux: !!o.lux, tiers: o.lux && w > 20 ? 2 : 1 });
  if (o.logo) b.boxM(cx, Y + h - 1.9, fz + side * 0.08, Math.min(10, w * 0.4), 1.1, 0.08, o.logo);
}
/** Sattelzug (Front nach −x): Zugmaschine + Auflieger (Koffer, Container oder Plane) */
function semiVB(c, kind = 0) {
  const b = new VB(); b.at(0, 0, 0, 0, 1);
  b.box(-5.2, 0, 0, 2.4, 0.9, 2.3, 0x2a2a2a); b.box(-5.4, 0.9, 0, 2.2, 2.1, 2.3, c); b.box(-6.52, 2.1, 0, 0.06, 0.8, 1.9, 0x2a3440, 'w'); b.box(-5.4, 3.0, 0, 1.6, 0.35, 2.1, c);
  b.box(0.6, 0.4, 0, 9, 0.5, 2.4, 0x2a2a2a);
  if (kind === 1) { b.box(0.6, 0.9, 0, 8.6, 2.6, 2.4, [0xb83a2a, 0x2f5fa8, 0x3a7a3a, 0xd8a040][Math.floor(Math.abs(c) % 4)]); for (let k = -3; k <= 3; k++) b.box(0.6 + k * 1.25, 1, 1.21, 0.08, 2.4, 0.02, 0x333333); }
  else if (kind === 2) { b.box(0.6, 0.9, 0, 9, 2.4, 2.5, 0x6a7a5a); b.box(0.6, 3.3, 0, 9, 0.2, 2.2, 0x5a6a4a); }
  else { b.box(0.6, 0.9, 0, 9, 2.7, 2.5, 0xe8e4da); b.box(0.6, 2.6, 1.26, 6, 0.6, 0.02, c); }
  for (const dx of [-5.6, -1, 3.2, 4.6]) for (const s of [-1.1, 1.1]) b.box(dx, 0, s, 0.9, 0.9, 0.3, 0x111111);
  return b;
}
/** Kleiner Lkw (Zubringer von der Farm) */
function lorryVB(c) {
  const b = new VB(); b.at(0, 0, 0, 0, 1);
  b.box(-2.4, 0.3, 0, 1.8, 2.1, 2.1, c); b.box(-3.32, 1.4, 0, 0.06, 0.8, 1.8, 0x2a3440, 'w');
  b.box(1, 0.4, 0, 4.8, 0.4, 2.2, 0x2a2a2a); b.box(1, 0.8, 0, 4.8, 2.2, 2.2, 0xd8ccb0); b.box(1, 3.0, 0, 4.9, 0.15, 2.3, 0x9a8a6a);
  for (const dx of [-2.4, 0.4, 2.4]) for (const s of [-1, 1]) b.box(dx, 0, s, 0.8, 0.8, 0.3, 0x111111);
  return b;
}
function forkVB() {
  const b = new VB(); b.at(0, 0, 0, 0, 1);
  b.box(0, 0.2, 0, 1.6, 1, 1.1, 0xe3b030); b.box(0.2, 1.2, 0, 0.9, 0.9, 1, 0x2a3440, 'w'); b.box(0.2, 2.1, 0, 1.1, 0.1, 1.1, 0xe3b030);
  b.box(-1.0, 0, 0, 0.12, 2.6, 0.9, 0x3a3a3a); b.box(-1.5, 0.15, 0, 1, 0.08, 0.9, 0x5a5a5a); b.box(-1.5, 0.25, 0, 1, 0.8, 1, 0xa8805a);
  for (const dx of [-0.5, 0.6]) for (const s of [-0.6, 0.6]) b.box(dx, 0, s, 0.5, 0.5, 0.2, 0x111111);
  return b;
}
function workerVB(c) { const b = new VB(); b.at(0, 0, 0, 0, 1); b.box(0, 0, 0, 0.4, 0.85, 0.28, 0x2a2a3a); b.box(0, 0.85, 0, 0.5, 0.65, 0.32, c); b.box(0, 1.5, 0, 0.3, 0.3, 0.3, 0x9a6a48); b.box(0, 1.8, 0, 0.36, 0.12, 0.36, 0xf4d03a); return b; }
function container(b, x, y, z, c, len = 6) { b.boxM(x, y, z, len, 2.6, 2.4, c); for (let k = -2; k <= 2; k++) b.boxM(x + k * len / 5.5, y + 0.1, z + 1.21, 0.08, 2.4, 0.02, (c & 0xfefefe) >> 1); }

/** Statischer Teil je Stufe */
export function buildTruckStatic(b, L, brand = 0xc0392b) {
  const F = F0(b), lux = L >= 8, X0 = PORT.x0, X1 = PORT.x1, Z0 = PORT.z0, Z1 = PORT.z1;
  if (L <= 0) {   // Bauplatz: Pflöcke und Schild
    for (const [x, z] of [[X0 + 2, Z0 + 2], [X1 - 2, Z0 + 2], [X0 + 2, Z1 - 2], [X1 - 2, Z1 - 2]]) { b.boxM(x, Y, z, 0.3, 1.6, 0.3, 0xd8c070); b.boxM(x, Y + 1.6, z, 0.35, 0.3, 0.35, 0xff5a3c); }
    b.boxM(TERM.gateX + 4, Y, Z0 + 4, 0.2, 2.2, 0.2, DARK); b.boxM(TERM.gateX + 4, Y + 1.6, Z0 + 4, 3, 1.4, 0.15, 0xe9dfc6); b.boxM(TERM.gateX + 4, Y + 2.0, Z0 + 3.9, 2.4, 0.35, 0.05, ROOF);
    return;
  }
  // Fahrspuren: Einfahrt Nord → Ring → Ausfahrt Ost; ab Stufe 2 Asphalt, davor Schotter
  const pave = (x0, z0, x1, z1, mark) => { for (let x = x0; x < x1; x += 2) b.boxM(x + 1, Y + 0.01, (z0 + z1) / 2, 2.02, 0.05, z1 - z0, L >= 2 ? ASPH[(x / 2) & 1] : 0x9a9080); if (mark && L >= 2) for (let x = x0 + 2; x < x1 - 1; x += 4) b.boxM(x, Y + 0.07, (z0 + z1) / 2, 2, 0.02, 0.18, LINE); };
  pave(TERM.gateX - 3, Z0, TERM.gateX + 3, TERM.laneZ + 3);                    // Nord-Süd-Zufahrt
  pave(TERM.gateX - 3, TERM.laneZ - 3, TERM.laneE + 3, TERM.laneZ + 3, true);  // Ring Süd
  pave(TERM.laneE - 3, TERM.exitZ - 3, TERM.laneE + 3, TERM.laneZ + 3);        // Ring Ost
  pave(TERM.laneE - 3, TERM.exitZ - (L >= 7 ? 5 : 3), X1, TERM.exitZ + 3, true);   // Ausfahrt (ab Stufe 7 zwei Spuren)
  if (L >= 2) pave(TERM.gateX + 3, TERM.dockZ, TERM.laneE - 3, TERM.laneZ - 3);  // Hof vor den Rampen
  // Büro am Tor (immer), ab Stufe 7 Torhaus mit Waage, ab 8 mit Lotusbecken
  hall(F, X0 + 7, Z0 + 5.5, 8, 5, { wall: lux ? WHITE : CREAM, h: 3, tiers: L >= 7 ? 2 : 1, lux, porch: 1.4 });
  if (L >= 7) { hall(F, TERM.gateX + 7.5, Z0 + 3.2, 4.5, 3.4, { wall: WHITE, h: 2.8, lux }); b.boxM(TERM.gateX, Y + 0.02, Z0 + 8, 4, 0.1, 10, 0x7a7a72); for (const s of [-2.2, 2.2]) b.boxM(TERM.gateX + s, Y, Z0 + 8, 0.15, 0.4, 10, 0xd8b030); }
  if (L >= 8) { lotusPond(F, X0 + 7, Z0 + 12, 7, 3); for (const x of [X0 + 3, X0 + 11]) planter(F, x, Z0 + 15.5); }
  // Schranke an der Einfahrt
  b.boxM(TERM.gateX - 3.2, Y, Z0 + 1, 0.4, 1.1, 0.4, 0xd8d6cc); b.boxM(TERM.gateX - 0.6, Y + 1, Z0 + 1, 5, 0.15, 0.15, 0xd02020);
  // Stufe 1: offener Ladeschuppen mit Holzrampe; ab 2 Lagerhalle 1 (wächst bis Stufe 4)
  if (L === 1) { hall(F, 226, 197, 12, 6, { open: true, h: 3, plinth: 0.9 }); for (let k = 0; k < 6; k++) b.boxM(222 + (k % 3) * 1.1, Y + 0.9 + Math.floor(k / 3) * 0.9, 198, 1, 0.88, 1, k % 2 ? 0xa8805a : 0x9a7450); }
  if (L >= 2) { const w = L >= 4 ? 50 : 26; warehouse(b, 214, Z0 + 3, w, 12, 5.2, L >= 4 ? 8 : 4, { lux, logo: L >= 6 ? brand : null }); }
  if (L >= 3) warehouse(b, X0 + 2, Z0 + 14, 12, 7, 4.2, 2, { lux });
  // Stellplätze (Sattelzüge parken mit der Nase nach Norden)
  if (L >= 3) for (const x of TERM.stalls) { b.boxM(x - 3.1, Y + 0.07, TERM.stallZ, 0.15, 0.02, 12, LINE); b.boxM(x + 3.1, Y + 0.07, TERM.stallZ, 0.15, 0.02, 12, LINE); }
  // Container neben Halle 1 und Containerplatz (Stufe 4/5)
  const CC = [0xb83a2a, 0x2f5fa8, 0x3a7a3a, 0xd8a040, 0x6a6a6a];
  if (L >= 4) for (let k = 0; k < (L >= 5 ? 14 : 5); k++) container(b, X0 + 5 + (k % 2) * 6.4, Y + Math.floor(k / 6) * 2.6, Z0 + 24 + (Math.floor(k / 2) % 3) * 3, CC[k % 5]);
  if (L >= 5) { b.boxM(TERM.laneE - 6, Y + 0.08, TERM.exitZ + 6, 10, 0.02, 0.3, LINE); for (let a = 0; a < 6.28; a += 0.4) b.boxM(TERM.laneE - 9 + Math.cos(a) * 5, Y + 0.08, TERM.laneZ - 7 + Math.sin(a) * 4, 0.6, 0.02, 0.3, 0xd8b030); }   // Wendeschleife markiert
  // Stufe 6: Halle 2 im Süden (Rampen nach Norden), Lkw-Waschanlage, Blumen
  if (L >= 6) warehouse(b, 214, TERM.laneZ + 3.8, 44, 9, 4.8, 6, { lux, north: true });
  if (L >= 6) { const wx = X0 + 6, wz = Z1 - 6; for (const s of [-2, 2]) b.boxM(wx + s, Y, wz, 0.3, 4.2, 9, STEEL, 'c'); b.boxM(wx, Y + 4.2, wz, 4.6, 0.25, 9.4, ROOF2); for (let k = 0; k < 3; k++) b.boxM(wx, Y + 0.6, wz - 3 + k * 3, 3.2, 2.6, 0.4, 0x3a6ab0); }
  if (L >= 8) { for (let x = 216; x < 262; x += 8) planterAt(b, x, Z0 + 0.8); pavilion(F, X1 - 6, Z1 - 5, 4, true); }
}
function planterAt(b, x, z) { b.boxM(x, Y, z, 1, 0.6, 1, 0xa39b84); b.boxM(x, Y + 0.6, z, 0.9, 0.9, 0.9, 0x4f7f3a); b.boxM(x + 0.2, Y + 1.4, z, 0.3, 0.25, 0.3, 0xe9a0b4); }

/** Bewegte Teile: Zubringer-Lkw von der Farm, Sattelzug-Kolonne, Gabelstapler, Arbeiter */
export function buildTruckDynamic(L, mats, levels) {
  const group = new THREE.Group(); group.name = 'lkwterminal';
  if (!L) return { group, tick() {} };
  const lv = levels[L - 1], gy = (x, z) => (x > PORT.x0 && x < PORT.x1 && z > PORT.z0 && z < PORT.z1 ? Y : waterAt(x, z) ? 1.35 : heightAt(x, z));
  const path = (P) => { const C = [0]; for (let i = 1; i < P.length; i++) C.push(C[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, C, len: C.at(-1) }; };
  const at = (R, d) => { d = Math.max(0, Math.min(R.len, d)); let i = 1; while (i < R.C.length - 1 && R.C[i] < d) i++; const u = (d - R.C[i - 1]) / (R.C[i] - R.C[i - 1] || 1), a = R.P[i - 1], b = R.P[i]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], -(b[0] - a[0]))]; };
  const place = (g, x, z, yaw) => { g.position.set(x, gy(x, z) + 0.02, z); g.rotation.y = yaw; };   // Modelle schauen nach −x; yaw = atan2(dz, −dx)
  // Zubringer: Farm-Tor → Dorf → Hafenbrücke → Hafeninsel → Rampe; Pendelverkehr
  const FEED = path([[-26, -4], ...ROADS[0].p.slice(1), ...ROADS[8].p.slice(3), ...ROADS[1].p.slice(1), ...ROADS[3].p.slice(1), ...PORT_ROAD.p.slice(1), [TERM.gateX, TERM.dockZ + 6], [226, TERM.dockZ + 6]]);
  const feeders = Array.from({ length: Math.min(4, 1 + Math.floor(L / 2)) }, (_, k) => { const g = lorryVB([0xc0392b, 0x2f6fc0, 0x3a8a5a, 0xe3b030][k]).build(mats); group.add(g); return { g, ph: k / 4 }; });
  // Sattelzüge: parken in den Stellplätzen; an Abfahrtstagen 18–20 Uhr nacheinander nach Osten hinaus, 5–7 Uhr zurück
  const n = Math.min(lv.ships, TERM.stalls.length);
  const semis = Array.from({ length: n }, (_, k) => {
    const g = semiVB([0xc0392b, 0x2f5fa8, 0xe3b030, 0x3a8a5a, 0xf2f2f2, 0x1d2433, 0xd68b80][k % 7], k % 3).build(mats); group.add(g);
    const sx = TERM.stalls[k], OUT = path([[sx, TERM.stallZ], [sx, TERM.laneZ], [TERM.laneE, TERM.laneZ], [TERM.laneE, TERM.exitZ], [340, TERM.exitZ]]);
    return { g, sx, OUT, k };
  });
  const forks = Array.from({ length: Math.min(4, Math.ceil(L / 2)) }, (_, k) => { const g = forkVB().build(mats); group.add(g); return { g, k, a: [218 + k * 11, TERM.dockZ + 2.5], b: [218 + k * 11 + 4, TERM.dockZ + 8] }; });
  const workers = Array.from({ length: Math.min(6, 2 + L) }, (_, k) => { const g = workerVB([0xf08a2a, 0x2f6fc0, 0xe8e4da][k % 3]).build(mats); group.add(g); return { g, k }; });
  const SP = 10, WAIT = 18;
  function tick(time, hf, run) {
    // Zubringer pendeln (hin, laden, zurück, warten)
    const cyc = 2 * FEED.len / SP + 2 * WAIT;
    for (const T of feeders) {
      const c = ((time / cyc + T.ph) % 1) * cyc, t1 = FEED.len / SP;
      let d, back = false;
      if (c < t1) d = c * SP; else if (c < t1 + WAIT) d = FEED.len; else if (c < 2 * t1 + WAIT) { d = FEED.len - (c - t1 - WAIT) * SP; back = true; } else d = 0;
      const [x, z, yaw] = at(FEED, d); place(T.g, x, z, back ? yaw + Math.PI : yaw);
    }
    // Kolonne
    for (const S of semis) {
      let shown = true, x = S.sx, z = TERM.stallZ, yaw = Math.PI / 2;
      const dep = 18 + S.k * 0.35, arr = 5 + S.k * 0.35, MPH = 60;   // Meter je Spielstunde
      if (run && hf >= dep && hf < 23.5) { const d = (hf - dep) * MPH; const [px, pz, py] = at(S.OUT, d); x = px; z = pz; yaw = py; shown = d < S.OUT.len - 1; }
      else if (run && (hf >= 23.5 || hf < arr)) shown = false;
      else if (run && hf >= arr && hf < arr + S.OUT.len / MPH) { const d = S.OUT.len - (hf - arr) * MPH; const [px, pz, py] = at(S.OUT, d); x = px; z = pz; yaw = py + Math.PI; shown = d < S.OUT.len - 1; }
      S.g.visible = shown && Math.abs(x) < 292; place(S.g, x, z, yaw);
    }
    // Gabelstapler zwischen Rampe und Hof, Arbeiter laufen an der Rampe entlang
    for (const K of forks) { const u = (Math.sin(time * 0.5 + K.k * 1.7) + 1) / 2, x = K.a[0] + (K.b[0] - K.a[0]) * u, z = K.a[1] + (K.b[1] - K.a[1]) * u; place(K.g, x, z, Math.atan2(-(K.b[1] - K.a[1]), K.b[0] - K.a[0]) + (Math.cos(time * 0.5 + K.k * 1.7) > 0 ? 0 : Math.PI)); }
    for (const W of workers) { const u = (time * 0.05 + W.k * 0.17) % 1, x = 216 + 44 * Math.abs(u * 2 - 1), z = TERM.dockZ + 1.2 + (W.k % 2) * 0.8; W.g.position.set(x, Y + 0.6, z); W.g.rotation.y = u < 0.5 ? Math.PI / 2 : -Math.PI / 2; }
  }
  return { group, tick };
}
