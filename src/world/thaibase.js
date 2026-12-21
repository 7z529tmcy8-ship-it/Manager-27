// Koh Sawan (Welt 9): thailändische Versionen der Hofgebäude. Gleiche Plätze und Stufen wie überall,
// aber als Holz- und Steinbauten mit steilen, gestuften Dächern, Veranden und Höfen.
// Jedes Gebäude bleibt in seinem Bauplatz (lot). Wachstum über die Stufen: größer, dann Veranda, Nebenbau,
// zweistufiges Dach, Hof mit Lotusbecken, Galerie und Gartenpavillon – keine Türme, Schornsteine, Antennen oder Neon.
// Koordinaten in Metern (vor der Verschiebung durch setShift), y = Unterkante.
import * as M from './models.js';

const STONE = 0xb5ad96, STONE2 = 0xa39b84, TEAK = 0x94704b, DARK = 0x4e3624, WHITE = 0xf1ead8, CREAM = 0xe9dfc6;
const ROOF = 0xa65e3c, ROOF2 = 0x8c4a30, GREENT = 0x3f6a4a, GOLD = 0xc9a24a, WATER = 0x6fb8a8, LOTUS = 0xe9a0b4, LEAF = 0x4f7f3a;
const GLASSW = 0x2a2420;

/** Bauplätze (Basis-Koordinaten): Mitte, Breite (x), Tiefe (z), f = +1 Front nach +z (zur Hauptstraße), −1 nach −z */
export const THAI_LOTS = {
  haus: { cx: -44.4, cz: -34.7, W: 34, D: 26, f: 1 },
  lager: { cx: -51.4, cz: -10.6, W: 19, D: 19.4, f: 1 },
  trockner: { cx: -52.2, cz: 16.8, W: 14.6, D: 15.2, f: -1 },
  werkstatt: { cx: -40.5, cz: 27.5, W: 17.8, D: 15, f: -1 },
  unterkunft: { cx: -42.9, cz: -47.9, W: 22, D: 13.4, f: 1 },
  bewaesserung: { cx: -58.1, cz: -49.8, W: 16.2, D: 9, f: 1 },
  presse: { cx: -37.6, cz: 11.4, W: 9.2, D: 15.4, f: -1 },
};

/** Lokaler Rahmen eines Bauplatzes: lx nach rechts, lz zur Front */
export function frame(b, lot, Y) {
  const { cx, cz, f } = lot;
  const X = (lx) => cx + lx, Z = (lz) => cz + f * lz;
  return {
    Y,
    box: (lx, y, lz, w, h, d, col, mat = 'm', opt) => b.boxM(X(lx), y, Z(lz), w, h, d, col, mat, opt ? { ...opt, tilt: (opt.tilt ?? 0) * f } : undefined),
    at: (lx, y, lz, rot = 0) => b.at(X(lx), y, Z(lz), f > 0 ? rot : Math.PI - rot),
    reset: () => b.at(0, 0, 0, 0, 1),
  };
}

/**
 * Thai-Halle: Steinsockel, Wände oder offene Pfosten, Fenster mit Läden, umlaufendes Vordach und steiles Giebeldach
 * (First entlang x). o: wall, open, floors, tiers (2 = gestuftes Dach), lux (goldene Giebelzierden), porch (Veranda vorn)
 */
