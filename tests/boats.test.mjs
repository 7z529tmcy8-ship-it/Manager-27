// Tests der Boote: Werte passen zur Seltenheit, Lichter richtig, Modell klein genug
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOATS, RARITY } from '../src/boats/boats.js';
import { PALETTE } from '../src/world/models.js';

// Lenkung darf je nach Art abweichen (Jetski = beste Lenkung), daher hier nur Tempo/Beschleunigung/Grip
const RANGE = { gewoehnlich: { maxSpeed: [22, 26], accel: [6, 8], grip: [0.7, 0.8] }, episch: { maxSpeed: [28, 33], accel: [8, 11], grip: [0.8, 0.9] } };

for (const b of BOATS) {
  test(`${b.name}: Werte, Lichter, Modell`, () => {
    assert.ok(RARITY[b.rarity], 'Seltenheit');
    for (const [k, [lo, hi]] of Object.entries(RANGE[b.rarity] ?? {})) assert.ok(b.stats[k] >= lo && b.stats[k] <= hi, `${k} = ${b.stats[k]}`);
    const m = b.model();
    assert.ok(m.length * 12 < 3000, `${m.length * 12} Dreiecke`);
    for (const box of m) assert.ok(PALETTE[box[6]], `Farbe ${box[6]} fehlt in der Palette`);
    // Backbord (+x) rot, Steuerbord (−x) grün
    const red = m.filter((x) => x[6] === 'lichtR'), green = m.filter((x) => x[6] === 'lichtG');
    assert.ok(red.length && red.every((x) => x[0] > 0), 'rotes Licht links (+x)');
    assert.ok(green.length && green.every((x) => x[0] < 0), 'grünes Licht rechts (−x)');
    // Rumpf reicht unter die Wasserlinie
    assert.ok(Math.min(...m.map((x) => x[1])) < 0, 'Rumpf unter Wasser');
  });
}
