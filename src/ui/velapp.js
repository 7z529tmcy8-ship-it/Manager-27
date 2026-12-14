// VELEANE-Handy: Vollbild-App mit Startbildschirm und sechs Apps (Großhandel, Shop, Clips, Foto-Feed, Studio, Finanzen).
// Das Spiel läuft dabei weiter. Alles simuliert.

import * as V from '../sim/veleane.js';
import { drawImage, thumb, BACKGROUNDS, LOGO_COLORS } from './studio.js';

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const eur = V.eur;
const num = (n) => Math.round(n).toLocaleString('de-DE');
const big = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} Mio.` : n >= 1e4 ? `${(n / 1e3).toFixed(1).replace('.', ',')} Tsd.` : num(n));
const APPS = [
  { id: 'grosshandel', name: 'Großhandel', color: '#ff6a3a', glyph: 'G' },
  { id: 'shop', name: 'Shop', color: '#2fb36a', glyph: 'S' },
  { id: 'clips', name: 'Clips', color: '#111318', glyph: 'C', ring: '#ff3b7a' },
  { id: 'feed', name: 'Foto-Feed', color: '#7a4cff', glyph: 'F' },
  { id: 'studio', name: 'Studio', color: '#c9a24a', glyph: 'St' },
  { id: 'finanzen', name: 'Finanzen', color: '#3a7bff', glyph: '€' },
];
const imgCache = new Map();
function imgURL(rc, w = 240, h = 300) {
  const k = JSON.stringify([rc.type, rc.item, rc.q, rc.bg, rc.logo, rc.logoPos, rc.logoColor, rc.text, rc.seed, rc.boxColor, w]);
  if (!imgCache.has(k)) imgCache.set(k, thumb(rc, w, h).toDataURL('image/jpeg', 0.82));
  return imgCache.get(k);
}
const productRecipe = (id, q = 'premium') => ({ type: 'produkt', item: id, q, bg: 0, seed: 3 });

export function createVelApp(api) {
  const root = document.createElement('div');
  root.id = 'velapp'; root.className = 'hidden';
  root.innerHTML = `<div class="vp-phone"><div class="vp-status"><b>VELEANE</b><span id="vp-clock"></span><span id="vp-cash"></span><button id="vp-x" aria-label="Schließen">×</button></div>
    <div class="vp-bar hidden" id="vp-bar"><button id="vp-back" aria-label="Zurück">‹</button><b id="vp-title"></b><span id="vp-sub"></span></div>
    <main id="vp-body"></main></div>`;
  document.getElementById('app').appendChild(root);
  const body = $('vp-body');
  let app = null, view = {}, busy = false, lastHTML = '';
  const st = { cat: 'Alle', search: '', item: null, q: 'premium', qty: 10, ship: 'standard', gtab: 'katalog', stab: 'uebersicht',
    compose: null, post: null, studio: { type: 'produkt', item: 'perlen', q: 'premium', bg: 0, logo: true, logoPos: 'unten', logoColor: 'gold', text: '', seed: 1, boxColor: '#1d1a17' } };

  $('vp-x').onclick = close; $('vp-back').onclick = back;
  let lastTouch = 0;
  root.addEventListener('pointerdown', (e) => { lastTouch = Date.now(); if (e.target.closest('input, textarea')) busy = true; });
  root.addEventListener('scroll', () => { lastTouch = Date.now(); }, true);
  addEventListener('pointerup', () => { if (busy) setTimeout(() => { busy = false; }, 50); });

  function open() { root.classList.remove('hidden'); V.ensureVel(api.s); render(); }
  function close() { root.classList.add('hidden'); }
  const isOpen = () => !root.classList.contains('hidden');
  function go(a, v = {}) { app = a; view = v; body.scrollTop = 0; render(); }
  function back() {
    if (st.compose) { st.compose = null; return render(); }
    if (st.post) { st.post = null; return render(); }
    if (app === 'grosshandel' && st.item) { st.item = null; return render(); }
    app = null; render();
  }

  function render() {
    if (!isOpen()) return;
    const s = api.s, v = V.ensureVel(s);
    $('vp-clock').textContent = `Tag ${s.day} · ${String(s.hour).padStart(2, '0')}:00`;
    $('vp-cash').textContent = eur(v.cash);
    $('vp-cash').className = v.cash < 0 ? 'neg' : '';
    const A = APPS.find((a) => a.id === app);
    $('vp-bar').classList.toggle('hidden', !A);
    root.style.setProperty('--vp-acc', A?.ring ?? A?.color ?? '#c9a24a');
    // Nur neu aufbauen, wenn sich der Inhalt wirklich geändert hat (sonst springen Knöpfe unter dem Finger weg)
    if (!A) { const html = home(s, v); if (html !== lastHTML) { lastHTML = html; body.innerHTML = html; bindHome(); } return; }
    $('vp-title').textContent = A.name;
    const top = body.scrollTop;
    const html = { grosshandel, shop, clips: social, feed: social, studio, finanzen }[app](s, v);
    if (html === lastHTML) { if (app === 'studio') drawStudio(); return; }
    lastHTML = html;
    body.innerHTML = html;
    bind(s, v); body.scrollTop = top;
    if (app === 'studio') drawStudio();
    if (app === 'finanzen') chart(v);
  }

  // ---------- Startbildschirm ----------
  function home(s, v) {
    const open = v.orders.filter((o) => o.status === 'neu' || o.status === 'verpackt').length, inb = v.inbound.filter((o) => !o.done).length;
    const badge = { shop: open, grosshandel: inb, clips: 0, feed: 0 };
    const stock = Object.values(v.stock).reduce((a, b) => a + b, 0);
    return `<div class="vp-home">
      <div class="vp-widget"><div><span>Kontostand</span><b>${eur(v.cash)}</b></div><div><span>Lager</span><b>${stock} Stück</b></div><div><span>Clips-Follower</span><b>${big(v.followers.clips)}</b></div></div>
      ${!v.shop.open ? '<div class="vp-hint">Dein Shop ist noch nicht eröffnet. Deine Ohrringe sind unterwegs – bereite schon mal Bilder und Beiträge vor.</div>' : ''}
      <div class="vp-grid">${APPS.map((a) => `<button class="vp-app" data-app="${a.id}"><i style="background:${a.color};${a.ring ? `box-shadow: inset 0 0 0 3px ${a.ring}` : ''}">${a.glyph}</i><span>${a.name}</span>${badge[a.id] ? `<em>${badge[a.id]}</em>` : ''}</button>`).join('')}</div>
      <div class="vp-next">${nextHint(s, v)}</div></div>`;
  }
  function nextHint(s, v) {
    const inb = v.inbound.find((o) => !o.done);
    if (inb) { const d = Math.max(0, Math.ceil((inb.arrive - (s.day * 24 + s.hour)) / 24)); return `<b>Unterwegs:</b> ${inb.qty}× ${esc(V.skuName(inb.sku))} – noch etwa ${d} Tag${d === 1 ? '' : 'e'}`; }
    return `<b>Tipp:</b> Erstelle im Studio Bilder und veröffentliche Beiträge mit Shop-Link.`;
  }
  function bindHome() { body.querySelectorAll('[data-app]').forEach((b) => b.addEventListener('click', () => go(b.dataset.app))); }

  // ---------- Großhandel ----------
  function grosshandel(s, v) {
    $('vp-sub').textContent = 'Einkauf';
    const tabs = `<div class="vp-tabs">${[['katalog', 'Katalog'], ['bestellungen', `Bestellungen (${v.inbound.filter((o) => !o.done).length})`]].map(([k, l]) => `<button class="${st.gtab === k ? 'on' : ''}" data-gtab="${k}">${l}</button>`).join('')}</div>`;
    if (st.gtab === 'bestellungen') {
      return tabs + (v.inbound.map((o) => {
        const now = s.day * 24 + s.hour, prog = o.done ? 1 : Math.min(0.98, (now - o.placed) / (o.arrive - o.placed));
        return `<div class="vp-card"><div class="vp-row"><img src="${imgURL(productRecipe(...o.sku.split(':')), 80, 100)}" class="vp-th"><div class="vp-grow"><b>${o.qty}× ${esc(V.skuName(o.sku))}</b><span>${eur(o.cost)} · ${V.SUPPLIER_SHIP[o.ship].name}</span>
          <span>${o.done ? `Angekommen an Tag ${Math.floor(o.arrive / 24)}` : `Erwartet ca. Tag ${Math.floor(o.arrive / 24)}${o.delay && o.events.some((e) => e.text.startsWith('Verzögerung')) ? ' (verzögert)' : ''}`}</span></div></div>
          <div class="vp-prog"><i style="width:${prog * 100}%"></i></div>
          <ol class="vp-track">${[...o.events].reverse().map((e) => `<li><time>Tag ${Math.floor(e.t / 24)}</time>${esc(e.text)}</li>`).join('')}</ol></div>`;
      }).join('') || '<p class="vp-muted">Noch keine Bestellungen.</p>');
    }
    if (st.item) {
      const it = V.itemOf(st.item), ship = V.SUPPLIER_SHIP[st.ship];
      const total = V.unitCost(st.item, st.q) * st.qty + ship.cost + (ship.perUnit ?? 0) * st.qty;
      return `<div class="vp-card vp-detail"><img src="${imgURL(productRecipe(st.item, st.q), 360, 300)}"><h3>${esc(it.name)}</h3><span class="vp-muted">${it.cat} · Lieferant aus Yiwu · 4,6 von 5 (${num(800 + it.base * 900)} Bewertungen)</span></div>
        <div class="vp-label">Qualität</div><div class="vp-opts">${Object.entries(V.QUALITY).map(([k, q]) => `<button class="${st.q === k ? 'on' : ''}" data-q="${k}"><b>${q.name}</b><span>${eur(V.unitCost(st.item, k))} / Stück</span><small>${q.text} · ${q.stars.toFixed(1).replace('.', ',')}★ · ${Math.round(q.defect * 100)} % Ausschuss</small></button>`).join('')}</div>
        <div class="vp-label">Menge</div><div class="vp-qty"><button data-qty="-10">−10</button><button data-qty="-1">−</button><b>${st.qty}</b><button data-qty="1">+</button><button data-qty="10">+10</button></div>
        <div class="vp-label">Versand</div><div class="vp-opts">${Object.entries(V.SUPPLIER_SHIP).map(([k, sh]) => `<button class="${st.ship === k ? 'on' : ''}" data-ship="${k}"><b>${sh.name}</b><span>${sh.days[0]}–${sh.days[1]} Tage</span><small>${eur(sh.cost)}${sh.perUnit ? ` + ${eur(sh.perUnit)}/Stück` : ''}</small></button>`).join('')}</div>
        <div class="vp-card vp-row"><div class="vp-grow"><span>Gesamt</span><b class="vp-big">${eur(total)}</b><span>${eur(total / st.qty)} pro Stück inkl. Versand</span></div><button class="vp-btn" data-buy>Bestellen</button></div>
        <p class="vp-muted">Gelegentlich verzögert sich die Lieferung beim Zoll. Etwas Ausschuss ist bei günstiger Ware normal.</p>`;
    }
    const cats = ['Alle', ...new Set(V.CATALOG.map((c) => c.cat))];
    const list = V.CATALOG.filter((c) => (st.cat === 'Alle' || c.cat === st.cat) && c.name.toLowerCase().includes(st.search.toLowerCase()));
    return tabs + `<input class="vp-in" id="vp-search" placeholder="Schmuck suchen …" value="${esc(st.search)}">
      <div class="vp-chips">${cats.map((c) => `<button class="${st.cat === c ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('')}</div>
      <div class="vp-cat">${list.map((c) => `<button class="vp-pcard" data-item="${c.id}"><img src="${imgURL(productRecipe(c.id, 'standard'), 200, 200)}"><b>${esc(c.name)}</b><span>ab ${eur(V.unitCost(c.id, 'standard'))}</span><small>${num(300 + c.base * 1500)}+ verkauft</small></button>`).join('')}</div>`;
  }

  // ---------- Shop ----------
  function shop(s, v) {
    $('vp-sub').textContent = v.shop.open ? 'veleane.shop' : 'nicht eröffnet';
    if (!v.shop.open) return `<div class="vp-card vp-hero" style="--c:#2fb36a"><h3>Eröffne deinen Online-Shop</h3><p>Eigene Domain, Produktseiten, Bezahlung und Bestellverwaltung. Danach bringen Beiträge mit Shop-Link Besucher.</p>
      <ul><li>Abo: ${eur(V.PLAN_FEE)} pro Monat (alle 30 Spieltage)</li><li>Zahlungsgebühr: 2,9 % + 0,30 € je Bestellung</li><li>Produkte: alles, was du im Großhandel einkaufst</li></ul>
      <button class="vp-btn wide" data-open-shop>Shop eröffnen · ${eur(V.PLAN_FEE)}</button></div>`;
    const tabs = `<div class="vp-tabs">${[['uebersicht', 'Übersicht'], ['produkte', 'Produkte'], ['bestellungen', `Bestellungen${v.orders.some((o) => o.status === 'neu') ? ' •' : ''}`], ['einstellungen', 'Versand']].map(([k, l]) => `<button class="${st.stab === k ? 'on' : ''}" data-stab="${k}">${l}</button>`).join('')}</div>`;
    if (st.stab === 'produkte') {
      const skus = Object.keys(v.products);
      return tabs + (skus.map((sku) => {
        const p = v.products[sku], img = v.images.find((i) => i.id === p.image), m = V.margin(s, sku), stock = v.stock[sku] ?? 0, incoming = v.inbound.filter((o) => !o.done && o.sku === sku).reduce((a, o) => a + o.qty, 0);
        return `<div class="vp-card vp-prod"><div class="vp-row"><img class="vp-th big" src="${img ? imgURL(img, 120, 150) : imgURL(productRecipe(...sku.split(':')), 120, 150)}"><div class="vp-grow"><b>${esc(V.skuName(sku))}</b>
            <span class="${stock ? '' : 'neg'}">${stock} auf Lager${incoming ? ` · ${incoming} unterwegs` : ''}</span><span>Fairer Preis laut Kunden: ca. ${eur(V.fairPrice(sku))}</span></div>
            <label class="vp-switch"><input type="checkbox" data-list="${sku}" ${p.listed ? 'checked' : ''}><i></i></label></div>
          <div class="vp-two"><label>Preis (€)<input class="vp-in" type="number" step="0.10" min="1" value="${p.price.toFixed(2)}" data-price="${sku}"></label><div><span>Marge</span><b class="${m.profit > 0 ? 'pos' : 'neg'}">${eur(m.profit)} · ${Math.round(m.pct)} %</b></div></div>
          <label class="vp-lab">Beschreibung</label><textarea class="vp-in" rows="2" maxlength="300" placeholder="z. B. Zarte Perlen-Creolen aus Edelstahl, 18K vergoldet, hypoallergen." data-desc="${sku}">${esc(p.desc)}</textarea>
          <label class="vp-lab">Produktbild</label><div class="vp-pick">${v.images.length ? v.images.map((i) => `<button class="${i.id === p.image ? 'on' : ''}" data-pimg="${sku}:${i.id}"><img src="${imgURL(i, 80, 100)}"></button>`).join('') : '<span class="vp-muted">Erstelle Bilder im Studio.</span>'}</div>
          <button class="vp-btn ghost" data-restock="${sku}">Nachbestellen</button></div>`;
      }).join('') || '<p class="vp-muted">Kaufe zuerst Ware im Großhandel.</p>');
    }
    if (st.stab === 'bestellungen') {
      return tabs + `<div class="vp-row vp-card"><div class="vp-grow"><b>Automatisch verpacken & versenden</b><span>Spart Klicks, kostet gleich viel.</span></div><label class="vp-switch"><input type="checkbox" data-auto ${v.shop.auto ? 'checked' : ''}><i></i></label></div>
        ${v.orders.map((o) => { const S = { neu: ['Neu', 'new'], verpackt: ['Verpackt', 'pack'], versendet: ['Versendet', 'ship'], zugestellt: ['Zugestellt', 'done'], verloren: ['Verloren', 'lost'] }[o.status];
          return `<div class="vp-card"><div class="vp-row"><img class="vp-th" src="${imgURL(productRecipe(...o.sku.split(':')), 80, 100)}"><div class="vp-grow"><b>#${o.id} · ${esc(o.who)}</b><span>${o.qty}× ${esc(V.skuName(o.sku))} · ${eur(o.total)}</span>${o.tracking ? `<span>Sendung ${o.tracking}</span>` : ''}</div><em class="vp-pill ${S[1]}">${S[0]}</em></div>
            ${o.status === 'neu' ? `<button class="vp-btn small" data-pack="${o.id}">Verpacken (${eur(V.PACKAGING[v.shop.pack].cost * o.qty)})</button>` : o.status === 'verpackt' ? `<button class="vp-btn small" data-send="${o.id}">Versenden (${eur(V.POSTAGE[v.shop.post].cost)})</button>` : ''}</div>`; }).join('') || '<p class="vp-muted">Noch keine Bestellungen. Poste Beiträge mit Shop-Link!</p>'}`;
    }
    if (st.stab === 'einstellungen') {
      const hasBox = v.images.some((i) => i.type === 'verpackung');
      return tabs + `<div class="vp-label">Verpackung</div><div class="vp-opts">${Object.entries(V.PACKAGING).map(([k, p]) => `<button class="${v.shop.pack === k ? 'on' : ''}" data-packopt="${k}" ${k === 'box' && !hasBox ? 'disabled' : ''}><b>${p.name}</b><span>${eur(p.cost)} pro Stück</span><small>${k === 'box' ? (hasBox ? 'Bessere Bewertungen' : 'Erst im Studio eine Verpackung gestalten') : 'Einfach und günstig'}</small></button>`).join('')}</div>
        <div class="vp-label">Versand an Kunden</div><div class="vp-opts">${Object.entries(V.POSTAGE).map(([k, p]) => `<button class="${v.shop.post === k ? 'on' : ''}" data-postopt="${k}"><b>${p.name}</b><span>${eur(p.cost)}</span><small>${p.days[0]}–${p.days[1]} Tage${p.lost ? ' · ohne Sendungsnummer, selten Verlust' : ' · mit Sendungsnummer'}</small></button>`).join('')}</div>
        <p class="vp-muted">Nächste Abo-Gebühr: Tag ${v.shop.nextFee}.</p>`;
    }
    const y = v.days.at(-1), rating = v.reviews.length ? v.reviews.slice(0, 20).reduce((a, r) => a + r.stars, 0) / Math.min(20, v.reviews.length) : 0;
    const k = (l, val, sub) => `<div class="vp-kpi"><span>${l}</span><b>${val}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    return tabs + `<div class="vp-kpis">${k('Besucher heute', num(v.today.visitors), y ? `gestern ${num(y.visitors)}` : '')}${k('Bestellungen heute', v.today.orders, y ? `gestern ${y.orders}` : '')}
      ${k('Umsatz heute', eur(v.today.revenue), y ? `gestern ${eur(y.revenue)}` : '')}${k('Bewertung', rating ? `${rating.toFixed(1).replace('.', ',')} ★` : '–', `${v.reviews.length} Bewertungen`)}</div>
      <div class="vp-label">Neueste Bewertungen</div>${v.reviews.slice(0, 6).map((r) => `<div class="vp-card"><b>${'★'.repeat(r.stars)}<span class="vp-off">${'★'.repeat(5 - r.stars)}</span> ${esc(r.who)}</b><span>${esc(r.text)}</span></div>`).join('') || '<p class="vp-muted">Noch keine Bewertungen.</p>'}`;
  }

  // ---------- Clips und Foto-Feed ----------
  function social(s, v) {
    const a = app, f = v.followers[a], posts = v.posts.filter((p) => p.app === a);
    $('vp-sub').textContent = `@veleane · ${big(f)} Follower`;
    if (st.compose) return composer(s, v);
    if (st.post) {
      const p = v.posts.find((x) => x.id === st.post); if (!p) { st.post = null; return social(s, v); }
      const imgs = p.images.map((id) => v.images.find((i) => i.id === id)).filter(Boolean);
      return `<div class="vp-postview ${a}"><div class="vp-slides">${imgs.map((i) => `<img src="${imgURL(i, 300, 375)}">`).join('')}</div>
        ${p.viral ? '<em class="vp-viral">VIRAL</em>' : ''}<p class="vp-cap">${esc(p.caption)} <span>${p.tags.join(' ')}</span></p>
        <div class="vp-stats"><div><b>${big(p.views)}</b><span>Aufrufe</span></div><div><b>${big(p.likes)}</b><span>Likes</span></div><div><b>${p.comments.length}</b><span>Kommentare</span></div><div><b>${num(p.clicks)}</b><span>Shop-Klicks</span></div><div><b>+${num(p.newFollowers)}</b><span>Follower</span></div></div>
        ${p.boost ? `<p class="vp-muted">Beworben mit ${eur(p.boost)}</p>` : ''}
        <div class="vp-label">Kommentare</div>${p.comments.slice(0, 20).map((c) => `<div class="vp-comment"><b>${esc(c.who)}</b> ${esc(c.text)}</div>`).join('') || '<p class="vp-muted">Noch keine Kommentare.</p>'}</div>`;
    }
    const totalLikes = v.posts.filter((p) => p.app === a).reduce((x, p) => x + p.likes, 0);
    return `<div class="vp-profile ${a}"><div class="vp-avatar">V</div><div class="vp-pstats"><div><b>${big(f)}</b><span>Follower</span></div><div><b>${posts.length}</b><span>Beiträge</span></div><div><b>${big(totalLikes)}</b><span>Likes</span></div></div></div>
      <p class="vp-bio"><b>VELEANE</b><br>Schmuck, der bleibt. ${v.shop.open ? '<span class="vp-link">veleane.shop</span>' : '<span class="vp-muted">Shop bald online</span>'}</p>
      <button class="vp-btn wide" data-compose>Neuer Beitrag</button>
      <div class="vp-pgrid ${a}">${posts.map((p) => { const i = v.images.find((x) => x.id === p.images[0]); return `<button data-post="${p.id}">${i ? `<img src="${imgURL(i, 160, a === 'clips' ? 213 : 160)}">` : ''}<span>${a === 'clips' ? '▶ ' : '♥ '}${big(a === 'clips' ? p.views : p.likes)}</span>${p.viral ? '<em>VIRAL</em>' : ''}</button>`; }).join('')}</div>
      ${posts.length ? '' : '<p class="vp-muted">Noch keine Beiträge. Tipp: abends (17–22 Uhr) posten bringt mehr Aufrufe.</p>'}`;
  }
  function composer(s, v) {
    const c = st.compose, imgs = v.images;
    const est = estimate(s, v, c);
    return `<div class="vp-label">Art</div><div class="vp-chips">${(app === 'clips' ? [['slides', 'Foto-Slideshow'], ['ad', 'Werbeclip']] : [['slides', 'Karussell'], ['ad', 'Werbebeitrag']]).map(([k, l]) => `<button class="${c.kind === k ? 'on' : ''}" data-kind="${k}">${l}</button>`).join('')}</div>
      <div class="vp-label">Bilder auswählen (${c.images.length}/${c.kind === 'slides' ? 6 : 1})</div>
      <div class="vp-pick">${imgs.map((i) => `<button class="${c.images.includes(i.id) ? 'on' : ''}" data-cimg="${i.id}"><img src="${imgURL(i, 80, 100)}">${c.images.includes(i.id) ? `<em>${c.images.indexOf(i.id) + 1}</em>` : ''}</button>`).join('') || '<span class="vp-muted">Keine Bilder – erstelle welche im Studio.</span>'}</div>
      <div class="vp-label">Text</div><textarea class="vp-in" id="vp-cap" rows="3" maxlength="300" placeholder="Schreib etwas über dein Schmuckstück …">${esc(c.caption)}</textarea>
      <div class="vp-label">Hashtags</div><div class="vp-chips">${V.HASHTAGS.map((h) => `<button class="${c.tags.includes(h) ? 'on' : ''}" data-tag="${h}">${h}</button>`).join('')}</div>
      <div class="vp-row vp-card"><div class="vp-grow"><b>Shop-Link anhängen</b><span>${v.shop.open ? 'Zuschauer können direkt kaufen' : 'Shop ist noch nicht eröffnet'}</span></div><label class="vp-switch"><input type="checkbox" data-link ${c.link ? 'checked' : ''}><i></i></label></div>
      <div class="vp-row"><b>Bezahlte Werbung</b><b>${eur(c.boost)}</b></div><input type="range" min="0" max="50" step="5" value="${c.boost}" data-boost style="--p:${c.boost * 2}%">
      <div class="vp-card vp-est"><span>Erwartete Reichweite</span><b>${big(est.lo)}–${big(est.hi)} Aufrufe</b><small>${s.hour >= 17 && s.hour <= 22 ? 'Gute Uhrzeit zum Posten' : 'Tipp: abends posten bringt mehr'}</small></div>
      <button class="vp-btn wide" data-publish>Veröffentlichen</button>`;
  }
  function estimate(s, v, c) {
    const f = v.followers[app], base = app === 'clips' ? 700 + f * 2.2 : 120 + f * 1.4;
    const imgs = c.images.map((id) => v.images.find((i) => i.id === id)).filter(Boolean);
    const q = imgs.length ? imgs.reduce((a, i) => a + V.IMAGE_TYPES[i.type].post, 0) / imgs.length : 0.3;
    const qq = Math.max(0.3, 0.55 + q * 0.4 + (c.caption.length >= 20 ? 0.12 : 0) + (c.tags.length >= 3 && c.tags.length <= 6 ? 0.1 : 0) + (s.hour >= 17 && s.hour <= 22 ? 0.15 : 0));
    const b = c.boost * (app === 'clips' ? 95 : 60);
    return { lo: base * qq * 0.65 + b, hi: base * qq * 1.45 + b };
  }

  // ---------- Studio ----------
  function studio(s, v) {
    $('vp-sub').textContent = `${v.images.length}/18 Bilder`;
    const S = st.studio;
    const owned = [...new Set([...Object.keys(v.products).map((k) => k.split(':')[0])])];
    return `<canvas id="vp-canvas" width="480" height="600"></canvas>
      <div class="vp-label">Bildart</div><div class="vp-chips">${Object.entries(V.IMAGE_TYPES).map(([k, t]) => `<button class="${S.type === k ? 'on' : ''}" data-itype="${k}">${t.name}</button>`).join('')}</div>
      <div class="vp-label">Schmuckstück</div><div class="vp-chips">${V.CATALOG.map((c) => `<button class="${S.item === c.id ? 'on' : ''}" data-iitem="${c.id}">${owned.includes(c.id) ? '● ' : ''}${esc(c.name)}</button>`).join('')}</div>
      <div class="vp-label">Material</div><div class="vp-chips">${[['premium', 'Gold'], ['luxus', 'Silber']].map(([k, l]) => `<button class="${S.q === k ? 'on' : ''}" data-iq="${k}">${l}</button>`).join('')}</div>
      ${S.type !== 'lifestyle' && S.type !== 'teaser' ? `<div class="vp-label">Hintergrund</div><div class="vp-swatches">${BACKGROUNDS.map((b, i) => `<button class="${S.bg === i ? 'on' : ''}" data-ibg="${i}" style="background:linear-gradient(${b.c[0]}, ${b.c[1]})" aria-label="${b.name}"></button>`).join('')}</div>` : ''}
      ${S.type === 'verpackung' ? `<div class="vp-label">Box-Farbe</div><div class="vp-swatches">${['#1d1a17', '#f4efe7', '#e8c9c6', '#2f4a3a', '#5a1f2b'].map((c) => `<button class="${S.boxColor === c ? 'on' : ''}" data-ibox="${c}" style="background:${c}"></button>`).join('')}</div>` : ''}
      ${S.type === 'banner' || S.type === 'teaser' ? `<div class="vp-label">Text</div><input class="vp-in" id="vp-itext" maxlength="40" placeholder="${S.type === 'banner' ? 'z. B. Neu im Shop' : 'z. B. Launch am Freitag'}" value="${esc(S.text)}">` : ''}
      <div class="vp-row vp-card"><div class="vp-grow"><b>VELEANE-Schriftzug</b><div class="vp-chips">${['oben', 'mitte', 'unten'].map((p) => `<button class="${S.logoPos === p ? 'on' : ''}" data-ipos="${p}">${p}</button>`).join('')}${Object.keys(LOGO_COLORS).map((c) => `<button class="${S.logoColor === c ? 'on' : ''}" data-icol="${c}">${c}</button>`).join('')}</div></div><label class="vp-switch"><input type="checkbox" data-ilogo ${S.logo ? 'checked' : ''}><i></i></label></div>
      <div class="vp-two"><button class="vp-btn ghost" data-iseed>Neu gestalten</button><button class="vp-btn" data-isave>In Galerie speichern</button></div>
      <div class="vp-label">Galerie</div><div class="vp-gallery">${v.images.map((i) => `<div><img src="${imgURL(i, 120, 150)}"><span>${V.IMAGE_TYPES[i.type].name}</span><button data-idel="${i.id}" aria-label="Löschen">×</button></div>`).join('') || '<span class="vp-muted">Noch leer.</span>'}</div>`;
  }
  function drawStudio() { const c = $('vp-canvas'); if (c) drawImage(c, st.studio); }

  // ---------- Finanzen ----------
  function finanzen(s, v) {
    $('vp-sub').textContent = 'Geschäftskonto';
    const L = v.ledger, cats = [['einkauf', 'Wareneinkauf'], ['lieferkosten', 'Lieferkosten Einkauf'], ['shopgebuehr', 'Shop-Abo'], ['zahlungsgebuehr', 'Zahlungsgebühren'], ['verpackung', 'Verpackung'], ['porto', 'Porto'], ['werbung', 'Werbung'], ['erstattung', 'Erstattungen']];
    const costs = cats.reduce((a, [k]) => a + -(L[k] ?? 0), 0), rev = L.umsatz ?? 0, profit = rev - costs;
    return `<div class="vp-kpis"><div class="vp-kpi"><span>Kontostand</span><b>${eur(v.cash)}</b></div><div class="vp-kpi"><span>Gewinn gesamt</span><b class="${profit >= 0 ? 'pos' : 'neg'}">${eur(profit)}</b></div>
        <div class="vp-kpi"><span>Umsatz</span><b>${eur(rev)}</b></div><div class="vp-kpi"><span>Marge</span><b>${rev ? `${Math.round(profit / rev * 100)} %` : '–'}</b></div></div>
      <div class="vp-card"><b>Umsatz und Kosten</b><canvas id="vp-chart"></canvas></div>
      <div class="vp-card"><b>Ausgaben</b>${cats.map(([k, l]) => `<div class="vp-line"><span>${l}</span><b>${eur(-(L[k] ?? 0))}</b></div>`).join('')}<div class="vp-line tot"><span>Summe</span><b>${eur(costs)}</b></div></div>
      <div class="vp-card"><b>Marge pro Stück</b>${Object.keys(v.products).map((sku) => { const m = V.margin(s, sku); return `<div class="vp-line"><span>${esc(V.skuName(sku))}<small> · VK ${eur(v.products[sku].price)}, Kosten ${eur(m.costs)}</small></span><b class="${m.profit > 0 ? 'pos' : 'neg'}">${eur(m.profit)}</b></div>`; }).join('') || '<span class="vp-muted">Noch keine Produkte.</span>'}</div>
      <div class="vp-card"><div class="vp-row"><b>Bezahlte Werbung</b><b>${eur(v.adsDaily)}/Tag</b></div><input type="range" min="0" max="40" step="2" value="${v.adsDaily}" data-ads style="--p:${v.adsDaily * 2.5}%" ${v.shop.open ? '' : 'disabled'}>
        <span class="vp-muted">${v.shop.open ? `Bringt ca. ${num(v.adsDaily * 2.2)} Besucher am Tag direkt in den Shop.` : 'Erst den Shop eröffnen.'}</span></div>
      <div class="vp-card"><b>Geld bewegen</b><span class="vp-muted">Kurs: 1 € = ${V.EUR_DH} DH vom Hof-Konto</span>
        <div class="vp-two"><button class="vp-btn ghost" data-tr="50">+50 € einzahlen</button><button class="vp-btn ghost" data-tr="250">+250 € einzahlen</button></div>
        <div class="vp-two"><button class="vp-btn ghost" data-tr="-50">50 € entnehmen</button><button class="vp-btn ghost" data-tr="-${Math.max(0, Math.floor(v.cash))}">Alles entnehmen</button></div></div>`;
  }
  function chart(v) {
    const c = $('vp-chart'); if (!c) return;
    const d = v.days.slice(-14), dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
    c.width = w * dpr; c.height = h * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr);
    if (!d.length) { g.fillStyle = '#8a8f9a'; g.font = '12px system-ui'; g.fillText('Daten nach dem ersten vollen Tag.', 6, h / 2); return; }
    const max = Math.max(10, ...d.map((x) => Math.max(x.revenue, x.costs))), bw = (w - 10) / 14;
    d.forEach((x, i) => { const X = 5 + i * bw; g.fillStyle = '#2fb36a'; g.fillRect(X + 2, h - 16 - x.revenue / max * (h - 26), bw / 2 - 3, x.revenue / max * (h - 26)); g.fillStyle = '#ff6a5a'; g.fillRect(X + bw / 2, h - 16 - x.costs / max * (h - 26), bw / 2 - 3, x.costs / max * (h - 26)); });
    g.fillStyle = '#8a8f9a'; g.font = '10px system-ui'; g.fillText(`Tag ${d[0].day}`, 5, h - 3); g.fillText('grün Umsatz · rot Kosten', w - 120, h - 3);
  }

  // ---------- Eingaben ----------
  function bind(s, v) {
    const on = (sel, fn, ev = 'click') => body.querySelectorAll(sel).forEach((el) => el.addEventListener(ev, (e) => fn(el, e)));
    const redo = () => { api.changed(); render(); };
    // Großhandel
    on('[data-gtab]', (b) => { st.gtab = b.dataset.gtab; st.item = null; render(); });
    on('[data-cat]', (b) => { st.cat = b.dataset.cat; render(); });
    $('vp-search')?.addEventListener('input', (e) => { st.search = e.target.value; const pos = e.target.selectionStart; busy = false; render(); const n = $('vp-search'); n?.focus(); n?.setSelectionRange(pos, pos); });
    on('[data-item]', (b) => { st.item = b.dataset.item; st.qty = 10; body.scrollTop = 0; render(); });
    on('[data-q]', (b) => { st.q = b.dataset.q; render(); });
    on('[data-qty]', (b) => { st.qty = Math.max(1, Math.min(500, st.qty + +b.dataset.qty)); render(); });
    on('[data-ship]', (b) => { st.ship = b.dataset.ship; render(); });
    on('[data-buy]', () => { const r = V.buySupplies(s, st.item, st.q, st.qty, st.ship); if (!r.ok) return api.toast(r.why, 'bad'); api.toast(`Bestellt: ${st.qty}× ${V.itemOf(st.item).name} – Lieferung in ca. ${r.days} Tagen.`, 'good'); st.item = null; st.gtab = 'bestellungen'; redo(); });
    // Shop
    on('[data-open-shop]', () => { const r = V.openStore(s); if (!r.ok) return api.toast(r.why, 'bad'); api.buildSound?.(); redo(); });
    on('[data-stab]', (b) => { st.stab = b.dataset.stab; if (st.stab === 'bestellungen') v.unseen = 0; body.scrollTop = 0; render(); });
    on('[data-list]', (c) => { v.products[c.dataset.list].listed = c.checked; redo(); }, 'change');
    on('[data-price]', (i) => { const x = parseFloat(String(i.value).replace(',', '.')); if (x > 0) { v.products[i.dataset.price].price = Math.round(x * 100) / 100; redo(); } }, 'change');
    on('[data-desc]', (t) => { v.products[t.dataset.desc].desc = t.value; api.changed(); }, 'change');
    on('[data-pimg]', (b) => { const [sku, id] = b.dataset.pimg.split(/:(?=\d+$)/); v.products[sku].image = +id; redo(); });
    on('[data-restock]', (b) => { const [id, q] = b.dataset.restock.split(':'); app = 'grosshandel'; st.gtab = 'katalog'; st.item = id; st.q = q; render(); });
    on('[data-auto]', (c) => { v.shop.auto = c.checked; redo(); }, 'change');
    on('[data-pack]', (b) => { const r = V.packOrder(s, +b.dataset.pack); if (!r.ok && r.why) api.toast(r.why, 'bad'); redo(); });
    on('[data-send]', (b) => { const r = V.shipOrder(s, +b.dataset.send); if (!r.ok && r.why) api.toast(r.why, 'bad'); else api.ship?.(); redo(); });
    on('[data-packopt]', (b) => { v.shop.pack = b.dataset.packopt; redo(); });
    on('[data-postopt]', (b) => { v.shop.post = b.dataset.postopt; redo(); });
    // Social
    on('[data-compose]', () => { st.compose = { kind: 'slides', images: [], caption: '', tags: ['#schmuck', '#veleane'], link: v.shop.open, boost: 0 }; body.scrollTop = 0; render(); });
    on('[data-post]', (b) => { st.post = +b.dataset.post; body.scrollTop = 0; render(); });
    on('[data-kind]', (b) => { st.compose.kind = b.dataset.kind; if (st.compose.kind === 'ad') st.compose.images = st.compose.images.slice(0, 1); render(); });
    on('[data-cimg]', (b) => { const c = st.compose, id = +b.dataset.cimg, max = c.kind === 'slides' ? 6 : 1; if (c.images.includes(id)) c.images = c.images.filter((x) => x !== id); else if (max === 1) c.images = [id]; else if (c.images.length < max) c.images.push(id); render(); });
    $('vp-cap')?.addEventListener('input', (e) => { st.compose.caption = e.target.value; });
    $('vp-cap')?.addEventListener('change', () => render());
    on('[data-tag]', (b) => { const c = st.compose, t = b.dataset.tag; c.tags = c.tags.includes(t) ? c.tags.filter((x) => x !== t) : [...c.tags, t]; render(); });
    on('[data-link]', (c) => { st.compose.link = c.checked; render(); }, 'change');
    on('[data-boost]', (r) => { st.compose.boost = +r.value; render(); }, 'change');
    on('[data-boost]', (r) => { r.style.setProperty('--p', `${r.value * 2}%`); r.closest('main').querySelector('.vp-row b:last-child').textContent = eur(+r.value); }, 'input');
    on('[data-publish]', () => {
      const c = st.compose; c.caption = $('vp-cap')?.value ?? c.caption;
      const r = V.publish(s, { app, ...c }); if (!r.ok) return api.toast(r.why, 'bad');
      api.toast('Beitrag veröffentlicht. Die Aufrufe kommen in den nächsten Stunden.', 'good'); st.compose = null; st.post = r.post.id; redo();
    });
    // Studio
    const S = st.studio, re = () => { render(); };
    on('[data-itype]', (b) => { S.type = b.dataset.itype; re(); });
    on('[data-iitem]', (b) => { S.item = b.dataset.iitem; re(); });
    on('[data-iq]', (b) => { S.q = b.dataset.iq; re(); });
    on('[data-ibg]', (b) => { S.bg = +b.dataset.ibg; re(); });
    on('[data-ibox]', (b) => { S.boxColor = b.dataset.ibox; re(); });
    on('[data-ipos]', (b) => { S.logoPos = b.dataset.ipos; re(); });
    on('[data-icol]', (b) => { S.logoColor = b.dataset.icol; re(); });
    on('[data-ilogo]', (c) => { S.logo = c.checked; re(); }, 'change');
    $('vp-itext')?.addEventListener('input', (e) => { S.text = e.target.value; drawStudio(); });
    on('[data-iseed]', () => { S.seed = 1 + Math.floor(Math.random() * 999); re(); });
    on('[data-isave]', () => { const r = V.saveImage(s, { ...S }); if (!r.ok) return api.toast(r.why, 'bad'); api.toast(`${V.IMAGE_TYPES[S.type].name} gespeichert.`, 'good'); redo(); });
    on('[data-idel]', (b) => { v.images = v.images.filter((i) => i.id !== +b.dataset.idel); redo(); });
    // Finanzen
    on('[data-ads]', (r) => { v.adsDaily = +r.value; redo(); }, 'change');
    on('[data-tr]', (b) => { const x = +b.dataset.tr; if (!x) return; const r = V.transfer(s, x); if (!r.ok) return api.toast(r.why, 'bad'); redo(); });
  }

  const newOrders = (s) => (s.vel ? s.vel.orders.filter((o) => o.status === 'neu' || o.status === 'verpackt').length : 0);
  // Live-Ansichten aktualisieren sich jede Sekunde; Studio, Formulare und Details nicht (sonst springen Knöpfe weg)
  const live = () => !app || (app === 'shop' && (st.stab === 'uebersicht' || st.stab === 'bestellungen')) || ((app === 'clips' || app === 'feed') && !st.compose) || (app === 'grosshandel' && st.gtab === 'bestellungen') || app === 'finanzen';
  return { open, close, isOpen, render: () => { if (isOpen() && !busy && live() && Date.now() - lastTouch > 1500 && !body.contains(document.activeElement)) render(); }, newOrders };
}
