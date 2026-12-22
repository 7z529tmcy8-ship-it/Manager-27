// Welt 12 „Festival Empire“ – Phase 2: Marke, Künstler, Konzertplanung und Wirtschaft.
// Ein Konzert findet an einem Spieltag statt und läuft sichtbar durch Phasen (Aufbau → Anreise → Einlass → Live → Finale → Abbau).
// Gagen und Budgets werden beim Ansetzen bezahlt, Ticket-, Bar- und VIP-Einnahmen erst nach dem Konzert – genau einmal
// (Zustand im Spielstand, Abrechnung pro Spielstunde: Zeitraffer und Laden ändern nichts).
import { pay, gain, note, rand } from './economy.js';
import { festOf, festStats, FEST_ITEMS } from './festival.js';

export const GENRES = { rap: 'Rap & Hip-Hop', ug: 'Underground', techno: 'Techno', house: 'House', pop: 'Pop', rnb: 'R&B', rock: 'Rock', electro: 'Electro' };
/** Künstler: echte Namen auf Wunsch des Spielers, Bekanntheit (1–100) und Gagen sind Spielwerte (geschätzt) */
const POOL = [
  // Underground-Bubble (Hamburg, Berlin)
  ['Yungpalo', 'ug', 62], ['c4rl', 'ug', 52], ['234', 'ug', 40], ['Boondawg', 'ug', 38], ['Levin Liam', 'ug', 50], ['Yun Mufasa', 'ug', 36], ['Kasimir1441', 'ug', 60], ['wavvyboi', 'ug', 48], ['Edo Saiya', 'ug', 42], ['Tom Hengst', 'ug', 46],
  // Rap & Hip-Hop
  ['Apache 207', 'rap', 96], ['RAF Camora', 'rap', 92], ['Luciano', 'rap', 88], ['Ski Aggu', 'rap', 86], ['Haftbefehl', 'rap', 84], ['Pashanim', 'rap', 82], ['Kontra K', 'rap', 80], ['Badmómzjay', 'rap', 76], ['Makko', 'rap', 72], ['Symba', 'rap', 70], ['BHZ', 'rap', 62], ['Kalim', 'rap', 56],
  // Pop
  ['Nina Chuba', 'pop', 88], ['Mark Forster', 'pop', 86], ['Ayliva', 'pop', 84], ['Clueso', 'pop', 72], ['LEA', 'pop', 70], ['Zartmann', 'pop', 64],
  // R&B
  ['Shirin David', 'rnb', 90], ['Trettmann', 'rnb', 74], ['Juju', 'rnb', 70], ['Esther Graf', 'rnb', 54],
  // Techno, House, Electro
  ['Paul Kalkbrenner', 'techno', 86], ['Boris Brejcha', 'techno', 82], ['Ellen Allien', 'techno', 64],
  ['Purple Disco Machine', 'house', 84], ['Robin Schulz', 'house', 80], ['Felix Jaehn', 'house', 74],
  ['Topic', 'electro', 70], ['Monolink', 'electro', 66],
  // Rock
  ['Die Toten Hosen', 'rock', 90], ['Kraftklub', 'rock', 84], ['Beatsteaks', 'rock', 72], ['Donots', 'rock', 58],
];
export const TIERS = [[85, 'Weltstar'], [65, 'Star'], [45, 'Bekannt'], [25, 'Aufsteiger'], [0, 'Newcomer']];
export const tierOf = (fame) => TIERS.find(([f]) => fame >= f)[1];
const SIZE = { stage_s: 1, stage_m: 2, stage_l: 3 }, SIZE_NAME = { 1: 'kleine Bühne', 2: 'mittlere Bühne', 3: 'Mainstage' };
export const ARTISTS = POOL.map(([name, genre, fame], i) => {
  const needs = [];
  const size = fame >= 85 ? 3 : fame >= 60 ? 2 : 1;
  if (fame >= 65) needs.push('led'); if (fame >= 85) needs.push('backstage', 'bus');
  if ((genre === 'techno' || genre === 'electro') && fame >= 50) needs.push('laser');
  if ((genre === 'rap' || genre === 'rock' || genre === 'ug') && fame >= 70) needs.push('fx');
  return { id: `a${i}`, name, genre, fame, fee: Math.round(1.5e4 * Math.exp(fame / 17) / 1e3) * 1e3, size, needs, draw: Math.round(fame * fame * 3.5) };
});
export const artistById = (id) => ARTISTS.find((a) => a.id === id) ?? null;
export const NEED_NAME = { led: 'LED-Wand an der Bühne', backstage: 'Backstage an der Bühne', bus: 'Tourbus auf dem Gelände', laser: 'Laser auf dem Gelände', fx: 'Konfetti & Feuerwerk auf dem Gelände' };
/** Phasen eines Konzerttags (Stunde ab → Phase) */
/** Phasen eines Konzerttags, Stunden relativ zum Beginn */
export const PHASES = [[-8, 'aufbau', 'Mitarbeiter bauen auf'], [-4, 'anreise', 'Künstler reisen an'], [-2, 'einlass', 'Einlass läuft'], [0, 'live', 'Live auf der Bühne'], [4, 'finale', 'Finale'], [5, 'abbau', 'Besucher gehen nach Hause']];
export const START_HOURS = [14, 16, 18];
export const phaseOf = (ev, hour) => [...PHASES].reverse().find(([h]) => hour >= ev.hour + h) ?? null;
export const LIGHT = { standard: { name: 'Standard', cost: 0, q: 0 }, stark: { name: 'Stark', cost: 2.5e5, q: 8 }, spektakel: { name: 'Spektakel', cost: 8e5, q: 18 } };
export const LOGOS = 6;

