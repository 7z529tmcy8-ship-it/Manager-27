// Welt 8 San Delgado: Güterbahnhof auf einer Terrasse nördlich der Autobahn. 8 Ausbaustufen vom Abstellgleis
// bis zum Zentralbahnhof. An Abfahrtstagen kommen Güterzüge morgens aus dem Tunnel im Osten, stehen tagsüber
// am Prellbock und fahren um 18 Uhr zurück in den Tunnel. Züge als InstancedMesh (wenige Zeichenaufrufe).
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { RAIL } from '../sim/data.js';
import { heightAt, HW_EXITS } from './map.js';

const Y = RAIL.y, RT = Y + 0.45, STOP = RAIL.x0 + 8;   // Schienenoberkante, Zugspitze am Prellbock
const STEEL = 0x8a8e92, BRICK = 0xa84e34, ROCK = 0x9a6a48, ROCK2 = 0x8a5c3e, CONC = 0xb8b2a4, YEL = 0xd8b030, DARK = 0x1a1a1c;
const geo = (fn) => { const b = new VB(); b.at(0, 0, 0, 0, 1); fn(b); return b.geometry(); };
const hash = (a) => { const x = Math.sin(a * 127.1) * 43758.5453; return x - Math.floor(x); };

/** Gleis entlang x mit Schotterbett, Schwellen und Schienen */
function track(b, z, x0, x1, rusty = false) {
  b.boxM((x0 + x1) / 2, Y, z, x1 - x0, 0.15, 3.4, 0x6a625a);
  for (let x = x0 + 0.4; x < x1; x += 0.9) b.boxM(x, Y + 0.15, z, 0.3, 0.12, 2.6, rusty ? 0x5a4a3a : 0x4a3e34);
  for (const s of [-0.72, 0.72]) b.boxM((x0 + x1) / 2, Y + 0.27, z + s, x1 - x0, 0.18, 0.12, rusty ? 0x7a5a44 : 0x9a9ea2, rusty ? 'm' : 'c');
}
function bufferStop(b, x, z) {
  b.boxM(x, Y + 0.15, z, 1.2, 1.1, 2.6, 0x5a5a5e, 'c'); b.boxM(x + 0.75, Y + 0.9, z, 0.3, 0.4, 2.2, 0xd02020); for (const s of [-0.7, 0.7]) b.boxM(x + 0.95, Y + 1.0, z + s, 0.3, 0.3, 0.3, 0xe8e4da);
  b.boxM(x - 0.2, Y + 1.25, z, 0.25, 0.25, 0.25, 0xff3a2a, 'e');
}
function lamp(b, x, z, h = 7) { b.boxM(x, Y, z, 0.25, h, 0.25, 0x5a5a5e, 'c'); b.boxM(x, Y + h, z, 0.5, 0.25, 0.9, 0x3a3a3a); b.boxM(x, Y + h - 0.1, z, 0.35, 0.1, 0.7, 0xfff0b0, 'e'); }
function truck(b, x, z, c) {   // Sattelzug, Front nach -x
  b.boxM(x - 5.2, Y, z, 2.4, 0.9, 2.3, 0x2a2a2a); b.boxM(x - 5.4, Y + 0.9, z, 2.2, 2.1, 2.3, c); b.boxM(x - 6.52, Y + 2.1, z, 0.06, 0.8, 1.9, 0x2a3440);
  b.boxM(x + 0.6, Y + 0.4, z, 9, 0.5, 2.4, 0x2a2a2a); b.boxM(x + 0.6, Y + 0.9, z, 9, 2.7, 2.5, 0xe8e4da); b.boxM(x + 0.6, Y + 2.6, z + 1.26, 6, 0.6, 0.02, c);
  for (const dx of [-5.6, -1, 3.2, 4.6]) for (const s of [-1.1, 1.1]) b.boxM(x + dx, Y, z + s, 0.9, 0.9, 0.3, 0x111111);
}
function container(b, x, y, z, c, len = 6) { b.boxM(x, y, z, len, 2.6, 2.4, c); for (let k = -2; k <= 2; k++) b.boxM(x + k * len / 5.5, y + 0.1, z + 1.21, 0.08, 2.4, 0.02, M_dark(c)); }
const M_dark = (c) => { const r = (c >> 16) & 255, g = (c >> 8) & 255, bb = c & 255; return ((r * 0.75) << 16) | ((g * 0.75) << 8) | (bb * 0.75); };

