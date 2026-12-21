// Eigene Voxel-Icons: kleine 3D-Klötzchenmodelle, isometrisch als SVG gezeichnet (keine Emojis).
// Umrisse #1d2433, Flächen flach schattiert (oben hell, rechts mittel, links dunkel).

const OUT = '#1d2433';
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round((n >> 16 & 255) * f)), g = Math.min(255, Math.round((n >> 8 & 255) * f)), b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
};

/** Flache Form aus Textzeilen (oben = höchste Zeile), 1 Voxel tief */
function plane(rows, pal, depth = 1) {
  const v = [];
  rows.forEach((row, i) => [...row].forEach((ch, x) => { if (pal[ch]) for (let z = 0; z < depth; z++) v.push([x, rows.length - 1 - i, z, pal[ch]]); }));
  return v;
}
function render(vox, size = 24) {
  const set = new Set(vox.map(([x, y, z]) => `${x},${y},${z}`));
  const has = (x, y, z) => set.has(`${x},${y},${z}`);
  const P = (x, y, z) => [(x - z) * 0.866, (x + z) * 0.5 - y];
  const sorted = [...vox].sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]) || a[1] - b[1]);
  const polys = []; let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const [x, y, z, c] of sorted) {
    const faces = [];
    if (!has(x, y + 1, z)) faces.push([[[x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], 1.0]);
    if (!has(x + 1, y, z)) faces.push([[[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]], 0.8]);
    if (!has(x, y, z + 1)) faces.push([[[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], 0.64]);
    for (const [pts, f] of faces) {
      const pp = pts.map((p) => P(...p));
      pp.forEach(([a, b]) => { minX = Math.min(minX, a); maxX = Math.max(maxX, a); minY = Math.min(minY, b); maxY = Math.max(maxY, b); });
      polys.push(`<polygon points="${pp.map((q) => q.map((n) => n.toFixed(2)).join(',')).join(' ')}" fill="${shade(c, f)}"/>`);
    }
  }
  const pad = 0.35, w = maxX - minX + pad * 2, h = maxY - minY + pad * 2, m = Math.max(w, h);
  const vx = minX - pad - (m - w) / 2, vy = minY - pad - (m - h) / 2;
  return `<svg class="vi" viewBox="${vx.toFixed(2)} ${vy.toFixed(2)} ${m.toFixed(2)} ${m.toFixed(2)}" width="${size}" height="${size}" aria-hidden="true"><g stroke="${OUT}" stroke-width="${Math.min(m / 26, 0.09 + m * 0.006).toFixed(3)}" stroke-linejoin="round">${polys.join('')}</g></svg>`;
}

const box = (x0, y0, z0, x1, y1, z1, c) => { const v = []; for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) v.push([x, y, z, c]); return v; };

