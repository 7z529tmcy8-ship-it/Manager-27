// Welt 12: Vermietungs-App „Logis“ (erfunden) im Stil der Shop-App: Start, Inserate, Bewerber, Ferienwohnungen,
// Werbung und eigene Webseite mit Vorschau. Das Spiel läuft dabei weiter. Alles fiktiv.
import * as PO from '../sim/portal.js';
import * as IM from '../sim/immo.js';
import * as PL from '../sim/immoplan.js';
import { icon } from './icons.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('de-DE');
const dh = (n) => `${fmt(n)} DH`;
const short = (n) => { const a = Math.abs(n); return a >= 1e9 ? `${(n / 1e9).toLocaleString('de-DE', { maximumFractionDigits: 2 })} Mrd` : a >= 1e6 ? `${(n / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Mio` : fmt(n); };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stars = (r) => { const f = Math.round(r); return `<span class="stars">${'★'.repeat(f)}<i>${'★'.repeat(5 - f)}</i></span>`; };

export function createPortalApp(api) {
  const root = document.createElement('div');
  root.id = 'portalapp'; root.className = 'hidden';
  root.innerHTML = `<header class="sa-head"><div class="sa-logo" id="pa-logo"></div><div class="sa-title"><b id="pa-name"></b><span id="pa-sub"></span></div>
      <button class="sa-view" id="pa-view">Seite ansehen</button><button class="sa-x" id="pa-x" aria-label="Schließen">×</button></header>
    <main id="pa-body"></main>
    <nav class="sa-nav">${[['start', 'Start'], ['inserate', 'Inserate'], ['bewerber', 'Bewerber'], ['ferien', 'Ferien'], ['werbung', 'Werbung'], ['seite', 'Seite']].map(([k, l]) => `<button data-pa="${k}">${l}</button>`).join('')}</nav>
    <div id="pa-prev" class="hidden"><div class="pa-phone"><div class="pa-bar"><span>${PO.PORTAL_NAME.toLowerCase()}.sv/</span><b id="pa-url"></b><button id="pa-close">×</button></div><div id="pa-site"></div></div></div>`;
  document.getElementById('app').appendChild(root);
  const body = $('pa-body');
  let tab = 'start', busy = false, title = '';
  $('pa-x').onclick = close;
  $('pa-view').onclick = () => { $('pa-prev').classList.remove('hidden'); $('pa-site').innerHTML = siteHTML(api.s); };
  $('pa-close').onclick = () => $('pa-prev').classList.add('hidden');
  root.querySelectorAll('[data-pa]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.pa; body.scrollTop = 0; render(); }));
  body.addEventListener('pointerdown', (e) => { if (e.target.closest('input')) busy = true; });
  addEventListener('pointerup', () => { if (busy) { busy = false; render(); } });

  function open() { root.classList.remove('hidden'); render(); }
  function close() { root.classList.add('hidden'); $('pa-prev').classList.add('hidden'); }
  const isOpen = () => !root.classList.contains('hidden');
  const col = (P) => PO.P_COLORS[P.site.color] ?? PO.P_COLORS[0];
  const owned = (s) => Object.entries(IM.immoOf(s).b).map(([id, o]) => [IM.immoById(id), o]).filter(([B]) => B);
  const photo = (B, o, cls = 'pa-photo') => { const url = api.housePhoto?.(B, o); return url ? `<img class="${cls}" src="${url}" alt="">` : `<div class="${cls} pa-nophoto">${icon('house', 28)}</div>`; };

  function head(s) {
    const P = PO.portalOf(s);
    $('pa-logo').innerHTML = `<span class="pa-mark" style="background:${col(P)}">${icon('house', 22)}</span>`;
    $('pa-name').textContent = P.open ? `${P.site.title} · ${PO.PORTAL_NAME}` : PO.PORTAL_NAME;
    $('pa-sub').innerHTML = P.open ? `<i class="dot"></i>${owned(s).length} Häuser inseriert · <span class="stars">★</span> ${P.rating.toFixed(1).replace('.', ',')}` : 'Noch nicht eröffnet';
    $('pa-view').style.display = P.open ? '' : 'none';
    root.querySelector('.sa-nav').style.display = P.open ? '' : 'none';
    root.querySelectorAll('[data-pa]').forEach((b) => { b.classList.toggle('on', b.dataset.pa === tab); if (b.dataset.pa === 'bewerber') b.innerHTML = `Bewerber${P.apps.length ? ` <em class="pa-badge">${P.apps.length}</em>` : ''}`; });
    root.style.setProperty('--sa-acc', col(P));
  }
  function render() {
    if (!isOpen() || busy) return;
    const s = api.s, P = PO.portalOf(s); head(s);
    const top = body.scrollTop;
    body.innerHTML = !P.open ? setupHTML(s) : { start: startHTML, inserate: listHTML, bewerber: appsHTML, ferien: ferienHTML, werbung: adHTML, seite: siteEdHTML }[tab](s);
    bind(s); body.scrollTop = top;
  }

  function setupHTML(s) {
    return `<section class="sa-card sa-hero"><h2>Deine Wohnungen online vermieten</h2><p>Mit ${PO.PORTAL_NAME} findest du schneller Mieter: Inserate mit Fotos, Bewerber direkt in der App, Ferienwohnungen, Werbung und eine eigene Seite.</p></section>
      <section class="sa-card"><label class="sa-lab">Name deiner Vermietung</label><input class="sa-in" id="pa-title" maxlength="26" placeholder="z. B. Valéro Wohnen" value="${esc(title || s.company || '')}">
        <p class="sa-note">Einmalig ${dh(PO.PORTAL_COST)}. Danach laufen nur die Werbung und Top-Inserate, wenn du sie einschaltest.</p>
        <button class="sa-btn" id="pa-go">Seite eröffnen</button></section>`;
  }
  function startHTML(s) {
    const P = s.portal, e = IM.immoEstimate(s), free = owned(s).reduce((a, [B, o]) => { const st = IM.buildingStats(s, B, o); return a + Math.max(0, Math.round(st.planned ? (st.targetL - st.occL) * st.nL : (st.target - st.occ) * st.units)); }, 0);
    return `<section class="sa-kpis"><div class="sa-kpi"><span>Anfragen heute</span><b>${P.stats.today.inq}</b><small>${fmt(P.stats.inq)} insgesamt</small></div><div class="sa-kpi"><span>Einzüge heute</span><b>${P.stats.today.moved}</b><small>${fmt(P.stats.moved)} insgesamt</small></div>
        <div class="sa-kpi"><span>Vermietet</span><b>${Math.round(e.occ * 100)} %</b><small>${free} Wohnungen frei</small></div><div class="sa-kpi"><span>Bewertung</span><b>${P.rating.toFixed(1).replace('.', ',')}</b><small>${stars(P.rating)}</small></div>
        <div class="sa-kpi"><span>Aufrufe</span><b>${short(P.stats.views)}</b><small>alle Inserate</small></div><div class="sa-kpi"><span>Mieter-Zuverlässigkeit</span><b>${Math.round(P.score)}</b><small>Mietausfall ${(PO.rentLoss(s) * 100).toFixed(1).replace('.', ',')} %</small></div></section>
      <section class="sa-card"><div class="sa-row"><b>Kosten pro Tag</b><b>${dh(PO.adCost(P) + PO.topCost(s))}</b></div><p class="sa-note">Werbung ${dh(PO.adCost(P))} · Top-Inserate ${dh(PO.topCost(s))}</p></section>
      <section class="sa-card"><div class="sa-row"><b>Neue Bewerber</b><button class="sa-link" data-go="bewerber">Alle</button></div>${P.apps.slice(0, 3).map((a) => appRow(s, a)).join('') || '<p class="sa-muted">Gerade keine offenen Bewerbungen.</p>'}</section>
      <section class="sa-card"><div class="sa-row"><b>Neueste Bewertungen</b></div>${P.reviews.slice(0, 3).map(reviewRow).join('') || '<p class="sa-muted">Bewertungen schreiben die Gäste deiner Ferienwohnungen.</p>'}</section>`;
  }
  function listHTML(s) {
    const P = s.portal, L = owned(s).sort((a, b) => (b[1].mods?.length ?? 0) - (a[1].mods?.length ?? 0));
    if (!L.length) return '<section class="sa-card"><p class="sa-muted">Noch keine Häuser. Kaufe in der Stadt ein Haus – es wird hier automatisch inseriert.</p></section>';
    return L.map(([B, o]) => { const st = IM.buildingStats(s, B, o), free = Math.max(0, Math.round(st.planned ? (st.targetL - st.occL) * st.nL : (st.target - st.occ) * st.units)), monthly = st.rentMonth;
      return `<section class="sa-card pa-ad">${photo(B, o)}<div class="pa-ad-in"><div class="sa-row"><b>${esc(PO.titleOf(s, B))}</b>${P.top[B.id] ? '<span class="sa-pill st-done">TOP</span>' : ''}</div>
        <span class="sa-muted">${esc(o.pname ?? `${B.street} ${B.nr}`)} · ${st.units} Einheiten · ${st.planned ? 'gemischt' : P.ferien[B.id] ? 'Ferienwohnung' : IM.IMMO_USES[o.use].name}</span>
        ${st.planned ? `<div class="pa-units">${IM.apartments(s, B, o).map((a) => `<span class="pa-unit ${a.tenant ? '' : 'free'} ${a.busy ? 'busy' : ''}"><b>${esc(a.name)}</b> ${PL.UNIT_TYPES[a.t]?.short ?? ''}${a.c ? ` · ${PL.CLASSES[a.c].name}` : ''} · ${a.busy ? 'Umbau' : a.tenant ? (a.ferien ? 'gebucht' : 'vermietet') : 'frei'} · ${short(a.rent)}${a.ferien ? ' (Monat)' : ''}</span>`).join('')}</div>` : ''}
        <div class="pa-feat">${PO.features(o).map((f) => `<i>${f}</i>`).join('')}</div>
        <div class="sa-row"><span class="sa-muted">${o.work ? 'Baustelle – noch nicht buchbar' : `${Math.round(st.occ * 100)} % vermietet · ${free} frei`}</span><b>${short(monthly)} DH/Monat je Wohnung</b></div>
        <div class="sa-chips"><button data-top="${B.id}">${P.top[B.id] ? 'Top beenden' : `Top-Inserat · ${short(B.price * PO.TOP_FEE)}/Tag`}</button><button data-ren="${B.id}">Titel ändern</button><button data-fly="${B.id}">Auf Karte</button></div></div></section>`; }).join('');
  }
  function appRow(s, a) {
    const B = IM.immoById(a.b), c = a.score >= 70 ? 'st-done' : a.score >= 45 ? 'st-wait' : 'st-new';
    return `<div class="sa-order"><div class="sa-thumb">${icon('personal', 26)}</div><div class="sa-grow"><b>${esc(a.name)}</b><span>${esc(a.job)} · verdient ${short(a.income)} DH/Monat · ${a.ul ? esc(a.ul) : a.pent ? 'Penthouse' : 'Wohnung'} in ${esc(IM.immoOf(s).b[a.b]?.pname ?? `${B?.street ?? ''} ${B?.nr ?? ''}`)}${a.rent ? ` · Miete ${short(a.rent)} DH` : ''}</span>${a.ok === false ? '<span style="color:#c0392b;font-weight:600">Miete mehr als ein Drittel vom Einkommen – riskant</span>' : a.rent ? '<span style="color:#2e8b57;font-weight:600">Kann sich die Miete leisten</span>' : ''}</div>
      <div class="sa-right"><span class="sa-pill ${c}">Zuverlässig ${a.score}</span><div class="sa-chips"><button data-acc="${a.id}">Annehmen</button><button data-rej="${a.id}">Absagen</button></div></div></div>`;
  }
  function appsHTML(s) {
    const P = s.portal;
    return `<section class="sa-card"><div class="sa-toggle"><div class="sa-row"><div><b>Automatisch annehmen</b><span class="sa-muted">Bewerber ab dieser Zuverlässigkeit ziehen von selbst ein.</span></div><label class="sa-switch"><input type="checkbox" id="pa-auto" ${P.auto ? 'checked' : ''}><i></i></label></div>
        ${P.auto ? `<div class="sa-row"><span class="sa-muted">ab ${P.autoMin}</span></div><input type="range" min="20" max="90" step="1" value="${P.autoMin}" id="pa-min" style="--p:${(P.autoMin - 20) / 70 * 100}%">` : ''}</div>
        <p class="sa-note">Zuverlässige Mieter zahlen pünktlich. Wackelige Mieter bringen gelegentlich Mietausfall. Offene Bewerbungen verfallen nach einem Tag.</p></section>
      <section class="sa-card">${P.apps.map((a) => appRow(s, a)).join('') || '<p class="sa-muted">Gerade keine offenen Bewerbungen. Mehr Werbung oder Top-Inserate bringen mehr Anfragen – aber nur, wenn Wohnungen frei sind.</p>'}</section>`;
  }
  function reviewRow(r) { const B = IM.immoById(r.b); return `<div class="sa-review"><div class="sa-row"><b>${esc(r.name)}</b>${stars(r.stars)}</div><span>„${esc(r.text)}“ · ${esc(B?.street ?? '')} · Tag ${r.day}</span></div>`; }
  /** Buchungskalender: 30 Nächte des laufenden Monats, Farbe = Anteil gebuchter Wohnungen */
  function calHTML(s, B, o, mini = false) {
    const F = PO.ferOf(s, B.id), st0 = IM.buildingStats(s, B, o), U = Math.max(1, st0.planned ? st0.nF : st0.units), cur = PO.curNight(s);
    const cells = Array.from({ length: 30 }, (_, n) => { const v = (F.cal[n] ?? 0) / U, full = v >= 0.999; return `<i class="${n < cur ? 'past' : ''} ${n === cur ? 'now' : ''} ${full ? 'full' : ''}" style="--v:${v.toFixed(2)}" title="${n + 1}. ${PO.monthName(s)}: ${F.cal[n] ?? 0} von ${U} gebucht">${mini ? '' : n + 1}</i>`; }).join('');
    return `<div class="pa-cal ${mini ? 'mini' : ''}">${cells}</div>`;
  }
  function ferienHTML(s) {
    const P = s.portal, L = owned(s).filter(([, o]) => o.use === 'wohnen'), F = L.filter(([B]) => P.ferien[B.id]);
    const st = F.map(([B, o]) => [B, o, IM.buildingStats(s, B, o)]), inc = st.reduce((a, x) => a + x[2].income, 0), units = st.reduce((a, x) => a + x[2].units, 0), occ = units ? st.reduce((a, x) => a + x[2].occ * x[2].units, 0) / units : 0;
    const avgN = st.length ? st.reduce((a, x) => a + x[2].night, 0) / st.length : 0;
    return `<section class="sa-kpis"><div class="sa-kpi"><span>Ferienhäuser</span><b>${F.length}</b><small>${units} Wohnungen</small></div><div class="sa-kpi"><span>Belegt im ${PO.monthName(s)}</span><b>${Math.round(occ * 100)} %</b><small>${fmt(P.stats.book ?? 0)} Buchungen insgesamt</small></div>
        <div class="sa-kpi"><span>Einnahmen/Monat</span><b>${short(inc)}</b><small>DH</small></div><div class="sa-kpi"><span>Ø pro Nacht</span><b>${short(avgN)}</b><small>DH je Wohnung</small></div></section>
      ${st.map(([B, o, x]) => { const R = PO.houseRating(s, B.id), pf = PO.ferOf(s, B.id).pf, rv = P.reviews.filter((r) => r.b === B.id).slice(0, 3);
        return `<section class="sa-card pa-fer">${photo(B, o)}<div class="pa-ad-in"><div class="sa-row"><b>${esc(PO.titleOf(s, B))}</b><span>${stars(R.avg)} <small class="sa-muted">${R.n ? `${R.avg.toFixed(1).replace('.', ',')} (${R.n})` : 'neu'}</small></span></div>
          <span class="sa-muted">${esc(B.street)} ${B.nr} · ${x.units} Wohnungen · ${PO.features(o).slice(2, 6).join(' · ') || 'Altbau mit Charme'}</span>
          <div class="sa-row"><span class="sa-muted">Preis pro Nacht <small>(empfohlen ${short(x.nightRef)})</small></span><b>${dh(x.night)}</b></div>
          <input type="range" min="50" max="200" step="5" value="${pf}" data-npf="${B.id}" style="--p:${(pf - 50) / 150 * 100}%">
          <div class="sa-row"><b>${PO.monthName(s)}</b><span class="sa-muted">${Math.round(x.occ * 100)} % belegt · ${short(x.income)} DH im Monat</span></div>${calHTML(s, B, o)}
          ${rv.map(reviewRow).join('')}</div></section>`; }).join('')}
      <section class="sa-card"><b>Häuser als Ferienwohnung anbieten</b><p class="sa-note">Gäste buchen Nacht für Nacht über deine Seite. Ein Spieltag ist ein Monat: Der Kalender füllt sich im Lauf des Tages. Teurer Preis = weniger Buchungen. Mehr Abnutzung (Instandhaltung ×1,6), dafür oft mehr Einnahmen als feste Mieter.</p>
        ${L.map(([B, o]) => `<div class="sa-toggle"><div class="sa-row"><div><b>${esc(B.street)} ${B.nr}</b><span class="sa-muted">${IM.IMMO_LEVELS[IM.levelOf(o)].name} · Qualität ${IM.buildingStats(s, B, o).quality}</span></div><label class="sa-switch"><input type="checkbox" data-fer="${B.id}" ${P.ferien[B.id] ? 'checked' : ''}><i></i></label></div></div>`).join('') || '<p class="sa-muted">Nur reine Wohnhäuser können Ferienwohnungen werden.</p>'}</section>
      <section class="sa-card"><div class="sa-row"><b>Gästebewertungen</b><span>${stars(P.rating)} ${P.rating.toFixed(1).replace('.', ',')}</span></div>${P.reviews.slice(0, 8).map(reviewRow).join('') || '<p class="sa-muted">Noch keine Bewertungen.</p>'}</section>`;
  }
  function adHTML(s) {
    const P = s.portal, mk = PO.marketing(P);
    return `<section class="sa-card"><div class="sa-row"><b>Werbekanäle</b><b>${dh(PO.adCost(P))}/Tag</b></div>
        <p class="sa-note">Mehr Werbung bringt mehr Anfragen und mehr Mieter, die auch eine höhere Miete zahlen. Wirkung jetzt: <b>${Math.round(mk * 100)} %</b></p>
        ${Object.entries(PO.P_CHANNELS).map(([k, c]) => { const v = P.ch[k] ?? 0; return `<div class="sa-chan"><div class="sa-row"><div><b>${c.name}</b><span class="sa-muted">${c.text}</span></div><div class="sa-right"><b>${dh(c.max * Math.pow(v / 100, 2))}</b></div></div>
          <input type="range" min="0" max="100" step="1" value="${v}" data-ch="${k}" style="--p:${v}%"></div>`; }).join('')}</section>`;
  }
  function siteEdHTML(s) {
    const st = s.portal.site;
    return `<section class="sa-card"><label class="sa-lab">Name</label><input class="sa-in" id="pa-stitle" maxlength="26" value="${esc(st.title)}"><label class="sa-lab">Spruch</label><input class="sa-in" id="pa-slogan" maxlength="40" value="${esc(st.slogan)}">
        <label class="sa-lab">Design</label><div class="sa-themes">${Object.entries(PO.P_THEMES).map(([k, t]) => `<button class="sa-theme ${st.theme === k ? 'on' : ''}" data-theme="${k}" style="background:${t.bg};color:${t.text}"><i style="background:${t.card}"></i><i style="background:${t.card}"></i>${t.name}</button>`).join('')}</div>
        <label class="sa-lab">Farbe</label><div class="sa-colors">${PO.P_COLORS.map((c, i) => `<button class="${st.color === i ? 'on' : ''}" data-col="${i}" style="background:${c}"></button>`).join('')}</div></section>
      <section class="sa-card"><label class="sa-lab">Bausteine der Startseite</label>${Object.entries(PO.P_BLOCKS).map(([k, n]) => `<div class="sa-toggle"><div class="sa-row"><b>${n}</b><label class="sa-switch"><input type="checkbox" data-blk="${k}" ${st.blocks.includes(k) ? 'checked' : ''}><i></i></label></div></div>`).join('')}
        <button class="sa-btn" id="pa-preview">Vorschau ansehen</button></section>`;
  }
  /** Die eigene Webseite (Vorschau im Handy-Rahmen) */
  function siteHTML(s) {
    const P = s.portal, st = P.site, t = PO.P_THEMES[st.theme] ?? PO.P_THEMES.hell, c = col(P), L = owned(s);
    $('pa-url').textContent = st.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const card = (B, o) => { const ss = IM.buildingStats(s, B, o); return `<div class="ps-card" style="background:${t.card}">${photo(B, o, 'ps-img')}<b>${esc(PO.titleOf(s, B))}</b><span style="color:${t.muted}">${esc(B.street)} ${B.nr} · ${Math.max(0, Math.round((ss.target - ss.occ) * ss.units))} frei</span></div>`; };
    const blocks = {
      hero: `<div class="ps-hero" style="background:${c}"><h1>${esc(st.title)}</h1><p>${esc(st.slogan)}</p></div>`,
      listings: `<h2>Wohnungen</h2><div class="ps-grid">${L.filter(([B]) => !P.ferien[B.id]).slice(0, 6).map(([B, o]) => card(B, o)).join('') || '<p>Bald verfügbar.</p>'}</div>`,
      ferien: `<h2>Ferienwohnungen buchen</h2>${L.filter(([B]) => P.ferien[B.id]).slice(0, 4).map(([B, o]) => { const x = IM.buildingStats(s, B, o), R = PO.houseRating(s, B.id), F = PO.ferOf(s, B.id), free = F.cal.slice(PO.curNight(s)).filter((n) => n < x.units).length;
        return `<div class="ps-book" style="background:${t.card}">${photo(B, o, 'ps-img')}<div class="ps-bk"><b>${esc(PO.titleOf(s, B))}</b><span style="color:${t.muted}">${esc(B.street)} · ${stars(R.avg)} ${R.n ? `(${R.n})` : ''}</span>
          <div class="ps-price"><b>${dh(x.night)}</b> <span style="color:${t.muted}">pro Nacht</span></div>${calHTML(s, B, o, true)}<span style="color:${t.muted}">${free} Nächte frei im ${PO.monthName(s)}</span><button style="background:${c}">Jetzt buchen</button></div></div>`; }).join('') || '<p>Noch keine.</p>'}`,
      reviews: `<h2>Bewertungen ${stars(P.rating)}</h2>${P.reviews.slice(0, 3).map((r) => `<p style="background:${t.card}" class="ps-rev">„${esc(r.text)}“ – ${esc(r.name)}</p>`).join('') || '<p>Noch keine Bewertungen.</p>'}`,
      about: `<h2>Über uns</h2><p>Wir vermieten ${L.length} Häuser in Saint-Valéry – frisch renoviert, mit Herz für den Altbau.</p>`,
      contact: `<h2>Kontakt</h2><p>Anfragen direkt über ${PO.PORTAL_NAME}.</p>`,
    };
    return `<div class="ps" style="background:${t.bg};color:${t.text};--pc:${c}">${st.blocks.map((k) => blocks[k] ?? '').join('')}</div>`;
  }

  function bind(s) {
    const act = (r) => { if (r && !r.ok && r.why) api.toast(r.why, 'bad'); api.changed(); render(); };
    $('pa-title')?.addEventListener('input', (e) => { title = e.target.value; });
    $('pa-go')?.addEventListener('click', () => { const r = PO.openPortal(s, ($('pa-title').value || '').trim()); if (r.ok) { api.buildSound?.(); tab = 'start'; } act(r); });
    body.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.go; render(); }));
    body.querySelectorAll('[data-top]').forEach((b) => b.addEventListener('click', () => act(PO.toggleTop(s, b.dataset.top))));
    body.querySelectorAll('[data-ren]').forEach((b) => b.addEventListener('click', () => { const B = IM.immoById(b.dataset.ren), t = prompt('Titel des Inserats', PO.titleOf(s, B)); if (t != null) { PO.setTitle(s, B.id, t.trim()); act(); } }));
    body.querySelectorAll('[data-fly]').forEach((b) => b.addEventListener('click', () => { close(); api.select({ kind: 'immo', id: b.dataset.fly }, true); }));
    body.querySelectorAll('[data-acc]').forEach((b) => b.addEventListener('click', () => { const r = PO.acceptApp(s, +b.dataset.acc); if (r.ok) api.toast(`${r.a.name} zieht ein.`, 'good'); act(r); }));
    body.querySelectorAll('[data-rej]').forEach((b) => b.addEventListener('click', () => act(PO.rejectApp(s, +b.dataset.rej))));
    $('pa-auto')?.addEventListener('change', (e) => act(PO.setAuto(s, e.target.checked)));
    $('pa-min')?.addEventListener('input', (e) => { PO.setAuto(s, null, +e.target.value); e.target.style.setProperty('--p', `${(e.target.value - 20) / 70 * 100}%`); });
    body.querySelectorAll('[data-npf]').forEach((inp) => inp.addEventListener('input', () => { PO.setNightPrice(s, inp.dataset.npf, +inp.value); inp.style.setProperty('--p', `${(inp.value - 50) / 150 * 100}%`); }));
    body.querySelectorAll('[data-fer]').forEach((c) => c.addEventListener('change', () => act(PO.toggleFerien(s, c.dataset.fer))));
    body.querySelectorAll('[data-ch]').forEach((inp) => inp.addEventListener('input', () => { PO.setChannel(s, inp.dataset.ch, +inp.value); inp.style.setProperty('--p', `${inp.value}%`); }));
    body.querySelectorAll('[data-theme]').forEach((b) => b.addEventListener('click', () => { s.portal.site.theme = b.dataset.theme; act(); }));
    body.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => { s.portal.site.color = +b.dataset.col; act(); }));
    body.querySelectorAll('[data-blk]').forEach((c) => c.addEventListener('change', () => { const st = s.portal.site; st.blocks = c.checked ? [...st.blocks, c.dataset.blk] : st.blocks.filter((k) => k !== c.dataset.blk); act(); }));
    $('pa-stitle')?.addEventListener('change', (e) => { s.portal.site.title = e.target.value.slice(0, 26) || s.portal.site.title; act(); });
    $('pa-slogan')?.addEventListener('change', (e) => { s.portal.site.slogan = e.target.value.slice(0, 40); act(); });
    $('pa-preview')?.addEventListener('click', () => $('pa-view').click());
  }
  return { open, close, render, get isOpen() { return isOpen(); } };
}
