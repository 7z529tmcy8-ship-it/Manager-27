// Welt 8 San Delgado: Stadtversionen der Hofgebäude. Gleiche Plätze und Ausbaustufen wie auf dem Land,
// aber als Stadthaus, Backsteinhalle, Garage, Wohnblock, Wassertanks und kleine Fabrik.
// Koordinaten in Metern (Weltkoordinaten vor der Verschiebung durch setShift), y = Unterkante.

import * as M from './models.js';

const darker = M.darker;
const GLASS = 0x2a3440;

/** Fensterreihe an einer Fassade: n Fenster je Geschoss */
function windows(b, x, z, w, nx, nz, y0, floors, opt = {}) {
  const n = Math.max(1, Math.floor(w / (opt.gap ?? 2.6)));
  for (let f = 0; f < floors; f++) for (let k = 0; k < n; k++) {
    const t = -w / 2 + (k + 0.5) * w / n, px = nx ? x : x + t, pz = nz ? z : z + t, y = y0 + f * 3 + 0.9;
    b.boxM(px, y, pz, nx ? 0.08 : (opt.ww ?? 1), opt.wh ?? 1.3, nz ? 0.08 : (opt.ww ?? 1), GLASS, 'w');
    if (opt.trim) b.boxM(px, y - 0.12, pz, nx ? 0.14 : (opt.ww ?? 1) + 0.2, 0.12, nz ? 0.14 : (opt.ww ?? 1) + 0.2, opt.trim);
  }
}
/** Flachdach mit Brüstung */
function roof(b, x, y, z, w, d, col) {
  b.boxM(x, y, z, w, 0.12, d, darker(col, 0.72));
  for (const [px, pz, pw, pd] of [[x, z - d / 2 + 0.12, w, 0.24], [x, z + d / 2 - 0.12, w, 0.24], [x - w / 2 + 0.12, z, 0.24, d], [x + w / 2 - 0.12, z, 0.24, d]]) b.boxM(px, y, pz, pw, 0.6, pd, darker(col, 0.9));
}
function rollDoor(b, x, y, z, w, h, nx, nz) { b.boxM(x, y, z, nx ? 0.1 : w, h, nz ? 0.1 : w, 0x8a8e92, 'c'); for (let k = 1; k < 6; k++) b.boxM(x, y + h * k / 6, z, nx ? 0.14 : w, 0.05, nz ? 0.14 : w, 0x6a6e72, 'c'); }

