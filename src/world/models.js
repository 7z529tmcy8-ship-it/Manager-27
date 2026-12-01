// Modelle als Listen von Quadern: [x, y, z, Breite, Höhe, Tiefe, Farbschlüssel, Neigung, Drehung]
// Einheit: 1 Klötzchen = 0,25 m. x/z = Mitte, y = Unterkante. Neigung = Kippen um die x-Achse (Bogenmaß),
// Drehung (optional) = Drehen um die Hochachse. Große Flächen sind durchgehende Platten.

export const B = 0.25;

/** Farbschlüssel → Farbe und Materialgruppe (matt, lack, glas, chrom, leuchten, rueck) */
export const PALETTE = {
  stamm: ['#7a5333', 'matt'], stammD: ['#5e3f26', 'matt'],
  blatt: ['#4f9a3a', 'matt'], blattD: ['#3c7d2c', 'matt'], blattH: ['#6cb84a', 'matt'],
  nadel: ['#2f6e3a', 'matt'], nadelD: ['#255a30', 'matt'],
  palm: ['#5fae3c', 'matt'], palmStamm: ['#9b7a4e', 'matt'],
  mangrove: ['#3e6b2d', 'matt'], wurzel: ['#6b5338', 'matt'],
  schilf: ['#9fb35a', 'matt'], schilfD: ['#7f9445', 'matt'], kolben: ['#6b4a2a', 'matt'],
  fels: ['#8c8d96', 'matt'], felsD: ['#6f7079', 'matt'], felsH: ['#a6a7ae', 'matt'],
  beton: ['#a9adb3', 'matt'], betonD: ['#8a8f96', 'matt'],
  holz: ['#a3713f', 'matt'], holzD: ['#7b5230', 'matt'],
  weiss: ['#f4f4ef', 'lack'], rot: ['#e0402f', 'lack'], gruen: ['#2fae5a', 'lack'], gelb: ['#ffc233', 'lack'],
  orange: ['#ff7a1f', 'lack'], blau: ['#2f6fd6', 'lack'], schwarz: ['#26282d', 'matt'], grau: ['#5b616b', 'lack'],
  c0: ['#d6452f', 'lack'], c1: ['#2f74c9', 'lack'], c2: ['#37a35a', 'lack'], c3: ['#e8a325', 'lack'], c4: ['#8a5bc9', 'lack'], c5: ['#e7e3d8', 'lack'],
  glas: ['#7fc4e8', 'glas'], chrom: ['#d8dde3', 'chrom'],
  licht: ['#fff3b0', 'leuchten'], lichtR: ['#ff5040', 'leuchten'], lichtG: ['#40ff80', 'leuchten'], rueck: ['#ff2a2a', 'rueck'],
  rumpf: ['#f2f0ea', 'lack'], rumpfB: ['#2a5fa8', 'lack'], netz: ['#3d4a3a', 'matt'],
  moewe: ['#ffffff', 'matt'], moeweF: ['#c9ced6', 'matt'],
  // Boote
  nachtblau: ['#12306b', 'lack'], nwKiel: ['#0b1838', 'lack'], nwGlas: ['#1b2a3a', 'glas'], teak: ['#b07a44', 'matt'],
  creme: ['#efe6d2', 'matt'], gummi: ['#1c1d21', 'matt'], jsDunkel: ['#2a2d33', 'lack'],
  eWeiss: ['#ffffff', 'matt'], silber: ['#d4d9e0', 'chrom'], deckD: ['#3a3d44', 'matt'], neonBlau: ['#4aa8ff', 'leuchten'], pool: ['#3fd8ff', 'leuchten'],
  jg1: ['#3f8f2f', 'matt'], jg2: ['#2d6b25', 'matt'], jg3: ['#5aa83a', 'matt'], jg4: ['#7a9a2e', 'matt'], jg5: ['#245a2a', 'matt'],
  liane: ['#2f5a1f', 'matt'], farn: ['#3c9a3a', 'matt'], seerose: ['#3f8a35', 'matt'], pink: ['#ff5fa2', 'matt'], bluete: ['#ffd23f', 'matt'], neon: ['#3ff0ff', 'leuchten'], ribGrau: ['#8b9096', 'matt'], ribDunkel: ['#555b62', 'matt'], ribDeck: ['#62686f', 'matt'],
  polBlau: ['#1d4fd6', 'lack'], sireneA: ['#3a7bff', 'sireneA'], sireneB: ['#ff3b3b', 'sireneB'],
  gold: ['#ffd23f', 'leuchten'], goldD: ['#c8901a', 'leuchten'], turbo: ['#29e0ff', 'leuchten'], heil: ['#3dff7a', 'leuchten'], heilW: ['#ffffff', 'leuchten'],
};

