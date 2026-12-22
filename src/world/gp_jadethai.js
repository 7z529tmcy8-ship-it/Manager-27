// Welt 9 Koh Sawan: Jade Palace auf der Luxusinsel (statt Residenz). Spielkoordinaten.
// Prunktor an der Brücke, Palasthalle mit zweistufigem Dach, Hofgalerien mit Lotusbecken, zwei goldene Chedis,
// Thronhalle auf hohem Sockel, Sala und Bootshaus in der Lagune, Wächterfiguren und Laternen.
import { VB } from './voxel.js';
import * as M from './models.js';
import { heightAt, waterAt } from './map.js';
import { frame, hall, lotusPond, pavilion } from './thaibase.js';
import { walkway, chedi, lantern } from './gp_jade.js';
import { hash } from './gp_kit.js';

const WHITE = 0xf1ead8, GOLD = 0xc9a24a, RED = 0xa63a2c, GREENT = 0x3f6a4a, TEAK = 0x94704b, DARK = 0x4e3624, STONE = 0xb5ad96, SEA = 0.15, DECK = 2.0;
const AX = -50, PY = 2.5;

function guardian(K, x, z, y, rot) {   // Wächterfigur (Yaksha) auf Sockel
  K.local(x, y, z, rot, (b) => { b.box(0, 0, 0, 1.6, 1.2, 1.6, WHITE); b.box(0, 1.2, 0, 1.0, 1.6, 0.8, 0x2f7a5a); b.box(0, 2.8, 0, 1.3, 1.6, 0.9, 0x2f7a5a); b.box(0, 4.4, 0, 0.8, 0.8, 0.8, 0x2f7a5a); b.box(0, 5.2, 0, 0.6, 1.0, 0.6, GOLD); b.box(0, 6.2, 0, 0.25, 0.6, 0.25, GOLD); for (const s of [-1, 1]) b.box(s * 0.8, 2.6, 0.2, 0.35, 1.6, 0.35, 0x2f7a5a); b.box(0.9, 1.4, 0.4, 0.2, 3.6, 0.2, GOLD); b.box(0, 3.4, 0.46, 1.0, 0.3, 0.05, GOLD); });
}
function gate(K, x, z, y, lux) {
  const F = frame(K.b, { cx: x, cz: z, f: -1 }, y);
  for (const s of [-1, 1]) { F.box(s * 4, y, 0, 2.2, 5.5, 2.2, WHITE); F.box(s * 4, y + 5.5, 0, 2.6, 0.4, 2.6, GOLD); }
  F.box(0, y + 4.6, 0, 6, 1.4, 2.2, WHITE); F.box(0, y + 4.4, 0, 5.8, 0.2, 2.4, GOLD);
  const F2 = { ...F, Y: y + 6 }; hall(F2, 0, 0, 10, 2.6, { open: true, lux: true, h: 0.3, tiers: 2, roof: lux ? GOLD : RED, pitch: 1.0, plinth: 0.1 });
}

