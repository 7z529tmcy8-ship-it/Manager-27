// Bonuswelt Saint-Valéry: Straßendetails in der ganzen Stadt und die Fußgängerbrücke mit Liebesschlössern.
// Alles steht auf Gehwegen (nie auf der Fahrbahn, nie vor Hauseingängen): Platanen und Laternen am Boulevard,
// Laternen an den Rues, Litfaßsäulen, grüne Trinkbrunnen, Mietrad-Stationen, Zeitungskioske, Metro-Eingänge,
// Café-Terrassen, Zebrastreifen an allen Kreuzungen.
import { PY, RIVER, STREETS, WALK, QUARTER, ETOILE, FOOTBRIDGE, etoileAt } from './paris.js';
import { planeTree, lamp, cafe, kiosk, metro } from './pariscity.js';

const IRON = 0x2a3a30, GREEN = 0x2f5a3e;
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const inQ = (x, z) => x > QUARTER[0] - 2 && x < QUARTER[2] + 2 && z > QUARTER[1] - 2 && z < QUARTER[3] + 2;

function wallace(b, x, z) {   // grüner Trinkbrunnen mit vier Karyatiden-Stützen und Kuppeldach
  b.boxM(x, PY, z, 0.9, 0.5, 0.9, GREEN); b.boxM(x, PY + 0.5, z, 0.3, 1.5, 0.3, GREEN);
  for (const [dx, dz] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]]) b.boxM(x + dx, PY + 0.5, z + dz, 0.12, 1.4, 0.12, GREEN);
  b.boxM(x, PY + 1.9, z, 1, 0.2, 1, GREEN); b.boxM(x, PY + 2.1, z, 0.6, 0.3, 0.6, GREEN); b.boxM(x, PY + 2.4, z, 0.2, 0.3, 0.2, GREEN);
}
function bikes(b, x, z, along) {   // Mietrad-Station: Säule, Andockbügel, Räder in Türkis
  b.boxM(x, PY, z, 0.5, 1.8, 0.5, 0x3a4a52); b.boxM(x, PY + 1.2, z, 0.52, 0.4, 0.52, 0x3fb6bf, 'e');
  for (let k = 1; k <= 5; k++) { const px = along ? x + k * 1.1 : x, pz = along ? z : z + k * 1.1; b.boxM(px, PY, pz, 0.12, 0.8, 0.12, 0x5a5e62); if (hash(px, pz) > 0.3) { b.boxM(px, PY + 0.3, pz, along ? 0.1 : 1.6, 0.6, along ? 1.6 : 0.1, 0x2fa0a8); b.boxM(px, PY + 0.9, pz, along ? 0.1 : 0.5, 0.08, along ? 0.5 : 0.1, 0x2a2a2a); } }
}
function newsKiosk(b, x, z) {   // Zeitungskiosk: grünes Häuschen mit Kuppeldach und Auslage
  b.boxM(x, PY, z, 2.4, 2.4, 2.4, GREEN); b.boxM(x, PY + 0.8, z, 2.46, 1.0, 2.46, 0xe8d8a0); for (let k = 0; k < 4; k++) b.boxM(x - 0.9 + k * 0.6, PY + 0.9, z + 1.25, 0.45, 0.6, 0.04, [0xc0392b, 0x2f5fa8, 0xe8a83a, 0xf2f2ee][k]);
  b.boxM(x, PY + 2.4, z, 2.8, 0.25, 2.8, GREEN); b.boxM(x, PY + 2.65, z, 1.8, 0.5, 1.8, GREEN); b.boxM(x, PY + 3.15, z, 0.8, 0.4, 0.8, GREEN); b.boxM(x, PY + 3.55, z, 0.2, 0.4, 0.2, 0xd8b04a);
}

/** Liegt (x, z) frei für Straßenmöbel? Nicht in einer Kreuzung, nicht am Sternplatz, nicht im eigenen Viertel */
function freeSpot(x, z, self) {
  if (inQ(x, z) || Math.hypot(x - ETOILE.x, z - ETOILE.z) < ETOILE.r + 4 || Math.abs(x) > 276 || Math.abs(z) > 276) return false;
  return !STREETS.some((s) => s !== self && x > s[0] - 3 && x < s[2] + 3 && z > s[1] - 3 && z < s[3] + 3);
}

