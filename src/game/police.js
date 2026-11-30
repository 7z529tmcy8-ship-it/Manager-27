// Verfolger auf dem Wasser: steuern mit Vorausschau aufs Ziel, weichen mit Fühlern Land aus,
// werden durch Aufprall beschädigt und zum Wrack (sinkt). Fahndungsstufe 1–6 bestimmt Anzahl und Art.

import { makeBody, stepBody, speedOf } from './physics.js';
import { TILE, isWater } from '../world/tiles.js';

export const POLICE = {
  streife: { name: 'Streifenboot', stats: { maxSpeed: 24, accel: 7, steer: 1.7, grip: 0.8, mass: 0.9, hp: 60 }, length: 9, width: 3.2, points: 150 },
  schnell: { name: 'Schnellboot', stats: { maxSpeed: 31, accel: 10, steer: 2.0, grip: 0.85, mass: 0.8, hp: 50 }, length: 8, width: 2.8, points: 250 },
  kreuzer: { name: 'Küstenwache', stats: { maxSpeed: 27, accel: 7.5, steer: 1.5, grip: 0.85, mass: 1.6, hp: 140 }, length: 13, width: 4.2, points: 450 },
};

/** Fahndungsstufe aus „Hitze“ (steigt mit Zeit und zerstörten Verfolgern) */
export const LEVEL_HEAT = [0, 20, 55, 105, 170, 250];
export const levelOf = (heat) => { let l = 1; for (let i = 0; i < LEVEL_HEAT.length; i++) if (heat >= LEVEL_HEAT[i]) l = i + 1; return l; };
export const levelProgress = (heat) => {
  const l = levelOf(heat);
  if (l >= 6) return 1;
  return (heat - LEVEL_HEAT[l - 1]) / (LEVEL_HEAT[l] - LEVEL_HEAT[l - 1]);
};
/** Wie viele Verfolger gleichzeitig und welche Arten je Stufe */
export function wanted(level) {
  const count = [2, 3, 5, 6, 8, 10][level - 1];
  const kinds = level <= 2 ? ['streife'] : level <= 4 ? ['streife', 'schnell'] : ['streife', 'schnell', 'kreuzer'];
  return { count, kinds };
}

export function makePolice(kind, x, z, heading, id) {
  const def = POLICE[kind];
  const b = makeBody(def.stats, x, z, heading, { length: def.length, width: def.width });
  return { id, kind, body: b, wreck: 0, steerMem: 0, stuck: 0, siren: Math.random() * 6 };
}

/** Freie Strecke in Richtung `ang` (Meter, bis max) – Fühler gegen Land */
function free(world, x, z, ang, max) {
  const sx = Math.sin(ang), sz = Math.cos(ang);
  for (let d = 4; d <= max; d += 4) if (!isWater(world.tileType(Math.floor((x + sx * d) / TILE), Math.floor((z + sz * d) / TILE)))) return d;
  return max;
}
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

/** Ein Schritt für einen Verfolger: Ziel = vorhergesagte Position des Spielers */
export function stepPolice(p, player, world, dt, obstacles) {
  const b = p.body;
  if (p.wreck) { p.wreck += dt; b.vx *= 1 - dt * 1.5; b.vz *= 1 - dt * 1.5; b.x += b.vx * dt; b.z += b.vz * dt; return null; }
  const d = Math.hypot(player.x - b.x, player.z - b.z);
  const look = Math.min(1.6, d / 30);
  const tx = player.x + player.vx * look, tz = player.z + player.vz * look;
  let want = Math.atan2(tx - b.x, tz - b.z);
  // Fühler: geradeaus blockiert → freieste Richtung wählen (bevorzugt nah am Wunsch)
  const ahead = Math.max(14, Math.abs(speedOf(b)) * 1.1);
  if (free(world, b.x, b.z, b.heading, ahead) < ahead || free(world, b.x, b.z, want, Math.min(d, ahead)) < Math.min(d, ahead)) {
    let best = want, score = -1e9;
    for (const off of [-1.2, -0.8, -0.45, -0.2, 0.2, 0.45, 0.8, 1.2]) {
      const a = b.heading + off, f = free(world, b.x, b.z, a, ahead * 1.4);
      const s = f * 2 - Math.abs(wrap(a - want)) * 10 + (Math.sign(off) === Math.sign(p.steerMem) ? 4 : 0);
      if (s > score) { score = s; best = a; }
    }
    want = best;
  }
  const diff = wrap(want - b.heading);
  const steer = Math.max(-1, Math.min(1, diff * 2.2));
  p.steerMem = steer;
  // Festgefahren? kurz rückwärts
  if (Math.hypot(b.vx, b.vz) < 1.5) p.stuck += dt; else p.stuck = Math.max(0, p.stuck - dt);
  const reverse = p.stuck > 1.2 && p.stuck < 2.4;
  if (p.stuck >= 2.4) p.stuck = 0;
  const slow = Math.abs(diff) > 1.6 && d < 40;
  return stepBody(b, { steer: reverse ? -steer : steer, throttle: slow ? 0.6 : 1, brake: reverse }, world, dt, obstacles);
}
