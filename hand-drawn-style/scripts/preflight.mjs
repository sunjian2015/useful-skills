#!/usr/bin/env node
// Structural/syntax checks before browser capture. Semantic copy/style review is manual.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function checkJavaScript(code, moduleType, label) {
  const result = spawnSync(process.execPath,
    ['--check', `--input-type=${moduleType ? 'module' : 'commonjs'}`],
    { input: code, encoding: 'utf8', maxBuffer: 1024 * 1024 });
  assert(!result.error && result.status === 0,
    `JavaScript syntax error in ${label}:\n${result.stderr || result.error?.message || 'unknown error'}`);
}

function attribute(attributes, name) {
  const match = attributes.match(new RegExp(
    `(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return match?.slice(1).find((value) => value !== undefined);
}

export function checkHtmlSource(html, sourcePath) {
  assert(/<!doctype\s+html\b|<html\b/i.test(html), 'Expected a local HTML document');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
  for (const [_, attributes, body] of scripts) {
    const type = (attribute(attributes, 'type') || '').toLowerCase();
    if (type && type !== 'module' && !/^(?:text|application)\/javascript$/.test(type)) continue;
    const src = attribute(attributes, 'src');
    if (src) {
      const url = new URL(src, pathToFileURL(path.resolve(sourcePath)));
      assert(url.protocol === 'file:', `Remote script is not permitted: ${src}`);
      const scriptPath = fileURLToPath(url);
      assert(fs.existsSync(scriptPath), `Missing local script: ${scriptPath}`);
      checkJavaScript(fs.readFileSync(scriptPath, 'utf8'),
        type === 'module' || /\.mjs$/i.test(scriptPath), scriptPath);
    } else if (body.trim()) {
      checkJavaScript(body, type === 'module', `${sourcePath} inline script`);
    }
  }
  assert(!/<img\b[^>]*\bsrc\s*=\s*["']?\s*(?:https?:|data:image\/)/i.test(html),
    'Remote or embedded raster images are not permitted in code-drawn artwork');
  return `HTML syntax OK (${scripts.length} script tag(s)); review text, style, and canvas bounds manually`;
}

export function checkSvgSource(svg, expectedWidth, expectedHeight, expectedMode) {
  const root = svg.match(/<svg\b[^>]*>/i)?.[0];
  assert(root, 'Missing SVG root');
  const get = (name) => attribute(root, name);
  const width = Number(get('width')), height = Number(get('height'));
  assert(Number.isInteger(width) && Number.isInteger(height) && width > 0 && height > 0,
    'Invalid SVG dimensions');
  assert(get('viewBox') === `0 0 ${width} ${height}`, 'SVG viewBox does not match dimensions');
  if (expectedWidth !== undefined) assert(width === expectedWidth, 'SVG width mismatch');
  if (expectedHeight !== undefined) assert(height === expectedHeight, 'SVG height mismatch');
  if (expectedMode) assert(get('data-mode') === expectedMode, 'SVG visual mode mismatch');
  assert(/<text\b/i.test(svg) && /<path\b/i.test(svg), 'SVG is missing text or drawn paths');
  assert(!/<(?:image|foreignObject|script)\b/i.test(svg) &&
    !/\b(?:href|xlink:href)\s*=\s*["'](?:https?:|data:)/i.test(svg),
  'SVG contains a script, embedded raster, or external image');
  return `SVG structure OK (${width}×${height}); review copy, style, and element bounds manually`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const source = path.resolve(process.argv[2] || '');
    assert(process.argv[2] && fs.existsSync(source), 'Usage: node scripts/preflight.mjs artwork.svg|artwork.html');
    const content = fs.readFileSync(source, 'utf8');
    const message = /\.svg$/i.test(source) ? checkSvgSource(content)
      : /\.html?$/i.test(source) ? checkHtmlSource(content, source)
      : (() => { throw new Error('Expected an SVG or HTML file'); })();
    console.log(message);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
