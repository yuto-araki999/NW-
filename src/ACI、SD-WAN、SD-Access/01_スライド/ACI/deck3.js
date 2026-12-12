// Deck 3: ACIの設定・作成の流れ
const { makeDeck, MX, CW, TOP } = require('./lib');

(async () => {
  const d = await makeDeck({
    title: 'Cisco ACI 入門③ 設定・作成の流れ',
    footer: 'Cisco ACI 入門 ③  設定・作成の流れ  |  APIC 6.1',
  });
  const C = d.C;
  let s;

  // procedure slide: GUI path + numbered steps (left) + parameter table (right)
  const proc = (title, lead, o, notes) => {
    const sl = d.content(title, lead, notes);
    d.guiPath(sl, o.gui, { x: MX, y: TOP, w: CW, h: 0.46, fontSize: 13 });
    const y = TOP + 0.6, bottom = o.point ? 5.88 : 6.8;
    const lw = o.lw || 4.2;
    d.box(sl, { x: MX, y, w: lw, h: bottom - y, fill: C.background2 });
    d.text(sl, '手順', { x: MX + 0.2, y: y + 0.12, w: lw - 0.4, h: 0.36, fontSize: 15, bold: true, color: C.accent1 });
    d.bullets(sl, o.steps, { x: MX + 0.2, y: y + 0.52, w: lw - 0.35, h: bottom - y - 0.6, fontSize: o.sfs || 14, numbered: true, paraSpaceAfter: 6 });
    const tx = MX + lw + 0.3, tw = CW - lw - 0.3;
    const base = o.colW || [0.3, 0.33, 0.37];
    const sum = base.reduce((a, b) => a + b, 0);
    const colW = base.map((v) => +(v * tw / sum).toFixed(3));
    colW[colW.length - 1] = +(tw - colW.slice(0, -1).reduce((a, b) => a + b, 0)).toFixed(3);
    const n = o.rows.length + 1;
    const rowH = o.rowH || Math.min(0.5, +((bottom - y - 0.15) / n).toFixed(2));
    d.table(sl, o.header || ['項目', '入力例', '補足'], o.rows, { x: tx, y, w: tw, colW, fontSize: o.fs || (o.rows.length <= 5 ? 13.5 : 12.5), rowH });
    if (o.point) d.point(sl, o.point);
    return sl;
  };

  // ---------------- 表紙・導入 ----------------
  d.title({
    kicker: 'Cisco ACI 学習シリーズ 3 / 3',
    title: 'Cisco ACI 入門 ③',
    subtitle: '設定・作成の流れ\n初期構築からテナント・外部接続まで',
    meta: '対象バージョン:APIC 6.1(x) / ACIモードスイッチ 16.1(x)\n前提:資料①②を読んでいること',
    notes: 'この資料では、まっさらな状態からACIファブリックを構築し、テナントを作ってサーバーと外部ネットワークが通信できるまでの流れを、順番どおりに解説します。',
  });

  s = d.content('この資料で作る構成', 'APIC×3・Spine×2・Leaf×4 のファブリックに、3層アプリ(Web・AP・DB)と外部接続を作ります',
    'ここで使うIPアドレスや名前は説明用の例です。実際の構築ではパラメータシート(Excel)に自社の値を記入して使ってください。');
  {
    d.box(s, { x: MX, y: TOP, w: 6.3, h: 4.1, fill: C.background2 });
    const sp = [[1.9, 'Spine 201'], [4.1, 'Spine 202']];
    const lf = [[0.8, 'Leaf 101'], [2.25, 'Leaf 102'], [3.7, 'Leaf 103'], [5.15, 'Leaf 104']];
    sp.forEach(([x]) => lf.forEach(([lx]) => d.line(s, x + 0.75, TOP + 0.75, lx + 0.65, TOP + 1.5, { color: C.accent1, width: 1.5 })));
    sp.forEach(([x, n]) => d.node(s, n, { kind: 'spine', x, y: TOP + 0.25, w: 1.5, h: 0.5, fontSize: 12 }));
    lf.forEach(([x, n]) => d.node(s, n, { kind: 'leaf', x, y: TOP + 1.5, w: 1.3, h: 0.5, fontSize: 12 }));
    [0.75, 1.5, 2.25].forEach((x, i) => { d.line(s, x + 0.33, TOP + 2.7, 1.45, TOP + 2.0, { color: C.accent3, width: 0.75 }); d.line(s, x + 0.33, TOP + 2.7, 2.9, TOP + 2.0, { color: C.accent3, width: 0.75 }); d.node(s, 'APIC' + (i + 1), { kind: 'apic', x, y: TOP + 2.7, w: 0.66, h: 0.42, fontSize: 10 }); });
    d.node(s, 'Web/AP/DB', { kind: 'server', x: 3.05, y: TOP + 2.7, w: 1.3, h: 0.42, fontSize: 11 });
    d.line(s, 3.7, TOP + 2.7, 1.45, TOP + 2.0, { color: C.accent3, width: 0.75 }); d.line(s, 3.7, TOP + 2.7, 2.9, TOP + 2.0, { color: C.accent3, width: 0.75 });
    d.node(s, '外部ルーター', { kind: 'router', x: 4.7, y: TOP + 2.7, w: 1.6, h: 0.42, fontSize: 11 });
    d.line(s, 5.5, TOP + 2.7, 4.35, TOP + 2.0, { color: C.accent3, width: 0.75 }); d.line(s, 5.5, TOP + 2.7, 5.8, TOP + 2.0, { color: C.accent3, width: 0.75 });
    d.text(s, 'Leaf101/102:APIC・サーバー(vPC) / Leaf103/104:ボーダーLeaf(L3Out)', { x: MX + 0.2, y: TOP + 3.3, w: 5.9, h: 0.65, fontSize: 12, color: C.text2 });
  }
  d.table(s, ['作るもの', '内容(例)'], [
    ['ファブリック', 'Fabric1 / Pod1 / TEP 10.0.0.0/16 / Infra VLAN 3967'],
    ['管理(OOB)', '192.168.10.0/24(APIC .11〜13、スイッチ .31〜44)'],
    ['テナント', 'TN_Sample / VRF_Prod'],
    ['BD・EPG', 'Web(10.1.1.0/24)・App(10.1.2.0/24)・DB(10.1.3.0/24)'],
    ['Contract', 'Ext→Web(80/443)、Web→App(8080)、App→DB(3306)'],
    ['L3Out', 'L3O_Core(OSPF Area 0 / Leaf103・104)'],
  ], { x: 7.15, y: TOP, w: 5.58, colW: [1.6, 3.98], fontSize: 13, rowH: 0.6 });
  d.point(s, '同じ値をパラメータシート(Excel)にも記入例として入れてあります。資料とシートを並べて読み進めてください');

  s = d.content('全体の流れ(ロードマップ)', '設計 → 物理 → APIC → スイッチ登録 → 共通設定 → アクセスポリシー → テナント → 外部接続 → 確認',
    'Phase 0〜4 は「最初に1回だけ」行う初期構築、Phase 5〜8 はサーバー追加などのたびに繰り返す作業です。');
  {
    const ph = [
      ['0', '設計', 'パラメータを決める'], ['1', '設置・配線', 'ラック搭載・ケーブル'], ['2', 'APIC初期設定', 'CIMC・クラスタ構築'], ['3', 'スイッチ登録', 'Fabric Membership'],
      ['4', '共通設定(Day0)', 'OOB・NTP・DNS・BGP RR'], ['5', 'アクセスポリシー', 'VLAN〜プロファイル'], ['6', 'テナント', 'VRF・BD・EPG・Contract'], ['7', '外部接続', 'L3Out'],
    ];
    const bw = (CW - 3 * 0.4) / 4;
    ph.forEach(([n, h, b], i) => {
      const row = Math.floor(i / 4), col = i % 4;
      const x = MX + col * (bw + 0.4), y = TOP + row * 2.05;
      const initial = i <= 4;
      d.box(s, { x, y, w: bw, h: 1.7, fill: initial ? C.background2 : C.accent1, transparency: initial ? undefined : 85 });
      d.tbox(s, 'Phase ' + n, { x: x + 0.18, y: y + 0.18, w: 1.3, h: 0.4, fill: initial ? C.text2 : C.accent1, color: C.background1, bold: true, fontSize: 12, radius: 0.2 });
      d.text(s, h, { x: x + 0.18, y: y + 0.68, w: bw - 0.36, h: 0.45, fontSize: 17, bold: true, color: C.text2 });
      d.text(s, b, { x: x + 0.18, y: y + 1.12, w: bw - 0.36, h: 0.45, fontSize: 13, color: C.accent3 });
      if (col < 3) d.box(s, { x: x + bw + 0.08, y: y + 0.65, w: 0.24, h: 0.4, shape: 'chevron', fill: C.accent4 });
    });
  }
  d.chip(s, '初期構築(1回だけ):Phase 0〜4', { x: MX, y: TOP + 4.25, w: 3.6, h: 0.4, fill: C.text2, color: C.background1, fontSize: 12 });
  d.chip(s, '繰り返し作業:Phase 5〜8(確認)', { x: MX + 3.8, y: TOP + 4.25, w: 3.6, h: 0.4, fill: C.accent1, color: C.background1, fontSize: 12 });
  d.text(s, 'Phase 8:動作確認・運用(最後に必ず)', { x: MX + 7.6, y: TOP + 4.25, w: 4.5, h: 0.4, fontSize: 13, bold: true, color: C.accent2, valign: 'middle' });

  s = d.content('GUIメニューの地図', 'APIC GUI の上部メニューと、そこで行う主な作業',
    '6.1では次世代GUIのプレビューも用意されていますが、設定変更は従来のGUIで行います(プレビューは閲覧のみ)。');
  d.table(s, ['メニュー', '主な作業', 'この資料での Phase'], [
    ['System', 'ダッシュボード、Controllers(クラスタ状態)、System Settings(BGP RR 等)', 'Phase 2・4'],
    ['Tenants', 'VRF・BD・EPG・Contract・L3Out、mgmt テナント(OOBアドレス)', 'Phase 4・6・7'],
    ['Fabric', 'Inventory(スイッチ登録・トポロジ)、Fabric Policies、Access Policies', 'Phase 3・4・5'],
    ['Virtual Networking', 'VMMドメイン(vCenter 連携など)', '(応用)'],
    ['Admin', 'AAA、ファームウェア、Import/Export(バックアップ)、Config Rollback', 'Phase 4・8'],
    ['Operations', 'Visibility & Troubleshooting、Capacity Dashboard、EP Tracker', 'Phase 8'],
    ['Apps / Integrations', 'アプリの追加、外部製品との連携', '(応用)'],
  ], { x: MX, y: TOP, w: CW, colW: [2.4, 7.6, 2.133], fontSize: 13.5, rowH: 0.48 });
  d.point(s, '「物理の部品は Fabric、論理の部品は Tenants、全体の設定は System」と覚えると迷いにくくなります');

  d.agenda('目次', 'Phase 0 から Phase 8 まで、順番どおりに進みます', [
    { no: '0', title: '設計・パラメータ決め', desc: '後から変えられない値に注意' },
    { no: '1', title: '設置・配線', desc: '配線図とチェックリスト' },
    { no: '2', title: 'APIC 初期セットアップ', desc: 'CIMC・コンソール・クラスタ構築' },
    { no: '3', title: 'スイッチの登録', desc: 'Fabric Membership で登録' },
    { no: '4', title: '共通設定(Day0)', desc: 'OOB・NTP・DNS・BGP RR・推奨設定' },
    { no: '5', title: 'アクセスポリシー', desc: 'VLANプール〜スイッチプロファイル' },
    { no: '6', title: 'テナント', desc: 'VRF・BD・EPG・Contract' },
    { no: '7', title: '外部接続(L3Out)', desc: 'OSPF で外部ルーターと接続' },
    { no: '8', title: '動作確認・運用', desc: 'CLI・切り分け・変更の進め方' },
    { no: '+', title: '付録・まとめ', desc: 'REST API での自動化' },
  ]);

  // ---------------- Phase 0 ----------------
  d.section('Phase 0', '設計・パラメータ決め', '構築を始める前に、必要な値をすべて決めてパラメータシートに書き出します');

  s = d.content('事前に決めるパラメータ一覧', '初期構築で必要になる値です。特に「変更不可」の項目は慎重に決めます',
    'Fabric ID はGUIのクラスタ構築では既定値(1)が使われます。変更するにはファブリックの再構築が必要です。');
  d.table(s, ['項目', '設定例', '補足', '後から変更'], [
    ['Fabric Name', 'ACI-Fabric1', 'ファブリックの名前', { text: '△ 原則変更しない', options: { color: C.accent2, bold: true } }],
    ['Fabric ID', '1', 'GUI構築では既定値1', { text: '✕ 不可', options: { color: C.accent5, bold: true } }],
    ['Cluster Size', '3', 'APICの台数(1・3〜9)', '◯ 可(追加・削減)'],
    ['Pod ID', '1', '最初のPodは1', '—'],
    ['TEP Pool', '10.0.0.0/16', 'ファブリック内部用。既存IPと重複不可', { text: '✕ 不可', options: { color: C.accent5, bold: true } }],
    ['Infrastructure VLAN', '3967', 'ファブリック内部用VLAN(既定3914)', { text: '✕ 不可', options: { color: C.accent5, bold: true } }],
    ['GIPo Pool', '225.0.0.0/15', 'BDのマルチキャスト用(既定値)', { text: '✕ 不可', options: { color: C.accent5, bold: true } }],
    ['OOB管理サブネット', '192.168.10.0/24', 'APIC・スイッチの管理アドレス', '◯ 可'],
    ['BGP AS番号', '65001', 'ファブリック内部MP-BGP用', '△ 影響大'],
    ['NTP / DNS', '192.168.100.1・.2 / .53', '管理ネットワーク上のサーバー', '◯ 可'],
  ], { x: MX, y: TOP, w: CW, colW: [2.6, 2.8, 4.4, 2.333], fontSize: 13, rowH: 0.45 });

  s = d.content('後から変更できない重要パラメータ', 'この4つは変更するとファブリックの作り直し(全消去)が必要です',
    'TEPプールはInfra(ファブリック内部)で使うだけですが、管理網やサーバー網など既存のネットワークと重複すると通信できなくなるため、社内で未使用の範囲を確保します。');
  d.cards(s, [
    { icon: 'FaNetworkWired', head: 'TEP Pool(例:10.0.0.0/16)', body: ['ファブリック内部の通信用アドレス', '既存のネットワークと絶対に重複させない', 'サイズは /19 以上(例:/16)を推奨', '規模(ノード数)に影響する'], iconFill: C.accent5 },
    { icon: 'FaTags', head: 'Infra VLAN(例:3967)', body: ['ファブリック内部用のVLAN番号', 'GUIの既定値は3914', '既存網やサーバーで使っていない番号を選ぶ', 'VMM連携などでホストまで届く場合もある'], iconFill: C.accent5 },
    { icon: 'FaRandom', head: 'GIPo Pool(225.0.0.0/15)', body: ['BDのBUM通信に使うマルチキャスト範囲', '既定値(/15固定)でよいことが多い', '他のマルチキャスト用途と重複させない'], iconFill: C.accent5 },
    { icon: 'FaFlag', head: 'Fabric ID / Fabric Name', body: ['Fabric ID は既定値1が一般的', 'クラスタ内の全APICで同じ値', '名前は命名規則に合わせて決める'], iconFill: C.accent5 },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 4, layout: 'stack', iconSize: 0.6, headSize: 14, bodySize: 13.5, gap: 0.22 });
  d.point(s, '迷ったら「社内のIP・VLAN管理台帳で未使用を確認 → パラメータシートに記入 → レビュー」の順で決めましょう');

  s = d.content('ノードID と 命名規則の例', '番号と名前のルールを最初に決めておくと、運用がずっと楽になります',
    'Cisco のガイドでは、ノードIDは101以上(1〜100はAPIC用に予約)とされています。LeafとSpineで番号帯を分けるのが一般的です。');
  d.table(s, ['機器', 'ノードID', 'ホスト名の例'], [
    ['APIC', '1 〜 3', 'apic1 〜 apic3'],
    ['Leaf', '101 〜 199', 'LF101 〜 LF104'],
    ['Spine', '201 〜 299', 'SP201・SP202'],
    ['vPCペア', 'ID 10 〜', 'VPC_101_102'],
  ], { x: MX, y: TOP, w: 5.0, colW: [1.4, 1.5, 2.1], fontSize: 14, rowH: 0.6 });
  d.table(s, ['オブジェクト', '接頭辞', '例'], [
    ['Tenant / VRF', 'TN_ / VRF_', 'TN_Sample / VRF_Prod'],
    ['BD / AP / EPG', 'BD_ / AP_ / EPG_', 'BD_Web / AP_WebShop'],
    ['Contract / Filter', 'CON_ / FLT_', 'CON_Web-App / FLT_TCP8080'],
    ['L3Out / Ext EPG', 'L3O_ / EXT_', 'L3O_Core / EXT_All'],
    ['VLANプール / ドメイン', 'VLP_ / ○○_DOM_', 'VLP_Phys_Static'],
    ['AAEP / IFポリシーG', 'AAEP_ / IPG_', 'AAEP_Servers / IPG_vPC_…'],
    ['IF / SWプロファイル', 'IFP_ / SWP_', 'IFP_LF101-102 / SWP_…'],
  ], { x: 5.85, y: TOP, w: 6.88, colW: [2.15, 1.6, 3.13], fontSize: 12, rowH: 0.44 });
  d.point(s, 'オブジェクト名は作成後に変更できません。「種類が分かる接頭辞+用途」のルールで統一しましょう');

  s = d.content('パラメータシート(Excel)との対応', '各 Phase で使うシートを、パラメータシートの番号でまとめています',
    'パラメータシートは「機器(1x)」「ファブリック(2x)」「アクセスポリシー(3x)」「テナント(4x)」「外部接続(5x)」の番号順に並んでいます。');
  d.table(s, ['Phase', '作業', '使うシート'], [
    ['Phase 0・1', '設計・設置・配線', '10_機器一覧 / 11_APIC / 12_Spine / 13_Leaf / 14_配線表'],
    ['Phase 2', 'APIC初期設定', '20_ファブリック初期設定 / 11_APIC'],
    ['Phase 3', 'スイッチ登録', '12_Spine / 13_Leaf'],
    ['Phase 4', '共通設定(Day0)', '21_ファブリックポリシー / 22_システム設定 / 23_mgmt'],
    ['Phase 5', 'アクセスポリシー', '30_VLANPool 〜 36_スイッチプロファイル'],
    ['Phase 6', 'テナント', '40_Tenant / 41_VRF / 42_BD / 43_AP_EPG / 44_StaticPort / 45_Filter / 46_Contract'],
    ['Phase 7', '外部接続', '50_L3Out / 51_ExternalEPG'],
  ], { x: MX, y: TOP, w: CW, colW: [1.8, 2.6, 7.733], fontSize: 13.5, rowH: 0.5 });
  d.point(s, 'まずシートに値を書き、レビューしてから構築する ― 「シートが正」の状態を保つと、変更や引き継ぎが楽になります');

  // ---------------- Phase 1 ----------------
  d.section('Phase 1', '設置・配線', '機器をラックに搭載し、配線ルールどおりにケーブルをつなぎます');

  s = d.content('配線図', 'ファブリック(Spine-Leaf)・APIC・管理網(OOB)・サーバー・外部ルーターの接続',
    'APICのファブリック用ポート(eth2-1 / eth2-2)は、2台のLeafに1本ずつ接続します。APICのOOB管理ポートとCIMCは管理用スイッチへ接続します。');
  {
    const sp = [[3.0, 'SP201'], [5.8, 'SP202']];
    const lf = [[0.8, 'LF101'], [2.85, 'LF102'], [5.2, 'LF103'], [7.25, 'LF104']];
    sp.forEach(([x]) => lf.forEach(([lx]) => d.line(s, x + 0.8, TOP + 0.6, lx + 0.75, TOP + 1.45, { color: C.accent1, width: 1.75 })));
    sp.forEach(([x, n]) => d.node(s, n, { kind: 'spine', x, y: TOP + 0.1, w: 1.6, h: 0.5, sub: 'Spine' }));
    lf.forEach(([x, n]) => d.node(s, n, { kind: 'leaf', x, y: TOP + 1.45, w: 1.5, h: 0.5, sub: 'Leaf' }));
    d.text(s, 'Leaf ⇔ Spine:\n100G(ファブリックポート)', { x: MX, y: TOP + 0.1, w: 2.3, h: 0.55, fontSize: 11, color: C.accent1, bold: true });
    const ey = TOP + 2.75;
    [0.6, 1.5, 2.4].forEach((x, i) => {
      d.line(s, x + 0.4, ey, 1.55, TOP + 1.95, { color: C.accent3, width: 1 });
      d.line(s, x + 0.4, ey, 3.6, TOP + 1.95, { color: C.accent3, width: 1 });
      d.node(s, 'APIC' + (i + 1), { kind: 'apic', x, y: ey, w: 0.8, h: 0.45, fontSize: 11 });
    });
    d.text(s, '25G × 2(別々のLeafへ)', { x: 0.6, y: ey + 0.5, w: 2.6, h: 0.3, fontSize: 11, color: C.accent3, bold: true });
    d.node(s, 'サーバー', { kind: 'server', x: 3.55, y: ey, w: 1.3, h: 0.45, fontSize: 11 });
    d.line(s, 4.2, ey, 1.55, TOP + 1.95, { color: C.accent3, width: 1.25 });
    d.line(s, 4.2, ey, 3.6, TOP + 1.95, { color: C.accent3, width: 1.25 });
    d.text(s, '25G vPC', { x: 3.55, y: ey + 0.5, w: 1.3, h: 0.3, fontSize: 11, color: C.accent3, bold: true, align: 'center' });
    d.node(s, '外部ルーター', { kind: 'router', x: 6.15, y: ey, w: 1.8, h: 0.45, fontSize: 11 });
    d.line(s, 7.05, ey, 5.95, TOP + 1.95, { color: C.accent3, width: 1.25 });
    d.line(s, 7.05, ey, 8.0, TOP + 1.95, { color: C.accent3, width: 1.25 });
    d.text(s, '10G(eth1/48)', { x: 6.15, y: ey + 0.5, w: 1.8, h: 0.3, fontSize: 11, color: C.accent3, bold: true, align: 'center' });
    d.node(s, 'OOB管理スイッチ', { kind: 'white', x: 9.3, y: TOP + 0.1, w: 3.4, h: 0.55, fontSize: 13 });
    d.box(s, { x: 9.3, y: TOP + 0.8, w: 3.43, h: 3.1, fill: C.background2 });
    d.bullets(s, [
      { head: '管理網(OOB)へ:', text: '全スイッチの mgmt0、APIC の OOB ポート、APIC の CIMC' },
      { head: 'APIC:', text: 'ファブリック用 eth2-1 / eth2-2 を別々の Leaf へ' },
      { head: 'Leaf-Spine:', text: '各Leafの上位(ファブリック)ポートで全Spineへ' },
      { head: '速度:', text: 'APIC と Leaf のポート速度をそろえる' },
    ], { x: 9.45, y: TOP + 0.9, w: 3.15, h: 2.95, fontSize: 12.5, paraSpaceAfter: 6 });
  }
  d.point(s, '配線ミスはスイッチが検出されない原因の定番。配線表(Excel の 14_配線表)と照らし合わせながら作業します');

  s = d.content('配線チェックリスト', '電源を入れる前に、次の項目を確認しておきましょう',
    'APIC M4/L4 で APIC-P-I8D25GF の NIC を使う場合、25G接続は銅線(DAC)ケーブルが必要などの制約があります。使用するハードウェアのリリースノートを確認してください。');
  d.cards(s, [
    { icon: 'FaCheckCircle', head: 'Leaf ⇔ 全Spine', body: '各Leafのファブリックポートで、すべてのSpineへ接続した', iconFill: C.accent6 },
    { icon: 'FaCheckCircle', head: 'Leaf同士は未接続', body: 'Leaf同士・Spine同士を直接つないでいない(vPCピアリンクも不要)', iconFill: C.accent6 },
    { icon: 'FaCheckCircle', head: 'APICは2本', body: 'APICのファブリック用2ポートを、別々のLeafへ同じ速度で接続した', iconFill: C.accent6 },
    { icon: 'FaCheckCircle', head: '管理網', body: 'mgmt0・APIC OOB・CIMC を管理スイッチへ接続し、相互に通信できる', iconFill: C.accent6 },
    { icon: 'FaCheckCircle', head: '光モジュール・ケーブル', body: '対応品(互換性表を確認)・速度・ケーブル種別が正しい', iconFill: C.accent6 },
    { icon: 'FaCheckCircle', head: '電源・ラベル', body: '電源を冗長化し、ケーブルの両端に接続先ラベルを貼った', iconFill: C.accent6 },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, bodySize: 14.5 });
  d.point(s, '特に「APIC1 の OOB から APIC2・3 の CIMC に届くこと」はクラスタ構築の前提条件です');

  // ---------------- Phase 2 ----------------
  d.section('Phase 2', 'APIC 初期セットアップ', 'CIMC を準備し、APIC1 で最小限の設定をしてから、GUIでクラスタを構築します');

  s = d.content('CIMC の準備', 'APICサーバーの管理コントローラ(CIMC)を先に設定します',
    'CIMCの設定は、サーバー起動時にF8キーで入る CIMC Configuration Utility で行います。BIOSの既定パスワードは変更しておきましょう。');
  d.stepsV(s, [
    { head: 'コンソール接続', body: 'KVMケーブル(または背面のUSB/VGA)でキーボード・モニターを接続' },
    { head: 'CIMC IP 設定', body: '起動時に F8 → NIC Mode を「Dedicated」、CIMC の IP・GW・パスワードを設定' },
    { head: 'ファームウェア確認', body: 'CIMC のバージョンがリリースノートの推奨版か確認(必要なら更新)' },
    { head: '設定の確認', body: 'CIMC GUI で LLDP 無効(VIC)・TPM 有効を確認。他の設定は原則変更しない' },
    { head: 'APIC 2・3 も同様に', body: 'CIMC IP を設定しておく(クラスタ構築時に APIC1 から CIMC 経由で登録するため)' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, headW: 2.6, bodySize: 14.5 });
  d.point(s, 'NIC Mode は必ず Dedicated。Shared のままだと、スイッチの検出がうまくいかない原因になります');

  s = d.content('APIC1 コンソールでの初期設定', '6.x では、コンソールで入力するのは「adminパスワード」と「OOBアドレス」だけです',
    '画面に黒い画面しか表示されない場合は、CIMCにSSHで接続し、Serial over LAN(connect host)でコンソールに接続します。');
  d.codeBox(s, [
    'APIC Version: 6.1(x)',
    'Welcome to Cisco APIC Setup Utility',
    'Press Enter Or Input JSON string to bootstrap your APIC node.',
    '',
    'admin user configuration ...',
    '  Enter the password for admin [None]: ********',
    '  Reenter the password for admin [None]: ********',
    'Out-of-band management configuration ...',
    '  Enter the IP Address [192.168.10.1/24]: 192.168.10.11/24',
    '  Enter the IP Address of default gateway [192.168.10.254]: 192.168.10.254',
    'Would you like to edit the configuration? (y/n) [n]: n',
    'System pre-configured successfully.',
    'Use: https://192.168.10.11 to complete the bootstrapping',
  ].join('\n'), { x: MX, y: TOP, w: 7.6, h: 3.95, label: 'APIC1 コンソール(CIMC KVM)', fontSize: 11.5 });
  d.bullets(s, [
    { head: 'Enter を押して開始', text: '(JSONを貼り付けて一括設定する方法もある)' },
    { head: 'admin パスワード', text: 'クラスタ全体の管理者パスワード' },
    { head: 'OOB アドレス', text: 'APIC1 の管理IPとゲートウェイ' },
    { head: '表示されたURLへ', text: 'ブラウザで https://APIC1のOOB にアクセスし、続きはGUIで' },
  ], { x: 8.45, y: TOP + 0.05, w: 4.28, h: 3.9, fontSize: 14.5, paraSpaceAfter: 12 });
  d.point(s, 'TEPプールなどのファブリック設定は、この後のGUI(クラスタ構築ウィザード)で入力します');

  s = d.content('クラスタ構築ウィザード(Cluster Bringup)の流れ', 'APIC1 の GUI から、APIC2・3 も含めたクラスタ全体を一度に構築できます',
    'ワークフロー選択(New cluster)の画面は 6.1(3) 以降で表示されます。それより前の 6.1 では Connection Type から始まります。');
  d.flowH(s, [
    { head: 'Select Workflow', body: '「New cluster」を選択(6.1(3)以降)' },
    { head: 'Connection Type', body: 'Leafに直接接続 か L3ネットワーク経由 か' },
    { head: 'Cluster Details', body: 'Fabric Name・クラスタサイズ・TEPプール・Infra VLAN など' },
    { head: 'Controller Registration', body: 'APIC1〜3 を登録(APIC2・3 は CIMC 経由)' },
    { head: 'Summary', body: '内容を確認して Deploy。各APICが自動で構成される' },
  ], { x: MX, y: TOP, w: CW, h: 2.6, gap: 0.35, headSize: 14, bodySize: 13.5, headH: 0.75, numSize: 0.44 });
  d.box(s, { x: MX, y: TOP + 2.8, w: CW, h: 1.15, fill: C.background2 });
  d.iconCircle(s, 'FaLightbulb', MX + 0.22, TOP + 3.07, 0.6, C.accent2, 'n');
  d.text(s, [{ text: '便利なポイント:', options: { bold: true, color: C.text2 } }, { text: 'APIC2・3 のコンソールで個別に設定する必要はありません。APIC1 が CIMC 経由で他のAPICにパラメータを配ってくれます(そのため OOB ⇔ CIMC の疎通が必須)' }], { x: MX + 1.05, y: TOP + 2.8, w: CW - 1.25, h: 1.15, fontSize: 14.5, valign: 'middle' });
  d.point(s, '「Directly connected to leaf switches」= APIC を Leaf に直接つなぐ通常構成。この資料の構成はこちらです');

  proc('Cluster Details の入力項目', 'ファブリック全体のパラメータを入力します。ここで入れる値の多くは後から変更できません', {
    gui: ['https://192.168.10.11', 'APIC Cluster Bringup', 'Cluster Details'],
    steps: ['Connection Type で「Directly connected to leaf switches」を選んで Next', 'Cluster Details の各項目を入力', 'パラメータシート(20_ファブリック初期設定)と一致しているか確認', 'Next で Controller Registration へ'],
    rows: [
      ['Fabric Name', 'ACI-Fabric1', 'ファブリックの名前'],
      ['Cluster Size', '3', '既定3(1・3〜9を選択可)'],
      ['GiPo Pool', '225.0.0.0/15', '既定値。/15固定・変更不可'],
      ['Pod ID', '1', '最初のAPICは自動で1'],
      ['TEP Pool', '10.0.0.0/16', '既存網と重複不可・変更不可'],
      ['Infrastructure VLAN', '3967', '既定3914。変更不可'],
      ['Enable IPv6', '無効', 'OOBでIPv6を使う場合のみ'],
    ],
    point: 'TEP Pool・Infra VLAN・GiPo Pool はこの画面で確定します。入力ミスは作り直しになるので2人で確認しましょう',
  });

  proc('Controller Registration(APICの登録)', 'APIC1〜3 を登録します。APIC2・3 は CIMC の情報で APIC1 から登録します', {
    gui: ['APIC Cluster Bringup', 'Controller Registration', 'Add Controller'],
    steps: ['APIC1 は自動入力された内容を確認して保存', 'Add Controller → APIC2 の CIMC IP・ユーザー・パスワードを入力して Validate', 'Name・Controller ID・Pod ID・OOB アドレスを入力して保存', 'APIC3 も同様に登録', 'Next → Summary を確認して Deploy'],
    rows: [
      ['CIMC IP / User / Password', '192.168.10.22 / admin / ****', 'Validate で疎通と認証を確認'],
      ['Name', 'apic2', 'APIC のホスト名'],
      ['Controller ID', '2', '自動で連番(1・2・3)'],
      ['Pod ID', '1', '同じPodに置く'],
      ['Serial Number', '(自動)', 'Validate 後に自動入力'],
      ['OOB IPv4 / Gateway', '192.168.10.12/24 / .254', 'APIC2 の管理アドレス'],
    ],
    lw: 4.6,
    point: '全APICを登録するまで Next は押せません。登録後、各APICが再起動して構成されるまで、しばらく待ちます',
  });

  s = d.content('クラスタ状態の確認', 'すべてのAPICが「Fully Fit」になれば、クラスタ構築は完了です',
    'Fully Fit は、クラスタ内のすべてのAPICのデータ(シャード)が正常に同期していることを表します。Fully Fit でない状態で変更作業をしてはいけません。');
  d.guiPath(s, ['System', 'Controllers', 'Controllers', 'apic1', 'Cluster as Seen by Node'], { x: MX, y: TOP, w: CW, h: 0.46, fontSize: 13 });
  d.table(s, ['確認項目', '期待する状態'], [
    ['Health State', 'Fully Fit(全APIC)'],
    ['Operational State', 'Available'],
    ['Admin State', 'In Service'],
    ['APIC の台数', '3台すべてが表示される'],
  ], { x: MX, y: TOP + 0.6, w: 5.6, colW: [2.4, 3.2], fontSize: 14, rowH: 0.62 });
  d.codeBox(s, [
    'apic1# acidiag avread',
    '  appliance id=1 ... health=(applnc:255 ...)',
    '  appliance id=2 ... health=(applnc:255 ...)',
    '  appliance id=3 ... health=(applnc:255 ...)',
    '',
    'apic1# show controller',
    '  ID Pod OOB IPv4       Version Health',
    '  1  1   192.168.10.11  6.1(x)  fully-fit',
    '  2  1   192.168.10.12  6.1(x)  fully-fit',
    '  3  1   192.168.10.13  6.1(x)  fully-fit',
  ].join('\n'), { x: 6.5, y: TOP + 0.6, w: 6.23, h: 3.28, label: 'CLI での確認(出力は例)', fontSize: 11 });
  d.point(s, 'Fully Fit になるまで数分〜十数分かかることがあります。焦らず待ってから次の Phase へ進みましょう');

  // ---------------- Phase 3 ----------------
  d.section('Phase 3', 'スイッチの登録', 'APICがLLDPで自動検出したスイッチを、ノードID・名前を付けて登録します');

  s = d.content('スイッチ自動検出の仕組み', 'APIC → 直結Leaf → Spine → その他のLeaf の順に、芋づる式に見つかっていきます',
    'スイッチはLLDPでAPICやスイッチとつながっていることを確認し、APICのDHCPでTEPアドレスを受け取ります。登録すると、次の段のスイッチが見えるようになります。');
  {
    d.box(s, { x: MX + 1.8, y: TOP + 3.0, w: 5.95, h: 0.95, fill: C.background2 });
    d.node(s, 'APIC1', { kind: 'apic', x: MX + 0.2, y: TOP + 3.2, w: 1.4, h: 0.6 });
    d.node(s, 'Leaf 101', { kind: 'leaf', x: MX + 0.2, y: TOP + 1.75, w: 1.4, h: 0.6 });
    d.node(s, 'Spine 201', { kind: 'spine', x: MX + 2.55, y: TOP + 0.3, w: 1.5, h: 0.6 });
    d.node(s, 'Spine 202', { kind: 'spine', x: MX + 4.4, y: TOP + 0.3, w: 1.5, h: 0.6 });
    d.node(s, 'Leaf 102', { kind: 'leaf', x: MX + 2.55, y: TOP + 1.75, w: 1.4, h: 0.6 });
    d.node(s, 'Leaf 103', { kind: 'leaf', x: MX + 4.4, y: TOP + 1.75, w: 1.4, h: 0.6 });
    d.node(s, 'Leaf 104', { kind: 'leaf', x: MX + 6.15, y: TOP + 1.75, w: 1.4, h: 0.6 });
    d.arrow(s, MX + 0.9, TOP + 3.18, MX + 0.9, TOP + 2.37, { color: C.accent2, width: 2.5 });
    d.arrow(s, MX + 1.62, TOP + 1.85, MX + 2.53, TOP + 0.75, { color: C.accent2, width: 2.5 });
    d.arrow(s, MX + 1.62, TOP + 1.95, MX + 4.38, TOP + 0.8, { color: C.accent2, width: 2.5 });
    [[MX + 3.3, MX + 3.25], [MX + 3.3, MX + 5.1], [MX + 3.3, MX + 6.85], [MX + 5.15, MX + 3.25], [MX + 5.15, MX + 5.1], [MX + 5.15, MX + 6.85]].forEach(([a, b]) => d.arrow(s, a, TOP + 0.92, b, TOP + 1.73, { color: C.accent1, width: 1.5 }));
    d.num(s, 1, MX + 1.0, TOP + 2.55, 0.42, C.accent2, C.text1);
    d.num(s, 2, MX + 1.45, TOP + 0.9, 0.42, C.accent2, C.text1);
    d.num(s, 3, MX + 6.15, TOP + 0.95, 0.42, C.accent1);
    d.text(s, 'LLDP で接続を確認 → APIC の DHCP で TEP アドレスを取得 → 登録すると次の段が見える', { x: MX + 2.0, y: TOP + 3.05, w: 5.6, h: 0.85, fontSize: 13.5, bold: true, color: C.text2, valign: 'middle' });
  }
  d.stepsV(s, [
    { head: '直結Leaf', body: 'APICがつながっている Leaf101・102 が最初に見える', numFill: C.accent2 },
    { head: 'Spine', body: '直結Leafを登録すると、そのLeafにつながる Spine が見える', numFill: C.accent2 },
    { head: '残りのLeaf', body: 'Spineを登録すると、Spineにつながる他のLeafが見える' },
  ], { x: 8.65, y: TOP, w: 4.08, h: 3.95, headW: 1.2, bodySize: 13 });
  d.point(s, 'スイッチが見えない場合は、配線(ファブリックポート)と、スイッチ側の show discoveryissues で原因を確認します');

  proc('スイッチの登録手順', 'Nodes Pending Registration に表示されたスイッチを、シリアル番号で確認して登録します', {
    gui: ['Fabric', 'Inventory', 'Fabric Membership', 'Nodes Pending Registration'],
    steps: ['一覧に表示されたスイッチ(Node ID が 0)を確認', 'シリアル番号でどの機器かを特定(機器一覧と照合)', '右クリック → Register', 'Pod ID・Node ID・Node Name・Role を入力して Register', '次の段のスイッチが表示されたら同様に登録'],
    rows: [
      ['Serial Number', 'FDO2xxxxxxx', '表示内容を機器一覧と照合'],
      ['Pod ID', '1', 'スイッチを置くPod'],
      ['Node ID', '101', '101以上。登録後は変更不可'],
      ['Node Name', 'LF101', 'ホスト名(後から変更可)'],
      ['Role', 'leaf', 'leaf / spine など'],
      ['Rack Name', 'default', '(任意)ラック名'],
    ],
    point: 'Node ID は登録後に変更できません。機器一覧(シリアル番号とノードIDの対応表)を見ながら登録します',
  }, 'シリアル番号が分かっていれば、Actions > Create Fabric Node Member で事前登録しておくこともできます。その場合、配線して検出された時点で自動的に登録されます。');

  s = d.content('登録の順番と確認', '直結Leaf → Spine → 残りのLeaf の順に登録し、最後に全台が Active になっていることを確認します',
    'acidiag fnvread は APIC が把握しているスイッチの一覧(ノードID・名前・シリアル・TEPアドレス・状態)を表示するコマンドです。');
  d.stepsV(s, [
    { head: 'Leaf101・102', body: 'APIC直結のLeafを登録(101 / 102)' },
    { head: 'Spine201・202', body: '表示されたSpineを登録(201 / 202)' },
    { head: 'Leaf103・104', body: '残りのLeafを登録(103 / 104)' },
    { head: '全台確認', body: 'Registered Nodes で全台が Active' },
  ], { x: MX, y: TOP, w: 5.6, h: 3.95, headW: 1.7, bodySize: 13.5 });
  d.codeBox(s, [
    'apic1# acidiag fnvread',
    '  ID  Pod  Name   Serial       IP           Role   State',
    '  101  1   LF101  FDO2xxxxxx1  10.0.32.64/32  leaf   active',
    '  102  1   LF102  FDO2xxxxxx2  10.0.32.65/32  leaf   active',
    '  103  1   LF103  FDO2xxxxxx3  10.0.32.66/32  leaf   active',
    '  104  1   LF104  FDO2xxxxxx4  10.0.32.67/32  leaf   active',
    '  201  1   SP201  FDO2xxxxxx5  10.0.32.68/32  spine  active',
    '  202  1   SP202  FDO2xxxxxx6  10.0.32.69/32  spine  active',
  ].join('\n'), { x: 6.45, y: TOP, w: 6.28, h: 2.5, label: 'CLI での確認(出力は例)', fontSize: 10.5 });
  d.box(s, { x: 6.45, y: TOP + 2.65, w: 6.28, h: 1.3, fill: C.background2 });
  d.text(s, [{ text: 'GUIでの確認:', options: { bold: true, color: C.text2, breakLine: true } }, { text: 'Fabric > Inventory > Pod 1 > Topology で、APIC・Spine・Leafと配線がすべて表示されることを確認', options: { fontSize: 13 } }], { x: 6.65, y: TOP + 2.7, w: 5.9, h: 1.2, fontSize: 14, valign: 'middle' });
  d.point(s, 'スイッチのOSがAPICと違う場合は、Auto Firmware Update(検出時の自動アップグレード)で APIC と同じ版にそろえられます');

  s = d.content('スイッチが見つからないとき(show discoveryissues)', 'Nodes Pending Registration に出てこない・登録が終わらないときは、スイッチのコンソールで診断コマンドを実行します',
    '6.1 の Getting Started Guide に記載の診断プログラムです。特定の APIC への到達性を確認したい場合は show discoveryissues apic <APICのIP> と入力します。');
  d.codeBox(s, [
    'leaf1# show discoveryissues',
    'Check01 - System state - in-service          [ok]',
    'Check02 - DHCP status                         [ok]',
    '    TEP IP: 10.0.32.64 Node Id: 101 Name: LF101',
    'Check03 - AV details check                    [ok]',
    'Check04 - IP reachability to apic             [ok]',
    'Check05 - infra VLAN received                 [ok]',
    'Check06 - LLDP Adjacency                      [ok]',
    'Check07 - Switch version                      [ok]',
    'Check08 - FPGA/BIOS out of sync test          [ok]',
    'Check09 - SSL check                           [ok]',
    'Check10 - Downloading policies                [ok]',
    'Check11 - Checking time                       [ok]',
    'Check12 - Checking modules, power and fans    [ok]',
  ].join('\n'), { x: MX, y: TOP, w: 6.6, h: 3.95, label: 'スイッチのコンソールで実行(出力は例)', fontSize: 10.5 });
  d.table(s, ['[FAIL] の項目', 'よくある原因'], [
    ['02 DHCP status', 'APIC に届いていない / ノード未登録'],
    ['05 infra VLAN', 'Infra VLAN の不一致、APIC 直結 Leaf の配線'],
    ['06 LLDP Adjacency', 'ファブリックポート以外に配線 / Leaf 同士を直結'],
    ['07 Switch version', 'APIC と版が違う → Auto Firmware Update'],
    ['09 SSL check', '証明書の問題(TAC へ相談)'],
    ['10 Downloading policies', 'ポリシー取得未完了(時間をおいて再確認)'],
  ], { x: 7.45, y: TOP, w: 5.28, colW: [1.95, 3.33], fontSize: 12.5, rowH: 0.55 });
  d.point(s, '配線(ファブリックポートか)・Infra VLAN・バージョン・CIMC の NIC Mode(Dedicated)の4点が定番の原因です');

  // ---------------- Phase 4 ----------------
  d.section('Phase 4', '共通設定(Day0)', 'テナントを作る前に、ファブリック全体の基本設定を入れておきます');

  s = d.content('Day0 設定の一覧と順序', '管理・時刻・名前解決・経路配布・推奨設定・バックアップの順に入れていきます',
    '順番は目安です。ただし NTP は早めに設定しておくと、ログの時刻がそろって後の確認が楽になります。');
  d.table(s, ['順', '設定', 'GUI の場所', 'シート'], [
    ['1', 'スイッチのOOB管理アドレス', 'Tenants > mgmt > Node Management Addresses', '23_mgmt'],
    ['2', 'NTP・タイムゾーン', 'Fabric > Fabric Policies > Policies > Pod > Date and Time', '21_ファブリックポリシー'],
    ['3', 'DNS', 'Fabric > Fabric Policies > Policies > Global > DNS Profiles', '21_ファブリックポリシー'],
    ['4', 'BGPルートリフレクタ', 'System > System Settings > BGP Route Reflector', '21_ファブリックポリシー'],
    ['5', '推奨システム設定', 'System > System Settings(各項目)', '22_システム設定'],
    ['6', 'MCP・Error Disabled Recovery', 'Fabric > Access Policies > Policies > Global', '22_システム設定'],
    ['7', 'Syslog・SNMP', 'Admin > External Data Collectors 他', '21_ファブリックポリシー'],
    ['8', 'バックアップ(Config Export)', 'Admin > Import/Export > Export Policies', '21_ファブリックポリシー'],
  ], { x: MX, y: TOP, w: CW, colW: [0.6, 3.2, 5.6, 2.733], fontSize: 13, rowH: 0.45 });
  d.point(s, 'これらはテナントやサーバーの数に関係なく、ファブリックに1回だけ入れる設定です');

  proc('スイッチのOOB管理アドレス', 'Leaf・Spine にOOBアドレスを設定し、SSHやGUIから個別に確認できるようにします', {
    gui: ['Tenants', 'mgmt', 'Node Management Addresses', 'Static Node Management Addresses'],
    steps: ['右クリック → Create Static Node Management Addresses', 'Node Range(例:101〜101)を指定', 'Config で Out-Of-Band Addresses にチェック', 'OOB の EPG は default を選択', 'IPv4 アドレスとゲートウェイを入力して Submit', '全スイッチ分を繰り返す'],
    rows: [
      ['LF101 / LF102', '192.168.10.41 / .42 /24', 'GW 192.168.10.254'],
      ['LF103 / LF104', '192.168.10.43 / .44 /24', 'GW 192.168.10.254'],
      ['SP201 / SP202', '192.168.10.31 / .32 /24', 'GW 192.168.10.254'],
      ['Out-of-Band EPG', 'default', '既定のOOB EPG'],
      ['OOB Contract(任意)', 'CON_OOB_Mgmt', 'ssh・https 等を許可'],
      ['管理端末(任意)', '192.168.100.0/24', 'External Mgmt Network'],
    ],
    lw: 4.4,
    point: 'APICのOOBアドレスは Phase 2 で設定済み。ここではスイッチのアドレスだけを設定します',
  });

  proc('NTP とタイムゾーン', 'ファブリック全体の時刻をNTPサーバーに合わせます', {
    gui: ['Fabric', 'Fabric Policies', 'Policies', 'Pod', 'Date and Time', 'Policy default'],
    steps: ['Date and Time の Policy default を開く', 'Administrative State を enabled', 'NTP Servers に +で追加(優先サーバーに Preferred)', 'Management EPG は default (Out-of-Band)', 'Pod Policy Group(default)の Date Time Policy が default か確認', 'タイムゾーンは System > System Settings > Date and Time で設定'],
    rows: [
      ['Administrative State', 'enabled', 'NTPを有効化'],
      ['NTP Server 1', '192.168.100.1', 'Preferred にチェック'],
      ['NTP Server 2', '192.168.100.2', '予備'],
      ['Management EPG', 'default (Out-of-Band)', 'OOB経由で同期'],
      ['Pod Policy Group', 'default', 'Date Time Policy = default'],
      ['Time Zone', 'Asia/Tokyo', 'System Settings で設定'],
    ],
    lw: 4.5,
    point: 'Pod Policy Group → Pod Profile(default)とつながって初めて有効になります。関連付けを確認しましょう',
  });

  proc('DNS', 'APICがホスト名を名前解決できるように、DNSサーバーとドメインを登録します', {
    gui: ['Fabric', 'Fabric Policies', 'Policies', 'Global', 'DNS Profiles', 'default'],
    steps: ['DNS Profile「default」を開く', 'Management EPG を default (Out-of-Band) にする', 'DNS Providers にサーバーを追加(Preferred)', 'DNS Domains にドメインを追加(Default にチェック)', 'Tenants > mgmt > Networking > VRFs > oob の DNS Labels に「default」を設定'],
    rows: [
      ['Management EPG', 'default (Out-of-Band)', 'OOB経由で問い合わせ'],
      ['DNS Provider', '192.168.100.53', 'Preferred にチェック'],
      ['DNS Domain', 'example.local', 'Default にチェック'],
      ['DNS Label(mgmt / oob VRF)', 'default', 'DNS Profile 名と同じ'],
    ],
    point: 'DNS ラベルを付け忘れると DNS Profile が使われません。「Profile 作成+ラベル付与」をセットで覚えましょう',
  });

  proc('BGP ルートリフレクタ', 'L3Outで学んだ外部経路をファブリック全体に配るため、SpineをRRに指定します', {
    gui: ['System', 'System Settings', 'BGP Route Reflector'],
    steps: ['Autonomous System Number を入力', 'Route Reflector Nodes で + → Pod 1 / Spine 201 を追加', '同様に Spine 202 を追加', 'Submit', 'Fabric > Fabric Policies > Pods > Policy Groups > default の BGP Route Reflector Policy が default であることを確認'],
    rows: [
      ['Autonomous System Number', '65001', 'プライベートAS(例)'],
      ['Route Reflector Node 1', 'Pod 1 / Node 201', 'Spine 201'],
      ['Route Reflector Node 2', 'Pod 1 / Node 202', 'Spine 202'],
      ['External RR Nodes', '(なし)', 'Multi-Pod 等で使用'],
    ],
    lw: 4.5,
    point: 'RRは冗長化のため Spine を2台以上指定します。L3Out を使う前に必ず設定しておきましょう',
  });

  s = d.content('推奨システム設定(ベストプラクティス)', '初期構築時に有効にしておくと、トラブルを防げる設定です',
    'これらは Cisco のベストプラクティスや APIC のアップグレード前チェックでもよく確認される項目です。既存環境に入れる場合は影響を確認してから有効化してください。');
  d.table(s, ['設定', '効果', '推奨', 'GUI の場所'], [
    ['Enforce Subnet Check', 'BDのサブネット外のIP学習を防ぐ', '有効', 'System Settings > Fabric-Wide Settings'],
    ['Enforce Domain Validation', 'ドメインの関連付けを厳密にチェック', '有効', 'System Settings > Fabric-Wide Settings'],
    ['Enforce EPG VLAN Validation', 'VLANの重複設定を防ぐ', '有効', 'System Settings > Fabric-Wide Settings'],
    ['IP Aging', '使われなくなったIPの学習を消す', '有効', 'System Settings > Endpoint Controls'],
    ['Rogue EP Control', '頻繁に移動する不正なEPを抑止', '有効', 'System Settings > Endpoint Controls'],
    ['EP Loop Protection', 'エンドポイントのループを検知', '有効', 'System Settings > Endpoint Controls'],
    ['COOP Group Policy', 'COOPの認証を Strict に', 'Strict', 'System Settings > COOP Group'],
    ['Port Tracking', 'Spineへの全経路断時にダウンリンクを停止', '有効', 'System Settings > Port Tracking'],
    ['MCP(グローバル)', 'L2ループを検知してポートを停止', '有効', 'Access Policies > Policies > Global'],
  ], { x: MX, y: TOP, w: CW, colW: [2.9, 4.0, 1.0, 4.233], fontSize: 12.5, rowH: 0.4 });
  d.point(s, '既存ネットワークと接続する前に、MCP・EP Loop Protection などのループ対策は必ず有効にしておきましょう');

  s = d.content('監視とバックアップの設定', '障害に気づける仕組みと、元に戻せる仕組みを最初に用意します',
    'Config Export の暗号化パスフレーズは、復元時に必要です。パスフレーズはパラメータシートではなく、別の安全な場所で管理してください。');
  d.table(s, ['設定', '入力例', 'GUI の場所'], [
    ['Syslog 送信先', '192.168.100.10 / UDP 514 / information', 'Admin > External Data Collectors > Syslog'],
    ['Syslog の対象', '各監視ポリシー(Common Policy 等)', 'Fabric Policies > Policies > Monitoring'],
    ['SNMP', 'v2c / トラップ先 192.168.100.20', 'Fabric Policies > Policies > Pod > SNMP'],
    ['Remote Location', 'SCP 192.168.100.30 /backup/aci', 'Admin > Import/Export > Remote Locations'],
    ['Config Export', '毎日 2:00 / 暗号化 有効', 'Admin > Import/Export > Export Policies > Configuration'],
  ], { x: MX, y: TOP, w: CW, colW: [2.2, 4.3, 5.633], fontSize: 13, rowH: 0.5 });
  d.box(s, { x: MX, y: TOP + 3.3, w: CW, h: 0.65, fill: C.background2 });
  d.text(s, [{ text: 'Day0 の最後に:', options: { bold: true, color: C.text2 } }, { text: '1回目の Config Export を実行し、「初期構築完了」の状態を保存しておきます' }], { x: MX + 0.25, y: TOP + 3.3, w: CW - 0.5, h: 0.65, fontSize: 14, valign: 'middle' });
  d.point(s, '「監視が届くこと」と「バックアップが取れること」を確認してから、テナントの設定に進みましょう');

  // ---------------- Phase 5 ----------------
  d.section('Phase 5', 'アクセスポリシー', 'サーバーや外部ルーターをつなぐポートの設定を、部品の順番どおりに作ります');

  s = d.content('アクセスポリシーの作成順序', '「参照される側」から作ると、作成画面で選択肢がそろっていて迷いません',
    'すべて Fabric > Access Policies 配下で設定します。各ステップの詳細は次のスライドから解説します。');
  d.stepsV(s, [
    { head: 'VLANプール', body: 'Pools > VLAN ― VLP_Phys_Static(100〜199)、VLP_L3Out_Static(3000〜3009)' },
    { head: 'ドメイン', body: 'Physical and External Domains ― PHYS_DOM_Servers、L3_DOM_External' },
    { head: 'AAEP', body: 'Policies > Global > AAEP ― AAEP_Servers、AAEP_L3Out' },
    { head: 'IFポリシー', body: 'Policies > Interface ― LL_25G、LACP_Active、LLDP_Enable、CDP_Enable、MCP_Enable' },
    { head: 'ポリシーグループ', body: 'Interfaces > Leaf Interfaces > Policy Groups ― IPG_vPC_Server01 など' },
    { head: 'vPC保護グループ', body: 'Policies > Switch > Virtual Port Channel default ― VPC_101_102(ID 10)' },
    { head: 'IF / スイッチプロファイル', body: 'Interfaces / Switches > Profiles ― IFP_LF101-102 → SWP_LF101-102' },
  ], { x: MX, y: TOP, w: CW, h: 4.95, headW: 2.6, bodySize: 14 });

  proc('Step 1  VLANプールの作成', 'サーバー用とL3Out用の2つのプールを作ります(どちらも Static)', {
    gui: ['Fabric', 'Access Policies', 'Pools', 'VLAN', '右クリック', 'Create VLAN Pool'],
    steps: ['Name を入力', 'Allocation Mode で Static Allocation を選択', 'Encap Blocks の + で範囲を追加', 'Range に開始・終了VLANを入力(Allocation Mode は Inherit)', 'Submit', 'L3Out用のプールも同様に作成'],
    rows: [
      ['Name', 'VLP_Phys_Static', 'サーバー接続用'],
      ['Allocation Mode', 'Static Allocation', 'Static Port で使う'],
      ['Encap Block', 'vlan-100 〜 vlan-199', 'EPG用のVLAN範囲'],
      ['Name', 'VLP_L3Out_Static', 'L3Out用'],
      ['Allocation Mode', 'Static Allocation', ''],
      ['Encap Block', 'vlan-3000 〜 vlan-3009', 'SVI / サブIFを使う場合'],
    ],
    point: 'VLANプール同士で範囲を重複させないのが基本。VMM用(Dynamic)を作る場合も別の範囲にします',
  });

  proc('Step 2  ドメインの作成', 'サーバー用の物理ドメインと、L3Out用のL3ドメインを作り、VLANプールを関連付けます', {
    gui: ['Fabric', 'Access Policies', 'Physical and External Domains', 'Physical Domains / L3 Domains'],
    steps: ['Physical Domains を右クリック → Create Physical Domain', 'Name を入力し、VLAN Pool を選択', '(AAEP はこの画面でも作成・関連付けできる)', 'Submit', 'L3 Domains を右クリック → Create L3 Domain', 'Name と VLAN Pool を選択して Submit'],
    rows: [
      ['種類', 'Physical Domain', 'サーバー(EPG)用'],
      ['Name', 'PHYS_DOM_Servers', ''],
      ['VLAN Pool', 'VLP_Phys_Static', 'Step 1 で作成'],
      ['種類', 'L3 Domain', 'L3Out用'],
      ['Name', 'L3_DOM_External', ''],
      ['VLAN Pool', 'VLP_L3Out_Static', 'Step 1 で作成'],
    ],
    point: 'ドメインは「論理と物理の橋」。後で EPG には PHYS_DOM_Servers、L3Out には L3_DOM_External を指定します',
  });

  proc('Step 3  AAEP の作成', 'ドメインとポート設定をつなぐ AAEP を、接続する機器の種類ごとに作ります', {
    gui: ['Fabric', 'Access Policies', 'Policies', 'Global', 'Attachable Access Entity Profiles'],
    steps: ['右クリック → Create Attachable Access Entity Profile', 'Name を入力', 'Domains の + で関連付けるドメインを選択', 'Enable Infrastructure VLAN は無効のまま', 'Next → (インターフェースの関連付けは後で行うので空のまま) Finish'],
    rows: [
      ['Name', 'AAEP_Servers', 'サーバー接続用'],
      ['Domains', 'PHYS_DOM_Servers', 'Physical Domain'],
      ['Infra VLAN', '無効', ''],
      ['Name', 'AAEP_L3Out', '外部ルーター接続用'],
      ['Domains', 'L3_DOM_External', 'L3 Domain'],
    ],
    point: 'AAEPを作ったら、ドメインの画面にも AAEP が関連付いたことが表示されます(双方向で確認できる)',
  });

  proc('Step 4  インターフェースポリシーの作成', 'ポリシーグループで組み合わせる「部品」を一式作っておきます', {
    gui: ['Fabric', 'Access Policies', 'Policies', 'Interface', '(各ポリシー)'],
    steps: ['Link Level を右クリック → Create(速度ごとに作成)', 'CDP Interface・LLDP Interface を作成', 'Port Channel で LACP Active を作成', 'MCP Interface で Enabled を作成', '必要に応じて Spanning Tree Interface(BPDU Guard など)'],
    header: ['ポリシー', '名前', '設定内容'],
    rows: [
      ['Link Level', 'LL_25G / LL_10G', 'Speed 25Gbps / 10Gbps'],
      ['CDP Interface', 'CDP_Enable', 'Admin State:Enabled'],
      ['LLDP Interface', 'LLDP_Enable', 'Receive・Transmit:Enabled'],
      ['Port Channel', 'LACP_Active', 'Mode:LACP Active'],
      ['MCP Interface', 'MCP_Enable', 'Admin State:Enabled'],
      ['Spanning Tree', 'BPDU_Guard', 'BPDU Guard 有効(任意)'],
    ],
    point: 'CDPの既定は無効、LLDPの既定は有効です。サーバー側(ESXiなど)の設定に合わせて有効・無効を決めます',
  });

  proc('Step 5  ポリシーグループとvPC保護グループ', 'ポートの接続方法ごとにポリシーグループを作り、vPCのペアを定義します', {
    gui: ['Fabric', 'Access Policies', 'Interfaces', 'Leaf Interfaces', 'Policy Groups'],
    steps: ['VPC Interface を右クリック → Create(サーバーごと)', 'Leaf Access Port を右クリック → Create(単体ポート用)', '各ポリシーと AAEP を選択して Submit', 'Policies > Switch > Virtual Port Channel default を開く', 'Explicit VPC Protection Groups の + でペアを作成'],
    header: ['名前', '種類', '中身'],
    rows: [
      ['IPG_vPC_Server01', 'VPC Interface', 'LL_25G / LACP_Active / LLDP / CDP / MCP / AAEP_Servers'],
      ['IPG_vPC_Server02', 'VPC Interface', '同上(サーバーごとに別に作る)'],
      ['IPG_Access_Server', 'Leaf Access Port', 'LL_25G / LLDP / MCP / AAEP_Servers'],
      ['IPG_Access_L3Out', 'Leaf Access Port', 'LL_10G / LLDP / AAEP_L3Out'],
      ['VPC_101_102', 'vPC保護グループ', 'Logical Pair ID 10 / Switch 101・102'],
    ],
    colW: [0.3, 0.24, 0.46], lw: 4.3,
    point: 'vPCのポリシーグループはサーバー(束)ごとに1つ。使い回すと別サーバーのポートが同じ束になります',
  });

  proc('Step 6・7  IFプロファイルとスイッチプロファイル', 'ポート番号とポリシーグループを結び、それをどのLeafに適用するかを決めます', {
    gui: ['Fabric', 'Access Policies', 'Interfaces / Switches', 'Leaf Interfaces / Leaf Switches', 'Profiles'],
    steps: ['Leaf Interfaces > Profiles で IFプロファイルを作成', 'Interface Selectors の + でポート範囲とポリシーグループを指定', 'Leaf Switches > Profiles でスイッチプロファイルを作成', 'Leaf Selectors で対象ノード(101-102 など)を指定', 'Associated Interface Selector Profiles に IFプロファイルを選択'],
    header: ['プロファイル', 'セレクター / 対象', 'ポリシーグループ・関連付け'],
    rows: [
      ['IFP_LF101-102', 'SEL_Server01:1/10', 'IPG_vPC_Server01'],
      ['IFP_LF101-102', 'SEL_Server02:1/11', 'IPG_vPC_Server02'],
      ['IFP_LF101-102', 'SEL_Access:1/20-1/24', 'IPG_Access_Server'],
      ['IFP_LF103-104', 'SEL_L3Out:1/48', 'IPG_Access_L3Out'],
      ['SWP_LF101-102', 'Leaf 101 〜 102', 'IFP_LF101-102'],
      ['SWP_LF103-104', 'Leaf 103 〜 104', 'IFP_LF103-104'],
    ],
    lw: 4.3,
    point: 'スイッチプロファイルに IFプロファイルを関連付けた瞬間に、ポートへ設定が入ります(ここで初めて有効)',
  });

  s = d.content('アクセスポリシーの確認', '設定したポートが正しく動いているかを、GUIとCLIで確認します',
    'この時点ではまだEPGを割り当てていないので、VLANは通りません。リンクとポートチャネル(LACP)、LLDPの状態を確認します。');
  d.cards(s, [
    { icon: 'FaBell', head: 'Fault を確認', body: 'System > Faults や各ポリシーの Faults タブで、設定エラーが出ていないか' },
    { icon: 'FaHdd', head: 'ポートの状態', body: 'Fabric > Inventory > Pod 1 > LF101 > Interfaces で、リンクの Up / Down と速度' },
    { icon: 'FaLink', head: 'vPC / LACP', body: 'vPC Interfaces で、2台のLeafのポートが同じvPCとしてUpしているか' },
  ], { x: MX, y: TOP, w: 7.1, h: 3.95, cols: 1, gap: 0.18, bodySize: 13.5, iconSize: 0.45, pad: 0.15 });
  d.codeBox(s, [
    'LF101# show vpc brief',
    'LF101# show port-channel summary',
    'LF101# show lldp neighbors',
    'LF101# show interface ethernet 1/10',
    '',
    '# vPCペアの状態・ポートチャネルのメンバー・',
    '# 隣接機器(サーバーやルーター)を確認する',
  ].join('\n'), { x: 7.95, y: TOP, w: 4.78, h: 3.95, label: 'Leaf の CLI(SSH で LF101 にログイン)', fontSize: 12 });
  d.point(s, 'サーバー側のLACP設定(Active/Passive)と、ACI側のポリシーが合っていないとポートチャネルが Up しません');

  // ---------------- Phase 6 ----------------
  d.section('Phase 6', 'テナント', 'VRF・BD・EPG・Contract を作り、サーバー同士が通信できるようにします');

  s = d.content('テナントの作成順序', '「所属先」から順に作るのがコツ。EPGまで作ったら、最後に通信の許可(Contract)を入れます',
    'BDを作るときにはVRFを、EPGを作るときにはBDとドメインを選びます。参照される側を先に作っておくと、画面で選ぶだけで済みます。');
  d.stepsV(s, [
    { head: 'Tenant', body: 'TN_Sample' },
    { head: 'VRF', body: 'VRF_Prod(Enforced / Ingress)' },
    { head: 'BD + Subnet', body: 'BD_Web 10.1.1.254/24、BD_App 10.1.2.254/24、BD_DB 10.1.3.254/24' },
    { head: 'Application Profile', body: 'AP_WebShop' },
    { head: 'EPG + ドメイン', body: 'EPG_Web / EPG_App / EPG_DB(Domain:PHYS_DOM_Servers)' },
    { head: 'Static Port', body: 'vPC 101-102 の IPG_vPC_Server01 などに vlan-101〜103 で割り当て' },
    { head: 'Filter', body: 'FLT_HTTP / FLT_HTTPS / FLT_TCP8080 / FLT_MySQL' },
    { head: 'Contract', body: 'CON_Web-App / CON_App-DB / CON_Ext-Web' },
    { head: 'Provide / Consume', body: 'EPG に Contract を追加して通信を許可' },
  ], { x: MX, y: TOP, w: CW, h: 4.95, headW: 2.6, bodySize: 14, gap: 0.1 });

  proc('Step 1・2  テナントと VRF の作成', 'テナントを作り、その中にルーティングの単位となる VRF を作ります', {
    gui: ['Tenants', 'Add Tenant', '→', 'TN_Sample', 'Networking', 'VRFs', 'Create VRF'],
    steps: ['Tenants > Add Tenant で Name を入力して Submit', '作成したテナントを開く', 'Networking > VRFs を右クリック → Create VRF', 'Name を入力、Policy Control は既定のまま', 'Create A Bridge Domain のチェックは外して Finish(BDは次で作る)'],
    rows: [
      ['Tenant Name', 'TN_Sample', '作成後は変更不可'],
      ['Description', '検証用テナント', '(任意)'],
      ['VRF Name', 'VRF_Prod', ''],
      ['Policy Control Enforcement Preference', 'Enforced', '既定。ホワイトリスト'],
      ['Policy Control Enforcement Direction', 'Ingress', '既定'],
    ],
    colW: [0.38, 0.3, 0.32],
    point: 'VRF作成画面の「Create A Bridge Domain」にチェックしたままだと、続けてBDの作成画面に進みます',
  });

  proc('Step 3  BD とサブネットの作成', 'Web・AP・DB 用の3つのBDを作り、それぞれにゲートウェイを設定します', {
    gui: ['Tenants', 'TN_Sample', 'Networking', 'Bridge Domains', 'Create Bridge Domain'],
    steps: ['Name を入力し、VRF に VRF_Prod を選択', 'Forwarding は Optimize(既定)のまま Next', 'L3 Configurations で Unicast Routing が有効か確認', 'Subnets の + でゲートウェイIPを入力', '外部と通信する BD_Web は Scope に Advertised Externally をチェック', 'Finish。BD_App・BD_DB も同様に作成'],
    header: ['BD', 'Subnet(Gateway IP)', 'Scope / 備考'],
    rows: [
      ['BD_Web', '10.1.1.254/24', 'Advertised Externally(外部公開)'],
      ['BD_App', '10.1.2.254/24', 'Private to VRF'],
      ['BD_DB', '10.1.3.254/24', 'Private to VRF'],
      ['共通設定', 'VRF:VRF_Prod', 'L2 Unknown Unicast:Hardware Proxy'],
      ['共通設定', 'Unicast Routing:有効', 'ARP Flooding:無効'],
    ],
    lw: 4.5,
    point: 'サーバーのデフォルトゲートウェイには、ここで設定したIP(例:Webサーバーは 10.1.1.254)を指定します',
  });

  proc('Step 4・5  AP と EPG の作成(ドメインの関連付け)', 'アプリ単位のAPを作り、その中にEPGを作って BD と ドメイン を指定します', {
    gui: ['Tenants', 'TN_Sample', 'Application Profiles', 'Create Application Profile', '→', 'Application EPGs'],
    steps: ['Application Profiles を右クリック → AP_WebShop を作成', 'AP_WebShop > Application EPGs を右クリック → Create Application EPG', 'Name と Bridge Domain を入力', '「Associate to VM Domain Profiles」等のチェックは不要', '作成後、EPG > Domains を右クリック → Add Physical Domain Association で PHYS_DOM_Servers を追加', 'EPG_App・EPG_DB も同様に作成'],
    header: ['EPG', 'Bridge Domain', 'Domain'],
    rows: [
      ['EPG_Web', 'BD_Web', 'PHYS_DOM_Servers'],
      ['EPG_App', 'BD_App', 'PHYS_DOM_Servers'],
      ['EPG_DB', 'BD_DB', 'PHYS_DOM_Servers'],
      ['(AP)', 'AP_WebShop', 'EPGをまとめる'],
    ],
    lw: 5.0, sfs: 13.5,
    point: 'ドメインの関連付けを忘れると、次の Static Port で Fault(F0467 など)になります',
  });

  proc('Step 6  Static Port(ポートの割り当て)', 'EPG にサーバーのポートと VLAN を割り当てます。ここで初めてサーバーが EPG に所属します', {
    gui: ['EPG_Web', 'Static Ports', '右クリック', 'Deploy Static EPG on PC, VPC, or Interface'],
    steps: ['Path Type で Virtual Port Channel を選択', 'Path で IPG_vPC_Server01 を選択', 'Port Encap に VLAN 番号を入力', 'Deployment Immediacy は Immediate', 'Mode を選択(ESXi 等は Trunk)して Submit', 'EPG_App・EPG_DB も同様に割り当て'],
    header: ['EPG', 'Path(ポリシーグループ)', 'Port Encap / Mode'],
    rows: [
      ['EPG_Web', '101-102 / IPG_vPC_Server01', 'vlan-101 / Trunk'],
      ['EPG_App', '101-102 / IPG_vPC_Server01', 'vlan-102 / Trunk'],
      ['EPG_DB', '101-102 / IPG_vPC_Server02', 'vlan-103 / Trunk'],
      ['(例)単体サーバー', 'Leaf101 / eth1/20', 'vlan-101 / Access(Untagged)'],
    ],
    lw: 4.3,
    point: 'VLAN番号はサーバー側の設定(ESXi のポートグループの VLAN ID など)と必ず一致させます',
  });

  proc('Step 7  Filter の作成', '許可したい通信(プロトコルとポート番号)を Filter として作ります', {
    gui: ['Tenants', 'TN_Sample', 'Contracts', 'Filters', '右クリック', 'Create Filter'],
    steps: ['Name を入力', 'Entries の + で Entry を追加', 'EtherType:IP、IP Protocol:tcp を選択', 'Destination Port From / To にポート番号を入力', 'Update → Submit', '必要な数だけ繰り返す'],
    header: ['Filter', 'Entry', 'EtherType / Protocol / 宛先ポート'],
    rows: [
      ['FLT_HTTP', 'tcp_80', 'IP / tcp / 80'],
      ['FLT_HTTPS', 'tcp_443', 'IP / tcp / 443'],
      ['FLT_TCP8080', 'tcp_8080', 'IP / tcp / 8080'],
      ['FLT_MySQL', 'tcp_3306', 'IP / tcp / 3306'],
      ['FLT_ICMP', 'icmp', 'IP / icmp(疎通確認用・任意)'],
    ],
    point: 'Source Port は通常「unspecified」のまま。宛先ポート(サーバー側の待ち受けポート)だけを指定します',
  });

  proc('Step 8  Contract と Subject の作成', 'Filter を Subject にまとめ、Contract を作ります', {
    gui: ['Tenants', 'TN_Sample', 'Contracts', 'Standard', '右クリック', 'Create Contract'],
    steps: ['Name を入力、Scope は VRF(既定)', 'Subjects の + で Subject を作成', 'Filters の + で Filter を追加', 'Apply Both Directions・Reverse Filter Ports が有効(既定)か確認', 'OK → Submit。他の Contract も同様に作成'],
    header: ['Contract', 'Subject', 'Filter'],
    rows: [
      ['CON_Web-App', 'SUB_TCP8080', 'FLT_TCP8080'],
      ['CON_App-DB', 'SUB_MySQL', 'FLT_MySQL'],
      ['CON_Ext-Web', 'SUB_Web', 'FLT_HTTP / FLT_HTTPS'],
      ['(共通)Scope', 'VRF', '同じVRF内で使う'],
    ],
    point: 'Contract を作っただけではまだ通信できません。次のステップで EPG に provide / consume させます',
  });

  proc('Step 9  Provide / Consume の設定', 'EPG に Contract を追加して、通信を許可します', {
    gui: ['EPG_App', 'Contracts', '右クリック', 'Add Provided Contract / Add Consumed Contract'],
    steps: ['サービスを提供する EPG を開く(例:EPG_App)', 'Contracts を右クリック → Add Provided Contract', 'Contract を選んで Submit', '利用する側の EPG(例:EPG_Web)で Add Consumed Contract', '同じ Contract を選んで Submit'],
    header: ['Contract', 'Provider(提供する側)', 'Consumer(利用する側)'],
    rows: [
      ['CON_Web-App', 'EPG_App', 'EPG_Web'],
      ['CON_App-DB', 'EPG_DB', 'EPG_App'],
      ['CON_Ext-Web', 'EPG_Web', 'EXT_All(L3Out の External EPG)'],
    ],
    point: 'Provider と Consumer が逆でも、Reverse Filter Ports の動きで一見つながることがあります。必ず設計どおりに設定しましょう',
  });

  s = d.content('テナントの完成イメージ', '外部 → Web → AP → DB の通信だけが Contract で許可された状態です',
    '図の矢印は Consumer → Provider の向き(接続を開始する向き)です。矢印のない組み合わせ(例:Web → DB)は通信できません。');
  {
    const ys = TOP + 0.3;
    const NW = 2.2, ST = (CW - NW) / 3;
    const nodes = [['EXT_All', '外部(L3Out)', 'l3out'], ['EPG_Web', 'BD_Web 10.1.1.0/24', 'epg'], ['EPG_App', 'BD_App 10.1.2.0/24', 'epg'], ['EPG_DB', 'BD_DB 10.1.3.0/24', 'epg']];
    nodes.forEach(([n, sub, k], i) => d.node(s, n, { kind: k, x: MX + i * ST, y: ys, w: NW, h: 1.0, sub, fontSize: 16 }));
    const cons = [['CON_Ext-Web', 'tcp/80・443'], ['CON_Web-App', 'tcp/8080'], ['CON_App-DB', 'tcp/3306']];
    cons.forEach(([c, p], i) => {
      const x = MX + i * ST + NW;
      const gx = ST - NW;
      d.arrow(s, x + 0.02, ys + 0.5, x + gx - 0.02, ys + 0.5, { color: C.accent5, width: 2.5 });
      d.tbox(s, [{ text: c, options: { bold: true, fontSize: 12, breakLine: true } }, { text: p, options: { fontSize: 11 } }], { x: x + gx / 2 - 0.9, y: ys + 1.2, w: 1.8, h: 0.62, fill: C.accent5, transparency: 82, color: C.accent5, margin: 1 });
    });
    const ports = [['外部ルーター', 'Leaf103/104 eth1/48', 'OSPF Area 0'], ['Webサーバー', 'vPC 101-102(eth1/10)', 'vlan-101'], ['APサーバー', 'vPC 101-102(eth1/10)', 'vlan-102'], ['DBサーバー', 'vPC 101-102(eth1/11)', 'vlan-103']];
    ports.forEach(([n, p, v], i) => {
      const x = MX + i * ST;
      d.line(s, x + NW / 2, ys + 1.0, x + NW / 2, ys + 2.1, { color: C.accent3, width: 1.5, dash: 'dash' });
      d.box(s, { x, y: ys + 2.1, w: NW, h: 1.3, fill: C.background2 });
      d.text(s, [{ text: n, options: { bold: true, color: C.text2, fontSize: 14, breakLine: true } }, { text: p, options: { fontSize: 12, breakLine: true } }, { text: v, options: { fontSize: 12, color: C.accent1, bold: true } }], { x: x + 0.1, y: ys + 2.15, w: NW - 0.2, h: 1.2, valign: 'middle', align: 'center' });
    });
  }
  d.point(s, 'VRF_Prod は Enforced なので、Contract で許可した通信以外(例:Web → DB の直接通信)は自動的に遮断されます');

  // ---------------- Phase 7 ----------------
  d.section('Phase 7', '外部接続(L3Out)', 'ボーダーLeaf と外部ルーターを OSPF でつなぎ、外部からWebにアクセスできるようにします');

  s = d.content('L3Out 作成ウィザードの流れ', 'Tenants > TN_Sample > Networking > L3Outs > Create L3Out で、4つの画面を順に入力します',
    'ウィザードで作られるのは、L3Out・Logical Node Profile・Logical Interface Profile・OSPF Interface Profile・External EPG などのオブジェクトです。');
  d.flowH(s, [
    { head: 'Identity', body: 'L3Out名・VRF・L3ドメイン・プロトコル(OSPFのエリア)' },
    { head: 'Nodes and Interfaces', body: 'ボーダーLeaf・Router ID・インターフェースとIPアドレス' },
    { head: 'Protocols', body: 'OSPFインターフェースポリシー(ネットワークタイプ・認証など)' },
    { head: 'External EPG', body: '外部ネットワークの定義(0.0.0.0/0 など)と Contract' },
  ], { x: MX, y: TOP, w: CW, h: 2.2, headSize: 16, bodySize: 14 });
  d.cards(s, [
    { icon: 'FaClipboardList', head: '事前に準備するもの', body: 'L3ドメイン(L3_DOM_External)、ポートのアクセスポリシー(IPG_Access_L3Out)、BGPルートリフレクタ' },
    { icon: 'FaHandPaper', head: '対向ルーターと合わせるもの', body: 'エリア番号・エリアタイプ・ネットワークタイプ・MTU・認証・IPアドレス' },
  ], { x: MX, y: TOP + 2.38, w: CW, h: 1.57, cols: 2, gap: 0.3, bodySize: 14 });
  d.point(s, 'L3Out は「事前準備(アクセスポリシー・RR)」と「対向との一致」がそろえば、ウィザードで素直に作れます');

  proc('L3Out:Identity と Nodes / Interfaces', 'どのVRFで・どのLeafの・どのポートで外部とつなぐかを入力します', {
    gui: ['Tenants', 'TN_Sample', 'Networking', 'L3Outs', 'Create L3Out'],
    steps: ['Identity:Name・VRF・L3 Domain を入力', 'OSPF にチェックし、Area ID・Area Type を入力', 'Nodes and Interfaces:Interface Types は Routed を選択', 'Node ID・Router ID を入力(Loopbackは既定で使用)', 'Interface に eth1/48・IPアドレス・MTU を入力', 'LF104 も同様に追加'],
    rows: [
      ['Name / VRF', 'L3O_Core / VRF_Prod', ''],
      ['L3 Domain', 'L3_DOM_External', 'Phase 5 で作成'],
      ['OSPF Area ID / Type', '0.0.0.0 / Regular area', '対向と一致させる'],
      ['Node 1(LF103)', 'Router ID 10.255.0.103', 'eth1/48:172.16.0.1/30'],
      ['Node 2(LF104)', 'Router ID 10.255.0.104', 'eth1/48:172.16.0.5/30'],
      ['MTU', '1500', '対向に合わせる(ACI既定は inherit=9000)'],
    ],
    lw: 4.4, sfs: 13,
    point: 'インターフェースの種類(Routed / Sub-Interface / SVI)とMTUは、対向ルーターの設定と必ずそろえます',
  });

  proc('L3Out:Protocols と External EPG', 'OSPFのインターフェース設定と、外部ネットワークを表す External EPG を作ります', {
    gui: ['Create L3Out', 'Protocols', '→', 'External EPG'],
    steps: ['Protocols:OSPF Interface Policy を新規作成', 'Network Type を対向に合わせる(例:Point-to-point)', '(必要なら)認証タイプ・キーを設定', 'External EPG:Name を入力', 'Subnets の + で 0.0.0.0/0 を追加', 'External Subnets for the External EPG にチェックして Finish'],
    rows: [
      ['OSPF Interface Policy', 'OSPF_P2P', '新規作成'],
      ['Network Type', 'Point-to-point', '対向と一致させる'],
      ['Authentication', 'なし(例)', '鍵ローテーションも可(6.1)'],
      ['External EPG Name', 'EXT_All', ''],
      ['Subnet', '0.0.0.0/0', '外部全体'],
      ['Scope', 'External Subnets for Ext EPG', '分類(セキュリティ)用'],
    ],
    lw: 4.4,
    point: 'OSPF のネットワークタイプの既定は Unspecified(Broadcast 相当)。対向が point-to-point なら必ず合わせます',
  });

  proc('BD の関連付け・サブネット広報・Contract', '外部通信に必要な3点セットを設定して、外部 → Web の通信を通します', {
    gui: ['BD_Web', 'Policy', 'L3 Configurations', '→', 'EXT_All', 'Contracts'],
    steps: ['BD_Web の Subnet で Advertised Externally にチェック(Phase 6 で済)', 'BD_Web > L3 Configurations > Associated L3 Outs に L3O_Core を追加', 'L3O_Core > External EPGs > EXT_All > Contracts で Add Consumed Contract', 'CON_Ext-Web を選択', 'EPG_Web で CON_Ext-Web を Provided に追加(Phase 6 で済)'],
    header: ['設定箇所', '設定内容', '目的'],
    rows: [
      ['BD_Web の Subnet', 'Advertised Externally', 'サブネットを外部へ広報'],
      ['BD_Web', 'Associated L3 Outs:L3O_Core', 'どのL3Outで広報するか'],
      ['EXT_All', 'Consumed:CON_Ext-Web', '外部を Consumer に'],
      ['EPG_Web', 'Provided:CON_Ext-Web', 'Web を Provider に'],
    ],
    lw: 4.6,
    point: 'どれか1つでも欠けると外部と通信できません。「広報・関連付け・Contract」の3点をセットで確認しましょう',
  });

  s = d.content('外部ルーター側の設定例(参考)', 'ACI側の設定と「対」になるように、対向ルーターを設定します',
    'コマンドは NX-OS 風の例です。実際の機種やOSに合わせて読み替えてください。ACI側と値を1つずつ照合するのがコツです。');
  d.codeBox(s, [
    'feature ospf',
    '!',
    'router ospf 1',
    '  router-id 10.255.0.1',
    '!',
    'interface Ethernet1/1        ! ← LF103 eth1/48 と接続',
    '  no switchport',
    '  mtu 1500                   ! ← ACI 側の MTU と一致',
    '  ip address 172.16.0.2/30',
    '  ip ospf network point-to-point   ! ← ネットワークタイプ一致',
    '  ip router ospf 1 area 0.0.0.0     ! ← エリア一致',
    '  no shutdown',
    '!',
    'interface Ethernet1/2        ! ← LF104 eth1/48 と接続',
    '  (同様に 172.16.0.6/30)',
  ].join('\n'), { x: MX, y: TOP, w: 7.4, h: 3.95, label: '対向ルーターの設定例(NX-OS 風)', fontSize: 11.5 });
  d.table(s, ['照合項目', 'ACI 側', 'ルーター側'], [
    ['IPアドレス', '172.16.0.1/30', '172.16.0.2/30'],
    ['MTU', '1500', '1500'],
    ['エリア', '0.0.0.0', '0.0.0.0'],
    ['ネットワークタイプ', 'Point-to-point', 'point-to-point'],
    ['認証', 'なし', 'なし'],
  ], { x: 8.25, y: TOP, w: 4.48, colW: [1.6, 1.44, 1.44], fontSize: 12.5, rowH: 0.55 });
  d.text(s, '外部ルーターは BD_Web のサブネット(10.1.1.0/24)を OSPF で受け取れていれば OK', { x: 8.25, y: TOP + 3.45, w: 4.48, h: 0.5, fontSize: 12.5, bold: true, color: C.accent1 });
  d.point(s, 'ネイバーが張れたら、外部ルーターの経路表に 10.1.1.0/24 が載っているか、ACI 側にデフォルト経路などが来ているかを確認します');

  s = d.content('参考:BGP で L3Out を作る場合', 'OSPF との違いは「プロトコルの選択」と「BGP ピアの設定」。それ以外の流れ(Contract・BD の関連付け)は同じです',
    'Cisco コミュニティの日本語ドキュメント「ACI 外部 L3 接続の簡易設定(BGP)」の手順を、この資料の構成に合わせて整理したものです。');
  d.stepsV(s, [
    { head: 'BGP RR を確認', body: 'System Settings の AS 番号(例 65001)がファブリックの AS になる' },
    { head: 'Identity', body: 'L3Out 作成時に BGP にチェック(VRF・L3 ドメインは OSPF と同じ)' },
    { head: 'Nodes / Interfaces', body: 'ボーダー Leaf・Router ID・インターフェース(Routed / SVI)と IP' },
    { head: 'BGP Peer', body: 'Peer Address・Remote AS を設定(Loopback 間なら静的経路と eBGP Multihop)' },
    { head: 'External EPG・Contract', body: '0.0.0.0/0 の External EPG と Contract、BD への L3Out 関連付け' },
  ], { x: MX, y: TOP, w: 7.2, h: 3.95, headW: 2.0, bodySize: 13 });
  d.codeBox(s, [
    'LF103# show bgp ipv4 unicast summary',
    '         vrf TN_Sample:VRF_Prod',
    '  → ピアの State/PfxRcd を確認',
    '',
    'LF103# show ip route',
    '         vrf TN_Sample:VRF_Prod',
    '  → 外部経路を学習しているか',
    '',
    '外部RT# show ip route',
    '  → 10.1.1.0/24 を受信しているか',
  ].join('\n'), { x: 8.05, y: TOP, w: 4.68, h: 3.95, label: '確認コマンド', fontSize: 11 });
  d.point(s, 'パラメータシートの 50_L3Out に「BGP ピア」の表を用意しています。OSPF / BGP どちらでも記入できます');

  // ---------------- Phase 8 ----------------
  d.section('Phase 8', '動作確認・運用', '設定が期待どおりに動いているかを確認し、日々の運用の進め方を押さえます');

  s = d.content('動作確認のポイント', 'GUIで「設定が正しく入ったか」、CLIと通信テストで「実際に動いているか」を確認します',
    'EPG の Operational タブでは、そのEPGに学習された端末(Client End-Points)や、EPGが展開されたLeaf(Deployed Leaves)を確認できます。');
  d.cards(s, [
    { icon: 'FaBell', head: 'Fault がない', body: 'テナント・EPG・L3Out の Faults タブ、System > Faults で未解決の Fault を確認' },
    { icon: 'FaHeartbeat', head: 'ヘルススコア', body: 'TN_Sample や各EPGのヘルススコアが下がっていないか' },
    { icon: 'FaSearch', head: '端末の学習', body: 'EPG > Operational > Client End-Points にサーバーのMAC/IPが表示されるか' },
    { icon: 'FaServer', head: '展開されたLeaf', body: 'EPG > Operational > Deployed Leaves で、想定どおりのLeafに展開されているか' },
    { icon: 'FaRoute', head: 'L3Out', body: 'OSPF ネイバーが Full か、外部経路をLeafが受け取っているか' },
    { icon: 'FaExchangeAlt', head: '通信テスト', body: 'Web→AP(8080)など許可した通信が通り、Web→DB など許可していない通信が止まるか' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, bodySize: 14 });
  d.point(s, '「許可した通信が通る」だけでなく「許可していない通信が止まる」ことも確認するのが ACI らしい試験です');

  s = d.content('よく使う確認コマンド', 'APIC と Leaf で使う代表的なコマンドです(Leaf は SSH でログイン)',
    'VRF は「テナント名:VRF名」の形式で指定します(例:TN_Sample:VRF_Prod)。zoning-rule は Contract から作られた許可ルールの一覧です。');
  d.table(s, ['場所', 'コマンド', '確認できること'], [
    ['APIC', 'acidiag avread', 'APICクラスタの状態'],
    ['APIC', 'acidiag fnvread', '登録済みスイッチの一覧と状態'],
    ['APIC', 'moquery -c fvBD', 'オブジェクトの検索(例:全BD)'],
    ['Leaf', 'show vlan extended', 'VLAN と EPG の対応'],
    ['Leaf', 'show endpoint vrf TN_Sample:VRF_Prod', '学習したエンドポイント(MAC/IP)'],
    ['Leaf', 'show ip route vrf TN_Sample:VRF_Prod', 'VRF のルーティングテーブル'],
    ['Leaf', 'show ip ospf neighbors vrf TN_Sample:VRF_Prod', 'OSPF ネイバーの状態(ボーダーLeaf)'],
    ['Leaf', 'show zoning-rule', 'Contract から作られた許可ルール'],
    ['Leaf', 'show vpc brief / show discoveryissues', 'vPCの状態 / 検出時の問題'],
  ], { x: MX, y: TOP, w: CW, colW: [1.2, 5.8, 5.133], fontSize: 12.5, rowH: 0.41 });
  d.point(s, 'GUIの Operations > Visibility & Troubleshooting を使うと、2つの端末間の経路やドロップを画面で確認できます');

  s = d.content('Contract が効いているかを CLI で確認する', 'Leaf では Contract が「zoning-rule」として登録されます。VRF の番号(VNID)と EPG の番号(pcTag)で絞り込んで確認します',
    'Cisco コミュニティの日本語ドキュメント「ACI Contract および Service Graph PBR CLI による確認方法」の手順を、この資料の構成に合わせて整理したものです。pcTag は GUI の EPG > Policy > General、VNID は VRF の Policy(Segment)でも確認できます。');
  d.stepsV(s, [
    { head: 'VRF の VNID', body: 'show vrf TN_Sample:VRF_Prod detail(Encap の vxlan 番号)' },
    { head: '端末の pcTag', body: 'show system internal epm endpoint ip 10.1.1.11(VNID・pcTag・IF)' },
    { head: 'ルールを確認', body: 'show zoning-rule scope <VNID> src-epg <pcTag> dst-epg <pcTag>' },
    { head: 'Filter の中身', body: 'show zoning-filter filter <FilterID>(許可されているポート)' },
    { head: 'PBR を使う場合', body: 'show service redir info group <ID>(Action が redir になる)' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, headW: 2.1, bodySize: 13.5 });
  d.point(s, 'zoning-rule の Action が permit / deny / redir のどれかを見ると、「Contract で止まっているか」がすぐ分かります');

  s = d.content('通信できないときの切り分け手順', '下の層(物理)から順番に確認していくと、原因に早くたどり着けます',
    '切り分けの順番は、資料②の「つまずきポイント」と対応しています。症状が出ている層を見つけたら、該当する設定を見直します。');
  d.stepsV(s, [
    { head: '物理', body: 'リンクは Up か?LLDP で隣接機器が見えるか?vPC / LACP は Up か?' },
    { head: 'アクセスポリシー', body: 'Fault(F0467 など)は出ていないか?VLAN はプールの範囲内か?ドメインは関連付いているか?' },
    { head: 'エンドポイント', body: 'EPG の Client End-Points に端末が見えるか?VLAN・モードはサーバーと一致しているか?' },
    { head: 'Contract', body: 'Provider / Consumer は正しいか?Filter のポートは合っているか?(show zoning-rule)' },
    { head: 'ルーティング', body: 'BD の Unicast Routing・サブネット、L3Out のネイバー・広報設定、BGP RR は正しいか?' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, headW: 2.4, bodySize: 14.5 });
  d.point(s, '一度に複数の設定を変えないこと。1か所直したら確認する、を繰り返すのが近道です');

  s = d.content('変更作業の進め方(運用フロー)', 'サーバー追加などの変更も、毎回同じ流れで行うと安全です',
    'スナップショットは Admin > Config Rollbacks から取得でき、問題があればその時点に戻せます。変更前後の差分も確認できます。');
  d.flowH(s, [
    { head: 'シート更新', body: 'パラメータシートに変更内容を記入し、レビューを受ける' },
    { head: 'スナップショット', body: '変更前の状態を保存(Config Rollback 用)' },
    { head: '設定', body: 'GUI(または API / Ansible)で設定。手順は Phase 5〜7 と同じ' },
    { head: '確認', body: 'Fault・ヘルススコア・通信テストで確認' },
    { head: '記録・バックアップ', body: '作業記録を残し、Config Export を実行' },
  ], { x: MX, y: TOP, w: CW, h: 2.45, gap: 0.35, headSize: 14.5, bodySize: 13, headH: 0.7, numSize: 0.44 });
  d.cards(s, [
    { icon: 'FaPlug', head: 'サーバー追加の例', body: 'IPG作成 → IFセレクター追加 → EPGにStatic Port追加(アクセスポリシーとテナントの一部だけ)' },
    { icon: 'FaHistory', head: '誰が変えたか分かる', body: '監査ログに操作者と内容が残るので、個人アカウントで作業する' },
  ], { x: MX, y: TOP + 2.6, w: CW, h: 1.35, cols: 2, gap: 0.3, bodySize: 13.5, iconSize: 0.45, pad: 0.15 });
  d.point(s, '「シートが正」を守ると、設定とドキュメントがずれず、引き継ぎや障害対応がスムーズになります');

  s = d.content('付録:REST API で自動化する', 'GUIで覚えた設定は、REST API や Ansible でまとめて投入できます',
    'API Inspector は GUI 右上の設定(歯車)メニューなどから開けます。GUIで1回操作して出てきた JSON を、スクリプトのひな形にするのが近道です。');
  d.codeBox(s, [
    'POST https://192.168.10.11/api/mo/uni.json',
    '{ "fvTenant": { "attributes": { "name": "TN_Sample" },',
    '  "children": [',
    '    { "fvCtx": { "attributes": { "name": "VRF_Prod" } } },',
    '    { "fvBD":  { "attributes": { "name": "BD_Web" },',
    '        "children": [',
    '          { "fvRsCtx":  { "attributes": { "tnFvCtxName": "VRF_Prod" } } },',
    '          { "fvSubnet": { "attributes": { "ip": "10.1.1.254/24",',
    '                                          "scope": "public" } } } ] } } ] } }',
  ].join('\n'), { x: MX, y: TOP, w: 7.6, h: 3.95, label: 'REST API:テナント・VRF・BD を一度に作成', fontSize: 11 });
  d.bullets(s, [
    { head: 'まず認証', text: 'POST /api/aaaLogin.json でログインしてトークンを取得' },
    { head: 'API Inspector', text: 'GUI操作に対応するURLとJSONを確認できる' },
    { head: 'Ansible', text: 'cisco.aci コレクション(aci_tenant、aci_bd など)' },
    { head: 'Terraform', text: 'ACI プロバイダで構成をコード管理' },
    { head: 'シートから生成', text: 'パラメータシートの値からスクリプトを作れば大量設定も一括' },
  ], { x: 8.45, y: TOP + 0.05, w: 4.28, h: 3.9, fontSize: 14, paraSpaceAfter: 9 });
  d.point(s, 'Subnet の scope「public」は GUI の Advertised Externally に相当します。GUIとAPIの対応は API Inspector で確認できます');

  s = d.content('まとめ:構築チェックリスト', 'Phase ごとの完了条件です。すべてにチェックが付けば、基本構成の完成です');
  d.table(s, ['Phase', '完了条件', '✓'], [
    ['0 設計', 'パラメータシートが完成し、TEP・Infra VLAN・GIPo・ノードIDをレビュー済み', '□'],
    ['1 配線', '配線表どおりに接続し、OOB ⇔ CIMC の疎通を確認', '□'],
    ['2 APIC', '3台のAPICが Fully Fit', '□'],
    ['3 登録', '全スイッチが Active、トポロジが正しく表示', '□'],
    ['4 Day0', 'OOB・NTP・DNS・BGP RR・推奨設定・監視・バックアップを設定', '□'],
    ['5 アクセス', 'ポートが Up、vPC / LACP が正常、Fault なし', '□'],
    ['6 テナント', 'EPG に端末が学習され、許可した通信だけが通る', '□'],
    ['7 L3Out', 'OSPF ネイバー Full、外部 → Web の通信が成功', '□'],
    ['8 運用', 'スナップショットと Config Export を取得し、作業記録を残した', '□'],
  ], { x: MX, y: TOP, w: CW, colW: [1.9, 9.433, 0.8], fontSize: 14, rowH: 0.48 });

  d.end('おつかれさまでした', [
    '資料① で全体像、資料② で各項目、資料③ で設定の流れを学びました',
    'パラメータシート(Excel)に自社の値を記入して、検証環境で実際に手を動かしてみましょう',
    '迷ったら資料②の項目解説と、Cisco 公式の APIC 6.1 構成ガイドを参照',
  ]);

  await d.save('/home/claude/aci/out/ACI入門③_設定・作成の流れ.pptx');
  console.log('deck3 saved');
})().catch((e) => { console.error(e); process.exit(1); });
