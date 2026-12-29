import { PARIS_ROUTES, PARIS_PATROL } from './paris.js';
import { ALL_RECTS } from '../sim/data.js';
// Leben in der Welt: Arbeiter auf der Plantage, Leute im Dorf und am Hafen, Fahrzeuge auf den Straßen,
// Boote, Polizei-Streife (bei hoher Aufmerksamkeit), Traktor (bei Automatisierung), Staub und Pollen.

import * as NM from './napolimodels.js';
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import * as M from './models.js';
import { ROADS, FARM, PLACES, coastZ, THEME, isCity, cityCell, onHighway, waterAt } from './map.js';
import { BRIDGE } from './riverport.js';
import { fieldRects, loadout, PLOTS, PLOT_TYPES } from '../sim/data.js';
import { SPOTS } from './farm.js';

const FY = 2.0;
const PARIS = () => THEME === 'paris';
/** Saint-Valéry: Höhe der Dachterrasse unter einem Punkt (Arbeiter und Spielfigur bleiben auf den Dächern) */
const roofY = (x, z) => { for (const r of ALL_RECTS) if (Math.abs(x - r.x) < r.w / 2 + 1 && Math.abs(z - r.z) < r.d / 2 + 1.2) return r.y; return null; };
const rr = (a, b) => a + Math.random() * (b - a);

