// Boote (Garage). Jedes Boot: Werte nach Seltenheit, Besonderheit, Modell als Quader-Liste (siehe world/models.js).
// Ausrichtung der Modelle: Bug zeigt nach +z, Backbord (links) = +x, Steuerbord (rechts) = −x, Wasserlinie y = 0.

export const RARITY = {
  gewoehnlich: { name: 'Gewöhnlich', price: 250 },
  selten: { name: 'Selten', price: 600 },
  episch: { name: 'Episch', price: 1500 },
  legendaer: { name: 'Legendär', price: 4000 },
  mythisch: { name: 'Mythisch', price: null }, // nur Belohnung
};

// ---------- Nachtwal: tiefblaue Yacht mit breitem Prallbalken ----------
function nachtwal() {
  const m = [];
  // Rumpf (V-Form): schmaler Kiel unter Wasser, breiter Rumpf darüber
  m.push([0, -3, -2, 11, 3, 52, 'nwKiel']);
  m.push([0, -1.5, -2, 16, 1.5, 54, 'nwKiel']);
  m.push([0, 0, -2, 19, 6, 56, 'nachtblau']);
  // Bug: zwei schräge Seitenplatten zur Spitze + Füllung (gedrehtes Quadrat)
  m.push([4.75, -1, 32, 1.6, 7, 15.3, 'nachtblau', 0, -0.67]);
  m.push([-4.75, -1, 32, 1.6, 7, 15.3, 'nachtblau', 0, 0.67]);
  m.push([0, -1, 27, 13, 7, 13, 'nachtblau', 0, 0.785]);
  m.push([0, -2.5, 27, 9, 1.6, 9, 'nwKiel', 0, 0.785]);
  // Zierstreifen und Bullaugen
  m.push([0, 4.4, -2, 19.3, 0.6, 56.3, 'weiss']);
  m.push([4.8, 4.4, 32, 1.9, 0.6, 15.5, 'weiss', 0, -0.67], [-4.8, 4.4, 32, 1.9, 0.6, 15.5, 'weiss', 0, 0.67]);
  for (const z of [-14, -6, 2, 10]) for (const x of [9.6, -9.6]) m.push([x, 2.2, z, 0.25, 1.2, 1.8, 'nwGlas']);
  // Deck (Teak) und Badeplattform
  m.push([0, 6, -2, 18, 0.5, 55, 'teak']);
  m.push([0, 6, 27, 12, 0.5, 12, 'teak', 0, 0.785]);
  m.push([0, 1, -32, 17, 1, 4, 'teak']);
  m.push([0, 2, -30.2, 3, 3, 0.5, 'orange'], [0, 2.8, -30.5, 1.4, 1.4, 0.3, 'nachtblau']);
  // Hauptkabine: weißer Aufbau, dunkles Fensterband, schräge Front
  m.push([0, 6.5, -5, 15, 7, 30, 'weiss']);
  m.push([0, 8.6, -5, 15.2, 2.4, 26, 'nwGlas']);
  m.push([0, 6.5, 11, 15, 7.2, 3.5, 'weiss', -0.55]);
  m.push([0, 8.4, 12.4, 13, 2.6, 0.3, 'nwGlas', -0.55]);
  // Flybridge: Deck, Steuerstand, Scheibe, Sitzbank
  m.push([0, 13.5, -8, 14, 0.6, 22, 'weiss']);
  m.push([0, 14.1, -1, 6, 3, 3, 'weiss'], [0, 17.1, 0.2, 6, 2, 0.3, 'glas', -0.6]);
  m.push([0, 14.1, -12, 10, 1.6, 4, 'creme'], [0, 15.7, -13.6, 10, 2, 0.8, 'creme']);
  // Radarbügel (Chrom) mit Radar und Toplicht
  m.push([5.5, 14.1, -15, 1, 7, 1.2, 'chrom', -0.25], [-5.5, 14.1, -15, 1, 7, 1.2, 'chrom', -0.25]);
  m.push([0, 20.6, -16.7, 12, 1, 2, 'chrom']);
  m.push([0, 21.6, -16.7, 5, 0.8, 1.5, 'weiss'], [0, 21.6, -18, 0.5, 2.2, 0.5, 'licht']);
  // Reling am Vordeck (Chrom)
  for (const x of [8.4, -8.4]) {
    m.push([x, 9.2, 10, 0.35, 0.35, 16, 'chrom']);
    for (const z of [3, 10, 17]) m.push([x, 6.5, z, 0.35, 2.7, 0.35, 'chrom']);
  }
  m.push([4.4, 9.2, 30, 0.35, 0.35, 11, 'chrom', 0, -0.67], [-4.4, 9.2, 30, 0.35, 0.35, 11, 'chrom', 0, 0.67]);
  // Positionslichter: Backbord rot (+x), Steuerbord grün (−x), Hecklicht weiß
  m.push([7.7, 6.9, 10, 0.6, 0.9, 1.3, 'lichtR'], [-7.7, 6.9, 10, 0.6, 0.9, 1.3, 'lichtG']);
  m.push([0, 5.2, -30.2, 1.2, 0.6, 0.3, 'licht']);
  // Prallbalken: dicker Gummibalken quer vor dem Bug, Chromkappen, Streben
  m.push([2.5, 1.5, 36.3, 1.6, 2.4, 3, 'grau'], [-2.5, 1.5, 36.3, 1.6, 2.4, 3, 'grau']);
  m.push([0, 0.5, 38.6, 16, 4.2, 2.8, 'gummi']);
  m.push([0, 4.7, 38.6, 16.2, 0.5, 3, 'chrom']);
  m.push([8.4, 0.4, 38.6, 1.2, 4.4, 3.2, 'chrom'], [-8.4, 0.4, 38.6, 1.2, 4.4, 3.2, 'chrom']);
  return m;
}

