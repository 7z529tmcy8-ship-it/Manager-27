// Eigene Shop-Webseite: wird aus den Baukasten-Einstellungen gezeichnet und im Handy-Browser angezeigt.
// Startseite aus Blöcken, Produktseite, Warenkorb. Echte Bestellungen erscheinen als kleine Live-Meldung.

import * as SH from '../sim/shop.js';
import { strainIcon, icon } from './icons.js';
import { strainOf } from '../sim/data.js';

const fmt = (n) => Math.round(n).toLocaleString('de-DE');
const dh = (n) => `${fmt(n)} DH`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stars = (r) => { const f = Math.round(r); return `<span class="ws-stars">${'★'.repeat(f)}<i>${'★'.repeat(5 - f)}</i></span>`; };
const prodIcon = (id, size) => (SH.isHash(id) ? icon('crate', size) : strainIcon(strainOf(id), size));
const SVG = {
  lock: '<svg viewBox="0 0 16 16" width="12" height="12"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>',
  back: '<svg viewBox="0 0 16 16" width="16" height="16"><path d="M10 3 5 8l5 5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  reload: '<svg viewBox="0 0 16 16" width="16" height="16"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 2v3h-3" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
  cart: '<svg viewBox="0 0 20 20" width="20" height="20"><path d="M2 3h3l2 10h9l2-7H6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/><circle cx="8" cy="16.5" r="1.5" fill="currentColor"/><circle cx="15" cy="16.5" r="1.5" fill="currentColor"/></svg>',
  ship: '<svg viewBox="0 0 20 20" width="22" height="22"><path d="M1 5h11v8H1zM12 8h4l3 3v2h-7z" fill="currentColor"/><circle cx="5" cy="15" r="2" fill="currentColor"/><circle cx="15" cy="15" r="2" fill="currentColor"/></svg>',
  shield: '<svg viewBox="0 0 20 20" width="22" height="22"><path d="M10 1 3 4v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V4z" fill="currentColor"/></svg>',
  star: '<svg viewBox="0 0 20 20" width="22" height="22"><path d="m10 1 2.7 5.6 6.1.9-4.4 4.3 1 6.1L10 15l-5.4 2.9 1-6.1L1.2 7.5l6.1-.9z" fill="currentColor"/></svg>',
};

/** Logo des Shops (Buchstabe oder Voxel-Symbol) */
export function siteLogo(sh, size = 34) {
  const st = SH.ensureSite(sh), col = SH.COLORS[sh.color] ?? SH.COLORS[0];
  const inner = st.logo === 'letter' || !st.logo ? `<b>${esc((sh.name || 'S').slice(0, 1).toUpperCase())}</b>` : icon(st.logo, Math.round(size * 0.8));
  return `<span class="ws-logo ${st.logo === 'letter' || !st.logo ? '' : 'ico'}" style="--ac:${col};width:${size}px;height:${size}px;font-size:${Math.round(size * 0.5)}px">${inner}</span>`;
}

/** CSS-Variablen für das gewählte Design */
export function siteVars(sh) {
  const st = SH.ensureSite(sh), t = SH.THEMES[sh.theme] ?? SH.THEMES.dark, col = SH.COLORS[sh.color] ?? SH.COLORS[0];
  return `--bg:${t.bg};--card:${t.card};--tx:${t.text};--mu:${t.muted};--ac:${col};--r:${(SH.CORNERS[st.corner] ?? SH.CORNERS.rund).r}px;--font:${(SH.FONTS[st.font] ?? SH.FONTS.modern).css}`;
}

const prodName = (sh, id) => (sh.mode === 'tarn' && !SH.isHash(id) ? `Kräutermischung „${SH.productName(id)}“` : SH.productName(id));
const defaultHero = (sh) => (sh.mode === 'tarn' ? 'Handverlesen aus den Bergen' : 'Frisch geerntet. Diskret geliefert.');
const defaultAbout = (sh) => (sh.mode === 'tarn' ? `${sh.name} ist ein kleiner Familienbetrieb. Wir trocknen alle Kräuter selbst und verschicken sie in schlichten Tüten.` : `${sh.name} kommt direkt vom Hof im Rif. Kleine Ernten, sorgfältig getrocknet, neutral verpackt.`);

function card(s, sh, id, list) {
  const p = SH.productOf(s, id);
  return `<button class="ws-item ${list ? 'row' : ''}" data-ws-prod="${id}">${p.badge ? `<em>${SH.BADGES[p.badge]}</em>` : ''}${p.discount ? `<em class="r">−${p.discount} %</em>` : ''}
    <span class="ws-img">${prodIcon(id, list ? 46 : 64)}</span><span class="ws-it"><b>${esc(prodName(sh, id))}</b><span>${dh(SH.salePrice(s, id))} / 100 g</span></span></button>`;
}

