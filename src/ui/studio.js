// Creative Studio: zeichnet Schmuckbilder per Code (Canvas 2D) – Produktfoto, am Model, Lifestyle im Handy-Look,
// Verpackung, Werbebanner, Launch-Teaser. Bilder werden als "Rezept" gespeichert und bei Bedarf neu gezeichnet.

import { itemOf } from '../sim/veleane.js';

export const BACKGROUNDS = [
  { name: 'Creme', c: ['#f4efe7', '#e9e0d2'] }, { name: 'Rosé', c: ['#f6e3e1', '#e8c9c6'] }, { name: 'Salbei', c: ['#e3e8dc', '#c9d3c0'] },
  { name: 'Sand', c: ['#ead9c1', '#d6bd98'] }, { name: 'Nacht', c: ['#1c1b22', '#0d0d12'] }, { name: 'Bordeaux', c: ['#5a1f2b', '#3a1019'] },
];
export const LOGO_COLORS = { weiss: '#ffffff', schwarz: '#1d1a17', gold: '#c9a24a' };
const metal = (g, x, y, r, q) => {
  const gr = g.createLinearGradient(x - r, y - r, x + r, y + r);
  if (q === 'luxus') { gr.addColorStop(0, '#f4f4f6'); gr.addColorStop(0.5, '#a9adb5'); gr.addColorStop(1, '#e6e8ec'); }
  else { gr.addColorStop(0, '#fff1b8'); gr.addColorStop(0.45, '#d4a23a'); gr.addColorStop(1, '#f2cf6c'); }
  return gr;
};
function rnd(seed) { let x = seed * 9301 + 49297; return () => { x = (x * 9301 + 49297) % 233280; return x / 233280; }; }

/** Ein Schmuckstück zeichnen (Mitte x/y, Größe r) */
function jewel(g, shape, x, y, r, q, single = false) {
  const pair = single ? [0] : null;
  g.save(); g.lineCap = 'round';
  const m = metal(g, x, y, r, q);
  const pearl = (px, py, pr) => { const gr = g.createRadialGradient(px - pr * 0.35, py - pr * 0.35, pr * 0.1, px, py, pr); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.7, '#efe9df'); gr.addColorStop(1, '#cfc6b8'); g.fillStyle = gr; g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill(); };
  const hoop = (hx, hy, hr, w) => { g.strokeStyle = m; g.lineWidth = w; g.beginPath(); g.arc(hx, hy, hr, 0, Math.PI * 2); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = w * 0.25; g.beginPath(); g.arc(hx, hy, hr, Math.PI * 1.1, Math.PI * 1.5); g.stroke(); };
  if (shape === 'hoop' || shape === 'hoop-pearl') {
    for (const dx of pair ?? [-0.55, 0.55]) { hoop(x + dx * r, y, r * 0.42, r * 0.09); if (shape === 'hoop-pearl') pearl(x + dx * r, y + r * 0.42, r * 0.14); }
  } else if (shape === 'stud') {
    for (const dx of pair ?? [-0.4, 0.4]) { g.fillStyle = m; g.beginPath(); g.arc(x + dx * r, y, r * 0.16, 0, 7); g.fill(); const gr = g.createRadialGradient(x + dx * r - 4, y - 4, 1, x + dx * r, y, r * 0.12); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#bfe3ff'); g.fillStyle = gr; g.beginPath(); g.arc(x + dx * r, y, r * 0.11, 0, 7); g.fill(); }
  } else if (shape === 'drop') {
    for (const dx of pair ?? [-0.45, 0.45]) { g.fillStyle = m; g.beginPath(); g.arc(x + dx * r, y - r * 0.4, r * 0.07, 0, 7); g.fill(); g.strokeStyle = m; g.lineWidth = r * 0.03; g.beginPath(); g.moveTo(x + dx * r, y - r * 0.33); g.lineTo(x + dx * r, y - r * 0.1); g.stroke();
      g.beginPath(); g.moveTo(x + dx * r, y - r * 0.12); g.quadraticCurveTo(x + dx * r + r * 0.22, y + r * 0.25, x + dx * r, y + r * 0.45); g.quadraticCurveTo(x + dx * r - r * 0.22, y + r * 0.25, x + dx * r, y - r * 0.12); g.fill(); }
  } else if (shape.startsWith('necklace')) {
    g.strokeStyle = m; g.lineWidth = r * 0.025;
    const layers = shape === 'necklace-layer' ? 3 : 1;
    for (let k = 0; k < layers; k++) { g.beginPath(); g.ellipse(x, y - r * 0.55, r * (0.75 + k * 0.08), r * (0.7 + k * 0.18), 0, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    if (shape === 'necklace-heart') { const hy = y + r * 0.18, s2 = r * 0.16; g.fillStyle = m; g.beginPath(); g.moveTo(x, hy + s2); g.bezierCurveTo(x - s2 * 1.6, hy - s2 * 0.2, x - s2 * 0.6, hy - s2 * 1.4, x, hy - s2 * 0.5); g.bezierCurveTo(x + s2 * 0.6, hy - s2 * 1.4, x + s2 * 1.6, hy - s2 * 0.2, x, hy + s2); g.fill(); }
    else { pearl(x, y + r * 0.17, r * 0.06); pearl(x + r * 0.1, y + r * 0.4, r * 0.05); }
  } else if (shape.startsWith('bracelet') || shape === 'anklet') {
    for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2; g.strokeStyle = m; g.lineWidth = r * (shape === 'anklet' ? 0.02 : 0.04); g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.32, r * 0.06, r * 0.04, a, 0, 7); g.stroke(); }
    if (shape === 'bracelet-charm') for (let k = 0; k < 5; k++) { const a = 0.35 * Math.PI + k * 0.15 * Math.PI; g.fillStyle = k % 2 ? m : '#f1d6de'; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.32 + r * 0.1, r * 0.06, 0, 7); g.fill(); }
  } else if (shape === 'rings') {
    for (const [dx, rr] of [[-0.45, 0.22], [0, 0.26], [0.45, 0.22]]) hoop(x + dx * r, y, r * rr, r * 0.06);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - r * 0.26, r * 0.06, 0, 7); g.fill();
  }
  g.restore();
}