/** Zeichnet ein Hofgebäude in Stadtform. Gibt true zurück, wenn es eine Stadtversion gibt. */
export function urbanBuilding(b, id, p, Y, L, s, acc = 0xc0392b) {
  const x = p.x, z = p.z;
  switch (id) {
    case 'haus': {   // Stadthaus mit Patio → Dachterrasse → helle Stadtvilla mit Dachpool
      const A = L, col = A >= 2 ? 0xf2ead8 : A === 1 ? 0xe3bd63 : 0xd68b80, fl = A >= 2 ? 3 : 2 + (A >= 1), w = A >= 2 ? 10 : 8, d = A >= 2 ? 13 : 10;
      b.boxM(x, Y, z, w, fl * 3 + 0.3, d, col); b.boxM(x, Y, z, w + 0.08, 0.5, d + 0.08, darker(col, 0.75));
      windows(b, x + w / 2 + 0.03, z, d, 1, 0, Y, fl, { trim: A >= 2 ? 0x6a4a30 : 0xf2ead8, ww: A >= 2 ? 2 : 1, wh: A >= 2 ? 2 : 1.3 });
      windows(b, x - w / 2 - 0.03, z, d, -1, 0, Y, fl, { trim: 0xf2ead8 });
      windows(b, x, z + d / 2 + 0.03, w, 0, 1, Y, fl); windows(b, x, z - d / 2 - 0.03, w, 0, -1, Y, fl);
      b.boxM(x + w / 2 + 0.05, Y, z, 0.1, 2.3, 1.4, 0x5a3a26);
      for (let f = 1; f < fl; f++) { b.boxM(x + w / 2 + 0.5, Y + f * 3 + 0.4, z, 1, 0.12, 3.2, darker(col, 0.8)); b.boxM(x + w / 2 + 0.98, Y + f * 3 + 0.52, z, 0.05, 0.6, 3.2, 0x2a2a2a); b.boxM(x + w / 2 + 0.7, Y + f * 3 + 0.52, z - 1.2, 0.35, 0.4, 0.35, 0x3a8a3a); b.boxM(x + w / 2 + 0.7, Y + f * 3 + 0.52, z + 1.2, 0.3, 0.5, 0.3, 0xd84a6a); }
      const top = Y + fl * 3 + 0.3; roof(b, x, top, z, w, d, col);
      // Patio mit Mauer, Baum und Brunnen vor dem Haus (Osten)
      const px = x + w / 2 + 4.5;
      b.boxM(px, Y + 0.02, z, 7, 0.06, d, 0xc46b45);
      for (const sz of [-1, 1]) b.boxM(px, Y, z + sz * (d / 2 - 0.15), 7, 1.6, 0.3, darker(col, 0.9));
      b.boxM(px + 3.35, Y, z - d / 4 - 1, 0.3, 1.6, d / 2 - 2, darker(col, 0.9)); b.boxM(px + 3.35, Y, z + d / 4 + 1, 0.3, 1.6, d / 2 - 2, darker(col, 0.9));
      b.boxM(px + 3.4, Y, z, 0.15, 1.9, 2.8, 0x2a2a2a);
      b.boxM(px, Y, z + d / 4, 1.6, 0.6, 1.6, 0x99978c); b.boxM(px, Y + 0.6, z + d / 4, 1.2, 0.06, 1.2, 0x43b9bd, 'g'); b.boxM(px, Y, z + d / 4, 0.3, 1.3, 0.3, 0xe7dfca);
      b.at(px - 1.5, Y, z - d / 4, 0, 0.25); tree(b); b.at(0, 0, 0, 0, 1);
      if (A >= 1) {   // Dachterrasse mit Pergola
        for (const [dx, dz] of [[-w / 2 + 1, -d / 2 + 1], [-w / 2 + 1, -0.5], [0.5, -d / 2 + 1], [0.5, -0.5]]) b.boxM(x + dx, top, z + dz, 0.2, 2.6, 0.2, 0x6a4a30);
        for (let k = 0; k < 6; k++) b.boxM(x - w / 2 + 1 + k * (w / 2 - 0.5) / 5, top + 2.6, z - d / 4 - 0.5, 0.15, 0.15, d / 2, 0x6a4a30);
        b.boxM(x - w / 4, top + 0.12, z - d / 4, 1.2, 0.5, 1.2, 0xf2f2ee); for (const sx of [-1, 1]) b.boxM(x - w / 4 + sx * 1.1, top + 0.12, z - d / 4, 0.5, 0.45, 0.5, 0x6a4a30);
        for (let k = 0; k < 4; k++) b.boxM(x - w / 2 + 0.6, top + 0.6, z + k * 1.4, 0.5, 0.6, 0.5, [0x3a8a3a, 0xd84a6a, 0x3a8a3a, 0xe3bd63][k]);
      }
      if (A >= 2) {   // Dachpool und Sportwagen
        b.boxM(x + w / 4, top + 0.12, z + d / 4, w / 2 - 0.6, 0.5, d / 2 - 0.8, 0xf2f2ee); b.boxM(x + w / 4, top + 0.55, z + d / 4, w / 2 - 1.2, 0.1, d / 2 - 1.4, 0x43b9bd, 'g');
        b.boxM(x + w / 2 + 0.02, Y + 3.3, z, 0.06, fl * 3 - 3.5, 0.5, 0x3a8a3a);
        b.at(px + 1.2, Y, z - d / 2 - 3, Math.PI / 2); M.sportsCar(b, 0xc0392b); b.at(0, 0, 0, 0, 1);
      }
      if (A >= 3) { b.boxM(x - w / 2 - 3.5, Y, z, 6, 6.3, d - 2, col); roof(b, x - w / 2 - 3.5, Y + 6.3, z, 6, d - 2, col); windows(b, x - w / 2 - 6.53, z, d - 2, -1, 0, Y, 2, { trim: 0x6a4a30, ww: 2, wh: 2 }); b.at(px + 1.2, Y, z + d / 2 + 3, Math.PI / 2); M.sportsCar(b, 0x1a1a1a); b.at(0, 0, 0, 0, 1); }
      return true;
    }
    case 'lager': {  // Backstein-Lagerhalle mit Rolltoren, ab Stufe 3 Sheddach, ab 4 Laderampe
      const l = Math.min(5, L), w = 9 + l * 1.4, d = 8 + l, h = 6.8, col = l >= 2 ? 0xb65c3e : 0xa84e34;
      b.boxM(x, Y, z, w, h, d, col); for (let k = 1; k < 3; k++) b.boxM(x, Y + k * h / 3, z, w + 0.06, 0.18, d + 0.06, 0x99978c);
      for (let k = 0; k < 2 + (l >= 3); k++) rollDoor(b, x - w / 2 + 2 + k * 3.6, Y, z + d / 2 + 0.05, 2.8, 3.4, 0, 1);
      windows(b, x, z - d / 2 - 0.03, w, 0, -1, Y + 2.2, 1, { gap: 2.2, ww: 1.4, wh: 0.9 });
      windows(b, x + w / 2 + 0.03, z, d, 1, 0, Y + 2.2, 1, { gap: 2.2, ww: 1.4, wh: 0.9 });
      if (l >= 3) for (let k = 0; k < 3; k++) { const qz = z - d / 2 + (k + 0.5) * d / 3; b.boxM(x, Y + h, qz, w, 0.12, d / 3 * 0.92, 0x7a7a7e, 'c', { tilt: 0.42 }); b.boxM(x, Y + h + 0.5, qz - d / 12, w - 0.5, 0.65, 0.08, 0x8fc4d8, 'g'); }
      else roof(b, x, Y + h, z, w, d, col);
      b.boxM(x - w / 2 + 1.2, Y + h - 1.5, z + d / 2 + 0.06, 3.4, 1, 0.08, 0x2f6fc0); b.boxM(x - w / 2 + 1.2, Y + h - 1.3, z + d / 2 + 0.1, 2.6, 0.18, 0.04, 0xf2f2ee);
      if (l >= 4) { b.boxM(x, Y, z + d / 2 + 1, w, 1.1, 2, 0x99978c); b.boxM(x, Y + 3.8, z + d / 2 + 1.2, w, 0.15, 2.4, 0x5a5a5e, 'c'); }
      return { w, d, top: Y + h, col };
    }
    case 'trockner': {   // Haus mit Lamellen-Obergeschoss (Trockenboden), Lüfter auf dem Dach
      const l = Math.min(2, L), w = l ? 6 + l * 2 : 5, d = 5.5, fl = l + 1, col = [0xd8bc8a, 0x58a99e, 0x6595b6][l];
      b.boxM(x, Y, z, w, 3, d, col); windows(b, x, z + d / 2 + 0.03, w, 0, 1, Y, 1);
      b.boxM(x, Y + 3, z, w, (fl - 1) * 3 + 0.5, d, darker(col, 0.85));
      for (let f = 1; f < fl + (l === 0); f++) for (let k = 0; k < 7; k++) for (const sz of [-1, 1]) b.boxM(x, Y + f * 3 + 0.3 + k * 0.38, z + sz * (d / 2 + 0.04), w - 0.4, 0.12, 0.08, 0x6a4a30);
      if (l === 0) { b.boxM(x, Y + 3, z, w, 2.6, d, 0x9a7a58); }
      const top = Y + 3 + Math.max(2.6, (fl - 1) * 3 + 0.5); roof(b, x, top, z, w, d, col);
      for (let k = 0; k < 1 + l; k++) { b.boxM(x - w / 4 + k * 2, top, z, 1.2, 0.8, 1.2, 0x9a9a9e, 'c'); b.boxM(x - w / 4 + k * 2, top + 0.8, z, 0.9, 0.1, 0.9, 0x3a3a3a); }
      return { w, d, top, col };
    }
    case 'werkstatt': {  // Autowerkstatt mit Garagen und Schild, Auto auf der Hebebühne
      const l = Math.min(2, L), w = 6 + l * 2.5, d = 6, col = [0x99978c, 0xe7dfca, 0xe3bd63][l];
      b.boxM(x, Y, z, w, 4.2 + l * 0.6, d, col); roof(b, x, Y + 4.2 + l * 0.6, z, w, d, col);
      for (let k = 0; k < 1 + l; k++) rollDoor(b, x - w / 2 + 1.8 + k * 2.9, Y, z + d / 2 + 0.05, 2.5, 2.9, 0, 1);
      b.boxM(x, Y + 3.2, z + d / 2 + 0.08, w - 0.6, 0.8, 0.1, 0x2a2f3a); b.boxM(x, Y + 3.4, z + d / 2 + 0.14, w - 1.6, 0.35, 0.04, 0xf2b23a);
      b.boxM(x, Y + 0.02, z + d / 2 + 2.5, w + 2, 0.05, 4.5, 0x5a5a5e);
      b.at(x + w / 2 + 2, Y, z + 1, 0); M.pickup(b, [0xe8e4da, 0x2f6fc0, 0xc0392b][l]); b.at(0, 0, 0, 0, 1);
      if (l >= 1) { b.boxM(x - w / 2 + 1.8, Y, z + d / 2 + 2, 0.2, 1.4, 0.2, 0xd8b030); b.at(x - w / 2 + 1.8, Y + 1.4, z + d / 2 + 2.2, 0); M.pickup(b, 0x1a1a1a); b.at(0, 0, 0, 0, 1); }
      for (let k = 0; k < 4; k++) b.boxM(x + w / 2 - 0.6, Y + k * 0.32, z - d / 2 + 0.8, 0.7, 0.3, 0.7, 0x1a1a1a);
      return { w, d, top: Y + 4.2 + l * 0.6, col };
    }
    case 'unterkunft': {  // Wohnblock: je Stufe ein Geschoss mehr, Balkone mit Wäsche
      const l = Math.min(4, L), fl = 1 + l, w = l ? 9 : 7, d = 6, col = [0xd68b80, 0xe3bd63, 0x58a99e, 0xd8bc8a, 0x6595b6][l];
      b.boxM(x, Y, z, w, fl * 3 + 0.3, d, col); b.boxM(x, Y, z, w + 0.08, 0.5, d + 0.08, darker(col, 0.75));
      windows(b, x, z + d / 2 + 0.03, w, 0, 1, Y, fl, { trim: 0xf2ead8 }); windows(b, x, z - d / 2 - 0.03, w, 0, -1, Y, fl);
      b.boxM(x, Y, z + d / 2 + 0.05, 1.2, 2.2, 0.1, 0x5a3a26);
      for (let f = 1; f < fl; f++) for (const sx of [-1, 1]) { const bx = x + sx * w / 4; b.boxM(bx, Y + f * 3 + 0.4, z + d / 2 + 0.45, 2.2, 0.12, 0.9, darker(col, 0.8)); b.boxM(bx, Y + f * 3 + 0.52, z + d / 2 + 0.88, 2.2, 0.55, 0.05, 0x2a2a2a); b.boxM(bx, Y + f * 3 + 1.6, z + d / 2 + 0.7, 2, 0.03, 0.03, 0xdddddd); for (let q = 0; q < 3; q++) b.boxM(bx - 0.6 + q * 0.6, Y + f * 3 + 1.15, z + d / 2 + 0.7, 0.4, 0.45, 0.03, [0xe3bd63, 0x58a99e, 0xd68b80][(q + f) % 3]); }
      const top = Y + fl * 3 + 0.3; roof(b, x, top, z, w, d, col);
      b.boxM(x + w / 4, top, z - 1, 1, 1.2, 1, 0x1e1e20); b.boxM(x - w / 4, top, z, 0.12, 0.6, 0.12, 0x9a9a9a); b.boxM(x - w / 4, top + 0.6, z, 0.7, 0.7, 0.08, 0xdddddd, 'm', { tilt: 0.5 });
      return { w, d, top, col };
    }
    case 'bewaesserung': {  // Schwarze Wassertanks auf einem Stahlgerüst, später großer Hochbehälter
      const l = Math.min(2, L), h = [2.5, 6, 9][l];
      for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) b.boxM(x + dx, Y, z + dz, 0.2, h, 0.2, 0x5a5a5e, 'c');
      b.boxM(x, Y + h * 0.5, z, 3, 0.12, 3, 0x5a5a5e, 'c'); b.boxM(x, Y + h, z, 3.4, 0.2, 3.4, 0x5a5a5e, 'c');
      const n = l === 2 ? 1 : 2;
      for (let k = 0; k < n; k++) { const tw = l === 2 ? 3.2 : 1.4, tx = n === 1 ? x : x - 0.8 + k * 1.6; b.boxM(tx, Y + h + 0.2, z, tw, tw * 1.1, tw, 0x1e1e20); b.boxM(tx, Y + h + 0.2 + tw * 1.1, z, tw * 0.6, 0.2, tw * 0.6, 0x2a2a2a); }
      b.boxM(x + 1.6, Y, z + 1.6, 0.15, h + 1, 0.15, 0x3a6ab0, 'c');
      if (l >= 1) { b.boxM(x, Y + h + 4.2, z + 1.75, 2.4, 0.9, 0.06, 0x2f9ab8); }
      return { w: 3.4, d: 3.4, top: Y + h + 3.7, col: 0x99978c, small: true };
    }
    case 'presse': {  // Kleine Fabrik mit Schornstein und Oberlicht
      const l = Math.min(2, L), w = 7 + l * 1.5, d = 6, h = 5.5, col = 0xa84e34;
      b.boxM(x, Y, z, w, h, d, col); b.boxM(x, Y + h, z, w + 0.3, 0.25, d + 0.3, 0x5a5a5e);
      for (let k = 0; k < 2; k++) b.boxM(x - w / 4 + k * w / 2, Y + h + 0.25, z, w / 2 - 0.4, 0.8, d - 1, 0x8fc4d8, 'g', { tilt: 0 });
      rollDoor(b, x + w / 4, Y, z + d / 2 + 0.05, 2.8, 3.2, 0, 1); windows(b, x - w / 4, z + d / 2 + 0.03, w / 2, 0, 1, Y, 1, { ww: 1.4 });
      const cx = x - w / 2 + 0.9, ch = h + 5 + l * 2; b.boxM(cx, Y, z - d / 2 + 0.9, 1.2, ch, 1.2, 0xb65c3e); b.boxM(cx, Y + ch, z - d / 2 + 0.9, 1.5, 0.35, 1.5, 0x3a3a3a); b.boxM(cx, Y + ch * 0.6, z - d / 2 + 0.9, 1.35, 0.25, 1.35, 0x99978c);
      return { w, d, top: Y + h, col };
    }
  }
  return false;
}

