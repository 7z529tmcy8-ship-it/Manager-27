// Statische Kulisse: Dorf, Kirche, Hafen, Bahn, Vegetation. Alles als zusammengefasste Voxel-Meshes.
import * as THREE from '../../../vendor/three.module.min.js';
import { VB } from '../../../src/world/voxel.js';
import { MAP, HALF, N, T, rnd, fbm, heightAt, kindAt, inR, coastZ } from './map.js';
import * as M from './models.js';
import { PLOTS, YARD } from '../sim/data.js';

const VOXU = 0.25;
export function buildScenery(mats, scene) {
  const id = MAP.id, root = new THREE.Group(); scene.add(root);
  const plots = PLOTS[id], yard = YARD[id];
  const blocked = new Uint8Array(N * N);   // belegte Kacheln (Häuser, Wege)
  const block = (x0, z0, x1, z1) => { for (let z = Math.floor(z0); z <= z1; z++) for (let x = Math.floor(x0); x <= x1; x++) { const i = x + HALF, j = z + HALF; if (i >= 0 && j >= 0 && i < N && j < N) blocked[j * N + i] = 1; } };
  const isFree = (x, z) => { const i = Math.floor(x + HALF), j = Math.floor(z + HALF); return i >= 0 && j >= 0 && i < N && j < N && !blocked[j * N + i]; };
  const busy = (x, z, pad = 2) => plots.some((p) => inR(x, z, p.r, pad)) || (yard && inR(x, z, yard, 3));
  const lights = [];   // Laternen (für die Nacht)
  const add = (b, shadow = true) => { if (!b.empty) root.add(b.build(mats, { shadow })); };

  // ---------- Bahn ----------
  if (MAP.rail.length) {
    const b = new VB(), y = MAP.W.rail.y;
    let prev = null;
    for (const r of MAP.rail) {
      if (r.kind !== 'tunnel') {
        b.at(r.x, y, r.z, 0, VOXU);
        b.box(0, 0, 0, 4, 0.5, 9, 0x7a6a58);                                          // Schwellen
        b.box(0, 0.5, -2.8, 4.2, 0.5, 0.5, 0x8a8a8a, 'c'); b.box(0, 0.5, 2.8, 4.2, 0.5, 0.5, 0x8a8a8a, 'c');
        if (r.kind === 'viadukt') {
          b.box(0, -1.2, 0, 4.1, 1.2, 14, 0xb0a28a); b.box(0, 0, 6.6, 4.1, 3, 0.8, 0xc0b49a); b.box(0, 0, -6.6, 4.1, 3, 0.8, 0xc0b49a);
          if (Math.round(r.x) % 9 === 0) { const g = Math.max(-2, heightAt(r.x, r.z)); b.at(r.x, g, r.z, 0, VOXU); b.box(0, 0, 0, 6, (y - g) / VOXU - 5, 12, 0xb8aa90); b.at(r.x, y, r.z, 0, VOXU); }
          else if (Math.round(r.x) % 9 === 4) { b.box(0, -3, 0, 36, 1.8, 12.4, 0xb8aa90); }   // Bogen-Scheitel
        }
        if (Math.round(r.x) % 23 === 0 && r.kind === 'boden') { b.box(0, 0, -6.4, 0.5, 22, 0.5, 0x5a5a5a, 'c'); b.box(0, 20, -4, 0.3, 0.3, 6, 0x5a5a5a); }   // Fahrleitungsmast
      }
      if (prev && prev.kind !== r.kind && (prev.kind === 'tunnel' || r.kind === 'tunnel')) {
        // Tunnelportal aus Naturstein mit Bogen
        const px = r.kind === 'tunnel' ? r.x - 0.5 : prev.x + 0.5, dir = r.kind === 'tunnel' ? 1 : -1;
        b.at(px, y, r.z, 0, VOXU);
        b.box(dir * 1, 0, -10, 2, 26, 6, 0xb8aa92); b.box(dir * 1, 0, 10, 2, 26, 6, 0xb8aa92); b.box(dir * 1, 18, 0, 2, 9, 26, 0xb8aa92); b.box(dir * 1.1, 16, 0, 1.6, 2, 16, 0xa8987e);
        b.box(dir * 2.6, 0, 0, 1.2, 18, 14, 0x15130f);
      }
      prev = r;
    }
    add(b);
  }

  // ---------- Dorf ----------
  const vb = new VB();
  if (id === 'riviera') buildRivieraVillage(vb, block, isFree, lights);
  else buildProvenceVillages(vb, block, isFree, lights);
  add(vb);

  // ---------- Vegetation ----------
  const groups = {};
  const gb = (x, z) => { const k = `${Math.floor((x + HALF) / 80)},${Math.floor((z + HALF) / 80)}`; return (groups[k] ??= new VB()); };
  for (let z = -HALF + 2; z < HALF - 2; z += 2) for (let x = -HALF + 2; x < HALF - 2; x += 2) {
    const jx = x + (rnd(x, z) - 0.5) * 1.6, jz = z + (rnd(z, x) - 0.5) * 1.6, k = kindAt(jx, jz), h = heightAt(jx, jz), r = rnd(jx * 3.1, jz * 1.7);
    if (!isFree(jx, jz) || busy(jx, jz) || k === T.SEA || k === T.ROAD || k === T.RAIL || k === T.PAVE || k === T.YARD || k === T.BEACH) continue;
    if (Math.abs(heightAt(jx + 1, jz) - h) > 0.8 || Math.abs(heightAt(jx, jz + 1) - h) > 0.8) continue;   // nicht auf Mauerkanten
    const b = gb(jx, jz), seed = jx * 7.3 + jz;
    b.at(jx, h, jz, r * 6.28, VOXU);
    if (k === T.MACCHIA || k === T.GARRIGUE) {
      if (r < 0.5) M.shrub(b, seed, k === T.GARRIGUE ? M.darker(0x7a8a52, 1) : [0x4f6a34, 0x5a7238, 0x46602e][Math.floor(r * 30) % 3]);
      else if (r < 0.56) M.pine(b, 26 + r * 14, seed); else if (r < 0.6 && id === 'riviera') M.rockLump(b, seed, 0xa89a84);
    } else if (k === T.WOOD) { if (r < 0.42) M.oak(b, seed, 0.75 + r * 0.6); else if (r < 0.5) M.pine(b, 30, seed); else if (r < 0.62) M.shrub(b, seed, 0x46602e); }
    else if (k === T.OLIVE) { if ((Math.floor(x / 2) + Math.floor(z / 2)) % 3 === 0 && r < 0.85) M.olive(b, seed, 0.85 + r * 0.35); else if (r < 0.06) M.shrub(b, seed); }
    else if (k === T.LEMON) { if ((Math.floor(x / 2) % 2 === 0) && r < 0.8) M.lemonTree(b, seed); }
    else if (k === T.TERR) { if (r < 0.08) M.olive(b, seed, 0.9); else if (r < 0.14) M.shrub(b, seed, 0x6a7a40); else if (r < 0.155) M.cypress(b, 28, seed); else if (r < 0.2) b.box(0, 0, 0, 2.4, 1.2, 2.4, 0x8a9a50); }
    else if (k === T.ROCK || k === T.RED) { if (r < 0.1) M.agave(b, seed); else if (r < 0.18) M.rockLump(b, seed, k === T.RED ? 0xb85a3a : 0xb0a690); else if (r < 0.22 && id === 'lavandes') M.pine(b, 24 + r * 30, seed); }
    else if (k === T.LAVENDER) { /* eigene Reihen weiter unten */ }
  }
  for (const b of Object.values(groups)) add(b);

  // Lavendelfelder: Reihen, Farbe folgt der Jahreszeit (Material-Tönung)
  let lavender = null;
  if (id === 'lavandes') {
    const b = new VB();
    for (let z = -HALF + 3; z < -88; z += 2.2) for (let x = -HALF + 3; x < HALF - 3; x += 1.2) {
      if (kindAt(x, z) !== T.LAVENDER || !isFree(x, z) || fbm(x / 50, z / 50) > 0.35) continue;
      const h = heightAt(x, z); if (Math.abs(heightAt(x, z + 1) - h) > 0.5) continue;
      b.at(x, h, z, 0, VOXU); b.box(0, 0, 0, 4.4, 2.6, 4, 0xffffff); b.box(0, 2.4, 0, 3.6, 0.8, 3.4, 0xf0f0f0);
    }
    const lm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, color: 0x8a6ac8 });
    lavender = b.build({ m: lm }); root.add(lavender); lavender.userData.mat = lm;
  }
  return { root, lights, lavender };
}

