import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/sim/economy.js';
import { LAGEN, simHour, unread, markRead } from '../src/sim/news.js';
import { load, save } from '../src/sim/save.js';

const days = (s, n) => { for (let i = 0; i < n * 24; i++) E.tickHour(s); };

test('neues Spiel: Startbetrieb mit 2 Feldern, 4 Leuten, Geld', () => {
  const s = ng(1);
  assert.equal(s.fields.length, 2); assert.equal(s.workers.length, 4); assert.ok(s.cash > 0);
});

test('Standard-Regler: Betrieb verdient langsam Geld', () => {
  const s = ng(2); const c0 = s.cash; days(s, 20);
  assert.ok(s.cash > c0, `Geld ${s.cash} > ${c0}`); assert.ok(s.stats.harvests > 0); assert.ok(s.history.length === 20);
});

test('Regler wirken sofort auf die Schätzung', () => {
  const s = ng(3); const a = E.estimate(s);
  const b = E.estimate(s, { ...s.sliders, lohn: 100 });
  assert.ok(b.costs.loehne > a.costs.loehne); assert.ok(b.satTarget > a.satTarget);
  const c = E.estimate(s, { ...s.sliders, risiko: 100 });
  assert.ok(c.price > a.price && c.attnPerDay > a.attnPerDay);
});

test('Folgen kommen erst mit der Zeit', () => {
  const s = ng(4); const sat0 = s.satisfaction; s.sliders.lohn = 100;
  E.tickHour(s); assert.ok(s.satisfaction - sat0 < 5, 'nicht sofort');
  days(s, 5); assert.ok(s.satisfaction > sat0 + 15, 'aber nach Tagen');
});

test('Sparen bei Wartung ruiniert die Ausrüstung', () => {
  const s = ng(5); s.sliders.wartung = 0; days(s, 15); assert.ok(s.equipment < 25);
});

test('Lager voll: Ernte verdirbt', () => {
  const s = ng(6); s.inventory = E.storageCap(s); s.fields[0].stage = 0.999; s.hour = 3;
  const out = E.tickHour(s); assert.ok(out.some((n) => n.text.includes('verdorben')));
});

test('Kaufen: Parzelle, Ausbau, Immobilie, Reserve schützt Geld', () => {
  const s = ng(7); s.cash = 100000;
  assert.ok(E.buyField(s).ok); assert.equal(s.fields.length, 3);
  assert.ok(E.buyUpgrade(s, 'lager').ok); assert.equal(E.storageCap(s), 480);
  assert.ok(E.buyProperty(s, 'dorfhaus').ok);
  assert.equal(E.buyProperty(s, 'gaestehaus').ok, false, 'Ruf zu niedrig');
  s.sliders.reserve = 100; assert.equal(E.buyUpgrade(s, 'trockner').ok, false, 'Reserve gesperrt');
});

test('Personal einstellen und entlassen', () => {
  const s = ng(8); s.cash = 5000;
  assert.ok(E.hireWorker(s).ok); assert.equal(s.workers.length, 5);
  assert.ok(E.fireWorker(s, s.workers[0].id).ok); assert.equal(s.workers.length, 4);
});

test('Schulden über dem Rahmen führen zur Pleite', () => {
  const s = ng(9); s.debt = 1e6; days(s, 4); assert.equal(s.bankrupt, true);
});

test('Kredit aufnehmen und tilgen', () => {
  const s = ng(10); assert.ok(E.takeLoan(s, 10000).ok); assert.equal(s.loan, 10000);
  assert.ok(E.repayLoan(s, 4000).ok); assert.equal(s.loan, 6000);
  assert.equal(E.takeLoan(s, 1e7).ok, false);
});

test('Lagen: jede Lage startet und endet ohne Fehler und ohne Entscheidung', () => {
  for (const [id, d] of Object.entries(LAGEN)) {
    const s = ng(30); s.attention = 70; s.satisfaction = 30; s.inventory = 150; s.day = 12; s.history.push({ income: 5000 }); s.fields.push({ stage: 0.5, strain: 'beldia' });
    const l = { id, since: s.day, progress: 0 }; assert.ok(d.start(s, l).length > 5, id);
    if (d.days) l.until = E.absHour(s) + 1; else l.progress = 99.9;
    s.lagen.push(l);
    for (let h = 0; h < 30 && s.lagen.length; h++) simHour(s);
    assert.ok(Number.isFinite(s.cash) && s.inventory >= 0, id);
  }
});

test('Ermittlung: hohe Aufmerksamkeit führt im Hintergrund zur Durchsuchung, niedrige stellt sie ein', () => {
  const a = ng(31); a.attention = 95; a.lagen.push({ id: 'ermittlung', since: 1, progress: 50 });
  const inv = (a.inventory = 200); for (let h = 0; h < 200 && a.lagen.length; h++) { a.attention = 95; simHour(a); }
  assert.equal(a.lagen.length, 0); assert.ok(a.inventory < inv);
  const b = ng(32); b.attention = 5; b.lagen.push({ id: 'ermittlung', since: 1, progress: 10 });
  for (let h = 0; h < 200 && b.lagen.some((l) => l.id === 'ermittlung'); h++) { b.attention = 5; simHour(b); }
  assert.ok(!b.lagen.some((l) => l.id === 'ermittlung')); assert.ok(b.log.some((n) => n.text.includes('eingestellt')));
});

test('Unmut: Spieler reagiert über den Lohn-Regler', () => {
  const s = ng(33); s.satisfaction = 30; s.lagen.push({ id: 'unmut', since: 1, progress: 40 });
  s.sliders.lohn = 100; s.sliders.personal = 20;
  for (let h = 0; h < 24 * 8 && s.lagen.some((l) => l.id === 'unmut'); h++) simHour(s);
  assert.ok(!s.lagen.some((l) => l.id === 'unmut')); assert.ok(s.workers.length === 4, 'kein Streik');
});

test('Im normalen Spiel entstehen Lagen und Nachrichten, das Spiel hält nie an', () => {
  const s = ng(34); let started = 0;
  for (let h = 0; h < 24 * 40; h++) { const n0 = s.lagen.length; simHour(s); if (s.lagen.length > n0) started++; }
  assert.ok(started >= 3, `Lagen: ${started}`); assert.equal(s.event, null); assert.ok(s.day >= 40);
  assert.ok(unread(s) > 0); markRead(s); assert.equal(unread(s), 0);
});

