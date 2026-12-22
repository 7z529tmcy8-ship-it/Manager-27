// Lagen und Nachrichten: Entwicklungen laufen still im Hintergrund weiter – ohne Popups und ohne Pausen.
// Der Spieler reagiert über Regler, Ausbau und Finanzen. Jede Lage nennt, wo man gegensteuern kann.
// Alles fiktiv und abstrakt.

import { isImmo } from './immo.js';
import { clamp, rand, pay, gain, addMod, removeMod, note, reserveAmount, absHour, tickHour, estimate, storageCap, netWorth, ext } from './economy.js';
import { STRAINS, UPGRADES, protection, rivalOf, localOf } from './data.js';
import { shopHour } from './shop.js';
import { labHour } from './lab.js';

const dh = (n) => `${Math.round(n).toLocaleString('de-DE')} DH`;
const legalShield = (s) => Math.min(0.45, reserveAmount(s) / 60000 + Object.keys(s.properties).length * 0.03);
const lage = (s, id) => s.lagen.find((l) => l.id === id);
export const CATS = { betrieb: 'Betrieb', finanzen: 'Finanzen', personal: 'Personal', markt: 'Markt', behoerden: 'Behörden', unterwelt: 'Unterwelt', luxus: 'Luxus' };

/**
 * Lagen: chance(s) = Wahrscheinlichkeit pro Tag. Zeitlagen haben days, Fortschrittslagen eine Leiste (0–100),
 * die sich stündlich aus dem Zustand ergibt. tab = wo der Spieler gegensteuert.
 */
