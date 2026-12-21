// Welt 7 Amazonas: Flusshafen an der großen Flussbiegung (Ostufer). 8 Ausbaustufen vom Holzsteg bis zum
// Amazonas-Terminal. An Abfahrtstagen legen Flussfrachter um 18 Uhr ab und fahren flussabwärts zum Meer;
// die Klappbrücke der Küstenstraße öffnet sich für sie.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { riverX, riverHalf, waterAt, heightAt, coastZ, ROADS } from './map.js';
import * as M from './models.js';

/** Hafengelände am Ostufer (flach), Liegeplätze im Fluss */
export const RIVERPORT = { x0: 44, x1: 76, z0: 44, z1: 94, y: 1.5, berth: { x: 32.5, z: 64 }, berth2: { x: 24.5, z: 64 } };
const Y = RIVERPORT.y, SEA = 0.15, WOOD = 0x7a5a3a, DARKW = 0x5a3e24, STEEL = 0x8a8e92;

/** Zustand der Klappbrücke für den Verkehr (0 = zu, 1 = ganz offen) */
export const BRIDGE = { open: 0, mid: null, len: 0, warn: false };   // warn = Schiff kommt, Brücke gleich gesperrt
/** Lage der Küstenstraßen-Brücke über den Fluss (Anfang/Ende der Wasserstrecke) */
export function bascule() {
  const r = ROADS[6]; if (!r) return null;
  const pts = [];
  for (let k = 0; k < r.p.length - 1; k++) { const [ax, az] = r.p[k], [bx, bz] = r.p[k + 1], len = Math.hypot(bx - ax, bz - az); for (let s = 0; s < len; s += 0.5) { const x = ax + (bx - ax) * s / len, z = az + (bz - az) * s / len; if (waterAt(x, z) === 'fluss') pts.push([x, z]); } }
  if (pts.length < 4) return null;
  const a = pts[0], b = pts[pts.length - 1];
  return { a, b, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], len: Math.hypot(b[0] - a[0], b[1] - a[1]), yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
}

