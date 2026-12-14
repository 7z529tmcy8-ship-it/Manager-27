// Nachtclub in Marsa Taziri: Gebäude wächst über 5 Stufen. Front zeigt nach Westen (Richtung Dorfplatz).
// Statische Teile kommen in den VoxelBuilder, Lichter mit wechselnden Farben in eigene Meshes (4 Farbkanäle).
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import * as M from './models.js';
import { CLUB, CLUB_WALL, CLUB_NEON } from '../sim/data.js';

const Y = CLUB.y, X0 = 82, X1 = 98, Z0 = -16, Z1 = -2;   // Gebäude
const DARK = 0x15171d, GLASS = 0x8fc4d8;

function signTexture(name, neon) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d'), col = `#${neon.toString(16).padStart(6, '0')}`;
  g.fillStyle = 'rgba(10,10,16,0.92)'; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = col; g.lineWidth = 6; g.shadowColor = col; g.shadowBlur = 18; g.strokeRect(10, 10, 492, 108);
  g.font = '700 64px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; g.shadowBlur = 26; g.fillText(name.toUpperCase(), 256, 68, 470); g.shadowBlur = 0; g.fillStyle = col; g.globalAlpha = 0.35; g.fillText(name.toUpperCase(), 256, 68, 470);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Baut den Club. Gibt { group, tick(t) } zurück; group enthält statische und animierte Teile. */
