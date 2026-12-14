// Ziele: die ersten drei führen durchs Spiel (Tutorial), danach eine Kette mit Belohnungen.
import { gain, note, netWorth } from './economy.js';

export const GOALS = [
  { id: 'feld', title: 'Tippe auf eines deiner Felder', why: 'Dort siehst du, wie weit die Pflanzen sind und welche Sorte wächst.', check: (s) => s.flags.tFeld, hint: 'feld', reward: 0 },
  { id: 'regler', title: 'Öffne „Plantage“ und verschiebe einen Regler', why: 'Mit Reglern steuerst du den Betrieb. Die Schätzung ändert sich sofort.', check: (s) => s.flags.tRegler, hint: 'plantage', reward: 0 },
  { id: 'verkauf', title: 'Lass die Zeit laufen bis zum Verkauf um 18 Uhr', why: 'Jeden Abend kaufen Händler aus deinem Lager. Mit ⏩ geht es schneller.', check: (s) => s.stats.soldKg > 0, hint: 'speed', reward: 0 },
  { id: 'parzelle3', title: 'Lege eine dritte Parzelle an', why: 'Mehr Felder = mehr Ernte. Du brauchst dafür auch mehr Leute.', check: (s) => s.fields.length >= 3, hint: 'ausbau', reward: 1500 },
  { id: 'sorte', title: 'Kaufe Saatgut einer neuen Sorte', why: 'Bessere Sorten bringen mehr pro Kilo, verlangen aber Qualität.', check: (s) => s.strains.length >= 4, hint: 'sorten', reward: 1500 },
  { id: 'lager', title: 'Baue die Lagerhalle aus', why: 'Ein volles Lager lässt Ernte verderben.', check: (s) => s.upgrades.lager >= 1, hint: 'ausbau', reward: 1000 },
  { id: 'leute', title: 'Beschäftige 6 Leute', why: 'Jedes Feld braucht etwa zwei Arbeitskräfte.', check: (s) => s.workers.length >= 6, hint: 'personal', reward: 800 },
  { id: 'immo', title: 'Kaufe deine erste Tarnfirma', why: 'Über Tarnfirmen fließt sauberes Geld, und die Aufmerksamkeit sinkt schneller.', check: (s) => Object.keys(s.properties).length >= 1, hint: 'immobilien', reward: 2000 },
  { id: 'felder5', title: 'Bewirtschafte 5 Felder', why: 'Dein Hof wächst – denk an Lager und Personal.', check: (s) => s.fields.length >= 5, hint: 'ausbau', reward: 3000 },
  { id: 'technik', title: 'Baue Bewässerung und Trockenhaus aus', why: 'Schnelleres Wachstum und bessere Qualität.', check: (s) => s.upgrades.bewaesserung >= 1 && s.upgrades.trockner >= 1, hint: 'ausbau', reward: 4000 },
  { id: 'ruf50', title: 'Erreiche einen Ruf von 50', why: 'Ruf öffnet Sorten und Immobilien. Qualität und zufriedene Leute helfen.', check: (s) => s.reputation >= 50, hint: 'welt', reward: 3000 },
  { id: 'reich', title: 'Erreiche 150.000 DH Vermögen', why: 'Vermögen = Geld + Hof + Immobilien − Schulden.', check: (s) => netWorth(s) >= 150000, hint: 'finanzen', reward: 5000 },
  { id: 'felder8', title: 'Bepflanze alle 8 Parzellen', why: 'Das ganze Gelände unter Kultur.', check: (s) => s.fields.length >= 8, hint: 'ausbau', reward: 8000 },
  { id: 'villa', title: 'Baue dein Anwesen zum Landhaus aus', why: 'Luxus bringt jeden Tag Ruf – unter Immobilien → Dein Anwesen.', check: (s) => (s.upgrades.anwesen ?? 0) >= 1, hint: 'immobilien', reward: 2500 },
  { id: 'hotel', title: 'Kaufe das Gästehaus am Strand', why: 'Das erste Hotel deines Imperiums.', check: (s) => !!s.properties.gaestehaus, hint: 'immobilien', reward: 15000 },
  { id: 'palast', title: 'Baue das Luxus-Anwesen mit Hubschrauber', why: 'Die höchste Stufe deines Landsitzes.', check: (s) => (s.upgrades.anwesen ?? 0) >= 3, hint: 'immobilien', reward: 25000 },
  { id: 'million', title: 'Werde Millionär', why: 'Eine Million DH Vermögen.', check: (s) => netWorth(s) >= 1000000, hint: 'finanzen', reward: 0 },
];

export const currentGoal = (s) => GOALS[s.goal] ?? null;

/** Prüft das aktuelle Ziel; gibt das erledigte Ziel zurück (oder null) */
export function checkGoals(s) {
  const g = currentGoal(s);
  if (!g || !g.check(s)) return null;
  if (g.reward) gain(s, g.reward, 'sonstiges');
  s.goal++;
  note(s, `Ziel erreicht: ${g.title}${g.reward ? ` (+${g.reward.toLocaleString('de-DE')} DH)` : ''}`, 'goal');
  return g;
}
