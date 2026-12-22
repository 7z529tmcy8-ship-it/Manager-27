// Bonuswelt Saint-Valéry: Häuser unter den Dachfeldern. Jedes Feld liegt als offene Dachterrasse auf einem
// Pariser Stadthaus (Steinfassade, Balkone, Mansarde aus Zink). Die Häuser eines Blocks stoßen aneinander,
// Holzstege mit Stufen verbinden die Terrassen, gläserne Aufzugshäuser führen von der Straße hinauf.
import { hausmann, mansard, P } from './pariscity.js';
import { darker } from './models.js';

const EG = 4, OG = 3.2, MS = 2.8, PX = 1.5, PZ = 2.0;   // Hausrand über das Feld hinaus (die Häuser stoßen aneinander)
/** Hausgrundriss unter einem Feld: bis 1,5 m (x) bzw. 2 m (z) über das Feld hinaus, höchstens bis zur Mitte der Lücke zum Nachbarfeld */
export function footprint(r, all = []) {
  let [x0, z0, x1, z1] = [r.x - r.w / 2 - PX, r.z - r.d / 2 - PZ, r.x + r.w / 2 + PX, r.z + r.d / 2 + PZ];
  for (const q of all) {
    if (q === r || (q.x === r.x && q.z === r.z)) continue;
    const oz = Math.min(r.z + r.d / 2, q.z + q.d / 2) - Math.max(r.z - r.d / 2, q.z - q.d / 2), ox = Math.min(r.x + r.w / 2, q.x + q.w / 2) - Math.max(r.x - r.w / 2, q.x - q.w / 2);
    if (oz > 0) { const g = (q.x - q.w / 2) - (r.x + r.w / 2); if (g >= 0 && g < 2 * PX) x1 = Math.min(x1, r.x + r.w / 2 + g / 2); const g2 = (r.x - r.w / 2) - (q.x + q.w / 2); if (g2 >= 0 && g2 < 2 * PX) x0 = Math.max(x0, r.x - r.w / 2 - g2 / 2); }
    if (ox > 0) { const g = (q.z - q.d / 2) - (r.z + r.d / 2); if (g >= 0 && g < 2 * PZ) z1 = Math.min(z1, r.z + r.d / 2 + g / 2); const g2 = (r.z - r.d / 2) - (q.z + q.d / 2); if (g2 >= 0 && g2 < 2 * PZ) z0 = Math.max(z0, r.z - r.d / 2 - g2 / 2); }
  }
  return [x0, z0, x1, z1];
}

/** Haus unter einem Dachfeld. R = Renovierung 0–3, opts.ruin = ungekauft */
export function parisRoofHouse(b, r, R, idx, opts = {}) {
  const g = r.ground ?? 2, top = r.y, [x0, z0, x1, z1] = footprint(r, opts.all), floors = Math.max(0, Math.round((top - g - MS - EG) / OG));
  const ruin = opts.ruin, col = ruin ? [0xc9bea6, 0xc2b69c, 0xcdc2aa][idx % 3] : R >= 3 ? 0xf1eadb : [0xe9dfc8, 0xe3d6bb, 0xeee6d2, 0xdfd2b6][idx % 4];
  const yTop = hausmann(b, x0, z0, x1, z1, ['n', 's', 'e', 'w'], floors, 500 + idx * 7 + Math.round(r.x), { y: g, col, shop: idx % 3 === 0, noRoof: true });
  // Mansarde ohne Dachfläche: oben liegt die offene Terrasse mit dem Feld
  mansard(b, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, yTop, ['n', 's'], idx * 13, false);
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, ins = MS * Math.sin(0.36), tw = x1 - x0 - 2 * ins, td = z1 - z0 - 2 * ins;
  b.boxM(mx, top - 0.14, mz, tw, 0.14, td, ruin ? 0x7a7a74 : 0x9a8c74);                                      // Terrassenboden
  // Geländer: schmiedeeisern (R ≥ 3 Glas) auf einer niedrigen Steinkante
  const rail = R >= 3 && !ruin ? [0xcfe6ee, 'g'] : [P.iron, 'm'];
  for (const [px, pz, pw, pd] of [[mx, mz - td / 2 + 0.1, tw, 0.2], [mx, mz + td / 2 - 0.1, tw, 0.2], [mx - tw / 2 + 0.1, mz, 0.2, td], [mx + tw / 2 - 0.1, mz, 0.2, td]]) {
    b.boxM(px, top - 0.05, pz, pw, 0.35, pd, ruin ? 0xb8ae98 : P.trim);
    b.boxM(px, top + 0.3, pz, pw, 0.7, pd * 0.25, rail[0], rail[1]);
    b.boxM(px, top + 1.0, pz, pw + 0.05, 0.08, pd * 0.6, P.iron);
  }
  if (!ruin && R >= 1) for (let k = 0; k < Math.floor(tw / 3.2); k++) b.boxM(mx - tw / 2 + 1.6 + k * 3.2, top + 0.3, mz + td / 2 - 0.45, 0.9, 0.45, 0.45, k % 2 ? 0x3f7a34 : 0xc04a5a);   // Blumenkästen
  if (!ruin && R >= 2) for (const sx of [-1, 1]) b.boxM(r.x + sx * (x1 - x0) / 2, g + EG, r.z + (z1 - z0) / 2 + 0.05, 1.2, Math.max(1, yTop - g - EG - 0.6), 0.1, 0x4a7f3a);   // Kletterpflanzen
  if (ruin) {   // verwittert: Gerüstreste, vernagelte EG-Fenster, Rost
    for (let k = 0; k < 3; k++) b.boxM(x0 + 2 + k * 4, g + 1, z1 + 0.08, 2.2, 1.6, 0.06, 0x8a6a44);
    b.boxM(r.x, top + 0.2, r.z, 1.2, 1.4, 1.2, 0x5a5a56);
  }
}

