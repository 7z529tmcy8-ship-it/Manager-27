// Welt 10 „Terra Grande“ – Masterplan (Phase 1). Alle Koordinaten in Metern, Karte 1.120 × 1.120 m
// (x −560…560 nach Osten, z −560…560 nach Süden). Norden = oben = −z.
// Hier stehen alle Regionen, reservierten Bauflächen (in maximaler Ausbaustufe), Straßen, Bahn und Fähren.
// Spätere Phasen bauen nur noch auf diese Flächen – keine Umbauten der Grundordnung.

export const TG = { HALF: 560, coastZ: 300 };

/** Landschaften (grobe Ausdehnung; Übergänge werden im Gelände weich gemischt) */
export const REGIONS = [
  { id: 'russland', name: 'Schneegebirge (Russland)', poly: [[-200, -560], [560, -560], [560, -300], [180, -290], [-60, -320], [-200, -380]], col: '#dfe7ee' },
  { id: 'wueste', name: 'Wüste & Canyons', poly: [[-560, -560], [-200, -560], [-200, -380], [-260, -200], [-280, 0], [-560, 0]], col: '#e3c48c' },
  { id: 'safari', name: 'Savanne (Safari)', poly: [[-560, 0], [-280, 0], [-260, 200], [-560, 210]], col: '#c9b46a' },
  { id: 'marokko', name: 'Mediterrane Hügel (Marokko)', poly: [[-260, -200], [-200, -380], [-60, -320], [180, -290], [190, 100], [-260, 110], [-280, 0]], col: '#9fb86a' },
  { id: 'amazonas', name: 'Regenwald (Amazonas)', poly: [[180, -290], [560, -300], [560, 220], [330, 230], [190, 100]], col: '#2f7a34' },
  { id: 'florida', name: 'Mangrovendelta (Florida)', poly: [[330, 230], [560, 220], [560, 420], [330, 380]], col: '#6f9a56' },
  { id: 'mexiko', name: 'Küstenstadt (Mexiko)', poly: [[-260, 110], [190, 100], [330, 230], [330, 300], [-260, 300]], col: '#d8a074' },
  { id: 'thai', name: 'Kalkfelsen-Lagune (Thailand)', poly: [[-300, 300], [-130, 300], [-130, 430], [-300, 430]], col: '#5fae8c' },
  { id: 'tropen', name: 'Vulkaninsel (Tropen)', poly: [[-520, 380], [-330, 380], [-330, 540], [-520, 540]], col: '#3e9a44' },
  { id: 'karibik', name: 'Inselgruppe (Karibik)', poly: [[200, 430], [540, 430], [540, 550], [200, 550]], col: '#f2e6c0' },
];

/**
 * Reservierte Bauflächen in maximaler Ausbaustufe [x0, z0, x1, z1]. y = geplante Geländehöhe (eingeebnet).
 * gate = Haupteinfahrt (Straßenanschluss).
 */