/** Ein Block der Startseite. edit = im Editor (auch leere Blöcke mit Hinweis zeigen) */
function block(s, sh, k, edit) {
  const st = SH.ensureSite(sh), live = SH.listable(s).filter((id) => SH.productOf(s, id).online), list = st.layout === 'liste';
  switch (k) {
    case 'hero': return `<section class="ws-hero"><b>${esc(st.hero || defaultHero(sh))}</b><span>${stars(sh.rating)} ${sh.rating.toFixed(1).replace('.', ',')} · ${fmt(sh.customers)} Kunden</span><button data-ws-go="products">Jetzt entdecken</button></section>`;
    case 'best': {
      const top = Object.entries(sh.sold ?? {}).filter(([id]) => live.includes(id)).sort((a, b) => b[1].dh - a[1].dh).slice(0, 3).map(([id]) => id);
      if (!top.length) return edit ? '<section class="ws-sec"><h3>Bestseller</h3><p class="ws-mu">Erscheint nach den ersten Verkäufen.</p></section>' : '';
      return `<section class="ws-sec"><h3>Bestseller</h3><div class="ws-row3">${top.map((id, i) => `<button class="ws-mini" data-ws-prod="${id}"><i>${i + 1}</i>${prodIcon(id, 44)}<b>${esc(SH.productName(id))}</b></button>`).join('')}</div></section>`;
    }
    case 'products': return `<section class="ws-sec" id="ws-products"><h3>Alle Produkte</h3><div class="${list ? 'ws-list' : 'ws-grid'}">${live.map((id) => card(s, sh, id, list)).join('') || '<p class="ws-mu">Gerade ist nichts online.</p>'}</div></section>`;
    case 'bundles': {
      const B = SH.liveBundles(s);
      if (!B.length) return edit ? '<section class="ws-sec"><h3>Bundles</h3><p class="ws-mu">Lege im Tab „Waren“ ein Bundle an.</p></section>' : '';
      return `<section class="ws-sec"><h3>Sparpakete</h3>${B.map((b) => `<div class="ws-bundle"><span class="ws-thumbs">${b.items.map((id) => prodIcon(id, 30)).join('')}</span><span class="ws-it"><b>${esc(b.name)}</b><span>${b.items.map((id) => esc(SH.productName(id))).join(' + ')}</span></span><span class="ws-price"><b>${dh(SH.bundlePrice(s, b))}</b><em>−${b.disc} %</em></span></div>`).join('')}</section>`;
    }
    case 'countdown': {
      if (!sh.code) return edit ? '<section class="ws-count off"><b>Rabatt-Countdown</b><span>Erscheint, wenn du eine Rabattaktion startest.</span></section>' : '';
      const h = Math.max(0, Math.round(sh.code.hours ?? 0));
      return `<section class="ws-count"><b>Code ${esc(sh.code.name)} · −${sh.code.pct} %</b><span>Noch <i>${Math.floor(h / 24)}</i> Tage <i>${h % 24}</i> Stunden</span></section>`;
    }
    case 'reviews': {
      const R = (sh.reviews ?? []).slice(0, 3);
      return `<section class="ws-sec"><h3>Das sagen Kunden</h3>${R.map((r) => `<div class="ws-rev">${stars(r.stars)}<p>„${esc(r.text)}“</p><span>${esc(r.who)}</span></div>`).join('') || '<p class="ws-mu">Noch keine Bewertungen.</p>'}</section>`;
    }
    case 'trust': {
      const sp = SH.SHIPPING[sh.ship];
      return `<section class="ws-trust"><div>${SVG.ship}<b>${esc(sp.name)}</b><span>${sp.days ? `${sp.days} Tag${sp.days > 1 ? 'e' : ''}` : 'Am selben Tag'}</span></div><div>${SVG.shield}<b>Diskret</b><span>${sh.crypto ? 'Zahlung mit Krypto' : 'Neutral verpackt'}</span></div><div>${SVG.star}<b>${sh.rating.toFixed(1).replace('.', ',')} Sterne</b><span>${fmt(sh.reviews?.length ?? 0)} Bewertungen</span></div></section>`;
    }
    case 'about': return `<section class="ws-sec"><h3>Über uns</h3><p class="ws-text">${esc(st.about || defaultAbout(sh))}</p></section>`;
    case 'faq': {
      const sp = SH.SHIPPING[sh.ship], R = SH.regionOf(sh);
      const qa = [['Wohin liefert ihr?', R.name === 'Umland' ? 'In die Städte in der Nähe.' : `${R.name}. ${R.text}`], ['Wie lange dauert es?', sp.days ? `Meist ${sp.days} Tag${sp.days > 1 ? 'e' : ''}${R.days ? `, ins Ausland etwas länger` : ''}.` : 'Noch am selben Tag.'], ['Wie wird verpackt?', sh.ship === 'pizza' ? 'Im Pizzakarton – niemand merkt etwas.' : 'Geruchsdicht und ohne Absender.']];
      return `<section class="ws-sec"><h3>Fragen & Antworten</h3>${qa.map(([q, a]) => `<details class="ws-faq"><summary>${q}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;
    }
  }
  return '';
}

