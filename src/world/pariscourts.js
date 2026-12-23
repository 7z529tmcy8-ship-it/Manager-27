// Saint-Valéry (Welt 11/12): belebte Innenhöfe im Pariser Stil. Jeder Block bekommt einen von drei Hof-Stilen
// (Jardin mit Rasen und Kieswegen, Cour pavée mit Bistrotisch und Fahrrädern, Atelierhof mit Skulptur und Lichterketten),
// dazu überall Platanen, grüne Mülltonnen, Topfpflanzen, Katzen und ein paar Leute. Alles statisch und in den Stadt-Chunks zusammengefasst.
import { PY } from './paris.js';
import { planeTree, bench } from './pariscity.js';

const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const IRON = 0x1f2428, GREEN = 0x2f5a3e, POT = 0xa0603e, LEAF = 0x4f8a3a;
const SHIRT = [0xc0392b, 0x2f5fa8, 0xf2f2ee, 0x1a1a1e, 0x3a8a5a, 0xe8c04a, 0x8a5a3a, 0x5a3a8a, 0x1f3f8a];
const CLOTH = [0xf2f2ee, 0x8fb7e8, 0xe86a9a, 0xf2d23a, 0xc0392b, 0x9ad0a0];

function person(b, x, z, c, sit = false, kid = false) {
  const s = kid ? 0.7 : 1;
  if (!sit) { b.boxM(x - 0.12 * s, PY, z, 0.18 * s, 0.85 * s, 0.22 * s, 0x2a2e3a); b.boxM(x + 0.12 * s, PY, z, 0.18 * s, 0.85 * s, 0.22 * s, 0x2a2e3a); }
  const y = PY + (sit ? 0.45 : 0.85 * s); b.boxM(x, y, z, 0.48 * s, 0.6 * s, 0.3 * s, c); b.boxM(x, y + 0.62 * s, z, 0.3 * s, 0.3 * s, 0.3 * s, 0xd8a880);
}
function pot(b, x, z, c = LEAF, h = 0.7) { b.boxM(x, PY, z, 0.6, 0.5, 0.6, POT); b.boxM(x, PY + 0.5, z, 0.7, h, 0.7, c); }
function lavender(b, x, z) { b.boxM(x, PY, z, 0.9, 0.4, 0.5, 0x8a8478); b.boxM(x, PY + 0.4, z, 0.8, 0.35, 0.4, 0x8a6ac8); }
function bins(b, x, z, n = 3) { for (let k = 0; k < n; k++) { b.boxM(x + k * 0.75, PY, z, 0.65, 1.0, 0.65, k === n - 1 ? 0xd8b030 : GREEN); b.boxM(x + k * 0.75, PY + 1.0, z, 0.7, 0.08, 0.7, 0x1a2a20); } }
function bike(b, x, z, along, c) {
  const W = (dx, dz) => b.boxM(x + (along ? dx : dz), PY + 0.05, z + (along ? dz : dx), along ? 0.62 : 0.06, 0.62, along ? 0.06 : 0.62, 0x1a1a1e);
  W(-0.55, 0); W(0.55, 0);
  b.boxM(x, PY + 0.55, z, along ? 1.1 : 0.06, 0.08, along ? 0.06 : 1.1, c); b.boxM(x + (along ? 0.45 : 0), PY + 0.75, z + (along ? 0 : 0.45), 0.1, 0.35, 0.1, c); b.boxM(x + (along ? -0.35 : 0), PY + 0.8, z + (along ? 0 : -0.35), 0.25, 0.06, 0.15, 0x3a2a1e);
}
function cat(b, x, z, c) { b.boxM(x, PY, z, 0.5, 0.28, 0.22, c); b.boxM(x + 0.3, PY + 0.18, z, 0.2, 0.2, 0.2, c); b.boxM(x - 0.3, PY + 0.25, z, 0.06, 0.3, 0.06, c); }
function bistro(b, x, z, people, seed) {
  b.boxM(x, PY, z, 0.1, 0.72, 0.1, IRON); b.boxM(x, PY + 0.72, z, 0.8, 0.05, 0.8, 0xd8d0c0);
  for (const [dx, dz] of [[-0.75, 0], [0.75, 0]]) { b.boxM(x + dx, PY, z + dz, 0.42, 0.45, 0.42, 0x8a5a3a); b.boxM(x + dx * 1.25, PY + 0.45, z + dz, 0.06, 0.5, 0.42, 0x8a5a3a); }
  if (people) person(b, x - 0.75, z, SHIRT[Math.floor(hash(seed, 3) * SHIRT.length)], true);
}
function laundry(b, x, z, len, along, seed) {
  for (const t of [-len / 2, len / 2]) b.boxM(x + (along ? t : 0), PY, z + (along ? 0 : t), 0.1, 2.2, 0.1, 0x8a8478);
  b.boxM(x, PY + 2.1, z, along ? len : 0.03, 0.03, along ? 0.03 : len, 0xdddddd);
  const n = Math.max(2, Math.floor(len / 0.9));
  for (let k = 0; k < n; k++) { const t = -len / 2 + 0.5 + k * (len - 1) / (n - 1); b.boxM(x + (along ? t : 0), PY + 1.45, z + (along ? 0 : t), along ? 0.55 : 0.04, 0.62, along ? 0.04 : 0.55, CLOTH[Math.floor(hash(seed, k) * CLOTH.length)]); }
}
function stringLights(b, x0, z0, x1, z1) {
  for (const [x, z] of [[x0, z0], [x1, z1]]) b.boxM(x, PY, z, 0.1, 3, 0.1, IRON);
  const n = Math.max(3, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.9));
  for (let k = 0; k <= n; k++) { const t = k / n, sag = Math.sin(t * Math.PI) * 0.35; b.boxM(x0 + (x1 - x0) * t, PY + 2.9 - sag, z0 + (z1 - z0) * t, 0.13, 0.13, 0.13, 0xffe08a, 'e'); }
}
function fountain(b, x, z) { b.boxM(x, PY, z, 2.6, 0.45, 2.6, 0xd8cdb6); b.boxM(x, PY + 0.05, z, 2.1, 0.42, 2.1, 0x43b9bd, 'g'); b.boxM(x, PY, z, 0.4, 1.2, 0.4, 0xd8cdb6); b.boxM(x, PY + 1.2, z, 0.9, 0.12, 0.9, 0xd8cdb6); }
function sculpture(b, x, z, seed) { b.boxM(x, PY, z, 1.1, 0.8, 1.1, 0xd8cdb6); const c = [0xe8574a, 0x2f6aa8, 0xe8c04a][Math.floor(hash(seed, 7) * 3)]; b.boxM(x, PY + 0.8, z, 0.5, 1.6, 0.5, c, 'm', { yaw: 0.6 }); b.boxM(x + 0.2, PY + 2.2, z, 0.9, 0.3, 0.3, c, 'm', { yaw: -0.4 }); }
function olive(b, x, z) { b.boxM(x, PY, z, 1.3, 0.8, 1.3, 0x8a8478); b.boxM(x, PY + 0.8, z, 0.2, 1.1, 0.2, 0x6a5a40); b.boxM(x, PY + 1.8, z, 1.6, 1.0, 1.6, 0x7a9a5a); }

