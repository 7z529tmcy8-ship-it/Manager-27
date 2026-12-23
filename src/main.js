import { createThaiLife } from './world/thailife.js';
import { createParisLife } from './world/parislife.js';
import { createTerraLife } from './world/terralife.js';
// Rif Empire – Einstieg: Szene, Licht, Kamera, Eingabe, Spieltakt, Speichern.

import { createTerraTraffic } from './world/terratraffic.js';
import { gpCenter } from './world/terragp.js';
import * as THREE from '../vendor/three.module.min.js';
import { makeMaterials } from './world/voxel.js';
import { buildWorld } from './world/world.js';
import { createFarm } from './world/farm.js';
import { createLife } from './world/life.js';
import { createFarLod, setFarView, LAYER_NEAR } from './world/farlod.js';
import { PLACES, HALF, CX, CZ, setTheme, THEME, THEME_SKY, themeColorMap, VZSITE } from './world/map.js';
import { setTreeTheme } from './world/models.js';
import { setColorMap } from './world/voxel.js';
import { createAtollTraffic } from './world/atoll.js';
import { createJungleLife } from './world/jungle.js';
import { createCityLife } from './world/citylife.js';
import { createUI } from './ui/ui.js';
import { createShopApp } from './ui/shopapp.js';
import { createPreview } from './world/preview.js';
import { createLab3d } from './world/lab3d.js';
import { harvestSound, tickSound, coinSound, buildSound, setSound } from './ui/sound.js';
import * as E from './sim/economy.js';
import { simHour } from './sim/news.js';
import { isImmo, immoBuildings, immoById } from './sim/immo.js';
import { createFestival } from './world/festrender.js';
import { createFestBuild } from './ui/festbuild.js';
import { createFestApp } from './ui/festapp.js';
import { createFestLive } from './world/festlive.js';
import { createFestAudio } from './ui/festaudio.js';
import { liveEvent } from './sim/festevents.js';
import { inFest, PY as PARIS_PY } from './world/paris.js';
import { createPortalApp } from './ui/portalapp.js';
import { checkGoals } from './sim/goals.js';
import { SPOTS } from './world/farm.js';
import { fieldRects, LAND, PLOTS, CLUB } from './sim/data.js';
import { load, save, wipe, stash, loadSlot, setMaxWorld, maxWorld, slotKey, META, setNoSave } from './sim/save.js';
import { devWorld, devState, startDev, stopDev, checkPw, checkJump } from './sim/devview.js';
import { PROPERTIES, strainOf, worldOf, rivalOf, localOf, WORLDS } from './sim/data.js';

const HOUR_SEC = 1.25;               // Echtzeit-Sekunden pro Spielstunde bei 1×
const canvas = document.getElementById('view');
const OPTS_KEY = 'rif-empire-opts';
const opts = (() => { const d = { shadows: true, hires: true, sound: true, goals: true, night: true }; try { return { ...d, ...JSON.parse(localStorage.getItem(OPTS_KEY) || '{}') }; } catch { return d; } })();

// ---------- Renderer, Szene, Licht ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd4ec);
scene.fog = new THREE.Fog(0x9fd4ec, 260, 640);
const hemi = new THREE.HemisphereLight(0xcfeefb, 0x7a8a50, 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d0, 2.15);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3;
scene.add(sun, sun.target);
const SUN_DIR = new THREE.Vector3(-0.55, 1, 0.42).normalize();
// Tag und Nacht: tagsüber exakt das bisherige Licht, abends warm, nachts dunkelblau – Lampen und Neon leuchten dann
const DEVW = devWorld(); if (DEVW != null) setNoSave(true);
setTheme(DEVW != null ? WORLDS[DEVW].theme : load()?.map ?? 'gruen'); setTreeTheme(THEME); setColorMap(themeColorMap(THEME));
if (THEME === 'terra') sun.shadow.mapSize.set(1024, 1024);   // Terra: riesige Karte, kleinere Schattenkarte spart viel
if (THEME === 'thai') sun.shadow.radius = 5;
const WARM = THEME === 'thai';   // Koh Sawan: warmes Tageslicht, weichere Schatten
const DAY = { sky: new THREE.Color(THEME_SKY[THEME] ?? 0x9fd4ec), hemi: new THREE.Color(WARM ? 0xf4ecd6 : 0xcfeefb), sun: new THREE.Color(WARM ? 0xffe4b8 : 0xfff0d0) };
const DUSK = { sky: new THREE.Color(0xe8a878), hemi: new THREE.Color(0xf0c8a8), sun: new THREE.Color(0xffa860) };
const NIGHT = { sky: new THREE.Color(0x111a30), hemi: new THREE.Color(0x4a5a90), sun: new THREE.Color(0x8aa0e0) };
const tmpC = new THREE.Color();
let nightLevel = 0;
function nightOf(hf) {
  if (hf >= 7 && hf < 18) return 0;
  if (hf >= 18 && hf < 21.5) return (hf - 18) / 3.5;
  if (hf >= 5 && hf < 7) return 1 - (hf - 5) / 2;
  return 1;
}
function applyDayNight(hf) {
  const n = opts.night || photo.on ? nightOf(hf) : 0, sm = n * n * (3 - 2 * n);
  nightLevel = sm; mats.w.userData.night.value = Math.max(0, (sm - 0.35) / 0.65);
  const mix = (key) => (sm < 0.5 ? tmpC.copy(DAY[key]).lerp(DUSK[key], sm * 2) : tmpC.copy(DUSK[key]).lerp(NIGHT[key], (sm - 0.5) * 2));
  scene.background.copy(mix('sky')); scene.fog.color.copy(scene.background);
  hemi.color.copy(mix('hemi')); hemi.intensity = (WARM ? 1.4 : 1.15) - 0.82 * sm;
  sun.color.copy(mix('sun')); sun.intensity = (WARM ? 1.8 : 2.15) - 1.75 * sm;
}

const mats = makeMaterials();
// Spiegelung für Chrom und Glas: kleine Himmelskugel als Umgebung
{
  const envScene = new THREE.Scene();
  const g = new THREE.SphereGeometry(10, 16, 8), cols = [];
  const top = new THREE.Color(0xcfeefb), bot = new THREE.Color(0xb0a070), mid = new THREE.Color(0x9fd4ec);
  for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10; const c = y > 0 ? mid.clone().lerp(top, y) : mid.clone().lerp(bot, -y); cols.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  envScene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const env = new THREE.PMREMGenerator(renderer).fromScene(envScene).texture;
  mats.c.envMap = env; mats.g.envMap = env; mats.c.envMapIntensity = 1.1;
}

const camera = new THREE.PerspectiveCamera(30, 1, 1, THEME === 'terra' ? 3400 : 2000);

