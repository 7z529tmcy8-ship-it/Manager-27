// Welt 12: Online-Vermietungsportal „Logis“ (erfunden). Läuft stündlich im Hintergrund, keine Popups.
// Wirkt nur auf zwei Dinge: wie schnell und wie voll die Häuser vermietet sind und wie viel Miete die Leute akzeptieren.
//  - Inserate: jedes eigene Haus automatisch, Titel änderbar, „Top-Inserat“ gegen Gebühr (mehr Anfragen).
//  - Bewerber: erfundene Interessenten mit Beruf, Einkommen und Zuverlässigkeit; annehmen = Einzug. „Automatisch annehmen“.
//  - Ferienwohnung pro Haus: mehr Einnahmen, mehr Abnutzung, Gäste schreiben Bewertungen.
//  - Werbung über drei Kanäle, Vermieter-Bewertung (Sterne), eigene Webseite (rein optisch).
import { HOURS } from './data.js';
import { pay, note, rand } from './economy.js';
import { immoOf, immoById, buildingStats } from './immo.js';

export const PORTAL_NAME = 'Logis';
export const PORTAL_COST = 2e7;
export const P_CHANNELS = {
  premium: { name: 'Portal-Premium', text: 'Deine Inserate ganz oben in der Suche.', max: 4e5, reach: 1.0 },
  social: { name: 'Social Media', text: 'Kurze Videos durch die Wohnungen.', max: 3e5, reach: 0.8 },
  metro: { name: 'Plakate in der Metro', text: 'Große Plakate an den Bahnsteigen.', max: 5e5, reach: 1.2 },
};
export const TOP_FEE = 0.0004;   // Anteil am Kaufpreis pro Tag
export const P_THEMES = {
  hell: { name: 'Hell', bg: '#f6f4ef', card: '#ffffff', text: '#1d2433', muted: '#6b7488' },
  nacht: { name: 'Nacht', bg: '#0f1115', card: '#1b1e26', text: '#eef2fb', muted: '#8a93a8' },
  stein: { name: 'Stein', bg: '#ece6da', card: '#f8f4ec', text: '#2a2418', muted: '#7a6e5a' },
  zink: { name: 'Zink', bg: '#dfe4e8', card: '#f4f6f8', text: '#1a2430', muted: '#5f6b78' },
};
export const P_COLORS = ['#2f6aa8', '#a8323a', '#2f8a5a', '#d8a030', '#6a3aa8', '#1d2433', '#14b8a6', '#e8742a'];
export const P_BLOCKS = { hero: 'Banner', listings: 'Wohnungen', ferien: 'Ferienwohnungen', reviews: 'Bewertungen', about: 'Über uns', contact: 'Kontakt' };
const JOBS = [['Lehrerin', 3800], ['Ingenieur', 5200], ['Studentin', 1400], ['Krankenpfleger', 3100], ['Grafikdesignerin', 3500], ['Koch', 2700], ['Ärztin', 7800], ['Architekt', 5600], ['Rentner', 2400], ['Musikerin', 2100], ['Anwalt', 8200], ['Bäckerin', 2600], ['Programmierer', 6100], ['Fotografin', 2900], ['Busfahrer', 2800], ['Buchhändlerin', 2500]];
const NAMES = ['Camille', 'Louis', 'Léa', 'Hugo', 'Chloé', 'Jules', 'Manon', 'Arthur', 'Inès', 'Lucas', 'Sarah', 'Nathan', 'Zoé', 'Adam', 'Jade', 'Yanis', 'Lina', 'Rayan', 'Emma', 'Théo'];
const SURN = ['Martin', 'Bernard', 'Dubois', 'Moreau', 'Laurent', 'Simon', 'Michel', 'Lefèvre', 'Garnier', 'Roux', 'Fontaine', 'Chevalier', 'Morel', 'Girard', 'Benali', 'Haddad'];
const REVIEW_TXT = { 5: ['Traumhafte Wohnung, alles perfekt!', 'Wunderschöner Blick über die Dächer.', 'Sehr freundlicher Empfang, gerne wieder.'], 4: ['Schöne Lage, kleine Macken.', 'Gemütlich und sauber.', 'Gute Wohnung, etwas laut am Abend.'], 3: ['Okay für den Preis.', 'Lage top, Bad etwas alt.'], 2: ['Treppenhaus müsste mal gemacht werden.', 'Leider nicht so sauber.'], 1: ['Heizung kaputt, sehr enttäuscht.'] };

