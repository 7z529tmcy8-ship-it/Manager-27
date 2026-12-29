// Welt 12 „Festival Empire“: das alte Fabrikgelände am Südrand von Saint-Valéry (feste Architektur).
//  - Backsteinmauer rundum mit Graffiti und Efeu, Haupteingang am Ende der Avenue de la Tour, Nebeneingang Rue des Arts
//  - Alte Weberei (Backstein, hohe Sprossenfenster, Sheddach mit Nordlicht) mit Stahlvordach über der Laderampe
//  - Kesselhaus (hoch, Bogenfenster, Feuertreppe aus Stahl)
// Die freie Fläche dazwischen bleibt leer (früher Festival-Baukasten). Meter-Boxen, y = Unterkante.
import { PY, FEST, LAMP_POS } from './paris.js';

export const FC = { brick: 0xa55239, brick2: 0x8a4430, brick3: 0xb46248, beton: 0xaaa79d, beton2: 0x9d9a90, steel: 0x30363b, asphalt: 0x4b4c4d, wood: 0x8a6749, glass: 0x2c3a46, zinc: 0x5e666e };
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const GRAF = [0xe84a8a, 0x3fc8d8, 0xf2c23a, 0x8a5ad8, 0x4ab86a, 0xff7a3a, 0xf4f4f0, 0x1a1a1e];

/** Graffiti-Stück auf einer Wandfläche: bunte Buchstabenblöcke mit Kontur (nx/nz = Wandnormale, Achse entlang u) */
export function graffiti(b, x, y, z, ux, uz, nx, nz, len, seed) {
  const n = Math.max(3, Math.floor(len / 0.9)), c1 = GRAF[Math.floor(hash(seed, 1) * 6)], c2 = GRAF[Math.floor(hash(seed, 2) * 6)];
  const put = (t, yy, w, h, o, c) => b.boxM(x + ux * t + nx * o, y + yy, z + uz * t + nz * o, ux ? w : 0.04, h, uz ? w : 0.04, c);
  put(0, -0.1, len + 0.3, 1.9, 0.02, GRAF[7]);   // dunkle Kontur
  for (let k = 0; k < n; k++) { const t = -len / 2 + (k + 0.5) * len / n, h = 1.1 + hash(seed, k) * 0.6; put(t, 0.05 + hash(seed + 3, k) * 0.15, len / n - 0.15, h, 0.05, k % 2 ? c1 : c2); }
  put(-len / 2 + 0.3, 1.2, 0.5, 0.35, 0.07, GRAF[6]); put(len / 2 - 0.4, 0.2, 0.4, 0.4, 0.07, GRAF[6]);   // Glanzpunkte
}

/** Backsteinmauer von (x0,z0) nach (x1,z1) (achsparallel), Innenseite nach (nx, nz), mit Lücken [von, bis] */
function wall(b, x0, z0, x1, z1, nx, nz, gaps = [], seed = 0) {
  const alongX = z0 === z1, a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1, H = 3.2, T = 0.6;
  let segs = [[a0, a1]];
  for (const [g0, g1] of gaps) segs = segs.flatMap(([p, q]) => (g1 <= p || g0 >= q ? [[p, q]] : [[p, g0], [g1, q]].filter(([u, v]) => v - u > 0.2)));
  for (const [p, q] of segs) {
    const m = (p + q) / 2, L = q - p, at = (t) => (alongX ? [t, z0] : [x0, t]);
    const [cx, cz] = at(m);
    b.boxM(cx, PY, cz, alongX ? L : T, H, alongX ? T : L, FC.brick);
    b.boxM(cx, PY + H, cz, alongX ? L + 0.1 : T + 0.2, 0.25, alongX ? T + 0.2 : L + 0.1, FC.beton);
    b.boxM(cx, PY, cz, alongX ? L + 0.02 : T + 0.1, 0.5, alongX ? T + 0.1 : L + 0.02, FC.brick2);
    for (let t = p + 3; t < q - 1; t += 6) { const [px, pz] = at(t); b.boxM(px, PY, pz, alongX ? 0.7 : T + 0.3, H + 0.1, alongX ? T + 0.3 : 0.7, FC.brick2); }
    // Innenseite: Graffiti und Efeu im Wechsel
    for (let t = p + 1.5, k = 0; t < q - 4.5; t += 7.5, k++) {
      const [px, pz] = at(t + 2.5), sd = seed + k * 7 + Math.round(t);
      if (hash(sd, 9) < 0.55) graffiti(b, px + nx * (T / 2), PY + 0.5, pz + nz * (T / 2), alongX ? 1 : 0, alongX ? 0 : 1, nx, nz, 3.8, sd);
      else for (let q2 = 0; q2 < 5; q2++) { const tt = t + 0.6 + q2 * 0.8, [ix, iz] = at(tt), hh = 1.2 + hash(sd, q2) * 1.8; b.boxM(ix + nx * (T / 2 + 0.06), PY + H - hh, iz + nz * (T / 2 + 0.06), alongX ? 0.9 : 0.12, hh, alongX ? 0.12 : 0.9, q2 % 2 ? 0x3f6a34 : 0x4f7a3a); }
    }
  }
}