export function hall(F, lx, lz, w, d, o = {}) {
  const Y = F.Y, pl = o.plinth ?? 0.45, fl = o.floors ?? 1, H = (o.h ?? 3.1) * fl, y0 = Y + pl, top = y0 + H;
  const wall = o.wall ?? CREAM, roof = o.roof ?? ROOF, trim = o.lux ? GOLD : DARK;
  F.box(lx, Y, lz, w + 0.7, pl, d + 0.7, o.lux ? STONE : STONE2);
  if (o.open) {   // Sala: nur Pfosten und Brüstung
    for (let x = -w / 2; x <= w / 2 + 0.01; x += Math.max(1.6, w / Math.round(w / 2.2))) for (const z of [-d / 2, d / 2]) F.box(lx + x, y0, lz + z, 0.3, H, 0.3, DARK);
    for (const z of [-d / 2, d / 2]) F.box(lx, y0 + 0.5, lz + z, w, 0.12, 0.12, TEAK);
    F.box(lx, y0, lz, w, 0.12, d, TEAK);
  } else {
    F.box(lx, y0, lz, w, H, d, wall);
    for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) F.box(lx + x, y0, lz + z, 0.32, H, 0.32, DARK);
    for (let k = 1; k < fl; k++) F.box(lx, y0 + k * (H / fl) - 0.15, lz, w + 0.12, 0.25, d + 0.12, DARK);
    F.box(lx, top - 0.25, lz, w + 0.12, 0.25, d + 0.12, DARK);
    // Fenster mit Holzläden (Front und Seiten), Tür
    const n = Math.max(1, Math.floor(w / 2.3));
    for (let k2 = 0; k2 < fl; k2++) for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * w / n; if (k2 === 0 && Math.abs(x - (o.door ?? 0)) < 1) continue;
      const y = y0 + k2 * (H / fl) + 1.0;
      F.box(lx + x, y, lz + d / 2 + 0.03, 0.75, 1.05, 0.06, GLASSW, 'w');
      F.box(lx + x - 0.55, y, lz + d / 2 + 0.06, 0.32, 1.05, 0.06, TEAK); F.box(lx + x + 0.55, y, lz + d / 2 + 0.06, 0.32, 1.05, 0.06, TEAK);
    }
    for (const sx of [-1, 1]) for (let i = 0; i < Math.max(1, Math.floor(d / 2.6)); i++) F.box(lx + sx * (w / 2 + 0.03), y0 + 1, lz - d / 2 + (i + 0.5) * d / Math.max(1, Math.floor(d / 2.6)), 0.06, 1.05, 0.75, GLASSW, 'w');
    if (!o.noDoor) F.box(lx + (o.door ?? 0), y0, lz + d / 2 + 0.05, o.doorW ?? 1.2, Math.min(2.3, H / fl - 0.5), 0.08, DARK);
  }
  // Veranda vorn mit eigenem Pultdach
  if (o.porch) {
    const pd = o.porch;
    F.box(lx, Y, lz + d / 2 + pd / 2 + 0.3, w, pl + 0.05, pd, TEAK);
    for (let x = -w / 2 + 0.3; x <= w / 2 - 0.29; x += Math.max(1.8, (w - 0.6) / Math.round((w - 0.6) / 2.4))) F.box(lx + x, y0, lz + d / 2 + pd + 0.15, 0.25, H / fl - 0.2, 0.25, DARK);
    F.box(lx, y0 + 0.7, lz + d / 2 + pd + 0.15, w - 0.4, 0.1, 0.1, TEAK);
    F.box(lx, y0 + H / fl - 0.25, lz + d / 2 + pd / 2 + 0.25, w + 0.5, 0.18, pd + 0.6, roof, 'm', { tilt: -0.22 });
  }
  return roofOn(F, lx, lz, w, d, top, { ...o, roof, trim });
}
/** Gestuftes Thai-Dach (First entlang x): Vordach rundum, steiler Giebel, optional zweite, höhere Stufe in der Mitte */
export function roofOn(F, lx, lz, w, d, top, o) {
  const roof = o.roof ?? ROOF, a = o.pitch ?? 0.82, ov = 0.45, trim = o.trim ?? DARK;
  // umlaufendes Vordach (flacher)
  for (const s of [1, -1]) {
    F.box(lx, top - 0.35, lz + s * (d / 2 + 0.55), w + 2.1, 0.16, 1.35, ROOF2, 'm', { tilt: s * 0.34 });
    F.box(lx + s * (w / 2 + 0.55), top - 0.35, lz, 1.35, 0.16, d + 0.5, ROOF2);
  }
  const gab = (len, y, col) => {
    const span = d / 2 + ov, L = span / Math.cos(a), rise = (d / 2) * Math.tan(a), yc = y + (rise - ov * Math.tan(a)) / 2;
    for (const s of [1, -1]) F.box(lx, yc, lz + s * span / 2, len, 0.2, L, col, 'm', { tilt: s * a });
    // Giebeldreiecke (Stufen) an beiden Enden + Zierleiste
    const n = Math.max(3, Math.round(rise / 0.35));
    for (let i = 0; i < n; i++) { const dd = d * (1 - (i + 0.5) / n); for (const sx of [-1, 1]) F.box(lx + sx * (len / 2 - 0.2), y + i * rise / n, lz, 0.18, rise / n + 0.02, dd, o.lux ? WHITE : TEAK); }
    F.box(lx, y + rise - 0.05, lz, len + 0.5, 0.22, 0.35, darkC(col));
    // Giebelzierden (Chofa): hochgebogene Spitzen an den Firstenden, Haken an den Traufenden
    for (const sx of [-1, 1]) {
      F.box(lx + sx * (len / 2 + 0.25), y + rise, lz, 0.18, 0.9, 0.18, trim, 'm', { tilt: 0 });
      F.box(lx + sx * (len / 2 + 0.38), y + rise + 0.75, lz, 0.32, 0.18, 0.18, trim);
      for (const s of [1, -1]) F.box(lx + sx * (len / 2 + 0.2), y - 0.05, lz + s * (d / 2 + ov - 0.1), 0.16, 0.45, 0.16, trim);
    }
    return rise;
  };
  let rise = gab(w + 0.2, top, roof);
  if (o.tiers >= 2 && w > 4) rise = Math.max(rise, gab(w * 0.58, top + 0.75, o.lux ? GREENT : roof) + 0.75);   // höhere Mittelstufe
  return top + rise;
}
const darkC = (c) => M.darker(c, 0.7);