// ---------- Wasserwespe: signalgelber Jetski ----------
function wasserwespe() {
  const m = [];
  // Rumpf: dunkler Kiel, gelber V-Rumpf, spitzer Bug aus zwei schrägen Platten
  m.push([0, -2, -0.5, 2.4, 2, 10, 'jsDunkel']);
  m.push([0, -1, -0.5, 4.6, 2.2, 11, 'gelb']);
  m.push([1.1, -1, 5.7, 0.8, 2.6, 4.2, 'gelb', 0, -0.5], [-1.1, -1, 5.7, 0.8, 2.6, 4.2, 'gelb', 0, 0.5]);
  m.push([0, -1, 5, 3.2, 2.6, 3.2, 'gelb', 0, 0.785]);
  m.push([0, -1.8, 5, 1.8, 1, 1.8, 'jsDunkel', 0, 0.785]);
  // Schwarzer Seitenstreifen
  m.push([0, 0.8, -0.5, 4.7, 0.45, 11.1, 'schwarz']);
  // Haube mit weißem Streifen, kleine Windschutzscheibe
  m.push([0, 1.2, 3, 4, 1.6, 4, 'gelb']);
  m.push([0, 1.2, 5.2, 3.2, 1.2, 2, 'gelb', -0.35]);
  m.push([0, 2.8, 3.4, 4.1, 0.2, 1.2, 'weiss']);
  m.push([0, 2.8, 4.3, 2.4, 1.3, 0.2, 'glas', -0.6]);
  // Lenksäule, Chrom-Lenker, Griffe
  m.push([0, 2.6, 2.3, 1, 2, 1, 'schwarz', -0.4]);
  m.push([0, 4.4, 1.6, 4.6, 0.4, 0.4, 'chrom']);
  m.push([2.3, 4.3, 1.6, 0.7, 0.6, 0.6, 'schwarz'], [-2.3, 4.3, 1.6, 0.7, 0.6, 0.6, 'schwarz']);
  // Sattel und Trittflächen
  m.push([0, 1.2, -1.8, 4, 0.5, 6.5, 'gelb']);
  m.push([0, 1.6, -1.8, 2.1, 1.2, 4.8, 'schwarz'], [0, 2.8, -1.8, 1.9, 0.3, 4.4, 'jsDunkel']);
  m.push([2.05, 1.1, -1.2, 0.6, 0.3, 5.5, 'gelb'], [-2.05, 1.1, -1.2, 0.6, 0.3, 5.5, 'gelb']);
  // Heckplattform und Jet-Düse
  m.push([0, 0.6, -5.3, 4, 0.6, 1.6, 'gelb']);
  m.push([0, -0.7, -6.4, 1.3, 1.1, 1.2, 'chrom']);
  // Lichter: Backbord rot (+x), Steuerbord grün (−x), Heck weiß
  m.push([2.35, 1.6, 3, 0.3, 0.4, 0.6, 'lichtR'], [-2.35, 1.6, 3, 0.3, 0.4, 0.6, 'lichtG']);
  m.push([0, 1.3, -6.15, 0.8, 0.3, 0.2, 'licht']);
  return m;
}

