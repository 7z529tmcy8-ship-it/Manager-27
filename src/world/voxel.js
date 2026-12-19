// Voxel-Baukasten: Quader sammeln und je Materialgruppe zu EINEM Mesh zusammenfügen (wenige Draw-Calls).
// Modelle werden in Voxeln beschrieben (1 Voxel = 0,25 m): box(x, y, z, b, h, t, farbe, mat)
// x/z = Mitte, y = Unterkante. Gruppen: m = matt, g = Glas, c = Chrom, e = leuchtend.

import * as THREE from '../../vendor/three.module.min.js';

export const VOX = 0.25;
const colCache = new Map();
function col(hex) {
  let c = colCache.get(hex);
  if (!c) { const t = new THREE.Color(hex); c = [t.r, t.g, t.b]; colCache.set(hex, c); }
  return c;
}

// Verschiebung für alles, was gerade gebaut wird (Gebäude auf neuen Bauplatz setzen)
const SHIFT = { x: 0, z: 0 };
export const setShift = (dx = 0, dz = 0) => { SHIFT.x = dx; SHIFT.z = dz; };
// Farben je Welt umfärben (nur Quader, nicht das Gelände)
let CMAP = null;
export const setColorMap = (m) => { CMAP = m; };
/** Fenster: am Tag dunkles Glas, nachts leuchten sie in ihrer Eckfarbe (warm oder dunkel) – ohne echte Lichtquellen */
function windowMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1 });
  m.userData.night = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = m.userData.night;
    sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n  vec3 winLit = diffuseColor.rgb; diffuseColor.rgb = mix(vec3(0.03, 0.045, 0.065), winLit * 0.15, uNight);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += winLit * uNight * 1.15;');
  };
  return m;
}
export function makeMaterials() {
  return {
    m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0 }),
    g: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.72 }),
    c: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.85 }),
    e: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    w: windowMaterial(),
  };
}

// Flächen eines Einheitswürfels: Normale + 4 Ecken (gegen den Uhrzeigersinn von außen)
const FACES = [
  [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]],
  [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
  [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]],
  [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
];

export class VB {
  constructor() { this.parts = {}; this.at(0, 0, 0); }
  /** Ursprung (Meter), Drehung um y (Bogenmaß), Maßstab (Meter pro Einheit) */
  at(x, y, z, rot = 0, unit = VOX) { this.ox = x + SHIFT.x; this.oy = y; this.oz = z + SHIFT.z; this.cr = Math.cos(rot); this.sr = Math.sin(rot); this.u = unit; return this; }
  part(m) { return (this.parts[m] ??= { pos: [], nor: [], col: [], idx: [] }); }
  /** Quader in lokalen Einheiten; tilt = Neigung um x (Bogenmaß), yaw = eigene Drehung um y */
  box(x, y, z, w, h, d, color, mat = 'm', opt) {
    const P = this.part(mat), c = col(CMAP?.[color] ?? color), u = this.u;
    const tilt = opt?.tilt ?? 0, yaw = opt?.yaw ?? 0, noBottom = opt?.noBottom ?? true;
    const ct = Math.cos(tilt), st = Math.sin(tilt), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const shade = opt?.shade ?? 1;
    for (let f = 0; f < 6; f++) {
      if (f === 3 && noBottom && !tilt) continue;
      const [n, corners] = FACES[f];
      // Normale drehen: Neigung (x), eigene Drehung (y), Gesamt-Drehung (y)
      let nx = n[0], ny = n[1] * ct - n[2] * st, nz = n[1] * st + n[2] * ct;
      let tx = nx * cy + nz * sy; nz = -nx * sy + nz * cy; nx = tx;
      const wx = nx * this.cr + nz * this.sr, wz = -nx * this.sr + nz * this.cr;
      const base = P.pos.length / 3;
      for (const k of corners) {
        let lx = (k[0] - 0.5) * w, ly = k[1] * h, lz = (k[2] - 0.5) * d;
        const yy = ly * ct - lz * st, zz = ly * st + lz * ct; ly = yy; lz = zz;
        tx = lx * cy + lz * sy; lz = -lx * sy + lz * cy; lx = tx;
        lx += x; ly += y; lz += z;
        P.pos.push(this.ox + (lx * this.cr + lz * this.sr) * u, this.oy + ly * u, this.oz + (-lx * this.sr + lz * this.cr) * u);
        P.nor.push(wx, ny, wz);
        P.col.push(c[0] * shade, c[1] * shade, c[2] * shade);
      }
      P.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return this;
  }
  /** Quader direkt in Metern (Weltkoordinaten, ohne Ursprung) */
  boxM(x, y, z, w, h, d, color, mat = 'm', opt) {
    const s = [this.ox, this.oy, this.oz, this.cr, this.sr, this.u];
    this.at(0, 0, 0, 0, 1); this.box(x, y, z, w, h, d, color, mat, opt);
    [this.ox, this.oy, this.oz, this.cr, this.sr, this.u] = s; return this;
  }
  /** Einzelne Fläche in Weltmetern (4 Ecken gegen den Uhrzeigersinn von außen) */
  quad(v, n, color, mat = 'm', shade = 1) {
    const P = this.part(mat), c = col(color), base = P.pos.length / 3;
    for (const p of v) { P.pos.push(p[0], p[1], p[2]); P.nor.push(n[0], n[1], n[2]); P.col.push(c[0] * shade, c[1] * shade, c[2] * shade); }
    P.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    return this;
  }
  get empty() { return !Object.values(this.parts).some((p) => p.pos.length); }
  tris() { return Object.values(this.parts).reduce((a, p) => a + p.idx.length / 3, 0); }
  /** Fertige Meshes als Gruppe */
  build(mats, { shadow = true, receive = true } = {}) {
    const g = new THREE.Group();
    for (const [m, P] of Object.entries(this.parts)) {
      if (!P.pos.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(P.nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(P.col, 3));
      geo.setIndex(P.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(P.idx, 1) : new THREE.Uint16BufferAttribute(P.idx, 1));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mats[m]);
      mesh.castShadow = shadow && m !== 'e' && m !== 'g'; mesh.receiveShadow = receive;
      g.add(mesh);
    }
    return g;
  }
  /** Nur Geometrie (für Instanzen): alle Gruppen in eine, Farben bleiben */
  geometry() {
    const pos = [], nor = [], colr = [], idx = [];
    for (const P of Object.values(this.parts)) { const b = pos.length / 3; pos.push(...P.pos); nor.push(...P.nor); colr.push(...P.col); for (const i of P.idx) idx.push(i + b); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    geo.setIndex(idx); geo.computeBoundingSphere();
    return geo;
  }
}

export function disposeGroup(g) {
  g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } });
  g.removeFromParent();
}
