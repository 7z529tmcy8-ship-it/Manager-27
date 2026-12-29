// Welt 12: Lavaströme des Monte Vesta (reine Geometrie ohne Three.js, damit Tests sie prüfen können)
import { heightAt, VESTA, HALF, waterAt, riverX, riverHalf } from './map.js';
import * as NP from './napoli.js';

export const r01 = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const CX = VESTA.x, CZ = VESTA.z;
/** Richtungen der Rinnen vom Kraterrand: meist zur Stadt hin (gut sichtbar), sie enden aber vor den Vulkansiedlungen */
const ANG = [Math.PI / 2, Math.PI * 0.32, Math.PI * 0.64, Math.PI * 0.18, Math.PI * 0.42, -Math.PI / 4, Math.PI * 0.56];
export const SEG = 72;

/** Lavastrom: vom Kraterrand dem steilsten Gefälle folgen, vor Stadt, Weilern, Festung, Wasser und Kartenrand anhalten */
export function flowPath(a, seed) {
  let x = CX + Math.cos(a) * 19, z = CZ + Math.sin(a) * 19, dx = Math.cos(a), dz = Math.sin(a);
  const pts = [];
  for (let i = 0; i < SEG; i++) {
    pts.push([x, z, dx, dz]);
    const e = 1.6, gx = heightAt(x + e, z) - heightAt(x - e, z), gz = heightAt(x, z + e) - heightAt(x, z - e), gl = Math.hypot(gx, gz);
    if (gl > 0.05) { dx = lerp(dx, -gx / gl, 0.4); dz = lerp(dz, -gz / gl, 0.4); }
    const w = (r01(seed, i) - 0.5) * 0.35, c = Math.cos(w), s = Math.sin(w); [dx, dz] = [dx * c - dz * s, dx * s + dz * c];
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    x += dx * 1.7; z += dz * 1.7;
    if (Math.abs(x) > HALF - 8 || Math.abs(z) > HALF - 8 || waterAt(x, z) || heightAt(x, z) < 3) break;
    if (NP.cityMask(x, z, riverX(z) + riverHalf(z)) > 0 || NP.vorMask(x + dx * 7, z + dz * 7) > 0 || Math.hypot(x - NP.LANDMARKS.elmo.x, z - NP.LANDMARKS.elmo.z) < 36) break;
  }
  return pts;
}
/** Rinnen des Ausbruchs Nr. k (zwei oder drei Ströme) */
export function flowsOf(k) {
  const n = 2 + (r01(k, 9) < 0.5 ? 1 : 0), out = [];
  for (let i = 0; i < ANG.length && out.length < n; i++) { const f = flowPath(ANG[(k * 3 + i * 2) % ANG.length], k * 10 + i); if (f.length >= 12) out.push(f); }   // zu kurze Rinnen auslassen
  return out;
}

