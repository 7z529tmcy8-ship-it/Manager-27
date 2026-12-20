// Welt 8 San Delgado: dein Viertel. Jedes Feld ist ein begrüntes Flachdach auf einem eigenen Haus.
// Nachbarhäuser werden mit Brücken und Treppen verbunden, die Fassaden werden mit dem Ausbau schöner.
// Ungekaufte Blocks stehen als heruntergekommene Häuser mit Verkaufsbanner daneben.

import { darker } from './models.js';

const FH = 3;                                   // Geschosshöhe
const PAINT = [0xe3bd63, 0x58a99e, 0xd68b80, 0x6595b6, 0xd8bc8a, 0xe7dfca, 0xc46b45, 0x8fb8a0];
const PAD = 0.5;

/** Renovierungsstufe 0–3 aus dem Spielstand (Anwesen-Ausbau und Anzahl Felder) */
export function renoLevel(s) { return Math.max(0, Math.min(3, (s.upgrades?.anwesen ?? 0) + Math.floor((s.fields?.length ?? 0) / 10))); }

/** Haus unter einem Dachfeld. r: Rechteck mit y (Dach) und ground (Boden). R: Renovierung, idx: Farbwahl */
export function roofHouse(b, r, R, idx, opts = {}) {
  const g = r.ground ?? 2, top = r.y, H = Math.max(2, top - g), w = r.w + PAD * 2, d = r.d + PAD * 2, x = r.x, z = r.z;
  const floors = Math.max(1, Math.round(H / FH));
  const ruin = opts.ruin, col = ruin || R === 0 ? [0xa84e34, 0xb65c3e, 0x9e5236][idx % 3] : R >= 3 ? [0xf2ead8, 0xe7dfca, 0xece4d2][idx % 3] : PAINT[idx % PAINT.length];
  const trim = R >= 3 ? 0x6a4a30 : 0xf2ead8, glass = 0x2a3440;
  b.boxM(x, g, z, w, H - 0.05, d, col);
  b.boxM(x, g, z, w + 0.08, 0.5, d + 0.08, darker(col, 0.75));
  // Geschossdecken (bei Backstein als Betonbänder sichtbar)
  for (let f = 1; f < floors; f++) b.boxM(x, g + f * FH - 0.1, z, w + 0.06, 0.2, d + 0.06, ruin || R === 0 ? 0x99978c : darker(col, 0.88));
  // Putzflecken und Risse bei alten Häusern
  if (ruin || R === 0) for (let k = 0; k < 4; k++) b.boxM(x - w / 3 + k * w / 5, g + 1 + (k % 2) * 2.4, z + d / 2 + 0.03, 1.6 + (k % 3), 1.2, 0.06, 0xc8b8a0);
  // Fenster rundum
  for (let f = 0; f < floors; f++) {
    const wy = g + f * FH + 0.9;
    for (const [nx, nz, len] of [[0, 1, w], [0, -1, w], [1, 0, d], [-1, 0, d]]) {
      const n = Math.max(1, Math.floor(len / 3));
      for (let k = 0; k < n; k++) {
        const t = -len / 2 + (k + 0.5) * len / n, px = nx ? x + nx * (w / 2 + 0.03) : x + t, pz = nz ? z + nz * (d / 2 + 0.03) : z + t;
        const ww = R >= 3 ? 2.1 : 1, wh = R >= 3 ? 2 : 1.3;
        if (ruin && (k + f) % 3 === 0) { b.boxM(px, wy, pz, nx ? 0.08 : ww, wh, nz ? 0.08 : ww, 0x8a6440); continue; }        // vernagelt
        b.boxM(px, wy, pz, nx ? 0.08 : ww, wh, nz ? 0.08 : ww, glass, 'w');
        if (R >= 1 && !ruin) b.boxM(px, wy - 0.12, pz, nx ? 0.16 : ww + 0.2, 0.12, nz ? 0.16 : ww + 0.2, trim);
        if (R >= 2 && !ruin && f > 0 && k % 2 === 0 && nz === 1) {                         // Balkon mit Pflanzen
          b.boxM(px, wy - 0.55, pz + 0.45, 1.6, 0.12, 0.9, darker(col, 0.8)); b.boxM(px, wy - 0.43, pz + 0.88, 1.6, 0.5, 0.05, 0x2a2a2a);
          b.boxM(px - 0.5, wy - 0.43, pz + 0.6, 0.35, 0.35, 0.35, 0x3a8a3a); b.boxM(px + 0.5, wy - 0.43, pz + 0.6, 0.3, 0.45, 0.3, 0xd84a6a);
        }
      }
    }
  }
  // Eingang an der Südseite
  b.boxM(x, g, z + d / 2 + 0.04, 1.3, 2.2, 0.1, R >= 3 ? 0x3a2a20 : 0x5a3a26);
  if (R >= 2 && !ruin) b.boxM(x, g + 2.4, z + d / 2 + 0.6, 2.6, 0.12, 1.2, opts.accent ?? 0xc0392b, 'm', { tilt: -0.2 });
  // Dachkante: Brüstung rund um das Feld
  const pc = ruin || R === 0 ? 0x99978c : R >= 3 ? 0xf2f2ee : darker(col, 0.85);
  for (const [px, pz, pw, pd] of [[x, z - d / 2 + 0.12, w, 0.24], [x, z + d / 2 - 0.12, w, 0.24], [x - w / 2 + 0.12, z, 0.24, d], [x + w / 2 - 0.12, z, 0.24, d]]) b.boxM(px, top - 0.05, pz, pw, 0.75, pd, pc);
  b.boxM(x, top - 0.12, z, w - 0.3, 0.12, d - 0.3, ruin ? 0x8a8a84 : 0x5a4030);                         // Dachfläche (Erde)
  if (R >= 3 && !ruin) for (const [px, pz, pw, pd] of [[x, z - d / 2 + 0.12, w, 0.06], [x, z + d / 2 - 0.12, w, 0.06]]) b.boxM(px, top + 0.7, pz, pw, 0.5, pd, 0xbfe4ee, 'g');   // Glasgeländer
  if (R >= 1 && !ruin) for (let k = 0; k < Math.floor(w / 3); k++) { const px = x - w / 2 + 1.5 + k * 3; b.boxM(px, top + 0.7, z + d / 2 - 0.3, 0.6, 0.35, 0.3, 0x4a9a3a); }
  // Ranken an der Fassade (Stufe 3)
  if (R >= 3 && !ruin) for (const sx of [-1, 1]) b.boxM(x + sx * (w / 2 - 1.2), g + 0.5, z + d / 2 + 0.06, 1.4, H - 1, 0.08, 0x4a8a3a);
  // Wassertank auf alten Häusern
  if (ruin || R === 0) { b.boxM(x + w / 2 - 1.2, top + 0.7, z - d / 2 + 1.2, 1, 1.2, 1, 0x1e1e20); }
  if (ruin) { b.boxM(x - w / 2 + 1, top, z, 0.2, 1.4, 0.2, 0x8a8a84); b.boxM(x - w / 2 + 2.5, top, z + 1, 0.2, 1.1, 0.2, 0x8a8a84); }
}

