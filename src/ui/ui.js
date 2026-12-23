// Bedienoberfläche: Topbar, Status, Meldungen, Navigation, Bottom-Sheets mit Reglern, Ereigniskarten, Menü.

import * as FE from '../sim/festival.js';
import * as IM from '../sim/immo.js';
import { createImmoManager } from './immomanage.js';
import { icon, plantIcon, strainIcon } from './icons.js';
import * as E from '../sim/economy.js';
import { MEX_WORLD, RIVER_WORLD, RAIL_WORLD, TRUCK_WORLD, portLevels, portName, HAC_LEVELS, HAC_PARTS, HAC_COLORS, hacPrestige, UPGRADES, PROPERTIES, SLIDERS, FIELD_SLOTS, fieldCost, STRAINS, strainOf, CYCLE_DAYS, allStrains, RARITY, LAND, LAND_ORDER, GREENHOUSE, GH_BASE, maxFields, fieldRects, EXTRAS, ARMS, GUARD, guardMax, loadout, protection, armsAttn, PLOTS, PLOT_TYPES, PLOT_ORDER, RES, RES_STYLES, RES_COLORS, RES_PARTS, RES_CARS, CAR_COLORS, prestige, CLUB, CLUB_LEVELS, CLUB_WALL, CLUB_NEON, MARINA_LEVELS, FLEET_LEVELS, HASH_LINES, HASH_ORDER, BRAND_LEVELS, BRAND_SYMBOLS, BRAND_COLORS, KOKA_WORLD, WORLDS, worldOf, worldFor, allowedLevel, worldLabel, rivalOf, PORT_LEVELS, PORT_WORLD, CANOPY_LEVELS, CANOPY_WORLD, GARDEN, VZ_LEVELS, vzLevels, vzCost , localOf, TERRA_WORLD, GP, GP_ORDER, GP_THAI, GP_COLORS, gpLevel, THAI_WORLD, PARIS_WORLD, CONCERT_LEVELS, gpIncome, upFor, plotTypesFor } from '../sim/data.js';
const CLUB_LV = CLUB_LEVELS;
import { logoSVG, LOGO_PATHS } from '../world/brand.js';
import { GOALS, currentGoal } from '../sim/goals.js';
import { LOOK, DEFAULT_LOOK } from '../world/models.js';
import { LAGEN, CATS, unread, markRead } from '../sim/news.js';
import * as LAB from '../sim/lab.js';
import { createKessel } from './kessel.js';
import { openRaid } from './raid.js';
import { PLACES } from '../world/map.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('de-DE');
const dh = (n) => `${fmt(n)} DH`;
/** Kurzform für die Topbar: ab 10 Mio als Mio/Mrd, damit nichts überläuft */
const short = (n) => { const a = Math.abs(n), f = (v, d) => v.toLocaleString('de-DE', { maximumFractionDigits: Math.abs(v) >= 100 ? 0 : d }); return a >= 9.995e11 ? `${f(n / 1e12, 2)} Bio` : a >= 9.995e8 ? `${f(n / 1e9, 2)} Mrd` : a >= 1e7 ? `${f(n / 1e6, 1)} Mio` : fmt(n); };
const sign = (n) => (n >= 0 ? '+' : '−') + fmt(Math.abs(n));
const pct = (n) => `${Math.round(n)} %`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const UP_GROUPS = [['Anbau', ['bewaesserung', 'sprinkler', 'brunnen', 'ernte', 'trockner', 'presse']], ['Betrieb', ['lager', 'werkstatt', 'solar', 'fuhrpark']], ['Leute & Schutz', ['unterkunft', 'sicherung']]];
const PROP_ICON = { dorfhaus: 'immobilien', marktstand: 'stand', werkstatt_dorf: 'garage', olivenhain: 'olive', fischerboot: 'boot', cafe: 'cafe', gaestehaus: 'hotel' };
const BUILD_INFO = {
  haus: { name: 'Wohnhaus', icon: 'immobilien', text: 'Dein Wohnhaus und Büro. Von hier aus führst du den Betrieb.' },
};

