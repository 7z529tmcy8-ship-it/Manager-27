// Welt 8 San Delgado: Seilbahn über der Stadt und Stadtleben – Autos, Busse, Roller und Pick-ups auf dem Raster,
// Ampeln im Zentrum, Fußgänger auf den Gehwegen, Hunde und Katzen, Fußball im Hof, Verkehr auf der Autobahn,
// Flugzeuge am Himmel. Alles mit InstancedMesh: wenige Zeichenaufrufe, nur Matrizen werden pro Bild neu gesetzt.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { CITY, cityCell, district, isCity, waterAt, inFarm, inParcel, onHighway, highwayY, heightAt, HALF } from './map.js';

const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const geo = (fn) => { const b = new VB(); b.at(0, 0, 0, 0, 1); fn(b); return b.geometry(); };
const PAINT = [0xc0392b, 0xe8e4da, 0x2f5fa8, 0xe3bd63, 0x3a8a5a, 0x1a1a1a, 0xd68b80, 0x58a99e, 0x8a8a8a];

/** Seilbahn: Tal (Zentrum) → Mitte (Hangviertel) → Berg (Aussichtspunkt über der Autobahn) */
export const CABLE = [{ x: 73.5, z: 5.5, h: 14 }, { x: 73.5, z: -90.5, h: 14 }, { x: 105.5, z: -228, h: 5 }];

