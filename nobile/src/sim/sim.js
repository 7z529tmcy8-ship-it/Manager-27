// Terra Nobile – Spiellogik. Rein rechnend (kein DOM), damit sie sich mit node --test prüfen lässt.
// Ablauf: tick() rechnet eine Spielstunde. Ereignisse für Anzeige und 3D-Welt landen in der Rückgabe-Liste.
import { WORLDS, GRAPES, TRUFFLES, UPGRADES, PLOTS, VINTAGES, VINE_STAGE, MONTHS, upgCost, eur, fmt } from './data.js';

export const SAVE_KEY = 'terra-nobile-v1';
const YEAR0 = 2027;
const rnd = () => Math.random();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

export function newGame(world = 0, carry = null) {
  const W = WORLDS[world];
  const s = {
    v: 1, world, cash: carry ? carry.cash : W.start.cash, day: 2, hour: 7, ruf: carry ? Math.min(40, carry.ruf * 0.6) : 12,
    plots: {}, upg: Object.fromEntries(Object.keys(UPGRADES).map((k) => [k, ['haus', 'keller'].includes(k) ? 1 : 0])),
    grapes: W.grapes.filter((g) => GRAPES[g].cost === 0), own: carry?.own ?? [], ownT: carry?.ownT ?? [],
    truffles: W.truffles.filter((t) => TRUFFLES[t].cost === 0),
    cellar: [], nid: 1, fresh: [], feinkost: 0, harvest: {}, ageRule: 'gute', weather: 'normal', loss: {},
    offers: [], contracts: [], log: [], lid: 0, market: null, stats: { bottles: 0, revenue: 0, truffleKg: 0, crosses: 0, best: 0, vintages: 0 },
    life: carry?.life ?? { revenue: 0 }, today: { in: 0, out: 0 }, yesterday: { in: 0, out: 0 }, shop: carry?.shop ?? { name: 'Cantina Nobile', theme: 0 },
    seenIntro: !!carry,
  };
  for (const id of W.start.plots) s.plots[id] = { grape: W.start.plant[id], age: 24 };
  s.weather = rollWeather();
  s.offers = makeOffers(s, 3);
  log(s, `Willkommen in ${W.town}. Deine ersten zwei Lagen tragen schon Reben.`, 'info');
  return s;
}

export function load(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(SAVE_KEY); if (!raw) return null;
    const s = JSON.parse(raw); if (s?.v !== 1) return null;
    const base = newGame(s.world ?? 0);
    for (const k in base) if (!(k in s)) s[k] = base[k];
    for (const k in base.upg) s.upg[k] ??= 0;
    for (const k in base.stats) s.stats[k] ??= 0;
    return s;
  } catch { return null; }
}
export function save(s, storage = globalThis.localStorage) { try { storage?.setItem(SAVE_KEY, JSON.stringify(s)); } catch { /* voll oder privat – egal */ } }

