// Jade Palace (Terra Grande, Großprojekt 7): thailändischer Palast auf der Jade-Insel in der Lagune.
// Gestaffelte Dächer mit goldenen Giebelzierden, weiße Mauern, Hofgalerien mit Lotusbecken, goldene Chedi,
// tropische Gärten, Sala am Wasser, Bootshaus mit königlicher Barke und Laternen über der Lagune.
import { VB } from './voxel.js';
import * as M from './models.js';
import { heightAt } from './map.js';
import { TERRA_OFF } from './terra.js';
import { frame, hall, lotusPond, pavilion } from './thaibase.js';
import { hash, oct } from './gp_kit.js';

const O = TERRA_OFF;
const WHITE = 0xf1ead8, GOLD = 0xc9a24a, GOLD2 = 0xd8b45a, TEAK = 0x94704b, DARK = 0x4e3624, STONE = 0xb5ad96, RED = 0xa63a2c, GREENT = 0x3f6a4a, WATER_Y = 0.15, DECK = 2.6;
const C = [-208, 392];   // Mitte der Insel (Plan)

export function walkway(K, x0, z0, x1, z1, y) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 2), yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; K.box(x, y, z, 2.6, 0.25, 2.2, TEAK, 'm', { yaw }); if (k % 2 === 0) for (const s of [-1, 1]) { K.box(x + Math.cos(yaw) * s * 1.2, -1, z - Math.sin(yaw) * s * 1.2, 0.3, y + 1, 0.3, DARK); K.box(x + Math.cos(yaw) * s * 1.25, y + 0.25, z - Math.sin(yaw) * s * 1.25, 0.15, 0.9, 0.15, RED); } }
}
export function chedi(K, x, z, y, s) {
  for (let k = 0; k < 3; k++) K.box(x, y + k * 0.8 * s, z, (9 - k * 2) * s, 0.8 * s, (9 - k * 2) * s, WHITE);
  const b0 = y + 2.4 * s; for (let k = 0; k < 7; k++) { const t = k / 7, r = (2.6 - 1.0 * t * t) * s; oct(K, x, b0 + k * 0.7 * s, z, r, 0.72 * s, GOLD); }
  oct(K, x, b0 + 4.9 * s, z, 1.2 * s, 0.6 * s, GOLD2); for (let k = 0; k < 8; k++) oct(K, x, b0 + 5.5 * s + k * 0.55 * s, z, (0.9 - k * 0.1) * s, 0.56 * s, k % 2 ? GOLD : GOLD2);
  K.box(x, b0 + 9.9 * s, z, 0.12 * s, 1.6 * s, 0.12 * s, GOLD2);
}
export function lantern(K, x, z, y) { K.box(x, y, z, 0.15, 3, 0.15, DARK); K.box(x + 0.5, y + 2.8, z, 0.9, 0.12, 0.12, DARK); K.box(x + 0.9, y + 2.0, z, 0.6, 0.8, 0.6, 0xffc070, 'e'); }

