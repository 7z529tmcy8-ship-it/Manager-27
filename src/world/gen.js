// Weltgenerator: alles aus dem Seed, Kachel für Kachel, in Chunks zu 16 × 16 Kacheln.
// Aufbau:
//  1. Landschafts-Gewichte (Biome) aus zwei sehr groben Rauschfeldern → weiche Übergänge.
//  2. Jede Landschaft hat eine „Land-Funktion“ L (> 0 = Land). Die Welt-L ist die gewichtete Mischung.
//  3. Zwei Fluss-Netze (Höhenlinien von Rauschen) laufen durch alles Land und verbinden Seen, Kanäle und Meer.
//  4. Aus L, Tiefe und Zusatz-Rauschen entstehen die Kacheltypen; danach Stege, Brücken, Deko.

import { fbm, hash2 } from '../rng.js';
import { BIOMES, BIOME_INDEX, MAPS } from './biomes.js';
import { CHUNK, T, isWater } from './tiles.js';

const NB = BIOMES.length;
// Lage der Landschaften im Raum der zwei Grob-Rauschfelder (A = Festland-Anteil, B = Vielfalt)
const CENTERS = [
  [-0.3, 0.0],   // meer
  [0.22, 0.0],   // fluss
  [-0.1, 0.34],  // hafen
  [0.06, -0.3],  // mangroven
  [0.3, 0.3],    // seen
  [9, 9],        // dschungel (nie in „Gemischt“)
];
const SIG2 = [0.02, 0.022, 0.01, 0.016, 0.018, 0.02];

