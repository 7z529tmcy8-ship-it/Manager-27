// Welt 12 „Festival Empire“ – Phase 1: Gelände kaufen und frei bebauen.
// Jedes Bauteil liegt auf einem 1-m-Raster, lässt sich drehen (4 Richtungen), verschieben, kopieren, einfärben und verkaufen.
// Die Werte je Bauteil (show, cap, rev, vip, wc, park, entry) sind schon für Phase 2 (Konzerte, Wirtschaft) angelegt.
import { FEST } from '../world/paris.js';
import { pay, gain, note } from './economy.js';

export const FEST_LOTS = {
  ost:  { name: 'Kesselhof (Ost)', price: 3e7, text: 'Haupteingang an der Rue du Sud, Kesselhaus, Platz für die Mainstage.' },
  west: { name: 'Webereihof (West)', price: 4.5e7, need: 'ost', text: 'Alte Weberei mit Stahlvordach, Nebeneingang an der Rue des Arts.' },
};
export const FEST_CATS = { buehne: 'Bühnen', technik: 'Technik', vip: 'VIP', gastro: 'Essen & Trinken', infra: 'Infrastruktur', deko: 'Deko', boden: 'Boden' };
/** Farben zum Einfärben (Container, Banner, Planen) */
export const FEST_COLORS = [0xb8322a, 0x2f5f8a, 0x3a7a4a, 0xe8a530, 0xd8d8d0, 0x30363b, 0xe0662a, 0x7a4a8a, 0x1f8a8a, 0xe84a8a];
/** Bauteile: Größe (Meter, w quer, d in Blickrichtung), Preis, Werte für später. front = Seite, an der Besucher stehen. walk = begehbar (Boden, Wege). */
export const FEST_ITEMS = {
  // Bühnen
  stage_s: { cat: 'buehne', name: 'Kleine Bühne', w: 10, d: 6, h: 6, cost: 8e5, show: 10, cap: 800, parts: { rig: 1.5e5 }, text: 'Kompakte Stahlbühne mit DJ-Pult und Lautsprechern.' },
  stage_m: { cat: 'buehne', name: 'Mittlere Bühne', w: 18, d: 10, h: 10, cost: 3e6, show: 25, cap: 3000, parts: { led: 6e5, rig: 4e5 }, text: 'Überdachte Traversenbühne mit LED-Wand und Lautsprechertürmen.' },
  stage_l: { cat: 'buehne', name: 'Mainstage', w: 30, d: 20, h: 15, cost: 9e6, show: 50, cap: 12000, parts: { led: 1.5e6, wings: 1.2e6, runway: 6e5, rig: 1.4e6, backstage: 9e5 }, text: 'Große Bühne mit Dach, LED-Wänden, Seitenflügeln, Laufsteg, Lichttechnik und Backstage.' },
  // Technik
  truss:   { cat: 'technik', name: 'Stahlgerüst', w: 2, d: 2, h: 8, cost: 6e4, show: 1, text: 'Gitterturm aus Stahl, trägt Licht und Banner.' },
  roof:    { over: true, walk: true, cat: 'technik', name: 'Dachkonstruktion', w: 8, d: 6, h: 6, cost: 2.4e5, show: 2, color: 5, text: 'Traversendach auf vier Gitterstützen.' },
  dj:      { top: true, cat: 'technik', name: 'DJ-Pult', w: 3, d: 2, h: 1.6, cost: 5e4, show: 2, text: 'Pult mit Plattenspielern und Mischpult.' },
  runway:  { cat: 'technik', name: 'Laufsteg', w: 3, d: 8, h: 1.2, cost: 9e4, show: 2, text: 'Steg in die Menge.' },
  speaker: { top: true, cat: 'technik', name: 'Lautsprecher', w: 2, d: 2, h: 5, cost: 1.2e5, show: 3, sound: 1, text: 'Turm aus Bass- und Hochtönern.' },
  led:     { cat: 'technik', name: 'LED-Wand', w: 6, d: 1, h: 5, cost: 3e5, show: 4, text: 'Bildschirmwand für Logo und Muster.' },
  spot:    { top: true, cat: 'technik', name: 'Scheinwerfer', w: 1, d: 1, h: 4, cost: 3e4, show: 1, light: 1, text: 'Beweglicher Scheinwerfer auf Stativ.' },
  laser:   { top: true, cat: 'technik', name: 'Laser', w: 1, d: 1, h: 2, cost: 6e4, show: 2, light: 1, text: 'Farbiger Showlaser.' },
  fog:     { top: true, cat: 'technik', name: 'Nebelmaschine', w: 1, d: 1, h: 0.8, cost: 2e4, show: 1, text: 'Nebel für die Lichtstrahlen.' },
  fx:      { top: true, cat: 'technik', name: 'Konfetti & Feuerwerk', w: 2, d: 2, h: 1, cost: 1.5e5, show: 3, text: 'Konfettikanone und Feuerwerksbatterie fürs Finale.' },
  // VIP
  vipdeck: { deck: true, cat: 'vip', name: 'VIP-Plattform', w: 8, d: 6, h: 1.6, cost: 4e5, vip: 40, text: 'Erhöhte Holzplattform mit Glasgeländer.' },
  lounge:  { top: true, cat: 'vip', name: 'VIP-Lounge', w: 4, d: 3, h: 1, cost: 1.2e5, vip: 12, color: 7, text: 'Sofas und Tischchen.' },
  vipzone: { cat: 'vip', name: 'Privater Bereich', w: 8, d: 8, h: 1, cost: 1.5e5, vip: 30, walk: true, text: 'Abgesperrter Zuschauerbereich mit Kordeln.' },
  sunroof: { over: true, walk: true, cat: 'vip', name: 'Sonnendach', w: 6, d: 6, h: 3.5, cost: 1e5, color: 4, text: 'Holzpergola mit Stoffdach.' },
  vipbar:  { top: true, cat: 'vip', name: 'VIP-Bar', w: 4, d: 2, h: 2.8, cost: 1.8e5, rev: 3, vip: 5, text: 'Bar mit Rückwand und Flaschenregal.' },
  stairs:  { cat: 'vip', name: 'Treppe', w: 2, d: 3, h: 1.6, cost: 3e4, walk: true, text: 'Treppe auf Plattformen.' },
  bridge:  { deck: true, cat: 'vip', name: 'Verbindungsgang', w: 2, d: 8, h: 1.6, cost: 9e4, walk: true, text: 'Erhöhter Steg zwischen Plattformen.' },
  // Essen & Trinken
  contbar: { cat: 'gastro', name: 'Containerbar', w: 6, d: 3, h: 2.6, cost: 2.2e5, rev: 5, color: 0, text: 'Schiffscontainer mit aufgeklappter Seite, Tresen und Regalen.' },
  truck:   { cat: 'gastro', name: 'Foodtruck', w: 6, d: 3, h: 2.8, cost: 1.6e5, rev: 4, color: 3, kinds: ['Crêpes', 'Burger', 'Pizza', 'Tacos', 'Glace'], text: 'Wagen mit Klappe und Theke.' },
  resto:   { cat: 'gastro', name: 'Kleines Restaurant', w: 8, d: 6, h: 3.4, cost: 4.5e5, rev: 7, color: 2, text: 'Holzpavillon mit Küche und Terrasse.' },
  drinks:  { cat: 'gastro', name: 'Getränkestand', w: 3, d: 2, h: 2.4, cost: 6e4, rev: 2, color: 1, text: 'Kleiner Stand mit Zapfanlage.' },
  seats:   { top: true, cat: 'gastro', name: 'Sitzbereich', w: 6, d: 4, h: 1, cost: 4e4, seat: 24, text: 'Biertische mit Bänken.' },
  // Infrastruktur
  gate:    { cat: 'infra', name: 'Eingangstor', w: 8, d: 2, h: 5, cost: 2e5, entry: 1500, walk: true, label: true, color: 0, text: 'Torbogen aus Stahl mit eigenem Schriftzug.' },
  tickets: { cat: 'infra', name: 'Ticketbereich', w: 6, d: 3, h: 2.6, cost: 1.2e5, entry: 1200, color: 1, text: 'Kassencontainer mit Drehkreuzen.' },
  backst:  { cat: 'infra', name: 'Backstage-Halle', w: 12, d: 8, h: 5, cost: 6e5, artist: 3, text: 'Leichtbauhalle für Garderoben und Technik.' },
  artist:  { cat: 'infra', name: 'Künstlerbereich', w: 8, d: 6, h: 2.8, cost: 2.5e5, artist: 2, color: 5, text: 'Container mit Holzdeck und Sonnenschirm.' },
  bus:     { cat: 'infra', name: 'Tourbus', w: 3, d: 12, h: 3.6, cost: 3e5, artist: 1, color: 5, text: 'Nightliner für die Künstler.' },
  wc:      { cat: 'infra', name: 'Toiletten', w: 6, d: 2, h: 2.4, cost: 8e4, wc: 800, text: 'Reihe aus sechs Kabinen.' },
  parking: { cat: 'infra', name: 'Parkplatz', w: 10, d: 10, h: 1.5, cost: 1.5e5, park: 30, text: 'Asphaltfläche mit Markierung.' },
  path:    { cat: 'infra', name: 'Fußweg', w: 2, d: 6, h: 0.1, cost: 6e3, walk: true, floor: true, text: 'Weg aus Betonplatten.' },
  fence:   { cat: 'infra', name: 'Absperrung', w: 6, d: 1, h: 1.2, cost: 1e4, text: 'Mobile Gitter.' },
  // Deko
  banner:  { cat: 'deko', name: 'Banner', w: 6, d: 1, h: 4, cost: 2e4, label: true, color: 0, text: 'Stoffbanner zwischen zwei Masten.' },
  sign:    { top: true, cat: 'deko', name: 'Schild', w: 2, d: 1, h: 2.6, cost: 8e3, label: true, color: 3, text: 'Wegweiser oder Hinweis.' },
  graffiti:{ cat: 'deko', name: 'Graffitiwand', w: 6, d: 1, h: 3, cost: 2.5e4, color: 9, text: 'Betonwand mit buntem Graffiti.' },
  lights:  { cat: 'deko', name: 'Lichterkette', w: 8, d: 1, h: 4, cost: 1.5e4, text: 'Warmweiße Glühbirnen zwischen zwei Masten.' },
  lamp:    { top: true, cat: 'deko', name: 'Laterne', w: 1, d: 1, h: 4, cost: 8e3, text: 'Industrieleuchte auf Mast.' },
  plant:   { top: true, cat: 'deko', name: 'Pflanzkübel', w: 2, d: 2, h: 2.5, cost: 6e3, text: 'Holzkübel mit Gräsern und Bäumchen.' },
  tree:    { cat: 'deko', name: 'Baum', w: 3, d: 3, h: 6, cost: 2e4, text: 'Platane im Pflanzbeet.' },
  sail:    { over: true, walk: true, cat: 'deko', name: 'Sonnensegel', w: 8, d: 8, h: 4.5, cost: 4e4, color: 4, walk: true, text: 'Dreieckige Segel über dem Platz.' },
  // Boden (darf unter anderen Bauteilen liegen)
  f_beton: { cat: 'boden', name: 'Betonplatten', w: 4, d: 4, h: 0.1, cost: 4e3, walk: true, floor: true, text: 'Glatte Betonplatten.' },
  f_asph:  { cat: 'boden', name: 'Asphalt', w: 4, d: 4, h: 0.1, cost: 3e3, walk: true, floor: true, text: 'Dunkler Asphalt.' },
  f_holz:  { cat: 'boden', name: 'Holzdeck', w: 4, d: 4, h: 0.15, cost: 8e3, walk: true, floor: true, text: 'Dunkles Holz.' },
  f_back:  { cat: 'boden', name: 'Backsteinpflaster', w: 4, d: 4, h: 0.1, cost: 6e3, walk: true, floor: true, text: 'Altes Backsteinpflaster.' },
  f_gras:  { cat: 'boden', name: 'Rasen', w: 4, d: 4, h: 0.1, cost: 2e3, walk: true, floor: true, text: 'Grüne Fläche zum Sitzen.' },
};
export const SELL_BACK = 0.7;
const FR = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // Blickrichtung (Vorderseite) je Drehung: Nord, Ost, Süd, West