// ---------- Riviera: Dorf in der Bucht ----------
function buildRivieraVillage(b, block, isFree, lights) {
  const [vx0, vz0, vx1] = MAP.W.village;
  // Kirche auf einer Terrasse oberhalb des Dorfes
  const cx = -58, cz = coastZ(-58) - 48, ch = heightAt(cx, cz);
  b.at(cx, ch, cz, 0, VOXU); M.stripedChurch(b); block(cx - 4, cz - 7, cx + 8, cz + 6);
  // Piazza am Hafen mit hochgezogenen Booten und Sonnenschirmen
  const pz = coastZ(-58), px = -58;
  for (let k = 0; k < 7; k++) { const x = px - 14 + k * 4.2, z = pz - 4 - (k % 2) * 2; b.at(x, heightAt(x, z), z, 0.08 * (k - 3), VOXU); M.gozzo(b, k + 3); }
  for (let k = 0; k < 5; k++) { const x = px + 12 + (k % 3) * 4, z = pz - 9 - Math.floor(k / 3) * 4; b.at(x, heightAt(x, z), z, 0, VOXU); M.umbrella(b, [0xf2eee4, 0x2f6a4a, 0xc0402e, 0xe8c04a][k % 4]); }
  block(px - 18, pz - 14, px + 22, pz + 2);
  // Häuser: Reihen auf den Terrassen, Front zum Meer, dazwischen schmale Gassen
  let seed = 1;
  for (let z = vz0 + 6; z < coastZ(-60) - 6; z += 9) {
    for (let x = vx0 + 2; x < vx1 - 2;) {
      const w = 6 + Math.floor(rnd(x, z) * 4), d = 8 + Math.floor(rnd(z, x) * 3), cxh = x + w / 2, czh = z;
      const lane = rnd(x * 0.3, z * 0.7) < 0.14;
      const ok = !lane && MAP.K[(Math.floor(czh + HALF)) * N + Math.floor(cxh + HALF)] === T.PAVE && coastZ(cxh) - czh > 5 && isFree(cxh, czh) && isFree(x + 0.5, z) && isFree(x + w - 0.5, z) && isFree(cxh, czh - d / 2 + 0.5);
      if (ok) {
        const h = Math.max(heightAt(cxh, czh + d / 2 - 0.5), 0.6), floors = 3 + Math.floor(rnd(x, z * 2) * 3) + (coastZ(cxh) - czh < 22 ? 1 : 0);
        b.at(cxh, h, czh, 0, VOXU);
        M.rivHouse(b, w * 4, d * 4, floors, M.RIV_COLORS[seed % M.RIV_COLORS.length], seed, { shop: coastZ(cxh) - czh < 16 });
        block(x, z - d / 2, x + w - 1, z + d / 2);
        seed++;
      }
      x += lane ? 2 : w;
    }
  }
  // Einzelhäuser verstreut am Hang (Bauernhäuser zwischen Oliven)
  for (let k = 0; k < 26; k++) {
    const x = -150 + rnd(k, 3) * 300, z = coastZ(x) - 30 - rnd(k, 5) * 110, kk = MAP.K[Math.floor(z + HALF) * N + Math.floor(x + HALF)];
    if (!(kk === T.OLIVE || kk === T.TERR || kk === T.LEMON) || !isFree(x, z) || PLOTS.riviera.some((p) => inR(x, z, p.r, 6)) || inR(x, z, YARD.riviera, 10)) continue;
    b.at(x, heightAt(x, z + 3), z, 0, VOXU); M.rivHouse(b, 32, 36, 2 + (k % 2), M.RIV_COLORS[(k * 3) % M.RIV_COLORS.length], 200 + k, { tile: true }); block(x - 4, z - 5, x + 4, z + 5);
  }
  // Mole mit Leuchtturm
  const mx = -36, mz0 = coastZ(-36);
  for (let t = 0; t <= 1.001; t += 0.04) {
    const x = mx - t * 26 + Math.sin(t * 3) * 2, z = mz0 + 4 + t * 20;
    b.at(x, -2.5, z, -0.9, VOXU); b.box(0, 0, 0, 18, 13, 20, 0xb0a690); b.box(0, 13, 0, 18, 0.6, 14, 0xc8bca6);
    if (t > 0.98) { b.at(x, 0.9, z, 0, VOXU); M.lighthouse(b); lights.push(new THREE.Vector3(x, 10.5, z)); }
  }
  // Boote vor Anker in der Bucht, Yachten weiter draußen
  for (let k = 0; k < 9; k++) { const x = -78 + (k % 5) * 6, z = coastZ(-60) + 8 + Math.floor(k / 5) * 7; b.at(x, -0.1, z, 0.3 + k * 0.5, VOXU); M.gozzo(b, k + 20); }
  for (let k = 0; k < 4; k++) { const x = -120 + k * 70, z = 96 + rnd(k, 1) * 20; b.at(x, -0.3, z, k * 1.3, VOXU); M.yacht(b, k); }
  // Bahnhof hinter dem Dorf
  const sx = -60, sz = MAP.W.rail.z(sx) - 4.5;
  b.at(sx, MAP.W.rail.y, sz, 0, VOXU); b.box(0, 0, 0, 80, 1.6, 8, 0xc8bca6); b.box(-20, 1.6, -2, 30, 12, 6, 0xe0b864); b.box(-20, 13.6, -2, 32, 1, 8, 0x5c5e66);
  for (let x = -32; x < -8; x += 5) b.box(x, 5, 1.05, 2.4, 4, 0.3, 0xffe2b0, 'w');
}

