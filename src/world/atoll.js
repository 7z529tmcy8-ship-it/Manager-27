// Welt 6 Karibik-Atoll: Fähren pendeln zwischen den Inseln, ein Wasserflugzeug landet auf der Lagune.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { waterAt, ATOLL, roadAt, PORT } from './map.js';

const SEA = 0.15;
// Inseln, zwischen denen Routen gesucht werden: Hof, Dorf, Hafenort, Residenz, Club, Technik-Platz, Piste
const ANCHORS = [[-74, -10], [46, -26], [100, 74], [-152, 59], [86, -10], [-119, -78], [-224, -50], [-20, 100],
  ...Array.from({ length: 12 }, (_, i) => [ATOLL.x + Math.cos(i * Math.PI / 6) * (ATOLL.r - 4), ATOLL.z + Math.sin(i * Math.PI / 6) * (ATOLL.r - 4)])];

// Wasser, auf dem nichts steht: Hafen mit Stegen und Mole, Frachthafen-Insel, Brücken
const BLOCK = [[74, 92, 140, 146], [PORT.x0 - 16, PORT.z0 - 16, PORT.x1 + 16, PORT.z1 + 40], [-250, 100, -200, 170]];
function clear(x, z, a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
  for (const o of [0, -7, 7]) { const px = x + nx * o, pz = z + nz * o; if (!waterAt(px, pz) || roadAt(px, pz)) return false; if (BLOCK.some(([x0, z0, x1, z1]) => px > x0 && px < x1 && pz > z0 && pz < z1)) return false; }
  for (const [dx, dz] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) if (roadAt(x + dx, z + dz)) return false;
  return true;
}
/** Längste zusammenhängende Wasserstrecke auf der Linie a→b (in Metern) */
function waterStretch(a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 2);
  let best = null, cur = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, w = clear(x, z, a, b);
    if (w) { if (!cur) cur = { t0: t }; cur.t1 = t; } else if (cur) { if (!best || cur.t1 - cur.t0 > best.t1 - best.t0) best = cur; cur = null; }
  }
  if (cur && (!best || cur.t1 - cur.t0 > best.t1 - best.t0)) best = cur;
  if (!best) return null;
  const len = (best.t1 - best.t0) * L, pad = 12 / L;
  const p = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return { a: p(best.t0 + pad), b: p(best.t1 - pad), len: len - 24 };
}

function ferryModel(b, col) {
  b.box(0, -1, 0, 10, 2.6, 26, 0xf2f2f2); b.box(0, 1.4, 0, 10.2, 0.8, 26.2, col);
  b.box(0, 2.2, 0, 9.4, 0.3, 24, 0x5a5a5a, 'c');
  b.box(0, 2.5, -9, 8, 5, 5, 0xf2f2f2); b.box(0, 4.6, -6.45, 7, 1.6, 0.2, 0x22303f, 'g'); b.box(0, 7.5, -9, 8.4, 0.5, 5.4, col);
  b.box(0, 8, -10, 0.6, 3, 0.6, 0x3a3a3a); b.box(0, 11, -10, 1, 0.6, 1, 0xff3a3a, 'e');
  // Ladung: Kisten und ein kleiner Lieferwagen
  for (let k = 0; k < 4; k++) b.box(-2.5 + (k % 2) * 5, 2.5, 2 + Math.floor(k / 2) * 5, 3.6, 3, 3.6, [0xc8a070, 0x6a8a3a, 0xb89060, 0x3a7a5a][k]);
  b.box(0, 2.5, 10, 7, 3.6, 4, 0xf2f2f2); b.box(0, 4.2, 12, 6, 1.6, 0.2, 0x8fb4c8, 'g');
}
function seaplane(b) {
  b.box(0, 5, 0, 4, 4, 24, 0xf4f4f0); b.box(0, 6.4, 11, 3.4, 2.6, 3, 0xf4f4f0); b.box(0, 7.6, 7.5, 3.6, 1.4, 4, 0x22303f, 'g');
  b.box(0, 9.2, 4, 40, 0.8, 6, 0xf4f4f0); b.box(19.6, 9, 4, 0.8, 0.8, 6.2, 0xff3a3a, 'e'); b.box(-19.6, 9, 4, 0.8, 0.8, 6.2, 0x3cff7a, 'e');
  b.box(0, 5.5, -11, 1, 7, 4, 0xf4f4f0); b.box(0, 11, -11.5, 12, 0.6, 3.6, 0xf4f4f0); b.box(0, 5.5, -11, 1.1, 2, 4.2, 0xe86a3a);
  b.box(0, 6, 12.8, 1.2, 1.2, 0.6, 0x3a3a3a); b.box(0, 6.6, 13.2, 6, 0.3, 0.3, 0x2a2a2a);
  b.box(0, 5, 2, 4.1, 0.6, 24.2, 0xe86a3a);
  for (const x of [-5.5, 5.5]) { b.box(x, 0, 2, 1.8, 1.6, 20, 0xf4f4f0); b.box(x, 1.6, -2, 0.4, 3.6, 0.4, 0x8a8a84, 'c'); b.box(x, 1.6, 6, 0.4, 3.6, 0.4, 0x8a8a84, 'c'); }
}

