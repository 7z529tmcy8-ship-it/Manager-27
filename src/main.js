// Wellenjagd – Schritt 1: die Wasserwelt (noch ohne Boote und Verfolger).
// Feste 60-Hz-Spiellogik, getrennt vom Zeichnen. Kamera schräg von oben, folgt weich.

import * as THREE from '../vendor/three.module.min.js';
import { createWorld } from './world/gen.js';
import { BIOMES, BIOME_INDEX, MAPS } from './world/biomes.js';
import { TILES, TILE, CHUNK, CHUNK_M } from './world/tiles.js';
import { buildChunkMesh, disposeGroup, makeMaterials } from './world/chunks.js';
import { addBoxes, gullBody, gullWing, rgb } from './world/models.js';
import { mapColor } from './world/mapcolors.js';
import { seedFrom } from './rng.js';
import { BOATS, RARITY, getBoat } from './boats/boats.js';

// ---------- Einstellungen / Spielstand ----------
const SAVE = 'wj-welt-v1';
const params = new URLSearchParams(location.search);
const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVE) || '{}'); } catch { return {}; } })();
const state = {
  seed: params.has('seed') ? seedFrom(params.get('seed')) : saved.seed ?? 7,
  map: params.get('karte') || saved.map || 'gemischt',
};
const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify({ seed: state.seed, map: state.map, boat: saved.boat })); } catch { /* ohne Speicher */ } };

// ---------- Grafik ----------
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const lowEnd = (navigator.hardwareConcurrency ?? 8) <= 4;
renderer.setPixelRatio(Math.min(lowEnd ? 1.5 : 2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#8fd3ff');
scene.fog = new THREE.Fog('#a9ddff', 120, 330);
const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 900);
const hemi = new THREE.HemisphereLight('#bfe6ff', '#2a6a7a', 1.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4dc', 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(lowEnd ? 1024 : 2048, lowEnd ? 1024 : 2048);
const SH = 90;
Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 1, far: 400 });
sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);
const SUN_DIR = new THREE.Vector3(0.45, 0.85, 0.3).normalize();
const mats = makeMaterials();
mats.water.uniforms.uSunDir.value.copy(SUN_DIR);

// ---------- Welt + Chunks ----------
let world = createWorld(state.seed, state.map);
const chunks = new Map(); // key → { group, tris, ms }
const stats = { built: 0, msTotal: 0, msMax: 0, tris: 0 };
const VIEW_R = lowEnd ? 3 : 4;

function clearChunks() {
  for (const c of chunks.values()) { scene.remove(c.group); disposeGroup(c.group); }
  chunks.clear();
  Object.assign(stats, { built: 0, msTotal: 0, msMax: 0, tris: 0 });
}
function updateChunks(budgetMs = 8) {
  const ccx = Math.floor(cam.x / CHUNK_M), ccz = Math.floor(cam.z / CHUNK_M);
  // Fehlende Chunks, nächste zuerst
  const want = [];
  for (let dz = -VIEW_R; dz <= VIEW_R; dz++) for (let dx = -VIEW_R; dx <= VIEW_R; dx++) {
    if (dx * dx + dz * dz > (VIEW_R + 0.5) ** 2) continue;
    const key = `${ccx + dx},${ccz + dz}`;
    if (!chunks.has(key)) want.push([dx * dx + dz * dz, ccx + dx, ccz + dz, key]);
  }
  want.sort((a, b) => a[0] - b[0]);
  const t0 = performance.now();
  for (const [, cx, cz, key] of want) {
    if (performance.now() - t0 > budgetMs && stats.built > 0) break;
    const r = buildChunkMesh(world, cx, cz, mats);
    scene.add(r.group);
    chunks.set(key, r);
    stats.built++; stats.msTotal += r.ms; stats.msMax = Math.max(stats.msMax, r.ms);
  }
  // Entfernte Chunks abbauen
  for (const [key, c] of chunks) {
    const { cx, cz } = c.group.userData;
    if (Math.abs(cx - ccx) > VIEW_R + 1 || Math.abs(cz - ccz) > VIEW_R + 1) { scene.remove(c.group); disposeGroup(c.group); chunks.delete(key); }
  }
  stats.tris = 0;
  for (const c of chunks.values()) stats.tris += c.tris;
  return want.length;
}

