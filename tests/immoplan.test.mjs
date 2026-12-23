import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/sim/economy.js';
import * as I from '../src/sim/immo.js';
import * as PL from '../src/sim/immoplan.js';
import * as PO from '../src/sim/portal.js';
import * as M from '../src/world/map.js';

M.setTheme('paris');
const start = () => { const s = I.startImmo(Object.assign(E.newGame(7), { world: I.IMMO_WORLD, map: 'paris' })); s.cash = 5e10; return s; };
const tick = (s, h) => { for (let k = 0; k < h; k++) I.immoHour(s); };
const big = () => I.immoBuildings().filter((B) => B.floors >= 3 && B.units >= 10);
const own = (s, B, mods = [], use = 'wohnen') => { I.buyBuilding(s, B.id); const o = I.immoOf(s).b[B.id]; o.mods = [...mods]; o.use = use; o.fill = 0.8; return o; };
const ALL = ['fassade', 'balkone', 'aufzug', 'dach', 'lobby', 'licht', 'penthouse', 'luxus', 'garage', 'dachrest', 'maisonette'];

test('Migration: Standardplan ergibt exakt die bisherigen Einnahmen (alle Nutzungen, Penthouse, Maisonette, Garage, Ferien)', () => {
  const s = start(); PO.openPortal(s, 'Test');
  const cases = [['wohnen', []], ['wohnen', ALL], ['gewerbe', ['fassade']], ['restaurant', ['fassade', 'dach']], ['hotel', ['fassade', 'aufzug', 'lobby', 'penthouse']], ['club', ['fassade', 'licht', 'garage']], ['wohnen', ['aufzug', 'maisonette', 'penthouse']]];
  big().slice(0, cases.length * 2).forEach((B, i) => {
    const [use, mods] = cases[i % cases.length], o = own(s, B, mods, use);
    if (i === 3) { PO.toggleFerien(s, B.id); o.fill = 0.6; }
    const old = I.buildingStats(s, B, o);
    const P = PL.defaultPlan(s, B, o), nw = I.buildingStats(s, B, { ...o, plan: P, ffill: o.fill });
    assert.ok(Math.abs(nw.income - old.income) <= Math.max(1, old.income * 1e-9), `${use} ${mods.join('+')}: ${old.income} → ${nw.income}`);
    assert.equal(nw.units, old.units, `${use}: Einheiten`);
    assert.ok(Math.abs(nw.costs - old.costs) < 1, `${use}: Kosten`);
    assert.equal(PL.planProblems(B, o, P).length, 0, `${use}: Standardplan gültig`);
  });
  // Häuser ohne eigene Planung speichern nichts Neues
  assert.ok(Object.values(I.immoOf(s).b).every((o) => !o.plan));
});

test('Gemischtes Haus: Café im EG, Miete, Ferien, Luxus-Penthouse, Dachrestaurant, Tiefgarage', () => {
  const s = start(); PO.openPortal(s, 'Test');
  const B = big()[3], o = own(s, B, ALL);
  const P = PL.clonePlan(PL.planOf(s, B, o)), lv = (k) => P.levels.find((l) => l.k === k);
  PL.setUnitType(P, lv('eg').u.map((u) => u.id), 'cafe');
  PL.setUnitType(P, lv('o2').u.map((u) => u.id), 'ferien');
  PL.setUnitType(P, lv('pent').u.map((u) => u.id), 'miete'); PL.setUnitClass(P, lv('pent').u.map((u) => u.id), 2);
  PL.setArea(P, 'dach', 'restaurant'); PL.setArea(P, 'keller', 'garage');
  const before = I.buildingStats(s, B, o).income, pv = PL.previewPlan(s, B.id, P, I.buildingStats);
  assert.ok(pv.ok, pv.why); assert.ok(pv.cost > 0 && pv.days >= 1 && pv.after > pv.before, JSON.stringify(pv));
  const cash = s.cash, r = PL.applyPlan(s, B.id, P, I.buildingStats); assert.ok(r.ok, r.why); assert.equal(s.cash, cash - pv.cost);
  // Während der Umplanung bleiben unveränderte Einheiten vermietet
  assert.ok(I.buildingStats(s, B, o).income > 0 && I.buildingStats(s, B, o).income < before * 1.01);
  tick(s, pv.days * 24 + 1);
  assert.ok(!o.work && o.plan, 'fertig'); assert.ok(s.portal.ferien[B.id], 'Ferienwohnungen im Portal');
  const st = I.buildingStats(s, B, o); assert.ok(st.planned && st.nL > 0 && st.nF > 0 && st.roofInc > 0 && st.extra > 0);
  tick(s, 30); assert.ok(o.ffill > 0 && o.fill > 0, 'Ferienbelegung und Mieter getrennt');
  const apts = I.apartments(s, B, o); assert.ok(apts.some((a) => a.t === 'cafe') && apts.some((a) => a.ferien) && apts.some((a) => a.pent && a.c === 2));
  assert.equal(PL.planProblems(B, o, o.plan).length, 0);
});

