// Welt 7 Amazonas-Dschungel: Wasserfall vom Tafelberg, Flussboote, Papageien, Tukane, Affen, Kaimane, Regen und Nebel.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { riverX, riverHalf, coastZ, heightAt, roadAt, TEPUI } from './map.js';

const SEA = 0.15;
const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const stripeTex = (cols, w = 32, h = 128, streak = 26) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = cols[0]; g.fillRect(0, 0, w, h);
  for (let i = 0; i < streak; i++) { g.fillStyle = cols[1 + (i % (cols.length - 1))]; g.globalAlpha = 0.35 + hash(i) * 0.5; g.fillRect(Math.floor(hash(i, 1) * w), Math.floor(hash(i, 2) * h), 1 + Math.floor(hash(i, 3) * 3), 10 + hash(i, 4) * 30); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const dot = (inner, outer) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };

function longBoat(b, col, cargo) {
  b.box(0, -0.4, 0, 1.6, 0.9, 9, 0x6a4a2a); b.box(0, -0.2, 5, 1, 0.8, 1.2, 0x6a4a2a); b.box(0, 0.5, 0, 1.7, 0.15, 9, col);
  for (let k = 0; k < 4; k++) b.box((k % 2 ? 0.35 : -0.35), 0.5, -2 + k * 1.1, 0.7, 0.6, 0.9, cargo[k % cargo.length]);
  b.box(0, 0.5, -3.7, 0.5, 1, 0.5, 0x3a3a3a); b.box(0, 1, -3.7, 0.55, 0.6, 0.5, 0xf2e6cc);   // Bootsmann
  for (const x of [-0.7, 0.7]) for (const z of [-1.6, 2]) b.box(x, 0.6, z, 0.1, 1.5, 0.1, 0x5a3e24);
  b.box(0, 2.1, 0.2, 1.9, 0.12, 4.6, 0xc8a860);
  b.box(0, -0.2, -4.8, 0.3, 0.3, 1.2, 0x2a2a2a);
}
function bird(col, beak, wing2) {
  const body = new VB(); body.at(0, 0, 0, 0, 1);
  body.box(0, 0, 0, 0.32, 0.3, 0.8, col); body.box(0, 0.12, 0.42, 0.26, 0.26, 0.26, col); body.box(0, 0.12, 0.62, 0.12, 0.12, beak ? 0.34 : 0.16, beak ?? 0xe8d040);
  body.box(0, 0.02, -0.55, 0.2, 0.06, 0.5, wing2 ?? col);
  const w = new VB(); w.at(0, 0, 0, 0, 1); w.box(0.45, 0.12, 0, 0.7, 0.05, 0.42, wing2 ?? col); w.box(0.95, 0.12, -0.05, 0.35, 0.05, 0.3, col);
  return { body, w };
}
function monkey(b) {
  b.box(0, 0.6, 0, 0.5, 0.6, 0.4, 0x5a3a22); b.box(0, 1.2, 0.05, 0.42, 0.4, 0.38, 0x5a3a22); b.box(0, 1.2, 0.25, 0.3, 0.26, 0.05, 0xd8b088);
  for (const x of [-0.22, 0.22]) { b.box(x, 0, 0, 0.14, 0.6, 0.14, 0x4a2e1a); b.box(x * 1.6, 0.7, 0, 0.12, 0.5, 0.12, 0x4a2e1a); }
  b.box(0, 0.6, -0.4, 0.08, 0.08, 0.7, 0x4a2e1a, 'm', { tilt: 0.6 });
}
function caiman(b) {
  b.box(0, 0, 0, 0.9, 0.35, 2.4, 0x3a4a2a); b.box(0, 0, 1.6, 0.6, 0.28, 1.2, 0x3a4a2a); b.box(0, 0.25, 1.4, 0.5, 0.15, 0.3, 0x4a5a32);
  for (const x of [-0.3, 0.3]) b.box(x, 0.32, 1.55, 0.12, 0.1, 0.12, 0xd8c040);
  for (let k = 0; k < 6; k++) b.box(0, 0.33, -0.8 + k * 0.4, 0.5, 0.08, 0.15, 0x2a3a1e);
  for (const [x, z] of [[-0.55, 0.7], [0.55, 0.7], [-0.55, -0.7], [0.55, -0.7]]) b.box(x, -0.1, z, 0.3, 0.2, 0.4, 0x2a3a1e);
}

