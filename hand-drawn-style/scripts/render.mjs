#!/usr/bin/env node
// Three-mode code-to-SVG-to-PNG entry point. First mode is the default.
import fs from 'node:fs';
import path from 'node:path';
import { buildClassic, browserBinaries, rasterize } from './classic.mjs';
import { buildPaintedFlow, buildStudyCards } from './new-modes.mjs';
import { checkSvgSource } from './preflight.mjs';

const modes = new Map([
  ['彩绘流程图', 'painted-flow'], ['painted-flow', 'painted-flow'],
  ['清爽学习卡', 'study-cards'], ['study-cards', 'study-cards'],
  ['简笔对照图', 'simple-compare'], ['simple-compare', 'simple-compare']
]);
const usage = 'Usage: node scripts/render.mjs input.json [--mode 彩绘流程图|清爽学习卡|简笔对照图] ' +
  '[--out output/stem] [--browser ChromiumPath] [--svg-only]';
function flagValue(args, flag) {
  const i = args.indexOf(flag);
  if (i < 0) return undefined;
  if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`${flag} needs a value`);
  return args[i + 1];
}
async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--list-modes')) {
    console.log('1. 彩绘流程图 (painted-flow) — default\n' +
      '2. 清爽学习卡 (study-cards)\n3. 简笔对照图 (simple-compare)');
    return;
  }
  if (!args[0] || args[0].startsWith('--')) throw new Error(usage);
  const data = JSON.parse(fs.readFileSync(path.resolve(args[0]), 'utf8'));
  const requested = flagValue(args, '--mode') || data.mode || '彩绘流程图';
  const mode = modes.get(requested);
  if (!mode) throw new Error(`Unknown mode "${requested}". Use --list-modes.`);
  const result = mode === 'painted-flow' ? buildPaintedFlow(data)
    : mode === 'study-cards' ? buildStudyCards(data)
    : { svg: buildClassic(data), width: 1200, height: 1200 };
  console.log(checkSvgSource(result.svg, result.width, result.height, mode));
  const out = flagValue(args, '--out')
    ? path.resolve(flagValue(args, '--out'))
    : path.join(process.cwd(), 'output', 'drawing');
  const svgPath = `${out}.svg`, pngPath = `${out}.png`;
  fs.mkdirSync(path.dirname(svgPath), { recursive: true });
  fs.writeFileSync(svgPath, result.svg, 'utf8');
  console.log(`Mode: ${requested} -> ${mode}\nSVG: ${svgPath}`);
  if (args.includes('--svg-only')) return;
  const binaries = browserBinaries(flagValue(args, '--browser'));
  if (!binaries.length) throw new Error('No Chromium/Edge found. SVG exists; use --browser.');
  fs.rmSync(pngPath, { force: true }); // Do not mistake an older PNG for this render.
  let lastError;
  for (const binary of binaries) {
    try {
      await rasterize(svgPath, pngPath, binary, result.width, result.height);
      lastError = undefined;
      break;
    } catch (err) {
      if (err.code === 'ARTWORK_PREFLIGHT') throw err;
      lastError = err;
      console.warn(`Browser render failed (${binary}): ${err.message}`);
    }
  }
  if (lastError) throw lastError;
  console.log(`PNG: ${pngPath}`);
}
main().catch((err) => { console.error(err.stack || err); process.exitCode = 1; });
