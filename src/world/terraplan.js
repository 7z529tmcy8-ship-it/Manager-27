// Welt 10 „Terra Grande“ – Masterplan (Phase 1, überarbeitet). Alle Koordinaten in Metern,
// Karte 1.120 × 1.120 m (x −560…560 nach Osten, z −560…560 nach Süden). Norden = oben = −z.
// Alle Flächen sind in ihrer MAXIMALEN Ausbaustufe geplant, mit den echten Modellgrößen aus dem Spiel.
// Spätere Phasen bauen nur noch auf diese Flächen.

export const TG = { HALF: 560 };

// ---------- Natur ----------
/** Unregelmäßiger Umriss (für Inseln, Lagunen, Seen, Stadtviertel): reproduzierbar aus seed */
export function blob(cx, cz, rx, rz, seed = 1, n = 28, rough = 0.18) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const w = 1 + rough * (Math.sin(a * 3 + seed) * 0.6 + Math.sin(a * 5 + seed * 2.3) * 0.3 + Math.sin(a * 9 + seed * 4.1) * 0.15);
    pts.push([Math.round(cx + Math.cos(a) * rx * w), Math.round(cz + Math.sin(a) * rz * w)]);
  }
  return pts;
}
/** Südküste (Meer südlich davon), mit Buchten und der Flussmündung */
export const COAST = [[-560, 345], [-470, 352], [-400, 338], [-330, 326], [-300, 318], [-250, 322], [-200, 310], [-150, 304], [-60, 312], [0, 318], [60, 308], [120, 304], [170, 300], [188, 312], [198, 300], [250, 304], [330, 312], [370, 300], [400, 312], [440, 330], [500, 360], [560, 380]];
/** Flüsse: Bergfluss (vom Staudamm durch die Mitte, Mündung zwischen Stadt und Industriegebiet), Amazonas mit Delta */
export const RIVERS = [
  { id: 'bergfluss', name: 'Bergfluss', w: 9, p: [[62, -392], [110, -388], [155, -372], [182, -320], [193, -250], [195, -60], [194, 40], [195, 160], [192, 250], [193, 306]] },
  { id: 'amazonas', name: 'Amazonas', w: 24, p: [[500, -560], [485, -420], [455, -300], [415, -190], [398, -100], [390, 0], [395, 100], [415, 190], [445, 260]] },
  { id: 'delta1', name: 'Deltaarm West', w: 12, p: [[445, 260], [430, 320], [420, 380]] },
  { id: 'delta2', name: 'Deltaarm Ost', w: 14, p: [[445, 260], [490, 320], [520, 400]] },
];
export const LAKES = [
  { id: 'bergsee', name: 'Bergsee', poly: blob(60, -455, 90, 48, 2.2, 30, 0.14) },
  { id: 'jade', name: 'Jade-Lagune', poly: blob(-215, 392, 64, 24, 5.1, 30, 0.12) },
  // Natürliche Seen: Wasserspiegel aus dem Gelände (auto), eigenes Ufer, kurzer Übergang ins Umland
  { id: 'oase', name: 'Oase', poly: blob(-415, -358, 16, 11, 3.7, 22, 0.2), auto: true, shore: 'sand', e: 12 },
  { id: 'bergwaldsee', name: 'Bergwaldsee', poly: blob(-180, -410, 14, 10, 1.3, 22, 0.2), auto: true, shore: 'rock', e: 12 },
  { id: 'savannensee', name: 'Savannensee', poly: blob(-430, 200, 18, 11, 6.2, 22, 0.22), auto: true, shore: 'reed', e: 14 },
  { id: 'regenwaldsee', name: 'Regenwaldsee', poly: blob(260, -66, 12, 20, 2.8, 22, 0.2), auto: true, shore: 'reed', e: 12 },
  { id: 'altarm', name: 'Altarm des Amazonas', poly: blob(495, -40, 30, 12, 4.9, 26, 0.22), auto: true, shore: 'reed', e: 14 },
  { id: 'karsee', name: 'Karsee', poly: blob(240, -505, 22, 13, 8.1, 24, 0.18), auto: true, shore: 'rock', e: 12 },
];
/** Wasserfälle: Felswand am Seeufer, Wasser stürzt in den See (at = Fuß der Wand, n = Blickrichtung zum See) */
export const WATERFALLS = [
  { lake: 'regenwaldsee', at: [279, -66], n: [-1, 0], w: 5, h: 11 },
  { lake: 'karsee', at: [240, -525], n: [0, 1], w: 6, h: 13 },
  { lake: 'bergwaldsee', at: [-180, -424], n: [0, 1], w: 3.5, h: 7 },
];
/** Felsformationen: [x, z, Art, Größe, seed] – Art: turm (Sandstein-Türme), bogen (Felsbogen), kopje (Granitkuppe), zacken (Bergzacken) */
export const ROCKS = [
  [-470, -362, 'bogen', 1.2, 1], [-500, -352, 'turm', 1.3, 2], [-452, -346, 'turm', 1, 3], [-392, -372, 'turm', 0.8, 4], [-520, -368, 'turm', 1.1, 5],
  [-405, 222, 'kopje', 1.1, 6], [-458, 178, 'kopje', 0.9, 7], [-470, 120, 'kopje', 1.2, 8],
  [470, -12, 'kopje', 1, 9], [530, -80, 'kopje', 1.3, 10],
  [210, -478, 'zacken', 1.1, 11], [205, -540, 'zacken', 1.2, 12], [-150, -398, 'zacken', 0.8, 13],
];
/** Inseln (Meer) */
export const ISLANDS = [
  { id: 'luxus', name: 'Private Luxusinsel', poly: blob(30, 472, 160, 86, 1.7, 36, 0.12) },
  { id: 'lagune', name: 'Kalkfelsen-Lagune (Thailand)', poly: blob(-235, 392, 105, 48, 8.2, 34, 0.14), col: '#5fae8c' },
  { id: 'vulkan', name: 'Vulkaninsel', poly: blob(-455, 482, 88, 66, 3.3, 32, 0.16) },
  { id: 'karibik1', name: 'Karibik – Hauptinsel', poly: blob(340, 480, 70, 42, 4.4, 26, 0.2) },
  { id: 'karibik2', name: 'Karibik – Palmeninsel', poly: blob(450, 500, 46, 30, 6.1, 22, 0.22) },
  { id: 'karibik3', name: 'Karibik – Sandinsel', poly: blob(265, 525, 34, 20, 7.7, 20, 0.22) },
];
/** Landschaften (grob; Übergänge werden im Gelände weich gemischt) */
/** Inseln in Seen (werden nach den Seen gezeichnet) */
export const LAKE_ISLANDS = [{ id: 'jadeinsel', name: 'Jade-Insel', poly: blob(-210, 391, 32, 15, 2.9, 22, 0.1) }];
export const REGIONS = [
  { id: 'russland', name: 'Schneegebirge (Russland)', poly: [[-200, -560], [560, -560], [560, -330], [300, -300], [200, -360], [-60, -380], [-200, -420]], col: '#e4ebf0' },
  { id: 'wueste', name: 'Wüste & Canyons', poly: [[-560, -560], [-200, -560], [-200, -420], [-300, -300], [-340, -200], [-560, -200]], col: '#e3c48c' },
  { id: 'safari', name: 'Savanne', poly: [[-560, -200], [-340, -200], [-380, -40], [-340, 60], [-260, 50], [-260, 330], [-560, 345]], col: '#cdb872' },
  { id: 'marokko', name: 'Mediterrane Hügel (Marokko)', poly: [[-340, -200], [-300, -300], [-200, -420], [-60, -380], [200, -360], [205, 40], [-260, 50], [-340, 60], [-380, -40]], col: '#a3bb6e' },
  { id: 'amazonas', name: 'Regenwald (Amazonas)', poly: [[200, -360], [300, -300], [560, -330], [560, 380], [440, 250], [360, 260], [360, 100], [205, 40]], col: '#2f7a34' },
  { id: 'florida', name: 'Mangrovendelta (Florida)', poly: [[360, 260], [440, 250], [560, 300], [560, 420], [420, 420], [380, 330]], col: '#6f9a56' },
  { id: 'mexiko', name: 'Küstenstadt (Mexiko)', poly: [[-260, 50], [205, 40], [360, 100], [360, 330], [-260, 330]], col: '#d8a074' },
];
/** Kalkfelsen-Gruppen der Lagune und Vulkan (für Phase 3 freizuhalten) */
export const LANDMARKS = [
  { id: 'vulkan', name: 'Vulkan', at: [-458, 480], r: 34 },
  { id: 'karst1', name: 'Kalkfelsen', at: [-300, 405], r: 12 }, { id: 'karst2', name: 'Kalkfelsen', at: [-155, 412], r: 10 }, { id: 'karst3', name: 'Kalkfelsen', at: [-250, 360], r: 8 },
  { id: 'wasserfall', name: 'Wasserfall am Staudamm', at: [62, -385], r: 6 },
];