// ---------- Grauhai: graues Festrumpf-Schlauchboot (RIB) mit drehbarem Bordgeschütz ----------
function grauhai() {
  const m = [];
  // Schwarzer V-Rumpf unter dem Schlauch
  m.push([0, -3, 0, 3, 1.2, 22, 'schwarz'], [0, -2, -0.5, 7, 2, 25, 'schwarz'], [0, -2, 11, 6, 2, 6, 'schwarz', 0, 0.785]);
  // Luftschlauch: Seiten, Bug (spitz, leicht hochgezogen), Enden über das Heck hinaus
  for (const x of [4.6, -4.6]) m.push([x, -0.2, -1.5, 2.4, 2.4, 25, 'ribGrau']);
  m.push([2.4, 0.1, 13.6, 2.4, 2.4, 6.4, 'ribGrau', -0.16, -0.62], [-2.4, 0.1, 13.6, 2.4, 2.4, 6.4, 'ribGrau', -0.16, 0.62]);
  m.push([0, 0.7, 16.3, 3, 2.3, 2.3, 'ribGrau']);
  // Scheuerstreifen und dunklere Flicken
  for (const x of [5.85, -5.85]) {
    m.push([x, 0.4, -1.5, 0.3, 0.6, 25, 'schwarz']);
    for (const z of [-10, -4, 2, 8]) m.push([x, 1.3, z, 0.2, 0.7, 2.4, 'ribDunkel']);
  }
  // Deck und Heckspiegel
  m.push([0, 0.4, 0, 7, 0.4, 25, 'ribDeck'], [0, -1, -13.2, 8, 3, 0.6, 'ribDunkel']);
  // Außenborder
  m.push([0, -3, -15, 1.6, 4, 1.6, 'schwarz'], [0, 1.2, -15.2, 2.8, 3.4, 3.2, 'schwarz'], [0, 4.6, -15.2, 2.4, 0.4, 2.8, 'grau']);
  // Überrollbügel am Heck mit Licht
  for (const x of [3.6, -3.6]) m.push([x, 0.8, -11.4, 0.45, 8, 0.45, 'schwarz', -0.15], [x, 8.5, -11.2, 0.45, 0.45, 3, 'schwarz']);
  m.push([0, 8.5, -12.6, 7.6, 0.45, 0.45, 'schwarz'], [0, 8.95, -12.6, 0.7, 0.6, 0.7, 'licht']);
  // Konsole mit rotem Feld, Steuerrad, hoher Scheibe am Pfosten; rote Tanks daneben
  m.push([0, 0.8, 1.2, 3.6, 4.6, 3.2, 'ribGrau'], [0, 0.8, 3.1, 3.6, 4.2, 1.2, 'ribGrau', -0.3]);
  m.push([0, 3, -0.45, 2.4, 1, 0.3, 'rot'], [0, 4.4, -0.3, 1.4, 1.4, 0.3, 'schwarz', -0.5]);
  m.push([0, 5.3, 2.4, 0.6, 6.4, 0.5, 'ribDunkel', -0.12], [0, 5.4, 2.8, 3.2, 2.6, 0.25, 'glas', -0.45]);
  m.push([2.7, 0.8, 0.8, 1, 1.5, 2.2, 'rot'], [-2.7, 0.8, 0.8, 1, 1.5, 2.2, 'rot']);
  // Steuersitz hinter der Konsole, zwei Jockey-Sitze davor
  m.push([0, 0.8, -2.3, 2.4, 2.6, 2, 'schwarz'], [0, 3.4, -3.2, 2.4, 2.6, 0.6, 'schwarz']);
  for (const x of [1.5, -1.5]) m.push([x, 0.8, 6.8, 2, 2.8, 2.2, 'schwarz'], [x, 3.6, 5.9, 2, 2, 0.5, 'schwarz']);
  // Sockel fürs Bordgeschütz (das Geschütz selbst dreht sich, siehe turret)
  m.push([0, 0.8, -7.5, 2.4, 1.2, 2.4, 'grau']);
  // Lichter: Backbord rot (+x), Steuerbord grün (−x)
  m.push([5.85, 2.3, 9, 0.3, 0.4, 0.8, 'lichtR'], [-5.85, 2.3, 9, 0.3, 0.4, 0.8, 'lichtG']);
  return m;
}
/** Bordgeschütz (dreht sich als eigenes Teil um die Hochachse; Lauf zeigt nach +z) */
function geschuetz() {
  return [
    [0, 0, 0, 1.6, 1.2, 1.6, 'ribDunkel'],
    [0, 1.2, 0, 1.4, 1.2, 1.8, 'ribDunkel'],
    [0, 1.2, 1.05, 2.6, 1.8, 0.3, 'ribDunkel', -0.15],
    [0, 1.65, 2.6, 0.4, 0.4, 3.4, 'schwarz'],
    [0, 1.55, 4.4, 0.6, 0.6, 0.5, 'grau'],
    [0.95, 0.5, -0.3, 0.7, 0.8, 1, 'ribDeck'],
  ];
}

