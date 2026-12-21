// Online-Shop: eigene Produkte, Preise, Versand, Werbung, Bestellungen, Bewertungen. Läuft stündlich im Hintergrund.
// Zwei Modi: Darknet (höhere Preise, mehr Risiko) und Tarn-Shop (wirkt wie ein Kräuterladen, weniger Risiko).
// Alles abstrakte Spielmechanik.

import { clamp, rand, pay, gain, note, freeCash, gate } from './economy.js';
import { strainOf, HASH_LINES, BRAND_LEVELS, vzCap } from './data.js';

export const SHOP_COST = 5000;
export const MODES = {
  darknet: { name: 'Darknet-Shop', short: 'Darknet', price: 4.0, visitors: 150, risk: 1.0, text: 'Anonym, teuer, gefragt – aber jede Bestellung hinterlässt Spuren.' },
  tarn: { name: 'Tarn-Shop', short: 'Tarn-Shop', price: 2.8, visitors: 110, risk: 0.4, text: 'Nach außen ein Kräuter- und Tee-Laden. Weniger Gewinn, kaum Aufsehen.' },
};
export const THEMES = {
  clean: { name: 'Clean', bg: '#f6f4ef', card: '#ffffff', text: '#1d2433', muted: '#6b7488', bonus: 1.0 },
  dark: { name: 'Dark', bg: '#0f1115', card: '#1b1e26', text: '#eef2fb', muted: '#8a93a8', bonus: 1.04 },
  street: { name: 'Street', bg: '#1a1410', card: '#2a2018', text: '#ffe9c8', muted: '#c8a982', bonus: 1.06 },
  souk: { name: 'Souk', bg: '#f3e6cf', card: '#fff8ec', text: '#3a2614', muted: '#8a6a44', bonus: 1.03 },
};
export const COLORS = ['#ff5a3c', '#2fb36a', '#3a7bff', '#b469ff', '#f4b23a', '#1d2433', '#e5484d', '#14b8a6', '#ec4899', '#84cc16'];
// Webseiten-Baukasten: Startseite aus Blöcken, freies Design (rein optisch)
export const SITE_BLOCKS = {
  hero: { name: 'Banner', text: 'Großes Titelbild mit deinem Spruch.' },
  best: { name: 'Bestseller', text: 'Die drei meistverkauften Produkte.' },
  products: { name: 'Alle Produkte', text: 'Dein ganzes Sortiment.', fixed: true },
  bundles: { name: 'Bundles', text: 'Deine Sparpakete.' },
  countdown: { name: 'Rabatt-Countdown', text: 'Zeigt die laufende Rabattaktion mit Restzeit.' },
  reviews: { name: 'Bewertungen', text: 'Die neuesten Kundenstimmen.' },
  trust: { name: 'Vorteile', text: 'Versand, Bezahlung und Bewertung auf einen Blick.' },
  about: { name: 'Über uns', text: 'Ein Text über deinen Shop.' },
  faq: { name: 'Fragen & Antworten', text: 'Häufige Fragen zu Lieferung und Bezahlung.' },
};
export const MAX_BLOCKS = 8;
export const FONTS = {
  modern: { name: 'Modern', css: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
  klassisch: { name: 'Klassisch', css: "Georgia, 'Times New Roman', serif" },
  technik: { name: 'Technik', css: 'ui-monospace, Menlo, Consolas, monospace' },
  rund: { name: 'Verspielt', css: "'Trebuchet MS', 'Comic Sans MS', sans-serif" },
};
export const CORNERS = { rund: { name: 'Rund', r: 18 }, weich: { name: 'Weich', r: 9 }, eckig: { name: 'Eckig', r: 0 } };
export const LOGOS = ['letter', 'leaf', 'gem', 'star', 'herz', 'drop', 'shield', 'olive'];
export function ensureSite(sh) {
  sh.site ??= { font: 'modern', corner: 'rund', layout: 'raster', logo: 'letter', hero: '', about: '', blocks: ['hero', 'best', 'products', 'reviews', 'trust'] };
  if (!sh.site.blocks.includes('products')) sh.site.blocks.push('products');
  return sh.site;
}
export function addBlock(sh, k) {
  const st = ensureSite(sh);
  if (!SITE_BLOCKS[k] || st.blocks.includes(k)) return { ok: false };
  if (st.blocks.length >= MAX_BLOCKS) return { ok: false, why: `Höchstens ${MAX_BLOCKS} Blöcke auf der Startseite.` };
  st.blocks.push(k); return { ok: true };
}
export function removeBlock(sh, k) { const st = ensureSite(sh); if (SITE_BLOCKS[k]?.fixed) return { ok: false, why: 'Die Produktliste bleibt immer drin.' }; st.blocks = st.blocks.filter((x) => x !== k); return { ok: true }; }
export function moveBlock(sh, k, d) { const b = ensureSite(sh).blocks, i = b.indexOf(k), j = i + d; if (i < 0 || j < 0 || j >= b.length) return { ok: false }; [b[i], b[j]] = [b[j], b[i]]; return { ok: true }; }
/** Preis eines Bundles im Shop (je Sorte 100 g) */
export const bundlePrice = (s, B) => B.items.reduce((a, id) => a + salePrice(s, id), 0) * (1 - B.disc / 100);
/** Fiktive Adresse des Shops */
export function siteUrl(sh) {
  const slug = (sh.name || 'shop').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '') || 'shop';
  if (sh.mode === 'tarn') return `www.${slug}.shop`;
  let h = 0; for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `${slug.slice(0, 10)}${h.toString(36).slice(0, 6)}.onion`;
}
export const SHIPPING = {
  kurier: { name: 'Kurier', cost: 6, days: 1, risk: 1.0, text: 'Ein Fahrer bringt die Pakete – schnell, aber auffällig.' },
  box: { name: 'Paketbox', cost: 3, days: 2, risk: 0.6, text: 'Abholung an Packstationen. Günstig, langsamer.' },
  drohne: { name: 'Express-Drohne', cost: 14, days: 0, risk: 0.45, text: 'Lieferung am selben Tag. Teuer, Kunden lieben es.' },
  pizza: { name: 'Pizza-Roller', cost: 5, days: 0, risk: 0.55, text: 'Ware im Pizzakarton, ein Roller bringt sie noch am selben Tag. Sieht aus wie eine ganz normale Pizzalieferung.' },
};
export const PACKS = [100, 250, 500];
export const BADGES = { '': 'Kein', neu: 'Neu', best: 'Bestseller', limit: 'Limitiert' };
const NICK = ['nightowl', 'atlas', 'greenfox', 'rifrider', 'sahara', 'kif_lover', 'moonwalker', 'casa_k', 'tanger77', 'blueberry', 'zenmaster', 'nomad', 'falcon', 'lowkey', 'medina'];
const NAMES = ['Lina', 'Yassin', 'Marco', 'Sofia', 'Karim', 'Elena', 'Jonas', 'Amina', 'Luca', 'Nora', 'Tarek', 'Mia', 'Omar', 'Lea', 'Rayan'];
const CITIES = ['Tanger', 'Casablanca', 'Rabat', 'Fès', 'Marrakesch', 'Agadir', 'Tétouan', 'Oujda'];
export const HASCH = 'hasch';

