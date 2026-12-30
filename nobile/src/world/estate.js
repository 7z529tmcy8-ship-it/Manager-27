// Das eigene Weingut: Lagen mit Reben (je nach Monat), Trüffelhaine mit Eichen und Hunden,
// Hofgebäude, die mit jeder Ausbaustufe sichtbar wachsen, und die automatische Weinlese mit Helfern und Maschinen.
import * as THREE from '../../../vendor/three.module.min.js';
import { VB } from '../../../src/world/voxel.js';
import { MAP, HALF, N, T, rnd, heightAt, kindAt } from './map.js';
import * as M from './models.js';
import { PLOTS, YARD, UPGRADES } from '../sim/data.js';
import * as S from '../sim/sim.js';

const U = 0.25;
const pickMat = new THREE.MeshBasicMaterial({ visible: false });

// Bauplätze auf dem Hof: [x, z, Drehung] je Welt
const SLOTS = {
  riviera: { rebschule: [64.5, -38.5], haus: [76.5, -39], hunde: [88.5, -38.5], kelter: [65, -24], keller: [76, -24], fass: [87, -24], manu: [63.5, -9.5], kuehl: [70.5, -9.5], shop: [78, -9.5], vino: [87.5, -9], fuhr: [74, -4] },
  lavandes: { rebschule: [-17, -36], haus: [0, -36], hunde: [17, -36], kelter: [28, -36], keller: [39, -36], fass: [-17, -22], manu: [-6, -22], kuehl: [4, -22], shop: [14, -22], vino: [30, -21.5], fuhr: [42, -20] },
};