// ---------- Mega-Farm (470 × 295 m) ----------
// Echte Größen: Feld 22 × 15 m (+3 m Wege) → 100 Felder = 10 × 10 Raster à 25 × 18 m = 250 × 180 m.
// Gebäude in maximaler Stufe (gemessen): Lager 20×20, Trockenhaus 15×16, Werkstatt 18×16, Presse 10×16,
// Unterkünfte 23×14, Wasserspeicher 17×9, Versandhaus 30×30, Labor 12×12, Tiefbrunnen 14×18 + Becken 40×22,
// Solarfeld 24×27, Fuhrpark 60×40 + Piste 90×32, Villa (Residenz) 68×62.
export const FARM10 = { r: [-330, -310, 140, -15], y: 6, gateE: [140, -115], gateS: [-60, -15] };
export const FIELD_GRID = { x0: -320, z0: -300, cols: 10, rows: 10, cw: 25, cd: 18, fw: 22, fd: 15 };
export const fieldRects10 = () => {
  const G = FIELD_GRID, out = [];
  for (let j = 0; j < G.rows; j++) for (let i = 0; i < G.cols; i++) out.push({ x: G.x0 + i * G.cw + G.fw / 2 + 1.5, z: G.z0 + j * G.cd + G.fd / 2 + 1.5, w: G.fw, d: G.fd, key: `tg:${i + j * G.cols}` });
  return out;
};
/** Bereiche der Mega-Farm */
export const FARM_AREAS = {
  felder: { name: 'Feldbereich (100 Felder)', r: [-320, -300, -70, -120] },
  gebaeude: { name: 'Produktionsgebäude', r: [-55, -300, 130, -170] },
  fahrzeuge: { name: 'Fahrzeugbereich', r: [-55, -165, 130, -92] },
  versorgung: { name: 'Versorgung (Solar & Wasser)', r: [-320, -105, -200, -25] },
  personal: { name: 'Mitarbeiter-Wohnhöfe', r: [-188, -105, -72, -25] },
  privat: { name: 'Villa, Pools, Garage', r: [-55, -82, 130, -25] },
};
/** Gebäude-Grundflächen (maximale Stufe) innerhalb der Farm */
export const FARM_BUILDINGS = [
  // Produktionsgebäude an der inneren Straße z = −235 (Nordreihe Front nach Süden, Südreihe Front nach Norden)
  { id: 'lager', r: [-50, -292, -30, -272] }, { id: 'trockner', r: [-20, -290, -5, -274] }, { id: 'presse', r: [5, -290, 15, -274] },
  { id: 'werkstatt', r: [25, -291, 43, -275] }, { id: 'versand', r: [55, -298, 85, -268] }, { id: 'labor', r: [97, -288, 109, -276] },
  { id: 'bewaesserung', r: [-50, -228, -33, -219] }, { id: 'halle1', r: [-22, -228, 18, -200] }, { id: 'halle2', r: [30, -228, 70, -200] }, { id: 'kuehlhaus', r: [82, -226, 122, -204] },
  // Fahrzeugbereich
  { id: 'fuhrpark', r: [-50, -162, 10, -122] }, { id: 'piste', r: [22, -152, 112, -120] }, { id: 'maschinen', r: [-50, -106, 0, -96] },
  // Versorgung
  { id: 'solar1', r: [-315, -100, -291, -73] }, { id: 'solar2', r: [-285, -100, -261, -73] }, { id: 'solar3', r: [-315, -63, -291, -36] }, { id: 'solar4', r: [-285, -63, -261, -36] },
  { id: 'brunnen', r: [-250, -100, -236, -82] }, { id: 'becken', r: [-250, -72, -210, -50] },
  // Personal: drei Wohnhöfe mit begrüntem Innenhof
  { id: 'unterkunft1', r: [-182, -98, -159, -84] }, { id: 'unterkunft2', r: [-142, -98, -119, -84] }, { id: 'unterkunft3', r: [-102, -98, -79, -84] },
  { id: 'hof', r: [-182, -72, -79, -34] },
  // Privatbereich
  { id: 'villa', r: [-40, -80, 28, -18] }, { id: 'garage', r: [40, -76, 70, -60] }, { id: 'pools', r: [40, -52, 110, -24] },
];
/** Interne Privatwege der Farm (Asphalt) */
export const FARM_PATHS = [
  { name: 'Farm-Hauptachse', p: [[-325, -115], [140, -115]] },
  { name: 'Gebäudestraße', p: [[-60, -235], [130, -235]] },
  { name: 'Feld-Mittelweg', p: [[-62, -305], [-62, -20]] },
  { name: 'Versorgungsweg', p: [[-195, -115], [-195, -20]] },
];
/** Erweiterungsgrundstücke (echte Größen der 10 Außengelände) in einer Reihe nördlich der Farm (10 m Abstand → gemeinsame Mauer) */
export const PLOTS10 = {
  weinberg: [-320, -362, -272, -320], palmen: [-262, -354, -218, -320], tal: [-208, -356, -164, -320], ost: [-154, -350, -118, -320], kueste: [-108, -336, -54, -320],
  nord: [-44, -350, -20, -320], hafen: [-10, -340, 24, -320], westhang: [34, -340, 68, -320], feigenhof: [78, -340, 108, -320], steinfeld: [118, -364, 140, -320],
};
/** Gemeinsame Außenmauer um Farm und Grundstücke (ein Umriss) mit Toren */
export const ESTATE_WALL = { poly: [[-330, -366], [142, -366], [142, -15], [-330, -15]], gates: [[140, -115], [-60, -15], [-195, -15]] };

