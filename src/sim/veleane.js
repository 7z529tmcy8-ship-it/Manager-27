// VELEANE – kleiner Online-Schmuckshop als zusätzlicher Modus. Läuft im selben Stundentakt wie das Spiel.
// Großhandel (Einkauf, Lieferzeit, Sendungsverfolgung) → Lager → eigener Shop (Bestellungen, Verpacken, Versand)
// ← Besucher aus Clips/Foto-Feed (Beiträge mit Studio-Bildern) und bezahlter Werbung. Bezahlt wird mit dem normalen Spielgeld (DH).
// Alles rein simuliert.

import { rand, note, pay, gain, freeCash } from './economy.js';

const cashOf = (s) => freeCash(s);

export const EUR_DH = 11;                     // nur zum Umrechnen alter Spielstände
export const PLAN_FEE = 320;                  // Shop-Abo pro Monat (30 Spieltage), DH
export const PAY_FEE = (x) => x * 0.029 + 3.3;
export const PACKAGING = { beutel: { name: 'Organza-Beutel', cost: 7, review: 0 }, box: { name: 'VELEANE-Box', cost: 20, review: 0.45, needs: 'verpackung' } };
export const POSTAGE = { brief: { name: 'Warensendung', cost: 10, days: [2, 4], lost: 0.03, track: false }, paeckchen: { name: 'Päckchen mit Sendungsnummer', cost: 44, days: [1, 3], lost: 0, track: true } };
export const SUPPLIER_SHIP = { standard: { name: 'Standardversand', cost: 22, days: [15, 25] }, express: { name: 'Express', cost: 77, perUnit: 7, days: [7, 12] } };
export const QUALITY = {
  standard: { name: 'Standard', mult: 1, value: 1, defect: 0.08, stars: 3.6, text: 'Legierung, vergoldet' },
  premium: { name: 'Premium', mult: 2.4, value: 1.6, defect: 0.03, stars: 4.3, text: 'Edelstahl, 18K vergoldet' },
  luxus: { name: 'Luxus', mult: 4.6, value: 2.3, defect: 0.01, stars: 4.8, text: '925 Sterlingsilber' },
};
// Großhandels-Katalog: Grundpreis (Standard) in DH pro Stück, Wert = was Kunden für fair halten (Standard)
export const CATALOG = [
  { id: 'perlen', name: 'Perlen-Creolen', cat: 'Ohrringe', base: 14.9, value: 210, shape: 'hoop-pearl' },
  { id: 'creolen', name: 'Goldene Creolen', cat: 'Ohrringe', base: 12.1, value: 190, shape: 'hoop' },
  { id: 'stecker', name: 'Zirkonia-Stecker', cat: 'Ohrringe', base: 9.3, value: 150, shape: 'stud' },
  { id: 'statement', name: 'Statement-Ohrringe', cat: 'Ohrringe', base: 20.9, value: 260, shape: 'drop' },
  { id: 'herzkette', name: 'Herz-Kette', cat: 'Ketten', base: 17.6, value: 240, shape: 'necklace-heart' },
  { id: 'layering', name: 'Layering-Kette', cat: 'Ketten', base: 24.2, value: 290, shape: 'necklace-layer' },
  { id: 'armband', name: 'Glieder-Armband', cat: 'Armbänder', base: 15.4, value: 210, shape: 'bracelet' },
  { id: 'charm', name: 'Charm-Armband', cat: 'Armbänder', base: 23.1, value: 260, shape: 'bracelet-charm' },
  { id: 'ringset', name: 'Ring-Set (3 Stück)', cat: 'Ringe', base: 16.5, value: 230, shape: 'rings' },
  { id: 'fuss', name: 'Fußkettchen', cat: 'Armbänder', base: 9.9, value: 150, shape: 'anklet' },
];
export const itemOf = (id) => CATALOG.find((c) => c.id === id) ?? CATALOG[0];
export const skuName = (sku) => { const [id, q] = sku.split(':'); return `${itemOf(id).name} · ${QUALITY[q]?.name ?? ''}`; };
export const unitCost = (id, q) => itemOf(id).base * QUALITY[q].mult;
/** Was Kunden für einen fairen Preis halten */
export const fairPrice = (sku) => { const [id, q] = sku.split(':'); return itemOf(id).value * QUALITY[q].value; };

