// Anbau-Technik sichtbar: Sprinkler mit Wasserfontänen und Regenbogen, Erntemaschinen, Hasch-Linien, Markenschilder.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import * as M from './models.js';
import { HASH_LINES, HASH_ORDER } from '../sim/data.js';
import { signTexture } from './brand.js';

// ---------- Sprinkler ----------
let _drop = null;
function dropTex() {
  if (_drop) return _drop;
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(200,235,255,.8)'); gr.addColorStop(1, 'rgba(200,235,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  return (_drop = new THREE.CanvasTexture(c));
}
/** heads: [{x, y, z, R}] – Wasser-Partikel als Punktwolke, dazu Regenbögen über einigen Feldern */
export function buildSprinklers(level, fields, mats) {
  const group = new THREE.Group();
  const heads = [], bows = [];
  const b = new VB();
  for (const r of fields) {
    const n = level >= 4 ? 4 : level, R = Math.min(r.w, r.d) * (0.28 + level * 0.06);
    const pos = n === 1 ? [[0, 0]] : n === 2 ? [[-0.25, 0], [0.25, 0]] : n === 3 ? [[-0.3, 0], [0, 0], [0.3, 0]] : [[-0.25, -0.22], [0.25, -0.22], [-0.25, 0.22], [0.25, 0.22]];
    for (const [fx, fz] of pos) {
      const x = r.x + fx * r.w, z = r.z + fz * r.d, y = r.y + (r.lift ?? 0);
      b.boxM(x, y, z, 0.16, 2.5, 0.16, 0x7a7a72, 'c');
      b.boxM(x, y + 2.5, z, 0.4, 0.22, 0.4, level >= 3 ? 0xd8b04a : 0x9a9a92, 'c');
      b.boxM(x, y + 2.72, z, 0.12, 0.2, 0.5, 0x3a6ab0, 'c');
      heads.push({ x, y: y + 2.85, z, R: n === 1 ? R : R * 0.8, ph: heads.length * 1.7 });
    }
    if (level >= 3) b.boxM(r.x, r.y + 0.05, r.z, r.w * 0.8, 0.12, 0.12, 0x3a6ab0, 'c');
    if (level >= 4 && bows.length < 6 && fields.indexOf(r) % 2 === 0) bows.push(r);
  }
  if (heads.length) group.add(b.build(mats));
  const P = level >= 5 ? 90 : level >= 3 ? 60 : 44, N = heads.length * P;
  const geo = new THREE.BufferGeometry(), arr = new Float32Array(N * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xc8ecff, map: dropTex(), size: 0.62, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }));
  pts.frustumCulled = false; group.add(pts);
  // Regenbogen: sieben Bänder als halbe Ringe, leicht durchsichtig
  const COLS = [0xff3b3b, 0xff8a2a, 0xffe03a, 0x46c46e, 0x3fb8e8, 0x4a5aff, 0xb469ff];
  const rainbow = new THREE.Group();
  for (const r of bows) {
    const R0 = Math.max(3, r.w * 0.42);
    COLS.forEach((c, i) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(R0 - i * 0.22, 0.12, 4, 40, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.38, depthWrite: false, toneMapped: false }));
      m.position.set(r.x, r.y + 0.2, r.z + r.d / 2 + 0.4); rainbow.add(m);
    });
  }
  group.add(rainbow);
  // Stufe 6 Regenmacher: kleine Wolken über den Feldern, aus denen es regnet
  const clouds = [], rainN = level >= 6 ? Math.min(10, fields.length) * 50 : 0, rainArr = new Float32Array(rainN * 3), rainGeo = new THREE.BufferGeometry();
  if (rainN) {
    const cb = new VB();
    fields.slice(0, 10).forEach((r, i) => {
      const y = r.y + 13.5 + (i % 3) * 0.6;
      for (const [dx, dy, dz, w, h] of [[0, 0, 0, 3.2, 1.2], [-1.8, -0.2, 0.6, 2.2, 1], [1.9, -0.1, -0.4, 2.4, 1.1], [0.4, 0.9, 0.2, 2.2, 1], [-0.9, 0.6, -0.8, 1.6, 0.9], [1.2, 0.7, 0.9, 1.5, 0.8], [-2.8, -0.3, -0.5, 1.2, 0.7], [2.9, -0.2, 0.7, 1.3, 0.7]])
        cb.boxM(r.x + dx, y + dy, r.z + dz, w, h, w * 0.85, dy > 0.5 ? 0xffffff : dy < 0 ? 0xdfe6ee : 0xf2f6fa);
      clouds.push({ r, y });
    });
    group.add(cb.build(mats));
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainArr, 3));
    const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0x9fdcff, size: 0.28, transparent: true, opacity: 0.8, depthWrite: false })); rain.frustumCulled = false; group.add(rain);
  }
  function tick(time, hour) {
    // Fontänen: jeder Tropfen fliegt im Bogen nach außen, die Düse dreht sich langsam
    let k = 0;
    for (const h of heads) {
      const spin = time * 1.3 + h.ph;
      for (let i = 0; i < P; i++, k++) {
        const ph = (time * 0.9 + i / P + h.ph * 0.13) % 1, a = spin + (i % 3) * (Math.PI * 2 / 3) + ((i >> 2) % 2) * 0.12;
        const d = ph * h.R;
        arr[k * 3] = h.x + Math.cos(a) * d; arr[k * 3 + 1] = h.y + Math.sin(ph * Math.PI) * (1.4 + h.R * 0.15) - ph * ph * 2.2; arr[k * 3 + 2] = h.z + Math.sin(a) * d;
      }
    }
    geo.attributes.position.needsUpdate = true;
    if (rainN) { let q = 0; for (const c of clouds) for (let i = 0; i < 50; i++, q++) { const ph = (time * 0.8 + i * 0.137) % 1, sx = ((i * 7919) % 100) / 100 - 0.5, sz = ((i * 104729) % 100) / 100 - 0.5; rainArr[q * 3] = c.r.x + sx * 6; rainArr[q * 3 + 1] = c.y - ph * (c.y - c.r.y); rainArr[q * 3 + 2] = c.r.z + sz * 4; } rainGeo.attributes.position.needsUpdate = true; }
    rainbow.visible = hour >= 7 && hour <= 18;
  }
  return { group, tick };
}

