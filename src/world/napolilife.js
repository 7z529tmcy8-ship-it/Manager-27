// Welt 12 Porto Vesta: Stadtleben – Roller, Kleinwagen und Dreirad-Lieferwagen auf den echten Straßen,
// Passanten in Gassen, auf Gehsteigen, Plätzen und der Promenade, Fähre und Tragflügelboot im Hafen.
// Fahrzeuge und Passanten sind Instanzen (wenige Zeichenaufrufe), aus der Ferne werden sie ausgeblendet.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import * as NM from './napolimodels.js';
import { streetLanes, walkLines, lineLen, lineAt } from './napolinet.js';
import { ferry as bigFerry } from './napoliport.js';
import { LANDMARKS } from './napoli.js';
import { PLAZAS } from './map.js';

const h1 = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const pick = (a, r) => a[Math.floor(r * a.length) % a.length];

/** Ein Modell als Satz InstancedMeshes (ein Mesh je Material des Modells) */
function instanced(mats, root, draw, count) {
  const b = new VB(); draw(b); const g = b.build(mats);
  const parts = g.children.map((m) => { const im = new THREE.InstancedMesh(m.geometry, m.material, count); im.castShadow = m.castShadow; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; root.add(im); return im; });
  return { parts, n: 0, max: count };
}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V3 = new THREE.Vector3(), SC = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
function put(set, x, y, z, yaw, s = 1) {
  if (set.n >= set.max) return;
  Q.setFromAxisAngle(UP, yaw); V3.set(x, y, z); SC.setScalar(s); M4.compose(V3, Q, SC);
  for (const p of set.parts) p.setMatrixAt(set.n, M4);
  set.n++;
}
function flush(set) { for (const p of set.parts) { p.count = set.n; p.instanceMatrix.needsUpdate = true; } set.n = 0; }

const CAR_COLS = [0xe8e4da, 0xc0392b, 0x2f5fa8, 0x3a3a3e, 0x8ab0c8, 0xe8c04a];
const SCOOT_COLS = [0x5a9a8a, 0xc0392b, 0xe8e4da, 0x2f2f33, 0x8ab060];
const SHIRTS = [0xe8e4da, 0x2f5fa8, 0xc0392b, 0x3a7a5a, 0xd8a040, 0x8a5aa0, 0xf2f2ee, 0x5a6a8a];