export const LAGEN = {
  ermittlung: {
    cat: 'behoerden', title: 'Ermittlung gegen deinen Betrieb', tab: 'finanzen', bar: 'Verdacht',
    hint: 'Risikobereitschaft senken, Sicherung ausbauen, legale Geschäfte kaufen. Eine hohe Finanzreserve dämpft Strafen.',
    chance: (s) => (s.attention > 55 ? (s.attention - 50) / 120 : 0),
    start: (s, l) => { l.progress = 25; return 'Kommissar Rachidi lässt den Hügel beobachten. Zivilwagen fahren öfter vorbei.'; },
    hour: (s, l) => (s.attention - 45) * 0.012 + (s.attention >= 90 ? 1.2 : 0) - s.upgrades.sicherung * 0.05,
    full: (s) => {
      const fine = (8000 + s.fields.length * 1500) * (1 - legalShield(s));
      pay(s, fine); const lost = s.inventory * 0.5; s.inventory -= lost;
      s.fields.forEach((f) => (f.stage *= 0.6)); s.reputation = clamp(s.reputation - 8); s.attention = 50;
      return { text: `Durchsuchung am Hügel: ${dh(fine)} Strafe, ${Math.round(lost)} kg beschlagnahmt, Felder beschädigt.`, kind: 'bad' };
    },
    empty: () => ({ text: 'Die Ermittlung wurde eingestellt. Rachidi hat das Interesse verloren.', kind: 'good' }),
  },
  unmut: {
    cat: 'personal', title: 'Unmut in der Belegschaft', tab: 'personal', bar: 'Streikgefahr',
    hint: 'Löhne erhöhen, Arbeitsintensität senken oder Unterkünfte ausbauen.',
    chance: (s) => (s.satisfaction < 40 && s.workers.length >= 3 ? 0.6 : 0),
    start: (s, l) => { l.progress = 20; return 'In den Unterkünften wird getuschelt. Die Leute sind unzufrieden.'; },
    hour: (s) => (42 - s.satisfaction) * 0.03,
    full: (s) => {
      s.halted = 24; const n = Math.min(2, s.workers.length); s.workers.splice(0, n); s.reputation = clamp(s.reputation - 3); s.satisfaction = clamp(s.satisfaction + 8);
      return { text: `Streik! Ein Tag Stillstand, ${n} Leute haben gekündigt.`, kind: 'bad' };
    },
    empty: () => ({ text: 'Die Stimmung hat sich beruhigt. Die Belegschaft arbeitet wieder gern.', kind: 'good' }),
  },
  mehltau: {
    cat: 'betrieb', title: 'Mehltau auf den Feldern', tab: 'plantage', bar: 'Befall',
    hint: 'Wartungsbudget auf mindestens 50 % und Qualitätsinvestition auf mindestens 35 % stellen. Gewächshäuser sind geschützt.',
    chance: (s) => (s.equipment < 45 || s.sliders.qualitaet < 30 ? 0.12 : 0.01),
    start: (s, l) => { l.progress = 30; addMod(s, 'growth', -0.2, 24 * 30, 'Mehltau'); return 'Weißer Belag auf den Blättern. Die Pflanzen wachsen langsamer.'; },
    hour: (s) => (s.sliders.wartung >= 50 && s.sliders.qualitaet >= 35 ? -1.4 : 0.5),
    full: (s) => { s.fields.forEach((f) => { if (!f.gh) f.stage *= 0.5; }); removeMod(s, 'Mehltau'); return { text: 'Der Mehltau hat die Felder stark geschädigt – halbe Ernte verloren.', kind: 'bad' }; },
    empty: (s) => { removeMod(s, 'Mehltau'); return { text: 'Der Mehltau ist besiegt. Die Felder wachsen wieder normal.', kind: 'good' }; },
  },
  preiskampf: {
    cat: 'unterwelt', title: 'Preiskampf der Brüder Tazi', tab: 'plantage', days: 6,
    hint: 'Hohe Qualität (ab 60) schützt deine Preise. Teurere Sorten leiden weniger.',
    chance: (s) => (s.day >= 5 ? 0.05 : 0),
    start: (s) => { const p = s.quality >= 60 ? -0.06 : -0.14; addMod(s, 'price', p, 24 * 6, 'Preiskampf'); return `Die Brüder Tazi verkaufen im Hafen zu Dumpingpreisen. Deine Preise sinken um ${Math.round(-p * 100)} %${s.quality >= 60 ? ' – deine Qualität federt es ab' : ''}.`; },
    end: () => ({ text: 'Den Tazis ist das Geld ausgegangen. Die Preise erholen sich.', kind: 'good' }),
  },
  konkurrenz: {
    cat: 'unterwelt', title: (s) => `${rivalOf(s).leader} wirbt Händler ab`, tab: 'finanzen', days: 8,
    hint: 'Mehr Ruf und höhere Risikobereitschaft gleichen fehlende Händler aus.',
    chance: (s) => (s.day >= 6 && !(s.rival?.until > s.day) ? 0.03 : 0),
    start: (s) => { addMod(s, 'demand', -0.15, 24 * 8, 'Konkurrenz'); return `${rivalOf(s).first} bietet deinen Händlern Rabatte. Die Nachfrage sinkt.`; },
    end: (s) => ({ text: `${rivalOf(s).first} hat sich mit seinen Händlern überworfen. Sie kommen zurück.`, kind: 'good' }),
  },
  boom: {
    cat: 'markt', title: 'Nachfrage-Boom', tab: 'finanzen', days: 5,
    hint: 'Jetzt lohnt sich ein volles Lager und eine höhere Risikobereitschaft.',
    chance: () => 0.05,
    start: (s) => { addMod(s, 'demand', 0.25, 24 * 5, 'Boom'); return 'Händler aus dem Norden kaufen alles, was sie bekommen. Die Nachfrage steigt deutlich.'; },
    end: () => ({ text: 'Der Boom ist vorbei, die Nachfrage normalisiert sich.', kind: 'info' }),
  },
  grosskunde: {
    cat: 'unterwelt', title: 'Großkunde im Hafen', tab: 'finanzen', days: 2,
    hint: 'Gute Preise – aber er zieht Aufmerksamkeit an. Risikobereitschaft bestimmt, wie viel du ihm verkaufst.',
    chance: (s) => (s.inventory > 80 ? 0.04 : 0),
    start: (s) => { addMod(s, 'demand', 0.4, 48, 'Großkunde'); addMod(s, 'price', 0.12, 48, 'Großkunde'); addMod(s, 'attention', 0.4, 48, 'Großkunde'); return 'Ein Fremder aus Tanger kauft große Mengen zu guten Preisen. Niemand kennt ihn.'; },
    end: () => ({ text: 'Der Großkunde ist wieder abgereist.', kind: 'info' }),
  },
  hitze: {
    cat: 'betrieb', title: 'Hitzewelle', tab: 'plantage', days: 4,
    hint: 'Bewässerung und Tiefbrunnen senken den Schaden. Gewächshäuser sind geschützt.',
    chance: () => 0.04,
    start: (s) => { const g = (s.upgrades.bewaesserung ? -0.15 : -0.35) * (1 - UPGRADES.brunnen.levels[s.upgrades.brunnen ?? 0].heat); addMod(s, 'growth', g, 24 * 4, 'Hitzewelle'); return `Über 40 Grad im Rif. Die Pflanzen wachsen ${Math.round(-g * 100)} % langsamer.`; },
    end: () => ({ text: 'Die Hitzewelle ist vorbei.', kind: 'info' }),
  },
  presse: {
    cat: 'behoerden', title: 'Journalistin recherchiert', tab: 'personal', days: 5,
    hint: 'Zufriedene Leute und gute Qualität sorgen für einen freundlichen Artikel.',
    chance: (s) => (s.fields.length >= 3 ? 0.03 : 0),
    start: (s) => { addMod(s, 'attention', 0.3, 24 * 5, 'Presse'); return `Eine Journalistin aus ${localOf(s).press} stellt in ${localOf(s).village} Fragen über deinen Hof.`; },
    end: (s) => {
      const good = s.satisfaction >= 55 && s.quality >= 50;
      s.reputation = clamp(s.reputation + (good ? 6 : -6));
      return good ? { text: `Der Artikel erscheint: „Der Bauer, der ${localOf(s).village} Arbeit gibt.“ Dein Ruf steigt.`, kind: 'good' } : { text: 'Der Artikel stellt unbequeme Fragen über deinen Betrieb. Dein Ruf leidet.', kind: 'bad' };
    },
  },
};

