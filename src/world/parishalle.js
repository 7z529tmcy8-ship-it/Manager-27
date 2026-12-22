// Bonuswelt Saint-Valéry: das Versandzentrum als Pariser Markthalle aus Gusseisen und Glas.
// Vier Pavillons um eine überdachte Ladestraße (Ost–West, dort fahren die Lkw), Uhrturm für die Paketdrohnen.
// Stufen: 1 erster Pavillon · 2 zweiter Pavillon · 3 Glasdach über der Ladestraße, Marktstände · 4 Osthälfte (vier Pavillons)
//         5 Markenbanner und Laternen · 6 Kühlpavillon (blaues Glas) und Werkstatt aus Backstein · 7 Uhr- und Drohnenturm
//         8 Prunktor mit Rundbogen, Uhr und Leuchtschrift
import { VZSITE as S } from './map.js';
import { P, flagMast } from './pariscity.js';

const IRON = 0x2f4a3a, GLASS = 0xcfe6ee, ZINC = 0x8a9298, BRICK = 0xb65c3e, COBBLE = 0x8e8578, STONE = 0xe6dcc4;

/** Walmdach aus vier geneigten Platten (Neigung T aus der Senkrechten, Höhe h) */
function hip(box, u, v, w, d, y, h, T, c, m = 'm') {
  const L = h / Math.cos(T);
  box(u, y, v + d / 2 - 0.1, w, L, 0.2, c, m, { tilt: -T }); box(u, y, v - d / 2 + 0.1, w, L, 0.2, c, m, { tilt: T });
  box(u + w / 2 - 0.1, y, v, d, L, 0.2, c, m, { tilt: -T, yaw: Math.PI / 2 }); box(u - w / 2 + 0.1, y, v, d, L, 0.2, c, m, { tilt: T, yaw: Math.PI / 2 });
  return h * Math.tan(T);
}

/** Pavillon: Backsteinsockel, Glaswände zwischen Gusseisenstützen, Walmdach mit Laterne (Oberlicht) */
function pavilion(box, u0, u1, v0, v1, tint = GLASS) {
  const u = (u0 + u1) / 2, v = (v0 + v1) / 2, w = u1 - u0, d = v1 - v0, H = 6.5;
  box(u, 0, v, w, 1.0, d, BRICK);
  for (const [x, z, ww, dd] of [[u, v0, w, 0.08], [u, v1, w, 0.08], [u0, v, 0.08, d], [u1, v, 0.08, d]]) box(x, 1.0, z, ww, H - 1.0, dd, tint, 'g');
  for (let x = u0; x <= u1 + 0.01; x += w / Math.round(w / 4)) for (const z of [v0, v1]) box(x, 0, z, 0.35, H + 0.2, 0.35, IRON, 'c');
  for (let z = v0; z <= v1 + 0.01; z += d / Math.round(d / 4)) for (const x of [u0, u1]) box(x, 0, z, 0.35, H + 0.2, 0.35, IRON, 'c');
  for (const y of [1.0, 3.8]) for (const [x, z, ww, dd] of [[u, v0, w, 0.16], [u, v1, w, 0.16], [u0, v, 0.16, d], [u1, v, 0.16, d]]) box(x, y, z, ww, 0.18, dd, IRON, 'c');
  box(u, H, v, w + 1.2, 0.35, d + 1.2, IRON, 'c');                                    // Traufe
  const ins = hip(box, u, v, w + 1, d + 1, H + 0.35, 1.6, 1.05, ZINC);                  // unteres Dach
  const lw = w + 1 - 2 * ins, ld = d + 1 - 2 * ins, ly = H + 1.95;
  for (const [x, z, ww, dd] of [[u, v - ld / 2, lw, 0.08], [u, v + ld / 2, lw, 0.08], [u - lw / 2, v, 0.08, ld], [u + lw / 2, v, 0.08, ld]]) box(x, ly, z, ww, 1.4, dd, GLASS, 'g');   // Laterne
  for (let x = u - lw / 2; x <= u + lw / 2 + 0.01; x += lw / Math.max(2, Math.round(lw / 3))) for (const z of [v - ld / 2, v + ld / 2]) box(x, ly, z, 0.18, 1.4, 0.18, IRON, 'c');
  hip(box, u, v, lw + 0.8, ld + 0.8, ly + 1.4, 1.2, 1.1, ZINC);
  box(u, ly + 2.55, v, Math.max(0.5, lw - 4.4), 0.25, Math.max(0.5, ld - 4.4), IRON, 'c');
}