// ---------- Möwen (kreisen über dem Wasser) ----------
const gullMat = mats.matt;
function gullMesh(make) { const b = {}; addBoxes(b, make(), { x: 0, y: 0, z: 0 }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.matt.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.matt.col, 3)); g.computeVertexNormals(); return g; }
const gullGeo = { body: gullMesh(gullBody), wing: gullMesh(gullWing) };
const gulls = Array.from({ length: 9 }, (_, i) => {
  const g = new THREE.Group();
  const body = new THREE.Mesh(gullGeo.body, gullMat);
  const l = new THREE.Mesh(gullGeo.wing, gullMat), r = new THREE.Mesh(gullGeo.wing, gullMat);
  r.scale.x = -1;
  g.add(body, l, r); g.scale.setScalar(0.9); body.castShadow = true;
  scene.add(g);
  return { g, l, r, a: i * 0.7, rad: 14 + (i % 3) * 9, h: 12 + (i % 4) * 3, sp: 0.35 + (i % 3) * 0.12, cx: 0, cz: 0 };
});

// ---------- Boot (Garage-Vorschau: schwimmt am Startpunkt, noch ohne Fahren) ----------
const boatState = { id: saved.boat || BOATS[0].id, x: 0, z: 0, heading: 0.4 };
let boatGroup = null;
function buildBoat(id) {
  if (boatGroup) { scene.remove(boatGroup); disposeGroup(boatGroup); }
  const bufs = {};
  addBoxes(bufs, getBoat(id).model(), { x: 0, y: 0, z: 0 });
  boatGroup = new THREE.Group();
  let tris = 0;
  for (const [name, b] of Object.entries(bufs)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, mats[name] ?? mats.matt);
    mesh.castShadow = name !== 'leuchten'; mesh.receiveShadow = true;
    boatGroup.add(mesh); tris += b.pos.length / 9;
  }
  boatGroup.userData.tris = tris;
  scene.add(boatGroup);
}
function placeBoat(x, z) { boatState.x = x; boatState.z = z; }
// Leerlauf-Blasen am Heck (die echte Heckwelle kommt mit der Fahr-Physik)
const bubbleGeo = new THREE.BoxGeometry(0.35, 0.12, 0.35);
const bubbleMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 });
const bubbles = Array.from({ length: 18 }, (_, i) => { const m = new THREE.Mesh(bubbleGeo, bubbleMat); scene.add(m); return { m, t: i / 18 }; });

// ---------- Kamera (schräg von oben, folgt weich) ----------
const cam = { x: 0, z: 0, dist: 70, yaw: 0.6, tx: 0, tz: 0, tdist: 70, tyaw: 0.6, shake: 0, pitch: 0.95 };
function spawn(biome = -1) {
  const p = world.findSpawn(0, 0, biome, true);
  cam.tx = cam.x = p.x * TILE; cam.tz = cam.z = p.z * TILE;
  placeBoat(cam.x, cam.z);
  for (const g of gulls) { g.cx = cam.x; g.cz = cam.z; }
}
spawn();

// ---------- Eingabe ----------
const keys = new Set();
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; keys.add(e.key.toLowerCase()); if (e.key === 'm') toggleMap(); });
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
const pointers = new Map();
let pinch0 = 0, dist0 = 0;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = cam.tdist; } });
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0) cam.tdist = clamp(dist0 * pinch0 / d, 25, 160); return; }
  // Ziehen verschiebt die Karte (in Kamera-Richtung)
  const k = cam.dist / innerHeight * 1.6;
  const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
  cam.tx -= (dx * c + dy * s) * k; cam.tz -= (-dx * s + dy * c) * k;
});
const up = (e) => { pointers.delete(e.pointerId); pinch0 = 0; };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); cam.tdist = clamp(cam.tdist * (1 + Math.sign(e.deltaY) * 0.12), 25, 160); }, { passive: false });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- Logik (fest 60 Hz) ----------
const STEP = 1 / 60;
let simTime = 0;
function logic(dt) {
  simTime += dt;
  const sp = cam.dist * 0.9 * dt;
  const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
  let mx = 0, mz = 0;
  if (keys.has('w') || keys.has('arrowup')) mz -= 1;
  if (keys.has('s') || keys.has('arrowdown')) mz += 1;
  if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
  if (keys.has('d') || keys.has('arrowright')) mx += 1;
  if (keys.has('q')) cam.tyaw += 1.6 * dt;
  if (keys.has('e')) cam.tyaw -= 1.6 * dt;
  cam.tx += (mx * c + mz * s) * sp; cam.tz += (-mx * s + mz * c) * sp;
  // weiches Folgen
  const f = 1 - Math.exp(-dt * 6);
  cam.x += (cam.tx - cam.x) * f; cam.z += (cam.tz - cam.z) * f;
  cam.dist += (cam.tdist - cam.dist) * f; cam.yaw += (cam.tyaw - cam.yaw) * f;
  // Möwen
  for (const g of gulls) {
    g.a += g.sp * dt;
    if (Math.hypot(g.cx - cam.x, g.cz - cam.z) > 140) { g.cx = cam.x; g.cz = cam.z; }
  }
}