const COMMENTS_POS = ['Sooo schön!', 'Die will ich!', 'Wie edel', 'Perfekt als Geschenk', 'Wow, die Farbe', 'Brauch ich', 'Mega Qualität?', 'Endlich mal was Schönes'];
const COMMENTS_ASK = ['Wo kann man die kaufen?', 'Link?', 'Was kosten die?', 'Gibt es die auch in Silber?', 'Wie lange dauert der Versand?'];
const NAMES = ['Lea', 'Mia', 'Hannah', 'Sara', 'Lina', 'Emma', 'Nele', 'Amira', 'Sofia', 'Jana', 'Laura', 'Selin', 'Marie', 'Nora', 'Yara'];
const CITIES = ['Berlin', 'Hamburg', 'München', 'Köln', 'Wien', 'Zürich', 'Leipzig', 'Stuttgart', 'Düsseldorf', 'Bremen'];
export const HASHTAGS = ['#schmuck', '#ohrringe', '#jewelry', '#goldschmuck', '#perlen', '#ootd', '#geschenkidee', '#smallbusiness', '#veleane', '#minimalist'];

export function ensureVel(s) {
  if (s.vel && s.vel.unit !== 'dh') migrate(s);
  if (s.vel) return s.vel;
  const v = s.vel = {
    unit: 'dh', followers: { clips: 300, feed: 120 }, posts: [], images: [], nextId: 1,
    stock: {}, inbound: [], products: {}, orders: [], reviews: [],
    shop: { open: false, since: 0, nextFee: 0, auto: false, pack: 'beutel', post: 'brief' },
    adsDaily: 0, today: { visitors: 0, orders: 0, revenue: 0, costs: 0 }, days: [], ledger: {}, unseen: 0,
  };
  // Startbestellung: 6 Paar Perlen-Creolen, drei Wochen Lieferzeit
  const first = inboundOrder(s, 'perlen', 'premium', 6, 'standard', 21, 6 * unitCost('perlen', 'premium') + SUPPLIER_SHIP.standard.cost, true);
  first.delay = 0; first.arrive = first.eta; v.inbound.push(first);
  v.products['perlen:premium'] = { listed: true, price: 329, desc: '', image: null };
  return v;
}

function book(s, cat, amount) {
  const v = s.vel;
  v.ledger[cat] = (v.ledger[cat] ?? 0) + amount;
  if (amount < 0) v.today.costs += -amount; else if (cat === 'umsatz') v.today.revenue += amount;
  if (amount < 0) pay(s, -amount, 'schmuck'); else gain(s, amount, 'schmuck');
}

function inboundOrder(s, id, q, qty, ship, days, cost, paid = false) {
  const v = s.vel;
  const delay = rand(s) < 0.18 ? 3 + Math.floor(rand(s) * 6) : 0;
  const now = s.day * 24 + s.hour;
  const o = { id: v.nextId++, sku: `${id}:${q}`, qty, ship, cost, placed: now, eta: now + days * 24, arrive: now + (days + delay) * 24, delay, events: [{ t: now, text: 'Bestellung aufgegeben' }], done: false, paid };
  return o;
}
/** Tracking-Stationen nach Anteil der Lieferzeit */
const TRACK = [[0.08, 'Vom Verkäufer verschickt'], [0.15, 'Im Sortierzentrum Yiwu angekommen'], [0.3, 'Hat das Ursprungsland verlassen'], [0.62, 'Im Bestimmungsland angekommen'], [0.72, 'Zollabfertigung'], [0.92, 'In Zustellung']];

