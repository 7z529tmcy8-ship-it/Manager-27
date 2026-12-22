// Staudamm & Bergsee (Terra Grande, Großprojekt 4): Bogengewichtsmauer am Auslauf des Bergsees mit
// Stützpfeilern, Kronenstraße, Hochwasserentlastung mit Tosbecken und Wasserfall, Kraftwerk mit Druckrohren
// und Umspannwerk, Kronenhaus, Aussichtsplattform und Schiffsanleger. Beton in warmem Grau, Naturstein an den Flanken.
import { VB } from './voxel.js';
import { heightAt } from './map.js';
import { TERRA_OFF } from './terra.js';
import { hash, strip, track } from './gp_kit.js';

const O = TERRA_OFF;
const CON = 0xb8b4aa, CON2 = 0xa8a49a, CON3 = 0x989488, ROCK = 0x8a8478, STEEL = 0x5a6068, WATER = 0x5aa8c8, FOAM = 0xe8f2f4, ROOF = 0x6a4a3a, LAKE_Y = 14;
const X0 = 26, X1 = 102, MID = 64;
/** Mauerachse: leichter Bogen gegen den See (Norden) */
const axisZ = (x) => -399 - 4 * (1 - ((x - MID) / ((X1 - X0) / 2)) ** 2);
const crestY = (L) => (L >= 5 ? 22 : L >= 2 ? 19.5 : 15.6);

