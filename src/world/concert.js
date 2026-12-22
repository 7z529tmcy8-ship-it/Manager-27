// Bonuswelt Saint-Valéry: Dachkonzert auf dem Eckhaus am Boulevard (5 Stufen, nutzt den Spielstand s.club).
// Bühne im Norden der Dachterrasse mit Blick nach Süden über die Dächer bis zum Fluss, Publikum davor,
// VIP-Bereich im Osten, Bar im Westen. Fiktiver Rapper „MC Valéro“, DJ, animiertes Publikum, Lichtshow.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { CONCERT, PY } from './paris.js';

const ROOF = PY + 4 + 3 * 3.2;                     // Dachterrasse des Eckhauses
const C = CONCERT, SX = (C.x0 + C.x1) / 2 - 3, SZ = C.z0 + 5.5;   // Bühnenmitte
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Leeres Dach vor dem Kauf: gestapelte Stühle, Kisten, Banner „Dachkonzert“ */
export function buildConcertLot(b) {
  b.boxM(C.x, ROOF + 0.15, C.z1 - 0.5, 14, 2.2, 0.12, 0xff5a3c); b.boxM(C.x, ROOF + 1.4, C.z1 - 0.42, 10, 0.4, 0.06, 0xffffff); b.boxM(C.x, ROOF + 0.8, C.z1 - 0.42, 7, 0.3, 0.06, 0xffffff);
  for (let k = 0; k < 4; k++) b.boxM(C.x0 + 5 + k * 1.4, ROOF + 0.15, C.z0 + 6, 1.2, 0.9 + (k % 2) * 0.5, 1.2, 0x8a6a44);
  for (let k = 0; k < 3; k++) b.boxM(C.x1 - 6, ROOF + 0.15 + k * 0.5, C.z0 + 8, 0.6, 0.45, 0.6, 0x2a2a2a);
}

function person(b, x, z, rot, shirt, opts = {}) {   // Figur in Metern (1,8 m)
  const y = opts.y ?? ROOF + 0.15, s = opts.s ?? 1;
  b.boxM(x - 0.13 * s, y, z, 0.2 * s, 0.85 * s, 0.24 * s, opts.legs ?? 0x2a2e3a); b.boxM(x + 0.13 * s, y, z, 0.2 * s, 0.85 * s, 0.24 * s, opts.legs ?? 0x2a2e3a);
  b.boxM(x, y + 0.85 * s, z, 0.56 * s, 0.65 * s, 0.32 * s, shirt); b.boxM(x, y + 1.5 * s, z, 0.32 * s, 0.32 * s, 0.32 * s, opts.skin ?? 0xc89a74);
  if (opts.cap) b.boxM(x, y + 1.78 * s, z + 0.05, 0.36 * s, 0.1 * s, 0.44 * s, opts.cap);
}

