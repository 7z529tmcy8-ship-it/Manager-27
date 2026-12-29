// Eigene Marke: Logo-Formen (100×100) für SVG im Menü und Canvas-Texturen in der Welt.
import * as THREE from '../../vendor/three.module.min.js';
import { BRAND_COLORS, LOCAL } from '../sim/data.js';
import { THEME } from './map.js';

function star(n, ro, ri, cx = 50, cy = 50, rot = -Math.PI / 2) {
  let d = '';
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = rot + i * Math.PI / n; d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)} `; }
  return d + 'Z';
}
const circle = (cx, cy, r) => `M${cx - r} ${cy} A${r} ${r} 0 1 0 ${cx + r} ${cy} A${r} ${r} 0 1 0 ${cx - r} ${cy} Z`;

export const LOGO_PATHS = {
  stern: star(5, 40, 17),
  mond: 'M62 12 A40 40 0 1 0 62 88 A31 31 0 1 1 62 12 Z ' + star(5, 11, 5, 70, 50),
  krone: 'M14 72 L12 30 L32 48 L50 18 L68 48 L88 30 L86 72 Z M14 78 L86 78 L86 88 L14 88 Z',
  blatt: 'M50 8 C84 28 84 66 54 86 L54 94 L46 94 L46 86 C16 66 16 28 50 8 Z M48 20 L52 20 L52 80 L48 80 Z',
  diamant: 'M28 20 L72 20 L90 42 L50 90 L10 42 Z M28 20 L50 42 L72 20 M10 42 L90 42',
  sonne: circle(50, 50, 20) + ' ' + Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, c = Math.cos(a), s = Math.sin(a), p = (r, o) => `${(50 + c * r - s * o).toFixed(1)} ${(50 + s * r + c * o).toFixed(1)}`; return `M${p(26, -5)} L${p(44, 0)} L${p(26, 5)} Z`; }).join(' '),
  hand: 'M30 88 Q18 72 20 52 L20 32 Q20 25 26 25 Q32 25 32 32 L33 46 L35 20 Q35 13 41 13 Q47 13 47 20 L47 44 L49 15 Q49 8 55 8 Q61 8 61 15 L61 44 L63 22 Q63 15 69 15 Q75 15 75 22 L75 56 Q78 76 66 88 Z ' + circle(48, 64, 8),
  auge: 'M8 50 Q50 8 92 50 Q50 92 8 50 Z ' + circle(50, 50, 16) + ' ' + circle(50, 50, 7),
};

export const brandColor = (b) => BRAND_COLORS[b?.col ?? 0] ?? BRAND_COLORS[0];

/** Logo als SVG-Text für das Menü */
export function logoSVG(b, size = 64) {
  const col = brandColor(b), d = LOGO_PATHS[b?.sym] ?? LOGO_PATHS.stern;
  return `<svg class="brand-logo" viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#141a2a" stroke="${col}" stroke-width="6"/><circle cx="60" cy="60" r="47" fill="none" stroke="${col}" stroke-opacity=".35" stroke-width="2"/><path transform="translate(22 22) scale(.76)" d="${d}" fill="${col}" fill-rule="evenodd"/></svg>`;
}

/** Schildfläche: Logo links, Firmenname rechts (Canvas 512×256). Neu bei jedem Umbau – disposeGroup räumt sie weg. */
export function signTexture(b, name) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d'), col = brandColor(b);
  g.fillStyle = '#141a2a'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = col; g.lineWidth = 10; g.strokeRect(8, 8, 496, 240);
  g.beginPath(); g.arc(128, 128, 92, 0, Math.PI * 2); g.lineWidth = 8; g.stroke();
  g.save(); g.translate(128 - 66, 128 - 66); g.scale(1.32, 1.32); g.fillStyle = col; g.fill(new Path2D(LOGO_PATHS[b?.sym] ?? LOGO_PATHS.stern), 'evenodd'); g.restore();
  const txt = (name || 'Rif Empire').toUpperCase();
  g.fillStyle = '#f2ece0'; g.textBaseline = 'middle'; g.textAlign = 'center';
  let fs = 54; g.font = `900 ${fs}px system-ui, sans-serif`;
  while (g.measureText(txt).width > 228 && fs > 18) { fs -= 2; g.font = `900 ${fs}px system-ui, sans-serif`; }
  g.fillText(txt, 370, 112);
  g.fillStyle = col; g.fillRect(270, 150, 200, 6);
  g.font = '700 26px system-ui, sans-serif'; g.fillText(THEME === 'gruen' ? 'MARSA TAZIRI' : (LOCAL[THEME]?.village ?? 'Marsa Taziri').toUpperCase(), 370, 186);   // Ort der jeweiligen Welt
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
