// Schmuggel-Terminal in Porto Vesta (Welt 12): deine Container mitten im Großhafen.
// Statisch je Stufe: eigene Containerreihe, Halle, Portalkran, Flutlicht, Kranhäuser in deiner Farbe.
// Bewegt: am Liegeplatz liegt sonst ein fremder Frachter; an Abfahrtstagen legt dein Schiff an,
// ab Stufe 5 flitzen nachts Schnellboote von der Darsena zum Wellenbrecher hinaus.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { container, freighter, tug, shipPose } from './port.js';
import * as NP from './napoli.js';

const SEA = 0.15, Q = 1.5, STEEL = 0x8a8e92, YEL = 0xd8b030;
/** Liegeplatz am Containerkai: Bug nach Westen, Ankunft und Abfahrt im Osten */
export const VESTA_BERTH = { x: 234, z: 207.5, nose: [-1, 0], side: [0, 1] };
/** Klick-Fläche: deine Containerreihe und die Halle */
export const VESTA_AREA = { x0: 236, z0: 116, x1: 263, z1: 148 };
const HALL = { x0: 250, x1: 262.5, z0: 118, z1: 146 };
export const vestaShipClass = (L) => (L >= 7 ? 3 : L >= 5 ? 2 : L >= 3 ? 1 : 0);
const shade = (c, f) => (((c >> 16 & 255) * f) << 16) | (((c >> 8 & 255) * f) << 8) | ((c & 255) * f);

/** Statischer Teil je Stufe (b = VB, Meter) */
export function buildVestaStatic(b, L, col) {
  b.at(0, 0, 0, 0, 1);
  const dk = shade(col, 0.7);
  if (!L) {   // freier Block: nur markierte Stellfläche
    b.boxM(243, Q + 0.01, 124, 13, 0.06, 11, 0x6a6b6e, 'c');
    return;
  }
  // eigene Container: Stufe 1 einer, ab 2 ein ganzer Block, ab 3 höher
  const rows = L >= 2 ? 4 : 1, high = L >= 3 ? 3 : L >= 2 ? 2 : 1;
  for (let r = 0; r < rows; r++) for (let t = 0; t < high; t++) container(b, 243, Q + t * 2.6, 120 + r * 2.6, 12.2, (r + t) % 2 ? col : dk);
  b.boxM(243, Q + 0.01, 124, 13.4, 0.06, 11.4, 0xe8d24a, 'c');   // gelbe Markierung um deinen Block
  if (L >= 3) {   // Lagerhalle mit Rolltoren und Streifen in deiner Farbe
    const { x0, x1, z0, z1 } = HALL, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
    b.boxM(cx, Q, cz, W, 9, D, 0xd8d4cc);
    b.boxM(cx, Q + 9, cz, W + 0.6, 0.6, D + 0.6, 0x9a968c);
    for (let k = 0; k < 3; k++) b.boxM(cx, Q + 9.6 + k * 0.01, z0 + 3 + k * 9 + 2, W - 1, 1.2, 4, 0xb8b4ac, 'm', { tilt: 0.2 });   // Sheddach
    b.boxM(cx, Q + 6.8, z1 + 0.06, W + 0.1, 1.2, 0.1, col);
    b.boxM(cx, Q + 6.8, z0 - 0.06, W + 0.1, 1.2, 0.1, col);
    for (let k = 0; k < 3; k++) { const z = z0 + 4 + k * 9; b.boxM(x0 - 0.05, Q, z, 0.1, 5.2, 5, 0x6a6e74, 'c'); for (let s = 0; s < 6; s++) b.boxM(x0 - 0.1, Q + 0.6 + s * 0.8, z, 0.06, 0.08, 5, 0x50545a, 'c'); }
    b.boxM(cx - 2, Q, z1 + 0.05, 1.2, 2.4, 0.1, 0x3a3f48);
    b.boxM(cx + 3, Q + 3.5, z1 + 0.05, 2, 1.2, 0.1, 0xffd27a, 'w');
  }
  if (L >= 4) {   // eigener Portalkran über dem Block, Querträger in deiner Farbe
    const x = 243, zb = 120;
    for (const dx of [-7, 7]) for (const z of [zb - 2.4, zb + 10.2]) { b.boxM(x + dx, Q, z, 0.9, 15, 0.9, YEL); b.boxM(x + dx, Q, z, 1.4, 0.9, 2.2, 0x2a2a2a); }
    for (const z of [zb - 2.4, zb + 10.2]) b.boxM(x, Q + 15, z, 15, 1, 1, col);
    b.boxM(x + 2, Q + 15.6, zb + 4, 3, 2.2, 2.4, YEL); b.boxM(x + 2, Q + 16.2, zb + 5.25, 2.4, 1, 0.1, 0x22303f, 'g');
    for (const dx of [-7, 7]) b.boxM(x + dx, Q + 15.6, zb + 4, 1, 0.8, 13, YEL);
  }
  if (L >= 5) for (const [x, z] of [[236.5, 115.5], [264, 149]]) {   // Flutlichtmasten
    b.boxM(x, Q, z, 0.5, 20, 0.5, STEEL, 'c'); b.boxM(x, Q + 20, z, 3, 0.8, 1, 0x3a3f48, 'c'); b.boxM(x, Q + 19.8, z + 0.4, 2.6, 0.3, 0.3, 0xfff0c0, 'e');
  }
  if (L >= 6) {   // Dach-Schriftzug-Feld und Fahnen am Kai
    const { x0, x1, z0, z1 } = HALL;
    b.boxM((x0 + x1) / 2, Q + 9.7, (z0 + z1) / 2, x1 - x0 - 2, 0.1, 8, col);
    for (let k = 0; k < 4; k++) { const x = 238 + k * 8; b.boxM(x, Q, 198 - 1.2, 0.16, 8, 0.16, STEEL, 'c'); b.boxM(x + 1, Q + 6.4, 198 - 1.2, 2, 1.4, 0.06, k % 2 ? col : dk); }
  }
  if (L >= 8) {   // Maschinenhäuser aller Containerbrücken in deiner Farbe
    const C = NP.QUAYS.find((q) => q.id === 'container'), s = 1.15, H = 24;
    for (const x of [206, 226, 246, 264]) b.boxM(x, Q + H + 1.6, C.z1 - 6 - 12 * s, 5.2, 2.8, 4.8, col);
  }
}