function wall(K, L) {
  const top = crestY(L), xa = L >= 2 ? X0 : 46, xb = L >= 2 ? X1 : 82;
  for (let x = xa; x < xb; x += 2) {
    const z = axisZ(x + 1), yaw = Math.atan2(2, axisZ(x + 2) - axisZ(x)) - Math.PI / 2, g = Math.min(K.ground(x + 1, z + 4), K.ground(x + 1, z + 8), 13) - 1;
    const H = top - g, spill = L >= 4 && x >= 56 && x < 72;
    // Wasserseite senkrecht, Luftseite gestuft geneigt
    K.box(x + 1, g, z - 1, 2.05, (spill ? top - 2.2 : top) - g, 3, CON, 'm', { yaw });
    // Luftseite: eine geneigte Betonplatte vom Fuß bis unter die Krone (Böschung 0,7 : 1)
    { const Hs = (spill ? top - 2.2 : top) - g, run = Hs * (L >= 2 ? 0.7 : 0.5), len = Math.hypot(Hs, run), t = -Math.atan2(run, Hs);
      K.box(x + 1, g, z + 0.5 + run, 2.05, len, 1.6, (Math.floor(x / 2) % 2) ? CON2 : CON, 'm', { yaw, tilt: t });
      K.box(x + 1, g, z + 0.5 + run * 0.45, 2.0, Hs * 0.5, run * 0.9, CON3, 'm', { yaw }); }
    if (!spill) { K.box(x + 1, top, z - 2.3, 2.05, 1.1, 0.4, CON3, 'm', { yaw }); K.box(x + 1, top, z + 1.6, 2.05, 1.1, 0.4, CON3, 'm', { yaw }); K.box(x + 1, top - 0.05, z - 0.4, 2.05, 0.1, 3.4, 0x6a6a6a, 'm', { yaw }); }
  }
  // Flanken: Felsschüttung an den Hang
  for (const [x, s] of [[xa - 2, -1], [xb + 2, 1]]) for (let k = 0; k < 4; k++) { const xx = x + s * k * 3, z = axisZ(Math.min(X1, Math.max(X0, xx))), g = K.ground(xx, z); if (top - k * 1.5 > g) K.box(xx, g - 0.5, z, 4, top - k * 1.5 - g + 0.5, 10 - k, ROCK); }
}
export function buildDamm(K, L) {
  const top = crestY(L);
  wall(K, L);
  // Zufahrt von der Staudammstraße auf die Krone
  track(K, [[56, -387], [30, -387], [22, -390], [20, -396]], 4.5, 0x8a8a84);   // am Kraftwerk vorbei, nicht über das Tosbecken
  // Wärterhaus (Stufe 1, später Kronenhaus)
  { const x = L >= 2 ? X1 + 8 : 88, z = axisZ(Math.min(X1, x)) + 2, y = Math.max(K.ground(x, z), L >= 2 ? top : 0);
    K.local(x, y, z, 0, (b) => { b.box(0, 0, 0, 6, 3.2, 5, 0xd8d0c0); b.box(0, 3.2, 0, 6.6, 0.3, 5.6, 0x8a8478); for (let k = 0; k < 3; k++) b.box(0, 3.5 + k * 0.45, 0, 6 - k * 1.8, 0.45, 5.2 - k * 1.4, ROOF); b.box(0, 0.3, 2.52, 1.0, 2.2, 0.05, 0x4a3a2a); b.box(2, 1.1, 2.52, 1.2, 1.1, 0.05, 0x2a3440, 'g'); });
    if (L >= 2 && y > K.ground(x, z) + 0.5) K.box(x, K.ground(x, z), z, 6.2, y - K.ground(x, z), 5.2, ROCK); }
  if (L >= 3) {
    // Kraftwerk am Westufer unterhalb der Mauer, Druckrohre von der Krone, Umspannwerk auf dem Plateau, Leitung nach Westen
    const px = 40, pz = -393, py = K.ground(px, pz);
    K.local(px, py, pz, 0, (b) => { b.box(0, -1.5, 0, 16, 1.5, 7, CON3); b.box(0, 0, 0, 15, 7, 6, 0xc8c0b0); b.box(0, 7, 0, 15.6, 0.5, 6.6, CON3); for (let x = -6; x <= 6; x += 3) b.box(x, 1.5, 3.02, 1.6, 4.2, 0.06, 0x2a3440, 'g'); b.box(4, 0, 3.02, 2.6, 3.4, 0.08, 0x5a5a5a); });
    for (let k = 0; k < 3; k++) { const x = 36 + k * 4, za = axisZ(x) + 1.5, zb = pz - 3.2, ya = top - 3, yb = py + 2, len = Math.hypot(za - zb, ya - yb); K.box(x, yb, zb, 1.2, len, 1.2, STEEL, 'm', { tilt: Math.atan2(za - zb, ya - yb) }); }
    strip(K, 2, -404, 20, -392, 0x8a8a84);
    for (let x = 4; x < 20; x += 4) for (let z = -402; z < -393; z += 4) { const y = K.ground(x, z); K.box(x, y, z, 1.6, 2.2, 1.2, 0x8a9098); K.box(x, y + 2.2, z, 0.3, 1.4, 0.3, 0xd8d8d8); }
    for (const [x, z] of [[-8, -396], [-34, -392], [-60, -388]]) { const y = K.ground(x, z); for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) K.box(x + dx * 0.5, y, z + dz * 0.5, 0.25, 16, 0.25, STEEL); K.box(x, y + 12, z, 0.4, 0.3, 7, STEEL); K.box(x, y + 15.5, z, 0.4, 0.3, 5, STEEL); for (let h = 3; h < 15; h += 3) K.box(x, y + h, z, 1.6, 0.15, 1.6, STEEL); }
  }
  if (L >= 4) {
    // Hochwasserentlastung: Überlauf in der Mauermitte, Schussrinne und Tosbecken
    for (let x = 56; x < 72; x += 2) { const z = axisZ(x + 1); K.box(x + 1, top - 2.2, z - 1.5, 2.05, 0.15, 4, WATER, 'g'); }
    for (const x of [55, 73]) { const z = axisZ(x); K.box(x, K.ground(x, z + 6) - 0.5, z + 2, 1.6, top - K.ground(x, z + 6) + 1.6, 14, CON3); K.box(x, top, z - 1, 1.6, 2.6, 5, CON3); }
    K.box(64, top + 1.6, axisZ(64) - 0.6, 20, 1.0, 4.5, CON2);   // Brücke über dem Überlauf
    const zb = -394.5, yb = 9.2;
    K.box(64, yb - 1.2, zb, 22, 1.3, 5, CON3); K.box(64, yb + 0.05, zb, 20, 0.1, 4, WATER, 'g');
    for (let k = 0; k < 6; k++) K.box(58 + k * 2.4, yb + 0.15, zb - 1.5 + hash(k) * 3, 1.6, 0.3, 1.2, FOAM);
  }
  if (L >= 5) {
    // Aussichtsplattform am Westende, Schiffsanleger am See
    { const x = X0 - 10, z = axisZ(X0) - 2, y = top; K.box(x, K.ground(x, z) - 0.5, z, 10, y - K.ground(x, z) + 0.5, 8, ROCK); K.box(x, y, z, 10.6, 0.3, 8.6, CON2); for (const [dx, dz, w, d] of [[0, -4.3, 10.6, 0.1], [0, 4.3, 10.6, 0.1], [-5.3, 0, 0.1, 8.6]]) K.box(x + dx, y + 0.3, z + dz, w, 1.0, d, STEEL); for (let k = 0; k < 2; k++) K.box(x - 3 + k * 6, y + 0.3, z, 0.6, 1.1, 0.4, 0x3a3a3a); }
    { const x = 30, z = -410; for (let k = 0; k < 6; k++) K.box(x, LAKE_Y + 0.9, z - k * 3, 3, 0.25, 3.1, 0x8a6a44); K.box(x - 5, Math.max(K.ground(x - 5, z + 4), LAKE_Y), z + 4, 6, 3, 4, 0xd8d0c0); K.box(x - 5, Math.max(K.ground(x - 5, z + 4), LAKE_Y) + 3, z + 4, 6.6, 0.6, 4.6, ROOF); }
  }
}