export function buySupplies(s, id, q, qty, ship) {
  const v = ensureVel(s), S = SUPPLIER_SHIP[ship];
  qty = Math.max(1, Math.min(500, Math.round(qty)));
  const cost = unitCost(id, q) * qty + S.cost + (S.perUnit ?? 0) * qty;
  if (cashOf(s) < cost) return { ok: false, why: `Zu wenig freies Geld (${eur(cost)}).` };
  const days = S.days[0] + Math.floor(rand(s) * (S.days[1] - S.days[0] + 1));
  book(s, 'einkauf', -unitCost(id, q) * qty); book(s, 'lieferkosten', -(S.cost + (S.perUnit ?? 0) * qty));
  v.inbound.unshift(inboundOrder(s, id, q, qty, ship, days, cost));
  v.products[`${id}:${q}`] ??= { listed: false, price: Math.round(fairPrice(`${id}:${q}`) * 1.05 / 10) * 10 - 1, desc: '', image: null };
  return { ok: true, cost, days };
}

export function openStore(s) {
  const v = ensureVel(s);
  if (v.shop.open) return { ok: false };
  if (cashOf(s) < PLAN_FEE) return { ok: false, why: `Für den ersten Monat brauchst du ${eur(PLAN_FEE)}.` };
  book(s, 'shopgebuehr', -PLAN_FEE);
  v.shop.open = true; v.shop.since = s.day; v.shop.nextFee = s.day + 30;
  note(s, 'VELEANE: Dein Shop ist online.', 'good', 'markt');
  return { ok: true };
}

// ---------- Bilder aus dem Studio ----------
export const IMAGE_TYPES = {
  produkt: { name: 'Produktfoto', score: 0.55, post: 0.5, shop: 0.85 },
  model: { name: 'Am Model', score: 0.8, post: 0.8, shop: 0.75 },
  lifestyle: { name: 'Lifestyle (Handy-Look)', score: 0.85, post: 1, shop: 0.6 },
  verpackung: { name: 'Verpackung', score: 0.6, post: 0.6, shop: 0.5 },
  banner: { name: 'Werbebanner', score: 0.65, post: 0.55, shop: 0.4 },
  teaser: { name: 'Launch-Teaser', score: 0.7, post: 0.85, shop: 0.2 },
};
export function saveImage(s, recipe) {
  const v = ensureVel(s);
  if (v.images.length >= 18) return { ok: false, why: 'Die Galerie ist voll (18 Bilder). Lösche alte Bilder.' };
  const img = { ...recipe, id: v.nextId++, day: s.day };
  v.images.unshift(img);
  return { ok: true, img };
}
export const imageScore = (img) => (img ? IMAGE_TYPES[img.type].score * (img.logo ? 1.06 : 1) * (img.text ? 1.04 : 1) : 0);

// ---------- Beiträge ----------
export function publish(s, { app, kind, images, caption, tags, link, boost }) {
  const v = ensureVel(s);
  if (!images?.length) return { ok: false, why: 'Wähle mindestens ein Bild aus der Galerie.' };
  if (boost > 0 && cashOf(s) < boost) return { ok: false, why: `Für die Werbung fehlen ${eur(boost)}.` };
  if (boost > 0) book(s, 'werbung', -boost);
  const imgs = images.map((id) => v.images.find((i) => i.id === id)).filter(Boolean);
  const q = imgs.reduce((a, i) => a + IMAGE_TYPES[i.type].post * (i.logo ? 1.05 : 1), 0) / imgs.length;
  const capQ = caption.length >= 20 && caption.length <= 220 ? 0.12 : caption.length > 0 ? 0.04 : -0.1;
  const tagQ = tags.length >= 3 && tags.length <= 6 ? 0.1 : tags.length ? 0.04 : -0.05;
  const hourQ = s.hour >= 17 && s.hour <= 22 ? 0.15 : s.hour >= 7 && s.hour <= 9 ? 0.05 : s.hour < 6 ? -0.2 : 0;
  const slideQ = kind === 'slides' ? Math.min(0.12, (imgs.length - 1) * 0.04) : 0.06;
  const quality = Math.max(0.3, 0.55 + q * 0.4 + capQ + tagQ + hourQ + slideQ);
  const f = v.followers[app];
  const base = app === 'clips' ? 700 + f * 2.2 : 120 + f * 1.4;
  let target = base * quality * (0.65 + rand(s) * 0.8);
  const viral = rand(s) < (app === 'clips' ? 0.025 : 0.012) + q * 0.02;
  if (viral) target *= 8 + rand(s) * 30;
  target += boost * (app === 'clips' ? 8.6 : 5.5);
  const p = { id: v.nextId++, app, kind, images, caption, tags, link, boost, quality, target: Math.round(target), viral, t: 0, day: s.day, hour: s.hour,
    views: 0, likes: 0, shares: 0, clicks: 0, comments: [], newFollowers: 0 };
  v.posts.unshift(p); if (v.posts.length > 40) v.posts.length = 40;
  return { ok: true, post: p };
}