// ---------- Welt ----------
if (THEME !== 'gruen') { hemi.groundColor.set({ wueste: 0xb89a68, lagune: 0x6a8a4a, russland: 0xd8e0e8, tropen: 0x5a9a4a, atoll: 0xe8dcc0, dschungel: 0x3a6a2a, mexiko: 0xc89a62, paris: 0xb8b0a0, terra: 0x8a9a6a, thai: 0x8baa54 }[THEME]); scene.background.copy(DAY.sky); }
const world = buildWorld(mats, scene);
const farm = createFarm(mats, world.root);
const atollTraffic = THEME === 'atoll' ? createAtollTraffic(mats, world.root) : null;
const terraTraffic = THEME === 'terra' ? createTerraTraffic(mats, scene) : null;
const terraLife = THEME === 'terra' ? createTerraLife(mats, scene) : THEME === 'thai' ? createThaiLife(mats, scene) : THEME === 'paris' ? createParisLife(mats, scene, world.ground) : null;
const jungle = THEME === 'dschungel' ? createJungleLife(mats, scene, world) : null;
const cityLife = THEME === 'mexiko' ? createCityLife(mats, scene, world) : null;
const RAIN_SKY = new THREE.Color(0x8a9a94);
const lab3d = createLab3d(mats);
let labView = false, labBox = { sheet: 0, top: 98, side: 0 };   // Maße von Menü und Leisten (alle 0,25 s gemessen, nicht jedes Bild)
const life = createLife(mats, scene, world);
// Fernansicht nur in der Stadt (viele Einzelteile): Welt und Farm je Material zusammengefasst
const farLod = THEME === 'mexiko' || THEME === 'thai' || THEME === 'terra' || THEME === 'paris' ? createFarLod(scene, world.root) : null;
let farOn = false, farKey = 2;
setFarView(camera, false);

// ---------- Spielstand ----------
let s = DEVW != null ? devState(DEVW) : load();
const hadSave = !!s;
if (!s) s = E.newGame();
PLACES.driss.name = rivalOf(s).place;
{ const L = localOf(s), W = worldOf(s);   // Sprungziele mit den Namen der aktuellen Welt
  PLACES.taziri.name = W.id === 'mexiko' ? 'Altstadt' : L.village; PLACES.hafen.name = L.port; PLACES.oliven.name = L.grove;
  PLACES.strand.name = W.id === 'dschungel' ? 'Flussufer' : W.id === 'russland' ? 'Seeufer' : 'Strand'; }
let speed = 1, lastSpeed = 1;
const pauses = new Set();
let dirty = true;

