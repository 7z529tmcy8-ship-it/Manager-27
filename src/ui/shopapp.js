// Shop-App: Vollbild-Verwaltung des Online-Shops im Stil eines Shop-Baukastens (Dashboard, Produkte, Bestellungen,
// Marketing, Einstellungen, Vorschau). Das Spiel läuft dabei weiter.

import * as SH from '../sim/shop.js';
import { strainIcon, icon } from './icons.js';
import { strainOf, VZ_LEVELS, vzLevels, vzCap, vzCost } from '../sim/data.js';
import * as E from '../sim/economy.js';
import { siteHTML, siteLogo, createBrowser } from './shopsite.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('de-DE');
const dh = (n) => `${fmt(n)} DH`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stars = (r) => { const f = Math.round(r); return `<span class="stars">${'★'.repeat(f)}<i>${'★'.repeat(5 - f)}</i></span>`; };
const STATUS = { neu: ['Neu', 'st-new'], wartet: ['Wartet auf Ware', 'st-wait'], verpackt: ['Verpackt', 'st-pack'], verschickt: ['Unterwegs', 'st-ship'], zugestellt: ['Zugestellt', 'st-done'] };
const prodIcon = (id, size) => (id === SH.HASCH ? icon('crate', size) : SH.isHash(id) ? `<span class="hl-ico" style="--hc:#${(SH.hashLineOf(id)?.color ?? 0x8a6440).toString(16).padStart(6, '0')}">${icon('crate', size)}</span>` : strainIcon(strainOf(id), size));

