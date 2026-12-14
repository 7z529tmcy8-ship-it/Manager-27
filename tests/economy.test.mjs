import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/sim/economy.js';
import { EVENTS, maybeEvent, resolveEvent, getEvent } from '../src/sim/events.js';
import { load, save } from '../src/sim/save.js';

const days = (s, n) => { for (let i = 0; i < n * 24; i++) E.tickHour(s); };

test('neues Spiel: Startbetrieb mit 2 Feldern, 4 Leuten, Geld', () => {
  const s = E.newGame(1);
  assert.equal(s.fields.length, 2); assert.equal(s.workers.length, 4); assert.ok(s.cash > 0);
});

test('Standard-Regler: Betrieb verdient langsam Geld', () => {
  const s = E.newGame(2); const c0 = s.cash; days(s, 20);
  assert.ok(s.cash > c0, `Geld ${s.cash} > ${c0}`); assert.ok(s.stats.harvests > 0); assert.ok(s.history.length === 20);
});

test('Regler wirken sofort auf die Schätzung', () => {
  const s = E.newGame(3); const a = E.estimate(s);
  const b = E.estimate(s, { ...s.sliders, lohn: 100 });
  assert.ok(b.costs.loehne > a.costs.loehne); assert.ok(b.satTarget > a.satTarget);
  const c = E.estimate(s, { ...s.sliders, risiko: 100 });
  assert.ok(c.price > a.price && c.attnPerDay > a.attnPerDay);
});

test('Folgen kommen erst mit der Zeit', () => {
  const s = E.newGame(4); const sat0 = s.satisfaction; s.sliders.lohn = 100;
  E.tickHour(s); assert.ok(s.satisfaction - sat0 < 5, 'nicht sofort');
  days(s, 5); assert.ok(s.satisfaction > sat0 + 15, 'aber nach Tagen');
});

test('Sparen bei Wartung ruiniert die Ausrüstung', () => {
  const s = E.newGame(5); s.sliders.wartung = 0; days(s, 15); assert.ok(s.equipment < 25);
});

test('Lager voll: Ernte verdirbt', () => {
  const s = E.newGame(6); s.inventory = E.storageCap(s); s.fields[0].stage = 0.999; s.hour = 3;
  const out = E.tickHour(s); assert.ok(out.some((n) => n.text.includes('verdorben')));
});

test('Kaufen: Parzelle, Ausbau, Immobilie, Reserve schützt Geld', () => {
  const s = E.newGame(7); s.cash = 100000;
  assert.ok(E.buyField(s).ok); assert.equal(s.fields.length, 3);
  assert.ok(E.buyUpgrade(s, 'lager').ok); assert.equal(E.storageCap(s), 480);
  assert.ok(E.buyProperty(s, 'dorfhaus').ok);
  assert.equal(E.buyProperty(s, 'gaestehaus').ok, false, 'Ruf zu niedrig');
  s.sliders.reserve = 100; assert.equal(E.buyUpgrade(s, 'trockner').ok, false, 'Reserve gesperrt');
});

test('Personal einstellen und entlassen', () => {
  const s = E.newGame(8); s.cash = 5000;
  assert.ok(E.hireWorker(s).ok); assert.equal(s.workers.length, 5);
  assert.ok(E.fireWorker(s, s.workers[0].id).ok); assert.equal(s.workers.length, 4);
});

test('Schulden über dem Rahmen führen zur Pleite', () => {
  const s = E.newGame(9); s.debt = 1e6; days(s, 4); assert.equal(s.bankrupt, true);
});

test('Kredit aufnehmen und tilgen', () => {
  const s = E.newGame(10); assert.ok(E.takeLoan(s, 10000).ok); assert.equal(s.loan, 10000);
  assert.ok(E.repayLoan(s, 4000).ok); assert.equal(s.loan, 6000);
  assert.equal(E.takeLoan(s, 1e7).ok, false);
});

test('Ereignisse: jede Wahl läuft ohne Fehler und ändert etwas', () => {
  for (const ev of EVENTS) for (let i = 0; i < ev.choices.length; i++) {
    const s = E.newGame(11 + i); s.attention = 60; s.inventory = 150; s.day = 10; s.history.push({ income: 4000 });
    s.event = { id: ev.id, v: ev.setup(s) };
    const r = resolveEvent(s, i);
    assert.ok(r && typeof r.text === 'string' && r.text.length > 5, ev.id);
    assert.equal(s.event, null); assert.ok(Number.isFinite(s.cash) && s.inventory >= 0);
  }
});

test('Hohe Aufmerksamkeit erzwingt die Razzia', () => {
  const s = E.newGame(12); s.attention = 95; const ev = maybeEvent(s); assert.equal(ev.id, 'razzia');
});

test('Ereignisse kommen im normalen Spiel vor', () => {
  const s = E.newGame(13); let n = 0;
  for (let h = 0; h < 24 * 30; h++) { E.tickHour(s); if (maybeEvent(s)) { n++; resolveEvent(s, 0); } }
  assert.ok(n >= 4 && n <= 30, `Ereignisse: ${n}`);
});

test('Speichern und Laden', () => {
  const mem = new Map(); const st = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  const s = E.newGame(14); days(s, 3); save(s, st);
  const t = load(st); assert.equal(t.day, s.day); assert.equal(Math.round(t.cash), Math.round(s.cash)); assert.equal(t.workers.length, s.workers.length);
});

import { STRAINS } from '../src/sim/data.js';
import { checkGoals, GOALS } from '../src/sim/goals.js';

test('Sorten: freischalten, pflanzen, unterschiedliche Erträge', () => {
  const s = E.newGame(20); s.cash = 100000; s.reputation = 100;
  assert.equal(E.unlockStrain(s, 'gelato').ok, true);
  assert.equal(E.plantStrain(s, 0, 'gelato').ok, true); assert.equal(s.fields[0].stage, 0);
  assert.equal(E.plantStrain(s, 1, 'amnesia').ok, false, 'noch nicht gekauft');
  s.quality = 30; const low = E.fieldYield(s, s.fields[0]); s.quality = 80; const high = E.fieldYield(s, s.fields[0]);
  assert.ok(high > low * 1.3, 'anspruchsvolle Sorte braucht Qualität');
  assert.ok(STRAINS.length >= 12);
});

test('Ziele: Einstieg und Belohnung', () => {
  const s = E.newGame(21);
  assert.equal(checkGoals(s), null);
  s.flags.tFeld = true; assert.equal(checkGoals(s).id, 'feld');
  s.flags.tRegler = true; checkGoals(s); s.stats.soldKg = 5; checkGoals(s);
  const c = s.cash; s.cash += 1e5; E.buyField(s); const g = checkGoals(s);
  assert.equal(g.id, 'parzelle3'); assert.equal(s.goal, 4); assert.ok(GOALS.length > 10);
});
