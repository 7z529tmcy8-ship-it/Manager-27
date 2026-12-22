// Welt 10 Terra Grande: Großprojekte (Phase 3). Jedes Projekt wächst über seine Stufen mit neuen Gebäudeflügeln
// und Anlagen. Alle Maße in Metern, Plankoordinaten wie im Masterplan (Spiel = Plan + TERRA_OFF).
import * as THREE from '../../vendor/three.module.min.js';
import { VB } from './voxel.js';
import * as M from './models.js';
import { heightAt } from './map.js';
import { TERRA_OFF, terraWaterY } from './terra.js';
import { SITES, GP_SITES, GP_ZONES } from './terraplan.js';
import { wildFill } from './terranature.js';
import { GP, GP_COLORS } from '../sim/data.js';
import { buildJadeThai, jadeThaiDynamic } from './gp_jadethai.js';
import { buildFlughafen, flughafenDynamic } from './gp_flughafen.js';
import { buildLuxus, luxusDynamic } from './gp_luxus.js';
import { buildSafari, safariDynamic } from './gp_safari.js';
import { buildPark, parkDynamic } from './gp_park.js';
import { buildDamm, dammDynamic } from './gp_damm.js';
import { buildWinter, winterDynamic } from './gp_winter.js';
import { buildBaum, baumDynamic } from './gp_baum.js';
import { buildJade, jadeDynamic } from './gp_jade.js';

const O = TERRA_OFF;
/** Mittelpunkt eines Projekts in Spielkoordinaten (für Kamera-Flug) */
export function gpCenter(id) { if (id === 'jadepalast') return { x: -50, z: 186 }; const r = GP_SITES[id]?.focus ?? SITES[id]?.r; if (!r) return null; return r.length === 2 ? { x: r[0] + O.x, z: r[1] + O.z } : { x: (r[0] + r[2]) / 2 + O.x, z: (r[1] + r[3]) / 2 + O.z }; }

/** Werkzeug für Plankoordinaten: alle Quader in Metern, y relativ zur Geländehöhe oder absolut */
export function planKit(b, OFF = O) {
  const O = OFF;
  const K = {
    b,
    G: (px, pz) => [px + O.x, pz + O.z],
    ground: (px, pz) => heightAt(px + O.x, pz + O.z),
    sea: (px, pz) => terraWaterY(px + O.x, pz + O.z),
    /** Quader: Mitte px/pz, Unterkante y (absolut) */
    box: (px, y, pz, w, h, d, c, m = 'm', opt) => { b.boxM(px + O.x, y, pz + O.z, w, h, d, c, m, opt); },
    /** Modell aus models.js (Voxel-Einheiten) an einen Planpunkt stellen */
    model: (px, pz, rot, fn, y) => { const gx = px + O.x, gz = pz + O.z; b.at(gx, y ?? heightAt(gx, gz), gz, rot); fn(b); b.at(0, 0, 0, 0); },
    /** lokales Koordinatensystem in Metern (Drehung um y) für Gebäude */
    local: (px, y, pz, rot, fn) => { const gx = px + O.x, gz = pz + O.z; b.at(gx, y, gz, rot, 1); fn(b); b.at(0, 0, 0, 0); },
  };
  return K;
}

const BUILD = { luxusinsel: buildLuxus, safari: buildSafari, freizeitpark: buildPark, staudamm: buildDamm, winterresort: buildWinter, baumhaus: buildBaum, jade: buildJade, jadepalast: buildJadeThai, flughafen: buildFlughafen };
const DYN = { luxusinsel: luxusDynamic, safari: safariDynamic, freizeitpark: parkDynamic, staudamm: dammDynamic, winterresort: winterDynamic, baumhaus: baumDynamic, jade: jadeDynamic, jadepalast: jadeThaiDynamic, flughafen: flughafenDynamic };

/** Statische Geometrie eines Projekts in Stufe L (0 = nichts) */
export function buildGPStatic(id, L, s) {
  const b = new VB();
  if (!L) return b;
  const col = { fassade: GP_COLORS.fassade[s?.gpCol?.fassade ?? 0][1], dach: GP_COLORS.dach[s?.gpCol?.dach ?? 0][1], pool: GP_COLORS.pool[s?.gpCol?.pool ?? 0][1] };
  BUILD[id]?.(planKit(b, GP[id]?.world != null ? { x: 0, z: 0 } : O), L, col);
  return b;
}
/** Noch nicht gebaut: die reservierte Fläche zeigt die Natur ihrer Landschaft statt einer kahlen Fläche */
const WILD_SITES = { winterresort: ['winterresort', 'winterdorf'] };
export function buildGPWild(id) {
  const b = new VB(); if (GP[id]?.world != null) return b;
  const sites = (WILD_SITES[id] ?? [id]).map((k) => SITES[k]?.r).filter(Boolean);
  const own = (r) => sites.some((q) => r[0] < q[2] + 4 && r[2] > q[0] - 4 && r[1] < q[3] + 4 && r[3] > q[1] - 4);
  // Luxusinsel, Safari und Staudamm: die Landschaft dort ist schon bewachsen, nur die Bauzonen fehlen
  const rects = ['luxusinsel', 'safari', 'staudamm'].includes(id) ? GP_ZONES.filter(own) : [...sites, ...GP_ZONES.filter(own)];
  wildFill(b, rects, id.length);
  return b;
}
/** Bewegte Teile (Riesenrad, Gondeln, Tiere, Wasserfall …) */
export function buildGPDynamic(id, L, mats) {
  const group = new THREE.Group();
  if (!L || !DYN[id]) return { group, tick() {} };
  return DYN[id](L, mats, group) ?? { group, tick() {} };
}
export { THREE, VB, M };
