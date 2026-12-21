// Kalkfelsen für Koh Sawan: eigene Voxel-Felsmodelle statt Gelände-Säulen.
// Jeder Felsen wird aus waagerechten Schichten aufgebaut. Je Höhe hat er einen eigenen, unregelmäßigen
// Querschnitt: verjüngt sich nach oben, neigt sich zur Seite, hat Absätze (Vorsprünge), senkrechte
// Spalten und Ausläufer. Gleiche Säulen-Abschnitte werden zu einem Quader zusammengefasst (wenig Dreiecke).
// Bewuchs sitzt auf Absätzen und hängt teilweise an den Wänden, unten liegen Felsblöcke.
import { fbm } from './map.js';

const CELL = 2, LAYER = 1.6;
const LIME = [0xb5b3a0, 0xbcb7a1, 0xaeac98, 0xc2bba4];   // warmes Hellgrau bis Beige
const STAIN = [0x9e9b88, 0xa5a28e];                        // dunklere Regenspuren
const MOSS = [0x5a7f3e, 0x4f7538, 0x638c42, 0x466b34];
const rr = (seed, k) => { const x = Math.sin(seed * 91.7 + k * 47.3) * 43758.5453; return x - Math.floor(x); };

/** Ein Felsen. r = Grundradius (m), h = Höhe (m), seed bestimmt Form. */
function rockShape(r, h, seed) {
  const ph = [rr(seed, 1) * 6.28, rr(seed, 2) * 6.28, rr(seed, 3) * 6.28, rr(seed, 4) * 6.28];
  const lean = [(rr(seed, 5) - 0.5) * 0.7, (rr(seed, 6) - 0.5) * 0.7];
  const ledges = [0.3 + rr(seed, 7) * 0.15, 0.55 + rr(seed, 8) * 0.2];                      // Höhen der Absätze
  const cracks = [0, 1, 2].map((k) => ({ a: rr(seed, 10 + k) * 6.28, w: 0.1 + rr(seed, 13 + k) * 0.1, t0: rr(seed, 16 + k) * 0.4, t1: 0.5 + rr(seed, 19 + k) * 0.5 }));
  const topCut = 0.75 + rr(seed, 9) * 0.25;                                                    // schräge Oberkante
  return (dx, dz, y) => {
    const t = y / h; if (t > 1.02) return false;
    const cx = lean[0] * r * t * t, cz = lean[1] * r * t * t, x = dx - cx, z = dz - cz;
    const a = Math.atan2(z, x), q = Math.hypot(x, z);
    let R = r * (1 - 0.5 * Math.pow(t, 1.6));                                                  // verjüngt sich nach oben
    for (const L of ledges) R += r * 0.11 * Math.max(0, 1 - Math.abs(t - L) / 0.05);           // Vorsprünge
    if (t < 0.12) R *= 1 + (0.12 - t) * 1.4;                                                   // breiter Fuß
    R *= 1 + 0.2 * Math.sin(2 * a + ph[0]) + 0.12 * Math.sin(3 * a + ph[1]) + 0.07 * Math.sin(5 * a + ph[2] + t * 3);
    R *= 1 + 0.1 * fbm(x / 6 + seed, z / 6 + y / 8, 2);
    for (const c of cracks) { let da = Math.abs(((a - c.a + 9.42) % 6.28) - 3.14); if (t > c.t0 && t < c.t1 && da < c.w) R *= 0.6 + da / c.w * 0.4; }
    // schräge Kappe: auf einer Seite höher als auf der anderen
    const tilt = 0.12 * Math.sin(a - ph[3]) * (q / Math.max(1, r));
    if (t > 1 - (1 - topCut) * Math.min(1, q / Math.max(1, R)) + tilt) return false;
    return q < R;
  };
}

/**
 * Felsgruppe in den Baukasten b (Weltmeter, boxM). rocks: [[x, z, r, h, seed], ...]
 * foot = Höhe des Wasserspiegels/Bodens. Gibt Fußkreise zurück (für Boote und Bäume).
 */
