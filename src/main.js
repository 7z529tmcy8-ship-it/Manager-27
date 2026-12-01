// Wellenjagd – Verfolgungsjagd auf dem Wasser.
// Feste 60-Hz-Spiellogik, getrennt vom Zeichnen. Kamera schräg von oben hinter dem Boot, folgt weich, wackelt bei Aufprall.

import * as THREE from '../vendor/three.module.min.js';
import { createWorld } from './world/gen.js';
import { BIOMES, MAPS } from './world/biomes.js';
import { TILE, CHUNK_M } from './world/tiles.js';
import { buildChunkMesh, disposeGroup, hideBreakable, makeMaterials } from './world/chunks.js';
import { addBoxes, coinModel, gullBody, gullWing, policeModel, ringModel, rgb } from './world/models.js';
import { BOATS, RARITY, getBoat } from './boats/boats.js';
import { mountsOf, newRun, stepRun } from './game/run.js';
import { levelOf, levelProgress } from './game/police.js';
import { speedOf } from './game/physics.js';
import { createFx } from './game/fx.js';
import { loops, setSound, sfx, stopLoops, unlock } from './game/sound.js';
import { applyRun, loadSave, resetSave, storeSave } from './game/save.js';
import { CRATES, RARITY_COLOR, buyCrate, rollCrate } from './game/crates.js';
import { createCrateShow } from './game/crateShow.js';
import { BOAT_DISCOUNT, DEALS, EVENT, claimFree, countdown, dealState, eventActive, payDeal } from './game/event.js';

const save = loadSave();
const params = new URLSearchParams(location.search);
if (params.has('karte')) save.map = params.get('karte');
setSound(save.opts.sound);

// ---------- Grafik ----------
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
const lowEnd = (navigator.hardwareConcurrency ?? 8) <= 4;
renderer.setPixelRatio(Math.min(lowEnd ? 1.5 : 2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = save.opts.shadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#8fd3ff');
scene.fog = new THREE.Fog('#a9ddff', 120, 330);
const camera = new THREE.PerspectiveCamera(55, 1, 0.5, 900);
const hemi = new THREE.HemisphereLight('#bfe6ff', '#2a6a7a', 1.1);
const sun = new THREE.DirectionalLight('#fff4dc', 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(lowEnd ? 1024 : 2048, lowEnd ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 400 });
sun.shadow.bias = -0.0004;
scene.add(hemi, sun, sun.target);
const SUN_DIR = new THREE.Vector3(0.45, 0.85, 0.3).normalize();
const mats = makeMaterials();
// Spiegelung: kleine Himmel-Szene als Umgebungsbild, damit Chrom und Glas glänzen statt grau wirken
{
  const env = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 24, 12);
  const pos = geo.attributes.position, col = [];
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 50; const c = new THREE.Color(y > 0 ? '#bfe6ff' : '#2a6a8a').lerp(new THREE.Color('#ffffff'), Math.max(0, 1 - Math.abs(y) * 4) * 0.6); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  env.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sunBox = new THREE.Mesh(new THREE.BoxGeometry(14, 14, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 5.5) }));
  sunBox.position.set(22, 38, 14); sunBox.lookAt(0, 0, 0); env.add(sunBox);
  const pm = new THREE.PMREMGenerator(renderer);
  const envMap = pm.fromScene(env, 0.02).texture;
  for (const k of ['chrom', 'glas', 'lack']) mats[k].envMap = envMap;
  mats.chrom.metalness = 0.95; mats.chrom.roughness = 0.12;
  mats.glas.metalness = 0.6; mats.lack.envMapIntensity = 0.5;
}
mats.water.uniforms.uSunDir.value.copy(SUN_DIR);
const fx = createFx(scene, lowEnd);

// ---------- Welt + Chunks ----------
let world = null;
let broken = new Set();
const chunks = new Map();
const VIEW_R = lowEnd ? 3 : 4;
function setWorld(seed, mapId) {
  for (const c of chunks.values()) { scene.remove(c.group); disposeGroup(c.group); }
  chunks.clear(); broken = new Set();
  world = createWorld(seed, mapId);
}
function updateChunks(cx, cz, budgetMs = 7) {
  const ccx = Math.floor(cx / CHUNK_M), ccz = Math.floor(cz / CHUNK_M);
  const want = [];
  for (let dz = -VIEW_R; dz <= VIEW_R; dz++) for (let dx = -VIEW_R; dx <= VIEW_R; dx++) {
    if (dx * dx + dz * dz > (VIEW_R + 0.5) ** 2) continue;
    const key = `${ccx + dx},${ccz + dz}`;
    if (!chunks.has(key)) want.push([dx * dx + dz * dz, ccx + dx, ccz + dz, key]);
  }
  want.sort((a, b) => a[0] - b[0]);
  const t0 = performance.now();
  let built = 0;
  for (const [, x, z, key] of want) {
    if (built && performance.now() - t0 > budgetMs) break;
    const r = buildChunkMesh(world, x, z, mats, broken);
    scene.add(r.group); chunks.set(key, r); built++;
  }
  for (const [key, c] of chunks) {
    const { cx: x, cz: z } = c.group.userData;
    if (Math.abs(x - ccx) > VIEW_R + 1 || Math.abs(z - ccz) > VIEW_R + 1) { scene.remove(c.group); disposeGroup(c.group); chunks.delete(key); }
  }
  return want.length - built;
}
/** Hindernisse der geladenen Chunks um (x, z) */
function near(x, z) {
  const fixed = [], breakables = [];
  const ccx = Math.floor(x / CHUNK_M), ccz = Math.floor(z / CHUNK_M);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const c = chunks.get(`${ccx + dx},${ccz + dz}`);
    if (!c) continue;
    for (const f of c.fixed) if (Math.abs(f.x - x) < 40 && Math.abs(f.z - z) < 40) fixed.push(f);
    for (const b of c.breakables) if (!b.broken && Math.abs(b.x - x) < 40 && Math.abs(b.z - z) < 40) breakables.push(b);
  }
  return { fixed, breakables };
}