// ---------- Reservierte Flächen (max. Ausbau) ----------
export const SITES = {
  // Hauptstadt mit organischen Vierteln (Polygone) – Häuser 2–4 Geschosse
  stadt: { name: 'Hauptstadt Terra Grande', r: [-255, 58, 185, 300] },
  // Industriegebiet Ost (zusammenhängend zwischen Bergfluss und Amazonas)
  industrie: { name: 'Industriegebiet Ost', r: [206, 52, 362, 300] },
  bahnhof: { name: 'Güterbahnhof (Gleisfeld 135 × 45 m)', r: [210, 56, 352, 100], in: 'industrie' },
  lkw: { name: 'Lkw-Terminal (90 × 60 m)', r: [210, 112, 300, 172], in: 'industrie', gate: [210, 140] },
  hallen: { name: 'Lagerhallen & Werkstätten', r: [310, 112, 356, 230], in: 'industrie' },
  vz: { name: 'Versandzentrum (52 × 34 m)', r: [210, 182, 262, 216], in: 'industrie' },
  werkhof: { name: 'Werkhöfe', r: [270, 182, 300, 230], in: 'industrie' },
  hafen: { name: 'Frachthafen (Kai 90 × 60 m + Liegeplätze)', r: [210, 238, 300, 300], in: 'industrie', berth: [[210, 300, 330, 345]] },
  // Westen und Norden
  flughafen: { name: 'Flughafen (Piste 300 m, Terminal, Hangars)', r: [-545, -545, -215, -395], gate: [-330, -395] },
  solar: { name: 'Solarfelder', r: [-540, -330, -425, -200], gate: [-425, -265] },
  safari: { name: 'Safari-Reservat mit Lodges', r: [-550, -190, -435, 55], gate: [-435, 20] },
  freizeitpark: { name: 'Freizeitpark (Riesenrad, Achterbahn)', r: [-385, 72, -268, 190], gate: [-330, 72] },
  staudamm: { name: 'Staudamm, Kraftwerk & Bergsee', r: [-45, -515, 165, -388], gate: [56, -388] },
  winterresort: { name: 'Winterresort (Pisten, Seilbahn)', r: [280, -555, 470, -470] },
  winterdorf: { name: 'Winterdorf (Blockhäuser, Talstation)', r: [230, -462, 330, -405], gate: [260, -405] },
  baumhaus: { name: 'Baumhausimperium am Amazonas', r: [306, -212, 380, -112], gate: [306, -160], dock: [380, -165] },
  jade: { name: 'Jade Palace (Lagunen-Insel)', r: [-236, 381, -184, 401] },
  tempel: { name: 'Tempelanlage', r: [-338, 268, -294, 312] },
  mangroven: { name: 'Stelzenhaus-Dorf', r: [442, 330, 480, 375] },
  luxusinsel: { name: 'Private Luxusinsel (Palast, Lagune, Golf, Yachthafen)', r: [-125, 395, 185, 552] },
};
/** Stadtviertel als organische Flächen */
export const DISTRICTS = [
  { id: 'luxus', name: 'Villenviertel am Hang', poly: [[-252, 62], [-140, 62], [-140, 118], [-252, 118]], col: '#efd5b4' },
  { id: 'wohnen', name: 'Wohnviertel', poly: [[-252, 118], [-140, 118], [-75, 120], [-75, 282], [-252, 282]], col: '#e6c09a' },
  { id: 'geschaeft', name: 'Mercado & Geschäftsstraßen', poly: [[-140, 62], [182, 62], [182, 158], [62, 158], [62, 122], [-140, 118]], col: '#d9a27c' },
  { id: 'zentrum', name: 'Historisches Zentrum mit Zócalo', poly: [[-75, 120], [62, 122], [62, 226], [-75, 226]], col: '#e0b48a' },
  { id: 'hafenviertel', name: 'Altstadt am Hafen', poly: [[-75, 226], [62, 226], [62, 282], [-75, 282]], col: '#e8b890' },
  { id: 'freizeit', name: 'Stadion & Stadtpark', poly: [[66, 162], [182, 162], [182, 284], [66, 284]], col: '#a7c47a' },
  { id: 'promenade', name: 'Strandpromenade', poly: [[-252, 284], [182, 284], [182, 300], [-252, 300]], col: '#f0dcb0' },
];
/** Hauptplätze der Stadt */
export const PLAZAS_T = { zocalo: [-28, 142, 28, 198], mercado: [-58, 232, -32, 252] };
/** Freie Naturflächen zwischen den Großprojekten (dürfen nicht bebaut werden) */
export const NATURE = [
  { name: 'Olivenhain-Hügel West', r: [-420, -390, -340, -170] }, { name: 'Canyonland', r: [-545, -385, -440, -340] },
  { name: 'Bergwald Nord', r: [-200, -510, -60, -395] }, { name: 'Gipfelregion', r: [170, -555, 275, -475] },
  { name: 'Regenwald-Kern', r: [215, -330, 290, -40] }, { name: 'Regenwald Ost', r: [415, -320, 555, 150] },
  { name: 'Hügel zwischen Farm und Stadt', r: [-250, 0, -150, 12] }, { name: 'Savannensaum', r: [-425, -40, -350, 40] },
];

