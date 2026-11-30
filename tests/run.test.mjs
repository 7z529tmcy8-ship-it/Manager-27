// Tests der Fahr-Physik und der Verfolgung (ohne Anzeige)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../src/world/gen.js';
import { TILE, isWater } from '../src/world/tiles.js';
import { BOATS } from '../src/boats/boats.js';
import { newRun, stepRun } from '../src/game/run.js';
import { makeBody, stepBody, speedOf } from '../src/game/physics.js';
import { levelOf } from '../src/game/police.js';

const env = { near: () => ({ fixed: [], breakables: [] }) };
const start = (w) => { const s = w.findSpawn(0, 0, -1, true); return { x: s.x * TILE, z: s.z * TILE, heading: 0 }; };

test('Boot fährt von selbst los und erreicht Tempo; Lenken dreht in die richtige Richtung', () => {
  const w = createWorld(7, 'meer'), s = start(w);
  const b = makeBody(BOATS[0].stats, s.x, s.z, 0);
  for (let i = 0; i < 60; i++) stepBody(b, { steer: 0, throttle: 1 }, w, 1 / 60);
  assert.ok(speedOf(b) > 6, `Tempo nach 1 s: ${speedOf(b).toFixed(1)}`);
  const h0 = b.heading;
  for (let i = 0; i < 30; i++) stepBody(b, { steer: 1, throttle: 1 }, w, 1 / 60);
  assert.ok(b.heading > h0 + 0.2, 'steer +1 dreht nach links (Kurs wächst)');
});

test('Bremsen stoppt und fährt dann rückwärts', () => {
  const w = createWorld(7, 'meer'), s = start(w);
  const b = makeBody(BOATS[0].stats, s.x, s.z, 0);
  for (let i = 0; i < 120; i++) stepBody(b, { steer: 0, throttle: 1 }, w, 1 / 60);
  for (let i = 0; i < 300; i++) stepBody(b, { steer: 0, brake: true }, w, 1 / 60);
  assert.ok(speedOf(b) < -1, `rückwärts: ${speedOf(b).toFixed(1)}`);
});

test('Land ist eine Wand: Boot bleibt auf dem Wasser', () => {
  const w = createWorld(7, 'fluss'), s = start(w);
  const b = makeBody(BOATS[0].stats, s.x, s.z, 0.3, { length: 19, width: 4.8 });
  for (let i = 0; i < 60 * 25; i++) stepBody(b, { steer: 0.25, throttle: 1 }, w, 1 / 60);
  assert.ok(isWater(w.tileType(Math.floor(b.x / TILE), Math.floor(b.z / TILE))), 'Mitte des Boots ist auf Wasser');
  assert.ok(Number.isFinite(b.x) && Number.isFinite(b.z));
});

test('Runde: Verfolger kommen, Fahndung steigt, Treffer kosten Leben, Ende kommt', () => {
  const w = createWorld(3, 'gemischt'), s = start(w);
  const run = newRun(w, BOATS[0], s, 5);
  let maxPolice = 0, closest = 1e9;
  for (let i = 0; i < 60 * 120 && !run.over; i++) {
    // Einfacher Fahrer: kreist, damit die Verfolger aufholen
    stepRun(run, { steer: Math.sin(i / 200) * 0.6, brake: false }, w, 1 / 60, env);
    maxPolice = Math.max(maxPolice, run.police.filter((q) => !q.wreck).length);
    for (const q of run.police) closest = Math.min(closest, Math.hypot(q.body.x - run.player.x, q.body.z - run.player.z));
    run.events.length = 0;
  }
  assert.ok(maxPolice >= 2, `Verfolger gleichzeitig: ${maxPolice}`);
  assert.ok(closest < 15, `nächster Verfolger kam auf ${closest.toFixed(0)} m heran`);
  assert.ok(levelOf(run.heat) >= 3, `Stufe ${levelOf(run.heat)}`);
  assert.ok(run.player.hp < run.player.maxHp, 'Spieler hat Schaden genommen');
  assert.ok(run.pickups.some((k) => k.kind === 'coin'), 'Münzen liegen auf dem Wasser');
});
