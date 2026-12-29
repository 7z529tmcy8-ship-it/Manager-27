// Spielstand im Browser (localStorage). Fehler beim Speichern brechen das Spiel nie ab.
import { newGame } from './economy.js';
import { setCustom, WORLDS, PARIS_WORLD } from './data.js';
const OLD_W12 = 11;   // frühere Welt 12 „A New Life“ (Paris-Karte)

export const KEY = 'rif-empire-v1';

export const BACKUP = 'rif-empire-backup-vorwelten';
export const META = 'rif-empire-meta';
export const slotKey = (w) => `rif-empire-welt${w}`;

export function load(storage = globalThis.localStorage, key = KEY) {
  try {
    const raw = storage?.getItem(key);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (s?.v !== 1) return null;
    // Spielstände von vor dem Welten-System: als Sicherung ablegen, dann neu anfangen
    if (!s.wv) { try { if (!storage.getItem(BACKUP)) storage.setItem(BACKUP, raw); } catch { /* egal */ } return null; }
    // Welt 12 „A New Life“ (Immobilien, Festival) wurde entfernt: zurück nach Saint-Valéry, das Geld kommt mit
    if ((s.world ?? 0) >= WORLDS.length || s.immo || ((s.world ?? 0) === OLD_W12 && s.map === 'paris')) {
      const last = PARIS_WORLD, cash = Math.max(0, Math.round((s.cash ?? 0) - (s.loan ?? 0) - (s.debt ?? 0)));
      let n = key === slotKey(last) ? null : load(storage, slotKey(last));
      if (key !== slotKey(s.world ?? 0)) try { storage.removeItem(slotKey(s.world ?? 0)); } catch { /* egal */ }
      if (!n) { n = newGame(); n.world = last; n.map = WORLDS[last].theme; n.company = s.company; n.player = s.player; n.archive = s.archive ?? []; n.playPrev = s.playPrev ?? 0; }
      n.cash += cash; n.flags = { ...(n.flags ?? {}), w12weg: true };
      try { storage.setItem(key, JSON.stringify(n)); const m = JSON.parse(storage.getItem(META) ?? '{}'); if ((m.max ?? 0) > last) storage.setItem(META, JSON.stringify({ ...m, max: last })); } catch { /* egal */ }
      return load(storage, key) ?? n;
    }
    // Fehlende Felder aus neueren Versionen ergänzen
    const base = newGame(s.seed);
    for (const k in base) if (!(k in s)) s[k] = base[k];
    for (const k in base.sliders) if (!(k in s.sliders)) s.sliders[k] = base.sliders[k];
    for (const k in base.upgrades) if (!(k in s.upgrades)) s.upgrades[k] = 0;
    for (const f of s.fields) f.strain ??= 'beldia';
    s.event = null;                       // alte Entscheidungsfenster gibt es nicht mehr
    s.lagen ??= []; s.flags ??= {};
    s.nid ??= 0; for (const n of s.log) { if (!n.id) n.id = ++s.nid; n.cat ??= 'betrieb'; }
    s.readId ??= s.nid;
    s.custom ??= []; s.custom = s.custom.filter((c) => s.strains.includes(c.id)); setCustom(s.custom);   // Reste aus einer anderen Welt entfernen
    s.land ??= []; s.ext ??= []; s.hashLines ??= []; s.recipes ??= []; s.brand ??= { level: 0, sym: 'stern', col: 0 }; s.plots ??= {}; s.rival ??= { beaten: 0 }; s.map ??= 'gruen'; s.marina ??= { level: 0 }; s.fleet ??= { level: 0, trips: 0, caught: 0 }; s.port ??= { level: 0, trips: 0, kg: 0, dh: 0 }; s.canopy ??= { level: 0 }; s.club ??= { owned: false, level: 0, name: 'Club Taziri', wall: 0, neon: 0, pool: false }; s.res ??= { owned: false, style: 'palast', parts: [], cars: [], colors: { wall: 0, roof: 4, accent: 0, pool: 0 } }; s.sec ??= { guards: [], arms: {}, nid: 1 }; delete s.vel;
    s.lagen = s.lagen.filter((l) => l.id !== 'pruefung');
    delete s.immo; delete s.fest; delete s.portal;   // Reste aus Welt 12
    return s;
  } catch { return null; }
}

/** Entwickler-Ansicht: nichts speichern */
let NOSAVE = false;
export const setNoSave = (v) => { NOSAVE = !!v; };
export function save(s, storage = globalThis.localStorage) {
  if (NOSAVE) return true;
  try { storage?.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
/** Welten: höchste freigeschaltete Welt */
export function maxWorld(storage = globalThis.localStorage) { try { return JSON.parse(storage?.getItem(META) ?? '{}').max ?? 0; } catch { return 0; } }
export function setMaxWorld(w, storage = globalThis.localStorage) { if (NOSAVE) return; try { storage?.setItem(META, JSON.stringify({ max: Math.max(w, maxWorld(storage)) })); } catch { /* egal */ } }
/** Aktuelle Welt ablegen und eine andere laden (null, wenn es dort noch keinen Stand gibt) */
export function stash(s, storage = globalThis.localStorage) { if (NOSAVE) return true; try { storage?.setItem(slotKey(s.world ?? 0), JSON.stringify(s)); return true; } catch { return false; } }
export const loadSlot = (w, storage = globalThis.localStorage) => load(storage, slotKey(w));

export function wipe(storage = globalThis.localStorage) { if (NOSAVE) return; try { storage?.removeItem(KEY); } catch { /* egal */ } }
