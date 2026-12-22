// Compact slide builders shared by the 無線 LAN(Catalyst 9800)decks
// sdacom.js(SD-Access)と同じ作りに、無線の構成図・確認問題・出典のページを足したもの
const crypto = require('crypto');
const { MX, CW, TOP, BOT } = require('./lib');

const CHECKED = '2026年12月22日〜23日';
const APPENDIX = '無線LAN_コード別紙.md';

// row height that fills the space a little (rows still grow when text wraps)
function autoRow(n, avail) { return Math.max(0.36, Math.min(0.58, 0.8 * avail / (n + 1))); }

// 3 択の並べ替え(apply_review.py と同じ決め方:問題文の md5 で順列を選ぶ。choices[0] が正解)
function perms(n) {
  if (n === 1) return [[0]];
  const out = [];
  for (let i = 0; i < n; i++) perms(n - 1).forEach((p) => out.push([i].concat(p.map((x) => (x >= i ? x + 1 : x)))));
  return out;
}
function orderChoices(q) {
  const ps = perms(q.choices.length);
  const h = BigInt('0x' + crypto.createHash('md5').update(q.q, 'utf8').digest('hex'));
  const p = ps[Number(h % BigInt(ps.length))];
  return { choices: p.map((i) => q.choices[i]), ans: p.indexOf(0) };
}
const LETTERS = ['A', 'B', 'C', 'D'];
// 全角を 1、半角を 0.55 として幅を数える(折り返しの見積もり)
function emWidth(s) { let w = 0; for (const ch of s) w += /[\u0000-\u00ff]/.test(ch) ? 0.55 : 1; return w; }

