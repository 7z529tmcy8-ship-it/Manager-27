// Landschaften (Biome): eigene Boden- und Wasserfarben, Himmel, Nebel, Licht. Übergänge werden weich gemischt.

export const BIOMES = [
  {
    id: 'meer', name: 'Offenes Meer',
    land: ['#7fbf5a', '#73b351'], beach: ['#f1dc9c', '#e9d18e'],
    shallow: '#3fe0d0', deep: '#0b4f8f',
    sky: '#8fd3ff', fog: '#a9ddff', fogNear: 120, fogFar: 330,
    sun: '#fff4dc', sunI: 2.6, hemiSky: '#bfe6ff', hemiGround: '#2a6a7a', hemiI: 1.1,
  },
  {
    id: 'fluss', name: 'Flusslandschaft',
    land: ['#6fae46', '#64a23f'], beach: ['#d9c58a', '#cfba7e'],
    shallow: '#58c7b0', deep: '#1f6a7a',
    sky: '#a6dcf5', fog: '#c2e6f2', fogNear: 110, fogFar: 300,
    sun: '#fff0d0', sunI: 2.4, hemiSky: '#cfeaf5', hemiGround: '#3c6a35', hemiI: 1.1,
  },
  {
    id: 'hafen', name: 'Hafen',
    land: ['#9aa1a8', '#8f969e'], beach: ['#b9b3a2', '#aea896'],
    shallow: '#3f9fb0', deep: '#1a4a66',
    sky: '#c3d3e0', fog: '#c9d4de', fogNear: 100, fogFar: 280,
    sun: '#ffe8c8', sunI: 2.2, hemiSky: '#d7e2ec', hemiGround: '#4a5560', hemiI: 1.15,
  },
  {
    id: 'mangroven', name: 'Mangroven',
    land: ['#4f7a35', '#476f30'], beach: ['#8a7a52', '#80704a'],
    shallow: '#7fa95a', deep: '#2f5a44',
    sky: '#c9e2b0', fog: '#b9d39f', fogNear: 70, fogFar: 220,
    sun: '#fff1c4', sunI: 2.0, hemiSky: '#d8edc0', hemiGround: '#35502a', hemiI: 1.2,
  },
  {
    id: 'seen', name: 'Seenplatte',
    land: ['#86c25e', '#7ab654'], beach: ['#e6d6a2', '#dccb95'],
    shallow: '#6fd6e8', deep: '#1d5f9a',
    sky: '#9fd0ff', fog: '#b7dcff', fogNear: 120, fogFar: 320,
    sun: '#fff6e2', sunI: 2.5, hemiSky: '#cde7ff', hemiGround: '#3f6f48', hemiI: 1.1,
  },
  {
    id: 'dschungel', name: 'Dschungelstrom', mix: false, // nur als eigene Karte (Kongo-Becken: breite Urwaldflüsse)
    land: ['#2f7a2a', '#2a7026'], beach: ['#9a6a3e', '#8f6138'],
    shallow: '#7a8a4a', deep: '#4a5a2e',
    sky: '#cfe3c8', fog: '#c4d8b8', fogNear: 90, fogFar: 260,
    sun: '#fff2d0', sunI: 2.3, hemiSky: '#e2f0d6', hemiGround: '#2c4a22', hemiI: 1.2,
  },
];

export const BIOME_INDEX = Object.fromEntries(BIOMES.map((b, i) => [b.id, i]));

/** Karten: gemischt oder nur eine Landschaft */
export const MAPS = [
  { id: 'gemischt', name: 'Gemischt', only: null },
  { id: 'meer', name: 'Inselmeer', only: 'meer' },
  { id: 'fluss', name: 'Flüsse', only: 'fluss' },
  { id: 'hafen', name: 'Hafenstadt', only: 'hafen' },
  { id: 'mangroven', name: 'Mangroven', only: 'mangroven' },
  { id: 'seen', name: 'Seen', only: 'seen' },
  { id: 'kongo', name: 'Dschungelstrom', only: 'dschungel' },
];
