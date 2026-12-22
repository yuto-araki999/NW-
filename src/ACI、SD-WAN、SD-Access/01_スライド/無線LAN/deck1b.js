// 資料① part B: 構成要素・できること・基本概念・用語集とまとめ
const { MX, CW, TOP } = require('./lib');
const Q = require('./quiz1');
const { SOURCES } = require('./wlcom');
module.exports = function (d, S) {
  const C = d.C;
  let s;

  // ---------------- 04 構成要素 ----------------
  d.section('04', '無線 LAN を構成する要素', 'WLC・AP と、それを支える有線の機器とサーバー');

  s = d.content('本シリーズの構築ラボの構成', 'WLC 2 台(HA)・本社の AP 2 台・拠点の AP 1 台・ISE・端末 5 台。資料③と構築ラボで同じ構成を使います');
  {
    S.topo(s, { x: MX, y: TOP + 0.35, w: 7.9, h: 4.55 });
    d.bullets(s, [
      { head: 'WLC1・WLC2', text: 'Catalyst 9800-40。RP ポートでつないで HA SSO の組にする' },
      { head: 'CORE', text: '本社のコア。VLAN のゲートウェイと DHCP' },
      { head: 'ACC-HQ', text: '本社の AP をつなぐアクセススイッチ' },
      { head: 'ISE', text: '802.1X の認証(RADIUS)' },
      { head: 'BR-RTR・BR-SW', text: '拠点。AP-BR-01 は FlexConnect' },
      { head: 'EDGE・EXT-SRV', text: 'インターネットの代わり' },
    ], { x: 8.75, y: TOP, w: 3.98, h: 4.9, fontSize: 13.5 });
  }

  S.tbl('構成要素とそれぞれの役割', '無線 LAN は WLC と AP だけでは動きません。有線の機器とサーバーも必要です', ['要素', '役割', 'ラボでは'], [
    ['WLC(ワイヤレス コントローラー)', '設定を配る・AP と端末を管理する・電波を調整する', 'WLC1・WLC2(Catalyst 9800-40、HA SSO)'],
    ['AP(アクセスポイント)', '電波を出して端末をつなぐ。WLC の指示で動く', 'AP-HQ-01・02(本社)、AP-BR-01(拠点)'],
    ['アクセススイッチ', 'AP をつなぐ。PoE で AP に電気を送ることが多い', 'ACC-HQ・BR-SW'],
    ['コアスイッチ', 'VLAN のゲートウェイ・DHCP・ACL', 'CORE(Catalyst 9400)'],
    ['RADIUS サーバー', '802.1X で ID を確かめ、結果(VLAN など)を返す', 'ISE 3.3'],
    ['DHCP・DNS・NTP', 'AP と端末に IP を配る。時刻を合わせる', 'CORE の DHCP、SRV1(DNS・NTP)'],
    ['端末', 'ノート PC・スマホなど', 'NOTE-STAFF・SALES1・DEV1・GUEST1・NOTE-BR'],
  ], { colW: [3.2, 5.0, 3.933] });

  S.tbl('AP のモード', '同じ AP でも、モードによって動き方が変わります。WLC から切りかえます', ['モード', '動き', '使う場面'], [
    ['ローカル(Local)', '端末の通信をすべて CAPWAP で WLC へ運ぶ。いちばんふつうのモード', '本社など、WLC と同じ場所'],
    ['FlexConnect', '端末の通信を AP からそのままスイッチへ出せる(ローカルスイッチング)', '拠点(WAN の向こう)'],
    ['モニター(Monitor)', '端末はつながない。電波を見張り、不正な AP などを探す', '電波の監視'],
    ['スニファー(Sniffer)', '電波のパケットを集めて、解析用の PC へ送る', 'トラブルの調査'],
    ['ブリッジ / メッシュ', 'AP どうしを無線でつなぐ', 'ケーブルを引けない場所・屋外'],
  ], { colW: [2.6, 6.0, 3.533], point: 'このシリーズでは、本社の AP はローカル、拠点の AP は FlexConnect で使います' });

  S.cards('WLC のポート', '9800-40 の背面には、役割の違うポートがあります', [
    { icon: 'FaNetworkWired', head: 'アップリンク', body: ['Te0/0/0 などの 10G ポート。コアスイッチへのトランク', '管理の VLAN と端末の VLAN を流す', '本番は 2 本以上を束ねる(ポートチャネル)'] },
    { icon: 'FaLink', head: 'RP ポート', body: ['HA SSO の 2 台をつなぐ専用のポート', '設定と状態の同期に使う', 'ほかの用途には使わない'] },
    { icon: 'FaWrench', head: 'サービスポート(Gi0)', body: ['帯域外の管理用(ふだんの通信とは別のネットワーク)', 'ラボでは使わない'] },
    { icon: 'FaTerminal', head: 'コンソール', body: ['初めての設定と、ネットワークに出られないときの入口', 'Standby の WLC はコンソールも使えない(HA のとき)'] },
  ], { cols: 4, layout: 'stack', bs: 12.5 });

  S.cards('ワイヤレス管理インターフェース(WMI)', 'AP が CAPWAP でつなぐ相手の IP。9800 で最初に決める大事な設定です', [
    { icon: 'FaBullseye', head: 'AP が参加する先', body: 'AP は WMI の IP に向けて CAPWAP をつなぐ。オプション 43 で教えるのもこの IP' },
    { icon: 'FaServer', head: 'SVI に IP を付ける', body: 'interface Vlan10 に 10.30.10.5 を付け、wireless management interface Vlan10 で指定する' },
    { icon: 'FaDesktop', head: 'GUI と SSH の入口', body: 'ふつうは管理の入口も同じ IP にする(https://10.30.10.5)' },
  ], { cols: 3, layout: 'stack', point: 'HA SSO の組では WMI は 1 つだけ(Active が持つ)。切りかわっても同じ IP なので、AP から見た相手は変わりません' });

  S.quiz('04', '無線 LAN を構成する要素', Q['04']);

  // ---------------- 05 できること ----------------
  d.section('05', 'WLC でできること', '代表的な機能を「何がうれしいか」と一緒に見ていきます');

  S.tbl('SSID ごとに分ける', '1 台の AP から複数の SSID を出し、SSID ごとにセキュリティと VLAN を変えます(ラボの例)', ['SSID', '使う人', 'つなぎ方', 'VLAN', 'どこへ行ける'], [
    ['LAB-STAFF', '社員(本社)', 'WPA2-PSK', '20 STAFF', '社内・インターネット'],
    ['LAB-CORP', '営業・開発', 'WPA2-Enterprise(802.1X、ISE)', '40 SALES / 50 DEV(ISE が決める)', '社内・インターネット'],
    ['LAB-GUEST', 'ゲスト', 'オープン + Web 認証(ゲストのアカウント)', '30 GUEST', 'インターネットだけ'],
    ['LAB-STAFF(拠点)', '社員(拠点)', 'WPA2-PSK', '120 BR-STAFF(拠点で直接)', '拠点のネットワーク'],
  ], { colW: [2.0, 1.7, 3.6, 2.9, 1.933], rowH: 0.62, point: '同じ SSID でも、本社と拠点で VLAN を変えられます(ポリシータグを分ける)' });

  S.flow('802.1X と動的 VLAN', '同じ SSID(LAB-CORP)でも、ログインした人によって VLAN が変わります', [
    { head: 'つなぐ', body: 'SALES1 が LAB-CORP に sales01 でつなぐ' },
    { head: '取り次ぐ', body: 'AP → WLC → ISE へ RADIUS で問い合わせる' },
    { head: '確かめる', body: 'ISE がユーザーとグループ(SALES)を確かめる' },
    { head: '結果を返す', body: 'ISE が「VLAN は SALES」と返す(認可プロファイル)' },
    { head: 'VLAN を変える', body: 'WLC が端末を VLAN 40 に入れ、10.30.40.x をもらう' },
  ], { below: [
    { head: 'AAA オーバーライド', text: 'ISE から返った VLAN で上書きするには、ポリシープロファイルで aaa-override を有効にする' },
  ], belowH: 0.9 });

  S.flow('ゲストの Web 認証', 'パスワードなしで SSID につなぎ、ブラウザーでログインしてから使えるようになります', [
    { head: 'つなぐ', body: 'GUEST1 が LAB-GUEST(オープン)につなぎ、VLAN 30 の IP をもらう' },
    { head: '待つ', body: '状態は Webauth Pending。DHCP と DNS 以外は通れない' },
    { head: 'ログイン画面', body: 'ブラウザーを開くと WLC のログイン画面(仮想 IP 192.0.2.1)に飛ぶ' },
    { head: 'ログイン', body: 'ゲストのアカウント(guest01)でログイン。WLC が確かめる' },
    { head: '使える', body: '状態が Run になり、インターネットへ出られる' },
  ], { below: [
    { head: '社内に入れない', text: 'ゲストの VLAN 30 からは、コアの ACL で社内(10.0.0.0/8)へ行かせない' },
    { head: 'ゲストのアカウント', text: '有効期限つきで WLC に作れる(最大 1 年)。受付で配るイメージ' },
  ] });

  S.cmp('拠点の無線:FlexConnect', '拠点の AP は、端末の通信を本社まで運ばずに拠点で直接出せます', {
    head: 'ローカルモード(本社)', icon: 'FaBuilding', color: C.accent3, items: [
      '端末の通信は CAPWAP で WLC まで運ぶ',
      'VLAN の出口は WLC(本社のコア)',
      '拠点で使うと、通信が WAN を往復して遅くなる',
      'WLC と切れると、AP は通信できない',
    ],
  }, {
    head: 'FlexConnect(拠点)', icon: 'FaStore', color: C.accent1, items: [
      '端末の通信を AP から拠点のスイッチへ直接出せる',
      'VLAN の出口は拠点(BR-RTR)',
      '設定と管理は本社の WLC から(制御だけ CAPWAP)',
      'WLC と切れても、拠点で出す SSID は通信を続けられる',
    ],
  }, { point: '拠点の AP をつなぐスイッチのポートはトランクにします(AP の VLAN をネイティブに、端末の VLAN を許可)' });

  S.cards('電波の自動調整(RRM)', 'Radio Resource Management。AP どうしの電波を見て、WLC が自動で整えます', [
    { icon: 'FaRandom', head: 'DCA(チャネルの割り当て)', body: 'となりの AP とぶつからないチャネルを選ぶ。雑音や混みぐあいも見る' },
    { icon: 'FaSlidersH', head: 'TPC(送信電力の調整)', body: 'AP どうしが聞こえすぎないよう、送信の強さを下げたり上げたりする' },
    { icon: 'FaSearch', head: 'CHD(カバレッジホールの検出)', body: '電波が弱くて困っている端末が多いと、AP の電力を上げる' },
  ], { cols: 3, layout: 'stack', point: '手で固定したチャネルは RRM の対象外になります。ラボの Phase 10 で「固定 → 自動(global)」に直します' });

  S.cards('冗長化(HA SSO)', 'WLC を 2 台で 1 台のように動かし、1 台が止まってもすぐに引きつぎます', [
    { icon: 'FaCheckCircle', head: 'Active と Standby', body: 'ふだんは Active が動き、Standby は同じ情報を持って待っている(Standby Hot)' },
    { icon: 'FaSyncAlt', head: '状態を同期する', body: 'RP ポートで設定・AP・端末の情報をそろえ続ける' },
    { icon: 'FaExchangeAlt', head: 'すぐに引きつぐ', body: 'Active が止まると Standby が Active になる。AP も端末もつながったまま' },
  ], { cols: 3, layout: 'stack', point: 'SSO = Stateful Switchover(状態を引きついだ切りかえ)。端末はつなぎ直しが要りません' });

  S.cards('監視と見える化', '作った後の運用を助ける機能', [
    { icon: 'FaChartLine', head: 'ダッシュボード', body: 'GUI のトップに AP・端末の数、電波の品質、問題のある端末' },
    { icon: 'FaTerminal', head: 'show コマンド', body: 'show ap summary・show wireless client summary など' },
    { icon: 'FaHeartbeat', head: 'Catalyst Center', body: 'たくさんの WLC をまとめて設定・監視(アシュアランス)' },
    { icon: 'FaBell', head: 'syslog・SNMP', body: 'イベントを外のサーバーへ送る。監視ツールとつなぐ' },
  ], { cols: 4, layout: 'stack' });

  S.cards('そのほかの機能', '本シリーズでは名前だけ紹介する機能です', [
    { icon: 'FaRoute', head: '速いローミング', body: '802.11r・k・v。音声通話でも途切れにくく' },
    { icon: 'FaShieldAlt', head: '不正 AP の検出', body: '社内の LAN につながった知らない AP を見つける(WIPS)' },
    { icon: 'FaStream', head: 'QoS', body: '音声・動画を優先する(SSID や端末ごと)' },
    { icon: 'FaMapSigns', head: '位置', body: '端末がどのあたりにいるかを推定する(Cisco Spaces)' },
    { icon: 'FaLink', head: 'mDNS', body: 'AirPrint や AirPlay の機器を VLAN をまたいで見せる' },
    { icon: 'FaBrain', head: 'AI-RRM', body: 'クラウドの AI で RRM を賢くする(Catalyst Center と連携)' },
  ], { cols: 3, bs: 13 });

  S.quiz('05', 'WLC でできること', Q['05']);

  // ---------------- 06 基本概念 ----------------
  d.section('06', '9800 の基本概念', 'AP の参加・設定モデル・スイッチング・RRM・HA の考え方');

  S.flow('AP が WLC に参加するまで', '工場出荷の AP をつなぐだけで、WLC に参加して設定を受け取ります', [
    { head: 'IP をもらう', body: 'DHCP で AP の VLAN(11)の IP をもらう' },
    { head: 'WLC を探す', body: 'オプション 43・DNS・同じセグメントへの問いかけ・前に参加した WLC' },
    { head: '参加する', body: 'WLC の WMI へ CAPWAP(DTLS)でつなぐ' },
    { head: '版をそろえる', body: 'AP のソフトの版が違えば、WLC からもらって再起動する' },
    { head: '設定を受け取る', body: 'タグに書いた設定をもらい、SSID を出す(Registered)' },
  ], { below: [
    { head: 'DNS で探す', text: 'CISCO-CAPWAP-CONTROLLER.<ドメイン名> という名前を引いて、WLC の IP を知る方法もある' },
    { head: '確かめ方', text: 'WLC で show ap summary。State が Registered になれば参加できている' },
  ] });

  S.cli('DHCP オプション 43:WLC の場所を教える', 'AP の DHCP プールに WLC の IP を入れておくと、AP はそこへ参加しに行きます',
    'ip dhcp pool AP-POOL\n network 10.30.11.0 255.255.255.0\n default-router 10.30.11.1\n option 43 hex f104.0a1e.0a05\n\n! f1       … 種類(WLC のアドレス)\n! 04       … 長さ(4 バイト = WLC 1 台)\n! 0a1e0a05 … 10.30.10.5 を 16 進数で',
    [
      { head: '16 進数にする', text: '10 → 0a、30 → 1e、10 → 0a、5 → 05' },
      { head: 'WLC が 2 台なら', text: 'f108 のあとに 2 台分の IP(長さ 8 バイト)' },
      { head: 'HA SSO の組は 1 つ', text: '組の WMI は 1 つなので、ラボは 1 台分でよい' },
      { head: 'ラボの CORE', text: 'Phase 1 でこの 1 行を足す' },
    ], { label: 'CORE の DHCP(IOS XE)', codeW: 7.2 });

  s = d.content('9800 の設定モデル:プロファイルとタグ', '「中身(プロファイル)」を作り、「組み合わせ(タグ)」にまとめて、AP に 3 つのタグを付けます');
  {
    const ax = MX, ay = TOP + 1.3;
    d.node(s, 'AP', { kind: 'ap', x: ax, y: ay, w: 1.35, h: 1.3, fontSize: 20 });
    const tags = [
      ['ポリシータグ', [['WLAN プロファイル', 'SSID・セキュリティ'], ['ポリシープロファイル', 'VLAN・スイッチング']], '「どの SSID を、どのポリシーで出すか」の組'],
      ['サイトタグ', [['AP 参加プロファイル', 'CAPWAP・管理ユーザー'], ['Flex プロファイル', '拠点の VLAN']], '「AP がどこにいるか」(本社・拠点)'],
      ['RF タグ', [['5 GHz の RF プロファイル', '速度・電力の範囲'], ['2.4 GHz の RF プロファイル', '速度・電力の範囲']], '「電波をどう出すか」'],
    ];
    tags.forEach(([t, profs, desc], i) => {
      const ty = TOP - 0.1 + i * 1.4;
      d.node(s, t, { kind: 'wlc', x: ax + 2.1, y: ty + 0.35, w: 2.0, h: 0.75, fontSize: 15 });
      d.line(s, ax + 1.35, ay + 0.65, ax + 2.1, ty + 0.72, { color: C.accent3, width: 1.6 });
      profs.forEach(([p, sub], j) => {
        d.node(s, p, { kind: 'soft', x: ax + 4.6 + j * 2.75, y: ty + 0.25, w: 2.55, h: 0.95, fontSize: 13, sub, subSize: 11 });
      });
      d.line(s, ax + 4.1, ty + 0.72, ax + 4.6, ty + 0.72, { color: C.accent3, width: 1.4 });
      d.text(s, desc, { x: ax + 10.15, y: ty + 0.25, w: 2.0, h: 0.95, fontSize: 12.5, color: C.accent3, valign: 'middle' });
    });
    d.point(s, 'タグを付けかえるだけで、AP の SSID・拠点の設定・電波の設定をまとめて変えられます。何も付けないと default-○○-tag が付きます');
  }

  S.tbl('どの部品に何を書くか', 'ラボで作るものを例にした、プロファイルとタグの中身', ['部品', '決めること', 'ラボの例'], [
    ['WLAN プロファイル', 'SSID 名・WLAN ID・セキュリティ(PSK・802.1X・Web 認証)', 'STAFF(LAB-STAFF・PSK)、CORP、GUEST'],
    ['ポリシープロファイル', 'VLAN・セントラル/ローカル スイッチング・AAA オーバーライド', 'PP-STAFF(VLAN 20)、PP-CORP、PP-GUEST、PP-BR-STAFF'],
    ['ポリシータグ', 'WLAN プロファイルとポリシープロファイルの組', 'PT-HQ(3 組)、PT-BR(1 組)'],
    ['AP 参加プロファイル', 'CAPWAP のタイマー・AP の管理ユーザー・syslog', 'default-ap-profile(既定のまま)'],
    ['Flex プロファイル', '拠点のネイティブ VLAN・VLAN 名と番号', 'FP-BR(ネイティブ 110、BR-STAFF = 120)'],
    ['サイトタグ', 'AP 参加プロファイル + Flex プロファイル、ローカルサイトかどうか', 'ST-BR(no local-site)'],
    ['RF プロファイル・RF タグ', '帯域ごとのデータレート・送信電力の範囲', 'default-rf-tag(既定のまま)'],
  ], { colW: [2.8, 5.0, 4.333] });

  S.bul('既定のタグに気をつける', 'タグを付けていない AP には、自動で既定のタグが付きます', [
    { head: 'AP の初期状態', text: 'default-policy-tag・default-site-tag・default-rf-tag が付く' },
    { head: 'default-policy-tag の動き', text: 'WLAN ID 1〜16 の SSID を、自動で default-policy-profile と組にする(この組は変えられない)' },
    { head: 'そのため', text: 'WLAN を作っただけで、意図しない VLAN で SSID が出てしまうことがある' },
    { head: '本番では', text: '自分のポリシータグ(PT-HQ など)を作り、AP にはっきり付ける' },
    { head: 'タグの付け方', text: 'AP ごと(MAC アドレスで指定)・名前のルール(フィルター)・CSV でまとめて など' },
  ], { point: 'ラボでも、AP の MAC アドレスを指定して PT-HQ・PT-BR・ST-BR を付けます' });

  S.cmp('セントラル スイッチングとローカル スイッチング', 'ポリシープロファイルで「端末の通信をどこで出すか」を決めます', {
    head: 'セントラル(既定)', color: C.accent3, items: [
      { head: '出口', text: 'WLC(WLC がつながるコアの VLAN)' },
      { head: '通信の道', text: '端末 → AP →(CAPWAP)→ WLC → コア' },
      { head: '使う場面', text: '本社。VLAN を WLC に集める' },
      { head: '設定', text: 'central switching(既定のまま)' },
    ],
  }, {
    head: 'ローカル(FlexConnect)', color: C.accent1, items: [
      { head: '出口', text: 'AP がつながる拠点のスイッチ' },
      { head: '通信の道', text: '端末 → AP → 拠点のスイッチ(本社へ行かない)' },
      { head: '使う場面', text: '拠点。WAN の帯域を使わない' },
      { head: '設定', text: 'no central switching・no central dhcp + Flex プロファイル' },
    ],
  }, { point: 'ローカル スイッチングは FlexConnect の AP だけで使えます。サイトタグで no local-site にすると、AP は FlexConnect になります' });

  S.steps('端末がつながってから通信するまで(WLC から見た状態)', 'show wireless client summary の State 欄で、端末がどこまで進んだか分かります', [
    { head: 'Associated', body: 'AP とつながった(アソシエーションが終わった)' },
    { head: 'Authenticating', body: '802.1X や PSK の認証をしているところ' },
    { head: 'IP Learn', body: '認証が終わり、DHCP で IP をもらうのを待っている' },
    { head: 'Webauth Pending', body: 'Web 認証の SSID で、ログインを待っている' },
    { head: 'Run', body: 'すべて終わり、通信できる' },
  ], { headW: 3.0, point: 'つながらないときは、どの状態で止まっているかを見ると、原因(認証・DHCP・Web 認証)をしぼれます' });

  S.cards('RRM の考え方', '同じ WLC の AP どうしは、おたがいの電波を聞いて「RF グループ」を作ります', [
    { icon: 'FaUsers', head: 'RF グループ', body: 'たがいの電波が聞こえる AP の集まり。リーダーの WLC が計算する' },
    { icon: 'FaClock', head: '定期的に見直す', body: 'DCA は決まった間隔でチャネルを見直す(急に変えすぎないよう気をつける)' },
    { icon: 'FaHandPaper', head: '手で固定もできる', body: 'ap name … dot11 5ghz channel 36 のように固定できるが、RRM の対象外になる' },
  ], { cols: 3, layout: 'stack', point: '基本は RRM に任せ、どうしても必要な AP だけ手で決めます' });

  S.cards('HA SSO の考え方', '2 台の WLC で、設定と状態をいつも同じにしておきます', [
    { icon: 'FaLink', head: 'RP ポート', body: '2 台を直接つなぐ。同期とおたがいの見張りに使う' },
    { icon: 'FaGlobe', head: 'RMI', body: 'それぞれの WLC の管理 VLAN の IP(.11・.12)。ゲートウェイに届くかを見張る' },
    { icon: 'FaListOl', head: 'chassis の番号と優先度', body: '2 台は chassis 1 と 2。優先度が高い方が Active になる' },
    { icon: 'FaTerminal', head: '操作は Active だけ', body: 'Standby のコンソールは使えない。設定は Active で入れると Standby にうつる' },
  ], { cols: 4, layout: 'stack', bs: 13, point: '組になると、2 台で 1 つの WLC(1 つの設定・1 つの WMI)として見えます' });

  S.quiz('06', '9800 の基本概念', Q['06']);

  // ---------------- 07 用語集・まとめ ----------------
  d.section('07', '用語集・まとめ', '覚えておきたい用語と、この資料の振り返り');

  S.tbl('用語集(1/2)', '資料②・③を読むときに戻ってきて確かめましょう', ['用語', '意味'], [
    ['AP(アクセスポイント)', '電波を出して端末をつなぐ機器。コントローラー型では WLC の指示で動く'],
    ['WLC', 'Wireless LAN Controller。AP をまとめて設定・管理する機器(本シリーズは Catalyst 9800)'],
    ['SSID / BSSID', 'SSID は無線 LAN の名前。BSSID は AP の無線の MAC アドレス'],
    ['チャネル', '電波の周波数の区切り。となりの AP とは別のチャネルにする'],
    ['CAPWAP', 'AP と WLC の間のトンネル。制御は UDP 5246、データは UDP 5247'],
    ['WMI', 'Wireless Management Interface。AP が参加する WLC の IP(ラボは 10.30.10.5)'],
    ['オプション 43', 'DHCP で AP に WLC の IP を教えるための項目'],
    ['ローカルモード', '端末の通信を WLC まで運ぶ AP のモード'],
    ['FlexConnect', '端末の通信を拠点で直接出せる AP のモード'],
    ['PSK / 802.1X', 'みんなで同じパスワード / 一人ひとりの ID を RADIUS で確かめる方式'],
  ], { colW: [3.0, 9.133], fs: 13 });

  S.tbl('用語集(2/2)', '', ['用語', '意味'], [
    ['ISE', 'Identity Services Engine。シスコの RADIUS サーバー。802.1X の認証と VLAN の割り当て'],
    ['Web 認証(LWA)', 'つないだ後にブラウザーでログインさせる方式。ゲストに使う'],
    ['WLAN プロファイル', 'SSID とセキュリティを決める部品'],
    ['ポリシープロファイル', 'VLAN・スイッチング・AAA オーバーライドを決める部品'],
    ['ポリシータグ / サイトタグ / RF タグ', 'プロファイルの組み合わせ。AP に 3 つ付ける'],
    ['AAA オーバーライド', 'ISE から返った VLAN などで、ポリシープロファイルの値を上書きすること'],
    ['RRM(DCA・TPC・CHD)', '電波の自動調整(チャネル・送信電力・電波の弱い場所)'],
    ['HA SSO', '2 台の WLC で状態を引きついで切りかえる冗長化'],
    ['RP / RMI', 'HA の 2 台をつなぐポート / 各 WLC の管理 VLAN の見張り用 IP'],
    ['Run', '端末がすべての手続きを終えて通信できる状態'],
  ], { colW: [3.6, 8.533], fs: 13 });

  S.cards('まとめ', 'この資料で押さえたこと', [
    { num: 1, head: '無線 LAN の基本', body: '電波を分け合う・外にも届く・端末が動く。規格・周波数帯・セキュリティの方式' },
    { num: 2, head: 'WLC と AP', body: 'WLC が頭脳、AP は手足。CAPWAP(UDP 5246・5247)でつながる' },
    { num: 3, head: 'できること', body: 'SSID ごとの分離・802.1X・ゲスト・拠点(FlexConnect)・RRM・HA SSO' },
    { num: 4, head: '9800 の考え方', body: 'プロファイル(中身)をタグ(組み合わせ)にまとめ、AP に 3 つのタグを付ける' },
  ], { cols: 2, point: '資料②では、これらの設定項目を 1 つずつ見ていきます' });

  S.sources(SOURCES.target, SOURCES.items);

  d.end('おつかれさまでした', [
    '次は資料②「各機能・各項目」で、WLC の設定項目を 1 つずつ確かめます',
    '統合サンドボックスの「無線 LAN」タブで、実際に WLC を一から組み立てられます',
    'わからない言葉は、この資料の用語集に戻って確かめましょう',
  ]);
};
