// Welt 12 Porto Vesta: kleine Modelle der süditalienischen Stadt (eigene Entwürfe, keine echten Marken).
// Einheiten wie models.js: 1 Klötzchen = 0,25 m, Front/Bug = +z, y = Unterkante.

const pick = (a, r) => a[Math.floor(r * a.length) % a.length];
const h1 = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const DARK = 0x1d1d20, GLASS = 0x22303f, CHROME = 0xc8ccd0;

/** Kleinwagen (3,6 m), rundliche Kastenform */
export function cityCar(b, col = 0xe8e4da) {
  b.box(0, 1, 0, 6, 2.6, 14, col);
  b.box(0, 3.6, -0.8, 5.6, 2.6, 8.4, col);
  b.box(0, 3.8, 3.5, 5, 2, 0.2, GLASS, 'g', { tilt: -0.35 });
  b.box(0, 3.8, -5, 5, 2, 0.2, GLASS, 'g');
  for (const s of [-1, 1]) b.box(s * 2.85, 3.9, -0.8, 0.2, 1.8, 6.8, GLASS, 'g');
  for (const [x, z] of [[-2.8, 4.4], [2.8, 4.4], [-2.8, -4.4], [2.8, -4.4]]) b.box(x, 0, z, 1, 2.2, 2.2, DARK);
  for (const s of [-1, 1]) { b.box(s * 2, 2, 7.05, 1.2, 0.8, 0.2, 0xfff4c0, 'e'); b.box(s * 2.2, 2, -7.05, 0.9, 0.7, 0.2, 0xd02020, 'e'); }
  b.box(0, 1, 7.1, 6.2, 0.6, 0.3, 0x3a3a3a); b.box(0, 1, -7.1, 6.2, 0.6, 0.3, 0x3a3a3a);
}

/** Motorroller (1,8 m), optional mit Fahrer */
export function scooter(b, col = 0x5a9a8a, rider = false, shirt = 0xf2f2f2) {
  b.box(0, 1.2, 0, 1.8, 0.7, 5.4, col);                              // Trittbrett
  b.box(0, 1.6, -1.6, 2.4, 1.8, 2.4, col);                           // Heckhaube
  b.box(0, 3.4, -1.4, 1.6, 0.5, 2.6, 0x2a2420);                      // Sitz
  b.box(0, 1.2, 2.3, 1.8, 3.6, 0.8, col);                            // Beinschild
  b.box(0, 4.8, 2.4, 2.8, 0.3, 0.3, 0x2a2a2a); b.box(0, 4.7, 2.7, 0.7, 0.5, 0.3, 0xfff0b0, 'e');
  for (const z of [2.4, -2.2]) b.box(0, 0, z, 0.6, 1.6, 1.6, DARK);
  b.box(0.7, 0.8, -2.6, 0.3, 0.3, 1.6, CHROME, 'c');
  if (rider) {
    b.box(0, 3.9, -1.2, 1.7, 3, 1.2, shirt);                         // Oberkörper
    b.box(0, 6.9, -1.1, 1.3, 1.3, 1.3, 0xd8a888);                    // Kopf
    b.box(0, 7.4, -1.1, 1.5, 0.9, 1.5, pick([0xc0392b, 0x2a2a2a, 0xe8e4da, 0x2f5fa8], h1(shirt)));   // Helm
    for (const s of [-1, 1]) b.box(s * 0.6, 2.2, 0.4, 0.6, 1.8, 1.8, 0x2a3040);
  }
}

/** Dreirädriger Kleinlieferwagen mit Ladefläche (2,8 m) */
export function triVan(b, col = 0x6a9ac0, cargo = 0xe8c04a) {
  b.box(0, 1, 3.6, 4.4, 5.2, 4, col);                                // Kabine
  b.box(0, 3.4, 5.65, 3.8, 2.2, 0.2, GLASS, 'g', { tilt: -0.15 });
  b.box(0, 6.2, 3.6, 4.6, 0.4, 4.2, col);
  b.box(0, 1.4, -2.2, 4.8, 0.5, 7, 0x5a5a5a);                        // Ladefläche
  for (const s of [-1, 1]) b.box(s * 2.3, 1.9, -2.2, 0.2, 1.4, 7, col);
  b.box(0, 1.9, -5.6, 4.8, 1.4, 0.2, col);
  b.box(0, 1.9, -2.2, 3.8, 1.6, 5.6, cargo);
  b.box(0, 0, 5, 0.7, 1.6, 1.6, DARK); for (const s of [-1, 1]) b.box(s * 2, 0, -3, 0.7, 1.6, 1.6, DARK);
  b.box(0, 3, 5.75, 0.9, 0.6, 0.2, 0xfff0b0, 'e');
}

