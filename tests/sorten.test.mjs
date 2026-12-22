import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/sim/economy.js';
import * as D from '../src/sim/data.js';
import * as LAB from '../src/sim/lab.js';

const setup = () => { const s = E.newGame(5); s.cash = 1e9; for (let i = 0; i < 3; i++) LAB.buildRoom(s); for (const st of D.STRAINS.slice(0, 6)) E.unlockStrain(s, st.id); return s; };
const mixN = (s, n) => { const out = []; for (let k = 0; out.length < n && k < 80; k++) { s.lab.mixReady = 0; const r = LAB.mixStrains(s, [s.strains[k % 5], s.strains[(k + 2) % 6]]); if (r.strain) out.push(r.strain); } return out; };

test('Neue Sorten: natürliche Optik (Palette, Wuchsform, Blütenform), keine zufälligen Exoten', () => {
  const s = setup(), made = mixN(s, 25);
  assert.ok(made.length >= 20);
  for (const st of made) {
    assert.equal(st.nat, 1); assert.ok([0, 1, 2].includes(st.form)); assert.ok(LAB.BUD_SHAPES.includes(st.budShape));
    assert.ok(st.tint[1] >= st.tint[2] - 0.1, 'Blätter grün bis violett-grau'); assert.ok(!LAB.MUTATIONS[st.mutation]?.exotic, 'ohne Zeug keine Exoten');
  }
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