export function festOf(s) {
  s.fest ??= { lots: [], items: [], nid: 0, undo: [], ver: 0 };
  return s.fest;
}
export const ownsLot = (s, k) => !!s.fest?.lots?.includes(k);
const bump = (F) => { F.ver = (F.ver ?? 0) + 1; };

export function buyLot(s, k) {
  const L = FEST_LOTS[k], F = festOf(s); if (!L) return { ok: false, why: 'Unbekannt.' };
  if (F.lots.includes(k)) return { ok: false, why: 'Gehört dir schon.' };
  if (L.need && !F.lots.includes(L.need)) return { ok: false, why: `Erst ${FEST_LOTS[L.need].name} kaufen.` };
  if (s.cash < L.price) return { ok: false, why: `Zu wenig Geld (${L.price.toLocaleString('de-DE')} DH).` };
  pay(s, L.price, 'kaeufe'); F.lots.push(k); bump(F);
  note(s, `Festivalgelände: ${L.name} gekauft.`, 'good', 'immobilien');
  return { ok: true };
}

/** Grundfläche [x0, z0, x1, z1] eines Bauteils */
export function footprint(it) {
  const D = FEST_ITEMS[it.k], sw = it.r % 2 ? D.d : D.w, sd = it.r % 2 ? D.w : D.d;
  return [it.x - sw / 2, it.z - sd / 2, it.x + sw / 2, it.z + sd / 2];
}
/** Mittelpunkt auf das Raster legen (Kanten auf ganzen Metern) */
export function snap(k, x, z, r) {
  const D = FEST_ITEMS[k], sw = r % 2 ? D.d : D.w, sd = r % 2 ? D.w : D.d;
  return [Math.round(x - sw / 2) + sw / 2, Math.round(z - sd / 2) + sd / 2];
}
export const frontDir = (r) => FR[((r % 4) + 4) % 4];
const over = (a, b) => a[0] < b[2] - 0.01 && a[2] > b[0] + 0.01 && a[1] < b[3] - 0.01 && a[3] > b[1] + 0.01;
const inside = (a, b) => a[0] >= b[0] - 0.01 && a[2] <= b[2] + 0.01 && a[1] >= b[1] - 0.01 && a[3] <= b[3] + 0.01;
const W = FEST.wall + 0.2;
/** Bebaubare Fläche eines Teils (ohne Mauern) */
const lotArea = (k) => { const r = FEST.lots[k].r; return [r[0] + (k === 'west' ? W : 0), r[1] + W, r[2] - (k === 'ost' ? W : 0), r[3] - W + 0.3]; };
/** Feste Hindernisse: Hallen, Vordach mit Rampe */
export const FEST_BLOCKED = [...FEST.halls.map((h) => h.r), FEST.canopy];

