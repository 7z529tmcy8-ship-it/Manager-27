// Bilder der Welt im Spiel an konkreten Stellen + Leistung (Playwright, Seite muss laufen: python3 -m http.server 4180)
// node tools/welt-bilder.cjs [breite] [höhe] [name]   ·   Stellen per Umgebungsvariable SHOTS='[["label","biom",abstand,drehung]]'
// Bilder landen in bilder/ (nicht im Repo).
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const OUT = require('path').join(__dirname, '..', 'bilder'); require('fs').mkdirSync(OUT, { recursive: true });
const [w = 390, h = 844, name = 'a'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://127.0.0.1:4180/?seed=7');
  await p.waitForFunction(() => window.__wj, null, { timeout: 15000 }).catch(() => {});
  const shots = JSON.parse(process.env.SHOTS || '[["spawn",null]]');
  for (const [label, biome, dist, yaw] of shots) {
    if (biome) await p.evaluate(([bm, d, y]) => { window.__wj.teleport(bm); const c = window.__wj.cam; window.__wj.view(c.x, c.z, d ?? 60, y ?? 0.6); }, [biome, dist, yaw]);
    for (let i = 0; i < 80; i++) { const n = await p.evaluate(() => window.__wj.pending()); if (!n) break; }
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${OUT}/${name}-${label}.png` });
    console.log(label, await p.evaluate(() => document.getElementById('perf').textContent + ' | ' + document.getElementById('hud-biome').textContent + ' / ' + document.getElementById('hud-tile').textContent));
  }
  console.log('errors', errs.slice(0, 5));
  await b.close();
})();