const MODELS = {
  geld: () => [...box(0, 0, 0, 2, 0, 2, '#d9a62e').filter(([x, , z]) => !((x === 0 || x === 2) && (z === 0 || z === 2))),
    ...box(0, 1, 0, 2, 1, 2, '#e8b83a').filter(([x, , z]) => !((x === 0 || x === 2) && (z === 0 || z === 2))),
    ...box(0, 2, 0, 2, 2, 2, '#f4cc4a').filter(([x, , z]) => !((x === 0 || x === 2) && (z === 0 || z === 2)))],
  plantage: () => [...box(0, 0, 0, 2, 0, 2, '#8a5a38'), [1, 1, 1, '#4a7a2a'], [1, 2, 1, '#4a7a2a'], [0, 2, 1, '#4f9a33'], [2, 2, 1, '#4f9a33'], [1, 2, 0, '#3f8a2a'], [1, 2, 2, '#5fae3e'], [1, 3, 1, '#5fae3e'], [0, 3, 1, '#7cba4c'], [1, 4, 1, '#7cba4c']],
  finanzen: () => [...box(0, 0, 0, 0, 1, 0, '#9aa6c0'), ...box(1, 0, 0, 1, 2, 0, '#5fb23e'), ...box(2, 0, 0, 2, 3, 0, '#ff5a3c'), ...box(0, -1, 0, 2, -1, 0, '#3a4560').map(([x, y, z, c]) => [x, y, z, c])],
  immobilien: () => [...box(0, 0, 0, 2, 1, 2, '#d4bd90'), [1, 0, 3, '#2f5fa8'], [0, 2, 0, '#c2a06a'], [2, 2, 0, '#c2a06a'], [0, 2, 2, '#c2a06a'], [2, 2, 2, '#c2a06a']],
  personal: () => [...box(0, 0, 0, 0, 1, 0, '#3a3a44'), ...box(1, 0, 0, 1, 1, 0, '#3a3a44'), ...box(0, 2, 0, 1, 3, 0, '#ff5a3c'), [0, 4, 0, '#b07a52'], [1, 4, 0, '#b07a52'], [0, 5, 0, '#b07a52'], [1, 5, 0, '#b07a52']],
  welt: () => [...box(0, 0, 0, 3, 0, 3, '#3fb6bf'), ...box(1, 1, 1, 2, 1, 3, '#74a442'), [1, 1, 0, '#e4d09c'], [2, 1, 0, '#e4d09c'], [2, 2, 2, '#8a6a44'], [2, 3, 2, '#8a6a44'], [1, 4, 2, '#4f8a2e'], [2, 4, 2, '#5f9a36'], [3, 4, 2, '#4f8a2e'], [2, 4, 1, '#5f9a36'], [2, 4, 3, '#3f7a28']],
  crate: () => [...box(0, 0, 0, 1, 1, 1, '#9a7a58')],
  police: () => [...box(0, 0, 0, 2, 0, 1, '#2a3550'), [0, 1, 0, '#3a6aff'], [0, 1, 1, '#3a6aff'], [2, 1, 0, '#ff3a3a'], [2, 1, 1, '#ff3a3a'], [1, 1, 0, '#e8e4da'], [1, 1, 1, '#e8e4da']],
  star: () => plane(['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'], { y: '#f4cc4a' }),
  gear: () => plane(['.g.g.', 'ggggg', '.g.g.', 'ggggg', '.g.g.'], { g: '#9aa6c0' }),
  herz: () => plane(['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'], { r: '#ff5a3c' }),
  drop: () => plane(['..b..', '.bbb.', 'bbbbb', 'bbbbb', '.bbb.'], { b: '#3fa0d8' }),
  leaf: () => plane(['...gg', '..ggg', '.ggg.', 'ggg..', 'g....'], { g: '#5fae3e' }),
  shield: () => plane(['sssss', 'swsws', 'sssss', '.sss.', '..s..'], { s: '#9aa6c0', w: '#eef2fb' }),
  gem: () => plane(['.ccc.', 'ccccc', '.ccc.', '..c..'], { c: '#3fd0c8' }),
  house: () => [...box(0, 0, 0, 1, 1, 1, '#d4bd90'), [0, 0, 2, '#2f5fa8']],
  cart: () => [...box(0, 1, 0, 3, 2, 1, '#3ccf7a'), [0, 3, 0, '#9aa6c0'], [-1, 3, 0, '#9aa6c0'], [0, 0, 0, '#1d2433'], [3, 0, 0, '#1d2433']],
  news: () => plane(['wwwww', 'wdddw', 'wwwww', 'wdwdw', 'wwwww'], { w: '#eef2fb', d: '#9aa6c0' }),
  warn: () => plane(['..o..', '.ooo.', '.owo.', 'ooooo'], { o: '#ff5a3c', w: '#eef2fb' }),
  clock: () => plane(['.www.', 'wwdww', 'wwddw', 'wwwww', '.www.'], { w: '#eef2fb', d: '#1d2433' }),
  zahn: () => plane(['.g.g.', 'ggggg', 'gg.gg', 'ggggg', '.g.g.'], { g: '#9aa6c0' }),
  boot: () => [...box(0, 0, 0, 3, 0, 0, '#2a6fc0'), ...box(-1, 1, 0, 4, 1, 0, '#2a6fc0'), ...box(-1, 2, 0, 4, 2, 0, '#eeeeee')],
  kuh: () => plane(['.....', 'w.bbb', 'bbwbb', 'bbbbb', 'b.b.b'], { b: '#5a3a24', w: '#f2ece0' }),
  olive: () => [...box(1, 0, 0, 1, 1, 0, '#6a5a44'), ...box(0, 2, 0, 2, 3, 0, '#8a9a52'), [1, 4, 0, '#9aa86a']],
  cafe: () => [...box(0, 0, 0, 2, 1, 1, '#d4bd90'), ...box(-1, 2, 0, 3, 2, 1, '#c0392b')],
  hotel: () => [...box(0, 0, 0, 2, 3, 1, '#e8dcc0'), [1, 4, 0, '#3fb6bf']],
  stand: () => [...box(0, 0, 0, 2, 0, 1, '#8a6440'), ...box(0, 2, 0, 2, 2, 1, '#2f5fa8')],
  solar: () => plane(['bbbbb', 'bwbwb', 'bbbbb', 'bwbwb', '..g..'], { b: '#2a4a8a', w: '#8ab4ff', g: '#9aa6c0' }),
  brunnen: () => plane(['.ggg.', 'g...g', 'gbbbg', 'gbbbg', 'ggggg'], { g: '#9a9a92', b: '#3fa0d8' }),
  zug: () => plane(['..ww...', 'rrrrrrr', 'rwrrrrr', 'yyyyyyy', 'rrrrrrr', 'k.k.k.k'], { r: '#d85a2a', w: '#8fb4c8', y: '#e3bd63', k: '#2a2a2a' }, 2),
  truck: () => [...box(0, 0, 0, 2, 1, 0, '#d8a040'), ...box(3, 0, 0, 3, 2, 0, '#c0392b')],
  ernte: () => [...box(0, 0, 0, 3, 1, 1, '#d8b04a'), ...box(2, 2, 0, 3, 3, 1, '#8fb4c8'), ...box(-1, 0, -1, -1, 0, 2, '#7a7a72'), [0, -1, 0, '#2a2a2a'], [3, -1, 0, '#2a2a2a']],
  sprinkler: () => plane(['b.b.b', '.bbb.', '..b..', '..g..', '.ggg.'], { b: '#6ac8f0', g: '#7a7a72' }),
  marke: () => plane(['.yyy.', 'yywyy', 'ywwwy', 'yywyy', '.yyy.'], { y: '#d8b04a', w: '#fff3c8' }),
  garage: () => [...box(0, 0, 0, 2, 1, 1, '#c2a06a'), ...box(0, 2, 0, 2, 2, 1, '#9a9a92')],
};