const api = {
  get s() { return s; },
  dev: { on: DEVW != null, check: checkPw, start: startDev, stop: stopDev, checkJump,
    jump: () => {   // echter Spielstand: jetzige Welt bleibt gespeichert, neuer Start in Welt 12
      if (DEVW != null) return { ok: false, why: 'Erst die Entwickler-Ansicht beenden.' };
      const n = E.jumpToImmo(s); if (!stash(s) || !save(n)) return { ok: false, why: 'Speichern hat nicht geklappt.' };
      setMaxWorld(n.world); s = n; speed = 0; try { sessionStorage.setItem('rif.arrive', '1'); } catch { /* egal */ } location.reload(); return { ok: true };
    } },
  get speed() { return pauses.size ? 0 : speed; },
  opts,
  setSpeed(v) { if (pauses.has('intro')) return; speed = v; if (v) lastSpeed = v; ui.updateTop(); },
  pauseFor(k, on) { if (on) pauses.add(k); else pauses.delete(k); ui.updateTop(); },
  save: () => save(s),
  changed: () => { dirty = true; save(s); },
  flyXZ: (x, z) => flyTo(x, z, 130),
  fly: (k) => { if (k === 'plantage') return flyFarm(); const p = PLACES[k]; if (p) flyTo(p.x, p.z, 110); },
  select: (pick, fly) => selectPick(pick, fly),
  clearSelection: () => { selected = null; },
  advanceWorld: (target) => {
    const before = JSON.stringify(s), r = E.advanceWorld(s, target); if (!r.ok) return r;
    // Erst alles sicher speichern, dann neu laden – klappt das Speichern nicht, bleibt alles wie vorher (kein stiller Rücksprung)
    if (!stash(s) || !save(r.next)) { s = JSON.parse(before); save(s); return { ok: false, why: 'Speichern hat nicht geklappt (Browser-Speicher voll?). Es wurde nichts bezahlt.' }; }
    setMaxWorld(r.next.world); s = r.next; speed = 0;
    try { sessionStorage.setItem('rif.arrive', '1'); } catch { /* egal */ } location.reload(); return r;
  },
  restartImmo: () => {
    const r = E.restartImmo(s); if (!r.ok) return r;
    if (!save(r.next)) return { ok: false, why: 'Speichern hat nicht geklappt. Es bleibt alles wie vorher.' };
    s = r.next; speed = 0; location.reload(); return r;
  },
  visitWorld: (w) => { if (w === (s.world ?? 0)) return; const t = loadSlot(w); if (!t) return; stash(s); s = t; speed = 0; save(s); location.reload(); },
  photo: (on) => setPhoto(on),
  maxWorld: () => Math.max(maxWorld(), s.world ?? 0),
  hasWorld: (w) => w === (s.world ?? 0) || !!loadSlot(w),
  newGame: (map = 'gruen') => { wipe(); try { for (let w = 0; w < WORLDS.length; w++) localStorage.removeItem(slotKey(w)); localStorage.removeItem(META); } catch { /* egal */ } s = E.newGame(); s.map = map; if (map !== THEME) { save(s); try { sessionStorage.setItem('rif.creator', '1'); } catch { /* egal */ } location.reload(); return; } shopApp.close(); shopApp.init(s); dirty = true; speed = 1; save(s); ui.closeSheet(); flyFarm(); ui.updateTop(); ui.updateGoal(); ui.showCreator(true, () => ui.toast(`Willkommen in ${worldOf(s).town}, ${s.player?.name ?? ''}!`, 'good')); },
  buildSound: () => buildSound(),
  labView: (on) => { labView = on; if (on) { lab3d.rebuild(s); lab3d.view.scroll = 0; uiT = 0; } },
  preview: (cv) => { try { return createPreview(cv); } catch { return null; } },
  goalCheck: () => {},   // Ziel-Leiste entfernt (Wunsch des Spielers)
  hintField: () => { const r = fieldRects(s)[0]; selected = new THREE.Vector3(r.x, 4.5, r.z); hintUntil = performance.now() + 7000; },
  showBuild: (id) => { buildSound(); const p = id === 'marina' ? { x: -154, z: 130 } : id === 'fleet' ? { x: -227, z: 135 } : id === 'port' ? (THEME === 'thai' ? { x: 228, z: 213 } : THEME === 'mexiko' ? { x: 181, z: -234 } : THEME === 'dschungel' ? { x: 52, z: 69 } : { x: 228, z: 222 }) : id === 'canopy' ? { x: -37, z: -164 } : id === 'garden' ? { x: -39.7, z: -145.4 } : id === 'vz' ? { x: (VZSITE.x0 + VZSITE.x1) / 2, z: (VZSITE.z0 + VZSITE.z1) / 2 } : id === 'hacienda' ? { x: -196, z: -159 } : id.startsWith('gp:') ? gpCenter(id.slice(3)) : id === 'club' ? { x: CLUB.x, z: CLUB.z } : id === 'res' ? { x: -154, z: 60 } : id.startsWith('plot:') ? PLOTS[id.slice(5)] : id.startsWith('feld:') ? fieldRects(s)[+id.slice(5)] : id === 'feld' ? fieldRects(s)[Math.max(0, s.fields.length - 1)] : LAND[id] ? { x: (LAND[id].region.x0 + LAND[id].region.x1) / 2, z: (LAND[id].region.z0 + LAND[id].region.z1) / 2 } : SPOTS[id]; if (p) flyTo(p.x, p.z, Math.min(cam.tdist, 95)); },
  applyOpts,
};
const ui = createUI(api);
const shopApp = createShopApp({ get s() { return s; }, changed: () => api.changed(), toast: (t, k) => ui.toast(t, k), buildSound, showBuild: (id) => api.showBuild(id) });
shopApp.init(s);
// Welt 12: Vermietungs-App statt Shop; Fotos der Häuser aus der 3D-Stadt für die Inserate
let photoBudget = 2;
const photoRT = new THREE.WebGLRenderTarget(320, 200), photoCam = new THREE.PerspectiveCamera(42, 1.6, 1, 900), photoCache = new Map(), photoBuf = new Uint8Array(320 * 200 * 4);
function housePhoto(B, o) {
  const key = `${B.id}:${o?.lv ?? 0}:${o?.use ?? ''}:${o?.work ? 1 : 0}`; if (photoCache.has(key)) return photoCache.get(key);
  if (photoCache.size > 160) photoCache.clear();
  if (photoBudget <= 0) return null; photoBudget--;   // höchstens zwei neue Fotos pro Bild, der Rest folgt beim nächsten Neuzeichnen
  const f = B.fronts[0], nx = f === 'e' ? 1 : f === 'w' ? -1 : 0, nz = f === 's' ? 1 : f === 'n' ? -1 : 0, h = 4 + B.floors * 3.2;
  // Kamera schräg von oben über der Straße (nie in einem Nachbarhaus), Blick auf die Fassade
  const fx = B.x + nx * (B.r[2] - B.r[0]) / 2, fz = B.z + nz * (B.r[3] - B.r[1]) / 2;
  photoCam.position.set(fx + nx * 22 + nz * 5, 2 + h + 16, fz + nz * 22 + nx * 5); photoCam.lookAt(fx, 2 + h * 0.45, fz); photoCam.updateMatrixWorld();
  const prev = renderer.getRenderTarget(); renderer.setRenderTarget(photoRT); renderer.render(scene, photoCam); renderer.readRenderTargetPixels(photoRT, 0, 0, 320, 200, photoBuf); renderer.setRenderTarget(prev);
  const c = document.createElement('canvas'); c.width = 320; c.height = 200; const g = c.getContext('2d'), img = g.createImageData(320, 200);
  for (let y = 0; y < 200; y++) img.data.set(photoBuf.subarray((199 - y) * 1280, (200 - y) * 1280), y * 1280);
  g.putImageData(img, 0, 0); const url = c.toDataURL('image/jpeg', 0.8); photoCache.set(key, url); return url;
}
const portalApp = createPortalApp({ get s() { return s; }, changed: () => api.changed(), toast: (t, k) => ui.toast(t, k), buildSound, select: (p, fly) => api.select(p, fly), housePhoto });
const fest = createFestival(mats, world.root);
const groundRay = new THREE.Raycaster(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -PARIS_PY), groundHit = new THREE.Vector3();
/** Punkt auf Straßenhöhe unter dem Finger (für den Baumodus) */
function groundAt(cx, cy) { groundRay.setFromCamera(new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1), camera); return groundRay.ray.intersectPlane(groundPlane, groundHit) ? { x: groundHit.x, z: groundHit.z } : null; }
const festBuild = createFestBuild({ get s() { return s; }, changed: () => api.changed(), toast: (t, k) => ui.toast(t, k), buildSound, flyXZ: (x, z, d) => flyTo(x, z, d ?? 120), fest, groundAt, openApp: () => api.openFestApp?.() });
api.openFestBuild = () => { ui.closeSheet(); festBuild.open(); };
const festApp = createFestApp({ get s() { return s; }, changed: () => api.changed(), toast: (t, k) => ui.toast(t, k), buildSound, openBuild: () => api.openFestBuild(), focusStage: () => api.focusStage() });
const festLive = createFestLive(world.root), festAudio = createFestAudio();
let festL = null;
/** Kamera auf die Bühne des laufenden Konzerts */
function focusStage() {
  const L = isImmo(s) ? liveEvent(s) : null, F = s.fest; if (!F) return;
  const id = L?.ev.acts[0]?.stage, it = F.items.find((o) => o.id === id) ?? F.items.find((o) => o.k.startsWith('stage_'));
  if (!it) { flyTo(232, 257, 120); return; }
  const fr = [[0, -1], [1, 0], [0, 1], [-1, 0]][it.r % 4]; cam.tyaw = Math.atan2(fr[0], fr[1]); flyTo(it.x + fr[0] * 14, it.z + fr[1] * 14, 62);
}
api.focusStage = focusStage;
/** Konzerte in Echtzeit erleben: während Einlass bis Abbau läuft die Zeit langsamer, wenn die Kamera beim Gelände ist */
const festSlow = () => { if (!isImmo(s) || !s.fest?.events?.length) return 1; let on = true; try { on = localStorage.getItem('rif.festSlow') !== '0'; } catch { /* egal */ } if (!on) return 1; const L = liveEvent(s); if (!L || !['einlass', 'live', 'finale', 'abbau'].includes(L.phase)) return 1; return Math.hypot(cam.x - 232, cam.z - 257) < 260 ? 4 : 1; };
const liveChip = document.createElement('button'); liveChip.id = 'fest-live'; liveChip.className = 'hidden'; document.getElementById('app').appendChild(liveChip);
liveChip.addEventListener('click', () => { ui.closeSheet(); focusStage(); });
const winBox = document.createElement('div'); winBox.id = 'festwin'; winBox.className = 'hidden'; document.getElementById('app').appendChild(winBox);
winBox.addEventListener('click', () => winBox.classList.add('hidden'));
function festUi() {
  const F = s.fest; if (!isImmo(s) || !F) { liveChip.classList.add('hidden'); return; }
  const L = festL && festL.phase !== 'geplant' ? festL : null;
  liveChip.classList.toggle('hidden', !L);
  if (L) liveChip.innerHTML = `<i class="${L.phase === 'live' || L.phase === 'finale' ? 'on' : ''}"></i><b>${L.phase === 'live' || L.phase === 'finale' ? 'LIVE' : L.label}</b><span>${L.ev.title}</span>`;
  if (F.last && F.shown !== F.last.id) {
    F.shown = F.last.id; const h = F.history.find((x) => x.id === F.last.id);
    if (h && F.last.sold) {   // Belohnung: ausverkauft (Antippen schließt, nach 5 s von selbst)
      winBox.innerHTML = `<div class="fw-card"><div class="fw-conf">${Array.from({ length: 28 }, (_, k) => `<i style="--x:${(k * 37) % 100}%;--d:${(k % 7) * 0.12}s;--c:${['#e0662a', '#1f8a8a', '#f2c23a', '#e84a8a', '#fff'][k % 5]}"></i>`).join('')}</div><small>${h.title}</small><h1>AUSVERKAUFT!</h1><p><b>${h.visitors.toLocaleString('de-DE')}</b> Besucher · ${'★'.repeat(Math.round(h.stars))}</p><p class="${h.profit >= 0 ? 'good' : 'bad'}">${h.profit >= 0 ? '+' : '−'}${Math.abs(Math.round(h.profit)).toLocaleString('de-DE')} DH</p><em>Tippen zum Schließen</em></div>`;
      winBox.classList.remove('hidden'); buildSound(); try { navigator.vibrate?.([30, 60, 30]); } catch { /* egal */ } setTimeout(() => winBox.classList.add('hidden'), 5000);
    }
  }
}
api.openFestApp = (t) => { ui.closeSheet(); festBuild.close(); festApp.open(t); };
document.getElementById('chip-shop').addEventListener('click', () => { ui.closeSheet(); if (isImmo(s)) portalApp.open(); else shopApp.open(); });

