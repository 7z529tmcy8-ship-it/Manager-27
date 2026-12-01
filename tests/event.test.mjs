import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEALS, claimFree, dealState, eventActive, payDeal, countdown } from '../src/game/event.js';

const mon = new Date(2026, 10, 30, 12), tue = new Date(2026, 11, 1, 9), after = new Date(2026, 11, 7, 0, 0, 1);
const deal = (id) => DEALS.find((d) => d.id === id);

test('Aktion läuft von Cyber Monday bis So, 06.12., 23:59', () => {
  assert.ok(eventActive(mon)); assert.ok(eventActive(new Date(2026, 11, 6, 23, 59))); assert.ok(!eventActive(after));
  assert.match(countdown(mon), /^6 T 11:59:59$/);
});
test('Gratis-Geschenk nur einmal, täglicher Bonus einmal pro Tag', () => {
  const s = { coins: 0 };
  assert.deepEqual(claimFree(s, deal('cy-coins'), mon), { coins: 500 });
  assert.equal(claimFree(s, deal('cy-coins'), tue), null);
  assert.equal(dealState(s, deal('cy-coins'), tue), 'claimed');
  claimFree(s, deal('cy-daily'), mon);
  assert.equal(claimFree(s, deal('cy-daily'), mon), null);
  assert.equal(dealState(s, deal('cy-daily'), mon), 'tomorrow');
  assert.deepEqual(claimFree(s, deal('cy-daily'), tue), { coins: 150 });
  assert.equal(s.coins, 800);
  assert.deepEqual(claimFree(s, deal('cy-crate'), mon), { crate: 'holz' });
  assert.equal(claimFree({ coins: 0 }, deal('cy-coins'), after), null, 'nach der Aktion nichts mehr');
});
test('Rabatt-Angebote ziehen den Aktionspreis ab und liefern die Kisten', () => {
  const s = { coins: 1000 };
  assert.deepEqual(payDeal(s, deal('cy-gold'), mon), ['gold']); assert.equal(s.coins, 550);
  assert.deepEqual(payDeal(s, deal('cy-pack'), mon), ['holz', 'holz']); assert.equal(s.coins, 150);
  assert.equal(payDeal(s, deal('cy-leg'), mon), null); assert.equal(s.coins, 150);
  for (const d of DEALS.filter((x) => x.kind !== 'free')) assert.ok(d.price < d.was);
});

test('Geschenk-Yacht: einmal abholen, landet in der Garage; nicht im Shop kaufbar, aber in Kisten', async () => {
  const { BOATS } = await import('../src/boats/boats.js');
  const { rollCrate } = await import('../src/game/crates.js');
  const s = { coins: 0, owned: ['nachtwal'] };
  assert.deepEqual(claimFree(s, deal('cy-yacht'), mon), { boat: 'silberleviathan' });
  assert.ok(s.owned.includes('silberleviathan'));
  assert.equal(claimFree(s, deal('cy-yacht'), tue), null);
  const b = BOATS.find((x) => x.id === 'silberleviathan');
  assert.ok(b.gift && b.rarity === 'legendaer');
  let seen = false;
  for (let i = 0; i < 300 && !seen; i++) seen = rollCrate('legendaer', BOATS, [], Math.random).boat.id === 'silberleviathan';
  assert.ok(seen, 'kommt auch aus der legendären Kiste');
});