// ---------- Hilfen ----------
export const month = (s) => s.day % 12;
export const year = (s) => YEAR0 + Math.floor(s.day / 12);
export const dateText = (s) => `${MONTHS[month(s)]} ${year(s)}`;
export const worldOf = (s) => WORLDS[s.world];
export const plotsOf = (s) => PLOTS[WORLDS[s.world].id];
export const plotDef = (s, id) => plotsOf(s).find((p) => p.id === id);
export const cap = (s) => WORLDS[s.world].cap;
export function grapeOf(s, id) { return GRAPES[id] ?? s.own.find((g) => g.id === id) ?? GRAPES.vermentino; }
export function truffleOf(s, id) { return TRUFFLES[id] ?? s.ownT.find((t) => t.id === id) ?? TRUFFLES.sommer; }
export function log(s, text, cat = 'info') { s.log.unshift({ id: ++s.lid, day: s.day, text, cat }); if (s.log.length > 60) s.log.length = 60; }
export const cellarCap = (s) => [8000, 15000, 26000, 42000, 65000, 100000, 150000, 230000, 350000, 520000, 800000][s.upg.keller];
export const bottlesIn = (s) => s.cellar.reduce((a, c) => a + c.bottles, 0);
export const rufMul = (s) => 0.8 + s.ruf / 125;
export const decayRate = (s) => Math.max(0.04, 0.28 - s.upg.kuehl * 0.024);
export const harvestSpeed = (s) => 0.11 * (1 + s.upg.lese * 0.32);          // Anteil einer Lage je Arbeitsstunde
export const harvestLoss = (s) => Math.max(0.01, 0.08 - s.upg.lese * 0.007);
export const dogs = (s) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12][s.upg.hunde];
export function rollWeather() { const tot = VINTAGES.reduce((a, v) => a + v.w, 0); let r = rnd() * tot; for (const v of VINTAGES) { r -= v.w; if (r <= 0) return v.id; } return 'normal'; }
export const weatherOf = (s) => VINTAGES.find((v) => v.id === s.weather) ?? VINTAGES[0];
const harvestMonth = (g) => (g.late ? 9 : 8);
/** Rebstadium einer Lage für die Anzeige (0–9) */
export function stageOf(s, id) {
  const p = s.plots[id]; if (!p?.grape) return 0;
  const m = month(s), g = grapeOf(s, p.grape);
  if (p.age < 3) return Math.min(2, VINE_STAGE[m]);                // frisch gepflanzt: junge Stöcke
  if (p.done === year(s) && m >= 8) return m >= 10 ? 9 : 8;
  if (m === 8 && g.late) return 6;                                  // späte Sorten färben im September noch
  if (m === 9 && !g.late) return 8;
  return VINE_STAGE[m];
}
/** Wert einer Flasche dieses Jahrgangs heute */
export function bottlePrice(s, c) {
  const g = grapeOf(s, c.g), q = clamp(1 + (c.pts - 85) * 0.07, 0.4, 2.6), yrs = c.age / 12, gain = 0.2 + s.upg.fass * 0.03;
  const a = yrs <= g.peak ? 1 + gain * yrs : Math.max(0.6, 1 + gain * g.peak - 0.04 * (yrs - g.peak));
  return g.price * 1.8 * q * a * rufMul(s) * (WORLDS[s.world].id === 'lavandes' ? 1.15 : 1);
}
export const cellarValue = (s) => s.cellar.reduce((a, c) => a + c.bottles * bottlePrice(s, c), 0);
export const freshValue = (s) => s.fresh.reduce((a, f) => a + f.g / 1000 * truffleOf(s, f.t).price * f.f, 0);
export function plotYield(s, id) {
  const p = s.plots[id], g = grapeOf(s, p.grape), def = plotDef(s, id);
  const young = p.age < 12 ? 0.4 : 1, hot = s.weather === 'heiss' ? 1 + s.upg.wasser * 0.03 : 1;
  return g.yield * weatherOf(s).yield * (1 + s.upg.wasser * 0.045) * hot * young * (s.loss[id] ?? 1) * (0.9 + def.terroir * 0.2);
}
export function vintagePts(s, id) {
  const p = s.plots[id], g = grapeOf(s, p.grape), def = plotDef(s, id);
  const bal = 1 - Math.abs(g.sugar - g.acid) * 0.5 + (g.pts ?? 0);
  return clamp(Math.round(80 + bal + def.terroir * 5 + s.upg.kelter * 0.95 + s.upg.pflege * 0.45 + (g.type === 'rot' ? s.upg.fass * 0.35 : 0) + weatherOf(s).pts + (rnd() * 4 - 2)), 70, 100);
}