const eur = (n) => `${(Math.round(n) || 0).toLocaleString("de-DE")} DH`;
export { eur };

/** Eine Spielstunde VELEANE */
export function velHour(s) {
  const v = ensureVel(s);
  const out = [], now = s.day * 24 + s.hour, shopOpen = v.shop.open;
  let visitors = 0;
  // Beiträge: Aufrufe wachsen über ~2 Tage, Likes, Kommentare, Follower, Klicks zum Shop
  for (const p of v.posts) {
    if (p.t > 72) continue;
    p.t++;
    const want = p.target * (1 - Math.exp(-p.t / (p.viral ? 14 : 9)));
    const dv = Math.max(0, want - p.views);
    p.views = Math.round(want);
    p.likes = Math.round(p.views * (0.045 + p.quality * 0.03));
    p.shares = Math.round(p.views * 0.004 * p.quality);
    const fGain = dv * (p.app === 'clips' ? 0.0035 : 0.005) * p.quality * (p.viral ? 1.6 : 1);
    v.followers[p.app] += fGain; p.newFollowers += fGain;
    const ctr = shopOpen ? (p.link ? (p.app === 'clips' ? 0.016 : 0.025) : 0.004) : 0;
    const c = dv * ctr; p.clicks += c; visitors += c;
    const wantComments = Math.min(30, Math.round(p.views * 0.003));
    while (p.comments.length < wantComments) {
      const ask = rand(s) < 0.3;
      p.comments.push({ who: `${NAMES[Math.floor(rand(s) * NAMES.length)].toLowerCase()}.${Math.floor(rand(s) * 99)}`, text: ask ? COMMENTS_ASK[Math.floor(rand(s) * COMMENTS_ASK.length)] : COMMENTS_POS[Math.floor(rand(s) * COMMENTS_POS.length)] });
    }
    if (p.viral && p.t === 6) out.push(note(s, `VELEANE: Dein Beitrag geht viral – schon ${p.views.toLocaleString('de-DE')} Aufrufe!`, 'good', 'markt'));
  }
  // Bezahlte Werbung (Tagesbudget) und etwas organischer Verkehr
  if (shopOpen && v.adsDaily > 0) {
    const spend = Math.min(v.adsDaily / 24, Math.max(0, s.cash));
    if (spend > 0) { book(s, 'werbung', -spend); visitors += spend * 0.2; }
  }
  if (shopOpen) visitors += (2 + (v.followers.clips + v.followers.feed) / 900) / 24;
  v.today.visitors += visitors;
  // Bestellungen
  const live = Object.entries(v.products).filter(([sku, p]) => p.listed && (v.stock[sku] ?? 0) > 0);
  if (shopOpen && live.length && visitors > 0) {
    const rating = v.reviews.length ? v.reviews.slice(0, 20).reduce((a, r) => a + r.stars, 0) / Math.min(20, v.reviews.length) : 4.4;
    const w = live.map(([sku, p]) => {
      const pf = Math.max(0.25, Math.min(2.2, Math.pow(fairPrice(sku) * (1 + Math.min(0.25, p.desc.length / 400)) / p.price, 1.6)));
      const img = v.images.find((i) => i.id === p.image), imf = img ? 0.6 + IMAGE_TYPES[img.type].shop * 0.6 : 0.45;
      return 0.04 * pf * imf * (0.7 + (rating - 3) * 0.25);
    });
    const conv = w.reduce((a, b) => a + b, 0) / w.length;
    const n = Math.floor(visitors * conv + rand(s));
    for (let k = 0; k < n; k++) {
      let r = rand(s) * w.reduce((a, b) => a + b, 0), pick = live[0];
      for (let q = 0; q < live.length; q++) { r -= w[q]; if (r <= 0) { pick = live[q]; break; } }
      const [sku, p] = pick, qty = (v.stock[sku] ?? 0) >= 2 && rand(s) < 0.12 ? 2 : 1;
      if ((v.stock[sku] ?? 0) < qty) continue;
      v.stock[sku] -= qty;
      const total = p.price * qty;
      book(s, 'umsatz', total); book(s, 'zahlungsgebuehr', -PAY_FEE(total));
      const o = { id: 1000 + v.nextId++, sku, qty, total, who: `${NAMES[Math.floor(rand(s) * NAMES.length)]} · ${CITIES[Math.floor(rand(s) * CITIES.length)]}`, status: 'neu', t: now };
      v.orders.unshift(o); if (v.orders.length > 50) v.orders.length = 50;
      v.today.orders++; v.unseen++;
      out.push({ kind: 'velorder', order: o });
      if (v.stock[sku] === 0) out.push(note(s, `VELEANE: ${skuName(sku)} ist ausverkauft. Nachbestellen im Großhandel.`, 'warn', 'markt'));
    }
  }
  // Automatisch verpacken und versenden (wenn eingeschaltet)
  if (v.shop.auto) for (const o of v.orders) { if (o.status === 'neu') packOrder(s, o.id); if (o.status === 'verpackt' && now - o.packed >= 2) shipOrder(s, o.id); }
  // Zustellung und Bewertungen
  for (const o of v.orders) if (o.status === 'versendet' && now >= o.arrive) {
    if (o.lost) { o.status = 'verloren'; book(s, 'erstattung', -o.total); out.push(note(s, `VELEANE: Bestellung #${o.id} ist auf dem Postweg verloren gegangen – Geld erstattet.`, 'bad', 'markt')); continue; }
    o.status = 'zugestellt';
    if (rand(s) < 0.35) {
      const [, q] = o.sku.split(':'), wait = (now - o.t) / 24;
      let st = QUALITY[q].stars + (PACKAGING[o.pack]?.review ?? 0) - Math.max(0, wait - 4) * 0.35 - Math.max(0, v.products[o.sku].price / fairPrice(o.sku) - 1.3) * 1.2 + (rand(s) - 0.5) * 1.1;
      st = Math.max(1, Math.min(5, Math.round(st)));
      const txt = { 5: ['Wunderschön und so liebevoll verpackt!', 'Bin verliebt, danke!', 'Schnell da und top Qualität.'], 4: ['Sehr schön, gerne wieder.', 'Hübsch, Versand hat etwas gedauert.'], 3: ['Ganz okay für den Preis.', 'Etwas kleiner als gedacht.'], 2: ['Farbe blättert schon ab.', 'Lange gewartet.'], 1: ['Leider kaputt angekommen.', 'Enttäuscht.'] }[st];
      v.reviews.unshift({ who: o.who.split(' · ')[0], stars: st, text: txt[Math.floor(rand(s) * txt.length)], sku: o.sku, day: s.day });
      if (v.reviews.length > 40) v.reviews.length = 40;
    }
  }
  // Wareneingang mit Sendungsverfolgung
  for (const o of v.inbound) {
    if (o.done) continue;
    const span = o.eta - o.placed, prog = (now - o.placed) / span;
    for (const [at, text] of TRACK) if (prog >= at && !o.events.some((e) => e.text === text)) {
      o.events.push({ t: now, text });
      if (text === 'Zollabfertigung' && o.delay) { o.events.push({ t: now, text: `Verzögerung beim Zoll – voraussichtlich ${o.delay} Tage später` }); out.push(note(s, `VELEANE: Lieferung ${skuName(o.sku)} verzögert sich um ${o.delay} Tage.`, 'warn', 'markt')); }
    }
    if (now >= o.arrive) {
      const [, q] = o.sku.split(':');
      let bad = 0; for (let k = 0; k < o.qty; k++) if (rand(s) < QUALITY[q].defect) bad++;
      o.done = true; o.defect = bad; o.events.push({ t: now, text: bad ? `Zugestellt – ${bad} Stück beschädigt` : 'Zugestellt' });
      v.stock[o.sku] = (v.stock[o.sku] ?? 0) + o.qty - bad;
      out.push(note(s, `VELEANE: ${o.qty - bad}× ${skuName(o.sku)} sind angekommen${bad ? ` (${bad} beschädigt)` : ''}.`, 'good', 'markt'));
    }
  }
  // Monatliche Shop-Gebühr
  if (shopOpen && s.day >= v.shop.nextFee && s.hour === 9) {
    if (s.cash >= PLAN_FEE) { book(s, 'shopgebuehr', -PLAN_FEE); v.shop.nextFee += 30; }
    else { v.shop.open = false; out.push(note(s, 'VELEANE: Shop-Abo konnte nicht bezahlt werden – der Shop ist offline.', 'bad', 'markt')); }
  }
  if (s.hour === 23) {
    v.days.push({ day: s.day, ...v.today, visitors: Math.round(v.today.visitors) });
    if (v.days.length > 30) v.days.shift();
    v.today = { visitors: 0, orders: 0, revenue: 0, costs: 0 };
  }
  return out;
}

