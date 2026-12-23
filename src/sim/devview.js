// Entwickler-Ansicht: eine Welt vollständig ausgebaut ansehen (nur zum Prüfen der Grafik).
// Läuft nur in diesem Browser-Tab (sessionStorage), speichert nichts und lässt den echten Spielstand unberührt.
import * as E from './economy.js';
import * as D from './data.js';
import * as SH from './shop.js';
import * as LAB from './lab.js';
import * as FE from './festival.js';
import * as IM from './immo.js';

const KEY = 'rif.dev';
// Kein echter Schutz (der Code ist öffentlich), nur damit Spieler nicht versehentlich hineinkommen.
const HASH = 0x03dcfb41;
export const hashPw = (t) => { let h = 0x811c9dc5; for (const c of String(t)) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
/** Code, der einen echten Spielstand direkt in Welt 12 setzt */
export const checkJump = (t) => String(t).trim().toUpperCase() === 'NEUESLEBEN';
export const checkPw = (t) => hashPw(t.trim()) === HASH;
export function devWorld() { try { const v = sessionStorage.getItem(KEY); return v == null ? null : Math.max(0, Math.min(D.WORLDS.length - 1, +v)); } catch { return null; } }
export function startDev(w) { try { sessionStorage.setItem(KEY, String(w)); } catch { /* egal */ } location.reload(); }
export function stopDev() { try { sessionStorage.removeItem(KEY); } catch { /* egal */ } location.reload(); }

/** Neuer Stand in Welt w, alles gekauft und auf höchster Stufe. Thema muss vorher gesetzt sein (setTheme). */
export function devState(w) {
  const s = E.newGame(4242);
  s.world = w; s.map = D.WORLDS[w].theme; s.company = 'Entwickler-Ansicht'; s.player = { ...(s.player ?? {}), name: 'Test' };
  s.cash = 1e15; s.reputation = 100; s.quality = 90;
  if (w === IM.IMMO_WORLD) {   // Welt 12: Besitz in allen Stufen und Nutzungen, ein Luxusviertel, ein paar Baustellen
    IM.startImmo(s); const B = IM.immoBuildings(), I = IM.immoOf(s);
    const blk = B.find((b) => b.street === 'Boulevard Saint-Valéry' && b.x > 20)?.block ?? B[0].block; IM.buyBlock(s, blk);
    const ALL = IM.BASE_MODS, ok = (b, o, k) => !IM.modBlock(b, o, k);
    for (const b of IM.blockHouses(blk)) { const o = I.b[b.id]; for (const k of ALL) if ((b.seed & 1 || !['pool', 'solar'].includes(k)) && ok(b, o, k)) o.mods.push(k); o.lv = IM.levelOf(o); }
    const uses = ['wohnen', 'gewerbe', 'restaurant', 'hotel', 'club'];
    B.filter((b) => b.block !== blk && b.x > 0 && b.x < 200 && b.z > -130 && b.z < 110).slice(0, 40).forEach((b, i) => {
      IM.buyBuilding(s, b.id); const o = I.b[b.id];
      ALL.forEach((k, j) => { if (((i * 7 + j * 3) % 10) < (i % 6) * 2 && ok(b, o, k)) o.mods.push(k); }); o.lv = IM.levelOf(o);
      const u = uses[i % 5]; o.use = IM.IMMO_USES[u].need.every((n) => o.mods.includes(n)) ? u : 'wohnen';
      if (i % 2 === 0) for (const k of IM.BIG_MODS) if (ok(b, o, k) && (i + k.length) % 3) o.mods.push(k);
      if (i % 7 === 3) { const k = ALL.find((x) => ok(b, o, x)); if (k) o.work = { kind: 'mod', to: k, h: 30, total: 48 }; }
    });
    // Komplexe aus Nachbarhäusern, sofort fertig
    for (const kind of ['passage', 'halle', 'komplex']) {
      const id = Object.keys(I.b).find((k) => IM.immoById(k).block !== blk && IM.cxGroup(s, k).length >= 2); if (!id) continue;
      const r = IM.buildComplex(s, id, kind); if (!r.ok) continue;
      for (const k of I.cx[r.cid].ids) { const o = I.b[k]; o.work = null; o.cx = r.cid; if (IM.IMMO_CX[kind].use) o.use = IM.IMMO_CX[kind].use; }
    }
    FE.buyLot(s, 'ost'); FE.buyLot(s, 'west'); FE.buildPreset(s);   // Festivalgelände mit Beispielanlage
    for (const [k, x, z, r, o] of [['stage_m', 175, 240, 2, { parts: { led: 1, rig: 1 } }], ['stage_s', 126, 245, 1, { parts: { rig: 1 } }], ['resto', 145, 238, 2], ['backst', 140, 251, 2], ['bus', 194, 247, 0], ['artist', 157, 252, 2],
      ['sail', 145, 247, 0], ['tree', 133, 238, 0], ['graffiti', 155, 244.5, 0], ['vipzone', 175, 251, 0], ['roof', 164, 252, 0], ['truss', 186, 236, 0], ['led', 167, 247.5, 2], ['drinks', 152, 237, 2], ['seats', 160, 238, 0], ['fence', 131, 252.5, 0], ['sign', 135, 244.5, 0, { t: 'BAR' }], ['lamp', 151.5, 247.5, 0], ['lights', 139, 243.5, 0]])
      FE.placeItem(s, k, x, z, r, o ?? {});
    s.cash = 1e9; s.hour = 11; s.log = []; s.flags = { ...(s.flags ?? {}), dev: true };
    return s;
  }
  const rep = (f, n = 60) => { for (let i = 0; i < n; i++) { let x; try { x = f(); } catch { break; } if (!x?.ok) break; } };
  const tryf = (f) => { try { f(); } catch { /* fehlt in dieser Welt */ } };
  for (const k of Object.keys(D.UPGRADES)) rep(() => E.buyUpgrade(s, k));
  for (const k of D.LAND_ORDER) tryf(() => E.buyLand(s, k));
  rep(() => E.buyField(s), 200);
  for (const st of D.STRAINS) tryf(() => E.unlockStrain(s, st.id));
  const ids = s.strains.slice(-8);
  s.fields.forEach((f, i) => { f.strain = ids[i % ids.length]; f.stage = 0.7 + ((i * 37) % 25) / 100; rep(() => E.buildGreenhouse(s, i), 8); });
  const types = ['farm', 'farm', 'lager', 'ranch', 'logistik', 'farm', 'ranch', 'lager', 'farm', 'logistik'];
  D.PLOT_ORDER.forEach((id, i) => { tryf(() => { if (E.buyPlot(s, id).ok) rep(() => E.buildPlot(s, id, types[i]), 8); }); });
  rep(() => E.hireWorker(s, true), 40); rep(() => E.hireGuard(s), 12);
  tryf(() => { if (E.buyResidenz(s).ok) { for (let k = 0; k < 2; k++) for (const p of Object.keys(D.RES_PARTS)) E.buildResPart(s, p); for (const c of Object.keys(D.RES_CARS)) E.buyCar(s, c, 1); } });
  rep(() => E.buildClub(s), 8); tryf(() => E.buildClubPool(s));
  rep(() => E.buildMarina(s), 8); rep(() => E.buildFleet(s), 8); rep(() => E.buildPort(s), 12);
  rep(() => E.buildCanopy(s), 12); tryf(() => E.buildGarden(s));
  rep(() => E.buildHacienda(s), 12); for (let k = 0; k < 2; k++) for (const p of Object.keys(D.HAC_PARTS)) tryf(() => E.buildHacPart(s, p));
  for (const id of Object.keys(D.GP)) rep(() => E.buildGP(s, id), 8);
  rep(() => E.buyBrand(s), 8); tryf(() => E.setBrand(s, 'krone', 0));
  for (const id of D.HASH_ORDER) tryf(() => E.buyHashLine(s, id));
  rep(() => LAB.buildRoom(s), 6);
  tryf(() => SH.openShop(s, {})); rep(() => SH.upgradePacking(s), 12); rep(() => E.buildVZ(s), 12);
  for (const id of Object.keys(D.EXTRAS)) tryf(() => E.buyExtra(s, id));
  s.inventory = 400; s.cash = 1e9; s.hour = 11; s.attention = 0; s.log = []; s.lagen = [];
  s.flags = { ...(s.flags ?? {}), dev: true };
  return s;
}
