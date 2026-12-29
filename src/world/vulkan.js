// Welt 12 Porto Vesta: Darstellung des Monte Vesta als Naturereignis (Phasen aus sim/vesta.js).
// Rauch und Asche als Würfel-Wolken (ein InstancedMesh), glühende Lavabrocken, Lavaströme entlang der
// natürlichen Rinnen (wachsen während des Ausbruchs, erkalten danach zu dunklem Fels und bleiben liegen),
// Ascheregen um die Kamera, Glut im Krater, Beben, Grollen; danach Sperren, Rettungswagen und Aufräumtrupps.
// Alles mit fester Obergrenze an Instanzen, damit es auch auf dem Handy flüssig bleibt.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { heightAt } from './map.js';
import { flowsOf, r01, clamp, lerp, CX, CZ, SEG } from './vestaflow.js';
import * as NP from './napoli.js';
import { vestaPhase } from '../sim/vesta.js';
import { rumbleSound, boomSound } from '../ui/sound.js';

export function createVesta(mats, scene, world) {
  const root = new THREE.Group(); root.name = 'vesta'; scene.add(root);
  const g = (x, z) => world.ground(x, z);
  const CRATER_Y = heightAt(CX, CZ) + 1, RIM_Y = 70, box = new THREE.BoxGeometry(1, 1, 1);
  const tmp = new THREE.Object3D(), col = new THREE.Color();

  // ---------- Lavaströme ----------
  const MAXHOT = 3 * SEG, MAXCOLD = 4 * 3 * SEG;
  const hotMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const hot = new THREE.InstancedMesh(box, hotMat, MAXHOT); hot.frustumCulled = false; hot.count = 0; root.add(hot);
  const cold = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), MAXCOLD); cold.frustumCulled = false; cold.count = 0; cold.receiveShadow = true; root.add(cold);
  const flowCache = new Map(), flows = (k) => { let f = flowCache.get(k); if (!f) flowCache.set(k, (f = flowsOf(k))); return f; };
  function segMatrix(p, i, wide) {
    const [x, z, dx, dz] = p, y0 = g(x, z), y1 = g(x + dx * 1.7, z + dz * 1.7), y = (y0 + y1) / 2;   // dem Hang folgend geneigt
    tmp.position.set(x + dx * 0.85, y + 0.1, z + dz * 0.85); tmp.rotation.set(Math.atan2(y0 - y1, 1.7), Math.atan2(dx, dz), 0, 'YXZ');
    tmp.scale.set(Math.min(4.6, 1.6 + i * 0.05) * wide, 1.3, 2.6); tmp.updateMatrix(); return tmp.matrix;
  }
  let flowKey = '';
  /** cur: Ausbruch in diesem Zyklus, grow 0…1 Vorrücken, cool 0…1 Erkalten (von der Front her) */
  function drawFlows(n, cur, grow, cool) {
    const key = `${n}|${cur}|${Math.round(grow * 60)}|${Math.round(cool * 40)}`; if (key === flowKey) return; flowKey = key;
    let h = 0, c = 0;
    for (let k = Math.max(0, n - 4); k < n; k++) for (const f of flows(k)) f.forEach((p, i) => { if (c < MAXCOLD) { cold.setMatrixAt(c, segMatrix(p, i, 1.05)); cold.setColorAt(c, col.setHex(r01(k + i, 3) < 0.5 ? 0x2c2826 : 0x36312d)); c++; } });
    if (cur != null) for (const f of flows(cur)) {
      const len = Math.floor(f.length * grow);
      for (let i = 0; i < len; i++) {
        const front = 1 - i / Math.max(1, f.length);   // 0 am Krater, 1 an der Front
        if (front < cool * 1.15 - 0.15 || cool >= 1) { if (c < MAXCOLD) { cold.setMatrixAt(c, segMatrix(f[i], i, 1)); cold.setColorAt(c, col.setHex(0x3a332e)); c++; } }
        else if (h < MAXHOT) { hot.setMatrixAt(h, segMatrix(f[i], i, 1)); hot.setColorAt(h, col.setHex(i > len - 4 ? 0xffe070 : r01(i, cur) < 0.5 ? 0xff6a1a : 0xff4a10)); h++; }
      }
    }
    hot.count = h; cold.count = c;
    hot.instanceMatrix.needsUpdate = true; cold.instanceMatrix.needsUpdate = true;
    if (hot.instanceColor) hot.instanceColor.needsUpdate = true; if (cold.instanceColor) cold.instanceColor.needsUpdate = true;
  }

  // ---------- Glut im Krater ----------
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(14, 12, 2, 18), new THREE.MeshBasicMaterial({ color: 0xff5a14, toneMapped: false, transparent: true, opacity: 0 }));
  glow.position.set(CX, CRATER_Y + 1.2, CZ); root.add(glow);
  // weicher Lichtschein über dem Krater (ein Sprite mit Verlauf, keine Lichtquelle)
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  { const c2 = cv.getContext('2d'), gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,170,80,1)'); gr.addColorStop(0.35, 'rgba(255,90,30,0.55)'); gr.addColorStop(1, 'rgba(255,60,10,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 64, 64); }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  halo.position.set(CX, RIM_Y + 8, CZ); halo.scale.set(110, 70, 1); root.add(halo);

  // ---------- Rauch und Asche ----------
  const NPUFF = 220, puffs = [];
  const smoke = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, depthWrite: false }), NPUFF);
  smoke.frustumCulled = false; root.add(smoke);
  for (let i = 0; i < NPUFF; i++) { puffs.push({ life: 0 }); smoke.setColorAt(i, col.setHex(0xdddddd)); }
  let puffI = 0, puffAcc = 0;
  function emit(kind) {
    const p = puffs[puffI]; puffI = (puffI + 1) % NPUFF;
    const big = kind === 'B', a = Math.random() * Math.PI * 2, r = Math.random() * (big ? 8 : 5);
    Object.assign(p, { x: CX + Math.cos(a) * r, y: big ? CRATER_Y + 2 : RIM_Y - 2, z: CZ + Math.sin(a) * r, vx: Math.cos(a) * (big ? 3.5 : 0.6), vy: big ? 16 + Math.random() * 8 : kind === 'A' ? 5 + Math.random() * 3 : 2.5 + Math.random() * 1.5, vz: Math.sin(a) * (big ? 3.5 : 0.6),
      life: big ? 24 : 14, max: big ? 24 : 14, size: big ? 9 + Math.random() * 12 : kind === 'A' ? 5 + Math.random() * 5 : 3 + Math.random() * 3, rot: Math.random() * 3, rx: (Math.random() - 0.5) * 0.9, rz: (Math.random() - 0.5) * 0.9, sy: 0.7 + Math.random() * 0.5, kind });
    const shade = big ? lerp(0.3, 0.48, Math.random()) : kind === 'A' ? lerp(0.5, 0.66, Math.random()) : lerp(0.78, 0.9, Math.random());
    smoke.setColorAt(puffI === 0 ? NPUFF - 1 : puffI - 1, big ? col.setRGB(shade * 1.08, shade * 0.95, shade * 0.88) : col.setRGB(shade, shade * 0.98, shade * 0.95));
    smoke.instanceColor.needsUpdate = true;
  }
  function updatePuffs(dt, wind) {
    for (let i = 0; i < NPUFF; i++) {
      const p = puffs[i];
      if (p.life > 0) {
        p.life -= dt;
        if (p.kind === 'B' && p.y > 120) { p.vy = lerp(p.vy, 0.6, dt * 0.8); const ox = p.x - CX, oz = p.z - CZ, l = Math.hypot(ox, oz) || 1; p.vx += ox / l * 3 * dt; p.vz += oz / l * 3 * dt; }   // Schirm der Aschewolke
        else p.vy = lerp(p.vy, p.kind === 'B' ? 8 : 2, dt * 0.25);
        p.x += (p.vx + wind[0]) * dt; p.y += p.vy * dt; p.z += (p.vz + wind[1]) * dt;
      }
      const u = p.life > 0 ? 1 - p.life / p.max : 1, sc = p.life > 0 ? p.size * (0.5 + u * 1.3) * (u > 0.8 ? (1 - u) / 0.2 : 1) : 0;
      tmp.position.set(p.x ?? 0, p.y ?? -99, p.z ?? 0); tmp.rotation.set(p.rx ?? 0, p.rot ?? 0, p.rz ?? 0); tmp.scale.set(Math.max(0.001, sc), Math.max(0.001, sc * (p.sy ?? 1)), Math.max(0.001, sc)); tmp.updateMatrix(); smoke.setMatrixAt(i, tmp.matrix);
    }
    smoke.instanceMatrix.needsUpdate = true;
  }

  // ---------- Lavabrocken ----------
  const NB = 44, bombs = [];
  const bombMesh = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), NB); bombMesh.frustumCulled = false; root.add(bombMesh);
  for (let i = 0; i < NB; i++) { bombs.push({ life: 0 }); bombMesh.setColorAt(i, col.setHex(r01(i) < 0.5 ? 0xff7a20 : 0xffc040)); }
  let bombI = 0, bombAcc = 0;
  function throwBomb() {
    const b = bombs[bombI]; bombI = (bombI + 1) % NB;
    const a = Math.random() * Math.PI * 2, hs = 5 + Math.random() * 13;
    Object.assign(b, { x: CX, y: CRATER_Y + 3, z: CZ, vx: Math.cos(a) * hs, vy: 24 + Math.random() * 14, vz: Math.sin(a) * hs, life: 9, s: 0.9 + Math.random() * 1.4 });
  }
  function updateBombs(dt) {
    for (let i = 0; i < NB; i++) {
      const b = bombs[i];
      if (b.life > 0) { b.life -= dt; b.vy -= 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.vy < 0 && b.y < heightAt(b.x, b.z) + 0.5) b.life = 0; }
      tmp.position.set(b.x ?? 0, b.life > 0 ? b.y : -99, b.z ?? 0); tmp.rotation.set(b.y ?? 0, b.x ?? 0, 0); tmp.scale.setScalar(b.life > 0 ? b.s : 0.001); tmp.updateMatrix(); bombMesh.setMatrixAt(i, tmp.matrix);
    }
    bombMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- Ascheregen um die Kamera ----------
  const NA = 900, apos = new Float32Array(NA * 3);
  for (let i = 0; i < NA; i++) { apos[i * 3] = (Math.random() - 0.5) * 200; apos[i * 3 + 1] = Math.random() * 90; apos[i * 3 + 2] = (Math.random() - 0.5) * 200; }
  const ageo = new THREE.BufferGeometry(); ageo.setAttribute('position', new THREE.BufferAttribute(apos, 3));
  const ashMat = new THREE.PointsMaterial({ color: 0x5a5652, size: 0.55, transparent: true, opacity: 0, depthWrite: false });
  const ash = new THREE.Points(ageo, ashMat); ash.frustumCulled = false; ash.visible = false; scene.add(ash);
  function updateAsh(dt, amount, cam, wind) {
    ash.visible = amount > 0.01; if (!ash.visible) return;
    ashMat.opacity = 0.85 * amount; ash.position.set(cam.x, 0, cam.z);
    for (let i = 0; i < NA; i++) {
      apos[i * 3 + 1] -= (4 + (i % 5)) * dt; apos[i * 3] += wind[0] * 0.4 * dt + Math.sin(i + apos[i * 3 + 1] * 0.2) * 0.3 * dt; apos[i * 3 + 2] += wind[1] * 0.4 * dt;
      if (apos[i * 3 + 1] < 0) { apos[i * 3 + 1] = 90; apos[i * 3] = (Math.random() - 0.5) * 200; apos[i * 3 + 2] = (Math.random() - 0.5) * 200; }
    }
    ageo.attributes.position.needsUpdate = true;
  }

  // ---------- Vögel fliehen vom Berg (Unruhe) ----------
  const NBIRD = 24, birds = [];
  const birdMesh = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial({ color: 0x2a2a2e }), NBIRD); birdMesh.frustumCulled = false; root.add(birdMesh);
  for (let i = 0; i < NBIRD; i++) birds.push({ life: 0 });
  function scareBirds() {
    for (let i = 0; i < NBIRD; i++) {
      const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 30, b = birds[i];
      Object.assign(b, { x: CX + Math.cos(a) * r, z: CZ + Math.sin(a) * r, y: heightAt(CX + Math.cos(a) * r, CZ + Math.sin(a) * r) + 4, vx: Math.cos(a) * 11, vz: Math.sin(a) * 11, life: 16 + Math.random() * 6, ph: Math.random() * 6 });
    }
  }
  function updateBirds(dt, t) {
    for (let i = 0; i < NBIRD; i++) {
      const b = birds[i];
      if (b.life > 0) { b.life -= dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y += 2.2 * dt; }
      const flap = Math.abs(Math.sin(t * 14 + (b.ph ?? 0)));
      tmp.position.set(b.x ?? 0, b.life > 0 ? b.y : -99, b.z ?? 0); tmp.rotation.set(0, Math.atan2(b.vx ?? 0, b.vz ?? 1), 0); tmp.scale.set(b.life > 0 ? 1.1 : 0.001, 0.12 + flap * 0.3, 0.45); tmp.updateMatrix(); birdMesh.setMatrixAt(i, tmp.matrix);
    }
    birdMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- Nach dem Ausbruch: Sperren, Rettungswagen, Gerüste, Aufräumtrupps, Ascheberge ----------
  const after = new THREE.Group(); after.visible = false; root.add(after);
  const blinkB = new THREE.Group(), blinkR = new THREE.Group(), workers = [], heaps = [];
  let crane = null;
  {
    const b = new VB(), lb = new VB(), lr = new VB();
    const BAR = [[166, -40, Math.PI / 2], [208, -40, Math.PI / 2], [250, -40, Math.PI / 2]];   // Straße am Vulkanfuß
    for (const [x, z, yaw] of BAR) {   // Absperrung quer über die Straße: rot-weiße Latte, Warnleuchte
      const y = g(x, z), c = Math.cos(yaw), s = Math.sin(yaw);
      for (const d of [-1.7, 1.7]) b.boxM(x + c * d, y, z - s * d, 0.15, 1.1, 0.15, 0xe8e4da);
      for (let k = 0; k < 4; k++) b.boxM(x + c * (-1.3 + k * 0.85), y + 0.9, z - s * (-1.3 + k * 0.85), 0.85, 0.22, 0.12, k % 2 ? 0xf2f2ee : 0xd02020, 'm', { yaw });
      lr.boxM(x + c * 1.7, y + 1.1, z - s * 1.7, 0.25, 0.25, 0.25, 0xffa020, 'e');
    }
    // Rettungsfahrzeuge an den Sperren und am Fuß des Bergs
    const CARS = [[159, -40, Math.PI / 2, 'fire'], [201, -40, -Math.PI / 2, 'amb'], [243, -40, Math.PI / 2, 'fire']];
    for (const [x, z, yaw, kind] of CARS) {
      const y = g(x, z), c = Math.cos(yaw), s = Math.sin(yaw), R = (u, v) => [x + c * u + s * v, z - s * u + c * v];
      const [mx, mz] = R(0, 0), red = kind === 'fire', body = red ? 0xc8282a : 0xf2f2ee;
      b.boxM(mx, y + 0.35, mz, 2.2, 2.2, 6, body, 'm', { yaw });
      const [fx, fz] = R(0, 2.4); b.boxM(fx, y + 1.3, fz, 1.9, 0.9, 0.1, 0x22303f, 'g', { yaw });
      if (red) { const [lx, lz] = R(0, -0.6); b.boxM(lx, y + 2.6, lz, 0.7, 0.3, 4.6, 0xc8ccd0, 'c', { yaw }); }
      else { const [sx, sz] = R(1.12, 0); b.boxM(sx, y + 1.2, sz, 0.05, 0.4, 5, 0xd02020, 'm', { yaw }); }
      for (const [u, v] of [[-1, 2], [1, 2], [-1, -2], [1, -2]]) { const [wx, wz] = R(u, v); b.boxM(wx, y, wz, 0.5, 0.8, 0.8, 0x1d1d20, 'm', { yaw }); }
      const [bx1, bz1] = R(-0.5, 1.6), [bx2, bz2] = R(0.5, 1.6);
      lb.boxM(bx1, y + 2.6, bz1, 0.4, 0.25, 0.3, 0x3a6aff, 'e'); lr.boxM(bx2, y + 2.6, bz2, 0.4, 0.25, 0.3, 0xff3030, 'e');
    }
    // Schäden in den Vulkansiedlungen: Schutt, Gerüste, Arbeiter, ein Mobilkran
    let site = 0;
    for (let k = 0; k < 40 && site < 6; k++) {
      const a = 0.25 + (k / 40) * 2.6, r = 72 + (k % 3) * 5, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r;
      if (NP.vorMask(x, z) < 0.6) continue;
      if (site && k % 6) continue;
      site++;
      const y = g(x, z);
      for (let q = 0; q < 7; q++) b.boxM(x + (r01(k, q) - 0.5) * 4, y, z + (r01(q, k) - 0.5) * 3, 0.8 + r01(k + q) * 1.2, 0.5 + r01(q + 2, k) * 0.8, 0.8 + r01(k, q + 5) * 1, r01(q, k + 1) < 0.5 ? 0x4a4642 : 0x8a847a);
      for (let fx = -2; fx <= 2; fx += 2) for (const fz of [-1.4, 1.4]) b.boxM(x + 4 + fx, y, z + fz, 0.1, 6, 0.1, 0xc8a04a, 'c');   // Gerüst
      for (const fy of [2, 4, 6]) b.boxM(x + 4, y + fy, z, 4.4, 0.12, 3, 0xa88a5a);
      for (let w = 0; w < 2; w++) {
        const wb = new VB(); M_person(wb, w ? 0xf08a2a : 0xe8d040); const wg = wb.build(mats);
        wg.position.set(x + 2 - w * 3, y + (w ? 0 : 2.12), z + 2 - w); after.add(wg); workers.push({ g: wg, y: wg.position.y, ph: k + w * 2 });
      }
      if (site === 1) {   // Mobilkran mit drehendem Ausleger
        const cb = new VB(); cb.boxM(0, 0.4, 0, 2.6, 1.4, 5.5, 0xe8b830); cb.boxM(0, 1.8, 0, 1.6, 1.2, 1.6, 0x3a3a3a);
        const cg = cb.build(mats); cg.position.set(x - 6, y, z - 3); after.add(cg);
        const ab = new VB(); ab.boxM(0, 0, 4.5, 0.5, 0.5, 9, 0xe8b830); ab.boxM(0, -3, 8.8, 0.06, 6, 0.06, 0x2a2a2a); const ag = ab.build(mats);
        ag.position.set(0, 2.9, 0); ag.rotation.x = -0.45; cg.add(ag); crane = ag;
      }
    }
    // Asche auf Straßen und Plätzen (wird während der Erholung weggeräumt)
    const hbs = [new VB(), new VB(), new VB(), new VB()];   // vier Gruppen, die nacheinander verschwinden (4 Zeichenaufrufe statt einem je Haufen)
    for (let i = 0; i < 90; i++) {
      const x = 30 + r01(i, 1) * 240, z = -52 + r01(i, 2) * 150;
      if (!NP.streetAt(x, z)) continue;
      const hb = hbs[i % 4], y = g(x, z);
      hb.boxM(x, y, z, 1.4 + r01(i) * 1.4, 0.35, 1.1 + r01(i, 4), 0x6a6660); hb.boxM(x + 0.2, y + 0.35, z, 0.8, 0.25, 0.6, 0x7a7670);
    }
    for (const hb of hbs) { const hg = hb.build(mats); after.add(hg); heaps.push(hg); }
    after.add(b.build(mats)); blinkB.add(lb.build(mats)); blinkR.add(lr.build(mats)); after.add(blinkB, blinkR);
  }
  function M_person(b, vest) {
    b.boxM(-0.13, 0, 0, 0.18, 0.8, 0.22, 0x2a3040); b.boxM(0.13, 0, 0, 0.18, 0.8, 0.22, 0x2a3040);
    b.boxM(0, 0.8, 0, 0.5, 0.62, 0.3, vest); b.boxM(0, 1.42, 0, 0.3, 0.3, 0.3, 0xd8a888); b.boxM(0, 1.68, 0, 0.36, 0.14, 0.36, 0xf2f2ee);
  }

  // ---------- Ablauf ----------
  let quakeT = 0, quakeLeft = 0, boomT = 4, rumbleT = 0, lastPhase = null, shake = 0, time = 0;
  const wind = [0.6, 1.4];
  const out = { red: 0, dark: 0, shake: 0, phase: 'calm', blockRoads: false, ash: 0 };
  /** s Spielstand, hourF Uhrzeit (Bruchteil), cam {x, z}, vol Lautstärke */
  function update(dt, s, hourF, cam, vol = 1) {
    time += dt;
    const P = vestaPhase(s, hourF), t = P.t, id = P.id;
    const farV = clamp(300 / Math.max(60, Math.hypot(cam.x - CX, cam.z - CZ))) * vol;
    if (id !== lastPhase) { if (id === 'A' && lastPhase === 'calm') scareBirds(); if (id === 'B') { boomSound(0.22 * farV); shake = 1; } lastPhase = id; }
    // Lava
    if (id === 'B') drawFlows(P.n, P.cur, clamp(t * 1.25), 0);
    else if (id === 'C') drawFlows(P.n, P.cur, 1, t);
    else if (id === 'D') drawFlows(P.n, P.cur, 1, 1);
    else drawFlows(id === 'A' ? P.n : P.n, null, 0, 0);
    hotMat.color.setScalar(0.85 + 0.15 * Math.sin(time * 3));
    // Krater-Glut
    const gl = id === 'A' ? 0.25 * t : id === 'B' ? 0.95 : id === 'C' ? 0.5 * (1 - t) : 0;
    glow.material.opacity = gl; glow.visible = gl > 0.01;
    const night = window.__rif?.night ?? 0;
    halo.material.opacity = (id === 'B' ? 0.35 + 0.1 * Math.sin(time * 5) : gl * 0.3) * (0.45 + 0.8 * night); halo.visible = halo.material.opacity > 0.01;
    smoke.material.emissive.setRGB(0.42, 0.12, 0.03).multiplyScalar(id === 'B' ? 0.15 + 0.5 * night : id === 'A' || id === 'C' ? gl * night * 0.6 : 0);   // Glut von unten färbt die Wolke
    // Rauch
    const rate = id === 'calm' ? 0.5 : id === 'A' ? 1 + 4 * t : id === 'B' ? 9 : id === 'C' ? 1 + 4 * (1 - t) : 0.8;
    puffAcc += rate * dt; while (puffAcc > 1) { puffAcc--; emit(id === 'B' ? 'B' : id === 'A' || id === 'C' ? 'A' : 'calm'); }
    updatePuffs(dt, wind);
    // Lavabrocken
    if (id === 'B') { bombAcc += 5 * dt; while (bombAcc > 1) { bombAcc--; throwBomb(); } }
    updateBombs(dt);
    // Asche, Vögel
    const ashRain = id === 'B' ? clamp(t * 5) : id === 'C' ? 0.6 * Math.pow(1 - t, 1.5) : 0;
    updateAsh(dt, ashRain, cam, wind); updateBirds(dt, time);
    const dep = id === 'B' ? clamp(t * 1.5) * 0.8 : id === 'C' ? 0.8 - t * 0.15 : id === 'D' ? 0.65 * (1 - t) : 0;
    mats.m.color.setRGB(1 - 0.26 * dep, 1 - 0.29 * dep, 1 - 0.32 * dep);   // Ascheschleier auf Dächern und Straßen
    // Beben und Grollen
    quakeT -= dt;
    if (id === 'A' && quakeT <= 0) { quakeT = 16 + Math.random() * 18; quakeLeft = 2.4; rumbleSound(2.6, (0.05 + 0.07 * t) * farV); if (Math.random() < 0.3) scareBirds(); }
    if (id === 'C' && quakeT <= 0) { quakeT = 40 + Math.random() * 30; quakeLeft = 1.2; rumbleSound(1.4, 0.04 * farV); }
    if (id === 'B') { boomT -= dt; if (boomT <= 0) { boomT = 5 + Math.random() * 9; boomSound(0.16 * farV); shake = Math.max(shake, 0.8); for (let k = 0; k < 6; k++) throwBomb(); } rumbleT -= dt; if (rumbleT <= 0) { rumbleT = 2.6; rumbleSound(3, 0.05 * farV); } }
    quakeLeft -= dt; shake = Math.max(0, shake - dt * 0.8);
    out.shake = (id === 'B' ? 0.12 + shake * 0.35 : 0) + (quakeLeft > 0 ? (id === 'A' ? 0.08 + 0.14 * t : 0.06) * Math.sin(Math.min(1, quakeLeft / 2.4) * Math.PI) : 0);
    // Licht: roter Himmel, dunkler Tag
    out.red = id === 'A' ? 0.08 * t : id === 'B' ? 0.6 + 0.12 * Math.sin(time * 2.3) : id === 'C' ? 0.3 * (1 - t) : 0;
    out.dark = id === 'A' ? 0.12 * t : id === 'B' ? 0.5 : id === 'C' ? 0.3 * (1 - t) : 0;
    // Nachher: Sperren, Rettung, Aufräumen
    after.visible = id === 'C' || id === 'D';
    if (after.visible) {
      const k = id === 'C' ? 0 : t;
      const blink = Math.floor(time * 3) % 2; blinkB.visible = k < 0.5 && !!blink; blinkR.visible = k < 0.7 && !blink;
      heaps.forEach((h, i) => { h.visible = i / heaps.length >= k; });
      for (const w of workers) w.g.position.y = w.y + Math.abs(Math.sin(time * 4 + w.ph)) * 0.12;
      if (crane) crane.parent.rotation.y = Math.sin(time * 0.3) * 1.2;
      out.blockRoads = id === 'C' || t < 0.6;
    } else out.blockRoads = id === 'B';
    out.phase = id; out.ash = dep;
    return out;
  }
  return { update, root };
}