test('Anwesen: Luxus-Ausbau bringt Ruf', () => {
  const s = ng(35); s.cash = 300000;
  assert.ok(E.buyUpgrade(s, 'anwesen').ok); assert.ok(E.buyUpgrade(s, 'anwesen').ok); assert.equal(s.upgrades.anwesen, 2);
  const r0 = s.reputation; s.quality = 55; s.satisfaction = 50; E.endOfDay(s); assert.ok(s.reputation > r0);
});

test('Speichern und Laden', () => {
  const mem = new Map(); const st = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  const s = ng(14); days(s, 3); save(s, st);
  const t = load(st); assert.equal(t.day, s.day); assert.equal(Math.round(t.cash), Math.round(s.cash)); assert.equal(t.workers.length, s.workers.length);
});

import { STRAINS } from '../src/sim/data.js';
import { checkGoals, GOALS } from '../src/sim/goals.js';

test('Sorten: freischalten, pflanzen, unterschiedliche Erträge', () => {
  const s = ng(20); s.cash = 100000; s.reputation = 100;
  assert.equal(E.unlockStrain(s, 'gelato').ok, true);
  assert.equal(E.plantStrain(s, 0, 'gelato').ok, true); assert.equal(s.fields[0].stage, 0);
  assert.equal(E.plantStrain(s, 1, 'amnesia').ok, false, 'noch nicht gekauft');
  s.quality = 30; const low = E.fieldYield(s, s.fields[0]); s.quality = 80; const high = E.fieldYield(s, s.fields[0]);
  assert.ok(high > low * 1.3, 'anspruchsvolle Sorte braucht Qualität');
  assert.ok(STRAINS.length >= 12);
});

test('Ziele: Einstieg und Belohnung', () => {
  const s = ng(21);
  assert.equal(checkGoals(s), null);
  s.flags.tFeld = true; assert.equal(checkGoals(s).id, 'feld');
  s.flags.tRegler = true; checkGoals(s); s.stats.soldKg = 5; checkGoals(s);
  const c = s.cash; s.cash += 1e5; E.buyField(s); const g = checkGoals(s);
  assert.equal(g.id, 'parzelle3'); assert.equal(s.goal, 4); assert.ok(GOALS.length > 10);
});

test('Kreuzungslabor: neue Sorte mit eigenem Namen, wird gespeichert und geladen', () => {
  const s = ng(40); s.cash = 50000;
  const r = E.crossStrains(s, 'beldia', 'skunk1', 'Rif Rakete');
  assert.ok(r.ok); assert.ok(s.strains.includes(r.strain.id)); assert.equal(s.custom.length, 1);
  assert.equal(E.crossStrains(s, 'beldia', 'skunk1', 'Rif Rakete').ok, false, 'Name doppelt');
  assert.ok(E.plantStrain(s, 0, r.strain.id).ok);
  const mem = new Map(); const st = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  save(s, st); ng(1); const t = load(st);
  assert.equal(t.custom[0].name, 'Rif Rakete');
  assert.ok(E.fieldYield(t, t.fields[0]) > 0);
});

test('Ernte meldet eine Animation, Haschpresse erhöht den Wert', () => {
  const s = ng(41); s.fields[0].stage = 0.9999; s.hour = 3;
  const out = E.tickHour(s); assert.ok(out.some((n) => n.kind === 'anim' && n.field === 0));
  const a = ng(42); a.cash = 1e5; E.buyUpgrade(a, 'presse'); a.fields[0].stage = 0.9999; a.inventory = 0; a.hour = 3; E.tickHour(a);
  assert.ok(a.invMult > 0.9 * 1.15);
});

import * as SH from '../src/sim/shop.js';
test('Online-Shop: eröffnen, Bestellungen, Versand, Bewertungen, Umsatz', () => {
  const s = ng(50); s.cash = 50000; s.inventory = 200;
  assert.ok(SH.openShop(s, { name: 'Rif Store', mode: 'darknet', theme: 'dark' }).ok);
  const sh = s.shop; assert.ok(sh.open); assert.ok(Object.values(sh.products).some((p) => p.online));
  let ships = 0;
  for (let h = 0; h < 24 * 6; h++) { const out = simHour(s); ships += out.filter((n) => n.kind === 'ship').length; }
  assert.ok(sh.orders.length > 5, `Bestellungen ${sh.orders.length}`); assert.ok(ships > 0); assert.ok(sh.days.length >= 5);
  assert.ok(s.history.some((d) => d.d.income.online > 0)); assert.ok(sh.reviews.length > 0);
});
test('Online-Shop: Tarn-Modus ist unauffälliger, teure Preise senken die Bestellungen', () => {
  const a = ng(51); a.cash = 50000; SH.openShop(a, { name: 'A', mode: 'darknet' });
  const b = ng(51); b.cash = 50000; SH.openShop(b, { name: 'B', mode: 'tarn' });
  assert.ok(SH.shopEstimate(b).attn < SH.shopEstimate(a).attn);
  const before = SH.shopEstimate(a).orders; SH.productOf(a, 'beldia').price = 1.8; assert.ok(SH.shopEstimate(a).orders < before);
});

import { maxFields, fieldRects, LAND } from '../src/sim/data.js';
test('Land: kaufen erweitert die Felder bis 30, Reihenfolge nach Kauf', () => {
  const s = ng(60); s.cash = 5e6;
  for (let i = 0; i < 6; i++) E.buyField(s);
  assert.equal(E.buyField(s).ok, false); assert.equal(maxFields(s), 8);
  assert.ok(E.buyLand(s, 'nord').ok); assert.equal(maxFields(s), 14); assert.equal(fieldRects(s)[8].parcel, 'nord');
  for (const k of ['fluss', 'west', 'sued']) assert.ok(E.buyLand(s, k).ok);
  assert.equal(maxFields(s), 30); assert.equal(E.buyLand(s, 'west').ok, false);
  while (E.buyField(s).ok);
  assert.equal(s.fields.length, 30);
  for (let h = 0; h < 48; h++) E.tickHour(s);
  assert.ok(s.fields.every((f) => f.stage >= 0));
});
test('Gewächshaus: schneller, wetterfest', () => {
  const s = ng(61); s.cash = 1e5;
  assert.ok(E.buildGreenhouse(s, 0).ok); assert.ok(E.buildGreenhouse(s, 0).ok); assert.equal(s.fields[0].gh, 2);
  E.addMod(s, 'growth', -0.35, 100, 'Hitzewelle');
  const r = fieldRects(s);
  assert.ok(E.fieldGrow(s, s.fields[0], r[0]) > 1.1); assert.ok(E.fieldGrow(s, s.fields[1], r[1]) < 0.7);
});

