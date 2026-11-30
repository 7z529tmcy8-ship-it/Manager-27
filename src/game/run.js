// Eine Runde: Spieler-Boot, Verfolger, Münzen/Turbo/Reparatur, Fahndungsstufe, Punkte, Ereignisse für Anzeige und Ton.
// Rein (ohne Anzeige). Die Anzeige liest run.events und leert sie.

import { makeBody, stepBody, collideBodies, circlesOf, bowHit, speedOf } from './physics.js';
import { makePolice, stepPolice, wanted, levelOf, POLICE } from './police.js';
import { TILE, T, isWater } from '../world/tiles.js';
import { mulberry32 } from '../rng.js';

const TOASTS = {
  [T.RIFF]: 'Riff! Der Rumpf schrammt',
  [T.SANDBANK]: 'Sandbank – alles bremst!',
  [T.STROM]: 'Stromschnelle!',
  [T.SCHILF]: 'Schilf bremst',
};

export function newRun(world, boat, spawn, seed = 1) {
  const p = makeBody(boat.stats, spawn.x, spawn.z, spawn.heading ?? 0, { length: boat.length, width: boat.width, ram: boat.special?.ram ?? 1 });
  return {
    t: 0, boat, player: p, police: [], nextId: 1, heat: 0, level: 1, score: 0, coins: 0, destroyed: 0, maxLevel: 1,
    pickups: [], events: [], over: false, boost: 0, repair: null, toastAt: {}, spawnCd: 2, rnd: mulberry32(seed), distance: 0,
  };
}

const emit = (run, e) => { run.events.push(e); if (run.events.length > 200) run.events.splice(0, 100); };

/** Freier Wasserplatz in Entfernung r (Meter) um (x, z) */
function waterSpot(world, rnd, x, z, rMin, rMax, tries = 24, needOpen = 1) {
  for (let i = 0; i < tries; i++) {
    const a = rnd() * Math.PI * 2, r = rMin + rnd() * (rMax - rMin);
    const px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
    const tx = Math.floor(px / TILE), tz = Math.floor(pz / TILE);
    let ok = true;
    for (let dz = -needOpen; dz <= needOpen && ok; dz++) for (let dx = -needOpen; dx <= needOpen && ok; dx++) if (!isWater(world.tileType(tx + dx, tz + dz))) ok = false;
    if (ok) return { x: px, z: pz, a };
  }
  return null;
}

/**
 * Ein Schritt (dt Sekunden). input: { steer, brake }.
 * env.near(x, z) → { fixed: [{x,z,r}], breakables: [{x,z,r,broken,...}] } aus den geladenen Chunks.
 */
