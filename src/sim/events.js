// Ereigniskarten: Entscheidungen mit unsicherem Ausgang. Alles fiktiv und abstrakt.
// Jede Karte: weight(s) (0 = kommt nicht), setup(s) für gewürfelte Zahlen, text, choices mit run(s, v) → Ergebnistext.

import { clamp, rand, pay, gain, addMod, note, reserveAmount, absHour } from './economy.js';

const dh = (n) => `${Math.round(n).toLocaleString('de-DE')} DH`;
const chance = (s, p) => rand(s) < p;
/** Rücklagen und gute Anwälte dämpfen rechtliche Folgen */
const legalShield = (s) => Math.min(0.4, reserveAmount(s) / 60000);

export const CHARACTERS = {
  rachidi: { name: 'Kommissar Rachidi', role: 'Polizei Marsa Taziri', color: '#3b5ba8' },
  driss: { name: 'Driss El Mansouri', role: 'Großgrundbesitzer, Rivale', color: '#7a3b2e' },
  tazi: { name: 'Die Brüder Tazi', role: 'Zwischenhändler, Rivalen', color: '#5a4a8a' },
  moussa: { name: 'Hadj Moussa', role: 'Dorfältester von Taziri', color: '#6a7a3a' },
  salma: { name: 'Salma Idrissi', role: 'Journalistin', color: '#a8553b' },
  youssra: { name: 'Youssra Benjelloun', role: 'Bankberaterin', color: '#2e6a6a' },
  vorarbeiter: { name: 'Dein Vorarbeiter', role: 'Belegschaft', color: '#8a6a44' },
  fremder: { name: 'Ein Fremder aus Tanger', role: 'Großkunde', color: '#444c5e' },
};

