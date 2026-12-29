import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/sim/data.js';
import * as E from '../src/sim/economy.js';
import * as M from '../src/world/map.js';
import { STREETS, BLOCKS, CONCERT, RIVER } from '../src/world/paris.js';

M.setTheme('paris');

test('Saint-Valéry: Bonuswelt nach Terra Grande, eigene Ortsnamen, letzte Welt, ohne Residenz und Nachtclub', () => {
  const W = D.WORLDS[D.PARIS_WORLD];
  assert.equal(W.theme, 'paris'); assert.equal(W.cap, 35); assert.ok(W.cost > D.WORLDS[D.TERRA_WORLD].cost);
  assert.equal(D.LOCAL.paris.village, 'Saint-Valéry');
  const s = E.newGame(); s.world = D.PARIS_WORLD; s.map = 'paris'; s.cash = 1e12;
  assert.equal(E.buyResidenz(s).ok, false, 'keine Residenz');
  assert.equal(E.buildClub(s).ok, false, 'kein Nachtclub, kein Dachkonzert');
  assert.equal(D.WORLDS.length, D.PARIS_WORLD + 1, 'Saint-Valéry ist die letzte Welt');
  assert.equal(E.advanceWorld(s).ok, false, 'keine Welt danach');
});

test('Saint-Valéry: Felder liegen auf Hausdächern (2–4 Geschosse) und nie auf Straßen oder im Fluss', () => {
  for (const r of D.ALL_RECTS) {
    assert.ok(r.y - r.ground >= 6.5 && r.y - r.ground <= 13.5, `Dachhöhe ${r.key}`);
    for (const [x, z] of [[r.x - r.w / 2, r.z - r.d / 2], [r.x + r.w / 2, r.z + r.d / 2], [r.x, r.z]]) {
      assert.equal(STREETS.find((s) => x > s[0] && x < s[2] && z > s[1] && z < s[3]), undefined, `Feld ${r.key} auf Straße`);
      assert.equal(M.waterAt(x, z), null, `Feld ${r.key} im Wasser`);
    }
  }
  const inB = (r) => Object.values(BLOCKS).some((b) => r.x > b[0] && r.x < b[2] && r.z > b[1] && r.z < b[3]);
  assert.ok(D.ALL_RECTS.filter((r) => r.parcel === 'hof').every(inB), 'Hof-Felder liegen in Häuserblocks');
});

test('Saint-Valéry: Fluss mit Quais, Eckhaus am Boulevard, flache Stadt', () => {
  assert.equal(M.waterAt(0, (RIVER.z0 + RIVER.z1) / 2), 'fluss');
  assert.equal(M.heightAt(-90, 38), 2);
  assert.equal(D.CLUB.x, CONCERT.x);
  assert.ok(!STREETS.some((s) => CONCERT.x0 < s[2] && CONCERT.x1 > s[0] && CONCERT.z0 < s[3] && CONCERT.z1 > s[1]), 'Konzerthaus nicht auf einer Straße');
});

import { PARIS_SITES, PARIS_FILL, PARIS_ROUTES, PARIS_PATROL, WALK, PARIS_PLOTS, PARIS_LANDMARKS, parisCityHouses, parisStreet, etoileAt, ETOILE, PARIS_PROPS } from '../src/world/paris.js';
import { footprint } from '../src/world/parisroof.js';
const houseOf = (r) => footprint(r, D.ALL_RECTS);
const overlap = (a, b, tol = 0.05) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > tol && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > tol;
const allHouses = () => [
  ...D.ALL_RECTS.map((r) => ({ id: `feld ${r.key}`, r: houseOf(r) })),
  ...Object.entries(PARIS_SITES).map(([id, S]) => ({ id, r: S.r })),
  ...PARIS_FILL.map((f, i) => ({ id: `zeile ${i}`, r: f.slice(0, 4) })),
  { id: 'konzerthaus', r: [CONCERT.x0, CONCERT.z0, CONCERT.x1, CONCERT.z1] },
  ...Object.entries(PARIS_PLOTS).map(([id, p]) => ({ id: `grundstück ${id}`, r: p.r })),
  ...Object.entries(PARIS_PROPS).filter(([, p]) => p.r).map(([id, p]) => ({ id: `immobilie ${id}`, r: p.r })),
  { id: 'versandzentrum', r: [M.VZSITE.x0, M.VZSITE.z0, M.VZSITE.x1, M.VZSITE.z1] },
  ...parisCityHouses(D.ALL_RECTS.map(houseOf)).map((h, i) => ({ id: `stadthaus ${i} (${h.r.join(',')})`, r: h.r })),
];