/** Außentreppe an der Ostseite vom Boden bis aufs Dach */
export function stairs(b, r, R) {
  const g = r.ground ?? 2, H = r.y - g, x = r.x + r.w / 2 + PAD + 0.6, steps = Math.ceil(H / 0.3), run = Math.min(r.d - 1, steps * 0.28), z0 = r.z + run / 2;
  const col = R >= 3 ? 0xf2f2ee : 0x99978c;
  for (let k = 0; k < steps; k++) b.boxM(x, g + k * (H / steps), z0 - k * (run / steps), 1.1, H / steps, run / steps + 0.02, col);
  for (let k = 0; k <= 4; k++) b.boxM(x + 0.55, g + H * k / 4 + 0.05, z0 - run * k / 4, 0.06, 0.9, 0.06, 0x2a2a2a);
  b.boxM(x + 0.55, g + H / 2 + 0.95, r.z, 0.06, 0.06, Math.hypot(run, H), 0x2a2a2a, 'm', { tilt: Math.atan2(H, run) });
}

/** Brücke zwischen zwei Nachbardächern (mit Stufen, wenn die Höhen verschieden sind) */
export function bridge(b, a, c, R) {
  const col = R >= 3 ? 0xd8c8a8 : 0x8a8a84, rail = R >= 3 ? 0xbfe4ee : 0x2a2a2a, rm = R >= 3 ? 'g' : 'm';
  const dx = c.x - a.x, dz = c.z - a.z;
  if (Math.abs(dx) > Math.abs(dz)) {               // nebeneinander (Ost–West)
    const [L, Rr] = dx > 0 ? [a, c] : [c, a], xa = L.x + L.w / 2 + PAD, xb = Rr.x - Rr.w / 2 - PAD, z = (Math.max(L.z - L.d / 2, Rr.z - Rr.d / 2) + Math.min(L.z + L.d / 2, Rr.z + Rr.d / 2)) / 2;
    if (xb - xa < 0.3) return;
    const n = Math.max(1, Math.round(Math.abs(Rr.y - L.y) / 0.3));
    for (let k = 0; k < n; k++) { const y = L.y + (Rr.y - L.y) * (k + 0.5) / n, x = xa + (xb - xa) * (k + 0.5) / n; b.boxM(x, y - 0.2, z, (xb - xa) / n + 0.02, 0.25, 2, col); }
    for (const sz of [-1, 1]) b.boxM((xa + xb) / 2, (L.y + Rr.y) / 2 + 0.05, z + sz * 1, xb - xa, 0.85, 0.05, rail, rm);
  } else {                                          // hintereinander (Nord–Süd)
    const [N, Sd] = dz > 0 ? [a, c] : [c, a], za = N.z + N.d / 2 + PAD, zb = Sd.z - Sd.d / 2 - PAD, x = (Math.max(N.x - N.w / 2, Sd.x - Sd.w / 2) + Math.min(N.x + N.w / 2, Sd.x + Sd.w / 2)) / 2;
    if (zb - za < 0.3) return;
    const n = Math.max(1, Math.round(Math.abs(Sd.y - N.y) / 0.3));
    for (let k = 0; k < n; k++) { const y = N.y + (Sd.y - N.y) * (k + 0.5) / n, z = za + (zb - za) * (k + 0.5) / n; b.boxM(x, y - 0.2, z, 2, 0.25, (zb - za) / n + 0.02, col); }
    for (const sx of [-1, 1]) b.boxM(x + sx * 1, (N.y + Sd.y) / 2 + 0.05, (za + zb) / 2, 0.05, 0.85, zb - za, rail, rm);
  }
}

