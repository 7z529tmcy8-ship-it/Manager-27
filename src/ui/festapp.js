// Welt 12 „Festival Empire“: Konzert-App. Übersicht, Planen (mit Live-Prognose), Künstler, Marke (Logo, Farben,
// Plakat, Ticket) und Historie. Das Spiel läuft weiter, keine Pop-ups. Alles fiktiv.
import * as FV from '../sim/festevents.js';
import * as FE from '../sim/festival.js';
import { icon } from './icons.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('de-DE');
const short = (n) => { const a = Math.abs(n), sg = n < 0 ? '−' : ''; return a >= 1e6 ? `${sg}${(a / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Mio` : a >= 1e4 ? `${sg}${Math.round(a / 1e3)} Tsd` : `${sg}${fmt(a)}`; };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const stars = (r) => { const f = Math.round(r); return `<span class="fa-stars">${'★'.repeat(f)}<i>${'★'.repeat(5 - f)}</i></span>`; };
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const month = (day) => MONTHS[((day - 1 + 5) % 12 + 12) % 12];
const STAGE_NAME = { stage_s: 'Kleine Bühne', stage_m: 'Mittlere Bühne', stage_l: 'Mainstage' };
const PH_NAME = { geplant: 'Geplant', aufbau: 'Aufbau', anreise: 'Anreise', einlass: 'Einlass', live: 'Live', finale: 'Finale', abbau: 'Abbau', fertig: 'Vorbei' };

/** Logo als SVG (sechs Formen, zwei Markenfarben) */
export function logoSVG(B, size = 44) {
  const a = hex(FE.FEST_COLORS[B.c1] ?? 0xe0662a), b = hex(FE.FEST_COLORS[B.c2] ?? 0x1f8a8a);
  const shapes = [
    `<circle cx="24" cy="24" r="20" fill="${a}"/><path d="M8 30 Q24 14 40 30" stroke="${b}" stroke-width="5" fill="none"/>`,
    `<rect x="6" y="6" width="36" height="36" rx="9" fill="${b}"/><polygon points="24,10 29,21 40,22 31,29 34,40 24,34 14,40 17,29 8,22 19,21" fill="${a}"/>`,
    `<polygon points="24,4 44,24 24,44 4,24" fill="${a}"/><polygon points="24,14 34,24 24,34 14,24" fill="${b}"/>`,
    `<circle cx="24" cy="24" r="20" fill="${b}"/><path d="M27 6 L14 27 H24 L20 42 L35 19 H25 Z" fill="${a}"/>`,
    `<rect x="4" y="12" width="40" height="24" rx="12" fill="${a}"/><path d="M10 24 h6 l3 -7 l5 14 l4 -10 l3 3 h7" stroke="${b}" stroke-width="3" fill="none"/>`,
    `<circle cx="24" cy="24" r="8" fill="${a}"/><g stroke="${b}" stroke-width="4">${[0, 45, 90, 135, 180, 225, 270, 315].map((d) => { const r = d * Math.PI / 180; return `<line x1="${24 + Math.cos(r) * 13}" y1="${24 + Math.sin(r) * 13}" x2="${24 + Math.cos(r) * 21}" y2="${24 + Math.sin(r) * 21}"/>`; }).join('')}</g>`,
  ];
  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48">${shapes[B.logo % shapes.length]}</svg>`;
}

