// Two portrait hand-drawn SVG modes. All marks, icons and texture are code-drawn.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
const N = (x) => Number(x).toFixed(1);
const assert = (v, message) => { if (!v) throw new Error(message); };
const widthOf = (s, size) => Array.from(String(s)).reduce((w, ch) =>
  w + size * (/[\u2e80-\uffff]/u.test(ch) ? 0.94
    : /[ilI1.,!:'’\s]/.test(ch) ? 0.32 : 0.59), 0);
const PAINT = {
  paper: '#FCF2E1', ink: '#27251F', green: '#337D62', sage: '#6CA477',
  orange: '#EE823D', gold: '#F4D898', blue: '#B9D9E8',
  cream: '#FFF8EB', mint: '#CFDFC3', gray: '#687477'
};
const CARD = {
  paper: '#FEFEFC', ink: '#0E1110', blue: '#DCEFF9', yellow: '#FFF1C1',
  green: '#DDF3E4', pink: '#F8E0E6', pale: '#EEF0EF'
};

class Art {
  constructor(w, h, mode, palette, seed = 37) {
    this.w = w; this.h = h; this.mode = mode; this.c = palette; this.elements = [];
    let state = (Number(seed) || 37) >>> 0;
    this.rand = () => {
      state += 0x6D2B79F5;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  j(amount = 3) { return (this.rand() - 0.5) * amount; }
  add(s) { this.elements.push(s); }
  path(d, { fill = 'none', stroke = this.c.ink, sw = 2.5, opacity = 1,
             dash = '' } = {}) {
    this.add(`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ` +
      `stroke-linejoin="round" stroke-linecap="round" opacity="${opacity}" ` +
      `${dash ? `stroke-dasharray="${dash}"` : ''}/>`);
  }
  rect(x, y, w, h, fill = 'none', stroke = 'none', sw = 2, rx = 0, opacity = 1) {
    this.add(`<rect x="${N(x)}" y="${N(y)}" width="${N(w)}" height="${N(h)}" ` +
      `rx="${N(rx)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"/>`);
  }
  circle(x, y, r, fill = 'none', stroke = 'none', sw = 2, opacity = 1) {
    this.add(`<circle cx="${N(x)}" cy="${N(y)}" r="${N(r)}" fill="${fill}" ` +
      `stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"/>`);
  }
  ellipse(x, y, rx, ry, fill = 'none', stroke = 'none', sw = 2, opacity = 1) {
    this.add(`<ellipse cx="${N(x)}" cy="${N(y)}" rx="${N(rx)}" ry="${N(ry)}" ` +
      `fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"/>`);
  }
  line(x1, y1, x2, y2, sw = 2.5, color = this.c.ink, wobble = 1.8, dash = '') {
    const d = `M ${N(x1)} ${N(y1)} L ${N((x1 + x2) / 2 + this.j(wobble))} ` +
      `${N((y1 + y2) / 2 + this.j(wobble))} L ${N(x2)} ${N(y2)}`;
    this.path(d, { stroke: color, sw, dash });
  }
  text(s, x, y, size, { font = 'body', fill = this.c.ink, anchor = 'middle',
                         max = Infinity, bold = false, stroke = 'none', sw = 0 } = {}) {
    assert(widthOf(s, size) <= max, `Text too wide: ${s}. Shorten it or adjust layout.`);
    const family = font === 'brush'
      ? "'STXingkai','Xingkai SC','KaiTi','Kaiti SC',serif"
      : font === 'rounded'
      ? "'YouYuan','Microsoft YaHei','Noto Sans CJK SC',sans-serif"
      : "'KaiTi','STKaiti','Kaiti SC','Noto Serif CJK SC',serif";
    this.add(`<text x="${N(x)}" y="${N(y)}" font-family="${family}" font-size="${size}" ` +
      `font-weight="${bold ? 700 : 400}" text-anchor="${anchor}" fill="${fill}" ` +
      `stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" ` +
      `paint-order="stroke">${esc(s)}</text>`);
  }
  brush(x, y, w, h, fill, opacity = 0.88, grain = true) {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const xx = x + w * i / 14;
      pts.push(`${i ? 'L' : 'M'} ${N(xx)} ${N(y + this.j(8))}`);
    }
    for (let i = 14; i >= 0; i--) {
      const xx = x + w * i / 14;
      pts.push(`L ${N(xx)} ${N(y + h + this.j(9))}`);
    }
    this.path(pts.join(' ') + ' Z', { fill, stroke: 'none', opacity });
    if (grain) for (let i = 0; i < Math.max(12, w / 17); i++) {
      const xx = x + 12 + this.rand() * (w - 24), yy = y + this.rand() * h;
      this.line(xx, yy, xx + 3 + this.rand() * 17, yy + this.j(2), 0.7,
        this.c.paper, 0.5);
    }
  }
  paper(dots = 600) {
    this.rect(0, 0, this.w, this.h, this.c.paper);
    for (let i = 0; i < dots; i++) {
      this.circle(this.rand() * this.w, this.rand() * this.h,
        0.25 + this.rand() * 0.9, i % 2 ? '#CBBEAB' : '#FFFFFF', 'none', 0,
        0.08 + this.rand() * 0.18);
    }
  }
  finish(label) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" ` +
      `viewBox="0 0 ${this.w} ${this.h}" data-mode="${this.mode}" role="img" ` +
      `aria-label="${esc(label)}">\n<title>${esc(label)}</title>\n` +
      this.elements.join('\n') + '\n</svg>\n';
  }
}

function sunRays(a, x, y, color, count = 6, radius = 25) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    a.line(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius,
      x + Math.cos(angle) * (radius + 12), y + Math.sin(angle) * (radius + 12),
      3, color);
  }
}
function smallDocument(a, x, y, color = PAINT.ink) {
  a.path(`M ${x} ${y} L ${x + 58} ${y} L ${x + 72} ${y + 14} L ${x + 72} ${y + 84} ` +
    `L ${x} ${y + 84} Z`, { fill: PAINT.cream, stroke: color, sw: 2.2 });
  a.path(`M ${x + 58} ${y} L ${x + 58} ${y + 14} L ${x + 72} ${y + 14}`,
    { stroke: color, sw: 1.8 });
  [30, 42, 54, 66].forEach((dy, i) => a.line(x + 12, y + dy,
    x + (i % 2 ? 57 : 51), y + dy, 1.6, '#8D9C9B'));
}
function paintedIcon(a, kind, x, y) {
  const k = kind || 'idea';
  if (k === 'idea') {
    sunRays(a, x - 30, y + 3, PAINT.orange, 7, 40);
    a.path(`M ${x - 64} ${y - 11} Q ${x - 62} ${y - 54} ${x - 29} ${y - 55} ` +
      `Q ${x + 7} ${y - 53} ${x + 7} ${y - 12} Q ${x + 3} ${y + 8} ${x - 17} ${y + 25} ` +
      `L ${x - 17} ${y + 37} L ${x - 47} ${y + 37} L ${x - 47} ${y + 25} Z`,
      { fill: '#F9D66A', stroke: PAINT.ink, sw: 2.4 });
    a.rect(x - 44, y + 38, 24, 9, PAINT.blue, PAINT.ink, 1.7, 3);
    smallDocument(a, x + 20, y - 42);
  } else if (k === 'sources') {
    a.ellipse(x - 35, y - 16, 44, 30, '#B4D6E8', PAINT.ink, 2.2);
    a.path(`M ${x - 59} ${y + 4} L ${x - 71} ${y + 31} L ${x - 39} ${y + 10}`,
      { fill: '#B4D6E8', stroke: PAINT.ink, sw: 2.1 });
    a.ellipse(x + 22, y + 20, 31, 24, '#F8DD87', PAINT.ink, 2.0);
    [-49, -34, -19].forEach((xx) => a.circle(x + xx, y - 17, 2.5, PAINT.ink));
    smallDocument(a, x + 45, y - 48);
  } else if (k === 'filter') {
    a.path(`M ${x - 72} ${y - 40} L ${x + 5} ${y - 40} L ${x - 19} ${y - 3} ` +
      `L ${x - 29} ${y + 8} L ${x - 29} ${y + 50} L ${x - 44} ${y + 50} ` +
      `L ${x - 44} ${y + 8} Z`, { fill: PAINT.blue, stroke: PAINT.ink, sw: 2.3 });
    a.circle(x + 40, y + 4, 29, '#EBDAE6', PAINT.ink, 2.5);
    a.line(x + 60, y + 24, x + 84, y + 48, 6, '#77679D');
  } else if (k === 'make') {
    a.rect(x - 70, y - 31, 87, 66, '#B7D6E8', PAINT.ink, 2.4, 6);
    a.rect(x - 52, y - 43, 37, 16, PAINT.cream, PAINT.ink, 2.2, 3);
    a.circle(x - 27, y + 2, 21, '#E5E7DF', PAINT.ink, 2.5);
    a.circle(x - 27, y + 2, 10, PAINT.blue, PAINT.ink, 1.8);
    a.rect(x + 37, y - 36, 33, 76, '#E3C58C', PAINT.ink, 2.1, 7);
    a.line(x + 41, y - 17, x + 66, y - 17, 2, PAINT.ink, 0, '3 4');
    a.path(`M ${x + 50} ${y + 1} L ${x + 65} ${y + 10} L ${x + 50} ${y + 20} Z`,
      { fill: PAINT.orange, stroke: PAINT.ink, sw: 1.5 });
  } else {
    a.path(`M ${x - 70} ${y - 10} L ${x + 16} ${y - 45} L ${x - 17} ${y + 36} ` +
      `L ${x - 37} ${y + 12} L ${x - 70} ${y - 10} Z`,
      { fill: PAINT.blue, stroke: PAINT.ink, sw: 2.5 });
    a.line(x - 37, y + 12, x + 16, y - 45, 1.8, PAINT.ink);
    a.circle(x + 58, y - 8, 31, PAINT.orange, PAINT.ink, 2.2);
    a.path(`M ${x + 50} ${y - 25} L ${x + 50} ${y + 9} L ${x + 73} ${y - 8} Z`,
      { fill: PAINT.cream, stroke: 'none' });
  }
}
function paintedCard(a, step, index, x, y, w, h) {
  a.rect(x + 3, y + 4, w, h, PAINT.cream, '#D8BB7E', 2.0, 23, 0.86);
  a.brush(x + 19, y + h - 25, w - 39, 8, '#E8D0A2', 0.23, false);
  a.rect(x + 12, y + 13, w - 24, h - 26, 'none', '#D6BA80', 1.6, 16);
  a.path(`M ${x + 16} ${y + 18} L ${x + w - 17} ${y + 15} L ${x + w - 16} ` +
    `${y + h - 19} L ${x + 18} ${y + h - 16} Z`,
    { stroke: '#E5C990', sw: 1.5, dash: '5 7' });
  a.circle(x + 36, y + 35, 29, PAINT.gold);
  a.text(index + 1, x + 36, y + 47, 34, { font: 'body', bold: true, max: 38 });
  if (h <= 150) {
    a.text(step.heading, x + 110, y + 52, 31,
      { font: 'body', bold: true, anchor: 'start', max: w - 120 });
    a.add(`<g transform="translate(${N(x + w / 2 + 12)} ${N(y + 96)}) scale(0.55)">`);
    paintedIcon(a, step.icon, 0, 0);
    a.add('</g>');
  } else {
    a.text(step.heading, x + w / 2 + 17, y + 51, 33,
      { font: 'body', bold: true, max: w - 95 });
    paintedIcon(a, step.icon, x + w / 2 + 15, y + 142);
  }
}
function filmRoll(a, x, y, flip = false) {
  a.rect(x - 22, y, 48, 109, '#D5B988', PAINT.ink, 2.3, 8);
  a.ellipse(x + 2, y, 24, 11, '#8B7E63', PAINT.ink, 2.0);
  a.ellipse(x + 2, y, 24, 6, '#E7D1A4', PAINT.ink, 1.5);
  for (let i = 0; i < 7; i++) {
    a.rect(x - 17 + (i % 2) * 2, y + 11 + i * 13, 35, 8,
      i % 3 ? '#EEDCA8' : PAINT.blue, 'none', 0, 1);
  }
  a.path(`M ${x + (flip ? -22 : 26)} ${y + 65} l ${flip ? -32 : 32} 16 ` +
    `l 0 45 l ${flip ? 32 : -32} -18 Z`,
    { fill: '#E4BD79', stroke: PAINT.ink, sw: 1.9 });
}
function machine(a, label) {
  a.ellipse(500, 873, 153, 22, '#A89677', 'none', 0, 0.21);
  a.path('M 470 596 L 530 596 L 539 685 L 461 685 Z',
    { fill: '#D5E6E6', stroke: PAINT.ink, sw: 3 });
  a.path('M 414 676 L 586 676 L 617 704 L 617 844 Q 611 865 589 865 ' +
    'L 411 865 Q 389 860 387 840 L 387 704 Z',
    { fill: '#E9D7AE', stroke: PAINT.ink, sw: 3.2 });
  a.rect(406, 698, 190, 144, '#BFD9DE', PAINT.ink, 2.8, 16);
  a.rect(418, 710, 164, 118, '#E5E0C8', '#9CA4A1', 1.5, 10, 0.72);
  a.path('M 454 650 L 546 650 L 528 706 Q 500 727 472 706 Z',
    { fill: '#9EC4D6', stroke: PAINT.ink, sw: 2.8 });
  a.ellipse(500, 649, 47, 14, '#E6EBE4', PAINT.ink, 2.5);
  a.ellipse(500, 548, 71, 72, '#D9C59C', PAINT.ink, 3);
  a.circle(500, 548, 59, '#C8DFE8', PAINT.ink, 2.5);
  a.circle(500, 548, 43, '#F5E8C9', PAINT.ink, 2.5);
  a.circle(500, 548, 31, '#A8CEDD', '#80989D', 2.2);
  a.text(label, 500, 559, 29, { font: 'body', bold: true, max: 58 });
  a.rect(414, 540, 12, 24, '#B3CBD1', PAINT.ink, 1.7, 4);
  a.rect(574, 540, 12, 24, '#B3CBD1', PAINT.ink, 1.7, 4);
  a.rect(351, 747, 36, 25, '#B3C8C5', PAINT.ink, 2.2, 6);
  a.rect(617, 747, 36, 25, '#B3C8C5', PAINT.ink, 2.2, 6);
  a.rect(458, 754, 90, 62, '#A1C8D6', PAINT.ink, 2.8, 6);
  a.path('M 489 766 L 489 802 L 520 784 Z',
    { fill: '#EEC765', stroke: PAINT.ink, sw: 1.6 });
  [438, 566].forEach((x) => [728, 751, 778, 807].forEach((y) =>
    a.circle(x, y, 3, PAINT.cream, PAINT.ink, 1.3)));
  a.circle(568, 788, 14, '#E5B967', PAINT.ink, 2.3);
  a.rect(423, 861, 26, 13, '#687D78', PAINT.ink, 2, 3);
  a.rect(558, 861, 26, 13, '#687D78', PAINT.ink, 2, 3);
  filmRoll(a, 337, 690);
  filmRoll(a, 661, 695, true);
  // Transparent watercolor washes and short pen hatching imply depth without raster art.
  a.path('M 395 712 Q 421 685 458 694 L 451 829 Q 416 835 399 817 Z',
    { fill: '#FFFFFF', stroke: 'none', opacity: 0.25 });
  for (let i = 0; i < 15; i++) {
    a.line(412 + i * 11, 836 + (i % 3) * 3, 417 + i * 11,
      835 + (i % 3) * 3, 1.0, '#7E9189');
  }
  for (let i = 0; i < 90; i++) {
    const x = 412 + a.rand() * 176, y = 707 + a.rand() * 125;
    a.path(`M ${N(x)} ${N(y)} l ${N(2 + a.rand() * 8)} ${N(a.j(2))}`,
      { stroke: i % 3 ? '#6E918E' : '#AF9169', sw: 0.7, opacity: 0.19 });
  }
}
export function buildPaintedFlow(data) {
  assert(data && typeof data.titleTop === 'string' && typeof data.titleAccent === 'string' &&
    typeof data.titleRest === 'string', '彩绘流程图 needs titleTop, titleAccent, titleRest');
  assert(Array.isArray(data.steps) && data.steps.length === 5,
    '彩绘流程图 starter needs exactly five steps');
  assert(Array.isArray(data.footerLines) && data.footerLines.length === 2,
    '彩绘流程图 needs two short footerLines');
  const a = new Art(1000, 1250, 'painted-flow', PAINT, data.seed);
  a.paper(1200);
  a.text(data.titleTop, 500, 139, 104, { font: 'brush', bold: true, max: 850 });
  const titleSize = 90;
  const whole = widthOf(data.titleAccent + data.titleRest, titleSize);
  assert(whole <= 880, 'Second title line too long');
  const start = (1000 - whole) / 2;
  a.text(data.titleAccent, start, 250, titleSize, { font: 'brush',
    fill: PAINT.green, anchor: 'start', max: widthOf(data.titleAccent, titleSize) + 1 });
  a.text(data.titleRest, start + widthOf(data.titleAccent, titleSize), 250,
    titleSize, { font: 'brush', anchor: 'start', max: widthOf(data.titleRest, titleSize) + 1 });
  a.brush(187, 265, 650, 17, PAINT.orange, 0.95);
  a.brush(115, 318, 770, 76, PAINT.green, 0.95);
  a.text(data.subtitle || '', 500, 372, 33, { font: 'body', fill: '#FFFFFF',
    bold: true, max: 720 });
  [[139, 335], [863, 337]].forEach(([x, y]) => sunRays(a, x, y, PAINT.green, 3, 26));
  const slots = [[56, 436, 272, 210], [672, 436, 272, 210],
    [56, 726, 272, 210], [672, 726, 272, 210], [372, 934, 256, 126]];
  data.steps.forEach((s, i) => {
    assert(typeof s.heading === 'string', `Step ${i + 1} heading missing`);
    paintedCard(a, s, i, ...slots[i]);
  });
  a.brush(362, 443, 276, 55, PAINT.gold, 0.81);
  a.text(data.centerTitle || '内容整理机', 500, 486, 37,
    { font: 'body', bold: true, max: 260 });
  machine(a, data.centerLabel || '主线');
  a.rect(86, 1094, 828, 131, PAINT.cream, '#D5AE64', 3.1, 27);
  a.rect(98, 1105, 805, 108, 'none', '#E2C17B', 1.6, 18);
  a.path('M 102 1110 L 895 1110 L 895 1209 L 101 1209 Z',
    { stroke: '#D3B36F', sw: 1.2, dash: '6 7' });
  a.rect(139, 1112, 139, 94, '#D1E3E4', PAINT.ink, 2.3, 8);
  a.path('M 147 1191 L 185 1148 L 211 1178 L 239 1135 L 267 1190 Z',
    { fill: PAINT.sage, stroke: PAINT.ink, sw: 1.5 });
  a.circle(238, 1144, 10, PAINT.orange);
  a.text(data.footerLines[0], 365, 1154, 32, {
    font: 'body', anchor: 'start', max: 495, bold: true });
  a.text(data.footerLines[1], 365, 1195, 30, {
    font: 'body', anchor: 'start', max: 495 });
  return { svg: a.finish(data.titleTop + data.titleAccent + data.titleRest),
    width: 1000, height: 1250 };
}

function roundedLeaf(a, x, y, color, flip = 1) {
  a.path(`M ${x} ${y + 64} Q ${x + 16 * flip} ${y + 30} ${x + 9 * flip} ${y} ` +
    `M ${x + 3 * flip} ${y + 45} Q ${x + 31 * flip} ${y + 8} ${x + 41 * flip} ${y + 12} ` +
    `M ${x + 8 * flip} ${y + 55} Q ${x + 40 * flip} ${y + 32} ${x + 52 * flip} ${y + 39}`,
    { stroke: color, sw: 3.2 });
  [[9, 11], [31, 10], [42, 38]].forEach(([dx, dy], i) =>
    a.ellipse(x + dx * flip, y + dy, 6, 15, color, 'none', 0, 0.85 - i * 0.1));
}
function sparkle(a, x, y, color, size = 16) {
  a.path(`M ${x} ${y - size} Q ${x + 3} ${y - 3} ${x + size} ${y} ` +
    `Q ${x + 3} ${y + 3} ${x} ${y + size} Q ${x - 3} ${y + 3} ` +
    `${x - size} ${y} Q ${x - 3} ${y - 3} ${x} ${y - size} Z`,
    { fill: color, stroke: 'none' });
}
function roundedIcon(a, kind, x, y) {
  const c = CARD;
  if (kind === 'calendar') {
    a.rect(x - 67, y - 41, 108, 85, '#FFFFFF', c.ink, 2.8, 9);
    a.rect(x - 67, y - 41, 108, 21, c.blue, c.ink, 2.3, 7);
    a.line(x - 44, y - 52, x - 44, y - 29, 4, c.ink);
    a.line(x + 19, y - 52, x + 19, y - 29, 4, c.ink);
    a.path(`M ${x - 45} ${y + 7} l 12 12 l 23 -31`,
      { stroke: c.ink, sw: 4.3 });
    a.circle(x + 53, y + 19, 32, '#FFFFFF', c.ink, 2.8);
    a.line(x + 53, y + 19, x + 53, y - 3, 2.5);
    a.line(x + 53, y + 19, x + 68, y + 27, 2.5);
  } else if (kind === 'brain') {
    a.path(`M ${x - 70} ${y - 2} Q ${x - 78} ${y - 34} ${x - 43} ${y - 39} ` +
      `Q ${x - 23} ${y - 64} ${x + 2} ${y - 40} Q ${x + 26} ${y - 58} ` +
      `${x + 39} ${y - 30} Q ${x + 68} ${y - 18} ${x + 54} ${y + 4} ` +
      `Q ${x + 47} ${y + 30} ${x + 13} ${y + 29} Q ${x - 20} ${y + 40} ` +
      `${x - 35} ${y + 21} Q ${x - 66} ${y + 27} ${x - 70} ${y - 2} Z`,
      { fill: c.yellow, stroke: c.ink, sw: 2.4 });
    a.path(`M ${x - 36} ${y - 20} Q ${x - 20} ${y - 5} ${x - 30} ${y + 9} ` +
      `M ${x + 8} ${y - 28} Q ${x - 5} ${y - 12} ${x + 6} ${y + 7} ` +
      `M ${x + 35} ${y - 13} Q ${x + 20} ${y - 11} ${x + 19} ${y + 15}`,
      { stroke: c.ink, sw: 1.9 });
    a.path(`M ${x + 4} ${y + 29} Q ${x + 17} ${y + 45} ${x + 10} ${y + 49}`,
      { stroke: c.ink, sw: 2 });
    [x - 59, x + 37].forEach((xx) => a.text('?', xx, y - 56, 29,
      { font: 'rounded', max: 25 }));
  } else if (kind === 'review') {
    [-47, -25, -3].forEach((dx, i) => {
      a.path(`M ${x + dx} ${y - 46 + i * 6} L ${x + dx + 66} ${y - 46 + i * 6} ` +
        `L ${x + dx + 66} ${y + 34 + i * 3} L ${x + dx} ${y + 34 + i * 3} Z`,
        { fill: i === 2 ? '#F5FFF7' : '#F6FCFB', stroke: c.ink, sw: 2 });
      a.line(x + dx + 12, y - 24 + i * 6, x + dx + 52, y - 24 + i * 6, 1.7);
    });
    a.path(`M ${x + 70} ${y + 6} Q ${x + 87} ${y - 37} ${x + 48} ${y - 45} ` +
      `M ${x + 48} ${y - 45} l 5 22 l 17 -14`, { stroke: c.ink, sw: 3.5 });
  } else {
    a.rect(x - 74, y - 25, 92, 66, c.pink, c.ink, 2.5, 12);
    a.circle(x - 28, y + 1, 15, '#FBE8DD', c.ink, 2);
    a.path(`M ${x - 48} ${y + 39} Q ${x - 28} ${y + 10} ${x - 8} ${y + 39}`,
      { fill: '#FFF5ED', stroke: c.ink, sw: 1.8 });
    a.path(`M ${x + 39} ${y - 13} Q ${x + 79} ${y - 17} ${x + 81} ${y + 25} ` +
      `Q ${x + 79} ${y + 44} ${x + 39} ${y + 40} Z`,
      { fill: c.pink, stroke: c.ink, sw: 2.4 });
    a.ellipse(x + 60, y + 43, 37, 6, c.pale);
    a.path(`M ${x + 45} ${y - 33} q -8 -12 0 -20 M ${x + 61} ${y - 32} q -8 -12 0 -20`,
      { stroke: c.ink, sw: 1.6 });
  }
}
function studyCard(a, card, index, x, y) {
  const c = CARD, w = 350, h = 301;
  a.path(`M ${x + 16} ${y + 13} Q ${x} ${y + 13} ${x} ${y + 34} ` +
    `L ${x} ${y + h - 25} Q ${x} ${y + h} ${x + 26} ${y + h} ` +
    `L ${x + w - 26} ${y + h} Q ${x + w} ${y + h} ${x + w} ${y + h - 26} ` +
    `L ${x + w} ${y + 33} Q ${x + w} ${y + 10} ${x + w - 20} ${y + 10}`,
    { stroke: c.ink, sw: 3.1 });
  a.line(x + 18, y + 10, x + 90, y + 10, 2.8);
  a.line(x + w - 82, y + 10, x + w - 22, y + 10, 2.8);
  roundedIcon(a, card.icon, x + w / 2, y + 30);
  const highlight = [c.blue, c.yellow, c.green, c.pink][index];
  a.brush(x + 34, y + 94, w - 68, 55, highlight, 0.86, false);
  a.text(card.heading, x + w / 2, y + 146, 56,
    { font: 'rounded', bold: true, stroke: c.ink, sw: 0.8, max: w - 48 });
  assert(Array.isArray(card.lines) && card.lines.length >= 1 && card.lines.length <= 2,
    `Card ${index + 1} needs 1–2 short lines`);
  card.lines.forEach((s, j) => a.text((j === 0 ? '• ' : '  ') + s,
    x + 25, y + 218 + j * 51, 35,
    { font: 'rounded', anchor: 'start', max: w - 48, stroke: c.ink, sw: 0.35 }));
}
export function buildStudyCards(data) {
  assert(data && typeof data.title === 'string', '清爽学习卡 needs title');
  assert(Array.isArray(data.cards) && data.cards.length === 4,
    '清爽学习卡 starter needs exactly four cards');
  const a = new Art(900, 1200, 'study-cards', CARD, data.seed);
  a.paper(470);
  a.path('M 164 50 Q 127 57 133 106 L 132 189 Q 134 242 192 252 ' +
    'L 219 253 Q 208 274 242 286 L 242 253 L 703 252 Q 768 249 770 193 ' +
    'L 770 111 Q 771 50 704 46 Q 426 26 164 50 Z',
    { stroke: CARD.ink, sw: 4.5 });
  a.text(data.title, 450, 170, 112, { font: 'rounded', bold: true,
    stroke: CARD.ink, sw: 1.5, max: 650 });
  a.rect(301, 203, 298, 64, CARD.paper); // Open the bubble baseline behind the subtitle.
  a.brush(308, 209, 286, 51, CARD.pale, 0.88, false);
  a.text(data.subtitle || '', 450, 254, 49,
    { font: 'rounded', bold: true, max: 350 });
  roundedLeaf(a, 49, 326, '#A7D1E3');
  roundedLeaf(a, 848, 319, '#E8D38A', -1);
  roundedLeaf(a, 53, 1047, '#B7DCBF');
  roundedLeaf(a, 842, 1052, '#E4B5C1', -1);
  [[74, 313], [809, 189], [481, 709], [837, 794], [96, 760]].forEach(([x, y], i) =>
    sparkle(a, x, y, [CARD.pink, CARD.green, CARD.yellow, CARD.blue][i % 4], 9 + (i % 3) * 4));
  for (let i = 0; i < 30; i++) {
    const x = 45 + a.rand() * 810, y = 282 + a.rand() * 830;
    if (x > 70 && x < 825 && ((y > 379 && y < 683) || (y > 778 && y < 1083))) continue;
    a.circle(x, y, 3 + a.rand() * 6,
      [CARD.blue, CARD.green, CARD.pink, CARD.yellow][i % 4], 'none', 0, 0.82);
  }
  data.cards.forEach((card, i) => {
    assert(typeof card.heading === 'string', `Card ${i + 1} heading missing`);
    studyCard(a, card, i, i % 2 ? 478 : 71, i < 2 ? 373 : 776);
  });
  a.path('M 370 1138 Q 380 1116 397 1138 Q 413 1112 426 1138 Q 425 1150 397 1170 Z',
    { fill: CARD.pink, stroke: CARD.ink, sw: 2.1 });
  a.text(data.footer || '', 575, 1169, 33,
    { font: 'rounded', bold: true, max: 340 });
  return { svg: a.finish(data.title), width: 900, height: 1200 };
}
