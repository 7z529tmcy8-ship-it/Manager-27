// Versandzentrum am Kartenrand (jede Welt): 8 Ausbaustufen von der Umschlaghalle bis zum Mega-Verteilzentrum.
// Lkw fahren zwischen den Rampen und dem Kartenrand hin und her (bzw. im Atoll über die Brücke), ab Stufe 7 Drohnen.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { VZSITE as S, heightAt, THEME } from './map.js';
import { VZ_LEVELS } from '../sim/data.js';

const STEEL = 0x8a8e92, WALL = 0xb8bcc4, WALL2 = 0x5a7a9a, ROOF = 0x4a4f58, ASPH = 0x3a3a3e, CONC = 0x9a9890, DARKG = 0x2a3440;

export function buildVZStatic(b, L, brand = 0xc0392b) {
  const { x0, x1, z0, z1, y: Y } = S, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  const P = (u, v) => [cx + u, cz + v];   // lokale Lage: u entlang x, v entlang z
  const box = (u, y, v, w, h, d, c, m, o) => b.boxM(cx + u, Y + y, cz + v, w, h, d, c, m, o);
  // Grundplatte (im Atoll als Kaimauer bis unter Wasser)
  b.boxM(cx, Y - (S.bridge ? 3 : 0.6), cz, W, S.bridge ? 3.02 : 0.62, D, L ? CONC : THEME === 'napoli' ? 0x5a5a5c : 0x8a7a64);
  if (S.bridge) { b.boxM(cx, Y - 0.3, z0 - 0.4, W + 0.8, 0.6, 0.8, 0x7a7870); b.boxM(cx, Y - 0.3, z1 + 0.4, W + 0.8, 0.6, 0.8, 0x7a7870); b.boxM(x1 + 0.4, Y - 0.3, cz, 0.8, 0.6, D, 0x7a7870); }
  if (S.bridge) for (const [ax, az, bx, bz] of S.bridge) {   // Holzbrücke (gerade Stücke entlang x oder z)
    const alongX = az === bz, len = Math.hypot(bx - ax, bz - az) + 4.4, mx = (ax + bx) / 2, mz = (az + bz) / 2, w = alongX ? len : 4.4, d = alongX ? 4.4 : len;
    b.boxM(mx, 1.0, mz, w, 0.35, d, 0x8a6440);   // gleiche Höhe wie die Hängebrücke
    for (const s of [-1, 1]) b.boxM(mx + (alongX ? 0 : s * 2.1), 1.35, mz + (alongX ? s * 2.1 : 0), alongX ? w : 0.15, 0.9, alongX ? 0.15 : d, 0x5a3e24);
    for (let q = 0; q <= len - 4.4; q += 3) for (const s of [-1.8, 1.8]) b.boxM(alongX ? Math.min(ax, bx) + q : mx + s, -1.5, alongX ? mz + s : Math.min(az, bz) + q, 0.5, 2.5, 0.5, 0x5a3e24);
  }
  if (!L) {   // Bauplatz
    if (THEME === 'napoli') {   // Porto Vesta: stillgelegter Hafenhof – alte Stellplätze, Paletten, rostiger Container, Unkraut
      for (let u = -W / 2 + 4; u < W / 2 - 4; u += 4.5) for (const v of [-D / 2 + 5, D / 2 - 5]) box(u, 0.03, v, 0.15, 0.02, 4, 0xb8b4aa);
      for (let k = 0; k < 4; k++) for (let q = 0; q < 2 + (k % 2); q++) box(-W / 2 + 5 + k * 1.6, q * 0.18, -D / 2 + 3, 1.2, 0.16, 1, 0xa88a5a);
      box(W / 2 - 5, 0, -D / 2 + 4, 6, 2.6, 2.4, 0x8a4a2a); box(W / 2 - 5, 2.6, -D / 2 + 4, 6.1, 0.1, 2.5, 0x6a3a22);
      for (let k = 0; k < 14; k++) box(Math.sin(k * 7.3) * W * 0.45, 0.02, Math.cos(k * 3.1) * D * 0.42, 1 + (k % 3) * 0.5, 0.2, 0.8, k % 2 ? 0x6a7a42 : 0x5a6a3a);
    }
    for (const [u, v] of [[-W / 2 + 1, -D / 2 + 1], [W / 2 - 1, -D / 2 + 1], [-W / 2 + 1, D / 2 - 1], [W / 2 - 1, D / 2 - 1]]) { box(u, 0, v, 0.25, 1.4, 0.25, 0xeeeeee); box(u, 1, v, 0.3, 0.3, 0.3, 0xd02020); }
    box(0, 0, 0, 0.3, 3, 0.3, 0x7a5a3a); box(0, 2, 0, 5, 1.6, 0.15, 0xff5a3c); box(0, 2.6, 0.09, 3.6, 0.3, 0.04, 0xffffff);
    return;
  }
  // Hof: Asphalt mit Markierung, Zaun mit Toren
  box(0, 0.01, 5, W - 2, 0.03, D - 12, ASPH);
  for (let u = -W / 2 + 4; u < W / 2 - 4; u += 4.5) box(u, 0.05, D / 2 - 6, 0.15, 0.02, 4, 0xf2f2ee);
  const gateS = S.gate.includes('S'), gateW = S.gate.includes('W'), gateE = S.gate.includes('E'), gv = (S.path[0]?.[1] ?? cz) - cz, gu = (S.path[0]?.[0] ?? cx) - cx;
  for (let u = -W / 2; u <= W / 2; u += 2.6) for (const [v, open] of [[-D / 2, false], [D / 2, gateS && Math.abs(u - gu) < 5]]) if (!open) { box(u, 0, v, 0.12, 2.2, 0.12, STEEL, 'c'); box(u + 1.3, 1.1, v, 2.6, 2.1, 0.03, 0x7a8288); }
  for (let v = -D / 2; v <= D / 2; v += 2.6) for (const [u, open] of [[-W / 2, gateW && Math.abs(v - gv) < 5], [W / 2, gateE && Math.abs(v - gv) < 5]]) if (!open) { box(u, 0, v, 0.12, 2.2, 0.12, STEEL, 'c'); box(u, 1.1, v + 1.3, 0.03, 2.1, 2.6, 0x7a8288); }
  // 1: Umschlaghalle mit vier Rampen nach Süden zum Hof
  const hu = 4, hv = -D / 2 + 6.5, hw = 22, hd = 11, hh = 7;
  box(hu, 0, hv, hw, hh, hd, WALL); box(hu, hh, hv, hw + 0.6, 0.4, hd + 0.6, ROOF); for (let k = -hw / 2 + 1; k < hw / 2; k += 1.1) box(hu + k, 0.2, hv + hd / 2 + 0.02, 0.08, hh - 0.4, 0.04, 0x9aa0a8);
  box(hu, hh - 1.6, hv + hd / 2 + 0.05, hw, 0.8, 0.06, brand);
  for (let k = 0; k < 4; k++) { const u = hu - 7.5 + k * 5; box(u, 0, hv + hd / 2 + 0.06, 3.2, 3.6, 0.06, 0x3a3e44); box(u, 0, hv + hd / 2 + 0.9, 3.6, 1.2, 1.8, CONC); box(u, 3.8, hv + hd / 2 + 0.6, 3.8, 0.15, 1.4, ROOF, 'm', { tilt: -0.15 }); box(u - 1.9, 2.8, hv + hd / 2 + 0.1, 0.25, 0.25, 0.1, 0x3aff6a, 'e'); }
  for (let k = 0; k < 6; k++) box(hu - hw / 2 + 2 + k * 3.6, hh - 0.9, hv - hd / 2 - 0.02, 2.2, 0.6, 0.04, DARKG, 'w');
  for (const u of [-W / 2 + 3, W / 2 - 3]) { box(u, 0, D / 2 - 2, 0.25, 8, 0.25, STEEL, 'c'); box(u, 8, D / 2 - 2, 1.6, 0.3, 0.6, 0x3a3a3a); box(u, 7.9, D / 2 - 2, 1.2, 0.1, 0.4, 0xfff0b0, 'e'); }
  // 2: Sortiergebäude und Förderband in der Höhe
  if (L >= 2) {
    const su = -W / 2 + 7.5, sv = -D / 2 + 5.5;
    box(su, 0, sv, 11, 6, 9, WALL2); box(su, 6, sv, 11.4, 0.3, 9.4, ROOF); for (let k = 0; k < 4; k++) box(su - 4 + k * 2.6, 4.2, sv + 4.52, 1.8, 0.8, 0.04, DARKG, 'w');
    box((su + 5.5 + hu - hw / 2) / 2, 4.6, sv, hu - hw / 2 - su - 5.5, 0.4, 1.2, 0x5a5f68, 'c'); for (let k = 0; k < 4; k++) box(su + 6.2 + k * 0.6, 5.0, sv, 0.45, 0.35, 0.45, 0xc8a070);
    for (const s of [-0.65, 0.65]) box((su + 5.5 + hu - hw / 2) / 2, 5.0, sv + s, hu - hw / 2 - su - 5.5, 0.5, 0.05, 0x9ad0e8, 'g');
  }
  // 3: Lkw-Hof: Pförtnerhaus mit Schranke, geparkte Auflieger
  if (L >= 3) {
    const [pu, pv] = gateS ? [gu + 4, D / 2 - 2.5] : [-W / 2 + 2.5, gv - 4];
    box(pu, 0, pv, 2.6, 2.6, 2.6, 0xe8e4da); box(pu, 2.6, pv, 3, 0.2, 3, ROOF); box(pu, 1.2, pv + 1.31, 2, 0.9, 0.04, DARKG, 'w');
    if (gateS) box(gu, 1, D / 2 - 0.5, 5, 0.15, 0.15, 0xd02020); else box(-W / 2 + 0.5, 1, gv, 0.15, 0.15, 5, 0xd02020);
    for (let k = 0; k < 4; k++) { const u = -W / 2 + 6 + k * 4.5; box(u, 0.4, D / 2 - 6, 2.5, 0.5, 11, 0x2a2a2a); box(u, 0.9, D / 2 - 6, 2.5, 2.8, 11, [0xe8e4da, brand, 0x2f5fa8, 0xe8e4da][k]); for (const s of [-1.1, 1.1]) box(u + s, 0, D / 2 - 9, 0.4, 0.9, 1.6, 0x111111); }
  }
  // 4: Hochregallager mit Zeichen
  if (L >= 4) {
    const ru = W / 2 - 5.5, rv = -D / 2 + 7;
    box(ru, 0, rv, 8, 18, 12, 0xeef0f2); box(ru, 18, rv, 8.4, 0.4, 12.4, ROOF); for (let k = -3.5; k <= 3.5; k += 1) box(ru + k, 0.3, rv + 6.02, 0.1, 17.4, 0.04, 0xc8ccd0);
    box(ru, 12, rv + 6.06, 5, 4, 0.08, brand); box(ru, 13.4, rv + 6.12, 3, 1.2, 0.03, 0xffffff, 'e');
  }
  // 5: Roboterarme auf dem Dach, Drohnen-Landeplatz
  if (L >= 5) {
    for (let k = 0; k < 3; k++) { const u = hu - 6 + k * 6; box(u, hh + 0.4, hv, 1, 0.6, 1, 0xf28c3a); box(u, hh + 1, hv, 0.4, 1.8, 0.4, 0xf28c3a); box(u + 0.9, hh + 2.6, hv, 2, 0.35, 0.35, 0xf28c3a, 'm', { tilt: 0.3 }); box(u + 1.9, hh + 2.1, hv, 0.3, 0.6, 0.6, 0x3a3a3a); }
    if (L >= 2) { const su = -W / 2 + 7.5, sv = -D / 2 + 5.5; box(su, 6.3, sv, 6, 0.1, 6, 0x2a2a2a); box(su, 6.4, sv, 4.6, 0.02, 0.4, 0xf2f2ee); box(su, 6.4, sv, 0.4, 0.02, 4.6, 0xf2f2ee); }
  }
  // 6: Kühlhalle und Werkstatt
  if (L >= 6) {
    const ku = W / 2 - 5, kv = D / 2 - 6;
    box(ku, 0, kv, 8, 6, 9, 0xf2f2ee); box(ku, 4.4, kv - 4.52, 8, 0.6, 0.06, 0x3a8ad0); box(ku, 6, kv, 8.4, 0.3, 9.4, ROOF); for (let k = 0; k < 3; k++) box(ku - 2.5 + k * 2.5, 6.3, kv, 1.4, 0.8, 1.4, 0xc8ccd0);
    box(ku - 8.5, 0, kv + 1, 6, 4.5, 7, 0x9a5a3a); box(ku - 8.5, 0, kv - 2.52, 4, 3.6, 0.06, 0x3a3e44); box(ku - 8.5, 4.5, kv + 1, 6.4, 0.25, 7.4, ROOF);
  }
  // 7: Drohnenturm
  if (L >= 7) {
    const tu = -W / 2 + 2.5, tv = D / 2 - 4;
    for (const [du, dv] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) box(tu + du, 0, tv + dv, 0.4, 20, 0.4, 0xd8dce0, 'c');
    for (let k = 1; k <= 4; k++) box(tu, k * 5, tv, 4.2, 0.3, 4.2, 0x5a5f68); box(tu, 20, tv, 5.4, 0.3, 5.4, 0x2a2a2a); box(tu, 20.3, tv, 0.3, 2, 0.3, 0x8a8e92); box(tu, 22.3, tv, 0.4, 0.4, 0.4, 0xff3a2a, 'e');
  }
  // 8: Stahldach über dem Hof, Leuchtwand mit Logo, Lichtmasten
  if (L >= 8) {
    const ru0 = -W / 2 + 8, ru1 = W / 2 - 12, rv0 = hv + hd / 2 + 3, rv1 = D / 2 - 4;
    for (let u = ru0; u <= ru1; u += 7) for (const v of [rv0, rv1]) box(u, 0, v, 0.5, 9, 0.5, 0x5a5f68, 'c');
    box((ru0 + ru1) / 2, 9.2, (rv0 + rv1) / 2, ru1 - ru0 + 2, 0.08, rv1 - rv0 + 2, 0x9ad0e8, 'g'); for (let u = ru0; u <= ru1; u += 3.5) box(u, 8.9, (rv0 + rv1) / 2, 0.25, 0.35, rv1 - rv0 + 2, 0x5a5f68, 'c'); for (const v of [rv0, rv1]) box((ru0 + ru1) / 2, 8.9, v, ru1 - ru0 + 2, 0.35, 0.3, 0x5a5f68, 'c');
    box(hu, hh + 0.4, hv + hd / 2 - 0.5, 14, 4, 0.3, 0x1a1a1a); box(hu, hh + 0.9, hv + hd / 2 - 0.3, 12, 3, 0.05, brand, 'e'); box(hu, hh + 1.9, hv + hd / 2 - 0.25, 7, 1, 0.04, 0xffffff, 'e');
    for (const [u, v] of [[-W / 2 + 1.5, -2], [W / 2 - 1.5, -2], [8, D / 2 - 1]]) { box(u, 0, v, 0.6, 16, 0.6, STEEL, 'c'); box(u, 16, v, 3, 0.5, 1.2, 0x3a3a3a); box(u, 15.8, v, 2.4, 0.2, 0.9, 0xfff6d0, 'e'); }
  }
  void P;
}