/** Statische Hafenteile je Stufe in Weltkoordinaten */
export function buildRiverStatic(b, L, brand = 0xc0392b) {
  const { x0, x1, z0, z1, berth } = RIVERPORT, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  // Boden: festgestampfte Erde, Holzbohlen-Weg zum Ufer
  b.boxM(cx, Y + 0.01, cz, x1 - x0, 0.05, z1 - z0, L >= 5 ? 0x8a8a84 : 0x8a6a44);
  if (!L) { // Bauplatz: Pflöcke und ein Schild
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { b.boxM(x, Y, z, 0.25, 1.4, 0.25, 0xeeeeee); b.boxM(x, Y + 1, z, 0.3, 0.3, 0.3, 0xd02020); }
    b.boxM(cx, Y, cz, 0.3, 3, 0.3, WOOD); b.boxM(cx, Y + 2, cz, 4, 1.4, 0.15, 0xff5a3c); b.boxM(cx, Y + 2.6, cz + 0.09, 3, 0.25, 0.04, 0xffffff);
    return;
  }
  // 1: Holzsteg auf Pfählen + Bootsschuppen
  const pz = berth.z - 4;
  b.boxM(39.5, 1.25, pz, 9, 0.25, 2.6, 0x8a6440); for (let x = 36; x <= 43; x += 2.3) for (const sz of [-1.1, 1.1]) b.boxM(x, -1.4, pz + sz, 0.35, 2.9, 0.35, DARKW);
  b.boxM(50, Y, pz, 6, 3, 5, 0x9a7a58); b.boxM(50, Y + 3, pz, 6.6, 0.15, 5.6, 0xa8b0b8, 'c'); for (let k = -2; k <= 2; k++) b.boxM(50 + k * 1.3, Y + 3.15, pz, 0.08, 0.06, 5.6, 0x8a9098, 'c');
  b.boxM(47, Y, pz + 2.51, 2, 2.4, 0.08, 0x5a3e24);
  for (let k = 0; k < 5; k++) b.boxM(45 + (k % 3) * 1.3, Y + Math.floor(k / 3) * 1, pz - 4, 1.2, 1, 1.2, k % 2 ? 0xa8844a : 0x8a6440);
  // 2: Pontons entlang des Ufers mit Rampen
  if (L >= 2) {
    b.boxM(37.6, SEA + 0.2, berth.z, 2.6, 0.55, 30, 0x5a5f68, 'c'); b.boxM(37.6, SEA + 0.75, berth.z, 2.6, 0.1, 30, 0x8a6440);
    for (const z of [berth.z - 10, berth.z + 8]) { b.boxM(41.5, 0.9, z, 5.5, 0.15, 2, 0x8a6440, 'm', { tilt: 0 }); }
    for (let z = berth.z - 13; z <= berth.z + 13; z += 6.5) { b.boxM(36.5, SEA + 0.85, z, 0.4, 0.5, 0.4, 0x2a2a2a); b.boxM(36.5, SEA + 1.3, z, 0.6, 0.12, 0.6, 0x2a2a2a); }
    for (let z = berth.z - 14; z <= berth.z + 14; z += 4) b.boxM(36.25, SEA + 0.3, z, 0.15, 0.4, 0.9, 0x1a1a1a);
  }
  // 3: Stelzenkran: Holzturm mit Ausleger übers Wasser
  if (L >= 3) stiltCrane(b, 43.5, berth.z + 2);
  // 4: Lagerhaus auf Stelzen mit Rampe und Förderband
  if (L >= 4) {
    const wx = 56, wz = berth.z + 6;
    for (let x = wx - 7; x <= wx + 7; x += 3.5) for (let z = wz - 4.5; z <= wz + 4.5; z += 4.5) b.boxM(x, Y, z, 0.5, 2.2, 0.5, DARKW);
    b.boxM(wx, Y + 2.2, wz, 16, 0.3, 10, 0x8a6440); b.boxM(wx, Y + 2.5, wz, 15.4, 5, 9.4, 0x9a7a58);
    for (let x = wx - 7; x <= wx + 7; x += 1.4) b.boxM(x, Y + 2.5, wz + 4.72, 0.12, 5, 0.06, DARKW);
    b.boxM(wx, Y + 7.5, wz, 17, 0.25, 11, 0x5a7a4a, 'm', { tilt: 0 }); b.boxM(wx, Y + 7.75, wz, 15, 1.2, 6, 0x4a6a3a);
    b.boxM(wx - 8.3, Y + 2.5, wz, 0.08, 3.6, 4, 0x3a2a20);
    b.boxM(wx - 12.5, Y + 1.6, wz - 2, 8, 0.25, 1.4, 0x3a3a3a, 'c', { tilt: 0 }); for (let k = 0; k < 4; k++) b.boxM(wx - 15.5 + k * 2, Y + 1.85, wz - 2, 0.9, 0.5, 0.9, 0xc8a070);
    for (let k = 0; k < 3; k++) b.boxM(wx - 15 + k * 3, Y, wz - 2, 0.25, 1.6, 0.25, STEEL, 'c');
  }
  // 5: Tanks, Dalben im Wasser
  if (L >= 5) {
    for (const [x, z] of [[49, z0 + 5], [53, z0 + 5]]) { b.boxM(x, Y, z, 3, 4.5, 3, 0xe8e4da); b.boxM(x, Y + 4.5, z, 2.4, 0.4, 2.4, 0xc8ccd0); b.boxM(x + 1.52, Y + 1, z, 0.06, 2.4, 1, 0x2f7a4a); }
    for (const z of [berth.z - 24, berth.z + 24]) { b.boxM(31, -1.2, z, 2.2, 3.4, 2.2, 0x5a5f68, 'c'); b.boxM(31, 2.2, z, 2.4, 0.2, 2.4, 0xd8b030); }
  }
  // 6: Werft mit Slipanlage, Funkturm, Flutlicht
  if (L >= 6) {
    const sx = 60, sz = z1 - 8;
    b.boxM(sx, Y, sz, 14, 0.3, 9, 0x6a6a66); for (const dz of [-3, 3]) b.boxM(sx, Y + 0.3, sz + dz, 14, 0.2, 0.4, 0x3a3a3a, 'c');
    b.boxM(sx, Y + 1.2, sz, 10, 2.2, 4.4, 0xa83a2a); b.boxM(sx, Y + 3.4, sz, 10, 0.2, 4.4, 0x2a2a2a); for (let k = -1; k <= 1; k++) b.boxM(sx + k * 3.5, Y + 0.5, sz, 0.6, 0.7, 4, 0x6a4a30);
    for (const [dx, dz] of [[-6, -4], [6, -4], [-6, 4], [6, 4]]) b.boxM(sx + dx, Y, sz + dz, 0.25, 6, 0.25, STEEL, 'c'); b.boxM(sx, Y + 6, sz, 12.5, 0.25, 8.5, STEEL, 'c');
    const tx = x1 - 3, tz = z0 + 4;
    for (let k = 0; k < 9; k++) { b.boxM(tx, Y + k * 3, tz, 1.6 - k * 0.1, 0.15, 1.6 - k * 0.1, 0xc8ccd0, 'c'); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.boxM(tx + dx * (0.75 - k * 0.05), Y + k * 3, tz + dz * (0.75 - k * 0.05), 0.12, 3, 0.12, 0xd8382a); }
    b.boxM(tx, Y + 27, tz, 0.4, 0.4, 0.4, 0xff3a2a, 'e'); b.boxM(tx + 0.6, Y + 22, tz, 0.1, 0.1, 2.4, 0xdddddd); b.boxM(tx, Y + 18, tz + 0.9, 1.2, 1.2, 0.1, 0xdddddd, 'm', { tilt: 0.4 });
    for (const [x, z] of [[46, berth.z - 14], [46, berth.z + 14]]) { b.boxM(x, Y, z, 0.25, 9, 0.25, STEEL, 'c'); b.boxM(x - 0.4, Y + 9, z, 0.6, 0.6, 1.4, 0xfff0b0, 'e'); }
  }
  // 7: zweiter Kran
  if (L >= 7) stiltCrane(b, 43.5, berth.z - 10);
  // 8: Kranbrücke über die Pontons, große Halle mit Logo
  if (L >= 8) {
    for (const z of [berth.z - 6, berth.z + 6]) { b.boxM(45, Y, z, 0.8, 14, 0.8, 0xd8b030); b.boxM(22, -1.4, z, 0.8, 15.6, 0.8, 0xd8b030); }
    for (const z of [berth.z - 6, berth.z + 6]) b.boxM(33.5, Y + 14, z, 24, 1, 1, 0xd8b030); b.boxM(33.5, Y + 15, berth.z, 3, 1.6, 13, 0xd8b030); b.boxM(33.5, Y + 13, berth.z, 2.4, 1.6, 2, 0xf2f2ee);
    const hx = 66, hz = z0 + 14; b.boxM(hx, Y, hz, 16, 8, 12, 0xe8e4da); b.boxM(hx, Y + 8, hz, 16.6, 0.4, 12.6, 0x5a5f68); b.boxM(hx - 8.05, Y + 5, hz, 0.1, 2, 8, brand); for (let k = 0; k < 3; k++) b.boxM(hx - 8.06, Y, hz - 4 + k * 4, 0.08, 4, 3, STEEL, 'c');
  }
}
function stiltCrane(b, x, z) {
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.boxM(x + dx, Y, z + dz, 0.4, 11, 0.4, DARKW);
  for (let k = 1; k < 4; k++) b.boxM(x, Y + k * 2.8, z, 2.4, 0.2, 2.4, WOOD);
  b.boxM(x, Y + 11, z, 3, 2, 3, 0x9a7a58); b.boxM(x, Y + 13, z, 3.4, 0.2, 3.4, 0xa8b0b8, 'c');
  b.boxM(x - 7, Y + 12, z, 12, 0.5, 0.6, 0xd8b030); b.boxM(x + 2.5, Y + 11.6, z, 2, 1.2, 1.2, 0x3a3a3a);
  b.boxM(x - 11, Y + 6.5, z, 0.08, 5.5, 0.08, 0x2a2a2a); b.boxM(x - 11, Y + 5.8, z, 1.6, 0.7, 1.6, 0xc8a070);
}