// ---------- Kaufen ----------
export function canUpgrade(s, id) { const l = s.upg[id]; return l < cap(s) && l < 10 && s.cash >= upgCost(id, l); }
export function buyUpgrade(s, id) {
  const l = s.upg[id]; if (l >= cap(s) || l >= 10) return { ok: false, why: 'In dieser Welt geht es nicht höher.' };
  const c = upgCost(id, l); if (s.cash < c) return { ok: false, why: `Dir fehlen ${eur(c - s.cash)}.` };
  s.cash -= c; s.today.out += c; s.upg[id] = l + 1; s.ruf = Math.min(100, s.ruf + 0.6);
  log(s, `${UPGRADES[id].name}: ${UPGRADES[id].steps[l]} ist fertig.`, 'bau');
  return { ok: true, lvl: l + 1 };
}
export function plotCost(s, id) { return plotDef(s, id).cost; }
export function buyPlot(s, id, grape) {
  const d = plotDef(s, id); if (!d || s.plots[id]) return { ok: false, why: 'Gehört dir schon.' };
  if (s.cash < d.cost) return { ok: false, why: `Dir fehlen ${eur(d.cost - s.cash)}.` };
  s.cash -= d.cost; s.today.out += d.cost;
  s.plots[id] = d.kind === 'v' ? { grape: grape ?? s.grapes[0], age: 0 } : { tr: grape ?? s.truffles[0], age: 0 };
  log(s, d.kind === 'v' ? `Neue Lage gekauft und mit ${grapeOf(s, s.plots[id].grape).name} bepflanzt.` : `Trüffelhain angelegt: junge Eichen mit ${truffleOf(s, s.plots[id].tr).name}-Sporen.`, 'bau');
  return { ok: true };
}
export const replantCost = (s, kind) => (kind === 'v' ? 2500 + s.upg.haus * 400 : 4000);
export function replant(s, id, what) {
  const p = s.plots[id], d = plotDef(s, id); if (!p) return { ok: false, why: 'Lage gehört dir nicht.' };
  const c = replantCost(s, d.kind); if (s.cash < c) return { ok: false, why: `Dir fehlen ${eur(c - s.cash)}.` };
  s.cash -= c; s.today.out += c;
  if (d.kind === 'v') { p.grape = what; p.age = 0; delete p.done; } else { p.tr = what; p.age = Math.min(p.age, 4); }
  return { ok: true };
}
export function unlockGrape(s, id) {
  const g = GRAPES[id]; if (!g || s.grapes.includes(id)) return { ok: false, why: 'Hast du schon.' };
  if (s.cash < g.cost) return { ok: false, why: `Dir fehlen ${eur(g.cost - s.cash)}.` };
  s.cash -= g.cost; s.today.out += g.cost; s.grapes.push(id); log(s, `Neue Rebsorte im Sortiment: ${g.name}.`, 'bau'); return { ok: true };
}
export function unlockTruffle(s, id) {
  const t = TRUFFLES[id]; if (!t || s.truffles.includes(id)) return { ok: false, why: 'Hast du schon.' };
  if (s.cash < t.cost) return { ok: false, why: `Dir fehlen ${eur(t.cost - s.cash)}.` };
  s.cash -= t.cost; s.today.out += t.cost; s.truffles.push(id); return { ok: true };
}
export function setSell(s, cid, sell) { const c = s.cellar.find((x) => x.id === cid); if (c) { c.sell = sell; c.hold = !sell; } }
/** Jahrgang sofort an den Händler (Preis 80 %) */
export function sellNow(s, cid) {
  const c = s.cellar.find((x) => x.id === cid); if (!c || c.state !== 'reif') return 0;
  const v = c.bottles * bottlePrice(s, c) * 0.8; earn(s, v); s.stats.bottles += c.bottles; s.cellar = s.cellar.filter((x) => x !== c); return v;
}
function earn(s, v) { s.cash += v; s.today.in += v; s.stats.revenue += v; s.life.revenue += v; }

// ---------- Lieferverträge ----------
export function makeOffers(s, n) {
  const W = WORLDS[s.world], out = [];
  for (let i = 0; i < n; i++) {
    const truf = rnd() < 0.3 && Object.keys(s.plots).some((k) => plotDef(s, k)?.kind === 't');
    const days = 3 + Math.floor(rnd() * 4), who = pick(W.restaurants);
    if (truf) { const t = pick(s.truffles); out.push({ id: `o${s.day}${i}${Math.floor(rnd() * 1e4)}`, who, kind: 't', t, kg: Math.round((2 + rnd() * 6) * (1 + s.upg.hunde * 0.4)), mul: 1.25 + rnd() * 0.4, days }); }
    else {
      const types = [...new Set(s.grapes.map((g) => grapeOf(s, g).type))];
      out.push({ id: `o${s.day}${i}${Math.floor(rnd() * 1e4)}`, who, kind: 'w', type: pick(types), pts: 84 + Math.floor(rnd() * 6) + Math.min(6, s.upg.kelter), bottles: Math.round((120 + rnd() * 380) * (1 + s.upg.vino * 0.25) / 10) * 10, mul: 1.3 + rnd() * 0.5, days });
    }
  }
  return out;
}
export function acceptOffer(s, oid) {
  const o = s.offers.find((x) => x.id === oid); if (!o) return false;
  if (s.contracts.length >= 2 + Math.floor(s.upg.vino / 2)) return false;
  s.offers = s.offers.filter((x) => x !== o); s.contracts.push({ ...o, left: o.kind === 'w' ? o.bottles : o.kg * 1000, due: s.day + o.days, earned: 0 }); return true;
}
export const contractSlots = (s) => 2 + Math.floor(s.upg.vino / 2);