export function buildClubModel(mats, s) {
  const c = s.club, L = c.level, group = new THREE.Group();
  const wall = CLUB_WALL[c.wall][1], neon = CLUB_NEON[c.neon][1];
  const b = new VB();
  const dyn = [0, 1, 2, 3].map(() => new VB());          // vier Farbkanäle für Lichtshow
  const H = L >= 2 ? 7.5 : 5;
  // Grundstück: Vorplatz, Parkplatz, Grünstreifen
  b.boxM((CLUB.x0 + CLUB.x1) / 2, Y, (CLUB.z0 + CLUB.z1) / 2, CLUB.x1 - CLUB.x0, 0.05, CLUB.z1 - CLUB.z0, 0x3a3a3e);
  b.boxM((CLUB.x0 + X0) / 2, Y + 0.02, -9, X0 - CLUB.x0, 0.06, 15, 0xd8d0c0);
  for (let x = X0 + 1.5; x <= CLUB.x1 - 1; x += 3) b.boxM(x, Y + 0.06, -19.5, 0.12, 0.02, 4.5, 0xf2f2f2);
  for (let x = CLUB.x0 + 1; x < CLUB.x1; x += 2) b.boxM(x, Y, 1.2, 1.8, 0.8, 1.2, 0x2f6a2a);
  // Hauptgebäude
  b.boxM((X0 + X1) / 2, Y, (Z0 + Z1) / 2, X1 - X0, H, Z1 - Z0, wall);
  b.boxM((X0 + X1) / 2, Y + H, (Z0 + Z1) / 2, X1 - X0 + 0.4, 0.4, Z1 - Z0 + 0.4, DARK);
  // Neonkanten an der Dachlinie und den Ecken
  for (const z of [Z0, Z1]) dyn[0].boxM((X0 + X1) / 2, Y + H - 0.15, z, X1 - X0, 0.15, 0.12, 0xffffff, 'e');
  for (const x of [X0, X1]) dyn[1].boxM(x, Y + H - 0.15, (Z0 + Z1) / 2, 0.12, 0.15, Z1 - Z0, 0xffffff, 'e');
  for (const z of [Z0, Z1]) b.boxM(X0 - 0.06, Y, z, 0.14, H, 0.14, neon, 'e');
  // Eingang mit Vordach, Tür, Neonrahmen, roter Teppich
  b.boxM(X0 - 0.05, Y, -9, 0.1, 2.8, 2.4, 0x0a0a0e); b.boxM(X0 - 0.1, Y + 2.8, -9, 0.12, 0.15, 2.8, neon, 'e');
  for (const z of [-10.3, -7.7]) b.boxM(X0 - 0.1, Y, z, 0.12, 2.8, 0.15, neon, 'e');
  b.boxM(X0 - 1.6, Y + 3.2, -9, 3.2, 0.2, 4.4, DARK); b.boxM(X0 - 3.15, Y + 3.15, -9, 0.1, 0.1, 4.4, neon, 'e');
  b.boxM(X0 - 4.5, Y + 0.05, -9, 9, 0.04, 1.8, 0xb01a2a);
  for (const z of [-10.4, -7.6]) for (let x = X0 - 8; x <= X0 - 1; x += 1.4) { b.boxM(x, Y, z, 0.12, 0.9, 0.12, 0xd8b04a, 'c'); b.boxM(x + 0.7, Y + 0.75, z, 1.4, 0.06, 0.06, 0xb01a2a); }
  // Schild mit Namen über der Tür
  const tex = signTexture(c.name, neon);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.75), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  sign.position.set(X0 - 0.12, Y + H - 1.6, -9); sign.rotation.y = -Math.PI / 2; group.add(sign);
  b.boxM(X0 - 0.07, Y + H - 1.6, -9, 0.06, 1.95, 7.2, DARK);
  // Fenster-Streifen mit Lichtschein, Palmen am Vorplatz
  for (let x = X0 + 2; x < X1 - 1; x += 3) dyn[2].boxM(x, Y + 1.2, Z1 + 0.06, 1.4, 0.25, 0.06, 0xffffff, 'e');
  for (const z of [-15, -3]) { b.at(CLUB.x0 + 2.5, Y, z, z); M.palm(b, 24, z + 7); }
  // Parkplatz
  const cars = L >= 3 ? [[0xc0392b, 's'], [0x1a1a1a, 's'], [0xd8b04a, 's'], [0xf2f2f2, 'p'], [0x2a5fc0, 's']] : [[0xf2f2f2, 'p'], [0x3a6ab0, 'p']];
  cars.forEach(([col, t], i) => { b.at(X0 + 3 + i * 3, Y, -19.5, Math.PI); if (t === 's') M.sportsCar(b, col); else M.pickup(b, col); });
  // Stufe 2: Glasfront mit Tanzfläche und DJ-Pult, LED-Streifen
  if (L >= 2) {
    b.boxM(X0 - 0.04, Y + 3.6, -13.2, 0.08, 3.2, 4.4, GLASS, 'g'); b.boxM(X0 - 0.04, Y + 3.6, -4.8, 0.08, 3.2, 4.4, GLASS, 'g');
    for (let k = 0; k < 8; k++) dyn[k % 4].boxM(X0 + 0.3, Y + 3.8 + (k % 2) * 1.4, k < 4 ? -14.6 + (k >> 1) * 2.2 : -6.2 + ((k - 4) >> 1) * 2.2, 0.1, 1.2, 1.9, 0xffffff, 'e');
    b.boxM(X0 + 1.2, Y + 3.6, -13, 1.2, 1.1, 2, 0x2a2a2a); b.boxM(X0 + 1.2, Y + 4.7, -13, 1, 0.1, 1.6, 0x4a4a4a);
    b.at(X0 + 1.9, Y + 3.6, -13, -Math.PI / 2); M.personBody(b, 0x1a1a1a, M.K.skin[2], false, 1);
    for (let x = X0 + 1; x < X1; x += 2.5) dyn[3].boxM(x, Y + 0.4, Z0 - 0.06, 0.18, H - 0.8, 0.06, 0xffffff, 'e');
  }
  // Stufe 3: VIP-Lounge an der Nordseite, Türsteher
  if (L >= 3) {
    b.boxM(91, Y, -0.5, 12, 3.4, 3, 0x1d1f26); b.boxM(91, Y + 0.4, 1.02, 11.4, 2.8, 0.06, GLASS, 'g'); b.boxM(91, Y + 3.4, -0.5, 12.4, 0.25, 3.4, 0xd8b04a, 'c');
    for (let x = 86.5; x <= 95.5; x += 3) { b.boxM(x, Y, -0.6, 2, 0.6, 1, 0xd8b04a); b.boxM(x, Y + 0.6, -1, 2, 0.6, 0.25, 0xd8b04a); b.boxM(x, Y + 0.3, 0.3, 0.8, 0.5, 0.6, 0x1a1a1a); }
    dyn[0].boxM(91, Y + 3.05, 0.95, 11, 0.1, 0.1, 0xffffff, 'e');
    for (const z of [-11.2, -6.8]) { b.at(X0 - 1.3, Y, z, -Math.PI / 2); M.personBody(b, 0x1a1a1a, M.K.skin[1], false, 0); b.box(-0.5, 0, 0, 0.85, 3, 0.9, 0x1a1a1a); b.box(0.5, 0, 0, 0.85, 3, 0.9, 0x1a1a1a); }
  }
  // Stufe 4: Dachterrasse mit Bar, Palmen, Lichterketten, zweitem DJ, optional Pool
  if (L >= 4) {
    const ry = Y + H + 0.4;
    for (const z of [Z0 + 0.1, Z1 - 0.1]) b.boxM((X0 + X1) / 2, ry, z, X1 - X0, 1, 0.08, GLASS, 'g');
    for (const x of [X0 + 0.1, X1 - 0.1]) b.boxM(x, ry, (Z0 + Z1) / 2, 0.08, 1, Z1 - Z0, GLASS, 'g');
    b.boxM(95.5, ry, -9, 1.2, 1.1, 6, DARK); b.boxM(95.5, ry + 1.1, -9, 1.4, 0.12, 6.2, 0xd8b04a, 'c');
    for (const [x, z] of [[83.5, -14.5], [83.5, -3.5], [96.5, -14.5], [96.5, -3.5]]) { b.boxM(x, ry, z, 1, 0.8, 1, 0xd8c59a); b.at(x, ry + 0.8, z, x); M.palm(b, 14, x + z); }
    for (let x = X0 + 1; x <= X1 - 1; x += 1.2) dyn[x % 2 < 1 ? 1 : 2].boxM(x, ry + 3.2 - Math.sin((x - X0) / (X1 - X0) * Math.PI) * 0.5, -9, 0.2, 0.2, 0.2, 0xffffff, 'e');
    for (const z of [-13, -5]) { b.boxM(X0 + 1, ry, z, 0.15, 3.4, 0.15, 0x2a2a2a); b.boxM(X1 - 1, ry, z, 0.15, 3.4, 0.15, 0x2a2a2a); }
    b.boxM(86, ry, -9, 2.2, 1.1, 1.2, 0x2a2a2a); b.at(86.9, ry, -9, -Math.PI / 2); M.personBody(b, 0xd8b04a, M.K.skin[0], false, 2);
    if (c.pool) { b.boxM(90.5, ry, -12.5, 7, 0.6, 4, 0xe8e4da); b.boxM(90.5, ry + 0.25, -12.5, 6.2, 0.4, 3.2, 0x3fd8e8, 'e'); for (let k = 0; k < 3; k++) b.boxM(88 + k * 2.5, ry, -9.6, 1, 0.4, 1.8, 0xffffff); }
  }
  // Stufe 5: Mega-Club – LED-Wand, Laser, Suchscheinwerfer
  if (L >= 5) {
    b.boxM(X0 - 0.08, Y + H + 0.4, -9, 0.15, 5.4, 12.4, DARK);
    for (let k = 0; k < 24; k++) dyn[k % 4].boxM(X0 - 0.18, Y + H + 0.7 + Math.floor(k / 6) * 1.25, -14.2 + (k % 6) * 2.08, 0.06, 1.15, 1.98, 0xffffff, 'e');
    for (const [x, z, a] of [[X0 + 1, Z0 + 1, -0.6], [X1 - 1, Z0 + 1, 0.6], [X0 + 1, Z1 - 1, -2.5], [X1 - 1, Z1 - 1, 2.5]]) {
      b.boxM(x, Y + H + 0.4, z, 0.8, 0.8, 0.8, 0x2a2a2a);
      dyn[(x + z) & 3].at(x, Y + H + 1.2, z, a); dyn[(x + z) & 3].box(0, 0, 0, 0.35, 0.35, 160, 0xffffff, 'e', { tilt: -0.9 }); dyn[(x + z) & 3].at(0, 0, 0, 0);
    }
  }
  group.add(b.build(mats));
  const dmats = [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  dyn.forEach((d, i) => { if (!d.empty) group.add(d.build({ e: dmats[i] }, { shadow: false })); });
  const base = new THREE.Color(neon), hsl = {}; base.getHSL(hsl);
  return {
    group,
    tick(t) {
      dmats.forEach((m, i) => {
        if (L === 1 && i > 1) return;
        const h = (hsl.h + (L >= 2 ? Math.sin(t * 0.7 + i * 1.7) * 0.12 + i * 0.08 : 0)) % 1, pulse = L >= 2 ? 0.55 + 0.45 * Math.max(0, Math.sin(t * 6.3 + i * 2.1)) : 1;
        m.color.setHSL((h + 1) % 1, 1, 0.55 * pulse);
      });
    },
    dispose() { tex.dispose(); dmats.forEach((m) => m.dispose()); },
  };
}

/** Grundstück zu verkaufen (Absperrung und Schild) */
export function buildClubLot(b) {
  for (const [x, z] of [[CLUB.x0, CLUB.z0], [CLUB.x1, CLUB.z0], [CLUB.x0, CLUB.z1], [CLUB.x1, CLUB.z1]]) { b.boxM(x, Y, z, 0.3, 1.6, 0.3, 0xd8c070); b.boxM(x, Y + 1.6, z, 0.35, 0.3, 0.35, 0xff4fd8); }
  for (const [x, z, w, d] of [[(CLUB.x0 + CLUB.x1) / 2, CLUB.z0, CLUB.x1 - CLUB.x0, 0.05], [(CLUB.x0 + CLUB.x1) / 2, CLUB.z1, CLUB.x1 - CLUB.x0, 0.05], [CLUB.x0, (CLUB.z0 + CLUB.z1) / 2, 0.05, CLUB.z1 - CLUB.z0], [CLUB.x1, (CLUB.z0 + CLUB.z1) / 2, 0.05, CLUB.z1 - CLUB.z0]]) b.boxM(x, Y + 1.3, z, w, 0.08, d, 0xff4fd8);
  b.at(CLUB.x0 + 3, Y, -9, 0); M.forSaleSign(b);
}