function applyOpts() {
  try { localStorage.setItem(OPTS_KEY, JSON.stringify(opts)); } catch { /* egal */ }
  renderer.shadowMap.enabled = opts.shadows;
  setSound(opts.sound);
  document.getElementById('status').classList.toggle('no-goal', !opts.goals);
  sun.castShadow = opts.shadows;
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  resize();
}

// ---------- Kamera (isometrisch, weich) ----------
function farmCenter() {
  const regs = [LAND.hof.region, ...(s.land ?? []).map((k) => LAND[k].region)];
  const x0 = Math.min(...regs.map((r) => r.x0)), x1 = Math.max(...regs.map((r) => r.x1)), z0 = Math.min(...regs.map((r) => r.z0)), z1 = Math.max(...regs.map((r) => r.z1));
  return { x: (x0 + x1) / 2 + 2, z: (z0 + z1) / 2, span: Math.max(x1 - x0, z1 - z0) };
}
const farmDist = () => Math.min(220, 70 + farmCenter().span * 0.45 + s.fields.length * 3 + Object.values(s.upgrades).reduce((a, b) => a + b, 0) * 1.5);
const C0 = farmCenter();
const cam = { x: C0.x, z: C0.z, dist: farmDist(), yaw: 0.7, tx: C0.x, tz: C0.z, tdist: farmDist(), tyaw: 0.7 };
function flyFarm() { if (isImmo(s)) { flyTo(-15, -92, 120); return; } const c = farmCenter(); flyTo(c.x, c.z, farmDist()); }
let hintUntil = 0;
const farmBtn = document.getElementById('farm-btn');
farmBtn.addEventListener('click', () => { ui.closeSheet(); flyFarm(); });
const pitchOf = (d) => 0.7 + Math.min(1, Math.max(0, (d - 30) / 260)) * 0.32;
let follow = -1, camY = null;   // follow: Index der Gondel, der die Kamera folgt (-1 = keine)
function flyTo(x, z, dist) { follow = -1; cam.tx = x; cam.tz = z; if (dist) cam.tdist = dist; }
function updateCamera(dt) {
  const k = 1 - Math.exp(-dt * 7);
  cam.x += (cam.tx - cam.x) * k; cam.z += (cam.tz - cam.z) * k; cam.dist += (cam.tdist - cam.dist) * k;
  let dy = cam.tyaw - cam.yaw; cam.yaw += dy * k;
  if (follow >= 0 && cityLife) { const g = cityLife.gondolaPos(follow); cam.tx = g.x; cam.tz = g.z; }
  const gy = follow >= 0 && cityLife ? Math.max(world.ground(cam.x, cam.z), cityLife.gondolaPos(follow).y) : world.ground(cam.x, cam.z);
  camY = camY == null ? gy : camY + (gy - camY) * k;
  const p = photo.on ? photo.pitch : pitchOf(cam.dist), y = camY;
  camera.position.set(cam.x + Math.sin(cam.yaw) * Math.cos(p) * cam.dist, y + Math.sin(p) * cam.dist, cam.z + Math.cos(cam.yaw) * Math.cos(p) * cam.dist);
  if (photo.on) camera.position.y = Math.max(camera.position.y, world.ground(camera.position.x, camera.position.z) + 1.2);
  camera.lookAt(cam.x, y + (photo.on ? photo.lift : 0), cam.z);
  scene.fog.near = 120 + cam.dist * 1.2; scene.fog.far = 360 + cam.dist * 2.2;
  if (THEME === 'terra') { scene.fog.near = 160 + cam.dist * 1.4; scene.fog.far = 480 + cam.dist * 2.4; }
  if (THEME === 'dschungel') { scene.fog.near *= 0.75; scene.fog.far *= 0.85; }
  // Schatten folgt dem Blickpunkt
  const span = Math.min(150, 40 + cam.dist * 0.7);
  const sc = sun.shadow.camera;
  if (sc.right !== span) { sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span; sc.near = 1; sc.far = 400; sc.updateProjectionMatrix(); }
  sun.target.position.set(cam.x, 0, cam.z);
  sun.position.set(cam.x + SUN_DIR.x * 160, SUN_DIR.y * 160, cam.z + SUN_DIR.z * 160);
}
function panBy(dx, dy) {
  const f = cam.dist / Math.max(300, innerHeight) * 1.25;
  const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  cam.tx += (-dx * cy - dy * sy) * f; cam.tz += (dx * sy - dy * cy) * f;
  cam.tx = Math.max(CX - HALF + 10, Math.min(CX + HALF - 10, cam.tx)); cam.tz = Math.max(CZ - HALF + 10, Math.min(CZ + HALF - 10, cam.tz));
}
const zoomBy = (f) => { cam.tdist = Math.max(photo.on ? 6 : 28, Math.min(THEME === 'terra' ? 1100 : 650, cam.tdist * f)); };

