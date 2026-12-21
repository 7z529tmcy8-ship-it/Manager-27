// Welt 10 „Terra Grande“ – Gelände, Wasser und Bodenfarben aus dem Masterplan (terraplan.js).
// Spielkoordinaten = Plankoordinaten + TERRA_OFF (so bleibt die Farm an ihrer gewohnten Stelle).
// Höhen werden je 2-m-Kachel einmal berechnet und zwischengespeichert.
import { REGIONS, RIVERS, LAKES, ISLANDS, LAKE_ISLANDS, COAST, SITES, ROADS_T, RAIL_LOOP, LANDMARKS, STATIONS, FARM10, GP_FLATS } from './terraplan.js';

export const TERRA_OFF = { x: 52, z: 200 };
export const SEA_Y = 0.15;
const OX = TERRA_OFF.x, OZ = TERRA_OFF.z, HALF = 560;
/** Straßenbreite je Typ (m) */
export const T_ROADW = { hw: 12, main: 7, side: 4.5, city: 9, avenue: 15, gasse: 5, calle: 7 };
export const RAIL_W = 5;

// ---------- Rauschen (eigene Kopie, damit es keine Kreis-Abhängigkeit mit map.js gibt) ----------
function hash(i, j) { let h = (i * 374761393 + j * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const sm = (t) => t * t * (3 - 2 * t);
function noise(x, z) { const i = Math.floor(x), j = Math.floor(z), fx = sm(x - i), fz = sm(z - j); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return (a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz) * 2 - 1; }
function fbm(x, z, o = 3) { let s = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { s += a * noise(x * f + k * 17.3, z * f - k * 9.1); f *= 2; a *= 0.5; } return s; }
const rnd = (x, z) => hash(Math.floor(x * 7.31) + 911, Math.floor(z * 3.17) - 377);
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return sm(t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- Geometrie ----------
function pip(poly, x, z) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; }
function segD(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, u = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return [Math.hypot(x - ax - dx * u, z - az - dz * u), u]; }
/** Abstand zu einem Linienzug + Lage darauf (0..1 der Gesamtlänge) und nächster Punkt */
function lineInfo(L, x, z) {
  let best = 1e9, at = 0, acc = 0, px = 0, pz = 0;
  for (let i = 0; i < L.p.length - 1; i++) {
    const [ax, az] = L.p[i], [bx, bz] = L.p[i + 1], len = L.len[i], [d, u] = segD(x, z, ax, az, bx, bz);
    if (d < best) { best = d; at = (acc + u * len) / L.total; px = ax + (bx - ax) * u; pz = az + (bz - az) * u; }
    acc += len;
  }
  return { d: best, t: at, px, pz };
}
const prep = (p, extra = {}) => { const len = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])); const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]); return { p, len, total: len.reduce((a, b) => a + b, 0), bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], ...extra }; };
function polyDist(P, x, z) {   // vorzeichenbehaftet: innen negativ
  if (x < P.bb[0] - 80 || x > P.bb[2] + 80 || z < P.bb[1] - 80 || z > P.bb[3] + 80) return 99;
  let d = 1e9; const p = P.poly; for (let i = 0, j = p.length - 1; i < p.length; j = i++) d = Math.min(d, segD(x, z, p[j][0], p[j][1], p[i][0], p[i][1])[0]);
  return pip(p, x, z) ? -d : d;
}
const prepPoly = (o) => { const xs = o.poly.map((q) => q[0]), zs = o.poly.map((q) => q[1]); return { ...o, bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }; };

