// Kisten-Show: Fallen → dreimal antippen → Aufplatzen → Boot steigt aus dem Licht → Karte.
// Eigene kleine 3D-Szene (gleicher Renderer). Hintergrund (Verlauf + Lichtstrahlen) liegt als HTML hinter dem Canvas.

import * as THREE from '../../vendor/three.module.min.js';
import { createFx } from './fx.js';
import { RARITY_COLOR, RARITY_ORDER } from './crates.js';
import { crateSfx } from './sound.js';

const VARIANT = {
  holz: { plank: '#8a5a32', hi: '#c48d57', grain: '#6a4224', post: '#5e3d22', metal: '#8d949e', rivet: '#5a6068', rough: 0.85, metalness: 0.1 },
  gold: { plank: '#d9a92f', hi: '#ffe38a', grain: '#b0821f', post: '#cfd5dc', metal: '#f2f4f7', rivet: '#aab2bb', rough: 0.35, metalness: 0.55 },
  legendaer: { plank: '#4a2660', hi: '#7c4c9a', grain: '#331a44', post: '#2d173b', metal: '#ffc93a', rivet: '#d99a1e', rough: 0.6, metalness: 0.2 },
};
const SUSPENSE = { gewoehnlich: 0.45, selten: 0.75, episch: 1.15, legendaer: 1.7, mythisch: 2.2 };