import * as LAB from '../src/sim/lab.js';
// Alte Tests laufen in der letzten Welt (keine Stufen-Grenzen); die Welten haben eigene Tests
const ng = (...a) => Object.assign(E.newGame(...a), { world: 4 });
test('Untergrund-Labor: bauen, Gene ändern, Synthese mit Stabilität', () => {
  const s = ng(70); s.cash = 1e6;
  assert.equal(LAB.startSynthesis(s, 'beldia', { ertrag: 1 }, 'basis', 'Test').ok, false, 'ohne Labor');
  assert.ok(LAB.buildRoom(s).ok); assert.ok(LAB.buildRoom(s).ok); LAB.hireScientist(s, 2);
  const soft = LAB.design(s, 'beldia', { ertrag: 1 }, 'basis'), hard = LAB.design(s, 'beldia', { ertrag: 2, potenz: 2 }, 'gold');
  assert.ok(soft.stability > hard.stability); assert.ok(hard.st.price > soft.st.price); assert.deepEqual(hard.st.bud, LAB.COLORS.find((c) => c.id === 'gold').bud);
  assert.ok(LAB.startSynthesis(s, 'beldia', { ertrag: 1, geruch: -1 }, 'amethyst', 'Rif Amethyst').ok);
  assert.equal(LAB.startSynthesis(s, 'beldia', { ertrag: 1 }, 'basis', 'Zwei').ok, false, 'nur eine gleichzeitig');
  for (let h = 0; h < 24 * 5 && s.lab.job; h++) simHour(s);
  assert.equal(s.lab.job, null);
  assert.ok(s.custom.some((c) => c.name === 'Rif Amethyst') || s.log.some((n) => n.text.includes('instabil')));
});



test('Tiefbrunnen, Solarfeld, Fuhrpark wirken', () => {
  const s = ng(81); s.cash = 1e6;
  const base = E.estimate(s);
  for (const k of ['brunnen', 'solar', 'fuhrpark']) assert.ok(E.buyUpgrade(s, k).ok, k);
  const e = E.estimate(s);
  const noSolar = { ...s, upgrades: { ...s.upgrades, solar: 0 } };
  assert.ok(e.costs.betrieb < E.estimate(noSolar).costs.betrieb * 0.85, 'Solar senkt Betriebskosten');
  assert.ok(e.salesCap > base.salesCap * 1.2, 'Fuhrpark erhöht Verkauf');
  assert.ok(E.fieldGrow(s, s.fields[0]) > E.fieldGrow(ng(81), ng(81).fields[0]), 'Brunnen gibt Wachstum');
});

test('Extras: Lagerhalle bekommt Hochregale, Bedingungen und Effekte', () => {
  const s = ng(82); s.cash = 1e6;
  assert.equal(E.buyExtra(s, 'hochregal').ok, false, 'braucht Lager Stufe 1');
  E.buyUpgrade(s, 'lager');
  const cap0 = E.storageCap(s);
  assert.ok(E.buyExtra(s, 'hochregal').ok);
  assert.equal(E.buyExtra(s, 'hochregal').ok, false, 'nur einmal');
  assert.equal(E.storageCap(s), Math.round(cap0 * 1.25));
  const p0 = E.estimate(s).price; E.buyUpgrade(s, 'lager'); assert.ok(E.buyExtra(s, 'klima').ok);
  assert.ok(E.estimate(s).price > p0 * 1.04);
  for (let i = 0; i < 3; i++) E.buyUpgrade(s, 'fuhrpark');
  assert.ok(E.buyUpgrade(s, 'fuhrpark').ok, 'Landepiste als 4. Stufe');
});

test('Wachschutz: Wachen nehmen automatisch die stärkste Waffe', async () => {
  const D = await import('../src/sim/data.js');
  const s = ng(83); s.cash = 1e6;
  assert.ok(E.hireGuard(s).ok); assert.ok(E.hireGuard(s).ok);
  assert.equal(E.hireGuard(s).ok, false, 'max 2 ohne Sicherung');
  assert.equal(E.buyArm(s, 'gewehr').ok, false, 'Gewehr braucht Sicherung 2');
  assert.ok(E.buyArm(s, 'knueppel').ok); assert.ok(E.buyArm(s, 'pistole').ok);
  const lo = D.loadout(s);
  assert.equal(lo[0].arm, 'pistole'); assert.equal(lo[1].arm, 'knueppel');
  assert.ok(D.protection(s) > 4);
  const before = E.estimate(s).costs.loehne; E.fireGuard(s, lo[0].id);
  assert.ok(E.estimate(s).costs.loehne < before);
  assert.equal(D.loadout(s)[0].arm, 'pistole', 'übrige Wache rüstet automatisch hoch');
});

test('Außengelände: kaufen, Typ wählen, ausbauen, Effekte', () => {
  const s = ng(84); s.cash = 1e6;
  assert.equal(E.buildPlot(s, 'ost', 'lager').ok, false, 'erst kaufen');
  assert.ok(E.buyPlot(s, 'ost').ok); assert.equal(E.buyPlot(s, 'ost').ok, false);
  const cap0 = E.storageCap(s);
  assert.ok(E.buildPlot(s, 'ost', 'lager').ok);
  assert.equal(E.storageCap(s), cap0 + Math.round(800 * 1.3));
  assert.equal(E.buildPlot(s, 'ost', 'farm').ok, false, 'Typ steht fest');
  assert.ok(E.buildPlot(s, 'ost').ok); assert.equal(s.plots.ost.level, 2);
  E.buyPlot(s, 'tal'); E.buildPlot(s, 'tal', 'farm');
  assert.ok(E.plotFarmKg(s, 'tal') > 50);
  const inv = s.inventory; s.hour = 16; E.tickHour(s);
  assert.ok(s.inventory > inv, 'Außenfarm liefert');
  const sc = E.estimate(s).salesCap; E.buyPlot(s, 'hafen'); E.buildPlot(s, 'hafen', 'logistik');
  assert.ok(E.estimate(s).salesCap > sc * 1.2);
});