/** Lotusbecken mit Steinrand */
export function lotusPond(F, lx, lz, w, d) {
  const Y = F.Y;
  F.box(lx, Y, lz, w + 0.6, 0.45, d + 0.6, STONE);
  F.box(lx, Y + 0.05, lz, w, 0.42, d, WATER);
  for (let k = 0; k < Math.round(w * d / 3); k++) { const px = lx + ((k * 0.618) % 1 - 0.5) * (w - 0.6), pz = lz + ((k * 0.382 + 0.3) % 1 - 0.5) * (d - 0.6); F.box(px, Y + 0.48, pz, 0.5, 0.05, 0.5, LEAF); if (k % 3 === 0) F.box(px, Y + 0.52, pz, 0.2, 0.2, 0.2, LOTUS); }
}
/** Kübel mit Pflanze */
export function planter(F, lx, lz) {
  const Y = F.Y; F.box(lx, Y, lz, 0.8, 0.6, 0.8, STONE2); F.box(lx, Y + 0.6, lz, 0.75, 0.7, 0.75, LEAF); F.box(lx + 0.15, Y + 1.25, lz, 0.25, 0.2, 0.25, LOTUS);
}
/** Gartenpavillon (Sala) mit gestuftem Dach */
export function pavilion(F, lx, lz, s, lux) { return hall(F, lx, lz, s, s, { open: true, h: 2.6, tiers: 1, lux, pitch: 0.9, plinth: 0.35 }); }
/** Überdachter Gang (Galerie) entlang x */
function gallery(F, lx, lz, len) {
  const Y = F.Y;
  F.box(lx, Y, lz, len, 0.3, 1.8, STONE2);
  for (let x = -len / 2 + 0.3; x <= len / 2 - 0.29; x += 1.9) for (const z of [-0.75, 0.75]) F.box(lx + x, Y + 0.3, lz + z, 0.2, 2.3, 0.2, DARK);
  for (const s of [1, -1]) F.box(lx, Y + 2.6 + 0.2, lz + s * 0.55, len + 0.4, 0.14, 1.35, ROOF, 'm', { tilt: s * 0.5 });
  F.box(lx, Y + 3.1, lz, len + 0.4, 0.15, 0.25, ROOF2);
}
/** Kistenstapel */
function crates(F, lx, lz, n) { for (let k = 0; k < n; k++) F.box(lx + (k % 3) * 1.05 - 1.05, F.Y + Math.floor(k / 3) % 2 * 0.9, lz + Math.floor(k / 6) * 1.05, 0.95, 0.88, 0.95, k % 2 ? 0xa8805a : 0x9a7450); }

/**
 * Zeichnet ein Hofgebäude im Thai-Stil in seinen Bauplatz. Gibt die Maße zurück (für Abstandsprüfung).
 * L = Ausbaustufe (0–30). Stufen 26–30 gibt es nur auf Koh Sawan.
 */
