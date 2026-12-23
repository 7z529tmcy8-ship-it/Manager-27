// Welt 12 „Festival Empire“: Baumodus. Unten eine kompakte Leiste mit Kategorien und Bauteilen,
// Antippen auf der Karte setzt die Vorschau (grün = passt, rot = geht nicht, mit Grund), Drehen, Bauen, Abbrechen.
// Antippen eines gebauten Teils: Verschieben, Drehen, Kopieren, Farbe, Schriftzug, Bühnenteile, Verkaufen. Rückgängig oben.
import * as FE from '../sim/festival.js';
import { FEST } from '../world/paris.js';
import { icon } from './icons.js';

const fmt = (n) => Math.round(n).toLocaleString('de-DE');
const short = (n) => { const a = Math.abs(n); return a >= 1e6 ? `${(n / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Mio` : a >= 1e4 ? `${Math.round(n / 1e3)} Tsd` : fmt(n); };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const CAT_ICON = { buehne: 'star', technik: 'gear', vip: 'gem', gastro: 'cafe', infra: 'stand', deko: 'leaf', boden: 'house' };
const PART_NAME = { led: 'LED-Wände', wings: 'Seitenflügel', runway: 'Laufsteg', rig: 'Lichttechnik', backstage: 'Backstage' };
const buzz = (ms = 12) => { try { navigator.vibrate?.(ms); } catch { /* egal */ } };

