// Winterresort (Terra Grande, Großprojekt 5): Bergdorf mit Chalets um einen Dorfplatz, Kapelle, Grandhotel,
// Pisten vom Gipfel ins Dorf, Schlepplift, Kabinenseilbahn mit Stützen, Sessellift, Gipfelrestaurant, Eisbahn.
// Bergarchitektur: Bruchsteinsockel, weißer Putz, dunkles Holz, Holzbalkone, weit auskragende verschneite Dächer.
import { VB } from './voxel.js';
import * as M from './models.js';
import { heightAt } from './map.js';
import { TERRA_OFF } from './terra.js';
import { hash, strip, track, oct } from './gp_kit.js';

const O = TERRA_OFF;
const SNOW = 0xf6f8fa, WOOD = 0x5e3e26, WOOD2 = 0x7a5232, PLASTER = 0xf0ebe2, STONE = 0x8a8478, GLASS = 0x2a3440, STEEL = 0x6a7078, PISTE = 0xe6eef6, SHUT = [0x2f5a44, 0x8a2a22, 0x2a4a6a];
const PLAZA = [276, -436];
export const CABLE = { a: [318, -452], b: [396, -490] };
const T_BAR = [[300, -462], [338, -486]], CHAIR = [[332, -420], [372, -462]];