const cache = new Map();
export function icon(name, size = 24) {
  const k = `${name}:${size}`;
  if (!cache.has(k)) cache.set(k, render((MODELS[name] ?? MODELS.crate)(), size));
  return cache.get(k);
}
export const ICON_NAMES = Object.keys(MODELS);

const hx = (n) => '#' + n.toString(16).padStart(6, '0');
/** Pflanzen-Icon in der Farbe einer Sorte (tint 0–1) */
export function plantIcon(tint, size = 24, tall = 1) {
  const k = `plant:${tint.join(',')}:${tall}:${size}`;
  if (cache.has(k)) return cache.get(k);
  const c = (f) => '#' + tint.map((v) => Math.min(255, Math.round(v * 255 * f)).toString(16).padStart(2, '0')).join('');
  const v = [...box(0, 0, 0, 2, 0, 2, '#8a5a38'), [1, 1, 1, '#4a6a2a']];
  const H = tall > 1.15 ? 5 : tall < 0.9 ? 3 : 4;
  for (let y = 2; y <= H; y++) { v.push([1, y, 1, c(1 + y * 0.06)]); if (y < H) { v.push([0, y, 1, c(0.95)], [2, y, 1, c(0.95)], [1, y, 0, c(0.9)], [1, y, 2, c(1.05)]); } }
  v.push([1, H + 1, 1, c(1.35)]);
  const svg = render(v, size); cache.set(k, svg); return svg;
}

