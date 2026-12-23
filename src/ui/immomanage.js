// Welt 12: Zentrale Immobilienverwaltung im Reiter „Häuser“.
// Liste aller eigenen Häuser (Suche, Filter, Sortierung, Mehrfachauswahl) → Etagen-Editor für ein Haus oder Rollen-Editor für mehrere.
// Alles in einer Ansicht ohne Unterfenster: Änderungen landen in einem Entwurf, Kosten/Bauzeit/Einnahmen stehen immer darunter.
import * as IM from '../sim/immo.js';
import * as PL from '../sim/immoplan.js';

export function createImmoManager(ctx) {
  const { api, icon, dh, short, pct, esc, toast, rerender } = ctx;
  const kurz = (n) => { const a = Math.abs(n); return a >= 1e9 ? `${(a / 1e9).toLocaleString('de-DE', { maximumFractionDigits: 2 })} Mrd` : a >= 1e6 ? `${(a / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Mio` : a >= 1e4 ? `${Math.round(a / 1e3)} Tsd` : Math.round(a).toLocaleString('de-DE'); };
  const sign = (n) => (n >= 0 ? '+' : '−') + kurz(n);
  const U = PL.UNIT_TYPES, st0 = { q: '', use: 'alle', view: 'alle', sort: 'profit', blk: 'alle', sel: [], edit: null, draft: null, dsel: [], area: null, bulk: false, roles: {}, tname: '' };
  const S = { ...st0 };
  const owned = (s) => Object.entries(IM.immoOf(s).b).map(([id, o]) => [IM.immoById(id), o]).filter(([B]) => B);
  const nameOf = (B, o) => o?.pname ?? `${B.street} ${B.nr}`;
  /** Nutzungs-Mix eines Hauses als kurze Liste */
  function mixOf(s, B, o) {
    const P = PL.planOf(s, B, o), cnt = {};
    for (const u of PL.allUnits(P)) cnt[u.t] = (cnt[u.t] ?? 0) + 1;
    const roof = P.levels.find((l) => l.k === 'dach'), cel = P.levels.find((l) => l.k === 'keller');
    return { cnt, roof: roof?.t, cel: cel?.t, planned: !!o.plan };
  }
  const mixText = (m) => Object.entries(m.cnt).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t, n]) => `${n} ${U[t]?.short ?? t}`).join(' · ') + (m.roof && m.roof !== 'terrasse' ? ` · ${PL.ROOF_TYPES[m.roof].name}` : '');
  const USE_FILTER = [['alle', 'Alle'], ['wohnen', 'Wohnen'], ['ferien', 'Ferien'], ['gewerbe', 'Büro & Läden'], ['gastro', 'Gastro'], ['hotel', 'Hotel'], ['gemischt', 'Gemischt']];
  const useMatch = (m, f) => {
    const has = (...ts) => ts.some((t) => m.cnt[t]);
    return f === 'alle' || (f === 'wohnen' && has('miete')) || (f === 'ferien' && has('ferien')) || (f === 'gewerbe' && has('buero', 'laden')) || (f === 'gastro' && (has('cafe', 'restaurant') || m.roof === 'restaurant' || m.roof === 'bar')) || (f === 'hotel' && has('hotel', 'suite')) || (f === 'gemischt' && Object.keys(m.cnt).length >= 2);
  };

  // ---------- Liste ----------
  function listHTML(s) {
    const all = owned(s).map(([B, o]) => { const st = IM.buildingStats(s, B, o), m = mixOf(s, B, o), free = o.work && o.work.kind !== 'plan' ? 0 : Math.max(0, Math.round(st.units * (1 - st.occ))); return { B, o, st, m, free }; });
    const q = S.q.trim().toLowerCase();
    let L = all.filter((x) => (!q || `${x.B.street} ${x.B.nr} ${x.o.pname ?? ''} ${Object.values(x.o.names ?? {}).join(' ')}`.toLowerCase().includes(q))
      && useMatch(x.m, S.use) && (S.blk === 'alle' || String(x.B.block) === S.blk)
      && (S.view === 'alle' || (S.view === 'bau' && x.o.work) || (S.view === 'frei' && x.free > 0)));
    const so = { profit: (a, b) => b.st.profit - a.st.profit, occ: (a, b) => a.st.occ - b.st.occ, name: (a, b) => nameOf(a.B, a.o).localeCompare(nameOf(b.B, b.o)), neu: (a, b) => (b.o.since ?? 0) - (a.o.since ?? 0) }[S.sort];
    L.sort(so);
    const nBau = all.filter((x) => x.o.work).length, nFrei = all.reduce((a, x) => a + x.free, 0);
    const blocks = [...new Set(all.map((x) => x.B.block))].map((k) => [k, IM.blockHouses(k)[0]?.street ?? `Block ${k}`]);
    const sel = new Set(S.sel);
    let h = `<div class="im-tools"><input class="im-q" type="search" placeholder="Haus, Projekt oder Wohnung suchen" value="${esc(S.q)}" data-imq>
      <div class="im-row"><select data-imf="use">${USE_FILTER.map(([k, l]) => `<option value="${k}" ${S.use === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select data-imf="blk"><option value="alle">Alle Viertel</option>${blocks.map(([k, n]) => `<option value="${k}" ${S.blk === String(k) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <select data-imf="sort">${[['profit', 'Ergebnis'], ['occ', 'Auslastung'], ['name', 'Name'], ['neu', 'Neueste']].map(([k, l]) => `<option value="${k}" ${S.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="im-chips">${[['alle', `Alle ${all.length}`], ['bau', `Baustellen ${nBau}`], ['frei', `Frei ${nFrei}`]].map(([k, l]) => `<button class="${S.view === k ? 'on' : ''}" data-imv="${k}">${l}</button>`).join('')}<button data-imall="1">${L.length && L.every((x) => sel.has(x.B.id)) ? 'Keine' : 'Alle'} wählen</button></div></div>`;
    h += L.length ? `<div class="list im-list">${L.map(({ B, o, st, m, free }) => `<div class="item im-it ${sel.has(B.id) ? 'on' : ''}" data-imopen="${B.id}">
        <button class="im-ck ${sel.has(B.id) ? 'on' : ''}" data-imck="${B.id}" aria-label="Auswählen"></button>
        <div class="grow"><div class="t">${esc(nameOf(B, o))}${o.pname ? ` <span class="small muted">${esc(B.street)} ${B.nr}</span>` : ''}</div>
        <div class="s">${o.work ? `<span class="warnc">Baustelle</span> · ` : ''}${mixText(m)} · ${pct(st.occ * 100)}${free ? ` · ${free} frei` : ''} · <b class="${st.profit >= 0 ? 'good' : 'bad'}">${sign(st.profit)}</b></div></div>
        <button class="im-map" data-immap="${B.id}" aria-label="Auf der Karte zeigen">${icon('welt', 18)}</button></div>`).join('')}</div>`
      : `<p class="muted">${all.length ? 'Keine Häuser passen zu Suche oder Filter.' : 'Noch kein Haus. Unter „Kaufen“ oder direkt auf der Karte ein Haus antippen.'}</p>`;
    if (sel.size) h += `<div class="im-selbar"><span>${sel.size} ${sel.size === 1 ? 'Haus' : 'Häuser'} ausgewählt</span><button class="btn small ghost" data-imclr="1">Aufheben</button><button class="btn small" data-imbulk="1">Gemeinsam gestalten</button></div>`;
    return h;
  }

  // ---------- Editor für ein Haus ----------
  function editHTML(s) {
    const B = IM.immoById(S.edit), o = IM.immoOf(s).b[S.edit]; if (!B || !o) { S.edit = null; return listHTML(s); }
    const locked = PL.planLocked(o), cur = PL.planOf(s, B, o);
    if (!S.draft) S.draft = PL.clonePlan(cur);
    const P = S.draft, sel = new Set(S.dsel), st = IM.buildingStats(s, B, o), apts = new Map(IM.apartments(s, B, o).map((a) => [a.id, a]));
    const busy = new Set(o.work?.kind === 'plan' ? o.work.units : []);
    let h = `<div class="im-head"><button class="btn small ghost" data-imback="1">‹ Alle Häuser</button><input class="im-name" value="${esc(o.pname ?? '')}" placeholder="${esc(B.street)} ${B.nr}" maxlength="36" data-impname aria-label="Projektname"><button class="im-map" data-immap="${B.id}" aria-label="Auf der Karte zeigen">${icon('welt', 18)}</button></div>`;
    h += `<div class="impact im-sum"><div><span>Ergebnis/Monat</span><b class="${st.profit >= 0 ? 'good' : 'bad'}">${sign(st.profit)} DH</b></div><div><span>Vermietet</span><b>${pct(st.occ * 100)}</b></div><div><span>Einheiten</span><b>${st.units}</b></div><div><span>Wohnqualität</span><b>${st.quality}</b></div></div>`;
    if (o.work) { const ph = IM.workPhase(o); h += `<div class="lage timed"><div class="top"><b>${o.work.kind === 'plan' ? `Umbau: ${o.work.units.length} Einheiten` : 'Baustelle'}</b><span>noch ${(o.work.h / 24).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Tage</span></div><div class="bar"><i style="width:${Math.round(ph.p * 100)}%;background:var(--warn)"></i></div></div>`; }
    if (locked) return h + `<p class="muted">Dieses Haus gehört zu einer ${IM.IMMO_USES[o.use].name}. Die Aufteilung ist fest.</p>`;
    // Etagenstapel von oben nach unten
    h += `<div class="im-stack">${[...P.levels].reverse().map((l) => {
      const lvSel = l.u ? l.u.length && l.u.every((u) => sel.has(u.id)) : S.area === l.k;
      const cells = l.u ? l.u.map((u) => { const a = apts.get(u.id), cls = u.c ? `<i class="im-cls c${u.c}">${u.c === 2 ? 'L' : 'G'}</i>` : '';
        return `<button class="im-u t-${u.t} ${sel.has(u.id) ? 'on' : ''} ${busy.has(u.id) ? 'busy' : ''} ${a && !a.tenant && !busy.has(u.id) ? 'free' : ''}" style="flex:${u.kind === 'mais' ? 2 : u.n}" data-imu="${u.id}" title="${esc(PL.unitLabel(o, { ...u, lk: l.k }))}">${U[u.t]?.short ?? u.t}${u.kind === 'mais' ? ' ⇅' : ''}${cls}</button>`; }).join('')
        : `<button class="im-u im-area ${S.area === l.k ? 'on' : ''}" data-imarea="${l.k}">${(l.k === 'dach' ? PL.ROOF_TYPES : PL.CELLAR_TYPES)[l.t]?.name ?? l.t}</button>`;
      return `<div class="im-fl ${lvSel ? 'on' : ''}"><button class="im-lv" data-imlv="${l.k}">${PL.levelShort(l.k)}</button><div class="im-cells">${cells}</div></div>`; }).join('')}</div>`;
    h += `<p class="small muted im-legend">Kachel antippen = auswählen, Etage links antippen = ganze Etage. Grüner Rand = frei.${o.mods.includes('garage') ? '' : ' Keller gibt es mit der Tiefgarage,'}${o.mods.includes('dach') ? '' : ' das Dach mit der Dachterrasse.'}</p>`;
    // Werkzeuge für die Auswahl
    if (S.area) {
      const T = S.area === 'dach' ? PL.ROOF_TYPES : PL.CELLAR_TYPES, l = P.levels.find((x) => x.k === S.area);
      h += `<div class="im-tool"><div class="sec">${PL.levelName(S.area)}</div><div class="im-opts">${Object.entries(T).map(([k, X]) => { const why = PL.areaBlock(o, S.area, k); return `<button class="${l?.t === k ? 'on' : ''}" data-imat="${k}" ${why ? `disabled title="${esc(why)}"` : ''}>${X.name}${why ? `<small>${esc(why)}</small>` : `<small>${X.text}</small>`}</button>`; }).join('')}</div></div>`;
    } else if (sel.size) {
      const items = [...sel].map((id) => PL.findUnit(P, id)).filter(Boolean), lks = [...new Set(items.map((f) => f.l.k))];
      const first = items[0], one = items.length === 1 ? first : null;
      const adj = items.length === 2 && items[0].l === items[1].l && Math.abs(items[0].i - items[1].i) === 1;
      h += `<div class="im-tool"><div class="sec">${items.length} ${items.length === 1 ? 'Einheit' : 'Einheiten'} · ${lks.map(PL.levelShort).join(', ')}</div>
        <div class="im-opts">${PL.TYPE_ORDER.map((t) => { const why = lks.map((k) => PL.typeBlock(o, k, t)).find(Boolean); return `<button class="t-${t} ${items.every((f) => f.u.t === t) ? 'on' : ''}" data-imt="${t}" ${why ? `disabled title="${esc(why)}"` : ''}>${U[t].name}${why ? `<small>${esc(why)}</small>` : `<small>Miete ×${U[t].mult.toLocaleString('de-DE')}</small>`}</button>`; }).join('')}</div>
        <div class="im-opts im-cl">${PL.CLASSES.map((C, c) => { const why = PL.classBlock(o, c); return `<button class="${items.every((f) => (f.u.c ?? 0) === c) ? 'on' : ''}" data-imc="${c}" ${why ? `disabled title="${esc(why)}"` : ''}>${C.name}<small>${why ? esc(why) : c ? `+${Math.round((C.mult - 1) * 100)} %` : 'normal'}</small></button>`; }).join('')}</div>
        <div class="im-acts">${adj || one ? `<button class="btn small ghost" data-imop="merge" ${(adj || (one && first.l.u[first.i + 1])) && first.u.kind !== 'pent' ? '' : 'disabled'}>Zusammenlegen</button>` : ''}
          ${one ? `<button class="btn small ghost" data-imop="split" ${(one.u.kind === 'mais' || one.u.n >= 2) ? '' : 'disabled'}>Teilen</button>` : ''}
          ${one && o.mods.includes('maisonette') ? `<button class="btn small ghost" data-imop="mais" ${one.u.n === 2 && one.u.kind === 'std' && one.l.k.startsWith('o') ? '' : 'disabled'}>Maisonette</button>` : ''}
          <button class="btn small ghost" data-imop="none">Auswahl aufheben</button></div>
        ${one ? `<input class="im-name" value="${esc(o.names?.[one.u.id] ?? '')}" placeholder="Name: ${esc(PL.unitLabel(o, { ...one.u, lk: one.l.k }))}" maxlength="32" data-imuname="${one.u.id}" aria-label="Name der Einheit">` : ''}
        ${one && apts.get(one.u.id) ? `<p class="small muted">${apts.get(one.u.id).size} m² · ${short(apts.get(one.u.id).rent)} DH/Monat · ${apts.get(one.u.id).tenant ? `belegt: ${esc(apts.get(one.u.id).tenant)}` : 'frei'}</p>` : ''}</div>`;
    }
    // Vorschau und Bestätigen
    const pv = PL.previewPlan(s, B.id, P, IM.buildingStats);
    if (pv.changed?.length || !pv.ok) {
      h += `<div class="cp-next im-pv"><small>Umbau</small><b>${pv.changed?.length ?? 0} Änderungen · ${pv.days ?? 0} ${pv.days === 1 ? 'Tag' : 'Tage'}</b>
        <span>Einnahmen ${kurz(pv.before ?? 0)} → <b class="${(pv.after ?? 0) >= (pv.before ?? 0) ? 'good' : 'bad'}">${kurz(pv.after ?? 0)} DH/Monat</b>. Nur die umgebauten Einheiten stehen leer, der Rest bleibt vermietet.</span>
        ${pv.ok ? '' : `<span class="warnc">${esc(pv.why)}</span>`}
        <div class="im-acts"><button class="btn ghost small" data-imdrop="1">Verwerfen</button><button class="btn" data-imgo="1" data-cost="${pv.cost ?? 0}" ${pv.ok && !o.work ? '' : 'disabled'}>Umbau für ${dh(pv.cost ?? 0)}</button></div></div>`;
    }
    h += `<div class="im-acts im-foot"><button class="btn small ghost" data-imtpl="1">Als Vorlage speichern</button>${o.plan && !o.work ? '<button class="btn small ghost" data-imreset="1">Einheitliche Nutzung</button>' : ''}<button class="btn small ghost" data-imdetail="${B.id}">Umbauten & Details</button></div>`;
    return h;
  }

  // ---------- Mehrere Häuser: Rollen und Vorlagen ----------
  function bulkHTML(s) {
    const I = IM.immoOf(s), ids = S.sel.filter((id) => I.b[id]), R = S.roles;
    const opt = (r, f, list, cur) => `<select data-imr="${r}:${f}"><option value="">– bleibt –</option>${list.map(([k, n]) => `<option value="${k}" ${String(cur ?? '') === String(k) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    const types = PL.TYPE_ORDER.map((t) => [t, U[t].name]), cls = PL.CLASSES.map((C, i) => [i, C.name]);
    let h = `<div class="im-head"><button class="btn small ghost" data-imback="1">‹ Alle Häuser</button><b>${ids.length} Häuser gemeinsam</b></div>`;
    const blks = [...new Set(ids.map((id) => IM.immoById(id)?.block))].filter((k) => k != null && PL.blockIds(s, k).some((id) => !ids.includes(id)));
    if (blks.length) h += `<div class="im-chips">${blks.map((k) => `<button data-imblk="${k}">+ ganzer Block ${esc(IM.blockHouses(k)[0]?.street ?? '')}</button>`).join('')}</div>`;
    h += `<div class="im-roles">${PL.ROLES.map(([r, n]) => `<div class="im-role"><span>${n}</span>${r === 'dach' ? opt(r, 'area', Object.entries(PL.ROOF_TYPES).map(([k, X]) => [k, X.name]), R[r]?.area) : r === 'keller' ? opt(r, 'area', Object.entries(PL.CELLAR_TYPES).map(([k, X]) => [k, X.name]), R[r]?.area) : opt(r, 't', types, R[r]?.t) + opt(r, 'c', cls, R[r]?.c)}</div>`).join('')}</div>`;
    const has = Object.values(R).some((x) => x && Object.values(x).some((v) => v !== '' && v != null));
    if (has) {
      const pv = PL.bulkPreview(s, ids, R, IM.buildingStats);
      h += `<div class="cp-next im-pv"><small>Vorschau</small><b>${pv.n} von ${ids.length} Häusern · ${pv.days} Tage</b><span>Einnahmen ${kurz(pv.before)} → <b class="${pv.after >= pv.before ? 'good' : 'bad'}">${kurz(pv.after)} DH/Monat</b>${pv.skippedHouses ? ` · ${pv.skippedHouses} Häuser passen nicht` : ''}${pv.skippedFloors ? ` · ${pv.skippedFloors} Etagen bleiben, weil Umbauten fehlen` : ''}.</span>
        <div class="im-acts"><button class="btn ghost small" data-imrclr="1">Zurücksetzen</button><button class="btn" data-imbgo="1" data-cost="${pv.cost}" ${pv.n ? '' : 'disabled'}>Umbauen für ${dh(pv.cost)}</button></div></div>`;
    }
    const T = I.tpl ?? [];
    h += `<div class="sec">Vorlagen</div>${T.length ? `<div class="list">${T.map((t) => `<div class="item"><div class="grow"><div class="t">${esc(t.name)}</div><div class="s">${PL.ROLES.filter(([r]) => t.roles[r]).map(([r, n]) => `${n.split(' ')[0]}: ${t.roles[r].area ? (r === 'dach' ? PL.ROOF_TYPES : PL.CELLAR_TYPES)[t.roles[r].area]?.name : U[t.roles[r].t]?.short ?? '–'}`).join(' · ')}</div></div><button class="btn small" data-imtload="${t.id}">Laden</button><button class="btn small ghost" data-imtdel="${t.id}">×</button></div>`).join('')}</div>` : '<p class="small muted">Noch keine Vorlage. Im Editor eines Hauses „Als Vorlage speichern“ oder hier die Rollen einstellen und speichern.</p>'}
      ${has ? `<div class="im-head"><input class="im-name" placeholder="Name der Vorlage" value="${esc(S.tname)}" maxlength="30" data-imtname><button class="btn small ghost" data-imtsave="1">Speichern</button></div>` : ''}`;
    return h;
  }

  function render(s) { return S.bulk ? bulkHTML(s) : S.edit ? editHTML(s) : listHTML(s); }
  /** Haus direkt im Editor öffnen (z. B. aus dem Karten-Detail) */
  function open(id) { Object.assign(S, { edit: id, draft: null, dsel: [], area: null, bulk: false }); }

  function bind(body) {
    const s = api.s, q = (sel, fn, ev = 'click') => body.querySelectorAll(sel).forEach((el) => el.addEventListener(ev, (e) => { e.stopPropagation(); fn(el, e); }));
    const again = () => rerender();
    const B = S.edit && IM.immoById(S.edit), o = S.edit && IM.immoOf(s).b[S.edit];
    q('[data-imq]', (el) => { S.q = el.value; const pos = el.selectionStart; again(); const n = body.querySelector('[data-imq]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* egal */ } } }, 'input');
    q('[data-imf]', (el) => { S[el.dataset.imf] = el.value; again(); }, 'change');
    q('[data-imv]', (el) => { S.view = el.dataset.imv; again(); });
    q('[data-imall]', () => { const vis = [...body.querySelectorAll('[data-imck]')].map((x) => x.dataset.imck), all = vis.every((id) => S.sel.includes(id)); S.sel = all ? S.sel.filter((id) => !vis.includes(id)) : [...new Set([...S.sel, ...vis])]; again(); });
    q('[data-imck]', (el) => { const id = el.dataset.imck; S.sel = S.sel.includes(id) ? S.sel.filter((x) => x !== id) : [...S.sel, id]; again(); });
    q('[data-imopen]', (el) => { open(el.dataset.imopen); body.scrollTop = 0; again(); });
    q('[data-immap]', (el) => api.select({ kind: 'immo', id: el.dataset.immap }, true));
    q('[data-imclr]', () => { S.sel = []; again(); });
    q('[data-imbulk]', () => { S.bulk = true; S.edit = null; body.scrollTop = 0; again(); });
    q('[data-imback]', () => { Object.assign(S, { edit: null, draft: null, dsel: [], area: null, bulk: false }); again(); });
    q('[data-impname]', (el) => { PL.setProjectName(s, S.edit, el.value); api.save?.(); }, 'change');
    q('[data-imu]', (el) => { const id = el.dataset.imu; S.area = null; S.dsel = S.dsel.includes(id) ? S.dsel.filter((x) => x !== id) : [...S.dsel, id]; again(); });
    q('[data-imlv]', (el) => { const l = S.draft?.levels.find((x) => x.k === el.dataset.imlv); if (!l) return; if (!l.u) { S.area = S.area === l.k ? null : l.k; S.dsel = []; } else { S.area = null; const ids = l.u.map((u) => u.id), all = ids.every((id) => S.dsel.includes(id)); S.dsel = all ? S.dsel.filter((x) => !ids.includes(x)) : [...new Set([...S.dsel, ...ids])]; } again(); });
    q('[data-imarea]', (el) => { S.area = S.area === el.dataset.imarea ? null : el.dataset.imarea; S.dsel = []; again(); });
    q('[data-imat]', (el) => { PL.setArea(S.draft, S.area, el.dataset.imat); again(); });
    q('[data-imt]', (el) => { PL.setUnitType(S.draft, S.dsel, el.dataset.imt); again(); });
    q('[data-imc]', (el) => { PL.setUnitClass(S.draft, S.dsel, +el.dataset.imc); again(); });
    q('[data-imop]', (el) => {
      const op = el.dataset.imop, P = S.draft;
      if (op === 'none') S.dsel = [];
      else if (op === 'merge') { const items = S.dsel.map((id) => PL.findUnit(P, id)).filter(Boolean).sort((a, b) => a.i - b.i); if (PL.mergeUnits(P, items[0].u.id)) S.dsel = [P.levels.find((l) => l === items[0].l).u[items[0].i].id]; }
      else if (op === 'split') { const f = PL.findUnit(P, S.dsel[0]); const i = f.i, l = f.l; if (PL.splitUnit(P, S.dsel[0])) S.dsel = l.u.slice(i, i + (f.u.kind === 'mais' ? 2 : f.u.n)).map((u) => u.id); }
      else if (op === 'mais') { const f = PL.findUnit(P, S.dsel[0]); if (PL.makeMaisonette(P, S.dsel[0], o)) S.dsel = [f.l.u[f.i].id]; }
      again();
    });
    q('[data-imuname]', (el) => { PL.setUnitName(s, S.edit, el.dataset.imuname, el.value); api.save?.(); again(); }, 'change');
    q('[data-imdrop]', () => { S.draft = null; S.dsel = []; S.area = null; again(); });
    q('[data-imgo]', () => { const r = PL.applyPlan(s, S.edit, S.draft, IM.buildingStats); if (!r.ok) { toast(r.why, 'bad'); return; } toast(`Umbau gestartet: ${r.changed.length} Änderungen, ${r.days} ${r.days === 1 ? 'Tag' : 'Tage'}.`, 'good'); api.buildSound?.(); S.draft = null; S.dsel = []; S.area = null; api.changed(); again(); });
    q('[data-imreset]', () => { const r = PL.resetPlan(s, S.edit); if (!r.ok) { toast(r.why, 'bad'); return; } S.draft = null; S.dsel = []; api.changed(); again(); });
    q('[data-imtpl]', () => { const t = PL.saveTemplate(s, o?.pname ?? `${B.street} ${B.nr}`, PL.captureRoles(B, S.draft ?? PL.planOf(s, B, o))); toast(`Vorlage „${t.name}“ gespeichert.`, 'good'); api.save?.(); });
    q('[data-imdetail]', (el) => api.select({ kind: 'immo', id: el.dataset.imdetail }, true));
    q('[data-imr]', (el) => { const [r, f] = el.dataset.imr.split(':'); S.roles[r] ??= {}; if (el.value === '') delete S.roles[r][f]; else S.roles[r][f] = f === 'c' ? +el.value : el.value; if (!Object.keys(S.roles[r]).length) delete S.roles[r]; again(); }, 'change');
    q('[data-imrclr]', () => { S.roles = {}; again(); });
    q('[data-imblk]', (el) => { S.sel = [...new Set([...S.sel, ...PL.blockIds(s, +el.dataset.imblk)])]; again(); });
    q('[data-imbgo]', () => { const r = PL.bulkApply(s, S.sel, S.roles, IM.buildingStats); if (!r.ok) { toast(r.why, 'bad'); return; } toast(`${r.n} Häuser werden umgebaut${r.skippedFloors ? ` (${r.skippedFloors} Etagen blieben, weil Umbauten fehlen)` : ''}.`, 'good'); api.buildSound?.(); api.changed(); again(); });
    q('[data-imtload]', (el) => { const t = (IM.immoOf(s).tpl ?? []).find((x) => x.id === el.dataset.imtload); if (t) { S.roles = JSON.parse(JSON.stringify(t.roles)); if (!S.bulk) { S.bulk = true; if (S.edit && !S.sel.includes(S.edit)) S.sel = [S.edit]; S.edit = null; } } again(); });
    q('[data-imtdel]', (el) => { PL.deleteTemplate(s, el.dataset.imtdel); api.save?.(); again(); });
    q('[data-imtname]', (el) => { S.tname = el.value; }, 'input');
    q('[data-imtsave]', () => { const t = PL.saveTemplate(s, S.tname, JSON.parse(JSON.stringify(S.roles))); S.tname = ''; toast(`Vorlage „${t.name}“ gespeichert.`, 'good'); api.save?.(); again(); });
  }
  return { render, bind, open, state: S, busyInput: () => S.edit || S.q };
}