// ---------- Erntemaschinen ----------
function combine(b, body, header) {
  b.box(0, 2, 0, 12, 9, 22, body);                       // Rumpf
  b.box(0, 11, -4, 10, 1, 12, body);                     // Dach
  b.box(0, 11, 6, 8, 6, 7, body); b.box(0, 12, 9.6, 7, 4, 0.3, 0x8fb4c8, 'g'); // Kabine mit Scheibe
  b.box(0, 17, 6, 9, 0.6, 8, 0x2a2a2a);
  b.box(0, 1, 14, 32, 3, 5, header); b.box(0, 4, 13, 32, 0.6, 2, 0x5a5a5a, 'c'); // Schneidwerk
  for (let x = -14; x <= 14; x += 3.5) b.box(x, 1, 16.8, 0.6, 1.6, 1.4, 0xc0c0b8, 'c');
  b.box(7, 14, -4, 2, 2, 14, body);   // Abtankrohr
  b.box(6.5, 0, 6, 2.4, 7, 7, 0x2a2a2a); b.box(-6.5, 0, 6, 2.4, 7, 7, 0x2a2a2a);
  b.box(6, 0, -7, 2, 5, 5, 0x2a2a2a); b.box(-6, 0, -7, 2, 5, 5, 0x2a2a2a);
  b.box(0, 9, -11.2, 6, 1, 0.3, 0xffa030, 'e');
}
function drone(b, x, z, col) {
  b.box(x, 0, z, 3, 1.2, 3, col); b.box(x, -0.6, z, 2, 0.6, 2, 0x2a2a2a);
  for (const [dx, dz] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) { b.box(x + dx / 2, 0.4, z + dz / 2, 0.4, 0.4, 3.4, 0x3a3a3a, 'm', { yaw: Math.atan2(dx, dz) }); b.box(x + dx, 1, z + dz, 2.6, 0.15, 0.4, 0xd8d8d8, 'c'); }
  b.box(x, 1.3, z, 0.5, 0.3, 0.5, 0x3fe86a, 'e');
}
/** Ernte-Roboter: läuft auf zwei Beinen durchs Feld, Greifarme, leuchtende Augen */
function robot(b, x, z) {
  b.box(x, 4, z, 5, 5, 3.4, 0xe8eef2); b.box(x, 9, z, 3.4, 2.6, 2.6, 0xe8eef2); b.box(x, 9.8, z + 1.35, 2.4, 0.6, 0.1, 0x3fe0ff, 'e');
  for (const s of [-1.6, 1.6]) { b.box(x + s, 0, z, 1.2, 4, 1.4, 0x5a6068); b.box(x + s * 2, 5, z + 1, 0.8, 0.8, 3.4, 0x5a6068); b.box(x + s * 2, 5, z + 2.8, 1.2, 1.2, 0.6, 0xf4b23a); }
  b.box(x, 4.5, z - 2.4, 3, 3.6, 1.4, 0x6a8a3a); b.box(x, 11.6, z, 0.3, 1.4, 0.3, 0x5a6068); b.box(x, 13, z, 0.6, 0.6, 0.6, 0xff3a3a, 'e');
}
function machineModel(level) {
  const b = new VB(); b.at(0, 0, 0, 0);
  if (level === 1) { M.donkeyCart(b); for (let k = 0; k < 3; k++) b.box(-1 + k, 5.5, -2 + (k % 2), 1.6, 1.2, 1.6, 0x6a8a3a); }
  else if (level === 2) { b.at(0, 0, 6, 0); M.tractor(b, 0xb83a2a); b.at(0, 0, -8, 0); b.box(0, 2, 0, 9, 4, 12, 0x8a6440); b.box(0, 6, 0, 8, 2, 11, 0x6a8a3a); b.box(4.5, 0, 0, 1, 3, 3, 0x2a2a2a); b.box(-4.5, 0, 0, 1, 3, 3, 0x2a2a2a); b.box(0, 3, 7, 0.6, 0.6, 4, 0x3a3a3a); }
  else if (level === 3) combine(b, 0x6a9a3a, 0xd8b04a);
  else if (level === 4) { combine(b, 0xc0392b, 0x2a2a2a); b.box(0, 17.6, 6, 2, 0.8, 1, 0xffa030, 'e'); b.box(0, 2, -14, 12, 6, 6, 0xc0392b); }
  else if (level === 5) { drone(b, -8, 0, 0xf2f2f2); drone(b, 0, 6, 0xd8b04a); drone(b, 8, 0, 0xf2f2f2); }
  else if (level === 6) { for (const x of [-9, 0, 9]) robot(b, x, x === 0 ? 3 : 0); }
  else { for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; drone(b, Math.cos(a) * 10, Math.sin(a) * 6, k % 2 ? 0xe8b84a : 0xf2f2f2); } drone(b, 0, 0, 0xe8b84a); }
  return b;
}
/** Bis zu drei Maschinen gleichzeitig, jede fährt mit der Ernte-Welle über ihr Feld */
export function buildHarvesters(level, mats) {
  const group = new THREE.Group(), pool = [];
  const proto = machineModel(level).build(mats);
  for (let i = 0; i < 3; i++) { const g = i ? proto.clone(true) : proto; g.visible = false; group.add(g); pool.push(g); }
  // Parkplatz: eine Maschine steht sichtbar neben der Werkstatt, solange nicht geerntet wird
  const park = proto.clone(true); group.add(park);
  function tick(anims, rects, time, parkAt) {
    let u = 0;
    for (let ri = 0; ri < anims.length && u < pool.length; ri++) {
      const a = anims[ri]; if (!a) continue;
      const r = rects[ri], g = pool[u++], p = Math.min(1.2, Math.max(-0.2, a.t / a.dur * 1.15 - 0.05));
      g.visible = true;
      g.position.set(r.x - r.w / 2 + p * r.w + 1.2, (r.y ?? 2) + (level === 5 || level === 7 ? 3.2 + Math.sin(time * 6) * 0.15 : level === 6 ? Math.abs(Math.sin(time * 5)) * 0.25 : 0), r.z);
      g.rotation.set(0, Math.PI / 2, level === 1 || level === 2 ? Math.sin(time * 9) * 0.015 : 0);
    }
    for (; u < pool.length; u++) pool[u].visible = false;
    park.visible = !!parkAt;
    if (parkAt) { park.position.set(parkAt.x, parkAt.y + (level === 5 || level === 7 ? 0.6 : 0), parkAt.z); park.rotation.set(0, parkAt.rot ?? 0, 0); }
  }
  return { group, tick };
}