// ---------- Himmel/Nebel/Licht je Landschaft (weich) ----------
const cur = { sky: new THREE.Color(), fog: new THREE.Color(), sun: new THREE.Color(), hs: new THREE.Color(), hg: new THREE.Color(), near: 120, far: 330, sunI: 2.5, hemiI: 1.1 };
const tmp = new THREE.Color();
let lastTileInfo = null;
function updateAtmosphere(f) {
  const t = world.tile(cam.x / TILE, cam.z / TILE);
  lastTileInfo = t;
  const tgt = { sky: [0, 0, 0], fog: [0, 0, 0], sun: [0, 0, 0], hs: [0, 0, 0], hg: [0, 0, 0], near: 0, far: 0, sunI: 0, hemiI: 0 };
  t.w.forEach((w, i) => {
    if (w < 0.01) return;
    const b = BIOMES[i];
    for (const [k, hex] of [['sky', b.sky], ['fog', b.fog], ['sun', b.sun], ['hs', b.hemiSky], ['hg', b.hemiGround]]) { const c = rgb(hex); tgt[k][0] += c[0] * w; tgt[k][1] += c[1] * w; tgt[k][2] += c[2] * w; }
    tgt.near += b.fogNear * w; tgt.far += b.fogFar * w; tgt.sunI += b.sunI * w; tgt.hemiI += b.hemiI * w;
  });
  for (const k of ['sky', 'fog', 'sun', 'hs', 'hg']) { tmp.setRGB(...tgt[k], THREE.SRGBColorSpace); cur[k].lerp(tmp, f); }
  for (const k of ['near', 'far', 'sunI', 'hemiI']) cur[k] += (tgt[k] - cur[k]) * f;
  scene.background.copy(cur.sky);
  scene.fog.color.copy(cur.fog);
  const zoomFar = 1 + (cam.dist - 70) / 140;
  scene.fog.near = cur.near * zoomFar; scene.fog.far = cur.far * zoomFar;
  sun.color.copy(cur.sun); sun.intensity = cur.sunI;
  hemi.color.copy(cur.hs); hemi.groundColor.copy(cur.hg); hemi.intensity = cur.hemiI;
  mats.water.uniforms.uSky.value.copy(cur.sky);
  mats.water.uniforms.uSunColor.value.copy(cur.sun);
}