export const SITES = {
  // Mega-Farm (320 × 300 m) und ihre Bereiche
  farm: { name: 'Mega-Farm', r: [-240, -270, 80, 30], y: 6, gate: [80, -120] },
  felder: { name: 'Feldbereich (100 Felder)', r: [-240, -270, -40, -60], in: 'farm' },
  gebaeude: { name: 'Produktionsgebäude', r: [-30, -270, 80, -150], in: 'farm' },
  fahrzeuge: { name: 'Fahrzeughof & Werkstätten', r: [-30, -140, 80, -70], in: 'farm' },
  versorgung: { name: 'Solar & Wasser', r: [-240, -50, -120, 30], in: 'farm' },
  personal: { name: 'Mitarbeiter-Wohnhöfe', r: [-110, -50, -30, 30], in: 'farm' },
  privat: { name: 'Villa, Pools, Garage', r: [-20, -60, 80, 30], in: 'farm' },
  // Erweiterungsgrundstücke rund um die Farm (Außengelände)
  plots: { name: 'Erweiterungsgrundstücke', list: [[-300, -270, -262, -210], [-300, -200, -262, -140], [-300, -130, -262, -70], [-300, -60, -262, 0], [-240, -318, -170, -282], [-160, -318, -90, -282], [-80, -318, -10, -282], [0, -318, 70, -282], [-240, 42, -170, 80], [-160, 42, -90, 80], [135, -270, 175, -200], [135, -60, 175, 0]] },
  // Stadt
  stadt: { name: 'Hauptstadt (Küste)', r: [-240, 130, 180, 300] },
  zentrum: { name: 'Historisches Zentrum', r: [-30, 170, 80, 240], in: 'stadt' },
  wohnen: { name: 'Wohnviertel', r: [-240, 150, -40, 250], in: 'stadt' },
  geschaeft: { name: 'Geschäftsviertel', r: [90, 140, 180, 220], in: 'stadt' },
  strand: { name: 'Strandpromenade, Nachtclub, Marina', r: [-150, 262, 120, 300], in: 'stadt' },
  freizeitviertel: { name: 'Stadtpark & Stadion', r: [90, 225, 180, 290], in: 'stadt' },
  luxusviertel: { name: 'Villenviertel am Hang', r: [-240, 130, -120, 150], in: 'stadt' },
  industrie: { name: 'Industrieviertel', r: [205, 125, 330, 220] },
  // Große Anlagen
  hafen: { name: 'Frachthafen', r: [200, 300, 330, 380], gate: [240, 300] },
  bahnhof: { name: 'Güterbahnhof', r: [205, 55, 330, 102], gate: [240, 102] },
  lkw: { name: 'Lkw-Terminal', r: [-380, 215, -270, 290], gate: [-325, 215] },
  flughafen: { name: 'Flughafen', r: [-560, 225, -400, 330], gate: [-410, 225] },
  freizeitpark: { name: 'Freizeitpark', r: [-370, 90, -270, 200], gate: [-270, 140] },
  safari: { name: 'Safari-Reservat', r: [-550, -10, -390, 200], gate: [-390, 100] },
  winterresort: { name: 'Winterresort', r: [250, -520, 420, -400], gate: [300, -400] },
  staudamm: { name: 'Staudamm & Bergsee', r: [-40, -470, 160, -340], gate: [60, -340] },
  baumhaus: { name: 'Baumhausimperium', r: [320, -170, 420, -70], gate: [320, -120] },
  luxusinsel: { name: 'Private Luxusinsel', r: [-90, 410, 150, 545] },
  jade: { name: 'Jade Palace (Lagune)', r: [-250, 350, -170, 420] },
  solar: { name: 'Solarfelder (Wüste)', r: [-500, -290, -360, -180], gate: [-360, -235] },
  winterdorf: { name: 'Winterdorf', r: [170, -370, 270, -300] },
  mangroven: { name: 'Stelzenhaus-Dorf (Florida)', r: [470, 300, 550, 380] },
  tempel: { name: 'Tempel (Thailand)', r: [-300, 310, -260, 350] },
};

/** Personen- und Güterbahnhöfe an der Rundstrecke */
export const STATIONS = [
  { id: 'stadt', name: 'Hauptbahnhof Terra Grande', at: [60, 112], kind: 'personen' },
  { id: 'gueter', name: 'Güterbahnhof', at: [265, 80], kind: 'gueter' },
  { id: 'farm', name: 'Halt Mega-Farm', at: [-160, 100], kind: 'personen' },
  { id: 'wueste', name: 'Halt Canyon', at: [-430, -120], kind: 'personen' },
  { id: 'berg', name: 'Halt Bergsee', at: [60, -320], kind: 'personen' },
  { id: 'wald', name: 'Halt Regenwald', at: [300, -20], kind: 'personen' },
];

