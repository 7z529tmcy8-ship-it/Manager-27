// Baut die statische Welt: Gelände (Voxel-Höhenfeld in Stücken), Wasser, Straßen, Brücken, Dörfer, Hafen,
// Olivenhaine, Vegetation und die kaufbaren Immobilien (anklickbar).

import * as THREE from '../../vendor/three.module.min.js';
import { VB, VOX } from './voxel.js';
import * as M from './models.js';
import { TILE, N, HALF, heightAt, waterAt, groundColor, roadAt, riverX, riverHalf, coastZ, ROADS, inPort, inCanopy, C, inRect, inFarm, FIELD_RECTS,
  GREEN_FIELDS, OLIVE_GROVES, PLAZAS, rnd, fbm, FARM, inParcel, inPad, nearPlotRoad, THEME, THEME_FAR, islandDist } from './map.js';

const SEA = 0.15;          // Wasseroberfläche
const BED = -1.4;          // Grund unter Wasser

export function buildWorld(mats, scene) {
  const t0 = performance.now();
  // ---------- Kachel-Raster ----------
  const H = new Float32Array(N * N), W = new Uint8Array(N * N), occ = new Uint8Array(N * N);
  const wx = (i) => -HALF + i * TILE + TILE / 2, ti = (x) => Math.floor((x + HALF) / TILE);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = wx(i), z = wx(j), w = waterAt(x, z);
    const k = j * N + i;
    W[k] = w === 'meer' ? 1 : w === 'flach' ? 2 : w === 'fluss' ? 3 : 0;
    H[k] = W[k] ? BED : heightAt(x, z);
    if (roadAt(x, z) || inFarm(x, z, 2) || inParcel(x, z, 2) || inPad(x, z, 2) || nearPlotRoad(x, z, 3)) occ[k] = 1;
  }
  const hAt = (i, j) => (i < 0 || j < 0 || i >= N || j >= N ? BED : H[j * N + i]);
  const tileTop = (x, z) => { const i = ti(x), j = ti(z); return i < 0 || j < 0 || i >= N || j >= N ? BED : H[j * N + i]; };

  const root = new THREE.Group();
  // ---------- Gelände in Stücken (für Sichtbarkeits-Prüfung) ----------
  const CH = 30;
  const landMat = mats.m;
  const waterMat = makeWaterMaterial();
  for (let cj = 0; cj < N; cj += CH) for (let ci = 0; ci < N; ci += CH) {
    const land = new VB(), water = new VB();
    for (let j = cj; j < Math.min(N, cj + CH); j++) for (let i = ci; i < Math.min(N, ci + CH); i++) {
      const k = j * N + i, x = wx(i), z = wx(j), h = H[k];
      if (W[k]) {
        let col = W[k] === 1 ? C.ocean : W[k] === 2 ? C.shallow : C.river;
        // Gischt-Saum an der Küste
        if (W[k] === 2 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !W[(j + b) * N + i + a] && i + a >= 0 && i + a < N && j + b >= 0 && j + b < N)) col = 0x6cc8c8;
        if (W[k] === 1 && z - coastZ(x) > 40) continue;   // Tiefsee: eine große Fläche (unten)
        const s = TILE / 2;
        water.quad([[x - s, SEA, z + s], [x + s, SEA, z + s], [x + s, SEA, z - s], [x - s, SEA, z - s]], [0, 1, 0], col);
        continue;
      }
      const base = groundColor(x, z, h);
      const shade = ((i + j) & 1) ? 0.955 : 1, s = TILE / 2;
      // Oberseite + nur die Seiten, die über die Nachbarkachel hinausragen
      land.quad([[x - s, h, z + s], [x + s, h, z + s], [x + s, h, z - s], [x - s, h, z - s]], [0, 1, 0], base, 'm', shade);
      const side = shade * 0.86;
      let n = hAt(i + 1, j); if (n < h) land.quad([[x + s, n, z + s], [x + s, n, z - s], [x + s, h, z - s], [x + s, h, z + s]], [1, 0, 0], base, 'm', side);
      n = hAt(i - 1, j); if (n < h) land.quad([[x - s, n, z - s], [x - s, n, z + s], [x - s, h, z + s], [x - s, h, z - s]], [-1, 0, 0], base, 'm', side);
      n = hAt(i, j + 1); if (n < h) land.quad([[x - s, n, z + s], [x + s, n, z + s], [x + s, h, z + s], [x - s, h, z + s]], [0, 0, 1], base, 'm', side);
      n = hAt(i, j - 1); if (n < h) land.quad([[x + s, n, z - s], [x - s, n, z - s], [x - s, h, z - s], [x + s, h, z - s]], [0, 0, -1], base, 'm', side);
    }
    const lg = land.build({ m: landMat }, { shadow: false, receive: true });
    lg.children.forEach((m) => { m.receiveShadow = true; });
    root.add(lg);
    if (!water.empty) { const wg = water.build({ m: waterMat }, { shadow: false }); root.add(wg); }
  }

  // Tiefsee bis zum Horizont
  { const deep = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: 0x187a9c, roughness: 0.25, metalness: 0.05 }));
    deep.rotation.x = -Math.PI / 2; deep.position.set(0, SEA - 0.14, 1800 + HALF - 200); deep.receiveShadow = true; root.add(deep); }
  // Hinterland jenseits des Kartenrands (flach, im Dunst)
  for (const [x, z, w, d] of [[0, -HALF - 1000, 4000, 2000], [-HALF - 1000, (-HALF + 110) / 2, 2000, HALF + 110], [HALF + 1000, (-HALF + 110) / 2, 2000, HALF + 110]]) {
    const far = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: THEME_FAR[THEME] ?? 0x7da84a, roughness: 1 }));
    far.rotation.x = -Math.PI / 2; far.position.set(x, 1.4, z); root.add(far);
  }

  // ---------- Statische Objekte, nach Stücken gesammelt ----------
  const chunks = new Map();
  const chunkOf = (x, z) => { const key = `${Math.floor((x + HALF) / 60)}:${Math.floor((z + HALF) / 60)}`; let b = chunks.get(key); if (!b) chunks.set(key, (b = new VB())); return b; };
  const mark = (x, z, r) => { for (let j = ti(z - r); j <= ti(z + r); j++) for (let i = ti(x - r); i <= ti(x + r); i++) if (i >= 0 && j >= 0 && i < N && j < N) occ[j * N + i] = 1; };
  const free = (x, z, r) => { for (let j = ti(z - r); j <= ti(z + r); j++) for (let i = ti(x - r); i <= ti(x + r); i++) { if (i < 0 || j < 0 || i >= N || j >= N) return false; const k = j * N + i; if (occ[k] || W[k]) return false; } return true; };
  for (const p of PLAZAS) mark(p.x, p.z, Math.max(p.w, p.d) / 2);

  // Brücken
  for (const r of ROADS) for (let k = 0; k < r.p.length - 1; k++) {
    const [ax, az] = r.p[k], [bx, bz] = r.p[k + 1], len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
    for (let s = 0; s < len; s += 1) {
      const x = ax + (bx - ax) * s / len, z = az + (bz - az) * s / len;
      if (THEME === 'atoll' ? !waterAt(x, z) : waterAt(x, z) !== 'fluss') continue;
      const b = chunkOf(x, z);
      b.at(x, 0, z, yaw, 1);
      b.box(0, 1.0, 0, 5.2, 0.35, 1.05, C.bridge);
      b.box(2.5, 1.35, 0, 0.25, 0.9, 1.05, 0x6a4a30); b.box(-2.5, 1.35, 0, 0.25, 0.9, 1.05, 0x6a4a30);
      if (Math.round(s) % 4 === 0) { b.box(2.4, -1.2, 0, 0.5, 2.2, 0.5, 0x5a4a34); b.box(-2.4, -1.2, 0, 0.5, 2.2, 0.5, 0x5a4a34); }
      // Atoll: Hängebrücke – Holzpylone mit durchhängenden Seilen
      if (THEME === 'atoll') {
        const ph = Math.round(s) % 24, sag = Math.abs(ph - 12) / 12;
        if (ph === 0) for (const sx of [2.7, -2.7]) { b.box(sx, 1.0, 0, 0.6, 6.5, 0.6, 0x7a5a3a); b.box(sx, 7.3, 0, 0.9, 0.4, 0.9, 0x5a3a22); }
        for (const sx of [2.7, -2.7]) b.box(sx, 2.6 + sag * sag * 4.6, 0, 0.12, 0.12, 1.05, 0xd8c8a0);
        if (Math.round(s) % 2 === 0) for (const sx of [2.7, -2.7]) b.box(sx, 1.35, 0, 0.08, 1.25 + sag * sag * 4.6, 0.08, 0xc8b890);
      }
    }
  }

  // ---------- Häuser in organischen Gruppen ----------
  const houses = [];
  const pickables = [];
  const propertySpots = {};
  function placeHouse(x, z, w, d, floors, rot, seed, b, opts = {}) {
    const y = tileTop(x, z);
    const col = C.adobe[Math.floor(rnd(x, z) * C.adobe.length)];
    b.at(x, y, z, rot); M.adobeHouse(b, w, d, floors, opts.color ?? col, seed, opts);
    mark(x, z, Math.max(w, d) * VOX / 2 + 0.5);
    houses.push({ x, z, r: Math.max(w, d) * VOX / 2, floors });
  }
  function cluster(cx, cz, radius, count, seed, faceCenter = true, maxFloors = 2) {
    let placed = 0;
    for (let t = 0; t < count * 14 && placed < count; t++) {
      const a = rnd(seed + t, t * 1.7) * Math.PI * 2, rr = 8 + Math.sqrt(rnd(t * 3.1, seed)) * radius;
      const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
      const w = 16 + Math.floor(rnd(x, t) * 4) * 4, d = 14 + Math.floor(rnd(z, t) * 3) * 4;
      const r = Math.max(w, d) * VOX / 2 + 1.2;
      if (!free(x, z, r) || houses.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + r)) continue;
      if (Math.abs(tileTop(x - r, z) - tileTop(x + r, z)) > 1.5 || Math.abs(tileTop(x, z - r) - tileTop(x, z + r)) > 1.5) continue;
      const toC = Math.atan2(cx - x, cz - z);
      const rot = faceCenter ? Math.round(toC / (Math.PI / 2)) * (Math.PI / 2) + (rnd(t, x) - 0.5) * 0.12 : (rnd(x, z) - 0.5) * 0.3;
      const floors = 1 + Math.floor(rnd(t, z) * maxFloors + (rr < radius * 0.5 ? 0.6 : 0));
      placeHouse(x, z, w, d, Math.min(3, floors), rot, t + seed, chunkOf(x, z));
      placed++;
    }
  }

  // Kaufbare Immobilien zuerst (feste Plätze)
  function propGroup(id, x, z, draw, signDx = 4, signDz = 4) {
    const b = new VB(); const y = tileTop(x, z);
    draw(b, y);
    const g = b.build(mats); g.userData.pick = { kind: 'property', id };
    g.traverse((o) => { o.userData.pick = g.userData.pick; });
    root.add(g); pickables.push(g);
    const sign = new VB(); sign.at(x + signDx, tileTop(x + signDx, z + signDz), z + signDz, 0.3); M.forSaleSign(sign);
    const sg = sign.build(mats); root.add(sg);
    const flag = new VB(); flag.at(x + signDx, tileTop(x + signDx, z + signDz), z + signDz, 0); M.ownedFlag(flag);
    const fg = flag.build(mats); root.add(fg);
    propertySpots[id] = { x, z, y, sign: sg, flag: fg };
  }
  propGroup('dorfhaus', 64, -8, (b, y) => { b.at(64, y, -8, Math.PI); M.adobeHouse(b, 28, 22, 2, 0xd8c59a, 77); mark(64, -8, 5); houses.push({ x: 64, z: -8, r: 5 }); }, -5, -5);
  propGroup('marktstand', 38, -30, (b, y) => { b.at(38, y, -30, 0); M.stall(b, 0x2f5fa8, 3); }, -3, 3);
  propGroup('werkstatt_dorf', 86, 28, (b, y) => {
    b.at(86, y, 28, -Math.PI / 2); M.adobeHouse(b, 32, 22, 1, 0xc2a06a, 12);
    b.box(0, 0, 11.2, 14, 9, 0.4, 0x5a5a5a, 'c'); b.box(0, 12, 0, 34, 0.6, 24, 0x9a9a92, 'c');
    b.at(80, y, 34, 0.4); M.pickup(b, 0x3a6ab0); b.box(-4, 0, -12, 4, 3, 4, M.K.dark); b.box(-4, 3, -12, 4, 3, 4, M.K.dark);
    mark(86, 28, 6); houses.push({ x: 86, z: 28, r: 6 });
  }, 5, -6);
  propGroup('olivenhain', 110, -110, (b, y) => {
    b.at(110, y, -110, Math.PI); M.adobeHouse(b, 30, 24, 2, 0xc8ad7a, 31);
    b.at(118, y, -104, 0); b.box(0, 0, 0, 10, 8, 12, M.K.trunk); b.box(0, 8, 0, 11, 1, 13, 0x7a5a3a);
    for (let i = 0; i < 4; i++) { b.at(103 + i * 2, y, -101, 0); b.box(0, 0, 0, 3, 4, 3, 0x5a6a3a); }
    mark(112, -108, 8); houses.push({ x: 112, z: -108, r: 8 });
  }, -8, 6);
  propGroup('fischerboot', 107, 114, (b) => { b.at(107, SEA - 0.3, 114, 0.05); M.fishBoat(b, 0x2a6fc0, 4); b.box(0, 3, -3, 4, 5, 4, M.K.white); b.box(0, 8, -3, 4.4, 0.5, 4.4, 0x2a6fc0); }, -4, -6);
  propGroup('cafe', 92, 82, (b, y) => {
    b.at(92, y, 82, Math.PI / 2); M.adobeHouse(b, 30, 22, 2, 0xd4bd90, 5, { awning: 0xc0392b });
    for (let i = 0; i < 3; i++) { b.at(97.5, y, 78 + i * 4, 0); b.box(0, 0, 0, 3, 3, 3, M.K.plank); b.box(2.5, 0, 0, 1.4, 2, 1.4, 0x3a6ab0); b.box(-2.5, 0, 0, 1.4, 2, 1.4, 0x3a6ab0); b.box(0, 3, 0, 0.4, 5, 0.4, M.K.white); b.box(0, 8, 0, 8, 0.4, 8, [0xc0392b, 0xe8c04a, 0x2f5fa8][i], 'm', { tilt: 0.05 }); }
    mark(94, 82, 7); houses.push({ x: 94, z: 82, r: 7 });
  }, 0, -8);
  propGroup('gaestehaus', 46, 108, (b, y) => {
    b.at(46, y, 108, Math.PI); M.adobeHouse(b, 44, 28, 3, 0xe8dcc0, 21);
    b.box(0, 0, -18, 30, 0.6, 8, 0x3fb6bf, 'g'); b.box(0, 0, -18, 32, 0.4, 10, 0xd8c59a);
    for (let i = -2; i <= 2; i++) { b.box(i * 8, 0.4, -25, 3, 1, 6, M.K.white); b.box(i * 8, 0, -21, 0.4, 7, 0.4, M.K.plank); b.box(i * 8, 7, -21, 6, 0.4, 6, 0xe8c04a); }
    mark(46, 108, 9); houses.push({ x: 46, z: 108, r: 9 });
  }, 8, -8);

  cluster(46, -26, 36, 28, 11, true, 3);
  cluster(100, 74, 26, 14, 23, true, 2);

  // Souk: Marktstände um den Platz
  const awn = [0xc0392b, 0x2f5fa8, 0xe8c04a, 0x3a8a5a, 0xd8584a, 0x8a4ab0];
  for (let i = 0; i < 9; i++) {
    const x = 42 + (i % 3) * 7 - 1, z = -31 + Math.floor(i / 3) * 6;
    if (Math.hypot(x - 38, z + 30) < 5) continue;
    const b = chunkOf(x, z); b.at(x, tileTop(x, z), z, (i % 2) * 0.1); M.stall(b, awn[i % 6], i);
  }
  // Brunnen auf dem Dorfplatz
  { const b = chunkOf(52, -22), y = tileTop(52, -22); b.at(52, y, -22, 0); b.box(0, 0, 0, 12, 3, 12, 0xbd9a62); b.box(0, 3, 0, 10, 0.4, 10, 0x3fb6bf, 'g'); b.box(0, 0, 0, 2, 8, 2, 0xd8c59a); b.box(0, 8, 0, 4, 1, 4, 0x2f5fa8); }

  // Gut El Mansouri (Rivale): große Mauer, Villa, Palmen
  {
    const cx = -122, cz = -122, b = chunkOf(cx, cz), y = tileTop(cx, cz);
    b.at(cx, y, cz, 0);
    for (const [x, z, w, d] of [[0, -84, 180, 3], [0, 84, 180, 3], [-90, 0, 3, 168], [90, 0, 3, 168]]) b.box(x, 0, z, w, 9, d, 0xc8a878);
    b.box(0, 0, 84, 18, 12, 4, 0x7a5a3a); b.box(-11, 0, 84, 4, 14, 4, 0xd8c59a); b.box(11, 0, 84, 4, 14, 4, 0xd8c59a);
    b.at(cx - 6, y, cz - 6, 0); M.adobeHouse(b, 52, 36, 3, 0xe8dcc0, 99);
    b.at(cx + 10, y, cz + 8, 0); b.box(0, 0, 0, 24, 0.6, 14, 0x3fb6bf, 'g'); b.box(0, 0, 0, 27, 0.4, 17, 0xd8c59a);
    b.at(cx - 10, y, cz + 12, 0.3); M.pickup(b, 0x1a1a1a);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const x = cx + Math.cos(a) * 17, z = cz + Math.sin(a) * 15; b.at(x, y, z, 0); M.palm(b, 22 + (i % 3) * 4, i + 5); }
    mark(cx, cz, 23); houses.push({ x: cx, z: cz, r: 23 });
  }

  // Hafen: Stege, Mole mit Leuchtfeuer, Boote, Fischhalle
  const harborBoats = [];
  for (const px of [86, 100, 114]) {
    const z0 = coastZ(px) - 3, b = chunkOf(px, z0 + 10);
    b.at(px, 0, z0, 0); M.pier(b, 92);
  }
  {
    const b = chunkOf(128, 110);
    for (let s = 0; s < 34; s++) { const x = 132 - s * 0.35, z = 100 + s; b.at(x, BED, z, s * 0.4); b.box(0, 0, 0, 14 + (s % 3) * 2, 9 + (s % 2) * 2, 6, M.K.rock[s % 3]); }
    b.at(120.5, 1, 134, 0); b.box(0, 0, 0, 7, 4, 7, 0xd8d6cc); b.box(0, 4, 0, 5, 14, 5, 0xeeeeee); b.box(0, 9, 0, 5.2, 3, 5.2, 0xc0392b); b.box(0, 18, 0, 4, 3, 4, 0xfff0b0, 'e'); b.box(0, 21, 0, 5, 1, 5, 0xc0392b);
  }
  for (let i = 0; i < 9; i++) {
    const px = [86, 100, 114][i % 3] + (i % 2 ? 4.5 : -4.5), pz = coastZ(px) + 6 + Math.floor(i / 3) * 6.5;
    harborBoats.push({ x: px, z: pz, rot: 0.05 * (i % 3 - 1), color: [M.K.boatBlue, 0x3a8ac0, M.K.boatBlue, 0x2a5fa8][i % 4], seed: i });
  }
  { const b = chunkOf(112, 82), y = tileTop(112, 82); b.at(112, y, 82, 0); for (const [x, z] of [[-10, -6], [10, -6], [-10, 6], [10, 6]]) b.box(x, 0, z, 1.2, 12, 1.2, M.K.plank); b.box(0, 12, 0, 26, 1, 18, 0x9a9a92, 'c'); for (let i = 0; i < 3; i++) b.box(-7 + i * 7, 0, 0, 5, 4, 10, 0xd8d6cc); mark(112, 82, 4); }
  // Kisten und Netze am Hafen
  for (let i = 0; i < 12; i++) { const x = 80 + rnd(i, 3) * 40, z = coastZ(x) - 4 - rnd(i, 7) * 5; if (!free(x, z, 0.5)) continue; const b = chunkOf(x, z); b.at(x, tileTop(x, z), z, rnd(i, 1)); b.box(0, 0, 0, 3, 3, 3, i % 3 ? M.K.plank : 0x3a7a8a); if (i % 2) b.box(0, 3, 0, 3, 3, 3, 0x6a8a9a); }

  // ---------- Vegetation ----------
  let trees = 0;
  const canopy = [];   // Baumkronen im Dschungel (für Affen und Vögel)
  for (const g of OLIVE_GROVES) {
    for (let x = g.x - g.w / 2 + 3; x < g.x + g.w / 2; x += 6) for (let z = g.z - g.d / 2 + 3; z < g.z + g.d / 2; z += 6) {
      const jx = x + (rnd(x, z) - 0.5) * 1.5, jz = z + (rnd(z, x) - 0.5) * 1.5;
      if (!free(jx, jz, 1)) continue;
      const b = chunkOf(jx, jz); b.at(jx, tileTop(jx, jz), jz, rnd(x, z) * 6); if (THEME === 'wueste' || THEME === 'atoll') M.palm(b, 18 + Math.floor(rnd(jz, x) * 10), Math.floor(rnd(jx, z) * 999)); else if (THEME === 'lagune') M.cypress(b, 26 + Math.floor(rnd(jz, x) * 10), rnd(jx, z) * 99); else if (THEME === 'russland') { if (rnd(jx, jz) > 0.4) M.spruce(b, 22 + Math.floor(rnd(jz, x) * 10), rnd(jx, z) * 99); else M.birch(b, 22, rnd(jx, z) * 99); } else if (THEME === 'tropen' || THEME === 'dschungel') M.jungleTree(b, 28 + Math.floor(rnd(jz, x) * 10), rnd(jx, z) * 99); else M.oliveTree(b, rnd(jx, jz), 0.9 + rnd(z, jz) * 0.25); trees++;
    }
  }
  for (const g of GREEN_FIELDS) {
    const b = chunkOf(g.x, g.z), y = tileTop(g.x, g.z);
    for (let z = g.z - g.d / 2 + 1; z < g.z + g.d / 2; z += 1.6) b.boxM(g.x, y, z, g.w - 2, 0.55 + rnd(g.x, z) * 0.15, 0.8, C.field[Math.floor(rnd(z, g.x) * 5)]);
    // Feldrand
    b.boxM(g.x, y, g.z - g.d / 2, g.w, 0.3, 0.4, 0x6a5a34); b.boxM(g.x, y, g.z + g.d / 2, g.w, 0.3, 0.4, 0x6a5a34);
  }
  for (let z = -HALF + 3; z < HALF; z += 5) for (let x = -HALF + 3; x < HALF; x += 5) {
    const jx = x + (rnd(x, z) - 0.5) * 4, jz = z + (rnd(z, x) - 0.5) * 4;
    if (!free(jx, jz, 1.2)) continue;
    if (GREEN_FIELDS.some((g) => inRect(jx, jz, g, 1)) || OLIVE_GROVES.some((g) => inRect(jx, jz, g, 1)) || PLAZAS.some((p) => inRect(jx, jz, p, 2))) continue;
    if (houses.some((h) => Math.hypot(h.x - jx, h.z - jz) < h.r + 1.5)) continue;
    const y = tileTop(jx, jz), r = rnd(jx * 1.3, jz * 0.7);
    const dr = Math.abs(jx - riverX(jz)) - riverHalf(jz), dc = coastZ(jx) - jz;
    const b = chunkOf(jx, jz), rot = rnd(jz, jx) * 6.28;
    if (THEME === 'atoll') {
      if (inPort(jx, jz, 4)) continue;
      const di = islandDist(jx, jz);
      if ((di > -16 && r < 0.42) || r < 0.06) { b.at(jx, y, jz, rot); M.palm(b, 18 + Math.floor(rnd(jx, 1) * 14), Math.floor(r * 999)); trees++; }
      else if (r < 0.2 + Math.max(0, fbm(jx / 30, jz / 30)) * 0.25) { b.at(jx, y, jz, rot); if (r < 0.14) M.bush(b, r * 77); else M.fern(b, r * 9); }
      else if (r > 0.97) { b.at(jx, y, jz, rot); M.jungleTree(b, 24 + Math.floor(rnd(jz, 3) * 8), r * 99); trees++; }
      continue;
    }
    if (THEME === 'lagune') {
      if ((dr < 10 && r < 0.5) || (dc < 14 && dc > 1 && r < 0.4)) { b.at(jx, y, jz, rot); M.mangrove(b, r * 99); trees++; }
      else if (dc < 30 && dc > 4 && r < 0.5 && r > 0.4) { b.at(jx, y, jz, rot); M.palm(b, 18 + Math.floor(rnd(jx, 1) * 12), Math.floor(r * 999)); trees++; }
      else if (r < 0.09) { b.at(jx, y, jz, rot); M.cypress(b, 24 + Math.floor(rnd(jz, 3) * 12), r * 99); trees++; }
      else if (r < 0.2 + Math.max(0, fbm(jx / 30, jz / 30)) * 0.2) { b.at(jx, y, jz, rot); M.bush(b, r * 77); }
      continue;
    }
    if (THEME === 'russland') {
      const forest = Math.max(0, fbm(jx / 40, jz / 40));
      if (r < 0.1 + forest * 0.55) { b.at(jx, y, jz, rot); if (rnd(jz, 5) > 0.35) M.spruce(b, 20 + Math.floor(rnd(jx, 2) * 14), r * 99); else M.birch(b, 20 + Math.floor(rnd(jx, 2) * 8), r * 99); trees++; }
      else if (y > 6 && r < 0.75 && r > 0.68) { b.at(jx, y, jz, rot); M.rock(b, r * 99); }
      continue;
    }
    if (THEME === 'dschungel') {
      if (inCanopy(jx, jz, 2)) continue;
      // Regenwald: dicht, Urwaldriesen, Unterholz; am Flussufer Bananen und Mangroven-artige Büsche
      const rain = 0.46 + Math.max(0, fbm(jx / 34, jz / 34)) * 0.36, BIG = VOX * 1.45;
      if (y > 18) { if (r < 0.3) { b.at(jx, y, jz, rot, BIG); M.jungleTree(b, 20 + Math.floor(rnd(jx, 2) * 8), r * 99); trees++; } else if (r < 0.4) { b.at(jx, y, jz, rot); M.fern(b, r * 9); } continue; }
      if (r < 0.035) { const kh = 68 + Math.floor(rnd(jz, 4) * 24); b.at(jx, y, jz, rot); M.kapok(b, kh, r * 99); trees++; canopy.push({ x: jx, z: jz, top: y + kh * 0.97 * VOX, big: true }); }
      else if (dr < 9 && r < 0.4) { b.at(jx, y, jz, rot); if (r < 0.2) M.banana(b, r * 77); else M.mangrove(b, r * 99); trees++; }
      else if (r < rain) { const th = 26 + Math.floor(rnd(jz, 3) * 16); b.at(jx, y, jz, rot, BIG); M.jungleTree(b, th, r * 99); trees++; if (r < 0.16) canopy.push({ x: jx, z: jz, top: y + (th * 0.95 + 3) * BIG }); }
      else if (r < rain + 0.18) { b.at(jx, y, jz, rot); if (r < rain + 0.08) M.fern(b, r * 9); else if (r < rain + 0.13) M.banana(b, r * 77); else M.bush(b, r * 77); }
      continue;
    }
    if (THEME === 'tropen') {
      if ((dc < 26 && dc > 3 && r < 0.3) || (dr < 8 && r < 0.3)) { b.at(jx, y, jz, rot); M.palm(b, 20 + Math.floor(rnd(jx, 1) * 12), Math.floor(r * 999)); trees++; }
      else if (r < 0.16 + Math.max(0, fbm(jx / 30, jz / 30)) * 0.3) { b.at(jx, y, jz, rot); M.jungleTree(b, 26 + Math.floor(rnd(jz, 3) * 14), r * 99); trees++; }
      else if (r < 0.4) { b.at(jx, y, jz, rot); if (r < 0.3) M.fern(b, r * 9); else M.bush(b, r * 77); }
      else if (y > 9 && r > 0.9) { b.at(jx, y, jz, rot); M.rock(b, r * 99); }
      continue;
    }
    if (THEME === 'wueste') {
      if ((dr < 12 && r < 0.5) || (dc < 26 && dc > 4 && r < 0.14)) { b.at(jx, y, jz, rot); M.palm(b, 18 + Math.floor(rnd(jx, 1) * 12), Math.floor(r * 999)); trees++; }
      else if (dr < 14 && r < 0.62) { b.at(jx, y, jz, rot); M.bush(b, r * 77); }
      else if (y > 6 && r < 0.2) { b.at(jx, y, jz, rot); M.rock(b, r * 99); }
      else if (r < 0.07) { b.at(jx, y, jz, rot); M.cactus(b, Math.floor(r * 9999)); }
      else if (r < 0.13) { b.at(jx, y, jz, rot); M.shrub(b, r * 77); }
      else if (r < 0.16) { b.at(jx, y, jz, rot); M.agave(b, r * 9); }
      else if (r > 0.99) { b.at(jx, y, jz, rot); M.palm(b, 20, Math.floor(r * 500)); trees++; }
      continue;
    }
    if ((dr < 9 && r < 0.42) || (dc < 26 && dc > 4 && r < 0.12)) { b.at(jx, y, jz, rot); M.palm(b, 18 + Math.floor(rnd(jx, 1) * 12), Math.floor(r * 999)); trees++; }
    else if (y > 6 && r < 0.13) { b.at(jx, y, jz, rot); M.rock(b, r * 99); }
    else if (y > 4 && r < 0.2) { b.at(jx, y, jz, rot); M.agave(b, r * 9); }
    else if (r < 0.1 + Math.max(0, fbm(jx / 30, jz / 30)) * 0.25) { b.at(jx, y, jz, rot); M.bush(b, r * 77); }
    else if (r > 0.985) { b.at(jx, y, jz, rot); M.oliveTree(b, r, 1.1); trees++; }
    else if (dc < 60 && r > 0.965) { b.at(jx, y, jz, rot); M.palm(b, 20, Math.floor(r * 500)); trees++; }
  }
  // Palmen rund um Dorf und Hafen
  for (const [cx, cz, n] of [[46, -26, 10], [100, 76, 8]]) for (let i = 0; i < n; i++) {
    const a = i / n * 6.28 + 0.3, x = cx + Math.cos(a) * (cx === -40 ? 6 : 30 + rnd(i, cx) * 8), z = cz + Math.sin(a) * (cx === -40 ? 10 : 26);
    if (!free(x, z, 1) || houses.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + 1.5)) continue;
    const b = chunkOf(x, z); b.at(x, tileTop(x, z), z, i); if (THEME === 'russland') M.birch(b, 22, i * 7 + cx); else M.palm(b, 22 + (i % 3) * 3, i * 7 + cx); trees++;
  }

  let tris = 0;
  for (const b of chunks.values()) { tris += b.tris(); root.add(b.build(mats)); }
  scene.add(root);
  console.info(`Welt: ${houses.length} Häuser, ${trees} Bäume, ${Math.round(tris / 1000)}k Dreiecke Deko, ${Math.round(performance.now() - t0)} ms`);

  /** Bodenhöhe für Figuren und Fahrzeuge (Brücken und Wasser beachtet) */
  function ground(x, z) {
    const w = waterAt(x, z);
    if ((w === 'fluss' || (THEME === 'atoll' && w)) && roadAt(x, z)) return 1.35;
    if (w) return SEA;
    return tileTop(x, z);
  }
  return { root, pickables, propertySpots, harborBoats, ground, waterMat, houses, sea: SEA, canopy };
}

function makeWaterMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.05 });
  m.userData.time = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = m.userData.time;
    sh.vertexShader = 'uniform float uTime;\nvarying vec3 vW;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp0 = modelMatrix * vec4(position, 1.0);
        transformed.y += sin(uTime * 1.3 + wp0.x * 0.35 + wp0.z * 0.22) * 0.05 + sin(uTime * 0.9 - wp0.z * 0.41) * 0.04;
        vW = wp0.xyz;`);
    sh.fragmentShader = 'uniform float uTime;\nvarying vec3 vW;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float sp = sin(vW.x * 1.7 + uTime * 1.6) * sin(vW.z * 1.3 - uTime * 1.1);
        diffuseColor.rgb += smoothstep(0.86, 1.0, sp) * 0.10;`);
  };
  return m;
}
