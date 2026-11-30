// Chunks als Meshes: Land-Klötze (Schachbrett), Wasserfläche (Farbe je Tiefe, Schaum, Strömung), Deko.
// Pro Chunk wenige Meshes (eins pro Materialgruppe) – damit es auch auf dem iPad flüssig bleibt.

import * as THREE from '../../vendor/three.module.min.js';
import { BIOMES } from './biomes.js';
import { CHUNK, TILE, T, isWater } from './tiles.js';
import { MODELS, addBoxes, bridgeTile, pierTile, rgb } from './models.js';
import { hash2 } from '../rng.js';

const NB = BIOMES.length;
const BOTTOM = -2.2;
const pal = BIOMES.map((b) => ({
  land: b.land.map(rgb), beach: b.beach.map(rgb), shallow: rgb(b.shallow), deep: rgb(b.deep),
}));
const C = {
  fels: [rgb('#8c8d96'), rgb('#83848d')], kai: [rgb('#a7abb2'), rgb('#9da1a8')], strasse: [rgb('#4a4c55'), rgb('#44464e')],
  matsch: [rgb('#5d6a3a'), rgb('#566236')], erde: rgb('#7a5a3a'), sandSeite: rgb('#cdb57a'), kaiSeite: rgb('#80858c'), felsSeite: rgb('#70717a'),
  sandbank: rgb('#ead79c'), riff: rgb('#ff8a7a'), schilfW: rgb('#7f9c58'),
};

// ---------- Materialien (einmal, für alle Chunks) ----------
export function makeMaterials() {
  const m = {
    land: new THREE.MeshLambertMaterial({ vertexColors: true }),
    matt: new THREE.MeshLambertMaterial({ vertexColors: true }),
    lack: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05 }),
    // Ohne Umgebungsbild wirken echte Metalle schwarz – daher nur leicht metallisch, dafür glänzend
    glas: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.25 }),
    chrom: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.35 }),
    leuchten: new THREE.MeshBasicMaterial({ vertexColors: true }),
    sireneA: new THREE.MeshBasicMaterial({ vertexColors: true }),
    sireneB: new THREE.MeshBasicMaterial({ vertexColors: true }),
    rueck: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
  m.water = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() },
      uSunColor: { value: new THREE.Color('#fff4dc') }, uSky: { value: new THREE.Color('#8fd3ff') },
    }]),
    vertexShader: WATER_VS, fragmentShader: WATER_FS, fog: true,
  });
  return m;
}

const WATER_VS = /* glsl */`
uniform float uTime;
attribute vec3 color; attribute float aFoam; attribute vec2 aFlow;
varying vec3 vColor; varying float vFoam; varying vec2 vFlow; varying vec3 vWorld;
#include <fog_pars_vertex>
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  float wave = sin(wp.x * 0.35 + uTime * 1.4) * 0.07 + sin(wp.z * 0.28 - uTime * 1.1) * 0.07;
  wp.y += wave * (1.0 - aFoam * 0.8);
  vWorld = wp.xyz; vColor = color; vFoam = aFoam; vFlow = aFlow;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const WATER_FS = /* glsl */`
