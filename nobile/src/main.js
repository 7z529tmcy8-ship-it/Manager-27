// Terra Nobile – Einstieg: Szene, Kamera, Steuerung, Tag und Nacht, Spieltakt.
import * as THREE from '../../vendor/three.module.min.js';
import { makeMaterials } from '../../src/world/voxel.js';
import { buildMap, HALF, heightAt } from './world/map.js';
import { buildTerrain, buildSea, buildFoam, buildSky, buildBackdrop } from './world/terrain.js';
import { buildScenery } from './world/world.js';
import { createEstate } from './world/estate.js';
import { createLife } from './world/life.js';
import { createUI } from './ui/ui.js';
import * as S from './sim/sim.js';
import { HOUR_SEC, WORLDS, YARD } from './sim/data.js';
import { setSound, harvestSound, coinSound, tickSound } from '../../src/ui/sound.js';

const OPT_KEY = 'terra-nobile-opts';
const opts = (() => { const d = { shadows: true, sound: true, hires: true, night: true }; try { return { ...d, ...JSON.parse(localStorage.getItem(OPT_KEY) || '{}') }; } catch { return d; } })();
setSound(opts.sound);
const params = new URLSearchParams(location.search);
let s = params.has('neu') ? null : S.load();
if (!s) { s = S.newGame(0); S.save(s); }
if (params.has('neu')) history.replaceState(null, '', location.pathname);
const W = WORLDS[s.world];

// ---------- Renderer und Szene ----------
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = opts.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xcfe0ea, 300, 900);
const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 3000);
const hemi = new THREE.HemisphereLight(0xd8ecf8, 0x8a7a58, 1.05); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 2.3); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.5;
scene.add(sun, sun.target);
const mats = makeMaterials();
mats.m.roughness = 0.9;
const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });

buildMap(W.id);
scene.add(buildTerrain(terrainMat));
const sky = buildSky(); scene.add(sky.mesh);
const SUN = new THREE.Vector3(-0.5, 0.8, 0.3).normalize();
const sea = buildSea(SUN); scene.add(sea.mesh);
const foam = buildFoam(); scene.add(foam.mesh);
const backdrop = buildBackdrop(W.id === 'riviera' ? { far1: 0x6a8a5a, far2: 0x8a9a8a, sea: 0x2a6a94 } : { far1: 0x8a8a5a, far2: 0x9a9aa0, sea: 0x2a6a9a });
scene.add(backdrop);
const scenery = buildScenery(mats, scene);
const estate = createEstate(mats, scene, s);
const life = createLife(mats, scene, s);

// ---------- Tag, Nacht und Jahreszeiten ----------
const C = {
  day: { sky: new THREE.Color(0x5a94d4), hor: new THREE.Color(0xd4e8f2), hemi: new THREE.Color(0xd8ecf8), sun: new THREE.Color(0xfff0d8), fog: new THREE.Color(0xcfe0ea) },
  dusk: { sky: new THREE.Color(0x6a6aa8), hor: new THREE.Color(0xf0b080), hemi: new THREE.Color(0xf0c8a8), sun: new THREE.Color(0xffa860), fog: new THREE.Color(0xe8b890) },
  night: { sky: new THREE.Color(0x0a1228), hor: new THREE.Color(0x1e2a48), hemi: new THREE.Color(0x6a7ab8), sun: new THREE.Color(0x9ab0f0), fog: new THREE.Color(0x18223a) },
};
const tc = new THREE.Color();
let night = 0;
function lightFor(hf) {
  const a = (hf - 6) / 14 * Math.PI, up = Math.sin(a);                          // 6 Uhr Aufgang, 20 Uhr Untergang
  const dayK = Math.max(0, Math.min(1, up * 3 + 0.2)), duskK = Math.max(0, 1 - Math.abs(up) * 4) * (hf > 4 && hf < 22 ? 1 : 0);
  night = 1 - Math.max(0, Math.min(1, up * 4 + 0.6));
  SUN.set(-Math.cos(a) * 0.9, Math.max(0.12, up) * 1.1, 0.35).normalize();
  const mixc = (k) => tc.copy(C.night[k]).lerp(C.day[k], 1 - night).lerp(C.dusk[k], duskK * 0.75);
  sky.uni.uTop.value.copy(mixc('sky')); sky.uni.uHor.value.copy(mixc('hor')); sky.uni.uSun.value.copy(SUN); sky.uni.uNight.value = night;
  sky.uni.uSunCol.value.copy(C.day.sun).lerp(C.dusk.sun, duskK).multiplyScalar(1 - night);
  scene.fog.color.copy(mixc('fog'));
  hemi.color.copy(mixc('hemi')); hemi.intensity = 0.8 + 0.3 * (1 - night);
  sun.color.copy(C.day.sun).lerp(C.dusk.sun, duskK).lerp(C.night.sun, night); sun.intensity = 0.25 + 0.35 * night + 2.1 * dayK * (1 - night * 0.9);
  sea.uni.uNight.value = night; foam.uni.uNight.value = night; sea.uni.uSky.value.copy(mixc('hor'));
  mats.w.userData.night.value = Math.max(0, Math.min(1, (night - 0.25) * 2));
  void dayK;
}

