// Drei Ansichten eines Boots (seitlich, schräg von vorn, von oben) + Test auf allen Karten (Menü-Welt).
// Seite muss laufen (python3 -m http.server 4180). node tools/boot-ansichten.cjs [boot-id]
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const path = require('path'); const fs = require('fs');
const OUT = path.join(__dirname, '..', 'bilder'); fs.mkdirSync(OUT, { recursive: true });
const id = process.argv[2] || 'nachtwal';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 600 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://127.0.0.1:4180/');
  await p.waitForFunction(() => window.__wj, null, { timeout: 20000 });
  await p.evaluate((boat) => { window.__wj.selectBoat(boat); window.__wj.setMap('meer'); document.getElementById('menu').hidden = true; }, id);
  const settle = async () => { for (let i = 0; i < 80; i++) if (!(await p.evaluate(() => window.__wj.pending()))) break; await p.waitForTimeout(900); };
  const views = [['seitlich', Math.PI / 2, 0.12], ['vorn', 0.55, 0.38], ['oben', 0, 1.5]];
  const dist = await p.evaluate((boat) => ({ nachtwal: 30, grauhai: 16, eisfalke: 40, orkanpolster: 22, silberleviathan: 38 }[boat] ?? 9), id);
  for (const [name, yaw, pitch] of views) {
    await p.evaluate(([y, pi, d]) => window.__wj.setView({ yaw: y, pitch: pi, dist: d }), [yaw, pitch, dist]);
    await settle();
    await p.screenshot({ path: `${OUT}/${id}-${name}.png` });
  }
  console.log('Dreiecke Modell:', await p.evaluate(() => window.__wj.boatTris()));
  for (const m of ['gemischt', 'meer', 'fluss', 'hafen', 'mangroven', 'seen']) {
    await p.evaluate((mm) => { window.__wj.setMap(mm); window.__wj.setView({ yaw: 0.7, pitch: 0.6, dist: 14 }); }, m);
    await settle();
    const water = await p.evaluate(() => { const w = window.__wj, mb = w.menuBoat; return w.world.tile(mb.x / 4, mb.z / 4).t <= 6; });
    await p.screenshot({ path: `${OUT}/${id}-karte-${m}.png` });
    console.log(m, 'auf Wasser:', water);
  }
  console.log('Fehler:', errs.length ? errs.slice(0, 5) : 'keine');
  await b.close();
})();