/** Chalet: Front nach lokal +z, Giebel zur Front, Balkone über die ganze Breite */
function chalet(K, x, z, rot, w, d, floors, seed) {
  const y = K.ground(x, z), sh = SHUT[Math.floor(hash(seed) * 3)];
  K.local(x, y, z, rot, (b) => {
    b.box(0, -0.6, 0, w + 0.4, 1.4, d + 0.4, STONE);
    b.box(0, 0.8, 0, w, 3, d, PLASTER);
    for (let f = 1; f < floors; f++) b.box(0, 0.8 + 3 + (f - 1) * 2.8, 0, w, 2.8, d, WOOD2);
    const H = 0.8 + 3 + (floors - 1) * 2.8;
    // Fenster mit Läden
    for (let f = 0; f < floors; f++) for (let k = -1; k <= 1; k++) { if (f === 0 && k === 0) continue; const yy = 0.8 + (f ? 3 + (f - 1) * 2.8 : 0) + 1.0, xx = k * w / 3.2; b.box(xx, yy, d / 2 + 0.05, 1.0, 1.2, 0.06, GLASS, 'g'); b.box(xx - 0.75, yy, d / 2 + 0.08, 0.45, 1.2, 0.06, sh); b.box(xx + 0.75, yy, d / 2 + 0.08, 0.45, 1.2, 0.06, sh); }
    b.box(0, 0.8, d / 2 + 0.05, 1.2, 2.3, 0.08, WOOD);
    // Holzbalkone
    for (let f = 1; f < floors; f++) { const yy = 0.8 + 3 + (f - 1) * 2.8; b.box(0, yy, d / 2 + 0.7, w + 0.6, 0.2, 1.4, WOOD); b.box(0, yy + 0.2, d / 2 + 1.35, w + 0.6, 1.0, 0.12, WOOD); for (let xx = -w / 2; xx <= w / 2; xx += 0.5) b.box(xx, yy + 0.2, d / 2 + 1.35, 0.1, 1.0, 0.14, WOOD2); }
    // Satteldach mit Schnee, First senkrecht zur Front, Dachüberstand
    const n = 6, rh = w * 0.42;
    for (let k = 0; k < n; k++) { const ww = (w + 1.6) * (1 - k / n), yy = H + k * rh / n; b.box(0, yy, 0, ww, rh / n + 0.02, d + 2.0, k === 0 ? WOOD : SNOW); }
    b.box(0, H - 0.25, d / 2 + 1.0, w + 1.7, 0.3, 0.12, WOOD);
    b.box(w / 4, H + rh * 0.3, -d / 5, 0.9, rh * 0.9, 0.9, STONE); b.box(w / 4, H + rh * 1.2, -d / 5, 1.1, 0.25, 1.1, SNOW);
  });
}
function spruce(K, x, z, s = 1) { K.model(x, z, hash(x, z) * 6, (b) => M.spruce(b, Math.floor(24 * s + hash(z, x) * 10), Math.floor(hash(x) * 99), true)); }
/** Seilbahnstation (Front zur Bahn) */
function station(K, x, z, rot, big) {
  const y = K.ground(x, z);
  K.local(x, y, z, rot, (b) => {
    b.box(0, -1, 0, 12, 1.4, 14, STONE);
    b.box(0, 0.4, 0, 11, 5, 12, big ? WOOD2 : PLASTER); b.box(0, 0.8, 6.02, 8, 3, 0.1, GLASS, 'g');
    for (let k = 0; k < 4; k++) b.box(0, 5.4 + k * 0.6, 0, 13 - k * 3, 0.6, 15, k ? SNOW : WOOD);
    b.box(0, 3.5, 8.6, 8, 2.4, 5.2, STEEL); b.box(0, 5.9, 8.6, 6.6, 0.3, 6.6, 0x4a5058);   // Seilrad-Gehäuse
  });
  return y + 6;
}
/** Seilbahn-Trasse: Stationen und Stützen; Linie für Gondeln */
export function cableLine(K) {
  const [ax, az] = CABLE.a, [bx, bz] = CABLE.b, ya = heightAt(ax + O.x, az + O.z) + 6, yb = heightAt(bx + O.x, bz + O.z) + 6, pts = [[ax, ya, az]];
  for (const t of [0.3, 0.6, 0.85]) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = Math.max(ya + (yb - ya) * t, heightAt(x + O.x, z + O.z) + 12); pts.push([x, y, z]); }
  pts.push([bx, yb, bz]); return pts;
}
export function buildWinter(K, L) {
  // Dorfplatz (gepflastert) mit Brunnen, Wege zu Hütte und Stationen
  { const [x, z] = PLAZA; strip(K, x - 14, z - 10, x + 14, z + 10, 0xb8b0a0); const y = K.ground(x, z); oct(K, x, y, z, 2.4, 0.8, STONE); K.box(x, y + 0.8, z, 0.6, 1.6, 0.6, STONE); K.box(x, y + 2.4, z, 1.0, 0.3, 1.0, SNOW); }
  track(K, [[276, -426], [276, -405]], 5, 0xb8b0a0);
  // Stufe 1: Berghütte, Schlepplift, erste Piste
  chalet(K, 296, -456, Math.PI, 10, 8, 2, 1);
  { const [[ax, az], [bx, bz]] = T_BAR, n = 5; for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, y = K.ground(x, z); K.box(x, y, z, 0.4, 6, 0.4, STEEL); K.box(x, y + 6, z, 2.4, 0.3, 0.3, STEEL, 'm', { yaw: Math.atan2(bx - ax, bz - az) }); } }
  track(K, [[388, -492], [356, -482], [330, -474], [304, -468]], 14, PISTE);
  for (let k = 0; k < 8; k++) { const t = k / 7, x = 388 + (304 - 388) * t, z = -492 + (-468 + 492) * t; for (const s of [-1, 1]) { const px = x + s * 0.3 * 24, pz = z + s * 7.5; K.box(px, K.ground(px, pz), pz, 0.15, 1.6, 0.15, k % 2 ? 0xc0392b : 0x2f5fa8); } }
  for (const [x, z] of [[286, -470], [312, -476], [292, -448], [262, -462], [320, -462]]) spruce(K, x, z);
  if (L >= 2) {
    // Chaletdorf um den Platz, Kapelle
    const ring = [[258, -448, 0], [270, -452, 0], [284, -452, 0], [256, -424, Math.PI], [270, -420, Math.PI], [284, -420, Math.PI], [296, -428, -Math.PI / 2], [296, -442, -Math.PI / 2]];
    for (const [i, [x, z, r]] of ring.entries()) chalet(K, x, z, r, 8 + (i % 3), 8, 2 + (i % 2), i + 3);
    { const x = 246, z = -436, y = K.ground(x, z); K.local(x, y, z, Math.PI / 2, (b) => { b.box(0, -0.5, 0, 9, 1, 15, STONE); b.box(0, 0.5, 0, 8, 6, 14, PLASTER); for (let k = 0; k < 6; k++) b.box(0, 6.5 + k * 0.75, 0, 9.4 * (1 - k / 6), 0.77, 15.4, k ? SNOW : WOOD); b.box(0, 0.5, 7.05, 1.6, 3, 0.1, WOOD); b.box(0, 4.2, 7.05, 1.4, 1.4, 0.1, 0x6a8ad8, 'g'); b.box(0, 0.5, -8, 3.4, 12, 3.4, PLASTER); for (let k = 0; k < 5; k++) b.box(0, 12.5 + k * 1.1, -8, 3.8 * (1 - k / 5) + 0.2, 1.12, 3.8 * (1 - k / 5) + 0.2, k ? WOOD : SNOW); b.box(0, 10, -6.25, 1.0, 1.4, 0.1, 0x1a1a1a); b.box(0, 18, -8, 0.15, 1.4, 0.15, 0xd8b04a); }); }
    for (const [x, z] of [[240, -452], [240, -420], [306, -412], [262, -410]]) spruce(K, x, z, 1.1);
  }
  if (L >= 3) {
    // Kabinenseilbahn: Tal- und Bergstation, drei Stützen, Tragseile
    const rot = Math.atan2(CABLE.b[0] - CABLE.a[0], CABLE.b[1] - CABLE.a[1]);
    station(K, CABLE.a[0] - Math.sin(rot) * 6, CABLE.a[1] - Math.cos(rot) * 6, rot, false);
    station(K, CABLE.b[0] + Math.sin(rot) * 6, CABLE.b[1] + Math.cos(rot) * 6, rot + Math.PI, true);
    const P = cableLine(K);
    for (let i = 1; i < P.length - 1; i++) { const [x, y, z] = P[i], g = K.ground(x, z); for (const s of [-1, 1]) K.box(x + Math.cos(rot) * s * 1.6, g, z - Math.sin(rot) * s * 1.6, 0.7, y - g + 0.6, 0.7, STEEL); K.box(x, y + 0.6, z, 6, 0.6, 1.0, STEEL, 'm', { yaw: rot + Math.PI / 2 }); for (let h = g + 4; h < y - 1; h += 4) K.box(x, h, z, 3.6, 0.3, 0.3, STEEL, 'm', { yaw: rot + Math.PI / 2 }); }
    for (let i = 0; i < P.length - 1; i++) { const [ax, ay, az] = P[i], [bx, by, bz] = P[i + 1], len = Math.hypot(bx - ax, by - ay, bz - az), yaw = Math.atan2(bx - ax, bz - az), tilt = -Math.atan2(by - ay, Math.hypot(bx - ax, bz - az)); for (const s of [-1.5, 1.5]) K.box(ax + Math.cos(yaw) * s, ay + 0.6, az - Math.sin(yaw) * s, 0.08, 0.08, len, 0x2a2a2a, 'm', { yaw, tilt: 0 }); for (const s of [-1.5, 1.5]) { const n = Math.ceil(len / 3); for (let k = 0; k < n; k++) { const u = (k + 0.5) / n; K.box(ax + (bx - ax) * u + Math.cos(yaw) * s, ay + (by - ay) * u + 0.6, az + (bz - az) * u - Math.sin(yaw) * s, 0.1, 0.1, len / n + 0.1, 0x2a2a2a, 'm', { yaw, tilt }); } } }
  }
  if (L >= 4) {
    // Grandhotel am Westrand des Dorfs
    const x = 250, z = -464, y = K.ground(x, z);
    K.local(x, y, z, 0, (b) => {
      b.box(0, -1, 0, 32, 2, 15, STONE); b.box(0, 1, 0, 30, 4, 13, PLASTER);
      for (let f = 0; f < 3; f++) { b.box(0, 5 + f * 3.2, 0, 30, 3.2, 13, WOOD2); b.box(0, 5 + f * 3.2, 7.2, 30.6, 0.2, 1.6, WOOD); b.box(0, 5.2 + f * 3.2, 7.95, 30.6, 1.0, 0.12, WOOD); for (let xx = -13; xx <= 13; xx += 3.25) { b.box(xx, 6 + f * 3.2, 6.52, 1.4, 1.6, 0.06, GLASS, 'g'); } }
      for (let xx = -13; xx <= 13; xx += 3.25) b.box(xx, 1.8, 6.52, 2.2, 2.4, 0.06, GLASS, 'g');
      const H = 14.6; for (let k = 0; k < 7; k++) b.box(0, H + k * 0.9, 0, 32, 0.92, 15.6 * (1 - k / 7) + 0.2, k ? SNOW : WOOD);
      for (const xx of [-9, 0, 9]) { b.box(xx, H, 7, 5, 3, 2.6, WOOD2); for (let k = 0; k < 3; k++) b.box(xx, H + 3 + k * 0.6, 7, 5.8 * (1 - k / 3) + 0.2, 0.6, 3.4, k ? SNOW : WOOD); b.box(xx, H + 0.8, 8.32, 2.4, 1.6, 0.06, GLASS, 'g'); }
      b.box(0, 1, 10, 24, 0.4, 5, WOOD); for (let k = 0; k < 5; k++) { b.box(-10 + k * 5, 1.4, 10.5, 1.2, 0.75, 1.2, WOOD); b.box(-10 + k * 5, 1.4, 10.5, 0.08, 2.2, 0.08, 0xd8d8d8); b.box(-10 + k * 5, 3.6, 10.5, 2.4, 0.12, 2.4, [0xc0392b, 0x2f5a44][k % 2]); }
      for (const xx of [-12, 12]) { b.box(xx, H - 1, -3, 1.4, 6, 1.4, STONE); b.box(xx, H + 5, -3, 1.7, 0.3, 1.7, SNOW); }
    });
  }
  if (L >= 5) {
    // Gipfelrestaurant mit Sonnenterrasse
    { const x = 402, z = -478, y = K.ground(x, z); K.local(x, y, z, Math.PI, (b) => { b.box(0, -2, 0, 18, 2.6, 12, STONE); b.box(0, 0.6, 0, 16, 4, 10, WOOD2); b.box(0, 1.2, 5.02, 14, 2.6, 0.1, GLASS, 'g'); for (let k = 0; k < 5; k++) b.box(0, 4.6 + k * 0.7, 0, 18, 0.72, 12 * (1 - k / 5) + 0.3, k ? SNOW : WOOD); b.box(0, 0.6, 8.5, 18, 0.3, 6, WOOD); b.box(0, 0.9, 11.4, 18, 1.0, 0.12, WOOD); for (let k = 0; k < 4; k++) b.box(-6 + k * 4, 0.9, 8.5, 1.2, 0.75, 1.2, WOOD); }); }
    // Sessellift (Stützen und Seil, Sessel bewegen sich)
    { const [[ax, az], [bx, bz]] = CHAIR, n = 6; for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, y = K.ground(x, z); K.box(x, y, z, 0.6, 9, 0.6, STEEL); K.box(x, y + 9, z, 4, 0.4, 0.4, STEEL, 'm', { yaw: Math.atan2(bx - ax, bz - az) + Math.PI / 2 }); } }
    // Eisbahn auf dem Dorfplatz
    { const [x, z] = PLAZA, y = K.ground(x, z); K.box(x + 8, y + 0.06, z, 10, 0.1, 14, 0xcfe6f2, 'g'); K.box(x + 8, y, z - 7.1, 10.4, 0.7, 0.2, 0xf2f2ee); K.box(x + 8, y, z + 7.1, 10.4, 0.7, 0.2, 0xf2f2ee); K.box(x + 3, y, z, 0.2, 0.7, 14.4, 0xf2f2ee); K.box(x + 13, y, z, 0.2, 0.7, 14.4, 0xf2f2ee); }
    // Pistenbeleuchtung
    for (let k = 0; k < 9; k++) { const t = k / 8, x = 388 + (304 - 388) * t + 9, z = -492 + 24 * t + 7, y = K.ground(x, z); K.box(x, y, z, 0.25, 7, 0.25, STEEL); K.box(x, y + 7, z, 0.8, 0.4, 0.8, 0xfff0c0, 'e'); }
    track(K, [[396, -478], [380, -456], [352, -436], [312, -430]], 12, PISTE);
  }
}

