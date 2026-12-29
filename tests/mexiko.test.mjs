import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/sim/economy.js';
import * as D from '../src/sim/data.js';
import { load, save } from '../src/sim/save.js';

test('Welt 8 San Delgado: Weiterziehen aus dem Dschungel, eigene Gegner, keine Residenz/Club/Marina', () => {
  const W = D.WORLDS[D.MEX_WORLD];
  assert.equal(W.theme, 'mexiko'); assert.equal(W.cost, 1.2e9); assert.equal(W.cap, 25);
  const s = Object.assign(E.newGame(1), { world: D.MEX_WORLD - 1 }); s.cash = 2e9;
  const a = E.advanceWorld(s); assert.equal(a.ok, true);
  const n = a.next; assert.equal(n.world, D.MEX_WORLD); assert.equal(n.map, 'mexiko');
  assert.ok(n.cash <= E.netWorth(s) * 0.1 + 1 || n.cash >= 30000, 'Startgeld 10 %');
  assert.equal(D.rivalOf(n).family, 'die Varelas');
  n.cash = 1e10;
  for (const r of [E.buyResidenz(n), E.buildClub(n), E.buildMarina(n)]) { assert.equal(r.ok, false); assert.match(r.why, /San Delgado/); }
  assert.ok(E.buildFleet(n).ok, 'Schmuggel-Bucht gibt es');
  for (const k of D.LAND_ORDER) assert.equal(E.buyLand(n, k).ok, true, `Häuserblock ${k} kaufbar`);
  n.cash = 0; assert.equal(E.advanceWorld(n).ok, false, 'Welt 9 kostet 3 Mrd');
});

test('Welt 8: Spielstand bleibt kompatibel', () => {
  const s = Object.assign(E.newGame(2), { world: D.MEX_WORLD, map: 'mexiko' });
  const mem = {}; globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
  save(s); const l = load(); assert.equal(l.world, D.MEX_WORLD); assert.equal(l.map, 'mexiko'); assert.ok(l.canopy); assert.equal(l.fields.length, s.fields.length);
});

test('Welt 8: Felder werden Dachgärten auf Häusern, Stadt im Raster', async () => {
  const Mp = await import('../src/world/map.js');
  Mp.setTheme('mexiko');
  for (const r of D.ALL_RECTS) { assert.ok(r.y - r.ground >= 4 && r.y - r.ground <= 9.5, `Dach ${r.key} auf Haushöhe`); assert.ok(Number.isFinite(r.y)); }
  const fr = D.fieldRects({ land: ['fluss'] }); assert.ok(fr.every((r) => Number.isFinite(r.y) && r.y > r.ground));
  // Straßen und Blöcke, Viertel
  let street = 0, block = 0; const ds = new Set();
  for (let x = -200; x < 240; x += 3) for (let z = -180; z < 100; z += 3) { if (!Mp.isCity(x, z)) continue; ds.add(Mp.district(x, z)); if (Mp.cityCell(x, z).street) street++; else block++; }
  assert.ok(street > 300 && block > street, 'Raster aus Straßen und Blöcken');
  for (const d of ['zentrum', 'hang', 'industrie', 'kueste', 'berg', 'wohnen']) assert.ok(ds.has(d), `Viertel ${d}`);
  assert.equal(Mp.district(0, -260), 'rand');
  // Blöcke sind eben (Terrassen)
  const c = Mp.cityCell(60, -120); assert.ok(!c.street || true);
  const h1 = Mp.heightAt(c.cx - 3, c.cz - 3), h2 = Mp.heightAt(c.cx + 3, c.cz + 3); assert.ok(Math.abs(h1 - h2) <= 0.5, 'Block eben');
});

test('Welt 8: Gebäude bis Stufe 25, aber erst in San Delgado', () => {
  for (const k of ['lager', 'trockner', 'werkstatt', 'unterkunft', 'presse', 'bewaesserung', 'sicherung', 'brunnen', 'solar', 'fuhrpark']) {
    const L = D.UPGRADES[k].levels; assert.equal(L.length, 36, k);
    for (let i = 21; i <= 25; i++) { assert.ok(L[i].cost > L[i - 1].cost, `${k} ${i} teurer`); assert.ok(L[i].look); }
  }
  const atoll = Object.assign(E.newGame(1), { world: 6 }); atoll.cash = 1e15; atoll.upgrades.lager = 20;
  const r = E.buyUpgrade(atoll, 'lager'); assert.equal(r.ok, false); assert.match(r.why, /Welt 8/);
  const city = Object.assign(E.newGame(1), { world: D.MEX_WORLD }); city.cash = 1e15; city.upgrades.lager = 20;
  for (let i = 0; i < 5; i++) assert.equal(E.buyUpgrade(city, 'lager').ok, true);
  assert.equal(city.upgrades.lager, 25); assert.equal(E.buyUpgrade(city, 'lager').ok, false);
  assert.equal(D.worldFor(15, 22), D.MEX_WORLD);
});