/** Gläsernes Aufzugshaus an einer freien Hausseite (kein Nachbarhaus dort), dazu ein kleiner Dachausstieg */
export function parisLift(b, r, R, all, i) {
  if (i % 2) return;
  const [x0, z0, x1, z1] = footprint(r, all), g = r.ground ?? 2;
  const near = (dx, dz) => all.some((q) => q !== r && Math.abs(q.x - (r.x + dx)) < q.w / 2 + 4 && Math.abs(q.z - (r.z + dz)) < q.d / 2 + 4);
  const sides = [['e', r.w / 2 + 6, 0], ['w', -r.w / 2 - 6, 0], ['n', 0, -r.d / 2 - 6], ['s', 0, r.d / 2 + 6]].filter(([, dx, dz]) => !near(dx, dz));
  if (!sides.length) return;
  const [sd] = sides[0], H = r.y - g + 1.6;
  const x = sd === 'e' ? x1 + 1.1 : sd === 'w' ? x0 - 1.1 : r.x + r.w / 4, z = sd === 's' ? z1 + 1.1 : sd === 'n' ? z0 - 1.1 : r.z + r.d / 4;
  b.boxM(x, g, z, 2.2, H, 2.2, R >= 2 ? 0xcfe6ee : 0xa8c8d4, 'g');
  for (const [dx, dz] of [[-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05]]) b.boxM(x + dx, g, z + dz, 0.14, H, 0.14, P.iron);
  for (let y = g + EG; y < g + H; y += OG) b.boxM(x, y - 0.06, z, 2.3, 0.12, 2.3, P.iron);
  b.boxM(x, g + H, z, 2.6, 0.25, 2.6, P.zinc2);
  b.boxM(x, g + H * 0.5, z, 1.6, 1.6, 1.6, 0xe8d8a0, 'e');   // Kabine (leuchtet nachts)
}

/** Holzsteg mit Stufen zwischen zwei benachbarten Dachterrassen */
export function parisBridge(b, a, c, R) {
  const dx = c.x - a.x, dz = c.z - a.z, wood = R >= 3 ? 0xb8946a : 0x8a6a48, ins = MS * Math.sin(0.36);
  if (Math.abs(dx) > Math.abs(dz)) {
    const [L, Rr] = dx > 0 ? [a, c] : [c, a], xa = L.x + L.w / 2 + PX - ins - 0.3, xb = Rr.x - Rr.w / 2 - PX + ins + 0.3;
    const z = (Math.max(L.z - L.d / 2, Rr.z - Rr.d / 2) + Math.min(L.z + L.d / 2, Rr.z + Rr.d / 2)) / 2, n = Math.max(2, Math.round(Math.abs(Rr.y - L.y) / 0.25));
    for (let k = 0; k < n; k++) { const y = L.y + (Rr.y - L.y) * (k + 0.5) / n, x = xa + (xb - xa) * (k + 0.5) / n; b.boxM(x, y - 0.12, z, Math.abs(xb - xa) / n + 0.04, 0.2, 1.8, wood); }
    for (const sz of [-1, 1]) b.boxM((xa + xb) / 2, (L.y + Rr.y) / 2 + 0.1, z + sz * 0.95, Math.abs(xb - xa), 0.9, 0.05, P.iron);
  } else {
    const [N, S] = dz > 0 ? [a, c] : [c, a], za = N.z + N.d / 2 + PZ - ins - 0.3, zb = S.z - S.d / 2 - PZ + ins + 0.3;
    const x = (Math.max(N.x - N.w / 2, S.x - S.w / 2) + Math.min(N.x + N.w / 2, S.x + S.w / 2)) / 2, n = Math.max(2, Math.round(Math.abs(S.y - N.y) / 0.25));
    for (let k = 0; k < n; k++) { const y = N.y + (S.y - N.y) * (k + 0.5) / n, z = za + (zb - za) * (k + 0.5) / n; b.boxM(x, y - 0.12, z, 1.8, 0.2, Math.abs(zb - za) / n + 0.04, wood); }
    for (const sx of [-1, 1]) b.boxM(x + sx * 0.95, (N.y + S.y) / 2 + 0.1, (za + zb) / 2, 0.05, 0.9, Math.abs(zb - za), P.iron);
  }
  void darker;
}