// Werbekanäle: Regler 0–100, Ausgaben steigen kubisch bis max DH/Tag. reach = Besucher, conv = Kauflust, attn = Spuren
export const CHANNELS = {
  social: { name: 'Social Media', max: 1.2e6, reach: 1, conv: 0, attn: 1, text: 'Posts, Storys und Gruppen. Solide Reichweite.' },
  influencer: { name: 'Influencer', max: 2e6, reach: 0.7, conv: 0.1, attn: 1.3, text: 'Bekannte Gesichter empfehlen deinen Shop. Weniger Besucher, aber viel mehr Käufer.' },
  flyer: { name: 'Flyer & Mundpropaganda', max: 2e5, reach: 0.45, conv: 0.03, attn: 0.35, text: 'Zettel in Cafés, Rabatte für Freunde. Günstig und unauffällig.' },
  plakat: { name: 'Plakatwände', max: 3e6, reach: 1.4, conv: 0, attn: 1.6, text: 'Riesige Reichweite. Im Tarn-Shop kaum auffällig, im Darknet-Shop sehr.' },
};
export const chSpend = (v, k) => (v > 0 ? CHANNELS[k].max * Math.pow(v / 100, 3) : 0);
export const adSpend = (sh) => Object.entries(sh.ch ?? {}).reduce((a, [k, v]) => a + (CHANNELS[k] ? chSpend(v, k) : 0), 0);
const chPow = (v, k) => Math.pow(Math.log(1 + chSpend(v, k) / 600), 0.85);
/** Zusätzliche Besucher je Kanal (als Faktor-Anteil) */
export const chReach = (sh, k) => CHANNELS[k].reach * 2.2 * chPow(sh.ch?.[k] ?? 0, k);
// Liefergebiete: reach = mehr Besucher, days = längere Lieferung, ship = Mehrkosten je Paket, risk = Spuren
export const REGIONS = [
  { name: 'Umland', cost: 0, reach: 0, days: 0, ship: 0, risk: 1, cities: null, text: 'Die Städte in der Nähe.' },
  { name: 'Landesweit', cost: 50000, reach: 0.5, days: 0, ship: 2, risk: 1.05, cities: null, text: 'Lieferung ins ganze Land.' },
  { name: 'Nachbarländer', cost: 400000, reach: 1, days: 1, ship: 6, risk: 1.15, cities: ['Sevilla', 'Lissabon', 'Algier', 'Málaga', 'Tunis'], text: 'Über die Grenze – ein Tag länger unterwegs.' },
  { name: 'Kontinent', cost: 3000000, reach: 1.8, days: 1, ship: 12, risk: 1.25, cities: ['Paris', 'Berlin', 'Mailand', 'Amsterdam', 'Wien', 'Prag'], text: 'Kunden in vielen Ländern, gut versteckte Pakete.' },
  { name: 'Weltweit', cost: 25000000, reach: 3, days: 2, ship: 20, risk: 1.4, cities: ['New York', 'Tokio', 'Sydney', 'Toronto', 'Dubai', 'São Paulo'], text: 'Bestellungen aus aller Welt. Lange Wege, große Nachfrage.' },
];
export const regionOf = (sh) => REGIONS[sh.region ?? 0] ?? REGIONS[0];
export const MAX_BUNDLES = 3;

