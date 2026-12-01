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
    pickups: [], events: [], over: false, boost: 0, repair: null, toastAt: {}, spawnCd: 1, rnd: mulberry32(seed), distance: 0,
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
  const shallowOk = (p.stats.draft === 'flach' && (tt === T.RIFF || tt === T.SANDBANK)) || (p.stats.draft === 'luft' && tt !== T.STROM);
  if (TOASTS[tt] && !shallowOk && Math.abs(speedOf(p)) > 4 && (run.toastAt[tt] ?? -99) < run.t - 6) { run.toastAt[tt] = run.t; emit(run, { k: 'toast', text: TOASTS[tt] }); }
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
  nitro(run, dt);
  // ---------- Fahndung ----------
  run.heat += dt * 1.3;
  const lv = levelOf(run.heat);
  if (lv !== run.level) { run.level = lv; run.maxLevel = Math.max(run.maxLevel, lv); emit(run, { k: 'level', level: lv }); }
  run.score += dt * (4 + run.level * 4);
  // ---------- Verfolger nachrücken ----------
  const w = wanted(run.level);
  const active = run.police.filter((q) => !q.wreck).length;
  run.spawnCd -= dt;
  if (active < w.count && run.spawnCd <= 0) {
    const spot = waterSpot(world, run.rnd, p.x, p.z, 80, 140, 30, 2);
    if (spot) {
      const kind = w.kinds[Math.floor(run.rnd() * w.kinds.length)];
      const heading = Math.atan2(p.x - spot.x, p.z - spot.z);
      run.police.push(makePolice(kind, spot.x, spot.z, heading, run.nextId++));
      emit(run, { k: 'spawn' });
    }
    run.spawnCd = 1.6 - Math.min(1, run.level * 0.18);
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
  run.pickups = run.pickups.filter((k) => !k.taken && Math.hypot(k.x - p.x, k.z - p.z) < 200);
  const count = (kind) => run.pickups.filter((k) => k.kind === kind).length;
  const want = { coin: 70, turbo: 4, repair: 1 };
  for (const kind of ['coin', 'turbo', 'repair']) {
    let guard = 0;
    for (let n = count(kind); n < want[kind] && guard < 30; guard++) {
      const spot = waterSpot(world, run.rnd, p.x, p.z, kind === 'coin' ? 25 : 60, kind === 'coin' ? 160 : 190, 12, kind === 'repair' ? 2 : 1);
      if (!spot) break;
      if (kind === 'coin' && run.rnd() < 0.6) {
        // Meist vor dem Boot in Fahrtrichtung (±50°, 30–110 m), damit man beim Fahren hineinfährt
        const fa = p.heading + (run.rnd() - 0.5) * 1.75, fr = 30 + run.rnd() * 80;
        const fx = p.x + Math.sin(fa) * fr, fz = p.z + Math.cos(fa) * fr;
        if (isWater(world.tileType(Math.floor(fx / TILE), Math.floor(fz / TILE)))) { spot.x = fx; spot.z = fz; }
      }
      if (kind === 'coin') {
        // Münz-Reihe: bis zu 6 Münzen hintereinander auf dem Wasser (zum Einsammeln im Vorbeifahren)
        const a = run.rnd() * Math.PI * 2, len = 3 + Math.floor(run.rnd() * 4);
        for (let i = 0; i < len && n < want.coin; i++) {
          const x = spot.x + Math.sin(a) * i * 6, z = spot.z + Math.cos(a) * i * 6;
          if (!isWater(world.tileType(Math.floor(x / TILE), Math.floor(z / TILE)))) break;
          run.pickups.push({ id: run.nextId++, kind, x, z, taken: false, a: run.rnd() * 6 }); n++;
        }
      } else { run.pickups.push({ id: run.nextId++, kind, x: spot.x, z: spot.z, taken: false, a: run.rnd() * 6 }); n++; }
    }
  }
  for (const k of run.pickups) {
    const d = Math.hypot(k.x - p.x, k.z - p.z);
    if (k.kind === 'coin' && d < 5) { k.taken = true; run.coins++; run.score += 10; emit(run, { k: 'coin', x: k.x, z: k.z }); }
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

/** Geschütz-Halterungen eines Boots (ein oder mehrere drehbare Geschütze) */
export const mountsOf = (boat) => boat.turrets ?? (boat.turret ? [boat.turret] : []);

/** Bordgeschütze: jedes zielt auf den nächsten Verfolger in Reichweite und feuert alle `every` Sekunden einen Feuerstoß. */
function turret(run, dt) {
  const sp = run.boat.special;
  if (sp?.id !== 'geschuetz') return;
  const p = run.player, mounts = mountsOf(run.boat);
  run.turrets ??= mounts.map((m, i) => ({ aim: p.heading + (m.at[2] >= 0 ? 0 : Math.PI), cd: 1.2 + i * (sp.every / 2), left: 0, gap: 0, target: null }));
  run.turret = run.turrets[0];
  const sh = Math.sin(p.heading), ch = Math.cos(p.heading);
  mounts.forEach((m, i) => {
    const t = run.turrets[i];
    const mx = p.x + sh * m.at[2] * 0.25, mz = p.z + ch * m.at[2] * 0.25;
    let best = null, bd = sp.range;
    for (const q of run.police) {
      if (q.wreck) continue;
      const d = Math.hypot(q.body.x - mx, q.body.z - mz);
      if (d < bd) { bd = d; best = q; }
    }
    // Drehen zum Ziel (sonst langsam in Ruhestellung: vorderes nach vorn, hinteres nach hinten)
    const want = best ? Math.atan2(best.body.x - mx, best.body.z - mz) : p.heading + (m.at[2] >= 0 ? 0 : Math.PI);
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
        emit(run, { k: 'shot', mount: i, aim: t.aim, tx, tz, hit, last: t.left === 0 });
      }
    }
  });
}

/** Auto-Nitro: zündet von selbst, wenn ein Verfolger sehr nah ist (Flucht-Schub) */
function nitro(run, dt) {
  const sp = run.boat.special;
  if (sp?.id !== 'nitro') return;
  run.nitroCd = Math.max(0, (run.nitroCd ?? 2) - dt);
  if (run.nitroCd > 0) return;
  const p = run.player;
  for (const q of run.police) {
    if (q.wreck) continue;
    if (Math.hypot(q.body.x - p.x, q.body.z - p.z) < sp.near + p.length / 2) {
      run.boost = Math.max(run.boost, sp.dur); run.nitroCd = sp.every;
      emit(run, { k: 'nitro' });
      return;
    }
  }
}
