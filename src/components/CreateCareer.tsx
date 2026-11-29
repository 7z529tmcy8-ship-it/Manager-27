import ClubCrest, { hasCrest } from './ClubCrest';
import { Glyph } from './Icon';
import { useEffect, useMemo, useRef, useState } from 'react';
import { play } from '../sound';
import { motionReduced } from '../settings';
import { CLUBS, LEAGUES, getClub, youthClubOf } from '../data/leagues';
import { NATIONS, POSITIONS, REAL_PLAYERS, type RealPlayerTemplate } from '../data/players';
import { CHELSEA_2014, CULT_LEGENDS, FAILED_TALENTS, HANNOVER_2018, HANNOVER_U23_2024, ICON_LEGENDS, LEGENDS, type LegendTemplate, SPECIAL_STARTS, SPECIAL_INTRO } from '../data/legends';
import { createCareer } from '../game/career';
import { SCENARIOS, SCENARIO_REWARD, createScenarioCareer, type ScenarioId } from '../game/scenario';
import Icon, { type IconName } from './Icon';
import { MAX_TRAITS, TRAITS, getTrait, type TraitId } from '../game/traits';
import { pick } from '../game/random';
import {
  ATTR_WEIGHTS, BEARDS, DEFAULT_AVATAR, HAIR_COLORS, HAIR_STYLES, HEIGHT_RANGE, IDEAL_HEIGHT, MAX_PER_ATTR, ORIGINS, POINT_POOL, SKIN_TONES,
  WEIGHT_RANGE, ORIGIN_ODDS, applyOrigin, evaluateBuild, getOrigin, randomAvatar, randomBody, randomPoints, rollBuild, scoutLabel,
  spinOrigin, storeSpin, storedSpin,
  type Avatar, type OriginId,
} from '../game/creator';
import { FIRST, LAST } from '../game/rival';
import { cardTier } from '../game/player';
import UtCard from './UtCard';
import { attributeLabels } from '../game/player';
import type { Career, Position } from '../game/types';

interface Props {
  onCancel: () => void;
  onCreate: (career: Career) => void;
}


type Tab = 'own' | 'real' | 'special' | 'scenario' | 'icons' | 'legends' | 'cult' | 'failed' | 'h96' | 'chelsea' | 'h96u23';
/** Reiter: [ID, langer Name, kurzer Name fürs Handy]. */
const TABS: [Tab, string, string][] = [
  ['own', 'Eigener Spieler', 'Eigener'],
  ['real', 'Echter Spieler', 'Echter'],
  ['special', 'Specials', 'Specials'],
  ['scenario', 'Szenario', 'Szenario'],
  ['icons', 'Ikonen', 'Ikonen'],
  ['legends', 'Legenden', 'Legenden'],
  ['cult', 'Kult-Helden', 'Kult'],
  ['failed', 'Zweite Chance', '2. Chance'],
  ['h96', '96 von 2018', '96 (2018)'],
  ['h96u23', '96 II Aufstieg 2024', '96 II (24)'],
  ['chelsea', 'Chelsea 2014/15', 'Chelsea 14'],
];

export default function CreateCareer({ onCancel, onCreate }: Props) {
  const [tab, setTab] = useState<Tab>('own');

  return (
    <main className="create">
      <div className="topbar">
        <button className="nav-back" onClick={onCancel}>‹ Zurück</button>
        <h1>Neue Karriere</h1>
      </div>
      <div className="tabs">
        {TABS.map(([id, long, short]) => (
          <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
            <span className="t-long">{long}</span><span className="t-short">{short}</span>
          </button>
        ))}
      </div>
      {tab === 'own' && <OwnPlayer onCreate={onCreate} />}
      {tab === 'real' && <RealPlayer onCreate={onCreate} />}
      {tab === 'special' && <LegendPicker onCreate={onCreate} list={SPECIAL_STARTS} intro={SPECIAL_INTRO} />}
      {tab === 'scenario' && <ScenarioPicker onCreate={onCreate} />}
      {tab === 'icons' && <LegendPicker onCreate={onCreate} list={ICON_LEGENDS} intro={ICON_INTRO} />}
      {tab === 'legends' && <LegendPicker onCreate={onCreate} list={LEGENDS} intro={LEGEND_INTRO} />}
      {tab === 'cult' && <LegendPicker onCreate={onCreate} list={CULT_LEGENDS} intro={CULT_INTRO} />}
      {tab === 'failed' && <LegendPicker onCreate={onCreate} list={FAILED_TALENTS} intro={FAILED_INTRO} secondChance />}
      {tab === 'h96' && <LegendPicker onCreate={onCreate} list={HANNOVER_2018} intro={H96_INTRO} />}
      {tab === 'h96u23' && <LegendPicker onCreate={onCreate} list={HANNOVER_U23_2024} intro={H96_U23_INTRO} />}
      {tab === 'chelsea' && <LegendPicker onCreate={onCreate} list={CHELSEA_2014} intro={CHELSEA_INTRO} />}
    </main>
  );
}