// ---------- Hasch-Linien: Ausstellungspaletten neben der Presse ----------
export function hashDisplay(b, lines, x0, y, z0) {
  HASH_ORDER.forEach((id, i) => {
    if (!lines.includes(id)) return;
    const h = HASH_LINES[id], x = x0 + i * 2.4;
    b.boxM(x, y, z0, 2, 0.25, 1.6, 0x8a6440);
    for (let k = 0; k < 6; k++) b.boxM(x - 0.45 + (k % 2) * 0.9, y + 0.25 + Math.floor(k / 2) * 0.22, z0, 0.8, 0.2, 1.3, h.color, k >= 4 ? 'c' : 'm');
    b.boxM(x, y + 0.92, z0 - 0.5, 0.5, 0.3, 0.06, 0xd8b04a, 'c');
    // Wimpel in Linienfarbe
    b.boxM(x + 0.9, y, z0 + 0.7, 0.08, 2.2, 0.08, 0x5a5a5a, 'c'); b.boxM(x + 0.6, y + 1.8, z0 + 0.7, 0.6, 0.4, 0.04, h.color);
  });
}

// ---------- Markenschild ----------
/** Schild auf zwei Pfosten, Logo beidseitig. glow = leuchtet (Stufe 5) */
export function brandSign(s, mats, x, y, z, rot, scale = 1) {
  const g = new THREE.Group(), b = new VB(), W = 4.2 * scale, H = 2.1 * scale, top = 2.2 * scale;
  b.boxM(-W / 2 + 0.3, 0, 0, 0.22, top + H, 0.22, 0x3a3f48, 'c'); b.boxM(W / 2 - 0.3, 0, 0, 0.22, top + H, 0.22, 0x3a3f48, 'c');
  b.boxM(0, top - 0.12, 0, W + 0.3, H + 0.24, 0.16, 0x2a2f3a, 'c');
  if ((s.brand?.level ?? 0) >= 5) b.boxM(0, top + H + 0.12, 0, W + 0.3, 0.12, 0.2, 0xfff0b0, 'e');
  g.add(b.build(mats));
  const tex = signTexture(s.brand, s.company);
  const mat = (s.brand?.level ?? 0) >= 5 ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0x222222, emissiveMap: tex });
  const geo = new THREE.PlaneGeometry(W, H);
  const f = new THREE.Mesh(geo, mat); f.position.set(0, top + H / 2, 0.1); g.add(f);
  const bk = new THREE.Mesh(geo.clone(), mat); bk.position.set(0, top + H / 2, -0.1); bk.rotation.y = Math.PI; g.add(bk);
  g.position.set(x, y, z); g.rotation.y = rot;
  return g;
}
