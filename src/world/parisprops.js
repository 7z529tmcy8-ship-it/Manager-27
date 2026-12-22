// Bonuswelt Saint-Valéry: kaufbare Immobilien als Pariser Häuser (Wohnhaus, Café, Hôtel, Garage),
// Marktstand auf dem Square, kleiner Olivenhain im Jardin, Fischerboot im Fluss.
import * as M from './models.js';
import { hausmann, P } from './pariscity.js';
import { PY, PARIS_PROPS } from './paris.js';

const out = (r, f, d) => { const [x0, z0, x1, z1] = r; return f === 'n' ? [(x0 + x1) / 2, z0 - d] : f === 's' ? [(x0 + x1) / 2, z1 + d] : f === 'w' ? [x0 - d, (z0 + z1) / 2] : [x1 + d, (z0 + z1) / 2]; };

/** Zeichenfunktion und Schildversatz je Immobilie: [x, z, draw(b, y), dx, dz] */
export function parisProps(SEA) {
  const list = [];
  for (const [id, S] of Object.entries(PARIS_PROPS)) {
    if (S.r) {
      const [x0, z0, x1, z1] = S.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, f = S.f[0], [sx, sz] = out(S.r, f, 2.2);
      const along = f === 'n' || f === 's', nx = f === 'e' ? 1 : f === 'w' ? -1 : 0, nz = f === 's' ? 1 : f === 'n' ? -1 : 0;
      const fp = (t, o) => [along ? cx + t : (nx > 0 ? x1 : x0) + nx * o, along ? (nz > 0 ? z1 : z0) + nz * o : cz + t], len = along ? x1 - x0 : z1 - z0;
      const face = (b, t, o, y, w, h, dep, c, m = 'm') => { const [px, pz] = fp(t, o); b.boxM(px, y, pz, along ? w : dep, h, along ? dep : w, c, m); };
      const draw = (b) => {
        b.at(0, 0, 0, 0, 1);
        if (id === 'dorfhaus') { hausmann(b, x0, z0, x1, z1, S.f, 3, 501, {}); for (let k = 0; k < 4; k++) face(b, -len / 2 + 3 + k * (len - 6) / 3, 0.5, PY + 4.4, 1.6, 0.4, 0.5, k % 2 ? 0xb0302a : 0x3f7a34); }
        if (id === 'cafe') { hausmann(b, x0, z0, x1, z1, S.f, 2, 502, { shop: true });
          face(b, 0, 1.2, PY + 3.0, len - 1, 0.12, 2.4, 0xa8323a); face(b, 0, 0.15, PY + 3.4, Math.min(9, len - 4), 0.8, 0.2, 0x1f2f4a); face(b, 0, 0.27, PY + 3.6, Math.min(7, len - 6), 0.4, 0.05, 0xe8c04a, 'e');
          for (let k = 0; k < 5; k++) { const t = -len / 2 + 2.5 + k * 3.4; face(b, t, 3.2, PY, 0.12, 0.72, 0.12, P.iron); face(b, t, 3.2, PY + 0.72, 0.8, 0.05, 0.8, 0xd8d0c0); for (const s of [-0.6, 0.6]) face(b, t + s, 3.2, PY, 0.4, 0.45, 0.4, 0x8a6a44); } }
        if (id === 'gaestehaus') { hausmann(b, x0, z0, x1, z1, S.f, 4, 503, { shop: false });
          face(b, 0, 1.4, PY + 3.2, 4, 0.15, 2.8, 0x1f2f4a); for (const s of [-1.8, 1.8]) face(b, s, 2.6, PY, 0.12, 3.2, 0.12, 0xd8b04a);
          face(b, 0, 0.15, PY + 4.2, Math.min(10, len - 4), 0.9, 0.2, 0x1f2f4a); face(b, 0, 0.28, PY + 4.4, Math.min(8, len - 6), 0.5, 0.05, 0xd8b04a, 'e');
          for (const t of [-len / 2 + 3, len / 2 - 3]) { face(b, t, 0.8, PY + 8, 0.1, 3.5, 0.1, 0xdddddd); face(b, t, 1.2, PY + 9.2, 0.05, 2.2, 1.0, 0x24406a); } }
        if (id === 'werkstatt_dorf') { hausmann(b, x0, z0, x1, z1, S.f, 2, 504, { noDoor: true });
          face(b, -len / 5, 0.08, PY, 4.4, 3.4, 0.16, 0x5a5e62, 'c'); for (let k = 1; k < 6; k++) face(b, -len / 5, 0.18, PY + k * 0.56, 4.4, 0.05, 0.05, 0x3a3e42, 'c');
          face(b, -len / 5, 0.15, PY + 3.6, 5, 0.7, 0.2, 0xe8a83a); face(b, len / 4, 0.1, PY + 0.3, 3, 2.8, 0.1, P.glass, 'w'); }
      };
      list.push([id, cx, cz, draw, sx - cx, sz - cz, S.r]);
    } else if (id === 'marktstand') list.push([id, S.x, S.z, (b, y) => { b.at(S.x, y, S.z, 0); M.stall(b, 0x2f5a3a, 3); }, -3, 3]);
    else if (id === 'olivenhain') list.push([id, S.x, S.z, (b, y) => { b.at(0, 0, 0, 0, 1); b.boxM(S.x, y, S.z, 18, 0.06, 14, 0xc9b994); for (let k = 0; k < 6; k++) { b.at(S.x - 6 + (k % 3) * 6, y, S.z - 3 + Math.floor(k / 3) * 6, k); M.oliveTree(b, k + 3, 0.8); } }, -10, 8]);
    else if (id === 'fischerboot') list.push([id, S.x, S.z, (b) => { b.at(S.x, SEA - 0.3, S.z, Math.PI / 2); M.fishBoat(b, 0x2a6fc0, 4); }, -4, -8]);
  }
  return list;
}