function logo(g, w, h, pos, color, size = 1) {
  g.save(); g.fillStyle = LOGO_COLORS[color] ?? color; g.textAlign = 'center';
  g.font = `600 ${Math.round(w * 0.085 * size)}px Georgia, 'Times New Roman', serif`;
  if ('letterSpacing' in g) g.letterSpacing = `${Math.round(w * 0.018 * size)}px`;
  const y = pos === 'oben' ? h * 0.12 : pos === 'mitte' ? h * 0.52 : h * 0.92;
  g.shadowColor = 'rgba(0,0,0,0.18)'; g.shadowBlur = 6; g.fillText('VELEANE', w / 2, y);
  g.restore();
}
function bg(g, w, h, c, radial) {
  const gr = radial ? g.createRadialGradient(w * 0.5, h * 0.42, 10, w * 0.5, h * 0.5, w * 0.8) : g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
function grain(g, w, h, amt, seed) {
  const r = rnd(seed); g.save();
  for (let k = 0; k < w * h / 60; k++) { g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${amt * r()})` : `rgba(0,0,0,${amt * r()})`; g.fillRect(r() * w, r() * h, 1.2, 1.2); }
  g.restore();
}

/** Bild zeichnen: recipe = { type, item, q, bg, logo, logoPos, logoColor, text, seed } */
export function drawImage(canvas, rc) {
  const w = canvas.width, h = canvas.height, g = canvas.getContext('2d');
  const it = itemOf(rc.item), q = rc.q ?? 'premium', B = BACKGROUNDS[rc.bg ?? 0].c, r = rnd(rc.seed ?? 1);
  g.clearRect(0, 0, w, h);
  if (rc.type === 'produkt') {
    bg(g, w, h, B, true);
    g.fillStyle = 'rgba(0,0,0,0.08)'; g.beginPath(); g.ellipse(w / 2, h * 0.68, w * 0.3, h * 0.035, 0, 0, 7); g.fill();
    jewel(g, it.shape, w / 2, h * 0.5, w * 0.42, q);
  } else if (rc.type === 'model') {
    bg(g, w, h, B);
    const skin = ['#f1d2bd', '#d9a888', '#b07a58', '#7a5038'][(rc.seed ?? 1) % 4];
    const ear = it.cat === 'Ohrringe', wrist = it.cat === 'Armbänder' || it.cat === 'Ringe';
    g.fillStyle = skin;
    if (wrist) {
      g.beginPath(); g.moveTo(w * 0.1, h * 1.05); g.quadraticCurveTo(w * 0.35, h * 0.55, w * 0.62, h * 0.38); g.lineTo(w * 0.82, h * 0.48); g.quadraticCurveTo(w * 0.55, h * 0.7, w * 0.42, h * 1.05); g.fill();
      for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(w * (0.66 + k * 0.045), h * (0.36 + k * 0.025), w * 0.025, h * 0.08, -0.6, 0, 7); g.fill(); }
      jewel(g, it.shape, w * 0.46, h * 0.62, w * 0.3, q);
    } else {
      // Profil nach links: Haare hinten, Hals, Gesicht, Ohr; Ohrring am Ohrläppchen oder Kette am Hals
      const hair = ['#2a1a12', '#5a3a22', '#c79a5a', '#1a1a1a'][(rc.seed ?? 1) % 4];
      g.fillStyle = hair; g.beginPath(); g.ellipse(w * 0.6, h * 0.34, w * 0.3, h * 0.27, 0.2, 0, 7); g.fill();
      g.beginPath(); g.moveTo(w * 0.72, h * 0.3); g.quadraticCurveTo(w * 0.98, h * 0.55, w * 0.86, h * 0.95); g.lineTo(w * 0.62, h * 0.95); g.quadraticCurveTo(w * 0.7, h * 0.6, w * 0.72, h * 0.3); g.fill();
      g.fillStyle = skin;
      g.beginPath(); g.moveTo(w * 0.42, h * 0.55); g.lineTo(w * 0.62, h * 0.55); g.lineTo(w * 0.66, h * 0.82); g.quadraticCurveTo(w * 0.5, h * 0.9, w * 0.3, h * 1.02); g.lineTo(w * 0.2, h * 1.02); g.quadraticCurveTo(w * 0.36, h * 0.82, w * 0.42, h * 0.55); g.fill();
      g.beginPath(); g.moveTo(w * 0.62, h * 0.18); g.quadraticCurveTo(w * 0.36, h * 0.14, w * 0.3, h * 0.33); g.lineTo(w * 0.25, h * 0.4); g.lineTo(w * 0.3, h * 0.42);
      g.quadraticCurveTo(w * 0.29, h * 0.5, w * 0.34, h * 0.53); g.quadraticCurveTo(w * 0.46, h * 0.62, w * 0.6, h * 0.56); g.quadraticCurveTo(w * 0.68, h * 0.4, w * 0.62, h * 0.18); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.08)'; g.beginPath(); g.ellipse(w * 0.56, h * 0.4, w * 0.035, h * 0.055, 0, 0, 7); g.fill();
      g.fillStyle = skin; g.beginPath(); g.ellipse(w * 0.56, h * 0.4, w * 0.03, h * 0.05, 0, 0, 7); g.fill();
      g.fillStyle = hair; g.beginPath(); g.ellipse(w * 0.52, h * 0.17, w * 0.15, h * 0.06, -0.2, 0, 7); g.fill();
      g.fillStyle = '#efe7dc'; g.beginPath(); g.moveTo(w * 0.15, h); g.quadraticCurveTo(w * 0.45, h * 0.84, w * 0.75, h * 0.9); g.lineTo(w * 0.8, h); g.fill();
      if (ear) jewel(g, it.shape, w * 0.56, h * 0.47 + w * 0.08, w * 0.24, q, true);
      else jewel(g, it.shape, w * 0.47, h * 0.84, w * 0.3, q);
    }
    g.fillStyle = 'rgba(255,240,220,0.08)'; g.fillRect(0, 0, w, h);
  } else if (rc.type === 'lifestyle') {
    bg(g, w, h, ['#e7d8c4', '#cdb79a']);
    // Leinen-Struktur, Kaffeetasse, Blume, leichte Schräglage
    for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(255,255,255,${0.05 + r() * 0.06})`; g.beginPath(); g.moveTo(0, r() * h); g.lineTo(w, r() * h); g.stroke(); }
    g.fillStyle = '#f6f3ee'; g.beginPath(); g.arc(w * 0.2, h * 0.2, w * 0.17, 0, 7); g.fill(); g.fillStyle = '#6a4a32'; g.beginPath(); g.arc(w * 0.2, h * 0.2, w * 0.12, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(w * 0.17, h * 0.18, w * 0.05, w * 0.02, 0.5, 0, 7); g.fill();
    for (let k = 0; k < 6; k++) { g.fillStyle = '#f2d4dc'; g.beginPath(); g.ellipse(w * 0.82 + Math.cos(k) * 14, h * 0.82 + Math.sin(k) * 14, 12, 7, k, 0, 7); g.fill(); }
    g.save(); g.translate(w * 0.52, h * 0.55); g.rotate(-0.12);
    g.fillStyle = '#efe7dc'; g.beginPath(); g.ellipse(0, 0, w * 0.32, h * 0.2, 0, 0, 7); g.fill();
    jewel(g, it.shape, 0, 0, w * 0.34, q); g.restore();
    const vg = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(60,30,10,0.35)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,200,140,0.10)'; g.fillRect(0, 0, w, h);
    grain(g, w, h, 0.14, rc.seed ?? 1);
  } else if (rc.type === 'verpackung') {
    bg(g, w, h, B);
    const bx = w * 0.18, by = h * 0.36, bw = w * 0.64, bh = h * 0.42, col = rc.boxColor ?? '#1d1a17';
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(bx + 8, by + 10, bw, bh);
    g.fillStyle = col; g.fillRect(bx, by, bw, bh);
    g.fillStyle = '#f7efe6'; g.fillRect(bx + 10, by + 10, bw - 20, bh - 20);
    for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(230,210,200,${0.4 + r() * 0.4})`; g.beginPath(); g.moveTo(bx + 10 + r() * bw, by + 10); g.lineTo(bx + 10 + r() * bw, by + bh - 10); g.lineTo(bx + 10 + r() * bw, by + bh - 10); g.fill(); }
    jewel(g, it.shape, w / 2, by + bh / 2, w * 0.3, q);
    g.save(); g.translate(w * 0.5, by - h * 0.06); g.rotate(-0.08); g.fillStyle = col; g.fillRect(-bw * 0.52, -h * 0.07, bw * 1.04, h * 0.12);
    g.fillStyle = '#c9a24a'; g.font = `600 ${Math.round(w * 0.06)}px Georgia, serif`; g.textAlign = 'center'; if ('letterSpacing' in g) g.letterSpacing = '4px'; g.fillText('VELEANE', 0, h * 0.012); g.restore();
    g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.5, by + bh); g.lineTo(w * 0.5, h); g.stroke();
  } else if (rc.type === 'banner') {
    bg(g, w, h, B);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(w * 0.75, h * 0.62, w * 0.35, 0, 7); g.fill();
    jewel(g, it.shape, w * 0.72, h * 0.62, w * 0.36, q);
    const dark = (rc.bg ?? 0) >= 4;
    g.fillStyle = dark ? '#fff' : '#1d1a17'; g.textAlign = 'left';
    g.font = `700 ${Math.round(w * 0.085)}px Georgia, serif`;
    const lines = String(rc.text || 'Neu im Shop').split(' ').reduce((a, wd) => { const l = a[a.length - 1]; if ((l + ' ' + wd).length > 12 && l) a.push(wd); else a[a.length - 1] = (l + ' ' + wd).trim(); return a; }, ['']);
    lines.slice(0, 3).forEach((l, i) => g.fillText(l, w * 0.08, h * 0.32 + i * w * 0.1));
    g.font = `600 ${Math.round(w * 0.045)}px system-ui, sans-serif`; g.fillStyle = dark ? '#f2cf6c' : '#8a5a2a'; g.fillText(it.name, w * 0.08, h * 0.32 + lines.length * w * 0.1 + 6);
    g.fillStyle = dark ? '#f2cf6c' : '#1d1a17'; g.fillRect(w * 0.08, h * 0.78, w * 0.36, h * 0.075);
    g.fillStyle = dark ? '#1d1a17' : '#fff'; g.font = `700 ${Math.round(w * 0.04)}px system-ui, sans-serif`; g.fillText('Jetzt entdecken', w * 0.105, h * 0.828);
  } else if (rc.type === 'teaser') {
    bg(g, w, h, ['#121116', '#050507']);
    const sp = g.createRadialGradient(w / 2, h * 0.45, 5, w / 2, h * 0.45, w * 0.5); sp.addColorStop(0, 'rgba(255,230,180,0.35)'); sp.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = sp; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.85; jewel(g, it.shape, w / 2, h * 0.45, w * 0.4, q); g.globalAlpha = 1;
    g.fillStyle = '#f2cf6c'; g.textAlign = 'center'; g.font = `600 ${Math.round(w * 0.05)}px system-ui, sans-serif`; if ('letterSpacing' in g) g.letterSpacing = '6px';
    g.fillText(rc.text ? rc.text.toUpperCase() : 'BALD ERHÄLTLICH', w / 2, h * 0.78);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(255,230,170,${r() * 0.6})`; g.fillRect(r() * w, r() * h, 2, 2); }
  }
  if (rc.logo) logo(g, w, h, rc.logoPos ?? 'unten', rc.logoColor ?? 'gold', rc.type === 'teaser' ? 1.25 : 1);
}

/** Bild als kleines <canvas>-Element (für Galerie, Beiträge, Shop) */
export function thumb(rc, w = 180, h = 225) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; drawImage(c, rc); return c;
}