/** Sprossenfenster in einer Wand (Normale nx/nz, Breite w, Höhe h, Unterkante y) mit flachem Backsteinbogen */
function window(b, x, y, z, nx, nz, w, h) {
  const al = nz !== 0, box = (t, yy, ww, hh, o, c, m = 'm') => b.boxM(x + (al ? t : nx * o), y + yy, z + (al ? nz * o : t), al ? ww : 0.08, hh, al ? 0.08 : ww, c, m);
  box(0, 0, w, h, 0.03, FC.glass, 'w');
  for (let k = 0; k <= 3; k++) box(-w / 2 + k * w / 3, 0, 0.09, h, 0.08, FC.steel);
  for (let k = 0; k <= 5; k++) box(0, k * h / 5 - (k === 5 ? 0.09 : 0), w, 0.09, 0.08, FC.steel);
  box(0, -0.25, w + 0.4, 0.25, 0.12, FC.beton);                                                  // Fensterbank
  for (let k = 0; k < 5; k++) { const t = -w / 2 - 0.2 + (k + 0.5) * (w + 0.4) / 5, lift = Math.sin(Math.PI * (k + 0.5) / 5) * 0.45; box(t, h + lift * 0.4, (w + 0.4) / 5 + 0.02, 0.45 + lift * 0.6, 0.1, FC.brick3); }   // Bogen
}

/** Alte Weberei: lange Backsteinhalle mit Sheddach (Nordlicht) */
function weberei(b, H) {
  const [x0, z0, x1, z1] = H.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, y0 = PY, top = y0 + H.h;
  b.boxM(cx, y0, cz, w, H.h, d, FC.brick); b.boxM(cx, y0, cz, w + 0.1, 1.0, d + 0.1, FC.brick2);
  b.boxM(cx, top - 0.6, cz, w + 0.3, 0.6, d + 0.3, FC.brick2); b.boxM(cx, top - 1.2, cz, w + 0.15, 0.25, d + 0.15, FC.brick3);
  const bay = 5, n = Math.round(w / bay), doors = new Set([Math.round(n * 0.25), Math.round(n * 0.5), Math.round(n * 0.75)]);
  for (let k = 0; k <= n; k++) b.boxM(x0 + k * w / n, y0, z0 - 0.15, 0.8, H.h - 0.6, 0.3, FC.brick2);   // Lisenen
  for (let k = 0; k < n; k++) {
    const x = x0 + (k + 0.5) * w / n;
    if (doors.has(k)) {   // Schiebetor aus Stahl mit Laufschiene
      b.boxM(x, y0, z0 - 0.08, 4, 5.4, 0.12, 0x2f4a3a); for (let q = 1; q < 5; q++) b.boxM(x, y0 + q * 1.08, z0 - 0.16, 4, 0.08, 0.06, 0x24382c);
      b.boxM(x + 1, y0 + 5.5, z0 - 0.2, 6.5, 0.2, 0.2, FC.steel); window(b, x, y0 + 6.6, z0, 0, -1, 3, 1.8);
    } else window(b, x, y0 + 1.8, z0, 0, -1, 3, 6.2);
  }
  for (const [xx, nx] of [[x0, -1], [x1, 1]]) for (const zz of [cz - 3, cz + 3]) window(b, xx, y0 + 1.8, zz, nx, 0, 2.6, 6);
  // Sheddach: drei Zähne entlang z, Schräge nach Süden, verglaste Nordseite
  const teeth = 3, td = d / teeth, rise = 2.6;
  for (let k = 0; k < teeth; k++) {
    const za = z0 + k * td, zm = za + td / 2, sl = Math.hypot(td, rise);
    b.boxM(cx, top + rise / 2 - 0.1, zm, w, 0.16, sl, FC.zinc, 'm', { tilt: Math.atan2(rise, td) });
    b.boxM(cx, top, za + 0.05, w - 0.2, rise, 0.1, 0x7fa0b0, 'g');
    for (let q = 0; q <= n; q++) b.boxM(x0 + q * w / n, top, za + 0.08, 0.14, rise, 0.16, FC.steel);
    for (const xx of [x0, x1]) for (let s = 0; s < 6; s++) { const hh = rise * (1 - (s + 0.5) / 6); b.boxM(xx, top, za + (s + 0.5) * td / 6, 0.6, hh, td / 6 + 0.02, FC.brick); }   // Giebel
  }
  for (let k = 0; k < 6; k++) { const x = x0 + 6 + k * (w - 12) / 5; b.boxM(x, y0 + 4.6, z0 - 0.5, 0.3, 0.3, 0.6, FC.steel); b.boxM(x, y0 + 4.3, z0 - 0.75, 0.5, 0.3, 0.4, 0xffd890, 'e'); LAMP_POS.push([x, y0 + 4.3, z0 - 0.9]); }
}