// ---------- Wegnetz: 1-m-Raster, Eingänge → jedes Bauteil muss erreichbar bleiben ----------
const GX0 = FEST.r[0], GZ0 = FEST.r[1], GW = FEST.r[2] - FEST.r[0], GH = FEST.r[3] - FEST.r[1];
function grid(s, items) {
  const F = festOf(s), g = new Uint8Array(GW * GH);   // 0 frei, 1 gesperrt, 2 fremdes Gelände
  const fill = (r, v) => { for (let z = Math.max(0, Math.floor(r[1] - GZ0)); z < Math.min(GH, Math.ceil(r[3] - GZ0)); z++) for (let x = Math.max(0, Math.floor(r[0] - GX0)); x < Math.min(GW, Math.ceil(r[2] - GX0)); x++) g[z * GW + x] = v; };
  fill(FEST.r, 2);
  for (const k of F.lots) { const r = lotArea(k); fill([Math.ceil(r[0]), Math.ceil(r[1]), Math.floor(r[2]), Math.floor(r[3])], 0); }   // nur ganze Zellen
  for (const r of FEST_BLOCKED) fill(r, 1);
  for (const it of items) if (!FEST_ITEMS[it.k].walk) fill(footprint(it), 1);
  return g;
}
function reach(s, g) {
  const F = festOf(s), seen = new Uint8Array(GW * GH), q = [];
  for (const G of FEST.gates) {
    if (!F.lots.includes(G.lot)) continue;
    const gx = Math.floor((G.f === 'n' ? G.x : G.x + 1.5) - GX0), gz = Math.floor((G.f === 'n' ? G.z + 1.5 : G.z) - GZ0);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -2; dx <= 2; dx++) { const i = (gz + dz) * GW + gx + dx; if (i >= 0 && i < g.length && g[i] === 0 && !seen[i]) { seen[i] = 1; q.push(i); } }
  }
  while (q.length) { const i = q.pop(), x = i % GW, z = (i / GW) | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= GW || nz >= GH) continue; const j = nz * GW + nx; if (!seen[j] && g[j] === 0) { seen[j] = 1; q.push(j); } } }
  return seen;
}
/** Ist ein Bauteil von einem Eingang aus erreichbar? (eine freie, verbundene Zelle direkt am Rand; bei Bühnen und Bars an der Vorderseite) */
function reachable(seen, it) {
  const D = FEST_ITEMS[it.k], f = footprint(it); if (D.walk) return true;
  const cells = [], x0 = Math.floor(f[0] - GX0), x1 = Math.ceil(f[2] - GX0), z0 = Math.floor(f[1] - GZ0), z1 = Math.ceil(f[3] - GZ0);
  const fr = frontDir(it.r), frontOnly = D.cat === 'buehne' || D.rev;
  for (let x = x0; x < x1; x++) { if (!frontOnly || fr[1] < 0) cells.push([x, z0 - 1]); if (!frontOnly || fr[1] > 0) cells.push([x, z1]); }
  for (let z = z0; z < z1; z++) { if (!frontOnly || fr[0] < 0) cells.push([x0 - 1, z]); if (!frontOnly || fr[0] > 0) cells.push([x1, z]); }
  return cells.some(([x, z]) => x >= 0 && z >= 0 && x < GW && z < GH && seen[z * GW + x]);
}

