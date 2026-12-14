// Untergrund-Labor als Querschnitt: Erdblock mit Schichten, Aufzug, vier Räume auf zwei Ebenen.
// Wird in derselben Leinwand gezeichnet wie die Welt, solange die Labor-Ansicht offen ist.

import * as THREE from '../../vendor/three.module.min.js';
import { VB, disposeGroup } from './voxel.js';
import * as M from './models.js';
import { strainOf } from '../sim/data.js';
import { ensureLab } from '../sim/lab.js';

export function createLab3d(mats) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c1220);
  scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x3a2a20, 1.0));
  const key = new THREE.DirectionalLight(0xfff0d0, 1.4); key.position.set(-10, 30, 25); scene.add(key);
  const glow = [];
  for (const [x, y, c] of [[-8, -5, 0xcfe8ff], [9, -5, 0x9fe8ff], [-6, -15, 0xd48cff], [10, -15, 0x7dff9a]]) { const l = new THREE.PointLight(c, 0, 26, 1.6); l.position.set(x, y, 2); scene.add(l); glow.push(l); }
  // Feste, gerade Seitenansicht (orthografisch): nur hoch und runter scrollen
  const camera = new THREE.OrthographicCamera(-20, 20, 10, -10, 0.5, 300);
  camera.position.set(0, -10, 80); camera.lookAt(0, -10, 0);
  const view = { scroll: 0, unitsPerPx: 0.05, maxScroll: 0 };
  const hits = [];
  const root = new THREE.Group(); scene.add(root);
  let built = null, sig = '', t = 0;
  const anim = { cabin: null, screen: [], beam: null, core: null, leds: [], chambers: [], people: [] };

  // Wissenschaftler (weißer Kittel)
  const sciGeo = (() => { const b = new VB(); M.personBody(b, 0xf2f2f2, M.K.skin[1], true, 0); b.box(0, 5.8, 0.72, 1.2, 0.35, 0.1, 0x9fd4ec, 'g'); return b.geometry(); })();

  function room(b, x0, x1, y0, y1, wall, floor) {
    const cx = (x0 + x1) / 2, w = x1 - x0, h = y1 - y0;
    b.boxM(cx, y0 - 0.5, 0, w, 0.5, 12, floor);
    b.boxM(cx, y1, 0, w, 0.5, 12, 0x8a8a84);
    b.boxM(cx, y0, -5.8, w, h, 0.4, wall);
    b.boxM(x0 + 0.2, y0, 0, 0.4, h, 12, wall); b.boxM(x1 - 0.2, y0, 0, 0.4, h, 12, wall);
    for (let x = x0 + 2; x < x1 - 1; x += 4) b.boxM(x, y1 - 0.15, -1, 2.4, 0.15, 0.35, 0xf2f8ff, 'e');
  }

  function rebuild(s) {
    const lab = ensureLab(s), L = lab.level;
    const key2 = JSON.stringify([L, lab.sci, !!lab.job, lab.job?.base, lab.job?.color, (s.custom ?? []).length]);
    if (key2 === sig) return;
    sig = key2;
    if (built) disposeGroup(built);
    built = new THREE.Group(); root.add(built);
    anim.screen = []; anim.leds = []; anim.chambers = []; anim.people.forEach((p) => p.g.removeFromParent()); anim.people = [];
    const b = new VB();
    // Erdblock: Rückwand in Schichten, Seiten, Boden – vorne offen
    const layer = (y0, y1, c) => { b.boxM(0, y0, -6.6, 44, y1 - y0, 1.2, c); b.boxM(-21.4, y0, 0, 1.2, y1 - y0, 14, c); b.boxM(21.4, y0, 0, 1.2, y1 - y0, 14, c); };
    layer(-0.8, 0, 0x74a442); layer(-4, -0.8, 0x8a5a38); layer(-10.5, -4, 0x6a4428); layer(-23, -10.5, 0x4e4034);
    b.boxM(0, -23.6, 0, 44, 0.6, 14, 0x3e342a);
    for (let k = 0; k < 18; k++) b.boxM(-19 + (k * 7.3) % 38, -21 + (k * 3.7) % 9, -5.9, 1.6, 1.2, 0.3, 0x6a5a4a);
    // Oberfläche: Gras, ein paar Pflanzen, Aufzughaus
    b.boxM(0, -0.8, 0, 44, 0.8, 14, 0x74a442);
    for (let k = 0; k < 7; k++) { b.at(-8 + k * 4.2, 0, -3 + (k % 2) * 2, k, 1); M.plantModel(b, strainOf('beldia'), 0.75); }
    b.at(0, 0, 0, 0, 1);
    // Schacht und Aufzug
    b.boxM(-18, -22, 0, 0.3, 22, 4.4, 0x9a9a92); b.boxM(-15.2, -22, 0, 0.3, 22, 4.4, 0x9a9a92);
    b.boxM(-16.6, 0, -1.5, 4, 3.2, 0.3, 0xc2a06a); b.boxM(-16.6, 3.2, 0, 4.4, 0.4, 4.4, 0x5a5a5a);
    // Ebenen: unverbaute Räume sind noch Erde
    const R = [[-14.4, -1.5, -9.5, -3.2, 0x9a9a92, 0x6a6a64], [-0.8, 20.4, -9.5, -3.2, 0xe8ecef, 0xc8ccd0], [-14.4, 3, -19.5, -12.5, 0x2a2f3a, 0x3a404c], [3.8, 20.4, -19.5, -12.5, 0x1d2433, 0x262c38]];
    R.forEach(([x0, x1, y0, y1, wall, floor], i) => {
      if (L > i) room(b, x0, x1, y0, y1, wall, floor);
      else { b.boxM((x0 + x1) / 2, y0 - 0.5, 0, x1 - x0, y1 - y0 + 1, 12, i < 2 ? 0x6a4428 : 0x4e4034); if (L === i) for (let k = 0; k < 4; k++) b.boxM(x0 + 1.5 + k * (x1 - x0 - 3) / 3, y0 - 0.5, 6.05, 0.3, y1 - y0 + 1, 0.1, 0xffb020); }
    });
    // Gänge vom Schacht
    if (L >= 1) b.boxM(-15, -9.9, 0, 1.2, 0.4, 4, 0x8a8a84);
    if (L >= 3) { b.boxM(-15, -19.9, 0, 1.2, 0.4, 4, 0x8a8a84); }
    // Raum 1: Bunker-Lager
    if (L >= 1) {
      for (let k = 0; k < 3; k++) { b.boxM(-12 + k * 3.4, -9.5, -4.6, 2.8, 4.6, 1.4, 0x5a5a5a, 'c'); for (let q = 0; q < 3; q++) b.boxM(-12 + k * 3.4, -9.3 + q * 1.5, -4.4, 2.4, 1.1, 1.1, q % 2 ? 0x9a7a58 : 0x6a4a2e); }
      b.boxM(-4.5, -9.5, -2, 3.4, 1.6, 2, 0x7a7a72); b.boxM(-4.5, -7.9, -2.6, 1.6, 1.1, 0.2, 0x3fa0ff, 'e');
      b.boxM(-9, -9.5, 2, 1.4, 1.8, 1.4, 0x3a6a3a); b.boxM(-7.3, -9.5, 2.4, 1.4, 1.8, 1.4, 0x3a6a3a);
    }
    // Raum 2: Gen-Labor mit DNA-Bildschirm
    if (L >= 2) {
      for (let k = 0; k < 3; k++) { b.boxM(3 + k * 6, -9.5, 0, 4.4, 1.6, 2.2, 0xf4f6f8); b.boxM(3 + k * 6 - 1, -7.9, 0, 0.5, 1.2, 0.5, 0x9a9a92, 'c'); b.boxM(3 + k * 6 - 1, -6.9, 0.3, 0.3, 0.3, 0.6, 0x5a5a5a, 'c'); b.boxM(3 + k * 6 + 1, -7.9, 0, 0.8, 0.5, 0.8, 0xdaf6ff, 'g'); }
      b.boxM(18.8, -9.5, -4, 2, 5, 2, 0xf4f6f8); b.boxM(18.8, -8, -2.95, 1.4, 2.6, 0.1, 0x7fdcff, 'e');
      b.boxM(9, -8.2, -5.5, 12, 4.4, 0.2, 0x0a1a2a);
    }
    // Raum 3: Klimakammern mit Pflanzen
    if (L >= 3) {
      const st = strainOf(lab.job?.base ?? s.custom?.at(-1)?.id ?? 'purple');
      for (let k = 0; k < 3; k++) {
        const cx = -11 + k * 4.6;
        b.boxM(cx, -19.5, -1, 3.8, 0.3, 3.8, 0x5a5a5a, 'c'); b.boxM(cx, -16.3, -1, 3.8, 0.2, 3.8, 0x5a5a5a, 'c');
        const pv = new VB(); pv.at(0, 0, 0, k, 1); M.plantModel(pv, st, 0.95); const pg = pv.build(mats); pg.scale.setScalar(0.72 / Math.max(1, st.h)); pg.position.set(cx, -19.2, -1); built.add(pg);
        b.boxM(cx, -16.6, -1, 3.2, 0.12, 0.4, 0xd06bff, 'e');
      }
      for (let k = 0; k < 3; k++) b.boxM(-11 + k * 4.6, -19.2, 0.95, 3.8, 2.9, 0.08, 0xd8c8ff, 'g');
      b.boxM(-3, -12.9, -5.4, 34, 0.4, 0.4, 0x9a9a92, 'c');
    }
    // Raum 4: Hochsicherheits-Labor mit leuchtendem Kern und Servern
    if (L >= 4) {
      b.boxM(12, -19.5, -1.5, 4.6, 0.6, 4.6, 0x5a5a5a, 'c');
      for (let k = 0; k < 3; k++) b.boxM(12, -18.6 + k * 1.9, -1.5, 3.8, 0.35, 3.8, 0xc0c0c0, 'c');
      for (let k = 0; k < 3; k++) { b.boxM(5.6 + k * 1.6, -19.5, -4.6, 1.3, 5.6, 1.3, 0x1a1d24); }
      b.boxM(18.6, -19.5, 1, 1.6, 2.2, 1.6, 0x9a9a92, 'c'); b.boxM(18.6, -17.3, 1, 1.4, 0.4, 1.4, 0x7dff9a, 'e');
      b.boxM(8.5, -19.5, 3.6, 0.1, 5.6, 4, 0xbfe4ee, 'g');
    }
    built.add(b.build(mats));
    // Große Schilder über den Räumen und unsichtbare Flächen zum Antippen
    hits.length = 0;
    const NAMES = ['Bunker', 'Gen-Labor', 'Klimakammern', 'Hochsicherheit'];
    R.forEach(([x0, x1, y0, y1], i) => {
      const done = L > i, next = L === i;
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const g = cv.getContext('2d');
      g.fillStyle = done ? 'rgba(12,18,32,0.88)' : next ? 'rgba(255,176,32,0.95)' : 'rgba(40,32,26,0.8)'; g.fillRect(0, 0, 512, 96);
      g.fillStyle = done ? '#eef2fb' : next ? '#1d2433' : '#9a8a78'; g.font = '700 46px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(done ? NAMES[i] : next ? `${NAMES[i]} bauen` : NAMES[i], 256, 50);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const w = Math.min(x1 - x0 - 2, 12), sign = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 96 / 512), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
      sign.position.set((x0 + x1) / 2, y1 - 1.4, 6.6); built.add(sign);
      const hit = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0 + 1), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set((x0 + x1) / 2, (y0 + y1) / 2, 6.8); hit.userData.room = i + 1; built.add(hit); hits.push(hit);
    });
    // Bewegte Teile
    const cab = new VB(); cab.boxM(0, 0, 0, 2.4, 2.6, 2.8, 0xe8c04a, 'm'); cab.boxM(0, 0.2, 1.42, 1.8, 2, 0.05, 0x9fd4ec, 'g'); anim.cabin = cab.build(mats); anim.cabin.position.set(-16.6, -9.5, 0); built.add(anim.cabin);
    if (L >= 2) {
      // DNA-Helix auf dem Bildschirm
      for (let k = 0; k < 22; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.1), new THREE.MeshBasicMaterial({ color: k % 2 ? 0x7fdcff : 0xff5adc, toneMapped: false })); m.position.set(3.6 + k * 0.5, -6, -5.35); built.add(m); anim.screen.push(m); }
      anim.beam = new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 0.1), new THREE.MeshBasicMaterial({ color: 0x7dff9a, toneMapped: false })); anim.beam.position.set(9, -8, -5.35); built.add(anim.beam);
    }
    if (L >= 4) {
      anim.core = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.2, 1.6), new THREE.MeshBasicMaterial({ color: 0x7dff9a, toneMapped: false, transparent: true, opacity: 0.85 }));
      anim.core.position.set(12, -16.8, -1.5); built.add(anim.core);
      for (let k = 0; k < 3; k++) for (let q = 0; q < 6; q++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.05), new THREE.MeshBasicMaterial({ color: q % 3 ? 0x3cff7a : 0x3aa8ff, toneMapped: false })); m.position.set(5.6 + k * 1.6, -18.8 + q * 0.8, -3.92); built.add(m); anim.leds.push(m); }
    }
    // Wissenschaftler in den gebauten Räumen
    const zones = [[-13, -3, -9.5], [1, 19, -9.5], [-13, 1, -19.5], [5, 19, -19.5]];
    for (let k = 0; k < lab.sci; k++) {
      const z = zones[Math.min(L - 1, 1 + (k % Math.max(1, L - 1)))] ?? zones[0];
      const g = new THREE.Mesh(sciGeo, mats.m); g.castShadow = false;
      const p = { g, zone: z, x: z[0] + Math.random() * (z[1] - z[0]), tx: 0, wait: Math.random() * 3 };
      p.tx = p.x; g.position.set(p.x, z[2], 2 + Math.random() * 2); built.add(g); anim.people.push(p);
    }
    glow.forEach((l, i) => (l.intensity = L > i ? 22 : 0));
  }

  function update(dt, s, w, h, sheetPx = 0, topPx = 52, sideW = 0) {
    t += dt;
    // Breite passt immer ganz ins Bild; ist der sichtbare Bereich zu klein, kann man hoch/runter scrollen
    const aspect = w / h, visPx = Math.max(120, h - sheetPx - topPx), blockTop = 5, blockBottom = -25;
    const F = Math.max(48 * h / Math.max(200, w - sideW), (blockTop - blockBottom + 2) * h / visPx);
    view.unitsPerPx = F / h;
    const visUnits = visPx * view.unitsPerPx;
    view.maxScroll = Math.max(0, (blockTop - blockBottom) - visUnits);
    view.scroll = Math.max(0, Math.min(view.maxScroll, view.scroll));
    const top = blockTop + 1 + topPx * view.unitsPerPx - view.scroll;
    camera.left = -F * aspect / 2; camera.right = F * aspect / 2; camera.top = top + 10; camera.bottom = top + 10 - F;
    camera.position.set(sideW / 2 * view.unitsPerPx, -10, 80); camera.updateProjectionMatrix();
    const lab = ensureLab(s), job = lab.job;
    if (anim.cabin) anim.cabin.position.y = (lab.level >= 3 ? -14.5 : -6.3) + Math.sin(t * 0.5) * (lab.level >= 3 ? 5.2 : 3) - 1.3;
    anim.screen.forEach((m, k) => { m.position.y = -6 + Math.sin(t * (job ? 3 : 1.2) + k * 0.55) * (k % 2 ? 1 : -1) * 1.2; });
    if (anim.beam) { const p = job ? job.progress / job.hours : 0; anim.beam.scale.x = Math.max(0.01, p * 11); anim.beam.position.x = 3.5 + p * 5.5; }
    if (anim.core) { anim.core.material.opacity = 0.6 + Math.sin(t * (job ? 6 : 2)) * 0.25; anim.core.rotation.y += dt * (job ? 2 : 0.5); }
    anim.leds.forEach((m, k) => { m.visible = Math.sin(t * 7 + k * 2.3) > -0.3; });
    for (const p of anim.people) {
      if (Math.abs(p.tx - p.x) < 0.1) { p.wait -= dt; if (p.wait <= 0) { p.tx = p.zone[0] + Math.random() * (p.zone[1] - p.zone[0]); p.wait = 1 + Math.random() * 4; } }
      else { const d = Math.sign(p.tx - p.x); p.x += d * dt * 1.6; p.g.rotation.y = d > 0 ? Math.PI / 2 : -Math.PI / 2; }
      p.g.position.x = p.x; p.g.position.y = p.zone[2] + Math.abs(Math.sin(t * 9 + p.zone[0])) * (Math.abs(p.tx - p.x) > 0.1 ? 0.06 : 0);
    }
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  /** Welcher Raum liegt unter dem Finger? (1–4 oder 0) */
  function pick(x, y, w, h) { ndc.set((x / w) * 2 - 1, -(y / h) * 2 + 1); ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(hits)[0]; return hit ? hit.object.userData.room : 0; }
  return { scene, camera, view, rebuild, update, pick };
}