/** Innenhöfe aller Blocks. houses: Liste {r}, busy: freizuhaltende Flächen, skip(B): eigenes Viertel o. ä. */
export function buildCourts({ chunkOf, tileTop }, blocks, houses, busy, skip) {
  const inHouse = (x, z, pad) => houses.some((h) => x > h.r[0] - pad && x < h.r[2] + pad && z > h.r[1] - pad && z < h.r[3] + pad);
  const blocked = (x, z, pad) => inHouse(x, z, pad) || busy.some((r) => x > r[0] - pad && x < r[2] + pad && z > r[1] - pad && z < r[3] + pad) || Math.abs(tileTop(x, z) - PY) > 0.2;
  let n = 0;
  blocks.forEach((B, bi) => {
    const [x0, z0, x1, z1] = B.r; if (x1 - x0 < 34 || z1 - z0 < 34 || skip(B)) return;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    // Hoffläche: von der Mitte aus bis zu den Hausrückseiten
    const scan = (fx, fz) => { let t = 0; while (t < 60 && !inHouse(mx + fx * t, mz + fz * t, 0.8)) t += 0.5; return t; };
    const L = mx - scan(-1, 0), R = mx + scan(1, 0), T = mz - scan(0, -1), D = mz + scan(0, 1);
    if (R - L < 10 || D - T < 10) return;
    const style = Math.floor(hash(bi, 11) * 3), b = chunkOf(mx, mz), seed = bi * 31;
    const at = (u, v) => [L + 1.5 + (R - L - 3) * u, T + 1.5 + (D - T - 3) * v];
    const put = (u, v, pad, fn) => { const [x, z] = at(u, v); if (blocked(x, z, pad)) return false; fn(x, z); n++; return true; };
    // Bäume (kleiner als an der Straße) und Ecken mit Alltag: Mülltonnen, Fahrräder, Katze
    put(0.3, 0.42, 2.5, (x, z) => planeTree(b, x, z, 0.7));
    if (R - L > 22) put(0.74, 0.6, 2.5, (x, z) => planeTree(b, x, z, 0.65));
    put(0.04, 0.05, 1.2, (x, z) => bins(b, x, z, 2 + (bi % 2)));
    put(0.92, 0.08, 1.2, (x, z) => { bike(b, x, z, false, [0x2f6aa8, 0xc0392b, 0x3a8a5a][bi % 3]); bike(b, x + 0.8, z, false, 0x1a1a1e); });
    put(0.2 + hash(seed, 1) * 0.6, 0.94, 0.8, (x, z) => cat(b, x, z, hash(seed, 2) > 0.5 ? 0xd88a3a : 0x2a2a2a));
    for (let k = 0; k < 3; k++) put(0.06 + k * 0.05, 0.92, 0.7, (x, z) => pot(b, x, z, k === 1 ? 0xd83a3a : LEAF, 0.5 + k * 0.15));
    if (style === 0) {   // Jardin: Rasen mit Kieskreuz, Brunnen, Bänke, Lavendel, Kinder
      const [gx, gz] = at(0.5, 0.5), gw = (R - L) * 0.5, gd = (D - T) * 0.45;
      if (!blocked(gx - gw / 2, gz - gd / 2, 0.5) && !blocked(gx + gw / 2, gz + gd / 2, 0.5)) {
        b.boxM(gx, PY - 0.08, gz, gw, 0.12, gd, 0x6f9a4a); b.boxM(gx, PY - 0.06, gz, gw, 0.12, 1.2, 0xc9b994); b.boxM(gx, PY - 0.06, gz, 1.2, 0.12, gd, 0xc9b994);
        fountain(b, gx, gz); bench(b, gx - gw / 2 + 1.2, gz + gd / 2 + 0.9, true); bench(b, gx + gw / 2 - 1.2, gz - gd / 2 - 0.9, true);
        for (const s of [-1, 1]) lavender(b, gx + s * (gw / 2 - 0.6), gz - gd / 2 + 0.5);
        person(b, gx - gw / 2 + 1.2, gz + gd / 2 + 0.9, SHIRT[bi % SHIRT.length], true); person(b, gx + gw * 0.22, gz + gd * 0.2, SHIRT[(bi + 3) % SHIRT.length], false, true); b.boxM(gx + gw * 0.22 + 0.8, PY, gz + gd * 0.2, 0.3, 0.3, 0.3, 0xe84a4a);
        n++;
      }
    } else if (style === 1) {   // Cour pavée: Bistrotische, Wäscheleine, Geranien, Fahrräder, Nachbarn im Gespräch
      put(0.62, 0.3, 1.6, (x, z) => bistro(b, x, z, true, seed));
      put(0.78, 0.72, 1.6, (x, z) => bistro(b, x, z, false, seed + 1));
      put(0.42, 0.78, 2.2, (x, z) => laundry(b, x, z, Math.min(6, (R - L) * 0.3), true, seed));
      put(0.12, 0.5, 1.0, (x, z) => { person(b, x, z, SHIRT[(bi + 1) % SHIRT.length]); person(b, x + 0.7, z + 0.3, SHIRT[(bi + 5) % SHIRT.length]); });
      for (let k = 0; k < 4; k++) put(0.5 + k * 0.08, 0.06, 0.6, (x, z) => pot(b, x, z, k % 2 ? 0xd83a3a : 0xe86a9a, 0.4));
    } else {   // Atelierhof: Skulptur, lange Tafel mit Gästen, Lichterketten, Oliven in Kübeln
      put(0.5, 0.35, 1.6, (x, z) => sculpture(b, x, z, seed));
      put(0.55, 0.72, 2.2, (x, z) => { b.boxM(x, PY, z, 0.1, 0.72, 0.1, IRON); b.boxM(x, PY + 0.72, z, 3.4, 0.08, 0.9, 0x8a6440); for (let k = 0; k < 3; k++) person(b, x - 1.2 + k * 1.2, z + 0.85, SHIRT[(bi + k) % SHIRT.length], true); });
      const [ax, az] = at(0.2, 0.62), [cx, cz] = at(0.88, 0.62); if (!blocked(ax, az, 0.6) && !blocked(cx, cz, 0.6)) { stringLights(b, ax, az, cx, cz); n++; }
      put(0.12, 0.25, 1.4, (x, z) => olive(b, x, z)); put(0.88, 0.32, 1.4, (x, z) => olive(b, x, z));
    }
  });
  return n;
}
