#!/usr/bin/env node
import fs from 'node:fs';
import zlib from 'node:zlib';

const [svgPath, pngPath] = process.argv.slice(2);
if (!svgPath || !pngPath) {
  console.error('Usage: node scripts/validate.mjs image.svg image.png');
  process.exit(2);
}
const svg = fs.readFileSync(svgPath, 'utf8');
const png = fs.readFileSync(pngPath);
const fail = (s) => { throw new Error(s); };
const root = svg.match(/<svg\b[^>]*>/)?.[0];
if (!root) fail('Missing SVG root');
const attr = (name) => root.match(new RegExp(`\\b${name}="([^"]+)"`))?.[1];
const svgWidth = Number(attr('width')), svgHeight = Number(attr('height'));
const mode = attr('data-mode');
if (!['painted-flow', 'study-cards', 'simple-compare'].includes(mode)) fail('Unknown SVG mode');
if (!Number.isInteger(svgWidth) || !Number.isInteger(svgHeight) ||
    attr('viewBox') !== `0 0 ${svgWidth} ${svgHeight}`) fail('Invalid SVG dimensions/viewBox');
if (!/<text\b/.test(svg) || !/<path\b/.test(svg)) fail('SVG lacks text or drawn paths');
if (/<(?:image|foreignObject|script)\b/i.test(svg) ||
    /\b(?:href|xlink:href)\s*=\s*["'](?:https?:|data:)/i.test(svg)) {
  fail('SVG contains external/raster/script content; expected code-drawn vector art');
}
if (png.length < 4000 || png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
  fail('PNG is missing, too small, or has the wrong signature');
}
const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
if (width !== svgWidth || height !== svgHeight) {
  fail(`PNG has ${width}×${height}, expected ${svgWidth}×${svgHeight}`);
}
if (png[24] !== 8 || ![2, 6].includes(png[25])) fail('Expected 8-bit RGB/RGBA PNG');
const bpp = png[25] === 6 ? 4 : 3;
const chunks = [];
for (let pos = 8; pos + 12 <= png.length;) {
  const length = png.readUInt32BE(pos);
  const type = png.toString('ascii', pos + 4, pos + 8);
  if (type === 'IDAT') chunks.push(png.subarray(pos + 8, pos + 8 + length));
  pos += 12 + length;
  if (type === 'IEND') break;
}
if (!chunks.length) fail('PNG has no image data');
const raw = zlib.inflateSync(Buffer.concat(chunks));
const stride = width * bpp;
let pos = 0, previous = Buffer.alloc(stride);
let ink = 0, yellow = 0, pink = 0, green = 0, orange = 0, blue = 0;
for (let y = 0; y < height; y++) {
  const filter = raw[pos++];
  const row = Buffer.from(raw.subarray(pos, pos + stride));
  pos += stride;
  if (row.length !== stride || filter > 4) fail('Truncated or unsupported PNG scanline');
  for (let i = 0; i < stride; i++) {
    const left = i >= bpp ? row[i - bpp] : 0, up = previous[i];
    const ul = i >= bpp ? previous[i - bpp] : 0;
    const p = left + up - ul;
    const paeth = Math.abs(p - left) <= Math.abs(p - up) &&
                  Math.abs(p - left) <= Math.abs(p - ul) ? left
                : Math.abs(p - up) <= Math.abs(p - ul) ? up : ul;
    row[i] = (row[i] + [0, left, up, (left + up) >> 1, paeth][filter]) & 255;
  }
  if (y % 4 === 0) for (let x = 0; x < width; x += 4) {
    const i = x * bpp, r = row[i], g = row[i + 1], b = row[i + 2];
    if (r < 95 && g < 95 && b < 95) ink++;
    if (r > 210 && g > 200 && b > 85 && b < 205) yellow++;
    if (r > 210 && g > 120 && g < 220 && b > 120 && b < 220 && r - g > 20) pink++;
    if (g > r + 15 && g > b + 7 && g > 80) green++;
    if (r > g + 35 && g > b + 25 && r > 180) orange++;
    if (b > r + 16 && b > g + 5 && b > 170) blue++;
  }
  previous = row;
}
if (ink < 200) fail(`Artwork appears blank: ink=${ink}`);
const accents = mode === 'painted-flow' ? green > 100 && orange > 100
  : mode === 'study-cards' ? blue > 60 && yellow > 100 && green > 60 && pink > 60
  : yellow > 200 && pink > 100;
if (!accents) fail(`Missing ${mode} accents: yellow=${yellow}, pink=${pink}, ` +
  `green=${green}, orange=${orange}, blue=${blue}`);
console.log(`OK: ${mode}, ${width}×${height} PNG (${png.length} bytes), ` +
            `editable SVG, mode accents present, no raster embedding`);