// Einmalige Nachrichten (ohne Dauer), täglich geprüft
const ONCE = [
  { id: 'ueberfall', cat: 'unterwelt', chance: (s) => (s.day >= 10 && s.inventory > 80 && !(s.rival?.until > s.day) ? 0.05 : 0),
    run: (s) => {
      const P = protection(s), need = 4 + rand(s) * 14;
      if (P >= need) {
        s.reputation = clamp(s.reputation + 2); if ((s.sec?.arms.gewehr ?? 0) + (s.sec?.arms.flinte ?? 0) > 0) s.attention = clamp(s.attention + 4);
        return { text: `Nachts wollten ${rivalOf(s).men} das Lager ausräumen. Deine Wachen haben sie verjagt.`, kind: 'good' };
      }
      const lost = s.inventory * 0.3 * Math.max(0.2, 1 - P / need); s.inventory -= lost;
      return { text: `Überfall aufs Lager: ${Math.round(lost)} kg gestohlen. Mehr und besser ausgerüstete Wachen schützen.`, kind: 'bad' };
    } },
  { id: 'sabotage', cat: 'unterwelt', chance: (s) => (s.day >= 8 && s.fields.length && !(s.rival?.until > s.day) ? 0.04 * (1 - s.upgrades.sicherung * 0.4) * Math.max(0.1, 1 + ext(s, 'sabotage')) / (1 + protection(s) * 0.15) : 0),
    run: (s) => { const i = Math.floor(rand(s) * s.fields.length); s.fields[i].stage *= 0.3; return { text: `Sabotage: Feld ${i + 1} wurde nachts zertrampelt. Mehr Sicherung schützt.`, kind: 'bad' }; } },
  { id: 'unfall', cat: 'personal', chance: (s) => (s.sliders.personal > 65 && s.workers.length ? (s.sliders.personal - 60) / 160 : 0),
    run: (s) => { if (s.sliders.lohn >= 45) { pay(s, 1200, 'loehne'); return { text: 'Arbeitsunfall bei der Ernte. Der Betrieb zahlt die Klinik (1.200 DH). Weniger Überstunden senken das Risiko.', kind: 'info' }; }
      s.satisfaction = clamp(s.satisfaction - 8); s.reputation = clamp(s.reputation - 3); return { text: 'Arbeitsunfall – bei den niedrigen Löhnen fühlt sich niemand verantwortlich. Stimmung und Ruf sinken.', kind: 'bad' }; } },
  { id: 'dorffest', cat: 'betrieb', chance: (s) => (s.satisfaction > 65 && s.reputation > 40 ? 0.05 : 0),
    run: (s) => { s.reputation = clamp(s.reputation + 4); s.attention = clamp(s.attention - 3); return { text: `Beim Fest in ${localOf(s).village} spricht man gut über dich. Ruf +4.`, kind: 'good' }; } },
  { id: 'geruechte', cat: 'personal', chance: (s) => (s.satisfaction < 35 ? 0.15 : 0),
    run: (s) => { s.reputation = clamp(s.reputation - 4); return { text: 'Im Café erzählen ehemalige Arbeiter Schlechtes über dich. Ruf −4.', kind: 'bad' }; } },
  { id: 'bank', cat: 'finanzen', chance: (s) => (s.cash < 8000 && s.loan === 0 && !s.flags.bankangebot ? 0.5 : 0),
    run: (s) => { s.flags.bankangebot = 1; s.flags.sonderkredit = s.day + 10; return { text: `Die ${localOf(s).bank} bietet 10 Tage lang einen Sonderkredit zu 0,4 % statt 0,6 % Zinsen (Finanzen → Bank).`, kind: 'info' }; } },
  { id: 'spende', cat: 'betrieb', chance: (s) => (s.day >= 3 && !s.flags.brunnen && s.cash > 15000 ? 0.15 : 0),
    run: (s) => { s.flags.brunnen = 1; if (s.reputation >= 30) { pay(s, 1500); s.reputation = clamp(s.reputation + 6); return { text: 'Dein Betrieb hat 1.500 DH für den neuen Dorfbrunnen gespendet. Hadj Moussa ist dankbar.', kind: 'good' }; }
      return { text: 'Das Dorf sammelt für einen Brunnen. Mit mehr Ruf hätte man dich gefragt.', kind: 'info' }; } },
];