export function thaiBuilding(b, id, Y, L) {
  const lot = THAI_LOTS[id]; if (!lot) return null;
  const F = frame(b, lot, Y), W = lot.W, D = lot.D, lux = L >= 30, tier = L >= 16 ? 2 : 1;
  const g = (lo, hi, t0, t1) => lo + (hi - lo) * Math.max(0, Math.min(1, (L - t0) / (t1 - t0)));   // wächst zwischen zwei Stufen
  const backZ = (d) => -D / 2 + d / 2 + 0.6;
  const wallC = L >= 21 ? WHITE : L >= 9 ? CREAM : TEAK;
  const common = (mainW, mainD, mainZ, o = {}) => {
    // Gemeinsames Wachstum ab Stufe 9: Kübel, Hofpflaster, 26–30 Veranda, Flügel, Lotusbecken, Galerie, Pavillon
    const frontZ = mainZ + mainD / 2, yardD = D / 2 - frontZ - 0.6;
    if (L >= 9 && yardD > 1.5) F.box(0, Y + 0.01, frontZ + yardD / 2 + 0.3, Math.min(W - 1, mainW + 2), 0.06, yardD, L >= 21 ? 0xd8ccb0 : 0xc9b48e);
    if (L >= 12 && yardD > 2 && o.planters !== false) for (const sx of [-1, 1]) planter(F, sx * (Math.min(W - 1, mainW + 2) / 2 - 0.6), D / 2 - 1);
    if (L >= 28 && yardD > 3 && o.pond !== false) lotusPond(F, -mainW / 4, frontZ + yardD / 2 + 0.3, Math.min(mainW / 2.4, 5), Math.min(yardD - 1.4, 2.6));
    if (L >= 29 && yardD > 3 && o.pav !== false) pavilion(F, mainW / 4 + 0.6, frontZ + yardD / 2 + 0.3, Math.min(2.6, yardD - 0.8), lux);
  };
  switch (id) {
    case 'lager': {   // Reisspeicher → Lagerhalle aus Teak → zweiflügeliges Lagerhaus mit Galerie
      if (L === 0) { hall(F, 0, backZ(4), 6, 4, { open: true, h: 2.4 }); crates(F, 0, backZ(4) - 0.5, 4); return { w: 6, d: 4 }; }
      const w = g(8, W - 6, 1, 15), d = g(6, 9.5, 1, 15), z = backZ(d), mx = L >= 27 ? (W - w) / 2 - 0.6 : 0, fz = z + d / 2 + (L >= 8 ? 1.9 : 0.4);
      hall(F, mx, z, w, d, { wall: wallC, h: g(3, 4.2, 1, 15), tiers: tier, lux, door: 0, doorW: 2.6, porch: L >= 8 ? 1.6 : 0 });
      crates(F, -W / 2 + 2.2, fz + 1.4, Math.min(12, 2 + L));
      if (L >= 12) hall(F, W / 2 - 2.4, D / 2 - 2.2, 4, 3.4, { wall: wallC, h: 2.6, tiers: 1, lux });          // Verkaufsstand vorn rechts
      if (L >= 27) hall(F, -W / 2 + 2.8, backZ(6), 4.6, 6, { wall: WHITE, h: 3.4, tiers: 2, lux, pitch: 0.9 });
      if (L >= 26) gallery(F, 0.5, fz + 4.4, 8);
      common(w, d, z, { planters: false, pond: false }); return { w, d };
    }
    case 'trockner': {   // Trockenschuppen mit Lattenwänden und Gestellen, später Trockenhaus mit Dachreiter
      const w = g(6, W - 3, 0, 15), d = g(4.5, 7.5, 0, 15), z = backZ(d);
      const top = hall(F, 0, z, w, d, { open: L < 3, wall: wallC, h: g(2.6, 3.4, 0, 15), floors: L >= 6 ? 2 : 1, tiers: tier, lux, porch: L >= 10 ? 1.4 : 0 });
      for (let k = 0; k < Math.min(8, 1 + Math.floor(L / 3)); k++) {   // Trockengestelle mit Bündeln
        const x = -w / 2 + 0.8 + (k % 4) * (w - 1.6) / 3, zz = z + d / 2 + (L >= 10 ? 2.6 : 1.4) + Math.floor(k / 4) * 1.4;
        if (zz > D / 2 - 0.5) continue;
        F.box(x - 0.7, Y, zz, 0.12, 1.6, 0.12, DARK); F.box(x + 0.7, Y, zz, 0.12, 1.6, 0.12, DARK); F.box(x, Y + 1.5, zz, 1.5, 0.08, 0.08, TEAK);
        for (let q = 0; q < 4; q++) F.box(x - 0.55 + q * 0.37, Y + 0.9, zz, 0.18, 0.6, 0.18, 0x7a8a3a);
      }
      if (L >= 6) for (let i = 0; i < Math.floor(w / 0.6); i++) F.box(-w / 2 + 0.3 + i * 0.6, Y + 0.45 + g(2.6, 3.4, 0, 15) + 0.4, z + d / 2 + 0.06, 0.12, g(2.6, 3.4, 0, 15) - 0.8, 0.05, TEAK);   // Lattenwand oben
      if (L >= 21) F.box(0, top - 0.1, z, 1.4, 0.8, 1.4, ROOF2);
      common(w, d, z, { pond: false, pav: false }); return { w, d };
    }
    case 'werkstatt': {   // offene Werkstatt mit Traktor → Halle mit Toren → Werkhof mit zweitem Bau
      const w = g(6, W - 5, 0, 15), d = g(4.5, 7, 0, 15), z = backZ(d);
      hall(F, -(W - w) / 2 + 0.6, z, w, d, { open: L < 2, wall: wallC, h: g(2.8, 3.8, 0, 15), tiers: tier, lux, door: -w / 4, doorW: 2.8 });
      F.at(-(W - w) / 2 + 0.6 - w / 4, Y, z + d / 2 + 2.2, 0.3); M.tractor(b); F.reset();
      if (L >= 4) { F.at(0.5, Y, z + d / 2 + 2.6, Math.PI / 2); M.pickup(b, [0xe8e4da, 0x2f6fc0, 0xc0392b][L % 3]); F.reset(); }
      if (L >= 14) hall(F, W / 2 - 2.2, backZ(5), 3.6, 5, { wall: wallC, h: 3, lux });
      if (L >= 27) hall(F, W / 2 - 2.2, backZ(5) + 5.6, 3.6, 2.6, { open: true, h: 2.6, lux, tiers: 1 });
      common(w, d, z, { pav: false }); return { w, d };
    }
    case 'unterkunft': {   // Pfahlhäuser der Arbeiter → zweigeschossiges Langhaus mit Veranden
      const n = L >= 12 ? 1 : Math.min(3, 1 + Math.floor(L / 2));
      if (n > 1) { for (let i = 0; i < n; i++) { const w = 5, x = -W / 2 + 0.6 + w / 2 + i * (W - 1.2 - w) / (n - 1); hall(F, x, backZ(4.2), w, 4.2, { wall: wallC, h: 2.8, porch: 1.2, plinth: 0.9, lux }); } common(W - 2, 4.2, backZ(4.2)); return { w: W, d: 4.2 }; }
      const w = g(8, W - 2, 0, 20), d = g(4.5, 6.2, 0, 20), z = backZ(d);
      hall(F, 0, z, w, d, { wall: wallC, h: 2.9, floors: L >= 5 ? 2 : 1, tiers: tier, lux, porch: L >= 3 ? 1.5 : 0, plinth: 0.8 });
      if (L >= 5) F.box(0, Y + 0.8 + 2.9 - 0.1, z + d / 2 + 0.7, w, 0.12, 1.3, TEAK);   // Balkon oben
      if (L >= 26) for (let k = 0; k < 4; k++) F.box(-w / 2 + 1 + k * (w - 2) / 3, Y + 0.8 + 2.9 + 0.9, z + d / 2 + 1.3, 0.9, 0.5, 0.05, [0xd8405a, 0xf0b038, 0xe86a9a, 0xe8e0d0][k]);   // Blumen am Balkon
      common(w, d, z); return { w, d };
    }
    case 'bewaesserung': {   // Wasserspeicher auf Holzstelzen → großer Holztank mit Dach → Wasserpavillon mit Becken
      const s = g(2.6, 4.2, 0, 15), hh = g(2.2, 4.2, 0, 15), z = backZ(s);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) F.box(dx * (s / 2 - 0.2), Y, z + dz * (s / 2 - 0.2), 0.3, hh, 0.3, DARK);
      F.box(0, Y + hh, z, s, 0.2, s, TEAK); F.box(0, Y + hh + 0.2, z, s - 0.4, s * 0.55, s - 0.4, L >= 9 ? 0x8a6a48 : 0x7a5a3c);
      for (let k = 0; k < 3; k++) F.box(0, Y + hh + 0.4 + k * s * 0.17, z, s - 0.3, 0.1, s - 0.3, DARK);
      roofOn(F, 0, z, s - 0.2, s - 0.2, Y + hh + 0.2 + s * 0.55, { tiers: 1, lux, pitch: 0.95 });
      if (L >= 3) { const pw = g(3, W - s - 3, 3, 20), px = s / 2 + pw / 2 + 0.8; lotusPond(F, px - W / 2 + s / 2 + 1, z, Math.min(pw, W - s - 2.5), Math.min(s, D - 1.6)); }
      if (L >= 21) { F.box(-s / 2 - 0.3, Y, z + s / 2 + 1.2, 0.3, 1.2, 0.3, STONE); F.box(-s / 2 - 0.3, Y + 1.2, z + s / 2 + 1.2, 0.6, 0.3, 0.6, STONE); }
      if (L >= 26) pavilion(F, W / 2 - 1.8, D / 2 - 1.8, 2.4, lux);
      return { w: s, d: s };
    }
    case 'presse': {   // kleine Presshütte → Presshaus mit Werkbank → Manufaktur mit Hof
      const w = g(4.5, W - 1.4, 1, 15), d = g(4, 7, 1, 15), z = backZ(d);
      hall(F, 0, z, w, d, { wall: wallC, h: g(2.6, 3.6, 1, 15), tiers: tier, lux, porch: L >= 6 ? 1.3 : 0, door: w / 4, doorW: 1.8 });
      F.box(-w / 4, Y, z + d / 2 + (L >= 6 ? 2.2 : 1), 1.2, 0.3, 1.2, 0x5a5a5a); F.box(-w / 4, Y + 0.3, z + d / 2 + (L >= 6 ? 2.2 : 1), 0.25, 1.6, 0.25, DARK); F.box(-w / 4, Y + 1.8, z + d / 2 + (L >= 6 ? 2.2 : 1), 1, 0.25, 0.4, DARK);
      if (L >= 18) hall(F, 0, z + d / 2 + 4.6, Math.min(w, 5), 2.6, { open: true, h: 2.5, lux });
      common(w, d, z, { pond: false, pav: false }); return { w, d };
    }
    case 'haus': {   // Dein Anwesen: Holzhaus → Teakhaus mit Veranda → Thai-Villa mit Pool → Luxus-Anwesen mit Pavillons
      const A = L;
      if (A === 0) { hall(F, 0, -3, 9, 6, { wall: TEAK, h: 2.8, plinth: 1, porch: 1.6 }); return { w: 9, d: 6 }; }
      const w = A === 1 ? 13 : 18, d = A === 1 ? 8 : 10, z = A === 1 ? -3 : -5;
      hall(F, 0, z, w, d, { wall: A >= 2 ? WHITE : CREAM, h: 3.2, floors: 2, plinth: 1, tiers: A >= 2 ? 2 : 1, lux: A >= 3, porch: 2 });
      if (A >= 2) {
        hall(F, -w / 2 - 3, z - 1, 5, 6, { wall: WHITE, h: 3, tiers: 1, lux: A >= 3, plinth: 1 });
        F.box(3, Y, z + d / 2 + 5.6, 11, 0.45, 5, STONE); F.box(3, Y + 0.05, z + d / 2 + 5.6, 10, 0.42, 4, 0x5fb8c0);   // Pool
        for (let i = 0; i < 3; i++) { F.box(-4 + i * 1.6, Y, z + d / 2 + 9, 0.7, 0.4, 1.8, WHITE); }
        pavilion(F, w / 2 + 2.6, z + d / 2 + 4, 3, A >= 3);
      }
      if (A >= 3) {
        hall(F, w / 2 + 3, z - 1, 5, 6, { wall: WHITE, h: 3, tiers: 1, lux: true, plinth: 1 });
        lotusPond(F, -9, z + d / 2 + 6.5, 5, 3);
        F.at(8, Y, z + d / 2 + 9.6, Math.PI / 2); M.sportsCar(b, 0xc0392b); F.reset();
        gallery(F, 0, -D / 2 + 1.4, 20);
      }
      return { w, d };
    }
  }
  return null;
}

