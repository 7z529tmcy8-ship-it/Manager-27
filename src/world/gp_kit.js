// Gemeinsame Bauteile der Großprojekte (Plankoordinaten, Meter)
import { waterAt } from './map.js';
import { TERRA_OFF } from './terra.js';

const O = TERRA_OFF;
export const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
export const isWater = (px, pz) => !!waterAt(px + O.x, pz + O.z);
/** Flächen, die dem Gelände folgen (2-m-Kachelraster) */
export function strip(K, x0, z0, x1, z1, c, lift = 0.06) {
  for (let x = Math.floor(x0 / 2) * 2; x < x1; x += 2) for (let z = Math.floor(z0 / 2) * 2; z < z1; z += 2) {
    const ax = Math.max(x, x0), bx = Math.min(x + 2, x1), az = Math.max(z, z0), bz = Math.min(z + 2, z1); if (bx - ax < 0.1 || bz - az < 0.1) continue;
    if (isWater((ax + bx) / 2, (az + bz) / 2)) continue;
    K.box((ax + bx) / 2, K.ground(x + 1, z + 1), (az + bz) / 2, bx - ax, lift, bz - az, c);
  }
}
/** Weg entlang einer Linie aus Punkten (beliebige Richtung, in 2-m-Schritten) */
export function track(K, pts, w, c) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 1.6)), yaw = Math.atan2(bx - ax, bz - az);
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (isWater(x, z)) continue; K.box(x, K.ground(x, z) - 0.5, z, w, 0.57, 2.0, c, 'm', { yaw }); }
  }
}
/** Achteck (zwei gedrehte Quadrate), r = Umkreis-Näherung */
export function oct(K, x, y, z, r, h, c, m = 'm') { K.box(x, y, z, r * 1.66, h, r * 1.66, c, m); K.box(x, y, z, r * 1.66, h, r * 1.66, c, m, { yaw: Math.PI / 4 }); }
/** Kegeldach aus Achteck-Ringen */
export function cone(K, x, y, z, r, h, c, n = 6) { for (let k = 0; k < n; k++) oct(K, x, y + k * h / n, z, r * (1 - k / n) + 0.15, h / n + 0.02, c); }
/** Pfosten bis zum Gelände */
export function post(K, x, z, top, w, c) { const g = K.ground(x, z) - 0.3; K.box(x, g, z, w, top - g, w, c); }
