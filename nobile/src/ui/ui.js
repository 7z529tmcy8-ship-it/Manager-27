// Terra Nobile – Oberfläche: Leiste oben, Navigation unten, Blätter (Weingut, Keller, Trüffel, Verkauf, Rebschule),
// Hinweise ohne Popups und die Enthüllung neuer Rebsorten.
import * as S from '../sim/sim.js';
import * as RS from '../sim/rebschule.js';
import { WORLDS, GRAPES, TRUFFLES, UPGRADES, UPG_GROUPS, ZUTATEN, MONTHS, STAGE_NAME, TYPE_NAME, RAR, RAR_COL, SEASON, upgCost, eur, fmt } from '../sim/data.js';
import { ic, fillIcons, bunchSvg } from './icons.js';
import { buildSound, coinSound } from '../../../src/ui/sound.js';

const $ = (id) => document.getElementById(id);
const hex = (c) => '#' + (c ?? 0).toString(16).padStart(6, '0');
const pct = (v) => `${Math.round(v * 100)} %`;
const SEASON_IC = { Winter: 'winter', Frühling: 'fruehling', Sommer: 'sommer', Herbst: 'herbst' };
const TYPE_COL = { weiss: '#d8c860', rot: '#6a1a2e', rose: '#e08a9a' };