// ---------- Drehbare Kamera (nur Welt 12): Knopf am Rand schaltet „Ziehen = Drehen“, zweiter Knopf richtet wieder aus ----------
const YAW0 = 0.7;
let rotMode = false;
const camRot = isImmo(s) ? (() => {
  const wrap = document.createElement('div'); wrap.id = 'cam-rot';
  wrap.innerHTML = `<button class="cr-turn" aria-label="Kamera drehen" title="Kamera drehen"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg></button>
    <button class="cr-reset hidden" aria-label="Ausrichtung zurücksetzen" title="Nach Norden ausrichten"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 3l4 9h-8z" fill="#ff5a3c"/><path d="M12 21l-4-9h8z" fill="#9aa6c0"/></svg></button>`;
  document.getElementById('app').appendChild(wrap);
  const turn = wrap.querySelector('.cr-turn'), reset = wrap.querySelector('.cr-reset');
  turn.addEventListener('click', () => { rotMode = !rotMode; turn.classList.toggle('on', rotMode); ui.toast(rotMode ? 'Drehen: mit einem Finger ziehen. Nochmal tippen zum Verschieben.' : 'Verschieben wie gewohnt.', 'info', undefined, 2200); });
  reset.addEventListener('click', () => { cam.tyaw = YAW0 + Math.round((cam.tyaw - YAW0) / (Math.PI * 2)) * Math.PI * 2; });
  return { tick() { reset.classList.toggle('hidden', Math.abs(Math.atan2(Math.sin(cam.tyaw - YAW0), Math.cos(cam.tyaw - YAW0))) < 0.05); } };
})() : null;

// ---------- Eingabe ----------
const ptrs = new Map();
let gesture = null, downAt = 0, moved = 0;
canvas.addEventListener('pointerdown', (e) => {
  try { canvas.setPointerCapture(e.pointerId); } catch { /* egal */ }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button });
  if (ptrs.size === 1) { downAt = performance.now(); moved = 0; }
  gesture = null;
});
canvas.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  if (ptrs.size === 1) {
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 8 && follow >= 0 && !labView) { follow = -1; ui.toast('Gondel-Kamera beendet', 'info'); }
    if (labView) { lab3d.view.scroll -= dy * lab3d.view.unitsPerPx; }
    else if (p.b === 2 || e.shiftKey || rotMode) { cam.tyaw -= dx * (rotMode ? 0.009 : 0.006); }
    else panBy(dx, dy);
  } else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    const before = { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x) };
    p.x = e.clientX; p.y = e.clientY;
    const after = { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x) };
    if (before.d > 10 && !labView) zoomBy(before.d / after.d);

    // Kein Drehen beim Zoomen mit zwei Fingern (Wunsch des Spielers)
    panBy(after.cx - before.cx, after.cy - before.cy);
    moved += 99;
    return;
  }
  p.x = e.clientX; p.y = e.clientY;
});
function endPtr(e) {
  const p = ptrs.get(e.pointerId); if (!p) return;
  ptrs.delete(e.pointerId);
  if (ptrs.size === 0 && moved < 8 && performance.now() - downAt < 450 && p.b !== 2) { if (labView) { const r = lab3d.pick(e.clientX, e.clientY, innerWidth, innerHeight); if (r) ui.labRoom(r); } else if (festBuild.on) festBuild.tap(e.clientX, e.clientY); else if (!photo.on) pickAt(e.clientX, e.clientY); }
}
canvas.addEventListener('pointerup', endPtr);
canvas.addEventListener('pointercancel', (e) => ptrs.delete(e.pointerId));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (labView) lab3d.view.scroll += e.deltaY * lab3d.view.unitsPerPx * 0.6; else zoomBy(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input')) return;
  keys.add(e.key.toLowerCase());
  if (e.key === ' ') { e.preventDefault(); api.setSpeed(speed ? 0 : lastSpeed); }
  if (['1', '2', '3', '4'].includes(e.key)) api.setSpeed([1, 2, 4, 4][+e.key - 1]);
  if (e.key === 'Escape') { if (photo.on) setPhoto(false); else ui.closeSheet(); }
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
function keyInput(dt) {
  const v = 600 * dt;
  if (keys.has('w') || keys.has('arrowup')) panBy(0, v);
  if (keys.has('s') || keys.has('arrowdown')) panBy(0, -v);
  if (keys.has('a') || keys.has('arrowleft')) panBy(v, 0);
  if (keys.has('d') || keys.has('arrowright')) panBy(-v, 0);
  if (keys.has('q')) cam.tyaw += dt * 1.6;
  if (keys.has('e')) cam.tyaw -= dt * 1.6;
  if (keys.has('+') || keys.has('=')) zoomBy(1 - dt * 1.5);
  if (keys.has('-')) zoomBy(1 + dt * 1.5);
}

// ---------- Auswahl ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
ray.layers.enable(LAYER_NEAR);   // Originale bleiben antippbar, auch wenn aus der Ferne die Kopie zu sehen ist
let selected = null;
const marker = document.getElementById('marker');
function pickAt(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (cityLife) { const g = cityLife.gondolaAt(ray.ray), h0 = ray.intersectObjects([...world.pickables, ...farm.pickables], true).find((h) => h.object.userData.pick); if (g >= 0 && (!h0 || h0.distance > ray.ray.origin.distanceTo(cityLife.gondolaPos(g)) - 2)) { if (ui.detail) ui.closeSheet(); follow = g; cam.tdist = Math.min(cam.tdist, 55); selected = null; ui.toast('Kamera fährt mit der Gondel – Karte ziehen zum Beenden', 'info'); return; } }
  const hits = ray.intersectObjects([...world.pickables, ...farm.pickables], true);
  const hit = hits.find((h) => h.object.userData.pick);
  if (isImmo(s) && !hit) {   // Welt 12: jedes Stadthaus ist antippbar (Treffpunkt → Haus)
    const any = ray.intersectObjects(scene.children, true).find((h) => h.object.isMesh && h.object.visible);
    if (any && inFest(any.point.x, any.point.z)) { selectPick({ kind: 'fest' }, false); return; }
    if (any) { const p = any.point, B = immoBuildings().find((b) => p.x > b.r[0] - 0.8 && p.x < b.r[2] + 0.8 && p.z > b.r[1] - 0.8 && p.z < b.r[3] + 0.8); if (B) { selectPick({ kind: 'immo', id: B.id }, false); return; } }
  }
  if (hit) selectPick(hit.object.userData.pick, false, hit.object);
  else if (ui.detail) ui.closeSheet();
}
function selectPick(pick, fly, obj) {
  if (pick.kind === 'building' && pick.id === 'labor') { ui.openTab('labor'); return; }
  if (pick.kind === 'shop') { ui.closeSheet(); shopApp.open(); return; }
  if (pick.kind === 'fest') { selected = new THREE.Vector3(238, 18, 256); ui.openDetail(pick); return; }
  if (pick.kind === 'immo') { const B = immoById(pick.id); if (B) { selected = new THREE.Vector3(B.x, 4 + B.floors * 3.2 + 6, B.z); if (fly) flyTo(B.x, B.z, Math.min(cam.tdist, 110)); } ui.openDetail(pick); return; }
  let target = obj;
  if (!target) target = [...world.pickables, ...farm.pickables].find((g) => { const p = g.userData.pick; return p && p.kind === pick.kind && p.id === pick.id && p.idx === pick.idx; });
  let top = null;
  if (target) {
    let g = target; while (g.parent && !g.parent.userData?.pick && !g.userData.pick?.root) { if (g.parent.userData?.pick) g = g.parent; else break; }
    const grp = target.userData.pick && target.parent?.userData?.pick ? target.parent : target;
    const box = new THREE.Box3().setFromObject(grp);
    top = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y + 1.2, (box.min.z + box.max.z) / 2);
    if (fly) flyTo(top.x, top.z, Math.min(cam.tdist, 110));
  }
  selected = top;
  ui.openDetail(pick);
}
const proj = new THREE.Vector3();
function updateMarker() {
  if (labView) { marker.style.display = 'none'; farmBtn.classList.add('hidden'); return; }
  { const c = farmCenter(); farmBtn.classList.toggle('hidden', Math.hypot(cam.tx - c.x, cam.tz - c.z) < 50 + c.span * 0.3); }
  if (!selected || (!ui.detail && performance.now() > hintUntil)) { marker.style.display = 'none'; return; }
  proj.copy(selected).project(camera);
  if (proj.z > 1) { marker.style.display = 'none'; return; }
  marker.style.display = 'block';
  marker.style.transform = `translate(${(proj.x * 0.5 + 0.5) * innerWidth}px, ${(-proj.y * 0.5 + 0.5) * innerHeight}px)`;
}

