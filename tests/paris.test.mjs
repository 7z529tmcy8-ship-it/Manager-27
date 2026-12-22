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
  const inB = (r) => Object.values(BLOCKS).some((b) => r.x > b[0] && r.x < b[2] && r.z > b[1] && r.z < b[3]);
  assert.ok(D.ALL_RECTS.filter((r) => r.parcel === 'hof').every(inB), 'Hof-Felder liegen in Häuserblocks');
});

test('Saint-Valéry: Fluss mit Quais, Dachkonzert am Boulevard, flache Stadt', () => {
  assert.equal(M.waterAt(0, (RIVER.z0 + RIVER.z1) / 2), 'fluss');
  assert.equal(M.heightAt(-90, 38), 2);
  assert.equal(D.CLUB.x, CONCERT.x);
  assert.ok(!STREETS.some((s) => CONCERT.x0 < s[2] && CONCERT.x1 > s[0] && CONCERT.z0 < s[3] && CONCERT.z1 > s[1]), 'Konzerthaus nicht auf einer Straße');
});

import { PARIS_SITES, PARIS_FILL, PARIS_ROUTES, PARIS_PATROL, WALK } from '../src/world/paris.js';
import { footprint } from '../src/world/parisroof.js';
const houseOf = (r) => footprint(r, D.ALL_RECTS);
const overlap = (a, b, tol = 0.05) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > tol && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > tol;
const allHouses = () => [
  ...D.ALL_RECTS.map((r) => ({ id: `feld ${r.key}`, r: houseOf(r) })),
  ...Object.entries(PARIS_SITES).map(([id, S]) => ({ id, r: S.r })),
  ...PARIS_FILL.map((f, i) => ({ id: `zeile ${i}`, r: f.slice(0, 4) })),
  { id: 'konzerthaus', r: [CONCERT.x0, CONCERT.z0, CONCERT.x1, CONCERT.z1] },
];

test('Saint-Valéry: kein Haus auf einer Straße, keine Häuser übereinander', () => {
  const H = allHouses();
  for (const h of H) for (const s of STREETS) assert.ok(!overlap(h.r, s), `${h.id} liegt auf ${s[5]}`);
  for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) assert.ok(!overlap(H[i].r, H[j].r, 0.3), `${H[i].id} überschneidet ${H[j].id}`);
});

test('Saint-Valéry: Fahrzeuge fahren nur auf Fahrbahnen, Fußgänger und Wachen nur auf Gehwegen', () => {
  const H = allHouses(), onRoad = (x, z) => STREETS.some((s) => { if (!(x >= s[0] && x <= s[2] && z >= s[1] && z <= s[3])) return false; const w = WALK[s[4]], ns = s[2] - s[0] < s[3] - s[1], d = ns ? Math.min(x - s[0], s[2] - x) : Math.min(z - s[1], s[3] - z); return d >= w - 0.01; });
  const inStreet = (x, z) => STREETS.some((s) => x >= s[0] - 0.01 && x <= s[2] + 0.01 && z >= s[1] - 0.01 && z <= s[3] + 0.01) || (z >= RIVER.quayN && z <= RIVER.z0);
  const walk = (P, ok, what) => { for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az)); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (Math.abs(x) > 280 || Math.abs(z) > 280) continue;
    assert.ok(ok(x, z), `${what} bei ${x.toFixed(1)}, ${z.toFixed(1)}`); assert.ok(!H.some((h) => x > h.r[0] + 0.05 && x < h.r[2] - 0.05 && z > h.r[1] + 0.05 && z < h.r[3] - 0.05), `${what} durch ein Haus bei ${x.toFixed(1)}, ${z.toFixed(1)}`); } } };
  PARIS_ROUTES.drive.forEach((P, i) => walk(P, onRoad, `Fahrroute ${i}`));
  PARIS_ROUTES.bike.forEach((P, i) => walk(P, onRoad, `Radspur ${i}`)); PARIS_ROUTES.vans.forEach((P, i) => walk(P, onRoad, `Lieferwagen ${i}`));
  walk(PARIS_ROUTES.van, onRoad, 'Lieferwagen'); walk(PARIS_ROUTES.truck, onRoad, 'Lkw');
  PARIS_ROUTES.walk.forEach((P, i) => walk(P, inStreet, `Gehweg ${i}`));
  walk([...PARIS_PATROL, PARIS_PATROL[0]], inStreet, 'Streife');
});