export function brandOf(s) {
  const F = festOf(s);
  F.brand ??= { name: 'FESTIVAL', c1: 6, c2: 8, logo: 0 };
  F.fame ??= 5; F.reviews ??= []; F.history ??= []; F.events ??= []; F.eid ??= 0; F.played ??= {};
  return F.brand;
}
export function setBrand(s, patch) { const B = brandOf(s); if (patch.name != null) B.name = String(patch.name).toUpperCase().slice(0, 18) || 'FESTIVAL'; for (const k of ['c1', 'c2', 'logo']) if (patch[k] != null) B[k] = +patch[k]; festOf(s).ver++; return { ok: true }; }
/** Durchschnittliche Sterne der letzten Konzerte (ohne Konzerte: 3,5) */
export const festRating = (s) => { const H = festOf(s).history ?? []; const L = H.slice(-10); return L.length ? L.reduce((a, h) => a + h.stars, 0) / L.length : 3.5; };

/** Bühnen des Geländes */
export const stagesOf = (s) => festOf(s).items.filter((it) => SIZE[it.k]);
/** Kann der Künstler auf dieser Bühne auftreten? null = ja, sonst Grund */
export function artistBlock(s, a, stage) {
  if (!stage) return 'Keine Bühne gewählt.';
  if (SIZE[stage.k] < a.size) return `Braucht mindestens eine ${SIZE_NAME[a.size]}.`;
  const items = festOf(s).items, has = (k) => items.some((it) => it.k === k);
  for (const n of a.needs) {
    if ((n === 'led' || n === 'backstage') && !(stage.parts?.[n] || (n === 'led' && stage.k === 'stage_s'))) return `Braucht ${NEED_NAME[n]}.`;
    if (n === 'bus' && !has('bus')) return `Braucht ${NEED_NAME[n]}.`;
    if ((n === 'laser' || n === 'fx') && !has(n)) return `Braucht ${NEED_NAME[n]}.`;
  }
  const last = festOf(s).played?.[a.id]; if (last != null && s.day - last < 4) return 'Hat gerade erst bei dir gespielt (Pause 4 Tage).';
  return null;
}

/** Neuer Entwurf für die Planung */
export function newPlan(s) {
  const B = brandOf(s);
  return { title: `${B.name} Nacht`, genre: 'ug', acts: [], inDays: 2, hour: 18, price: 450, vip: 1500, limit: 99999, ad: 3e5, show: 2e5, light: 'stark', fx: { laser: true, fog: true, confetti: true, fireworks: false }, look: { c1: B.c1, c2: B.c2, led: 'name', pat: 'schwenk', speed: 100, heads: true, laser: 2, fog: 50 } };
}