// ---------- Schwebende Zahlen (Ernte, Verkauf) ----------
const labels = [];
const nearFarm = () => { const c = farmCenter(); return Math.hypot(cam.x - c.x, cam.z - c.z) < 90 + c.span * 0.4 && cam.dist < 210; };
const soundVol = () => Math.max(0.35, Math.min(1, 140 / cam.dist));
function floatLabel(x, y, z, text, kind, delay) {
  const el = document.createElement('div'); el.className = `float-label ${kind}`; el.textContent = text;
  document.getElementById('app').appendChild(el);
  labels.push({ el, p: new THREE.Vector3(x, y, z), t: -delay, dur: 2.2 });
}
function updateLabels(dt) {
  for (let i = labels.length - 1; i >= 0; i--) {
    const L = labels[i]; L.t += dt;
    if (L.t >= L.dur) { L.el.remove(); labels.splice(i, 1); continue; }
    if (L.t < 0 || labView) { L.el.style.opacity = 0; continue; }
    proj.copy(L.p); proj.y += L.t * 2.2; proj.project(camera);
    const u = L.t / L.dur;
    L.el.style.opacity = u < 0.15 ? u / 0.15 : u > 0.7 ? (1 - u) / 0.3 : 1;
    L.el.style.transform = `translate(${(proj.x * 0.5 + 0.5) * innerWidth}px, ${(-proj.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -50%) scale(${u < 0.12 ? 0.6 + u / 0.12 * 0.5 : 1.1 - Math.min(0.1, (u - 0.12))})`;
    if (proj.z > 1) L.el.style.opacity = 0;
  }
}

// ---------- Größe ----------
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, opts.hires ? 2 : 1);
  renderer.setPixelRatio(dpr);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  // Auf schmalen Hochkant-Bildschirmen etwas weiter Sicht
  camera.fov = innerWidth < innerHeight ? 38 : 30;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

// ---------- Welt an den Spielstand anpassen ----------
let propSig = '';
function syncWorld() {
  let changed = farm.rebuild(s);
  const ps = PROPERTIES.map((p) => (s.properties[p.id] ? 1 : 0)).join('');
  if (ps !== propSig) { propSig = ps; changed = true; }
  for (const p of PROPERTIES) {
    const spot = world.propertySpots[p.id]; if (!spot) continue;
    const owned = !!s.properties[p.id];
    spot.sign.visible = !owned; spot.flag.visible = owned;
  }
  if (changed) farLod?.invalidate();   // Fernansicht neu zusammenfassen, sobald sie wieder gebraucht wird
  dirty = false;
}

