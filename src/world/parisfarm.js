// Bonuswelt Saint-Valéry: die Betriebsgebäude der Farm als Pariser Stadthäuser im Hof-Viertel.
// Jedes Gebäude (Lager, Trockner, Presse, Brunnen, Bewässerung, Werkstatt, Unterkünfte, Labor, Solar, Versandhaus,
// Wohnhaus, Fuhrpark) ist ein eigenes Haus im Blockrand; Antippen öffnet die Verwaltung. Ausbaustufen verändern die
// Architektur: Erdgeschoss mit Funktion, Aufstockung, renovierte Fassade, Dachaufbauten, Eckkuppel, Vergoldung.
import { hausmann, mansard, P } from './pariscity.js';
import { PARIS_SITES, PY } from './paris.js';

const EG = 4, OG = 3.2, MS = 2.8, INS = MS * Math.sin(0.36);
/** Höchste Stufe je Gebäudeart (für die Umrechnung auf 0–35) */
const MAXL = { haus: 3, labor: 4, versand: 15 };
const SIGN = { lager: 0x2f5a3e, trockner: 0x6a4a2a, presse: 0x5a2a2a, brunnen: 0x24406a, bewaesserung: 0x24406a, werkstatt: 0x3a3a3a, unterkunft: 0x2f4a6a, labor: 0x1a1a1e, solar: 0x2f5a3e, versand: 0xa8323a, haus: 0x1f2f4a, fuhrpark: 0x3a3a3a };
export const PARIS_BUILDINGS = Object.keys(PARIS_SITES);
/** Mittelpunkte der Häuser (für Kamera, Figuren, Effekte) */
export const parisSpot = (id) => { const r = PARIS_SITES[id].r; return { x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2 }; };

const side = (r, f) => {   // Fassadenpunkt-Hilfen je Straßenseite
  const [x0, z0, x1, z1] = r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  return { n: { x: cx, z: z0, nx: 0, nz: -1, len: x1 - x0 }, s: { x: cx, z: z1, nx: 0, nz: 1, len: x1 - x0 }, e: { x: x1, z: cz, nx: 1, nz: 0, len: z1 - z0 }, w: { x: x0, z: cz, nx: -1, nz: 0, len: z1 - z0 } }[f];
};
/** Fläche an einer Fassade (along = entlang der Fassade, out = Abstand nach außen) */
const onFace = (b, F, t, y, w, h, out, col, mat = 'm') => { const along = F.nz !== 0; b.boxM(along ? F.x + t : F.x + F.nx * out, y, along ? F.z + F.nz * out : F.z + t, along ? w : 0.08, h, along ? 0.08 : w, col, mat); };

