// Shared slide library for the Cisco ACI / SD-WAN / SD-Access beginner decks (pptxgenjs 4.x)
const fs = require('fs');
const pptxgen = require('pptxgenjs');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const sharp = require('sharp');
const fa = require('react-icons/fa');
const { applyTheme } = require('/mnt/skills/public/pptx/scripts/apply_theme.js');
const JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] }));

const FONT = 'Meiryo UI';
const THEME = {
  name: 'Wireless LAN',
  headFontFace: FONT,
  bodyFontFace: FONT,
  colors: {
    dk1: '1E2233', lt1: 'FFFFFF', dk2: '1D1B48', lt2: 'F1F0F9',
    accent1: '5A49C9', accent2: 'F2A541', accent3: '5B6178', accent4: 'B4ABF2',
    accent5: 'C8414F', accent6: '2E8B57', hlink: '5A49C9', folHlink: '5B6178',
  },
};
const HX = THEME.colors;
const W = 13.333, HH = 7.5, MX = 0.6, CW = 12.133;
const TOP = 1.75;      // content top
const BOT = 6.8;       // content bottom (no point box)
const BOT_P = 5.85;    // content bottom when a point box is used

const ICONS = [
  'FaServer', 'FaNetworkWired', 'FaCogs', 'FaShieldAlt', 'FaSitemap', 'FaCloud', 'FaCode', 'FaLayerGroup',
  'FaEye', 'FaRocket', 'FaRobot', 'FaBolt', 'FaLock', 'FaProjectDiagram', 'FaRoute', 'FaDatabase', 'FaUsers',
  'FaBuilding', 'FaCheckCircle', 'FaExclamationTriangle', 'FaLightbulb', 'FaTools', 'FaBook', 'FaClipboardList',
  'FaPlug', 'FaGlobe', 'FaChartLine', 'FaHeartbeat', 'FaKey', 'FaTags', 'FaFolderOpen', 'FaExchangeAlt', 'FaLink',
  'FaHdd', 'FaDesktop', 'FaWrench', 'FaSearch', 'FaFileAlt', 'FaSave', 'FaClock', 'FaUserShield', 'FaCubes',
  'FaRandom', 'FaBullseye', 'FaListOl', 'FaQuestionCircle', 'FaBrain', 'FaHandPaper', 'FaMapSigns', 'FaTimesCircle',
  'FaArrowsAlt', 'FaThList', 'FaFilter', 'FaFileContract', 'FaDoorOpen', 'FaWarehouse', 'FaStream', 'FaSyncAlt',
  'FaHistory', 'FaTerminal', 'FaBell', 'FaPowerOff', 'FaFlag', 'FaUserCog', 'FaVectorSquare', 'FaBoxOpen',
];
const ICON_COLORS = { w: 'FFFFFF', t: HX.accent1, n: HX.dk2, a: HX.accent2, r: HX.accent5, g: HX.accent6, m: HX.accent3 };

let _iconCache = null;
async function loadIcons() {
  if (_iconCache) return _iconCache;
  const out = {};
  const names = new Set(ICONS);
  try { const fs = require('fs'), path = require('path');
    fs.readdirSync(__dirname).filter((f) => /\.js$/.test(f) && f !== 'lib.js').forEach((f) => {
      (fs.readFileSync(path.join(__dirname, f), 'utf8').match(/'Fa[A-Z][A-Za-z0-9]+'/g) || []).forEach((m) => names.add(m.slice(1, -1))); });
  } catch (e) { /* ignore */ }
  for (const name of names) {
    const Comp = fa[name];
    if (!Comp) { console.warn('missing icon', name); continue; }
    for (const [k, hex] of Object.entries(ICON_COLORS)) {
      const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color: '#' + hex, size: 256 }));
      const buf = await sharp(Buffer.from(svg)).png().toBuffer();
      out[name + ':' + k] = 'image/png;base64,' + buf.toString('base64');
    }
  }
  _iconCache = out;
  return out;
}