export function packOrder(s, id) {
  const v = s.vel, o = v.orders.find((x) => x.id === id);
  if (!o || o.status !== 'neu') return { ok: false };
  let pk = v.shop.pack;
  if (pk === 'box' && !v.images.some((i) => i.type === 'verpackung')) pk = 'beutel';
  const c = PACKAGING[pk].cost * o.qty;
  if (s.cash < c) return { ok: false, why: 'Kein Geld für Verpackung.' };
  book(s, 'verpackung', -c); o.status = 'verpackt'; o.pack = pk; o.packed = s.day * 24 + s.hour;
  return { ok: true };
}
export function shipOrder(s, id) {
  const v = s.vel, o = v.orders.find((x) => x.id === id);
  if (!o || o.status !== 'verpackt') return { ok: false };
  const P = POSTAGE[v.shop.post];
  if (s.cash < P.cost) return { ok: false, why: 'Kein Geld für Porto.' };
  book(s, 'porto', -P.cost);
  const days = P.days[0] + Math.floor(rand(s) * (P.days[1] - P.days[0] + 1));
  o.status = 'versendet'; o.post = v.shop.post; o.arrive = s.day * 24 + s.hour + days * 24; o.lost = rand(s) < P.lost;
  o.tracking = P.track ? `VL${Math.floor(rand(s) * 9e8 + 1e8)}DE` : null;
  return { ok: true };
}