// ---------- Eisfalke: weiße Mega-Yacht (nach Foto) mit automatischem Nitro ----------
function eisfalke() {
  const m = [];
  // Rumpf: lang, schlank, ganz weiß; senkrechter, scharfer Bug aus zwei Platten + Füllung
  m.push([0, -4, -4, 12, 2.5, 88, 'grau']);
  m.push([0, -2, -4, 24, 10, 92, 'eWeiss']);
  m.push([6, -2, 48, 1.6, 10, 17, 'eWeiss', 0, -0.785], [-6, -2, 48, 1.6, 10, 17, 'eWeiss', 0, 0.785]);
  m.push([0, -2, 42, 17, 10, 17, 'eWeiss', 0, 0.785]);
  m.push([0, -0.7, -4, 24.3, 0.4, 92.3, 'schwarz']);
  // Großes dunkles Fensterband im Rumpf
  for (const x of [12.05, -12.05]) m.push([x, 3.4, -8, 0.2, 2.2, 42, 'nwGlas']);
  // Langes helles Vordeck (Holz)
  m.push([0, 8, 24, 22, 0.4, 38, 'teak'], [0, 8, 42, 16, 0.4, 16, 'teak', 0, 0.785]);
  // Unterer Aufbau mit Fensterband und schräger Front
  m.push([0, 8, -14, 20, 7, 48, 'eWeiss'], [0, 10, -14, 20.2, 3, 44, 'nwGlas'], [0, 8, 10.5, 20, 6.5, 5, 'eWeiss', -0.6]);
  // Zweite Ebene
  m.push([0, 15, -17, 16, 6, 34, 'eWeiss'], [0, 16.6, -17, 16.2, 2.4, 30, 'nwGlas']);
  // Überstehendes, abgerundetes Dach (zwei Platten = runde Ecken) mit Glas-Öffnung und Sonnendeck
  m.push([0, 21, -14, 22, 1.4, 46, 'eWeiss'], [0, 21, -14, 26, 1.2, 34, 'eWeiss'], [0, 21, 9, 15, 1.2, 15, 'eWeiss', 0, 0.785]);
  m.push([0, 22.2, -6, 11, 0.5, 13, 'nwGlas'], [0, 22.4, -6, 8.5, 0.6, 10, 'teak'], [0, 23, -8, 6, 0.9, 3, 'creme'], [0, 23, -3.5, 6, 0.9, 2, 'creme']);
  // Hohe, nach hinten geschwungene Flosse mit Licht
  m.push([0, 22, -25, 2.2, 9, 11, 'eWeiss', -0.3], [0, 30.6, -27.7, 1.6, 5, 6, 'eWeiss', -0.3], [0, 35.4, -29.2, 0.8, 0.8, 0.8, 'licht']);
  // Heck: Terrassen auf zwei Ebenen, Glasreling, Badeplattform
  m.push([0, 8, -44, 22, 0.4, 12, 'teak'], [0, 15, -37, 16, 0.4, 6, 'teak'], [0, 1.5, -52, 22, 1, 4, 'teak']);
  for (const x of [10.8, -10.8]) m.push([x, 8.4, -44, 0.2, 2.6, 12, 'glas']);
  m.push([0, 8.4, -50, 21.6, 2.6, 0.2, 'glas']);
  // Positionslichter: Backbord rot (+x), Steuerbord grün (−x), Heck weiß
  m.push([12.1, 6, 30, 0.3, 0.6, 1.6, 'lichtR'], [-12.1, 6, 30, 0.3, 0.6, 1.6, 'lichtG'], [0, 6, -50.1, 1.6, 0.6, 0.3, 'licht']);
  return m;
}

