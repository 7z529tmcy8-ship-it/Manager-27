// Kisten-Show im Browser: alle Phasen als Bilder. node tools/kiste-test.cjs [kiste] [breite] [höhe]
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const path = require('path'); const fs = require('fs');
const OUT = path.join(__dirname, '..', 'bilder'); fs.mkdirSync(OUT, { recursive: true });
const [kind = 'legendaer', W = 390, H = 844] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: 1, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://127.0.0.1:4180/');
  await p.waitForFunction(() => window.__wj, null, { timeout: 20000 });
  await p.waitForTimeout(800);
  await p.evaluate((k) => window.__wj.openCrate(k, true), kind);
  const snap = async (n) => p.screenshot({ path: `${OUT}/kiste-${kind}-${n}.png` });
  await p.waitForTimeout(350); await snap('1-fall');
  await p.waitForFunction(() => window.__wj.crate()?.phase === 'idle', null, { timeout: 8000 }); await p.waitForTimeout(300); await snap('2-tippen');
  for (let i = 0; i < 2; i++) { await p.mouse.click(+W / 2, +H / 2); await p.waitForTimeout(250); }
  await snap('3-glut');
  await p.mouse.click(+W / 2, +H / 2);
  await p.waitForFunction(() => window.__wj.crate()?.phase === 'burst', null, { timeout: 8000 }); await p.waitForTimeout(250); await snap('4-auf');
  await p.waitForFunction(() => window.__wj.crate()?.phase === 'rise', null, { timeout: 8000 }); await p.waitForTimeout(600); await snap('5-boot');
  await p.waitForFunction(() => window.__wj.crate()?.phase === 'show', null, { timeout: 8000 }); await p.waitForTimeout(2600); await snap('6-karte');
  const st = await p.evaluate(() => { const s = window.__wj.crate(); return { rar: s.result.rarity, neu: s.result.isNew, coins: window.__wj.save.coins }; });
  console.log(kind, JSON.stringify(st));
  await p.click('#crate-next'); await p.waitForTimeout(400);
  console.log('zurück im Shop:', await p.evaluate(() => !document.getElementById('scr-shop').hidden));
  console.log('Fehler:', errs.length ? errs.slice(0, 5) : 'keine');
  await b.close();
})();
