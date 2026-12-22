// Bonuswelt Saint-Valéry: Grünflächen.
//  - Jardin de l'Argent (Südufer West): französischer Garten mit Eisenzaun und Toren, Baumalleen, Kieswegen,
//    rundem Wasserbecken mit Fontäne, Rasenparterres mit Buchshecken und Blumenbeeten, Statuen, grünen Stühlen,
//    Karussell und Café-Kiosk. Der Olivenhain (Immobilie) liegt in der Nordwest-Ecke.
//  - Square Valmont (gegenüber dem Konzerthaus): Musikpavillon mit Kuppeldach und Musikern, Bänke im Kreis, Platanen,
//    Trinkbrunnen, niedriger Zaun. Der Marktstand (Immobilie) steht im Westteil.
import { PY, PARIS_LANDMARKS, PARIS_PROPS } from './paris.js';
import { dome, drum } from './parislandmarks.js';

const IRON = 0x2a3a30, GREEN = 0x2f5a3e, STONE = 0xd8cdb6, WATER = 0x5ab0c8, HEDGE = 0x3f6a32;
export const JARDIN = { basin: [-115, 191], carousel: [-80, 206], cafe: [-128, 180] };
export const SQUARE = { stand: [62, 79] };

function tree(b, x, z, s = 1) {
  b.boxM(x, PY, z, 0.5 * s, 4 * s, 0.5 * s, 0x8a7a62);
  for (const [dx, dy, dz, r] of [[0, 3.8, 0, 3.8], [-1, 4.8, 0.7, 2.8], [1, 5, -0.6, 3], [0.2, 6, 0.1, 2.4]]) b.boxM(x + dx * s, PY + dy * s, z + dz * s, r * s, 2 * s, r * s, dy > 5.5 ? 0x5f8f3e : 0x4f7f36);
}
function lamp(b, x, z) { b.boxM(x, PY, z, 0.45, 0.5, 0.45, IRON); b.boxM(x, PY, z, 0.15, 4.2, 0.15, IRON); b.boxM(x, PY + 4.1, z, 0.5, 0.7, 0.5, 0xffe2a8, 'e'); b.boxM(x, PY + 4.8, z, 0.7, 0.2, 0.7, IRON); }
function bench(b, x, z, along) { b.boxM(x, PY + 0.45, z, along ? 1.8 : 0.5, 0.1, along ? 0.5 : 1.8, GREEN); b.boxM(x, PY, z, along ? 1.6 : 0.4, 0.45, along ? 0.4 : 1.6, 0x2a2a2a); }
function chair(b, x, z) { b.boxM(x, PY, z, 0.45, 0.45, 0.45, 0x3f7a4a); b.boxM(x, PY + 0.45, z - 0.2, 0.45, 0.5, 0.06, 0x3f7a4a); }
/** Zaun mit Toren: Rechteck, Tore (Mitte jeder Seite) bleiben offen */
function fence(b, chunkOf, [x0, z0, x1, z1], gate = 8, h = 1.4) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  for (const z of [z0 + 0.3, z1 - 0.3]) for (const [a, c] of [[x0, cx - gate / 2], [cx + gate / 2, x1]]) { const bb = chunkOf((a + c) / 2, z); bb.boxM((a + c) / 2, PY, z, c - a, 0.25, 0.12, STONE); bb.boxM((a + c) / 2, PY + 0.25, z, c - a, h - 0.25, 0.06, IRON); bb.boxM((a + c) / 2, PY + h, z, c - a, 0.08, 0.1, 0xd8b04a); }
  for (const x of [x0 + 0.3, x1 - 0.3]) for (const [a, c] of [[z0, cz - gate / 2], [cz + gate / 2, z1]]) { const bb = chunkOf(x, (a + c) / 2); bb.boxM(x, PY, (a + c) / 2, 0.12, 0.25, c - a, STONE); bb.boxM(x, PY + 0.25, (a + c) / 2, 0.06, h - 0.25, c - a, IRON); bb.boxM(x, PY + h, (a + c) / 2, 0.1, 0.08, c - a, 0xd8b04a); }
  for (const [x, z] of [[cx - gate / 2, z0], [cx + gate / 2, z0], [cx - gate / 2, z1], [cx + gate / 2, z1], [x0, cz - gate / 2], [x0, cz + gate / 2], [x1, cz - gate / 2], [x1, cz + gate / 2]]) { const bb = chunkOf(x, z); bb.boxM(x, PY, z, 0.8, h + 0.8, 0.8, STONE); bb.boxM(x, PY + h + 0.8, z, 1, 0.3, 1, STONE); }
}
/** Rundes Becken aus Randsteinen, Wasser als Achteck */
function basin(b, x, z, r, jet = 3) {
  for (let i = 0; i < 16; i++) { const f = (i + 0.5) / 16 * Math.PI * 2; b.boxM(x + Math.cos(f) * r, PY, z + Math.sin(f) * r, 2 * Math.PI * r / 16 * 1.1, 0.7, 0.6, STONE, 'm', { yaw: Math.atan2(-Math.cos(f), -Math.sin(f)) }); }
  for (const yaw of [0, Math.PI / 8, Math.PI / 4, 3 * Math.PI / 8]) b.boxM(x, PY + 0.05, z, (r - 0.9) * 1.41, 0.45, (r - 0.9) * 1.41, WATER, 'g', { yaw });
  b.boxM(x, PY, z, 1.2, 1.4, 1.2, STONE); b.boxM(x, PY + 1.4, z, 2.4, 0.3, 2.4, STONE); b.boxM(x, PY + 1.7, z, 0.35, jet, 0.35, 0xdff4ff, 'g'); b.boxM(x, PY + 1.7 + jet, z, 0.8, 0.4, 0.8, 0xeaf8ff, 'g');
}
function statue(b, x, z) { b.boxM(x, PY, z, 1.2, 1.6, 1.2, STONE); b.boxM(x, PY + 1.6, z, 0.6, 1.1, 0.4, 0xf2efe6); b.boxM(x, PY + 2.7, z, 0.35, 0.4, 0.35, 0xf2efe6); }