/** Kleiner blühender Baum (Jacaranda) in Voxel-Einheiten */
export function tree(b) { b.box(0, 0, 0, 1.4, 9, 1.4, 0x6a4a30); for (const [x, y, z, s] of [[0, 9, 0, 9], [-3, 8, 2, 6], [3, 8.5, -2, 6], [1, 12, 1, 6]]) b.box(x, y, z, s, s * 0.6, s, 0x9a6ad8); }

/** Innenhof-Möbel: Bank, Pflanzkübel mit Baum, Café-Tisch, Wäscheleine */
export function patioItem(b, x, Y, z, k) {
  switch (k % 5) {
    case 0: b.boxM(x, Y, z, 1.6, 0.7, 1.6, 0x99978c); b.boxM(x, Y + 0.7, z, 1.4, 0.06, 1.4, 0x4a3a2a); b.at(x, Y + 0.7, z, k, 0.25); tree(b); b.at(0, 0, 0, 0, 1); break;
    case 1: b.boxM(x, Y + 0.4, z, 1.8, 0.12, 0.5, 0x8a6a44); b.boxM(x, Y + 0.5, z - 0.22, 1.8, 0.5, 0.1, 0x8a6a44); for (const s of [-0.8, 0.8]) b.boxM(x + s, Y, z, 0.12, 0.42, 0.45, 0x2a2a2a); break;
    case 2: b.boxM(x, Y, z, 0.12, 2.3, 0.12, 0xdddddd); b.boxM(x, Y + 2.3, z, 2.2, 0.12, 2.2, [0xc0392b, 0x2f8a5a, 0xe3bd63][k % 3]); b.boxM(x, Y + 0.7, z, 0.9, 0.06, 0.9, 0xf2f2ee); b.boxM(x, Y, z, 0.1, 0.7, 0.1, 0x2a2a2a); for (const s of [-0.8, 0.8]) b.boxM(x + s, Y, z, 0.4, 0.45, 0.4, 0x6a4a30); break;
    case 3: for (const s of [-1.6, 1.6]) b.boxM(x + s, Y, z, 0.1, 2, 0.1, 0x5a5a5a); b.boxM(x, Y + 1.95, z, 3.2, 0.03, 0.03, 0xdddddd); for (let q = 0; q < 4; q++) b.boxM(x - 1.1 + q * 0.75, Y + 1.4, z, 0.5, 0.55, 0.04, [0xe3bd63, 0x58a99e, 0xd68b80, 0xf2f2ee][q]); break;
    case 4: b.boxM(x, Y, z, 2.4, 0.5, 1, 0x99978c); b.boxM(x, Y + 0.5, z, 2.2, 0.06, 0.8, 0x4a3a2a); for (let q = 0; q < 4; q++) b.boxM(x - 0.8 + q * 0.55, Y + 0.56, z, 0.3, 0.35, 0.3, [0xd84a6a, 0xe3bd63, 0x3a8a3a, 0x9a6ad8][q]); break;
  }
}

