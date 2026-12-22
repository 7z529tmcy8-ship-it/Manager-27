// Bonuswelt Saint-Valéry: Stadtleben – Fahrräder und Motorroller auf Boulevard und Straßen, Lieferwagen,
// Ausflugsboote auf dem Fluss, ein Straßenmusiker am Boulevard, Bauarbeiter auf dem Gerüst der Rue des Ateliers.
// (Fußgänger und Autos kommen aus life.js und folgen den Wegen aus paris.js.)
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { RIVER, PY } from './paris.js';

const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const SHIRT = [0xe8742a, 0x2f5fa8, 0xf2f2ee, 0x1a1a1e, 0xc0392b, 0x3a8a5a, 0xe8c04a, 0x5a3a8a];

function rider(b, shirt, helmet) {   // sitzende Figur in Metern, Blick nach +z
  b.box(-0.12, 0.85, -0.1, 0.18, 0.5, 0.5, 0x2a2e3a, 'm', { tilt: 0.9 }); b.box(0.12, 0.85, -0.1, 0.18, 0.5, 0.5, 0x2a2e3a, 'm', { tilt: 0.9 });
  b.box(0, 1.0, -0.15, 0.5, 0.65, 0.3, shirt, 'm', { tilt: 0.25 }); b.box(0, 1.65, 0.0, 0.3, 0.3, 0.3, 0xc89a74); if (helmet) b.box(0, 1.85, 0.0, 0.34, 0.16, 0.36, helmet);
  for (const s of [-1, 1]) b.box(s * 0.25, 1.3, 0.2, 0.12, 0.12, 0.55, shirt);
}
function bike(b, shirt) { for (const z of [-0.55, 0.55]) { b.box(0, 0, z, 0.06, 0.7, 0.7, 0x1a1a1e); } b.box(0, 0.55, 0, 0.06, 0.08, 1.1, 0x2f6a8a); b.box(0, 0.6, -0.25, 0.06, 0.45, 0.06, 0x2f6a8a); b.box(0, 0.85, 0.45, 0.5, 0.06, 0.06, 0x2a2a2a); rider(b, shirt, null); }
function scooter(b, col, shirt) { for (const z of [-0.55, 0.6]) b.box(0, 0, z, 0.14, 0.42, 0.42, 0x1a1a1e); b.box(0, 0.25, -0.1, 0.42, 0.35, 1.2, col); b.box(0, 0.6, -0.3, 0.4, 0.15, 0.6, 0x2a2a2a); b.box(0, 0.35, 0.55, 0.3, 0.75, 0.15, col); b.box(0, 1.1, 0.58, 0.6, 0.06, 0.06, 0x2a2a2a); rider(b, shirt, 0xf2f2ee); }
function van(b, col) {   // kleiner Lieferwagen
  for (const [x, z] of [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.4], [0.85, -1.4]]) b.box(x, 0, z, 0.3, 0.65, 0.65, 0x1a1a1e);
  b.box(0, 0.35, -0.4, 1.9, 2.1, 3.4, col); b.box(0, 0.35, 1.75, 1.9, 1.3, 1.1, col); b.box(0, 1.2, 2.0, 1.7, 0.7, 0.62, 0x2c3a46, 'g', { tilt: -0.5 });
  b.box(0, 1.3, -0.4, 1.95, 0.5, 2.6, 0xf2f2ee); for (const s of [-1, 1]) b.box(s * 0.7, 0.6, 2.32, 0.3, 0.2, 0.05, 0xfff0c0, 'e');
}
function tourBoat(b) {   // flaches Ausflugsboot mit Glasdach
  b.box(0, -0.5, 0, 4.4, 1.3, 20, 0x1f2f4a); b.box(0, 0.8, 0, 4.4, 0.12, 20, 0xe8e0cc); b.box(0, 0.4, 9.9, 3.4, 0.9, 0.6, 0x1f2f4a);
  b.box(0, 0.92, -1, 4.0, 1.9, 14, 0xcfe6ee, 'g'); b.box(0, 2.82, -1, 4.1, 0.1, 14.2, 0xe8e0cc);
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) b.box(s * 1.2, 0.92, -7 + k * 2, 0.7, 0.9, 0.7, SHIRT[(k + (s > 0 ? 3 : 0)) % SHIRT.length]);
  b.box(0, 0.92, 7.5, 1.6, 1.4, 2, 0xf2f2ee); b.box(0, 2.4, 7.5, 0.3, 0.6, 0.3, 0xc0392b);
}
function musician(b) {   // Akkordeon-Spieler mit Hut und offenem Koffer
  b.box(-0.13, 0, 0, 0.2, 0.85, 0.24, 0x2a2e3a); b.box(0.13, 0, 0, 0.2, 0.85, 0.24, 0x2a2e3a); b.box(0, 0.85, 0, 0.56, 0.65, 0.32, 0x6a2a2a);
  b.box(0, 1.5, 0, 0.32, 0.32, 0.32, 0xc89a74); b.box(0, 1.82, 0, 0.5, 0.06, 0.5, 0x1a1a1e); b.box(0, 1.88, 0, 0.32, 0.2, 0.32, 0x1a1a1e);
  b.box(0.75, 0, 0.3, 0.7, 0.15, 0.45, 0x5a3a26); b.box(0.75, 0.15, 0.3, 0.6, 0.02, 0.35, 0xa83a3a);
}
function worker(b) { b.box(-0.13, 0, 0, 0.2, 0.85, 0.24, 0x2f4a7a); b.box(0.13, 0, 0, 0.2, 0.85, 0.24, 0x2f4a7a); b.box(0, 0.85, 0, 0.56, 0.65, 0.32, 0xff7a1a); b.box(0, 1.5, 0, 0.32, 0.32, 0.32, 0xc89a74); b.box(0, 1.8, 0, 0.4, 0.18, 0.4, 0xf2d23a); }