// ---------- Provence: Bergdorf auf dem Hügel und Hafenort an der Sandbucht ----------
function buildProvenceVillages(b, block, isFree, lights) {
  // Bergdorf: Häuser im Ring um die Kuppe, Kirche oben
  const hx = -112, hz = -6, top = heightAt(hx, hz);
  b.at(hx, top, hz, 0, VOXU); M.provChurch(b); block(hx - 7, hz - 12, hx + 7, hz + 6);
  let seed = 400;
  for (let ring = 1; ring < 5; ring++) {
    const rad = 10 + ring * 9, n = Math.floor(rad * 0.75);
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2 + ring * 0.4, x = hx + Math.cos(a) * rad, z = hz + Math.sin(a) * rad * 0.9;
      if (!isFree(x, z) || rnd(k, ring) < 0.12) continue;
      const h = heightAt(x, z), w = 26 + Math.floor(rnd(x, z) * 10), d = 28;
      b.at(x, h, z, -a + Math.PI / 2, VOXU); M.provHouse(b, w, d, 2 + Math.floor(rnd(z, x) * 2), M.PROV_STONE[Math.abs(Math.floor(seed)) % 6], seed, { lavender: rnd(seed, 2) > 0.7 });
      block(x - 4, z - 4, x + 4, z + 4); seed++;
    }
  }
  // Hafenort: Promenade mit Palmen, pastellige Häuser, Yachten
  const bx = 112, cz = coastZ(112);
  for (let k = 0; k < 16; k++) {
    const x = 70 + k * 6.2, z = coastZ(x) - 14 - (k % 2) * 3; if (!isFree(x, z)) continue;
    b.at(x, Math.max(1, heightAt(x, z + 4)), z, 0, VOXU);
    M.rivHouse(b, 22, 32, 3 + (k % 3), [0xf2d8b8, 0xe8c8a8, 0xf0e0c8, 0xe8b898, 0xf4e8d0, 0xd8b890][k % 6], 600 + k, { shop: true, tile: true }); block(x - 3, z - 5, x + 3, z + 4);
  }
  for (let k = 0; k < 12; k++) { const x = 72 + k * 7, z = coastZ(x) - 5; b.at(x, Math.max(0.8, heightAt(x, z)), z, 0, VOXU); b.box(0, 0, 0, 1.4, 22, 1.4, 0x8a7458); for (let a = 0; a < 6; a++) b.box(Math.cos(a) * 3, 22, Math.sin(a) * 3, 6, 0.8, 1.6, 0x4f8a3a, 'm', { yaw: a, tilt: 0.3 }); }
  for (let k = 0; k < 8; k++) { const x = bx - 22 + (k % 4) * 11, z = cz + 10 + Math.floor(k / 4) * 12; b.at(x, -0.3, z, 0.2, VOXU); M.yacht(b, k); }
  for (let t = 0; t <= 1.001; t += 0.05) { const x = bx + 26 + t * 10, z = cz + t * 26; b.at(x, -2.5, z, 0.3, VOXU); b.box(0, 0, 0, 16, 13, 18, 0xb85a3a); b.box(0, 13, 0, 16, 0.6, 12, 0xc8a890); if (t > 0.98) { b.at(x, 0.9, z, 0, VOXU); M.lighthouse(b); lights.push(new THREE.Vector3(x, 10.5, z)); } }
  // Einzelne Höfe (Mas) und Zypressen auf dem Land
  for (let k = 0; k < 18; k++) {
    const x = -140 + rnd(k, 7) * 280, z = -84 + rnd(k, 9) * 150; const kk = MAP.K[Math.floor(z + HALF) * N + Math.floor(x + HALF)];
    if (!(kk === T.OLIVE || kk === T.TERR || kk === T.GARRIGUE) || !isFree(x, z) || PLOTS.lavandes.some((p) => inR(x, z, p.r, 6)) || inR(x, z, YARD.lavandes, 10) || coastZ(x) - z < 24) continue;
    const h = heightAt(x, z); b.at(x, h, z, 0, VOXU); M.provHouse(b, 44, 26, 2, M.PROV_STONE[k % 6], 700 + k);
    b.at(x - 6, h, z + 6, 0, VOXU); M.cypress(b, 34, k); b.at(x + 6, h, z + 6, 0, VOXU); M.cypress(b, 30, k + 1); block(x - 7, z - 5, x + 7, z + 7);
  }
}
