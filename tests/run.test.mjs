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

test('Bordgeschütz (Grauhai): zielt auf nahe Verfolger, feuert Feuerstöße und beschädigt sie', async () => {
  const { makePolice } = await import('../src/game/police.js');
  const w = createWorld(7, 'meer'), s = start(w);
  const boat = BOATS.find((b) => b.id === 'grauhai');
  const run = newRun(w, boat, s, 3);
  run.spawnCd = 1e9; // keine weiteren Verfolger
  const q = makePolice('streife', s.x + 30, s.z + 10, 0, 99);
  run.police.push(q);
  let shots = 0;
  for (let i = 0; i < 60 * 8; i++) {
    q.body.x = run.player.x + 30; q.body.z = run.player.z + 10; q.body.vx = q.body.vz = 0;
    stepRun(run, { steer: 0, brake: true }, w, 1 / 60, env);
    shots += run.events.filter((e) => e.k === 'shot').length; run.events.length = 0;
  }
  assert.ok(shots >= 10 && shots <= 15, `Schüsse in 8 s: ${shots} (erwartet 2–3 Feuerstöße à 5)`);
  assert.ok(q.body.hp < 60 || q.wreck, `Verfolger beschädigt: ${q.body.hp.toFixed(0)}`);
  // Außer Reichweite: kein Feuer
  const run2 = newRun(w, boat, s, 3); run2.spawnCd = 1e9;
  const far = makePolice('streife', s.x + 90, s.z, 0, 98); run2.police.push(far);
  let shots2 = 0;
  for (let i = 0; i < 60 * 4; i++) { far.body.x = run2.player.x + 90; far.body.z = run2.player.z; stepRun(run2, { steer: 0, brake: true }, w, 1 / 60, env); shots2 += run2.events.filter((e) => e.k === 'shot').length; run2.events.length = 0; }
  assert.equal(shots2, 0);
});

test('Auto-Nitro (Eisfalke): zündet bei nahem Verfolger, dann 12 s Pause', async () => {
  const { makePolice } = await import('../src/game/police.js');
  const w = createWorld(7, 'meer'), s = start(w);
  const run = newRun(w, BOATS.find((b) => b.id === 'eisfalke'), s, 4);
  run.spawnCd = 1e9;
  const q = makePolice('streife', s.x, s.z - 25, 0, 97); run.police.push(q);
  let n = 0;
  for (let i = 0; i < 60 * 14; i++) {
    q.body.x = run.player.x + 8; q.body.z = run.player.z - 20; q.body.vx = q.body.vz = 0;
    stepRun(run, { steer: 0, brake: false }, w, 1 / 60, env);
    n += run.events.filter((e) => e.k === 'nitro').length; run.events.length = 0;
  }
  assert.equal(n, 1, `Nitro-Zündungen in 14 s: ${n}`);
});

test('Tiefgang: flache Boote werden auf Riff/Sandbank nicht langsamer, tiefe schon', async () => {
  const { TILES: TT, T: TY } = await import('../src/world/tiles.js');
  const w = createWorld(7, 'meer');
  // Welt, die überall Riff meldet
  const reef = { ...w, tile: (x, z) => ({ ...w.tile(x, z), t: TY.RIFF, flow: null }), tileType: () => TY.RIFF };
  const run = (id) => { const b = makeBody(BOATS.find((x) => x.id === id).stats, 0, 0, 0); for (let i = 0; i < 240; i++) stepBody(b, { steer: 0, throttle: 1 }, reef, 1 / 60); return b; };
  const flat = run('wasserwespe'), deep = run('nachtwal');
  assert.ok(speedOf(flat) > 18, `Jetski auf Riff: ${speedOf(flat).toFixed(1)}`);
  assert.equal(flat.hp, flat.maxHp, 'kein Riff-Schaden für flache Boote');
  assert.ok(speedOf(deep) < 12 && deep.hp < deep.maxHp, `Yacht auf Riff: ${speedOf(deep).toFixed(1)}, Leben ${deep.hp.toFixed(0)}`);
});

test('Luftkissen (Orkanpolster): gleitet über Strand und Matsch, normales Boot prallt ab', async () => {
  const { T: TY } = await import('../src/world/tiles.js');
  const w = createWorld(7, 'meer');
  const beach = { ...w, tile: (x, z) => ({ ...w.tile(x, z), t: z > 3 ? TY.STRAND : TY.WASSER, h: 0.3, flow: null }), tileType: (x, z) => (z > 3 ? TY.STRAND : TY.WASSER) };
  const go = (id) => { const bt = BOATS.find((b) => b.id === id); const b = makeBody(bt.stats, 2, 0, 0, { length: bt.length, width: bt.width }); for (let i = 0; i < 300; i++) stepBody(b, { steer: 0, throttle: 1 }, beach, 1 / 60); return b; };
  const hover = go('orkanpolster'), boat = go('wasserwespe');
  assert.ok(hover.z > 40, `Luftkissen kam bis z=${hover.z.toFixed(0)} m (über den Strand)`);
  assert.ok(boat.z < 16, `Jetski bleibt am Ufer: z=${boat.z.toFixed(0)} m`);
});

test('Silberleviathan: zwei Geschütze feuern unabhängig', async () => {
  const { makePolice } = await import('../src/game/police.js');
  const w = createWorld(7, 'meer'), s = start(w);
  const run = newRun(w, BOATS.find((b) => b.id === 'silberleviathan'), s, 3);
  run.spawnCd = 1e9;
  const q1 = makePolice('kreuzer', 0, 0, 0, 91), q2 = makePolice('kreuzer', 0, 0, 0, 92);
  q1.body.hp = q2.body.hp = 1e6; run.police.push(q1, q2);
  const mounts = new Set();
  for (let i = 0; i < 60 * 6; i++) {
    const p = run.player; q1.body.x = p.x + 40; q1.body.z = p.z + 50; q2.body.x = p.x - 40; q2.body.z = p.z - 50;
    stepRun(run, { steer: 0, brake: true }, w, 1 / 60, env);
    for (const e of run.events) if (e.k === 'shot') mounts.add(e.mount);
    run.events.length = 0;
  }
  assert.deepEqual([...mounts].sort(), [0, 1]);
});
