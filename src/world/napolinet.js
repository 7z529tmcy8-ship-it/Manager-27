// Welt 12 Porto Vesta: Fahrspuren und Fußwege der Stadt (reine Geometrie, ohne Three.js – testbar).
// Fahrspuren folgen den echten Straßen (Ebene: gerade Straßen in x-Richtung, Hang: Terrassenstraßen entlang hillZ)
// und enden dort, wo Plätze, Kastell, Wasser oder Stadtrand die Straße unterbrechen.
import { riverX, riverHalf, waterAt, PLAZAS, VZSITE } from './map.js';
import { CLUB, PLOTS } from '../sim/data.js';
import * as NP from './napoli.js';

const inR = (x, z, r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
const padHit = (x, z) => [VZSITE, CLUB].some((r) => x > r.x0 - 2 && x < r.x1 + 2 && z > r.z0 - 2 && z < r.z1 + 2) || Object.values(PLOTS).some((p) => Math.abs(x - p.x) < p.w / 2 + 2 && Math.abs(z - p.z) < p.d / 2 + 2);
const inPlaza = (x, z) => PLAZAS.some((p) => Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2);
/** Platz, Kastell, Promenade, Kai oder Grundstück (keine Gasse, keine Fahrbahn) */
function blockedArea(x, z) { const L = NP.LANDMARKS; return inR(x, z, L.piazza) || inR(x, z, L.castello) || inPlaza(x, z) || NP.inQuay(x, z, 1) || padHit(x, z); }
/** Liegt (x, z) auf befahrbarem Straßenpflaster der Stadt? */
export function drivable(x, z) {
  if (NP.streetAt(x, z) !== 'st') return false;
  if (NP.cityMask(x, z, riverX(z) + riverHalf(z)) < 0.5 || waterAt(x, z)) return false;   // Kreuzungen mit den alten Landstraßen sind befahrbar
  const L = NP.LANDMARKS;
  if (inR(x, z, L.piazza) || inR(x, z, L.castello) || inR(x, z, L.lungo) || inPlaza(x, z) || NP.inQuay(x, z, 1) || padHit(x, z)) return false;   // Grundstücke, Club und Versandzentrum bleiben frei
  return true;
}
/** Zerlegt eine abgetastete Linie in befahrbare Stücke (mindestens minLen Meter) */
function pieces(pts, minLen = 30) {
  const out = []; let cur = [];
  for (const p of pts) {
    if (drivable(p[0], p[1])) cur.push(p);
    else { if (cur.length) out.push(cur); cur = []; }
  }
  if (cur.length) out.push(cur);
  return out.filter((c) => Math.hypot(c.at(-1)[0] - c[0][0], c.at(-1)[1] - c[0][1]) >= minLen);
}
let LANES = null;
/** Alle Fahrspur-Mittellinien als Punktlisten [[x, z], …] (Abstand 2 m) */
export function streetLanes() {
  if (LANES) return LANES;
  LANES = [];
  for (const sz of NP.PLAIN_ST) { const pts = []; for (let x = -10; x <= NP.CITY_X1; x += 2) pts.push([x, sz]); LANES.push(...pieces(pts)); }
  for (let k = 0; k <= NP.TOP_K; k++) {   // Terrassenstraßen am Hang (Mitte der Straße südlich jeder Terrasse)
    const pts = []; for (let x = -10; x <= NP.HILL_X1 + 12; x += 2) pts.push([x, NP.stripSouth(x, k) - NP.ST_W / 2]);
    LANES.push(...pieces(pts));
  }
  return LANES;
}
/** Fußwege: Gassen (quer), Gehsteige an den Straßenrändern, Promenade, Plätze */
export function walkLines() {
  const out = [];
  for (let row = 1; row < NP.PLAIN_ST.length; row++) for (const vx of NP.vicoli(row)) {
    const z0 = NP.PLAIN_ST[row - 1] + NP.ST_W / 2 + 0.5, z1 = NP.PLAIN_ST[row] - NP.ST_W / 2 - 0.5;
    let ok = true; for (let z = z0; z <= z1 && ok; z += 1) ok = NP.streetAt(vx, z) === 'vic' && NP.cityMask(vx, z, riverX(z) + riverHalf(z)) >= 0.5 && !waterAt(vx, z) && !blockedArea(vx, z);
    if (ok) out.push([[vx, z0], [vx, z1]]);   // nur Gassen, die wirklich zwischen Häusern liegen (nicht über Piazza, Kastell, Grundstücke)
  }
  for (const L of streetLanes()) for (const side of [-1.7, 1.7]) out.push(L.filter((_, i) => i % 3 === 0 || i === L.length - 1).map(([x, z]) => [x, z + side]));   // Gehsteige
  const lu = NP.LANDMARKS.lungo; out.push([[lu.x0 + 2, lu.z1 - 6], [lu.x1 - 2, lu.z1 - 6]], [[lu.x0 + 4, lu.z1 - 9], [lu.x1 - 4, lu.z1 - 9]]);
  const pz = NP.LANDMARKS.piazza; out.push([[pz.x0 + 4, pz.z0 + 6], [pz.x1 - 4, pz.z0 + 6], [pz.x1 - 4, pz.z1 - 6], [pz.x0 + 4, pz.z1 - 6], [pz.x0 + 4, pz.z0 + 6]]);
  for (const p of PLAZAS) out.push([[p.x - p.w / 2 + 2, p.z - p.d / 2 + 2], [p.x + p.w / 2 - 2, p.z + p.d / 2 - 2]], [[p.x + p.w / 2 - 2, p.z - p.d / 2 + 2], [p.x - p.w / 2 + 2, p.z + p.d / 2 - 2]]);
  return out;
}
/** Länge einer Linie und Punkt + Richtung nach s Metern */
export const lineLen = (L) => { let s = 0; for (let i = 1; i < L.length; i++) s += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); return s; };
export function lineAt(L, s) {
  for (let i = 1; i < L.length; i++) {
    const dx = L[i][0] - L[i - 1][0], dz = L[i][1] - L[i - 1][1], l = Math.hypot(dx, dz);
    if (s <= l || i === L.length - 1) { const t = Math.max(0, Math.min(1, l ? s / l : 0)); return { x: L[i - 1][0] + dx * t, z: L[i - 1][1] + dz * t, dx: dx / (l || 1), dz: dz / (l || 1) }; }
    s -= l;
  }
  return { x: L[0][0], z: L[0][1], dx: 1, dz: 0 };
}