// ---------- Kamera ----------
const yard = YARD[W.id], home = { x: (yard[0] + yard[2]) / 2 + 6, z: (yard[1] + yard[3]) / 2 + 14 };
const cam = { x: home.x, z: home.z, dist: 150, yaw: 0.32, tx: home.x, tz: home.z, tdist: 150, tyaw: 0.32 };
const pitchOf = (d) => 0.42 + Math.min(1, Math.max(0, (d - 30) / 300)) * 0.5;
let camY = null;
function updateCamera(dt) {
  const k = 1 - Math.exp(-dt * 6);
  cam.x += (cam.tx - cam.x) * k; cam.z += (cam.tz - cam.z) * k; cam.dist += (cam.tdist - cam.dist) * k; cam.yaw += (cam.tyaw - cam.yaw) * k;
  const gy = Math.max(0, heightAt(cam.x, cam.z)); camY = camY == null ? gy : camY + (gy - camY) * k;
  const p = pitchOf(cam.dist);
  camera.position.set(cam.x + Math.sin(cam.yaw) * Math.cos(p) * cam.dist, camY + Math.sin(p) * cam.dist, cam.z + Math.cos(cam.yaw) * Math.cos(p) * cam.dist);
  camera.position.y = Math.max(camera.position.y, heightAt(camera.position.x, camera.position.z) + 4, 3);
  camera.lookAt(cam.x, camY, cam.z);
  scene.fog.near = 160 + cam.dist * 1.1; scene.fog.far = 520 + cam.dist * 2.4;
  const span = Math.min(170, 50 + cam.dist * 0.75), sc = sun.shadow.camera;
  if (sc.right !== span) { sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span; sc.near = 1; sc.far = 600; sc.updateProjectionMatrix(); }
  sun.target.position.set(cam.x, camY, cam.z); sun.position.set(cam.x + SUN.x * 250, camY + SUN.y * 250, cam.z + SUN.z * 250);
}
export function flyTo(x, z, dist) { cam.tx = x; cam.tz = z; if (dist) cam.tdist = dist; }
function panBy(dx, dy) {
  const f = cam.dist / Math.max(300, innerHeight) * 1.25, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  cam.tx += (-dx * cy - dy * sy) * f; cam.tz += (dx * sy - dy * cy) * f;
  cam.tx = Math.max(-HALF + 8, Math.min(HALF - 8, cam.tx)); cam.tz = Math.max(-HALF + 8, Math.min(HALF + 20, cam.tz));
}
const zoomBy = (f) => { cam.tdist = Math.max(22, Math.min(520, cam.tdist * f)); };

