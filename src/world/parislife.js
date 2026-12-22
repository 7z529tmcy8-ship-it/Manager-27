// Bonuswelt Saint-Valéry: Stadtleben – Fahrräder und Motorroller auf Boulevard und Straßen, Lieferwagen,
// Ausflugsboote auf dem Fluss, ein Straßenmusiker am Boulevard, Bauarbeiter auf dem Gerüst der Rue des Ateliers.
// Ganze Stadt: Fußgänger auf allen Gehwegen und Parkwegen (instanziert, 2 Zeichenaufrufe), Busse und Taxis,
// drehendes Karussell, Musiker im Pavillon mit Zuhörern.
// Nacht: Lichtschein um alle Laternen, Spiegelungen der Quai-Laternen im Fluss, der Turm glitzert golden,
// Suchscheinwerfer auf der Turmspitze, Basilika und Bogen angestrahlt.
// (Fußgänger und Autos im eigenen Viertel kommen aus life.js und folgen den Wegen aus paris.js.)
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { RIVER, PY, PARIS_ROUTES, LAMP_POS, PARIS_LANDMARKS, ETOILE } from './paris.js';
import { JARDIN, SQUARE } from './parisparks.js';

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
  const lanes = PARIS_ROUTES.bike;
  const movers = [];
  for (let i = 0; i < 26; i++) {
    const isBike = i % 3 !== 2, P = lanes[i % lanes.length], g = mesh((b) => (isBike ? bike(b, SHIRT[i % SHIRT.length]) : scooter(b, [0xc0392b, 0xf2f2ee, 0x3a8a5a, 0x2f5fa8, 0xe8c04a][i % 5], SHIRT[(i + 3) % SHIRT.length])));
    movers.push({ g, P, s: hash(i, 7) * 600, v: isBike ? 4 + hash(i, 2) * 2 : 8 + hash(i, 3) * 3 });
  }
  for (const [i, c] of [[0, 0xf2f2ee], [1, 0x2f4a6a], [2, 0xe8c04a]].map(([k, c]) => [k, c])) movers.push({ g: mesh((b) => van(b, c)), P: PARIS_ROUTES.vans[i], s: hash(i, 11) * 500, v: 7 });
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
  // ---------- Fußgänger in der ganzen Stadt: Oberkörper (eingefärbt) und Beine/Kopf als zwei InstancedMeshes ----------
  const geoOf = (draw) => { const b = new VB(); b.at(0, 0, 0, 0, 1); draw(b); const g = b.build(mats); return g.children[0].geometry; };
  const torsoGeo = geoOf((b) => { b.box(0, 0.85, 0, 0.56, 0.65, 0.32, 0xffffff); for (const s of [-1, 1]) b.box(s * 0.34, 0.9, 0, 0.12, 0.55, 0.14, 0xffffff); });
  const restGeo = geoOf((b) => { b.box(-0.13, 0, 0, 0.2, 0.85, 0.24, 0x2a2e3a); b.box(0.13, 0, 0, 0.2, 0.85, 0.24, 0x2a2e3a); b.box(0, 1.5, 0, 0.32, 0.32, 0.32, 0xd8a880); b.box(0, 1.78, -0.02, 0.34, 0.1, 0.34, 0x3a2a20); });
  const peds = [], routes = [...PARIS_ROUTES.city, ...PARIS_ROUTES.park, ...PARIS_ROUTES.park];
  for (let i = 0; i < 130; i++) peds.push({ P: routes[i % routes.length], s: hash(i, 5) * 400, v: 1.0 + hash(i, 6) * 0.7, ph: hash(i, 8) * 6 });
  const torsoM = new THREE.InstancedMesh(torsoGeo, mats.m, peds.length), restM = new THREE.InstancedMesh(restGeo, mats.m, peds.length);
  const PCOL = [0xc0392b, 0x2f5fa8, 0xf2f2ee, 0x1a1a1e, 0x3a8a5a, 0xe8c04a, 0x8a5a3a, 0x5a3a8a, 0xe8742a, 0x9ab0c0], col = new THREE.Color();
  peds.forEach((p, i) => torsoM.setColorAt(i, col.setHex(PCOL[i % PCOL.length])));
  for (const m of [torsoM, restM]) { m.castShadow = true; m.frustumCulled = false; group.add(m); }
  const dummy = new THREE.Object3D();
  ticks.push((dt, t) => { peds.forEach((p, i) => { p.s += p.v * dt; const q = pathAt(p.P, p.s); dummy.position.set(q.x, ground(q.x, q.z) + Math.abs(Math.sin(t * 6 * p.v + p.ph)) * 0.06, q.z); dummy.rotation.set(0, q.yaw, 0); dummy.updateMatrix(); torsoM.setMatrixAt(i, dummy.matrix); restM.setMatrixAt(i, dummy.matrix); }); torsoM.instanceMatrix.needsUpdate = true; restM.instanceMatrix.needsUpdate = true; });
  // ---------- Busse (grün-weiß) und Taxis (schwarz mit Dachschild) auf den großen Fahrspuren ----------
  const bus = (b) => { for (const [x, z] of [[-1.1, 3.2], [1.1, 3.2], [-1.1, -3.4], [1.1, -3.4]]) b.box(x, 0, z, 0.35, 0.8, 0.8, 0x1a1a1e); b.box(0, 0.4, 0, 2.5, 2.6, 10, 0x2f6a4a); b.box(0, 1.5, 0, 2.55, 1.0, 9.4, 0x2c3a46, 'g'); b.box(0, 3.0, 0, 2.5, 0.3, 10, 0xf2f2ee); b.box(0, 1.5, 5.02, 2.2, 1.2, 0.05, 0x2c3a46, 'g'); b.box(0, 2.6, 5.02, 1.6, 0.35, 0.05, 0xffa83a, 'e'); for (const s of [-0.9, 0.9]) b.box(s, 0.8, 5.03, 0.35, 0.2, 0.05, 0xfff0c0, 'e'); };
  const taxi = (b) => { for (const [x, z] of [[-0.8, 1.3], [0.8, 1.3], [-0.8, -1.3], [0.8, -1.3]]) b.box(x, 0, z, 0.3, 0.6, 0.6, 0x1a1a1e); b.box(0, 0.3, 0, 1.7, 0.75, 4.2, 0x1a1a1e); b.box(0, 1.05, -0.2, 1.5, 0.6, 2.2, 0x2c3a46, 'g'); b.box(0, 1.65, -0.2, 0.7, 0.22, 0.3, 0xfff6d0, 'e'); for (const s of [-0.6, 0.6]) b.box(s, 0.6, 2.12, 0.3, 0.18, 0.05, 0xfff0c0, 'e'); };
  const D = PARIS_ROUTES.drive, cars = [];
  [[1, 0], [2, 0.5], [5, 0.2]].forEach(([r, o], i) => cars.push({ g: mesh(bus), P: D[r], s: o * 560 + i * 40, v: 6 }));
  [1, 2, 3, 4, 7, 8, 9, 10].forEach((r, i) => cars.push({ g: mesh(taxi), P: D[r % D.length], s: hash(i, 21) * 500, v: 8.5 + hash(i, 22) * 2 }));
  ticks.push((dt) => { for (const c of cars) { c.s += c.v * dt; const p = pathAt(c.P, c.s); c.g.position.set(p.x, ground(p.x, p.z), p.z); c.g.rotation.y = p.yaw; } });
  // ---------- Karussell (dreht sich) ----------
  const car = mesh((b) => { for (let i = 0; i < 8; i++) { const f = i / 8 * Math.PI * 2, px = Math.cos(f) * 4, pz = Math.sin(f) * 4; b.box(px, 0.6, pz, 0.2, 3, 0.2, 0xd8b04a); b.box(Math.cos(f + 0.4) * 3, 1.2, Math.sin(f + 0.4) * 3, 0.5, 0.9, 1.3, [0xf2f2ee, 0x3a2a24, 0xd8b04a][i % 3], 'm', { yaw: f }); b.box(Math.cos(f + 0.4) * 3, 2.1, Math.sin(f + 0.4) * 3, 0.06, 1.5, 0.06, 0xd8b04a); } });
  car.position.set(JARDIN.carousel[0], PY, JARDIN.carousel[1]);
  ticks.push((dt) => { car.rotation.y += dt * 0.7; });
  // ---------- Musiker im Pavillon und Zuhörer ----------
  const band = mesh((b) => { for (const [dx, dz, c] of [[-1.6, -0.8, 0x1f2f4a], [0, -1.6, 0xa8323a], [1.6, -0.8, 0x1f2f4a], [0.8, 1, 0x2f5a3e]]) { b.box(dx, 0, dz, 0.5, 0.9, 0.35, 0x2a2a2a); b.box(dx, 0.9, dz, 0.6, 0.8, 0.4, c); b.box(dx, 1.7, dz, 0.35, 0.35, 0.35, 0xd8a880); b.box(dx + 0.35, 1.1, dz, 0.15, 0.5, 0.15, 0xd8b04a); } });
  band.position.set(SQUARE.stand[0], PY + 1.3, SQUARE.stand[1]);
  const crowd = mesh((b) => { for (let k = 0; k < 9; k++) { const f = Math.PI * 0.25 + k * 0.17, x = Math.cos(f) * 8, z = Math.sin(f) * 8; b.box(x, 0, z, 0.45, 0.85, 0.25, 0x2a2e3a); b.box(x, 0.85, z, 0.56, 0.65, 0.32, PCOL[k % PCOL.length]); b.box(x, 1.5, z, 0.32, 0.32, 0.32, 0xe0b090); } });
  crowd.position.set(SQUARE.stand[0], PY, SQUARE.stand[1]);
  ticks.push((dt, t) => { band.position.y = PY + 1.3 + Math.abs(Math.sin(t * 3.2)) * 0.05; band.rotation.y = Math.sin(t * 1.1) * 0.05; crowd.position.y = PY + Math.max(0, Math.sin(t * 3.2)) * 0.03; });

  // ---------- Nacht ----------
  const night = () => mats.w.userData.night?.value ?? 0;
  const glowTex = (() => { if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.35, 'rgba(255,210,140,0.45)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const glowMat = (size, color, op = 1) => new THREE.PointsMaterial({ size, map: glowTex, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  let halos = null;
  const nightFx = new THREE.Group(); nightFx.name = 'parisnacht'; scene.add(nightFx);   // auch aus der Ferne sichtbar
  // Spiegelungen der Quai-Laternen: senkrechte Lichtstreifen auf dem Wasser
  const refl = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc880, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }), 64);
  refl.frustumCulled = false; nightFx.add(refl);
  // Turm: goldene Lichtpunkte (fest) und Funkeln (wechselnd), Suchscheinwerfer
  const T = PARIS_LANDMARKS.tour.r, tx = (T[0] + T[2]) / 2, tz = (T[1] + T[3]) / 2, cand = [];
  const half = (h) => 13 - (13 - 2.8) * h / 40;
  for (let h = 1; h < 40; h += 0.8) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const [ox, oz] of [[-0.9, 0], [0.9, 0], [0, -0.9], [0, 0.9]]) cand.push([tx + sx * half(h) + ox, PY + h, tz + sz * half(h) + oz]);
  for (let h = 40; h < 60; h += 0.6) { const w = 2.8 - 2.2 * (h - 40) / 20; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) cand.push([tx + sx * w, PY + h, tz + sz * w]); }
  for (const h of [12, 40]) { const w = h === 12 ? half(12) + 1 : 4.3; for (let u = -w; u <= w; u += 1.2) for (const [a, b] of [[u, -w], [u, w], [-w, u], [w, u]]) cand.push([tx + a, PY + h + 0.6, tz + b]); }
  const goldGeo = new THREE.BufferGeometry(); goldGeo.setAttribute('position', new THREE.Float32BufferAttribute(cand.flat(), 3));
  const gold = new THREE.Points(goldGeo, glowMat(1.6, 0xffc060)); gold.frustumCulled = false; nightFx.add(gold);
  const SP = 180, spArr = new Float32Array(SP * 3), spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(spArr, 3));
  const sparkle = new THREE.Points(spGeo, glowMat(2.6, 0xffffff)); sparkle.frustumCulled = false; nightFx.add(sparkle);
  const reseed = (k) => { const c = cand[Math.floor(Math.random() * cand.length)]; spArr[k * 3] = c[0]; spArr[k * 3 + 1] = c[1]; spArr[k * 3 + 2] = c[2]; };
  for (let k = 0; k < SP; k++) reseed(k);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 7, 140, 12, 1, true).translate(0, 70, 0).rotateZ(-Math.PI / 2 + 0.06), new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.position.set(tx, PY + 64, tz); nightFx.add(beam);
  // Angestrahlte Fassaden: Basilika und Bogen
  const flood = new THREE.MeshBasicMaterial({ color: 0xffe8c0, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending });
  const fb = new THREE.Mesh(new THREE.BoxGeometry(31.5, 16, 23.5), flood); fb.position.set(190, ground(190, -238) + 8, -238); nightFx.add(fb);
  const fa = new THREE.Mesh(new THREE.BoxGeometry(17, 19.5, 10), flood); fa.position.set(ETOILE.x, PY + 0.45 + 9.75, ETOILE.z); nightFx.add(fa);
  let sparkT = 0;
  const nightTick = ((dt, t) => {
    const n = night(); nightFx.visible = n > 0.02; if (!nightFx.visible) return;
    if (!halos && LAMP_POS.length) {   // Lichtschein um die Laternen (einmal aufbauen, sobald die Stadt steht)
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(LAMP_POS.flat(), 3));
      halos = new THREE.Points(g, glowMat(9, 0xffd8a0)); halos.frustumCulled = false; nightFx.add(halos);
      const q = LAMP_POS.filter(([, , z]) => Math.abs(z - (RIVER.quayN - 0.9)) < 0.2 || Math.abs(z - (RIVER.quayS + 0.9)) < 0.2).slice(0, 64);
      q.forEach(([x, , z], i) => { const zz = z < 130 ? RIVER.z0 + 4 : RIVER.z1 - 4; dummy.position.set(x, 0.22, zz); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); refl.setMatrixAt(i, dummy.matrix); });
      refl.count = q.length; refl.instanceMatrix.needsUpdate = true;
    }
    if (halos) halos.material.opacity = n;
    refl.material.opacity = 0.45 * n * (0.85 + 0.15 * Math.sin(t * 2));
    gold.material.opacity = n; sparkle.material.opacity = n; flood.opacity = 0.14 * n; beam.material.opacity = 0.12 * n;
    sparkT += dt; if (sparkT > 0.08) { sparkT = 0; for (let k = 0; k < 30; k++) reseed(Math.floor(Math.random() * SP)); spGeo.attributes.position.needsUpdate = true; }
    beam.rotation.y = t * 0.35;
  });

  return {
    group,
    update(dt, t, cam, st) {
      if (st?.immo) { const n = Object.keys(st.immo.b).length; torsoM.count = restM.count = Math.min(peds.length, 50 + Math.round(n * 1.6)); }   // Welt 12: mehr Bewohner, je mehr Häuser dir gehören
      nightTick(Math.min(dt, 0.1), t); group.visible = cam.dist < 420; if (!group.visible) return; for (const f of ticks) f(Math.min(dt, 0.1), t); },
  };
}