export function buildJardin({ chunkOf, mark }) {
  const J = PARIS_LANDMARKS.jardin.r, [x0, z0, x1, z1] = J, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  fence(b0(), chunkOf, J, 8);
  function b0() { return chunkOf(cx, cz); }
  // Baumalleen an den Längsseiten und Querseiten (Tore frei)
  for (let x = x0 + 4; x <= x1 - 4; x += 8) for (const z of [z0 + 2.4, z1 - 2.4]) { if (Math.abs(x - cx) < 7) continue; tree(chunkOf(x, z), x, z, 0.9); }
  for (let z = z0 + 10; z <= z1 - 10; z += 8) for (const x of [x0 + 2.4, x1 - 2.4]) { if (Math.abs(z - cz) < 7) continue; tree(chunkOf(x, z), x, z, 0.9); }
  // Becken mit Fontäne, Stühle rundherum, Statuen an den Wegen
  const [bx, bz] = JARDIN.basin, b = chunkOf(bx, bz);
  basin(b, bx, bz, 7, 4);
  for (let k = 0; k < 10; k++) { const f = k / 10 * Math.PI * 2 + 0.2; chair(b, bx + Math.cos(f) * 8.6, bz + Math.sin(f) * 8.6); }
  for (const [sx, sz] of [[-12, -5], [12, -5], [-12, 5], [12, 5]]) statue(b, bx + sx, bz + sz);
  mark(bx, bz, 8);
  // Parterres: Buchshecke, Rasen (Bodenfarbe), Blumenbeete
  const olive = PARIS_PROPS.olivenhain;
  for (const [px0, pz0, px1, pz1] of [[x0 + 6, z0 + 6, cx - 4, cz - 4], [x0 + 6, cz + 4, cx - 4, z1 - 6], [cx + 4, z0 + 6, x1 - 6, cz - 4], [cx + 4, cz + 4, x1 - 6, z1 - 6]]) {
    const mx = (px0 + px1) / 2, mz = (pz0 + pz1) / 2, w = px1 - px0, d = pz1 - pz0, bb = chunkOf(mx, mz);
    if (Math.abs(mx - olive.x) < w / 2 && Math.abs(mz - olive.z) < d / 2) continue;   // Olivenhain-Ecke
    const hasCar = Math.abs(mx - JARDIN.carousel[0]) < w / 2 && Math.abs(mz - JARDIN.carousel[1]) < d / 2, hasCafe = Math.abs(mx - JARDIN.cafe[0]) < w / 2 && Math.abs(mz - JARDIN.cafe[1]) < d / 2;
    if (hasCar || hasCafe) continue;
    for (const [hx, hz, hw, hd] of [[mx, pz0, w, 0.7], [mx, pz1, w, 0.7], [px0, mz, 0.7, d], [px1, mz, 0.7, d]]) bb.boxM(hx, PY, hz, hw, 0.7, hd, HEDGE);
    for (let k = 0; k < 3; k++) { const fx = px0 + w * (k + 1) / 4; bb.boxM(fx, PY, mz, 3, 0.35, d * 0.5, [0xd8504a, 0xe8c04a, 0xa05ad8][k]); bb.boxM(fx, PY + 0.35, mz, 2.4, 0.15, d * 0.44, [0xf07a6a, 0xf8e07a, 0xc08ae8][k]); }
    tree(bb, mx, mz, 0.7);
  }
  // Wege: Laternen und Bänke an der Hauptachse
  for (let x = x0 + 10; x < x1 - 8; x += 12) { if (Math.abs(x - bx) < 12) continue; const bb = chunkOf(x, cz); lamp(bb, x, cz - 3.4); bench(bb, x + 3, cz + 3.4, true); bench(bb, x + 3, cz - 3.6, true); }
  // Karussell: runder Sockel, Säulen, gestreiftes Kuppeldach, Pferde
  { const [kx, kz] = JARDIN.carousel, k = chunkOf(kx, kz);
    drum(k, kx, PY, kz, 4.6, 0.6, 0xe8d8b0, 12, false); for (const yaw of [0, Math.PI / 8, Math.PI / 4, 3 * Math.PI / 8]) k.boxM(kx, PY + 0.55, kz, 4.6 * 1.36, 0.1, 4.6 * 1.36, 0xc8a070, 'm', { yaw });
    for (let i = 0; i < 8; i++) { const f = i / 8 * Math.PI * 2, px = kx + Math.cos(f) * 4, pz = kz + Math.sin(f) * 4; k.boxM(px, PY + 0.6, pz, 0.2, 3, 0.2, 0xd8b04a); k.boxM(kx + Math.cos(f + 0.4) * 3, PY + 1.2, kz + Math.sin(f + 0.4) * 3, 0.5, 0.9, 1.3, [0xf2f2ee, 0x3a2a24, 0xd8b04a][i % 3], 'm', { yaw: f }); }
    k.boxM(kx, PY + 0.6, kz, 1.4, 3, 1.4, 0xe8c04a);
    dome(k, kx, PY + 3.6, kz, 5, 2.4, 0xb8322a, 16, 3); dome(k, kx, PY + 5.2, kz, 2.2, 1.2, 0xf2f2ee, 12, 2); k.boxM(kx, PY + 6.3, kz, 0.3, 1.2, 0.3, 0xd8b04a);
    mark(kx, kz, 6); }
  // Café-Kiosk mit grünem Dach und Terrasse
  { const [kx, kz] = JARDIN.cafe, k = chunkOf(kx, kz);
    k.boxM(kx, PY, kz, 6, 3, 4, 0xe8dcc0); k.boxM(kx, PY + 0.4, kz + 2.02, 4.4, 1.8, 0.06, 0x2c3a46, 'w'); k.boxM(kx, PY + 3, kz, 7, 0.3, 5, GREEN); dome(k, kx, PY + 3.3, kz, 3, 1.3, GREEN, 8, 2);
    for (let i = 0; i < 4; i++) { const tx = kx - 4.5 + i * 3, tz = kz + 5; k.boxM(tx, PY, tz, 0.1, 0.72, 0.1, IRON); k.boxM(tx, PY + 0.72, tz, 0.7, 0.05, 0.7, 0xd8d0c0); chair(k, tx - 0.6, tz); chair(k, tx + 0.6, tz); }
    mark(kx, kz, 5); }
}