// ---------- Fotomodus ----------
const photo = { on: false, hour: 12, pitch: 0.8, lift: 0, shoot: false, blob: null, url: '', back: null };
const PH_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="3"/><rect x="8" y="4" width="8" height="4" rx="1.5"/><circle cx="12" cy="13.5" r="4" class="lens"/></svg>';
function photoUI() {
  let el = document.getElementById('photo-ui'); if (el) return el;
  el = document.createElement('div'); el.id = 'photo-ui';
  el.innerHTML = `<div class="ph-panel">
      <div class="ph-row"><span>Tageszeit</span><input type="range" id="ph-hour" min="0" max="23.9" step="0.1"><b id="ph-hour-v"></b></div>
      <div class="ph-row"><span>Neigung</span><input type="range" id="ph-pitch" min="0.06" max="1.5" step="0.01"><b id="ph-pitch-v"></b></div>
      <div class="ph-row"><span>Drehung</span><input type="range" id="ph-yaw" min="-3.1416" max="3.1416" step="0.01"><b></b></div>
      <div class="ph-row"><span>Weite</span><input type="range" id="ph-dist" min="0" max="1" step="0.001"><b></b></div>
      <div class="ph-btns"><button class="btn ghost small" id="ph-hide">Regler weg</button><button class="ph-shot" id="ph-shot" aria-label="Foto aufnehmen">${PH_ICON}</button><button class="btn ghost small" id="ph-exit">Fertig</button></div>
    </div>
    <button class="ph-show hidden" id="ph-show" aria-label="Regler zeigen">${PH_ICON}</button>
    <div class="ph-flash"></div>
    <div class="ph-prev hidden" id="ph-prev"><div class="card"><img id="ph-img" alt="Dein Foto"><div class="ph-pbtns"><button class="btn ghost" id="ph-again">Zurück</button><button class="btn" id="ph-share">Teilen / Sichern</button></div></div></div>`;
  document.getElementById('app').appendChild(el);
  const $ = (id) => document.getElementById(id);
  const DMIN = 6, DMAX = 650, dTo = (v) => DMIN * Math.pow(DMAX / DMIN, v), dFrom = (d) => Math.log(d / DMIN) / Math.log(DMAX / DMIN);
  const fmtH = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
  const sync = () => {
    $('ph-hour').value = photo.hour; $('ph-hour-v').textContent = fmtH(photo.hour);
    $('ph-pitch').value = photo.pitch; $('ph-pitch-v').textContent = `${Math.round(photo.pitch * 57.3)}°`;
    $('ph-yaw').value = Math.atan2(Math.sin(cam.tyaw), Math.cos(cam.tyaw)); $('ph-dist').value = dFrom(cam.tdist);
  };
  const fill = () => el.querySelectorAll('input[type=range]').forEach((r) => r.style.setProperty('--p', `${((r.value - r.min) / (r.max - r.min)) * 100}%`));
  el.addEventListener('input', fill);
  photo.sync = () => { sync(); fill(); };
  photo.syncDist = () => { const r = $('ph-dist'); if (document.activeElement === r) return; r.value = dFrom(cam.tdist); r.style.setProperty('--p', `${r.value * 100}%`); };
  $('ph-hour').oninput = (e) => { photo.hour = +e.target.value; $('ph-hour-v').textContent = fmtH(photo.hour); };
  $('ph-pitch').oninput = (e) => { photo.pitch = +e.target.value; photo.lift = photo.pitch < 0.35 ? (0.35 - photo.pitch) * 8 : 0; $('ph-pitch-v').textContent = `${Math.round(photo.pitch * 57.3)}°`; };
  $('ph-yaw').oninput = (e) => { const v = +e.target.value, cur = cam.tyaw; cam.tyaw = cur + Math.atan2(Math.sin(v - cur), Math.cos(v - cur)); };
  $('ph-dist').oninput = (e) => { cam.tdist = dTo(+e.target.value); };
  $('ph-hide').onclick = () => { el.classList.add('bare'); $('ph-show').classList.remove('hidden'); };
  $('ph-show').onclick = () => { el.classList.remove('bare'); $('ph-show').classList.add('hidden'); };
  $('ph-exit').onclick = () => setPhoto(false);
  $('ph-shot').onclick = () => { photo.shoot = true; };
  $('ph-again').onclick = () => $('ph-prev').classList.add('hidden');
  $('ph-share').onclick = async () => {
    if (!photo.blob) return;
    const name = `rif-empire-${s.company ? s.company.replace(/[^\w-]+/g, '-').toLowerCase() + '-' : ''}tag-${s.day}.png`;
    const file = new File([photo.blob], name, { type: 'image/png' });
    try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Rif Empire' }); return; } } catch (err) { if (err?.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = photo.url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    ui.toast('Foto gespeichert.', 'good', undefined, 2000);
  };
  return el;
}
function setPhoto(on) {
  if (on === photo.on || (on && labView)) return;
  const el = photoUI();
  photo.on = on;
  document.getElementById('app').classList.toggle('photo-mode', on);
  el.classList.toggle('on', on); el.classList.remove('bare'); document.getElementById('ph-show').classList.add('hidden'); document.getElementById('ph-prev').classList.add('hidden');
  if (on) {
    ui.closeSheet(); selected = null;
    photo.back = { dist: cam.tdist, yaw: cam.tyaw };
    photo.hour = s.hour + Math.min(0.999, acc / HOUR_SEC); photo.pitch = pitchOf(cam.dist); photo.lift = 0;
    pauses.add('photo'); photo.sync();
  } else {
    pauses.delete('photo');
    if (photo.back) { cam.tdist = Math.max(28, photo.back.dist); cam.tyaw = photo.back.yaw; }
  }
  ui.updateTop();
}
function shootPhoto() {
  // Ein Bild in höherer Auflösung rendern, sofort abgreifen, dann zurück
  const pr = renderer.getPixelRatio(), hi = Math.min(3, Math.max(2, devicePixelRatio || 1), 4096 / Math.max(innerWidth, innerHeight));
  renderer.setPixelRatio(hi); renderer.setSize(innerWidth, innerHeight, false);
  renderer.render(scene, camera);
  canvas.toBlob((b) => {
    if (!b) return;
    if (photo.url) URL.revokeObjectURL(photo.url);
    photo.blob = b; photo.url = URL.createObjectURL(b);
    document.getElementById('ph-img').src = photo.url;
    document.getElementById('ph-prev').classList.remove('hidden');
  }, 'image/png');
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false);
  const fl = document.querySelector('#photo-ui .ph-flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
  try { navigator.vibrate?.(20); } catch { /* egal */ }
}

