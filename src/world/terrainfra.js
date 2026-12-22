// Welt 10 Terra Grande: Verkehrswege aus dem Masterplan – Gleise, Bahnhöfe, Brücken über Flüsse und Gleise,
// Bahnübergänge mit Schranken, Leitplanken der Autobahn – und die Vegetation je Landschaft.
import * as M from './models.js';
import { VOX } from './voxel.js';
import { terraLines, terraWater, terraWaterY, terraDeckY, terraRailAt, terraRoadAt, terraRegion, terraSite, terraIslandD, shoreDistP, TERRA_OFF, RAIL_W } from './terra.js';
import { inFarm, inParcel, inPad, nearPlotRoad, roadAt, rnd, fbm } from './map.js';
import { FARM10, GP_ZONES } from './terraplan.js';

const walk = (p, step, fn) => {   // entlang eines Linienzugs, fn(x, z, yaw, s, nx, nz)
  let s0 = 0;
  for (let k = 0; k < p.length - 1; k++) {
    const [ax, az] = p[k], [bx, bz] = p[k + 1], len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az), nx = (bz - az) / len, nz = -(bx - ax) / len;
    for (let s = (step - (s0 % step)) % step; s < len; s += step) fn(ax + (bx - ax) * s / len, az + (bz - az) * s / len, yaw, s0 + s, nx, nz);
    s0 += len;
  }
};
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, u = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)) : 0; return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u); };
const segX = (a, b, c, d) => {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t > 0 && t < 1 && u > 0 && u < 1 ? { x: a[0] + r[0] * t, z: a[1] + r[1] * t, yawA: Math.atan2(r[0], r[1]), yawB: Math.atan2(s[0], s[1]) } : null;
};