/** Weg mit konstanter Geschwindigkeit: Punkt und Richtung bei Strecke s */
function pathAt(P, s) {
  let L = 0; const seg = []; for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); seg.push(l); L += l; }
  s = ((s % L) + L) % L;
  for (let i = 0; i < seg.length; i++) { if (s <= seg[i]) { const t = s / seg[i], [ax, az] = P[i], [bx, bz] = P[i + 1]; return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, yaw: Math.atan2(bx - ax, bz - az) }; } s -= seg[i]; }
  return { x: P[0][0], z: P[0][1], yaw: 0 };
}

export function createParisLife(mats, scene, ground) {
  const group = new THREE.Group(); group.name = 'parisleben'; scene.add(group);
  const ticks = [];
  const mesh = (draw) => { const b = new VB(); b.at(0, 0, 0, 0, 1); draw(b); const g = b.build(mats); g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; } }); group.add(g); return g; };
  // Fahrräder und Roller: Fahrradspur am Boulevardrand, Nebenstraßen
  const lanes = [
    [[-280, 43.8], [280, 43.8]], [[280, 56.2], [-280, 56.2]], [[-159.8, -116], [-159.8, 98]], [[-158.2, 98], [-158.2, -116]],
    [[2, 100], [2, -280]], [[8, -280], [8, 100]], [[-280, -111], [280, -111]], [[280, -115], [-280, -115]], [[-280, 103], [280, 103]],
  ];
  const movers = [];
  for (let i = 0; i < 26; i++) {
    const isBike = i % 3 !== 2, P = lanes[i % lanes.length], g = mesh((b) => (isBike ? bike(b, SHIRT[i % SHIRT.length]) : scooter(b, [0xc0392b, 0xf2f2ee, 0x3a8a5a, 0x2f5fa8, 0xe8c04a][i % 5], SHIRT[(i + 3) % SHIRT.length])));
    movers.push({ g, P, s: hash(i, 7) * 600, v: isBike ? 4 + hash(i, 2) * 2 : 8 + hash(i, 3) * 3 });
  }
  for (const [i, c] of [[0, 0xf2f2ee], [1, 0x2f4a6a], [2, 0xe8c04a]].map(([k, c]) => [k, c])) movers.push({ g: mesh((b) => van(b, c)), P: [[[-280, 47.5], [280, 47.5]], [[280, 52.5], [-280, 52.5]], [[4.5, -280], [4.5, 100]]][i], s: hash(i, 11) * 500, v: 7 });
  ticks.push((dt) => { for (const m of movers) { m.s += m.v * dt; const p = pathAt(m.P, m.s); m.g.position.set(p.x, ground(p.x, p.z), p.z); m.g.rotation.y = p.yaw; } });
  // Ausflugsboote auf dem Fluss (fahren hin und her, Gegenrichtung auf der anderen Flussseite)
  const zc = (RIVER.z0 + RIVER.z1) / 2;
  const boats = [0, 1, 2].map((i) => ({ g: mesh(tourBoat), lane: zc + (i % 2 ? 5 : -5), dir: i % 2 ? -1 : 1, x: -200 + i * 170 }));
  ticks.push((dt, t) => { for (const B of boats) { B.x += B.dir * 3.2 * dt; if (B.x > 300) B.x = -300; if (B.x < -300) B.x = 300; B.g.position.set(B.x, 0.25 + Math.sin(t * 1.3 + B.x * 0.05) * 0.05, B.lane); B.g.rotation.y = B.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } });
  // Straßenmusiker vor dem Café am Boulevard (wippt im Takt), Zuhörer
  const mus = mesh(musician); mus.position.set(-120, PY, 58.4); mus.rotation.y = Math.PI;
  const fans = [0, 1, 2].map((k) => { const g = mesh((b) => { b.box(-0.13, 0, 0, 0.2, 0.85, 0.24, 0x2a2e3a); b.box(0.13, 0, 0, 0.2, 0.85, 0.24, 0x2a2e3a); b.box(0, 0.85, 0, 0.56, 0.65, 0.32, SHIRT[k + 2]); b.box(0, 1.5, 0, 0.32, 0.32, 0.32, 0xe0b090); }); g.position.set(-121.5 + k * 1.4, PY, 56.2 - (k % 2) * 0.6); return g; });
  ticks.push((dt, t) => { mus.position.y = PY + Math.abs(Math.sin(t * 4)) * 0.05; mus.rotation.z = Math.sin(t * 2) * 0.05; fans.forEach((f, k) => { f.position.y = PY + Math.max(0, Math.sin(t * 4 + k)) * 0.04; }); });
  // Bauarbeiter auf dem Gerüst an der Rue du Nord (gehen auf den Bohlen hin und her)
  const workers = [0, 1, 2].map((k) => ({ g: mesh(worker), y: PY + 2 + k * 4, ph: k * 2 }));
  ticks.push((dt, t) => { for (const w of workers) { const u = (Math.sin(t * 0.3 + w.ph) + 1) / 2; w.g.position.set(-213 + u * 12, w.y, -109.6); w.g.rotation.y = Math.cos(t * 0.3 + w.ph) > 0 ? Math.PI / 2 : -Math.PI / 2; } });
  return {
    group,
    update(dt, t, cam) { group.visible = cam.dist < 420; if (!group.visible) return; for (const f of ticks) f(Math.min(dt, 0.1), t); },
  };
}
