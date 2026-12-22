// Welt 10 Terra Grande: die Hauptstadt als lateinamerikanische Küstenstadt (Mexiko/Brasilien).
// Häuser mit 1–3 Geschossen stehen entlang der Straßen (Front zur Straße), dazwischen begrünte Innenhöfe.
// Zentrum dicht mit Zócalo und Kathedrale, Altstadt mit Mercado, Wohnviertel locker, Villen mit Pool,
// Strandpromenade mit Kiosken, großes Fußballstadion mit Vorplatz und Parkplatz.
// Maßstab: 1 Geschoss = 3,2 m, Gehweg 1,5 m, Auto 4,4 m, Figur 1,8 m. Modelle aus models.js in Voxel-Einheiten.
import * as M from './models.js';
import { buildQuarter, STYLES } from './terraquarter.js';
import { DISTRICTS, SITES, ROADS_T, PLAZAS_T } from './terraplan.js';
import { TERRA_OFF, terraRoadAt, terraWater, terraRailAt, shoreDistP, T_ROADW } from './terra.js';

const O = TERRA_OFF;
export const STATS = { bounds: 0, prop: 0, overlap: 0, road: 0, other: 0 };
/** Kaufbare Immobilien in der Hauptstadt (Spielkoordinaten); ihre Grundstücke bleiben frei */
export const TERRA_PROPS = { dorfhaus: [-60, 340], marktstand: [7, 442], werkstatt_dorf: [-136, 445], olivenhain: [-180, 295], fischerboot: [112, 520], cafe: [98, 360], gaestehaus: [-58, 472] };
const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const pip = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const districtAt = (px, pz) => DISTRICTS.find((d) => pip(d.poly, px, pz))?.id ?? 'wohnen';
const pick = (a, r) => a[Math.floor(r * a.length) % a.length];
// Warme Fassaden (Ocker, Terrakotta, Gelb, Türkis, Rosa, Himmelblau, Weiß, Koralle, Limette, Orange), Fensterläden, Dachziegel
const FAC = [0xe8a64a, 0xd9684a, 0xf2c94c, 0x3fa7a0, 0xe58a9a, 0x7fb3d5, 0xf4ede1, 0xe07a5f, 0x9cc46a, 0xf29e4c];
const SHUT = [0x2f6f5a, 0x2f5fa8, 0x8a3a2a, 0xf4ede1, 0x3a8a8a];
const TILE = [0xb5532d, 0xa84a28, 0xc0643a];
const AWN = [0xc0392b, 0x2f8a5a, 0xe8b030, 0x2f6fd8, 0xe86a2a];