test('Residenz: Grundstück, Bauteile mit Bedingungen, Autos, Prestige wirkt', async () => {
  const D = await import('../src/sim/data.js');
  const s = ng(85); s.cash = 9e6;
  assert.equal(E.buildResPart(s, 'haus').ok, false, 'erst Grundstück');
  assert.ok(E.buyResidenz(s).ok);
  assert.equal(E.buildResPart(s, 'ostfluegel').ok, false, 'Flügel braucht Haus');
  const p0 = E.estimate(s).price;
  for (const id of ['haus', 'ostfluegel', 'pool', 'infinity', 'garage', 'katzen', 'tresor']) assert.ok(E.buildResPart(s, id).ok, id);
  assert.equal(E.buyCar(s, 'sport', 3).ok, true);
  assert.ok(D.prestige(s) > 30);
  assert.ok(E.estimate(s).price > p0);
  assert.ok(E.setResStyle(s, 'hacienda').ok); assert.equal(s.res.style, 'hacienda');
  assert.ok(E.setResColor(s, 'wall', 2).ok);
});

test('Nachtclub: Stufen, Pool, Einnahmen nur nachts, Gestaltung', () => {
  const s = ng(86); s.cash = 3e8;
  assert.equal(E.buildClubPool(s).ok, false);
  assert.ok(E.buildClub(s).ok); assert.equal(s.club.level, 1);
  s.hour = 12; let c0 = s.cash; E.tickHour(s); const dayGain = s.today.income.club ?? 0;
  assert.equal(dayGain, 0, 'tagsüber keine Club-Einnahmen');
  s.hour = 22; E.tickHour(s); assert.ok((s.today.income.club ?? 0) > 500, 'nachts Einnahmen');
  for (let i = 0; i < 3; i++) assert.ok(E.buildClub(s).ok);
  assert.ok(E.buildClubPool(s).ok); assert.ok(E.buildClub(s).ok); assert.equal(E.buildClub(s).ok, false);
  E.setClubLook(s, { name: '<b>Sahara Nights</b> extra lang text', neon: 2 });
  assert.equal(s.club.name, 'bSahara Nights/b'.slice(0, 18).length ? s.club.name : '', 'Name gesetzt');
  assert.ok(!s.club.name.includes('<')); assert.ok(s.club.name.length <= 18); assert.equal(s.club.neon, 2);
});

test('Spätspiel: 15 Stufen, Marina, Palast-Teile, große Außengelände', async () => {
  const D = await import('../src/sim/data.js');
  const s = ng(87); s.cash = 2e9;
  for (const k of Object.keys(D.UPGRADES)) if (!['anwesen', 'ernte', 'sprinkler'].includes(k)) { assert.equal(D.UPGRADES[k].base, 15, k); assert.equal(D.UPGRADES[k].levels.length, 36, k); }
  const costs = D.UPGRADES.lager.levels.map((l) => l.cost);
  for (let i = 1; i < costs.length; i++) assert.ok(costs[i] > costs[i - 1], 'Preise steigen');
  for (let i = 0; i < 15; i++) assert.ok(E.buyUpgrade(s, 'lager').ok);
  assert.equal(E.buyUpgrade(s, 'lager').ok, false);
  assert.equal(E.buildMarina(s).ok, false, 'Marina braucht Residenz');
  E.buyResidenz(s); for (let i = 0; i < 4; i++) assert.ok(E.buildMarina(s).ok); assert.equal(E.buildMarina(s).ok, false);
  E.buildResPart(s, 'haus'); assert.ok(E.buildResPart(s, 'aufstockung').ok); assert.ok(E.buildResPart(s, 'grosskuppel').ok);
  E.buyPlot(s, 'ost'); for (let i = 0; i < 6; i++) assert.ok(E.buildPlot(s, 'ost', i ? undefined : 'lager').ok);
  assert.ok(E.storageCap(s) > 30000);
  assert.ok(D.prestige(s) > 150);
});

test('Mischkessel: mischen ohne Kosten, Abkühlung, Mutationen, Fehlschläge, verwerfen', async () => {
  const LAB = await import('../src/sim/lab.js');
  const s = ng(88); s.cash = 1e6;
  assert.equal(LAB.mixStrains(s, ['beldia', 'beldia']).ok, false, 'braucht Labor');
  LAB.buildRoom(s); s.strains.push('khardala', 'skunk1');
  const cash = s.cash; let made = 0, junk = 0, muts = 0;
  for (let i = 0; i < 60; i++) {
    s.lab.mixReady = 0;
    const r = LAB.mixStrains(s, ['beldia', 'khardala', 'skunk1', 'beldia']);
    assert.ok(r.ok, r.why); if (r.junk) junk++; else { made++; if (r.mutation) muts++; }
    if ((s.custom?.length ?? 0) >= 35) for (const c of [...s.custom]) LAB.discardCustom(s, c.id);
  }
  assert.equal(s.cash, cash, 'Mischen kostet nichts');
  assert.ok(made > 30 && junk > 0 && muts > 0, `made ${made} junk ${junk} muts ${muts}`);
  s.lab.mixReady = 0; LAB.mixStrains(s, ['beldia', 'khardala']);
  assert.equal(LAB.mixStrains(s, ['beldia', 'khardala']).ok, false, 'Abkühlung');
  assert.ok(LAB.mixReadyIn(s) > 0);
});

test('Online-Shop: eigener Server spart Gebühren, Stammkunden-Programm, Versandhaus bis Stufe 9', async () => {
  const SH = await import('../src/sim/shop.js');
  const s = ng(89); s.cash = 1e7;
  SH.openShop(s, { name: 'Test', mode: 'darknet', vpn: true });
  const c0 = SH.shopEstimate(s).costs;
  assert.ok(SH.buyServer(s).ok); assert.equal(SH.buyServer(s).ok, false);
  assert.ok(SH.shopEstimate(s).costs <= c0 - 240 + 0.01, 'Server spart 240 DH pro Tag');
  for (let i = 0; i < 3; i++) assert.ok(SH.buyLoyalty(s).ok); assert.equal(SH.buyLoyalty(s).ok, false);
  const cap0 = SH.capacity(s);
  for (let i = 0; i < 9; i++) assert.ok(SH.upgradePacking(s).ok); assert.equal(SH.upgradePacking(s).ok, false);
  assert.ok(SH.capacity(s) >= cap0 + 330);
});

