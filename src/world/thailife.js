// Welt 9 Koh Sawan: Leben auf den Inseln – Longtail-Boote, Wasserbüffel und Reiher in den Reisfeldern,
// Affen an den Kalkfelsen, ein Elefant mit Mahut, Nashornvögel, Schmetterlinge am Tempel und Jade Palace.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { heightAt, waterAt, roadAt, paddyAt, THAI, ROADS, PADS_THAI } from './map.js';

const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

function buffalo(b) {
  const C = 0x4a4a50, D = 0x3a3a40;
  for (const [x, z] of [[-0.4, 0.8], [0.4, 0.8], [-0.4, -0.8], [0.4, -0.8]]) b.box(x, 0, z, 0.3, 0.9, 0.3, D);
  b.box(0, 0.8, 0, 1.1, 1.0, 2.2, C); b.box(0, 1.1, 1.35, 0.6, 0.6, 0.7, C);
  for (const s of [-1, 1]) { b.box(s * 0.55, 1.55, 1.3, 0.6, 0.14, 0.14, 0xd8d0c0); b.box(s * 0.85, 1.7, 1.2, 0.14, 0.14, 0.4, 0xd8d0c0); }
  b.box(0, 0.9, -1.2, 0.08, 0.6, 0.08, D);
}
function egret(b) { b.box(0, 0, 0, 0.05, 0.6, 0.05, 0x2a2a2a); b.box(0, 0.6, 0, 0.26, 0.28, 0.5, 0xf6f6f2); b.box(0, 0.85, 0.22, 0.07, 0.4, 0.07, 0xf6f6f2); b.box(0, 1.22, 0.3, 0.1, 0.1, 0.2, 0xf6f6f2); b.box(0, 1.2, 0.45, 0.04, 0.04, 0.22, 0xe8c030); }
function monkey(b) {
  b.box(0, 0.35, 0, 0.32, 0.36, 0.26, 0x8a6a48); b.box(0, 0.72, 0.04, 0.26, 0.24, 0.24, 0x8a6a48); b.box(0, 0.72, 0.17, 0.18, 0.15, 0.04, 0xd8b088);
  for (const x of [-0.13, 0.13]) b.box(x, 0, 0, 0.09, 0.38, 0.09, 0x6a4e34); b.box(0, 0.4, -0.25, 0.05, 0.05, 0.45, 0x6a4e34, 'm', { tilt: 0.7 });
}
function elephant(b) {
  const C = 0x7a7874;
  for (const [x, z] of [[-0.5, 0.75], [0.5, 0.75], [-0.5, -0.75], [0.5, -0.75]]) b.box(x, 0, z, 0.45, 1.2, 0.45, 0x66645f);
  b.box(0, 1.1, 0, 1.4, 1.5, 2.3, C); b.box(0, 1.8, 1.35, 1.0, 1.0, 0.8, C); for (const s of [-1, 1]) b.box(s * 0.62, 1.6, 1.2, 0.1, 0.8, 0.6, 0x66645f);
  b.box(0, 0.6, 1.85, 0.26, 1.3, 0.26, C);
  b.box(0, 2.6, 0, 1.2, 0.2, 1.2, 0xc0392b); b.box(0, 2.6, 0, 1.25, 0.08, 1.25, 0xe8c030);   // Sitzdecke
  b.box(0, 2.85, 1.0, 0.36, 0.5, 0.3, 0xe86a2a); b.box(0, 3.45, 1.0, 0.26, 0.26, 0.26, 0xc89a72); b.box(0, 3.72, 1.0, 0.6, 0.12, 0.6, 0xd8c890);   // Mahut mit Hut
}
function longtail(b, col) {
  b.box(0, -0.35, 0, 1.3, 0.75, 8, 0x8a5a34); b.box(0, 0.1, 4.2, 0.6, 1.1, 0.8, 0x8a5a34, 'm', { tilt: -0.5 }); b.box(0, 0.4, 0, 1.4, 0.12, 7.6, col);
  b.box(0, 0.9, 4.4, 0.5, 0.3, 0.3, 0xe86a9a); b.box(0, 1.1, 4.3, 0.4, 0.2, 0.2, 0x3aa84a);   // Bänder am Bug
  b.box(0, 0.5, -1, 1.2, 0.1, 2.6, 0x2a6fc0); for (const x of [-0.55, 0.55]) b.box(x, 0.5, -1, 0.08, 1.2, 0.08, 0x5a3e24); b.box(0, 1.7, -1, 1.3, 0.08, 2.8, 0x2a6fc0);
  b.box(0, 0.4, -4, 0.5, 0.5, 0.7, 0x3a3a3a); b.box(0, 0.15, -6, 0.1, 0.1, 3.6, 0x6a6a6a, 'm', { tilt: 0.12 });
  b.box(0, 0.5, -3.3, 0.36, 0.7, 0.3, 0xf2f2ee); b.box(0, 1.2, -3.3, 0.28, 0.28, 0.28, 0xc89a72); b.box(0, 1.45, -3.3, 0.5, 0.1, 0.5, 0xd8c890);
}
function birdParts(col, wing, beak) {
  const body = new VB(); body.at(0, 0, 0, 0, 1); body.box(0, 0, 0, 0.32, 0.3, 0.8, col); body.box(0, 0.12, 0.42, 0.26, 0.26, 0.26, col); body.box(0, 0.16, 0.66, 0.14, 0.18, 0.36, beak); body.box(0, 0.02, -0.55, 0.2, 0.06, 0.5, wing);
  const w = new VB(); w.at(0, 0, 0, 0, 1); w.box(0.45, 0.12, 0, 0.7, 0.05, 0.42, wing); w.box(0.95, 0.12, -0.05, 0.35, 0.05, 0.3, 0xf2f2ee);
  return { body, w };
}