/** Eisenbahn-Rundstrecke (geschlossen). Brücken/Tunnel als Abschnitte markiert. */
export const RAIL_LOOP = [[60, 112], [-160, 100], [-330, 60], [-430, -120], [-380, -300], [-200, -330], [60, -320], [230, -280], [300, -120], [300, -20], [330, 40], [280, 80], [150, 92], [60, 112]];
export const RAIL_SPECIAL = [
  { kind: 'tunnel', from: [-200, -330], to: [-60, -325], name: 'Bergtunnel Nord' },
  { kind: 'bridge', from: [160, -300], to: [215, -288], name: 'Bergflussbrücke' },
  { kind: 'bridge', from: [215, 86], to: [172, 90], name: 'Stadtflussbrücke' },
  { kind: 'bridge', from: [-430, -120], to: [-418, -175], name: 'Canyon-Viadukt' },
  { kind: 'tunnel', from: [-420, -190], to: [-400, -260], name: 'Canyon-Tunnel' },
];

/** Straßen: Autobahn (hw), Hauptstraße (main), Nebenstraße (side), Feldweg (dirt) */
export const ROADS_T = [
  { t: 'hw', name: 'Autobahn Ost–West', p: [[-560, 205], [-400, 205], [-270, 120], [-100, 118], [100, 122], [190, 115], [330, 150], [560, 160]] },
  { t: 'hw', name: 'Autobahn Nord', p: [[100, 122], [110, 40], [100, -120], [80, -290], [180, -330], [300, -400]] },
  { t: 'main', name: 'Farmstraße', p: [[100, -120], [80, -120]] },
  { t: 'main', name: 'Wüstenstraße', p: [[-270, 120], [-340, -50], [-360, -235], [-300, -380]] },
  { t: 'main', name: 'Regenwaldstraße', p: [[330, 150], [320, -120], [330, -260]] },
  { t: 'main', name: 'Hafenstraße', p: [[215, 120], [240, 220], [240, 300]] },
  { t: 'main', name: 'Deltastraße', p: [[330, 150], [440, 250], [490, 300]] },
  { t: 'main', name: 'Flughafenstraße', p: [[-400, 205], [-410, 225]] },
  { t: 'main', name: 'Lkw-Terminal-Zufahrt', p: [[-325, 205], [-325, 215]] },
  { t: 'main', name: 'Staudammstraße', p: [[80, -290], [60, -340]] },
  { t: 'side', name: 'Küstenstraße West', p: [[-240, 290], [-280, 330], [-260, 360]] },
  { t: 'side', name: 'Freizeitpark-Zufahrt', p: [[-270, 120], [-270, 140]] },
  { t: 'side', name: 'Safari-Zufahrt', p: [[-340, -50], [-390, 100]] },
  { t: 'dirt', name: 'Feldweg West', p: [[-255, -300], [-255, 30], [-240, 30]] },
  { t: 'dirt', name: 'Feldweg Nord', p: [[-255, -276], [80, -276]] },
];

/** Flüsse und Seen: Bergfluss vom Staudamm durch die Mitte zur Küste, Amazonas von Nordost ins Delta */
export const RIVERS = [
  { name: 'Bergfluss', w: 8, p: [[60, -336], [150, -318], [195, -260], [195, 0], [192, 120], [190, 300]] },
  { name: 'Amazonas', w: 22, p: [[500, -560], [470, -320], [390, -120], [370, 60], [420, 260], [470, 420]] },
];
export const LAKES = [{ name: 'Bergsee', x: 60, z: -410, rx: 80, rz: 45 }, { name: 'Jade-Lagune', x: -210, z: 385, rx: 60, rz: 40 }];
export const COAST = [[-560, 340], [-300, 330], [-150, 302], [190, 302], [330, 300], [560, 420]];   // Südküste (Meer südlich davon)

/** Fährverbindungen zu den Inseln (Fährterminals an beiden Enden) */
export const FERRIES = [
  { name: 'Fähre Luxusinsel', from: [20, 300], to: [20, 415] },
  { name: 'Fähre Karibik', from: [300, 380], to: [330, 440] },
  { name: 'Fähre Vulkaninsel', from: [-300, 360], to: [-340, 420] },
];
