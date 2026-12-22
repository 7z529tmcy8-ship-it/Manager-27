// Welt 12 „Festival Empire“ – Phase 3: das Konzert in der laufenden Welt.
//  Aufbau: Mitarbeiter laufen zwischen Bühne und Bars · Anreise: Tourbusse und Vans fahren vom Tor zur Bühne
//  Einlass: Besucher strömen durch die Tore auf ihre Plätze (Wegnetz, keine Wege durch Bauteile)
//  Live: Publikum tanzt im Takt, Künstler auf den Bühnen, LED-Wände, Scheinwerfer, Laser, Nebel
//  Finale: Konfetti und Feuerwerk · Abbau: Besucher gehen zu den Toren hinaus
// Sichtbare Menge passt zur Auslastung (1 Figur ≈ 4 Besucher). Alles instanziert, Updates je nach Kameraabstand seltener.
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import { PY, FEST } from './paris.js';
import { festOf, FEST_ITEMS, FEST_COLORS, frontDir, footprint, baseY, festGrid } from '../sim/festival.js';
import { liveEvent, forecast, artistById } from '../sim/festevents.js';

const MAXC = 1400, STAFF = 48, PERF = 12, ALL = MAXC + STAFF + PERF;
const SHIRTS = [0xf2f2ee, 0x1a1a1e, 0xb8322a, 0x2f5fa8, 0x3a8a5a, 0xe8c04a, 0xe84a8a, 0x7a4a8a, 0x1f8a8a, 0xe0662a, 0x5a5e62, 0xd8b890];
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const STAGE = { stage_l: { deck: 1.8, perf: 3, heads: [-10, -6, -2, 2, 6, 10].map((u) => [u, 14.3, 5.5]), led: [[0, 6.15, -4.18, 14, 7.5], [-9.2, 6.2, -3.48, 3.4, 6.4], [9.2, 6.2, -3.48, 3.4, 6.4], [0, 12.3, 5.98, 12, 1.4]], front: 10 },
  stage_m: { deck: 1.5, perf: 2, heads: [-6, -2, 2, 6].map((u) => [u, 9.4, 2.3]), led: [[0, 4.3, -3.78, 9, 5]], front: 5 },
  stage_s: { deck: 1.0, perf: 1, dj: true, heads: [-3.2, 0, 3.2].map((u) => [u, 4.95, 1.8]), led: [], front: 3 } };
const LED_DESIGNS = { name: 'Schriftzug', wellen: 'Wellen', raster: 'Raster', kreise: 'Kreise', streifen: 'Streifen' };
const PATTERNS = { schwenk: 'Schwenken', puls: 'Puls', strobo: 'Strobo', lauf: 'Lauflicht' };
export { LED_DESIGNS, PATTERNS };
export const defaultLook = (B) => ({ c1: B?.c1 ?? 6, c2: B?.c2 ?? 8, led: 'name', pat: 'schwenk', speed: 100, heads: true, laser: 2, fog: 50 });

function frameOf(it) { const [fx, fz] = frontDir(it.r); return { fx, fz, rx: -fz, rz: fx, yaw: Math.atan2(fx, fz), at: (u, v) => [it.x + u * -fz + v * fx, it.z + u * fx + v * fz] }; }
function personGeo(shirt) {
  const b = new VB();
  if (shirt) b.boxM(0, 0.85, 0, 0.5, 0.6, 0.3, 0xffffff); else { b.boxM(-0.13, 0, 0, 0.2, 0.85, 0.24, 0x2a2e3a); b.boxM(0.13, 0, 0, 0.2, 0.85, 0.24, 0x2a2e3a); b.boxM(0, 1.47, 0, 0.3, 0.3, 0.3, 0xd8a880); b.boxM(-0.32, 1.0, 0, 0.13, 0.45, 0.14, 0xd8a880); b.boxM(0.32, 1.0, 0, 0.13, 0.45, 0.14, 0xd8a880); }
  return b.geometry();
}
function vehicleGeo(bus) {
  const b = new VB();
  if (bus) { b.boxM(0, 0.5, 0, 2.55, 3.0, 11.8, 0x1a1a1e); b.boxM(0, 1.9, 0, 2.6, 0.9, 11.4, 0x2c3a46); b.boxM(0, 0.5, 5.92, 2.4, 2.6, 0.04, 0x2c3a46); for (const v of [-4.2, 4.0]) for (const sx of [-1.15, 1.15]) b.boxM(sx, 0, v, 0.35, 1.0, 1.0, 0x111111); b.boxM(0, 3.5, 0, 2.2, 0.1, 6, 0x8a8a8a); }
  else { b.boxM(0, 0.4, 0, 2.0, 1.9, 5.0, 0xf2f2ee); b.boxM(0, 1.5, 2.1, 1.9, 0.6, 0.8, 0x2c3a46); for (const v of [-1.6, 1.6]) for (const sx of [-0.9, 0.9]) b.boxM(sx, 0, v, 0.25, 0.7, 0.7, 0x111111); }
  return b.geometry();
}

