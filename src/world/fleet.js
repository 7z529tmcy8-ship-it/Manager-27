// Schmuggel-Bucht westlich der Residenz: Steg, Bootshaus und Boote, die nachts aufs Meer fahren.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import * as M from './models.js';
import { heightAt } from './map.js';
import { speedboat } from './marina.js';
import { COVE } from '../sim/data.js';

const SEA = 0.15, DECK = 1.05, WOOD = 0x8a6a44, WOOD2 = 0x6a5034;

/** Offshore-Renner: lang, dunkel, vier Motoren (Nase +z) */
function racer(b, col) {
  b.box(0, 0, 0, 9, 3, 34, 0x1d2433); b.box(0, 0, 18, 6, 2.6, 4, 0x1d2433); b.box(0, 0.4, 20.5, 3, 2, 2, 0x1d2433);
  b.box(0, 2, 0, 9.1, 0.8, 34.1, col);
  b.box(0, 3, -2, 7, 2.4, 10, 0x2a2f3a); b.box(0, 4.2, 4, 6.4, 2, 0.3, 0x5a7a8a, 'g', { tilt: -0.6 });
  for (const x of [-3, -1, 1, 3]) b.box(x, 2, -18, 1.6, 3.4, 2, 0x2a2a2a);
}
/** Halbtaucher: flacher grauer Rumpf, nur Turm und Rücken über Wasser */
function semisub(b) {
  b.box(0, -1.4, 0, 10, 2.4, 52, 0x4a5258); b.box(0, -1, 26, 6, 2, 4, 0x4a5258);
  b.box(0, 1, -6, 5, 3, 8, 0x3a4248); b.box(0, 3.4, -4, 4, 0.8, 1, 0x22303f, 'g');
  b.box(0, 4, -8, 0.4, 4, 0.4, 0x2a2a2a);
}
function boatModel(kind, k) {
  const b = new VB(); b.at(0, 0, 0, 0);
  if (kind === 'fisch') M.fishBoat(b, 0x2a6ab0, 3);
  else if (kind === 'speed') speedboat(b, [0x1d2433, 0x3a4a5a, 0x2a2f3a][k % 3]);
  else if (kind === 'racer') racer(b, [0xc0392b, 0xd8b04a, 0x2a7a5a, 0x5a2a8a][k % 4]);
  else semisub(b);
  return b;
}