/** Stufen 21–25 (nur San Delgado): Fassade + Vorplatz, Flügel + Dachaufbau, zwei Geschosse, Glasfront + grüner Hof, Luxus */
export function cityPlus(b, x, z, Y, dim, L) {
  if (L < 21 || !dim) return;
  const { w, d, top, col } = dim, small = dim.small;
  // 21: neue Fassade (Sockel aus Naturstein, Gesimsband) und größerer Vorplatz mit Pflanzkübeln
  b.boxM(x, Y + 0.01, z + d / 2 + 2.2, w + 4, 0.06, 4, 0xd8c8a8);
  b.boxM(x, Y, z, w + 0.14, 1.1, d + 0.14, 0xb8a888);
  if (!small) b.boxM(x, top - 0.6, z, w + 0.2, 0.3, d + 0.2, 0xf2ead8);
  for (const sx of [-1, 1]) { b.boxM(x + sx * (w / 2 + 1), Y, z + d / 2 + 3.6, 1, 0.7, 1, 0x99978c); b.boxM(x + sx * (w / 2 + 1), Y + 0.7, z + d / 2 + 3.6, 0.8, 0.5, 0.8, 0x4a9a3a); }
  // 22: Seitenflügel (halbe Höhe) mit Dachaufbau
  const ww = Math.max(3, w * 0.45), wh = Math.max(3, (top - Y) * 0.6), wx = x - w / 2 - ww / 2 - 0.1;
  if (L >= 22) {
    b.boxM(wx, Y, z, ww, wh, d * 0.8, col); b.boxM(wx, Y + wh, z, ww + 0.2, 0.2, d * 0.8 + 0.2, M.darker(col, 0.75));
    for (let f = 0; f < Math.floor(wh / 3); f++) b.boxM(wx, Y + f * 3 + 0.9, z + d * 0.4 + 0.03, ww * 0.7, 1.3, 0.08, GLASS, 'w');
    b.boxM(x, top, z - d / 4, w * 0.5, 1.6, d * 0.35, M.darker(col, 0.9)); b.boxM(x, top + 1.6, z - d / 4, w * 0.5 + 0.2, 0.15, d * 0.35 + 0.2, 0x5a5a5e);
  }
  // 23: zwei zurückgesetzte Geschosse obendrauf
  let roofY = top;
  if (L >= 23 && !small) {
    const uw = w - 1.2, ud = d - 1.2; roofY = top + 6.2;
    b.boxM(x, top, z + 0.3, uw, 6.2, ud * 0.65, M.darker(col, 1.08 > 1 ? 1 : 1));
    for (let f = 0; f < 2; f++) b.boxM(x, top + f * 3 + 0.9, z + 0.3 + ud * 0.325 + 0.03, uw * 0.85, 1.4, 0.08, GLASS, 'w');
    b.boxM(x, roofY, z + 0.3, uw + 0.2, 0.2, ud * 0.65 + 0.2, M.darker(col, 0.75));
  }
  // 24: Glasfront über die ganze Front, grüner Innenhof mit Bäumen neben dem Gebäude
  if (L >= 24) {
    b.boxM(x, Y + 1.1, z + d / 2 + 0.08, w * 0.8, Math.min(top - Y - 1.6, 7), 0.1, 0x8fc4d8, 'g');
    for (let k = 0; k <= 4; k++) b.boxM(x - w * 0.4 + k * w * 0.2, Y + 1.1, z + d / 2 + 0.12, 0.12, Math.min(top - Y - 1.6, 7), 0.12, 0x3a3a3a, 'c');
    const gx = x + w / 2 + 3; b.boxM(gx, Y + 0.02, z, 5, 0.12, d, 0x5a9a3a);
    for (const dz of [-d / 4, d / 4]) { b.at(gx, Y + 0.1, z + dz, dz, 0.25); tree(b); b.at(0, 0, 0, 0, 1); }
    b.boxM(gx, Y, z, 1.4, 0.4, 1.4, 0x99978c); b.boxM(gx, Y + 0.4, z, 1.1, 0.06, 1.1, 0x43b9bd, 'g');
  }
  // 25: Luxus – Bronzekrone, Dachgarten mit Palmen, Lichtkanten
  if (L >= 25) {
    b.boxM(x, roofY + 0.2, z, (L >= 23 && !small ? w - 1 : w) - 0.4, 0.2, (L >= 23 && !small ? d * 0.6 : d) - 0.4, 0x5a9a3a);
    b.boxM(x, roofY, z, w + 0.3, 0.3, 0.3, 0xc8a040, 'c');
    for (const sx of [-1, 1]) { b.at(x + sx * w / 4, roofY + 0.4, z, sx, 0.25); M.palm(b, 16, Math.round(x + sx)); b.at(0, 0, 0, 0, 1); }
    for (const sz of [-1, 1]) b.boxM(x, roofY + 0.25, z + sz * (L >= 23 && !small ? d * 0.33 : d / 2), w, 0.08, 0.08, 0xfff0b0, 'e');
    b.boxM(x, Y + 0.3, z + d / 2 + 4.3, 3.2, 0.3, 0.12, 0xc8a040, 'c'); b.boxM(x, Y + 0.6, z + d / 2 + 4.3, 2.6, 0.5, 0.08, 0xfff0b0, 'e');
  }
}