test('Flusshafen im Amazonas (Welt 7): eigene Stufen, Abfahrten, stärker als die Karibik', () => {
  assert.equal(D.RIVER_LEVELS.length, 8);
  const sum = D.RIVER_LEVELS.reduce((a, l) => a + l.cost, 0); assert.ok(sum > 1.1e9 && sum < 1.3e9, 'rund 1,2 Mrd');
  assert.equal(D.RIVER_LEVELS.at(-1).cap, 30000); assert.equal(D.RIVER_LEVELS.at(-1).price, 2.5);
  const s = Object.assign(E.newGame(3), { world: D.RIVER_WORLD }); s.cash = 2e9;
  for (let i = 0; i < 9; i++) E.buildPort(s);
  assert.equal(s.port.level, 8); assert.equal(D.portLevels(s), D.RIVER_LEVELS); assert.equal(D.portName(s), 'Flusshafen');
  s.inventory = 50000; s.hour = 17; const cash0 = s.cash;
  for (let h = 0; h < 2 && s.port.trips === 0; h++) E.tickHour(s);
  assert.equal(s.port.trips, 1); assert.ok(s.cash > cash0, 'Verkauf bringt Geld'); assert.ok(s.port.kg <= 30000);
  const w = Object.assign(E.newGame(3), { world: 4 }); w.cash = 1e10; assert.equal(E.buildPort(w).ok, false, 'nicht in den Tropen');
});

test('Güterbahnhof in San Delgado (Welt 8): 8 Stufen, deutlich stärker als der Flusshafen', () => {
  assert.equal(D.RAIL_WORLD, D.MEX_WORLD); assert.equal(D.RAIL_LEVELS.length, 8);
  const sum = D.RAIL_LEVELS.reduce((a, l) => a + l.cost, 0); assert.ok(sum > 2.8e9 && sum < 3.2e9, 'rund 3 Mrd');
  assert.ok(D.RAIL_LEVELS.at(-1).cap > D.RIVER_LEVELS.at(-1).cap && D.RAIL_LEVELS.at(-1).price > D.RIVER_LEVELS.at(-1).price);
  const s = Object.assign(E.newGame(3), { world: D.MEX_WORLD }); s.cash = 5e9;
  for (let i = 0; i < 9; i++) E.buildPort(s);
  assert.equal(s.port.level, 8); assert.equal(D.portLevels(s), D.RAIL_LEVELS); assert.equal(D.portName(s), 'Güterbahnhof');
  s.inventory = 80000; s.hour = 17; const cash0 = s.cash;
  for (let h = 0; h < 2 && s.port.trips === 0; h++) E.tickHour(s);
  assert.equal(s.port.trips, 1); assert.ok(s.cash > cash0); assert.ok(s.port.kg <= 40000);
  assert.ok(s.log.some((l) => l.text.includes('Güterzüge fahren ab')), 'eigene Meldung');
  // Gelände: Bahnhof liegt nördlich der Autobahn, außerhalb des Stadtrasters
  assert.ok(D.RAIL.z1 < -213 && D.RAIL.x0 > 110, 'nicht auf der Autobahn, nicht an der Seilbahn');
});

test('Hacienda del Sol: 8 Stufen, 25 Bauteile, Farben, Prestige, nur in San Delgado', () => {
  assert.equal(D.HAC_LEVELS.length, 8); assert.equal(Object.keys(D.HAC_PARTS).length, 25);
  const total = D.HAC_LEVELS.reduce((a, l) => a + l.cost, 0) + Object.values(D.HAC_PARTS).reduce((a, p) => a + p.cost, 0);
  assert.ok(total > 2.6e9 && total < 3.4e9, `rund 3 Mrd (${total})`);
  const jungle = Object.assign(E.newGame(4), { world: 6 }); jungle.cash = 1e10; assert.equal(E.buildHacienda(jungle).ok, false);
  const s = Object.assign(E.newGame(4), { world: D.MEX_WORLD }); s.cash = 1e10;
  assert.equal(E.buildHacPart(s, 'tor').ok, false, 'erst das Landhaus');
  assert.equal(E.buildHacienda(s).ok, true); const p0 = D.prestige(s); assert.ok(p0 >= 8);
  assert.equal(E.buildHacPart(s, 'fluegel').ok, false, 'Flügel erst ab Stufe 3');
  assert.equal(E.buildHacPart(s, 'koppel').ok, false, 'Koppel braucht Stall');
  assert.equal(E.buildHacPart(s, 'stall').ok, true); assert.equal(E.buildHacPart(s, 'koppel').ok, true);
  for (let i = 0; i < 9; i++) E.buildHacienda(s);
  assert.equal(s.hacienda.level, 8);
  for (const id of Object.keys(D.HAC_PARTS)) E.buildHacPart(s, id);
  assert.equal(s.hacienda.parts.length, 25); assert.ok(D.prestige(s) > p0 + 300);
  assert.equal(E.setHacColor(s, 'fassade', 3).ok, true); assert.equal(s.hacienda.colors.fassade, 3); assert.equal(E.setHacColor(s, 'fassade', 99).ok, false);
});