export function buildKarstGroup(b, rocks, foot = 0.15, opt = {}) {
  for (const [kx, kz, r, h, seed] of rocks) {
    const inside = rockShape(r, h, seed), n = Math.ceil(r * 1.9 / CELL), nl = Math.ceil(h * 1.02 / LAYER);
    const occ = new Map(), key = (i, j, l) => (i + 200) * 1e6 + (j + 200) * 1e3 + l;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let l = 0; l < nl; l++) if (inside(i * CELL, j * CELL, l * LAYER + LAYER / 2)) occ.set(key(i, j, l), 1);
    const has = (i, j, l) => occ.has(key(i, j, l));
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const x = kx + i * CELL, z = kz + j * CELL;
      let l = 0;
      while (l < nl) {
        if (!has(i, j, l)) { l++; continue; }
        // Abschnitt: solange Fels; außen liegende Stücke alle 3 Schichten farblich trennen (Bänder, Regenspuren)
        const open = (k) => !has(i + 1, j, k) || !has(i - 1, j, k) || !has(i, j + 1, k) || !has(i, j - 1, k);
        let e = l; while (e + 1 < nl && has(i, j, e + 1) && !(open(e + 1) && (e + 1) % 3 === 0)) e++;
        const y0 = foot + l * LAYER, y1 = foot + (e + 1) * LAYER, outer = open(l) || open(e);
        const band = Math.floor(l / 3), q = rr(seed + i * 13.1, j * 7.7 + band);
        const col = outer && q < 0.18 ? STAIN[band & 1] : LIME[Math.floor(rr(seed + i * 3.3 + band, j * 5.1) * LIME.length)];
        b.boxM(x, y0, z, CELL + 0.02, y1 - y0, CELL + 0.02, col);
        const topFree = !has(i, j, e + 1);
        // Bewuchs auf Absätzen und oben (nicht auf ganz schmalen Spitzen)
        if (topFree) {
          const t = (e + 1) / nl, around = [has(i + 1, j, e), has(i - 1, j, e), has(i, j + 1, e), has(i, j - 1, e)].filter(Boolean).length;
          const p = t > 0.2 ? (around >= 3 ? 0.85 : 0.45) : 0.2;
          if (rr(seed + i, j * 3.1 + e) < p) {
            const mh = 0.35 + rr(seed + j, i + e) * (t > 0.6 ? 1.6 : 0.8);
            b.boxM(x, y1, z, CELL + 0.1, mh, CELL + 0.1, MOSS[Math.floor(rr(i, j + seed) * MOSS.length)]);
            if (around >= 3 && t > 0.5 && rr(seed * 2 + i, j + 9) < 0.12 && !opt.noTrees) {    // kleine Bäume oben
              const th = 2.2 + rr(i, j * 2 + seed) * 2.5;
              b.boxM(x, y1 + mh, z, 0.4, th, 0.4, 0x6a5038);
              b.boxM(x, y1 + mh + th - 0.6, z, 2.6, 1.4, 2.6, MOSS[(i + j) & 3]); b.boxM(x + 0.4, y1 + mh + th + 0.6, z - 0.3, 1.6, 0.9, 1.6, MOSS[(i + j + 1) & 3]);
            }
          }
        }
        // hängende Pflanzen an der Wand (zeigen nach außen)
        if (outer && e - l >= 1 && rr(seed + i * 7, j * 11 + l) < 0.1) {
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, c]) => !has(i + a, j + c, e)); const d = dirs[0];
          if (d) { const len = 0.8 + rr(i, j) * 2.2; b.boxM(x + d[0] * (CELL / 2 + 0.25), y1 - len, z + d[1] * (CELL / 2 + 0.25), d[0] ? 0.5 : 1.2, len, d[1] ? 0.5 : 1.2, MOSS[(i * 3 + j) & 3]); }
        }
        l = e + 1;
      }
    }
    // Felsblöcke am Fuß
    for (let k = 0; k < Math.round(r * 0.9); k++) {
      const a = rr(seed, 40 + k) * 6.28, d = r * (1.05 + rr(seed, 60 + k) * 0.35), s = 0.8 + rr(seed, 80 + k) * 1.8;
      b.boxM(kx + Math.cos(a) * d, foot - 0.4, kz + Math.sin(a) * d, s * 1.2, s * 0.8 + 0.4, s, LIME[k & 3]);
    }
    // Wasserfall an einer Wand (optional): folgt der Felswand von oben bis ins Wasser
    if (opt.fall && opt.fall[0] === kx && opt.fall[1] === kz) {
      const a = opt.fall[2], top = h * 0.72;
      for (let y = foot; y < top; y += LAYER) {
        let R = r * 1.6; while (R > 0 && !inside(Math.cos(a) * R, Math.sin(a) * R, y)) R -= 0.25;
        b.boxM(kx + Math.cos(a) * (R + 0.35), y, kz + Math.sin(a) * (R + 0.35), 1.8, LAYER + 0.05, 1.8, 0x8fd0c4);
      }
      let R0 = r * 1.6; while (R0 > 0 && !inside(Math.cos(a) * R0, Math.sin(a) * R0, LAYER)) R0 -= 0.25;
      b.boxM(kx + Math.cos(a) * (R0 + 2), foot - 0.05, kz + Math.sin(a) * (R0 + 2), 5, 0.3, 5, 0xe4f2ee);
    }
  }
}