/** Prognose für einen Entwurf (rein rechnerisch, ohne Zufall) */
export function forecast(s, P) {
  brandOf(s);
  const F = festOf(s), st = festStats(s), items = F.items, has = (k) => items.some((it) => it.k === k);
  const acts = P.acts.map((x) => ({ ...x, a: artistById(x.id), stage: items.find((it) => it.id === x.stage) })).filter((x) => x.a);
  const fees = acts.reduce((a, x) => a + x.a.fee, 0);
  // Nachfrage: stärkster Act zählt voll, weitere weniger; passende Musikrichtung zieht mehr
  const draws = acts.map((x) => x.a.draw * (x.a.genre === P.genre ? 1 : 0.7)).sort((a, b) => b - a);
  let demand = draws.reduce((a, d, i) => a + d * (i === 0 ? 1 : i === 1 ? 0.5 : 0.3), 0) + 300;
  const avgFame = acts.length ? acts.reduce((a, x) => a + x.a.fame, 0) / acts.length : 10;
  const rating = festRating(s), lead = Math.min(1, 0.45 + (P.inDays ?? 1) * 0.25);
  demand *= (0.35 + F.fame / 100 * 1.0) * (0.7 + rating / 5 * 0.5) * (0.45 + 1.1 * (1 - Math.exp(-P.ad / 4e5))) * lead;
  const priceRef = 150 + avgFame * 8, priceF = Math.exp(-1.4 * (P.price / priceRef - 1)); demand *= Math.min(1.5, priceF);
  // Grenzen: Limit, freie Fläche, Bühnen, Einlass (Tore + Kassen, drei Stunden), Parkplätze helfen bei großen Events
  const usedStages = [...new Set(acts.map((x) => x.stage).filter(Boolean))];
  const stageCap = usedStages.reduce((a, it) => a + FEST_ITEMS[it.k].cap, 0);
  const entry = (500 + st.entry) * 3;
  const caps = { Limit: P.limit, Fläche: Math.round(st.area * 2), Bühnen: stageCap, Einlass: entry };
  const capKey = Object.entries(caps).sort((a, b) => a[1] - b[1])[0];
  const visitors = Math.max(0, Math.round(Math.min(demand, capKey[1])));
  // Showqualität: Bühnentechnik + Showbudget + Lichtshow + Effekte (nur, wenn die Geräte stehen)
  const fxQ = (P.fx.laser && has('laser') ? 4 : 0) + (P.fx.fog && has('fog') ? 2 : 0) + (P.fx.confetti && has('fx') ? 3 : 0) + (P.fx.fireworks && has('fx') ? 6 : 0);
  const fxCost = (P.fx.fireworks && has('fx') ? 1.5e5 : 0) + (P.fx.confetti && has('fx') ? 3e4 : 0);
  const show = Math.min(100, Math.round(st.show * 0.25 + (1 - Math.exp(-P.show / 6e5)) * 30 + LIGHT[P.light].q + fxQ));
  // Zusatzeinnahmen: Bars (Durchsatz je Bar-Punkt), VIP (Plätze), Parken
  const vipRef = P.price * 3.2, vipDemand = visitors * 0.07 * Math.min(2, Math.pow(vipRef / Math.max(1, P.vip), 1.3));
  const vipGuests = Math.round(Math.min(vipDemand, st.vip * 3));
  const barServe = Math.min(1, (st.bars * 380) / Math.max(1, visitors));
  const food = visitors * 120 * barServe + vipGuests * 260, parking = Math.min(st.park, visitors / 25) * 150;
  const tickets = (visitors - vipGuests) * P.price + vipGuests * P.vip;
  const staff = visitors * 22 + usedStages.length * 4e4 + 3e4;
  const costs = fees + P.ad + P.show + LIGHT[P.light].cost + fxCost + staff;
  const income = tickets + food + parking;
  // Zufriedenheit → Sterne (zu voll, zu wenig Toiletten oder Bars, zu teuer: schlechter)
  const crowd = visitors / Math.max(1, st.area * 2), wcShort = Math.max(0, visitors - (st.wc + 200)) / Math.max(1, visitors);
  const stars = Math.max(1, Math.min(5, 2.6 + show / 45 + avgFame / 120 - Math.max(0, crowd - 0.9) * 2 - wcShort * 1.1 - (1 - barServe) * 0.8 - Math.max(0, P.price / priceRef - 1.2) * 0.8));
  const missing = acts.map((x) => artistBlock(s, x.a, x.stage)).filter(Boolean);
  return { visitors, demand: Math.round(demand), cap: capKey[1], limitBy: capKey[0], vipGuests, tickets, food, parking, income, costs, fees, staff, profit: income - costs, show, stars: Math.round(stars * 10) / 10, sold: capKey[1] ? visitors / capKey[1] : 0, missing, priceRef: Math.round(priceRef), upfront: fees + P.ad + P.show + LIGHT[P.light].cost + fxCost };
}