export function ensureShop(s) {
  s.shop ??= {
    open: false, name: '', mode: 'darknet', theme: 'dark', color: 0, products: {}, ship: 'kurier', ads: 20, crypto: false, vpn: false,
    capacity: 0, stockPct: 25, code: null, orders: [], reviews: [], days: [], today: { visitors: 0, orders: 0, revenue: 0 }, customers: 0, regulars: 0, nextOrder: 1, rating: 4.2,
  };
  const sh = s.shop;
  // Alte Spielstände: einziges Werbebudget (ads × 14 DH) wird zum Social-Media-Regler
  if (!sh.ch) { const spend = (sh.ads ?? 20) * 14; sh.ch = { social: Math.round(100 * Math.cbrt(spend / CHANNELS.social.max) * 10) / 10, influencer: 0, flyer: 0, plakat: 0 }; }
  sh.region ??= 0; sh.bundles ??= []; sh.sampler ??= false; sh.sold ??= {}; ensureSite(sh);
  return sh;
}

/** Welche Produkte kann man einstellen? Sorten, die gerade wachsen, plus Hasch mit Presse */
export function listable(s) {
  const ids = [...new Set(s.fields.map((f) => f.strain))];
  if ((s.upgrades.presse ?? 0) > 0) { ids.push(HASCH); for (const h of s.hashLines ?? []) if (HASH_LINES[h]) ids.push(`${HASCH}:${h}`); }
  return ids;
}
export function productOf(s, id) {
  const sh = ensureShop(s);
  return (sh.products[id] ??= { online: false, price: 1.0, badge: isHash(id) ? 'limit' : '', discount: 0 });
}
export const isHash = (id) => id === HASCH || String(id).startsWith(HASCH + ':');
export const hashLineOf = (id) => HASH_LINES[String(id).split(':')[1]] ?? null;
export const productName = (id) => (id === HASCH ? 'Hasch-Platte' : isHash(id) ? (hashLineOf(id)?.name ?? 'Hasch-Platte') : strainOf(id).crop === 'koka' ? `Koka-Tee ${strainOf(id).name.replace(/^Koka /, '')}` : strainOf(id).name);
/** Richtpreis pro 100 g, an dem Kunden den Preis messen */
export function refPrice(s, id) {
  const sh = ensureShop(s), m = MODES[sh.mode];
  const st = isHash(id) ? { price: hashLineOf(id)?.price ?? 1.55 } : strainOf(id);
  return (s.market.price / 10) * st.price * (0.7 + s.quality / 100 * 0.6) * m.price * (isHash(id) ? 1 + (s.upgrades.presse ?? 1) * 0.15 : 1) * (1 + (BRAND_LEVELS[s.brand?.level ?? 0]?.price ?? 0));
}
export const salePrice = (s, id) => { const p = productOf(s, id); return refPrice(s, id) * p.price * (1 - p.discount / 100) * (1 - (ensureShop(s).code?.pct ?? 0) / 100); };
/** Pack-/Versandkapazität pro Tag */
export const capacity = (s) => 12 + s.workers.length * 3 + (PACK_UP[ensureShop(s).capacity ?? 0]?.cap ?? 0) + vzCap(s);