export function stepRun(run, input, world, dt, env) {
  if (run.over) return;
  run.t += dt;
  const p = run.player;
  const near = env.near(p.x, p.z);
  // ---------- Spieler ----------
  const before = { x: p.x, z: p.z };
  const res = stepBody(p, { steer: input.steer, brake: input.brake, boost: run.boost > 0, throttle: 1 }, world, dt, near.fixed);
  run.distance += Math.hypot(p.x - before.x, p.z - before.z);
  if (run.boost > 0) run.boost -= dt;
  for (const h of res.hits) {
    if (h.speed > 3) {
      const dmg = (h.speed - 3) * 0.9;
      p.hp -= dmg;
      emit(run, { k: 'hit', x: h.x, z: h.z, power: Math.min(1, h.speed / 20), dmg });
    }
  }
  // Kachel-Hinweise (kurz, mit Pause)
  const tt = res.tile.t;
  if (TOASTS[tt] && Math.abs(speedOf(p)) > 4 && (run.toastAt[tt] ?? -99) < run.t - 6) { run.toastAt[tt] = run.t; emit(run, { k: 'toast', text: TOASTS[tt] }); }
  // Zerbrechliches rammen
  for (const b of near.breakables) {
    if (b.broken) continue;
    for (const c of circlesOf(p)) {
      if (Math.hypot(c.x - b.x, c.z - b.z) < c.r + b.r) {
        emit(run, { k: 'break', b, vx: p.vx, vz: p.vz });
        b.broken = true;
        p.vx *= b.kind === 'fishboat' ? 0.8 : 0.95; p.vz *= b.kind === 'fishboat' ? 0.8 : 0.95;
        run.score += b.kind === 'fishboat' ? 60 : 15;
        if (b.kind === 'fishboat') p.hp -= 2;
        break;
      }
    }
  }
  // ---------- Bordgeschütz (Besonderheit mancher Boote) ----------
  turret(run, dt);
  // ---------- Fahndung ----------
  run.heat += dt * 1.1;
  const lv = levelOf(run.heat);
  if (lv !== run.level) { run.level = lv; run.maxLevel = Math.max(run.maxLevel, lv); emit(run, { k: 'level', level: lv }); }
  run.score += dt * (4 + run.level * 4);
  // ---------- Verfolger nachrücken ----------
  const w = wanted(run.level);
  const active = run.police.filter((q) => !q.wreck).length;
  run.spawnCd -= dt;
  if (active < w.count && run.spawnCd <= 0) {
    const spot = waterSpot(world, run.rnd, p.x, p.z, 110, 170, 30, 2);
    if (spot) {
      const kind = w.kinds[Math.floor(run.rnd() * w.kinds.length)];
      const heading = Math.atan2(p.x - spot.x, p.z - spot.z);
      run.police.push(makePolice(kind, spot.x, spot.z, heading, run.nextId++));
      emit(run, { k: 'spawn' });
    }
    run.spawnCd = 2.5 - Math.min(1.5, run.level * 0.25);
  }
  // ---------- Verfolger bewegen ----------
  for (const q of run.police) {
    const qb = q.body;
    const qnear = env.near(qb.x, qb.z);
    const r = stepPolice(q, p, world, dt, qnear.fixed);
    if (r) for (const h of r.hits) if (h.speed > 4) { qb.hp -= (h.speed - 4) * 2.4; emit(run, { k: 'hit', x: h.x, z: h.z, power: Math.min(1, h.speed / 25), police: true }); }
    // Zerbrechliches auch für Verfolger
    if (!q.wreck) for (const b of qnear.breakables) if (!b.broken && Math.hypot(qb.x - b.x, qb.z - b.z) < b.r + qb.width / 2 + 1) { b.broken = true; emit(run, { k: 'break', b, vx: qb.vx, vz: qb.vz }); }
  }
  // Spieler gegen Verfolger, Verfolger untereinander
  for (const q of run.police) {
    if (q.wreck) continue;
    const c = collideBodies(p, q.body);
    if (c && c.speed > 1) {
      const ram = bowHit(p, c.nx, c.nz) ? p.ram : 1;
      q.body.hp -= c.speed * 1.7 * ram;
      const mine = c.speed * 0.7 * POLICE[q.kind].stats.mass * (ram > 1 ? 0.6 : 1);
      p.hp -= mine;
      emit(run, { k: 'crash', x: c.x, z: c.z, power: Math.min(1, c.speed / 18), ram: ram > 1 });
    }
  }
  for (let i = 0; i < run.police.length; i++) for (let j = i + 1; j < run.police.length; j++) {
    const a = run.police[i], b = run.police[j];
    if (a.wreck || b.wreck) continue;
    const c = collideBodies(a.body, b.body);
    if (c && c.speed > 4) { a.body.hp -= c.speed * 0.8; b.body.hp -= c.speed * 0.8; emit(run, { k: 'hit', x: c.x, z: c.z, power: Math.min(1, c.speed / 25), police: true }); }
  }
  // Wracks und Entfernte
  for (const q of run.police) {
    if (!q.wreck && q.body.hp <= 0) {
      q.wreck = 0.001;
      run.destroyed++;
      run.heat += 10;
      run.score += POLICE[q.kind].points;
      emit(run, { k: 'wreck', id: q.id, x: q.body.x, z: q.body.z, points: POLICE[q.kind].points });
    }
  }
  run.police = run.police.filter((q) => (q.wreck ? q.wreck < 6 : Math.hypot(q.body.x - p.x, q.body.z - p.z) < 330));
  // ---------- Sammelsachen ----------
  pickups(run, world, dt);
  // ---------- Ende ----------
  if (p.hp <= 0) { p.hp = 0; run.over = true; emit(run, { k: 'over' }); }
}