/** Stahlvordach über der alten Laderampe: Gitterstützen, Fachwerkträger, Wellblechdach */
function canopy(b, r) {
  const [x0, z0, x1, z1] = r, H = 6.6, zf = z0 + 0.4;
  b.boxM((x0 + x1) / 2, PY, (z0 + z1) / 2 + 1, x1 - x0, 1.0, z1 - z0 - 2, FC.beton);   // Rampe
  b.boxM((x0 + x1) / 2, PY + 1.0, z0 + 2.05, x1 - x0, 0.08, 0.1, 0xe8c040);
  for (let x = x0; x <= x1 + 0.01; x += 8) {
    for (const dx of [-0.25, 0.25]) b.boxM(x + dx, PY, zf, 0.12, H, 0.12, FC.steel);
    for (let y = 0.8; y < H; y += 0.9) b.boxM(x, PY + y, zf, 0.6, 0.08, 0.08, FC.steel);
    b.boxM(x, PY + H, (zf + z1) / 2, 0.16, 0.5, z1 - zf, FC.steel);   // Kragträger zur Wand
  }
  for (const y of [H - 1.2, H]) b.boxM((x0 + x1) / 2, PY + y, zf, x1 - x0, 0.14, 0.14, FC.steel);
  for (let x = x0; x < x1 - 0.5; x += 1.2) b.boxM(x + 0.6, PY + H - 1.2, zf, 0.08, Math.hypot(1.2, 1.2), 0.08, FC.steel, 'm', { tilt: ((Math.round((x - x0) / 1.2)) % 2 ? 1 : -1) * Math.PI / 4, yaw: Math.PI / 2 });
  b.boxM((x0 + x1) / 2, PY + H + 0.5, (zf + z1) / 2, x1 - x0 + 0.6, 0.1, z1 - zf + 0.6, FC.zinc, 'm', { tilt: 0.05 });
}

/** Kesselhaus: hoher Backsteinbau, Bogenfenster zur Fläche, Feuertreppe */
function kessel(b, H) {
  const [x0, z0, x1, z1] = H.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, y0 = PY, top = y0 + H.h;
  b.boxM(cx, y0, cz, w, H.h, d, FC.brick); b.boxM(cx, y0, cz, w + 0.1, 1.1, d + 0.1, FC.brick2);
  b.boxM(cx, top, cz, w + 0.4, 0.9, d + 0.4, FC.brick2); b.boxM(cx, top + 0.9, cz, w + 0.5, 0.2, d + 0.5, FC.beton);
  const n = 4; for (let k = 0; k < n; k++) { const z = z0 + (k + 0.5) * d / n; if (k === 1 || k === 2) window(b, x0, y0 + 2, z, -1, 0, 3.2, 8); else { b.boxM(x0 - 0.06, y0, z, 0.12, 4.6, 3.6, 0x3a3e44); window(b, x0, y0 + 5.6, z, -1, 0, 3.2, 4.4); } }
  for (let k = 0; k <= n; k++) b.boxM(x0 - 0.15, y0, z0 + k * d / n, 0.3, H.h, 0.8, FC.brick2);
  // Feuertreppe an der Nordseite: Podeste und schräge Läufe
  for (let f = 0; f < 3; f++) {
    const y = y0 + 3.5 + f * 3, dir = f % 2 ? -1 : 1;
    b.boxM(cx + dir * (w / 2 - 1.2), y, z0 - 0.7, 2.2, 0.12, 1.2, FC.steel);
    b.boxM(cx, y - 1.5, z0 - 0.7, Math.hypot(w - 4, 3) , 0.12, 1.0, FC.steel, 'm', { tilt: dir * Math.atan2(3, w - 4), yaw: Math.PI / 2 });
    b.boxM(cx + dir * (w / 2 - 1.2), y + 1.0, z0 - 1.3, 2.2, 0.06, 0.06, FC.steel);
  }
  for (const z of [z0 + 4, z1 - 4]) { b.boxM(x0 - 0.5, y0 + 9.5, z, 0.6, 0.3, 0.3, FC.steel); b.boxM(x0 - 0.75, y0 + 9.2, z, 0.4, 0.3, 0.5, 0xffd890, 'e'); LAMP_POS.push([x0 - 0.9, y0 + 9.2, z]); }
}