// ---------- Eingabe (wie in Rif Empire: ziehen, zwei Finger zoomen ohne Drehen, Rechtsklick dreht) ----------
const ptrs = new Map(); let downAt = 0, moved = 0;
canvas.addEventListener('pointerdown', (e) => { try { canvas.setPointerCapture(e.pointerId); } catch { /* egal */ } ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); if (ptrs.size === 1) { downAt = performance.now(); moved = 0; } });
canvas.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  if (ptrs.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (p.b === 2 || e.shiftKey) cam.tyaw -= dx * 0.006; else panBy(dx, dy); }
  else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d0 = Math.hypot(a.x - b.x, a.y - b.y), c0 = [(a.x + b.x) / 2, (a.y + b.y) / 2];
    p.x = e.clientX; p.y = e.clientY;
    const d1 = Math.hypot(a.x - b.x, a.y - b.y), c1 = [(a.x + b.x) / 2, (a.y + b.y) / 2];
    if (d0 > 10) zoomBy(d0 / d1); panBy(c1[0] - c0[0], c1[1] - c0[1]); moved += 99; return;
  }
  p.x = e.clientX; p.y = e.clientY;
});
function endPtr(e) {
  const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
  if (ptrs.size === 0 && moved < 8 && performance.now() - downAt < 450 && p.b !== 2) pickAt(e.clientX, e.clientY);
}
canvas.addEventListener('pointerup', endPtr);
canvas.addEventListener('pointercancel', (e) => ptrs.delete(e.pointerId));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
const keys = new Set();
addEventListener('keydown', (e) => { if (e.target.closest?.('input')) return; keys.add(e.key.toLowerCase()); if (e.key === ' ') { e.preventDefault(); setSpeed(speed ? 0 : lastSpeed); } if (e.key === 'Escape') ui.closeSheet(); });
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
function keyInput(dt) {
  const v = 600 * dt;
  if (keys.has('w') || keys.has('arrowup')) panBy(0, v); if (keys.has('s') || keys.has('arrowdown')) panBy(0, -v);
  if (keys.has('a') || keys.has('arrowleft')) panBy(v, 0); if (keys.has('d') || keys.has('arrowright')) panBy(-v, 0);
  if (keys.has('q')) cam.tyaw += dt * 1.6; if (keys.has('e')) cam.tyaw -= dt * 1.6;
  if (keys.has('+') || keys.has('=')) zoomBy(1 - dt * 1.5); if (keys.has('-')) zoomBy(1 + dt * 1.5);
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pickAt(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(estate.pickables, false)[0];
  if (hit?.object.userData.pick) { const p = hit.object.userData.pick; ui.openPick(p); const c = estate.centerOf(p); if (c) flyTo(c.x, c.z); }
}

// ---------- Schwebende Zahlen ----------
const labelsEl = document.getElementById('labels'), labels = [];
const v3 = new THREE.Vector3();
function floatLabel(x, y, z, text, kind = 'gold') {
  const el = document.createElement('div'); el.className = `flt ${kind}`; el.textContent = text; labelsEl.appendChild(el);
  labels.push({ el, p: new THREE.Vector3(x, y, z), t: 0 });
}
function updateLabels(dt) {
  for (const L of labels) {
    L.t += dt; v3.copy(L.p); v3.y += L.t * 3; v3.project(camera);
    const vis = v3.z < 1 && Math.abs(v3.x) < 1.2 && Math.abs(v3.y) < 1.2;
    L.el.style.transform = `translate(${(v3.x * 0.5 + 0.5) * innerWidth}px, ${(-v3.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -50%) scale(${1 + Math.min(0.2, L.t)})`;
    L.el.style.opacity = vis ? String(Math.max(0, Math.min(1, 2.4 - L.t))) : '0';
  }
  for (let i = labels.length - 1; i >= 0; i--) if (labels[i].t > 2.4) { labels[i].el.remove(); labels.splice(i, 1); }
}

// ---------- Spieltakt ----------
let speed = 1, lastSpeed = 1, acc = 0, saveT = 0, time = 0;
function setSpeed(v) { if (v) lastSpeed = v; speed = v; document.querySelectorAll('[data-speed]').forEach((b) => b.classList.toggle('on', +b.dataset.speed === v)); }
document.querySelectorAll('[data-speed]').forEach((b) => b.addEventListener('click', () => setSpeed(+b.dataset.speed)));
setSpeed(1);

const api = {
  get s() { return s; }, flyTo, setSpeed, floatLabel, opts,
  setOpt(k, v) { opts[k] = v; localStorage.setItem(OPT_KEY, JSON.stringify(opts)); if (k === 'sound') setSound(v); if (k === 'shadows') { renderer.shadowMap.enabled = v; scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); } if (k === 'hires') resize(); },
  changed() { estate.sync(s); life.sync?.(s); ui.refresh(s); S.save(s); },
  replace(ns) { s = ns; S.save(ns); location.reload(); },
  homeView() { flyTo(home.x, home.z, 150); },
  plotCenter: (id) => estate.centerOf({ kind: 'plot', id }),
  wipe() { localStorage.removeItem(S.SAVE_KEY); location.href = location.pathname; },
};
const ui = createUI(api);

