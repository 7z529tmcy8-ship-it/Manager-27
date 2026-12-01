// Boots-Physik (rein, ohne Anzeige): Trägheit, Abtrift in Kurven, Kachel-Wirkung (Flachwasser, Sandbank, Riff,
// Strömung), Kollision mit Land/Fels (Boot als Kreise gegen Kachel-Rechtecke) und festen Hindernissen.
// Ausrichtung: heading 0 = Bug nach +z; Vorwärts = (sin h, cos h).

import { TILES, TILE, T, isWater } from '../world/tiles.js';

const SHALLOW = new Set([T.FLACH, T.SANDBANK, T.RIFF]);
// Luftkissen: gleitet zusätzlich über Schilf, Strand und Matsch (flaches Land) – dort etwas langsamer
const HOVER_WATER = new Set([T.FLACH, T.SANDBANK, T.RIFF, T.SCHILF]);
const HOVER_LAND = new Set([T.STRAND, T.MATSCH]);
const HOVER_ON_LAND = { ...TILES[T.WASSER], water: true, maxSpeed: 0.7, grip: 0.75 };
/** Ist die Kachel für dieses Boot befahrbar? */
export const passable = (st, t) => isWater(t) || (st.draft === 'luft' && HOVER_LAND.has(t));

export function makeBody(stats, x, z, heading, extra = {}) {
  return {
    x, z, heading, vx: 0, vz: 0, yawRate: 0,
    stats, hp: stats.hp, maxHp: stats.hp,
    length: extra.length ?? 10, width: extra.width ?? 3.5,
    ram: extra.ram ?? 1,
    roll: 0, pitch: 0,
    lastHit: 0, impact: 0, tile: null,
  };
}

const fwd = (b) => [Math.sin(b.heading), Math.cos(b.heading)];
export const speedOf = (b) => { const [fx, fz] = fwd(b); return b.vx * fx + b.vz * fz; };

/**
 * Ein Schritt. input: { steer: −1..1 (rechts = −1? nein: links = +1, rechts = −1 in Weltdrehung), throttle: 0..1, brake: bool }
 * Gibt Ereignisse zurück: { hits: [{ speed, x, z }], tile }
 */
export function stepBody(b, input, world, dt, obstacles = []) {
  const st = b.stats;
  const tx = Math.floor(b.x / TILE), tz = Math.floor(b.z / TILE);
  const t = world.tile(tx, tz);
  // Flacher Tiefgang (Jetski, Schlauchboot): Flachwasser, Sandbank und Riff wirken wie normales Wasser
  const info = st.draft === 'luft' && HOVER_WATER.has(t.t) ? TILES[T.WASSER]
    : st.draft === 'luft' && HOVER_LAND.has(t.t) ? HOVER_ON_LAND
      : st.draft === 'flach' && SHALLOW.has(t.t) ? TILES[T.WASSER] : TILES[t.t];
  b.tile = t;
  const [fx, fz] = fwd(b);
  let fs = b.vx * fx + b.vz * fz;          // Vorwärts-Tempo
  let ls = b.vx * fz - b.vz * fx;          // Seitwärts-Tempo (Abtrift)
  const maxF = st.maxSpeed * (info.water ? info.maxSpeed : 0.3) * (input.boost ? 1.35 : 1);
  // Gas / Bremsen / Rückwärts
  if (input.brake) {
    if (fs > 0.5) fs -= st.accel * 2.2 * dt;
    else fs = Math.max(-st.maxSpeed * 0.3, fs - st.accel * 0.8 * dt);
  } else {
    const target = maxF * (input.throttle ?? 1);
    if (fs < target) fs = Math.min(target, fs + st.accel * dt * (input.boost ? 1.8 : 1));
    else fs = Math.max(target, fs - st.accel * 0.9 * dt);
  }
  // Wasserwiderstand + Kachel-Bremsen
  fs -= fs * (0.08 + info.brake * 1.2) * dt;
  // Abtrift: Seitwärts-Tempo baut sich je nach Grip ab
  const grip = st.grip * (info.water ? info.grip : 1);
  ls -= ls * Math.min(1, grip * 3.2 * dt);
  // Lenken: wirkt erst mit Fahrt, rückwärts umgekehrt
  const k = Math.min(1, Math.abs(fs) / 7) * Math.sign(fs || 1);
  const targetYaw = (input.steer ?? 0) * st.steer * k * (0.75 + 0.25 * grip);
  b.yawRate += (targetYaw - b.yawRate) * Math.min(1, 7 * dt);
  b.heading += b.yawRate * dt;
  // Zurück in Weltgeschwindigkeit, neue Richtung (Abtrift bleibt in Weltrichtung teilweise erhalten)
  const [nx, nz] = fwd(b);
  b.vx = nx * fs + nz * ls;
  b.vz = nz * fs - nx * ls;
  // Strömung schiebt
  if (t.flow && info.push) { b.vx += t.flow[0] * info.push * dt; b.vz += t.flow[1] * info.push * dt; }
  // Riff macht Schaden (nur bei Fahrt)
  if (info.damage && Math.abs(fs) > 2) b.hp -= info.damage * dt;
  b.x += b.vx * dt; b.z += b.vz * dt;
  // Schaukeln (Optik): Rollen in Kurven, Bug hebt sich beim Beschleunigen
  b.roll += (-b.yawRate * Math.min(1, Math.abs(fs) / 15) * 0.18 - b.roll) * Math.min(1, 4 * dt);
  b.pitch += (Math.min(0.06, Math.max(-0.04, fs / st.maxSpeed * 0.05)) - b.pitch) * Math.min(1, 3 * dt);
  const hits = collide(b, world, obstacles);
  b.impact = Math.max(0, b.impact - dt * 3);
  return { hits, tile: t };
}