// ---------- Modelle ----------
const tree = () => [
  [0, 0, 0, 2, 9, 2, 'stamm'],
  [0, 8, 0, 10, 6, 10, 'blatt'],
  [1, 13, -1, 7, 4, 7, 'blattH'],
  [-1, 9, 1, 6, 3, 6, 'blattD'],
];
// Urwaldriese mit Brettwurzeln und breiter, mehrlagiger Krone
const kapok = () => [
  [0, 0, 0, 3, 22, 3, 'stamm'],
  [2, 0, 0, 3, 5, 1, 'stammD', 0, 0], [-2, 0, 0, 3, 5, 1, 'stammD'], [0, 0, 2, 1, 5, 3, 'stammD'], [0, 0, -2, 1, 5, 3, 'stammD'],
  [0, 20, 0, 20, 4, 18, 'blattD'], [2, 23, -1, 15, 4, 14, 'blatt'], [-2, 26, 2, 9, 3, 9, 'blattH'],
  [6, 17, 4, 0.5, 6, 0.5, 'blattD'], [-6, 16, -3, 0.5, 7, 0.5, 'blattD'],
];
// ---------- Dschungel: abwechslungsreiche Pflanzen (Variante v wählt Grüntöne) ----------
const GREENS = [['blatt', 'blattD', 'blattH'], ['jg1', 'jg2', 'jg3'], ['jg4', 'jg5', 'jg1'], ['jg2', 'jg5', 'jg3']];
const jtree = (it) => {
  const [a, b, c] = GREENS[(it.v ?? 0) % GREENS.length], h = 10 + (it.v ?? 0) * 2;
  return [
    [0, 0, 0, 2.2, h + 2, 2.2, 'stamm'],
    [0, h, 0, 13, 4, 11, a], [3, h + 3, -2, 9, 4, 9, b], [-3, h + 2, 3, 8, 3, 7, c],
    [-4, h - 2, -3, 6, 3, 5, b],
  ];
};
const leaner = (it) => {
  const [a, b] = GREENS[(it.v ?? 0) % GREENS.length];
  return [
    [0, 0, 0, 2.2, 10, 2.2, 'stamm', 0.45], [0, 8.5, 4.2, 2, 9, 2, 'stamm', 0.75],
    [0, 14, 12, 14, 4, 12, a], [1, 17, 13, 9, 3, 9, b],
    [4, 5, 15, 0.3, 10, 0.3, 'liane'], [-3, 7, 10, 0.3, 8, 0.3, 'liane'], [0, 4, 17, 0.3, 11, 0.3, 'liane'], [-5, 8, 15, 0.3, 7, 0.3, 'liane'],
  ];
};
const farn = () => { const o = []; for (let i = 0; i < 6; i++) o.push([0, 0.5, 0, 1.4, 0.4, 7, 'farn', -0.55, i * 1.05]); return o; };
const busch = (it) => { const [a, b] = GREENS[(it.v ?? 1) % GREENS.length]; return [[0, 0, 0, 6, 4, 5, a], [1, 2.5, -1, 4, 3, 4, b]]; };
const blume = (it) => [[0, 0, 0, 0.4, 2.5, 0.4, 'farn'], [0, 2.5, 0, 1.2, 1, 1.2, it.v % 2 ? 'pink' : 'bluete'], [1.5, 0, 1, 0.4, 1.8, 0.4, 'farn'], [1.5, 1.8, 1, 1, 0.8, 1, 'rot']];
const roots = () => { const o = []; for (let i = 0; i < 5; i++) o.push([0, -2, 0, 0.9, 5, 0.9, 'wurzel', 0.7, -0.9 + i * 0.45]); return o; };
const log = () => [[0, -0.5, 0, 2.2, 2.2, 16, 'stammD'], [1.5, 0.5, 3, 0.8, 0.8, 4, 'stamm', 0, 1.1], [0, 1.6, -5, 2.6, 0.6, 3, 'farn']];
const lily = (it) => [[0, 0, 0, 3, 0.15, 3, 'seerose', 0, 0.3], [3, 0, 2, 2, 0.15, 2, 'seerose', 0, 0.8], [-2, 0, 3, 2.4, 0.15, 2.4, 'seerose'], ...(it.v % 3 === 0 ? [[0, 0.15, 0, 0.9, 0.6, 0.9, 'pink']] : [])];
const pine = () => [
  [0, 0, 0, 2, 6, 2, 'stammD'],
  [0, 5, 0, 10, 4, 10, 'nadel'],
  [0, 9, 0, 7, 4, 7, 'nadelD'],
  [0, 13, 0, 4, 4, 4, 'nadel'],
];
const palm = () => {
  const out = [
    [0, 0, 0, 2, 5, 2, 'palmStamm', 0.08],
    [0.5, 4.6, 0, 2, 5, 2, 'palmStamm', 0.16],
    [1.4, 9.2, 0, 2, 5, 2, 'palmStamm', 0.22],
  ];
  for (let i = 0; i < 5; i++) out.push([2.5, 13.6, 0, 2.4, 0.8, 10, 'palm', -0.35, i * 1.257]);
  out.push([2.5, 13.2, 0, 2.2, 2, 2.2, 'stammD']);
  return out;
};
const mangrove = () => {
  const out = [];
  for (let i = 0; i < 4; i++) out.push([0, -1, 0, 1, 6, 1, 'wurzel', 0.5, i * 1.57 + 0.4]);
  out.push([0, 3, 0, 2, 7, 2, 'wurzel']);
  out.push([0, 8, 0, 14, 3, 12, 'mangrove'], [1, 10, -1, 9, 3, 9, 'blattD'], [-2, 8.5, 2, 7, 2, 7, 'blatt']);
  return out;
};
const reeds = () => {
  const out = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 1 + (i % 3) * 1.6;
    const h = 5 + (i * 7) % 5;
    out.push([Math.cos(a) * r, -1, Math.sin(a) * r, 0.5, h, 0.5, i % 2 ? 'schilf' : 'schilfD', (i % 3 - 1) * 0.12]);
    if (i % 3 === 0) out.push([Math.cos(a) * r, h - 2, Math.sin(a) * r, 0.9, 1.6, 0.9, 'kolben']);
  }
  return out;
};
const rock = () => [
  [0, -2, 0, 12, 7, 10, 'fels', 0.05],
  [3, 2, -2, 7, 6, 6, 'felsH', -0.1, 0.4],
  [-3, 0, 3, 6, 4, 5, 'felsD', 0.15, 0.9],
];
const container = (it) => {
  const c = `c${it.color ?? 0}`, out = [];
  for (let k = 0; k < (it.stack ?? 1); k++) {
    out.push([0, k * 10.4, 0, 10, 10, 24, k % 2 ? `c${((it.color ?? 0) + 2) % 6}` : c]);
    out.push([0, k * 10.4 + 1, 12.05, 8, 8, 0.2, 'schwarz']);
  }
  return out;
};
const crane = () => [
  // Portalkran: vier Beine, Querträger, Ausleger übers Wasser, Kabine
  [-6, 0, -6, 2, 30, 2, 'gelb'], [6, 0, -6, 2, 30, 2, 'gelb'], [-6, 0, 6, 2, 30, 2, 'gelb'], [6, 0, 6, 2, 30, 2, 'gelb'],
  [0, 30, -6, 14, 2.5, 2, 'gelb'], [0, 30, 6, 14, 2.5, 2, 'gelb'],
  [0, 32.5, 10, 6, 3, 54, 'orange'],
  [0, 35.5, -10, 5, 5, 6, 'grau'],
  [0, 26, 4, 4, 4, 4, 'weiss'], [0, 26.5, 6.05, 3.2, 2.4, 0.2, 'glas'],
  [0, 20, 30, 0.4, 12.5, 0.4, 'schwarz'], [0, 18.5, 30, 3, 1.5, 3, 'grau'],
];
const bollard = () => [[0, 0, 0, 2, 3, 2, 'schwarz'], [0, 3, 0, 3, 1, 3, 'schwarz']];
const lamp = () => [[0, 0, 0, 1, 18, 1, 'grau'], [1.5, 18, 0, 4, 1, 2, 'grau'], [2.5, 17.4, 0, 2.5, 0.6, 1.5, 'licht']];
const shed = () => [
  [0, 0, 0, 44, 22, 26, 'betonD'],
  [0, 22, 0, 46, 2, 28, 'rot'],
  [0, 0, 13.05, 14, 14, 0.4, 'grau'],
  [-14, 12, 13.05, 8, 4, 0.3, 'glas'], [14, 12, 13.05, 8, 4, 0.3, 'glas'],
];
const lighthouse = () => {
  const out = [[0, -1, 0, 18, 5, 18, 'fels'], [0, 4, 0, 13, 3, 13, 'beton']];
  for (let i = 0; i < 6; i++) out.push([0, 7 + i * 7, 0, 10 - i * 0.6, 7, 10 - i * 0.6, i % 2 ? 'weiss' : 'rot']);
  out.push([0, 49, 0, 12, 1, 12, 'schwarz'], [0, 50, 0, 7, 5, 7, 'glas'], [0, 51, 0, 4, 3, 4, 'licht'], [0, 55, 0, 8, 2, 8, 'rot'], [0, 57, 0, 3, 2, 3, 'schwarz']);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) out.push([dx * 5.6, 50, dz * 5.6, dx ? 0.4 : 11, 2, dz ? 0.4 : 11, 'schwarz']);
  return out;
};
const buoy = (it) => {
  const c = it.color ? 'gruen' : 'rot';
  return [[0, -1, 0, 5, 3, 5, c], [0, 2, 0, 3.4, 4, 3.4, c], [0, 6, 0, 2, 3, 2, c], [0, 9, 0, 1.2, 1.2, 1.2, it.color ? 'lichtG' : 'lichtR'], [0, 0.5, 0, 5.4, 0.8, 5.4, 'weiss']];
};
const fishboat = () => [
  // Rumpf: durchgehende Platten, Bug schräg nach oben
  [0, -1, 0, 9, 4, 22, 'rumpf'],
  [0, -1.6, 0, 7, 1.2, 20, 'rumpfB'],
  [0, 1.2, 12.5, 7.4, 3, 5, 'rumpf', -0.45],
  [0, 3, 0, 8.4, 0.4, 21, 'holz'],
  [0, 3.4, -4, 6, 6, 6, 'weiss'], [0, 6.2, -1, 5.6, 2.4, 0.3, 'glas'], [0, 9.4, -4, 6.6, 0.6, 6.6, 'blau'],
  [0, 3.4, 6, 0.6, 16, 0.6, 'holzD'], [0, 12, 9, 0.4, 0.4, 7, 'holzD'],
  [0, 3.4, 9, 6, 1.6, 5, 'netz'],
];
/** Brückendeck je Kachel (rails: welche Seiten ein Geländer bekommen) */
export const bridgeTile = (rails) => {
  const out = [[0, 12, 0, 16, 1.6, 16, 'beton'], [0, 11.4, 0, 14, 0.6, 14, 'betonD']];
  if (rails.n) out.push([0, 13.6, -7.6, 16, 2.4, 0.6, 'weiss']);
  if (rails.s) out.push([0, 13.6, 7.6, 16, 2.4, 0.6, 'weiss']);
  if (rails.w) out.push([-7.6, 13.6, 0, 0.6, 2.4, 16, 'weiss']);
  if (rails.e) out.push([7.6, 13.6, 0, 0.6, 2.4, 16, 'weiss']);
  // Pfeiler nur an den Ecken zum Ufer hin – unten bleibt Platz für Boote
  return out;
};
/** Steg: Holzplanken auf Pfählen */
export const pierTile = (h) => {
  const top = h / B;
  const out = [[0, top - 1, 0, 14, 1, 16, 'holz']];
  for (const [dx, dz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) out.push([dx, -3, dz, 1.4, top + 2, 1.4, 'holzD']);
  for (let i = -1; i <= 1; i++) out.push([0, top - 0.95, i * 5, 14.2, 0.1, 0.4, 'holzD']);
  return out;
};
export const pillar = (h) => [[0, -4, 0, 3, h / B + 4, 3, 'betonD']];

/** Möwe: Körper + zwei Flügel (Flügel werden im Spiel bewegt) */
export const gullBody = () => [[0, 0, 0, 1, 1, 3, 'moewe'], [0, 0.6, 1.6, 0.8, 0.8, 0.8, 'moewe'], [0, 0.6, 2.2, 0.3, 0.3, 0.6, 'gelb']];
export const gullWing = () => [[2.2, 0, 0, 4.4, 0.3, 1.6, 'moeweF']];

// ---------- Verfolger (Bug nach +z) ----------
export const policeModel = (kind) => {
  if (kind === 'kreuzer') return [
    [0, -2.5, 0, 12, 2.5, 46, 'nwKiel'], [0, 0, 0, 17, 5, 46, 'weiss'], [0, -1, 24, 12, 6, 12, 'weiss', 0, 0.785],
    [0, 3, 2, 17.2, 1.2, 46.2, 'rot'], [5, 3, 14, 1.2, 1.2, 8, 'polBlau', 0, 0.6],
    [0, 5, 0, 16, 0.4, 45, 'grau'], [0, 5.4, -6, 13, 7, 18, 'weiss'], [0, 8.6, -6, 13.2, 2, 16, 'nwGlas'],
    [0, 12.4, -9, 10, 4, 8, 'weiss'], [0, 13.6, -9, 10.2, 1.6, 7, 'nwGlas'],
    [-2, 16.4, -9, 3, 1.2, 2, 'sireneA'], [2, 16.4, -9, 3, 1.2, 2, 'sireneB'], [0, 16.4, -12, 0.5, 6, 0.5, 'grau'],
    [0, 0, -23.5, 10, 5, 1, 'weiss'],
  ];
  if (kind === 'schnell') return [
    [0, -1.5, 0, 7, 1.5, 28, 'nwKiel'], [0, 0, -1, 11, 3.5, 28, 'polBlau'], [0, -0.5, 15, 8, 4, 8, 'polBlau', 0, 0.785],
    [0, 2.2, -1, 11.2, 0.8, 28.2, 'weiss'], [0, 3.5, -1, 10, 0.4, 27, 'grau'],
    [0, 3.9, -3, 8, 3, 8, 'weiss'], [0, 4.4, 1.2, 7.6, 3, 0.4, 'glas', -0.7],
    [-1.4, 6.9, -4, 2.4, 1, 1.6, 'sireneA'], [1.4, 6.9, -4, 2.4, 1, 1.6, 'sireneB'],
    [-2.5, 0, -15.5, 2.4, 5, 2, 'schwarz'], [2.5, 0, -15.5, 2.4, 5, 2, 'schwarz'],
  ];
  return [ // Streifenboot
    [0, -2, 0, 9, 2, 32, 'nwKiel'], [0, 0, -1, 13, 4, 32, 'weiss'], [0, -0.5, 16, 9, 4.5, 9, 'weiss', 0, 0.785],
    [0, 2.2, -1, 13.2, 1, 32.2, 'polBlau'], [0, 4, -1, 12, 0.4, 31, 'grau'],
    [0, 4.4, -4, 9, 5, 11, 'weiss'], [0, 6.4, -4, 9.2, 1.8, 9, 'nwGlas'], [0, 4.4, 2.4, 8.6, 4.6, 1.6, 'weiss', -0.5],
    [-1.6, 9.4, -4, 2.8, 1.2, 1.8, 'sireneA'], [1.6, 9.4, -4, 2.8, 1.2, 1.8, 'sireneB'], [0, 9.4, -8, 0.4, 5, 0.4, 'grau'],
    [0, -1, -17, 3, 7, 2.2, 'schwarz'],
  ];
};
// ---------- Sammelsachen ----------
export const coinModel = () => [[0, 0, 0, 5, 5, 1, 'gold'], [0, 0.6, 0, 3.6, 3.8, 1.3, 'goldD'], [0, 1.4, 0, 1.2, 2.2, 1.5, 'gold']];
export const ringModel = (key) => {
  const out = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; out.push([Math.sin(a) * 18, 0, Math.cos(a) * 18, 9.6, 1, 2, key, 0, a]); }
  if (key === 'heil') out.push([0, 0, 0, 10, 1, 3, 'heilW'], [0, 0, 0, 3, 1, 10, 'heilW']);
  if (key === 'turbo') for (const z of [-4, 2]) out.push([-2.5, 0, z, 1.5, 1, 7, 'turbo', 0, 0.7], [2.5, 0, z, 1.5, 1, 7, 'turbo', 0, -0.7]);
  return out;
};