uniform float uTime; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform vec3 uSky;
varying vec3 vColor; varying float vFoam; varying vec2 vFlow; varying vec3 vWorld;
#include <fog_pars_fragment>
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec2 p = vWorld.xz; float t = uTime;
  vec2 g = vec2(cos(p.x * 0.35 + t * 1.4) * 0.025, cos(p.y * 0.28 - t * 1.1) * 0.02);
  g += (vec2(vn(p * 0.22 + t * 0.15), vn(p * 0.22 - t * 0.12 + 7.0)) - 0.5) * 0.35;
  g += (vec2(vn(p * 0.9 - t * 0.4), vn(p * 0.9 + t * 0.35 + 3.0)) - 0.5) * 0.12;
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 v = normalize(cameraPosition - vWorld);
  vec3 col = vColor * (0.82 + 0.25 * max(dot(n, uSunDir), 0.0));
  float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  col = mix(col, uSky, fr * 0.45);
  float spec = pow(max(dot(reflect(-uSunDir, n), v), 0.0), 90.0);
  col += uSunColor * spec * 0.8;
  col += step(0.992, vn(p * 2.3 + vec2(t * 0.7, -t * 0.5))) * 0.3; // Glitzern
  float fn = vn(p * 0.8 + vec2(t * 0.3, t * 0.2));
  float foam = smoothstep(0.45, 0.8, vFoam * (0.55 + fn * 0.75));
  float fl = length(vFlow);
  if (fl > 0.01) {
    vec2 d = vFlow / fl;
    float along = dot(p, d), across = dot(p, vec2(-d.y, d.x));
    float st = vn(vec2(across * 1.3, along * 0.22 - t * 3.5));
    foam = max(foam, smoothstep(0.62, 0.9, st) * min(1.0, fl));
  }
  col = mix(col, vec3(0.96, 0.99, 1.0), foam * 0.9);
  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}`;

// ---------- Hilfen ----------
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function blend(w, k, pick) {
  const out = [0, 0, 0];
  for (let i = 0; i < NB; i++) {
    const wi = w[k * NB + i];
    if (wi < 0.01) continue;
    const c = pick(pal[i]);
    out[0] += c[0] * wi; out[1] += c[1] * wi; out[2] += c[2] * wi;
  }
  return out;
}
function geom(pos, col, extra) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (extra) for (const [k, v, n] of extra) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  return g;
}

/** Einen Chunk als THREE.Group bauen. Gibt { group, tris, ms } zurück. */
export function buildChunkMesh(world, cx, cz, mats, broken) {
  const t0 = performance.now();
  const c = world.chunk(cx, cz);
  const ox = cx * CHUNK, oz = cz * CHUNK;
  const at = (lx, lz) => c.type[lz * CHUNK + lx];
  // Nachbar-Höhe (über Chunk-Grenzen): Land = h, Wasser/Steg = Boden
  const topAt = (x, z) => {
    const t = world.tileType(x, z);
    if (isWater(t) || t === T.STEG) return BOTTOM;
    const lx = x - ox, lz = z - oz;
    if (lx >= 0 && lx < CHUNK && lz >= 0 && lz < CHUNK) return c.h[lz * CHUNK + lx];
    return world.tile(x, z).h;
  };

  // ---------- Land ----------
  const lp = [], lc = [];
  const quad = (a, b, cc, d, col, shade, vary) => {
    for (const p of [a, b, cc, a, cc, d]) {
      lp.push(p[0], p[1], p[2]);
      const v = vary ? 1 + (hash2(Math.round(p[0] * 4), Math.round(p[2] * 4), 7) - 0.5) * 0.07 : 1;
      lc.push(col[0] * shade * v, col[1] * shade * v, col[2] * shade * v);
    }
  };
  for (let lz = 0; lz < CHUNK; lz++) {
    for (let lx = 0; lx < CHUNK; lx++) {
      const k = lz * CHUNK + lx, t = at(lx, lz);
      if (isWater(t) || t === T.STEG) continue;
      const x = ox + lx, z = oz + lz, h = c.h[k];
      const chk = (x + z) & 1;
      let top, side;
      if (t === T.FELS) { top = C.fels[chk]; side = C.felsSeite; }
      else if (t === T.KAI) { top = C.kai[chk]; side = C.kaiSeite; }
      else if (t === T.STRASSE) { top = C.strasse[chk]; side = C.erde; }
      else if (t === T.MATSCH) { top = lerp3(C.matsch[chk], blend(c.w, k, (p) => p.land[chk]), 0.3); side = C.erde; }
      else if (t === T.STRAND) { top = blend(c.w, k, (p) => p.beach[chk]); side = C.sandSeite; }
      else { top = blend(c.w, k, (p) => p.land[chk]); side = C.erde; }
      const x0 = x * TILE, x1 = x0 + TILE, z0 = z * TILE, z1 = z0 + TILE;
      quad([x0, h, z0], [x0, h, z1], [x1, h, z1], [x1, h, z0], top, 1, true);
      // Seiten nur, wo der Nachbar tiefer ist
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dx, dz] of nb) {
        const nh = topAt(x + dx, z + dz);
        if (nh >= h) continue;
        const sideCol = t === T.UFER && h - nh < 0.6 ? top : side;
        const sh = dx ? 0.8 : 0.7;
        if (dx === 1) quad([x1, h, z0], [x1, h, z1], [x1, nh, z1], [x1, nh, z0], sideCol, sh);
        if (dx === -1) quad([x0, h, z1], [x0, h, z0], [x0, nh, z0], [x0, nh, z1], sideCol, sh);
        if (dz === 1) quad([x1, h, z1], [x0, h, z1], [x0, nh, z1], [x1, nh, z1], sideCol, sh);
        if (dz === -1) quad([x0, h, z0], [x1, h, z0], [x1, nh, z0], [x0, nh, z0], sideCol, sh);
      }
    }
  }

  // ---------- Wasser: Gitter mit Farbe je Ecke (Mittel der vier Kacheln) ----------
  const wp = [], wc = [], wf = [], wfl = [];
  const N1 = CHUNK + 1;
  const vCol = new Array(N1 * N1), vFoam = new Float32Array(N1 * N1), vFlow = new Float32Array(N1 * N1 * 2);
  const tileColor = (x, z) => {
    // Farbe einer Wasser-Kachel; Land zählt als „flach“ (helle Ufer-Kante)
    const lx = x - ox, lz = z - oz;
    const inside = lx >= 0 && lx < CHUNK && lz >= 0 && lz < CHUNK;
    const info = inside ? null : world.tile(x, z);
    const k = inside ? lz * CHUNK + lx : -1;
    const t = inside ? c.type[k] : info.t;
    const depth = inside ? c.depth[k] : info.depth;
    const w = inside ? c.w : Float32Array.from(info.w);
    const kk = inside ? k : 0;
    const shallow = blend(w, kk, (p) => p.shallow), deep = blend(w, kk, (p) => p.deep);
    let col = lerp3(shallow, deep, Math.min(1, Math.pow(depth * 1.5, 0.8)));
    let foam = 0, fx = 0, fz = 0;
    if (!isWater(t)) { col = shallow; foam = 1; }
    else if (t === T.SANDBANK) { col = lerp3(col, C.sandbank, 0.7); foam = 0.35; }
    else if (t === T.RIFF) { col = lerp3(col, C.riff, 0.45); foam = 0.55; }
    else if (t === T.SCHILF) { col = lerp3(col, C.schilfW, 0.35); }
    else if (t === T.STROM) {
      if (inside) { fx = c.flow[k * 2]; fz = c.flow[k * 2 + 1]; } else if (info.flow) { [fx, fz] = info.flow; }
    }
    return { col, foam, fx, fz };
  };
  const cache = new Map();
  const tc = (x, z) => { const key = (x - ox + 1) * 64 + (z - oz + 1); let v = cache.get(key); if (!v) { v = tileColor(x, z); cache.set(key, v); } return v; };
  for (let vz = 0; vz < N1; vz++) for (let vx = 0; vx < N1; vx++) {
    const x = ox + vx, z = oz + vz;
    const s = [tc(x - 1, z - 1), tc(x, z - 1), tc(x - 1, z), tc(x, z)];
    const col = [0, 0, 0]; let foam = 0, fx = 0, fz = 0;
    for (const v of s) { col[0] += v.col[0] / 4; col[1] += v.col[1] / 4; col[2] += v.col[2] / 4; foam = Math.max(foam, v.foam * (v.foam === 1 ? 1 : 0.9)); fx += v.fx / 4; fz += v.fz / 4; }
    const i = vz * N1 + vx;
    vCol[i] = col; vFoam[i] = foam; vFlow[i * 2] = fx; vFlow[i * 2 + 1] = fz;
  }
  let anyWater = false;
  for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const t = at(lx, lz);
    if (!isWater(t) && t !== T.STEG) {
      // Wasser auch unter Land-Rändern? Nein – nur dort, wo ein Nachbar Wasser ist (verdeckt Lücken an der Küste)
      continue;
    }
    anyWater = true;
    const idx = [[lx, lz], [lx, lz + 1], [lx + 1, lz + 1], [lx, lz], [lx + 1, lz + 1], [lx + 1, lz]];
    // Eigene Kachelfarbe halb beimischen → klarere Kacheln (Klötzchen-Look), Ecken trotzdem weich
    const own = tc(ox + lx, oz + lz).col;
    for (const [vx, vz] of idx) {
      const i = vz * N1 + vx, v = vCol[i];
      wp.push((ox + vx) * TILE, 0, (oz + vz) * TILE);
      wc.push(v[0] * 0.7 + own[0] * 0.3, v[1] * 0.7 + own[1] * 0.3, v[2] * 0.7 + own[2] * 0.3); wf.push(vFoam[i]); wfl.push(vFlow[i * 2], vFlow[i * 2 + 1]);
    }
  }

  // ---------- Deko ----------
  // Feste Deko wird zu wenigen Meshes verschmolzen; Zerbrechliches (Bojen, Fischerboote, Schilf) kommt als
  // Instanzen, damit einzelne Teile beim Rammen verschwinden können.
  const bufs = {};
  const fixed = [], breakables = [], inst = new Map();
  c.deco.forEach((d, i) => {
    const make = MODELS[d.kind];
    if (!make) return;
    const wx = d.x * TILE, wz = d.z * TILE;
    if (BREAK_R[d.kind]) {
      const key = d.kind === 'buoy' ? `buoy${d.color}` : d.kind;
      const id = `${cx},${cz},${i}`;
      const b = { kind: d.kind, key, id, x: wx, z: wz, r: BREAK_R[d.kind] * d.s, rot: d.rot, s: d.s, broken: broken?.has(id) ?? false, slot: [] };
      breakables.push(b);
      if (!inst.has(key)) inst.set(key, []);
      inst.get(key).push(b);
      return;
    }
    if (FIXED_R[d.kind] && (d.fixed || d.kind === 'lighthouse')) fixed.push({ x: wx, z: wz, r: FIXED_R[d.kind] * d.s });
    addBoxes(bufs, make(d), { x: wx, y: d.y, z: wz }, d.rot, d.s, Math.floor(d.x * 7 + d.z * 13));
  });
  // Stege und Brücken pro Kachel
  for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const k = lz * CHUNK + lx, x = ox + lx, z = oz + lz;
    const at3 = { x: (x + 0.5) * TILE, y: 0, z: (z + 0.5) * TILE };
    if (c.type[k] === T.STEG) addBoxes(bufs, pierTile(c.h[k]), at3, 0, 1, k);
    if (c.bridge[k]) {
      const br = (dx, dz) => { const t = world.tile(x + dx, z + dz); return t.bridge || (!isWater(t.t) && t.t !== T.STEG); };
      addBoxes(bufs, bridgeTile({ n: !br(0, -1), s: !br(0, 1), w: !br(-1, 0), e: !br(1, 0) }), at3, 0, 1, k);
    }
  }

  // ---------- Zusammenbauen ----------
  const group = new THREE.Group();
  let tris = 0;
  if (lp.length) {
    const g = geom(lp, lc); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, mats.land); mesh.receiveShadow = true; mesh.castShadow = true;
    group.add(mesh); tris += lp.length / 9;
  }
  if (anyWater) {
    const g = geom(wp, wc, [['aFoam', wf, 1], ['aFlow', wfl, 2]]);
    const mesh = new THREE.Mesh(g, mats.water); mesh.renderOrder = -1;
    group.add(mesh); tris += wp.length / 9;
  }
  for (const [name, b] of Object.entries(bufs)) {
    const g = geom(b.pos, b.col); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, mats[name] ?? mats.matt);
    mesh.castShadow = name !== 'leuchten' && name !== 'rueck'; mesh.receiveShadow = name === 'matt' || name === 'lack';
    group.add(mesh); tris += b.pos.length / 9;
  }
  // Zerbrechliches als Instanzen (eine InstancedMesh je Art und Materialgruppe)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  for (const [key, list] of inst) {
    for (const part of kindParts(key)) {
      const im = new THREE.InstancedMesh(part.geo, mats[part.group] ?? mats.matt, list.length);
      im.castShadow = part.group !== 'leuchten';
      list.forEach((b, j) => {
        q.setFromAxisAngle(up, b.rot); sc.setScalar(b.broken ? 0 : b.s); pos.set(b.x, 0, b.z);
        im.setMatrixAt(j, m4.compose(pos, q, sc));
        b.slot.push({ mesh: im, index: j });
      });
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      group.add(im); tris += (part.geo.attributes.position.count / 3) * list.length;
    }
  }
  group.userData = { cx, cz };
  return { group, tris, ms: performance.now() - t0, fixed, breakables };
}

/** Zerbrechliches Teil verschwinden lassen (Instanz auf Größe 0) */
const zero = new THREE.Matrix4().makeScale(0, 0, 0);
export function hideBreakable(b) {
  b.broken = true;
  for (const { mesh, index } of b.slot) { mesh.setMatrixAt(index, zero); mesh.instanceMatrix.needsUpdate = true; }
}

// Kollisions-Radien (Meter, vor Skalierung)
const BREAK_R = { buoy: 1.1, fishboat: 2.6, reeds: 1.6 };
const FIXED_R = { rock: 3.2, lighthouse: 3, mangrove: 1.4 };

// Geometrie je zerbrechlicher Art einmal bauen (geteilt von allen Chunks)
const partsCache = new Map();
function kindParts(key) {
  let parts = partsCache.get(key);
  if (parts) return parts;
  const kind = key.startsWith('buoy') ? 'buoy' : key;
  const bufs = {};
  addBoxes(bufs, MODELS[kind]({ color: key === 'buoy1' ? 1 : 0 }), { x: 0, y: 0, z: 0 }, 0, 1, 3);
  parts = Object.entries(bufs).map(([group, b]) => {
    const g = geom(b.pos, b.col); g.computeVertexNormals(); g.userData.shared = true;
    return { group, geo: g };
  });
  partsCache.set(key, parts);
  return parts;
}

export function disposeGroup(group) {
  group.traverse((o) => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
}
