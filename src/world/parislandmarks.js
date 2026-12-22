// Bonuswelt Saint-Valéry: Wahrzeichen auf den freien Flächen.
//  - Basilika auf der Butte (eigenes Design): weißer Stein, Säulenvorhalle mit drei Bögen, große Kuppel auf Tambour,
//    vier kleine Eckkuppeln, Glockenturm hinten, Freitreppe hinab zur Rue Haute, Rasenterrassen und Bäume.
//  - Aussichtsturm „Tour de l'Argent“ am Südufer (eigenes Design): vier Gitterbeine mit Bögen am Fuß, zwei Plattformen,
//    gläserne Aussichtskanzel, Leuchtfeuer. Rasen mit Kieswegen rundherum.
// Kuppeln entstehen aus geneigten Platten rundum (keine gestapelten Ringe, damit sie rund wirken).
import { PY, PARIS_LANDMARKS } from './paris.js';
import { tricolore } from './pariscity.js';

const WHITE = 0xf2efe6, WHITE2 = 0xe4ded0, DOME = 0xece8dc, GOLD = 0xd8b04a, IRON = 0x5a4a3a, IRON2 = 0x6a5a48;

/** Kuppel aus Platten: Mittelpunkt (cx, y0, cz), Radius R, Höhe H */
export function dome(b, cx, y0, cz, R, H, col, nAz = 16, nLat = 6, m = 'm') {
  for (let j = 0; j < nLat; j++) {
    const a0 = (Math.PI / 2) * j / nLat, a1 = (Math.PI / 2) * (j + 1) / nLat, r0 = R * Math.cos(a0), r1 = R * Math.cos(a1), ya = y0 + H * Math.sin(a0), yb = y0 + H * Math.sin(a1);
    const L = Math.hypot(r0 - r1, yb - ya), T = Math.atan2(r0 - r1, yb - ya), w = (2 * Math.PI * r0) / nAz * 1.08;
    for (let i = 0; i < nAz; i++) { const f = (i + 0.5) / nAz * Math.PI * 2, nx = Math.cos(f), nz = Math.sin(f); b.boxM(cx + nx * r0, ya, cz + nz * r0, w, L + 0.05, 0.3, col, m, { tilt: T, yaw: Math.atan2(-nx, -nz) }); }
  }
}
/** Runder Tambour (Zylinder aus senkrechten Platten) mit Fensterschlitzen */
export function drum(b, cx, y0, cz, R, H, col, nAz = 16, win = true) {
  for (let i = 0; i < nAz; i++) {
    const f = (i + 0.5) / nAz * Math.PI * 2, nx = Math.cos(f), nz = Math.sin(f), w = (2 * Math.PI * R) / nAz * 1.06, yaw = Math.atan2(-nx, -nz);
    b.boxM(cx + nx * R, y0, cz + nz * R, w, H, 0.4, col, 'm', { yaw });
    if (win && i % 2 === 0) b.boxM(cx + nx * (R + 0.22), y0 + H * 0.25, cz + nz * (R + 0.22), w * 0.4, H * 0.5, 0.1, 0x2c3a46, 'w', { yaw });
    b.boxM(cx + nx * (R + 0.3), y0 + H - 0.5, cz + nz * (R + 0.3), w * 1.05, 0.5, 0.3, WHITE2, 'm', { yaw });   // Gesims
  }
}
/** Rundbogen in der x-y-Ebene (alongX) oder z-y-Ebene: Segmente von −half bis half, Scheitel bei spring + rise */
export function arch(b, cx, cz, alongX, half, spring, rise, th, dep, col, m = 'm') {
  for (let k = 0; k < 10; k++) {
    const a0 = Math.PI * k / 10, a1 = Math.PI * (k + 1) / 10, ua = -Math.cos(a0) * half, ub = -Math.cos(a1) * half, ya = spring + Math.sin(a0) * rise, yb = spring + Math.sin(a1) * rise, L = Math.hypot(ub - ua, yb - ya);
    if (alongX) b.boxM(cx + (ua + ub) / 2, (ya + yb) / 2, cz, dep, th, L + 0.05, col, m, { tilt: -Math.atan2(yb - ya, ub - ua), yaw: Math.PI / 2 });
    else b.boxM(cx, (ya + yb) / 2, cz + (ua + ub) / 2, dep, th, L + 0.05, col, m, { tilt: -Math.atan2(yb - ya, ub - ua) });
  }
}