/** Darf das Bauteil hier stehen? (it: {k, x, z, r}, ohne id = neu; ignore = id, die beim Verschieben nicht zählt) */
export function canPlace(s, it, ignore = null) {
  const F = festOf(s), D = FEST_ITEMS[it.k]; if (!D) return { ok: false, why: 'Unbekanntes Bauteil.' };
  if (!F.lots.length) return { ok: false, why: 'Erst Gelände kaufen.' };
  const f = footprint(it);
  if (!F.lots.some((k) => inside(f, lotArea(k))) && !(F.lots.length === 2 && inside(f, [lotArea('west')[0], lotArea('ost')[1], lotArea('ost')[2], lotArea('ost')[3]])))
    return { ok: false, why: F.lots.length < 2 && inside(f, [FEST.r[0], FEST.r[1], FEST.r[2], FEST.r[3]]) ? 'Dieser Teil des Geländes gehört dir noch nicht.' : 'Außerhalb deines Geländes.' };
  if (FEST_BLOCKED.some((r) => over(f, r))) return { ok: false, why: 'Hier steht schon ein altes Gebäude.' };
  const others = F.items.filter((o) => o.id !== ignore);
  for (const o of others) {
    const OD = FEST_ITEMS[o.k], fo = footprint(o);
    if (!!OD.floor !== !!D.floor || D.over || OD.over || !over(f, fo)) continue;
    if ((D.top && OD.deck && inside(f, fo)) || (OD.top && D.deck && inside(fo, f))) continue;   // Lounge, Bar & Co. dürfen auf Plattformen stehen
    return { ok: false, why: `Überschneidet sich mit ${OD.name}.` };
  }
  if (D.floor) return { ok: true };
  // Wege: nach dem Bau muss jedes Bauteil (auch das neue) vom Eingang aus erreichbar sein
  const next = [...others, it], seen = reach(s, grid(s, next));
  const decks = next.filter((o) => FEST_ITEMS[o.k].deck).map(footprint);
  const cut = next.find((o) => !(FEST_ITEMS[o.k].top && decks.some((d) => inside(footprint(o), d))) && !reachable(seen, o));
  if (cut) return { ok: false, why: cut === it ? 'Hier kommt kein Besucher hin.' : `Versperrt den Weg zu ${FEST_ITEMS[cut.k].name}.` };
  return { ok: true };
}
/** Höhe, auf der ein Bauteil steht (auf einer Plattform = Plattformhöhe) */
export function baseY(s, it) { const D = FEST_ITEMS[it.k]; if (!D.top) return 0; const f = footprint(it); return Math.max(0, ...festOf(s).items.filter((o) => FEST_ITEMS[o.k].deck && inside(f, footprint(o))).map((o) => FEST_ITEMS[o.k].h)); }
export const itemCost = (it) => FEST_ITEMS[it.k].cost + Object.keys(it.parts ?? {}).reduce((a, p) => a + (FEST_ITEMS[it.k].parts?.[p] ?? 0), 0);

