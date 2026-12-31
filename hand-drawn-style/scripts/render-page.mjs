#!/usr/bin/env node
// Capture locally authored HTML/CSS/Canvas/WebGL artwork as PNG.
import fs from 'node:fs';
import path from 'node:path';
import { browserBinaries, rasterize } from './classic.mjs';
import { checkHtmlSource } from './preflight.mjs';

const args = process.argv.slice(2);
const value = (flag) => {
  const i = args.indexOf(flag);
  if (i < 0) return undefined;
  if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`${flag} needs a value`);
  return args[i + 1];
};
async function main() {
  if (!args[0] || args[0].startsWith('--')) {
    throw new Error('Usage: node scripts/render-page.mjs artwork.html --width 900 --height 1200 ' +
      '--out output/stem [--wait-ready] [--browser path]');
  }
  const source = path.resolve(args[0]);
  if (!fs.existsSync(source) || !/\.html?$/i.test(source)) {
    throw new Error('Input must be an existing local .html/.htm file');
  }
  const width = Number(value('--width')), height = Number(value('--height'));
  if (!Number.isInteger(width) || !Number.isInteger(height) ||
      width < 16 || height < 16 || width > 8192 || height > 8192) {
    throw new Error('Provide integer --width and --height between 16 and 8192');
  }
  const out = path.resolve(value('--out') || path.join(process.cwd(), 'output', 'page-art'));
  const pngPath = `${out}.png`;
  fs.mkdirSync(path.dirname(pngPath), { recursive: true });
  fs.rmSync(pngPath, { force: true }); // Never leave an older image after a failed preflight.
  console.log(checkHtmlSource(fs.readFileSync(source, 'utf8'), source));
  const binaries = browserBinaries(value('--browser'));
  if (!binaries.length) throw new Error('No Chromium/Edge found; specify --browser.');
  let lastError;
  for (const binary of binaries) {
    try {
      await rasterize(source, pngPath, binary, width, height,
        { allowGPU: true, waitForReady: args.includes('--wait-ready') });
      lastError = undefined;
      break;
    } catch (err) {
      if (err.code === 'ARTWORK_PREFLIGHT') throw err;
      lastError = err;
      console.warn(`Browser render failed (${binary}): ${err.message}`);
    }
  }
  if (lastError) throw lastError;
  console.log(`PNG: ${pngPath} (${width}×${height}); editable source: ${source}`);
}
main().catch((err) => { console.error(err.stack || err); process.exitCode = 1; });