export function portalOf(s) {
  s.portal ??= { open: false, ch: { premium: 0, social: 0, metro: 0 }, auto: true, autoMin: 50, top: {}, ferien: {}, titles: {}, rating: 4.0, reviews: [], apps: [], nid: 0, score: 70,
    stats: { views: 0, inq: 0, moved: 0, today: { inq: 0, moved: 0 } }, site: { theme: 'hell', color: 0, title: '', slogan: 'Wohnen in Saint-Valéry', blocks: ['hero', 'listings', 'reviews', 'about'] } };
  return s.portal;
}
export const portalOpen = (s) => !!s.portal?.open;
export function openPortal(s, title) {
  const P = portalOf(s); if (P.open) return { ok: false, why: 'Schon eröffnet.' };
  if (s.cash < PORTAL_COST) return { ok: false, why: `Zu wenig Geld (${PORTAL_COST.toLocaleString('de-DE')} DH).` };
  pay(s, PORTAL_COST, 'kaeufe'); P.open = true; P.site.title = (title || s.company || 'Meine Wohnungen').slice(0, 26);
  note(s, `Deine Seite auf ${PORTAL_NAME} ist online – alle Häuser sind inseriert.`, 'good', 'immobilien');
  return { ok: true };
}
/** Werbewirkung 0–1 */
export const marketing = (P) => Math.min(1, Object.entries(P.ch).reduce((a, [k, v]) => a + (P_CHANNELS[k]?.reach ?? 0) * v / 100, 0) / 2);
export const adCost = (P) => Object.entries(P.ch).reduce((a, [k, v]) => a + (P_CHANNELS[k] ? P_CHANNELS[k].max * Math.pow(v / 100, 2) : 0), 0);
export const topCost = (s) => { const P = s.portal; if (!P?.open) return 0; return Object.keys(P.top).reduce((a, id) => a + (immoById(id) ? immoById(id).price * TOP_FEE : 0), 0); };
/** Mietausfall durch wackelige Mieter (Anteil) */
export const rentLoss = (s) => (s.portal?.open ? Math.max(0, (75 - s.portal.score) / 100) * 0.2 : 0.02);

/** Wirkung auf ein Haus: zusätzliche Auslastung, Toleranz für hohe Miete, Faktoren für Ferienwohnung */
export function portalMods(s, id, o) {
  const P = s.portal; if (!P?.open) return { occAdd: 0, tol: 0, inc: 1, cost: 1, ferien: false, loss: 0.02 };
  const mk = marketing(P), fer = !!P.ferien[id] && (o?.use ?? 'wohnen') === 'wohnen';
  return { occAdd: 0.03 + 0.06 * mk + (P.rating - 4) * 0.03 + (P.top[id] ? 0.05 : 0), tol: 0.35 * mk + (P.top[id] ? 0.1 : 0), inc: fer ? 1.45 : 1, cost: fer ? 1.6 : 1, ferien: fer, loss: rentLoss(s) };
}

// ---------- Aktionen ----------
export function setChannel(s, k, v) { const P = portalOf(s); if (P_CHANNELS[k]) P.ch[k] = Math.max(0, Math.min(100, Math.round(v))); }
export function toggleTop(s, id) { const P = portalOf(s); if (!immoOf(s).b[id]) return { ok: false, why: 'Gehört dir nicht.' }; if (P.top[id]) delete P.top[id]; else P.top[id] = true; return { ok: true }; }
export function toggleFerien(s, id) {
  const P = portalOf(s), o = immoOf(s).b[id]; if (!o) return { ok: false, why: 'Gehört dir nicht.' };
  if (o.use !== 'wohnen') return { ok: false, why: 'Ferienwohnungen gehen nur in Wohnhäusern.' };
  if (P.ferien[id]) delete P.ferien[id]; else P.ferien[id] = true; return { ok: true };
}
export function setTitle(s, id, t) { portalOf(s).titles[id] = String(t).slice(0, 40); }
export const titleOf = (s, B) => s.portal?.titles?.[B.id] || autoTitle(s, B);
export function autoTitle(s, B) {
  const o = immoOf(s).b[B.id], lv = o?.lv ?? 0;
  const feat = lv >= 5 ? 'Luxuswohnung mit Dachpool' : lv >= 4 ? 'Penthouse mit Aussicht' : lv >= 3 ? 'Altbau mit Dachterrasse' : lv >= 2 ? 'Modernisierte Wohnung mit Balkon' : lv >= 1 ? 'Frisch renovierter Altbau' : 'Charmanter Altbau';
  return `${feat}, ${B.street}`;
}
/** Ausstattung als Liste (aus der Ausbaustufe) */
export function features(o) {
  const lv = o?.lv ?? 0, f = ['Altbau', 'Parkett'];
  if (lv >= 1) f.push('Neue Fenster'); if (lv >= 2) f.push('Balkon', 'Aufzug'); if (lv >= 3) f.push('Dachterrasse'); if (lv >= 4) f.push('Penthouse'); if (lv >= 5) f.push('Pool', 'Concierge');
  return f;
}
export function acceptApp(s, appId) {
  const P = portalOf(s), i = P.apps.findIndex((a) => a.id === appId); if (i < 0) return { ok: false, why: 'Bewerbung nicht mehr da.' };
  const a = P.apps[i], o = immoOf(s).b[a.b], B = immoById(a.b); P.apps.splice(i, 1);
  if (!o || !B) return { ok: false, why: 'Haus gehört dir nicht mehr.' };
  const st = buildingStats(s, B, o);
  o.fill = Math.min(st.target + 0.02, (o.fill ?? st.target) + 1 / st.units);
  P.score = P.score * 0.85 + a.score * 0.15; P.stats.moved++; P.stats.today.moved++;
  return { ok: true, a };
}
export function rejectApp(s, appId) { const P = portalOf(s); P.apps = P.apps.filter((a) => a.id !== appId); return { ok: true }; }
export function setAuto(s, on, min) { const P = portalOf(s); if (on != null) P.auto = !!on; if (min != null) P.autoMin = Math.max(20, Math.min(90, Math.round(min))); }