/** Ganze Seite. page = 'home' | 'prod:<id>' | 'cart'. cart = [{id, g}] */
export function siteHTML(s, page = 'home', cart = [], edit = false) {
  const sh = SH.ensureShop(s), st = SH.ensureSite(sh), n = cart.length;
  const head = `<header class="ws-head"><button class="ws-brand" data-ws-go="home">${siteLogo(sh, 32)}<span><b>${esc(sh.name)}</b><small>${sh.mode === 'tarn' ? 'Kräuter · Tee · Natur' : 'Premium aus dem Rif'}</small></span></button><button class="ws-cartbtn" data-ws-go="cart" aria-label="Warenkorb">${SVG.cart}${n ? `<i>${n}</i>` : ''}</button></header>`;
  let main = '';
  if (page.startsWith('prod:')) {
    const id = page.slice(5), p = SH.productOf(s, id), pr = SH.salePrice(s, id);
    const st2 = SH.isHash(id) ? null : strainOf(id);
    main = `<section class="ws-pd"><div class="ws-pimg">${prodIcon(id, 150)}</div>${p.badge ? `<em class="ws-badge">${SH.BADGES[p.badge]}</em>` : ''}
      <h2>${esc(prodName(sh, id))}</h2><p class="ws-mu">${esc(st2?.text ?? st2?.desc ?? (SH.isHash(id) ? 'Gepresst in der eigenen Presse.' : ''))}</p>
      <div class="ws-packs">${SH.PACKS.map((g, i) => `<button class="${i === 0 ? 'on' : ''}" data-ws-pack="${g}"><b>${g} g</b><span>${dh(pr * g / 100 * (g >= 500 ? 0.85 : g >= 250 ? 0.92 : 1))}</span></button>`).join('')}</div>
      <button class="ws-buy" data-ws-add="${id}">In den Warenkorb</button>
      <p class="ws-mu ws-small">Versand: ${esc(SH.SHIPPING[sh.ship].name)} · ${stars(sh.rating)}</p></section>`;
  } else if (page === 'cart') {
    const rows = cart.map((c, i) => { const pr = SH.salePrice(s, c.id) * c.g / 100 * (c.g >= 500 ? 0.85 : c.g >= 250 ? 0.92 : 1); return { ...c, pr, i }; });
    const sum = rows.reduce((a, r) => a + r.pr, 0), ship = SH.SHIPPING[sh.ship].cost + SH.regionOf(sh).ship;
    main = `<section class="ws-sec"><h3>Warenkorb</h3>${rows.map((r) => `<div class="ws-crow"><span class="ws-thumb">${prodIcon(r.id, 34)}</span><span class="ws-it"><b>${esc(SH.productName(r.id))}</b><span>${r.g} g</span></span><b>${dh(r.pr)}</b><button class="ws-x" data-ws-del="${r.i}" aria-label="Entfernen">×</button></div>`).join('') || '<p class="ws-mu">Dein Warenkorb ist leer.</p>'}
      ${rows.length ? `<div class="ws-sum"><span>Versand</span><b>${dh(ship)}</b></div><div class="ws-sum big"><span>Gesamt</span><b>${dh(sum + ship)}</b></div><button class="ws-buy" data-ws-checkout>Zur Kasse</button>` : '<button class="ws-buy" data-ws-go="home">Weiter einkaufen</button>'}</section>`;
  } else {
    main = st.blocks.map((k) => block(s, sh, k, edit)).join('');
  }
  return `<div class="ws-site layout-${st.layout}" style="${siteVars(sh)}">${head}${main}<footer class="ws-foot">© ${esc(sh.name)} · ${esc(SH.siteUrl(sh))}</footer></div>`;
}