// ---------- Basilika auf der Butte ----------
export function buildBasilica({ chunkOf, mark, tileTop }) {
  const cx = 190, cz = -238, b = chunkOf(cx, cz), y0 = Math.min(tileTop(cx - 15, cz + 12), tileTop(cx + 15, cz + 12), tileTop(cx, cz)), Y = y0;
  // Sockel (Terrasse) und Körper: Langhaus Ost–West, Fassade nach Süden
  b.boxM(cx, Y - 6, cz, 40, 6.4, 32, WHITE2);
  b.boxM(cx, Y + 0.4, cz, 30, 14, 22, WHITE);
  b.boxM(cx, Y + 14.4, cz, 31, 0.8, 23, WHITE2); b.boxM(cx, Y + 15.2, cz, 29, 1.6, 21, WHITE);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) b.boxM(cx - 12 + k * 6, Y + 5, cz + s * 11.05, 1.6, 6, 0.12, 0x2c3a46, 'w');   // hohe Fenster
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.boxM(cx + s * 15.05, Y + 5, cz - 6 + k * 6, 0.12, 6, 1.6, 0x2c3a46, 'w');
  // Vorhalle: drei Bögen auf Pfeilern, Giebelband, Reiter-Nischen
  const pz = cz + 11 + 3.2;
  b.boxM(cx, Y + 0.4, pz, 20, 0.5, 6.4, WHITE2);
  for (const u of [-9, -3, 3, 9]) b.boxM(cx + u, Y + 0.9, pz + 2.4, 1.6, 8, 1.6, WHITE);
  for (const u of [-6, 0, 6]) { arch(b, cx + u, pz + 2.4, true, 2.2, Y + 6.6, 2.2, 0.6, 1.6, WHITE); b.boxM(cx + u, Y + 0.9, pz - 3, 3.2, 6, 0.12, 0x6a4a30); }
  b.boxM(cx, Y + 8.9, pz + 0.2, 20.4, 3, 6.8, WHITE); b.boxM(cx, Y + 11.9, pz + 0.2, 21, 0.5, 7.2, WHITE2);
  for (const u of [-6, 6]) b.boxM(cx + u, Y + 9.4, pz + 3.65, 2, 2, 0.12, WHITE2);
  // Hauptkuppel auf Tambour, Laterne mit goldenem Kreuzlosen Knauf
  drum(b, cx, Y + 16.8, cz, 7, 6, WHITE);
  dome(b, cx, Y + 22.8, cz, 7.6, 9.5, DOME, 20, 7);
  drum(b, cx, Y + 32.1, cz, 1.4, 2.6, WHITE, 8, false); dome(b, cx, Y + 34.7, cz, 1.7, 1.8, DOME, 8, 3);
  b.boxM(cx, Y + 36.3, cz, 0.3, 2.2, 0.3, GOLD); b.boxM(cx, Y + 38.5, cz, 0.6, 0.6, 0.6, GOLD);
  // Vier Eckkuppeln
  for (const [u, v] of [[-11.5, -8], [11.5, -8], [-11.5, 8], [11.5, 8]]) {
    drum(b, cx + u, Y + 16.8, cz + v, 2.4, 2.6, WHITE, 10, false); dome(b, cx + u, Y + 19.4, cz + v, 2.7, 3.2, DOME, 12, 4);
    b.boxM(cx + u, Y + 22.6, cz + v, 0.2, 1.2, 0.2, GOLD);
  }
  // Glockenturm hinten (Nord), mit Schallöffnungen und Kuppel
  const tz = cz - 15;
  b.boxM(cx, Y + 0.4, tz, 7, 30, 7, WHITE);
  for (const [dx, dz, w, d] of [[0, -3.55, 2.4, 0.12], [0, 3.55, 2.4, 0.12], [-3.55, 0, 0.12, 2.4], [3.55, 0, 0.12, 2.4]]) b.boxM(cx + dx, Y + 23, tz + dz, w, 4.5, d, 0x2a2a2a);
  b.boxM(cx, Y + 30.4, tz, 7.8, 0.8, 7.8, WHITE2); drum(b, cx, Y + 31.2, tz, 2.6, 2.4, WHITE, 10, false); dome(b, cx, Y + 33.6, tz, 3, 3.6, DOME, 12, 4); b.boxM(cx, Y + 37.2, tz, 0.3, 2, 0.3, GOLD);
  mark(cx, cz, 22);
  // Vorplatz und Freitreppe hinab zur Rue Haute (Stufen folgen dem Hang), Brüstungen, Laternen
  b.boxM(cx, Y - 0.2, cz + 21, 28, 0.6, 7, WHITE2);
  for (let z = cz + 24.5; z <= -198.5; z += 1) {
    const y = tileTop(cx, z), b2 = chunkOf(cx, z);
    b2.boxM(cx, y - 0.6, z, 12, 0.75, 1.02, 0xd8d0bc);
    if (Math.round(z) % 6 === 0) for (const s of [-1, 1]) { b2.boxM(cx + s * 6.3, y - 0.2, z, 0.6, 1.2, 1.02, WHITE2); b2.boxM(cx + s * 6.3, y, z, 0.16, 4.2, 0.16, 0x2a3a30); b2.boxM(cx + s * 6.3, y + 4.2, z, 0.5, 0.7, 0.5, 0xffe2a8, 'e'); }
    else for (const s of [-1, 1]) b2.boxM(cx + s * 6.3, y - 0.2, z, 0.6, 1.0, 1.02, WHITE2);
  }
  // Bäume auf den Rasenterrassen
  const L = PARIS_LANDMARKS.butte.r;
  for (let k = 0; k < 26; k++) {
    const x = L[0] + 6 + ((k * 37) % 88), z = L[1] + 6 + ((k * 53) % 72);
    if (Math.abs(x - cx) < 24 && z > cz - 22 && z < cz + 30) continue;
    if (Math.abs(x - cx) < 9 && z > cz) continue;
    const y = tileTop(x, z), t = chunkOf(x, z);
    t.boxM(x, y, z, 0.5, 3.6, 0.5, 0x7a6a52); t.boxM(x, y + 3.2, z, 3.4, 2.6, 3.4, k % 3 ? 0x4f7f36 : 0x5f8f3e); t.boxM(x, y + 5.4, z, 2.2, 1.2, 2.2, 0x6a9a48);
  }
}

