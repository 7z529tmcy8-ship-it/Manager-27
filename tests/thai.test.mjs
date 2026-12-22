// Welt 9 Koh Sawan (Thailand): Daten, Inseln, Grundstücke auf den Terrassen, nichts im Wasser
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/sim/data.js';
import * as E from '../src/sim/economy.js';

test('Welt 9 Daten: Koh Sawan, Stufe 30, 3 Mrd, eigene Ortsnamen und Gegner', () => {
  const W = D.WORLDS[D.THAI_WORLD];
  assert.equal(W.theme, 'thai'); assert.equal(W.cap, 30); assert.equal(W.cost, 3e9); assert.equal(W.town, 'Koh Sawan');
  assert.equal(D.WORLDS.length, 12);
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
  for (const r of M.ROADS) for (const q of [r.p[0], r.p.at(-1)]) if (Math.abs(q[0]) < M.HALF - 5) assert.equal(M.waterAt(q[0], q[1]), null, `Straßenende ${q} im Wasser`);   // Festlandbrücke führt aus der Karte
  // Kalkfelsen (eigene Modelle) stehen abseits der Spielflächen
  for (const [x, z, rr] of M.THAI.karst) {
    assert.equal(M.waterAt(x, z), null, `Fuß des Kalkfelsens bei ${x},${z} blockiert Boote`);
    assert.ok(M.protDist(x, z) > rr + 4, `Kalkfelsen bei ${x},${z} steht nicht auf einer Spielfläche`);
  }
});

test('Weiterziehen von San Delgado nach Koh Sawan, danach Terra Grande als letzte Welt', () => {
  const s = Object.assign(E.newGame(1), { world: D.MEX_WORLD }); s.cash = 4e9;
  const a = E.advanceWorld(s); assert.equal(a.ok, true);
  assert.equal(a.next.world, D.THAI_WORLD); assert.equal(a.next.map, 'thai');
  a.next.cash = 2e10; const b = E.advanceWorld(a.next); assert.equal(b.ok, true); assert.equal(b.next.world, D.TERRA_WORLD); assert.equal(b.next.map, 'terra');
  b.next.cash = 1e14; const c = E.advanceWorld(b.next); assert.equal(c.ok, true, 'danach die Bonuswelt'); assert.equal(c.next.map, 'paris');
  c.next.cash = 1e15; const d = E.advanceWorld(c.next); assert.equal(d.ok, true, 'danach Welt 12 A New Life'); assert.equal(d.next.world, 11); assert.equal(d.next.fields.length, 0, 'keine Plantage mehr');
  d.next.cash = 1e16; assert.equal(E.advanceWorld(d.next).ok, false, 'letzte Welt');
});

test('Stufen 26–30 nur auf Koh Sawan, mit eigener Optik-Beschreibung', () => {
  for (const k of ['lager', 'trockner', 'werkstatt', 'unterkunft', 'presse', 'bewaesserung', 'sicherung', 'brunnen', 'solar', 'fuhrpark']) {
    const L = D.UPGRADES[k].levels; assert.equal(L.length, 36, k);
    for (let i = 26; i <= 30; i++) { assert.ok(L[i].cost > L[i - 1].cost, `${k} ${i} teurer`); assert.ok(L[i].look, `${k} ${i} hat Optik`); }
  }
  const city = Object.assign(E.newGame(1), { world: D.MEX_WORLD }); city.cash = 1e16; city.upgrades.lager = 25;
  const r = E.buyUpgrade(city, 'lager'); assert.equal(r.ok, false); assert.match(r.why, /Welt 9/);
  const thai = Object.assign(E.newGame(1), { world: D.THAI_WORLD }); thai.cash = 1e16; thai.upgrades.lager = 25;
  for (let i = 0; i < 5; i++) assert.equal(E.buyUpgrade(thai, 'lager').ok, true);
  assert.equal(thai.upgrades.lager, 30); assert.equal(E.buyUpgrade(thai, 'lager').ok, false);
});

test('Thai-Hofgebäude bleiben in ihrem Bauplatz (alle Stufen)', async () => {
  const { VB } = await import('../src/world/voxel.js');
  const { thaiBuilding, THAI_LOTS } = await import('../src/world/thaibase.js');
  for (const [id, lot] of Object.entries(THAI_LOTS)) for (const L of id === 'haus' ? [0, 1, 2, 3] : [0, 1, 3, 5, 8, 12, 15, 18, 21, 25, 26, 27, 28, 29, 30]) {
    const b = new VB(); thaiBuilding(b, id, 2, L);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const P of Object.values(b.parts)) for (let i = 0; i < P.pos.length; i += 3) { x0 = Math.min(x0, P.pos[i]); x1 = Math.max(x1, P.pos[i]); z0 = Math.min(z0, P.pos[i + 2]); z1 = Math.max(z1, P.pos[i + 2]); }
    const tol = 1.6;   // Dachüberstände
    assert.ok(x0 > lot.cx - lot.W / 2 - tol && x1 < lot.cx + lot.W / 2 + tol && z0 > lot.cz - lot.D / 2 - tol && z1 < lot.cz + lot.D / 2 + tol, `${id} Stufe ${L} ragt aus dem Bauplatz: ${[x0, z0, x1, z1].map((v) => v.toFixed(1))}`);
  }
});

test('Lkw-Terminal: 8 Stufen nur auf Koh Sawan, Kolonne fährt mit Ware ab', () => {
  assert.equal(D.TRUCK_LEVELS.length, 8);
  for (let i = 1; i < 8; i++) { assert.ok(D.TRUCK_LEVELS[i].cost > D.TRUCK_LEVELS[i - 1].cost); assert.ok(D.TRUCK_LEVELS[i].cap > D.TRUCK_LEVELS[i - 1].cap); }
  const s = Object.assign(E.newGame(1), { world: D.THAI_WORLD }); s.cash = 1e10;
  assert.equal(D.portName(s), 'Lkw-Terminal'); assert.equal(D.portLevels(s), D.TRUCK_LEVELS);
  assert.equal(E.buildPort(s).ok, true); assert.equal(s.port.level, 1);
});

test('Mauern: Bach auf der Terrasseninsel bleibt frei (kein Zwischenstück über Wasserläufe)', async () => {
  const M = await import('../src/world/map.js'); M.setTheme('thai');
  const { estateLayout } = await import('../src/world/farm.js');
  const s = E.newGame(1); s.world = D.THAI_WORLD; s.plots = { feigenhof: { type: 'farm', level: 1 }, kueste: { type: 'farm', level: 1 } };
  const lay = estateLayout(s);
  assert.ok(!lay.regs.some((r) => r.link && r.id.includes('feigenhof') && r.id.includes('kueste')), 'kein Mauer-Zwischenstück über den Bach');
  assert.ok(M.channelAt(201, -100));
});
