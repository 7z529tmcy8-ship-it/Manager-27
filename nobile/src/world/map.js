// Terra Nobile – Gelände als Höhenfeld (1-m-Kacheln). Pro Welt eine eigene Landschaft.
// Ablauf: Grundform → Terrassen → Hof eben → Straße und Bahn einschneiden → auf 0,25 m runden (Voxel-Stufen).
import { PLOTS, YARD, WORLDS } from '../sim/data.js';

export const HALF = 160, N = HALF * 2;
export const T = { TERR: 0, MACCHIA: 1, ROCK: 2, BEACH: 3, SEA: 4, PAVE: 5, ROAD: 6, RAIL: 7, YARD: 8, VINE: 9, GROVE: 10, WOOD: 11, LEMON: 12, LAVENDER: 13, GARRIGUE: 14, RED: 15, OLIVE: 16 };

// ---------- Rauschen ----------
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export const rnd = hash;
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
export const fbm = (x, z, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += vnoise(x * f, z * f) * a; a *= 0.5; f *= 2.03; } return s; };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const inR = (x, z, r, p = 0) => x >= r[0] - p && x <= r[2] + p && z >= r[1] - p && z <= r[3] + p;
const rDist = (x, z, r) => Math.max(r[0] - x, x - r[2], r[1] - z, z - r[3]);

// ---------- Weltbeschreibungen ----------
const RIVIERA = {
  id: 'riviera',
  coast: (x) => 62 + 10 * Math.sin(x / 29) + 6 * Math.sin(x / 11 + 2) - 40 * Math.exp(-(((x + 62) / 30) ** 2)) + 16 * Math.exp(-(((x + 128) / 12) ** 2)),
  base(x, z) {
    const d = this.coast(x) - z;
    if (d < 0) return -1.2 - Math.min(9, -d * 0.22) + fbm(x / 9, z / 9) * 0.6;
    const cove = Math.exp(-(((x + 62) / 42) ** 2)), k = 0.46 + 0.08 * Math.sin(x / 50) - cove * 0.17;
    const ridge = 9 * Math.sin((x + 20) / 38) * ss(8, 70, d) * (1 - cove * 0.7);
    let h = 1.6 + d * k + ridge + fbm(x / 40, z / 40) * 6 * ss(10, 60, d);
    if (d < 6 && cove > 0.5) h = Math.min(h, 0.5 + d * 0.25);                      // Kiesstrand in der Bucht
    else if (d < 14) h += (1 - d / 14) * 2.5 * (1 - cove);                          // Steilküste
    const top = 74 + fbm(x / 60, z / 60) * 8; if (h > top) h = top + (h - top) * 0.15;   // Hochfläche mit Eichenwald
    return h;
  },
  village: [-112, -30, -18, 50],
  terraceStep: 2, yardLevels: 3,
  road: [[-44, 22], [-30, 10], [-6, 2], [16, -6], [40, -36], [58, -40], [62, -24], [94, -48], [104, -84], [126, -96], [90, -98], [60, -96]],
  rail: { y: 7.5, z: (x) => 49 + 5 * Math.sin(x / 34) - 26 * Math.exp(-(((x + 62) / 34) ** 2)) },
  type(x, z, h, d) {
    if (d < 0) return T.SEA;
    if (d < 5 && h < 1.2) return T.BEACH;
    const cove = Math.abs(x + 62) < 44;
    if (d < (cove ? 3 : 13)) return T.ROCK;
    if (h > 70) return T.WOOD;
    return null;
  },
};
const LAVANDES = {
  id: 'lavandes',
  coast: (x) => 96 + 8 * Math.sin(x / 23) + 7 * Math.sin(x / 9 + 1) - 22 * Math.exp(-(((x - 112) / 22) ** 2)) + 18 * Math.exp(-(((x + 120) / 16) ** 2)),
  base(x, z) {
    const d = this.coast(x) - z;
    if (d < 0) return -1.4 - Math.min(10, -d * 0.3) + fbm(x / 8, z / 8) * 0.8;
    // rote Felsküste, dahinter sanfte Hänge, im Norden das Lavendel-Hochland, westlich ein Hügel mit Dorf
    let h = 1.2 + Math.min(d, 30) * 0.55 + Math.max(0, d - 30) * 0.16 + fbm(x / 45, z / 45) * 4 * ss(20, 60, d);
    h += 6 * Math.exp(-(((d - 7) / 5) ** 2)) * (0.6 + 0.4 * Math.sin(x / 7));     // Klippenkante aus rotem Fels
    const hill = 26 * Math.exp(-(((x + 112) / 34) ** 2 + ((z + 6) / 30) ** 2));      // Dorfhügel
    h += hill;
    const plateau = ss(-40, -90, z); h = h * (1 - plateau) + (h * 0.4 + 30 + fbm(x / 70, z / 70) * 3) * plateau;
    if (d < 5 && Math.abs(x - 112) < 26) h = Math.min(h, 0.5 + d * 0.2);          // Sandbucht am Hafen
    return h;
  },
  village: [-150, -40, -78, 30],
  terraceStep: 1.25, yardLevels: 2,
  road: [[118, 88], [100, 70], [70, 60], [30, 58], [8, 20], [4, -20], [-10, -44], [-60, -40], [-96, -16], [-110, -6]],
  rail: null,
  type(x, z, h, d) {
    if (d < 0) return T.SEA;
    if (d < 5 && h < 1.2) return T.BEACH;
    if (d < 15) return T.RED;
    if (z < -86) return T.LAVENDER;
    return null;
  },
};
export const WDEF = { riviera: RIVIERA, lavandes: LAVANDES };