test('Saint-Valéry: ganze Stadt bebaut, Häuser zeigen zur Straße, Flächen für Wahrzeichen bleiben frei', () => {
  const C = parisCityHouses(D.ALL_RECTS.map(houseOf));
  assert.ok(C.length > 300, `nur ${C.length} Stadthäuser`);
  for (const h of C) {
    const [x0, z0, x1, z1] = h.r;
    assert.ok(h.fronts.some((f) => { const [px, pz] = f === 'n' ? [(x0 + x1) / 2, z0 - 0.5] : f === 's' ? [(x0 + x1) / 2, z1 + 0.5] : f === 'w' ? [x0 - 0.5, (z0 + z1) / 2] : [x1 + 0.5, (z0 + z1) / 2]; return parisStreet(px, pz) || Math.abs(px) > 280 || Math.abs(pz) > 280; }), `Haus ${h.r} ohne Straßenseite`);
    for (const L of Object.values(PARIS_LANDMARKS)) {
      if (Array.isArray(L.r)) assert.ok(!overlap(h.r, L.r), `Haus ${h.r} in ${L.name}`);
      else { const dx = Math.max(x0 - L.x, 0, L.x - x1), dz = Math.max(z0 - L.z, 0, L.z - z1); assert.ok(Math.hypot(dx, dz) >= L.r - 0.01, `Haus ${h.r} im ${L.name}`); }
    }
  }
  for (const [id, p] of Object.entries(PARIS_PROPS)) {
    if (p.r) { const [x0, z0, x1, z1] = p.r, f = p.f[0], [px, pz] = f === 'n' ? [(x0 + x1) / 2, z0 - 0.5] : f === 's' ? [(x0 + x1) / 2, z1 + 0.5] : f === 'w' ? [x0 - 0.5, (z0 + z1) / 2] : [x1 + 0.5, (z0 + z1) / 2]; assert.ok(parisStreet(px, pz), `Immobilie ${id} zeigt zur Straße`); }
    else if (id === 'fischerboot') assert.equal(M.waterAt(p.x, p.z), 'fluss');
    else assert.ok(!parisStreet(p.x, p.z) && !etoileAt(p.x, p.z), `${id} nicht auf der Straße`);
  }
  for (const [id, p] of Object.entries(PARIS_PLOTS)) { assert.equal(D.PLOTS[id].x, (p.r[0] + p.r[2]) / 2); const L = PARIS_LANDMARKS.halle.r; assert.ok(!overlap(p.r, L), id); }
  const vz = [M.VZSITE.x0, M.VZSITE.z0, M.VZSITE.x1, M.VZSITE.z1], H = PARIS_LANDMARKS.halle.r; assert.ok(vz[0] >= H[0] && vz[2] <= H[2] && vz[1] >= H[1] && vz[3] <= H[3], 'Versandzentrum in der Markthallen-Fläche');
});

test('Saint-Valéry: kein Haus auf einer Straße, keine Häuser übereinander', () => {
  const H = allHouses();
  for (const h of H) for (const s of STREETS) assert.ok(!overlap(h.r, s), `${h.id} liegt auf ${s[5]}`);
  for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) assert.ok(!overlap(H[i].r, H[j].r, 0.3), `${H[i].id} überschneidet ${H[j].id}`);
});

test('Saint-Valéry: Fahrzeuge fahren nur auf Fahrbahnen, Fußgänger und Wachen nur auf Gehwegen', () => {
  const H = allHouses(), onRoad = (x, z) => etoileAt(x, z) === 'road' || (etoileAt(x, z) !== 'island' && etoileAt(x, z) !== 'walk' && onRoadS(x, z)), onRoadS = (x, z) => STREETS.some((s) => { if (!(x >= s[0] && x <= s[2] && z >= s[1] && z <= s[3])) return false; const w = WALK[s[4]], ns = s[2] - s[0] < s[3] - s[1], d = ns ? Math.min(x - s[0], s[2] - x) : Math.min(z - s[1], s[3] - z); return d >= w - 0.01; });
  // Einmündungen: die Fahrbahn einer Straße läuft über den Gehweg der Querstraße bis auf deren Fahrbahn
  const roadBand = (s, x, z) => { const w = WALK[s[4]], ns = s[2] - s[0] < s[3] - s[1]; return ns ? x >= s[0] + w && x <= s[2] - w && z >= s[1] - 5 && z <= s[3] + 5 : z >= s[1] + w && z <= s[3] - w && x >= s[0] - 5 && x <= s[2] + 5; };
  const onRoad0 = onRoad, inAny = (x, z) => STREETS.some((s) => x >= s[0] && x <= s[2] && z >= s[1] && z <= s[3]);
  const onRoadJ = (x, z) => onRoad0(x, z) || (inAny(x, z) && STREETS.some((s) => roadBand(s, x, z)));
  const inStreet = (x, z) => (etoileAt(x, z) && etoileAt(x, z) !== 'island') || inStreet0(x, z), inStreet0 = (x, z) => STREETS.some((s) => x >= s[0] - 0.01 && x <= s[2] + 0.01 && z >= s[1] - 0.01 && z <= s[3] + 0.01) || (z >= RIVER.quayN && z <= RIVER.z0);
  const walk = (P, ok, what) => { for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az)); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (Math.abs(x) > 280 || Math.abs(z) > 280) continue;
    assert.ok(ok(x, z), `${what} bei ${x.toFixed(1)}, ${z.toFixed(1)}`); assert.ok(!H.some((h) => x > h.r[0] + 0.05 && x < h.r[2] - 0.05 && z > h.r[1] + 0.05 && z < h.r[3] - 0.05), `${what} durch ein Haus bei ${x.toFixed(1)}, ${z.toFixed(1)}`); } } };
  PARIS_ROUTES.drive.forEach((P, i) => walk(P, onRoad, `Fahrroute ${i}`));
  PARIS_ROUTES.bike.forEach((P, i) => walk(P, onRoad, `Radspur ${i}`)); PARIS_ROUTES.vans.forEach((P, i) => walk(P, onRoad, `Lieferwagen ${i}`));
  walk(PARIS_ROUTES.van, onRoad, 'Lieferwagen'); walk(PARIS_ROUTES.truck, onRoad, 'Lkw');
  walk(M.VZSITE.path.slice(1), onRoadJ, 'Versand-Lkw');
  PARIS_ROUTES.walk.forEach((P, i) => walk(P, inStreet, `Gehweg ${i}`));
  PARIS_ROUTES.city.forEach((P, i) => walk(P, inStreet, `Stadtgehweg ${i}`));
  PARIS_ROUTES.park.forEach((P, i) => walk(P, (x, z) => [PARIS_LANDMARKS.jardin.r, PARIS_LANDMARKS.square.r].some((r) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]), `Parkweg ${i}`));
  walk([...PARIS_PATROL, PARIS_PATROL[0]], inStreet, 'Streife');
  // Sternplatz: Fahrspuren kreisen um die Insel mit dem Bogen
  assert.ok(PARIS_ROUTES.drive.some((P) => P.some(([x, z]) => Math.abs(Math.hypot(x - ETOILE.x, z - ETOILE.z) - 17) < 0.5)), 'Kreisverkehr wird befahren');
});