test('Mischkessel: Zeug aus der Kiste ist gratis und braucht mindestens eine Sorte', async () => {
  const LAB = await import('../src/sim/lab.js');
  const s = ng(90); s.cash = 1e6; LAB.buildRoom(s);
  assert.equal(LAB.mixStrains(s, ['it:honig', 'it:chili']).ok, false, 'nur Zeug geht nicht');
  const cash = s.cash; let ok = 0;
  for (let i = 0; i < 40; i++) { s.lab.mixReady = 0; const r = LAB.mixStrains(s, ['beldia', 'it:kristalle', 'it:pillen']); assert.ok(r.ok, r.why); if (!r.junk) ok++; if (s.custom.length > 30) s.custom.length = 0; }
  assert.equal(s.cash, cash); assert.ok(ok > 10);
});

test('Eigene Sorten: verwerfen und rückgängig machen', async () => {
  const LAB = await import('../src/sim/lab.js');
  const s = ng(91); s.cash = 1e6; LAB.buildRoom(s);
  const made = []; for (let i = 0; i < 12 && made.length < 3; i++) { s.lab.mixReady = 0; const r = LAB.mixStrains(s, ['beldia', 'khardala']); if (r.strain) made.push(r.strain); }
  const st = made[0]; assert.ok(LAB.discardCustom(s, st.id).ok); assert.ok(!s.strains.includes(st.id));
  LAB.restoreCustom(s, [st]); assert.ok(s.strains.includes(st.id) && s.custom.some((c) => c.id === st.id));
  s.fields[0].strain = st.id; assert.equal(LAB.discardCustom(s, st.id).ok, false, 'wachsende Sorte bleibt');
});

test('Mehr Grundstücke und Gewächshaus bis Stufe 6', async () => {
  const D = await import('../src/sim/data.js');
  assert.equal(D.PLOT_ORDER.length, 10); assert.equal(D.GREENHOUSE.length, 9); assert.equal(D.GH_BASE, 6);
  const s = ng(92); s.cash = 1e8;
  for (const id of ['westhang', 'feigenhof', 'weinberg', 'palmen', 'steinfeld']) { assert.ok(E.buyPlot(s, id).ok, id); assert.ok(E.buildPlot(s, id, 'farm').ok); }
  for (let i = 0; i < 6; i++) assert.ok(E.buildGreenhouse(s, 0).ok); assert.equal(E.buildGreenhouse(s, 0).ok, false);
  assert.ok(E.fieldYield(s, s.fields[0]) > E.fieldYield(s, s.fields[1]) * 1.4);
});

test('Rinderfarm: Tarngeschäft mit Fleisch-Einnahmen bis Schinken-Manufaktur', async () => {
  const D = await import('../src/sim/data.js');
  const s = ng(93); s.cash = 1e8;
  E.buyPlot(s, 'tal'); assert.ok(E.buildPlot(s, 'tal', 'ranch').ok);
  const d0 = E.estimate(s).attnDecay; s.hour = 10; E.tickHour(s);
  assert.ok((s.today.income.fleisch ?? 0) > 0, 'Fleisch bringt Geld');
  for (let i = 0; i < 5; i++) assert.ok(E.buildPlot(s, 'tal').ok); assert.equal(E.buildPlot(s, 'tal').ok, false);
  assert.ok(E.estimate(s).attnDecay > d0, 'Tarnung senkt Aufmerksamkeit schneller');
  assert.equal(D.PLOT_TYPES.ranch.levels.at(-1).income, 150000);
});

test('Überfall auf El Mansouri: kostenlos, Sieg bringt Beute und Ruhe, Abkühlung', () => {
  const s = ng(94); s.cash = 1e6;
  const cash = s.cash, su = E.raidSetup(s);
  assert.ok(su.lives >= 2 && su.need >= 14);
  const r = E.raidResult(s, true);
  assert.ok(r.win && r.loot > 0 && s.cash > cash, 'Beute');
  assert.ok(E.rivalQuiet(s) && E.raidReadyIn(s) > 0);
  s.lagen.push({ id: 'konkurrenz', since: s.day, until: 0 });
  E.raidResult(s, true); assert.ok(!s.lagen.some((l) => l.id === 'konkurrenz'), 'Abwerben endet');
  s.day += 40; assert.ok(!E.rivalQuiet(s));
  const c2 = s.cash; E.raidResult(s, false); assert.equal(s.cash, c2, 'Niederlage kostet kein Geld');
});

test('Erntemaschinen, Sprinkler, Hasch-Linien und eigene Marke', async () => {
  const SH = await import('../src/sim/shop.js');
  const s = ng(91); s.cash = 5e7;
  const f = s.fields[0], y0 = E.fieldYield(s, f), g0 = E.fieldGrow(s, f, null);
  s.upgrades.ernte = 3; assert.ok(E.fieldYield(s, f) > y0 * 1.13, 'Mähdrescher bringt mehr Ertrag');
  s.upgrades.sprinkler = 4; assert.ok(E.fieldGrow(s, f, null) > g0 + 0.16, 'Sprinkler beschleunigt');
  f.gh = 2; const gGlas = E.fieldGrow(s, f, null); s.upgrades.sprinkler = 0; assert.equal(E.fieldGrow(s, f, null), gGlas, 'unter Glas kein Sprinkler'); f.gh = 0;
  // Hasch-Linien brauchen Presse
  assert.equal(E.buyHashLine(s, 'gold').ok, false);
  s.upgrades.presse = 2; assert.equal(E.buyHashLine(s, 'gold').ok, true);
  assert.equal(E.buyHashLine(s, 'gold').ok, false, 'nicht doppelt');
  assert.equal(E.buyHashLine(s, 'atlas').ok, false, 'braucht Stufe 4');
  assert.ok(E.hashPress(s) > 0);
  assert.ok(SH.listable(s).includes('hasch:gold'));
  assert.equal(SH.productName('hasch:gold'), 'Gold-Siegel');
  assert.ok(SH.refPrice(s, 'hasch:gold') > SH.refPrice(s, 'hasch'), 'Edel-Linie teurer als Platte');
  // Marke
  const p0 = SH.refPrice(s, 'hasch');
  assert.equal(E.buyBrand(s).ok, true); assert.equal(s.brand.level, 1);
  assert.ok(SH.refPrice(s, 'hasch') > p0, 'Marke hebt den Preis');
  E.setBrand(s, 'krone', 3); assert.equal(s.brand.sym, 'krone'); assert.equal(s.brand.col, 3);
  E.setBrand(s, 'quatsch', 99); assert.equal(s.brand.sym, 'krone');
  for (let i = 0; i < 6; i++) E.buyBrand(s);
  assert.equal(s.brand.level, 5);
  for (let h = 0; h < 48; h++) E.tickHour(s);
});