export function createCrateShow({ renderer, makeBoatMesh, onDrive, onDone, vibe }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight('#bcd4ff', '#20203a', 1.3));
  const key = new THREE.DirectionalLight('#ffffff', 2.4); key.position.set(4, 9, 6); scene.add(key);
  const rim = new THREE.PointLight('#ffffff', 0, 30); rim.position.set(0, 3, 0); scene.add(rim);
  const fx = createFx(scene, false, 0.4);
  const $ = (id) => document.getElementById(id);
  const bg = $('crate-bg'), fg = $('crate-fg'), rays = bg.querySelector('.rays'), flash = $('crate-flash'), hint = $('crate-hint'), card = $('crate-card');

  // ---------- Sockel: achteckiger Stein mit leuchtendem Rand ----------
  const pedestal = new THREE.Group();
  const stone = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.6, 1, 8), new THREE.MeshStandardMaterial({ color: '#2a2f3d', roughness: 0.9, flatShading: true }));
  stone.position.y = -0.5; stone.rotation.y = Math.PI / 8;
  const rimMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const rimMesh = new THREE.Mesh(new THREE.CylinderGeometry(3.38, 3.38, 0.12, 8, 1, true), rimMat);
  rimMesh.position.y = -0.04; rimMesh.rotation.y = Math.PI / 8;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.3, 0.08, 8), new THREE.MeshStandardMaterial({ color: '#363c4d', roughness: 0.8, flatShading: true }));
  top.position.y = 0.0; top.rotation.y = Math.PI / 8;
  pedestal.add(stone, rimMesh, top);
  scene.add(pedestal);

  // ---------- Lichtsäule und Druckringe ----------
  const pillarMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 30, 20, 1, true), pillarMat);
  pillar.position.y = 15; scene.add(pillar);
  const rings = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.06; scene.add(m); return m;
  });

  // ---------- Kiste bauen ----------
  let crate = null;
  function buildCrate(variant, color) {
    const v = VARIANT[variant];
    const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: v.rough, metalness: v.metalness, flatShading: true, ...extra });
    const M = { plank: mat(v.plank), hi: mat(v.hi), grain: mat(v.grain), post: mat(v.post), metal: mat(v.metal, { roughness: 0.3, metalness: 0.7 }), rivet: mat(v.rivet, { roughness: 0.3, metalness: 0.7 }) };
    const glow = new THREE.MeshBasicMaterial({ color });
    const seamMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0 });
    const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
    const S = 2.6, H = 2.2, T = 0.22;
    const root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    body.add(box(S, T, S, M.plank, 0, T / 2, 0));
    // Vier Wände, jede klappt um ihre untere Außenkante nach außen
    const walls = [], posts = [];
    for (let i = 0; i < 4; i++) {
      const side = new THREE.Group(); side.rotation.y = (i * Math.PI) / 2; body.add(side);
      const fold = new THREE.Group(); fold.position.set(0, T, S / 2); side.add(fold);
      const wall = new THREE.Group(); wall.position.z = -T / 2; fold.add(wall);
      const ph = (H - T) / 3;
      for (let k = 0; k < 3; k++) {
        const y = ph * k + ph / 2;
        wall.add(box(S - 0.5, ph - 0.06, T, M.plank, 0, y, 0));
        wall.add(box(S - 0.5, 0.06, T + 0.01, M.hi, 0, y + ph / 2 - 0.06, 0.005));            // helle Oberkante
        for (const gx of [-0.6, 0.35]) wall.add(box(0.9, 0.025, 0.02, M.grain, gx + k * 0.15, y - 0.05 + gx * 0.05, T / 2 + 0.005)); // Maserung
        if (k > 0) wall.add(box(S - 0.6, 0.05, 0.02, seamMat, 0, ph * k, T / 2 + 0.012));    // Fuge (glüht später)
      }
      // Gefasster Edelstein in der Mitte
      const bezel = new THREE.Group(); bezel.position.set(0, (H - T) / 2, T / 2 + 0.05);
      bezel.add(box(0.62, 0.62, 0.08, M.metal)); bezel.rotation.z = Math.PI / 4;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), glow); gem.position.set(0, (H - T) / 2, T / 2 + 0.16); gem.scale.z = 0.6;
      wall.add(bezel, gem);
      walls.push(fold);
    }
    // Eckpfosten mit Metallkappen und Nieten
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const px = (x * (S - 0.3)) / 2, pz = (z * (S - 0.3)) / 2;
      const post = new THREE.Group();
      post.position.set(px, 0, pz);
      post.add(box(0.34, H, 0.34, M.post, 0, H / 2, 0), box(0.4, 0.14, 0.4, M.metal, 0, H + 0.02, 0), box(0.4, 0.14, 0.4, M.metal, 0, 0.07, 0));
      for (const ry of [0.55, 1.1, 1.65]) post.add(box(0.08, 0.08, 0.08, M.rivet, x * 0.18, ry, z * 0.18));
      post.userData.dir = [x, z];
      posts.push(post);
      body.add(post);
    }
    // Deckel: Planken, Metallband, Ecken
    const lid = new THREE.Group(); lid.position.y = H;
    lid.add(box(S + 0.1, 0.2, S + 0.1, M.plank, 0, 0.1, 0));
    for (let k = -1; k <= 1; k++) lid.add(box(S + 0.12, 0.05, 0.06, M.hi, 0, 0.2, k * 0.8));
    lid.add(box(0.36, 0.06, S + 0.14, M.metal, 0, 0.22, 0));
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) lid.add(box(0.42, 0.1, 0.42, M.metal, (x * S) / 2, 0.24, (z * S) / 2));
    root.add(lid);
    root.userData = { walls, posts, lid, glow, seamMat, M, variant };
    return root;
  }

  // ---------- Zustand ----------
  let s = null;
  const easeOutBack = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
  function open(kind, result) {
    if (crate) { scene.remove(crate); crate = null; }
    if (s?.boat) scene.remove(s.boat);
    fx.clear();
    const color = new THREE.Color(RARITY_COLOR[result.rarity]);
    crate = buildCrate(kind, color);
    scene.add(crate);
    rimMat.color.copy(color);
    pillarMat.color.copy(color); pillarMat.opacity = 0; pillar.scale.set(0.2, 1, 0.2);
    rings.forEach((r) => { r.material.color.copy(color); r.material.opacity = 0; });
    const boat = makeBoatMesh(result.boat.id);
    const len = result.boat.length ?? 12;
    boat.userData.fit = Math.min(1.5, 4.6 / len); // kleine Boote nicht riesig aufblasen
    boat.visible = false; scene.add(boat);
    s = { kind, result, color, phase: 'fall', t: 0, taps: 0, tapT: 9, glow: 0, shake: 0, raySpeed: 0.05, rayAngle: 0, slow: 1, boat, lidV: null, landed: false };
    bg.hidden = false; fg.hidden = false; card.hidden = true; hint.hidden = true;
    bg.style.setProperty('--rc', RARITY_COLOR[result.rarity]);
    crate.position.y = 9;
    crateSfx.whoosh();
  }
  const rarityLevel = () => RARITY_ORDER.indexOf(s.result.rarity);

  function tap() {
    if (!s || s.phase !== 'idle') return;
    s.taps++; s.tapT = 0;
    s.tilt = (Math.random() < 0.5 ? -1 : 1) * (0.12 + s.taps * 0.04);
    crateSfx.crack(s.taps);
    vibe?.(15 + s.taps * 10);
    const v = VARIANT[s.kind];
    fx.sparks(0, 0, 0.5 + s.taps * 0.2);
    fx.debris(0, 0, 0, 0, [v.plank, v.hi, v.grain], 8 + s.taps * 4);
    if (s.taps >= 2) s.glow = (s.taps - 1) / 2;
    s.raySpeed = 0.05 + s.taps * 0.12;
    if (s.taps >= 3) { s.phase = 'tremble'; s.t = 0; hint.hidden = true; }
  }
  fg.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; tap(); });

  function burst() {
    s.phase = 'burst'; s.t = 0; s.slow = 0.28;
    flash.hidden = false; flash.style.animation = 'none'; void flash.offsetWidth; flash.style.animation = '';
    crateSfx.boom();
    vibe?.([60, 30, 90]);
    s.shake = 0.6;
    const lid = crate.userData.lid;
    s.lidV = { x: (Math.random() - 0.5) * 6, y: 14, z: -3 - Math.random() * 3, r: 6 };
    lid.userData.v = s.lidV;
    pillarMat.opacity = 0.85;
    rings.forEach((r, i) => { r.userData.t = -i * 0.12; });
    const cols = ['#ff5a5f', '#ffd23f', '#3dbb5c', '#1590e0', '#ffffff', RARITY_COLOR[s.result.rarity]];
    for (let i = 0; i < 4; i++) fx.debris(0, 0, 0, 0, cols, 22);
    for (let i = 0; i < 3; i++) fx.sparkle(0, 0, RARITY_COLOR[s.result.rarity]);
  }

  function update(dtReal) {
    if (!s) return;
    const dt = dtReal * s.slow;
    s.t += dt; s.tapT += dt;
    if (s.slow < 1) s.slow = Math.min(1, s.slow + dtReal * 1.3);
    s.rayAngle += s.raySpeed * dtReal * 360;
    rays.style.transform = `rotate(${s.rayAngle}deg)`;
    const c = crate, ud = c.userData;
    if (s.phase === 'fall') {
      const k = Math.min(1, s.t / 0.55);
      c.position.y = 9 * (1 - k * k);
      if (k >= 1 && !s.landed) { s.landed = true; s.shake = 0.35; crateSfx.thump(); vibe?.(30); fx.splash(0, 0, 14); }
      if (s.landed) {
        const b = s.t - 0.55;
        c.position.y = Math.abs(Math.sin(b * 9)) * 0.6 * Math.exp(-b * 6);
        c.scale.set(1 + Math.exp(-b * 8) * 0.12, 1 - Math.exp(-b * 8) * 0.12, 1 + Math.exp(-b * 8) * 0.12);
        if (b > 0.5) { s.phase = 'idle'; hint.hidden = false; c.scale.setScalar(1); c.position.y = 0; }
      }
    } else if (s.phase === 'idle' || s.phase === 'tremble') {
      const tk = Math.exp(-s.tapT * 7);
      c.rotation.z = (s.tilt ?? 0) * tk * Math.cos(s.tapT * 22);
      c.position.y = tk * 0.35;
      c.scale.setScalar(1 + tk * 0.06);
      if (s.phase === 'tremble') {
        const d = SUSPENSE[s.result.rarity];
        const k = Math.min(1, s.t / d);
        c.position.x = (Math.random() - 0.5) * 0.12 * (0.3 + k);
        c.rotation.y = (Math.random() - 0.5) * 0.06 * k;
        s.glow = 1; s.raySpeed = 0.4 + k * 0.6;
        if (Math.random() < 0.3 + k * 0.4) fx.sparks((Math.random() - 0.5) * 2.6, (Math.random() - 0.5) * 2.6, 0.2);
        if (s.t >= d) { c.position.x = 0; burst(); }
      }
    } else if (s.phase === 'burst' || s.phase === 'rise' || s.phase === 'show') {
      // Wände klappen auf, Deckel fliegt
      const k = Math.min(1, s.t / 0.35);
      ud.walls.forEach((w) => { w.rotation.x = easeOutBack(k) * 1.75; });
      // Eckpfosten kippen nach außen weg und versinken (geben den Blick aufs Boot frei)
      ud.posts.forEach((p) => {
        const [dx, dz] = p.userData.dir;
        p.rotation.z = -dx * Math.min(1.5, s.t * 3); p.rotation.x = dz * Math.min(1.5, s.t * 3);
        p.position.x += dx * dt * 2.5; p.position.z += dz * dt * 2.5; p.position.y = -Math.max(0, s.t - 0.3) * 4;
        p.visible = p.position.y > -3;
      });
      const lid = ud.lid, v = lid.userData.v;
      if (v && lid.visible) {
        v.y -= 22 * dt; lid.position.x += v.x * dt; lid.position.y += v.y * dt; lid.position.z += v.z * dt;
        lid.rotation.x += v.r * dt; lid.rotation.z += v.r * 0.4 * dt;
        if (lid.position.y < -6) lid.visible = false;
      }
      // Lichtsäule wächst und klingt ab
      pillar.scale.x = pillar.scale.z = Math.min(1, 0.2 + s.t * 3);
      pillarMat.opacity = Math.max(0.28, 0.85 - s.t * 0.35);
      rings.forEach((r) => {
        r.userData.t += dt;
        const rt = r.userData.t;
        if (rt < 0) return;
        r.scale.setScalar(1 + rt * 9); r.material.opacity = Math.max(0, 0.9 - rt * 0.9);
      });
      if (s.phase === 'burst' && s.t > 0.35) { s.phase = 'rise'; s.t = 0; s.boat.visible = true; }
      if (s.phase === 'rise') {
        const b = s.boat, fit = b.userData.fit;
        if (s.t < 0.9) {
          const k2 = s.t / 0.9;
          b.scale.setScalar(fit * (0.05 + 0.95 * (1 - (1 - k2) ** 3)));
          b.position.y = 0.2 + Math.sin(k2 * Math.PI * 0.5) * 4.2;
          b.rotation.y = k2 * Math.PI * 1.2;
        } else {
          const k3 = Math.min(1, (s.t - 0.9) / 0.28);
          b.scale.setScalar(fit);
          b.position.y = 4.4 * (1 - k3 * k3) + 0.25;
          if (k3 >= 1) {
            s.phase = 'show'; s.t = 0; s.shake = 0.5; crateSfx.thump(); vibe?.(40);
            fx.splash(0, 0, 18);
            crateSfx.fanfare(rarityLevel());
            setTimeout(showCard, 350);
          }
        }
      }
      if (s.phase === 'show') {
        s.boat.rotation.y += dt * 0.5;
        s.boat.position.y = 0.25 + Math.sin(s.t * 1.6) * 0.05;
        if (s.result.rarity === 'legendaer' || s.result.rarity === 'mythisch') {
          // Goldener Konfettiregen von oben
          if (Math.random() < 0.7) fx.debris((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 6, 0, 0, ['#ffd23f', '#ffb02e', '#fff3b0'], 1);
        }
      }
    }
    // Glühen: Fugen und Edelsteine in der Seltenheitsfarbe
    const pulse = 0.75 + Math.sin(performance.now() / 120) * 0.25;
    const g = s.glow;
    ud.glow.color.copy(s.color).multiplyScalar(0.35 + g * 1.2 * pulse);
    ud.seamMat.opacity = g * pulse;
    rim.intensity = g * 12; rim.color.copy(s.color);
    rimMat.color.copy(s.color).multiplyScalar(0.6 + g * 0.6 * pulse);
    fx.update(dt);
    s.shake *= Math.exp(-dtReal * 7);
  }

  function render(w, h) {
    if (!s) return;
    const portrait = h > w;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const sh = s.shake;
    camera.position.set((Math.random() - 0.5) * sh, (portrait ? 5.2 : 4.2) + (Math.random() - 0.5) * sh, portrait ? 15.5 : 10.5);
    camera.lookAt(0, portrait ? 1.2 : 1.4, 0);
    const prevBg = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    renderer.render(scene, camera);
    renderer.setClearAlpha(prevBg);
  }

  // ---------- Karte ----------
  function showCard() {
    const r = s.result, legendary = r.rarity === 'legendaer' || r.rarity === 'mythisch';
    card.hidden = false;
    card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
    card.style.setProperty('--rc', RARITY_COLOR[r.rarity]);
    $('crate-ribbon').textContent = r.rarityName.toUpperCase();
    const name = $('crate-name');
    name.className = `cr-name${legendary ? ' gold' : ''}`;
    name.innerHTML = [...r.boat.name].map((ch, i) => `<span style="animation-delay:${0.15 + i * 0.06}s">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
    $('crate-sub').textContent = `${r.boat.kind} · ${r.boat.special?.name ?? ''}`;
    const stamp = $('crate-stamp'), dupe = $('crate-dupe');
    stamp.hidden = !r.isNew; dupe.hidden = r.isNew;
    const done = 0.15 + r.boat.name.length * 0.06 + 0.2;
    if (r.isNew) { stamp.style.animationDelay = `${done}s`; setTimeout(() => { crateSfx.stamp(); vibe?.(25); }, done * 1000); }
    else {
      const out = $('crate-refund');
      out.textContent = '+0';
      const t0 = performance.now() + done * 1000, dur = 900;
      const step = (now) => {
        if (!s || card.hidden) return;
        const k = Math.max(0, Math.min(1, (now - t0) / dur));
        out.textContent = `+${Math.round(r.refund * k).toLocaleString('de-DE')}`;
        if (k > 0 && k < 1 && Math.random() < 0.35) crateSfx.tick();
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }
  $('crate-drive').onclick = () => { const id = s.result.boat.id; close(); onDrive(id); };
  $('crate-next').onclick = () => { close(); onDone(); };
  function close() {
    bg.hidden = true; fg.hidden = true; card.hidden = true; flash.hidden = true;
    if (s?.boat) scene.remove(s.boat);
    s = null;
  }
  return { open, update, render, tap, get active() { return !!s; }, get state() { return s; } };
}