// ---------- Weiterziehen ----------
export function canMove(s) { const n = s.world + 1; return n < WORLDS.length && s.cash >= WORLDS[n].price; }
export function moveWorld(s) {
  const n = s.world + 1; if (!canMove(s)) return null;
  const carry = { cash: s.cash - WORLDS[n].price + cellarValue(s) * 0.5, ruf: s.ruf, own: s.own, ownT: s.ownT, life: s.life, shop: s.shop };
  const ns = newGame(n, carry);
  log(ns, `Du hast dein Gut in ${WORLDS[s.world].town} verkauft (Keller zum halben Wert) und fängst in ${WORLDS[n].town} neu an.`, 'info');
  return ns;
}

// ---------- Eine Spielstunde ----------
export function tick(s) {
  const ev = [];
  s.hour++;
  if (s.hour >= 24) { s.hour = 0; newDay(s, ev); }
  const m = month(s), h = s.hour, work = h >= 7 && h <= 19;
  // Weinlese: startet automatisch, wenn die Trauben reif sind
  for (const [id, p] of Object.entries(s.plots)) {
    if (!p.grape) continue;
    const g = grapeOf(s, p.grape);
    if (m === harvestMonth(g) && p.done !== year(s) && p.age >= 3 && work) {
      if (!s.harvest[id]) { s.harvest[id] = 0; ev.push({ t: 'leseStart', id }); }
      s.harvest[id] = Math.min(1, s.harvest[id] + harvestSpeed(s));
      if (s.harvest[id] >= 1) { delete s.harvest[id]; p.done = year(s); ev.push(finishHarvest(s, id)); }
    }
  }
  // Trüffelsuche: die Hunde arbeiten tagsüber von selbst
  if (h >= 8 && h <= 17 && dogs(s) > 0) {
    for (const [id, p] of Object.entries(s.plots)) {
      if (!p.tr) continue;
      const t = truffleOf(s, p.tr), mat = p.age < 6 ? 0 : Math.min(1, 0.35 + (p.age - 6) / 18);
      if (!t.months.includes(m) || mat <= 0) continue;
      const g = t.yield / 10 * mat * (0.55 + dogs(s) * 0.22) * (plotDef(s, id).terroir * 0.4 + 0.8) * (s.loss[id] ?? 1) * (0.6 + rnd() * 0.8);
      addFresh(s, p.tr, g); ev.push({ t: 'fund', id, g, tr: p.tr });
    }
    // wilde Weiße Trüffel im Eichenwald (ab Hundestufe 4)
    const wild = WORLDS[s.world].wild;
    if (wild && s.upg.hunde >= 4 && TRUFFLES[wild].months.includes(m) && rnd() < 0.05 + s.upg.hunde * 0.012) {
      const g = 60 + rnd() * 240; addFresh(s, wild, g); ev.push({ t: 'fund', id: 'wald', g, tr: wild, wild: true });
    }
  }
  // Wochenmarkt / Trüffelmarkt (jeden dritten Tag um 10 Uhr): Versteigerung
  if (h === 10 && s.day % 3 === 2) { const r = auction(s); if (r) ev.push({ t: 'markt', ...r }); }
  if (h === 18) ev.push(...sales(s));
  return ev;
}
function addFresh(s, t, g) { const f = s.fresh.find((x) => x.t === t && x.f === 1); if (f) f.g += g; else s.fresh.push({ t, g, f: 1 }); s.stats.truffleKg += g / 1000; }