const SCENARIO_ICON: Record<ScenarioId, IconName> = { comeback: 'heart', loan: 'swap', relegation: 'shield', lastchance: 'clock', superstar: 'star', hype: 'rocket' };

/** Startszenarien: erst die Lage wählen, dann einen passenden echten Spieler. */
function ScenarioPicker({ onCreate }: { onCreate: (c: Career) => void }) {
  const [id, setId] = useState<ScenarioId | null>(null);
  const [q, setQ] = useState('');
  const sc = SCENARIOS.find((x) => x.id === id);
  if (!sc) {
    return (
      <section className="panel">
        <ul className="sc-list">
          {SCENARIOS.map((x) => (
            <li key={x.id}>
              <button className="sc-card" onClick={() => { setId(x.id); play('tap'); }}>
                <span className="sc-icon" aria-hidden="true"><Icon name={SCENARIO_ICON[x.id]} size={22} /></span>
                <span className="sc-text">
                  <strong>{x.name}</strong>
                  <small>{x.start}</small>
                  <em><Icon name="target" size={14} />{x.goal}</em>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="hint">Ziel in der ersten Saison geschafft: {SCENARIO_REWARD.coins.toLocaleString('de-DE')} Coins und ein Mega-Drop.</p>
      </section>
    );
  }
  const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const list = REAL_PLAYERS.filter((p) => sc.eligible(p) && (!q || norm(p.name).includes(norm(q)) || norm(getClub(p.clubId).name).includes(norm(q))))
    .sort((a, b) => b.ovr - a.ovr);
  return (
    <section className="panel">
      <button className="sc-head" onClick={() => setId(null)}>
        <span className="sc-icon" aria-hidden="true"><Icon name={SCENARIO_ICON[sc.id]} size={22} /></span>
        <span className="sc-text"><strong>{sc.name}</strong><em><Icon name="target" size={14} />{sc.goal}</em></span>
        <small>Ändern</small>
      </button>
      <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name oder Verein…" aria-label="Spieler suchen" />
      <ul className="real-list">
        {list.map((p) => (
          <li key={p.name}>
            <button onClick={() => onCreate(createScenarioCareer({ ...p }, sc.id))}>
              <span className="save-ovr">{p.ovr}</span>
              <span className="grow">
                <strong>{p.name}</strong>
                <small>{p.position} · {p.age} Jahre · {getClub(p.clubId).name}</small>
              </span>
              <span className="pill">Starten →</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function OwnPlayer({ onCreate }: { onCreate: (c: Career) => void }) {
  const [name, setName] = useState('');
  const [nation, setNation] = useState('Deutschland');
  const [position, setPosition] = useState<Position>('ST');
  const [age, setAge] = useState(17);
  const [height, setHeight] = useState(182);
  const [weight, setWeight] = useState(76);
  const [points, setPoints] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const [traits, setTraits] = useState<TraitId[]>([]);
  // Herkunft wird per Glücksrad ausgelost – einmal, nicht wählbar.
  const [origin, setOrigin] = useState<OriginId | null>(storedSpin);
  const [leagueId, setLeagueId] = useState('bl1');
  const [clubId, setClubId] = useState('');
  const [avatar, setAvatar] = useState<Avatar>(DEFAULT_AVATAR);

  // Live-Vorschau: so sieht die Karte zum Start ungefähr aus.
  const built = evaluateBuild({ position, age, height, weight, points });
  const preview = origin ? applyOrigin(built, origin, position === 'TW') : built;
  const tier = cardTier(preview.ovr);
  const previewCard = {
    id: 'preview', name: name.trim() || 'Dein Spieler', position, nation, ovr: preview.ovr, avatar,
    club: clubId ? getClub(clubId).name : 'Startverein offen', variant: tier === 'bronze' ? ('silver' as const) : tier,
  };

  const randomize = () => {
    const pos = pick(POSITIONS).id;
    const body = randomBody(pos);
    setHeight(body.height);
    setWeight(body.weight);
    setClubId('');
    setName(`${pick(FIRST)} ${pick(LAST)}`);
    setNation(pick(NATIONS).name);
    setPosition(pos);
    setAge(pick([16, 17, 17, 18, 18, 19, 20]));
    setPoints(randomPoints(pos));
    setTraits(TRAITS.filter(() => Math.random() < 0.15).slice(0, 2).map((t) => t.id));
    setAvatar(randomAvatar());
  };

  const clubs = useMemo(
    () => CLUBS.filter((c) => c.leagueId === leagueId).sort((a, b) => a.name.localeCompare(b.name, 'de')),
    [leagueId],
  );

  const start = () => {
    if (!origin) return;
    storeSpin(null);
    const rolled = rollBuild({ position, age, height, weight, points });
    const o = getOrigin(origin);
    // Mit 14 oder 15 ist man noch deutlich schwächer – dafür bleibt mehr Zeit im NLZ.
    const ovr = rolled.ovr + o.ovr - Math.max(0, 16 - age) * 3;
    const potential = Math.max(ovr + 4, Math.min(94, rolled.potential + o.potential));
    const profile = applyOrigin({ ovr, potential, offsets: rolled.profile }, origin, position === 'TW').offsets;
    // Zufälliger Verein: einer, bei dem der Spieler realistische Chancen auf Einsätze hat.
    // Ganz junge Spieler: ein Verein mit Nachwuchsleistungszentrum.
    const nlzClubs = age <= 16 ? CLUBS.filter((c) => youthClubOf(c.id, 'U15') && c.strength >= ovr + 8 && c.strength <= ovr + 24) : [];
    const club = clubId ? getClub(clubId) : pick(nlzClubs.length ? nlzClubs : CLUBS.filter((c) => c.strength >= ovr + 2 && c.strength <= ovr + 9));
    onCreate(
      createCareer({ name: name.trim() || 'Namenloser Held', nation, position, age, ovr, potential, clubId: club.id, traits, profile, height, weight, origin, avatar }),
    );
  };

  return (
    <section className="panel form">
      <div className="create-preview">
        <UtCard card={previewCard} size="md" />
        <div className="create-preview-info">
          <strong>{previewCard.name}</strong>
          <small>Start ca. {preview.ovr} · Potenzial ~{preview.potential} ({scoutLabel(preview.potential)})</small>
          <small>{origin ? getOrigin(origin).name : 'Herkunft noch nicht ausgelost'}</small>
          <button type="button" className="btn secondary small" onClick={randomize}>Zufallsspieler</button>
        </div>
      </div>
      <label>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Max Mustermann" maxLength={40} />
      </label>
      <div className="row">
        <label>
          Nation
          <select value={nation} onChange={(e) => setNation(e.target.value)}>
            {NATIONS.map((n) => <option key={n.name}>{n.name}</option>)}
          </select>
        </label>
        <label>
          Position
          <select value={position} onChange={(e) => setPosition(e.target.value as Position)}>
            {POSITIONS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </label>
        <label>
          Alter
          <select value={age} onChange={(e) => setAge(Number(e.target.value))}>
            {[14, 15, 16, 17, 18, 19, 20].map((a) => <option key={a} value={a}>{a} Jahre{a <= 15 ? ' (NLZ)' : ''}</option>)}
          </select>
        </label>
      </div>

      <fieldset>
        <legend>Herkunft</legend>
        <OriginWheel result={origin} onResult={(id) => { setOrigin(id); storeSpin(id); }} />
      </fieldset>

      <AvatarEditor avatar={avatar} onChange={setAvatar} />

      <fieldset>
        <legend>Charakter (optional, bis zu {MAX_TRAITS})</legend>
        <TraitChips selected={traits} onToggle={(id) =>
          setTraits((t) => (t.includes(id) ? t.filter((x) => x !== id) : t.length < MAX_TRAITS ? [...t, id] : t))} />
      </fieldset>

      <Builder position={position} age={age} height={height} weight={weight} points={points} origin={origin}
        onHeight={setHeight} onWeight={setWeight} onPoints={setPoints} />

      <div className="row">
        <label>
          Liga
          <select value={leagueId} onChange={(e) => { setLeagueId(e.target.value); setClubId(''); }}>
            {LEAGUES.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        <label>
          Startverein
          <select value={clubId} onChange={(e) => setClubId(e.target.value)}>
            <option value="">Zufällig (passender Verein)</option>
            {clubs.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.strength})</option>)}
          </select>
          {hasCrest(clubId) && <span className="cc-crest-pick"><ClubCrest id={clubId} size={44} />{getClub(clubId).name}</span>}
        </label>
      </div>

      <button className="btn primary big" onClick={start} disabled={!origin}>{origin ? 'Karriere starten' : 'Erst das Glücksrad drehen'}</button>
    </section>
  );
}

const WHEEL_COLORS: Record<OriginId, string> = { academy: '#2f7cf6', street: '#e5484d', late: '#30a46c', family: '#f5b301' };

/** Glücksrad für die Herkunft: Segmentgröße = Wahrscheinlichkeit. Ergebnis steht vor dem Drehen fest. */
function OriginWheel({ result, onResult }: { result: OriginId | null; onResult: (id: OriginId) => void }) {
  const [spinning, setSpinning] = useState<OriginId | null>(null);
  const done = useRef(onResult);
  done.current = onResult;
  // Segmente: Startwinkel je Herkunft (im Uhrzeigersinn ab oben).
  let acc = 0;
  const segments = ORIGINS.map((o) => {
    const from = acc;
    acc += (ORIGIN_ODDS[o.id] / 100) * 360;
    return { o, from, to: acc };
  });
  const middle = (id: OriginId) => {
    const s = segments.find((x) => x.o.id === id)!;
    return (s.from + s.to) / 2;
  };
  const [angle, setAngle] = useState(() => (result ? 360 * 6 - middle(result) : 0));
  const arc = (from: number, to: number) => {
    const r = 48;
    const p = (deg: number) => [50 + r * Math.sin((deg * Math.PI) / 180), 50 - r * Math.cos((deg * Math.PI) / 180)];
    const [x1, y1] = p(from);
    const [x2, y2] = p(to);
    return `M50 50 L${x1} ${y1} A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}Z`;
  };

  useEffect(() => {
    if (!spinning) return;
    const t = setTimeout(() => {
      done.current(spinning);
      setSpinning(null);
      play('reveal');
    }, motionReduced() ? 50 : 3200);
    return () => clearTimeout(t);
  }, [spinning]);

  const spin = () => {
    if (result || spinning) return;
    const id = spinOrigin();
    const seg = segments.find((s) => s.o.id === id)!;
    // Zeiger steht oben: das Rad so drehen, dass ein zufälliger Punkt im Segment oben landet.
    const target = seg.from + (seg.to - seg.from) * (0.15 + Math.random() * 0.7);
    setAngle(360 * 6 - target);
    setSpinning(id);
    play('packShake');
  };

  const shown = result ? getOrigin(result) : null;
  return (
    <div className="wheel-wrap">
      <div className="wheel-box">
        <span className="wheel-pointer" aria-hidden="true">▼</span>
        <svg viewBox="0 0 100 100" className="wheel" style={{ transform: `rotate(${angle}deg)` }} aria-hidden="true">
          {segments.map(({ o, from, to }) => (
            <g key={o.id}>
              <path d={arc(from, to)} fill={WHEEL_COLORS[o.id]} stroke="#0b1020" strokeWidth=".8" />
              <text
                x={50 + 30 * Math.sin((((from + to) / 2) * Math.PI) / 180)}
                y={50 - 30 * Math.cos((((from + to) / 2) * Math.PI) / 180) + 3}
                textAnchor="middle" fontSize="9"
              >
                <Glyph e={o.icon} />
              </text>
            </g>
          ))}
          <circle cx="50" cy="50" r="7" fill="#0b1020" />
        </svg>
      </div>
      <div className="wheel-info">
        {shown ? (
          <div className="origin active">
            <strong><Glyph e={shown.icon} /> {shown.name}</strong>
            <small>{shown.text}</small>
            <small className="muted">Ausgelost – das bleibt so.</small>
          </div>
        ) : (
          <>
            <button type="button" className="btn primary" onClick={spin} disabled={!!spinning}>{spinning ? 'Dreht …' : 'Glücksrad drehen'}</button>
            <ul className="wheel-legend">
              {ORIGINS.map((o) => (
                <li key={o.id}><i style={{ background: WHEEL_COLORS[o.id] }} /> <Glyph e={o.icon} /> {o.name} <small>{ORIGIN_ODDS[o.id]} %</small></li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

/** Altersfilter: einzelne Jahrgänge für die Jungen, danach Spannen. */
const AGE_RANGES: { label: string; range: [number, number] }[] = [
  { label: 'Alle', range: [0, 99] },
  { label: 'Bis 15', range: [0, 15] },
  { label: '16', range: [16, 16] },
  { label: '17', range: [17, 17] },
  { label: '18', range: [18, 18] },
  { label: '19', range: [19, 19] },
  { label: '20', range: [20, 20] },
  { label: '21', range: [21, 21] },
  { label: '22–23', range: [22, 23] },
  { label: '24–26', range: [24, 26] },
  { label: '27–29', range: [27, 29] },
  { label: '30–32', range: [30, 32] },
  { label: '33+', range: [33, 99] },
];
type RealSort = 'ovr' | 'pot' | 'young';
const SORTS: { id: RealSort; label: string }[] = [
  { id: 'ovr', label: 'Wertung' },
  { id: 'pot', label: 'Potenzial' },
  { id: 'young', label: 'Jüngste' },
];

function RealPlayer({ onCreate }: { onCreate: (c: Career) => void }) {
  const [query, setQuery] = useState('');
  const [leagueId, setLeagueId] = useState('');
  const [ages, setAges] = useState<number[]>([]);
  const [position, setPosition] = useState('');
  const [sort, setSort] = useState<RealSort>('ovr');
  const q = query.trim().toLowerCase();
  // Ohne Altersfilter zählen: so sieht man an jedem Knopf, wie viele Spieler es in dem Alter gibt
  const base = REAL_PLAYERS.filter(
    (p) =>
      (!q || p.name.toLowerCase().includes(q) || p.nation.toLowerCase().includes(q) || getClub(p.clubId).name.toLowerCase().includes(q)) &&
      (!leagueId || getClub(p.clubId).leagueId === leagueId) &&
      (!position || p.position === position),
  );
  const inRange = (age: number, i: number) => age >= AGE_RANGES[i].range[0] && age <= AGE_RANGES[i].range[1];
  const list = base
    .filter((p) => !ages.length || ages.some((i) => inRange(p.age, i)))
    .sort((a, b) => (sort === 'pot' ? b.potential - a.potential || b.ovr - a.ovr : sort === 'young' ? a.age - b.age || b.potential - a.potential : b.ovr - a.ovr || a.age - b.age));
  // Mehrere Altersknöpfe gleichzeitig möglich (z. B. 16 + 17 + 18); „Alle“ setzt zurück
  const toggleAge = (i: number) => setAges((cur) => (i === 0 ? [] : cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]));

  const start = (p: RealPlayerTemplate) => onCreate(createCareer({ ...p }));

  return (
    <section className="panel">
      <div className="row real-filter">
        <input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, Verein oder Nation…" />
        <select value={leagueId} onChange={(e) => setLeagueId(e.target.value)} aria-label="Liga">
          <option value="">Alle Ligen</option>
          {LEAGUES.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <select value={position} onChange={(e) => setPosition(e.target.value)} aria-label="Position">
          <option value="">Positionen</option>
          {POSITIONS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as RealSort)} aria-label="Sortieren">
          {SORTS.map((x) => <option key={x.id} value={x.id}>Sortiert nach {x.label}</option>)}
        </select>
      </div>
      <div className="real-ages" role="group" aria-label="Alter (Jahre)">
        <small>Alter</small>
        {AGE_RANGES.map((r, i) => {
          const n = i === 0 ? base.length : base.filter((p) => inRange(p.age, i)).length;
          const on = i === 0 ? !ages.length : ages.includes(i);
          return (
            <button key={r.label} type="button" className={`chip ${on ? 'active' : ''}`} aria-pressed={on} disabled={!n && !on} onClick={() => toggleAge(i)}>
              {r.label}<em>{n}</em>
            </button>
          );
        })}
      </div>
      <p className="hint">
        {list.length} Spieler · Alter zum Saisonstart 2025/26 · Werte sind eigene Schätzungen – keine offiziellen EA-Ratings.
      </p>
      <ul className="real-list">
        {list.map((p) => (
          <li key={p.name}>
            <button onClick={() => start(p)}>
              <span className="save-ovr">{p.ovr}</span>
              <span className="grow">
                <strong>{p.name}</strong>
                <small>{p.position} · {p.age} Jahre · Pot. {p.potential} · {getClub(p.clubId).name} · {p.nation}</small>
              </span>
              <span className="pill">Starten →</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TraitChips({ selected, onToggle }: { selected: TraitId[]; onToggle: (id: TraitId) => void }) {
  return (
    <>
      <div className="chips">
        {TRAITS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`chip ${selected.includes(t.id) ? 'active' : ''}`}
            aria-pressed={selected.includes(t.id)}
            onClick={() => onToggle(t.id)}
            title={t.description}
          >
            <Glyph e={t.icon} /> {t.name}
          </button>
        ))}
      </div>
      <p className="hint">
        {selected.length
          ? selected.map((id) => `${getTrait(id).name}: ${getTrait(id).description}`).join(' · ')
          : 'Ohne Charakter spielt dein Spieler ganz normal. Mit Charakter wird die Karriere wilder.'}
      </p>
    </>
  );
}

const ICON_INTRO =
  'Ikonen: Pelé, Maradona, Cruyff, Puskás und viele mehr starten als junge Talente im heutigen Fußball – schaffst du es, ihre Legende noch einmal zu schreiben? Startvereine teils vereinfacht, Wertungen eigene Schätzungen.';
const LEGEND_INTRO =
  '„Was wäre wenn?“ – Kultfiguren starten als junge Spieler im heutigen Fußball, mit ihrem ganz eigenen Charakter. Werte und Startvereine sind frei erfunden, die Ereignisse augenzwinkernd.';
const CULT_INTRO =
  'Kult-Helden: Publikumslieblinge und „Forgotten Names“ wie Ailton, Okocha, Quaresma, Podolski, Hulk, Paulinho oder Memphis Depay starten jung bei einem Verein ihrer Anfänge bzw. großen Zeit – im heutigen Fußball. Startvereine teils vereinfacht, Wertungen eigene Schätzungen.';
const H96_INTRO =
  'Zeitreise: der Bundesliga-Kader von Hannover 96 aus der Saison 2018/19. Jeder Spieler startet mit seinem damaligen Alter bei Hannover 96 – im heutigen Fußball. Wertungen sind eigene Schätzungen.';
const H96_U23_INTRO =
  'Zeitreise: die U23 von Hannover 96, Meister der Regionalliga Nord 2023/24 und Aufsteiger in die 3. Liga. Jeder Spieler startet mit seinem damaligen Alter bei Hannover 96 II – im heutigen Fußball. Wertungen sind eigene Schätzungen.';
const CHELSEA_INTRO =
  'Zeitreise: Chelsea, Meister 2014/15 unter José Mourinho – mit Hazard, Diego Costa, Fàbregas und Terry. Jeder Spieler startet mit seinem damaligen Alter bei Chelsea – im heutigen Fußball. Wertungen sind eigene Schätzungen.';
const FAILED_INTRO =
  'Als Wunderkinder gefeiert, am Ende nie ganz oben angekommen. Hier startest du noch einmal mit ihrem Talent – schaffst du, was ihnen verwehrt blieb? Ziel: Gesamtwertung 85. Werte sind eigene Schätzungen.';

/** Kultfiguren bzw. gescheiterte Talente als „Was wäre wenn“-Karriere im heutigen Fußball. */
function LegendPicker({ onCreate, list, intro, secondChance }: { onCreate: (c: Career) => void; list: LegendTemplate[]; intro: string; secondChance?: boolean }) {
  const start = (l: LegendTemplate) => onCreate(createCareer({ ...l, secondChance }));
  const [q, setQ] = useState('');
  const [pos, setPos] = useState<string>('');
  const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const shown = list.filter((l) => (!q || norm(l.name).includes(norm(q)) || norm(l.nation).includes(norm(q))) && (!pos || l.position === pos));
  return (
    <section className="panel">
      <p className="hint">{intro}</p>
      {list.length > 20 && (
        <div className="legend-filter">
          <input type="search" placeholder="Name oder Nation suchen …" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Spieler suchen" />
          <select value={pos} onChange={(e) => setPos(e.target.value)} aria-label="Position">
            <option value="">Alle Positionen</option>
            {['TW', 'IV', 'AV', 'ZDM', 'ZM', 'ZOM', 'FL', 'ST'].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <small>{shown.length} von {list.length}</small>
        </div>
      )}
      <ul className="legend-list">
        {shown.map((l) => (
          <li key={l.name}>
            <button onClick={() => start(l)}>
              <span className="save-ovr legend-ovr">{l.ovr}</span>
              <span className="grow">
                <strong>{l.name}</strong>
                <small>{l.position} · {l.age} Jahre · {getClub(l.clubId).name} · Potenzial ~{l.potential}</small>
                <span className="legend-bio">{l.bio}</span>
                <span className="trait-row">
                  {l.traits.map((t) => (
                    <span key={t} className="pill trait" title={getTrait(t).description}><Glyph e={getTrait(t).icon} /> {getTrait(t).name}</span>
                  ))}
                </span>
              </span>
              <span className="pill">Starten →</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const ATTR_NAMES: Record<string, string> = {
  TEM: 'Tempo', SCH: 'Schuss', PAS: 'Passen', DRI: 'Dribbling', DEF: 'Defensive', PHY: 'Physis',
  HEC: 'Hechten', HAN: 'Fangen', ABS: 'Abschlag', REF: 'Reflexe', STE: 'Stellungsspiel',
};

/** Spieler-Baukasten: Körperbau und Attributpunkte bestimmen Startwertung und Potenzial. */
function Builder(props: {
  position: Position; age: number; height: number; weight: number; points: number[]; origin: OriginId | null;
  onHeight: (v: number) => void; onWeight: (v: number) => void; onPoints: (v: number[]) => void;
}) {
  const { position, age, height, weight, points } = props;
  const base = evaluateBuild({ position, age, height, weight, points });
  const r = { ...base, ...(props.origin ? applyOrigin(base, props.origin, position === 'TW') : {}) };
  const left = POINT_POOL - points.reduce((a, b) => a + b, 0);
  const labels = attributeLabels(position);
  const weights = ATTR_WEIGHTS[position];
  const [lo, hi] = IDEAL_HEIGHT[position];
  const bmiText = r.bmi < 21 ? 'schmächtig' : r.bmi > 24.5 ? 'kräftig' : 'athletisch';
  const change = (i: number, d: number) => {
    const next = [...points];
    next[i] = Math.max(0, Math.min(MAX_PER_ATTR, next[i] + d));
    if (next.reduce((a, b) => a + b, 0) <= POINT_POOL) props.onPoints(next);
  };

  return (
    <fieldset className="builder">
      <legend>Körper & Attribute</legend>
      <p className="hint">Kein Potenzial zum Auswählen: Größe, Gewicht und die verteilten Punkte entscheiden, wie viel Talent in deinem Spieler steckt. Passt alles zur Position, steigt das Potenzial.</p>

      <label className="bld-slider">
        <span>Größe <b>{height} cm</b> <small>ideal für {position}: {lo}–{hi} cm</small></span>
        <input type="range" min={HEIGHT_RANGE[0]} max={HEIGHT_RANGE[1]} value={height} onChange={(e) => props.onHeight(Number(e.target.value))} />
      </label>
      <label className="bld-slider">
        <span>Gewicht <b>{weight} kg</b> <small>BMI {r.bmi.toFixed(1).replace('.', ',')} · {bmiText}</small></span>
        <input type="range" min={WEIGHT_RANGE[0]} max={WEIGHT_RANGE[1]} value={weight} onChange={(e) => props.onWeight(Number(e.target.value))} />
      </label>
      <div className="bld-points-head">
        <strong>Attributpunkte</strong>
        <span className={left > 0 ? 'left' : ''}>{left} von {POINT_POOL} übrig</span>
      </div>
      <ul className="bld-attrs">
        {labels.map((l, i) => {
          const value = Math.round(Math.max(20, Math.min(99, r.ovr + r.offsets[i])));
          return (
            <li key={l}>
              <span className="bld-name">{ATTR_NAMES[l] ?? l}{weights[i] >= 2 ? <i title="Wichtig für die Position"> ★</i> : null}</span>
              <span className="bld-bar"><i style={{ width: `${value}%` }} /></span>
              <b>{value}</b>
              <button type="button" className="bld-btn" aria-label={`${ATTR_NAMES[l] ?? l} senken`} disabled={points[i] === 0} onClick={() => change(i, -1)}>−</button>
              <span className="bld-pts">{points[i]}</span>
              <button type="button" className="bld-btn" aria-label={`${ATTR_NAMES[l] ?? l} erhöhen`} disabled={left === 0 || points[i] >= MAX_PER_ATTR} onClick={() => change(i, 1)}>+</button>
            </li>
          );
        })}
      </ul>
      <p className="hint">★ = wichtig für die Position. Größere Spieler sind stärker in Physis und Zweikampf, kleinere schneller und wendiger.</p>

      <div className="bld-scout">
        <div><small>Startwertung</small><strong>~{r.ovr}</strong></div>
        <div><small>Scout-Einschätzung</small><strong>{scoutLabel(r.potential + 1)}</strong><small>Potenzial ca. {r.potential - 3}–{r.potential + 4} · der Rest ist Glück</small></div>
        <div className="bld-fit">
          <span>Körper passt <b>{Math.round(r.bodyFit * 100)} %</b></span>
          <span>Attribute passen <b>{Math.round(r.attrFit * 100)} %</b></span>
        </div>
      </div>
    </fieldset>
  );
}

/** Avatar-Baukasten: Hautton, Frisur, Haarfarbe, Bart, Stirnband. */
function AvatarEditor({ avatar, onChange }: { avatar: Avatar; onChange: (a: Avatar) => void }) {
  const set = (patch: Partial<Avatar>) => onChange({ ...avatar, ...patch });
  return (
    <fieldset className="avatar-editor">
      <legend>Aussehen</legend>
      <div className="swatches" role="radiogroup" aria-label="Hautton">
        {SKIN_TONES.map((c, i) => (
          <button key={c} type="button" role="radio" aria-checked={avatar.skin === i} aria-label={`Hautton ${i + 1}`} className={`swatch ${avatar.skin === i ? 'on' : ''}`} style={{ background: c }} onClick={() => set({ skin: i })} />
        ))}
      </div>
      <div className="chips">
        {HAIR_STYLES.map(([id, label]) => (
          <button key={id} type="button" className={`chip ${avatar.hair === id ? 'active' : ''}`} onClick={() => set({ hair: id })}>{label}</button>
        ))}
      </div>
      <div className="swatches" role="radiogroup" aria-label="Haarfarbe">
        {HAIR_COLORS.map((c, i) => (
          <button key={c} type="button" role="radio" aria-checked={avatar.hairColor === i} aria-label={`Haarfarbe ${i + 1}`} className={`swatch ${avatar.hairColor === i ? 'on' : ''}`} style={{ background: c }} onClick={() => set({ hairColor: i })} />
        ))}
      </div>
      <div className="chips">
        {BEARDS.map(([id, label]) => (
          <button key={id} type="button" className={`chip ${avatar.beard === id ? 'active' : ''}`} onClick={() => set({ beard: id })}>{label}</button>
        ))}
        <button type="button" className={`chip ${avatar.headband ? 'active' : ''}`} aria-pressed={avatar.headband} onClick={() => set({ headband: !avatar.headband })}>Stirnband</button>
      </div>
    </fieldset>
  );
}
