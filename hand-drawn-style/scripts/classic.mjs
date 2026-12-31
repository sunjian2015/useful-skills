#!/usr/bin/env node
// Hand-drawn explainer: deterministic SVG primitives + Chromium rasterization.
// No image-generation service, external graphics, fonts, or npm package is used.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const W = 1200, H = 1200;
const C = {
  paper: '#FBF6E5', ink: '#171510', muted: '#8B8372',
  yellow: '#F7EE8E', pink: '#F3B8B7', green: '#CBE7B6', blue: '#CFE5F4'
};
const E = (s) => String(s).replace(/[&<>"']/g, (ch) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[ch]);
const n = (x) => Number(x).toFixed(1);
const assert = (ok, message) => { if (!ok) throw new Error(message); };
let rng, parts;
const random = () => rng();
const jitter = (amount) => (random() - 0.5) * amount;
const add = (s) => parts.push(s);

function seeded(seed) {
  let a = (Number(seed) || 1) >>> 0;
  return () => {
    a += 0x6D2B79F5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pathDraw(d, { fill = 'none', stroke = C.ink, width = 3.2, opacity = 1 } = {}) {
  add(`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" ` +
      `stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`);
}
function line(x1, y1, x2, y2, width = 3, color = C.ink, wobble = 2) {
  const dx = x2 - x1, dy = y2 - y1, length = Math.hypot(dx, dy);
  const count = Math.max(2, Math.round(length / 35));
  let d = `M ${n(x1)} ${n(y1)}`;
  for (let i = 1; i < count; i++) {
    const t = i / count;
    d += ` L ${n(x1 + dx * t + jitter(wobble))} ${n(y1 + dy * t + jitter(wobble))}`;
  }
  d += ` L ${n(x2)} ${n(y2)}`;
  pathDraw(d, { width, stroke: color });
}
function oval(cx, cy, rx, ry, fill = 'none', width = 3.2, color = C.ink) {
  let d = '';
  for (let i = 0; i <= 36; i++) {
    const a = i / 36 * Math.PI * 2;
    const k = i === 36 ? 0 : jitter(3.3);
    const x = cx + Math.cos(a) * (rx + k);
    const y = cy + Math.sin(a) * (ry + k);
    d += `${i ? ' L' : 'M'} ${n(x)} ${n(y)}`;
  }
  pathDraw(d + ' Z', { fill, width, stroke: color });
}
function marker(x, y, w, h, color, alpha = 0.82) {
  const d = `M ${n(x + 7)} ${n(y + jitter(8))} ` +
    `L ${n(x + w - 10)} ${n(y - 2 + jitter(5))} ` +
    `Q ${n(x + w + 6)} ${n(y + 6)} ${n(x + w - 2)} ${n(y + h - 5)} ` +
    `L ${n(x + 8)} ${n(y + h + jitter(8))} ` +
    `Q ${n(x - 7)} ${n(y + h - 5)} ${n(x + 7)} ${n(y + jitter(8))} Z`;
  pathDraw(d, { fill: color, stroke: 'none', opacity: alpha });
}
function arrow(x1, y1, x2, y2, { width = 3.4, color = C.ink } = {}) {
  line(x1, y1, x2, y2, width, color, 4);
  const a = Math.atan2(y2 - y1, x2 - x1), head = 18;
  line(x2, y2, x2 - head * Math.cos(a - 0.57), y2 - head * Math.sin(a - 0.57), width, color);
  line(x2, y2, x2 - head * Math.cos(a + 0.57), y2 - head * Math.sin(a + 0.57), width, color);
}
function estimate(s, size) {
  return Array.from(String(s)).reduce((sum, ch) => {
    if (/\s/.test(ch)) return sum + size * 0.3;
    if (/[\u2e80-\uffff]/u.test(ch)) return sum + size * 0.98;
    if (/[ilI1.,!:'’]/.test(ch)) return sum + size * 0.3;
    return sum + size * 0.58;
  }, 0);
}
function text(s, x, y, size, { kind = 'body', anchor = 'middle', color = C.ink,
                                maxWidth = 9999, weight = 'normal' } = {}) {
  assert(estimate(s, size) <= maxWidth, `Text too wide (${s}); shorten copy or adjust layout`);
  const family = kind === 'title'
    ? "'STXingkai','Xingkai SC','KaiTi','Kaiti SC',serif"
    : "'KaiTi','STKaiti','Kaiti SC','Noto Serif CJK SC',serif";
  add(`<text x="${n(x)}" y="${n(y)}" font-family="${family}" font-size="${size}" ` +
      `font-weight="${weight}" fill="${color}" text-anchor="${anchor}" ` +
      `paint-order="stroke" stroke="none">${E(s)}</text>`);
}
function wrap(s, size, maxWidth, maxLines = 2) {
  const lines = [];
  let current = '';
  for (const ch of Array.from(String(s))) {
    if (estimate(current + ch, size) > maxWidth && current) {
      lines.push(current);
      current = ch;
    } else current += ch;
  }
  if (current) lines.push(current);
  assert(lines.length <= maxLines, `Text needs ${lines.length} lines; limit ${maxLines}: ${s}`);
  return lines;
}
function wrapped(s, x, y, size, maxWidth, lineHeight, opts = {}) {
  const lines = wrap(s, size, maxWidth, opts.maxLines ?? 2);
  for (let i = 0; i < lines.length; i++) {
    text(lines[i], x, y + i * lineHeight, size, { ...opts, maxWidth });
  }
}
function paperTexture() {
  add(`<rect width="${W}" height="${H}" fill="${C.paper}"/>`);
  for (let i = 0; i < 1300; i++) {
    const x = random() * W, y = random() * H;
    add(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(0.3 + random() * 1.0)}" ` +
        `fill="${i % 3 ? '#B7A980' : '#FFFFFF'}" opacity="${n(0.08 + random() * 0.13)}"/>`);
  }
}
function person(x, y, scale = 1, mood = 'neutral', shirt = C.yellow) {
  add(`<g transform="translate(${n(x)} ${n(y)}) scale(${n(scale)})">`);
  oval(0, -84, 39, 43, '#FFFDF2', 3.1);
  pathDraw('M -20 -43 Q -30 5 -22 68 Q 0 80 22 67 Q 28 6 18 -43 Z',
    { fill: shirt, width: 3.0 });
  line(-18, -21, -53, 20, 3.5);
  line(-53, 20, -44, 37, 3.4);
  line(18, -20, 52, 16, 3.5);
  line(52, 16, 68, 2, 3.4);
  line(-11, 71, -16, 132, 3.8);
  line(13, 72, 18, 132, 3.8);
  line(-16, 132, -28, 135, 3.7);
  line(18, 132, 32, 136, 3.7);
  oval(-13, -87, 2.2, 2.6, C.ink, 1.1);
  oval(13, -87, 2.2, 2.6, C.ink, 1.1);
  if (mood === 'worried') {
    pathDraw('M -13 -106 L -4 -101 M 6 -101 L 15 -107', { width: 2.4 });
    pathDraw('M -7 -65 Q 0 -70 8 -65', { width: 2.4 });
    add('<path d="M 24 -70 l 6 -7" stroke="#8DB5D6" stroke-width="3"/>');
  } else {
    pathDraw('M -6 -66 Q 0 -61 7 -66', { width: 2.3 });
  }
  add('</g>');
}
function robot(x, y, scale = 1) {
  add(`<g transform="translate(${n(x)} ${n(y)}) scale(${n(scale)})">`);
  line(0, -112, 0, -126, 3.1);
  oval(0, -132, 4, 4, '#FFFDF2', 2.2);
  pathDraw('M -38 -108 Q -47 -104 -43 -88 L -39 -54 Q 0 -48 40 -56 L 43 -92 Q 40 -109 30 -108 Z',
    { fill: '#FFFDF2', width: 3.1 });
  oval(-17, -86, 3.4, 3.8, C.ink, 1.1);
  oval(17, -86, 3.4, 3.8, C.ink, 1.1);
  pathDraw('M -9 -68 Q 1 -62 11 -69', { width: 2.4 });
  pathDraw('M -34 -48 L -32 35 Q 0 47 34 34 L 34 -48 Z', { fill: '#FFFDF2', width: 3.1 });
  pathDraw('M -25 -36 L 25 -36 L 24 7 L -25 7 Z', { fill: C.blue, width: 2.7 });
  line(-39, -34, -58, -1, 3.3);
  line(-58, -1, -72, -12, 3.3);
  line(39, -31, 57, 4, 3.3);
  line(57, 4, 69, 15, 3.3);
  line(-17, 42, -19, 73, 3.3);
  line(17, 42, 19, 73, 3.3);
  line(-19, 73, -31, 75, 3.3);
  line(19, 73, 31, 75, 3.3);
  add('</g>');
}
function speechBubble(x, y, w, h, contents) {
  pathDraw(`M ${n(x + 18)} ${n(y)} Q ${n(x - 2)} ${n(y + 2)} ${n(x)} ${n(y + 24)} ` +
    `L ${n(x)} ${n(y + h - 20)} Q ${n(x + 3)} ${n(y + h)} ${n(x + 25)} ${n(y + h)} ` +
    `L ${n(x + 57)} ${n(y + h)} L ${n(x + 48)} ${n(y + h + 23)} ` +
    `L ${n(x + 87)} ${n(y + h)} L ${n(x + w - 20)} ${n(y + h)} ` +
    `Q ${n(x + w)} ${n(y + h - 2)} ${n(x + w)} ${n(y + h - 22)} ` +
    `L ${n(x + w)} ${n(y + 24)} Q ${n(x + w - 3)} ${n(y)} ${n(x + w - 22)} ${n(y)} Z`,
    { fill: '#FFFCF1', width: 2.9 });
  wrapped(contents, x + w / 2, y + 51, 28, w - 35, 34, { maxLines: 2 });
}
function handoff(panel) {
  speechBubble(178, 330, 266, 91, panel.speech || '先理清下一步');
  person(154, 502, 1.04, 'worried', '#FFF7B6');
  robot(424, 537, 1.05);
  arrow(248, 504, 323, 521, { width: 3.4 });
  marker(235, 674, 244, 43, C.yellow, 0.67);
  text((panel.steps || [])[0] || '先记录', 355, 711, 35, { maxWidth: 270 });
  arrow(320, 729, 302, 752, { width: 3.1 });
  text((panel.steps || [])[1] || '再处理', 355, 791, 35, { maxWidth: 270 });
}
function orbit(panel) {
  const positions = [[775, 419], [1052, 414], [704, 565], [1100, 562], [761, 707], [1050, 708]];
  const fills = [C.yellow, C.pink, C.pink, '#FFFDF2', C.green, '#FFFDF2'];
  const nodes = panel.nodes || [];
  assert(nodes.length >= 3 && nodes.length <= 6, 'orbit motif needs 3–6 nodes');
  for (let i = 0; i < nodes.length; i++) {
    const [x, y] = positions[i];
    const dx = 906 - x, dy = 554 - y;
    const d = Math.hypot(dx, dy), inset = 49;
    line(x + dx / d * inset, y + dy / d * inset,
         906 - dx / d * 44, 554 - dy / d * 60, 2.8, C.ink, 2.6);
  }
  person(906, 607, 0.83, 'worried', '#FFF6A5');
  nodes.forEach((label, i) => {
    const [x, y] = positions[i];
    const rx = Math.max(67, Math.min(91, estimate(label, 34) / 2 + 17));
    oval(x, y, rx, 45, fills[i], 3.0);
    text(label, x, y + 12, 34, { maxWidth: rx * 2 - 16 });
  });
}
function transitionArrow() {
  pathDraw('M 536 550 L 579 555 L 579 538 L 626 576 L 578 611 L 579 592 L 536 594 Z',
    { fill: '#FFF5A8', width: 4.2 });
  line(538, 597, 577, 599, 1.5, '#977F4A', 1);
}
function footer(lines) {
  marker(54, 1011, 1094, 143, '#FFF8C2', 0.35);
  pathDraw('M 56 999 Q 37 1000 40 1021 L 42 1146 Q 44 1160 61 1162 ' +
    'L 1139 1161 Q 1157 1160 1155 1144 L 1154 1015 Q 1153 999 1138 998 Z',
    { fill: 'none', width: 3.7 });
  line(50, 1006, 1149, 1004, 1.3, '#827459', 2);
  assert(Array.isArray(lines) && lines.length >= 1 && lines.length <= 2,
    'takeawayLines must contain 1 or 2 lines');
  lines.forEach((runs, i) => {
    assert(Array.isArray(runs), 'Each takeaway line must be an array of text runs');
    const size = 43, y = lines.length === 1 ? 1092 : 1064 + i * 66;
    const total = runs.reduce((a, r) => a + estimate(r.text || '', size), 0);
    assert(total <= 1050, `Takeaway line ${i + 1} too wide`);
    let x = (W - total) / 2;
    for (const run of runs) {
      const width = estimate(run.text || '', size);
      if (run.highlight) {
        assert(['yellow', 'pink', 'green', 'blue'].includes(run.highlight), 'Unknown highlight');
        marker(x - 7, y - 38, width + 14, 43, C[run.highlight], 0.72);
      }
      text(run.text || '', x, y, size, { anchor: 'start', maxWidth: width + 1 });
      x += width;
    }
  });
}
function build(data) {
  assert(data && typeof data.title === 'string', 'title is required');
  assert(Array.isArray(data.panels) && data.panels.length === 2, 'Exactly two panels required');
  rng = seeded(data.seed ?? 23);
  parts = [];
  add(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" data-mode="simple-compare" role="img" aria-label="${E(data.title)}">`);
  add(`<title>${E(data.title)}</title>`);
  paperTexture();
  marker(76, 139, 518, 29, C.yellow, 0.72);
  marker(615, 143, 510, 25, C.pink, 0.69);
  text(data.title, 600, 156, 84, { kind: 'title', maxWidth: 1090 });
  line(77, 175, 588, 175, 1.4, '#D7C86E', 2);
  line(623, 177, 1125, 178, 1.3, '#D5989D', 2);
  data.panels.forEach((panel, i) => {
    assert(typeof panel.heading === 'string', `panel ${i + 1} heading required`);
    const x = i ? 900 : 300;
    marker(x - 177, 222, 354, 67, C.yellow, 0.78);
    text(panel.heading, x, 278, 62, { kind: 'title', maxWidth: 340 });
  });
  const [a, b] = data.panels;
  assert(a.motif === 'handoff' && b.motif === 'orbit',
    'Starter renderer supports handoff then orbit; adapt drawing functions for other stories');
  handoff(a);
  transitionArrow();
  orbit(b);
  for (let i = 0; i < 2; i++) {
    const p = data.panels[i], x = i ? 900 : 300;
    wrapped(p.caption || '', x, 836, 40, 525, 43, { maxLines: 2 });
    marker(x - 240, 878, 480, 42, C.pink, 0.61);
    wrapped(p.note || '', x, 912, 35, 525, 40, { maxLines: 2 });
  }
  footer(data.takeawayLines);
  add('</svg>');
  return parts.join('\n') + '\n';
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function browserBinaries(explicit) {
  if (explicit) {
    assert(fs.existsSync(explicit), `Browser not found: ${explicit}`);
    return [explicit];
  }
  const candidates = process.platform === 'win32'
    ? [
        `${process.env.PROGRAMFILES || 'C:\\Program Files'}\\Google\\Chrome\\Application\\chrome.exe`,
        `${process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)'}\\Microsoft\\Edge\\Application\\msedge.exe`,
        `${process.env.PROGRAMFILES || 'C:\\Program Files'}\\Microsoft\\Edge\\Application\\msedge.exe`
      ]
    : ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome',
       '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  return [...new Set(candidates.filter((p) => fs.existsSync(p)))];
}
async function rasterize(svgPath, pngPath, binary, width = W, height = H,
                         { allowGPU = false, waitForReady = false } = {}) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'handdraw-cdp-'));
  const proc = spawn(binary, [
    '--headless=new', ...(allowGPU ? [] : ['--disable-gpu']),
    '--no-first-run', '--no-default-browser-check',
    '--remote-allow-origins=*', '--remote-debugging-port=0',
    `--user-data-dir=${profile}`, 'about:blank'
  ], { stdio: 'ignore', windowsHide: true });
  let socket;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) {
      if (proc.exitCode !== null) throw new Error(`Browser exited: ${proc.exitCode}`);
      await sleep(100);
    }
    assert(fs.existsSync(portFile), 'Browser DevTools port not ready');
    const port = fs.readFileSync(portFile, 'utf8').split(/\r?\n/)[0];
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const target = targets.find((t) => t.type === 'page');
    assert(target, 'No browser page target');
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', reject, { once: true });
    });
    const pending = new Map();
    const events = new Map();
    const pageErrors = [];
    let seq = 0;
    socket.addEventListener('message', ({ data }) => {
      const msg = JSON.parse(data);
      if (msg.method === 'Runtime.exceptionThrown') {
        pageErrors.push(msg.params?.exceptionDetails?.exception?.description ||
          msg.params?.exceptionDetails?.text || 'Page script exception');
      }
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject, timer } = pending.get(msg.id);
        clearTimeout(timer);
        pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
      }
      if (events.has(msg.method)) {
        events.get(msg.method)(msg.params);
        events.delete(msg.method);
      }
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++seq;
      const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 12000);
      pending.set(id, { resolve, reject, timer });
      socket.send(JSON.stringify({ id, method, params }));
    });
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride',
      { width, height, deviceScaleFactor: 1, mobile: false });
    const loaded = new Promise((resolve) => events.set('Page.loadEventFired', resolve));
    await send('Page.navigate', { url: pathToFileURL(svgPath).href });
    await loaded;
    await send('Runtime.evaluate',
      { expression: 'document.fonts.ready.then(() => true)', awaitPromise: true });
    if (waitForReady) {
      const ready = await send('Runtime.evaluate', {
        expression: `new Promise(resolve => {
          const deadline = Date.now() + 10000;
          (function poll() {
            if (window.__HAND_DRAWN_READY__ === true) return resolve('ready');
            if (window.__HAND_DRAWN_READY__ === 'error') return resolve('error');
            if (Date.now() > deadline) return resolve('timeout');
            setTimeout(poll, 40);
          })();
        })`,
        awaitPromise: true
      });
      assert(ready.result?.value === 'ready',
        `Page drawing not ready: ${ready.result?.value || 'script exception'}`);
    }
    await send('Runtime.evaluate', {
      expression: 'new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))',
      awaitPromise: true
    });
    function preflightAssert(condition, message) {
      if (!condition) {
        const error = new Error(message);
        error.code = 'ARTWORK_PREFLIGHT';
        throw error;
      }
    }
    preflightAssert(!pageErrors.length,
      `Page JavaScript error before capture: ${pageErrors.join('; ')}`);
    // Inspect browser layout before producing a PNG. Canvas/WebGL draw calls are not DOM
    // nodes, so their internal coordinates still require source review and visual inspection.
    const layout = await send('Runtime.evaluate', {
      expression: `(() => {
        const issues = [], w = innerWidth, h = innerHeight, tolerance = 1;
        function check(rect, label) {
          if (rect.width <= 0 || rect.height <= 0) return;
          if (rect.left < -tolerance || rect.top < -tolerance ||
              rect.right > w + tolerance || rect.bottom > h + tolerance) {
            issues.push(label + ' [' +
              [rect.left, rect.top, rect.right, rect.bottom].map(n => Math.round(n)).join(',') + ']');
          }
        }
        document.querySelectorAll('svg text').forEach((element) => {
          if (element.textContent.trim()) check(element.getBoundingClientRect(),
            'SVG text: ' + element.textContent.trim().slice(0, 24));
        });
        if (document.body) {
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let node; (node = walker.nextNode());) {
            if (!node.textContent.trim() || node.parentElement?.closest('svg,script,style')) continue;
            const style = getComputedStyle(node.parentElement);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const rect of range.getClientRects()) {
              check(rect, 'HTML text: ' + node.textContent.trim().slice(0, 24));
            }
          }
        }
        document.querySelectorAll('canvas').forEach((element) =>
          check(element.getBoundingClientRect(), 'Canvas viewport'));
        return issues.slice(0, 12);
      })()`,
      returnByValue: true
    });
    preflightAssert(!layout.exceptionDetails, 'Browser layout preflight failed');
    const clipped = layout.result?.value;
    preflightAssert(Array.isArray(clipped), 'Browser layout preflight returned no result');
    preflightAssert(!clipped.length,
      `Content outside viewport before capture: ${clipped.join('; ')}`);
    const shot = await send('Page.captureScreenshot',
      { format: 'png', fromSurface: true, captureBeyondViewport: false });
    fs.writeFileSync(pngPath, Buffer.from(shot.data, 'base64'));
  } finally {
    if (socket?.readyState === WebSocket.OPEN) socket.close();
    proc.kill();
    // Never remove an unverified or user-supplied path.
    const tmp = fs.realpathSync(os.tmpdir());
    const resolved = fs.realpathSync(profile);
    if (resolved.startsWith(tmp + path.sep) && path.basename(resolved).startsWith('handdraw-cdp-')) {
      try { fs.rmSync(resolved, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); }
      catch { /* Browser may still hold its temporary profile briefly. */ }
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (!args.length) {
    console.error('Usage: node scripts/render.mjs input.json --out output/stem [--browser path] [--svg-only]');
    process.exit(2);
  }
  const input = path.resolve(args[0]);
  const value = (flag) => args[args.indexOf(flag) + 1];
  const out = args.includes('--out') ? path.resolve(value('--out')) : path.join(process.cwd(), 'output', 'drawing');
  const svgPath = `${out}.svg`, pngPath = `${out}.png`;
  fs.mkdirSync(path.dirname(svgPath), { recursive: true });
  fs.writeFileSync(svgPath, build(JSON.parse(fs.readFileSync(input, 'utf8'))), 'utf8');
  console.log(`SVG: ${svgPath}`);
  if (args.includes('--svg-only')) return;
  const binaries = browserBinaries(args.includes('--browser') ? value('--browser') : undefined);
  assert(binaries.length, 'No Chromium/Edge found. SVG exists; use --browser or --svg-only.');
  fs.rmSync(pngPath, { force: true }); // Do not leave a stale PNG after a failed render.
  let lastError;
  for (const binary of binaries) {
    try {
      await rasterize(svgPath, pngPath, binary);
      lastError = undefined;
      break;
    } catch (err) {
      lastError = err;
      console.warn(`Browser render failed (${binary}): ${err.message}`);
    }
  }
  if (lastError) throw lastError;
  console.log(`PNG: ${pngPath}`);
}
export { build as buildClassic, browserBinaries, rasterize };
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => { console.error(err.stack || err); process.exitCode = 1; });
}