/** Schauer in 3-Stunden-Blöcken, etwa jeder vierte Block (deterministisch je Spieltag) */
export const rainAt = (day, hf) => { const blk = Math.floor((day * 24 + hf) / 3), u = ((day * 24 + hf) / 3) % 1; return hash(blk, 11) < 0.27 ? Math.min(1, Math.min(u, 1 - u) * 6) : 0; };

export function createJungleLife(mats, scene, world) {
  const group = new THREE.Group(); scene.add(group);
  const ticks = [];

  // ---------- Wasserfall: Kante des Tafelbergs am Flussanfang ----------
  {
    const xr = riverX(-187), half = riverHalf(-186);
    let zc = -200; for (let z = -205; z < -185; z += 0.5) { if (heightAt(xr, z) < TEPUI.y - 1.5) { zc = z - 0.6; break; } }
    const wTex = stripeTex(['#b8d8e0', '#ffffff', '#e0f4f8', '#8ab0b8']); wTex.repeat.set(3, 2);
    const fallMat = new THREE.MeshBasicMaterial({ map: wTex, transparent: true, opacity: 0.88, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
    const H = TEPUI.y + 0.4 - SEA;
    for (let k = 0; k < 3; k++) {   // drei Stufen leicht versetzt, wirkt voller
      const m = new THREE.Mesh(new THREE.PlaneGeometry(half * 2 * (1 - k * 0.12), H), fallMat);
      m.position.set(xr + (k - 1) * 1.5, SEA + H / 2, zc + 0.6 + k * 0.7); m.rotation.x = -0.06 - k * 0.04; group.add(m);
    }
    // Fluss oben auf dem Tafelberg
    const topTex = stripeTex(['#5a4a2a', '#7a6a42', '#a8946a'], 32, 128, 18); topTex.repeat.set(2, 6);
    const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.25, metalness: 0.05 });
    const pts = []; for (let z = TEPUI.z0 + 6; z <= zc + 1; z += 4) pts.push([riverX(z) + Math.sin(z / 14) * 3, z]);
    for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); const m = new THREE.Mesh(new THREE.PlaneGeometry(half * 1.4, L + 0.6), topMat); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(bx - ax, bz - az); m.position.set((ax + bx) / 2, TEPUI.y + 0.12, (az + bz) / 2); group.add(m); }
    // Gischt unten
    const mist = new THREE.MeshBasicMaterial({ map: dot('rgba(255,255,255,.85)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, toneMapped: false });
    const puffs = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mist); group.add(m); return { m, k: i }; });
    ticks.push((dt, t, cam) => {
      wTex.offset.y = (t * 1.6) % 1; topTex.offset.y = (t * 0.25) % 1;
      for (const P of puffs) { const u = (t * 0.35 + P.k / 14) % 1; P.m.position.set(xr + (hash(P.k) - 0.5) * half * 2, SEA + 1 + u * 7, zc + 2 + hash(P.k, 2) * 6); const sc = 4 + u * 9; P.m.scale.set(sc, sc, 1); P.m.material.opacity = 0.7 * (1 - u); P.m.quaternion.copy(cam.quaternion); }
    });
  }

  // ---------- Flussboote zwischen den Brücken ----------
  {
    const zEnd = coastZ(riverX(100)) - 6, stretches = []; let z0 = -182, wasRoad = false;
    for (let z = -182; z < zEnd; z += 1) { const road = !!roadAt(riverX(z), z) || !!roadAt(riverX(z) + 3, z) || !!roadAt(riverX(z) - 3, z); if (road && !wasRoad) { if (z - 6 > z0) stretches.push([z0, z - 8]); } if (!road && wasRoad) z0 = z + 8; wasRoad = road; }
    if (zEnd > z0 + 20) stretches.push([z0, zEnd]);
    for (const S of stretches) S[1] = Math.min(S[1], 30);   // nicht ins Hafengebiet (Frachter, Anleger)
    for (let i = stretches.length - 1; i >= 0; i--) if (stretches[i][1] - stretches[i][0] < 25) stretches.splice(i, 1);
    stretches.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
    const cargo = [[0xc8a860, 0x6a8a3a], [0x8a5a3a, 0xc8a860], [0x3a7a5a, 0xe8d8b0]];
    stretches.slice(0, 3).forEach((S, k) => {
      for (let j = 0; j < 2; j++) {
        const v = new VB(); v.at(0, 0, 0, 0, 1); longBoat(v, [0x2f7a8a, 0xc05a3a, 0xe8b040, 0x3a6ab0][(k + j) % 4], cargo[(k + j) % 3]);
        const g = v.build(mats); g.scale.setScalar(1.25); group.add(g);
        const side = j ? 0.2 / 0.4 : -0.15 / 0.4, L = S[1] - S[0];   // Flussmitte: die Ufer bleiben frei für Anleger
        ticks.push((dt, t) => {
          const per = L / 3 * 2, u = ((t / 3 + k * 37 + j * L / 3) % per) / per, fwd = u < 0.5, e = fwd ? u * 2 : 2 - u * 2;
          const z = S[0] + L * e, x = riverX(z) + side * riverHalf(z) * 0.4;
          const z2 = z + (fwd ? 1 : -1), x2 = riverX(z2) + side * riverHalf(z2) * 0.4;
          g.position.set(x, SEA + Math.sin(t * 2 + k) * 0.05, z); g.rotation.y = Math.atan2(x2 - x, z2 - z); g.rotation.z = Math.sin(t * 1.3 + j) * 0.03;
        });
      }
    });
  }

  // ---------- Vögel: Papageien-Schwärme und Tukane ----------
  {
    const kinds = [[0xd8302a, 0xe8d040, 0x2f6fc0], [0x2f9a3a, 0xe8d040, 0xd8302a], [0x2f6fc0, 0x2a2a2a, 0xf0c030], [0x1d1d1d, 0xf08a1a, 0x1d1d1d]];
    for (let f = 0; f < 5; f++) {
      const K = kinds[f % kinds.length], tou = f % kinds.length === 3, n = tou ? 2 : 5;
      const cx = -200 + hash(f, 1) * 400, cz = -170 + hash(f, 2) * 280, R = 30 + hash(f, 3) * 40, hgt = 26 + hash(f, 4) * 14;
      for (let i = 0; i < n; i++) {
        const { body, w } = bird(K[0], K[1], K[2]); const g = new THREE.Group(); g.add(body.build(mats));
        const wl = w.build(mats), wr = w.build(mats); wr.scale.x = -1; g.add(wl, wr); g.scale.setScalar(tou ? 1.5 : 1.3); group.add(g);
        ticks.push((dt, t) => {
          const a = t * (0.18 + hash(f) * 0.08) * (f % 2 ? 1 : -1) + i * 0.22, r = R + Math.sin(t * 0.5 + i) * 4;
          g.position.set(cx + Math.cos(a) * r, hgt + Math.sin(t * 0.9 + i * 1.7) * 2 + i * 0.6, cz + Math.sin(a) * r);
          g.rotation.y = -a + (f % 2 ? 0 : Math.PI); const fl = Math.sin(t * (tou ? 9 : 14) + i * 2) * 0.7; wl.rotation.z = fl; wr.rotation.z = -fl;
        });
      }
    }
  }

  // ---------- Affen: springen zwischen benachbarten Baumkronen ----------
  {
    const C = world.canopy ?? [], used = new Set();
    for (let m = 0, tries = 0; m < 14 && tries < 400 && C.length > 1; tries++) {
      const a = C[Math.floor(hash(tries, 7) * C.length)]; if (used.has(a)) continue;
      const b = C.reduce((best, c) => (c !== a && Math.hypot(c.x - a.x, c.z - a.z) < 16 && (!best || Math.hypot(c.x - a.x, c.z - a.z) < Math.hypot(best.x - a.x, best.z - a.z)) ? c : best), null);
      if (!b) continue; used.add(a); m++;
      const v = new VB(); v.at(0, 0, 0, 0, 1); monkey(v); const g = v.build(mats); g.scale.setScalar(1.3); group.add(g);
      const ph = hash(m, 9) * 10;
      ticks.push((dt, t) => {
        const c = (t / 5 + ph) % 2, from = c < 1 ? a : b, to = c < 1 ? b : a, u = c % 1;
        if (u < 0.75) { const s = Math.sin(t * 3 + m) * 0.4; g.position.set(from.x + s, from.top, from.z); g.rotation.y = Math.atan2(to.x - from.x, to.z - from.z) + Math.sin(t * 0.7) * 0.6; g.scale.y = 1.3 * (1 + Math.abs(Math.sin(t * 6 + m)) * 0.06); }
        else { const e = (u - 0.75) / 0.25; g.position.set(from.x + (to.x - from.x) * e, from.top + (to.top - from.top) * e + Math.sin(e * Math.PI) * 5, from.z + (to.z - from.z) * e); g.rotation.y = Math.atan2(to.x - from.x, to.z - from.z); }
      });
    }
  }

  // ---------- Kaimane: liegen am Ufer, gleiten ab und zu ins Wasser ----------
  for (let k = 0; k < 8; k++) {
    const z = -160 + k * 34 + hash(k) * 10; if (z > coastZ(riverX(z)) - 10 || roadAt(riverX(z), z) || (z > 36 && z < 100)) continue;   // nicht am Flusshafen und an den Anlegern
    const side = k % 2 ? 1 : -1, xb = riverX(z) + side * (riverHalf(z) + 1.2), xw = riverX(z) + side * (riverHalf(z) - 3);
    const v = new VB(); v.at(0, 0, 0, 0, 1); caiman(v); const g = v.build(mats); g.scale.setScalar(1.4); group.add(g);
    const yb = Math.max(SEA, heightAt(xb, z)), yaw = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    ticks.push((dt, t) => {
      const c = (t / 20 + k * 0.37) % 1, inW = c > 0.55 && c < 0.85, e = c < 0.55 ? 0 : c < 0.62 ? (c - 0.55) / 0.07 : c < 0.85 ? 1 : 1 - (c - 0.85) / 0.15;
      g.position.set(xb + (xw - xb) * e, yb + (SEA - 0.25 - yb) * e, z + Math.sin(t * 0.2 + k) * (inW ? 2 : 0)); g.rotation.y = yaw + (e > 0.5 ? Math.PI : 0) * 0;
    });
  }

  // ---------- Regen und Morgennebel ----------
  const NR = 1600, rp = new Float32Array(NR * 6), seed = new Float32Array(NR * 3);
  for (let i = 0; i < NR; i++) { seed[i * 3] = Math.random(); seed[i * 3 + 1] = Math.random(); seed[i * 3 + 2] = Math.random(); }
  const rgeo = new THREE.BufferGeometry(); rgeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rmat = new THREE.LineBasicMaterial({ color: 0xc8dce0, transparent: true, opacity: 0.0, depthWrite: false });
  const rain = new THREE.LineSegments(rgeo, rmat); rain.frustumCulled = false; scene.add(rain);
  const fogTex = dot('rgba(240,248,240,.9)', 'rgba(240,248,240,0)');
  const fogMat = new THREE.MeshBasicMaterial({ map: fogTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const banks = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fogMat); m.rotation.x = -Math.PI / 2; group.add(m); return { m, x: -230 + hash(i, 5) * 460, z: -180 + hash(i, 6) * 300, s: 60 + hash(i, 8) * 70 }; });
  /** Schauer in 3-Stunden-Blöcken, etwa jeder vierte Block (deterministisch je Spieltag) */
  let rainNow = 0;
  function update(dt, t, day, hf, cam, camera) {
    for (const f of ticks) f(dt, t, camera);
    // Regen um den Blickpunkt
    const target = rainAt(day, hf); rainNow += (target - rainNow) * Math.min(1, dt * 0.8);
    rain.visible = rainNow > 0.02; rmat.opacity = 0.55 * rainNow;
    if (rain.visible) {
      const span = Math.min(170, 40 + cam.dist * 0.75), top = 30 + cam.dist * 0.25, n = Math.floor(NR * Math.min(1, 0.3 + rainNow));
      for (let i = 0; i < NR; i++) {
        const o = i * 6; if (i >= n) { rp[o + 1] = rp[o + 4] = -99; continue; }
        const x = cam.x + (seed[i * 3] - 0.5) * span * 2, z = cam.z + (seed[i * 3 + 1] - 0.5) * span * 2, y = ((top - (t * 34 + seed[i * 3 + 2] * top)) % top + top) % top;
        rp[o] = x; rp[o + 1] = y; rp[o + 2] = z; rp[o + 3] = x - 0.15; rp[o + 4] = y + 1.6; rp[o + 5] = z - 0.2;
      }
      rgeo.attributes.position.needsUpdate = true;
    }
    // Nebel über den Baumkronen: morgens dicht, bei Regen etwas mehr
    const morning = hf >= 4.5 && hf < 10 ? Math.sin((hf - 4.5) / 5.5 * Math.PI) : 0;
    fogMat.opacity = Math.min(0.5, morning * 0.45 + rainNow * 0.15);
    for (const B of banks) { B.m.visible = fogMat.opacity > 0.02; B.m.position.set(B.x + Math.sin(t * 0.02 + B.s) * 20, 14 + (B.s % 7), B.z); B.m.scale.set(B.s, B.s * 0.7, 1); }
    return rainNow;
  }
  return { group, update, rainAt };
}