/** Bewegte Teile: tick(time, hf, sailing, night) */
export function buildVestaDynamic(L, mats, col) {
  const group = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 64; const g2 = cv.getContext('2d');
  const gr = g2.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.8, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,.9)');
  g2.fillStyle = gr; g2.fillRect(0, 0, 16, 64); g2.clearRect(0, 0, 2, 64); g2.clearRect(14, 0, 2, 64);
  const wakeMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false });
  const B = VESTA_BERTH, yawB = Math.atan2(B.nose[0], B.nose[1]);
  // fremder Frachter: liegt immer am Kai, außer an deinen Abfahrtstagen
  const other = (() => { const v = new VB(); v.at(0, 0, 0, 0, 1); freighter(v, 3, 7); const m = v.build(mats); m.position.set(B.x, SEA, B.z); m.rotation.y = yawB; group.add(m); return m; })();
  let mine = null;
  if (L) {
    const cls = vestaShipClass(L), v = new VB(); v.at(0, 0, 0, 0, 1);
    const len = freighter(v, cls, 3), Bw = [8, 11, 13, 15][cls];
    v.box(0, 3.4, -2, Bw + 0.12, 0.6, [34, 48, 60, 74][cls] - 4.2, col);   // Streifen in deiner Farbe am Rumpf
    const g = new THREE.Group(); g.add(v.build(mats));
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(Bw, 1), wakeMat); wake.rotation.x = -Math.PI / 2; g.add(wake);
    const tv = new VB(); tv.at(0, 0, 0, 0, 1); tug(tv);
    const tugs = [0, 1].map(() => { const t = tv.build(mats); group.add(t); return t; });
    group.add(g); mine = { ...B, g, wake, len, tugs };
  }
  // Schnellboote: nachts von der Darsena um die Festungsinsel und am Westende des Wellenbrechers hinaus
  const boats = [];
  if (L >= 5) {
    const route = [[108, 104], [108, 128], [103, 146], [80, 160], [62, 196], [10, 222], [-36, 228], [-50, 250], [-80, 300]];
    const pts = []; for (let i = 0; i < route.length - 1; i++) { const a = route[i], c = route[i + 1], n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2); for (let k = 0; k < n; k++) pts.push([a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n]); }
    pts.push(route[route.length - 1]);
    for (let k = 0; k < (L >= 7 ? 3 : 2); k++) {
      const v = new VB(); v.at(0, 0, 0, 0, 1);
      v.box(0, -0.3, 0, 2.2, 1, 8, 0x1d2433); v.box(0, -0.2, 4.4, 1.4, 0.9, 1.4, 0x1d2433); v.box(0, 0.7, 0, 2.24, 0.25, 8.04, col);
      v.box(0, 0.7, -0.6, 1.6, 0.9, 2.2, 0x2a2f3a); v.box(0, 1.2, 0.8, 1.5, 0.7, 0.1, 0x5a7a8a, 'g', { tilt: -0.6 }); v.box(0, 0.2, -4.2, 0.6, 1.2, 0.6, 0x2a2a2a);
      const g = new THREE.Group(); g.add(v.build(mats));
      const wake = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1), wakeMat); wake.rotation.x = -Math.PI / 2; wake.scale.set(1, 18, 1); wake.position.set(0, 0.05, -13); g.add(wake);
      group.add(g); boats.push({ g, k });
    }
    boats.pts = pts;
  }
  function tick(time, hf, sailing, night = 0) {
    let away = false;
    if (mine) {
      const P = shipPose(mine, hf, sailing);
      mine.g.visible = !!P.vis; mine.tugs.forEach((t) => { t.visible = !!P.vis && !!P.tug; });
      if (P.vis) {
        away = true;
        mine.g.position.set(P.p[0], SEA + Math.sin(time * 0.6) * 0.05, P.p[1]); mine.g.rotation.y = P.yaw; mine.g.rotation.z = Math.sin(time * 0.5) * 0.006;
        const mv = Math.abs(P.move ?? 0), wl = 10 + mv * 30;
        mine.wake.visible = mv > 0.05; mine.wake.scale.set(1, wl, 1);
        mine.wake.position.set(0, 0.06, P.move > 0 ? -mine.len / 2 - wl / 2 + 2 : mine.len / 2 + wl / 2 - 2); mine.wake.rotation.z = P.move > 0 ? 0 : Math.PI;
        const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), sx = fz, sz = -fx;
        mine.tugs.forEach((t, k) => {
          const a = (k ? -1 : 1) * (mine.len / 2 - 4), off = 12 + Math.sin(time * 0.8 + k) * 0.6;
          t.position.set(P.p[0] + fx * a + sx * off, SEA + Math.sin(time * 1.3 + k) * 0.08, P.p[1] + fz * a + sz * off); t.rotation.y = P.yaw + (k ? 0.4 : -0.4);
        });
      }
    }
    other.visible = !away && !(sailing && hf >= 2 && hf < 22);   // an deinem Abfahrtstag ist der fremde Frachter weg
    other.position.y = SEA + Math.sin(time * 0.6 + 2) * 0.05;
    if (boats.length) {
      const P = boats.pts, n = P.length;
      // Fahrt 22–4 Uhr: jedes Boot fährt hinaus, wartet draußen und kommt zurück
      const h = hf >= 22 ? hf - 22 : hf < 4 ? hf + 2 : -1;
      for (const b of boats) {
        const u = h < 0 || !night ? -1 : ((h / 6) * 3 + b.k * 0.23) % 1;
        b.g.visible = u >= 0 && u < 0.8;
        if (!b.g.visible) continue;
        const out = u < 0.4, e = out ? u / 0.4 : (u - 0.4) / 0.4, d = (out ? e : 1 - e) * (n - 1);
        const i = Math.min(n - 2, Math.floor(d)), f = d - i, a = P[i], c = P[i + 1];
        b.g.position.set(a[0] + (c[0] - a[0]) * f, SEA + 0.2 + Math.sin(time * 4 + b.k) * 0.08, a[1] + (c[1] - a[1]) * f);
        b.g.rotation.y = Math.atan2((c[0] - a[0]) * (out ? 1 : -1), (c[1] - a[1]) * (out ? 1 : -1)); b.g.rotation.z = Math.sin(time * 3 + b.k) * 0.04;
      }
    }
  }
  return { group, tick };
}