export function buildHalleStatic(b, L, brand = 0xc0392b) {
  const { x0, x1, z0, z1, y: Y } = S, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  const box = (u, y, v, w, h, d, c, m, o) => b.boxM(cx + u, Y + y, cz + v, w, h, d, c, m, o);
  box(0, -0.6, 0, W, 0.64, D, COBBLE);   // Pflaster (Platz der Markthalle)
  if (!L) {   // Bauzaun mit Plakaten und Bauschild
    for (let u = -W / 2; u < W / 2 - 0.1; u += 2.5) for (const v of [-D / 2 + 0.5, D / 2 - 0.5]) box(u + 1.25, 0, v, 2.5, 2.2, 0.1, (Math.round(u / 2.5) & 1) ? 0x2f4a3a : 0x3a5a48);
    for (let v = -D / 2 + 0.5; v < D / 2 - 0.6; v += 2.5) for (const u of [-W / 2, W / 2]) box(u, 0, v + 1.25, 0.1, 2.2, 2.5, (Math.round(v / 2.5) & 1) ? 0x2f4a3a : 0x3a5a48);
    for (let k = 0; k < 4; k++) box(-W / 2 + 6 + k * 12, 0.5, D / 2 - 0.42, 3, 1.4, 0.04, [0xe8c04a, 0xa8323a, 0xf2f2ee, 0x2f5fa8][k]);
    box(-W / 2 - 0.1, 1, 0, 0.1, 2, 6, 0xff5a3c); box(-W / 2 - 0.15, 2.3, 0, 0.04, 0.35, 4.6, 0xffffff);
    return;
  }
  for (const v of [-9, 9]) flagMast(b, cx - W / 2 + 0.8, Y, cz + v, 0, 1, 9, 2.2);   // Trikoloren am Westeingang
  // Ladestraße in der Mitte (v −4…4): Asphalt mit Markierung
  box(0, 0.05, 0, W, 0.02, 8, 0x45474b); for (let u = -W / 2 + 2; u < W / 2; u += 4) box(u, 0.08, 0, 2, 0.02, 0.18, 0xeeeeea);
  pavilion(box, -20, -1.5, -16.5, -4.5);                         // 1: Nordwest
  if (L >= 2) pavilion(box, -20, -1.5, 4.5, 16.5);               // 2: Südwest
  if (L >= 3) {   // Glas-Satteldach über der Ladestraße, Marktstände am Westeingang
    for (let u = -20; u <= 20.01; u += 4) for (const v of [-4.3, 4.3]) box(u, 0, v, 0.3, 7.2, 0.3, IRON, 'c');
    for (const s of [-1, 1]) box(0, 7.2, s * 2.2, 41, 0.08, 4.9, GLASS, 'g', { tilt: s * 0.45 });
    box(0, 9.2, 0, 41, 0.2, 0.3, IRON, 'c');
    for (let k = 0; k < 4; k++) { const u = -24.5, v = -15 + k * 2.4; box(u, 0, v, 1.6, 0.9, 2, 0x8a6440); box(u, 0.9, v, 1.5, 0.3, 1.9, [0xe84a2a, 0x7ac040, 0xf2c23a, 0xa05ad8][k]); box(u, 2.3, v, 2, 0.08, 2.4, [0xa8323a, 0xf2f2ee][k % 2]); }
  }
  if (L >= 4) { pavilion(box, 1.5, 20, -16.5, -4.5, L >= 6 ? 0x9cc8e8 : GLASS); pavilion(box, 1.5, 20, 4.5, 16.5); }   // 4: Osthälfte (6: Kühlpavillon)
  if (L >= 5) {   // Markenbanner an den Giebeln, Laternen
    for (const [u, v] of [[-10.75, -16.6], [-10.75, 16.6], [10.75, -16.6], [10.75, 16.6]]) if (L >= 4 || u < 0) box(u, 4.2, v + Math.sign(v) * 0.1, 6, 1.6, 0.06, brand);
    for (const [u, v] of [[-W / 2 + 1, -6], [-W / 2 + 1, 6], [W / 2 - 1, -6], [W / 2 - 1, 6]]) { box(u, 0, v, 0.2, 4.4, 0.2, IRON, 'c'); box(u, 4.3, v, 0.5, 0.7, 0.5, 0xffe2a8, 'e'); }
  }
  if (L >= 6) { box(23, 0, -12, 4, 5, 8, BRICK); box(23, 5, -12, 4.4, 0.3, 8.4, ZINC); box(21.0, 0, -12, 0.06, 3.4, 3, 0x3a3e44); }   // Werkstatt
  if (L >= 7) {   // Uhr- und Drohnenturm (Gusseisen, Plattform auf 20 m – dort landen die Drohnen)
    const tu = -W / 2 + 2.5, tv = D / 2 - 4;
    for (const [du, dv] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) box(tu + du, 0, tv + dv, 0.45, 20, 0.45, IRON, 'c');
    for (let k = 1; k <= 4; k++) box(tu, k * 4.6, tv, 3.8, 0.3, 3.8, IRON, 'c');
    for (const [du, dv] of [[0, -1.95], [0, 1.95], [-1.95, 0], [1.95, 0]]) { box(tu + du, 15.4, tv + dv, du ? 0.1 : 2.4, 2.4, dv ? 0.1 : 2.4, 0xf2ecdc); box(tu + du * 1.03, 16.5, tv + dv * 1.03, du ? 0.05 : 0.12, 0.9, dv ? 0.05 : 0.12, 0x1a1a1a); }   // Uhren
    box(tu, 20, tv, 5.4, 0.3, 5.4, IRON, 'c'); for (const [du, dv, ww, dd] of [[0, -2.6, 5.4, 0.08], [0, 2.6, 5.4, 0.08], [-2.6, 0, 0.08, 5.4], [2.6, 0, 0.08, 5.4]]) box(tu + du, 20.3, tv + dv, ww, 0.9, dd, IRON, 'c'); box(tu, 20.3, tv, 0.3, 1.6, 0.3, IRON, 'c'); box(tu, 21.9, tv, 0.4, 0.4, 0.4, 0xff3a2a, 'e');
  }
  if (L >= 8) {   // Prunktor am Westeingang: Steinpfeiler, Rundbogen aus Eisen, Uhr, Leuchtschrift in Markenfarbe
    const u = -W / 2 + 0.6;
    for (const s of [-1, 1]) { box(u, 0, s * 5.2, 1.4, 9, 1.6, STONE); box(u, 9, s * 5.2, 1.8, 0.5, 2, P.trim); }
    for (let k = 0; k < 12; k++) { const a0 = Math.PI * k / 12, a1 = Math.PI * (k + 1) / 12, va = -Math.cos(a0) * 4.5, vb = -Math.cos(a1) * 4.5, ya = 7 + Math.sin(a0) * 3.2, yb = 7 + Math.sin(a1) * 3.2;
      box(u, (ya + yb) / 2, (va + vb) / 2, 0.5, 0.3, Math.hypot(vb - va, yb - ya) + 0.05, IRON, 'c', { tilt: -Math.atan2(yb - ya, vb - va) }); }
    box(u - 0.1, 10.4, 0, 0.15, 1.6, 1.6, 0xf2ecdc); box(u - 0.2, 11.1, 0, 0.06, 0.12, 0.7, 0x1a1a1a);
    box(u - 0.1, 12.3, 0, 0.12, 1.0, 9, 0x1a1a1a); box(u - 0.18, 12.45, 0, 0.06, 0.7, 8, brand, 'e');
  }
}