export function buildConcert(mats, s) {
  const L = Math.max(1, s.club?.level ?? 1), group = new THREE.Group(), b = new VB();
  const stageW = L >= 2 ? 16 : 10, stageD = L >= 2 ? 8 : 6, sh = 0.8;
  // Bühne: Holzpodest mit schwarzer Front, Treppen, Monitorboxen
  b.boxM(SX, ROOF + 0.15, SZ, stageW, sh, stageD, 0x2a2a2e); b.boxM(SX, ROOF + 0.15 + sh, SZ, stageW, 0.08, stageD, 0x6a4a30);
  for (const sx of [-1, 1]) { b.boxM(SX + sx * (stageW / 2 - 0.6), ROOF + 0.95, SZ + stageD / 2 - 0.6, 0.9, 0.5, 0.7, 0x1a1a1e); for (let k = 0; k < 3; k++) b.boxM(SX + sx * (stageW / 2 + 0.5), ROOF + 0.15 + k * 0.27, SZ + stageD / 2 - 1 - k * 0.35, 1, 0.27, 0.4, 0x3a3a3e); }
  // Lautsprechertürme
  for (const sx of [-1, 1]) { const x = SX + sx * (stageW / 2 + 1.4); b.boxM(x, ROOF + 0.15, SZ, 1.4, L >= 3 ? 4.2 : 2.8, 1.2, 0x1a1a1e); for (let k = 0; k < (L >= 3 ? 4 : 3); k++) b.boxM(x, ROOF + 0.5 + k * 1, SZ + 0.62, 0.8, 0.8, 0.04, 0x3a3a40); }
  // DJ-Pult
  b.boxM(SX + (L >= 2 ? 4 : 0), ROOF + 0.95, SZ - 1.6, 2.6, 1.0, 1.0, 0xeeeeee); b.boxM(SX + (L >= 2 ? 4 : 0), ROOF + 1.95, SZ - 1.6, 2.4, 0.08, 0.9, 0x1a1a1e);
  // Lichterketten über dem Publikum (Stufe 1+), Traverse (2+)
  const bulbs = new VB();
  for (let k = 0; k < 4; k++) { const z = SZ + stageD / 2 + 3 + k * 4.5; for (let x = C.x0 + 1.5; x < C.x1 - 1; x += 1.4) bulbs.boxM(x, ROOF + 3.4 - Math.sin(((x - C.x0) / (C.x1 - C.x0)) * Math.PI) * 0.6, z, 0.18, 0.18, 0.18, 0xffd890, 'e'); }
  for (const x of [C.x0 + 1, C.x1 - 1]) for (let k = 0; k < 4; k++) b.boxM(x, ROOF + 0.15, SZ + stageD / 2 + 3 + k * 4.5, 0.12, 3.4, 0.12, 0x2a2a2a);
  if (L >= 2) { for (const sx of [-1, 1]) b.boxM(SX + sx * (stageW / 2), ROOF + 0.95, SZ - stageD / 2 + 0.3, 0.35, 6, 0.35, 0x8a8e92); b.boxM(SX, ROOF + 6.95, SZ - stageD / 2 + 0.3, stageW + 0.4, 0.35, 0.35, 0x8a8e92); b.boxM(SX, ROOF + 6.95, SZ + stageD / 2 - 0.3, stageW + 0.4, 0.35, 0.35, 0x8a8e92); for (const sx of [-1, 1]) b.boxM(SX + sx * (stageW / 2), ROOF + 6.95, SZ, 0.35, 0.35, stageD, 0x8a8e92); }
  // Bar im Westen
  if (L >= 2) { b.boxM(C.x0 + 3, ROOF + 0.15, C.z0 + 18, 2, 1.1, 8, 0x6a4a30); b.boxM(C.x0 + 3, ROOF + 1.25, C.z0 + 18, 2.3, 0.1, 8.3, 0xd8d0c0); b.boxM(C.x0 + 1.3, ROOF + 0.15, C.z0 + 18, 0.6, 2.4, 7, 0x3a2a24); for (let k = 0; k < 6; k++) b.boxM(C.x0 + 1.3, ROOF + 1.4, C.z0 + 15.5 + k, 0.3, 0.4, 0.2, [0x3a8a5a, 0xc0392b, 0xe8c04a][k % 3], 'g'); }
  // VIP-Bereich im Osten: Glasbrüstung, Sofas, Türsteher
  if (L >= 3) {
    const vx0 = C.x1 - 9;
    b.boxM(vx0 + 4.5, ROOF + 0.15, C.z0 + 21, 8.6, 0.1, 22, 0x3a2a3a);
    b.boxM(vx0, ROOF + 0.15, C.z0 + 21, 0.1, 1.1, 22, 0xcfe6ee, 'g');
    for (let k = 0; k < 3; k++) { const z = C.z0 + 14 + k * 6; b.boxM(vx0 + 5, ROOF + 0.25, z, 3.2, 0.45, 1.2, 0xe8e0d0); b.boxM(vx0 + 6.4, ROOF + 0.25, z, 0.4, 0.9, 1.2, 0xe8e0d0); b.boxM(vx0 + 4.3, ROOF + 0.25, z, 0.8, 0.5, 0.8, 0xc8a04a); }
    person(b, vx0 - 0.6, C.z0 + 11, 0, 0x1a1a1e); person(b, vx0 - 0.6, C.z0 + 31, 0, 0x1a1a1e);
    for (let k = 0; k < 8; k++) b.boxM(C.x0 + 6 + k * 2.6, ROOF + 0.15, SZ + stageD / 2 + 1.5, 0.08, 1.0, 0.08, 0xc8c8c8);   // Absperrgitter vor der Bühne
    b.boxM((C.x0 + C.x1) / 2 - 2, ROOF + 1.0, SZ + stageD / 2 + 1.5, 21, 0.06, 0.06, 0xc8c8c8);
  }
  // LED-Wand (4+): Rahmen; die leuchtende Fläche ist animiert
  if (L >= 4) { const W = L >= 5 ? stageW + 6 : stageW - 2; b.boxM(SX, ROOF + 0.95, SZ - stageD / 2 - 0.4, W + 0.6, L >= 5 ? 8.6 : 6.4, 0.5, 0x1a1a1e); }
  // Künstler: Rapper „MC Valéro“ (orange Jacke, Kette), DJ mit Kopfhörern
  const art = new VB();
  person(art, 0, 0, 0, 0xe8742a, { y: 0, cap: 0x1a1a1e, legs: 0x1a1a24 }); art.boxM(0, 1.25, 0.18, 0.3, 0.06, 0.04, 0xe8c04a);
  const rapper = art.build(mats); rapper.position.set(SX - 1.5, ROOF + 0.95, SZ + 1); group.add(rapper);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.16), new THREE.MeshStandardMaterial({ color: 0xe8742a, roughness: 0.8 })); armR.geometry.translate(0, -0.3, 0); armR.position.set(0.38, 1.45, 0); rapper.add(armR);
  const mic = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.25, 0.08), new THREE.MeshStandardMaterial({ color: 0x2a2a2a })); mic.position.set(0, -0.62, 0.05); armR.add(mic);
  const dj = new VB(); person(dj, 0, 0, 0, 0x2f4a6a, { y: 0, cap: 0xc0392b }); dj.boxM(0, 1.6, 0, 0.42, 0.08, 0.12, 0x1a1a1e);
  const djm = dj.build(mats); djm.position.set(SX + (L >= 2 ? 4 : 0), ROOF + 0.95, SZ - 2.4); group.add(djm);
  // Publikum: Körper und Köpfe als InstancedMesh (wippen im Takt, Arme hoch)
  const N = [14, 28, 40, 55, 72][L - 1], crowd = [];
  const bodyG = new THREE.BoxGeometry(0.55, 1.45, 0.32); bodyG.translate(0, 0.72, 0);
  const headG = new THREE.BoxGeometry(0.32, 0.32, 0.32); headG.translate(0, 1.62, 0);
  const armG = new THREE.BoxGeometry(0.14, 0.6, 0.14); armG.translate(0, 2.0, 0);
  const bodyM = new THREE.InstancedMesh(bodyG, new THREE.MeshStandardMaterial({ roughness: 0.85 }), N), headM = new THREE.InstancedMesh(headG, new THREE.MeshStandardMaterial({ color: 0xc89a74, roughness: 0.8 }), N), armM = new THREE.InstancedMesh(armG, new THREE.MeshStandardMaterial({ color: 0xc89a74 }), N);
  const shirts = [0xe8742a, 0x2f5fa8, 0xf2f2ee, 0x1a1a1e, 0xc0392b, 0x3a8a5a, 0xe84a8a, 0xe8c04a, 0x5a3a8a], skins = [0xf0c8a0, 0xc89a74, 0x8a5a3a, 0x6a4028, 0xe0b090];
  const az0 = SZ + stageD / 2 + 2.4, az1 = C.z1 - 2, ax0 = C.x0 + 5, ax1 = L >= 3 ? C.x1 - 10 : C.x1 - 2;
  for (let i = 0; i < N; i++) {
    const x = ax0 + hash(i, 1) * (ax1 - ax0), z = az0 + Math.pow(hash(i, 2), 1.4) * (az1 - az0);
    crowd.push({ x, z, ph: hash(i, 3) * 6.28, up: hash(i, 4) > 0.55 });
    bodyM.setColorAt(i, new THREE.Color(shirts[i % shirts.length])); headM.setColorAt(i, new THREE.Color(skins[i % skins.length]));
  }
  for (const m of [bodyM, headM, armM]) { m.castShadow = false; m.frustumCulled = false; group.add(m); }
  // Scheinwerfer und Lichteffekte (eigene Materialien, damit die Farben wechseln können)
  const lightMats = [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const spots = [];
  if (L >= 2) for (let k = 0; k < (L >= 4 ? 8 : 4); k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.6), lightMats[k % 4]); m.position.set(SX - stageW / 2 + 1 + k * (stageW - 2) / ((L >= 4 ? 8 : 4) - 1), ROOF + 6.6, SZ + stageD / 2 - 0.3); group.add(m); spots.push(m); }
  let wall = null;
  if (L >= 4) { const W = L >= 5 ? stageW + 6 : stageW - 2; const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter;
    wall = { cv, ctx: cv.getContext('2d'), tex, mesh: new THREE.Mesh(new THREE.PlaneGeometry(W, L >= 5 ? 8 : 5.8), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })) };
    wall.mesh.position.set(SX, ROOF + 1.25 + (L >= 5 ? 4 : 2.9), SZ - stageD / 2 - 0.1); group.add(wall.mesh); }
  const beams = [];
  if (L >= 4) for (let k = 0; k < (L >= 5 ? 6 : 3); k++) {   // Moving Heads / Laser
    const g = new THREE.CylinderGeometry(0.05, L >= 5 ? 0.06 : 0.5, 26, 6, 1, true); g.translate(0, 13, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x3ae8ff, transparent: true, opacity: L >= 5 ? 0.75 : 0.22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.position.set(SX - stageW / 2 + 1 + k * (stageW - 2) / Math.max(1, (L >= 5 ? 5 : 2)), ROOF + 7.2, SZ); group.add(m); beams.push(m);
  }
  const search = [];
  if (L >= 5) for (const sx of [-1, 1]) { const g = new THREE.CylinderGeometry(0.4, 3.2, 90, 10, 1, true); g.translate(0, 45, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(C.x + sx * 12, ROOF + 0.5, C.z1 - 3); group.add(m); search.push(m); }
  group.add(b.build(mats)); group.add(bulbs.build(mats, { shadow: false }));
  const Mx = new THREE.Matrix4(), hue = new THREE.Color();
  return {
    group,
    tick(t) {
      const beat = Math.abs(Math.sin(t * 3.1));
      for (let i = 0; i < crowd.length; i++) {
        const c = crowd[i], y = ROOF + 0.15 + Math.max(0, Math.sin(t * 6.2 + c.ph)) * 0.18;
        Mx.makeTranslation(c.x, y, c.z); bodyM.setMatrixAt(i, Mx); headM.setMatrixAt(i, Mx);
        Mx.makeScale(1, c.up && Math.sin(t * 3.1 + c.ph) > 0 ? 1 : 0.001, 1).setPosition(c.x + 0.2, y, c.z); armM.setMatrixAt(i, Mx);
      }
      bodyM.instanceMatrix.needsUpdate = true; headM.instanceMatrix.needsUpdate = true; armM.instanceMatrix.needsUpdate = true;
      armR.rotation.x = -1.2 - Math.sin(t * 6.2) * 0.4; rapper.position.x = SX - 1.5 + Math.sin(t * 0.7) * 2.5; rapper.rotation.y = Math.sin(t * 0.7 + 1.5) * 0.5;
      djm.position.y = ROOF + 0.95 + beat * 0.08;
      lightMats.forEach((m, k) => m.color.copy(hue.setHSL((t * 0.08 + k * 0.25) % 1, 1, 0.5 + 0.2 * Math.sin(t * 5 + k))));
      beams.forEach((m, k) => { m.rotation.z = Math.sin(t * 0.9 + k) * 0.6; m.rotation.x = -0.35 + Math.cos(t * 0.7 + k * 1.3) * 0.25; m.material.color.setHSL((t * 0.1 + k * 0.17) % 1, 1, 0.55); });
      search.forEach((m, k) => { m.rotation.z = Math.sin(t * 0.25 + k * 2) * 0.35; m.rotation.x = -0.2 + Math.cos(t * 0.21 + k) * 0.2; });
      if (wall) { const g = wall.ctx; for (let y = 0; y < 32; y += 4) for (let x = 0; x < 64; x += 4) { g.fillStyle = `hsl(${(t * 40 + x * 3 + Math.sin(y * 0.3 + t * 2) * 60) % 360},90%,${45 + 20 * Math.sin(x * 0.2 + t * 3)}%)`; g.fillRect(x, y, 4, 4); } wall.tex.needsUpdate = true; }
    },
    dispose() { lightMats.forEach((m) => m.dispose()); wall?.tex.dispose(); },
  };
}
