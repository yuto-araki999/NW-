// Deck 1: ACIとは / 目的 / 機器 / 出来ること / 概念
const { makeDeck, MX, CW, TOP } = require('./lib');

(async () => {
  const d = await makeDeck({
    title: 'Cisco ACI 入門① ACIとは・目的・機器・出来ること・概念',
    footer: 'Cisco ACI 入門 ①  ACIとは・目的・機器・出来ること・概念  |  APIC 6.1',
  });
  const C = d.C;
  let s;

  // ---------------- 表紙・導入 ----------------
  d.title({
    kicker: 'Cisco ACI 学習シリーズ 1 / 3',
    title: 'Cisco ACI 入門 ①',
    subtitle: 'ACIとは・目的・機器・\n出来ること・基本概念',
    meta: '対象バージョン:APIC 6.1(x) / ACIモードスイッチ 16.1(x)\n想定読者:ACIを初めて学ぶ方',
    notes: 'このシリーズは3つの資料で構成されています。本資料①ではACIの全体像をつかむことを目的にしています。細かい設定値よりも「なぜ・何のために」を重視して読んでください。',
  });

  s = d.content('この資料で学ぶこと', 'ACIの全体像を「なぜ → 何で → 何ができて → どう考えるか」の順に押さえます',
    '最初から全部覚える必要はありません。用語が出てきたら最後の用語集に戻って確認しながら読み進めてください。');
  {
    const goals = [
      'ACIが「何のための仕組みか」を自分の言葉で説明できる',
      'APIC・Spine・Leaf の役割と、つなぎ方のルールが分かる',
      'ACIで出来ること(代表的な機能)をイメージできる',
      'テナント/アクセスポリシーなど ACI 特有の「考え方」が分かる',
    ];
    d.text(s, 'ゴール', { x: MX, y: TOP, w: 6.6, h: 0.4, fontSize: 16, bold: true, color: C.accent1 });
    goals.forEach((g, i) => {
      const y = TOP + 0.5 + i * 1.08;
      d.box(s, { x: MX, y, w: 6.7, h: 0.92, fill: C.background2 });
      d.iconCircle(s, 'FaCheckCircle', MX + 0.18, y + 0.18, 0.56, C.accent1);
      d.text(s, g, { x: MX + 0.95, y, w: 5.65, h: 0.92, fontSize: 15, valign: 'middle' });
    });
    const rx = 7.75, rw = 4.98;
    d.text(s, 'シリーズ構成', { x: rx, y: TOP, w: rw, h: 0.4, fontSize: 16, bold: true, color: C.accent1 });
    const series = [
      ['① ACIとは・目的・機器・出来ること・概念', '本資料:全体像をつかむ', true],
      ['② ACIの各項目', 'Tenant・VRF・BD・EPG・Contract・L3Out・アクセスポリシーを1つずつ解説', false],
      ['③ 設定・作成の流れ', '初期構築 → ファブリック登録 → アクセスポリシー → テナント → 外部接続', false],
      ['付録 パラメータシート(Excel)', '機器・概念ごとのシートに設計値を記入', false],
    ];
    series.forEach(([h, b, cur], i) => {
      const y = TOP + 0.5 + i * 1.08;
      d.box(s, { x: rx, y, w: rw, h: 0.92, fill: cur ? C.accent1 : C.background2 });
      d.text(s, h, { x: rx + 0.2, y: y + 0.08, w: rw - 0.4, h: 0.38, fontSize: 15, bold: true, color: cur ? C.background1 : C.text2, valign: 'middle' });
      d.text(s, b, { x: rx + 0.2, y: y + 0.46, w: rw - 0.4, h: 0.42, fontSize: 12, color: cur ? C.background1 : C.accent3, valign: 'top' });
    });
  }

  d.agenda('目次', 'この資料は5つの章で構成されています', [
    { no: '01', title: 'ACIとは', desc: '一言でいうと? SDNとの関係、従来型との違い' },
    { no: '02', title: 'ACIの目的', desc: 'なぜACIを使うのか ― 5つのメリット' },
    { no: '03', title: 'ACIを構成する機器', desc: 'APIC・Spine・Leaf の役割と配線ルール' },
    { no: '04', title: 'ACIで出来ること', desc: '論理NW・セグメンテーション・外部接続・自動化など' },
    { no: '05', title: 'ACIの基本概念', desc: 'ポリシーモデル、テナントとアクセスポリシー' },
    { no: '06', title: '用語集・まとめ', desc: '覚えておきたい用語 24 個と振り返り' },
  ]);

  // ---------------- 01 ACIとは ----------------
  d.section('01', 'ACIとは', 'まずは「ACIって何者?」を一言で言えるようになろう');

  s = d.content('ACIを一言でいうと', '「やりたいこと(ポリシー)を書くと、ネットワーク全体を自動で設定してくれる仕組み」',
    'ACIはCisco社の製品名です。スイッチ(Nexus 9000シリーズ)をACIモードで動かし、APICというコントローラから管理します。');
  d.box(s, { x: MX, y: TOP + 0.05, w: CW, h: 1.15, fill: C.text2 });
  d.text(s, [
    { text: 'ACI', options: { fontSize: 30, bold: true, color: C.accent4 } },
    { text: '  =  Application Centric Infrastructure', options: { fontSize: 26, bold: true, color: C.background1, breakLine: true } },
    { text: 'Cisco社のデータセンター向けネットワーク製品(SDNソリューション)', options: { fontSize: 15, color: C.background2 } },
  ], { x: MX + 0.35, y: TOP + 0.1, w: CW - 0.7, h: 1.05, valign: 'middle' });
  d.cards(s, [
    { icon: 'FaCubes', head: 'Application(アプリケーション)', body: 'サーバー上で動くアプリ(Webや業務システム)。ACIは「アプリが必要とする通信」を起点にネットワークを考えます。' },
    { icon: 'FaBullseye', head: 'Centric(中心の)', body: 'VLANやポート番号ではなく、「どのアプリとどのアプリが通信するか」を中心に設計します。' },
    { icon: 'FaNetworkWired', head: 'Infrastructure(基盤)', body: 'Nexus 9000スイッチとコントローラ(APIC)で構成される、データセンターのネットワーク基盤です。' },
  ], { x: MX, y: 3.2, w: CW, h: 2.55, cols: 3 });
  d.point(s, '読み方は「エー・シー・アイ」。“アプリ中心”の考え方で、データセンターのネットワーク構築・運用を自動化する製品です');

  s = d.content('SDNとACIの位置づけ', 'SDN = ネットワークの「頭脳(制御・設定)」を1か所に集め、ソフトウェアで操作する考え方',
    'ACIのAPICは主に「ポリシー(設定)」を管理します。経路計算などはスイッチが自律的に行うので、APICが止まっても通信は止まりません。');
  {
    const pw = 5.85, ph = 3.95;
    // left: traditional
    d.box(s, { x: MX, y: TOP, w: pw, h: ph, fill: C.background2 });
    d.chip(s, '従来のネットワーク', { x: MX + 0.2, y: TOP + 0.18, w: 2.2, fill: C.accent3, color: C.background1 });
    d.iconCircle(s, 'FaUserCog', MX + pw / 2 - 0.3, TOP + 0.65, 0.6, C.accent3);
    d.text(s, '担当者', { x: MX + pw / 2 + 0.4, y: TOP + 0.7, w: 1.2, h: 0.5, fontSize: 13, color: C.accent3, valign: 'middle' });
    for (let i = 0; i < 4; i++) {
      const x = MX + 0.35 + i * 1.33;
      d.icon(s, 'FaBrain', 'n', x + 0.37, TOP + 1.95, 0.36);
      d.node(s, 'SW' + (i + 1), { kind: 'router', x, y: TOP + 2.4, w: 1.1, h: 0.55 });
      d.arrow(s, MX + pw / 2, TOP + 1.25, x + 0.55, TOP + 1.92, { color: C.accent3, dash: 'dash', width: 1.25 });
    }
    d.text(s, '1台ずつログインして設定。各スイッチがそれぞれ判断し、設定もバラバラになりがち', { x: MX + 0.25, y: TOP + 3.1, w: pw - 0.5, h: 0.75, fontSize: 14, valign: 'middle' });
    // right: SDN / ACI
    const rx = MX + pw + 0.43;
    d.box(s, { x: rx, y: TOP, w: pw, h: ph, fill: C.accent1, transparency: 88 });
    d.chip(s, 'SDN(ACI)', { x: rx + 0.2, y: TOP + 0.18, w: 1.6, fill: C.accent1, color: C.background1 });
    d.node(s, 'APIC', { kind: 'apic', x: rx + pw / 2 - 1.1, y: TOP + 0.65, w: 2.2, h: 0.65, sub: 'ポリシーを一元管理' });
    for (let i = 0; i < 4; i++) {
      const x = rx + 0.35 + i * 1.33;
      d.node(s, 'SW' + (i + 1), { kind: 'leaf', x, y: TOP + 2.4, w: 1.1, h: 0.55 });
      d.arrow(s, rx + pw / 2, TOP + 1.3, x + 0.55, TOP + 2.38, { color: C.accent1, width: 1.75 });
    }
    d.text(s, '設定はAPICに集約し、必要なスイッチへ自動配布。スイッチは受け取った設定で自律的に動作', { x: rx + 0.25, y: TOP + 3.1, w: pw - 0.5, h: 0.75, fontSize: 14, valign: 'middle' });
  }
  d.point(s, 'ACIでは APIC=設定・管理の頭脳、スイッチ=通信を運ぶ手足。役割を分けることで一括管理と自動化が可能になります');

  s = d.content('従来型ネットワークとの違い', '設計の単位・通信の許可方法・管理方法が大きく変わります',
    '特に「通信の許可」の考え方が正反対になる点は重要です。ACIでは何も設定しなければEPG間の通信はできません。');
  d.table(s, ['観点', '従来のネットワーク', 'ACI'], [
    ['設定方法', '1台ずつCLIでログインして設定', 'APIC(GUI・CLI・API)から一括で設定'],
    ['設計の単位', 'VLAN・IPアドレス・物理ポート', 'テナント・EPG・Contract(アプリ単位)'],
    ['通信の許可', '基本すべて許可(ACLで個別に制限)', { text: '基本すべて拒否(Contractで許可したものだけ)', options: { bold: true, color: C.accent1 } }],
    ['ループ対策', 'STPでポートを止めて回避', 'STP不要。全リンクをECMPで同時利用'],
    ['拡張', '機器追加のたびに設計・設定変更', 'Leafを接続してAPICに登録するだけ'],
    ['状態の把握', '機器ごとに show コマンドで確認', 'ヘルススコア・Faultで全体を一元把握'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.3, 4.85, 4.983], fontSize: 15, rowH: 0.55 });
  d.point(s, 'ACIの大きな特徴は「ホワイトリスト(許可したものだけ通す)」と「APICでの一括管理」の2つです');

  s = d.content('なぜACIが必要になったのか', 'サーバー台数と変更の回数が増え、「手作業のネットワーク」が限界に',
    '仮想化やクラウドの普及でサーバーの追加・変更が毎日のように発生するようになり、ネットワーク側の作業がボトルネックになりました。');
  d.cards(s, [
    { icon: 'FaClock', head: '作業量の爆発', body: 'VLANを1つ追加するだけでも、数十台のスイッチに順番にログインして設定が必要' },
    { icon: 'FaExclamationTriangle', head: 'ヒューマンエラー', body: 'コピペミス・設定漏れ・機器ごとの設定のズレが、障害の原因になりやすい' },
    { icon: 'FaRandom', head: 'STPの制約', body: 'ループ防止のためにリンクの一部を止める必要があり、帯域を有効に使えない' },
    { icon: 'FaUsers', head: '部門間の言葉の壁', body: 'アプリ担当「WebとDBをつないで」⇔ NW担当「VLAN番号とACLは?」と話が噛み合わない' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 2, gap: 0.3, iconFill: C.accent3 });
  d.point(s, 'ACIは「アプリ目線で設計 → APICが自動で設定 → 全体を見える化」することで、これらの課題を解決します');

  s = d.content('ACIを構成する3つの要素', '「頭脳」「手足」「設計図」の3つで成り立っています',
    'APICは物理サーバー(または仮想マシン)、スイッチはNexus 9000シリーズ、ポリシーはAPICの中に保存される設定データです。');
  d.cards(s, [
    { icon: 'FaBrain', head: 'APIC ― 頭脳', body: ['設定(ポリシー)を保存・管理', 'スイッチへ設定を自動配布', '状態を監視し、GUI / API を提供'] },
    { icon: 'FaNetworkWired', head: 'Spine / Leaf ― 手足', body: ['実際にパケットを転送する', 'Nexus 9000 を ACIモードで使用', 'APICから受け取った設定で動作'] },
    { icon: 'FaClipboardList', head: 'ポリシー ― 設計図', body: ['「何を・どう通信させるか」の定義', 'テナント・EPG・Contract など', 'APIC内にオブジェクトとして保存'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, layout: 'stack', iconSize: 0.8, headSize: 18, bodySize: 15 });
  d.point(s, '「APICがポリシーを持ち、スイッチに配る」という関係を押さえれば、ACIの全体像はつかめます');

  s = d.content('例え話:ACIは「会社組織」', '役割をイメージでつかむと、この後の用語がスッと入ります',
    'あくまでイメージです。特に「本社(APIC)が休んでも支店(Leaf)の営業は続く」という点は、実際のACIの重要な性質と一致します。');
  {
    const rows = [
      ['APIC', 'apic', '本社', '全支店に方針(ポリシー)を指示する。本社が一時的に止まっても、支店の営業(通信)は続く'],
      ['Spine', 'spine', '物流センター', '支店同士を結ぶ中継拠点。お客様(サーバー)は直接来ない'],
      ['Leaf', 'leaf', '支店', 'お客様(サーバー・外部機器)が直接来る窓口。どの支店でも同じサービスを提供'],
      ['ポリシー', 'soft', '社内規則', '本社が作り、必要な支店にだけ配布される'],
      ['テナント', 'tenant', '事業部', '独立した組織単位。規則や予算(設定・通信)を事業部ごとに分けられる'],
    ];
    rows.forEach(([a, k, b, t], i) => {
      const y = TOP + i * 0.95;
      d.node(s, a, { kind: k, x: MX, y, w: 2.3, h: 0.78, fontSize: 16 });
      d.arrow(s, MX + 2.4, y + 0.39, MX + 3.1, y + 0.39, { color: C.accent4, width: 2.25 });
      d.box(s, { x: MX + 3.2, y, w: CW - 3.2, h: 0.78, fill: C.background2 });
      d.text(s, [{ text: b, options: { bold: true, color: C.text2, fontSize: 17 } }, { text: '   ' + t, options: { fontSize: 15 } }], { x: MX + 3.4, y, w: CW - 3.6, h: 0.78, valign: 'middle' });
    });
  }

  s = d.content('ACI 6.1 とは(このシリーズの対象バージョン)', 'APIC 6.1(x) は、スイッチOS 16.1(x) とペアで使う 6.x 系のリリースです',
    '情報はCisco公式リリースノート(6.1(1)・6.1(4)など)に基づきます。マイナーリリースごとに機能が追加されるので、使う版のリリースノートを確認しましょう。');
  {
    const lx = MX, lw = 3.9;
    d.box(s, { x: lx, y: TOP, w: lw, h: 3.95, fill: C.background2 });
    d.text(s, 'バージョンの組み合わせ', { x: lx + 0.25, y: TOP + 0.15, w: lw - 0.5, h: 0.4, fontSize: 15, bold: true, color: C.text2 });
    d.node(s, 'APIC 6.1(x)', { kind: 'apic', x: lx + 0.45, y: TOP + 0.7, w: lw - 0.9, h: 0.7, fontSize: 18, sub: 'コントローラのソフトウェア' });
    d.text(s, '⇅  セットで使う', { x: lx + 0.45, y: TOP + 1.48, w: lw - 0.9, h: 0.4, fontSize: 14, bold: true, color: C.accent1, align: 'center' });
    d.node(s, 'スイッチ 16.1(x)', { kind: 'leaf', x: lx + 0.45, y: TOP + 1.95, w: lw - 0.9, h: 0.7, fontSize: 18, sub: 'ACIモードのNX-OS' });
    d.text(s, '例:APIC 6.1(4) ⇔ スイッチ 16.1(4)\n同じ系列:6.0(x)・6.2(x) など', { x: lx + 0.3, y: TOP + 2.85, w: lw - 0.6, h: 0.95, fontSize: 13, color: C.accent3 });
    d.text(s, '6.1 の主なトピック', { x: 4.85, y: TOP, w: 7.9, h: 0.4, fontSize: 15, bold: true, color: C.accent1 });
    d.bullets(s, [
      { head: '仮想APIC', text: 'ESXi上で動作(6.1(1)で新PID VAPIC-S/L)、Nutanix AHVにも対応(6.1(4))' },
      { head: '物理 ⇔ 仮想の移行', text: '物理APICクラスタと仮想APICクラスタを相互に移行可能(6.1(1))' },
      { head: '新ハードウェア', text: 'APIC-G5 サーバーに対応(6.1(4))' },
      { head: 'ACI Border Gateway', text: '他の VXLAN EVPN ファブリックへ VRF・BD を延伸(6.1(1))' },
      { head: 'ESG の強化', text: 'L3Out の通信を ESG で分類、Multi-Site での利用など(6.1(4))' },
      { head: 'セキュリティ', text: 'OSPF認証と鍵ローテーション、NTPのAES128-CMAC(6.1(1))、TACACS+ over TLS(6.1(4))' },
      { head: '次世代GUI', text: '新しいGUIのプレビュー(6.1(1)、閲覧のみ)' },
    ], { x: 4.85, y: TOP + 0.45, w: 7.88, h: 3.5, fontSize: 15, paraSpaceAfter: 7 });
  }
  d.point(s, '6.1 では APIC-M1/L1 はサポート対象外。導入やアップグレードの前に、必ずリリースノートで対応機種と推奨バージョンを確認しましょう');

  // ---------------- 02 目的 ----------------
  d.section('02', 'ACIの目的', 'ACIを導入すると何がうれしいのか? 5つのメリットで整理します');

  s = d.content('ACI導入の5つの目的', 'ひと言でいえば「速く・正確に・安全に・見える化して・止まらない」ネットワーク運用',
    '次のスライドから、5つの目的を1つずつ具体例で見ていきます。');
  d.cards(s, [
    { icon: 'FaRobot', head: '自動化', body: '手作業をなくし、構築・変更を速く正確に。\n\n例:EPGの追加が数分で完了' },
    { icon: 'FaSitemap', head: '一元管理', body: 'APIC 1か所で全スイッチを管理。\n\n例:個別ログインが不要に' },
    { icon: 'FaShieldAlt', head: 'セキュリティ', body: '許可した通信だけを通すホワイトリスト型。\n\n例:Web→DBの直接通信を禁止' },
    { icon: 'FaEye', head: '可視化', body: 'ヘルススコアやFaultで状態がひと目で分かる。\n\n例:障害箇所をすぐ特定' },
    { icon: 'FaArrowsAlt', head: '拡張性・可用性', body: 'Spine-Leafで止まりにくく、広げやすい。\n\n例:Leaf追加で拡張' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 5, layout: 'stack', iconSize: 0.85, headSize: 17, bodySize: 15, gap: 0.22 });
  d.point(s, '「ネットワークの作業がボトルネックにならない」状態を作ることが、ACI導入の最終的なゴールです');

  s = d.content('目的① 自動化:作業を「1回」に', '同じ変更を何十台にも繰り返す作業がなくなります',
    '例はVLAN追加ですが、ACIではEPGを作成してポートに割り当てる操作に相当します。APICは、そのEPGを使うポートがあるLeafにだけ設定を配ります。');
  d.compare(s,
    { head: 'Before:従来のネットワーク', icon: 'FaClock', items: [
      '例:VLAN 100 を 20 台のスイッチに追加',
      '20 台に順番にログインして設定',
      'トランクポートの許可VLANも1台ずつ変更',
      '確認作業も 20 回',
      { head: '結果:', text: '数時間かかり、ミスのリスクも大きい' },
    ] },
    { head: 'After:ACI', color: C.accent1, icon: 'FaRobot', items: [
      'APICでEPG(+ポート割当)を1回設定',
      'APICが必要なLeafにだけ自動で配布',
      'どのLeafに配られたかもAPIC画面で確認',
      '同じ設定はスクリプトで量産も可能',
      { head: '結果:', text: '数分で完了し、設定の一貫性も保てる' },
    ] },
    { x: MX, y: TOP, w: CW, h: 3.95, fontSize: 17, psa: 14 });
  d.point(s, 'GUIの操作も裏側では REST API が呼ばれています。スクリプトや Ansible を使えば完全な自動化も可能です');

  s = d.content('目的② 一元管理:管理の入口は APIC だけ', 'どの方法で操作しても、相手はAPIC。スイッチに個別ログインする必要はありません',
    'スイッチにSSHでログインしてshowコマンドを打つことはできますが、設定変更は基本的にAPICから行います。');
  {
    const methods = [['GUI', 'FaDesktop', 'ブラウザ'], ['CLI', 'FaTerminal', 'SSH'], ['REST API', 'FaCode', 'スクリプト']];
    methods.forEach(([m, ic, sub], i) => {
      const y = TOP + 0.15 + i * 1.15;
      d.box(s, { x: MX, y, w: 2.05, h: 0.85, fill: C.background2 });
      d.iconCircle(s, ic, MX + 0.12, y + 0.15, 0.55, C.accent3);
      d.text(s, [{ text: m, options: { bold: true, fontSize: 15, color: C.text2, breakLine: true } }, { text: sub, options: { fontSize: 12, color: C.accent3 } }], { x: MX + 0.75, y, w: 1.3, h: 0.85, valign: 'middle' });
      d.arrow(s, MX + 2.1, y + 0.42, 3.05, TOP + 1.85, { color: C.accent3, width: 1.5 });
    });
    d.box(s, { x: 3.1, y: TOP + 0.85, w: 1.9, h: 2.0, fill: C.accent2 });
    d.text(s, 'APIC\nクラスタ', { x: 3.1, y: TOP + 0.95, w: 1.9, h: 0.75, fontSize: 15, bold: true, align: 'center', color: C.text1 });
    ['1', '2', '3'].forEach((n, i) => d.tbox(s, n, { x: 3.27 + i * 0.53, y: TOP + 1.9, w: 0.46, h: 0.6, fill: C.background1, color: C.text1, fontSize: 13, bold: true }));
    const sw = [['Spine 201', 'spine'], ['Spine 202', 'spine'], ['Leaf 101', 'leaf'], ['Leaf 102', 'leaf']];
    sw.forEach(([n, k], i) => {
      const y = TOP + 0.15 + i * 0.9;
      d.node(s, n, { kind: k, x: 5.55, y, w: 1.65, h: 0.6 });
      d.arrow(s, 5.0, TOP + 1.85, 5.53, y + 0.3, { color: C.accent1, width: 1.75 });
    });
    d.bullets(s, [
      { head: '管理の入口はAPICだけ', text: 'GUI・CLI・REST APIのどれを使っても操作対象はAPIC' },
      { head: '個別設定は不要', text: 'APICが必要なスイッチに設定を自動で配る' },
      { head: '設定はAPICのDBに保存', text: 'クラスタ内の複数APICに複製されるので安全' },
      { head: '交換も簡単', text: '故障したスイッチを交換・再登録すると、設定が自動で戻る' },
    ], { x: 7.75, y: TOP + 0.1, w: 4.98, h: 3.85, fontSize: 15, paraSpaceAfter: 10 });
  }
  d.point(s, '「どこで設定するんだっけ?」に迷わない。管理ポイントが1つになることで運用の負荷が大きく下がります');

  s = d.content('目的③ セキュリティ:ホワイトリスト型の通信制御', 'グループ(EPG)が違えば、許可(Contract)するまで通信できません',
    'EPGはサーバーのグループ、Contractは通信の許可ルールです。詳しくは資料②で解説します。');
  {
    d.node(s, 'EPG_Web', { kind: 'epg', x: 0.85, y: TOP + 0.3, w: 2.2, h: 0.95, sub: 'Webサーバー群', fontSize: 15 });
    d.node(s, 'EPG_App', { kind: 'epg', x: 4.95, y: TOP + 0.3, w: 2.2, h: 0.95, sub: 'APサーバー群', fontSize: 15 });
    d.node(s, 'EPG_DB', { kind: 'epg', x: 4.95, y: TOP + 2.75, w: 2.2, h: 0.95, sub: 'DBサーバー群', fontSize: 15 });
    d.arrow(s, 3.07, TOP + 0.78, 4.93, TOP + 0.78, { color: C.accent6, width: 2.5 });
    d.text(s, '✓ Contract:tcp/8080', { x: 3.0, y: TOP + 0.33, w: 2.0, h: 0.38, fontSize: 12, bold: true, color: C.accent6, align: 'center' });
    d.arrow(s, 6.05, TOP + 1.27, 6.05, TOP + 2.73, { color: C.accent6, width: 2.5 });
    d.text(s, '✓ Contract:\ntcp/3306', { x: 6.15, y: TOP + 1.6, w: 1.45, h: 0.75, fontSize: 12, bold: true, color: C.accent6 });
    d.arrow(s, 2.0, TOP + 1.27, 4.93, TOP + 3.2, { color: C.accent5, width: 2.25, dash: 'dash' });
    d.text(s, '✕ Contractなし\n→ 通信できない', { x: 1.0, y: TOP + 2.45, w: 2.3, h: 0.75, fontSize: 13, bold: true, color: C.accent5 });
    d.bullets(s, [
      { head: 'デフォルトは「拒否」', text: 'EPGが違えば、許可するまで通信できない' },
      { head: 'Contractで許可', text: '「誰が・誰に・何のポートで」通信してよいかを定義' },
      { head: '同じEPG内は自由', text: '同じグループのサーバー同士は既定で通信可能' },
      { head: '穴があきにくい', text: '不要な通信は最初から閉じている。設定漏れは「通信できない」形で表に出る' },
    ], { x: 7.85, y: TOP + 0.1, w: 4.88, h: 3.85, fontSize: 15, paraSpaceAfter: 10 });
  }
  d.point(s, '従来の「全部許可してACLで絞る(ブラックリスト)」から「必要なものだけ許可する(ホワイトリスト)」へ');

  s = d.content('目的④ 可視化:状態がひと目で分かる', '「どこで・何が起きているか」をAPICの画面だけで追えます',
    'ヘルススコアは、Faultの数と重要度などから自動計算されます。スコアが下がったオブジェクトを辿ると原因に行き着けます。');
  {
    d.box(s, { x: MX, y: TOP, w: 3.7, h: 3.95, fill: C.text2 });
    d.text(s, 'HEALTH SCORE(例)', { x: MX + 0.3, y: TOP + 0.25, w: 3.1, h: 0.35, fontSize: 13, bold: true, color: C.accent4 });
    d.text(s, [{ text: '92', options: { fontSize: 80, bold: true, color: C.background1 } }, { text: ' / 100', options: { fontSize: 22, color: C.accent4 } }], { x: MX + 0.3, y: TOP + 0.6, w: 3.2, h: 1.5, valign: 'middle' });
    d.text(s, 'テナント・EPG・スイッチなど、あらゆるオブジェクトに 0〜100 点のスコアがつく', { x: MX + 0.3, y: TOP + 2.25, w: 3.15, h: 1.5, fontSize: 14, color: C.background2 });
    d.cards(s, [
      { icon: 'FaBell', head: 'Fault(障害・警告)', body: '障害や設定の不備を重要度つきで通知。原因と対処のヒントも表示' },
      { icon: 'FaSearch', head: 'エンドポイント追跡', body: 'IP・MACアドレスから、端末がどのLeafのどのポートにいるかを検索' },
      { icon: 'FaHistory', head: '監査ログ', body: '「誰が・いつ・何を」変更したかを記録。変更起因の障害調査に有効' },
      { icon: 'FaChartLine', head: 'Capacity Dashboard', body: 'VLAN・エンドポイント・ポリシー用メモリなどの使用率を確認' },
    ], { x: 4.55, y: TOP, w: 8.18, h: 3.95, cols: 2, bodySize: 14 });
  }
  d.point(s, 'トラブル時の切り分けが速くなるのが最大のメリット。普段からヘルススコアとFaultを見る習慣をつけましょう');

  s = d.content('目的⑤ 拡張性と可用性', 'Spine-Leaf 構成で「止まりにくく、広げやすい」ネットワークに',
    'Spine-Leaf構成は、どの2台のLeafの間にもSpineの数だけ等しい経路がある構成です。ECMPで負荷分散しながら、障害時は残りの経路で通信を続けます。');
  {
    const sp = [[1.2, 'Spine 201', 'spine'], [3.2, 'Spine 202', 'spine'], [5.2, 'Spine追加', 'ghost']];
    const lf = [[0.7, 'Leaf 101'], [2.15, 'Leaf 102'], [3.6, 'Leaf 103'], [5.05, 'Leaf追加']];
    sp.forEach(([x]) => lf.forEach(([lx], j) => {
      const ghost = x === 5.2 || j === 3;
      d.line(s, x + 0.7, TOP + 0.85, lx + 0.65, TOP + 2.25, { color: ghost ? C.accent3 : C.accent4, width: ghost ? 1 : 1.75, dash: ghost ? 'dash' : undefined });
    }));
    sp.forEach(([x, n, k]) => d.node(s, n, { kind: k, x, y: TOP + 0.3, w: 1.4, h: 0.55 }));
    lf.forEach(([x, n], j) => d.node(s, n, { kind: j === 3 ? 'ghost' : 'leaf', x, y: TOP + 2.25, w: 1.3, h: 0.55 }));
    d.box(s, { x: MX, y: TOP + 3.1, w: 6.2, h: 0.8, fill: C.background2 });
    d.text(s, 'どのサーバー間も「Leaf → Spine → Leaf」の2ホップ。経路が短く一定', { x: MX + 0.2, y: TOP + 3.1, w: 5.8, h: 0.8, fontSize: 14, valign: 'middle', bold: true, color: C.text2 });
    d.bullets(s, [
      { head: '経路が一定', text: 'どのLeaf間も2ホップ。遅延が予測しやすい' },
      { head: '全リンクを使う', text: 'STPで止めず、ECMPで全経路を同時利用。1本切れても自動で迂回' },
      { head: '横に広げやすい', text: 'ポートが足りなければLeafを、帯域が足りなければSpineを追加' },
      { head: '止まりにくい', text: 'APICが止まってもユーザーの通信は継続(管理と転送の分離)' },
    ], { x: 7.2, y: TOP + 0.1, w: 5.53, h: 3.85, fontSize: 15, paraSpaceAfter: 10 });
  }
  d.point(s, 'この Spine-Leaf(Clos)構成は、大規模データセンターでも使われる標準的な設計です');

  // ---------------- 03 機器 ----------------
  d.section('03', 'ACIを構成する機器', 'APIC・Spine・Leaf の役割と、つなぎ方のルール');

  s = d.content('ACIの全体構成図', 'APIC・Spine・Leaf と、そこにつながる機器の関係を1枚で',
    'この図はこのシリーズ全体で使う構成例です(APIC×3、Spine×2、Leaf×4)。Leaf101/102 にAPICとサーバー、Leaf103/104 に外部ルーターを接続しています。');
  {
    d.box(s, { x: MX, y: TOP, w: 8.95, h: 3.0, fill: C.accent4, transparency: 82 });
    d.text(s, 'ACIファブリック', { x: MX + 0.15, y: TOP + 0.08, w: 2.5, h: 0.35, fontSize: 13, bold: true, color: C.accent1 });
    const sp = [[2.7, 'Spine 201'], [5.7, 'Spine 202']];
    const lf = [[0.8, 'Leaf 101'], [2.95, 'Leaf 102'], [5.1, 'Leaf 103'], [7.25, 'Leaf 104']];
    sp.forEach(([x]) => lf.forEach(([lx]) => d.line(s, x + 0.85, TOP + 0.95, lx + 0.8, TOP + 2.15, { color: C.accent1, width: 1.75 })));
    sp.forEach(([x, n]) => d.node(s, n, { kind: 'spine', x, y: TOP + 0.3, w: 1.7, h: 0.65, fontSize: 15 }));
    lf.forEach(([x, n]) => d.node(s, n, { kind: 'leaf', x, y: TOP + 2.15, w: 1.6, h: 0.65, fontSize: 15 }));
    // endpoints
    const ey = TOP + 3.85;
    [0.7, 1.6, 2.5].forEach((x, i) => {
      d.line(s, x + 0.4, ey, 1.6, TOP + 2.8, { color: C.accent3, width: 1 });
      d.line(s, x + 0.4, ey, 3.75, TOP + 2.8, { color: C.accent3, width: 1 });
      d.node(s, 'APIC' + (i + 1), { kind: 'apic', x, y: ey, w: 0.8, h: 0.5, fontSize: 12 });
    });
    d.line(s, 4.2, ey, 1.6, TOP + 2.8, { color: C.accent3, width: 1.25 });
    d.line(s, 4.2, ey, 3.75, TOP + 2.8, { color: C.accent3, width: 1.25 });
    d.node(s, 'サーバー', { kind: 'server', x: 3.55, y: ey, w: 1.3, h: 0.5, fontSize: 12, sub: 'vPCで冗長接続', subSize: 9 });
    d.line(s, 7.05, ey, 5.9, TOP + 2.8, { color: C.accent3, width: 1.25 });
    d.line(s, 7.05, ey, 8.05, TOP + 2.8, { color: C.accent3, width: 1.25 });
    d.node(s, '外部ルーター', { kind: 'router', x: 6.2, y: ey, w: 1.7, h: 0.5, fontSize: 12 });
    d.text(s, '↓ WAN / 社内LAN へ', { x: 6.2, y: ey + 0.55, w: 1.9, h: 0.35, fontSize: 11, color: C.accent3, align: 'center' });
    d.text(s, 'APICクラスタ(各APICは2台のLeafへ接続)', { x: 0.6, y: ey + 0.55, w: 3.3, h: 0.35, fontSize: 11, color: C.accent3 });
    // legend & notes
    d.text(s, '凡例', { x: 9.85, y: TOP, w: 2.8, h: 0.35, fontSize: 14, bold: true, color: C.text2 });
    d.legend(s, [
      { fill: C.accent2, label: 'APIC(コントローラ)' },
      { fill: C.text2, label: 'Spine スイッチ' },
      { fill: C.accent1, label: 'Leaf スイッチ' },
      { fill: C.background1, line: C.accent3, label: 'サーバー・端末' },
      { fill: C.accent3, label: '外部ルーター' },
    ], 9.85, TOP + 0.45, { w: 2.5, rh: 0.42, fontSize: 13 });
    d.box(s, { x: 9.85, y: TOP + 2.75, w: 2.88, h: 2.2, fill: C.background2 });
    d.bullets(s, [
      'Spine と Leaf は全部つなぐ',
      '機器はすべて Leaf に接続',
      'Leaf101/102:APIC・サーバー用',
      'Leaf103/104:外部接続用(ボーダーLeaf)',
    ], { x: 10.0, y: TOP + 2.85, w: 2.65, h: 2.05, fontSize: 13, paraSpaceAfter: 6 });
  }

  s = d.content('APIC(コントローラ)とは', 'ACIの「頭脳」。設定を保存・配布し、ファブリック全体を見張る',
    'APICの中のデータベースは「シャード」という単位に分割され、各シャードが3台のAPICに複製されます。過半数のコピーが生きていれば書き込み(設定変更)ができます。');
  d.bullets(s, [
    { head: '役割', text: 'ポリシー(設定)を保存し、スイッチへ配布・監視する' },
    { head: 'クラスタ構成', text: '通常は3台で1つのクラスタを組み、データを分散・複製して冗長化' },
    { head: '接続', text: 'ファブリック用に2本(別々のLeafへ)、管理用にOOBポートとCIMCを接続' },
    { head: '通信経路には入らない', text: 'APICが全台止まってもユーザーの通信は止まらない(ただし設定変更や監視はできない)' },
  ], { x: MX, y: TOP + 0.1, w: 6.7, h: 3.85, fontSize: 15, paraSpaceAfter: 12 });
  {
    const gx = 7.65;
    d.box(s, { x: gx, y: TOP, w: 5.08, h: 3.95, fill: C.background2 });
    d.text(s, 'APICクラスタ(3台)', { x: gx + 0.2, y: TOP + 0.12, w: 4.6, h: 0.35, fontSize: 14, bold: true, color: C.text2 });
    [0, 1, 2].forEach((i) => {
      const x = gx + 0.3 + i * 1.58;
      d.node(s, 'APIC' + (i + 1), { kind: 'apic', x, y: TOP + 0.55, w: 1.3, h: 0.95, sub: 'データの\n複製を保持', subSize: 10 });
      d.line(s, x + 0.65, TOP + 1.5, gx + 1.35, TOP + 2.65, { color: C.accent3, width: 1 });
      d.line(s, x + 0.65, TOP + 1.5, gx + 3.75, TOP + 2.65, { color: C.accent3, width: 1 });
    });
    d.node(s, 'Leaf 101', { kind: 'leaf', x: gx + 0.6, y: TOP + 2.65, w: 1.5, h: 0.5 });
    d.node(s, 'Leaf 102', { kind: 'leaf', x: gx + 3.0, y: TOP + 2.65, w: 1.5, h: 0.5 });
    d.text(s, '各APICは2本のケーブルで別々のLeafに接続(片方が切れても継続)', { x: gx + 0.2, y: TOP + 3.25, w: 4.7, h: 0.6, fontSize: 12, color: C.accent3 });
  }
  d.point(s, '3台中2台(過半数)が動いていれば設定変更が可能。3台のAPICで1つのコントローラとして動きます');

  s = d.content('APICのハードウェア(6.1で使えるモデル)', '物理サーバー型と仮想マシン型があります',
    'M/Lの規模の目安はエッジポート数(サーバー等を接続するポートの数)です。クラスタ内でモデルを混在させることもできますが、性能は低い方に合わせられます。');
  d.table(s, ['モデル', 'ベース', '規模の目安(エッジポート数)', '6.1での扱い'], [
    ['APIC-M4 / L4', 'UCS C225 M6', 'M:〜1,200 / L:1,200 超', '◯ サポート'],
    ['APIC-G5', 'UCS C225 M8', '最新世代のサーバー', '◯ 6.1(4) 以降でサポート'],
    ['APIC-M3 / L3', 'UCS C220 M5', 'M:〜1,200 / L:1,200 超', '◯ サポート'],
    ['APIC-M2 / L2', 'UCS C220 M4', 'M:〜1,000 / L:1,000 超', '◯ サポート'],
    ['仮想APIC(ESXi)', 'VMware ESXi 上のVM', '小〜中規模・ラボ', '◯ サポート(6.1(1)で新PID)'],
    ['仮想APIC(Nutanix)', 'Nutanix AHV 上のVM', '小〜中規模', '◯ 6.1(4) 以降でサポート'],
    ['APIC-M1 / L1', 'UCS C220 M3', '—', { text: '✕ 非サポート(G5への移行時のみ)', options: { color: C.accent5, bold: true } }],
  ], { x: MX, y: TOP, w: CW, colW: [2.55, 2.35, 3.45, 3.783], fontSize: 14, rowH: 0.5 });
  d.point(s, 'M=Medium、L=Large。違いはCPU・メモリ・ディスクの大きさです。小〜中規模ならM、大規模(多数のポート)ならLを選びます');

  s = d.content('APICクラスタの冗長性と台数の目安', 'APICのデータは常に3台に複製されます。台数を増やすのは「規模」のためで、冗長性のためではありません',
    '出典:ACI Success Community ウェビナー(基礎から学ぶ 第5回・ステップアップ編 第1回)。台数と規模の正確な上限は、バージョンごとの「Verified Scalability Guide」で確認してください。');
  d.bullets(s, [
    { head: 'シャードと複製', text: 'データベースはシャードに分割され、クラスタの台数に関係なく各シャードが3台に複製される' },
    { head: '2台故障すると', text: '3台構成で2台が同時に故障すると Read-only(設定変更不可)。残った1台から復旧できる' },
    { head: '台数を増やす目的', text: '扱える Leaf・ポートの数(スケール)を増やすため。冗長性は3台と変わらない' },
    { head: 'Standby APIC', text: 'Cold Standby:故障時に手動で置き換え / Warm Standby(6.1(2)〜):データを常に同期し、クラスタの再構築にも使える' },
  ], { x: MX, y: TOP + 0.05, w: 6.55, h: 3.9, fontSize: 14, paraSpaceAfter: 10 });
  d.text(s, '台数の目安(ウェビナー資料の例)', { x: 7.45, y: TOP, w: 5.28, h: 0.36, fontSize: 14, bold: true, color: C.text2 });
  d.table(s, ['クラスタ構成', '規模の目安'], [
    ['APIC-M4 × 3台', 'エッジポート 1,200 未満・Leaf 85 台程度まで'],
    ['APIC-L4 × 4台', 'エッジポート 1,200 以上・Leaf 200 台程度まで'],
    ['APIC-L4 × 5台', 'Leaf 300 台程度まで'],
  ], { x: 7.45, y: TOP + 0.42, w: 5.28, colW: [1.9, 3.38], fontSize: 13, rowH: 0.56 });
  d.box(s, { x: 7.45, y: TOP + 2.8, w: 5.28, h: 1.15, fill: C.background2 });
  d.iconCircle(s, 'FaLightbulb', 7.6, TOP + 2.98, 0.5, C.accent2, 'n');
  d.text(s, '学習・検証なら仮想APICや 1 台構成も使えますが、本番は 3 台以上が基本です', { x: 8.25, y: TOP + 2.8, w: 4.35, h: 1.15, fontSize: 13, valign: 'middle' });
  d.point(s, '同時に2台壊れると設定変更ができなくなります。予備機(Standby APIC)を用意しておくと復旧が早くなります');

  s = d.content('Spineスイッチとは', 'Leaf同士をつなぐ「中継役」。ファブリックの背骨です',
    'COOPはSpineが持つエンドポイントのデータベース(およびそれを同期するプロトコル)です。Leafは学習した端末情報をSpineに報告します。');
  {
    d.box(s, { x: MX, y: TOP, w: 4.6, h: 2.45, fill: C.background2 });
    d.node(s, 'Spine', { kind: 'spine', x: MX + 1.0, y: TOP + 0.25, w: 2.6, h: 0.7, fontSize: 16, sub: 'COOP DB:全端末の居場所' });
    [0, 1, 2, 3].forEach((i) => {
      const x = MX + 0.2 + i * 1.08;
      d.line(s, MX + 2.3, TOP + 0.95, x + 0.48, TOP + 1.75, { color: C.accent1, width: 1.75 });
      d.node(s, 'Leaf', { kind: 'leaf', x, y: TOP + 1.75, w: 0.96, h: 0.5, fontSize: 12 });
    });
    d.box(s, { x: MX, y: TOP + 2.6, w: 4.6, h: 1.35, fill: C.background1, line: C.accent4 });
    d.text(s, [
      { text: '代表的な Spine 機種(例)', options: { bold: true, color: C.text2, fontSize: 13, breakLine: true } },
      { text: '固定型:N9K-C9332D-GX2B(400G×32)、N9K-C9364D-GX2A(400G×64)、N9K-C9316D-GX(400G×16)', options: { fontSize: 11, breakLine: true } },
      { text: 'モジュール型:N9K-C9508、N9K-C9408 など ※対応は 16.1(x) リリースノートで確認', options: { fontSize: 11 } },
    ], { x: MX + 0.15, y: TOP + 2.65, w: 4.3, h: 1.25, valign: 'middle' });
  }
  d.bullets(s, [
    { head: 'Leaf同士をつなぐ中継役', text: 'すべてのLeafが、すべてのSpineに接続する' },
    { head: '端末は接続しない', text: 'サーバーや外部ルーターはSpineではなくLeafにつなぐ' },
    { head: 'エンドポイントの住所録', text: '全端末(MAC/IP)の居場所を管理し、宛先が分からないときの問い合わせに答える(スパインプロキシ)' },
    { head: '経路の配布役', text: '外部から学んだ経路をファブリック内に配る BGPルートリフレクタ になる' },
    { head: '拠点間の接続', text: 'Multi-Pod / Multi-Site では Pod 間ネットワーク(IPN/ISN)にも接続' },
  ], { x: 5.55, y: TOP + 0.05, w: 7.18, h: 3.9, fontSize: 15, paraSpaceAfter: 8 });
  d.point(s, 'Spineは最低2台(冗長化)。台数を増やすと、ファブリック全体の帯域が増えます');

  s = d.content('Leafスイッチとは', 'サーバー・APIC・外部機器など「すべての機器の接続口」',
    'ACIのLeafはデフォルトゲートウェイを分散して持ちます。同じBDのゲートウェイIPが全Leafに設定されるため、サーバーがどのLeafにいても最寄りのLeafでルーティングされます。');
  {
    d.box(s, { x: MX, y: TOP, w: 4.6, h: 2.45, fill: C.background2 });
    d.node(s, 'Spine', { kind: 'spine', x: MX + 0.5, y: TOP + 0.2, w: 1.5, h: 0.45, fontSize: 12 });
    d.node(s, 'Spine', { kind: 'spine', x: MX + 2.6, y: TOP + 0.2, w: 1.5, h: 0.45, fontSize: 12 });
    d.line(s, MX + 1.25, TOP + 0.65, MX + 2.3, TOP + 1.0, { color: C.accent1, width: 1.75 });
    d.line(s, MX + 3.35, TOP + 0.65, MX + 2.3, TOP + 1.0, { color: C.accent1, width: 1.75 });
    d.node(s, 'Leaf', { kind: 'leaf', x: MX + 1.3, y: TOP + 1.0, w: 2.0, h: 0.55, fontSize: 15 });
    const eps = [['サーバー', 'server'], ['APIC', 'apic'], ['FW/LB', 'server'], ['外部RT', 'router']];
    eps.forEach(([n, k], i) => {
      const x = MX + 0.15 + i * 1.1;
      d.line(s, MX + 2.3, TOP + 1.55, x + 0.5, TOP + 1.9, { color: C.accent3, width: 1 });
      d.node(s, n, { kind: k, x, y: TOP + 1.9, w: 1.0, h: 0.42, fontSize: 11 });
    });
    d.box(s, { x: MX, y: TOP + 2.6, w: 4.6, h: 1.35, fill: C.background1, line: C.accent4 });
    d.text(s, [
      { text: '代表的な Leaf 機種(例)', options: { bold: true, color: C.text2, fontSize: 13, breakLine: true } },
      { text: 'N9K-C93180YC-FX3(25G×48 + 100G×6)', options: { fontSize: 11, breakLine: true } },
      { text: 'N9K-C93108TC-FX3P(10GBASE-T×48 + 100G×6)', options: { fontSize: 11, breakLine: true } },
      { text: 'N9K-C93600CD-GX(100G×28 + 400G×8)', options: { fontSize: 11 } },
    ], { x: MX + 0.15, y: TOP + 2.65, w: 4.3, h: 1.25, valign: 'middle' });
  }
  d.bullets(s, [
    { head: 'すべての機器の接続口', text: 'サーバー、APIC、FW/LB、外部ルーターなどはすべてLeafに接続' },
    { head: '全Spineに接続', text: 'Leaf同士は直接つながない(vPCのピアリンクも不要)' },
    { head: '端末を学習', text: '接続された端末のMAC/IPを学習し、Spineに報告する' },
    { head: 'ゲートウェイを分散', text: '全Leafが同じデフォルトゲートウェイを持つ(エニーキャストゲートウェイ)' },
    { head: 'vPCで冗長化', text: '2台のLeafでvPCペアを組み、サーバーを2本のケーブルで冗長接続' },
  ], { x: 5.55, y: TOP + 0.05, w: 7.18, h: 3.9, fontSize: 15, paraSpaceAfter: 8 });
  d.point(s, 'Leafは2台1組(vPCペア)で導入するのが基本。サーバーを2台のLeafにまたがって接続し、片方の故障に備えます');

  s = d.content('Leafの役割による呼び分け', '同じLeafでも「何をつなぐか」で呼び方が変わります',
    '小規模な環境では、ボーダーLeafとコンピュートLeafを兼用することもよくあります。役割は機種ではなく使い方で決まります。');
  d.cards(s, [
    { icon: 'FaServer', head: 'コンピュートLeaf', body: ['サーバーや仮想化ホストを接続', '最も台数が多いLeaf', '例:ESXiホスト、物理サーバー'] },
    { icon: 'FaDoorOpen', head: 'ボーダーLeaf', body: ['外部ルーター・WANと接続', 'L3Out(外部との経路交換)を動かす', '例:コアルーター、FWの外側'] },
    { icon: 'FaShieldAlt', head: 'サービスLeaf', body: ['L4-L7機器を接続', 'サービスグラフ・PBRで利用', '例:ファイアウォール、ロードバランサー'] },
    { icon: 'FaGlobe', head: 'リモートLeaf', body: ['離れた拠点に置くLeaf', 'IPネットワーク経由でファブリックに参加', '例:小規模な支社・DR拠点'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 4, layout: 'stack', iconSize: 0.8, headSize: 17, bodySize: 14.5 });
  d.point(s, '役割は「使い方」による呼び名です。同じ機種でも兼用できます(大規模構成では多段構成の Tier-2 Leaf もあります)');

  s = d.content('配線ルール(必ず守る5か条)', 'Spine-Leaf構成のルールを守らないと、スイッチが正しく検出されません',
    'ACIのLeafには、Spineと接続するための「ファブリックポート」が機種ごとに決まっています(例:93180YC-FX3 なら上位の100Gポート)。');
  {
    d.box(s, { x: MX, y: TOP, w: 4.5, h: 3.95, fill: C.background2 });
    d.node(s, 'Spine', { kind: 'spine', x: MX + 0.35, y: TOP + 0.3, w: 1.5, h: 0.5 });
    d.node(s, 'Spine', { kind: 'spine', x: MX + 2.65, y: TOP + 0.3, w: 1.5, h: 0.5 });
    [[MX + 0.35], [MX + 2.65]].forEach(([lx]) => {
      d.line(s, MX + 1.1, TOP + 0.8, lx + 0.75, TOP + 1.9, { color: C.accent1, width: 1.75 });
      d.line(s, MX + 3.4, TOP + 0.8, lx + 0.75, TOP + 1.9, { color: C.accent1, width: 1.75 });
    });
    d.node(s, 'Leaf', { kind: 'leaf', x: MX + 0.35, y: TOP + 1.9, w: 1.5, h: 0.5 });
    d.node(s, 'Leaf', { kind: 'leaf', x: MX + 2.65, y: TOP + 1.9, w: 1.5, h: 0.5 });
    d.line(s, MX + 1.85, TOP + 2.15, MX + 2.65, TOP + 2.15, { color: C.accent5, width: 2, dash: 'dash' });
    d.text(s, '✕', { x: MX + 2.05, y: TOP + 1.75, w: 0.4, h: 0.35, fontSize: 16, bold: true, color: C.accent5, align: 'center' });
    d.node(s, 'サーバー', { kind: 'server', x: MX + 1.45, y: TOP + 2.85, w: 1.6, h: 0.5, fontSize: 12 });
    d.line(s, MX + 2.0, TOP + 2.85, MX + 1.1, TOP + 2.4, { color: C.accent3, width: 1.25 });
    d.line(s, MX + 2.5, TOP + 2.85, MX + 3.4, TOP + 2.4, { color: C.accent3, width: 1.25 });
    d.text(s, '✓ 端末はLeafへ   ✕ Leaf同士は直結しない', { x: MX + 0.15, y: TOP + 3.45, w: 4.2, h: 0.4, fontSize: 12, color: C.text2, bold: true, align: 'center' });
  }
  d.stepsV(s, [
    { head: 'Leaf ⇔ 全Spine', body: 'すべてのLeafを、すべてのSpineに接続する(フルメッシュ)' },
    { head: 'Leaf同士・Spine同士', body: '直接つながない(vPCのピアリンクも不要)' },
    { head: '端末はLeafへ', body: 'サーバー・FW・外部ルーターはLeafに接続(Spineには接続しない)' },
    { head: 'APICは2本', body: '別々のLeafに1本ずつ接続して冗長化する' },
    { head: '管理網は別に用意', body: '全機器の管理ポート(mgmt0)とAPICのCIMCを、OOB管理スイッチへ' },
  ], { x: 5.35, y: TOP, w: 7.38, h: 3.95, headW: 2.25, bodySize: 14 });
  d.point(s, 'Spine-Leaf間は機種ごとに決まった「ファブリックポート」を使います。ポート番号はデータシートで確認しましょう');

  s = d.content('型番の読み方(Nexus 9000)', '型番を見れば、ポート速度や世代がおおよそ分かります',
    '型番のルールには例外もあります(例:9332D-GX2B の末尾の B など)。正確な仕様は必ずデータシートで確認してください。');
  {
    const parts = [['N9K-C', 'Nexus 9000\n本体'], ['93180', '9300シリーズ\n(固定型)の機種番号'], ['YC', 'ポート速度\nY=25G / C=100G'], ['-FX3', '世代\n(搭載ASIC)']];
    let x = 1.4;
    const ws = [2.0, 2.4, 2.0, 2.0];
    parts.forEach(([p, e], i) => {
      const fill = [C.text2, C.accent1, C.accent2, C.accent3][i];
      const color = i === 2 ? C.text1 : C.background1;
      d.tbox(s, p, { x, y: TOP + 0.05, w: ws[i], h: 0.75, fill, color, fontSize: 26, bold: true });
      d.text(s, e, { x, y: TOP + 0.9, w: ws[i], h: 0.75, fontSize: 13, align: 'center', color: C.text1 });
      x += ws[i] + 0.15;
    });
    d.text(s, '例:', { x: MX, y: TOP + 0.15, w: 0.8, h: 0.55, fontSize: 18, bold: true, color: C.accent3 });
    d.table(s, ['記号', '意味(ポート速度)'], [['T', '10GBASE-T(銅線)'], ['Y', '25G(光/DAC)'], ['C', '100G'], ['D', '400G'], ['G', '1GBASE-T(銅線)']],
      { x: MX, y: TOP + 1.8, w: 5.6, colW: [1.2, 4.4], fontSize: 13, rowH: 0.36 });
    d.table(s, ['世代(末尾)', '特徴'], [['-EX', 'ACI向け第2世代。ここから多くの機能に対応'], ['-FX / -FX2 / -FX3', '10G〜100G中心。アクセス(Leaf)向けが多い'], ['-GX / -GX2', '100G〜400G中心。高速Leaf・Spine向け'], ['サフィックスなし', '第1世代。ACIでは機能制限あり']],
      { x: 6.6, y: TOP + 1.8, w: 6.13, colW: [2.1, 4.03], fontSize: 13, rowH: 0.36 });
  }
  d.point(s, '9300=固定型(1〜2U)、9500/9400=モジュール型(ラインカードを挿す)。ACIでは -EX 以降の機種を選ぶのが基本です');

  s = d.content('Nexus 9000 を「ACI モード」で使う', '同じ Nexus 9000 でも、単体で使う NX-OS モードと、APIC に管理される ACI モードがあります',
    '変換は再起動を伴い、スイッチ上の設定は使われなくなります。コマンドの順番は「no boot nxos → copy running-config startup-config → boot aci → reload」です(出典:Cisco Community ACI How To「NX-OSモードからACIモードへの変換方法」)。対応機種・対応バージョンは「Cisco ACI-Mode Switches Hardware Support Matrix」と各リリースノートで確認します。');
  d.compare(s,
    { head: 'NX-OS モード', icon: 'FaTerminal', items: [
      'NX-OS イメージで起動',
      '1台ずつ CLI で設定',
    ] },
    { head: 'ACI モード', color: C.accent1, icon: 'FaSitemap', items: [
      'ACI イメージで起動',
      '設定は APIC から配布',
    ] },
    { x: MX, y: TOP, w: 7.0, h: 1.95, fontSize: 15, psa: 6, gap: 0.3, vs: false });
  d.codeBox(s, [
    'switch# copy <転送元> bootflash:aci-n9000-dk9.16.1.x.bin',
    'switch# configure terminal',
    'switch(config)# no boot nxos',
    'switch(config)# copy running-config startup-config',
    'switch(config)# boot aci bootflash:aci-n9000-dk9.16.1.x.bin',
    'switch(config)# reload',
  ].join('\n'), { x: MX, y: TOP + 2.1, w: 7.0, h: 1.85, label: '手動で NX-OS → ACI モードへ変換する例', fontSize: 11 });
  d.cards(s, [
    { icon: 'FaSyncAlt', head: 'POAP 自動変換', body: '既に ACI に参加している Leaf に接続すれば、APIC から NX-OS → ACI へ自動変換できる(-EX 以降の機種)' },
    { icon: 'FaExchangeAlt', head: '役割の変更(6.1(2)〜)', body: 'Leaf/Spine 兼用機種は、検出前に acidiag setrole leaf|spine で役割を変えられる' },
    { icon: 'FaLightbulb', head: '変換のコツ', body: '目的より少し古い ACI 版で変換し、APIC から目的の版へ上げると BIOS・EPLD も自動で更新される' },
  ], { x: 7.9, y: TOP, w: 4.83, h: 3.95, cols: 1, gap: 0.15, bodySize: 12.5, headSize: 14, iconSize: 0.4, pad: 0.14 });
  d.point(s, 'ACI モードのスイッチは「APIC の部品」。設定変更はスイッチではなく APIC で行う、と覚えておきましょう');

  s = d.content('構成例:最小ラボ構成と本番構成', 'まずは最小構成で全体像をつかみ、本番では役割ごとにLeafを分けます',
    '仮想APICを使えば、APIC用の物理サーバーなしでも検証環境を作れます(対応ハイパーバイザはリリースノートで確認)。');
  d.compare(s,
    { head: '最小構成(ラボ・検証)', icon: 'FaFlag', items: [
      'APIC × 3(または仮想APIC)',
      'Spine × 2',
      'Leaf × 2(vPCペア。APIC・サーバー・外部接続を兼用)',
      'OOB管理用スイッチ × 1',
      { head: 'ポイント:', text: '冗長化・vPC・L3Out まで一通り試せる最小単位' },
    ] },
    { head: '本番構成の一例', color: C.accent1, icon: 'FaBuilding', items: [
      'APIC × 3',
      'Spine × 2〜4(帯域に応じて)',
      'コンピュートLeaf × 2台1組を必要な数',
      'ボーダーLeaf × 2、サービスLeaf × 2',
      'OOB管理用スイッチ(冗長化)',
    ] },
    { x: MX, y: TOP, w: CW, h: 3.95, fontSize: 17, psa: 12 });
  d.point(s, 'Leafは2台1組(vPCペア)で増やすのが基本。役割を分けると、障害時の影響範囲や変更作業の範囲を絞れます');

  s = d.content('管理用ネットワーク(OOB と In-Band)', '機器を管理するための通信経路は2種類あります',
    'OOB管理アドレスは、初期構築後に mgmt テナントで各スイッチに設定します。APIC自身のOOBアドレスは初期セットアップで設定します。');
  d.compare(s,
    { head: 'OOB(アウトオブバンド)', color: C.accent1, items: [
      '各機器の管理ポート(mgmt0)と、別の管理用スイッチを使う',
      'ファブリックに障害があっても管理できる',
      'シンプルで分かりやすい。まずはこちらが基本',
    ] },
    { head: 'In-Band(インバンド)', items: [
      'ファブリック内部の通信路を使って管理する',
      '管理用の追加配線が不要',
      'mgmt テナントで BD/EPG などの設定が必要でやや複雑',
    ] },
    { x: MX, y: TOP, w: CW, h: 3.0, fontSize: 16, psa: 10, vs: false });
  d.box(s, { x: MX, y: TOP + 3.15, w: CW, h: 0.8, fill: C.accent2, transparency: 88 });
  d.iconCircle(s, 'FaPowerOff', MX + 0.15, TOP + 3.27, 0.56, C.accent2, 'n');
  d.text(s, [{ text: 'CIMC:', options: { bold: true, color: C.text2 } }, { text: 'APICサーバー本体の管理ポート。電源操作やリモートコンソール(KVM)に使い、初期構築ではCIMC経由でAPICを操作します' }], { x: MX + 0.9, y: TOP + 3.15, w: CW - 1.1, h: 0.8, fontSize: 14, valign: 'middle' });
  d.point(s, 'APICの初期構築では CIMC と OOB が必須。APIC1 の OOB から他の APIC の CIMC へ通信できるように設計します');

  // ---------------- 04 出来ること ----------------
  d.section('04', 'ACIで出来ること', 'ACIでどんなネットワークが作れるのか、代表的な機能を見ていきます');

  s = d.content('ACIで出来ることマップ', 'ネットワークの作成から、セキュリティ・外部接続・自動化・運用まで',
    'この章では8つの機能を順番に紹介します。最初は「こんなことができる」というイメージを持てれば十分です。');
  d.cards(s, [
    { icon: 'FaProjectDiagram', head: '① 論理NWの作成', body: 'VRF・BD・EPGでL2/L3ネットワークを組み立てる' },
    { icon: 'FaLock', head: '② 細かい通信制御', body: 'マイクロセグメンテーションでサーバー単位まで制御' },
    { icon: 'FaDoorOpen', head: '③ 外部接続', body: 'L3Out / L2接続で外部ネットワークとつなぐ' },
    { icon: 'FaCloud', head: '④ 仮想化との連携', body: 'vCenter等と連携しポートグループを自動作成' },
    { icon: 'FaShieldAlt', head: '⑤ L4-L7サービス', body: 'FW・LBを通信経路に論理的に組み込む' },
    { icon: 'FaGlobe', head: '⑥ 複数拠点・大規模', body: 'Multi-Pod / Multi-Site / Remote Leaf' },
    { icon: 'FaCode', head: '⑦ 自動化・API', body: 'REST API・Ansible・Terraformで自動化' },
    { icon: 'FaHeartbeat', head: '⑧ 運用・監視', body: 'ヘルススコア・Fault・ログ・トラブル調査' },
  ], { x: MX, y: TOP, w: CW, h: 4.95, cols: 4, layout: 'stack', bodySize: 15, headSize: 16, iconSize: 0.6 });

  s = d.content('① ネットワークを「論理的に」作る', 'VRF ⊃ BD ⊃ EPG という論理部品で、物理配置に縛られないネットワークを組み立てます',
    'BDは「L2のセグメント+ゲートウェイ」、EPGは「同じポリシーを適用するサーバーのグループ」です。1つのBDに複数のEPGを置くこともできます。');
  {
    d.box(s, { x: MX, y: TOP, w: 6.4, h: 3.95, fill: C.accent3, transparency: 85 });
    d.text(s, 'VRF:VRF_Prod(ルーティングの単位)', { x: MX + 0.2, y: TOP + 0.1, w: 6.0, h: 0.4, fontSize: 14, bold: true, color: C.text2 });
    const bds = [[MX + 0.2, 'BD_Web', 'GW 10.1.1.254/24', [['EPG_Web', 'VLAN 101 で接続']]], [MX + 3.3, 'BD_App', 'GW 10.1.2.254/24', [['EPG_App', 'VLAN 102 で接続'], ['EPG_Batch', 'VLAN 104 で接続']]]];
    bds.forEach(([x, n, gw, epgs]) => {
      d.box(s, { x, y: TOP + 0.6, w: 2.9, h: 3.15, fill: C.accent1, transparency: 80 });
      d.text(s, [{ text: 'BD:' + n, options: { bold: true, color: C.text2, breakLine: true } }, { text: gw, options: { fontSize: 12, color: C.text2 } }], { x: x + 0.15, y: TOP + 0.68, w: 2.6, h: 0.65, fontSize: 14 });
      epgs.forEach(([e, v], j) => d.node(s, e, { kind: 'epg', x: x + 0.2, y: TOP + 1.5 + j * 1.05, w: 2.5, h: 0.85, sub: v, fontSize: 14 }));
    });
  }
  d.bullets(s, [
    { head: '論理部品で組み立てる', text: 'VRF(ルーティング)→ BD(L2セグメント+GW)→ EPG(グループ)の入れ子' },
    { head: '場所を問わない', text: '同じBD・EPGを全Leafに広げられる。どのLeafに挿しても同じセグメント' },
    { head: 'VLANは入口の目印', text: 'ポートで受けたVLANでEPGを判別。ファブリック内部はVXLANで運ぶ' },
    { head: '1つのBDに複数EPG', text: '同じサブネットでもEPGを分ければ通信を制御できる' },
  ], { x: 7.3, y: TOP + 0.05, w: 5.43, h: 3.9, fontSize: 15, paraSpaceAfter: 10 });
  d.point(s, '詳しくは資料②で解説します。まずは「VRF ⊃ BD ⊃ EPG」という入れ子の関係をイメージしておきましょう');

  s = d.content('② マイクロセグメンテーション', 'EPGよりさらに細かく、サーバー単位で通信を制御できます',
    'uSeg EPG は「属性でEPGを振り分ける」、ESG は「BDの枠を越えてセキュリティグループを作る」機能です。ESG は 5.0 以降で使え、6.1 でも機能強化が続いています。');
  d.cards(s, [
    { icon: 'FaTags', head: 'uSeg EPG(マイクロEPG)', body: ['VM名・IP・MACなどの「属性」で端末を分類', '分類した端末に別のポリシーを適用', '例:VM名に「test」を含むVMだけ隔離'] },
    { icon: 'FaUserShield', head: 'EPG内分離', body: ['Intra EPG Isolation', '同じEPG内の端末同士の通信も禁止', '例:バックアップ用セグメントでサーバー同士の通信を禁止'] },
    { icon: 'FaVectorSquare', head: 'ESG(Endpoint Security Group)', body: ['VRF内で自由にセキュリティグループを定義', 'EPG・サブネット・タグなどのセレクターで端末を選ぶ', '6.1(4)でL3Outの通信の分類にも対応'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, layout: 'stack', iconSize: 0.7, headSize: 16, bodySize: 14 });
  d.point(s, 'まずは通常の EPG + Contract で設計し、より細かい制御が必要になったら uSeg EPG や ESG を検討します');

  s = d.content('③ 外部ネットワークとの接続', 'L3Out(ルーティング)と L2接続(VLAN)で、ACIの外とつなぎます',
    'L3Outで接続した外部ネットワークは External EPG として表され、内部のEPGとの通信はContractで許可します。');
  {
    d.box(s, { x: MX, y: TOP, w: 3.4, h: 3.95, fill: C.accent4, transparency: 82 });
    d.text(s, 'ACIファブリック', { x: MX + 0.15, y: TOP + 0.1, w: 3.0, h: 0.35, fontSize: 13, bold: true, color: C.accent1 });
    d.node(s, 'ボーダーLeaf', { kind: 'leaf', x: MX + 0.35, y: TOP + 0.75, w: 2.7, h: 0.65, sub: 'Leaf 103 / 104' });
    d.node(s, 'Leaf 101', { kind: 'leaf', x: MX + 0.35, y: TOP + 2.75, w: 2.7, h: 0.65, sub: 'サーバー用' });
    d.node(s, '外部ルーター', { kind: 'router', x: 4.7, y: TOP + 0.75, w: 2.0, h: 0.65, sub: 'OSPF / BGP' });
    d.arrow(s, MX + 3.05, TOP + 1.07, 4.68, TOP + 1.07, { color: C.accent6, width: 2.5, begin: 'triangle' });
    d.text(s, 'L3Out', { x: MX + 3.1, y: TOP + 0.62, w: 1.0, h: 0.35, fontSize: 13, bold: true, color: C.accent6, align: 'center' });
    d.icon(s, 'FaCloud', 'm', 4.75, TOP + 0.05, 0.5);
    d.text(s, 'WAN / インターネット', { x: 5.3, y: TOP + 0.1, w: 1.7, h: 0.4, fontSize: 11, color: C.accent3, valign: 'middle' });
    d.node(s, '既存L2スイッチ', { kind: 'server', x: 4.7, y: TOP + 2.75, w: 2.0, h: 0.65, sub: '旧環境' });
    d.line(s, MX + 3.05, TOP + 3.07, 4.68, TOP + 3.07, { color: C.accent3, width: 2.25 });
    d.text(s, 'L2接続', { x: MX + 3.05, y: TOP + 2.62, w: 1.05, h: 0.35, fontSize: 12, bold: true, color: C.accent3, align: 'center' });
  }
  d.bullets(s, [
    { head: 'L3Out', text: '外部ルーターとルーティングで接続(OSPF・BGP・EIGRP・スタティック)' },
    { head: 'External EPG', text: '外部ネットワークも「EPG」として扱い、Contractで通信を制御' },
    { head: 'L2接続(EPG延伸 / L2Out)', text: '既存のL2ネットワークとVLANでつなぐ。旧環境からの移行で活躍' },
    { head: '経路の広報', text: 'ACI内のサブネットを外部へ広報し、外部の経路をファブリック内へ配布' },
  ], { x: 7.2, y: TOP + 0.05, w: 5.53, h: 3.9, fontSize: 15, paraSpaceAfter: 10 });
  d.point(s, '外部ルーターをつなぐLeafを「ボーダーLeaf」と呼びます。L3Outの詳細は資料②・③で解説します');

  s = d.content('④ 仮想化基盤との連携(VMM統合)', 'APICとvCenterが連携し、EPGを作るだけでポートグループが自動作成されます',
    'VMMはVirtual Machine Managerの略です。対応製品とバージョンは「ACI Virtualization Compatibility Matrix」で確認します。vSphere 8.0 では vCenter プラグインと AVE は非対応です。');
  {
    d.node(s, 'APIC', { kind: 'apic', x: MX + 0.2, y: TOP + 0.15, w: 2.0, h: 0.65, fontSize: 15 });
    d.node(s, 'vCenter', { kind: 'router', x: 4.35, y: TOP + 0.15, w: 2.1, h: 0.65, fontSize: 15 });
    d.arrow(s, MX + 2.22, TOP + 0.47, 4.33, TOP + 0.47, { color: C.accent1, width: 2.25, begin: 'triangle' });
    d.text(s, 'API連携', { x: MX + 2.3, y: TOP + 0.05, w: 1.4, h: 0.35, fontSize: 12, bold: true, color: C.accent1, align: 'center' });
    d.node(s, 'Leaf 101', { kind: 'leaf', x: MX + 0.2, y: TOP + 2.0, w: 2.0, h: 0.6 });
    d.box(s, { x: 3.35, y: TOP + 1.35, w: 3.3, h: 2.6, fill: C.background1, line: C.accent3 });
    d.text(s, 'ESXi ホスト(ACIが作ったVDS)', { x: 3.5, y: TOP + 1.42, w: 3.1, h: 0.35, fontSize: 12, bold: true, color: C.text2 });
    d.tbox(s, 'TN_Sample|AP_WebShop|EPG_Web', { x: 3.5, y: TOP + 1.85, w: 3.0, h: 0.42, fill: C.accent1, transparency: 80, color: C.text2, fontSize: 11, bold: true });
    d.tbox(s, 'TN_Sample|AP_WebShop|EPG_App', { x: 3.5, y: TOP + 2.35, w: 3.0, h: 0.42, fill: C.accent1, transparency: 80, color: C.text2, fontSize: 11, bold: true });
    ['VM1', 'VM2', 'VM3'].forEach((v, i) => d.node(s, v, { kind: 'server', x: 3.55 + i * 1.0, y: TOP + 3.05, w: 0.85, h: 0.6, fontSize: 12 }));
    d.arrow(s, 5.4, TOP + 0.82, 5.4, TOP + 1.33, { color: C.accent3, width: 1.75 });
    d.text(s, 'ポートグループを自動作成', { x: 3.3, y: TOP + 0.88, w: 2.0, h: 0.4, fontSize: 11, color: C.accent3, align: 'right', valign: 'middle' });
    d.line(s, MX + 2.2, TOP + 2.3, 3.35, TOP + 2.3, { color: C.accent3, width: 2 });
  }
  d.bullets(s, [
    { head: '自動連携', text: 'APICがvCenterに接続し、ACI用の分散スイッチ(VDS)を作成' },
    { head: 'EPG = ポートグループ', text: 'EPGをVMMドメインに紐づけると、VDSにポートグループが自動で作られる' },
    { head: 'VLANも自動', text: 'VLANプール(Dynamic)から自動で割り当て' },
    { head: 'VMの可視化', text: 'どのVMがどのホスト・Leafにいるかを APIC から確認' },
    { head: '主な対応製品', text: 'VMware vCenter(vSphere 6.5〜8.0)、Microsoft SCVMM、Nutanix など' },
  ], { x: 7.2, y: TOP + 0.05, w: 5.53, h: 3.9, fontSize: 14.5, paraSpaceAfter: 7 });
  d.point(s, 'サーバー担当はVMをポートグループにつなぐだけ。VLANの払い出しなど、ネットワーク側の作業が大幅に減ります');

  s = d.content('⑤ L4-L7サービス挿入(サービスグラフ / PBR)', 'FW・ロードバランサーを、配線を変えずに通信経路へ組み込めます',
    'PBRはPolicy Based Redirectの略です。サービスグラフにはFW・LBの設定まで自動で行う方式もありますが、現在はACI側でリダイレクトだけを行う構成(Unmanaged / PBR)がよく使われます。');
  {
    d.box(s, { x: MX, y: TOP, w: 6.4, h: 0.55, fill: C.accent5, transparency: 85 });
    d.text(s, 'Contract(+ サービスグラフ)', { x: MX, y: TOP, w: 6.4, h: 0.55, fontSize: 14, bold: true, color: C.accent5, align: 'center', valign: 'middle' });
    d.node(s, 'EPG_Client', { kind: 'epg', x: MX + 0.1, y: TOP + 1.0, w: 1.75, h: 0.8, sub: '利用者側' });
    d.node(s, 'FW', { kind: 'router', x: MX + 2.45, y: TOP + 1.0, w: 1.5, h: 0.8, sub: 'サービス機器', fontSize: 15 });
    d.node(s, 'EPG_Web', { kind: 'epg', x: MX + 4.55, y: TOP + 1.0, w: 1.75, h: 0.8, sub: 'Webサーバー' });
    d.arrow(s, MX + 1.87, TOP + 1.4, MX + 2.43, TOP + 1.4, { color: C.accent5, width: 2.25 });
    d.arrow(s, MX + 3.97, TOP + 1.4, MX + 4.53, TOP + 1.4, { color: C.accent5, width: 2.25 });
    d.box(s, { x: MX, y: TOP + 2.2, w: 6.4, h: 1.75, fill: C.background2 });
    d.text(s, [{ text: '例:', options: { bold: true, color: C.text2 } }, { text: 'インターネットからWebへの通信だけFWを経由させる。物理配線はそのままで、ACIの設定(PBR)で通信の経路を曲げる。' }], { x: MX + 0.25, y: TOP + 2.3, w: 5.9, h: 1.55, fontSize: 14, valign: 'middle' });
  }
  d.bullets(s, [
    { head: 'サービスグラフ', text: 'FW・LBなどのL4-L7機器を、通信経路に「論理的に」挿入する仕組み' },
    { head: 'PBR', text: '特定の通信だけをFW/LBへリダイレクト。物理配線の変更は不要' },
    { head: 'Contractに紐づけ', text: '「この通信はFWを通す」をContractの設定として定義する' },
    { head: '冗長化にも対応', text: 'FWのActive/Standbyや、複数台への負荷分散も可能' },
  ], { x: 7.3, y: TOP + 0.05, w: 5.43, h: 3.9, fontSize: 15, paraSpaceAfter: 10 });
  d.point(s, '初心者のうちは「FW/LBもACIの設定で通信経路に組み込める」と知っておけば十分です');

  s = d.content('⑥ 複数拠点・大規模構成', '1つのファブリックを広げる方法と、複数のファブリックをつなぐ方法があります',
    'Multi-Podは「1つのACI(1つのAPICクラスタ)を複数の場所に広げる」、Multi-Siteは「独立した複数のACIをまとめて管理する」構成です。');
  d.cards(s, [
    { icon: 'FaSitemap', head: 'Multi-Pod', body: '1つのAPICクラスタで複数のPod(ファブリックの塊)を管理。Pod間はIPN(IPネットワーク)で接続。同一データセンター内や近距離拠点向け' },
    { icon: 'FaGlobe', head: 'Multi-Site', body: '独立した複数のACIファブリックを Nexus Dashboard(Orchestrator)で統合管理。障害の影響を拠点内に閉じ込められる' },
    { icon: 'FaMapSigns', head: 'Remote Leaf', body: '小規模拠点にLeafだけを置き、WAN経由でメインのファブリックに参加させる。APICやSpineは不要' },
    { icon: 'FaExchangeAlt', head: 'ACI Border Gateway(6.1〜)', body: 'ACIと他の VXLAN EVPN ファブリック(NX-OS等)の間で VRF・BD を延伸。異なるファブリック間をシームレスにつなぐ' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 2, gap: 0.3, bodySize: 14 });
  d.point(s, 'まずは1つのファブリック(Single Pod)をしっかり理解することが大切。拡張構成はその応用です');

  s = d.content('⑦ 自動化・プログラマビリティ', 'ACIのすべての設定と情報は REST API で操作できます',
    'API Inspector は GUI 右上の設定メニュー(歯車アイコン付近)から開けます。GUIで操作すると、対応するAPIのURLとJSONが表示されます。');
  {
    const tools = ['Python', 'Ansible', 'Terraform', 'curl / Postman'];
    tools.forEach((t, i) => d.chip(s, t, { x: MX + i * 1.55, y: TOP + 0.05, w: 1.45, h: 0.45, fill: C.accent3, color: C.background1, fontSize: 12 }));
    d.arrow(s, MX + 3.05, TOP + 0.55, MX + 3.05, TOP + 0.95, { color: C.accent3, width: 2 });
    d.tbox(s, 'REST API(JSON / XML・HTTPS)', { x: MX + 0.6, y: TOP + 0.98, w: 4.9, h: 0.55, fill: C.accent1, color: C.background1, bold: true, fontSize: 15 });
    d.arrow(s, MX + 3.05, TOP + 1.55, MX + 3.05, TOP + 1.9, { color: C.accent3, width: 2 });
    d.node(s, 'APIC', { kind: 'apic', x: MX + 2.05, y: TOP + 1.92, w: 2.0, h: 0.5, fontSize: 15 });
    d.codeBox(s, 'POST https://<APIC>/api/mo/uni.json\n{"fvTenant": {"attributes": {"name": "TN_Sample"}}}', { x: MX, y: TOP + 2.6, w: 6.1, h: 1.35, label: 'REST APIの例:テナントを作成', fontSize: 12 });
  }
  d.bullets(s, [
    { head: 'すべての操作がAPI', text: 'GUIの操作も裏ではREST APIが呼ばれている' },
    { head: 'API Inspector', text: 'GUI操作に対応するAPIをその場で確認でき、スクリプト作成に便利' },
    { head: 'Ansible / Terraform', text: 'cisco.aci コレクションや ACI プロバイダで構成をコード管理(IaC)' },
    { head: '大量の設定に強い', text: 'EPGを100個作るような作業も、パラメータシート+スクリプトで一括投入' },
  ], { x: 7.05, y: TOP + 0.05, w: 5.68, h: 3.9, fontSize: 15, paraSpaceAfter: 10 });
  d.point(s, 'まずはGUIで仕組みを理解し、慣れたらAPIで自動化する ― これがおすすめの学習順序です');

  s = d.content('⑧ 運用・監視・トラブルシュート', '日々の運用と障害対応を助ける機能が標準でそろっています',
    'Nexus Dashboard(Insights)と連携すると、より高度な分析(異常検知・変更前の影響確認など)も可能です。');
  d.cards(s, [
    { icon: 'FaHeartbeat', head: 'ヘルススコア', body: '全オブジェクトの健全性を0〜100で数値化。悪化箇所を素早く特定' },
    { icon: 'FaBell', head: 'Fault / Event', body: '障害や設定不備を重要度(Critical〜Warning)つきで通知' },
    { icon: 'FaHistory', head: '監査ログ(Audit Log)', body: '誰が・いつ・何を変更したかを記録。変更起因の障害調査に' },
    { icon: 'FaSearch', head: 'エンドポイントトラッカー', body: 'IP/MACで端末の接続場所と移動の履歴を検索' },
    { icon: 'FaTools', head: 'トラブルシュート機能', body: 'アトミックカウンター・SPAN・Visibility & Troubleshooting で経路やパケットロスを確認' },
    { icon: 'FaSave', head: 'バックアップと復元', body: 'Config Export・スナップショット・ロールバックで設定を元に戻せる' },
  ], { x: MX, y: TOP, w: CW, h: 4.95, cols: 3, bodySize: 15.5 });

  // ---------------- 05 概念 ----------------
  d.section('05', 'ACIの基本概念', 'ACIらしい「考え方」を理解する ― ここが一番大事です');

  s = d.content('ポリシーモデル:「何を」を書けば「どう」はAPICが考える', 'あるべき姿(意図)を定義すると、APICが各スイッチの設定に変換して展開します',
    'zoning-rule はLeaf上でContractを実現するためのルール(ACLのようなもの)です。ユーザーが直接設定することはありません。');
  d.flowH(s, [
    { head: '意図(ポリシー)を定義', body: '「Webサーバー群とAPサーバー群を tcp/8080 で通信させたい」と APIC に登録' },
    { head: 'APICが解釈・変換', body: 'どのLeafに必要かを判断し、VLAN・VXLAN・ゲートウェイ・許可ルール(zoning-rule)を生成' },
    { head: '各スイッチに自動展開', body: '必要なLeafにだけ設定を配布。状態はAPICが監視し、Faultで知らせる' },
  ], { x: MX, y: TOP, w: CW, h: 2.25, headSize: 16, bodySize: 14 });
  d.cards(s, [
    { icon: 'FaClipboardList', head: '宣言型(Declarative)', body: '「手順」ではなく「あるべき姿」を書く。順番やコマンドはAPICが考える' },
    { icon: 'FaBullseye', head: '必要な場所にだけ展開', body: 'ポートにEPGが割り当たったLeafにだけ設定が入るので、ムダがない' },
  ], { x: MX, y: TOP + 2.45, w: CW, h: 1.5, cols: 2, gap: 0.3 });
  d.point(s, '「このポートにVLAN〇〇を設定」ではなく「このサーバー群はこのグループで、あのグループとこの通信を許可」と考えます');

  s = d.content('2つの世界:論理(テナント)と物理(アクセスポリシー)', 'ACIの設定は「論理」と「物理」を別々に作り、「ドメイン」で結びつけます',
    'ACIで最初に混乱しやすいのがこの部分です。テナント側だけ作ってもポートで通信できず、アクセスポリシー側だけ作ってもEPGに所属しません。両方を作ってドメインでつなぐ必要があります。');
  {
    const bw = 4.75, bh = 3.05;
    d.box(s, { x: MX, y: TOP, w: bw, h: bh, fill: C.accent1, transparency: 86 });
    d.text(s, 'テナント(論理)', { x: MX + 0.2, y: TOP + 0.12, w: bw - 0.4, h: 0.4, fontSize: 18, bold: true, color: C.accent1 });
    d.text(s, '誰が・誰と・何で通信する?', { x: MX + 0.2, y: TOP + 0.52, w: bw - 0.4, h: 0.35, fontSize: 14, color: C.text2 });
    [['VRF', 'vrf'], ['BD', 'bd'], ['Contract', 'contract'], ['L3Out', 'l3out']].forEach(([n, k], i) => d.node(s, n, { kind: k, x: MX + 0.2 + (i % 2) * 2.25, y: TOP + 1.0 + Math.floor(i / 2) * 0.6, w: 2.05, h: 0.48 }));
    d.node(s, 'EPG', { kind: 'epg', x: MX + 0.2, y: TOP + 2.3, w: 4.3, h: 0.55, sub: 'サーバーのグループ' });
    const rx = MX + CW - bw;
    d.box(s, { x: rx, y: TOP, w: bw, h: bh, fill: C.text2, transparency: 88 });
    d.text(s, 'アクセスポリシー(物理)', { x: rx + 0.2, y: TOP + 0.12, w: bw - 0.4, h: 0.4, fontSize: 18, bold: true, color: C.text2 });
    d.text(s, 'どのスイッチの・どのポートで・どのVLANを?', { x: rx + 0.2, y: TOP + 0.52, w: bw - 0.4, h: 0.35, fontSize: 14, color: C.text2 });
    [['VLANプール'], ['IFポリシーグループ'], ['IFプロファイル'], ['スイッチプロファイル']].forEach(([n], i) => d.node(s, n, { kind: 'white', x: rx + 0.2 + (i % 2) * 2.25, y: TOP + 1.0 + Math.floor(i / 2) * 0.6, w: 2.05, h: 0.48, fontSize: 12 }));
    d.node(s, 'AAEP', { kind: 'spine', x: rx + 0.2, y: TOP + 2.3, w: 4.3, h: 0.55, sub: 'ドメインとポート設定をつなぐ' });
    const mx = MX + bw + 0.3, mw = CW - 2 * bw - 0.6;
    d.node(s, 'ドメイン', { kind: 'apic', x: mx, y: TOP + 2.15, w: mw, h: 0.85, fontSize: 18, sub: '論理と物理の橋渡し' });
    d.arrow(s, MX + 4.5, TOP + 2.58, mx - 0.02, TOP + 2.58, { color: C.accent2, width: 3 });
    d.arrow(s, mx + mw + 0.02, TOP + 2.58, rx + 0.2, TOP + 2.58, { color: C.accent2, width: 3, begin: 'triangle', end: undefined });
    d.text(s, 'EPGは「どのドメインを使うか」を指定', { x: mx - 0.1, y: TOP + 0.9, w: mw + 0.2, h: 1.1, fontSize: 12, color: C.text2, align: 'center', valign: 'bottom' });
    d.box(s, { x: MX, y: TOP + 3.2, w: CW, h: 0.75, fill: C.background2 });
    d.text(s, [{ text: 'ファブリックポリシー / システム設定:', options: { bold: true, color: C.text2 } }, { text: 'ファブリック全体の共通設定(NTP・DNS・SNMP・BGPルートリフレクタ など)' }], { x: MX + 0.25, y: TOP + 3.2, w: CW - 0.5, h: 0.75, fontSize: 14, valign: 'middle' });
  }
  d.point(s, 'アクセスポリシー(物理)とテナント(論理)を作り、ドメインで結ぶ。この全体像が分かれば ACI の8割は理解できたも同然です');

  s = d.content('すべては「オブジェクト」:MIT と DN', 'ACIの設定は、ツリー状に並んだオブジェクト(MO)の集まりです',
    'moquery は APIC の CLI でオブジェクトを検索するコマンドです。例:moquery -c fvBD で全BDを一覧表示できます。');
  {
    const items = [
      [0, 'uni', 'ルート', 'soft'], [1, 'tn-TN_Sample', 'テナント', 'tenant'], [2, 'ctx-VRF_Prod', 'VRF', 'vrf'],
      [2, 'BD-BD_Web', 'BD', 'bd'], [3, 'subnet-[10.1.1.254/24]', 'サブネット', 'soft'], [2, 'ap-AP_WebShop', 'AP', 'soft'], [3, 'epg-EPG_Web', 'EPG', 'epg'],
    ];
    const x0 = MX + 0.1, ind = 0.55, rh = 0.55;
    const pos = [];
    items.forEach(([lv, n, t, k], i) => {
      const x = x0 + lv * ind, y = TOP + 0.05 + i * rh;
      pos.push([x, y, lv]);
      d.node(s, n, { kind: k, x, y, w: 3.0, h: 0.42, fontSize: 12 });
      d.text(s, t, { x: x + 3.1, y, w: 1.3, h: 0.42, fontSize: 12, color: C.accent3, valign: 'middle' });
      // connector to parent
      for (let j = i - 1; j >= 0; j--) {
        if (pos[j][2] === lv - 1) {
          const px = pos[j][0] + 0.25;
          d.line(s, px, pos[j][1] + 0.42, px, y + 0.21, { color: C.accent3, width: 1 });
          d.line(s, px, y + 0.21, x, y + 0.21, { color: C.accent3, width: 1 });
          break;
        }
      }
    });
  }
  d.bullets(s, [
    { head: 'MO(Managed Object)', text: 'テナントもVRFもポートも、設定はすべて「オブジェクト」' },
    { head: 'MIT(管理情報ツリー)', text: 'オブジェクトは親子関係のツリーで管理。根っこは「uni」' },
    { head: 'DN(識別名)', text: 'ツリー上の「住所」。親から順に名前をつなげたもの' },
    { head: 'クラス', text: 'オブジェクトの種類。例:fvTenant、fvBD、fvAEPg(EPG)' },
  ], { x: 6.35, y: TOP + 0.05, w: 6.38, h: 2.45, fontSize: 14.5, paraSpaceAfter: 6 });
  d.codeBox(s, 'uni/tn-TN_Sample/BD-BD_Web\nuni/tn-TN_Sample/ap-AP_WebShop/epg-EPG_Web', { x: 6.35, y: TOP + 2.65, w: 6.38, h: 1.3, label: 'DN の例', fontSize: 12 });
  d.point(s, 'GUI・CLI・REST API はすべて、このツリーを読み書きしているだけ。APIや検索(moquery)を使うときに役立ちます');

  s = d.content('テナント(Tenant)とは', '設定をまとめる最上位の「入れ物」。論理的な区画です',
    'ユーザーが作るテナントのほかに、最初から用意されている特別なテナントが3つあります。');
  d.bullets(s, [
    { head: '最上位の入れ物', text: 'VRF・BD・EPG・Contract などはすべてテナントの中に作る' },
    { head: '分け方の例', text: '部署・顧客・環境(本番 / 検証)ごとに作るのが一般的' },
    { head: 'テナント同士は独立', text: '設定も通信も、基本的にはテナントごとに分離される' },
    { head: '権限を分けられる', text: 'セキュリティドメインと組み合わせ、テナント単位で管理者を分けられる(RBAC)' },
  ], { x: MX, y: TOP + 0.05, w: 6.6, h: 3.9, fontSize: 15, paraSpaceAfter: 12 });
  d.cards(s, [
    { icon: 'FaLink', head: 'common', body: '全テナントで共有するリソース(共通のVRF・フィルターなど)の置き場' },
    { icon: 'FaCogs', head: 'infra', body: 'ファブリック内部の通信用(VXLAN・Multi-Podなど)。普段は触らない' },
    { icon: 'FaUserCog', head: 'mgmt', body: '機器の管理用。OOB / In-Band の管理アドレスなどを設定する' },
  ], { x: 7.5, y: TOP, w: 5.23, h: 3.95, cols: 1, gap: 0.18, iconFill: C.text2, bodySize: 13.5, headSize: 15, iconSize: 0.45, pad: 0.15 });
  d.point(s, '最初は「ユーザーテナントを1つ作り、その中に VRF・BD・EPG を作る」と覚えればOKです');

  s = d.content('テナントの中身(論理構成の全体図)', 'テナントの中に VRF・BD・AP・EPG・Contract・L3Out が入ります',
    '実線は「入れ物(親子関係)」、ノード内の「→」は「参照(どれに所属するか)」です。BDは1つのVRFに、EPGは1つのBDに必ず所属します。');
  {
    d.node(s, 'Tenant', { kind: 'tenant', x: 3.85, y: TOP, w: 2.3, h: 0.6, sub: 'TN_Sample', fontSize: 15 });
    const r2 = [['VRF', 'VRF_Prod', 'vrf'], ['BD', 'BD_Web\n→ VRF_Prod', 'bd'], ['BD', 'BD_App\n→ VRF_Prod', 'bd'], ['AP', 'AP_WebShop', 'soft'], ['Contract', 'CON_Web-App', 'contract'], ['L3Out', 'L3O_Core\n→ VRF_Prod', 'l3out']];
    const w2 = 1.42, g2 = 0.13, y2 = TOP + 1.05, h2 = 0.95;
    d.line(s, 5.0, TOP + 0.6, 5.0, TOP + 0.83, { color: C.accent3, width: 1.25 });
    d.line(s, MX + w2 / 2, TOP + 0.83, MX + 5 * (w2 + g2) + w2 / 2, TOP + 0.83, { color: C.accent3, width: 1.25 });
    r2.forEach(([a, b, k], i) => {
      const x = MX + i * (w2 + g2);
      d.line(s, x + w2 / 2, TOP + 0.83, x + w2 / 2, y2, { color: C.accent3, width: 1.25 });
      d.node(s, a, { kind: k, x, y: y2, w: w2, h: h2, sub: b, fontSize: 13, subSize: 10 });
    });
    const y3 = TOP + 2.45, h3 = 0.85;
    const cx = (i) => MX + i * (w2 + g2);
    const r3 = [[1, 'Subnet', '10.1.1.254/24', 'soft'], [2, 'Subnet', '10.1.2.254/24', 'soft'], [3, 'EPG', 'EPG_Web\n→ BD_Web', 'epg'], [4, 'EPG', 'EPG_App\n→ BD_App', 'epg'], [5, 'External EPG', 'EXT_All', 'l3out']];
    r3.forEach(([i, a, b, k]) => {
      const x = cx(i);
      d.node(s, a, { kind: k, x, y: y3, w: w2, h: h3, sub: b, fontSize: 12, subSize: 10 });
    });
    [1, 2, 5].forEach((i) => d.line(s, cx(i) + w2 / 2, y2 + h2, cx(i) + w2 / 2, y3, { color: C.accent3, width: 1.25 }));
    d.line(s, cx(3) + w2 / 2, y2 + h2, cx(3) + w2 / 2, y3, { color: C.accent3, width: 1.25 });
    d.line(s, cx(3) + w2 / 2, y2 + h2 + 0.18, cx(4) + w2 / 2, y2 + h2 + 0.18, { color: C.accent3, width: 1.25 });
    d.line(s, cx(4) + w2 / 2, y2 + h2 + 0.18, cx(4) + w2 / 2, y3, { color: C.accent3, width: 1.25 });
    // contract relation
    const yc = TOP + 3.55;
    d.tbox(s, 'Consumer → CON_Web-App → Provider', { x: cx(3) - 0.1, y: yc, w: 2 * w2 + g2 + 0.2, h: 0.4, fill: C.accent5, transparency: 80, color: C.accent5, bold: true, fontSize: 11 });
    // legend
    const lx = 9.95;
    d.text(s, '凡例', { x: lx, y: TOP, w: 2.7, h: 0.35, fontSize: 14, bold: true, color: C.text2 });
    d.line(s, lx, TOP + 0.55, lx + 0.45, TOP + 0.55, { color: C.accent3, width: 1.5 });
    d.text(s, '入れ物(親子)', { x: lx + 0.55, y: TOP + 0.38, w: 2.2, h: 0.35, fontSize: 12, valign: 'middle' });
    d.text(s, '→ 名前', { x: lx, y: TOP + 0.78, w: 0.6, h: 0.35, fontSize: 12, bold: true, color: C.accent1, valign: 'middle' });
    d.text(s, '参照(所属先)', { x: lx + 0.62, y: TOP + 0.78, w: 2.1, h: 0.35, fontSize: 12, valign: 'middle' });
    d.box(s, { x: lx, y: TOP + 1.3, w: 2.78, h: 2.65, fill: C.background2 });
    d.bullets(s, ['BD は必ず1つの VRF に所属', 'EPG は必ず1つの BD に所属', 'AP は EPG をまとめるフォルダ', 'Contract で EPG 間の通信を許可'], { x: lx + 0.12, y: TOP + 1.4, w: 2.6, h: 2.5, fontSize: 12, paraSpaceAfter: 6 });
  }
  d.point(s, 'Tenant → VRF → BD → EPG の順に「所属先」を決めていきます。設定の順番もこの流れです(資料③)');

  s = d.content('例え話:論理構成を「オフィスビル」で理解する', 'テナント=入居企業、BD=フロア、EPG=部署、Contract=通行許可証',
    '例え話はイメージをつかむためのものです。正確な定義は資料②で確認してください。');
  {
    const rows = [
      ['Tenant', 'tenant', '入居している会社', 'ビルの中で独立した区画。他社の部屋には入れない'],
      ['VRF', 'vrf', '社内の道路網', 'その会社専用のルーティングテーブル。他社と住所(IP)が重なってもOK'],
      ['BD', 'bd', 'フロア', '同じフロアなら直接届く(L2・ブロードキャストの範囲)'],
      ['Subnet', 'white', 'フロアの住所と出入口', 'IPアドレスの範囲と、デフォルトゲートウェイ'],
      ['AP', 'soft', 'プロジェクトのフォルダ', '関係する部署(EPG)をひとまとめにする'],
      ['EPG', 'epg', '部署', '同じルール(ポリシー)が適用されるメンバーの集まり'],
      ['Contract', 'contract', '部署間の通行許可証', '持っていない部署同士は行き来できない'],
    ];
    rows.forEach(([a, k, b, t], i) => {
      const y = TOP + i * 0.7;
      d.node(s, a, { kind: k, x: MX, y, w: 1.9, h: 0.58, fontSize: 15 });
      d.box(s, { x: MX + 2.05, y, w: CW - 2.05, h: 0.58, fill: C.background2 });
      d.text(s, [{ text: b, options: { bold: true, color: C.text2, fontSize: 15 } }, { text: '  ―  ' + t, options: { fontSize: 14 } }], { x: MX + 2.25, y, w: CW - 2.45, h: 0.58, valign: 'middle' });
    });
  }

  s = d.content('EPGとContractの基本ルール', '同じEPG内は自由、異なるEPG間は Contract がなければ通信できません',
    'Subjectの「Apply Both Directions」と「Reverse Filter Ports」は既定で有効です。そのため戻りの通信を別途許可する必要は通常ありません。');
  {
    d.node(s, 'EPG_Web', { kind: 'epg', x: MX + 0.3, y: TOP + 0.2, w: 2.8, h: 1.1, sub: 'Consumer(利用する側)', fontSize: 17 });
    d.box(s, { x: 4.75, y: TOP + 0.05, w: 3.85, h: 1.4, fill: C.accent5, transparency: 85, line: C.accent5 });
    d.text(s, [
      { text: 'Contract:CON_Web-App', options: { bold: true, color: C.accent5, fontSize: 16, breakLine: true } },
      { text: 'Subject → Filter', options: { fontSize: 13, color: C.text2, breakLine: true } },
      { text: 'TCP / 宛先ポート 8080', options: { fontSize: 13, color: C.text2, bold: true } },
    ], { x: 4.9, y: TOP + 0.1, w: 3.6, h: 1.3, align: 'center', valign: 'middle' });
    d.node(s, 'EPG_App', { kind: 'epg', x: 10.15, y: TOP + 0.2, w: 2.55, h: 1.1, sub: 'Provider(提供する側)', fontSize: 17 });
    d.arrow(s, MX + 3.12, TOP + 0.75, 4.73, TOP + 0.75, { color: C.accent5, width: 2.5 });
    d.arrow(s, 8.62, TOP + 0.75, 10.13, TOP + 0.75, { color: C.accent5, width: 2.5 });
    d.text(s, 'consume', { x: 3.75, y: TOP + 0.35, w: 0.95, h: 0.35, fontSize: 12, color: C.accent5, align: 'center', bold: true });
    d.text(s, 'provide', { x: 8.6, y: TOP + 0.35, w: 1.5, h: 0.35, fontSize: 12, color: C.accent5, align: 'center', bold: true });
  }
  d.cards(s, [
    { icon: 'FaCheckCircle', head: '同じEPG内', body: '既定で自由に通信できる', iconFill: C.accent6 },
    { icon: 'FaTimesCircle', head: '異なるEPG間', body: 'Contractがなければ通信できない', iconFill: C.accent5 },
    { icon: 'FaExchangeAlt', head: 'Provider / Consumer', body: 'サービスを提供する側がProvider、使う側がConsumer' },
    { icon: 'FaFilter', head: 'Contractの中身', body: 'Contract → Subject → Filter(プロトコル・ポート)' },
  ], { x: MX, y: TOP + 1.75, w: CW, h: 2.2, cols: 4, bodySize: 14, headSize: 15, iconSize: 0.5 });
  d.point(s, '戻りの通信は Subject の既定設定(双方向に適用・逆方向ポートを許可)で自動的に許可されます');

  s = d.content('アクセスポリシーの考え方(物理側)', '「どのLeafの・どのポートを・どんな設定で・どのVLAN範囲で使うか」を部品の組み合わせで表します',
    '一見複雑ですが、部品を分けることで再利用できます。例えば同じポリシーグループを複数のポートに使い回せます。');
  d.flowH(s, [
    { head: 'スイッチ\nプロファイル', body: 'どのLeaf?\n\n例:\nLeaf101-102' },
    { head: 'インターフェース\nプロファイル', body: 'どのポート?\n\n例:\neth1/10' },
    { head: 'IFポリシー\nグループ', body: 'どんな設定で?\n\n例:\nvPC・LACP・25G' },
    { head: 'AAEP', body: 'どのドメインを\n使える?\n例:\nAAEP_Servers' },
    { head: 'ドメイン', body: 'どのVLAN範囲?\n\n例:\nPHYS_DOM_Servers' },
    { head: 'VLANプール', body: 'VLAN番号の範囲\n\n例:\nVLAN 100-199' },
  ], { x: MX, y: TOP, w: CW, h: 2.55, gap: 0.2, headSize: 13, bodySize: 12.5, headH: 0.7, numbered: false });
  d.box(s, { x: MX, y: TOP + 2.75, w: CW, h: 1.2, fill: C.background2 });
  d.iconCircle(s, 'FaLightbulb', MX + 0.25, TOP + 3.05, 0.6, C.accent2, 'n');
  d.text(s, [{ text: 'つまり…  ', options: { bold: true, color: C.text2 } }, { text: '「Leaf101-102 の eth1/10 を、vPC・LACP・25G の設定で使い、VLAN 100〜199 を通せるようにする」を、6つの部品で表現しています' }], { x: MX + 1.1, y: TOP + 2.75, w: CW - 1.3, h: 1.2, fontSize: 15, valign: 'middle' });
  d.point(s, '作るときは逆順(VLANプール → ドメイン → AAEP → ポリシーグループ → プロファイル)が分かりやすい。手順は資料③で解説');

  s = d.content('ファブリックポリシー(ファブリック全体の共通設定)', 'すべてのスイッチに共通する「全体設定」です',
    'BGPルートリフレクタやタイムゾーンなどは「System > System Settings」、NTP・SNMPなどは「Fabric > Fabric Policies」で設定します(資料③で詳述)。');
  d.cards(s, [
    { icon: 'FaClock', head: '時刻(NTP)', body: '全スイッチ・APICの時刻を合わせる。ログの突き合わせに必須' },
    { icon: 'FaSearch', head: 'DNS', body: 'APICが名前解決に使うDNSサーバーとドメイン名' },
    { icon: 'FaBell', head: '監視(SNMP・Syslog)', body: '外部の監視サーバーへトラップやログを送る' },
    { icon: 'FaRoute', head: 'BGPルートリフレクタ', body: '外部から学んだ経路をファブリック内に配る。AS番号とRRになるSpineを指定' },
    { icon: 'FaCogs', head: 'Pod・スイッチ共通', body: 'ファブリックポートやPod単位の各種ポリシー' },
    { icon: 'FaSyncAlt', head: 'ファームウェア管理', body: 'APIC・スイッチのOSを、グループ単位で計画的にアップグレード' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, bodySize: 14 });
  d.point(s, 'アクセスポリシー=サーバー等をつなぐポートの設定、ファブリックポリシー=ファブリック全体とSpine-Leaf間の設定');

  s = d.content('エンドポイントの学習と通信の流れ', 'Leafが端末を学習し、Spineが「住所録」として全体を把握します',
    'BDの「L2 Unknown Unicast」を Hardware Proxy にすると、宛先不明の通信をフラッディングせずSpineに問い合わせます。これにより無駄なブロードキャストを減らせます。自分からは通信しない端末(サイレントホスト)宛てのL3通信では、BDのサブネットを持つLeafがARPを代わりに送って端末を見つけます(ARP Glean)。');
  {
    d.node(s, 'Spine', { kind: 'spine', x: 2.8, y: TOP + 0.05, w: 2.5, h: 0.75, sub: 'COOP DB:全端末の居場所', fontSize: 15 });
    d.node(s, 'Leaf 101', { kind: 'leaf', x: 0.8, y: TOP + 1.65, w: 1.9, h: 0.6 });
    d.node(s, 'Leaf 103', { kind: 'leaf', x: 5.4, y: TOP + 1.65, w: 1.9, h: 0.6 });
    d.line(s, 1.75, TOP + 1.65, 3.6, TOP + 0.8, { color: C.accent1, width: 1.75 });
    d.line(s, 6.35, TOP + 1.65, 4.5, TOP + 0.8, { color: C.accent1, width: 1.75 });
    d.node(s, 'サーバーA', { kind: 'server', x: 0.8, y: TOP + 3.25, w: 1.9, h: 0.65, sub: '10.1.1.11' });
    d.node(s, 'サーバーB', { kind: 'server', x: 5.4, y: TOP + 3.25, w: 1.9, h: 0.65, sub: '10.1.2.21' });
    d.line(s, 1.75, TOP + 3.25, 1.75, TOP + 2.25, { color: C.accent3, width: 1.5 });
    d.line(s, 6.35, TOP + 3.25, 6.35, TOP + 2.25, { color: C.accent3, width: 1.5 });
    d.arrow(s, 2.72, TOP + 2.05, 5.38, TOP + 2.05, { color: C.accent2, width: 2.5, dash: 'dash' });
    d.text(s, 'VXLAN', { x: 3.4, y: TOP + 2.12, w: 1.3, h: 0.32, fontSize: 12, bold: true, color: C.accent2, align: 'center' });
    const mk = [[1.85, TOP + 2.6, 1], [2.35, TOP + 1.05, 2], [5.35, TOP + 0.2, 3], [3.75, TOP + 1.6, 4]];
    mk.forEach(([x, y, n]) => d.num(s, n, x, y, 0.38, C.accent2, C.text1));
  }
  d.stepsV(s, [
    { head: '学習', body: 'Leafが、つながったサーバーのMAC/IPを学習' },
    { head: '報告', body: 'Leafが学習した情報をSpineへ報告(COOP)' },
    { head: '問い合わせ', body: '宛先が不明ならSpineへ送り、Spineが宛先へ届ける(スパインプロキシ)' },
    { head: '転送', body: '宛先LeafへVXLANで転送。以後は送信元Leafも宛先を覚える' },
  ], { x: 7.65, y: TOP, w: 5.08, h: 3.95, headW: 1.25, bodySize: 13.5, numFill: C.accent2 });
  d.point(s, 'この仕組みにより、ARPや不明な宛先へのフラッディング(大量のブロードキャスト)を減らせます');

  s = d.content('アンダーレイとオーバーレイ(VXLAN)', 'ファブリック内部は自動で作られる「土台(アンダーレイ)」の上で、VXLANがユーザー通信を運びます',
    'TEPはTunnel End Pointの略です。APICがDHCPで各スイッチにTEPアドレスを配り、IS-ISでスイッチ同士の経路が自動的に作られます。');
  {
    const bx = MX, bw = 6.3;
    d.box(s, { x: bx, y: TOP, w: bw, h: 1.35, fill: C.accent1, transparency: 84 });
    d.text(s, 'オーバーレイ:VXLAN(ユーザーの通信)', { x: bx + 0.2, y: TOP + 0.08, w: bw - 0.4, h: 0.35, fontSize: 14, bold: true, color: C.accent1 });
    d.node(s, 'Leaf A', { kind: 'leaf', x: bx + 0.35, y: TOP + 0.6, w: 1.3, h: 0.55, fontSize: 12 });
    d.node(s, 'Leaf B', { kind: 'leaf', x: bx + bw - 1.65, y: TOP + 0.6, w: 1.3, h: 0.55, fontSize: 12 });
    d.box(s, { x: bx + 1.75, y: TOP + 0.72, w: bw - 3.5, h: 0.32, fill: C.accent2, radius: 0.16 });
    d.text(s, 'VXLANトンネル', { x: bx + 1.75, y: TOP + 0.72, w: bw - 3.5, h: 0.32, fontSize: 11, bold: true, align: 'center', valign: 'middle' });
    d.box(s, { x: bx, y: TOP + 1.5, w: bw, h: 1.45, fill: C.text2, transparency: 88 });
    d.text(s, 'アンダーレイ:IPネットワーク(IS-IS + TEP)', { x: bx + 0.2, y: TOP + 1.58, w: bw - 0.4, h: 0.35, fontSize: 14, bold: true, color: C.text2 });
    [['Leaf A', 'TEP 10.0.0.64'], ['Spine', 'TEP 10.0.0.65'], ['Leaf B', 'TEP 10.0.0.66']].forEach(([n, t], i) => {
      d.node(s, n, { kind: i === 1 ? 'spine' : 'leaf', x: bx + 0.35 + i * 2.05, y: TOP + 2.05, w: 1.5, h: 0.68, sub: t, fontSize: 12, subSize: 10 });
    });
    d.box(s, { x: bx, y: TOP + 3.1, w: bw, h: 0.85, fill: C.background2 });
    d.text(s, '物理:ケーブル・光モジュール・ポート', { x: bx + 0.2, y: TOP + 3.1, w: bw - 0.4, h: 0.85, fontSize: 14, bold: true, color: C.accent3, valign: 'middle' });
  }
  d.bullets(s, [
    { head: 'アンダーレイは自動', text: '初期設定でTEPプール(例:10.0.0.0/16)を決めれば、APICが自動で構築' },
    { head: 'TEP', text: '各スイッチに割り当てられる「トンネルの出入口」アドレス(ここでのTEP値は説明用の例)' },
    { head: 'オーバーレイ', text: 'ユーザーの通信をVXLANで包んで運ぶ。どのLeaf間でも同じL2/L3セグメントを提供' },
    { head: 'ユーザーが触るのは論理側', text: '日々の設定はテナント(VRF・BD・EPG)が中心' },
  ], { x: 7.2, y: TOP + 0.05, w: 5.53, h: 3.9, fontSize: 14.5, paraSpaceAfter: 9 });
  d.point(s, 'TEPプールは後から変更できない重要パラメータ。/16〜/17 で、既存網や APIC 内部の 172.17.0.0/16 と重複しない範囲を選びます');

  // ---------------- 用語集・まとめ ----------------
  d.section('06', '用語集・まとめ', '覚えておきたい用語を整理して、この資料を振り返ります');

  const gl = (title, lead, rows) => {
    s = d.content(title, lead);
    d.table(s, ['用語', '意味'], rows, { x: MX, y: TOP, w: CW, colW: [2.9, 9.233], fontSize: 14, rowH: 0.54 });
  };
  gl('用語集 ①  構成要素', 'ACIを構成する機器や物理的な用語', [
    ['APIC', 'ACIのコントローラ。設定(ポリシー)を保存・配布し、ファブリックを監視する'],
    ['Spine', 'Leaf同士をつなぐ中継スイッチ。端末の居場所データベース(COOP)を持つ'],
    ['Leaf', 'サーバー・APIC・外部機器などを接続するスイッチ'],
    ['ファブリック', 'APIC・Spine・Leaf で構成される ACI ネットワーク全体'],
    ['ボーダーLeaf', '外部ネットワーク(ルーター等)と接続する Leaf'],
    ['vPC', '2台のLeafを1台のように見せ、サーバーを2本のケーブルで冗長接続する技術'],
    ['CIMC', 'APICサーバー本体の管理用インターフェース(電源操作・リモートコンソール)'],
    ['OOB / In-Band', '管理通信の経路。専用の管理網を使う方式 / ファブリック内部を使う方式'],
  ]);
  gl('用語集 ②  論理構成(テナント)', 'テナントの中に作る論理的な部品', [
    ['テナント(Tenant)', '設定をまとめる最上位の論理区画'],
    ['VRF', 'ルーティングテーブルの単位。L3を分離する(別VRFならIPが重複してもよい)'],
    ['BD(Bridge Domain)', 'L2セグメント(ブロードキャストの範囲)。サブネット(ゲートウェイ)を持つ'],
    ['Subnet', 'BDに設定するゲートウェイのIPアドレスとネットワーク範囲'],
    ['AP(Application Profile)', 'EPGをまとめる入れ物。アプリ単位のフォルダ'],
    ['EPG(Endpoint Group)', '同じポリシーを適用する端末(エンドポイント)のグループ'],
    ['Contract', 'EPG間の通信を許可するルール。Subject と Filter で構成'],
    ['L3Out / External EPG', '外部ネットワークとの接続 / 外部ネットワークを表すEPG'],
  ]);
  gl('用語集 ③  物理設定・仕組み', 'アクセスポリシーとファブリック内部の仕組み', [
    ['VLANプール', '使用できるVLAN番号の範囲。Static(手動割当)と Dynamic(自動割当)がある'],
    ['ドメイン(Domain)', 'VLANプールを束ね、EPG(論理)とアクセスポリシー(物理)を結びつける'],
    ['AAEP', 'ドメインとインターフェース設定(ポリシーグループ)をつなぐ部品'],
    ['IFポリシーグループ', 'ポートに適用する設定(速度・LACP・CDP/LLDPなど)のセット'],
    ['スイッチ / IFプロファイル', '設定を適用する Leaf / ポートの指定'],
    ['TEP / VXLAN', 'スイッチのトンネルアドレス / ファブリック内でユーザー通信を運ぶ技術'],
    ['COOP', 'Spineが持つエンドポイント情報のデータベース(と同期プロトコル)'],
    ['MO / DN', '設定のオブジェクト / オブジェクトのツリー上の「住所」'],
  ]);

  s = d.content('さらに学ぶための資料', 'Cisco が公開している日本語の資料・動画・コミュニティ記事を活用しましょう',
    'いずれも Cisco Community(community.cisco.com)の日本語コミュニティ「Cisco ACI How To」ページや「ACI Success Community ウェビナーシリーズ」ページからたどれます。バージョンが古い資料もあるため、6.1 の画面と違う部分はリリースノートや設定ガイドで確認してください。');
  d.table(s, ['資料', '内容', 'おすすめの使い方'], [
    ['Cisco ACI How To(Cisco Community)', '構築・運用・トラブルシュートの手順や Tips をまとめた日本語の記事集', '作業の前に該当する記事を読む'],
    ['ACI Success Community ウェビナー', '基礎から学ぶ編(全5回)・ステップアップ編(設計編)の資料と録画', 'この資料①〜③の次のステップに'],
    ['ACI 動画解説シリーズ / TAC 動画', 'GUI 操作やトラブルシュートの日本語動画', '画面の動きを見て覚える'],
    ['ACI デザインガイド・ベストプラクティス', '設計ガイド、設定・命名規則のベストプラクティス(日本語版あり)', '設計・パラメータ決めのときに参照'],
    ['Troubleshooting Cisco ACI(第2版)', '内部動作とトラブルシュートを詳しく解説した書籍(日本語翻訳版あり)', '仕組みを深く知りたいときに'],
    ['Cisco dCloud', 'ブラウザから使える ACI のデモ・ラボ環境', '実機がなくても GUI を触ってみる'],
  ], { x: MX, y: TOP, w: CW, colW: [3.7, 5.233, 3.2], fontSize: 13, rowH: 0.62 });
  d.point(s, 'まずは How To の「初期構築」系の記事とウェビナーの基礎編から。資料③の手順と見比べると理解が深まります');

  s = d.content('まとめ', 'この資料のポイントを5つに整理します');
  d.stepsV(s, [
    { head: 'ACIとは', body: 'アプリ中心の考え方で、データセンターのネットワークを自動化する Cisco の SDN 製品' },
    { head: '目的', body: '自動化・一元管理・ホワイトリスト型セキュリティ・可視化・拡張性と可用性' },
    { head: '機器', body: 'APIC(頭脳)× 3、Spine(中継)、Leaf(接続口)。配線ルールを守る' },
    { head: '出来ること', body: '論理NWの作成、マイクロセグメンテーション、外部接続、VMM、L4-L7、自動化、運用' },
    { head: '概念', body: 'テナント(論理)とアクセスポリシー(物理)を作り、ドメインで結びつける' },
  ], { x: MX, y: TOP, w: CW, h: 4.95, headW: 2.4, bodySize: 16, headSize: 17 });

  d.end('次のステップ', [
    '資料② ACIの各項目:Tenant・VRF・BD・EPG・Contract・L3Out・アクセスポリシーを1つずつ解説',
    '資料③ 設定・作成の流れ:初期構築 → 登録 → アクセスポリシー → テナント → 外部接続',
    'パラメータシート(Excel):機器・概念ごとのシートに設計値を書き込める雛形',
    '参考:Cisco Community「Cisco ACI How To」・ACI Success Community ウェビナー',
  ]);

  await d.save('/home/claude/aci/out/ACI入門①_ACIとは・目的・機器・出来ること・概念.pptx');
  console.log('deck1 saved');
})().catch((e) => { console.error(e); process.exit(1); });