export function buildStreetDetails({ chunkOf }) {
  let n = 0;
  for (const s of STREETS) {
    const [x0, z0, x1, z1, kind] = s; if (kind === 'quai') continue;
    const ns = x1 - x0 < z1 - z0, w = WALK[kind], a0 = ns ? z0 : x0, a1 = ns ? z1 : x1;
    const at = (a, side, d) => (ns ? [side < 0 ? x0 + d : x1 - d, a] : [a, side < 0 ? z0 + d : z1 - d]);   // d = Abstand von der Hauskante
    const step = kind === 'boulevard' ? 9 : 26;
    for (let a = a0 + 6, k = 0; a < a1 - 4; a += step, k++) for (const side of [-1, 1]) {
      if (kind !== 'boulevard' && (k + (side > 0 ? 1 : 0)) % 2) continue;   // Rues: Laternen versetzt
      const [px, pz] = at(a, side, kind === 'boulevard' ? 1.9 : w - 0.45); if (!freeSpot(px, pz, s)) continue;
      const b = chunkOf(px, pz);
      if (kind === 'boulevard' && k % 2 === 0) planeTree(b, px, pz); else lamp(b, px, pz); n++;
    }
    // Möbel in größerem Abstand: Litfaßsäulen, Trinkbrunnen, Mietrad-Stationen, Kioske, Cafés
    for (let a = a0 + 18, k = 0; a < a1 - 12; a += 37, k++) {
      const side = k % 2 ? 1 : -1, r = hash(a, x0 + z0);
      if (kind === 'boulevard') {
        const [px, pz] = at(a, side, 3.4); if (!freeSpot(px, pz, s)) continue;
        const b = chunkOf(px, pz);
        if (r < 0.35) cafe(b, px - 4, pz, 5, true, [0xa8323a, 0x2f5a3a, 0x24406a][k % 3]); else if (r < 0.55) newsKiosk(b, px, pz); else if (r < 0.7) metro(b, px, pz, true); else kiosk(b, px, pz);
      } else {
        const [px, pz] = at(a, side, 0.9); if (!freeSpot(px, pz, s) || !freeSpot(ns ? px : px + 6, ns ? pz + 6 : pz, s)) continue;
        const b = chunkOf(px, pz);
        if (r < 0.3) kiosk(b, px, pz); else if (r < 0.55) wallace(b, px, pz); else if (r < 0.8) bikes(b, px, pz, !ns); else continue;
      }
      n++;
    }
  }
  // Zebrastreifen an allen Kreuzungen außerhalb des eigenen Viertels: über die Fahrbahn, kurz vor der Kreuzung
  for (const A of STREETS) for (const B of STREETS) {
    if (A === B || A[4] === 'quai') continue;
    const aNS = A[2] - A[0] < A[3] - A[1], bNS = B[2] - B[0] < B[3] - B[1]; if (!aNS || bNS) continue;   // A Nord–Süd, B Ost–West
    if (!(A[0] < B[2] && A[2] > B[0] && B[1] < A[3] && B[3] > A[1])) continue;
    const cx = (A[0] + A[2]) / 2, cz = (B[1] + B[3]) / 2; if (inQ(cx, cz) || etoileAt(cx, cz)) continue;
    const wa = WALK[A[4]], wb = WALK[B[4]];
    for (const zz of [B[1] - 2, B[3] + 2]) { if (zz < A[1] + 1 || zz > A[3] - 1) continue; const b = chunkOf(cx, zz), L = A[2] - A[0] - 2 * wa; for (let k = 0; k < Math.floor(L / 1.2); k++) b.boxM(A[0] + wa + 0.6 + k * 1.2, PY + 0.02, zz, 0.6, 0.02, 3, 0xeeeeea); }
    for (const xx of [A[0] - 2, A[2] + 2]) { if (xx < B[0] + 1 || xx > B[2] - 1) continue; const b = chunkOf(xx, cz), L = B[3] - B[1] - 2 * wb; for (let k = 0; k < Math.floor(L / 1.2); k++) b.boxM(xx, PY + 0.02, B[1] + wb + 0.6 + k * 1.2, 3, 0.02, 0.6, 0xeeeeea); }
  }
  // Laternen auf den oberen Quais (Flussseite)
  for (let x = -270; x < 275; x += 20) for (const zq of [RIVER.quayN - 0.9, RIVER.quayS + 0.9]) { if (Math.abs(x - FOOTBRIDGE.x) < 6 || [-120, 20, 160].some((bx) => Math.abs(x - bx) < 10)) continue; lamp(chunkOf(x, zq), x, zq); }
  return n;
}

/** Fußgängerbrücke: Holzdeck auf Eisenbogen, Treppen an beiden Quais, Geländer voller bunter Liebesschlösser */
export function buildFootbridge({ chunkOf, mark }) {
  const { x, w } = FOOTBRIDGE, z0 = RIVER.quayN, z1 = RIVER.quayS, L = z1 - z0, zc = (z0 + z1) / 2, b = chunkOf(x, zc);
  const deck = (z) => { const t = (z - zc) / (L / 2); return PY + 1.2 + 1.4 * (1 - t * t); };
  const N = 20;
  for (let k = 0; k < N; k++) {
    const za = z0 + k * L / N, zb = za + L / N, ya = deck(za), yb = deck(zb), len = Math.hypot(zb - za, yb - ya), tilt = -Math.atan2(yb - ya, zb - za), zm = (za + zb) / 2, ym = (ya + yb) / 2;
    b.boxM(x, ym - 0.3, zm, w, 0.3, len + 0.05, 0x9a7a52, 'm', { tilt });
    for (const s of [-1, 1]) {
      b.boxM(x + s * (w / 2 - 0.1), ym, zm, 0.12, 1.1, len + 0.05, IRON, 'c', { tilt });
      for (let q = 0; q < 6; q++) b.boxM(x + s * (w / 2 + 0.02), ym + 0.2 + (q % 3) * 0.25, zm - len / 2 + (q + 0.5) * len / 6, 0.12, 0.14, 0.1, [0xe8c04a, 0xc0392b, 0xd8b04a, 0x2f5fa8, 0xe84a8a, 0xb0b4b8][(q + k) % 6], 'c');   // Schlösser
      b.boxM(x + s * (w / 2 - 0.1), ym - 0.8, zm, 0.3, 0.5, len + 0.05, IRON, 'c', { tilt });   // Träger
    }
  }
  // Treppen hinauf auf beiden Seiten (1,2 m über dem Quai)
  for (const [ze, dir] of [[z0, -1], [z1, 1]]) for (let k = 0; k < 4; k++) b.boxM(x, PY, ze + dir * (0.3 + k * 0.6), w, 1.2 - k * 0.3, 0.6, 0xcfc3a6);
  for (const z of [z0 + 7, z1 - 7]) {   // nicht in der Fahrrinne der Ausflugsboote
  const y = deck(z); b.boxM(x, -1.4, z, 1.2, y - 0.3 + 1.4 - 0.6, 1.2, IRON, 'c'); }   // schlanke Pfeiler
  mark(x, zc, 4);
}
