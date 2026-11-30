// Kacheltypen der Wasserwelt mit eigener Physik (für die Boote später).
// Wasser ist die Fahrbahn; Land, Felsen, Kaimauern und Stege sind feste Grenzen.
// maxSpeed: Anteil vom Höchsttempo · grip: Lenk-Haftung · brake: Zusatz-Bremsen · damage: Schaden pro Sekunde · push: Strömung

export const T = {
  TIEF: 0, WASSER: 1, FLACH: 2, SANDBANK: 3, RIFF: 4, STROM: 5, SCHILF: 6,
  STRAND: 7, UFER: 8, FELS: 9, KAI: 10, STEG: 11, MATSCH: 12, STRASSE: 13,
};

export const TILES = [
  { id: T.TIEF, name: 'Tiefes Wasser', water: true, solid: false, maxSpeed: 1, grip: 1, brake: 0, damage: 0, push: 0 },
  { id: T.WASSER, name: 'Wasser', water: true, solid: false, maxSpeed: 1, grip: 1, brake: 0, damage: 0, push: 0 },
  { id: T.FLACH, name: 'Flachwasser', water: true, solid: false, maxSpeed: 0.7, grip: 0.9, brake: 0.25, damage: 0, push: 0 },
  { id: T.SANDBANK, name: 'Sandbank', water: true, solid: false, maxSpeed: 0.35, grip: 0.6, brake: 0.8, damage: 0, push: 0 },
  { id: T.RIFF, name: 'Riff', water: true, solid: false, maxSpeed: 0.5, grip: 0.7, brake: 0.5, damage: 6, push: 0 },
  { id: T.STROM, name: 'Stromschnelle', water: true, solid: false, maxSpeed: 1.1, grip: 0.65, brake: 0, damage: 0, push: 9 },
  { id: T.SCHILF, name: 'Schilf', water: true, solid: false, maxSpeed: 0.55, grip: 0.8, brake: 0.4, damage: 0, push: 0 },
  { id: T.STRAND, name: 'Strand', water: false, solid: true, maxSpeed: 0, grip: 0, brake: 1, damage: 0, push: 0 },
  { id: T.UFER, name: 'Ufer', water: false, solid: true, maxSpeed: 0, grip: 0, brake: 1, damage: 0, push: 0 },
  { id: T.FELS, name: 'Fels', water: false, solid: true, maxSpeed: 0, grip: 0, brake: 1, damage: 0, push: 0 },
  { id: T.KAI, name: 'Kaimauer', water: false, solid: true, maxSpeed: 0, grip: 0, brake: 1, damage: 0, push: 0 },
  { id: T.STEG, name: 'Steg', water: false, solid: true, maxSpeed: 0, grip: 0, brake: 1, damage: 0, push: 0 },
  { id: T.MATSCH, name: 'Matsch', water: false, solid: true, maxSpeed: 0, grip: 0, brake: 1, damage: 0, push: 0 },
  { id: T.STRASSE, name: 'Straße', water: false, solid: true, maxSpeed: 0, grip: 0, brake: 1, damage: 0, push: 0 },
];

export const isWater = (t) => TILES[t].water;
export const isSolid = (t) => TILES[t].solid;

/** Weltmaße */
export const TILE = 4;      // Meter pro Kachel
export const CHUNK = 16;    // Kacheln pro Chunk-Seite
export const CHUNK_M = TILE * CHUNK;