export function createFestLive(parent) {
  const root = new THREE.Group(); root.visible = false; parent.add(root);
  const shirtM = new THREE.InstancedMesh(personGeo(true), new THREE.MeshLambertMaterial({ vertexColors: true }), ALL);
  const restM = new THREE.InstancedMesh(personGeo(false), new THREE.MeshLambertMaterial({ vertexColors: true }), ALL);
  for (const m of [shirtM, restM]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; root.add(m); }
  const col = new THREE.Color(); for (let i = 0; i < ALL; i++) { col.setHex(i < MAXC ? SHIRTS[i % SHIRTS.length] : i < MAXC + STAFF ? 0xff7a1a : 0xffffff); shirtM.setColorAt(i, col); }
  const busGeo = vehicleGeo(true), vanGeo = vehicleGeo(false), vMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const add = (c, o = 0.2) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const beamGeo = new THREE.CylinderGeometry(0.1, 1.9, 20, 10, 1, true); beamGeo.translate(0, -10, 0); beamGeo.rotateX(-Math.PI / 2);   // Spitze im Ursprung, Kegel zeigt nach +z
  const laserGeo = new THREE.BoxGeometry(0.05, 0.05, 45); laserGeo.translate(0, 0, 22.5);
  const fogGeo = new THREE.PlaneGeometry(14, 10); fogGeo.rotateX(-Math.PI / 2);
  const parts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.02, 0.12), new THREE.MeshBasicMaterial({ toneMapped: false }), 600); parts.frustumCulled = false; parts.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(parts);
  const fw = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 480); fw.frustumCulled = false; fw.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(fw);
  const ledCanvas = document.createElement('canvas'); ledCanvas.width = 256; ledCanvas.height = 128; const ledTex = new THREE.CanvasTexture(ledCanvas); ledTex.colorSpace = THREE.SRGBColorSpace;
  const ledMat = new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false });
  let key = '', S = null, frame = 0, ledT = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), p3 = new THREE.Vector3(), sc = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);

  /** Aufbau der Szene für ein Konzert (Plätze, Wegnetz, Lichter) */
  function setup(s, L) {
    for (const o of [...root.children]) if (o !== shirtM && o !== restM && o !== parts && o !== fw) { o.removeFromParent(); }
    const F = festOf(s), ev = L.ev, G = festGrid(s), W = G.w, H = G.h, cells = G.g.length;
    const look = { ...defaultLook(F.brand), ...(ev.look ?? {}) }, c1 = FEST_COLORS[look.c1], c2 = FEST_COLORS[look.c2];
    const used = [...new Set(ev.acts.map((x) => x.stage))].map((id) => F.items.find((it) => it.id === id)).filter(Boolean);
    const res = ev.res ?? forecast(s, ev), nVis = Math.min(MAXC, Math.round(res.visitors / 4)), nVip = Math.round((res.vipGuests ?? 0) / 4);
    // Plätze: freie, erreichbare Zellen vor den Bühnen, die nächsten zuerst
    const fronts = used.map((it) => { const f = frameOf(it), d = STAGE[it.k]?.front ?? 4; const [x, z] = f.at(0, d + 1); return { x, z, fx: f.fx, fz: f.fz }; });
    const cand = [];
    for (let i = 0; i < cells; i++) if (G.g[i] === 0 && G.seen[i]) {
      const x = G.x0 + (i % W) + 0.5, z = G.z0 + Math.floor(i / W) + 0.5;
      let best = 1e9; for (const f of fronts) { const dx = x - f.x, dz = z - f.z, dot = dx * f.fx + dz * f.fz; best = Math.min(best, Math.hypot(dx, dz) + (dot < -1 ? 60 : 0)); }
      cand.push([best, i, x, z]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    const spots = cand.slice(0, nVis);
    // Wegnetz: Abstand zum Publikumsbereich und zu den Toren (Breitensuche über begehbare Zellen)
    const bfs = (src) => { const d = new Int16Array(cells).fill(-1), qq = []; for (const i of src) if (i >= 0 && i < cells && G.g[i] === 0) { d[i] = 0; qq.push(i); } for (let h = 0; h < qq.length; h++) { const i = qq[h], x = i % W, z = (i / W) | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const j = nz * W + nx; if (d[j] < 0 && G.g[j] === 0) { d[j] = d[i] + 1; qq.push(j); } } } return d; };
    const gateCells = G.gates.map(([x, z]) => z * W + x), dA = bfs(spots.map((c) => c[1])), dG = bfs(gateCells);
    // Figuren
    const N = spots.length, px = new Float32Array(ALL), pz = new Float32Array(ALL), py = new Float32Array(ALL), tx = new Float32Array(ALL), tz = new Float32Array(ALL), face = new Float32Array(ALL), st = new Uint8Array(ALL), spawn = new Float32Array(ALL), leave = new Float32Array(ALL), seed = new Float32Array(ALL);
    for (let i = 0; i < N; i++) { const [, , x, z] = spots[i]; tx[i] = x + (Math.random() - 0.5) * 0.6; tz[i] = z + (Math.random() - 0.5) * 0.6; spawn[i] = Math.random() * 0.9; leave[i] = Math.random() * 0.9; seed[i] = Math.random() * 10; let b = 0, bd = 1e9; fronts.forEach((f, k) => { const d = Math.hypot(x - f.x, z - f.z); if (d < bd) { bd = d; b = k; } }); const f = fronts[b] ?? { x, z: z - 1 }; face[i] = Math.atan2(f.x - x, f.z - z); }
    // VIP: Gäste auf den Plattformen
    let v = N; const decks = F.items.filter((it) => FEST_ITEMS[it.k].deck);
    for (const d of decks) { const f = footprint(d), h = FEST_ITEMS[d.k].h + 0.12; for (let k = 0; k < Math.min(nVip, 16) && v < MAXC; k++, v++) { tx[v] = f[0] + 0.8 + Math.random() * (f[2] - f[0] - 1.6); tz[v] = f[1] + 0.8 + Math.random() * (f[3] - f[1] - 1.6); py[v] = h; spawn[v] = Math.random() * 0.9; leave[v] = Math.random() * 0.9; seed[v] = Math.random() * 10; st[v] = 9; const fr = fronts[0]; face[v] = fr ? Math.atan2(fr.x - tx[v], fr.z - tz[v]) : 0; } }
    const nCrowd = v;
    // Personal: hinter den Bars und an den Toren, beim Aufbau unterwegs
    const staffPos = [];
    for (const it of F.items) { const D = FEST_ITEMS[it.k]; const f = frameOf(it), y = PY + baseY(s, it);
      if (D.rev) { const [x, z] = f.at(0, (D.d / 2) - 1.4); staffPos.push([x, z, f.yaw, y]); }
      if (it.k === 'gate' || it.k === 'tickets') for (const u of [-2.2, 2.2]) { const [x, z] = f.at(u, 1.6); staffPos.push([x, z, f.yaw, y]); } }
    for (let k = 0; k < Math.min(STAFF, staffPos.length); k++) { const i = MAXC + k, [x, z, yaw, y] = staffPos[k]; tx[i] = px[i] = x; tz[i] = pz[i] = z; face[i] = yaw; py[i] = y - PY; seed[i] = Math.random() * 10; st[i] = 5; }
    // Künstler auf den Bühnen
    const perf = []; for (const it of used) { const D = STAGE[it.k], f = frameOf(it); for (let k = 0; k < D.perf && perf.length < PERF; k++) { const u = D.perf === 1 ? 0 : -3 + k * 3; const [x, z] = f.at(u, D.dj ? -0.4 : 1.5); perf.push([x, z, f.yaw, D.deck + baseY(s, it), u, it]); } }
    perf.forEach(([x, z, yaw, y], k) => { const i = MAXC + STAFF + k; px[i] = tx[i] = x; pz[i] = tz[i] = z; py[i] = y; face[i] = yaw; seed[i] = k * 1.7; col.setHex(k % 2 ? c1 : c2); shirtM.setColorAt(i, col); });
    shirtM.instanceColor.needsUpdate = true;
    // Fahrzeuge: je Act ein Van oder Tourbus vom Haupttor bis hinter die Bühne
    const pathTo = (target) => { const par = new Int32Array(cells).fill(-1), qq = []; const g0 = gateCells[0]; if (g0 == null) return []; par[g0] = g0; qq.push(g0); for (let h = 0; h < qq.length; h++) { const i = qq[h]; if (i === target) break; const x = i % W, z = (i / W) | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const j = nz * W + nx; if (par[j] < 0 && G.g[j] === 0) { par[j] = i; qq.push(j); } } } if (par[target] < 0) return []; const out = []; for (let i = target; i !== g0; i = par[i]) out.push(i); out.push(g0); return out.reverse().filter((_, k, a) => k % 3 === 0 || k === a.length - 1).map((i) => [G.x0 + (i % W) + 0.5, G.z0 + Math.floor(i / W) + 0.5]); };
    const veh = [], usedT = [];
    ev.acts.forEach((x, k) => {
      const a = artistById(x.id), it = F.items.find((o) => o.id === x.stage); if (!it) return;
      const f = frameOf(it), D = FEST_ITEMS[it.k]; let tgt = -1;
      for (let back = D.d / 2 + 3; back < D.d / 2 + 14 && tgt < 0; back += 1) for (const u of [0, -7, 7, -12, 12, -4, 4]) { const [x2, z2] = f.at(u, -back), ci = Math.floor(z2 - G.z0) * W + Math.floor(x2 - G.x0); if (ci >= 0 && ci < cells && G.g[ci] === 0 && dG[ci] >= 0 && !usedT.some(([ux, uz]) => Math.hypot(ux - x2, uz - z2) < 6)) { tgt = ci; usedT.push([x2, z2]); break; } }
      if (tgt < 0) { const fr = fronts[0]; if (!fr) return; tgt = Math.floor(fr.z - G.z0 + 4) * W + Math.floor(fr.x - G.x0); if (!(tgt >= 0 && tgt < cells && dG[tgt] >= 0)) return; }
      const path = pathTo(tgt); if (path.length < 2) return;
      const m = new THREE.Mesh(a?.fame >= 65 ? busGeo : vanGeo, vMat); m.visible = false; m.position.set(path[0][0], PY, path[0][1]); root.add(m);
      veh.push({ m, path, seg: 0, t: 0, start: 0.1 + k * 0.18, done: false });
    });
    // Licht: LED-Flächen, Scheinwerfer, Laser, Nebel, Bühnenlicht
    const leds = [], beams = [], lasers = [], fogs = [], wash = [];
    const ledItems = [...used.filter((it) => it.parts?.led || it.k === 'stage_s'), ...F.items.filter((it) => it.k === 'led')];
    for (const it of ledItems) {
      const f = frameOf(it), y0 = PY + baseY(s, it), list = it.k === 'led' ? [[0, 2.7, 0.22, 5.4, 4.2]] : it.k === 'stage_s' ? [[0, 3.0, -2.82, 7.4, 3.6]] : STAGE[it.k].led;
      for (const [u, y, vv, w, h] of list) { const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), ledMat); const [x, z] = f.at(u, vv); mesh.position.set(x, y0 + y, z); mesh.rotation.y = f.yaw; root.add(mesh); leds.push(mesh); }
    }
    const headItems = [...used.map((it) => [it, STAGE[it.k].heads]), ...F.items.filter((it) => it.k === 'spot' || it.k === 'truss').map((it) => [it, [[0, it.k === 'spot' ? 3.5 : 7.6, 0]]])];
    if (look.heads) for (const [it, list] of headItems) { const f = frameOf(it), y0 = PY + baseY(s, it); list.forEach(([u, y, vv], k) => { const mesh = new THREE.Mesh(beamGeo, add(k % 2 ? c1 : c2, 0.15)); const [x, z] = f.at(u, vv); mesh.position.set(x, y0 + y - 0.5, z); root.add(mesh); beams.push({ mesh, yaw: f.yaw, k, base: f }); }); }
    if (ev.fx?.laser) for (const it of F.items.filter((o) => o.k === 'laser')) { const f = frameOf(it); for (let k = 0; k < 6; k++) { const mesh = new THREE.Mesh(laserGeo, add(FEST_COLORS[look.laser] ?? 0x3aff6a, 0.5)); mesh.position.set(it.x, PY + baseY(s, it) + 1.35, it.z); root.add(mesh); lasers.push({ mesh, yaw: f.yaw, k }); } }
    if (ev.fx?.fog && F.items.some((o) => o.k === 'fog')) for (const fr of fronts) for (let k = 0; k < 4; k++) { const mesh = new THREE.Mesh(fogGeo, new THREE.MeshBasicMaterial({ color: 0xdfe6ee, transparent: true, opacity: 0, depthWrite: false })); mesh.position.set(fr.x + fr.fx * (2 + k * 4), PY + 0.5 + k * 0.5, fr.z + fr.fz * (2 + k * 4)); root.add(mesh); fogs.push({ mesh, k, x: mesh.position.x, z: mesh.position.z }); }
    for (const it of used) { const D = FEST_ITEMS[it.k], f = frameOf(it), g = new THREE.Mesh(new THREE.PlaneGeometry(D.w * 0.7, D.d * 0.5), add(c1, 0.0)); g.rotation.x = -Math.PI / 2; g.rotation.z = -f.yaw; const [x, z] = f.at(0, 0); g.position.set(x, PY + STAGE[it.k].deck + baseY(s, it) + 0.05, z); root.add(g); wash.push(g); }
    const fxItems = F.items.filter((o) => o.k === 'fx');
    S = { ev, look, c1, c2, N, nCrowd, px, pz, py, tx, tz, face, st, spawn, leave, seed, dA, dG, G, W, cells, gateCells, perf: perf.length, staff: Math.min(STAFF, staffPos.length), veh, leds, beams, lasers, fogs, wash, fronts, used, conf: null, fwB: [], fwT: 0, finaleSeen: false, fxItems, name: F.brand?.name ?? 'FESTIVAL' };
    for (let i = 0; i < ALL; i++) { shirtM.setMatrixAt(i, zero); restM.setMatrixAt(i, zero); }
  }
  /** Ein Schritt im Wegnetz: zur Nachbarzelle mit kleinerem Abstand */
  function stepField(i, d, v, dt) {
    const S2 = S, x = S2.px[i], z = S2.pz[i], cx = Math.floor(x - S2.G.x0), cz = Math.floor(z - S2.G.z0), ci = cz * S2.W + cx;
    let best = ci, bd = ci >= 0 && ci < S2.cells ? d[ci] : -1;
    if (bd < 0) return 0;   // außerhalb des Netzes: direkt zum Ziel
    if (bd === 0) return 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= S2.W || nz >= S2.G.h) continue; const j = nz * S2.W + nx; if (d[j] >= 0 && d[j] < bd) { bd = d[j]; best = j; } }
    const gx = S2.G.x0 + (best % S2.W) + 0.5, gz = S2.G.z0 + Math.floor(best / S2.W) + 0.5, dx = gx - x, dz = gz - z, L = Math.hypot(dx, dz) || 1, m = Math.min(L, v * dt);
    S2.px[i] += dx / L * m; S2.pz[i] += dz / L * m; S2.face[i] = Math.atan2(dx, dz); return bd;
  }
  function drawLED(t) {
    const g = ledCanvas.getContext('2d'), W = 256, H = 128, a = hex(FEST_COLORS[S.look.c1]), b = hex(FEST_COLORS[S.look.c2]), sp = S.look.speed / 100;
    g.fillStyle = '#05060a'; g.fillRect(0, 0, W, H);
    const d = S.look.led;
    if (d === 'wellen') for (let k = 0; k < 5; k++) { g.strokeStyle = k % 2 ? a : b; g.lineWidth = 6; g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, H / 2 + Math.sin(x / 30 + t * 3 * sp + k) * (16 + k * 8)); g.stroke(); }
    else if (d === 'raster') for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) { const v = Math.sin(i * 0.7 + j * 1.3 + t * 5 * sp) > 0.3; g.fillStyle = v ? (i + j) % 2 ? a : b : '#0b0d14'; g.fillRect(i * 16 + 1, j * 16 + 1, 14, 14); }
    else if (d === 'kreise') for (let k = 0; k < 6; k++) { const r = ((t * 40 * sp + k * 25) % 150); g.strokeStyle = k % 2 ? a : b; g.lineWidth = 7; g.beginPath(); g.arc(W / 2, H / 2, r, 0, Math.PI * 2); g.stroke(); }
    else if (d === 'streifen') for (let k = -2; k < 12; k++) { g.fillStyle = k % 2 ? a : b; const x = ((k * 32 + t * 80 * sp) % (W + 64)) - 32; g.fillRect(x, 0, 16, H); }
    else { const pulse = 0.6 + 0.4 * Math.abs(Math.sin(t * 2.5 * sp)); g.fillStyle = b; g.globalAlpha = 0.5; for (let k = 0; k < 8; k++) g.fillRect(0, k * 16 + ((t * 30 * sp) % 16), W, 3); g.globalAlpha = 1; g.font = '900 46px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = a; g.shadowBlur = 18 * pulse; g.fillStyle = '#ffffff'; let size = 46; while (g.measureText(S.name).width > 236 && size > 18) { size -= 3; g.font = `900 ${size}px system-ui, sans-serif`; } g.fillText(S.name, W / 2, H / 2); g.shadowBlur = 0; }
    ledTex.needsUpdate = true;
  }
  return {
    /** jedes Bild. hourNow = Spielstunde mit Bruchteil, rate = Spielstunden pro echter Sekunde, night 0…1 */
    update(s, dt, t, camera, hourNow, rate, night, audio) {
      const L = s.fest?.events?.length ? liveEvent(s) : null;
      if (!L || L.phase === 'geplant') { if (root.visible) { root.visible = false; key = ''; } audio?.update('', 0, 'ug'); return null; }
      const cx = (FEST.r[0] + FEST.r[2]) / 2, cz = (FEST.r[1] + FEST.r[3]) / 2, dist = Math.hypot(camera.position.x - cx, camera.position.z - cz);
      const near = Math.max(0, Math.min(1, 1 - (dist - 60) / 360));
      audio?.update(L.phase, near, L.ev.genre);
      if (dist > 620) { root.visible = false; return L; }
      const k2 = `${L.ev.id}:${s.fest.ver}`; if (k2 !== key) { key = k2; setup(s, L); }
      root.visible = true; frame++;
      if (dist > 300 && frame % 2) return L;   // weit weg: nur jedes zweite Bild bewegen
      const ev = L.ev, ph = L.phase, h0 = ev.hour, local = (a, b) => Math.max(0, Math.min(1, (hourNow - (h0 + a)) / (b - a)));
      const qIn = local(-2, 0), qOut = local(5, 6), beat = t * (audio?.bpm ?? 128) / 60, env = Math.exp(-(beat % 1) * 5), dts = Math.min(0.1, dt * (dist > 300 ? 2 : 1));
      const vWalk = 2.4 + 14 * rate, live = ph === 'live' || ph === 'finale', amp = ph === 'finale' ? 0.5 : ph === 'live' ? 0.22 + ev.show / 400 : 0;
      // Publikum
      for (let i = 0; i < S.nCrowd; i++) {
        let state = S.st[i];
        if (state === 9) { if (ph === 'einlass' && qIn >= S.spawn[i] || live) { S.px[i] = S.tx[i]; S.pz[i] = S.tz[i]; S.st[i] = state = 2; } }
        else if (state === 0 && (ph === 'einlass' && qIn >= S.spawn[i] || live || (ph === 'abbau' && qOut < S.leave[i]))) {
          if (live || ph === 'abbau') { S.px[i] = S.tx[i]; S.pz[i] = S.tz[i]; S.st[i] = state = 2; }
          else { const g = S.gateCells[i % S.gateCells.length] ?? 0; S.px[i] = S.G.x0 + (g % S.W) + 0.5 + (Math.random() - 0.5) * 3; S.pz[i] = S.G.z0 + Math.floor(g / S.W) + 0.5; S.st[i] = state = 1; }
        }
        if (state === 1) {   // auf dem Weg zum Platz
          if (live) { S.px[i] = S.tx[i]; S.pz[i] = S.tz[i]; S.st[i] = 2; }
          else if (stepField(i, S.dA, vWalk, dts) === 0) { const dx = S.tx[i] - S.px[i], dz = S.tz[i] - S.pz[i], Lh = Math.hypot(dx, dz); if (Lh < 0.15) S.st[i] = 2; else { const m = Math.min(Lh, vWalk * dts); S.px[i] += dx / Lh * m; S.pz[i] += dz / Lh * m; S.face[i] = Math.atan2(dx, dz); } }
        }
        if (S.st[i] === 2 && ph === 'abbau' && qOut >= S.leave[i]) S.st[i] = 3;
        if (S.st[i] === 3) { if (S.py[i] > 0.01) S.st[i] = 4; else if (stepField(i, S.dG, vWalk, dts) <= 1) S.st[i] = 4; }
        const vis = S.st[i] >= 1 && S.st[i] <= 3;
        if (!vis) { shirtM.setMatrixAt(i, zero); restM.setMatrixAt(i, zero); continue; }
        const idle = S.st[i] === 2, sd = S.seed[i], jump = idle && live ? Math.max(0, Math.sin(beat * Math.PI + sd)) * amp * (0.6 + (sd % 1) * 0.8) : S.st[i] !== 2 ? Math.abs(Math.sin(t * 9 + sd)) * 0.06 : 0;
        e3.set(0, S.face[i] + (idle ? Math.sin(t * 0.8 + sd) * 0.15 : 0), 0); q.setFromEuler(e3); p3.set(S.px[i], PY + S.py[i] + jump, S.pz[i]); sc.set(1, 1, 1); m4.compose(p3, q, sc);
        shirtM.setMatrixAt(i, m4); restM.setMatrixAt(i, m4);
      }
      for (let i = S.nCrowd; i < MAXC; i++) { shirtM.setMatrixAt(i, zero); restM.setMatrixAt(i, zero); }
      // Personal: beim Aufbau Kisten tragend unterwegs, sonst an Bars und Toren
      for (let k = 0; k < STAFF; k++) {
        const i = MAXC + k; if (k >= S.staff) { shirtM.setMatrixAt(i, zero); restM.setMatrixAt(i, zero); continue; }
        let x = S.tx[i], z = S.tz[i], yaw = S.face[i];
        if (ph === 'aufbau' || ph === 'anreise') { const fr = S.fronts[k % Math.max(1, S.fronts.length)]; if (fr) { const w = (Math.sin(t * 0.4 + S.seed[i]) + 1) / 2; x = S.tx[i] + (fr.x - S.tx[i]) * w; z = S.tz[i] + (fr.z - S.tz[i]) * w; yaw = Math.atan2(fr.x - S.tx[i], fr.z - S.tz[i]) + (Math.cos(t * 0.4 + S.seed[i]) < 0 ? Math.PI : 0); } }
        e3.set(0, yaw, 0); q.setFromEuler(e3); p3.set(x, PY + S.py[i], z); sc.set(1, 1, 1); m4.compose(p3, q, sc); shirtM.setMatrixAt(i, m4); restM.setMatrixAt(i, m4);
      }
      // Künstler: nur live, Bewegung im Takt
      for (let k = 0; k < PERF; k++) {
        const i = MAXC + STAFF + k; if (k >= S.perf || !live) { shirtM.setMatrixAt(i, zero); restM.setMatrixAt(i, zero); continue; }
        const side = Math.sin(t * 0.9 + S.seed[i]) * 1.4, hop = Math.max(0, Math.sin(beat * Math.PI)) * (ph === 'finale' ? 0.5 : 0.25), yaw = S.face[i];
        e3.set(0, yaw + Math.sin(t * 1.7 + k) * 0.4, 0); q.setFromEuler(e3); p3.set(S.px[i] + Math.cos(yaw) * side, PY + S.py[i] + hop, S.pz[i] - Math.sin(yaw) * side); sc.set(1.08, 1.08, 1.08); m4.compose(p3, q, sc); shirtM.setMatrixAt(i, m4); restM.setMatrixAt(i, m4);
      }
      shirtM.instanceMatrix.needsUpdate = true; restM.instanceMatrix.needsUpdate = true;
      // Fahrzeuge (Anreise)
      const qArr = local(-4, -2);
      for (const V of S.veh) {
        if (ph === 'aufbau') { V.m.visible = false; continue; }
        if (!V.done && (ph !== 'anreise' || qArr >= V.start)) {
          V.m.visible = true; if (ph !== 'anreise') { V.seg = V.path.length - 2; V.t = 1; }
          else { const a = V.path[V.seg], b = V.path[V.seg + 1], segL = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; V.t += (5 + 20 * rate) * dts / segL; while (V.t >= 1 && V.seg < V.path.length - 2) { V.t -= 1; V.seg++; } if (V.t >= 1) V.t = 1; }
          const a = V.path[V.seg], b = V.path[V.seg + 1], x = a[0] + (b[0] - a[0]) * V.t, z = a[1] + (b[1] - a[1]) * V.t; V.m.position.set(x, PY, z); V.m.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
          if (V.seg >= V.path.length - 2 && V.t >= 1) V.done = true;
        }
        if (ph === 'abbau' && qOut > 0.85) V.m.visible = false;
      }
      // Licht
      const dark = 0.25 + 0.75 * night, on = ph === 'einlass' ? 0.35 : live ? 1 : ph === 'abbau' ? 0.15 : 0, sp = S.look.speed / 100, n = Math.max(1, S.beams.length);
      for (const m of S.leds) m.visible = on > 0;
      if (on > 0 && (ledT -= dt) <= 0) { ledT = 1 / 12; drawLED(t); }
      for (const B of S.beams) {
        let o = 0.05 + 0.18 * dark + S.look.fog / 100 * 0.12 * dark, yawOff = Math.sin(t * 1.1 * sp + B.k * 0.7) * 0.55, pitch = 0.75 + 0.25 * Math.sin(t * 0.7 * sp + B.k);
        if (S.look.pat === 'puls') o *= 0.35 + 0.65 * env; else if (S.look.pat === 'strobo') o *= Math.floor(t * 8 * sp) % 2 ? 1 : 0.05; else if (S.look.pat === 'lauf') o *= B.k === Math.floor(t * 4 * sp) % n ? 1.4 : 0.2;
        if (ph === 'finale') { o *= 1.3; yawOff *= 1.6; }
        B.mesh.material.opacity = o * on; B.mesh.visible = on > 0;
        B.mesh.rotation.set(0, 0, 0); B.mesh.rotateY(B.yaw + yawOff); B.mesh.rotateX(pitch);
      }
      for (const Lz of S.lasers) { Lz.mesh.visible = live; Lz.mesh.material.opacity = (0.15 + 0.5 * dark) * (S.look.pat === 'strobo' ? (Math.floor(t * 10) % 2 ? 1 : 0.2) : 1); Lz.mesh.rotation.set(0, 0, 0); Lz.mesh.rotateY(Lz.yaw + (Lz.k - 2.5) * 0.18 + Math.sin(t * 1.4 * sp + Lz.k) * 0.35); Lz.mesh.rotateX(-0.06 - 0.05 * Math.sin(t * 2 * sp + Lz.k)); }
      for (const Fg of S.fogs) { Fg.mesh.visible = live || ph === 'einlass'; Fg.mesh.material.opacity = S.look.fog / 100 * 0.16 * (0.6 + 0.4 * Math.sin(t * 0.3 + Fg.k)); Fg.mesh.position.x = Fg.x + Math.sin(t * 0.2 + Fg.k) * 2; Fg.mesh.position.z = Fg.z + Math.cos(t * 0.17 + Fg.k) * 2; }
      for (const g of S.wash) g.material.opacity = live ? (0.08 + 0.25 * dark) * (0.6 + 0.4 * env) : 0;
      // Finale: Konfetti und Feuerwerk
      if (ph === 'finale' && !S.finaleSeen) { S.finaleSeen = true; audio?.cheer(near); if (ev.fx?.confetti && S.fxItems.length) S.conf = { t: 0 }; if (ev.fx?.fireworks && S.fxItems.length) S.fwT = 0.01; }
      if (S.conf) {
        S.conf.t += dts; const P = 600, base = S.fronts[0] ?? { x: cx, z: cz, fx: 0, fz: 1 };
        if (!S.conf.p) { S.conf.p = Array.from({ length: P }, (_, i) => ({ x: base.x + (Math.random() - 0.5) * 16, y: PY + 2, z: base.z + (Math.random() - 0.5) * 6, vx: base.fx * (4 + Math.random() * 6) + (Math.random() - 0.5) * 5, vy: 12 + Math.random() * 10, vz: base.fz * (4 + Math.random() * 6) + (Math.random() - 0.5) * 5, r: Math.random() * 6, c: i % 4 })); const cc = [FEST_COLORS[S.look.c1], FEST_COLORS[S.look.c2], 0xffffff, 0xf2c23a]; for (let i = 0; i < P; i++) { col.setHex(cc[i % 4]); parts.setColorAt(i, col); } parts.instanceColor.needsUpdate = true; }
        for (let i = 0; i < P; i++) { const c = S.conf.p[i]; c.vy -= 9 * dts; c.vx *= 1 - 1.4 * dts; c.vz *= 1 - 1.4 * dts; if (c.vy < -2) c.vy = -2; c.x += c.vx * dts; c.y += c.vy * dts; c.z += c.vz * dts; c.r += dts * 6; if (c.y < PY) c.y = PY + 0.01; e3.set(c.r, c.r * 0.7, 0); q.setFromEuler(e3); p3.set(c.x, c.y, c.z); sc.set(1, 1, 1); m4.compose(p3, q, sc); parts.setMatrixAt(i, m4); }
        parts.instanceMatrix.needsUpdate = true; parts.visible = true;
      } else parts.visible = false;
      if (ph !== 'finale' && ph !== 'abbau') { S.conf = null; }
      if (S.fwT > 0 && ph === 'finale') {
        S.fwT += dts; const base = S.fronts[0] ?? { x: cx, z: cz };
        if (S.fwB.length < 8 && S.fwT > S.fwB.length * 0.55) { const x0 = base.x + (Math.random() - 0.5) * 30, z0 = base.z + (Math.random() - 0.5) * 12, cc = [FEST_COLORS[S.look.c1], FEST_COLORS[S.look.c2], 0xffffff, 0xf2c23a][S.fwB.length % 4]; S.fwB.push({ x: x0, y: PY + 28 + Math.random() * 12, z: z0, t: 0, c: cc }); audio?.boom(near); }
        let idx = 0;
        for (const Bb of S.fwB) { Bb.t += dts; for (let k = 0; k < 60 && idx < 480; k++, idx++) { const a = k * 2.39996, b = Math.acos(1 - 2 * (k + 0.5) / 60), r = Math.min(9, Bb.t * 14), fade = Math.max(0, 1 - Bb.t / 1.8); p3.set(Bb.x + Math.cos(a) * Math.sin(b) * r, Bb.y + Math.cos(b) * r - Bb.t * Bb.t * 2.5, Bb.z + Math.sin(a) * Math.sin(b) * r); sc.setScalar(fade); m4.compose(p3, q.identity(), sc); fw.setMatrixAt(idx, m4); col.setHex(Bb.c); fw.setColorAt(idx, col); } }
        for (; idx < 480; idx++) fw.setMatrixAt(idx, zero);
        fw.instanceMatrix.needsUpdate = true; if (fw.instanceColor) fw.instanceColor.needsUpdate = true; fw.visible = true;
      } else fw.visible = false;
      return L;
    },
    get visible() { return root.visible; }, get debug() { return S; },
  };
}