/** Marktstand mit Sonnenschirm und Obst-/Gemüse- oder Fischkisten */
export function marketStall(b, seed = 1) {
  const fish = h1(seed, 3) < 0.3, um = pick([0xe8e4da, 0xc0392b, 0x2f6a4a, 0x2a4a7a, 0xe8c04a], h1(seed, 1));
  b.box(0, 0, 0, 10, 3.6, 5, 0x8a6a44);                                // Tisch
  b.box(0, 3.6, 0, 10.4, 0.3, 5.4, fish ? 0xf2f6f8 : 0x6a5034);
  const goods = fish ? [0xa8b4bc, 0x8a96a0, 0xe86a5a, 0xc8d0d8] : [0xe88a2a, 0xc0392b, 0xe8c04a, 0x7a9a3a, 0x8a4a2a, 0x5a8a2a, 0xd84a3a];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { b.box(-3.6 + i * 2.4, 3.9, -1.2 + k * 2.4, 2.1, 0.9, 2.1, fish ? 0xd8e0e6 : 0x9a7a50); b.box(-3.6 + i * 2.4, 4.8, -1.2 + k * 2.4, 1.8, 0.5, 1.8, pick(goods, h1(seed + i, k))); }
  b.box(0, 0, -2.2, 0.4, 11, 0.4, 0x6a6a6a, 'c');                      // Schirm
  b.box(0, 11, -1.2, 13, 0.4, 11, um, 'm', { tilt: 0.06 });
  b.box(0, 10.6, 4.2, 13, 0.6, 0.3, 0xf2f2ee);
  for (let i = 0; i < 3; i++) b.box(-6 + i * 2.6, 0, 4.8, 2, 1.6, 2, pick(goods, h1(i, seed)));   // Kisten vorn am Boden
}

/** Tisch mit zwei Stühlen und kleinem Schirm (Bar, Pizzeria) */
export function cafeTable(b, col = 0xe8e4da, umbrella = true) {
  b.box(0, 0, 0, 0.5, 3, 0.5, 0x3a3a3a); b.box(0, 3, 0, 3, 0.3, 3, col);
  for (const s of [-1, 1]) { b.box(s * 2.6, 0, 0, 1.6, 1.8, 1.6, 0x3a3a3a); b.box(s * 3.3, 1.8, 0, 0.3, 1.8, 1.6, 0x3a3a3a); }
  if (umbrella) { b.box(0, 3.3, 0, 0.3, 5, 0.3, 0xe8e4da); b.box(0, 8.3, 0, 7, 0.5, 7, h1(col) < 0.5 ? 0xe8e4da : 0xb83a2a); }
}

/** Kleine Kapelle aus Lavastein mit weißem Glockengiebel (Vulkansiedlung) */
export function lavaChapel(b, seed = 1) {
  const LAVA = 0x4e4a46, LIME = 0xece6d6;
  b.box(0, 0, 0, 20, 24, 28, LIME);
  b.box(0, 0, 0, 20.6, 4, 28.6, LAVA);
  for (let i = 0; i < 4; i++) b.box(0, 24 + i * 2.2, 0, 20 - i * 5, 2.2, 28, i % 2 ? 0xb05a3a : 0xa04e32);   // Satteldach in Stufen
  b.box(0, 0, 14.2, 7, 12, 0.6, LAVA); b.box(0, 0, 14.5, 5, 10, 0.4, 0x4a3022);
  b.box(0, 24, 14.1, 12, 10, 1.4, LIME); b.box(0, 34, 14.1, 6, 6, 1.4, LIME);   // Glockengiebel
  b.box(0, 27, 14.6, 3, 4, 0.6, 0x1a1a1e); b.box(0, 40, 14.1, 0.8, 4, 0.8, 0x2a2a2a); b.box(0, 42, 14.1, 2.6, 0.8, 0.8, 0x2a2a2a);
  b.box(0, 14, 14.4, 4, 4, 0.5, 0x3a5a8a, 'w');
  if (h1(seed) < 0.6) for (const s of [-1, 1]) b.box(s * 7, 0, 18, 1.2, 0.6, 1.2, 0xb85a3a);
}

