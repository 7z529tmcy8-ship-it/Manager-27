// Mischkessel im Labor: Canvas-Animation. Farben der eingeworfenen Sorten färben die Flüssigkeit,
// Gedrückt-Halten lädt auf (Wirbel, Licht, Wackeln), dann Explosion in Partikel oder grüner Rauch.
export function createKessel(canvas) {
  const g = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, raf = 0, t = 0, last = performance.now();
  let cols = [], mix = [70, 200, 120], charge = 0, shake = 0, flash = 0;
  const bubbles = [], parts = [], smoke = [];
  function size() { dpr = Math.min(1.5, devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size();
  const avg = () => { if (!cols.length) return [70, 200, 120]; const s = [0, 0, 0]; cols.forEach((c) => { s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; }); return s.map((v) => v / cols.length); };
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    const target = avg(); mix = mix.map((v, i) => v + (target[i] - v) * Math.min(1, dt * 3));
    shake = charge > 0.05 ? charge * 3 : shake * 0.85; flash *= 0.9;
    const cx = W / 2 + (Math.random() - 0.5) * shake, cy = H * 0.62 + (Math.random() - 0.5) * shake, R = Math.min(W * 0.28, H * 0.36);
    // Hintergrund mit Lichtschein
    g.clearRect(0, 0, W, H);
    const bg = g.createRadialGradient(cx, cy - R * 0.3, 4, cx, cy, Math.max(W, H) * 0.75);
    bg.addColorStop(0, rgb(mix, 0.25 + charge * 0.45)); bg.addColorStop(1, 'rgba(8,10,18,1)');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // Lichtstrahl nach oben beim Aufladen
    if (charge > 0.02) { const lg = g.createLinearGradient(0, cy - R, 0, 0); lg.addColorStop(0, rgb(mix, 0.55 * charge)); lg.addColorStop(1, rgb(mix, 0)); g.fillStyle = lg; g.fillRect(cx - R * 0.55 * charge, 0, R * 1.1 * charge, cy - R * 0.4); }
    // Kessel: Körper
    g.save();
    g.fillStyle = '#23262f'; g.beginPath(); g.ellipse(cx, cy, R, R * 0.92, 0, 0, Math.PI); g.lineTo(cx - R, cy - R * 0.1); g.closePath(); g.fill();
    g.fillStyle = '#2e323d'; g.fillRect(cx - R * 0.75, cy + R * 0.78, R * 0.18, R * 0.28); g.fillRect(cx + R * 0.57, cy + R * 0.78, R * 0.18, R * 0.28);
    // Flüssigkeit
    const ly = cy - R * 0.1;
    g.fillStyle = rgb(mix.map((v) => Math.min(255, v * (0.8 + charge * 0.5)))); g.beginPath(); g.ellipse(cx, ly, R * 0.92, R * 0.2, 0, 0, Math.PI * 2); g.fill();
    // Wirbel
    if (cols.length) {
      g.strokeStyle = rgb(mix.map((v) => Math.min(255, v + 70)), 0.55 + charge * 0.4); g.lineWidth = 2;
      for (let k = 0; k < 3; k++) { g.beginPath(); const sp = t * (1.2 + charge * 8) + k * 2.1; g.ellipse(cx, ly, R * (0.25 + k * 0.22), R * (0.05 + k * 0.045), 0, sp, sp + 1.6 + charge * 2); g.stroke(); }
      cols.forEach((c, i) => { const a = t * (1 + charge * 6) + i * (Math.PI * 2 / cols.length); g.fillStyle = rgb(c, 0.9); g.beginPath(); g.ellipse(cx + Math.cos(a) * R * 0.55, ly + Math.sin(a) * R * 0.11, R * 0.09, R * 0.035, 0, 0, Math.PI * 2); g.fill(); });
    }
    // Rand
    g.strokeStyle = '#4a4f5c'; g.lineWidth = R * 0.09; g.beginPath(); g.ellipse(cx, ly, R * 0.96, R * 0.22, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, ly - 2, R * 0.96, R * 0.22, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    g.restore();
    // Blasen
    if (cols.length && Math.random() < 0.25 + charge) bubbles.push({ x: cx + (Math.random() - 0.5) * R * 1.4, y: ly, r: 2 + Math.random() * 5, v: 20 + Math.random() * 40 + charge * 120, life: 1 });
    for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.y -= b.v * dt; b.life -= dt * 0.9; b.x += Math.sin(t * 5 + i) * 0.4; if (b.life <= 0) { bubbles.splice(i, 1); continue; } g.strokeStyle = rgb(mix.map((v) => Math.min(255, v + 90)), b.life); g.lineWidth = 1.5; g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.stroke(); }
    // Partikel und Rauch
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 0.8; if (p.life <= 0) { parts.splice(i, 1); continue; } g.fillStyle = rgb(p.c, p.life); g.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
    for (let i = smoke.length - 1; i >= 0; i--) { const p = smoke[i]; p.y -= 30 * dt; p.x += p.vx * dt; p.r += 22 * dt; p.life -= dt * 0.5; if (p.life <= 0) { smoke.splice(i, 1); continue; } g.fillStyle = `rgba(110,150,70,${p.life * 0.5})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill(); }
    if (flash > 0.02) { g.fillStyle = `rgba(255,255,255,${flash})`; g.fillRect(0, 0, W, H); }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return {
    setColors(list) { cols = list.slice(); },
    setCharge(v) { charge = Math.max(0, Math.min(1, v)); },
    burst(c) {
      flash = 0.9; charge = 0; const cx = W / 2, cy = H * 0.55;
      for (let i = 0; i < 90; i++) { const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 320; parts.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 180, s: 3 + Math.random() * 5, c: Math.random() < 0.3 ? [255, 255, 255] : c, life: 1 }); }
      cols = [];
    },
    fizzle() { charge = 0; for (let i = 0; i < 14; i++) smoke.push({ x: W / 2 + (Math.random() - 0.5) * 60, y: H * 0.5, vx: (Math.random() - 0.5) * 30, r: 10 + Math.random() * 12, life: 1 }); cols = []; },
    resize: size,
    dispose() { cancelAnimationFrame(raf); },
  };
}