// ---------- Aussichtsturm am Südufer ----------
export function buildTower({ chunkOf, mark }) {
  const [x0, z0, x1, z1] = PARIS_LANDMARKS.tour.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, b = chunkOf(cx, cz), Y = PY;
  const H1 = 40, B = 13, T = 2.8;   // Beine von ±B am Boden zu ±T in 40 m Höhe
  const half = (h) => B - (B - T) * h / H1;
  b.boxM(cx, Y, cz, 2 * B + 6, 0.3, 2 * B + 6, 0xc8bfae);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    b.boxM(cx + sx * B, Y, cz + sz * B, 4.4, 1.6, 4.4, 0xb8ab90);   // Fundament
    const dh = (B - T) * Math.SQRT2, L = Math.hypot(dh, H1), tilt = Math.atan2(dh, H1), yaw = Math.atan2(-sx, -sz);
    for (const [ox, oz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) {   // vier Eckstäbe je Bein (Gitterbein)
      const wx = ox * Math.cos(yaw) + oz * Math.sin(yaw), wz = -ox * Math.sin(yaw) + oz * Math.cos(yaw);
      b.boxM(cx + sx * B + wx, Y + 1.6, cz + sz * B + wz, 0.5, L - 1.6, 0.5, IRON, 'c', { tilt, yaw });
    }
  }
  // Gitter: Ringe um jedes Bein alle 2,5 m
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let h = 3; h < H1 - 1; h += 2.5) {
    const lx = cx + sx * half(h), lz = cz + sz * half(h);
    for (const [dx, dz, ww, dd] of [[0, -0.9, 1.9, 0.12], [0, 0.9, 1.9, 0.12], [-0.9, 0, 0.12, 1.9], [0.9, 0, 0.12, 1.9]]) b.boxM(lx + dx, Y + h, lz + dz, ww, 0.14, dd, IRON2, 'c');
  }
  // Querrahmen alle 5 m (Gitterwirkung), Bögen zwischen den Beinen am Fuß
  for (let h = 5; h <= H1; h += 5) { const w = half(h); for (const [dx, dz, ww, dd] of [[0, -w, 2 * w, 0.25], [0, w, 2 * w, 0.25], [-w, 0, 0.25, 2 * w], [w, 0, 0.25, 2 * w]]) b.boxM(cx + dx, Y + h, cz + dz, ww, 0.3, dd, IRON2, 'c'); }
  for (const s of [-1, 1]) { arch(b, cx, cz + s * half(6), true, half(6) - 1.5, Y + 4, 6, 0.6, 0.5, IRON, 'c'); arch(b, cx + s * half(6), cz, false, half(6) - 1.5, Y + 4, 6, 0.6, 0.5, IRON, 'c'); }
  // Erste Plattform (12 m) mit Restaurant-Glasband und Geländer, zweite Plattform (40 m)
  const p1 = half(12);
  b.boxM(cx, Y + 12, cz, 2 * p1 + 2, 0.6, 2 * p1 + 2, IRON2, 'c');
  b.boxM(cx, Y + 12.6, cz, 2 * p1 - 2, 2.4, 2 * p1 - 2, 0xbfe0ea, 'g'); b.boxM(cx, Y + 15, cz, 2 * p1 - 1.6, 0.3, 2 * p1 - 1.6, 0x8a7a64, 'c');
  for (const [dx, dz, ww, dd] of [[0, -p1 - 1, 2 * p1 + 2, 0.1], [0, p1 + 1, 2 * p1 + 2, 0.1], [-p1 - 1, 0, 0.1, 2 * p1 + 2], [p1 + 1, 0, 0.1, 2 * p1 + 2]]) b.boxM(cx + dx, Y + 12.6, cz + dz, ww, 1.1, dd, IRON, 'c');
  b.boxM(cx, Y + H1, cz, 2 * T + 3, 0.5, 2 * T + 3, IRON2, 'c');
  for (const [dx, dz, ww, dd] of [[0, -T - 1.5, 2 * T + 3, 0.1], [0, T + 1.5, 2 * T + 3, 0.1], [-T - 1.5, 0, 0.1, 2 * T + 3], [T + 1.5, 0, 0.1, 2 * T + 3]]) b.boxM(cx + dx, Y + H1 + 0.5, cz + dz, ww, 1.1, dd, IRON, 'c');
  // Spitze: schlanker Gittermast, gläserne Kanzel, Leuchtfeuer
  const H2 = 20, top = Y + H1 + 0.5;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const dh = (T - 0.6) * Math.SQRT2; b.boxM(cx + sx * T, top, cz + sz * T, 0.3, Math.hypot(dh, H2), 0.3, IRON, 'c', { tilt: Math.atan2(dh, H2), yaw: Math.atan2(-sx, -sz) }); }
  for (let h = 4; h < H2; h += 4) { const w = T - (T - 0.6) * h / H2; b.boxM(cx, top + h, cz, 2 * w, 0.2, 2 * w, IRON2, 'c'); }
  b.boxM(cx, top + 10, cz, 4.2, 3, 4.2, 0xbfe0ea, 'g'); b.boxM(cx, top + 13, cz, 4.6, 0.3, 4.6, IRON2, 'c');
  b.boxM(cx, top + H2, cz, 0.3, 4, 0.3, IRON, 'c'); b.boxM(cx, top + H2 + 4, cz, 0.7, 0.7, 0.7, 0xff3a2a, 'e');
  tricolore(b, cx + 0.15, top + H2 + 3.7, cz, 1, 0, 3, 2);   // Trikolore an der Spitze
  for (const [dx, dz] of [[-p1, -p1], [p1, -p1], [-p1, p1], [p1, p1]]) b.boxM(cx + dx, Y + 15.3, cz + dz, 0.5, 0.5, 0.5, 0xffd890, 'e');   // Lichter an der Plattform
  mark(cx, cz, B + 3);
  // Rasen mit Baumreihen entlang der Kieswege
  for (let x = x0 + 5; x < x1 - 2; x += 9) for (const z of [z0 + 4, z1 - 4]) { if (Math.abs(x - cx) < 4) continue; const t = chunkOf(x, z); t.boxM(x, Y, z, 0.5, 3.6, 0.5, 0x7a6a52); t.boxM(x, Y + 3.2, z, 3.2, 2.6, 3.2, 0x4f7f36); t.boxM(x, Y + 5.4, z, 2, 1.2, 2, 0x5f8f3e); }
}