test('Saint-Valéry: Versandzentrum heißt Markthalle, gleiche Werte', () => {
  const s = { world: D.PARIS_WORLD }, L = D.vzLevels(s);
  assert.equal(L.length, D.VZ_LEVELS.length); assert.equal(L[0].name, 'Erster Pavillon'); assert.equal(L[3].cap, D.VZ_LEVELS[3].cap);
  assert.equal(D.vzLevels({ world: 0 })[0].name, D.VZ_LEVELS[0].name);
});

import { JARDIN, SQUARE } from '../src/world/parisparks.js';
test('Saint-Valéry: Park und Square liegen in ihren Flächen, Pavillon und Karussell nicht auf Wegen der Immobilien', () => {
  const inR = (p, r, m = 0) => p[0] > r[0] + m && p[0] < r[2] - m && p[1] > r[1] + m && p[1] < r[3] - m;
  for (const p of Object.values(JARDIN)) assert.ok(inR(p, PARIS_LANDMARKS.jardin.r, 6));
  assert.ok(inR(SQUARE.stand, PARIS_LANDMARKS.square.r, 8));
  const o = PARIS_PROPS.olivenhain, m = PARIS_PROPS.marktstand;
  assert.ok(Math.hypot(JARDIN.cafe[0] - o.x, JARDIN.cafe[1] - o.z) > 14, 'Café nicht im Olivenhain');
  assert.ok(Math.hypot(SQUARE.stand[0] - m.x, SQUARE.stand[1] - m.z) > 14, 'Pavillon nicht am Marktstand');
});

import { FOOTBRIDGE, BRIDGES } from '../src/world/paris.js';
test('Saint-Valéry: Fußgängerbrücke liegt frei zwischen den Steinbrücken und Hausbooten', () => {
  for (const B of BRIDGES) assert.ok(Math.abs(B.x - FOOTBRIDGE.x) > B.w / 2 + FOOTBRIDGE.w / 2 + 10);
  for (const x of [-190, -60, 110, -150, 60, 230]) assert.ok(Math.abs(x - FOOTBRIDGE.x) > 11 + FOOTBRIDGE.w / 2 + 1, `Hausboot bei ${x}`);
});

test('Alte Spielstände aus Welt 12 landen in Saint-Valéry, das Geld kommt mit', async () => {
  const { load, slotKey, KEY, META } = await import('../src/sim/save.js');
  const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  const a = E.newGame(1); a.world = 11; a.map = 'paris'; a.cash = 5e9; a.immo = { b: {} }; a.fest = {};
  const b = E.newGame(2); b.world = D.PARIS_WORLD; b.map = 'paris'; b.cash = 1e6; b.day = 77;
  st.setItem(KEY, JSON.stringify(a)); st.setItem(slotKey(11), JSON.stringify(a)); st.setItem(slotKey(D.PARIS_WORLD), JSON.stringify(b)); st.setItem(META, JSON.stringify({ max: 11 }));
  const s = load(st);
  assert.equal(s.world, D.PARIS_WORLD); assert.equal(s.day, 77); assert.equal(s.cash, 1e6 + 5e9);
  assert.equal(s.immo, undefined); assert.equal(m.has(slotKey(11)), false); assert.equal(JSON.parse(m.get(META)).max, D.PARIS_WORLD);
  m.clear(); st.setItem(KEY, JSON.stringify(a)); const n = load(st);
  assert.equal(n.world, D.PARIS_WORLD); assert.equal(n.company, a.company); assert.ok(n.cash >= 5e9);
});