/** Casa: Front zeigt nach +z (Straße). Meter-Box, Mitte unten. shop = Laden mit Markise im Erdgeschoss */
function casa(b, w, d, floors, r, o = {}) {
  const col = o.col ?? pick(FAC, r), sh = pick(SHUT, hash(r, 3)), H = floors * 3.2;
  b.box(0, 0, 0, w, 0.45, d, 0x8a7a68);                                       // Sockel
  b.box(0, 0.45, 0, w, H - 0.45, d, col);
  for (let f = 0; f < floors; f++) for (let x = -w / 2 + 1.5; x <= w / 2 - 1.4; x += 2.6) {
    const y = 1.0 + f * 3.2;
    if (f === 0 && o.shop) continue;
    if (f === 0 && Math.abs(x) < 1.3) continue;                                  // Tür in der Mitte
    b.box(x, y, d / 2 + 0.02, 1.0, 1.5, 0.06, 0x2a3540, 'g');
    b.box(x - 0.75, y, d / 2 + 0.05, 0.35, 1.5, 0.08, sh); b.box(x + 0.75, y, d / 2 + 0.05, 0.35, 1.5, 0.08, sh);
    if (f > 0) b.box(x, y - 0.25, d / 2 + 0.1, 1.2, 0.12, 0.2, 0xe8dcc0);
  }
  if (o.shop) { b.box(0, 0.45, d / 2 + 0.03, w - 1.2, 2.4, 0.06, 0x3a4a52, 'g'); b.box(0, 2.9, d / 2 + 0.9, w - 0.8, 0.12, 1.8, pick(AWN, hash(r, 5)), 'm', { tilt: -0.25 }); }
  else b.box(0, 0.45, d / 2 + 0.04, 1.3, 2.3, 0.08, 0x6a3e24);
  for (let f = 1; f < floors; f++) if (hash(r, f) < 0.65) {                     // Balkone mit Geländer und Blumen
    const bx = (hash(r, f + 7) - 0.5) * (w - 4), y = f * 3.2;
    b.box(bx, y, d / 2 + 0.55, 2.6, 0.14, 1.1, 0xd8d0bc); b.box(bx, y + 0.14, d / 2 + 1.05, 2.6, 0.9, 0.08, 0x2a2a2a); for (const s of [-1.25, 1.25]) b.box(bx + s, y + 0.14, d / 2 + 0.55, 0.08, 0.9, 1.1, 0x2a2a2a);
    b.box(bx - 0.8, y + 0.14, d / 2 + 0.9, 0.4, 0.35, 0.3, 0xb5532d); b.box(bx - 0.8, y + 0.49, d / 2 + 0.9, 0.5, 0.3, 0.4, 0x4f9a3a);
  }
  if (o.pitched ?? hash(r, 9) < 0.55) {                                         // Terrakotta-Dach in Stufen (Voxel)
    const t = pick(TILE, hash(r, 11)); for (let k = 0; k < 4; k++) b.box(0, H + k * 0.38, 0, w + 0.5, 0.4, (d + 0.8) * (1 - k * 0.24), k === 3 ? M.darker(t, 0.9) : t);
  } else {                                                                     // Flachdach mit Dachterrasse
    b.box(0, H, 0, w + 0.15, 0.6, d + 0.15, M.darker(col, 0.85)); b.box(0, H, 0, w - 0.5, 0.65, d - 0.5, 0xc89a72);
    if (hash(r, 13) < 0.6) b.box(w / 2 - 1.2, H + 0.65, -d / 2 + 1.2, 1.1, 1.2, 1.1, 0x2a2a2a);   // Wassertank
    if (hash(r, 15) < 0.5) { b.box(-w / 4, H + 0.65, 0, 0.08, 2.2, 0.08, 0xd8d8d8); b.box(-w / 4, H + 2.85, 0, 2.4, 0.12, 2.4, pick(AWN, hash(r, 17))); for (const s of [-1, 1]) b.box(-w / 4 + s * 1.4, H + 0.65, 0, 0.5, 0.45, 0.5, 0x4f9a3a); }
  }
}
function villa(b, r) {
  const col = pick([0xf4ede1, 0xf2e2c4, 0xe8a64a, 0xf6efe6], r), t = pick(TILE, r);
  b.box(-1.5, 0, 0, 15, 0.45, 10, 0x9a8f7a); b.box(-1.5, 0.45, 0, 15, 3, 10, col); b.box(-4, 3.45, 0.5, 9, 3, 7.5, col);
  for (let k = 0; k < 3; k++) b.box(-4, 6.45 + k * 0.4, 0.5, 9.6, 0.42, (8.3) * (1 - k * 0.3), t);
  b.box(3.5, 3.45, 0, 6, 0.25, 10.2, 0xd8d0bc); b.box(3.5, 3.7, 5, 6, 0.9, 0.08, 0x2a2a2a);                // Dachterrasse mit Geländer
  for (let x = -7.5; x < 5; x += 2.6) b.box(x, 1, 5.02, 1.8, 2.1, 0.06, 0x3a5a6a, 'g');
  b.box(0, 0, -9.5, 9, 0.3, 5, 0xe8e2d0); b.box(0, 0.06, -9.5, 7.4, 0.3, 3.4, 0x3fb6d6, 'g');            // Pool im Garten
  for (const x of [-6, 6]) { b.box(x, 0, -9.5, 0.9, 0.5, 0.9, 0xb5532d); b.box(x, 0.5, -9.5, 1.2, 0.8, 1.2, 0x4f9a3a); }
}
function cathedral(b) {
  const W = 0xf2e2c4, T = 0xc89a5a;
  b.box(0, 0, 0, 16, 13, 28, W); for (let k = 0; k < 3; k++) b.box(0, 13 + k * 0.6, 0, 16.5 - k * 4, 0.6, 28.5, T);
  for (const s of [-1, 1]) { b.box(s * 6, 0, 12, 5, 22, 5, W); b.box(s * 6, 22, 12, 5.6, 0.6, 5.6, T); b.box(s * 6, 22.6, 12, 3.4, 3.4, 3.4, W); b.box(s * 6, 26, 12, 2.4, 2.4, 2.4, 0xd8b04a); b.box(s * 6, 18, 14.55, 1.6, 2.6, 0.1, 0x3a3a3a); }
  b.box(0, 0, 14.05, 3.4, 6, 0.1, 0x6a3e24); b.box(0, 7.5, 14.05, 3, 3, 0.1, 0x6a8ad8, 'g'); b.box(0, 13, 13.6, 4, 4, 1, W);
}
function bandstand(b) { for (let a = 0; a < 8; a++) b.box(Math.cos(a * 0.785) * 3.4, 0.6, Math.sin(a * 0.785) * 3.4, 0.25, 3, 0.25, 0xf2f2ee); b.box(0, 0, 0, 8, 0.6, 8, 0xd8d0bc); b.box(0, 3.6, 0, 8.4, 0.4, 8.4, 0x3a8a6a); b.box(0, 4, 0, 4, 1, 4, 0x3a8a6a); }
function fountain(b) { b.box(0, 0, 0, 6, 0.7, 6, 0xd8d0bc); b.box(0, 0.7, 0, 5.2, 0.1, 5.2, 0x3fb6d6, 'g'); b.box(0, 0, 0, 0.8, 2.6, 0.8, 0xd8d0bc); b.box(0, 2.6, 0, 2, 0.3, 2, 0xd8d0bc); }
function stand(b, r) { b.box(0, 0, 0, 2.8, 0.9, 1.6, 0x8a6440); for (const s of [-1.3, 1.3]) b.box(s, 0, -0.7, 0.1, 2.3, 0.1, 0x6a5038); b.box(0, 2.3, 0, 3.2, 0.12, 2.2, pick(AWN, r)); for (let k = 0; k < 4; k++) b.box(-1 + k * 0.66, 0.9, 0.2, 0.5, 0.3, 0.6, [0xe88a2a, 0xc0392b, 0xe8c04a, 0x7a9a3a][(k + Math.floor(r * 4)) % 4]); }
function tables(b, r) { for (const [x, z] of [[-1.4, 0], [1.4, 0]]) { b.box(x, 0, z, 0.9, 0.75, 0.9, 0xe8e2d0); b.box(x, 0, z, 0.08, 2.3, 0.08, 0xd8d8d8); b.box(x, 2.3, z, 2.2, 0.1, 2.2, pick(AWN, r + x)); for (const s of [-0.7, 0.7]) b.box(x + s, 0, z, 0.4, 0.45, 0.4, 0x6a4a30); } }

