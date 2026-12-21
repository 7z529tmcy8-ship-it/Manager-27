// Welt 10 Terra Grande: Personenzug auf der Rundstrecke (hält an allen Bahnhöfen) und Verkehr auf den Autobahnen.
import { VB } from './voxel.js';
import * as M from './models.js';
import { terraLines, TERRA_OFF } from './terra.js';

function track(p, closed) {
  const pts = closed ? p : p, cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1];
  const at = (s) => {
    s = closed ? ((s % total) + total) % total : Math.max(0, Math.min(total, s));
    let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, yaw: Math.atan2(bx - ax, bz - az) };
  };
  const nearest = (x, z) => { let best = 0, bd = 1e9; for (let s = 0; s < total; s += 2) { const q = at(s), d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; best = s; } } return best; };
  return { at, total, nearest };
}

function loco(b, col) {
  b.box(0, 3, 0, 11.6, 13, 60, col); b.box(0, 16, 4, 10.8, 1, 50, 0x3a3e44);
  b.box(0, 7, 30.2, 9, 4, 0.4, 0x1d2433, 'g'); b.box(0, 0, 0, 9, 3, 56, 0x2a2a2a);
  for (const sx of [-5.9, 5.9]) { b.box(sx, 8, 0, 0.3, 3, 40, 0x1d2433, 'g'); b.box(sx, 4, 0, 0.3, 1.2, 60, 0xe8e2d0); }
  b.box(0, 17, 0, 6, 0.6, 8, 0x5a5e64); b.box(0, 17.6, 0, 0.4, 4, 0.4, 0x5a5e64);
  b.box(-3.5, 4.5, 30.3, 1.6, 1.2, 0.3, 0xfff0b0, 'e'); b.box(3.5, 4.5, 30.3, 1.6, 1.2, 0.3, 0xfff0b0, 'e');
}
function coach(b, col) {
  b.box(0, 3, 0, 11.6, 12, 70, col); b.box(0, 15, 0, 10.8, 1.2, 68, 0x9aa0a6); b.box(0, 0, 0, 9, 3, 64, 0x2a2a2a);
  for (const sx of [-5.9, 5.9]) { b.box(sx, 8, 0, 0.3, 3.4, 60, 0x1d2433, 'g'); b.box(sx, 4, 0, 0.3, 1.2, 70, 0xe8e2d0); }
}

