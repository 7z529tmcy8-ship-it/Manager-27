import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CRATES, REFUND, buyCrate, rollCrate } from '../src/game/crates.js';
import { mulberry32 } from '../src/rng.js';

const B = [
  { id: 'a', rarity: 'gewoehnlich' }, { id: 'b', rarity: 'selten' }, { id: 'c', rarity: 'episch' }, { id: 'd', rarity: 'legendaer' },
];
test('Chancen je Kiste summieren sich auf 100', () => {
  for (const c of Object.values(CRATES)) assert.equal(Object.values(c.odds).reduce((a, b) => a + b, 0), 100);
});
test('Holzkiste gibt meist Gewöhnlich, Legendäre Kiste nie Gewöhnlich', () => {
  const r = mulberry32(1), cnt = {};
  for (let i = 0; i < 2000; i++) { const x = rollCrate('holz', B, [], r); cnt[x.rarity] = (cnt[x.rarity] ?? 0) + 1; }
  assert.ok(cnt.gewoehnlich > 1200 && cnt.gewoehnlich < 1600, JSON.stringify(cnt));
  for (let i = 0; i < 500; i++) assert.notEqual(rollCrate('legendaer', B, [], r).rarity, 'gewoehnlich');
});
test('Fehlende Seltenheit → nächstliegendes vorhandenes Boot (nur ein Boot im Spiel)', () => {
  const only = [{ id: 'nachtwal', rarity: 'episch' }];
  for (const k of Object.keys(CRATES)) assert.equal(rollCrate(k, only, [], Math.random).boat.id, 'nachtwal');
});
test('Kaufen: Münzen weg, neues Boot in die Garage; doppelt = Münzen zurück; zu wenig Münzen = nichts', () => {
  const only = [{ id: 'nachtwal', rarity: 'episch' }];
  const save = { coins: 1000, owned: [] };
  const r1 = buyCrate(save, 'holz', only);
  assert.ok(r1.isNew); assert.deepEqual(save.owned, ['nachtwal']); assert.equal(save.coins, 700);
  const r2 = buyCrate(save, 'holz', only);
  assert.ok(!r2.isNew); assert.equal(r2.refund, REFUND.episch); assert.equal(save.coins, 700 - 300 + REFUND.episch);
  const poor = { coins: 10, owned: [] };
  assert.equal(buyCrate(poor, 'gold', only), null); assert.equal(poor.coins, 10);
});