export function createFestApp(api) {
  const root = document.createElement('div'); root.id = 'festapp'; root.className = 'hidden';
  root.innerHTML = `<header class="fa-head"><div id="fa-logo"></div><div class="fa-title"><b id="fa-name"></b><span id="fa-sub"></span></div><button class="fa-x" id="fa-x" aria-label="Schließen">×</button></header>
    <main id="fa-body"></main>
    <nav class="fa-nav">${[['start', 'Übersicht'], ['plan', 'Planen'], ['acts', 'Künstler'], ['marke', 'Marke'], ['hist', 'Historie']].map(([k, l]) => `<button data-ft="${k}">${l}</button>`).join('')}</nav>`;
  document.getElementById('app').appendChild(root);
  const body = $('fa-body');
  let tab = 'start', plan = null, gf = 'alle', busy = false;
  $('fa-x').onclick = close;
  root.querySelectorAll('[data-ft]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.ft; body.scrollTop = 0; render(); }));
  body.addEventListener('pointerdown', (e) => { if (e.target.closest('input[type=range]')) busy = true; });
  addEventListener('pointerup', () => { if (busy) { busy = false; } });
  const F = () => { FV.brandOf(api.s); return FE.festOf(api.s); };
  function open(t) { root.classList.remove('hidden'); if (t) tab = t; render(); }
  function close() { root.classList.add('hidden'); }
  const isOpen = () => !root.classList.contains('hidden');
  const P = () => (plan ??= FV.newPlan(api.s));

  function head() {
    const Fs = F(), B = Fs.brand;
    $('fa-logo').innerHTML = logoSVG(B, 40); $('fa-name').textContent = B.name;
    $('fa-sub').innerHTML = `Bekanntheit ${Math.round(Fs.fame)} · ${stars(FV.festRating(api.s))} ${FV.festRating(api.s).toFixed(1).replace('.', ',')}`;
    root.style.setProperty('--fa-acc', hex(FE.FEST_COLORS[B.c1] ?? 0xe0662a));
    root.querySelectorAll('[data-ft]').forEach((b) => b.classList.toggle('on', b.dataset.ft === tab));
  }
  function render() {
    if (!isOpen() || busy) return;
    head(); const top = body.scrollTop;
    body.innerHTML = { start: startHTML, plan: planHTML, acts: actsHTML, marke: markeHTML, hist: histHTML }[tab]();
    bind(); body.scrollTop = top; if (tab === 'plan') updateForecast();
  }

  function evRow(ev) {
    const s = api.s, L = ev.day === s.day ? FV.liveEvent(s) : null, acts = ev.acts.map((x) => FV.artistById(x.id)?.name).join(', ');
    return `<div class="fa-ev"><div class="fa-ev-d"><b>${ev.day}</b><small>Tag</small></div><div class="fa-grow"><b>${esc(ev.title)}</b><span>${esc(acts)} · ${FV.GENRES[ev.genre] ?? ev.genre} · ab ${ev.hour} Uhr</span>
      ${L ? `<div class="fa-bar"><i style="width:${Math.round(L.p * 100)}%"></i></div><small class="fa-acc">${L.label}</small>` : `<small>${ev.day - s.day === 1 ? 'Morgen' : `In ${ev.day - s.day} Tagen`} · ${PH_NAME[ev.state]}</small>`}</div>
      ${ev.state === 'geplant' && ev.day > s.day ? `<button class="fa-btn ghost" data-cancel="${ev.id}">Absagen</button>` : L ? '<button class="fa-btn" data-focus="1">Zur Bühne</button>' : `<span class="fa-pill">${PH_NAME[ev.state]}</span>`}</div>`;
  }
  function resultCard(h) {
    return `<div class="fa-res"><div class="fa-row"><b>${esc(h.title)}</b>${stars(h.stars)}</div>
      <div class="fa-kpis small"><div><span>Besucher</span><b>${fmt(h.visitors)}</b><small>${Math.round(h.sold * 100)} % voll</small></div><div><span>Einnahmen</span><b>${short(h.income)}</b></div><div><span>Kosten</span><b>${short(h.costs)}</b></div><div><span>Ergebnis</span><b class="${h.profit >= 0 ? 'good' : 'bad'}">${short(h.profit)}</b></div></div>
      <small>Tag ${h.day} · ${esc((h.acts ?? []).join(', '))}</small></div>`;
  }
  function startHTML() {
    const s = api.s, Fs = F(), ev = Fs.events.filter((e) => e.state !== 'fertig').sort((a, b) => a.day - b.day), H = Fs.history;
    const sum = H.reduce((a, h) => a + h.profit, 0), st = FE.festStats(s);
    return `<section class="fa-kpis"><div><span>Bekanntheit</span><b>${Math.round(Fs.fame)}</b><div class="fa-bar"><i style="width:${Math.round(Fs.fame)}%"></i></div></div><div><span>Bewertung</span><b>${FV.festRating(s).toFixed(1).replace('.', ',')}</b>${stars(FV.festRating(s))}</div>
        <div><span>Konzerte</span><b>${H.length}</b><small>${fmt(H.reduce((a, h) => a + h.visitors, 0))} Besucher</small></div><div><span>Gewinn gesamt</span><b class="${sum >= 0 ? 'good' : 'bad'}">${short(sum)}</b><small>DH</small></div></section>
      <section class="fa-card"><div class="fa-row"><b>Nächste Konzerte</b><button class="fa-btn" data-go="plan">Konzert planen</button></div>${ev.map(evRow).join('') || '<p class="fa-muted">Noch nichts geplant. Bühne steht? Dann Künstler buchen und Termin setzen.</p>'}</section>
      ${H.length ? `<section class="fa-card"><b>Letztes Konzert</b>${resultCard(H.at(-1))}</section>` : ''}
      <section class="fa-card"><b>Dein Gelände</b><div class="fa-kpis small"><div><span>Bühnen</span><b>${st.stages}</b></div><div><span>Platz für</span><b>${fmt(st.cap)}</b></div><div><span>Showtechnik</span><b>${st.show}</b></div><div><span>Bars</span><b>${st.bars}</b></div><div><span>VIP-Plätze</span><b>${st.vip * 3}</b></div><div><span>Toiletten für</span><b>${fmt(st.wc + 200)}</b></div></div><button class="fa-btn ghost" data-build="1">Gelände umbauen</button></section>
      <section class="fa-card"><b>Ton und Zeit</b>${(() => { let v = 70, sl = true; try { v = +(localStorage.getItem('rif.festVol') ?? 70); sl = localStorage.getItem('rif.festSlow') !== '0'; } catch { /* egal */ } return `<div class="fa-sl"><div class="fa-row"><span>Lautstärke der Konzerte</span></div><input type="range" min="0" max="100" step="5" value="${v}" id="fa-vol" style="--p:${v}%"></div><label class="fa-row"><span class="fa-muted">Konzerte in Echtzeit erleben (Zeit läuft langsamer, solange du beim Gelände zuschaust)</span><input type="checkbox" id="fa-slow" ${sl ? 'checked' : ''}></label>`; })()}</section>
      <section class="fa-card"><b>Was Gäste sagen</b>${Fs.reviews.slice(0, 4).map((r) => `<div class="fa-rev"><div class="fa-row"><b>${esc(r.name)}</b>${stars(r.stars)}</div><span>„${esc(r.text)}“ · Tag ${r.day}</span></div>`).join('') || '<p class="fa-muted">Nach dem ersten Konzert schreiben die Gäste Bewertungen.</p>'}</section>`;
  }
  const slider = (k, label, min, max, step, v, unit = 'DH') => `<div class="fa-sl"><div class="fa-row"><span>${label}</span><b data-slv="${k}">${unit === 'DH' ? `${fmt(v)} DH` : unit === '%' ? `${v} %` : fmt(v)}</b></div><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-sl="${k}" style="--p:${(v - min) / (max - min) * 100}%"></div>`;
  function planHTML() {
    const s = api.s, p = P(), stages = FV.stagesOf(s), has = (k) => F().items.some((it) => it.k === k), st = FE.festStats(s);
    if (!stages.length) return '<section class="fa-card"><b>Erst eine Bühne bauen</b><p class="fa-muted">Im Baumodus unter „Bühnen“. Danach kannst du Künstler buchen.</p><button class="fa-btn" data-build="1">Zum Baumodus</button></section>';
    const capMax = Math.max(500, Math.round(st.area * 2 / 100) * 100);
    if (p.limit > capMax) p.limit = capMax;
    return `<section class="fa-card"><label class="fa-lab">Titel</label><input class="fa-in" id="fp-title" maxlength="30" value="${esc(p.title)}">
        <label class="fa-lab">Musikrichtung</label><div class="fa-chips">${Object.entries(FV.GENRES).map(([k, n]) => `<button class="${p.genre === k ? 'on' : ''}" data-genre="${k}">${n}</button>`).join('')}</div>
        <label class="fa-lab">Termin</label><div class="fa-chips">${[1, 2, 3, 4, 5, 6, 7].map((d) => `<button class="${p.inDays === d ? 'on' : ''}" data-days="${d}">Tag ${s.day + d}</button>`).join('')}</div>
        <div class="fa-chips">${FV.START_HOURS.map((h) => `<button class="${p.hour === h ? 'on' : ''}" data-hour="${h}">ab ${h} Uhr</button>`).join('')}</div>
        <small class="fa-muted">Je früher geplant, desto mehr Leute sehen die Werbung.</small></section>
      <section class="fa-card"><div class="fa-row"><b>Line-up</b><button class="fa-btn" data-go="acts">Künstler buchen</button></div>
        ${p.acts.map((x, i) => { const a = FV.artistById(x.id), stg = stages.find((it) => it.id === x.stage), why = FV.artistBlock(s, a, stg); return `<div class="fa-act"><div class="fa-grow"><b>${esc(a.name)}</b><span>${FV.GENRES[a.genre]} · ${FV.tierOf(a.fame)} · Gage ${short(a.fee)} DH</span>${why ? `<small class="bad">${esc(why)}</small>` : ''}</div>
          <select data-stage="${i}">${stages.map((it) => `<option value="${it.id}" ${it.id === x.stage ? 'selected' : ''}>${STAGE_NAME[it.k]} ${it.id}</option>`).join('')}</select><button class="fa-btn ghost" data-rm="${i}">×</button></div>`; }).join('') || '<p class="fa-muted">Noch keine Künstler gebucht.</p>'}</section>
      <section class="fa-card">${slider('price', 'Ticketpreis', 50, 3000, 10, p.price)}${slider('vip', 'VIP-Ticket', 200, 10000, 50, p.vip)}${slider('limit', 'Besucherlimit', 200, capMax, 100, p.limit, 'p')}${slider('ad', 'Werbebudget', 0, 3e6, 1e4, p.ad)}${slider('show', 'Showbudget', 0, 3e6, 1e4, p.show)}
        <label class="fa-lab">Lichtshow</label><div class="fa-chips">${Object.entries(FV.LIGHT).map(([k, L]) => `<button class="${p.light === k ? 'on' : ''}" data-light="${k}">${L.name}${L.cost ? ` · ${short(L.cost)}` : ''}</button>`).join('')}</div>
        <label class="fa-lab">Effekte</label><div class="fa-chips">${[['laser', 'Laser', 'laser'], ['fog', 'Nebel', 'fog'], ['confetti', 'Konfetti', 'fx'], ['fireworks', 'Feuerwerk-Finale', 'fx']].map(([k, n, need]) => `<button class="${p.fx[k] && has(need) ? 'on' : ''}" data-fx="${k}" ${has(need) ? '' : 'disabled'}>${n}${has(need) ? '' : ' (Gerät fehlt)'}</button>`).join('')}</div></section>
      ${lookHTML(p)}
      <section class="fa-card fa-fc" id="fa-fc"></section>`;
  }
  const LED = { name: 'Schriftzug', wellen: 'Wellen', raster: 'Raster', kreise: 'Kreise', streifen: 'Streifen' }, PAT = { schwenk: 'Schwenken', puls: 'Puls im Takt', strobo: 'Strobo', lauf: 'Lauflicht' };
  /** Lichtshow gestalten: Farben, LED-Design, Muster, Tempo, Scheinwerfer, Laserfarbe, Nebel */
  function lookHTML(p) {
    const L = (p.look ??= { c1: F().brand.c1, c2: F().brand.c2, led: 'name', pat: 'schwenk', speed: 100, heads: true, laser: 2, fog: 50 }), has = (k) => F().items.some((it) => it.k === k);
    const sw = (k, v) => `<div class="fa-cols">${FE.FEST_COLORS.map((c, i) => `<button class="${v === i ? 'on' : ''}" data-look="${k}" data-v="${i}" style="background:${hex(c)}"></button>`).join('')}</div>`;
    return `<section class="fa-card"><b>Lichtshow gestalten</b>
      <label class="fa-lab">Hauptfarbe</label>${sw('c1', L.c1)}<label class="fa-lab">Nebenfarbe</label>${sw('c2', L.c2)}
      <label class="fa-lab">LED-Wände</label><div class="fa-chips">${Object.entries(LED).map(([k, n]) => `<button class="${L.led === k ? 'on' : ''}" data-look="led" data-v="${k}">${n}</button>`).join('')}</div>
      <label class="fa-lab">Lichtmuster</label><div class="fa-chips">${Object.entries(PAT).map(([k, n]) => `<button class="${L.pat === k ? 'on' : ''}" data-look="pat" data-v="${k}">${n}</button>`).join('')}<button class="${L.heads ? 'on' : ''}" data-look="heads" data-v="${L.heads ? 0 : 1}">Bewegte Scheinwerfer</button></div>
      ${slider('lk-speed', 'Tempo der Effekte', 50, 200, 5, L.speed, '%')}
      ${has('laser') ? `<label class="fa-lab">Laserfarbe</label>${sw('laser', L.laser)}` : ''}
      ${has('fog') ? slider('lk-fog', 'Nebel', 0, 100, 5, L.fog, '%') : ''}</section>`;
  }
  function updateForecast() {
    const el = $('fa-fc'); if (!el) return;
    const s = api.s, p = P(), f = FV.forecast(s, p), LIM = { Limit: 'dein Besucherlimit', Fläche: 'die freie Fläche vor den Bühnen', Bühnen: 'die Bühnengröße', Einlass: 'Tore und Kassen' };
    el.innerHTML = `<div class="fa-row"><b>Prognose</b>${stars(f.stars)}</div>
      <div class="fa-big"><b>${fmt(f.visitors)}</b><span>Besucher von ${fmt(f.cap)} möglich · Nachfrage ${fmt(f.demand)}</span></div>
      <div class="fa-bar big"><i style="width:${Math.min(100, Math.round(f.sold * 100))}%"></i></div><small class="fa-muted">Begrenzt durch ${LIM[f.limitBy]}.${f.sold >= 0.98 ? ' Ausverkauft!' : ''} Empfohlener Ticketpreis um ${fmt(f.priceRef)} DH.</small>
      <div class="fa-kpis small"><div><span>Tickets</span><b>${short(f.tickets)}</b><small>${fmt(f.vipGuests)} VIP</small></div><div><span>Bars & Essen</span><b>${short(f.food + f.parking)}</b></div><div><span>Gagen</span><b>${short(f.fees)}</b></div><div><span>Werbung, Show, Personal</span><b>${short(f.costs - f.fees)}</b></div></div>
      <div class="fa-row fa-profit"><span>Möglicher Gewinn</span><b class="${f.profit >= 0 ? 'good' : 'bad'}">${short(f.profit)} DH</b></div>
      <small class="fa-muted">Showqualität ${f.show} · Jetzt fällig: ${short(f.upfront)} DH (Gagen und Budgets), Einnahmen kommen nach dem Konzert.</small>
      ${f.missing.length ? `<p class="bad">${esc(f.missing[0])}</p>` : ''}
      <button class="fa-btn wide" id="fp-go" ${!p.acts.length || f.missing.length ? 'disabled' : ''}>Konzert ansetzen</button>`;
    $('fp-go')?.addEventListener('click', () => { const r = FV.scheduleEvent(s, p); if (!r.ok) { api.toast(r.why, 'bad'); return; } api.buildSound(); try { navigator.vibrate?.(20); } catch { /* egal */ } api.toast(`„${r.ev.title}“ steht am Tag ${r.ev.day} auf dem Programm.`, 'good'); plan = null; tab = 'start'; api.changed(); render(); });
  }
  function actsHTML() {
    const s = api.s, p = P(), stages = FV.stagesOf(s), best = [...stages].sort((a, b) => FE.FEST_ITEMS[b.k].cap - FE.FEST_ITEMS[a.k].cap)[0];
    const L = FV.ARTISTS.filter((a) => gf === 'alle' || a.genre === gf).sort((a, b) => b.fame - a.fame);
    return `<section class="fa-card"><div class="fa-chips">${[['alle', 'Alle'], ...Object.entries(FV.GENRES)].map(([k, n]) => `<button class="${gf === k ? 'on' : ''}" data-gf="${k}">${n}</button>`).join('')}</div></section>
      ${L.map((a) => { const inPlan = p.acts.some((x) => x.id === a.id), fit = stages.find((it) => !FV.artistBlock(s, a, it)), why = fit ? null : FV.artistBlock(s, a, best);
        return `<section class="fa-card fa-artist"><div class="fa-av" style="background:${hex(FE.FEST_COLORS[a.fame % 10])}">${esc(a.name.split(' ').map((w) => w[0]).join('').slice(0, 2))}</div><div class="fa-grow"><div class="fa-row"><b>${esc(a.name)}</b><span class="fa-pill">${FV.tierOf(a.fame)}</span></div>
          <span>${FV.GENRES[a.genre]} · Gage ${short(a.fee)} DH · zieht bis ${fmt(a.draw)} Fans</span><div class="fa-bar"><i style="width:${a.fame}%"></i></div>
          <small>${a.needs.length ? `Will: ${a.needs.map((n) => FV.NEED_NAME[n]).join(', ')}` : 'Keine besonderen Wünsche'}${a.size > 1 ? ` · ab ${a.size === 3 ? 'Mainstage' : 'mittlerer Bühne'}` : ''}</small>${why ? `<small class="bad">${esc(why)}</small>` : ''}</div>
          <button class="fa-btn ${inPlan ? 'ghost' : ''}" data-book="${a.id}" ${!inPlan && (!fit || p.acts.length >= 6) ? 'disabled' : ''}>${inPlan ? 'Gebucht' : 'Buchen'}</button></section>`; }).join('')}`;
  }
  function markeHTML() {
    const s = api.s, B = F().brand, nx = F().events.filter((e) => e.state !== 'fertig').sort((a, b) => a.day - b.day)[0] ?? null, p = plan;
    const ev = nx ?? (p && p.acts.length ? { ...p, day: s.day + p.inDays } : null), c1 = hex(FE.FEST_COLORS[B.c1]), c2 = hex(FE.FEST_COLORS[B.c2]);
    const acts = ev ? ev.acts.map((x) => FV.artistById(x.id)?.name).filter(Boolean) : ['Line-up folgt'];
    return `<section class="fa-card"><label class="fa-lab">Festivalname</label><input class="fa-in" id="fb-name" maxlength="18" value="${esc(B.name)}">
        <label class="fa-lab">Hauptfarbe</label><div class="fa-cols">${FE.FEST_COLORS.map((c, i) => `<button class="${B.c1 === i ? 'on' : ''}" data-c1="${i}" style="background:${hex(c)}"></button>`).join('')}</div>
        <label class="fa-lab">Zweitfarbe</label><div class="fa-cols">${FE.FEST_COLORS.map((c, i) => `<button class="${B.c2 === i ? 'on' : ''}" data-c2="${i}" style="background:${hex(c)}"></button>`).join('')}</div>
        <label class="fa-lab">Logo</label><div class="fa-logos">${Array.from({ length: FV.LOGOS }, (_, i) => `<button class="${B.logo === i ? 'on' : ''}" data-logo="${i}">${logoSVG({ ...B, logo: i }, 40)}</button>`).join('')}</div>
        <small class="fa-muted">Name und Farben erscheinen auf Toren, Bannern und LED-Wänden.</small></section>
      <section class="fa-card"><b>Plakat</b><div class="fa-poster" style="background:linear-gradient(160deg, ${c1}, ${c2})">${logoSVG(B, 70)}<h2>${esc(B.name)}</h2><h3>${esc(ev?.title ?? 'Bald in Saint-Valéry')}</h3><ul>${acts.map((n, i) => `<li style="font-size:${i ? 15 : 22}px">${esc(n)}</li>`).join('')}</ul><p>${ev ? `${ev.day}. ${month(ev.day)} · ab ${ev.hour ?? 18} Uhr · Altes Fabrikgelände` : 'Altes Fabrikgelände · Rue du Sud'}</p></div></section>
      <section class="fa-card"><b>Ticket</b><div class="fa-ticket"><div class="fa-tl" style="background:${c2}">${logoSVG(B, 36)}<b>${esc(B.name)}</b></div><div class="fa-tr"><b>${esc(ev?.title ?? 'Konzert')}</b><span>${ev ? `Tag ${ev.day} · Einlass ${(ev.hour ?? 18) - 2} Uhr` : 'Termin folgt'}</span><span>${ev ? `${fmt(ev.price)} DH · Stehplatz` : ''}</span><i style="background:repeating-linear-gradient(90deg,#1a1a1e 0 2px,transparent 2px 5px)"></i></div></div></section>`;
  }
  function histHTML() {
    const H = [...F().history].reverse();
    return H.length ? H.map((h) => `<section class="fa-card">${resultCard(h)}</section>`).join('') : '<section class="fa-card"><p class="fa-muted">Hier stehen später alle Konzerte mit Besuchern, Einnahmen und Bewertung.</p></section>';
  }

  function bind() {
    const s = api.s, p = P(), re = () => render();
    body.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.go; body.scrollTop = 0; re(); }));
    body.querySelectorAll('[data-build]').forEach((b) => b.addEventListener('click', () => { close(); api.openBuild(); }));
    body.querySelectorAll('[data-cancel]').forEach((b) => b.addEventListener('click', () => { const r = FV.cancelEvent(s, +b.dataset.cancel); if (!r.ok) api.toast(r.why, 'bad'); else api.toast(`Abgesagt. ${short(r.back)} DH zurück.`, 'info'); api.changed(); re(); }));
    $('fp-title')?.addEventListener('input', (e) => { p.title = e.target.value; });
    body.querySelectorAll('[data-genre]').forEach((b) => b.addEventListener('click', () => { p.genre = b.dataset.genre; re(); }));
    body.querySelectorAll('[data-days]').forEach((b) => b.addEventListener('click', () => { p.inDays = +b.dataset.days; re(); }));
    body.querySelectorAll('[data-hour]').forEach((b) => b.addEventListener('click', () => { p.hour = +b.dataset.hour; re(); }));
    body.querySelectorAll('[data-light]').forEach((b) => b.addEventListener('click', () => { p.light = b.dataset.light; re(); }));
    body.querySelectorAll('[data-fx]').forEach((b) => b.addEventListener('click', () => { p.fx[b.dataset.fx] = !p.fx[b.dataset.fx]; re(); }));
    body.querySelectorAll('[data-stage]').forEach((sel) => sel.addEventListener('change', () => { p.acts[+sel.dataset.stage].stage = +sel.value; re(); }));
    body.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => { p.acts.splice(+b.dataset.rm, 1); re(); }));
    body.querySelectorAll('[data-sl]').forEach((inp) => inp.addEventListener('input', () => {   // Regler: nur Zahlen und Prognose aktualisieren
      const k = inp.dataset.sl; if (k.startsWith('lk-')) { p.look[k.slice(3)] = +inp.value; inp.style.setProperty('--p', `${(inp.value - inp.min) / (inp.max - inp.min) * 100}%`); body.querySelector(`[data-slv="${k}"]`).textContent = `${inp.value} %`; return; }
      p[k] = +inp.value; inp.style.setProperty('--p', `${(inp.value - inp.min) / (inp.max - inp.min) * 100}%`);
      body.querySelector(`[data-slv="${k}"]`).textContent = k === 'limit' ? fmt(p[k]) : `${fmt(p[k])} DH`; updateForecast();
    }));
    body.querySelectorAll('[data-look]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.look, v = b.dataset.v; p.look[k] = k === 'led' || k === 'pat' ? v : k === 'heads' ? v === '1' : +v; re(); }));
    $('fa-vol')?.addEventListener('input', (e) => { try { localStorage.setItem('rif.festVol', e.target.value); } catch { /* egal */ } e.target.style.setProperty('--p', `${e.target.value}%`); });
    $('fa-slow')?.addEventListener('change', (e) => { try { localStorage.setItem('rif.festSlow', e.target.checked ? '1' : '0'); } catch { /* egal */ } });
    body.querySelectorAll('[data-focus]').forEach((b) => b.addEventListener('click', () => { close(); api.focusStage(); }));
    body.querySelectorAll('[data-gf]').forEach((b) => b.addEventListener('click', () => { gf = b.dataset.gf; re(); }));
    body.querySelectorAll('[data-book]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.book, i = p.acts.findIndex((x) => x.id === id); if (i >= 0) { p.acts.splice(i, 1); re(); return; }
      const a = FV.artistById(id), stg = FV.stagesOf(s).filter((it) => !FV.artistBlock(s, a, it)).sort((x, y) => FE.FEST_ITEMS[y.k].cap - FE.FEST_ITEMS[x.k].cap)[0];
      if (!stg) return; p.acts.push({ id, stage: stg.id }); if (p.acts.length === 1) p.genre = a.genre; p.price = Math.round(FV.forecast(s, p).priceRef / 10) * 10; p.vip = Math.round(p.price * 3 / 50) * 50;   // Preis passend zum Line-up vorschlagen api.toast(`${a.name} gebucht.`, 'good'); re();
    }));
    $('fb-name')?.addEventListener('change', (e) => { FV.setBrand(s, { name: e.target.value }); api.changed(); re(); });
    body.querySelectorAll('[data-c1]').forEach((b) => b.addEventListener('click', () => { FV.setBrand(s, { c1: b.dataset.c1 }); api.changed(); re(); }));
    body.querySelectorAll('[data-c2]').forEach((b) => b.addEventListener('click', () => { FV.setBrand(s, { c2: b.dataset.c2 }); api.changed(); re(); }));
    body.querySelectorAll('[data-logo]').forEach((b) => b.addEventListener('click', () => { FV.setBrand(s, { logo: b.dataset.logo }); api.changed(); re(); }));
  }
  /** jede Sekunde: nur die Übersicht live nachführen (Formulare behalten den Fokus) */
  const tick = () => { if (isOpen() && tab === 'start') render(); };
  return { open, close, render, tick, get isOpen() { return isOpen(); } };
}