/** Bewegung: Wasserfall-Gischt am Überlauf (Stufe 4+), Ausflugsschiff auf dem Bergsee (Stufe 5) */
export function dammDynamic(L, mats, group) {
  const ticks = [], mk = (draw) => { const b = new VB(); b.at(0, 0, 0, 0, 1); draw(b); const g = b.build(mats); group.add(g); return g; };
  if (L >= 4) {
    const top = crestY(L), z0 = axisZ(64) + 0.5 + TERRA_OFF.z;
    const drops = Array.from({ length: 18 }, (_, k) => ({ g: mk((b) => b.box(0, 0, 0, 1.2, 1.6, 0.6, k % 3 ? WATER : FOAM, k % 3 ? 'g' : 'm')), k }));
    ticks.push((t) => { for (const D of drops) { const u = (t * 0.6 + D.k / 18) % 1, x = 57 + (D.k % 8) * 2 + TERRA_OFF.x; D.g.position.set(x, top - 2.2 - u * (top - 10), z0 + 1 + u * 6); } });
  }
  if (L >= 5) {
    const boat = mk((b) => { b.box(0, -0.4, 0, 3, 1.2, 10, 0xf2f2ee); b.box(0, 0.8, -0.5, 2.6, 1.8, 6, 0xd8d0c0); b.box(0, 1.2, -0.5, 2.7, 0.8, 5.6, 0x2a3440, 'g'); b.box(0, 2.6, -0.5, 3.0, 0.2, 6.6, 0x2f6a8a); b.box(0, 0.3, 0, 3.05, 0.3, 10.05, 0x2f6a8a); });
    ticks.push((t) => { const a = t * 0.03, x = 60 + Math.cos(a) * 55 + TERRA_OFF.x, z = -455 + Math.sin(a) * 26 + TERRA_OFF.z; boat.position.set(x, LAKE_Y + 0.15, z); boat.rotation.y = Math.atan2(-Math.sin(a) * 55, Math.cos(a) * 26); });
  }
  if (!ticks.length) return null;
  return { group, tick(t) { for (const f of ticks) f(t); } };
}
