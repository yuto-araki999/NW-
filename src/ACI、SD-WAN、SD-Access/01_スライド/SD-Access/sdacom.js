// Compact slide builders shared by the SD-Access decks
const { MX, CW, TOP } = require('./lib');

// row height that fills the space a little (rows still grow when text wraps)
function autoRow(n, avail) { return Math.max(0.36, Math.min(0.58, 0.8 * avail / (n + 1))); }

function mk(d) {
  const C = d.C;
  const S = {
    // content slide + bullets (optionally a POINT)
    bul(title, lead, items, o = {}) {
      const s = d.content(title, lead, o.notes);
      d.bullets(s, items, { x: MX, y: TOP, w: o.w || CW, h: o.h || (o.point ? 4.1 : 4.9), fontSize: o.fs || 16, numbered: o.numbered });
      if (o.point) d.point(s, o.point, o.pointLabel);
      return s;
    },
    cards(title, lead, items, o = {}) {
      const s = d.content(title, lead, o.notes);
      d.cards(s, items, { x: MX, y: o.y || TOP, w: CW, h: o.h || (o.point ? 4.05 : 4.85), cols: o.cols || items.length, layout: o.layout, headSize: o.hs, bodySize: o.bs || 13.5, iconFill: o.iconFill });
      if (o.point) d.point(s, o.point, o.pointLabel);
      return s;
    },
    tbl(title, lead, head, rows, o = {}) {
      const s = d.content(title, lead, o.notes);
      d.table(s, head, rows, { x: MX, y: o.y || TOP, w: CW, colW: o.colW, fontSize: o.fs || 13, rowH: o.rowH || autoRow(rows.length, (o.point ? 4.0 : 4.85) - ((o.y || TOP) - TOP)) });
      if (o.point) d.point(s, o.point, o.pointLabel);
      return s;
    },
    flow(title, lead, steps, o = {}) {
      const s = d.content(title, lead, o.notes);
      d.flowH(s, steps, { x: MX, y: o.y || TOP + 0.2, w: CW, h: o.h || 3.4, bodySize: o.bs || 13 });
      if (o.below) d.bullets(s, o.below, { x: MX, y: (o.y || TOP + 0.2) + (o.h || 3.4) + 0.25, w: CW, h: 1.3, fontSize: 14 });
      if (o.point) d.point(s, o.point, o.pointLabel);
      return s;
    },
    cmp(title, lead, left, right, o = {}) {
      const s = d.content(title, lead, o.notes);
      d.compare(s, left, right, { x: MX, y: TOP, w: CW, h: o.h || (o.point ? 4.05 : 4.85) });
      if (o.point) d.point(s, o.point, o.pointLabel);
      return s;
    },
    steps(title, lead, steps, o = {}) {
      const s = d.content(title, lead, o.notes);
      d.stepsV(s, steps, { x: MX, y: TOP, w: CW, h: o.h || (o.point ? 4.05 : 4.85), headW: o.headW || 3.2, bodySize: o.bs });
      if (o.point) d.point(s, o.point, o.pointLabel);
      return s;
    },
    // code on the left, notes on the right
    cli(title, lead, code, items, o = {}) {
      const s = d.content(title, lead, o.notes);
      const cw = o.codeW || 7.0;
      d.codeBox(s, code, { x: MX, y: TOP, w: cw, h: o.h || (o.point ? 4.05 : 4.85), label: o.label || 'CLI', fontSize: o.cfs || 11.5 });
      if (items) d.bullets(s, items, { x: MX + cw + 0.3, y: TOP, w: CW - cw - 0.3, h: o.h || (o.point ? 4.05 : 4.85), fontSize: o.fs || 14 });
      if (o.point) d.point(s, o.point, o.pointLabel);
      return s;
    },
    // GUI path + field table
    gui(title, lead, path, head, rows, o = {}) {
      const s = d.content(title, lead, o.notes);
      d.guiPath(s, path, { x: MX, y: TOP, w: CW });
      d.table(s, head, rows, { x: MX, y: TOP + 0.62, w: CW, colW: o.colW, fontSize: o.fs || 12.5, rowH: o.rowH || autoRow(rows.length, (o.point ? 4.0 : 4.85) - 0.62) });
      if (o.point) d.point(s, o.point, o.pointLabel);
      return s;
    },
    // 「この資料で学ぶこと」: goals on the left, series on the right (cur = 0..3)
    intro(lead, goals, cur, notes) {
      const s = d.content('この資料で学ぶこと', lead, notes);
      d.text(s, 'ゴール', { x: MX, y: TOP, w: 6.6, h: 0.4, fontSize: 16, bold: true, color: C.accent1 });
      goals.forEach((g, i) => {
        const y = TOP + 0.5 + i * 1.08;
        d.box(s, { x: MX, y, w: 6.7, h: 0.92, fill: C.background2 });
        d.iconCircle(s, 'FaCheckCircle', MX + 0.18, y + 0.18, 0.56, C.accent1);
        d.text(s, g, { x: MX + 0.95, y, w: 5.65, h: 0.92, fontSize: 15, valign: 'middle' });
      });
      const rx = 7.75, rw = 4.98;
      d.text(s, 'シリーズ構成', { x: rx, y: TOP, w: rw, h: 0.4, fontSize: 16, bold: true, color: C.accent1 });
      [
        ['① SD-Accessとは・構成要素・基本概念', '目的・出来ること・LISP / VXLAN / SGT の考え方'],
        ['② SD-Accessの各機能・各項目', 'Catalyst Center と ISE の設定項目を 1 つずつ'],
        ['③ 設定・構築の流れ', 'シード → ISE 連携 → Design → LAN Automation → Policy → Fabric'],
        ['付録 構築ラボと手順書', '統合サンドボックスの SD-Access タブで一から構築'],
      ].forEach(([h, b], i) => {
        const y = TOP + 0.5 + i * 1.08, on = i === cur;
        d.box(s, { x: rx, y, w: rw, h: 0.92, fill: on ? C.accent1 : C.background2 });
        d.text(s, h, { x: rx + 0.2, y: y + 0.08, w: rw - 0.4, h: 0.38, fontSize: 14, bold: true, color: on ? C.background1 : C.text2, valign: 'middle' });
        d.text(s, (on ? '本資料:' : '') + b, { x: rx + 0.2, y: y + 0.46, w: rw - 0.4, h: 0.42, fontSize: 11.5, color: on ? C.background1 : C.accent3, valign: 'top' });
      });
      return s;
    },
    // SD-Access lab topology diagram, scaled into a box
    topo(s, o = {}) {
      const x0 = o.x != null ? o.x : MX, y0 = o.y != null ? o.y : TOP, w = o.w || 7.2, h = o.h || 4.3;
      const X = (fx) => x0 + fx * w, Y = (fy) => y0 + fy * h;
      const nw = o.nw || Math.min(1.5, w * 0.2), nh = o.nh || 0.48, fsz = o.fs || 11.5;
      const N = {
        catc: [0.14, 0.0, 'CATC', 'catc', 'Catalyst Center'], ise: [0.42, 0.0, 'ISE', 'ise', 'ISE 3.3'], srv: [0.70, 0.0, 'SRV1', 'host', 'DNS'],
        fus: [0.42, 0.24, 'FUSION', 'fusion', 'フュージョン'],
        br1: [0.17, 0.48, 'BORDER1', 'border', 'CP+Border'], br2: [0.67, 0.48, 'BORDER2', 'border', 'CP+Border'],
        e1: [0.17, 0.72, 'EDGE1', 'edge', 'Edge'], e2: [0.67, 0.72, 'EDGE2', 'edge', 'Edge'],
        emp: [0.0, 0.92, 'EMP-PC', 'host'], gst: [0.18, 0.92, 'GST-PC', 'host'], prn: [0.36, 0.92, 'PRN1', 'host'], con: [0.70, 0.92, 'CON-PC', 'host'],
      };
      const hide = o.hide || {};
      const hw = o.hw || Math.min(nw, w * 0.16);
      const W_ = (k) => (N[k][3] === 'host' && N[k][1] > 0.8 ? hw : nw);
      const ctr = (k) => { const n = N[k]; return [X(n[0]) + W_(k) / 2, Y(n[1]) + nh / 2]; };
      const L = (a, b, opt = {}) => { if (hide[a] || hide[b]) return; const p = ctr(a), q = ctr(b); d.line(s, p[0], p[1], q[0], q[1], Object.assign({ color: C.accent4, width: 1.6 }, opt)); };
      [['catc', 'fus'], ['ise', 'fus'], ['srv', 'fus'], ['fus', 'br1'], ['fus', 'br2'], ['e1', 'emp'], ['e1', 'gst'], ['e1', 'prn'], ['e2', 'con']].forEach((p) => L(p[0], p[1]));
      [['br1', 'e1'], ['br1', 'e2'], ['br2', 'e1'], ['br2', 'e2']].forEach((p) => L(p[0], p[1], { color: o.underlay || C.accent3, width: 2.2 }));
      if (o.fabric !== false) d.box(s, { x: X(0.12), y: Y(0.44), w: X(0.67) + nw - X(0.12) + 0.08, h: Y(0.72) + nh - Y(0.44) + 0.12, fill: C.accent4, transparency: 85, line: C.accent1, dash: 'dash', radius: 0.08 });
      if (o.fabric !== false) d.text(s, o.fabricLabel || 'ファブリック', { x: X(0.12) + 0.05, y: Y(0.44) - 0.3, w: 2.4, h: 0.3, fontSize: 11, bold: true, color: C.accent1 });
      Object.keys(N).forEach((k) => { if (hide[k]) return; const n = N[k], lab = (o.labels && o.labels[k]) || n[2];
        d.node(s, lab, { kind: n[3], x: X(n[0]), y: Y(n[1]), w: W_(k), h: nh, fontSize: fsz, sub: o.subs === false ? undefined : (o.subs && o.subs[k]) || n[4], subSize: 9 }); });
      return { X, Y, nw, nh, ctr };
    },
  };
  return S;
}
module.exports = { mk };