// ---------- Vorbereitete Daten (lazy, damit Modul-Kreise kein Problem sind) ----------
let D = null;
function data() {
  if (D) return D;
  const riv = RIVERS.map((r) => prep(r.p, { id: r.id, w: r.w, y0: { bergfluss: 9, amazonas: 3.5, delta1: 0.15, delta2: 0.15 }[r.id] ?? 0.15 }));
  const roads = ROADS_T.map((r) => prep(r.p, { t: r.t, name: r.name, w: T_ROADW[r.t] }));
  const rail = prep(RAIL_LOOP);
  const flat = [];
  for (const k of ['flughafen', 'solar', 'freizeitpark', 'industrie', 'winterdorf', 'baumhaus', 'tempel', 'jade']) flat.push({ k, r: SITES[k].r });
  for (const f of GP_FLATS) flat.push({ ...f });
  D = { riv, roads, rail, flat, regions: REGIONS.map(prepPoly), islands: ISLANDS.map(prepPoly), lakes: LAKES.map(prepPoly), lakeIsl: LAKE_ISLANDS.map(prepPoly), cache: new Float32Array(560 * 560).fill(NaN), wcache: new Int8Array(560 * 560).fill(-1) };
  // Höhe der eingeebneten Flächen: natürliche Höhe in der Mitte
  for (const f of flat) { if (f.y != null) continue; const [x0, z0, x1, z1] = f.r; f.y = Math.max(1.5, Math.round(Math.min(...[[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]].map(([a, b]) => natural(x0 + (x1 - x0) * a, z0 + (z1 - z0) * b))) * 2) / 2); }
  // Höhenprofile: Bahn zuerst (max. 3 % Steigung), dann Straßen mit Brückenrampen über die Gleise und Bahnübergängen
  profile(rail, (x, z) => Math.max(1.2, lineY(x, z)), 14, 0.06, false);
  for (let i = 0; i < rail.prof.length; i++) { const q = pointAt(rail, i * STEP); const w = waterPRaw(q.x, q.z); if (w) rail.prof[i] = Math.max(rail.prof[i], waterYP(q.x, q.z) + 2.5); }
  raiseOnly(rail.prof, 0.06);
  D.ramps = []; D.levelX = [];
  for (const r of D.roads) {
    const cross = [];
    for (let i = 0, acc = 0; i < r.p.length - 1; acc += r.len[i], i++) for (let k = 0, acc2 = 0; k < rail.p.length - 1; acc2 += rail.len[k], k++) {
      const x = segX(r.p[i], r.p[i + 1], rail.p[k], rail.p[k + 1]); if (!x) continue;
      const sr = acc + Math.hypot(x[0] - r.p[i][0], x[1] - r.p[i][1]), sk = acc2 + Math.hypot(x[0] - rail.p[k][0], x[1] - rail.p[k][1]), ry = profY(rail, sk);
      if (r.t === 'hw') { const c = { road: r, x: x[0], z: x[1], s: sr, rail: ry, y: ry + 7.2, L: 150, bridge: true }; cross.push(c); D.ramps.push(c); }
      else { const c = { road: r, x: x[0], z: x[1], s: sr, rail: ry, bridge: false }; cross.push(c); D.levelX.push(c); }
    }
    // feste Punkte: Brückendeck über den Gleisen bzw. Gleishöhe am Bahnübergang
    const fix = new Map();
    // Einmündungen: Straßenende auf gleicher Höhe wie die Straße, in die sie mündet (die ist schon berechnet)
    for (const [e, i0] of [[r.p[0], 0], [r.p[r.p.length - 1], Math.ceil(r.total / STEP)]]) for (const o of D.roads) {
      if (o === r || !o.prof) continue; const I = lineInfo(o, e[0], e[1]); if (I.d > o.w / 2 + 2) continue;
      const v = profY(o, I.t * o.total); for (let k = -1; k <= 1; k++) fix.set(i0 + k, v); r.join = (r.join ?? []).concat([o]); break;
    }
    for (const c of cross) { const i = Math.round(c.s / STEP); for (let k = i - (c.bridge ? 5 : 2); k <= i + (c.bridge ? 5 : 2); k++) fix.set(k, c.bridge ? -c.y : c.rail); }
    profile(r, (x, z, sAt) => {
      let t = Math.max(1, lineY(x, z));
      for (const c of cross) { const dd = Math.abs(sAt - c.s); if (c.bridge) { if (dd < c.L) t = Math.max(t, lerp(c.y, t, smooth(c.L * 0.06, c.L, dd))); } else if (dd < 24) t = lerp(c.rail, t, smooth(4, 24, dd)); }
      return t;
    }, r.t === 'hw' ? 6 : 4, r.t === 'hw' ? 0.1 : r.t === 'side' ? 0.24 : 0.2, false, fix);
    for (const c of cross) if (c.bridge) c.y = profY(r, c.s);
  }
  return D;
}
// ---------- Höhenprofile (gemeinsame Daten für Gelände, sichtbare Fahrbahn/Gleise und Fahrzeuge) ----------
const STEP = 2;
function pointAt(L, s) { let acc = 0; for (let i = 0; i < L.p.length - 1; i++) { if (s <= acc + L.len[i] || i === L.p.length - 2) { const t = Math.max(0, Math.min(1, (s - acc) / (L.len[i] || 1))), [ax, az] = L.p[i], [bx, bz] = L.p[i + 1]; return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, yaw: Math.atan2(bx - ax, bz - az) }; } acc += L.len[i]; } return { x: L.p[0][0], z: L.p[0][1], yaw: 0 }; }
function raiseOnly(y, g, fix) { for (let i = 1; i < y.length; i++) if (!fix?.has(i)) y[i] = Math.max(y[i], y[i - 1] - g); for (let i = y.length - 2; i >= 0; i--) if (!fix?.has(i)) y[i] = Math.max(y[i], y[i + 1] - g); }
function clampBoth(y, g, fix) { for (let it = 0; it < 3; it++) { for (let i = 1; i < y.length; i++) if (!fix?.has(i)) y[i] = Math.max(y[i - 1] - g, Math.min(y[i - 1] + g, y[i])); for (let i = y.length - 2; i >= 0; i--) if (!fix?.has(i)) y[i] = Math.max(y[i + 1] - g, Math.min(y[i + 1] + g, y[i])); } }
function profile(L, target, sigma, g, raise, fix) {
  const n = Math.max(2, Math.ceil(L.total / STEP) + 1), t = new Float32Array(n);
  for (let i = 0; i < n; i++) { const s = Math.min(i * STEP, L.total), q = pointAt(L, s); t[i] = target(q.x, q.z, s); }
  const R = Math.ceil((2 * sigma) / STEP), y = new Float32Array(n);
  for (let i = 0; i < n; i++) { let a = 0, w = 0; for (let k = -R; k <= R; k++) { const j = Math.max(0, Math.min(n - 1, i + k)), wk = Math.exp(-((k * STEP) ** 2) / (2 * sigma * sigma)); a += t[j] * wk; w += wk; } y[i] = a / w; }
  if (fix) for (const [i, v] of fix) if (i >= 0 && i < n) y[i] = v < 0 ? Math.max(y[i], -v) : v;   // negativ = Mindesthöhe (Brückendeck)
  const hard = fix && new Map([...fix].filter(([i]) => i >= 0 && i < n));
  if (raise) raiseOnly(y, g * STEP / 2, hard); else clampBoth(y, g * STEP / 2, hard);
  L.prof = y;
}
/** Profilhöhe an Bogenlänge s */
function profY(L, s) { const f = Math.max(0, Math.min(L.prof.length - 1, s / STEP)), i = Math.floor(f), j = Math.min(L.prof.length - 1, i + 1); return L.prof[i] + (L.prof[j] - L.prof[i]) * (f - i); }
function segX(a, b, c, d) {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t] : null;
}