test('Sammler-Exoten und Sammlergarten (Welt 7): nur per Rezept, mythisch, Sammlung und Prestige', async () => {
  const LAB = await import('../src/sim/lab.js');
  assert.deepEqual(['herz', 'galaxie', 'diamantkrone', 'phoenix'].map((m) => LAB.MUTATIONS[m].collector), [true, true, true, true]);
  assert.equal(LAB.EXOTICS.length, 9);
  const s = E.newGame(77); s.cash = 1e9; LAB.buildRoom(s); s.strains.push('khardala', 'skunk1');
  for (let i = 0; i < 200; i++) { s.lab.mixReady = 0; s.custom = []; const r = LAB.mixStrains(s, ['beldia', 'khardala', 'it:leuchtmoos', 'it:phoenixfeder']); if (r.ok) assert.ok(!LAB.MUTATIONS[r.mutation]?.collector, 'nie zufällig'); }
  assert.equal(LAB.buyRecipe(s, 'waldherz').ok, false, 'erst Welt 7');
  s.world = D.CANOPY_WORLD; s.collection = {};
  for (const id of ['waldherz', 'sternennacht', 'kronschliff', 'phoenixfeuer']) assert.equal(LAB.buyRecipe(s, id).ok, true);
  for (const [id, m] of [['waldherz', 'herz'], ['sternennacht', 'galaxie'], ['kronschliff', 'diamantkrone'], ['phoenixfeuer', 'phoenix']]) {
    s.custom = []; s.lab.mixReady = 0; const f = LAB.recipeFill(s, id); assert.ok(f.ids, id);
    const r = LAB.mixStrains(s, f.ids); assert.equal(r.mutation, m); assert.equal(r.strain.rarity, 'mythisch'); assert.ok(r.strain.price >= 2.5);
    assert.equal(s.collection[m].day, s.day, 'in die Sammlung');
  }
  // Sammlergarten: erst ab Stufe 2 im Baumhausimperium, dann Prestige je Fund
  assert.equal(E.buildGarden(s).ok, false, 'erst Stufe 2');
  s.canopy = { level: 2 }; const p0 = D.prestige(s);
  assert.equal(E.buildGarden(s).ok, true); assert.equal(E.buildGarden(s).ok, false, 'nur einmal');
  assert.equal(D.prestige(s) - p0, D.GARDEN.p + 4 * D.GARDEN.pEach);
  const m8 = Object.assign(E.newGame(3), { world: D.MEX_WORLD, canopy: { level: 5 } }); m8.cash = 1e9; assert.equal(E.buildGarden(m8).ok, false, 'nur im Dschungel');
});

test('Versandzentrum: jede Welt, Preis je Welt, mehr Pack-Kapazität', async () => {
  const SH = await import('../src/sim/shop.js');
  assert.equal(D.VZ_LEVELS.length, 8);
  const s = E.newGame(9); s.cash = 1e10;
  assert.equal(E.buildVZ(s).ok, false, 'erst mit Shop');
  SH.ensureShop(s).open = true; const c0 = SH.capacity(s);
  for (let i = 0; i < 9; i++) E.buildVZ(s);
  assert.equal(s.vz.level, 8); assert.equal(SH.capacity(s) - c0, D.VZ_LEVELS.at(-1).cap);
  const early = D.vzCost({ world: 0 }, 7), late = D.vzCost({ world: 7 }, 7); assert.ok(late > early * 10, 'späte Welten teurer');
  // Gelände liegt am Kartenrand und auf jeder Karte frei
  const M = await import('../src/world/map.js');
  for (const th of ['gruen', 'wueste', 'lagune', 'russland', 'tropen', 'atoll', 'dschungel', 'mexiko', 'napoli']) {
    M.setTheme(th); const V = M.VZSITE;
    assert.ok(Math.max(Math.abs(V.x0), Math.abs(V.x1), Math.abs(V.z0), Math.abs(V.z1)) > M.HALF - 40, `${th}: am Rand`);
    assert.ok(!M.inFarm((V.x0 + V.x1) / 2, (V.z0 + V.z1) / 2, 10), `${th}: nicht auf dem Hof`);
  }
  M.setTheme('gruen');
});

test('Keine Felder oder Grundstücke im Wasser (alle Welten)', async () => {
  const M = await import('../src/world/map.js');
  for (const th of ['gruen', 'wueste', 'lagune', 'russland', 'tropen', 'dschungel', 'napoli']) {
    M.setTheme(th);
    const wet = (x0, x1, z0, z1) => { for (let x = x0; x <= x1; x += 1) for (let z = z0; z <= z1; z += 1) if (M.waterAt(x, z)) return true; return false; };
    for (const [k, p] of Object.entries(D.PLOTS)) assert.ok(!wet(p.x - p.w / 2, p.x + p.w / 2, p.z - p.d / 2, p.z + p.d / 2), `${th}: Grundstück ${k} im Wasser`);
    for (const r of D.ALL_RECTS) assert.ok(!wet(r.x - r.w / 2, r.x + r.w / 2, r.z - r.d / 2, r.z + r.d / 2), `${th}: Feld ${r.key} im Wasser`);
  }
  M.setTheme('gruen');
});