/** Handy-Browser mit Adresszeile, Seitenverlauf, Warenkorb und Live-Käufer-Meldungen */
export function createBrowser(api) {
  const root = document.createElement('div');
  root.id = 'webbrowser'; root.className = 'hidden';
  root.innerHTML = `<div class="wb-bar"><button id="wb-back" aria-label="Zurück">${SVG.back}</button><div class="wb-url"><span class="wb-lock">${SVG.lock}</span><span id="wb-addr"></span></div><button id="wb-reload" aria-label="Neu laden">${SVG.reload}</button><button id="wb-x" aria-label="Schließen">×</button></div>
    <div class="wb-load" id="wb-load"></div><div class="wb-page" id="wb-page"></div><div class="wb-live" id="wb-live"></div><div class="wb-online" id="wb-online"></div>`;
  document.getElementById('app').appendChild(root);
  const $ = (id) => document.getElementById(id), pageEl = $('wb-page');
  let hist = ['home'], cart = [], pack = 100, lastOrder = 0, timer = 0, liveT = 0;
  const cur = () => hist[hist.length - 1];

  function go(p, push = true) {
    if (push && p !== cur()) hist.push(p);
    const bar = $('wb-load'); bar.classList.remove('run'); void bar.offsetWidth; bar.classList.add('run');
    pack = 100; draw(); pageEl.scrollTop = 0;
  }
  function draw() {
    const s = api.s, sh = s.shop, p = cur();
    $('wb-addr').textContent = SH.siteUrl(sh) + (p === 'cart' ? '/warenkorb' : p.startsWith('prod:') ? `/produkt/${p.slice(5).replace(':', '-')}` : '');
    pageEl.innerHTML = siteHTML(s, p, cart);
    pageEl.querySelectorAll('[data-ws-go]').forEach((b) => b.addEventListener('click', () => { const g = b.dataset.wsGo; if (g === 'products') { pageEl.querySelector('#ws-products')?.scrollIntoView({ behavior: 'smooth' }); if (!pageEl.querySelector('#ws-products')) go('home'); } else go(g); }));
    pageEl.querySelectorAll('[data-ws-prod]').forEach((b) => b.addEventListener('click', () => go(`prod:${b.dataset.wsProd}`)));
    pageEl.querySelectorAll('[data-ws-pack]').forEach((b) => b.addEventListener('click', () => { pack = +b.dataset.wsPack; pageEl.querySelectorAll('[data-ws-pack]').forEach((x) => x.classList.toggle('on', x === b)); }));
    pageEl.querySelector('[data-ws-add]')?.addEventListener('click', (e) => { cart.push({ id: e.currentTarget.dataset.wsAdd, g: pack }); api.clickSound?.(); draw(); live('Im Warenkorb gelandet.', true); });
    pageEl.querySelectorAll('[data-ws-del]').forEach((b) => b.addEventListener('click', () => { cart.splice(+b.dataset.wsDel, 1); draw(); }));
    pageEl.querySelector('[data-ws-checkout]')?.addEventListener('click', () => { live('Das ist dein eigener Shop – hier kaufst du nicht selbst ein.', true); });
    $('wb-online').innerHTML = `<i></i>${fmt(Math.max(1, SH.shopEstimate(s).visitors / 24 / 6 * (0.8 + Math.random() * 0.4)))} gerade online`;
  }
  function live(text, own) {
    const el = document.createElement('div'); el.className = `wb-toast ${own ? 'own' : ''}`; el.innerHTML = text;
    const box = $('wb-live'); box.appendChild(el); while (box.children.length > 2) box.firstChild.remove();
    setTimeout(() => el.classList.add('out'), 3200); setTimeout(() => el.remove(), 3700);
  }
  function tick() {
    const sh = api.s.shop; if (!sh?.open) return;
    const fresh = sh.orders.filter((o) => o.id > lastOrder).slice(0, 2);
    if (fresh.length && Date.now() - liveT > 1800) {
      const o = fresh[fresh.length - 1]; liveT = Date.now(); lastOrder = Math.max(lastOrder, o.id);
      const what = o.bundle ? `das Bundle „${esc(o.bundle)}“` : o.sampler ? 'ein Probierpaket' : `${o.grams} g ${esc(SH.productName(o.product))}`;
      live(`<span class="wb-ico">${prodIcon(o.product, 26)}</span><span><b>${esc(o.who.split(' · ')[0])}</b>${o.who.includes(' · ') ? ` aus ${esc(o.who.split(' · ')[1])}` : ''} hat gerade ${what} gekauft</span>`);
    }
  }
  function open(page = 'home') {
    const sh = api.s.shop; lastOrder = sh.orders[0]?.id ?? 0;
    hist = [page]; root.classList.remove('hidden'); go(page, false);
    clearInterval(timer); timer = setInterval(tick, 700);
  }
  function close() { root.classList.add('hidden'); clearInterval(timer); }
  $('wb-x').onclick = close;
  $('wb-back').onclick = () => { if (hist.length > 1) { hist.pop(); go(cur(), false); } else close(); };
  $('wb-reload').onclick = () => go(cur(), false);
  return { open, close, isOpen: () => !root.classList.contains('hidden') };
}