function finishHarvest(s, id) {
  const p = s.plots[id], g = grapeOf(s, p.grape), kg = plotYield(s, id) * (1 - harvestLoss(s)), pts = vintagePts(s, id);
  const bottles = Math.round(kg * 0.7 / 0.75), keep = s.ageRule === 'alle' || (s.ageRule === 'gute' && (pts >= 89 || g.peak >= 5));
  // Keller voll: der Rest geht sofort als Fassware an Großhändler (billig)
  const free = Math.max(0, cellarCap(s) - bottlesIn(s)), inCellar = Math.min(bottles, free), bulk = bottles - inCellar;
  if (inCellar > 0) s.cellar.push({ id: s.nid++, g: p.grape, year: year(s), bottles: inCellar, pts, age: 0, state: 'gaert', gaert: 2, sell: !keep, plot: id });
  if (bulk > 0) { const v = bulk * g.price * 0.35 * rufMul(s); earn(s, v); s.stats.bulk = (s.stats.bulk ?? 0) + bulk; log(s, `Keller voll: ${fmt(bulk)} Flaschen gingen als Fassware weg (nur ${eur(v)}). Ein größerer Weinkeller lohnt sich.`, 'warn'); }
  s.stats.vintages++; s.stats.best = Math.max(s.stats.best, pts);
  log(s, `Lese fertig: ${fmt(kg)} kg ${g.name}. Daraus werden ${fmt(bottles)} Flaschen, ${pts} Punkte.`, 'lese');
  return { t: 'leseEnde', id, kg, bottles, pts };
}

function auction(s) {
  // frische Trüffel gehen an die Meistbietenden
  const lots = s.fresh.filter((f) => f.f > 0.3 && f.g > 20); if (!lots.length) return null;
  const W = WORLDS[s.world], bids = [], buyers = W.id === 'lavandes' ? ['Maison Ferrand', 'Chef Duvallon', 'Épicerie Royale', 'Hôtel Azur'] : ['Chef Moretti', 'Casa Bellini', 'Hotel Belvedere', 'Gastronomia Sereni'];
  let total = 0, kg = 0;
  for (const f of lots) {
    const t = truffleOf(s, f.t), mul = W.marketMul * (1.0 + rnd() * 0.45) * (0.9 + s.ruf / 250), v = f.g / 1000 * t.price * f.f * mul;
    total += v; kg += f.g / 1000; bids.push({ who: pick(buyers), t: t.name, kg: f.g / 1000, v, mul });
  }
  s.fresh = s.fresh.filter((f) => !lots.includes(f)); earn(s, total);
  s.market = { day: s.day, total, kg, bids };
  log(s, `${W.market}: ${fmt(kg * 10) / 10} kg Trüffel für ${eur(total)} versteigert.`, 'markt');
  return { total, kg };
}