export function createUI(api) {
  // Icons in statisches HTML einsetzen
  document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = icon(el.dataset.icon, el.closest('#nav') ? 26 : 20); });

  let tab = null, sub = { plantage: 'steuerung', finanzen: 'uebersicht', labor: 'uebersicht', res: 'bauen', club: 'ausbau' }, detail = null; let carColor = 0;
  const sheet = $('sheet'), body = $('sheet-body');

  // ---------- Topbar ----------
  document.querySelectorAll('.tb-speed button').forEach((b) => b.addEventListener('click', () => api.setSpeed(+b.dataset.speed)));
  $('tb-menu').addEventListener('click', () => showMenu());
  $('tb-day').addEventListener('click', () => showMenu());
  $('tb-money').addEventListener('click', () => openTab('finanzen'));
  $('chip-heat').addEventListener('click', () => toast('Polizei-Aufmerksamkeit: Ab 40 % fährt Streife, ab 92 % droht ein Großeinsatz. Diskretion, Sicherung und Tarnfirmen senken sie.', 'info', 'police', 6000));
  $('chip-news').addEventListener('click', () => (tab === 'news' ? closeSheet() : openTab('news')));
  $('toasts').addEventListener('click', () => openTab('news'));
  document.querySelectorAll('#nav button').forEach((b) => b.addEventListener('click', () => (tab === b.dataset.tab && !detail ? closeSheet() : openTab(b.dataset.tab))));
  $('sheet-x').addEventListener('click', () => closeSheet());

  // Sheet nach unten wischen schließt es
  let sy = null;
  sheet.addEventListener('touchstart', (e) => { if (body.scrollTop <= 0 && !e.target.closest('input')) sy = e.touches[0].clientY; }, { passive: true });
  sheet.addEventListener('touchmove', (e) => { if (sy != null && e.touches[0].clientY - sy > 70) { sy = null; closeSheet(); } }, { passive: true });
  sheet.addEventListener('touchend', () => { sy = null; });

  function updateTop() {
    const s = api.s, e = E.estimate(s); syncNav(s);
    $('tb-cash').textContent = `${short(s.cash - s.debt)} DH`;
    const last = s.history.at(-1);
    const p = last ? last.profit : IM.isImmo(s) ? IM.immoEstimate(s).profit : e.profit;
    const pe = $('tb-profit'); pe.textContent = `${p >= 0 ? "+" : "−"}${short(Math.abs(p))} DH/${IM.isImmo(s) ? "Monat" : "Tag"}`; pe.className = p >= 0 ? 'pos' : 'neg';
    $('tb-daynum').textContent = `Tag ${s.day}`;
    $('tb-time').textContent = `${String(s.hour).padStart(2, '0')}:00`;
    document.querySelectorAll('.tb-speed button').forEach((b) => b.classList.toggle('on', +b.dataset.speed === api.speed));
    const a = s.attention;
    $('heat-bar').style.width = `${a}%`;
    $('heat-bar').style.background = a > 70 ? 'var(--bad)' : a > 40 ? 'var(--warn)' : 'var(--good)';
    $('heat-val').textContent = Math.round(a);
    $('chip-heat').classList.toggle('hot', a > 70);
    const cap = E.storageCap(s);
    const un = unread(s);
    $('news-val').textContent = un > 9 ? '9+' : un;
    $('chip-news').classList.toggle('has', un > 0);
    // Kleine Punkte an den Reitern, in denen eine laufende Lage gesteuert wird
    const tabs = new Set(s.lagen.map((l) => LAGEN[l.id]?.tab).filter(Boolean));
    if (s.inventory > cap * 0.85) tabs.add('plantage');
    document.querySelectorAll('#nav button').forEach((b) => {
      const on = tabs.has(b.dataset.tab), has = b.querySelector('.badge');
      if (on && !has) b.insertAdjacentHTML('beforeend', '<i class="badge"></i>'); else if (!on && has) has.remove();
    });
  }

  // ---------- Meldungen ----------
  const ICON_FOR = { good: 'leaf', bad: 'warn', money: 'geld', event: 'star', info: 'clock', warn: 'warn', goal: 'star', day: 'finanzen' };
  // Höchstens eine Meldung gleichzeitig; weitere warten (max. 3 in der Schlange, Wichtiges zuerst)
  const queue = []; let showing = false;
  function toast(text, kind = 'info', ic, ms = 3200) {
    if (queue.some((q) => q.text === text)) return;
    const item = { text, kind, ic, ms };
    if (kind === 'bad' || kind === 'goal') queue.unshift(item); else queue.push(item);
    if (queue.length > 3) queue.length = 3;
    if (!showing) nextToast();
  }
  function nextToast() {
    const it = queue.shift(); if (!it) { showing = false; return; }
    showing = true;
    const box = $('toasts'); box.innerHTML = '';
    const el = document.createElement('div'); el.className = `toast ${it.kind}`;
    el.innerHTML = `${icon(it.ic ?? ICON_FOR[it.kind] ?? 'clock', 18)}<span>${esc(it.text)}</span>`;
    box.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); nextToast(); }, 300); }, it.ms);
  }

  // ---------- Sheet ----------
  const app = $('app');
  new ResizeObserver(() => app.style.setProperty('--sheetH', `${sheet.offsetHeight}px`)).observe(sheet);
  function showSheet() { sheet.classList.remove('closed'); app.classList.add('sheet-open'); $('goal-why').classList.add('hidden'); }
  function openTab(t) {
    if (t === 'immobilien') { t = 'finanzen'; sub.finanzen = 'besitz'; }
    tab = t; detail = null; api.clearSelection?.(); api.labView?.(t === 'labor');
    document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    render(); showSheet();
  }
  function closeSheet() {
    stopPv(); api.labView?.(false);
    sheet.classList.add('closed'); app.classList.remove('sheet-open'); tab = null; detail = null; api.clearSelection?.();
    document.querySelectorAll('#nav button').forEach((b) => b.classList.remove('on'));
  }
  function openDetail(pick) {
    detail = pick; tab = null; api.labView?.(false);
    if (pick.kind === 'field') { api.s.flags.tFeld = true; api.goalCheck(); }
    document.querySelectorAll('#nav button').forEach((b) => b.classList.remove('on'));
    render(); showSheet();
  }
  function setHead(title, ic) { $('sheet-h').textContent = title; $('sheet-icon').innerHTML = icon(ic, 24); }

  function render() {
    sheet.classList.toggle('tall', (tab === 'labor' && labMode === 'mix' && !detail) || (tab === 'plantage' && !detail && IM.isImmo(api.s) && (sub.immo12 ?? 'besitz') === 'besitz' && !!(mgr?.state.edit || mgr?.state.bulk || mgr?.state.sel.length || mgr?.state.tpl)));
    if (!(tab === 'plantage' && sub.plantage === 'sorten' && book && book !== 'lab')) stopPv?.();
    const s = api.s;
    if (detail) { syncNav(s); return renderDetail(s); }
    syncNav(s);
    const W12 = IM.isImmo(s);
    const T = { welt: W12 ? renderWeltImmo : renderWelt, plantage: W12 ? renderImmo12 : renderPlantage, finanzen: W12 ? renderFinImmo : renderFinanzen, immobilien: renderImmo, personal: renderPersonal, news: renderNews, labor: renderLab }[tab];
    if (T) { const top = body.scrollTop; T(s); body.scrollTop = top; bind(); refresh(); }
  }

  // Werte, die sich laufend ändern, tragen data-v="schlüssel" und werden nur aktualisiert
  function refresh() {
    if (sheet.classList.contains('closed')) return;
    const s = api.s, e = E.estimate(s);
    const V = values(s, e);
    body.querySelectorAll('[data-v]').forEach((el) => { const v = V[el.dataset.v]; if (v != null && el.innerHTML !== String(v)) el.innerHTML = v; });
    body.querySelectorAll('[data-w]').forEach((el) => { const v = V[el.dataset.w]; if (v != null) el.style.width = `${Math.max(0, Math.min(100, v))}%`; });
    body.querySelectorAll('[data-cost]').forEach((el) => { el.disabled = E.freeCash(s) < +el.dataset.cost || (el.dataset.rep && s.reputation < +el.dataset.rep); });
    if (IM.isImmo(s)) refreshImmo();
  }

  function trendArrow(now, target) {
    const d = target - now;
    if (Math.abs(d) < 1.5) return '<span class="trend muted">→</span>';
    return d > 0 ? '<span class="trend good">▲</span>' : '<span class="trend bad">▼</span>';
  }

  function values(s, e) {
    const cap = E.storageCap(s);
    const nextCost = s.fields.length < maxFields(s) ? fieldCost(s.fields.length) : 0;
    const V = {
      quality: `${Math.round(s.quality)}${trendArrow(s.quality, e.qualityTarget)}`, qualityW: s.quality,
      equip: `${Math.round(s.equipment)}${trendArrow(0, e.equipPerDay * 3)}`, equipW: s.equipment,
      sat: `${Math.round(s.satisfaction)}${trendArrow(s.satisfaction, e.satTarget)}`, satW: s.satisfaction,
      rep: Math.round(s.reputation), repW: s.reputation,
      attn: `${Math.round(s.attention)}${trendArrow(0, e.attnPerDay * 2)}`, attnW: s.attention,
      store: `${fmt(s.inventory)} kg`, storeW: s.inventory / cap * 100, cap: `${fmt(cap)} kg`,
      prod: `${e.productionKg.toFixed(1).replace('.', ',')} kg`, eff: pct(e.efficiency * 100),
      costDay: dh(e.costTotal), incomeDay: dh(e.income), profitDay: `<span class="${e.profit >= 0 ? 'good' : 'bad'}">${sign(e.profit)} DH</span>`,
      qTarget: Math.round(e.qualityTarget), satTarget: Math.round(e.satTarget),
      equipDay: `<span class="${e.equipPerDay >= 0 ? 'good' : 'bad'}">${e.equipPerDay >= 0 ? '+' : '−'}${Math.abs(e.equipPerDay).toFixed(1).replace('.', ',')}/Tag</span>`,
      attnDay: `<span class="${e.attnPerDay <= 0 ? 'good' : 'bad'}">${e.attnPerDay > 0 ? '+' : ''}${e.attnPerDay.toFixed(1).replace('.', ',')}/Tag</span>`,
      wage: dh(e.wage), labor: `${e.labor.toFixed(1).replace('.', ',')} / ${e.laborNeed.toFixed(1).replace('.', ',')}`,
      coverage: pct(e.coverage * 100), autoEff: pct(e.autoEff * 100),
      price: `${fmt(e.price)} DH/kg`, sales: `${Math.round(e.salesCap)} kg`, demand: pct(e.demand * 100),
      invest: dh(e.invest), fund: `${dh(s.fund)}${nextCost ? ` / ${dh(nextCost)}` : ''}`, fundW: nextCost ? (s.fund / nextCost) * 100 : 100,
      free: dh(E.freeCash(s)), reserve: dh(E.reserveAmount(s)), cash: dh(s.cash), debt: dh(s.loan + s.debt), worth: dh(E.netWorth(s)),
      limit: dh(E.creditLimit(s)), market: `${fmt(s.market.price)} DH`, workers: `${s.workers.length} / ${E.beds(s)} Betten`,
      propInc: dh(e.propIncome), costQ: dh(e.costs.qualitaet), costW: dh(e.costs.wartung), costA: dh(e.costs.automation), costL: dh(e.costs.loehne),
    };
    s.fields.forEach((f, i) => { V[`f${i}`] = pct(f.stage * 100); V[`f${i}W`] = f.stage * 100; });
    for (const l of s.lagen) { V[`lage_${l.id}`] = l.progress; V[`lage_${l.id}t`] = pct(l.progress); }
    const job = s.lab?.job; V.labjob = job ? job.progress / job.hours * 100 : 0; V.labjobT = job ? `${Math.round(job.progress / job.hours * 100)} % · noch ${Math.max(1, Math.ceil((job.hours - job.progress) / (1 + UPGRADES.solar.levels[s.upgrades.solar ?? 0].lab)))} h` : '';
    if (detail?.kind === 'field') { const f = s.fields[detail.idx]; if (f) { const left = (1 - f.stage) * CYCLE_DAYS * strainOf(f.strain).growth / Math.max(1e-6, e.efficiency); V.fStage = pct(f.stage * 100); V.fLeft = e.efficiency > 0 ? `${left.toFixed(1).replace('.', ',')} Tage` : 'Stillstand'; } }
    return V;
  }

  // ---------- Bausteine ----------
  const kpi = (ic, label, key, wkey, cls = '') => `<div class="kpi"><div class="top">${icon(ic, 16)}${label}</div><b data-v="${key}"></b><div class="bar"><i data-w="${wkey}" class="${cls}"></i></div></div>`;
  const imp = (label, key, full) => `<div class="${full ? 'full' : ''}"><span>${label}</span><b data-v="${key}"></b></div>`;
  const slider = (key) => { const d = SLIDERS[key], v = api.s.sliders[key]; return `<div class="slider"><div class="head"><span>${d.name}</span><b data-sv="${key}">${v} %</b></div><input type="range" min="0" max="100" step="1" value="${v}" data-slider="${key}" style="--p:${v}%" aria-label="${d.name}"><div class="ends"><span>${d.low}</span><span>${d.high}</span></div></div>`; };
  const seg = (name, opts) => `<div class="seg">${opts.map(([k, l]) => `<button data-sub="${name}:${k}" class="${sub[name] === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const dots = (n, max) => (max > 6 ? `<span class="lvl">${n}<small>/${max}</small></span>` : `<span class="dots">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`);

  /** Welt-Grenze für eine Kauf-Aktion: Index der nötigen Welt oder null */
  function lockWorld(s, a, arg) {
    const cur = s.world ?? 0, g = (len, lvl) => { const w = worldFor(len, lvl); return w > cur ? w : null; }, need = (w) => (w > cur ? w : null);
    if (a === 'up') { const u = UPGRADES[arg]; return u ? g(u.base ?? u.levels.length - 1, (s.upgrades[arg] ?? 0) + 1) : null; }
    if (a === 'gh') return g(GH_BASE, (s.fields[+arg]?.gh ?? 0) + 1);
    if (a === 'land') return g(LAND_ORDER.length, (s.land ?? []).length + 1);
    if (a === 'plot') return g(PLOT_ORDER.length, Object.keys(s.plots ?? {}).length + 1);
    if (a === 'pbuild') { const [id, type] = String(arg).split(':'), o = s.plots?.[id], T = PLOT_TYPES[type || o?.type]; return T ? g(T.levels.length, (o?.level ?? 0) + 1) : null; }
    if (a === 'resbuy') return need(1);
    if (a === 'respart') return g(Object.keys(RES_PARTS).length, (s.res?.parts ?? []).length + 1);
    if (a === 'clubbuild') return need(1) ?? g(CLUB_LEVELS.length, (s.club?.level ?? 0) + 1);
    if (a === 'marina') return need(2) ?? g(MARINA_LEVELS.length, (s.marina?.level ?? 0) + 1);
    if (a === 'fleet') return g(FLEET_LEVELS.length, (s.fleet?.level ?? 0) + 1);
    if (a === 'port') return cur === PORT_WORLD || cur === RIVER_WORLD || cur === RAIL_WORLD || cur === TRUCK_WORLD ? null : need(PORT_WORLD);
    if (a === 'canopy') return need(CANOPY_WORLD);
    if (a === 'garden') return need(CANOPY_WORLD);
    if (a === 'brand') return g(BRAND_LEVELS.length - 1, (s.brand?.level ?? 0) + 1);
    if (a === 'room') return g(LAB.ROOMS.length - 1, (s.lab?.level ?? 0) + 1);
    if (a === 'recipe') { const rc = LAB.RECIPES.find((x) => x.id === arg); return rc ? need(rc.world) : null; }
    if (a === 'unlock') return strainOf(arg).crop === 'koka' ? need(KOKA_WORLD) : null;
    if (a === 'plant') return strainOf(String(arg).split(':')[1]).crop === 'koka' ? need(KOKA_WORLD) : null;
    return null;
  }
  /** Gesperrte Kauf-Knöpfe durch „ab Welt X“ ersetzen */
  function markLocks(root = body) {
    const s = api.s;
    root.querySelectorAll('button[data-act]').forEach((bt) => {
      const w = lockWorld(s, bt.dataset.act, bt.dataset.arg);
      if (w == null) return;
      const sp = document.createElement('span'); sp.className = 'wlock'; sp.title = worldLabel(w);
      sp.innerHTML = `${icon('welt', 14)} ab Welt ${w + 1}`; bt.replaceWith(sp);
    });
  }
  function bind() {
    markLocks();
    body.querySelectorAll('[data-slider]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const k = inp.dataset.slider; api.s.sliders[k] = +inp.value;
        if (!api.s.flags.tRegler) { api.s.flags.tRegler = true; api.goalCheck(); }
        inp.style.setProperty('--p', `${inp.value}%`);
        body.querySelector(`[data-sv="${k}"]`).textContent = `${inp.value} %`;
        refresh(); updateTop();
      });
      inp.addEventListener('change', () => api.save());
    });
    body.querySelectorAll('[data-islider]').forEach((inp) => {
      inp.addEventListener('input', () => { const k = inp.dataset.islider; if (k === 'rent') IM.setRent(api.s, +inp.value); else IM.setCare(api.s, +inp.value); inp.style.setProperty('--p', `${(inp.value - inp.min) / (inp.max - inp.min) * 100}%`); body.querySelector(`[data-isv="${k}"]`).textContent = `${inp.value} %`; refreshImmo(); updateTop(); });
      inp.addEventListener('change', () => api.save());
    });
    body.querySelectorAll('[data-sub]').forEach((b) => b.addEventListener('click', () => { const [n, k] = b.dataset.sub.split(':'); sub[n] = k; body.scrollTop = 0; render(); }));
    body.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', (ev) => { ev.stopPropagation(); act(b.dataset.act, b.dataset.arg); }));
    body.querySelectorAll('[data-fly]').forEach((b) => b.addEventListener('click', () => api.fly(b.dataset.fly)));
    body.querySelectorAll('[data-flyxz]').forEach((b) => b.addEventListener('click', () => { const [x, z] = b.dataset.flyxz.split(',').map(Number); api.flyXZ?.(x, z); }));
    body.querySelectorAll('[data-aptall]').forEach((b) => b.addEventListener('click', () => { sub.aptAll = b.dataset.aptall; renderImmoDetail(api.s, b.dataset.aptall); }));
    body.querySelector('[data-worlds]')?.addEventListener('click', () => api.select({ kind: 'worlds' }, false));
    body.querySelector('[data-brandopen]')?.addEventListener('click', () => api.select({ kind: 'brand' }, true));
    body.querySelector('[data-fleetopen]')?.addEventListener('click', () => api.select({ kind: 'fleet' }, true));
    body.querySelector('[data-portopen]')?.addEventListener('click', () => api.select({ kind: 'port' }, true));
    body.querySelectorAll('[data-plotfly]').forEach((b) => b.addEventListener('click', () => api.select({ kind: 'plot', id: b.dataset.plotfly }, true)));
    body.querySelector('[data-raid]')?.addEventListener('click', () => {
      const s = api.s, su = E.raidSetup(s); api.pauseFor('raid', true);
      openRaid({ ...su, onEnd: (win) => { api.pauseFor('raid', false); if (win == null) return; const r = E.raidResult(s, win); api.changed(); updateTop(); if (r.win) { api.buildSound?.(); toast(`Beute: ${r.loot.toLocaleString('de-DE')} DH aus dem Tresor von ${rivalOf(s).leader}.`, 'good', 'geld', 4500); } render(); } });
    });
    body.querySelectorAll('[data-xb]').forEach((b) => b.addEventListener('click', (ev) => { ev.stopPropagation(); api.select({ kind: 'building', id: b.dataset.xb }, true); }));
    body.querySelectorAll('[data-gosub]').forEach((b) => b.addEventListener('click', () => { const [n, k] = b.dataset.gosub.split(':'); sub[n] = k; openTab(n); }));
    body.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => openTab(b.dataset.goto)));
    body.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => openTab(b.dataset.open)));
    body.querySelectorAll('[data-landfly]').forEach((b) => b.addEventListener('click', () => api.select({ kind: 'land', id: b.dataset.landfly }, true)));
  }

  function act(a, arg) {
    const s = api.s; let r;
    if (a === 'field') r = E.buyField(s);
    else if (a === 'up') r = E.buyUpgrade(s, arg);
    else if (a === 'ext') r = E.buyExtra(s, arg);
    else if (a === 'marina') r = E.buildMarina(s);
    else if (a === 'hashline') r = E.buyHashLine(s, arg);
    else if (a === 'fleet') r = E.buildFleet(s);
    else if (a === 'port') r = E.buildPort(s);
    else if (a === 'canopy') r = E.buildCanopy(s);
    else if (a === 'garden') r = E.buildGarden(s);
    else if (a === 'vz') r = E.buildVZ(s);
    else if (a === 'hacbuild') r = E.buildHacienda(s);
    else if (a === 'gpbuild') r = E.buildGP(s, arg);
    else if (a === 'hacpart') r = E.buildHacPart(s, arg);
    else if (a === 'recipe') r = LAB.buyRecipe(s, arg);
    else if (a === 'brand') r = E.buyBrand(s);
    else if (a === 'discard') { const st = (s.custom ?? []).find((x) => x.id === arg); r = LAB.discardCustom(s, arg); if (r.ok) { book = null; bookFilter = 'eigene'; undoList = [st]; } }
    else if (a === 'clubbuild') r = E.buildClub(s);
    else if (a === 'clubpool') r = E.buildClubPool(s);
    else if (a === 'resbuy') r = E.buyResidenz(s);
    else if (a === 'respart') r = E.buildResPart(s, arg);
    else if (a === 'resstyle') r = E.setResStyle(s, arg);
    else if (a === 'car') r = E.buyCar(s, arg, carColor);
    else if (a === 'carsell') { if (!confirm('Auto für 60 % des Preises verkaufen?')) return; r = E.sellCar(s, +arg); }
    else if (a === 'plot') r = E.buyPlot(s, arg);
    else if (a === 'pbuild') { const [id, t] = arg.split(':'); r = E.buildPlot(s, id, t || undefined); }
    else if (a === 'guard') r = E.hireGuard(s);
    else if (a === 'unguard') r = E.fireGuard(s, +arg);
    else if (a === 'arm') r = E.buyArm(s, arg);
    else if (a === 'sellarm') r = E.sellArm(s, arg);
    else if (a === 'hire') r = E.hireWorker(s);
    else if (a === 'fire') r = E.fireWorker(s, +arg);
    else if (a === 'buyp') r = E.buyProperty(s, arg);
    else if (a === 'sellp') { if (!confirm('Immobilie wirklich verkaufen? Du bekommst 92 % des Werts.')) return; r = E.sellProperty(s, arg); }
    else if (a === 'unlock') r = E.unlockStrain(s, arg);
    else if (a === 'land') r = E.buyLand(s, arg);
    else if (a === 'gh') r = E.buildGreenhouse(s, +arg);
    else if (a === 'ghall') r = E.upgradeAllGreenhouses(s);
    else if (a === 'plant') { const [i, id] = arg.split(':'); r = E.plantStrain(s, i === 'all' ? 'all' : +i, id); }
    else if (a === 'ibuy') r = IM.buyBuilding(s, arg);
    else if (a === 'iblock') r = IM.buyBlock(s, +arg);
    else if (a === 'flot') r = FE.buyLot(s, arg);
    else if (a === 'fpreset') r = FE.buildPreset(s, arg || 'stadtfest');
    else if (a === 'fbuild') { api.openFestBuild?.(); return; }
    else if (a === 'fapp') { api.openFestApp?.(); return; }
    else if (a === 'icx') { const [id, k] = arg.split(':'); r = IM.buildComplex(s, id, k); }
    else if (a === 'imod') { const [id, k] = arg.split(':'); r = IM.buildMod(s, id, k); }
    else if (a === 'iuse') { const [id, u] = arg.split(':'); r = IM.setUse(s, id, u); }
    else if (a === 'isell') { if (!confirm('Haus wirklich verkaufen? Du bekommst 85 % des Werts.')) return; r = IM.sellBuilding(s, arg); }
    else if (a === 'ifly') { api.select({ kind: 'immo', id: arg }, true); return; }
    else if (a === 'loan') r = E.takeLoan(s, +arg);
    else if (a === 'repay') r = E.repayLoan(s, arg === 'all' ? Infinity : +arg);
    if (r && !r.ok && r.why) toast(r.why, 'bad');
    if (r?.ok && (a === 'hacbuild' || a === 'hacpart')) api.showBuild('hacienda');
    if (r?.ok && a === 'gpbuild') api.showBuild('gp:' + arg);
    if (r?.ok) { api.changed(); const last = s.log[0]; if (last) toast(last.text, last.kind === 'good' ? 'good' : 'info'); if (a === 'up') api.showBuild(arg); if (a === 'ext') api.buildSound?.(); if (a === 'plot' || a === 'pbuild') api.showBuild('plot:' + arg.split(':')[0]); if (['resbuy', 'respart', 'car', 'resstyle'].includes(a)) api.buildSound?.(); if (a === 'clubbuild' || a === 'clubpool') api.showBuild('club'); if (a === 'marina') api.showBuild('marina'); if (a === 'hashline') api.showBuild('presse'); if (a === 'fleet') api.showBuild('fleet'); if (a === 'port') api.showBuild('port'); if (a === 'canopy') api.showBuild('canopy'); if (a === 'garden') api.showBuild('garden'); if (a === 'vz') api.showBuild('vz'); if (a === 'brand' || a === 'flot' || a === 'fpreset') api.buildSound?.(); if (a === 'field') api.showBuild('feld'); if (a === 'land') api.showBuild(arg); if (a === 'gh') api.showBuild('feld:' + arg); if (a === 'ghall') api.buildSound?.(); api.goalCheck(); }
    render(); updateTop();
  }

  // ---------- Reiter ----------
  function worldCardHTML(s) {
    const w = s.world ?? 0, W = worldOf(s), N = WORLDS[w + 1], free = Math.max(0, E.freeCash(s)), pct = N ? Math.min(100, free / N.cost * 100) : 100;
    return `<div class="wcard w-${W.theme}" data-worlds="1"><div class="wc-top"><b>Welt ${w + 1} von ${WORLDS.length}</b><span>${W.name}</span></div>
      <div class="wc-sub">Gebäude bis Stufe ${W.cap}${N ? ` · nächste Welt: ${N.name}` : ' · keine Grenzen mehr'}</div>
      ${N ? `<div class="wc-bar"><i style="width:${pct.toFixed(1)}%"></i></div><div class="wc-sub">${dh(free)} von ${dh(N.cost)}</div>` : ''}</div>`;
  }
  function renderWelt(s) {
    setHead(s.company || worldOf(s).town, 'welt');
    body.innerHTML = `
      ${worldCardHTML(s)}
      <div class="places">${Object.entries(PLACES).map(([k, p]) => `<button data-fly="${k}">${p.name}</button>`).join('')}</div>
      <div class="kpis">
        ${kpi('gem', 'Qualität', 'quality', 'qualityW')}${kpi('gear', 'Ausrüstung', 'equip', 'equipW')}${kpi('herz', 'Stimmung', 'sat', 'satW')}
        ${kpi('star', 'Ruf', 'rep', 'repW')}${kpi('police', 'Aufmerksamk.', 'attn', 'attnW')}${kpi('crate', 'Lager', 'store', 'storeW')}
      </div>
      <div class="sec">Aktuelle Lage</div>
      ${lagenHTML(s, true)}
      <div class="sec" style="display:flex;justify-content:space-between;align-items:center">Neueste Nachrichten <button class="btn ghost small" data-open="news">Alle</button></div>
      <div class="feed card">${feedHTML(s, s.log.filter((n) => ['bad', 'warn', 'good'].includes(n.kind)).slice(0, 4))}</div>`;
    body.querySelector('[data-open]')?.addEventListener('click', () => openTab('news'));
  }

  // ---------- Nachrichten und Lagen ----------
  let newsCat = 'alle';
  function lagenHTML(s, compact) {
    if (!s.lagen.length) return '<div class="lage good"><div class="top"><b>Alles ruhig</b><span>keine laufenden Entwicklungen</span></div></div>';
    return `<div class="stack">${s.lagen.map((l) => {
      const d = LAGEN[l.id]; if (!d) return '';
      const timed = !!d.days, left = timed ? Math.max(0, Math.ceil((l.until - E.absHour(s)) / 24)) : 0;
      const danger = !timed && l.progress > 65;
      return `<div class="lage ${timed ? 'timed' : danger ? 'bad' : ''}"><div class="top"><b>${typeof d.title === 'function' ? d.title(api.s) : d.title}</b><span>${CATS[d.cat]} · seit Tag ${l.since}</span></div>
        ${timed ? '' : `<div class="bar"><i data-w="lage_${l.id}" style="background:${danger ? 'var(--bad)' : 'var(--warn)'}"></i></div>`}
        ${compact ? '' : `<p>${d.hint}</p>`}
        <div class="foot"><span>${timed ? `noch etwa ${left} Tag${left === 1 ? '' : 'e'}` : `${d.bar}: <b data-v="lage_${l.id}t"></b>`}</span><button class="btn ghost small" data-goto="${d.tab}">Gegensteuern</button></div></div>`;
    }).join('')}</div>`;
  }
  function feedHTML(s, list) {
    const seen = s.readIdShown ?? 0;
    return list.map((n) => `<div><span class="k ${n.kind}"></span><time>Tag ${n.day} ${String(n.hour).padStart(2, '0')}h</time><span class="${n.id > seen ? 'new' : 'muted2'}">${esc(n.text)}</span></div>`).join('') || '<div class="muted">Noch keine Nachrichten.</div>';
  }
  function renderNews(s) {
    setHead('Nachrichten', 'news');
    s.readIdShown = s.readId ?? 0;
    const list = s.log.filter((n) => (newsCat === 'alle' ? n.kind !== 'harvest' && n.kind !== 'sale' : newsCat === 'routine' ? ['harvest', 'sale', 'day'].includes(n.kind) : n.cat === newsCat));
    body.innerHTML = `<div class="sec">Aktuelle Lage</div>${lagenHTML(s, false)}
      <div class="sec">Nachrichten</div>
      <div class="cats">${[['alle', 'Wichtig'], ...Object.entries(CATS), ['routine', 'Ernte & Verkauf']].map(([k, l]) => `<button data-cat="${k}" class="${newsCat === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="feed">${feedHTML(s, list.slice(0, 40))}</div>`;
    body.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { newsCat = b.dataset.cat; render(); }));
    markRead(s); updateTop();
  }

  function renderPlantage(s) {
    setHead('Plantage', 'plantage');
    let h = seg('plantage', [['steuerung', 'Felder'], ['sorten', 'Sortenbuch'], ['ausbau', 'Ausbau']]);
    if (sub.plantage === 'sorten') { body.innerHTML = h + strainBook(s); bindBook(s); return; }
    if (sub.plantage === 'steuerung') {
      h += `<div class="fields">${s.fields.map((f, i) => `<div>Feld ${i + 1} · ${strainOf(f.strain).name}<b data-v="f${i}"></b><div class="bar"><i data-w="f${i}W"></i></div></div>`).join('')}</div>
        <div class="impact">${imp('Produktion/Tag', 'prod')}${imp('Effizienz', 'eff')}${imp('Qualität → Ziel', 'qTarget')}${imp('Ausrüstung', 'equipDay')}
        ${imp('Kosten Qualität', 'costQ')}${imp('Kosten Wartung', 'costW')}${imp('Kosten Maschinen', 'costA')}${imp('Automatisierung wirkt', 'autoEff')}</div>
        <button class="btn ghost wide" data-gosub="finanzen:steuerung">Alle Regler im Steuerpult</button>`;
    } else {
      const n = s.fields.length, fc = fieldCost(n), mx = maxFields(s), gh = s.fields.filter((f) => f.gh).length;
      h += `<div class="sec">Felder</div><div class="list">
        <div class="item"><div class="ic">${icon('plantage', 24)}</div><div class="grow"><div class="t">Parzellen <span class="small muted">${n} / ${mx}</span></div><div class="s">${n < mx ? '+1 Feld, braucht 2 Leute' : 'Alles bepflanzt – kaufe mehr Land'}</div></div>
          ${n < mx ? `<button class="btn" data-act="field" data-cost="${fc}">${dh(fc)}</button>` : ''}</div>
        <div class="item"><div class="ic">${icon('gem', 24)}</div><div class="grow"><div class="t">Gewächshäuser <span class="small muted">${gh} / ${n}</span></div><div class="s">Feld antippen → Gewächshaus bauen. Schneller, mehr Ertrag, wetterfest.</div></div>${(() => { const P = E.ghAllPlan(s); return P.list.length ? `<button class="btn" data-act="ghall" data-cost="${P.min}">Alle +1 · ${dh(P.cost)}</button>` : ''; })()}</div>
      </div>
      <div class="sec">Land dazukaufen</div><div class="list">${LAND_ORDER.map((k) => { const L = LAND[k], own = (s.land ?? []).includes(k);
        return `<div class="item" data-landfly="${k}"><div class="ic">${icon('welt', 24)}</div><div class="grow"><div class="t">${L.name} <span class="small muted">· ${L.rects.length} Felder</span></div><div class="s ell">${L.text}</div></div>${own ? '<span class="small good">gekauft</span>' : `<button class="btn small" data-act="land" data-arg="${k}" data-cost="${L.cost}">${dh(L.cost)}</button>`}</div>`; }).join('')}</div>
      <div class="sec">Außengelände</div><div class="list">${PLOT_ORDER.map((k) => { const P = PLOTS[k], o = s.plots?.[k];
        const PT = plotTypesFor(s); return `<div class="item" data-plotfly="${k}"><div class="ic">${icon(o?.type ? PT[o.type].icon : 'welt', 24)}</div><div class="grow"><div class="t">${P.name}${o?.type ? ` <span class="small muted">· ${PT[o.type].name} ${dots(o.level, PT[o.type].levels.length)}</span>` : ''}</div><div class="s ell">${o ? (o.type ? P.perk : 'Gekauft – noch nichts gebaut') : P.perk}</div></div>${o ? '<span class="small muted">›</span>' : `<span class="small">${dh(P.cost)}</span>`}</div>`; }).join('')}</div>
      <div class="sec">Geheim</div><div class="list"><div class="item" data-open="labor"><div class="ic">${icon('gem', 24)}</div><div class="grow"><div class="t">Untergrund-Labor ${dots(s.lab?.level ?? 0, 4)}</div><div class="s">${(s.lab?.level ?? 0) ? LAB.ROOMS[s.lab.level].name + ' · DNA-Editor' : 'Bunker unter dem Hof – eigene Sorten im DNA-Editor'}</div></div><button class="btn small">Öffnen</button></div></div>
      <div class="sec">Marke</div><div class="list"><div class="item" data-brandopen="1"><div class="ic">${(s.brand?.level ?? 0) ? logoSVG(s.brand, 26) : icon('marke', 24)}</div><div class="grow"><div class="t">Eigene Marke ${dots(s.brand?.level ?? 0, BRAND_LEVELS.length - 1)}</div><div class="s ell">${(s.brand?.level ?? 0) ? `${BRAND_LEVELS[s.brand.level].name} · +${Math.round(E.brandPrice(s) * 100)} % Preis, mehr Ruf` : 'Logo und Farbe auf der Ware – mehr Ruf, bessere Preise'}</div></div><span class="small muted">›</span></div></div>
      <div class="sec">Export</div><div class="list"><div class="item" data-fleetopen="1"><div class="ic">${icon('boot', 26)}</div><div class="grow"><div class="t">Schmuggel-Bucht ${dots(s.fleet?.level ?? 0, FLEET_LEVELS.length)}</div><div class="s ell">${(s.fleet?.level ?? 0) ? `${FLEET_LEVELS[s.fleet.level - 1].name} · bis ${FLEET_LEVELS[s.fleet.level - 1].cap} kg pro Nacht` : `ab ${dh(FLEET_LEVELS[0].cost)} – Boote bringen Ware nachts ins Ausland`}</div></div><span class="small muted">›</span></div>${[PORT_WORLD, RIVER_WORLD, RAIL_WORLD].includes(s.world ?? 0) ? `<div class="item" data-portopen="1"><div class="ic">${icon((s.world ?? 0) === RAIL_WORLD ? 'zug' : (s.world ?? 0) === TRUCK_WORLD ? 'truck' : 'boot', 26)}</div><div class="grow"><div class="t">${portName(s)} ${dots(s.port?.level ?? 0, portLevels(s).length)}</div><div class="s ell">${(s.port?.level ?? 0) ? `${portLevels(s)[s.port.level - 1].name} · bis ${portLevels(s)[s.port.level - 1].cap.toLocaleString('de-DE')} kg je ${(s.world ?? 0) === RAIL_WORLD ? 'Zug' : 'Frachter'}` : `ab ${dh(portLevels(s)[0].cost)} – ${(s.world ?? 0) === RAIL_WORLD ? 'Güterzüge bringen Ware ins Hinterland' : (s.world ?? 0) === RIVER_WORLD ? 'Flussfrachter bringen Ware zum Meer' : 'eigene Hafeninsel, Frachter in alle Welt'}`}</div></div><span class="small muted">›</span></div>` : `<div class="item"><div class="ic">${icon('boot', 26)}</div><div class="grow"><div class="t">Frachthafen</div><div class="s ell">Riesiger Containerhafen – nur im Karibik-Atoll</div></div><span class="small muted">${(s.world ?? 0) > PORT_WORLD ? 'Welt 6' : `ab Welt ${PORT_WORLD + 1}`}</span></div>`}</div>
      ${UP_GROUPS.map(([t, keys]) => `<div class="sec">${t}</div><div class="list">${keys.filter((k) => UPGRADES[k]).map((k) => upgradeRow(s, k, upFor(s, k))).join('')}</div>`).join('')}`;
    }
    body.innerHTML = h;
  }
  function strainTags(s, st) {
    const days = (CYCLE_DAYS * st.growth).toFixed(1).replace('.', ',');
    const t = (v, label) => `<span class="${v > 1.04 ? 'g' : v < 0.96 ? 'b' : ''}">${label} ${Math.round(v * 100)} %</span>`;
    const ex = LAB.MUTATIONS[st.mutation]?.exotic ? `<span class="exo-tag">Exot · ${LAB.MUTATIONS[st.mutation].name}</span>` : '';
    return `<div class="tags">${ex}<span>${days} Tage</span>${t(st.yield, 'Ertrag')}${t(st.price, 'Preis')}<span class="${st.attn > 1.05 ? 'b' : st.attn < 0.95 ? 'g' : ''}">Auffällig ${Math.round(st.attn * 100)} %</span><span class="${s.quality < st.care ? 'b' : ''}">Qualität ab ${st.care}</span>${st.crop !== 'koka' ? `<span>Aroma ${LAB.aromaText(st)}</span>` : ''}${st.nat && st.crop !== 'koka' ? `<span>${LAB.FORM_NAMES[st.form ?? 1] ?? 'mittel'} · Blatt ${st.leaf ?? 'normal'} · Blüte ${st.budShape ?? 'dicht'}</span>` : ''}</div>`;
  }
  // ---------- Untergrund-Labor (vereinfacht): Räume antippen, ein Knopf zum Entwerfen ----------
  const dna = { base: null, genes: {}, color: 'basis', name: '' };
  let labRoomSel = 0, labMode = 'overview';
  const SIMPLE_GENES = [['ertrag', 'Ertrag'], ['potenz', 'Potenz (Preis)'], ['tempo', 'Wachstumstempo']];
  function labRoom(r) { labRoomSel = r; labMode = 'overview'; if (tab !== 'labor') openTab('labor'); else render(); }
  // ---------- Mischkessel ----------
  let mixIds = [], recipeOpen = false, mixRes = null, kes = null, holdT = 0, holdRaf = 0;
  const budRGB = (id) => (LAB.isItem(id) ? LAB.itemOf(id).col : strainOf(id).bud ?? [0.5, 0.8, 0.4]).map((v) => Math.round(v * 255));
  const mixOk = () => mixIds.length >= 2 && mixIds.some((id) => !LAB.isItem(id));
  function renderMix(s) {
    const lab = LAB.ensureLab(s), wait = LAB.mixReadyIn(s);
    mixIds = mixIds.filter((id) => LAB.isItem(id) ? !!LAB.itemOf(id) : s.strains.includes(id));
    if (mixRes) {
      if (mixRes.junk) {
        body.innerHTML = `<div class="reveal junk"><div class="rv-smoke"></div><b>Fehlschlag</b><span>${esc(mixRes.text)}</span></div><button class="btn wide" data-mixact="again">Nochmal mischen</button>`;
      } else {
        const st = strainOf(mixRes.id), rar = RARITY[st.rarity] ?? RARITY.gewoehnlich, M2 = st.mutation ? LAB.MUTATIONS[st.mutation] : null;
        const exo = M2?.exotic;
        body.innerHTML = `<div class="reveal r-${st.rarity} ${exo ? `exotic exo-${st.mutation}` : ''}" style="--rc:${rar.color}"><canvas id="mix-pv"></canvas>
          ${exo ? `<span class="rv-exo">Exot · ${M2.name}</span>` : ''}<span class="rv-rar">${rar.name}</span><b class="rv-name">${esc(st.name)}</b>
          ${M2 ? `<div class="rv-mut">Mutation: <b>${M2.name}</b> – ${M2.text}</div>` : ''}</div>
          ${strainTags(s, st)}
          <div class="row" style="gap:8px;margin-top:8px"><input class="sel" id="mix-name" maxlength="24" value="${esc(st.name)}"><button class="btn small ghost" data-mixact="rename">Umbenennen</button></div>
          <div class="row" style="gap:8px;margin-top:10px"><button class="btn ghost grow" data-mixact="book">Im Sortenbuch</button><button class="btn grow" data-mixact="again">Weiter mischen</button></div>`;
        const cv = $('mix-pv'); if (cv) { pv = api.preview(cv); pv?.setPlant(st); }
      }
    } else {
      const counts = {}; mixIds.forEach((id) => (counts[id] = (counts[id] ?? 0) + 1));
      const own = s.recipes ?? [], recNow = LAB.matchRecipe(s, mixIds);
      const recH = `<div class="recbook ${recipeOpen ? 'open' : ''}"><button class="rec-head" data-recopen><span>${icon('news', 18)} Rezeptbuch</span><em>${own.length} / ${LAB.RECIPES.length}</em><i>${recipeOpen ? '▴' : '▾'}</i></button>
        ${recipeOpen ? `<div class="rec-list">${LAB.RECIPES.map((rc) => { const have = own.includes(rc.id);
          return `<div class="rec ${have ? 'have' : ''}"><div class="rec-t"><b>${rc.name}${rc.crop === 'koka' ? ' <small>Koka</small>' : ''}</b><span class="rec-fx">${LAB.recipeEffect(rc)}</span>
            <span class="rec-in">${rc.n} ${rc.crop === 'koka' ? 'Koka-Sorten' : 'Sorten'} + ${rc.items.map((k) => { const x = LAB.ITEMS[k], c = x.col.map((v) => Math.round(v * 255)).join(','); return `<i style="--c:rgb(${c})"></i>${esc(x.name)}`; }).join(' + ')}</span></div>
            ${have ? `<button class="btn small" data-recfill="${rc.id}">Einfüllen</button>` : `<button class="btn small ghost" data-act="recipe" data-arg="${rc.id}" data-cost="${rc.cost}">${dh(rc.cost)}</button>`}</div>`; }).join('')}</div>` : ''}</div>`;
      body.innerHTML = `<div class="kessel-wrap"><canvas id="kessel"></canvas><span class="k-count" id="k-count">${mixIds.length} / ${LAB.MIX_MAX}</span><span class="k-rec ${recNow ? '' : 'hidden'}" id="k-rec">Rezept: ${recNow ? esc(recNow.name) : ''}</span></div>${recH}
        <div class="mix-chips">${[...new Set(s.strains)].map((id) => { const x = strainOf(id); return `<button class="chip-s" data-mixadd="${id}">${strainIcon(x, 26)}<span>${esc(x.name)}</span><i class="${counts[id] ? '' : 'hidden'}" data-mixn="${id}">${counts[id] ?? 0}</i></button>`; }).join('')}</div>
        <div class="sec" style="display:flex;justify-content:space-between;align-items:center">Zeug aus der Kiste <button class="btn ghost small" data-mixrand>Zufallsgriff</button></div>
        <div class="mix-chips items">${Object.entries(LAB.ITEMS).map(([k, x]) => { const id = `it:${k}`, c = x.col.map((v) => Math.round(v * 255)).join(','); return `<button class="chip-s item ${x.wild ? 'wild' : ''}" data-mixadd="${id}"><em style="background:rgb(${c});box-shadow:0 0 10px rgba(${c},.7)"></em><span>${x.name}</span><i class="${counts[id] ? '' : 'hidden'}" data-mixn="${id}">${counts[id] ?? 0}</i></button>`; }).join('')}</div>
        <div class="row mix-go" style="gap:8px;margin-top:10px"><button class="btn ghost small" data-mixact="clear">Leeren</button><button class="btn grow hold" id="mix-hold" ${!mixOk() || wait > 0 ? 'disabled' : ''}><span>${wait > 0 ? `Kessel kühlt ab · ${wait} h` : !mixOk() ? 'Mindestens 1 Sorte + noch etwas' : 'Mischen!'}</span></button></div>
        <p class="small muted">Tippe Sorten und Zeug an, so oft du willst. Je mehr verschiedene Sachen drin sind, desto wilder das Ergebnis. Die rot umrandeten Sachen sind besonders riskant: große Chancen, aber oft nur Rauch. Alles kostet nichts.</p>`;
      kes = createKessel($('kessel')); kes.setColors(mixIds.map(budRGB));
    }
    body.querySelectorAll('[data-mixadd]').forEach((b) => b.addEventListener('click', () => {
      if (mixIds.length >= LAB.MIX_MAX) { toast(`Höchstens ${LAB.MIX_MAX} Sorten passen in den Kessel.`, 'bad'); return; }
      const id = b.dataset.mixadd; mixIds.push(id); kes?.setColors(mixIds.map(budRGB));
      const n = mixIds.filter((x) => x === id).length, badge = body.querySelector(`[data-mixn="${id}"]`); if (badge) { badge.textContent = n; badge.classList.remove('hidden'); }
      $('k-count').textContent = `${mixIds.length} / ${LAB.MIX_MAX}`;
      { const rn = LAB.matchRecipe(s, mixIds), el = $('k-rec'); if (el) { el.textContent = rn ? `Rezept: ${rn.name}` : ''; el.classList.toggle('hidden', !rn); } }
      const hold = $('mix-hold'); if (hold && LAB.mixReadyIn(s) <= 0) { hold.disabled = !mixOk(); hold.firstChild.textContent = !mixOk() ? 'Mindestens 1 Sorte + noch etwas' : 'Mischen!'; }
      // Leuchtkugel fliegt in den Kessel
      const from = b.getBoundingClientRect(), to = $('kessel').getBoundingClientRect(), orb = document.createElement('i'), c = budRGB(id);
      orb.className = 'orb'; orb.style.cssText = `left:${from.left + from.width / 2}px;top:${from.top + from.height / 2}px;background:rgb(${c});box-shadow:0 0 14px rgb(${c})`;
      document.body.appendChild(orb); requestAnimationFrame(() => { orb.style.transform = `translate(${to.left + to.width / 2 - from.left - from.width / 2}px, ${to.top + to.height * 0.55 - from.top - from.height / 2}px) scale(0.4)`; orb.style.opacity = '0.2'; });
      setTimeout(() => orb.remove(), 520);
      try { navigator.vibrate?.(8); } catch { /* egal */ }
    }));
    body.querySelector('[data-recopen]')?.addEventListener('click', () => { recipeOpen = !recipeOpen; render(); });
    body.querySelectorAll('[data-recfill]').forEach((b) => b.addEventListener('click', () => {
      const f = LAB.recipeFill(s, b.dataset.recfill); if (!f?.ids) { toast(f?.why ?? 'Geht nicht.', 'bad'); return; }
      mixIds = f.ids.slice(0, LAB.MIX_MAX); recipeOpen = false; render(); toast('Zutaten sind im Kessel – jetzt mischen!', 'good');
    }));
    body.querySelector('[data-mixrand]')?.addEventListener('click', () => { const keys = Object.keys(LAB.ITEMS); body.querySelector(`[data-mixadd="it:${keys[Math.floor(Math.random() * keys.length)]}"]`)?.click(); });
    body.querySelectorAll('[data-mixact]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.mixact;
      if (a === 'clear') { mixIds = []; render(); }
      else if (a === 'again') { mixRes = null; mixIds = []; render(); }
      else if (a === 'book') { const id = mixRes.id; mixRes = null; sub.plantage = 'sorten'; book = id; openTab('plantage'); }
      else if (a === 'rename') { const r = LAB.renameCustom(s, mixRes.id, $('mix-name').value); if (!r.ok) toast(r.why, 'bad'); else { api.changed(); render(); } }
    }));
    const hold = $('mix-hold');
    if (hold) {
      const stop = () => { cancelAnimationFrame(holdRaf); holdRaf = 0; if (kes) kes.setCharge(0); hold.style.setProperty('--p', '0%'); };
      const tick = () => {
        const p = Math.min(1, (performance.now() - holdT) / 1300); kes?.setCharge(p); hold.style.setProperty('--p', `${p * 100}%`);
        if (p < 1) { holdRaf = requestAnimationFrame(tick); return; }
        holdRaf = 0; hold.disabled = true;
        const r = LAB.mixStrains(s, mixIds);
        if (!r.ok) { toast(r.why, 'bad'); stop(); return; }
        api.changed(); updateTop();
        try { navigator.vibrate?.(r.junk ? [30, 40, 30] : [20, 30, 60]); } catch { /* egal */ }
        if (r.junk) { kes?.fizzle(); setTimeout(() => { mixRes = { junk: true, text: r.text }; render(); }, 900); }
        else { kes?.burst((r.strain.bud ?? [0.6, 0.9, 0.4]).map((v) => v * 255)); api.buildSound?.(); setTimeout(() => { mixRes = { id: r.strain.id }; render(); }, 650); }
      };
      // Einmal antippen reicht: der Kessel lädt sich selbst auf (kein Gedrückthalten – auf dem iPhone öffnet das sonst das Kopier-Menü)
      const go = (e) => { e?.preventDefault?.(); if (hold.disabled || holdRaf) return; holdT = performance.now(); try { navigator.vibrate?.(10); } catch { /* egal */ } holdRaf = requestAnimationFrame(tick); };
      hold.addEventListener('click', go);
      hold.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }
  function renderLab(s) {
    stopPv();
    const lab = LAB.ensureLab(s), L = lab.level, maxSci = Math.min(LAB.MAX_SCI, L * 2);
    setHead('Untergrund-Labor', 'gem');
    let h = '';
    if (labMode === 'mix' && L) { setHead('Mischkessel', 'gem'); body.scrollTop = 0; renderMix(s); body.insertAdjacentHTML('afterbegin', '<button class="btn ghost small" data-labmode="overview" style="margin-bottom:8px">← Labor</button>'); body.querySelector('[data-labmode]').addEventListener('click', () => { labMode = 'overview'; mixRes = null; render(); }); return; }
    if (labMode === 'dna' && L) {
      if (!dna.base || !s.strains.includes(dna.base)) dna.base = s.strains[0];
      const d = LAB.design(s, dna.base, dna.genes, dna.color), st = d.st, chance = Math.round(d.stability);
      const col = chance >= 75 ? 'var(--good)' : chance >= 50 ? 'var(--warn)' : 'var(--bad)';
      h += `<button class="btn ghost small" data-labmode="overview">← Labor</button>
        <div class="dna-top" style="margin-top:8px"><canvas id="dna-cv"></canvas><div class="dna-sum"><span class="muted small">Erfolgschance</span><b style="color:${col};font-size:30px">${chance} %</b>
          <div class="bar"><i style="width:${chance}%;background:${col}"></i></div><span class="small muted">${dh(d.cost)} · ${d.days.toFixed(1).replace('.', ',')} Tage</span></div></div>
        ${strainTags(s, st)}
        <div class="sec">1. Basis-Sorte</div><div class="strain-pick">${s.strains.map((id) => { const x = strainOf(id); return `<button class="${id === dna.base ? 'on' : ''}" data-dnabase="${id}">${strainIcon(x, 24)}${esc(x.name)}</button>`; }).join('')}</div>
        <div class="sec">2. Eigenschaften</div><div class="genes">${SIMPLE_GENES.map(([id, name]) => { const v = dna.genes[id] ?? 0;
          return `<div class="gene"><div class="gn"><b>${name}</b><span>${v > 0 ? 'mehr' : v < 0 ? 'weniger' : 'wie Basis'}</span></div><div class="gsel">${[-2, -1, 0, 1, 2].map((k) => `<button class="${k === v ? 'on' : ''} ${k < 0 ? 'neg' : k > 0 ? 'pos' : ''}" data-gene="${id}:${k}">${k > 0 ? '+' + k : k === 0 ? '•' : k}</button>`).join('')}</div></div>`; }).join('')}</div>
        <div class="sec">3. Farbe</div><div class="gcolors">${LAB.COLORS.map((c) => { const b2 = c.bud ?? strainOf(dna.base).bud, l2 = c.leaf ?? strainOf(dna.base).tint, rgb = (a) => `rgb(${a.map((v) => Math.round(v * 255)).join(',')})`;
          return `<button class="${dna.color === c.id ? 'on' : ''}" data-dnacol="${c.id}"><i style="background:linear-gradient(135deg, ${rgb(l2)} 50%, ${rgb(b2)} 50%)"></i>${c.name}</button>`; }).join('')}</div>
        <div class="sec">4. Name</div><input class="field-in" id="dna-name" maxlength="24" placeholder="Name der neuen Sorte" value="${esc(dna.name)}" autocomplete="off">
        <button class="btn wide" style="margin-top:10px" data-labact="start" data-cost="${d.cost}" ${lab.job ? 'disabled' : ''}>${lab.job ? 'Es läuft schon eine Synthese' : `Synthese starten · ${dh(d.cost)}`}</button>
        <p class="small muted">Je mehr du verbesserst, desto kleiner die Erfolgschance. Mehr Räume und Wissenschaftler erhöhen sie.</p>`;
      body.innerHTML = h; bindLab(s);
      const cv = $('dna-cv'); if (cv) { pv = api.preview(cv); pv?.setPlant(st); }
      return;
    }
    // Ausgewählter Raum
    const R = labRoomSel ? LAB.ROOMS[labRoomSel] : null;
    if (R) {
      const done = L >= labRoomSel, next = L + 1 === labRoomSel;
      h += `<div class="lab-room ${done ? 'done' : next ? 'next' : ''}"><div class="row"><b class="grow">${R.name}</b><button class="x" data-labroom="0" aria-label="Schließen">×</button></div><span>${R.text}</span>
        ${done ? `<div class="row" style="margin-top:8px"><div class="grow small">Wissenschaftler im Labor: <b>${lab.sci}</b> von ${maxSci}<br><span class="muted">${dh(LAB.SCI_WAGE)} pro Kopf und Tag</span></div><button class="btn ghost small" data-labact="sci-">−</button><button class="btn small" data-labact="sci+">+</button></div>`
          : next ? `<button class="btn wide" style="margin-top:8px" data-labact="room" data-cost="${R.cost}">Bauen für ${dh(R.cost)}</button>` : `<p class="small muted" style="margin:6px 0 0">Erst die Räume davor bauen.</p>`}</div>`;
    }
    if (!L) {
      h += `<div class="lab-hero"><b>Grab einen Bunker unter deinen Hof</b><span>Ein geheimes Labor, das die Polizei nicht sieht. Im Mischkessel wirfst du Sorten zusammen und lässt dich überraschen.</span></div>
        <button class="btn wide" data-labact="room" data-cost="${LAB.ROOMS[1].cost}">Bunker bauen · ${dh(LAB.ROOMS[1].cost)}</button>`;
    } else {
      h += `${lab.job ? `<div class="lage timed"><div class="top"><b>Synthese: ${esc(lab.job.name)}</b><span>Erfolgschance ${Math.round(lab.job.stability)} %</span></div><div class="bar"><i data-w="labjob" style="background:var(--accent)"></i></div><div class="foot"><span data-v="labjobT"></span></div></div>` : ''}
        <button class="btn wide" style="margin-top:8px" data-labmode="mix">Mischkessel öffnen</button>
        <p class="small muted">Räume ${L} von 4 · ${lab.sci} Wissenschaftler (machen den Kessel schneller bereit) · Kessel kühlt ${LAB.mixCooldown(s)} h nach jeder Mischung · Kosten ${dh(L * 120 + lab.sci * LAB.SCI_WAGE)} pro Tag.</p>`;
    }
    body.innerHTML = h; bindLab(s);
  }
  function bindLab(s) {
    body.querySelectorAll('[data-labmode]').forEach((b) => b.addEventListener('click', () => { labMode = b.dataset.labmode; labRoomSel = 0; body.scrollTop = 0; render(); }));
    body.querySelectorAll('[data-labroom]').forEach((b) => b.addEventListener('click', () => { labRoomSel = +b.dataset.labroom; render(); }));
    body.querySelectorAll('[data-dnabase]').forEach((b) => b.addEventListener('click', () => { dna.base = b.dataset.dnabase; render(); }));
    body.querySelectorAll('[data-gene]').forEach((b) => b.addEventListener('click', () => { const [g, k] = b.dataset.gene.split(':'); dna.genes[g] = +k; render(); }));
    body.querySelectorAll('[data-dnacol]').forEach((b) => b.addEventListener('click', () => { dna.color = b.dataset.dnacol; render(); }));
    $('dna-name')?.addEventListener('input', (e) => { dna.name = e.target.value; });
    body.querySelectorAll('[data-labact]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.labact; let r;
      if (a === 'room') { r = LAB.buildRoom(s); if (r.ok) labRoomSel = s.lab.level; }
      else if (a === 'sci+') r = LAB.hireScientist(s, 1);
      else if (a === 'sci-') r = LAB.hireScientist(s, -1);
      else if (a === 'start') { r = LAB.startSynthesis(s, dna.base, dna.genes, dna.color, $('dna-name').value); if (r.ok) { dna.genes = {}; dna.color = 'basis'; dna.name = ''; labMode = 'overview'; } }
      if (r && !r.ok && r.why) toast(r.why, 'bad');
      if (r?.ok) { api.changed(); if (a === 'room') api.buildSound?.(); }
      render(); updateTop();
    }));
    refresh();
  }

  // ---------- Sortenbuch und Kreuzungslabor ----------
  let book = null, pv = null, labA = null, labB = null, labName = '', bookFilter = null, undoList = null, bookCrop = 'hanf', bookEdit = false, bookSel = new Set(), showHidden = false;
  const stopPv = () => { pv?.dispose(); pv = null; kes?.dispose(); kes = null; };
  const bar5 = (label, v, lo, hi, invert) => { const p = Math.max(4, Math.min(100, ((v - lo) / (hi - lo)) * 100)); return `<div class="sb"><span>${label}</span><div class="bar"><i style="width:${p}%;background:${invert ? (p > 60 ? 'var(--bad)' : 'var(--good)') : 'var(--accent)'}"></i></div></div>`; };
  function strainBook(s) {
    stopPv();
    const counts = {}; s.fields.forEach((f) => (counts[f.strain] = (counts[f.strain] ?? 0) + 1));
    if (book === 'lab') return labHTML(s);
    if (book) {
      const st = strainOf(book), have = s.strains.includes(st.id), locked = !have && s.reputation < st.rep, rar = RARITY[st.rarity] ?? RARITY.gewoehnlich;
      return `<button class="btn ghost small" data-book="">← Sortenbuch</button>
        <div class="sdetail"><canvas id="st-cv"></canvas><div>
          <div class="rar" style="color:${rar.color}">${rar.name}</div><h3>${have || !locked ? esc(st.name) : esc(st.name)}</h3><div class="small muted">${esc(st.origin)}</div>
          <p class="small" style="margin:6px 0 8px;color:#c8d0e2">${esc(st.text)}</p></div></div>
        <div class="sbars">${bar5('Wachstumszeit', st.growth, 0.7, 1.5, true)}${bar5('Ertrag', st.yield, 0.7, 1.6)}${bar5('Preis', st.price, 0.7, 2.0)}${bar5('Auffälligkeit', st.attn, 0.7, 1.4, true)}${bar5('Anspruch', st.care, 10, 80, true)}</div>
        ${strainTags(s, st)}
        <div style="margin-top:10px">${have ? (counts[st.id] === s.fields.length ? '<p class="small good">Wächst auf allen Feldern.</p>' : `<button class="btn wide" data-act="plant" data-arg="all:${st.id}">Auf allen Feldern pflanzen</button>`)
          : locked ? `<p class="small warnc">Der Saatgut-Händler verkauft erst ab Ruf ${st.rep}.</p>` : `<button class="btn wide" data-act="unlock" data-arg="${st.id}" data-cost="${st.cost}">Saatgut kaufen · ${dh(st.cost)}</button>`}</div>
        <div class="row" style="gap:8px;margin-top:8px"><button class="btn ghost grow" data-fav="${st.id}">${(s.favs ?? []).includes(st.id) ? 'Aus den Favoriten' : 'Zu den Favoriten'}</button>
        ${(s.custom ?? []).some((c) => c.id === st.id) ? `<button class="btn ghost grow" data-act="discard" data-arg="${st.id}" ${LAB.isPlanted(s, st.id) ? 'disabled title="Wächst gerade"' : ''}>Löschen</button>` : LAB.isPlanted(s, st.id) ? '' : `<button class="btn ghost grow" data-hide1="${st.id}">${(s.hidden ?? []).includes(st.id) ? 'Wieder einblenden' : 'Ausblenden'}</button>`}</div>`;
    }
    // ---------- Liste: Filter Alle / Eigene / Favoriten, Hanf oder Koka, Bearbeiten-Modus zum Löschen und Ausblenden ----------
    const koka = bookCrop === 'koka', favs = new Set(s.favs ?? []), hid = new Set(s.hidden ?? []), mine = (s.custom ?? []).filter((x) => (x.crop === 'koka') === koka);
    const val = (st) => Math.round(E.fieldYield(s, { strain: st.id, gh: 0 }) / (CYCLE_DAYS * st.growth) * s.market.price * st.price * (0.7 + s.quality / 100 * 0.6));
    const base = STRAINS.filter((x) => (x.crop === 'koka') === koka), all = [...base, ...mine];
    const owned = all.filter((x) => s.strains.includes(x.id)), best = owned.reduce((a, x) => (!a || val(x) > val(a) ? x : a), null), bestV = best ? val(best) : 1;
    const bf = bookFilter ?? 'alle';
    let list = bf === 'eigene' ? mine : bf === 'fav' ? all.filter((x) => favs.has(x.id)) : all.filter((x) => showHidden || !hid.has(x.id));
    list = [...list].sort((a, b) => (s.strains.includes(b.id) - s.strains.includes(a.id)) || val(b) - val(a));
    const star = (on) => `<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="${on ? '#f2b23a' : 'none'}" stroke="${on ? '#f2b23a' : '#6b7894'}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
    const row = (st) => {
      const rar = RARITY[st.rarity] ?? RARITY.gewoehnlich, own = s.strains.includes(st.id), custom = !STRAINS.includes(st), locked = !own && s.reputation < st.rep, n = counts[st.id] ?? 0, planted = LAB.isPlanted(s, st.id);
      const info = own ? `${dh(val(st))}/Tag${n ? ` · ${n} Feld${n > 1 ? 'er' : ''}` : ''}` : locked ? `ab Ruf ${st.rep}` : dh(st.cost);
      const chk = bookEdit ? `<label class="mychk"><input type="checkbox" data-sel="${st.id}" ${bookSel.has(st.id) ? 'checked' : ''} ${planted ? 'disabled title="Wächst gerade"' : ''}></label>` : '';
      return `<div class="myrow ${hid.has(st.id) ? 'hid' : ''}" style="--rc:${rar.color}">${chk}<button class="mymain" data-book="${st.id}">${strainIcon(st, 28, locked)}<div><b>${esc(st.name)}${best && st.id === best.id ? ' <em class="bestb">Beste</em>' : ''}</b><span><i style="color:${rar.color}">${custom ? 'Eigene · ' : ''}${rar.name}</i> · ${info}${hid.has(st.id) ? ' · ausgeblendet' : ''}</span></div></button>
        <button class="mystar" data-fav="${st.id}" aria-label="Favorit">${star(favs.has(st.id))}</button></div>`;
    };
    const kokaOk = (s.world ?? 0) >= KOKA_WORLD || (s.custom ?? []).some((x) => x.crop === 'koka');
    const tabsH = `<div class="seg" style="margin-bottom:6px"><button data-bf="alle" class="${bf === 'alle' ? 'on' : ''}">Alle</button><button data-bf="eigene" class="${bf === 'eigene' ? 'on' : ''}">Eigene · ${(s.custom ?? []).length}/${LAB.MAX_CUSTOM}</button><button data-bf="fav" class="${bf === 'fav' ? 'on' : ''}">Favoriten · ${favs.size}</button></div>
      <div class="row" style="gap:6px;margin-bottom:8px;align-items:center">${kokaOk ? `<div class="seg mini"><button data-crop="hanf" class="${koka ? '' : 'on'}">Hanf</button><button data-crop="koka" class="${koka ? 'on' : ''}">Koka</button></div>` : ''}
        <button class="btn ghost small grow" data-mixopen="1">Mischkessel</button><button class="btn ghost small" data-edit>${bookEdit ? 'Fertig' : 'Bearbeiten'}</button></div>`;
    const undoH = undoList?.length ? `<div class="undo"><span>${undoList.length === 1 ? `„${esc(undoList[0].name)}“ gelöscht` : `${undoList.length} Sorten gelöscht`}</span><button data-undo>Rückgängig</button></div>` : '';
    const allBest = best && s.fields.length && s.fields.every((f) => f.strain === best.id);
    const bestH = !bookEdit && best && !allBest ? `<div class="bestline"><span>Beste Sorte: <b>${esc(best.name)}</b> · ${dh(bestV)}/Tag je Feld</span><button class="btn small" data-act="plant" data-arg="all:${best.id}">Überall pflanzen</button></div>` : '';
    let editH = '';
    if (bookEdit) {
      const selC = [...bookSel].filter((id) => mine.some((x) => x.id === id)), selB = [...bookSel].filter((id) => base.some((x) => x.id === id));
      const selHid = selB.filter((id) => hid.has(id)), selShow = selB.filter((id) => !hid.has(id));
      const unused = base.filter((x) => !hid.has(x.id) && !LAB.isPlanted(s, x.id) && !favs.has(x.id)).length;
      editH = `<div class="editbar">${selC.length ? `<button class="btn small danger" data-delsel>Löschen · ${selC.length}</button>` : ''}${selShow.length ? `<button class="btn small" data-hidesel>Ausblenden · ${selShow.length}</button>` : ''}${selHid.length ? `<button class="btn small" data-showsel>Einblenden · ${selHid.length}</button>` : ''}
        ${!bookSel.size ? `<span class="small muted">Sorten antippen, die du löschen oder ausblenden willst.</span>${bf === 'alle' && unused ? `<button class="btn ghost small" data-hideunused>Ungenutzte Basissorten ausblenden · ${unused}</button>` : ''}${bf === 'eigene' && mine.length ? `<button class="btn ghost small" data-selall>Alle ungenutzten wählen</button>` : ''}` : ''}</div>`;
    }
    const hidH = bf === 'alle' && hid.size ? `<button class="hidtoggle" data-showhid>${showHidden ? 'Ausgeblendete verbergen' : `${hid.size} ausgeblendete Basissorten zeigen`}</button>` : '';
    const empty = bf === 'eigene' ? 'Noch keine eigenen Sorten. Im Mischkessel entstehen neue.' : bf === 'fav' ? 'Noch keine Favoriten. Tippe auf den Stern neben einer Sorte.' : 'Keine Sorten.';
    const kokaHint = koka && (s.world ?? 0) < KOKA_WORLD ? '<p class="small muted">Koka gibt es ab Welt 3 (Florida-Lagune).</p>' : '';
    return tabsH + undoH + bestH + editH + kokaHint + (list.length ? `<div class="mylist">${list.map(row).join('')}</div>` : `<p class="small muted">${empty}</p>`) + hidH;
  }
  function labHTML(s) {
    const own = s.strains.map(strainOf);
    labA ??= own[0]?.id; labB ??= own[1]?.id;
    const A = strainOf(labA), B = strainOf(labB), c = E.crossCost(s);
    const chips = (sel, key) => `<div class="strain-pick">${own.map((x) => `<button class="${x.id === sel ? 'on' : ''}" data-lab="${key}:${x.id}">${strainIcon(x, 24)}${esc(x.name)}</button>`).join('')}</div>`;
    const range = (a, b, label) => { const lo = Math.min(a, b), hi = Math.max(a, b); return `<span>${label} ${Math.round(lo * 90)}–${Math.round(hi * 110)} %</span>`; };
    return `<button class="btn ghost small" data-book="">← Sortenbuch</button>
      <p class="small muted" style="margin:8px 0">Kreuze zwei deiner Sorten. Die neue Sorte erbt Aussehen und Werte von beiden – mit etwas Zufall. Manchmal wird sie besser als beide Eltern.</p>
      <div class="sec">Mutterpflanze</div>${chips(labA, 'a')}
      <div class="sec">Vaterpflanze</div>${chips(labB, 'b')}
      <div class="tags" style="margin-bottom:10px">${range(A.yield, B.yield, 'Ertrag')}${range(A.price, B.price, 'Preis')}<span>Qualität ab ~${Math.round((A.care + B.care) / 2 + 3)}</span></div>
      <input class="field-in" id="lab-name" maxlength="24" placeholder="Name der neuen Sorte" value="${esc(labName)}" autocomplete="off">
      <button class="btn wide" style="margin-top:10px" id="lab-go" data-cost="${c}">Kreuzen · ${dh(c)}</button>`;
  }
  function bindBook(s) {
    body.querySelectorAll('[data-bf]').forEach((b) => b.addEventListener('click', () => { bookFilter = b.dataset.bf; bookSel.clear(); body.scrollTop = 0; render(); }));
    body.querySelectorAll('[data-crop]').forEach((b) => b.addEventListener('click', () => { bookCrop = b.dataset.crop; bookSel.clear(); render(); }));
    body.querySelector('[data-edit]')?.addEventListener('click', () => { bookEdit = !bookEdit; bookSel.clear(); render(); });
    body.querySelectorAll('[data-sel]').forEach((c) => c.addEventListener('change', () => { if (c.checked) bookSel.add(c.dataset.sel); else bookSel.delete(c.dataset.sel); render(); }));
    body.querySelectorAll('[data-fav]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); LAB.toggleFav(s, b.dataset.fav); api.changed(); render(); }));
    body.querySelector('[data-delsel]')?.addEventListener('click', () => { const r = LAB.discardMany(s, [...bookSel]); undoList = r.gone; bookSel.clear(); if (r.kept.length) toast(`${r.kept.length} Sorte${r.kept.length > 1 ? 'n wachsen' : ' wächst'} gerade und ${r.kept.length > 1 ? 'bleiben' : 'bleibt'}.`, 'info'); api.changed(); render(); });
    body.querySelector('[data-hidesel]')?.addEventListener('click', () => { LAB.setHidden(s, [...bookSel], true); bookSel.clear(); api.changed(); render(); });
    body.querySelector('[data-showsel]')?.addEventListener('click', () => { LAB.setHidden(s, [...bookSel], false); bookSel.clear(); api.changed(); render(); });
    body.querySelector('[data-hideunused]')?.addEventListener('click', () => { const ids = STRAINS.filter((x) => (x.crop === 'koka') === (bookCrop === 'koka') && !(s.favs ?? []).includes(x.id)).map((x) => x.id); const r = LAB.setHidden(s, ids, true); toast(`${r.n} ungenutzte Basissorten ausgeblendet.`, 'info'); api.changed(); render(); });
    body.querySelector('[data-selall]')?.addEventListener('click', () => { for (const x of s.custom ?? []) if ((x.crop === 'koka') === (bookCrop === 'koka') && !LAB.isPlanted(s, x.id)) bookSel.add(x.id); render(); });
    body.querySelector('[data-showhid]')?.addEventListener('click', () => { showHidden = !showHidden; render(); });
    body.querySelector('[data-hide1]')?.addEventListener('click', (e) => { const id = e.currentTarget.dataset.hide1; LAB.setHidden(s, [id], !(s.hidden ?? []).includes(id)); api.changed(); render(); });
    body.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const st = (s.custom ?? []).find((x) => x.id === b.dataset.del); const r = LAB.discardCustom(s, b.dataset.del); if (!r.ok) { if (r.why) toast(r.why, 'bad'); return; } undoList = [st]; api.changed(); render(); }));
    body.querySelector('[data-cleanup]')?.addEventListener('click', () => { const gone = (s.custom ?? []).filter((c) => (c.rarity === 'gewoehnlich' || c.rarity === 'eigen') && !LAB.isPlanted(s, c.id)); gone.forEach((c) => LAB.discardCustom(s, c.id)); undoList = gone; api.changed(); render(); });
    body.querySelector('[data-undo]')?.addEventListener('click', () => { LAB.restoreCustom(s, undoList); undoList = null; api.changed(); render(); });
    body.querySelector('[data-mixopen]')?.addEventListener('click', () => { labMode = 'mix'; mixRes = null; openTab('labor'); });
    body.querySelectorAll('[data-book]').forEach((b) => b.addEventListener('click', () => { undoList = null; book = b.dataset.book || null; body.scrollTop = 0; render(); }));
    body.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => openTab(b.dataset.open)));
    body.querySelectorAll('[data-lab]').forEach((b) => b.addEventListener('click', () => { const [k, id] = b.dataset.lab.split(':'); if (k === 'a') labA = id; else labB = id; labName = $('lab-name')?.value ?? labName; render(); }));
    $('lab-name')?.addEventListener('input', (e) => { labName = e.target.value; });
    const go = $('lab-go');
    if (go) go.addEventListener('click', () => {
      const r = E.crossStrains(s, labA, labB, $('lab-name').value);
      if (!r.ok) { toast(r.why, 'bad'); return; }
      labName = ''; api.changed(); api.goalCheck(); showNewStrain(r.strain); book = r.strain.id; render(); updateTop();
    });
    const cv = $('st-cv');
    if (cv && book && book !== 'lab') { const st = strainOf(book); pv = api.preview(cv); pv?.setPlant(st, !s.strains.includes(st.id) && s.reputation < st.rep); }
  }
  function showNewStrain(st) {
    modalHTML(`<div class="newstrain"><div class="rar" style="color:${RARITY.eigen.color}">Neue Sorte gezüchtet</div><canvas id="ns-cv"></canvas>
      <h3 class="ev-title">${esc(st.name)}</h3><div class="small muted" style="margin-bottom:8px">${esc(st.origin)}</div>${strainTags(api.s, st)}
      <button class="btn wide" style="margin-top:12px" id="ns-ok">Ins Sortenbuch</button></div>`);
    const p = api.preview($('ns-cv')); p?.setPlant(st);
    $('ns-ok').onclick = () => { p?.dispose(); hideModal(); };
  }
  function guardsHTML(s) {
    const lo = loadout(s), max = guardMax(s), arms = s.sec?.arms ?? {}, P = protection(s);
    const armed = lo.filter((w) => w.arm).length;
    return `<div class="sec">Wachschutz</div>
      <div class="split"><div class="stat"><span>Wachen</span><b>${lo.length} / ${max}</b></div><div class="stat"><span>Schutz</span><b class="good">${P.toFixed(1).replace('.', ',')}</b></div>
        <div class="stat"><span>Bewaffnet</span><b>${armed} / ${lo.length}</b></div><div class="stat"><span>Auffälligkeit</span><b class="${armsAttn(s) > 0 ? 'warnc' : ''}">+${armsAttn(s).toFixed(1).replace('.', ',')}/Tag</b></div></div>
      <div class="list">${lo.map((w) => `<div class="item"><div class="ic">${icon('personal', 22)}</div><div class="grow"><div class="t ell">${esc(w.name)}</div><div class="s">${w.arm ? ARMS[w.arm].name : 'unbewaffnet'} · ${GUARD.wage} DH/Tag</div></div><button class="btn ghost small" data-act="unguard" data-arg="${w.id}">Entlassen</button></div>`).join('')}
        <div class="item"><div class="grow"><div class="t">Wache einstellen</div><div class="s">${lo.length < max ? `${GUARD.wage} DH Lohn pro Tag` : 'Sicherung ausbauen für mehr Wachen'}</div></div>${lo.length < max ? `<button class="btn small" data-act="guard" data-cost="${GUARD.hire}">${dh(GUARD.hire)}</button>` : ''}</div></div>
      <div class="sec">Arsenal</div>
      <div class="list">${Object.entries(ARMS).map(([id, a]) => { const lock = (s.upgrades.sicherung ?? 0) < a.need, n = arms[id] ?? 0;
        return `<div class="item"><div class="ic">${icon(a.icon, 24)}</div><div class="grow"><div class="t">${a.name} <span class="small muted">· ${n} im Lager</span></div><div class="s">${a.text} Schutz +${a.power}.</div></div>
          ${n ? `<button class="btn ghost small" data-act="sellarm" data-arg="${id}">−</button>` : ''}${lock ? `<span class="small muted">ab Stufe ${a.need}</span>` : `<button class="btn small" data-act="arm" data-arg="${id}" data-cost="${a.cost}">${dh(a.cost)}</button>`}</div>`; }).join('')}</div>
      <p class="small muted">Jede Wache nimmt sich automatisch die stärkste freie Waffe aus dem Arsenal. Wachen schützen vor Überfällen und Sabotage. Schwere Waffen machen die Polizei neugierig.</p>
      <div class="sec">${rivalOf(s).place}</div>
      ${(() => { const q = E.rivalQuiet(s), wait = E.raidReadyIn(s), su = E.raidSetup(s), R = rivalOf(s);
        return `<div class="item rival"><div class="ic">${icon('police', 24)}</div><div class="grow"><div class="t">${q ? `${R.first} ist geflohen` : R.leader}</div><div class="s">${q ? `Noch ${s.rival.until - s.day} Tage Ruhe: keine Sabotage, keine Überfälle, kein Abwerben.` : 'Wirbt deine Händler ab, sabotiert Felder, überfällt dein Lager.'}${s.rival?.beaten ? ` · ${s.rival.beaten}× besiegt` : ''}</div></div>
          ${su.guards < 1 ? '<span class="small muted">erst Wachen</span>' : wait > 0 ? `<span class="small muted">in ${wait} Tag${wait > 1 ? 'en' : ''}</span>` : '<button class="btn small" data-raid>Überfall</button>'}</div>`; })()}
      <p class="small muted">Kostet nichts. Mehr Wachen und bessere Waffen geben dir mehr Leben im Minispiel. Ein Überfall ist laut – die Polizei wird aufmerksam.</p>`;
  }
  function hashHTML(s) {
    const own = s.hashLines ?? [], P = s.upgrades.presse ?? 0;
    return `<div class="sec">Manufaktur-Linien <span class="small muted">${own.length}/${HASH_ORDER.length}</span></div><div class="list">${HASH_ORDER.map((id) => {
      const h = HASH_LINES[id], on = own.includes(id), lock = P < h.need;
      return `<div class="item"><div class="ic"><span class="hl-chip" style="--hc:#${h.color.toString(16).padStart(6, '0')}"></span></div><div class="grow"><div class="t">${h.name} <span class="small muted">· +${Math.round(h.press * 100)} % Wert</span></div><div class="s">${h.text} Im Online-Shop verkaufbar.</div></div>
        ${on ? '<span class="small good">läuft</span>' : lock ? `<span class="small muted">ab Stufe ${h.need}</span>` : `<button class="btn small" data-act="hashline" data-arg="${id}" data-cost="${h.cost}">${dh(h.cost)}</button>`}</div>`;
    }).join('')}</div>`;
  }
  function extrasHTML(s, b) {
    const list = Object.entries(EXTRAS).filter(([, x]) => x.b === b);
    if (!list.length) return '';
    return `<div class="sec">Extras</div><div class="list">${list.map(([id, x]) => {
      const own = (s.ext ?? []).includes(id), lock = (s.upgrades[b] ?? 0) < x.need;
      return `<div class="item"><div class="ic">${icon(x.icon, 24)}</div><div class="grow"><div class="t">${x.name}</div><div class="s">${x.text}</div></div>
        ${own ? '<span class="small good">gebaut</span>' : lock ? `<span class="small muted">ab Stufe ${x.need}</span>` : `<button class="btn small" data-act="ext" data-arg="${id}" data-cost="${x.cost}">${dh(x.cost)}</button>`}</div>`;
    }).join('')}</div>`;
  }
  function upgradeRow(s, k, u) {
    const L = s.upgrades[k], next = u.levels[L + 1];
    const xs = Object.entries(EXTRAS).filter(([, x]) => x.b === k), xo = xs.filter(([id]) => (s.ext ?? []).includes(id)).length;
    const cap = Math.min(u.levels.length - 1, allowedLevel(s, u.base ?? u.levels.length - 1));
    return `<div class="item"><div class="ic">${icon(u.icon, 24)}</div><div class="grow"><div class="t">${u.name} ${dots(L, cap)}${xs.length ? ` <span class="xchip" data-xb="${k}">Extras ${xo}/${xs.length}</span>` : ''}</div><div class="s ell">${next && L < cap ? `${next.look ? `<b class="look">Neu: ${next.look}</b> · ` : ''}Stufe ${L + 1}: ${u.effect(next)}` : next ? `Grenze dieser Welt: ${u.effect(u.levels[L])}` : `Maximal: ${u.effect(u.levels[L])}`}</div></div>
      ${next ? `<button class="btn" data-act="up" data-arg="${k}" data-cost="${next.cost}">${dh(next.cost)}</button>` : '<span class="small muted">max.</span>'}</div>`;
  }

  function renderFinanzen(s) {
    setHead('Geld', 'finanzen');
    let h = seg('finanzen', [['uebersicht', 'Übersicht'], ['steuerung', 'Steuerpult'], ['besitz', 'Besitz'], ['kredit', 'Bank']]);
    if (sub.finanzen === 'besitz') { renderImmo(s, h); return; }
    if (sub.finanzen === 'uebersicht') {
      const last = s.history.at(-1);
      const rows = last ? [['Verkauf', last.d.income.verkauf], ['Online-Shop', last.d.income.online ?? 0], ['Nachtclub', last.d.income.club ?? 0], ['Fleisch', last.d.income.fleisch ?? 0], ['Tourismus', last.d.income.tourismus ?? 0], ['Export (Boote)', last.d.income.export ?? 0], ['Immobilien', last.d.income.immobilien], ['Sonstiges', last.d.income.sonstiges], ['Shop-Kosten', -(last.d.exp.shop ?? 0)], ['Löhne', -last.d.exp.loehne], ['Qualität', -last.d.exp.qualitaet], ['Wartung', -last.d.exp.wartung], ['Maschinen', -last.d.exp.automation], ['Betrieb', -last.d.exp.betrieb], ['Zinsen', -last.d.exp.zinsen], ['Ereignisse', -last.d.exp.ereignisse]].filter(([, v]) => Math.abs(v) >= 1) : [];
      h += `<div class="split">
          <div class="stat"><span>Kontostand</span><b data-v="cash"></b></div><div class="stat"><span>Vermögen (netto)</span><b data-v="worth"></b></div>
          <div class="stat"><span>Frei verfügbar</span><b data-v="free"></b></div><div class="stat"><span>Schulden</span><b data-v="debt"></b></div>
        </div>
        <div class="sec">Gewinn der letzten Tage</div><canvas class="chart" id="chart"></canvas>
        <div class="sec">Gestern${last ? ` (Tag ${last.day})` : ''}</div>
        <div class="impact">${rows.map(([l, v]) => `<div><span>${l}</span><b class="${v >= 0 ? 'good' : 'bad'}">${sign(v)}</b></div>`).join('') || '<div class="full"><span>Der erste Tag läuft noch.</span></div>'}
          ${last ? `<div class="full"><span>Ergebnis</span><b class="${last.profit >= 0 ? 'good' : 'bad'}">${sign(last.profit)} DH</b></div>` : ''}</div>
        <div class="impact">${imp('Marktpreis', 'market')}${imp('Nachfrage', 'demand')}${imp('Dein Preis', 'price')}${imp('Absatz bis', 'sales')}</div>`;
      body.innerHTML = h; drawChart(s); return;
    }
    if (sub.finanzen === 'steuerung') {
      h += `<div class="impact">${imp('Einnahmen/Tag', 'incomeDay')}${imp('Kosten/Tag', 'costDay')}${imp('Ergebnis/Tag', 'profitDay', true)}
          ${imp('Ausbau/Tag', 'invest')}${imp('Rücklage', 'reserve')}${imp('Dein Preis', 'price')}${imp('Absatz bis', 'sales')}
          ${imp('Aufmerksamkeit', 'attnDay')}${imp('Frei verfügbar', 'free')}
          <div class="full"><span>Ausbau-Fonds → nächste Parzelle</span><b data-v="fund"></b></div><div class="full bar"><i data-w="fundW"></i></div></div>
        <div class="sec">Anbau</div>${slider('qualitaet')}${slider('wartung')}${slider('automation')}
        <div class="sec">Team</div>${slider('lohn')}${slider('personal')}
        <div class="sec">Geschäft</div>${slider('ausbau')}${slider('reserve')}${slider('risiko')}
        <p class="small muted">Alle Regler an einem Ort. Die Zahlen oben ändern sich sofort, Qualität, Ausrüstung und Stimmung folgen über die nächsten Tage. Risiko bringt bessere Preise, aber mehr Aufmerksamkeit.</p>`;
    } else {
      h += `<div class="split"><div class="stat"><span>Kreditrahmen</span><b data-v="limit"></b></div><div class="stat"><span>Schulden</span><b data-v="debt"></b></div></div>
        <p class="small muted">Kredit: 0,6 % Zinsen pro Tag. Konto im Minus wird zum Dispo mit 1,5 %. Liegen die Schulden 3 Tage über dem Rahmen, ist der Betrieb pleite.</p>
        <div class="list">
          <div class="item"><div class="grow"><div class="t">Kredit aufnehmen</div><div class="s">${localOf(s).bank}</div></div><button class="btn ghost small" data-act="loan" data-arg="5000">+5.000</button><button class="btn small" data-act="loan" data-arg="15000">+15.000</button></div>
          <div class="item"><div class="grow"><div class="t">Tilgen</div><div class="s">Dispo wird zuerst getilgt</div></div><button class="btn ghost small" data-act="repay" data-arg="5000">5.000</button><button class="btn small" data-act="repay" data-arg="all">Alles</button></div>
        </div>`;
    }
    body.innerHTML = h;
  }

  function drawChart(s) {
    const c = $('chart'); if (!c) return;
    const dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, hh = c.clientHeight;
    c.width = w * dpr; c.height = hh * dpr;
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const data = s.history.slice(-14);
    if (!data.length) { g.fillStyle = '#9aa6c0'; g.font = '12px system-ui'; g.fillText('Noch keine abgeschlossenen Tage.', 12, hh / 2); return; }
    const max = Math.max(500, ...data.map((d) => Math.abs(d.profit)));
    const mid = hh / 2, bw = (w - 20) / 14;
    g.fillStyle = '#26314b'; g.fillRect(10, mid, w - 20, 1);
    data.forEach((d, i) => {
      const bh = (Math.abs(d.profit) / max) * (mid - 12);
      g.fillStyle = d.profit >= 0 ? '#5fc46a' : '#ff6a55';
      const x = 10 + i * bw + 2;
      g.beginPath(); g.roundRect(x, d.profit >= 0 ? mid - bh : mid + 1, bw - 4, Math.max(2, bh), 3); g.fill();
    });
    g.fillStyle = '#9aa6c0'; g.font = '10px system-ui';
    g.fillText(`+${fmt(max)}`, 12, 12); g.fillText(`Tag ${data[0].day}–${data.at(-1).day}`, w - 80, hh - 6);
  }

  function renderImmo(s, prefix = '') {
    if (!prefix) setHead('Immobilien', 'immobilien');
    const owned = PROPERTIES.filter((p) => s.properties[p.id]);
    const total = owned.reduce((a, p) => a + E.propertyIncome(s, p), 0);
    const A = s.upgrades.anwesen ?? 0, au = UPGRADES.anwesen, an = au.levels[A + 1];
    const R = s.res;
    const CB = s.club;
    const city = (s.world ?? 0) === MEX_WORLD;
    const terra = (s.world ?? 0) === TERRA_WORLD, thai = (s.world ?? 0) === THAI_WORLD;
    body.innerHTML = prefix + `${terra || thai ? `<div class="sec">${thai ? 'Jade Palace' : 'Großprojekte'}</div>${(thai ? GP_THAI : GP_ORDER).map((id) => { const P = GP[id], L = gpLevel(s, id); return `<div class="item" data-gpopen="${id}"><div class="ic">${icon('hotel', 26)}</div><div class="grow"><div class="t">${P.name}${L ? ` · ${P.levels[L - 1].name} ${dots(L, P.levels.length)}` : ''}</div><div class="s">${L ? `Stufe ${L} von ${P.levels.length}${gpIncome(id, L) ? ` · +${dh(gpIncome(id, L))} pro Tag` : ''}` : `ab ${dh(P.levels[0].cost)} – ${P.short}`}</div></div><span class="small muted">›</span></div>`; }).join('')}` : ''}${city ? '' : `<div class="sec">Nachtclub</div>
      <div class="item" data-clubopen="1"><div class="ic">${icon('cafe', 26)}</div><div class="grow"><div class="t">${CB?.owned ? esc(CB.name) : `Grundstück in ${localOf(s).village}`}</div><div class="s">${CB?.owned ? `${CLUB_LEVELS[CB.level - 1].name} · ${dh(E.clubIncome(s))} pro Nacht` : `ab ${dh(CLUB_LEVELS[0].cost)} – Neon, DJ, VIP-Lounge, Dachterrasse`}</div></div><span class="small muted">›</span></div>`}
      ${(s.world ?? 0) === CANOPY_WORLD ? `<div class="sec">Baumhausimperium</div><div class="item" data-canopyopen="1"><div class="ic">${icon('hotel', 26)}</div><div class="grow"><div class="t">${(s.canopy?.level ?? 0) ? `${CANOPY_LEVELS[s.canopy.level - 1].name} ${dots(s.canopy.level, CANOPY_LEVELS.length)}` : 'Riesenbäume am Wasserfall'}</div><div class="s">${(s.canopy?.level ?? 0) ? `Stufe ${s.canopy.level} von ${CANOPY_LEVELS.length} · Prestige ${Math.round(prestige(s))}` : `ab ${dh(CANOPY_LEVELS[0].cost)} – Luxus in den Baumkronen unter dem Tafelberg`}</div></div><span class="small muted">›</span></div>` : ''}
      ${city ? `<div class="sec">Hacienda del Sol</div><div class="item" data-hacopen="1"><div class="ic">${icon('hotel', 26)}</div><div class="grow"><div class="t">${(s.hacienda?.level ?? 0) ? `${HAC_LEVELS[s.hacienda.level - 1].name} ${dots(s.hacienda.level, HAC_LEVELS.length)}` : 'Berggrundstück über der Stadt'}</div><div class="s">${(s.hacienda?.level ?? 0) ? `${(s.hacienda.parts ?? []).length} von ${Object.keys(HAC_PARTS).length} Bauteilen · Prestige ${Math.round(hacPrestige(s))}` : `ab ${dh(HAC_LEVELS[0].cost)} – Landhaus bis Imperio del Sol, Pools, Pferde, Sport`}</div></div><span class="small muted">›</span></div>` : ''}
      ${city || thai ? '' : `      <div class="sec">Residenz am Meer</div>
      <div class="item" data-resopen="1"><div class="ic">${icon('hotel', 26)}</div><div class="grow"><div class="t">${R?.owned ? `${RES_STYLES[R.style].name} · Prestige ${Math.round(prestige(s))}` : 'Grundstück mit Meerblick'}</div><div class="s">${R?.owned ? `${R.parts.length} von ${Object.keys(RES_PARTS).length} Bauteilen · ${R.cars.length} Autos` : `${dh(RES.cost)} – dann Haus, Pools, Garten, Zoo und mehr bauen`}</div></div><span class="small muted">›</span></div>
      ${R?.owned ? `<div class="item" data-marinaopen="1"><div class="ic">${icon('boot', 26)}</div><div class="grow"><div class="t">Privat-Marina</div><div class="s">${(s.marina?.level ?? 0) ? MARINA_LEVELS[s.marina.level - 1].name : `ab ${dh(MARINA_LEVELS[0].cost)} – Steg, Yachten, Mole, Clubhaus`}</div></div><span class="small muted">›</span></div>` : ''}`}
      <div class="sec">Dein Anwesen</div>
      <div class="anw"><div class="row"><div class="ic" style="width:38px;height:38px;border-radius:11px;background:var(--card2);display:grid;place-items:center">${icon('hotel', 26)}</div><div class="grow"><b>${au.levels[A].name}</b>${dots(A, au.levels.length - 1)}<div class="small muted">${A ? `Ruf +${(A * 0.12).toFixed(2).replace('.', ',')} pro Tag` : 'Noch ein einfaches Bauernhaus'}</div></div><button class="btn ghost small" data-look="haus">Ansehen</button></div>
        ${an ? `<div class="row" style="margin-top:10px"><div class="grow small muted">Nächste Stufe: <b style="color:var(--text)">${an.name}</b></div><button class="btn small" data-act="up" data-arg="anwesen" data-cost="${an.cost}">${dh(an.cost)}</button></div>` : '<p class="small good" style="margin:8px 0 0">Höchste Stufe – das prächtigste Anwesen im Rif.</p>'}</div>
      <div class="sec">Tarnfirmen</div>
      <div class="split"><div class="stat"><span>Besitz</span><b>${owned.length} / ${PROPERTIES.length}</b></div><div class="stat"><span>Einnahmen/Tag</span><b class="good">${dh(total)}</b></div></div>
      <div class="sec">Angebote in ${worldOf(s).town}</div>
      <div class="list">${PROPERTIES.map((p) => propRow(s, p)).join('')}</div>
      <p class="small muted">Tarnfirmen bringen sauberes Geld und lassen die Aufmerksamkeit schneller sinken. Tippe auf einen Eintrag, um hinzufliegen.</p>`;
    body.querySelectorAll('[data-prop]').forEach((el) => el.addEventListener('click', () => api.select({ kind: 'property', id: el.dataset.prop }, true)));
    body.querySelector('[data-marinaopen]')?.addEventListener('click', () => api.select({ kind: 'marina' }, true));
    body.querySelector('[data-clubopen]')?.addEventListener('click', () => api.select({ kind: 'club' }, true));
    body.querySelector('[data-resopen]')?.addEventListener('click', () => api.select({ kind: 'res' }, true));
    body.querySelector('[data-canopyopen]')?.addEventListener('click', () => api.select({ kind: 'canopy' }, true));
    body.querySelector('[data-hacopen]')?.addEventListener('click', () => api.select({ kind: 'hacienda' }, true));
    body.querySelectorAll('[data-gpopen]').forEach((e) => e.addEventListener('click', () => api.select({ kind: 'gp', id: e.dataset.gpopen }, true)));
    body.querySelector('[data-look]')?.addEventListener('click', () => api.select({ kind: 'building', id: 'haus' }, true));
  }
  function propRow(s, p) {
    const o = s.properties[p.id], net = E.propertyIncome(s, p) - p.upkeep;
    const locked = s.reputation < p.minRep;
    return `<div class="item" data-prop="${p.id}"><div class="ic">${icon(PROP_ICON[p.id], 24)}</div><div class="grow"><div class="t ell">${p.name}</div>
      <div class="s">${p.kind} · ${o ? `Wert ${dh(o.value)}` : dh(p.price)} · <span class="${net >= 0 ? 'good' : 'bad'}">${sign(net)}/Tag</span></div></div>
      ${o ? `<button class="btn ghost small" data-act="sellp" data-arg="${p.id}">Verkaufen</button>` : locked ? `<span class="small warnc">Ruf ${p.minRep}</span>` : `<button class="btn small" data-act="buyp" data-arg="${p.id}" data-cost="${p.price}">Kaufen</button>`}</div>`;
  }

  function renderPersonal(s) {
    setHead('Team', 'personal');
    const full = s.workers.length >= E.beds(s) + 4;
    body.innerHTML = `<div class="impact">${imp('Belegschaft', 'workers')}${imp('Lohn pro Kopf', 'wage')}${imp('Arbeitskraft / Bedarf', 'labor')}${imp('Abdeckung', 'coverage')}
        ${imp('Stimmung → Ziel', 'satTarget')}${imp('Lohnkosten/Tag', 'costL')}</div>
      <button class="btn ghost wide" data-gosub="finanzen:steuerung">Lohn und Arbeitszeit im Steuerpult</button>
      <div class="item" style="margin-top:10px" data-xb="sicherung"><div class="ic">${icon('shield', 24)}</div><div class="grow"><div class="t">Wachschutz</div><div class="s">${s.sec?.guards.length ?? 0} Wachen · ${loadout(s).filter((w) => w.arm).length} bewaffnet</div></div><span class="small muted">›</span></div>
      <div class="sec" style="display:flex;justify-content:space-between;align-items:center">Belegschaft <button class="btn small" data-act="hire" data-cost="400" ${full ? 'disabled' : ''}>Einstellen · 400 DH</button></div>
      <div class="list">${s.workers.map((w) => { const st = E.workerSat(s, w); return `<div class="item"><div class="ic">${icon('personal', 22)}</div><div class="grow"><div class="t ell">${esc(w.name)}</div><div class="s">${w.role} · seit Tag ${w.since}</div><div class="bar" style="margin-top:4px"><i style="width:${st}%;background:${st < 35 ? 'var(--bad)' : st < 55 ? 'var(--warn)' : 'var(--good)'}"></i></div></div><button class="btn ghost small" data-act="fire" data-arg="${w.id}" aria-label="Entlassen">Entlassen</button></div>`; }).join('') || '<div class="muted small">Niemand arbeitet für dich.</div>'}</div>
      <p class="small muted">Mehr als ${E.beds(s)} Leute brauchen Unterkünfte, sonst sinkt die Stimmung. Überstunden steigern die Leistung, kosten aber Stimmung und erhöhen das Unfallrisiko.</p>`;
  }

  // ---------- Detail (angetipptes Gebäude) ----------

  // ---------- Welt 12: A New Life (Immobilien) ----------
  function syncNav(s) {
    const W12 = IM.isImmo(s), nb = document.querySelector('#nav button[data-tab="plantage"]'), pb = document.querySelector('#nav button[data-tab="personal"]');
    if (!nb || nb.dataset.im === String(W12)) return;
    nb.dataset.im = String(W12); nb.querySelector('[data-icon]').innerHTML = icon(W12 ? 'house' : 'plantage', 26); nb.lastChild.textContent = W12 ? 'Häuser' : 'Plantage';
    pb?.classList.toggle('hidden', W12); $('chip-heat')?.classList.toggle('hidden', W12); { const cs = $('chip-shop'); if (cs) { cs.querySelector('[data-icon]').innerHTML = icon(W12 ? 'house' : 'cart', 20); cs.setAttribute('aria-label', W12 ? 'Vermietung online' : 'Online-Shop'); } }
    const fb = $('farm-btn'); if (fb) { fb.querySelector('[data-icon]').innerHTML = icon(W12 ? 'house' : 'plantage', 20); fb.lastChild.textContent = W12 ? 'Firmensitz' : 'Zur Farm'; }
  }
  const islider = (k, name, v, min, max, low, high) => `<div class="slider"><div class="head"><span>${name}</span><b data-isv="${k}">${v} %</b></div><input type="range" min="${min}" max="${max}" step="1" value="${v}" data-islider="${k}" style="--p:${(v - min) / (max - min) * 100}%" aria-label="${name}"><div class="ends"><span>${low}</span><span>${high}</span></div></div>`;
  function immoVals(s) {
    const e = IM.immoEstimate(s);
    return { income: `+${short(e.income)} DH`, costs: `−${short(e.costs)} DH`, profit: `<span class="${e.profit >= 0 ? 'good' : 'bad'}">${e.profit >= 0 ? '+' : '−'}${short(Math.abs(e.profit))} DH</span>`, occ: pct(e.occ * 100), q: `${e.quality}`, n: `${e.n}`, units: fmt(e.units), value: `${short(e.value)} DH`, work: `${e.working}`, occW: e.occ * 100, qW: e.quality };
  }
  function refreshImmo() {
    const V = immoVals(api.s);
    body.querySelectorAll('[data-iv]').forEach((el) => { const v = V[el.dataset.iv]; if (v != null) el.innerHTML = v; });
    body.querySelectorAll('[data-iw]').forEach((el) => { const v = V[el.dataset.iw]; if (v != null) el.style.width = `${Math.max(0, Math.min(100, v))}%`; });
  }
  const ikpi = (ic, label, key, wkey) => `<div class="kpi"><div class="top">${icon(ic, 16)}${label}</div><b data-iv="${key}"></b>${wkey ? `<div class="bar"><i data-iw="${wkey}"></i></div>` : ''}</div>`;
  const useIcon = { wohnen: 'house', gewerbe: 'stand', restaurant: 'cafe', hotel: 'hotel', club: 'star', passage: 'stand', halle: 'star' };
  const CX_ICON = { komplex: 'immobilien', passage: 'stand', halle: 'star' };
  const MOD_ICON = { luxus: 'gem', maisonette: 'immobilien', wellness: 'herz', garage: 'garage', dachrest: 'cafe', suiten: 'hotel', vip: 'star',  fassade: 'house', balkone: 'immobilien', aufzug: 'gear', dach: 'leaf', penthouse: 'star', pool: 'drop', lobby: 'personal', hof: 'brunnen', licht: 'gem', solar: 'solar' };
  function houseRow(s, B, o) {
    const st = IM.buildingStats(s, B, o);
    const sub = o ? `${IM.IMMO_USES[o.use].name} · ${o.mods.length} Umbauten${o.cx ? ` · ${esc(IM.cxOf(s, o)?.name ?? '')}` : ''}${o.work ? ' · Baustelle' : ` · ${pct(st.occ * 100)} vermietet · ${sign(st.profit)} DH/Monat`}` : `${B.units} Wohnungen · ${dh(B.price)} · Miete ca. ${short(st.rentMonth)} DH`;
    return `<div class="item" data-act="ifly" data-arg="${B.id}"><div class="ic">${icon(o ? useIcon[o.use] : 'house', 26)}</div><div class="grow"><div class="t">${esc(B.street)} ${B.nr}</div><div class="s">${sub}</div></div>${o ? dots(IM.levelOf(o), 5) : ''}</div>`;
  }
  function renderWeltImmo(s) {
    const sure = Date.now() - reset12At < 5000;
    setHead(s.company || 'A New Life', 'welt');
    body.innerHTML = `${worldCardHTML(s)}
      <p class="muted" style="margin:0 0 10px">Die Plantage ist Geschichte. In Saint-Valéry baust du dir ein Immobilien-Imperium auf: Häuser kaufen, umbauen (bis zum Penthouse), vermieten – und ganze Blocks zu Luxusvierteln machen. Ein Spieltag ist ein Monat.</p>
      <div class="places">${[['Firmensitz', -15, -92], ['Festival', 232, 257], ['Boulevard', -40, 50], ['Sternplatz', 93, -34], ['Markthalle', 222, -163], ['Basilika', 190, -238], ['Turm', 245, 191], ['Park', -115, 191], ['Square', 49, 79]].map(([n, x, z]) => `<button data-flyxz="${x},${z}">${n}</button>`).join('')}</div>
      <div class="kpis">${ikpi('house', 'Häuser', 'n')}${ikpi('personal', 'Wohnungen', 'units')}${ikpi('herz', 'Vermietet', 'occ', 'occW')}${ikpi('star', 'Wohnqualität', 'q', 'qW')}${ikpi('geld', 'Ergebnis/Monat', 'profit')}${ikpi('gear', 'Baustellen', 'work')}</div>
      <div class="sec" style="display:flex;justify-content:space-between;align-items:center">Neueste Nachrichten <button class="btn ghost small" data-open="news">Alle</button></div>
      <div class="feed card">${feedHTML(s, s.log.slice(0, 4))}</div>
      <div class="sec">Neu anfangen</div>
      <div class="item"><div class="ic">${icon('gear', 26)}</div><div class="grow"><div class="t">Welt 12 von vorn</div><div class="s">Alle Häuser, Geld und das Festival weg, Start wieder mit ${short(IM.IMMO_START)}. Firma, Name und die früheren Welten bleiben.</div></div>${sure ? '<button class="btn small" data-reset12>Sicher? Nochmal tippen</button>' : '<button class="btn small ghost" data-reset12>Neustart</button>'}</div>`;
    body.querySelector('[data-reset12]').onclick = () => {
      if (Date.now() - reset12At > 5000) { reset12At = Date.now(); render(); return; }
      reset12At = 0; const r = api.restartImmo(); if (r && !r.ok) toast(r.why, 'bad');
    };
  }
  let reset12At = 0;
  let mgr = null;
  const immoMgr = () => (mgr ??= createImmoManager({ api, icon, dh, short, pct, esc, toast, rerender: () => render() }));
  function renderImmo12(s) {
    setHead('Häuser', 'house');
    const I = IM.immoOf(s), owned = Object.entries(I.b).map(([id, o]) => [IM.immoById(id), o]).filter(([B]) => B);
    let h = seg('immo12', [['besitz', 'Verwaltung'], ['markt', 'Kaufen'], ['regler', 'Regler']]);
    sub.immo12 ??= 'besitz';
    if (sub.immo12 === 'regler') {
      h += `<div class="impact"><div><span>Mieteinnahmen/Monat</span><b data-iv="income"></b></div><div><span>Kosten/Monat</span><b data-iv="costs"></b></div><div class="full"><span>Ergebnis/Monat</span><b data-iv="profit"></b></div><div><span>Vermietet</span><b data-iv="occ"></b></div><div><span>Wohnqualität</span><b data-iv="q"></b></div></div>
        ${islider('rent', 'Miethöhe', I.rent, 60, 160, 'günstig, alle wollen rein', 'teuer, mehr Leerstand')}
        ${islider('care', 'Instandhaltung', I.care, 0, 100, 'sparen, Häuser verfallen', 'top gepflegt, teurer')}
        <p class="small muted">Beide Regler gelten für alle Häuser. Hohe Miete bringt mehr pro Wohnung, aber weniger Mieter. Instandhaltung kostet, hebt aber über die nächsten Tage die Wohnqualität – und gute Häuser sind voller.</p>`;
    } else if (sub.immo12 === 'markt') {
      const free = IM.immoBuildings().filter((B) => !I.b[B.id]);
      const best = [...free].sort((a, b) => b.loc - a.loc || a.price - b.price).slice(0, 6), cheap = [...free].sort((a, b) => a.price - b.price).slice(0, 6);
      const blocks = [...new Set(owned.map(([B]) => B.block))].map((k) => [k, IM.blockHouses(k)]).filter(([, H]) => H.some((B) => !I.b[B.id]));
      h += `<p class="small muted" style="margin:0 0 8px">Tippe auf der Karte auf ein beliebiges Haus, um Preis und Lage zu sehen. Hier eine Auswahl:</p>
        <div class="sec">Beste Lagen</div><div class="list">${best.map((B) => houseRow(s, B, null)).join('')}</div>
        <div class="sec">Günstig zum Einstieg</div><div class="list">${cheap.map((B) => houseRow(s, B, null)).join('')}</div>
        ${blocks.length ? `<div class="sec">Blocks vervollständigen (10 % Rabatt)</div><div class="list">${blocks.map(([k, H]) => { const n = H.filter((B) => I.b[B.id]).length; return `<div class="item"><div class="ic">${icon('house', 26)}</div><div class="grow"><div class="t">Block an der ${esc(H[0].street)}</div><div class="s">${n} von ${H.length} Häusern gehören dir</div></div><button class="btn small" data-act="iblock" data-arg="${k}" data-cost="${IM.blockPrice(s, k)}">Rest ${short(IM.blockPrice(s, k))}</button></div>`; }).join('')}</div>` : ''}`;
    } else {
      const M = immoMgr();
      if (!M.state.edit && !M.state.bulk) h += `<div class="im-kpi im-kpi-all"><span><b data-iv="profit"></b>/Monat</span><span><b data-iv="occ"></b> belegt</span><span><b data-iv="units"></b> Einh.</span><span>Wert <b data-iv="value"></b></span></div>`;
      h += M.render(s);
      body.innerHTML = h; M.bind(body); return;
    }
    body.innerHTML = h;
  }
  function renderImmoDetail(s, id) {
    const B = IM.immoById(id); if (!B) { body.innerHTML = ''; return; }
    const o = IM.immoOf(s).b[id], st = IM.buildingStats(s, B, o), L = IM.IMMO_LEVELS;
    setHead(`${B.street} ${B.nr}`, o ? useIcon[o.use] : 'house');
    const H = IM.blockHouses(B.block), mine = H.filter((x) => IM.immoOf(s).b[x.id]).length;
    const kz = (n) => { const a = Math.abs(n); return a >= 1e9 ? `${(a / 1e9).toLocaleString('de-DE', { maximumFractionDigits: 2 })} Mrd` : a >= 1e6 ? `${(a / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Mio` : a >= 1e4 ? `${Math.round(a / 1e3)} Tsd` : fmt(a); };
    const lage = B.loc >= 1.5 ? 'Top-Lage' : B.loc >= 1.2 ? 'Gute Lage' : 'Normale Lage';
    sub.idet ??= {};
    const sec = (k, title, info, inner, open0 = false) => `<details class="im-det" data-idet="${k}" ${(sub.idet[k] ?? open0) ? 'open' : ''}><summary>${title}${info ? `<small>${info}</small>` : ''}</summary>${inner}</details>`;
    let h = '<div class="im-detail">';
    if (!o) {
      const preview = IM.buildingStats(s, B, { lv: 0, mods: [], use: 'wohnen' });
      h += `<div class="im-kpi"><span><b>${short(B.price)}</b> DH</span><span><b>${st.units}</b> Whg.</span><span><b>${B.floors + 2}</b> Etagen</span><span>${lage}</span></div>
        <div class="im-kpi"><span>Miete <b>${kz(preview.rentMonth)}</b>/Whg.</span><span>netto <b class="good">+${kz(preview.profit)}</b>/Monat</span><span>Block <b>${mine}/${H.length}</b></span></div>
        ${sec('info', 'Mehr Infos', '', `<p class="small muted">${B.shop ? 'Haus mit Läden im Erdgeschoss.' : 'Wohnhaus.'} Das Haus hat sich nach etwa ${Math.round(B.price / Math.max(1, preview.profit) / 12)} Jahren bezahlt gemacht. 1 Spieltag = 1 Monat: Die Miete kommt jeden Tag.</p>`)}
        <div class="im-dock"><div class="im-dbtn">${mine < H.length ? `<button class="btn small ghost" data-act="iblock" data-arg="${B.block}" data-cost="${IM.blockPrice(s, B.block)}">Block (${H.length - mine}) · ${short(IM.blockPrice(s, B.block))}</button>` : ''}<button class="btn" data-act="ibuy" data-arg="${id}" data-cost="${B.price}">Kaufen · ${short(B.price)} DH</button></div></div>`;
    } else {
      h += `<div class="im-kpi"><span><b class="good">+${kz(st.income)}</b>/Monat</span><span>Kosten <b>${kz(st.costs)}</b></span><span><b>${pct(st.occ * 100)}</b> belegt</span><span>Q <b>${st.quality}</b></span>${st.lux ? '<span class="good">Luxusviertel +20 %</span>' : ''}</div>
        <div class="im-kpi"><span>Wert <b>${short(IM.buildingValue(B, o))}</b></span><span><b>${st.units}</b> Einh.</span><span><b>${B.floors + 2}</b> Etagen</span><span>${lage}</span></div>`;
      if (o.work) { const ph = IM.workPhase(o); h += `<div class="im-work"><i style="width:${Math.round(ph.p * 100)}%"></i><span>${o.work.kind === 'mod' ? IM.IMMO_MODS[o.work.to].name : o.work.kind === 'cx' ? IM.IMMO_CX[o.work.to].name : o.work.kind === 'plan' ? `Umbau ${o.work.units.length} Einheiten` : IM.IMMO_USES[o.work.to].name} · ${ph.name} · noch ${(o.work.h / 24).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Tage</span></div>`; }
      const lvl = IM.levelOf(o), apts = IM.IMMO_USES[o.use]?.cx ? [] : IM.apartments(s, B, o), shown = sub.aptAll === id ? apts : apts.slice(0, 6);
      const C = IM.cxOf(s, o), grp = o.cx || o.work ? [] : IM.cxGroup(s, id), suites = IM.suites(s, B, o);
      h += `<div class="im-more-row" style="margin-bottom:6px"><button class="btn" style="flex:1" data-imedit="${id}">Etagen & Wohnungen gestalten</button></div>${o.plan ? '<p class="small muted" style="margin:-2px 0 6px">Einzeln aufgeteilt – Nutzung je Etage und Wohnung im Editor.</p>' : ''}`;
      if (C) h += `<div class="cp-next"><small>${IM.IMMO_CX[C.kind].name} · ${C.ids.length} Häuser</small><b>${esc(C.name)}</b><div class="list">${C.ids.map((k) => IM.immoById(k)).filter(Boolean).map((X) => `<div class="item" data-act="ifly" data-arg="${X.id}"><div class="ic">${icon('house', 20)}</div><div class="grow"><div class="t">${esc(X.street)} ${X.nr}</div></div></div>`).join('')}</div></div>`;
      const modRow = (k) => { const M = IM.IMMO_MODS[k], has = o.mods.includes(k), busy = o.work?.kind === 'mod' && o.work.to === k, why = IM.modBlock(B, o, k), c = IM.modCost(B, k);
          const eff = M.units ? `+${M.units} Whg., 3× Miete` : k === 'maisonette' ? 'größere Wohnungen' : M.extra ? `+${Math.round(M.rent * 100)} %, Stellplätze +${short(B.price * M.extra)}` : M.save ? `−${Math.round(M.save * 100)} % Nebenkosten` : `+${Math.round(M.rent * 100)} % Miete`;
          return `<div class="item" title="${esc(M.text)}"><div class="ic">${icon(MOD_ICON[k], 20)}</div><div class="grow"><div class="t">${M.name}${has ? ' <span class="small good">fertig</span>' : busy ? ' <span class="small warnc">im Bau</span>' : ''}</div><div class="s">${eff} · ${M.days} Tage${!has && why ? ` · <span class="warnc">${why}</span>` : ''}</div></div>${has || busy ? '' : `<button class="btn small ${why ? 'ghost' : ''}" data-act="imod" data-arg="${id}:${k}" data-cost="${c}" ${why || o.work ? 'disabled' : ''}>${short(c)}</button>`}</div>`; };
      const nB = IM.BASE_MODS.filter((k) => o.mods.includes(k)).length, nG = IM.BIG_MODS.filter((k) => o.mods.includes(k)).length;
      h += sec('mods', `Umbauten ${dots(lvl, 5)}`, `${nB}/${IM.BASE_MODS.length} fertig`, `<p class="small muted" style="margin:0 0 4px">${L[lvl].name}. Während der Bauzeit steht ein Gerüst, es gibt keine Miete.</p><div class="list">${IM.BASE_MODS.map(modRow).join('')}</div>`, true);
      h += sec('big', 'Große Ausbauten', `${nG}/${IM.BIG_MODS.length} fertig`, `<div class="list">${IM.BIG_MODS.map(modRow).join('')}</div>`);
      h += sec('use', 'Nutzung des Hauses', o.plan ? 'einzeln geplant' : IM.IMMO_USES[o.use].name, `<div class="list">${Object.entries(IM.IMMO_USES).filter(([k, U]) => !U.cx || o.use === k).map(([k, U]) => `<div class="item" title="${esc(U.text)}"><div class="ic">${icon(useIcon[k], 20)}</div><div class="grow"><div class="t">${U.name}${o.use === k ? ' <span class="small good">aktiv</span>' : ''}</div><div class="s">Miete ×${U.mult.toFixed(2).replace('.', ',')}${U.need.length ? ` · braucht ${U.need.map((n) => IM.IMMO_MODS[n].name).join(', ')}` : ''}</div></div>${o.use === k ? '' : `<button class="btn small ${U.need.some((n) => !o.mods.includes(n)) ? 'ghost' : ''}" data-act="iuse" data-arg="${id}:${k}" ${U.need.some((n) => !o.mods.includes(n)) || o.work ? 'disabled' : ''}>${k === 'wohnen' ? 'Zurück' : short(IM.useCost(B))}</button>`}</div>`).join('')}</div>`);
      if (apts.length) h += sec('apts', 'Wohnungen', `${apts.filter((a) => a.tenant).length}/${apts.length} belegt`, `<div class="list">${shown.map((a) => `<div class="item"><div class="ic">${icon(a.kind === 'pent' ? 'star' : a.kind === 'mais' ? 'immobilien' : 'house', 20)}</div><div class="grow"><div class="t">${esc(a.name)} · ${a.size} m²</div><div class="s">${a.tenant ? esc(a.tenant) : '<span class="warnc">frei</span>'}</div></div><b class="small">${short(a.rent)}</b></div>`).join('')}</div>
        ${apts.length > 6 && sub.aptAll !== id ? `<button class="btn ghost wide" data-aptall="${id}">Alle ${apts.length} zeigen</button>` : ''}`);
      if (suites.length) h += sec('suites', 'Suiten', `${suites.length}`, `<div class="list">${suites.map((x) => `<div class="item"><div class="ic">${icon('star', 20)}</div><div class="grow"><div class="t">${x.name} · ${x.size} m²</div><div class="s">${x.guest ? `Gast: ${esc(x.guest)}` : '<span class="warnc">frei</span>'}</div></div><b class="small">${short(x.night)}/Nacht</b></div>`).join('')}</div>`);
      if (!C) h += sec('cx', 'Zusammenlegen', grp.length >= 2 ? `${grp.length} Häuser möglich` : 'Nachbarhaus fehlt', `<p class="small muted" style="margin:0 0 4px">${grp.length >= 2 ? `Dir gehören ${grp.length} Häuser Wand an Wand (höchstens ${IM.CX_MAX}).` : 'Kauf ein Nachbarhaus (Wand an Wand), dann lassen sich die Häuser verbinden.'}</p><div class="list">${Object.entries(IM.IMMO_CX).map(([k, K]) => { const c = grp.length >= 2 ? IM.cxCost(grp, k) : 0; return `<div class="item" title="${esc(K.text)}"><div class="ic">${icon(CX_ICON[k], 20)}</div><div class="grow"><div class="t">${K.name}</div><div class="s">${K.days} Tage</div></div>${grp.length >= 2 ? `<button class="btn small" data-act="icx" data-arg="${id}:${k}" data-cost="${c}">${short(c)}</button>` : ''}</div>`; }).join('')}</div>`);
      h += sec('block', 'Block & Verkauf', `${mine}/${H.length} Häuser`, `<p class="small muted" style="margin:0 0 6px">Ganzer Block im Besitz und im Schnitt 4 Umbauten pro Haus → Luxusviertel (+20 % Miete, Garten im Innenhof).</p>
        <div class="im-more-row">${mine < H.length ? `<button class="btn small ghost" data-act="iblock" data-arg="${B.block}" data-cost="${IM.blockPrice(s, B.block)}">Restlichen Block · ${short(IM.blockPrice(s, B.block))}</button>` : ''}<button class="btn small ghost" data-act="isell" data-arg="${id}">Verkaufen · ${short(IM.buildingValue(B, o) * IM.SELL)}</button></div>`);
    }
    h += '</div>';
    body.innerHTML = h; bind(); refresh();
    body.querySelector('[data-imedit]')?.addEventListener('click', () => { immoMgr().open(id); sub.immo12 = 'besitz'; openTab('plantage'); });
    body.querySelectorAll('[data-idet] > summary').forEach((sm) => sm.addEventListener('click', () => { const d = sm.parentElement; sub.idet[d.dataset.idet] = !d.open; }));
  }
  function renderFestDetail(s) {
    const F = FE.festOf(s), st = FE.festStats(s);
    setHead('Festivalgelände', 'star');
    let h = `<p class="muted" style="margin:0 0 10px">Altes Fabrikgelände am Südrand: Backsteinhallen, Stahlvordach, viel Platz. Hier baust du deine eigene Open-Air-Location – Bühnen, Bars, VIP-Bereiche, alles frei platzierbar.</p>`;
    h += `<div class="list">${Object.entries(FE.FEST_LOTS).map(([k, L]) => { const own = F.lots.includes(k); return `<div class="item"><div class="ic">${icon('welt', 24)}</div><div class="grow"><div class="t">${L.name}${own ? ' <span class="small good">gehört dir</span>' : ''}</div><div class="s">${L.text}</div></div>${own ? '' : `<button class="btn small" data-act="flot" data-arg="${k}" data-cost="${L.price}" ${L.need && !F.lots.includes(L.need) ? 'disabled' : ''}>${short(L.price)}</button>`}</div>`; }).join('')}</div>`;
    if (F.lots.length) {
      h += `<div class="split" style="margin-top:10px"><div class="stat"><span>Bühnen</span><b>${st.stages}</b></div><div class="stat"><span>Zuschauer möglich</span><b>${fmt(st.cap)}</b></div><div class="stat"><span>Showqualität</span><b>${st.show}</b></div><div class="stat"><span>Wert der Anlage</span><b>${short(st.value)}</b></div></div>
        <div class="impact"><div><span>Bars & Essen</span><b>${st.bars}</b></div><div><span>VIP-Plätze</span><b>${st.vip}</b></div><div><span>Toiletten (Besucher)</span><b>${fmt(st.wc)}</b></div><div><span>Einlass pro Stunde</span><b>${fmt(st.entry)}</b></div></div>
        <button class="btn wide" style="margin-top:10px" data-act="fapp">Konzerte planen</button>
        <button class="btn ghost wide" style="margin-top:8px" data-act="fbuild">Baumodus öffnen</button>
        <details class="im-det" style="margin-top:8px" ${F.items.length ? '' : 'open'}><summary>Fertige Anlagen</summary><div class="list">${FE.PRESET_ORDER.map((pid) => { const P = FE.FEST_PRESETS[pid], c = FE.presetCost(pid), ps = FE.presetStats(s, pid), need = P.lots.some((k) => !F.lots.includes(k)); return `<div class="item" title="${esc(P.text)}"><div class="grow"><div class="t">${P.name}</div><div class="s">${fmt(ps.cap)} Zuschauer · Show ${ps.show}${need ? ' · <span class="warnc">braucht Webereihof</span>' : ''}</div></div><button class="btn small" data-act="fpreset" data-arg="${pid}" data-cost="${c}" ${need ? 'disabled' : ''}>${short(c)}</button></div>`; }).join('')}</div><p class="small muted">${F.items.length ? `Ersetzt deine jetzige Anlage, du bekommst ${short(FE.replaceValue(s))} DH dafür zurück. ` : ''}Danach kannst du alles einzeln verschieben, drehen oder verkaufen.</p></details>
        <p class="small muted">So wirkt das Gelände auf die Konzerte: freie Fläche = Zuschauerplätze, Technik = Showqualität, Tore und Kassen = Einlass, Bars und VIP = Zusatzumsatz, Toiletten = Zufriedenheit.</p>`;
    }
    body.innerHTML = h; bind();
  }
  function renderFinImmo(s) {
    setHead('Geld', 'finanzen');
    sub.finImmo ??= 'uebersicht';
    let h = seg('finImmo', [['uebersicht', 'Übersicht'], ['kredit', 'Bank']]);
    if (sub.finImmo === 'kredit') { sub.finanzen = 'kredit'; renderFinanzen(s); body.innerHTML = h + body.innerHTML.replace(/^<div class="seg">[\s\S]*?<\/div>/, ''); return; }
    const last = s.history.at(-1);
    h += `<div class="split"><div class="stat"><span>Kontostand</span><b data-v="cash"></b></div><div class="stat"><span>Vermögen (netto)</span><b data-v="worth"></b></div></div>
      <div class="impact"><div><span>Mieteinnahmen/Monat</span><b data-iv="income"></b></div><div><span>Kosten/Monat</span><b data-iv="costs"></b></div><div class="full"><span>Ergebnis/Monat</span><b data-iv="profit"></b></div><div class="full"><span>Wert aller Häuser</span><b data-iv="value"></b></div></div>
      <div class="sec">Gewinn der letzten Tage</div><canvas class="chart" id="chart"></canvas>
      ${last ? `<p class="small muted">Gestern (Tag ${last.day}): ${sign(last.profit)} DH</p>` : ''}`;
    body.innerHTML = h; setTimeout(() => drawChart(s), 0);
  }

  function renderDetail(s) {
    const d = detail;
    if (d.kind === 'immo') return renderImmoDetail(s, d.id);
    if (d.kind === 'fest') return renderFestDetail(s);
    if (d.kind === 'property') {
      const p = PROPERTIES.find((q) => q.id === d.id), o = s.properties[p.id];
      setHead(p.name, PROP_ICON[p.id]);
      body.innerHTML = `<p class="muted" style="margin:0 0 10px">${p.text}</p>
        <div class="split"><div class="stat"><span>${o ? 'Aktueller Wert' : 'Kaufpreis'}</span><b>${dh(o ? o.value : p.price)}</b></div><div class="stat"><span>Netto pro Tag</span><b class="good">${sign(E.propertyIncome(s, p) - p.upkeep)} DH</b></div>
        <div class="stat"><span>Art</span><b>${p.kind}</b></div><div class="stat"><span>${o ? 'Bisher verdient' : 'Benötigter Ruf'}</span><b>${o ? dh(o.earned) : p.minRep}</b></div></div>
        <div style="margin-top:10px">${o ? `<button class="btn ghost wide" data-act="sellp" data-arg="${p.id}">Verkaufen für ${dh(o.value * 0.92)}</button>` : `<button class="btn wide" data-act="buyp" data-arg="${p.id}" data-cost="${p.price}" data-rep="${p.minRep}">Kaufen für ${dh(p.price)}</button>`}</div>`;
    } else if (d.kind === 'land') {
      const L = LAND[d.id], own = (s.land ?? []).includes(d.id);
      setHead(L.name, 'welt');
      body.innerHTML = `<p class="muted" style="margin:0 0 10px">${L.text}</p>
        <div class="split"><div class="stat"><span>Neue Felder</span><b>${L.rects.length}</b></div><div class="stat"><span>Preis</span><b>${dh(L.cost)}</b></div></div>
        <p class="small muted">Nach dem Kauf verschwindet der Wildwuchs, Zaun oder Mauer wachsen mit, und du kannst dort Parzellen bepflanzen.</p>
        ${own ? '<p class="small good">Gehört dir.</p>' : `<button class="btn wide" data-act="land" data-arg="${d.id}" data-cost="${L.cost}">Land kaufen für ${dh(L.cost)}</button>`}`;
    } else if (d.kind === 'field' || d.kind === 'buyfield') {
      if (d.kind === 'buyfield' || d.idx >= s.fields.length) {
        const c = fieldCost(s.fields.length);
        setHead('Freie Parzelle', 'plantage');
        body.innerHTML = `<p class="muted" style="margin:0 0 10px">Brachliegendes Land innerhalb deines Zauns. Eine neue Parzelle bringt etwa ${Math.round(100 / 5)} kg pro Tag mehr – und braucht zwei weitere Leute.</p>
          <button class="btn wide" data-act="field" data-cost="${c}">Bepflanzen für ${dh(c)}</button>`;
      } else {
        const f = s.fields[d.idx], st = strainOf(f.strain);
        setHead(`Feld ${d.idx + 1} · ${st.name}`, 'plantage');
        body.innerHTML = `<p class="small muted" style="margin:0 0 6px">${st.text}</p>${strainTags(s, st)}
          <div class="sec">Sorte wechseln</div>
          <div class="strain-pick">${s.strains.map((id) => { const x = strainOf(id); return `<button class="${id === f.strain ? 'on' : ''}" data-act="plant" data-arg="${d.idx}:${id}">${strainIcon(x, 24)}${x.name}</button>`; }).join('')}</div>
          <div class="split"><div class="stat"><span>Wachstum</span><b data-v="fStage"></b></div><div class="stat"><span>Ernte in etwa</span><b data-v="fLeft"></b></div>
          <div class="stat"><span>Qualität</span><b data-v="quality"></b></div><div class="stat"><span>Effizienz</span><b data-v="eff"></b></div></div>
          <div class="sec">Gewächshaus</div>
          <div class="item"><div class="ic">${icon('gem', 24)}</div><div class="grow"><div class="t">${GREENHOUSE[f.gh ?? 0].name} ${dots(f.gh ?? 0, GREENHOUSE.length - 1)}</div><div class="s">${(f.gh ?? 0) ? `+${Math.round(GREENHOUSE[f.gh].grow * 100)} % Wachstum, +${Math.round(GREENHOUSE[f.gh].yield * 100)} % Ertrag, wetterfest` : 'Unter freiem Himmel – Hitze und Mehltau treffen dieses Feld.'}</div></div>
            ${GREENHOUSE[(f.gh ?? 0) + 1] ? `<button class="btn small" data-act="gh" data-arg="${d.idx}" data-cost="${GREENHOUSE[(f.gh ?? 0) + 1].cost}">${GREENHOUSE[(f.gh ?? 0) + 1].name} · ${dh(GREENHOUSE[(f.gh ?? 0) + 1].cost)}</button>` : '<span class="small muted">max.</span>'}</div>
          ${(() => { const P = E.ghAllPlan(s); return P.list.length > 1 ? `<button class="btn wide" style="margin-top:8px" data-act="ghall" data-cost="${P.min}">Alle Gewächshäuser +1 Stufe (${P.list.length} Felder) · ${dh(P.cost)}</button>` : ''; })()}
          <p class="small muted">Umpflanzen startet das Wachstum von vorn. Weitere Sorten gibt es im Sortenbuch.</p>`;
      }
    } else if (d.kind === 'worlds') {
      const cur = s.world ?? 0, max = api.maxWorld?.() ?? cur;
      setHead('Welten', 'welt');
      let h = `<p class="muted" style="margin:0 0 10px">Jede Welt hat eine Grenze, wie weit du ausbauen kannst. Für die nächste Welt zahlst du viel Geld und fängst dort mit einer neuen Farm an – mit 10 % deines Vermögens als Startgeld. Alte Welten bleiben gespeichert und du kannst sie besuchen.</p><div class="list">`;
      WORLDS.forEach((W, i) => {
        const here = i === cur, have = i <= max && (api.hasWorld?.(i) ?? false), next = i === max + 1 && cur === max, skip = !have && !next && i > max && E.canSkipTo(s, i);   // Welt 12 direkt aus Terra Grande, auch wenn Welt 11 schon einmal besucht wurde
        h += `<div class="item wrow w-${W.theme} ${here ? 'here' : ''}"><div class="ic"><span class="wdot"></span></div><div class="grow"><div class="t">${i + 1}. ${W.name} <span class="small muted">· bis Stufe ${W.cap}</span></div><div class="s">${W.text}</div></div>
          ${here ? '<span class="small good">du bist hier</span>' : have ? `<button class="btn small ghost" data-visit="${i}">Besuchen</button>` : next ? `<button class="btn small" data-advance="${i}">${dh(W.cost)}</button>` : skip ? `<button class="btn small ${E.freeCash(s) < W.cost ? 'ghost' : ''}" data-advance="${i}" title="Welt ${i} überspringen" style="white-space:normal;line-height:1.25;max-width:160px">Direkt hin<br><span style="white-space:nowrap">${E.freeCash(s) < W.cost ? `fehlen ${short(W.cost - E.freeCash(s))}` : dh(W.cost)}</span></button>` : `<span class="small muted">${dh(W.cost)}</span>`}</div>`;
      });
      h += '</div>';
      if ((s.archive ?? []).length) h += `<div class="sec">Deine Reise</div><div class="impact">${s.archive.map((a) => `<div class="full"><span>${WORLDS[a.world].name}</span><b>${dh(a.worth)} nach ${a.day} Tagen</b></div>`).join('')}</div>`;
      body.innerHTML = h;
      body.querySelectorAll('[data-visit]').forEach((b) => b.addEventListener('click', () => { if (confirm(`Zu ${WORLDS[+b.dataset.visit].name} wechseln? Diese Welt wird gespeichert.`)) api.visitWorld(+b.dataset.visit); }));
      body.querySelectorAll('[data-advance]').forEach((btn) => btn.addEventListener('click', () => {
        const to = +btn.dataset.advance, N = WORLDS[to], skipped = to > cur + 1;
        if (E.freeCash(s) < N.cost) { toast(`Für ${N.name} brauchst du ${dh(N.cost)} freies Geld. Frei sind gerade ${dh(E.freeCash(s))}${E.reserveAmount(s) > 0 ? ` (Reserve ${dh(E.reserveAmount(s))} ist gesperrt – Regler „Reserve“ senken)` : ''}.`, 'bad', undefined, 6000); return; }
        const start = Math.max(30000, Math.round((E.netWorth(s) - N.cost) * 0.1));
        if (!confirm(`Nach ${N.name} ziehen?${skipped ? `\n\nDu überspringst ${WORLDS[cur + 1].name}.` : ''}\n\nDu zahlst ${dh(N.cost)} und fängst dort neu an.\nStartgeld: ${to === 11 ? 'fest 40 Mio DH' : `etwa ${dh(start)} (10 % deines Vermögens)`}.\nDeine jetzige Farm bleibt gespeichert.`)) return;
        const r = api.advanceWorld(to); if (r && !r.ok && r.why) toast(r.why, 'bad');
      }));
    } else if (d.kind === 'fleet') {
      const F = s.fleet ?? { level: 0 }, L = FLEET_LEVELS[F.level - 1], est = E.fleetEstimate(s);
      setHead('Schmuggel-Bucht', 'boot');
      let h = `<p class="muted" style="margin:0 0 10px">Eine versteckte Bucht westlich der Residenz. Um 22 Uhr legen die Boote ab, um 3 Uhr wird draußen auf dem Meer übergeben, gegen 5 Uhr sind sie zurück. Im Ausland zahlen sie mehr – aber die Küstenwache kann eine Fahrt abfangen.</p>`;
      if (L) h += `<div class="impact"><div class="full"><span>Flotte</span><b>${L.name}</b></div><div class="full"><span>Ladung pro Nacht</span><b>bis ${L.cap} kg (60 % vom Lager)</b></div><div class="full"><span>Preis im Ausland</span><b class="good">+${Math.round((L.price - 1) * 100)} %</b></div><div class="full"><span>Risiko pro Fahrt</span><b class="${L.risk > 0.05 ? 'warnc' : ''}">${Math.round(L.risk * (0.6 + s.attention / 100) * 100)} %</b></div><div class="full"><span>Heute Nacht erwartet</span><b>${Math.round(est.kg)} kg · ${dh(est.value)}</b></div><div class="full"><span>Fahrten / abgefangen</span><b>${F.trips ?? 0} / ${F.caught ?? 0}</b></div></div>`;
      h += `<div class="sec">Ausbau</div><div class="list">${FLEET_LEVELS.map((l, i) => `<div class="item"><div class="grow"><div class="t">${i + 1}. ${l.name} <span class="small muted">· ${l.cap} kg, +${Math.round((l.price - 1) * 100)} %</span></div><div class="s">${l.text}</div></div>${i < F.level ? '<span class="small good">da</span>' : i === F.level ? `<button class="btn small" data-act="fleet" data-cost="${l.cost}">${dh(l.cost)}</button>` : `<span class="small muted">${dh(l.cost)}</span>`}</div>`).join('')}</div>
        <p class="small muted">Die Boote nehmen Ware aus dem Lager mit. Abgefangene Fahrten kosten die Ladung und bringen Aufmerksamkeit.</p>`;
      body.innerHTML = h;
    } else if (d.kind === 'hacienda') {
      const H = s.hacienda ?? { level: 0, parts: [], colors: {} }, L = H.level ?? 0, cur = HAC_LEVELS[L - 1], next = HAC_LEVELS[L], owned = new Set(H.parts ?? []);
      setHead('Hacienda del Sol', 'hotel');
      let h = `<div class="cp-head"><div><span>Ausbau</span><b>${L} / ${HAC_LEVELS.length}</b></div><div><span>Bauteile</span><b>${owned.size} / ${Object.keys(HAC_PARTS).length}</b></div><div><span>Prestige</span><b>${Math.round(hacPrestige(s))}</b></div></div>`;
      h += `<p class="muted" style="margin:10px 0">Ein großes Berggrundstück hoch über San Delgado, mit Blick über die Dächer bis zum Meer. Vom Landhaus bis zum Imperio del Sol – dazu Pools, Pferde, Sportplätze und alles, was eine Hacienda braucht.</p>`;
      if (cur) h += `<div class="impact"><div class="full"><span>Jetzt</span><b>${cur.name}</b></div></div>`;
      if (next) h += `<div class="cp-next"><small>Nächste Stufe</small><b>${L + 1}. ${next.name}</b><span>${next.text}</span><button class="btn wide" data-act="hacbuild" data-cost="${next.cost}">${L ? 'Ausbauen' : 'Bauen'} für ${dh(next.cost)}</button></div>`;
      else h += '<p class="small good">Imperio del Sol – höchste Stufe erreicht.</p>';
      if (L) {
        const groups = {}; for (const [id, P] of Object.entries(HAC_PARTS)) (groups[P.g] ??= []).push([id, P]);
        h += `<div class="sec">Farben</div>` + Object.entries({ fassade: 'Fassade', dach: 'Dächer', rahmen: 'Fensterrahmen', boden: 'Böden', akzent: 'Akzente', pool: 'Poolwasser' }).map(([k, l]) => `<div class="small muted" style="margin:6px 0 4px">${l}</div><div class="swatches">${HAC_COLORS[k].map(([n, c], i) => `<button class="sw-c ${(H.colors?.[k] ?? 0) === i ? 'on' : ''}" data-haccol="${k}:${i}" title="${n}" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('')}</div>`).join('');
        for (const [g, list] of Object.entries(groups)) h += `<div class="sec">${g}</div><div class="list">${list.map(([id, P]) => { const lock = P.lvl && L < P.lvl ? `ab Stufe ${P.lvl}` : P.need && !owned.has(P.need) ? `braucht ${HAC_PARTS[P.need].name}` : ''; return `<div class="item"><div class="grow"><div class="t">${P.name} <span class="small muted">· Prestige +${P.p}</span></div><div class="s">${P.text}${lock ? ` <em class="warnc">(${lock})</em>` : ''}</div></div>${owned.has(id) ? '<span class="small good">da</span>' : lock ? `<span class="small muted">${dh(P.cost)}</span>` : `<button class="btn small" data-act="hacpart" data-arg="${id}" data-cost="${P.cost}">${dh(P.cost)}</button>`}</div>`; }).join('')}</div>`;
      }
      h += `<div class="sec">Alle Stufen</div><div class="list">${HAC_LEVELS.map((l, i) => `<div class="item"><div class="grow"><div class="t">${i + 1}. ${l.name} <span class="small muted">· Prestige +${l.p}</span></div><div class="s">${l.text}</div></div>${i < L ? '<span class="small good">da</span>' : `<span class="small muted">${dh(l.cost)}</span>`}</div>`).join('')}</div>`;
      body.innerHTML = h;
      body.querySelectorAll('[data-haccol]').forEach((b) => b.addEventListener('click', () => { const [k, i] = b.dataset.haccol.split(':'); E.setHacColor(s, k, +i); api.changed(); render(); }));
    } else if (d.kind === 'gp') {
      const P = GP[d.id], L = gpLevel(s, d.id), cur = P.levels[L - 1], next = P.levels[L];
      setHead(P.name, 'hotel');
      let h = `<div class="cp-head"><div><span>Ausbau</span><b>${L} / ${P.levels.length}</b></div><div><span>Prestige</span><b>+${P.levels.slice(0, L).reduce((a, l) => a + l.p, 0)}</b></div></div>`;
      h += `<p class="muted" style="margin:10px 0">${P.text}</p>`;
      if (cur && P.cargo) { const est = E.airEstimate(s), A = s.air ?? { trips: 0, kg: 0, dh: 0, caught: 0 }; h += `<div class="impact"><div class="full"><span>Jetzt</span><b>${cur.name}</b></div><div class="full"><span>Ladung pro Flug</span><b>bis ${cur.cap.toLocaleString('de-DE')} kg (70 % vom Lager)</b></div><div class="full"><span>Preis im Ausland</span><b class="good">+${Math.round((cur.price - 1) * 100)} %</b></div><div class="full"><span>Abflug</span><b>${cur.every === 1 ? 'jeden Tag' : `alle ${cur.every} Tage`} um 21 Uhr${est.inDays ? ` · in ${est.inDays} ${est.inDays === 1 ? 'Tag' : 'Tagen'}` : ' · heute'}</b></div><div class="full"><span>Nächster Flug erwartet</span><b>${Math.round(est.kg).toLocaleString('de-DE')} kg · ${dh(est.value)}</b></div><div class="full"><span>Bringt ungefähr</span><b class="good">${dh(E.airPerDay(s, cur))} pro Tag</b></div><div class="full"><span>Zollrisiko</span><b>${cur.risk ? `${Math.round(cur.risk * (0.6 + s.attention / 100) * 100)} %` : 'keins'}</b></div><div class="full"><span>Flüge / beschlagnahmt</span><b>${A.trips} / ${A.caught}</b></div></div>`; }
      else if (cur) h += `<div class="impact"><div class="full"><span>Jetzt</span><b>${cur.name}</b></div><div class="full"><span>Touristen bringen</span><b class="good">${dh(gpIncome(d.id, L))} pro Tag</b></div></div>`;
      if (next) h += `<div class="cp-next"><small>Nächste Stufe</small><b>${L + 1}. ${next.name}</b><span>${next.text}${P.cargo ? ` (bis ${next.cap.toLocaleString('de-DE')} kg, +${Math.round((next.price - 1) * 100)} %)` : ''}</span>${P.cargo ? `<span class="good">Bringt ungefähr ${dh(E.airPerDay(s, next))} pro Tag${next.risk ? '' : ' · kein Zoll'}</span>` : `<span class="good">Danach ${dh(gpIncome(d.id, L + 1))} pro Tag · in ${40} Tagen abbezahlt</span>`}<button class="btn wide" data-act="gpbuild" data-arg="${d.id}" data-cost="${next.cost}">${L ? 'Ausbauen' : 'Bauen'} für ${dh(next.cost)}</button></div>`;
      else h += `<p class="small good">${P.levels[P.levels.length - 1].name} – höchste Stufe erreicht.</p>`;
      if (d.id === 'luxusinsel' && L) h += `<div class="sec">Farben</div>` + Object.entries({ fassade: 'Fassade', dach: 'Dächer & Kuppel', pool: 'Poolwasser' }).map(([k, l]) => `<div class="small muted" style="margin:6px 0 4px">${l}</div><div class="swatches">${GP_COLORS[k].map(([n, c], i) => `<button class="sw-c ${(s.gpCol?.[k] ?? 0) === i ? 'on' : ''}" data-gpcol="${k}:${i}" title="${n}" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('')}</div>`).join('');
      h += `<div class="sec">Alle Stufen</div><div class="list">${P.levels.map((l, i) => `<div class="item"><div class="grow"><div class="t">${i + 1}. ${l.name} <span class="small muted">· Prestige +${l.p}</span></div><div class="s">${l.text}</div></div>${i < L ? '<span class="small good">da</span>' : `<span class="small muted">${dh(l.cost)}</span>`}</div>`).join('')}</div>`;
      body.innerHTML = h;
      body.querySelectorAll('[data-gpcol]').forEach((b) => b.addEventListener('click', () => { const [k, i] = b.dataset.gpcol.split(':'); E.setGPColor(s, k, +i); api.changed(); render(); }));
    } else if (d.kind === 'canopy') {
      const L = s.canopy?.level ?? 0, cur = CANOPY_LEVELS[L - 1], next = CANOPY_LEVELS[L];
      setHead('Baumhausimperium', 'hotel');
      let h = `<div class="cp-head"><div><span>Ausbau</span><b>${L} / ${CANOPY_LEVELS.length}</b></div><div><span>Prestige</span><b>${Math.round(prestige(s))}</b></div><div><span>Stil</span><b>${L >= 7 ? 'Gold & Licht' : L >= 4 ? 'Edelholz & Glas' : L ? 'Holz & Palmstroh' : '–'}</b></div></div>`;
      h += `<p class="muted" style="margin:10px 0">Riesenbäume direkt unter dem Tafelberg, gleich neben dem Wasserfall. Plattformen auf mehreren Höhen, Hängebrücken, später Seilbahn, Gärten und ein goldener Kronenpalast.</p>`;
      if (cur) h += `<div class="impact"><div class="full"><span>Jetzt</span><b>${cur.name}</b></div><div class="full"><span>Prestige aus dem Anwesen</span><b class="good">+${CANOPY_LEVELS.slice(0, L).reduce((a, l) => a + l.p, 0)}</b></div></div>`;
      if (next) h += `<div class="cp-next"><small>Nächste Stufe</small><b>${L + 1}. ${next.name}</b><span>${next.text}</span><button class="btn wide" data-act="canopy" data-cost="${next.cost}">Ausbauen für ${dh(next.cost)}</button></div>`;
      else h += '<p class="small good">Amazonas-Krone – höchste Stufe erreicht.</p>';
      h += `<div class="sec">Alle Stufen</div><div class="list">${CANOPY_LEVELS.map((l, i) => `<div class="item"><div class="grow"><div class="t">${i + 1}. ${l.name} <span class="small muted">· Prestige +${l.p}</span></div><div class="s">${l.text}</div></div>${i < L ? '<span class="small good">da</span>' : `<span class="small muted">${dh(l.cost)}</span>`}</div>`).join('')}</div>`;
      // Sammlergarten: Ausstellung aller Exoten
      const col = LAB.collectionOf(s), found = LAB.EXOTICS.filter((m) => col[m]).length, garden = !!s.canopy?.garden;
      h += `<div class="sec">Sammlergarten · ${found} / ${LAB.EXOTICS.length} Exoten</div>`;
      if (!garden) h += `<div class="cp-next"><small>Neu bauen</small><b>Sammlergarten</b><span>Eine Lichtung zwischen den Riesenbäumen mit ${LAB.EXOTICS.length} Sockeln – einer für jeden Exoten. Entdeckte Exoten stehen dort leuchtend und drehen sich, unentdeckte als dunkle Silhouette. Prestige +${GARDEN.p}, dazu +${GARDEN.pEach} je Fund.</span>${L >= GARDEN.need ? `<button class="btn wide" data-act="garden" data-cost="${GARDEN.cost}">Anlegen für ${dh(GARDEN.cost)}</button>` : `<span class="small muted">Ab Stufe ${GARDEN.need} (${CANOPY_LEVELS[GARDEN.need - 1].name})</span>`}</div>`;
      h += `<div class="list">${LAB.EXOTICS.map((m) => { const M = LAB.MUTATIONS[m], c = col[m], rec = LAB.RECIPES.find((r) => r.mut === m), st = { id: 'exo_' + m, crop: 'hanf', h: 1.05, w: 1, tint: M.tint ?? [0.3, 0.55, 0.28], bud: M.bud ?? [0.8, 0.8, 0.8], frost: 0, mutation: m };
        return `<div class="item"${garden && c ? ' data-exoview="1"' : ''}><div class="ic">${strainIcon(st, 30, !c)}</div><div class="grow"><div class="t">${c ? M.name : 'Unentdeckt'} <span class="small" style="color:${M.top ? '#ff4fd8' : '#f4b23a'}">${M.top ? 'Mythisch' : 'Legendär'}</span>${M.collector ? ' <span class="small muted">· Sammler</span>' : ''}</div><div class="s ell">${c ? `${esc(c.name ?? M.name)} · ${c.day != null ? `entdeckt an Tag ${c.day}` : 'früher entdeckt'}` : `Rezept „${rec?.name ?? '?'}“ im Labor${rec?.world ? ` · ab ${worldLabel(rec.world)}` : ''}`}</div></div>${c ? '<span class="small good">da</span>' : '<span class="small muted">?</span>'}</div>`; }).join('')}</div>`;
      body.innerHTML = h;
      body.querySelectorAll('[data-exoview]').forEach((el) => el.addEventListener('click', () => api.showBuild('garden')));
    } else if (d.kind === 'port') {
      const P = s.port ?? { level: 0 }, LV = portLevels(s), L = LV[P.level - 1], est = E.portEstimate(s), river = (s.world ?? 0) === RIVER_WORLD, rail = (s.world ?? 0) === RAIL_WORLD, truck = (s.world ?? 0) === TRUCK_WORLD;
      setHead(portName(s), rail ? 'zug' : truck ? 'truck' : 'boot');
      let h = truck ? `<p class="muted" style="margin:0 0 10px">Dein Lkw-Terminal im Süden der Hafeninsel. Lkw holen die Ware von der Farm über die Inselbrücken, im Terminal wird umgeladen. Um 18 Uhr fährt die Kolonne über die lange Brücke im Osten aufs Festland.</p>` : rail ? `<p class="muted" style="margin:0 0 10px">Dein Güterbahnhof auf der Terrasse über der Autobahn. An Abfahrtstagen kommt der Güterzug früh morgens aus dem Tunnel, wird den ganzen Tag beladen und fährt um 18 Uhr zurück in den Berg – weit hinaus ins Hinterland.</p>` : river ? `<p class="muted" style="margin:0 0 10px">Dein Hafen an der großen Flussbiegung, mitten im Regenwald. An Abfahrtstagen wird morgens geladen, um 18 Uhr legen die Flussfrachter ab und fahren flussabwärts zum Meer – die Klappbrücke an der Küstenstraße öffnet sich für sie.</p>` : `<p class="muted" style="margin:0 0 10px">Deine eigene Hafeninsel vor dem Riff, verbunden über die Hängebrücke am Hafenort. An Abfahrtstagen kommt der Frachter früh am Morgen, die Kräne laden den ganzen Tag, um 18 Uhr legt er ab – die Ware verschwindet zwischen tausenden Containern.</p>`;
      if (L) h += `<div class="impact"><div class="full"><span>Ausbau</span><b>${L.name}</b></div><div class="full"><span>Ladung je Abfahrt</span><b>bis ${L.cap.toLocaleString('de-DE')} kg (80 % vom Lager)</b></div><div class="full"><span>${rail || truck ? (truck ? 'Preis auf dem Festland' : 'Preis im Hinterland') : 'Preis in Übersee'}</span><b class="good">+${Math.round((L.price - 1) * 100)} %</b></div><div class="full"><span>Abfahrt</span><b>${L.every === 1 ? 'jeden Tag' : `alle ${L.every} Tage`} um 18 Uhr${truck ? ` · ${L.ships} Sattelzüge` : L.ships > 1 ? (rail ? ' · 2 Züge' : ' · 2 Schiffe') : ''}</b></div><div class="full"><span>Nächste Abfahrt</span><b>${est.inDays === 0 ? (s.hour < 18 ? 'heute' : `in ${L.every} Tag${L.every > 1 ? 'en' : ''}`) : `in ${est.inDays} Tag${est.inDays > 1 ? 'en' : ''}`} · ${Math.round(est.kg).toLocaleString('de-DE')} kg ≈ ${dh(est.value)}</b></div><div class="full"><span>${rail ? 'Bisher verladen' : 'Bisher verschifft'}</span><b>${(P.trips ?? 0)} Fahrten · ${Math.round(P.kg ?? 0).toLocaleString('de-DE')} kg · ${dh(P.dh ?? 0)}</b></div></div>`;
      h += `<div class="sec">Ausbau</div><div class="list">${LV.map((l, i) => `<div class="item"><div class="grow"><div class="t">${i + 1}. ${l.name} <span class="small muted">· ${l.cap.toLocaleString('de-DE')} kg, +${Math.round((l.price - 1) * 100)} %</span></div><div class="s">${l.text}</div></div>${i < P.level ? '<span class="small good">da</span>' : i === P.level ? `<button class="btn small" data-act="port" data-cost="${l.cost}">${dh(l.cost)}</button>` : `<span class="small muted">${dh(l.cost)}</span>`}</div>`).join('')}</div>
        <p class="small muted">${truck ? 'Die Sattelzüge nehmen Ware aus dem Lager mit. Je größer das Terminal, desto länger die Kolonnen – und desto öfter fahren sie.' : rail ? 'Die Züge nehmen Ware aus dem Lager mit. Je größer der Bahnhof, desto länger die Züge – und desto öfter fahren sie.' : 'Die Frachter nehmen Ware aus dem Lager mit. Je größer der Hafen, desto größer die Schiffe – und desto öfter legen sie ab.'}</p>`;
      body.innerHTML = h;
    } else if (d.kind === 'vz') {
      const VZL = vzLevels(s), PARH = s.world === PARIS_WORLD, L = s.vz?.level ?? 0, cur = VZL[L - 1], next = VZL[L];
      setHead(PARH ? 'Markthalle' : 'Versandzentrum', 'truck');
      let h = PARH ? `<p class="muted" style="margin:0 0 10px">Dein Versandzentrum in Saint-Valéry: eine Markthalle aus Gusseisen und Glas. Jede Stufe packt mehr Pakete pro Tag. Die Lkw fahren über die Ladestraße hinaus aus der Stadt.</p>` : `<p class="muted" style="margin:0 0 10px">Dein großes Versandzentrum am Kartenrand mit eigener Zufahrt. Jede Stufe packt mehr Pakete pro Tag – so schafft dein Shop auch ein großes Werbebudget. Die Lkw fahren von den Rampen hinaus aus der Gegend.</p>`;
      if (!s.shop) h += '<p class="small muted">Erst den Online-Shop eröffnen.</p>';
      if (cur) h += `<div class="impact"><div class="full"><span>Ausbau</span><b>${cur.name}</b></div><div class="full"><span>Zusätzlich</span><b class="good">+${cur.cap.toLocaleString('de-DE')} Pakete pro Tag</b></div><div class="full"><span>Lkw im Umlauf</span><b>${cur.trucks}</b></div></div>`;
      if (next && s.shop) h += `<div class="cp-next"><small>Nächste Stufe</small><b>${L + 1}. ${next.name}</b><span>${next.text} +${next.cap.toLocaleString('de-DE')} Pakete pro Tag.</span><button class="btn wide" data-act="vz" data-cost="${vzCost(s, L)}">${L ? 'Ausbauen' : 'Bauen'} für ${dh(vzCost(s, L))}</button></div>`;
      else if (!next) h += `<p class="small good">${PARH ? 'Prunktor' : 'Mega-Verteilzentrum'} – höchste Stufe erreicht.</p>`;
      h += `<div class="sec">Alle Stufen</div><div class="list">${VZL.map((l, i) => `<div class="item"><div class="grow"><div class="t">${i + 1}. ${l.name} <span class="small muted">· +${l.cap.toLocaleString('de-DE')} Pakete/Tag</span></div><div class="s">${l.text}</div></div>${i < L ? '<span class="small good">da</span>' : `<span class="small muted">${dh(vzCost(s, i))}</span>`}</div>`).join('')}</div>
        <p class="small muted">Der Preis richtet sich nach der Welt: in den ersten Welten günstiger, später teurer.</p>`;
      body.innerHTML = h;
    } else if (d.kind === 'brand') {
      const B = s.brand ?? { level: 0, sym: 'stern', col: 0 }, next = BRAND_LEVELS[B.level + 1];
      setHead('Eigene Marke', 'marke');
      let h = `<div class="brand-hero">${logoSVG(B, 96)}<div><b>${esc(s.company || 'Rif Empire')}</b><span class="small muted">${BRAND_LEVELS[B.level].name}${B.level ? ` · +${Math.round(BRAND_LEVELS[B.level].price * 100)} % Preis · +${BRAND_LEVELS[B.level].rep} Ruf/Tag` : ''}</span></div></div>
        <p class="small muted">Dein Zeichen kommt auf Säcke, Platten und Kisten – und auf Schilder vor Lager, Presse und Versandhaus.</p>
        <div class="sec">Zeichen</div><div class="brand-syms">${Object.entries(BRAND_SYMBOLS).map(([k, n]) => `<button class="bsym ${B.sym === k ? 'on' : ''}" data-bsym="${k}" title="${n}"><svg viewBox="0 0 100 100" width="30" height="30"><path d="${LOGO_PATHS[k]}" fill="currentColor" fill-rule="evenodd"/></svg><span>${n}</span></button>`).join('')}</div>
        <div class="sec">Farbe</div><div class="swatches">${BRAND_COLORS.map((c, i) => `<button class="sw-c ${B.col === i ? 'on' : ''}" data-bcol="${i}" style="background:${c}"></button>`).join('')}</div>
        <div class="sec">Stufen</div><div class="list">${BRAND_LEVELS.slice(1).map((l, i) => `<div class="item"><div class="grow"><div class="t">${i + 1}. ${l.name} <span class="small muted">· +${Math.round(l.price * 100)} % Preis</span></div><div class="s">${l.text}</div></div>${i + 1 <= B.level ? '<span class="small good">da</span>' : i + 1 === B.level + 1 ? `<button class="btn small" data-act="brand" data-cost="${l.cost}">${dh(l.cost)}</button>` : `<span class="small muted">${dh(l.cost)}</span>`}</div>`).join('')}</div>
        ${next ? '' : '<p class="small good">Kultmarke – höchste Stufe.</p>'}`;
      body.innerHTML = h;
      body.querySelectorAll('[data-bsym]').forEach((b) => b.addEventListener('click', () => { E.setBrand(s, b.dataset.bsym, null); api.changed(); render(); }));
      body.querySelectorAll('[data-bcol]').forEach((b) => b.addEventListener('click', () => { E.setBrand(s, null, +b.dataset.bcol); api.changed(); render(); }));
    } else if (d.kind === 'marina') {
      const lv = s.marina?.level ?? 0;
      setHead('Privat-Marina', 'boot');
      let h = `<p class="muted" style="margin:0 0 10px">Der Strand vor deiner Residenz. Vom Prunktor führt ein Weg hinunter ans Wasser – hier liegen deine Boote.</p>`;
      if (!s.res?.owned) h += '<p class="small warnc">Erst die Residenz am Meer kaufen.</p>';
      h += `<div class="list">${MARINA_LEVELS.map((l, i) => `<div class="item"><div class="grow"><div class="t">${i + 1}. ${l.name} <span class="small muted">· +${l.p} Prestige</span></div><div class="s">${l.text}</div></div>${i < lv ? '<span class="small good">gebaut</span>' : i === lv && s.res?.owned ? `<button class="btn small" data-act="marina" data-cost="${l.cost}">${dh(l.cost)}</button>` : `<span class="small muted">${dh(l.cost)}</span>`}</div>`).join('')}</div>`;
      body.innerHTML = h;
    } else if (d.kind === 'club') {
      const c = s.club ?? { owned: false, level: 0 }, PAR = (s.world ?? 0) === PARIS_WORLD;
      const CLUB_LEVELS = PAR ? CLUB_LV.map((l, i) => ({ ...l, ...CONCERT_LEVELS[i] })) : CLUB_LV;   // Saint-Valéry: Dachkonzert
      setHead(c.owned ? c.name : PAR ? 'Dachkonzert' : 'Nachtclub', 'cafe');
      let h = '';
      const hex = (v) => `#${v.toString(16).padStart(6, '0')}`;
      if (!c.owned) h = PAR ? `<p class="muted" style="margin:0 0 10px">Die Dachterrasse des Eckhauses am Boulevard Saint-Valéry, mit Blick über die Dächer bis zum Fluss. Hier entsteht dein Dachkonzert – von der kleinen Dach-Session bis zum Rooftop-Festival mit LED-Wand und Lasern.</p>` : `<p class="muted" style="margin:0 0 10px">Freies Grundstück am Rand von ${worldOf(s).town}, nur ein paar Schritte vom Ortskern. Hier entsteht dein Club – von der Bar bis zum Mega-Club mit LED-Wand und Lasern.</p>`; if (!c.owned) h += `
        <div class="impact"><div class="full"><span>Einnahmen</span><b>nur nachts, 20–4 Uhr</b></div><div class="full"><span>Erste Stufe</span><b>${CLUB_LEVELS[0].name} · ${dh(CLUB_LEVELS[0].income)}/Nacht</b></div></div>
        <button class="btn wide" data-act="clubbuild" data-cost="${CLUB_LEVELS[0].cost}">${PAR ? 'Dachkonzert starten' : 'Club eröffnen'} · ${dh(CLUB_LEVELS[0].cost)}</button>`;
      else {
        h = `<div class="split"><div class="stat"><span>Stufe</span><b>${c.level} / ${CLUB_LEVELS.length}</b></div><div class="stat"><span>Pro Nacht</span><b class="good">${dh(E.clubIncome(s))}</b></div></div>`;
        h += seg('club', [['ausbau', 'Ausbau'], ['look', 'Gestaltung']]);
        if (sub.club === 'ausbau') {
          h += `<div class="list">${CLUB_LEVELS.map((l, i) => `<div class="item"><div class="grow"><div class="t">${i + 1}. ${l.name} <span class="small muted">· ${dh(l.income)}/Nacht</span></div><div class="s">${l.text}</div></div>${i < c.level ? '<span class="small good">gebaut</span>' : i === c.level ? `<button class="btn small" data-act="clubbuild" data-cost="${l.cost}">${dh(l.cost)}</button>` : `<span class="small muted">${dh(l.cost)}</span>`}</div>`).join('')}
            <div class="item"><div class="grow"><div class="t">Pool auf der Dachterrasse</div><div class="s">Leuchtender Pool mit Liegen. +15 % Einnahmen.</div></div>${c.pool ? '<span class="small good">gebaut</span>' : c.level >= 4 ? `<button class="btn small" data-act="clubpool" data-cost="${CLUB.pool}">${dh(CLUB.pool)}</button>` : '<span class="small muted">ab Stufe 4</span>'}</div></div>
            <p class="small muted">Der Club ist nachts am schönsten: Neon, Lichtshow, Gäste in der Schlange. Mehr Ruf bringt mehr Gäste.</p>`;
        } else {
          h += `<div class="sec">Name</div><div class="row" style="gap:8px"><input class="sel" id="club-name" maxlength="18" value="${esc(c.name)}"><button class="btn small" id="club-name-ok">OK</button></div>
            <div class="sec">Fassade</div><div class="swatches">${CLUB_WALL.map(([n, v], i) => `<button class="sw-c ${c.wall === i ? 'on' : ''}" data-clubwall="${i}" title="${n}" style="background:${hex(v)}"></button>`).join('')}</div>
            <div class="sec">Neon</div><div class="swatches">${CLUB_NEON.map(([n, v], i) => `<button class="sw-c ${c.neon === i ? 'on' : ''}" data-clubneon="${i}" title="${n}" style="background:${hex(v)};box-shadow:0 0 10px ${hex(v)}"></button>`).join('')}</div>
            <p class="small muted">Gestaltung kostet nichts.</p>`;
        }
      }
      body.innerHTML = h;
      body.querySelectorAll('[data-clubwall]').forEach((el) => el.addEventListener('click', () => { E.setClubLook(s, { wall: +el.dataset.clubwall }); api.changed(); render(); }));
      body.querySelectorAll('[data-clubneon]').forEach((el) => el.addEventListener('click', () => { E.setClubLook(s, { neon: +el.dataset.clubneon }); api.changed(); render(); }));
      const nameOk = () => { E.setClubLook(s, { name: $('club-name').value }); api.changed(); render(); };
      body.querySelector('#club-name-ok')?.addEventListener('click', nameOk);
      body.querySelector('#club-name')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') nameOk(); });
    } else if (d.kind === 'res') {
      const R = s.res, P = prestige(s);
      setHead('Residenz', 'hotel');
      let h = '';
      if (!R?.owned) h = `<p class="muted" style="margin:0 0 10px">Großes Grundstück im Südwesten, direkt über dem Strand. Hier baust du dir dein eigenes Prunk-Anwesen – Stück für Stück, ganz nach deinem Geschmack.</p>
        <div class="impact"><div class="full"><span>Prestige</span><b>bringt Ruf, bessere Preise – und Aufmerksamkeit</b></div></div>
        <button class="btn wide" data-act="resbuy" data-cost="${RES.cost}">Grundstück kaufen · ${dh(RES.cost)}</button>`;
      else {
        h = `<div class="split"><div class="stat"><span>Prestige</span><b class="good">${Math.round(P)}</b></div><div class="stat"><span>Preis-Bonus</span><b>+${(Math.min(0.12, P * 0.0015) * 100).toFixed(1).replace('.', ',')} %</b></div>
          <div class="stat"><span>Ruf pro Tag</span><b>+${Math.min(1.5, P * 0.015).toFixed(2).replace('.', ',')}</b></div><div class="stat"><span>Aufmerksamkeit</span><b class="warnc">+${(P * 0.03).toFixed(1).replace('.', ',')}/Tag</b></div></div>`;
        h += seg('res', [['bauen', 'Bauen'], ['autos', 'Autos'], ['stil', 'Stil & Farben']]);
        if (sub.res === 'bauen') {
          const groups = [...new Set(Object.values(RES_PARTS).map((p) => p.g))];
          h += groups.map((g) => `<div class="sec">${g}</div><div class="list">${Object.entries(RES_PARTS).filter(([, p]) => p.g === g).map(([id, p]) => {
            const own = R.parts.includes(id), lock = p.need && !R.parts.includes(p.need);
            return `<div class="item"><div class="grow"><div class="t">${p.name} <span class="small muted">· +${p.p} Prestige</span></div><div class="s">${p.text}</div></div>${own ? '<span class="small good">gebaut</span>' : lock ? `<span class="small muted">erst ${RES_PARTS[p.need].name}</span>` : `<button class="btn small" data-act="respart" data-arg="${id}" data-cost="${p.cost}">${dh(p.cost)}</button>`}</div>`; }).join('')}</div>`).join('');
        } else if (sub.res === 'autos') {
          const hasG = R.parts.includes('garage');
          h += `<div class="sec">Farbe für das nächste Auto</div><div class="swatches">${CAR_COLORS.map(([n, c], i) => `<button class="sw-c ${i === carColor ? 'on' : ''}" data-carcol="${i}" title="${n}" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('')}</div>
            <div class="list">${Object.entries(RES_CARS).map(([t, c]) => `<div class="item"><div class="ic">${icon('garage', 24)}</div><div class="grow"><div class="t">${c.name}</div><div class="s">+${c.p} Prestige</div></div>${hasG ? `<button class="btn small" data-act="car" data-arg="${t}" data-cost="${c.cost}">${dh(c.cost)}</button>` : ''}</div>`).join('')}</div>
            ${hasG ? '' : '<p class="small warnc">Erst die Garage bauen (unter „Bauen“ → Extras).</p>'}
            <div class="sec">In der Garage · ${R.cars.length} / 8</div><div class="list">${R.cars.map((c, i) => `<div class="item"><div class="ic"><span class="dot-c" style="background:#${CAR_COLORS[c.color][1].toString(16).padStart(6, '0')}"></span></div><div class="grow"><div class="t">${RES_CARS[c.type].name}</div><div class="s">${CAR_COLORS[c.color][0]}</div></div><button class="btn ghost small" data-act="carsell" data-arg="${i}">Verkaufen</button></div>`).join('') || '<p class="small muted">Noch leer.</p>'}</div>`;
        } else {
          h += `<div class="sec">Baustil</div><div class="list">${Object.entries(RES_STYLES).map(([k, st]) => `<div class="item"><div class="grow"><div class="t">${st.name}</div><div class="s">${st.text}</div></div>${R.style === k ? '<span class="small good">aktiv</span>' : `<button class="btn ghost small" data-act="resstyle" data-arg="${k}">${R.parts.includes('haus') ? 'Umbauen · 150.000 DH' : 'Wählen'}</button>`}</div>`).join('')}</div>
            ${Object.entries({ wall: 'Wände', roof: 'Dach & Kuppeln', accent: 'Akzente', pool: 'Wasser' }).map(([k, l]) => `<div class="sec">${l}</div><div class="swatches">${RES_COLORS[k].map(([n, c], i) => `<button class="sw-c ${R.colors[k] === i ? 'on' : ''}" data-rescol="${k}:${i}" title="${n}" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('')}</div>`).join('')}
            <p class="small muted">Farben ändern kostet nichts.</p>`;
        }
      }
      body.innerHTML = h;
      body.querySelectorAll('[data-carcol]').forEach((b) => b.addEventListener('click', () => { carColor = +b.dataset.carcol; render(); }));
      body.querySelectorAll('[data-rescol]').forEach((b) => b.addEventListener('click', () => { const [k, i] = b.dataset.rescol.split(':'); E.setResColor(s, k, +i); api.changed(); render(); }));
    } else if (d.kind === 'plot') {
      const P = PLOTS[d.id], o = s.plots?.[d.id];
      setHead(P.name, 'welt');
      let h = `<p class="muted" style="margin:0 0 8px">${P.text}</p><div class="impact"><div class="full"><span>Vorteil</span><b class="good">${P.perk}</b></div></div>`;
      if (!o) h += `<button class="btn wide" data-act="plot" data-arg="${d.id}" data-cost="${P.cost}">Kaufen &amp; Straße bauen · ${dh(P.cost)}</button><p class="small muted">Nach dem Kauf führt eine Straße hierher, dann entscheidest du, was gebaut wird.</p>`;
      else if (!o.type) h += `<div class="sec">Was soll hier entstehen?</div><div class="list">${Object.entries(plotTypesFor(s)).map(([t, T]) => `<div class="item"><div class="ic">${icon(T.icon, 24)}</div><div class="grow"><div class="t">${T.name}</div><div class="s">${T.text} Stufe 1: ${T.effect(T.levels[0])}.</div></div><button class="btn small" data-act="pbuild" data-arg="${d.id}:${t}" data-cost="${T.levels[0].cost}">${dh(T.levels[0].cost)}</button></div>`).join('')}</div>`;
      else {
        const T = plotTypesFor(s)[o.type], next = T.levels[o.level];
        h += `<div class="impact"><div class="full"><span>Gebäude</span><b>${T.name} ${dots(o.level, T.levels.length)}</b></div><div class="full"><span>Jetzt</span><b>${T.effect(T.levels[o.level - 1])}</b></div>${next ? `<div class="full"><span>Nächste Stufe</span><b class="good">${next.look ? `Neu: ${next.look} · ` : ''}${T.effect(next)}</b></div>` : ''}
          ${o.type === 'farm' ? `<div class="full"><span>Lieferung pro Tag</span><b>${Math.round(E.plotFarmKg(s, d.id))} kg</b></div>` : ''}</div>`;
        if (o.type === 'farm') h += `<div class="sec">Sorte auf der Außenfarm</div><select class="sel" data-pstrain="${d.id}">${[...s.strains, ...(s.custom ?? []).map((c) => c.id)].filter((v, i, a) => a.indexOf(v) === i && strainOf(v).crop !== 'koka').map((id) => `<option value="${id}" ${id === o.strain ? 'selected' : ''}>${esc(strainOf(id).name)}</option>`).join('')}</select>`;
        h += next ? `<button class="btn wide" style="margin-top:10px" data-act="pbuild" data-arg="${d.id}:" data-cost="${next.cost}">Ausbauen für ${dh(next.cost)}</button>` : '<p class="small muted">Höchste Stufe erreicht.</p>';
      }
      body.innerHTML = h;
      body.querySelector('[data-pstrain]')?.addEventListener('change', (e) => { E.setPlotStrain(s, d.id, e.target.value); api.changed(); render(); });
    } else {
      const uk = d.id === 'haus' ? 'anwesen' : d.id, u = upFor(s, uk), info = d.id === 'haus' ? { name: u.levels[s.upgrades.anwesen ?? 0].name, icon: 'immobilien', text: `${BUILD_INFO.haus.text} ${u.text}` } : u;
      setHead(info.name, info.icon);
      let h = `<p class="muted" style="margin:0 0 10px">${info.text}</p>`;
      if (d.id === 'lager') h += `<div class="split" style="margin-bottom:10px"><div class="stat"><span>Im Lager</span><b data-v="store"></b></div><div class="stat"><span>Platz</span><b data-v="cap"></b></div></div>`;
      if (d.id === 'haus') h += `<div class="split" style="margin-bottom:10px"><div class="stat"><span>Vermögen</span><b data-v="worth"></b></div><div class="stat"><span>Ergebnis/Tag</span><b data-v="profitDay"></b></div></div>`;
      if (u) {
        const L = s.upgrades[uk] ?? 0, next = u.levels[L + 1];
        const capL = Math.min(u.levels.length - 1, allowedLevel(s, u.base ?? u.levels.length - 1));
        h += `<div class="impact"><div class="full"><span>Stufe</span><b>${L} von ${capL} ${dots(L, capL)}</b></div><div class="full"><span>Jetzt</span><b>${u.effect(u.levels[L])}</b></div>${next ? `<div class="full"><span>Nächste Stufe</span><b class="good">${u.effect(next)}</b></div>` : ''}</div>
          ${next ? `<button class="btn wide" data-act="up" data-arg="${uk}" data-cost="${next.cost}">Ausbauen für ${dh(next.cost)}</button>` : '<p class="small muted">Höchste Stufe erreicht.</p>'}`;
        h += extrasHTML(s, uk);
        if (uk === 'presse') h += hashHTML(s);
        if (uk === 'sicherung') h += guardsHTML(s);
      }
      body.innerHTML = h;
    }
    bind(); refresh();
  }

  // ---------- Menü, Start, Pleite ----------
  function modalHTML(html) { $('modal-card').innerHTML = html; $('modal').classList.remove('hidden'); }
  function hideModal() { $('modal').classList.add('hidden'); }
  /** Echte Spielzeit lesbar: „2 Std 15 Min“, „12 Min“, „3 Tage 4 Std“ */
  function playTime(sec = 0) {
    const m = Math.floor(sec / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
    return d ? `${d} ${d === 1 ? 'Tag' : 'Tage'} ${h % 24} Std` : h ? `${h} Std ${m % 60} Min` : `${m} Min`;
  }
  function showMenu() {
    const s = api.s;
    api.pauseFor('menu', true);
    modalHTML(`<div class="title-big">RIF <i>EMPIRE</i></div><p class="muted" style="margin:0">${esc(s.company || 'Deine Firma')} · ${esc(s.player?.name ?? '')} · Tag ${s.day} · Vermögen ${dh(E.netWorth(s))}</p>
      <div class="menu-list">
        <div class="toggle"><span>Schatten</span><button class="sw ${api.opts.shadows ? 'on' : ''}" id="m-sh" aria-label="Schatten"></button></div>
        <div class="toggle"><span>Hohe Auflösung</span><button class="sw ${api.opts.hires ? 'on' : ''}" id="m-hr" aria-label="Auflösung"></button></div>
        <div class="toggle"><span>Ton</span><button class="sw ${api.opts.sound ? 'on' : ''}" id="m-so" aria-label="Ton"></button></div>
        <div class="toggle"><span>Tag und Nacht</span><button class="sw ${api.opts.night !== false ? 'on' : ''}" id="m-nt" aria-label="Tag und Nacht"></button></div>
        <div class="card" style="background:var(--card2);text-align:left"><b>Spielzeit</b>
          <div class="row" style="justify-content:space-between;margin-top:4px"><span class="muted">In dieser Welt</span><b>${playTime(s.playSec)}</b></div>
          <div class="row" style="justify-content:space-between"><span class="muted">Insgesamt (alle Welten)</span><b>${playTime((s.playPrev ?? 0) + (s.playSec ?? 0))}</b></div>
          <div class="row" style="justify-content:space-between"><span class="muted">Spieltage in dieser Welt</span><b>${s.day}</b></div></div>
        <button class="btn ghost wide" id="m-photo">Fotomodus</button>
        <button class="btn ghost wide" id="m-me">Firma &amp; Figur bearbeiten</button>
        <button class="btn ghost wide" id="m-help">Steuerung &amp; Tipps</button>
        <button class="btn ghost wide" id="m-new">Neues Spiel</button>
        <button class="btn ghost wide" id="m-dev">${api.dev?.on ? 'Entwickler-Ansicht beenden' : 'Entwickler-Ansicht'}</button>
        <button class="btn wide" id="m-close">Weiterspielen</button>
      </div><p class="small muted" style="margin:10px 0 0">Wird automatisch gespeichert. Alle Personen, Orte und Firmen sind frei erfunden.</p>`);
    $('m-sh').onclick = (e) => { api.opts.shadows = !api.opts.shadows; e.target.classList.toggle('on', api.opts.shadows); api.applyOpts(); };
    $('m-hr').onclick = (e) => { api.opts.hires = !api.opts.hires; e.target.classList.toggle('on', api.opts.hires); api.applyOpts(); };
    $('m-help').onclick = showHelp;
    $('m-photo').onclick = () => { hideModal(); api.pauseFor('menu', false); api.photo(true); };
    $('m-nt').onclick = (e) => { api.opts.night = !(api.opts.night !== false); e.target.classList.toggle('on', api.opts.night); api.applyOpts(); };
    $('m-so').onclick = (e) => { api.opts.sound = !api.opts.sound; e.target.classList.toggle('on', api.opts.sound); api.applyOpts(); };
    $('m-me').onclick = () => { hideModal(); api.pauseFor('menu', false); showCreator(false); };
    $('m-new').onclick = () => { if (confirm('Neues Spiel starten? Der aktuelle Spielstand geht verloren.')) { hideModal(); api.pauseFor('menu', false); api.newGame(); } };
    $('m-close').onclick = () => { hideModal(); api.pauseFor('menu', false); };
    $('m-dev').onclick = () => (api.dev?.on ? api.dev.stop() : showDev());
  }
  /** Entwickler-Ansicht: Passwort, dann eine Welt voll ausgebaut ansehen (der echte Spielstand bleibt unberührt) */
  function showDev() {
    modalHTML(`<div class="title-big" style="font-size:22px">Entwickler-Ansicht</div>
      <p class="muted" style="margin:6px 0 10px">Lädt eine Welt komplett ausgebaut, nur zum Ansehen. Es wird nichts gespeichert – nach „Beenden“ ist dein Spielstand genau wie vorher.</p>
      <input id="dv-pw" type="password" placeholder="Passwort" autocomplete="off" style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid #3a4a60;background:#0f1622;color:#f2ece0;font-size:16px">
      <p class="small warnc" id="dv-err" style="min-height:16px;margin:6px 0"></p>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px">${WORLDS.map((W, i) => `<button class="btn ghost" style="min-width:0;white-space:normal;font-size:13px;padding:8px 6px" data-dvw="${i}">${i + 1}. ${esc(W.name)}</button>`).join('')}</div>
      <button class="btn wide" id="dv-jump" style="margin-top:10px">Code einlösen: direkt nach Welt 12</button>
      <button class="btn wide ghost" id="dv-x" style="margin-top:6px">Abbrechen</button>`);
    $('dv-jump').onclick = () => { if (!api.dev.checkJump($('dv-pw').value)) { $('dv-err').textContent = 'Falscher Code.'; return; } const r = api.dev.jump(); if (r && !r.ok) $('dv-err').textContent = r.why; };
    document.querySelectorAll('[data-dvw]').forEach((b) => b.addEventListener('click', () => { const pw = $('dv-pw').value; if (!api.dev.check(pw)) { $('dv-err').textContent = 'Falsches Passwort.'; return; } api.dev.start(+b.dataset.dvw); }));
    $('dv-x').onclick = () => { hideModal(); api.pauseFor('menu', false); };
  }
  function showHelp() {
    modalHTML(`<h3 class="ev-title">Steuerung &amp; Tipps</h3>
      <div class="stack small">
        <div class="card" style="background:var(--card2)"><b>Kamera</b><br>Ziehen = verschieben · Zwei Finger = zoomen und drehen · Maus: Rad zoomt, rechte Taste dreht · Tastatur: WASD, Q/E, +/−</div>
        <div class="card" style="background:var(--card2)"><b>Gebäude</b><br>Tippe auf Gebäude, Felder und Immobilien mit rotem Schild, um sie zu verwalten.</div>
        <div class="card" style="background:var(--card2)"><b>Regler</b><br>Jede Änderung zeigt sofort neue Schätzungen. Die echten Folgen entwickeln sich über Spieltage. Mehr ist nicht immer besser.</div>
        <div class="card" style="background:var(--card2)"><b>Gefahren</b><br>Volles Lager lässt Ernte verderben. Schlechte Stimmung führt zu Kündigungen und Streik. Hohe Aufmerksamkeit lockt Kontrollen an. Schulden über dem Kreditrahmen bedeuten Pleite.</div>
      </div><button class="btn wide" style="margin-top:12px" id="h-ok">Verstanden</button>`);
    $('h-ok').onclick = () => { hideModal(); api.pauseFor('menu', false); };
  }
  function showIntro(hasSave, onNew, onContinue) {
    const s = api.s;
    modalHTML(`<div class="intro-art">${icon('plantage', 96)}</div>
      <div class="title-big">RIF <i>EMPIRE</i></div>
      <p class="muted" style="margin:2px 0 12px">${hasSave && (s.world ?? 0) > 0 ? `Weiter geht es in ${worldOf(s).town} (${worldOf(s).name}).` : 'Marsa Taziri, an der Küste des Rif.'} Ein kleiner Hof, ein knappes Budget, vier Leute – und Nachbarn, die genau hinsehen. Baue aus der Plantage ein Imperium, ohne dass dir Bank, Rivalen oder Polizei den Boden wegziehen.</p>
      <div class="stack">${hasSave ? '<button class="btn wide" id="i-cont">Weiterspielen</button><button class="btn ghost wide" id="i-new">Neues Spiel</button>' : '<button class="btn wide" id="i-new">Spiel starten</button>'}</div>
      <p class="small muted" style="margin:12px 0 0">Fiktives Wirtschaftsspiel. Alle Personen, Orte und Firmen sind erfunden.</p>`);
    $('i-new').onclick = () => { if (hasSave && !confirm('Neues Spiel starten? Alle Welten und der alte Spielstand werden überschrieben.')) return; onNew('gruen'); };
    if (hasSave) $('i-cont').onclick = () => { hideModal(); onContinue(); };
  }
  /** Kartenwahl beim neuen Spiel: gleiche Orte und Wege, andere Natur */
  function chooseMap(cb) {
    modalHTML(`<div class="title-big" style="font-size:24px">Wähle deine Karte</div><p class="muted" style="margin:2px 0 12px">Gleiche Orte, Straßen und Grundstücke – nur die Natur ist anders.</p>
      <div class="maps"><button class="mapc" data-map="gruen"><i class="mp-gruen"></i><b>Rif-Gebirge</b><span>Grüne Hügel, Olivenhaine, Wiesen und Felder.</span></button>
      <button class="mapc" data-map="wueste"><i class="mp-wueste"></i><b>Wüste</b><span>Sanddünen, rote Felsen, Kakteen und eine grüne Oase am Fluss.</span></button></div>`);
    document.querySelectorAll('[data-map]').forEach((b) => b.addEventListener('click', () => { hideModal(); cb(b.dataset.map); }));
  }
  function showBankrupt(s) {
    modalHTML(`<div class="intro-art">${icon('warn', 80)}</div><h3 class="ev-title">Pleite</h3>
      <p class="ev-text">Die Bank hat alle Kredite gekündigt. Dein Imperium in Marsa Taziri ist nach ${s.day} Tagen am Ende.</p>
      <div class="split"><div class="stat"><span>Verkauft</span><b>${fmt(s.stats.soldKg)} kg</b></div><div class="stat"><span>Ernten</span><b>${s.stats.harvests}</b></div></div>
      <button class="btn wide" style="margin-top:12px" id="b-new">Neu anfangen</button>`);
    $('b-new').onclick = () => { hideModal(); api.newGame(); };
  }

  // ---------- Ziele ----------
  const goalEl = $('goal'), whyEl = $('goal-why');
  let lastGoal = -1;
  function updateGoal() {
    const s = api.s, g = currentGoal(s);
    if (s.goal !== lastGoal) {
      if (lastGoal >= 0) { goalEl.classList.remove('done'); void goalEl.offsetWidth; goalEl.classList.add('done'); }
      lastGoal = s.goal;
      $('goal-n').textContent = g ? (s.goal < 3 ? `Einstieg ${s.goal + 1}/3` : `Ziel ${s.goal - 2}/${GOALS.length - 3}${g.reward ? ` · +${fmt(g.reward)} DH` : ''}`) : 'Alle Ziele erreicht';
      $('goal-text').textContent = g ? g.title : 'Baue dein Imperium weiter aus';
    }
  }
  function showWhy(g) {
    whyEl.innerHTML = `<b>${esc(g.title)}</b>${esc(g.why)}`;
    whyEl.classList.remove('hidden');
    clearTimeout(showWhy.t); showWhy.t = setTimeout(() => whyEl.classList.add('hidden'), 6500);
  }
  function pulse(el) { if (!el) return; el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); setTimeout(() => el.classList.remove('pulse'), 5200); }
  goalEl.addEventListener('click', () => {
    const g = currentGoal(api.s); if (!g) return;
    showWhy(g);
    const navBtn = (t) => document.querySelector(`#nav button[data-tab="${t}"]`);
    if (g.hint === 'feld') { closeSheet(); api.fly('plantage'); api.hintField(); }
    else if (g.hint === 'speed') { closeSheet(); pulse(document.querySelector('.tb-speed')); }
    else if (g.hint === 'ausbau' || g.hint === 'sorten') { sub.plantage = g.hint; openTab('plantage'); setTimeout(() => pulse(body.querySelector('.btn:not(:disabled)')), 50); }
    else { openTab(g.hint); pulse(navBtn(g.hint)); }
  });

  // ---------- Firma und Figur ----------
  const SUGG = ['Rif Gold Holding', 'Taziri Agrar', 'Atlas Green', 'Ketama Trading', 'Marsa Ventures', 'Familie Benali & Söhne'];
  function showCreator(first, onDone) {
    const s = api.s;
    let name = s.company || '', look = { ...DEFAULT_LOOK, ...(s.player ?? {}) }, step = 1;
    api.pauseFor('creator', true);
    const draw = () => {
      if (step === 1) {
        modalHTML(`<div class="steps"><i class="on"></i><i></i></div><h3 class="ev-title">Wie heißt deine Firma?</h3>
          <p class="muted small" style="margin:0 0 10px">Der Name steht auf dem Schild an deinem Hoftor und in deinen Büchern.</p>
          <input class="field-in" id="c-name" maxlength="28" placeholder="Firmenname" value="${esc(name)}" autocomplete="off">
          <div class="sugg">${SUGG.map((x) => `<button data-s="${esc(x)}">${esc(x)}</button>`).join('')}</div>
          <button class="btn wide" id="c-next">Weiter</button>`);
        const inp = $('c-name');
        inp.addEventListener('input', () => { name = inp.value; });
        $('modal-card').querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => { name = b.dataset.s; inp.value = name; }));
        $('c-next').onclick = () => { name = (inp.value || '').trim(); if (name.length < 2) { inp.focus(); toast('Gib deiner Firma einen Namen (mindestens 2 Zeichen).', 'bad'); return; } step = 2; draw(); };
        if (!first || name) setTimeout(() => inp.focus(), 50);
        return;
      }
      const row = (key, opts, label) => `<div class="opt"><span>${label}</span><div class="choices-row">${opts.map((o, i) => `<button class="${look[key] === i ? 'on' : ''}" data-k="${key}" data-i="${i}">${o}</button>`).join('')}</div></div>`;
      const sw = (key, list, label) => `<div class="opt"><span>${label}</span><div class="choices-row">${list.map((c, i) => `<button class="sw8 ${look[key] === i ? 'on' : ''}" style="background:#${c.toString(16).padStart(6, '0')}" data-k="${key}" data-i="${i}" aria-label="${label} ${i + 1}"></button>`).join('')}</div></div>`;
      const opts = () => `${sw('skin', LOOK.skins, 'Hautton')}${row('outfit', LOOK.outfits, 'Kleidung')}${sw('color', LOOK.colors, 'Farbe')}
          ${look.outfit === 0 || look.outfit === 2 ? sw('pants', LOOK.colors, 'Hose') : ''}${row('hat', LOOK.hats, 'Kopf')}${row('beard', LOOK.beards, 'Bart')}`;
      modalHTML(`<div class="steps"><i class="on"></i><i class="on"></i></div><h3 class="ev-title">Deine Figur</h3>
        <div class="creator"><div class="pv"><canvas id="c-cv" style="width:110px;height:150px"></canvas></div>
          <div><div class="opt"><span>Name</span><input class="field-in" id="c-pn" maxlength="18" value="${esc(look.name)}" style="height:36px;font-size:14px"></div>
          <div id="c-opts">${opts()}</div></div></div>
        <div class="row" style="margin-top:6px"><button class="btn ghost" id="c-back">Zurück</button><button class="btn grow" id="c-ok">${first ? 'Los geht’s' : 'Speichern'}</button></div>`);
      const pv = api.preview($('c-cv'));
      pv?.set(look);
      const close = () => pv?.dispose();
      const bindOpts = () => $('c-opts').querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => { look[b.dataset.k] = +b.dataset.i; $('c-opts').innerHTML = opts(); bindOpts(); pv?.set(look); }));
      bindOpts();
      $('c-pn').addEventListener('input', (e) => { look.name = e.target.value; });
      $('c-back').onclick = () => { look.name = $('c-pn').value; close(); step = 1; draw(); };
      $('c-ok').onclick = () => {
        look.name = ($('c-pn').value || '').trim() || DEFAULT_LOOK.name;
        close(); s.company = name; s.player = look; hideModal(); api.pauseFor('creator', false); api.changed(); onDone?.();
      };
    };
    draw();
  }

  return { get mixing() { return tab === 'labor' && labMode === 'mix' && !detail && !sheet.classList.contains('closed'); }, labRoom, updateGoal, showCreator, updateTop, refresh, render, toast, openTab, openDetail, closeSheet, showMenu, showIntro, showBankrupt, get tab() { return tab; }, get detail() { return detail; } };
}