/** Vorschau der eigenen Figur als Voxel-Bild */
export function personIcon(a, LOOK, size = 120) {
  const skin = hx(LOOK.skins[a.skin]), col = hx(LOOK.colors[a.color]), pants = hx(a.outfit === 1 || a.outfit === 3 ? LOOK.colors[a.color] : LOOK.colors[a.pants]);
  const top = a.outfit === 2 ? '#22252c' : col, hair = '#2a2018', v = [];
  for (let z = 0; z < 2; z++) {
    for (let y = 0; y < 3; y++) { v.push([1, y, z, a.outfit === 1 ? col : pants], [2, y, z, a.outfit === 1 ? col : pants]); if (a.outfit === 1) v.push([0, y, z, col], [3, y, z, col]); }
    for (let y = 3; y < 6; y++) { v.push([1, y, z, top], [2, y, z, top], [0, y, z, y === 3 ? skin : top], [3, y, z, y === 3 ? skin : top]); }
    for (let y = 6; y < 8; y++) v.push([1, y, z, skin], [2, y, z, skin]);
  }
  if (a.outfit === 2) v.push([1, 5, 2, '#eeeeee'], [2, 5, 2, col]);
  if (a.beard === 1) v.push([1, 6, 2, hair], [2, 6, 2, hair]);
  if (a.beard === 2) v.push([1, 6, 2, hair]);
  v.push([1, 7, 2, '#1a1a1a'], [2, 7, 2, '#1a1a1a']);
  const H = 8;
  if (a.hat === 1) v.push([1, H, 0, col], [2, H, 0, col], [1, H, 1, col], [2, H, 1, col], [1, H, 2, col], [2, H, 2, col]);
  else if (a.hat === 2) v.push([1, H, 0, '#b8392b'], [2, H, 0, '#b8392b'], [1, H, 1, '#b8392b'], [2, H, 1, '#b8392b']);
  else if (a.hat === 3) { for (let x = 0; x < 4; x++) for (let z = -1; z < 3; z++) v.push([x, H, z, '#d8c070']); v.push([1, H + 1, 0, '#d8c070'], [2, H + 1, 0, '#d8c070'], [1, H + 1, 1, '#d8c070'], [2, H + 1, 1, '#d8c070']); }
  else if (a.hat === 4 || a.outfit === 1) { const hc = a.outfit === 1 ? col : '#5a5a64'; v.push([1, H, 0, hc], [2, H, 0, hc], [1, H, 1, hc], [2, H, 1, hc], [0, 7, 0, hc], [3, 7, 0, hc], [1, H + 1, 0, hc]); }
  else v.push([1, H, 0, hair], [2, H, 0, hair], [1, H, 1, hair], [2, H, 1, hair]);
  return render(v, size);
}