function sales(s) {
  const ev = []; let sold = 0, money = 0;
  const ready = () => s.cellar.filter((c) => c.state === 'reif' && c.bottles > 0);
  const take = (list, n, mul) => { let left = n, v = 0; for (const c of list) { if (left <= 0) break; const k = Math.min(left, c.bottles); c.bottles -= k; left -= k; v += k * bottlePrice(s, c) * mul; sold += k; } return { n: n - left, v }; };
  // 1) Lieferverträge zuerst
  for (const k of s.contracts) {
    if (k.kind === 'w') {
      const list = ready().filter((c) => grapeOf(s, c.g).type === k.type && c.pts >= k.pts).sort((a, b) => a.pts - b.pts);
      const r = take(list, Math.min(k.left, Math.ceil(k.bottles / Math.max(1, k.days - 1))), k.mul); k.left -= r.n; k.earned += r.v; money += r.v;
    } else {
      let need = Math.min(k.left, k.kg * 1000 / Math.max(1, k.days - 1));
      for (const f of s.fresh.filter((x) => x.t === k.t)) { const g = Math.min(need, f.g); f.g -= g; need -= g; k.left -= g; const v = g / 1000 * truffleOf(s, f.t).price * f.f * k.mul; k.earned += v; money += v; }
      s.fresh = s.fresh.filter((f) => f.g > 1);
    }
  }
  const done = s.contracts.filter((k) => k.left <= 0.5);
  for (const k of done) { s.ruf = Math.min(100, s.ruf + 2.5); log(s, `Liefervertrag erfüllt: ${k.who} zahlt ${eur(k.earned)}.`, 'verkauf'); ev.push({ t: 'vertrag', who: k.who, v: k.earned }); }
  s.contracts = s.contracts.filter((k) => k.left > 0.5);
  const sellList = () => ready().filter((c) => c.sell);
  const m = month(s), summer = m >= 5 && m <= 8 ? 1.6 : m >= 3 && m <= 9 ? 1.1 : 0.6, wm = WORLDS[s.world].id === 'lavandes' ? 1.3 : 1;
  // 2) Gäste in der Vinothek (voller Preis, die besten zuerst)
  if (s.upg.vino) { const n = Math.round((22 + s.upg.vino * 20) * summer * (0.6 + s.ruf / 90) * wm * 2); const r = take(sellList().sort((a, b) => b.pts - a.pts), n, 1.0); money += r.v; }
  // 3) Online-Weinhandlung
  if (s.upg.shop) { const n = Math.round((15 + s.upg.shop * 26) * (0.7 + s.ruf / 80) * wm * 3); const r = take(sellList().sort((a, b) => b.pts - a.pts), n, 1.08); money += r.v; s.shopToday = r.n; }
  // 4) Händler (älteste zuerst)
  const dem = Math.round((700 + s.upg.fuhr * 380) * (0.75 + s.ruf / 120) * wm);
  money += take(sellList().sort((a, b) => a.year - b.year), dem, 0.8).v;
  // 5) Export per Schiff (ab Fuhrpark 7, jeden 4. Tag)
  if (s.upg.fuhr >= 7 && s.day % 4 === 0) { const r = take(sellList(), 2500 * (s.upg.fuhr - 6), 0.95); money += r.v; if (r.n) ev.push({ t: 'schiff', n: r.n }); }
  s.cellar = s.cellar.filter((c) => c.bottles > 0);
  // 6) Trüffel, die nicht mehr bis zum Markt halten: Manufaktur oder Händler
  const old = s.fresh.filter((f) => f.f < 0.6);
  for (const f of old) {
    const v = f.g / 1000 * truffleOf(s, f.t).price * f.f;
    if (s.upg.manu) s.feinkost += v * (0.75 + s.upg.manu * 0.06); else money += v * 0.7;
  }
  s.fresh = s.fresh.filter((f) => f.f >= 0.6);
  if (s.feinkost > 1) { const v = Math.min(s.feinkost, 1500 + s.upg.manu * 2500 + s.upg.shop * 1500); s.feinkost -= v; money += v; }
  // Ruf: gute Weine sprechen sich herum
  const target = 10 + s.upg.haus * 6 + s.upg.vino * 2 + Math.max(0, s.stats.best - 85) * 1.2;
  s.ruf = clamp(s.ruf + (target - s.ruf) * 0.04, 0, 100);
  if (money > 0) { earn(s, money); s.stats.bottles += sold; ev.push({ t: 'verkauf', v: money, n: sold }); }
  return ev;
}

export const upkeep = (s) => Object.keys(s.plots).length * 150 + Object.values(s.upg).reduce((a, b) => a + b, 0) * 60;

function newDay(s, ev) {
  s.day++;
  s.yesterday = s.today; s.today = { in: 0, out: 0 };
  const u = upkeep(s); s.cash -= u; s.today.out += u;
  for (const p of Object.values(s.plots)) p.age++;
  for (const c of s.cellar) {
    if (c.state === 'gaert') { if (--c.gaert <= 0) c.state = 'reif'; continue; }
    c.age++;
    // gelagerte Weine kommen auf ihrem Höhepunkt von selbst in den Verkauf
    if (!c.sell && !c.hold && c.age / 12 >= grapeOf(s, c.g).peak) { c.sell = true; log(s, `${grapeOf(s, c.g).name} ${c.year} ist auf dem Höhepunkt und kommt jetzt in den Verkauf.`, 'keller'); }
  }
  for (const f of s.fresh) f.f = Math.max(0, f.f - decayRate(s));
  const m = month(s);
  if (m === 0) { s.weather = rollWeather(); s.loss = {}; log(s, `Neues Jahr ${year(s)}. Die Wetterleute sagen: ${weatherOf(s).name}.`, 'wetter'); ev.push({ t: 'jahr' }); }
  // Verträge: Frist abgelaufen
  for (const k of s.contracts.filter((k) => s.day > k.due)) { s.ruf = Math.max(0, s.ruf - 3); log(s, `${k.who} ist enttäuscht: Liefervertrag nicht geschafft.`, 'warn'); }
  s.contracts = s.contracts.filter((k) => s.day <= k.due);
  if (s.day % 4 === 0 || s.offers.length === 0) s.offers = makeOffers(s, 3);
  events(s, ev, m);
  ev.push({ t: 'tag' });
}