/** Statischer Teil (Steg, Bootshaus …) als VB, Boote als eigene Gruppen mit tick() */
export function buildFleetStatic(b, level) {
  const x = COVE.x, zb = 124, yb = heightAt(x, zb);
  if (!level) {
    // Noch nicht gekauft: morscher Steg, Ruderboot, Verkaufsschild
    for (let z = zb + 4; z < zb + 18; z += 2) b.boxM(x, DECK, z, 2.2, 0.2, 1.6, 0x7a6a54);
    b.at(x + 3, SEA, zb + 16, 0.3); M.fishBoat(b, 0x8a8a7a, 2);
    b.at(x - 4, heightAt(x - 4, zb - 4), zb - 4, 0.2); M.forSaleSign(b);
    b.at(0, 0, 0, 0);
    return;
  }
  // Steg ins Meer, ab Stufe 3 mit T-Kopf
  b.boxM(x, DECK, (zb + COVE.pier) / 2, 3.2, 0.25, COVE.pier - zb, WOOD);
  for (let z = zb + 2; z <= COVE.pier; z += 4) for (const s of [-1, 1]) b.boxM(x + s * 1.4, -1.2, z, 0.35, DECK + 1.2, 0.35, WOOD2);
  if (level >= 3) b.boxM(x, DECK, COVE.pier, 16, 0.25, 3, WOOD);
  for (let z = zb + 6; z < COVE.pier; z += 6) for (const s of [-1, 1]) b.boxM(x + s * 1.5, DECK + 0.25, z, 0.3, 0.5, 0.3, 0x3a3a3a);
  // Bootshaus am Strand
  b.at(x, yb, zb - 8, 0); M.adobeHouse(b, 30, 22, 1, 0xb89a6a, 41);
  b.box(0, 0, 11.2, 14, 10, 0.4, 0x3a2a20);
  b.at(0, 0, 0, 0);
  for (let k = 0; k < 4 + level * 2; k++) b.boxM(x + 5 + (k % 3) * 1.2, yb + Math.floor(k / 6) * 0.9, zb - 2 + (Math.floor(k / 3) % 2) * 1.2, 1, 0.85, 1, k % 2 ? 0x8a6440 : 0x6a8a3a);
  if (level >= 2) { b.boxM(x - 7, yb, zb - 4, 2.4, 0.6, 3.6, 0x5a5a5a, 'c'); b.boxM(x - 7, yb + 0.6, zb - 4, 2, 1.2, 1.4, 0x3a6ab0); } // Tank
  if (level >= 3) { b.boxM(x - 10, yb, zb - 12, 0.4, 14, 0.4, 0x9a9a92, 'c'); for (let h = 3; h < 14; h += 3) b.boxM(x - 10, yb + h, zb - 12, 2.4 - h * 0.12, 0.12, 0.12, 0x9a9a92, 'c'); b.boxM(x - 10, yb + 14, zb - 12, 0.5, 0.5, 0.5, 0xff3a3a, 'e');
    b.boxM(x + 6, yb - 0.6, zb + 6, 5, 0.3, 12, 0x8a8a82, 'm', { tilt: 0.12 }); } // Funkmast, Slipanlage
  if (level >= 4) { b.at(x + 14, heightAt(x + 14, zb - 6), zb - 6, 0); M.adobeHouse(b, 24, 18, 1, 0xa88a5a, 44); b.at(0, 0, 0, 0); }
  if (level >= 5) { // Tarnnetz über dem Lagerplatz am Strand
    const nx = x - 13, nz = zb - 1, ny = heightAt(nx, nz);
    for (const [dx, dz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) b.boxM(nx + dx, ny, nz + dz, 0.3, 4, 0.3, 0x5a5a4a);
    b.boxM(nx, ny + 4, nz, 11, 0.15, 11, 0x6a7a4a); b.boxM(nx - 2, ny + 4.1, nz - 2, 4, 0.15, 4, 0x8a8a5a); b.boxM(nx + 2.5, ny + 4.1, nz + 2, 4, 0.15, 5, 0x5a6a3a);
    for (let k = 0; k < 8; k++) b.boxM(nx - 3 + (k % 4) * 2, ny, nz - 1 + Math.floor(k / 4) * 2.2, 1.4, 1.1, 1.6, 0x4a5a3a);
  }

}

export function buildFleetBoats(level, mats) {
  const group = new THREE.Group(), boats = [];
  if (!level) return { group, tick() {} };
  const kinds = level === 1 ? ['fisch'] : level <= 3 ? Array(level).fill('speed') : level === 4 ? ['racer', 'racer', 'racer', 'racer'] : ['sub', 'racer', 'racer', 'racer', 'racer'];
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 64; const g2 = cv.getContext('2d');
  const gr = g2.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.85, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,.9)');
  g2.fillStyle = gr; g2.fillRect(0, 0, 16, 64); g2.clearRect(0, 0, 3, 64); g2.clearRect(13, 0, 3, 64);
  const wakeMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
  kinds.forEach((kind, k) => {
    const g = new THREE.Group(), body = boatModel(kind, k).build(mats);
    g.add(body);
    const len = kind === 'sub' ? 13 : kind === 'racer' ? 9 : 6;
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(kind === 'sub' ? 3 : 2.2, 1), wakeMat);
    wake.rotation.x = -Math.PI / 2; wake.position.set(0, 0.05, -len / 2); g.add(wake);
    // Liegeplatz: abwechselnd links und rechts am Steg
    const side = k % 2 ? 1 : -1, home = { x: COVE.x + side * (kind === 'sub' ? 6 : 4), z: 134 + Math.floor(k / 2) * 9 + (kind === 'sub' ? 4 : 0) };
    group.add(g); boats.push({ g, wake, home, k, len, spread: (k - (kinds.length - 1) / 2) * 22 });
  });
  const P = new THREE.Vector3();
  /** hf = Stunde mit Bruchteil. Abfahrt 22 Uhr, draußen bis gegen 2 Uhr, zurück bis 5 Uhr. */
  function tick(time, hf) {
    for (const B of boats) {
      const t = ((hf - 22 + 24) % 24) - B.k * 0.25;
      const head = { x: COVE.x + B.spread * 0.15, z: COVE.pier + 8 }, far = { x: COVE.x + B.spread, z: COVE.pier + 260 };
      let u = -1;
      if (t >= 0 && t < 2.6) u = t / 2.6; else if (t >= 2.6 && t < 3.6) u = 1; else if (t >= 3.6 && t < 6.4) { u = 1 - (t - 3.6) / 2.8; }
      let x = B.home.x, z = B.home.z, moving = false;
      if (u >= 0) {
        // Erst zum Stegkopf, dann geradeaus aufs Meer (mit leichtem Bogen)
        if (u < 0.12) { const e = u / 0.12; x = B.home.x + (head.x - B.home.x) * e; z = B.home.z + (head.z - B.home.z) * e; }
        else { const e = (u - 0.12) / 0.88, ee = e * e * (3 - 2 * e); x = head.x + (far.x - head.x) * ee + Math.sin(ee * Math.PI) * 18 * (B.k % 2 ? 1 : -1); z = head.z + (far.z - head.z) * ee; }
        moving = u > 0 && u < 1;
      }
      // Fahrtrichtung aus dem nächsten Punkt
      if (moving) {
        const dx = x - B.g.position.x, dz = z - B.g.position.z;
        if (dx * dx + dz * dz > 1e-4) B.g.rotation.y = Math.atan2(dx, dz);
      } else if (u < 0) B.g.rotation.y = 0;
      const speed = moving ? 1 : 0;
      B.wake.visible = moving; B.wake.scale.set(1, 6 + speed * 14, 1); B.wake.position.z = -B.len / 2 - (6 + speed * 14) / 2;
      P.set(x, SEA + Math.sin(time * 1.6 + B.k) * 0.06 + (moving ? 0.15 : 0), z);
      B.g.position.copy(P); B.g.rotation.z = Math.sin(time * 1.2 + B.k * 2) * (moving ? 0.03 : 0.015);
      B.g.visible = u < 1;
    }
  }
  return { group, tick };
}
