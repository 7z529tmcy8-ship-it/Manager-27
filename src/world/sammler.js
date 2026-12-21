// Sammlergarten im Baumhausimperium (Welt 7): Lichtung zwischen den Riesenbäumen mit 9 Sockeln – einer je Exot.
// Entdeckte Exoten stehen leuchtend auf ihrem Sockel und drehen sich langsam, unentdeckte als dunkle Silhouette.
// Partikel je Exot (Glut, Funkeln, Sternenring, Goldtropfen), neue Funde wachsen mit einer Enthüllung aus dem Sockel.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { plantModel } from './models.js';
import { GARDEN } from '../sim/data.js';
import { MUTATIONS, EXOTICS } from '../sim/lab.js';

const Y = 2.5, STONE = 0xc8c0ae, STONE2 = 0xb4ac9a, GOLD = 0xd8b030, HEDGE = 0x2f6a2a;
/** Sockelplätze: vorne 5, hinten 4 */
export const SLOTS = (() => { const { x0, x1, z0, z1 } = GARDEN, fz = z1 - 2.6, bz = z0 + 2.8, w = x1 - x0; return [...[0, 1, 2, 3, 4].map((i) => [x0 + 2.2 + i * (w - 4.4) / 4, fz]), ...[0, 1, 2, 3].map((i) => [x0 + 2.2 + (w - 4.4) / 8 + i * (w - 4.4) / 4, bz])]; })();
/** Beispielpflanze eines Exoten für die Ausstellung */
const showStrain = (m) => { const M = MUTATIONS[m]; return { id: 'exo_' + m, crop: 'hanf', h: 1.05, w: 1.05, tint: M.tint ?? [0.3, 0.55, 0.28], bud: M.bud ?? [0.8, 0.8, 0.8], frost: M.fx?.frost ?? 0.2, late: null, mutation: m }; };
let seen = null;   // bisher bekannte Funde (für die Enthüllung beim nächsten Neubau)

export function buildGardenStatic(b) {
  const { x0, x1, z0, z1 } = GARDEN, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  b.boxM(cx, Y - 0.2, cz, x1 - x0, 0.25, z1 - z0, 0x5a8a3a);
  b.boxM(cx, Y + 0.02, z1 - 2.6, x1 - x0 - 1, 0.04, 1.6, STONE2); b.boxM(cx, Y + 0.02, z0 + 2.8, x1 - x0 - 1, 0.04, 1.6, STONE2); b.boxM(cx, Y + 0.02, cz, 1.6, 0.04, z1 - z0 - 1, STONE2);
  for (let x = x0 + 0.5; x < x1; x += 1.2) for (const z of [z0 + 0.4, z1 - 0.4]) if (!(z === z0 + 0.4 && Math.abs(x - cx) < 1.6)) b.boxM(x, Y, z, 1.25, 0.9, 0.7, (Math.round(x) & 1) ? HEDGE : 0x3a7a30);
  for (let z = z0 + 0.8; z < z1 - 0.4; z += 1.2) for (const x of [x0 + 0.4, x1 - 0.4]) b.boxM(x, Y, z, 0.7, 0.9, 1.25, (Math.round(z) & 1) ? HEDGE : 0x3a7a30);
  // Torbogen am Eingang (Norden, zu den Baumhäusern) mit goldenem Schild und Blüten
  const az = z0 + 0.4;
  for (const sx of [-1.4, 1.4]) { b.boxM(cx + sx, Y, az, 0.5, 3.2, 0.5, 0x6a4a2e); b.boxM(cx + sx, Y + 3.2, az, 0.6, 0.2, 0.6, GOLD); }
  b.boxM(cx, Y + 3.2, az, 3.6, 0.35, 0.5, 0x6a4a2e); b.boxM(cx, Y + 3.55, az, 2.2, 0.6, 0.12, GOLD); b.boxM(cx, Y + 3.7, az - 0.08, 1.6, 0.3, 0.02, 0xfff0b0, 'e');
  for (let k = 0; k < 6; k++) b.boxM(cx - 1.4 + (k % 2) * 2.8, Y + 0.6 + k * 0.45, az - 0.25, 0.3, 0.3, 0.12, [0xe85a8a, 0xffd24a, 0xb469ff][k % 3]);
  // Laternen
  for (const [x, z] of [[x0 + 0.8, z1 - 1.4], [x1 - 0.8, z1 - 1.4], [x0 + 0.8, z0 + 1.2], [x1 - 0.8, z0 + 1.2]]) { b.boxM(x, Y, z, 0.15, 2.2, 0.15, 0x3a3a3a); b.boxM(x, Y + 2.2, z, 0.4, 0.45, 0.4, 0xffd890, 'e'); b.boxM(x, Y + 2.65, z, 0.5, 0.1, 0.5, 0x3a3a3a); }
  // Sockel: Steinsäule, Goldrand, Namensplatte
  for (const [x, z] of SLOTS) {
    b.boxM(x, Y, z, 1.5, 0.25, 1.5, STONE2); b.boxM(x, Y + 0.25, z, 1.1, 0.75, 1.1, STONE); b.boxM(x, Y + 1.0, z, 1.35, 0.12, 1.35, GOLD);
    b.boxM(x, Y + 0.35, z + 0.56, 0.7, 0.3, 0.04, 0x2a2a2a); b.boxM(x, Y + 0.42, z + 0.58, 0.5, 0.1, 0.02, GOLD);
  }
}