export function buildJadeThai(K, L) {
  const y = PY, F = frame(K.b, { cx: AX, cz: 188, f: -1 }, y);
  // Stufe 1: Prunktor an der Brücke, Sala in der Lagune
  gate(K, AX, 166, y, L >= 6);
  { const sx = 10, sz = 196; for (const [dx, dz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) K.box(sx + dx, -1, sz + dz, 0.4, DECK + 1, 0.4, DARK); pavilion(frame(K.b, { cx: sx, cz: sz, f: -1 }, DECK), 0, 0, 6, true); walkway(K, -4, 196, 6.6, 196, DECK); }
  for (const [x, z] of [[-60, 160], [-40, 160], [-70, 158], [-30, 158]]) K.model(x, z, hash(x, z) * 6, (b) => M.palm(b, 22 + Math.floor(hash(z) * 8), Math.floor(hash(x) * 99)));
  if (L >= 2) {
    F.box(0, y, 0, 36, 0.9, 20, WHITE); F.box(0, y, -11, 10, 0.45, 2.4, WHITE);
    hall({ ...F, Y: y + 0.9 }, 0, 0, 24, 12, { lux: true, tiers: 2, h: 4.6, wall: WHITE, roof: L >= 6 ? GOLD : RED, porch: 2.8, pitch: 0.95, door: 0, doorW: 2.2 });
  }
  if (L >= 3) {
    // Hofgalerien: offene Säulengänge an den Seiten, Mauer mit Tor an der Nordseite, Lotusbecken
    for (const s of [-1, 1]) {   // Säulengang entlang z (Dach fällt nach innen und außen ab)
      const gx = AX + s * 30, z0 = 168, z1 = 204, top = y + 3.4;
      K.box(gx, y, (z0 + z1) / 2, 5, 0.4, z1 - z0, WHITE); K.box(gx + s * 2.2, y + 0.4, (z0 + z1) / 2, 0.5, 3, z1 - z0, WHITE);
      for (let z = z0 + 1; z <= z1 - 1; z += 3) K.box(gx - s * 2.1, y + 0.4, z, 0.32, 3, 0.32, DARK);
      for (const d of [-1, 1]) K.box(gx + d * 1.45, top - 0.1, (z0 + z1) / 2, z1 - z0 + 1.2, 0.22, 3.4, GREENT, 'm', { yaw: Math.PI / 2, tilt: d * 0.55 });
      K.box(gx, top + 0.85, (z0 + z1) / 2, 0.4, 0.3, z1 - z0 + 1.4, RED);
      for (const z of [z0 - 0.6, z1 + 0.6]) { K.box(gx, top + 1.1, z, 0.2, 0.9, 0.2, GOLD); }
    }
    for (const s of [-1, 1]) { F.box(s * 18, y, 18, 22, 2.6, 0.8, WHITE); F.box(s * 18, y + 2.6, 18, 22.4, 0.3, 1.2, RED); }
    const FY = { ...F, Y: y }; lotusPond(FY, -12, 13.5, 8, 4); lotusPond(FY, 12, 13.5, 8, 4);
    for (const [dx, dz] of [[-22, -12], [22, -12], [-22, 10], [22, 10]]) K.model(AX + dx, 188 - dz, dx, (b) => M.frangipani(b, dx * dz), y);
  }
  if (L >= 4) {
    for (const s of [-1, 1]) { chedi(K, AX + s * 42, 186, y, 1.1); pavilion({ ...F, Y: y + 0.2 }, s * 42, 10, 4.5, true); }
    for (let k = 0; k < 16; k++) { const x = AX - 46 + hash(k, 1) * 92, z = 150 + hash(k, 2) * 64; if (waterAt(x, z) || Math.abs(x - AX) < 34 && z > 160 && z < 226 || Math.abs(x + 42) < 0) continue; K.model(x, z, k, (b) => (k % 3 === 0 ? M.banana(b, k) : k % 3 === 1 ? M.frangipani(b, k) : M.palm(b, 20 + k % 8, k * 7))); }
  }
  if (L >= 5) {
    // Thronhalle auf hohem Sockel hinter dem Hof, Bootshaus mit Barke
    F.box(0, y, -27, 32, 1.8, 14, WHITE); F.box(0, y, -18.6, 10, 0.9, 3, WHITE); F.box(0, y + 0.9, -19.6, 8, 0.9, 1.4, WHITE);
    hall({ ...F, Y: y + 1.8 }, 0, -27, 26, 9, { lux: true, tiers: 2, h: 5, wall: WHITE, roof: L >= 6 ? GOLD : GREENT, pitch: 1.05, noDoor: true });
    { const bx = 12, bz = 212; for (const [dx, dz] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) K.box(bx + dx, -1, bz + dz, 0.4, DECK + 4, 0.4, DARK); hall(frame(K.b, { cx: bx, cz: bz, f: 1 }, DECK), 0, 0, 8, 6, { open: true, lux: true, h: 2.8, roof: RED, pitch: 0.9, plinth: 0.2 }); walkway(K, -2, 212, 7.4, 212, DECK); }
  }
  if (L >= 6) {
    for (const s of [-1, 1]) { guardian(K, AX + s * 6.5, 163, y, Math.PI); guardian(K, AX + s * 7, 204, y, Math.PI); }
    for (let x = -2; x <= 6; x += 4) lantern(K, x, 194.6, DECK + 0.25);
    for (let z = 140; z < 162; z += 5) lantern(K, -46, z, heightAt(-46, z));
  }
}

/** Barke ab Stufe 5 in der Lagune östlich des Palasts */
export function jadeThaiDynamic(L, mats, group) {
  if (L < 5) return null;
  const b = new VB(); b.at(0, 0, 0, 0, 1);
  b.box(0, -0.2, 0, 2.2, 0.8, 14, GOLD); b.box(0, 0.6, 0, 2.3, 0.15, 13, RED); b.box(0, 0.4, 7.2, 0.8, 2.6, 0.8, GOLD, 'm', { tilt: 0.4 }); b.box(0, 0.4, -7.2, 0.6, 1.8, 0.6, GOLD, 'm', { tilt: -0.4 });
  b.box(0, 0.75, -1, 2.0, 1.6, 3.6, RED); for (let k = 0; k < 3; k++) b.box(0, 2.35 + k * 0.4, -1, 2.6 - k * 0.8, 0.4, 4.2 - k * 1.2, k % 2 ? GREENT : GOLD);
  const boat = b.build(mats); group.add(boat);
  const A = [22, 190], B = [24, 224];
  return { group, tick(t) { const ph = (t * 0.03) % 2, u = ph < 1 ? ph : 2 - ph, s = u * u * (3 - 2 * u); boat.position.set(A[0] + (B[0] - A[0]) * s, SEA + 0.15 + Math.sin(t) * 0.05, A[1] + (B[1] - A[1]) * s); boat.rotation.y = Math.atan2(B[0] - A[0], B[1] - A[1]) + (ph < 1 ? 0 : Math.PI); } };
}
