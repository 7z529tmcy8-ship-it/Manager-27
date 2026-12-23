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

import * as FV from '../src/sim/festevents.js';
import { simHour } from '../src/sim/news.js';
const withSite = () => { const s = start(); F.buyLot(s, 'ost'); F.buildPreset(s); return s; };
const stageId = (s) => FV.stagesOf(s)[0].id;

test('Festival: Künstlerpool (Underground bis Superstar), Gagen wachsen mit der Bekanntheit, Anforderungen', () => {
  assert.ok(FV.ARTISTS.length >= 20); assert.ok(Object.keys(FV.GENRES).length >= 5); assert.ok(['Yungpalo', 'c4rl', '234'].every((n) => FV.ARTISTS.some((a) => a.name === n)), 'Underground-Bubble dabei');
  const sorted = [...FV.ARTISTS].sort((a, b) => a.fame - b.fame); assert.ok(sorted.at(-1).fee > sorted[0].fee * 20, 'Superstar viel teurer');
  const s = withSite(), star = FV.ARTISTS.find((a) => a.fame >= 85 && a.needs.includes('bus'));
  assert.ok(/Tourbus/.test(FV.artistBlock(s, star, FV.stagesOf(s)[0]) ?? ''), 'Weltstar will einen Tourbus');
  const small = FV.ARTISTS.find((a) => a.name === '234'); assert.equal(FV.artistBlock(s, small, FV.stagesOf(s)[0]), null);
});

test('Festival: Prognose reagiert auf Preis, Werbung und Gelände; Konzert läuft durch und wird genau einmal abgerechnet', () => {
  const s = withSite(), P = FV.newPlan(s);
  P.genre = 'ug'; P.acts = [{ id: FV.ARTISTS.find((a) => a.name === 'Yungpalo').id, stage: stageId(s) }, { id: FV.ARTISTS.find((a) => a.name === 'c4rl').id, stage: stageId(s) }];
  const a = FV.forecast(s, P), cheap = FV.forecast(s, { ...P, price: 200 }), noAd = FV.forecast(s, { ...P, ad: 0 });
  assert.ok(cheap.demand > a.demand && noAd.demand < a.demand, 'Preis und Werbung wirken');
  assert.ok(a.visitors > 0 && a.income > 0 && a.costs > 0);
  const lim = FV.forecast(s, { ...P, limit: 500 }); assert.equal(lim.visitors, 500); assert.equal(lim.limitBy, 'Limit');
  const c0 = s.cash, r = FV.scheduleEvent(s, P); assert.equal(r.ok, true, r.why); assert.ok(s.cash < c0, 'Gagen sofort');
  const ev = r.ev, phases = new Set();
  for (let h = 0; h < 24 * 3 + 2; h++) { simHour(s); const L = FV.liveEvent(s); if (L) phases.add(L.phase); }
  assert.ok(['aufbau', 'anreise', 'einlass', 'live', 'finale', 'abbau'].every((p) => phases.has(p)), [...phases].join());
  assert.equal(ev.state, 'fertig'); const H = F.festOf(s).history; assert.equal(H.length, 1); assert.ok(H[0].visitors > 0 && H[0].stars >= 1);
  const cash = s.cash; for (let h = 0; h < 48; h++) simHour(s); assert.equal(F.festOf(s).history.length, 1, 'keine doppelte Abrechnung');
  assert.ok(F.festOf(s).reviews.length >= 3); void cash;
});

test('Festival: zu teuer und ohne Werbung → Verlust möglich; Marke erscheint', () => {
  const s = withSite(), P = FV.newPlan(s);
  P.acts = [{ id: FV.ARTISTS.find((a) => a.name === 'Kasimir1441').id, stage: stageId(s) }]; P.price = 2500; P.ad = 0; P.inDays = 1;
  assert.ok(FV.forecast(s, P).profit < 0, 'Verlust');
  FV.setBrand(s, { name: 'Nuit Rouge', c1: 0 }); assert.equal(FV.brandOf(s).name, 'NUIT ROUGE');
});

test('Fertige Festival-Anlagen in vier Preisklassen passen komplett aufs Gelände', async () => {
  const F = await import('../src/sim/festival.js'), E = await import('../src/sim/economy.js'), I = await import('../src/sim/immo.js');
  let last = -1;
  for (const id of F.PRESET_ORDER) {
    const s = I.startImmo(Object.assign(E.newGame(3), { world: I.IMMO_WORLD, map: 'paris' })); s.cash = 1e10;
    F.buyLot(s, 'ost'); if (F.FEST_PRESETS[id].lots.includes('west')) F.buyLot(s, 'west');
    const c = F.presetCost(id); assert.ok(c > last, `${id} teurer als die vorige`); last = c;
    const st = F.presetStats(s, id); assert.equal(st.n, st.of, `${id}: alles passt`);
    const r = F.buildPreset(s, id); assert.ok(r.ok && r.n === F.FEST_PRESETS[id].items.length, `${id}: ${r.why ?? r.n}`);
  }
  const s = I.startImmo(Object.assign(E.newGame(3), { world: I.IMMO_WORLD, map: 'paris' })); s.cash = 1e10; F.buyLot(s, 'ost');
  assert.equal(F.buildPreset(s, 'mega').ok, false, 'Mega braucht beide Höfe');
  assert.ok(F.presetCost('hinterhof') < 3e6, 'Einstieg günstig');
});