export const BOATS = [
  {
    id: 'nachtwal', name: 'Nachtwal', group: 'Alltag & Luxus', kind: 'Yacht', rarity: 'episch', color: '#12306b',
    special: { id: 'rammbug', name: 'Prallbalken', ram: 1.4, text: 'Breiter Balken am Bug schiebt Verfolger weg (Rammkraft ×1,4)' },
    // Episch-Grundwerte; Yacht = groß und schwer: Tempo am unteren Rand, mehr Leben; Prallbalken = etwas mehr Masse
    stats: { maxSpeed: 28, accel: 8.5, steer: 1.8, grip: 0.82, mass: 1.35, hp: 150 },
    length: 19.5, width: 4.8, wake: true,
    model: nachtwal,
  },
  {
    id: 'wasserwespe', name: 'Wasserwespe', group: 'Schnell & sportlich', kind: 'Jetski', rarity: 'gewoehnlich', color: '#ffc233',
    special: { id: 'keine', name: 'Keine Besonderheit', ram: 1, text: 'Ohne Extra – dafür das wendigste Boot' },
    // Gewöhnlich-Grundwerte; Jetski = beste Lenkung im Spiel, leicht, wenig Leben
    stats: { maxSpeed: 25, accel: 8, steer: 2.35, grip: 0.8, mass: 0.6, hp: 70 },
    length: 3.5, width: 1.2, wake: true,
    model: wasserwespe,
  },
  {
    id: 'grauhai', name: 'Grauhai', group: 'Schnell & sportlich', kind: 'Speedboot (Schlauchboot)', rarity: 'episch', color: '#8b9096',
    special: { id: 'geschuetz', name: 'Bordgeschütz', ram: 1, range: 60, every: 3, shots: 5, gap: 0.09, dmg: 6, hit: 0.8,
      text: 'Dreht sich zum nächsten Verfolger (60 m) und feuert alle 3 s einen Feuerstoß' },
    // Episch-Grundwerte; Speedboot = schnell und wendig, etwas weniger Leben
    stats: { maxSpeed: 31, accel: 10, steer: 2.0, grip: 0.85, mass: 0.95, hp: 120 },
    length: 7.8, width: 2.8, wake: true,
    model: grauhai,
    turret: { model: geschuetz, at: [0, 2.0, -7.5] },
  },
  {
    id: 'eisfalke', name: 'Eisfalke', group: 'Alltag & Luxus', kind: 'Mega-Yacht', rarity: 'mythisch', color: '#f4f5f2',
    special: { id: 'nitro', name: 'Auto-Nitro', ram: 1.2, near: 18, every: 12, dur: 3,
      text: 'Zündet von selbst, wenn ein Verfolger näher als 18 m kommt (3 s, alle 12 s)' },
    // Mythisch-Grundwerte; massive Yacht = schwer und viel Leben, trotzdem das schnellste Boot
    stats: { maxSpeed: 36, accel: 12, steer: 2.0, grip: 0.9, mass: 1.6, hp: 200 },
    length: 26, width: 6, wake: true,
    model: eisfalke,
  },
];

export const getBoat = (id) => BOATS.find((b) => b.id === id) ?? BOATS[0];