// Beispielviertel: Rechteck und Blockzellen (Straßenmitten, Plankoordinaten)
const QUARTER = [-62, 118, 64, 228];
const QUARTER_CELLS = [
  [-60, 120, -30, 142], [-60, 142, -30, 165], [-60, 165, -30, 198], [-60, 198, -30, 226],
  [-30, 120, 0, 142], [0, 120, 30, 142], [-30, 198, 0, 226], [0, 198, 30, 226],
  [30, 120, 62, 142], [30, 142, 62, 198], [30, 198, 62, 226],
];
export function buildTerraCity({ chunkOf, smallOf, mark, tileTop }) {
  const [sx0, sz0, sx1, sz1] = SITES.stadt.r, placed = []; STATS.placed = placed;
  const stadium = DISTRICTS.find((d) => d.id === 'freizeit').poly, roads = ROADS_T.filter((r) => ['city', 'avenue', 'gasse', 'calle'].includes(r.t));
  const inPlaza = (x, z, pad = 0) => Object.values(PLAZAS_T).some(([a, b, c, d]) => x > a - pad && x < c + pad && z > b - pad && z < d + pad);
  const overlaps = (x0, z0, x1, z1) => placed.some((q) => x0 < q[2] && x1 > q[0] && z0 < q[3] && z1 > q[1]);
  const clear = (x0, z0, x1, z1) => {
    if (x0 < sx0 || x1 > sx1 || z0 < sz0 || z1 > 284) return (STATS.bounds++, false);
    if (Object.values(TERRA_PROPS).some(([px, pz]) => px - O.x > x0 - 8 && px - O.x < x1 + 8 && pz - O.z > z0 - 8 && pz - O.z < z1 + 8)) return (STATS.prop++, false);
    if (overlaps(x0, z0, x1, z1)) return (STATS.overlap++, false);
    if (inQ(x0, z0, x1, z1) || inBlock(x0, z0, x1, z1)) return (STATS.quarterSkip = (STATS.quarterSkip ?? 0) + 1, false);
    for (let x = x0 - 0.3; x <= x1 + 0.31; x += 1.5) for (let z = z0 - 0.3; z <= z1 + 0.31; z += 1.5) { const gx = x + O.x, gz = z + O.z; if (terraRoadAt(gx, gz)) return (STATS.road++, false); if (terraWater(gx, gz) || terraRailAt(gx, gz, 3) || pip(stadium, x, z) || inPlaza(x, z, 1)) return (STATS.other++, false); }
    return true;
  };
  const put = (px, pz, rot, draw, small = false) => { const gx = px + O.x, gz = pz + O.z, b = small ? smallOf(gx, gz) : chunkOf(gx, gz); b.at(gx, tileTop(gx, gz), gz, rot, 1); draw(b); b.at(0, 0, 0, 0); };
  const putV = (px, pz, rot, draw) => { const gx = px + O.x, gz = pz + O.z, b = smallOf(gx, gz); b.at(gx, tileTop(gx, gz), gz, rot); draw(b); b.at(0, 0, 0, 0); };   // Modelle in Voxel-Einheiten
  let n = 0;
  // ---------- Beispielviertel Centro Histórico: geschlossene Blockrandbebauung um den Zócalo ----------
  const Q = QUARTER, inQ = (x0, z0, x1, z1) => x1 > Q[0] && x0 < Q[2] && z1 > Q[1] && z0 < Q[3];
  { const SW = {};   // Gehwege liegen innerhalb der Straßenbreite
    // Blockkante: von der Straßenmitte nach innen bis zum Ende von Fahrbahn + Gehweg
    const edge = (fx, fz, dx, dz) => { let k = 0, t = null; for (; k < 12; k += 0.25) { const r = terraRoadAt(fx + dx * k + O.x, fz + dz * k + O.z); if (!r) break; t = r; } return k + (SW[t] ?? 0) + 0.15; };
    const blocks = QUARTER_CELLS.map(([x0, z0, x1, z1]) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      return [x0 + edge(x0, cz, 1, 0), z0 + edge(cx, z0, 0, 1), x1 - edge(x1, cz, -1, 0), z1 - edge(cx, z1, 0, -1)]; });
    const zc = PLAZAS_T.zocalo, isPlaza = (x, z) => x > zc[0] - 1 && x < zc[2] + 1 && z > zc[1] - 1 && z < zc[3] + 1;
    const res = buildQuarter({ chunkOf, smallOf, mark, tileTop }, blocks, zc, isPlaza);
    for (const q of res.placed) placed.push(q); n += res.n; STATS.quarter = res.n; STATS.blocks = blocks; }
  // ---------- Übrige Stadt: Blöcke automatisch aus dem Straßennetz (freie Rechtecke zwischen den Straßen) ----------
  const cityBlocks = [];
  { const Z1 = 283, nx = sx1 - sx0, nz = Z1 - sz0, free = new Uint8Array(nx * nz);
    const propNear = (x, z) => Object.values(TERRA_PROPS).some(([px, pz]) => Math.abs(px - O.x - x) < 9 && Math.abs(pz - O.z - z) < 9);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = sx0 + i + 0.5, z = sz0 + j + 0.5, gx = x + O.x, gz = z + O.z, D = districtAt(x, z);
      free[j * nx + i] = !(D === 'luxus' || D === 'promenade' || D === 'freizeit' || inQ(x, z, x, z) || terraRoadAt(gx, gz) || terraWater(gx, gz) || terraRailAt(gx, gz, 3) || pip(stadium, x, z) || inPlaza(x, z, 1) || propNear(x, z)) ? 1 : 0;
    }
    const seen = new Uint8Array(nx * nz), at = (i, j) => free[j * nx + i];
    for (let j0 = 0; j0 < nz; j0++) for (let i0 = 0; i0 < nx; i0++) {
      if (!at(i0, j0) || seen[j0 * nx + i0]) continue;
      let a = i0, b = i0, c = j0, d = j0; const st = [[i0, j0]]; seen[j0 * nx + i0] = 1;
      while (st.length) { const [i, j] = st.pop(); a = Math.min(a, i); b = Math.max(b, i); c = Math.min(c, j); d = Math.max(d, j); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + di, q = j + dj; if (p < 0 || q < 0 || p >= nx || q >= nz || !at(p, q) || seen[q * nx + p]) continue; seen[q * nx + p] = 1; st.push([p, q]); } }
      // größtes freies Rechteck: Kanten so lange einrücken, bis keine gesperrte Zelle mehr drin ist
      const bad = (i1, j1, i2, j2, side) => { let n = 0; if (side === 'w' || side === 'e') { const i = side === 'w' ? i1 : i2; for (let j = j1; j <= j2; j++) n += !at(i, j); } else { const j = side === 'n' ? j1 : j2; for (let i = i1; i <= i2; i++) n += !at(i, j); } return n; };
      for (let it = 0; it < 400 && b - a > 10 && d - c > 10; it++) { const S = { w: bad(a, c, b, d, 'w'), e: bad(a, c, b, d, 'e'), n: bad(a, c, b, d, 'n'), s: bad(a, c, b, d, 's') }; const worst = Object.entries(S).sort((p, q) => q[1] - p[1])[0]; if (!worst[1]) break; if (worst[0] === 'w') a++; else if (worst[0] === 'e') b--; else if (worst[0] === 'n') c++; else d--; }
      let ok = b - a >= 11 && d - c >= 11; if (ok) for (let j = c; j <= d && ok; j++) for (let i = a; i <= b; i++) if (!at(i, j)) { ok = false; break; }
      if (!ok) continue;
      const x0 = sx0 + a + 0.15, z0 = sz0 + c + 0.15, x1 = sx0 + b + 0.85, z1 = sz0 + d + 0.85, D = districtAt((x0 + x1) / 2, (z0 + z1) / 2);
      cityBlocks.push([x0, z0, x1, z1, STYLES[D] ?? STYLES.wohnen]);
    }
    const mc = PLAZAS_T.mercado, isPl = (x, z) => x > mc[0] - 1 && x < mc[2] + 1 && z > mc[1] - 1 && z < mc[3] + 1;
    const res = buildQuarter({ chunkOf, smallOf, mark, tileTop }, cityBlocks, null, isPl);
    for (const q of res.placed) placed.push(q); n += res.n; STATS.city = res.n; STATS.cityBlocks = cityBlocks; }
  const inBlock = (x0, z0, x1, z1) => cityBlocks.some((q) => x0 < q[2] && x1 > q[0] && z0 < q[3] && z1 > q[1]);
  // ---------- Villen im Villenviertel und Restflächen (Front zur Straße) ----------
  for (const r of roads) {
    const [[ax, az], [bx, bz]] = r.p, horiz = Math.abs(bz - az) < Math.abs(bx - ax), len = Math.hypot(bx - ax, bz - az), half = (T_ROADW[r.t] ?? 9) / 2;
    for (const side of [-1, 1]) {
      let u = 4;
      while (u < len - 4) {
        const t = u / len, cx = ax + (bx - ax) * t, cz = az + (bz - az) * t, D = districtAt(cx + (horiz ? 0 : side * 12), cz + (horiz ? side * 12 : 0)), r0 = hash(cx * 1.7 + side, cz * 2.3);
        const spec = D === 'luxus' ? { w: 17, d: 21, f: 2, set: 5, gap: 9, villa: true }
          : D === 'wohnen' ? { w: 8 + Math.floor(r0 * 5), d: 9, f: 1 + (r0 > 0.45 ? 1 : 0), set: 2.5, gap: 2 + Math.floor(r0 * 3) }
          : D === 'geschaeft' ? { w: 10 + Math.floor(r0 * 6), d: 12, f: 1 + (r0 > 0.3 ? 1 : 0), set: 0.4, gap: 0.4, shop: true }
          : D === 'hafenviertel' ? { w: 5 + Math.floor(r0 * 4), d: 9, f: 2 + (r0 > 0.7 ? 1 : 0), set: 0.3, gap: 0.2, shop: r0 < 0.35 }
          : D === 'zentrum' ? { w: 7 + Math.floor(r0 * 5), d: 11, f: 2 + (r0 > 0.4 ? 1 : 0), set: 0.3, gap: 0.2, shop: r0 < 0.5 }
          : null;
        if (!spec || r.t === 'gasse' && spec.villa) { u += 6; continue; }
        const w = r.t === 'gasse' ? Math.min(spec.w, 8) : spec.w, d = spec.d, off = half + spec.set + d / 2;
        const hx = horiz ? cx : cx + side * off, hz = horiz ? cz + side * off : cz, hw = horiz ? w : d, hd = horiz ? d : w;
        const x0 = hx - hw / 2, z0 = hz - hd / 2, x1 = hx + hw / 2, z1 = hz + hd / 2;
        if (clear(x0, z0, x1, z1)) {
          // Front zur Straße: lokales +z zeigt zur Straße
          const rot = horiz ? (side > 0 ? Math.PI : 0) : (side > 0 ? -Math.PI / 2 : Math.PI / 2);
          if (spec.villa) put(hx, hz, rot, (b) => villa(b, r0));
          else put(hx, hz, rot, (b) => casa(b, w - 0.1, d, spec.f, r0, { shop: spec.shop && hash(r0, 2) < 0.6 }));
          placed.push([x0 - 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1]); mark(hx + O.x, hz + O.z, Math.max(hw, hd) / 2); n++;
          u += w + spec.gap;
        } else u += 2;
      }
    }
  }
  // ---------- Begrünte Innenhöfe: Bäume, Blumen, Brunnen zwischen den Häusern ----------
  for (let x = sx0 + 4; x < sx1 - 4; x += 5) for (let z = sz0 + 4; z < 282; z += 5) {
    const r = hash(x, z); if (r > 0.62) continue;
    const gx = x + O.x, gz = z + O.z; if (overlaps(x - 1.5, z - 1.5, x + 1.5, z + 1.5) || pip(stadium, x, z) || inPlaza(x, z, 2) || terraWater(gx, gz)) continue;
    let near = false; for (const [dx, dz] of [[0, 0], [3.5, 0], [-3.5, 0], [0, 3.5], [0, -3.5]]) if (terraRoadAt(gx + dx, gz + dz)) near = true; if (near) continue;
    const D = districtAt(x, z); if (D === 'promenade' || inQ(x, z, x, z) || inBlock(x - 1, z - 1, x + 1, z + 1)) continue;
    putV(x, z, r * 9, (b) => { if (r < 0.12) M.palm(b, 20 + Math.floor(r * 40), Math.floor(r * 999)); else if (r < 0.26) M.frangipani(b, r * 99); else if (r < 0.34) M.oliveTree(b, r, 0.8); else M.flowerShrub(b, r * 77); });
    mark(gx, gz, 1);
  }
  // ---------- Mercado in der Altstadt: offene Markthalle und Stände ----------
  { const [a, b0, c, d] = PLAZAS_T.mercado, cx = (a + c) / 2, cz = (b0 + d) / 2;
    put(cx, cz, 0, (b) => { b.box(0, 0, 0, c - a, 0.12, d - b0, 0xd8c8a4); for (let x = -9; x <= 9; x += 6) for (const z of [-6, 6]) b.box(x, 0, z, 0.5, 4.5, 0.5, 0x7a5a3a); b.box(0, 4.5, 0, 22, 0.3, 15, 0xb5532d); b.box(0, 4.8, 0, 18, 0.6, 10, 0xa84a28); });
    for (let i = 0; i < 8; i++) put(cx - 8 + (i % 4) * 5.3, cz - 3.5 + Math.floor(i / 4) * 7, i % 2 ? 0 : Math.PI, (b) => stand(b, hash(i, 7)), true);
    mark(cx + O.x, cz + O.z, 14); n += 9; }
  // ---------- Stadion: Fußballkomplex mit offenen Tribünen, Vorplatz und Parkplatz ----------
  { const cx = 126, cz = 220, PW = 70, PD = 46, y0 = tileTop(cx + O.x, cz + O.z), B = chunkOf(cx + O.x, cz + O.z);
    B.at(cx + O.x, y0, cz + O.z, 0, 1);
    B.box(0, 0, 0, 104, 0.2, 80, 0xb8b4aa);                                        // Umlauf
    for (let k = 0; k < 10; k++) B.box(-PW / 2 + PW / 20 + k * PW / 10, 0.2, 0, PW / 10, 0.06, PD, k % 2 ? 0x4f9a3a : 0x5aa844);   // Rasen in Streifen
    for (const [x, z, w, d] of [[0, PD / 2 - 0.2, PW, 0.25], [0, -PD / 2 + 0.2, PW, 0.25], [PW / 2 - 0.2, 0, 0.25, PD], [-PW / 2 + 0.2, 0, 0.25, PD], [0, 0, 0.25, PD]]) B.box(x, 0.27, z, w, 0.02, d, 0xf2f2ee);
    for (const s of [-1, 1]) { B.box(s * (PW / 2 - 0.6), 0.27, 0, 0.3, 2.4, 7, 0xf2f2ee); B.box(s * (PW / 2 - 8), 0.27, 0, 0.25, 0.02, 20, 0xf2f2ee); }
    const tiers = 6, seat = [0xc0392b, 0xf2f2ee, 0x2f5fa8];
    for (let k = 0; k < tiers; k++) {                                           // vier offene Tribünen
      const gap = 4 + k * 2.2, h = 0.4 + k * 1.3, col = seat[k % 3];
      B.box(0, 0, PD / 2 + gap, PW + 8 + k * 3, h + 0.7, 2.2, 0xb8b4aa); B.box(0, h + 0.7, PD / 2 + gap - 0.3, PW + 6 + k * 3, 0.3, 1.2, col);
      B.box(0, 0, -PD / 2 - gap, PW + 8 + k * 3, h + 0.7, 2.2, 0xb8b4aa); B.box(0, h + 0.7, -PD / 2 - gap + 0.3, PW + 6 + k * 3, 0.3, 1.2, col);
      B.box(PW / 2 + gap, 0, 0, 2.2, h + 0.7, PD + 4 + k * 3, 0xb8b4aa); B.box(PW / 2 + gap - 0.3, h + 0.7, 0, 1.2, 0.3, PD + 2 + k * 3, col);
      B.box(-PW / 2 - gap, 0, 0, 2.2, h + 0.7, PD + 4 + k * 3, 0xb8b4aa); B.box(-PW / 2 - gap + 0.3, h + 0.7, 0, 1.2, 0.3, PD + 2 + k * 3, col);
    }
    B.box(0, 9.6, -PD / 2 - 14, PW + 10, 0.4, 14, 0xe8e8e8);                   // Teildach über der Haupttribüne
    for (let x = -PW / 2; x <= PW / 2; x += 14) B.box(x, 0, -PD / 2 - 20.5, 0.6, 9.6, 0.6, 0x8a8e92);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { B.box(sx * (PW / 2 + 18), 0, sz * (PD / 2 + 18), 1, 26, 1, 0x8a8e92); B.box(sx * (PW / 2 + 18), 26, sz * (PD / 2 + 18), 5, 2.4, 1, 0xfff0b0, 'e'); }
    // Vorplatz im Norden mit Kassenhäuschen, Parkplatz im Süden
    B.box(0, 0, -PD / 2 - 31, 90, 0.15, 14, 0xd8c8a4); for (const x of [-30, -10, 10, 30]) { B.box(x, 0.15, -PD / 2 - 34, 3, 2.6, 2.2, 0xc0392b); B.box(x, 2.75, -PD / 2 - 34, 3.6, 0.25, 2.8, 0xf2f2ee); }
    B.box(0, 0, PD / 2 + 30, 100, 0.12, 18, 0x4a4b4d); for (let x = -46; x <= 46; x += 3.2) for (const z of [PD / 2 + 25, PD / 2 + 35]) B.box(x, 0.13, z, 0.12, 0.02, 5, 0xf2f2ee);
    B.at(0, 0, 0, 0);
    for (let i = 0; i < 34; i++) if (hash(i, 21) < 0.75) { const x = cx - 46 + 1.6 + (i % 29) * 3.2, z = cz + PD / 2 + (i < 29 ? 25 : 35); putV(x, z, i % 2 ? 0 : Math.PI, (b) => M.pickup(b, pick([0xc0392b, 0xe8e4da, 0x2f5fa8, 0x1a1a1a, 0xe3bd63, 0x3a8a5a], hash(i)))); }
    mark(cx + O.x, cz + O.z, 55); n += 1;
  }
  // ---------- Strandpromenade: Promenadenweg, Palmen, Kioske und Restaurants, Sonnenschirme ----------
  for (let px = sx0 + 6; px < sx1 - 4; px += 6) {
    let pz = 0; for (let z = 302; z > 270; z -= 1) if (terraRoadAt(px + O.x, z + O.z) === 'main') { pz = z; break; } if (!pz) continue;
    const wz = pz + 6.5, gx = px + O.x, gz = wz + O.z; if (terraWater(gx, gz) || shoreDistP(px, wz) < 2) continue;
    put(px, wz, 0, (b) => { b.box(0, 0, 0, 6.05, 0.2, 5, 0xe8d8b0); b.box(0, 0, 2.55, 6.05, 0.35, 0.25, 0xf2f2ee); });
    const k = Math.round(px / 6);
    if (k % 2 === 0) putV(px, wz - 2.2, k, (b) => M.palm(b, 22 + (k % 3) * 3, k));
    if (k % 7 === 3) put(px, wz + 0.5, 0, (b) => { b.box(0, 0.2, 0, 3.6, 2.6, 2.6, pick(FAC, hash(k))); b.box(0, 2.8, 0, 4.4, 0.25, 3.4, pick(AWN, hash(k, 2))); });
    else if (k % 7 === 5) put(px, wz + 0.5, 0, (b) => tables(b, hash(k, 4)), true);
    for (let z = wz + 4; z < wz + 26; z += 1) { const sd = shoreDistP(px, z); if (sd < 3) break; if (sd > 8 || hash(px, z) > 0.5) continue; put(px + 1.5, z, 0, (b) => { b.box(0, 0, 0, 0.1, 2.2, 0.1, 0xdddddd); b.box(0, 2.2, 0, 2.4, 0.15, 2.4, pick(AWN, hash(px, z))); b.box(1.1, 0, 0.5, 0.6, 0.2, 1.6, 0xffffff); }, true); break; }
    mark(gx, gz, 3); n++;
  }
  return n;
}