/** Marge pro Stück bei aktuellem Preis */
export function margin(s, sku) {
  const v = ensureVel(s), p = v.products[sku]; if (!p) return null;
  const [id, q] = sku.split(':');
  const ek = unitCost(id, q) + SUPPLIER_SHIP.standard.cost / 10;
  const costs = ek + PACKAGING[v.shop.pack].cost + POSTAGE[v.shop.post].cost + PAY_FEE(p.price);
  return { ek, costs, profit: p.price - costs, pct: (p.price - costs) / p.price * 100 };
}

/** Alte Spielstände mit eigenem Euro-Konto auf das normale Spielgeld umstellen */
function migrate(s) {
  const v = s.vel, k = EUR_DH;
  if (v.cash) s.cash += v.cash * k;
  delete v.cash;
  for (const p of Object.values(v.products)) p.price = Math.round(p.price * k);
  for (const key in v.ledger) v.ledger[key] *= k;
  for (const o of v.inbound) o.cost *= k;
  for (const o of v.orders) o.total *= k;
  for (const d of v.days) { d.revenue *= k; d.costs *= k; }
  v.today.revenue *= k; v.today.costs *= k; v.adsDaily = Math.round(v.adsDaily * k);
  for (const p of v.posts) p.boost *= k;
  delete v.ledger.einlage; delete v.ledger.entnahme;
  v.unit = 'dh';
}