export function createWorld(seed, mapId = 'gemischt') {
  const map = MAPS.find((m) => m.id === mapId) ?? MAPS[0];
  const only = map.only ? BIOME_INDEX[map.only] : -1;
  const s = seed >>> 0;
  const cache = new Map();
  const CACHE_MAX = 600;

  /** Biom-Gewichte (Summe 1) */
  function weights(x, z, out) {
    if (only >= 0) { for (let i = 0; i < NB; i++) out[i] = i === only ? 1 : 0; return out; }
    const A = fbm(x / 170, z / 170, s + 1, 3), B = fbm(x / 150, z / 150, s + 2, 3);
    let sum = 0;
    for (let i = 0; i < NB; i++) {
      const dx = A - CENTERS[i][0], dz = B - CENTERS[i][1];
      const w = Math.exp(-(dx * dx + dz * dz) / SIG2[i]);
      out[i] = w; sum += w;
    }
    for (let i = 0; i < NB; i++) out[i] /= sum || 1;
    return out;
  }

  const riverN1 = (x, z) => fbm(x / 90, z / 90, s + 11, 3);
  const riverN2 = (x, z) => fbm(x / 130, z / 130, s + 12, 3);
  const roadN = (x, z) => fbm(x / 150, z / 150, s + 61, 2);

  /** Land-Funktion je Landschaft */
  function landOf(i, x, z, R, wHafen) {
    switch (i) {
      case 0: { // Meer mit Inseln
        const I = fbm(x / 45, z / 45, s + 21, 4);
        return (I - 0.2) * 3;
      }
      case 1: return Math.min(0.8, R); // Flüsse
      case 2: { // Hafen: rechteckige Becken (Blöcke des Kanalrasters) und gerade Kanäle – nur im Kern
        const core = wHafen > 0.55;
        // Im Kern: ganze Blöcke des Kanalrasters (22 × 30 Kacheln) sind entweder Kai oder Becken
        const qx = core ? Math.floor(x / 22) * 22 + 11 : x, qz = core ? Math.floor(z / 30) * 30 + 15 : z;
        const H = fbm(qx / 120, qz / 120, s + 51, 2);
        let canal = 1;
        if (core) {
          const mx = ((x % 44) + 44) % 44, mz = ((z % 60) + 60) % 60;
          if (mx < 5 || mz < 6) canal = -0.3;
        }
        return Math.min(0.6, (H + 0.06) * 5, canal, core ? 1 : R);
      }
      case 3: { // Mangroven: viele schmale Kanäle
        const c1 = fbm(x / 28, z / 28, s + 41, 3), c2 = fbm(x / 36, z / 36, s + 42, 3);
        const M = Math.min(Math.abs(c1) - 0.065, Math.abs(c2) - 0.065) * 6;
        return Math.min(0.5, M, R);
      }
      case 5: { // Dschungelstrom: breite, verzweigte Urwaldflüsse (zwei große Netze + schmalere Seitenarme)
        const a = fbm(x / 170, z / 170, s + 61, 3), b2 = fbm(x / 230, z / 230, s + 62, 3), c3 = fbm(x / 110, z / 110, s + 64, 3);
        return Math.min(0.8, (Math.abs(a) - 0.095) * 7, (Math.abs(b2) - 0.075) * 7, (Math.abs(c3) - 0.05) * 8);
      }
      default: { // Seen, durch Flüsse verbunden
        const lake = fbm(x / 70, z / 70, s + 31, 3);
        return Math.min(0.8, (0.07 - lake) * 4, R);
      }
    }
  }

  const wTmp = new Float32Array(NB);
  /** Grundwerte ohne Nachbarn: L, dominante Landschaft */
  function base(x, z, w = wTmp) {
    weights(x, z, w);
    const n1 = riverN1(x, z), n2 = riverN2(x, z);
    const R = Math.min(Math.abs(n1) - 0.042, Math.abs(n2) - 0.034) * 8;
    let L = 0, dom = 0;
    for (let i = 0; i < NB; i++) {
      if (w[i] < 0.002) continue;
      L += w[i] * landOf(i, x, z, R, w[2]);
      if (w[i] > w[dom]) dom = i;
    }
    return { L, dom, n1, n2 };
  }
  const isLandBase = (x, z) => base(x, z).L > 0;
  /** Schmales Wasser: in x- oder z-Richtung auf beiden Seiten Land innerhalb von 7 Kacheln (für Brücken) */
  function narrow(x, z) {
    const side = (dx, dz) => { for (let k = 1; k <= 7; k++) if (isLandBase(x + dx * k, z + dz * k)) return true; return false; };
    return (side(1, 0) && side(-1, 0)) || (side(0, 1) && side(0, -1));
  }

  /** Einen Chunk berechnen: Kacheltyp, Höhe, Tiefe, Landschaft, Gewichte, Strömung, Brücke, Deko */
  function buildChunk(cx, cz) {
    const N = CHUNK * CHUNK;
    const c = {
      cx, cz,
      type: new Uint8Array(N), h: new Float32Array(N), depth: new Float32Array(N),
      dom: new Uint8Array(N), w: new Float32Array(N * NB), flow: new Float32Array(N * 2), bridge: new Uint8Array(N),
      deco: [],
    };
    const w = new Float32Array(NB);
    for (let lz = 0; lz < CHUNK; lz++) {
      for (let lx = 0; lx < CHUNK; lx++) {
        const x = cx * CHUNK + lx, z = cz * CHUNK + lz, k = lz * CHUNK + lx;
        const b = base(x, z, w);
        c.w.set(w, k * NB);
        c.dom[k] = b.dom;
        const { type, h, depth } = classify(x, z, b, w);
        c.type[k] = type; c.h[k] = h; c.depth[k] = depth;
        if (type === T.STROM) {
          // Strömung entlang der Fluss-Linie (senkrecht zum Anstieg des Rauschens)
          const e = 0.5;
          const gx = (riverN1(x + e, z) - riverN1(x - e, z)), gz = (riverN1(x, z + e) - riverN1(x, z - e));
          const len = Math.hypot(gx, gz) || 1;
          c.flow[k * 2] = -gz / len; c.flow[k * 2 + 1] = gx / len;
        }
        // Brücke: Straßen-Linie kreuzt schmales Wasser
        if (isWater(type) && (b.dom === 1 || b.dom === 4) && Math.abs(roadN(x, z)) < 0.012 && narrow(x, z)) c.bridge[k] = 1;
      }
    }
    decorate(c);
    return c;
  }

  function classify(x, z, b, w) {
    const { L, dom } = b;
    if (L > 0) {
      if (dom === 2 && w[2] > 0.45) return { type: T.KAI, h: 1.5, depth: 0 };
      if (dom === 3) return { type: T.MATSCH, h: 0.3 + Math.min(0.3, L), depth: 0 };
      if (dom === 5) return L < 0.05 ? { type: T.STRAND, h: 0.35, depth: 0 } : { type: T.UFER, h: Math.round((0.6 + L * 1.2 + Math.max(0, fbm(x / 25, z / 25, s + 63, 2)) * 1.2) * 4) / 4, depth: 0 };
      if (dom !== 0 && Math.abs(roadN(x, z)) < 0.012 && L > 0.05) return { type: T.STRASSE, h: 0.75, depth: 0 };
      if (L < 0.06) return { type: T.STRAND, h: 0.3, depth: 0 };
      if (L > 0.38 && fbm(x / 18, z / 18, s + 91, 2) > 0.42) return { type: T.FELS, h: 2 + Math.round(hash2(x, z, s + 92) * 4) * 0.5 + (L - 0.25) * 4, depth: 0 };
      const hill = fbm(x / 30, z / 30, s + 93, 2);
      const h = 0.5 + Math.max(0, L - 0.06) * 2.2 + Math.max(0, hill) * 1.6;
      return { type: T.UFER, h: Math.round(h * 4) / 4, depth: 0 };
    }
    // Hafenbecken gleichmäßig tief (sonst sieht man die Raster-Blöcke in der Wasserfarbe)
    const D = dom === 2 && w[2] > 0.55 ? 0.5 : Math.min(1, -L);
    // Dschungelstrom: freies Wasser ohne Hindernisse (kein Flachwasser, keine Sandbänke, kein Schilf)
    if (dom === 5) return { type: D > 0.4 ? T.TIEF : T.WASSER, h: 0, depth: Math.min(1, 0.08 + D * 0.55) };
    // Stege im Hafen (Richtung +z ins Becken) und kleine Badestege an Seen
    if (dom === 2 && ((x % 12) + 12) % 12 === 0 && !isLandBase(x, z + 7)) {
      // Steg nur in große Becken (nicht in Kanäle): dahinter noch mindestens 7 Kacheln Wasser
      for (let k = 1; k <= 5; k++) if (isLandBase(x, z - k)) return { type: T.STEG, h: 1.0, depth: D };
    }
    if (dom === 4 && D < 0.25 && ((x % 9) + 9) % 9 === 0 && hash2(Math.floor(x / 9), Math.floor(z / 30), s + 95) < 0.35) {
      for (let k = 1; k <= 2; k++) if (isLandBase(x, z - k)) return { type: T.STEG, h: 0.55, depth: D };
    }
    if (dom === 0) {
      if (D > 0.25 && hash2(x, z, s + 73) < 0.003) return { type: T.FELS, h: 1.4 + hash2(x, z, s + 74) * 1.5, depth: D };
      if (D > 0.15 && fbm(x / 22, z / 22, s + 71, 3) > 0.36) return { type: T.SANDBANK, h: 0, depth: 0.04 };
      if (D < 0.35 && fbm(x / 10, z / 10, s + 72, 2) > 0.3) return { type: T.RIFF, h: 0, depth: 0.12 };
    }
    if (dom === 1 && D > 0.08 && fbm(x / 35, z / 35, s + 81, 2) > 0.26) return { type: T.STROM, h: 0, depth: Math.max(0.2, D * 0.7) };
    if ((dom === 3 && D < 0.16 && hash2(x, z, s + 75) < 0.55) || (dom === 4 && D < 0.07 && hash2(x, z, s + 76) < 0.45)) return { type: T.SCHILF, h: 0, depth: D };
    if (D < 0.07) return { type: T.FLACH, h: 0, depth: D };
    if (D > 0.45) return { type: T.TIEF, h: 0, depth: D };
    return { type: T.WASSER, h: 0, depth: D };
  }

  // ---------- Deko (nur Daten; gezeichnet wird in deco.js) ----------
  // kind: tree, pine, palm, mangrove, reeds, rock, container, crane, bollard, lamp, shed, lighthouse, buoy, fishboat, gull-spot
  // fixed = feste Hindernisse, breakable = zerbrechlich (fliegt später als Trümmer weg)
  function decorate(c) {
    const at = (lx, lz) => c.type[lz * CHUNK + lx];
    const nearWater = (x, z) => {
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isWater(tileType(x + dx, z + dz))) return true;
      return false;
    };
    let light = null, lightScore = -1;
    const nearLand = (x, z) => { for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!isWater(tileType(x + dx, z + dz))) return true; return false; };
    /** Wasser-Richtung von einer Landkachel aus (für Bäume, die sich übers Wasser neigen) */
    const waterDir = (x, z) => { for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isWater(tileType(x + dx, z + dz))) return Math.atan2(dx, dz); return null; };
    /** Urwald: Ufer mit überhängenden Bäumen, Lianen und Wurzeln; dahinter Stockwerke aus Riesen, Kronen, Palmen, Farnen, Büschen, Blüten */
    function jungle(x, z, add, r, r2, solid) {
      const v = Math.floor(hash2(x, z, s + 204) * 4);
      const wd = waterDir(x, z);
      if (wd !== null) {
        if (r < 0.32 && solid) add('leaner', { rot: wd + (r2 - 0.5) * 0.6, v, s: 0.85 + r2 * 0.4 });
        else if (r < 0.55) add('roots', { rot: wd });
        else if (r < 0.62 && !solid) add('log', { rot: wd + Math.PI / 2 + (r2 - 0.5) });
        else if (r < 0.8) add('farn', { s: 0.8 + r2 * 0.5 });
        return;
      }
      if (!solid) { if (r < 0.2) add('farn'); else if (r < 0.26) add('log'); return; }
      if (r < 0.07) add('kapok', { s: 1 + r2 * 0.5 });
      else if (r < 0.36) add('jtree', { v, s: 0.8 + r2 * 0.5 });
      else if (r < 0.43) add('palm', { s: 0.9 + r2 * 0.4 });
      else if (r < 0.58) add('busch', { v, s: 0.7 + r2 * 0.6 });
      else if (r < 0.7) add('farn', { s: 0.7 + r2 * 0.6 });
      else if (r < 0.74) add('blume', { v });
    }
    for (let lz = 0; lz < CHUNK; lz++) {
      for (let lx = 0; lx < CHUNK; lx++) {
        const k = lz * CHUNK + lx, x = c.cx * CHUNK + lx, z = c.cz * CHUNK + lz;
        const t = at(lx, lz), dom = c.dom[k], r = hash2(x, z, s + 200), r2 = hash2(x, z, s + 201);
        const px = x + 0.2 + r2 * 0.6, pz = z + 0.2 + hash2(x, z, s + 202) * 0.6;
        const y = c.h[k];
        const add = (kind, extra = {}) => c.deco.push({ kind, x: px, z: pz, y, rot: r2 * Math.PI * 2, s: 0.8 + r * 0.4, ...extra });
        if (t === T.UFER) {
          if (dom === 5) { jungle(x, z, add, r, r2, true); continue; }
          if (dom === 0) { if (r < 0.09) add('palm'); }
          else if (r < (dom === 4 ? 0.16 : 0.12)) add(r2 < 0.35 ? 'pine' : 'tree');
          if ((dom === 0 || dom === 2) && nearWater(x, z) && r > lightScore) { lightScore = r; light = { x: x + 0.5, z: z + 0.5, y }; }
        } else if (t === T.STRAND && dom === 5) {
          jungle(x, z, add, r, r2, false);
        } else if (dom === 5 && isWater(t)) {
          // Seerosen am Ufersaum (nur Deko, kein Hindernis)
          if (r < 0.14 && nearLand(x, z)) add('lily', { y: 0.12, v: Math.floor(r2 * 9), rot: r2 * 6 });
        } else if (t === T.STRAND && dom === 0) {
          if ((dom === 0) && nearWater(x, z) && r * 0.9 > lightScore) { lightScore = r * 0.9; light = { x: x + 0.5, z: z + 0.5, y }; }
          if (r < 0.03) add('palm');
        } else if (t === T.MATSCH) {
          if (r < 0.4) add('mangrove');
        } else if (t === T.KAI) {
          const edge = nearWater(x, z);
          if (edge) {
            if (r < 0.025) add('crane', { x: x + 0.5, z: z + 0.5, rot: 0 });
            else if (r < 0.3) add('bollard');
            else if (r < 0.36) add('lamp');
          } else if (r < 0.1) add('container', { stack: 1 + Math.floor(r2 * 3), rot: (r2 > 0.5 ? 0 : 0.5) * Math.PI, color: Math.floor(hash2(x, z, s + 203) * 6) });
          else if (r < 0.12) add('shed', { x: x + 0.5, z: z + 0.5, rot: 0 });
          if (edge && r > lightScore) { lightScore = r * 0.8; light = { x: x + 0.5, z: z + 0.5, y }; }
        } else if (t === T.FELS) {
          if (r < 0.5) add('rock', { fixed: true });
        } else if (t === T.SCHILF) {
          if (dom === 3 && r < 0.18) add('mangrove', { y: 0, fixed: true });
          else add('reeds', { y: 0, breakable: true });
        } else if (isWater(t) && !c.bridge[k]) {
          if (dom === 0 && c.depth[k] > 0.12 && c.depth[k] < 0.5 && r < 0.006) add('buoy', { y: 0, color: r2 < 0.5 ? 0 : 1, breakable: true });
          else if ((dom === 0 || dom === 2 || dom === 1) && c.depth[k] > 0.25 && r > 0.997) add('fishboat', { y: 0, breakable: true });
        }
      }
    }
    // Leuchtturm: höchstens einer pro Chunk, an der Küste von Meer oder Hafen
    if (light && hash2(c.cx, c.cz, s + 300) < 0.3) c.deco.push({ kind: 'lighthouse', x: light.x, z: light.z, y: light.y, rot: 0, s: 1, fixed: true });
  }

  function chunk(cx, cz) {
    const key = `${cx},${cz}`;
    let c = cache.get(key);
    if (c) { cache.delete(key); cache.set(key, c); return c; }
    c = buildChunk(cx, cz);
    cache.set(key, c);
    if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
    return c;
  }

  /** Nur Kacheltyp – für Nachbarabfragen über Chunk-Grenzen ohne Deko-Rekursion */
  const lite = new Map();
  function tileType(x, z) {
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
    const key = `${cx},${cz}`;
    const full = cache.get(key);
    if (full) return full.type[(z - cz * CHUNK) * CHUNK + (x - cx * CHUNK)];
    let arr = lite.get(key);
    if (!arr) {
      arr = new Uint8Array(CHUNK * CHUNK);
      const w = new Float32Array(NB);
      for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
        const xx = cx * CHUNK + lx, zz = cz * CHUNK + lz;
        arr[lz * CHUNK + lx] = classify(xx, zz, base(xx, zz, w), w).type;
      }
      lite.set(key, arr);
      if (lite.size > CACHE_MAX) lite.delete(lite.keys().next().value);
    }
    return arr[(z - cz * CHUNK) * CHUNK + (x - cx * CHUNK)];
  }

  /** Volle Kachel-Info (für Anzeige, Tests und später die Physik) */
  function tile(x, z) {
    x = Math.floor(x); z = Math.floor(z);
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
    const c = chunk(cx, cz), k = (z - cz * CHUNK) * CHUNK + (x - cx * CHUNK);
    return {
      t: c.type[k], h: c.h[k], depth: c.depth[k], dom: c.dom[k],
      w: Array.from(c.w.subarray(k * NB, k * NB + NB)),
      flow: c.type[k] === T.STROM ? [c.flow[k * 2], c.flow[k * 2 + 1]] : null,
      bridge: !!c.bridge[k],
    };
  }

  /** Wie viel Wasser ist von hier aus zusammenhängend erreichbar (höchstens 2500 Kacheln gezählt, Umkreis 120)? */
  function reach(sx, sz, limit = 2500, R = 120) {
    const seen = new Set([sx * 100003 + sz]), q = [[sx, sz]];
    while (q.length && seen.size < limit) {
      const [x, z] = q.pop();
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz, k = nx * 100003 + nz;
        if (seen.has(k) || Math.abs(nx - sx) > R || Math.abs(nz - sz) > R || !isWater(tileType(nx, nz))) continue;
        seen.add(k); q.push([nx, nz]);
      }
    }
    return seen.size;
  }

  /** Startpunkt: offenes Wasser nahe am Ursprung (Spirale nach außen), mit genug befahrbarem Wasser drumherum */
  function findSpawn(cx = 0, cz = 0, wantBiome = -1, coast = false) {
    for (let r = 0; r < 600; r += 3) {
      const steps = Math.max(1, Math.round(r * 0.8));
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const x = Math.round(cx + Math.cos(a) * r), z = Math.round(cz + Math.sin(a) * r);
        const t = tile(x, z);
        if (wantBiome >= 0 && (t.dom !== wantBiome || t.w[wantBiome] < 0.7)) continue;
        if (!(t.t === T.WASSER || t.t === T.TIEF)) continue;
        let ok = true;
        for (let dz = -2; dz <= 2 && ok; dz++) for (let dx = -2; dx <= 2 && ok; dx++) if (!isWater(tileType(x + dx, z + dz))) ok = false;
        if (ok && coast) {
          // An der Küste: Land in höchstens 7 Kacheln Entfernung (damit es etwas zu sehen gibt)
          ok = false;
          for (let k = 3; k <= 7 && !ok; k++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!isWater(tileType(x + dx * k, z + dz * k))) { ok = true; break; }
        }
        if (ok && reach(x, z) < 2500) ok = false;
        // Kein Fischerboot / keine Boje direkt am Startplatz (dort schwimmt später das eigene Boot)
        if (ok) {
          for (let dz = -1; dz <= 1 && ok; dz++) for (let dx = -1; dx <= 1 && ok; dx++) {
            const c = chunk(Math.floor(x / CHUNK) + dx, Math.floor(z / CHUNK) + dz);
            if (c.deco.some((d) => (d.kind === 'fishboat' || d.kind === 'buoy') && Math.hypot(d.x - x, d.z - z) < 7)) ok = false;
          }
        }
        if (ok) return { x: x + 0.5, z: z + 0.5 };
      }
    }
    return { x: cx + 0.5, z: cz + 0.5 };
  }

  return { seed: s, map, chunk, tile, tileType, base, weights, findSpawn };
}