/** Schiffsmodell je Stufe (lokal: Bug nach +z) */
function vessel(v, L, k) {
  if (L <= 2) {   // Flussboot aus Holz
    v.box(0, -0.5, 0, 3.2, 1.4, 11, 0x7a5a3a); v.box(0, 0.9, 0, 3.3, 0.15, 11, 0x2f7a8a); v.box(0, 0.9, -3, 2.6, 2.2, 3.4, 0xf2e6cc); v.box(0, 3.1, -3, 3, 0.2, 3.8, 0x2f5fa8);
    for (let q = 0; q < 6; q++) v.box(-0.8 + (q % 2) * 1.6, 1.05, 1 + Math.floor(q / 2) * 1.3, 1.1, 0.7, 1.1, q % 3 ? 0xc8a070 : 0x8a6440);
    v.box(0, 1.05, -4.6, 0.5, 1, 0.5, 0x3a3a3a); return 11;
  }
  if (L <= 4) {   // Flussfrachter aus Stahl
    v.box(0, -0.8, 0, 5.4, 2.4, 24, 0x8a2a22); v.box(0, 1.6, 0, 5.5, 0.2, 24, 0x2a2a2a); v.box(0, 1.6, -9.5, 4.6, 4.2, 4.4, 0xf2f2ee); v.box(0, 5.8, -9.5, 5, 0.3, 4.8, 0x2a2a2a); v.box(0, 4, -7.26, 3.6, 0.9, 0.08, 0x2a3440);
    v.box(0, 6.1, -10.5, 0.6, 1.8, 0.6, 0x2a2a2a);
    for (let q = 0; q < 8; q++) v.box(-1.2 + (q % 2) * 2.4, 1.8, -4 + Math.floor(q / 2) * 3.6, 2.2, 1.6 + (q % 3) * 0.3, 3.2, [0xc0392b, 0x2f5fa8, 0x3a8a5a, 0xe3bd63][(q + k) % 4]);
    return 24;
  }
  // Schubverband: zwei Lastkähne voraus, Schubschiff hinten
  for (const bz of [9, -9]) { v.box(0, -0.6, bz, 7, 2, 17, 0x5a5f68); v.box(0, 1.4, bz, 7.1, 0.2, 17, 0x3a3a3a); for (let q = 0; q < 6; q++) v.box(-1.8 + (q % 2) * 3.6, 1.6, bz - 6 + Math.floor(q / 2) * 6, 3.2, 1.8, 5, [0xc0392b, 0x2f5fa8, 0x3a8a5a, 0xe3bd63, 0xf2f2ee][(q + k + (bz > 0 ? 1 : 0)) % 5]); }
  v.box(0, -0.6, -22, 6, 2, 9, 0xd8b030); v.box(0, 1.4, -23, 4.6, 3, 5, 0xf2f2ee); v.box(0, 4.4, -23, 3.6, 2.6, 3.6, 0xf2f2ee); v.box(0, 5.5, -21.17, 3, 0.9, 0.08, 0x2a3440); v.box(0, 7, -23, 4, 0.25, 4, 0x2a2a2a);
  for (const sx of [-1.2, 1.2]) v.box(sx, 7.2, -24.2, 0.5, 2, 0.5, 0x2a2a2a);
  v.box(0, 1.4, -17.4, 6, 1.2, 0.6, 0x1a1a1a);
  return 50;
}