function pickups(run, world, dt) {
  const p = run.player;
  // Entfernte weg, neue nachlegen
  run.pickups = run.pickups.filter((k) => !k.taken && Math.hypot(k.x - p.x, k.z - p.z) < 260);
  const count = (kind) => run.pickups.filter((k) => k.kind === kind).length;
  const want = { coin: 26, turbo: 3, repair: 1 };
  for (const kind of ['coin', 'turbo', 'repair']) {
    for (let n = count(kind); n < want[kind]; n++) {
      const spot = waterSpot(world, run.rnd, p.x, p.z, kind === 'coin' ? 35 : 60, 190, 12, kind === 'repair' ? 2 : 1);
      if (!spot) break;
      run.pickups.push({ id: run.nextId++, kind, x: spot.x, z: spot.z, taken: false, a: run.rnd() * 6 });
    }
  }
  for (const k of run.pickups) {
    const d = Math.hypot(k.x - p.x, k.z - p.z);
    if (k.kind === 'coin' && d < 4) { k.taken = true; run.coins++; run.score += 10; emit(run, { k: 'coin', x: k.x, z: k.z }); }
    if (k.kind === 'turbo' && d < 5) { k.taken = true; run.boost = 3; emit(run, { k: 'turbo', x: k.x, z: k.z }); }
    if (k.kind === 'repair') {
      // Reparatur: 3 Sekunden im Ring (langsam) bleiben
      if (d < 7 && Math.hypot(p.vx, p.vz) < 6) {
        run.repair = { id: k.id, t: (run.repair?.id === k.id ? run.repair.t : 0) + dt };
        if (run.repair.t >= 3) { k.taken = true; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.5); run.repair = null; emit(run, { k: 'repaired', x: k.x, z: k.z }); }
      } else if (run.repair?.id === k.id) run.repair = null;
    }
  }
}

/** Bordgeschütz: zielt auf den nächsten Verfolger in Reichweite, feuert alle `every` Sekunden einen Feuerstoß. */
function turret(run, dt) {
  const sp = run.boat.special;
  if (sp?.id !== 'geschuetz') return;
  const p = run.player;
  const t = (run.turret ??= { aim: p.heading + Math.PI, cd: 1.5, left: 0, gap: 0, target: null });
  let best = null, bd = sp.range;
  for (const q of run.police) {
    if (q.wreck) continue;
    const d = Math.hypot(q.body.x - p.x, q.body.z - p.z);
    if (d < bd) { bd = d; best = q; }
  }
  // Drehen zum Ziel (sonst langsam nach hinten zurück)
  const want = best ? Math.atan2(best.body.x - p.x, best.body.z - p.z) : p.heading + Math.PI;
  let diff = want - t.aim; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
  t.aim += Math.max(-6 * dt, Math.min(6 * dt, diff));
  t.cd -= dt;
  if (t.left <= 0 && t.cd <= 0 && best && Math.abs(diff) < 0.3) { t.left = sp.shots; t.gap = 0; t.target = best; t.cd = sp.every; }
  if (t.left > 0) {
    t.gap -= dt;
    if (t.gap <= 0) {
      t.left--; t.gap = sp.gap;
      const q = t.target;
      if (!q || q.wreck) { t.left = 0; return; }
      const hit = run.rnd() < sp.hit;
      const miss = hit ? 0 : 3 + run.rnd() * 4, ma = run.rnd() * Math.PI * 2;
      const tx = q.body.x + Math.sin(ma) * miss, tz = q.body.z + Math.cos(ma) * miss;
      if (hit) q.body.hp -= sp.dmg;
      emit(run, { k: 'shot', aim: t.aim, tx, tz, hit, last: t.left === 0 });
    }
  }
}