/** Zeichnet das Haus eines Betriebsgebäudes. L = Spielstufe, acc = Markenfarbe */
export function parisBuilding(b, id, L, acc = 0xa8323a) {
  const S = PARIS_SITES[id], r = S.r, [x0, z0, x1, z1] = r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  const N = Math.round(Math.min(35, L * 35 / (MAXL[id] ?? 35)));
  const floors = id === 'haus' ? 3 : N >= 16 ? 3 : N >= 7 ? 2 : 1;
  const col = N >= 10 ? 0xf1eadb : N >= 1 ? 0xe9dfc8 : 0xd5c9b0;
  const top = hausmann(b, x0, z0, x1, z1, S.f, floors, 900 + Object.keys(PARIS_SITES).indexOf(id) * 17, { col, shop: id === 'versand' || id === 'unterkunft', noRoof: true, noDoor: id === 'lager' || id === 'fuhrpark' });
  mansard(b, cx, cz, w, d, top, S.f, w * 3 + d);
  // Landeplatz: helle Platte, Randstreifen, Markierung obenauf
  const pad = (x, z, w, d, mk, heli) => {
    roof(x, z, w, 0.15, d, 0x6a6e76); roof(x, z, w - 0.8, 0.2, d - 0.8, 0x4a4e56);
    const s = Math.min(w, d) * 0.45;
    if (heli) { roof(x - s * 0.35, z, 0.5, 0.26, s, mk); roof(x + s * 0.35, z, 0.5, 0.26, s, mk); roof(x, z, s * 0.7, 0.26, 0.5, mk); }
    else { roof(x, z, s, 0.26, 0.45, mk); roof(x, z, 0.45, 0.26, s, mk); }
    for (const t of [-1, 1]) { roof(x + t * (w / 2 - 0.3), z, 0.2, 0.3, 0.2, 0xff5a3a, 'e'); roof(x, z + t * (d / 2 - 0.3), 0.2, 0.3, 0.2, 0x5ad87a, 'e'); }
  };
  const roofY = top + MS + 0.12, rx0 = x0 + INS + 0.4, rx1 = x1 - INS - 0.4, rz0 = z0 + INS + 0.4, rz1 = z1 - INS - 0.4, rw = rx1 - rx0, rd = rz1 - rz0;
  const F = side(r, S.f[0]), F2 = S.f[1] ? side(r, S.f[1]) : null;
  // Leerstand (noch nicht gebaut): geschlossene Fensterläden im Erdgeschoss, Banner
  if (N === 0) {
    for (let k = 0; k < 4; k++) onFace(b, F, -F.len / 2 + F.len * (k + 0.5) / 4, PY + 0.6, 2.2, 2.6, 0.12, 0x6a7a6a);
    onFace(b, F, 0, PY + EG + 0.4, Math.min(8, F.len - 3), 1.8, 0.14, 0xff5a3c); onFace(b, F, 0, PY + EG + 1.2, Math.min(6, F.len - 5), 0.35, 0.18, 0xffffff);
    return;
  }
  // Ladenschild (Enseigne) über dem Erdgeschoss an der Hauptseite, Markenfarbe ab Stufe 10
  onFace(b, F, 0, PY + EG - 1.05, Math.min(10, F.len - 3), 0.7, 0.14, N >= 10 ? acc : SIGN[id]);
  onFace(b, F, 0, PY + EG - 0.85, Math.min(7, F.len - 5), 0.25, 0.19, N >= 31 ? 0xd8b04a : 0xf2ead8);
  if (N >= 4) for (let k = 0; k < Math.floor(F.len / 3.2); k++) onFace(b, F, -F.len / 2 + 1.6 + k * 3.2, PY + EG + 0.25, 1.0, 0.4, 0.45, k % 2 ? 0x3f7a34 : 0xc04a5a);   // Blumenkästen
  if (N >= 10) for (const G of [F, F2].filter(Boolean)) onFace(b, G, 0, PY + EG + (floors - 1) * OG + 0.6, G.len - 1, 0.08, 1.0, 0xc8a040);   // vergoldetes Balkongitter oben
  // Funktion im Erdgeschoss und Dachaufbauten
  const Y = PY, roof = (x, z, ww, h, dd, c, m = 'm') => b.boxM(x, roofY, z, ww, h, dd, c, m);
  switch (id) {
    case 'lager': {   // große grüne Tore, Lastenaufzug mit Seilrolle, Glashalle auf dem Dach
      const n = N >= 20 ? 4 : N >= 8 ? 3 : 2;
      for (let k = 0; k < n; k++) { const t = -F.len / 2 + F.len * (k + 0.5) / n; onFace(b, F, t, Y, 3.2, 3.4, 0.1, 0x2f5a3e); onFace(b, F, t, Y + 3.4, 3.6, 0.3, 0.12, P.trim); }
      if (N >= 8) { onFace(b, F, F.len / 2 - 2, Y + EG + floors * OG - 0.6, 0.3, 1.6, 0.8, 0x2a2a2a); onFace(b, F, F.len / 2 - 2, Y + EG, 0.06, floors * OG - 1, 1.4, 0x5a5a5a); }
      if (N >= 20) { roof(cx, cz, rw * 0.7, 2.6, rd * 0.6, 0xcfe6ee, 'g'); roof(cx, cz, rw * 0.72, 0.15, 0.3, P.iron); }
      if (N >= 28) roof(rx0 + 1.5, rz0 + 1.5, 2.2, 5, 2.2, P.zinc2);
      break;
    }
    case 'trockner': {   // Lamellenläden oben, Lüftungslaternen, gläserner Trockensaal auf dem Dach
      onFace(b, F, 0, Y + EG + (floors - 1) * OG + 0.6, F.len - 1.5, 2.0, 0.12, 0x8a6a44);
      for (let y = 0; y < 2; y += 0.4) onFace(b, F, 0, Y + EG + (floors - 1) * OG + 0.7 + y, F.len - 1.6, 0.08, 0.2, 0x6a4a2a);
      const n = Math.min(4, 1 + Math.floor(N / 8)); for (let k = 0; k < n; k++) roof(rx0 + 1.5 + k * (rw - 3) / Math.max(1, n - 1), cz, 1.4, 1.6, 1.4, P.zinc2);
      if (N >= 20) { roof(cx, cz, rw * 0.6, 2.4, rd * 0.7, 0xcfe6ee, 'g'); for (let k = -1; k <= 1; k++) roof(cx + k * rw * 0.2, cz, 0.12, 2.5, rd * 0.7, P.iron); }
      break;
    }
    case 'presse': {   // Manufaktur: Werkstattfenster, gemauerter Schornstein, Kupferkessel auf dem Dach
      onFace(b, F, 0, Y + 0.4, F.len - 3, 3, 0.06, P.glass, 'w');
      const ch = 3 + Math.min(10, N * 0.4); roof(rx1 - 1.5, rz0 + 1.5, 1.8, ch, 1.8, 0xb07a5a); roof(rx1 - 1.5, rz0 + 1.5, 2.2, 0.4, 2.2, 0x8a4a3a);
      if (N >= 20) { roof(cx - 2, cz, 3.2, 2.2, 3.2, 0xb87333); b.boxM(cx - 2, roofY + 2.2, cz, 2.2, 1, 2.2, 0xc8844a); }
      break;
    }
    case 'brunnen': {   // Brunnenhaus mit Wandbrunnen, Wasserturm auf dem Dach
      onFace(b, F, 0, Y, 2.4, 2.8, 0.5, 0x2f5a3e); onFace(b, F, 0, Y + 2.8, 3, 0.5, 0.6, 0x2f5a3e);
      const h = N >= 10 ? 7 : 3.5, tw = N >= 20 ? 6 : 4;
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) roof(cx + dx * tw * 0.35, cz + dz * tw * 0.35, 0.3, h, 0.3, P.iron);
      roof(cx, cz, tw, 0.3, tw, P.iron); b.boxM(cx, roofY + h, cz, tw, 3, tw, N >= 20 ? 0x5aa08a : 0x8a9298); b.boxM(cx, roofY + h + 3, cz, tw * 0.6, 1.2, tw * 0.6, N >= 20 ? 0x5aa08a : P.zinc2);
      break;
    }
    case 'bewaesserung': {   // Kupferrohre an der Fassade, Zisterne auf dem Dach
      for (const t of [-F.len / 2 + 1, F.len / 2 - 1]) onFace(b, F, t, Y, 0.25, EG + floors * OG, 0.2, 0xb87333);
      const n = Math.min(3, 1 + Math.floor(N / 10)); for (let k = 0; k < n; k++) { roof(rx0 + 2 + k * 4, cz, 3, 2.4 + (N >= 20 ? 1 : 0), 3, 0x9aa0a6); roof(rx0 + 2 + k * 4, cz, 3.2, 0.2, 0.2, 0xb87333); }
      if (N >= 20) roof(rx1 - 3, cz, 4, 1.2, rd * 0.6, 0x5ab0c8, 'g');
      break;
    }
    case 'werkstatt': {   // Rolltor, Sheddach-Atelier, Werkzeugschild
      onFace(b, F, -F.len / 4, Y, 4, 3.4, 0.1, 0x8a8e92); for (let k = 1; k < 6; k++) onFace(b, F, -F.len / 4, Y + k * 0.56, 4.05, 0.05, 0.14, 0x6a6e72);
      if (N >= 6) for (let k = 0; k < Math.min(4, 1 + Math.floor(N / 8)); k++) { const z = rz0 + 1.5 + k * 3; b.boxM(cx, roofY, z, rw - 1, 1.8, 0.2, P.iron); b.boxM(cx, roofY, z + 1.2, rw - 1, 1.9, 2.4, 0xcfe6ee, 'g', { tilt: -0.6 }); }
      if (N >= 16) onFace(b, F, F.len / 2 - 1.5, Y + EG + 0.4, 1.2, 1.2, 0.6, 0xd8b04a);
      break;
    }
    case 'unterkunft': {   // Wohnhaus der Mitarbeiter: Balkone mit Pflanzen, Dachgarten mit Pergola
      if (N >= 10) { roof(cx, cz, rw - 1, 0.25, rd - 1, 0x4a7a3a); for (let k = 0; k < 4; k++) roof(rx0 + 1 + k * (rw - 2) / 3, rz0 + 1, 0.2, 2.6, 0.2, 0x6a4a30); roof(cx, rz0 + 1, rw - 1.6, 0.15, 0.2, 0x6a4a30); roof(rx0 + 2, cz + 1, 1, 0.5, 1, 0xf2f2ee); }
      if (N >= 20) for (let k = 0; k < 3; k++) roof(rx0 + 1.5 + k * 2.4, rz1 - 1.4, 1.2, 1.6, 1.2, 0x3f7a34);
      break;
    }
    case 'labor': {   // Stahltür, Lüftung; gläsernes Dachatelier, Antenne, Glaskuppel
      onFace(b, F, F.len / 2 - 2, Y, 1.6, 2.6, 0.1, 0x5a5a5a); onFace(b, F, F.len / 2 - 2, Y + 2.7, 0.4, 0.4, 0.15, 0x3cff7a, 'e');
      roof(rx0 + 1.2, rz0 + 1.2, 1.4, 1.2, 1.4, 0x8a8a84);
      if (N >= 8) roof(cx, cz, rw * 0.6, 2.6, rd * 0.5, 0xbfe8d8, 'g');
      if (N >= 20) { roof(rx1 - 1, rz1 - 1, 0.25, 7, 0.25, 0xc0c0c0); b.boxM(rx1 - 1, roofY + 7, rz1 - 1, 0.8, 0.4, 0.8, 0xff3a3a, 'e'); }
      if (N >= 28) b.boxM(cx, roofY + 2.6, cz, rw * 0.4, 1.4, rd * 0.35, 0xbfe8d8, 'g');
      break;
    }
    case 'solar': {   // Solarpaneele auf dem Dach, später Glasdach über dem Hof
      const rows = Math.min(Math.floor(rd / 2.2), 1 + Math.floor(N / 4));
      for (let k = 0; k < rows; k++) b.boxM(cx, roofY + 0.3, rz0 + 1.1 + k * 2.2, rw - 1, 0.12, 1.7, 0x1f2f4a, 'g', { tilt: -0.3 });
      if (N >= 25) roof(rx1 - 1.2, cz, 1.8, 1.6, 3, 0x9aa0a6);
      break;
    }
    case 'versand': {   // Boutique mit Schaufenstern und Markise in Markenfarbe, Glas-Vordach, Leuchtschild, Passage auf dem Dach
      for (const G of [F, F2].filter(Boolean)) { onFace(b, G, 0, Y + 0.3, G.len - 2, 3, 0.06, P.glass, 'w'); onFace(b, G, 0, Y + 3.4, G.len - 1.5, 0.12, 1.2, acc); }
      if (N >= 10) onFace(b, F, 0, Y + 3.9, F.len - 1, 0.1, 2.2, 0xcfe6ee, 'g');
      if (N >= 18) { b.boxM(cx, roofY + 2.2, rz0 + 0.8, rw * 0.7, 1.4, 0.3, acc, 'e'); for (const t of [-1, 1]) roof(cx + t * rw * 0.3, rz0 + 0.8, 0.2, 2.2, 0.2, P.iron); }
      if (N >= 25) { pad(cx, cz + 2, Math.min(rw * 0.45, 7), Math.min(rd * 0.35, 7), 0xe8c04a); }   // Drohnenplatz
      break;
    }
    case 'haus': {   // Stadtpalais: Eingangsportal, ab Stufe 2 Dachterrasse mit Pool, Stufe 3 Eckkuppel und Fahnen
      onFace(b, F, 0, Y, 3.2, 3.6, 0.12, 0x1f2f4a); onFace(b, F, 0, Y + 3.6, 4.4, 0.5, 0.2, N >= 10 ? 0xd8b04a : P.trim);
      if (N >= 18) { roof(cx, cz, rw - 1.2, 0.2, rd - 1.2, 0xd8cdb6); roof(cx + rw * 0.15, cz, rw * 0.4, 0.5, rd * 0.5, 0xf2f2ee); b.boxM(cx + rw * 0.15, roofY + 0.5, cz, rw * 0.36, 0.08, rd * 0.46, 0x43b9bd, 'g'); for (let k = 0; k < 3; k++) roof(rx0 + 1 + k * 2, rz1 - 1.5, 1.6, 0.45, 0.8, 0xe8e0d0); }
      if (N >= 30) { b.boxM(x1 - 3, top, z0 + 3, 5, 3.4, 5, col); b.boxM(x1 - 3, top + 3.4, z0 + 3, 4, 1.4, 4, 0x5a8aa0); b.boxM(x1 - 3, top + 4.8, z0 + 3, 2.4, 1, 2.4, 0x5a8aa0); b.boxM(x1 - 3, top + 5.8, z0 + 3, 0.5, 1.2, 0.5, 0xd8b04a);
        for (const t of [-1, 1]) { b.boxM(cx + t * 5, roofY, z0 + 1, 0.12, 4, 0.12, 0xdddddd); b.boxM(cx + t * 5 + 0.7, roofY + 3, z0 + 1, 1.4, 0.9, 0.05, acc); } }
      break;
    }
    case 'fuhrpark': {   // Garage mit Einfahrt, Glashalle, Hubschrauber-Landeplatz auf dem Dach
      onFace(b, F, -F.len / 4, Y, 4.6, 3.6, 0.1, 0x2f3a46); onFace(b, F, -F.len / 4, Y + 3.6, 5.2, 0.4, 0.14, P.trim);
      onFace(b, F, F.len / 4, Y, 4.6, 3.6, 0.1, 0x2f3a46);
      if (N >= 10) roof(cx, cz - rd * 0.2, rw * 0.6, 1.8, rd * 0.4, 0xcfe6ee, 'g');
      if (N >= 20) { pad(cx, cz + rd * 0.2, Math.min(rw * 0.6, 11), Math.min(rd * 0.42, 11), 0xffffff, true); }
      break;
    }
  }
  // Eckkuppel (Rotunde) an Häusern mit zwei Straßenseiten
  if (N >= 26 && F2 && id !== 'haus') { const ex = S.f.includes('e') ? x1 - 2.6 : x0 + 2.6, ez = S.f.includes('n') ? z0 + 2.6 : z1 - 2.6; b.boxM(ex, top, ez, 4.4, 2.6, 4.4, col); b.boxM(ex, top + 2.6, ez, 3.6, 1.2, 3.6, P.slate); b.boxM(ex, top + 3.8, ez, 2, 0.9, 2, P.slate); if (N >= 31) b.boxM(ex, top + 4.7, ez, 0.4, 1, 0.4, 0xd8b04a); }
  // Vergoldetes Kranzgesims (Stufe 31+), Fahne (35)
  if (N >= 31) { b.boxM(cx, top - 0.3, z0 - 0.25, w + 0.5, 0.18, 0.06, 0xd8b04a); b.boxM(cx, top - 0.3, z1 + 0.25, w + 0.5, 0.18, 0.06, 0xd8b04a); }
  if (N >= 35) { b.boxM(rx0 + 0.6, roofY, rz0 + 0.6, 0.12, 4.5, 0.12, 0xdddddd); b.boxM(rx0 + 1.3, roofY + 3.5, rz0 + 0.6, 1.4, 0.9, 0.05, acc); }
}