// ---------- Modelle → Meshes ----------
function meshFromBoxes(boxes, cast = true) {
  const bufs = {};
  addBoxes(bufs, boxes, { x: 0, y: 0, z: 0 });
  const g = new THREE.Group();
  for (const [name, b] of Object.entries(bufs)) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mats[name] ?? mats.matt);
    m.castShadow = cast && !['leuchten', 'sireneA', 'sireneB'].includes(name);
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}
const template = {
  streife: meshFromBoxes(policeModel('streife')), schnell: meshFromBoxes(policeModel('schnell')), kreuzer: meshFromBoxes(policeModel('kreuzer')),
  coin: meshFromBoxes(coinModel(), false), turbo: meshFromBoxes(ringModel('turbo'), false), repair: meshFromBoxes(ringModel('heil'), false),
};
const cloneOf = (t) => { const g = new THREE.Group(); for (const m of t.children) { const c = new THREE.Mesh(m.geometry, m.material); c.castShadow = m.castShadow; c.receiveShadow = true; g.add(c); } return g; };

// Eigenes Boot
let playerMesh = null, turretMeshes = [];
function setPlayerBoat(id) {
  if (playerMesh) scene.remove(playerMesh);
  const boat = getBoat(id);
  playerMesh = meshFromBoxes(boat.model());
  // Drehbare Teile (Bordgeschütze) als eigene Kind-Meshes am Drehpunkt
  turretMeshes = mountsOf(boat).map((m) => {
    const tm = meshFromBoxes(m.model());
    const [x, y, z] = m.at;
    tm.position.set(x * 0.25, y * 0.25, z * 0.25);
    tm.userData.rest = z >= 0 ? 0 : Math.PI;
    playerMesh.add(tm);
    return tm;
  });
  scene.add(playerMesh);
}
// Leuchtspur der Schüsse (kurz aufblitzende, gestreckte Klötzchen)
const tracerGeo = new THREE.BoxGeometry(0.12, 0.12, 1);
const tracerMat = new THREE.MeshBasicMaterial({ color: '#ffe680' });
const tracers = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(tracerGeo, tracerMat); m.visible = false; scene.add(m); return { m, life: 0 }; });
let tracerIdx = 0;
function tracer(x0, y0, z0, x1, z1) {
  const t = tracers[tracerIdx++ % tracers.length];
  const len = Math.hypot(x1 - x0, z1 - z0);
  t.m.position.set((x0 + x1) / 2, (y0 + 0.6) / 2, (z0 + z1) / 2);
  t.m.lookAt(x1, 0.6, z1);
  t.m.scale.set(1, 1, len);
  t.m.visible = true; t.life = 0.06;
}

// Möwen
const gullGeo = { body: meshFromBoxes(gullBody(), false).children[0].geometry, wing: meshFromBoxes(gullWing(), false).children[0].geometry };
const gulls = Array.from({ length: 8 }, (_, i) => {
  const g = new THREE.Group(), l = new THREE.Mesh(gullGeo.wing, mats.matt), r = new THREE.Mesh(gullGeo.wing, mats.matt);
  r.scale.x = -1; g.add(new THREE.Mesh(gullGeo.body, mats.matt), l, r); g.scale.setScalar(0.9); scene.add(g);
  return { g, l, r, a: i * 0.8, rad: 16 + (i % 3) * 10, h: 14 + (i % 4) * 3, sp: 0.35 + (i % 3) * 0.12, cx: 0, cz: 0 };
});

// ---------- Zustand ----------
let mode = 'menu';          // menu | play | pause | end | crate
let run = null;
let menuBoat = { x: 0, z: 0, heading: 0 };
const views = new Map();    // Verfolger- und Sammel-Meshes nach id
const cam = { x: 0, z: 0, y: 30, lx: 0, lz: 0, yaw: 0, orbit: 0, shake: 0, fov: 55 };
let simTime = 0;
let testView = null;

function newWorldForMenu() {
  const seed = save.opts.randomWorld ? Math.floor(Math.random() * 1e6) : save.seed;
  save.seed = seed; storeSave(save);
  setWorld(seed, save.map);
  const s = world.findSpawn(0, 0, -1, true);
  menuBoat = { x: s.x * TILE, z: s.z * TILE, heading: openHeading(s.x * TILE, s.z * TILE) };
  cam.x = menuBoat.x; cam.z = menuBoat.z;
  updateChunks(menuBoat.x, menuBoat.z, 1e9);
}
/** Richtung mit dem meisten freien Wasser (damit man nicht sofort ans Ufer fährt) */
function openHeading(x, z) {
  let best = 0, bestD = -1;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    let d = 0;
    for (; d < 200; d += 4) if (world.tileType(Math.floor((x + Math.sin(a) * d) / TILE), Math.floor((z + Math.cos(a) * d) / TILE)) > 6) break;
    if (d > bestD) { bestD = d; best = a; }
  }
  return best;
}

// ---------- Eingabe ----------
const input = { steer: 0, brake: false };
const keys = new Set();
const touches = new Map();
const joy = document.getElementById('joy');
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  keys.add(e.key.toLowerCase());
  if ((e.key === 'Escape' || e.key.toLowerCase() === 'p') && (mode === 'play' || mode === 'pause')) togglePause();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'play') return;
  unlock();
  canvas.setPointerCapture(e.pointerId);
  touches.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, drag: false });
  if (touches.size === 1) { joy.hidden = false; joy.style.left = `${e.clientX}px`; joy.style.top = `${e.clientY}px`; joy.firstElementChild.style.transform = ''; }
  hideHint();
});
canvas.addEventListener('pointermove', (e) => {
  const t = touches.get(e.pointerId); if (!t) return;
  t.x = e.clientX; t.y = e.clientY;
  if (Math.hypot(t.x - t.x0, t.y - t.y0) > 12) t.drag = true;
  if (t === [...touches.values()][0]) {
    const dx = Math.max(-40, Math.min(40, t.x - t.x0)), dy = Math.max(-40, Math.min(40, t.y - t.y0));
    joy.firstElementChild.style.transform = `translate(${dx}px, ${dy}px)`;
  }
});
const lift = (e) => { touches.delete(e.pointerId); if (!touches.size) joy.hidden = true; };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
function readInput() {
  let steer = 0, brake = false;
  const list = [...touches.values()];
  if (list.length >= 2) brake = true;
  if (list.length >= 1) {
    const t = list[0];
    // Ziehen = Joystick (Richtung zählt), Halten ohne Ziehen = linke/rechte Bildschirmhälfte
    if (t.drag) steer = -Math.max(-1, Math.min(1, (t.x - t.x0) / 45));
    else steer = t.x0 < innerWidth / 2 ? 1 : -1;
  }
  if (keys.has('arrowleft') || keys.has('a')) steer = 1;
  if (keys.has('arrowright') || keys.has('d')) steer = -1;
  if (keys.has('arrowdown') || keys.has('s') || keys.has(' ')) brake = true;
  input.steer = steer; input.brake = brake;
}