export function createTerraTraffic(mats, root) {
  const L = terraLines();
  const R = track([...L.rail], true);
  const stops = L.stations.filter((s) => s.kind !== 'gueter').map((s) => R.nearest(s.x, s.z)).sort((a, b) => a - b);
  // Zug: Lok + 4 Wagen
  const parts = [];
  const mk = (draw, len) => { const b = new VB(); draw(b); const g = b.build(mats); g.name = 'zug'; root.add(g); parts.push({ g, len }); };
  mk((b) => loco(b, 0xc0392b), 15.5);
  for (let i = 0; i < 4; i++) mk((b) => coach(b, i % 2 ? 0xe7dfca : 0xd8d2c0), 18);
  const train = { s: stops[0] + 20, v: 0, wait: 0 };
  // Autobahn: Pkw und Lkw in beiden Richtungen
  // Autobahnen: am Kartenrand 260 m ins Hinterland verlängert (dort wenden die Fahrzeuge unsichtbar im Dunst)
  const edge = ([x, z]) => Math.abs(x - TERRA_OFF.x) > 540 || Math.abs(z - TERRA_OFF.z) > 540;
  const ext = (a, b) => { const dx = a[0] - b[0], dz = a[1] - b[1], l = Math.hypot(dx, dz); return [a[0] + dx / l * 260, a[1] + dz / l * 260]; };
  const hw = L.roads.filter((r) => r.t === 'hw').map((r) => {
    const pre = edge(r.p[0]) ? [ext(r.p[0], r.p[1])] : [], post = edge(r.p.at(-1)) ? [ext(r.p.at(-1), r.p.at(-2))] : [];
    const T = track([...pre, ...r.p, ...post], false), s0 = pre.length ? 260 : 0;
    return { r, T, y: (s) => (s < s0 || s > s0 + r.total ? 1.45 : r.yAt(s - s0)) };
  });
  const cars = [];
  const COLS = [0xc0392b, 0xe8e4da, 0x2f5fa8, 0x1a1a1a, 0xd8a040, 0x3a7a5a, 0x8a8e92, 0xe3bd63];
  for (let i = 0; i < 16; i++) {
    const H = hw[i % hw.length], b = new VB();
    if (i % 4 === 3) M.truck(b, COLS[(i + 3) % 8], 0xe8e4da); else if (i % 5 === 1) M.sportsCar(b, COLS[i % 8]); else M.pickup(b, COLS[i % 8]);
    const g = b.build(mats); g.name = 'fz:autobahn'; root.add(g);
    cars.push({ g, H, s: (i * 137) % H.T.total, dir: i % 2 ? 1 : -1, v: i % 4 === 3 ? 18 : 24 + (i % 3) * 3 });
  }
  // Stadt- und Landstraßen: Autos, Lieferwagen und Busse fahren hin und zurück (dieselben Höhenprofile wie die Fahrbahn)
  const local = L.roads.filter((r) => (r.t === 'city' || r.t === 'main') && r.total > 40).map((r) => ({ r, T: track(r.p, false), y: (s) => r.yAt(s) }));
  for (let i = 0; i < 26 && local.length; i++) {
    const H = local[(i * 7) % local.length], b = new VB();
    if (i % 6 === 5) M.truck(b, COLS[(i + 2) % 8], 0xe8e4da); else if (i % 7 === 3) M.sportsCar(b, COLS[i % 8]); else M.pickup(b, COLS[(i * 3) % 8]);
    const g = b.build(mats); g.name = 'fz:stadt'; root.add(g);
    cars.push({ g, H, s: (i * 53) % H.T.total, dir: i % 2 ? 1 : -1, v: 9 + (i % 4) * 2, lane: H.r.t === 'city' ? 1.7 : 1.9 });
  }
  function place(g, x, y, z, yaw, pitch = 0) { g.position.set(x, y, z); g.rotation.set(0, yaw, 0); g.rotateX(-pitch); }
  return {
    update(dt) {
      dt = Math.min(dt, 0.1);
      // Zug fährt, bremst vor Bahnhöfen und hält 8 s
      if (train.wait > 0) train.wait -= dt;
      else {
        const next = stops.map((p) => ((p - train.s) % R.total + R.total) % R.total).sort((a, b) => a - b)[0];
        const target = next < 90 ? Math.max(3, next * 0.28) : 26;
        train.v += Math.max(-6 * dt, Math.min(3 * dt, target - train.v));
        const step = train.v * dt;
        if (next < 1.5 || next < step) { train.s += next; train.v = 0; train.wait = 8; } else train.s += step;
      }
      let off = 0;
      for (const p of parts) {
        const sa = train.s - off, sb = sa - p.len, a = R.at(sa), b2 = R.at(sb), x = (a.x + b2.x) / 2, z = (a.z + b2.z) / 2;
        const ya = L.railY(((sa % R.total) + R.total) % R.total), yb = L.railY(((sb % R.total) + R.total) % R.total);
        place(p.g, x, (ya + yb) / 2 + 0.32, z, Math.atan2(a.x - b2.x, a.z - b2.z), Math.atan2(ya - yb, p.len));
        off += p.len + 0.8;
      }
      for (const c of cars) {
        c.s += c.dir * c.v * dt;
        if (c.s > c.H.T.total || c.s < 0) { c.dir *= -1; c.s = Math.max(0, Math.min(c.H.T.total, c.s)); }
        const q = c.H.T.at(c.s), yaw = q.yaw + (c.dir < 0 ? Math.PI : 0), lane = c.lane ?? 2.6;
        const nx = Math.cos(yaw), nz = -Math.sin(yaw);   // rechte Spur
        const y0 = c.H.y(c.s), y1 = c.H.y(c.s + c.dir * 2);
        place(c.g, q.x - nx * lane, y0 + 0.04, q.z - nz * lane, yaw, Math.atan2(y1 - y0, 2));
      }
    },
  };
}
