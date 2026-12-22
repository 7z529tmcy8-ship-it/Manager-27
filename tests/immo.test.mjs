import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/sim/data.js';
import * as E from '../src/sim/economy.js';
import * as I from '../src/sim/immo.js';
import { simHour } from '../src/sim/news.js';
import * as M from '../src/world/map.js';
import { STREETS } from '../src/world/paris.js';

M.setTheme('paris');
const start = () => { const s = I.startImmo(Object.assign(E.newGame(7), { world: I.IMMO_WORLD, map: 'paris' })); s.cash = 5e9; return s; };

test('Welt 12: eigene Welt auf der Paris-Karte, Häuser mit Adresse, Preis und Wohnungen', () => {
  const W = D.WORLDS[I.IMMO_WORLD]; assert.equal(W.id, 'immo'); assert.equal(W.theme, 'paris'); assert.ok(W.cost > D.WORLDS[D.PARIS_WORLD].cost);
  const B = I.immoBuildings(); assert.ok(B.length > 300);
  for (const b of B) { assert.ok(b.price > 0 && b.units >= 2 && b.street && b.block >= 0, b.id); assert.ok(!STREETS.some((s) => b.x > s[0] && b.x < s[2] && b.z > s[1] && b.z < s[3]), `${b.id} auf der Straße`); }
});

test('Welt 12: kaufen, vermieten, Einnahmen laufen stündlich, keine Plantage', () => {
  const s = start(), B = I.immoBuildings()[40];
  assert.equal(I.buyBuilding(s, B.id).ok, true); assert.equal(I.buyBuilding(s, B.id).ok, false, 'nicht doppelt');
  const cash = s.cash; for (let h = 0; h < 48; h++) simHour(s);
  assert.ok(s.cash > cash, 'Miete übersteigt Kosten'); assert.equal(s.fields.length, 0); assert.equal(s.day, 3);
  assert.ok(E.netWorth(s) > s.cash, 'Haus zählt zum Vermögen');
});

test('Welt 12: Renovierung dauert, steigert Miete und Wert; Nutzung braucht Stufe', () => {
  const s = start(), B = I.immoBuildings()[10]; I.buyBuilding(s, B.id);
  const before = I.buildingStats(s, B).income;
  assert.equal(I.setUse(s, B.id, 'hotel').ok, false, 'Hotel erst ab Stufe 3');
  assert.equal(I.renovate(s, B.id).ok, true); assert.equal(I.buildingStats(s, B).income, 0, 'während der Bauzeit keine Miete');
  const o = I.immoOf(s).b[B.id], seen = new Set();
  for (let h = 0; h < 24 * I.IMMO_LEVELS[1].days; h++) { if (o.work) seen.add(I.workPhase(o).phase); simHour(s); }
  assert.deepEqual([...seen], ['aufbau', 'arbeit', 'abbau'], 'Gerüst auf, Arbeiten, Gerüst ab');
  assert.ok(I.IMMO_LEVELS.slice(1).every((L) => L.days >= 3 && L.days <= 7), 'Bauzeit ein paar Tage');
  assert.equal(I.immoOf(s).b[B.id].lv, 1); assert.ok(I.buildingStats(s, B).income > before);
  for (let k = 0; k < 2; k++) { I.renovate(s, B.id); for (let h = 0; h < 24 * 7; h++) simHour(s); }
  assert.equal(I.immoOf(s).b[B.id].lv, 3);
  assert.equal(I.setUse(s, B.id, 'hotel').ok, true); for (let h = 0; h < 24 * I.USE_DAYS; h++) simHour(s); assert.equal(I.immoOf(s).b[B.id].use, 'hotel');
});

test('Welt 12: Regler – zu hohe Miete senkt die Auslastung, Instandhaltung hebt die Qualität', () => {
  const s = start(), B = I.immoBuildings()[5]; I.buyBuilding(s, B.id);
  I.setRent(s, 100); const a = I.buildingStats(s, B); I.setRent(s, 150); const b = I.buildingStats(s, B);
  assert.ok(b.occ < a.occ); I.setRent(s, 100);
  I.setCare(s, 100); for (let h = 0; h < 24 * 10; h++) simHour(s); const q1 = I.buildingStats(s, B).quality;
  I.setCare(s, 0); for (let h = 0; h < 24 * 10; h++) simHour(s); const q0 = I.buildingStats(s, B).quality;
  assert.ok(q1 > q0);
});

test('Welt 12: ganzer Block günstiger, Luxusviertel bringt Bonus, Verkauf', () => {
  const s = start(); s.cash = 1e12; const blk = I.immoBuildings()[0].block, H = I.blockHouses(blk);
  const full = H.reduce((a, b) => a + b.price, 0); assert.ok(I.blockPrice(s, blk) < full);
  assert.equal(I.buyBlock(s, blk).ok, true); assert.ok(H.every((b) => I.immoOf(s).b[b.id]));
  for (const b of H) I.immoOf(s).b[b.id].lv = 3;
  assert.equal(I.luxuryBlock(s, blk), true); assert.equal(I.buildingStats(s, H[0]).lux, true);
  const c = s.cash; assert.equal(I.sellBuilding(s, H[0].id).ok, true); assert.ok(s.cash > c);
});

import * as PO from '../src/sim/portal.js';
test('Logis-Portal: eröffnen, Bewerber kommen, Einzug füllt das Haus schneller als ohne Portal', () => {
  const run = (portal) => {
    const s = start(), B = I.immoBuildings()[20]; I.buyBuilding(s, B.id); I.immoOf(s).b[B.id].fill = 0.3;
    if (portal) { assert.equal(PO.openPortal(s).ok, true); PO.setChannel(s, 'metro', 80); PO.setAuto(s, true, 30); }
    for (let h = 0; h < 24 * 4; h++) simHour(s);
    return { s, fill: I.immoOf(s).b[B.id].fill };
  };
  const a = run(false), b = run(true);
  assert.ok(b.fill > a.fill + 0.05, `Portal füllt schneller (${a.fill.toFixed(2)} → ${b.fill.toFixed(2)})`);
  assert.ok(b.s.portal.stats.inq > 0 && b.s.portal.stats.moved > 0, 'Anfragen und Einzüge');
});

test('Logis-Portal: Bewerber von Hand annehmen, Ferienwohnung bringt mehr, Gäste bewerten', () => {
  const s = start(), B = I.immoBuildings()[30]; I.buyBuilding(s, B.id); PO.openPortal(s); PO.setAuto(s, false);
  I.immoOf(s).b[B.id].fill = 0.2;
  for (let h = 0; h < 48 && !s.portal.apps.length; h++) simHour(s);
  assert.ok(s.portal.apps.length > 0, 'Bewerbung da'); const f0 = I.immoOf(s).b[B.id].fill;
  assert.equal(PO.acceptApp(s, s.portal.apps[0].id).ok, true); assert.ok(I.immoOf(s).b[B.id].fill > f0);
  const before = I.buildingStats(s, B).income; assert.equal(PO.toggleFerien(s, B.id).ok, true);
  for (let h = 0; h < 48; h++) simHour(s);
  assert.ok(I.buildingStats(s, B).income > before, 'Ferienwohnung bringt mehr'); assert.ok(s.portal.reviews.length > 0, 'Gäste bewerten');
  assert.ok(PO.titleOf(s, B).length > 5); assert.ok(PO.features(I.immoOf(s).b[B.id]).includes('Parkett'));
});
