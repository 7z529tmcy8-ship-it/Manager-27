// Welt 10 Terra Grande: Hintergrundlandschaft jenseits des Kartenrands.
// Ein grobes Höhenfeld als Ring um die Karte: im Norden Gebirge mit Schneegipfeln, im Westen Wüstenhügel
// und Tafelberge, im Osten Regenwald-Hügel; nach Süden flacht alles zur Küste hin ab. Eine Mesh, flach schattiert.
import * as THREE from '../../vendor/three.module.min.js';

const h2 = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const sm = (t) => t * t * (3 - 2 * t);
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = sm(x - xi), fz = sm(z - zi);
  const a = h2(xi, zi), b = h2(xi + 1, zi), c = h2(xi, zi + 1), d = h2(xi + 1, zi + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}
const fbm = (x, z, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, z * f); f *= 2.03; a *= 0.5; } return s / 0.9375; };
const ridge = (x, z) => { let s = 0, a = 0.55, f = 1; for (let i = 0; i < 4; i++) { s += a * (1 - Math.abs(vnoise(x * f, z * f) * 2 - 1)); f *= 2.1; a *= 0.5; } return s; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => sm(clamp((v - a) / (b - a), 0, 1));

/** Höhe und Farbe außerhalb der Karte (Plankoordinaten, Mitte 0/0, Karte ±half). coastZ = Südgrenze des Hinterlands */
export function backdropAt(px, pz, half, coastZ, edgeH = null) {
  const ex = Math.max(Math.abs(px) - half, 0), ez = Math.max(-pz - half, 0), e = Math.hypot(ex, ez);
  const base = lerp(1.5, lerp(3, 6, step(-200, -120, px)), step(-490, -515, pz));
  // Gewichte der Himmelsrichtungen (Norden, Westen, Osten)
  const wN = ez / (e + 1e-6), wW = px < 0 ? ex / (e + 1e-6) : 0, wE = px > 0 ? ex / (e + 1e-6) : 0;
  const nN = ridge(px / 170, pz / 170), nD = fbm(px / 90 + 7, pz / 90), nJ = fbm(px / 60 - 3, pz / 60 + 5);
  const hN = step(0, 220, e) * (25 + 120 * nN * nN) + step(0, 60, e) * 8;
  const mesa = nD > 0.62 ? 22 + (nD - 0.62) * 40 : nD * 14;                // Tafelberge mit steilen Kanten
  const hW = step(0, 120, e) * (mesa + 6 * fbm(px / 25, pz / 25));
  const hE = step(0, 90, e) * (10 + 38 * nJ * nJ + 5 * fbm(px / 18, pz / 18));
  let h = base + (wN * hN + wW * hW + wE * hE) / Math.max(1e-6, wN + wW + wE);
  // Nach Süden zur Küste hin abflachen und unter den Meeresspiegel tauchen
  const s = step(coastZ - 160, coastZ, pz); h = lerp(h, -2, s);
  // Farbe
  let col;
  const snow = wN > 0.3 && h > 95 + 20 * fbm(px / 40, pz / 40);
  if (snow) col = [0.94, 0.95, 0.97];
  else if (wN >= wW && wN >= wE) {
    const rock = step(40, 85, h); col = [lerp(0.42, 0.55, rock), lerp(0.55, 0.5, rock), lerp(0.3, 0.45, rock)];
    if (h < 30) col = [0.38, 0.52 + nD * 0.06, 0.28];           // Bergwald am Fuß
  } else if (wW > wE) {
    const t = clamp(nD * 1.4 - 0.2, 0, 1); col = [lerp(0.86, 0.74, t), lerp(0.72, 0.54, t), lerp(0.48, 0.34, t)];
    if (h > 20) col = [0.72, 0.46, 0.3];                         // rötliche Tafelberge
  } else { const t = nJ; col = [lerp(0.2, 0.3, t), lerp(0.42, 0.52, t), lerp(0.18, 0.22, t)]; }
  if (edgeH) { const t = step(0, 70, e), q = edgeH(clamp(px, -half + 1, half - 1), Math.max(pz, -half + 1)); h = lerp(q.h, h, t); col = col.map((c, i) => lerp(q.col[i], c, step(0, 120, e))); }
  if (s > 0.7) col = [0.86, 0.8, 0.62];                           // Strand
  return { h, col };
}

/** Ring-Mesh um die Karte (Spielkoordinaten über cx/cz verschoben) */
export function buildTerraBackdrop(root, { half, cx, cz, coastZ, width = 700, cell = 16, edgeH = null }) {
  const pos = [], colr = [], R = half + width;
  const at = (x, z) => backdropAt(x, z, half, coastZ, edgeH);
  for (let z = -R; z < coastZ; z += cell) for (let x = -R; x < R; x += cell) {
    if (x >= -half && x + cell <= half && z >= -half) continue;      // Karte selbst
    const P = [[x, z], [x + cell, z], [x + cell, z + cell], [x, z + cell]].map(([a, b]) => { const v = at(a, b); return [a, v.h, b, v.col]; });
    for (const t of [[0, 2, 1], [0, 3, 2]]) {
      const c = [0, 1, 2].map((k) => (P[t[0]][3][k] + P[t[1]][3][k] + P[t[2]][3][k]) / 3);
      for (const k of t) { pos.push(P[k][0] + cx, P[k][1], P[k][2] + cz); colr.push(...c.map((v) => Math.pow(v, 2.2))); }   // sRGB → linear
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
  m.receiveShadow = false; m.castShadow = false; m.userData.noFar = true; root.add(m);
  return m;
}