export function buildTerraInfra({ chunkOf, smallOf, mark, tileTop }) {
  const L = terraLines();
  const STEEL = 0x5a6470, CONC = 0xb8b4aa, RAILC = 0x6a6e74, SLEEP = 0x5a4634;
  // ---------- Gleise: liegen exakt auf dem gemeinsamen Höhenprofil (dasselbe nutzt der Zug) ----------
  const isBridge = (x, z, y) => !!terraWater(x, z) || tileTop(x, z) < y - 1.6;
  walk(L.rail, 1.5, (x, z, yaw, s) => {
    const y = L.railY(s), br = isBridge(x, z, y), b = chunkOf(x, z); b.at(x, y, z, yaw, 1);
    if (br) {   // Stahlbrücke: Deck, Fachwerk-Träger, Pfeiler bis zum Grund
      b.box(0, -0.9, 0, 5.4, 0.9, 1.55, CONC);
      for (const sx of [-2.9, 2.9]) { b.box(sx, 0, 0, 0.35, 0.35, 1.55, STEEL); b.box(sx, 2.6, 0, 0.35, 0.35, 1.55, STEEL); if (Math.round(s / 1.5) % 2 === 0) b.box(sx, 0.3, 0, 0.22, 2.4, 0.22, STEEL, 'm', { tilt: Math.round(s / 3) % 2 ? 0.7 : -0.7 }); }
      if (Math.round(s / 1.5) % 8 === 0) { const g = terraWater(x, z) ? terraWaterY(x, z) - 1.5 : tileTop(x, z); b.box(0, g - y, 0, 2.4, y - 0.9 - g, 2.4, CONC); }
    } else b.box(0, -1.2, 0, 3.6, 1.2, 1.55, 0x8a8478);          // Schotterbett (füllt bis zum Gelände)
    b.box(0, 0, 0, 2.7, 0.16, 0.36, SLEEP); b.box(0, 0, 0.75, 2.7, 0.16, 0.36, SLEEP);
    for (const sx of [-0.72, 0.72]) b.box(sx, 0.16, 0, 0.12, 0.16, 1.54, RAILC, 'c');
  });
  // Oberleitungsmasten
  walk(L.rail, 40, (x, z, yaw, s, nx, nz) => {
    const mx = x + nx * 3.4, mz = z + nz * 3.4; if (terraWater(mx, mz) || terraRoadAt(mx, mz) || isBridge(x, z, L.railY(s))) return;
    const b = smallOf(mx, mz), y = Math.min(tileTop(mx, mz), L.railY(s)); b.at(mx, y, mz, yaw, 1); b.box(0, 0, 0, 0.3, 6.4 + L.railY(s) - y, 0.3, 0x7a7e82); b.box(1.6, 6.1 + L.railY(s) - y, 0, 3.4, 0.2, 0.2, 0x7a7e82);
  });
  // ---------- Bahnhöfe ----------
  for (const st of L.stations) {
    let best = null; walk(L.rail, 2, (x, z, yaw, s, nx, nz) => { const d = Math.hypot(x - st.x, z - st.z); if (!best || d < best.d) best = { d, x, z, yaw, nx, nz, s }; });
    const big = st.kind === 'gueter' ? 0 : st.id === 'stadt' ? 2 : 1, len = big === 2 ? 90 : 46, ry = L.railY(best.s);
    for (const side of big === 2 ? [-1, 1] : [1]) {
      const px = best.x + best.nx * 4.6 * side, pz = best.z + best.nz * 4.6 * side, y = ry - 0.1;
      const b = chunkOf(px, pz); b.at(px, y, pz, best.yaw, 1);
      if (!big) { b.box(0, -1.2, 0, 3.6, 2.2, len, CONC); for (let q = -len / 2 + 6; q < len / 2; q += 10) { b.box(0, 1.0, q, 2.4, 2.4, 6, [0x3a7a8a, 0xd8a040, 0xc0392b, 0x8a8a88][Math.abs(Math.round(q)) % 4]); } continue; }
      b.box(0, -1.2, 0, 3.6, 2.15, len, CONC); b.box(side * 1.6, 0.95, 0, 0.3, 0.02, len, 0xf2e04a);
      for (let q = -len / 2 + 6; q < len / 2 - 4; q += 8) { b.box(side * 0.6, 0.95, q, 0.15, 3.2, 0.15, 0x3a3a3a); }
      b.box(side * 0.6, 4.15, 0, 3.2, 0.18, len - 6, big === 2 ? 0xc0392b : 0x4a5a6a);
      b.box(side * 0.2, 2.2, -len / 2 + 4, 0.1, 0.9, 2.2, 0x2f5fa8, 'e');   // Stationsschild
      mark(px, pz, 4);
    }
    if (big === 2) {   // Empfangsgebäude am Bahnhofsvorplatz
      const sg = [1, -1].find((q) => !terraRoadAt(best.x + best.nx * 14 * q, best.z + best.nz * 14 * q) && !terraRoadAt(best.x + best.nx * 20 * q, best.z + best.nz * 20 * q)) ?? 1;
      const hx = best.x + best.nx * 14 * sg, hz = best.z + best.nz * 14 * sg, y = tileTop(hx, hz), b = chunkOf(hx, hz); b.at(hx, y, hz, best.yaw, 1);
      b.box(0, 0, 0, 9, 7, 36, 0xe7dfca); b.box(0, 7, 0, 10, 0.6, 37, 0x8a4a30); b.box(0, 7.6, 0, 6, 3, 12, 0xe7dfca); b.box(0, 10.6, 0, 6.6, 0.5, 12.6, 0x8a4a30);
      b.box(-4.6, 4.5, 0, 0.2, 1.4, 10, 0x2f5fa8); b.box(-4.6, 0, 0, 0.3, 3.4, 4, 0x6a4a30); b.box(-4.6, 8.4, 0, 0.3, 1.6, 1.6, 0xf2f2ee, 'e');
      mark(hx, hz, 10);
    }
  }
  // ---------- Straßen: durchgehende Fahrbahn auf dem Höhenprofil, Brücken mit Pfeilern, Leitplanken ----------
  const ASP = 0x4c4d4f, GRAV = 0xa09888, LINE = 0xe8e2d0;
  for (const r of L.roads) {
    const hw = r.t === 'hw', col = r.t === 'side' ? GRAV : r.t === 'gasse' ? 0xc4ac86 : r.t === 'calle' ? 0x6a6560 : ASP;
    const others = L.roads.filter((o) => o !== r), inOther = (x, z, pad = 0.2) => others.some((o) => o.p.some((pt, i) => i < o.p.length - 1 && segD(x, z, pt, o.p[i + 1]) < o.w / 2 + pad));
    const earlier = L.roads.slice(0, L.roads.indexOf(r));
    walk(r.p, 2, (x, z, yaw, s) => {
      if (earlier.some((o) => o.p.some((pt, i) => i < o.p.length - 1 && segD(x, z, pt, o.p[i + 1]) < o.w / 2 - 0.3))) return;   // Einmündung: die andere Fahrbahn liegt schon da
      const y = r.yAt(s), br = isBridge(x, z, y), b = chunkOf(x, z); b.at(x, y, z, yaw, 1);
      b.box(0, br ? -0.25 : -0.7, 0, r.w, br ? 0.29 : 0.74, 2.06, col);           // Fahrbahn (füllt bis zum Gelände)
      if (r.t === 'city' || r.t === 'avenue' || r.t === 'calle') { const sw = r.t === 'avenue' ? 2 : r.t === 'calle' ? 1.1 : 1.5, nx = Math.cos(yaw), nz = -Math.sin(yaw);
        for (const sx of [-(r.w / 2 - sw / 2), r.w / 2 - sw / 2]) if (!inOther(x + nx * sx, z + nz * sx, 0.6)) b.box(sx, 0.04, 0, sw, 0.12, 2.06, 0xb8b4aa); }   // Gehwege (nicht über Kreuzungen)
      if (r.t === 'avenue' && !inOther(x, z, 1)) { b.box(0, 0.04, 0, 2.4, 0.3, 2.06, 0x9a9488); b.box(0, 0.34, 0, 2.0, 0.08, 2.06, 0x5f9a42);   // Mittelstreifen mit Palmen
        if (Math.round(s) % 14 < 2) { const sb = smallOf(x, z); sb.at(x, y + 0.42, z, s); M.palm(sb, 24, Math.floor(s)); sb.at(0, 0, 0, 0); } }
      if (hw) { if (Math.floor(s / 4) % 2 === 0) b.box(0, 0.04, 0, 0.22, 0.02, 2.06, LINE); for (const sx of [-(r.w / 2 - 0.5), r.w / 2 - 0.5]) b.box(sx, 0.04, 0, 0.16, 0.02, 2.06, LINE); }
      if (!br) return;
      b.box(0, -1.15, 0, r.w + 1, 0.9, 2.06, CONC);                                  // Brückenträger
      for (const sx of [-(r.w / 2 + 0.25), r.w / 2 + 0.25]) { b.box(sx, 0, 0, 0.5, 0.7, 2.06, CONC); b.box(sx, 0.7, 0, 0.12, 0.5, 2.06, 0x9aa0a6, 'c'); }
      if (Math.round(s) % 12 < 2) { const g = terraWater(x, z) ? terraWaterY(x, z) - 1.5 : tileTop(x, z); if (y - 1.15 - g > 0.3) for (const sx of [-r.w / 3, r.w / 3]) b.box(sx, g - y, 0, 1.4, y - 1.15 - g, 1.4, CONC); }
    });
    if (hw) walk(r.p, 4, (x, z, yaw, s, nx, nz) => {   // Leitplanken + Mittelleitplanke (nicht auf Brücken, dort Geländer)
      const y = r.yAt(s); if (isBridge(x, z, y)) return;
      for (const off of [-(r.w / 2 + 0.6), 0.0, r.w / 2 + 0.6]) {
        const px = x + nx * off, pz = z + nz * off; if (off && (terraWater(px, pz) || (terraRoadAt(px, pz) && terraRoadAt(px, pz) !== 'hw') || terraRailAt(px, pz, 3))) continue;
        const b = smallOf(px, pz); b.at(px, y, pz, yaw, 1); b.box(0, 0, 0, 0.12, 0.55, 0.12, 0x8a8e92); b.box(0, 0.45, 0, off === 0 ? 0.5 : 0.08, 0.3, 4, off === 0 ? CONC : 0xb8bcc0, 'c');
      }
    });
  }
  // Wendeschleifen an Straßenenden im Gelände (nicht am Kartenrand)
  for (const r of L.roads) for (const [e, q] of [[r.p[0], r.p[1]], [r.p[r.p.length - 1], r.p[r.p.length - 2]]]) {
    const [x, z] = e; if (r.t === 'city' || Math.abs(x - TERRA_OFF.x) > 540 || Math.abs(z - TERRA_OFF.z) > 540) continue;
    if (L.roads.some((o) => o !== r && o.p.some((pt, i) => i < o.p.length - 1 && segD(x, z, pt, o.p[i + 1]) < o.w / 2 + 2))) continue;   // mündet in eine andere Straße
    const y = r.yAt(e === r.p[0] ? 0 : r.total), b = chunkOf(x, z); b.at(x, y, z, Math.atan2(x - q[0], z - q[1]), 1);
    b.box(0, -0.7, 0, r.w + 6, 0.74, r.w + 6, r.t === 'side' ? GRAV : ASP); b.box(0, -0.7, 0, r.w + 8, 0.7, r.w + 2, r.t === 'side' ? GRAV : ASP);
  }
  // Autobahn läuft über den Kartenrand hinaus ins Hinterland
  for (const r of L.roads) if (r.t === 'hw') for (const [e, q] of [[r.p[0], r.p[1]], [r.p[r.p.length - 1], r.p[r.p.length - 2]]]) {
    const [x, z] = e; if (Math.abs(x - TERRA_OFF.x) < 540 && Math.abs(z - TERRA_OFF.z) < 540) continue;
    const dx = x - q[0], dz = z - q[1], l = Math.hypot(dx, dz), b = chunkOf(x, z); b.at(x + dx / l * 200, 1.4, z + dz / l * 200, Math.atan2(dx, dz), 1);
    b.box(0, 0, 0, r.w, 0.1, 400, ASP); for (let k = -196; k < 200; k += 8) b.box(0, 0.1, k, 0.22, 0.02, 4, LINE);
  }
  // ---------- Bahnübergänge: Bohlen, Andreaskreuze, Schranken ----------
  for (const c0 of L.levelX) for (const r of L.roads.filter((q) => q.name === c0.road)) for (let i = 0; i < r.p.length - 1; i++) for (let k = 0; k < L.rail.length - 1; k++) {
    const c = segX(r.p[i], r.p[i + 1], L.rail[k], L.rail[k + 1]); if (!c || Math.hypot(c.x - c0.x, c.z - c0.z) > 2) continue;
    const y = c0.y, b = chunkOf(c.x, c.z);
    b.at(c.x, y, c.z, c.yawB, 1); b.box(0, 0.02, 0, r.w + 1, 0.3, 3.2, 0x6a5a48);
    for (const sd of [-1, 1]) {
      const ex = c.x + Math.sin(c.yawA) * sd * 6, ez = c.z + Math.cos(c.yawA) * sd * 6, px = ex + Math.cos(c.yawA) * (r.w / 2 + 1) * sd, pz = ez - Math.sin(c.yawA) * (r.w / 2 + 1) * sd;
      b.at(px, tileTop(px, pz), pz, c.yawA, 1);
      b.box(0, 0, 0, 0.18, 3.0, 0.18, 0xf2f2ee); b.box(0, 2.7, 0, 1.6, 0.22, 0.08, 0xc0392b, 'm', { tilt: 0, yaw: 0.6 }); b.box(0, 2.7, 0, 1.6, 0.22, 0.08, 0xf2f2ee, 'm', { yaw: -0.6 });
      b.box(0.35, 2.0, 0, 0.3, 0.3, 0.2, 0xd83a2a, 'e');
      b.box(-0.6 * sd, 0, 0, 0.5, 1.1, 0.5, 0xf2f2ee);   // Schrankenantrieb, Baum offen (senkrecht)
      for (let q = 0; q < 5; q++) b.box(-0.6 * sd, 1.1 + q * 0.9, 0, 0.14, 0.9, 0.14, q % 2 ? 0xc0392b : 0xf2f2ee);
    }
    b.at(0, 0, 0, 0);
  }
  // Wegweiser-Steine an den Toren der Großprojekte (Grundstücke für Phase 3 sichtbar)
  return L;
}

