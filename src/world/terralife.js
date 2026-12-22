// Welt 10 Terra Grande: Tierleben und Bewegung je Landschaft – Savanne (Giraffen, Zebras, Elefanten),
// Wüste (Kamel-Karawane), Gebirge (Hirsche, Adler), Regenwald (Papageien, Flussboot), Mangroven (Flamingos),
// Küste (Möwen, Segelboote, Delfine). Alles weicht Wasser bzw. Land aus und bleibt in seiner Landschaft.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { heightAt } from './map.js';
import { TERRA_OFF, terraWater, terraWaterY, terraRoadAt, terraRailAt, terraLakes } from './terra.js';
import { inGPZone, WATERFALLS } from './terraplan.js';

const O = TERRA_OFF, G = (x, z) => [x + O.x, z + O.z];
const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- Modelle (Meter) ----------
export function giraffe(b) {
  const C = 0xe0a848, S = 0x8a5a28;
  for (const [x, z] of [[-0.35, 0.7], [0.35, 0.7], [-0.35, -0.7], [0.35, -0.7]]) b.box(x, 0, z, 0.2, 2.3, 0.2, C);
  b.box(0, 2.2, 0, 0.9, 1.0, 2.0, C); b.box(0, 2.6, 1.2, 0.4, 2.6, 0.4, C, 'm', { tilt: -0.35 });
  b.box(0, 4.9, 1.9, 0.38, 0.38, 0.8, C); b.box(0, 5.25, 1.7, 0.08, 0.3, 0.08, S);
  for (let k = 0; k < 7; k++) b.box((hash(k) - 0.5) * 0.92, 2.4 + hash(k, 1) * 0.7, (hash(k, 2) - 0.5) * 1.8, 0.04 + (hash(k) > 0.5 ? 0.9 : 0), 0.22, 0.24, S);
  b.box(0, 2.6, -1.1, 0.08, 0.8, 0.08, S);
}
export function zebra(b) {
  const W = 0xf0f0ec, K = 0x1a1a1a;
  for (const [x, z] of [[-0.22, 0.5], [0.22, 0.5], [-0.22, -0.5], [0.22, -0.5]]) b.box(x, 0, z, 0.14, 0.85, 0.14, W);
  b.box(0, 0.8, 0, 0.6, 0.65, 1.4, W); for (let k = -3; k <= 3; k++) b.box(0, 0.8, k * 0.18, 0.62, 0.66, 0.06, K);
  b.box(0, 1.2, 0.8, 0.26, 0.6, 0.3, W, 'm', { tilt: -0.5 }); b.box(0, 1.5, 1.05, 0.24, 0.24, 0.5, W); b.box(0, 1.5, 1.32, 0.2, 0.18, 0.06, K);
  b.box(0, 1.45, 0.75, 0.06, 0.5, 0.4, K, 'm', { tilt: -0.5 });
}
export function elephant(b) {
  const C = 0x8a8884, D = 0x6e6c68;
  for (const [x, z] of [[-0.55, 0.85], [0.55, 0.85], [-0.55, -0.85], [0.55, -0.85]]) b.box(x, 0, z, 0.5, 1.3, 0.5, D);
  b.box(0, 1.2, 0, 1.6, 1.6, 2.6, C); b.box(0, 1.9, 1.55, 1.1, 1.1, 0.9, C);
  for (const s of [-1, 1]) b.box(s * 0.75, 1.6, 1.4, 0.12, 1.2, 0.9, D);
  b.box(0, 0.6, 2.05, 0.3, 1.4, 0.3, C); b.box(0, 0.4, 2.15, 0.26, 0.3, 0.4, C);
  for (const s of [-1, 1]) b.box(s * 0.3, 1.5, 2.1, 0.12, 0.12, 0.5, 0xf2ecd8);
}
function camel(b, rider) {
  const C = 0xc8a068;
  for (const [x, z] of [[-0.25, 0.6], [0.25, 0.6], [-0.25, -0.6], [0.25, -0.6]]) b.box(x, 0, z, 0.16, 1.4, 0.16, C);
  b.box(0, 1.35, 0, 0.7, 0.75, 1.6, C); b.box(0, 2.1, 0, 0.5, 0.45, 0.6, C); b.box(0, 1.6, 0.95, 0.24, 0.9, 0.26, C, 'm', { tilt: -0.4 });
  b.box(0, 2.3, 1.3, 0.24, 0.26, 0.5, C);
  if (rider) { b.box(0, 2.55, -0.45, 0.6, 0.2, 0.6, 0xc0392b); b.box(0, 2.75, -0.45, 0.4, 0.6, 0.3, 0x2f5fa8); b.box(0, 3.35, -0.45, 0.3, 0.3, 0.3, 0xd8b088); b.box(0, 3.65, -0.45, 0.36, 0.14, 0.36, 0xf2f2ee); }
  else { b.box(0, 2.0, 0.55, 0.8, 0.5, 0.4, 0x8a5a34); b.box(0, 2.0, -0.55, 0.8, 0.5, 0.4, 0xb8732a); }
}
function deer(b) {
  const C = 0x7a5a3a;
  for (const [x, z] of [[-0.2, 0.45], [0.2, 0.45], [-0.2, -0.45], [0.2, -0.45]]) b.box(x, 0, z, 0.12, 0.9, 0.12, C);
  b.box(0, 0.85, 0, 0.5, 0.55, 1.2, C); b.box(0, 1.3, 0.65, 0.22, 0.5, 0.24, C, 'm', { tilt: -0.4 }); b.box(0, 1.55, 0.85, 0.22, 0.22, 0.42, C);
  for (const s of [-1, 1]) { b.box(s * 0.2, 1.85, 0.75, 0.06, 0.5, 0.06, 0xd8c8a8); b.box(s * 0.34, 2.05, 0.75, 0.3, 0.06, 0.06, 0xd8c8a8); }
  b.box(0, 0.95, -0.62, 0.18, 0.2, 0.1, 0xf2ece0);
}
function flamingo(b) {
  const P = 0xf28aa0;
  b.box(-0.06, 0, 0, 0.05, 1.1, 0.05, 0xd8707a); b.box(0.06, 0, 0, 0.05, 1.1, 0.05, 0xd8707a);
  b.box(0, 1.05, 0, 0.35, 0.32, 0.6, P); b.box(0, 1.35, 0.28, 0.08, 0.6, 0.08, P); b.box(0, 1.9, 0.34, 0.14, 0.14, 0.2, P); b.box(0, 1.86, 0.48, 0.06, 0.06, 0.14, 0x1a1a1a);
}
function sailBoat(b, col) {
  b.box(0, -0.3, 0, 1.8, 0.8, 6, 0xf2f2ee); b.box(0, -0.25, 3.2, 1.1, 0.6, 0.8, 0xf2f2ee); b.box(0, 0.5, 0, 1.6, 0.1, 5.4, 0x9a7a52);
  b.box(0, 0.5, 0.6, 0.12, 7.5, 0.12, 0xd8d8d8); b.box(0, 1.2, -0.6, 0.06, 6, 2.2, col, 'm', { tilt: 0.12 }); b.box(0, 1.2, 1.6, 0.05, 5.4, 1.4, 0xf2f2ee, 'm', { tilt: -0.2 });
}
function riverBoat(b) {
  b.box(0, -0.4, 0, 2, 1.0, 10, 0x6a4a2a); b.box(0, 0.6, 0, 2.1, 0.15, 10, 0x2f7a5a);
  b.box(0, 0.75, -1.5, 1.8, 1.6, 4, 0xe8dcc0); b.box(0, 2.35, -1.5, 2.2, 0.15, 4.6, 0xc0392b);
  for (let k = 0; k < 3; k++) b.box(0, 0.75, 2 + k * 1.1, 1.2, 0.7, 0.8, [0x8a5a34, 0x3a7a8a, 0xd8a040][k]);
}
function dolphin(b) { b.box(0, 0, 0, 0.5, 0.5, 2, 0x6a7a8a); b.box(0, 0.35, 0, 0.08, 0.4, 0.4, 0x5a6a7a); b.box(0, 0, -1.15, 0.9, 0.08, 0.3, 0x5a6a7a); b.box(0, -0.05, 1.15, 0.2, 0.2, 0.4, 0x6a7a8a); b.box(0, -0.18, 0, 0.42, 0.12, 1.6, 0xd8dee4); }
function birdParts(col, wingCol, beak) {
  const body = new VB(); body.at(0, 0, 0, 0, 1);
  body.box(0, 0, 0, 0.32, 0.3, 0.8, col); body.box(0, 0.12, 0.42, 0.26, 0.26, 0.26, col); body.box(0, 0.12, 0.62, 0.12, 0.12, 0.2, beak); body.box(0, 0.02, -0.55, 0.2, 0.06, 0.5, wingCol);
  const w = new VB(); w.at(0, 0, 0, 0, 1); w.box(0.45, 0.12, 0, 0.7, 0.05, 0.42, wingCol); w.box(0.95, 0.12, -0.05, 0.35, 0.05, 0.3, col);
  return { body, w };
}