// ---------- Runde ----------
function startRun() {
  unlock();
  if (save.opts.randomWorld && run) newWorldForMenu();
  for (const v of views.values()) scene.remove(v.mesh);
  views.clear(); fx.clear();
  const boat = getBoat(save.boat);
  setPlayerBoat(boat.id);
  run = newRun(world, boat, { x: menuBoat.x, z: menuBoat.z, heading: menuBoat.heading }, save.seed + 1);
  cam.yaw = run.player.heading;
  setMode('play');
  showHint();
}
function endRun() {
  const newBest = applyRun(save, run);
  stopLoops();
  $('end-title').textContent = run.destroyed >= 5 ? 'Starke Flucht!' : 'Versenkt!';
  $('end-score').textContent = fmt(run.score);
  const best = $('end-best');
  best.textContent = newBest ? 'Neuer Bestwert!' : `Bestwert ${fmt(save.best)}`;
  best.classList.toggle('new', newBest);
  $('end-time').textContent = clock(run.t);
  $('end-wrecks').textContent = run.destroyed;
  $('end-level').textContent = `${run.maxLevel} von 6`;
  $('end-coins').textContent = `+${run.earned}`;
  setMode('end');
}
function togglePause() { if (mode === 'play') { setMode('pause'); stopLoops(); } else if (mode === 'pause') setMode('play'); }

// ---------- Ereignisse → Effekte, Ton, Vibration ----------
const buzz = (ms) => { if (!save.opts.vibe) return; try { navigator.vibrate?.(ms); } catch { /* ohne Vibration */ } };
const DEBRIS = { buoy: ['#e0402f', '#f4f4ef', '#2fae5a'], fishboat: ['#f2f0ea', '#a3713f', '#2a5fa8', '#7b5230'], reeds: ['#9fb35a', '#7f9445', '#6b4a2a'] };
function handleEvents() {
  for (const e of run.events) {
    if (e.k === 'hit') {
      fx.sparks(e.x, e.z, e.power);
      if (!e.police) { cam.shake = Math.max(cam.shake, 0.4 + e.power); sfx.hit(e.power); buzz(25); }
    } else if (e.k === 'crash') {
      fx.sparks(e.x, e.z, e.power); fx.splash(e.x, e.z, 10);
      cam.shake = Math.max(cam.shake, 0.6 + e.power * 1.2); sfx.crash(e.power); buzz(e.ram ? [30, 20, 40] : 35);
    } else if (e.k === 'break') {
      hideBreakable(e.b); broken.add(e.b.id);
      fx.debris(e.b.x, e.b.z, e.vx, e.vz, DEBRIS[e.b.kind] ?? ['#888888'], e.b.kind === 'fishboat' ? 22 : 10);
      if (e.b.kind === 'fishboat') { fx.splash(e.b.x, e.b.z, 16); cam.shake = Math.max(cam.shake, 0.5); sfx.hit(0.6); }
    } else if (e.k === 'wreck') {
      fx.debris(e.x, e.z, 0, 0, ['#f4f4ef', '#1d4fd6', '#3a7bff', '#26282d'], 26); fx.splash(e.x, e.z, 24);
      sfx.wreck(); buzz([40, 30, 60]); toast(`Verfolger versenkt +${e.points}`);
    } else if (e.k === 'shot') {
      // Mündung = Spitze des Laufs am Drehpunkt des Geschützes
      const p = run.player, b = getBoat(save.boat), at = mountsOf(b)[e.mount ?? 0]?.at ?? [0, 2, 0];
      const ox = p.x + Math.sin(p.heading) * at[2] * 0.25, oz = p.z + Math.cos(p.heading) * at[2] * 0.25;
      const mx = ox + Math.sin(e.aim) * 1.2, mz = oz + Math.cos(e.aim) * 1.2, my = at[1] * 0.25 + 0.45;
      tracer(mx, my, mz, e.tx, e.tz);
      fx.sparks(mx, mz, 0.08);
      if (e.hit) fx.sparks(e.tx, e.tz, 0.35); else fx.splash(e.tx, e.tz, 4);
      sfx.shot(); if (e.last) buzz(10);
    } else if (e.k === 'coin') { fx.sparkle(e.x, e.z); sfx.coin(); }
    else if (e.k === 'turbo') { fx.sparkle(e.x, e.z, '#29e0ff'); sfx.turbo(); toast('Turbo!'); }
    else if (e.k === 'nitro') { sfx.turbo(); toast('Nitro!'); buzz([20, 20, 40]); cam.shake = Math.max(cam.shake, 0.5); }
    else if (e.k === 'repaired') { fx.sparkle(e.x, e.z, '#3dff7a'); sfx.repair(); toast('Repariert!'); }
    else if (e.k === 'level') { sfx.level(); toast(`Fahndungsstufe ${e.level}`); buzz(20); }
    else if (e.k === 'toast') toast(e.text);
    else if (e.k === 'over') {
      const p = run.player; fx.splash(p.x, p.z, 40); for (let i = 0; i < 10; i++) fx.smoke(p.x, p.z, 2);
      sfx.over(); buzz([60, 40, 120]); cam.shake = 2;
      setTimeout(() => { if (run?.over && mode === 'play') endRun(); }, 1400);
    }
  }
  run.events.length = 0;
}