export function buildSquare({ chunkOf, mark }) {
  const S = PARIS_LANDMARKS.square.r, [x0, z0, x1, z1] = S, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  fence(chunkOf(cx, cz), chunkOf, S, 6, 0.9);
  for (let x = x0 + 4; x <= x1 - 4; x += 9) for (const z of [z0 + 2.4, z1 - 2.4]) { if (Math.abs(x - cx) < 6) continue; tree(chunkOf(x, z), x, z, 0.85); }
  for (const z of [z0 + 12, z1 - 12]) for (const x of [x0 + 2.4, x1 - 2.4]) tree(chunkOf(x, z), x, z, 0.85);
  // Musikpavillon: Steinsockel, Treppe, acht Eisensäulen, Geländer, grünes Kuppeldach mit Spitze, Musiker
  const [mx, mz] = SQUARE.stand, b = chunkOf(mx, mz), R = 5, top = PY + 1.3;
  drum(b, mx, PY, mz, R, 1.3, STONE, 8, false); for (const yaw of [0, Math.PI / 8, Math.PI / 4, 3 * Math.PI / 8]) b.boxM(mx, top - 0.1, mz, R * 1.36, 0.15, R * 1.36, 0x8a6440, 'm', { yaw });
  for (let k = 0; k < 4; k++) b.boxM(mx, PY + k * 0.32, mz + R + 0.6 + (3 - k) * 0.4, 2.4, 0.32, 0.45, STONE);   // Treppe nach Süden
  for (let i = 0; i < 8; i++) {
    const f = (i + 0.5) / 8 * Math.PI * 2, px = mx + Math.cos(f) * (R - 0.4), pz = mz + Math.sin(f) * (R - 0.4);
    b.boxM(px, top, pz, 0.22, 3.4, 0.22, GREEN);
    const g = (i + 1) / 8 * Math.PI * 2; if (Math.abs(Math.sin(g) - 1) > 0.1) b.boxM(mx + Math.cos(g) * (R - 0.4), top, mz + Math.sin(g) * (R - 0.4), 2 * Math.PI * (R - 0.4) / 8, 0.9, 0.06, IRON, 'm', { yaw: Math.atan2(-Math.cos(g), -Math.sin(g)) });
  }
  for (const yaw of [0, Math.PI / 4]) b.boxM(mx, top + 3.4, mz, (R + 0.4) * 1.41, 0.35, (R + 0.4) * 1.41, GREEN, 'm', { yaw });
  dome(b, mx, top + 3.75, mz, R + 0.4, 2.6, GREEN, 16, 4); b.boxM(mx, top + 6.3, mz, 0.4, 1.4, 0.4, 0xd8b04a); b.boxM(mx, top + 7.7, mz, 0.7, 0.4, 0.7, 0xd8b04a);
  b.boxM(mx, top + 3.2, mz, 1, 0.2, 1, 0xffe2a8, 'e');
  for (const [dx, dz, c] of [[-1.6, -0.8, 0x1f2f4a], [0, -1.6, 0xa8323a], [1.6, -0.8, 0x1f2f4a], [0.8, 1, 0x2f5a3e]]) { b.boxM(mx + dx, top, mz + dz, 0.5, 0.9, 0.35, 0x2a2a2a); b.boxM(mx + dx, top + 0.9, mz + dz, 0.6, 0.8, 0.4, c); b.boxM(mx + dx, top + 1.7, mz + dz, 0.35, 0.35, 0.35, 0xd8a880); b.boxM(mx + dx + 0.35, top + 1.1, mz + dz, 0.15, 0.5, 0.15, 0xd8b04a); }
  mark(mx, mz, R + 1);
  // Bänke im Kreis um den Pavillon, Laternen, Trinkbrunnen (grün, mit Kuppel)
  for (let k = 0; k < 10; k++) { const f = (k + 0.5) / 10 * Math.PI * 2; if (Math.abs(Math.sin(f) - 1) < 0.25) continue; const x = mx + Math.cos(f) * 11, z = mz + Math.sin(f) * 11; b.boxM(x, PY + 0.45, z, 1.8, 0.1, 0.5, GREEN, 'm', { yaw: Math.atan2(-Math.cos(f), -Math.sin(f)) + Math.PI / 2 }); b.boxM(x, PY, z, 1.6, 0.45, 0.4, 0x2a2a2a, 'm', { yaw: Math.atan2(-Math.cos(f), -Math.sin(f)) + Math.PI / 2 }); }
  for (const [x, z] of [[mx - 14, mz - 9], [mx + 14, mz - 9], [mx - 14, mz + 9], [mx + 14, mz + 9], [cx - 20, cz]]) lamp(chunkOf(x, z), x, z);
  { const x = cx - 8, z = z0 + 6, w = chunkOf(x, z); w.boxM(x, PY, z, 0.9, 0.5, 0.9, GREEN); w.boxM(x, PY + 0.5, z, 0.3, 1.6, 0.3, GREEN); for (const [dx, dz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) w.boxM(x + dx, PY + 0.5, z + dz, 0.12, 1.4, 0.12, GREEN); dome(w, x, PY + 2.1, z, 0.7, 0.6, GREEN, 8, 2); }
}