export function buildJade(K, L) {
  const [cx, cz] = C, Y = heightAt(cx + O.x, cz + O.z);
  const F = frame(K.b, { cx: cx + O.x, cz: cz + O.z, f: -1 }, Y);   // Front nach Norden (−z, zur Uferpromenade)
  // Stufe 1: Sala am Wasser im Westen, Steg zum Nordufer
  { const F2 = frame(K.b, { cx: -238 + O.x, cz: 392 + O.z, f: -1 }, DECK); for (const [dx, dz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) K.box(-238 + dx, -1, 392 + dz, 0.4, DECK + 1, 0.4, DARK); pavilion(F2, 0, 0, 6, true); }
  walkway(K, -238, 388, -238, 366, DECK);
  walkway(K, -235, 392, -228, 392, DECK);
  if (L >= 2) {
    // Palasthalle: weißer Sockel, zweistufiges Dach mit grün-roten Ziegeln und goldenen Chofa
    F.box(0, Y, 0, 26, 0.9, 16, WHITE); F.box(0, Y, -8.6, 8, 0.45, 1.6, WHITE);
    const F3 = { ...F, Y: Y + 0.9 };
    hall(F3, 0, 0, 18, 10, { lux: true, tiers: 2, h: 4.2, wall: WHITE, roof: RED, porch: 2.4, pitch: 0.95, door: 0, doorW: 2 });
    walkway(K, cx, 380, cx, 368, DECK);
  }
  if (L >= 3) {
    // Hofgalerien und Lotusbecken
    for (const s of [-1, 1]) { const F4 = { ...F, Y: Y + 0.3 }; hall(F4, s * 18, 0, 8, 6, { lux: true, tiers: 1, h: 3, wall: WHITE, roof: GREENT, pitch: 0.9 }); }
    for (const s of [-1, 1]) { F.box(s * 9, Y, 8.5, 6, 2.4, 0.5, WHITE); F.box(s * 9, Y + 2.4, 8.5, 6.4, 0.3, 0.8, RED); }
    const F5 = { ...F, Y }; lotusPond(F5, -8, -10, 6, 3); lotusPond(F5, 8, -10, 6, 3);
    for (const [dx, dz] of [[-14, -9], [14, -9], [-22, 6], [22, 6]]) K.model(cx + dx, cz - dz, hash(dx, dz) * 6, (b) => M.frangipani(b, dx + dz), Y);
  }
  if (L >= 4) {
    // Goldene Chedi im Osten, Seitenpavillons, tropischer Garten am Ufer
    chedi(K, cx + 24, cz, Y, 1.0);
    for (const s of [-1, 1]) { const F6 = { ...F, Y: Y + 0.2 }; pavilion(F6, 24, s * 8, 4, true); }
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, x = cx + Math.cos(a) * 28, z = cz + Math.sin(a) * 12; if (heightAt(x + O.x, z + O.z) < 1) continue; K.model(x, z, a, (b) => (k % 3 ? M.palm(b, 20 + k, k * 13) : M.banana(b, k)), heightAt(x + O.x, z + O.z)); }
  }
  if (L >= 5) {
    // Thronhalle hinter der Palasthalle, Bootshaus mit Barke, Laternen
    const F7 = { ...F, Y: Y + 1.2 }; F.box(0, Y, 11.5, 20, 1.2, 6, WHITE);
    hall(F7, 0, 11.5, 16, 4.6, { lux: true, tiers: 2, h: 3.6, wall: WHITE, roof: GREENT, pitch: 1.0, noDoor: true });
    { const bx = -184, bz = 404; for (const [dx, dz] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) K.box(bx + dx, -1, bz + dz, 0.4, DECK + 3.6, 0.4, DARK); const F8 = frame(K.b, { cx: bx + O.x, cz: bz + O.z, f: 1 }, DECK - 0.1); hall(F8, 0, 0, 8, 6, { open: true, lux: true, h: 2.8, roof: RED, pitch: 0.9, plinth: 0.2 }); }
    for (let z = 370; z < 388; z += 4) { lantern(K, cx - 1.6, z, DECK + 0.25); }
    for (let z = 370; z < 388; z += 4) { lantern(K, -239.6, z, DECK + 0.25); }
  }
}

/** Bewegung: königliche Barke kreuzt ab Stufe 5 langsam durch die Lagune */
export function jadeDynamic(L, mats, group) {
  if (L < 5) return null;
  const b = new VB(); b.at(0, 0, 0, 0, 1);
  b.box(0, -0.2, 0, 2.2, 0.8, 14, GOLD); b.box(0, 0.6, 0, 2.3, 0.15, 13, RED); b.box(0, 0.4, 7.2, 0.8, 2.6, 0.8, GOLD2, 'm', { tilt: 0.4 }); b.box(0, 0.4, -7.2, 0.6, 1.8, 0.6, GOLD2, 'm', { tilt: -0.4 });
  b.box(0, 0.75, -1, 2.0, 1.6, 3.6, RED); for (let k = 0; k < 3; k++) b.box(0, 2.35 + k * 0.4, -1, 2.6 - k * 0.8, 0.4, 4.2 - k * 1.2, k % 2 ? GREENT : GOLD);
  const boat = b.build(mats); group.add(boat);
  const R = [[-252, 382], [-250, 402], [-232, 409], [-182, 409], [-169, 398], [-170, 382]].map(([x, z]) => [x + O.x, z + O.z]), seg = []; let tot = 0;
  for (let i = 0; i < R.length - 1; i++) { const l = Math.hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]); seg.push(l); tot += l; }
  return { group, tick(t) { const ph = (t * 1.6 / tot) % 2, f = ph < 1 ? ph : 2 - ph; let d = f * tot, i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; } const a = R[i], c = R[i + 1], u = Math.min(1, d / seg[i]); boat.position.set(a[0] + (c[0] - a[0]) * u, WATER_Y + 0.15 + Math.sin(t) * 0.05, a[1] + (c[1] - a[1]) * u); boat.rotation.y = Math.atan2(c[0] - a[0], c[1] - a[1]) + (ph < 1 ? 0 : Math.PI); } };
}