function lose(s, ids, f) { for (const id of ids) s.loss[id] = (s.loss[id] ?? 1) * (1 - f); }
function events(s, ev, m) {
  const vines = Object.keys(s.plots).filter((k) => s.plots[k].grape), groves = Object.keys(s.plots).filter((k) => s.plots[k].tr);
  const P = s.upg.pflege, say = (text, cat = 'wetter', kind) => { log(s, text, cat); ev.push({ t: 'ereignis', text, kind }); };
  if (m === 3 && rnd() < 0.35 && vines.length) {
    const f = P >= 3 ? 0.04 : 0.25; lose(s, vines, f);
    say(P >= 3 ? 'Spätfrost in der Nacht – deine Frostkerzen haben die Knospen gerettet.' : 'Spätfrost! Ein Teil der jungen Triebe ist erfroren (–25 % Ertrag). Frostkerzen helfen.', 'wetter', 'frost');
  }
  if (m >= 5 && m <= 7 && rnd() < 0.14 && vines.length) {
    const id = pick(vines), f = P >= 4 ? 0.04 : 0.4; lose(s, [id], f);
    say(P >= 4 ? 'Hagelschauer – die Hagelnetze haben gehalten.' : 'Hagel über einer Lage! 40 % der Trauben sind kaputt. Hagelnetze schützen.', 'wetter', 'hagel');
  }
  if ((m === 5 || m === 6) && s.weather === 'nass' && rnd() < 0.3 && vines.length) {
    for (const id of vines) lose(s, [id], (P >= 6 ? 0.03 : 0.15) * (1 - (grapeOf(s, s.plots[id].grape).mildew ?? 0)));
    say(P >= 6 ? 'Feuchtes Wetter, aber die Kräuter-Spritzung hält den Mehltau fern.' : 'Mehltau im feuchten Wetter: weniger Trauben in diesem Jahr.');
  }
  if (rnd() < 0.07 && (groves.length || vines.length)) {
    const safe = s.upg.hunde >= 2, id = pick(groves.length ? groves : vines); if (!safe) lose(s, [id], 0.2);
    say(safe ? 'Wildschweine am Zaun – die Hunde haben sie verjagt.' : 'Wildschweine haben nachts eine Lage durchwühlt (–20 %). Mehr Hunde schützen.', 'warn', 'schwein');
  }
  if (s.fresh.length && rnd() < 0.1) {
    if (s.upg.hunde >= 3) say('Trüffeldiebe wollten nachts in den Hain – die Hundestaffel hat sie vertrieben.', 'warn', 'dieb');
    else { for (const f of s.fresh) f.g *= 0.6; say('Trüffeldiebe! 40 % der frischen Trüffel sind weg. Eine Hundestaffel schützt.', 'warn', 'dieb'); }
  }
  const best = s.cellar.filter((c) => c.state === 'reif').sort((a, b) => b.pts - a.pts)[0];
  if (best && rnd() < 0.09) { best.pts = Math.min(100, best.pts + 2); s.ruf = Math.min(100, s.ruf + 3); say(`Ein Weinkritiker war zu Besuch: ${grapeOf(s, best.g).name} ${best.year} bekommt ${best.pts} Punkte!`, 'verkauf', 'kritiker'); }
}

/** Kennzahlen für die Anzeige */
export function summary(s) {
  return {
    cash: s.cash, profit: s.yesterday.in - s.yesterday.out, bottles: bottlesIn(s), cap: cellarCap(s), cellarValue: cellarValue(s),
    fresh: s.fresh.reduce((a, f) => a + f.g, 0) / 1000, freshValue: freshValue(s), ruf: s.ruf, upkeep: upkeep(s),
  };
}