/** Stunde im Portal: Werbekosten, neue Bewerber, automatisch annehmen, Ferien-Bewertungen (einmal am Tag) */
export function portalHour(s) {
  const P = s.portal; if (!P?.open) return;
  const h = 1 / HOURS, mk = marketing(P);
  const cost = adCost(P) + topCost(s); if (cost > 0) pay(s, cost * h, 'betrieb');
  const I = immoOf(s);
  for (const [id, o] of Object.entries(I.b)) {
    if (o.work || P.ferien[id]) continue;
    const B = immoById(id); if (!B) continue;
    const st = buildingStats(s, B, o), free = Math.round((st.target - st.occ) * st.units);
    P.stats.views += Math.round((3 + 12 * mk) * (P.top[id] ? 2 : 1));
    if (free <= 0) continue;
    const chance = Math.min(0.9, 0.08 * free * (1 + 2.5 * mk) * (P.rating / 4) * (P.top[id] ? 1.6 : 1));
    if (P.apps.length < 40 && rand(s) < chance) {
      const [job, inc] = JOBS[Math.floor(rand(s) * JOBS.length)], score = Math.round(25 + rand(s) * 73), rentMonth = st.income / Math.max(1, st.units * st.occ) * 30;   // Einkommen passend zur Miete (Spielwährung)
      P.apps.unshift({ id: ++P.nid, b: id, name: `${NAMES[Math.floor(rand(s) * NAMES.length)]} ${SURN[Math.floor(rand(s) * SURN.length)]}`, job, income: Math.round(rentMonth * (1.4 + score / 45) * inc / 4000 / 100) * 100, score, day: s.day, hour: s.hour, left: 24 });
      P.stats.inq++; P.stats.today.inq++;
    }
  }
  for (const a of [...P.apps]) { a.left--; if (P.auto && a.score >= P.autoMin && a.left < 22) acceptApp(s, a.id); else if (a.left <= 0) rejectApp(s, a.id); }
  if (s.hour === 20) {   // Ferienwohnungen: Gäste bewerten, Bewertung des Vermieters folgt allen Bewertungen
    for (const id of Object.keys(P.ferien)) {
      const B = immoById(id), o = I.b[id]; if (!B || !o) { delete P.ferien[id]; continue; }
      const q = buildingStats(s, B, o).quality, stars = Math.max(1, Math.min(5, Math.round(q / 20 + 0.3 + (rand(s) - 0.5) * 1.4)));
      const txt = REVIEW_TXT[stars][Math.floor(rand(s) * REVIEW_TXT[stars].length)];
      P.reviews.unshift({ name: `${NAMES[Math.floor(rand(s) * NAMES.length)]} ${SURN[Math.floor(rand(s) * SURN.length)][0]}.`, stars, text: txt, b: id, day: s.day }); if (P.reviews.length > 40) P.reviews.length = 40;
    }
    const recent = P.reviews.slice(0, 15), target = recent.length ? recent.reduce((a, r) => a + r.stars, 0) / recent.length : 3.6 + (I.cond - 50) / 60;
    P.rating = Math.max(1, Math.min(5, P.rating + (target * 0.6 + (P.score / 20) * 0.4 - P.rating) * 0.2));
    P.stats.today = { inq: 0, moved: 0 };
  }
}