/** Sorten-Icon: Blattfarbe, Blüten in Sortenfarbe; gesperrt = Silhouette */
export function strainIcon(st, size = 28, locked = false) {
  const k = `st:${st.id}:${size}:${locked}:${st.tint}:${st.bud}`;
  if (cache.has(k)) return cache.get(k);
  const hexOf = (c, f) => '#' + c.map((v) => Math.min(255, Math.round(v * 255 * f)).toString(16).padStart(2, '0')).join('');
  const leaf = (f) => (locked ? '#2a3348' : hexOf(st.late ?? st.tint, f)), bud = (f) => (locked ? '#323c54' : hexOf(st.bud, f));
  if (st.crop === 'koka') {
    const v = [...box(0, 0, 0, 2, 0, 2, locked ? '#1d2433' : '#8a5a38'), [1, 1, 1, locked ? '#2a3348' : '#6a5a48']];
    for (const [x, y, z] of [[0, 2, 0], [1, 2, 0], [2, 2, 0], [0, 2, 1], [1, 2, 1], [2, 2, 1], [0, 2, 2], [1, 2, 2], [2, 2, 2], [0, 3, 1], [1, 3, 0], [1, 3, 1], [2, 3, 1], [1, 3, 2], [1, 4, 1]]) v.push([x, y, z, leaf(0.78 + y * 0.07 + ((x + z) % 2) * 0.06)]);
    if (!locked) v.push([2, 3, 2, bud(1)], [0, 3, 2, bud(0.9)], [0, 3, 0, bud(0.95)]);
    const svg = render(v, size); cache.set(k, svg); return svg;
  }
  const H = st.h > 1.15 ? 6 : st.h < 0.9 ? 4 : 5, wide = st.w > 1.12;
  const v = [...box(0, 0, 0, 2, 0, 2, locked ? '#1d2433' : '#8a5a38'), [1, 1, 1, locked ? '#2a3348' : '#5a4a2a']];
  for (let y = 2; y < H; y++) {
    v.push([1, y, 1, leaf(0.9 + y * 0.03)]);
    if (y < H - 1 || wide) v.push([0, y, 1, leaf(0.8)], [2, y, 1, leaf(0.85)], [1, y, 0, leaf(0.75)], [1, y, 2, leaf(0.95)]);
    if (y >= H - 2) v.push([0, y, 1, bud(0.95)], [2, y, 1, bud(1)]);
  }
  v.push([1, H, 1, bud(1.05)], [1, H + 1, 1, bud(1.12)]);
  if (!locked) v.push([2, H, 1, '#ff8a3a']);
  // Exoten im Symbol
  if (!locked && st.mutation === 'kristall') v.push([0, H, 1, '#d8f4ff'], [1, H + 2, 1, '#e8faff'], [2, H + 1, 1, '#bfeaff']);
  if (!locked && st.mutation === 'regenbogen') ['#ff3b3b', '#ff8a2a', '#ffe03a', '#46d46e', '#3fc8f0', '#b469ff'].forEach((c, i) => v.push([1, H - 3 + i, 0, c]));
  if (!locked && st.mutation === 'drache') v.push([0, H - 1, 0, '#5ad04a'], [2, H - 1, 2, '#5ad04a'], [0, H + 1, 2, '#8ae85a']);
  if (!locked && st.mutation === 'goldregen') v.push([0, H, 1, '#ffd24a'], [2, H, 1, '#ffc83a'], [1, H + 1, 1, '#ffe27a'], [1, H + 2, 1, '#ffffff'], [0, H - 3, 0, '#ffd24a'], [2, H - 5, 2, '#ffd24a']);
  if (!locked && st.mutation === 'neonpuls') v.push([1, H + 2, 1, '#3cffe0']);
  if (!locked && st.mutation === 'herz') v.push([1, H + 1, 1, '#6affea'], [0, H, 1, '#3ae8d8'], [2, H, 1, '#3ae8d8'], [1, H + 3, 0, '#b0fff6']);
  if (!locked && st.mutation === 'galaxie') v.push([-1, H - 1, 1, '#b48aff'], [3, H - 1, 1, '#b48aff'], [1, H - 1, -1, '#e8d8ff'], [1, H - 1, 3, '#e8d8ff'], [1, H + 1, 1, '#ffffff']);
  if (!locked && st.mutation === 'diamantkrone') v.push([1, H + 2, 1, '#ffffff'], [0, H + 1, 1, '#e8f6ff'], [2, H + 1, 1, '#e8f6ff'], [1, H + 1, 0, '#d8ecff']);
  if (!locked && st.mutation === 'phoenix') v.push([1, H + 2, 1, '#ffe87a'], [1, H + 4, 1, '#ffb040'], [0, H, 0, '#ff7a20'], [2, H, 2, '#ff7a20'], [0, H + 1, 2, '#ffa830']);
  const svg = render(v, size); cache.set(k, svg); return svg;
}