/** Kennzahlen für die Übersicht (Schätzung pro Tag) */
export function shopEstimate(s) {
  const sh = ensureShop(s), m = MODES[sh.mode], th = THEMES[sh.theme] ?? THEMES.dark;
  const live = listable(s).filter((id) => productOf(s, id).online);
  const adMul = 1 + Object.keys(CHANNELS).reduce((a, k) => a + chReach(sh, k), 0), reg = regionOf(sh);
  const visitors = sh.open && live.length ? m.visitors * adMul * (0.45 + sh.rating / 5 * 0.75) * th.bonus * Math.min(1.6, 0.85 + live.length * 0.12) * (1 + s.reputation / 250) * (1 + reg.reach) : 0;
  let conv = 0, avgPrice = 0;
  for (const id of live) {
    const p = productOf(s, id), attract = Math.pow(1 / Math.max(0.3, p.price * (1 - p.discount / 100) * (1 - (sh.code?.pct ?? 0) / 100)), 1.7);
    conv += 0.06 * attract * (p.badge ? 1.08 : 1); avgPrice += salePrice(s, id);
  }
  if (live.length) { conv = Math.min(0.32, conv / live.length * (0.6 + sh.rating / 5 * 0.6) * (sh.ship === 'drohne' ? 1.25 : sh.ship === 'pizza' ? 1.12 : sh.ship === 'box' ? 0.9 : 1)); avgPrice /= live.length; }
  conv *= 1 + (loyal(sh).conv ?? 0);
  // Kanäle mit Kauflust, Bundles und Probierpaket
  conv *= 1 + Object.keys(CHANNELS).reduce((a, k) => a + CHANNELS[k].conv * Math.min(1, chPow(sh.ch?.[k] ?? 0, k) / 6), 0);
  const nb = liveBundles(s).length; conv *= (1 + nb * 0.05) * (sh.sampler ? 1.12 : 1); conv = Math.min(0.42, conv);
  const orders = visitors * conv, packs = orders * 4.2 * (1 + (loyal(sh).big ?? 0) * Math.min(0.5, (sh.regulars ?? 0) / Math.max(1, sh.customers ?? 1))) * (1 + bundleShare(s) * 0.6);
  const ship = SHIPPING[sh.ship];
  const costs = sh.open ? adSpend(sh) + (sh.vpn && !sh.server ? 180 : 0) + orders * (ship.cost + reg.ship) + (sh.server ? 0 : 60) : 0;
  const revenue = packs * avgPrice * (sh.crypto ? 0.97 : 1);
  const risk = m.risk * ship.risk * (sh.crypto ? 0.7 : 1) * (sh.vpn || sh.server ? 0.65 : 1) * reg.risk;
  const adAttn = Object.keys(CHANNELS).reduce((a, k) => a + chPow(sh.ch?.[k] ?? 0, k) * (k === 'plakat' && sh.mode === 'tarn' ? 0.35 : CHANNELS[k].attn), 0) * 0.12;
  return { visitors, conv, orders, packs, kg: packs / 10, revenue, costs, profit: revenue - costs, attn: orders * 0.09 * risk + (sh.open ? adAttn : 0), capacity: capacity(s), avgPrice, live: live.length, adSpend: adSpend(sh), region: reg };
}

