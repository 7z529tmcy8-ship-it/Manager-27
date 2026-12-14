// Die Plantage des Spielers: wird bei jedem Ausbau neu gebaut. Pflanzen sind Instanzen und wachsen live.

import * as THREE from '../../vendor/three.module.min.js';
import { VB, disposeGroup } from './voxel.js';
import * as M from './models.js';
import { FIELD_RECTS, FARM, C } from './map.js';
import { FIELD_SLOTS, strainOf } from '../sim/data.js';

const Y = 2.0;            // Höhe des Hofs (eingeebnet)
// Gebäudeplätze im Hof (Mitte x, z)
export const SPOTS = {
  haus: { x: -46, z: -36 }, lager: { x: -48, z: -10 }, trockner: { x: -47, z: 14 }, werkstatt: { x: -38, z: 28 },
  unterkunft: { x: -38, z: -50 }, bewaesserung: { x: -60, z: -50 },
};

export function createFarm(mats, root) {
  const group = new THREE.Group(); root.add(group);
  let built = null, sig = '';
  const pickables = [];

  // Pflanzen-Instanzen: eine Geometrie, Höhe per Skalierung
  const pb = new VB(); pb.at(0, 0, 0, 0, 1);
  // Graustufen – die Farbe kommt pro Sorte als Instanzfarbe dazu
  pb.box(0, 0, 0, 0.18, 0.5, 0.18, 0x9a9a8a);
  pb.box(0, 0.25, 0, 0.9, 0.35, 0.9, 0xb8b8b8); pb.box(0, 0.55, 0, 0.7, 0.35, 0.7, 0xd8d8d8); pb.box(0, 0.85, 0, 0.45, 0.35, 0.45, 0xf0f0f0);
  pb.box(0, 1.15, 0, 0.22, 0.25, 0.22, 0xffffff);
  const plantGeo = pb.geometry();
  const plantMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const perRow = [], plantsPerField = [];
  for (const r of FIELD_RECTS) {
    const pts = [];
    for (let z = r.z - r.d / 2 + 1.2; z < r.z + r.d / 2 - 0.6; z += 1.5) for (let x = r.x - r.w / 2 + 1; x < r.x + r.w / 2 - 0.5; x += 1.1) pts.push([x + ((z * 7) % 1) * 0.2, z]);
    plantsPerField.push(pts); perRow.push(pts.length);
  }
  const total = perRow.reduce((a, b) => a + b, 0);
  const plants = new THREE.InstancedMesh(plantGeo, plantMat, total);
  plants.castShadow = true; plants.receiveShadow = true;
  plants.frustumCulled = false;
  group.add(plants);
  const tmp = new THREE.Object3D(), tint = new THREE.Color();

  const colored = [];
  function updatePlants(s, time = 0) {
    let k = 0;
    for (let f = 0; f < FIELD_SLOTS; f++) {
      const owned = f < s.fields.length, st = owned ? s.fields[f].stage : 0;
      const look = strainOf(owned ? s.fields[f].strain : 'beldia');
      const recolor = colored[f] !== look.id;
      colored[f] = look.id;
      const pts = plantsPerField[f];
      for (let i = 0; i < pts.length; i++, k++) {
        const v = ((i * 2654435761) >>> 0) % 1000 / 1000;
        const g = owned ? 0.12 + Math.min(1, st * 1.05) * (1.15 + v * 0.45) : 0;
        const w = (0.55 + g * 0.55) * look.w;
        tmp.position.set(pts[i][0], Y, pts[i][1]);
        tmp.rotation.set(0, v * 6, Math.sin(time * 1.4 + pts[i][0] * 0.4) * 0.04 * g);
        tmp.scale.set(owned ? w : 0.001, owned ? g * look.h : 0.001, owned ? w : 0.001);
        tmp.updateMatrix(); plants.setMatrixAt(k, tmp.matrix);
        if (recolor) { const j = 0.9 + v * 0.2; tint.setRGB(look.tint[0] * j, look.tint[1] * j, look.tint[2] * j).convertSRGBToLinear(); plants.setColorAt(k, tint); }
      }
    }
    plants.instanceMatrix.needsUpdate = true;
    if (plants.instanceColor) plants.instanceColor.needsUpdate = true;
  }

  function pickGroup(b, pick) { const g = b.build(mats); g.userData.pick = pick; g.traverse((o) => { o.userData.pick = pick; }); built.add(g); pickables.push(g); return g; }

  function rebuild(s) {
    const key = JSON.stringify([s.fields.length, s.upgrades, s.company]);
    if (key === sig) return false;
    sig = key;
    if (built) disposeGroup(built);
    pickables.length = 0;
    built = new THREE.Group(); group.add(built);
    const u = s.upgrades;
    const st = new VB();

    // Felder: Beete + Bewässerungsrinnen / freie Parzelle mit Schild
    FIELD_RECTS.forEach((r, i) => {
      const b = new VB();
      if (i < s.fields.length) {
        for (let z = r.z - r.d / 2 + 1.2; z < r.z + r.d / 2 - 0.6; z += 1.5) b.boxM(r.x, Y, z, r.w - 1, 0.18, 1.0, 0x6a4428);
        // Holzpfosten an den Ecken
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.boxM(r.x + dx * (r.w / 2), Y, r.z + dz * (r.d / 2), 0.25, 1.1, 0.25, 0x7a5a3a);
        if (u.bewaesserung > 0) { b.boxM(r.x, Y + 0.05, r.z - r.d / 2 + 0.2, r.w, 0.25, 0.25, 0x5a5a5a, 'c'); for (let x = r.x - r.w / 2 + 2; x < r.x + r.w / 2; x += 4) b.boxM(x, Y, r.z - r.d / 2 + 0.2, 0.2, 0.5, 0.2, 0x3a6ab0); }
        pickGroup(b, { kind: 'field', idx: i });
      } else if (i === s.fields.length && i < FIELD_SLOTS) {
        for (let z = r.z - r.d / 2 + 1; z < r.z + r.d / 2; z += 3) b.boxM(r.x, Y, z, r.w - 2, 0.12, 0.5, 0x7a5032);
        b.at(r.x + r.w / 2 - 2, Y, r.z + r.d / 2 - 1, 0.2); M.forSaleSign(b);
        pickGroup(b, { kind: 'buyfield', idx: i });
      }
    });

    // Wohnhaus (immer)
    { const b = new VB(), p = SPOTS.haus, A = u.anwesen ?? 0;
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
    {
      const b = new VB(), p = SPOTS.lager, L = u.lager;
      const w = [24, 32, 40, 48][L], d = [20, 26, 32, 40][L], h = [12, 14, 16, 20][L];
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
    {
      const b = new VB(), p = SPOTS.trockner, L = u.trockner;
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
    {
      const b = new VB(), p = SPOTS.werkstatt, L = u.werkstatt;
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
    {
      const b = new VB(), p = SPOTS.unterkunft, L = u.unterkunft;
      b.at(p.x, Y, p.z, 0);
      if (L === 0) { b.box(0, 0, 0, 18, 0.4, 12, 0xbd9a62); b.box(-4, 0, 0, 7, 6, 8, 0xe8dcc0); b.box(-4, 6, 0, 0.4, 2, 0.4, 0x7a5a3a); b.box(5, 0, 0, 7, 6, 8, 0xd8c070); }
      else { M.adobeHouse(b, L === 1 ? 28 : 40, 18, L, 0xd8c59a, 66); b.box(0, 0, 12, 10, 0.4, 6, 0xc8ad7a); b.box(0, 0, 13, 8, 3, 2, 0x8a6440); }
      pickGroup(b, { kind: 'building', id: 'unterkunft' });
    }
    // Wasserturm (Bewässerung)
    {
      const b = new VB(), p = SPOTS.bewaesserung, L = u.bewaesserung;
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
    // Sicherung: Mauer, Tor, Wachtürme
    {
      const b = new VB(), L = u.sicherung;
      const { x0, z0, x1, z1, gate } = FARM;
      if (L === 0) {
        for (let x = x0; x <= x1; x += 4) { b.boxM(x, Y, z0, 0.25, 1.3, 0.25, 0x7a5a3a); b.boxM(x, Y, z1, 0.25, 1.3, 0.25, 0x7a5a3a); }
        for (let z = z0; z <= z1; z += 4) { b.boxM(x0, Y, z, 0.25, 1.3, 0.25, 0x7a5a3a); if (Math.abs(z - gate.z) > 5) b.boxM(x1, Y, z, 0.25, 1.3, 0.25, 0x7a5a3a); }
        b.boxM((x0 + x1) / 2, Y + 1, z0, x1 - x0, 0.08, 0.08, 0x5a4a34); b.boxM((x0 + x1) / 2, Y + 1, z1, x1 - x0, 0.08, 0.08, 0x5a4a34); b.boxM(x0, Y + 1, (z0 + z1) / 2, 0.08, 0.08, z1 - z0, 0x5a4a34);
      } else {
        const hh = L === 1 ? 2.2 : 3, col = 0xc2a06a;
        b.boxM((x0 + x1) / 2, Y, z0, x1 - x0, hh, 0.6, col); b.boxM((x0 + x1) / 2, Y, z1, x1 - x0, hh, 0.6, col);
        b.boxM(x0, Y, (z0 + z1) / 2, 0.6, hh, z1 - z0, col);
        b.boxM(x1, Y, (z0 + gate.z - 5) / 2, 0.6, hh, gate.z - 5 - z0, col); b.boxM(x1, Y, (gate.z + 5 + z1) / 2, 0.6, hh, z1 - gate.z - 5, col);
        b.boxM(x1, Y, gate.z - 5.4, 1.2, hh + 1.2, 1.2, 0xd4bd90); b.boxM(x1, Y, gate.z + 5.4, 1.2, hh + 1.2, 1.2, 0xd4bd90);
        b.boxM(x1 + 0.3, Y, gate.z - 2.5, 0.3, hh - 0.2, 4.6, 0x6a4a2e); b.boxM(x1 + 0.3, Y, gate.z + 2.5, 0.3, hh - 0.2, 4.6, 0x6a4a2e);
        if (L === 2) for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {
          for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.boxM(x + dx, Y, z + dz, 0.3, 7, 0.3, 0x7a5a3a);
          b.boxM(x, Y + 7, z, 3, 0.3, 3, 0x8a6440); b.boxM(x, Y + 7.3, z, 3, 1, 0.2, 0x8a6440); b.boxM(x, Y + 8.6, z, 3.4, 0.3, 3.4, 0x7a5a3a);
          b.boxM(x, Y + 8.2, z + 1.5, 0.3, 0.3, 0.3, 0xfff0b0, 'e');
        }
      }
      pickGroup(b, { kind: 'building', id: 'sicherung' });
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
    // Hofplatz, Wege, Kleinkram
    st.boxM(-46, Y, 4, 6, 0.06, 72, 0xb08a5a);
    st.boxM(-38, Y, -4, 16, 0.06, 5, 0xb08a5a);
    for (let i = 0; i < 6; i++) { st.at(-56 + (i % 3) * 2.5, Y, 2 + Math.floor(i / 3) * 2.5, i); st.box(0, 0, 0, 5, 3, 5, 0x9a7a58); }
    st.at(-34, Y, -20, 0); M.palm(st, 22, 3); st.at(-34, Y, 8, 0); M.palm(st, 26, 9);
    built.add(st.build(mats));
    return true;
  }

  return { group, rebuild, updatePlants, pickables, plants };
}
