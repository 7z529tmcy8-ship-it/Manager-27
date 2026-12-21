import test from 'node:test';
import assert from 'node:assert/strict';
import { planCheck, fieldRects10 } from '../src/world/terraplan.js';

test('Terra Grande Masterplan: keine Überschneidungen, alle Kreuzungen geplant', () => {
  const { conflicts, cross } = planCheck();
  assert.deepEqual(conflicts, []);
  assert.ok(cross.length >= 15);
  assert.equal(fieldRects10().length, 100);
});
