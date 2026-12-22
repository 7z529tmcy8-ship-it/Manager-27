import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/sim/data.js';
import * as E from '../src/sim/economy.js';
import * as I from '../src/sim/immo.js';
import { simHour } from '../src/sim/news.js';
import * as M from '../src/world/map.js';
import { STREETS } from '../src/world/paris.js';

M.setTheme('paris');
const start = () => { const s = I.startImmo(Object.assign(E.newGame(7), { world: I.IMMO_WORLD, map: 'paris' })); s.cash = 5e9; return s; };

test('Welt 12: eigene Welt auf der Paris-Karte, Häuser mit Adresse, Preis und Wohnungen', () => {
  const W = D.WORLDS[I.IMMO_WORLD]; assert.equal(W.id, 'immo'); assert.equal(W.theme, 'paris'); assert.ok(W.cost > D.WORLDS[D.PARIS_WORLD].cost);
  const B = I.immoBuildings(); assert.ok(B.length > 300);
  for (const b of B) { assert.ok(b.price > 0 && b.units >= 2 && b.street && b.block >= 0, b.id); assert.ok(!STREETS.some((s) => b.x > s[0] && b.x < s[2] && b.z > s[1] && b.z < s[3]), `${b.id} auf der Straße`); }
});

test('Welt 12: kaufen, vermieten, Einnahmen laufen stündlich, keine Plantage', () => {
  const s = start(), B = I.immoBuildings()[40];
  assert.equal(I.buyBuilding(s, B.id).ok, true); assert.equal(I.buyBuilding(s, B.id).ok, false, 'nicht doppelt');
  const cash = s.cash; for (let h = 0; h < 48; h++) simHour(s);
  assert.ok(s.cash > cash, 'Miete übersteigt Kosten'); assert.equal(s.fields.length, 0); assert.equal(s.day, 3);
  assert.ok(E.netWorth(s) > s.cash, 'Haus zählt zum Vermögen');
});

test('Welt 12: Umbauten dauern (Gerüst), steigern Miete und Wert; Nutzung und Penthouse brauchen Voraussetzungen', () => {
  const s = start(), B = I.immoBuildings().find((b) => b.floors >= 4) ?? I.immoBuildings()[10]; I.buyBuilding(s, B.id);
  const before = I.buildingStats(s, B).income, v0 = I.buildingValue(B, I.immoOf(s).b[B.id]);
  assert.equal(I.setUse(s, B.id, 'hotel').ok, false, 'Hotel braucht Fassade, Aufzug, Lobby');
  assert.equal(I.buildMod(s, B.id, 'penthouse').ok, false, 'Penthouse braucht Aufzug');
  assert.equal(I.buildMod(s, B.id, 'fassade').ok, true); assert.equal(I.buildingStats(s, B).income, 0, 'während der Bauzeit keine Miete');
  assert.equal(I.buildMod(s, B.id, 'balkone').ok, false, 'nur eine Baustelle pro Haus');
  const o = I.immoOf(s).b[B.id], seen = new Set();
  for (let h = 0; h < 24 * I.IMMO_MODS.fassade.days; h++) { if (o.work) seen.add(I.workPhase(o).phase); simHour(s); }
  assert.deepEqual([...seen], ['aufbau', 'arbeit', 'abbau'], 'Gerüst auf, Arbeiten, Gerüst ab');
  assert.ok(Object.values(I.IMMO_MODS).every((M) => M.days >= 2 && M.days <= 7), 'Bauzeit ein paar Tage');
  assert.deepEqual(o.mods, ['fassade']); assert.ok(I.buildingStats(s, B).income > before); assert.ok(I.buildingValue(B, o) > v0);
  for (const k of ['aufzug', 'lobby', 'penthouse']) { assert.equal(I.buildMod(s, B.id, k).ok, true, k); for (let h = 0; h < 24 * 7; h++) simHour(s); }
  assert.ok(o.mods.includes('penthouse')); assert.equal(I.buildingStats(s, B).units, B.units + 2, 'zwei Penthouse-Wohnungen dazu');
  const apts = I.apartments(s, B); assert.equal(apts.length, B.units + 2); assert.ok(apts.filter((a) => a.pent).every((a) => a.rent > apts[0].rent * 2), 'Penthouse teurer');
  assert.ok(apts.some((a) => a.tenant), 'Mieter mit Namen');
  assert.equal(I.setUse(s, B.id, 'hotel').ok, true); for (let h = 0; h < 24 * I.USE_DAYS; h++) simHour(s); assert.equal(o.use, 'hotel');
});