export function createTerraLife(mats, scene) {
  const group = new THREE.Group(); group.name = 'terraleben'; scene.add(group);
  const ticks = [];
  const mesh = (draw) => { const b = new VB(); b.at(0, 0, 0, 0, 1); draw(b); const g = b.build(mats); g.name = 'tier'; g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; } }); group.add(g); return g; };
  const landOk = (x, z) => !terraWater(x, z) && !terraRoadAt(x, z) && !terraRailAt(x, z, 4) && !inGPZone(x - O.x, z - O.z, 3);
  const lineOk = (ax, az, bx, bz, ok) => { const L = Math.hypot(bx - ax, bz - az); for (let s = 0; s <= L; s += 2) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L; if (!ok(x, z)) return false; } return true; };

  // ---------- Wasserfälle: fließendes Wasser (Streifentextur) und Gischt ----------
  {
    const cv = document.createElement('canvas'); cv.width = 32; cv.height = 128; const cx = cv.getContext('2d');
    for (let y = 0; y < 128; y += 4) { cx.fillStyle = ['#b8dce6', '#ffffff', '#e2f4f8', '#8fc0cc'][(y * 7 + (y >> 3)) % 4]; cx.fillRect(0, y, 32, 4); }
    for (let i = 0; i < 40; i++) { cx.fillStyle = 'rgba(255,255,255,.9)'; cx.fillRect((i * 13) % 32, (i * 29) % 128, 2, 10); }
    const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 2);
    const fallMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
    const mistMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
    const lakes = terraLakes(), puffs = [];
    for (const F of WATERFALLS) {
      const L = lakes.find((q) => q.id === F.lake); if (!L) continue;
      const [nx, nz] = F.n, x = F.at[0] + O.x - nx * 0.7, z = F.at[1] + O.z - nz * 0.7, H = F.h - 0.2, rot = Math.atan2(nx, nz);
      for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(F.w * (1 - k * 0.2), H), fallMat); m.position.set(x + nx * k * 0.35, L.y + H / 2, z + nz * k * 0.35); m.rotation.set(-0.05 - k * 0.05, rot, 0, 'YXZ'); group.add(m); }
      for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), mistMat.clone()); group.add(m); puffs.push({ m, k: i, x: x + nx * 2, z: z + nz * 2, y: L.y, w: F.w, nx, nz }); }
    }
    ticks.push((dt, t) => {
      tex.offset.y = (t * 1.4) % 1;
      for (const P of puffs) { const u = (t * 0.3 + P.k / 6) % 1, side = (hash(P.k, 3) - 0.5) * P.w; P.m.position.set(P.x - P.nz * side + P.nx * u * 2, P.y + 0.4 + u * 3, P.z + P.nx * side + P.nz * u * 2); P.m.scale.setScalar(0.8 + u * 2.2); P.m.material.opacity = 0.45 * (1 - u); }
    });
  }

  // ---------- Herdentiere: wandern ruhig zwischen Zielen in ihrer Landschaft ----------
  function herd(draw, n, rect, speed, seed, spread = 8) {
    const [x0, z0, x1, z1] = rect.map((v, i) => v + (i % 2 ? O.z : O.x));
    const H = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, tx: 0, tz: 0, wait: 0 }; let k = 0;
    const pick = () => { for (let t = 0; t < 30; t++) { const x = x0 + 10 + hash(seed, k++) * (x1 - x0 - 20), z = z0 + 10 + hash(k++, seed) * (z1 - z0 - 20); if (landOk(x, z) && lineOk(H.x, H.z, x, z, landOk)) { H.tx = x; H.tz = z; return; } } H.tx = H.x; H.tz = H.z; };
    for (let t = 0; t < 40 && !landOk(H.x, H.z); t++) { H.x = x0 + hash(seed, t) * (x1 - x0); H.z = z0 + hash(t, seed) * (z1 - z0); }
    pick();
    const mem = Array.from({ length: n }, (_, i) => ({ g: mesh(draw), ox: (hash(seed + i, 3) - 0.5) * spread * 2, oz: (hash(seed + i, 4) - 0.5) * spread * 2, ph: hash(i, seed) * 6, x: H.x, z: H.z, yaw: 0 }));
    ticks.push((dt, t) => {
      if (H.wait > 0) H.wait -= dt;
      else { const dx = H.tx - H.x, dz = H.tz - H.z, d = Math.hypot(dx, dz); if (d < 2) { H.wait = 6 + hash(seed, t | 0) * 10; pick(); } else { H.x += dx / d * speed * dt; H.z += dz / d * speed * dt; } }
      for (const m of mem) {
        const tx = H.x + m.ox + Math.sin(t * 0.2 + m.ph) * 2, tz = H.z + m.oz + Math.cos(t * 0.17 + m.ph) * 2, dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz);
        const moving = d > 0.6, v = Math.min(d, speed * 1.4 * dt);
        if (moving) { const nx = m.x + dx / d * v, nz = m.z + dz / d * v; if (landOk(nx, nz)) { m.x = nx; m.z = nz; } let a = Math.atan2(dx, dz) - m.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); m.yaw += a * Math.min(1, dt * 3); }
        m.g.position.set(m.x, heightAt(m.x, m.z) + (moving ? Math.abs(Math.sin(t * 6 + m.ph)) * 0.06 : 0), m.z); m.g.rotation.y = m.yaw;
      }
    });
  }
  herd(giraffe, 4, [-545, -180, -440, -20], 1.6, 11, 10);
  herd(zebra, 9, [-545, -120, -440, 50], 2.0, 23, 9);
  herd(elephant, 4, [-545, -185, -440, 40], 1.2, 37, 7);
  herd(deer, 5, [-195, -505, -65, -400], 1.8, 41, 8);
  herd(deer, 4, [175, -550, 270, -480], 1.8, 43, 7);

  // ---------- Kamel-Karawane auf festem Rundweg durch das Canyonland ----------
  {
    const P = [[-535, -380], [-455, -382], [-445, -352], [-530, -346]].map(([x, z]) => G(x, z)), cum = [0];
    for (let i = 1; i <= P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i % P.length][0] - P[i - 1][0], P[i % P.length][1] - P[i - 1][1]));
    const tot = cum[cum.length - 1], at = (s) => { s = ((s % tot) + tot) % tot; let i = 1; while (cum[i] < s) i++; const a = P[i - 1], b = P[i % P.length], u = (s - cum[i - 1]) / (cum[i] - cum[i - 1]); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
    const cams = Array.from({ length: 6 }, (_, i) => mesh((b) => camel(b, i === 0)));
    ticks.push((dt, t) => { const s0 = t * 1.3; cams.forEach((g, i) => { const [x, z] = at(s0 - i * 3.6), [x2, z2] = at(s0 - i * 3.6 + 1); g.position.set(x, heightAt(x, z) + Math.abs(Math.sin(t * 4 + i)) * 0.05, z); g.rotation.y = Math.atan2(x2 - x, z2 - z); }); });
  }

  // ---------- Flamingos im Flachwasser des Deltas ----------
  {
    const spots = []; for (let x = 480; x < 556; x += 6) for (let z = 330; z < 430; z += 6) { const [gx, gz] = G(x, z); if (terraWater(gx, gz) === 'flach') spots.push([gx, gz]); }
    for (let i = 0; i < Math.min(12, spots.length); i++) {
      const [x, z] = spots[Math.floor(hash(i, 7) * spots.length)], g = mesh(flamingo), ph = hash(i) * 6, yaw = hash(i, 2) * 6.28;
      ticks.push((dt, t) => { const px = x + Math.sin(t * 0.1 + ph) * 1.5, pz = z + Math.cos(t * 0.08 + ph) * 1.5; g.position.set(px, terraWaterY(px, pz) - 0.35, pz); g.rotation.y = yaw + Math.sin(t * 0.3 + ph) * 0.8; });
    }
  }

  // ---------- Vögel: Papageien über dem Regenwald, Adler über dem Gebirge, Möwen an der Küste ----------
  function flock(cx, cz, R, hgt, n, col, wing, beak, scale, speed, seed) {
    const [gx, gz] = G(cx, cz);
    for (let i = 0; i < n; i++) {
      const { body, w } = birdParts(col[i % col.length], wing[i % wing.length], beak); const g = new THREE.Group(); g.add(body.build(mats));
      const wl = w.build(mats), wr = w.build(mats); wr.scale.x = -1; g.add(wl, wr); g.scale.setScalar(scale); group.add(g);
      const dir = seed % 2 ? 1 : -1;
      ticks.push((dt, t) => {
        const a = (t * speed + i * 0.25) * dir, r = R + Math.sin(t * 0.4 + i) * R * 0.15;
        g.position.set(gx + Math.cos(a) * r, hgt + Math.sin(t * 0.8 + i * 1.7) * 2 + i * 0.5, gz + Math.sin(a) * r);
        g.rotation.y = -a + (dir > 0 ? Math.PI : 0); const fl = Math.sin(t * (scale > 2 ? 3 : 12) + i * 2) * (scale > 2 ? 0.3 : 0.7); wl.rotation.z = fl; wr.rotation.z = -fl;
      });
    }
  }
  flock(470, -150, 40, 34, 7, [0xd83a2a, 0x2f6fd8, 0x3aa84a, 0xe8c030], [0x2f6fd8, 0xe8c030, 0xd83a2a], 0x1a1a1a, 1.4, 0.2, 1);
  flock(480, 60, 30, 30, 6, [0x3aa84a, 0xd83a2a], [0xe8c030, 0x2f6fd8], 0x1a1a1a, 1.4, 0.24, 2);
  flock(300, -230, 28, 30, 5, [0x1a1a1a], [0x1a1a1a], 0xf2a030, 1.6, 0.18, 3);   // Tukane
  flock(100, -470, 70, 62, 2, [0x5a3e24], [0x4a3220], 0xe8c040, 3.2, 0.07, 4);    // Adler
  flock(-480, -470, 60, 48, 2, [0x6a4a2a], [0x5a3a1e], 0xe8c040, 3.0, 0.06, 5);   // Adler über dem Canyon
  flock(40, 320, 45, 16, 6, [0xf2f2ee], [0xb8bcc0], 0xe8c040, 1.3, 0.22, 6);      // Möwen an der Promenade
  flock(255, 315, 35, 14, 5, [0xf2f2ee], [0xb8bcc0], 0xe8c040, 1.3, 0.26, 7);     // Möwen am Frachthafen

  // ---------- Boote: Segelboote wandern zwischen Wasserzielen, Flussboot auf dem Amazonas ----------
  const waterOk = (x, z) => { const w = terraWater(x, z); return w === 'meer' || w === 'flach'; };
  function sailer(rect, col, seed) {
    const [x0, z0, x1, z1] = rect.map((v, i) => v + (i % 2 ? O.z : O.x)), B = { x: 0, z: 0, tx: 0, tz: 0, yaw: 0 }; let k = 0;
    for (let t = 0; t < 60; t++) { B.x = x0 + hash(seed, t) * (x1 - x0); B.z = z0 + hash(t, seed) * (z1 - z0); if (waterOk(B.x, B.z)) break; }
    const ok = (x, z) => waterOk(x, z) && waterOk(x + 5, z) && waterOk(x - 5, z) && waterOk(x, z + 5) && waterOk(x, z - 5);
    const pick = () => { for (let t = 0; t < 40; t++) { const x = x0 + hash(seed, ++k) * (x1 - x0), z = z0 + hash(++k, seed) * (z1 - z0); if (ok(x, z) && lineOk(B.x, B.z, x, z, ok)) { B.tx = x; B.tz = z; return; } } B.tx = B.x; B.tz = B.z; };
    pick(); const g = mesh((b) => sailBoat(b, col));
    ticks.push((dt, t) => {
      const dx = B.tx - B.x, dz = B.tz - B.z, d = Math.hypot(dx, dz); if (d < 4) pick(); else { B.x += dx / d * 5 * dt; B.z += dz / d * 5 * dt; let a = Math.atan2(dx, dz) - B.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); B.yaw += a * Math.min(1, dt * 0.8); }
      g.position.set(B.x, 0.25 + Math.sin(t * 1.4 + seed) * 0.08, B.z); g.rotation.set(Math.sin(t * 1.1 + seed) * 0.04, B.yaw, Math.sin(t * 0.9 + seed) * 0.08);
    });
  }
  sailer([-150, 330, 230, 375], 0xc0392b, 1); sailer([-150, 330, 230, 375], 0x2f6fd8, 2);
  sailer([200, 400, 556, 556], 0xe8c030, 3); sailer([200, 400, 556, 556], 0x3aa84a, 4); sailer([-556, 380, -200, 556], 0xf2f2ee, 5);
  {
    const P = [[395, 100], [405, 145], [415, 190], [445, 260], [490, 320]].map(([x, z]) => G(x, z)), cum = [0];
    for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const tot = cum[cum.length - 1], g = mesh(riverBoat);
    ticks.push((dt, t) => { const u = (t * 3) % (tot * 2), s = u < tot ? u : tot * 2 - u, dir = u < tot ? 1 : -1; let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const a = P[i - 1], b = P[i], f = (s - cum[i - 1]) / (cum[i] - cum[i - 1]); const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f;
      g.position.set(x, terraWaterY(x, z) + 0.1 + Math.sin(t * 2) * 0.04, z); g.rotation.y = Math.atan2((b[0] - a[0]) * dir, (b[1] - a[1]) * dir); });
  }
  // Delfine springen vor der Küste
  for (let i = 0; i < 3; i++) {
    const [cx, cz] = G(220 + i * 8, 430 + i * 6), g = mesh(dolphin), ph = i * 1.3;
    ticks.push((dt, t) => { const T = 7, u = ((t + ph) % T) / T, jump = u < 0.25 ? Math.sin(u / 0.25 * Math.PI) : 0, a = (t * 0.25 + ph); g.visible = jump > 0.02;
      g.position.set(cx + Math.cos(a) * 16, 0.15 + jump * 2.6 - 0.8, cz + Math.sin(a) * 16); g.rotation.set(Math.cos(u / 0.25 * Math.PI) * 0.8, -a, 0); });
  }

  return {
    group,
    update(dt, t, cam) { group.visible = cam.dist < 520; if (!group.visible) return; for (const f of ticks) f(Math.min(dt, 0.1), t, cam); },
  };
}