/** Statische Teile je Stufe in Weltkoordinaten */
export function buildRailStatic(b, L, brand = 0xc0392b) {
  const { x0, x1, z0, z1, track: t1, track2: t2, tunE } = RAIL, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  // Boden: Schotterplatz, Fahrspur zur Autobahn, Stützmauer zum Hang
  b.boxM(cx, Y - 0.6, cz, x1 - x0, 0.62, z1 - z0, L >= 4 ? 0x8e8a80 : 0x9a8a74);
  b.boxM(cx, Y + 0.01, z1 - 3, x1 - x0, 0.04, 6, L ? 0x3c3c40 : 0x8a7a64);
  if (L) for (let x = x0 + 4; x < x1 - 4; x += 6) b.boxM(x, Y + 0.05, z1 - 3, 3, 0.02, 0.15, 0xf2f2ee);
  b.boxM(cx, Y, z0 - 0.6, x1 - x0 + 2, 2.4, 1.2, CONC); // Stützmauer hinten
  // Tunnel im Osten: Portal aus Beton, Felshügel darüber (verdeckt die Züge im Tunnel)
  const rails = L >= 5 ? [t1, t2] : [t1];
  b.boxM(tunE + 0.6, Y, -245.5, 1.2, 9, 9, CONC); b.boxM(tunE + 0.6, Y, (t1 + t2) / 2, 1.2, 9, 1, CONC); b.boxM(tunE + 0.6, Y, -226.75, 1.2, 9, 8.5, CONC);
  b.boxM(tunE + 0.6, Y + 6.2, (t1 + t2) / 2, 1.2, 2.8, 12, CONC); b.boxM(tunE + 0.3, Y + 8.6, -236, 0.6, 0.5, 30, 0x8a857a);
  for (const z of [t1, t2]) {
    if (rails.includes(z)) b.boxM(tunE + 1.14, Y, z, 0.05, 6.2, 4.6, DARK);
    else { b.boxM(tunE + 0.9, Y, z, 0.6, 6.2, 5, 0x8a7a64); for (let k = 0; k < 4; k++) b.boxM(tunE + 0.6, Y + 0.5 + k * 1.5, z, 0.05, 0.3, 5, 0x6a6458); }   // zugemauert
  }
  for (let ix = 0; ix < 9; ix++) for (let iz = 0; iz < 8; iz++) {
    const x = tunE + 2.2 + ix * 2, z = -251 + iz * 4, edge = Math.min(ix, iz, 7 - iz), h = 6 + Math.min(4, edge * 1.6) + hash(ix * 7 + iz) * 2.4;
    b.boxM(x, Y - 2, z, 2.05, h + 2 + 2.8, 4.05, (ix + iz) % 3 ? ROCK : ROCK2);
    if (hash(ix * 3 + iz * 11) > 0.7) b.boxM(x, Y + h + 2.8, z, 0.5, 1.2, 0.5, 0x4a7a3a);
  }
  // Gleise (Stufe 0: altes, rostiges Gleis)
  track(b, t1, x0 + 2, tunE + 1.3, !L); bufferStop(b, x0 + 4, t1);
  if (!L) {   // Bauplatz: Pflöcke und Schild
    for (const [x, z] of [[x0 + 2, z1 - 2], [x1 - 6, z1 - 2], [x0 + 2, z0 + 2], [x1 - 6, z0 + 2]]) { b.boxM(x, Y, z, 0.25, 1.4, 0.25, 0xeeeeee); b.boxM(x, Y + 1, z, 0.3, 0.3, 0.3, 0xd02020); }
    b.boxM(cx, Y, z1 - 4, 0.3, 3, 0.3, 0x7a5a3a); b.boxM(cx, Y + 2, z1 - 4, 4, 1.4, 0.15, 0xff5a3c); b.boxM(cx, Y + 2.6, z1 - 3.91, 3, 0.25, 0.04, 0xffffff);
    return;
  }
  // 1: Laderampe aus Holz mit Kisten, Büro-Container, Lampen
  { const rz = t1 + 3.1; b.boxM(148, Y, rz, 16, 1.1, 3.4, 0x8a6440); for (let x = 141; x <= 155; x += 2) b.boxM(x, Y + 1.1, rz + 1.6, 0.12, 0.9, 0.12, 0x5a3e24);
    for (let k = 0; k < 7; k++) b.boxM(142 + k * 1.8, Y + 1.1, rz - 0.4 + (k % 2) * 0.8, 1.2, 0.9 + (k % 3) * 0.3, 1.2, k % 2 ? 0xa8844a : 0xc8a070);
    b.boxM(148, Y, rz + 3, 3, 0.55, 2.6, 0x8a6440, 'm', { tilt: 0.36 });
    b.boxM(130, Y, z1 - 8, 6, 2.8, 2.6, 0x2f7a8a); b.boxM(130, Y + 2.8, z1 - 8, 6.2, 0.15, 2.8, 0xd8d4c8); b.boxM(128.6, Y + 1.4, z1 - 6.68, 1.6, 0.9, 0.05, 0x2a3440, 'w'); b.boxM(131.8, Y, z1 - 6.68, 1, 2.1, 0.05, 0x5a3e24);
    lamp(b, 140, t1 + 5.2); lamp(b, 165, t1 + 5.2); }
  // 2: Lokschuppen aus Backstein, Formsignale
  if (L >= 2) {
    const sx = x0 + 11, sz = z0 + 5;
    b.boxM(sx, Y, sz, 18, 7, 9, BRICK); b.boxM(sx, Y + 7, sz, 18.6, 0.4, 9.6, 0x5a5f68); for (let k = 0; k < 6; k++) b.boxM(sx - 7.5 + k * 3, Y + 7.4, sz, 1.4, 0.8, 9.6, 0x6a6f78, 'm', { tilt: 0 });
    for (const dx of [-4.5, 4.5]) { b.boxM(sx + dx, Y, sz + 4.52, 5, 5.6, 0.08, 0x2a4a3a); b.boxM(sx + dx, Y + 5.6, sz + 4.52, 5.6, 0.5, 0.1, 0xe8e0d0); b.boxM(sx + dx, Y, sz + 4.6, 0.1, 5.6, 0.06, 0x1a2a20); }
    b.boxM(sx + 6, Y + 7.4, sz - 2, 1, 3, 1, BRICK);
    for (const [x, z] of [[200, t1 + 2.2], [176, t1 + 2.2]]) { b.boxM(x, Y, z, 0.2, 6, 0.2, 0x5a5a5e, 'c'); b.boxM(x, Y + 5.2, z + 0.15, 1.8, 0.3, 0.08, 0xd02020, 'm', { tilt: 0.5 }); b.boxM(x + 0.5, Y + 5.2, z + 0.2, 0.3, 0.3, 0.05, 0x3aff6a, 'e'); }
  }
  // 3: Portalkran über den Gleisen, Lkw an der Rampe
  if (L >= 3) {
    const kx = 220, za = z1 - 9, zb = z0 + 6;
    for (const z of [za, zb]) b.boxM(kx, Y + 0.25, z, 24, 0.2, 0.3, 0x5a5a5e, 'c');
    for (const dx of [-1.6, 1.6]) for (const z of [za, zb]) { b.boxM(kx + dx, Y, z, 0.7, 11, 0.7, YEL); b.boxM(kx + dx, Y, z, 1.2, 0.8, 1.6, 0x3a3a3a); }
    for (const dx of [-1.6, 1.6]) b.boxM(kx + dx, Y + 11, (za + zb) / 2, 0.9, 1.2, za - zb + 6, YEL);
    b.boxM(kx, Y + 11, za + 2.5, 3.2, 1.2, 1.2, YEL); b.boxM(kx, Y + 11, zb - 2.5, 3.2, 1.2, 1.2, YEL);
    b.boxM(kx, Y + 8.4, za + 1, 2.6, 2.4, 2.2, 0xf2f2ee); b.boxM(kx - 1.31, Y + 9.2, za + 1, 0.05, 1, 1.6, 0x2a3440, 'w');
  }
  // 4: Güterhalle mit Rolltoren und Bahnsteig-Vordach
  if (L >= 4) {
    const hx = 182, hz = t1 + 7.4, hw = 40;
    b.boxM(hx, Y, hz, hw, 7, 8, BRICK); b.boxM(hx, Y + 7, hz, hw + 0.6, 0.4, 8.6, 0x4a4f58);
    for (let k = 0; k < 5; k++) { const x = hx - 16 + k * 8; b.boxM(x, Y, hz + 4.02, 4.2, 4.4, 0.06, 0xb8bcc0, 'c'); for (let q = 0; q < 8; q++) b.boxM(x, Y + 0.3 + q * 0.52, hz + 4.06, 4.2, 0.05, 0.02, 0x8a8e92); b.boxM(x, Y + 5.2, hz + 4.02, 3, 0.8, 0.06, 0x2a3440, 'w'); }
    for (let k = 0; k < 10; k++) b.boxM(hx - 18 + k * 4, Y + 5.6, hz - 4.02, 2.4, 0.9, 0.06, 0x2a3440, 'w');
    b.boxM(hx, Y, hz - 4.8, hw, 1.1, 1.6, CONC); b.boxM(hx, Y + 5.8, hz - 5.6, hw, 0.25, 3.4, 0x5a5f68, 'm', { tilt: -0.12 });
    for (let k = 0; k < 6; k++) b.boxM(hx - 18 + k * 7.2, Y + 1.1, hz - 6.4, 0.25, 4.7, 0.25, STEEL, 'c');
    b.boxM(hx, Y + 7.6, hz + 4.35, 9, 1.6, 0.12, brand); b.boxM(hx, Y + 8.1, hz + 4.42, 6, 0.5, 0.03, 0xffffff, 'e');
  }
  // 5: Stellwerk, zweites Gleis, Weiche, Prellbock
  if (L >= 5) {
    track(b, t2, x0 + 2, tunE + 1.3); bufferStop(b, x0 + 4, t2);
    for (let k = 0; k < 14; k++) { const x = 222 + k * 0.9, z = t2 + (k / 13) * (t1 - t2); b.boxM(x, Y + 0.27, z - 0.72, 0.9, 0.18, 0.12, 0x9a9ea2, 'c'); b.boxM(x, Y + 0.27, z + 0.72, 0.9, 0.18, 0.12, 0x9a9ea2, 'c'); }
    const wx = 200, wz = z0 + 4;
    b.boxM(wx, Y, wz, 6, 6, 5, BRICK); b.boxM(wx, Y + 6, wz, 6.6, 0.3, 5.6, 0xe8e0d0); b.boxM(wx, Y + 6.3, wz, 6.4, 2.6, 5.4, 0x3a5a6a, 'g'); b.boxM(wx, Y + 6.3, wz, 6, 1, 5, 0xe8e0d0);
    b.boxM(wx, Y + 8.9, wz, 7.2, 0.4, 6, 0x5a3e24); b.boxM(wx, Y + 9.3, wz, 0.3, 1.4, 0.3, 0x5a5a5e); b.boxM(wx, Y + 10.7, wz, 0.4, 0.4, 0.4, 0xff3a2a, 'e');
    for (let k = 0; k < 6; k++) b.boxM(wx + 3.32, Y + 1 + (k % 2) * 2.5, wz - 1.6 + Math.floor(k / 2) * 1.6, 0.05, 1.2, 0.9, 0x2a3440, 'w');
  }
  // 6: Containerterminal: Stapel, Flutlichtmasten, Greifstapler
  if (L >= 6) {
    const C = [0xc0392b, 0x2f5fa8, 0x3a8a5a, 0xe3bd63, 0xe8e4da, 0xd68b80, 0x6a6f78];
    for (let i = 0; i < 4; i++) for (let r = 0; r < 2; r++) { const n = 1 + Math.floor(hash(i * 5 + r) * 3); for (let k = 0; k < n; k++) container(b, 174 + i * 6.6, Y + k * 2.62, z0 + 3.4 + r * 2.6, C[(i * 3 + r * 2 + k) % C.length]); }
    for (const [x, z] of [[136, z1 - 0.8], [176, z1 - 0.8], [234, z1 - 0.8], [150, z0 + 2], [210, z0 + 2]]) {
      b.boxM(x, Y, z, 0.6, 16, 0.6, STEEL, 'c'); b.boxM(x, Y + 16, z, 3.4, 0.5, 1.2, 0x3a3a3a); for (const dx of [-1.1, 0, 1.1]) b.boxM(x + dx, Y + 15.8, z, 0.8, 0.25, 0.9, 0xfff6d0, 'e');
    }
    const gx = 209, gz = z0 + 8.5; b.boxM(gx, Y, gz, 6, 1.4, 3, YEL); b.boxM(gx + 1.5, Y + 1.4, gz, 2, 2, 2.4, YEL); b.boxM(gx + 1.5, Y + 2, gz + 1.21, 1.6, 1, 0.04, 0x2a3440); b.boxM(gx - 2, Y + 3.2, gz, 7, 0.6, 0.6, 0x3a3a3a, 'm', { tilt: 0.3 });
    for (const dx of [-2, 2]) for (const s of [-1.5, 1.5]) b.boxM(gx + dx, Y, gz + s, 1.1, 1.1, 0.5, 0x111111);
  } else lamp(b, 200, t1 + 5.2);
  // 7: Oberleitung über beiden Gleisen
  if (L >= 7) {
    const zm = (t1 + t2) / 2;
    for (let x = x0 + 8; x <= tunE - 2; x += 12) { b.boxM(x, Y, zm, 0.35, 7.2, 0.35, 0x6a6e72, 'c'); b.boxM(x, Y + 7, zm, 0.25, 0.25, 9, 0x6a6e72, 'c'); for (const z of [t1, t2]) b.boxM(x, Y + 6.2, z, 0.08, 0.8, 0.08, 0x2a2a2a); }
    for (const z of [t1, t2]) b.boxM((x0 + 8 + tunE) / 2, Y + 6.15, z, tunE - x0 - 8, 0.05, 0.05, 0x2a2a2a);
  }
  // 8: Bahnhofshalle mit Glasdach, Uhrturm und Logo
  if (L >= 8) {
    const hx0 = x0 + 6, hx1 = x0 + 46, hzA = z1 - 6, hzB = t2 - 3, mx = (hx0 + hx1) / 2, mz = (hzA + hzB) / 2;
    for (let x = hx0; x <= hx1; x += 8) for (const z of [hzA, hzB]) b.boxM(x, Y, z, 0.6, 9, 0.6, 0x3a4a5a, 'c');
    const prof = [1, 0.93, 0.82, 0.66, 0.44].map((f, k) => ({ w: (hzA - hzB + 1) * f, y: Y + 9 + k * 1.1 }));
    for (const [k, p] of prof.entries()) { const inner = prof[k + 1]?.w ?? 0, side = (p.w - inner) / 2; for (const s of [-1, 1]) b.boxM(mx, p.y, mz + s * (p.w - side) / 2, hx1 - hx0 + 1, 1.1, side, 0x9ac8e0, 'g'); if (k === prof.length - 1) b.boxM(mx, p.y, mz, hx1 - hx0 + 1, 1.1, p.w, 0x9ac8e0, 'g'); }
    for (let x = hx0; x <= hx1; x += 4) for (const [k, p] of prof.entries()) { for (const s of [-1, 1]) b.boxM(x, p.y, mz + s * (p.w / 2 - 0.15), 0.3, 1.15, 0.3, 0x3a4a5a, 'c'); if (k === prof.length - 1) b.boxM(x, p.y + 1.1, mz, 0.3, 0.2, p.w, 0x3a4a5a, 'c'); }
    for (const z of [hzA, hzB]) b.boxM(mx, Y + 8.6, z, hx1 - hx0 + 1, 0.4, 0.5, 0x3a4a5a, 'c');
    b.boxM(hx1 + 0.6, Y + 9.6, mz, 0.15, 2.6, 8, brand); b.boxM(hx1 + 0.7, Y + 10.4, mz, 0.04, 1, 5, 0xffffff, 'e');
    const tx = x0 + 4, tz = z1 - 4;
    b.boxM(tx, Y, tz, 4, 18, 4, 0xe8dcc0); b.boxM(tx, Y + 18, tz, 4.6, 0.4, 4.6, BRICK); b.boxM(tx, Y + 18.4, tz, 3.2, 2.4, 3.2, BRICK); b.boxM(tx, Y + 20.8, tz, 0.3, 1.6, 0.3, 0x5a5a5e);
    for (const [dx, dz, w, d] of [[0, 2.02, 2.4, 0.05], [2.02, 0, 0.05, 2.4], [0, -2.02, 2.4, 0.05], [-2.02, 0, 0.05, 2.4]]) { b.boxM(tx + dx, Y + 14.4, tz + dz, w, 2.4, d, 0xfff6e0, 'e'); b.boxM(tx + dx * 1.01, Y + 15.5, tz + dz * 1.01, w ? Math.min(w, 0.15) : 0.05, 1, d ? Math.min(d, 0.15) : 0.05, 0x1a1a1a); }
    for (let k = 0; k < 4; k++) b.boxM(tx + 2.02, Y + 2 + k * 3, tz, 0.05, 1.6, 1.4, 0x2a3440, 'w');
  }
}

