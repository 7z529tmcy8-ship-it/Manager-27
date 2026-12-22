import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/sim/economy.js';
import * as I from '../src/sim/immo.js';
import * as F from '../src/sim/festival.js';
import * as M from '../src/world/map.js';
import { FEST, STREETS, parisStreet } from '../src/world/paris.js';

M.setTheme('paris');
const start = () => { const s = I.startImmo(Object.assign(E.newGame(7), { world: I.IMMO_WORLD, map: 'paris' })); s.cash = 5e9; return s; };

test('Festivalgelände: frei von Häusern und Straßen, Häuser-IDs bleiben', () => {
  const H = I.immoBuildings(); assert.equal(H.at(-1).id, `h${H.length - 1}`, 'IDs ohne Lücke');
  const [x0, z0, x1, z1] = FEST.r;
  assert.ok(!H.some((b) => b.r[0] < x1 && b.r[2] > x0 && b.r[1] < z1 && b.r[3] > z0), 'kein Haus auf dem Gelände');
  for (let x = x0 + 1; x < x1; x += 3) for (let z = z0 + 1; z < z1; z += 3) assert.ok(!parisStreet(x, z), `Straße bei ${x}/${z}`);
  for (const g of FEST.gates) assert.ok(g.f === 'n' ? parisStreet(g.x, g.z - 2) : parisStreet(g.x - 2, g.z), 'Tor liegt an einer Straße');
});

test('Festival: Gelände kaufen, bauen, drehen, verschieben, kopieren, einfärben, verkaufen, rückgängig', () => {
  const s = start();
  assert.equal(F.placeItem(s, 'contbar', 230, 250).ok, false, 'ohne Gelände nichts');
  assert.equal(F.buyLot(s, 'west').ok, false, 'erst Ost'); assert.equal(F.buyLot(s, 'ost').ok, true);
  const c0 = s.cash, r = F.placeItem(s, 'contbar', 230, 250, 0); assert.equal(r.ok, true); assert.ok(s.cash < c0);
  assert.equal(F.placeItem(s, 'truck', 230, 250).ok, false, 'Überschneidung');
  assert.equal(F.placeItem(s, 'contbar', 150, 250).ok, false, 'Westteil gehört noch nicht');
  assert.equal(F.placeItem(s, 'contbar', 272, 255).ok, false, 'Kesselhaus steht dort');
  const id = r.it.id;
  assert.equal(F.rotateItem(s, id).ok, true); assert.equal(F.festOf(s).items[0].r, 1);
  assert.equal(F.moveItem(s, id, 225, 245).ok, true);
  assert.equal(F.copyItem(s, id).ok, true); assert.equal(F.festOf(s).items.length, 2);
  assert.equal(F.setItem(s, id, { c: 3 }).ok, true);
  const n = s.cash; assert.equal(F.undo(s).ok, true); assert.equal(F.festOf(s).items[0].c, 0, 'Farbe zurück');
  assert.equal(F.undo(s).ok, true); assert.equal(F.festOf(s).items.length, 1, 'Kopie zurück'); assert.ok(s.cash > n, 'Geld zurück');
  const v = F.sellItem(s, id); assert.equal(v.ok, true); assert.equal(F.festOf(s).items.length, 0);
  assert.equal(F.undo(s).ok, true); assert.equal(F.festOf(s).items.length, 1, 'Verkauf zurückgenommen');
  assert.ok(F.placeItem(s, 'f_holz', 225, 245).ok, 'Boden unter Bauteilen erlaubt');
});

test('Festival: Wege dürfen nicht versperrt werden, Plattformen tragen Lounges', () => {
  const s = start(); F.buyLot(s, 'ost');
  // Wand aus Absperrungen quer über das Gelände: die letzte schließt den Weg zur Bar ab
  assert.equal(F.placeItem(s, 'contbar', 250, 270, 0).ok, true);
  let blocked = null;
  for (let x = 203; x < 266; x += 6) { const r = F.placeItem(s, 'fence', x, 260, 0); assert.equal(r.ok, true, r.why); }
  for (const x of [266.5, 267.5]) { const r = F.placeItem(s, 'lamp', x, 260.5, 0); if (!r.ok) { blocked = r.why; break; } }
  assert.ok(blocked && /Weg|kommt kein/.test(blocked), `Weg geschützt: ${blocked}`);
  const d = F.placeItem(s, 'vipdeck', 215, 245, 0); assert.equal(d.ok, true);
  const l = F.placeItem(s, 'lounge', 215, 245, 0); assert.equal(l.ok, true, l.why); assert.ok(F.baseY(s, l.it) > 1, 'Lounge steht oben');
});

test('Festival: Beispielanlage passt komplett auf den Kesselhof', () => {
  const s = start(); F.buyLot(s, 'ost'); const r = F.buildPreset(s);
  assert.equal(r.ok, true); assert.equal(r.n, F.FEST_PRESET.length, `gebaut ${r.n} von ${F.FEST_PRESET.length}`);
  const st = F.festStats(s); assert.equal(st.stages, 1); assert.ok(st.cap > 2000 && st.show > 50 && st.bars > 10 && st.vip > 40, JSON.stringify(st));
  assert.ok(STREETS.length > 10);
});