import { inHarbor, HARBOR_ROUTES, harborBoat } from './thaiharbor.js';
export function createThaiLife(mats, scene) {
  const group = new THREE.Group(); group.name = 'thaileben'; scene.add(group);
  const ticks = [];
  const mesh = (draw, shadow = true) => { const b = new VB(); b.at(0, 0, 0, 0, 1); draw(b); const g = b.build(mats); g.name = 'tier'; g.traverse((m) => { if (m.isMesh) { m.castShadow = shadow; m.receiveShadow = false; } }); group.add(g); return g; };
  const lineOk = (ax, az, bx, bz, ok) => { const L = Math.hypot(bx - ax, bz - az); for (let s = 0; s <= L; s += 2) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L; if (!ok(x, z)) return false; } return true; };
  function wanderer(g, rect, ok, speed, seed, yOf, turn = 3) {
    const [x0, z0, x1, z1] = rect, A = { x: 0, z: 0, tx: 0, tz: 0, yaw: hash(seed) * 6, wait: 0 }; let k = 0;
    for (let t = 0; t < 200; t++) { A.x = x0 + hash(seed, t) * (x1 - x0); A.z = z0 + hash(t, seed) * (z1 - z0); if (ok(A.x, A.z)) break; }
    const pick = () => { for (let t = 0; t < 40; t++) { const x = x0 + hash(seed, ++k) * (x1 - x0), z = z0 + hash(++k, seed) * (z1 - z0); if (ok(x, z) && lineOk(A.x, A.z, x, z, ok)) { A.tx = x; A.tz = z; return; } } A.tx = A.x; A.tz = A.z; };
    pick();
    ticks.push((dt, t) => {
      if (A.wait > 0) A.wait -= dt;
      else { const dx = A.tx - A.x, dz = A.tz - A.z, d = Math.hypot(dx, dz); if (d < 1.5) { A.wait = 2 + hash(seed, k) * 8; pick(); } else { A.x += dx / d * speed * dt; A.z += dz / d * speed * dt; let a = Math.atan2(dx, dz) - A.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); A.yaw += a * Math.min(1, dt * turn); } }
      g.position.set(A.x, yOf(A.x, A.z, t, A.wait <= 0), A.z); g.rotation.y = A.yaw;
    });
  }
  // ---------- Longtail-Boote: fahren zwischen den Inseln ----------
  const sea = (x, z) => !inHarbor(x, z, 5) && !!waterAt(x, z) && !!waterAt(x + 4, z) && !!waterAt(x - 4, z) && !!waterAt(x, z + 4) && !!waterAt(x, z - 4) && !roadAt(x, z);
  [0xc0392b, 0x2f6fd8, 0xe8c030, 0x3aa84a, 0xe86a9a, 0x8a4ab0].forEach((c, i) => {
    const g = mesh((b) => longtail(b, c)); wanderer(g, [-270, -270, 275, 275], sea, 7, 100 + i, (x, z, t) => 0.2 + Math.sin(t * 2 + i) * 0.06, 1.2);
  });
  // ---------- Wasserbüffel und Reiher in den Reisfeldern ----------
  const paddy = (x, z) => paddyAt(x, z) && !waterAt(x, z);
  const T = THAI.terrace;
  for (let i = 0; i < 5; i++) { const g = mesh(buffalo); wanderer(g, [T[0], T[1], T[2], T[3]], paddy, 0.8, 200 + i, (x, z, t, mv) => heightAt(x, z) + (mv ? Math.abs(Math.sin(t * 4 + i)) * 0.04 : 0)); }
  for (let i = 0; i < 10; i++) { const g = mesh(egret, false); wanderer(g, [T[0], T[1], T[2], T[3]], paddy, 0.5, 300 + i, (x, z) => heightAt(x, z)); }
  // ---------- Affen am Fuß der Kalkfelsen ----------
  THAI.karst.filter((k) => k[2] >= 8).slice(0, 7).forEach(([kx, kz, r], j) => {
    for (let i = 0; i < 3; i++) {
      const g = mesh(monkey, false), ph = hash(j, i) * 6.28, R = r + 1.6 + hash(i, j) * 2;
      ticks.push((dt, t) => { const a = ph + Math.sin(t * 0.15 + i) * 1.2, x = kx + Math.cos(a) * R, z = kz + Math.sin(a) * R; if (waterAt(x, z)) { g.visible = false; return; } g.visible = true;
        g.position.set(x, heightAt(x, z) + Math.max(0, Math.sin(t * 3 + i * 2)) * 0.3, z); g.rotation.y = -a + (Math.cos(t * 0.15 + i) > 0 ? 0 : Math.PI); });
    }
  });
  // ---------- Fischerboote: fahren aus dem Hafen in den Kanal und zurück ----------
  HARBOR_ROUTES.forEach((R, i) => {
    const g = mesh((b) => harborBoat(b, [0xe8c030, 0x3aa84a][i])), cum = [0];
    for (let k = 1; k < R.length; k++) cum.push(cum[k - 1] + Math.hypot(R[k][0] - R[k - 1][0], R[k][1] - R[k - 1][1]));
    const tot = cum[cum.length - 1];
    ticks.push((dt, t) => { const per = tot / 5 + 20, u = (t + i * per * 0.9) % (per * 2), s = Math.min(tot, Math.max(0, (u < per ? u : per * 2 - u) - 10) * 5), dir = u < per ? 1 : -1; let k = 1; while (k < cum.length - 1 && cum[k] < s) k++;
      const a = R[k - 1], b = R[k], f = (s - cum[k - 1]) / (cum[k] - cum[k - 1]); g.position.set(a[0] + (b[0] - a[0]) * f, 0.2 + Math.sin(t * 2 + i) * 0.05, a[1] + (b[1] - a[1]) * f); g.rotation.y = Math.atan2((b[0] - a[0]) * dir, (b[1] - a[1]) * dir); });
  });
  // ---------- Elefant mit Mahut auf dem Lehmweg (hin und zurück) ----------
  {
    const P = ROADS[5]?.p ?? [[-72, -56], [-118, -116]], cum = [0];
    for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const tot = cum[cum.length - 1], g = mesh(elephant);
    ticks.push((dt, t) => { const u = (t * 0.9) % (tot * 2), s = u < tot ? u : tot * 2 - u, dir = u < tot ? 1 : -1; let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
      const a = P[i - 1], b = P[i], f = (s - cum[i - 1]) / (cum[i] - cum[i - 1]), nx = (b[1] - a[1]) / (cum[i] - cum[i - 1]), nz = -(b[0] - a[0]) / (cum[i] - cum[i - 1]), x = a[0] + (b[0] - a[0]) * f + nx * 1.6 * dir, z = a[1] + (b[1] - a[1]) * f + nz * 1.6 * dir;
      g.position.set(x, heightAt(x, z) + Math.abs(Math.sin(t * 2.2)) * 0.05, z); g.rotation.y = Math.atan2((b[0] - a[0]) * dir, (b[1] - a[1]) * dir); });
  }
  // ---------- Nashornvögel über dem Wald, Möwen am Hafen ----------
  function flock(cx, cz, R, hgt, n, col, wing, beak, scale, speed, seed) {
    for (let i = 0; i < n; i++) {
      const { body, w } = birdParts(col, wing, beak), g = new THREE.Group(); g.add(body.build(mats)); const wl = w.build(mats), wr = w.build(mats); wr.scale.x = -1; g.add(wl, wr); g.scale.setScalar(scale); group.add(g);
      const dir = seed % 2 ? 1 : -1;
      ticks.push((dt, t) => { const a = (t * speed + i * 0.3) * dir, r = R + Math.sin(t * 0.4 + i) * R * 0.15; g.position.set(cx + Math.cos(a) * r, hgt + Math.sin(t * 0.8 + i * 1.7) * 2 + i * 0.5, cz + Math.sin(a) * r);
        g.rotation.y = -a + (dir > 0 ? Math.PI : 0); const fl = Math.sin(t * 7 + i * 2) * 0.6; wl.rotation.z = fl; wr.rotation.z = -fl; });
    }
  }
  flock(-200, -80, 40, 30, 4, 0x1a1a1a, 0x1a1a1a, 0xe8c030, 1.8, 0.15, 1);
  flock(150, -160, 45, 34, 4, 0x1a1a1a, 0x1a1a1a, 0xe8a030, 1.8, 0.13, 2);
  flock(220, 140, 35, 16, 5, 0xf2f2ee, 0xb8bcc0, 0xe8c040, 1.3, 0.24, 3);
  // ---------- Schmetterlinge am Tempel und am Jade Palace ----------
  const bfCols = [0xe8c030, 0xe86a9a, 0x2f8ad8, 0xf2f2ee, 0xe8762a];
  for (const P of [PADS_THAI.tempel, PADS_THAI.jade]) for (let i = 0; i < 9; i++) {
    const g = mesh((b) => { b.box(-0.16, 0, 0, 0.3, 0.02, 0.26, bfCols[i % 5]); b.box(0.16, 0, 0, 0.3, 0.02, 0.26, bfCols[i % 5]); b.box(0, 0, 0, 0.05, 0.05, 0.22, 0x1a1a1a); }, false);
    const cx = P.x0 + hash(i, 1) * (P.x1 - P.x0), cz = P.z0 + hash(i, 2) * (P.z1 - P.z0), ph = hash(i, 3) * 6;
    ticks.push((dt, t) => { const x = cx + Math.sin(t * 0.5 + ph) * 3, z = cz + Math.cos(t * 0.37 + ph) * 3; g.position.set(x, heightAt(x, z) + 1.2 + Math.sin(t * 2 + ph) * 0.4, z); g.rotation.y = t * 0.6 + ph; g.scale.set(1, 1, 0.4 + Math.abs(Math.sin(t * 16 + ph)) * 0.6); });
  }
  return { group, update(dt, t, cam) { group.visible = cam.dist < 420; if (!group.visible) return; for (const f of ticks) f(Math.min(dt, 0.1), t, cam); } };
}