/** Fahrzeug-Geometrien (lokal: Länge entlang x, Mitte 0, y 0 = Schienenoberkante) */
const LEN = { loco: 14, box: 10, cont: 12.5, tank: 10 };
function wagonGeos(electric) {
  const bogies = (b, len) => { b.box(0, 0.3, 0, len - 0.6, 0.5, 2.4, 0x2a2a2a); for (const dx of [-len / 2 + 2, len / 2 - 2]) { b.box(dx, 0, 0, 2.6, 0.7, 2.1, 0x1a1a1a); for (const s of [-1.06, 1.06]) for (const w of [-0.7, 0.7]) b.box(dx + w, 0.05, s, 0.8, 0.8, 0.1, 0x3a3a3a); } };
  const loco = geo((b) => {
    bogies(b, 14);
    const c = electric ? 0x2f5fa8 : 0xd85a2a;
    b.box(0, 0.8, 0, 13.4, 3.2, 2.9, c); b.box(0, 4.0, 0, 13, 0.25, 2.7, electric ? 0x8a8e92 : 0x3a3a3a);
    b.box(-6.72, 2.6, 0, 0.06, 1, 2.4, 0x2a3440); b.box(6.72, 2.6, 0, 0.06, 1, 2.4, 0x2a3440);
    for (const s of [-1.46, 1.46]) { b.box(0, 1.3, s, 13.4, 0.35, 0.04, electric ? 0xf2f2ee : 0xe3bd63); b.box(-5.6, 2.6, s, 1.4, 0.9, 0.04, 0x2a3440); b.box(5.6, 2.6, s, 1.4, 0.9, 0.04, 0x2a3440); }
    for (const dx of [-6.75, 6.75]) for (const s of [-0.9, 0.9]) b.box(dx, 1.3, s, 0.06, 0.3, 0.3, 0xfff6d0);
    if (electric) for (const dx of [-3.5, 3.5]) { b.box(dx, 4.25, 0, 0.3, 1.6, 0.3, 0x5a5a5e, 'm', { tilt: 0.4 }); b.box(dx, 5.7, 0, 0.2, 0.1, 1.8, 0x5a5a5e); }
    else { b.box(-1, 4.25, 0, 1.2, 0.6, 1.2, 0x2a2a2a); for (let k = 0; k < 4; k++) b.box(2 + k * 0.8, 3.0, 1.46, 0.5, 0.8, 0.04, 0x5a2a1a); }
  });
  const box = geo((b) => { bogies(b, 10); b.box(0, 0.8, 0, 9.8, 3, 2.9, 0x8a3a2a); b.box(0, 3.8, 0, 9.6, 0.25, 2.6, 0x6a2a20); for (const s of [-1.46, 1.46]) { b.box(0, 1, s, 2.6, 2.6, 0.04, 0x7a3024); for (let k = -4; k <= 4; k += 2) b.box(k, 0.8, s * 1.005, 0.08, 3, 0.03, 0x6a2a20); } });
  const tank = geo((b) => { bogies(b, 10); b.box(0, 0.8, 0, 9.6, 0.3, 2.4, 0x2a2a2a); b.box(0, 1.1, 0, 9.4, 2.4, 2.4, 0xe8e4da); b.box(0, 1.4, 0, 9.6, 1.8, 2.8, 0xe8e4da); b.box(0, 3.5, 0, 9, 0.3, 1.6, 0xd8d4c8); b.box(0, 3.8, 0, 1, 0.3, 1, 0x5a5a5e); for (const s of [-1.42, 1.42]) b.box(0, 2.1, s, 3, 0.4, 0.02, 0xc0392b); });
  const C = [[0xc0392b, 0x2f5fa8], [0x3a8a5a, 0xe3bd63], [0xe8e4da, 0xd68b80]];
  const cont = C.map(([a, c]) => geo((b) => { bogies(b, 12.5); b.box(0, 0.8, 0, 12.3, 0.3, 2.6, 0x3a3a3a); for (const [dx, col] of [[-3.05, a], [3.05, c]]) { b.box(dx, 1.1, 0, 5.9, 2.6, 2.44, col); for (let k = -2; k <= 2; k++) b.box(dx + k * 1.1, 1.2, 1.23, 0.08, 2.4, 0.02, M_dark(col)); } }));
  return { loco, box, tank, cont };
}
/** Zugbildung je Stufe */
function consist(L, k) {
  const n = [3, 4, 5, 6, 7, 8, 8, 12][L - 1];
  const out = ['loco'];
  for (let i = 0; i < n; i++) out.push(L <= 2 ? (i % 3 === 2 ? 'tank' : 'box') : (i + k) % 4 === 3 ? 'tank' : 'cont' + ((i + k) % 3));
  out.push('loco'); return out;
}

