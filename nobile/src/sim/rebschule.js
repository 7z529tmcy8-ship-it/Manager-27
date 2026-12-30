// Rebschule: zwei Reben veredeln und kreuzen, mit Zutaten. Spiel-Fantasie, keine echte Anleitung.
// Jede Eigenschaft kommt von einem Elternteil (nicht der Mittelwert), dazu Zufall, Zutaten-Wirkung und manchmal eine Mutation.
import { ZUTATEN, NAME_A, NAME_B, WORLDS, TRUFFLES } from './data.js';
import { grapeOf, truffleOf, log } from './sim.js';

const rnd = () => Math.random();
const pick = (a) => a[Math.floor(rnd() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const MAX_OWN = 30;
export const crossBase = (s) => 1500 + s.own.length * 700;
export const maxZutaten = (s) => Math.min(5, 1 + Math.ceil(s.upg.rebschule / 2));
export const mutChance = (s, zs = []) => clamp(0.06 + s.upg.rebschule * 0.018 + zs.reduce((a, z) => a + (ZUTATEN[z].fx.mut ?? 0), 0), 0, 0.85);
export const failChance = (s) => Math.max(0.03, 0.14 - s.upg.rebschule * 0.012);
export const crossCost = (s, zs = []) => crossBase(s) + zs.reduce((a, z) => a + ZUTATEN[z].cost, 0);
const mix = (a, b) => { const ar = [a >> 16 & 255, a >> 8 & 255, a & 255], br = [b >> 16 & 255, b >> 8 & 255, b & 255], k = rnd(); return ar.map((v, i) => Math.round(v * k + br[i] * (1 - k))).reduce((x, v) => x * 256 + v, 0); };

function makeName(s) {
  const w = WORLDS[s.world].id; let n = '';
  for (let i = 0; i < 20; i++) { n = pick(NAME_A[w]) + pick(NAME_B[w]); if (!s.own.some((g) => g.name === n)) break; }
  return n;
}
/** Rarität aus dem Gesamtwert der Sorte */
function rarity(g) {
  const v = g.price * (1 + g.peak / 8) * (g.yield / 4200) * (1 + (g.pts ?? 0) / 10);
  let r = v < 14 ? 0 : v < 22 ? 1 : v < 34 ? 2 : v < 55 ? 3 : 4;
  if (g.glow) r = Math.max(r, 3); if (g.gold) r = 4; return r;
}

/** Kreuzen. Gibt { ok, fail, mut, grape } zurück. */
export function cross(s, a, b, zs = []) {
  if (!s.upg.rebschule) return { ok: false, why: 'Erst die Rebschule bauen.' };
  if (a === b) return { ok: false, why: 'Zwei verschiedene Reben wählen.' };
  if (s.own.length >= MAX_OWN) return { ok: false, why: `Höchstens ${MAX_OWN} eigene Sorten. Lösche erst eine.` };
  if (zs.length > maxZutaten(s)) return { ok: false, why: `Höchstens ${maxZutaten(s)} Zutaten.` };
  const cost = crossCost(s, zs); if (s.cash < cost) return { ok: false, why: 'Nicht genug Geld.' };
  s.cash -= cost; s.today.out += cost; s.stats.crosses++;
  if (rnd() < failChance(s)) { log(s, 'Die Veredelung ist nicht angewachsen. Nächstes Mal klappt es.', 'labor'); return { ok: true, fail: true }; }
  const A = grapeOf(s, a), B = grapeOf(s, b), from = (k) => (rnd() < 0.5 ? A[k] : B[k]);
  const fx = {}; for (const z of zs) for (const [k, v] of Object.entries(ZUTATEN[z].fx)) fx[k] = (fx[k] ?? 0) + v;
  let type = A.type === B.type ? A.type : rnd() < 0.25 ? 'rose' : from('type');
  if (fx.rose) type = 'rose'; if (fx.red && type === 'weiss' && rnd() < 0.5) type = 'rot';
  const g = {
    id: `eigen${Date.now().toString(36)}${Math.floor(rnd() * 1e4)}`, name: makeName(s), type, own: 1, parents: [A.name, B.name],
    yield: Math.round(from('yield') * (0.92 + rnd() * 0.18)), price: Math.round(from('price') * (1.02 + rnd() * 0.18 + (fx.price ?? 0)) * 10) / 10,
    peak: clamp(Math.round(from('peak') + (rnd() * 2 - 0.8) + (fx.peak ?? 0)), 1, 14), sugar: clamp(from('sugar') + (fx.sugar ?? 0) + Math.round(rnd() * 2 - 1), 1, 10),
    acid: clamp(from('acid') + (fx.acid ?? 0) + Math.round(rnd() * 2 - 1), 1, 10), pts: (fx.pts ?? 0) + Math.round(rnd() * 2),
    frost: clamp((A.frost ?? 0) * 0.5 + (B.frost ?? 0) * 0.5 + (fx.frost ?? 0), 0, 0.9), mildew: clamp(((A.mildew ?? 0) + (B.mildew ?? 0)) / 2 + (fx.mildew ?? 0), 0, 0.9),
    late: from('late') ? 1 : 0, berry: mix(A.berry, B.berry), autumn: mix(A.autumn, B.autumn),
    aroma: [...new Set([...zs.map((z) => ZUTATEN[z].aroma), pick(A.aroma), pick(B.aroma)])].slice(0, 3), born: s.day,
  };
  if (type === 'weiss' && (g.berry >> 16 & 255) < 120) g.berry = mix(0xc8c860, 0xd8c870);
  if (type !== 'weiss' && (g.berry >> 16 & 255) > 140) g.berry = mix(0x4a1a3a, 0x3a1430);
  let mut = null;
  if (rnd() < mutChance(s, zs)) {
    const kinds = ['ertrag', 'preis', 'alter', 'punkte', ...(fx.glow ? ['mond', 'mond'] : []), ...(fx.gold ? ['gold', 'gold'] : []), 'perla'];
    mut = pick(kinds);
    if (mut === 'ertrag') g.yield = Math.round(g.yield * 1.35);
    if (mut === 'preis') g.price = Math.round(g.price * 1.4 * 10) / 10;
    if (mut === 'alter') g.peak += 4;
    if (mut === 'punkte') g.pts += 4;
    if (mut === 'perla') { g.berry = 0xe89ab0; g.price = Math.round(g.price * 1.2 * 10) / 10; }
    if (mut === 'mond') { g.glow = 1; g.berry = 0x4a5ac8; g.autumn = 0x8a9ae8; g.price = Math.round(g.price * 1.8 * 10) / 10; g.aroma = [...new Set(['Nacht', ...g.aroma])].slice(0, 3); }
    if (mut === 'gold') { g.gold = 1; g.berry = 0xf0c040; g.autumn = 0xf8d860; g.price = Math.round(g.price * 3 * 10) / 10; g.pts += 3; }
  }
  if (fx.gold && !g.gold && rnd() < 0.35) { g.gold = 1; g.berry = 0xf0c040; g.price = Math.round(g.price * 2.2 * 10) / 10; mut = 'gold'; }
  g.rar = rarity(g);
  s.own.push(g); s.grapes.push(g.id);
  log(s, `Neue Rebsorte gezüchtet: ${g.name}${mut ? ' (Mutation!)' : ''}.`, 'labor');
  return { ok: true, grape: g, mut };
}

export function deleteOwn(s, id) {
  if (Object.values(s.plots).some((p) => p.grape === id)) return { ok: false, why: 'Diese Sorte wächst noch auf einer Lage.' };
  s.own = s.own.filter((g) => g.id !== id); s.grapes = s.grapes.filter((g) => g !== id); return { ok: true };
}

/** Trüffel-Sporen veredeln: aus einem Trüffel und Zutaten eine neue Sorte für die Haine */
export const T_SPECIAL = {
  mondstaub: { name: 'Mondtrüffel', skin: 0x2a2e4a, inner: 0x8a9ae8, mul: 2.6, glow: 1 },
  kirsche: { name: 'Rubintrüffel', skin: 0x3a1a20, inner: 0xc83a4a, mul: 1.8 },
  rose: { name: 'Rosentrüffel', skin: 0x4a2a2a, inner: 0xe89aa8, mul: 1.7 },
  goldstaub: { name: 'Goldtrüffel', skin: 0x8a6a2a, inner: 0xf0c848, mul: 5, gold: 1 },
  vulkan: { name: 'Lavatrüffel', skin: 0x141012, inner: 0x5a2a1a, mul: 2.1 },
  kristall: { name: 'Kristalltrüffel', skin: 0x5a5a62, inner: 0xd8e8f8, mul: 2.3 },
};
export function crossTruffle(s, tId, zs = []) {
  if (s.upg.rebschule < 2) return { ok: false, why: 'Trüffel-Sporen brauchen die Rebschule ab Stufe 2 (Glashaus).' };
  if (s.ownT.length >= 8) return { ok: false, why: 'Höchstens 8 eigene Trüffel.' };
  const cost = crossBase(s) * 2 + zs.reduce((a, z) => a + ZUTATEN[z].cost, 0); if (s.cash < cost) return { ok: false, why: 'Nicht genug Geld.' };
  s.cash -= cost; s.today.out += cost; s.stats.crosses++;
  if (rnd() < failChance(s) * 1.5) { log(s, 'Die Sporen sind nicht aufgegangen.', 'labor'); return { ok: true, fail: true }; }
  const base = truffleOf(s, tId), sp = zs.map((z) => T_SPECIAL[z]).filter(Boolean).sort((a, b) => b.mul - a.mul)[0];
  const t = {
    id: `eigenT${Date.now().toString(36)}`, own: 1, name: sp ? sp.name : `Edel-${base.name}`, months: base.months.slice(),
    price: Math.round(base.price * (sp ? sp.mul : 1.25 + rnd() * 0.3)), yield: Math.round((base.yield || 4000) * (0.75 + rnd() * 0.2)),
    skin: sp?.skin ?? base.skin, inner: sp?.inner ?? base.inner, glow: sp?.glow ?? 0, gold: sp?.gold ?? 0, rar: sp ? (sp.gold ? 4 : 3) : Math.min(3, (base.rar ?? 0) + 1),
  };
  if (s.ownT.some((x) => x.name === t.name)) t.name += ' ' + (s.ownT.filter((x) => x.name.startsWith(t.name)).length + 1);
  s.ownT.push(t); s.truffles.push(t.id);
  log(s, `Neue Trüffelsorte gezüchtet: ${t.name}.`, 'labor');
  return { ok: true, truffle: t };
}
export const TRUFFLE_BASE = TRUFFLES;
