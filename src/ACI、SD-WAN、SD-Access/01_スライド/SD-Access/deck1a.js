// Deck 1 part A: 導入・キャンパスLANのおさらい・SD-Accessとは・目的とメリット
const { MX, CW, TOP } = require('./lib');
module.exports = function (d, S) {
  const C = d.C;
  let s;
  d.title({
    kicker: 'Cisco SD-Access 学習シリーズ 1 / 3',
    title: 'Cisco SD-Access\n入門 ①',
    subtitle: 'SD-Accessとは・目的・構成要素・\n出来ること・基本概念',
    meta: '対象バージョン:Catalyst Center 2.3.7 / ISE 3.3 / Catalyst 9000(IOS XE)\n想定読者:SD-Access を初めて学ぶ方',
    notes: 'このシリーズは3つの資料で構成されています。本資料①では SD-Access の全体像をつかむことを目的にしています。細かい設定値よりも「なぜ・何のために」を重視して読んでください。',
  });

  S.intro('SD-Access の全体像を「なぜ → 何で → 何ができて → どう考えるか」の順に押さえます', [
    'SD-Access が「何のための仕組みか」を自分の言葉で説明できる',
    'Catalyst Center・ISE・ファブリックの各ノードの役割が分かる',
    'SD-Access で出来ること(代表的な機能)をイメージできる',
    'LISP・VXLAN・SGT・VN など SD-Access 特有の「考え方」が分かる',
  ], 0, '最初から全部覚える必要はありません。用語が出てきたら最後の用語集に戻って確認しながら読み進めてください。');

  d.agenda('目次', 'この資料は7つの章で構成されています', [
    { no: '01', title: 'キャンパスLANのおさらい', desc: 'VLAN と ACL で作る従来のキャンパス、その課題' },
    { no: '02', title: 'SD-Accessとは', desc: '一言でいうと? ファブリック、3つのプレーン、従来との違い' },
    { no: '03', title: 'SD-Accessの目的とメリット', desc: 'なぜ SD-Access を使うのか ― 6つの目的と注意点' },
    { no: '04', title: 'SD-Accessを構成する要素', desc: 'Catalyst Center・ISE・コントロールプレーン・ボーダー・エッジ' },
    { no: '05', title: 'SD-Accessで出来ること', desc: '自動化・VN と SGT の分離・どこでも同じポリシー・アシュアランス' },
    { no: '06', title: 'SD-Accessの基本概念', desc: 'アンダーレイ/オーバーレイ・EID と RLOC・LISP・VXLAN・SGT' },
    { no: '07', title: '用語集・まとめ', desc: '覚えておきたい用語と振り返り' },
  ]);

  // ---------------- 01 キャンパスLANのおさらい ----------------
  d.section('01', 'キャンパスLANのおさらい', 'SD-Access の前に、従来のキャンパス LAN の作り方と課題を確認しよう');

  s = d.content('キャンパス LAN とは', '本社や工場など「1つの敷地(キャンパス)」の中で、PC・電話・プリンター・無線をつなぐネットワーク');
  {
    const layers = [
      ['コア', 'ビル全体・データセンター・WAN をつなぐ高速な中心', C.text2],
      ['ディストリビューション', 'フロアのスイッチを集約し、ルーティングとポリシーを担当', C.accent3],
      ['アクセス', '端末(PC・電話・AP)が直接つながる。フロアごとに設置', C.accent1],
    ];
    layers.forEach(([h, b, col], i) => {
      const y = TOP + 0.1 + i * 1.25;
      d.box(s, { x: MX, y, w: 6.3, h: 1.05, fill: col });
      d.text(s, h, { x: MX + 0.2, y, w: 2.6, h: 1.05, fontSize: 17, bold: true, color: C.background1, valign: 'middle' });
      d.text(s, b, { x: MX + 2.75, y, w: 3.45, h: 1.05, fontSize: 13, color: C.background1, valign: 'middle' });
    });
    d.bullets(s, [
      { head: '3 層構成が基本', text: '小さな拠点はコアとディストリビューションをまとめた 2 層も多い' },
      { head: 'VLAN で部署を分ける', text: '営業 VLAN・開発 VLAN・ゲスト VLAN… をアクセス〜ディストリビューションに広げる' },
      { head: 'ACL で通信を制限', text: '「ゲストは社内サーバーに行かせない」をディストリビューションの ACL で書く' },
      { head: '設定は 1 台ずつ CLI', text: 'スイッチが増えるほど作業と間違いが増える' },
    ], { x: 7.2, y: TOP, w: 5.5, h: 4.0, fontSize: 14.5 });
    d.point(s, 'SD-Access も「キャンパス LAN を作る仕組み」です。置き換えるのは配線ではなく「作り方と管理の仕方」です');
  }

  s = d.content('従来のセグメンテーション:VLAN と ACL', '「誰が・どこに・行ってよいか」を IP アドレスと VLAN の組み合わせで表現していた');
  {
    d.table(s, ['部署・用途', 'VLAN', 'サブネット', 'ACL(ディストリビューション)'], [
      ['社員', '10', '10.1.10.0/24', 'すべて許可'],
      ['委託先', '20', '10.1.20.0/24', '社員の PC(10.1.10.0/24)へは拒否'],
      ['プリンター', '30', '10.1.30.0/24', '委託先(10.1.20.0/24)からは拒否'],
      ['ゲスト', '99', '10.1.99.0/24', '社内(10.0.0.0/8)へは拒否・インターネットのみ'],
    ], { x: MX, y: TOP, w: 7.4, colW: [1.6, 0.9, 1.9, 3.0], fontSize: 13 });
    d.bullets(s, [
      { head: 'ポリシーが IP アドレスに縛られる', text: '委託先の人が社員の席に座ると、社員の VLAN・権限になってしまう' },
      { head: 'ACL がどんどん長くなる', text: '部署 × 部署 の組み合わせだけ行が増え、どこにも書いてあるか分からなくなる' },
      { head: '変更が怖い', text: '1 行変えると誰に影響するか、全部読まないと分からない' },
    ], { x: 8.25, y: TOP, w: 4.45, h: 4.2, fontSize: 14 });
    d.point(s, 'SD-Access では「IP アドレス」ではなく「グループ(SGT)」でポリシーを書きます(第 6 章)');
  }

  S.cards('従来型キャンパス LAN の課題', '規模が大きくなるほど、次の 6 つが重くのしかかります', [
    { icon: 'FaTools', head: '設定作業が多い', body: 'VLAN・SVI・ACL・認証…をスイッチ 1 台ずつ CLI で設定。台数分の手間と入力ミス' },
    { icon: 'FaProjectDiagram', head: 'VLAN の広がりと STP', body: '同じ VLAN を複数フロアに広げるとループ対策の STP が複雑に。障害範囲も広い' },
    { icon: 'FaListUl', head: 'ACL の肥大化', body: '部署の組み合わせごとに行が増え、管理しきれない' },
    { icon: 'FaUserTag', head: 'IP 依存のポリシー', body: '「どのポートにつないだか」で権限が決まる。人ではなく場所に縛られる' },
    { icon: 'FaWalking', head: '移動・増設に弱い', body: '席替え・フロア増設のたびに VLAN と ACL の見直し' },
    { icon: 'FaEyeSlash', head: '状態が見えにくい', body: '「つながらない」の原因が端末・認証・DHCP・経路のどこか、調べるのに時間がかかる' },
  ], { cols: 3, point: 'SD-Access はこの 6 つを「コントローラーによる自動化」と「ID ベースのポリシー」で解決しようとする仕組みです' });

  S.tbl('例:部署を 1 つ増やすときの作業', '従来と SD-Access で、作業の量と場所を比べてみます', ['作業', '従来のキャンパス LAN', 'SD-Access'], [
    ['VLAN・サブネット', '全アクセス・ディストリのスイッチに VLAN、SVI を手で追加', 'Catalyst Center で IP プールを追加し VN に割り当て → 全エッジに自動展開'],
    ['アクセス制御', '各ディストリビューションの ACL に行を追加', 'Catalyst Center のマトリクスでグループ同士のセルを設定 → ISE 経由で全エッジへ'],
    ['端末の収容', 'ポートごとに VLAN を設定(席替えのたびに変更)', '認証で自動的に VLAN と SGT が決まる(どのポートでもよい)'],
    ['確認', '各スイッチで show コマンド', 'Assurance で全体の状態とクライアントを確認'],
  ], { colW: [2.0, 5.0, 5.133], fs: 13, point: '台数が増えても「設定する場所は Catalyst Center 1 か所」というのが最大の違いです' });

  // ---------------- 02 SD-Accessとは ----------------
  d.section('02', 'SD-Accessとは', 'まずは「SD-Access って何者?」を一言で言えるようになろう');

  s = d.content('SD-Access を一言でいうと', '「Catalyst Center で“やりたいこと”を決めると、キャンパス全体に自動で設定し、誰がどこにつないでも同じルールで守ってくれる仕組み」');
  d.cards(s, [
    { icon: 'FaMagic', head: 'Software-Defined', body: 'スイッチを 1 台ずつ設定せず、コントローラー(Catalyst Center)からまとめて作る' },
    { icon: 'FaDoorOpen', head: 'Access', body: '端末が最初につながる「アクセス」を含むキャンパス LAN 全体が対象' },
    { icon: 'FaIdBadge', head: 'ID ベース', body: 'つないだ人・機器を認証(ISE)し、その ID に合ったネットワークとルールを自動で割り当てる' },
  ], { x: MX, y: TOP, w: CW, h: 2.6, cols: 3 });
  d.bullets(s, [
    'Cisco のキャンパス向け SDN ソリューション。Catalyst Center(旧 DNA Center)・ISE・Catalyst 9000 スイッチを組み合わせて使う',
    'インテントベースネットワーク(IBN:意図に基づくネットワーク)の代表例',
  ], { x: MX, y: TOP + 2.8, w: CW, h: 1.2, fontSize: 15 });
  d.point(s, 'キーワードは「自動化」「セグメンテーション(分離)」「ID ベースのポリシー」「見える化(アシュアランス)」の 4 つ');

  S.cmp('SDN・インテントベースネットワークとの関係', 'SD-Access は「キャンパス版の SDN」です。ACI(データセンター)・SD-WAN(WAN)と並ぶ兄弟分', {
    head: 'SDN(Software-Defined Networking)', items: ['ネットワークをソフトウェア(コントローラー)で集中管理する考え方', '制御(どう動かすか)とデータ転送を分ける', 'ACI・SD-WAN・SD-Access はどれも Cisco の SDN'],
  }, {
    head: 'インテントベース(IBN)', color: C.accent1, items: [{ head: '意図を書く', text: '「委託先は社員の PC に入れない」' }, { head: '変換・展開', text: 'コントローラーが機器の設定に変換して配る' }, { head: '確認', text: 'Assurance が意図どおり動いているか見張る' }],
  }, { point: '機器の設定(How)ではなく、やりたいこと(What)を書く ― これが SD-Access の考え方の出発点です' });

  s = d.content('ファブリック:アンダーレイとオーバーレイ', 'SD-Access のスイッチ群は「ファブリック」と呼ばれ、2 階建ての構造になっています');
  {
    d.box(s, { x: MX, y: TOP + 0.1, w: 6.6, h: 1.7, fill: C.accent1 });
    d.text(s, 'オーバーレイ(論理のネットワーク)', { x: MX + 0.2, y: TOP + 0.15, w: 6.2, h: 0.45, fontSize: 16, bold: true, color: C.background1 });
    d.text(s, '端末のネットワーク。VN(仮想ネットワーク)ごとに分かれ、スイッチ同士は VXLAN のトンネルでつながる。端末の場所は LISP で管理', { x: MX + 0.2, y: TOP + 0.6, w: 6.2, h: 1.1, fontSize: 13, color: C.background1 });
    d.box(s, { x: MX, y: TOP + 2.05, w: 6.6, h: 1.7, fill: C.text2 });
    d.text(s, 'アンダーレイ(物理のネットワーク)', { x: MX + 0.2, y: TOP + 2.1, w: 6.2, h: 0.45, fontSize: 16, bold: true, color: C.background1 });
    d.text(s, 'スイッチ同士をつなぐ配線とルーティング(IS-IS)。各スイッチの Loopback0 に届けばよいだけのシンプルなネットワーク。LAN Automation で自動構築できる', { x: MX + 0.2, y: TOP + 2.55, w: 6.2, h: 1.1, fontSize: 13, color: C.background1 });
    d.bullets(s, [
      { head: '役割分担', text: 'アンダーレイは「スイッチ同士が届くこと」だけを担当。部署やポリシーはすべてオーバーレイ側' },
      { head: 'VLAN を広げない', text: 'スイッチ間はすべてルーティング(L3)。STP のループの心配がなくなる' },
      { head: '同じ考え方', text: 'ACI(VXLAN)・SD-WAN(IPsec トンネル)も「物理の上に論理を重ねる」構造' },
    ], { x: 7.5, y: TOP, w: 5.2, h: 4.0, fontSize: 14 });
    d.point(s, '「物理はシンプルに、複雑なことは論理(オーバーレイ)でやる」― SDN 共通の設計です');
  }

  S.cards('3 つのプレーン', 'SD-Access のファブリックは、3 つの技術を組み合わせて動きます', [
    { icon: 'FaMapMarkedAlt', head: 'コントロールプレーン:LISP', body: ['「どの端末がどのスイッチの下にいるか」をデータベースで管理', '端末の場所(EID)とスイッチ(RLOC)の対応表'] },
    { icon: 'FaExchangeAlt', head: 'データプレーン:VXLAN', body: ['端末のフレームをカプセル化してスイッチ間を運ぶ', 'ヘッダーに VN の番号と SGT を載せる'] },
    { icon: 'FaUserShield', head: 'ポリシープレーン:TrustSec(SGT)', body: ['端末にグループのタグ(SGT)を付ける', 'グループ同士で許可・拒否(SGACL)'] },
  ], { cols: 3, layout: 'stack', point: '+ 管理プレーン:Catalyst Center(設定・自動化・アシュアランス)が、この 3 つをまとめて操作します' });

  S.cmp('従来のキャンパス LAN と SD-Access', '何が変わり、何が変わらないのかを整理します', {
    head: '従来のキャンパス LAN', items: ['スイッチを 1 台ずつ CLI で設定', 'VLAN を広げて L2 で端末をつなぐ', 'ポリシーは IP アドレスと ACL', 'ポートごとに VLAN を固定', '状態は各スイッチで個別に確認'],
  }, {
    head: 'SD-Access', color: C.accent1, items: [{ head: 'Catalyst Center', text: 'から一括で設定・自動化' }, { head: 'L3 ルーテッド', text: '+ VXLAN で論理ネットワーク' }, { head: 'SGT', text: 'でグループ同士のポリシー' }, { head: '認証', text: 'で VLAN・SGT が自動で決まる' }, { head: 'Assurance', text: 'で全体の健康状態を一画面で' }],
  }, { point: '変わらないもの:物理の配線、Catalyst スイッチ、IP の基本。「作り方と管理の仕方」が変わります' });

  S.tbl('製品名の移り変わり', '資料や Web 記事で名前が違っても、同じものを指していることが多いので注意', ['いまの名前', '以前の名前', 'メモ'], [
    ['Catalyst Center', 'Cisco DNA Center(DNAC)', '2023 年(2.3.7 系)から名称変更。CLI や設定の中には「dnac-」の名前が残る'],
    ['Catalyst Center Advantage / Essentials', 'DNA Advantage / Essentials', 'スイッチのソフトウェアライセンス。SD-Access には Advantage が必要'],
    ['Identity Services Engine(ISE)', '(変わらず)', '認証・認可・TrustSec(SGT)のサーバー'],
    ['Security Group Tag(SGT)', 'Scalable Group Tag', 'どちらも SGT。Catalyst Center の画面では Scalable Group'],
    ['Catalyst 9000 シリーズ', 'Catalyst 3850 / 4500 など', 'ファブリックのノードは主に Catalyst 9000(IOS XE)'],
  ], { colW: [3.2, 3.2, 5.733], fs: 13 });

  // ---------------- 03 目的とメリット ----------------
  d.section('03', 'SD-Accessの目的とメリット', 'SD-Access を導入すると何がうれしいのか? 6つの目的で整理します');

  S.cards('SD-Access の 6 つの目的', '第 1 章の課題に、それぞれ答えを出しています', [
    { num: 1, head: '自動化', body: 'アンダーレイ・オーバーレイ・認証設定を Catalyst Center が生成して配る。作業時間と入力ミスを減らす' },
    { num: 2, head: 'セグメンテーション', body: 'VN(マクロ)と SGT(マイクロ)の 2 段階で、部署や機器を論理的に分ける' },
    { num: 3, head: 'ID ベースのポリシー', body: '「誰か」でルールが決まる。どのポート・どのフロアにつないでも同じ' },
    { num: 4, head: 'モビリティ', body: 'エニーキャストゲートウェイで、端末が移動してもゲートウェイや IP が変わらない' },
    { num: 5, head: '見える化(アシュアランス)', body: '端末・機器・アプリの健康状態を一画面で確認し、問題の原因と対処を示す' },
    { num: 6, head: 'ゼロトラストの土台', body: 'つなぐ前に認証し、最小限の通信だけ許可する。怪しい端末の隔離もワンクリック' },
  ], { cols: 3, point: '「楽になる(自動化)」と「安全になる(分離・ID)」を同時に実現するのが SD-Access の狙いです' });

  S.flow('目的 1:自動化', '設定する場所は Catalyst Center 1 か所。機器への反映は自動です', [
    { head: 'Design', body: ['サイト・IP プール・', 'サーバーの共通設定'] },
    { head: 'Policy', body: ['VN と', 'グループのルール'] },
    { head: 'Provision', body: ['機器をサイトに割り当て、', 'ファブリックの役割を付ける'] },
    { head: '自動で展開', body: ['LISP・VXLAN・SVI・', '認証の設定を生成して配る'] },
  ], { below: ['LAN Automation を使えば、工場出荷のスイッチをつなぐだけでアンダーレイ(IS-IS)まで自動で組み上がる', 'テンプレートと同じ値で全機器に配るので「1 台だけ設定が違う」が起きにくい'], point: '人が書くのは「意図」だけ。CLI の行は Catalyst Center が書きます' });

  s = d.content('目的 2:2 段階のセグメンテーション', 'VN で大きく分け、SGT で細かく分ける ― 家と部屋のイメージ');
  {
    d.box(s, { x: MX, y: TOP, w: 5.9, h: 3.9, fill: C.background2 });
    d.text(s, 'マクロセグメンテーション:VN', { x: MX + 0.2, y: TOP + 0.1, w: 5.5, h: 0.45, fontSize: 16, bold: true, color: C.text2 });
    d.node(s, 'VN: CORP(社員・委託先・プリンター)', { kind: 'vn', x: MX + 0.3, y: TOP + 0.75, w: 5.3, h: 0.7, fontSize: 13 });
    d.node(s, 'VN: GUEST(ゲスト)', { kind: 'vn', x: MX + 0.3, y: TOP + 1.65, w: 5.3, h: 0.7, fontSize: 13 });
    d.text(s, '・VN = VRF(別々のルーティングテーブル)\n・VN 同士はファブリックの中では通信できない\n・「家」を分けるイメージ', { x: MX + 0.3, y: TOP + 2.5, w: 5.3, h: 1.3, fontSize: 13 });
    d.box(s, { x: 6.8, y: TOP, w: 5.93, h: 3.9, fill: C.background2 });
    d.text(s, 'マイクロセグメンテーション:SGT', { x: 7.0, y: TOP + 0.1, w: 5.5, h: 0.45, fontSize: 16, bold: true, color: C.text2 });
    [['Employees', 0], ['Contractors', 1], ['Printers', 2]].forEach(([n, i]) => d.node(s, n, { kind: 'sgt', x: 7.1 + i * 1.85, y: TOP + 0.75, w: 1.7, h: 0.6, fontSize: 12.5 }));
    d.text(s, '・同じ VN(CORP)の中をさらにグループで分ける\n・「委託先 → 社員」は拒否、「社員 → プリンター」は許可\n・IP アドレスに関係なくグループ同士で決まる\n・同じ家の「部屋」を分けるイメージ', { x: 7.1, y: TOP + 1.55, w: 5.4, h: 2.2, fontSize: 13 });
    d.point(s, 'まず VN で大きく分け(完全に分離したいもの)、同じ VN の中は SGT で細かく制御するのが定石です');
  }

  S.cmp('目的 3・4:ID ベースのポリシーとモビリティ', 'つなぐ「場所」ではなく、つなぐ「人・機器」で決まる', {
    head: '従来', items: ['ポート(場所)で VLAN が決まる', '席替え・フロア移動で設定変更が必要', '委託先が社員の席につなぐと社員の権限になる', 'ゲートウェイはフロア(VLAN)ごとに違う'],
  }, {
    head: 'SD-Access', color: C.accent1, items: [{ head: '認証', text: 'で人・機器を確認(802.1X / MAB)' }, { head: 'ISE', text: 'が VLAN(IP プール)と SGT を返す' }, { head: 'どのエッジでも', text: '同じ VN・同じ SGT・同じルール' }, { head: 'エニーキャスト GW', text: 'で全エッジが同じゲートウェイ IP/MAC' }],
  }, { point: '「人」に権限がついて回る ― 在宅や拠点間移動が当たり前の時代に合った考え方です' });

  S.cards('目的 5・6:アシュアランスとゼロトラスト', '作ったあとの「運用」と「守り」も SD-Access の大事な目的です', [
    { icon: 'FaHeartbeat', head: 'アシュアランス', body: ['ネットワーク・クライアント・アプリの健康スコア', 'Client 360:誰が・いつ・どこで・何に困ったか', 'Issues:問題と推奨アクションを自動表示'] },
    { icon: 'FaUserLock', head: 'ゼロトラストの土台', body: ['つなぐ前に認証(Closed Authentication)', '最小限の通信だけ許可(SGACL)', '怪しい端末を隔離用の SGT に変えて封じ込め'] },
    { icon: 'FaPlug', head: '外部との連携', body: ['ISE の pxGrid でセキュリティ製品と情報共有', 'Catalyst Center の API(Intent API)で自動化ツールと連携'] },
  ], { cols: 3, layout: 'stack', point: '「作る → 守る → 見張る → 直す」を 1 つの仕組みで回せるのが SD-Access の強みです' });

  S.tbl('導入するときの注意点', 'メリットだけでなく、事前に知っておきたい「ハードル」もあります', ['観点', '注意点', '対策・考え方'], [
    ['機器の要件', 'ファブリックのノードは対応機種(主に Catalyst 9000)と対応バージョンが必要', '互換性マトリクスで Catalyst Center・ISE・IOS XE の組み合わせを確認'],
    ['ライセンス', 'スイッチに Catalyst Center Advantage(旧 DNA Advantage)が必要', '機器更改のタイミングで計画する'],
    ['学習コスト', 'LISP・VXLAN・TrustSec・ISE と新しい技術が多い', 'まず全体像(本資料)→ 項目(②)→ 構築(③)の順に学ぶ'],
    ['設計の考え方', 'VLAN と ACL の発想から「VN と SGT」への切り替えが必要', '部署・機器の分類(グループ)を最初に決める'],
    ['既存との共存', '既存ネットワークとの接続(ボーダー・フュージョン)の設計が必要', '共有サービス(DHCP・DNS)への経路を先に決める'],
  ], { colW: [1.8, 5.2, 5.133], fs: 12.5, point: '「全部いっぺんに」ではなく、新しいビルやフロアから段階的に入れるケースも多くあります' });

  S.cmp('向いているケース・向いていないケース', '導入するかどうかを考えるときの目安です', {
    head: '向いている', color: C.accent6, items: ['スイッチの台数・拠点が多く、設定作業を減らしたい', '部署・委託先・IoT などを細かく分けたい', '人や機器の移動が多い(フリーアドレス・在宅併用)', 'セキュリティ(ゼロトラスト)を強化したい', '機器更改で Catalyst 9000 に入れ替える予定がある'],
  }, {
    head: '慎重に検討', color: C.accent5, items: ['スイッチが数台の小さなネットワーク', '既存機器を当面使い続ける(対応していない)', '運用チームが新しい技術に時間を割けない', '端末の認証(802.1X)をまだ考えていない'],
  }, { point: '「規模」「分離したい対象」「人の動き」が大きいほど、SD-Access の効果が出やすくなります' });
};
