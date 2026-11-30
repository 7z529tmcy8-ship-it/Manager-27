// Kisten: drei Sorten mit Chancen je Seltenheit. Ergebnis = ein Boot; ist es schon in der Garage, gibt es Münzen zurück.
import { RARITY } from '../boats/boats.js';

export const RARITY_ORDER = ['gewoehnlich', 'selten', 'episch', 'legendaer', 'mythisch'];
export const RARITY_COLOR = { gewoehnlich: '#b8c2d0', selten: '#3a8bff', episch: '#b04bff', legendaer: '#ff9d1a', mythisch: '#ff3b6b' };
export const REFUND = { gewoehnlich: 100, selten: 250, episch: 600, legendaer: 1500, mythisch: 3000 };

export const CRATES = {
  holz: { id: 'holz', name: 'Holzkiste', price: 300, odds: { gewoehnlich: 70, selten: 25, episch: 5 } },
  gold: { id: 'gold', name: 'Goldkiste', price: 900, odds: { selten: 45, episch: 42, legendaer: 13 } },
  legendaer: { id: 'legendaer', name: 'Legendäre Kiste', price: 2500, odds: { episch: 45, legendaer: 50, mythisch: 5 } },
};

/** Seltenheit würfeln, dann ein Boot dieser Seltenheit. Fehlt eine, nimmt es die nächstliegende vorhandene. */
export function rollCrate(kind, boats, owned, rnd = Math.random) {
  const c = CRATES[kind];
  const total = Object.values(c.odds).reduce((a, b) => a + b, 0);
  let r = rnd() * total, rolled = Object.keys(c.odds)[0];
  for (const [k, v] of Object.entries(c.odds)) { if (r < v) { rolled = k; break; } r -= v; }
  const idx = RARITY_ORDER.indexOf(rolled);
  let pool = [];
  for (let d = 0; d < RARITY_ORDER.length && !pool.length; d++) {
    for (const j of [idx + d, idx - d]) {
      const rar = RARITY_ORDER[j];
      if (rar) pool = pool.concat(boats.filter((b) => b.rarity === rar));
    }
  }
  if (!pool.length) return null;
  const boat = pool[Math.floor(rnd() * pool.length)];
  const isNew = !owned.includes(boat.id);
  return { boat, rarity: boat.rarity, rarityName: RARITY[boat.rarity].name, isNew, refund: isNew ? 0 : REFUND[boat.rarity] };
}

/** Kiste kaufen und Ergebnis in den Spielstand übernehmen. Gibt null zurück, wenn die Münzen nicht reichen. */
export function buyCrate(save, kind, boats, rnd = Math.random) { // (Aktionspreise laufen über event.js)
  const c = CRATES[kind];
  if (save.coins < c.price) return null;
  const res = rollCrate(kind, boats, save.owned, rnd);
  if (!res) return null;
  save.coins -= c.price;
  if (res.isNew) save.owned.push(res.boat.id); else save.coins += res.refund;
  return res;
}