/** Paare benachbarter Dächer (Lücke unter 5 m, Kanten überlappen) */
export function neighbours(rects) {
  const out = [];
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], c = rects[j];
    const gx = Math.abs(a.x - c.x) - (a.w + c.w) / 2, gz = Math.abs(a.z - c.z) - (a.d + c.d) / 2;
    const ox = Math.min(a.x + a.w / 2, c.x + c.w / 2) - Math.max(a.x - a.w / 2, c.x - c.w / 2), oz = Math.min(a.z + a.d / 2, c.z + c.d / 2) - Math.max(a.z - a.d / 2, c.z - c.d / 2);
    if ((gx > 0 && gx < 5 && oz > 3) || (gz > 0 && gz < 5 && ox > 3)) out.push([a, c]);
  }
  return out;
}

/** Verkaufsbanner auf einem ungekauften Haus */
export function saleBanner(b, r) {
  const x = r.x, z = r.z + r.d / 2 + PAD + 0.08, y = r.y - 2.6;
  b.boxM(x, y, z, Math.min(8, r.w - 2), 2, 0.08, 0xff5a3c); b.boxM(x, y + 1.2, z + 0.05, Math.min(6, r.w - 4), 0.35, 0.04, 0xffffff); b.boxM(x, y + 0.55, z + 0.05, Math.min(4, r.w - 6), 0.3, 0.04, 0xffffff);
}
