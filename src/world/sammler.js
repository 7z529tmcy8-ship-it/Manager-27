// Sammlergarten im Baumhausimperium (Welt 7): offene Plattform in den Baumkronen mit 9 Sockeln – einer je Exot.
// Entdeckte Exoten stehen leuchtend auf ihrem Sockel und drehen sich langsam, unentdeckte als dunkle Silhouette.
// Partikel je Exot (Glut, Funkeln, Sternenring, Goldtropfen), neue Funde wachsen mit einer Enthüllung aus dem Sockel.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { plantModel } from './models.js';
import { GARDEN } from '../sim/data.js';
import { MUTATIONS, EXOTICS } from '../sim/lab.js';

const Y = 2.5, GY = Y + GARDEN.h, TOP = GY + 0.8, STONE = 0xc8c0ae, STONE2 = 0xb4ac9a, GOLD = 0xd8b030, DECK = [0x5a3a26, 0x4a3020];
/** Sockelplätze: vorne 5, hinten 4 */
export const SLOTS = (() => { const { x0, x1, z0, z1 } = GARDEN, fz = z1 - 2.3, bz = z0 + 2.5, w = x1 - x0; return [...[0, 1, 2, 3, 4].map((i) => [x0 + 2 + i * (w - 4) / 4, fz]), ...[0, 1, 2, 3].map((i) => [x0 + 2 + (w - 4) / 8 + i * (w - 4) / 4, bz])]; })();
/** Beispielpflanze eines Exoten für die Ausstellung */
const showStrain = (m) => { const M = MUTATIONS[m]; return { id: 'exo_' + m, crop: 'hanf', h: 1.05, w: 1.05, tint: M.tint ?? [0.3, 0.55, 0.28], bud: M.bud ?? [0.8, 0.8, 0.8], frost: M.fx?.frost ?? 0.2, late: null, mutation: m }; };
let seen = null;   // bisher bekannte Funde (für die Enthüllung beim nächsten Neubau)

/** Offene Plattform in den Baumkronen: Holzdeck auf Stelzen, Glasgeländer, Steg zum Pool-Baum, Aufzug zum Boden */
export function buildGardenStatic(b, ground = () => Y) {
  const { x0, x1, z0, z1 } = GARDEN, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  b.boxM(cx, GY - 0.5, cz, W, 0.5, D, DECK[0]);
  for (let x = x0 + 0.6; x < x1; x += 1.2) b.boxM(x, GY - 0.02, cz, 0.05, 0.03, D, DECK[1]);
  b.boxM(cx, GY + 0.01, z1 - 2.3, W - 1.2, 0.03, 1.8, STONE2); b.boxM(cx, GY + 0.01, z0 + 2.5, W - 1.2, 0.03, 1.8, STONE2);
  // Stelzen mit Streben, Lianen
  for (const x of [x0 + 0.5, cx, x1 - 0.5]) for (const z of [z0 + 0.5, z1 - 0.5]) {
    const g = ground(x, z); b.boxM(x, g, z, 0.7, GY - 0.5 - g, 0.7, 0x6a5440);
    b.boxM(x, GY - 3, z + (z < cz ? 1.2 : -1.2), 0.35, 0.35, 3, 0x5a463a, 'm', { tilt: z < cz ? 0.8 : -0.8 });
    b.boxM(x + 0.45, GY - 8, z, 0.18, 7.5, 0.18, 0x2f6a24);
  }
  // Glasgeländer mit Goldkante (niedrig, man sieht durch)
  for (const s of [-1, 1]) { b.boxM(cx, GY, cz + s * (D / 2 - 0.08), W, 0.9, 0.06, 0x9ad0e8, 'g'); b.boxM(cx, GY + 0.9, cz + s * (D / 2 - 0.08), W + 0.1, 0.1, 0.14, GOLD, 'c'); }
  for (const s of [-1, 1]) { const x = cx + s * (W / 2 - 0.08); b.boxM(x, GY, s > 0 ? cz - 1.6 : cz, 0.06, 0.9, s > 0 ? D - 3.2 : D, 0x9ad0e8, 'g'); b.boxM(x, GY + 0.9, s > 0 ? cz - 1.6 : cz, 0.14, 0.1, s > 0 ? D - 3.2 : D, GOLD, 'c'); }
  // Laternen auf den Ecken, Blumenkübel mit kleinen Palmen
  for (const [x, z] of [[x0 + 0.5, z0 + 0.5], [x1 - 0.5, z0 + 0.5], [x0 + 0.5, z1 - 0.5], [x1 - 0.5, z1 - 0.5], [cx, z0 + 0.5], [cx, z1 - 0.5]]) { b.boxM(x, GY, z, 0.14, 2, 0.14, 0x3a2a1a); b.boxM(x, GY + 2, z, 0.4, 0.45, 0.4, 0xffd890, 'e'); b.boxM(x, GY + 2.45, z, 0.5, 0.1, 0.5, 0x3a2a1a); }
  for (const [x, z] of [[x0 + 1.2, cz], [cx, cz]]) { b.boxM(x, GY, z, 1, 0.6, 1, 0x8a6a44); b.boxM(x, GY + 0.6, z, 0.18, 1.8, 0.18, 0x7a5a34); for (let k = 0; k < 4; k++) b.boxM(x + Math.sin(k * 1.57) * 0.6, GY + 2.3, z + Math.cos(k * 1.57) * 0.6, k % 2 ? 0.3 : 1.4, 0.12, k % 2 ? 1.4 : 0.3, 0x3a8a3a); for (let k = 0; k < 3; k++) b.boxM(x - 0.3 + k * 0.3, GY + 0.6, z + 0.35, 0.2, 0.2, 0.2, [0xe85a8a, 0xffd24a, 0xb469ff][k]); }
  // Steg hinüber zur Pool-Plattform (Baum C), Aufzug mit Käfig hinunter zum Boden
  b.boxM(x1 + 0.8, GY - 0.4, z0 + 1.4, 1.8, 0.4, 2.2, DECK[0]); for (const s of [-1, 1]) b.boxM(x1 + 0.8, GY, z0 + 1.4 + s * 1.05, 1.8, 0.9, 0.08, GOLD, 'c');
  { const ax = x0 - 1.4, az = z1 - 2, g = ground(ax, az);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.boxM(ax + dx * 0.9, g, az + dz * 0.9, 0.2, GY + 2.6 - g, 0.2, 0x3a2a1a);
    b.boxM(ax, GY + 2.6, az, 2.2, 0.25, 2.2, 0x5a3a26); b.boxM(ax, GY - 0.4, az, 1.6, 0.4, 1.6, DECK[0]); b.boxM(ax, GY, az, 1.5, 2.1, 1.5, 0xd8b04a, 'g'); b.boxM(x0 - 0.35, GY - 0.4, az, 0.7, 0.4, 1.4, DECK[0]); }
  // Sockel: Steinsäule, Goldrand, Namensplatte
  for (const [x, z] of SLOTS) {
    b.boxM(x, GY, z, 1.4, 0.15, 1.4, STONE2); b.boxM(x, GY + 0.15, z, 1.0, 0.55, 1.0, STONE); b.boxM(x, GY + 0.7, z, 1.25, 0.1, 1.25, GOLD, 'c');
    b.boxM(x, GY + 0.22, z + 0.51, 0.6, 0.25, 0.04, 0x2a2a2a); b.boxM(x, GY + 0.3, z + 0.53, 0.42, 0.08, 0.02, GOLD);
  }
}