export function placeItem(s, k, x, z, r = 0, opts = {}) {
  const F = festOf(s), D = FEST_ITEMS[k]; if (!D) return { ok: false, why: 'Unbekanntes Bauteil.' };
  const [sx, sz] = snap(k, x, z, r), it = { k, x: sx, z: sz, r: ((r % 4) + 4) % 4, c: opts.c ?? D.color ?? null, t: opts.t ?? (D.label ? 'Festival' : null), v: opts.v ?? 0, parts: opts.parts ? { ...opts.parts } : {} };
  const chk = canPlace(s, it); if (!chk.ok) return chk;
  const c = itemCost(it); if (s.cash < c) return { ok: false, why: `Zu wenig Geld (${c.toLocaleString('de-DE')} DH).` };
  pay(s, c, 'kaeufe'); it.id = ++F.nid; F.items.push(it); pushUndo(F, { a: 'add', id: it.id, cost: c }); bump(F);
  return { ok: true, it };
}
const find = (F, id) => F.items.find((o) => o.id === id);
export function moveItem(s, id, x, z, r) {
  const F = festOf(s), it = find(F, id); if (!it) return { ok: false, why: 'Nicht gefunden.' };
  const rr = r == null ? it.r : ((r % 4) + 4) % 4, [sx, sz] = snap(it.k, x, z, rr), nx = { ...it, x: sx, z: sz, r: rr };
  const chk = canPlace(s, nx, id); if (!chk.ok) return chk;
  pushUndo(F, { a: 'mod', id, before: { x: it.x, z: it.z, r: it.r } }); Object.assign(it, { x: sx, z: sz, r: rr }); bump(F);
  return { ok: true, it };
}
export const rotateItem = (s, id) => { const it = find(festOf(s), id); return it ? moveItem(s, id, it.x, it.z, it.r + 1) : { ok: false, why: 'Nicht gefunden.' }; };
/** Kopie gleich daneben (erster freier Platz rechts, links, vorne, hinten) */
export function copyItem(s, id) {
  const F = festOf(s), it = find(F, id); if (!it) return { ok: false, why: 'Nicht gefunden.' };
  const f = footprint(it), w = f[2] - f[0] + 0, d = f[3] - f[1];
  let last = null;
  for (const [dx, dz] of [[w, 0], [-w, 0], [0, d], [0, -d], [w, d], [-w, -d]]) { const r = placeItem(s, it.k, it.x + dx, it.z + dz, it.r, { c: it.c, t: it.t, v: it.v, parts: it.parts }); if (r.ok) return r; last = r; }
  return { ok: false, why: last?.why ? `Kein Platz daneben (${last.why})` : 'Kein Platz daneben.' };
}
export function setItem(s, id, patch) {
  const F = festOf(s), it = find(F, id); if (!it) return { ok: false, why: 'Nicht gefunden.' };
  const before = {}; for (const k of Object.keys(patch)) before[k] = it[k];
  pushUndo(F, { a: 'mod', id, before }); Object.assign(it, patch); if (patch.t != null) it.t = String(patch.t).slice(0, 24); bump(F);
  return { ok: true };
}
/** Bühnenteil dazukaufen oder wieder abbauen (70 % zurück) */
export function togglePart(s, id, p) {
  const F = festOf(s), it = find(F, id), D = it && FEST_ITEMS[it.k]; if (!D?.parts?.[p]) return { ok: false, why: 'Gibt es hier nicht.' };
  const c = D.parts[p];
  if (it.parts?.[p]) { gain(s, c * SELL_BACK, 'sonstiges'); delete it.parts[p]; pushUndo(F, { a: 'part', id, p, on: true, cash: -c * SELL_BACK }); }
  else { if (s.cash < c) return { ok: false, why: `Zu wenig Geld (${c.toLocaleString('de-DE')} DH).` }; pay(s, c, 'kaeufe'); (it.parts ??= {})[p] = 1; pushUndo(F, { a: 'part', id, p, on: false, cash: c }); }
  bump(F); return { ok: true };
}
export function sellItem(s, id) {
  const F = festOf(s), i = F.items.findIndex((o) => o.id === id); if (i < 0) return { ok: false, why: 'Nicht gefunden.' };
  const it = F.items[i], v = Math.round(itemCost(it) * SELL_BACK);
  F.items.splice(i, 1); gain(s, v, 'sonstiges'); pushUndo(F, { a: 'del', it, v }); bump(F);
  return { ok: true, value: v };
}
function pushUndo(F, e) { F.undo.push(e); if (F.undo.length > 30) F.undo.shift(); }
/** Letzten Schritt zurücknehmen: Bauen gibt den vollen Preis zurück, Verkaufen kostet den Erlös wieder */
export function undo(s) {
  const F = festOf(s), e = F.undo.pop(); if (!e) return { ok: false, why: 'Nichts zum Zurücknehmen.' };
  if (e.a === 'add') { const i = F.items.findIndex((o) => o.id === e.id); if (i >= 0) { F.items.splice(i, 1); gain(s, e.cost, 'sonstiges'); } }
  else if (e.a === 'del') { if (s.cash < e.v) { F.undo.push(e); return { ok: false, why: 'Zu wenig Geld, um es zurückzuholen.' }; } pay(s, e.v, 'kaeufe'); F.items.push(e.it); }
  else if (e.a === 'mod') { const it = find(F, e.id); if (it) Object.assign(it, e.before); }
  else if (e.a === 'part') { const it = find(F, e.id); if (it) { if (e.on) { if (s.cash < -e.cash) { F.undo.push(e); return { ok: false, why: 'Zu wenig Geld.' }; } pay(s, -e.cash, 'kaeufe'); (it.parts ??= {})[e.p] = 1; } else { delete it.parts[e.p]; gain(s, e.cash, 'sonstiges'); } } }
  bump(F); return { ok: true, e };
}

