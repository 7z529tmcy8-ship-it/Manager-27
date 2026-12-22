import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/sim/data.js';
import * as E from '../src/sim/economy.js';
import * as M from '../src/world/map.js';
import { STREETS, BLOCKS, CONCERT, RIVER } from '../src/world/paris.js';

M.setTheme('paris');

test('Saint-Valéry: Bonuswelt nach Terra Grande, eigene Ortsnamen, Dachkonzert statt Residenz', () => {
  const W = D.WORLDS[D.PARIS_WORLD];
  assert.equal(W.theme, 'paris'); assert.equal(W.cap, 35); assert.ok(W.cost > D.WORLDS[D.TERRA_WORLD].cost);
  assert.equal(D.LOCAL.paris.village, 'Saint-Valéry');
  const s = E.newGame(); s.world = D.PARIS_WORLD; s.map = 'paris'; s.cash = 1e12;
  assert.equal(E.buyResidenz(s).ok, false, 'keine Residenz');
  assert.equal(E.buildClub(s).ok, true, 'Dachkonzert Stufe 1');
  assert.equal(D.CONCERT_LEVELS.length, D.CLUB_LEVELS.length);
});

test('Saint-Valéry: Felder liegen auf Hausdächern (2–4 Geschosse) und nie auf Straßen oder im Fluss', () => {
  for (const r of D.ALL_RECTS) {
    assert.ok(r.y - r.ground >= 6.5 && r.y - r.ground <= 13.5, `Dachhöhe ${r.key}`);
    for (const [x, z] of [[r.x - r.w / 2, r.z - r.d / 2], [r.x + r.w / 2, r.z + r.d / 2], [r.x, r.z]]) {
      assert.equal(STREETS.find((s) => x > s[0] && x < s[2] && z > s[1] && z < s[3]), undefined, `Feld ${r.key} auf Straße`);
      assert.equal(M.waterAt(x, z), null, `Feld ${r.key} im Wasser`);
    }
  }
  assert.ok(D.ALL_RECTS.filter((r) => r.parcel === 'hof').every((r) => r.x > BLOCKS.hof[0] && r.x < BLOCKS.hof[2] && r.z > BLOCKS.hof[1] && r.z < BLOCKS.hof[3]));
});

test('Saint-Valéry: Fluss mit Quais, Dachkonzert am Boulevard, flache Stadt', () => {
  assert.equal(M.waterAt(0, (RIVER.z0 + RIVER.z1) / 2), 'fluss');
  assert.equal(M.heightAt(-90, 38), 2);
  assert.equal(D.CLUB.x, CONCERT.x);
  assert.ok(!STREETS.some((s) => CONCERT.x0 < s[2] && CONCERT.x1 > s[0] && CONCERT.z0 < s[3] && CONCERT.z1 > s[1]), 'Konzerthaus nicht auf einer Straße');
});