function mk(d) {
  const C = d.C;
  const S = {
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
      if (o.below) d.bullets(s, o.below, { x: MX, y: (o.y || TOP + 0.2) + (o.h || 3.4) + 0.25, w: CW, h: o.belowH || 1.3, fontSize: 14 });
      if (o.point) d.point(s, o.point, o.pointLabel);
      return s;
    },
    cmp(title, lead, left, right, o = {}) {
      const s = d.content(title, lead, o.notes);
      d.compare(s, left, right, { x: MX, y: TOP, w: CW, h: o.h || (o.point ? 4.05 : 4.85), fontSize: o.fs, vs: o.vs });
      if (o.point) d.point(s, o.point, o.pointLabel);
      return s;
    },
    steps(title, lead, steps, o = {}) {
      const s = d.content(title, lead, o.notes);
      d.stepsV(s, steps, { x: MX, y: TOP, w: CW, h: o.h || (o.point ? 4.05 : 4.85), headW: o.headW || 3.2, bodySize: o.bs });
      if (o.point) d.point(s, o.point, o.pointLabel);
      return s;
    },
    // code on the left, notes on the right(コードは 12pt)
    cli(title, lead, code, items, o = {}) {
      const s = d.content(title, lead, o.notes);
      const cw = o.codeW || 7.0;
      const h = o.h || (o.point ? 4.05 : 4.85);
      d.codeBox(s, code, { x: MX, y: TOP, w: cw, h, label: o.label || 'CLI', fontSize: o.cfs || 12 });
      if (items) d.bullets(s, items, { x: MX + cw + 0.3, y: TOP, w: CW - cw - 0.3, h, fontSize: o.fs || 14 });
      if (o.point) d.point(s, o.point, o.pointLabel);
      return s;
    },
    // GUI path + field table
    gui(title, lead, path, head, rows, o = {}) {
      const s = d.content(title, lead, o.notes);
      d.guiPath(s, path, { x: MX, y: TOP, w: CW, fontSize: o.pfs });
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
        ['① 無線 LAN・WLC とは・構成要素・基本概念', '電波と規格・WLC と AP・CAPWAP・設定モデルの考え方'],
        ['② 各機能・各項目', 'WLAN・プロファイル・タグ・AAA・Web 認証・電波・冗長化'],
        ['③ 設定・構築の流れ', 'スイッチ → WLC → HA → AP → SSID → ISE → ゲスト → 拠点'],
        ['付録 構築ラボと手順書', '統合サンドボックスの「無線 LAN」タブで一から構築'],
      ].forEach(([h, b], i) => {
        const y = TOP + 0.5 + i * 1.08, on = i === cur;
        d.box(s, { x: rx, y, w: rw, h: 0.92, fill: on ? C.accent1 : C.background2 });
        d.text(s, h, { x: rx + 0.2, y: y + 0.08, w: rw - 0.4, h: 0.38, fontSize: 14, bold: true, color: on ? C.background1 : C.text2, valign: 'middle' });
        d.text(s, (on ? '本資料:' : '') + b, { x: rx + 0.2, y: y + 0.46, w: rw - 0.4, h: 0.42, fontSize: 11.5, color: on ? C.background1 : C.accent3, valign: 'top' });
      });
      return s;
    },
    // 構築ラボの構成図(本社・拠点・インターネット)
    topo(s, o = {}) {
      const x0 = o.x != null ? o.x : MX, y0 = o.y != null ? o.y : TOP, w = o.w || 7.4, h = o.h || 4.5;
      const nw = o.nw || Math.min(1.25, w * 0.155), nh = o.nh || 0.46, cw_ = o.cw || Math.min(1.05, w * 0.135), ch = 0.4, fsz = o.fs || 12;
      const X = (fx) => x0 + fx * (w - nw), Y = (fy) => y0 + fy * (h - nh);
      const N = {
        srv: [0.27, 0.0, 'SRV1', 'client'], ise: [0.5, 0.0, 'ISE', 'ise'], edge: [0.76, 0.0, 'EDGE', 'router'], ext: [1.0, 0.0, 'EXT-SRV', 'client'],
        wlc1: [0.0, 0.17, 'WLC1', 'wlc'], wlc2: [0.0, 0.47, 'WLC2', 'wlc'], core: [0.4, 0.32, 'CORE', 'sw'], brr: [0.92, 0.32, 'BR-RTR', 'router'],
        acc: [0.4, 0.58, 'ACC-HQ', 'sw'], brs: [0.92, 0.58, 'BR-SW', 'sw'],
        ap1: [0.26, 0.79, 'AP-HQ-01', 'ap'], ap2: [0.56, 0.79, 'AP-HQ-02', 'ap'], apb: [0.92, 0.79, 'AP-BR-01', 'ap'],
        c1: [0.06, 1.0, 'NOTE-STAFF', 'client'], c2: [0.25, 1.0, 'SALES1', 'client'], c3: [0.44, 1.0, 'DEV1', 'client'], c4: [0.63, 1.0, 'GUEST1', 'client'], c5: [0.92, 1.0, 'NOTE-BR', 'client'],
      };
      const hide = o.hide || {};
      const isC = (k) => /^c\d$/.test(k);
      const W_ = (k) => (isC(k) ? cw_ : nw), H_ = (k) => (isC(k) ? ch : nh);
      const pos = (k) => { const n = N[k]; return [X(n[0]) + (nw - W_(k)) / 2, Y(n[1]) + (nh - H_(k))]; };
      const ctr = (k) => { const p = pos(k); return [p[0] + W_(k) / 2, p[1] + H_(k) / 2]; };
      // 本社・拠点の枠
      if (o.sites !== false) {
        d.box(s, { x: X(0.0) - 0.08, y: Y(0.14) - 0.06, w: X(0.56) + nw - X(0.0) + 0.2, h: Y(1.0) + nh - Y(0.14) + 0.12, fill: C.background2, transparency: 30, line: C.accent4, dash: 'dash', radius: 0.08 });
        d.text(s, '本社', { x: X(0.0) - 0.04, y: Y(0.14) - 0.36, w: 1.2, h: 0.3, fontSize: 12, bold: true, color: C.accent1 });
        d.box(s, { x: X(0.92) - 0.1, y: Y(0.27) - 0.06, w: nw + 0.2, h: Y(1.0) + nh - Y(0.27) + 0.12, fill: C.background2, transparency: 30, line: C.accent4, dash: 'dash', radius: 0.08 });
        d.text(s, '拠点', { x: X(0.92) - 0.06, y: Y(0.27) - 0.36, w: 1.0, h: 0.3, fontSize: 12, bold: true, color: C.accent1 });
      }
      const L = (a, b, opt = {}) => { if (hide[a] || hide[b]) return; const p = ctr(a), q = ctr(b); d.line(s, p[0], p[1], q[0], q[1], Object.assign({ color: C.accent3, width: 1.6 }, opt)); };
      [['srv', 'core'], ['ise', 'core'], ['edge', 'core'], ['edge', 'ext'], ['wlc1', 'core'], ['wlc2', 'core'], ['core', 'acc'], ['acc', 'ap1'], ['acc', 'ap2'], ['brr', 'brs'], ['brs', 'apb']].forEach((p) => L(p[0], p[1]));
      L('core', 'brr', { color: C.text2, width: 2.2, dash: 'dash' });
      L('wlc1', 'wlc2', { color: C.accent2, width: 3 });
      if (o.capwap) L('ap1', 'wlc1', { color: C.accent1, width: 1.2, dash: 'sysDot' });
      [['ap1', 'c1'], ['ap1', 'c2'], ['ap2', 'c3'], ['ap2', 'c4'], ['apb', 'c5']].forEach((p) => L(p[0], p[1], { color: C.accent4, width: 1.6, dash: 'dash' }));
      Object.keys(N).forEach((k) => {
        if (hide[k]) return; const n = N[k], p = pos(k), lab = (o.labels && o.labels[k]) || n[2];
        d.node(s, lab, { kind: n[3], x: p[0], y: p[1], w: W_(k), h: H_(k), fontSize: isC(k) ? 11 : fsz, radius: 0.06 });
      });
      if (o.notes !== false) {
        const rp = ctr('wlc1'), rq = ctr('wlc2');
        d.text(s, 'RP', { x: rp[0] + 0.08, y: (rp[1] + rq[1]) / 2 - 0.15, w: 0.5, h: 0.3, fontSize: 11, bold: true, color: C.accent2 });
        const a = ctr('core'), b = ctr('brr');
        d.text(s, 'WAN', { x: (a[0] + b[0]) / 2 - 0.3, y: a[1] - 0.34, w: 0.6, h: 0.3, fontSize: 11, bold: true, color: C.text2, align: 'center' });
      }
      return { X, Y, nw, nh, ctr, pos };
    },
    // 確認問題(問題のページと答えのページ)
    quiz(no, title, qs) {
      const name = /^Phase/.test(no) ? `${no} ${title}` : title;
      const n = qs.length, gap = 0.18;
      const ch = Math.min((BOT - TOP - gap * (n - 1)) / n, 1.75);
      const s1 = d.content(`確認問題 ― ${name}`, 'この章の内容を思い出して、正しいものを 1 つ選びましょう(答えは次のページ)');
      const s2 = d.content(`確認問題の答え ― ${name}`, '答えと解説です。あいまいだったところは、この章のページに戻って確かめましょう');
      qs.forEach((q, i) => {
        const y = TOP + i * (ch + gap);
        const { choices, ans } = orderChoices(q);
        d.box(s1, { x: MX, y, w: CW, h: ch, fill: C.background2, name: `quiz-card-${i + 1}` });
        d.chip(s1, `Q${i + 1}`, { x: MX + 0.2, y: y + 0.16, w: 0.62, h: 0.4, fill: C.accent1, color: C.background1, fontSize: 14 });
        const qlines = Math.max(1, Math.ceil(emWidth(q.q) * 15 / 72 / (CW - 1.15)));
        const qh = 0.32 * qlines;
        d.text(s1, q.q, { x: MX + 1.0, y: y + 0.16, w: CW - 1.2, h: qh + 0.05, fontSize: 15, bold: true, color: C.text2 });
        const runs = [];
        choices.forEach((c, j) => {
          runs.push({ text: `${LETTERS[j]}  `, options: { bold: true, color: C.accent1 } });
          runs.push({ text: c, options: { color: C.text1, breakLine: j < choices.length - 1, paraSpaceAfter: 3 } });
        });
        d.text(s1, runs, { x: MX + 1.0, y: y + 0.16 + qh + 0.12, w: CW - 1.2, h: ch - qh - 0.35, fontSize: 14 });
        d.box(s2, { x: MX, y, w: CW, h: ch, fill: C.background2, name: `answer-card-${i + 1}` });
        d.chip(s2, `Q${i + 1}`, { x: MX + 0.2, y: y + 0.16, w: 0.62, h: 0.4, fill: C.accent1, color: C.background1, fontSize: 14 });
        d.text(s2, [
          { text: q.q, options: { fontSize: 13, color: C.accent3, breakLine: true, paraSpaceAfter: 4 } },
          { text: `答え ${LETTERS[ans]}  `, options: { fontSize: 15, bold: true, color: C.accent1 } },
          { text: q.choices[0], options: { fontSize: 15, bold: true, color: C.text2, breakLine: true, paraSpaceAfter: 4 } },
          { text: q.exp, options: { fontSize: 14, color: C.text1 } },
        ], { x: MX + 1.0, y: y + 0.16, w: CW - 1.2, h: ch - 0.3 });
      });
    },
    // 出典・参考資料(1 ページ 4 件)
    sources(target, items, o = {}) {
      const per = 4;
      const pages = [];
      for (let i = 0; i < items.length; i += per) pages.push(items.slice(i, i + per));
      d.section_('出典・参考資料');
      pages.forEach((page, pi) => {
        const t = '出典・参考資料' + (pages.length > 1 ? `(${pi + 1}/${pages.length})` : '');
        const s = d.content(t, `このシリーズの対象:${target}`);
        const bh = 1.0, gap = (BOT - 0.7 - TOP - bh * per) / (per - 1);
        page.forEach((it, k) => {
          const y = TOP + k * (bh + gap);
          d.box(s, { x: MX, y, w: 0.08, h: bh, fill: C.accent1, shape: 'rect', name: `src-bar-${k + 1}` });
          d.text(s, [
            { text: it.name, options: { fontSize: 14, bold: true, color: C.text2, breakLine: true, paraSpaceAfter: 2 } },
            { text: '対象の版:', options: { fontSize: 12, bold: true, color: C.accent3 } },
            { text: it.ver, options: { fontSize: 12, color: C.accent3, breakLine: true, paraSpaceAfter: 2 } },
            { text: it.url, options: { fontSize: 11, color: C.accent1, hyperlink: { url: it.url } } },
          ], { x: MX + 0.25, y, w: CW - 0.3, h: bh });
        });
        const note = [{ text: `確認日:${CHECKED}。リンク先は更新されることがあるので、使う前に最新の版を確かめてください`, options: { breakLine: o.code !== false } }];
        if (o.code !== false) note.push({ text: `この資料のコード・コマンドの例は、別紙「${APPENDIX}」にもまとめています(スマホで読みやすい形)` });
        d.text(s, note, { x: MX, y: BOT - 0.6, w: CW, h: 0.6, fontSize: 12, color: C.accent3, valign: 'bottom' });
      });
    },
  };
  return S;
}

