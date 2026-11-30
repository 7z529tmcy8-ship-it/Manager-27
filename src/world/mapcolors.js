// Farben für die Draufsicht (2D-Karte) – gleich im Browser und im Werkzeug.
import { BIOMES } from './biomes.js';
import { T } from './tiles.js';
import { rgb } from './models.js';

const FIX = {
  [T.SANDBANK]: [236, 220, 160], [T.RIFF]: [255, 120, 140], [T.STROM]: [235, 255, 255], [T.SCHILF]: [140, 170, 70],
  [T.STRAND]: [240, 220, 150], [T.FELS]: [120, 120, 130], [T.KAI]: [160, 165, 175], [T.STEG]: [150, 100, 55],
  [T.MATSCH]: [85, 110, 55], [T.STRASSE]: [70, 70, 78],
};
const to255 = (c) => c.map((v) => Math.round(v * 255));
const P = BIOMES.map((b) => ({ land: to255(rgb(b.land[0])), shallow: to255(rgb(b.shallow)), deep: to255(rgb(b.deep)) }));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function mapColor(t) {
  if (t.bridge) return [210, 70, 50];
  if (FIX[t.t]) return FIX[t.t];
  const p = P[t.dom];
  if (t.t === T.UFER) return mix(p.land, [40, 60, 30], Math.min(0.5, (t.h - 0.5) / 4));
  return mix(p.shallow, p.deep, Math.min(1, t.depth * 1.6));
}