/** Sattelzug in Metern, Front nach +z */
function lorryVB(c) {
  const v = new VB(); v.at(0, 0, 0, 0, 1);
  v.box(0, 0.45, 4.6, 2.4, 0.9, 2.6, 0x2a2a2a); v.box(0, 1.1, 4.9, 2.4, 2.2, 2.2, c); v.box(0, 2.1, 6.02, 2.1, 0.9, 0.05, 0x2a3440);
  v.box(0, 0.5, -1.6, 2.4, 0.5, 9.5, 0x2a2a2a); v.box(0, 1.0, -1.6, 2.5, 2.9, 9.6, 0xe8e4da); v.box(1.26, 2.7, -1.6, 0.02, 0.6, 6, c); v.box(-1.26, 2.7, -1.6, 0.02, 0.6, 6, c);
  for (const z of [5.2, 3.6, -4.2, -5.4]) for (const s of [-1.1, 1.1]) v.box(s, 0, z, 0.4, 0.95, 0.95, 0x111111);
  return v;
}
export function buildRailDynamic(L, mats) {
  const group = new THREE.Group(); group.name = 'gueterbahnhof';
  if (!L) return { group, tick() {} };
  const G = wagonGeos(L >= 7), tmp = new THREE.Object3D();
  const trains = Array.from({ length: L >= 7 ? 2 : 1 }, (_, k) => {
    const list = consist(L, k); let off = 0;
    const els = list.map((type) => { const len = LEN[type.startsWith('cont') ? 'cont' : type]; const e = { type, len, off: off + len / 2 }; off += len + 0.6; return e; });
    return { z: k ? RAIL.track2 : RAIL.track, els, len: off, delay: k * 0.45 };
  });
  // geparkte Wagen auf Gleis 2 (Stufe 5–6, nur ein Zug)
  const parked = L >= 5 && L < 7 ? ['cont0', 'cont1', 'tank', 'cont2'].map((type, i) => ({ type, x: STOP + 6.25 + i * 13.1, z: RAIL.track2 })) : [];
  const count = {}; for (const t of trains) for (const e of t.els) count[e.type] = (count[e.type] ?? 0) + 1; for (const p of parked) count[p.type] = (count[p.type] ?? 0) + 1;
  const inst = {};
  for (const [type, n] of Object.entries(count)) { const g = type.startsWith('cont') ? G.cont[+type.slice(4)] : G[type]; const m = new THREE.InstancedMesh(g, mats.m, n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; group.add(m); inst[type] = { m, i: 0 }; }
  const put = (type, x, z, yaw, show) => { const I = inst[type]; tmp.position.set(x, RT, z); tmp.rotation.set(0, yaw, 0); tmp.scale.setScalar(show ? 1 : 0); tmp.updateMatrix(); I.m.setMatrixAt(I.i++, tmp.matrix); };
  for (const p of parked) put(p.type, p.x, p.z, 0, true);
  const base = {}; for (const [k, I] of Object.entries(inst)) base[k] = I.i;
  const ease = (t) => t * t * (3 - 2 * t);
  // Lkw: kommen auf der Autobahn von Osten, fahren über die Einfahrt auf den Bahnhof, laden an der Güterhalle und fahren im Westen wieder auf die Autobahn
  const [EIN, AUS] = HW_EXITS, ex = (e) => (e.x0 + e.x1) / 2, rz = RAIL.z1 - 3, LZ = -209;
  const TP = [[300, LZ], [ex(EIN), LZ], [ex(EIN), rz], [186, rz], [ex(AUS), rz], [ex(AUS), LZ], [-300, LZ]], TC = [0];
  for (let i = 1; i < TP.length; i++) TC.push(TC[i - 1] + Math.hypot(TP[i][0] - TP[i - 1][0], TP[i][1] - TP[i - 1][1]));
  const stopD = TC[3], TT = TC.at(-1), lorries = Array.from({ length: L >= 6 ? 3 : L >= 3 ? 2 : 1 }, (_, k) => {
    const g = lorryVB([0xc0392b, 0x2f5fa8, 0xe3bd63][k]).build(mats); group.add(g); return { g, ph: k / 3 };
  });
  const lorryAt = (d) => { let i = 1; while (i < TC.length - 1 && TC[i] < d) i++; const u = (d - TC[i - 1]) / (TC[i] - TC[i - 1] || 1), a = TP[i - 1], b = TP[i]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[0] - a[0], b[1] - a[1])]; };
  const SP = 11, WAIT = 25, CYC = TT / SP + WAIT;
  function moveLorries(time) {
    for (const T of lorries) {
      const c = ((time / CYC + T.ph) % 1) * CYC, tStop = stopD / SP;
      const d = c < tStop ? c * SP : c < tStop + WAIT ? stopD : (c - WAIT) * SP;
      const [x, z, yaw] = lorryAt(Math.min(TT, d)), off = Math.abs(x) > 281;
      T.g.visible = !off; T.g.position.set(x, (z < -214.5 ? RAIL.y : heightAt(x, z)) + 0.02, z); T.g.rotation.y = yaw;
    }
  }
  function tick(time, hf, run) {
    moveLorries(time);
    for (const [k, I] of Object.entries(inst)) I.i = base[k];
    for (const t of trains) {
      const h = hf - t.delay, far = t.len + (RAIL.tunE - STOP) + 6;
      let dx = null;
      if (run && h >= 3 && h < 6.5) dx = far * (1 - ease((h - 3) / 3.5));       // kommt aus dem Tunnel
      else if (run && h >= 6.5 && h < 18) dx = 0;                               // steht am Prellbock, wird beladen
      else if (run && h >= 18 && h < 21.5) dx = far * ease((h - 18) / 3.5) ** 1.2; // fährt zurück in den Tunnel
      for (const [i, e] of t.els.entries()) {
        const x = STOP + e.off + (dx ?? 0), show = dx != null && x - e.len / 2 < RAIL.tunE + 0.5;
        put(e.type, x, t.z, i === t.els.length - 1 ? Math.PI : 0, show);
      }
    }
    for (const I of Object.values(inst)) I.m.instanceMatrix.needsUpdate = true;
    void time;
  }
  return { group, tick };
}
