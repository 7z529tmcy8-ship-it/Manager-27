// Welt 12 Porto Vesta (Neapel-Stil): Daten, Vulkan, Farm und Hof bleiben flach und trocken
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/sim/data.js';
import * as E from '../src/sim/economy.js';
import * as M from '../src/world/map.js';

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