export function createNapoliLife(mats, scene, world) {
  const ground = (x, z) => world.ground(x, z);
  const root = new THREE.Group(); root.name = 'napolileben'; scene.add(root);
  const traffic = new THREE.Group(), people = new THREE.Group(); root.add(traffic, people);

  // ---------- Fahrzeuge ----------
  const kinds = [
    ...SCOOT_COLS.map((c, i) => ({ set: instanced(mats, traffic, (b) => NM.scooter(b, c, true, pick(SHIRTS, h1(i, 4))), 16), v: [7, 10.5], len: 2.2, s: 1 })),
    ...CAR_COLS.map((c) => ({ set: instanced(mats, traffic, (b) => NM.cityCar(b, c), 9), v: [5, 7], len: 4.2, s: 1 })),
    { set: instanced(mats, traffic, (b) => NM.triVan(b, 0x6a9ac0, 0xe8c04a), 7), v: [4, 5.5], len: 3.4, s: 1 },
    { set: instanced(mats, traffic, (b) => NM.triVan(b, 0xc8c0a8, 0x9a6a3a), 7), v: [4, 5.5], len: 3.4, s: 1 },
  ];
  const lanes = streetLanes().map((L) => ({ L, len: lineLen(L), cars: [] })), total = lanes.reduce((a, l) => a + l.len, 0);
  const cars = [];
  const NCAR = 96;
  for (let i = 0; i < NCAR; i++) {
    let r = h1(i, 1) * total, li = 0; while (li < lanes.length - 1 && r > lanes[li].len) { r -= lanes[li].len; li++; }   // nach Länge verteilt
    const kind = i % 3 === 2 ? 5 + (i % 6) : i % 7 === 6 ? 11 + (i % 2) : i % 5;   // viele Roller, dazu Kleinwagen und Dreiräder
    const K = kinds[Math.min(kinds.length - 1, kind)];
    cars.push({ K, lane: lanes[li], s: r, dir: h1(i, 2) < 0.5 ? 1 : -1, v: K.v[0] + h1(i, 3) * (K.v[1] - K.v[0]), cur: 0, pause: 0, x: 0, z: 0, yaw: 0 });
  }
  for (const c of cars) c.lane.cars.push(c);
  // ---------- Passanten ----------
  const pkinds = [0, 1, 2, 3, 4].flatMap((k) => [0, 1].map((j) => instanced(mats, people, (b) => NM.pedestrian(b, k, pick(SHIRTS, h1(k, j + 3)), pick([0x2a3040, 0x5a4a3a, 0x3a3a3e, 0x8a7a5a], h1(k, j))), 38)));
  const walks = walkLines().map((L) => ({ L, len: lineLen(L) })).filter((w) => w.len > 6), wtotal = walks.reduce((a, w) => a + w.len, 0);
  const peds = [];
  for (let i = 0; i < 260; i++) {
    let r = h1(i, 11) * wtotal, wi = 0; while (wi < walks.length - 1 && r > walks[wi].len) { r -= walks[wi].len; wi++; }
    const idle = h1(i, 12) < 0.22;   // stehen und plaudern
    peds.push({ set: pkinds[i % pkinds.length], w: walks[wi], s: r, dir: h1(i, 13) < 0.5 ? 1 : -1, v: 0.9 + h1(i, 14) * 0.6, idle, ph: h1(i, 15) * 6, side: (h1(i, 16) - 0.5) * 1.2, night: h1(i, 17) });
  }
  // Plauder-Grüppchen auf Piazza, Plätzen und Promenade (stehen zueinander gewandt)
  const P = LANDMARKS.piazza, Lu = LANDMARKS.lungo, spots = [];
  for (let i = 0; i < 12; i++) spots.push(i < 8 ? [P.x0 + 6 + h1(i, 21) * (P.x1 - P.x0 - 12), P.z1 - 6 + (h1(i, 22) - 0.5) * 3] : [P.x0 + 5 + (h1(i, 22) - 0.5) * 2, P.z0 + 8 + h1(i, 21) * (P.z1 - P.z0 - 16)]);   // Ränder der Piazza (Mitte: Brunnen und Denkmäler)
  for (const [k, p] of PLAZAS.entries()) for (let i = 0; i < 4; i++) spots.push([p.x + (h1(i, 23 + k) - 0.5) * (p.w - 5), p.z + (h1(i, 25 + k) - 0.5) * (p.d - 5)]);
  for (let i = 0; i < 6; i++) spots.push([Lu.x0 + 4 + h1(i, 27) * (Lu.x1 - Lu.x0 - 8), Lu.z1 - 7.5 + (h1(i, 28) - 0.5) * 3]);
  spots.forEach(([cx, cz], g) => { const n = 2 + Math.floor(h1(g, 29) * 3); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + g, x = cx + Math.cos(a) * 0.75, z = cz + Math.sin(a) * 0.75; peds.push({ set: pkinds[(g * 3 + k) % pkinds.length], w: { L: [[x, z], [x, z]], len: 0 }, s: 0, dir: 1, v: 0, idle: true, ph: Math.atan2(cx - x, cz - z), side: 0, night: h1(g, 30) * 0.9 }); } });
  // ---------- Fähre und Tragflügelboot ----------
  const boatMesh = (draw) => { const b = new VB(); b.at(0, 0, 0, 0, 1); draw(b); const g = b.build(mats); root.add(g); return g; };
  const SEA = world.sea ?? 0;
  // große Ro-Ro-Fähre: liegt am Ostkai (Bug Süd), läuft aus, verschwindet am Horizont, kommt zurück, dreht und setzt rückwärts an
  const big = boatMesh((b) => bigFerry(b, 58, 14, 0x1f4a8a, 1));
  const BERTH = [179, 150], TURN = [181, 214], FAR = [192, 320];
  const BT = { dock: 80, out: 52, away: 30, back: 44, turn: 12, rev: 34 };   // Sekunden je Abschnitt
  BT.cycle = Object.values(BT).reduce((a, b) => a + b, 0);
  let bigT = 20;
  // Tragflügelboot: Westseite der Fischermole, schnelle Linie zu den Inseln
  const foil = { g: boatMesh((b) => NM.hydrofoil(b)), P: [[77, 128], [76, 170], [70, 200], [20, 222], [-36, 226], [-60, 262], [-80, 300]], v: 9, dock: 34, out: 24, y: 1.05 };
  foil.len = lineLen(foil.P); foil.cycle = foil.dock + foil.len / foil.v * 2 + foil.out; foil.t = 5;
  const lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
  let time = 0;
  /** dt Sekunden; cam {x, z, dist}; hour 0–24; v Vesta-Zustand (blockRoads, phase) */
  function update(dt, cam, hour, v) {
    time += dt;
    const night = hour < 5.5 || hour > 22.5, eruption = v?.phase === 'B', block = !!v?.blockRoads, quake = v?.phase === 'A' && v.shake > 0.04;
    traffic.visible = cam.dist < 340; people.visible = cam.dist < 230;
    // Fahrzeuge: einfacher Abstand zum Vordermann, Wenden am Straßenende und vor Sperren am Vulkanfuß
    if (traffic.visible) {
      for (const c of cars) {
        if (c.pause > 0) { c.pause -= dt; continue; }
        let sp = c.v * (night ? 0.8 : 1);
        for (const o of c.lane.cars) if (o !== c && o.dir === c.dir) { const d = (o.s - c.s) * c.dir; if (d > 0 && d < c.K.len + 3.5) { sp = Math.min(sp, Math.max(0, (d - c.K.len - 1) * 1.5)); } }
        c.s += sp * c.dir * dt;
        const p = lineAt(c.lane.L, c.s), blocked = block && p.z < -30 && p.x > 152;
        if (c.s < 0 || c.s > c.lane.len || blocked) { c.dir = -c.dir; c.s = Math.max(0, Math.min(c.lane.len, c.s)) + c.dir * 0.5; c.pause = 0.6 + h1(c.s) * 1.6; }
        const fx = p.dx * c.dir, fz = p.dz * c.dir;
        c.x = p.x - fz * 1.05; c.z = p.z + fx * 1.05; c.yaw = Math.atan2(fx, fz);   // Rechtsverkehr
      }
      for (const K of kinds) K.set.n = 0;
      for (const c of cars) put(c.K.set, c.x, ground(c.x, c.z), c.z, c.yaw);
      for (const K of kinds) flush(K.set);
    }
    // Passanten: nachts nur wenige, beim Ausbruch eilig unterwegs
    if (people.visible) {
      for (const p of peds) {
        if (night && p.night > 0.3) continue;
        if (!p.idle && !quake) {
          p.s += p.v * (eruption ? 2 : 1) * p.dir * dt;
          if (p.s < 0 || p.s > p.w.len) { p.dir = -p.dir; p.s = Math.max(0, Math.min(p.w.len, p.s)); }
        }
        const q = lineAt(p.w.L, p.s), fx = q.dx * p.dir, fz = q.dz * p.dir, x = q.x - fz * p.side, z = q.z + fx * p.side;
        const bob = p.idle ? 0 : Math.abs(Math.sin(time * 7 * p.v + p.ph)) * 0.07;
        const yaw = quake ? Math.atan2(175 - x, -205 - z) : p.idle ? p.ph + Math.sin(time * 0.4 + p.ph) * 0.3 : Math.atan2(fx, fz);   // beim Beben bleiben alle stehen und schauen zum Vesta
        put(p.set, x, ground(x, z) + (quake ? 0 : bob), z, yaw);
      }
      for (const S of pkinds) flush(S);
    }
    // Fähren: beim Ausbruch bleibt alles im Hafen
    const hold = eruption ? 0 : dt;
    bigT = (bigT + hold) % BT.cycle;
    { let t = bigT, x = BERTH[0], z = BERTH[1], yaw = 0, vis = true;
      const seg = (len) => { const r = t < len ? t / len : null; t -= len; return r; };
      let r;
      if ((r = seg(BT.dock)) != null) { /* liegt am Kai */ }
      else if ((r = seg(BT.out)) != null) { const e = ease(r); x = lerp(BERTH[0], FAR[0], e); z = lerp(BERTH[1], FAR[1], e); }
      else if ((r = seg(BT.away)) != null) vis = false;
      else if ((r = seg(BT.back)) != null) { const e = ease(r); x = lerp(FAR[0], TURN[0], e); z = lerp(FAR[1], TURN[1], e); yaw = Math.PI; }
      else if ((r = seg(BT.turn)) != null) { x = TURN[0]; z = TURN[1]; yaw = Math.PI * (1 - ease(r)); }
      else if ((r = seg(BT.rev)) != null) { const e = ease(r); x = lerp(TURN[0], BERTH[0], e); z = lerp(TURN[1], BERTH[1], e); }
      big.position.set(x, SEA + Math.sin(time * 0.5) * 0.06, z); big.rotation.y = yaw; big.visible = vis;
    }
    { const f = foil; f.t = (f.t + hold) % f.cycle;
      const run = f.len / f.v, t = f.t; let s = 0, back = false;
      if (t < f.dock) s = 0; else if (t < f.dock + run) s = (t - f.dock) * f.v; else if (t < f.dock + run + f.out) s = f.len; else { s = f.len - (t - f.dock - run - f.out) * f.v; back = true; }
      const q = lineAt(f.P, s), fx = q.dx * (back ? -1 : 1), fz = q.dz * (back ? -1 : 1);
      f.g.position.set(q.x, SEA + f.y + Math.sin(time * 0.8) * 0.08, q.z); f.g.rotation.y = Math.atan2(fx, fz); f.g.visible = s < f.len - 1;
    }
  }
  return { update, root, count: () => ({ cars: cars.length, peds: peds.length, lanes: lanes.length }) };
}