// ---------- Außengrundstücke auf der Terrasseninsel (Front = Süden, +z, zur Querstraße) ----------
/** Reisspeicher (Granary): Teakkasten auf Pfählen mit Walmdach */
export function granary(F, lx, lz, s = 3, lux = false) {
  const Y = F.Y;
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) F.box(lx + dx * (s / 2 - 0.2), Y, lz + dz * (s / 2 - 0.2), 0.3, 1.2, 0.3, DARK);
  F.box(lx, Y + 1.2, lz, s, 0.2, s, TEAK); F.box(lx, Y + 1.4, lz, s - 0.3, s * 0.8, s - 0.3, 0x8a6a48);
  for (let k = 0; k < 3; k++) F.box(lx, Y + 1.6 + k * s * 0.25, lz, s - 0.2, 0.1, s - 0.2, DARK);
  roofOn(F, lx, lz, s - 0.4, s - 0.4, Y + 1.4 + s * 0.8, { pitch: 0.95, lux });
}
/** Ochsenkarren / Holzwagen */
function cart(F, lx, lz) { const Y = F.Y; F.box(lx, Y + 0.6, lz, 1.4, 0.15, 2.4, TEAK); for (const sx of [-0.8, 0.8]) F.box(lx + sx, Y, lz - 0.4, 0.12, 1.1, 1.1, DARK); F.box(lx, Y + 0.75, lz, 1.3, 0.6, 2.2, 0x9a8a5a); F.box(lx, Y + 0.6, lz + 1.7, 0.12, 0.12, 1.2, DARK); }