// ---------- Logik (fest 60 Hz) ----------
const STEP = 1 / 60;
function logic(dt) {
  simTime += dt;
  if (mode === 'play' && run) {
    readInput();
    if (!run.over) stepRun(run, input, world, dt, { near });
    else run.sink = (run.sink ?? 0) + dt;
    handleEvents();
    // Kielwasser / Gischt
    const p = run.player, sp = speedOf(p), hx = Math.sin(p.heading), hz = Math.cos(p.heading);
    const back = p.length * 0.45;
    if (!run.over) {
      fx.wake(p.x - hx * back, p.z - hz * back, hx, hz, Math.abs(sp), p.width);
      fx.spray(p.x + hx * p.length * 0.45, p.z + hz * p.length * 0.45, hx, hz, Math.abs(sp), p.width);
      // Schub (Turbo-Ring oder Nitro): Flammen und Funken am Heck
      if (run.boost > 0) for (let i = 0; i < 2; i++) fx.flame(p.x - hx * back, p.z - hz * back, -hx * 14, -hz * 14);
      if (p.hp < p.maxHp * 0.3 && Math.random() < 0.12) fx.smoke(p.x, p.z, 1.5 + p.length * 0.05);
    }
    for (const q of run.police) {
      const b = q.body, s = Math.abs(speedOf(b)), qx = Math.sin(b.heading), qz = Math.cos(b.heading);
      if (!q.wreck) fx.wake(b.x - qx * b.length * 0.45, b.z - qz * b.length * 0.45, qx, qz, s, b.width);
      else if (Math.random() < 0.4) fx.smoke(b.x, b.z, 1.5);
    }
  }
  const f0 = run && mode !== 'menu' ? run.player : menuBoat;
  for (const g of gulls) { g.a += g.sp * dt; if (Math.hypot(g.cx - f0.x, g.cz - f0.z) > 140) { g.cx = f0.x; g.cz = f0.z; } }
}

// ---------- Himmel/Nebel/Licht je Landschaft (weich) ----------
const cur = { sky: new THREE.Color('#8fd3ff'), fog: new THREE.Color('#a9ddff'), sun: new THREE.Color('#ffffff'), hs: new THREE.Color(), hg: new THREE.Color(), near: 120, far: 330, sunI: 2.5, hemiI: 1.1 };
const tmpC = new THREE.Color();
function atmosphere(x, z, f) {
  const t = world.tile(x / TILE, z / TILE);
  const tgt = { sky: [0, 0, 0], fog: [0, 0, 0], sun: [0, 0, 0], hs: [0, 0, 0], hg: [0, 0, 0], near: 0, far: 0, sunI: 0, hemiI: 0 };
  t.w.forEach((w, i) => {
    if (w < 0.01) return;
    const b = BIOMES[i];
    for (const [k, hex] of [['sky', b.sky], ['fog', b.fog], ['sun', b.sun], ['hs', b.hemiSky], ['hg', b.hemiGround]]) { const c = rgb(hex); tgt[k][0] += c[0] * w; tgt[k][1] += c[1] * w; tgt[k][2] += c[2] * w; }
    tgt.near += b.fogNear * w; tgt.far += b.fogFar * w; tgt.sunI += b.sunI * w; tgt.hemiI += b.hemiI * w;
  });
  for (const k of ['sky', 'fog', 'sun', 'hs', 'hg']) { tmpC.setRGB(...tgt[k], THREE.SRGBColorSpace); cur[k].lerp(tmpC, f); }
  for (const k of ['near', 'far', 'sunI', 'hemiI']) cur[k] += (tgt[k] - cur[k]) * f;
  scene.background.copy(cur.sky); scene.fog.color.copy(cur.fog);
  scene.fog.near = cur.near * 1.1; scene.fog.far = cur.far * 1.15;
  sun.color.copy(cur.sun); sun.intensity = cur.sunI;
  hemi.color.copy(cur.hs); hemi.groundColor.copy(cur.hg); hemi.intensity = cur.hemiI;
  mats.water.uniforms.uSky.value.copy(cur.sky); mats.water.uniforms.uSunColor.value.copy(cur.sun);
}

