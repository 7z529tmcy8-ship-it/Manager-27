// Baut die statische Welt: Gelände (Voxel-Höhenfeld in Stücken), Wasser, Straßen, Brücken, Dörfer, Hafen,
// Olivenhaine, Vegetation und die kaufbaren Immobilien (anklickbar).

import * as THREE from '../../vendor/three.module.min.js';
import { VB, VOX, setShift } from './voxel.js';
import * as M from './models.js';
import { buildCity } from './city.js';
import { TILE, N, HALF, CX, CZ, heightAt, waterAt, groundColor, roadAt, riverX, riverHalf, coastZ, ROADS, inPort, inCanopy, C, inRect, inFarm, FIELD_RECTS,
  GREEN_FIELDS, OLIVE_GROVES, PLAZAS, rnd, fbm, volcanoInfo, FARM, roadGrade, inParcel, inPad, nearPlotRoad, THEME, THEME_FAR, islandDist, isCity, sideColor, karstDist, THAI, terraceLevel, protDist, forestAt, paddyAt, PADS_THAI, PADS } from './map.js';
import { buildKarstGroup } from './karst.js';
import { terraWaterY, terraDepth, terraRegion, terraSite, terraDeckY, terraIslandD } from './terra.js';
import { buildTerraInfra, terraVegetation } from './terrainfra.js';
import { buildTerraCity, TERRA_PROPS } from './terracity.js';
import { buildThaiHarbor } from './thaiharbor.js';
import { buildTerraBackdrop } from './terrabackdrop.js';
import { buildTerraNature } from './terranature.js';
import { buildParisCity } from './pariscity.js';
import { buildNapoliCity, buildVillaVitale, buildVillen, NAP_PROPS } from './napolicity.js';
import * as NM from './napolimodels.js';
import { buildNapoliPort } from './napoliport.js';
import * as NP from './napoli.js';
import { parisProps } from './parisprops.js';
import { parisDeckY } from './paris.js';

const SEA = 0.15;          // Wasseroberfläche
const rectD2 = (x, z, [x0, z0, x1, z1]) => Math.max(x0 - x, x - x1, z0 - z, z - z1);
const inRegion2 = (x, z, r, pad = 0) => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad;
const BED = -1.4;          // Grund unter Wasser