export function buildGardenDynamic(s, mats) {
  const group = new THREE.Group(); group.name = 'sammlergarten';
  const col = s.collection ?? {}, keys = EXOTICS.filter((m) => col[m]);
  const fresh = seen ? keys.filter((k) => !seen.includes(k)) : []; seen = keys;
  const pots = EXOTICS.map((m, i) => {
    const [x, z] = SLOTS[i], found = !!col[m], v = new VB(); v.at(0, 0, 0, 0, 1);
    plantModel(v, showStrain(m), 1, !found);
    const g = new THREE.Group(); g.add(v.build(mats)); g.position.set(x, TOP, z); group.add(g);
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
        let x = p.x, y = TOP + 0.1, z = p.z, sc = 0.07;
        if (p.m === 'phoenix') { x += Math.sin(a + time) * 0.25; z += Math.cos(a + time) * 0.25; y += H * 0.8 + ph * 2.2; sc = 0.09 * (1 - ph); }
        else if (p.m === 'galaxie') { const r = 0.6; x += Math.sin(a + time * 1.4) * r; z += Math.cos(a + time * 1.4) * r; y += H * 0.5 + Math.sin(a * 2 + time) * 0.08; sc = 0.06; }
        else if (p.m === 'herz') { x += Math.sin(a + time * 0.7) * (0.5 + 0.15 * Math.sin(time + q)); z += Math.cos(a + time * 0.7) * 0.5; y += H * 0.5 + Math.sin(time * 1.3 + q) * 0.35; sc = q === 0 ? 0.18 + 0.06 * Math.sin(time * 4.8) : 0.06; if (q === 0) { x = p.x; z = p.z; y = TOP + 0.1 + H * 0.47; } }
        else if (p.m === 'goldregen') { x += Math.sin(a) * 0.35; z += Math.cos(a) * 0.35; y += H * 0.75 - ph * 1.6; sc = 0.07; }
        else { const t = Math.sin(time * 3 + q * 1.7); x += Math.sin(a * 2.3) * 0.4; z += Math.cos(a * 1.7) * 0.4; y += H * (0.35 + (q % 4) * 0.12); sc = t > 0.6 ? 0.07 : 0.001; }
        tmp.position.set(x, y, z); tmp.rotation.set(time + q, time * 0.7, 0); tmp.scale.setScalar(sc * rev); tmp.updateMatrix(); pm.setMatrixAt(i * NP + q, tmp.matrix);
      }
    });
    pm.instanceMatrix.needsUpdate = true;
  }
  return { group, tick };
}