// シリーズ共通の出典
const SOURCES = {
  target: 'Catalyst 9800(IOS XE Dublin 17.12.x)/ ISE 3.3 / Catalyst 9100 シリーズの AP',
  items: [
    { name: 'Cisco Catalyst 9800 Series Wireless Controller Software Configuration Guide, Cisco IOS XE Dublin 17.12.x', ver: 'IOS XE Dublin 17.12.x', url: 'https://www.cisco.com/c/en/us/td/docs/wireless/controller/9800/17-12/config-guide/b_wl_17_12_cg.html' },
    { name: 'Release Notes for Cisco Catalyst 9800 Series Wireless Controller, Cisco IOS XE Dublin 17.12.x', ver: 'IOS XE Dublin 17.12.x', url: 'https://www.cisco.com/c/en/us/td/docs/wireless/controller/9800/17-12/release-notes/rn-17-12-9800.html' },
    { name: 'Cisco Catalyst 9800 Series Configuration Best Practices', ver: '版の指定なし(IOS XE 17.x の推奨設定)', url: 'https://www.cisco.com/c/en/us/products/collateral/wireless/catalyst-9800-series-wireless-controllers/guide-c07-743627.html' },
    { name: 'Understand Catalyst 9800 Wireless Controllers Configuration Model(タグとプロファイル)', ver: 'IOS XE 16.10 以降', url: 'https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9800-series-wireless-controllers/213911-understand-catalyst-9800-wireless-contro.html' },
    { name: 'Configure High Availability SSO on Catalyst 9800 | Quick Start Guide(RP+RMI)', ver: 'IOS XE 17.12.3', url: 'https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9800-series-wireless-controllers/220277-configure-high-availability-sso-on-catal.html' },
    { name: 'Configure 802.1X Authentication on Catalyst 9800 Wireless Controller Series', ver: 'IOS XE 17.3.x / ISE 3.0(手順は 17.12 でも同じ)', url: 'https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9800-series-wireless-controllers/213919-configure-802-1x-authentication-on-catal.html' },
    { name: 'Configure Local Web Authentication with Local Authentication(9800)', ver: 'IOS XE 17.12.5', url: 'https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9800-series-wireless-controllers/224922-configure-local-web-with-local.html' },
    { name: 'Understand FlexConnect on Catalyst 9800 Wireless Controller', ver: 'IOS XE 17.9.x', url: 'https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9800-series-wireless-controllers/213945-understand-flexconnect-on-9800-wireless.html' },
    { name: 'Cisco Catalyst 9800 FlexConnect Branch Deployment Guide', ver: '版の指定なし', url: 'https://www.cisco.com/c/en/us/products/collateral/wireless/catalyst-9800-series-wireless-controllers/cat-9800-flexconnect-branch-deployment-guide-og.html' },
    { name: 'Cisco Catalyst 9800-40 Wireless Controller Data Sheet', ver: '9800-40(ハードウェア)', url: 'https://www.cisco.com/c/en/us/products/collateral/wireless/catalyst-9800-series-wireless-controllers/nb-06-cat9800-wirel-cont-data-sheet-ctp-en.html' },
    { name: 'Recommended Cisco IOS XE Releases for Catalyst 9800 Wireless LAN Controllers', ver: '推奨の版の一覧(随時更新)', url: 'https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9800-series-wireless-controllers/214749-tac-recommended-ios-xe-builds-for-wirele.html' },
    { name: 'Cisco ISE Administrator Guide, Release 3.3', ver: 'ISE 3.3', url: 'https://www.cisco.com/c/en/us/td/docs/security/ise/3-3/admin_guide/b_ise_admin_3_3.html' },
  ],
};

module.exports = { mk, SOURCES, CHECKED, APPENDIX, orderChoices };