// ---------- Zeichnen ----------
const CAM_DIST = { nah: 0.8, mittel: 1, weit: 1.3 };
const portrait = () => innerHeight > innerWidth;
function render(dt) {
  const t = simTime;
  let focus;
  if (run && mode !== 'menu') {
    const p = run.player, sp = speedOf(p);
    focus = p;
    // Luftkissen schwebt über Strand/Matsch auf Höhe des Bodens
    const ground = p.stats.draft === 'luft' && p.tile && p.tile.t > 6 ? p.tile.h : 0;
    playerMesh.position.set(p.x, run.over ? -Math.min(4, (run.sink ?? 0) * 1.5) : ground + Math.sin(t * 1.4) * 0.1, p.z);
    if (p.stats.draft === 'luft' && !run.over && Math.random() < 0.5) fx.spray(p.x, p.z, Math.sin(p.heading), Math.cos(p.heading), 20, p.width * 1.6);
    playerMesh.rotation.set(-p.pitch + Math.sin(t * 0.9) * 0.02, p.heading, p.roll + Math.sin(t * 1.1) * 0.03, 'YXZ');
    turretMeshes.forEach((tm, i) => { if (run.turrets?.[i]) tm.rotation.y = run.turrets[i].aim - p.heading; });
    // Kamera: hinter dem Boot, schräg oben; weiter weg bei Tempo
    let dy = p.heading - cam.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    cam.yaw += dy * Math.min(1, dt * 3.2);
    // Kamera-Abstand passt sich der Bootsgröße an (Jetski näher, Yacht weiter weg)
    const k = (CAM_DIST[save.opts.cam] ?? 1) * (portrait() ? 1.15 : 1) * (0.7 + Math.min(0.6, (p.length ?? 10) / 40));
    const dist = (26 + Math.min(18, Math.abs(sp) * 0.5)) * k, h = (19 + Math.min(10, Math.abs(sp) * 0.3)) * k;
    const lead = Math.min(14, Math.abs(sp) * 0.4);
    const wx = p.x - Math.sin(cam.yaw) * dist, wz = p.z - Math.cos(cam.yaw) * dist;
    const f = Math.min(1, dt * 6);
    cam.x += (wx - cam.x) * f; cam.z += (wz - cam.z) * f; cam.y += (h - cam.y) * f;
    cam.lx += (p.x + Math.sin(p.heading) * lead - cam.lx) * f; cam.lz += (p.z + Math.cos(p.heading) * lead - cam.lz) * f;
    const fov = 55 + (run.boost > 0 ? 10 : 0) + Math.min(6, Math.abs(sp) * 0.15);
    cam.fov += (fov - cam.fov) * Math.min(1, dt * 4);
  } else {
    // Menü: Kamera kreist langsam um das Boot
    focus = menuBoat;
    playerMesh.position.set(menuBoat.x, Math.sin(t * 1.3) * 0.12 - 0.05, menuBoat.z);
    playerMesh.rotation.set(Math.sin(t * 0.9) * 0.025, menuBoat.heading, Math.sin(t * 1.1) * 0.035, 'YXZ');
    turretMeshes.forEach((tm, i) => { tm.rotation.y = tm.userData.rest + Math.sin(t * 0.5 + i) * 1.2; }); // schwenken im Menü langsam
    cam.orbit += dt * 0.12;
    const r = (portrait() ? 34 : 28) * (0.55 + Math.min(0.55, getBoat(save.boat).length / 36));
    cam.x = menuBoat.x + Math.sin(cam.orbit) * r; cam.z = menuBoat.z + Math.cos(cam.orbit) * r; cam.y = 11;
    cam.lx = menuBoat.x; cam.lz = menuBoat.z; cam.fov = 50;
    // Nur für Tests: feste Ansicht aufs Boot (seitlich, vorn, oben)
    const o = testView;
    if (o) {
      const hd = Math.cos(o.pitch) * o.dist;
      cam.x = menuBoat.x + Math.sin(menuBoat.heading + o.yaw) * hd; cam.z = menuBoat.z + Math.cos(menuBoat.heading + o.yaw) * hd;
      cam.y = Math.max(1.2, Math.sin(o.pitch) * o.dist);
    }
  }
  let sx = 0, sy = 0;
  if (cam.shake > 0.01) { sx = (Math.random() - 0.5) * cam.shake; sy = (Math.random() - 0.5) * cam.shake; cam.shake *= Math.exp(-dt * 6); }
  camera.position.set(cam.x + sx, cam.y + sy, cam.z);
  camera.lookAt(cam.lx, testView ? 0.8 : mode === 'menu' ? (portrait() ? -1 : 2) : 0, cam.lz);
  if (Math.abs(camera.fov - cam.fov) > 0.05) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
  sun.position.set(focus.x + SUN_DIR.x * 150, SUN_DIR.y * 150, focus.z + SUN_DIR.z * 150);
  sun.target.position.set(focus.x, 0, focus.z);
  mats.water.uniforms.uTime.value = t;
  // Blaulicht blinkt
  const blink = Math.floor(t * 6) % 2;
  mats.sireneA.color.setScalar(blink ? 1.6 : 0.25); mats.sireneB.color.setScalar(blink ? 0.25 : 1.6);
  if (run && mode !== 'menu') syncViews(t);
  for (const g of gulls) {
    g.g.position.set(g.cx + Math.cos(g.a) * g.rad, g.h + Math.sin(t * 0.8 + g.a) * 1.5, g.cz + Math.sin(g.a) * g.rad);
    g.g.rotation.y = -g.a; const flap = Math.sin(t * 7 + g.rad) * 0.5; g.l.rotation.z = flap; g.r.rotation.z = -flap;
  }
  for (const tr of tracers) if (tr.life > 0) { tr.life -= dt; if (tr.life <= 0) tr.m.visible = false; }
  fx.update(dt);
  renderer.render(scene, camera);
}

/** Verfolger und Sammelsachen als Meshes nachführen */
function syncViews(t) {
  const seen = new Set();
  for (const q of run.police) {
    const key = `p${q.id}`; seen.add(key);
    let v = views.get(key);
    if (!v) { v = { mesh: cloneOf(template[q.kind]) }; scene.add(v.mesh); views.set(key, v); }
    const b = q.body;
    const sink = q.wreck ? Math.min(3.5, q.wreck * 0.8) : 0;
    v.mesh.position.set(b.x, Math.sin(t * 1.5 + q.id) * 0.1 - sink, b.z);
    v.mesh.rotation.set(-b.pitch + (q.wreck ? sink * 0.12 : 0), b.heading, b.roll + (q.wreck ? sink * 0.2 : 0), 'YXZ');
  }
  for (const k of run.pickups) {
    const key = `k${k.id}`; seen.add(key);
    let v = views.get(key);
    if (!v) { v = { mesh: cloneOf(template[k.kind]) }; scene.add(v.mesh); views.set(key, v); }
    if (k.kind === 'coin') { v.mesh.position.set(k.x, 1.4 + Math.sin(t * 2.4 + k.a) * 0.3, k.z); v.mesh.rotation.y = t * 2.2 + k.a; }
    else { v.mesh.position.set(k.x, 0.15, k.z); v.mesh.rotation.y = t * (k.kind === 'turbo' ? 1.2 : 0.6); }
  }
  for (const [key, v] of views) if (!seen.has(key)) { scene.remove(v.mesh); views.delete(key); }
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- Schleife ----------
let last = performance.now(), acc = 0, hudT = 0;
const frameMs = [];
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  frameMs.push(dt * 1000); if (frameMs.length > 120) frameMs.shift();
  if (mode === 'play' && !document.hidden) { acc += dt; while (acc >= STEP) { logic(STEP); acc -= STEP; } }
  else if (mode === 'menu') { acc = 0; logic(dt); }
  if (mode === 'crate') { crateShow.update(dt); crateShow.render(innerWidth, innerHeight); requestAnimationFrame(loop); return; }
  const focus = run && mode !== 'menu' ? run.player : menuBoat;
  updateChunks(focus.x, focus.z);
  atmosphere(focus.x, focus.z, 1 - Math.exp(-dt * 2));
  render(mode === 'pause' ? 0 : dt);
  if (mode === 'play' && now - hudT > 100) { hudT = now; updateHud(); }
  requestAnimationFrame(loop);
}

// ---------- Oberfläche ----------
const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('de-DE');
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function setMode(m) {
  mode = m;
  if (m === 'crate') { $('menu').hidden = true; $('hud').hidden = true; return; }
  document.body.className = `mode-${m}`;
  $('menu').hidden = m !== 'menu';
  $('hud').hidden = !(m === 'play' || m === 'pause');
  $('pause').hidden = m !== 'pause';
  $('end').hidden = m !== 'end';
  if (m !== 'play') { joy.hidden = true; touches.clear(); $('repair').hidden = true; }
  if (m === 'menu') { $('hint').hidden = true; $('toast').hidden = true; refreshMenu(); }
}
function showScreen(id) { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; $('menu').hidden = !!id; }
for (const b of document.querySelectorAll('.screen .back')) b.onclick = () => { sfx.tap(); showScreen(null); refreshMenu(); };