/** Passantin/Passant (1,7 m), Füße bei y = 0. kind: 0 Hemd, 1 Kleid, 2 Nonna in Schwarz mit Tasche, 3 Kind, 4 Mann mit Mütze und Zeitung */
export function pedestrian(b, kind = 0, shirt = 0xe8e4da, pants = 0x2a3040, skin = 0xd8a888) {
  const kid = kind === 3, s = kid ? 0.72 : 1, B = (x, y, z, w, h, d, c, m) => b.box(x * s, y * s, z * s, w * s, h * s, d * s, c, m);
  if (kind === 1 || kind === 2) { B(0, 0, 0, 1.9, 3.6, 1.3, kind === 2 ? 0x1e1e22 : shirt); B(-0.45, 0, 0, 0.6, 0.6, 0.8, skin); B(0.45, 0, 0, 0.6, 0.6, 0.8, skin); }
  else { B(-0.45, 0, 0, 0.8, 3, 0.9, pants); B(0.45, 0, 0, 0.8, 3, 0.9, pants); }
  B(0, 3, 0, 2, 2.7, 1.2, kind === 2 ? 0x1e1e22 : shirt);
  for (const x of [-1.3, 1.3]) B(x, 3.3, 0, 0.6, 2.3, 0.6, kind === 2 ? 0x1e1e22 : skin);
  B(0, 5.7, 0, 1.3, 1.3, 1.3, skin);
  B(0, 6.9, -0.1, 1.4, kind === 1 ? 0.9 : 0.4, 1.4, kind === 2 ? 0xc8c8c8 : kind === 4 ? 0x4a4a52 : pick([0x2a2018, 0x4a3020, 0x1a1a1a], h1(shirt)));   // Haare / Mütze
  if (kind === 2) B(1.5, 1.6, 0.2, 0.9, 1.2, 1.4, pick([0x8a3a2a, 0x3a5a8a, 0x5a6a3a], h1(shirt, 2)));   // Einkaufstasche
  if (kind === 4) B(-1.4, 3.6, 0.6, 0.3, 1.4, 1.1, 0xf2efe6);                                          // Zeitung
}

/** Autofähre (28 m) mit Brücke, Schornstein und Rampe; Maße in Metern (b.at(..., unit = 1) setzen) */
export function ferry(b, col = 0x2a5a9a) {
  b.box(0, -1.2, 0, 7, 2.8, 26, 0xf2f2ee); b.box(0, -1.2, 13.4, 5, 2.8, 1.2, 0xf2f2ee);
  b.box(0, 0.6, 0, 7.1, 0.5, 26.2, col);                                    // Zierstreifen
  b.box(0, -1.25, 0, 7.05, 0.5, 26.1, 0x8a2a22);                            // Wasserlinie
  b.box(0, 1.6, -2, 6.4, 2.4, 16, 0xe8e8e2);                                // Aufbau
  for (let i = 0; i < 8; i++) for (const sx of [-3.21, 3.21]) b.box(sx, 2.3, -9 + i * 2, 0.05, 0.8, 1.2, 0x22303f, 'w');
  b.box(0, 4, 3.5, 5.6, 1.8, 3.6, 0xf2f2ee); b.box(0, 4.6, 5.35, 5.2, 0.9, 0.1, 0x22303f, 'g');   // Brücke
  b.box(0, 4, -6, 1.6, 3.4, 2, col); b.box(0, 7.4, -6, 1.7, 0.6, 2.1, 0x1e1e22);                  // Schornstein
  b.box(0, 5.8, 3.5, 0.15, 2.2, 0.15, 0xc8ccd0, 'c'); b.box(0, 8, 3.5, 0.3, 0.3, 0.3, 0xfff2c0, 'e');
  b.box(-3.6, 1.2, 4, 0.2, 0.2, 0.2, 0xd02020, 'e'); b.box(3.6, 1.2, 4, 0.2, 0.2, 0.2, 0x20c040, 'e');
  b.box(0, 0.9, -12.6, 6, 0.3, 1.6, 0x6a6a6a);                              // Heckrampe
  for (const z of [8, -10]) b.box(0, 1.9, z, 6.2, 0.15, 0.15, 0xc8ccd0, 'c');   // Reling
}

/** Tragflügelboot (14 m) für die schnelle Linie zu den Inseln; Maße in Metern */
export function hydrofoil(b) {
  b.box(0, -0.8, 0, 4, 1.8, 13, 0xf2f2ee); b.box(0, -0.8, 6.8, 2.4, 1.6, 1.2, 0xf2f2ee, 'm', { tilt: 0.3 });
  b.box(0, 0.2, 0, 4.05, 0.35, 13.05, 0xd02020);
  b.box(0, 1, -0.5, 3.6, 1.6, 9, 0xeeeeea);
  for (let i = 0; i < 6; i++) for (const sx of [-1.81, 1.81]) b.box(sx, 1.4, -4 + i * 1.5, 0.05, 0.7, 1, 0x22303f, 'w');
  b.box(0, 2.6, 3, 3, 0.9, 2.4, 0xf2f2ee); b.box(0, 2.9, 4.2, 2.8, 0.6, 0.1, 0x22303f, 'g');
  for (const z of [4, -4]) b.box(0, -1.9, z, 5, 0.25, 0.8, 0x6a6a6a);       // Tragflügel
}
