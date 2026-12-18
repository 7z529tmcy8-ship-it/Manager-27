// Überfall-Minispiel auf das Gut El Mansouri: Männer tauchen an Fenstern und auf der Mauer auf –
// antippen, bevor sie schießen. Comicartig, ohne Blut: Getroffene kippen einfach weg.
export function openRaid({ lives, need, secs, speed, onEnd, acc = 'das Gut El Mansouri', leader = 'Driss El Mansouri', first = 'Driss', men = 'Männer von El Mansouri' }) {
  const wrap = document.createElement('div'); wrap.id = 'raid';
  wrap.innerHTML = `<canvas></canvas><div class="rd-hud"><b id="rd-score">0 / ${need}</b><span id="rd-lives"></span><b id="rd-time">${secs}</b></div>
    <div class="rd-card" id="rd-card"><b>Überfall auf ${acc}</b><span>Nachts, über die Mauer. ${men[0].toUpperCase() + men.slice(1)} tauchen an Fenstern, Tür und Mauer auf. Tippe sie an, bevor sie schießen.</span>
      <span class="rd-meta">Ziel: ${need} Treffer · ${secs} Sekunden · ${lives} Leben (mehr Wachen und Waffen = mehr Leben)</span><button class="btn wide" id="rd-go">Los geht's</button><button class="btn ghost wide" id="rd-no">Doch nicht</button></div>`;
  document.body.appendChild(wrap);
  const cv = wrap.querySelector('canvas'), g = cv.getContext('2d');
  let W = 0, H = 0, raf = 0, running = false, t0 = 0, last = 0, score = 0, life = lives, spawnT = 0, flash = 0, hitFlash = 0, done = false;
  const spots = [], foes = [], pops = [];
  function size() {
    const dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Fassade: 2 Reihen × 3 Fenster, Tür in der Mitte unten, 2 Plätze auf der Mauer
    spots.length = 0;
    const fx = W * 0.5, fw = Math.min(W * 0.86, 520), top = H * 0.22, fh = Math.min(H * 0.5, 420), ww = fw * 0.18, wh = fh * 0.24;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) spots.push({ x: fx - fw * 0.32 + c * fw * 0.32, y: top + fh * 0.2 + r * fh * 0.36, w: ww, h: wh });
    spots.push({ x: fx, y: top + fh * 0.86, w: ww * 1.1, h: wh * 1.2, door: true });
    spots.push({ x: fx - fw * 0.55, y: top + fh * 1.08, w: ww * 0.9, h: wh * 0.7, wall: true }, { x: fx + fw * 0.55, y: top + fh * 1.08, w: ww * 0.9, h: wh * 0.7, wall: true });
    wrap._geo = { fx, fw, top, fh };
  }
  size(); addEventListener('resize', size);
  const hearts = () => { wrap.querySelector('#rd-lives').innerHTML = Array.from({ length: lives }, (_, i) => `<i class="${i < life ? 'on' : ''}"></i>`).join(''); };
  hearts();
  function spawn() {
    const free = spots.map((s, i) => i).filter((i) => !foes.some((f) => f.spot === i && !f.dead));
    if (!free.length) return;
    const i = free[Math.floor(Math.random() * free.length)];
    foes.push({ spot: i, t: 0, life: Math.max(0.65, 1.35 - score * 0.025) / speed, dead: false, fall: 0 });
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const { fx, fw, top, fh } = wrap._geo;
    // Nachthimmel, Mond, Villa
    g.fillStyle = '#0b1020'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f4ecd0'; g.beginPath(); g.arc(W * 0.82, H * 0.1, 22, 0, 7); g.fill();
    g.fillStyle = '#d8c8a0'; g.fillRect(fx - fw / 2, top, fw, fh); g.fillStyle = '#bfae86'; g.fillRect(fx - fw / 2 - 8, top - 14, fw + 16, 16);
    for (let k = 0; k < 9; k++) { g.fillStyle = '#d8c8a0'; g.fillRect(fx - fw / 2 + k * fw / 8 - 6, top - 28, 14, 16); }
    g.fillStyle = '#8a7a58'; g.fillRect(0, top + fh * 1.02, W, H - top - fh * 1.02); g.fillStyle = '#a8946a'; g.fillRect(0, top + fh * 0.98, W, 14);
    spots.forEach((s) => { g.fillStyle = s.wall ? 'rgba(0,0,0,0)' : '#1a1410'; if (!s.wall) g.fillRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h); if (!s.wall && !s.door) { g.fillStyle = '#e8b04a33'; g.fillRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h); } });
    // Gegner
    if (running) {
      const el = (now - t0) / 1000; spawnT -= dt;
      if (spawnT <= 0) { spawn(); spawnT = Math.max(0.35, 0.95 - el * 0.012) / speed; }
      const left = Math.max(0, secs - el); wrap.querySelector('#rd-time').textContent = Math.ceil(left);
      if (left <= 0) end(score >= need);
    }
    for (let k = foes.length - 1; k >= 0; k--) {
      const f = foes[k], s = spots[f.spot];
      if (f.dead) { f.fall += dt * 4; if (f.fall > 1) { foes.splice(k, 1); continue; } }
      else if (running) { f.t += dt; if (f.t > f.life) { foes.splice(k, 1); life--; hitFlash = 0.6; pops.push({ x: s.x, y: s.y, t: 0, txt: 'PENG', c: '#ff5a3c' }); hearts(); try { navigator.vibrate?.(60); } catch { /* egal */ } if (life <= 0) end(false); continue; } }
      const up = f.dead ? 1 - f.fall : Math.min(1, f.t * 6), bw = s.w * 0.42, bh = s.h * 0.62;
      g.save(); g.beginPath(); g.rect(s.x - s.w / 2, s.y - s.h / 2 - (s.wall ? s.h : 0), s.w, s.h * (s.wall ? 2 : 1)); g.clip();
      const by = s.y + s.h / 2 - bh * up;
      g.translate(s.x, by + bh); g.rotate(f.dead ? f.fall * 1.2 : 0); g.translate(-s.x, -(by + bh));
      g.fillStyle = '#121218'; g.fillRect(s.x - bw / 2, by + bh * 0.28, bw, bh * 0.72); g.beginPath(); g.arc(s.x, by + bh * 0.16, bw * 0.3, 0, 7); g.fill();
      g.fillStyle = '#2a2a30'; g.fillRect(s.x + bw * 0.3, by + bh * 0.42, bw * 0.7, bh * 0.1);
      if (!f.dead && f.t > f.life * 0.6) { g.fillStyle = '#ff5a3c'; g.beginPath(); g.arc(s.x + bw, by + bh * 0.47, 4 + Math.random() * 3, 0, 7); g.fill(); }
      g.restore();
    }
    for (let k = pops.length - 1; k >= 0; k--) { const p = pops[k]; p.t += dt; if (p.t > 0.7) { pops.splice(k, 1); continue; } g.globalAlpha = 1 - p.t / 0.7; g.fillStyle = p.c; g.font = '900 22px system-ui'; g.textAlign = 'center'; g.fillText(p.txt, p.x, p.y - p.t * 40); g.globalAlpha = 1; }
    if (flash > 0) { g.fillStyle = `rgba(255,240,180,${flash})`; g.fillRect(0, 0, W, H); flash *= 0.7; }
    if (hitFlash > 0) { g.fillStyle = `rgba(255,40,40,${hitFlash * 0.35})`; g.fillRect(0, 0, W, H); hitFlash *= 0.85; }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame((t) => { last = t; frame(t); });
  cv.addEventListener('pointerdown', (e) => {
    if (!running) return;
    const x = e.clientX, y = e.clientY;
    flash = 0.12;
    const f = foes.find((q) => { const s = spots[q.spot]; return !q.dead && Math.abs(x - s.x) < s.w * 0.6 && Math.abs(y - s.y) < s.h * 0.7; });
    if (f) { f.dead = true; score++; wrap.querySelector('#rd-score').textContent = `${score} / ${need}`; pops.push({ x, y, t: 0, txt: 'TREFFER', c: '#ffd24a' }); try { navigator.vibrate?.(12); } catch { /* egal */ } if (score >= need) end(true); }
  });
  function end(win) {
    if (done) return; done = true; running = false;
    const card = wrap.querySelector('#rd-card'); card.style.display = '';
    card.innerHTML = win ? `<b>Gut gestürmt!</b><span>${leader} ist über die Hintertür geflohen. Seine Leute geben auf – für eine Weile hast du Ruhe vor ihm, und sein Tresor gehört dir.</span><button class="btn wide" id="rd-ok">Beute einsacken</button>`
      : `<b>Rückzug</b><span>${life <= 0 ? 'Zu viel Gegenwehr' : 'Die Zeit ist um'} – deine Leute ziehen sich zurück. In ein paar Tagen könnt ihr es nochmal versuchen.</span><button class="btn wide" id="rd-ok">Zurück</button>`;
    card.querySelector('#rd-ok').onclick = () => close(win);
  }
  function close(win) { cancelAnimationFrame(raf); removeEventListener('resize', size); wrap.remove(); onEnd(win); }
  wrap.querySelector('#rd-go').onclick = () => { wrap.querySelector('#rd-card').style.display = 'none'; running = true; t0 = performance.now(); spawnT = 0.4; };
  wrap.querySelector('#rd-no').onclick = () => { cancelAnimationFrame(raf); removeEventListener('resize', size); wrap.remove(); onEnd(null); };
}