export const EVENTS = [
  {
    id: 'kontrolle', who: 'rachidi', title: 'Unangemeldete Kontrolle',
    weight: (s) => (s.attention > 28 ? (s.attention - 20) / 18 : 0),
    setup: (s) => ({ fine: 2500 + s.attention * 90 + rand(s) * 2500 }),
    text: (s, v) => `Zwei Streifenwagen stehen am Tor. Kommissar Rachidi will sich „nur mal umsehen“. Im Lager liegen ${Math.round(s.inventory)} kg Ware.`,
    choices: [
      { label: 'Kooperieren und Papiere zeigen', hint: 'Ausgang ungewiss',
        run: (s, v) => {
          const p = 0.75 - s.attention / 180 + s.upgrades.sicherung * 0.06;
          if (chance(s, p)) { s.attention = clamp(s.attention - 12); return 'Rachidi findet nichts, was ihn interessiert. Er geht – diesmal.'; }
          const f = v.fine * (1 - legalShield(s)); pay(s, f); const lost = s.inventory * 0.3; s.inventory -= lost;
          s.reputation = clamp(s.reputation - 6); s.attention = clamp(s.attention + 6);
          return `Er wird fündig. ${dh(f)} Strafe, ${Math.round(lost)} kg beschlagnahmt, dein Ruf leidet.`;
        } },
      { label: 'Ihn zum Tee einladen', hint: '1.500 DH, kann nach hinten losgehen',
        run: (s) => {
          pay(s, 1500);
          if (chance(s, 0.7)) { s.attention = clamp(s.attention - 22); return 'Bei Minztee und Gebäck wird es ein langes, freundliches Gespräch. Rachidi vergisst, warum er kam.'; }
          s.attention = clamp(s.attention + 14); s.reputation = clamp(s.reputation - 5);
          return 'Rachidi fühlt sich bestochen und ist beleidigt. Er wird wiederkommen.';
        } },
      { label: 'Lager vorher räumen lassen', hint: 'Sicher, aber teuer',
        run: (s) => { const lost = s.inventory * 0.45; s.inventory -= lost; s.attention = clamp(s.attention - 18); return `Deine Leute schaffen ${Math.round(lost)} kg weg – die meisten davon tauchen nie wieder auf. Die Kontrolle bleibt ergebnislos.`; } },
    ],
  },
  {
    id: 'driss_angebot', who: 'driss', title: 'Ein Angebot vom Nachbarn',
    weight: (s) => (!s.flags.driss && s.day >= 4 ? 1.2 : 0),
    setup: (s) => ({ price: 0.8 }),
    text: () => 'Driss El Mansouri lässt sich im Mercedes vorfahren. „Ich kaufe deine ganze Ernte, jeden Monat, zu einem festen Preis. Unter Nachbarn.“ Sein Preis liegt deutlich unter dem Markt – dafür ist er ein sicherer Abnehmer.',
    choices: [
      { label: 'Partnerschaft annehmen', hint: 'Sicher, weniger Gewinn',
        run: (s) => { s.flags.driss = 'partner'; addMod(s, 'price', -0.12, 24 * 20, 'Driss-Vertrag'); addMod(s, 'demand', 0.3, 24 * 20, 'Driss-Vertrag'); s.attention = clamp(s.attention - 8);
          return 'Handschlag. 20 Tage lang kauft Driss mehr ab – aber zu schlechteren Preisen. Und er kennt jetzt deinen Betrieb.'; } },
      { label: 'Höflich ablehnen', hint: 'Er merkt sich das',
        run: (s) => { s.flags.driss = 'abgelehnt'; return '„Wie du meinst.“ Driss lächelt, aber nicht mit den Augen.'; } },
      { label: 'Ihn auslachen', hint: 'Mutig',
        run: (s) => { s.flags.driss = 'feind'; s.reputation = clamp(s.reputation + 4); return 'Die Arbeiter haben es gehört. Im Dorf erzählt man sich davon – Driss wird das nicht vergessen.'; } },
    ],
  },
  {
    id: 'sabotage', who: 'driss', title: 'Nachts auf den Feldern',
    weight: (s) => (s.flags.driss === 'feind' ? 0.9 : s.flags.driss === 'abgelehnt' ? 0.45 : 0) * (1 - s.upgrades.sicherung * 0.35),
    setup: (s) => ({ field: Math.floor(rand(s) * s.fields.length) }),
    text: (s, v) => `Am Morgen ist Feld ${v.field + 1} zertrampelt, die Bewässerung zerschnitten. Reifenspuren führen Richtung Norden – zu Driss El Mansouri.`,
    choices: [
      { label: 'Wachen einstellen', hint: '2.500 DH, schützt 10 Tage',
        run: (s, v) => { pay(s, 2500); s.fields[v.field].stage *= 0.5; addMod(s, 'attention', 0.15, 240, 'Wachen'); s.flags.wachen = absHour(s) + 240; return 'Bewaffnete Wachleute patrouillieren nachts. Das Feld erholt sich – aber die Wachen fallen auf.'; } },
      { label: 'Zur Polizei gehen', hint: 'Riskant',
        run: (s, v) => { s.fields[v.field].stage = 0;
          if (chance(s, 0.45)) { s.flags.driss = 'abgelehnt'; s.reputation = clamp(s.reputation + 5); return 'Rachidi stattet Driss einen Besuch ab. Ruhe – vorerst. Im Dorf respektiert man, dass du den offiziellen Weg gehst.'; }
          s.attention = clamp(s.attention + 15); return 'Rachidi notiert sich alles – vor allem, was auf deinem Hof wächst.'; } },
      { label: 'Hinnehmen', hint: 'Feld verloren',
        run: (s, v) => { s.fields[v.field].stage = 0; s.satisfaction = clamp(s.satisfaction - 6); return 'Du lässt neu pflanzen. Die Arbeiter fragen sich, ob du sie schützen kannst.'; } },
    ],
  },
  {
    id: 'streik', who: 'vorarbeiter', title: 'Die Belegschaft murrt',
    weight: (s) => (s.satisfaction < 45 && s.workers.length >= 3 ? (50 - s.satisfaction) / 12 : 0),
    setup: () => ({}),
    text: (s) => `Dein Vorarbeiter steht mit ${s.workers.length} Leuten vor dem Haus. „Wir arbeiten erst weiter, wenn sich etwas ändert.“`,
    choices: [
      { label: 'Löhne deutlich erhöhen', hint: 'Lohn-Regler +15',
        run: (s) => { s.sliders.lohn = Math.min(100, s.sliders.lohn + 15); s.satisfaction = clamp(s.satisfaction + 12); return 'Jubel auf dem Hof. Die Lohnkosten steigen dauerhaft.'; } },
      { label: 'Einmal-Bonus zahlen', hint: '180 DH pro Kopf',
        run: (s) => { pay(s, 180 * s.workers.length, 'loehne'); addMod(s, 'sat', 14, 24 * 6, 'Bonus'); s.satisfaction = clamp(s.satisfaction + 8); return 'Das Geld beruhigt – für ein paar Tage.'; } },
      { label: 'Hart bleiben', hint: 'Ungewiss',
        run: (s) => { s.halted = 12;
          if (chance(s, 0.4)) { s.satisfaction = clamp(s.satisfaction + 4); return 'Nach einem halben Tag geben sie nach. Du hast dich durchgesetzt.'; }
          const n = Math.min(2, s.workers.length); s.workers.splice(0, n); s.reputation = clamp(s.reputation - 4); return `${n} Leute packen ihre Sachen. Im Dorf redet man über dich.`; } },
    ],
  },
  {
    id: 'grossauftrag', who: 'fremder', title: 'Großkunde aus Tanger',
    weight: (s) => (s.inventory > 90 ? 0.6 + s.sliders.risiko / 120 : 0),
    setup: (s) => ({ kg: Math.round(Math.min(s.inventory * 0.8, 80 + rand(s) * 200)), mult: 1.45 + rand(s) * 0.4 }),
    text: (s, v) => `Ein Mann in teurer Jacke will ${v.kg} kg auf einmal – zum ${v.mult.toFixed(2).replace('.', ',')}-fachen Marktpreis, bar. Niemand im Hafen kennt ihn.`,
    choices: [
      { label: 'Zuschlagen', hint: 'Viel Geld, viel Risiko',
        run: (s, v) => { s.inventory -= v.kg;
          if (chance(s, 0.78 - s.attention / 300)) { const g = v.kg * s.market.price * v.mult; gain(s, g, 'verkauf'); s.attention = clamp(s.attention + 10); return `Der Deal läuft glatt: ${dh(g)} in bar.`; }
          s.attention = clamp(s.attention + 30); return 'Der „Kunde“ verschwindet mit der Ware – und ohne zu bezahlen. Kurz darauf fahren Zivilwagen am Hof vorbei.'; } },
      { label: 'Nur die Hälfte liefern', hint: 'Vorsichtiger',
        run: (s, v) => { const kg = v.kg / 2; s.inventory -= kg; const g = kg * s.market.price * (v.mult - 0.15); gain(s, g, 'verkauf'); s.attention = clamp(s.attention + 5); return `Er murrt, zahlt aber ${dh(g)}.`; } },
      { label: 'Ablehnen', hint: 'Kein Risiko', run: () => 'Du schickst ihn weg. Vielleicht war es klug.' },
    ],
  },
  {
    id: 'brunnen', who: 'moussa', title: 'Ein neuer Brunnen für Taziri',
    weight: (s) => (!s.flags.brunnen && s.day >= 3 ? 0.8 : 0),
    setup: () => ({}),
    text: () => 'Hadj Moussa, der Dorfälteste, bittet um eine Spende für den neuen Dorfbrunnen. „Wer dem Dorf gibt, dem gibt das Dorf zurück.“',
    choices: [
      { label: 'Großzügig spenden', hint: '3.000 DH',
        run: (s) => { pay(s, 3000); s.flags.brunnen = 1; s.reputation = clamp(s.reputation + 10); s.attention = clamp(s.attention - 8); return 'Dein Name steht jetzt auf einer Tafel am Brunnen. Im Dorf schaut man weg, wenn Fremde Fragen stellen.'; } },
      { label: 'Kleine Spende', hint: '800 DH',
        run: (s) => { pay(s, 800); s.flags.brunnen = 1; s.reputation = clamp(s.reputation + 3); return 'Hadj Moussa bedankt sich höflich.'; } },
      { label: 'Ablehnen', hint: 'Ruf sinkt',
        run: (s) => { s.flags.brunnen = 1; s.reputation = clamp(s.reputation - 6); return 'Im Café erzählt man sich, dass der Neue vom Hügel geizig ist.'; } },
    ],
  },
  {
    id: 'journalistin', who: 'salma', title: 'Fragen einer Journalistin',
    weight: (s) => (s.fields.length >= 3 && !s.flags.salma ? 0.5 + s.attention / 80 : 0),
    setup: () => ({}),
    text: () => 'Salma Idrissi schreibt für eine Zeitung in Rabat über „das neue Geld in den Rif-Dörfern“. Sie möchte mit dir sprechen – und hat schon Fotos vom Hügel gemacht.',
    choices: [
      { label: 'Interview geben', hint: 'Ungewiss',
        run: (s) => { s.flags.salma = 1;
          if (chance(s, 0.55)) { s.reputation = clamp(s.reputation + 8); s.attention = clamp(s.attention - 5); return 'Der Artikel beschreibt dich als Bauern, der dem Dorf Arbeit gibt. Gute Presse.'; }
          s.attention = clamp(s.attention + 18); return 'Der Artikel stellt unbequeme Fragen. In Rabat liest man ihn aufmerksam.'; } },
      { label: 'Ihr „die Recherche erleichtern“', hint: '4.000 DH, moralisch heikel',
        run: (s) => { pay(s, 4000); s.flags.salma = 1;
          if (chance(s, 0.6)) return 'Der Artikel erscheint nie. Du fragst dich, ob das richtig war.';
          s.attention = clamp(s.attention + 25); s.reputation = clamp(s.reputation - 10); return 'Sie veröffentlicht – inklusive deines Angebots. Ein Skandal.'; } },
      { label: 'Tür zumachen', hint: 'Sie schreibt trotzdem',
        run: (s) => { s.flags.salma = 1; s.attention = clamp(s.attention + 8); return '„Kein Kommentar“ steht nun in der Zeitung – das klingt nie gut.'; } },
    ],
  },
  {
    id: 'unfall', who: 'vorarbeiter', title: 'Unfall bei der Ernte',
    weight: (s) => (s.workers.length > 2 ? 0.25 + s.sliders.personal / 140 : 0),
    setup: (s) => ({ name: s.workers[Math.floor(rand(s) * s.workers.length)]?.name ?? 'Ein Arbeiter' }),
    text: (s, v) => `${v.name} hat sich bei der Arbeit schwer an der Hand verletzt. Überstunden und Müdigkeit, sagen die anderen.`,
    choices: [
      { label: 'Klinik in Al Hoceima zahlen', hint: '1.400 DH',
        run: (s) => { pay(s, 1400); s.satisfaction = clamp(s.satisfaction + 6); s.reputation = clamp(s.reputation + 2); return 'Die Hand heilt gut. Die Belegschaft sieht, dass du dich kümmerst.'; } },
      { label: 'Selbst verbinden lassen', hint: 'Spart Geld',
        run: (s) => { s.satisfaction = clamp(s.satisfaction - 10);
          if (chance(s, 0.35)) { s.reputation = clamp(s.reputation - 6); return 'Die Wunde entzündet sich. Die ganze Gegend spricht davon.'; }
          return 'Es geht gerade so gut. Die Stimmung ist trotzdem im Keller.'; } },
    ],
  },
  {
    id: 'saatgut', who: 'fremder', title: 'Unbekanntes Saatgut',
    weight: (s) => (!s.flags.saatgut && s.day >= 6 ? 0.45 : 0),
    setup: () => ({}),
    text: () => 'Ein Händler aus dem Süden bietet eine „neue Sorte“ an. Ertragreicher, sagt er. Beweise hat er keine.',
    choices: [
      { label: 'Ausprobieren', hint: '3.200 DH, Glücksspiel',
        run: (s) => { pay(s, 3200); s.flags.saatgut = 1;
          if (chance(s, 0.55)) { addMod(s, 'quality', 10, 24 * 40, 'Neue Sorte'); return 'Volltreffer! Die neue Sorte hebt die Qualität deutlich – für die nächsten 40 Tage.'; }
          addMod(s, 'growth', -0.15, 24 * 8, 'Schlechte Sorte'); return 'Die Pflanzen kümmern. Acht Tage langsameres Wachstum.'; } },
      { label: 'Ablehnen', hint: 'Sicher', run: (s) => { s.flags.saatgut = 1; return 'Du bleibst bei dem, was du kennst.'; } },
    ],
  },
  {
    id: 'pruefung', who: 'youssra', title: 'Steuerprüfung angekündigt',
    weight: (s) => (s.day >= 8 && (s.history.at(-1)?.income ?? 0) > 2500 ? 0.35 + Object.keys(s.properties).length * 0.1 : 0),
    setup: (s) => ({ fine: 3000 + (s.history.at(-1)?.income ?? 0) * 1.2 }),
    text: (s, v) => 'Das Finanzamt in Al Hoceima will deine Bücher der letzten Monate sehen. Youssra von der Bank rät dir zu einem Berater.',
    choices: [
      { label: 'Steuerberater bezahlen', hint: '2.200 DH, sicher',
        run: (s) => { pay(s, 2200); s.reputation = clamp(s.reputation + 2); return 'Alles ordentlich. Der Prüfer geht zufrieden.'; } },
      { label: 'Selbst vorlegen', hint: 'Ungewiss',
        run: (s, v) => { if (chance(s, 0.5)) return 'Ein paar Fragen, dann ist der Prüfer zufrieden. Glück gehabt.';
          const f = v.fine * (1 - legalShield(s)); pay(s, f); return `Fehler in den Büchern: ${dh(f)} Nachzahlung.`; } },
      { label: 'Bücher „kreativ“ gestalten', hint: 'Unmoralisch, großes Risiko',
        run: (s, v) => { if (chance(s, 0.55)) { gain(s, 1500); return 'Der Prüfer merkt nichts und du bekommst sogar eine Rückzahlung.'; }
          const f = v.fine * 2.2 * (1 - legalShield(s)); pay(s, f); s.attention = clamp(s.attention + 15); s.reputation = clamp(s.reputation - 8);
          return `Aufgeflogen. ${dh(f)} Strafe und ein Vermerk, der weitere Behörden neugierig macht.`; } },
    ],
  },
  {
    id: 'tazi_preiskampf', who: 'tazi', title: 'Preiskampf der Brüder Tazi',
    weight: (s) => (s.day >= 5 ? 0.45 + s.fields.length * 0.05 : 0),
    setup: () => ({}),
    text: () => 'Die Brüder Tazi überschwemmen den Hafen mit billiger Ware. Die Händler drücken deine Preise.',
    choices: [
      { label: 'Mitziehen', hint: 'Preise −15 %, mehr Absatz',
        run: (s) => { addMod(s, 'price', -0.15, 24 * 6, 'Preiskampf'); addMod(s, 'demand', 0.25, 24 * 6, 'Preiskampf'); return 'Du verkaufst mehr, verdienst aber pro Kilo weniger. Sechs Tage lang.'; } },
      { label: 'Auf Qualität setzen', hint: 'Bei hoher Qualität klug',
        run: (s) => { if (s.quality >= 60) { addMod(s, 'price', 0.08, 24 * 6, 'Qualitätsruf'); s.reputation = clamp(s.reputation + 4); return 'Die Händler merken den Unterschied. Deine Ware bleibt gefragt – sogar teurer.'; }
          addMod(s, 'demand', -0.25, 24 * 6, 'Preiskampf'); return 'Deine Qualität überzeugt nicht genug. Die Händler kaufen bei den Tazis.'; } },
      { label: 'Den Brüdern „einen Besuch“ abstatten', hint: 'Eskalation',
        run: (s) => { if (chance(s, 0.5)) { addMod(s, 'demand', 0.15, 24 * 10, 'Tazis eingeschüchtert'); s.reputation = clamp(s.reputation + 3); return 'Nach einem langen Gespräch ziehen sich die Tazis aus deinem Revier zurück.'; }
          s.attention = clamp(s.attention + 20); s.reputation = clamp(s.reputation - 5); return 'Es gibt Streit im Hafen, jemand ruft die Polizei. Schlechte Idee.'; } },
    ],
  },
  {
    id: 'hitze', who: 'vorarbeiter', title: 'Hitzewelle',
    weight: (s) => 0.35,
    setup: () => ({}),
    text: (s) => `Seit Tagen über 40 Grad. Die Pflanzen lassen die Blätter hängen.${s.upgrades.bewaesserung ? ' Die Bewässerung arbeitet am Limit.' : ' Ohne Bewässerung wird es eng.'}`,
    choices: [
      { label: 'Wasser vom Tankwagen kaufen', hint: '1.800 DH',
        run: (s) => { pay(s, 1800); return 'Die Felder kommen gut durch die Hitze.'; } },
      { label: 'Durchhalten', hint: 'Wachstum leidet',
        run: (s) => { const v = s.upgrades.bewaesserung ? -0.15 : -0.4; addMod(s, 'growth', v, 24 * 4, 'Hitzewelle'); return s.upgrades.bewaesserung ? 'Dank Bewässerung nur leichte Einbußen.' : 'Vier Tage lang wächst fast nichts.'; } },
    ],
  },
  {
    id: 'kredit', who: 'youssra', title: 'Ein Angebot der Bank',
    weight: (s) => (s.cash < 8000 && s.loan === 0 && !s.flags.kreditangebot ? 0.9 : 0),
    setup: () => ({}),
    text: () => 'Youssra Benjelloun von der Banque Populaire du Rif bietet dir einen Sonderkredit über 15.000 DH an – zu 0,4 % Zinsen pro Tag statt 0,6 %.',
    choices: [
      { label: 'Annehmen', hint: '+15.000 DH Schulden',
        run: (s) => { s.flags.kreditangebot = 1; s.loan += 15000; s.cash += 15000; addMod(s, 'zinsrabatt', 1, 24 * 30, 'Sonderkredit'); return 'Das Geld ist auf dem Konto. Nutze es klug.'; } },
      { label: 'Ablehnen', hint: 'Keine Schulden', run: (s) => { s.flags.kreditangebot = 1; return 'Youssra nickt. „Das Angebot gilt nicht ewig.“'; } },
    ],
  },
  {
    id: 'cousin', who: 'moussa', title: 'Arbeit für den Neffen',
    weight: (s) => (s.workers.length >= 3 ? 0.3 : 0),
    setup: () => ({}),
    text: () => 'Hadj Moussa bittet dich, seinen Neffen einzustellen. Der Junge sei fleißig – sagt er.',
    choices: [
      { label: 'Einstellen', hint: 'Ruf im Dorf steigt',
        run: (s) => { s.workers.push({ id: s.nextWorkerId++, name: 'Ilyas M.', role: 'Feldarbeit', mood: -4, since: s.day, skill: 0.8 }); s.reputation = clamp(s.reputation + 5); s.attention = clamp(s.attention - 4); return 'Ilyas fängt morgen an. Das Dorf rechnet dir das hoch an.'; } },
      { label: 'Ablehnen', hint: 'Hadj Moussa ist enttäuscht', run: (s) => { s.reputation = clamp(s.reputation - 3); return '„Ich verstehe“, sagt er. Er versteht nicht.'; } },
    ],
  },
  {
    id: 'razzia', who: 'rachidi', title: 'Großeinsatz am Hügel',
    weight: (s) => (s.attention >= 92 ? 50 : 0),
    setup: (s) => ({ fine: 12000 + s.fields.length * 2500 }),
    text: () => 'Hubschrauber über dem Hügel, Mannschaftswagen am Tor. Das ist keine Routinekontrolle mehr.',
    choices: [
      { label: 'Teuren Anwalt aus Tanger holen', hint: '9.000 DH + Folgen',
        run: (s, v) => { pay(s, 9000); const f = v.fine * 0.4 * (1 - legalShield(s)); pay(s, f); s.inventory *= 0.4; s.fields.forEach((f2) => (f2.stage *= 0.5)); s.attention = 45; s.reputation = clamp(s.reputation - 8);
          return `Der Anwalt rettet, was zu retten ist: ${dh(f)} Strafe, ein Großteil des Lagers ist weg. Aber der Betrieb läuft weiter.`; } },
      { label: 'Alles über sich ergehen lassen', hint: 'Harte Folgen',
        run: (s, v) => { const f = v.fine * (1 - legalShield(s)); pay(s, f); s.inventory = 0; s.fields.forEach((f2) => (f2.stage = 0)); s.attention = 40; s.reputation = clamp(s.reputation - 15); s.satisfaction = clamp(s.satisfaction - 15);
          return `Lager leer, Felder vernichtet, ${dh(f)} Strafe. Du fängst fast von vorn an.`; } },
    ],
  },
];

