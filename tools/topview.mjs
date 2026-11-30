// Draufsicht der Welt als PNG (ohne Zusatzpakete): node tools/topview.mjs [seed] [karte] [größe] [mitteX] [mitteZ] [datei]
// Farben je Kacheltyp, Landschafts-Farbe gemischt. Ein Pixel = eine Kachel (4 m).
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { createWorld } from '../src/world/gen.js';
import { mapColor } from '../src/world/mapcolors.js';

const [seedArg = '7', mapId = 'gemischt', sizeArg = '512', cxArg = '0', czArg = '0', out = 'topview.png'] = process.argv.slice(2);
const size = Number(sizeArg), cx = Number(cxArg), cz = Number(czArg);
const world = createWorld(Number(seedArg), mapId);

const px = Buffer.alloc(size * size * 3);
const t0 = performance.now();
for (let j = 0; j < size; j++) {
  for (let i = 0; i < size; i++) {
    const x = cx - size / 2 + i, z = cz - size / 2 + j;
    px.set(mapColor(world.tile(x, z)).map(Math.round), (j * size + i) * 3);
  }
}
const ms = performance.now() - t0;
// Rahmen um Chunks (jede 16. Linie leicht abdunkeln) weglassen – Bild bleibt sauber
function png(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
writeFileSync(out, png(size, size, px));
console.log(`${out}: ${size}×${size} Kacheln (${size * 4} m), ${ms.toFixed(0)} ms, ${(ms / ((size / 16) ** 2)).toFixed(2)} ms pro Chunk`);