/** Vegetation je Landschaft. Großprojekt-Flächen und die Mega-Farm bleiben frei (spätere Phasen). */
export function terraVegetation({ chunkOf, smallOf, free, tileTop, houses }) {
  const O = TERRA_OFF, [fx0, fz0, fx1, fz1] = FARM10.r; let trees = 0;
  for (let pz = -556; pz < 556; pz += 6) for (let px = -556; px < 556; px += 6) {
    const jx = px + O.x + (rnd(px, pz) - 0.5) * 5, jz = pz + O.z + (rnd(pz, px) - 0.5) * 5;
    const qx = jx - O.x, qz = jz - O.z;
    const inF = qx > fx0 - 6 && qx < fx1 + 6 && qz > fz0 - 60 && qz < fz1 + 6;
    if (!free(jx, jz, 1.2) || terraWater(jx, jz)) continue;
    if (terraRoadAt(jx, jz) || terraRailAt(jx, jz, 5) || roadAt(jx, jz)) continue;
    const site = terraSite(jx, jz, 3), y = tileTop(jx, jz), r = rnd(jx * 1.3, jz * 0.7), rot = rnd(jz, jx) * 6.28, b = chunkOf(jx, jz);
    const sd = shoreDistP(qx, qz), isl = terraIslandD(jx, jz) < 0;
    if (inF) { if (r < 0.04) { const s = smallOf(jx, jz); s.at(jx, y, jz, rot); M.bush(s, r * 77); } continue; }
    if (GP_ZONES.some(([a, b0, c, d]) => qx > a && qx < c && qz > b0 && qz < d)) continue;   // Großprojekte pflanzen selbst
    if (site && !['safari', 'staudamm', 'luxusinsel', 'solar', 'tempel', 'mangroven'].includes(site)) { if (r < 0.03) { const s = smallOf(jx, jz); s.at(jx, y, jz, rot); M.shrub(s, r * 77); } continue; }
    if (isl) {
      if (y > 9) { if (r < 0.06) { b.at(jx, y, jz, rot); M.rock(b, r * 99); } continue; }
      if (r < 0.32) { b.at(jx, y, jz, rot); M.palm(b, 18 + Math.floor(rnd(jx, 1) * 14), Math.floor(r * 999)); trees++; }
      else if (r < 0.42) { const s = smallOf(jx, jz); s.at(jx, y, jz, rot); M.fern(s, r * 9); }
      continue;
    }
    if (sd < 22 && sd > 3) { if (r < 0.16) { b.at(jx, y, jz, rot); M.palm(b, 18 + Math.floor(rnd(jx, 1) * 12), Math.floor(r * 999)); trees++; } continue; }
    const reg = terraRegion(jx, jz), n = fbm(jx / 40 + 3, jz / 40, 2);
    // Waldgruppen: Dichte aus großem Rauschen (Haine, Lichtungen), Art-Mischung aus zweitem Rauschen, Größe je Baum
    const grp = fbm(jx / 58 - 11, jz / 58 + 6, 2), mix = fbm(jx / 33 + 21, jz / 33 - 4, 2), dens = 0.45 + 1.1 * Math.max(0, Math.min(1, (grp + 0.2) / 0.45));
    const sc = VOX * (0.82 + rnd(jx * 0.9, jz * 1.7) * 0.5), put = (fn, small = false) => { const t = small ? smallOf(jx, jz) : b; t.at(jx, y, jz, rot, sc); fn(t); trees += small ? 0 : 1; };
    const rockGrp = (k) => { for (let q = 0; q < k; q++) { const ox = (rnd(jx, q) - 0.5) * 6, oz = (rnd(q, jz) - 0.5) * 6; b.at(jx + ox, tileTop(jx + ox, jz + oz) - 0.2, jz + oz, rnd(q, jx) * 6.28, VOX * (0.8 + rnd(jz, q) * 1.4)); M.rock(b, r * 99 + q); } };
    switch (reg) {
      case 'russland':
        if (y > 22) { if (r < 0.03) rockGrp(1 + Math.floor(r * 60)); break; }
        if (r < (0.2 + n * 0.25) * dens) put((t) => (y < 11 && mix > 0.15 && r > 0.02 ? M.birch(t, 20 + Math.floor(r * 30), r * 99) : M.spruce(t, 18 + Math.floor(rnd(jz, jx) * 18), r * 99, y > 10)));
        else if (r > 0.985) rockGrp(2);
        break;
      case 'wueste':
        if (r < 0.02 * dens) put((t) => M.cactus(t, Math.floor(r * 9999)));
        else if (r < 0.04) { if (grp > 0.2) rockGrp(2 + Math.floor(r * 50)); else { b.at(jx, y, jz, rot, sc); M.rock(b, r * 99); } }
        else if (r < 0.04 + 0.05 * dens) put((t) => M.shrub(t, r * 77), true);
        break;
      case 'safari':
        if (r < 0.04 * dens) put((t) => M.rainTree(t, 16 + Math.floor(rnd(jz, jx) * 14), r * 99));
        else if (r < 0.04 * dens + 0.05) put((t) => M.shrub(t, r * 77), true);
        else if (r > 0.99) rockGrp(1 + Math.floor((r - 0.99) * 300));
        break;
      case 'amazonas':
        if (grp < -0.36 && r > 0.05) { if (r < 0.2) put((t) => (r < 0.12 ? M.fern(t, r * 9) : M.broadLeaf(t, r * 9)), true); break; }   // Lichtung
        if (r < (0.4 + n * 0.2) * Math.max(0.8, Math.min(1.2, dens))) put((t) => { if (r < 0.012) M.kapok(t, 50 + Math.floor(r * 400), r * 99); else if (mix > 0.18 && r < 0.12) M.tallTree(t, 38 + Math.floor(rnd(jz, jx) * 14), r * 99); else if (mix < -0.2 && r < 0.2) M.rainTree(t, 22 + Math.floor(r * 40), r * 99); else M.jungleTree(t, 26 + Math.floor(rnd(jz, jx) * 18), r * 99); });
        else if (r < 0.56) put((t) => (r < 0.46 ? M.fern(t, r * 9) : r < 0.51 ? M.broadLeaf(t, r * 9) : M.banana(t, r * 9)), true);
        break;
      case 'florida':
        if (r < 0.3 * Math.min(1.2, dens)) put((t) => (y < 2 ? M.mangrove(t, r * 99) : M.cypress(t, 22 + Math.floor(r * 30), r * 99)));
        break;
      case 'mexiko':
        if (site === null && r < 0.03) put((t) => M.palm(t, 20 + Math.floor(r * 200), Math.floor(r * 500)));
        else if (r < 0.06) put((t) => M.bush(t, r * 77), true);
        break;
      default:   // Mittelmeer-Hügel: Olivenhaine, Zypressengruppen, Schirmkronen, Macchia
        if (r < (0.04 + Math.max(0, n) * 0.12) * dens) put((t) => (mix > 0.22 ? M.cypress(t, 24 + Math.floor(r * 120), r * 99) : mix < -0.25 && r < 0.05 ? M.rainTree(t, 16 + Math.floor(r * 100), r * 99) : M.oliveTree(t, r, 1 + rnd(jz, 3) * 0.2)));
        else if (r < 0.12 + 0.04 * dens) put((t) => M.bush(t, r * 77), true);
        else if (r > 0.993) rockGrp(1 + Math.floor((r - 0.993) * 400));
    }
  }
  void houses; void inFarm; void inParcel; void inPad; void nearPlotRoad;
  return trees;
}
