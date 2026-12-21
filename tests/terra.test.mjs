import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/sim/data.js';
import * as M from '../src/world/map.js';
import { terraWaterY, terraLines, terraDeckY, terraRailAt, TERRA_OFF } from '../src/world/terra.js';

M.setTheme('terra');
const G = (px, pz) => [px + TERRA_OFF.x, pz + TERRA_OFF.z];   // Plan → Spiel

test('Welt 10 Daten: Terra Grande, 10 Mrd, eigene Ortsnamen', () => {
  const W = D.WORLDS[D.TERRA_WORLD];
  assert.equal(W.theme, 'terra'); assert.equal(W.cost, 1e10); assert.equal(D.WORLDS.length, 10);
  assert.equal(D.localOf({ world: D.TERRA_WORLD }).village, 'Terra Grande');
});

test('Terra Grande: Karte 1.120 m, Farm bleibt an ihrer Stelle und an Land', () => {
  assert.equal(M.HALF, 560); assert.equal(M.N, 560);
  for (const r of M.FIELD_RECTS) assert.equal(M.waterAt(r.x, r.z), null, 'Feld an Land');
  assert.equal(M.waterAt((M.FARM.x0 + M.FARM.x1) / 2, (M.FARM.z0 + M.FARM.z1) / 2), null);
  for (const p of Object.values(M.PADS)) assert.equal(M.waterAt((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2), null, 'Bauplatz an Land');
});

test('Terra Grande: Meer im Süden, Bergsee oben im Gebirge, Flüsse fließen bergab', () => {
  assert.equal(M.waterAt(...G(320, 395)), 'meer');
  assert.equal(M.waterAt(...G(60, -455)), 'flach');
  assert.ok(terraWaterY(...G(60, -455)) > 10, 'Bergsee liegt hoch');
  assert.equal(M.waterAt(...G(195, -60)), 'fluss');
  assert.ok(terraWaterY(...G(150, -375)) > terraWaterY(...G(195, 200)), 'Bergfluss fällt zur Küste');
  assert.ok(M.heightAt(...G(150, -520)) > 15, 'Gebirge im Norden');
});

test('Terra Grande: Brücken über alle Flüsse und Gleise, Bahn nie im Wasser ohne Brücke', () => {
  const L = terraLines();
  assert.ok(L.ramps.length >= 3, 'Autobahnbrücken über die Gleise');
  for (const r of L.ramps) { assert.ok(terraDeckY(r.x, r.z) >= r.rail + 6.5, `Durchfahrtshöhe unter ${r.road}`); }
  for (let k = 0; k < L.rail.length - 1; k++) {
    const [ax, az] = L.rail[k], [bx, bz] = L.rail[k + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2);
    for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (M.waterAt(x, z)) assert.ok(terraDeckY(x, z) != null, `Bahnbrücke bei ${Math.round(x)},${Math.round(z)}`); }
  }
  assert.ok(terraRailAt(...G(40, 8)), 'Hauptbahnhof an der Strecke');
});

test('Terra Grande: Höhenprofile ohne Stufen – Bahn max. 3 %, Autobahn max. 5 %, Zufahrten max. 10–12 %, Bahnübergänge eben', () => {
  const L = terraLines();
  for (let s = 0; s + 2 <= L.railTotal; s += 2) assert.ok(Math.abs(L.railY(s + 2) - L.railY(s)) <= 0.061, `Bahn-Steigung bei ${s} m`);
  for (const r of L.roads) for (let s = 0; s + 2 <= r.total; s += 2) assert.ok(Math.abs(r.yAt(s + 2) - r.yAt(s)) <= (r.t === 'hw' ? 0.1 : r.t === 'main' ? 0.2 : 0.24) + 1e-6, `${r.name} bei ${s} m`);
  for (const c of L.levelX) assert.ok(Math.abs(terraDeckY(c.x, c.z) - c.y) < 0.6, `Bahnübergang ${c.road} eben`);
});
