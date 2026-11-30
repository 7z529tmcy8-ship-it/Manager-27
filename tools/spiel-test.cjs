// Spieltest im Browser: Menü → Spielen → fahren (Finger links/rechts, ziehen, zwei Finger bremsen) → Bilder → Ende
// Seite muss laufen (python3 -m http.server 4180). node tools/spiel-test.cjs [breite] [höhe]
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const path = require('path'); const fs = require('fs');
const OUT = path.join(__dirname, '..', 'bilder'); fs.mkdirSync(OUT, { recursive: true });
const [W = 390, H = 844] = process.argv.slice(2).map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://127.0.0.1:4180/');
  await p.waitForFunction(() => window.__wj, null, { timeout: 20000 });
  for (let i = 0; i < 60; i++) if (!(await p.evaluate(() => window.__wj.pending()))) break;
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${OUT}/spiel-menu-${W}.png` });
  await p.evaluate(() => window.__wj.selectBoat('wasserwespe'));
  await p.click('#btn-play');
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${OUT}/spiel-start-${W}.png` });
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  // rechts halten → Kurs muss sinken
  const h0 = await p.evaluate(() => window.__wj.run.player.heading);
  await touch('touchStart', [[W * 0.8, H * 0.6]]); await p.waitForTimeout(900); await touch('touchEnd', []);
  const h1 = await p.evaluate(() => window.__wj.run.player.heading);
  // links halten → Kurs muss steigen
  await touch('touchStart', [[W * 0.2, H * 0.6]]); await p.waitForTimeout(900);
  const h2 = await p.evaluate(() => window.__wj.run.player.heading);
  // zwei Finger → bremsen
  await touch('touchStart', [[W * 0.2, H * 0.6], [W * 0.8, H * 0.6]]); await p.waitForTimeout(2500);
  const sp = await p.evaluate(() => { const r = window.__wj.run.player; return r.vx * Math.sin(r.heading) + r.vz * Math.cos(r.heading); });
  await touch('touchEnd', []);
  console.log('rechts: Kurs', (h1 - h0).toFixed(2), '· links:', (h2 - h1).toFixed(2), '· nach Bremsen Tempo', sp.toFixed(1));
  // Ziehen (Joystick) nach rechts
  await touch('touchStart', [[W * 0.5, H * 0.7]]); for (let i = 1; i <= 6; i++) await touch('touchMove', [[W * 0.5 + i * 10, H * 0.7]]);
  await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/spiel-joystick-${W}.png` });
  console.log('Joystick-Lenkung', await p.evaluate(() => window.__wj.input.steer.toFixed(2)));
  await touch('touchEnd', []);
  // Fahren lassen bis Verfolger da sind (Kreisfahrt per Tastatur-Ersatz)
  for (let s = 0; s < 40; s++) {
    await p.evaluate((k) => { const wj = window.__wj; wj.keys.delete('arrowleft'); wj.keys.delete('arrowright'); if (k) wj.keys.add(k); }, s % 6 < 2 ? 'arrowleft' : null);
    await p.waitForTimeout(500);
    const n = await p.evaluate(() => window.__wj.run.police.filter((q) => !q.wreck && Math.hypot(q.body.x - window.__wj.run.player.x, q.body.z - window.__wj.run.player.z) < 60).length);
    if (n >= 1 && s > 8) break;
  }
  await p.screenshot({ path: `${OUT}/spiel-jagd-${W}.png` });
  const st = await p.evaluate(() => { const r = window.__wj.run; return { t: r.t.toFixed(0), police: r.police.length, level: r.level, coins: r.coins, hp: Math.round(r.player.hp), score: Math.round(r.score) }; });
  console.log('Stand', JSON.stringify(st));
  await p.click('#btn-pause'); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/spiel-pause-${W}.png` });
  await p.click('#btn-resume');
  // Ende erzwingen
  await p.evaluate(() => { window.__wj.run.player.hp = 0.5; });
  await p.evaluate(() => { const r = window.__wj.run; r.player.hp = -1; });
  await p.waitForTimeout(2200);
  await p.screenshot({ path: `${OUT}/spiel-ende-${W}.png` });
  console.log('Modus', await p.evaluate(() => window.__wj.mode));
  const ms = await p.evaluate(() => window.__wj.frameMs());
  console.log('Ø Bild', (ms.reduce((a, x) => a + x, 0) / ms.length).toFixed(1), 'ms (Software-Grafik)');
  console.log('Fehler:', errs.length ? errs.slice(0, 6) : 'keine');
  await b.close();
})();
