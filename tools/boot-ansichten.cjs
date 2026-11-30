// Drei Ansichten eines Boots im Spiel (seitlich, schräg von vorn, von oben) + Test auf allen Karten.
// Seite muss laufen (python3 -m http.server 4180). node tools/boot-ansichten.cjs [boot-id]
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const path = require('path'); const fs = require('fs');
const OUT = path.join(__dirname, '..', 'bilder'); fs.mkdirSync(OUT, { recursive: true });
const id = process.argv[2] || 'nachtwal';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 600 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript((boat) => localStorage.setItem('wj-welt-v1', JSON.stringify({ seed: 7, map: 'gemischt', boat })), id);
  await p.goto('http://127.0.0.1:4180/');
  await p.waitForFunction(() => window.__wj, null, { timeout: 15000 });
  const settle = async () => { for (let i = 0; i < 80; i++) if (!(await p.evaluate(() => window.__wj.pending()))) break; await p.waitForTimeout(900); };
  const views = [['seitlich', Math.PI / 2, 0.12, 30], ['vorn', 0.55, 0.38, 30], ['oben', 0, 1.5, 34]];
  for (const [name, yawOff, pitch, dist] of views) {
    await p.evaluate(([yo, pi, d]) => { const w = window.__wj; w.view(w.boat.x, w.boat.z, d, w.boat.heading + yo, pi); }, [yawOff, pitch, dist]);
    await settle();
    await p.screenshot({ path: `${OUT}/${id}-${name}.png` });
  }
  console.log('Dreiecke Modell:', await p.evaluate(() => window.__wj.boatTris()));
  for (const m of ['gemischt', 'meer', 'fluss', 'hafen', 'mangroven', 'seen']) {
    await p.evaluate((mm) => { window.__wj.setMap(mm, 7); const w = window.__wj; w.view(w.boat.x, w.boat.z, 45, w.boat.heading + 0.7, 0.6); }, m);
    await settle();
    const info = await p.evaluate(() => { const w = window.__wj; const t = w.world.tile(w.boat.x / 4, w.boat.z / 4); return { water: t.t <= 6, ms: w.frameMs().slice(-30) }; });
    const avg = info.ms.reduce((a, x) => a + x, 0) / info.ms.length;
    await p.screenshot({ path: `${OUT}/${id}-karte-${m}.png` });
    console.log(m, 'auf Wasser:', info.water, 'Ø Bild', avg.toFixed(1), 'ms');
  }
  console.log('Fehler:', errs.length ? errs.slice(0, 5) : 'keine');
  await b.close();
})();