// ---------- Küste ----------
export function coastP(px) { for (let i = 0; i < COAST.length - 1; i++) { const [ax, az] = COAST[i], [bx, bz] = COAST[i + 1]; if (px >= ax && px <= bx) return az + (bz - az) * (px - ax) / (bx - ax); } return COAST[px < 0 ? 0 : COAST.length - 1][1]; }
/** Abstand zur Küste (positiv an Land, Festland) mit leichtem Rauschen */
const coastD = (px, pz) => coastP(px) - pz + fbm(px / 34 + 3, pz / 34, 2) * 7;
function islandD(px, pz) { let d = 99; for (const I of data().islands) d = Math.min(d, polyDist(I, px, pz) + fbm(px / 18 + 9, pz / 18, 2) * 4); return d; }
/** Abstand zum Ufer (positiv an Land) – Festland oder Insel */
export function shoreDistP(px, pz) { return Math.max(coastD(px, pz), -islandD(px, pz)); }

// ---------- Natürliche Höhe je Landschaft ----------
function regionW(px, pz) {
  const w = {}; let sum = 0;
  for (const R of data().regions) { const d = polyDist(R, px, pz) + fbm(px / 40 + 5, pz / 40 - 5, 2) * 18; const v = 1 - smooth(-34, 34, d); if (v > 0.001) { w[R.id] = v; sum += v; } }
  if (sum < 0.001) { w.marokko = 1; sum = 1; }
  for (const k in w) w[k] /= sum;
  return w;
}
const hFn = {
  russland: (x, z) => { const mt = smooth(-290, -470, z); return 4 + mt * (14 + 26 * Math.max(0, fbm(x / 58, z / 58, 3) + 0.35)) + 5 * mt * Math.abs(fbm(x / 22 + 4, z / 22, 2)); },
  wueste: (x, z) => { const v = fbm(x / 70 + 3, z / 70 - 2, 3); return 3 + smooth(0.1, 0.13, v) * 9 + smooth(0.28, 0.31, v) * 6 + 1.4 * Math.abs(Math.sin(x / 13 + fbm(x / 40, z / 40) * 3)); },
  safari: (x, z) => 2.5 + 1.4 * Math.max(0, fbm(x / 60, z / 60, 2)) + (fbm(x / 14 + 30, z / 14, 2) > 0.42 ? 3 : 0),
  marokko: (x, z) => 3 + 6 * Math.max(0, fbm(x / 60 + 1, z / 60, 3) + 0.12),
  amazonas: (x, z) => 2 + 1.4 * Math.max(0, fbm(x / 40, z / 40, 2)),
  florida: () => 1.2,
  mexiko: (x, z) => 2 + Math.min(1, Math.max(0, coastD(x, z)) / 240) * 7 + 6 * Math.exp(-((x + 200) ** 2 + (z - 85) ** 2) / (2 * 40 * 40)),
};
function natural(px, pz) {
  const w = regionW(px, pz); let h = 0;
  for (const k in w) h += w[k] * hFn[k](px, pz);
  // Farmgelände ruhig (die Farm hat eigene Flächen)
  const [fx0, fz0, fx1, fz1] = FARM10.r, fe = Math.max(fx0 - px, 0, px - fx1, fz0 - pz, 0, pz - fz1);
  h = lerp(2.6 + 0.8 * fbm(px / 50, pz / 50, 2), h, smooth(0, 60, fe));
  // Hauptstadt: glatte Hanglage (Straßen und Häuser folgen ihr ohne Stufen-Chaos)
  const [cx0, cz0, cx1, cz1] = SITES.stadt.r, ce = Math.max(cx0 - px, 0, px - cx1, cz0 - pz, 0, pz - cz1);
  if (ce < 14) h = lerp(cityY(px, pz), h, smooth(0, 14, ce));
  return h;
}
/** Glatte Stadthöhe (Plankoordinaten): steigt von der Promenade nach Norden, Villenhügel im Nordwesten */
export function cityY(px, pz) { return 2.2 + Math.min(1, Math.max(0, (292 - pz) / 230)) * 3.2 + 4 * Math.exp(-((px + 200) ** 2 + (pz - 85) ** 2) / (2 * 38 * 38)); }
/** Höhe ohne Straßen und Flächen, aber mit Küste, Inseln, Flüssen, Seen */
function base(px, pz) {
  let h = natural(px, pz);
  const dc = coastD(px, pz), di = islandD(px, pz);
  h = lerp(0.5, h, smooth(2, 34, dc));
  if (di < 30) {   // Inseln
    let ih = lerp(0.5, 2.2 + 1.6 * Math.max(0, fbm(px / 30, pz / 30, 2)), smooth(0, 14, -di));
    const V = LANDMARKS[0], dv = Math.hypot(px - V.at[0], pz - V.at[1]);
    if (dv < 80) ih = Math.max(ih, 34 * Math.max(0, 1 - dv / 78) ** 1.4 - (dv < 9 ? 6 : 0));
    h = Math.max(dc > 0 ? h : 0.5, ih);
  }
  { const dw = Math.hypot(px - 400, (pz + 492) * 1.15); if (dw < 80) h += 44 * Math.pow(1 - dw / 80, 1.5) * (1 + 0.08 * fbm(px / 12, pz / 12, 2)); }   // Gipfel des Winterresorts
  for (const R of data().riv) {
    if (px < R.bb[0] - 60 || px > R.bb[2] + 60 || pz < R.bb[1] - 60 || pz > R.bb[3] + 60) continue;
    const I = lineInfo(R, px, pz); if (I.d > R.w / 2 + 22) continue;
    h = lerp(riverY(R, I.t) + 0.5, h, smooth(R.w / 2 + 0.5, R.w / 2 + 20, I.d));
  }
  for (const L of data().lakes) { const d = polyDist(L, px, pz); if (d < 26) h = lerp(lakeY(L) + 0.5, h, smooth(0, 26, d)); }
  return h;
}
const riverY = (R, t) => (R.id === 'bergfluss' ? SEA_Y + (R.y0 - SEA_Y) * (1 - t) ** 1.6 : R.id === 'amazonas' ? SEA_Y + (R.y0 - SEA_Y) * (1 - t) : SEA_Y);
const lakeY = (L) => (L.id === 'bergsee' ? 14 : SEA_Y);