/** Feste Architektur des Geländes (in Welt 11 als verlassene Fabrik, in Welt 12 kaufbar) */
export function buildFestSite({ chunkOf, mark }) {
  const [X0, Z0, X1, Z1] = FEST.r, b = (x, z) => chunkOf(x, z);
  const gW = FEST.gates.find((g) => g.f === 'w'), gN = FEST.gates.find((g) => g.main);
  wall(b(160, Z0), X0, Z0 + 0.3, X1, Z0 + 0.3, 0, 1, [[gN.x - 5, gN.x + 5]], 11);
  wall(b(X0, 255), X0 + 0.3, Z0, X0 + 0.3, Z1, 1, 0, [[gW.z - 4, gW.z + 4]], 23);
  wall(b(X1, 255), X1 - 0.3, Z0, X1 - 0.3, Z1, -1, 0, [], 37);
  wall(b(160, Z1), X0, Z1 - 0.3, X1, Z1 - 0.3, 0, -1, [], 51);
  // Torpfeiler aus Backstein mit Laternen
  for (const g of FEST.gates) for (const s of [-1, 1]) {
    const px = g.f === 'n' ? g.x + s * 5.4 : g.x, pz = g.f === 'n' ? g.z : g.z + s * 4.4, k = b(px, pz);
    k.boxM(px, PY, pz, 1.2, 4.2, 1.2, FC.brick2); k.boxM(px, PY + 4.2, pz, 1.4, 0.3, 1.4, FC.beton);
    k.boxM(px, PY + 4.5, pz, 0.45, 0.6, 0.45, 0xffd890, 'e'); LAMP_POS.push([px, PY + 4.8, pz]);
  }
  for (const H of FEST.halls) { const k = b((H.r[0] + H.r[2]) / 2, (H.r[1] + H.r[3]) / 2); if (H.id === 'weberei') weberei(k, H); else kessel(k, H); mark((H.r[0] + H.r[2]) / 2, (H.r[1] + H.r[3]) / 2, Math.max(H.r[2] - H.r[0], H.r[3] - H.r[1]) / 2); }
  canopy(b(156, 262), FEST.canopy);
  return 1;
}

/** Bodenfarbe auf dem Gelände: Betonplatten mit Fugen, Backsteinpflaster an Toren und Mauern, Asphalt-Zufahrt */
export function festGround(x, z) {
  const [X0, Z0, X1, Z1] = FEST.r, ck = (Math.floor(x / 2) + Math.floor(z / 2)) & 1;
  const g = FEST.gates.find((q) => (q.f === 'n' ? Math.abs(x - q.x) < 8 && z < Z0 + 10 : Math.abs(z - q.z) < 7 && x < X0 + 10));
  if (g) return ck ? 0xa55239 : 0x9a4a33;
  if (x < X0 + 2 || x > X1 - 2 || z < Z0 + 2 || z > Z1 - 2) return ck ? 0x9a4a33 : 0xa55239;
  if (z > FEST.canopy[1] - 3 && z < FEST.canopy[1] && x > FEST.canopy[0] - 2 && x < FEST.canopy[2] + 2) return 0x4b4c4d;   // Zufahrt vor der Rampe
  const slab = (Math.floor(x / 4) + Math.floor(z / 4)) & 1, weed = hash(Math.floor(x / 2), Math.floor(z / 2)) > 0.93;
  return weed ? 0x7a8a5a : slab ? 0xaaa79d : 0xa3a096;
}
