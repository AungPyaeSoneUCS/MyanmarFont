/**
 * Generate the PWA icons without any native image dependency.
 * Output: public/icons/*.png + public/apple-touch-icon.png
 *
 *   npm run icons
 */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ICONS_DIR = join(ROOT, "public", "icons");

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const chunk = (type, data) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
};

const makePng = (size, pixels) => {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // no filter
    pixels.copy(raw, rowStart + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
};

// Simple blocky "M" — a Myanmar Fonts mark that survives maskable cropping.
const GLYPH = [
  "1000001",
  "1100011",
  "1010101",
  "1001001",
  "1000001",
  "1000001",
  "1000001",
];

const drawIcon = (size) => {
  const pixels = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    pixels[i * 4] = 0;
    pixels[i * 4 + 1] = 0;
    pixels[i * 4 + 2] = 0;
    pixels[i * 4 + 3] = 255;
  }

  const cell = Math.max(1, Math.floor((size * 0.68) / 7));
  const offsetX = Math.floor((size - cell * 7) / 2);
  const offsetY = Math.floor((size - cell * 7) / 2);

  for (let row = 0; row < GLYPH.length; row += 1) {
    for (let col = 0; col < GLYPH[row].length; col += 1) {
      if (GLYPH[row][col] !== "1") continue;
      for (let dy = 0; dy < cell; dy += 1) {
        for (let dx = 0; dx < cell; dx += 1) {
          const x = offsetX + col * cell + dx;
          const y = offsetY + row * cell + dy;
          const index = (y * size + x) * 4;
          pixels[index] = 255;
          pixels[index + 1] = 255;
          pixels[index + 2] = 255;
          pixels[index + 3] = 255;
        }
      }
    }
  }
  return makePng(size, pixels);
};

mkdirSync(ICONS_DIR, { recursive: true });
const outputs = [
  ["icon-64.png", 64],
  ["icon-192.png", 192],
  ["icon-512.png", 512],
  ["apple-touch-icon.png", 180],
];
for (const [name, size] of outputs) {
  const destination =
    name === "apple-touch-icon.png"
      ? join(ROOT, "public", name)
      : join(ICONS_DIR, name);
  writeFileSync(destination, drawIcon(size));
  console.log(`Generated ${destination}`);
}