/** Konzert ansetzen: Gagen und Budgets jetzt, Einnahmen nach dem Konzert */
export function scheduleEvent(s, P) {
  const F = festOf(s); brandOf(s);
  if (!P.acts.length) return { ok: false, why: 'Mindestens einen Künstler buchen.' };
  if (P.acts.some((x) => !x.stage)) return { ok: false, why: 'Jedem Künstler eine Bühne zuweisen.' };
  const fc = forecast(s, P); if (fc.missing.length) return { ok: false, why: fc.missing[0] };
  const day = s.day + Math.max(1, Math.min(7, P.inDays));
  if (F.events.some((e) => e.day === day && e.state !== 'fertig')) return { ok: false, why: 'An diesem Tag ist schon ein Konzert.' };
  if (F.events.filter((e) => e.state !== 'fertig').length >= 3) return { ok: false, why: 'Höchstens drei Konzerte gleichzeitig planen.' };
  if (s.cash < fc.upfront) return { ok: false, why: `Zu wenig Geld (${Math.round(fc.upfront).toLocaleString('de-DE')} DH für Gagen und Budgets).` };
  pay(s, fc.upfront, 'betrieb');
  const ev = { id: ++F.eid, title: String(P.title || 'Konzert').slice(0, 30), genre: P.genre, acts: P.acts.map((x) => ({ ...x })), day, hour: START_HOURS.includes(P.hour) ? P.hour : 18, price: P.price, vip: P.vip, limit: P.limit, ad: P.ad, show: P.show, light: P.light, fx: { ...P.fx }, state: 'geplant', inDays: P.inDays, paid: fc.upfront, look: P.look ? { ...P.look } : null };
  F.events.push(ev); for (const x of ev.acts) F.played[x.id] = day;
  note(s, `Konzert „${ev.title}“ angesetzt für Tag ${day}.`, 'info', 'immobilien');
  return { ok: true, ev, fc };
}
export function cancelEvent(s, id) {
  const F = festOf(s), ev = F.events.find((e) => e.id === id); if (!ev || ev.state !== 'geplant') return { ok: false, why: 'Läuft schon oder nicht gefunden.' };
  const back = Math.round((ev.paid - ev.ad) * 0.5); gain(s, back, 'sonstiges'); F.events = F.events.filter((e) => e !== ev);
  for (const x of ev.acts) if (F.played[x.id] === ev.day) delete F.played[x.id];
  return { ok: true, back };
}
/** Aktuelles Konzert (heute) und seine Phase */
export function liveEvent(s) {
  const F = s.fest; if (!F?.events) return null;
  const ev = F.events.find((e) => e.day === s.day && e.state !== 'fertig'); if (!ev) return null;
  const ph = phaseOf(ev, s.hour);
  return { ev, phase: ph ? ph[1] : 'geplant', label: ph ? ph[2] : `Heute ab ${ev.hour - 8} Uhr`, p: Math.max(0, Math.min(1, (s.hour - (ev.hour - 8)) / 14)) };
}
const REV = { 5: ['Bester Abend des Jahres!', 'Sound, Licht, Stimmung – alles perfekt.', 'Gänsehaut beim Finale.'], 4: ['Richtig gute Stimmung.', 'Tolle Bühne, Bars etwas voll.', 'Gerne wieder!'], 3: ['Ganz okay.', 'Musik gut, Warten am Einlass lang.'], 2: ['Zu voll und zu teuer.', 'Toiletten-Schlange endlos.'], 1: ['Enttäuschend.'] };
const NAMES = ['Camille', 'Louis', 'Léa', 'Hugo', 'Chloé', 'Jules', 'Manon', 'Inès', 'Lucas', 'Sarah', 'Yanis', 'Lina', 'Emma', 'Théo'];
/** Eine Spielstunde: Phasen weiterschalten, nach dem Finale abrechnen (genau einmal) */
export function festHour(s) {
  const F = s.fest; if (!F?.events?.length) return;
  for (const ev of F.events) {
    if (ev.state === 'fertig') continue;
    if (ev.day < s.day) { settle(s, ev); continue; }   // verpasst (z. B. Spielstand lange nicht offen): trotzdem abrechnen
    if (ev.day !== s.day) continue;
    const ph = phaseOf(ev, s.hour); if (ph) ev.state = ph[1];
    if (ev.state === 'live' && !ev.res) ev.res = forecast(s, ev);   // Ergebnis steht fest, sobald der Einlass vorbei ist
  }
  F.events = F.events.filter((e) => e.state !== 'fertig' || e.day >= s.day - 1);
}
function settle(s, ev) {
  if (ev.state === 'fertig') return;
  const F = festOf(s), r = ev.res ?? forecast(s, ev), jitter = 0.92 + rand(s) * 0.16, full = r.demand >= r.cap, visitors = full ? r.visitors : Math.min(r.cap, Math.round(r.visitors * jitter));   // ausverkauft bleibt ausverkauft
  const k = r.visitors ? visitors / r.visitors : 1, income = Math.round(r.income * k), costs = Math.round(r.costs - r.upfront + (r.staff * (k - 1)));
  gain(s, income, 'festival'); pay(s, Math.max(0, costs), 'betrieb');
  const stars = Math.max(1, Math.min(5, Math.round((r.stars + (rand(s) - 0.5) * 0.6) * 10) / 10));
  const profit = income - costs - ev.paid;
  F.history.push({ id: ev.id, title: ev.title, day: ev.day, genre: ev.genre, visitors, cap: r.cap, income, costs: costs + ev.paid, profit, stars, show: r.show, sold: r.cap ? visitors / r.cap : 0, acts: ev.acts.map((x) => artistById(x.id)?.name) });
  if (F.history.length > 40) F.history.shift();
  for (let i = 0; i < 3; i++) { const st = Math.max(1, Math.min(5, Math.round(stars + (rand(s) - 0.5) * 1.6))); F.reviews.unshift({ name: `${NAMES[Math.floor(rand(s) * NAMES.length)]} ${String.fromCharCode(65 + Math.floor(rand(s) * 26))}.`, stars: st, text: REV[st][Math.floor(rand(s) * REV[st].length)], ev: ev.id, day: ev.day }); }
  F.reviews.length = Math.min(F.reviews.length, 30);
  // Bekanntheit: volle, gute Konzerte bringen viel, schlechte kosten Ruf
  F.fame = Math.max(1, Math.min(100, F.fame + Math.min(12, visitors / 1500) * (stars - 2.5) / 2.5 + (stars >= 4 ? 1 : 0)));
  ev.state = 'fertig'; ev.result = F.history.at(-1);
  F.last = { id: ev.id, at: s.day, sold: full && ev.result.sold >= 0.95 };
  note(s, `${ev.title}: ${visitors.toLocaleString('de-DE')} Besucher, ${profit >= 0 ? 'Gewinn' : 'Verlust'} ${Math.abs(Math.round(profit)).toLocaleString('de-DE')} DH, ${stars.toLocaleString('de-DE')} Sterne.`, profit >= 0 ? 'good' : 'bad', 'immobilien');
}