const SIREN = '<svg class="ic"><use href="#i-siren"/></svg>';
$('h-sirens').innerHTML = SIREN.repeat(6);
function updateHud() {
  const p = run.player;
  $('h-score').textContent = fmt(run.score);
  const hp = Math.max(0, p.hp);
  $('h-hpbar').style.width = `${(hp / p.maxHp) * 100}%`;
  $('h-hpbar').style.background = hp / p.maxHp < 0.3 ? 'var(--coral)' : '';
  $('h-hp').textContent = Math.ceil(hp);
  const lv = levelOf(run.heat);
  [...$('h-sirens').children].forEach((s, i) => s.setAttribute('class', `ic${i < lv ? ' on' : ''}${i < lv && i % 2 ? ' red' : ''}`));
  $('h-lvbar').style.width = `${levelProgress(run.heat) * 100}%`;
  $('h-coins').textContent = run.coins; $('h-wrecks').textContent = run.destroyed;
  const rep = run.repair;
  $('repair').hidden = !rep; if (rep) $('repair-bar').style.width = `${(rep.t / 3) * 100}%`;
  // Töne: Motor nach Tempo, Sirene je nach Nähe des nächsten Verfolgers
  let nearest = 999;
  for (const q of run.police) if (!q.wreck) nearest = Math.min(nearest, Math.hypot(q.body.x - p.x, q.body.z - p.z));
  if (!run.over) loops(Math.min(1, Math.abs(speedOf(p)) / p.stats.maxSpeed), Math.max(0, 1 - nearest / 90), simTime);
}
let toastT = 0;
function toast(text) {
  const el = $('toast'); el.textContent = text; el.hidden = false;
  el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 1600);
}
let hintT = 0;
function showHint() { if (!save.opts.hint) return; const h = $('hint'); h.hidden = false; h.style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(hideHint, 5000); }
function hideHint() { const h = $('hint'); if (h.hidden) return; h.style.opacity = 0; clearTimeout(hintT); hintT = setTimeout(() => { h.hidden = true; }, 500); }

const stripeOf = (m) => {
  const ids = m.only ? [m.only] : BIOMES.filter((b) => b.mix !== false).map((b) => b.id);
  const cols = ids.flatMap((id) => { const b = BIOMES.find((x) => x.id === id); return [b.deep, b.shallow, b.land[0]]; });
  return `linear-gradient(90deg, ${cols.map((c, i) => `${c} ${(i / cols.length) * 100}% ${((i + 1) / cols.length) * 100}%`).join(', ')})`;
};
function refreshMenu() {
  const map = MAPS.find((m) => m.id === save.map) ?? MAPS[0];
  $('m-map').textContent = map.name; $('m-stripe').style.background = stripeOf(map);
  $('m-boat').textContent = getBoat(save.boat).name;
  $('btn-login').textContent = save.name ? save.name : 'Anmelden';
  $('btn-shop').classList.toggle('sale', eventActive());
  const r = save.records;
  $('m-pills').innerHTML = [
    ['i-trophy', `Bestwert ${fmt(save.best)}`], ['i-siren', `Stufe ${r.level || '–'}`], ['i-wreck', `${r.destroyed} versenkt`], ['i-coin', `${fmt(save.coins)}`],
  ].map(([ic, t]) => `<span class="pill"><svg class="ic"><use href="#${ic}"/></svg>${t}</span>`).join('');
}