// ---------- Verkehr ----------
/** Bahnhöfe an der Rundstrecke */
export const STATIONS = [
  { id: 'stadt', name: 'Hauptbahnhof Terra Grande', at: [40, 8], kind: 'personen', building: [10, 4, 70, 14] },
  { id: 'gueter', name: 'Güterbahnhof', at: [280, 78], kind: 'gueter' },
  { id: 'farm', name: 'Halt Mega-Farm', at: [-150, 8], kind: 'personen' },
  { id: 'canyon', name: 'Halt Canyon', at: [-414, -150], kind: 'personen' },
  { id: 'berg', name: 'Halt Bergsee', at: [20, -382], kind: 'personen' },
  { id: 'wald', name: 'Halt Regenwald', at: [298, -90], kind: 'personen' },
];
/** Eisenbahn-Rundstrecke (geschlossen) */
export const RAIL_LOOP = [[40, 8], [-150, 8], [-300, 14], [-420, -60], [-412, -250], [-345, -378], [-200, -382], [-60, -382], [40, -382], [160, -378], [180, -358], [270, -260], [298, -100], [325, 0], [352, 56], [352, 74], [215, 74], [200, 30], [150, 22], [100, 8], [40, 8]];   // vor dem Hauptbahnhof gerade (Bahnsteige liegen am Stück)
/** Straßen: Autobahn (hw), Hauptstraße (main), Nebenstraße (side), Feldweg (dirt) */
export const ROADS_T = [
  { t: 'hw', name: 'Autobahn West–Ost', p: [[-560, 72], [-440, 66], [-330, 48], [-150, 40], [40, 38], [150, 38], [200, 40], [360, 40], [400, 40], [560, 34]] },
  { t: 'hw', name: 'Autobahn Nord', p: [[232, 40], [228, -60], [222, -200], [204, -275], [208, -340], [260, -405]] },
  { t: 'main', name: 'Farmzufahrt Ost', p: [[225, -115], [140, -115], [48, -130]] },
  { t: 'main', name: 'Farmzufahrt Süd', p: [[-60, -100], [-60, 40]] },
  { t: 'main', name: 'Wüstenstraße', p: [[-330, 48], [-365, -40], [-378, -200], [-362, -300], [-330, -395]] },
  { t: 'main', name: 'Safari-Zufahrt', p: [[-342, 20], [-435, 20]] },
  { t: 'main', name: 'Solarzufahrt', p: [[-368, -265], [-425, -265]] },
  { t: 'main', name: 'Freizeitpark-Zufahrt', p: [[-330, 48], [-330, 72]] },
  { t: 'main', name: 'Staudammstraße', p: [[205, -290], [175, -300], [152, -364], [138, -368], [56, -372], [56, -386]] },   // quert die Bahn rechtwinklig, endet vor dem Tosbecken
  { t: 'main', name: 'Regenwaldstraße', p: [[226, -140], [290, -150], [306, -160]] },
  { t: 'main', name: 'Industriestraße', p: [[205, 106], [305, 106], [305, 236], [205, 236], [205, 106]] },
  { t: 'main', name: 'Hafenkai', p: [[205, 236], [205, 300]] },
  { t: 'main', name: 'Deltastraße', p: [[400, 40], [420, 150], [470, 270], [462, 328]] },
  { t: 'main', name: 'Stadt-Hauptstraße', p: [[-60, 40], [-40, 58], [0, 72]] },
  { t: 'main', name: 'Küstenstraße', p: [[-250, 300], [-60, 296], [100, 292], [180, 290], [205, 290]] },
  { t: 'side', name: 'Tempelweg', p: [[-250, 300], [-294, 300]] },
  { t: 'side', name: 'Fußweg zum Bahnhalt', p: [[-195, -15], [-160, 0]] },
];
/** Geplante Kreuzungsbauwerke (aus der automatischen Prüfung, siehe planCheck) */
// Stadtstraßen der Hauptstadt: Avenidas (Boulevards mit Palmen), Straßen unterschiedlicher Abstände und schmale Gassen.
// Blöcke werden dadurch unterschiedlich groß; der Zócalo und das Stadion bleiben frei.
{ const S = (t, p) => ROADS_T.push({ t, name: t === 'avenue' ? 'Avenida' : t === 'gasse' ? 'Gasse' : t === 'calle' ? 'Calle' : 'Stadtstraße', p });
  S('avenue', [[0, 72], [0, 142]]); S('avenue', [[0, 198], [0, 286]]);                                   // Avenida Central (teilt sich am Zócalo)
  S('avenue', [[-250, 165], [-30, 165]]);                                                                  // Avenida del Sol nach Westen
  for (const [x, z0, z1] of [[-220, 120, 286], [-175, 64, 286], [-130, 64, 286], [-95, 120, 286], [-60, 64, 286], [62, 64, 286], [110, 64, 160], [150, 64, 160]]) S('city', [[x, z0], [x, z1]]);
  for (const [z, x0, x1] of [[80, -252, 182], [120, -252, 182], [226, -252, 62], [258, -252, 62], [160, 62, 182]]) S('city', [[x0, z], [x1, z]]);
  // Altstadtkern: schmale Calles (7 m mit schmalen Gehwegen)
  for (const [x, z0, z1] of [[-30, 100, 286], [30, 100, 286]]) S('calle', [[x, z0], [x, z1]]);
  for (const [z, x0, x1] of [[142, -60, 62], [198, -95, 62]]) S('calle', [[x0, z], [x1, z]]);
  for (const [a, b] of [[[-75, 172], [-60, 182]], [[-15, 228], [-15, 284]], [[-60, 270], [30, 270]], [[-200, 226], [-200, 258]], [[-152, 172], [-152, 222]]]) S('gasse', [a, b]);
}
export const FERRIES = [
  { name: 'Fähre Luxusinsel', from: [0, 318], to: [10, 395] },
  { name: 'Fähre Karibik', from: [300, 345], to: [335, 440] },
  { name: 'Fähre Vulkaninsel', from: [-405, 342], to: [-440, 420] },
  { name: 'Boot Lagune', from: [-250, 318], to: [-250, 346] },
];

