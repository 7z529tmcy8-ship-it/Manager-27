// Bonuswelt Saint-Valéry: Place de l'Étoile – Kreisverkehr mit dem Arc de Saint-Valéry auf der Mittelinsel.
// Der Bogen ist ein eigenes Design: vier Pfeiler, großer Rundbogen (Nord–Süd), kleine Querbögen (Ost–West),
// Reliefs, Gesimse, Attika mit Rosetten, eine Flamme unter dem Bogen. Rundherum Laternen, Poller und Zebrastreifen.
import { PY, ETOILE as E, LAMP_POS } from './paris.js';
import { tricolore, flagMast } from './pariscity.js';

const STONE = 0xe6dcc4, STONE2 = 0xd8ccb0, TRIM = 0xf3ecdc, RELIEF = 0xcabd9e, IRON = 0x2a3a30;

/** Bogenfüllung über einer Öffnung: senkrechte Streifen vom Bogen bis yTop (Öffnung quer zur Achse) */
function archFill(b, cx, cz, alongX, half, spring, yTop, depth, c) {
  const n = 12, step = (2 * half) / n;
  for (let k = 0; k < n; k++) {
    const t = -half + (k + 0.5) * step, ya = spring + Math.sqrt(Math.max(0, half * half - t * t));
    b.boxM(alongX ? cx + t : cx, ya, alongX ? cz : cz + t, alongX ? step + 0.02 : depth, yTop - ya, alongX ? depth : step + 0.02, c);
  }
}