/** Sattelzug in Metern, Front nach +z */
function truckVB(color) {
  const v = new VB(); v.at(0, 0, 0, 0, 1);
  v.box(0, 0.45, 4.6, 2.4, 0.9, 2.6, 0x2a2a2a); v.box(0, 1.1, 4.9, 2.4, 2.2, 2.2, color); v.box(0, 2.1, 6.02, 2.1, 0.9, 0.05, 0x2a3440); v.box(0, 3.3, 4.4, 2.2, 0.6, 1.4, color);
  v.box(0, 0.5, -1.6, 2.4, 0.5, 9.5, 0x2a2a2a); v.box(0, 1.0, -1.6, 2.5, 2.9, 9.6, 0xe8e4da); v.box(1.26, 2.7, -1.6, 0.02, 0.6, 6, color); v.box(-1.26, 2.7, -1.6, 0.02, 0.6, 6, color);
  for (const z of [5.2, 3.6, -4.2, -5.4]) for (const s of [-1.1, 1.1]) v.box(s, 0, z, 0.4, 0.95, 0.95, 0x111111);
  return v;
}

export function buildVZDynamic(L, mats, brand = 0xc0392b) {
  const group = new THREE.Group(); group.name = 'versandzentrum';
  if (!L) return { group, tick() {} };
  const n = VZ_LEVELS[L - 1].trucks, path = S.path, cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const total = cum.at(-1), off = !S.bridge;   // fährt aus der Karte hinaus
  const trucks = Array.from({ length: n }, (_, k) => { const g = truckVB([brand, 0x2f5fa8, 0xe3bd63, 0x3a8a5a][k % 4]).build(mats); group.add(g); return { g, ph: k / n }; });
  const at = (d) => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const t = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), a = path[i - 1], b = path[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])]; };
  const groundY = (x, z) => (S.bridge && x < S.x0 && x > 182 ? 1.35 : x > S.x0 && x < S.x1 && z > S.z0 && z < S.z1 ? S.y : heightAt(x, z));
  // Drohnen ab Stufe 7
  const drones = [];
  // Drohnen ab Stufe 7: starten mit Paket vom Turm, fliegen aus der Karte zu den Kunden, kommen leer zurück und landen
  if (L >= 7) for (let k = 0; k < 4; k++) {
    const v = new VB(); v.at(0, 0, 0, 0, 1); v.box(0, 0, 0, 0.8, 0.25, 0.8, 0x2a2a2a); for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) v.box(dx, 0.2, dz, 0.5, 0.04, 0.5, 0x9a9a9a); v.box(0, 0.25, 0, 0.12, 0.12, 0.12, 0xff3a2a, 'e');
    const p = new VB(); p.at(0, 0, 0, 0, 1); p.box(0, -0.45, 0, 0.5, 0.4, 0.5, 0xc8a070);
    const g = new THREE.Group(), pkg = p.build(mats); g.add(v.build(mats)); g.add(pkg); group.add(g); drones.push({ g, pkg, k });
  }
  const tower = { x: S.x0 + 2.5, z: S.z1 - 4 };
  const CYCLE = 2 * (total / 9) + 22;   // hin, Pause draußen, zurück, Pause an der Rampe
  function tick(time) {
    for (const T of trucks) {
      const c = ((time / CYCLE + T.ph) % 1) * CYCLE, drive = total / 9;
      let d, back = false;
      if (c < 10) d = 0;
      else if (c < 10 + drive) d = (c - 10) / drive * total;
      else if (c < 22 + drive) d = total;
      else { d = total * (1 - (c - 22 - drive) / drive); back = true; }
      const [x, z, yaw] = at(Math.max(0, Math.min(total, d))), hide = off && (Math.abs(x) > 281 || Math.abs(z) > 281);
      T.g.visible = !hide; T.g.position.set(x, groundY(x, z) + 0.02, z); T.g.rotation.y = back ? yaw + Math.PI : yaw;
      if (!off && d >= total - 0.01) T.g.rotation.y = yaw + Math.PI;   // Atoll: am Brückenende wenden
    }
    // Drohnen: Turm → steigen → hinaus zu den Kunden (aus der Karte) → Pause → leer zurück → landen → neues Paket
    const pad = S.y + 20.55, cruise = pad + 14, len = Math.hypot(tower.x, tower.z) || 1, ox = tower.x / len, oz = tower.z / len, FAR = 170, V = 16;
    const tClimb = 3, tFly = FAR / V, C = 4 + tClimb + tFly + 6 + tFly + tClimb;
    for (const D of drones) {
      const c = ((time + D.k * C / 4) % C), spread = (D.k - 1.5) * 0.35, dx = ox * Math.cos(spread) - oz * Math.sin(spread), dz = ox * Math.sin(spread) + oz * Math.cos(spread);
      const slot = [(D.k % 2 - 0.5) * 2.4, (Math.floor(D.k / 2) - 0.5) * 2.4];
      let x = tower.x + slot[0], z = tower.z + slot[1], y = pad, out = true, u;
      if (c < 4) { /* steht auf dem Turm, wird beladen */ }
      else if ((u = c - 4) < tClimb) y = pad + (cruise - pad) * u / tClimb;
      else if ((u = c - 4 - tClimb) < tFly) { x += dx * V * u; z += dz * V * u; y = cruise; }
      else if ((u = c - 4 - tClimb - tFly) < 6) { x += dx * FAR; z += dz * FAR; y = cruise; out = false; }
      else if ((u = c - 10 - tClimb - tFly) < tFly) { x += dx * (FAR - V * u); z += dz * (FAR - V * u); y = cruise; out = false; }
      else { u = c - 10 - tClimb - 2 * tFly; y = cruise - (cruise - pad) * Math.min(1, u / tClimb); out = false; }
      D.g.position.set(x, y + Math.sin(time * 6 + D.k) * 0.05, z); D.g.rotation.y = Math.atan2(dx, dz);
      D.pkg.visible = out; D.g.visible = Math.abs(x) < 290 && Math.abs(z) < 290;
    }
  }
  void THEME;
  return { group, tick };
}