/** Bewegung: Gondeln der Seilbahn (Stufe 3+), Sessel (Stufe 5), Eisläufer (Stufe 5), Schlepplift-Bügel */
export function winterDynamic(L, mats, group) {
  const ticks = [], mk = (draw) => { const b = new VB(); b.at(0, 0, 0, 0, 1); draw(b); const g = b.build(mats); group.add(g); return g; };
  const G = (x, y, z) => [x + O.x, y, z + O.z];
  const loop = (P, n, speed, draw, off = 0) => {
    const seg = []; let tot = 0; for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1], P[i + 1][2] - P[i][2]); seg.push(l); tot += l; }
    const cars = Array.from({ length: n }, (_, k) => ({ g: mk(draw), o: k / n }));
    ticks.push((t) => { for (const C of cars) { const ph = (t * speed / tot + C.o) % 1, up = ph < 0.5, f = up ? ph * 2 : (1 - ph) * 2; let d = f * tot, i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; } const a = P[i], b = P[i + 1], u = Math.min(1, d / seg[i]), side = up ? 1 : -1, yaw = Math.atan2(b[0] - a[0], b[2] - a[2]); C.g.position.set(a[0] + (b[0] - a[0]) * u + Math.cos(yaw) * side * (1.5 + off), a[1] + (b[1] - a[1]) * u + 0.4, a[2] + (b[2] - a[2]) * u - Math.sin(yaw) * side * (1.5 + off)); C.g.rotation.y = yaw; } });
  };
  if (L >= 3) {
    const K = { ground: (x, z) => heightAt(x + O.x, z + O.z) };
    const P = cableLine(K).map(([x, y, z]) => G(x, y, z));
    loop(P, 8, 4, (b) => { b.box(0, -0.6, 0, 0.12, 0.6, 0.12, 0x2a2a2a); b.box(0, -3.0, 0, 2.0, 2.2, 2.0, 0xc0392b); b.box(0, -2.4, 0, 2.05, 1.0, 1.6, GLASS, 'g'); b.box(0, -0.85, 0, 2.2, 0.3, 2.2, 0x8a2a22); });
  }
  if (L >= 5) {
    const [[ax, az], [bx, bz]] = CHAIR, P = [0, 1].map((k) => { const x = k ? bx : ax, z = k ? bz : az; return G(x, heightAt(x + O.x, z + O.z) + 9, z); });
    loop(P, 10, 2.5, (b) => { b.box(0, -2.2, 0, 0.1, 2.2, 0.1, 0x2a2a2a); b.box(0, -2.6, 0, 2.2, 0.2, 0.9, 0x2f5fa8); b.box(0, -2.4, -0.45, 2.2, 0.8, 0.15, 0x2f5fa8); }, 0.5);
    const [px, pz] = PLAZA, skaters = Array.from({ length: 6 }, (_, k) => ({ g: mk((b) => { b.box(0, 0, 0, 0.35, 0.8, 0.3, 0x2a3a5a); b.box(0, 0.8, 0, 0.45, 0.7, 0.32, [0xc0392b, 0x2f5fa8, 0xe8b830, 0x2f7a52, 0xf2f2ee, 0xd86a9a][k]); b.box(0, 1.5, 0, 0.3, 0.3, 0.3, 0xd8a880); b.box(0, 1.8, 0, 0.32, 0.15, 0.32, 0xc0392b); }), k }));
    const y = heightAt(px + O.x, pz + O.z) + 0.1;
    ticks.push((t) => { for (const S of skaters) { const a = t * (0.4 + S.k * 0.05) + S.k; S.g.position.set(px + 8 + Math.cos(a) * 3.2 + O.x, y, pz + Math.sin(a) * 5.4 + O.z); S.g.rotation.y = -a; } });
  }
  if (!ticks.length) return null;
  return { group, tick(t) { for (const f of ticks) f(t); } };
}
