// Welt 12 Porto Vesta (Neapel-Stil): Daten, Vulkan, Farm und Hof bleiben flach und trocken
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/sim/data.js';
import * as E from '../src/sim/economy.js';
import * as M from '../src/world/map.js';
import * as NPm from '../src/world/napoli.js';

test('Porto Vesta: letzte Welt, eigene Ortsnamen, Clan Vitale als Gegner', () => {
  const W = D.WORLDS[D.NAPOLI_WORLD];
  assert.equal(W.theme, 'napoli'); assert.equal(D.WORLDS.length, D.NAPOLI_WORLD + 1);
  assert.ok(W.cost > D.WORLDS[D.PARIS_WORLD].cost);
  assert.equal(D.LOCAL.napoli.village, 'Porto Vesta');
  assert.equal(D.rivalOf({ world: D.NAPOLI_WORLD }).family, 'der Clan Vitale');
  const s = E.newGame(3); s.world = D.NAPOLI_WORLD; s.map = 'napoli';
  assert.equal(D.localOf(s).bank, 'Banca del Golfo');
});

test('Porto Vesta: Vulkan im Nordosten mit Krater, Hof und Felder unberührt', () => {
  M.setTheme('napoli');
  const top = M.heightAt(M.VESTA.x + M.VESTA.crater + 4, M.VESTA.z), crater = M.heightAt(M.VESTA.x, M.VESTA.z);
  assert.ok(top > 35, `Kraterrand ${top}`); assert.ok(crater < top - 4, 'Krater liegt tiefer als der Rand');
  M.setTheme('gruen'); const before = D.ALL_RECTS.map((r) => M.heightAt(r.x, r.z));
  M.setTheme('napoli'); const after = D.ALL_RECTS.map((r) => M.heightAt(r.x, r.z));
  after.forEach((h, i) => assert.ok(Math.abs(h - before[i]) <= 1.5, `Feld ${D.ALL_RECTS[i].key}: ${before[i]} → ${h}`));
  assert.ok(M.groundColor(M.VESTA.x + 30, M.VESTA.z, M.heightAt(M.VESTA.x + 30, M.VESTA.z)) !== M.groundColor(-90, -10, 3), 'Vulkanhang hat Aschefarben');
  M.setTheme('gruen');
});

test('Porto Vesta: Schmuggel-Terminal mit 8 Stufen, kaufbar nur hier, Frachter legt ab', () => {
  const s = E.newGame(3); s.world = D.NAPOLI_WORLD; s.map = 'napoli';
  const LV = D.portLevels(s);
  assert.equal(LV, D.VESTA_PORT_LEVELS); assert.equal(LV.length, 8); assert.equal(D.portName(s), 'Schmuggel-Terminal');
  for (let i = 1; i < LV.length; i++) { assert.ok(LV[i].cost > LV[i - 1].cost); assert.ok(LV[i].cap > LV[i - 1].cap); assert.ok(LV[i].price > LV[i - 1].price); }
  s.cash = 1e12; assert.ok(E.buildPort(s).ok); assert.equal(s.port.level, 1);
  s.inventory = 100000; const est = E.portEstimate(s);
  assert.ok(est.kg > 0 && est.kg <= LV[0].cap && est.value > 0);
  const p = E.newGame(3); p.world = D.PARIS_WORLD; p.cash = 1e12; assert.equal(E.buildPort(p).ok, false, 'in Saint-Valéry gibt es kein Terminal');
});

test('Porto Vesta: Stadt und Vorstadt sind flach genug für Häuser, Vulkankegel bleibt frei', () => {
  M.setTheme('napoli');
  // Vorstadt-Absätze: Höhe ist ein Vielfaches von 3 m
  let n = 0, ok = 0;
  for (let x = 170; x < 268; x += 7) for (let z = -150; z < -60; z += 7) { if (NPm.vorMask(x, z) < 1 || NPm.cityMask(x, z, M.riverX(z) + 10) > 0) continue; n++; const h = M.heightAt(x, z); if (Math.abs(h / 3 - Math.round(h / 3)) < 0.05) ok++; }
  assert.ok(n > 20 && ok / n > 0.9, `${ok}/${n} gestuft`);
  assert.equal(NPm.vorMask(M.VESTA.x, M.VESTA.z + 40), 0, 'oberer Kegel bleibt Asche');
  M.setTheme('gruen');
});