/** Höhe einer Trasse (Straße, Bahn) an ihrer Mittellinie: über Flusstälern auf Brückenhöhe */
function lineY(px, pz) {
  let h = Math.max(1, base(px, pz));
  const e = Math.max(Math.abs(px), Math.abs(pz)) - 480; if (e > 0) h = lerp(h, 1.5, Math.min(1, e / 70));   // Kartenrand: auf Hinterland-Höhe
  for (const R of data().riv) { if (px < R.bb[0] - 40 || px > R.bb[2] + 40 || pz < R.bb[1] - 40 || pz > R.bb[3] + 40) continue; const I = lineInfo(R, px, pz); if (I.d < R.w / 2 + 24) h = Math.max(h, riverY(R, I.t) + 2.5 - Math.max(0, I.d - R.w / 2 - 8) * 0.15); }
  return h;
}
// ---------- Öffentliche Funktionen (Spielkoordinaten) ----------
let FLATS = [];
/** Eingeebnete Bauflächen der Farm (aus map.js) */
export function terraInit(flats) { FLATS = flats; D = null; }
function heightRaw(x, z) {
  const px = x - OX, pz = z - OZ, d = data();
  let h = base(px, pz);
  // Bauflächen der Großprojekte
  for (const f of d.flat) { const [x0, z0, x1, z1] = f.r, e = Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(z0 - pz, 0, pz - z1)); if (e < 16) h = lerp(f.y, h, smooth(0, 16, e)); }
  // Flächen der Farm (Spielkoordinaten)
  for (const [x0, z0, x1, z1, fh, fe = 14] of FLATS) { const ex = Math.max(x0 - x, 0, x - x1), ez = Math.max(z0 - z, 0, z - z1); const w = 1 - smooth(0, fe, Math.hypot(ex, ez)); if (w > 0) h = lerp(h, fh, w); }
  // Kartenrand: sanft in das Hinterland auslaufen (Norden auf Gebirgsfuß-Höhe)
  const e = Math.max(Math.abs(px), Math.abs(pz)) - 515; if (e > 0 && shoreDistP(px, pz) > 0) h = lerp(h, pz < -500 ? 6 : 1.5, Math.min(1, e / 40));
  // Bahn und Straßen nach ihrem Höhenprofil: unter der Fahrbahn knapp darunter (die Fahrbahn liegt als eigene Fläche darauf)
  let top = null;
  const lines = [...d.roads.map((r) => [r, r.w]), [d.rail, RAIL_W + 1.5]];
  for (const [L, w] of lines) {
    if (px < L.bb[0] - 30 || px > L.bb[2] + 30 || pz < L.bb[1] - 30 || pz > L.bb[3] + 30) continue;
    const I = lineInfo(L, px, pz); if (I.d > w / 2 + 9) continue;
    const py = profY(L, I.t * L.total);
    if (I.d < w / 2 + 0.6) top = Math.floor(py * 2 + 0.02) / 2 - (L === d.rail ? 0.5 : 0);
    else h = lerp(py - 0.3, h, smooth(w / 2 + 0.6, w / 2 + 8, I.d));
  }
  if (top != null) return Math.max(0.5, top);
  return Math.max(0.5, Math.round(h * 2) / 2);
}
const tIdx = (x, z) => { const i = Math.floor((x - OX + HALF) / 2), j = Math.floor((z - OZ + HALF) / 2); return i < 0 || j < 0 || i >= 560 || j >= 560 ? -1 : j * 560 + i; };
export function terraHeight(x, z) {
  const k = tIdx(x, z); if (k < 0) return heightRaw(x, z);
  const c = data().cache; let v = c[k]; if (v !== v) { const i = k % 560, j = (k / 560) | 0; v = c[k] = heightRaw(OX - HALF + i * 2 + 1, OZ - HALF + j * 2 + 1); }
  return v;
}
const WT = ['meer', 'flach', 'fluss'];
const waterPRaw = (px, pz) => waterRaw(px + OX, pz + OZ);
const waterYP = (px, pz) => terraWaterY(px + OX, pz + OZ);
function waterRaw(x, z) {
  const px = x - OX, pz = z - OZ, d = data();
  for (const I of d.lakeIsl) if (pip(I.poly, px, pz)) return null;
  for (const L of d.lakes) if (polyDist(L, px, pz) < 0) return 1;
  for (const R of d.riv) { if (px < R.bb[0] - 20 || px > R.bb[2] + 20 || pz < R.bb[1] - 20 || pz > R.bb[3] + 20) continue; const I = lineInfo(R, px, pz); if (I.d < R.w / 2 + fbm(px / 9, pz / 9, 2) * 1.2) return coastD(px, pz) < 0 ? 1 : 2; }
  const sd = shoreDistP(px, pz); if (sd >= 0) return null;
  return sd > -16 ? 1 : 0;
}
/** Wasser: 'meer', 'flach' (Flachwasser, Seen, Lagune) oder 'fluss' */
export function terraWater(x, z) {
  const k = tIdx(x, z); if (k < 0) return 'meer';
  const c = data().wcache; let v = c[k]; if (v < 0) { const i = k % 560, j = (k / 560) | 0; const r = waterRaw(OX - HALF + i * 2 + 1, OZ - HALF + j * 2 + 1); v = c[k] = r === null ? 3 : r; }
  return v === 3 ? null : WT[v];
}
/** Wasserspiegel (Seen und Flüsse liegen höher als das Meer) */
export function terraWaterY(x, z) {
  const px = x - OX, pz = z - OZ, d = data();
  for (const L of d.lakes) if (polyDist(L, px, pz) < 2) return lakeY(L);
  let best = 1e9, y = SEA_Y; for (const R of d.riv) { const I = lineInfo(R, px, pz); if (I.d < best && I.d < R.w / 2 + 3) { best = I.d; y = riverY(R, I.t); } }
  return Math.round(y * 2) / 2 + (y > 0.4 ? 0.15 : 0);
}
/** Fahrbahnhöhe einer Brücke (über Wasser oder über den Gleisen), sonst null */
export function terraDeckY(x, z) {
  const q = terraLineAt(x, z); return q ? q.y : null;
}
/** Fahrbahn/Gleis an einem Punkt: Profilhöhe der nächsten Trasse (null = keine Trasse) */
export function terraLineAt(x, z, pad = 0.6) {
  const px = x - OX, pz = z - OZ, d = data(); let best = null;
  for (const L of [...d.roads, d.rail]) { if (px < L.bb[0] - 12 || px > L.bb[2] + 12 || pz < L.bb[1] - 12 || pz > L.bb[3] + 12) continue; const w = L === d.rail ? RAIL_W : L.w, I = lineInfo(L, px, pz); if (I.d > w / 2 + pad) continue; const y = profY(L, I.t * L.total); if (!best || y > best.y) best = { y, rail: L === d.rail, line: L }; }
  return best;
}
/** Meerestiefe für die Wasserfarbe */
export const terraDepth = (x, z) => -shoreDistP(x - OX, z - OZ);