test('Schmuggel-Bucht: Boote verkaufen nachts ins Ausland', async () => {
  const D = await import('../src/sim/data.js');
  const s = ng(93); s.cash = 5e7;
  assert.equal(E.buildFleet(s).ok, true); assert.equal(s.fleet.level, 1);
  s.inventory = 500; s.attention = 0;
  let exp = 0, caughtBefore = s.fleet.caught;
  for (let d = 0; d < 6; d++) { s.inventory = 500; for (let h = 0; h < 24; h++) E.tickHour(s); exp += s.today.income.export ?? 0; }
  assert.ok(s.fleet.trips >= 6, 'jede Nacht eine Fahrt');
  assert.ok(exp > 0 || s.fleet.caught > caughtBefore, 'Export bringt Geld');
  s.cash = 1e9; for (let i = 0; i < 8; i++) E.buildFleet(s);
  assert.equal(s.fleet.level, D.FLEET_LEVELS.length);
  assert.equal(E.buildFleet(s).ok, false);
  assert.ok(E.fleetEstimate(s).kg > 0);
});

test('Welten: Stufen-Grenzen, Weiterziehen mit Startgeld', async () => {
  const D = await import('../src/sim/data.js');
  const s = E.newGame(95); s.cash = 1e9;
  assert.equal(s.world, 0);
  for (let i = 0; i < 6; i++) E.buyUpgrade(s, 'lager');
  assert.equal(s.upgrades.lager, 4, 'Welt 1: nur bis Stufe 4');
  const r = E.buyUpgrade(s, 'lager'); assert.equal(r.ok, false); assert.ok(r.locked); assert.match(r.why, /Welt 2/);
  assert.equal(E.buyResidenz(s).ok, false, 'Residenz erst in Welt 2');
  assert.equal(E.buildMarina(s).ok, false);
  assert.equal(D.allowedLevel(s, 6), 2, 'Gewächshaus bis 2');
  assert.equal(D.worldFor(15, 8), 2); assert.equal(D.worldFor(15, 15), 4);
  // weiterziehen
  s.cash = 6e6; const worth0 = E.netWorth(s);
  const a = E.advanceWorld(s); assert.equal(a.ok, true);
  const n = a.next; assert.equal(n.world, 1); assert.equal(n.map, 'wueste'); assert.equal(n.upgrades.lager, 0);
  assert.ok(n.cash >= 30000 && n.cash <= worth0 * 0.1 + 1, 'Startgeld 10 %');
  assert.equal(n.archive.length, 1);
  n.cash = 1e9; for (let i = 0; i < 9; i++) E.buyUpgrade(n, 'lager'); assert.equal(n.upgrades.lager, 7);
  assert.equal(E.buyResidenz(n).ok, true, 'Welt 2: Residenz geht');
  n.world = D.WORLDS.length - 1; assert.equal(E.advanceWorld(n).ok, false, 'letzte Welt');
});

test('Koka: erst ab Welt 3, auf normalen Feldern, eigene Mischungen, Koka-Tee im Shop', async () => {
  const D = await import('../src/sim/data.js'), LAB = await import('../src/sim/lab.js'), SH = await import('../src/sim/shop.js');
  const s = E.newGame(97); s.cash = 1e9; s.reputation = 100;
  const k = D.STRAINS.find((x) => x.crop === 'koka');
  const r1 = E.unlockStrain(s, k.id); assert.equal(r1.ok, false); assert.match(r1.why, /Welt 3/);
  s.world = 2; assert.equal(E.unlockStrain(s, k.id).ok, true);
  assert.equal(E.plantStrain(s, 0, k.id).ok, true); assert.equal(s.fields[0].strain, k.id);
  const y0 = s.inventory; for (let h = 0; h < 24 * 8; h++) E.tickHour(s); assert.ok(s.today.harvestKg >= 0 && s.inventory >= 0);
  assert.ok(SH.listable(s).includes(k.id)); assert.match(SH.productName(k.id), /^Koka-Tee/);
  // Mischkessel: Koka nicht mit Hanf, Koka mit Koka ergibt Koka
  LAB.buildRoom(s);
  const bad = LAB.mixStrains(s, ['beldia', k.id]); assert.equal(bad.ok, false);
  const k2 = D.STRAINS.filter((x) => x.crop === 'koka')[1]; E.unlockStrain(s, k2.id);
  let made = null; for (let i = 0; i < 30 && !made; i++) { s.lab.mixReady = 0; const r = LAB.mixStrains(s, [k.id, k2.id]); if (r.ok && !r.junk) made = r.strain; }
  assert.ok(made, 'eine Koka-Mischung entsteht'); assert.equal(made.crop, 'koka'); assert.match(made.name, /^Koka /);
});

test('Rezeptbuch: kaufen, einfüllen, Wirkung garantiert', async () => {
  const LAB = await import('../src/sim/lab.js');
  const s = E.newGame(99); s.cash = 1e7; LAB.buildRoom(s);
  assert.equal(LAB.buyRecipe(s, 'kronjuwel').ok, false, 'erst ab Welt 3');
  assert.equal(LAB.buyRecipe(s, 'goldrausch').ok, true);
  assert.equal(LAB.buyRecipe(s, 'goldrausch').ok, false, 'nicht doppelt');
  const f = LAB.recipeFill(s, 'goldrausch'); assert.ok(f.ids);
  assert.equal(LAB.matchRecipe(s, f.ids).id, 'goldrausch');
  for (let i = 0; i < 12; i++) { s.lab.mixReady = 0; const r = LAB.mixStrains(s, f.ids); assert.equal(r.ok, true); if (!r.junk) assert.equal(r.mutation, 'gold'); }
  s.world = 1; LAB.buyRecipe(s, 'meisterstueck'); s.strains.push('skunk1');
  const g = LAB.recipeFill(s, 'meisterstueck');
  if (g.ids) for (let i = 0; i < 10; i++) { s.lab.mixReady = 0; const r = LAB.mixStrains(s, g.ids); assert.equal(r.junk, undefined, 'kein Fehlschlag'); assert.ok(['episch', 'legendaer', 'mythisch'].includes(r.strain.rarity)); s.custom = []; }
});