/** Raster für das Publikum: g (0 frei/begehbar, 1 gesperrt, 2 fremd), seen (vom Eingang erreichbar), Tor-Zellen */
export function festGrid(s) {
  const F = festOf(s), g = grid(s, F.items), seen = reach(s, g), gates = [];
  for (const G of FEST.gates) if (F.lots.includes(G.lot)) gates.push([Math.floor((G.f === 'n' ? G.x : G.x + 1.5) - GX0), Math.floor((G.f === 'n' ? G.z + 1.5 : G.z) - GZ0)]);
  return { g, seen, x0: GX0, z0: GZ0, w: GW, h: GH, gates };
}
/** Kennzahlen der Anlage (Grundlage für Phase 2) */
export function festStats(s) {
  const F = festOf(s), sum = (k) => F.items.reduce((a, it) => a + (FEST_ITEMS[it.k][k] ?? 0), 0);
  const stages = F.items.filter((it) => FEST_ITEMS[it.k].cat === 'buehne');
  const show = sum('show') + stages.reduce((a, it) => a + Object.keys(it.parts ?? {}).length * 6, 0);
  const g = grid(s, F.items), seen = reach(s, g); let free = 0; for (let i = 0; i < seen.length; i++) if (seen[i]) free++;
  return { stages: stages.length, show, cap: Math.min(stages.reduce((a, it) => a + FEST_ITEMS[it.k].cap, 0), Math.round(free * 2)), area: free, bars: sum('rev'), vip: sum('vip'), wc: sum('wc'), entry: sum('entry'), park: sum('park'), value: F.items.reduce((a, it) => a + itemCost(it), 0) };
}