export function openShop(s, cfg) {
  const sh = ensureShop(s);
  if (sh.open) return { ok: false };
  if (freeCash(s) < SHOP_COST) return { ok: false, why: `Zu wenig freies Geld (${SHOP_COST.toLocaleString('de-DE')} DH).` };
  pay(s, SHOP_COST, 'kaeufe');
  Object.assign(sh, cfg, { open: true, since: s.day });
  for (const id of listable(s)) productOf(s, id).online = true;
  note(s, `Dein Online-Shop „${sh.name}“ ist live.`, 'good', 'markt');
  return { ok: true };
}

function customer(s) {
  const sh = s.shop;
  if (sh.mode === 'darknet') return `${NICK[Math.floor(rand(s) * NICK.length)]}${Math.floor(rand(s) * 900 + 100)}`;
  const reg = regionOf(sh), far = reg.cities && rand(s) < Math.min(0.75, reg.reach / (1 + reg.reach)), list = far ? reg.cities : CITIES;
  return `${NAMES[Math.floor(rand(s) * NAMES.length)]} · ${list[Math.floor(rand(s) * list.length)]}`;
}

/** Eine Spielstunde Shop. Gibt Ereignisse zurück (Versand für die 3D-Welt, wichtige Meldungen). */
export function shopHour(s) {
  const sh = ensureShop(s), out = [];
  if (!sh.open) return out;
  const e = shopEstimate(s);
  // Kosten laufen stündlich
  const fixed = (adSpend(sh) + (sh.vpn && !sh.server ? 180 : 0) + (sh.server ? 0 : 60)) / 24;
  sh.today.spend = (sh.today.spend ?? 0) + fixed;
  pay(s, fixed, 'shop');
  // Tageskurve: abends mehr Besucher
  const curve = [0.3, 0.2, 0.15, 0.1, 0.1, 0.2, 0.4, 0.6, 0.8, 0.9, 1, 1.1, 1.2, 1.1, 1, 1, 1.1, 1.3, 1.5, 1.7, 1.8, 1.6, 1.1, 0.6][s.hour];
  const v = e.visitors / 24 * curve;
  sh.today.visitors += v;
  const n = Math.floor(v * e.conv + rand(s));
  const live = listable(s).filter((id) => productOf(s, id).online);
  for (let k = 0; k < n && live.length; k++) {
    // Kunde wählt ein Produkt: günstiger und mit Abzeichen = beliebter
    const weights = live.map((id) => { const p = productOf(s, id); return (p.badge ? 1.25 : 1) / Math.max(0.3, p.price * (1 - p.discount / 100)); });
    let r = rand(s) * weights.reduce((a, b) => a + b, 0), id = live[0];
    for (let q = 0; q < live.length; q++) { r -= weights[q]; if (r <= 0) { id = live[q]; break; } }
    const pack = PACKS[rand(s) < 0.45 ? 0 : rand(s) < 0.75 ? 1 : 2], qty = 1 + Math.floor(rand(s) * (pack === 500 ? 1.5 : 3));
    const repeat = sh.customers > 5 && rand(s) < Math.min(0.7, sh.regulars / Math.max(1, sh.customers) + 0.1 + (loyal(sh).rep ?? 0));
    let grams = pack * qty * (repeat && loyal(sh).big ? 1 + Math.round(loyal(sh).big * 2) / 2 : 1), price = salePrice(s, id) * grams / 100 * (sh.crypto ? 0.97 : 1), extra = {};
    const bl = liveBundles(s), rb = rand(s);
    if (bl.length && rb < bundleShare(s)) {   // Bundle: je Sorte 100 g (oder 250 g), mit Bundle-Rabatt
      const B = bl[Math.floor(rand(s) * bl.length)], g = rand(s) < 0.3 ? 250 : 100;
      grams = g * B.items.length; price = B.items.reduce((a, it) => a + salePrice(s, it) * g / 100, 0) * (1 - B.disc / 100) * (sh.crypto ? 0.97 : 1);
      extra = { bundle: B.name, items: B.items }; id = B.items[0];
    } else if (sh.sampler && !repeat && rb < bundleShare(s) + 0.14) {   // Probierpaket: 3 × 10 g, sehr günstig, macht oft Stammkunden
      grams = 30; price = salePrice(s, id) * 0.3 * 0.6; extra = { sampler: true };
    }
    const o = { id: sh.nextOrder++, who: customer(s), product: id, grams, total: Math.round(price), status: 'neu', t: s.day * 24 + s.hour, ship: sh.ship, repeat, ...extra };
    const so = (sh.sold[extra.bundle ? `bundle:${extra.bundle}` : id] ??= { g: 0, dh: 0, n: 0 }); so.g += grams; so.dh += price; so.n++;
    sh.orders.unshift(o); if (sh.orders.length > 60) sh.orders.length = 60;
    gain(s, price, 'online');
    sh.today.orders++; sh.today.revenue += price; sh.customers++; if (repeat) sh.regulars++;
    pay(s, SHIPPING[sh.ship].cost + regionOf(sh).ship, 'shop');
    s.attention = clamp(s.attention + e.attn / Math.max(1, e.orders));
    out.push({ kind: 'order', order: o });
  }
  if (sh.code) { sh.code.hours--; if (sh.code.hours <= 0) { out.push(note(s, `Rabattcode ${sh.code.name} ist abgelaufen.`, 'info', 'markt')); sh.code = null; } }
  // Verpacken und Versenden: begrenzte Kapazität, Ware kommt aus dem Lager
  let cap = capacity(s) / 24 + (sh.packCarry ?? 0);
  for (const o of [...sh.orders].reverse()) {
    if (o.status === 'neu' || o.status === 'wartet') {
      if (cap < 1) break;
      const kg = o.grams / 1000;
      if (s.inventory < kg) { o.status = 'wartet'; continue; }
      s.inventory -= kg; o.status = 'verpackt'; o.packed = s.day * 24 + s.hour; cap -= 1;
    } else if (o.status === 'verpackt' && s.day * 24 + s.hour - o.packed >= 2) {
      o.status = 'verschickt'; o.sent = s.day * 24 + s.hour;
      out.push({ kind: 'ship', ship: o.ship });
    } else if (o.status === 'verschickt' && s.day * 24 + s.hour - o.sent >= Math.max(3, (SHIPPING[o.ship].days + Math.max(0, regionOf(sh).days - fastShip(sh))) * 24)) {
      o.status = 'zugestellt';
      if (o.sampler && rand(s) < 0.5) sh.regulars++;
      // Bewertung: Qualität, Wartezeit und Preis
      if (rand(s) < 0.45) {
        const wait = (s.day * 24 + s.hour - o.t) / 24, p = productOf(s, o.product);
        let stars = 2.6 + s.quality / 100 * 2.4 - Math.max(0, wait - 1.5) * 0.7 - Math.max(0, p.price - 1.1) * 1.6 + (o.ship === 'drohne' ? 0.4 : o.ship === 'pizza' ? 0.3 : 0) + (rand(s) - 0.5) * 1.2;
        stars = Math.max(1, Math.min(5, Math.round(stars)));
        const texts = { 5: ['Top Qualität, schnell da!', 'Wie immer perfekt.', 'Bester Shop im Rif.'], 4: ['Gute Ware, gerne wieder.', 'Passt, Lieferung ok.'], 3: ['Geht so, etwas teuer.', 'Okay, aber hat gedauert.'], 2: ['Zu lange gewartet.', 'Qualität war schon besser.'], 1: ['Nie wieder.', 'Kam viel zu spät an.'] };
        sh.reviews.unshift({ who: o.who, stars, text: texts[stars][Math.floor(rand(s) * texts[stars].length)], product: o.product, day: s.day });
        if (sh.reviews.length > 40) sh.reviews.length = 40;
        const last = sh.reviews.slice(0, 25); sh.rating = last.reduce((a, r) => a + r.stars, 0) / last.length;
      }
    }
  }
  sh.packCarry = Math.min(3, Math.max(0, cap));
  // Lange wartende Bestellungen ärgern Kunden
  const waiting = sh.orders.filter((o) => o.status === 'wartet' && s.day * 24 + s.hour - o.t > 30).length;
  if (waiting && s.hour === 12) { sh.rating = Math.max(1, sh.rating - 0.05 * waiting); if ((s.flags.warnShop ?? 0) <= s.day) { s.flags.warnShop = s.day + 2; out.push(note(s, `${waiting} Online-Bestellungen warten auf Ware. Lager auffüllen oder Produkte offline nehmen.`, 'warn', 'markt')); } }
  // Tagesabschluss
  if (s.hour === 23) {
    sh.days.push({ day: s.day, visitors: Math.round(sh.today.visitors), orders: sh.today.orders, revenue: Math.round(sh.today.revenue), spend: Math.round(sh.today.spend ?? 0) });
    if (sh.days.length > 14) sh.days.shift();
    sh.today = { visitors: 0, orders: 0, revenue: 0, spend: 0 };
  }
  return out;
}

