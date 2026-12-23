// Welt 10 Terra Grande: Personenzug auf der Rundstrecke (hält an allen Bahnhöfen) und Verkehr auf den Autobahnen.
import * as THREE from '../../vendor/three.module.min.js';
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
  const local = L.roads.filter((r) => (r.t === 'city' || r.t === 'main' || r.t === 'avenue' || r.t === 'calle') && r.total > 40).map((r) => ({ r, T: track(r.p, false), y: (s) => r.yAt(s) }));
  const avenues = local.filter((H) => H.r.t === 'avenue' || (H.r.t === 'city' && H.r.total > 150));
  const laneOf = (H) => (H.r.t === 'avenue' ? 3.6 : H.r.t === 'city' ? 1.7 : H.r.t === 'calle' ? 1.2 : 1.9);
  for (let i = 0; i < 22 && local.length; i++) {
    const H = local[(i * 7) % local.length], b = new VB();
    if (i % 6 === 5) M.truck(b, COLS[(i + 2) % 8], 0xe8e4da); else if (i % 7 === 3) M.sportsCar(b, COLS[i % 8]); else M.pickup(b, COLS[(i * 3) % 8]);
    const g = b.build(mats); g.name = 'fz:stadt'; root.add(g);
    cars.push({ g, H, s: (i * 53) % H.T.total, dir: i % 2 ? 1 : -1, v: 9 + (i % 4) * 2, lane: laneOf(H) });
  }
  // Stadtbusse auf den Avenidas und langen Straßen, Motorroller überall
  for (let i = 0; i < 4 && avenues.length; i++) {
    const H = avenues[(i * 3) % avenues.length], b = new VB(); b.at(0, 0, 0, 0, 1);
    const col = [0xe8b030, 0x2f8a5a, 0xc0392b, 0x2f6fd8][i];
    b.box(0, 0.45, 0, 2.5, 2.7, 10, col); b.box(0, 3.15, 0, 2.4, 0.25, 9.6, 0xf2f2ee); for (const sx of [-1.26, 1.26]) b.box(sx, 1.5, 0.2, 0.04, 1.1, 8.4, 0x2a3540, 'g'); b.box(0, 1.4, 5.01, 2.2, 1.4, 0.04, 0x2a3540, 'g');
    b.box(0, 0.6, -0.5, 2.52, 0.3, 9, 0xf2f2ee); for (const z of [3.4, -3.4]) for (const sx of [-1.1, 1.1]) b.box(sx, 0, z, 0.3, 0.9, 0.9, 0x1a1a1a); b.box(0, 2.6, 5.02, 1.6, 0.35, 0.04, 0xffe08a, 'e');
    const g = b.build(mats); g.name = 'fz:bus'; root.add(g);
    cars.push({ g, H, s: (i * 97) % H.T.total, dir: i % 2 ? 1 : -1, v: 8, lane: laneOf(H) });
  }
  for (let i = 0; i < 10 && local.length; i++) {
    const H = local[(i * 5 + 2) % local.length], b = new VB(); M.pizzaScooter(b, true);
    const g = b.build(mats); g.name = 'fz:roller'; root.add(g);
    cars.push({ g, H, s: (i * 71) % H.T.total, dir: i % 2 ? -1 : 1, v: 11 + (i % 3) * 2, lane: laneOf(H) - 0.9 });
  }
  // Fußgänger auf den Gehwegen (vier Instanz-Gruppen nach Kleidungsfarbe: vier Zeichenaufrufe)
  const peds = [], PN = 96, groupsP = [];
  { const walkRoads = L.roads.filter((r) => ['city', 'avenue', 'gasse', 'calle'].includes(r.t));
    [0xe8e4da, 0xc0392b, 0x2f6fd8, 0xe8b030].forEach((shirt, gi) => {
      const pb = new VB(); pb.at(0, 0.75, 0); M.personBody(pb, shirt, [0xe8bf96, 0xc89064, 0xa06c48, 0x6e4a32][gi]); pb.at(-0.12, 0.75, 0); M.personLeg(pb, 0x3a3a48); pb.at(0.12, 0.75, 0); M.personLeg(pb, 0x3a3a48);
      const tmpl = pb.build(mats); let mesh0 = null; tmpl.traverse((m) => { if (m.isMesh && !mesh0) mesh0 = m; });
      if (!mesh0 || !walkRoads.length) return;
      const IM = new THREE.InstancedMesh(mesh0.geometry, mesh0.material, PN / 4); IM.name = 'fussgaenger'; IM.castShadow = false; IM.frustumCulled = false; root.add(IM); groupsP.push(IM);
      for (let i = 0; i < PN / 4; i++) { const k = gi * 31 + i * 7, r = walkRoads[k % walkRoads.length]; peds.push({ IM, k: i, r, T: track(r.p, false), s: (k * 37) % Math.max(10, r.total), dir: k % 2 ? 1 : -1, side: k % 3 ? 1 : -1, v: 1.1 + (k % 5) * 0.12, ph: k }); }
    });
  }
  const tm = new THREE.Object3D();
  function place(g, x, y, z, yaw, pitch = 0) { g.position.set(x, y, z); g.rotation.set(0, yaw, 0); g.rotateX(-pitch); }
  return {
    update(dt, cam) {
      dt = Math.min(dt, 0.1);
      const near = !cam || cam.dist < 380; if (near !== this.near) { this.near = near; for (const c of cars) if (c.lane != null) c.g.visible = near; for (const IM of groupsP) IM.visible = near; }   // Stadtverkehr aus großer Höhe ausblenden
      // Zug fährt, bremst vor Bahnhöfen und hält 8 s
      if (train.wait > 0) train.wait -= dt;
      else {
        const next = Math.min(...stops.map((p) => ((p - train.s) % R.total + R.total) % R.total).filter((d) => d > 0.5 && d < R.total - 0.5));   // der Bahnhof, an dem er gerade stand, zählt nicht mehr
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
      for (const p of peds) {
        p.s += p.dir * p.v * dt; if (p.s > p.r.total - 2 || p.s < 2) { p.dir *= -1; p.s = Math.max(2, Math.min(p.r.total - 2, p.s)); }
        const q = p.T.at(p.s), off = p.r.t === 'gasse' ? 1.2 : p.r.t === 'calle' ? p.r.w / 2 - 0.55 : p.r.w / 2 - 0.75, nx = Math.cos(q.yaw), nz = -Math.sin(q.yaw);
        tm.position.set(q.x + nx * off * p.side, p.r.yAt(p.s) + (p.r.t === 'gasse' ? 0.02 : 0.16) + Math.abs(Math.sin(p.s * 3 + p.ph)) * 0.05, q.z + nz * off * p.side); tm.rotation.set(0, q.yaw + (p.dir < 0 ? Math.PI : 0), 0); tm.updateMatrix(); p.IM.setMatrixAt(p.k, tm.matrix);
      }
      for (const IM of groupsP) IM.instanceMatrix.needsUpdate = true;
    },
  };
}
