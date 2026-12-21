// node tools/weltcheck.cjs <weltIndex 0-8>  – baut alles aus und prüft: Gebäude im Wasser, schwebend, Überschneidungen, Straßen durch Häuser, Fahrzeuge an Land. Braucht Server auf localhost:4180.
const { execSync } = require('child_process');
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const W = +process.argv[2], MAP = process.argv[3], SHOT = process.argv[4];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 600 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4180/', { waitUntil: 'load' }); await p.waitForTimeout(2500);
  await p.click('#i-new'); await p.waitForTimeout(400); await p.click('.sugg button'); await p.click('#c-next'); await p.waitForTimeout(300); await p.click('#c-ok'); await p.waitForTimeout(800);
  await p.evaluate(([W, MAP]) => { const r = window.__rif, s = r.s; s.world = W; s.map = MAP || ['gruen','wueste','lagune','russland','tropen','atoll','dschungel','mexiko','thai'][W]; r.api.save(); }, [W, MAP]);
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(2500); if (await p.$('#i-cont')) { await p.click('#i-cont'); await p.waitForTimeout(500); }
  const out = await p.evaluate(async () => {
    const r = window.__rif, s = r.s, E = r.E, D = await import('/src/sim/data.js'), SH = await import('/src/sim/shop.js'), LAB = await import('/src/sim/lab.js'), M = await import('/src/world/map.js');
    r.setSpeed(0); s.cash = 1e14; s.reputation = 100;
    const rep = (f, n = 99) => { for (let i = 0; i < n; i++) { const x = f(); if (!x?.ok) break; } };
    for (const k of Object.keys(D.UPGRADES)) rep(() => E.buyUpgrade(s, k)); for (const k of D.LAND_ORDER) E.buyLand(s, k); rep(() => E.buyField(s));
    s.fields.forEach((f, i) => rep(() => E.buildGreenhouse(s, i), i % 3 ? 8 : 0));
    const T = ['farm', 'lager', 'ranch', 'logistik']; D.PLOT_ORDER.forEach((id, i) => { E.buyPlot(s, id); rep(() => E.buildPlot(s, id, T[i % 4])); });
    E.buyResidenz(s); for (const id of Object.keys(D.RES_PARTS)) E.buildResPart(s, id); rep(() => E.buildClub(s)); rep(() => E.buildMarina(s)); rep(() => E.buildFleet(s)); rep(() => E.buildPort(s));
    rep(() => E.buildCanopy(s)); E.buildGarden(s); rep(() => E.buildHacienda(s)); for (const id of Object.keys(D.HAC_PARTS)) E.buildHacPart(s, id);
    const sh = SH.ensureShop(s); sh.open = true; rep(() => SH.upgradePacking(s)); rep(() => E.buildVZ(s));
    r.api.changed(); await new Promise((res) => setTimeout(res, 2500));
    // Prüfung
    const THREE = r.scene.constructor; const boxes = [];
    const B3 = (o) => { const bb = { min: { x: 1e9, y: 1e9, z: 1e9 }, max: { x: -1e9, y: -1e9, z: -1e9 } }; o.updateWorldMatrix(true, true); o.traverse((m) => { if (!m.isMesh || !m.geometry || m.material?.visible === false) return; m.geometry.computeBoundingBox?.(); const g = m.geometry.boundingBox; if (!g) return; for (const cx of [g.min.x, g.max.x]) for (const cy of [g.min.y, g.max.y]) for (const cz of [g.min.z, g.max.z]) { const v = { x: cx, y: cy, z: cz }; const e = m.matrixWorld.elements; const X = e[0] * v.x + e[4] * v.y + e[8] * v.z + e[12], Y = e[1] * v.x + e[5] * v.y + e[9] * v.z + e[13], Z = e[2] * v.x + e[6] * v.y + e[10] * v.z + e[14]; bb.min.x = Math.min(bb.min.x, X); bb.min.y = Math.min(bb.min.y, Y); bb.min.z = Math.min(bb.min.z, Z); bb.max.x = Math.max(bb.max.x, X); bb.max.y = Math.max(bb.max.y, Y); bb.max.z = Math.max(bb.max.z, Z); } }); return bb; };
    for (const g of r.farm.pickables) { const pk = g.userData.pick; const name = pk.kind + (pk.id ? ':' + pk.id : ''); const bb = B3(g); if (bb.min.x > 1e8) continue; boxes.push({ name, bb }); }
    const res = [];
    const WATEROK = /^(port|fleet|marina|vz|plot:|building:fuhrpark)/;
    const CONT = /^(field|land:|building:sicherung|plot:)/;
    const TH = await import('/vendor/three.module.min.js'), ray = new TH.Raycaster(), down = new TH.Vector3(0, -1, 0);
    const objOf = new Map(); for (const g of r.farm.pickables) { const pk = g.userData.pick; const name = pk.kind + (pk.id ? ':' + pk.id : ''); if (!objOf.has(name)) objOf.set(name, []); objOf.get(name).push(g); }
    for (const bx of boxes) bx.objs = objOf.get(bx.name);
    // echte Überschneidung: an mehreren Rasterpunkten treffen Strahlen von oben beide Bauten in ähnlicher Höhe
    const realOverlap = (A, C, x0, x1, z0, z1) => { let both = 0, n = 0;
      for (let x = x0 + 0.5; x < x1; x += 1) for (let z = z0 + 0.5; z < z1; z += 1) { n++;
        ray.set(new TH.Vector3(x, 200, z), down); const ha = ray.intersectObjects(A.objs, true).filter((h) => h.object.material?.visible !== false), hc = ray.intersectObjects(C.objs, true).filter((h) => h.object.material?.visible !== false);
        if (!ha.length || !hc.length) continue;
        const ra = [ha.at(-1).point.y, ha[0].point.y], rc = [hc.at(-1).point.y, hc[0].point.y];
        if (Math.min(ra[1], rc[1]) - Math.max(ra[0], rc[0]) > 0.4) both++; }
      return both >= 3; };
    const under = (bb, self) => boxes.some((o) => o !== self && o.bb.min.x < (bb.min.x + bb.max.x) / 2 && o.bb.max.x > (bb.min.x + bb.max.x) / 2 && o.bb.min.z < (bb.min.z + bb.max.z) / 2 && o.bb.max.z > (bb.min.z + bb.max.z) / 2 && o.bb.max.y >= bb.min.y - 0.6 && o.bb.min.y < bb.min.y);
    for (const self of boxes) { const { name, bb } = self;
      const w = bb.max.x - bb.min.x, d = bb.max.z - bb.min.z; let wet = 0, n = 0, gmax = -1e9;
      for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const x = bb.min.x + w * i / 4, z = bb.min.z + d * j / 4; n++; if (M.waterAt(x, z)) wet++; gmax = Math.max(gmax, M.heightAt(x, z)); }
      if (wet / n > 0.3 && !WATEROK.test(name) && !/^(field|land:|building:sicherung)/.test(name)) res.push(`IM WASSER ${name} (${Math.round(wet / n * 100)} %) bei ${Math.round((bb.min.x + bb.max.x) / 2)},${Math.round((bb.min.z + bb.max.z) / 2)}`);
      if (bb.min.y > gmax + 1.5 && !/canopy/.test(name) && !under(bb, self)) res.push(`SCHWEBT ${name} ${(bb.min.y - gmax).toFixed(1)} m über Boden bei ${Math.round((bb.min.x + bb.max.x) / 2)},${Math.round((bb.min.z + bb.max.z) / 2)}`);
    }
    for (let a = 0; a < boxes.length; a++) for (let c = a + 1; c < boxes.length; c++) {
      const A = boxes[a].bb, C = boxes[c].bb, na = boxes[a].name, nc = boxes[c].name;
      if (na === nc || CONT.test(na) || CONT.test(nc)) continue;
      const ox = Math.min(A.max.x, C.max.x) - Math.max(A.min.x, C.min.x), oz = Math.min(A.max.z, C.max.z) - Math.max(A.min.z, C.min.z), oy = Math.min(A.max.y, C.max.y) - Math.max(A.min.y, C.min.y);
      if (ox > 1.5 && oz > 1.5 && oy > 0.5 && realOverlap(boxes[a], boxes[c], Math.max(A.min.x, C.min.x), Math.min(A.max.x, C.max.x), Math.max(A.min.z, C.min.z), Math.min(A.max.z, C.max.z))) { const area = ox * oz, small = Math.min((A.max.x - A.min.x) * (A.max.z - A.min.z), (C.max.x - C.min.x) * (C.max.z - C.min.z)); if (area / small > 0.02) res.push(`ÜBERSCHNEIDUNG ${na} × ${nc} (${Math.round(area / small * 100)} %) bei ${Math.round((Math.max(A.min.x, C.min.x) + Math.min(A.max.x, C.max.x)) / 2)},${Math.round((Math.max(A.min.z, C.min.z) + Math.min(A.max.z, C.max.z)) / 2)}`); }
    }
    // Straßen durch Gebäude
    const roadHit = new Map();
    for (const rd of M.ROADS) for (let k2 = 0; k2 < rd.p.length - 1; k2++) { const [ax, az] = rd.p[k2], [bx2, bz2] = rd.p[k2 + 1], Ls = Math.hypot(bx2 - ax, bz2 - az);
      for (let u = 0; u <= Ls; u += 1) { const x = ax + (bx2 - ax) * u / Ls, z = az + (bz2 - az) * u / Ls;
        for (const o of boxes) { if (/^(field|land:|building:sicherung|plot:|shop$)/.test(o.name)) continue; const q = o.bb; if (x > q.min.x + 0.8 && x < q.max.x - 0.8 && z > q.min.z + 0.8 && z < q.max.z - 0.8 && q.max.y - q.min.y > 1.5) {
          ray.set(new TH.Vector3(x, 200, z), down); const h = ray.intersectObjects(o.objs, true).filter((q2) => q2.object.material?.visible !== false); if (h.length && h[0].point.y > M.heightAt(x, z) + 1.2) roadHit.set(o.name, [Math.round(x), Math.round(z)]); } } } }
    for (const [n2, [x, z]] of roadHit) res.push(`STRASSE DURCH ${n2} bei ${x},${z}`);
    // Plots gegen Gebäude prüfen (Gebäude im fremden Grundstück)
    for (const P of boxes.filter((o) => /^plot:/.test(o.name))) for (const o of boxes) { if (CONT.test(o.name)) continue; const A = P.bb, C = o.bb; const ox = Math.min(A.max.x, C.max.x) - Math.max(A.min.x, C.min.x), oz = Math.min(A.max.z, C.max.z) - Math.max(A.min.z, C.min.z); if (ox > 2 && oz > 2 && ox * oz > 0.3 * (C.max.x - C.min.x) * (C.max.z - C.min.z)) res.push(`IM GRUNDSTÜCK ${o.name} steht in ${P.name}`); }
    // Bewegte Dinge auf Wasserhöhe (Boote, Fähren, Frachter): 20 s beobachten, an Land = Fehler
    r.setSpeed(4); const objs = []; r.scene.traverse((o) => { if (o.isInstancedMesh || o === r.scene) return; if (o.parent && o.parent !== r.scene && o.parent.parent !== r.scene && o.parent.parent?.parent !== r.scene) return; objs.push(o); });
    const P = new Map(), V = new THREE.constructor === Function ? null : null; const wp = (o) => { o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; return [e[12], e[13], e[14]]; };
    for (const o of objs) P.set(o, wp(o));
    const bad = new Map();
    for (let k = 0; k < 40; k++) { await new Promise((res2) => setTimeout(res2, 500));
      for (const o of objs) { let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) { vis = false; break; } if (!vis) continue; const [x, y, z] = wp(o), q = P.get(o); if (Math.hypot(x - q[0], z - q[2]) < 0.3) continue; P.set(o, [x, y, z]);
        if (y < 0.9 && y > -3 && Math.abs(x) < 278 && Math.abs(z) < 278 && !M.waterAt(x, z) && M.heightAt(x, z) > 0.6) { const key = o.uuid; const b2 = bad.get(key) ?? { n: 0, x, z, name: (o.name || o.type) + ' [' + (() => { let s2 = 0, n2 = 0; o.traverse((m) => { if (m.isMesh) { n2++; m.geometry.computeBoundingSphere?.(); s2 = Math.max(s2, m.geometry.boundingSphere?.radius ?? 0); } }); return 'r=' + s2.toFixed(1) + ' meshes=' + n2 + ' parent=' + (o.parent?.name || o.parent?.type) + ' y=' + y.toFixed(2); })() + ']' }; b2.n++; b2.x = x; b2.z = z; bad.set(key, b2); } } }
    for (const b2 of bad.values()) if (b2.n >= 2 && !/r=0\./.test(b2.name)) res.push(`AN LAND (bewegt) ${b2.name} ${b2.n}× zuletzt bei ${Math.round(b2.x)},${Math.round(b2.z)}`);
    r.setSpeed(0);
    return { n: boxes.length, res };
  });
  console.log(`== Welt ${W + 1} (${MAP}): ${out.n} Bauten geprüft, ${out.res.length} Auffälligkeiten`);
  for (const l of out.res) console.log('  ' + l);
  if (SHOT) { const [x, z, d] = SHOT.split(',').map(Number); await p.evaluate(([x, z, d]) => { const c = window.__rif.cam; c.tx = c.x = x; c.tz = c.z = z; c.tdist = c.dist = d; }, [x, z, d]); await p.addStyleTag({ content: '#app > :not(canvas){display:none!important}' }); await p.waitForTimeout(1800); await p.screenshot({ path: `mex/chk_${W}.png` }); }
  if (errs.length) console.log('  FEHLER: ' + errs.slice(0, 3).join(' | '));
  await b.close();
})();