/** Bundles, deren Produkte alle online sind */
export function liveBundles(s) { const sh = ensureShop(s), ok = new Set(listable(s).filter((id) => productOf(s, id).online)); return sh.bundles.filter((B) => B.items.every((it) => ok.has(it))); }
export const bundleShare = (s) => Math.min(0.35, liveBundles(s).length * 0.12);
export function addBundle(s, items, disc) {
  const sh = ensureShop(s);
  if (sh.bundles.length >= MAX_BUNDLES) return { ok: false, why: `Höchstens ${MAX_BUNDLES} Bundles.` };
  const it = [...new Set(items)].filter((id) => listable(s).includes(id));
  if (it.length < 2 || it.length > 3) return { ok: false, why: 'Wähle 2 oder 3 Produkte.' };
  const names = ['Duo', 'Trio'], base = ['Probier', 'Genießer', 'Sammler', 'Rif', 'Atlas'][(sh.nextBundle ?? 0) % 5];
  sh.nextBundle = (sh.nextBundle ?? 0) + 1;
  sh.bundles.push({ name: `${base}-${names[it.length - 2]}`, items: it, disc: Math.max(0, Math.min(25, disc)) });
  return { ok: true };
}
export const removeBundle = (s, i) => { ensureShop(s).bundles.splice(i, 1); return { ok: true }; };
export function buyRegion(s) {
  const sh = ensureShop(s), next = REGIONS[(sh.region ?? 0) + 1];
  if (!next) return { ok: false, why: 'Du lieferst schon weltweit.' };
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'kaeufe'); sh.region = (sh.region ?? 0) + 1;
  note(s, `Online-Shop liefert jetzt: ${next.name}.`, 'good', 'markt');
  return { ok: true };
}