export function buildWorld(mats, scene) {
  const t0 = performance.now(), TERRA = THEME === 'terra', PARIS = THEME === 'paris', NOV = TERRA || PARIS, NAP = THEME === 'napoli';   // NOV: keine Dorf-, Hafen- und Feldweg-Kulisse
  // ---------- Kachel-Raster ----------
  const H = new Float32Array(N * N), W = new Uint8Array(N * N), occ = new Uint8Array(N * N);
  const wx = (i) => CX - HALF + i * TILE + TILE / 2, wz = (j) => CZ - HALF + j * TILE + TILE / 2, ti = (x) => Math.floor((x - CX + HALF) / TILE), tj = (z) => Math.floor((z - CZ + HALF) / TILE);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = wx(i), z = wz(j), w = waterAt(x, z);
    const k = j * N + i;
    W[k] = w === 'meer' ? 1 : w === 'flach' ? 2 : w === 'fluss' ? 3 : 0;
    H[k] = W[k] ? (TERRA ? terraWaterY(x, z) - 1.55 : BED) : heightAt(x, z);
    if (roadAt(x, z) || inFarm(x, z, 2) || inParcel(x, z, 2) || inPad(x, z, 2) || nearPlotRoad(x, z, 3)) occ[k] = 1;
  }
  const hAt = (i, j) => (i < 0 || j < 0 || i >= N || j >= N ? BED : H[j * N + i]);
  const tileTop = (x, z) => { const i = ti(x), j = tj(z); return i < 0 || j < 0 || i >= N || j >= N ? BED : H[j * N + i]; };

  const root = new THREE.Group();
  // ---------- Gelände in Stücken (für Sichtbarkeits-Prüfung) ----------
  const CH = TERRA ? 40 : 30;
  const landMat = mats.m;
  const waterMat = makeWaterMaterial();
  const WS = [0, 1, 2, 3].map((q) => { const a = new THREE.Color(C.shallow), c = new THREE.Color(C.ocean); return a.lerp(c, [0, 0.38, 0.7, 1][q]).getHex(); });
  const waterStep = (q) => WS[q];
  for (let cj = 0; cj < N; cj += CH) for (let ci = 0; ci < N; ci += CH) {
    const land = new VB(), water = new VB();
    for (let j = cj; j < Math.min(N, cj + CH); j++) for (let i = ci; i < Math.min(N, ci + CH); i++) {
      const k = j * N + i, x = wx(i), z = wz(j), h = H[k];
      if (W[k]) {
        let col = W[k] === 1 ? C.ocean : W[k] === 2 ? C.shallow : C.river;
        // Meer in Stufen: vom hellen Flachwasser über zwei Zwischentöne ins tiefe Blau
        if (W[k] !== 3) { const dep = TERRA ? terraDepth(x, z) : THEME === 'atoll' || THEME === 'thai' ? islandDist(x, z) : z - coastZ(x), u = Math.min(1, Math.max(0, (dep - 4) / 46)), step = Math.min(3, Math.floor(u * 4 + rnd(i, j) * 0.35)); col = waterStep(step); }
        // Gischt-Saum an der Küste
        if (W[k] === 2 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !W[(j + b) * N + i + a] && i + a >= 0 && i + a < N && j + b >= 0 && j + b < N)) col = THEME === 'thai' ? 0x9fd2c0 : 0x6cc8c8;
        if (W[k] === 1 && (TERRA ? terraDepth(x, z) > 40 : z - coastZ(x) > 40)) continue;   // Tiefsee: eine große Fläche (unten)
        const s = TILE / 2, wy = TERRA ? H[k] + 1.55 : SEA;
        water.quad([[x - s, wy, z + s], [x + s, wy, z + s], [x + s, wy, z - s], [x - s, wy, z - s]], [0, 1, 0], col);
        if (TERRA && wy > 0.5) for (const [a, b2] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {   // Stromschnellen: Wasserkante zur tieferen Nachbarkachel
          const ii = i + a, jj = j + b2; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue; const kk = jj * N + ii; if (!W[kk]) continue; const ny = H[kk] + 1.55; if (ny >= wy - 0.01) continue;
          const ex = x + a * s, ez = z + b2 * s, px = b2 * s, pz = a * s;
          water.quad([[ex - px, ny, ez - pz], [ex + px, ny, ez + pz], [ex + px, wy, ez + pz], [ex - px, wy, ez - pz]], [a, 0, b2], 0xd8eef0);
        }
        continue;
      }
      const base = groundColor(x, z, h);
      const shade = ((i + j) & 1) ? 0.955 : 1, s = TILE / 2;
      // Oberseite + nur die Seiten, die über die Nachbarkachel hinausragen
      land.quad([[x - s, h, z + s], [x + s, h, z + s], [x + s, h, z - s], [x - s, h, z - s]], [0, 1, 0], base, 'm', shade);
      const side = shade * 0.86, sb = sideColor(x, z, h, base);
      let n = hAt(i + 1, j); if (n < h) land.quad([[x + s, n, z + s], [x + s, n, z - s], [x + s, h, z - s], [x + s, h, z + s]], [1, 0, 0], sb, 'm', side);
      n = hAt(i - 1, j); if (n < h) land.quad([[x - s, n, z - s], [x - s, n, z + s], [x - s, h, z + s], [x - s, h, z - s]], [-1, 0, 0], sb, 'm', side);
      n = hAt(i, j + 1); if (n < h) land.quad([[x - s, n, z + s], [x + s, n, z + s], [x + s, h, z + s], [x - s, h, z + s]], [0, 0, 1], sb, 'm', side);
      n = hAt(i, j - 1); if (n < h) land.quad([[x + s, n, z - s], [x - s, n, z - s], [x - s, h, z - s], [x + s, h, z - s]], [0, 0, -1], sb, 'm', side);
    }
    const lg = land.build({ m: landMat }, { shadow: false, receive: true });
    lg.children.forEach((m) => { m.receiveShadow = true; m.userData.noFar = true; });
    root.add(lg);
    if (!water.empty) { const wg = water.build({ m: waterMat }, { shadow: false }); wg.userData.noFar = true; root.add(wg); }
  }

  // Tiefsee bis zum Horizont
  { const deep = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: THEME === 'thai' ? 0x468f82 : TERRA ? 0x22849e : 0x187a9c, roughness: 0.25, metalness: 0.05 }));
    deep.rotation.x = -Math.PI / 2; deep.position.set(CX, SEA - 0.14, TERRA ? CZ + 2000 + 300 : 1800 + HALF - 200); deep.receiveShadow = true; root.add(deep); }
  // Hinterland jenseits des Kartenrands (flach, im Dunst)
  const FZ = TERRA ? 300 : 110;   // Hinterland reicht bis kurz vor die Küste
  const FAR_OFF = TERRA ? 690 : 0;   // Terra: Hintergrundlandschaft (Berge, Wüste, Regenwald) füllt den Ring davor
  if (TERRA) buildTerraBackdrop(root, { half: HALF, cx: CX, cz: CZ, coastZ: FZ, width: 700, edgeH: (px, pz) => { const x = px + CX, z = pz + CZ, h = heightAt(x, z), c = new THREE.Color(groundColor(x, z, h)); return { h, col: [c.r, c.g, c.b].map((v) => Math.pow(v, 1 / 2.2)) }; } });
  for (const [x, z, w, d] of [[0, -HALF - 1000 - FAR_OFF, 4000, 2000], [-HALF - 1000 - FAR_OFF, (-HALF + FZ) / 2, 2000, HALF + FZ], [HALF + 1000 + FAR_OFF, (-HALF + FZ) / 2, 2000, HALF + FZ]]) {
    const far = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: THEME_FAR[THEME] ?? 0x7da84a, roughness: 1 }));
    far.rotation.x = -Math.PI / 2; far.position.set(x + CX, TERRA ? -1 : 1.4, z + CZ); root.add(far);
  }

  // ---------- Statische Objekte, nach Stücken gesammelt ----------
  const chunks = new Map();
  const smallChunks = new Map();
  const CK = THEME === 'mexiko' || TERRA || PARIS || NAP ? 100 : 60;   // Stadt: größere Stücke, weniger Zeichenaufrufe
  const smallOf = (x, z) => { const key = `${Math.floor((x - CX + HALF) / CK)}:${Math.floor((z - CZ + HALF) / CK)}`; let b = smallChunks.get(key); if (!b) smallChunks.set(key, (b = new VB())); return b; };
  const chunkOf = (x, z) => { const key = `${Math.floor((x - CX + HALF) / CK)}:${Math.floor((z - CZ + HALF) / CK)}`; let b = chunks.get(key); if (!b) chunks.set(key, (b = new VB())); return b; };
  const mark = (x, z, r) => { for (let j = tj(z - r); j <= tj(z + r); j++) for (let i = ti(x - r); i <= ti(x + r); i++) if (i >= 0 && j >= 0 && i < N && j < N) occ[j * N + i] = 1; };
  const free = (x, z, r) => { for (let j = tj(z - r); j <= tj(z + r); j++) for (let i = ti(x - r); i <= ti(x + r); i++) { if (i < 0 || j < 0 || i >= N || j >= N) return false; const k = j * N + i; if (occ[k] || W[k]) return false; } return true; };
  for (const p of PLAZAS) mark(p.x, p.z, Math.max(p.w, p.d) / 2);

  // Brücken: Fahrbahn verbindet die beiden Ufer ohne Stufe (Höhe zwischen den Brückenköpfen), Fahrzeuge nutzen dieselbe Höhe
  const bridgeWater = (x, z) => (THEME === 'atoll' || THEME === 'thai' ? !!waterAt(x, z) : waterAt(x, z) === 'fluss');
  const deckAt = new Map(), dkey = (x, z) => `${Math.round(x)},${Math.round(z)}`;
  const deckY = (x, z) => { let v = deckAt.get(dkey(x, z)); if (v != null) return v; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { v = deckAt.get(dkey(x + a, z + b)); if (v != null) return v; } return null; };
  if (!NOV) for (const r of ROADS) {
    const pts = []; let acc = 0;
    for (let k = 0; k < r.p.length - 1; k++) { const [ax, az] = r.p[k], [bx, bz] = r.p[k + 1], len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
      for (let s = 0; s < len; s += 1) pts.push({ x: ax + (bx - ax) * s / len, z: az + (bz - az) * s / len, yaw, s: acc + s, nx: (bz - az) / len, nz: -(bx - ax) / len }); acc += len; }
    for (const q of pts) q.w = bridgeWater(q.x, q.z);
    // Wasserstrecken finden und Deckhöhe zwischen den Ufern verteilen
    for (let i = 0; i < pts.length; i++) {
      if (!pts[i].w || (i > 0 && pts[i - 1].w)) continue;
      let j = i; while (j + 1 < pts.length && pts[j + 1].w) j++;
      const hA = i > 0 ? tileTop(pts[i - 1].x, pts[i - 1].z) : SEA + 1.2, hB = j + 1 < pts.length ? tileTop(pts[j + 1].x, pts[j + 1].z) : hA;
      for (let k = i; k <= j; k++) { const u = (k - i + 1) / (j - i + 2); pts[k].deck = Math.max(SEA + 1.2, hA + (hB - hA) * u); }
      if (i > 0) pts[i - 1].head = hA; if (j + 1 < pts.length) pts[j + 1].head = hB;
    }
    for (const q of pts) {
      const { x, z, yaw } = q;
      if (q.head != null) {   // Brückenkopf: gemauerter Sockel mit Laternen, wo Land in Brücke übergeht
        const b = chunkOf(x, z), dy = q.head - 1.35; b.at(x, dy, z, yaw, 1);
        b.box(0, SEA - 0.6 - dy, 0, 6.4, Math.max(0.2, q.head - SEA + 0.6), 1.6, THEME === 'russland' ? 0x8a8a88 : 0x9a8a70);
        for (const sx of [3.1, -3.1]) { b.box(sx, 1.35, 0, 0.7, 1.4, 0.7, 0x7a6a54); b.box(sx, 2.75, 0, 0.2, 1.6, 0.2, 0x2a2a2a); b.box(sx, 4.3, 0, 0.5, 0.45, 0.5, 0xffe2a0, 'e'); }
        b.at(0, 0, 0, 0);
      }
      if (q.deck == null) continue;
      if (THEME === 'dschungel' && r === ROADS[6]) continue;   // Klappbrücke kommt beweglich vom Flusshafen
      for (let o = -3; o <= 3; o++) deckAt.set(dkey(x + q.nx * o, z + q.nz * o), q.deck);
      const b = chunkOf(x, z), dy = q.deck - 1.35, s = q.s;
      b.at(x, dy, z, yaw, 1);
      b.box(0, 1.0, 0, 5.2, 0.35, 1.05, C.bridge);
      b.box(2.5, 1.35, 0, 0.25, 0.9, 1.05, 0x6a4a30); b.box(-2.5, 1.35, 0, 0.25, 0.9, 1.05, 0x6a4a30);
      if (Math.round(s) % 4 === 0) { b.box(2.4, -1.2 - dy, 0, 0.5, 2.2 + dy, 0.5, 0x5a4a34); b.box(-2.4, -1.2 - dy, 0, 0.5, 2.2 + dy, 0.5, 0x5a4a34); }
      // Atoll: Hängebrücke – Holzpylone mit durchhängenden Seilen
      if (THEME === 'atoll') {
        const ph = Math.round(s) % 24, sag = Math.abs(ph - 12) / 12;
        if (ph === 0) for (const sx of [2.7, -2.7]) { b.box(sx, 1.0, 0, 0.6, 6.5, 0.6, 0x7a5a3a); b.box(sx, 7.3, 0, 0.9, 0.4, 0.9, 0x5a3a22); }
        for (const sx of [2.7, -2.7]) b.box(sx, 2.6 + sag * sag * 4.6, 0, 0.12, 0.12, 1.05, 0xd8c8a0);
        if (Math.round(s) % 2 === 0) for (const sx of [2.7, -2.7]) b.box(sx, 1.35, 0, 0.08, 1.25 + sag * sag * 4.6, 0.08, 0xc8b890);
      }
    }
  }

  // ---------- Koh Sawan: Bach über die Reisterrassen mit Wasserfällen, Wasserfall am großen Kalkfelsen ----------
  if (THEME === 'thai') {
    buildThaiHarbor({ chunkOf, smallOf, tileTop });   // Fischerhafen an der Westküste der Hafeninsel
    const WC = 0x5cc6c0, FOAM = 0xe8f4f0;
    let prev = null;
    for (let z = THAI.terrace[1] + 2; z < -60; z += 1) {
      const x = z < -126 ? 192 : 201;
      if (waterAt(x, z)) break;
      const y = tileTop(x, z), b = smallOf(x, z);
      if (prev && prev.x !== x) b.boxM((x + prev.x) / 2, y + 0.05, z, Math.abs(x - prev.x) + 1.6, 0.12, 1.6, WC);   // kleiner Knick
      if (roadAt(x, z)) { b.boxM(x, y + 0.1, z, 2.6, 0.2, 1.2, 0x8a6440); }                                          // Holzsteg über den Bach
      else { b.boxM(x, y + 0.04, z, 1.6, 0.1, 1.05, WC); b.boxM(x - 1, y, z, 0.35, 0.25, 1.05, 0x8f8470); b.boxM(x + 1, y, z, 0.35, 0.25, 1.05, 0x8f8470); }
      if (prev && prev.y - y > 1) {                                                                                     // Wasserfall über die Stufe
        b.boxM(x, y, z - 0.45, 1.7, prev.y - y + 0.1, 0.3, WC);
        b.boxM(x, y + 0.05, z + 0.4, 3.2, 0.25, 1.4, FOAM); b.boxM(x - 0.8, y + 0.2, z + 0.2, 0.6, 0.4, 0.6, FOAM); b.boxM(x + 0.7, y + 0.15, z + 0.5, 0.5, 0.35, 0.5, FOAM);
      }
      mark(x, z, 1.2);
      prev = { x, y };
    }
    // Terrassenkanten: niedrige Natursteinmauer mit Buschreihe oben an jeder Stufe
    for (const sz of THAI.steps) for (let x = THAI.terrace[0] + 4; x < THAI.terrace[2]; x += 2) {
      const z = sz - 1, y = tileTop(x, z);
      if (waterAt(x, z) || roadAt(x, z) || Math.abs(x - THAI.spineX) < 9 || Math.abs(x - 192) < 2.5 || tileTop(x, sz + 1) > y - 2) continue;
      const b = chunkOf(x, z); b.boxM(x, y, z + 0.6, 2.02, 0.45, 0.7, (Math.floor(x / 2) & 1) ? 0x9a9488 : 0x8e887c);
      if (rnd(x, sz) < 0.45) b.boxM(x + (rnd(sz, x) - 0.5), y, z - 0.4, 1.4, 0.7 + rnd(x, 3) * 0.5, 1.2, rnd(x, 9) < 0.5 ? 0x4f7f3a : 0x5f8f42);
    }
    // Kalkfelsen als eigene Voxel-Modelle, zwei mit Wasserfall
    for (const rk of THAI.karst) buildKarstGroup(chunkOf(rk[0], rk[1]), [rk], SEA, { fall: rk[4] === 1 ? [rk[0], rk[1], 0.6] : rk[4] === 20 ? [rk[0], rk[1], 1.57] : rk[4] === 4 ? [rk[0], rk[1], -0.5] : null });
    // Tempelinsel: gepflegter Garten rund um den Tempelplatz – Kiesweg, Hecken, Blühsträucher, Frangipani, zwei Teiche
    { const [x0, z0, x1, z1] = THAI.temple, P = PADS_THAI.tempel;
      for (let x = x0 + 4; x < x1 - 2; x += 3) for (let z = z0 + 4; z < z1 - 2; z += 3) {
        if (waterAt(x, z) || inRegion2(x, z, P, 4) || roadAt(x, z)) continue;
        const ring = !inRegion2(x, z, P, 7), q = rnd(x * 1.3, z * 0.7), y = tileTop(x, z), b = smallOf(x, z);
        if (!ring) { if (((x - x0) | 0) % 6 < 3) { b.at(x, y, z, 0); M.hedge(b, 12, q * 9); } continue; }      // Heckenband direkt am Kiesweg
        if (q < 0.12) { const bb = chunkOf(x, z); bb.at(x, y, z, q * 9); M.frangipani(bb, q * 77); }
        else if (q < 0.4) { b.at(x, y, z, q * 6); M.flowerShrub(b, q * 41); }
        else if (q < 0.48) { b.at(x, y, z, q * 6); M.broadLeaf(b, q * 13); }
        mark(x, z, 1.4);
      }
      for (const [px, pz, w, d] of [[x0 + 12, z1 - 10, 10, 6], [x1 - 10, z0 + 14, 7, 9]]) {
        if (waterAt(px, pz)) continue;
        const y = tileTop(px, pz), b = chunkOf(px, pz);
        b.boxM(px, y - 0.2, pz, w + 1.2, 0.45, d + 1.2, 0xb5b3a0); b.boxM(px, y - 0.1, pz, w, 0.4, d, 0x6fb8a8);
        for (let k = 0; k < 3; k++) b.boxM(px - w / 3 + k * w / 3, y + 0.3, pz + (k - 1) * d / 4, 0.9, 0.12, 0.9, 0x4f7f3a);   // Seerosenblätter
        mark(px, pz, Math.max(w, d) / 2 + 1);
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
    // Hof/Garten hinter dem Haus (je Welt anders), nur wenn Platz ist und das Gelände eben
    const dep = 14, cz0 = -(d / 2 + dep / 2) * VOX, gx = x + cz0 * Math.sin(rot), gz = z + cz0 * Math.cos(rot), gr = Math.max(w, dep) * VOX / 2;
    if (!opts.noYard && rnd(x * 3, z * 5) < 0.6 && free(gx, gz, gr) && Math.abs(tileTop(gx, gz) - y) < 0.6) {
      const g = smallOf(gx, gz); g.at(x, y, z, rot);
      const wall = THEME === 'gruen' || THEME === 'wueste', z0 = -d / 2, z1 = -d / 2 - dep;
      if (wall) { const wc = M.darker ? M.darker(col, 0.9) : col; for (const s of [-1, 1]) g.box(s * (w / 2 - 0.5), 0, (z0 + z1) / 2, 1, 6, dep, wc); g.box(0, 0, z1 + 0.5, w, 6, 1, wc); g.box(w / 4, 0, z1 + 0.5, 3, 6.1, 1.1, 0x6a4a2a);
        g.at(x + (cz0 - 0.4) * Math.sin(rot), y, z + (cz0 - 0.4) * Math.cos(rot), rot); if (THEME === 'gruen') M.oliveTree(g, seed, 0.6); else M.palm(g, 12, seed); }
      else if (THEME === 'russland') { for (let q = -w / 2; q <= w / 2; q += 2) g.box(q, 0, z1, 0.5, 3.2, 0.5, 0xf2efe6); for (let q = z1; q <= z0; q += 2) for (const s of [-1, 1]) g.box(s * w / 2, 0, q, 0.5, 3.2, 0.5, 0xf2efe6); g.box(0, 2.4, z1, w, 0.4, 0.3, 0xf2efe6); g.box(-w / 4, 0, (z0 + z1) / 2, 6, 3, 3, 0x7a5a3a); g.box(-w / 4, 3, (z0 + z1) / 2, 6.4, 0.6, 3.4, 0xf2f6fa); }
      else if (THEME === 'lagune') { g.box(0, 0.6, (z0 + z1) / 2, w - 2, 0.5, dep - 2, 0x9a8a70); for (const [qx, qz] of [[-1, 0], [1, 0]]) g.box(qx * (w / 2 - 2), 0, z1 + 1, 0.7, 4, 0.7, 0x6a5a48); g.box(w / 4, 1.1, (z0 + z1) / 2, 3, 2.5, 1.2, 0xe8e4da); }
      else { const hedge = THEME === 'dschungel' ? 0x8a7a40 : 0x3a8a3a; for (const s of [-1, 1]) g.box(s * (w / 2 - 0.6), 0, (z0 + z1) / 2, 1.2, 3, dep, hedge); g.box(0, 0, z1 + 0.6, w, 3, 1.2, hedge); for (let q = 0; q < 6; q++) g.box(-w / 2 + 3 + q * (w - 6) / 5, 3, z1 + 0.6, 1, 1, 1, [0xff4f8a, 0xffb02a, 0xb469ff][q % 3]); }
      g.at(0, 0, 0, 0); mark(gx, gz, gr);
    }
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
  // Terra Grande: die Immobilien stehen in der Hauptstadt (Plan-Koordinaten + Versatz)
  const PROP_T = TERRA_PROPS;
  const PROP_ROT = { dorfhaus: Math.PI, werkstatt_dorf: -Math.PI / 2, olivenhain: Math.PI, cafe: Math.PI / 2, gaestehaus: Math.PI };
  function propGroup(id, x, z, draw, signDx = 4, signDz = 4) {
    const T = TERRA && PROP_T[id]; if (T) { setShift(T[0] - x, T[1] - z); }
    if (NAP && NAP_PROPS[id]) { const nd = NAP_PROPS[id], keep = draw; draw = (b, y) => { keep({ at: () => {}, box: () => {}, boxM: () => {} }, y); b.at(x, y, z, PROP_ROT[id] ?? 0); nd(b); }; }   // Porto Vesta: Platz und Sperrfläche bleiben, nur das Aussehen ist neu
    const b = new VB(); const y = tileTop(T ? T[0] : x, T ? T[1] : z);
    draw(b, y); setShift(0, 0);
    if (T) { x = T[0]; z = T[1]; }
    const g = b.build(mats); g.userData.pick = { kind: 'property', id };
    g.traverse((o) => { o.userData.pick = g.userData.pick; });
    root.add(g); pickables.push(g);
    const sign = new VB(); sign.at(x + signDx, tileTop(x + signDx, z + signDz), z + signDz, 0.3); M.forSaleSign(sign);
    const sg = sign.build(mats); root.add(sg);
    const flag = new VB(); flag.at(x + signDx, tileTop(x + signDx, z + signDz), z + signDz, 0); M.ownedFlag(flag);
    const fg = flag.build(mats); root.add(fg);
    propertySpots[id] = { x, z, y, sign: sg, flag: fg };
  }
  if (PARIS) for (const [id, x, z, draw, dx, dz, r] of parisProps(SEA)) { propGroup(id, x, z, draw, dx, dz); if (r) { mark(x, z, Math.max(r[2] - r[0], r[3] - r[1]) / 2); houses.push({ x, z, r: Math.max(r[2] - r[0], r[3] - r[1]) / 2 }); } }   // Saint-Valéry: Immobilien als Pariser Häuser
  else {
  propGroup('dorfhaus', 74, -14, (b, y) => { b.at(74, y, -14, Math.PI); M.adobeHouse(b, 28, 22, 2, 0xd8c59a, 77); mark(74, -14, 5); houses.push({ x: 74, z: -14, r: 5 }); }, -5, -5);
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

  }
  const MEX = THEME === 'mexiko';
  let city = null;
  if (!MEX && !NOV && !NAP) { cluster(46, -26, 36, 28, 11, true, 3); cluster(100, 74, 26, 14, 23, true, 2); }

  if (!NOV) {   // Dorf, Hafen und Nachbargut gibt es in Terra Grande nicht
  // Souk: Marktstände um den Platz
  const awn = [0xc0392b, 0x2f5fa8, 0xe8c04a, 0x3a8a5a, 0xd8584a, 0x8a4ab0];
  for (let i = 0; i < 9; i++) {
    const x = 42 + (i % 3) * 7 - 1, z = -31 + Math.floor(i / 3) * 6;
    if (Math.hypot(x - 38, z + 30) < 5) continue;
    const b = chunkOf(x, z); b.at(x, tileTop(x, z), z, (i % 2) * 0.1); if (NAP) NM.marketStall(b, i * 7 + 1); else M.stall(b, awn[i % 6], i);
  }
  // Brunnen auf dem Dorfplatz
  { const b = chunkOf(52, -22), y = tileTop(52, -22); b.at(52, y, -22, 0); b.box(0, 0, 0, 12, 3, 12, 0xbd9a62); b.box(0, 3, 0, 10, 0.4, 10, 0x3fb6bf, 'g'); b.box(0, 0, 0, 2, 8, 2, 0xd8c59a); b.box(0, 8, 0, 4, 1, 4, 0x2f5fa8); }

  }
  // ---------- Dorfplätze: Bänke, Laternen, Pflanzkübel; Brunnen je Welt ----------
  const FOUNT = { gruen: [0x2f8a8a, 0xe8e0c8], wueste: [0xc89a5a, 0xd8b880], lagune: [0xf2f2f2, 0x3a8a8a], russland: [0x8a8a88, 0xd8e0e8], tropen: [0xe8d8b8, 0x2f9a8a], atoll: [0xf28c8c, 0x3fe0d0], dschungel: [0x6a5a40, 0x4a8a3a], napoli: [0xe8e0d0, 0x3a7ab0] }[THEME] ?? [0x2f8a8a, 0xe8e0c8];
  function bench(b, x, z, yaw) { b.at(x, tileTop(x, z), z, yaw, 1); b.box(0, 0.4, 0, 1.6, 0.12, 0.5, 0x8a6a44); b.box(0, 0.5, -0.22, 1.6, 0.5, 0.1, 0x8a6a44); for (const s of [-0.7, 0.7]) b.box(s, 0, 0, 0.12, 0.42, 0.45, 0x3a3a3a); b.at(0, 0, 0, 0); }
  function lamp(b, x, z, h = 3.6) { const y = tileTop(x, z); b.boxM(x, y, z, 0.18, h, 0.18, 0x2a2a2a); b.boxM(x, y + h, z, 0.42, 0.42, 0.42, 0xffe2a0, 'e'); b.boxM(x, y + h + 0.42, z, 0.55, 0.12, 0.55, 0x2a2a2a); }
  function planterTree(b, x, z) { const y = tileTop(x, z); b.boxM(x, y, z, 1.4, 0.7, 1.4, FOUNT[1]); b.boxM(x, y + 0.7, z, 1.2, 0.1, 1.2, 0x4a3a2a); b.at(x, y + 0.7, z, 0); if (THEME === 'russland') M.spruce(b, 12, 3); else if (THEME === 'gruen') M.oliveTree(b, 3, 0.55); else M.palm(b, 12, 3); b.at(0, 0, 0, 0); }
  for (const [pi, P] of PLAZAS.entries()) {
    const b = smallOf(P.x, P.z);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) lamp(b, P.x + dx * (P.w / 2 - 0.6), P.z + dz * (P.d / 2 - 0.6));
    for (let k = 0; k < 4; k++) { const sx = (k % 2 ? 1 : -1) * (P.w / 2 - 3.5), sz = (k < 2 ? -1 : 1) * (P.d / 2 - 0.9); if (!pi && Math.abs(P.x + sx - 38) < 5) continue; bench(b, P.x + sx, P.z + sz, sz < 0 ? 0 : Math.PI); }
    if (pi) { const y = tileTop(P.x, P.z); b.boxM(P.x, y, P.z, 4.4, 0.8, 4.4, FOUNT[0]); b.boxM(P.x, y + 0.8, P.z, 3.8, 0.12, 3.8, 0x3fb6bf, 'g'); b.boxM(P.x, y, P.z, 0.6, 2.4, 0.6, FOUNT[1]); b.boxM(P.x, y + 2.4, P.z, 1.4, 0.3, 1.4, FOUNT[0]); }
    planterTree(b, P.x - P.w / 2 + 1.2, P.z); planterTree(b, P.x + P.w / 2 - 1.2, P.z);
  }
  if (!NOV) {
  // Brunnen auf dem großen Dorfplatz: Schmuckrand und Fliesenband in Weltfarben
  { const b = smallOf(52, -22), y = tileTop(52, -22); b.boxM(52, y, -22, 3.6, 0.35, 3.6, FOUNT[1]); for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) b.boxM(52 + dx * 1.55, y + 0.75, -22 + dz * 1.55, dx ? 0.25 : 3, 0.25, dz ? 0.25 : 3, FOUNT[0]); b.boxM(52, y + 2.25, -22, 0.4, 0.5, 0.4, 0xd8f0ff, 'e'); }
  // Parkplatz neben dem Dorfplatz mit abgestellten Autos
  { const px = 46, pz = -8, y = tileTop(px, pz);
    if (free(px, pz, 5)) { const b = chunkOf(px, pz); b.boxM(px, y + 0.02, pz, 14, 0.05, 7, 0x4a4a4e); for (let k = 0; k < 5; k++) b.boxM(px - 6 + k * 3, y + 0.07, pz, 0.15, 0.02, 6, 0xf2f2ee);
      for (const [k, c] of [[0, 0xc0392b], [2, 0xe8e4da], [3, 0x2f5fa8]]) { b.at(px - 4.5 + k * 3, y, pz, 0); if (NAP) NM.cityCar(b, [0xd8a040, 0xe8e4da, 0x6a9a7a][k % 3]); else M.pickup(b, c); } b.at(0, 0, 0, 0); mark(px, pz, 7); } }
  }
  // Straßenlaternen an den Dorf- und Hafenstraßen (nur in Ortsnähe, nicht auf Brücken)
  if (!NOV) for (const r of ROADS) for (let k = 0; k < r.p.length - 1; k++) {
    const [ax, az] = r.p[k], [bx, bz] = r.p[k + 1], len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
    for (let s = 6; s < len; s += 14) {
      const x = ax + (bx - ax) * s / len + nx * 3.4, z = az + (bz - az) * s / len + nz * 3.4;
      const nearTown = Math.hypot(x - 46, z + 26) < 70 || Math.hypot(x - 100, z - 74) < 55;
      if (!nearTown || waterAt(x, z) || roadAt(x, z) || !free(x, z, 0.4)) continue;
      lamp(smallOf(x, z), x, z, 3.8); mark(x, z, 0.6);
    }
  }

  // Gut El Mansouri (Rivale): große Mauer, Villa, Palmen
  if (NAP) { buildVillaVitale({ chunkOf, smallOf, mark, tileTop, houses }); console.info(`Porto Vesta: ${buildVillen({ chunkOf, smallOf, free, mark, tileTop, houses })} Villen`); }   // Porto Vesta: Villa des Clans Vitale und Villenviertel
  else if (!NOV) {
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
  // Porto Vesta: Großhafen und Altstadt statt Dorfhafen und Häusergruppen
  if (NAP) {
    const riverEdge = (z) => riverX(z) + riverHalf(z);
    buildNapoliPort({ chunkOf, smallOf, mark, tileTop, harborBoats, free });
    console.info(`Porto Vesta: ${buildNapoliCity({ chunkOf, smallOf, free, mark, tileTop, houses, riverEdge })} Häuser`);
  }
  if (!NOV && !NAP) {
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

  }
  // San Delgado: die ganze Stadt (nach Häfen, Dorfplatz und Immobilien, damit diese frei bleiben)
  if (MEX) city = buildCity({ chunkOf, smallOf, free, mark, tileTop, houses });
  // ---------- Vegetation ----------
  let trees = 0;
  const canopy = [];   // Baumkronen im Dschungel (für Affen und Vögel)
  const napCity = (x, z) => NAP && (NP.inQuay(x, z, 2) || NP.inDiga(x, z, 3) || NP.isleDist(x, z) < 2 || (NP.cityMask(x, z, riverX(z) + riverHalf(z)) > 0.4 && z > NP.hillZ(x) - (NP.TOP_K + 1) * NP.STEP));
  if (!MEX) for (const g of OLIVE_GROVES) {
    if (napCity(g.x, g.z)) continue;
    for (let x = g.x - g.w / 2 + 3; x < g.x + g.w / 2; x += 6) for (let z = g.z - g.d / 2 + 3; z < g.z + g.d / 2; z += 6) {
      const jx = x + (rnd(x, z) - 0.5) * 1.5, jz = z + (rnd(z, x) - 0.5) * 1.5;
      if (!free(jx, jz, 1)) continue;
      const b = chunkOf(jx, jz); b.at(jx, tileTop(jx, jz), jz, rnd(x, z) * 6); if (THEME === 'wueste' || THEME === 'atoll' || THEME === 'thai') M.palm(b, 18 + Math.floor(rnd(jz, x) * 10), Math.floor(rnd(jx, z) * 999)); else if (THEME === 'lagune') M.cypress(b, 26 + Math.floor(rnd(jz, x) * 10), rnd(jx, z) * 99); else if (THEME === 'russland') { if (rnd(jx, jz) > 0.4) M.spruce(b, 22 + Math.floor(rnd(jz, x) * 10), rnd(jx, z) * 99); else M.birch(b, 22, rnd(jx, z) * 99); } else if (THEME === 'tropen' || THEME === 'dschungel') M.jungleTree(b, 28 + Math.floor(rnd(jz, x) * 10), rnd(jx, z) * 99); else M.oliveTree(b, rnd(jx, jz), 0.9 + rnd(z, jz) * 0.25); trees++;
    }
  }
  if (!MEX) for (const g of GREEN_FIELDS) {
    if (napCity(g.x, g.z)) continue;
    const b = chunkOf(g.x, g.z), y = tileTop(g.x, g.z);
    for (let z = g.z - g.d / 2 + 1; z < g.z + g.d / 2; z += 1.6) b.boxM(g.x, y, z, g.w - 2, 0.55 + rnd(g.x, z) * 0.15, 0.8, C.field[Math.floor(rnd(z, g.x) * 5)]);
    // Feldrand
    b.boxM(g.x, y, g.z - g.d / 2, g.w, 0.3, 0.4, 0x6a5a34); b.boxM(g.x, y, g.z + g.d / 2, g.w, 0.3, 0.4, 0x6a5a34);
  }
  // Flussufer: Steine, Schilf und kleine Sandbänke
  if (THEME !== 'atoll' && THEME !== 'thai' && !NOV) for (let z = -184; z < HALF - 10; z += 2.5) {
    if (coastZ(riverX(z)) - z < 6) break;
    for (const s of [-1, 1]) {
      const x = riverX(z) + s * (riverHalf(z) + 0.8 + rnd(z, s) * 1.6); if (waterAt(x, z) || roadAt(x, z) || !free(x, z, 0.4)) continue;
      const q = rnd(x * 2, z * 3), b = smallOf(x, z), y = tileTop(x, z);
      if (q < 0.25) { b.at(x, y, z, q * 9); M.rock(b, q * 99); }
      else if (q < 0.62) { for (let k = 0; k < 4; k++) b.boxM(x + (rnd(k, z) - 0.5) * 1.2, y, z + (rnd(z, k) - 0.5) * 1.2, 0.1, 0.9 + rnd(k, x) * 0.8, 0.1, THEME === 'russland' ? 0x9a9a6a : 0x5a8a3a); if (q < 0.4) b.boxM(x, y + 1.4, z, 0.16, 0.3, 0.16, 0x6a4a2a); }
      else if (q > 0.93) b.boxM(x - s * 0.6, SEA - 0.05, z, 2.4, 0.3, 1.6, C.coastSand);
    }
  }
  if (PARIS) console.info(`Saint-Valéry: ${buildParisCity({ chunkOf, smallOf, mark, tileTop, free, reserved: Object.entries(PADS).filter(([k]) => k.startsWith('plot_') || k === 'vz').map(([, r]) => [r.x0 - 3, r.z0 - 3, r.x1 + 3, r.z1 + 3]) })} Bauten`);
  if (TERRA) console.info(`Hauptstadt: ${buildTerraCity({ chunkOf, smallOf, mark, tileTop })} Bauten`);
  if (TERRA) buildTerraNature({ chunkOf, smallOf, mark, tileTop });
  if (TERRA) trees += terraVegetation({ chunkOf, smallOf, free, tileTop, houses });
  if (TERRA) buildTerraInfra({ chunkOf, smallOf, mark, tileTop, pickables });
  if (!MEX && !NOV) for (let z = -HALF + 3; z < HALF; z += 5) for (let x = -HALF + 3; x < HALF; x += 5) {
    const jx = x + (rnd(x, z) - 0.5) * 4, jz = z + (rnd(z, x) - 0.5) * 4;
    if (!free(jx, jz, 1.2)) continue;
    if (GREEN_FIELDS.some((g) => inRect(jx, jz, g, 1)) || OLIVE_GROVES.some((g) => inRect(jx, jz, g, 1)) || PLAZAS.some((p) => inRect(jx, jz, p, 2))) continue;
    if (napCity(jx, jz)) continue;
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
    if (THEME === 'thai') {
      if (inPort(jx, jz, 4) || karstDist(jx, jz) < 2) continue;
      const di = islandDist(jx, jz), pd = protDist(jx, jz), f = forestAt(jx, jz), q = rnd(jz * 1.7, jx * 0.9);
      if (pd < 1.5 || paddyAt(jx, jz)) continue;
      if (rectD2(jx, jz, THAI.temple) < 0) continue;                                                       // Tempelgarten wird eigens bepflanzt
      const small = smallOf(jx, jz), near = pd < 9;                                                          // an Spielflächen nur niedrige Pflanzen
      if (di > -13) {                                                                                         // Küste: Palmen in Gruppen, Blattpflanzen
        if (fbm(jx / 22 + 7, jz / 22) > -0.05 && r < 0.45) { const n = 1 + Math.floor(q * 3); for (let k = 0; k < n; k++) { const px = jx + (rnd(k, jx) - 0.5) * 5, pz = jz + (rnd(jz, k) - 0.5) * 5; if (!free(px, pz, 0.8)) continue; b.at(px, tileTop(px, pz), pz, rot + k); M.palm(b, 15 + Math.floor(rnd(px, k) * 18), Math.floor(r * 999) + k); trees++; } }
        else if (r < 0.6) { small.at(jx, y, jz, rot); r < 0.53 ? M.broadLeaf(small, r * 31) : M.flowerShrub(small, r * 17); }
        continue;
      }
      if (fbm(jx / 26 + 40, jz / 26 - 20, 2) > 0.3 && !near && r < 0.7) { b.at(jx, y, jz, rot); M.bamboo(b, r * 97); trees++; continue; }   // Bambushaine
      if (r < 0.06 + f * 0.72) {                                                                                // Wald und Waldränder
        if (near) { small.at(jx, y, jz, rot); M.flowerShrub(small, r * 13); continue; }
        b.at(jx, y, jz, rot); const k = q * (f > 0.5 ? 1 : 0.6);
        if (k < 0.22) M.tallTree(b, 36 + Math.floor(rnd(jx, 5) * 16), r * 99); else if (k < 0.45) M.rainTree(b, 20 + Math.floor(rnd(jz, 4) * 10), r * 77);
        else if (k < 0.75) M.jungleTree(b, 22 + Math.floor(rnd(jz, 3) * 12), r * 99); else M.banana(b, r * 55);
        trees++;
        if (rnd(jx, jz) < 0.5) { small.at(jx + 2, tileTop(jx + 2, jz + 1), jz + 1, rot); M.broadLeaf(small, r * 7); }
      } else if (r < 0.12 + f * 0.2) { small.at(jx, y, jz, rot); r < 0.15 ? M.flowerShrub(small, r * 21) : M.fern(small, r * 9); }    // offene Wiese: vereinzelt
      else if (r > 0.985 && !near) { b.at(jx, y, jz, rot); M.rainTree(b, 22, r * 55); trees++; }               // einzelne Schattenbäume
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
    if (THEME === 'napoli') {   // Porto Vesta: Schirmpinien, Zypressen, Zitronen- und Olivenbäume, am Vulkan nur Ginster und Felsen
      const v = volcanoInfo(jx, jz);
      if (v.ash > 0.55) { if (r < 0.08) { b.at(jx, y, jz, rot); M.rock(b, r * 99); } else if (r < 0.14 && v.ash < 0.8) { b.at(jx, y, jz, rot); M.shrub(b, r * 77); } continue; }
      if (dc < 30 && dc > 4 && r < 0.1) { b.at(jx, y, jz, rot); M.stonePine(b, 26 + Math.floor(rnd(jx, 1) * 10), Math.floor(r * 999)); trees++; }
      else if (r < 0.05 + Math.max(0, fbm(jx / 30, jz / 30)) * 0.16) { b.at(jx, y, jz, rot); if (rnd(jz, 5) > 0.55) M.stonePine(b, 26 + Math.floor(rnd(jx, 2) * 12), r * 99); else M.cypress(b, 26 + Math.floor(rnd(jx, 2) * 12), r * 99); trees++; }
      else if (r < 0.2 && y < 14) { b.at(jx, y, jz, rot); if (r < 0.15) M.lemonTree(b, r * 99); else M.oliveTree(b, r, 1.1); trees++; }
      else if (r < 0.32) { b.at(jx, y, jz, rot); M.bush(b, r * 77); }
      else if (y > 8 && r > 0.93) { b.at(jx, y, jz, rot); M.rock(b, r * 99); }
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
  if (!MEX && !NOV) for (const [cx, cz, n] of [[46, -26, 10], [100, 76, 8]]) for (let i = 0; i < n; i++) {
    const a = i / n * 6.28 + 0.3, x = cx + Math.cos(a) * (cx === -40 ? 6 : 30 + rnd(i, cx) * 8), z = cz + Math.sin(a) * (cx === -40 ? 10 : 26);
    if (!free(x, z, 1) || houses.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + 1.5)) continue;
    const b = chunkOf(x, z); b.at(x, tileTop(x, z), z, i); if (THEME === 'russland') M.birch(b, 22, i * 7 + cx); else M.palm(b, 22 + (i % 3) * 3, i * 7 + cx); trees++;
  }

  let tris = 0;
  for (const b of chunks.values()) { tris += b.tris(); root.add(b.build(mats)); }
  const smallDeco = new THREE.Group(); smallDeco.name = 'kleindeko';
  for (const b of smallChunks.values()) { tris += b.tris(); smallDeco.add(b.build(mats, { shadow: false })); }
  root.add(smallDeco);
  scene.add(root);
  console.info(`Welt: ${houses.length} Häuser, ${trees} Bäume, ${Math.round(tris / 1000)}k Dreiecke Deko, ${Math.round(performance.now() - t0)} ms`);

  /** Bodenhöhe für Figuren und Fahrzeuge (Brücken und Wasser beachtet) */
  function ground(x, z) {
    // Wasser nach derselben 2-m-Kachel wie das Gelände – sonst landet man an Küstenkanten auf dem Meeresgrund
    const i = ti(x), j = tj(z), wt = i < 0 || j < 0 || i >= N || j >= N ? 1 : W[j * N + i], w = wt || waterAt(x, z);
    if (TERRA && w) { const dk = roadAt(x, z) ? terraDeckY(x, z) : null; return dk ?? terraWaterY(x, z); }
    if (PARIS) { const dk = parisDeckY(x, z); if (dk != null) return dk; if (w) return SEA; return tileTop(x, z); }
    if ((wt === 3 || waterAt(x, z) === 'fluss' || ((THEME === 'atoll' || THEME === 'thai') && w)) && roadAt(x, z)) return deckY(x, z) ?? roadGrade(x, z)?.y ?? 1.35;
    if (!w) { const g = roadGrade(x, z); if (g && g.d < 3) return g.y; }   // Straße: glattes Höhenprofil (wie das Gelände darunter)
    if (w) return SEA;
    return tileTop(x, z);
  }
  return { root, pickables, propertySpots, harborBoats, ground, waterMat, houses, sea: SEA, canopy, smallDeco, city };
}

function makeWaterMaterial() {
  // Koh Sawan: matteres, ruhigeres Wasser ohne grelle Sonnenspiegelung
  const calm = THEME === 'thai', m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: calm ? 0.62 : 0.22, metalness: calm ? 0 : 0.05 });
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
        diffuseColor.rgb += smoothstep(0.86, 1.0, sp) * ${calm ? '0.035' : '0.10'};`);
  };
  return m;
}