export function createAtollTraffic(mats, root) {
  const group = new THREE.Group(); root.add(group);
  // Routen finden: alle Inselpaare, längste freie Wasserstrecken zuerst
  const cand = [];
  for (let i = 0; i < ANCHORS.length; i++) for (let j = i + 1; j < ANCHORS.length; j++) {
    const a = ANCHORS[i], b = ANCHORS[j]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 260 || (i >= 8 && j >= 8)) continue;
    const st = waterStretch(a, b); if (st && st.len > 30 && st.len < 220) cand.push(st);
  }
  cand.sort((p, q) => q.len - p.len);
  const routes = [];
  for (const c of cand) if (routes.every((r) => Math.hypot(r.a[0] - c.a[0], r.a[1] - c.a[1]) > 30)) { routes.push(c); if (routes.length >= 4) break; }

  const ferries = [];
  routes.slice(0, 3).forEach((r, k) => {
    const v = new VB(); v.at(0, 0, 0, 0); ferryModel(v, [0x2f6fc0, 0xd84a3a, 0x2f9a9a][k]);
    const g = v.build(mats); g.scale.setScalar(2.2); group.add(g);
    ferries.push({ g, r, t: k * 9, speed: 7 });
  });
  // Wasserflugzeug auf der längsten Strecke
  const pv = new VB(); pv.at(0, 0, 0, 0); seaplane(pv); const plane = routes[0] ? pv.build(mats) : null;
  if (plane) { plane.scale.setScalar(1.8); group.add(plane); }
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false });
  for (const f of ferries) { const w = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 12), wakeMat); w.rotation.x = -Math.PI / 2; w.position.set(0, 0.05, -10); f.g.add(w); f.wake = w; }

  function update(dt, time) {
    for (const f of ferries) {
      // hin, Pause, zurück, Pause
      const T = f.r.len / f.speed, cyc = (T + 6) * 2; f.t = (f.t + dt) % cyc;
      const ph = f.t < T ? f.t / T : f.t < T + 6 ? 1 : f.t < 2 * T + 6 ? 1 - (f.t - T - 6) / T : 0;
      const e = ph * ph * (3 - 2 * ph), dir = f.t < T + 6 ? 1 : -1;
      const x = f.r.a[0] + (f.r.b[0] - f.r.a[0]) * e, z = f.r.a[1] + (f.r.b[1] - f.r.a[1]) * e;
      f.g.position.set(x, SEA + Math.sin(time * 1.3 + x) * 0.06, z);
      f.g.rotation.y = Math.atan2((f.r.b[0] - f.r.a[0]) * dir, (f.r.b[1] - f.r.a[1]) * dir);
      f.g.rotation.z = Math.sin(time * 0.9 + z) * 0.015;
      f.wake.visible = ph > 0.02 && ph < 0.98;
    }
    if (plane) {
      // 60 s: Anflug und Landung, Rollen auf dem Wasser, Start und Abflug
      const r = routes[0], c = (time % 60) / 60, ux = (r.b[0] - r.a[0]) / r.len, uz = (r.b[1] - r.a[1]) / r.len;
      const s = (c - 0.5) * 2;                   // -1 … 1 entlang der Strecke (verlängert in die Luft)
      const along = s * (r.len / 2 + 160), mx = (r.a[0] + r.b[0]) / 2, mz = (r.a[1] + r.b[1]) / 2;
      const onWater = Math.abs(along) < r.len / 2 - 6, h = onWater ? 0 : (Math.abs(along) - (r.len / 2 - 6)) * 0.5;
      plane.position.set(mx + ux * along, SEA + h, mz + uz * along);
      plane.rotation.set(onWater ? 0 : (along < 0 ? 0.08 : -0.12), Math.atan2(ux, uz), 0);
    }
  }
  return { update, routes, ferries, plane };
}