// ---------- Straßen und Bahn ----------
/** Straße an einem Punkt: 'hw', 'main' oder 'side' (Spielkoordinaten) */
export function terraRoadAt(x, z) {
  const px = x - OX, pz = z - OZ;
  for (const r of data().roads) { if (px < r.bb[0] - 8 || px > r.bb[2] + 8 || pz < r.bb[1] - 8 || pz > r.bb[3] + 8) continue; if (lineInfo(r, px, pz).d < r.w / 2) return r.t; }
  return null;
}
export function terraRailAt(x, z, pad = 0) { const L = data().rail, px = x - OX, pz = z - OZ; if (px < L.bb[0] - 8 || px > L.bb[2] + 8 || pz < L.bb[1] - 8 || pz > L.bb[3] + 8) return false; return lineInfo(L, px, pz).d < RAIL_W / 2 + pad; }
/** Linien in Spielkoordinaten (für Modelle) */
export const terraLines = () => { const d = data(), yAt = (L) => (s) => profY(L, s);
  return { roads: d.roads.map((r) => ({ t: r.t, w: r.w, name: r.name, total: r.total, yAt: yAt(r), p: r.p.map(([x, z]) => [x + OX, z + OZ]) })), rail: d.rail.p.map(([x, z]) => [x + OX, z + OZ]), railTotal: d.rail.total, railY: yAt(d.rail),
    ramps: d.ramps.map((r) => ({ x: r.x + OX, z: r.z + OZ, y: r.y, rail: r.rail, w: r.road.w, road: r.road.name })), levelX: d.levelX.map((r) => ({ x: r.x + OX, z: r.z + OZ, y: r.rail, w: r.road.w, road: r.road.name })), stations: STATIONS.map((s) => ({ ...s, x: s.at[0] + OX, z: s.at[1] + OZ })) }; };