function handle(ev) {
  for (const e of ev) {
    estate.onEvent(e, s);
    ui.onEvent(e, s);
    if (e.t === 'leseEnde') { const c = estate.centerOf({ kind: 'plot', id: e.id }); if (c) floatLabel(c.x, c.y + 6, c.z, `${Math.round(e.bottles).toLocaleString('de-DE')} Flaschen`, 'wine'); harvestSound(0.7); }
    if (e.t === 'fund' && e.g > 120 && Math.random() < 0.35) { const c = estate.dogPos(e.id); if (c) { floatLabel(c.x, c.y + 2, c.z, `+${Math.round(e.g)} g`, 'truf'); tickSound(0.6); } }
    if (e.t === 'markt' || e.t === 'vertrag') coinSound(0.8);
    if (e.t === 'verkauf' && e.v > 0) { const c = estate.centerOf({ kind: 'bau', id: 'keller' }); if (c) floatLabel(c.x, c.y + 8, c.z, `+${Math.round(e.v).toLocaleString('de-DE')} €`, 'gold'); }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; time += dt;
  keyInput(dt);
  if (speed > 0 && !ui.blocking()) {
    acc += dt * speed;
    let n = 0; while (acc >= HOUR_SEC && n < 12) { acc -= HOUR_SEC; n++; handle(S.tick(s)); }
    if (n) ui.refresh(s);
  }
  const hf = s.hour + (speed > 0 ? Math.min(0.999, acc / HOUR_SEC) : 0);
  lightFor(opts.night === false ? 13 : hf);   // Tag und Nacht aus: immer heller Mittag
  sea.uni.uTime.value = time; foam.uni.uTime.value = time;
  estate.update(dt, s, time, night, hf);
  life.update(dt, time, night, s);
  if (scenery.lavender) { const m = S.month(s), bloom = m >= 5 && m <= 7 ? 1 : m === 4 || m === 8 ? 0.45 : 0; scenery.lavender.userData.mat.color.setHex(0x7a8a6a).lerp(new THREE.Color(0x8a5ad0), bloom); }
  updateCamera(dt); updateLabels(dt);
  renderer.render(scene, camera);
  saveT += dt; if (saveT > 8) { saveT = 0; S.save(s); }
  requestAnimationFrame(frame);
}
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, opts.hires ? 2 : 1.25));
  renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
addEventListener('visibilitychange', () => { if (document.hidden) S.save(s); });
ui.refresh(s);
requestAnimationFrame(frame);
setTimeout(() => { document.getElementById('intro')?.classList.add('done'); setTimeout(() => document.getElementById('intro')?.remove(), 800); }, Math.max(600, 2200 - performance.now()));
window.__tn = { get s() { return s; }, S, cam, flyTo, scene, renderer, camera, setSpeed, estate, ui, lightFor, setHour: (h) => { s.hour = h; } };