// Garage
function statRows(st) {
  const rows = [['Tempo', st.maxSpeed / 40], ['Beschl.', st.accel / 15], ['Lenkung', st.steer / 2.6], ['Leben', st.hp / 170]];
  return `<div class="stats">${rows.map(([k, v]) => `<span>${k}</span><i><b style="width:${Math.round(v * 100)}%"></b></i>`).join('')}</div>`;
}
function renderGarage() {
  $('garage-list').innerHTML = '';
  for (const b of BOATS) {
    const owned = save.owned.includes(b.id);
    const el = document.createElement('button');
    el.className = `card item${save.boat === b.id ? ' sel' : ''}`;
    el.innerHTML = `<span class="sw" style="background:${b.color}"></span><span class="txt"><b>${b.name}</b><small>${b.kind} · ${RARITY[b.rarity].name} · ${b.special.name} · ${b.stats.draft === 'luft' ? 'Luftkissen' : `Tiefgang ${b.stats.draft === 'flach' ? 'flach' : 'tief'}`}</small>${statRows(b.stats)}</span>${owned ? (save.boat === b.id ? '<span class="tag">Gewählt</span>' : '<span class="tag">Wählen</span>') : '<span class="tag buy">Im Shop</span>'}`;
    el.onclick = () => { if (!owned) return; sfx.tap(); save.boat = b.id; storeSave(save); setPlayerBoat(b.id); renderGarage(); };
    $('garage-list').append(el);
  }
  const n = document.createElement('div'); n.className = 'card item';
  n.innerHTML = '<span class="txt"><small>Neue Boote entstehen mit dem Boot-Skill – jedes kommt danach hier und im Shop dazu.</small></span>';
  $('garage-list').append(n);
}
// Shop
const crateQueue = [];
function openCrate(kind, free = false) {
  unlock();
  let res;
  if (free) { res = rollCrate(kind, BOATS, save.owned); if (res.isNew) save.owned.push(res.boat.id); else save.coins += res.refund; }
  else res = buyCrate(save, kind, BOATS);
  if (!res) { toast(`Zu wenig Münzen – du brauchst ${fmt(CRATES[kind].price)}`); sfx.tap(); return; }
  storeSave(save);
  showScreen(null);
  setMode('crate');
  crateShow.open(kind, res);
}
function renderShop() {
  $('shop-coins').innerHTML = `<span class="pill"><svg class="ic"><use href="#i-coin"/></svg>${fmt(save.coins)}</span>`;
  $('shop-list').innerHTML = '';
  if (eventActive()) $('shop-list').append(cyberSection());
  // Kisten
  const VAR = { holz: ['#8a5a32', '#b8c2d0'], gold: ['#d9a92f', '#b04bff'], legendaer: ['#4a2660', '#ff9d1a'] };
  const row = document.createElement('div'); row.className = 'crate-row';
  for (const c of Object.values(CRATES)) {
    const el = document.createElement('button');
    el.className = 'card cratebtn';
    const odds = Object.entries(c.odds).map(([k, v]) => `${RARITY[k].name} ${v} %`).join(' · ');
    el.innerHTML = `<i style="background:${VAR[c.id][0]};--gem:${VAR[c.id][1]}"></i><b>${c.name}</b><small>${odds}</small><span class="tag buy">${fmt(c.price)}</span>`;
    el.onclick = () => openCrate(c.id);
    row.append(el);
  }
  $('shop-list').append(row);
  const note = document.createElement('p'); note.className = 'note'; note.style.color = '#fff';
  note.textContent = 'Doppelte Boote geben Münzen zurück. In Kisten kommen nur Boote, die es im Spiel gibt.';
  $('shop-list').append(note);
  const forSale = BOATS.filter((b) => !save.owned.includes(b.id) && RARITY[b.rarity].price && !b.gift);
  for (const b of forSale) {
    const full = RARITY[b.rarity].price, price = eventActive() ? Math.round(full * (1 - BOAT_DISCOUNT) / 10) * 10 : full, can = save.coins >= price;
    const el = document.createElement('button');
    el.className = 'card item';
    el.innerHTML = `<span class="sw" style="background:${b.color}"></span><span class="txt"><b>${b.name}</b><small>${b.kind} · ${RARITY[b.rarity].name}</small>${statRows(b.stats)}</span>${price < full ? `<span class="was">${fmt(full)}</span>` : ''}<span class="tag buy">${fmt(price)}</span>`;
    el.onclick = () => { if (!can) { toast('Zu wenig Münzen'); return; } save.coins -= price; save.owned.push(b.id); save.boat = b.id; storeSave(save); sfx.coin(); setPlayerBoat(b.id); renderShop(); };
    $('shop-list').append(el);
  }
  if (!forSale.length) {
    const n = document.createElement('div'); n.className = 'card item';
    n.innerHTML = '<span class="txt"><b>Alles gekauft</b><small>Du hast alle Boote, die es gerade gibt. Sammle weiter Münzen – neue Boote kommen dazu.</small></span>';
    $('shop-list').append(n);
  }
}
// ---------- Cyber Monday ----------
const ICON = (id) => `<svg class="ic"><use href="#${id}"/></svg>`;
function cyberSection() {
  const sec = document.createElement('section');
  sec.className = 'cyber';
  sec.innerHTML = `
    <div class="cy-head">
      <div class="cy-title"><span class="cy-glitch" data-t="CYBER">CYBER</span><span class="cy-glitch b" data-t="MONDAY">MONDAY</span></div>
      <div class="cy-timer">${ICON('i-clock')}<span>Endet in</span><b id="cy-countdown">${countdown()}</b></div>
    </div>
    <p class="cy-sub">Cyber Week bis So, 06.12. · alle Boote −${Math.round(BOAT_DISCOUNT * 100)} % · nur mit Spielmünzen</p>
    <div class="cy-free"></div>
    <div class="cy-deals"></div>`;
  const free = sec.querySelector('.cy-free'), deals = sec.querySelector('.cy-deals');
  for (const d of DEALS) {
    const st = dealState(save, d);
    const el = document.createElement('button');
    if (d.kind === 'free') {
      el.className = `cy-gift${st === 'open' ? ' ready' : ' done'}${d.star ? ' star' : ''}`;
      el.innerHTML = `<span class="cy-gift-ic">${ICON(d.reward.boat ? 'i-boat' : d.reward.crate ? 'i-crate' : 'i-gift')}</span><span class="cy-gift-txt"><small>GRATIS</small><b>${d.title}</b><em>${d.text}</em></span>
        <span class="cy-cta">${st === 'open' ? 'Abholen' : st === 'tomorrow' ? 'Morgen wieder' : `${ICON('i-check')}Abgeholt`}</span>`;
      el.disabled = st !== 'open';
      el.onclick = () => {
        const r = claimFree(save, d);
        if (!r) return;
        storeSave(save);
        if (r.coins) { sfx.coin(); buzz(20); toast(`+${fmt(r.coins)} Münzen!`); renderShop(); burstCoins(el); }
        if (r.crate) openCrate(r.crate, true);
        if (r.boat) {
          // Geschenk-Boot mit der großen Enthüllung (legendäre Kiste)
          const bt = getBoat(r.boat);
          showScreen(null); setMode('crate');
          crateShow.open('legendaer', { boat: bt, rarity: bt.rarity, rarityName: RARITY[bt.rarity].name, isNew: true, refund: 0 });
        }
      };
      free.append(el);
    } else {
      const can = save.coins >= d.price;
      el.className = `cy-deal${can ? '' : ' poor'}`;
      const VAR = { holz: ['#8a5a32', '#b8c2d0'], gold: ['#d9a92f', '#b04bff'], legendaer: ['#4a2660', '#ff9d1a'] };
      const crates = d.kind === 'bundle' ? d.crates : [d.crate];
      el.innerHTML = `<span class="cy-badge">${d.badge}</span>
        <span class="cy-crates">${crates.map((c) => `<i style="background:${VAR[c][0]};--gem:${VAR[c][1]}"></i>`).join('')}</span>
        <b>${d.title}</b>
        <span class="cy-price"><s>${fmt(d.was)}</s><span>${ICON('i-coin')}${fmt(d.price)}</span></span>`;
      el.onclick = () => {
        const list = payDeal(save, d);
        if (!list) { toast(`Zu wenig Münzen – du brauchst ${fmt(d.price)}`); sfx.tap(); return; }
        storeSave(save);
        crateQueue.push(...list.slice(1));
        openCrate(list[0], true);
      };
      deals.append(el);
    }
  }
  return sec;
}
/** Kleiner Münzregen aus einem Knopf (rein optisch) */
function burstCoins(el) {
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('i'); c.className = 'cy-coin';
    c.style.left = `${r.left + r.width * 0.75}px`; c.style.top = `${r.top + r.height / 2}px`;
    c.style.setProperty('--dx', `${(Math.random() - 0.5) * 220}px`); c.style.setProperty('--dy', `${-60 - Math.random() * 160}px`);
    c.style.animationDelay = `${i * 0.02}s`;
    document.body.append(c); setTimeout(() => c.remove(), 1100);
  }
}
setInterval(() => { const el = document.getElementById('cy-countdown'); if (el) el.textContent = countdown(); }, 1000);