export function buildGardenDynamic(s, mats) {
  const group = new THREE.Group(); group.name = 'sammlergarten';
  const col = s.collection ?? {}, keys = EXOTICS.filter((m) => col[m]);
  const fresh = seen ? keys.filter((k) => !seen.includes(k)) : []; seen = keys;
  const pots = EXOTICS.map((m, i) => {
    const [x, z] = SLOTS[i], found = !!col[m], v = new VB(); v.at(0, 0, 0, 0, 1);
    plantModel(v, showStrain(m), 1, !found);
    const g = new THREE.Group(); g.add(v.build(mats)); g.position.set(x, Y + 1.12, z); group.add(g);
    return { m, x, z, g, found, reveal: fresh.includes(m) ? 0 : null, spin: (i % 2 ? 1 : -1) * 0.35 };
  });
  // Partikel: kleine leuchtende Würfel, je Exot eigenes Verhalten
  const NP = 8, live = pots.filter((p) => p.found), n = Math.max(1, live.length * NP);
  const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), n); pm.frustumCulled = false; group.add(pm);
  const tmp = new THREE.Object3D(), c = new THREE.Color();
  const PCOL = { herz: 0xb0fff6, galaxie: 0xd8c0ff, diamantkrone: 0xffffff, phoenix: 0xffa030, kristall: 0xbfeaff, regenbogen: 0xffe03a, drache: 0x8ae85a, goldregen: 0xffd24a, neonpuls: 0x3cffe0 };
  live.forEach((p, i) => { for (let q = 0; q < NP; q++) pm.setColorAt(i * NP + q, c.setHex(PCOL[p.m] ?? 0xffffff)); });
  if (!live.length) { tmp.scale.setScalar(0); tmp.updateMatrix(); pm.setMatrixAt(0, tmp.matrix); }
  function tick(time, dt) {
    for (const p of pots) {
      if (!p.found) continue;
      p.g.rotation.y += p.spin * dt;
      if (p.reveal != null) { p.reveal += dt; const u = Math.min(1, p.reveal / 1.6), e = u < 1 ? 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2) : 1; p.g.scale.setScalar(Math.max(0.01, e)); p.g.rotation.y += (1 - u) * 6 * dt; if (u >= 1) p.reveal = null; }
    }
    live.forEach((p, i) => {
      const H = 2.4, rev = p.reveal != null ? 1 + (1 - Math.min(1, p.reveal / 1.6)) * 2 : 1;
      for (let q = 0; q < NP; q++) {
        const ph = (time * 0.6 + q / NP) % 1, a = q / NP * Math.PI * 2;
        let x = p.x, y = Y + 1.2, z = p.z, sc = 0.07;
        if (p.m === 'phoenix') { x += Math.sin(a + time) * 0.25; z += Math.cos(a + time) * 0.25; y += H * 0.8 + ph * 2.2; sc = 0.09 * (1 - ph); }
        else if (p.m === 'galaxie') { const r = 0.6; x += Math.sin(a + time * 1.4) * r; z += Math.cos(a + time * 1.4) * r; y += H * 0.5 + Math.sin(a * 2 + time) * 0.08; sc = 0.06; }
        else if (p.m === 'herz') { x += Math.sin(a + time * 0.7) * (0.5 + 0.15 * Math.sin(time + q)); z += Math.cos(a + time * 0.7) * 0.5; y += H * 0.5 + Math.sin(time * 1.3 + q) * 0.35; sc = q === 0 ? 0.18 + 0.06 * Math.sin(time * 4.8) : 0.06; if (q === 0) { x = p.x; z = p.z; y = Y + 1.2 + H * 0.47; } }
        else if (p.m === 'goldregen') { x += Math.sin(a) * 0.35; z += Math.cos(a) * 0.35; y += H * 0.75 - ph * 1.6; sc = 0.07; }
        else { const t = Math.sin(time * 3 + q * 1.7); x += Math.sin(a * 2.3) * 0.4; z += Math.cos(a * 1.7) * 0.4; y += H * (0.35 + (q % 4) * 0.12); sc = t > 0.6 ? 0.07 : 0.001; }
        tmp.position.set(x, y, z); tmp.rotation.set(time + q, time * 0.7, 0); tmp.scale.setScalar(sc * rev); tmp.updateMatrix(); pm.setMatrixAt(i * NP + q, tmp.matrix);
      }
    });
    pm.instanceMatrix.needsUpdate = true;
  }
  return { group, tick };
}