// ---------- Spieltakt ----------
let shopT = 0, acc = 0, uiT = 0, plantT = 0, saveDay = s.day, last = performance.now();
function step(now) {
  photoBudget = 2;
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!document.hidden) s.playSec = (s.playSec ?? 0) + dt;   // echte Spielzeit (nur solange das Spiel sichtbar ist)
  const sp = api.speed;
  if (!s.bankrupt && sp > 0) {
    acc += dt * sp / festSlow();
    while (acc >= HOUR_SEC) {
      acc -= HOUR_SEC;
      const notes = simHour(s);
      // Nur kurze, nicht blockierende Hinweise für Ernstes – alles andere landet still im Nachrichten-Bereich
      // Viele Ernten in einer Stunde (oder hohe Geschwindigkeit): nur ein Ernte-Schild und ein Ton
      const anims = notes.filter((n) => n.kind === 'anim'), many = anims.length > 2 || (sp >= 4 && anims.length > 1);
      if (many) { const r = farm.fieldCenter(anims[0].field); floatLabel(r.x, 5, r.z, `+${Math.round(anims.reduce((a, n) => a + n.kg, 0)).toLocaleString('de-DE')} kg · ${anims.length} Felder`, 'harvest', 2.6); if (nearFarm()) harvestSound(soundVol()); }
      for (const n of notes) {
        if (n.kind === 'bad' || n.kind === 'warn') ui.toast(n.text, n.kind, undefined, 3000);
        if (n.kind === 'anim') { farm.harvestFx(n.field, n.strain); if (!many) { const r = farm.fieldCenter(n.field); floatLabel(r.x, 5, r.z, `+${Math.round(n.kg)} kg ${strainOf(n.strain).name}`, 'harvest', 2.6); if (nearFarm()) harvestSound(soundVol()); } }
        if (n.kind === 'ship') { const L = s.shop?.capacity ?? 0; life.ship?.(n.ship, 1, L); if (L >= 12 && Math.random() < 0.3) life.ship?.('shoplkw', L >= 14 ? 3 : 2); if (L >= 13 && (s.shop.region ?? 0) >= 3 && Math.random() < 0.12) life.ship?.('flug'); }
        if (n.kind === 'labdone') { buildSound(); ui.toast(s.log.find((l) => l.text.startsWith('Neue Sorte synthetisiert'))?.text ?? 'Neue Sorte synthetisiert.', 'good', 'leaf', 4000); }
        if (n.kind === 'sale' && n.dh) { floatLabel(SPOTS.lager.x + 6, 6, SPOTS.lager.z, `+${Math.round(n.dh).toLocaleString('de-DE')} DH`, 'money', 0); if (nearFarm()) coinSound(soundVol()); if (s.upgrades.fuhrpark && Math.random() < 0.5) life.ship?.('lkw', Math.min(3, s.upgrades.fuhrpark)); if (s.upgrades.fuhrpark >= 4 && Math.random() < 0.4) life.ship?.('flug'); if (s.res?.parts.includes('helipad') && Math.random() < 0.3) life.ship?.('heli'); }
      }
      api.goalCheck();
      dirty = true;
      if (s.bankrupt) { save(s); ui.showBankrupt(s); break; }
      if (s.day !== saveDay) { saveDay = s.day; save(s); if (!ui.mixing) ui.render(); }   // im Mischkessel nicht neu aufbauen (Tipps gingen verloren)
    }
  }
  if (dirty) syncWorld();
  keyInput(dt); camRot?.tick();
  updateCamera(dt);
  world.waterMat.userData.time.value = now / 1000;
  // Im Labor ist die Welt nicht zu sehen: Leben, Pflanzen und Stadt nicht unsichtbar mitrechnen
  if (!labView) life.update(dt, s, sp, cam);
  if (!labView) atollTraffic?.update(dt, now / 1000);
  if (!labView && speed > 0) terraTraffic?.update(dt, cam);
  if (!labView) terraLife?.update(dt, now / 1000, cam, s);
  plantT -= dt; if (plantT <= 0 && !labView) { plantT = 0.25; farm.updatePlants(s, now / 1000, 4); }
  const hourNow = photo.on ? photo.hour : s.hour + Math.min(0.999, acc / HOUR_SEC);
  farm.setLod(cam.dist > (s.fields.length > 60 ? 110 : 160));   // große Farmen schalten früher auf einfache Pflanzen um
  if (farLod) {   // Stadt aus der Höhe: zusammengefasste Kopie ab ~200 m, kleine Figuren erst ab ~300 m ausblenden
    const want = !labView && !photo.on && cam.dist > (farOn ? 185 : 200), figs = cam.dist < 300 || photo.on, key = (want ? 1 : 0) + (figs ? 2 : 0);
    if (want) farLod.ensure();
    if (key !== farKey) { farKey = key; farOn = want; setFarView(camera, want, figs); }
  }
  if (world.smallDeco) world.smallDeco.visible = cam.dist < 230;   // Kleindeko nur aus der Nähe
  const arrived = labView ? 0 : farm.update(dt, now / 1000, s, hourNow);
  if (arrived && nearFarm() && Math.random() < 0.5) tickSound(soundVol());
  updateLabels(dt);
  uiT -= dt; if (uiT <= 0) { uiT = 0.25; if (labView) labBox = { sheet: (document.getElementById('app').classList.contains('sheet-open') && innerWidth < 760 ? document.getElementById('sheet').offsetHeight : 0) + document.getElementById('nav').offsetHeight, top: document.getElementById('topbar').offsetHeight + 46, side: document.getElementById('app').classList.contains('sheet-open') && innerWidth >= 760 ? document.getElementById('sheet').offsetWidth + 12 : 0 }; if (photo.on) photo.syncDist(); ui.updateTop(); ui.refresh(); const nn = isImmo(s) ? (s.portal?.apps?.length ?? 0) : shopApp.newOrders(s), el = document.getElementById('shop-new'); el.textContent = nn > 9 ? '9+' : nn; el.classList.toggle('hidden', !nn); }
  if (isImmo(s)) { fest.update(s, dt); festL = festLive.update(s, dt, now / 1000, camera, hourNow, sp / (HOUR_SEC * festSlow()), nightLevel, festAudio); }
  shopT -= dt; if (shopT <= 0) { shopT = 1; if (shopApp.isOpen()) shopApp.render(); if (portalApp.isOpen) portalApp.render(); festApp.tick(); festUi(); }
  updateMarker();
  applyDayNight(hourNow);
  if (cityLife && !labView) cityLife.update(dt, now / 1000, hourNow, cam);
  if (jungle && !labView) { const rn = jungle.update(dt, now / 1000, s.day, hourNow, cam, camera); if (rn > 0.01) { hemi.intensity *= 1 - 0.25 * rn; sun.intensity *= 1 - 0.55 * rn; scene.background.lerp(RAIN_SKY, 0.4 * rn); scene.fog.color.copy(scene.background); } }
  if (labView) { lab3d.rebuild(s); lab3d.update(dt, s, innerWidth, innerHeight, labBox.sheet, labBox.top, labBox.side); renderer.render(lab3d.scene, lab3d.camera); }
  else if (photo.shoot) { photo.shoot = false; shootPhoto(); }
  else renderer.render(scene, camera);
  requestAnimationFrame(step);
}

addEventListener('visibilitychange', () => { if (document.hidden) save(s); });
addEventListener('pagehide', () => save(s));

// Start
applyOpts();
syncWorld();
farm.updatePlants(s, 0);
updateCamera(1);
ui.updateTop();
// Startbild: mindestens 3 Sekunden ab Seitenaufruf, dann ausblenden (kein Ladebalken)
setTimeout(() => { const sp = document.getElementById('splash'); sp?.classList.add('done'); setTimeout(() => sp?.remove(), 700); }, Math.max(0, 3000 - performance.now()));
pauses.add('intro');
ui.updateGoal();
const startTip = () => ui.toast('Tippe auf Gebäude und Felder, um sie zu verwalten.', 'info', 'plantage', 4500);
let pendingCreator = false; try { pendingCreator = !!sessionStorage.getItem('rif.creator'); sessionStorage.removeItem('rif.creator'); } catch { /* egal */ }
let arrive = false; try { arrive = !!sessionStorage.getItem('rif.arrive'); sessionStorage.removeItem('rif.arrive'); } catch { /* egal */ }
if (DEVW != null) {   // Entwickler-Ansicht: gleich ins Spiel, angehalten, Hinweisleiste mit Beenden
  pauses.delete('intro'); speed = 0; flyFarm(); ui.updateTop();
  const bar = document.createElement('div'); bar.id = 'devbar';
  bar.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 62px);z-index:40;background:#1a2230;border:1px solid #e8573a;color:#f2ece0;border-radius:12px;padding:6px 10px;font:600 11px system-ui;display:flex;gap:8px;align-items:center;white-space:nowrap;max-width:calc(100vw - 24px)';
  bar.innerHTML = `<span>Entwickler · Welt ${DEVW + 1} · ohne Speichern</span><button style="background:#e8573a;color:#fff;border:0;border-radius:8px;padding:4px 10px;font:700 12px system-ui">Beenden</button>`;
  bar.querySelector('button').onclick = () => stopDev(); document.body.appendChild(bar);
}
else if (arrive) { pauses.delete('intro'); flyFarm(); ui.toast(`Willkommen in ${worldOf(s).town} – ${worldOf(s).name}. Neue Farm, neues Glück!`, 'good'); }
else if (pendingCreator) { pauses.delete('intro'); flyFarm(); ui.showCreator(true, () => { save(s); startTip(); ui.toast(`Willkommen in ${worldOf(s).town}, ${s.player?.name ?? ''}!`, 'good'); }); }
else ui.showIntro(hadSave,
  (map) => { pauses.delete('intro'); if (hadSave || map !== THEME) api.newGame(map); else { s.map = map; ui.showCreator(true, () => { save(s); startTip(); }); } },
  () => { pauses.delete('intro'); if (!s.company || !s.player) ui.showCreator(true); else if (s.bankrupt) ui.showBankrupt(s); });
requestAnimationFrame((t) => { last = t; step(t); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.__rif = { festBuild, festLive, get night() { return nightLevel; }, get s() { return s; }, E, world, cam, flyTo, api, ui, renderer, scene, camera, life, farm, atoll: atollTraffic, cityLife, get follow() { return follow; }, setSpeed: (v) => api.setSpeed(v), tick: (h) => { for (let i = 0; i < h; i++) simHour(s); dirty = true; } };