test('Wohnungen zusammenlegen, teilen, Maisonette, Namen bleiben an stabilen IDs', () => {
  const s = start(); const B = big()[5], o = own(s, B, ['aufzug', 'maisonette', 'fassade']);
  const P = PL.clonePlan(PL.planOf(s, B, o)), l1 = P.levels.find((l) => l.k === 'o1'), keep = P.levels.find((l) => l.k === 'o2').u[0].id, n0 = l1.u.length;
  assert.ok(n0 >= 2, 'mindestens zwei Wohnungen auf der Etage');
  PL.setUnitName(s, B.id, keep, 'Atelier Rose');
  assert.ok(PL.mergeUnits(P, l1.u[0].id)); assert.equal(l1.u.length, n0 - 1); assert.equal(l1.u[0].n, 2);
  assert.ok(PL.makeMaisonette(P, l1.u[0].id, o)); assert.equal(l1.u[0].kind, 'mais');
  assert.ok(PL.splitUnit(P, l1.u[0].id)); assert.equal(l1.u.length, n0);
  assert.equal(PL.planProblems(B, o, P).length, 0);
  assert.ok(PL.applyPlan(s, B.id, P, I.buildingStats).ok); tick(s, 24 * 7);
  assert.ok(PL.findUnit(o.plan, keep), 'unveränderte Einheit behält ihre ID');
  assert.equal(I.apartments(s, B, o).find((a) => a.id === keep).name, 'Atelier Rose');
  PL.setProjectName(s, B.id, 'Maison Rose'); assert.equal(o.pname, 'Maison Rose');
});

test('Unpassende Nutzungen werden abgelehnt (Hotel ohne Lobby, Laden im OG, Dachrestaurant ohne Umbau)', () => {
  const s = start(); const B = big()[6], o = own(s, B, ['fassade', 'dach']);
  const P = PL.clonePlan(PL.planOf(s, B, o));
  assert.ok(PL.typeBlock(o, 'o1', 'hotel')); assert.ok(PL.typeBlock(o, 'o1', 'laden')); assert.equal(PL.typeBlock(o, 'eg', 'laden'), null);
  PL.setArea(P, 'dach', 'restaurant'); assert.ok(!PL.previewPlan(s, B.id, P, I.buildingStats).ok);
  assert.ok(!PL.levelKeys(B, o).includes('keller'), 'Keller nur mit Tiefgarage');
});

