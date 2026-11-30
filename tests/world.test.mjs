// Tests der Wasserwelt (ohne Zusatzpakete): node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../src/world/gen.js';
import { BIOMES, MAPS } from '../src/world/biomes.js';
import { TILES, T, CHUNK, isWater } from '../src/world/tiles.js';

test('Gleicher Seed = gleiche Welt (deterministisch)', () => {
  const a = createWorld(123), b = createWorld(123), c = createWorld(124);
  let same = 0, diff = 0;
  for (let i = 0; i < 400; i++) {
    const x = (i * 37) % 300 - 150, z = (i * 91) % 300 - 150;
    assert.deepEqual(a.tile(x, z), b.tile(x, z));
    if (a.tile(x, z).t !== c.tile(x, z).t) diff++; else same++;
  }
  assert.ok(diff > 20, 'anderer Seed sollte eine andere Welt ergeben');
});

test('Jeder Kacheltyp hat Physik-Werte', () => {
  for (const t of TILES) {
    for (const k of ['solid', 'water', 'maxSpeed', 'grip', 'brake', 'damage', 'push']) assert.ok(k in t, `${t.name}: ${k}`);
    assert.equal(t.solid, !t.water, `${t.name}: Wasser ist befahrbar, Land fest`);
  }
});

test('Kachel-Abfrage ist über Chunk-Grenzen hinweg gleich (Voll- und Schnellabfrage)', () => {
  const w = createWorld(7);
  for (let i = 0; i < 300; i++) {
    const x = (i * 53) % 200 - 100, z = (i * 29) % 200 - 100;
    // Schnellabfrage zuerst (ohne Deko), dann volle Abfrage
    const fast = createWorld(7).tileType(x, z);
    assert.equal(fast, w.tile(x, z).t, `Kachel ${x},${z}`);
  }
});

test('Gemischte Karte enthält alle Landschaften und die wichtigsten Kacheltypen', () => {
  const w = createWorld(7);
  const biomes = new Set(), types = new Set();
  for (let z = -380; z < 380; z += 3) for (let x = -380; x < 380; x += 3) { const t = w.tile(x, z); biomes.add(t.dom); types.add(t.t); }
  assert.equal(biomes.size, BIOMES.filter((b) => b.mix !== false).length);
  for (const t of [T.TIEF, T.WASSER, T.FLACH, T.SANDBANK, T.RIFF, T.STROM, T.SCHILF, T.STRAND, T.UFER, T.FELS, T.KAI, T.MATSCH]) assert.ok(types.has(t), `fehlt: ${TILES[t].name}`);
});

test('Jede Karte hat einen Startpunkt im offenen Wasser', () => {
  for (const m of MAPS) {
    const w = createWorld(7, m.id);
    const p = w.findSpawn();
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) assert.ok(isWater(w.tile(Math.floor(p.x) + dx, Math.floor(p.z) + dz).t), `${m.id}: Wasser um den Start`);
  }
});

test('Vom Start aus ist viel Wasser zusammenhängend befahrbar (kein eingesperrter Teich)', () => {
  for (const m of MAPS) {
    const w = createWorld(7, m.id);
    const p = w.findSpawn();
    const sx = Math.floor(p.x), sz = Math.floor(p.z), R = 120;
    const seen = new Set([`${sx},${sz}`]), q = [[sx, sz]];
    while (q.length && seen.size < 6000) {
      const [x, z] = q.pop();
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz, k = `${nx},${nz}`;
        if (seen.has(k) || Math.abs(nx - sx) > R || Math.abs(nz - sz) > R) continue;
        if (!isWater(w.tileType(nx, nz))) continue;
        seen.add(k); q.push([nx, nz]);
      }
    }
    assert.ok(seen.size >= 2500, `${m.id}: nur ${seen.size} Wasser-Kacheln erreichbar`);
  }
});

test('Einzel-Karten bestehen nur aus ihrer Landschaft', () => {
  for (const m of MAPS.filter((x) => x.only)) {
    const w = createWorld(7, m.id);
    const idx = BIOMES.findIndex((b) => b.id === m.only);
    for (let i = 0; i < 50; i++) assert.equal(w.tile(i * 13 - 300, i * 7 - 150).dom, idx);
  }
});

test('Hafen hat Kaimauern und Stege, Meer hat Leuchttürme, Fluss hat Strömung mit Richtung', () => {
  const hafen = createWorld(7, 'hafen'), meer = createWorld(7, 'meer'), fluss = createWorld(7, 'fluss');
  let kai = 0, steg = 0, light = 0, flow = 0;
  for (let cz = -6; cz < 6; cz++) for (let cx = -6; cx < 6; cx++) {
    const h = hafen.chunk(cx, cz);
    for (const t of h.type) { if (t === T.KAI) kai++; if (t === T.STEG) steg++; }
    light += meer.chunk(cx, cz).deco.filter((d) => d.kind === 'lighthouse').length;
    const f = fluss.chunk(cx, cz);
    for (let k = 0; k < CHUNK * CHUNK; k++) if (f.type[k] === T.STROM) { flow++; assert.ok(Math.abs(Math.hypot(f.flow[k * 2], f.flow[k * 2 + 1]) - 1) < 0.01); }
  }
  assert.ok(kai > 1000 && steg > 5, `Kai ${kai}, Stege ${steg}`);
  assert.ok(light >= 3, `Leuchttürme ${light}`);
  assert.ok(flow > 20, `Stromschnellen ${flow}`);
});

test('Chunk-Berechnung ist schnell genug (unter 3 ms im Schnitt)', () => {
  const w = createWorld(99);
  const t0 = performance.now();
  for (let i = 0; i < 40; i++) w.chunk(i % 8 - 4, Math.floor(i / 8) - 3);
  const ms = (performance.now() - t0) / 40;
  assert.ok(ms < 3, `${ms.toFixed(2)} ms pro Chunk`);
});

test('Dschungelstrom: breite Flüsse ohne Hindernisse im Wasser', () => {
  const w = createWorld(7, 'kongo');
  let water = 0, bad = 0, wide = 0;
  for (let z = -200; z < 200; z += 2) for (let x = -200; x < 200; x += 2) {
    const t = w.tile(x, z).t;
    if (isWater(t)) { water++; if (t !== T.WASSER && t !== T.TIEF) bad++; }
  }
  for (let cz = -4; cz < 4; cz++) for (let cx = -4; cx < 4; cx++) assert.ok(!w.chunk(cx, cz).deco.some((d) => d.breakable || d.kind === 'rock'), 'keine Hindernisse');
  // Breite: vom Start aus in mind. einer Achse 8+ Kacheln (32 m) Wasser
  const p = w.findSpawn(); const sx = Math.floor(p.x), sz = Math.floor(p.z);
  for (const [dx, dz] of [[1, 0], [0, 1]]) { let n = 0; for (let k = -15; k <= 15; k++) if (isWater(w.tileType(sx + dx * k, sz + dz * k))) n++; wide = Math.max(wide, n); }
  assert.equal(bad, 0); assert.ok(water > 6000, `Wasser ${water}`); assert.ok(wide >= 8, `Breite ${wide}`);
});