test('Welt 12: realistische Preise, festes Startgeld, alte Stände werden umgerechnet', () => {
  const P = I.immoBuildings().map((b) => b.price); assert.ok(Math.min(...P) >= 5e6 && Math.max(...P) <= 1.2e8, 'Häuser kosten Millionen');
  assert.ok(Math.min(...P) <= I.IMMO_START, 'mit dem Startgeld geht mindestens ein Haus');
  const s = start(), B = I.immoBuildings()[40]; I.buyBuilding(s, B.id); const st = I.buildingStats(s, B);
  assert.ok(st.rentMonth > 1e4 && st.rentMonth < 6e4, `Monatsmiete ${st.rentMonth}`);
  const pay = B.price / Math.max(1, st.profit); assert.ok(pay > 100 && pay < 400, `Amortisation ${pay.toFixed(0)} Tage`);
  const old = { immo: { b: { [B.id]: { lv: 4, use: 'wohnen', fill: 0.8 } }, rent: 100, care: 50, cond: 70, earned: 0, bought: 1 } };
  const o = I.immoOf(old).b[B.id]; assert.ok(o.mods.includes('penthouse') && o.mods.includes('aufzug'), 'Stufe 4 → Penthouse');
});

test('Welt 12: Regler – zu hohe Miete senkt die Auslastung, Instandhaltung hebt die Qualität', () => {
  const s = start(), B = I.immoBuildings()[5]; I.buyBuilding(s, B.id);
  I.setRent(s, 100); const a = I.buildingStats(s, B); I.setRent(s, 150); const b = I.buildingStats(s, B);
  assert.ok(b.occ < a.occ); I.setRent(s, 100);
  I.setCare(s, 100); for (let h = 0; h < 24 * 10; h++) simHour(s); const q1 = I.buildingStats(s, B).quality;
  I.setCare(s, 0); for (let h = 0; h < 24 * 10; h++) simHour(s); const q0 = I.buildingStats(s, B).quality;
  assert.ok(q1 > q0);
});

test('Welt 12: ganzer Block günstiger, Luxusviertel bringt Bonus, Verkauf', () => {
  const s = start(); s.cash = 1e12; const blk = I.immoBuildings()[0].block, H = I.blockHouses(blk);
  const full = H.reduce((a, b) => a + b.price, 0); assert.ok(I.blockPrice(s, blk) < full);
  assert.equal(I.buyBlock(s, blk).ok, true); assert.ok(H.every((b) => I.immoOf(s).b[b.id]));
  for (const b of H) I.immoOf(s).b[b.id].mods = ['fassade', 'balkone', 'aufzug', 'dach'];
  assert.equal(I.luxuryBlock(s, blk), true); assert.equal(I.buildingStats(s, H[0]).lux, true);
  const c = s.cash; assert.equal(I.sellBuilding(s, H[0].id).ok, true); assert.ok(s.cash > c);
});

import * as PO from '../src/sim/portal.js';
test('Logis-Portal: eröffnen, Bewerber kommen, Einzug füllt das Haus schneller als ohne Portal', () => {
  const run = (portal) => {
    const s = start(), B = I.immoBuildings()[20]; I.buyBuilding(s, B.id); I.immoOf(s).b[B.id].fill = 0.3;
    if (portal) { assert.equal(PO.openPortal(s).ok, true); PO.setChannel(s, 'metro', 80); PO.setAuto(s, true, 30); }
    for (let h = 0; h < 24 * 4; h++) simHour(s);
    return { s, fill: I.immoOf(s).b[B.id].fill };
  };
  const a = run(false), b = run(true);
  assert.ok(b.fill > a.fill + 0.05, `Portal füllt schneller (${a.fill.toFixed(2)} → ${b.fill.toFixed(2)})`);
  assert.ok(b.s.portal.stats.inq > 0 && b.s.portal.stats.moved > 0, 'Anfragen und Einzüge');
});

test('Logis-Portal: Bewerber von Hand annehmen, Ferienwohnung bringt mehr, Gäste bewerten', () => {
  const s = start(), B = I.immoBuildings()[30]; I.buyBuilding(s, B.id); PO.openPortal(s); PO.setAuto(s, false);
  I.immoOf(s).b[B.id].fill = 0.2;
  for (let h = 0; h < 48 && !s.portal.apps.length; h++) simHour(s);
  assert.ok(s.portal.apps.length > 0, 'Bewerbung da'); const f0 = I.immoOf(s).b[B.id].fill;
  assert.equal(PO.acceptApp(s, s.portal.apps[0].id).ok, true); assert.ok(I.immoOf(s).b[B.id].fill > f0);
  const before = I.buildingStats(s, B).income; assert.equal(PO.toggleFerien(s, B.id).ok, true);
  for (let h = 0; h < 48; h++) simHour(s);
  assert.ok(I.buildingStats(s, B).income > before, 'Ferienwohnung bringt mehr'); assert.ok(s.portal.reviews.length > 0, 'Gäste bewerten');
  assert.ok(PO.titleOf(s, B).length > 5); assert.ok(PO.features(I.immoOf(s).b[B.id]).includes('Parkett'));
});