test('Mehrfachbearbeitung und Vorlagen: ganzer Block, nur passende Häuser/Etagen ändern sich', () => {
  const s = start(); const B0 = big()[8], H = I.blockHouses(B0.block).slice(0, 4);
  H.forEach((B, i) => own(s, B, i % 2 ? ['fassade'] : []));
  const ids = PL.blockIds(s, B0.block), roles = { eg: { t: 'laden' }, top: { c: 1 } };
  const pv = PL.bulkPreview(s, ids, roles, I.buildingStats);
  assert.ok(pv.skippedFloors > 0, 'Häuser ohne Fassade: Laden und Gehoben gehen nicht');
  const r = PL.bulkApply(s, ids, roles, I.buildingStats); assert.ok(r.ok, r.why);
  tick(s, 24 * 7);
  for (const id of ids) { const o = I.immoOf(s).b[id], has = o.mods.includes('fassade'); if (has) assert.ok(o.plan.levels.find((l) => l.k === 'eg').u.every((u) => u.t === 'laden'), id); else assert.ok(!o.plan || o.plan.levels.find((l) => l.k === 'eg').u.every((u) => u.t === 'miete'), id); }
  const B = I.immoById(ids.find((id) => I.immoOf(s).b[id].plan)), t = PL.saveTemplate(s, 'Laden unten', PL.captureRoles(B, I.immoOf(s).b[B.id].plan));
  assert.equal(I.immoOf(s).tpl.length, 1); assert.equal(t.roles.eg.t, 'laden');
});

test('Logis: Bewerber bewerben sich auf eine bestimmte Einheit, Annehmen füllt das Haus', () => {
  const s = start(); PO.openPortal(s, 'Test'); s.portal.auto = false;
  const B = big()[10], o = own(s, B, ['fassade']); o.fill = 0.2;
  for (let k = 0; k < 200 && !s.portal.apps.length; k++) PO.portalHour(s);
  const a = s.portal.apps[0]; assert.ok(a && a.u && a.ul, 'Bewerbung mit Einheit');
  const f0 = o.fill; assert.ok(PO.acceptApp(s, a.id).ok); assert.ok(o.fill > f0);
});

test('Ältere Spielstände: Häuser ohne Plan laden unverändert, neue Umbauten ergänzen Etagen im Plan', () => {
  const s = start(); const B = big()[12], o = own(s, B, ['fassade', 'aufzug']);
  const json = JSON.parse(JSON.stringify(s)); const inc = I.buildingStats(json, B, json.immo.b[B.id]).income;
  assert.ok(Math.abs(inc - I.buildingStats(s, B, o).income) < 1);
  const P = PL.clonePlan(PL.planOf(s, B, o)); PL.setUnitClass(P, [P.levels[1].u[0].id], 1); PL.applyPlan(s, B.id, P, I.buildingStats); tick(s, 24 * 3);
  assert.ok(o.plan && !o.work); assert.ok(I.buildMod(s, B.id, 'penthouse').ok); tick(s, 24 * 7);
  assert.ok(o.plan.levels.some((l) => l.k === 'pent'), 'Penthouse-Etage ergänzt'); assert.equal(PL.planProblems(B, o, o.plan).length, 0);
  assert.equal(I.setUse(s, B.id, 'hotel').ok, false, 'Nutzung des ganzen Hauses nur ohne eigene Planung');
  assert.ok(PL.resetPlan(s, B.id).ok); assert.ok(!o.plan);
});

test('Welt 12 Neustart: frisches Startgeld, keine Häuser, Firma bleibt', async () => {
  const E = await import('../src/sim/economy.js'); const IM = await import('../src/sim/immo.js');
  const s = E.newGame(); s.world = IM.IMMO_WORLD; IM.startImmo(s); s.company = 'Testfirma'; s.archive = [{ world: 9 }];
  s.cash = 9e9; IM.immoOf(s).b.x = { use: 'wohnen', level: 3 }; s.playSec = 100;
  const r = E.restartImmo(s); assert.ok(r.ok);
  assert.equal(r.next.cash, IM.IMMO_START); assert.equal(Object.keys(IM.immoOf(r.next).b).length, 0);
  assert.equal(r.next.company, 'Testfirma'); assert.equal(r.next.archive.length, 1); assert.equal(r.next.world, IM.IMMO_WORLD);
  const t = E.newGame(); t.world = 9; assert.equal(E.restartImmo(t).ok, false);
});