export function createUI(api) {
  fillIcons();
  const sheet = $('sheet'), body = $('sheet-body'), head = $('sheet-h');
  let view = null, viewArg = null, lastRender = 0, modal = false, confirmNew = false;
  const sel = { a: null, b: null, z: [], t: null, tz: [], mode: 'rebe' };
  const kellerTab = { v: 'alle' };

  // ---------- Hinweise (kurz, nicht blockierend) ----------
  function toast(text, kind = '', icon = '') {
    const el = document.createElement('div'); el.className = `toast ${kind}`; el.innerHTML = (icon ? ic(icon) : '') + `<span>${text}</span>`;
    if (icon) el.firstChild.style.cssText = 'width:20px;height:20px';
    const box = $('toasts'); box.appendChild(el); while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 3600);
  }

  // ---------- Blatt öffnen / schließen ----------
  function open(fn, arg, title) {
    view = fn; viewArg = arg; head.textContent = title ?? ''; sheet.classList.remove('closed'); render(true);
    document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.tab === fn.tab));
  }
  function closeSheet() { sheet.classList.add('closed'); view = null; document.querySelectorAll('#nav button').forEach((b) => b.classList.remove('on')); }
  $('sheet-x').addEventListener('click', closeSheet);
  function render(force = false) {
    if (!view) return; const now = performance.now(); if (!force && now - lastRender < 900) return; lastRender = now;
    const st = body.scrollTop; const r = view(api.s, viewArg); if (r.title) head.textContent = r.title; body.innerHTML = r.html; body.scrollTop = st;
  }
  const TABS = { gut: viewGut, keller: viewKeller, trueffel: viewTrueffel, verkauf: viewVerkauf, rebschule: viewRebschule };
  for (const [k, f] of Object.entries(TABS)) f.tab = k;
  document.querySelectorAll('#nav button').forEach((b) => b.addEventListener('click', () => { const f = TABS[b.dataset.tab]; if (view === f) closeSheet(); else open(f); }));
  $('t-menu').addEventListener('click', () => open(viewMenu));
  $('t-cash').addEventListener('click', () => open(viewGeld));
  $('t-date').addEventListener('click', () => open(viewKalender));
  $('c-news').addEventListener('click', () => { api.s.readLog = api.s.lid; open(viewChronik); });
  $('c-cellar').addEventListener('click', () => open(viewKeller));
  $('c-truffle').addEventListener('click', () => open(viewTrueffel));
  $('c-ruf').addEventListener('click', () => open(viewGeld));
  $('lese').addEventListener('click', () => { const id = Object.keys(api.s.harvest)[0]; if (id) { open(viewPlot, id); const c = api.plotCenter(id); if (c) api.flyTo(c.x, c.z, 80); } });

  // ---------- Bausteine ----------
  function upCard(s, id, compact = false) {
    const u = UPGRADES[id], l = s.upg[id], cap = S.cap(s), max = l >= 10, capped = l >= cap && !max, cost = upgCost(id, l), can = !max && !capped && s.cash >= cost;
    const pips = [...Array(10)].map((_, i) => `<i class="${i < l ? 'on' : i >= cap ? 'lock' : ''}"></i>`).join('');
    const btn = max ? '<span class="tag">Fertig</span>' : capped ? `<span class="tag">ab Welt ${WORLDS.findIndex((w) => w.cap > l) + 1}</span>` : `<button class="btn ${can ? '' : 'off'}" data-act="up:${id}">${eur(cost)}</button>`;
    return `<div class="card"><div class="row"><div class="bigic">${ic(id)}</div><div class="grow"><div class="t">${u.name}</div>
      <div class="sub">${l ? `<b>${u.steps[l - 1]}</b>` : 'Noch nicht gebaut'}${!max && !capped ? ` · als Nächstes: ${u.steps[l]}` : ''}</div>${compact ? '' : `<div class="sub">${u.info}</div>`}</div>${btn}</div><div class="pips">${pips}</div></div>`;
  }
  const kpi = (label, val) => `<div class="kpi"><small>${label}</small><b>${val}</b></div>`;
  const grapeDot = (g) => `<span class="dot" style="background:${hex(g.berry)}${g.glow ? `;box-shadow:0 0 8px ${hex(g.berry)}` : ''}"></span>`;
  function grapeLine(s, g) { return `${TYPE_NAME[g.type]} · Ertrag ${fmt(g.yield)} kg · ${eur(g.price * 1.8)}/Fl. · Reife ${g.peak} J.${g.late ? ' · späte Lese' : ''}`; }
  const monthsBar = (s, ms) => `<div class="months">${MONTHS.map((_, i) => `<i class="${ms.includes(i) ? 'on' : ''} ${i === S.month(s) ? 'now' : ''}"></i>`).join('')}</div>`;

  // ---------- Weingut ----------
  function viewGut(s) {
    const W = WORLDS[s.world], plots = S.plotsOf(s), own = plots.filter((p) => s.plots[p.id]);
    let h = `<div class="kpis">${kpi('Lagen und Haine', `${own.length} / ${plots.length}`)}${kpi('Ruf', `${Math.round(s.ruf)} / 100`)}${kpi('Jahrgang ' + S.year(s), S.weatherOf(s).name)}${kpi('Gutshaus', UPGRADES.haus.steps[s.upg.haus - 1] ?? 'Schuppen')}</div>`;
    h += `<h3>Lagen <small>Antippen für Details</small></h3>`;
    for (const p of plots) {
      const o = s.plots[p.id];
      if (!o) { h += `<div class="card"><div class="row"><div class="bigic">${ic(p.kind === 'v' ? 'rebe' : 'trueffel')}</div><div class="grow"><div class="t">${p.kind === 'v' ? 'Weinlage' : 'Trüffelhain'} ${p.id.toUpperCase()}</div><div class="sub">Zu verkaufen · Terroir ${pct(p.terroir)}</div></div><button class="btn ${s.cash >= p.cost ? '' : 'off'}" data-act="plot:${p.id}">${eur(p.cost)}</button></div></div>`; continue; }
      if (p.kind === 'v') {
        const g = S.grapeOf(s, o.grape), st = S.stageOf(s, p.id), hv = s.harvest[p.id];
        h += `<div class="card" data-act="plot:${p.id}"><div class="row">${grapeDot(g)}<div class="grow"><div class="t">${g.name} <span class="tag">${p.id.toUpperCase()}</span></div><div class="sub">${hv != null ? `Weinlese läuft: ${pct(hv)}` : o.age < 12 ? 'Junge Reben (40 %)' + ' · ' + STAGE_NAME[st] : STAGE_NAME[st]} · ca. ${fmt(S.plotYield(s, p.id))} kg</div></div><span class="sub">${g.late ? 'Lese Okt.' : 'Lese Sept.'}</span></div>${hv != null ? `<div class="bar wine" style="margin-top:8px"><i style="width:${hv * 100}%"></i></div>` : ''}</div>`;
      } else {
        const t = S.truffleOf(s, o.tr), mat = o.age < 6 ? 0 : Math.min(1, 0.35 + (o.age - 6) / 18);
        h += `<div class="card" data-act="plot:${p.id}"><div class="row"><div class="bigic">${ic('trueffel')}</div><div class="grow"><div class="t">${t.name} <span class="tag">${p.id.toUpperCase()}</span></div><div class="sub">${mat ? `Trägt ${pct(mat)}` : `Eichen wachsen noch (${6 - o.age} Tage)`}${S.dogs(s) ? '' : ' · braucht Trüffelhunde'}</div>${monthsBar(s, t.months)}</div></div></div>`;
      }
    }
    for (const g of UPG_GROUPS) { h += `<h3>${g}</h3>`; for (const id of Object.keys(UPGRADES).filter((k) => UPGRADES[k].grp === g)) h += upCard(s, id); }
    h += worldCard(s);
    return { html: h, title: `Weingut ${W.town}` };
  }
  function worldCard(s) {
    const n = s.world + 1; if (n >= WORLDS.length) return `<h3>Welten</h3><div class="note">Du bist in der letzten Welt dieses Updates. Weitere Welten folgen.</div>`;
    const W = WORLDS[n], can = S.canMove(s);
    return `<h3>Nächste Welt</h3><div class="card"><div class="t">${W.name} <span class="tag">${W.land}</span></div><div class="sub">${W.blurb}</div><div class="sub">Ausbau bis Stufe ${W.cap}. Eigene Rebsorten und Trüffel nimmst du mit, der Keller wird zum halben Wert verkauft.</div>
      <div class="row" style="margin-top:10px"><div class="grow sub">Preis: <b>${eur(W.price)}</b></div><button class="btn ${can ? 'gold' : 'off'}" data-act="move">Umziehen</button></div></div>`;
  }
  function viewPlot(s, id) {
    const p = S.plotDef(s, id), o = s.plots[id];
    if (p.kind === 'v') {
      let h = '';
      if (!o) {
        sel.plant ??= s.grapes[0];
        h += `<div class="card"><div class="t">Weinlage ${id.toUpperCase()} kaufen</div><div class="sub">Terroir ${pct(p.terroir)}: je besser, desto mehr Punkte und Ertrag. Wähle, was du pflanzt.</div></div>`;
        h += `<h3>Rebsorte</h3><div class="chipsel">${s.grapes.map((g) => `<button class="${sel.plant === g ? 'on' : ''}" data-act="selPlant:${g}">${grapeDot(S.grapeOf(s, g))}${S.grapeOf(s, g).name}</button>`).join('')}</div>`;
        h += `<div class="row" style="margin-top:14px"><div class="grow sub">Junge Reben tragen im ersten Jahr nur 40 %.</div><button class="btn ${s.cash >= p.cost ? '' : 'off'}" data-act="buyPlot:${id}">${eur(p.cost)} kaufen</button></div>`;
        return { html: h, title: `Lage ${id.toUpperCase()}` };
      }
      const g = S.grapeOf(s, o.grape), st = S.stageOf(s, id), hv = s.harvest[id];
      h += `<div class="card"><div class="row">${grapeDot(g)}<div class="grow"><div class="t">${g.name}</div><div class="sub">${grapeLine(s, g)}</div><div class="sub">Aromen: ${g.aroma.join(', ')}</div></div></div></div>`;
      h += `<div class="kpis">${kpi('Jetzt', hv != null ? `Lese ${pct(hv)}` : STAGE_NAME[st])}${kpi('Erwarteter Ertrag', `${fmt(S.plotYield(s, id))} kg`)}${kpi('Terroir', pct(p.terroir))}${kpi('Stöcke', o.age < 12 ? 'jung (40 %)' : 'ertragreich')}</div>`;
      h += `<div class="note">Die Lese startet von selbst, sobald die Trauben reif sind (${g.late ? 'Oktober' : 'September'}). Deine Helfer und Maschinen arbeiten automatisch.</div>`;
      sel.plant ??= s.grapes[0];
      h += `<h3>Neu bepflanzen <small>${eur(S.replantCost(s, 'v'))}</small></h3><div class="chipsel">${s.grapes.filter((x) => x !== o.grape).map((x) => `<button class="${sel.plant === x ? 'on' : ''}" data-act="selPlant:${x}">${grapeDot(S.grapeOf(s, x))}${S.grapeOf(s, x).name}</button>`).join('')}</div>`;
      h += `<div class="row" style="margin-top:12px"><div class="grow sub">Neue Stöcke brauchen ein Jahr bis zum vollen Ertrag.</div><button class="btn ghost" data-act="replant:${id}">Pflanzen</button></div>`;
      return { html: h, title: `Lage ${id.toUpperCase()}` };
    }
    // Trüffelhain
    sel.tplant ??= s.truffles[0];
    const chooser = (cur) => `<div class="chipsel">${s.truffles.filter((t) => t !== cur && !S.truffleOf(s, t).wild).map((t) => `<button class="${sel.tplant === t ? 'on' : ''}" data-act="selT:${t}">${S.truffleOf(s, t).name} <small>${eur(S.truffleOf(s, t).price)}/kg</small></button>`).join('')}</div>`;
    if (!o) return { html: `<div class="card"><div class="t">Trüffelhain ${id.toUpperCase()}</div><div class="sub">Junge Eichen, deren Wurzeln mit Trüffelsporen geimpft sind. Nach 6 Tagen finden die Hunde die ersten Knollen. Terroir ${pct(p.terroir)}.</div></div><h3>Trüffelsorte</h3>${chooser(null)}<div class="row" style="margin-top:14px"><div class="grow sub">${S.dogs(s) ? '' : 'Du brauchst noch einen Hundezwinger.'}</div><button class="btn ${s.cash >= p.cost ? '' : 'off'}" data-act="buyPlot:${id}">${eur(p.cost)} kaufen</button></div>`, title: `Hain ${id.toUpperCase()}` };
    const t = S.truffleOf(s, o.tr), mat = o.age < 6 ? 0 : Math.min(1, 0.35 + (o.age - 6) / 18);
    let h = `<div class="card"><div class="t">${t.name}</div><div class="sub">${eur(t.price)} pro kg frisch · Fundzeit:</div>${monthsBar(s, t.months)}</div>`;
    h += `<div class="kpis">${kpi('Eichen', mat ? `tragen ${pct(mat)}` : `noch ${6 - o.age} Tage`)}${kpi('Hunde', S.dogs(s) || 'keine')}${kpi('Pro Fundtag', `ca. ${fmt(t.yield * mat * (0.55 + S.dogs(s) * 0.22) / 1000 * 10) / 10} kg`)}${kpi('Terroir', pct(p.terroir))}</div>`;
    h += `<div class="note">Die Hunde suchen jeden Tag von selbst. Frische Trüffel gehen auf den ${WORLDS[s.world].market}; was nicht mehr frisch genug ist, geht an die Manufaktur oder an den Händler.</div>`;
    h += `<h3>Andere Sorte impfen <small>${eur(S.replantCost(s, 't'))}</small></h3>${chooser(o.tr)}<div class="row" style="margin-top:12px"><div class="grow"></div><button class="btn ghost" data-act="replant:${id}">Impfen</button></div>`;
    return { html: h, title: `Hain ${id.toUpperCase()}` };
  }
  function viewBau(s, id) { const steps = UPGRADES[id].steps.map((n, i) => `<div class="log"><small>Stufe ${i + 1}</small><span style="${i < s.upg[id] ? 'color:var(--olive);font-weight:700' : i >= S.cap(s) ? 'opacity:.45' : ''}">${n}</span></div>`).join(''); return { html: upCard(s, id) + `<h3>Alle Stufen</h3>` + steps, title: UPGRADES[id].name }; }

  // ---------- Keller ----------
  function viewKeller(s) {
    const cap = S.cellarCap(s), n = S.bottlesIn(s);
    let h = `<div class="kpis">${kpi('Flaschen im Keller', `${fmt(n)} / ${fmt(cap)}`)}${kpi('Wert heute', eur(S.cellarValue(s)))}</div><div class="bar ${n / cap > 0.9 ? 'wine' : ''}" style="margin:-2px 2px 12px"><i style="width:${Math.min(100, n / cap * 100)}%"></i></div>`;
    h += `<h3>Neue Jahrgänge</h3><div class="seg">${[['keine', 'Alles verkaufen'], ['gute', 'Gute lagern'], ['alle', 'Alles lagern']].map(([k, t]) => `<button class="${s.ageRule === k ? 'on' : ''}" data-act="rule:${k}">${t}</button>`).join('')}</div>`;
    h += `<div class="note">Wein wird mit dem Alter wertvoller, bis zu seinem Höhepunkt. Gelagerte Jahrgänge kommen dort von selbst in den Verkauf. Sofort verkaufen bringt schnelles Geld.</div>`;
    h += `<div class="tabs">${[['alle', 'Alle'], ['rot', 'Rot'], ['weiss', 'Weiß'], ['rose', 'Rosé']].map(([k, t]) => `<button class="${kellerTab.v === k ? 'on' : ''}" data-act="ktab:${k}">${t}</button>`).join('')}</div>`;
    const list = s.cellar.filter((c) => kellerTab.v === 'alle' || S.grapeOf(s, c.g).type === kellerTab.v).sort((a, b) => b.year - a.year || b.pts - a.pts);
    if (!list.length) h += `<div class="note">Noch kein Wein im Keller. Die erste Lese ist im ${S.grapeOf(s, Object.values(s.plots).find((p) => p.grape)?.grape ?? 'vermentino').late ? 'Oktober' : 'September'}.</div>`;
    for (const c of list) {
      const g = S.grapeOf(s, c.g), yrs = c.age / 12, price = S.bottlePrice(s, c), toPeak = g.peak - yrs;
      h += `<div class="card"><div class="row"><span class="dot" style="background:${TYPE_COL[g.type]}"></span><div class="grow"><div class="t">${g.name} ${c.year} <span class="tag" style="background:${c.pts >= 92 ? 'var(--gold)' : 'var(--paper2)'};color:${c.pts >= 92 ? '#2a1418' : ''}">${c.pts} Pkt.</span></div>
        <div class="sub num">${fmt(c.bottles)} Flaschen · ${eur(price)} je Flasche · zusammen ${eur(price * c.bottles)}</div>
        <div class="sub">${c.state === 'gaert' ? `Gärt noch ${c.gaert} Tag${c.gaert > 1 ? 'e' : ''}` : toPeak > 0.05 ? `Höhepunkt in ${fmt(toPeak * 10) / 10} Jahren` : 'Auf dem Höhepunkt'}</div></div>
        <div style="text-align:center"><button class="toggle ${c.sell ? 'on' : ''}" data-act="sell:${c.id}"></button><div class="sub" style="font-size:10.5px">${c.sell ? 'Verkauf' : 'Lager'}</div></div></div>
        <div class="bar gold" style="margin-top:8px"><i style="width:${Math.min(100, yrs / g.peak * 100)}%"></i></div>
        ${c.state === 'reif' ? `<div class="row" style="margin-top:8px"><div class="grow"></div><button class="btn small ghost" data-act="sellNow:${c.id}">Jetzt alles verkaufen (${eur(price * c.bottles * 0.8)})</button></div>` : ''}</div>`;
    }
    h += `<h3>Keller ausbauen</h3>${upCard(s, 'keller', true)}${upCard(s, 'kelter', true)}${upCard(s, 'fass', true)}`;
    return { html: h, title: 'Weinkeller' };
  }

  // ---------- Trüffel ----------
  function viewTrueffel(s) {
    const kg = s.fresh.reduce((a, f) => a + f.g, 0) / 1000, nextM = (3 - ((s.day - 2) % 3 + 3) % 3) % 3;
    let h = `<div class="kpis">${kpi('Frische Trüffel', `${fmt(kg * 10) / 10} kg`)}${kpi('Wert frisch', eur(S.freshValue(s)))}${kpi('Trüffelhunde', S.dogs(s) || 'keine')}${kpi('Nächster Markt', nextM === 0 ? (s.hour < 10 ? 'heute 10 Uhr' : 'in 3 Tagen') : `in ${nextM} Tag${nextM > 1 ? 'en' : ''}`)}</div>`;
    if (s.fresh.length) { h += `<h3>Frisch im Lager <small>verlieren ${pct(S.decayRate(s))} pro Tag</small></h3>`; for (const f of s.fresh) { const t = S.truffleOf(s, f.t); h += `<div class="card"><div class="row"><div class="grow"><div class="t">${t.name}</div><div class="sub num">${fmt(f.g)} g · ${eur(f.g / 1000 * t.price * f.f)}</div></div><span class="sub">${pct(f.f)} frisch</span></div><div class="bar ${f.f < 0.6 ? 'wine' : ''}" style="margin-top:6px"><i style="width:${f.f * 100}%"></i></div></div>`; } }
    if (s.feinkost > 1) h += `<div class="card"><div class="row"><div class="bigic">${ic('manu')}</div><div class="grow"><div class="t">Feinkost aus der Manufaktur</div><div class="sub">Öl, Salz, Butter: ${eur(s.feinkost)} auf Lager, wird nach und nach verkauft.</div></div></div></div>`;
    h += `<h3>Deine Haine</h3>`;
    const groves = S.plotsOf(s).filter((p) => p.kind === 't');
    for (const p of groves) { const o = s.plots[p.id]; if (!o) { h += `<div class="card"><div class="row"><div class="grow"><div class="t">Trüffelhain ${p.id.toUpperCase()}</div><div class="sub">Zu verkaufen · Terroir ${pct(p.terroir)}</div></div><button class="btn ${s.cash >= p.cost ? '' : 'off'}" data-act="plot:${p.id}">${eur(p.cost)}</button></div></div>`; continue; } const t = S.truffleOf(s, o.tr); h += `<div class="card" data-act="plot:${p.id}"><div class="row"><div class="grow"><div class="t">${t.name} <span class="tag">${p.id.toUpperCase()}</span></div><div class="sub">${o.age < 6 ? `Eichen wachsen noch ${6 - o.age} Tage` : t.months.includes(S.month(s)) ? 'Fundzeit: die Hunde suchen' : 'Gerade keine Fundzeit'}</div>${monthsBar(s, t.months)}</div></div></div>`; }
    if (WORLDS[s.world].wild) h += `<div class="note">Im Eichenwald oben am Berg wächst der seltene Weiße Trüffel wild (Oktober bis Dezember). Man kann ihn nicht anbauen. Ab Hundezwinger Stufe 4 finden deine Hunde ihn manchmal.</div>`;
    h += `<h3>Trüffelsorten</h3>`;
    for (const id of WORLDS[s.world].truffles) { const t = TRUFFLES[id], has = s.truffles.includes(id); h += `<div class="card"><div class="row"><span class="dot" style="background:${hex(t.skin)}"></span><div class="grow"><div class="t">${t.name}</div><div class="sub">${eur(t.price)}/kg · ${t.months.map((m) => MONTHS[m].slice(0, 3)).join(', ')}</div></div>${has ? '<span class="tag">Hast du</span>' : `<button class="btn small ${s.cash >= t.cost ? '' : 'off'}" data-act="unlockT:${id}">${eur(t.cost)}</button>`}</div></div>`; }
    for (const t of s.ownT) h += `<div class="card"><div class="row"><span class="dot" style="background:${hex(t.inner)}"></span><div class="grow"><div class="t">${t.name} <span class="rar" style="background:${RAR_COL[t.rar]}">${RAR[t.rar]}</span></div><div class="sub">${eur(t.price)}/kg · eigene Zucht</div></div></div></div>`;
    h += `<h3>Ausbau</h3>${upCard(s, 'hunde', true)}${upCard(s, 'kuehl', true)}${upCard(s, 'manu', true)}`;
    return { html: h, title: 'Trüffel' };
  }

  // ---------- Verkauf ----------
  function viewVerkauf(s) {
    const W = WORLDS[s.world];
    let h = `<div class="kpis">${kpi('Einnahmen gestern', eur(s.yesterday.in))}${kpi('Ruf (Preise)', `× ${(S.rufMul(s)).toFixed(2).replace('.', ',')}`)}</div>`;
    h += `<h3>Lieferverträge <small>${s.contracts.length} / ${S.contractSlots(s)} aktiv</small></h3>`;
    for (const k of s.contracts) { const tot = k.kind === 'w' ? k.bottles : k.kg * 1000, done = 1 - k.left / tot; h += `<div class="card"><div class="row"><div class="bigic">${ic(k.kind === 'w' ? 'vino' : 'trueffel')}</div><div class="grow"><div class="t">${k.who}</div><div class="sub">${k.kind === 'w' ? `${fmt(k.bottles)} Fl. ${TYPE_NAME[k.type]} ab ${k.pts} Pkt.` : `${k.kg} kg ${S.truffleOf(s, k.t).name}`} · noch ${Math.max(0, k.due - s.day)} Tage · ${pct(k.mul - 1)} Aufpreis</div></div></div><div class="bar gold" style="margin-top:8px"><i style="width:${done * 100}%"></i></div></div>`; }
    if (!s.contracts.length) h += `<div class="note">Restaurants, Hotels und Yachten an der Küste zahlen mehr. Nimm ein Angebot an, geliefert wird automatisch aus dem Keller.</div>`;
    for (const o of s.offers) h += `<div class="card"><div class="row"><div class="grow"><div class="t">${o.who}</div><div class="sub">${o.kind === 'w' ? `${fmt(o.bottles)} Flaschen ${TYPE_NAME[o.type]}, mindestens ${o.pts} Punkte` : `${o.kg} kg ${S.truffleOf(s, o.t).name}`} in ${o.days} Tagen · <b>+${pct(o.mul - 1)}</b></div></div><button class="btn small ${s.contracts.length < S.contractSlots(s) ? '' : 'off'}" data-act="offer:${o.id}">Annehmen</button></div></div>`;
    h += `<h3>Absatzwege</h3>`;
    const m = S.month(s), wm = W.id === 'lavandes' ? 1.3 : 1;
    h += `<div class="card"><div class="row"><div class="bigic">${ic('fuhr')}</div><div class="grow"><div class="t">Weinhändler</div><div class="sub">Kauft jeden Abend um 18 Uhr bis zu ${fmt((700 + s.upg.fuhr * 380) * (0.75 + s.ruf / 120) * wm)} Flaschen, zahlt 80 % des Werts. Mehr mit dem Fuhrpark.</div></div></div></div>`;
    h += `<div class="card"><div class="row"><div class="bigic">${ic('vino')}</div><div class="grow"><div class="t">Vinothek</div><div class="sub">${s.upg.vino ? `Gäste kaufen zum vollen Preis, im Sommer mehr (jetzt ${m >= 5 && m <= 8 ? 'Hochsaison' : 'ruhiger'}).` : 'Noch nicht gebaut. Gäste kaufen direkt am Gut zum vollen Preis.'}</div></div></div></div>`;
    h += `<div class="card"><div class="row"><div class="bigic">${ic('shop')}</div><div class="grow"><div class="t">Online-Weinhandlung${s.upg.shop ? ` „${s.shop.name}“` : ''}</div><div class="sub">${s.upg.shop ? `Gestern ${fmt(s.shopToday ?? 0)} Flaschen verschickt, 8 % über dem Wert.` : 'Noch nicht gebaut. Bestellungen aus dem Netz, jeden Tag.'}</div></div></div></div>`;
    h += `<div class="card"><div class="row"><div class="bigic">${ic('fuhr')}</div><div class="grow"><div class="t">Export per Schiff</div><div class="sub">${s.upg.fuhr >= 7 ? 'Alle 4 Tage legt ein Frachter ab und nimmt große Mengen mit.' : 'Ab Fuhrpark Stufe 7.'}</div></div></div></div>`;
    if (s.market) { h += `<h3>${W.market} <small>zuletzt im ${MONTHS[s.market.day % 12]}</small></h3><div class="card">`; for (const b of s.market.bids) h += `<div class="log"><span class="grow">${b.who} kauft ${fmt(b.kg * 10) / 10} kg ${b.t}</span><small class="num">${eur(b.v)}</small></div>`; h += `<div class="row" style="margin-top:8px"><div class="grow t">Zusammen</div><b class="num">${eur(s.market.total)}</b></div></div>`; }
    h += `<h3>Ausbau</h3>${upCard(s, 'vino', true)}${upCard(s, 'shop', true)}${upCard(s, 'fuhr', true)}`;
    if (s.upg.shop) h += `<h3>Dein Shop</h3><div class="card"><div class="sub">Name</div><div class="chipsel" style="margin-top:6px">${['Cantina Nobile', 'Vigna del Mare', 'Casa dei Limoni', 'Domaine Azur', 'Terre di Luce', 'Clos des Roches'].map((n) => `<button class="${s.shop.name === n ? 'on' : ''}" data-act="shopname:${n}">${n}</button>`).join('')}</div></div>`;
    return { html: h, title: 'Verkauf' };
  }

  // ---------- Rebschule ----------
  function viewRebschule(s) {
    if (!s.upg.rebschule) return { html: `<div class="card"><div class="t">Neue Rebsorten züchten</div><div class="sub">In der Rebschule veredelst du zwei Reben und gibst Zutaten dazu. Jede Eigenschaft erbt die neue Sorte von einem Elternteil. Manchmal klappt es nicht, manchmal gibt es eine Mutation, zum Beispiel leuchtende Mondtrauben oder goldene Beeren.</div></div>${upCard(s, 'rebschule')}${sortenbuch(s)}`, title: 'Rebschule' };
    let h = `<div class="seg" style="margin-bottom:10px"><button class="${sel.mode === 'rebe' ? 'on' : ''}" data-act="mode:rebe">Reben kreuzen</button><button class="${sel.mode === 'truf' ? 'on' : ''}" data-act="mode:truf">Trüffel-Sporen</button></div>`;
    if (sel.mode === 'rebe') {
      const gs = s.grapes;
      if (!gs.includes(sel.a)) sel.a = null; if (!gs.includes(sel.b)) sel.b = null;
      h += `<h3>1. Erste Rebe</h3><div class="chipsel">${gs.map((g) => `<button class="${sel.a === g ? 'on' : ''}" data-act="pa:${g}">${grapeDot(S.grapeOf(s, g))}${S.grapeOf(s, g).name}</button>`).join('')}</div>`;
      h += `<h3>2. Zweite Rebe</h3><div class="chipsel">${gs.map((g) => `<button class="${sel.b === g ? 'on' : ''} ${g === sel.a ? 'lock' : ''}" data-act="pb:${g}">${grapeDot(S.grapeOf(s, g))}${S.grapeOf(s, g).name}</button>`).join('')}</div>`;
      h += zutatenSel(s, sel.z);
      const cost = RS.crossCost(s, sel.z), ok = sel.a && sel.b && sel.a !== sel.b && s.cash >= cost && s.own.length < RS.MAX_OWN;
      h += `<div class="card" style="margin-top:12px"><div class="row"><div class="grow"><div class="sub">Mutation ${pct(RS.mutChance(s, sel.z))} · misslingt ${pct(RS.failChance(s))}</div><div class="t num">${eur(cost)}</div></div><button class="btn ${ok ? 'gold' : 'off'}" data-act="cross">Veredeln</button></div></div>`;
    } else {
      if (s.upg.rebschule < 2) h += `<div class="note">Trüffel-Sporen brauchen das Glashaus (Rebschule Stufe 2).</div>`;
      const ts = s.truffles.filter((t) => !S.truffleOf(s, t).wild); if (!ts.includes(sel.t)) sel.t = ts[0];
      h += `<h3>1. Trüffel</h3><div class="chipsel">${ts.map((t) => `<button class="${sel.t === t ? 'on' : ''}" data-act="pt:${t}">${S.truffleOf(s, t).name}</button>`).join('')}</div>`;
      h += zutatenSel(s, sel.tz, 'tz');
      h += `<div class="note">Mondstaub ergibt Mondtrüffel, Kirschkerne Rubintrüffel, Rosenblätter Rosentrüffel, Vulkanasche Lavatrüffel, Bergkristall Kristalltrüffel und Goldstaub den Goldtrüffel.</div>`;
      const cost = RS.crossBase(s) * 2 + sel.tz.reduce((a, z) => a + ZUTATEN[z].cost, 0), ok = s.upg.rebschule >= 2 && s.cash >= cost;
      h += `<div class="card"><div class="row"><div class="grow t num">${eur(cost)}</div><button class="btn ${ok ? 'gold' : 'off'}" data-act="crossT">Sporen züchten</button></div></div>`;
    }
    h += sortenbuch(s);
    h += `<h3>Ausbau</h3>${upCard(s, 'rebschule', true)}`;
    return { html: h, title: 'Rebschule' };
  }
  function zutatenSel(s, list, key = 'z') {
    const max = RS.maxZutaten(s);
    return `<h3>3. Zutaten <small>${list.length} / ${max}</small></h3><div class="chipsel">${Object.entries(ZUTATEN).map(([k, z]) => `<button class="${list.includes(k) ? 'on' : ''}" data-act="${key}:${k}"><span class="dot" style="background:${z.col}"></span>${z.name} <small>${eur(z.cost)}</small></button>`).join('')}</div>`;
  }
  function sortenbuch(s) {
    let h = `<h3>Sortenbuch <small>${s.own.length} / ${RS.MAX_OWN} eigene</small></h3>`;
    for (const id of WORLDS[s.world].grapes) { const g = GRAPES[id], has = s.grapes.includes(id); h += `<div class="card"><div class="row">${grapeDot(g)}<div class="grow"><div class="t">${g.name} <span class="rar" style="background:${RAR_COL[g.rar]}">${RAR[g.rar]}</span></div><div class="sub">${grapeLine(s, g)}</div></div>${has ? '' : `<button class="btn small ${s.cash >= g.cost ? '' : 'off'}" data-act="unlock:${id}">${eur(g.cost)}</button>`}</div></div>`; }
    for (const g of s.own) h += `<div class="card"><div class="row">${grapeDot(g)}<div class="grow"><div class="t">${g.name} <span class="rar" style="background:${RAR_COL[g.rar]}">${RAR[g.rar]}</span></div><div class="sub">${grapeLine(s, g)}</div><div class="sub">Aus ${g.parents.join(' × ')} · ${g.aroma.join(', ')}</div></div><button class="btn small ghost" data-act="del:${g.id}">Löschen</button></div></div>`;
    return h;
  }

  // ---------- Kleine Blätter ----------
  function viewGeld(s) {
    return { html: `<div class="kpis">${kpi('Geld', eur(s.cash))}${kpi('Gewinn gestern', eur(s.yesterday.in - s.yesterday.out))}${kpi('Einnahmen gestern', eur(s.yesterday.in))}${kpi('Ausgaben gestern', eur(s.yesterday.out))}${kpi('Kosten pro Tag', eur(S.upkeep(s)))}${kpi('Wert im Keller', eur(S.cellarValue(s)))}${kpi('Ruf', `${Math.round(s.ruf)} / 100`)}${kpi('Einnahmen gesamt', eur(s.life.revenue))}</div>
      <div class="note">Kosten pro Tag: Pflege der Lagen und Unterhalt der Gebäude. Ein guter Ruf hebt alle Preise: er wächst mit dem Gutshaus, der Vinothek, guten Punkten und erfüllten Lieferverträgen.</div>
      <div class="kpis">${kpi('Flaschen verkauft', fmt(s.stats.bottles))}${kpi('Trüffel gefunden', `${fmt(s.stats.truffleKg)} kg`)}${kpi('Bester Jahrgang', s.stats.best ? `${s.stats.best} Punkte` : '–')}${kpi('Kreuzungen', fmt(s.stats.crosses))}</div>`, title: 'Finanzen' };
  }
  function viewKalender(s) {
    const m = S.month(s); let h = `<div class="kpis">${kpi('Jahrgang ' + S.year(s), S.weatherOf(s).name)}${kpi('Jahreszeit', SEASON(m))}</div><div class="note">Ein Spieljahr hat 12 Tage, jeder Tag ist ein Monat.</div><div class="card">`;
    for (let i = 0; i < 12; i++) { const st = [0, 0, 1, 2, 3, 4, 5, 6, 7, 7, 9, 9][i]; h += `<div class="log" style="${i === m ? 'font-weight:700;color:var(--wine)' : ''}"><span class="grow">${MONTHS[i]}</span><small>${i === 8 ? 'Weinlese (früh)' : i === 9 ? 'Weinlese (spät)' : STAGE_NAME[st]}</small></div>`; }
    return { html: h + '</div>', title: 'Kalender' };
  }
  function viewChronik(s) { return { html: s.log.map((l) => `<div class="log"><small>${MONTHS[l.day % 12].slice(0, 3)} ${2027 + Math.floor(l.day / 12)}</small><span>${l.text}</span></div>`).join('') || '<div class="note">Noch nichts passiert.</div>', title: 'Chronik' }; }
  function viewMenu(s) {
    const o = api.opts, tg = (k, t) => `<div class="card"><div class="row"><div class="grow t">${t}</div><button class="toggle ${o[k] ? 'on' : ''}" data-act="opt:${k}"></button></div></div>`;
    return { html: `<div class="card"><div class="row"><div class="grow"><div class="t">Spiel wechseln</div><div class="sub">Zurück zu Rif Empire. Dein Weingut bleibt gespeichert.</div></div><button class="btn" data-act="switch">Wechseln</button></div></div>${tg('sound', 'Ton')}${tg('shadows', 'Schatten')}${tg('hires', 'Hohe Auflösung')}${tg('night', 'Tag und Nacht')}
      <h3>Spiel</h3>
      <div class="card"><div class="row"><div class="grow"><div class="t">Neues Weingut</div><div class="sub">Löscht diesen Spielstand.</div></div><button class="btn ${confirmNew ? '' : 'ghost'}" data-act="new">${confirmNew ? 'Wirklich löschen' : 'Neu anfangen'}</button></div></div>
      <div class="card"><div class="row"><div class="grow t">Zum Gut fliegen</div><button class="btn ghost" data-act="home">Los</button></div></div>
      <div class="note">${WORLDS[s.world].name}, ${WORLDS[s.world].land}. Alle Orte, Personen, Restaurants und Firmen in diesem Spiel sind erfunden. Ein Spiel von Up!Studios.</div>`, title: 'Menü' };
  }

  // ---------- Enthüllung neuer Sorten ----------
  function reveal(res, isTruffle = false) {
    modal = true; const card = $('modal-card'), m = $('modal'); m.classList.remove('hidden');
    const g = res.grape, t = res.truffle;
    let inner;
    if (res.fail) inner = `<div class="fail">Die Veredelung ist nicht angewachsen.</div>`;
    else if (isTruffle) inner = `<div class="bunch" style="display:grid;place-items:center"><svg viewBox="0 0 100 100" style="width:110px;height:110px${t.glow ? ';filter:drop-shadow(0 0 12px #8a9ae8)' : ''}"><path d="M14 58c-3-22 14-40 36-40s40 16 36 38-20 30-36 30S17 78 14 58z" fill="${hex(t.skin)}"/><path d="M50 30c14 0 26 10 24 24s-12 20-24 20-22-8-24-20 10-24 24-24z" fill="${hex(t.inner)}" opacity=".9"/><path d="M34 46c8 4 22 2 32 10M38 60c10-2 18 4 26 2" stroke="rgba(255,255,255,.5)" stroke-width="2.4" fill="none"/></svg></div>`;
    else inner = `<div class="bunch">${bunchSvg(g.berry, g.glow, g.gold)}</div>`;
    const info = res.fail ? `<div class="sub" style="margin:6px 0 14px">Nicht schlimm, das passiert. Je besser die Rebschule, desto seltener.</div>`
      : isTruffle ? `<div class="big">${t.name}</div><div style="margin:6px 0"><span class="rar" style="background:${RAR_COL[t.rar]}">${RAR[t.rar]}</span></div><div class="stats"><div><small>Preis</small><b>${eur(t.price)}</b></div><div><small>Ertrag</small><b>${fmt(t.yield / 1000)} kg</b></div><div><small>Fundzeit</small><b>${t.months.map((x) => MONTHS[x].slice(0, 3)).join(' ')}</b></div></div>`
        : `<div class="big">${g.name}</div><div style="margin:6px 0"><span class="rar" style="background:${RAR_COL[g.rar]}">${RAR[g.rar]}</span> <span class="tag">${TYPE_NAME[g.type]}</span>${res.mut ? ' <span class="tag" style="background:var(--gold);color:#2a1418">Mutation!</span>' : ''}</div>
          <div class="stats"><div><small>Ertrag</small><b>${fmt(g.yield)} kg</b></div><div><small>Preis</small><b>${eur(g.price * 1.8)}</b></div><div><small>Reife</small><b>${g.peak} Jahre</b></div></div><div class="sub">${g.parents.join(' × ')} · ${g.aroma.join(', ')}</div><div class="sub" style="margin-bottom:12px">Jetzt auf einer Lage pflanzen: Lage antippen, „Neu bepflanzen“.</div>`;
    card.innerHTML = `<div class="reveal"><div class="glow"></div><div class="branch a"></div><div class="branch b"></div>${inner}</div><div class="rest" style="opacity:0;transition:opacity .4s">${info}<button class="btn gold" data-act="closeModal" style="width:100%">Weiter</button></div>`;
    requestAnimationFrame(() => card.querySelector('.reveal').classList.add('go'));
    const show = () => { card.querySelector('.rest').style.opacity = 1; };
    const tm = setTimeout(() => { show(); if (!res.fail) coinSound(1); }, 1500);
    card.onclick = (e) => { if (!e.target.closest('[data-act]')) { clearTimeout(tm); show(); } };   // überspringen
  }
  $('modal').addEventListener('click', (e) => { if (e.target.closest('[data-act="closeModal"]')) { $('modal').classList.add('hidden'); modal = false; render(true); } });

  // ---------- Aktionen ----------
  const done = (r, okText) => { if (r?.ok) { buildSound(); if (okText) toast(okText, 'good'); api.changed(); render(true); } else if (r?.why) toast(r.why, 'warn'); };
  body.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const [act, arg] = el.dataset.act.split(/:(.*)/s), s = api.s;
    switch (act) {
      case 'up': { const r = S.buyUpgrade(s, arg); done(r, r.ok ? `${UPGRADES[arg].name}: ${UPGRADES[arg].steps[r.lvl - 1]}` : null); if (r.ok) { const c = api.s && api.plotCenter && null; void c; } break; }
      case 'plot': open(viewPlot, arg); { const c = api.plotCenter(arg); if (c) api.flyTo(c.x, c.z, 90); } break;
      case 'selPlant': sel.plant = arg; render(true); break;
      case 'selT': sel.tplant = arg; render(true); break;
      case 'buyPlot': { const p = S.plotDef(s, arg); done(S.buyPlot(s, arg, p.kind === 'v' ? sel.plant : sel.tplant), 'Neue Lage gehört dir.'); break; }
      case 'replant': { const p = S.plotDef(s, arg), w = p.kind === 'v' ? sel.plant : sel.tplant; if (!w || w === (s.plots[arg].grape ?? s.plots[arg].tr)) { toast('Wähle zuerst eine andere Sorte.', 'warn'); break; } done(S.replant(s, arg, w), 'Neu bepflanzt.'); break; }
      case 'rule': s.ageRule = arg; render(true); break;
      case 'ktab': kellerTab.v = arg; render(true); break;
      case 'sell': { const c = s.cellar.find((x) => x.id === +arg); S.setSell(s, +arg, !c.sell); render(true); break; }
      case 'sellNow': { const v = S.sellNow(s, +arg); if (v) { coinSound(1); toast(`Verkauft für ${eur(v)}.`, 'good'); api.changed(); render(true); } break; }
      case 'unlockT': done(S.unlockTruffle(s, arg), 'Neue Trüffelsorte verfügbar.'); break;
      case 'unlock': done(S.unlockGrape(s, arg), 'Neue Rebsorte im Sortiment.'); break;
      case 'offer': if (S.acceptOffer(s, arg)) { toast('Vertrag angenommen. Geliefert wird automatisch.', 'good'); render(true); } else toast('Keine freien Plätze für Verträge.', 'warn'); break;
      case 'shopname': s.shop.name = arg; render(true); break;
      case 'mode': sel.mode = arg; render(true); break;
      case 'pa': sel.a = arg; if (sel.b === arg) sel.b = null; render(true); break;
      case 'pb': if (arg !== sel.a) sel.b = arg; render(true); break;
      case 'pt': sel.t = arg; render(true); break;
      case 'z': case 'tz': { const L = act === 'z' ? sel.z : sel.tz, i = L.indexOf(arg); if (i >= 0) L.splice(i, 1); else if (L.length < RS.maxZutaten(s)) L.push(arg); else toast(`Höchstens ${RS.maxZutaten(s)} Zutaten.`, 'warn'); render(true); break; }
      case 'cross': { const r = RS.cross(s, sel.a, sel.b, sel.z); if (!r.ok) { toast(r.why, 'warn'); break; } sel.z = []; api.changed(); reveal(r); break; }
      case 'crossT': { const r = RS.crossTruffle(s, sel.t, sel.tz); if (!r.ok) { toast(r.why, 'warn'); break; } sel.tz = []; api.changed(); reveal(r, true); break; }
      case 'del': { const r = RS.deleteOwn(s, arg); if (r.ok) { api.changed(); render(true); } else toast(r.why, 'warn'); break; }
      case 'move': { const ns = S.moveWorld(s); if (ns) api.replace(ns); else toast('Noch nicht genug Geld.', 'warn'); break; }
      case 'opt': api.setOpt(arg, !api.opts[arg]); render(true); break;
      case 'switch': S.save(s); try { localStorage.setItem('spiel-wahl', 'rif'); } catch { /* egal */ } location.href = '../'; break;
      case 'new': if (confirmNew) api.wipe(); else { confirmNew = true; render(true); setTimeout(() => { confirmNew = false; }, 4000); } break;
      case 'home': closeSheet(); api.homeView(); break;
      default: break;
    }
  });

  // ---------- Anzeige oben ----------
  let lastLid = 0;
  function refresh(s) {
    const sm = S.summary(s), m = S.month(s);
    $('t-cashv').textContent = eur(s.cash);
    const pr = $('t-profit'); pr.textContent = `${sm.profit >= 0 ? '+' : '−'}${eur(Math.abs(sm.profit))} gestern`; pr.className = sm.profit >= 0 ? 'up' : 'down';
    $('t-month').textContent = MONTHS[m]; $('t-year').textContent = `${S.year(s)} · ${String(s.hour).padStart(2, '0')}:00`;
    const sea = SEASON_IC[SEASON(m)]; const se = $('t-season'); if (se.dataset.k !== sea) { se.dataset.k = sea; se.innerHTML = ic(sea); se.firstChild.style.cssText = 'width:22px;height:22px'; }
    $('c-cellarv').textContent = fmt(sm.bottles); $('c-trufflev').textContent = sm.fresh >= 1 ? `${fmt(sm.fresh * 10) / 10} kg` : `${fmt(sm.fresh * 1000)} g`; $('c-rufv').textContent = Math.round(s.ruf);
    const unread = Math.max(0, s.lid - (s.readLog ?? 0)); $('c-newsv').textContent = unread; $('c-news').classList.toggle('new', unread > 0);
    const hv = Object.entries(s.harvest), le = $('lese');
    if (hv.length) { le.classList.remove('hidden'); le.innerHTML = hv.map(([id, p]) => `<div><b>Weinlese</b> ${S.grapeOf(s, s.plots[id].grape).name} · ${pct(p)}</div><div class="bar"><i style="width:${p * 100}%"></i></div>`).join(''); }
    else le.classList.add('hidden');
    render();
    lastLid = s.lid;
  }
  function onEvent(e, s) {
    if (e.t === 'ereignis') toast(e.text, ['frost', 'hagel', 'schwein', 'dieb'].includes(e.kind) && !/gerettet|gehalten|verjagt|vertrieben|fern/.test(e.text) ? 'warn' : 'good');
    if (e.t === 'leseStart') toast(`Die Weinlese beginnt: ${S.grapeOf(s, s.plots[e.id].grape).name}.`, 'wine', 'lese');
    if (e.t === 'leseEnde') toast(`${fmt(e.kg)} kg gelesen: ${fmt(e.bottles)} Flaschen, ${e.pts} Punkte.`, 'good', 'flasche');
    if (e.t === 'markt') toast(`${WORLDS[s.world].market}: ${fmt(e.kg * 10) / 10} kg für ${eur(e.total)}.`, 'good', 'trueffel');
    if (e.t === 'vertrag') toast(`${e.who} zahlt ${eur(e.v)} für den Liefervertrag.`, 'good', 'vino');
    if (e.t === 'schiff') toast(`Der Frachter hat ${fmt(e.n)} Flaschen geladen.`, 'good', 'fuhr');
    if (e.t === 'fund' && e.wild) toast(`Ein wilder Weißer Trüffel! ${fmt(e.g)} g aus dem Eichenwald.`, 'good', 'trueffel');
    if (e.t === 'jahr') toast(`Neues Jahr ${S.year(s)}: ${S.weatherOf(s).name}.`, '', SEASON_IC.Winter);
  }
  function openPick(p) { if (p.kind === 'plot') open(viewPlot, p.id); if (p.kind === 'bau') open(viewBau, p.id); }
  void lastLid;
  if (!api.s.seenIntro) { api.s.seenIntro = true; setTimeout(() => toast('Willkommen auf deinem Weingut. Die Reben wachsen von selbst, die Lese läuft automatisch.', 'wine', 'rebe'), 2600); setTimeout(() => toast('Tippe auf Gebäude und Lagen oder nutze die Leiste unten.', '', 'gut'), 6800); }
  return { refresh, onEvent, openPick, closeSheet, toast, blocking: () => modal };
}