test('Welt 12: große Ausbauten – Maisonette, Tiefgarage, Luxushotel mit Suiten, VIP nur im Club', () => {
  const s = start(); s.cash = 1e12; const B = I.immoBuildings().find((b) => b.floors >= 3 && b.units >= 6); I.buyBuilding(s, B.id);
  const o = I.immoOf(s).b[B.id], run = (k) => { assert.equal(I.buildMod(s, B.id, k).ok, true, k); for (let h = 0; h < 24 * 7; h++) simHour(s); assert.ok(o.mods.includes(k), k); };
  assert.ok(I.modBlock(B, o, 'luxus'), 'Luxus braucht Fassade und Aufzug'); assert.ok(I.modBlock(B, o, 'vip'), 'VIP nur im Club');
  for (const k of ['fassade', 'aufzug', 'lobby']) run(k);
  const a = I.buildingStats(s, B); run('maisonette'); const b = I.buildingStats(s, B);
  assert.ok(b.units < a.units && b.income > a.income, 'Maisonetten: weniger, aber teurere Wohnungen');
  assert.ok(I.apartments(s, B).some((x) => x.kind === 'mais'));
  run('garage'); assert.ok(I.buildingStats(s, B).extra > 0, 'Stellplätze bringen extra');
  run('luxus'); assert.ok(I.apartments(s, B)[0].name.startsWith('Luxusapartment'));
  assert.equal(I.setUse(s, B.id, 'hotel').ok, true); for (let h = 0; h < 24 * 3; h++) simHour(s);
  const h0 = I.buildingStats(s, B).income; run('suiten'); assert.ok(I.buildingStats(s, B).income > h0); assert.ok(I.suites(s, B).length >= 3, 'Suiten mit Namen');
});

test('Welt 12: Nachbarhäuser zusammenlegen – Passage, Halle, Wohnkomplex; Verkauf löst auf', () => {
  const s = start(); s.cash = 1e12;
  const pair = I.immoBuildings().map((b) => [b, I.neighbours(b)]).filter(([, n]) => n.length).slice(0, 40);
  assert.ok(pair.length > 20, 'Häuser haben Nachbarn');
  const [A, [nb]] = pair[0]; I.buyBuilding(s, A.id); assert.equal(I.buildComplex(s, A.id, 'passage').ok, false, 'braucht Nachbarn');
  I.buyBuilding(s, nb); const r = I.buildComplex(s, A.id, 'passage'); assert.equal(r.ok, true); assert.equal(r.n, 2);
  assert.equal(I.buildingStats(s, A).income, 0, 'Bauzeit');
  for (let h = 0; h < 24 * 7; h++) simHour(s);
  const o = I.immoOf(s).b[A.id]; assert.equal(o.use, 'passage'); assert.ok(I.cxOf(s, o)); assert.equal(I.setUse(s, A.id, 'hotel').ok, false, 'Nutzung fest');
  assert.ok(I.buildingStats(s, A).income > 0);
  I.sellBuilding(s, nb); assert.equal(o.cx, undefined, 'Komplex aufgelöst'); assert.equal(o.use, 'wohnen');
  const [C, [nc]] = pair.find(([b, n]) => b.id !== A.id && b.id !== nb && !n.includes(A.id) && !n.includes(nb)); I.buyBuilding(s, C.id); I.buyBuilding(s, nc);
  const before = I.buildingStats(s, C).rentMonth; assert.equal(I.buildComplex(s, C.id, 'komplex').ok, true); for (let h = 0; h < 24 * 6; h++) simHour(s);
  assert.ok(I.buildingStats(s, C).rentMonth > before, 'Wohnkomplex: mehr Miete');
});

test('Logis: Ferienwohnung mit Buchungskalender und Übernachtungspreis', () => {
  const s = start(), B = I.immoBuildings()[30]; I.buyBuilding(s, B.id); PO.openPortal(s); PO.toggleFerien(s, B.id);
  for (let h = 0; h < 20; h++) simHour(s);
  const F = PO.ferOf(s, B.id); assert.equal(F.cal.length, 30); assert.ok(F.cal.some((n) => n > 0), 'Buchungen im Kalender');
  const st = I.buildingStats(s, B); assert.ok(st.night > 500 && st.income > 0, `Preis ${st.night} DH/Nacht`);
  PO.setNightPrice(s, B.id, 190); const hi = I.buildingStats(s, B); assert.ok(hi.night > st.night && hi.target < st.target, 'teurer → weniger Buchungen');
  assert.ok(PO.monthName(s).length > 2); assert.ok(PO.houseRating(s, B.id).avg > 0);
});
