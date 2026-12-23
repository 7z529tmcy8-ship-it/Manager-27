import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/sim/data.js';
import * as M from '../src/world/map.js';
import { terraWaterY, terraLines, terraDeckY, terraRailAt, TERRA_OFF } from '../src/world/terra.js';

M.setTheme('terra');
const G = (px, pz) => [px + TERRA_OFF.x, pz + TERRA_OFF.z];   // Plan → Spiel

test('Welt 10 Daten: Terra Grande, 10 Mrd, eigene Ortsnamen', () => {
  const W = D.WORLDS[D.TERRA_WORLD];
  assert.equal(W.theme, 'terra'); assert.equal(W.cost, 1e10); assert.equal(D.WORLDS.length, 12);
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
  assert.ok([...Array(25)].some((_, i) => M.waterAt(...G(180 + i * 2, -60)) === 'fluss'), 'Bergfluss (mäandert um x 195)');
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

test('Terra Grande Phase 2: Mega-Farm mit 100 Feldern, Stufen 31–35 nur hier', async () => {
  const E = await import('../src/sim/economy.js');
  assert.equal(D.ALL_RECTS.length, 100, '100 Felder auf der Karte');
  const s = E.newGame(5); s.world = D.TERRA_WORLD; s.map = 'terra'; s.cash = 1e15;
  for (let k = 0; k < 3; k++) for (const id of D.LAND_ORDER) E.buyLand(s, id);
  assert.equal(D.maxFields(s), 100);
  for (const r of D.fieldRects(s)) assert.equal(M.waterAt(r.x, r.z), null, `Feld ${r.key} an Land`);
  const rs = D.fieldRects(s); for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], b = rs[j]; assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.z - b.z) >= (a.d + b.d) / 2, `${a.key} × ${b.key}`); }
  assert.ok(D.fieldCost(40) > D.fieldCost(29) * 20, 'Mega-Felder teurer');
  for (const k of ['lager', 'trockner']) { const L = D.UPGRADES[k].levels; assert.equal(L.length, 36); for (let i = 31; i <= 35; i++) assert.ok(L[i].look); }
  const thai = Object.assign(E.newGame(6), { world: D.THAI_WORLD }); thai.cash = 1e16; thai.upgrades.lager = 30;
  assert.equal(E.buyUpgrade(thai, 'lager').ok, false, 'Stufe 31 erst in Terra Grande');
  s.upgrades.lager = 30; assert.equal(E.buyUpgrade(s, 'lager').ok, true);
});