export function createShopApp(api) {
  const root = document.createElement('div');
  root.id = 'shopapp'; root.className = 'hidden';
  root.innerHTML = `<header class="sa-head"><div class="sa-logo" id="sa-logo"></div><div class="sa-title"><b id="sa-name"></b><span id="sa-sub"></span></div>
      <button class="sa-view" id="sa-view">Shop ansehen</button><button class="sa-x" id="sa-x" aria-label="Schließen">×</button></header>
    <main id="sa-body"></main>
    <nav class="sa-nav">${[['start', 'Start'], ['produkte', 'Waren'], ['bestellungen', 'Aufträge'], ['seite', 'Seite'], ['marketing', 'Werbung'], ['statistik', 'Zahlen'], ['einstellungen', 'Optionen']].map(([k, l]) => `<button data-sa="${k}">${l}</button>`).join('')}</nav>
`;
  document.getElementById('app').appendChild(root);
  const body = $('sa-body');
  let tab = 'start', ordFilter = 'alle', busy = false, seenOrder = 0, bSel = [], bDisc = 10;
  const setup = { name: '', mode: 'darknet', theme: 'dark', color: 0 };

  $('sa-x').onclick = close;
  const browser = createBrowser(api);
  $('sa-view').onclick = () => browser.open();
  root.querySelectorAll('[data-sa]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.sa; body.scrollTop = 0; render(); }));
  // Während man an Reglern zieht oder tippt, nicht neu zeichnen
  body.addEventListener('pointerdown', (e) => { if (e.target.closest('input')) busy = true; });
  addEventListener('pointerup', () => { if (busy) { busy = false; render(); } });

  function open() { root.classList.remove('hidden'); render(); }
  function close() { root.classList.add('hidden'); browser.close(); }
  const isOpen = () => !root.classList.contains('hidden');

  function head(s) {
    const sh = SH.ensureShop(s), col = SH.COLORS[sh.color] ?? SH.COLORS[0];
    $('sa-logo').innerHTML = siteLogo(sh, 36);
    $('sa-name').textContent = sh.open ? sh.name : 'Online-Shop';
    $('sa-sub').innerHTML = sh.open ? `<i class="dot"></i>${SH.MODES[sh.mode].name} · <span class="stars">★</span> ${sh.rating.toFixed(1).replace('.', ',')}` : 'Noch nicht eröffnet';
    $('sa-view').style.display = sh.open ? '' : 'none';
    root.querySelector('.sa-nav').style.display = sh.open ? '' : 'none';
    root.querySelectorAll('[data-sa]').forEach((b) => b.classList.toggle('on', b.dataset.sa === tab));
    root.style.setProperty('--sa-acc', col);
  }

  function render() {
    if (!isOpen() || busy) return;
    const s = api.s, sh = SH.ensureShop(s);
    head(s);
    const top = body.scrollTop;
    body.innerHTML = !sh.open ? setupHTML(s) : { start: startHTML, produkte: prodHTML, bestellungen: ordHTML, marketing: mktHTML, statistik: statHTML, einstellungen: setHTML, seite: siteEdHTML }[tab](s);
    bind(s); body.scrollTop = top;
    if (tab === 'start' && sh.open) chart(s);
    if (tab === 'statistik' && sh.open) statCharts(s);
    if (tab === 'bestellungen') seenOrder = sh.nextOrder - 1;
  }

  // ---------- Eröffnen ----------
  function setupHTML(s) {
    const modeCard = (k) => `<button class="sa-opt ${setup.mode === k ? 'on' : ''}" data-set="mode:${k}"><b>${SH.MODES[k].name}</b><span>${SH.MODES[k].text}</span></button>`;
    return `<section class="sa-card sa-hero"><h2>Eröffne deinen Online-Shop</h2><p>Verkaufe deine Sorten direkt an Kunden – mit eigenen Preisen, Versand, Werbung und Bewertungen. Zusätzlich zu den Händlern.</p></section>
      <section class="sa-card"><label class="sa-lab">Name des Shops</label><input class="sa-in" id="su-name" maxlength="22" placeholder="z. B. Rif Garden" value="${esc(setup.name || (s.company ? `${s.company} Shop` : ''))}">
        <label class="sa-lab">Art des Shops</label><div class="sa-opts">${modeCard('darknet')}${modeCard('tarn')}</div>
        <label class="sa-lab">Design</label><div class="sa-themes">${Object.entries(SH.THEMES).map(([k, t]) => `<button class="sa-theme ${setup.theme === k ? 'on' : ''}" data-set="theme:${k}" style="background:${t.bg};color:${t.text}"><i style="background:${t.card}"></i><i style="background:${t.card}"></i>${t.name}</button>`).join('')}</div>
        <label class="sa-lab">Markenfarbe</label><div class="sa-colors">${SH.COLORS.map((c, i) => `<button class="${setup.color === i ? 'on' : ''}" data-set="color:${i}" style="background:${c}" aria-label="Farbe ${i + 1}"></button>`).join('')}</div>
        <button class="sa-btn wide" id="su-go">Shop eröffnen · ${dh(SH.SHOP_COST)}</button></section>`;
  }

  // ---------- Start ----------
  function startHTML(s) {
    const sh = s.shop, e = SH.shopEstimate(s), y = sh.days.at(-1);
    const kpi = (l, v, sub) => `<div class="sa-kpi"><span>${l}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    const open = sh.orders.filter((o) => o.status === 'neu' || o.status === 'wartet' || o.status === 'verpackt').length;
    return `<section class="sa-kpis">
        ${kpi('Umsatz heute', dh(sh.today.revenue), y ? `gestern ${dh(y.revenue)}` : '')}${kpi('Bestellungen', fmt(sh.today.orders), `${open} offen`)}
        ${kpi('Besucher', fmt(sh.today.visitors), `~${fmt(e.visitors)} pro Tag`)}${kpi('Conversion', `${(e.conv * 100).toFixed(1).replace('.', ',')} %`, 'Besucher → Kauf')}</section>
      ${e.orders > e.capacity ? `<section class="sa-card sa-alert"><b>Versand überlastet</b><span>Es kommen mehr Bestellungen (${fmt(e.orders)}/Tag) als du verpacken kannst (${fmt(e.capacity)}/Tag). Versandhaus ausbauen, mehr Personal oder Preise erhöhen.</span></section>` : ''}
      <section class="sa-card"><div class="sa-row"><b>Umsatz der letzten Tage</b><span class="sa-muted">${sh.days.length} Tage</span></div><canvas id="sa-chart"></canvas></section>
      <section class="sa-card"><div class="sa-row"><b>Neueste Bestellungen</b><button class="sa-link" data-go="bestellungen">Alle</button></div>${sh.orders.slice(0, 5).map(orderRow).join('') || '<p class="sa-muted">Noch keine Bestellungen – stelle Produkte online und mach Werbung.</p>'}</section>
      <section class="sa-card sa-grid2">
        <div><span class="sa-muted">Gewinn pro Tag (geschätzt)</span><b class="${e.profit >= 0 ? 'pos' : 'neg'}">${e.profit >= 0 ? '+' : '−'}${dh(Math.abs(e.profit))}</b></div>
        <div><span class="sa-muted">Versand pro Tag</span><b>${fmt(Math.min(e.orders, e.capacity))} / ${fmt(e.capacity)}</b></div>
        <div><span class="sa-muted">Shop-Lager (reserviert)</span><b>${fmt(Math.min(s.inventory, s.upgrades ? (sh.stockPct ?? 25) * 0.01 * capOf(s) : 0))} kg</b></div>
        <div><span class="sa-muted">Spuren (Aufmerksamkeit)</span><b class="${e.attn > 1.5 ? 'neg' : ''}">+${e.attn.toFixed(1).replace('.', ',')}/Tag</b></div></section>`;
  }
  const capOf = (s) => [240, 480, 850, 1400][s.upgrades.lager] ?? 240;
  function orderRow(o) {
    const [l, c] = STATUS[o.status] ?? ['?', ''];
    return `<div class="sa-order"><div class="sa-thumb">${prodIcon(o.product, 30)}</div><div class="sa-grow"><b>#${1000 + o.id} · ${esc(o.who)}${o.repeat ? ' <em>Stammkunde</em>' : ''}</b><span>${o.bundle ? `Bundle „${esc(o.bundle)}“ · ${o.grams} g` : o.sampler ? 'Probierpaket · 3 × 10 g' : `${o.grams} g ${esc(SH.productName(o.product))}`} · ${SH.SHIPPING[o.ship].name}</span></div><div class="sa-right"><b>${dh(o.total)}</b><span class="sa-pill ${c}">${l}</span></div></div>`;
  }
  function chart(s) {
    const c = $('sa-chart'); if (!c) return;
    const d = s.shop.days, dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
    c.width = w * dpr; c.height = h * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr);
    const col = getComputedStyle(root).getPropertyValue('--sa-acc').trim() || '#ff5a3c';
    if (d.length < 2) { g.fillStyle = '#8a93a8'; g.font = '12px system-ui'; g.fillText('Daten nach dem ersten vollen Tag.', 10, h / 2); return; }
    const max = Math.max(100, ...d.map((x) => x.revenue)), step = (w - 20) / (d.length - 1);
    g.strokeStyle = '#e3e5e8'; g.lineWidth = 1; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(10, 10 + k * (h - 30) / 3); g.lineTo(w - 10, 10 + k * (h - 30) / 3); g.stroke(); }
    const pts = d.map((x, i) => [10 + i * step, 10 + (1 - x.revenue / max) * (h - 30)]);
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineTo(pts.at(-1)[0], h - 20); g.lineTo(10, h - 20); g.closePath();
    g.fillStyle = col + '22'; g.fill();
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = col; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = '#8a93a8'; g.font = '10px system-ui'; g.fillText(`Tag ${d[0].day}`, 10, h - 5); g.fillText(`Tag ${d.at(-1).day}`, w - 50, h - 5); g.fillText(dh(max), 12, 20);
  }

  // ---------- Produkte ----------
  function prodHTML(s) {
    const ids = SH.listable(s);
    const sh = s.shop;
    const bundles = `<section class="sa-card"><div class="sa-row"><b>Bundles & Probierpakete</b><span class="sa-muted">${sh.bundles.length} / ${SH.MAX_BUNDLES}</span></div>
        <p class="sa-note">Bundles packen 2–3 Sorten zusammen (je 100 g oder 250 g) mit Rabatt. Höherer Bestellwert und mehr Käufer.</p>
        ${sh.bundles.map((B, i) => `<div class="sa-bundle"><div class="sa-thumbs">${B.items.map((it) => `<span class="sa-thumb">${prodIcon(it, 26)}</span>`).join('')}</div><div class="sa-grow"><b>${esc(B.name)}</b><span class="sa-muted">${B.items.map((it) => esc(SH.productName(it))).join(' + ')} · −${B.disc} %${B.items.every((it) => SH.productOf(s, it).online) ? '' : ' · <em class="neg">ein Produkt offline</em>'}</span></div><button class="sa-link" data-bdel="${i}">Entfernen</button></div>`).join('')}
        ${sh.bundles.length < SH.MAX_BUNDLES ? `<div class="sa-chips"><span class="sa-muted">Neues Bundle</span>${ids.map((id) => `<button class="${bSel.includes(id) ? 'on' : ''}" data-bsel="${id}">${esc(SH.productName(id))}</button>`).join('')}</div>
        <div class="sa-chips"><span class="sa-muted">Rabatt</span>${[5, 10, 15, 20].map((d) => `<button class="${bDisc === d ? 'on' : ''}" data-bdisc="${d}">−${d} %</button>`).join('')}<button class="sa-btn" data-badd ${bSel.length < 2 ? 'disabled' : ''}>Bundle anlegen</button></div>` : ''}
        <div class="sa-row sa-toggle"><div><b>Probierpaket</b><span class="sa-muted">3 × 10 g für Neukunden, fast zum Selbstkostenpreis. Jeder zweite wird Stammkunde.</span></div><label class="sa-switch"><input type="checkbox" data-tg="sampler" ${sh.sampler ? 'checked' : ''}><i></i></label></div></section>`;
    return bundles + `<p class="sa-note">Produkte sind die Sorten, die gerade auf deinen Feldern wachsen${(s.upgrades.presse ?? 0) ? ' – plus Hasch-Platten aus der Presse' : ''}. Preise gelten pro 100 g.</p>
      ${ids.map((id) => { const p = SH.productOf(s, id), ref = SH.refPrice(s, id), price = SH.salePrice(s, id);
        const pct = Math.round(p.price * 100);
        return `<section class="sa-card sa-prod ${p.online ? '' : 'off'}"><div class="sa-row"><div class="sa-thumb big">${prodIcon(id, 44)}</div><div class="sa-grow"><b>${esc(SH.productName(id))}</b><span class="sa-muted">${SH.isHash(id) ? (id === SH.HASCH ? 'Gepresst' : 'Edel-Linie der Manufaktur') : esc(strainOf(id).origin)}</span></div>
          <label class="sa-switch"><input type="checkbox" data-on="${id}" ${p.online ? 'checked' : ''}><i></i><span>${p.online ? 'Online' : 'Offline'}</span></label></div>
          <div class="sa-price"><div><span class="sa-muted">Preis pro 100 g</span><b>${dh(price)}</b></div><div><span class="sa-muted">Marktüblich</span><b class="sa-muted">${dh(ref)}</b></div></div>
          <input type="range" min="50" max="200" step="5" value="${pct}" data-pr="${id}" style="--p:${(pct - 50) / 1.5}%"><div class="sa-ends"><span>Günstig – mehr Kunden</span><span>${pct} %</span><span>Teuer – mehr Marge</span></div>
          <div class="sa-chips"><span class="sa-muted">Abzeichen</span>${Object.entries(SH.BADGES).map(([k, l]) => `<button class="${p.badge === k ? 'on' : ''}" data-badge="${id}:${k}">${l}</button>`).join('')}</div>
          <div class="sa-chips"><span class="sa-muted">Rabatt</span>${[0, 10, 20, 30].map((d) => `<button class="${p.discount === d ? 'on' : ''}" data-disc="${id}:${d}">${d ? `−${d} %` : 'Keiner'}</button>`).join('')}</div></section>`;
      }).join('')}`;
  }

  // ---------- Bestellungen ----------
  function ordHTML(s) {
    const f = { alle: () => true, offen: (o) => ['neu', 'wartet', 'verpackt'].includes(o.status), unterwegs: (o) => o.status === 'verschickt', zugestellt: (o) => o.status === 'zugestellt' }[ordFilter];
    const list = s.shop.orders.filter(f);
    return `<div class="sa-chips sa-filter">${[['alle', 'Alle'], ['offen', 'Offen'], ['unterwegs', 'Unterwegs'], ['zugestellt', 'Zugestellt']].map(([k, l]) => `<button class="${ordFilter === k ? 'on' : ''}" data-of="${k}">${l}</button>`).join('')}</div>
      <section class="sa-card">${list.map(orderRow).join('') || '<p class="sa-muted">Keine Bestellungen in dieser Ansicht.</p>'}</section>`;
  }

  // ---------- Marketing ----------
  function mktHTML(s) {
    const sh = s.shop, e = SH.shopEstimate(s);
    return `<section class="sa-card"><div class="sa-row"><b>Werbekanäle</b><b id="ad-total">${dh(e.adSpend)}/Tag</b></div>
        <p class="sa-note">Jeder Kanal hat einen eigenen Regler. Ganz rechts sind riesige Kampagnen möglich – mehr Geld bringt aber immer weniger dazu. <b id="ad-vis">~${fmt(e.visitors)} Besucher/Tag</b></p>
        ${e.adSpend > e.revenue * 0.6 && e.adSpend > 2000 ? `<p class="sa-warn">Die Werbung kostet ${e.adSpend > e.revenue ? 'mehr als der Shop einnimmt' : 'einen großen Teil vom Umsatz'}.${e.orders > e.capacity ? ' Dein Versand schafft die Bestellungen ohnehin nicht – erst das Versandhaus ausbauen.' : ''}</p>` : ''}
        ${Object.entries(SH.CHANNELS).map(([k, c]) => { const v = sh.ch[k] ?? 0; return `<div class="sa-chan"><div class="sa-row"><div><b>${c.name}</b><span class="sa-muted">${c.text}</span></div><div class="sa-right"><b data-chv="${k}">${dh(SH.chSpend(v, k))}</b><span class="sa-muted" data-chr="${k}">+${Math.round(SH.chReach(sh, k) * 100)} % Besucher</span></div></div>
          <input type="range" min="0" max="100" step="1" value="${v}" data-ch="${k}" style="--p:${v}%"></div>`; }).join('')}</section>
      <section class="sa-card"><div class="sa-row"><b>Rabattaktion</b>${sh.code ? `<span class="sa-pill st-done">${sh.code.name} aktiv · noch ${Math.ceil(sh.code.hours / 24)} T</span>` : ''}</div>
        <p class="sa-note">Ein Code für alle Kunden, 3 Tage lang. Mehr Bestellungen, weniger Marge.</p>
        <div class="sa-chips">${[10, 20, 30].map((p) => `<button data-code="${p}" ${sh.code ? 'disabled' : ''}>−${p} % · ${dh(p * 60)}</button>`).join('')}</div></section>
      <section class="sa-card"><div class="sa-row"><b>Bewertungen</b><span>${stars(sh.rating)} ${sh.rating.toFixed(1).replace('.', ',')}</span></div>
        <p class="sa-note">Gute Qualität, faire Preise und schnelle Lieferung bringen Sterne. Mehr Sterne = mehr Besucher.</p>
        ${sh.reviews.slice(0, 12).map((r) => `<div class="sa-review"><div class="sa-row"><b>${esc(r.who)}</b>${stars(r.stars)}</div><span>„${esc(r.text)}“ · ${esc(SH.productName(r.product))} · Tag ${r.day}</span></div>`).join('') || '<p class="sa-muted">Noch keine Bewertungen.</p>'}</section>`;
  }

  // ---------- Statistik ----------
  function statHTML(s) {
    const sh = s.shop, d = sh.days, e = SH.shopEstimate(s), sum = (k) => d.reduce((a, x) => a + (x[k] ?? 0), 0);
    const kpi = (l, v, sub) => `<div class="sa-kpi"><span>${l}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    const rev = sum('revenue'), spend = sum('spend'), ords = sum('orders'), vis = sum('visitors');
    const best = Object.entries(sh.sold).sort((a, b) => b[1].dh - a[1].dh).slice(0, 6), bmax = Math.max(1, ...best.map(([, v]) => v.dh));
    const chans = Object.keys(SH.CHANNELS).map((k) => [k, SH.chReach(sh, k)]), ctot = Math.max(0.0001, chans.reduce((a, [, v]) => a + v, 0) + 1);
    return `<section class="sa-kpis">${kpi(`Umsatz ${d.length} Tage`, dh(rev), `Ø ${dh(rev / Math.max(1, d.length))}/Tag`)}${kpi('Werbekosten', dh(spend), rev ? `${Math.round(spend / rev * 100)} % vom Umsatz` : '')}
        ${kpi('Conversion', `${(vis ? ords / vis * 100 : 0).toFixed(1).replace('.', ',')} %`, `${fmt(ords)} Käufe / ${fmt(vis)} Besucher`)}${kpi('Ø Bestellwert', dh(ords ? rev / ords : 0), `${fmt(sh.regulars ?? 0)} Stammkunden`)}</section>
      <section class="sa-card"><div class="sa-row"><b>Besucher und Bestellungen</b><span class="sa-muted"><i class="lg a"></i>Besucher <i class="lg b"></i>Bestellungen</span></div><canvas id="st-c1" class="sa-chart"></canvas></section>
      <section class="sa-card"><div class="sa-row"><b>Umsatz und Werbekosten</b><span class="sa-muted"><i class="lg a"></i>Umsatz <i class="lg c"></i>Werbung</span></div><canvas id="st-c2" class="sa-chart"></canvas></section>
      <section class="sa-card"><b>Bestseller</b>${best.map(([id, v]) => `<div class="sa-bar"><span>${esc(id.startsWith('bundle:') ? `Bundle ${id.slice(7)}` : SH.productName(id))}</span><i style="width:${v.dh / bmax * 100}%"></i><b>${dh(v.dh)}</b></div>`).join('') || '<p class="sa-muted">Noch keine Verkäufe.</p>'}</section>
      <section class="sa-card"><b>Woher die Besucher kommen</b>${[['Ohne Werbung', 1], ...chans.map(([k, v]) => [SH.CHANNELS[k].name, v])].map(([n, v]) => `<div class="sa-bar"><span>${n}</span><i style="width:${v / ctot * 100}%"></i><b>${Math.round(v / ctot * 100)} %</b></div>`).join('')}
        <p class="sa-note">Liefergebiet ${SH.regionOf(sh).name}: ${SH.regionOf(sh).reach ? `+${Math.round(SH.regionOf(sh).reach * 100)} % auf alle Besucher` : 'noch kein Zuschlag'}. Heute ~${fmt(e.visitors)} Besucher.</p></section>`;
  }
  function statCharts(s) {
    const d = s.shop.days, col = getComputedStyle(root).getPropertyValue('--sa-acc').trim() || '#ff5a3c';
    const draw = (id, series) => {
      const c = $(id); if (!c) return; const dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr);
      if (d.length < 2) { g.fillStyle = '#8a93a8'; g.font = '12px system-ui'; g.fillText('Daten nach dem ersten vollen Tag.', 10, h / 2); return; }
      g.strokeStyle = 'rgba(140,150,170,.25)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(10, 10 + k * (h - 30) / 3); g.lineTo(w - 10, 10 + k * (h - 30) / 3); g.stroke(); }
      const step = (w - 20) / (d.length - 1);
      const shared = Math.max(1, ...series.flatMap(([k]) => d.map((x) => x[k] ?? 0)));
      for (const [key, color, own] of series) { const max = (own ? Math.max(1, ...d.map((x) => x[key] ?? 0)) : shared) * 1.25; g.beginPath(); d.forEach((x, i) => { const px = 10 + i * step, py = 10 + (1 - (x[key] ?? 0) / max) * (h - 30); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.strokeStyle = color; g.lineWidth = 2.4; g.stroke(); }
      g.fillStyle = '#8a93a8'; g.font = '10px system-ui'; g.fillText(`Tag ${d[0].day}`, 10, h - 5); g.fillText(`Tag ${d.at(-1).day}`, w - 50, h - 5);
    };
    draw('st-c1', [['visitors', col, true], ['orders', '#3fc8a0', true]]); draw('st-c2', [['revenue', col], ['spend', '#e8b040']]);
  }

  // ---------- Einstellungen ----------
  function setHTML(s) {
    const sh = s.shop, next = SH.PACK_UP[(sh.capacity ?? 0) + 1];
    const tog = (k, l, d) => `<div class="sa-row sa-toggle"><div><b>${l}</b><span class="sa-muted">${d}</span></div><label class="sa-switch"><input type="checkbox" data-tg="${k}" ${sh[k] ? 'checked' : ''}><i></i></label></div>`;
    return `<section class="sa-card"><label class="sa-lab">Shop-Name</label><input class="sa-in" id="st-name" maxlength="22" value="${esc(sh.name)}">
        <label class="sa-lab">Art des Shops</label><div class="sa-opts">${Object.entries(SH.MODES).map(([k, m]) => `<button class="sa-opt ${sh.mode === k ? 'on' : ''}" data-mode="${k}"><b>${m.name}</b><span>${m.text}</span></button>`).join('')}</div>
        <p class="sa-note">Design, Farben und Startseite stellst du im Tab „Seite“ ein.</p></section>
      <section class="sa-card"><b>Versand</b><div class="sa-ships">${Object.entries(SH.SHIPPING).map(([k, v]) => `<button class="sa-opt ${sh.ship === k ? 'on' : ''}" data-ship="${k}"><b>${v.name}</b><span>${v.text}</span><em>${dh(v.cost)} pro Paket · ${v.days ? `${v.days} Tag${v.days > 1 ? 'e' : ''}` : 'selber Tag'}</em></button>`).join('')}</div></section>
      <section class="sa-card"><div class="sa-row"><b>Liefergebiete</b><span class="sa-muted">${SH.regionOf(sh).name}</span></div>
        <div class="sa-regions">${SH.REGIONS.map((R, i) => `<div class="${(sh.region ?? 0) >= i ? 'on' : i === (sh.region ?? 0) + 1 ? 'next' : ''}"><b>${R.name}</b><span>${i ? `+${Math.round(R.reach * 100)} % Kunden${R.days ? ` · +${R.days} Tag${R.days > 1 ? 'e' : ''} Lieferung` : ''} · +${R.ship} DH/Paket` : 'Start'}</span><small>${R.text}</small>${i === (sh.region ?? 0) + 1 ? `<button class="sa-btn" data-region>${dh(R.cost)}</button>` : ''}</div>`).join('')}</div></section>
      <section class="sa-card"><b>Sicherheit</b>${tog('crypto', 'Krypto-Zahlung', 'Weniger Spuren, 3 % Gebühren')}${sh.server ? '<div class="sa-row sa-toggle"><div><b>Verschlüsselung</b><span class="sa-muted">Läuft über deinen eigenen Server – kostenlos</span></div><span class="sa-ok">Aktiv</span></div>' : tog('vpn', 'Verschlüsselung', 'Weniger Spuren, 180 DH pro Tag')}
        <div class="sa-row" style="margin-top:8px"><div><b>Eigener Server</b><span class="sa-muted">${sh.server ? 'Läuft im Keller. Keine Grundgebühr, Verschlüsselung gratis.' : 'Einmal kaufen: Grundgebühr (60 DH/Tag) und Verschlüsselung (180 DH/Tag) fallen weg.'}</span></div>${sh.server ? '<span class="sa-ok">Gekauft</span>' : `<button class="sa-btn" data-server>${dh(SH.SERVER_COST)}</button>`}</div></section>
      <section class="sa-card"><div class="sa-row"><div><b>Stammkunden-Programm</b><span class="sa-muted">${(sh.loyalty ?? 0) ? `${SH.LOYALTY[sh.loyalty].name} · ${sh.regulars ?? 0} Stammkunden` : 'Treue Kunden kommen öfter wieder und kaufen mehr.'}</span></div>${SH.LOYALTY[(sh.loyalty ?? 0) + 1] ? `<button class="sa-btn" data-loyal>${SH.LOYALTY[(sh.loyalty ?? 0) + 1].name} · ${dh(SH.LOYALTY[(sh.loyalty ?? 0) + 1].cost)}</button>` : '<span class="sa-ok">Max.</span>'}</div>
        <div class="sa-tiers">${SH.LOYALTY.slice(1).map((l, i) => `<div class="${(sh.loyalty ?? 0) > i ? 'on' : ''}"><b>${l.name}</b><span>+${Math.round(l.rep * 100)} % Wiederkehrer · +${Math.round(l.conv * 100)} % Käufe · Stammkunden kaufen ${l.big >= 0.75 ? 'doppelt' : l.big >= 0.5 ? '1,5×' : 'etwas'} so viel</span></div>`).join('')}</div></section>
      <section class="sa-card"><div class="sa-row"><b>Lager-Reserve für den Shop</b><b>${sh.stockPct ?? 25} %</b></div>
        <input type="range" min="0" max="80" step="5" value="${sh.stockPct ?? 25}" data-stock style="--p:${(sh.stockPct ?? 25) / 0.8}%">
        <p class="sa-note">So viel vom Lager bekommen die Händler nicht – es bleibt für Online-Bestellungen.</p></section>
      <section class="sa-card"><div class="sa-row"><div><b>Versandhaus</b><span class="sa-muted">Stufe ${sh.capacity ?? 0} von ${SH.PACK_UP.length - 1} · ${SH.capacity(s)} Pakete pro Tag</span></div>${next ? `<button class="sa-btn" data-pack>Ausbauen · ${dh(next.cost)}</button>` : '<span class="sa-ok">Max.</span>'}</div>
        <div class="sa-pack"><i style="width:${(sh.capacity ?? 0) / (SH.PACK_UP.length - 1) * 100}%"></i></div>
        ${next ? `<p class="sa-note">Nächste Stufe: <b>${next.name}</b> · +${next.cap - (SH.PACK_UP[sh.capacity ?? 0].cap ?? 0)} Pakete pro Tag<br>${SH.PACK_TEXT[(sh.capacity ?? 0) + 1] ?? ''}</p>` : '<p class="sa-note">Dein Fracht-Hub ist voll ausgebaut.</p>'}</section>
      <section class="sa-card"><div class="sa-row"><div><b>Versandzentrum am Kartenrand</b><span class="sa-muted">${(s.vz?.level ?? 0) ? `Stufe ${s.vz.level} von ${VZ_LEVELS.length} · +${vzCap(s).toLocaleString('de-DE')} Pakete pro Tag` : 'Riesige Halle mit eigener Zufahrt – für großes Werbebudget'}</span></div>${VZ_LEVELS[s.vz?.level ?? 0] ? `<button class="sa-btn" data-vz>${(s.vz?.level ?? 0) ? 'Ausbauen' : 'Bauen'} · ${dh(vzCost(s, s.vz?.level ?? 0))}</button>` : '<span class="sa-ok">Max.</span>'}</div>
        <div class="sa-pack"><i style="width:${(s.vz?.level ?? 0) / VZ_LEVELS.length * 100}%"></i></div>
        <p class="sa-note">${VZ_LEVELS[s.vz?.level ?? 0] ? `Nächste Stufe: <b>${vzLevels(s)[s.vz?.level ?? 0].name}</b> · +${VZ_LEVELS[s.vz?.level ?? 0].cap.toLocaleString('de-DE')} Pakete pro Tag` : 'Mega-Verteilzentrum fertig.'} · <a href="#" data-vzshow>Auf der Karte zeigen</a></p></section>`;
  }

  // ---------- Webseiten-Baukasten ----------
  function siteEdHTML(s) {
    const sh = s.shop, st = SH.ensureSite(sh), free = Object.keys(SH.SITE_BLOCKS).filter((k) => !st.blocks.includes(k));
    const opt = (key, obj, cur) => Object.entries(obj).map(([k, v]) => `<button class="${cur === k ? 'on' : ''}" data-site="${key}:${k}"${key === 'font' ? ` style="font-family:${v.css}"` : ''}>${v.name}</button>`).join('');
    return `<section class="sa-card"><div class="sa-row"><b>Startseite</b><span class="sa-muted">${st.blocks.length} / ${SH.MAX_BLOCKS} Blöcke</span></div>
        <p class="sa-note">Reihenfolge mit den Pfeilen ändern. Die Produktliste bleibt immer drin.</p>
        <div class="sa-blocks">${st.blocks.map((k, i) => `<div class="sa-block"><span class="sa-bnum">${i + 1}</span><div class="sa-grow"><b>${SH.SITE_BLOCKS[k].name}</b><span class="sa-muted">${SH.SITE_BLOCKS[k].text}</span>
          ${k === 'hero' ? `<input class="sa-in" data-stext="hero" maxlength="44" placeholder="Dein Spruch im Banner" value="${esc(st.hero)}">` : ''}${k === 'about' ? `<textarea class="sa-in" data-stext="about" maxlength="220" rows="3" placeholder="Erzähl etwas über deinen Shop">${esc(st.about)}</textarea>` : ''}</div>
          <div class="sa-bctl"><button data-bmove="${k}:-1" ${i ? '' : 'disabled'} aria-label="Nach oben">▲</button><button data-bmove="${k}:1" ${i < st.blocks.length - 1 ? '' : 'disabled'} aria-label="Nach unten">▼</button>${SH.SITE_BLOCKS[k].fixed ? '' : `<button data-bdelb="${k}" aria-label="Entfernen">×</button>`}</div></div>`).join('')}</div>
        ${free.length ? `<label class="sa-lab">Block hinzufügen</label><div class="sa-chips">${free.map((k) => `<button data-badd2="${k}">+ ${SH.SITE_BLOCKS[k].name}</button>`).join('')}</div>` : ''}</section>
      <section class="sa-card"><b>Design</b>
        <label class="sa-lab">Vorlage</label><div class="sa-themes">${Object.entries(SH.THEMES).map(([k, t]) => `<button class="sa-theme ${sh.theme === k ? 'on' : ''}" data-theme="${k}" style="background:${t.bg};color:${t.text}"><i style="background:${t.card}"></i><i style="background:${t.card}"></i>${t.name}</button>`).join('')}</div>
        <label class="sa-lab">Akzentfarbe</label><div class="sa-colors">${SH.COLORS.map((c, i) => `<button class="${sh.color === i ? 'on' : ''}" data-col="${i}" style="background:${c}" aria-label="Farbe ${i + 1}"></button>`).join('')}</div>
        <label class="sa-lab">Schrift</label><div class="sa-chips">${opt('font', SH.FONTS, st.font)}</div>
        <label class="sa-lab">Ecken</label><div class="sa-chips">${opt('corner', SH.CORNERS, st.corner)}</div>
        <label class="sa-lab">Produkte als</label><div class="sa-chips">${opt('layout', { raster: { name: 'Raster' }, liste: { name: 'Liste' } }, st.layout)}</div>
        <label class="sa-lab">Logo</label><div class="sa-logos">${SH.LOGOS.map((k) => `<button class="${st.logo === k ? 'on' : ''}" data-site="logo:${k}">${siteLogo({ ...sh, site: { ...st, logo: k } }, 34)}</button>`).join('')}</div></section>
      <section class="sa-card"><div class="sa-row"><b>Vorschau</b><button class="sa-btn" data-browse>Im Browser öffnen</button></div><div class="sa-mini"><div class="sa-mini-in">${siteHTML(s, 'home', [], true)}</div></div></section>`;
  }

  // ---------- Eingaben ----------
  function bind(s) {
    const sh = s.shop, act = () => { api.changed(); render(); };
    body.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => { const [k, v] = b.dataset.set.split(':'); setup.name = $('su-name')?.value ?? setup.name; setup[k] = k === 'color' ? +v : v; render(); }));
    $('su-name')?.addEventListener('input', (e) => { setup.name = e.target.value; });
    $('su-go')?.addEventListener('click', () => {
      const name = ($('su-name').value || '').trim();
      if (name.length < 2) { api.toast('Gib deinem Shop einen Namen.', 'bad'); return; }
      const r = SH.openShop(s, { name, mode: setup.mode, theme: setup.theme, color: setup.color });
      if (!r.ok) { api.toast(r.why, 'bad'); return; }
      api.buildSound?.(); tab = 'start'; act();
    });
    body.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.go; render(); }));
    body.querySelectorAll('[data-on]').forEach((c) => c.addEventListener('change', () => { SH.productOf(s, c.dataset.on).online = c.checked; act(); }));
    body.querySelectorAll('[data-pr]').forEach((r) => r.addEventListener('input', () => {
      const id = r.dataset.pr, p = SH.productOf(s, id); p.price = +r.value / 100; r.style.setProperty('--p', `${(r.value - 50) / 1.5}%`);
      const card = r.closest('.sa-prod'); card.querySelector('.sa-price b').textContent = dh(SH.salePrice(s, id)); card.querySelector('.sa-ends span:nth-child(2)').textContent = `${r.value} %`;
    }));
    body.querySelectorAll('[data-badge]').forEach((b) => b.addEventListener('click', () => { const [id, k] = b.dataset.badge.split(':'); SH.productOf(s, id).badge = k; act(); }));
    body.querySelectorAll('[data-disc]').forEach((b) => b.addEventListener('click', () => { const [id, d] = b.dataset.disc.split(':'); SH.productOf(s, id).discount = +d; act(); }));
    body.querySelectorAll('[data-of]').forEach((b) => b.addEventListener('click', () => { ordFilter = b.dataset.of; render(); }));
    body.querySelectorAll('[data-ch]').forEach((r) => r.addEventListener('input', () => {
      const k = r.dataset.ch; sh.ch[k] = +r.value; r.style.setProperty('--p', `${r.value}%`);
      body.querySelector(`[data-chv="${k}"]`).textContent = dh(SH.chSpend(+r.value, k)); body.querySelector(`[data-chr="${k}"]`).textContent = `+${Math.round(SH.chReach(sh, k) * 100)} % Besucher`;
      const e = SH.shopEstimate(s); $('ad-total').textContent = `${dh(e.adSpend)}/Tag`; $('ad-vis').textContent = `~${fmt(e.visitors)} Besucher/Tag`;
    }));
    body.querySelectorAll('[data-bsel]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.bsel; bSel = bSel.includes(id) ? bSel.filter((x) => x !== id) : [...bSel, id].slice(-3); render(); }));
    body.querySelectorAll('[data-bdisc]').forEach((b) => b.addEventListener('click', () => { bDisc = +b.dataset.bdisc; render(); }));
    body.querySelector('[data-badd]')?.addEventListener('click', () => { const r = SH.addBundle(s, bSel, bDisc); if (!r.ok) api.toast(r.why, 'bad'); else { bSel = []; api.buildSound?.(); } act(); });
    body.querySelectorAll('[data-bdel]').forEach((b) => b.addEventListener('click', () => { SH.removeBundle(s, +b.dataset.bdel); act(); }));
    body.querySelector('[data-region]')?.addEventListener('click', () => { const r = SH.buyRegion(s); if (!r.ok) api.toast(r.why, 'bad'); else api.buildSound?.(); act(); });
    const ads = body.querySelector('[data-ads]');
    ads?.addEventListener('input', () => { sh.ads = +ads.value; ads.style.setProperty('--p', `${ads.value}%`); const c = ads.closest('.sa-card'); c.querySelector('.sa-row b:last-child').textContent = `${dh(sh.ads * 14)}/Tag`; c.querySelector('.sa-ends span:nth-child(2)').textContent = `~${fmt(SH.shopEstimate(s).visitors)} Besucher/Tag`; });
    body.querySelectorAll('[data-code]').forEach((b) => b.addEventListener('click', () => { const r = SH.startCode(s, +b.dataset.code); if (!r.ok) api.toast(r.why, 'bad'); act(); }));
    $('st-name')?.addEventListener('change', (e) => { const v = e.target.value.trim(); if (v.length >= 2) { sh.name = v; act(); } });
    body.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { sh.mode = b.dataset.mode; act(); }));
    body.querySelectorAll('[data-theme]').forEach((b) => b.addEventListener('click', () => { sh.theme = b.dataset.theme; act(); }));
    body.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => { sh.color = +b.dataset.col; act(); }));
    body.querySelectorAll('[data-ship]').forEach((b) => b.addEventListener('click', () => { sh.ship = b.dataset.ship; act(); }));
    body.querySelectorAll('[data-tg]').forEach((c) => c.addEventListener('change', () => { sh[c.dataset.tg] = c.checked; act(); }));
    const st = body.querySelector('[data-stock]');
    st?.addEventListener('input', () => { sh.stockPct = +st.value; st.style.setProperty('--p', `${st.value / 0.8}%`); st.closest('.sa-card').querySelector('.sa-row b:last-child').textContent = `${st.value} %`; });
    body.querySelector('[data-server]')?.addEventListener('click', () => { const r = SH.buyServer(s); if (!r.ok) api.toast(r.why, 'bad'); else api.buildSound?.(); act(); });
    body.querySelector('[data-loyal]')?.addEventListener('click', () => { const r = SH.buyLoyalty(s); if (!r.ok) api.toast(r.why, 'bad'); else api.buildSound?.(); act(); });
    body.querySelectorAll('[data-site]').forEach((b) => b.addEventListener('click', () => { const [k, v] = b.dataset.site.split(':'); SH.ensureSite(sh)[k] = v; act(); }));
    body.querySelectorAll('[data-stext]').forEach((el) => el.addEventListener('change', () => { SH.ensureSite(sh)[el.dataset.stext] = el.value.trim(); act(); }));
    body.querySelectorAll('[data-bmove]').forEach((b) => b.addEventListener('click', () => { const [k, d] = b.dataset.bmove.split(':'); SH.moveBlock(sh, k, +d); act(); }));
    body.querySelectorAll('[data-bdelb]').forEach((b) => b.addEventListener('click', () => { const r = SH.removeBlock(sh, b.dataset.bdelb); if (!r.ok && r.why) api.toast(r.why, 'bad'); act(); }));
    body.querySelectorAll('[data-badd2]').forEach((b) => b.addEventListener('click', () => { const r = SH.addBlock(sh, b.dataset.badd2); if (!r.ok && r.why) api.toast(r.why, 'bad'); act(); }));
    body.querySelector('[data-browse]')?.addEventListener('click', () => browser.open());
    body.querySelector('[data-pack]')?.addEventListener('click', () => { const r = SH.upgradePacking(s); if (!r.ok) api.toast(r.why, 'bad'); else api.buildSound?.(); act(); });
    body.querySelector('[data-vz]')?.addEventListener('click', () => { const r = E.buildVZ(s); if (!r.ok) api.toast(r.why, 'bad'); else { api.buildSound?.(); api.changed?.(); } act(); });
    body.querySelector('[data-vzshow]')?.addEventListener('click', (ev) => { ev.preventDefault(); close(); api.showBuild?.('vz'); });
  }

  /** Neue Bestellungen seit dem letzten Blick in die Bestellungen */
  const newOrders = (s) => (s.shop?.open ? Math.max(0, s.shop.nextOrder - 1 - seenOrder) : 0);
  function init(s) { seenOrder = (s.shop?.nextOrder ?? 1) - 1; }
  return { open, close, isOpen, render: () => { if (!api.s.shop?.open) return; if ((tab === 'start' || tab === 'bestellungen') && !body.contains(document.activeElement)) render(); else head(api.s); }, newOrders, init };
}
