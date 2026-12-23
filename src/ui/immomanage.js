// Welt 12: Zentrale Immobilienverwaltung im Reiter „Häuser“.
// Aufbau jeder Ansicht: schlanke Kopfzeile (Zurück, Titel, Vorlagen) → Inhalt → feste Leiste unten (Werkzeuge der Auswahl, Vorschau, Bestätigen).
// Liste (Suche, Filter, Mehrfachauswahl) → Etagen-Editor für ein Haus oder Rollen-Editor für mehrere. Nur Oberfläche – die Logik steckt in sim/immoplan.js.
import * as IM from '../sim/immo.js';
import * as PL from '../sim/immoplan.js';

export function createImmoManager(ctx) {
  const { api, icon, dh, pct, esc, toast, rerender } = ctx;
  const kurz = (n) => { const a = Math.abs(n); return a >= 1e9 ? `${(a / 1e9).toLocaleString('de-DE', { maximumFractionDigits: 2 })} Mrd` : a >= 1e6 ? `${(a / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Mio` : a >= 1e4 ? `${Math.round(a / 1e3)} Tsd` : Math.round(a).toLocaleString('de-DE'); };
  const sign = (n) => (n >= 0 ? '+' : '−') + kurz(n);
  const U = PL.UNIT_TYPES;
  const S = { q: '', use: 'alle', view: 'alle', sort: 'profit', blk: 'alle', sel: [], edit: null, draft: null, dsel: [], area: null, bulk: false, roles: {}, tname: '', tpl: false, filt: false, info: false, more: false, rest: false };
  const owned = (s) => Object.entries(IM.immoOf(s).b).map(([id, o]) => [IM.immoById(id), o]).filter(([B]) => B);
  const nameOf = (B, o) => o?.pname ?? `${B.street} ${B.nr}`;
  const areaT = (k) => (k === 'dach' ? PL.ROOF_TYPES : PL.CELLAR_TYPES);
  /** Nutzungs-Mix eines Hauses */
  function mixOf(s, B, o) {
    const P = PL.planOf(s, B, o), cnt = {};
    for (const u of PL.allUnits(P)) cnt[u.t] = (cnt[u.t] ?? 0) + 1;
    return { cnt, roof: P.levels.find((l) => l.k === 'dach')?.t, planned: !!o.plan };
  }
  /** Farbstreifen: Anteil jeder Nutzung im Haus */
  const mixBar = (m) => { const tot = Object.values(m.cnt).reduce((a, b) => a + b, 0) || 1; return `<span class="im-mix">${Object.entries(m.cnt).map(([t, n]) => `<i class="t-${t}" style="flex:${n}" title="${n} ${U[t]?.name ?? t}"></i>`).join('')}</span>`; };
  const mixText = (m) => Object.entries(m.cnt).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t, n]) => `${n} ${U[t]?.short ?? t}`).join(' · ') + (m.roof && m.roof !== 'terrasse' ? ` · ${PL.ROOF_TYPES[m.roof].name}` : '');
  const USE_FILTER = [['alle', 'Alle Nutzungen'], ['wohnen', 'Wohnen'], ['ferien', 'Ferien'], ['gewerbe', 'Büro & Läden'], ['gastro', 'Gastro'], ['hotel', 'Hotel'], ['gemischt', 'Gemischt']];
  const useMatch = (m, f) => {
    const has = (...ts) => ts.some((t) => m.cnt[t]);
    return f === 'alle' || (f === 'wohnen' && has('miete')) || (f === 'ferien' && has('ferien')) || (f === 'gewerbe' && has('buero', 'laden')) || (f === 'gastro' && (has('cafe', 'restaurant') || m.roof === 'restaurant' || m.roof === 'bar')) || (f === 'hotel' && has('hotel', 'suite')) || (f === 'gemischt' && Object.keys(m.cnt).length >= 2);
  };
  const tplN = (s) => (IM.immoOf(s).tpl ?? []).length;

  // ---------- Kopfzeile und Vorlagen (in jeder Ansicht oben) ----------
  function topHTML(s, title, back) {
    return `<div class="im-top">${back ? '<button class="im-back" data-imback="1" aria-label="Zurück zur Liste">‹</button>' : ''}<div class="im-title">${title}</div>
      <button class="im-tbtn ${S.tpl ? 'on' : ''}" data-imtpltog="1">Vorlagen${tplN(s) ? ` <b>${tplN(s)}</b>` : ''}</button></div>${S.tpl ? tplHTML(s) : ''}`;
  }
  function tplHTML(s) {
    const T = IM.immoOf(s).tpl ?? [], hasRoles = S.bulk && Object.keys(S.roles).length;
    const target = S.bulk ? `${S.sel.length} Häuser` : S.edit ? 'dieses Haus' : S.sel.length ? `${S.sel.length} ausgewählte Häuser` : null;
    return `<div class="im-tpl">${T.length ? T.map((t) => `<div class="im-trow"><div class="grow"><b>${esc(t.name)}</b><small>${PL.ROLES.filter(([r]) => t.roles[r]).map(([r, n]) => `${n.split(' ')[0]} ${t.roles[r].area ? areaT(r)[t.roles[r].area]?.name : U[t.roles[r].t]?.short ?? PL.CLASSES[t.roles[r].c]?.name ?? '–'}`).join(' · ')}</small></div>
        ${target ? `<button class="btn small" data-imtload="${t.id}">Für ${target}</button>` : ''}<button class="im-x" data-imtdel="${t.id}" aria-label="Vorlage löschen">×</button></div>`).join('') : '<p class="small muted">Noch keine Vorlage. Im Haus-Editor oder bei mehreren Häusern speichern.</p>'}
      ${!target && T.length ? '<p class="small muted">Wähle Häuser in der Liste aus oder öffne ein Haus, um eine Vorlage anzuwenden.</p>' : ''}
      ${S.edit ? '<button class="btn small ghost" data-imtpl="1">Dieses Haus als Vorlage speichern</button>' : ''}
      ${hasRoles ? `<div class="im-trow"><input class="im-name" placeholder="Name der Vorlage" value="${esc(S.tname)}" maxlength="30" data-imtname><button class="btn small" data-imtsave="1">Speichern</button></div>` : ''}</div>`;
  }

  // ---------- Liste ----------
  function listHTML(s) {
    const all = owned(s).map(([B, o]) => { const st = IM.buildingStats(s, B, o), m = mixOf(s, B, o), free = o.work && o.work.kind !== 'plan' ? 0 : Math.max(0, Math.round(st.units * (1 - st.occ))); return { B, o, st, m, free }; });
    const q = S.q.trim().toLowerCase();
    const L = all.filter((x) => (!q || `${x.B.street} ${x.B.nr} ${x.o.pname ?? ''} ${Object.values(x.o.names ?? {}).join(' ')}`.toLowerCase().includes(q))
      && useMatch(x.m, S.use) && (S.blk === 'alle' || String(x.B.block) === S.blk)
      && (S.view === 'alle' || (S.view === 'bau' && x.o.work) || (S.view === 'frei' && x.free > 0)));
    L.sort({ profit: (a, b) => b.st.profit - a.st.profit, occ: (a, b) => a.st.occ - b.st.occ, name: (a, b) => nameOf(a.B, a.o).localeCompare(nameOf(b.B, b.o)), neu: (a, b) => (b.o.since ?? 0) - (a.o.since ?? 0) }[S.sort]);
    const nBau = all.filter((x) => x.o.work).length, nFrei = all.reduce((a, x) => a + x.free, 0);
    const blocks = [...new Set(all.map((x) => x.B.block))].map((k) => [k, IM.blockHouses(k)[0]?.street ?? `Block ${k}`]);
    const sel = new Set(S.sel), nf = (S.use !== 'alle') + (S.blk !== 'alle') + (S.sort !== 'profit');
    let h = topHTML(s, `${all.length} ${all.length === 1 ? 'Haus' : 'Häuser'}`, false);
    h += `<div class="im-search"><input class="im-q" type="search" placeholder="Suchen: Haus, Projekt, Wohnung" value="${esc(S.q)}" data-imq><button class="im-tbtn ${S.filt || nf ? 'on' : ''}" data-imfilt="1">Filter${nf ? ` <b>${nf}</b>` : ''}</button></div>`;
    if (S.filt) h += `<div class="im-row"><select data-imf="use">${USE_FILTER.map(([k, l]) => `<option value="${k}" ${S.use === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select data-imf="blk"><option value="alle">Alle Viertel</option>${blocks.map(([k, n]) => `<option value="${k}" ${S.blk === String(k) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <select data-imf="sort">${[['profit', 'Nach Ergebnis'], ['occ', 'Nach Auslastung'], ['name', 'Nach Name'], ['neu', 'Neueste zuerst']].map(([k, l]) => `<option value="${k}" ${S.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
    h += `<div class="im-chips">${[['alle', `Alle ${all.length}`], ['bau', `Baustellen ${nBau}`], ['frei', `Frei ${nFrei}`]].map(([k, l]) => `<button class="${S.view === k ? 'on' : ''}" data-imv="${k}">${l}</button>`).join('')}<button data-imall="1">${L.length && L.every((x) => sel.has(x.B.id)) ? 'Keine' : 'Alle'} wählen</button></div>`;
    h += L.length ? `<div class="im-list">${L.map(({ B, o, st, m, free }) => `<div class="im-it ${sel.has(B.id) ? 'on' : ''}" data-imopen="${B.id}">
        <button class="im-ck ${sel.has(B.id) ? 'on' : ''}" data-imck="${B.id}" aria-label="Auswählen"></button>
        <div class="grow"><div class="im-l1"><b>${esc(nameOf(B, o))}</b><span class="${st.profit >= 0 ? 'good' : 'bad'}">${sign(st.profit)}</span></div>
        <div class="im-l2">${mixBar(m)}<span>${o.work ? '<em class="warnc">Baustelle</em> · ' : ''}${mixText(m)} · ${pct(st.occ * 100)}${free ? ` · ${free} frei` : ''}</span></div></div>
        <button class="im-map" data-immap="${B.id}" aria-label="Auf der Karte zeigen">${icon('welt', 16)}</button></div>`).join('')}</div>`
      : `<p class="muted">${all.length ? 'Keine Häuser passen zu Suche oder Filter.' : 'Noch kein Haus. Unter „Kaufen“ oder direkt auf der Karte ein Haus antippen.'}</p>`;
    if (sel.size) h += `<div class="im-dock"><div class="im-dsum"><b>${sel.size} ${sel.size === 1 ? 'Haus' : 'Häuser'} ausgewählt</b></div><div class="im-dbtn"><button class="btn small ghost" data-imclr="1">Aufheben</button><button class="btn" data-imbulk="1">Gemeinsam gestalten</button></div></div>`;
    return h;
  }

  // ---------- Editor für ein Haus ----------
  function editHTML(s) {
    const B = IM.immoById(S.edit), o = IM.immoOf(s).b[S.edit]; if (!B || !o) { S.edit = null; return listHTML(s); }
    const locked = PL.planLocked(o), cur = PL.planOf(s, B, o);
    if (!S.draft) S.draft = PL.clonePlan(cur);
    const P = S.draft, sel = new Set(S.dsel), st = IM.buildingStats(s, B, o), apts = new Map(IM.apartments(s, B, o).map((a) => [a.id, a]));
    const busy = new Set(o.work?.kind === 'plan' ? o.work.units : []), curU = new Map(PL.allUnits(cur).map((u) => [u.id, u]));
    let h = topHTML(s, `<input class="im-name" value="${esc(o.pname ?? '')}" placeholder="${esc(B.street)} ${B.nr}" maxlength="36" data-impname aria-label="Projektname">`, true);
    // Kennzahlen in einer Zeile, Baustelle als dünner Balken darunter
    const ph = o.work ? IM.workPhase(o) : null;
    h += `<div class="im-kpi"><span><b class="${st.profit >= 0 ? 'good' : 'bad'}">${sign(st.profit)}</b>/Monat</span><span><b>${pct(st.occ * 100)}</b> belegt</span><span><b>${st.units}</b> Einh.</span><span>Q <b>${st.quality}</b></span><button class="im-map" data-immap="${B.id}" aria-label="Auf der Karte zeigen">${icon('welt', 16)}</button></div>`;
    if (ph) h += `<div class="im-work"><i style="width:${Math.round(ph.p * 100)}%"></i><span>${o.work.kind === 'plan' ? `Umbau ${o.work.units.length} Einheiten` : 'Baustelle'} · noch ${(o.work.h / 24).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Tage</span></div>`;
    if (locked) return h + `<p class="muted">Dieses Haus gehört zu einer ${IM.IMMO_USES[o.use].name}. Die Aufteilung ist fest.</p><div class="im-more-row"><button class="btn small ghost" data-imdetail="${B.id}">Umbauten & Details</button></div>`;
    // Etagenstapel: kompakte Zeilen, geänderte Kacheln mit Punkt markiert
    h += `<div class="im-stack">${[...P.levels].reverse().map((l) => {
      const lvSel = l.u ? l.u.length && l.u.every((u) => sel.has(u.id)) : S.area === l.k;
      const cells = l.u ? l.u.map((u) => { const a = apts.get(u.id), c0 = curU.get(u.id), chg = !c0 || c0.t !== u.t || (c0.c ?? 0) !== (u.c ?? 0) || c0.n !== u.n || c0.kind !== u.kind;
          return `<button class="im-u t-${u.t} ${sel.has(u.id) ? 'on' : ''} ${busy.has(u.id) ? 'busy' : ''} ${a && !a.tenant && !busy.has(u.id) ? 'free' : ''} ${chg ? 'chg' : ''}" style="flex:${u.kind === 'mais' ? 2 : u.n}" data-imu="${u.id}" title="${esc(PL.unitLabel(o, { ...u, lk: l.k }))}">${U[u.t]?.short ?? u.t}${u.kind === 'mais' ? '²' : ''}${u.c ? `<i class="im-cls c${u.c}">${u.c === 2 ? 'L' : 'G'}</i>` : ''}</button>`; }).join('')
        : `<button class="im-u im-area ${S.area === l.k ? 'on' : ''} ${cur.levels.find((x) => x.k === l.k)?.t !== l.t ? 'chg' : ''}" data-imarea="${l.k}">${areaT(l.k)[l.t]?.name ?? l.t}</button>`;
      return `<div class="im-fl ${lvSel ? 'on' : ''}"><button class="im-lv" data-imlv="${l.k}">${PL.levelShort(l.k)}</button><div class="im-cells">${cells}</div></div>`; }).join('')}</div>`;
    h += `<div class="im-legend">${[...new Set(PL.allUnits(P).map((u) => u.t))].map((t) => `<span><i class="t-${t}"></i>${U[t].short}</span>`).join('')}<span><i class="im-lg-free"></i>frei</span>
      <details class="im-det" data-imdet="info" ${S.info ? 'open' : ''}><summary>Hilfe</summary><p>Kachel antippen = Einheit wählen, Etagen-Kürzel = ganze Etage. Grüner Rand = frei, Punkt = geändert, G/L = Gehoben/Luxus, ² = Maisonette.${o.mods.includes('garage') ? '' : ' Keller gibt es mit der Tiefgarage.'}${o.mods.includes('dach') ? '' : ' Das Dach gibt es mit der Dachterrasse.'} Beim Umbau stehen nur die geänderten Einheiten leer.</p></details></div>`;
    h += `<details class="im-det im-more" data-imdet="more" ${S.more ? 'open' : ''}><summary>Mehr zu diesem Haus</summary><div class="im-more-row"><button class="btn small ghost" data-imdetail="${B.id}">Umbauten & Details</button>${o.plan && !o.work ? '<button class="btn small ghost" data-imreset="1">Einheitliche Nutzung</button>' : ''}<button class="btn small ghost" data-imtpl="1">Als Vorlage speichern</button></div></details>`;
    // Feste Leiste unten: Werkzeuge der Auswahl, Vorschau, Bestätigen
    let tool = '';
    if (S.area) {
      const l = P.levels.find((x) => x.k === S.area);
      tool = `<div class="im-dh">${PL.levelName(S.area)}<button class="im-x" data-imop="none" aria-label="Auswahl schließen">×</button></div><div class="im-opts">${Object.entries(areaT(S.area)).map(([k, X]) => { const why = PL.areaBlock(o, S.area, k); return `<button class="${l?.t === k ? 'on' : ''}" data-imat="${k}" ${why ? 'disabled' : ''} title="${esc(why ?? X.text)}">${X.name}</button>`; }).join('')}</div>`;
    } else if (sel.size) {
      const items = [...sel].map((id) => PL.findUnit(P, id)).filter(Boolean), lks = [...new Set(items.map((f) => f.l.k))], first = items[0], one = items.length === 1 ? first : null;
      const adj = items.length === 2 && items[0].l === items[1].l && Math.abs(items[0].i - items[1].i) === 1, a = one && apts.get(one.u.id);
      const canMerge = (adj || (one && first.l.u[first.i + 1])) && first.u.kind !== 'pent', canSplit = one && (one.u.kind === 'mais' || one.u.n >= 2), canMais = one && o.mods.includes('maisonette') && one.u.n === 2 && one.u.kind === 'std' && one.l.k.startsWith('o');
      tool = `<div class="im-dh">${one ? esc(PL.unitLabel(o, { ...one.u, lk: one.l.k })) : `${items.length} Einheiten`} · ${lks.map(PL.levelShort).join(', ')}${a ? ` <small>${a.size} m² · ${kurz(a.rent)}/Monat · ${a.tenant ? 'belegt' : 'frei'}</small>` : ''}<button class="im-x" data-imop="none" aria-label="Auswahl aufheben">×</button></div>
        <div class="im-opts im-types">${PL.TYPE_ORDER.map((t) => { const why = lks.map((k) => PL.typeBlock(o, k, t)).find(Boolean); return `<button class="t-${t} ${items.every((f) => f.u.t === t) ? 'on' : ''}" data-imt="${t}" ${why ? 'disabled' : ''} title="${esc(why ?? `Miete ×${U[t].mult.toLocaleString('de-DE')}`)}"><i></i>${U[t].short}</button>`; }).join('')}</div>
        <div class="im-opts im-cl">${PL.CLASSES.map((C, c) => { const why = PL.classBlock(o, c); return `<button class="${items.every((f) => (f.u.c ?? 0) === c) ? 'on' : ''}" data-imc="${c}" ${why ? 'disabled' : ''} title="${esc(why ?? (c ? `+${Math.round((C.mult - 1) * 100)} % Miete` : 'normal'))}">${C.name}</button>`; }).join('')}</div>
        ${canMerge || canSplit || canMais || one ? `<div class="im-acts">${canMerge ? '<button class="btn small ghost" data-imop="merge">Zusammenlegen</button>' : ''}${canSplit ? '<button class="btn small ghost" data-imop="split">Teilen</button>' : ''}${canMais ? '<button class="btn small ghost" data-imop="mais">Maisonette</button>' : ''}
          ${one ? `<input class="im-name im-uname" value="${esc(o.names?.[one.u.id] ?? '')}" placeholder="Name" maxlength="32" data-imuname="${one.u.id}" aria-label="Name der Einheit">` : ''}</div>` : ''}`;
    }
    const pv = PL.previewPlan(s, B.id, P, IM.buildingStats), n = pv.changed?.length ?? 0, delta = (pv.after ?? 0) - (pv.before ?? 0);
    const sum = n || !pv.ok ? `<div class="im-dsum"><b>${n} ${n === 1 ? 'Änderung' : 'Änderungen'}</b><span>${pv.days ?? 0} ${pv.days === 1 ? 'Tag' : 'Tage'}</span><span class="${delta >= 0 ? 'good' : 'bad'}">${sign(delta)}/Monat</span>${pv.ok ? '' : `<em class="warnc">${esc(pv.why)}</em>`}</div>
      <div class="im-dbtn"><button class="btn small ghost" data-imdrop="1">Verwerfen</button><button class="btn" data-imgo="1" data-cost="${pv.cost ?? 0}" ${pv.ok && !o.work ? '' : 'disabled'}>Umbauen · ${kurz(pv.cost ?? 0)} DH</button></div>` : '';
    if (tool || sum) h += `<div class="im-dock">${tool ? `<div class="im-tool">${tool}</div>` : ''}${sum}</div>`;
    return h;
  }

  // ---------- Mehrere Häuser: Rollen ----------
  function bulkHTML(s) {
    const I = IM.immoOf(s), ids = S.sel.filter((id) => I.b[id]), R = S.roles;
    const opt = (r, f, list, cur) => `<select data-imr="${r}:${f}" class="${cur != null && cur !== '' ? 'on' : ''}"><option value="">– bleibt –</option>${list.map(([k, n]) => `<option value="${k}" ${String(cur ?? '') === String(k) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    const types = PL.TYPE_ORDER.map((t) => [t, U[t].name]), cls = PL.CLASSES.map((C, i) => [i, C.name]);
    const row = ([r, n]) => `<div class="im-role ${R[r] ? 'chg' : ''}"><span>${n}</span>${r === 'dach' || r === 'keller' ? opt(r, 'area', Object.entries(areaT(r)).map(([k, X]) => [k, X.name]), R[r]?.area) : opt(r, 't', types, R[r]?.t) + opt(r, 'c', cls, R[r]?.c)}</div>`;
    let h = topHTML(s, `${ids.length} Häuser gemeinsam`, true);
    const blks = [...new Set(ids.map((id) => IM.immoById(id)?.block))].filter((k) => k != null && PL.blockIds(s, k).some((id) => !ids.includes(id)));
    if (blks.length) h += `<div class="im-chips">${blks.map((k) => `<button data-imblk="${k}">+ Block ${esc(IM.blockHouses(k)[0]?.street ?? '')}</button>`).join('')}</div>`;
    const changed = PL.ROLES.filter(([r]) => R[r]), rest = PL.ROLES.filter(([r]) => !R[r]);
    h += `<div class="im-roles">${changed.map(row).join('')}
      ${rest.length ? `<details class="im-det im-rest" data-imdet="rest" ${S.rest || !changed.length ? 'open' : ''}><summary>${changed.length ? `Weitere Etagen (${rest.length})` : 'Etagen einstellen'}</summary>${rest.map(row).join('')}</details>` : ''}</div>`;
    if (changed.length) {
      const pv = PL.bulkPreview(s, ids, R, IM.buildingStats), delta = pv.after - pv.before;
      if (pv.skippedHouses || pv.skippedFloors) h += `<details class="im-det" data-imdet="info" ${S.info ? 'open' : ''}><summary>${pv.skippedHouses + pv.skippedFloors} Hinweise</summary><p>${pv.skippedHouses ? `${pv.skippedHouses} Häuser passen nicht (Baustelle, Passage/Halle oder ungültig). ` : ''}${pv.skippedFloors ? `${pv.skippedFloors} Etagen bleiben, weil Umbauten fehlen.` : ''} Nur passende Häuser und Etagen werden geändert.</p></details>`;
      h += `<div class="im-dock"><div class="im-dsum"><b>${pv.n}/${ids.length} Häuser</b><span>${pv.days} ${pv.days === 1 ? 'Tag' : 'Tage'}</span><span class="${delta >= 0 ? 'good' : 'bad'}">${sign(delta)}/Monat</span></div>
        <div class="im-dbtn"><button class="btn small ghost" data-imrclr="1">Zurücksetzen</button><button class="btn" data-imbgo="1" data-cost="${pv.cost}" ${pv.n ? '' : 'disabled'}>Umbauen · ${kurz(pv.cost)} DH</button></div></div>`;
    }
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
    q('[data-imfilt]', () => { S.filt = !S.filt; again(); });
    q('[data-imtpltog]', () => { S.tpl = !S.tpl; again(); });
    body.querySelectorAll('[data-imdet] > summary').forEach((sm) => sm.addEventListener('click', () => { const d = sm.parentElement; S[d.dataset.imdet] = !d.open; }));   // nur echte Klicks merken (toggle feuert auch beim ersten Anzeigen)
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
      if (op === 'none') { S.dsel = []; S.area = null; }
      else if (op === 'merge') { const items = S.dsel.map((id) => PL.findUnit(P, id)).filter(Boolean).sort((a, b) => a.i - b.i); if (PL.mergeUnits(P, items[0].u.id)) S.dsel = [items[0].l.u[items[0].i].id]; }
      else if (op === 'split') { const f = PL.findUnit(P, S.dsel[0]); const i = f.i, l = f.l, n = f.u.kind === 'mais' ? 2 : f.u.n; if (PL.splitUnit(P, S.dsel[0])) S.dsel = l.u.slice(i, i + n).map((u) => u.id); }
      else if (op === 'mais') { const f = PL.findUnit(P, S.dsel[0]); if (PL.makeMaisonette(P, S.dsel[0], o)) S.dsel = [f.l.u[f.i].id]; }
      again();
    });
    q('[data-imuname]', (el) => { PL.setUnitName(s, S.edit, el.dataset.imuname, el.value); api.save?.(); again(); }, 'change');
    q('[data-imdrop]', () => { S.draft = null; S.dsel = []; S.area = null; again(); });
    q('[data-imgo]', () => { const r = PL.applyPlan(s, S.edit, S.draft, IM.buildingStats); if (!r.ok) { toast(r.why, 'bad'); return; } toast(`Umbau gestartet: ${r.changed.length} Änderungen, ${r.days} ${r.days === 1 ? 'Tag' : 'Tage'}.`, 'good'); api.buildSound?.(); S.draft = null; S.dsel = []; S.area = null; api.changed(); again(); });
    q('[data-imreset]', () => { const r = PL.resetPlan(s, S.edit); if (!r.ok) { toast(r.why, 'bad'); return; } S.draft = null; S.dsel = []; api.changed(); again(); });
    q('[data-imtpl]', () => { const t = PL.saveTemplate(s, o?.pname ?? `${B.street} ${B.nr}`, PL.captureRoles(B, S.draft ?? PL.planOf(s, B, o))); toast(`Vorlage „${t.name}“ gespeichert.`, 'good'); api.save?.(); again(); });
    q('[data-imdetail]', (el) => api.select({ kind: 'immo', id: el.dataset.imdetail }, true));
    q('[data-imr]', (el) => { const [r, f] = el.dataset.imr.split(':'); S.roles[r] ??= {}; if (el.value === '') delete S.roles[r][f]; else S.roles[r][f] = f === 'c' ? +el.value : el.value; if (!Object.keys(S.roles[r]).length) delete S.roles[r]; again(); }, 'change');
    q('[data-imrclr]', () => { S.roles = {}; again(); });
    q('[data-imblk]', (el) => { S.sel = [...new Set([...S.sel, ...PL.blockIds(s, +el.dataset.imblk)])]; again(); });
    q('[data-imbgo]', () => { const r = PL.bulkApply(s, S.sel, S.roles, IM.buildingStats); if (!r.ok) { toast(r.why, 'bad'); return; } toast(`${r.n} Häuser werden umgebaut${r.skippedFloors ? ` (${r.skippedFloors} Etagen blieben, weil Umbauten fehlen)` : ''}.`, 'good'); api.buildSound?.(); api.changed(); again(); });
    q('[data-imtload]', (el) => { const t = (IM.immoOf(s).tpl ?? []).find((x) => x.id === el.dataset.imtload); if (!t) return; S.roles = JSON.parse(JSON.stringify(t.roles)); if (!S.bulk) { if (S.edit && !S.sel.includes(S.edit)) S.sel = [S.edit]; S.bulk = true; S.edit = null; } S.tpl = false; again(); });
    q('[data-imtdel]', (el) => { PL.deleteTemplate(s, el.dataset.imtdel); api.save?.(); again(); });
    q('[data-imtname]', (el) => { S.tname = el.value; }, 'input');
    q('[data-imtsave]', () => { const t = PL.saveTemplate(s, S.tname, JSON.parse(JSON.stringify(S.roles))); S.tname = ''; toast(`Vorlage „${t.name}“ gespeichert.`, 'good'); api.save?.(); again(); });
  }
  return { render, bind, open, state: S, busyInput: () => S.edit || S.q };
}