const MILESTONES = [50000, 100000, 250000, 500000, 1000000, 2500000];

/** Eine Spielstunde Simulation inklusive Hintergrund-Entwicklungen. Gibt neue Nachrichten zurück. */
export function simHour(s) {
  const out = tickHour(s);
  if (s.bankrupt || isImmo(s)) return out;   // Welt 12: keine Lagen, kein Shop, kein Labor
  out.push(...shopHour(s));
  out.push(...labHour(s));
  const push = (r, cat, title) => { if (r) out.push(note(s, title ? `${title}: ${r.text}` : r.text, r.kind, cat)); };
  // Laufende Lagen
  for (const l of [...s.lagen]) {
    const d = LAGEN[l.id];
    if (!d) { s.lagen.splice(s.lagen.indexOf(l), 1); continue; }
    if (d.days) { if (absHour(s) >= l.until) { s.lagen.splice(s.lagen.indexOf(l), 1); push(d.end?.(s, l), d.cat); } continue; }
    l.progress = Math.max(0, Math.min(100, l.progress + d.hour(s, l)));
    if (l.progress >= 100) { s.lagen.splice(s.lagen.indexOf(l), 1); push(d.full(s, l), d.cat); }
    else if (l.progress <= 0 && d.empty) { s.lagen.splice(s.lagen.indexOf(l), 1); push(d.empty(s, l), d.cat); }
  }
  // Einmal am Tag: neue Lagen, Einzelmeldungen, Warnungen
  if (s.hour === 9) {
    for (const [id, d] of Object.entries(LAGEN)) {
      if (lage(s, id) || (s.flags[`cd_${id}`] ?? 0) > s.day) continue;
      if (rand(s) < d.chance(s)) {
        const l = { id, since: s.day, progress: 0 };
        const text = d.start(s, l);
        if (d.days) l.until = absHour(s) + d.days * 24;
        s.lagen.push(l); s.flags[`cd_${id}`] = s.day + (d.days ?? 4) + 5;
        out.push(note(s, `${typeof d.title === 'function' ? d.title(s) : d.title}: ${text}`, d.cat === 'markt' && id === 'boom' ? 'good' : 'warn', d.cat));
      }
    }
    for (const o of ONCE) if ((s.flags[`cd_${o.id}`] ?? 0) <= s.day && rand(s) < o.chance(s)) { s.flags[`cd_${o.id}`] = s.day + 6; push(o.run(s), o.cat); }
    const e = estimate(s);
    if (s.cash < e.costTotal * 2 && (s.flags.warnCash ?? 0) <= s.day) { s.flags.warnCash = s.day + 3; out.push(note(s, 'Die Kasse wird knapp. Ausbauinvestition senken, Kosten kürzen oder einen Kredit aufnehmen.', 'warn', 'finanzen')); }
    if (s.inventory > storageCap(s) * 0.85 && (s.flags.warnStore ?? 0) <= s.day) { s.flags.warnStore = s.day + 2; out.push(note(s, 'Das Lager ist fast voll. Lagerhalle ausbauen oder mehr verkaufen (Risikobereitschaft).', 'warn', 'betrieb')); }
    for (const st of STRAINS) if (st.rep > 0 && s.reputation >= st.rep && !s.strains.includes(st.id) && !s.flags[`sorte_${st.id}`]) {
      s.flags[`sorte_${st.id}`] = 1; out.push(note(s, `Der Saatgut-Händler bietet dir jetzt ${st.name} an (Plantage → Sorten).`, 'info', 'markt'));
    }
    const w = netWorth(s);
    for (const m of MILESTONES) if (w >= m && !s.flags[`ms_${m}`]) { s.flags[`ms_${m}`] = 1; out.push(note(s, `Dein Vermögen übersteigt ${dh(m)}.`, 'good', 'luxus')); }
  }
  return out;
}

/** Ungelesene wichtige Nachrichten */
export const unread = (s) => s.log.filter((n) => n.id > (s.readId ?? 0) && ['bad', 'warn', 'good'].includes(n.kind)).length;
export const markRead = (s) => { s.readId = s.nid ?? 0; };
