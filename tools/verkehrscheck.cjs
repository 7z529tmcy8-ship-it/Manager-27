// node tools/verkehrscheck.cjs <weltIndex> [sekunden]
// Baut alles maximal aus und beobachtet alle fahrenden Dinge: Fahrten durch Gebäude, Mauern, Felder, Wasser,
// Landebahn, Höhensprünge. Prüft außerdem Straßen gegen Felder/Grundstücke und Gleis-/Straßenhöhenprofile.
const { execSync } = require('child_process');
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const W = +process.argv[2], SEC = +(process.argv[3] ?? 30);
const MAPS = ['gruen', 'wueste', 'lagune', 'russland', 'tropen', 'atoll', 'dschungel', 'mexiko', 'thai', 'terra'];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 700, height: 500 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4180/', { waitUntil: 'load' }); await p.waitForTimeout(2500);
  await p.click('#i-new'); await p.waitForTimeout(400); await p.click('.sugg button'); await p.click('#c-next'); await p.waitForTimeout(300); await p.click('#c-ok'); await p.waitForTimeout(800);
  await p.evaluate(([w, m]) => { const r = window.__rif, s = r.s; s.world = w; s.map = m; r.api.save(); }, [W, MAPS[W]]);
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(W === 9 ? 13000 : 3000); if (await p.$('#i-cont')) { await p.click('#i-cont'); await p.waitForTimeout(500); }
  const out = await p.evaluate(async (SEC) => {
    const r = window.__rif, s = r.s, E = r.E, D = await import('/src/sim/data.js'), SH = await import('/src/sim/shop.js'), M = await import('/src/world/map.js');
    r.setSpeed(0); s.cash = 1e14; s.reputation = 100;
    const rep = (f, n = 99) => { for (let i = 0; i < n; i++) { const x = f(); if (!x?.ok) break; } };
    for (const k of Object.keys(D.UPGRADES)) rep(() => E.buyUpgrade(s, k)); for (const k of D.LAND_ORDER) E.buyLand(s, k); rep(() => E.buyField(s));
    const T = ['farm', 'lager', 'ranch', 'logistik']; D.PLOT_ORDER.forEach((id, i) => { E.buyPlot(s, id); rep(() => E.buildPlot(s, id, T[i % 4])); });
    E.buyResidenz(s); for (const id of Object.keys(D.RES_PARTS)) E.buildResPart(s, id); rep(() => E.buildClub(s)); rep(() => E.buildMarina(s)); rep(() => E.buildFleet(s)); rep(() => E.buildPort(s));
    rep(() => E.buildCanopy(s)); E.buildGarden(s); rep(() => E.buildHacienda(s)); for (const id of Object.keys(D.HAC_PARTS)) E.buildHacPart(s, id);
    const sh = SH.ensureShop(s); sh.open = true; rep(() => SH.upgradePacking(s)); rep(() => E.buildVZ(s));
    s.hour = 11; s.attention = 60; r.api.changed(); await new Promise((res) => setTimeout(res, 2500));
    for (const m of ['lkw', 'shoplkw', 'pizza', 'van', 'van']) r.life.ship?.(m, 3, 15);   // Lieferfahrzeuge sofort losschicken
    const TH = await import('/vendor/three.module.min.js'), ray = new TH.Raycaster(), down = new TH.Vector3(0, -1, 0);
    const res = new Map(); const add = (k, v) => { if (!res.has(k)) res.set(k, v); };
    // Hindernisse: alle anklickbaren Bauten (Farm und Welt), mit Box
    const obst = [];
    for (const g of [...r.farm.pickables, ...(r.world?.pickables ?? [])]) { const pk = g.userData.pick; if (!pk) continue; const name = pk.kind + (pk.id != null ? ':' + pk.id : ''); if (/^(field|land|plot)/.test(name)) continue; const bb = new TH.Box3().setFromObject(g); if (!isFinite(bb.min.x)) continue; obst.push({ name, bb, g }); }
    const fields = D.fieldRects(s).slice(0, s.fields.length);
    const hitBuilding = (x, y, z) => { for (const o of obst) { const q = o.bb; if (x < q.min.x + 0.6 || x > q.max.x - 0.6 || z < q.min.z + 0.6 || z > q.max.z - 0.6 || y > q.max.y || y + 2 < q.min.y) continue;
      ray.set(new TH.Vector3(x, y + 40, z), down); const h = ray.intersectObject(o.g, true).filter((q2) => q2.object.material?.visible !== false && q2.object.visible); if (h.some((q2) => q2.point.y > y + 1.0 && q2.point.y < y + 3.5)) return o.name; } return null; };
    // ---- 1) Straßen gegen Felder, Grundstücke, Gebäude (statisch) ----
    const piste = M.PADS.piste;
    for (const rd of M.ROADS) for (let k = 0; k < rd.p.length - 1; k++) { const [ax, az] = rd.p[k], [bx, bz] = rd.p[k + 1], L = Math.hypot(bx - ax, bz - az);
      for (let u = 0; u <= L; u += 1) { const x = ax + (bx - ax) * u / L, z = az + (bz - az) * u / L;
        const f = fields.findIndex((q) => Math.abs(x - q.x) < q.w / 2 - 0.5 && Math.abs(z - q.z) < q.d / 2 - 0.5); if (f >= 0) add('road-field-' + f, `STRASSE ÜBER FELD ${f} bei ${Math.round(x)},${Math.round(z)}`);
        if (piste && x > piste.x0 + 1 && x < piste.x1 - 1 && z > piste.z0 + 1 && z < piste.z1 - 1) add('road-piste', `STRASSE ÜBER LANDEBAHN bei ${Math.round(x)},${Math.round(z)}`);
        for (const [id, P] of Object.entries(D.PLOTS)) { if (!s.plots?.[id]) continue; const inner = Math.abs(x - P.x) < P.w / 2 - 1.5 && Math.abs(z - P.z) < P.d / 2 - 1.5; if (inner) add('road-plot-' + id, `STRASSE DURCH GRUNDSTÜCK ${id} bei ${Math.round(x)},${Math.round(z)}`); } } }
    // ---- 2) Fahrende Dinge beobachten ----
    const objs = []; r.scene.traverse((o) => { if (o.isInstancedMesh || o === r.scene || o.isLight || o.isCamera) return; const n = o.name || ''; if (/^(fz:|zug|traktor|flugzeug)/.test(n) || (o.parent && (o.parent.parent === r.scene || o.parent === r.scene) && !o.isMesh)) objs.push(o); });
    const wp = (o) => { o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; return [e[12], e[13], e[14]]; };
    const size = new Map(); for (const o of objs) { const bb = new TH.Box3().setFromObject(o); size.set(o, isFinite(bb.min.x) ? Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) : 0); }
    for (let i = objs.length - 1; i >= 0; i--) { const sz = size.get(objs[i]); if (!/^(fz:|zug|traktor)/.test(objs[i].name || '') && (sz < 2.6 || sz > 40)) objs.splice(i, 1); }   // Figuren, Tiere und Kulissen nicht
    const last = new Map(); for (const o of objs) last.set(o, wp(o));
    r.setSpeed(1); const t0 = performance.now(); let n = 0;
    while (performance.now() - t0 < SEC * 1000) {
      await new Promise((res2) => setTimeout(res2, 120)); n++;
      for (const o of objs) { let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) { vis = false; break; } if (!vis) { last.set(o, wp(o)); continue; }
        const [x, y, z] = wp(o), q = last.get(o), mv = Math.hypot(x - q[0], z - q[2]); if (mv < 0.05) continue; last.set(o, [x, y, z]);
        const name = o.name || o.type; if (name === 'tier') continue; if (name === 'flugzeug' || /^Mesh$|^Group$/.test(name) && y > 5) continue;
        const g = M.heightAt(x, z), w = M.waterAt(x, z);
        if (y > g + 4 && !w) continue;                                                     // fliegt (Drohne, Heli)
        if (y < 0.9 && w) continue;                                                        // Boot
        const key = name + '@' + Math.round(x / 20) + ',' + Math.round(z / 20);
        const hb = hitBuilding(x, y, z); if (hb) add('b' + key, `FAHRT DURCH ${hb}: ${name} bei ${Math.round(x)},${Math.round(z)}`);
        if (name !== 'traktor') { const f = fields.findIndex((q2) => Math.abs(x - q2.x) < q2.w / 2 - 1 && Math.abs(z - q2.z) < q2.d / 2 - 1); if (f >= 0 && y < (fields[f].y ?? 0) + 3) add('f' + name + f, `FAHRT ÜBER FELD ${f}: ${name} bei ${Math.round(x)},${Math.round(z)}`); }
        if (piste && name !== 'flugzeug' && x > piste.x0 + 1 && x < piste.x1 - 1 && z > piste.z0 + 1 && z < piste.z1 - 1) add('p' + name, `AUF LANDEBAHN: ${name} bei ${Math.round(x)},${Math.round(z)}`);
        if (w && y >= 0.9 && y < 1.2 && !M.roadAt(x, z) && name.startsWith('fz')) add('w' + key, `IM WASSER: ${name} bei ${Math.round(x)},${Math.round(z)}`);
        if (mv < 4 && Math.abs(y - q[1]) > 0.7) add('h' + key, `HÖHENSPRUNG ${(y - q[1]).toFixed(1)} m: ${name} bei ${Math.round(x)},${Math.round(z)}`);
      }
    }
    r.setSpeed(0);
    return { objs: objs.length, obst: obst.length, samples: n, res: [...res.values()] };
  }, SEC);
  console.log(`== Welt ${W + 1} ${MAPS[W]}: ${out.objs} Objekte, ${out.obst} Bauten, ${out.samples} Stichproben, ${out.res.length} Funde`);
  for (const l of out.res.slice(0, 60)) console.log('  ' + l);
  if (errs.length) console.log('  FEHLER: ' + errs.slice(0, 3).join(' | '));
  await b.close();
})();