// ---------- Bodenfarben ----------
const TC = {
  snow: [0xeef2f4, 0xe6ecf0], rock: [0x8e8c86, 0x7e7c76], taiga: [0x5a7656, 0x4e6a4c], tundra: 0x8a9670,
  sand: [0xe2c48a, 0xdcbb7e], mesa: [0xb8724a, 0xa86440], mesaTop: 0xc98a5a,
  savanna: [0xcdb872, 0xc4ae66], dry: 0xb89a58, savGreen: 0x9aa05a,
  grass: [0x8fa858, 0x86a052], olive: 0x7a9a4a, red: 0xa8865a,
  jungle: [0x2f7a34, 0x377f38], jungle2: 0x3f8a3c, swamp: [0x6f9a56, 0x5f8a4c], mud: 0x8a7a58,
  coastGrass: [0xa8a868, 0xa0a062], beach: [0xecd9a8, 0xe6d2a0], wet: 0xcab98a,
  asphalt: [0x4a4b4d, 0x4e4f51], line: 0xe8e2d0, gravel: [0xa09888, 0x98907f], ballast: [0x8a8478, 0x827c70], plaza: 0xcfc0a0,
  volcano: [0x4a3f36, 0x554a40], lava: 0x2e2824,
};
export function terraColor(x, z, h, farmColor) {
  const px = x - OX, pz = z - OZ, ck = (Math.floor(x / 2) + Math.floor(z / 2)) & 1;
  const rd = terraRoadAt(x, z);
  if (rd === 'gasse') return ck ? 0xc8b08a : 0xbda47e;
  if (rd === 'hw' || rd === 'main' || rd === 'city' || rd === 'avenue' || rd === 'calle') { const r = data().roads.find((q) => q.t === rd && lineInfo(q, px, pz).d < q.w / 2); const I = lineInfo(r, px, pz); if (rd === 'hw' && I.d < 0.9 && (Math.floor(I.t * r.total / 4) & 1)) return TC.line; return TC.asphalt[ck]; }
  if (rd === 'side') return TC.gravel[ck];
  if (terraRailAt(x, z)) return TC.ballast[ck];
  const fc = farmColor(x, z); if (fc != null) return fc;
  for (const f of data().flat) { const [x0, z0, x1, z1] = f.r; if ((f.k === 'flughafen' || f.k === 'solar') && px > x0 && px < x1 && pz > z0 && pz < z1) return TC.sand[ck]; }
  const sd = shoreDistP(px, pz) + (rnd(Math.floor(x / 2), Math.floor(z / 2) * 5) - 0.5) * 4;
  const di = islandD(px, pz);
  if (di < 0) { const V = LANDMARKS[0]; if (Math.hypot(px - V.at[0], pz - V.at[1]) < 70 && h > 3) return h > 30 ? TC.lava : TC.volcano[ck]; }
  if (sd < 8) return TC.beach[ck];
  for (const R of data().riv) { const I = lineInfo(R, px, pz); if (I.d < R.w / 2 + 2.5) return R.id === 'amazonas' || R.id.startsWith('delta') ? TC.mud : TC.wet; }
  if (sd < 16) return TC.coastGrass[ck];
  if (di < 0) { const m = fbm(x / 20, z / 20, 2); return m > 0.2 ? TC.olive : TC.grass[ck]; }
  const w = regionW(px, pz); let top = 'marokko', tw = -1; for (const k in w) { const v = w[k] + (rnd(Math.floor(x / 2) * 3, Math.floor(z / 2) * 7) - 0.5) * 0.35; if (v > tw) { tw = v; top = k; } }
  const n = fbm(x / 26, z / 26, 2) + (rnd(Math.floor(x / 2) * 7, Math.floor(z / 2) * 3) - 0.5) * 0.09;
  switch (top) {
    case 'russland': return h > 22 + n * 6 ? TC.snow[ck] : h > 14 + n * 5 ? TC.rock[ck] : n > 0.05 ? TC.taiga[ck] : TC.tundra;
    case 'wueste': return h > 11.5 ? TC.mesaTop : h > 5.5 ? TC.mesa[ck] : TC.sand[ck];
    case 'safari': return h > 5 ? TC.mesa[ck] : n > 0.25 ? TC.savGreen : n < -0.25 ? TC.dry : TC.savanna[ck];
    case 'amazonas': return n > 0.2 ? TC.jungle2 : TC.jungle[ck];
    case 'florida': return n < -0.15 ? TC.mud : TC.swamp[ck];
    case 'mexiko': return n > 0.25 ? TC.olive : TC.coastGrass[ck];
    default: return n > 0.28 ? TC.olive : n < -0.45 ? TC.red : TC.grass[ck];
  }
}
/** Landschaft an einem Punkt (für Vegetation) */
export function terraRegion(x, z) { const w = regionW(x - OX, z - OZ); let top = 'marokko', tw = -1; for (const k in w) if (w[k] > tw) { tw = w[k]; top = k; } return top; }
export const terraIslandD = (x, z) => islandD(x - OX, z - OZ);
/** Liegt der Punkt in einer reservierten Großprojekt-Fläche (Plan)? */
export function terraSite(x, z, pad = 0) { const px = x - OX, pz = z - OZ; for (const [k, s] of Object.entries(SITES)) { if (k === 'stadt') continue; const [x0, z0, x1, z1] = s.r; if (px > x0 - pad && px < x1 + pad && pz > z0 - pad && pz < z1 + pad) return k; } return null; }
export const TERRA_LANDMARKS = LANDMARKS;