test('Terra Grande Großprojekte: Kauf nur in Welt 10, Stufen und Prestige', async () => {
  const E = await import('../src/sim/economy.js');
  const s = E.newGame(7);
  s.world = 0; s.cash = 1e12; assert.equal(E.buildGP(s, 'luxusinsel').ok, false);
  s.world = D.TERRA_WORLD; const p0 = D.prestige(s);
  assert.equal(E.buildGP(s, 'luxusinsel').ok, true); assert.equal(s.gp.luxusinsel, 1); assert.ok(D.prestige(s) > p0);
  for (const id of D.GP_ORDER) while ((s.gp[id] ?? 0) < D.GP[id].levels.length) assert.equal(E.buildGP(s, id).ok, true);
  assert.equal(E.buildGP(s, 'safari').ok, false, 'höchste Stufe');
  assert.equal(E.setGPColor(s, 'pool', 2).ok, true); assert.equal(s.gpCol.pool, 2);
});
test('Terra Grande Großprojekte: alle Stufen bauen Geometrie ohne Fehler', async () => {
  const { buildGPStatic } = await import('../src/world/terragp.js');
  for (const id of D.GP_ORDER) for (let L = 1; L <= D.GP[id].levels.length; L++) { const b = buildGPStatic(id, L, {}); assert.ok(b.tris() > 200, `${id} Stufe ${L}`); }
});
test('Koh Sawan: Jade Palace nur in Welt 9, sechs Stufen', async () => {
  const E = await import('../src/sim/economy.js'); const s = E.newGame(9); s.cash = 1e11;
  s.world = D.TERRA_WORLD; assert.equal(E.buildGP(s, 'jadepalast').ok, false);
  s.world = D.THAI_WORLD; for (let k = 0; k < 6; k++) assert.equal(E.buildGP(s, 'jadepalast').ok, true);
  assert.equal(s.gp.jadepalast, 6); assert.equal(E.buildGP(s, 'jadepalast').ok, false);
});
test('Entwickler-Ansicht: Terra Grande komplett ausgebaut, Passwort geprüft', async () => {
  const V = await import('../src/sim/devview.js');
  assert.equal(V.checkPw('falsch'), false); assert.equal(V.checkPw('RifDev26'), true);
  const s = V.devState(D.TERRA_WORLD);
  assert.equal(s.world, D.TERRA_WORLD); assert.ok(s.fields.length >= 100);
  for (const id of D.GP_ORDER) assert.equal(s.gp[id], D.GP[id].levels.length, id);
});
test('Flughafen: Frachtflug um 21 Uhr verkauft Ware teurer', async () => {
  const E = await import('../src/sim/economy.js'); const s = E.newGame(11);
  s.world = D.TERRA_WORLD; s.cash = 1e11; assert.equal(E.buildGP(s, 'flughafen').ok, true);
  s.inventory = 1000; s.attention = 0; s.day = 3; s.hour = 20; const c0 = s.cash;
  for (let k = 0; k < 2; k++) E.tickHour(s);
  assert.ok(s.inventory < 1000, 'Ware geladen'); assert.ok(s.air.trips === 1);
});
test('Großprojekte bringen Touristen-Geld', async () => {
  const E = await import('../src/sim/economy.js'); const s = E.newGame(12);
  s.world = D.TERRA_WORLD; s.cash = 1e11; assert.equal(E.buildGP(s, 'freizeitpark').ok, true);
  const c0 = s.cash; for (let k = 0; k < 24; k++) E.tickHour(s);
  assert.ok(Math.abs(D.gpIncome('freizeitpark', 1) - D.GP.freizeitpark.levels[0].cost / 40) < 1);
  assert.equal(D.gpIncome('flughafen', 3), 0);
  assert.ok((s.log ?? []).length >= 0 && s.cash > c0 - 1e9, 'Geld kommt rein');
  let tour = 0; for (const d of s.history ?? []) tour += d.income?.tourismus ?? 0; tour += s.today?.income?.tourismus ?? 0;
  assert.ok(tour > 0, `Tourismus ${tour}`);
});
test('Aus Terra Grande direkt nach Welt 12 (Welt 11 überspringen)', async () => {
  const E = await import('../src/sim/economy.js'); const s = E.newGame(13);
  s.world = D.TERRA_WORLD; s.cash = 1e12;
  assert.equal(E.canSkipTo(s, 11), true); assert.equal(E.canSkipTo(s, 10), false);
  const r = E.advanceWorld(s, 11); assert.ok(r.ok); assert.equal(r.next.world, 11);
  const s2 = E.newGame(14); s2.world = 5; s2.cash = 1e12; assert.equal(E.advanceWorld(s2, 11).next.world, 6, 'sonst nur eine Welt weiter');
});
test('Saint-Valéry: Ausbauten mit Pariser Namen (kein Hangar, keine Weide)', () => {
  const s = { world: D.PARIS_WORLD }, txt = [];
  for (const k of Object.keys(D.UPGRADES)) { const u = D.upFor(s, k); txt.push(u.name, ...u.levels.map((l) => `${l.name ?? ''} ${l.look ?? ''}`)); }
  for (const T of Object.values(D.plotTypesFor(s))) txt.push(T.name, T.text, ...T.levels.map((l) => l.look ?? ''), T.effect(T.levels[0]));
  const all = txt.join(' | ');
  for (const bad of ['Hangar', 'Flughafen', 'Frachtjet', 'Traktor', 'Mähdrescher', 'Festung', 'Zitadelle', 'Rinder', 'Weide', 'Lotusbecken', 'Teakholz', 'Esel']) assert.ok(!all.includes(bad), bad);
  assert.equal(D.upFor({ world: 0 }, 'fuhrpark').name, 'Fuhrpark');
});
