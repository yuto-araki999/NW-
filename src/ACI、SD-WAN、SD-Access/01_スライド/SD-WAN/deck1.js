// Deck 1: SD-WANとは / 目的 / 構成要素 / 出来ること / 基本概念
const { makeDeck, MX, CW, TOP } = require('./lib');

(async () => {
  const d = await makeDeck({
    title: 'Cisco SD-WAN 入門① SD-WANとは・目的・構成要素・出来ること・基本概念',
    footer: 'Cisco SD-WAN 入門 ①  SD-WANとは・目的・構成要素・出来ること・基本概念  |  Catalyst SD-WAN 20.15',
  });
  const C = d.C;
  let s;

  // ---------------- 表紙・導入 ----------------
  d.title({
    kicker: 'Cisco SD-WAN 学習シリーズ 1 / 3',
    title: 'Cisco SD-WAN\n入門 ①',
    subtitle: 'SD-WANとは・目的・構成要素・\n出来ること・基本概念',
    meta: '対象バージョン:Catalyst SD-WAN 20.15 / IOS XE 17.15\n想定読者:SD-WANを初めて学ぶ方',
    notes: 'このシリーズは3つの資料で構成されています。本資料①では SD-WAN の全体像をつかむことを目的にしています。細かい設定値よりも「なぜ・何のために」を重視して読んでください。',
  });

  s = d.content('この資料で学ぶこと', 'SD-WANの全体像を「なぜ → 何で → 何ができて → どう考えるか」の順に押さえます',
    '最初から全部覚える必要はありません。用語が出てきたら最後の用語集に戻って確認しながら読み進めてください。');
  {
    const goals = [
      'SD-WANが「何のための仕組みか」を自分の言葉で説明できる',
      'Manager・Validator・Controller・WAN Edge の役割が分かる',
      'SD-WANで出来ること(代表的な機能)をイメージできる',
      'TLOC・Color・VPN・OMP など SD-WAN 特有の「考え方」が分かる',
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
      ['① SD-WANとは・目的・構成要素・出来ること・概念', '本資料:全体像をつかむ', true],
      ['② SD-WANの各機能・各項目', 'TLOC・VPN・OMP・BFD・ポリシー・Configuration Group などを1つずつ解説', false],
      ['③ 設定・構築の流れ', 'コントローラー初期設定 → Manager → エッジ登録 → Configuration Group → オンボーディング', false],
      ['付録 構築ラボと手順書', 'サンドボックスで一から構築して動かす', false],
    ];
    series.forEach(([h, b, cur], i) => {
      const y = TOP + 0.5 + i * 1.08;
      d.box(s, { x: rx, y, w: rw, h: 0.92, fill: cur ? C.accent1 : C.background2 });
      d.text(s, h, { x: rx + 0.2, y: y + 0.08, w: rw - 0.4, h: 0.38, fontSize: 14.5, bold: true, color: cur ? C.background1 : C.text2, valign: 'middle' });
      d.text(s, b, { x: rx + 0.2, y: y + 0.46, w: rw - 0.4, h: 0.42, fontSize: 12, color: cur ? C.background1 : C.accent3, valign: 'top' });
    });
  }

  d.agenda('目次', 'この資料は7つの章で構成されています', [
    { no: '01', title: 'WANのおさらい', desc: 'LANとWAN、回線の種類、従来型WANの課題' },
    { no: '02', title: 'SD-WANとは', desc: '一言でいうと? SDNとの関係、アンダーレイとオーバーレイ' },
    { no: '03', title: 'SD-WANの目的とメリット', desc: 'なぜSD-WANを使うのか ― 6つの目的と注意点' },
    { no: '04', title: 'Cisco SD-WANを構成する機器', desc: 'Manager・Validator・Controller・WAN Edge と4つのプレーン' },
    { no: '05', title: 'SD-WANで出来ること', desc: 'セグメンテーション・AAR・DIA・Cloud OnRamp・セキュリティなど' },
    { no: '06', title: 'SD-WANの基本概念', desc: 'System IP・TLOC・Color・VPN・OMP・BFD・ポリシー' },
    { no: '07', title: '用語集・まとめ', desc: '覚えておきたい用語 24 個と振り返り' },
  ]);

  // ---------------- 01 WANのおさらい ----------------
  d.section('01', 'WANのおさらい', 'SD-WANの前に、「WAN」とは何か・どんな課題があったのかを確認しよう');

  s = d.content('LANとWANの違い', 'LAN = 建物の中のネットワーク、WAN = 離れた拠点どうしをつなぐネットワーク',
    'WANは自分たちでケーブルを引けない遠い場所をつなぐので、通信事業者(キャリア)の回線を借りて使うのが基本です。');
  {
    const bw = 3.3, bh = 2.6, y = TOP + 0.35;
    [['本社', MX], ['支店A', MX + 8.8]].forEach(([n, x]) => {
      d.box(s, { x, y, w: bw, h: bh, fill: C.background2, line: C.accent4 });
      d.chip(s, 'LAN(' + n + ')', { x: x + 0.2, y: y + 0.15, w: 1.9, fill: C.accent1, color: C.background1 });
      d.node(s, 'ルーター', { kind: 'edge', x: x + bw / 2 - 0.75, y: y + 0.7, w: 1.5, h: 0.5 });
      d.node(s, 'スイッチ', { kind: 'soft', x: x + bw / 2 - 0.75, y: y + 1.35, w: 1.5, h: 0.45 });
      d.icon(s, 'FaDesktop', 'n', x + 0.55, y + 1.95, 0.42);
      d.icon(s, 'FaDesktop', 'n', x + 1.45, y + 1.95, 0.42);
      d.icon(s, 'FaServer', 'n', x + 2.35, y + 1.95, 0.42);
    });
    d.cloud(s, 'WAN\n(キャリアの回線)', { x: MX + 4.3, y: y + 0.35, w: 3.5, h: 1.7, fill: C.background1, fontSize: 15 });
    d.line(s, MX + bw, y + 0.95, MX + 4.4, y + 1.1, { color: C.accent1, width: 2.5 });
    d.line(s, MX + 7.7, y + 1.1, MX + 8.8, y + 0.95, { color: C.accent1, width: 2.5 });
    d.table(s, ['', 'LAN(Local Area Network)', 'WAN(Wide Area Network)'], [
      ['範囲', 'フロア・建物の中', '都市・国をまたぐ拠点間'],
      ['回線', '自分で配線(LANケーブル・Wi-Fi)', '通信事業者から借りる(月額料金)'],
      ['速度・コスト', '高速・安い(1G〜100Gbps)', '帯域のわりに高い。速くするほど高額'],
    ], { x: MX, y: 4.85, w: CW, colW: [2.0, 5.0, 5.133], fontSize: 13.5, rowH: 0.36 });
  }

  s = d.content('企業WANで使う回線の種類', '品質を保証する「閉域網」と、安くて速い「インターネット」に大きく分かれます',
    'IP-VPN は MPLS という技術で作られているので、現場では「MPLS 網」と呼ぶことも多いです。SD-WAN の資料でも MPLS という言葉がよく出てきます。');
  d.table(s, ['回線の種類', 'しくみ', '品質', 'コスト', '主な用途'], [
    ['専用線', '拠点間を1対1で占有', { text: '◎ 最も安定', options: { color: C.accent6, bold: true } }, '非常に高い', '基幹システム・データセンター間'],
    ['広域イーサネット', 'キャリア網をL2スイッチのように使う', '◎', '高い', 'データセンター・大規模拠点'],
    ['IP-VPN(MPLS)', 'キャリアの閉域IP網。拠点ごとにラベルで分離', '○ 帯域保証プランあり', 'やや高い', '多拠点の業務通信(従来WANの主役)'],
    ['インターネットVPN', 'インターネット上に IPsec の暗号トンネル', { text: '△ ベストエフォート', options: { color: C.accent5, bold: true } }, '安い', '小規模拠点・バックアップ'],
    ['モバイル(LTE/5G)', '携帯電話網で接続', '△ 場所・時間で変動', '安い〜中', '臨時拠点・バックアップ・店舗'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.3, 3.6, 2.2, 1.6, 2.433], fontSize: 13.5, rowH: 0.62 });
  d.point(s, 'SD-WAN は、これらの回線(特に MPLS とインターネット)を「混ぜて」「賢く使い分ける」ための仕組みです');

  s = d.content('閉域網とインターネット回線', 'それぞれに長所と短所があり、従来はどちらか一方に頼る構成が一般的でした',
    'ベストエフォート = 「できる限り頑張るけど保証はしない」という意味です。混雑する時間帯は遅くなることがあります。');
  d.compare(s,
    { head: '閉域網(IP-VPN / MPLS)', icon: 'FaLock', color: C.text2, items: [
      { head: '品質', text: '帯域・遅延が安定。帯域保証プランもある' },
      { head: 'セキュリティ', text: 'インターネットから分離された網' },
      { head: 'コスト', text: '帯域あたりの料金が高い。増速も高額' },
      { head: '開通', text: '申し込みから開通まで数週間〜数か月' },
      { head: 'クラウド', text: 'SaaS へは一度データセンターを経由' },
    ] },
    { head: 'インターネット回線', icon: 'FaGlobe', color: C.accent1, items: [
      { head: '品質', text: 'ベストエフォート。混雑で遅延・パケットロス' },
      { head: 'セキュリティ', text: 'そのままでは盗聴の危険 → 暗号化が必須' },
      { head: 'コスト', text: '安くて高速(1Gbps〜10Gbps)' },
      { head: '開通', text: '短期間で開通しやすい。LTE ならすぐ' },
      { head: 'クラウド', text: 'SaaS・IaaS へ直接つながる' },
    ] },
    { x: MX, y: TOP, w: CW, h: 4.05, fontSize: 14.5, psa: 7 });
  d.point(s, '「品質の閉域網」と「安さ・速さ・クラウド直結のインターネット」。両方の良いところを取りたい ― これが SD-WAN の出発点です');

  s = d.content('従来型の企業WAN構成', '全拠点を閉域網でつなぎ、インターネットへはデータセンター(本社)から出るのが一般的でした',
    'インターネット出口を1か所にまとめると、ファイアウォールやプロキシでまとめて守れるので、セキュリティ管理はしやすい構成です。');
  {
    const y0 = TOP + 0.1;
    d.box(s, { x: MX, y: y0, w: 4.3, h: 3.95, fill: C.background2 });
    d.chip(s, 'データセンター(本社)', { x: MX + 0.2, y: y0 + 0.15, w: 2.6, fill: C.text2, color: C.background1 });
    d.node(s, 'FW / Proxy', { kind: 'policy', x: MX + 0.4, y: y0 + 0.75, w: 1.6, h: 0.55 });
    d.node(s, 'WAN ルーター', { kind: 'edge', x: MX + 2.3, y: y0 + 1.9, w: 1.7, h: 0.55 });
    d.icon(s, 'FaServer', 'n', MX + 0.7, y0 + 2.0, 0.5);
    d.text(s, '業務サーバー', { x: MX + 0.3, y: y0 + 2.55, w: 1.5, h: 0.35, fontSize: 12, align: 'center' });
    d.line(s, MX + 1.2, y0 + 1.3, MX + 2.7, y0 + 1.9, { color: C.accent3, width: 1.5 });
    d.cloud(s, 'インターネット', { x: MX + 0.2, y: y0 + 3.05, w: 2.0, h: 0.85, fill: C.background1, fontSize: 12 });
    d.line(s, MX + 1.2, y0 + 1.3, MX + 1.2, y0 + 3.1, { color: C.accent5, width: 2 });
    d.cloud(s, 'IP-VPN(MPLS)', { x: 5.6, y: y0 + 1.25, w: 3.0, h: 1.55, fill: C.background1, fontSize: 15 });
    d.line(s, MX + 4.0, y0 + 2.17, 5.75, y0 + 2.05, { color: C.accent1, width: 2.5 });
    ['支店A', '支店B', '支店C', '支店D'].forEach((n, i) => {
      const y = y0 + i * 1.0;
      d.node(s, n, { kind: 'edge', x: 10.0, y: y + 0.15, w: 1.5, h: 0.55 });
      d.line(s, 8.45, y0 + 2.05, 10.0, y + 0.42, { color: C.accent1, width: 2 });
      d.icon(s, 'FaDesktop', 'n', 11.75, y + 0.2, 0.42);
    });
    d.text(s, '支店 → 業務サーバー:MPLS 経由\n支店 → インターネット:いったん本社へ(バックホール)', { x: 5.3, y: y0 + 3.0, w: 4.5, h: 0.95, fontSize: 13.5, color: C.accent5, bold: true });
  }
  d.point(s, '「ハブ(データセンター)& スポーク(支店)」が従来WANの基本形。インターネット通信も本社に集める点がポイントです');

  s = d.content('従来型WANの課題① クラウドシフト', '通信先が「社内のデータセンター」から「インターネット上のクラウド」に移りました',
    'Microsoft 365・Teams・Zoom・Salesforce などの SaaS は、ほとんどの通信がインターネット向けです。それを全部本社経由にすると、本社の回線と機器に負荷が集中します。');
  {
    const steps = [
      { head: '昔', body: ['業務サーバーは社内のデータセンター', 'インターネット通信は少しだけ', '→ ハブ&スポークで十分'] },
      { head: '今', body: ['メール・会議・ファイル共有が SaaS へ', '業務システムも IaaS(AWS・Azure)へ', '→ 通信の大半がインターネット向け'] },
      { head: '起きること', body: ['本社の FW・Proxy・回線が満杯', '遠回りで遅延が増え、Web会議が途切れる', '1か所が止まると全拠点が使えない'] },
    ];
    d.flowH(s, steps, { x: MX, y: TOP + 0.05, w: CW, h: 3.95, bodySize: 15, headSize: 17 });
  }
  d.point(s, '「インターネット通信をわざわざ本社に集めて、本社から出す」構成が、クラウド時代のボトルネックになりました');

  s = d.content('従来型WANの課題② コストと帯域', '閉域網は高価で増速しにくく、バックアップ回線は普段使われずに遊んでいます',
    'Active / Standby 構成では、予備回線は障害のときしか使いません。お金を払っているのに普段は帯域を活かせていない状態です。');
  d.cards(s, [
    { icon: 'FaMoneyBillWave', head: '閉域網が高い', body: '帯域あたりの単価が高く、拠点が増えるほど・速くするほど費用が膨らむ' },
    { icon: 'FaTachometerAlt', head: '帯域が足りない', body: 'Web会議・動画・大容量ファイルで、従来の契約帯域ではすぐに逼迫する' },
    { icon: 'FaPowerOff', head: '予備回線が遊んでいる', body: 'Active / Standby だとバックアップ回線は障害時しか使われない' },
    { icon: 'FaRandom', head: '使い分けができない', body: '「音声は品質の良い回線、動画は安い回線」のような柔軟な使い分けが難しい' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 2, gap: 0.3, iconFill: C.accent3 });
  d.point(s, '「複数の回線を同時に、アプリケーションに合わせて使い分けたい」というニーズが生まれました');

  s = d.content('従来型WANの課題③ 運用', '拠点ごとにルーターを1台ずつ設定し、状態も1台ずつ確認する必要がありました',
    '拠点が100を超えると、設定の変更だけで何日もかかります。設定のバラつきやミスも起きやすくなります。');
  d.cards(s, [
    { icon: 'FaTerminal', head: '1台ずつ CLI で設定', body: '同じ変更を全拠点のルーターに繰り返す。コピペミスや設定漏れが起きやすい' },
    { icon: 'FaClock', head: '拠点の開設に時間がかかる', body: '回線の開通待ち、技術者の現地派遣、機器のキッティングで数週間〜数か月' },
    { icon: 'FaEye', head: '品質が見えない', body: 'どの回線が遅いのか、どのアプリが帯域を使っているのかが分からない' },
    { icon: 'FaShieldAlt', head: 'セキュリティの穴', body: '拠点ごとにFWやVPNを個別に設定。ポリシーを統一しにくい' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 2, gap: 0.3, iconFill: C.accent3 });
  d.point(s, '設定・展開・監視を「1か所からまとめて」行いたい ― これもSD-WANが解決する課題です');

  s = d.content('まとめ:SD-WANが求められる背景', '3つの課題が重なり、「ソフトウェアで賢く制御するWAN」が必要になりました',
    '国内の SD-WAN 市場も拡大を続けています(IDC Japan の予測では 2026 年に約 190 億円規模)。');
  d.flowH(s, [
    { head: 'クラウドシフト', body: ['通信先がインターネットへ', '本社集約がボトルネックに'] },
    { head: '回線の多様化', body: ['MPLS・インターネット・LTE/5G', '組み合わせて使いたい'] },
    { head: '拠点の増加・変化', body: ['小型店舗・在宅・臨時拠点', '早く・安く開設したい'] },
    { head: '解決策:SD-WAN', body: ['回線をまとめて賢く制御', 'クラウドへ直接・一元管理'], fill: C.accent1, numFill: C.accent2 },
  ], { x: MX, y: TOP + 0.05, w: CW, h: 3.0, bodySize: 14.5 });
  d.box(s, { x: MX, y: 5.0, w: CW, h: 0.8, fill: C.background2 });
  d.text(s, '次の章から、SD-WAN とは何か・どう動くのかを見ていきます', { x: MX + 0.3, y: 5.0, w: CW - 0.6, h: 0.8, fontSize: 16, bold: true, color: C.text2, valign: 'middle' });

  // ---------------- 02 SD-WANとは ----------------
  d.section('02', 'SD-WANとは', 'まずは「SD-WANって何者?」を一言で言えるようになろう');

  s = d.content('SD-WANを一言でいうと', '「複数のWAN回線を、ソフトウェアでまとめて賢く制御する仕組み」',
    'SD-WAN は特定の製品名ではなく、技術の分類名です。Cisco・Fortinet・VMware(VeloCloud)・Palo Alto(Prisma SD-WAN)など多くのベンダーが製品を出しています。本シリーズでは Cisco Catalyst SD-WAN を扱います。');
  d.box(s, { x: MX, y: TOP + 0.05, w: CW, h: 1.15, fill: C.text2 });
  d.text(s, [
    { text: 'SD-WAN', options: { fontSize: 30, bold: true, color: C.accent4 } },
    { text: '  =  Software-Defined Wide Area Network', options: { fontSize: 26, bold: true, color: C.background1, breakLine: true } },
    { text: 'ソフトウェアで定義する WAN ― SDN(Software-Defined Networking)の考え方を WAN に当てはめたもの', options: { fontSize: 15, color: C.background2 } },
  ], { x: MX + 0.35, y: TOP + 0.1, w: CW - 0.7, h: 1.05, valign: 'middle' });
  d.cards(s, [
    { icon: 'FaCode', head: 'Software(ソフトウェア)', body: 'ルーター1台ずつではなく、コントローラーのソフトウェアがネットワーク全体を制御します。' },
    { icon: 'FaClipboardList', head: 'Defined(定義する)', body: '「音声は MPLS」「Microsoft 365 は直接インターネットへ」のように、やりたいことをポリシーとして定義します。' },
    { icon: 'FaGlobe', head: 'WAN(広域網)', body: 'MPLS・インターネット・LTE/5G など種類の違う回線をまとめて、1つの仮想的な WAN として扱います。' },
  ], { x: MX, y: 3.2, w: CW, h: 2.55, cols: 3 });
  d.point(s, '読み方は「エス・ディー・ワン」。回線の種類を問わず、ソフトウェアで WAN 全体を制御・管理する技術です');

  s = d.content('SDNとSD-WANの関係', 'SDN = ネットワークの「頭脳(制御・設定)」を1か所に集め、ソフトウェアで操作する考え方',
    'Cisco SD-WAN では、コントローラーが止まってもエッジは受け取った経路とポリシーでしばらく通信を続けます(graceful restart)。');
  {
    const pw = 5.85, ph = 3.95;
    d.box(s, { x: MX, y: TOP, w: pw, h: ph, fill: C.background2 });
    d.chip(s, '従来のWAN', { x: MX + 0.2, y: TOP + 0.18, w: 1.6, fill: C.accent3, color: C.background1 });
    d.iconCircle(s, 'FaUserCog', MX + pw / 2 - 0.3, TOP + 0.65, 0.6, C.accent3);
    d.text(s, '担当者', { x: MX + pw / 2 + 0.4, y: TOP + 0.7, w: 1.2, h: 0.5, fontSize: 13, color: C.accent3, valign: 'middle' });
    for (let i = 0; i < 4; i++) {
      const x = MX + 0.35 + i * 1.33;
      d.icon(s, 'FaBrain', 'n', x + 0.37, TOP + 1.95, 0.36);
      d.node(s, '拠点' + (i + 1), { kind: 'router', x, y: TOP + 2.4, w: 1.1, h: 0.55 });
      d.arrow(s, MX + pw / 2, TOP + 1.25, x + 0.55, TOP + 1.92, { color: C.accent3, dash: 'dash', width: 1.25 });
    }
    d.text(s, '1台ずつログインして設定。各ルーターがそれぞれ経路を判断し、全体の状況は誰も分からない', { x: MX + 0.25, y: TOP + 3.1, w: pw - 0.5, h: 0.75, fontSize: 14, valign: 'middle' });
    const rx = MX + pw + 0.43;
    d.box(s, { x: rx, y: TOP, w: pw, h: ph, fill: C.accent1, transparency: 88 });
    d.chip(s, 'SD-WAN', { x: rx + 0.2, y: TOP + 0.18, w: 1.4, fill: C.accent1, color: C.background1 });
    d.node(s, 'コントローラー', { kind: 'manager', x: rx + pw / 2 - 1.2, y: TOP + 0.65, w: 2.4, h: 0.65, sub: '設定・経路・ポリシーを一元管理' });
    for (let i = 0; i < 4; i++) {
      const x = rx + 0.35 + i * 1.33;
      d.node(s, 'エッジ' + (i + 1), { kind: 'edge', x, y: TOP + 2.4, w: 1.1, h: 0.55 });
      d.arrow(s, rx + pw / 2, TOP + 1.3, x + 0.55, TOP + 2.38, { color: C.accent1, width: 1.75 });
    }
    d.text(s, '設定と経路・ポリシーはコントローラーが配る。エッジはそれに従って、回線を選びながら転送する', { x: rx + 0.25, y: TOP + 3.1, w: pw - 0.5, h: 0.75, fontSize: 14, valign: 'middle' });
  }
  d.point(s, 'SD-WAN では コントローラー = 頭脳、エッジルーター = 手足。役割を分けることで一括管理と自動化が可能になります');

  s = d.content('アンダーレイとオーバーレイ', '物理的な回線(アンダーレイ)の上に、暗号トンネルで仮想的なWAN(オーバーレイ)を作ります',
    'オーバーレイの考え方は ACI の VXLAN と同じです。物理網の違いを隠して、上の層からは「1つのネットワーク」に見せます。');
  {
    const x0 = MX + 0.2, w0 = 8.0;
    // overlay plane
    d.box(s, { x: x0, y: TOP + 0.05, w: w0, h: 1.65, fill: C.accent1, transparency: 85, line: C.accent1, dash: 'dash' });
    d.chip(s, 'オーバーレイ(仮想WAN)', { x: x0 + 0.15, y: TOP + 0.15, w: 2.8, fill: C.accent1, color: C.background1 });
    const ex = [x0 + 0.6, x0 + 3.3, x0 + 6.0];
    ex.forEach((x, i) => d.node(s, ['本社', '支店A', '支店B'][i] + ' エッジ', { kind: 'edge', x, y: TOP + 0.85, w: 1.6, h: 0.55 }));
    d.tunnel(s, ex[0] + 1.6, TOP + 1.12, ex[1], TOP + 1.12);
    d.tunnel(s, ex[1] + 1.6, TOP + 1.12, ex[2], TOP + 1.12);
    d.text(s, 'IPsec トンネル', { x: ex[0] + 1.6, y: TOP + 0.78, w: 1.1, h: 0.3, fontSize: 11, color: C.accent1, bold: true, align: 'center' });
    // underlay
    d.box(s, { x: x0, y: TOP + 2.0, w: w0, h: 2.0, fill: C.background2 });
    d.chip(s, 'アンダーレイ(物理回線)', { x: x0 + 0.15, y: TOP + 2.1, w: 2.8, fill: C.accent3, color: C.background1 });
    d.cloud(s, 'MPLS', { x: x0 + 0.5, y: TOP + 2.6, w: 2.2, h: 1.2, fill: C.background1 });
    d.cloud(s, 'インターネット', { x: x0 + 2.9, y: TOP + 2.6, w: 2.4, h: 1.2, fill: C.background1 });
    d.cloud(s, 'LTE / 5G', { x: x0 + 5.5, y: TOP + 2.6, w: 2.2, h: 1.2, fill: C.background1 });
    ex.forEach((x) => d.line(s, x + 0.8, TOP + 1.4, x + 0.8, TOP + 2.55, { color: C.accent3, dash: 'dash', width: 1.25 }));
    d.bullets(s, [
      { head: 'アンダーレイ', text: '実際にパケットを運ぶ回線。種類もキャリアも自由' },
      { head: 'オーバーレイ', text: 'エッジどうしを IPsec でつないだ仮想網。どの回線の上でも同じ見え方' },
      { head: '利点', text: '回線を足す・替えるときもオーバーレイの設計はそのまま' },
    ], { x: 8.95, y: TOP + 0.1, w: 3.75, h: 3.95, fontSize: 14.5, paraSpaceAfter: 10 });
  }
  d.point(s, '「回線は何でもいい、上に同じ仮想WANを作る」― キャリアや回線の種類に縛られないのが SD-WAN の大きな特徴です');

  s = d.content('従来WANとSD-WANの違い', '回線の使い方・制御の単位・管理の方法が大きく変わります',
    '特に「回線を同時に使う」「アプリケーション単位で経路を選ぶ」の2点が、従来の WAN との一番大きな違いです。');
  d.table(s, ['観点', '従来のWAN', 'SD-WAN'], [
    ['回線の使い方', 'メイン回線 + 予備回線(Active / Standby)', { text: '複数回線を同時に使う(Active / Active)', options: { bold: true, color: C.accent1 } }],
    ['経路の選び方', '宛先 IP アドレスごと(ルーティング)', { text: 'アプリケーション・品質(遅延・損失)ごと', options: { bold: true, color: C.accent1 } }],
    ['クラウドへの通信', '本社に集めてから出る', '拠点から直接インターネットへ(DIA)'],
    ['暗号化', '閉域網では暗号化しないことが多い', '回線を問わず IPsec で暗号化'],
    ['設定', 'ルーター1台ずつ CLI', 'コントローラー(GUI・API)から一括'],
    ['拠点の開設', '技術者が現地で設定', 'ゼロタッチ(電源と回線をつなぐだけ)'],
    ['状態の把握', '機器ごとに show コマンド', 'ダッシュボードで全拠点・全回線を可視化'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.3, 4.85, 4.983], fontSize: 14.5, rowH: 0.53 });
  d.point(s, 'SD-WAN の要点は「回線のハイブリッド利用」「アプリ単位の経路制御」「一元管理」の3つです');

  s = d.content('SD-WANの一般的な構成', 'どの製品でも「コントローラー」と「エッジ(SD-WANルーター)」の2種類で構成されます',
    '呼び方はベンダーによって異なります(オーケストレーター・SD-WAN装置・CPE など)。Cisco ではコントローラーの役割を3つの部品に分けています(第4章)。');
  {
    const lw = 5.6;
    d.cards(s, [
      { icon: 'FaBrain', head: 'SD-WAN コントローラー', body: ['エッジの設定・経路・ポリシーを集中管理', '状態を収集して GUI で見える化', 'クラウド提供 または オンプレミスに設置'] },
      { icon: 'FaRoute', head: 'SD-WAN エッジ(ルーター)', body: ['各拠点に置き、パケットを転送', 'エッジどうしを IPsec トンネルで結ぶ', '物理(ハードウェア)・仮想(クラウド上)どちらも可'] },
    ], { x: MX, y: TOP, w: lw, h: 3.95, cols: 1, gap: 0.25, iconSize: 0.6, bodySize: 14.5 });
    const x0 = MX + lw + 0.45, w0 = CW - lw - 0.45;
    d.box(s, { x: x0, y: TOP, w: w0, h: 3.95, fill: C.background2 });
    d.node(s, 'コントローラー', { kind: 'manager', x: x0 + w0 / 2 - 1.2, y: TOP + 0.25, w: 2.4, h: 0.6 });
    const ex = [x0 + 0.35, x0 + w0 / 2 - 0.7, x0 + w0 - 1.75];
    ex.forEach((x, i) => {
      d.node(s, ['本社', '支店A', '支店B'][i], { kind: 'edge', x, y: TOP + 2.45, w: 1.4, h: 0.55 });
      d.ctrlLine(s, x0 + w0 / 2, TOP + 0.85, x + 0.7, TOP + 2.45);
    });
    d.tunnel(s, ex[0] + 1.4, TOP + 2.72, ex[1], TOP + 2.72);
    d.tunnel(s, ex[1] + 1.4, TOP + 2.72, ex[2], TOP + 2.72);
    d.legend(s, [{ fill: C.accent2, label: '制御(設定・経路・ポリシー)' }, { fill: C.accent1, label: 'データ(IPsec トンネル)' }], x0 + 0.35, TOP + 3.2, { w: 2.6 });
  }
  d.point(s, '「制御(コントロールプレーン)」と「データ転送(データプレーン)」を分けているのが SDN の共通点です');

  s = d.content('SD-WANに求められる要件', 'ユーザー団体 ONUG が 2015 年に SD-WAN の要件を整理し、業界の共通認識になりました',
    'ONUG(Open Networking User Group)は大企業のIT担当者によるユーザー団体です。2019年の「SD-WAN 2.0」ではセキュリティの要件が追加され、後の SASE につながりました。');
  d.cards(s, [
    { icon: 'FaRandom', head: 'ハイブリッドWAN', body: 'MPLS・インターネットなど複数の回線を同時に使える' },
    { icon: 'FaRoute', head: '動的な経路選択', body: '回線の品質やアプリに応じて、使う回線を自動で切り替える' },
    { icon: 'FaDesktop', head: 'シンプルな管理', body: 'WAN 全体を1つの画面から管理・監視できる' },
    { icon: 'FaMagic', head: 'ゼロタッチ', body: '拠点の機器は回線と電源をつなぐだけで自動設定' },
    { icon: 'FaLock', head: 'セキュアな VPN', body: '回線を問わず暗号化し、ネットワークを論理的に分離' },
    { icon: 'FaCubes', head: 'サービスの組み込み', body: 'FW やクラウドセキュリティなど他の機能と連携できる' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, gap: 0.25, iconSize: 0.55, bodySize: 14 });
  d.point(s, 'この6つは、どのベンダーの SD-WAN にも共通する「基本機能」と考えて差し支えありません');

  s = d.content('SD-WANとSASE', 'ネットワーク(SD-WAN)とセキュリティ(クラウドのセキュリティサービス)をまとめたのが SASE',
    'SASE は Secure Access Service Edge の略で「サシー」と読みます。SD-WAN はその「ネットワーク側の土台」という位置づけです。');
  {
    const y = TOP + 0.2;
    d.node(s, 'SD-WAN', { kind: 'edge', x: MX + 0.3, y: y + 0.9, w: 3.2, h: 1.3, fontSize: 22, sub: 'ネットワーク:回線の制御・経路選択' });
    d.text(s, '+', { x: MX + 3.6, y: y + 1.0, w: 0.8, h: 1.1, fontSize: 40, bold: true, color: C.accent3, align: 'center', valign: 'middle' });
    d.node(s, 'SSE', { kind: 'policy', x: MX + 4.5, y: y + 0.9, w: 3.2, h: 1.3, fontSize: 22, sub: 'セキュリティ:SWG・CASB・ZTNA・FWaaS' });
    d.text(s, '=', { x: MX + 7.8, y: y + 1.0, w: 0.8, h: 1.1, fontSize: 40, bold: true, color: C.accent3, align: 'center', valign: 'middle' });
    d.node(s, 'SASE', { kind: 'manager', x: MX + 8.7, y: y + 0.9, w: 3.1, h: 1.3, fontSize: 24, sub: 'どこからでも安全にアクセス' });
    d.bullets(s, [
      { head: 'SSE(Security Service Edge)', text: 'クラウド上で提供されるセキュリティ機能のまとまり。Cisco では Cisco Secure Access・Umbrella など' },
      { head: 'SD-WAN との連携', text: '拠点のエッジから SSE へトンネルを張り、インターネット通信をクラウドで検査する' },
      { head: 'なぜ必要?', text: '拠点から直接インターネットへ出すと、本社の FW を通らなくなるため' },
    ], { x: MX + 0.3, y: y + 2.5, w: CW - 0.6, h: 1.5, fontSize: 14.5, paraSpaceAfter: 6 });
  }
  d.point(s, 'まずは SD-WAN を理解し、その先に SASE がある ― という順番で学ぶと理解しやすくなります');

  s = d.content('SD-WANの導入形態', '自社で構築する方法と、通信事業者のサービスとして使う方法があります',
    '本シリーズは「自社構築(コントローラーはオンプレミスまたは Cisco クラウド)」を前提に説明します。サービス型でも、裏側の仕組みは同じです。');
  d.cards(s, [
    { icon: 'FaTools', head: '自社構築(オンプレミス)', body: ['コントローラーも自社のデータセンターに設置', '自由度が最も高い', '構築・運用の技術が必要'] },
    { icon: 'FaCloud', head: '自社構築(Cisco クラウド提供)', body: ['コントローラーは Cisco がクラウドで提供・運用', 'エッジと設計は自社で担当', '現在の主流の形'] },
    { icon: 'FaHandshake', head: 'マネージドサービス', body: ['通信事業者が回線・機器・運用をまとめて提供', '最短数日で拠点を追加できるサービスも', '細かい設定変更は事業者経由'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, layout: 'stack', iconSize: 0.75, headSize: 17, bodySize: 14.5 });
  d.point(s, 'どの形でも「コントローラー+エッジ」の仕組みは同じ。違うのは「誰が構築・運用するか」です');

  // ---------------- 03 目的とメリット ----------------
  d.section('03', 'SD-WANの目的とメリット', 'SD-WAN を導入すると何がうれしいのか? 6つの目的で整理します');

  s = d.content('SD-WAN導入の6つの目的', 'ひと言でいえば「安く・速く・止まらず・見えて・安全な」WAN を少ない手間で',
    '次のスライドから、6つの目的を1つずつ具体例で見ていきます。');
  d.cards(s, [
    { icon: 'FaRandom', head: '回線の有効活用', body: '複数回線を同時に使い、帯域とコストを最適化' },
    { icon: 'FaRoute', head: 'アプリ単位の経路制御', body: '品質の必要な通信を、良い回線へ自動で' },
    { icon: 'FaCloud', head: 'クラウドへ直接', body: 'SaaS は拠点からインターネットへ直接' },
    { icon: 'FaMagic', head: 'ゼロタッチ展開', body: '拠点は電源と回線をつなぐだけ' },
    { icon: 'FaEye', head: '一元管理・可視化', body: '全拠点・全回線を1つの画面で' },
    { icon: 'FaShieldAlt', head: 'セキュリティ', body: '暗号化・分離・統合セキュリティ' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 6, layout: 'stack', iconSize: 0.8, headSize: 15.5, bodySize: 14, gap: 0.18 });
  d.point(s, '「WAN が業務やクラウド利用のボトルネックにならない」状態を作ることが、SD-WAN 導入の最終的なゴールです');

  s = d.content('目的① 回線の有効活用(ハイブリッドWAN)', '予備回線を遊ばせず、すべての回線を同時に使います',
    'Active / Active にすると、片方の回線が切れても残りの回線でそのまま通信できます。切り替え時間も短くなります(BFD で 1 秒単位の検知)。');
  d.compare(s,
    { head: 'Before:Active / Standby', icon: 'FaPowerOff', items: [
      'メイン回線(MPLS)だけを使う',
      '予備回線(インターネット)は障害時だけ',
      '帯域が足りなくなったら高い増速契約',
      '切り替えにルーティングの収束時間がかかる',
    ] },
    { head: 'After:SD-WAN(Active / Active)', icon: 'FaRandom', color: C.accent1, items: [
      { head: '同時利用', text: 'MPLS とインターネットの両方に流す' },
      { head: '帯域を足し算', text: '安いインターネット回線で帯域を増やせる' },
      { head: '品質で選ぶ', text: '遅延・損失を測りながら回線を選ぶ' },
      { head: '高速切替', text: 'トンネル単位で障害を検知して即切替' },
    ] },
    { x: MX, y: TOP, w: CW, h: 3.95, fontSize: 15 });
  d.point(s, '高価な MPLS を減らしてインターネット回線を増やす「回線コストの最適化」は、SD-WAN 導入の代表的な効果です');

  s = d.content('目的② アプリケーションに応じた経路選択', '「どのアプリを・どの回線で」をポリシーで決め、品質が悪くなったら自動で切り替えます',
    'この機能を Cisco では Application-Aware Routing(AAR)と呼びます。品質の基準は SLA クラス(遅延・損失・ジッターのしきい値)で定義します。');
  {
    const y0 = TOP + 0.1;
    d.node(s, '支店エッジ', { kind: 'edge', x: MX + 0.2, y: y0 + 1.5, w: 1.8, h: 0.7 });
    d.node(s, '本社エッジ', { kind: 'edge', x: MX + 9.6, y: y0 + 1.5, w: 1.8, h: 0.7 });
    d.cloud(s, 'MPLS\n遅延 20ms・損失 0%', { x: MX + 3.3, y: y0, w: 4.8, h: 1.25, fill: C.background1, fontSize: 13 });
    d.cloud(s, 'インターネット\n遅延 45ms・損失 1%', { x: MX + 3.3, y: y0 + 2.45, w: 4.8, h: 1.25, fill: C.background1, fontSize: 13 });
    d.line(s, MX + 2.0, y0 + 1.7, MX + 3.45, y0 + 0.65, { color: C.accent5, width: 3 });
    d.line(s, MX + 8.0, y0 + 0.65, MX + 9.6, y0 + 1.7, { color: C.accent5, width: 3 });
    d.line(s, MX + 2.0, y0 + 2.0, MX + 3.45, y0 + 3.05, { color: C.accent1, width: 3 });
    d.line(s, MX + 8.0, y0 + 3.05, MX + 9.6, y0 + 2.0, { color: C.accent1, width: 3 });
    d.legend(s, [{ fill: C.accent5, label: '音声・Web会議(遅延に弱い)→ MPLS' }, { fill: C.accent1, label: 'ファイル転送・一般の Web → インターネット' }], MX + 0.2, y0 + 3.85, { w: 5.5 });
    d.box(s, { x: MX + 6.4, y: y0 + 3.8, w: 5.7, h: 0.85, fill: C.accent2, transparency: 80 });
    d.text(s, 'MPLS の遅延が SLA(例:150ms)を超えたら → 音声も自動でインターネットへ', { x: MX + 6.6, y: y0 + 3.8, w: 5.4, h: 0.85, fontSize: 14, bold: true, valign: 'middle' });
  }

  s = d.content('目的③ クラウドへ直接(ローカルブレイクアウト)', '信頼できる SaaS の通信は、本社を通らずに拠点から直接インターネットへ出します',
    'ローカルブレイクアウト(LBO)・インターネットブレイクアウト・DIA(Direct Internet Access)は、ほぼ同じ意味で使われます。');
  d.compare(s,
    { head: 'Before:本社経由(バックホール)', icon: 'FaBuilding', items: [
      '支店 → MPLS → 本社 → インターネット → SaaS',
      '本社の回線・FW・Proxy が混雑',
      '遠回りで Web 会議の遅延が増える',
      '本社の障害で全拠点のクラウドが止まる',
    ] },
    { head: 'After:ローカルブレイクアウト', icon: 'FaCloud', color: C.accent1, items: [
      { head: '直接', text: '支店 → インターネット → SaaS' },
      { head: '軽く', text: '本社の回線と機器の負荷が減る' },
      { head: '速く', text: '最短経路で体感品質が上がる' },
      { head: '選んで', text: 'アプリを識別し、信頼できるものだけ直接' },
    ] },
    { x: MX, y: TOP, w: CW, h: 3.95, fontSize: 15 });
  d.point(s, '直接出す通信は本社の FW を通らないので、エッジ自身の FW やクラウドのセキュリティ(SSE)と組み合わせるのが基本です');

  s = d.content('目的④ ゼロタッチで拠点を展開', '拠点の機器は「電源と回線をつなぐだけ」。設定はコントローラーから自動で届きます',
    'ZTP は Zero Touch Provisioning の略です。Cisco では PnP(Plug and Play)という仕組みで実現します。詳しい流れは第6章と資料③で説明します。');
  d.flowH(s, [
    { head: '事前準備(本社)', body: ['機器のシリアル番号を登録', '拠点の設定を Manager に用意'] },
    { head: '機器を送る', body: ['工場出荷のまま拠点へ', '設定作業は不要'] },
    { head: '現地で接続', body: ['回線と電源をつなぐ', '専門の技術者は不要'] },
    { head: '自動で参加', body: ['コントローラーを見つけて認証', '設定を受け取り、トンネルを張る'], fill: C.accent1, numFill: C.accent2 },
  ], { x: MX, y: TOP + 0.05, w: CW, h: 3.0, bodySize: 14.5 });
  d.cards(s, [
    { icon: 'FaClock', head: '展開が速い', body: '技術者の派遣待ちがなく、回線さえあれば当日に開設' },
    { icon: 'FaCheckDouble', head: '設定がそろう', body: '全拠点が同じひな形(Configuration Group)から作られる' },
  ], { x: MX, y: 4.95, w: CW, h: 0.95, cols: 2, iconSize: 0.42, headSize: 14, bodySize: 13, pad: 0.12 });

  s = d.content('目的⑤ 一元管理と可視化', 'すべての拠点・回線・アプリケーションの状態を、1つの画面で確認できます',
    'Cisco では SD-WAN Manager(旧 vManage)のダッシュボードがこの役割を持ちます。REST API で外部の運用ツールとも連携できます。');
  d.cards(s, [
    { icon: 'FaDesktop', head: '1つの画面で設定', body: ['ひな形(Configuration Group)を全拠点に配布', '変更も一括。設定のバラつきがなくなる'] },
    { icon: 'FaChartLine', head: '回線の品質が見える', body: ['トンネルごとの遅延・損失・ジッター', 'どの回線が・いつ悪いのかが分かる'] },
    { icon: 'FaEye', head: 'アプリが見える', body: ['DPI で通信の中身(アプリ)を識別', '誰がどのアプリで帯域を使っているか'] },
    { icon: 'FaBell', head: 'アラーム・監査', body: ['障害やしきい値超えを通知', '誰がいつ何を変えたか(Audit Log)'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 4, layout: 'stack', iconSize: 0.75, headSize: 16, bodySize: 14 });
  d.point(s, '「見える化」は SD-WAN 導入の第一歩。まず品質と通信の中身を見て、ボトルネックを把握してから対策します');

  s = d.content('目的⑥ セキュリティ', '暗号化・ネットワークの分離・統合セキュリティの3段構えで守ります',
    'Cisco SD-WAN では、コントローラー・エッジのすべてが証明書で認証されます。許可されていない機器はネットワークに参加できません(ゼロトラストの考え方)。');
  d.cards(s, [
    { icon: 'FaLock', head: '暗号化(IPsec)', body: ['MPLS でもインターネットでも、エッジ間は必ず暗号化', 'AES-256-GCM が標準', '暗号鍵はコントローラーが安全に配布'] },
    { icon: 'FaLayerGroup', head: 'セグメンテーション', body: ['1本の回線の中で、業務・ゲスト・IoT などを論理的に分離', 'Cisco では「VPN」と呼ぶ(VRF に相当)'] },
    { icon: 'FaShieldAlt', head: '統合セキュリティ', body: ['エッジに FW・IPS・URL フィルタなどを内蔵', 'クラウドのセキュリティ(SSE・Umbrella)とも連携'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, layout: 'stack', iconSize: 0.75, headSize: 17, bodySize: 14.5 });
  d.point(s, '「回線は信頼しない、すべて暗号化して、許可した機器と通信だけを通す」― SD-WAN はゼロトラストと相性の良い設計です');

  s = d.content('導入効果の例', 'Cisco の資料で紹介されている事例から、効果の大きさをイメージしましょう',
    '出典:Cisco SD-WAN クラウドスケール アーキテクチャ e-book(シスコシステムズ)。数値は各社の事例であり、すべての環境で同じ効果が出るわけではありません。');
  d.table(s, ['業種・規模', '課題', '効果'], [
    ['米国の大手銀行(約1,400拠点)', 'MPLS 中心で拠点の帯域追加に時間がかかる', 'MPLS・インターネット・LTE を併用。帯域の提供が 60日 → 数日に'],
    ['小売業(1,000拠点超)', 'インターネット通信の本社集中・ゲスト Wi-Fi', 'デュアル回線 + Umbrella で DIA。ゲストも直接インターネットへ'],
    ['小売業 REI(154店舗・36州)', '全店舗の WAN を刷新したい', '約6か月で全店舗の移行を完了'],
    ['物流企業(マネージドサービス)', 'MPLS 回線の開通に平均96日', 'LTE とインターネットで拠点の展開が 10時間 に'],
    ['シスコ社内 IT(92か国・400拠点超)', 'SaaS(Office 365 など)の体感品質', 'Cloud OnRamp for SaaS で最適な出口を自動選択'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [3.3, 3.9, 4.933], fontSize: 13.5, rowH: 0.7 });
  d.point(s, '共通するのは「回線の選択肢が増えた」「開設が速くなった」「クラウドが快適になった」の3つです');

  s = d.content('注意点:SD-WANが苦手なこと', '良いことばかりではありません。導入前に知っておきたい注意点です',
    'SD-WAN は魔法ではありません。特に「回線そのものの品質」は変わらない点は、よく誤解されるポイントです。');
  d.cards(s, [
    { icon: 'FaExclamationTriangle', head: '回線品質そのものは良くならない', body: '悪い回線を避けて良い回線を選ぶ仕組み。すべての回線が悪ければ効果は出ない' },
    { icon: 'FaSitemap', head: '設計が必要', body: 'System IP・Site ID・Color・VPN などの番号計画とポリシー設計を最初に決める' },
    { icon: 'FaShieldAlt', head: 'LBO のセキュリティ', body: '拠点から直接出す通信は、エッジの FW や SSE で別途守る必要がある' },
    { icon: 'FaServer', head: 'コントローラーの運用', body: 'コントローラーが止まると新しい変更や拠点追加ができない。冗長化と証明書の管理が必要' },
    { icon: 'FaFileContract', head: 'ライセンス・サブスク', body: '機能によって必要なライセンスのレベルが異なる。継続的な費用がかかる' },
    { icon: 'FaBook', head: '新しい用語', body: 'TLOC・OMP・Color など独自の用語が多い。チーム全体の学習が必要' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, gap: 0.22, iconSize: 0.5, headSize: 15, bodySize: 13.5, iconFill: C.accent5 });
  d.point(s, '「何を解決したいのか(コスト?クラウド?運用?)」をはっきりさせてから導入するのが成功のコツです');

  // ---------------- 04 構成する機器 ----------------
  d.section('04', 'Cisco SD-WANを構成する機器', 'Manager・Validator・Controller・WAN Edge の4つの役割を押さえよう');

  s = d.content('Cisco SD-WANの歴史と名前', '元は Viptela 社の製品。名前が何度か変わっているので、旧名も覚えておきましょう',
    '資料やコマンドには今も旧名(vManage・vBond・vSmart)がたくさん出てきます。例えば show コマンドの出力では peer type が vmanage・vbond・vsmart と表示されます。');
  {
    const tl = [['2012年頃', 'Viptela 社が SD-WAN 製品を開発'], ['2017年', 'Cisco が Viptela を買収。Cisco SD-WAN へ'], ['2019年〜', 'ISR / ASR などの IOS XE ルーターが SD-WAN エッジに'], ['2023年〜', 'Catalyst SD-WAN に改名。コンポーネントも新名称へ']];
    tl.forEach(([y, t], i) => {
      const x = MX + i * 3.08;
      d.box(s, { x, y: TOP, w: 2.88, h: 1.1, fill: i === 3 ? C.accent1 : C.background2 });
      d.text(s, y, { x: x + 0.15, y: TOP + 0.08, w: 2.6, h: 0.38, fontSize: 15, bold: true, color: i === 3 ? C.background1 : C.accent1 });
      d.text(s, t, { x: x + 0.15, y: TOP + 0.46, w: 2.6, h: 0.6, fontSize: 12.5, color: i === 3 ? C.background1 : C.text1 });
    });
  }
  d.table(s, ['役割', '新しい名前(本シリーズで使う名前)', '旧名(今もよく使われる)'], [
    ['管理(GUI)', 'Cisco Catalyst SD-WAN Manager', 'vManage'],
    ['認証・案内', 'Cisco Catalyst SD-WAN Validator', 'vBond(オーケストレーター)'],
    ['経路・ポリシーの配布', 'Cisco Catalyst SD-WAN Controller', 'vSmart'],
    ['拠点のルーター', 'WAN Edge(Catalyst 8000 シリーズなど)', 'cEdge(IOS XE)/ vEdge(旧 Viptela 機)'],
  ], { x: MX, y: TOP + 1.35, w: CW, colW: [2.6, 5.4, 4.133], fontSize: 14.5, rowH: 0.55 });
  d.point(s, '本シリーズでは新しい名前(Manager・Validator・Controller・WAN Edge)を使い、必要に応じて旧名を併記します');

  s = d.content('4つのプレーン', 'Cisco SD-WAN は、役割を4つの「プレーン(層)」に分けて、それぞれ専用の機器が担当します',
    'プレーン = 役割の層。ACI でいうと APIC がマネジメント、スパインの COOP や MP-BGP がコントロールに当たります。SD-WAN ではそれを専用の部品に分けているのが特徴です。');
  {
    const rows = [
      ['マネジメントプレーン', 'manager', 'SD-WAN Manager', '設定・監視・GUI・API。人が操作する窓口'],
      ['オーケストレーションプレーン', 'validator', 'SD-WAN Validator', '最初の接続先。機器を認証し、Manager・Controller の場所を教える'],
      ['コントロールプレーン', 'controller', 'SD-WAN Controller', 'OMP で経路・TLOC・ポリシー・暗号鍵をエッジに配る'],
      ['データプレーン', 'edge', 'WAN Edge', '実際にパケットを転送。エッジ間を IPsec でつなぐ'],
    ];
    rows.forEach(([p, k, n, t], i) => {
      const y = TOP + i * 0.98;
      d.tbox(s, p, { x: MX, y, w: 3.3, h: 0.82, fill: C.background2, color: C.text2, bold: true, fontSize: 15 });
      d.node(s, n, { kind: k, x: MX + 3.5, y, w: 2.9, h: 0.82, fontSize: 16 });
      d.box(s, { x: MX + 6.6, y, w: CW - 6.6, h: 0.82, fill: C.background2 });
      d.text(s, t, { x: MX + 6.8, y, w: CW - 7.0, h: 0.82, fontSize: 15, valign: 'middle' });
    });
  }
  d.point(s, '「Manager = 管理の窓口」「Validator = 受付」「Controller = 経路の司令塔」「WAN Edge = 運び手」と覚えましょう');

  s = d.content('SD-WAN Manager(旧 vManage)', 'マネジメントプレーン:ネットワーク全体の設定・監視を行う GUI と API',
    'Manager はデータ(パケット)の転送には関わりません。Manager が止まっても、エッジ間の通信は続きます(設定変更や監視ができなくなるだけ)。');
  {
    d.cards(s, [
      { icon: 'FaDesktop', head: '主な役割', body: ['Web GUI・REST API の提供', 'エッジとコントローラーの設定(Configuration Group・テンプレート)', 'ポリシーの作成と Controller への配布', '証明書・WAN Edge リストの管理', 'ソフトウェアのアップグレード'] },
      { icon: 'FaChartLine', head: '監視', body: ['機器・トンネル・アプリケーションの状態', 'アラーム・イベント・監査ログ', '遅延・損失・ジッターのグラフ'] },
    ], { x: MX, y: TOP, w: 7.6, h: 3.95, cols: 2, gap: 0.25, iconSize: 0.55, bodySize: 14 });
    const x0 = 8.5, w0 = 4.23;
    d.box(s, { x: x0, y: TOP, w: w0, h: 3.95, fill: C.background2 });
    d.text(s, '知っておきたいこと', { x: x0 + 0.2, y: TOP + 0.15, w: w0 - 0.4, h: 0.4, fontSize: 15, bold: true, color: C.accent1 });
    d.bullets(s, [
      'エッジとは NETCONF で設定をやり取りし、DTLS / TLS の制御接続を1本持つ',
      '大規模ではクラスタ(3台・6台など)で冗長化',
      'オンプレミスではペルソナ(役割)とストレージを初回起動時に選ぶ',
      'Validator への接続には組織名と証明書が必要',
    ], { x: x0 + 0.2, y: TOP + 0.6, w: w0 - 0.4, h: 3.25, fontSize: 13.5, paraSpaceAfter: 8 });
  }
  d.point(s, 'Manager は「設定と監視の窓口」。この画面で Configuration Group を作り、デバイスに配る流れが SD-WAN の基本操作です');

  s = d.content('SD-WAN Validator(旧 vBond)', 'オーケストレーションプレーン:すべての機器が最初につなぐ「受付」',
    'Validator は外から必ず届く場所(グローバル IP、または 1対1 NAT)に置きます。エッジがどこにいても最初に見つけられる必要があるためです。');
  {
    const steps = [
      { head: 'エッジが接続', body: ['設定された Validator の IP / FQDN へ', 'DTLS(UDP 12346)で接続'] },
      { head: '認証', body: ['証明書と組織名を確認', 'WAN Edge リスト(許可リスト)にあるか'] },
      { head: '案内', body: ['Manager と Controller の場所を教える', 'NAT の外側アドレスも教える'] },
      { head: '接続を終える', body: ['エッジとの接続は一時的', 'エッジは Manager・Controller へ'] },
    ];
    d.flowH(s, steps, { x: MX, y: TOP + 0.05, w: CW, h: 2.7, bodySize: 14 });
    d.cards(s, [
      { icon: 'FaDoorOpen', head: '受付の役割', body: '許可された機器だけを通し、行き先を案内する。通信そのものは運ばない' },
      { icon: 'FaExchangeAlt', head: 'NAT 越えの支援', body: 'エッジが NAT の内側にいても、外側のアドレスとポートを教えてトンネルを張れるようにする' },
      { icon: 'FaCopy', head: '冗長化', body: '2台以上を置き、DNS の名前(FQDN)で複数の IP を返すのが一般的' },
    ], { x: MX, y: 4.95, w: CW, h: 1.0, cols: 3, iconSize: 0.4, headSize: 13.5, bodySize: 12, pad: 0.1 });
  }

  s = d.content('SD-WAN Controller(旧 vSmart)', 'コントロールプレーン:経路・TLOC・ポリシー・暗号鍵を配る「司令塔」',
    'Controller は BGP のルートリフレクターに似ています。エッジどうしは OMP で直接話さず、すべて Controller を経由して情報を交換します。');
  {
    const x0 = MX, w0 = 6.0;
    d.box(s, { x: x0, y: TOP, w: w0, h: 3.95, fill: C.background2 });
    d.node(s, 'Controller', { kind: 'controller', x: x0 + w0 / 2 - 1.1, y: TOP + 0.3, w: 2.2, h: 0.65, sub: 'OMP' });
    const ex = [x0 + 0.3, x0 + w0 / 2 - 0.7, x0 + w0 - 1.7];
    ex.forEach((x, i) => {
      d.node(s, ['本社', '支店A', '支店B'][i], { kind: 'edge', x, y: TOP + 2.55, w: 1.4, h: 0.55 });
      d.arrow(s, x + 0.7, TOP + 2.55, x0 + w0 / 2, TOP + 0.95, { color: C.accent2, width: 1.75, begin: 'triangle' });
    });
    d.text(s, '経路・TLOC を受け取る ⇄ 必要な相手に配る', { x: x0 + 0.3, y: TOP + 1.45, w: w0 - 0.6, h: 0.4, fontSize: 13, color: C.accent3, align: 'center', bold: true });
    d.tunnel(s, ex[0] + 1.4, TOP + 2.82, ex[1], TOP + 2.82);
    d.tunnel(s, ex[1] + 1.4, TOP + 2.82, ex[2], TOP + 2.82);
    d.text(s, 'データは エッジ ⇄ エッジ で直接(Controller は通らない)', { x: x0 + 0.3, y: TOP + 3.25, w: w0 - 0.6, h: 0.5, fontSize: 13, color: C.accent1, align: 'center', bold: true });
    d.bullets(s, [
      { head: '経路の配布', text: '各拠点の LAN の経路(OMP ルート)を集めて配る' },
      { head: 'TLOC の配布', text: '各エッジのトンネルの出入口(TLOC)を配る' },
      { head: 'ポリシーの適用', text: 'Manager から受け取った集中型ポリシーで、配る経路や TLOC を制御する' },
      { head: '暗号鍵の配布', text: 'IPsec の鍵を配る(IKE を使わずにトンネルを張れる)' },
      { head: '冗長化', text: '2台以上が一般的。エッジは TLOC ごとに既定で2台の Controller とつながる' },
    ], { x: x0 + w0 + 0.35, y: TOP + 0.05, w: CW - w0 - 0.35, h: 3.95, fontSize: 14.5, paraSpaceAfter: 9 });
  }
  d.point(s, 'Controller が止まっても、エッジは受け取った経路でしばらく通信を続けます(OMP graceful restart:既定 12 時間)');

  s = d.content('WAN Edge(拠点のルーター)', 'データプレーン:各拠点に置き、実際にパケットを運ぶルーター',
    '本シリーズのラボでは Catalyst 8300(C8300-1N1S-6T)を使います。IOS XE を「コントローラーモード(SD-WAN モード)」で動かします。');
  d.table(s, ['種類', '代表的な機種', '特徴'], [
    ['Catalyst 8000 エッジ', 'C8200 / C8300 / C8500', '現在の主力。IOS XE をコントローラーモードで動かす'],
    ['仮想ルーター', 'Catalyst 8000V(C8000V)', 'AWS・Azure・Google Cloud や仮想基盤の上で動く'],
    ['サービス統合型ルーター', 'ISR 1000 / ISR 4000 など', '既存のルーターを SD-WAN エッジとして使える(対応機種のみ)'],
    ['セルラーゲートウェイ', 'Catalyst Cellular Gateway', 'LTE / 5G 回線を SD-WAN エッジに提供する'],
    ['旧 Viptela 機', 'vEdge 100 / 1000 / 2000 など', '旧来の機種。新規導入は Catalyst 8000 が中心'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.9, 3.6, 5.633], fontSize: 14, rowH: 0.58 });
  d.box(s, { x: MX, y: 5.0, w: CW, h: 0.85, fill: C.background2 });
  d.text(s, [
    { text: 'コントローラーモード と 自律モード:', options: { bold: true, color: C.text2 } },
    { text: '  IOS XE ルーターは「通常のルーター(自律モード)」と「SD-WAN エッジ(コントローラーモード)」を切り替えて使います。SD-WAN では設定に config-transaction と commit を使うのが特徴です。' },
  ], { x: MX + 0.25, y: 5.0, w: CW - 0.5, h: 0.85, fontSize: 13.5, valign: 'middle' });

  s = d.content('コントローラーの配置と冗長化', 'Cisco のクラウドで提供してもらう方法と、自社で用意する方法があります',
    'Cisco クラウド提供の場合、コントローラーのインストール・アップグレード・バックアップは Cisco が行います。利用者は Manager の GUI から使うだけです。');
  d.compare(s,
    { head: 'Cisco クラウド提供(Cloud-delivered)', icon: 'FaCloud', color: C.accent1, items: [
      { head: '置き場所', text: 'Cisco が管理するクラウド(AWS / Azure)' },
      { head: '運用', text: 'Cisco が構築・監視・アップグレード' },
      { head: '利用者', text: 'Manager の GUI で設定と監視だけ' },
      { head: '向いている', text: '多くの企業。現在の主流' },
    ] },
    { head: 'オンプレミス(自社のデータセンター)', icon: 'FaServer', color: C.text2, items: [
      { head: '置き場所', text: '自社の仮想基盤(ESXi・KVM)や物理サーバー' },
      { head: '運用', text: '自社で構築・証明書・バックアップ・更新' },
      { head: '利用者', text: 'すべてを自分たちで制御できる' },
      { head: '向いている', text: '閉じた環境が必要な組織・学習用ラボ' },
    ] },
    { x: MX, y: TOP, w: CW, h: 3.0, fontSize: 14.5, psa: 6 });
  d.table(s, ['コンポーネント', '冗長化の一般的な考え方'], [
    ['Manager', 'クラスタ(3台または6台)。小規模なら1台 + バックアップ'],
    ['Validator・Controller', '2台以上。別のデータセンターやリージョンに分けて置く'],
  ], { x: MX, y: 4.9, w: CW, colW: [3.0, 9.133], fontSize: 13.5, rowH: 0.42 });

  s = d.content('機器どうしのつながり', '制御の通信(DTLS / TLS)とデータの通信(IPsec)は、別々の通り道です',
    'DTLS は UDP の上で動く TLS です。制御接続の既定のポートは UDP 12346(コアの数に応じて 12366・12386…)、TLS を選ぶと TCP 23456 などを使います。');
  {
    const y0 = TOP + 0.05;
    d.node(s, 'Manager', { kind: 'manager', x: MX + 1.3, y: y0, w: 2.2, h: 0.6 });
    d.node(s, 'Validator', { kind: 'validator', x: MX + 4.95, y: y0, w: 2.2, h: 0.6 });
    d.node(s, 'Controller', { kind: 'controller', x: MX + 8.6, y: y0, w: 2.2, h: 0.6 });
    d.cloud(s, 'MPLS / インターネット(アンダーレイ)', { x: MX + 2.4, y: y0 + 1.4, w: 7.4, h: 1.2, fill: C.background1, fontSize: 13 });
    const ex = [MX + 0.6, MX + 5.2, MX + 9.8];
    ex.forEach((x, i) => {
      d.node(s, ['本社エッジ', '支店Aエッジ', '支店Bエッジ'][i], { kind: 'edge', x, y: y0 + 3.05, w: 1.9, h: 0.6 });
      d.ctrlLine(s, x + 0.95, y0 + 3.05, MX + 2.4, y0 + 0.6);
      d.ctrlLine(s, x + 0.95, y0 + 3.05, MX + 9.7, y0 + 0.6);
    });
    d.tunnel(s, ex[0] + 1.9, y0 + 3.35, ex[1], y0 + 3.35, { width: 3 });
    d.tunnel(s, ex[1] + 1.9, y0 + 3.35, ex[2], y0 + 3.35, { width: 3 });
    d.legend(s, [
      { fill: C.accent2, label: '制御接続(DTLS / TLS):エッジ ⇄ Manager・Controller。最初は Validator' },
      { fill: C.accent1, label: 'データ(IPsec トンネル):エッジ ⇄ エッジ。BFD で生死と品質を監視' },
    ], MX + 0.6, y0 + 3.82, { w: 10.5, rh: 0.36 });
  }

  s = d.content('例え話:SD-WANは「宅配便の会社」', '役割をイメージでつかむと、この後の用語がスッと入ります',
    'あくまでイメージです。特に「本部(Manager)や配車センター(Controller)が止まっても、トラック(エッジ)は配送を続けられる」という点は実際の性質と一致します。');
  {
    const rows = [
      ['Manager', 'manager', '本部', '全営業所のルール・設定を作り、配る。売上や配達状況もここで見る'],
      ['Validator', 'validator', '入館受付', '社員証(証明書)を確認し、許可リストにある人だけ通して行き先を案内する'],
      ['Controller', 'controller', '配車センター', '「どこに・どのルートで運べるか」の地図(経路・TLOC)を全営業所に配る'],
      ['WAN Edge', 'edge', '営業所のトラック', '実際に荷物(パケット)を運ぶ。道路(回線)の混み具合を見て道を選ぶ'],
      ['回線・トンネル', 'transport', '道路と専用レーン', '一般道(インターネット)と有料道路(MPLS)。どちらにも鍵付きの専用レーン(IPsec)'],
    ];
    rows.forEach(([a, k, b, t], i) => {
      const y = TOP + i * 0.95;
      d.node(s, a, { kind: k, x: MX, y, w: 2.3, h: 0.78, fontSize: 16 });
      d.arrow(s, MX + 2.4, y + 0.39, MX + 3.1, y + 0.39, { color: C.accent4, width: 2.25 });
      d.box(s, { x: MX + 3.2, y, w: CW - 3.2, h: 0.78, fill: C.background2 });
      d.text(s, [{ text: b, options: { bold: true, color: C.text2, fontSize: 17 } }, { text: '   ' + t, options: { fontSize: 15 } }], { x: MX + 3.4, y, w: CW - 3.6, h: 0.78, valign: 'middle' });
    });
  }

  s = d.content('このシリーズの対象バージョン', 'Catalyst SD-WAN 20.15(コントローラー)と IOS XE 17.15(エッジ)の組み合わせを扱います',
    'Cisco が推奨するリリース(2026年11月時点):コントローラー 20.15.6・20.18.5、IOS XE 17.15.6・17.18.5(いずれも Extended Maintenance)。導入時は必ず最新の推奨リリースを確認しましょう。');
  {
    const lx = MX, lw = 3.9;
    d.box(s, { x: lx, y: TOP, w: lw, h: 3.95, fill: C.background2 });
    d.text(s, 'バージョンの組み合わせ', { x: lx + 0.25, y: TOP + 0.15, w: lw - 0.5, h: 0.4, fontSize: 15, bold: true, color: C.text2 });
    d.node(s, 'コントローラー 20.15', { kind: 'manager', x: lx + 0.45, y: TOP + 0.7, w: lw - 0.9, h: 0.7, fontSize: 17, sub: 'Manager・Validator・Controller' });
    d.text(s, '⇅  番号の下2けたをそろえる', { x: lx + 0.3, y: TOP + 1.48, w: lw - 0.6, h: 0.4, fontSize: 13.5, bold: true, color: C.accent1, align: 'center' });
    d.node(s, 'IOS XE 17.15', { kind: 'edge', x: lx + 0.45, y: TOP + 1.95, w: lw - 0.9, h: 0.7, fontSize: 17, sub: 'WAN Edge(Catalyst 8000)' });
    d.text(s, '例:20.15.6 ⇔ 17.15.6\nコントローラーをエッジより先に(同じか新しく)', { x: lx + 0.3, y: TOP + 2.85, w: lw - 0.6, h: 0.95, fontSize: 12.5, color: C.accent3 });
    d.text(s, '知っておきたいポイント', { x: 4.85, y: TOP, w: 7.9, h: 0.4, fontSize: 15, bold: true, color: C.accent1 });
    d.bullets(s, [
      { head: 'Extended Maintenance', text: '長期サポートのリリース(36か月)。本番ではこれを選ぶのが基本' },
      { head: 'アップグレードの順番', text: 'Manager → Validator → Controller → エッジ の順に上げる' },
      { head: 'Configuration Group', text: '20.12 以降で本格的に使える新しい設定方法。20.15 では推奨の方法' },
      { head: 'Policy Group', text: '新しいポリシーの作り方。従来の Centralized Policy も引き続き使える' },
      { head: 'GUI の名前', text: '20.12 以降は「Control Components」など画面の名前も新しい呼び方に' },
    ], { x: 4.85, y: TOP + 0.45, w: 7.88, h: 3.5, fontSize: 14.5, paraSpaceAfter: 8 });
  }
  d.point(s, 'バージョンが違うと GUI のメニュー名や場所が変わります。手順書やドキュメントは、使うバージョンのものを見ましょう');

  // ---------------- 05 出来ること ----------------
  d.section('05', 'SD-WANで出来ること', '代表的な機能を「何がうれしいか」と一緒に見ていきます');

  s = d.content('Cisco SD-WANで出来ることの全体像', '大きく「つなぐ」「選ぶ」「守る」「見る・自動化する」の4つに分けられます',
    '次のスライドから代表的な機能を1つずつ紹介します。詳しい設定項目は資料②で説明します。');
  {
    const cols = [
      ['つなぐ', C.accent1, ['セグメンテーション(VPN)', 'ハイブリッド WAN', 'Cloud OnRamp(SaaS・IaaS)', 'マルチリージョン(MRF)']],
      ['選ぶ', C.accent2, ['アプリ認識ルーティング(AAR)', 'ローカルブレイクアウト(DIA)', 'トポロジー制御(ハブ&スポーク)', 'QoS・FEC・パケット複製']],
      ['守る', C.accent5, ['IPsec 暗号化・証明書認証', 'エンタープライズ FW', 'IPS・URL フィルタ・AMP', 'SSE / Umbrella 連携']],
      ['見る・自動化', C.accent6, ['ダッシュボード・アラーム', 'アプリの可視化(DPI)', 'Configuration Group・テンプレート', 'REST API・ワークフロー']],
    ];
    const cw = (CW - 0.6) / 4;
    cols.forEach(([h, col, items], i) => {
      const x = MX + i * (cw + 0.2);
      d.tbox(s, h, { x, y: TOP, w: cw, h: 0.6, fill: col, color: i === 1 ? C.text1 : C.background1, bold: true, fontSize: 18 });
      items.forEach((t, j) => {
        d.tbox(s, t, { x, y: TOP + 0.75 + j * 0.8, w: cw, h: 0.68, fill: C.background2, color: C.text2, fontSize: 14, bold: true });
      });
    });
  }
  d.point(s, 'まずは「VPN で分ける」「AAR で選ぶ」「DIA で直接出す」「Configuration Group で一括設定」の4つを押さえましょう');

  s = d.content('セグメンテーション(VPN)', '1本の回線の中に、互いに通信できない複数のネットワークを作ります',
    'Cisco SD-WAN の「VPN」は、いわゆるインターネット VPN のことではありません。ルーターの VRF と同じ「ルーティングテーブルの分離」を意味します。ここは混乱しやすいので注意しましょう。');
  {
    const y0 = TOP + 0.05;
    const segs = [['VPN 10 業務', C.accent1], ['VPN 20 ゲスト', C.accent2], ['VPN 30 IoT・監視カメラ', C.accent6]];
    [MX, MX + 8.6].forEach((x, k) => {
      d.box(s, { x, y: y0, w: 3.5, h: 3.4, fill: C.background2 });
      d.chip(s, k ? '支店' : '本社', { x: x + 0.2, y: y0 + 0.15, w: 1.1, fill: C.text2, color: C.background1 });
      d.node(s, 'エッジ', { kind: 'edge', x: x + (k ? 0.2 : 2.0), y: y0 + 1.45, w: 1.3, h: 0.6 });
      segs.forEach(([n, col], i) => d.tbox(s, n, { x: x + (k ? 1.65 : 0.2), y: y0 + 0.7 + i * 0.85, w: 1.65, h: 0.6, fill: col, color: i === 1 ? C.text1 : C.background1, fontSize: 11.5, bold: true }));
    });
    d.box(s, { x: MX + 3.7, y: y0 + 0.9, w: 4.7, h: 1.6, fill: C.background1, line: C.accent3 });
    d.text(s, '1本の IPsec トンネル', { x: MX + 3.7, y: y0 + 0.6, w: 4.7, h: 0.3, fontSize: 12, bold: true, color: C.accent3, align: 'center' });
    segs.forEach(([n, col], i) => d.line(s, MX + 3.7, y0 + 1.15 + i * 0.55, MX + 8.4, y0 + 1.15 + i * 0.55, { color: col, width: 4 }));
    d.text(s, 'パケットに VPN の番号(ラベル)を付けて運ぶ', { x: MX + 3.7, y: y0 + 2.6, w: 4.7, h: 0.4, fontSize: 12.5, color: C.accent3, align: 'center' });
    d.bullets(s, [
      { head: '分離', text: 'VPN が違えば、同じトンネルを通っても互いに通信できない(IP アドレスが重なっても良い)' },
      { head: '回線の集約', text: '用途ごとに回線を分けていた構成を、1本の回線にまとめられる' },
    ], { x: MX, y: y0 + 3.55, w: CW, h: 0.95, fontSize: 14.5, paraSpaceAfter: 4 });
  }

  s = d.content('アプリケーション認識ルーティング(AAR)', '回線の品質を常に測り、アプリごとの基準(SLA)を満たす回線を選びます',
    'BFD のパケットで各トンネルの遅延・損失・ジッターを測っています。既定では10分ごとの平均で判定するので、設計時はタイマーも検討します(資料②)。');
  {
    d.table(s, ['SLA クラス(例)', '遅延', '損失', 'ジッター', '対象アプリ'], [
      ['VOICE-SLA', '150 ms 以下', '1 % 以下', '30 ms 以下', '音声(DSCP 46)・Web 会議'],
      ['BUSINESS-SLA', '300 ms 以下', '5 % 以下', '—', '業務アプリ(SAP など)'],
      ['DEFAULT', '基準なし', '基準なし', '—', 'それ以外(ベストエフォート)'],
    ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.8, 2.0, 1.8, 1.8, 3.733], fontSize: 14, rowH: 0.5 });
    d.flowH(s, [
      { head: '測る', body: 'BFD で全トンネルの品質を常時測定' },
      { head: '比べる', body: 'アプリの SLA を満たすトンネルを探す' },
      { head: '選ぶ', body: '優先の色(例:mpls)が満たせばそこへ' },
      { head: '切り替える', body: '満たさなくなったら別の回線へ自動で' },
    ], { x: MX, y: TOP + 2.25, w: CW, h: 1.7, bodySize: 13.5 });
  }
  d.point(s, 'AAR は「品質の基準(SLA)」+「優先する回線(Color)」で決めます。両方の回線が基準を満たさないときの動きも決めておきます');

  s = d.content('ハイブリッドWANとロードバランス', '複数の回線を同時に使い、トンネル単位で負荷を分散します',
    'トンネルの「重み(weight)」や「優先度(preference)」を TLOC ごとに設定でき、回線の帯域に合わせた振り分けもできます。');
  d.cards(s, [
    { icon: 'FaRandom', head: 'ECMP(既定)', body: ['同じ条件の回線が複数あれば、フロー単位で分散', '1つの通信(フロー)は同じトンネルを使う'] },
    { icon: 'FaSlidersH', head: '重み・優先度', body: ['weight:帯域の比率で分散(例 3:1)', 'preference:高い方を優先して使う'] },
    { icon: 'FaHeartbeat', head: '障害時', body: ['BFD でトンネルの断を約数秒で検知', '残りのトンネルだけで通信を継続'] },
    { icon: 'FaSimCard', head: 'LTE / 5G の活用', body: ['従量課金の回線は「最後の手段」に', 'last-resort-circuit で普段は使わない'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 4, layout: 'stack', iconSize: 0.75, headSize: 16, bodySize: 14 });
  d.point(s, '「普段は全部使う、壊れたら残りで」が基本動作。細かい振り分けは AAR やデータポリシーで行います');

  s = d.content('ダイレクトインターネットアクセス(DIA)', '拠点のエッジから、NAT してそのままインターネットへ出します',
    '業務用の VPN(例:VPN 10)の中で、インターネット向けの通信だけを VPN 0 の回線へ NAT して出します。どのアプリを直接出すかはデータポリシーで決めることもできます。');
  {
    const y0 = TOP + 0.1;
    d.node(s, '支店 PC', { kind: 'host', x: MX + 0.2, y: y0 + 1.25, w: 1.5, h: 0.6 });
    d.node(s, '支店エッジ', { kind: 'edge', x: MX + 2.5, y: y0 + 1.15, w: 1.9, h: 0.8, sub: 'NAT(VPN 0)' });
    d.line(s, MX + 1.7, y0 + 1.55, MX + 2.5, y0 + 1.55, { color: C.accent3, width: 2 });
    d.cloud(s, 'インターネット', { x: MX + 5.3, y: y0 + 0.0, w: 3.0, h: 1.2, fill: C.background1 });
    d.node(s, 'SaaS\n(Microsoft 365 など)', { kind: 'host', x: MX + 9.2, y: y0 + 0.2, w: 2.6, h: 0.8 });
    d.arrow(s, MX + 4.4, y0 + 1.3, MX + 5.5, y0 + 0.7, { color: C.accent6, width: 3 });
    d.arrow(s, MX + 8.2, y0 + 0.6, MX + 9.2, y0 + 0.6, { color: C.accent6, width: 3 });
    d.cloud(s, 'オーバーレイ', { x: MX + 5.3, y: y0 + 2.0, w: 3.0, h: 1.2, fill: C.background1 });
    d.node(s, '本社(業務サーバー)', { kind: 'edge', x: MX + 9.2, y: y0 + 2.2, w: 2.6, h: 0.8 });
    d.arrow(s, MX + 4.4, y0 + 1.8, MX + 5.5, y0 + 2.5, { color: C.accent1, width: 3 });
    d.arrow(s, MX + 8.2, y0 + 2.6, MX + 9.2, y0 + 2.6, { color: C.accent1, width: 3 });
    d.legend(s, [{ fill: C.accent6, label: 'インターネット向け:拠点から直接(NAT)' }, { fill: C.accent1, label: '社内向け:IPsec トンネルで本社へ' }], MX + 0.2, y0 + 3.45, { w: 4.8 });
    d.box(s, { x: MX + 6.0, y: y0 + 3.4, w: 6.1, h: 0.85, fill: C.accent5, transparency: 85 });
    d.text(s, '直接出す通信は FW(ゾーンベース FW)や Umbrella / SSE で守る', { x: MX + 6.2, y: y0 + 3.4, w: 5.8, h: 0.85, fontSize: 14, bold: true, valign: 'middle' });
  }

  s = d.content('Cloud OnRamp', 'SaaS・パブリッククラウド・コロケーションへの接続を、自動で最適化・構築します',
    'Cloud OnRamp は Manager の機能です。SaaS 向けは HTTP の品質プローブで各出口の品質を点数(vQoE スコア)にして比べます。');
  d.cards(s, [
    { icon: 'FaCloud', head: 'Cloud OnRamp for SaaS', body: ['Microsoft 365・Webex・Salesforce などの品質を拠点ごとに測定', '直接出口とゲートウェイ拠点(本社など)の中から最適な出口を自動で選ぶ'] },
    { icon: 'FaServer', head: 'Cloud OnRamp for Multicloud', body: ['AWS・Azure・Google Cloud に仮想エッジ(C8000V)を自動構築', 'クラウドの VPC / VNet を SD-WAN のオーバーレイにつなぐ'] },
    { icon: 'FaWarehouse', head: 'Cloud OnRamp for Colocation', body: ['地域のコロケーション施設にセキュリティ機能を集約', 'FW などの仮想機能(VNF)を経由させる(サービスチェイニング)'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, layout: 'stack', iconSize: 0.75, headSize: 16.5, bodySize: 14 });
  d.point(s, 'クラウド接続は「手作業で VPN を張る」時代から「Manager で選ぶだけ」の時代へ。これも SD-WAN の大きな価値です');

  s = d.content('セキュリティ機能', 'エッジ自身が「小さな UTM」として動き、拠点のセキュリティを守ります',
    'IPS・URL フィルタ・AMP は UTD(Unified Threat Defense)という仕組みで、エッジの中のコンテナ(Snort エンジン)が動きます。メモリの多い機種が必要です。');
  d.table(s, ['機能', 'できること', '主な使いどころ'], [
    ['エンタープライズ FW', 'ゾーンベースのステートフル FW。アプリ単位の制御も可能', 'DIA の通信・VPN 間の通信の制御'],
    ['IPS / IDS', 'Snort のシグネチャで攻撃を検知・遮断', '拠点のインターネット通信の保護'],
    ['URL フィルタリング', 'カテゴリやレピュテーションで Web サイトを制限', 'ゲスト Wi-Fi・業務外サイトの制限'],
    ['AMP(マルウェア防御)', 'ファイルのレピュテーション確認とサンドボックス', 'ダウンロードされるファイルの検査'],
    ['DNS セキュリティ', 'Umbrella と連携し、危険なドメインへの名前解決をブロック', '全拠点の DNS をまとめて守る'],
    ['SSE / SIG 連携', 'クラウドのセキュリティサービスへ自動でトンネルを張る', 'SASE 構成・リモートと同じポリシー'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.6, 5.2, 4.333], fontSize: 13.5, rowH: 0.55 });
  d.point(s, '「拠点で守る(エッジのFW・IPS)」か「クラウドで守る(SSE)」か、組み合わせて設計します');

  s = d.content('品質を上げる機能', '回線の状態が悪くても、アプリが快適に使えるようにする工夫です',
    'FEC とパケット複製は帯域を余分に使うので、音声や重要なアプリだけに使うのが一般的です。');
  d.cards(s, [
    { icon: 'FaListOl', head: 'QoS', body: ['DSCP でパケットを分類し、優先キューで送る', 'キャリアのサービスクラスにも合わせられる'] },
    { icon: 'FaFirstAid', head: 'FEC(前方誤り訂正)', body: ['数パケットごとにパリティを付けて送る', '少しのロスなら再送なしで復元'] },
    { icon: 'FaClone', head: 'パケット複製', body: ['同じパケットを2つの回線に送る', 'どちらか一方が届けば OK'] },
    { icon: 'FaTachometerAlt', head: 'TCP 最適化・PMTU', body: ['SACK などで再送を減らす', 'トンネルの MTU を自動で測り分割を防ぐ'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 4, layout: 'stack', iconSize: 0.75, headSize: 16, bodySize: 14 });
  d.point(s, '「良い回線を選ぶ(AAR)」+「悪い回線でも何とか届ける(FEC・複製)」の組み合わせで体感品質を上げます');

  s = d.content('可視化と分析', '「見える」ことで、ボトルネックの発見と原因の切り分けが速くなります',
    'Catalyst SD-WAN Analytics(旧 vAnalytics)は長期の履歴データを持ち、傾向分析を行うクラウドサービスです。ThousandEyes はインターネット経路の品質を外から測るサービスです。');
  d.cards(s, [
    { icon: 'FaTachometerAlt', head: 'ダッシュボード', body: ['機器・サイト・トンネルの状態を一覧', '問題のある拠点がひと目で分かる'] },
    { icon: 'FaChartLine', head: 'トンネルの品質', body: ['遅延・損失・ジッターを時系列で表示', 'どの回線が・いつ悪いか'] },
    { icon: 'FaSearch', head: 'アプリの可視化', body: ['DPI(NBAR)でアプリを識別', 'アプリ別・拠点別の使用量'] },
    { icon: 'FaTools', head: 'トラブルシュート', body: ['ping・traceroute・パケットキャプチャ', '通信経路のシミュレーション'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 4, layout: 'stack', iconSize: 0.75, headSize: 16, bodySize: 14 });
  d.point(s, '監視はすべて Manager に集約されます。各ルーターにログインして調べる必要は大きく減ります');

  s = d.content('設定の自動化', 'ひな形(Configuration Group)を作り、デバイスごとの値だけ変えて一括で配ります',
    'Configuration Group は 20.12 以降で推奨される新しい方法です。従来のフィーチャーテンプレート + デバイステンプレートも使えますが、1台のデバイスにはどちらか一方しか使えません。');
  {
    const y0 = TOP + 0.1;
    d.node(s, 'Configuration Group\n「CG-BRANCH」', { kind: 'manager', x: MX, y: y0 + 0.6, w: 3.2, h: 1.5, fontSize: 16 });
    d.text(s, '共通の設定(ひな形)\nSystem・Transport・Service', { x: MX, y: y0 + 2.2, w: 3.2, h: 0.7, fontSize: 12.5, color: C.accent3, align: 'center' });
    d.text(s, '+', { x: MX + 3.3, y: y0 + 0.8, w: 0.6, h: 1.0, fontSize: 36, bold: true, color: C.accent3, align: 'center', valign: 'middle' });
    d.table(s, ['デバイス', 'hostname', 'system-ip', 'site-id'], [
      ['C8300-…A1B2', 'BR1-ED', '1.1.1.20', '200'],
      ['C8300-…C3D4', 'BR2-ED', '1.1.1.30', '300'],
      ['C8300-…E5F6', 'BR3-ED', '1.1.1.40', '400'],
    ], { x: MX + 4.0, y: y0 + 0.6, w: 4.6, colW: [1.5, 1.1, 1.1, 0.9], fontSize: 12, rowH: 0.37 });
    d.text(s, 'デバイスごとの値(デバイス変数)', { x: MX + 4.0, y: y0 + 2.2, w: 4.6, h: 0.35, fontSize: 12.5, color: C.accent3, align: 'center' });
    d.arrow(s, MX + 8.75, y0 + 1.35, MX + 9.55, y0 + 1.35, { color: C.accent1, width: 3 });
    ['BR1-ED', 'BR2-ED', 'BR3-ED'].forEach((n, i) => d.node(s, n, { kind: 'edge', x: MX + 9.7, y: y0 + 0.4 + i * 0.75, w: 2.0, h: 0.6 }));
    d.text(s, 'Deploy で一括配布', { x: MX + 9.5, y: y0 + 2.7, w: 2.4, h: 0.35, fontSize: 12.5, color: C.accent1, bold: true, align: 'center' });
    d.bullets(s, [
      { head: 'REST API', text: 'Manager の操作はすべて API でもできる(Python・Ansible・Terraform から自動化)' },
      { head: 'ワークフロー', text: '画面の質問に答えるだけで設定を作る「Workflows」も用意されている' },
    ], { x: MX, y: y0 + 3.3, w: CW, h: 0.95, fontSize: 14.5, paraSpaceAfter: 4 });
  }

  // ---------------- 06 基本概念 ----------------
  d.section('06', 'SD-WANの基本概念', 'SD-WAN 特有の「考え方」と用語を押さえれば、設定画面が読めるようになります');

  s = d.content('SD-WANの用語の地図', 'これから出てくる用語を「識別子」「つながり」「経路」「ルール」に分けて整理します',
    '最初は全体の位置関係だけつかめれば十分です。1つずつ次のスライドで説明します。');
  {
    const groups = [
      ['識別子(だれ?)', C.text2, [['Organization Name', '組織の名前'], ['System IP', '機器の ID'], ['Site ID', '拠点の番号']]],
      ['つながり(どこから?)', C.accent1, [['TLOC', 'トンネルの出入口'], ['Color', '回線の種類'], ['BFD', 'トンネルの監視']]],
      ['経路(どこへ?)', C.accent6, [['VPN', 'ネットワークの分離'], ['OMP', '経路を配る仕組み'], ['OMP ルート', '拠点の LAN の経路']]],
      ['ルール(どうする?)', C.accent5, [['集中型ポリシー', 'Controller が配る'], ['ローカライズドポリシー', 'エッジで効く'], ['Configuration Group', '設定のひな形']]],
    ];
    const cw = (CW - 0.6) / 4;
    groups.forEach(([h, col, items], i) => {
      const x = MX + i * (cw + 0.2);
      d.tbox(s, h, { x, y: TOP, w: cw, h: 0.6, fill: col, color: C.background1, bold: true, fontSize: 16 });
      items.forEach(([a, b], j) => {
        const y = TOP + 0.8 + j * 1.05;
        d.box(s, { x, y, w: cw, h: 0.9, fill: C.background2 });
        d.text(s, a, { x: x + 0.15, y: y + 0.05, w: cw - 0.3, h: 0.45, fontSize: 15, bold: true, color: C.text2, valign: 'middle' });
        d.text(s, b, { x: x + 0.15, y: y + 0.48, w: cw - 0.3, h: 0.38, fontSize: 13, color: C.accent3, valign: 'middle' });
      });
    });
  }

  s = d.content('識別子:Organization Name・System IP・Site ID', 'オーバーレイの中で「どの組織の・どの機器が・どの拠点にいるか」を表します',
    'System IP は IP アドレスの形をしていますが、ルーティングに使う実際のアドレスではありません。ループバックのような「機器の名札」です。管理しやすい番号計画を最初に決めましょう。');
  d.table(s, ['識別子', '意味', '例', 'ルール'], [
    ['Organization Name', 'SD-WAN の組織名。証明書にも書かれる', 'MINATO-SDWAN', { text: '全機器で完全に一致(大文字・小文字も)', options: { bold: true, color: C.accent5 } }],
    ['System IP', '機器ごとの ID(IPv4 の形)', '1.1.1.20', 'オーバーレイ全体で重複しない'],
    ['Site ID', '拠点の番号', '200', '同じ拠点の機器は同じ番号(2台構成でも同じ)'],
    ['Validator のアドレス', '最初に接続する受付の場所', '198.51.100.6', '全機器に設定。FQDN でも良い'],
    ['ホスト名', '人が見て分かる名前', 'BR1-ED', '一意にするのが望ましい'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.7, 3.6, 2.2, 3.633], fontSize: 14, rowH: 0.6 });
  d.point(s, '組織名が1文字でも違うと証明書の確認で失敗し、Validator につながりません(エラー CTORGNMMIS)');

  s = d.content('TLOCとColor', 'TLOC = トンネルの出入口(どの機器の・どの回線か)、Color = 回線の種類につける名前',
    'TLOC は Transport Location の略です。1台のエッジに回線が2本あれば TLOC も2つ。エッジ間のトンネルは「TLOC と TLOC の組み合わせ」の数だけ作られます。');
  {
    const y0 = TOP + 0.05;
    d.box(s, { x: MX, y: y0, w: 5.6, h: 2.65, fill: C.background2 });
    d.node(s, 'BR1-ED', { kind: 'edge', x: MX + 0.3, y: y0 + 0.9, w: 1.6, h: 0.8, sub: 'System IP 1.1.1.20' });
    d.tbox(s, 'TLOC ①\n1.1.1.20 + mpls + ipsec', { x: MX + 2.5, y: y0 + 0.3, w: 2.9, h: 0.85, fill: C.accent3, color: C.background1, fontSize: 12.5, bold: true });
    d.tbox(s, 'TLOC ②\n1.1.1.20 + biz-internet + ipsec', { x: MX + 2.5, y: y0 + 1.5, w: 2.9, h: 0.85, fill: C.accent1, color: C.background1, fontSize: 12.5, bold: true });
    d.line(s, MX + 1.9, y0 + 1.15, MX + 2.5, y0 + 0.72, { color: C.accent3, width: 2 });
    d.line(s, MX + 1.9, y0 + 1.45, MX + 2.5, y0 + 1.92, { color: C.accent1, width: 2 });
    d.text(s, 'TLOC = System IP + Color + カプセル化', { x: MX, y: y0 + 2.7, w: 5.6, h: 0.4, fontSize: 14, bold: true, color: C.text2, align: 'center' });
    d.table(s, ['Color の種類', '例', '特徴'], [
      ['プライベート', 'mpls・metro-ethernet・private1〜6', 'NAT のない閉域網。相手のプライベートアドレスでトンネル'],
      ['パブリック', 'biz-internet・public-internet・lte・3g・blue・gold など', 'NAT がある前提。外側のアドレスでトンネル'],
    ], { x: MX + 5.9, y: y0, w: CW - 5.9, colW: [1.45, 2.4, 2.383], fontSize: 12.5, rowH: 0.55 });
    d.bullets(s, [
      { head: 'restrict', text: '同じ Color どうしだけトンネルを作る(例:mpls は mpls とだけ)' },
      { head: '色は名前だけ', text: '速度や品質を決めるものではない。ポリシーで「この色を優先」と使う' },
    ], { x: MX + 5.9, y: y0 + 1.95, w: CW - 5.9, h: 1.3, fontSize: 13.5, paraSpaceAfter: 5 });
  }
  d.point(s, 'Color の付け方は全拠点で統一します。「この回線は biz-internet」と決めておくと、ポリシーで回線を選べるようになります');

  s = d.content('VPN(VPN 0・VPN 512・サービスVPN)', 'エッジの中は番号で区切られた複数の「VPN(=VRF)」に分かれています',
    'IOS XE のエッジでは、VPN 0 はグローバルのルーティングテーブル、VPN 512 は Mgmt-intf という VRF、サービス VPN 10 は vrf definition 10 として設定されます。');
  {
    const rows = [
      ['VPN 0', 'トランスポート VPN', C.accent3, 'WAN 回線(アンダーレイ)をつなぐ。制御接続とトンネルはここから出る。インターネットや MPLS のアドレスを持つ'],
      ['VPN 512', '管理用 VPN', C.accent2, '帯域外の管理用(マネジメントポート)。オーバーレイには載せない'],
      ['VPN 1〜511、513〜', 'サービス VPN', C.accent1, '拠点の LAN(ユーザーの通信)。オーバーレイを通って他拠点の同じ番号の VPN とつながる'],
    ];
    rows.forEach(([n, t, col, b], i) => {
      const y = TOP + i * 1.22;
      d.tbox(s, n, { x: MX, y, w: 2.6, h: 1.05, fill: col, color: i === 1 ? C.text1 : C.background1, bold: true, fontSize: 17 });
      d.tbox(s, t, { x: MX + 2.75, y, w: 2.5, h: 1.05, fill: C.background2, color: C.text2, bold: true, fontSize: 15 });
      d.box(s, { x: MX + 5.4, y, w: CW - 5.4, h: 1.05, fill: C.background2 });
      d.text(s, b, { x: MX + 5.6, y, w: CW - 5.8, h: 1.05, fontSize: 14.5, valign: 'middle' });
    });
  }
  d.point(s, '「VPN 0 = 外(回線)、サービス VPN = 中(LAN)」。外と中がはっきり分かれているので、LAN の経路がインターネットに漏れません');

  s = d.content('OMP(Overlay Management Protocol)', 'Controller とエッジの間で、経路・TLOC・サービスの情報をやり取りするプロトコル',
    'OMP は BGP によく似ています。エッジは自分の LAN の経路を Controller に送り(advertise)、Controller はそれを他のエッジに配ります。エッジどうしは直接 OMP を話しません。');
  {
    d.table(s, ['OMP が運ぶ情報', '中身', '例'], [
      ['OMP ルート', '各拠点の LAN(サービス VPN)の経路', 'VPN 10 の 192.168.20.0/24 は TLOC(1.1.1.20, mpls)の先にある'],
      ['TLOC ルート', '各エッジの TLOC(トンネルの出入口)とそのアドレス', '1.1.1.20 の mpls は 172.31.0.6、biz-internet は 203.0.113.6'],
      ['サービスルート', 'FW などのサービスがどこにあるか', 'サービスチェイニングで使う'],
    ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.4, 4.2, 5.533], fontSize: 13.5, rowH: 0.55 });
    d.flowH(s, [
      { head: 'エッジが送る', body: '自拠点の connected・static・OSPF の経路を OMP へ' },
      { head: 'Controller が集める', body: 'ポリシーを適用して、配る相手を決める' },
      { head: 'エッジが受け取る', body: 'OMP ルート(コード m)としてルーティングテーブルへ' },
    ], { x: MX, y: TOP + 2.35, w: CW, h: 1.6, bodySize: 13.5 });
  }
  d.point(s, '「OMP ルート(行き先)」と「TLOC ルート(入口)」がそろって、はじめてトンネル経由の経路が使えるようになります');

  s = d.content('BFD:トンネルの生死と品質を測る', 'すべての IPsec トンネルの上で BFD が動き、断線と品質(遅延・損失・ジッター)を測ります',
    '既定では hello 間隔 1 秒 × 7 回(約 7 秒)で断を判定します。AAR 用の品質は app-route の poll-interval(既定 10 分)ごとの平均で判定します。');
  d.cards(s, [
    { icon: 'FaHeartbeat', head: '生死の確認', body: ['トンネルごとに BFD の hello を送り合う', '返事がなければそのトンネルを down に', 'そのトンネルを使っていた通信は別のトンネルへ'] },
    { icon: 'FaChartLine', head: '品質の測定', body: ['BFD パケットで遅延・損失・ジッターを測定', '結果は AAR の判断と Manager のグラフに使う', 'トンネルの数 = TLOC の組み合わせ'] },
    { icon: 'FaProjectDiagram', head: 'トンネルの数', body: ['フルメッシュでは拠点 n の場合 n(n-1)/2 本 × 色の組み合わせ', 'restrict やハブ&スポークで本数を減らせる'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, layout: 'stack', iconSize: 0.75, headSize: 16.5, bodySize: 14 });
  d.point(s, 'show sdwan bfd sessions で「どのトンネルが up か」を確認するのが、SD-WAN のトラブルシュートの基本です');

  s = d.content('エッジがSD-WANに参加するまで(オンボーディング)', '受付(Validator)→ 本部(Manager)と司令塔(Controller)の順に接続します',
    'それぞれの段階で「証明書・組織名・許可リスト」がチェックされます。どこで止まっているかは show sdwan control connection-history のエラーコードで分かります。');
  d.flowH(s, [
    { head: 'Validator へ', body: ['設定の vbond のアドレスへ DTLS で接続', '証明書・組織名・WAN Edge リストを確認'] },
    { head: '案内を受ける', body: ['Manager と Controller の場所を教わる', 'Validator との接続は一時的'] },
    { head: 'Manager へ', body: ['制御接続(1本)を張る', '設定(Configuration Group)を受け取る'] },
    { head: 'Controller へ', body: ['TLOC ごとに制御接続(既定2台)', 'OMP で経路・TLOC・鍵を受け取る'] },
    { head: 'トンネル', body: ['他拠点との IPsec トンネルを作成', 'BFD が up で通信開始'], fill: C.accent1, numFill: C.accent2 },
  ], { x: MX, y: TOP + 0.05, w: CW, h: 3.95, bodySize: 13.5, gap: 0.3 });

  s = d.content('証明書とWAN Edgeリスト(許可リスト)', '「本物の機器か」と「参加を許可した機器か」を、2つの仕組みでチェックします',
    'Catalyst 8000 などの機器は、製造時に Cisco の証明書(SUDI)をハードウェアに持っています。コントローラーの証明書は Manager から発行・インストールします(Cisco PKI など)。');
  d.compare(s,
    { head: '証明書(本物か?)', icon: 'FaCertificate', color: C.text2, items: [
      { head: 'エッジ', text: '製造時に入っている SUDI 証明書(シャーシ番号・シリアル)' },
      { head: 'コントローラー', text: 'Manager で CSR を作り、CA(Cisco PKI など)で署名' },
      { head: '組織名', text: 'コントローラーの証明書には組織名が入る' },
    ] },
    { head: 'WAN Edge リスト(許可したか?)', icon: 'FaClipboardList', color: C.accent1, items: [
      { head: '中身', text: '参加を許可するエッジのシャーシ番号とシリアルの一覧' },
      { head: '入手', text: 'Cisco の Smart Account(PnP Connect)と同期 / ファイルをアップロード' },
      { head: '状態', text: 'Valid・Staging・Invalid。Send to Controllers で Validator と Controller へ配る' },
    ] },
    { x: MX, y: TOP, w: CW, h: 3.95, fontSize: 14.5, psa: 8 });
  d.point(s, '許可リストに無い・送っていない機器は Validator で止まります(エラー SERNTPRES・BIDNTVRFD)。盗まれた機器も参加できません');

  s = d.content('ポリシーの考え方', '「どこで効くか」と「何を制御するか」の2つの軸で分類されます',
    'Configuration Group / Policy Group を使う新しい方法でも、考え方は同じです。資料②で種類ごとに詳しく説明します。');
  {
    const x0 = MX + 2.2, cw = (CW - 2.2 - 0.2) / 2, rh = 1.75;
    d.tbox(s, 'コントロールポリシー\n(経路・TLOC を制御)', { x: x0, y: TOP, w: cw, h: 0.7, fill: C.text2, color: C.background1, bold: true, fontSize: 14 });
    d.tbox(s, 'データポリシー\n(パケットを制御)', { x: x0 + cw + 0.2, y: TOP, w: cw, h: 0.7, fill: C.accent1, color: C.background1, bold: true, fontSize: 14 });
    d.tbox(s, '集中型\n(Controller が配る)', { x: MX, y: TOP + 0.85, w: 2.05, h: rh, fill: C.background2, color: C.text2, bold: true, fontSize: 14 });
    d.tbox(s, 'ローカライズド\n(エッジで効く)', { x: MX, y: TOP + 0.85 + rh + 0.15, w: 2.05, h: rh, fill: C.background2, color: C.text2, bold: true, fontSize: 14 });
    const cells = [
      ['トポロジー(ハブ&スポーク)', 'どの拠点とどの拠点がトンネルを作るか。配る経路・TLOC を選ぶ'],
      ['AAR・トラフィック制御・DIA', 'アプリごとに回線を選ぶ、特定の通信を直接インターネットへ、など'],
      ['ルートポリシー', 'OSPF・BGP などから OMP に入れる経路の制御'],
      ['QoS・ACL', 'キューイング・帯域制御・パケットのフィルタ'],
    ];
    cells.forEach(([h, b], i) => {
      const x = x0 + (i % 2) * (cw + 0.2), y = TOP + 0.85 + Math.floor(i / 2) * (rh + 0.15);
      d.box(s, { x, y, w: cw, h: rh, fill: C.background1, line: C.accent4 });
      d.text(s, h, { x: x + 0.2, y: y + 0.15, w: cw - 0.4, h: 0.45, fontSize: 15.5, bold: true, color: C.accent1 });
      d.text(s, b, { x: x + 0.2, y: y + 0.65, w: cw - 0.4, h: rh - 0.8, fontSize: 14 });
    });
  }

  s = d.content('設定の考え方:Manager モードと CLI モード', 'エッジの設定は Manager から配るのが基本。CLI で直接設定する方法は例外です',
    'Manager から Configuration Group やテンプレートで管理されているエッジは「Manager(vManage)モード」になり、CLI からの設定変更はできなくなります。設定の二重管理を防ぐためです。');
  d.compare(s,
    { head: 'Manager モード(推奨)', icon: 'FaDesktop', color: C.accent1, items: [
      { head: '方法', text: 'Configuration Group(またはテンプレート)を作り、デバイスに関連付けて Deploy' },
      { head: '良い点', text: '全拠点の設定がそろう。変更も一括。失敗したら自動でロールバック' },
      { head: '注意', text: 'CLI からは変更できない(変更は Manager で)' },
    ] },
    { head: 'CLI モード', icon: 'FaTerminal', color: C.accent3, items: [
      { head: '方法', text: 'エッジにログインして config-transaction → 設定 → commit' },
      { head: '使う場面', text: '初期の検証・学習・トラブル時の確認' },
      { head: '注意', text: '台数が増えると管理できない。本番は Manager モードに' },
    ] },
    { x: MX, y: TOP, w: CW, h: 3.95, fontSize: 14.5, psa: 8 });
  d.point(s, '本番の運用は「Manager で作って配る」。CLI は「確認(show コマンド)」に使う、と覚えましょう');

  s = d.content('通信の流れ:支店の PC から本社のサーバーへ', 'ここまでの用語を使って、1つのパケットの旅をたどってみましょう',
    'エッジは宛先ごとに「どの TLOC へ・どのトンネルで送るか」を、OMP で受け取った情報と BFD の状態、ポリシーから決めています。');
  d.stepsV(s, [
    { head: 'PC がパケットを送る', body: 'BR1-PC(VPN 10)→ 宛先 192.168.10.10(本社サーバー)。既定のゲートウェイは BR1-ED' },
    { head: 'エッジが経路を引く', body: 'VPN 10 のテーブルに OMP ルート「192.168.10.0/24 → HUB-ED(1.1.1.10)」がある' },
    { head: 'トンネルを選ぶ', body: 'HUB-ED の TLOC は mpls と biz-internet の2つ。BFD が up のトンネルの中から、ポリシー(AAR)で選ぶ' },
    { head: 'IPsec で包んで送る', body: 'VPN 10 のラベルを付けて暗号化。外側のヘッダーは MPLS なら 172.31.0.6 → 172.31.0.2' },
    { head: '本社のエッジが届ける', body: 'HUB-ED が復号し、ラベルを見て VPN 10 のテーブルでサーバーへ転送' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, headW: 3.0, bodySize: 14 });
  d.point(s, '「OMP で行き先を知り、TLOC と BFD で入口を選び、IPsec で運ぶ」― これが SD-WAN のデータの流れのすべてです');

  // ---------------- 07 用語集・まとめ ----------------
  d.section('07', '用語集・まとめ', '覚えておきたい用語と、この資料の振り返り');

  s = d.content('用語集①', 'まずはこの12個を押さえましょう');
  d.table(s, ['用語', '意味'], [
    ['SD-WAN', 'ソフトウェアで複数の WAN 回線をまとめて制御する技術'],
    ['アンダーレイ / オーバーレイ', '物理的な回線 / その上に IPsec で作る仮想的な WAN'],
    ['SD-WAN Manager(vManage)', '設定・監視の GUI と API(マネジメントプレーン)'],
    ['SD-WAN Validator(vBond)', '最初の接続先。認証と案内、NAT 越えの支援(オーケストレーション)'],
    ['SD-WAN Controller(vSmart)', 'OMP で経路・TLOC・ポリシー・鍵を配る(コントロールプレーン)'],
    ['WAN Edge(cEdge)', '拠点のルーター。IPsec でパケットを運ぶ(データプレーン)'],
    ['Organization Name', '組織名。全機器で完全に一致させる'],
    ['System IP', '機器ごとの ID(IPv4 の形をした名札)'],
    ['Site ID', '拠点の番号。同じ拠点の機器は同じ番号'],
    ['TLOC', 'トンネルの出入口(System IP + Color + カプセル化)'],
    ['Color', '回線の種類につける名前(mpls・biz-internet など)'],
    ['VPN', 'ルーティングテーブルの分離(= VRF)。0 = 回線、512 = 管理、その他 = サービス'],
  ], { x: MX, y: TOP - 0.15, w: CW, colW: [3.6, 8.533], fontSize: 13.5, rowH: 0.41 });

  s = d.content('用語集②', '慣れてきたらこの12個も');
  d.table(s, ['用語', '意味'], [
    ['OMP', 'Controller とエッジが経路・TLOC・サービスをやり取りするプロトコル'],
    ['BFD', 'トンネルの生死と品質(遅延・損失・ジッター)を測る仕組み'],
    ['AAR', 'Application-Aware Routing。アプリと品質(SLA)に応じて回線を選ぶ'],
    ['SLA クラス', 'アプリに必要な品質の基準(遅延・損失・ジッターのしきい値)'],
    ['DIA / LBO', '拠点から直接インターネットへ出すこと(ローカルブレイクアウト)'],
    ['ZTP / PnP', '電源と回線をつなぐだけで、機器が自動で設定を受け取る仕組み'],
    ['WAN Edge リスト', '参加を許可するエッジの一覧。Validator と Controller に配る'],
    ['DTLS / TLS', '制御接続の暗号化方式。DTLS は UDP 12346 が既定'],
    ['Configuration Group', '設定のひな形。プロファイルとデバイス変数で構成(20.12 以降)'],
    ['集中型 / ローカライズドポリシー', 'Controller が配るポリシー / エッジで効くポリシー(QoS・ACL)'],
    ['Cloud OnRamp', 'SaaS・IaaS・コロケーションへの接続を最適化・自動化する機能'],
    ['SASE / SSE', 'SD-WAN とクラウドのセキュリティを統合した考え方 / そのセキュリティ部分'],
  ], { x: MX, y: TOP - 0.15, w: CW, colW: [3.6, 8.533], fontSize: 13.5, rowH: 0.41 });

  s = d.content('まとめ', 'この資料で学んだことを振り返りましょう',
    '次の資料②では、TLOC・Color・VPN・OMP・BFD・ポリシー・Configuration Group などの項目を、設定画面で見る名前と一緒に1つずつ詳しく見ていきます。');
  d.cards(s, [
    { num: 1, head: 'SD-WANとは', body: '複数の WAN 回線を、ソフトウェア(コントローラー)でまとめて賢く制御する仕組み' },
    { num: 2, head: '目的', body: '回線の有効活用・アプリ単位の経路制御・クラウド直結・ゼロタッチ・一元管理・セキュリティ' },
    { num: 3, head: '構成要素', body: 'Manager(管理)・Validator(受付)・Controller(司令塔)・WAN Edge(運び手)' },
    { num: 4, head: '出来ること', body: 'VPN・AAR・DIA・Cloud OnRamp・セキュリティ・可視化・Configuration Group' },
    { num: 5, head: '基本概念', body: 'System IP・Site ID・TLOC・Color・VPN・OMP・BFD・ポリシー' },
    { num: 6, head: '次の一歩', body: '資料②で各項目を、資料③で構築の流れを学び、ラボで実際に動かす' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, gap: 0.25, iconSize: 0.55, headSize: 16, bodySize: 14 });

  d.end('おつかれさまでした', [
    '次は 資料② SD-WANの各機能・各項目',
    'その次は 資料③ 設定・構築の流れ',
    'サンドボックスの「SD-WAN 構築ラボ」で、手順書を見ながら一から動かしてみましょう',
    '用語に迷ったら、この資料の用語集に戻って確認しましょう',
  ]);

  await d.save('/home/claude/sdwan/out/SD-WAN入門①_SD-WANとは・目的・構成要素・出来ること・概念.pptx');
  console.log('saved', d.fixedPPr);
})().catch((e) => { console.error(e); process.exit(1); });