function planeTree(b, x, z) {
  b.boxM(x, PY, z, 0.45, 4.2, 0.45, 0x8a7a62);
  for (const [dx, dy, dz, r] of [[0, 3.9, 0, 3.6], [-1, 4.8, 0.7, 2.6], [0.9, 5, -0.6, 2.8], [0.2, 5.9, 0.1, 2.2]]) b.boxM(x + dx, PY + dy, z + dz, r, 1.9, r, dy > 5.5 ? 0x5f8f3e : 0x4f7f36);
}
export function buildEtoile({ chunkOf, mark, houses = [] }) {
  const b = chunkOf(E.x, E.z), x = E.x, z = E.z, Y = PY;
  // Mittelinsel: Stufen, Rasenring
  b.boxM(x, Y, z, 19, 0.25, 12, STONE2); b.boxM(x, Y + 0.25, z, 18, 0.2, 11, STONE2);
  // Bogen: Grundfläche 16 × 9 m, Höhe 19 m. Hauptöffnung Nord–Süd 6 m breit, Querbögen Ost–West 3 m breit
  const W = 16, D = 9, H1 = 13, y0 = Y + 0.45;
  for (const s of [-1, 1]) {
    const px = x + s * 5.5;   // Pfeiler x 3…8 vom Mittelpunkt
    for (const zs of [-1, 1]) b.boxM(px, y0, z + zs * 3, 5, H1, 3, STONE);   // Pfeilerhälften neben dem Querbogen
    archFill(b, px, z, false, 1.5, y0 + 6, y0 + H1, 5, STONE);                // Querbogen (Ost–West)
    b.boxM(px, y0, z, 5.2, 0.8, 3.2, STONE2);                                // Schwelle
    // Reliefs auf den Stirnseiten (Nord/Süd) und Gurt
    for (const zs of [-1, 1]) { b.boxM(px, y0 + 2.5, z + zs * (D / 2 + 0.06), 3.6, 4.8, 0.12, RELIEF); b.boxM(px, y0 + 3.2, z + zs * (D / 2 + 0.14), 2.2, 3.2, 0.1, STONE2); b.boxM(px, y0 + 8.5, z + zs * (D / 2 + 0.08), 4, 2.4, 0.14, RELIEF); }
    b.boxM(px, y0, z, 5.3, 0.6, D + 0.3, STONE2);                            // Sockel
  }
  archFill(b, x, z, true, 3, y0 + 8, y0 + H1, D, STONE);                     // Hauptbogen
  for (const zs of [-1, 1]) for (let k = 0; k < 9; k++) {                   // Keilsteine (Archivolte) als hellere Kante
    const a = Math.PI * (k + 0.5) / 9, t = -Math.cos(a) * 3.15, ya = y0 + 8 + Math.sin(a) * 3.15;
    b.boxM(x + t, ya, z + zs * (D / 2 + 0.05), 0.9, 0.5, 0.12, TRIM);
  }
  b.boxM(x, y0 + 10.8, z + D / 2 + 0.1, 1, 1.6, 0.16, TRIM); b.boxM(x, y0 + 10.8, z - D / 2 - 0.1, 1, 1.6, 0.16, TRIM);   // Schlussstein
  // Gesimse und Attika
  for (const s of [-1, 1]) b.boxM(x + s * 5.5, y0 + 7.4, z, 5.2, 0.4, D + 0.2, TRIM);   // Kämpfergesims nur an den Pfeilern
  b.boxM(x, y0 + H1, z, W + 0.8, 0.8, D + 0.8, TRIM);
  b.boxM(x, y0 + H1 + 0.8, z, W, 4.2, D, STONE);
  b.boxM(x, y0 + H1 + 0.8 + 4.2, z, W + 0.6, 0.6, D + 0.6, TRIM);
  for (const zs of [-1, 1]) { for (let k = 0; k < 6; k++) b.boxM(x - 6.25 + k * 2.5, y0 + H1 + 2.4, z + zs * (D / 2 + 0.08), 1.1, 1.1, 0.14, RELIEF);
    b.boxM(x, y0 + H1 + 1.3, z + zs * (D / 2 + 0.06), W - 1, 0.25, 0.12, TRIM); b.boxM(x, y0 + H1 + 4.0, z + zs * (D / 2 + 0.06), W - 1, 0.25, 0.12, TRIM); }
  for (const xs of [-1, 1]) for (let k = 0; k < 3; k++) b.boxM(x + xs * (W / 2 + 0.08), y0 + H1 + 2.4, z - 2.5 + k * 2.5, 0.14, 1.1, 1.1, RELIEF);
  // Große Trikolore im Hauptbogen (wie am Nationalfeiertag), Fahnen auf der Attika
  tricolore(b, x - 2.85, y0 + 10.6, z, 1, 0, 5.7, 6.4);
  for (const sx of [-1, 1]) flagMast(b, x + sx * 6.8, y0 + H1 + 5.6, z, 1, 0, 4.5, 2.2);
  // Flamme unter dem Bogen
  b.boxM(x, y0, z, 1.6, 0.3, 1.6, 0x5a5a5a); b.boxM(x, y0 + 0.3, z, 0.5, 0.6, 0.5, 0xff8a2a, 'e'); b.boxM(x, y0 + 0.6, z, 0.25, 0.4, 0.25, 0xffd25a, 'e');
  mark(x, z, E.island);
  // Poller mit Kette am Inselrand, Laternen am äußeren Gehweg (nicht vor den Einmündungen), Zebrastreifen in den Armen
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; b.boxM(x + Math.cos(a) * (E.island - 0.6), Y, z + Math.sin(a) * (E.island - 0.6), 0.3, 0.9, 0.3, IRON); }
  for (let k = 0; k < 16; k++) {
    const a = (k + 0.5) / 16 * Math.PI * 2, d = Math.abs(((a / (Math.PI / 2)) % 1) - 0.5);   // Abstand zur nächsten Achse (0.5 = mittig dazwischen)
    if (d > 0.36) continue;
    const lx = x + Math.cos(a) * (E.r - 1.4), lz = z + Math.sin(a) * (E.r - 1.4);
    LAMP_POS.push([lx, Y + 4.8, lz]); b.boxM(lx, Y, lz, 0.45, 0.5, 0.45, IRON); b.boxM(lx, Y, lz, 0.16, 4.6, 0.16, IRON); b.boxM(lx, Y + 4.5, lz, 0.55, 0.75, 0.55, 0xffe2a8, 'e'); b.boxM(lx, Y + 5.25, lz, 0.75, 0.2, 0.75, IRON);
  }
  // Ecken zwischen den Armen: kleine Plätze mit Platanen und Bänken
  const busy = (px, pz) => houses.some((h) => px > h.r[0] - 2.5 && px < h.r[2] + 2.5 && pz > h.r[1] - 2.5 && pz < h.r[3] + 2.5);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const [rr, da] of [[30, 0], [35, 0.22], [35, -0.22]]) {
    const a = Math.atan2(sz, sx) + da, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; if (busy(px, pz)) continue;
    planeTree(chunkOf(px, pz), px, pz);
    if (!da) { const bx = x + Math.cos(a) * (rr - 2.6), bz = z + Math.sin(a) * (rr - 2.6); b.boxM(bx, Y + 0.45, bz, 1.8, 0.1, 0.5, 0x3a5a40); b.boxM(bx, Y, bz, 1.6, 0.45, 0.4, 0x2a2a2a); }
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) { b.boxM(x - 2.4 + k * 1.2, Y + 0.02, z + s * (E.r + 2.5), 0.6, 0.02, 3, 0xeeeeea); b.boxM(x + s * (E.r + 2.5), Y + 0.02, z - 2.4 + k * 1.2 + 0.4, 3, 0.02, 0.6, 0xeeeeea); }
  }
}
