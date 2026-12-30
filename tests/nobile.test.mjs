// Terra Nobile: Spiellogik (Weinlese, Trüffel, Verkauf, Rebschule, Weltwechsel) ohne Browser prüfen.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../nobile/src/sim/sim.js';
import * as RS from '../nobile/src/sim/rebschule.js';
import { WORLDS, GRAPES, TRUFFLES, UPGRADES, PLOTS, upgCost, HOUR_SEC } from '../nobile/src/sim/data.js';

const runDays = (s, days) => { const ev = []; for (let i = 0; i < days * 24; i++) ev.push(...S.tick(s)); return ev; };

test('Neues Spiel: Startwerte und zwei bepflanzte Lagen', () => {
  const s = S.newGame(0);
  assert.equal(s.world, 0); assert.equal(s.cash, 30000);
  assert.deepEqual(Object.keys(s.plots).sort(), ['v1', 'v2']);
  assert.equal(s.upg.haus, 1); assert.equal(s.upg.keller, 1);
  assert.ok(s.offers.length >= 1);
  assert.ok(HOUR_SEC > 0);
});

test('Daten: jede Stufe hat 10 Namen, Lagen liegen in der Karte, Sorten sind vollständig', () => {
  for (const [id, u] of Object.entries(UPGRADES)) { assert.equal(u.steps.length, 10, id); assert.ok(upgCost(id, 1) > upgCost(id, 0)); }
  for (const w of WORLDS) {
    for (const g of w.grapes) assert.ok(GRAPES[g], g);
    for (const t of w.truffles) assert.ok(TRUFFLES[t], t);
    for (const p of PLOTS[w.id]) { const [x0, z0, x1, z1] = p.r; assert.ok(x0 < x1 && z0 < z1 && Math.abs(x0) <= 160 && Math.abs(z1) <= 160, p.id); }
  }
});

test('Weinlese läuft automatisch und füllt den Keller', () => {
  const s = S.newGame(0); s.ageRule = 'alle';
  const ev = runDays(s, 9);   // März bis Oktober
  assert.ok(ev.some((e) => e.t === 'leseStart'), 'Lese hat begonnen');
  assert.ok(ev.some((e) => e.t === 'leseEnde'), 'Lese ist fertig');
  assert.ok(s.cellar.length >= 2);
  for (const c of s.cellar) { assert.ok(c.bottles > 0); assert.ok(c.pts >= 70 && c.pts <= 100, `${c.pts}`); }
});

test('Verkauf bringt Geld, ohne dass man tippen muss', () => {
  const s = S.newGame(0); const start = s.cash;
  runDays(s, 14);
  assert.ok(s.stats.bottles > 0, 'Flaschen verkauft');
  assert.ok(s.life.revenue > 0);
  assert.ok(Number.isFinite(s.cash));
  assert.ok(s.cash > start * 0.3);
});

test('Ausbau und Grenzen: Welt 1 endet bei Stufe 5', () => {
  const s = S.newGame(0); s.cash = 1e9;
  for (let i = 0; i < 8; i++) S.buyUpgrade(s, 'kelter');
  assert.equal(s.upg.kelter, 5);
  assert.equal(S.buyUpgrade(s, 'kelter').ok, false);
  const before = S.cellarCap(s); S.buyUpgrade(s, 'keller'); assert.ok(S.cellarCap(s) > before);
});

test('Trüffel: Hain kaufen, Hunde finden Trüffel, Markt versteigert sie', () => {
  const s = S.newGame(0); s.cash = 1e7; s.day = 2;
  assert.equal(S.buyPlot(s, 't1', 'sommer').ok, true);
  S.buyUpgrade(s, 'hunde'); S.buyUpgrade(s, 'hunde');
  s.plots.t1.age = 30;
  const ev = runDays(s, 6);   // Mai bis August = Sommertrüffel
  assert.ok(ev.some((e) => e.t === 'fund'), 'Fund');
  assert.ok(ev.some((e) => e.t === 'markt'), 'Markt');
  assert.ok(s.stats.truffleKg > 0);
});

test('Rebschule: Kreuzung erzeugt eine eigene Sorte mit Eltern und gültigen Werten', () => {
  const s = S.newGame(0); s.cash = 1e7; s.upg.rebschule = 3;
  let made = 0;
  for (let i = 0; i < 12; i++) {
    const r = RS.cross(s, 'vermentino', 'rossese', ['honig']);
    assert.equal(r.ok, true);
    if (r.grape) { made++; const g = r.grape; assert.equal(g.parents.length, 2); assert.ok(g.yield > 0 && g.price > 0 && g.peak >= 1); assert.ok(s.grapes.includes(g.id)); assert.ok(['weiss', 'rot', 'rose'].includes(g.type)); }
  }
  assert.ok(made > 0);
  assert.equal(RS.cross(s, 'vermentino', 'vermentino', []).ok, false);
  // eigene Sorte pflanzen und wieder löschen
  const own = s.own[0]; assert.equal(S.replant(s, 'v1', own.id).ok, true);
  assert.equal(RS.deleteOwn(s, own.id).ok, false, 'gepflanzte Sorte bleibt');
});

test('Rebschule: Trüffel-Sporen mit Mondstaub ergeben Mondtrüffel', () => {
  const s = S.newGame(0); s.cash = 1e8; s.upg.rebschule = 5;
  let got = null; for (let i = 0; i < 20 && !got; i++) { const r = RS.crossTruffle(s, 'sommer', ['mondstaub']); if (r.truffle) got = r.truffle; }
  assert.ok(got); assert.match(got.name, /Mondtrüffel/); assert.ok(got.price > TRUFFLES.sommer.price);
});

test('Weltwechsel: Côte des Lavandes, eigene Sorten bleiben', () => {
  const s = S.newGame(0); s.cash = 5e6; s.upg.rebschule = 1;
  RS.cross(s, 'vermentino', 'moscato', []);
  const own = s.own.length;
  assert.equal(S.canMove(s), true);
  const n = S.moveWorld(s);
  assert.equal(n.world, 1); assert.equal(WORLDS[n.world].id, 'lavandes');
  assert.equal(n.own.length, own);
  assert.ok(n.cash < 5e6 && n.cash >= 0);
  runDays(n, 12); assert.ok(Number.isFinite(n.cash));
});

test('Speichern und Laden', () => {
  const mem = new Map(); const st = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const s = S.newGame(0); runDays(s, 3); S.save(s, st);
  const l = S.load(st); assert.equal(l.day, s.day); assert.equal(l.cash, s.cash);
  assert.notEqual(S.SAVE_KEY, 'rif-empire-v1');
});