export function buildRiverDynamic(L, mats) {
  const group = new THREE.Group();
  const B = bascule();
  // Klappbrücke: zwei Brückenklappen, gelenkig an den Ufern
  const leaves = [];
  if (B) {
    const half = B.len / 2 + 0.3;
    for (const [i, p] of [B.a, B.b].entries()) {
      const v = new VB(); v.at(0, 0, 0, 0, 1);
      v.box(0, 0, half / 2, 5.2, 0.35, half, 0x8a6440); for (const sx of [-2.5, 2.5]) v.box(sx, 0.35, half / 2, 0.25, 0.9, half, 0x6a4a30);
      v.box(0, 0.37, half / 2, 0.15, 0.02, half, 0xe8d8a0);
      const pivot = new THREE.Group(); pivot.rotation.order = 'YXZ'; pivot.position.set(p[0], 1.0, p[1]); pivot.rotation.y = B.yaw + (i ? Math.PI : 0);
      const g = v.build(mats); pivot.add(g); group.add(pivot); leaves.push(pivot);
      // Brückenhaus mit Gegengewicht
      const h = new VB(); h.at(p[0], 0, p[1], B.yaw + (i ? Math.PI : 0), 1); h.box(3.6, 0.2, -1.2, 2, 4, 2, 0x9a8a70); h.box(3.6, 4.2, -1.2, 2.4, 0.3, 2.4, 0x5a3e24); h.box(3.6, 3, -0.15, 1.2, 0.8, 0.06, 0x2a3440, 'w'); h.box(3.6, 4.6, -1.2, 0.3, 0.3, 0.3, 0xff3a2a, 'e');
      group.add(h.build(mats));
    }
  }
  if (!L) return { group, tick(time) { BRIDGE.open = 0; leaves.forEach((p) => { p.rotation.x = 0; }); void time; } };
  const berths = [RIVERPORT.berth, ...(L >= 7 ? [RIVERPORT.berth2] : [])].map((bp, k) => {
    const v = new VB(); v.at(0, 0, 0, 0, 1); const len = vessel(v, L, k);
    const g = new THREE.Group(); g.add(v.build(mats)); group.add(g);
    return { ...bp, g, len, delay: k * 0.4 };
  });
  // Fahrweg flussabwärts: Flussmitte bis zur Mündung, dann aufs Meer hinaus
  // Eigene Fahrspur je Schiff (Anteil der halben Flussbreite, Ost = +): Frachter auf der Ostseite, Langboote fahren im Westen
  const LANE = [0.45, -0.2];
  const path = (bx, bz, lane) => { const p = [[bx, bz]]; for (let z = bz + 8; z <= 118; z += 6) { const k = Math.min(1, (z - bz) / 24); p.push([bx + (riverX(z) + lane * riverHalf(z) - bx) * k, z]); } const off = lane * riverHalf(118); for (let z = 124; z <= 320; z += 14) p.push([riverX(118) + off + (z - 118) * 0.25, z]); return p; };
  berths.forEach((b, k) => { b.path = path(b.x, b.z, LANE[k]); b.cum = [0]; for (let i = 1; i < b.path.length; i++) b.cum.push(b.cum[i - 1] + Math.hypot(b.path[i][0] - b.path[i - 1][0], b.path[i][1] - b.path[i - 1][1])); });
  const at = (b, d) => { const P = b.path, C = b.cum; d = Math.max(0, Math.min(C.at(-1), d)); let i = 1; while (i < C.length - 1 && C[i] < d) i++; const t = (d - C[i - 1]) / (C[i] - C[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, Math.atan2(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])]; };
  function tick(time, hf, sailing) {
    let open = 0, warn = false;
    for (const b of berths) {
      const h = hf - b.delay, total = b.cum.at(-1);
      let d = null;
      if (sailing && h >= 3 && h < 6.5) d = total * (1 - (h - 3) / 3.5);          // kommt flussaufwärts vom Meer
      else if (sailing && h >= 6.5 && h < 18) d = 0;                                // liegt am Anleger
      else if (sailing && h >= 18 && h < 21.5) d = total * ((h - 18) / 3.5) ** 1.3; // legt ab, flussabwärts
      b.g.visible = d != null;
      if (d == null) continue;
      const [x, z, yaw] = at(b, d), back = h < 6.5;
      b.g.position.set(x, SEA + 0.1 + Math.sin(time * 1.3 + b.x) * 0.05, z); b.g.rotation.set(0, back ? yaw + Math.PI : yaw, Math.sin(time * 0.9) * 0.01);
      if (B) { const dz = Math.abs(z - B.mid[1]); open = Math.max(open, 1 - Math.min(1, Math.max(0, (dz - b.len * 0.6) / 30))); if (dz < b.len * 0.6 + 75) warn = true; }
    }
    const ang = -open * 1.25; BRIDGE.open = open; BRIDGE.warn = warn; if (B) { BRIDGE.mid = B.mid; BRIDGE.len = B.len; }
    leaves.forEach((p) => { p.rotation.x = ang; });
  }
  return { group, tick };
}
