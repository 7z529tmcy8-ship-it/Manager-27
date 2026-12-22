// Bonuswelt Saint-Valéry: Zukauf-Grundstücke als Pariser Häuser am Blockrand.
// Zu verkaufen: leeres Haus mit Rollläden und Verkaufsbanner. Gekauft ohne Nutzung: Baugerüst.
// Außenfarm: Dachgarten mit Hochbeeten (ab Stufe 4 Glasdächer). Außenlager: Entrepôt mit Toren und Lastenaufzug.
// Logistikzentrum: Garagentore und Kurier-Leuchtschild. Rinderfarm (legales Geschäft): Brasserie & Boucherie mit Terrasse.
import { hausmann, P } from './pariscity.js';
import { PY } from './paris.js';
import { PLOT_TYPES } from '../sim/data.js';

const EG = 4, OG = 3.2;
const face = (r, f) => { const [x0, z0, x1, z1] = r, along = f === 'n' || f === 's', nx = f === 'e' ? 1 : f === 'w' ? -1 : 0, nz = f === 's' ? 1 : f === 'n' ? -1 : 0;
  return { along, nx, nz, len: along ? x1 - x0 : z1 - z0, px: (t, o) => (along ? (x0 + x1) / 2 + t : (nx > 0 ? x1 : x0) + nx * o), pz: (t, o) => (along ? (nz > 0 ? z1 : z0) + nz * o : (z0 + z1) / 2 + t) }; };
const onFace = (b, F, t, y, w, h, o, c, m = 'm') => b.boxM(F.px(t, o / 2), y, F.pz(t, o / 2), F.along ? w : o, h, F.along ? o : w, c, m);
/** Kleines Teil im Abstand dist vor der Fassade (Breite w längs, Tiefe dep quer) */
const out = (b, F, t, dist, y, w, h, dep, c, m = 'm') => b.boxM(F.px(t, dist), y, F.pz(t, dist), F.along ? w : dep, h, F.along ? dep : w, c, m);