export const getEvent = (id) => EVENTS.find((e) => e.id === id);

/** Stündlich: Ist ein Ereignis fällig? Setzt s.event und gibt es zurück. */
export function maybeEvent(s) {
  if (s.event || s.bankrupt) return null;
  const forced = s.attention >= 92;
  if (!forced) { if (--s.eventCd > 0) return null; if (rand(s) > 0.12) return null; }
  const cands = EVENTS.map((e) => ({ e, w: Math.max(0, e.weight(s)) })).filter((c) => c.w > 0 && (forced || c.e.id !== s.lastEvent));
  const total = cands.reduce((a, c) => a + c.w, 0);
  if (!total) return null;
  let r = rand(s) * total, pick = cands[0].e;
  for (const c of cands) { r -= c.w; if (r <= 0) { pick = c.e; break; } }
  s.event = { id: pick.id, v: pick.setup(s) };
  s.eventCd = 36 + Math.floor(rand(s) * 36);
  s.lastEvent = pick.id; s.stats.events++;
  return s.event;
}

/** Entscheidung treffen. Gibt den Ergebnistext zurück. */
export function resolveEvent(s, choiceIdx) {
  const ev = s.event && getEvent(s.event.id);
  if (!ev) return null;
  const c = ev.choices[choiceIdx];
  const before = { cash: s.cash, rep: s.reputation, attn: s.attention, sat: s.satisfaction };
  const text = c.run(s, s.event.v);
  s.event = null;
  s.inventory = Math.max(0, s.inventory);
  note(s, `${ev.title}: ${text}`, 'event');
  return { text, delta: { cash: s.cash - before.cash, rep: s.reputation - before.rep, attn: s.attention - before.attn, sat: s.satisfaction - before.sat } };
}