test('Monte Vesta: Ausbruch alle 60–120 Tage, Phasen A–D in Reihenfolge, alte Stände bekommen den Zustand nachträglich', async () => {
  const V = await import('../src/sim/vesta.js');
  const s = { day: 5, hour: 0 }, seen = [];
  V.vestaInit(s); assert.ok(s.vesta.next >= 5 + 60 && s.vesta.next <= 5 + 121);
  let prev = 'calm', starts = [];
  for (let h = 0; h < 24 * 420; h++) {
    s.day = 5 + Math.floor(h / 24); s.hour = h % 24;
    const id = V.vestaTick(s, (txt) => seen.push(txt));
    if (id !== prev) { if (id === 'A') starts.push(s.day); prev = id; }
  }
  assert.ok(starts.length >= 3, 'mehrere Ausbrüche in 420 Tagen');
  for (let i = 1; i < starts.length; i++) { const gap = starts[i] - starts[i - 1]; assert.ok(gap >= 60 && gap <= 140, `Abstand ${gap}`); }
  assert.ok(seen.some((t) => t.includes('bricht aus')) && seen.some((t) => t.includes('wieder ruhig')));
  // Reihenfolge innerhalb eines Ausbruchs
  const t = { day: 1, hour: 0, vesta: { next: 10, n: 0 } }, order = [];
  for (let h = 0; h < 24 * 30; h++) { t.day = 1 + Math.floor(h / 24); t.hour = h % 24; const p = V.vestaPhase(t).id; if (order.at(-1) !== p) order.push(p); }
  assert.deepEqual(order.slice(0, 6), ['calm', 'A', 'B', 'C', 'D', 'calm']);
});

test('Monte Vesta: Hafen während des Ausbruchs zu, beim Aufräumen halb, Besitz bleibt heil', async () => {
  const V = await import('../src/sim/vesta.js');
  const s = E.newGame(4); s.world = D.NAPOLI_WORLD; s.map = 'napoli'; s.port = { level: 1, trips: 0, kg: 0, dh: 0 }; s.inventory = 5000;
  const props = JSON.stringify([s.fields.length, s.upgrades, s.plots]);
  s.vesta = { next: s.day + 0.25, n: 0 }; s.hour = 12;
  assert.equal(V.vestaPortFactor(s), 0);
  s.vesta.next = s.day - 2.5; assert.equal(V.vestaPortFactor(s), 0.5);
  s.vesta.next = s.day - 8; assert.equal(V.vestaPortFactor(s), 1);
  // einen ganzen Ausbruch durchlaufen: Felder, Ausbauten und Grundstücke unverändert
  s.vesta = { next: s.day + 1, n: 0 }; s.cash = 1e9;
  for (let h = 0; h < 24 * 16; h++) E.tickHour(s);
  assert.ok(s.vesta.n === 1, "Ausbruch durchlaufen");
  assert.equal(JSON.stringify([s.fields.length, s.upgrades, s.plots]), props);
});

test('Monte Vesta: Lavaströme bleiben am Berg (nicht in Stadt, Weilern, Wasser)', async () => {
  M.setTheme('napoli');
  const F = await import('../src/world/vestaflow.js');
  for (let k = 0; k < 8; k++) {
    const fl = F.flowsOf(k); assert.ok(fl.length >= 2, `Ausbruch ${k}: ${fl.length} Ströme`);
    for (const f of fl) for (const [x, z] of f) {
      assert.equal(NPm.cityMask(x, z, M.riverX(z) + M.riverHalf(z)), 0, `Lava in der Stadt bei ${x | 0},${z | 0}`);
      assert.ok(NPm.vorMask(x, z) <= 0, `Lava im Weiler bei ${x | 0},${z | 0}`);
      assert.ok(!M.waterAt(x, z));
    }
  }
});

test('Stadtleben: Fahrspuren nur auf Straßen, nicht über Grundstücke, Club, Versandzentrum oder Wasser; Gassen zwischen Häusern', async () => {
  M.setTheme('napoli');
  const N = await import('../src/world/napolinet.js');
  const lanes = N.streetLanes(); assert.ok(lanes.length >= 15, `${lanes.length} Spuren`);
  const total = lanes.reduce((a, L) => a + N.lineLen(L), 0); assert.ok(total > 2500, `${total | 0} m Fahrbahn`);
  const rects = [M.VZSITE, D.CLUB];
  for (const L of lanes) for (const [x, z] of L) {
    assert.ok(N.drivable(x, z), `nicht befahrbar ${x},${z}`);
    assert.ok(!M.waterAt(x, z));
    for (const r of rects) assert.ok(!(x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1), `Spur auf Grundstück bei ${x},${z}`);
    for (const p of Object.values(D.PLOTS)) assert.ok(!(Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2), `Spur auf Zukauf-Grundstück bei ${x},${z}`);
    assert.ok(!(x > M.FARM.x0 && x < M.FARM.x1 && z > M.FARM.z0 && z < M.FARM.z1), 'Spur auf der Farm');
  }
  const P = NPm.LANDMARKS.piazza;
  for (const W of N.walkLines()) for (const [x, z] of W) { assert.ok(!M.waterAt(x, z), `Fußweg im Wasser ${x},${z}`); }
  for (const W of N.walkLines().filter((w) => w.length === 2 && w[0][0] === w[1][0])) for (let z = W[0][1]; z <= W[1][1]; z++) assert.ok(!(W[0][0] > P.x0 && W[0][0] < P.x1 && z > P.z0 && z < P.z1), 'Gasse über die Piazza');
});