/** Thai-Version eines Außengeländes (Typ lager, ranch, logistik). Gibt false zurück, wenn der Typ nicht ersetzt wird. */
export function thaiPlot(b, P, o) {
  const F = frame(b, { cx: P.x, cz: P.z, f: 1 }, P.y), W = P.w, D = P.d, L = o.level ?? 1, lux = L >= 6;
  const back = (d) => -D / 2 + d / 2 + 1;
  if (o.type === 'lager') {
    const n = Math.min(3, L), w = Math.min(W - 8, 10 + n * 6), d = Math.min(D * 0.42, 6 + n * 2.5);
    hall(F, -W / 2 + w / 2 + 1.5, back(d), w, d, { wall: L >= 4 ? WHITE : CREAM, h: 3.8, tiers: L >= 3 ? 2 : 1, lux, door: 0, doorW: 2.8, porch: 1.6 });
    if (L >= 4 && W - w > 9) hall(F, W / 2 - 4.5, back(6), 6, 6, { wall: WHITE, h: 3.4, tiers: 1, lux });
    { const w2 = Math.min(W * 0.4, 12), d2 = Math.min(D * 0.26, 7); if (L >= 2 && D - d - d2 > 7) hall(F, W / 2 - w2 / 2 - 1.5, D / 2 - d2 / 2 - 3.4, w2, d2, { wall: CREAM, h: 3.2, tiers: 1, lux, door: 0, doorW: 2.4 }); }
    if (L >= 5) granary(F, W / 2 - 3, D / 2 - 4, 3, lux);
    for (let k = 0; k < 4 + L * 2; k++) F.box(-W / 2 + 2.5 + (k % 4) * 1.1, P.y + Math.floor(k / 8) * 0.9, D / 2 - 2.5 - Math.floor(k / 4) % 2 * 1.1, 1, 0.88, 1, k % 2 ? 0xa8805a : 0x9a7450);
    cart(F, 0, D / 2 - 3);
    if (L >= 6) F.box(0, P.y, D / 2 - 0.6, 4, 0.12, 0.5, GOLD);
    return true;
  }
  if (o.type === 'ranch') {
    // Weide mit Holzzaun, Wasserbüffel-Stall (offen), Reisspeicher, später Teakstall und Hofladen
    const pz0 = -D / 2 + 9, GR = 0x7fa64e;
    F.box(0, P.y + 0.03, (pz0 + D / 2) / 2, W - 1, 0.05, D / 2 - pz0 - 1, GR);
    for (let x = -W / 2 + 0.8; x <= W / 2 - 0.8; x += 2.5) { F.box(x, P.y, pz0, 0.2, 1.2, 0.2, DARK); F.box(x + 1.25, P.y + 0.9, pz0, 2.5, 0.12, 0.08, TEAK); F.box(x + 1.25, P.y + 0.5, pz0, 2.5, 0.12, 0.08, TEAK); }
    F.box(-W / 2 + 6, P.y, D / 2 - 2, 4, 0.6, 1, STONE); F.box(-W / 2 + 6, P.y + 0.45, D / 2 - 2, 3.6, 0.1, 0.7, WATER);
    hall(F, -W / 2 + 6, back(5), 9, 5, { open: true, h: 2.8, tiers: 1, lux });
    if (L >= 2) granary(F, -W / 2 + 13, back(3), 3, lux);
    if (L >= 3) granary(F, -W / 2 + 17, back(3), 3, lux);
    if (L >= 4) hall(F, W / 2 - 7, back(5.5), 11, 5.5, { wall: CREAM, h: 3, tiers: 2, lux, porch: 1.4 });
    if (L >= 5) hall(F, W / 2 - 4, D / 2 - 3, 5, 3.2, { wall: WHITE, h: 2.6, lux });
    for (let k = 0; k < 3 + L; k++) F.box(W / 2 - 3 - (k % 3) * 1.6, P.y + Math.floor(k / 3) * 0.9, D / 2 - 6.5 - (Math.floor(k / 3) % 2) * 1.2, 1.4, 0.9, 1.4, 0xd8c070);   // Heuballen
    return true;
  }
  if (o.type === 'logistik') {
    const n = Math.min(3, L), w = Math.min(W - 4, 16 + n * 6), d = Math.min(D * 0.36, 8);
    hall(F, 0, back(d), w, d, { wall: L >= 4 ? WHITE : CREAM, h: 4, tiers: L >= 3 ? 2 : 1, lux, noDoor: true });
    for (let k = 0; k < 2 + n; k++) { const dx = -w / 2 + 2 + k * (w - 4) / Math.max(1, 1 + n); F.box(dx, P.y + 0.45, back(d) + d / 2 + 0.06, 2.2, 2.6, 0.1, DARK); F.box(dx, P.y, back(d) + d / 2 + 0.9, 2.6, 0.45, 1.6, STONE2); }
    F.box(0, P.y + 4.45 - 0.2, back(d) + d / 2 + 1.4, w, 0.18, 2.6, ROOF, 'm', { tilt: -0.18 });   // Vordach über den Rampen
    for (let k = 0; k < Math.min(2 + n, 4); k++) { F.at(-W / 2 + 4 + k * 7, P.y, D / 2 - 4.5, Math.PI); M.truck(b, [0xd8a040, 0x3a6ab0, 0xc0392b, 0xe8e4da][k], 0x9a9a92); F.reset(); }
    if (L >= 4) hall(F, W / 2 - 4, D / 2 - 3, 6, 3.6, { open: true, h: 2.8, lux });
    if (L >= 5) granary(F, -W / 2 + 3, D / 2 - 3, 3.2, lux);
    if (L >= 4 && D - d > 22) hall(F, 0, back(d) + d / 2 + 10, Math.min(W - 10, 18), 6, { wall: WHITE, h: 3.4, tiers: 2, lux, noDoor: true });
    return true;
  }
  return false;
}
/** Außenfarm (Felder bleiben): Wasserspeicher, Trockenschuppen statt Fabrikhalle, Reisspeicher statt Silos */
export function thaiFarmPlot(b, P, L, x0, x1, z0, z1) {
  const F = { Y: P.y, box: (x, y, z, w, h, d, c, m, o) => b.boxM(x, y, z, w, h, d, c, m, o), at: (x, y, z, r) => b.at(x, y, z, r), reset: () => b.at(0, 0, 0, 0, 1) };
  const s = 2.4, tx = x1 - 5, tz = z0 + 3.5;
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) F.box(tx + dx * (s / 2 - 0.2), P.y, tz + dz * (s / 2 - 0.2), 0.25, 2.6, 0.25, DARK);
  F.box(tx, P.y + 2.6, tz, s, 1.6, s, 0x8a6a48); roofOn(F, tx, tz, s - 0.3, s - 0.3, P.y + 4.2, { pitch: 0.95 });
  if (L >= 5) hall(F, x1 - 5, z1 - 4, 7, 4.6, { open: true, h: 2.6, tiers: 1, lux: L >= 6 });
  if (L >= 6) for (const dz of [0, 3.6]) granary(F, x0 + 2.5, z1 - 3 - dz, 2.8, true);
}