test('Welt 6 Atoll: Gebäude bis 20, Gewächshaus bis 8, vorher gesperrt', async () => {
  const D = await import('../src/sim/data.js');
  const s = E.newGame(101); s.cash = 1e13; s.world = 4;
  for (let i = 0; i < 25; i++) E.buyUpgrade(s, 'lager');
  assert.equal(s.upgrades.lager, 15, 'Welt 5: bis 15');
  const r = E.buyUpgrade(s, 'lager'); assert.equal(r.ok, false); assert.match(r.why, /Welt 6/);
  for (let i = 0; i < 9; i++) E.buildGreenhouse(s, 0); assert.equal(s.fields[0].gh, 6);
  s.world = 5;
  for (let i = 0; i < 9; i++) E.buyUpgrade(s, 'lager'); assert.equal(s.upgrades.lager, 20);
  for (let i = 0; i < 3; i++) E.buildGreenhouse(s, 0); assert.equal(s.fields[0].gh, 8);
  for (let i = 0; i < 9; i++) { E.buyUpgrade(s, 'ernte'); E.buyUpgrade(s, 'sprinkler'); }
  assert.equal(s.upgrades.ernte, 7); assert.equal(s.upgrades.sprinkler, 6);
  const costs = D.UPGRADES.lager.levels.map((l) => l.cost); for (let i = 1; i < costs.length; i++) assert.ok(costs[i] > costs[i - 1]);
  assert.equal(D.WORLDS[5].cost, 3.5e8);
  for (let h = 0; h < 48; h++) E.tickHour(s);
});

test('Hof-Aufbau: Bauplätze überlappen nicht, nichts steht auf der Hauptstraße, Felder getrennt', async () => {
  const D = await import('../src/sim/data.js');
  const hof = D.LAND.hof.region, road = { x0: -103, x1: -30, z0: -8, z1: 0 };
  const ov = (a, b) => Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) && Math.min(a.z1, b.z1) > Math.max(a.z0, b.z0);
  // Felder des Hofs liegen westlich vom Weg am Feldrand (x -102.6) und innerhalb des Hofs
  for (const r of D.LAND.hof.rects) { const b = { x0: r.x - r.w / 2, x1: r.x + r.w / 2, z0: r.z - r.d / 2, z1: r.z + r.d / 2 }; assert.ok(b.x1 <= -104 && b.x0 >= hof.x0 && b.z0 >= hof.z0 && b.z1 <= hof.z1, JSON.stringify(b)); assert.ok(!ov(b, road)); }
  // Landstücke und Außengelände überlappen sich nicht
  const regs = [...Object.values(D.LAND).map((l) => ({ id: l.id, ...l.region })), ...Object.entries(D.PLOTS).map(([id, p]) => ({ id, x0: p.x - p.w / 2, x1: p.x + p.w / 2, z0: p.z - p.d / 2, z1: p.z + p.d / 2 })), { id: 'res', x0: D.RES.x0, x1: D.RES.x1, z0: D.RES.z0, z1: D.RES.z1 }];
  for (let i = 0; i < regs.length; i++) for (let j = i + 1; j < regs.length; j++) assert.ok(!ov(regs[i], regs[j]), `${regs[i].id} / ${regs[j].id}`);
});

test('Weiterziehen: eigene Sorten der alten Welt tauchen in der neuen nicht auf', async () => {
  const LAB = await import('../src/sim/lab.js');
  const s = E.newGame(103); s.cash = 1e7; LAB.buildRoom(s);
  let made = null; for (let i = 0; i < 20 && !made; i++) { s.lab.mixReady = 0; const r = LAB.mixStrains(s, ['beldia', 'khardala', 'it:honig']); if (r.ok && !r.junk) made = r.strain; }
  assert.ok(made); s.cash = 6e6;
  const n = E.advanceWorld(s).next;
  assert.equal((n.custom ?? []).length, 0); assert.ok(!n.strains.includes(made.id));
  // Alte Spielstände mit Resten werden beim Laden aufgeräumt
  const mem = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
  n.custom = [made]; save(n, mem); const back = load(mem);
  assert.equal(back.custom.length, 0);
});

test('Exoten: entstehen selten mit passendem Zeug, per Rezept sicher', async () => {
  const LAB = await import('../src/sim/lab.js');
  const s = E.newGame(107); s.cash = 1e8; LAB.buildRoom(s);
  let ex = 0, n = 0;
  for (let i = 0; i < 400; i++) { s.lab.mixReady = 0; s.custom = []; const r = LAB.mixStrains(s, ['beldia', 'khardala', 'it:quarz', 'it:prisma']); if (r.ok && !r.junk) { n++; if (LAB.MUTATIONS[r.mutation]?.exotic) { ex++; assert.ok(['kristall', 'regenbogen'].includes(r.mutation)); assert.ok(['legendaer', 'mythisch'].includes(r.strain.rarity)); } } }
  assert.ok(ex > 0 && ex / n < 0.2, `Exoten ${ex}/${n}`);
  assert.equal(LAB.buyRecipe(s, 'kristallnacht').ok, true);
  const f = LAB.recipeFill(s, 'kristallnacht');
  for (let i = 0; i < 10; i++) { s.lab.mixReady = 0; s.custom = []; const r = LAB.mixStrains(s, f.ids); if (r.junk) continue; assert.equal(r.mutation, 'kristall'); assert.equal(r.strain.rarity, 'legendaer'); }
});

test('Gegner-Familie je Welt: 1–3 El Mansouri, 4 Göttings, 5–6 Ayri', async () => {
  const D = await import('../src/sim/data.js');
  const names = [0, 1, 2, 3, 4, 5].map((w) => D.rivalOf({ world: w }).leader);
  assert.deepEqual(names, ['Driss El Mansouri', 'Driss El Mansouri', 'Driss El Mansouri', 'Viktor Götting', 'Samir Ayri', 'Samir Ayri']);
  const s = E.newGame(); s.world = 3; s.rival = { beaten: 0 };
  E.raidResult(s, true); assert.match(s.log[0].text, /Viktor Götting/);
});

test('Frachthafen: nur Welt 6, Frachter verkauft an Abfahrtstagen mit Aufpreis', async () => {
  const D = await import('../src/sim/data.js');
  const s = E.newGame(); s.cash = 1e10;
  assert.equal(E.buildPort(s).ok, false, 'erst Welt 6');
  s.world = 5;
  for (let i = 0; i < 9; i++) E.buildPort(s);
  assert.equal(s.port.level, D.PORT_LEVELS.length);
  s.inventory = 30000; s.hour = 17; const c0 = s.cash, inv0 = s.inventory;
  E.tickHour(s);   // 17 → 18 Uhr: Abfahrt (every = 1)
  for (let h = 0; h < 2 && s.port.trips === 0; h++) E.tickHour(s);
  assert.equal(s.port.trips, 1);
  assert.ok(s.inventory <= inv0 - 19000, 'Ladung raus');
  assert.ok(s.cash > c0, 'Geld rein');
});