export function createCityLife(mats, scene, world) {
  const group = new THREE.Group(); group.name = 'stadtleben'; scene.add(group);
  const ground = (x, z) => world.ground(x, z);
  const { S, ox, oz } = CITY;
  const tmp = new THREE.Object3D(), col = new THREE.Color();
  const mkInst = (g, n, mat = mats.m, shadow = true) => { const m = new THREE.InstancedMesh(g, mat, n); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; group.add(m); return m; };

  // ---------- Seilbahn ----------
  const st = CABLE.map((c) => ({ ...c, y: ground(c.x, c.z) + c.h }));
  { const b = new VB();
    for (const [i, s] of st.entries()) {   // Stationen: Plattform auf Stützen, Dach, Geländer, Lampen
      const g = ground(s.x, s.z);
      for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) b.boxM(s.x + dx, g, s.z + dz, 0.6, s.y - g, 0.6, 0x99978c);
      b.boxM(s.x, s.y - 0.5, s.z, 8, 0.5, 8, 0xd8d0bc); b.boxM(s.x, s.y + 3.6, s.z, 9, 0.4, 9, i === 2 ? 0xc46b45 : 0xe3bd63);
      for (const [dx, dz] of [[-3.8, -3.8], [3.8, -3.8], [-3.8, 3.8], [3.8, 3.8]]) b.boxM(s.x + dx, s.y, s.z + dz, 0.3, 3.6, 0.3, 0x5a5a5e, 'c');
      b.boxM(s.x, s.y + 2.6, s.z, 3, 1, 3, 0x5a5a5e, 'c'); b.boxM(s.x, s.y + 3.1, s.z, 2, 0.2, 2, 0x2a2a2a);
      for (const sx of [-1, 1]) b.boxM(s.x + sx * 3.9, s.y, s.z, 0.06, 1, 7.8, 0x2a2a2a);
      if (g + 1 < s.y - 0.5) { for (let k = 0; k < Math.ceil((s.y - g) / 0.4); k++) b.boxM(s.x + 4.6, g + k * 0.4, s.z - 3.6 + k * 0.32, 1.2, 0.4, 0.34, 0x99978c); }
      b.boxM(s.x - 3.6, s.y + 3.2, s.z - 3.6, 0.3, 0.3, 0.3, 0xfff0b0, 'e'); b.boxM(s.x + 3.6, s.y + 3.2, s.z + 3.6, 0.3, 0.3, 0.3, 0xfff0b0, 'e');
      if (i === 2) { b.boxM(s.x, g, s.z + 7, 10, 0.4, 5, 0xd8c8a8); for (const dx of [-4, 0, 4]) b.boxM(s.x + dx, g + 0.4, s.z + 9.3, 1, 1, 0.12, 0x5a5a5e, 'c'); b.boxM(s.x - 4, g + 0.4, s.z + 7, 0.3, 1.6, 0.3, 0x2a2a2a); b.boxM(s.x - 4, g + 2, s.z + 7, 0.5, 0.35, 0.9, 0x2a2a2a, 'm', { tilt: 0.3 }); }
    }
    // Stützen alle ~40 m, Seile als dünne Balken
    for (let i = 0; i < st.length - 1; i++) {
      const a = st[i], c = st[i + 1], L = Math.hypot(c.x - a.x, c.z - a.z), n = Math.max(1, Math.round(L / 40));
      for (let k = 1; k < n; k++) { const t = k / n, x = a.x + (c.x - a.x) * t, z = a.z + (c.z - a.z) * t, y = cableY(a, c, t) + 0.6, g = ground(x, z); b.boxM(x, g, z, 1, y - g, 1, 0x8a8e92, 'c'); b.boxM(x, y, z, 4.4, 0.4, 0.6, 0x6a6e72, 'c'); b.boxM(x, y + 0.4, z, 0.3, 0.3, 0.3, 0xff3a2a, 'e'); }
      for (const off of [-1.6, 1.6]) for (let k = 0; k < 24; k++) {
        const t0 = k / 24, t1 = (k + 1) / 24, nx = -(c.z - a.z) / L, nz = (c.x - a.x) / L;
        const x0 = a.x + (c.x - a.x) * t0 + nx * off, z0 = a.z + (c.z - a.z) * t0 + nz * off, x1 = a.x + (c.x - a.x) * t1 + nx * off, z1 = a.z + (c.z - a.z) * t1 + nz * off;
        const y0 = cableY(a, c, t0) + 3, y1 = cableY(a, c, t1) + 3, len = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
        b.at((x0 + x1) / 2, (y0 + y1) / 2 - 0.03, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0), 1); b.box(0, 0, 0, 0.06, 0.06, len, 0x2a2a2a, 'm', { tilt: -Math.atan2(y1 - y0, Math.hypot(x1 - x0, z1 - z0)) });
      }
    }
    b.at(0, 0, 0, 0, 1); group.add(b.build(mats));
  }
  function cableY(a, c, t) { return a.y + (c.y - a.y) * t - Math.sin(t * Math.PI) * 2.5; }
  // Gondeln: auf dem Rundweg hoch (rechtes Seil) und runter (linkes Seil)
  const GN = 14, gondGeo = geo((b) => {
    b.box(0, -2.6, 0, 1.7, 1.6, 2.2, 0xffffff); b.box(0, -1.0, 0, 1.8, 0.15, 2.3, 0xffffff); b.box(0, -2.0, 1.11, 1.4, 0.8, 0.04, 0x2a3440); b.box(0, -2.0, -1.11, 1.4, 0.8, 0.04, 0x2a3440);
    b.box(0.86, -2.0, 0, 0.04, 0.8, 1.8, 0x2a3440); b.box(-0.86, -2.0, 0, 0.04, 0.8, 1.8, 0x2a3440);
    for (const z of [-0.5, 0.5]) { b.box(0.3, -2.25, z, 0.35, 0.5, 0.35, 0x3a3a3a); b.box(0.3, -1.85, z, 0.28, 0.28, 0.28, 0xe8c8a0); }
    b.box(0, -0.85, 0, 0.12, 0.9, 0.12, 0x5a5a5e); b.box(0, -0.05, 0, 0.5, 0.3, 0.8, 0x3a3a3a);
  });
  const gond = mkInst(gondGeo, GN, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), true);
  const GCOL = [0xc0392b, 0xe3bd63, 0x58a99e, 0x6595b6, 0xd68b80, 0x3a8a5a, 0xf28c3a];
  for (let i = 0; i < GN; i++) gond.setColorAt(i, col.setHex(GCOL[i % GCOL.length]));
  const segLen = []; let total = 0; for (let i = 0; i < st.length - 1; i++) { const L = Math.hypot(st[i + 1].x - st[i].x, st[i + 1].z - st[i].z); segLen.push(L); total += L; }
  function cablePos(u) {   // u ∈ [0, 2): 0..1 hinauf, 1..2 hinunter
    const up = u < 1, f = up ? u : 2 - u; let d = f * total, i = 0;
    while (i < segLen.length - 1 && d > segLen[i]) { d -= segLen[i]; i++; }
    const a = st[i], c = st[i + 1], t = Math.min(1, d / segLen[i]), L = segLen[i], nx = -(c.z - a.z) / L, nz = (c.x - a.x) / L, off = up ? 1.6 : -1.6;
    return { x: a.x + (c.x - a.x) * t + nx * off, y: cableY(a, c, t) + 3, z: a.z + (c.z - a.z) * t + nz * off, yaw: Math.atan2(c.x - a.x, c.z - a.z) };
  }

  // ---------- Straßennetz (Raster) ----------
  const okStreet = (x, z) => isCity(x, z) && !waterAt(x, z) && !inFarm(x, z, 2) && !inParcel(x, z, 2) && !onHighway(x, z) && cityCell(x, z).street;
  const lineX = (i) => i * S + ox + 3.5, lineZ = (j) => j * S + oz + 3.5;     // Mittellinien der Straßen (Hangviertel: schmaler, reicht trotzdem)
  const segOk = (x0, z0, x1, z1) => { for (let k = 0; k <= 6; k++) { const t = k / 6; if (!okStreet(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t)) return false; } return true; };
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const nodes = [];
  for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const x = lineX(i), z = lineZ(j); if (okStreet(x, z)) nodes.push([i, j]); }
  const exits = (i, j) => DIRS.filter(([di, dj]) => segOk(lineX(i), lineZ(j), lineX(i + di), lineZ(j + dj)));
  const exitCache = new Map(); const ex = (i, j) => { const k = i * 100 + j; if (!exitCache.has(k)) exitCache.set(k, exits(i, j)); return exitCache.get(k); };
  const live = nodes.filter(([i, j]) => ex(i, j).length);
  const zentrumNode = (i, j) => district(lineX(i), lineZ(j)) === 'zentrum';

  // Fahrzeug-Modelle
  const carGeo = geo((b) => { b.box(0, 0.25, 0, 1.7, 0.75, 3.8, 0xffffff); b.box(0, 1, -0.2, 1.5, 0.65, 2, 0xffffff); b.box(0, 1.05, 0.85, 1.4, 0.5, 0.05, 0x2a3440); b.box(0, 1.05, -1.25, 1.4, 0.5, 0.05, 0x2a3440); for (const [x, z] of [[-0.8, 1.2], [0.8, 1.2], [-0.8, -1.2], [0.8, -1.2]]) b.box(x, 0, z, 0.25, 0.55, 0.6, 0x1a1a1a); b.box(0, 0.55, 1.91, 1.3, 0.15, 0.04, 0xfff0b0); });
  const pickGeo = geo((b) => { b.box(0, 0.3, 0, 1.8, 0.8, 4.4, 0xffffff); b.box(0, 1.1, 0.8, 1.7, 0.75, 1.6, 0xffffff); b.box(0, 1.2, 1.62, 1.5, 0.5, 0.05, 0x2a3440); b.box(0, 1.1, -1.1, 1.8, 0.3, 2, 0x8a6a44); for (const [x, z] of [[-0.85, 1.4], [0.85, 1.4], [-0.85, -1.4], [0.85, -1.4]]) b.box(x, 0, z, 0.3, 0.65, 0.7, 0x1a1a1a); });
  const busGeo = geo((b) => { b.box(0, 0.4, 0, 2.4, 2.5, 9, 0xffffff); b.box(0, 1.5, 0, 2.46, 0.9, 8.4, 0x2a3440); b.box(0, 2.9, 0, 2.3, 0.2, 8.6, 0xf2f2ee); b.box(0, 1.4, 4.52, 2.1, 1.1, 0.05, 0x2a3440); for (const [x, z] of [[-1.15, 3], [1.15, 3], [-1.15, -3], [1.15, -3]]) b.box(x, 0, z, 0.3, 0.8, 0.9, 0x1a1a1a); b.box(0, 2.5, 4.53, 1.6, 0.3, 0.05, 0xffd84a); });
  const scootGeo = geo((b) => { b.box(0, 0, 0.6, 0.15, 0.5, 0.5, 0x1a1a1a); b.box(0, 0, -0.6, 0.15, 0.5, 0.5, 0x1a1a1a); b.box(0, 0.35, 0, 0.5, 0.35, 1.3, 0xffffff); b.box(0, 0.7, 0.55, 0.12, 0.7, 0.12, 0x3a3a3a); b.box(0, 1.35, 0.55, 0.7, 0.08, 0.08, 0x3a3a3a); b.box(0, 0.75, -0.2, 0.45, 0.7, 0.4, 0x3a5a8a); b.box(0, 1.5, -0.2, 0.32, 0.32, 0.32, 0x2a2a2a); });
  const TYPES = [{ geo: carGeo, n: 30, speed: 9 }, { geo: pickGeo, n: 14, speed: 8 }, { geo: busGeo, n: 5, speed: 6.5, bus: true }, { geo: scootGeo, n: 12, speed: 10 }];
  const vehicles = [];
  const carMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.15 });
  for (const T of TYPES) {
    T.mesh = mkInst(T.geo, T.n, carMat, true);
    for (let k = 0; k < T.n; k++) {
      const [i, j] = live[Math.floor(hash(k, T.n + vehicles.length) * live.length)] ?? [0, 0];
      const e = ex(i, j); const [di, dj] = e[Math.floor(hash(k, 3) * e.length)] ?? [1, 0];
      vehicles.push({ T, k, i, j, di, dj, t: hash(k, 9), wait: 0 });
      T.mesh.setColorAt(k, col.setHex(T.bus ? [0x2f8a5a, 0xe3bd63, 0x2f5fa8][k % 3] : T.geo === scootGeo ? PAINT[(k * 3) % PAINT.length] : PAINT[Math.floor(hash(k, T.n) * PAINT.length)]));
    }
  }
  // Ampeln im Zentrum: Lichtköpfe, die zwischen Rot und Grün wechseln
  const lights = live.filter(([i, j]) => zentrumNode(i, j) && ex(i, j).length >= 3);
  const lampGeo = geo((b) => { b.box(0, 0, 0, 0.2, 3.3, 0.2, 0x3a3a3a); b.box(0, 2.6, 0, 0.42, 0.9, 0.3, 0x1a1a1a); });
  const lampHead = geo((b) => { b.box(0, 0, 0, 0.26, 0.26, 0.06, 0xffffff); });
  const poles = mkInst(lampGeo, lights.length * 2 || 1), heads = mkInst(lampHead, lights.length * 2 || 1, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), false);
  lights.forEach(([i, j], q) => [[1, 1], [-1, -1]].forEach(([sx, sz], h) => {
    const x = lineX(i) + sx * 4.2, z = lineZ(j) + sz * 4.2, y = ground(x, z);
    tmp.position.set(x, y, z); tmp.rotation.set(0, h ? Math.PI : 0, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); poles.setMatrixAt(q * 2 + h, tmp.matrix);
    tmp.position.set(x, y + 3.05, z + (h ? -0.18 : 0.18)); tmp.updateMatrix(); heads.setMatrixAt(q * 2 + h, tmp.matrix);
  }));
  const lightSet = new Set(lights.map(([i, j]) => i * 100 + j));

  // ---------- Fußgänger, Hunde, Katzen ----------
  const pedGeo = geo((b) => { b.box(0, 0, 0, 0.42, 0.85, 0.3, 0x2a2a3a); b.box(0, 0.85, 0, 0.5, 0.7, 0.34, 0xffffff); b.box(0, 1.55, 0, 0.32, 0.32, 0.32, 0xd8a878); b.box(0, 1.85, 0, 0.34, 0.1, 0.34, 0x2a1a10); });
  const dogGeo = geo((b) => { b.box(0, 0.3, 0, 0.36, 0.34, 0.9, 0xffffff); b.box(0, 0.55, 0.5, 0.3, 0.3, 0.34, 0xffffff); b.box(0, 0.5, 0.72, 0.16, 0.14, 0.14, 0x2a2a2a); for (const [x, z] of [[-0.12, 0.3], [0.12, 0.3], [-0.12, -0.3], [0.12, -0.3]]) b.box(x, 0, z, 0.1, 0.3, 0.1, 0xffffff); b.box(0, 0.55, -0.5, 0.08, 0.08, 0.35, 0xffffff, 'm', { tilt: -0.6 }); });
  const PN = 80, AN = 12;
  const peds = mkInst(pedGeo, PN), animals = mkInst(dogGeo, AN);
  const walkers = [];
  for (let k = 0; k < PN + AN; k++) {
    const [i, j] = live[Math.floor(hash(k, 77) * live.length)] ?? [0, 0]; const e = ex(i, j); const [di, dj] = e[Math.floor(hash(k, 5) * e.length)] ?? [1, 0];
    const animal = k >= PN; walkers.push({ i, j, di, dj, t: hash(k, 11), side: hash(k, 12) < 0.5 ? 1 : -1, animal, idx: animal ? k - PN : k, speed: animal ? 1.6 + hash(k, 2) : 1.1 + hash(k, 2) * 0.5 });
    if (animal) animals.setColorAt(k - PN, col.setHex([0xb8864a, 0x3a3a3a, 0xe8e0d0, 0x8a6a44, 0xd8a060][k % 5]));
    else peds.setColorAt(k, col.setHex([0xc0392b, 0x2f5fa8, 0xe3bd63, 0x3a8a5a, 0xf2f2ee, 0xd68b80, 0x58a99e, 0x9a6ad8][k % 8]));
  }

  // ---------- Fußball in den Höfen ----------
  const fields = (world.city?.plazaSpots ?? []).filter((p) => p.kind === 'fussball').slice(0, 6);
  const FP = fields.length * 6;
  const kids = mkInst(pedGeo, Math.max(1, FP)), ballGeo = geo((b) => b.box(0, 0, 0, 0.3, 0.3, 0.3, 0xffffff)), balls = mkInst(ballGeo, Math.max(1, fields.length));
  for (let k = 0; k < FP; k++) kids.setColorAt(k, col.setHex(k % 6 < 3 ? 0xc0392b : 0x2f5fa8));
  if (!FP) { kids.count = 0; balls.count = 0; }

  // ---------- Autobahn ----------
  const HW = 18, hwCars = mkInst(carGeo, HW, carMat), trucks = mkInst(busGeo, 4, carMat);
  for (let k = 0; k < HW; k++) hwCars.setColorAt(k, col.setHex(PAINT[(k * 5) % PAINT.length]));
  for (let k = 0; k < 4; k++) trucks.setColorAt(k, col.setHex([0xe8e4da, 0xd8a040, 0xc0392b, 0x2f5fa8][k]));

  // ---------- Flugzeug ----------
  const planeGeo = geo((b) => { b.box(0, 0, 0, 3, 3, 26, 0xf2f2ee); b.box(0, 0, 13.5, 2.4, 2.4, 1.5, 0xf2f2ee); b.box(0, 0.5, 0, 30, 0.4, 5, 0xe8e8e8); b.box(0, 0.5, -11.5, 11, 0.3, 3, 0xe8e8e8); b.box(0, 2.5, -11.5, 0.4, 5, 3, 0x2f5fa8); b.box(0, 0.6, 0, 3.05, 0.6, 24, 0x2f5fa8); for (const x of [-7, 7]) b.box(x, -0.9, 1, 1.4, 1.4, 4, 0xd8d8d8); });
  const plane = new THREE.Mesh(planeGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })); plane.castShadow = false; group.add(plane);

  // ---------- Klimageräte an den Hausfronten: Gehäuse fest, Ventilator dreht ----------
  const AC = (world.city?.acSpots ?? []).slice(0, 600), ACN = Math.max(1, AC.length);
  const acGeo = geo((b) => { b.box(0, 0, 0, 0.9, 0.6, 0.5, 0xe8e6de); b.box(0.15, 0.06, 0.251, 0.5, 0.48, 0.02, 0x3a3a3a); b.box(-0.3, 0.1, 0.251, 0.16, 0.4, 0.02, 0xb8b6ae); for (const sx of [-0.35, 0.35]) b.box(sx, -0.12, -0.05, 0.06, 0.12, 0.45, 0x8a8a8a); b.box(-0.2, -0.3, 0.1, 0.04, 0.3, 0.04, 0x5a5a5a); });
  const bladeGeo = geo((b) => { for (let k = 0; k < 3; k++) { const a = k * 2.094; b.box(Math.sin(a) * 0.1, -0.04 + Math.cos(a) * 0.1, 0, 0.08, 0.2, 0.02, 0x9a9a9a, 'm', {}); } b.box(0, -0.035, 0.01, 0.07, 0.07, 0.03, 0x2a2a2a); });
  const acs = mkInst(acGeo, ACN), blades = mkInst(bladeGeo, ACN, mats.m, false);
  AC.forEach((a, k) => { tmp.position.set(a.x, a.y, a.z); tmp.rotation.set(0, a.yaw, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); acs.setMatrixAt(k, tmp.matrix); a.fx = a.x + Math.cos(a.yaw) * 0.15 + Math.sin(a.yaw) * 0.27; a.fz = a.z - Math.sin(a.yaw) * 0.15 + Math.cos(a.yaw) * 0.27; a.sp = 7 + hash(k, 41) * 6; });
  if (!AC.length) { tmp.scale.setScalar(0); tmp.updateMatrix(); acs.setMatrixAt(0, tmp.matrix); blades.setMatrixAt(0, tmp.matrix); }

  // ---------- Straßenverkäufer mit Karren und Sonnenschirm ----------
  const cartGeo = geo((b) => {
    b.box(0, 0.35, 0, 1.0, 0.75, 1.5, 0xe8e4da); b.box(0, 1.1, 0.1, 0.9, 0.45, 1.1, 0xbfe6f0, 'g'); b.box(0, 1.55, 0.1, 0.95, 0.06, 1.15, 0xe8e4da);
    b.box(0.51, 0.45, 0, 0.02, 0.45, 1.3, 0xc0392b); b.box(-0.51, 0.45, 0, 0.02, 0.45, 1.3, 0xc0392b);
    for (const sx of [-0.5, 0.5]) b.box(sx, 0, 0.45, 0.08, 0.4, 0.4, 0x1a1a1a); b.box(0, 0, -0.6, 0.1, 0.35, 0.1, 0x3a3a3a);
    for (const sx of [-0.35, 0.35]) b.box(sx, 0.9, -0.95, 0.05, 0.05, 0.5, 0x8a8a8a); b.box(0, 0.9, -1.2, 0.75, 0.05, 0.05, 0x8a8a8a);
    for (let k = 0; k < 3; k++) b.box(-0.25 + k * 0.25, 1.15, 0.2, 0.18, 0.18, 0.18, [0xe3bd63, 0xd85a2a, 0x8ae85a][k]);
  });
  const umbGeo = geo((b) => { b.box(0, 1.6, 0.4, 0.05, 1.2, 0.05, 0x6a6a6a); b.box(0, 2.75, 0.4, 2.0, 0.12, 2.0, 0xffffff); b.box(0, 2.87, 0.4, 1.3, 0.1, 1.3, 0xffffff); b.box(0, 2.95, 0.4, 0.5, 0.08, 0.5, 0xffffff); });
  const VN = 14, carts = mkInst(cartGeo, VN, carMat), umbs = mkInst(umbGeo, VN, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), true);
  const vendPed = mkInst(pedGeo, VN * 2), UMB = [0xc0392b, 0x2f8a5a, 0xe3bd63, 0x2f5fa8, 0xf28c3a, 0xd68b80, 0x58a99e];
  const vnodes = (() => { const a = live.filter(([i, j]) => ['zentrum', 'kueste'].includes(district(lineX(i), lineZ(j)))); return a.length >= 6 ? a : live.filter(([i, j]) => district(lineX(i), lineZ(j)) !== 'industrie'); })();
  const vendors = Array.from({ length: VN }, (_, k) => {
    const [i, j] = vnodes[Math.floor(hash(k, 91) * vnodes.length)] ?? live[0] ?? [0, 0]; const e = ex(i, j); const [di, dj] = e[Math.floor(hash(k, 92) * e.length)] ?? [1, 0];
    umbs.setColorAt(k, col.setHex(UMB[k % UMB.length])); vendPed.setColorAt(k, col.setHex(0xf2f2ee)); vendPed.setColorAt(VN + k, col.setHex(PAINT[(k * 7) % PAINT.length]));
    return { i, j, di, dj, t: 0.2 + hash(k, 93) * 0.6, side: hash(k, 94) < 0.5 ? 1 : -1, k, stand: 10 + hash(k, 95) * 30, walk: 0 };
  });

  // ---------- Bewegung ----------
  let time = 0;
  /** Lage auf der Straßenmitte; off > 0 = rechts in Fahrtrichtung */
  function placeOnGrid(v, off) {
    const ax = lineX(v.i), az = lineZ(v.j), bx = lineX(v.i + v.di), bz = lineZ(v.j + v.dj);
    const x = ax + (bx - ax) * v.t - v.dj * off, z = az + (bz - az) * v.t + v.di * off;
    return { x, z, yaw: Math.atan2(bx - ax, bz - az) };
  }
  function advance(v, d) {
    v.t += d / S;
    while (v.t >= 1) {
      v.t -= 1; v.i += v.di; v.j += v.dj;
      const e = ex(v.i, v.j); if (!e.length) { v.di = -v.di; v.dj = -v.dj; continue; }
      const fwd = e.filter(([a, b]) => !(a === -v.di && b === -v.dj));
      const pickL = fwd.length ? fwd : e; const r = Math.floor(hash(v.i * 13 + v.j, time * 3 + (v.k ?? v.idx ?? 0)) * pickL.length);
      [v.di, v.dj] = pickL[Math.min(pickL.length - 1, r)];
    }
  }
  // Antippen einer Gondel: nächste Kabine am Sichtstrahl (für die Kamera-Verfolgung)
  const gpos = Array.from({ length: GN }, () => new THREE.Vector3());
  function gondolaAt(ray) {
    let best = -1, bd = 1e9;
    for (let i = 0; i < GN; i++) { const d = ray.distanceSqToPoint(gpos[i]); if (d < 4.5 * 4.5 && d < bd) { bd = d; best = i; } }
    return best;
  }
  function update(dt, t, hour, cam) {
    time = t; dt = Math.min(dt, 0.1);
    const near = cam ? cam.dist < 330 : true;
    // Seilbahn
    for (let i = 0; i < GN; i++) {
      const u = ((t * 0.012 + i / GN) % 1) * 2, p = cablePos(u), sw = Math.sin(t * 1.3 + i) * 0.04;
      tmp.position.set(p.x, p.y, p.z); tmp.rotation.set(sw, p.yaw, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); gond.setMatrixAt(i, tmp.matrix);
      gpos[i].set(p.x, p.y - 2.2, p.z);
    }
    gond.instanceMatrix.needsUpdate = true;
    // Ampelphase: 0 = Ost-West grün, 1 = Nord-Süd grün
    const phase = Math.floor(t / 7) % 2;
    lights.forEach((_, q) => { heads.setColorAt(q * 2, col.setHex(phase ? 0xff3a2a : 0x3cff7a)); heads.setColorAt(q * 2 + 1, col.setHex(phase ? 0x3cff7a : 0xff3a2a)); });
    if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
    if (near) {
      // Fahrzeuge
      for (const v of vehicles) {
        const stopHere = lightSet.has((v.i + v.di) * 100 + (v.j + v.dj)) && v.t > 0.72 && v.t < 0.82 && ((v.di !== 0) === (phase === 1));
        if (!stopHere) advance(v, v.T.speed * dt);
        const p = placeOnGrid(v, v.T.bus ? 1.5 : 1.3);
        tmp.position.set(p.x, ground(p.x, p.z) + 0.02, p.z); tmp.rotation.set(0, p.yaw, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); v.T.mesh.setMatrixAt(v.k, tmp.matrix);
      }
      for (const T of TYPES) T.mesh.instanceMatrix.needsUpdate = true;
      // Fußgänger und Tiere auf dem Gehweg
      for (const w of walkers) {
        advance(w, w.speed * dt);
        const p = placeOnGrid(w, 3.0 * w.side), x = p.x, z = p.z, bob = w.animal ? 0 : Math.abs(Math.sin(t * 8 + w.idx)) * 0.06;
        tmp.position.set(x, ground(x, z) + bob, z); tmp.rotation.set(0, p.yaw, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
        (w.animal ? animals : peds).setMatrixAt(w.idx, tmp.matrix);
      }
      peds.instanceMatrix.needsUpdate = true; animals.instanceMatrix.needsUpdate = true;
      // Klimageräte: Ventilatoren drehen sich (tagsüber schneller)
      const fanK = hour >= 10 && hour < 20 ? 1 : 0.45;
      AC.forEach((a, k) => { tmp.position.set(a.fx, a.y, a.fz); tmp.rotation.set(0, a.yaw, t * a.sp * fanK, 'YXZ'); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); blades.setMatrixAt(k, tmp.matrix); });
      blades.instanceMatrix.needsUpdate = true;
      // Straßenverkäufer: schieben den Karren ein Stück, bleiben stehen und verkaufen (nur tagsüber)
      const open = hour >= 7 && hour < 22;
      for (const v of vendors) {
        if (v.walk > 0) { v.walk -= dt; advance(v, 0.7 * dt); if (v.walk <= 0) v.stand = 15 + hash(v.k, Math.floor(t)) * 35; }
        else { v.stand -= dt; if (v.stand <= 0) v.walk = 6 + hash(v.k, Math.floor(t) + 3) * 8; }
        const p = placeOnGrid(v, 2.6 * v.side), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), cx = p.x + fx * 1.2, cz = p.z + fz * 1.2, s1 = open ? 1 : 0;
        tmp.position.set(cx, ground(cx, cz) + 0.02, cz); tmp.rotation.set(0, p.yaw, 0); tmp.scale.setScalar(s1); tmp.updateMatrix(); carts.setMatrixAt(v.k, tmp.matrix); umbs.setMatrixAt(v.k, v.walk > 0 ? (tmp.scale.setScalar(0), tmp.updateMatrix(), tmp.matrix) : tmp.matrix);
        const bob = v.walk > 0 ? Math.abs(Math.sin(t * 7 + v.k)) * 0.05 : 0;
        tmp.position.set(p.x, ground(p.x, p.z) + bob, p.z); tmp.rotation.set(0, p.yaw, 0); tmp.scale.setScalar(s1); tmp.updateMatrix(); vendPed.setMatrixAt(v.k, tmp.matrix);
        // Kundschaft steht vor dem Karren, solange er steht
        const qx = cx + fx * 1.4 - fz * 0.3 * v.side, qz = cz + fz * 1.4 + fx * 0.3 * v.side;
        tmp.position.set(qx, ground(qx, qz), qz); tmp.rotation.set(0, p.yaw + Math.PI, 0); tmp.scale.setScalar(open && v.walk <= 0 && v.k % 3 !== 2 ? 1 : 0); tmp.updateMatrix(); vendPed.setMatrixAt(VN + v.k, tmp.matrix);
      }
      carts.instanceMatrix.needsUpdate = true; umbs.instanceMatrix.needsUpdate = true; vendPed.instanceMatrix.needsUpdate = true;
      // Fußball: Spieler laufen dem Ball nach, Ball springt hin und her
      fields.forEach((f, fi) => {
        const bx = f.x + Math.sin(t * 0.9 + fi) * (f.w / 2 - 1.2), bz = f.z + Math.sin(t * 1.7 + fi * 2) * (f.d / 2 - 1.2), by = f.y + 0.15 + Math.abs(Math.sin(t * 4 + fi)) * 0.7;
        tmp.position.set(bx, by, bz); tmp.rotation.set(t * 3, 0, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); balls.setMatrixAt(fi, tmp.matrix);
        for (let k = 0; k < 6; k++) {
          const home = (k < 3 ? -1 : 1) * f.w / 4, px = f.x + home + (bx - f.x - home) * 0.55 + Math.sin(t * 2 + k) * 0.8, pz = f.z + (k % 3 - 1) * f.d / 4 + (bz - f.z) * 0.4;
          tmp.position.set(px, f.y + 0.05 + Math.abs(Math.sin(t * 9 + k)) * 0.08, pz); tmp.rotation.set(0, Math.atan2(bx - px, bz - pz), 0); tmp.scale.set(0.8, 0.8, 0.8); tmp.updateMatrix(); kids.setMatrixAt(fi * 6 + k, tmp.matrix);
        }
      });
      kids.instanceMatrix.needsUpdate = true; balls.instanceMatrix.needsUpdate = true;
    }
    // Autobahn: zwei Richtungen, eigene Höhe (fährt durch den Tunnel)
    for (let k = 0; k < HW + 4; k++) {
      const dir = k % 2 ? 1 : -1, sp = k < HW ? 22 + hash(k) * 8 : 15, x = ((hash(k, 4) * 2 * HALF + dir * t * sp) % (2 * HALF) + 2 * HALF) % (2 * HALF) - HALF;
      const z = CITY.hwZ + dir * (k < HW ? 2 + (k % 4 < 2 ? 0 : 3.2) : 5);
      tmp.position.set(x, highwayY(x) + 0.03, z); tmp.rotation.set(0, dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
      if (k < HW) hwCars.setMatrixAt(k, tmp.matrix); else trucks.setMatrixAt(k - HW, tmp.matrix);
    }
    hwCars.instanceMatrix.needsUpdate = true; trucks.instanceMatrix.needsUpdate = true;
    // Flugzeug: alle 70 s quer über die Stadt
    const pu = (t % 70) / 70; plane.visible = pu < 0.55; const px = -700 + pu / 0.55 * 1400;
    plane.position.set(px, 150 + px * 0.04, -120 + px * 0.18); plane.rotation.set(0, Math.atan2(1, 0.18), 0);
    void hour; void heightAt;
  }
  update(0, 0, 12, null);
  return { group, update, gondolaAt, gondolaPos: (i) => gpos[i] };
}