/** Kreise entlang des Rumpfs */
export function circlesOf(b) {
  const [fx, fz] = fwd(b), r = b.width / 2, n = Math.max(2, Math.round(b.length / b.width)), out = [];
  for (let i = 0; i < n; i++) {
    const o = (i / (n - 1) - 0.5) * (b.length - b.width);
    out.push({ x: b.x + fx * o, z: b.z + fz * o, r });
  }
  return out;
}

/** Kollision mit festen Kacheln und Hindernis-Kreisen. Schiebt raus, dämpft Tempo, gibt Treffer zurück. */
function collide(b, world, obstacles) {
  const hits = [];
  for (const c of circlesOf(b)) {
    // Kacheln um den Kreis
    const x0 = Math.floor((c.x - c.r) / TILE), x1 = Math.floor((c.x + c.r) / TILE);
    const z0 = Math.floor((c.z - c.r) / TILE), z1 = Math.floor((c.z + c.r) / TILE);
    for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) {
      if (passable(b.stats, world.tileType(tx, tz))) continue;
      const px = Math.max(tx * TILE, Math.min(c.x, (tx + 1) * TILE)), pz = Math.max(tz * TILE, Math.min(c.z, (tz + 1) * TILE));
      let dx = c.x - px, dz = c.z - pz, d = Math.hypot(dx, dz);
      if (d >= c.r) continue;
      if (d < 1e-4) { dx = c.x - (tx + 0.5) * TILE; dz = c.z - (tz + 0.5) * TILE; d = Math.hypot(dx, dz) || 1; }
      const hit = push(b, dx / d, dz / d, c.r - d, c);
      if (hit) hits.push(hit);
    }
    for (const o of obstacles) {
      const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz), min = c.r + o.r;
      if (d >= min || d < 1e-4) continue;
      const hit = push(b, dx / d, dz / d, min - d, c);
      if (hit) hits.push(hit);
    }
  }
  return hits;
}
function push(b, nx, nz, depth, c) {
  b.x += nx * depth; b.z += nz * depth; c.x += nx * depth; c.z += nz * depth;
  const vn = b.vx * nx + b.vz * nz;
  if (vn >= 0) return null;
  // Anprall: Normal-Anteil zurückwerfen (wenig Rückprall), Rest bremsen
  b.vx -= vn * nx * 1.25; b.vz -= vn * nz * 1.25;
  b.vx *= 0.92; b.vz *= 0.92;
  return { speed: -vn, x: c.x - nx * c.r, z: c.z - nz * c.r };
}

/** Zwei Boote stoßen zusammen (Kreis-Näherung). Gibt Aufprall-Tempo zurück (0 = kein Kontakt). */
export function collideBodies(a, b) {
  let best = null;
  for (const ca of circlesOf(a)) for (const cb of circlesOf(b)) {
    const dx = cb.x - ca.x, dz = cb.z - ca.z, d = Math.hypot(dx, dz), min = ca.r + cb.r;
    if (d < min && d > 1e-4 && (!best || min - d > best.depth)) best = { nx: dx / d, nz: dz / d, depth: min - d, x: (ca.x + cb.x) / 2, z: (ca.z + cb.z) / 2 };
  }
  if (!best) return null;
  const ma = a.stats.mass, mb = b.stats.mass, tot = ma + mb;
  a.x -= best.nx * best.depth * (mb / tot); a.z -= best.nz * best.depth * (mb / tot);
  b.x += best.nx * best.depth * (ma / tot); b.z += best.nz * best.depth * (ma / tot);
  const rv = (b.vx - a.vx) * best.nx + (b.vz - a.vz) * best.nz;
  if (rv >= 0) return { speed: 0, ...best };
  const j = (-(1.4) * rv) / (1 / ma + 1 / mb);
  a.vx -= (j / ma) * best.nx; a.vz -= (j / ma) * best.nz;
  b.vx += (j / mb) * best.nx; b.vz += (j / mb) * best.nz;
  return { speed: -rv, ...best };
}

/** Trifft a mit dem Bug? (Aufprall-Richtung nahe der Fahrtrichtung) */
export function bowHit(a, nx, nz) { const [fx, fz] = fwd(a); return fx * nx + fz * nz > 0.6; }
