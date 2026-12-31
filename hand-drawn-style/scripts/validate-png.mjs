#!/usr/bin/env node
// Lightweight validation for PNG output from HTML/CSS/Canvas/WebGL.
import fs from 'node:fs';
import zlib from 'node:zlib';

const args = process.argv.slice(2);
const value = (flag) => {
  const i = args.indexOf(flag);
  return i < 0 ? undefined : args[i + 1];
};
if (!args[0] || !value('--width') || !value('--height')) {
  console.error('Usage: node scripts/validate-png.mjs image.png --width 900 --height 1200');
  process.exit(2);
}
const png = fs.readFileSync(args[0]);
const expectedWidth = Number(value('--width')), expectedHeight = Number(value('--height'));
const fail = (message) => { throw new Error(message); };
if (png.length < 4000 || png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
  fail('Missing or invalid PNG');
}
const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
if (width !== expectedWidth || height !== expectedHeight) {
  fail(`PNG is ${width}×${height}, expected ${expectedWidth}×${expectedHeight}`);
}
if (png[24] !== 8 || ![2, 6].includes(png[25])) fail('Expected 8-bit RGB/RGBA PNG');
const bpp = png[25] === 6 ? 4 : 3, stride = width * bpp, chunks = [];
for (let pos = 8; pos + 12 <= png.length;) {
  const length = png.readUInt32BE(pos), type = png.toString('ascii', pos + 4, pos + 8);
  if (type === 'IDAT') chunks.push(png.subarray(pos + 8, pos + 8 + length));
  pos += 12 + length;
  if (type === 'IEND') break;
}
if (!chunks.length) fail('No PNG image data');
const raw = zlib.inflateSync(Buffer.concat(chunks));
let pos = 0, previous = Buffer.alloc(stride), dark = 0, light = 0, chroma = 0;
for (let y = 0; y < height; y++) {
  const filter = raw[pos++], row = Buffer.from(raw.subarray(pos, pos + stride));
  pos += stride;
  if (row.length !== stride || filter > 4) fail('Truncated or unsupported scanline');
  for (let i = 0; i < stride; i++) {
    const left = i >= bpp ? row[i - bpp] : 0, up = previous[i];
    const ul = i >= bpp ? previous[i - bpp] : 0, p = left + up - ul;
    const paeth = Math.abs(p - left) <= Math.abs(p - up) &&
                  Math.abs(p - left) <= Math.abs(p - ul) ? left
                : Math.abs(p - up) <= Math.abs(p - ul) ? up : ul;
    row[i] = (row[i] + [0, left, up, (left + up) >> 1, paeth][filter]) & 255;
  }
  if (y % 4 === 0) for (let x = 0; x < width; x += 4) {
    const i = x * bpp, r = row[i], g = row[i + 1], b = row[i + 2];
    if (r < 100 && g < 100 && b < 100) dark++;
    if (r > 225 && g > 225 && b > 215) light++;
    if (Math.max(r, g, b) - Math.min(r, g, b) > 35 && Math.max(r, g, b) > 140) chroma++;
  }
  previous = row;
}
if (dark < 50 || light < 100 || chroma < 50) {
  fail(`PNG appears blank or missing ink/color: dark=${dark}, light=${light}, chroma=${chroma}`);
}
console.log(`OK: ${width}×${height} PNG, nonblank ink/color (HTML/Canvas/WebGL capture)`);