// ---------- Zeichnen ----------
function render() {
  const pitch = cam.pitch; // ~54° von oben
  const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
  const hz = Math.cos(pitch) * cam.dist, hy = Math.sin(pitch) * cam.dist;
  camera.position.set(cam.x + s * hz, hy, cam.z + c * hz);
  camera.lookAt(cam.x, 0, cam.z);
  sun.position.set(cam.x + SUN_DIR.x * 150, SUN_DIR.y * 150, cam.z + SUN_DIR.z * 150);
  sun.target.position.set(cam.x, 0, cam.z);
  mats.water.uniforms.uTime.value = simTime;
  if (boatGroup) {
    const b = getBoat(boatState.id);
    boatGroup.position.set(boatState.x, Math.sin(simTime * 1.3) * 0.12 - 0.05, boatState.z);
    boatGroup.rotation.set(Math.sin(simTime * 0.9) * 0.025, boatState.heading, Math.sin(simTime * 1.1 + 1) * 0.035, 'YXZ');
    const sx = Math.sin(boatState.heading), sz = Math.cos(boatState.heading), back = b.length * 0.42;
    for (const p of bubbles) {
      p.t = (p.t + 0.004) % 1;
      const d = back + p.t * 4, side = Math.sin(p.t * 40 + p.m.id) * 1.6 * p.t;
      p.m.position.set(boatState.x - sx * d + sz * side, 0.1, boatState.z - sz * d - sx * side);
      p.m.scale.setScalar(1 + p.t * 2.5); p.m.visible = b.wake;
    }
  }
  for (const g of gulls) {
    const x = g.cx + Math.cos(g.a) * g.rad, z = g.cz + Math.sin(g.a) * g.rad;
    g.g.position.set(x, g.h + Math.sin(simTime * 0.8 + g.a) * 1.5, z);
    g.g.rotation.y = -g.a;
    const flap = Math.sin(simTime * 7 + g.rad) * 0.5;
    g.l.rotation.z = flap; g.r.rotation.z = -flap;
  }
  renderer.render(scene, camera);
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- Schleife ----------
let last = performance.now(), acc = 0, frames = 0, fpsT = last, fps = 60, hudT = 0;
const frameMs = [];
function loop(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now;
  frameMs.push(dt * 1000); if (frameMs.length > 120) frameMs.shift();
  acc += dt;
  while (acc >= STEP) { logic(STEP); acc -= STEP; }
  updateChunks();
  updateAtmosphere(1 - Math.exp(-dt * 2));
  render();
  frames++;
  if (now - fpsT > 500) { fps = frames * 1000 / (now - fpsT); frames = 0; fpsT = now; }
  if (now - hudT > 150) { hudT = now; updateHud(); }
  requestAnimationFrame(loop);
}
// Erstes Bild: nahe Chunks sofort bauen
updateChunks(1e9);
cur.sky.set(BIOMES[0].sky); updateAtmosphere(1);
requestAnimationFrame(loop);

// ---------- Oberfläche ----------
const $ = (id) => document.getElementById(id);
const mapSel = $('map-list');
for (const m of MAPS) {
  const b = document.createElement('button');
  b.className = 'chip'; b.textContent = m.name; b.dataset.id = m.id;
  b.onclick = () => { state.map = m.id; persist(); rebuild(); };
  mapSel.append(b);
}
const tpList = $('tp-list');
for (const bm of BIOMES) {
  const b = document.createElement('button');
  b.className = 'chip'; b.textContent = bm.name;
  b.onclick = () => teleportBiome(bm.id);
  tpList.append(b);
}
const garage = $('garage');
for (const bt of BOATS) {
  const st = bt.stats;
  const el = document.createElement('button');
  el.className = 'boatcard'; el.dataset.id = bt.id;
  el.innerHTML = `<i style="background:${bt.color}"></i><span><b>${bt.name}</b><small>${bt.kind} · ${RARITY[bt.rarity].name}${RARITY[bt.rarity].price ? ` · ${RARITY[bt.rarity].price} Münzen` : ''}</small><small>${bt.special.text}</small><small>Tempo ${st.maxSpeed} m/s · Leben ${st.hp} · Masse ${String(st.mass).replace('.', ',')}</small></span>`;
  el.onclick = () => { boatState.id = bt.id; try { localStorage.setItem(SAVE, JSON.stringify({ seed: state.seed, map: state.map, boat: bt.id })); } catch { /* egal */ } buildBoat(bt.id); cam.tx = boatState.x; cam.tz = boatState.z; cam.tdist = 35; };
  garage.append(el);
}
buildBoat(boatState.id);
$('seed').value = state.seed;
$('seed-go').onclick = () => { state.seed = seedFrom($('seed').value || '7'); const garage = $('garage');
for (const bt of BOATS) {
  const st = bt.stats;
  const el = document.createElement('button');
  el.className = 'boatcard'; el.dataset.id = bt.id;
  el.innerHTML = `<i style="background:${bt.color}"></i><span><b>${bt.name}</b><small>${bt.kind} · ${RARITY[bt.rarity].name}${RARITY[bt.rarity].price ? ` · ${RARITY[bt.rarity].price} Münzen` : ''}</small><small>${bt.special.text}</small><small>Tempo ${st.maxSpeed} m/s · Leben ${st.hp} · Masse ${String(st.mass).replace('.', ',')}</small></span>`;
  el.onclick = () => { boatState.id = bt.id; try { localStorage.setItem(SAVE, JSON.stringify({ seed: state.seed, map: state.map, boat: bt.id })); } catch { /* egal */ } buildBoat(bt.id); cam.tx = boatState.x; cam.tz = boatState.z; cam.tdist = 35; };
  garage.append(el);
}
buildBoat(boatState.id);
$('seed').value = state.seed; persist(); rebuild(); };
$('seed-rnd').onclick = () => { state.seed = Math.floor(Math.random() * 1e6); const garage = $('garage');
for (const bt of BOATS) {
  const st = bt.stats;
  const el = document.createElement('button');
  el.className = 'boatcard'; el.dataset.id = bt.id;
  el.innerHTML = `<i style="background:${bt.color}"></i><span><b>${bt.name}</b><small>${bt.kind} · ${RARITY[bt.rarity].name}${RARITY[bt.rarity].price ? ` · ${RARITY[bt.rarity].price} Münzen` : ''}</small><small>${bt.special.text}</small><small>Tempo ${st.maxSpeed} m/s · Leben ${st.hp} · Masse ${String(st.mass).replace('.', ',')}</small></span>`;
  el.onclick = () => { boatState.id = bt.id; try { localStorage.setItem(SAVE, JSON.stringify({ seed: state.seed, map: state.map, boat: bt.id })); } catch { /* egal */ } buildBoat(bt.id); cam.tx = boatState.x; cam.tz = boatState.z; cam.tdist = 35; };
  garage.append(el);
}
buildBoat(boatState.id);
$('seed').value = state.seed; persist(); rebuild(); };
$('btn-map').onclick = () => toggleMap();
$('btn-menu').onclick = () => $('panel').classList.toggle('open');
$('map-close').onclick = () => toggleMap(false);

function teleportBiome(id) {
  const idx = BIOME_INDEX[id];
  // Suche spiralförmig um den aktuellen Ort
  const p = world.findSpawn(Math.round(cam.x / TILE), Math.round(cam.z / TILE), idx, true);
  cam.tx = cam.x = p.x * TILE; cam.tz = cam.z = p.z * TILE;
}
function rebuild() {
  world = createWorld(state.seed, state.map);
  clearChunks();
  spawn();
  updateChunks(1e9);
  markMap();
  if (!$('map').hidden) drawMap();
}
function markMap() { for (const b of mapSel.children) b.classList.toggle('active', b.dataset.id === state.map); }
markMap();

function updateHud() {
  const t = lastTileInfo;
  if (!t) return;
  const avg = stats.built ? stats.msTotal / stats.built : 0;
  $('hud-biome').textContent = BIOMES[t.dom].name;
  $('hud-tile').textContent = TILES[t.t].name + (t.bridge ? ' · Brücke' : '') + (t.flow ? ' · Strömung' : '');
  $('hud-pos').textContent = `${Math.round(cam.x)} | ${Math.round(cam.z)} m`;
  $('perf').textContent = `${fps.toFixed(0)} FPS · ${chunks.size} Chunks · Ø ${avg.toFixed(1)} ms/Chunk (max ${stats.msMax.toFixed(0)}) · ${(stats.tris / 1000).toFixed(0)}k Dreiecke`;
}

// ---------- Draufsicht (2D) ----------
const mapCanvas = $('map-canvas');
const MAP_TILES = 320;
function drawMap() {
  const ctx = mapCanvas.getContext('2d');
  mapCanvas.width = MAP_TILES; mapCanvas.height = MAP_TILES;
  const img = ctx.createImageData(MAP_TILES, MAP_TILES);
  const cx = Math.round(cam.x / TILE), cz = Math.round(cam.z / TILE);
  for (let j = 0; j < MAP_TILES; j++) for (let i = 0; i < MAP_TILES; i++) {
    const c = mapColor(world.tile(cx - MAP_TILES / 2 + i, cz - MAP_TILES / 2 + j));
    const o = (j * MAP_TILES + i) * 4;
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.fillStyle = '#ffe14d';
  ctx.beginPath(); ctx.arc(MAP_TILES / 2, MAP_TILES / 2, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  mapCanvas.dataset.cx = cx; mapCanvas.dataset.cz = cz;
}
function toggleMap(force) {
  const el = $('map');
  const show = force ?? el.hidden;
  el.hidden = !show;
  if (show) drawMap();
}
mapCanvas.addEventListener('click', (e) => {
  const r = mapCanvas.getBoundingClientRect();
  const i = (e.clientX - r.left) / r.width * MAP_TILES, j = (e.clientY - r.top) / r.height * MAP_TILES;
  cam.tx = cam.x = (Number(mapCanvas.dataset.cx) - MAP_TILES / 2 + i) * TILE;
  cam.tz = cam.z = (Number(mapCanvas.dataset.cz) - MAP_TILES / 2 + j) * TILE;
  toggleMap(false);
});

// ---------- Test-Zugang für automatische Tests ----------
window.__wj = {
  get world() { return world; }, cam, stats, chunks,
  view(x, z, dist = cam.tdist, yaw = cam.tyaw, pitch = 0.95) { cam.x = cam.tx = x; cam.z = cam.tz = z; cam.dist = cam.tdist = dist; cam.yaw = cam.tyaw = yaw; cam.pitch = pitch; },
  boat: boatState, boatTris: () => boatGroup?.userData.tris ?? 0, placeBoat,
  teleport: teleportBiome,
  setMap(id, seed) { if (seed !== undefined) state.seed = seed; state.map = id; rebuild(); },
  pending: () => updateChunks(0),
  fps: () => fps, frameMs: () => [...frameMs],
};

// Offline-fähig (installierbare Web-App)
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
