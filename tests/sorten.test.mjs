import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/sim/economy.js';
import * as D from '../src/sim/data.js';
import * as LAB from '../src/sim/lab.js';

const setup = () => { const s = E.newGame(5); s.cash = 1e9; for (let i = 0; i < 3; i++) LAB.buildRoom(s); for (const st of D.STRAINS.slice(0, 6)) E.unlockStrain(s, st.id); return s; };
const mixN = (s, n) => { const out = []; for (let k = 0; out.length < n && k < 80; k++) { s.lab.mixReady = 0; const r = LAB.mixStrains(s, [s.strains[k % 5], s.strains[(k + 2) % 6]]); if (r.strain) out.push(r.strain); } return out; };

test('Neue Sorten: natürliche Wuchs- und Blütenform, Effektfarben von Mutationen bleiben', () => {
  const s = setup(), made = mixN(s, 25);
  assert.ok(made.length >= 20);
  for (const st of made) {
    assert.equal(st.nat, 1); assert.ok([0, 1, 2, 3, 4].includes(st.form)); assert.ok(LAB.LEAF_SHAPES.includes(st.leaf)); assert.ok(LAB.BUD_SHAPES.includes(st.budShape));
    const M = LAB.MUTATIONS[st.mutation]; if (M?.bud) assert.deepEqual(st.bud, M.bud, 'Mutationsfarbe bleibt');
  }
});
test('Mischkessel: mehr Vielfalt – Vererbung, Aromen, Aussehen, Namen', () => {
  const s = setup(), made = mixN(s, 24);
  assert.ok(made.every((st) => st.aroma?.length === 2 && st.aroma.every((a) => LAB.AROMAS[a]) && st.aroma[0] !== st.aroma[1]), 'zwei Aromen');
  assert.ok(new Set(made.map((st) => st.aroma[0])).size >= 4, 'verschiedene Hauptaromen');
  assert.ok(new Set(made.map((st) => st.leaf)).size >= 3, 'verschiedene Blattformen');
  assert.ok(new Set(made.map((st) => st.form)).size >= 4, 'verschiedene Wuchsformen');
  const first = made.map((st) => st.name.split(' ')[0]), last = made.map((st) => st.name.split(' ').at(-1));
  assert.ok(new Set(first).size >= 12 && new Set(last).size >= 10, `Namen vielfältig: ${made.slice(0, 8).map((x) => x.name).join(', ')}`);
  assert.equal(new Set(made.map((st) => st.name)).size, made.length, 'Namen eindeutig');
  // Vererbung: zwei gleiche Eltern ergeben nicht immer dasselbe
  const y = made.map((st) => st.yield), mean = y.reduce((a, b) => a + b, 0) / y.length, sd = Math.sqrt(y.reduce((a, b) => a + (b - mean) ** 2, 0) / y.length);
  assert.ok(sd > 0.06, `Ertrag streut (${sd.toFixed(3)})`);
  assert.ok(made.every((st) => /^Aroma: /.test(st.text)));
  const tropic = []; for (let k = 0; k < 12; k++) { s.lab.mixReady = 0; const r = LAB.mixStrains(s, [s.strains[0], 'it:kokos', 'it:sternfrucht']); if (r.strain) tropic.push(r.strain); }
  assert.ok(tropic.length >= 8 && tropic.filter((st) => st.aroma.includes('tropisch')).length >= tropic.length * 0.6, `Zutaten schieben das Aroma (${tropic.length})`);
});
test('Sortenbuch: mehrere eigene Sorten löschen gibt Plätze frei, gepflanzte bleiben', () => {
  const s = setup(), made = mixN(s, 6); s.fields[0].strain = made[0].id;
  const n0 = s.custom.length, r = LAB.discardMany(s, made.map((x) => x.id));
  assert.equal(r.gone.length, 5); assert.equal(r.kept.length, 1); assert.equal(s.custom.length, n0 - 5);
  assert.equal(s.fields[0].strain, made[0].id); assert.equal(D.strainOf(s.fields[0].strain).id, made[0].id);
  LAB.restoreCustom(s, r.gone); assert.equal(s.custom.length, n0);
});
test('Sortenbuch: Favoriten und ausgeblendete Basissorten', () => {
  const s = setup(); s.fields[0].strain = 'beldia';
  LAB.toggleFav(s, 'khardala'); assert.deepEqual(s.favs, ['khardala']); LAB.toggleFav(s, 'khardala'); assert.deepEqual(s.favs, []);
  const r = LAB.setHidden(s, ['beldia', 'skunk1'], true); assert.equal(r.n, 1, 'gepflanzte Sorte wird nicht ausgeblendet'); assert.deepEqual(s.hidden, ['skunk1']);
  assert.ok(s.strains.includes('skunk1'), 'Besitz bleibt'); LAB.setHidden(s, ['skunk1'], false); assert.deepEqual(s.hidden, []);
});

test('Alle Gewächshäuser auf einmal eine Stufe hoch', async () => {
  const E2 = await import('../src/sim/economy.js');
  const s = E2.newGame(3); s.world = 9; s.cash = 1e12;
  while (s.fields.length < 6) { const r = E2.buyField?.(s) ?? { ok: false }; if (!r.ok) break; }
  const n = s.fields.length, P = E2.ghAllPlan(s);
  assert.equal(P.list.length, n);
  const r = E2.upgradeAllGreenhouses(s);
  assert.ok(r.ok && r.n === n, JSON.stringify(r));
  assert.ok(s.fields.every((f) => f.gh === 1));
  s.cash = 0; assert.equal(E2.upgradeAllGreenhouses(s).ok, false);
});