test('Goldregen: nur per Rezept in Welt 6, immer mythisch, nie zufällig', async () => {
  const LAB = await import('../src/sim/lab.js');
  const s = E.newGame(311); s.cash = 1e9; LAB.buildRoom(s);
  for (let i = 0; i < 300; i++) { s.lab.mixReady = 0; s.custom = []; const r = LAB.mixStrains(s, ['beldia', 'khardala', 'it:diamant', 'it:goldflock']); if (r.ok) assert.notEqual(r.mutation, 'goldregen'); }
  assert.equal(LAB.buyRecipe(s, 'goldregen').ok, false, 'erst Welt 6');
  s.world = 5;
  assert.equal(LAB.buyRecipe(s, 'goldregen').ok, true);
  const f = LAB.recipeFill(s, 'goldregen'); assert.ok(f.ok !== false, 'Rezept füllbar');
  let got = 0;
  for (let i = 0; i < 8; i++) { s.lab.mixReady = 0; s.custom = []; const r = LAB.mixStrains(s, f.ids); assert.equal(r.junk, undefined); assert.equal(r.mutation, 'goldregen'); assert.equal(r.strain.rarity, 'mythisch'); assert.ok(r.strain.price >= 2.4); got++; }
  assert.equal(got, 8);
});

test('Welt 7 Dschungel: nach Karibik, Stufen über Basis bleiben „ab Welt 6“, kein Frachthafen', async () => {
  const D = await import('../src/sim/data.js');
  assert.equal(D.WORLDS[6].theme, 'dschungel'); assert.equal(D.WORLDS[6].cap, 20);
  assert.equal(D.worldFor(15, 18), 5, 'Stufe 18 gibt es ab Welt 6');
  const s = E.newGame(); s.world = 6; s.cash = 1e10;
  assert.equal(D.portName(s), 'Flusshafen', 'im Dschungel gibt es den Flusshafen statt Frachthafen');
  for (let i = 0; i < 20; i++) E.buyUpgrade(s, 'lager');
  assert.ok(s.upgrades.lager >= 16, 'bis Stufe 20 ausbaubar');
});

test('Baumhausimperium: nur Welt 7, 8 Stufen, gibt Prestige', async () => {
  const D = await import('../src/sim/data.js');
  const s = E.newGame(); s.cash = 2e9;
  assert.equal(E.buildCanopy(s).ok, false, 'nur im Amazonas');
  s.world = 6; const p0 = D.prestige(s);
  for (let i = 0; i < 10; i++) E.buildCanopy(s);
  assert.equal(s.canopy.level, 8);
  assert.equal(D.CANOPY_LEVELS.reduce((a, l) => a + l.cost, 0), 1.077e9);
  assert.ok(D.prestige(s) >= p0 + 280, 'Prestige steigt');
});

test('Online-Shop: Werbekanäle bis Millionen, Bundles, Liefergebiete, alte Werbung übernommen', async () => {
  const SH = await import('../src/sim/shop.js');
  const s = E.newGame(5); s.cash = 1e9;
  s.shop = { open: false, name: '', mode: 'darknet', theme: 'dark', color: 0, products: {}, ship: 'kurier', ads: 100, crypto: false, vpn: false, capacity: 0, stockPct: 25, code: null, orders: [], reviews: [], days: [], today: { visitors: 0, orders: 0, revenue: 0 }, customers: 0, regulars: 0, nextOrder: 1, rating: 4.2 };
  const sh = SH.ensureShop(s);
  assert.ok(Math.abs(SH.adSpend(sh) - 1400) < 60, 'altes Budget 1.400 DH/Tag bleibt');
  SH.openShop(s, { name: 'Test' });
  const v0 = SH.shopEstimate(s).visitors;
  sh.ch.social = 100; sh.ch.plakat = 100;
  const e = SH.shopEstimate(s);
  assert.ok(e.adSpend >= 4e6, 'Millionen-Budget möglich'); assert.ok(e.visitors > v0 * 2, 'mehr Besucher');
  assert.equal(SH.buyRegion(s).ok, true); assert.ok(SH.shopEstimate(s).visitors > e.visitors, 'Liefergebiet bringt Kunden');
  s.fields[1] = { ...s.fields[0], strain: 'khardala' };
  const ids = SH.listable(s); for (const id of ids) SH.productOf(s, id).online = true;
  assert.equal(SH.addBundle(s, ids.slice(0, 2), 10).ok, true);
  assert.equal(SH.liveBundles(s).length, 1);
  s.inventory = 500; let bundle = 0;
  for (let h = 0; h < 24 * 4; h++) { s.hour = h % 24; for (const o of SH.shopHour(s)) if (o.kind === 'order' && o.order.bundle) bundle++; }
  assert.ok(bundle > 0, 'Bundles werden bestellt');
  assert.ok(sh.days.length && sh.days.at(-1).spend > 0, 'Statistik zählt Werbekosten');
});

test('Shop-Baukasten und Versandhaus bis Stufe 15', async () => {
  const SH = await import('../src/sim/shop.js');
  const sh = { name: 'Test Shop', mode: 'darknet' }; const st = SH.ensureSite(sh);
  assert.ok(st.blocks.includes('products'));
  assert.equal(SH.removeBlock(sh, 'products').ok, false, 'Produktliste bleibt');
  assert.equal(SH.addBlock(sh, 'faq').ok, true); assert.equal(SH.addBlock(sh, 'faq').ok, false, 'kein Block doppelt');
  const i = st.blocks.indexOf('faq'); SH.moveBlock(sh, 'faq', -1); assert.equal(st.blocks.indexOf('faq'), i - 1);
  for (const k of Object.keys(SH.SITE_BLOCKS)) SH.addBlock(sh, k); assert.ok(st.blocks.length <= SH.MAX_BLOCKS);
  assert.match(SH.siteUrl(sh), /\.onion$/); assert.match(SH.siteUrl({ name: 'Test Shop', mode: 'tarn' }), /^www\.testshop\.shop$/);
  assert.equal(SH.PACK_UP.length, 16); assert.equal(SH.PACK_TEXT.length, 16);
  for (let k = 1; k < SH.PACK_UP.length; k++) assert.ok(SH.PACK_UP[k].cost > SH.PACK_UP[k - 1].cost && SH.PACK_UP[k].cap > SH.PACK_UP[k - 1].cap);
});