export function createLife(mats, scene, world) {
  const small = (g) => { g.traverse((o) => o.layers.set(1)); return g; };
  let figShadow = true;   // Schatten kleiner Figuren nur aus der Nähe (spart auf dem Handy viele Zeichenaufrufe)   // kleine Figuren: Ebene 1 (aus großer Höhe ausgeblendet)
  const root = new THREE.Group(); scene.add(root);

  // ---------- Figuren ----------
  const SHIRTS = [0xe8e4da, 0x3a6ab0, 0xc0392b, 0x6a8a4a, 0xd8a040, 0x8a5aa0, 0x4a4a4a, 0xb8862a];
  const bodyGeos = [], legGeo = (() => { const b = new VB(); M.personLeg(b, 0x3a3a44); return b.geometry(); })();
  for (let v = 0; v < 16; v++) {
    const b = new VB();
    const robe = v >= 10;
    M.personBody(b, robe ? [0xd8c8a8, 0x8a7a5a, 0x6a7a8a, 0xb8a888, 0x5a4a3a, 0xa86a4a][v - 10] : SHIRTS[v % SHIRTS.length], M.K.skin[v % 3], robe, robe ? 3 : [0, 1, 2, 0, 2][v % 5]);
    bodyGeos.push(b.geometry());
  }
  const pmat = mats.m;
  function makePerson(variant) {
    const g = new THREE.Group();
    const robe = variant >= 10;
    const body = new THREE.Mesh(bodyGeos[variant], pmat); body.castShadow = true;
    const hip = new THREE.Group(); hip.position.y = 0.75; g.add(hip);
    body.position.y = -0.75 + (robe ? 0 : 0); hip.add(body);
    const legs = [];
    if (!robe) for (const sx of [-0.13, 0.13]) { const l = new THREE.Mesh(legGeo, pmat); l.position.set(sx, 0, 0); l.userData.leg = 1; hip.add(l); legs.push(l); }
    body.position.y = -0.75;
    g.userData = { hip, legs, phase: Math.random() * 6 };
    root.add(small(g));
    return g;
  }
  function animateWalk(p, moving, dt, speed) {
    const u = p.g.userData;
    if (moving) { u.phase += dt * speed * 5.5; const s = Math.sin(u.phase); u.legs.forEach((l, i) => (l.rotation.x = (i ? s : -s) * 0.6)); u.hip.position.y = 0.75 + Math.abs(Math.cos(u.phase)) * 0.05; u.hip.rotation.x = 0; }
    else { u.legs.forEach((l) => (l.rotation.x *= 0.8)); }
  }

  // Arbeiter
  const workers = [];
  function setWorkerCount(n, s) {
    n = Math.min(24, n);
    while (workers.length < n) {
      const g = makePerson(Math.floor(Math.random() * 10));
      const f0 = PARIS() ? fieldRects(s)[workers.length % Math.max(1, s.fields.length)] : null;
      const p = { g, x: f0 ? f0.x + rr(-5, 5) : SPOTS.haus.x + rr(-3, 3), z: f0 ? f0.z : SPOTS.haus.z + 6, tx: 0, tz: 0, state: 'idle', t: rr(0, 2), field: 0 };
      g.position.set(p.x, FY, p.z); workers.push(p);
    }
    while (workers.length > n) { const p = workers.pop(); p.g.removeFromParent(); }
  }
  function pickWorkerTarget(p, s) {
    const n = s.fields.length;
    if ((Math.random() < 0.72 || PARIS()) && n > 0) {
      const r = fieldRects(s)[Math.floor(Math.random() * n)];
      const row = Math.floor(rr(0, (r.d - 2) / 1.5));
      p.tx = r.x + rr(-r.w / 2 + 1, r.w / 2 - 1); p.tz = r.z - r.d / 2 + 1.2 + row * 1.5 + 0.75; p.next = 'work';
    } else {
      const spot = [SPOTS.lager, SPOTS.trockner, SPOTS.haus, SPOTS.unterkunft][Math.floor(Math.random() * 4)];
      p.tx = spot.x + 7 + rr(-1, 1); p.tz = spot.z + rr(-3, 3); p.next = 'carry';
    }
    p.state = 'walk';
  }

  // ---------- Wachen: dunkle Kleidung, Mütze, Ausrüstung je nach Waffe; laufen Streife an der Mauer ----------
  const guardGeos = {};
  function guardGeo(arm) {
    if (guardGeos[arm]) return guardGeos[arm];
    const b = new VB();
    M.personBody(b, 0x23272f, M.K.skin[1], false, 0);
    b.box(0, 6.6, 0, 1.4, 0.6, 1.4, 0x15181d); b.box(0, 6.6, 0.8, 1.4, 0.2, 0.6, 0x15181d);   // Mütze mit Schirm
    b.box(0, 3.4, 0.65, 2.05, 1.6, 0.15, 0x3a3f2a);                                          // Weste
    if (arm === 'knueppel') b.box(1.45, 1.2, 0.4, 0.3, 2.6, 0.3, 0x1a1a1a);
    if (arm === 'pistole') b.box(-1.05, 2.4, 0.2, 0.4, 0.8, 0.6, 0x1a1a1a);
    if (arm === 'flinte' || arm === 'gewehr') { const L = arm === 'gewehr' ? 4.4 : 4; b.box(0, 3.6, 1.1, 0.35, 0.5, L, 0x1a1a1a, 'm', { yaw: 0.6, tilt: -0.25 }); if (arm === 'gewehr') b.box(0.3, 3.2, 1.3, 0.3, 0.9, 0.5, 0x1a1a1a, 'm', { yaw: 0.6 }); }
    return (guardGeos[arm] = b.geometry());
  }
  const PATROL = THEME === 'paris' ? PARIS_PATROL : [[FARM.x0 + 3, FARM.z0 + 3], [FARM.x1 - 4, FARM.z0 + 3], [FARM.x1 - 4, FARM.z1 - 3], [FARM.x0 + 3, FARM.z1 - 3]];
  const guards = []; let guardSig = '';
  function setGuards(s) {
    const lo = loadout(s), sig = lo.map((w) => w.arm ?? '-').join(',');
    if (sig === guardSig) return;
    guardSig = sig;
    guards.forEach((p) => p.g.removeFromParent()); guards.length = 0;
    lo.slice(0, 16).forEach((w, k) => {
      const g = new THREE.Group(), hip = new THREE.Group(); hip.position.y = 0.75; g.add(hip);
      const body = new THREE.Mesh(guardGeo(w.arm ?? 'none'), pmat); body.position.y = -0.75; body.castShadow = true; hip.add(body);
      const legs = [];
      for (const sx of [-0.13, 0.13]) { const l = new THREE.Mesh(legGeo, pmat); l.position.x = sx; l.userData.leg = 1; hip.add(l); legs.push(l); }
      g.userData = { hip, legs, phase: Math.random() * 6 };
      root.add(small(g));
      guards.push({ g, seg: k % 4, t: (k * 0.37) % 1, dir: k % 2 ? 1 : -1, pause: 0, x: 0, z: 0 });
    });
  }

  // ---------- Gebäude-Crews ab Stufe 5: Warnweste, Helm, laufen Runden um ihr Gebäude ----------
  const crewGeo = (() => { const b = new VB(); M.personBody(b, 0xf08a2a, M.K.skin[0], false, 0); b.box(0, 6.5, 0, 1.5, 0.7, 1.5, 0xf4d03a); b.box(0, 6.4, 0.75, 1.5, 0.2, 0.5, 0xf4d03a); b.box(0, 3.6, 0.65, 2.05, 0.4, 0.12, 0xf2f2f2); return b.geometry(); })();
  const CREW_AREA = { lager: [-48, -10, 8, 10], trockner: [-50, 14, 6, 7], werkstatt: [-38, 28, 6, 5], unterkunft: [-38, -47, 7, 4], presse: [-38, 12, 5, 4], bewaesserung: [-58, -50, 5, 4] };
  const crews = []; let crewSig = '';
  function setCrews(s) {
    const want = []; if (PARIS()) return;   // Saint-Valéry: Crews arbeiten in den Häusern
    for (const [k, a] of Object.entries(CREW_AREA)) { const L = s.upgrades[k] ?? 0; if (L >= 5) for (let i = 0; i < Math.min(3, 1 + Math.floor((L - 5) / 4)); i++) want.push([k, i, a]); }
    const sig = want.map((w) => w[0] + w[1]).join(',');
    if (sig === crewSig) return;
    crewSig = sig; crews.forEach((c) => c.g.removeFromParent()); crews.length = 0;
    for (const [, i, [cx, cz, hx, hz]] of want) {
      const g = new THREE.Group(), hip = new THREE.Group(); hip.position.y = 0.75; g.add(hip);
      const body = new THREE.Mesh(crewGeo, pmat); body.position.y = -0.75; body.castShadow = true; hip.add(body);
      const legs = []; for (const sx of [-0.13, 0.13]) { const l = new THREE.Mesh(legGeo, pmat); l.position.x = sx; l.userData.leg = 1; hip.add(l); legs.push(l); }
      g.userData = { hip, legs, phase: Math.random() * 6 }; root.add(small(g));
      const pts = [[cx - hx, cz - hz], [cx + hx, cz - hz], [cx + hx, cz + hz], [cx - hx, cz + hz]];
      crews.push({ g, pts, seg: i % 4, t: (i * 0.4) % 1, pause: 0, x: pts[i % 4][0], z: pts[i % 4][1] });
    }
  }

  // ---------- Clubgäste: nachts viele, tagsüber ein paar; schlendern über den Vorplatz und stehen Schlange ----------
  const guests = [];
  function updateGuests(s, dt, sdt, speed) {
    const c = s.club, night = s.hour >= 20 || s.hour <= 4;
    const want = c?.owned ? Math.min(32, night ? 6 + c.level * 5 : 1 + c.level) : 0;
    while (guests.length < want) { const g = makePerson(Math.floor(Math.random() * 10)); const p = PARIS() ? { g, x: rr(-46, -20), z: rr(58.6, 61.4), tx: 0, tz: 0, t: rr(0, 3), state: 'idle' } : { g, x: rr(73, 80), z: rr(-17, -2), tx: 0, tz: 0, t: rr(0, 3), state: 'idle' }; g.position.set(p.x, 2, p.z); guests.push(p); }
    while (guests.length > want) guests.pop().g.removeFromParent();
    for (const p of guests) {
      if (speed === 0) { animateWalk(p, false, dt, 1); continue; }
      if (p.state === 'idle') { p.t -= sdt; animateWalk(p, false, dt, 1); if (p.t <= 0) { const q = Math.random() < 0.35; if (PARIS()) { p.tx = q ? rr(-34, -30) : rr(-46, -20); p.tz = q ? rr(61, 61.6) : rr(58.6, 61.4); } else { p.tx = q ? rr(74.5, 80.5) : rr(73, 81); p.tz = q ? rr(-11.6, -11) : rr(-17.5, -1.5); } p.state = 'walk'; } }
      else { const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), v = 1.1 * sdt; if (d < 0.2) { p.state = 'idle'; p.t = rr(2, 7); } else { p.x += dx / d * Math.min(v, d); p.z += dz / d * Math.min(v, d); p.g.rotation.y = Math.atan2(dx, dz); animateWalk(p, true, sdt, 1.1); } }
      p.g.position.set(p.x, world.ground(p.x, p.z), p.z);
    }
  }

  // ---------- Rinder auf den Weiden der Rinderfarmen: schlendern, grasen, stehen ----------
  const cowGeos = {};
  const cowGeo = (k) => cowGeos[k] ??= (() => { const b = new VB(); if (k === 'haus') M.cow(b, 0x8a5a38, 0xf2ece0); else if (k === 'angus') M.cow(b, 0x1c1c1e, null); else M.cow(b, 0x3a2418, 0x2a1a10); return b.geometry(); })();
  const cows = []; let cowSig = '';
  function setCows(s) {
    const herds = THEME === 'mexiko' ? [] : Object.entries(s.plots ?? {}).filter(([, o]) => o?.type === 'ranch' && o.level > 0);   // in der Stadt keine Rinder (Taquería)
    const sig = herds.map(([id, o]) => id + o.level).join(',');
    if (sig === cowSig) return;
    cowSig = sig; cows.forEach((c) => c.g.removeFromParent()); cows.length = 0;
    for (const [id, o] of herds) {
      const P = PLOTS[id], L = PLOT_TYPES.ranch.levels[o.level - 1], kind = o.level >= 4 ? 'wagyu' : o.level >= 3 ? 'angus' : 'haus';
      const box = { x0: P.x - P.w / 2 + 2, x1: P.x + P.w / 2 - 2, z0: P.z - P.d / 2 + 10.5, z1: P.z + P.d / 2 - 3, y: P.y };
      if (box.z1 - box.z0 < 2) { box.z0 = P.z - 1; box.z1 = P.z + 1; }
      if (o.level >= 6) box.x1 -= 9;        // Platz für die Räucherei
      for (let i = 0; i < L.herd; i++) {
        const g = new THREE.Mesh(cowGeo(kind), pmat); g.castShadow = true; root.add(small(g));
        const c = { g, box, x: rr(box.x0, box.x1), z: rr(box.z0, box.z1), tx: 0, tz: 0, t: rr(0, 6), state: 'idle', ph: Math.random() * 6 };
        g.rotation.y = Math.random() * 6.28; cows.push(c);
      }
    }
  }

  // Eigene Spielfigur: läuft zwischen Haus, Feldern und Lager
  const player = { g: null, sig: '', x: SPOTS.haus.x + 6, z: SPOTS.haus.z + 8, tx: 0, tz: 0, state: 'idle', t: 2 };
  function setPlayer(look) {
    const sig = JSON.stringify(look);
    if (sig === player.sig) return;
    player.sig = sig;
    if (player.g) player.g.removeFromParent();
    if (!look) { player.g = null; return; }
    const bb = new VB(); M.playerBody(bb, look);
    const lb = new VB(); M.personLeg(lb, M.playerPants(look));
    const g = new THREE.Group(), hip = new THREE.Group(); hip.position.y = 0.75; g.add(hip);
    const body = new THREE.Mesh(bb.geometry(), pmat); body.position.y = -0.75; body.castShadow = true; hip.add(body);
    const lg = lb.geometry(), legs = [];
    for (const sx of [-0.13, 0.13]) { const l = new THREE.Mesh(lg, pmat); l.position.x = sx; l.userData.leg = 1; hip.add(l); legs.push(l); }
    const ring = new VB(); ring.at(0, 0.05, 0);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; ring.box(Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2, 1.4, 0.15, 1.4, 0xff5a3c, 'e', { yaw: -a }); }
    g.add(ring.build({ e: mats.e }, { shadow: false }));
    g.scale.setScalar(1.08);
    g.userData = { hip, legs, phase: 0 };
    root.add(small(g)); player.g = g;
  }

  // Passanten (folgen Straßen und Plätzen)
  const walkers = [];
  const walkRoutes = [ROADS[0].p, ROADS[1].p, ROADS[2].p, ROADS[6].p.slice(4), ROADS[3].p.slice(0, 2),
    [[36, -32], [56, -30], [56, -20], [36, -20], [36, -32]], [[94, 76], [110, 78], [110, 88], [94, 88], [94, 76]], [[86, 96], [114, 96]]];
  for (let i = 0; i < 34; i++) {
    const route = walkRoutes[i % walkRoutes.length];
    const g = makePerson(Math.floor(Math.random() * 16));
    const p = { g, route, seg: Math.floor(Math.random() * (route.length - 1)), t: Math.random(), dir: Math.random() < 0.5 ? 1 : -1, off: rr(-1.4, 1.4), speed: rr(0.9, 1.4), pause: 0 };
    walkers.push(p);
  }

  // ---------- Fahrzeuge ----------
  /** Wie follow, aber vor einer offenen Klappbrücke (Amazonas) warten: wer schon drauf ist, fährt runter */
  function bridgeFollow(v, dt) {
    if (!((BRIDGE.open > 0.03 || BRIDGE.warn) && BRIDGE.mid)) return follow(v, dt);
    const [mx, mz] = BRIDGE.mid, P = v.g.position, d0 = Math.hypot(P.x - mx, P.z - mz), half = BRIDGE.len / 2;
    const keep = { seg: v.seg, t: v.t, dir: v.dir, pause: v.pause, x: P.x, y: P.y, z: P.z, ry: v.g.rotation.y };
    if (d0 < half + 1) {   // steht schon auf der Brücke: schnell zum näheren Ufer runter, nicht weiter zur Mitte
      v.pause = 0; let moved = follow(v, dt * 3);
      if (Math.hypot(P.x - mx, P.z - mz) < d0) { Object.assign(v, { seg: keep.seg, t: keep.t, pause: 0 }); v.dir = -keep.dir; P.set(keep.x, keep.y, keep.z); moved = follow(v, dt * 3); }
      return moved;
    }
    const moved = follow(v, dt), d1 = Math.hypot(P.x - mx, P.z - mz);
    if (d1 < d0 && d1 < half + 6) {   // würde auf die gesperrte Brücke gehen: zurück und warten
      Object.assign(v, { seg: keep.seg, t: keep.t, dir: keep.dir, pause: keep.pause }); P.set(keep.x, keep.y, keep.z); v.g.rotation.y = keep.ry; return false;
    }
    return moved;
  }
  function vehicle(draw, route, speed, lane = 1.1) {
    const b = new VB(); draw(b); const g = b.build(mats); g.scale.setScalar(1); g.name = 'fz:dorf'; root.add(g);
    return { g, route, seg: 0, t: Math.random(), dir: 1, speed, lane, pause: 0 };
  }
  const NAPV = THEME === 'napoli';   // Porto Vesta: Kleinwagen, Dreirad und Roller statt Pickups und Eselskarren
  const vehicles = [
    vehicle((b) => (THEME === 'thai' ? M.tuktuk(b, 0x2f6fd8) : NAPV ? NM.cityCar(b, 0xe8e4da) : M.pickup(b, 0xe8e4da)), [...ROADS[0].p, ...ROADS[8].p.slice(3), ...ROADS[1].p.slice(1)], 8),
    vehicle((b) => M.truck(b, 0xd8a040), [...ROADS[6].p], 6.5),
    vehicle((b) => (THEME === 'thai' ? M.tuktuk(b, 0x3aa84a) : NAPV ? NM.triVan(b, 0x3a6ab0) : M.pickup(b, 0x3a6ab0)), [...ROADS[2].p], 7),
    vehicle((b) => (THEME === 'mexiko' ? M.pickup(b, 0x58a99e) : NAPV ? NM.scooter(b, 0xc0392b, true) : M.donkeyCart(b)), [...ROADS[4].p].reverse(), THEME === 'mexiko' || NAPV ? 7 : 1.6),
    vehicle((b) => (THEME === 'thai' ? M.tuktuk(b, 0xe86a9a) : NAPV ? NM.cityCar(b, 0xb8392b) : M.pickup(b, 0xb8392b)), [...ROADS[3].p].reverse(), 9),
    vehicle((b) => M.truck(b, 0x3a7a8a, 0xe8e4da), [[100, 70], ...ROADS[1].p.slice().reverse(), ...ROADS[8].p.slice(0, 6).reverse()], 6),
  ];
  // Fahrzeuge auf weggefallenen Feldwegen (Terra Grande) gibt es nicht
  for (const [i, k] of [[4, 3], [3, 4]]) if (ROADS[k].off) { root.remove(vehicles[i].g); vehicles.splice(i, 1); }
  if (THEME === 'paris') { vehicles.forEach((v, i) => { v.route = PARIS_ROUTES.drive[i % PARIS_ROUTES.drive.length]; }); walkers.forEach((p, i) => { p.route = PARIS_ROUTES.walk[i % PARIS_ROUTES.walk.length]; p.seg = 0; }); }   // Saint-Valéry: Straßen und Gehwege der Stadt
  vehicles.forEach((v, i) => { v.seg = i % (v.route.length - 1); });
  // Polizei
  const police = vehicle((b) => M.policeCar(b), [...ROADS[1].p.slice().reverse(), ...ROADS[8].p.slice(2, 6).reverse(), ...ROADS[0].p.slice().reverse().slice(1)], 9);
  police.g.visible = false; if (THEME === 'paris') police.route = PARIS_ROUTES.drive[0];
  const lb = new VB(); lb.box(-1.2, 7, -0.5, 2, 0.8, 1.4, 0x3a6aff, 'e'); const lightBlue = lb.build(mats); police.g.add(lightBlue);
  const lr = new VB(); lr.box(1.2, 7, -0.5, 2, 0.8, 1.4, 0xff3030, 'e'); const lightRed = lr.build(mats); police.g.add(lightRed);
  // Traktor (Automatisierung)
  const tractors = [0, 1, 2, 3, 4].map((k) => { const tb = new VB(); M.tractor(tb, [0xb83a2a, 0x3a7a3a, 0x2f5fa8, 0xd8a040, 0xb83a2a][k]); const g = tb.build(mats); g.name = 'traktor'; g.visible = false; root.add(g); return { g, t: k * 0.37 }; });
  const dogB = new VB(); dogB.box(0, 1.6, 0, 1.2, 1.4, 3.2, 0x5a3a22); dogB.box(0, 2.6, 1.8, 1, 1.2, 1.2, 0x5a3a22); dogB.box(0, 2.6, 2.6, 0.6, 0.5, 0.6, 0x2a1a10); dogB.box(0.35, 3.7, 1.6, 0.3, 0.6, 0.3, 0x3a2a18); dogB.box(-0.35, 3.7, 1.6, 0.3, 0.6, 0.3, 0x3a2a18);
  for (const [x, z] of [[-0.4, -1.2], [0.4, -1.2], [-0.4, 1.1], [0.4, 1.1]]) dogB.box(x, 0, z, 0.35, 1.7, 0.35, 0x4a2a18); dogB.box(0, 2.6, -1.9, 0.3, 0.3, 1.2, 0x5a3a22, 'm', { tilt: -0.6 });
  const dog = { g: dogB.build(mats), x: -46, z: THEME === 'paris' ? 0 : -10, tx: -46, tz: THEME === 'paris' ? 0 : -10, wait: 1 }; dog.g.visible = false; root.add(small(dog.g));

  // ---------- Boote ----------
  const boats = world.harborBoats.map((h) => {
    const b = new VB(); b.at(0, 0, 0, 0); M.fishBoat(b, h.color, h.seed); const g = b.build(mats);
    g.position.set(h.x, world.sea - 0.3, h.z); g.rotation.y = h.rot; root.add(g);
    return { g, h, moving: false, ph: Math.random() * 6 };
  });
  for (let i = 0; i < 3; i++) {
    const b = new VB(); M.fishBoat(b, [0x2a6fc0, 0x3a8ac0, 0xe8e4da][i], i + 20); const g = b.build(mats); root.add(g);
    const NAPB = THEME === 'napoli';
    boats.push({ g, moving: true, cx: (NAPB ? [60, 100, -60] : [60, 150, -60])[i], cz: (NAPB ? [205, 212, 160] : [150, 145, 150])[i], rx: (NAPB ? [60, 40, 50] : [40, 20, 50])[i], rz: (NAPB ? [10, 8, 12] : [14, 10, 12])[i], a: Math.random() * 6, sp: rr(0.05, 0.09) * (i % 2 ? 1 : -1), ph: 0 });
  }

  // Fischerboote auf Rundkurs: nur Ellipsen, die ganz im Wasser liegen (sonst kleiner/verschoben, notfalls weglassen)
  for (const b of boats) if (b.moving) {
    const wet = () => { for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2; for (const f of [1, 1.12]) { const x = b.cx + Math.cos(a) * b.rx * f, z = b.cz + Math.sin(a) * b.rz * f; if (!waterAt(x, z)) return false; } } return true; };
    let ok = wet();
    for (let q = 0; q < 8 && !ok; q++) { if (q % 2) b.cz += 8; else { b.rx *= 0.8; b.rz *= 0.85; } ok = wet(); }
    if (!ok) { b.moving = false; b.g.visible = false; b.hidden = true; }
  }
  // ---------- Staubwolken hinter Fahrzeugen auf Schotterwegen (San Delgado) ----------
  const PUFF = THEME === 'mexiko' ? 70 : 0, puffs = [];
  const puffMesh = PUFF ? new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xd8c4a0, roughness: 1, transparent: true, opacity: 0.45, depthWrite: false }), PUFF) : null;
  if (puffMesh) { puffMesh.frustumCulled = false; puffMesh.castShadow = false; root.add(puffMesh); for (let k = 0; k < PUFF; k++) puffs.push({ life: 0 }); }
  let puffI = 0; const ptmp = new THREE.Object3D();
  const gravel = (x, z) => !onHighway(x, z) && !(isCity(x, z) && cityCell(x, z).street);
  function dustBehind(v, dt) {
    const P = v.g.position, moved = v.lx != null ? Math.hypot(P.x - v.lx, P.z - v.lz) : 0; v.lx = P.x; v.lz = P.z;
    if (moved < 0.02 || !gravel(P.x, P.z)) return;
    v.puffT = (v.puffT ?? 0) - dt; if (v.puffT > 0) return; v.puffT = 0.09;
    const yaw = v.g.rotation.y, bx = P.x - Math.sin(yaw) * 2.6, bz = P.z - Math.cos(yaw) * 2.6;
    Object.assign(puffs[puffI], { life: 1.3, max: 1.3, x: bx + (Math.random() - 0.5) * 0.8, y: P.y + 0.3, z: bz + (Math.random() - 0.5) * 0.8, vx: (Math.random() - 0.5) * 0.6, vz: (Math.random() - 0.5) * 0.6, r: Math.random() * 3 });
    puffI = (puffI + 1) % PUFF;
  }
  function updatePuffs(dt) {
    if (!puffMesh) return;
    for (let k = 0; k < PUFF; k++) {
      const p = puffs[k];
      if (p.life > 0) { p.life -= dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += 0.35 * dt; }
      const u = p.life > 0 ? 1 - p.life / p.max : 1, sc = p.life > 0 ? (0.35 + u * 1.5) * (u > 0.7 ? (1 - u) / 0.3 : 1) : 0;
      ptmp.position.set(p.x ?? 0, p.y ?? -50, p.z ?? 0); ptmp.rotation.set(0, p.r ?? 0, 0); ptmp.scale.setScalar(sc); ptmp.updateMatrix(); puffMesh.setMatrixAt(k, ptmp.matrix);
    }
    puffMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- Staub und Pollen ----------
  const NP = 420, dpos = new Float32Array(NP * 3), dvel = new Float32Array(NP * 3);
  for (let i = 0; i < NP; i++) { dpos[i * 3] = rr(-60, 60); dpos[i * 3 + 1] = rr(0.5, 14); dpos[i * 3 + 2] = rr(-60, 60); dvel[i * 3] = rr(0.2, 0.6); dvel[i * 3 + 1] = rr(-0.05, 0.08); dvel[i * 3 + 2] = rr(-0.2, 0.2); }
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ color: 0xf2f0d8, size: 0.16, transparent: true, opacity: 0.55, depthWrite: false }));
  dust.frustumCulled = false; scene.add(dust);

  // ---------- Bewegung entlang einer Linie ----------
  function follow(v, dt) {
    if (v.pause > 0) { v.pause -= dt; return false; }
    const r = v.route; let a = r[v.seg], b = r[v.seg + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    v.t += (v.dir * v.speed * dt) / len;
    if (v.t > 1 || v.t < 0) {
      v.seg += v.dir; v.t = v.dir > 0 ? 0 : 1;
      if (v.seg < 0 || v.seg >= r.length - 1) { v.dir *= -1; v.seg = Math.max(0, Math.min(r.length - 2, v.seg)); v.t = v.dir > 0 ? 0 : 1; v.pause = rr(1, 4); }
      return true;
    }
    a = r[v.seg]; b = r[v.seg + 1];
    const dx = (b[0] - a[0]) * v.dir, dz = (b[1] - a[1]) * v.dir, l = Math.hypot(dx, dz) || 1;
    const nx = dz / l, nz = -dx / l, lane = v.lane ?? v.off ?? 0;
    const x = a[0] + (b[0] - a[0]) * v.t + nx * lane, z = a[1] + (b[1] - a[1]) * v.t + nz * lane;
    const yaw = Math.atan2(dx, dz);
    v.g.position.set(x, world.ground(x, z), z);
    let d = yaw - v.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    v.g.rotation.y += d * Math.min(1, dt * 6);
    return true;
  }

  let time = 0;
  function update(dt, s, speed, camTarget) {
    { const want = !camTarget || camTarget.dist < 150; if (want !== figShadow) { figShadow = want; root.traverse((o) => { if (o.isMesh && o.layers.mask === 2 && !o.userData.leg) o.castShadow = want; }); } }
    time += dt;
    const sdt = dt * Math.min(speed, 2.5);   // Figuren laufen bei 4x nicht absurd schnell
    // Arbeiter
    setWorkerCount(s.workers.length, s);
    const strike = s.halted > 0;
    for (const p of workers) {
      if (speed === 0) { animateWalk(p, false, dt, 1); continue; }
      if (p.state === 'idle') { p.t -= sdt; if (p.t <= 0) pickWorkerTarget(p, s); animateWalk(p, false, dt, 1); }
      else if (p.state === 'walk') {
        const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), v = 1.5 * sdt * (0.6 + s.sliders.personal / 120);
        if (d < 0.2) { p.state = p.next === 'work' ? 'work' : 'idle'; p.t = p.next === 'work' ? rr(4, 9) : rr(1, 3); }
        else { p.x += (dx / d) * Math.min(v, d); p.z += (dz / d) * Math.min(v, d); p.g.rotation.y = Math.atan2(dx, dz); animateWalk(p, true, sdt, 1.4); }
      } else if (p.state === 'work') {
        p.t -= sdt; const u = p.g.userData;
        u.hip.rotation.x = strike ? 0 : 0.45 + Math.sin(time * 4 + u.phase) * 0.12;
        if (p.t <= 0) { u.hip.rotation.x = 0; p.state = 'idle'; p.t = rr(0.3, 1.5); }
      }
      p.g.position.set(p.x, PARIS() ? roofY(p.x, p.z) ?? world.ground(p.x, p.z) : world.ground(p.x, p.z), p.z);
    }
    // Rinder
    setCows(s);
    for (const c of cows) {
      if (speed > 0) {
        if (c.state === 'idle') { c.t -= sdt; if (c.t <= 0) { c.tx = rr(c.box.x0, c.box.x1); c.tz = rr(c.box.z0, c.box.z1); c.state = 'walk'; } }
        else { const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz); if (d < 0.2) { c.state = 'idle'; c.t = rr(4, 14); } else { const v = 0.45 * sdt; c.x += dx / d * Math.min(v, d); c.z += dz / d * Math.min(v, d); c.g.rotation.y = Math.atan2(dx, dz); } }
      }
      c.ph += dt; c.g.position.set(c.x, c.box.y + (c.state === 'walk' ? Math.abs(Math.sin(c.ph * 4)) * 0.05 : 0), c.z);
      c.g.rotation.x = c.state === 'idle' ? 0.08 + Math.sin(c.ph * 0.7) * 0.05 : 0;      // grasen: Kopf nach unten
    }
    // Clubgäste
    updateGuests(s, dt, sdt, speed);
    // Crews an den Gebäuden
    setCrews(s);
    for (const p of crews) {
      if (speed === 0 || p.pause > 0) { if (speed) p.pause -= sdt; animateWalk(p, false, dt, 1); p.g.position.set(p.x, world.ground(p.x, p.z), p.z); continue; }
      const a = p.pts[p.seg], b = p.pts[(p.seg + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      p.t += sdt * 1.1 / len;
      if (p.t >= 1) { p.t = 0; p.seg = (p.seg + 1) % 4; p.pause = rr(0.8, 3); }
      p.x = a[0] + (b[0] - a[0]) * p.t; p.z = a[1] + (b[1] - a[1]) * p.t;
      p.g.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); animateWalk(p, true, sdt, 1.2);
      p.g.position.set(p.x, world.ground(p.x, p.z), p.z);
    }
    // Wachen auf Streife
    setGuards(s);
    for (const p of guards) {
      if (speed === 0) { animateWalk(p, false, dt, 1); }
      else if (p.pause > 0) { p.pause -= sdt; animateWalk(p, false, dt, 1); }
      else {
        const a = PATROL[p.seg], b = PATROL[(p.seg + (p.dir > 0 ? 1 : 3)) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        p.t += sdt * 1.25 / len;
        if (p.t >= 1) { p.t = 0; p.seg = (p.seg + (p.dir > 0 ? 1 : 3)) % 4; p.pause = rr(1, 4); }
        p.x = a[0] + (b[0] - a[0]) * p.t; p.z = a[1] + (b[1] - a[1]) * p.t;
        p.g.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); animateWalk(p, true, sdt, 1.1);
      }
      if (!p.x && !p.z) { const a = PATROL[p.seg]; p.x = a[0]; p.z = a[1]; }
      p.g.position.set(p.x, world.ground(p.x, p.z), p.z);
    }
    // Spielfigur
    setPlayer(s.player);
    if (player.g) {
      const p = player;
      if (speed === 0) animateWalk(p, false, dt, 1);
      else if (p.state === 'idle') {
        p.t -= sdt; animateWalk(p, false, dt, 1);
        if (p.t <= 0) {
          const r = Math.random(), n = s.fields.length;
          if ((r < 0.5 || PARIS()) && n) { const f = fieldRects(s)[Math.floor(Math.random() * n)]; p.tx = f.x + f.w / 2 + 1; p.tz = f.z + rr(-f.d / 2, f.d / 2); }
          else { const sp = [SPOTS.haus, SPOTS.lager, SPOTS.trockner, SPOTS.werkstatt][Math.floor(Math.random() * 4)]; p.tx = sp.x + 6; p.tz = sp.z + rr(-2, 2); }
          p.state = 'walk';
        }
      } else {
        const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), v = 1.3 * sdt;
        if (d < 0.2) { p.state = 'idle'; p.t = rr(3, 8); }
        else { p.x += (dx / d) * Math.min(v, d); p.z += (dz / d) * Math.min(v, d); p.g.rotation.y = Math.atan2(dx, dz); animateWalk(p, true, sdt, 1.3); }
      }
      p.g.position.set(p.x, PARIS() ? roofY(p.x, p.z) ?? world.ground(p.x, p.z) : world.ground(p.x, p.z), p.z);
    }
    // Passanten
    for (const p of walkers) { const moved = speed > 0 && bridgeFollow(p, sdt); animateWalk(p, moved && p.pause <= 0, sdt, p.speed); }
    // Fahrzeuge
    if (speed > 0) for (const v of vehicles) bridgeFollow(v, sdt * 1.2);
    if (PUFF) { if (speed > 0) for (const v of vehicles) dustBehind(v, sdt); updatePuffs(sdt); }
    // Polizei bei hoher Aufmerksamkeit
    police.g.visible = s.attention > 42;
    if (police.g.visible && speed > 0) follow(police, sdt * 1.2);
    const blink = Math.floor(time * 4) % 2;
    lightBlue.visible = !!blink; lightRed.visible = !blink;
    // Traktoren: mehr Felder = mehr Traktoren (mit Werkstatt und Automatisierung)
    const nT = s.upgrades.werkstatt > 0 && s.sliders.automation >= 30 ? Math.min(tractors.length, Math.ceil(s.fields.length / 7)) : 0;
    const rects = fieldRects(s);
    tractors.forEach((tr, k) => {
      tr.g.visible = k < nT && s.fields.length > 0;
      if (!tr.g.visible || speed === 0) return;
      tr.t += sdt * 0.05;
      const f = rects[(Math.floor(tr.t) + k * 3) % s.fields.length], u = tr.t % 1;
      const row = Math.floor(u * 4), along = (u * 4) % 1, dir = row % 2 ? -1 : 1;
      const x = f.x + (along - 0.5) * (f.w - 4) * dir, z = f.z - f.d / 2 + 2 + row * ((f.d - 4) / 3);
      tr.g.position.set(x, f.y, z); tr.g.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    });
    // Wachhund im Hof
    dog.g.visible = s.upgrades.sicherung > 0 || s.fields.length >= 10;
    if (dog.g.visible && speed > 0) {
      const dx = dog.tx - dog.x, dz = dog.tz - dog.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { dog.wait -= sdt; if (dog.wait <= 0) { dog.tx = PARIS() ? rr(-58, -16) : rr(-62, -34); dog.tz = PARIS() ? rr(-14, 25) : rr(-30, 30); dog.wait = rr(1, 5); } }
      else { const v = 2.6 * sdt; dog.x += dx / d * Math.min(v, d); dog.z += dz / d * Math.min(v, d); dog.g.rotation.y = Math.atan2(dx, dz); }
      dog.g.position.set(dog.x, FY + (d > 0.3 ? Math.abs(Math.sin(time * 14)) * 0.08 : 0), dog.z);
    }
    // Boote
    for (const b of boats) {
      b.ph += dt;
      if (b.moving) { if (speed > 0) b.a += b.sp * sdt; const x = b.cx + Math.cos(b.a) * b.rx, z = b.cz + Math.sin(b.a) * b.rz; b.g.position.set(x, world.sea - 0.3, z); b.g.rotation.y = Math.atan2(-Math.sin(b.a) * b.rx * Math.sign(b.sp), Math.cos(b.a) * b.rz * Math.sign(b.sp)); }
      else if (!b.hidden) b.g.position.y = world.sea - 0.3 + Math.sin(b.ph * 1.3 + b.h.x) * 0.06;
      b.g.rotation.z = Math.sin(b.ph * 1.1 + (b.h?.z ?? 0)) * 0.04;
    }
    // Staub folgt der Kamera
    for (let i = 0; i < NP; i++) {
      const k = i * 3;
      dpos[k] += dvel[k] * dt; dpos[k + 1] += dvel[k + 1] * dt + Math.sin(time + i) * 0.004; dpos[k + 2] += dvel[k + 2] * dt;
      if (dpos[k] > 60) dpos[k] -= 120; if (dpos[k + 2] > 60) dpos[k + 2] -= 120; if (dpos[k + 2] < -60) dpos[k + 2] += 120;
      if (dpos[k + 1] > 14 || dpos[k + 1] < 0.5) dvel[k + 1] *= -1;
    }
    dgeo.attributes.position.needsUpdate = true;
    dust.position.set(camTarget.x, 0, camTarget.z);
  }
  // ---------- Online-Shop: Lieferwagen und Drohnen ----------
  const couriers = [];
  const vanGeo = (() => { const b = new VB(); M.pickup(b, 0xf2f2f2); b.box(0, 4.2, -4.5, 6.8, 3.2, 7.2, 0xf2f2f2); return b; })();
  const droneGeo = (() => { const b = new VB(); b.box(0, 0, 0, 3, 1, 3, 0x1d2433); for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { b.box(x / 1.5, 0.4, z / 1.5, 0.6, 0.4, 0.6, 0x9a9a92, 'c'); b.box(x, 1, z, 3.4, 0.15, 0.5, 0x2a2a2a); } b.box(0, -1.4, 0, 1.8, 1.4, 1.8, 0xc8a070); b.box(0, 0.3, 1.6, 0.6, 0.3, 0.2, 0x3ccf7a, 'e'); return b; })();
  const VAN_ROUTE = THEME === 'paris' ? PARIS_ROUTES.van : [[SPOTS.versand.x, SPOTS.versand.z - 6], [SPOTS.versand.x, -4], [-30, -4], ...ROADS[0].p.slice(1), ...ROADS[8].p.slice(3), ...ROADS[1].p.slice(1, 4)];
  const truckGeo = (() => { const b = new VB(); M.truck(b, 0xd8a040, 0x9a7a58); return b; })();
  const TRUCK_ROUTE = THEME === 'paris' ? PARIS_ROUTES.truck : [...ROADS[9].p.slice(0, 3), ...ROADS[0].p.slice(1), ...ROADS[8].p.slice(3), ...ROADS[1].p.slice(1, 4)];
  const shopTruckGeo = (() => { const b = new VB(); M.truck(b, 0x3a7bff, 0xe8e8e8); return b; })();
  const pizzaGeo = (() => { const b = new VB(); M.pizzaScooter(b); return b; })();
  const planeGeo = (() => { const b = new VB(); M.cargoPlane(b, 0x2f5fa8); return b; })();
  function ship(mode, max = 1, lvl = 0) {
    if (mode === 'heli') {
      if (couriers.some((c) => c.heli)) return;
      const hb = new VB(); M.helicopter(hb); const g = hb.build(mats); root.add(g);
      couriers.push({ heli: true, g, t: 0, a: [-127, 50], b: [SPOTS.haus.x - 12, SPOTS.haus.z + 10] });
      return;
    }
    if (mode === 'flug') {
      if (couriers.some((c) => c.plane)) return;
      const g = planeGeo.build(mats); g.name = 'flugzeug'; root.add(g);
      couriers.push({ g, plane: true, t: 0, x: -186, v: 0 });
      return;
    }
    if (mode === 'shoplkw') {
      if (couriers.filter((c) => c.truck && c.shop).length >= max) return;
      const g = shopTruckGeo.build(mats); g.name = 'fz:shoplkw'; root.add(g);
      couriers.push({ g, truck: true, shop: true, drone: false, route: VAN_ROUTE, seg: 0, t: 0, dir: 1, speed: 7.5, lane: 1.3, pause: 0 });
      return;
    }
    if (mode === 'lkw') {
      if (couriers.filter((c) => c.truck && !c.shop).length >= max) return;
      const g = truckGeo.build(mats); g.name = 'fz:lkw'; root.add(g);
      couriers.push({ g, truck: true, drone: false, route: TRUCK_ROUTE, seg: 0, t: 0, dir: 1, speed: 7, lane: 1.4, pause: 0 });
      return;
    }
    if (mode === 'pizza') {
      if (couriers.filter((c) => c.pizza).length >= 4) return;
      const g = pizzaGeo.build(mats); g.name = 'fz:pizza'; root.add(g);
      couriers.push({ g, pizza: true, drone: false, route: VAN_ROUTE, seg: 0, t: 0, dir: 1, speed: 11, lane: 0.8 + Math.random() * 0.5, pause: 0 });
      return;
    }
    const vans = couriers.filter((c) => !c.drone && !c.truck && !c.pizza).length, drones = couriers.filter((c) => c.drone).length;
    if (mode === 'drohne') {
      if (drones >= 5 + (lvl >= 14 ? 7 : lvl >= 8 ? 2 : 0)) return;
      const g = droneGeo.build(mats); root.add(g);
      const a = Math.random() * Math.PI * 1.2 - 0.3;
      couriers.push({ g, drone: true, t: 0, x: SPOTS.versand.x, z: SPOTS.versand.z, dx: Math.cos(a), dz: -Math.abs(Math.sin(a)) - 0.3 });
    } else {
      if (vans >= 2 + (lvl >= 5) + (lvl >= 10) + (lvl >= 14)) return;
      const g = vanGeo.build(mats); g.name = 'fz:van'; root.add(g);
      couriers.push({ g, drone: false, route: VAN_ROUTE, seg: 0, t: 0, dir: 1, speed: 8, lane: 1.1, pause: 0 });
    }
  }
  function updateCouriers(dt, speed) {
    for (let i = couriers.length - 1; i >= 0; i--) {
      const c = couriers[i];
      if (speed === 0) continue;
      if (c.heli) {
        // Steigt auf, fliegt rüber zur Farm, landet kurz, fliegt zurück
        c.t += dt; const T = 34, u = (c.t % T) / T, go = u < 0.5, k = go ? u * 2 : (u - 0.5) * 2;
        const [ax, az] = go ? c.a : c.b, [bx, bz] = go ? c.b : c.a, e = k * k * (3 - 2 * k);
        const x = ax + (bx - ax) * e, z = az + (bz - az) * e, y = 3.4 + Math.sin(k * Math.PI) * 28;
        c.g.position.set(x, y, z); c.g.rotation.y = Math.atan2(bx - ax, bz - az);
        if (c.t > T) { c.g.removeFromParent(); couriers.splice(i, 1); }
        continue;
      }
      if (c.plane) {
        // Rollt nach Westen an, hebt ab und verschwindet im Dunst
        c.t += dt; c.v = Math.min(42, c.v + dt * 7); c.x -= c.v * dt;
        const air = Math.max(0, -200 - c.x), y = 2.6 + air * air * 0.004 + air * 0.12;
        c.g.position.set(c.x, y, -44); c.g.rotation.set(-Math.min(0.22, air * 0.006), -Math.PI / 2, 0);
        if (c.t > 26) { c.g.removeFromParent(); couriers.splice(i, 1); }
        continue;
      }
      if (c.drone) {
        c.t += dt;
        const up = Math.min(1, c.t / 2.2), y = 2 + up * up * 26;
        if (c.t > 1.8) { c.x += c.dx * dt * 16; c.z += c.dz * dt * 16; }
        c.g.position.set(c.x, y + Math.sin(c.t * 6) * 0.15, c.z); c.g.rotation.y = Math.atan2(c.dx, c.dz); c.g.scale.setScalar(1.4);
        if (c.t > 14) { c.g.removeFromParent(); couriers.splice(i, 1); }
      } else {
        const r = c.route; const end = c.seg >= r.length - 2 && c.t >= 0.98;
        follow(c, dt * 1.2);
        if (end || c.dir < 0) { c.g.removeFromParent(); couriers.splice(i, 1); }
      }
    }
  }
  return { update: (dt, s, speed, camTarget) => { update(dt, s, speed, camTarget); updateCouriers(dt * Math.min(speed, 2.5), speed); }, root, player, ship, guards };
}