export function createFestBuild(api) {
  const root = document.createElement('div'); root.id = 'festbuild'; root.className = 'hidden';
  document.getElementById('app').appendChild(root);
  let on = false, cat = 'buehne', mode = null;   // mode: { m: 'place'|'move'|'sel', ... }
  const F = () => FE.festOf(api.s);

  function open() { on = true; root.classList.remove('hidden'); api.fest.setGrid(api.s, true); api.flyXZ(F().lots.includes('west') ? 195 : 236, 257, 120); render(); }
  function close() { on = false; mode = null; root.classList.add('hidden'); api.fest.setGrid(api.s, false); api.fest.setGhost(api.s, null); api.fest.setSelected(api.s, null); }
  const cur = () => (mode?.m === 'sel' || mode?.m === 'move' ? F().items.find((o) => o.id === mode.id) : null);
  function preview() {
    const s = api.s;
    if (mode?.m === 'place' || mode?.m === 'move') {
      const it = { k: mode.k, x: mode.x, z: mode.z, r: mode.r, c: mode.c, t: mode.t, parts: mode.parts ?? {}, id: mode.id ?? -1 };
      mode.chk = FE.canPlace(s, it, mode.m === 'move' ? mode.id : null); api.fest.setGhost(s, it, mode.chk.ok); api.fest.setSelected(s, null);
    } else { api.fest.setGhost(s, null); api.fest.setSelected(s, cur()); }
  }
  /** Mitte des Bildschirms als Startpunkt für die Vorschau */
  function startPlace(k) {
    const D = FE.FEST_ITEMS[k], p = api.groundAt(innerWidth / 2, innerHeight * 0.42) ?? { x: 238, z: 256 };
    const L = F().lots.includes('west') ? [FEST.r[0] + 2, FEST.r[1] + 2, FEST.r[2] - 2, FEST.r[3] - 2] : [FEST.lots.ost.r[0] + 2, FEST.r[1] + 2, FEST.r[2] - 2, FEST.r[3] - 2];
    const x = Math.max(L[0] + D.w / 2, Math.min(L[2] - D.w / 2, p.x)), z = Math.max(L[1] + D.d / 2, Math.min(L[3] - D.d / 2, p.z));
    const [sx, sz] = FE.snap(k, x, z, 0); mode = { m: 'place', k, x: sx, z: sz, r: 0, c: D.color ?? null, t: D.label ? (F().brand?.name || 'FESTIVAL') : null };
    preview(); render();
  }
  /** Tippen auf die Karte im Baumodus */
  let showPresets = false, armed = null;
  function tap(cx, cy) {
    if (!on) return false;
    const p = api.groundAt(cx, cy); if (!p) return true;
    if (mode?.m === 'place' || mode?.m === 'move') { const [sx, sz] = FE.snap(mode.k, p.x, p.z, mode.r); mode.x = sx; mode.z = sz; buzz(6); preview(); render(); return true; }
    const hit = [...F().items].reverse().filter((o) => { const f = FE.footprint(o); return p.x > f[0] && p.x < f[2] && p.z > f[1] && p.z < f[3]; }).sort((a, b) => (FE.FEST_ITEMS[a.k].floor ? 1 : 0) - (FE.FEST_ITEMS[b.k].floor ? 1 : 0) || (FE.FEST_ITEMS[b.k].top ? 1 : 0) - (FE.FEST_ITEMS[a.k].top ? 1 : 0))[0];
    mode = hit ? { m: 'sel', id: hit.id } : null; preview(); render(); return true;
  }
  const done = (r, ok) => { if (r && !r.ok && r.why) { api.toast(r.why, 'bad'); buzz(30); } else if (r?.ok) { ok?.(); api.changed(); } preview(); render(); };
  function act(a, arg) {
    const s = api.s, it = cur();
    if (a === 'cat') { cat = arg; mode = mode?.m === 'sel' ? null : mode; preview(); render(); return; }
    if (a === 'pick') return startPlace(arg);
    if (a === 'lot') return done(FE.buyLot(s, arg), () => { api.buildSound(); api.fest.setGrid(s, true); });
    if (a === 'preset') { const P = FE.FEST_PRESETS[arg]; if (F().items.length && armed !== arg) { armed = arg; render(); return; } armed = null; return done(FE.buildPreset(s, arg), () => { api.buildSound(); buzz(25); showPresets = false; api.toast(`${P.name} steht. Alles lässt sich jetzt einzeln verschieben.`, 'good'); }); }
    if (a === 'presets') { showPresets = !showPresets; armed = null; render(); return; }
    if (a === 'undo') return done(FE.undo(s), () => buzz(8));
    if (a === 'exit') { close(); return; }
    if (a === 'app') { close(); api.openApp(); return; }
    if (a === 'cancel') { mode = mode?.m === 'move' ? { m: 'sel', id: mode.id } : null; preview(); render(); return; }
    if (a === 'rot') { if (mode?.m === 'place' || mode?.m === 'move') { mode.r = (mode.r + 1) % 4; [mode.x, mode.z] = FE.snap(mode.k, mode.x, mode.z, mode.r); buzz(6); preview(); render(); } else if (it) done(FE.rotateItem(s, it.id), () => buzz(8)); return; }
    if (a === 'build' && mode?.m === 'place') {
      const r = FE.placeItem(s, mode.k, mode.x, mode.z, mode.r, { c: mode.c, t: mode.t, parts: mode.parts });
      return done(r, () => { api.buildSound(); buzz(15); api.fest.popIn(s, r.it); const f = FE.footprint(r.it), D = FE.FEST_ITEMS[mode.k]; if (!D.floor || true) { const w = f[2] - f[0]; mode.x += w; } });
    }
    if (a === 'build' && mode?.m === 'move') { const r = FE.moveItem(s, mode.id, mode.x, mode.z, mode.r); return done(r, () => { api.buildSound(); buzz(15); api.fest.popIn(s, r.it); mode = { m: 'sel', id: mode.id }; }); }
    if (!it) return;
    if (a === 'move') { mode = { m: 'move', id: it.id, k: it.k, x: it.x, z: it.z, r: it.r, c: it.c, t: it.t, parts: it.parts }; preview(); render(); return; }
    if (a === 'copy') return done(FE.copyItem(s, it.id), () => { api.buildSound(); buzz(12); });
    if (a === 'col') return done(FE.setItem(s, it.id, { c: +arg }));
    if (a === 'txt') { const t = prompt('Schriftzug', it.t ?? ''); if (t != null) done(FE.setItem(s, it.id, { t: t.trim().toUpperCase() || 'FESTIVAL' })); return; }
    if (a === 'var') return done(FE.setItem(s, it.id, { v: ((it.v ?? 0) + 1) % (FE.FEST_ITEMS[it.k].kinds?.length ?? 1) }));
    if (a === 'part') return done(FE.togglePart(s, it.id, arg), () => { api.buildSound(); buzz(12); });
    if (a === 'sell') return done(FE.sellItem(s, it.id), () => { mode = null; buzz(20); });
  }
  function render() {
    if (!on) return;
    const s = api.s, Fs = F(), back = FE.replaceValue(s), it = cur(), lots = Object.entries(FE.FEST_LOTS).filter(([k]) => !Fs.lots.includes(k));
    let bar = '';
    if (mode?.m === 'place' || mode?.m === 'move') {
      const D = FE.FEST_ITEMS[mode.k], ok = mode.chk?.ok;
      bar = `<div class="fb-bar"><div class="fb-info"><b>${D.name}</b><span class="${ok ? 'good' : 'bad'}">${ok ? (mode.m === 'move' ? 'Passt hier' : `Passt · ${short(FE.itemCost({ k: mode.k, parts: mode.parts }))} DH`) : esc(mode.chk?.why ?? '')}</span><small>Auf die Karte tippen, um das Teil zu setzen</small></div>
        ${D.color != null && mode.m === 'place' ? `<div class="fb-cols">${FE.FEST_COLORS.map((c, i) => `<button class="${mode.c === i ? 'on' : ''}" style="background:${hex(c)}" data-fpc="${i}"></button>`).join('')}</div>` : ''}
        <div class="fb-btns"><button data-fa="rot">${icon('gear', 18)}Drehen</button><button class="go" data-fa="build" ${ok ? '' : 'disabled'}>${mode.m === 'move' ? 'Hier abstellen' : 'Bauen'}</button><button data-fa="cancel">Abbrechen</button></div></div>`;
    } else if (it) {
      const D = FE.FEST_ITEMS[it.k];
      bar = `<div class="fb-bar"><div class="fb-info"><b>${D.name}</b><span>${esc(D.text)}</span></div>
        ${D.color != null ? `<div class="fb-cols">${FE.FEST_COLORS.map((c, i) => `<button class="${it.c === i ? 'on' : ''}" style="background:${hex(c)}" data-fa="col" data-arg="${i}"></button>`).join('')}</div>` : ''}
        ${D.parts ? `<div class="fb-parts">${Object.entries(D.parts).map(([p, c]) => `<button class="${it.parts?.[p] ? 'on' : ''}" data-fa="part" data-arg="${p}">${PART_NAME[p]}<small>${it.parts?.[p] ? 'eingebaut' : `${short(c)} DH`}</small></button>`).join('')}</div>` : ''}
        <div class="fb-btns"><button data-fa="move">Verschieben</button><button data-fa="rot">Drehen</button><button data-fa="copy">Kopieren</button>${D.label ? '<button data-fa="txt">Schriftzug</button>' : ''}${D.kinds ? `<button data-fa="var">${D.kinds[(it.v ?? 0) % D.kinds.length]}</button>` : ''}<button class="bad" data-fa="sell">Verkaufen +${short(FE.itemCost(it) * FE.SELL_BACK)}</button></div></div>`;
    }
    const items = Object.entries(FE.FEST_ITEMS).filter(([, D]) => D.cat === cat);
    root.innerHTML = `<div class="fb-head"><b>${icon('star', 18)} Festival bauen</b><span>${short(s.cash)} DH</span>${Fs.lots.length ? '<button data-fa="app">Konzerte</button>' : ''}${Fs.lots.includes('ost') && Fs.items.length ? `<button data-fa="presets" class="${showPresets ? 'on' : ''}">Vorlagen</button>` : ''}<button data-fa="undo" ${Fs.undo.length ? '' : 'disabled'}>Rückgängig</button><button data-fa="exit">Fertig</button></div>
      ${!Fs.lots.length || lots.length ? `<div class="fb-lots">${lots.map(([k, L]) => `<button data-fa="lot" data-arg="${k}" ${L.need && !Fs.lots.includes(L.need) ? 'disabled' : ''}><b>${L.name}</b><small>${short(L.price)} DH kaufen</small></button>`).join('')}</div>` : ''}
      ${Fs.lots.includes('ost') && !(mode?.m === 'place' || mode?.m === 'move') && (!Fs.items.length || showPresets) ? `<div class="fb-lots fb-presets">${FE.PRESET_ORDER.map((id) => { const P = FE.FEST_PRESETS[id], c = FE.presetCost(id), need = P.lots.some((k) => !Fs.lots.includes(k)); return `<button data-fa="preset" data-arg="${id}" ${need ? 'disabled' : ''} class="${s.cash + back < c ? 'poor' : ''}${armed === id ? ' armed' : ''}"><b>${P.name}</b><small>${need ? 'braucht Webereihof' : armed === id ? 'Nochmal tippen' : `${short(c)} DH`}</small></button>`; }).join('')}</div>${Fs.items.length ? `<p class="fb-note">Eine fertige Anlage ersetzt deine jetzige. Du bekommst ${short(back)} DH dafür zurück.</p>` : ''}` : ''}
      ${bar}
      ${Fs.lots.length && !(mode?.m === 'place' || mode?.m === 'move') ? `<div class="fb-cats">${Object.entries(FE.FEST_CATS).map(([k, n]) => `<button class="${k === cat ? 'on' : ''}" data-fa="cat" data-arg="${k}">${icon(CAT_ICON[k], 16)}${n}</button>`).join('')}</div>
      <div class="fb-items">${items.map(([k, D]) => `<button data-fa="pick" data-arg="${k}" ${s.cash < D.cost ? 'class="poor"' : ''}><b>${D.name}</b><small>${D.w}×${D.d} m · ${short(D.cost)}</small></button>`).join('')}</div>` : ''}`;
    root.querySelectorAll('[data-fa]').forEach((b) => b.addEventListener('click', () => act(b.dataset.fa, b.dataset.arg)));
    root.querySelectorAll('[data-fpc]').forEach((b) => b.addEventListener('click', () => { mode.c = +b.dataset.fpc; preview(); render(); }));
  }
  return { open, close, tap, render, get on() { return on; } };
}