/** Zeichnet ein Grundstück. plotPts bekommt die Pflanzenpunkte des Dachgartens. */
export function parisPlot(b, P0, o, plotPts, strain = 'beldia') {
  const x0 = P0.x - P0.w / 2, x1 = P0.x + P0.w / 2, z0 = P0.z - P0.d / 2, z1 = P0.z + P0.d / 2, r = [x0, z0, x1, z1];
  const fronts = P0.fronts ?? ['s'], F = face(r, fronts[0]), seed = Math.round(P0.x * 3 + P0.z);
  const L = o?.level ?? 0, type = o?.type ?? null, farm = type === 'farm';
  const floors = farm ? 2 : type === 'lager' && L >= 5 ? 3 : 2;
  const top = hausmann(b, x0, z0, x1, z1, fronts, floors, seed, { shop: type === 'ranch' || type === 'logistik', noRoof: farm, noDoor: type === 'lager' });
  const cx = P0.x, cz = P0.z;
  if (!o) {   // zu verkaufen: Rollläden im EG, geschlossene Fensterläden, Banner
    onFace(b, F, 0, PY + 0.3, F.len - 1.5, 3.2, 0.14, 0x7a7e82);
    for (let f = 0; f < floors; f++) onFace(b, F, 0, PY + EG + f * OG + 0.5, F.len - 2, 2.2, 0.1, 0x3f5a48);
    onFace(b, F, 0, PY + EG + 0.6, Math.min(12, F.len - 6), 2.4, 0.2, 0xc0392b); onFace(b, F, 0, PY + EG + 1.6, Math.min(9, F.len - 8), 0.4, 0.26, 0xffffff); onFace(b, F, 0, PY + EG + 1.0, Math.min(6, F.len - 10), 0.3, 0.26, 0xffffff);
    return;
  }
  if (!type) {   // gekauft, noch ohne Nutzung: Gerüst mit grünem Netz vor der Fassade
    for (let t = -F.len / 2; t <= F.len / 2 + 0.01; t += 2.5) for (const off of [1.0, 2.1]) out(b, F, t, off, PY, 0.08, top - PY - 1, 0.08, 0xb8bcc0);
    for (let y = PY + 2; y < top - 1; y += 2) out(b, F, 0, 1.55, y, F.len, 0.08, 1.2, 0xa87a4a);
    out(b, F, 0, 2.2, PY + (top - PY) * 0.3, F.len, (top - PY) * 0.6, 0.04, 0x3a8a5a, 'g');
    return;
  }
  if (farm) {   // Dachgarten: Brüstung, Hochbeete mit Pflanzen, Wassertanks; Stufe 4 Glasdächer, Stufe 6 Pflanzenlicht
    const ry = top + 0.05;
    b.boxM(cx, top - 0.05, cz, P0.w - 0.4, 0.15, P0.d - 0.4, 0x8a8478);
    for (const [x, z, w, d] of [[cx, z0 + 0.2, P0.w, 0.4], [cx, z1 - 0.2, P0.w, 0.4], [x0 + 0.2, cz, 0.4, P0.d], [x1 - 0.2, cz, 0.4, P0.d]]) { b.boxM(x, top, z, w, 1.0, d, P.trim); b.boxM(x, top + 1.0, z, w + 0.1, 0.12, d + 0.1, P.iron); }
    const nf = Math.min(12, PLOT_TYPES.farm.levels[Math.max(0, L - 1)].fields), cols = nf > 9 ? 4 : 3, rows = Math.ceil(nf / cols);
    const fw = (P0.w - 4) / cols, fd = (P0.d - 6) / rows;
    for (let k = 0; k < nf; k++) {
      const bx = x0 + 2 + fw / 2 + (k % cols) * fw, bz = z0 + 4 + fd / 2 + Math.floor(k / cols) * fd;
      b.boxM(bx, ry, bz, fw - 1, 0.5, fd - 1, 0x8a6440); b.boxM(bx, ry + 0.5, bz, fw - 1.4, 0.05, fd - 1.4, 0x5a3e28);
      for (let pz = bz - fd / 2 + 1.2; pz < bz + fd / 2 - 0.8; pz += 1.5) for (let px = bx - fw / 2 + 1.1; px < bx + fw / 2 - 0.7; px += 1.3) plotPts.push([px, ry + 0.55, pz, strain, L >= 4, plotPts.length]);
      if (L >= 4) {
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.boxM(bx + sx * (fw - 1) / 2, ry, bz + sz * (fd - 1) / 2, 0.12, 2.6, 0.12, 0x2f4a3a, 'c');
        b.boxM(bx, ry + 2.6, bz, fw - 0.8, 0.08, fd - 0.8, 0xd8eef2, 'g');
        if (L >= 6) b.boxM(bx, ry + 2.4, bz, fw - 1.6, 0.1, 0.15, 0xff4fd8, 'e');
      }
    }
    for (let k = 0; k < Math.min(3, L); k++) { b.boxM(x0 + 2.5 + k * 2.2, ry, z0 + 1.8, 0.15, 1.4, 0.15, P.iron); b.boxM(x0 + 2.5 + k * 2.2, ry + 1.4, z0 + 1.8, 1.8, 1.6, 1.8, 0x2f5a6a); }
    if (L >= 5) { b.boxM(x1 - 3, ry, z0 + 2.2, 4, 2.6, 3, 0xe8e0d0); b.boxM(x1 - 3, ry + 2.6, z0 + 2.2, 4.4, 0.2, 3.4, P.zinc); }   // Kühlhaus-Aufbau
    return;
  }
  if (type === 'lager') {   // Entrepôt: zwei grüne Tore, Lastenaufzug am Giebel, ab Stufe 3 Glas-Sheddach, ab 4 Firmenschild
    for (const t of [-F.len / 4, F.len / 4]) { onFace(b, F, t, PY, 3.6, 3.6, 0.14, 0x2f4a3a); onFace(b, F, t, PY + 3.6, 4.2, 0.4, 0.2, P.trim); }
    onFace(b, F, 0, top - 1.6, 0.3, 0.3, 2.4, P.iron); out(b, F, 0, 2.2, top - 3.2, 0.05, 1.6, 0.05, 0x5a5a5a);
    if (L >= 3) for (let k = 0; k < 3; k++) b.boxM(cx, top + 2.8 + 0.1, z0 + 4 + k * (P0.d - 8) / 2, P0.w - 7, 0.1, 2.4, 0xcfe6ee, 'g', { tilt: 0.4 });
    if (L >= 4) onFace(b, F, 0, PY + EG + 0.3, Math.min(10, F.len - 4), 1.0, 0.16, 0x2f4a3a);
    return;
  }
  if (type === 'logistik') {   // Kurierdienst: Garagentore in Markenfarben, Leuchtschild, ab Stufe 5 Glas-Aufbau
    const n = Math.max(2, Math.floor(F.len / 5));
    for (let k = 0; k < n; k++) { const t = -F.len / 2 + (k + 0.5) * F.len / n; onFace(b, F, t, PY + 0.02, F.len / n - 1, 3.0, 0.16, [0x2f5fa8, 0xc0392b, 0xe3bd63, 0x2f8a5a][k % 4]); }
    if (L >= 2) onFace(b, F, 0, PY + EG + 0.4, Math.min(8, F.len - 6), 0.9, 0.2, 0xff8a3a, 'e');
    if (L >= 5) { const gw = Math.min(10, P0.w * 0.4), gd = Math.min(6, P0.d * 0.3); b.boxM(cx, top + 2.8, cz, gw, 2.6, gd, 0xcfe6ee, 'g'); b.boxM(cx, top + 5.4, cz, gw + 0.3, 0.15, gd + 0.3, P.zinc); for (let k = -1; k <= 1; k++) b.boxM(cx + k * gw / 3, top + 2.8, cz, 0.12, 2.6, gd + 0.05, P.iron); }   // gläsernes Dachbüro
    return;
  }
  if (type === 'ranch') {   // Brasserie & Boucherie: rote Markise, Terrasse auf dem Gehweg, ab Stufe 3 Dach-Restaurant, ab 4 Räucherschornstein
    onFace(b, F, 0, PY + 3.1, F.len - 1, 0.12, 2.0, 0xa8323a);
    onFace(b, F, 0, PY + EG + 0.3, Math.min(10, F.len - 4), 0.9, 0.2, L >= 6 ? 0xd8b04a : 0x1f2f4a);
    for (let k = 0; k < Math.min(6, 2 + L); k++) { const t = -F.len / 2 + 2 + k * 2.4; out(b, F, t, 2.6, PY, 0.12, 0.72, 0.12, P.iron); out(b, F, t, 2.6, PY + 0.72, 0.7, 0.05, 0.7, 0xd8d0c0); for (const s2 of [-0.55, 0.55]) out(b, F, t + s2, 2.6, PY, 0.4, 0.45, 0.4, 0xa8323a); }
    if (L >= 3) for (let k = 0; k < 3; k++) { const ux = x0 + 4 + k * (P0.w - 8) / 2; b.boxM(ux, top + 2.9, cz, 0.1, 2.2, 0.1, 0xdddddd); b.boxM(ux, top + 5.1, cz, 2.6, 0.12, 2.6, [0xa8323a, 0xf2f2ee, 0x2f5a3a][k]); }
    if (L >= 4) { b.boxM(x1 - 2, top + 2.8, z0 + 2, 1.2, 4, 1.2, P.chimney); b.boxM(x1 - 2, top + 6.8, z0 + 2, 1.5, 0.3, 1.5, 0x3a3a3a); }
  }
}
