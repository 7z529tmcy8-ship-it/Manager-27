// Aktion „Cyber Monday“ (läuft als Cyber Week bis So, 06.12.2026, 23:59 Ortszeit).
// Nur Spielmünzen – kein echtes Geld. Gratis-Angebote einmalig bzw. täglich, Rabatte auf Kisten und Boote.

export const EVENT = { id: 'cyber2026', name: 'Cyber Monday', start: new Date(2026, 10, 30, 0, 0, 0), end: new Date(2026, 11, 6, 23, 59, 59) };
export const BOAT_DISCOUNT = 0.3; // alle Boote im Shop −30 %

export const DEALS = [
  { id: 'cy-yacht', kind: 'free', title: 'Silberleviathan', text: 'Legendäre Chrom-Superyacht mit zwei Geschützen', reward: { boat: 'silberleviathan' }, once: true, star: true },
  { id: 'cy-coins', kind: 'free', title: 'Willkommens-Geschenk', text: '500 Münzen geschenkt', reward: { coins: 500 }, once: true },
  { id: 'cy-crate', kind: 'free', title: 'Gratis-Kiste', text: 'Eine Holzkiste aufs Haus', reward: { crate: 'holz' }, once: true },
  { id: 'cy-daily', kind: 'free', title: 'Täglicher Bonus', text: '150 Münzen – jeden Tag neu', reward: { coins: 150 }, daily: true },
  { id: 'cy-gold', kind: 'crate', title: 'Goldkiste', crate: 'gold', price: 450, was: 900, badge: '−50 %' },
  { id: 'cy-leg', kind: 'crate', title: 'Legendäre Kiste', crate: 'legendaer', price: 1500, was: 2500, badge: '−40 %' },
  { id: 'cy-pack', kind: 'bundle', title: 'Holz-Doppelpack', crates: ['holz', 'holz'], price: 400, was: 600, badge: '2 Kisten' },
];

export const eventActive = (now = new Date()) => now >= EVENT.start && now <= EVENT.end;
const day = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** Zustand eines Angebots: 'open' (abholbar/kaufbar), 'claimed' (einmalig abgeholt), 'tomorrow' (heute schon abgeholt) */
export function dealState(save, deal, now = new Date()) {
  const c = save.claims?.[deal.id];
  if (deal.once && c) return 'claimed';
  if (deal.daily && c === day(now)) return 'tomorrow';
  return 'open';
}

/**
 * Gratis-Angebot abholen. Gibt die Belohnung zurück ({ coins } oder { crate }) oder null, wenn nicht möglich.
 * Kisten-Belohnungen öffnet die Anzeige (Kisten-Show) selbst.
 */
export function claimFree(save, deal, now = new Date()) {
  if (deal.kind !== 'free' || !eventActive(now) || dealState(save, deal, now) !== 'open') return null;
  save.claims = { ...(save.claims ?? {}), [deal.id]: deal.daily ? day(now) : true };
  if (deal.reward.coins) save.coins += deal.reward.coins;
  if (deal.reward.boat && !save.owned.includes(deal.reward.boat)) save.owned.push(deal.reward.boat);
  return deal.reward;
}

/** Bezahl-Angebot: Münzen abziehen. Gibt die zu öffnenden Kisten zurück oder null. */
export function payDeal(save, deal, now = new Date()) {
  if (deal.kind === 'free' || !eventActive(now) || save.coins < deal.price) return null;
  save.coins -= deal.price;
  return deal.kind === 'bundle' ? [...deal.crates] : [deal.crate];
}

/** Restzeit als Text „2 T 05:12:09“ */
export function countdown(now = new Date()) {
  const s = Math.max(0, Math.floor((EVENT.end - now) / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${d ? `${d} T ` : ''}${pad(h)}:${pad(m)}:${pad(sec)}`;
}