// ---------- Prüfung: Überschneidungen und Kreuzungen ----------
const segX = (a, b, c, d) => {   // Schnittpunkt zweier Strecken oder null
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t > 0.001 && t < 0.999 && u > 0.001 && u < 0.999 ? [a[0] + r[0] * t, a[1] + r[1] * t] : null;
};
const crossLines = (P, Q) => { const out = []; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < Q.length - 1; j++) { const x = segX(P[i], P[i + 1], Q[j], Q[j + 1]); if (x) out.push(x.map(Math.round)); } return out; };
const segInRect = (a, b, [x0, z0, x1, z1], pad = 0) => { for (let k = 1; k < 20; k++) { const t = k / 20, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad) return true; } return false; };
const lineInRect = (P, r, pad) => P.some((p, i) => i < P.length - 1 && segInRect(p, P[i + 1], r, pad));
/** Alle Kreuzungen (Brücken, Bahnübergänge, Überführungen) und alle Konflikte */
export function planCheck() {
  const cross = [], conflicts = [];
  const rail = RAIL_LOOP, rivers = RIVERS;
  for (const R of rivers) for (const x of crossLines(rail, R.p)) cross.push({ kind: 'Bahnbrücke', at: x, over: R.name });
  for (const r of ROADS_T) {
    for (const x of crossLines(r.p, rail)) cross.push({ kind: r.t === 'hw' ? 'Autobahnbrücke über die Bahn' : r.railBridge ? 'Straßenbrücke über die Gleise' : 'Bahnübergang', at: x, over: r.name });
    for (const R of rivers) for (const x of crossLines(r.p, R.p)) cross.push({ kind: 'Straßenbrücke', at: x, over: `${r.name} über ${R.name}` });
  }
  const hw = ROADS_T.filter((r) => r.t === 'hw');
  for (const r of ROADS_T) if (r.t !== 'hw') for (const h of hw) for (const x of crossLines(r.p, h.p)) { const end = [r.p[0], r.p[r.p.length - 1]].some((e) => Math.hypot(e[0] - x[0], e[1] - x[1]) < 5); cross.push({ kind: end ? 'Autobahnanschluss' : 'Überführung (Autobahn)', at: x, over: `${r.name} × ${h.name}` }); }
  // Flächen untereinander (ohne enthaltene Teilflächen)
  const top = Object.entries(SITES).filter(([, s]) => !s.in).map(([k, s]) => [k, s.r]);
  top.push(['farm', [...FARM10.r.slice(0, 1), -366, ...FARM10.r.slice(2)]]);
  for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) { const [a, A] = top[i], [b, B] = top[j]; if (Math.min(A[2], B[2]) - Math.max(A[0], B[0]) > -5 && Math.min(A[3], B[3]) - Math.max(A[1], B[1]) > -5) conflicts.push(`Flächen zu nah/überlappend: ${a} × ${b}`); }
  // Bahn durch Flächen (außer Bahnhöfe)
  for (const [k, r] of top) if (k !== 'industrie' && lineInRect(rail, r, 3)) conflicts.push(`Bahn durch Fläche ${k}`);
  // Straßen durch fremde Flächen (Zufahrten enden am Rand: Toleranz 1 m)
  for (const rd of ROADS_T) for (const [k, r] of top) {
    if ((k === 'farm' && rd.name.startsWith('Farmzufahrt')) || (k === 'industrie' && rd.name.startsWith('Industrie')) || (k === 'industrie' && rd.name === 'Hafenkai') || (k === 'stadt' && ['Stadt-Hauptstraße', 'Küstenstraße', 'Farmzufahrt Süd', 'Tempelweg', 'Stadtstraße', 'Avenida', 'Gasse', 'Calle'].includes(rd.name))) continue;
    if (lineInRect(rd.p, [r[0] + 1, r[1] + 1, r[2] - 1, r[3] - 1], 0)) conflicts.push(`${rd.name} durch Fläche ${k}`);
  }
  // Flüsse durch Flächen
  for (const R of rivers) for (const [k, r] of top) if (!(k === 'staudamm' && R.id === 'bergfluss') && lineInRect(R.p, r, R.w / 2)) conflicts.push(`${R.name} durch Fläche ${k}`);
  // Mega-Farm: Gebäude untereinander (mind. 4 m Abstand), gegen interne Wege (6 m breit), Felder gegen Wege
  const B = FARM_BUILDINGS, F = fieldRects10().map((f) => ({ id: f.key, r: [f.x - f.w / 2, f.z - f.d / 2, f.x + f.w / 2, f.z + f.d / 2] }));
  const near = (A, C, g) => Math.min(A[2], C[2]) - Math.max(A[0], C[0]) > -g && Math.min(A[3], C[3]) - Math.max(A[1], C[1]) > -g;
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (B[i].id !== 'hof' && B[j].id !== 'hof' && near(B[i].r, B[j].r, 4)) conflicts.push(`Farm: ${B[i].id} zu nah an ${B[j].id}`);
  for (const P of FARM_PATHS) for (const b of [...B, ...F]) if (lineInRect(P.p, b.r, 3)) conflicts.push(`Farm: ${P.name} durch ${b.id}`);
  const FR = FARM10.r;
  for (const b of [...B, ...F]) if (b.r[0] < FR[0] || b.r[1] < FR[1] || b.r[2] > FR[2] || b.r[3] > FR[3]) conflicts.push(`Farm: ${b.id} außerhalb der Farm`);
  const pl = Object.entries(PLOTS10);
  for (let i = 0; i < pl.length; i++) { if (pl[i][1][3] > FR[1] - 8) conflicts.push(`Grundstück ${pl[i][0]} zu nah an der Farm`); for (let j = i + 1; j < pl.length; j++) if (near(pl[i][1], pl[j][1], 4)) conflicts.push(`Grundstücke ${pl[i][0]} × ${pl[j][0]}`); }
  return { cross, conflicts };
}
// ---------- Großprojekte (Phase 3): Fokus für die Kamera, eingeebnete Bauflächen, vegetationsfreie Zonen ----------
export const GP_SITES = {
  luxusinsel: { focus: [30, 455] },
  safari: { focus: [-490, 10] },
  freizeitpark: { focus: [-328, 135] },
  staudamm: { focus: [64, -398] },
  winterresort: { focus: [310, -455] },
  baumhaus: { focus: [348, -158] },
  jade: { focus: [-208, 392] },
  flughafen: { focus: [-340, -450] },
};
/** Zusätzliche ebene Bauflächen (Plan, feste Höhe) */
export const GP_FLATS = [
  { k: 'palast', r: [-14, 420, 66, 504], y: 4 },
  { k: 'stadion', r: [68, 166, 186, 286], y: 3.5, e: 5 },   // Stadion & Sportviertel: ebene Fläche, kurzer Übergang (Fluss im Osten)
  { k: 'wasserloch1', r: [-510, -4, -480, 12], y: 2 }, { k: 'wasserloch2', r: [-510, -131, -470, -109], y: 2 },
];
/** In diesen Flächen wächst kein Zufallswald (die Anlagen pflanzen ihre eigenen Gärten) */
export const GP_ZONES = [
  [-20, 392, 120, 520],      // Palast, Ehrenhof, Parterre, Pools, Orangerie
  [-110, 430, -40, 515],     // Gästevillen am Weststrand
  [-110, 505, 120, 552],     // Golfplatz
  [120, 410, 200, 500],      // Yachthafen, Helipad, Autogalerie
  [-540, 14, -460, 62],      // Safari: Lodge und Rundhütten
  [-514, -8, -454, 14],      // Safari: Camp und erstes Wasserloch
  [-514, -134, -460, -104],  // Safari: großes Wasserloch und Beobachtungshütte
  [-528, 10, -512, 30],      // Safari: Restaurant-Pavillon
  [-12, -412, 116, -386],    // Staudamm, Kraftwerk, Umspannwerk
  [236, -476, 336, -404],    // Winterdorf, Hotel, Talstation
  [-548, -548, -212, -384],  // Flughafen mit Bahnhalt
  [314, -500, 412, -448],    // Seilbahn, Pisten, Gipfelrestaurant
];
export const inGPZone = (px, pz, pad = 0) => GP_ZONES.some(([a, b, c, d]) => px > a - pad && px < c + pad && pz > b - pad && pz < d + pad);
