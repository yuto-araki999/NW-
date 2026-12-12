// Deck 2: ACIの各項目(テナント・アクセスポリシー・ファブリック/管理系)
const { makeDeck, MX, CW, TOP } = require('./lib');

(async () => {
  const d = await makeDeck({
    title: 'Cisco ACI 入門② ACIの各項目',
    footer: 'Cisco ACI 入門 ②  ACIの各項目  |  APIC 6.1',
  });
  const C = d.C;
  let s;

  // item slide: GUI path + left "role" panel + right settings table
  const item = (title, lead, o, notes) => {
    const sl = d.content(title, lead, notes);
    let y = TOP;
    if (o.gui) { d.guiPath(sl, o.gui, { x: MX, y: TOP, w: CW, h: 0.46, fontSize: 13 }); y = TOP + 0.6; }
    const bottom = o.point ? 5.88 : 6.8;
    const lw = o.lw || 3.9;
    d.box(sl, { x: MX, y, w: lw, h: bottom - y, fill: C.background2 });
    d.iconCircle(sl, o.icon, MX + 0.2, y + 0.18, 0.58, o.iconFill || C.accent1);
    d.text(sl, o.label || '役割', { x: MX + 0.92, y: y + 0.18, w: lw - 1.05, h: 0.58, fontSize: 16, bold: true, color: C.text2, valign: 'middle' });
    d.bullets(sl, o.what, { x: MX + 0.2, y: y + 0.9, w: lw - 0.35, h: bottom - y - 1.0, fontSize: o.wfs || 14.5, paraSpaceAfter: 8 });
    const tx = MX + lw + 0.3, tw = CW - lw - 0.3;
    if (o.rows) {
      const base = o.colW || [0.34, 0.38, 0.28];
      const sum = base.reduce((a, b) => a + b, 0);
      const colW = base.map((v) => +(v * tw / sum).toFixed(3));
      colW[colW.length - 1] = +(tw - colW.slice(0, -1).reduce((a, b) => a + b, 0)).toFixed(3);
      const n = o.rows.length + 1;
      const rowH = o.rowH || Math.min(0.6, +((bottom - y - 0.1) / n).toFixed(2));
      d.table(sl, o.header || ['設定項目', '意味', '設定例(既定値)'], o.rows, { x: tx, y, w: tw, colW, fontSize: o.fs || (o.rows.length <= 5 ? 14 : 13), rowH });
    }
    if (o.point) d.point(sl, o.point);
    return sl;
  };

  // ---------------- 表紙・導入 ----------------
  d.title({
    kicker: 'Cisco ACI 学習シリーズ 2 / 3',
    title: 'Cisco ACI 入門 ②',
    subtitle: 'ACIの各項目を理解する\nテナント・アクセスポリシー・ファブリック',
    meta: '対象バージョン:APIC 6.1(x) / ACIモードスイッチ 16.1(x)\n前提:資料①(ACIとは・基本概念)を読んでいること',
    notes: '資料②では、ACIで設定する項目(オブジェクト)を1つずつ解説します。各スライドは「役割」「主な設定項目」「ポイント」の3点で構成しています。',
  });

  s = d.content('この資料の読み方', 'ACIの設定項目は大きく3つのグループに分かれます。この資料はグループごとに1項目ずつ解説します',
    '設定例の名前(TN_Sample、BD_Web など)は資料③とパラメータシートでも共通です。資料をまたいで同じ構成を追いかけられます。');
  {
    const groups = [
      ['テナント系(論理)', 'Tenants メニュー', C.accent1, ['Tenant', 'VRF', 'Bridge Domain', 'Subnet', 'Application Profile', 'EPG', 'Contract / Filter', 'L3Out / Ext EPG']],
      ['アクセスポリシー系(物理)', 'Fabric > Access Policies', C.text2, ['VLANプール', 'ドメイン', 'AAEP', 'IFポリシー', 'IFポリシーグループ', 'IFプロファイル', 'スイッチプロファイル', 'vPC保護グループ']],
      ['ファブリック・管理系', 'Fabric / System / Admin', C.accent3, ['BGP RR', 'NTP・DNS', 'SNMP・Syslog', 'mgmtテナント', 'AAA・RBAC', 'ファームウェア', 'バックアップ', 'VMM・L4-L7']],
    ];
    const gw = (CW - 0.5) / 3;
    groups.forEach(([h, m, col, items], i) => {
      const x = MX + i * (gw + 0.25);
      d.box(s, { x, y: TOP, w: gw, h: 3.95, fill: C.background2 });
      d.tbox(s, h, { x, y: TOP, w: gw, h: 0.6, fill: col, color: C.background1, bold: true, fontSize: 17 });
      d.text(s, 'GUI:' + m, { x: x + 0.2, y: TOP + 0.68, w: gw - 0.4, h: 0.35, fontSize: 12, color: C.accent3, bold: true });
      items.forEach((t, j) => {
        const cx = x + 0.2 + (j % 2) * ((gw - 0.5) / 2 + 0.1);
        const cy = TOP + 1.1 + Math.floor(j / 2) * 0.68;
        d.tbox(s, t, { x: cx, y: cy, w: (gw - 0.5) / 2, h: 0.55, fill: C.background1, color: C.text2, line: col, fontSize: 11.5, bold: true, margin: 1 });
      });
    });
  }
  d.point(s, '各項目のスライドは「GUIの場所」「役割」「主な設定項目(設定例・既定値)」「ポイント」の順で読めるようになっています');

  d.agenda('目次', 'テナント → アクセスポリシー → ファブリック・管理系 → まとめ の順に進みます', [
    { no: '01', title: 'テナント配下の項目', desc: 'Tenant・VRF・BD・Subnet・AP・EPG・Contract・L3Out' },
    { no: '02', title: 'アクセスポリシー', desc: 'VLANプール・ドメイン・AAEP・ポリシー・プロファイル' },
    { no: '03', title: 'ファブリック・管理系', desc: 'BGP RR・NTP/DNS・mgmt・AAA・ファームウェア・バックアップ' },
    { no: '04', title: '関係図とつまずきポイント', desc: '全項目のつながりと、よくあるミス' },
  ]);

  // ---------------- 01 テナント ----------------
  d.section('01', 'テナント配下の項目', 'Tenant・VRF・BD・Subnet・AP・EPG・Contract・L3Out を1つずつ見ていきます');

  s = d.content('テナント配下の全体像(GUIのどこにあるか)', 'Tenants メニューの左側ツリーに、テナントの中身がまとまっています',
    'GUIのツリー構成はバージョンにより多少異なりますが、6.1でもこの基本構成は同じです。');
  {
    const tree = [
      [0, 'Tenants', C.text2], [1, 'TN_Sample(テナント)', C.text2],
      [2, 'Application Profiles', C.accent3], [3, 'AP_WebShop', C.text1], [4, 'Application EPGs → EPG_Web / EPG_App', C.accent1],
      [2, 'Networking', C.accent3], [3, 'Bridge Domains → BD_Web(Subnets)', C.accent1], [3, 'VRFs → VRF_Prod', C.accent1], [3, 'L3Outs → L3O_Core', C.accent1],
      [2, 'Contracts', C.accent3], [3, 'Standard → CON_Web-App', C.accent1], [3, 'Filters → FLT_TCP8080', C.accent1],
      [2, 'Policies / Services(L4-L7)', C.accent3],
    ];
    d.box(s, { x: MX, y: TOP, w: 5.6, h: 4.95, fill: C.background1, line: C.accent4 });
    d.text(s, 'APIC GUI ナビゲーション(イメージ)', { x: MX + 0.2, y: TOP + 0.1, w: 5.2, h: 0.32, fontSize: 12, bold: true, color: C.accent3 });
    tree.forEach(([lv, t, col], i) => {
      const y = TOP + 0.5 + i * 0.335;
      const x = MX + 0.25 + lv * 0.38;
      d.text(s, (lv ? '└ ' : '') + t, { x, y, w: 5.3 - lv * 0.38, h: 0.33, fontSize: 13, color: col, bold: lv <= 2, valign: 'middle' });
    });
  }
  d.table(s, ['メニュー', '作る項目', 'ひと言で'], [
    ['Networking', 'VRF', 'ルーティングの単位'],
    ['Networking', 'Bridge Domain / Subnet', 'L2セグメントとゲートウェイ'],
    ['Application Profiles', 'Application Profile', 'EPGをまとめるフォルダ'],
    ['Application Profiles', 'EPG', 'サーバーのグループ'],
    ['Contracts', 'Filter / Contract', '通信の許可ルール'],
    ['Networking', 'L3Out / External EPG', '外部ネットワークとの接続'],
  ], { x: 6.5, y: TOP, w: 6.23, colW: [2.05, 2.3, 1.88], fontSize: 13, rowH: 0.55 });
  d.text(s, '作る順番の目安:Tenant → VRF → BD(+Subnet)→ AP → EPG → Filter → Contract → L3Out', { x: 6.5, y: TOP + 4.15, w: 6.23, h: 0.8, fontSize: 14, bold: true, color: C.accent1, valign: 'middle' });

  item('Tenant(テナント)', '設定をまとめる最上位の論理区画。まずはこれを作るところから始まります', {
    gui: ['Tenants', 'Add Tenant'],
    icon: 'FaBuilding', iconFill: C.text2,
    what: ['VRF・BD・EPG・Contract などはすべてテナントの中に作る', '部署・顧客・環境(本番 / 検証)ごとに分けるのが一般的', 'テナント同士は設定も通信も基本的に分離', 'セキュリティドメインで管理者の権限を分けられる'],
    rows: [
      ['Name', 'テナント名(作成後は変更不可)', 'TN_Sample'],
      ['Alias', '画面表示用の別名(変更可)', '(任意)'],
      ['Description', '説明', '検証用テナント'],
      ['Security Domains', '管理権限の範囲(RBAC)', '(任意)'],
      ['Monitoring Policy', '監視ポリシー', 'default'],
    ],
    point: 'ACIのオブジェクト名は作成後に変更できません(削除して作り直し)。命名規則を最初に決めておきましょう',
  }, 'Aliasは表示名だけを変えたいときに使えます。名前を変えたい場合は、オブジェクトを作り直す必要があります。');

  s = d.content('特別なテナント:common・infra・mgmt', '最初から用意されている3つのテナントには、それぞれ決まった役割があります',
    'ユーザーテナントの中で名前を指定して参照するとき(例:EPGのBDに「BD_Shared」を指定)、自分のテナントに無ければ common テナントの同名オブジェクトが使われます。');
  d.cards(s, [
    { icon: 'FaLink', head: 'common(共有)', body: ['全テナントで共有するリソースの置き場', '共通のVRF・BD・L3Out・フィルターなど', '既定の「default」フィルター(全許可)もここ', 'ユーザーテナントから参照できる'] },
    { icon: 'FaCogs', head: 'infra(ファブリック内部)', body: ['ファブリック内部の通信(VXLAN)用', 'Multi-Pod・Multi-Site・Remote Leaf などの設定', '通常の運用では触らない'] },
    { icon: 'FaUserCog', head: 'mgmt(管理)', body: ['機器を管理するための設定', 'OOB / In-Band の管理アドレス', '管理アクセスを制限する OOB Contract'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, layout: 'stack', iconSize: 0.75, headSize: 17, bodySize: 15, iconFill: C.text2 });
  d.point(s, '名前で参照したオブジェクトが自テナントに無いと、common を探しにいきます。この仕組みで common のリソースを共有できます');

  item('VRF(Virtual Routing and Forwarding)', 'ルーティングテーブルの単位。L3(IPレベル)でネットワークを分離します', {
    gui: ['Tenants', 'TN_Sample', 'Networking', 'VRFs', 'Create VRF'],
    icon: 'FaRoute', iconFill: C.accent3,
    what: ['BDは必ずどれか1つのVRFに所属', '別VRFなら同じIPアドレスを使ってもよい', 'VRF間の通信には経路リーク(共有サービス)が必要', 'Contractを強制するかどうかもVRFで決める'],
    rows: [
      ['Name', 'VRF名', 'VRF_Prod'],
      ['Policy Control Enforcement Preference', 'Contractで通信を制御するか', 'Enforced(既定)'],
      ['Policy Control Enforcement Direction', 'ポリシーを適用する場所', 'Ingress(既定)'],
      ['BD Enforcement Status', '他BDのGWへのPingを制限', '無効(既定)'],
      ['IP Data-plane Learning', '通信からIPを学習するか', 'Enabled(既定)'],
    ],
    colW: [3.0, 2.7, 1.83],
    point: 'VRFの「Enforced」がホワイトリスト型の源。Unenforced にすると VRF 内は全通信が許可されます(検証・移行時に限定)',
  }, 'Ingressは、通信の入口側のLeafでポリシーを適用する方式です。特別な理由がなければ既定値のままで問題ありません。');

  s = d.content('VRF:Enforced と Unenforced', 'VRF単位で「Contractを使って制御するか」を切り替えられます',
    'Preferred Group と vzAny は、Contract の数が増えすぎたときの便利機能です。詳しくは Contract の章で紹介します。');
  d.compare(s,
    { head: 'Enforced(既定・推奨)', color: C.accent1, icon: 'FaLock', items: [
      'EPG間の通信はContractが必要(ホワイトリスト)',
      '同じEPG内は自由に通信できる',
      'セキュリティを担保できる本来の使い方',
      { head: '用途:', text: '本番環境、アプリ単位で通信を管理したい場合' },
    ] },
    { head: 'Unenforced', icon: 'FaExchangeAlt', items: [
      'VRF内のすべての通信を許可(Contract不要)',
      '従来のネットワークと同じ動き',
      'セキュリティ機能を使わないことになる',
      { head: '用途:', text: '移行の初期段階、一時的な切り分け・検証' },
    ] },
    { x: MX, y: TOP, w: CW, h: 2.95, fontSize: 15, psa: 8 });
  d.box(s, { x: MX, y: TOP + 3.1, w: CW, h: 0.85, fill: C.background2 });
  d.iconCircle(s, 'FaLightbulb', MX + 0.15, TOP + 3.23, 0.58, C.accent2, 'n');
  d.text(s, [{ text: '中間の選択肢:', options: { bold: true, color: C.text2 } }, { text: 'Preferred Group(グループ内のEPG同士は自由)や vzAny(VRF内の全EPGをまとめて1つとして扱う)を使うと、Enforcedのまま管理を楽にできます' }], { x: MX + 0.9, y: TOP + 3.1, w: CW - 1.1, h: 0.85, fontSize: 14, valign: 'middle' });
  d.point(s, '迷ったら Enforced。Unenforced は「いったん全部通して動作確認する」など、一時的な用途にとどめましょう');

  item('Bridge Domain(BD)', 'L2ドメイン(ブロードキャストが届く範囲)であり、サブネット(ゲートウェイ)の入れ物です', {
    gui: ['Tenants', 'TN_Sample', 'Networking', 'Bridge Domains', 'Create Bridge Domain'],
    icon: 'FaLayerGroup',
    what: ['必ず1つのVRFに所属する', 'サブネット(GW)を持てる', '1つのBDに複数のEPGを置ける', 'VLANとは別物。VLANは「入口の目印」、BDはファブリック内の論理セグメント'],
    rows: [
      ['Name', 'BD名', 'BD_Web'],
      ['VRF', '所属するVRF', 'VRF_Prod'],
      ['Forwarding', 'フラッディング設定のプリセット', 'Optimize(既定)'],
      ['L2 Unknown Unicast', '宛先MACが不明なときの動作', 'Hardware Proxy(既定)'],
      ['L3 Unknown Multicast Flooding', '未知マルチキャストの扱い', 'Flood(既定)'],
      ['Multi Destination Flooding', 'ブロードキャスト等の扱い', 'Flood in BD(既定)'],
      ['ARP Flooding', 'ARPをフラッディングするか', '有効(既定)'],
    ],
    colW: [2.9, 2.8, 1.83],
    point: 'BDの設定は「フラッディング(L2の動き)」と「ルーティング(L3の動き)」の2つに分けて考えると理解しやすくなります',
  }, 'Hardware Proxy は、宛先が分からない通信をSpineのCOOPデータベースに問い合わせる方式です。フラッディングが減る一方、存在を知られていない(通信しない)端末への到達にはFloodが必要な場合もあります。ARP Flooding は 4.2 以降の既定で有効です(無効にできるのは Unicast Routing が有効な BD のみ)。出典:Cisco Community ACI How To「BDの設定(ARP Flooding等)の推奨値」、ウェビナー ステップアップ編 第2回。');

  item('BDの主要設定(L3 Configurations)', 'ゲートウェイとIP学習に関する設定は「L3 Configurations」タブにまとまっています', {
    gui: ['Bridge Domain', 'BD_Web', 'Policy', 'L3 Configurations'],
    icon: 'FaNetworkWired', label: 'ルーティング側の設定',
    what: ['Unicast Routing を有効にすると、BDがゲートウェイとして動き、端末のIPも学習する', 'Subnets にゲートウェイのIPを登録', '外部と通信するBDは L3Out を関連付ける'],
    rows: [
      ['Unicast Routing', 'ゲートウェイ機能・IP学習を行う', '有効(既定)'],
      ['Subnets', 'ゲートウェイのIP/マスク', '10.1.1.254/24'],
      ['Limit IP Learning To Subnet', 'サブネット外のIPを学習しない', '有効(既定)'],
      ['EP Move Detection Mode', 'GARPで端末の移動を検知', '無効(既定)'],
      ['Associated L3 Outs', '外部へ広報するときのL3Out', 'L3O_Core'],
      ['Custom MAC Address', 'GWのMAC(全Leaf共通)', '00:22:BD:F8:19:FF'],
    ],
    colW: [2.75, 2.85, 1.93],
    point: '基本形は既定値のまま「Unicast Routing 有効 + Hardware Proxy + ARP Flooding 有効」。外部GWを使うL2型の BD では Unicast Routing を無効にします',
  }, 'EP Move Detection(GARP based detection)は、同じIPのMACが変わる環境で端末の移動をGARPで検知する機能です。すべてのLeafが第2世代(-EX 以降)なら無効(既定)のままで構いません。第1世代Leafが混在する場合は有効にします。');

  s = d.content('BDの設定パターン:L2型と L3型', '移行時は既存ネットワークと同じ動きの「L2型」、ACIの良さを活かすなら「L3型」',
    'L2型はネットワーク中心(Network Centric)、L3型はアプリケーション中心(Application Centric)と呼ばれることもあります。');
  d.compare(s,
    { head: 'L2型(ネットワーク中心・移行向け)', icon: 'FaExchangeAlt', items: [
      'ゲートウェイは外部のFW・ルーター(Unicast Routing 無効)',
      'L2 Unknown Unicast = Flood、ARP Flooding 有効',
      'VLAN = BD = EPG の 1対1 で既存環境をそのまま移行',
      '従来のネットワークと同じ動きで安心',
    ] },
    { head: 'L3型(アプリケーション中心)', color: C.accent1, icon: 'FaRocket', items: [
      'ゲートウェイはACI(Unicast Routing 有効)',
      'Hardware Proxy(既定)で未知ユニキャストのフラッディングを削減',
      '1つのBDに複数のEPGを置いて細かく制御',
      '分散ゲートウェイなどACIのメリットを最大限活用',
    ] },
    { x: MX, y: TOP, w: CW, h: 3.95, fontSize: 16, psa: 12 });
  d.point(s, '「まずL2型で既存環境を移行 → 慣れたらL3型へ」という段階的な進め方が一般的です');

  s = d.content('BD の推奨設定値(L2 BD / L3 BD)', '違いは「L2 Unknown Unicast」と「Unicast Routing」の2つだけ。ほかは既定値のままで構いません',
    '出典:Cisco Community ACI How To「BDの設定の推奨値」、ACI Success Community ウェビナー ステップアップ編 第2回(Bridge Domain)。L2 Unknown Unicast や First Hop Security を運用中に変更すると、端末の再学習で通信が一時的に止まることがあります。');
  {
    const hl = (t) => ({ text: t, options: { bold: true, color: C.accent1 } });
    d.table(s, ['設定項目', '既定値', 'L2 BD(GW は外部)', 'L3 BD(GW は ACI)', '補足'], [
      ['L2 Unknown Unicast', 'Hardware Proxy', hl('Flood'), 'Hardware Proxy', '運用中の変更は通信断に注意'],
      ['ARP Flooding', '有効(4.2〜)', '有効', '有効', '無効にできるのは L3 BD のみ'],
      ['Unicast Routing', '有効', hl('無効'), '有効', 'L2 BD は IP を学習しない'],
      ['Limit IP Learning To Subnet', '有効', '有効', '有効', 'Enforce Subnet Check 有効時は変更不可'],
      ['Multi Destination Flooding', 'Flood in BD', 'Flood in BD', 'Flood in BD', '要件があれば Flood in Encapsulation'],
      ['L3 Unknown Multicast', 'Flood', 'Flood', 'Flood', '原則そのまま'],
      ['GARP based detection', '無効', '無効', '無効', '第1世代 Leaf が混在する場合は有効'],
    ], { x: MX, y: TOP, w: CW, colW: [2.75, 1.75, 1.9, 1.9, 3.833], fontSize: 13, rowH: 0.5 });
  }
  d.point(s, '迷ったら L3 BD は「すべて既定値」、L2 BD は「Flood + Unicast Routing 無効」と覚えておけば OK です');

  s = d.content('宛先が分からないときの BD の動き', 'Leaf は「ローカル → 既知のリモート → BD の設定」の順に転送先を決めます',
    'Flood のときは BD に割り当てられたマルチキャストアドレス(GIPo)宛てに、IS-IS が自動で作るループのない配信ツリー(FTAG)で配られます。Hardware Proxy のときは Spine の Anycast TEP 宛てに送り、Spine が COOP データベースで宛先 Leaf を調べます。出典:ウェビナー ステップアップ編 第2回。');
  d.stepsV(s, [
    { head: 'ローカル', body: '宛先が同じ Leaf にいる → そのポートへ転送' },
    { head: '既知のリモート', body: '宛先の Leaf を知っている → その Leaf の TEP 宛てに VXLAN で転送' },
    { head: 'L2 で不明', body: 'BD の L2 Unknown Unicast に従う(Flood / Hardware Proxy)' },
    { head: 'L3 で不明', body: 'BD サブネット内なら ARP Glean で探す。L3Out の経路ならボーダー Leaf へ。どれでもなければ破棄' },
  ], { x: MX, y: TOP, w: 7.2, h: 2.95, headW: 1.75, bodySize: 13, headSize: 14 });
  d.codeBox(s, [
    'spine# show coop internal info ip-db       ← Spine の住所録',
    'leaf# show endpoint ip 10.1.1.11           ← Leaf が学習した端末',
    'leaf# show isis internal mcast routes ftag ← FTAG ツリー',
  ].join('\n'), { x: MX, y: TOP + 3.08, w: 7.2, h: 1.02, label: '確認コマンド(例)', fontSize: 11 });
  d.cards(s, [
    { icon: 'FaRandom', head: 'Flood', body: 'BD 内の全 Leaf に配る。Spine が知らない端末(サイレントホスト)にも届く' },
    { icon: 'FaDatabase', head: 'Hardware Proxy', body: 'Spine に問い合わせて宛先 Leaf へ。COOP に無い宛先への L2 通信は破棄される' },
  ], { x: 8.05, y: TOP, w: 4.68, h: 4.1, cols: 1, gap: 0.2, iconSize: 0.48, headSize: 15, bodySize: 13.5 });
  d.point(s, 'Hardware Proxy では「Spine が知らない端末」宛ての L2 通信が届きません。サイレントホストがいる L2 BD は Flood にします');

  item('Subnet(BDのゲートウェイ)', 'BDにゲートウェイのIPアドレスを設定します。全Leafに同じゲートウェイが作られます', {
    gui: ['Bridge Domain', 'BD_Web', 'Subnets', 'Create Subnet'],
    icon: 'FaMapSigns',
    what: ['入力するのは「ゲートウェイのIP/マスク」(例:10.1.1.254/24)', '全Leafに同じGWが作られる(エニーキャストGW)', '1つのBDに複数のサブネットも設定できる', 'Scope で外部への広報やVRF間共有を決める'],
    rows: [
      ['Gateway IP', 'ゲートウェイのIP/マスク', '10.1.1.254/24'],
      ['Scope:Private to VRF', 'VRF内だけで使う(広報しない)', '既定'],
      ['Scope:Advertised Externally', 'L3Out経由で外部に広報', '外部と通信するBD'],
      ['Scope:Shared between VRFs', '他のVRFへ経路をリーク', '共有サービス時'],
      ['Primary IP Address', '複数サブネット時の優先アドレス', '(任意)'],
      ['Subnet Control', 'ND RA Prefix など特殊用途', '既定のまま'],
    ],
    colW: [2.85, 2.85, 1.83],
    point: '外部と通信したいBDは「Advertised Externally」+「BDにL3Outを関連付け」がセット。片方でも忘れると外部から届きません',
  });

  s = d.content('エニーキャストゲートウェイ(分散ゲートウェイ)', '全Leafが同じゲートウェイIP・MACを持つので、どのLeafでも最寄りでルーティングできます',
    'vMotion などで仮想マシンが別のLeafに移っても、ゲートウェイのIPとMACが同じなので、VM側のARPキャッシュを更新する必要がありません。');
  {
    const lx = [0.8, 3.2, 5.6];
    d.node(s, 'Spine', { kind: 'spine', x: 2.9, y: TOP + 0.05, w: 2.3, h: 0.55 });
    lx.forEach((x, i) => {
      d.line(s, 4.05, TOP + 0.6, x + 1.0, TOP + 1.2, { color: C.accent1, width: 1.75 });
      d.node(s, 'Leaf ' + (101 + i), { kind: 'leaf', x, y: TOP + 1.2, w: 2.0, h: 0.6 });
      d.tbox(s, 'GW 10.1.1.254\nMAC 00:22:BD:F8:19:FF', { x: x - 0.05, y: TOP + 1.9, w: 2.1, h: 0.62, fill: C.accent1, transparency: 82, color: C.text2, fontSize: 11, bold: true });
    });
    d.node(s, 'VM-A', { kind: 'server', x: 1.2, y: TOP + 3.15, w: 1.2, h: 0.55, sub: '10.1.1.11' });
    d.node(s, 'VM-A', { kind: 'ghost', x: 6.0, y: TOP + 3.15, w: 1.2, h: 0.55, sub: '移動後' });
    d.line(s, 1.8, TOP + 3.15, 1.8, TOP + 2.52, { color: C.accent3, width: 1.25 });
    d.line(s, 6.6, TOP + 3.15, 6.6, TOP + 2.52, { color: C.accent3, width: 1.25, dash: 'dash' });
    d.arrow(s, 2.5, TOP + 3.42, 5.9, TOP + 3.42, { color: C.accent2, width: 2.5, dash: 'dash' });
    d.text(s, 'vMotion などで移動', { x: 3.2, y: TOP + 3.5, w: 2.0, h: 0.35, fontSize: 12, bold: true, color: C.accent2, align: 'center' });
  }
  d.bullets(s, [
    { head: '全Leafに同じGW', text: 'BDが展開されたすべてのLeafに、同じIP・MACのゲートウェイが作られる' },
    { head: '最寄りでルーティング', text: 'サーバーが接続したLeafでそのままルーティング。遠回りしない' },
    { head: '移動に強い', text: 'VMが別のLeafへ移っても、GWの設定変更やARP更新は不要' },
    { head: '必要なLeafにだけ', text: 'そのBDのEPGが展開されたLeafにだけGWが作られる' },
  ], { x: 7.75, y: TOP + 0.05, w: 4.98, h: 3.9, fontSize: 15, paraSpaceAfter: 10 });
  d.point(s, 'サーバーのデフォルトゲートウェイには、BD Subnet で設定したIP(例:10.1.1.254)を指定します');

  s = d.content('Application Profile(AP)', 'EPGをまとめる「フォルダ」。アプリケーション単位で作るのが基本です',
    'APには通信制御の機能はありません。整理のための入れ物ですが、ヘルススコアや権限管理の単位としても役立ちます。');
  d.guiPath(s, ['Tenants', 'TN_Sample', 'Application Profiles', 'Create Application Profile'], { x: MX, y: TOP, w: CW, h: 0.46, fontSize: 13 });
  {
    const y0 = TOP + 0.6;
    d.box(s, { x: MX, y: y0, w: 4.2, h: 3.28, fill: C.background2 });
    d.iconCircle(s, 'FaFolderOpen', MX + 0.2, y0 + 0.18, 0.58, C.accent3);
    d.text(s, '役割', { x: MX + 0.92, y: y0 + 0.18, w: 3.1, h: 0.58, fontSize: 16, bold: true, color: C.text2, valign: 'middle' });
    d.bullets(s, ['EPGをまとめる入れ物(整理用)', 'アプリ単位で作る(例:WebShop)', '通信制御の機能は持たない', 'ヘルススコアをアプリ単位で確認できる'], { x: MX + 0.2, y: y0 + 0.9, w: 3.85, h: 2.3, fontSize: 14.5, paraSpaceAfter: 8 });
    const ex = [['AP_WebShop(ECサイト)', ['EPG_Web', 'EPG_App', 'EPG_DB']], ['AP_Common(共通基盤)', ['EPG_DNS', 'EPG_NTP', 'EPG_Backup']]];
    ex.forEach(([h, epgs], i) => {
      const x = 5.1 + i * 3.9;
      d.box(s, { x, y: y0, w: 3.63, h: 3.28, fill: C.accent3, transparency: 86, line: C.accent3 });
      d.text(s, h, { x: x + 0.2, y: y0 + 0.12, w: 3.3, h: 0.45, fontSize: 15, bold: true, color: C.text2, valign: 'middle' });
      epgs.forEach((e, j) => d.node(s, e, { kind: 'epg', x: x + 0.3, y: y0 + 0.75 + j * 0.8, w: 3.03, h: 0.62, fontSize: 14 }));
    });
  }
  d.point(s, 'ネットワーク中心の設計では「AP を1つ(例:AP_Default)作り、全EPGをその中に入れる」という作り方もよく使われます');

  item('EPG(Endpoint Group)', '同じポリシーを適用する端末(エンドポイント)のグループ。ACIのセキュリティの単位です', {
    gui: ['Tenants', 'TN_Sample', 'Application Profiles', 'AP_WebShop', 'Application EPGs', 'Create Application EPG'],
    icon: 'FaUsers', iconFill: C.accent2,
    what: ['EPG間の通信には Contract が必要', '必ず1つのBDに所属する', 'ドメインを関連付け、ポート(+VLAN)を割り当てて端末を所属させる', '同じEPG内の端末は既定で自由に通信できる'],
    rows: [
      ['Name', 'EPG名', 'EPG_Web'],
      ['Bridge Domain', '所属するBD', 'BD_Web'],
      ['Domains', '使うドメイン(物理 / VMM)', 'PHYS_DOM_Servers'],
      ['Static Ports', '端末をつなぐポートとVLAN', 'vPC 101-102 / vlan-101'],
      ['Intra EPG Isolation', 'EPG内の通信を禁止する', 'Unenforced(既定)'],
      ['Preferred Group Member', 'Preferred Group に参加', 'Exclude(既定)'],
      ['QoS Class', '通信の優先度', 'Unspecified(既定)'],
    ],
    colW: [2.55, 2.75, 2.28],
    point: 'EPGを作っただけでは端末は所属しません。「ドメインの関連付け」と「ポート(Static Port)の割り当て」が必要です',
  });

  s = d.content('EPGに端末を所属させる4つの方法', '物理サーバーなら Static Port、仮想マシンなら VMM ドメインが基本です',
    'Static Leaf はLeaf上のすべてのポートに、AAEP経由はそのAAEPを使うすべてのポートに、指定したVLANでEPGを展開します。');
  d.cards(s, [
    { icon: 'FaPlug', head: 'Static Port', body: ['Leafのポート(PC・vPC)+ VLANを指定', '物理サーバー接続で最も一般的', '例:vPC 101-102 の vlan-101 → EPG_Web'] },
    { icon: 'FaServer', head: 'Static Leaf / AAEP経由', body: ['Leaf全体、またはAAEPに属する全ポートへ一括展開', '同じVLANを多数のポートで使う場合に便利'] },
    { icon: 'FaCloud', head: 'VMMドメイン', body: ['vCenter等と連携し、ポートグループを自動作成', 'VLANもプールから自動割当', '仮想マシンの接続に使う'] },
    { icon: 'FaTags', head: '属性ベース(uSeg EPG)', body: ['IP・MAC・VM名などの属性で分類', '同じBD内で特定の端末だけ別ポリシーに', 'マイクロセグメンテーション用'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 4, layout: 'stack', iconSize: 0.7, headSize: 16, bodySize: 14 });
  d.point(s, 'まずは Static Port(ポート+VLAN)を理解すれば十分。物理サーバー接続の基本です');

  s = d.content('EPG・VLAN・BD・VRFの関係', 'ポートで受けたVLANを目印にEPGを判別し、EPG → BD → VRF の順に所属が決まります',
    'VLANスコープが Global(既定)の場合、1台のLeafで同じVLAN番号を別のEPGに使うことはできません。ポート単位で再利用したい場合は L2 Interface ポリシーで Port Local にします。');
  {
    const rows = [
      ['eth1/10', 'vlan-101', 'EPG_Web', 'BD_Web\n10.1.1.254/24'],
      ['eth1/11', 'vlan-102', 'EPG_App', 'BD_App\n10.1.2.254/24'],
    ];
    const cols = [[MX, 1.6, 'ポート', 'server'], [2.65, 1.6, 'VLAN(encap)', 'white'], [4.7, 1.8, 'EPG', 'epg'], [6.95, 2.0, 'BD', 'bd']];
    cols.forEach(([x, w, h]) => d.text(s, h, { x, y: TOP, w, h: 0.35, fontSize: 13, bold: true, color: C.accent3, align: 'center' }));
    rows.forEach((r, i) => {
      const y = TOP + 0.5 + i * 1.25;
      cols.forEach(([x, w, , k], j) => {
        d.node(s, r[j], { kind: k, x, y, w, h: 0.85, fontSize: 14 });
        if (j < 3) d.arrow(s, x + w + 0.03, y + 0.42, cols[j + 1][0] - 0.03, y + 0.42, { color: C.accent3, width: 1.75 });
      });
      d.arrow(s, 8.98, y + 0.42, 9.55, TOP + 1.5, { color: C.accent3, width: 1.75 });
    });
    d.node(s, 'VRF_Prod', { kind: 'vrf', x: 9.6, y: TOP + 1.05, w: 1.8, h: 0.9, fontSize: 15 });
    d.box(s, { x: MX, y: TOP + 3.0, w: CW, h: 0.95, fill: C.background2 });
    d.iconCircle(s, 'FaLightbulb', MX + 0.18, TOP + 3.18, 0.58, C.accent2, 'n');
    d.text(s, [{ text: 'VLANは「入口の目印」:', options: { bold: true, color: C.text2 } }, { text: 'Leafはポート+VLANの組み合わせでEPGを判断します。ファブリック内部はVXLANで運ぶので、VLAN番号はそのLeafの入口でだけ意味を持ちます' }], { x: MX + 0.95, y: TOP + 3.0, w: CW - 1.15, h: 0.95, fontSize: 14, valign: 'middle' });
  }
  d.point(s, '同じEPGでもポートごとに違うVLANを使えますが、分かりやすさのため「1 EPG = 1 VLAN」にそろえるのが一般的です');

  s = d.content('Static Port の設定項目', 'EPGにポートを割り当てるときは「どこに・どのVLANで・どのモードで」を指定します',
    'Access(802.1P)は、タグなし通信を扱うポートで、同じポートに Trunk の EPG も載せたい場合などに使われます。細かな動作はバージョンのドキュメントで確認してください。');
  d.guiPath(s, ['EPG_Web', 'Static Ports', 'Deploy Static EPG on PC, VPC, or Interface'], { x: MX, y: TOP, w: CW, h: 0.46, fontSize: 13 });
  d.table(s, ['項目', '意味', '設定例'], [
    ['Path Type', 'ポート / ポートチャネル / vPC', 'Virtual Port Channel'],
    ['Path', '対象ポート(PC・vPCはポリシーグループ名)', '101-102 / IPG_vPC_Server01'],
    ['Port Encap', 'このポートで使うVLAN', 'vlan-101'],
    ['Deployment Immediacy', '反映タイミング(Immediate=即時 / On Demand=通信時)', 'Immediate'],
    ['Mode', 'VLANタグの扱い(下表)', 'Trunk'],
  ], { x: MX, y: TOP + 0.6, w: 6.6, colW: [2.0, 2.65, 1.95], fontSize: 13, rowH: 0.5 });
  d.table(s, ['Mode', '動作と用途'], [
    ['Trunk', 'VLANタグ付きで送受信。1ポートに複数のEPGを載せられる(仮想化ホストなど)'],
    ['Access (Untagged)', 'タグなしで送受信。1ポート1EPGの物理サーバーなど'],
    ['Access (802.1P)', 'タグなし通信を扱うネイティブVLAN的な用途(Trunk と併用する場合など)'],
  ], { x: 7.45, y: TOP + 0.6, w: 5.28, colW: [1.75, 3.53], fontSize: 13, rowH: 0.62 });
  d.point(s, 'ESXiなど複数のVLANを使うサーバーは Trunk、1つのVLANだけを使う物理サーバーは Access(Untagged)が基本です');

  s = d.content('uSeg EPG と ESG(Endpoint Security Group)', 'EPGよりも柔軟にセキュリティのグループを作る2つの方法',
    'ESGはAPIC 5.0以降の機能です。ESGとEPGの間でContractを結ぶことはできない点に注意してください(ESG同士でContractを結びます)。');
  d.compare(s,
    { head: 'uSeg EPG(マイクロEPG)', color: C.accent2, icon: 'FaTags', items: [
      'IP・MAC・VM名・OSなどの「属性」で端末を分類する特別なEPG',
      'BDに所属する(通常のEPGと同じ)',
      '例:同じBD内で「VM名に test を含むVM」だけを隔離',
      '物理サーバーにはIP/MAC属性、VMにはVM属性も使える',
    ] },
    { head: 'ESG(Endpoint Security Group)', color: C.accent1, icon: 'FaVectorSquare', items: [
      'VRF単位でセキュリティグループを定義(BDの枠に縛られない)',
      'セレクター(EPG・IPサブネット・タグ等)で端末を選ぶ',
      'ESG同士の通信をContractで制御',
      '6.1(4)ではL3Outの通信の分類にも対応',
    ] },
    { x: MX, y: TOP, w: CW, h: 3.95, fontSize: 15, psa: 10 });
  d.point(s, 'まずは EPG + Contract で設計。「ネットワーク(BD)の構成とセキュリティを分けて考えたい」ときに ESG を検討します');

  item('Contract(コントラクト)', 'EPG(ESG)間の通信を許可するルール。Provider と Consumer の間に結びます', {
    gui: ['Tenants', 'TN_Sample', 'Contracts', 'Standard', 'Create Contract'],
    icon: 'FaFileContract', iconFill: C.accent5,
    what: ['構成:Contract → Subject → Filter → Entry', 'Provider(提供する側)と Consumer(利用する側)を指定', 'Scope で効く範囲を決める', '戻りの通信は既定で自動許可'],
    rows: [
      ['Name', 'Contract名', 'CON_Web-App'],
      ['Scope', '有効な範囲', 'VRF(既定)'],
      ['QoS Class', '通信の優先度', 'Unspecified'],
      ['Subjects', '中身(Filterをまとめる)', 'SUB_TCP8080'],
      ['Subject:Filters', '許可するプロトコル・ポート', 'FLT_TCP8080'],
      ['Subject:Apply Both Directions', '逆方向にも適用', '有効(既定)'],
      ['Subject:Reverse Filter Ports', '戻りのポートを入れ替えて許可', '有効(既定)'],
    ],
    colW: [3.0, 2.65, 1.93],
    point: 'Contractを作っただけでは通信できません。EPG側で「Provided Contracts」「Consumed Contracts」に追加して初めて有効になります',
  });

  s = d.content('Contractの構造', 'Contract → Subject → Filter → Entry の入れ子で「何を許可するか」を表します',
    'Filterはテナント内で再利用できます。例えば FLT_HTTPS を作っておけば、複数のContractで使い回せます。');
  {
    const lv = [
      ['Contract', 'CON_Web-App', 'Scope:VRF', C.accent5, 0],
      ['Subject', 'SUB_TCP8080', '双方向に適用 ✓ / 逆ポート許可 ✓ / Action:Permit', C.accent2, 1],
      ['Filter', 'FLT_TCP8080', '再利用できる部品', C.accent1, 2],
      ['Entry', 'tcp_8080', 'EtherType:IP / Protocol:tcp / 宛先ポート:8080', C.accent3, 3],
    ];
    lv.forEach(([k, n, desc, col, i]) => {
      const x = MX + i * 0.6, y = TOP + i * 0.98, w = 7.4 - i * 0.6;
      d.box(s, { x, y, w, h: 0.85, fill: col, transparency: 80, line: col });
      d.tbox(s, k, { x: x + 0.15, y: y + 0.17, w: 1.3, h: 0.5, fill: col, color: i === 1 ? C.text1 : C.background1, bold: true, fontSize: 14 });
      d.text(s, [{ text: n, options: { bold: true, color: C.text2, fontSize: 15, breakLine: true } }, { text: desc, options: { fontSize: 12, color: C.text1 } }], { x: x + 1.6, y: y + 0.05, w: w - 1.75, h: 0.75, valign: 'middle' });
    });
  }
  d.bullets(s, [
    { head: 'Contract', text: '通信ルールの“表紙”。EPGに provide / consume させる単位' },
    { head: 'Subject', text: 'Filterの束。双方向適用やサービスグラフもここで指定' },
    { head: 'Filter', text: '許可するプロトコル・ポートの部品。複数Contractで再利用可' },
    { head: 'Entry', text: 'Filterの中の1行。EtherType・プロトコル・ポート番号' },
  ], { x: 8.35, y: TOP + 0.05, w: 4.38, h: 3.9, fontSize: 14.5, paraSpaceAfter: 10 });
  d.point(s, '「Apply Both Directions」と「Reverse Filter Ports」が有効(既定)なら、戻りの通信を別に許可する必要はありません');

  s = d.content('Provider と Consumer', 'サービスを「提供する側」が Provider、「使う側」が Consumer です',
    'Contract は向きを持ちます。Consumer → Provider 方向の通信(例:Webから APの8080番ポートへ)が許可され、戻りの通信は Subject の既定設定で許可されます。');
  {
    const rows = [
      ['EPG_Web', 'CON_Web-App', 'EPG_App', 'tcp/8080'],
      ['EPG_App', 'CON_App-DB', 'EPG_DB', 'tcp/3306'],
      ['EXT_All(外部)', 'CON_Ext-Web', 'EPG_Web', 'tcp/80・443'],
    ];
    d.text(s, 'Consumer(使う側)', { x: MX, y: TOP, w: 2.4, h: 0.35, fontSize: 13, bold: true, color: C.accent3, align: 'center' });
    d.text(s, 'Contract', { x: 3.6, y: TOP, w: 2.6, h: 0.35, fontSize: 13, bold: true, color: C.accent3, align: 'center' });
    d.text(s, 'Provider(提供する側)', { x: 7.4, y: TOP, w: 2.4, h: 0.35, fontSize: 13, bold: true, color: C.accent3, align: 'center' });
    rows.forEach(([c, k, p, port], i) => {
      const y = TOP + 0.45 + i * 1.12;
      d.node(s, c, { kind: i === 2 ? 'l3out' : 'epg', x: MX, y, w: 2.4, h: 0.8, fontSize: 14 });
      d.tbox(s, [{ text: k, options: { bold: true, fontSize: 13, breakLine: true } }, { text: port, options: { fontSize: 11 } }], { x: 3.6, y: y + 0.05, w: 2.6, h: 0.7, fill: C.accent5, transparency: 82, color: C.accent5, line: C.accent5 });
      d.node(s, p, { kind: 'epg', x: 7.4, y, w: 2.4, h: 0.8, fontSize: 14 });
      d.arrow(s, MX + 2.42, y + 0.4, 3.58, y + 0.4, { color: C.accent5, width: 2 });
      d.arrow(s, 6.22, y + 0.4, 7.38, y + 0.4, { color: C.accent5, width: 2 });
    });
  }
  d.bullets(s, [
    { head: 'Provider', text: 'サービスを提供する側(サーバー側)' },
    { head: 'Consumer', text: '接続を開始する側(クライアント側)' },
    { head: '両方になれる', text: 'EPG_App は Web に対して Provider、DB に対して Consumer' },
    { head: '使い回せる', text: '1つのContractを複数のEPGで provide / consume できる' },
  ], { x: 10.1, y: TOP + 0.05, w: 2.63, h: 3.9, fontSize: 13.5, paraSpaceAfter: 8 });
  d.point(s, '迷ったら「誰が誰に接続しにいくか」を考えます。接続しにいく側が Consumer、待ち受ける側が Provider です');

  s = d.content('Contract Scope(効く範囲)', 'Scope は「どの範囲の EPG 同士で、この Contract を使えるか」を決めます',
    'common テナントに作った Contract を別テナント間で使う場合など、テナントをまたぐときは Scope を Global にします。');
  d.table(s, ['Scope', '有効な範囲', '使いどころ'], [
    ['Application Profile', '同じAP内のEPG同士だけ', 'アプリ単位で厳密に分けたいとき'],
    [{ text: 'VRF(既定)', options: { bold: true, color: C.accent1 } }, '同じVRF内のEPG同士', '通常はこれでOK'],
    ['Tenant', '同じテナント内(VRFをまたいでもよい)', 'テナント内のVRF間通信(共有サービス)'],
    ['Global', 'テナントをまたいで利用できる', 'common の共通サービスを複数テナントで使う'],
  ], { x: MX, y: TOP, w: CW, colW: [2.8, 4.4, 4.933], fontSize: 15, rowH: 0.58 });
  d.box(s, { x: MX, y: TOP + 3.25, w: CW, h: 0.7, fill: C.background2 });
  d.text(s, [{ text: '注意:', options: { bold: true, color: C.accent5 } }, { text: 'VRFをまたぐ通信は、Contract の Scope に加えて、サブネットの「Shared between VRFs」設定(経路リーク)も必要です' }], { x: MX + 0.25, y: TOP + 3.25, w: CW - 0.5, h: 0.7, fontSize: 14, valign: 'middle' });
  d.point(s, '最初は既定の「VRF」のままで十分。VRFやテナントをまたぐ通信が必要になったときに見直します');

  s = d.content('Filter と Entry の設定例', 'よく使う通信は、名前を見れば中身が分かる Filter として用意しておくと便利です',
    'Stateful を有効にすると、TCPの戻り通信をACKフラグ付きのものに限定できます。通常は無効のままでも、Reverse Filter Ports で戻り通信は許可されます。');
  d.guiPath(s, ['Tenants', 'TN_Sample', 'Contracts', 'Filters', 'Create Filter'], { x: MX, y: TOP, w: CW, h: 0.46, fontSize: 13 });
  d.table(s, ['Filter名', 'Entry名', 'EtherType', 'IP Protocol', '宛先ポート(From〜To)', '用途'], [
    ['FLT_HTTP', 'tcp_80', 'IP', 'tcp', '80 〜 80', 'Web(HTTP)'],
    ['FLT_HTTPS', 'tcp_443', 'IP', 'tcp', '443 〜 443', 'Web(HTTPS)'],
    ['FLT_TCP8080', 'tcp_8080', 'IP', 'tcp', '8080 〜 8080', 'APサーバー'],
    ['FLT_MySQL', 'tcp_3306', 'IP', 'tcp', '3306 〜 3306', 'DBサーバー'],
    ['FLT_ICMP', 'icmp', 'IP', 'icmp', '—', 'Ping(疎通確認)'],
    ['default(common)', 'default', 'Unspecified', '—', '—', { text: 'すべて許可(検証用)', options: { color: C.accent5, bold: true } }],
  ], { x: MX, y: TOP + 0.6, w: CW, colW: [2.3, 1.7, 1.6, 1.6, 2.6, 2.333], fontSize: 13.5, rowH: 0.46 });
  d.point(s, 'common の「default」フィルターは全通信を許可します。検証では便利ですが、本番では必要なポートだけに絞りましょう');

  s = d.content('通信制御の便利機能', 'Contract の数が増えすぎたときや、特殊な制御をしたいときに使います',
    'vzAny は VRF 内の全EPGを1つの集合として扱う仕組みです。例えば「VRF内の全EPGが共通のDNSサーバーを使う」場合に、Contract を1つで済ませられます。');
  d.cards(s, [
    { icon: 'FaCubes', head: 'vzAny', body: 'VRF内のすべてのEPGを表す特別な集合。共通サービス(DNS・NTPなど)への通信を一括で許可できる' },
    { icon: 'FaUsers', head: 'Preferred Group', body: 'グループに参加させたEPG同士は、Contractなしで自由に通信できる。移行時などに便利' },
    { icon: 'FaHandPaper', head: 'Deny アクション', body: 'Subject・Filterで「拒否」を指定し、特定の通信だけを明示的に止める(優先度に注意)' },
    { icon: 'FaUserShield', head: 'Intra EPG Isolation / Contract', body: '同じEPG内の通信を禁止したり、EPG内でも特定の通信だけ許可したりする' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 2, gap: 0.3, bodySize: 15 });
  d.point(s, 'まずは通常の Contract を確実に使えるように。便利機能は「Contractが多すぎて管理しきれない」ときの選択肢です');

  s = d.content('Contract のルール優先度と Policy CAM', 'Contract は Leaf 上で優先度つきのルール(zoning-rule)になり、Policy CAM という有限の領域を使います',
    '出典:ACI Success Community ウェビナー(基礎から学ぶ 第4回・ステップアップ編 第4回)。Deny の優先度は Subject/Filter 側で default・highest(7)・medium(13)・lowest(17)から選べます。Taboo Contract(EPG に付ける拒否ルール)も通常の許可より優先されます。');
  d.table(s, ['組み合わせ', 'ルール名(zoning-rule)', '優先度'], [
    ['EPG ↔ EPG', 'fully_qual', '7'],
    ['EPG ↔ vzAny', 'src_any_filter / any_dst_filter', '13 / 14'],
    ['vzAny ↔ vzAny', 'any_any_filter', '17'],
    [{ text: '暗黙の拒否', options: { bold: true, color: C.accent5 } }, 'any_any_any(implicit deny)', '21'],
  ], { x: MX, y: TOP, w: 6.3, colW: [1.9, 3.3, 1.1], fontSize: 13, rowH: 0.48 });
  d.bullets(s, [
    { head: '数字が小さいほど優先', text: '具体的な EPG 同士のルールが一番強い' },
    { head: '同じ優先度なら', text: 'Deny が Permit に勝つ' },
    { head: 'Permit 同士なら', text: 'ポート番号まで指定したルールが優先' },
  ], { x: MX, y: TOP + 2.55, w: 6.3, h: 1.55, fontSize: 13.5, paraSpaceAfter: 6 });
  d.cards(s, [
    { icon: 'FaHdd', head: 'Policy CAM とは', body: '各 Leaf の Contract 用メモリ。上限があり、Operations > Capacity Dashboard で消費量を確認できる' },
    { icon: 'FaCompressAlt', head: '節約のコツ', body: ['共通サービスは vzAny でまとめる', '-FX 以降はポート範囲も 1 エントリ', 'Enable Policy Compression(統計は取れなくなる)'] },
    { icon: 'FaSlidersH', head: '上限を変える', body: 'Forwarding Scale Profile(High Policy など)。変更には Leaf の再起動が必要' },
  ], { x: 7.2, y: TOP, w: 5.53, h: 4.1, cols: 1, gap: 0.15, iconSize: 0.4, headSize: 14, bodySize: 12.5, pad: 0.14 });
  d.point(s, '確認は Leaf の show zoning-rule。同じ Contract でも EPG の組み合わせごとに Policy CAM を消費します');

  s = d.content('通信制御の設計パターン', '「ネットワーク中心」で始めて「アプリケーション中心」へ。既定で全許可にしたい場合の方法も押さえておきます',
    '出典:ウェビナー ステップアップ編 第4回(Application Policy)。Unenforced の VRF では Service Graph(PBR)や QoS など Contract に紐づく機能が使えない点に注意します。');
  d.compare(s,
    { head: 'ネットワーク中心(移行向け)', icon: 'FaExchangeAlt', items: [
      '1 VLAN = 1 BD = 1 Subnet = 1 EPG',
      'Contract は使わない、または vzAny で一括許可',
      '既存ネットワークをそのまま移行しやすい',
    ] },
    { head: 'アプリケーション中心(新規向け)', color: C.accent1, icon: 'FaRocket', items: [
      '1 つの BD に役割ごとの複数 EPG',
      'Contract で必要な通信だけ許可',
      'ACI のセキュリティを最大限に活かせる',
    ] },
    { x: MX, y: TOP, w: CW, h: 2.3, fontSize: 14, psa: 6 });
  d.text(s, '既定で「全許可」にしたいときの3つの方法', { x: MX, y: TOP + 2.45, w: CW, h: 0.35, fontSize: 14, bold: true, color: C.text2 });
  d.cards(s, [
    { num: 1, head: 'VRF を Unenforced', body: 'VRF 内は Contract 不要。PBR・QoS などは使えない' },
    { num: 2, head: 'Preferred Group', body: 'Include にした EPG 同士は自由に通信。Exclude の EPG は Contract が必要' },
    { num: 3, head: 'vzAny + 全許可 Contract', body: 'vzAny で Provide / Consume。Enforced のまま例外を作れる' },
  ], { x: MX, y: TOP + 2.85, w: CW, h: 1.25, cols: 3, gap: 0.25, iconSize: 0.38, headSize: 14, bodySize: 12.5, pad: 0.12 });
  d.point(s, '移行時は「ネットワーク中心 + vzAny / Preferred Group」で動かし、落ち着いてから EPG と Contract を細かくしていきます');

  s = d.content('VRF・テナントをまたぐ通信(共有サービス)', '別の VRF にあるサービス(DNS など)を使うには、経路リーク(Route Leaking)と Contract を組み合わせます',
    '出典:Cisco Community ACI How To「VRF 間通信(Route Leaking)の設定方法」。IP アドレスが VRF 間で重複していると経路リークできません。ポリシー(zoning-rule)は Consumer 側の VRF に入るので、確認は Consumer 側 Leaf で show ip route vrf <テナント:VRF> と show zoning-rule を見ます。');
  {
    const bx = (x, t, sub) => {
      d.box(s, { x, y: TOP, w: 4.4, h: 1.55, fill: C.accent1, transparency: 88 });
      d.text(s, t, { x: x + 0.15, y: TOP + 0.06, w: 4.1, h: 0.32, fontSize: 13, bold: true, color: C.accent1 });
      d.text(s, sub, { x: x + 0.15, y: TOP + 0.36, w: 4.1, h: 0.28, fontSize: 11, color: C.accent3 });
    };
    bx(MX, 'Consumer 側:TN_A / VRF_A', 'BD サブネット 10.1.1.254/24(Shared)');
    bx(8.33, 'Provider 側:TN_Shared / VRF_Shared', 'EPG サブネット 10.9.9.254/24(Shared)');
    d.node(s, 'EPG_Client', { kind: 'epg', x: MX + 1.0, y: TOP + 0.75, w: 2.4, h: 0.62, fontSize: 14 });
    d.node(s, 'EPG_DNS', { kind: 'epg', x: 9.33, y: TOP + 0.75, w: 2.4, h: 0.62, fontSize: 14 });
    d.tbox(s, 'CON_DNS(Scope:Global)', { x: 5.3, y: TOP + 0.4, w: 2.73, h: 0.5, fill: C.accent5, transparency: 82, color: C.accent5, line: C.accent5, bold: true, fontSize: 12 });
    d.arrow(s, MX + 3.42, TOP + 1.06, 9.31, TOP + 1.06, { color: C.accent5, width: 2.25 });
    d.text(s, 'consume → ← provide', { x: 5.3, y: TOP + 1.12, w: 2.73, h: 0.3, fontSize: 11, color: C.accent5, align: 'center', bold: true });
  }
  d.flowH(s, [
    { head: 'Provider のサブネット', body: 'EPG(推奨)または BD のサブネットで Shared between VRFs をチェック' },
    { head: 'Consumer のサブネット', body: 'BD(または EPG)のサブネットで Shared between VRFs をチェック' },
    { head: 'Contract を作る', body: 'Provider 側テナント(または common)に作成。Scope は Tenant / Global' },
    { head: 'Export して使う', body: '別テナントなら Export Contract → Consumer 側で Consumed Contract Interface' },
  ], { x: MX, y: TOP + 1.75, w: CW, h: 2.35, gap: 0.32, headSize: 14, bodySize: 12.5, headH: 0.62, numSize: 0.42 });
  d.point(s, '「サブネットの Shared 設定 × 2」と「Scope を広げた Contract」の3つがそろって、初めて VRF 間で通信できます');

  s = d.content('ポリシー設計の応用パターン', 'よく使われる6つの構成パターン。どれも「EPG・Contract・Scope・経路」の組み合わせでできています',
    '出典:Cisco Community ACI How To「ACI のポリシー設計パターン」、ウェビナー ステップアップ編 第2回。日本では common テナントに VRF・BD・L3Out を集約し、ユーザーテナントには EPG と Contract だけを置く構成がよく使われます。');
  d.cards(s, [
    { icon: 'FaCubes', head: 'アプリ間通信', body: '同じ VRF 内の EPG 同士。Contract の Scope は VRF 以上' },
    { icon: 'FaBuilding', head: 'テナント間通信', body: 'Provider の Contract を Export。Scope は Global、サブネットは Shared' },
    { icon: 'FaLink', head: '共通サービス', body: 'common の EPG(DNS・NTP など)を Global Scope の Contract で全テナントへ' },
    { icon: 'FaRoute', head: 'トランジットルーティング', body: 'L3Out 間で外部経路を中継。Export Route Control Subnet と External EPG 間の Contract' },
    { icon: 'FaLayerGroup', head: 'common の VRF / BD', body: 'ネットワークは common に集約し、各テナントは EPG と Contract だけを管理' },
    { icon: 'FaDoorOpen', head: 'Shared L3Out', body: '1 つの L3Out を複数の VRF・テナントで共有(Shared Route Control / Shared Security Import)' },
  ], { x: MX, y: TOP, w: CW, h: 4.1, cols: 3, gap: 0.22, iconSize: 0.45, headSize: 14.5, bodySize: 13 });
  d.point(s, '最初は「アプリ間通信」だけで十分。テナントや VRF をまたぐ構成は、必要になったときにこのパターンから選びます');

  item('L3Out(外部ルーテッドネットワーク)', 'ACIと外部ルーターをルーティングでつなぐ設定。ボーダーLeafで動作します', {
    gui: ['Tenants', 'TN_Sample', 'Networking', 'L3Outs', 'Create L3Out(ウィザード)'],
    icon: 'FaDoorOpen', iconFill: C.accent6,
    what: ['OSPF・BGP・EIGRP・スタティックに対応', 'どのLeaf・どのポートで外部と接続するかを定義', '外部ネットワークは External EPG で表す', 'L3 ドメインを関連付ける'],
    rows: [
      ['Name', 'L3Out名', 'L3O_Core'],
      ['VRF', '所属するVRF', 'VRF_Prod'],
      ['L3 Domain', '使用するL3ドメイン', 'L3_DOM_External'],
      ['Routing Protocol', '経路交換のプロトコル', 'OSPF(Area 0.0.0.0)'],
      ['Node Profile', 'ボーダーLeafとRouter ID', 'Leaf103:10.255.0.103'],
      ['Interface Profile', 'IFの種類・IP・MTU', 'Routed / 172.16.0.1/30'],
      ['External EPG', '外部ネットワークの定義', 'EXT_All(0.0.0.0/0)'],
    ],
    colW: [2.2, 2.55, 2.83],
    point: 'L3Outで学んだ経路をファブリック全体に配るには、BGPルートリフレクタ(ファブリック側の設定)が必要です',
  }, 'L3Outウィザードは「Identity」「Nodes and Interfaces」「Protocols」「External EPG」の順に進みます。手順は資料③で解説します。');

  s = d.content('L3Outの構成図', 'ボーダーLeafが外部ルーターと経路を交換し、External EPG と内部EPGの通信を Contract で許可します',
    'BDのサブネットを外部に広報するには、Subnet の Scope「Advertised Externally」と、BD への L3Out の関連付けが必要です。');
  {
    d.box(s, { x: MX, y: TOP, w: 7.4, h: 3.95, fill: C.accent4, transparency: 84 });
    d.text(s, 'ACIファブリック(TN_Sample / VRF_Prod)', { x: MX + 0.15, y: TOP + 0.08, w: 6, h: 0.35, fontSize: 13, bold: true, color: C.accent1 });
    d.node(s, 'EPG_Web', { kind: 'epg', x: MX + 0.3, y: TOP + 0.7, w: 2.1, h: 0.75, sub: 'BD_Web 10.1.1.0/24' });
    d.tbox(s, 'Advertised\nExternally', { x: MX + 0.3, y: TOP + 1.55, w: 2.1, h: 0.6, fill: C.background1, color: C.accent1, fontSize: 11, bold: true, line: C.accent1 });
    d.box(s, { x: MX + 3.0, y: TOP + 0.6, w: 4.15, h: 2.15, fill: C.accent6, transparency: 86, line: C.accent6 });
    d.text(s, 'L3Out:L3O_Core', { x: MX + 3.15, y: TOP + 0.65, w: 3.8, h: 0.35, fontSize: 13, bold: true, color: C.accent6 });
    d.node(s, 'Leaf 103', { kind: 'leaf', x: MX + 3.2, y: TOP + 1.1, w: 1.7, h: 0.6, sub: 'RID 10.255.0.103', subSize: 9 });
    d.node(s, 'Leaf 104', { kind: 'leaf', x: MX + 3.2, y: TOP + 1.95, w: 1.7, h: 0.6, sub: 'RID 10.255.0.104', subSize: 9 });
    d.node(s, 'External EPG', { kind: 'l3out', x: MX + 5.1, y: TOP + 1.1, w: 1.9, h: 1.45, sub: 'EXT_All\n0.0.0.0/0' });
    d.tbox(s, 'Contract:CON_Ext-Web(Ext = Consumer / Web = Provider)', { x: MX + 0.3, y: TOP + 3.05, w: 6.85, h: 0.5, fill: C.accent5, transparency: 82, color: C.accent5, fontSize: 12, bold: true });
    d.node(s, '外部ルーター', { kind: 'router', x: 9.3, y: TOP + 1.25, w: 2.0, h: 1.1, sub: 'OSPF Area 0', fontSize: 15 });
    d.arrow(s, MX + 4.92, TOP + 1.4, 9.28, TOP + 1.55, { color: C.accent6, width: 2.25, begin: 'triangle' });
    d.arrow(s, MX + 4.92, TOP + 2.25, 9.28, TOP + 2.05, { color: C.accent6, width: 2.25, begin: 'triangle' });
    d.text(s, '172.16.0.0/30', { x: 8.05, y: TOP + 1.1, w: 1.3, h: 0.3, fontSize: 10, color: C.accent3 });
    d.text(s, '172.16.0.4/30', { x: 8.05, y: TOP + 2.2, w: 1.3, h: 0.3, fontSize: 10, color: C.accent3 });
    d.text(s, '→ 広報:10.1.1.0/24\n← 受信:外部の経路', { x: 9.1, y: TOP + 2.6, w: 3.5, h: 0.8, fontSize: 13, bold: true, color: C.accent6 });
  }
  d.point(s, '外部通信に必要な3点セット:①BD Subnet を Advertised Externally ②BD に L3Out を関連付け ③External EPG と Contract');

  s = d.content('L3Out インターフェースの種類', '外部ルーターとの接続方法に合わせて3種類から選びます',
    'L3OutのインターフェースのMTUは既定で inherit(9000)です。対向ルーターが1500などの場合は合わせて設定します。');
  d.table(s, ['種類', '内容', '使いどころ'], [
    ['Routed Interface', 'Leafの物理ポートに直接IPアドレスを設定', '1ポート=1接続のシンプルな構成'],
    ['Routed Sub-Interface', 'VLANタグ付きのサブインターフェースにIPを設定', '1本の物理リンクで複数VRF・複数ルーターと接続'],
    ['SVI', 'VLANインターフェースにIPを設定(PC・vPCも利用可)', 'vPCで外部機器と冗長接続する場合など'],
  ], { x: MX, y: TOP, w: CW, colW: [2.7, 4.9, 4.533], fontSize: 15, rowH: 0.56 });
  d.cards(s, [
    { icon: 'FaExclamationTriangle', head: 'MTU を合わせる', body: 'ACIの既定は9000。対向と違うとOSPFのネイバーが張れない', iconFill: C.accent5 },
    { icon: 'FaKey', head: '認証もそろえる', body: 'OSPF・BGPの認証(6.1では鍵ローテーションも可)を対向と一致させる' },
    { icon: 'FaClipboardList', head: 'IPは/30か/31', body: '例:172.16.0.1/30(Leaf)↔ 172.16.0.2/30(ルーター)' },
  ], { x: MX, y: TOP + 2.75, w: CW, h: 1.2, cols: 3, bodySize: 13.5, headSize: 15, iconSize: 0.42, pad: 0.13 });
  d.point(s, 'OSPFのネイバーが張れない原因の定番は「MTU不一致」と「エリア番号・エリアタイプの不一致」です');

  item('L3Out:BGP で接続する場合の設定項目', 'OSPF の代わりに BGP を使う場合は、ピアごとに「BGP Peer Connectivity Profile」を作ります', {
    gui: ['L3Out', 'Logical Node Profiles', '(Node)', 'Logical Interface Profiles', '(IF)', 'BGP Peer Connectivity Profile'],
    icon: 'FaRoute', iconFill: C.accent6,
    what: ['インターフェースのIPでピアを張る場合は Logical Interface Profile の下に作る', 'Loopback 同士でピアを張る場合は Node Profile の下に作り、ピアへの静的経路も設定する', 'ファブリックの AS は BGP ルートリフレクタで設定した AS 番号'],
    rows: [
      ['Peer Address', '対向ルーターの IP', '172.16.0.2'],
      ['Remote Autonomous System Number', '対向の AS 番号', '65100'],
      ['Local-AS Number', '対向に見せる AS(任意)', '(既定はファブリックの AS)'],
      ['eBGP Multihop TTL', 'Loopback 間なら 2 以上', '1(直結時)'],
      ['BGP Controls', 'Send Community など', '(必要に応じて)'],
      ['Password', 'MD5 認証', '(別管理)'],
      ['Peer Controls', 'BFD の有効化など', '(任意)'],
    ],
    point: '確認は Leaf で show bgp ipv4 unicast summary vrf TN_Sample:VRF_Prod。State が Established ならピア確立です',
  }, 'Cisco コミュニティの「ACI 外部 L3 接続の簡易設定(BGP)」では、Loopback ピアリング時に Node Profile へ対向 Loopback への静的経路を設定する例が紹介されています。');

  s = d.content('External EPG のサブネットと Scope', '同じ「サブネット」でも、チェックする Scope によって意味がまったく違います',
    '0.0.0.0/0 は「すべての宛先」を意味します。External Subnets for External EPG で 0.0.0.0/0 を指定すると、外部から来るすべての通信がこの External EPG に分類されます。');
  d.table(s, ['Scope(チェック項目)', '意味', '種類'], [
    [{ text: 'External Subnets for the External EPG', options: { bold: true, color: C.accent1 } }, 'この範囲から来た通信をこの External EPG に分類する', 'セキュリティ'],
    ['Export Route Control Subnet', 'この経路を外部へ広報する(経路の制御)', '経路制御'],
    ['Import Route Control Subnet', '外部から受け取る経路を制御する(Import制御有効時)', '経路制御'],
    ['Shared Route Control Subnet', 'この経路を他のVRFへリークする', 'VRF間共有'],
    ['Shared Security Import Subnet', '他のVRFでもこの範囲を分類に使う', 'VRF間共有'],
  ], { x: MX, y: TOP, w: CW, colW: [4.0, 6.0, 2.133], fontSize: 14.5, rowH: 0.62 });
  d.point(s, '最初は「0.0.0.0/0 + External Subnets for the External EPG」= 外部全体を1つのグループにする、から始めましょう');

  s = d.content('L2接続:EPG延伸 と L2Out', '既存のL2ネットワーク(旧スイッチ)とVLANでつなぐ方法は2つあります',
    'ACIのLeafはSTPに参加しませんが、BPDUは同じEPG(VLAN)内で転送されます。既存網との接続ではMCPやBPDU関連の設定を確認しましょう。');
  d.compare(s,
    { head: 'EPG延伸(Static Port)', color: C.accent1, icon: 'FaPlug', items: [
      '既存L2スイッチとのトランクポートに、EPGのVLANを載せる',
      '既存セグメント = EPG として扱える',
      '移行時に最もよく使われる方法',
      '設定は通常のEPGのStatic Portと同じ',
    ] },
    { head: 'L2Out(外部ブリッジ)', icon: 'FaDoorOpen', items: [
      '外部のL2ネットワークを「External EPG(L2)」として扱う',
      'BDを外部に延伸し、Contractで通信を制御',
      'L2ドメインを使用する',
      '外部をACI内のEPGと区別して管理したい場合に',
    ] },
    { x: MX, y: TOP, w: CW, h: 3.95, fontSize: 15.5, psa: 11 });
  d.point(s, '既存網との接続ではループに注意。MCP(ループ検知)や BPDU Guard などのインターフェースポリシーを確認しましょう');

  // ---------------- 02 アクセスポリシー ----------------
  d.section('02', 'アクセスポリシー', 'Fabric > Access Policies で設定する「物理側」の部品を1つずつ見ていきます');

  s = d.content('アクセスポリシーの全体像', '6つの部品を矢印の順に参照し合い、最後にテナント側のEPG・L3Outとつながります',
    '矢印は「参照する」向きです。スイッチプロファイルがIFプロファイルを、IFプロファイルがポリシーグループを…と順に参照しています。');
  {
    const chain = [
      ['スイッチ\nプロファイル', 'どのLeaf?', 'Interfaces/Switches'],
      ['IF\nプロファイル', 'どのポート?', 'Interfaces > Leaf Interfaces'],
      ['IFポリシー\nグループ', 'どんな設定?', 'Interfaces > Leaf Interfaces'],
      ['AAEP', 'どのドメイン?', 'Policies > Global'],
      ['ドメイン', 'どのVLAN範囲?', 'Physical and External Domains'],
      ['VLANプール', 'VLAN番号', 'Pools > VLAN'],
    ];
    const bw = 1.75, gap = (CW - bw * 6) / 5;
    chain.forEach(([h, q, g], i) => {
      const x = MX + i * (bw + gap);
      d.node(s, h, { kind: i < 3 ? 'white' : 'spine', x, y: TOP + 0.2, w: bw, h: 1.0, fontSize: 14 });
      d.text(s, q, { x, y: TOP + 1.28, w: bw, h: 0.35, fontSize: 13, bold: true, color: C.accent1, align: 'center' });
      d.text(s, g, { x, y: TOP + 1.62, w: bw, h: 0.5, fontSize: 10, color: C.accent3, align: 'center' });
      if (i < 5) d.arrow(s, x + bw + 0.04, TOP + 0.7, x + bw + gap - 0.04, TOP + 0.7, { color: C.text2, width: 2 });
    });
    const px = MX + 2 * (bw + gap);
    d.node(s, 'IFポリシー(個別設定)', { kind: 'soft', x: px - 0.45, y: TOP + 2.45, w: bw + 0.9, h: 0.8, sub: 'Link・CDP・LLDP・LACP など', subSize: 10 });
    d.arrow(s, px + bw / 2, TOP + 2.13, px + bw / 2, TOP + 2.43, { color: C.text2, width: 1.75 });
    d.node(s, 'vPC保護グループ', { kind: 'soft', x: MX - 0.05, y: TOP + 2.45, w: bw + 0.4, h: 0.75, sub: 'vPCペアの定義', subSize: 10 });
    const dx = MX + 4 * (bw + gap);
    d.node(s, 'EPG / L3Out', { kind: 'epg', x: dx - 0.25, y: TOP + 2.45, w: bw + 0.5, h: 0.75, sub: 'テナント側から参照', subSize: 10 });
    d.arrow(s, dx + bw / 2, TOP + 2.43, dx + bw / 2, TOP + 2.13, { color: C.accent2, width: 2.25 });
    d.box(s, { x: MX, y: TOP + 3.4, w: CW, h: 0.55, fill: C.background2 });
    d.text(s, 'GUIの場所はすべて Fabric > Access Policies 配下(上の小さな文字はその下の階層)', { x: MX + 0.2, y: TOP + 3.4, w: CW - 0.4, h: 0.55, fontSize: 13, color: C.text2, valign: 'middle' });
  }
  d.point(s, '作るときは右から(VLANプール → ドメイン → AAEP → ポリシー → ポリシーグループ → プロファイル)が迷わない順番です');

  item('VLANプール(VLAN Pool)', '使ってよいVLAN番号の範囲を定義します。すべての始まりです', {
    gui: ['Fabric', 'Access Policies', 'Pools', 'VLAN', 'Create VLAN Pool'],
    icon: 'FaListOl', iconFill: C.text2,
    what: ['Static:ユーザーがVLANを手動で指定(物理サーバー・L3Out)', 'Dynamic:APICが自動で割り当て(VMM)', '用途ごとにプールを分けると管理しやすい', 'ドメインに関連付けて使う'],
    rows: [
      ['Name', 'プール名', 'VLP_Phys_Static'],
      ['Allocation Mode', 'Static / Dynamic', 'Static Allocation'],
      ['Encap Blocks:Range', '使用するVLANの範囲', 'vlan-100 〜 vlan-199'],
      ['Encap Blocks:Allocation Mode', 'ブロック単位の割当方式', 'Inherit(既定)'],
      ['Encap Blocks:Role', 'VLANの用途', 'External(既定)'],
    ],
    colW: [2.95, 2.5, 2.13],
    point: 'プール名に用途と割当方式を入れておくと(例:VLP_Phys_Static、VLP_VMM_Dynamic)後で迷いません',
  }, '同じVLANの範囲を複数のプールで重複させると、思わぬ競合の原因になります。範囲はプールごとに分けるのが基本です。');

  item('ドメイン(Domain)', 'VLANプールを束ね、テナント側(EPG・L3Out)とアクセスポリシー側をつなぐ「橋」です', {
    gui: ['Fabric', 'Access Policies', 'Physical and External Domains'],
    icon: 'FaLink', iconFill: C.accent2,
    what: ['EPGは「どのドメインを使うか」を指定して初めてポートで使える', '用途ごとに種類がある', 'VLANプールとAAEPを関連付ける'],
    header: ['種類', '用途', '設定例'],
    rows: [
      ['Physical Domain', '物理サーバー・L2接続のEPG用', 'PHYS_DOM_Servers'],
      ['L3 Domain(External Routed)', 'L3Out用', 'L3_DOM_External'],
      ['L2 Domain(External Bridged)', 'L2Out用', '(必要時)'],
      ['VMM Domain', 'vCenter等との連携用(Virtual Networking メニュー)', 'VMM_vCenter01'],
      ['関連付け:VLAN Pool', '使うVLANの範囲', 'VLP_Phys_Static'],
      ['関連付け:AAEP', 'どのポート群で使うか', 'AAEP_Servers'],
    ],
    colW: [2.85, 2.9, 1.83],
    point: 'EPGにポートを割り当てたのに Fault が出るときは、まず「EPGにドメインが関連付いているか」を確認しましょう',
  });

  item('AAEP(Attachable Access Entity Profile)', 'ドメインとインターフェース設定(ポリシーグループ)をつなぐ部品です', {
    gui: ['Fabric', 'Access Policies', 'Policies', 'Global', 'Attachable Access Entity Profiles'],
    icon: 'FaPlug', iconFill: C.text2,
    what: ['「このポート群では、このドメイン(=VLAN範囲)を使える」を表す', '1つのAAEPに複数のドメインを関連付けられる', 'ポリシーグループから参照される', '名前が長いので「AEP」とも呼ばれる'],
    rows: [
      ['Name', 'AAEP名', 'AAEP_Servers'],
      ['Domains', '関連付けるドメイン', 'PHYS_DOM_Servers'],
      ['Enable Infrastructure VLAN', 'Infra VLAN を流すか', '無効(通常)'],
      ['Application EPGs', 'AAEPの全ポートにEPGを一括展開', '(任意)'],
    ],
    colW: [2.8, 2.85, 1.93],
    point: 'AAEPは「サーバー用」「L3Out用」「VMM用」など、接続する機器の種類ごとに分けると分かりやすくなります',
  });

  s = d.content('インターフェースポリシー(個別の設定)', 'ポートの細かい設定を、1つずつ「部品」として作っておきます',
    'CDPの既定ポリシーは無効、LLDPの既定ポリシーは有効です。サーバー側の設定に合わせて明示的なポリシーを作っておくと安心です。');
  d.guiPath(s, ['Fabric', 'Access Policies', 'Policies', 'Interface'], { x: MX, y: TOP, w: CW, h: 0.46, fontSize: 13 });
  d.table(s, ['ポリシー', '設定内容', '作成例(名前:内容)'], [
    ['Link Level', '速度・オートネゴシエーション・FEC', 'LL_25G:25Gbps / LL_10G:10Gbps'],
    ['CDP Interface', 'CDP の有効・無効(既定は無効)', 'CDP_Enable:Enabled'],
    ['LLDP Interface', 'LLDP の送受信(既定は有効)', 'LLDP_Enable:Tx/Rx Enabled'],
    ['Port Channel', 'LACP Active / Passive / Static On / MAC Pinning', 'LACP_Active:LACP Active'],
    ['MCP Interface', 'ループ検知(MCP)の有効・無効', 'MCP_Enable:Enabled'],
    ['Spanning Tree Interface', 'BPDU Filter / BPDU Guard', 'BPDU_Guard:Guard有効'],
    ['L2 Interface', 'VLANスコープ(Global / Port Local)', 'L2_Global:Global'],
  ], { x: MX, y: TOP + 0.6, w: CW, colW: [2.8, 4.6, 4.733], fontSize: 13.5, rowH: 0.44 });
  d.point(s, '「名前を見れば中身が分かる」ポリシーを最初に一式作っておくと、ポリシーグループで組み合わせるだけになります');

  s = d.content('インターフェースポリシーグループ', '個別ポリシーとAAEPをまとめた「ポートの設定セット」。接続方法に合わせて3種類あります',
    'PC/vPCのポリシーグループを別のポートで使い回すと、それらのポートが同じポートチャネルに束ねられてしまいます。サーバーごと(束ごと)に作りましょう。');
  d.guiPath(s, ['Fabric', 'Access Policies', 'Interfaces', 'Leaf Interfaces', 'Policy Groups'], { x: MX, y: TOP, w: CW, h: 0.46, fontSize: 13 });
  d.cards(s, [
    { icon: 'FaPlug', head: 'Leaf Access Port', body: ['単体ポート用', '同じ設定なら複数ポートで使い回しOK', '例:IPG_Access_Server'] },
    { icon: 'FaLink', head: 'PC Interface', body: ['1台のLeafでポートを束ねる', '束ごとに1つ作る', '例:IPG_PC_FW01'] },
    { icon: 'FaExchangeAlt', head: 'vPC Interface', body: ['2台のLeafにまたがって束ねる', '束(サーバー)ごとに1つ作る', '例:IPG_vPC_Server01'] },
  ], { x: MX, y: TOP + 0.6, w: 8.75, h: 3.25, cols: 3, layout: 'stack', iconSize: 0.55, headSize: 15, bodySize: 13.5, gap: 0.2 });
  d.box(s, { x: 9.55, y: TOP + 0.6, w: 3.18, h: 3.25, fill: C.text2 });
  d.text(s, '中身(vPCの例)', { x: 9.72, y: TOP + 0.72, w: 2.9, h: 0.35, fontSize: 14, bold: true, color: C.accent4 });
  d.bullets(s, ['Link Level:LL_25G', 'CDP:CDP_Enable', 'LLDP:LLDP_Enable', 'Port Channel:LACP_Active', 'MCP:MCP_Enable', 'AAEP:AAEP_Servers'], { x: 9.72, y: TOP + 1.15, w: 2.9, h: 2.6, fontSize: 13, color: C.background1, paraSpaceAfter: 6 });
  d.point(s, 'PC / vPC のポリシーグループは「1つの束につき1つ」。使い回すと別サーバーのポートが同じ束になってしまいます');

  s = d.content('インターフェースプロファイルとセレクター', '「どのポートに、どのポリシーグループを適用するか」を定義します',
    '6.x 系では「Fabric > Access Policies > Interface Configuration」から、プロファイルを意識せずにポート設定を行う簡易画面も使えます。仕組みを理解するために、まずは従来の方法で覚えるのがおすすめです。');
  d.guiPath(s, ['Fabric', 'Access Policies', 'Interfaces', 'Leaf Interfaces', 'Profiles'], { x: MX, y: TOP, w: CW, h: 0.46, fontSize: 13 });
  d.table(s, ['IFプロファイル', 'セレクター名', 'ポート', 'ポリシーグループ', '接続先'], [
    ['IFP_LF101-102', 'SEL_Server01', '1/10', 'IPG_vPC_Server01', 'サーバー01(vPC)'],
    ['IFP_LF101-102', 'SEL_Server02', '1/11', 'IPG_vPC_Server02', 'サーバー02(vPC)'],
    ['IFP_LF101-102', 'SEL_Access', '1/20-1/24', 'IPG_Access_Server', '単体接続サーバー'],
    ['IFP_LF103-104', 'SEL_L3Out', '1/48', 'IPG_Access_L3Out', '外部ルーター'],
  ], { x: MX, y: TOP + 0.6, w: CW, colW: [2.4, 2.2, 1.7, 3.0, 2.833], fontSize: 13.5, rowH: 0.44 });
  d.cards(s, [
    { icon: 'FaThList', head: 'IFプロファイル', body: 'セレクターをまとめる入れ物。Leaf(またはvPCペア)単位で作る' },
    { icon: 'FaFilter', head: 'インターフェースセレクター', body: 'ポート番号の範囲(例:1/10)とポリシーグループを結びつける' },
  ], { x: MX, y: TOP + 2.98, w: CW, h: 0.92, cols: 2, bodySize: 13.5, headSize: 14, iconSize: 0.38, pad: 0.12, gap: 0.3 });
  d.point(s, 'IFプロファイルはまだ「どのLeafか」を知りません。次のスイッチプロファイルで Leaf と結びつけて初めて有効になります');

  s = d.content('スイッチプロファイル と vPC保護グループ', 'IFプロファイルを「どのLeafに適用するか」を決め、vPCのペアを定義します',
    'vPCのピアリンクやキープアライブの配線は不要です。2台のLeafはファブリック(Spine経由)で状態を同期します。');
  d.guiPath(s, ['Fabric', 'Access Policies', 'Switches', 'Leaf Switches', 'Profiles'], { x: MX, y: TOP, w: CW, h: 0.46, fontSize: 13 });
  d.table(s, ['スイッチプロファイル', 'Leafセレクター', 'ノードID', 'IFプロファイル'], [
    ['SWP_LF101-102', 'LSEL_101-102', '101 〜 102', 'IFP_LF101-102'],
    ['SWP_LF103-104', 'LSEL_103-104', '103 〜 104', 'IFP_LF103-104'],
  ], { x: MX, y: TOP + 0.6, w: 7.1, colW: [2.1, 1.85, 1.35, 1.8], fontSize: 13.5, rowH: 0.5 });
  d.box(s, { x: 7.95, y: TOP + 0.6, w: 4.78, h: 3.25, fill: C.background2 });
  d.text(s, 'vPC保護グループ(Explicit Protection Group)', { x: 8.1, y: TOP + 0.7, w: 4.5, h: 0.6, fontSize: 14, bold: true, color: C.text2 });
  d.text(s, 'Policies > Switch > Virtual Port Channel default', { x: 8.1, y: TOP + 1.28, w: 4.5, h: 0.32, fontSize: 11, color: C.accent3 });
  d.table(s, ['項目', '設定例'], [['Name', 'VPC_101_102'], ['Logical Pair ID', '10'], ['Switch 1 / Switch 2', '101 / 102'], ['vPC Domain Policy', 'default']], { x: 8.1, y: TOP + 1.7, w: 4.48, colW: [2.2, 2.28], fontSize: 13, rowH: 0.45 });
  d.node(s, 'Leaf 101', { kind: 'leaf', x: MX + 0.4, y: TOP + 2.4, w: 1.7, h: 0.55 });
  d.node(s, 'Leaf 102', { kind: 'leaf', x: MX + 4.6, y: TOP + 2.4, w: 1.7, h: 0.55 });
  d.tbox(s, 'vPCペア(ID 10)', { x: MX + 2.3, y: TOP + 2.45, w: 2.1, h: 0.44, fill: C.accent2, color: C.text1, bold: true, fontSize: 12 });
  d.node(s, 'サーバー01', { kind: 'server', x: MX + 2.5, y: TOP + 3.3, w: 1.7, h: 0.55, sub: 'LACP' });
  d.line(s, MX + 1.25, TOP + 2.95, MX + 2.9, TOP + 3.3, { color: C.accent3, width: 1.75 });
  d.line(s, MX + 5.45, TOP + 2.95, MX + 3.8, TOP + 3.3, { color: C.accent3, width: 1.75 });
  d.point(s, 'プロファイルは「vPCペア単位」か「Leaf単位」のどちらかに統一すると、後から見たときに分かりやすくなります');

  s = d.content('アクセスポリシーを「一本の線」でつなぐ(具体例)', 'サーバー01を Leaf101-102 の eth1/10 に vPC で接続し、EPG_Web(vlan-101)に所属させる例',
    'テナント側のEPG_WebのStatic Portでは、パスとして IPG_vPC_Server01(vPCのポリシーグループ)を選び、VLANに vlan-101 を指定します。');
  {
    const chain = [
      ['SWP_LF101-102', 'Leaf 101-102'], ['IFP_LF101-102', 'eth1/10'], ['IPG_vPC_Server01', 'LACP・25G・LLDP'],
      ['AAEP_Servers', ''], ['PHYS_DOM_Servers', ''], ['VLP_Phys_Static', 'vlan-100〜199'],
    ];
    const lbl = ['スイッチプロファイル', 'IFプロファイル', 'ポリシーグループ', 'AAEP', 'ドメイン', 'VLANプール'];
    const bw = 1.8, gap = (CW - bw * 6) / 5;
    d.text(s, 'アクセスポリシー(物理)', { x: MX, y: TOP, w: 5, h: 0.35, fontSize: 14, bold: true, color: C.text2 });
    chain.forEach(([n, sub], i) => {
      const x = MX + i * (bw + gap);
      d.text(s, lbl[i], { x, y: TOP + 0.4, w: bw, h: 0.3, fontSize: 11, color: C.accent3, align: 'center' });
      d.node(s, n, { kind: i < 3 ? 'white' : 'spine', x, y: TOP + 0.72, w: bw, h: 0.85, sub: sub || undefined, fontSize: 12, subSize: 10 });
      if (i < 5) d.arrow(s, x + bw + 0.03, TOP + 1.15, x + bw + gap - 0.03, TOP + 1.15, { color: C.text2, width: 1.75 });
    });
    d.box(s, { x: MX, y: TOP + 2.25, w: CW, h: 1.7, fill: C.accent1, transparency: 88 });
    d.text(s, 'テナント(論理)', { x: MX + 0.15, y: TOP + 2.3, w: 4, h: 0.35, fontSize: 14, bold: true, color: C.accent1 });
    d.node(s, 'EPG_Web', { kind: 'epg', x: MX + 3.3, y: TOP + 2.75, w: 2.4, h: 0.85, sub: 'BD_Web / VRF_Prod', fontSize: 15 });
    const px = MX + 2 * (bw + gap) + bw / 2, dx = MX + 4 * (bw + gap) + bw / 2;
    d.arrow(s, MX + 4.5, TOP + 2.73, px, TOP + 1.6, { color: C.accent2, width: 2.25 });
    d.text(s, 'Static Port:IPG_vPC_Server01 / vlan-101', { x: MX + 0.15, y: TOP + 3.62, w: 4.8, h: 0.3, fontSize: 11, bold: true, color: C.accent2 });
    d.arrow(s, MX + 5.72, TOP + 3.17, dx, TOP + 1.6, { color: C.accent2, width: 2.25 });
    d.text(s, 'Domain:PHYS_DOM_Servers', { x: 8.0, y: TOP + 3.3, w: 3.5, h: 0.3, fontSize: 11, bold: true, color: C.accent2 });
  }
  d.point(s, 'vlan-101 は VLP_Phys_Static(100〜199)の範囲内なので使える。範囲外だと Fault になります');

  s = d.content('その他のアクセスポリシー(グローバル設定など)', 'ファブリック全体のアクセスポートに関わる共通設定です',
    'MCP(Mis-Cabling Protocol)は、ACIのLeafが自分で送ったパケットを受け取ることでループを検知する仕組みです。グローバル設定とインターフェース設定の両方で有効にします。');
  d.cards(s, [
    { icon: 'FaSyncAlt', head: 'MCP Instance Policy', body: 'ループ検知(MCP)をファブリック全体で有効にする。キーを設定し、検知時の動作を決める' },
    { icon: 'FaPowerOff', head: 'Error Disabled Recovery', body: 'ループ検知などで止まったポートを、一定時間後に自動で復旧させる' },
    { icon: 'FaFlag', head: 'QoS Class', body: '通信の優先度クラス(Level1〜6)の設定。音声などを優先したい場合に使う' },
    { icon: 'FaWrench', head: 'Interface Configuration', body: '6.x の簡易設定画面。ポートを選んでポリシーグループを割り当てるだけで設定できる' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 2, gap: 0.3, bodySize: 15 });
  d.point(s, 'ループ対策として「MCPのグローバル有効化+インターフェースでの有効化」は初期構築時に入れておきたい設定です');

  // ---------------- 03 ファブリック・管理系 ----------------
  d.section('03', 'ファブリック・管理系の項目', 'ファブリック全体の共通設定と、管理・運用のための設定');

  s = d.content('ファブリック全体の設定と GUI の場所', 'どこにあるか分かりにくい設定を一覧にしておきます',
    'NTPは Date and Time ポリシーを Pod Policy Group に入れ、Pod Profile(default)に関連付けることで有効になります。');
  d.table(s, ['設定', '内容', 'GUIの場所'], [
    ['BGPルートリフレクタ', 'AS番号と、RRになるSpine', 'System > System Settings > BGP Route Reflector'],
    ['タイムゾーン', '表示する時刻のタイムゾーン', 'System > System Settings > Date and Time'],
    ['NTP', 'NTPサーバー(Date and Time ポリシー)', 'Fabric > Fabric Policies > Policies > Pod > Date and Time'],
    ['Pod Policy Group', 'Podのポリシー(NTP・SNMP等)の束', 'Fabric > Fabric Policies > Pods > Policy Groups'],
    ['DNS', 'DNSサーバーとドメイン名', 'Fabric > Fabric Policies > Policies > Global > DNS Profiles'],
    ['SNMP', 'コミュニティ・トラップ送信先', 'Fabric > Fabric Policies > Policies > Pod > SNMP'],
    ['Syslog', 'Syslogサーバー(送信先グループ)', 'Admin > External Data Collectors > Monitoring Destinations'],
    ['推奨システム設定', 'Enforce Subnet Check など', 'System > System Settings > Fabric-Wide Settings 等'],
  ], { x: MX, y: TOP, w: CW, colW: [2.4, 3.9, 5.833], fontSize: 13, rowH: 0.43 });
  d.point(s, 'NTP・DNS・BGPルートリフレクタは、テナント設定の前(初期構築時)に入れておく基本設定です(手順は資料③)');

  item('BGPルートリフレクタ', 'L3Outで学んだ外部の経路を、ファブリック内の全Leafに配るための設定です', {
    gui: ['System', 'System Settings', 'BGP Route Reflector'],
    icon: 'FaRoute', iconFill: C.text2,
    what: ['ファブリック内部では MP-BGP で外部経路を配る', 'Spine がルートリフレクタ(RR)になる', 'L3Outを使うなら必須', 'AS番号は外部とのBGPでも使われる'],
    rows: [
      ['Autonomous System Number', 'ファブリックのAS番号', '65001'],
      ['Route Reflector Nodes', 'RRになるSpine(Pod単位)', 'Pod1:201, 202'],
      ['External Route Reflector Nodes', 'Multi-Pod 等で使うRR', '(Multi-Pod時)'],
    ],
    colW: [3.05, 2.6, 1.93],
    point: 'これを設定しないと、ボーダーLeafで学んだ外部経路が他のLeafに配られず、外部と通信できません',
  }, 'RRにするSpineは冗長化のため2台以上を指定します。AS番号はプライベートAS(64512〜65534など)を使うのが一般的です。');

  s = d.content('時刻・DNS・監視の設定項目', '運用に欠かせない「縁の下」の設定です',
    'Syslogの送信元として、OOB管理ネットワークを使うのが一般的です(送信先グループの設定で管理EPGを指定)。');
  d.table(s, ['項目', '設定内容', '設定例'], [
    ['NTPサーバー', 'Date and Time ポリシーに追加(優先サーバーを指定)', '192.168.100.1(Preferred)/ .2'],
    ['NTP 管理EPG', 'NTPと通信する管理経路', 'default(Out-of-Band)'],
    ['タイムゾーン', '表示用のタイムゾーン', 'Asia/Tokyo'],
    ['DNSサーバー', 'DNS Profile に追加', '192.168.100.53'],
    ['DNSドメイン', '検索ドメイン', 'example.local'],
    ['Syslog', '送信先サーバー・重要度・ポート', '192.168.100.10 / information / 514'],
    ['SNMP', 'コミュニティ・トラップ送信先', 'v2c:public-ro / 192.168.100.20'],
  ], { x: MX, y: TOP, w: CW, colW: [2.5, 5.0, 4.633], fontSize: 14, rowH: 0.5 });
  d.point(s, 'DNS Profile を有効にするには、mgmt テナントの OOB 側(VRF)に DNS ラベル「default」を設定します');

  item('mgmt テナント(管理アドレス)', 'スイッチやAPICの管理用IPアドレスと、管理アクセスの許可を設定します', {
    gui: ['Tenants', 'mgmt', 'Node Management Addresses', 'Static Node Management Addresses'],
    icon: 'FaUserCog', iconFill: C.text2,
    what: ['各ノード(Leaf・Spine・APIC)にOOBアドレスを設定', 'OOB Contract で、どの管理端末から何を許可するかを制御', '外部の管理端末は External Management Network Instance Profile で定義'],
    header: ['ノード', 'OOB アドレス', 'ゲートウェイ'],
    rows: [
      ['APIC 1〜3', '192.168.10.11〜13/24', '192.168.10.254'],
      ['Spine 201 / 202', '192.168.10.31 / 32 /24', '192.168.10.254'],
      ['Leaf 101 / 102', '192.168.10.41 / 42 /24', '192.168.10.254'],
      ['Leaf 103 / 104', '192.168.10.43 / 44 /24', '192.168.10.254'],
      ['OOB Contract', 'ssh / https / snmp を許可', 'CON_OOB_Mgmt'],
      ['許可する管理端末', 'External Mgmt Network', '192.168.100.0/24'],
    ],
    colW: [2.4, 3.0, 2.18],
    point: 'APICのOOBアドレスは初期セットアップで設定済み。スイッチのOOBアドレスはファブリック登録後にここで設定します',
  });

  s = d.content('AAA・RBAC(認証とアクセス権限)', '「誰が・どの範囲を・何をできるか」を管理します',
    'セキュリティドメインはテナントなどのオブジェクトに付けるタグのようなものです。ユーザーに「セキュリティドメイン+ロール」を割り当てて権限範囲を決めます。');
  d.cards(s, [
    { icon: 'FaUsers', head: 'ローカルユーザー', body: 'APICに直接ユーザーを作成。admin は初期セットアップで作られる' },
    { icon: 'FaKey', head: 'リモート認証', body: 'TACACS+・RADIUS・LDAP・SAML。6.1(4)では TACACS+ over TLS に対応' },
    { icon: 'FaTags', head: 'セキュリティドメイン', body: 'テナント単位などで管理範囲を区切る(例:TN_Sample だけ管理できる)' },
    { icon: 'FaUserShield', head: 'ロール(権限)', body: 'admin・tenant-admin・read-all など。読み取り専用 / 書き込みを細かく設定' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 2, gap: 0.3, bodySize: 15 });
  d.point(s, '本番では共有の admin アカウントではなく、個人ごとのアカウント(リモート認証)を使い、監査ログで追跡できるようにします');

  s = d.content('ファームウェア管理(アップグレード)', 'APIC → スイッチ の順に、グループ単位で計画的にアップグレードします',
    'アップグレード前には、APICのプレアップグレード検証や、Cisco の「APIC Pre-Upgrade Validator」の結果を確認するのが一般的です。');
  d.flowH(s, [
    { head: 'イメージ登録', body: 'Admin > Firmware > Images に APIC・スイッチのイメージを登録' },
    { head: '事前確認', body: 'Faultの解消、設定のバックアップ、互換性・推奨バージョンの確認' },
    { head: 'APIC', body: 'APICクラスタを先にアップグレード(1台ずつ順番に自動実行)' },
    { head: 'スイッチ', body: 'アップグレードグループ単位で実施(例:奇数ノード → 偶数ノード)' },
  ], { x: MX, y: TOP, w: CW, h: 2.25, headSize: 16, bodySize: 14 });
  d.cards(s, [
    { icon: 'FaLayerGroup', head: 'グループ分けが重要', body: 'vPCペアやSpineを同じグループに入れない。片系ずつ上げて通信を止めない' },
    { icon: 'FaSave', head: '必ずバックアップ', body: 'Config Export でバックアップを取ってから実施する' },
  ], { x: MX, y: TOP + 2.42, w: CW, h: 1.53, cols: 2, gap: 0.3, bodySize: 14.5 });
  d.point(s, 'アップグレードグループは「片方のスイッチが止まっても通信が続く」ように分けるのが鉄則です');

  s = d.content('バックアップと復元', '設定は APIC のデータベースにあります。定期的に外部へバックアップしておきましょう',
    'Config Export では暗号化(AES Encryption)を有効にしておくと、パスワードなどの秘密情報も含めてバックアップ・復元できます。');
  d.table(s, ['機能', '内容', 'GUIの場所'], [
    ['Config Export', '設定を外部サーバー(SCP / SFTP 等)に出力。スケジュール実行も可能', 'Admin > Import/Export > Export Policies > Configuration'],
    ['Snapshot', '設定のスナップショットをAPIC内に保存', '同上(Snapshot を有効化)/ Admin > Config Rollbacks'],
    ['Config Rollback', 'スナップショット時点の設定に戻す。差分も確認できる', 'Admin > Config Rollbacks'],
    ['Config Import', 'バックアップを取り込む(Merge / Replace)', 'Admin > Import/Export > Import Policies'],
    ['Remote Location', 'バックアップ先サーバーの情報', 'Admin > Import/Export > Remote Locations'],
  ], { x: MX, y: TOP, w: CW, colW: [2.3, 5.0, 4.833], fontSize: 13.5, rowH: 0.62 });
  d.point(s, '大きな変更の前にはスナップショット、定期的には外部サーバーへの Config Export。この2段構えが基本です');

  s = d.content('VMMドメインと L4-L7 サービスの主な項目', '仮想化連携とサービス挿入で使う代表的な設定項目です',
    'VMMドメインは「Virtual Networking」メニュー、L4-L7サービスはテナントの「Services」配下で設定します。');
  d.table(s, ['VMMドメイン(vCenter連携)', '内容'], [
    ['VMM Domain', 'ドメイン名(VDSの名前にもなる)'],
    ['VLAN Pool', 'Dynamic のVLANプール'],
    ['Credentials / Controller', 'vCenterのユーザー・IP・データセンター名'],
    ['AAEP', 'ESXiホストがつながるポートのAAEP'],
    ['vSwitch Policy', 'LACP・LLDP/CDP などVDS側の設定'],
    ['EPGの関連付け', 'Resolution / Deployment Immediacy'],
  ], { x: MX, y: TOP, w: 5.95, colW: [2.55, 3.4], fontSize: 13, rowH: 0.52 });
  d.table(s, ['L4-L7 サービス', '内容'], [
    ['L4-L7 Device', 'FW・LBなどのサービス機器の定義'],
    ['Service Graph Template', '機器をどの順に通すかのテンプレート'],
    ['Device Selection Policy', 'どのContractでどの機器を使うか'],
    ['PBR Policy', 'リダイレクト先(機器のIP・MAC)'],
    ['Service BD', 'サービス機器を接続するBD'],
  ], { x: 6.78, y: TOP, w: 5.95, colW: [2.65, 3.3], fontSize: 13, rowH: 0.52 });
  d.point(s, 'どちらも応用的な機能です。まずは物理ドメイン+Static Portでの構成をしっかり理解してから取り組みましょう');

  // ---------------- 04 まとめ ----------------
  d.section('04', '関係図とつまずきポイント', 'これまでの項目を1枚の図にまとめ、よくあるミスを確認します');

  s = d.content('全項目の関係図', '論理(テナント)と物理(アクセスポリシー)は、EPG → ドメイン と Static Port → ポリシーグループ でつながります',
    'この図を見ながら設定すると「どこから何を参照しているか」を見失いません。資料③の手順もこの図の順番に沿っています。');
  {
    d.box(s, { x: MX, y: TOP, w: 5.7, h: 4.95, fill: C.accent1, transparency: 88 });
    d.text(s, 'テナント(論理)', { x: MX + 0.15, y: TOP + 0.08, w: 4, h: 0.35, fontSize: 14, bold: true, color: C.accent1 });
    const L = MX + 0.2, R = MX + 3.5, NW = 2.0, NH = 0.6;
    const rows = { r1: TOP + 0.5, r2: TOP + 1.35, r3: TOP + 2.3, r4: TOP + 3.25, r5: TOP + 4.15 };
    d.node(s, 'Tenant', { kind: 'tenant', x: MX + 1.85, y: rows.r1, w: NW, h: NH });
    d.node(s, 'VRF', { kind: 'vrf', x: L, y: rows.r2, w: NW, h: NH });
    d.node(s, 'AP', { kind: 'soft', x: R, y: rows.r2, w: NW, h: NH });
    d.node(s, 'BD + Subnet', { kind: 'bd', x: L, y: rows.r3, w: NW, h: NH });
    d.node(s, 'EPG', { kind: 'epg', x: R, y: rows.r3, w: NW, h: NH });
    d.node(s, 'L3Out', { kind: 'l3out', x: L, y: rows.r4, w: NW, h: NH });
    d.node(s, 'Contract', { kind: 'contract', x: R, y: rows.r4, w: NW, h: NH });
    d.node(s, 'External EPG', { kind: 'l3out', x: L, y: rows.r5, w: NW, h: NH });
    const rel = (x1, y1, x2, y2, o) => d.arrow(s, x1, y1, x2, y2, Object.assign({ color: C.text2, width: 1.5 }, o));
    rel(L + 1.0, rows.r3, L + 1.0, rows.r2 + NH + 0.02);
    d.text(s, '所属', { x: L + 1.05, y: rows.r2 + NH + 0.02, w: 0.6, h: 0.3, fontSize: 10, color: C.text2 });
    rel(R - 0.02, rows.r3 + 0.3, L + NW + 0.02, rows.r3 + 0.3);
    d.text(s, '所属', { x: L + NW + 0.4, y: rows.r3 - 0.02, w: 0.6, h: 0.3, fontSize: 10, color: C.text2 });
    d.line(s, R + 1.0, rows.r2 + NH, R + 1.0, rows.r3, { color: C.accent3, width: 1.25 });
    rel(R + 1.0, rows.r4, R + 1.0, rows.r3 + NH + 0.02, { color: C.accent5 });
    d.text(s, 'provide /\nconsume', { x: R + 1.08, y: rows.r3 + NH + 0.02, w: 0.9, h: 0.35, fontSize: 9, color: C.accent5 });
    d.line(s, L + 1.0, rows.r4, L + 1.0, rows.r3 + NH, { color: C.accent6, width: 1.5, dash: 'dash' });
    d.text(s, '関連付け', { x: L + 1.05, y: rows.r3 + NH + 0.02, w: 0.9, h: 0.3, fontSize: 10, color: C.accent6 });
    d.line(s, L + 1.0, rows.r4 + NH, L + 1.0, rows.r5, { color: C.accent3, width: 1.25 });
    const ax = 7.03;
    d.box(s, { x: ax, y: TOP, w: 5.7, h: 4.95, fill: C.text2, transparency: 90 });
    d.text(s, 'アクセスポリシー(物理)', { x: ax + 0.15, y: TOP + 0.08, w: 4, h: 0.35, fontSize: 14, bold: true, color: C.text2 });
    const A = [['スイッチプロファイル', 0.5], ['IFプロファイル', 1.35], ['IFポリシーグループ', 2.2], ['AAEP', 3.05], ['ドメイン', 3.9]];
    A.forEach(([n, y], i) => {
      d.node(s, n, { kind: i < 3 ? 'white' : 'spine', x: ax + 1.35, y: TOP + y, w: 2.2, h: 0.55, fontSize: 13 });
      if (i < 4) d.arrow(s, ax + 2.45, TOP + y + 0.55, ax + 2.45, TOP + y + 0.83, { color: C.text2, width: 1.5 });
    });
    d.node(s, 'VLANプール', { kind: 'spine', x: ax + 3.8, y: TOP + 3.9, w: 1.7, h: 0.55, fontSize: 13 });
    d.arrow(s, ax + 3.57, TOP + 4.17, ax + 3.78, TOP + 4.17, { color: C.text2, width: 1.5 });
    d.node(s, 'IFポリシー', { kind: 'soft', x: ax + 3.8, y: TOP + 2.2, w: 1.7, h: 0.55, fontSize: 12 });
    d.arrow(s, ax + 3.57, TOP + 2.47, ax + 3.78, TOP + 2.47, { color: C.text2, width: 1.5 });
    // cross links (labels sit in the empty left strip of the access panel)
    d.arrow(s, R + NW + 0.02, rows.r3 + 0.15, ax + 1.33, TOP + 2.47, { color: C.accent2, width: 2.5, dash: 'dash' });
    d.text(s, 'Static Port\n(パス)', { x: ax + 0.08, y: TOP + 1.6, w: 1.2, h: 0.5, fontSize: 10, bold: true, color: C.accent2 });
    d.arrow(s, R + NW + 0.02, rows.r3 + 0.45, ax + 1.33, TOP + 4.12, { color: C.accent2, width: 2.5 });
    d.text(s, 'EPG →\nドメイン', { x: ax + 0.08, y: TOP + 3.05, w: 1.2, h: 0.5, fontSize: 10, bold: true, color: C.accent2 });
    d.arrow(s, L + NW + 0.02, rows.r4 + 0.55, ax + 1.33, TOP + 4.3, { color: C.accent6, width: 1.75, dash: 'dash' });
    d.text(s, 'L3Out →\nL3ドメイン', { x: ax + 0.08, y: TOP + 4.4, w: 1.2, h: 0.5, fontSize: 10, bold: true, color: C.accent6 });
  }

  s = d.content('よくあるつまずきポイント', '設定したのに通信できないときは、まずこの表の項目を確認しましょう',
    'F0467 は EPG のポート展開に失敗したときによく出る Fault です(invalid-vlan、invalid-path、encap-already-in-use など原因が表示されます)。');
  d.table(s, ['症状', 'よくある原因', '確認するところ'], [
    ['Static Port を設定したら Fault(F0467 など)', 'EPGにドメイン未関連付け / VLANがプール外', 'EPGのDomains・VLANプール・AAEP'],
    ['同じEPG内なのに通信できない', 'Static Port の VLAN やモードがサーバーと不一致', 'Port Encap・Mode(Trunk / Access)'],
    ['EPG間で通信できない', 'Contractがない / Provider と Consumer が逆', 'EPGの Provided・Consumed Contracts'],
    ['外部から内部に届かない', 'Subnet が Advertised Externally でない / BDにL3Out未関連付け', 'BD の Subnet Scope・Associated L3Outs'],
    ['内部から外部に出られない', 'External EPG のサブネット未設定 / Contractなし', 'External EPG(0.0.0.0/0)'],
    ['OSPFのネイバーが張れない', 'MTU不一致・エリア/認証の不一致', 'L3Out の IF MTU(既定 9000)'],
    ['L3Outの経路が他のLeafにない', 'BGPルートリフレクタ未設定', 'System Settings > BGP Route Reflector'],
    ['vPCが別サーバーと同じ束になる', 'PC/vPC ポリシーグループの使い回し', 'ポリシーグループを束ごとに作成'],
  ], { x: MX, y: TOP, w: CW, colW: [3.6, 4.4, 4.133], fontSize: 13, rowH: 0.56 });

  s = d.content('まとめ', 'この資料のポイントを5つに整理します');
  d.stepsV(s, [
    { head: 'テナント', body: 'Tenant → VRF → BD(+Subnet)→ AP → EPG の順に所属を決める' },
    { head: 'Contract', body: 'Contract → Subject → Filter → Entry。EPGで provide / consume して有効に' },
    { head: 'L3Out', body: 'Subnet の Advertised Externally・BDへの関連付け・External EPG + Contract の3点セット' },
    { head: 'アクセスポリシー', body: 'VLANプール → ドメイン → AAEP → ポリシーグループ → IF/スイッチプロファイル' },
    { head: 'ファブリック・管理', body: 'BGP RR・NTP・DNS・OOBアドレス・バックアップは初期構築で入れる' },
  ], { x: MX, y: TOP, w: CW, h: 4.95, headW: 2.6, bodySize: 16, headSize: 17 });

  d.end('次のステップ', [
    '資料③ 設定・作成の流れ:この資料の項目を、実際にどの順番で設定するかを解説',
    'パラメータシート(Excel):この資料の「設定例」をそのまま記入例として収録',
    '分からない項目が出てきたら、この資料②の該当ページに戻って確認',
  ]);

  await d.save('/home/claude/aci/out/ACI入門②_ACIの各項目.pptx');
  console.log('deck2 saved');
})().catch((e) => { console.error(e); process.exit(1); });