// ---------- Höhenfeld berechnen ----------
export const MAP = { W: null, H: null, K: null, id: '', terrace: null };
const idx = (i, j) => j * N + i;
export const ti = (x) => Math.floor(x + HALF), tj = (z) => Math.floor(z + HALF);
const wx = (i) => i - HALF + 0.5, wz = (j) => j - HALF + 0.5;

function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L));
  return { d: Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t), t };
}

export function buildMap(worldId) {
  const W = WDEF[worldId], H = new Float32Array(N * N), K = new Uint8Array(N * N), F = new Uint8Array(N * N);
  MAP.W = W; MAP.H = H; MAP.K = K; MAP.F = F; MAP.id = worldId;
  const plots = PLOTS[worldId], yard = YARD[worldId], step = W.terraceStep;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = wx(i), z = wz(j), d = W.coast(x) - z;
    let h = W.base(x, z), k = W.type(x, z, h, d);
    if (k == null) {
      const inPlot = plots.find((p) => inR(x, z, p.r)), vil = inR(x, z, W.village);
      if (inPlot) k = inPlot.kind === 'v' ? T.VINE : T.GROVE;
      else if (vil) k = T.PAVE;
      else {
        const n = fbm(x / 34 + 7, z / 34 - 3);
        if (worldId === 'riviera') k = n > 0.18 ? T.MACCHIA : n < -0.28 ? T.LEMON : n < -0.05 ? T.OLIVE : T.TERR;
        else k = n > 0.22 ? T.GARRIGUE : n < -0.25 ? T.OLIVE : T.TERR;
      }
    }
    // Terrassen: auf allen bebauten Hängen, nicht im wilden Gebüsch und nicht am Meer
    const terr = k === T.VINE || k === T.TERR || k === T.LEMON || k === T.OLIVE || k === T.PAVE || k === T.GROVE || k === T.LAVENDER;
    if (terr && h > 2) {
      const st = k === T.PAVE ? (worldId === 'riviera' ? 3 : 2) : k === T.GROVE || k === T.LAVENDER ? step * 1.6 : step;
      h = Math.max(1, Math.floor(h / st) * st + 0.3);
    }
    H[idx(i, j)] = h; K[idx(i, j)] = k;
  }
  // Hof: drei ebene Stufen (oben Haus, Mitte Keller, unten Werkstätten)
  if (yard) {
    const cz = (yard[1] + yard[3]) / 2, cx = (yard[0] + yard[2]) / 2, h0 = W.base(cx, cz), span = yard[3] - yard[1], NL = W.yardLevels, dh = NL === 3 ? 3 : 1.5;
    const lv = [...Array(NL)].map((_, l) => Math.round(W.base(cx, yard[1] + span * (l + 0.5) / NL) * 2) / 2);
    MAP.yardH = (z) => lv[Math.max(0, Math.min(NL - 1, Math.floor((z - yard[1]) / span * NL)))];
    void h0; void dh;
    for (let j = tj(yard[1]) - 1; j <= tj(yard[3]) + 1; j++) for (let i = ti(yard[0]) - 1; i <= ti(yard[2]) + 1; i++) {
      const x = wx(i), z = wz(j);
      H[idx(i, j)] = MAP.yardH(Math.max(yard[1], Math.min(yard[3] - 0.01, z))); K[idx(i, j)] = T.YARD;
      if (!inR(x, z, yard)) K[idx(i, j)] = T.TERR;
    }
  }
  // Straße: folgt einer geglätteten Höhenlinie zwischen den Punkten
  MAP.roadPts = [];
  if (W.road) {
    const pts = W.road.map(([x, z]) => [x, z, Math.max(1.2, H[idx(ti(x), tj(z))])]);
    MAP.roadPts = pts;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = wx(i), z = wz(j);
      if (K[idx(i, j)] === T.SEA) continue;
      for (let s = 0; s < pts.length - 1; s++) {
        const r = segDist(x, z, pts[s], pts[s + 1]); if (r.d > 2.6) continue;
        const y = pts[s][2] + (pts[s + 1][2] - pts[s][2]) * r.t;
        if (K[idx(i, j)] === T.YARD) break;
        H[idx(i, j)] = Math.round(y * 4) / 4; K[idx(i, j)] = r.d < 2.1 ? T.ROAD : T.TERR; F[idx(i, j)] = 1; break;
      }
    }
  }
  // Küstenbahn: auf fester Höhe, Einschnitt, Damm, Viadukt (zu tief) oder Tunnel (zu hoch)
  MAP.rail = [];
  if (W.rail) {
    for (let i = 0; i < N; i++) {
      const x = wx(i), zc = W.rail.z(x), y = W.rail.y, hc = H[idx(i, tj(zc - 4))], hb = H[idx(i, tj(zc + 3))];
      const kind = hc - y > 9 ? 'tunnel' : hb < y - 4.5 || W.coast(x) - zc < 2 ? 'viadukt' : 'boden';
      MAP.rail.push({ x, z: zc, kind });
      if (kind === 'tunnel') continue;
      for (let dz = -2; dz <= 2; dz++) {
        const j = tj(zc + dz), k = idx(i, j); if (j < 0 || j >= N) continue;
        if (kind === 'viadukt') { if (H[k] > y - 1) { H[k] = y - 1; } continue; }
        H[k] = y; K[k] = T.RAIL; F[k] = 1;
      }
      // Böschung darüber und darunter angleichen
      for (let dz = 3; dz <= 5; dz++) { const k = idx(i, tj(zc - dz)); if (H[k] < y) H[k] = y + 0.5; }
    }
  }
  for (let k = 0; k < N * N; k++) H[k] = Math.round(H[k] * 4) / 4;
  return MAP;
}

export function heightAt(x, z) {
  const i = ti(x), j = tj(z); if (i < 0 || j < 0 || i >= N || j >= N) return -6;
  return MAP.H[idx(i, j)];
}
export function kindAt(x, z) { const i = ti(x), j = tj(z); if (i < 0 || j < 0 || i >= N || j >= N) return T.SEA; return MAP.K[idx(i, j)]; }
export const coastZ = (x) => MAP.W.coast(x);
export { inR, rDist, ss };
export const worldIdOf = (w) => WORLDS[w].id;