export function startCode(s, pct) {
  const sh = ensureShop(s), cost = pct * 60;
  if (freeCash(s) < cost) return { ok: false, why: `Zu wenig freies Geld (${cost.toLocaleString('de-DE')} DH).` };
  pay(s, cost, 'shop');
  sh.code = { name: `RIF${pct}`, pct, hours: 72 };
  note(s, `Rabattaktion gestartet: Code RIF${pct} (−${pct} %) für 3 Tage.`, 'good', 'markt');
  return { ok: true };
}
// Versandhaus: 16 Stufen (0–15). name = was neu dazukommt, cap = zusätzliche Pakete pro Tag
export const PACK_UP = [{ cost: 0, cap: 0, name: 'Kein Ausbau' }, { cost: 6000, cap: 15, name: 'Packtisch und Lieferwagen' }, { cost: 15000, cap: 30, name: 'Zweites Stockwerk' }, { cost: 32000, cap: 45, name: 'Laderampe' },
  { cost: 70000, cap: 70, name: 'Anbau mit Förderband' }, { cost: 150000, cap: 100, name: 'Zweiter Lieferwagen und Vordach' }, { cost: 320000, cap: 140, name: 'Packhalle' },
  { cost: 650000, cap: 190, name: 'Sortieranlage' }, { cost: 1300000, cap: 250, name: 'Drohnen-Dach' }, { cost: 2600000, cap: 330, name: 'Logistik-Zentrum mit Leuchtschrift' },
  { cost: 5500000, cap: 480, name: 'Hochregallager' }, { cost: 11000000, cap: 700, name: 'Roboter-Packstraße' }, { cost: 22000000, cap: 1000, name: 'LKW-Hof mit Ladetoren' },
  { cost: 45000000, cap: 1500, name: 'Frachtflieger-Vertrag' }, { cost: 90000000, cap: 2200, name: 'Verteilzentrum mit Drohnenschwarm' }, { cost: 180000000, cap: 3000, name: 'Fracht-Hub mit Leuchtturm' }];