export function createEstate(mats, scene, s0) {
  const id = MAP.id, root = new THREE.Group(); scene.add(root);
  const plots = PLOTS[id], slots = SLOTS[id], yard = YARD[id];
  const groups = { plots: {}, bau: {} }, pickables = [], keyOf = {};
  const yardY = (z) => MAP.yardH ? MAP.yardH(z) : heightAt(0, z);
  const mk = (b, shadow = true) => b.build(mats, { shadow });
  const swap = (bucket, key, g) => { if (bucket[key]) { bucket[key].traverse((o) => o.geometry?.dispose()); root.remove(bucket[key]); } bucket[key] = g; if (g) root.add(g); };

  // ---------- Reben ----------
  // Rebzeilen liegen an der Außenkante jeder Terrasse (und bei tiefen Terrassen eine zweite Zeile weiter innen)
  const rowTiles = {};
  for (const p of plots) {
    if (p.kind !== 'v') continue;
    const list = [];
    for (let z = Math.ceil(p.r[1]); z < p.r[3]; z++) for (let x = Math.ceil(p.r[0]) + 0.5; x < p.r[2]; x += 1) {
      const zc = z + 0.5, h = heightAt(x, zc); let e = 0;
      while (e < 8 && Math.abs(heightAt(x, zc + e + 1) - h) < 0.3) e++;
      const front = heightAt(x, zc + e + 1) < h - 0.3;
      if ((e === 0 || e === 2) && front && kindAt(x, zc) === T.VINE) list.push({ x, z: zc + (e === 0 ? -0.1 : 0), h, u: (x - p.r[0]) / (p.r[2] - p.r[0]), post: Math.round(x) % 3 === 0 });
    }
    rowTiles[p.id] = list;
  }
  const leafCol = (st, g) => (st === 2 ? 0x8ab84a : st === 8 ? 0x7a9a3a : st === 9 ? g.autumn : 0x4f8a34);
  function buildVines(pid, s) {
    const p = s.plots[pid], b = new VB(), def = plots.find((q) => q.id === pid);
    if (!p) { buildForSale(b, def); return mk(b); }
    const g = S.grapeOf(s, p.grape), st = S.stageOf(s, pid), hv = s.harvest[pid], young = p.age < 3;
    const berryMat = g.glow ? 'e' : g.gold ? 'c' : 'm', ripeC = g.berry, greenC = 0x9ab850;
    for (const t of rowTiles[pid]) {
      b.at(t.x, t.h, t.z, 0, U);
      if (t.post) b.box(-2, 0, 0, 0.5, 8.4, 0.5, 0x8a7a62);
      b.box(0, 7.6, 0, 4, 0.15, 0.15, 0x6a6a68);                               // Draht
      const trunkH = young ? 2.5 : 5;
      b.box(0, 0, 0, 0.6, trunkH, 0.6, 0x5a3e2a); b.box(0, trunkH - 0.4, 0, 3.6, 0.5, 0.5, 0x5a3e2a);   // Stamm und Bogen
      if (st === 0) { b.box(-1.4, trunkH, 0, 0.3, 1, 0.3, 0x6a4a32); b.box(1.2, trunkH, 0, 0.3, 0.8, 0.3, 0x6a4a32); continue; }
      if (st === 1) { b.box(-1.2, trunkH + 0.2, 0, 0.7, 0.7, 0.7, 0xa8d060); b.box(1, trunkH + 0.2, 0, 0.7, 0.7, 0.7, 0xa8d060); continue; }
      const full = st >= 3 && !young, cw = full ? 4.2 : 2.6, chh = full ? (st === 9 ? 2.6 : 3.8) : 1.8, cd = full ? 2.3 : 1.6;
      const lc = leafCol(st, g), vary = rnd(t.x, t.z) > 0.5 ? 1 : 0.9;
      b.box(0, trunkH + 0.2, 0, cw, chh, cd, M.darker(lc, vary));
      if (full) b.box((rnd(t.z, t.x) - 0.5) * 1.5, trunkH + chh, 0, cw * 0.7, 1.2, cd * 0.8, M.darker(lc, 0.93));
      if (st === 4) for (let k = 0; k < 3; k++) b.box(-1.4 + k * 1.4, trunkH + chh - 0.2, cd / 2, 0.5, 0.5, 0.3, 0xf2eccc);
      // Trauben: hängen unter dem Laub. Während der Lese verschwinden sie hinter den Helfern.
      const harvested = st === 8 || st === 9 || (hv != null && t.u < hv);
      if (st >= 5 && st <= 7 && !harvested && !young) {
        const big = st === 7 ? 1 : st === 6 ? 0.85 : 0.6;
        for (const ox of [-1.1, 0.9]) {
          const c = st === 5 ? greenC : st === 6 ? (rnd(t.x + ox, t.z) > 0.5 ? ripeC : M.darker(greenC, 0.9)) : ripeC;
          b.box(ox, trunkH - 1.6 * big, cd / 2 - 0.4, 1.1 * big, 1.8 * big, 1 * big, c, st >= 6 && c === ripeC ? berryMat : 'm');
        }
      }
    }
    // Ausbau sichtbar im Weinberg
    const r = def.r, cx = (r[0] + r[2]) / 2, cz = (r[1] + r[3]) / 2;
    if (s.upg.lese >= 3) { for (let z = r[1] + 1; z < r[3]; z += 1) { const x = r[2] - 1.2, h = heightAt(x, z); b.at(x, h, z, 0, U); b.box(0, 1, 0, 0.5, 0.4, 4, 0x8a8a8a, 'c'); b.box(0, 0, 0, 0.4, 1, 0.4, 0x6a6a6a); } }   // Monorail-Schiene
    if (s.upg.wasser >= 3) for (const t of rowTiles[pid]) { if (!t.post) continue; b.at(t.x, t.h, t.z, 0, U); b.box(0, 1.2, 0.5, 12, 0.3, 0.3, 0x1e1e1e); }   // Tropfschläuche
    if (s.upg.pflege >= 3 && st <= 2) for (const t of rowTiles[pid]) { if (Math.round(t.x) % 4) continue; b.at(t.x, t.h, t.z + 0.6, 0, U); b.box(0, 0, 0, 0.9, 1, 0.9, 0x9a2a1e); }   // Frostkerzen
    if (s.upg.pflege >= 4 && st >= 4 && st <= 7) for (const t of rowTiles[pid]) { b.at(t.x, t.h, t.z, 0, U); b.box(0, 9, 0, 4, 0.2, 4, 0xd8dce0, 'g'); }   // Hagelnetze über den Zeilen
    if (s.upg.pflege >= 7) { const h = heightAt(cx, cz); b.at(cx, h, cz, 0, U); b.box(0, 0, 0, 1.2, 36, 1.2, 0xd8d8d8, 'c'); b.box(0, 36, 1, 2, 2, 2, 0x6a6a6a); }   // Frost-Windrad (Rotor dreht in update)
    return mk(b);
  }
  function buildForSale(b, def) {
    const r = def.r, cx = (r[0] + r[2]) / 2, cz = r[3] - 2, h = heightAt(cx, cz);
    // verwilderte Terrassen: Gras und Ginster
    for (let z = r[1] + 1; z < r[3]; z += 2.2) for (let x = r[0] + 1; x < r[2]; x += 2.3) { const q = rnd(x, z); if (q > 0.45) continue; const y = heightAt(x, z); b.at(x, y, z, q * 6, U); b.box(0, 0, 0, 2.2, 1.2 + q * 2, 2, q < 0.15 ? 0xc8b040 : 0x8a9a4a); }
    b.at(cx, h, cz, 0, U); b.box(-2, 0, 0, 0.6, 7, 0.6, 0x7a5a3a); b.box(2, 0, 0, 0.6, 7, 0.6, 0x7a5a3a); b.box(0, 4.2, 0.2, 6.4, 3.4, 0.4, 0xf2ece0); b.box(0, 5.6, 0.45, 5.4, 0.8, 0.1, 0x8a2a3a); b.box(0, 4.6, 0.45, 4, 0.5, 0.1, 0x3a3030);
    for (const [x, z] of [[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]]]) { b.at(x, heightAt(x, z), z, 0, U); b.box(0, 0, 0, 0.8, 4, 0.8, 0xe8e0d0); b.box(0, 4, 0, 0.9, 0.8, 0.9, 0x9a2a3a); }
  }
  // ---------- Trüffelhain ----------
  const oakSpots = {};
  for (const p of plots) if (p.kind === 't') { const l = []; for (let z = p.r[1] + 4; z < p.r[3] - 2; z += 7) for (let x = p.r[0] + 4; x < p.r[2] - 2; x += 7) { const jx = x + (rnd(x, z) - 0.5) * 2.5, jz = z + (rnd(z, x) - 0.5) * 2.5; l.push({ x: jx, z: jz, h: heightAt(jx, jz) }); } oakSpots[p.id] = l; }
  function buildGrove(pid, s) {
    const p = s.plots[pid], b = new VB(), def = plots.find((q) => q.id === pid);
    if (!p) { buildForSale(b, def); return mk(b); }
    const t = S.truffleOf(s, p.tr), sz = 0.3 + Math.min(1, p.age / 24) * 0.7, ripe = p.age >= 6;
    for (const o of oakSpots[pid]) {
      b.at(o.x, o.h, o.z, rnd(o.x, o.z) * 6, U);
      if (ripe) { b.box(0, 0, 0, 18 * sz, 0.12, 18 * sz, 0xb8a078); b.box(0, 0, 0, 12 * sz, 0.16, 12 * sz, 0xc8b088); }   // „Brandstelle“: kahler Ring um den Trüffelbaum
      M.oak(b, o.x * 3 + o.z, sz);
      if (t.glow && ripe) b.box(3, 0.2, 2, 1, 0.6, 1, 0x8a9ae8, 'e');
      if (t.gold && ripe) b.box(-3, 0.2, 2, 1, 0.6, 1, 0xf0c848, 'c');
    }
    const r = def.r; b.at(r[0], heightAt(r[0], r[1]), r[1], 0, U);
    for (let x = r[0]; x <= r[2]; x += 3) for (const z of [r[1], r[3]]) { b.at(x, heightAt(x, z), z, 0, U); b.box(0, 0, 0, 0.5, 4.4, 0.5, 0x7a6a52); if (x + 3 <= r[2]) { b.box(6, 3.4, 0, 12, 0.2, 0.2, 0x8a8a8a); b.box(6, 1.8, 0, 12, 0.2, 0.2, 0x8a8a8a); } }   // Zaun
    for (let z = r[1]; z <= r[3]; z += 3) for (const x of [r[0], r[2]]) { b.at(x, heightAt(x, z), z, 0, U); b.box(0, 0, 0, 0.5, 4.4, 0.5, 0x7a6a52); if (z + 3 <= r[3]) { b.box(0, 3.4, 6, 0.2, 0.2, 12, 0x8a8a8a); b.box(0, 1.8, 6, 0.2, 0.2, 12, 0x8a8a8a); } }
    return mk(b);
  }

  // ---------- Hofgebäude je Stufe ----------
  const BUILD = {
    haus(b, l) {
      const stone = 0xc8b898, col = [stone, stone, 0xd9a441, 0xd9a441, 0xdc9a8a, 0xdc9a8a, 0xe0b070, 0xe8c890, 0xf0dcb8, 0xf2e2c8, 0xf6ead4][l], trim = 0xf4ecd8, shut = 0x3f6a3a;
      if (l === 0) { b.box(0, 0, 0, 20, 9, 16, stone); M.gable(b, 20, 16, 9, 0.35, 0x9a5a3a, 1, stone); b.box(0, 0, 8.1, 4, 6.5, 0.3, 0x5a3e28); b.box(-6, 4, 8.1, 2, 2, 0.3, 0x2a2420); return; }
      const w = [0, 28, 32, 32, 36, 36, 36, 40, 40, 40, 42][l], d = [0, 22, 24, 24, 28, 28, 28, 30, 30, 30, 32][l], fl = l < 4 ? 2 : l < 7 ? 3 : 4, FH = 11, H = fl * FH;
      b.box(0, 0, 0, w, H, d, col);
      if (l >= 4) { b.box(0, 0, 0, w + 1, 2, d + 1, M.darker(col, 0.7)); for (let f = 1; f < fl; f++) b.box(0, f * FH, 0, w + 0.6, 0.8, d + 0.6, trim); b.box(0, H - 1.2, 0, w + 1.2, 1.2, d + 1.2, trim); }
      const nW = Math.floor((w - 4) / 6);
      for (let f = 0; f < fl; f++) for (let k = 0; k < nW; k++) {
        const x = -w / 2 + 5 + k * ((w - 10) / Math.max(1, nW - 1)), y = f * FH + 3.4;
        if (f === 0 && k === Math.floor(nW / 2)) { b.box(x, 0, d / 2 + 0.1, 4.4, l >= 4 ? 8.4 : 7.2, 0.4, l >= 7 ? 0x5a3a2a : 0x4a5a3a); if (l >= 4) { b.box(x, 8.4, d / 2 + 0.2, 6, 1, 0.5, trim); b.box(x, 0, d / 2 + 2, 7, 0.8, 4, trim); } continue; }
        if (l >= 4) b.box(x, y - 0.6, d / 2 + 0.06, 3.6, 6, 0.25, trim);
        b.box(x, y, d / 2 + 0.12, 2.4, 4.6, 0.3, 0xffd48a, 'w');
        b.box(x - 2, y, d / 2 + 0.3, 1.3, 4.6, 0.25, shut); b.box(x + 2, y, d / 2 + 0.3, 1.3, 4.6, 0.25, shut);
        for (const sd of [-1, 1]) if (k < 2 && f > 0) b.box(sd * (w / 2 + 0.1), y, (k - 0.5) * 8, 0.3, 4.6, 2.4, 0xffd48a, 'w');
      }
      if (l >= 3) {   // Loggia: Bogengang im Erdgeschoss an der Seite
        const lx = w / 2 + 6; b.box(lx, 0, 0, 12, 0.6, d * 0.8, 0xd8c8a8); b.box(lx, 9, 0, 12.4, 1.2, d * 0.8 + 0.4, col);
        for (let z = -d * 0.4 + 1; z <= d * 0.4 - 1; z += 4.5) b.box(lx + 5.6, 0, z, 1, 9, 1, trim);
        M.gable(b, 12, d * 0.8, 10.2, 0.25, 0xb8603e, 0.8, col);
        b.box(lx - 2, 0.6, 2, 3, 2.6, 2, 0x8a6440); b.box(lx - 2, 3.2, 2, 4, 0.3, 3, 0x9a7450);
      }
      if (l >= 7) { b.box(0, H, 0, w + 0.8, 0.6, d + 0.8, trim); for (let x = -w / 2; x <= w / 2; x += 2) { b.box(x, H + 0.6, d / 2, 0.8, 2.4, 0.8, trim); b.box(x, H + 0.6, -d / 2, 0.8, 2.4, 0.8, trim); } for (const x of [-w / 2, -w / 6, w / 6, w / 2]) { b.box(x, H + 3, d / 2, 1.2, 1, 1.2, trim); b.box(x, H + 4, d / 2, 0.9, 3, 0.9, 0xe8e0d0); } b.box(0, H + 0.6, 0, w - 2, 0.3, d - 2, 0xb8a890); }
      else M.hip(b, w, d, H, l >= 4 ? 0xb8603e : 0xa8563a, 4, 1.6);
      if (l >= 5) { const ty = H + (l >= 7 ? 0.6 : 5); b.box(-w / 4, ty - 4, -d / 4, 10, 12, 10, col); for (const [x, z] of [[0, 5.1], [0, -5.1], [5.1, 0], [-5.1, 0]]) b.box(-w / 4 + x, ty + 3, -d / 4 + z, x ? 0.3 : 4, 4, z ? 0.3 : 4, 0x1e2026); b.box(-w / 4, ty + 8, -d / 4, 11, 1, 11, trim); M.hip(b, 10, 10, ty + 9, 0xb8603e, 3, 1.4); }
      if (l >= 6) for (const sd of [-1, 1]) { const ww = 12; b.box(sd * (w / 2 + ww / 2), 0, -2, ww, FH * 2, d - 6, col); M.hip(b, ww, d - 6, FH * 2, 0xb8603e, 3, 1.2); for (let f = 0; f < 2; f++) b.box(sd * (w / 2 + ww / 2), f * FH + 3.4, (d - 6) / 2 - 1.95, 2.4, 4.6, 0.3, 0xffd48a, 'w'); }
      if (l >= 9) { b.box(0, H + 0.9, 0, w - 8, 0.4, d - 10, 0x3aa8c8, 'g'); }   // Dachterrasse mit Pool
      if (l >= 10) { b.box(0, H + 6, d / 2, 0.4, 10, 0.4, 0xd8d8d8); b.box(1.6, H + 13, d / 2, 3, 2, 0.2, 0x8a2a3a); }
    },
    keller(b, l) {
      if (l === 0) { b.box(0, 0, 4, 6, 7, 2, 0xa8a090); b.box(0, 0, 5.05, 3.6, 5, 0.3, 0x5a3e28); return; }
      const w = [0, 16, 26, 30, 36, 38, 40, 40, 42, 42, 42][l], h = [0, 9, 11, 13, 14, 16, 18, 26, 22, 24, 26][l], st = l >= 6 ? 0xd0c4aa : 0xc8b898, d = 22;
      b.box(0, 0, 0, w, h, d, st);
      const doors = l < 2 ? 1 : l < 5 ? 2 : 3;
      for (let k = 0; k < doors; k++) { const x = (k - (doors - 1) / 2) * (w / doors); b.box(x, 0, d / 2 + 0.1, 5, 7, 0.4, 0x6a4a2e); b.box(x, 7, d / 2 + 0.2, 6.4, 1.6, 0.5, 0xe8dcc4); b.box(x, 5.6, d / 2 + 0.35, 3, 0.4, 0.2, 0x3a3a3a); }
      if (l >= 2) M.gable(b, w, d, h, 0.3, 0x9a5a3a, 1, st);
      if (l >= 4) { b.box(0, h * 0.62, d / 2 + 0.2, w * 0.5, 2.2, 0.3, 0x2f2a26); b.box(0, h * 0.62 + 0.5, d / 2 + 0.4, w * 0.4, 1.2, 0.1, 0xd8b45a); }   // Schild „Cantina“
      if (l >= 5) for (const sd of [-1, 1]) { b.box(sd * (w / 2 - 3), h, d / 2 - 3, 6, 6, 6, st); for (let x = -2; x <= 2; x += 2) b.box(sd * (w / 2 - 3) + x, h + 6, d / 2, 1.2, 1.6, 0.8, st); }
      if (l >= 7) { b.box(0, h * 0.7, d / 2 + 0.2, 6, 6, 0.3, 0xe8dcc4); b.box(0, h * 0.7, d / 2 + 0.3, 4.6, 4.6, 0.3, 0x9a2a3a, 'w'); }
      if (l >= 9) b.box(0, 0, d / 2 + 0.6, 6, 7.4, 0.4, 0xd8b048, 'c');
    },
    kelter(b, l) {
      if (l === 0) return;
      const w = l < 3 ? 14 : 30, d = 20, h = l < 3 ? 9 : 12, col = l < 3 ? 0x8a6440 : 0xe0c890;
      if (l < 3) { for (const [x, z] of [[-6, -9], [6, -9], [-6, 9], [6, 9]]) b.box(x, 0, z, 0.8, h, 0.8, 0x7a5a3a); b.box(0, h, 0, w + 2, 0.8, d + 2, 0x9a5a3a); b.box(0, 0, 0, 6, 4, 6, 0x8a6440); b.box(0, 4, 0, 1, 4, 1, 0x3a3a3a); b.box(0, 7.6, 0, 6, 0.6, 1, 0x3a3a3a); if (l === 2) b.box(0, 0, 0, 7, 0.6, 7, 0x6a3a3a); }
      else { b.box(0, 0, 0, w, h, d, col); M.gable(b, w, d, h, 0.28, 0xa8563a, 1, col); b.box(-8, 0, d / 2 + 0.1, 8, 8, 0.4, 0x5a3e28); for (let x = 2; x < w / 2 - 2; x += 5) b.box(x, 4, d / 2 + 0.1, 2.6, 3.4, 0.3, 0xffd48a, 'w'); }
      const tanks = Math.max(0, l - 3) * 1 + (l >= 4 ? 1 : 0);
      return tanks;
    },
    fass(b, l) {
      if (l === 0) return;
      const w = 30, d = 20;
      if (l >= 3) { b.box(0, 0, -d / 2 + 2, w, 13, 4, 0xc8b898); b.box(0, 13, 0, w + 2, 1.2, d + 1, 0xb8a890); for (let x = -w / 2 + 1; x <= w / 2 - 1; x += 7) b.box(x, 0, d / 2 - 1, 1.6, 13, 1.6, 0xd8c8a8); for (let x = -w / 2 + 4.5; x < w / 2 - 3; x += 7) b.box(x, 10.5, d / 2 - 1, 5.4, 1.4, 1.4, 0xd8c8a8); }
      else { for (const [x, z] of [[-12, -8], [12, -8], [-12, 8], [12, 8]]) b.box(x, 0, z, 0.8, 9, 0.8, 0x7a5a3a); for (let x = -12; x <= 12; x += 3) b.box(x, 9, 0, 0.6, 0.6, 17, 0x7a5a3a); for (let x = -12; x <= 12; x += 1.5) b.box(x, 9.6, (rnd(x, l) - 0.5) * 12, 1.4, 0.8, 3, 0x5a8a3a); }
    },
    hunde(b, l) {
      if (l === 0) return;
      const huts = Math.min(5, 1 + Math.floor(l / 2));
      for (let k = 0; k < huts; k++) { const x = -10 + k * 5; b.box(x, 0, -4, 4, 3.4, 4.6, 0x9a6a3e); M.gable(b, 4, 4.6, 3.4, 0.6, 0xa8563a, 0.4, 0x9a6a3e); b.box(x, 0, -1.65, 1.8, 2, 0.2, 0x2a2420); }
      if (l >= 3) { for (let x = -14; x <= 14; x += 2) { b.box(x, 0, 8, 0.3, 4, 0.3, 0x8a8a8a); } b.box(0, 3.6, 8, 28, 0.2, 0.2, 0x8a8a8a); b.box(0, 1.6, 8, 28, 0.2, 0.2, 0x8a8a8a); for (const x of [-14, 14]) b.box(x, 3.6, 0, 0.2, 0.2, 16, 0x8a8a8a); }
      if (l >= 4) { b.box(10, 0, 3, 3, 0.6, 3, 0x6a8ac0); b.box(-6, 0, 4, 1.2, 1.2, 1.2, 0xc8402e); }
      if (l >= 6) { b.box(13, 0, -6, 0.6, 18, 0.6, 0xd0d0d0, 'c'); b.box(13, 18, -6, 2, 1, 2, 0x3a3a3a); }
      if (l >= 8) { b.box(-12, 0, 4, 7, 0.3, 7, 0x3a3a3c); b.box(-12, 0.3, 4, 5, 0.1, 0.6, 0xf2f2f2); }
    },
    kuehl(b, l) {
      if (l === 0) return;
      const w = l < 3 ? 12 : 20, h = l < 3 ? 8 : 11, d = 16;
      b.box(0, 0, 0, w, h, d, 0xeeeeea); b.box(0, h, 0, w + 0.6, 0.6, d + 0.6, 0xd8d8d4); b.box(0, 0, d / 2 + 0.1, 4, 6.6, 0.4, 0x5a8ab0);
      for (let k = 0; k < Math.min(4, l); k++) { b.box(-w / 2 + 3 + k * 4.4, h + 0.6, -3, 3.4, 2.4, 3.4, 0xb8bcc0, 'c'); b.box(-w / 2 + 3 + k * 4.4, h + 3, -3, 2.6, 0.3, 2.6, 0x3a3a3c); }
    },
    manu(b, l) {
      if (l === 0) return;
      if (l < 2) { b.box(0, 0, 0, 8, 3.6, 3.4, 0x9a7450); for (let k = 0; k < 5; k++) b.box(-3 + k * 1.5, 3.6, 0, 1, 1.4, 1, [0xe8c860, 0x9aa858, 0xf2eee0][k % 3], 'g'); b.box(0, 8, 0, 10, 0.4, 6, 0xc0402e, 'm', { tilt: -0.15 }); b.box(-4.8, 0, 2.6, 0.4, 8, 0.4, 0x7a5a3a); b.box(4.8, 0, 2.6, 0.4, 8, 0.4, 0x7a5a3a); return; }
      const w = l < 5 ? 18 : 24, h = l < 7 ? 10 : 14, d = 16, col = 0xe8d6ae;
      b.box(0, 0, 0, w, h, d, col); M.gable(b, w, d, h, 0.3, 0xb8603e, 1, col); b.box(w / 2 - 3, h, -3, 2, 7, 2, 0x8a7a68);
      b.box(-3, 2, d / 2 + 0.1, 8, 5, 0.3, 0xffe2b0, 'w'); b.box(-3, 7.8, d / 2 + 1.4, 10, 0.4, 3, 0x2f5a3a, 'm', { tilt: -0.3 }); b.box(5, 0, d / 2 + 0.1, 3.6, 7, 0.4, 0x2f5a3a);
      if (l >= 4) for (let k = 0; k < 4; k++) b.box(-6 + k * 2.4, 0, d / 2 + 1.6, 1.4, 1.6, 1.4, 0xe8c860, 'g');
    },
    shop(b, l) {
      if (l === 0) return;
      const w = l < 3 ? 12 : l < 6 ? 22 : 28, h = l < 3 ? 8 : 11, d = 18, col = 0xdcd2c0;
      b.box(0, 0, 0, w, h, d, col); b.box(0, h, 0, w + 0.8, 0.8, d + 0.8, 0x8a2a3a);
      b.box(0, 0, d / 2 + 0.1, 6, 6.4, 0.4, 0x6a6a6a); for (let k = 0; k < 6; k++) b.box(-w / 2 + 3 + (k % 3) * 2.4, Math.floor(k / 3) * 1.8, d / 2 + 2, 2.2, 1.8, 2.2, 0xb08a58);
      b.box(w / 2 - 2, h + 0.8, -4, 0.3, 6, 0.3, 0x8a8a8a); b.box(w / 2 - 2, h + 6, -4, 2.4, 2.4, 0.3, 0xe8e8e8);
    },
    vino(b, l) {
      if (l === 0) return;
      const tables = Math.min(6, 1 + l);
      if (l >= 2) { for (const [x, z] of [[-12, -7], [12, -7], [-12, 7], [12, 7], [0, -7], [0, 7]]) b.box(x, 0, z, 0.8, 10, 0.8, 0x8a6440); for (let z = -7; z <= 7; z += 2) b.box(0, 10, z, 25, 0.5, 0.5, 0x8a6440); for (let k = 0; k < 30; k++) b.box(-12 + rnd(k, 1) * 24, 10.4, -7 + rnd(k, 2) * 14, 2.6, 1, 2.6, k % 3 ? 0x4f8a34 : 0x5a9a3a); }
      for (let k = 0; k < tables; k++) { const x = -9 + (k % 3) * 9, z = -3 + Math.floor(k / 3) * 7; b.box(x, 0, z, 3.6, 3.2, 3.6, 0xf2eee4); b.box(x, 3.2, z, 4.4, 0.3, 4.4, 0xf2eee4); b.box(x - 2.8, 0, z, 1.2, 2, 1.2, 0x6a4a32); b.box(x + 2.8, 0, z, 1.2, 2, 1.2, 0x6a4a32); b.box(x, 3.5, z, 0.4, 1.2, 0.4, 0x5a1a2a, 'g'); if (l < 2) { b.box(x, 0, z, 0.3, 9, 0.3, 0xd8d8d0); b.box(x, 9, z, 9, 0.6, 9, 0xf2eee4); } }
      if (l >= 3) { b.box(0, 0, -14, 22, 10, 8, 0xe0b070); M.gable(b, 22, 8, 10, 0.3, 0xb8603e, 1, 0xe0b070); for (let x = -8; x <= 8; x += 4) b.box(x, 2, -9.9, 2.6, 5, 0.3, 0xffe2b0, 'w'); }
      if (l >= 4) for (let x = -13; x <= 13; x += 2) b.box(x, 0, 10.5, 0.6, 3.4, 0.6, 0xf2eee4);   // Balustrade zum Meer
      if (l >= 6) { b.box(0, 10, -14, 22, 9, 8, 0xe8c890); M.gable(b, 22, 8, 19, 0.3, 0xb8603e, 1, 0xe8c890); for (let x = -8; x <= 8; x += 4) b.box(x, 12.4, -9.9, 2.6, 4.4, 0.3, 0xffe2b0, 'w'); }
      if (l >= 8) { b.box(0, 19, -14, 22, 9, 8, 0xf0dcb8); for (let x = -8; x <= 8; x += 4) b.box(x, 21.4, -9.9, 2.6, 4.4, 0.3, 0xffe2b0, 'w'); b.box(0, 28, -14, 23, 1, 9, 0xb8603e); }
      if (l >= 9) b.box(0, 0.2, 14, 20, 0.4, 6, 0x3aa8c8, 'g');
    },
    rebschule(b, l) {
      if (l === 0) return;
      if (l === 1) { b.box(0, 0, 0, 8, 3.2, 3.6, 0x8a6440); for (let k = 0; k < 6; k++) b.box(-3 + k * 1.2, 3.2, 0, 0.5, 2 + rnd(k, 3) * 1.5, 0.5, 0x5a8a3a); b.box(5, 0, 0, 1.8, 1.8, 1.8, 0x9a6a3e); return; }
      const w = l < 3 ? 14 : 22, d = l < 3 ? 12 : 18, h = 8 + l * 0.6;
      b.box(0, 0, 0, w, 1.4, d, 0xd0c4aa); b.box(0, 1.4, 0, w - 0.4, h, d - 0.4, 0xd8f0e8, 'g');
      for (let x = -w / 2; x <= w / 2; x += 3) { b.box(x, 1.4, d / 2, 0.3, h, 0.3, 0xe8e8e8); b.box(x, 1.4, -d / 2, 0.3, h, 0.3, 0xe8e8e8); }
      for (let k = 0; k < 5; k++) b.box(0, h + 1.4 + k * 0.9, 0, w - k * (w / 5), 0.9, 1, 0xe8e8e8);
      for (let k = 0; k < 10; k++) b.box(-w / 2 + 2 + (k % 5) * (w - 4) / 4, 1.4, (Math.floor(k / 5) - 0.5) * (d / 2), 1.6, 2 + rnd(k, l) * 2, 1.6, l >= 6 && k % 3 === 0 ? 0x8a9ae8 : 0x5a9a3a, l >= 6 && k % 3 === 0 ? 'e' : 'm');
      if (l >= 4) { b.box(w / 2 + 4, 0, 0, 7, 7, 7, 0xeeeeea); b.box(w / 2 + 4, 7, 0, 5, 2.4, 5, 0xd8dce8, 'g'); }
      if (l >= 8) { b.box(-w / 2 - 4, 0, 0, 6, 6, 6, 0x2a2e4a); b.box(-w / 2 - 4, 6, 0, 4.6, 3, 4.6, 0xb8c8ff, 'e'); }
    },
    fuhr(b, l) {
      if (l === 0) return;
      b.box(0, 0, 0, 44, 0.2, 10, 0x6a6662);
    },
  };
  // Fahrzeuge, Tanks, Fässer werden als eigene kleine Modelle gesetzt (Ursprung braucht Weltkoordinaten)
  function buildBau(key, s) {
    const [x, z] = slots[key], l = s.upg[key] ?? 0, y = yardY(z), b = new VB();
    b.at(x, y, z, 0, U);
    if (l > 0 || key === 'haus') b.box(0, 0, 0, 42, 0.12, 46, 0xc8b490);   // Kiesfläche unter dem Gebäude
    const extra = BUILD[key](b, l);
    if (key === 'kelter' && l >= 4) for (let k = 0; k < Math.min(8, extra); k++) { b.at(x - 6 + (k % 4) * 4.5, y, z - 7 + Math.floor(k / 4) * 3.5 - 6, 0, U); M.steelTank(b, 10 + l); }
    if (key === 'fass' && l) { const n = Math.min(24, l * 3); for (let k = 0; k < n; k++) { b.at(x - 6 + (k % 6) * 2.3, y + (Math.floor(k / 12)) * 1, z - 0.5 + (Math.floor(k / 6) % 2) * 2.4, Math.PI / 2, U); if (l >= 5 && k % 4 === 0) M.amphora(b); else M.barrel(b); } }
    if (key === 'kuehl' && l >= 4) { b.at(x + 6, y, z + 6, Math.PI / 2, U); M.van(b, 0xf4f4f0, true); }
    if (key === 'fuhr' && l) {
      const cars = [[M.threeWheeler, 0x5a8aa8], [M.van, 0xf0f0ec], [M.van, 0x2f5a3a], [M.truck, 0x2f6a4a], [M.truck, 0x8a2a3a], [M.truck, 0x2f4a6a]];
      for (let k = 0; k < Math.min(cars.length, l); k++) { b.at(x - 8 + k * 3.2, y, z - 0.5, Math.PI / 2 * 0 + 0, U); cars[k][0](b, cars[k][1]); }
    }
    if (key === 'shop' && l >= 3) { b.at(x - 3, y, z + 4.5, Math.PI / 2, U); M.van(b, 0xe8e2d0); }
    if (key === 'haus' && l >= 8) { for (const sd of [-1, 1]) { b.at(x + sd * 7, y, z + 5.2, 0, U); M.cypress(b, 30, sd + 3); } b.at(x, y, z + 5.5, 0, U); b.box(0, 0, 0, 6, 1.6, 6, 0xe8e0d0); b.box(0, 1.6, 0, 5, 0.3, 5, 0x3aa8c8, 'g'); b.box(0, 1.6, 0, 1, 4, 1, 0xe8e0d0); }
    if (key === 'vino' && l >= 4) for (let k = 0; k < 3; k++) { b.at(x - 8 + k * 8, y, z + 5.5, 0, U); M.umbrella(b, [0xf2eee4, 0x8a2a3a, 0xf2eee4][k]); }
    if (key === 'rebschule' && s.upg.wasser >= 1) { b.at(x - 6, y, z + 4, 0, U); b.box(0, 0, 0, 7, 4, 7, 0xb8aa90); b.box(0, 4, 0, 7.4, 0.4, 7.4, 0xc8bca6); b.box(0, 3.6, 0, 6, 0.4, 6, 0x3a7aa0, 'g'); }   // Zisterne
    if (key === 'hunde' && s.upg.pflege >= 5) { b.at(x + 4, y, z + 5, 0, U); b.box(0, 0, 0, 0.5, 20, 0.5, 0xd8d8d8, 'c'); b.box(0, 20, 0, 3, 0.3, 0.3, 0x6a6a6a); b.box(1.5, 20.3, 0, 0.8, 0.8, 0.8, 0xe8e8e8); }   // Wetterstation
    const g = mk(b);
    // Antippfläche
    const pm = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), pickMat); pm.position.set(x, y + 4, z); pm.userData.pick = { kind: 'bau', id: key }; g.add(pm);
    return g;
  }

  // ---------- Lese-Teams und Hunde (bewegte Figuren) ----------
  const actorGeo = (fn, ...a) => { const b = new VB(); b.at(0, 0, 0, 0, U); fn(b, ...a); return b.build(mats, { shadow: true }); };
  const crews = {};   // je Lage: Gruppe mit Helfern und Maschine
  function crewFor(pid, s) {
    const g = new THREE.Group(), L = s.upg.lese, list = [];
    const nP = L >= 7 ? 1 : 3 + Math.min(3, L);
    for (let k = 0; k < nP; k++) { const m = actorGeo(M.person, [0xe8e0d0, 0x8a2a3a, 0x3a5a8a, 0xd8b040, 0x5a7a3a][k % 5], k + 1, { hat: true, basket: true, full: S.grapeOf(s, s.plots[pid].grape).berry }); g.add(m); list.push({ m, k, kind: 'p' }); }
    if (L >= 3 && L < 5) { const m = actorGeo(M.crawler); g.add(m); list.push({ m, kind: 'crawler' }); }
    if (L >= 5 && L < 7) { const m = actorGeo(M.harvester); g.add(m); list.push({ m, kind: 'harv' }); }
    if (L >= 7) for (let k = 0; k < (L >= 8 ? 6 : 3); k++) { const m = actorGeo(M.drone); g.add(m); list.push({ m, k, kind: 'drone' }); }
    root.add(g); return { g, list, rot: [] };
  }
  const dogs = {};
  function dogsFor(pid, s) {
    const g = new THREE.Group(), list = [], n = Math.min(4, S.dogs(s));
    for (let k = 0; k < n; k++) { const m = actorGeo(M.dog, k + 1); g.add(m); const p = oakSpots[pid][k % oakSpots[pid].length]; list.push({ m, x: p.x, z: p.z, tx: p.x, tz: p.z, wait: k, dig: 0 }); }
    const h = actorGeo(M.person, 0x5a6a3a, 9, { hat: true }); g.add(h); list.handler = { m: h, x: oakSpots[pid][0].x, z: oakSpots[pid][0].z };
    root.add(g); return { g, list, n };
  }

  // ---------- Synchronisieren ----------
  const state = { stage: {}, lvl: {}, hv: {} };
  function sync(s, force = false) {
    for (const p of plots) {
      const own = s.plots[p.id], key = p.kind === 'v' ? `${own ? own.grape : '-'}|${S.stageOf(s, p.id)}|${Math.floor((s.harvest[p.id] ?? -1) * 10)}|${own?.age < 3}|${s.upg.lese >= 3}|${s.upg.wasser >= 3}|${s.upg.pflege}` : `${own ? own.tr : '-'}|${own ? Math.min(30, own.age) >> 1 : 0}`;
      if (!force && state.stage[p.id] === key) continue;
      state.stage[p.id] = key;
      const g = p.kind === 'v' ? buildVines(p.id, s) : buildGrove(p.id, s);
      const r = p.r, cx = (r[0] + r[2]) / 2, cz = (r[1] + r[3]) / 2;
      const pm = new THREE.Mesh(new THREE.BoxGeometry(r[2] - r[0], 6, r[3] - r[1]), pickMat); pm.position.set(cx, heightAt(cx, cz) + 2, cz); pm.userData.pick = { kind: 'plot', id: p.id }; g.add(pm);
      swap(groups.plots, p.id, g);
    }
    for (const key of Object.keys(slots)) {
      const k = `${s.upg[key]}|${key === 'rebschule' ? s.upg.wasser : key === 'hunde' ? s.upg.pflege : ''}`;
      if (!force && state.lvl[key] === k) continue; state.lvl[key] = k; swap(groups.bau, key, buildBau(key, s));
    }
    pickables.length = 0; root.traverse((o) => { if (o.userData.pick) pickables.push(o); });
    // Hunde je Hain
    for (const p of plots) {
      if (p.kind !== 't') continue;
      const want = s.plots[p.id] ? Math.min(4, S.dogs(s)) : 0;
      if ((dogs[p.id]?.n ?? 0) !== want) { if (dogs[p.id]) root.remove(dogs[p.id].g); dogs[p.id] = want ? dogsFor(p.id, s) : null; }
    }
  }
  sync(s0, true);

  function onEvent(e, s) {
    if (e.t === 'leseStart' && !crews[e.id]) crews[e.id] = crewFor(e.id, s);
    if (e.t === 'leseEnde' && crews[e.id]) { root.remove(crews[e.id].g); delete crews[e.id]; }
    if (e.t === 'fund' && dogs[e.id]) { const d = dogs[e.id].list[Math.floor(Math.random() * dogs[e.id].list.length)]; if (d) d.dig = 1.6; }
  }

  // ---------- Bewegung pro Bild ----------
  let rotor = null;
  function update(dt, s, t) {
    sync(s);
    // Lese-Teams laufen an der Lesefront entlang
    for (const [pid, c] of Object.entries(crews)) {
      if (s.harvest[pid] == null) { root.remove(c.g); delete crews[pid]; continue; }
      const def = plots.find((q) => q.id === pid), r = def.r, u = s.harvest[pid], fx = r[0] + (r[2] - r[0]) * Math.min(1, u + 0.02);
      const rows = rowTiles[pid], zs = [...new Set(rows.map((q) => Math.round(q.z)))].sort((a, b) => a - b);
      for (const a of c.list) {
        if (a.kind === 'p') { const z = zs[Math.floor((a.k * zs.length) / Math.max(1, c.list.filter((q) => q.kind === 'p').length))] ?? r[1]; const x = fx + Math.sin(t * 1.4 + a.k) * 0.8; a.m.position.set(x, heightAt(x, z + 0.8), z + 0.8); a.m.rotation.y = -Math.PI / 2; a.m.position.y += Math.abs(Math.sin(t * 6 + a.k)) * 0.06; }
        if (a.kind === 'crawler') { const z = r[1] + ((t * 2) % (r[3] - r[1])); a.m.position.set(r[2] - 1.2, heightAt(r[2] - 1.2, z) + 0.4, z); a.m.rotation.y = 0; }
        if (a.kind === 'harv') { const zi = Math.floor(t / 4) % zs.length, z = zs[zi]; a.m.position.set(fx, heightAt(fx, z), z); a.m.rotation.y = Math.PI / 2; }
        if (a.kind === 'drone') { const z = zs[(a.k * 3) % zs.length] ?? r[1]; a.m.position.set(fx + Math.sin(t * 2 + a.k) * 2, heightAt(fx, z) + 3 + Math.sin(t * 3 + a.k) * 0.4, z); }
      }
    }
    // Hunde: schnüffeln von Eiche zu Eiche, graben bei einem Fund
    for (const [pid, d] of Object.entries(dogs)) {
      if (!d) continue;
      const day = s.hour >= 8 && s.hour <= 17;
      for (const a of d.list) {
        if (a.dig > 0) { a.dig -= dt; a.m.position.y = heightAt(a.x, a.z) + Math.abs(Math.sin(t * 18)) * 0.12; a.m.rotation.x = 0.35; continue; }
        a.m.rotation.x = 0;
        const dx = a.tx - a.x, dz = a.tz - a.z, dist = Math.hypot(dx, dz);
        if (dist < 0.4 || !day) { a.wait -= dt; if (a.wait <= 0 && day) { const o = oakSpots[pid][Math.floor(Math.random() * oakSpots[pid].length)]; a.tx = o.x + (Math.random() - 0.5) * 4; a.tz = o.z + (Math.random() - 0.5) * 4; a.wait = 1 + Math.random() * 3; } }
        else { const sp = 2.6 * dt; a.x += dx / dist * Math.min(sp, dist); a.z += dz / dist * Math.min(sp, dist); a.m.rotation.y = Math.atan2(dx, dz); }
        a.m.position.set(a.x, heightAt(a.x, a.z) + (dist > 0.4 && day ? Math.abs(Math.sin(t * 12 + a.wait)) * 0.1 : 0), a.z);
      }
      const h = d.list.handler, lead = d.list[0];
      if (h && lead) { const dx = lead.x - h.x, dz = lead.z - h.z, dist = Math.hypot(dx, dz); if (dist > 3) { h.x += dx / dist * 1.3 * dt; h.z += dz / dist * 1.3 * dt; h.m.rotation.y = Math.atan2(dx, dz); } h.m.position.set(h.x, heightAt(h.x, h.z), h.z); }
    }
    void rotor;
  }

  function centerOf(p) {
    if (p.kind === 'plot') { const d = plots.find((q) => q.id === p.id); if (!d) return null; const x = (d.r[0] + d.r[2]) / 2, z = (d.r[1] + d.r[3]) / 2; return { x, y: heightAt(x, z), z }; }
    if (p.kind === 'bau' && slots[p.id]) { const [x, z] = slots[p.id]; return { x, y: yardY(z), z }; }
    return null;
  }
  function dogPos(pid) { const d = dogs[pid]; if (d?.list[0]) { const a = d.list[0]; return { x: a.x, y: heightAt(a.x, a.z), z: a.z }; } return centerOf({ kind: 'plot', id: pid === 'wald' ? plots.find((q) => q.kind === 't').id : pid }); }
  void keyOf; void UPGRADES; void N; void HALF; void yard;
  return { root, pickables, sync: (s) => sync(s), update, onEvent, centerOf, dogPos };
}