// Karten
function renderMaps() {
  $('map-list').innerHTML = '';
  for (const m of MAPS) {
    const el = document.createElement('button');
    el.className = `card item${save.map === m.id ? ' sel' : ''}`;
    el.innerHTML = `<span class="sw" style="background:${stripeOf(m)}"></span><span class="txt"><b>${m.name}</b><small>${m.only ? BIOMES.find((b) => b.id === m.only).name : 'Alle Landschaften im Wechsel'}</small></span>${save.map === m.id ? '<span class="tag">Gewählt</span>' : ''}`;
    el.onclick = () => { sfx.tap(); save.map = m.id; storeSave(save); newWorldForMenu(); renderMaps(); };
    $('map-list').append(el);
  }
}
// Optionen
function renderOptions() {
  const o = save.opts;
  const row = (label, opts, curV, set) => {
    const d = document.createElement('div'); d.className = 'card opt';
    d.innerHTML = `<b>${label}</b><span class="seg">${opts.map(([v, t]) => `<button data-v="${v}" class="${String(curV) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</span>`;
    d.querySelectorAll('button').forEach((b) => (b.onclick = () => { sfx.tap(); set(b.dataset.v); storeSave(save); renderOptions(); }));
    return d;
  };
  const yn = [['true', 'An'], ['false', 'Aus']];
  const list = $('opt-list'); list.innerHTML = '';
  list.append(
    row('Ton', yn, o.sound, (v) => { o.sound = v === 'true'; setSound(o.sound); }),
    row('Vibration', yn, o.vibe, (v) => { o.vibe = v === 'true'; }),
    row('Schatten', yn, o.shadows, (v) => { o.shadows = v === 'true'; renderer.shadowMap.enabled = o.shadows; scene.traverse((m) => { if (m.material) m.material.needsUpdate = true; }); }),
    row('Kamera', [['nah', 'Nah'], ['mittel', 'Mittel'], ['weit', 'Weit']], o.cam, (v) => { o.cam = v; }),
    row('Neue Welt pro Runde', yn, o.randomWorld, (v) => { o.randomWorld = v === 'true'; }),
    row('Steuerungs-Hinweis', yn, o.hint, (v) => { o.hint = v === 'true'; }),
  );
  const help = document.createElement('div'); help.className = 'card item';
  help.innerHTML = '<span class="txt"><b>Steuerung</b><small>Das Boot fährt von selbst. Finger auflegen und ziehen = lenken (oder linke/rechte Hälfte halten). Zweiter Finger = bremsen und rückwärts. Tastatur: Pfeile oder A/D, S/Leertaste bremst, P = Pause.</small></span>';
  const reset = document.createElement('button'); reset.className = 'card opt danger'; reset.textContent = 'Spielstand löschen';
  reset.onclick = () => {
    if (reset.dataset.sure) { Object.assign(save, resetSave()); setSound(save.opts.sound); setPlayerBoat(save.boat); renderOptions(); toast('Spielstand gelöscht'); }
    else { reset.dataset.sure = '1'; reset.textContent = 'Wirklich löschen? Nochmal tippen'; }
  };
  list.append(help, reset);
}

$('btn-play').onclick = () => { sfx.tap(); startRun(); };
$('btn-garage').onclick = () => { sfx.tap(); renderGarage(); showScreen('scr-garage'); };
$('btn-shop').onclick = () => { sfx.tap(); renderShop(); showScreen('scr-shop'); };
$('btn-options').onclick = () => { sfx.tap(); renderOptions(); showScreen('scr-options'); };
$('btn-map').onclick = () => { sfx.tap(); renderMaps(); showScreen('scr-maps'); };
$('btn-pause').onclick = () => { sfx.tap(); togglePause(); };
$('btn-resume').onclick = () => { sfx.tap(); togglePause(); };
$('btn-quit').onclick = () => { sfx.tap(); run.over = true; endRun(); };
$('btn-again').onclick = () => { sfx.tap(); startRun(); };
$('btn-menu').onclick = () => { sfx.tap(); run = null; for (const v of views.values()) scene.remove(v.mesh); views.clear(); fx.clear(); newWorldForMenu(); setMode('menu'); };
$('btn-login').onclick = () => { $('login-name').value = save.name; $('login').hidden = false; };
$('login-close').onclick = () => { $('login').hidden = true; };
$('login-save').onclick = () => { save.name = $('login-name').value.trim().slice(0, 16); storeSave(save); $('login').hidden = true; refreshMenu(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') togglePause(); });

// ---------- Kisten-Show ----------
const crateShow = createCrateShow({
  renderer,
  makeBoatMesh: (id) => meshFromBoxes(getBoat(id).model()),
  vibe: (ms) => buzz(ms),
  onDrive: (id) => { save.boat = id; storeSave(save); setPlayerBoat(id); setMode('menu'); startRun(); },
  onDone: () => { if (crateQueue.length) { openCrate(crateQueue.shift(), true); return; } setMode('menu'); renderShop(); showScreen('scr-shop'); },
});

// ---------- Start ----------
newWorldForMenu();
setPlayerBoat(save.boat);
atmosphere(menuBoat.x, menuBoat.z, 1);
setMode('menu');
requestAnimationFrame(loop);

// ---------- Test-Zugang für automatische Tests ----------
window.__wj = {
  get world() { return world; }, get run() { return run; }, get mode() { return mode; }, save, input, keys,
  start: startRun, openCrate, setView: (v) => { testView = v; }, get menuBoat() { return menuBoat; },
  selectBoat: (id) => { save.boat = id; setPlayerBoat(id); }, setMap: (id) => { save.map = id; newWorldForMenu(); },
  boatTris: () => { let n = 0; playerMesh.traverse((o) => { if (o.geometry) n += o.geometry.attributes.position.count / 3; }); return n; }, crate: () => crateShow.state, pending: () => updateChunks((run?.player ?? menuBoat).x, (run?.player ?? menuBoat).z, 0),
  frameMs: () => [...frameMs],
};

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