export const MODELS = { tree, kapok, jtree, leaner, farn, busch, blume, roots, log, lily, pine, palm, mangrove, reeds, rock, container, crane, bollard, lamp, shed, lighthouse, buoy, fishboat };

// ---------- Quader → Dreiecke (in Puffer je Materialgruppe) ----------
const FACE_SHADE = [1, 0.62, 0.86, 0.86, 0.78, 0.78]; // oben, unten, ±x, ±z
const hexCache = new Map();
function rgb(hex) {
  let c = hexCache.get(hex);
  if (!c) { c = [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255]; hexCache.set(hex, c); }
  return c;
}
export { rgb };

/** Neue leere Puffer: { gruppe: { pos: [], col: [] } } */
export const newBuffers = () => ({});

/**
 * Quader-Liste in die Puffer schreiben.
 * at: { x, y, z } Weltmeter, rot: Drehung des ganzen Modells, scale: Größe, seed: für Farbvariation pro Ecke
 */
export function addBoxes(bufs, boxes, at, rot = 0, scale = 1, seed = 0) {
  const cr = Math.cos(rot), sr = Math.sin(rot);
  for (let bi = 0; bi < boxes.length; bi++) {
    const [bx, by, bz, bw, bh, bd, key, tilt = 0, yaw = 0] = boxes[bi];
    const [hex, group] = PALETTE[key] ?? ['#ff00ff', 'matt'];
    const base = rgb(hex);
    const g = (bufs[group] ??= { pos: [], col: [] });
    const hw = bw / 2, hd = bd / 2;
    const ct = Math.cos(tilt), st = Math.sin(tilt), cy = Math.cos(yaw), sy = Math.sin(yaw);
    // 8 Ecken im Klötzchen-Raum (Unterkante Mitte = Drehpunkt für Neigung)
    const corners = [];
    for (let i = 0; i < 8; i++) {
      let x = i & 1 ? hw : -hw, y = i & 2 ? bh : 0, z = i & 4 ? hd : -hd;
      // Neigung um x
      const y1 = y * ct - z * st, z1 = y * st + z * ct; y = y1; z = z1;
      // Drehung um die Hochachse (Box)
      const x2 = x * cy + z * sy, z2 = -x * sy + z * cy; x = x2; z = z2;
      x += bx; y += by; z += bz;
      // Modell-Drehung und Größe
      const wx = (x * cr + z * sr) * B * scale, wz = (-x * sr + z * cr) * B * scale;
      corners.push([at.x + wx, at.y + y * B * scale, at.z + wz]);
    }
    // Flächen: Ecken-Indizes (gegen den Uhrzeigersinn von außen)
    const faces = [
      [2, 6, 7, 3], [0, 1, 5, 4], [1, 3, 7, 5], [0, 4, 6, 2], [4, 5, 7, 6], [0, 2, 3, 1],
    ];
    for (let f = 0; f < 6; f++) {
      const [a, b, c, d] = faces[f];
      const sh = FACE_SHADE[f];
      const quad = [a, b, c, a, c, d];
      for (let q = 0; q < 6; q++) {
        const p = corners[quad[q]];
        g.pos.push(p[0], p[1], p[2]);
        // leichte Farbvariation pro Ecke (deterministisch)
        const v = 1 + (((quad[q] * 73 + bi * 31 + seed) % 17) / 17 - 0.5) * 0.08;
        g.col.push(base[0] * sh * v, base[1] * sh * v, base[2] * sh * v);
      }
    }
  }
}
