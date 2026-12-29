// Welt 12 Porto Vesta (Neapel-Stil): Daten, Vulkan, Farm und Hof bleiben flach und trocken
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/sim/data.js';
import * as E from '../src/sim/economy.js';
import * as M from '../src/world/map.js';
import * as NPm from '../src/world/napoli.js';

test('Porto Vesta: letzte Welt, eigene Ortsnamen, Clan Vitale als Gegner', () => {
  const W = D.WORLDS[D.NAPOLI_WORLD];
  assert.equal(W.theme, 'napoli'); assert.equal(D.WORLDS.length, D.NAPOLI_WORLD + 1);
  assert.ok(W.cost > D.WORLDS[D.PARIS_WORLD].cost);
  assert.equal(D.LOCAL.napoli.village, 'Porto Vesta');
  assert.equal(D.rivalOf({ world: D.NAPOLI_WORLD }).family, 'der Clan Vitale');
  const s = E.newGame(3); s.world = D.NAPOLI_WORLD; s.map = 'napoli';
  assert.equal(D.localOf(s).bank, 'Banca del Golfo');
});

test('Porto Vesta: Vulkan im Nordosten mit Krater, Hof und Felder unberührt', () => {
  M.setTheme('napoli');
  const top = M.heightAt(M.VESTA.x + M.VESTA.crater + 4, M.VESTA.z), crater = M.heightAt(M.VESTA.x, M.VESTA.z);
  assert.ok(top > 35, `Kraterrand ${top}`); assert.ok(crater < top - 4, 'Krater liegt tiefer als der Rand');
  M.setTheme('gruen'); const before = D.ALL_RECTS.map((r) => M.heightAt(r.x, r.z));
  M.setTheme('napoli'); const after = D.ALL_RECTS.map((r) => M.heightAt(r.x, r.z));
  after.forEach((h, i) => assert.ok(Math.abs(h - before[i]) <= 1.5, `Feld ${D.ALL_RECTS[i].key}: ${before[i]} → ${h}`));
  assert.ok(M.groundColor(M.VESTA.x + 30, M.VESTA.z, M.heightAt(M.VESTA.x + 30, M.VESTA.z)) !== M.groundColor(-90, -10, 3), 'Vulkanhang hat Aschefarben');
  M.setTheme('gruen');
});

test('Porto Vesta: Schmuggel-Terminal mit 8 Stufen, kaufbar nur hier, Frachter legt ab', () => {
  const s = E.newGame(3); s.world = D.NAPOLI_WORLD; s.map = 'napoli';
  const LV = D.portLevels(s);
  assert.equal(LV, D.VESTA_PORT_LEVELS); assert.equal(LV.length, 8); assert.equal(D.portName(s), 'Schmuggel-Terminal');
  for (let i = 1; i < LV.length; i++) { assert.ok(LV[i].cost > LV[i - 1].cost); assert.ok(LV[i].cap > LV[i - 1].cap); assert.ok(LV[i].price > LV[i - 1].price); }
  s.cash = 1e12; assert.ok(E.buildPort(s).ok); assert.equal(s.port.level, 1);
  s.inventory = 100000; const est = E.portEstimate(s);
  assert.ok(est.kg > 0 && est.kg <= LV[0].cap && est.value > 0);
  const p = E.newGame(3); p.world = D.PARIS_WORLD; p.cash = 1e12; assert.equal(E.buildPort(p).ok, false, 'in Saint-Valéry gibt es kein Terminal');
});

test('Porto Vesta: Stadt und Vorstadt sind flach genug für Häuser, Vulkankegel bleibt frei', () => {
  M.setTheme('napoli');
  // Vorstadt-Absätze: Höhe ist ein Vielfaches von 3 m
  let n = 0, ok = 0;
  for (let x = 170; x < 268; x += 7) for (let z = -150; z < -60; z += 7) { if (NPm.vorMask(x, z) < 1 || NPm.cityMask(x, z, M.riverX(z) + 10) > 0) continue; n++; const h = M.heightAt(x, z); if (Math.abs(h / 3 - Math.round(h / 3)) < 0.05) ok++; }
  assert.ok(n > 20 && ok / n > 0.9, `${ok}/${n} gestuft`);
  assert.equal(NPm.vorMask(M.VESTA.x, M.VESTA.z + 40), 0, 'oberer Kegel bleibt Asche');
  M.setTheme('gruen');
});
