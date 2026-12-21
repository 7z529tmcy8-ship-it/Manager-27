// Welt 9 Koh Sawan (Thailand): Daten, Inseln, Grundstücke auf den Terrassen, nichts im Wasser
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/sim/data.js';
import * as E from '../src/sim/economy.js';

test('Welt 9 Daten: Koh Sawan, Stufe 30, 3 Mrd, eigene Ortsnamen und Gegner', () => {
  const W = D.WORLDS[D.THAI_WORLD];
  assert.equal(W.theme, 'thai'); assert.equal(W.cap, 30); assert.equal(W.cost, 3e9); assert.equal(W.town, 'Koh Sawan');
  assert.equal(D.WORLDS.length, 9);
  const s = E.newGame(); s.world = D.THAI_WORLD;
  assert.equal(D.localOf(s).village, 'Ban Sawan');
  assert.equal(D.rivalOf(s).family, 'Familie Kittisak');
  s.cash = 1e12;
  assert.equal(E.buyResidenz(s).ok, false, 'Residenz gibt es auf Koh Sawan nicht (Jade Palace)');
});

test('Koh Sawan: Grundstücke, Felder und Bauflächen liegen an Land, Straßenenden auch', async () => {
  const M = await import('../src/world/map.js');
  M.setTheme('thai');
  const wet = (x0, x1, z0, z1) => { for (let x = x0; x <= x1; x += 1) for (let z = z0; z <= z1; z += 1) if (M.waterAt(x, z)) return [x, z]; return null; };
  for (const [k, p] of Object.entries(D.PLOTS)) {
    assert.equal(wet(p.x - p.w / 2, p.x + p.w / 2, p.z - p.d / 2, p.z + p.d / 2), null, `Grundstück ${k} im Wasser`);
    assert.ok(p.x > M.THAI.terrace[0] && p.z < M.THAI.terrace[3], `Grundstück ${k} liegt auf der Terrasseninsel`);
    assert.equal(p.y, M.terraceLevel(p.z), `Grundstück ${k} auf seiner Terrassenstufe`);
  }
  for (const r of D.ALL_RECTS) assert.equal(wet(r.x - r.w / 2, r.x + r.w / 2, r.z - r.d / 2, r.z + r.d / 2), null, `Feld ${r.key} im Wasser`);
  for (const [k, p] of Object.entries(M.PADS)) if (k !== 'bucht') assert.equal(wet(p.x0, p.x1, p.z0, p.z1), null, `Baufläche ${k} im Wasser`);
  for (const r of M.ROADS) for (const q of [r.p[0], r.p.at(-1)]) assert.equal(M.waterAt(q[0], q[1]), null, `Straßenende ${q} im Wasser`);
  // Kalkfelsen (eigene Modelle) stehen abseits der Spielflächen
  for (const [x, z, rr] of M.THAI.karst) {
    assert.equal(M.waterAt(x, z), null, `Fuß des Kalkfelsens bei ${x},${z} blockiert Boote`);
    assert.ok(M.protDist(x, z) > rr + 4, `Kalkfelsen bei ${x},${z} steht nicht auf einer Spielfläche`);
  }
});

test('Weiterziehen von San Delgado nach Koh Sawan, danach ist Schluss', () => {
  const s = Object.assign(E.newGame(1), { world: D.MEX_WORLD }); s.cash = 4e9;
  const a = E.advanceWorld(s); assert.equal(a.ok, true);
  assert.equal(a.next.world, D.THAI_WORLD); assert.equal(a.next.map, 'thai');
  a.next.cash = 1e13; assert.equal(E.advanceWorld(a.next).ok, false, 'letzte Welt');
});