// Decorative spine-leaf "fabric" motif for dark slides
async function motifPng(opacity = 1) {
  const w = 1400, h = 1050;
  let g = '';
  const aps = [[0.3, 0.42], [0.66, 0.3], [0.78, 0.7], [0.42, 0.78]];
  aps.forEach(([fx, fy], i) => { const cx = fx * w, cy = fy * h;
    [90, 170, 250, 330].forEach((r, k) => { g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#B4ABF2" stroke-opacity="${(0.34 - k * 0.07) * opacity}" stroke-width="4"/>`; });
    g += `<circle cx="${cx}" cy="${cy}" r="34" fill="#1D1B48" stroke="#B4ABF2" stroke-opacity="${0.9 * opacity}" stroke-width="5"/><circle cx="${cx}" cy="${cy}" r="14" fill="${i === 0 ? '#F2A541' : '#5A49C9'}" fill-opacity="${opacity}"/>`; });
  const wl = [[0.5, 0.12]]; wl.forEach(([fx, fy]) => { const x = fx * w, y = fy * h; g += `<rect x="${x - 90}" y="${y - 34}" width="180" height="68" rx="12" fill="#5A49C9" fill-opacity="${0.95 * opacity}" stroke="#B4ABF2" stroke-opacity="${0.8 * opacity}" stroke-width="4"/>`;
    aps.forEach(([ax, ay]) => { g = `<line x1="${x}" y1="${y}" x2="${ax * w}" y2="${ay * h}" stroke="#B4ABF2" stroke-opacity="${0.25 * opacity}" stroke-width="3" stroke-dasharray="14 10"/>` + g; }); });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${g}</svg>`;
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return 'image/png;base64,' + buf.toString('base64');
}

class Deck {
  constructor(opts, icons, motif, motifFaint) {
    this.opts = opts;
    this.icons = icons;
    const pres = new pptxgen();
    pres.layout = 'LAYOUT_WIDE';
    pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
    pres.title = opts.title;
    pres.subject = opts.subject || opts.title;
    pres.author = opts.author || 'Cisco 学習資料';
    this.pres = pres;
    const C = pres.SchemeColor;
    this.C = C;
    this.sec = null;

    pres.defineSlideMaster({
      title: 'TITLE',
      background: { color: C.text2 },
      objects: [
        { image: { x: 7.0, y: 1.3, w: 6.0, h: 4.5, data: motif } },
        { placeholder: { options: { name: 'kicker', type: 'body', x: 0.8, y: 1.45, w: 6.2, h: 0.5, fontSize: 16, bold: true, color: C.accent4, margin: 0, valign: 'middle' }, text: '' } },
        { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 2.05, w: 6.6, h: 1.9, fontSize: 44, bold: true, color: C.background1, margin: 0, valign: 'top', align: 'left' }, text: '' } },
        { placeholder: { options: { name: 'subtitle', type: 'body', x: 0.8, y: 4.0, w: 6.2, h: 1.2, fontSize: 22, color: C.background2, margin: 0, valign: 'top' }, text: '' } },
        { placeholder: { options: { name: 'meta', type: 'body', x: 0.8, y: 5.7, w: 6.2, h: 0.9, fontSize: 14, color: C.accent4, margin: 0, valign: 'top' }, text: '' } },
      ],
    });
    pres.defineSlideMaster({
      title: 'SECTION',
      background: { color: C.text2 },
      objects: [
        { image: { x: 7.4, y: 1.6, w: 5.6, h: 4.2, data: motifFaint } },
        { placeholder: { options: { name: 'num', type: 'body', x: 0.9, y: 1.7, w: 4, h: 1.3, fontSize: 72, bold: true, color: C.accent4, margin: 0, valign: 'bottom' }, text: '' } },
        { placeholder: { options: { name: 'title', type: 'title', x: 0.9, y: 3.1, w: 7.6, h: 1.1, fontSize: 40, bold: true, color: C.background1, margin: 0, valign: 'top', align: 'left' }, text: '' } },
        { placeholder: { options: { name: 'desc', type: 'body', x: 0.9, y: 4.3, w: 7.0, h: 1.4, fontSize: 18, color: C.background2, margin: 0, valign: 'top' }, text: '' } },
        { text: { text: opts.footer, options: { x: 0.9, y: 6.85, w: 8, h: 0.3, fontSize: 11, color: C.accent4, margin: 0 } } },
      ],
    });
    pres.defineSlideMaster({
      title: 'CONTENT',
      background: { color: C.background1 },
      margin: [0.5, 0.6, 0.6, 0.6],
      objects: [
        { placeholder: { options: { name: 'title', type: 'title', x: MX, y: 0.3, w: CW, h: 0.72, fontSize: 28, bold: true, color: C.text2, margin: 0, valign: 'middle', align: 'left' }, text: '' } },
        { placeholder: { options: { name: 'lead', type: 'body', x: MX, y: 1.04, w: CW, h: 0.5, fontSize: 16, color: C.accent1, margin: 0, valign: 'middle' }, text: '' } },
        { text: { text: opts.footer, options: { x: MX, y: 7.03, w: 9, h: 0.28, fontSize: 11, color: C.accent3, margin: 0 } } },
      ],
      slideNumber: { x: 11.93, y: 7.03, w: 0.8, h: 0.28, fontSize: 11, color: HX.accent3, align: 'right', margin: 0 },
    });
    pres.defineSlideMaster({
      title: 'END',
      background: { color: C.text2 },
      objects: [
        { image: { x: 7.0, y: 1.3, w: 6.0, h: 4.5, data: motifFaint } },
        { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 1.6, w: 6.4, h: 1.2, fontSize: 40, bold: true, color: C.background1, margin: 0, valign: 'top', align: 'left' }, text: '' } },
        { placeholder: { options: { name: 'body', type: 'body', x: 0.8, y: 3.0, w: 6.2, h: 3.4, fontSize: 18, color: C.background2, margin: 0, valign: 'top' }, text: '' } },
      ],
    });
  }

  section_(title) { this.pres.addSection({ title }); this.sec = title; }
  add(masterName) { return this.pres.addSlide({ masterName, sectionTitle: this.sec }); }

  // ---------- slide types ----------
  title({ kicker, title, subtitle, meta, notes }) {
    this.section_('表紙');
    const s = this.add('TITLE');
    s.addText(kicker, { placeholder: 'kicker' });
    s.addText(title, { placeholder: 'title' });
    s.addText(subtitle, { placeholder: 'subtitle' });
    s.addText(meta, { placeholder: 'meta' });
    if (notes) s.addNotes(notes);
    return s;
  }

  section(no, title, desc, notes) {
    this.section_(`${no} ${title}`);
    const s = this.add('SECTION');
    s.addText(no, { placeholder: 'num' });
    s.addText(title, { placeholder: 'title' });
    if (desc) s.addText(desc, { placeholder: 'desc' });
    if (notes) s.addNotes(notes);
    return s;
  }

  content(title, lead, notes) {
    const s = this.add('CONTENT');
    s.addText(title, { placeholder: 'title' });
    s.addText(lead || ' ', { placeholder: 'lead' });
    if (notes) s.addNotes(notes);
    return s;
  }

  end(title, lines, notes) {
    this.section_('おわりに');
    const s = this.add('END');
    s.addText(title, { placeholder: 'title' });
    const runs = lines.map((t, i) => ({ text: t, options: { bullet: { indent: 20 }, breakLine: i < lines.length - 1, paraSpaceAfter: 10 } }));
    s.addText(runs, { placeholder: 'body' });
    if (notes) s.addNotes(notes);
    return s;
  }

  agenda(title, lead, items, notes) {
    const s = this.content(title, lead, notes);
    const C = this.C;
    const n = items.length;
    const cols = n > 4 ? 2 : 1;
    const rows = Math.ceil(n / cols);
    const gap = 0.22;
    const cw = cols === 2 ? (CW - 0.4) / 2 : CW;
    const rh = Math.min(1.05, (BOT - TOP - gap * (rows - 1)) / rows);
    items.forEach((it, i) => {
      const col = Math.floor(i / rows), row = i % rows;
      const x = MX + col * (cw + 0.4), y = TOP + 0.1 + row * (rh + gap);
      this.box(s, { x, y, w: cw, h: rh, fill: C.background2 });
      this.tbox(s, it.no, { x: x + 0.2, y: y + (rh - 0.62) / 2, w: 0.62, h: 0.62, shape: 'oval', fill: C.accent1, color: C.background1, fontSize: 18, bold: true, align: 'center', valign: 'middle' });
      this.text(s, it.title, { x: x + 1.0, y: y + 0.1, w: cw - 1.2, h: 0.45, fontSize: 18, bold: true, color: C.text2, valign: 'middle' });
      if (it.desc) this.text(s, it.desc, { x: x + 1.0, y: y + 0.52, w: cw - 1.2, h: rh - 0.58, fontSize: 14, color: C.accent3, valign: 'top' });
    });
    return s;
  }

  // ---------- primitives ----------
  _shape(name) {
    const S = this.pres.shapes;
    return ({ rect: S.RECTANGLE, round: S.ROUNDED_RECTANGLE, oval: S.OVAL, chevron: S.CHEVRON, rarrow: S.RIGHT_ARROW, pent: S.PENTAGON, tri: S.ISOSCELES_TRIANGLE, darrow: S.DOWN_ARROW })[name] || S.ROUNDED_RECTANGLE;
  }

  text(s, text, o = {}) {
    const opt = Object.assign({ fontSize: 15, color: this.C.text1, valign: 'top', margin: 0, isTextBox: true, lang: 'ja-JP' }, o);
    s.addText(text, opt);
  }

  box(s, o) {
    const shape = this._shape(o.shape || 'round');
    const opt = { x: o.x, y: o.y, w: o.w, h: o.h, fill: { color: o.fill || this.C.background2 } };
    if (o.transparency != null) opt.fill.transparency = o.transparency;
    if (o.line) opt.line = { color: o.line, width: o.lineWidth || 1, dashType: o.dash || 'solid' };
    else opt.line = { type: 'none' };
    if ((o.shape || 'round') === 'round') opt.rectRadius = o.radius != null ? o.radius : 0.08;
    if (o.rotate) opt.rotate = o.rotate;
    if (o.name) opt.objectName = o.name;
    s.addShape(shape, opt);
  }

  tbox(s, text, o) {
    const shape = this._shape(o.shape || 'round');
    const opt = {
      x: o.x, y: o.y, w: o.w, h: o.h, shape,
      fill: { color: o.fill || this.C.background2 },
      fontSize: o.fontSize || 14, color: o.color || this.C.text1, bold: !!o.bold,
      align: o.align || 'center', valign: o.valign || 'middle', margin: o.margin != null ? o.margin : 4,
      lang: 'ja-JP',
    };
    if (o.transparency != null) opt.fill.transparency = o.transparency;
    if (o.line) opt.line = { color: o.line, width: o.lineWidth || 1, dashType: o.dash || 'solid' };
    else opt.line = { type: 'none' };
    if ((o.shape || 'round') === 'round') opt.rectRadius = o.radius != null ? o.radius : 0.08;
    if (o.name) opt.objectName = o.name;
    if (o.italic) opt.italic = true;
    if (o.paraSpaceAfter) opt.paraSpaceAfter = o.paraSpaceAfter;
    s.addText(text, opt);
  }

  icon(s, name, color, x, y, size) {
    const d = this.icons[name + ':' + color];
    if (!d) { console.warn('icon not loaded', name, color); return; }
    s.addImage({ data: d, x, y, w: size, h: size, altText: name.replace(/^Fa/, '') + ' icon' });
  }

  iconCircle(s, name, x, y, d, fill, iconColor = 'w') {
    this.box(s, { x, y, w: d, h: d, shape: 'oval', fill: fill || this.C.accent1 });
    const pad = d * 0.24;
    this.icon(s, name, iconColor, x + pad, y + pad, d - pad * 2);
  }

  num(s, n, x, y, d, fill, color) {
    this.tbox(s, String(n), { x, y, w: d, h: d, shape: 'oval', fill: fill || this.C.accent1, color: color || this.C.background1, bold: true, fontSize: Math.round(d * 30), margin: 0 });
  }

  line(s, x1, y1, x2, y2, o = {}) {
    let bx = x1, by = y1, ex = x2, ey = y2, begin = o.begin, end = o.end;
    if (ex < bx) { [bx, ex] = [ex, bx]; [by, ey] = [ey, by]; [begin, end] = [end, begin]; }
    const flipV = ey < by;
    const ln = { color: o.color || this.C.accent3, width: o.width || 1.5 };
    if (o.dash) ln.dashType = o.dash;
    if (begin) ln.beginArrowType = begin;
    if (end) ln.endArrowType = end;
    const opt = { x: bx, y: Math.min(by, ey), w: Math.max(ex - bx, 0), h: Math.max(Math.abs(ey - by), 0), line: ln };
    if (flipV) opt.flipV = true;
    s.addShape(this.pres.shapes.LINE, opt);
  }

  arrow(s, x1, y1, x2, y2, o = {}) { this.line(s, x1, y1, x2, y2, Object.assign({ end: 'triangle' }, o)); }

  chip(s, label, o) {
    this.tbox(s, label, Object.assign({ h: 0.34, fontSize: 12, bold: true, radius: 0.17, margin: 2 }, o));
  }

  // bullets: items = string | {head, text} | {text, sub:[...]}
  bullets(s, items, o) {
    const C = this.C;
    const fs = o.fontSize || 15;
    const runs = [];
    const psa = o.paraSpaceAfter != null ? o.paraSpaceAfter : 8;
    const total = items.length;
    items.forEach((it, i) => {
      const last = i === total - 1;
      const bullet = o.numbered ? { type: 'number', indent: 20 } : { indent: 18 };
      if (typeof it === 'string') {
        runs.push({ text: it, options: { bullet, breakLine: !last || false, paraSpaceAfter: psa } });
      } else if (it.head) {
        const hasSub = it.sub && it.sub.length;
        runs.push({ text: it.head, options: { bullet, bold: true, color: o.headColor || C.text2, paraSpaceAfter: psa, breakLine: false } });
        runs.push({ text: it.text ? '  ' + it.text : '', options: { breakLine: !last || hasSub } });
        if (hasSub) it.sub.forEach((t, j) => runs.push({ text: t, options: { bullet: { indent: 16 }, indentLevel: 1, fontSize: fs - 1, color: C.accent3, paraSpaceAfter: 4, breakLine: !(last && j === it.sub.length - 1) } }));
      } else {
        const hasSub = it.sub && it.sub.length;
        runs.push({ text: it.text, options: { bullet, paraSpaceAfter: psa, breakLine: !last || hasSub } });
        if (hasSub) it.sub.forEach((t, j) => runs.push({ text: t, options: { bullet: { indent: 16 }, indentLevel: 1, fontSize: fs - 1, color: C.accent3, paraSpaceAfter: 4, breakLine: !(last && j === it.sub.length - 1) } }));
      }
    });
    this.text(s, runs, { x: o.x, y: o.y, w: o.w, h: o.h, fontSize: fs, color: o.color || C.text1, valign: o.valign || 'top' });
  }

  // cards: items [{icon|num, head, body (string|array), fill, iconFill}]
  cards(s, items, o) {
    const C = this.C;
    const cols = o.cols || items.length;
    const rows = Math.ceil(items.length / cols);
    const gap = o.gap != null ? o.gap : 0.25;
    const cw = (o.w - gap * (cols - 1)) / cols;
    const ch = (o.h - gap * (rows - 1)) / rows;
    const d = o.iconSize || 0.55;
    const hs = o.headSize || 16, bs = o.bodySize || 14;
    items.forEach((it, i) => {
      const cx = o.x + (i % cols) * (cw + gap);
      const cy = o.y + Math.floor(i / cols) * (ch + gap);
      this.box(s, { x: cx, y: cy, w: cw, h: ch, fill: it.fill || o.fill || C.background2, line: it.line || o.line, name: `card-${i + 1}` });
      const pad = o.pad || 0.2;
      let tx = cx + pad, ty = cy + pad, tw = cw - pad * 2;
      if (o.layout === 'stack') {
        // icon on top, head below, body below
        if (it.icon) this.iconCircle(s, it.icon, cx + pad, cy + pad, d, it.iconFill || o.iconFill);
        else if (it.num != null) this.num(s, it.num, cx + pad, cy + pad, d, it.iconFill || o.iconFill);
        const hy = cy + pad + d + 0.12;
        const hh = o.headH || 0.42;
        this.text(s, it.head, { x: tx, y: hy, w: tw, h: hh, fontSize: hs, bold: true, color: C.text2, valign: 'middle' });
        if (it.body) this._body(s, it.body, { x: tx, y: hy + hh + 0.06, w: tw, h: cy + ch - (hy + hh + 0.06) - pad, fontSize: bs });
      } else {
        // icon left of head on the same row; body full width below
        const hasMark = it.icon || it.num != null;
        if (it.icon) this.iconCircle(s, it.icon, cx + pad, cy + pad, d, it.iconFill || o.iconFill);
        else if (it.num != null) this.num(s, it.num, cx + pad, cy + pad, d, it.iconFill || o.iconFill);
        const hx = hasMark ? cx + pad + d + 0.15 : tx;
        this.text(s, it.head, { x: hx, y: cy + pad, w: cx + cw - pad - hx, h: d, fontSize: hs, bold: true, color: C.text2, valign: 'middle' });
        if (it.body) this._body(s, it.body, { x: tx, y: cy + pad + d + 0.12, w: tw, h: ch - pad * 2 - d - 0.12, fontSize: bs });
      }
    });
  }

  _body(s, body, o) {
    if (Array.isArray(body)) this.bullets(s, body, { x: o.x, y: o.y, w: o.w, h: o.h, fontSize: o.fontSize, paraSpaceAfter: 4 });
    else this.text(s, body, { x: o.x, y: o.y, w: o.w, h: o.h, fontSize: o.fontSize, color: this.C.text1 });
  }

  table(s, header, rows, o) {
    const C = this.C;
    const fs = o.fontSize || 13;
    const data = [];
    if (header) data.push(header.map((t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: o.headFill || C.text2 }, fontSize: fs, valign: 'middle', lang: 'ja-JP' } })));
    rows.forEach((r, ri) => data.push(r.map((t, ci) => {
      const cell = (t && typeof t === 'object' && t.text !== undefined) ? t : { text: String(t) };
      const opts = Object.assign(
        { fontSize: fs, color: C.text1, valign: 'middle', fill: { color: ri % 2 ? C.background2 : C.background1 }, lang: 'ja-JP' },
        (ci === 0 && o.firstBold !== false) ? { bold: true, color: C.text2 } : {},
        cell.options || {},
      );
      return { text: cell.text, options: opts };
    })));
    const topt = { x: o.x, y: o.y, w: o.w, colW: o.colW, border: { type: 'solid', pt: 0.75, color: 'C9D3DC' }, margin: o.margin || [0.05, 0.1, 0.05, 0.1], autoPage: false };
    if (o.rowH) topt.rowH = o.rowH;
    s.addTable(data, topt);
  }

  point(s, text, label = 'POINT') {
    const C = this.C;
    this.box(s, { x: MX, y: 6.05, w: CW, h: 0.78, fill: C.accent2, transparency: 82, name: 'point-box' });
    this.chip(s, label, { x: MX + 0.18, y: 6.05 + (0.78 - 0.36) / 2, w: 1.0, h: 0.36, fill: C.accent2, color: C.text1, fontSize: 12 });
    this.text(s, text, { x: MX + 1.38, y: 6.08, w: CW - 1.55, h: 0.72, fontSize: 15, color: C.text1, valign: 'middle' });
  }

  // horizontal process flow
  flowH(s, steps, o) {
    const C = this.C;
    const n = steps.length;
    const gap = o.gap != null ? o.gap : 0.42;
    const bw = (o.w - gap * (n - 1)) / n;
    const d = o.numSize || 0.5;
    steps.forEach((st, i) => {
      const bx = o.x + i * (bw + gap);
      const fill = st.fill || o.fill || C.background2;
      this.box(s, { x: bx, y: o.y, w: bw, h: o.h, fill, name: `step-${i + 1}` });
      const head = st.head;
      if (o.numbered !== false) this.num(s, st.no || i + 1, bx + 0.16, o.y + 0.16, d, st.numFill || o.numFill);
      const hx = o.numbered !== false ? bx + 0.16 + d + 0.1 : bx + 0.16;
      this.text(s, head, { x: hx, y: o.y + 0.12, w: bx + bw - 0.12 - hx, h: Math.max(d + 0.08, o.headH || 0.58), fontSize: o.headSize || 15, bold: true, color: C.text2, valign: 'middle' });
      const by = o.y + 0.16 + Math.max(d, (o.headH || 0.58) - 0.04) + 0.12;
      if (st.body) this._body(s, st.body, { x: bx + 0.16, y: by, w: bw - 0.32, h: o.y + o.h - by - 0.12, fontSize: o.bodySize || 13.5 });
      if (i < n - 1) {
        const ax = bx + bw + 0.07, ay = o.y + o.h / 2 - 0.2;
        this.box(s, { x: ax, y: ay, w: gap - 0.14, h: 0.4, shape: 'chevron', fill: C.accent4 });
      }
    });
  }

  // vertical numbered steps
  stepsV(s, steps, o) {
    const C = this.C;
    const n = steps.length;
    const gap = o.gap != null ? o.gap : 0.12;
    const rh = (o.h - gap * (n - 1)) / n;
    const d = Math.min(0.5, rh - 0.1);
    const hw = o.headW || 3.0;
    steps.forEach((st, i) => {
      const y = o.y + i * (rh + gap);
      this.box(s, { x: o.x, y, w: o.w, h: rh, fill: st.fill || o.fill || C.background2, name: `vstep-${i + 1}` });
      this.num(s, st.no || i + 1, o.x + 0.15, y + (rh - d) / 2, d, st.numFill || o.numFill);
      this.text(s, st.head, { x: o.x + 0.15 + d + 0.15, y, w: hw, h: rh, fontSize: o.headSize || 15, bold: true, color: C.text2, valign: 'middle' });
      if (st.body) this.text(s, st.body, { x: o.x + 0.3 + d + hw + 0.1, y, w: o.w - (0.3 + d + hw + 0.1) - 0.15, h: rh, fontSize: o.bodySize || 14, valign: 'middle' });
    });
  }

  guiPath(s, path, o) {
    const C = this.C;
    const h = o.h || 0.5;
    this.box(s, { x: o.x, y: o.y, w: o.w, h, fill: C.text2, name: 'gui-path' });
    this.chip(s, o.label || 'GUI', { x: o.x + 0.12, y: o.y + (h - 0.32) / 2, w: 0.75, h: 0.32, fill: C.accent2, color: C.text1, fontSize: 11 });
    const txt = Array.isArray(path) ? path.join('  ›  ').replace(/  ›  →  ›  /g, '     →     ') : path;
    this.text(s, txt, { x: o.x + 1.0, y: o.y, w: o.w - 1.1, h, fontSize: o.fontSize || 14, color: C.background1, valign: 'middle', bold: true });
  }

  codeBox(s, code, o) {
    const C = this.C;
    this.box(s, { x: o.x, y: o.y, w: o.w, h: o.h, fill: C.text2, name: 'code-box' });
    if (o.label) this.text(s, o.label, { x: o.x + 0.2, y: o.y + 0.12, w: o.w - 0.4, h: 0.3, fontSize: 11, color: C.accent4, bold: true });
    this.text(s, code, { x: o.x + 0.2, y: o.y + (o.label ? 0.45 : 0.15), w: o.w - 0.4, h: o.h - (o.label ? 0.55 : 0.3), fontSize: Math.max(12, o.fontSize || 13), color: C.background1, fontFace: 'Courier New', lang: 'en-US' });
  }

  compare(s, left, right, o) {
    const C = this.C;
    const gap = o.gap != null ? o.gap : 0.5;
    const cw = (o.w - gap) / 2;
    [left, right].forEach((side, i) => {
      const x = o.x + i * (cw + gap);
      this.box(s, { x, y: o.y, w: cw, h: o.h, fill: side.bg || C.background2, name: `compare-${i ? 'right' : 'left'}` });
      this.tbox(s, side.head, { x, y: o.y, w: cw, h: 0.6, fill: side.color || C.accent3, color: C.background1, bold: true, fontSize: 17, radius: 0.08 });
      if (side.icon) this.icon(s, side.icon, 'w', x + 0.2, o.y + 0.12, 0.36);
      this.bullets(s, side.items, { x: x + 0.25, y: o.y + 0.8, w: cw - 0.5, h: o.h - 0.95, fontSize: o.fontSize || 15, paraSpaceAfter: o.psa != null ? o.psa : 8 });
    });
    if (o.vs !== false) this.tbox(s, o.vsText || 'VS', { x: o.x + cw + gap / 2 - 0.3, y: o.y + o.h / 2 - 0.3, w: 0.6, h: 0.6, shape: 'oval', fill: C.accent2, color: C.text1, bold: true, fontSize: 13, margin: 0 });
  }

  // device / object node for diagrams
  node(s, label, o) {
    const C = this.C;
    const K = {
      apic: { fill: C.accent2, color: C.text1 },
      spine: { fill: C.text2, color: C.background1 },
      leaf: { fill: C.accent1, color: C.background1 },
      server: { fill: C.background1, color: C.text1, line: C.accent3 },
      router: { fill: C.accent3, color: C.background1 },
      ghost: { fill: C.background1, color: C.accent3, line: C.accent3, dash: 'dash' },
      tenant: { fill: C.text2, color: C.background1 },
      vrf: { fill: C.accent3, color: C.background1 },
      bd: { fill: C.accent1, color: C.background1 },
      epg: { fill: C.accent2, color: C.text1 },
      contract: { fill: C.accent5, color: C.background1 },
      l3out: { fill: C.accent6, color: C.background1 },
      catc: { fill: C.accent1, color: C.background1 },
      wlc: { fill: C.accent1, color: C.background1 },
      ap: { fill: C.accent4, color: C.text2 },
      sw: { fill: C.accent3, color: C.background1 },
      client: { fill: C.background1, color: C.text1, line: C.accent3 },
      wan: { fill: C.text2, color: C.background1 },
      ise: { fill: C.accent6, color: C.background1 },
      border: { fill: C.text2, color: C.background1 },
      edge: { fill: C.accent1, color: C.background1 },
      fusion: { fill: C.accent3, color: C.background1 },
      host: { fill: C.background1, color: C.text1, line: C.accent3 },
      vn: { fill: C.accent3, color: C.background1 },
      sgt: { fill: C.accent2, color: C.text1 },
      soft: { fill: C.background2, color: C.text2 },
      white: { fill: C.background1, color: C.text2, line: C.accent4 },
    };
    const k = K[o.kind || 'soft'];
    const opt = { x: o.x, y: o.y, w: o.w, h: o.h, fill: o.fill || k.fill, color: o.color || k.color, bold: o.bold !== false, fontSize: o.fontSize || 13, line: o.line || k.line, dash: o.dash || k.dash, radius: o.radius != null ? o.radius : 0.07, margin: o.margin != null ? o.margin : 2 };
    if (o.sub) {
      this.tbox(s, [{ text: label, options: { bold: true, fontSize: o.fontSize || 13, breakLine: true } }, { text: o.sub, options: { bold: false, fontSize: o.subSize || 11 } }], opt);
    } else this.tbox(s, label, opt);
  }

  legend(s, items, x, y, o = {}) {
    const C = this.C;
    const rh = o.rh || 0.36;
    items.forEach((it, i) => {
      const yy = y + i * rh;
      this.box(s, { x, y: yy + 0.07, w: 0.36, h: rh - 0.14, fill: it.fill, line: it.line, radius: 0.04 });
      this.text(s, it.label, { x: x + 0.46, y: yy, w: o.w || 2.4, h: rh, fontSize: o.fontSize || 12, color: C.text1, valign: 'middle' });
    });
  }

  async save(file) {
    await this.pres.writeFile({ fileName: file });
    await applyTheme(file, THEME);
    // East Asian theme fonts so Japanese text follows the theme too
    const zip = await JSZip.loadAsync(fs.readFileSync(file));
    const part = 'ppt/theme/theme1.xml';
    let xml = await zip.file(part).async('string');
    // Theme fonts: Latin = Arial (present on Windows, Mac and iPhone); East Asian = Meiryo UI with
    // panose / pitch-family / charset hints so viewers without Meiryo UI (Apple Quick Look) fall back to a sans Gothic
    const LATIN = '<a:latin typeface="Arial" panose="020B0604020202020204" pitchFamily="34" charset="0"/>';
    const EA = `<a:ea typeface="${FONT}" panose="020B0604030504040204" pitchFamily="50" charset="-128"/>`;
    xml = xml.replace(/(<a:(?:major|minor)Font>)\s*<a:latin\b[^>]*\/>/g, `$1${LATIN}`)
      .replace(/(<a:(?:major|minor)Font>[\s\S]*?)<a:ea typeface="[^"]*"[^>]*\/>/g, `$1${EA}`)
      .replace(/<a:font script="Jpan" typeface="[^"]*"\s*\/>/g, `<a:font script="Jpan" typeface="${FONT}"/>`);
    zip.file(part, xml);
    // Slide-level repairs. Shape ids must be unique: pptxgenjs hard-codes id 25 for the slide number and
    // can reuse ids for tables, which makes Apple Quick Look (iPhone/iPad/Mac preview) draw shapes on the
    // wrong slide or drop them. Renumber every cNvPr id so each is unique across the whole package.
    let fixed = 0;
    const order = (n) => +n.match(/(\d+)\.xml$/)[1];
    const slides = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => order(a) - order(b));
    const layouts = Object.keys(zip.files).filter((n) => /^ppt\/(slideLayouts\/slideLayout|slideMasters\/slideMaster)\d+\.xml$/.test(n));
    const renumber = (sx, base) => { let k = 0; return sx.replace(/<p:cNvPr id="\d+"/g, () => `<p:cNvPr id="${base + (k++)}"`); };
    for (const name of slides) {
      let sx = await zip.file(name).async('string');
      // pptxgenjs writes a <a:pPr> before every run of a multi-run paragraph; only the first is valid
      sx = sx.replace(/(<\/a:r>|<a:br\/>)<a:pPr\b[^>]*?(?:\/>|>[\s\S]*?<\/a:pPr>)/g, (m, a) => { fixed++; return a; });
      sx = renumber(sx, order(name) * 1000 + 1);
      // all text is Japanese-first: tag runs ja-JP so viewers pick Japanese fonts
      sx = sx.replace(/lang="en-US"/g, 'lang="ja-JP"');
      zip.file(name, sx);
    }
    let li = 0;
    for (const name of layouts) {
      const sx = await zip.file(name).async('string');
      zip.file(name, renumber(sx, 900000 + (li++) * 1000 + 1));
    }
    // drop [Content_Types] overrides that point at parts that do not exist (pptxgenjs adds phantom slideMasters)
    let ct = await zip.file('[Content_Types].xml').async('string');
    ct = ct.replace(/<Override PartName="\/([^"]+)"[^>]*\/>/g, (m, p) => (zip.file(p) ? m : ''));
    zip.file('[Content_Types].xml', ct);
    this.fixedPPr = fixed;
    fs.writeFileSync(file, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  }
}

async function makeDeck(opts) {
  const icons = await loadIcons();
  const motif = await motifPng(1);
  const motifFaint = await motifPng(0.55);
  return new Deck(opts, icons, motif, motifFaint);
}

module.exports = { makeDeck, THEME, HX, W, HH, MX, CW, TOP, BOT, BOT_P };