/** Beispielanlage im Kesselhof: Mainstage vor dem Kesselhaus, Bars, VIP-Tribüne, Eingang, Zuschauerfläche */
export const FEST_PRESET = [
  { k: 'stage_l', x: 212, z: 257, r: 1, parts: { led: 1, wings: 1, runway: 1, rig: 1, backstage: 1 } },
  { k: 'speaker', x: 226, z: 243, r: 1 }, { k: 'speaker', x: 226, z: 271, r: 1 },
  { k: 'spot', x: 228.5, z: 246.5, r: 1 }, { k: 'spot', x: 228.5, z: 267.5, r: 1 }, { k: 'laser', x: 225.5, z: 252.5, r: 1 }, { k: 'laser', x: 225.5, z: 261.5, r: 1 }, { k: 'fog', x: 224.5, z: 257.5, r: 1 }, { k: 'fx', x: 227, z: 249, r: 1 }, { k: 'fx', x: 227, z: 265, r: 1 },
  { k: 'gate', x: 205, z: 235, r: 0, t: 'FESTIVAL', c: 0 },
  { k: 'tickets', x: 215, z: 236.5, r: 0, c: 1 },
  { k: 'contbar', x: 232, z: 275.5, r: 0, c: 0 }, { k: 'contbar', x: 239, z: 275.5, r: 0, c: 3 },
  { k: 'truck', x: 246, z: 275.5, r: 0, c: 1, v: 0 }, { k: 'drinks', x: 252.5, z: 276, r: 0, c: 8 },
  { k: 'seats', x: 236, z: 268, r: 0 },
  { k: 'vipdeck', x: 263, z: 252, r: 3 }, { k: 'lounge', x: 263.5, z: 250, r: 3, c: 7 }, { k: 'vipbar', x: 265, z: 254, r: 3 }, { k: 'sunroof', x: 263, z: 252, r: 3, c: 4 }, { k: 'stairs', x: 258.5, z: 252, r: 3 },
  { k: 'wc', x: 225, z: 235, r: 2 }, { k: 'wc', x: 243, z: 235, r: 2 }, { k: 'wc', x: 250, z: 235, r: 2 },
  { k: 'banner', x: 233, z: 235.5, r: 2, t: 'BIENVENUE', c: 9 }, { k: 'lights', x: 246, z: 262.5, r: 0 }, { k: 'plant', x: 227, z: 239, r: 0 }, { k: 'plant', x: 258, z: 239, r: 0 }, { k: 'lamp', x: 240.5, z: 241.5, r: 0 }, { k: 'lamp', x: 256.5, z: 270.5, r: 0 },
  { k: 'f_holz', x: 234, z: 268, r: 0 }, { k: 'f_holz', x: 238, z: 268, r: 0 }, { k: 'f_holz', x: 261, z: 252, r: 0 }, { k: 'f_holz', x: 265, z: 252, r: 0 },
];
/** Fertige Anlagen in vier Preisklassen (ein Tipp baut alles, danach frei veränderbar) */
const deco = [{ k: 'lights', x: 246, z: 262.5, r: 0 }, { k: 'plant', x: 227, z: 239, r: 0 }, { k: 'plant', x: 258, z: 239, r: 0 }, { k: 'lamp', x: 240.5, z: 241.5, r: 0 }, { k: 'lamp', x: 256.5, z: 270.5, r: 0 }];
const WEST = [
  { k: 'stage_l', x: 150, z: 245, r: 0, parts: { led: 1, rig: 1, wings: 1 } },
  { k: 'speaker', x: 133, z: 248, r: 0 }, { k: 'speaker', x: 167, z: 248, r: 0 }, { k: 'spot', x: 134.5, z: 252.5, r: 0 }, { k: 'spot', x: 165.5, z: 252.5, r: 0 }, { k: 'laser', x: 150.5, z: 256.5, r: 0 }, { k: 'fx', x: 140, z: 256, r: 0 }, { k: 'fx', x: 160, z: 256, r: 0 },
  { k: 'contbar', x: 186, z: 240.5, r: 0, c: 2 }, { k: 'contbar', x: 186, z: 250.5, r: 0, c: 5 }, { k: 'truck', x: 124, z: 236.5, r: 0, c: 4, v: 1 }, { k: 'resto', x: 121, z: 252, r: 0, c: 6 },
  { k: 'wc', x: 193, z: 236, r: 2 }, { k: 'wc', x: 117, z: 241, r: 2 }, { k: 'drinks', x: 193.5, z: 256, r: 0, c: 3 },
  { k: 'banner', x: 150, z: 233.5, r: 0, t: 'MEGA', c: 2 }, { k: 'lights', x: 176, z: 246.5, r: 0 }, { k: 'tree', x: 196.5, z: 244.5, r: 0 },
];
export const FEST_PRESETS = {
  hinterhof: { name: 'Hinterhof-Party', text: 'Kleine Bühne, eine Bar, Getränke, Toiletten und Lichterketten – für den Anfang.', lots: ['ost'], items: [
    { k: 'stage_s', x: 212, z: 257, r: 1, parts: { rig: 1 } }, { k: 'gate', x: 205, z: 235, r: 0, t: 'FESTIVAL', c: 0 }, { k: 'wc', x: 225, z: 235, r: 2 },
    { k: 'contbar', x: 232, z: 275.5, r: 0, c: 0 }, { k: 'drinks', x: 252.5, z: 276, r: 0, c: 8 }, ...deco] },
  club: { name: 'Club-Open-Air', text: 'Mittlere Bühne mit LED, DJ-Technik, Licht, zwei Bars, Foodtruck und Sitzplätze.', lots: ['ost'], items: [
    { k: 'stage_m', x: 212, z: 257, r: 1, parts: { led: 1, rig: 1 } }, { k: 'speaker', x: 226, z: 243, r: 1 }, { k: 'speaker', x: 226, z: 271, r: 1 },
    { k: 'spot', x: 228.5, z: 246.5, r: 1 }, { k: 'spot', x: 228.5, z: 267.5, r: 1 }, { k: 'laser', x: 225.5, z: 252.5, r: 1 }, { k: 'laser', x: 225.5, z: 261.5, r: 1 }, { k: 'fog', x: 224.5, z: 257.5, r: 1 },
    { k: 'gate', x: 205, z: 235, r: 0, t: 'FESTIVAL', c: 0 }, { k: 'tickets', x: 215, z: 236.5, r: 0, c: 1 }, { k: 'wc', x: 225, z: 235, r: 2 }, { k: 'wc', x: 243, z: 235, r: 2 },
    { k: 'contbar', x: 232, z: 275.5, r: 0, c: 0 }, { k: 'contbar', x: 239, z: 275.5, r: 0, c: 3 }, { k: 'truck', x: 246, z: 275.5, r: 0, c: 1, v: 0 }, { k: 'drinks', x: 252.5, z: 276, r: 0, c: 8 },
    { k: 'seats', x: 236, z: 268, r: 0 }, { k: 'f_holz', x: 234, z: 268, r: 0 }, { k: 'f_holz', x: 238, z: 268, r: 0 }, { k: 'banner', x: 233, z: 235.5, r: 2, t: 'BIENVENUE', c: 9 }, ...deco] },
  stadtfest: { name: 'Stadtfest', text: 'Große Bühne mit allem, Lichtshow, VIP-Tribüne, Bars, Eingang mit Kassen.', lots: ['ost'], items: FEST_PRESET },
  mega: { name: 'Mega-Festival', text: 'Beide Höfe: zwei große Bühnen, Restaurant, viele Bars, VIP und Effekte.', lots: ['ost', 'west'], items: [...FEST_PRESET, ...WEST] },
};
export const PRESET_ORDER = ['hinterhof', 'club', 'stadtfest', 'mega'];
export function presetCost(id = 'stadtfest') { return (FEST_PRESETS[id]?.items ?? FEST_PRESET).reduce((a, p) => a + itemCost({ k: p.k, parts: p.parts }), 0); }
/** Vorschau einer Anlage: Zuschauer, Showqualität, Bars – auf einer Kopie gebaut */
export function presetStats(s, id) {
  const P = FEST_PRESETS[id]; if (!P) return null;
  const t = { ...s, cash: 1e15, today: { income: {}, exp: {}, invest: {} }, fest: { ...festOf(s), lots: [...new Set([...festOf(s).lots, ...P.lots])], items: [], undo: [], nid: 0 } };
  for (const p of [...P.items].sort((a, b) => (FEST_ITEMS[b.k].floor ? 1 : 0) - (FEST_ITEMS[a.k].floor ? 1 : 0))) placeItem(t, p.k, p.x, p.z, p.r, p);
  return { ...festStats(t), n: t.fest.items.length, of: P.items.length };
}
/** Was die jetzige Anlage beim Ersetzen zurückbringt */
export const replaceValue = (s) => festOf(s).items.reduce((a, it) => a + Math.round(itemCost(it) * SELL_BACK), 0);
/** Beispielanlage bauen (nur was passt und bezahlbar ist) */
export function buildPreset(s, id = 'stadtfest') {
  const P = FEST_PRESETS[id] ?? FEST_PRESETS.stadtfest;
  if (!ownsLot(s, 'ost')) return { ok: false, why: 'Erst den Kesselhof kaufen.' };
  if (P.lots.includes('west') && !ownsLot(s, 'west')) return { ok: false, why: `${P.name} braucht auch den Webereihof.` };
  const F = festOf(s), back = replaceValue(s);   // steht schon etwas, wird es ersetzt (Rücknahme wie beim Verkaufen)
  if (s.cash + back < presetCost(id)) return { ok: false, why: `Zu wenig Geld (${presetCost(id).toLocaleString('de-DE')} DH).` };
  if (F.items.length) { F.items = []; if (back) gain(s, back, 'sonstiges'); bump(F); }
  let n = 0, c = 0;
  const order = [...P.items].sort((a, b) => (FEST_ITEMS[b.k].floor ? 1 : 0) - (FEST_ITEMS[a.k].floor ? 1 : 0));
  for (const p of order) { const r = placeItem(s, p.k, p.x, p.z, p.r, p); if (r.ok) { n++; c += itemCost(r.it); } }
  festOf(s).undo = [];
  return n ? { ok: true, n, cost: c } : { ok: false, why: 'Kein Platz oder zu wenig Geld.' };
}