/** Stufen 6–20 in der Stadt (ersetzt die Land-Meilensteine): alle zwei Stufen etwas Neues, passend zu Stadthäusern */
export function cityMilestones(b, x, z, Y, dim, L, acc = 0xc0392b) {
  if (L < 6 || !dim) return;
  const { w, d, top, small } = dim, rt = L >= 23 && !small ? top + 6.2 : top, back = z - d * 0.2, front = z + d * 0.18;
  if (small) {
    if (L >= 8) { b.boxM(x, Y + 3, z + d / 2 + 0.3, 2.4, 1, 0.12, acc); b.boxM(x, Y + 3.2, z + d / 2 + 0.38, 1.8, 0.5, 0.04, 0xfff0b0, 'e'); }
    if (L >= 12) { b.boxM(x + w / 2 + 1.4, Y, z, 1.6, 3, 1.6, 0x1e1e20); b.boxM(x + w / 2 + 1.4, Y + 3, z, 1, 0.2, 1, 0x2a2a2a); }
    if (L >= 18) { b.boxM(x - w / 2 - 0.8, Y, z, 0.2, top - Y + 4, 0.2, 0x8a8e92, 'c'); b.boxM(x - w / 2 - 0.8, top + 4, z, 0.4, 0.4, 0.4, 0xff3a2a, 'e'); }
    if (L >= 20) for (let k = 0; k < 8; k++) b.boxM(x - w / 2 + k * w / 7, top + 0.3, z + d / 2, 0.2, 0.2, 0.2, [0xffe080, 0xff8ad8, 0x8ae8ff][k % 3], 'e');
    return;
  }
  // 6: Dachtechnik – Klimageräte und Wassertank
  if (L >= 6) { for (let k = 0; k < 2; k++) { b.boxM(x - w / 4 + k * 1.6, rt, back, 1.2, 0.8, 1, 0xd8d8d0); b.boxM(x - w / 4 + k * 1.6, rt + 0.8, back, 0.8, 0.05, 0.8, 0x3a3a3a); } b.boxM(x + w / 4, rt, back, 1.2, 1.4, 1.2, 0x1e1e20); }
  // 8: Leuchtschild in der Firmenfarbe und Markise
  if (L >= 8) { b.boxM(x, top - 1.4, z + d / 2 + 0.12, Math.min(w - 1, 6), 0.9, 0.12, acc); b.boxM(x, top - 1.25, z + d / 2 + 0.2, Math.min(w - 1.6, 5), 0.5, 0.04, 0xfff0b0, 'e'); b.boxM(x + w / 4, Y + 2.6, z + d / 2 + 0.7, w / 2.5, 0.12, 1.4, acc, 'm', { tilt: -0.25 }); }
  // 10: Solarpaneele auf dem Dach
  if (L >= 10) for (let k = 0; k < 3; k++) { b.boxM(x - w / 4 + k * (w / 4), rt + 0.4, front, w / 4 - 0.3, 0.08, 1.6, 0x1f3a78, 'g', { tilt: -0.4 }); b.boxM(x - w / 4 + k * (w / 4), rt, front + 0.4, 0.1, 0.5, 0.1, 0x8a8e92, 'c'); }
  // 12: Anbau mit Ladetor an der Ostseite
  if (L >= 12) { const ax = x + w / 2 + 2.2; b.boxM(ax, Y, z + d / 4, 4.2, 3.4, d / 2, 0x99978c); b.boxM(ax, Y + 3.4, z + d / 4, 4.4, 0.2, d / 2 + 0.2, 0x5a5a5e); b.boxM(ax + 2.12, Y, z + d / 4, 0.08, 2.8, Math.min(3, d / 2 - 1), 0x8a8e92, 'c'); }
  // 14: kleines Glashaus mit Pflanzen auf dem Dach
  if (L >= 14) { const gx = x - w / 4, gz = front; b.boxM(gx, rt + 1.2, gz + 1.8, 2.6, 0.08, 2, 0xbfe4ee, 'g'); for (const [dx, dz] of [[-1.25, 0.9], [1.25, 0.9], [-1.25, 2.7], [1.25, 2.7]]) b.boxM(gx + dx, rt, gz + dz, 0.1, 1.2, 0.1, 0x3a3a3a); b.boxM(gx, rt, gz + 1.8, 2.4, 0.4, 1.8, 0x4a9a3a); }
  // 16: Wandbild an der Seite und Blumenkästen
  if (L >= 16) { b.boxM(x + w / 2 + 0.05, Y + 1, z - d / 4, 0.06, Math.min(4, top - Y - 1.5), d / 2.5, [0x58a99e, 0xe3bd63, 0xd68b80][L % 3]); b.boxM(x + w / 2 + 0.07, Y + 2, z - d / 4, 0.06, 1.2, d / 5, acc); for (let k = 0; k < 3; k++) b.boxM(x - w / 3 + k * w / 3, Y + 3.6, z + d / 2 + 0.25, 1.2, 0.35, 0.4, 0xd84a6a); }
  // 18: Funkmast mit Warnlicht, Lichtkante am Dach
  if (L >= 18) { b.boxM(x + w / 2 - 0.8, rt, back, 0.2, 5, 0.2, 0x8a8e92, 'c'); b.boxM(x + w / 2 - 0.8, rt + 5, back, 0.35, 0.35, 0.35, 0xff3a2a, 'e'); b.boxM(x, top - 0.15, z + d / 2 + 0.05, w, 0.1, 0.08, 0xfff0b0, 'e'); }
  // 20: Dachterrasse mit Schirmen und Lichterkette
  if (L >= 20 && L < 25) { const tx = x + w / 4, tz = front; b.boxM(tx, rt + 0.05, tz + 1.5, w / 2 - 0.6, 0.1, 2.8, 0x8a6440); for (const dx of [-1, 1]) { b.boxM(tx + dx, rt, tz + 1.5, 0.08, 2, 0.08, 0xdddddd); b.boxM(tx + dx, rt + 2, tz + 1.5, 1.6, 0.1, 1.6, acc); } for (let k = 0; k < 6; k++) b.boxM(tx - w / 4 + 0.3 + k * (w / 2 - 0.6) / 5, rt + 1.7, tz + 2.9, 0.15, 0.15, 0.15, [0xffe080, 0xff8ad8, 0x8ae8ff][k % 3], 'e'); }
}