/** Was die Ausbaustufe sichtbar und spürbar ändert (für die Karte im Shop-Menü) */
export const PACK_TEXT = ['', 'Erster Lieferwagen fährt aus.', 'Mehr Platz zum Packen.', 'Pakete werden direkt verladen.', 'Förderband vom Anbau zur Rampe.', 'Zweiter Lieferwagen.',
  'Große Packhalle.', 'Pakete sortieren sich selbst.', 'Drohnen starten vom Dach.', 'Leuchtschrift mit deinem Shop-Namen.',
  'Ein hohes Regallager neben der Halle – bis unters Dach voller Kisten.', 'Roboterarme packen auf dem Dach, ein Förderband läuft über die Brücke.', 'Eigene LKW fahren mit Shop-Paketen los.',
  'Frachtflieger holen Pakete für weite Liefergebiete ab. −1 Tag Lieferzeit ab Kontinent.', 'Ein zweiter Turm, ein ganzer Drohnenschwarm.', 'Ein leuchtender Turm mit Lichtstrahl – das größte Versandhaus der Gegend.'];
/** Weniger Liefertage durch Frachtflieger (ab Stufe 13, nur für Gebiete mit Zusatztagen) */
export const fastShip = (sh) => ((sh.capacity ?? 0) >= 13 ? 1 : 0);
export const SERVER_COST = 40000;
// Stammkunden-Programm: rep = zusätzliche Chance auf Wiederkehrer, conv = mehr Kauflust, big = Wiederkehrer kaufen mehr
export const LOYALTY = [{ name: 'Kein Programm' }, { name: 'Bronze-Karte', cost: 15000, rep: 0.1, conv: 0.05, big: 0.25 }, { name: 'Silber-Club', cost: 45000, rep: 0.18, conv: 0.1, big: 0.5 }, { name: 'Gold-VIP', cost: 120000, rep: 0.26, conv: 0.16, big: 0.8 }];
export function buyServer(s) {
  const sh = ensureShop(s);
  if (sh.server) return { ok: false };
  if (freeCash(s) < SERVER_COST) return { ok: false, why: `Zu wenig freies Geld (${SERVER_COST.toLocaleString('de-DE')} DH).` };
  pay(s, SERVER_COST, 'kaeufe'); sh.server = true; sh.vpn = true;
  note(s, 'Eigener Server läuft: Verschlüsselung und Grundgebühr kosten nichts mehr.', 'good', 'markt');
  return { ok: true };
}
export function buyLoyalty(s) {
  const sh = ensureShop(s), next = LOYALTY[(sh.loyalty ?? 0) + 1];
  if (!next) return { ok: false, why: 'Höchste Stufe erreicht.' };
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'kaeufe'); sh.loyalty = (sh.loyalty ?? 0) + 1;
  note(s, `Stammkunden-Programm: ${next.name} gestartet.`, 'good', 'markt');
  return { ok: true };
}
const loyal = (sh) => LOYALTY[sh.loyalty ?? 0] ?? LOYALTY[0];
export function upgradePacking(s) {
  const sh = ensureShop(s), next = PACK_UP[(sh.capacity ?? 0) + 1];
  if (!next) return { ok: false, why: 'Höchste Stufe erreicht.' };
  { const g = gate(s, PACK_UP.length - 1, (sh.capacity ?? 0) + 1); if (g) return g; }
  if (freeCash(s) < next.cost) return { ok: false, why: `Zu wenig freies Geld (${next.cost.toLocaleString('de-DE')} DH).` };
  pay(s, next.cost, 'kaeufe'); sh.capacity = (sh.capacity ?? 0) + 1;
  note(s, `Versandhaus ausgebaut – Stufe ${sh.capacity}.`, 'good', 'markt');
  return { ok: true };
}
