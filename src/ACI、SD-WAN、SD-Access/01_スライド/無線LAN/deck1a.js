// 資料① part A: 導入・無線 LAN のおさらい・WLC とは・目的とメリット
const { MX, CW, TOP } = require('./lib');
const Q = require('./quiz1');
module.exports = function (d, S) {
  const C = d.C;
  let s;
  d.title({
    kicker: 'Cisco 無線 LAN 学習シリーズ 1 / 3',
    title: 'Cisco 無線 LAN\n入門 ①',
    subtitle: '無線 LAN・WLC とは・目的・\n構成要素・できること・基本概念',
    meta: '対象の版:Catalyst 9800(IOS XE Dublin 17.12)/ ISE 3.3\n想定読者:無線 LAN のコントローラーを初めて学ぶ方',
    notes: 'このシリーズは 3 つの資料でできています。資料①では、無線 LAN とワイヤレス コントローラー(WLC)の全体像をつかみます。細かい設定よりも「なぜ・何のために」を大事にして読んでください。',
  });

  S.intro('無線 LAN と WLC の全体像を「電波 → WLC → 目的 → 部品 → できること → 考え方」の順に押さえます', [
    '電波・規格・SSID・セキュリティなど、無線 LAN の基本を説明できる',
    'WLC と AP の役割、CAPWAP でつながるしくみが分かる',
    'WLC で何ができるか(認証・ゲスト・拠点・電波・冗長化)をイメージできる',
    '9800 の「プロファイルとタグ」の考え方が分かる',
  ], 0, '最初から全部を覚える必要はありません。分からない言葉が出てきたら、最後の用語集で確かめながら進めてください。');

  d.agenda('目次', 'この資料は 7 つの章でできています', [
    { no: '01', title: '無線 LAN のおさらい', desc: '有線との違い・規格・周波数とチャネル・SSID・セキュリティ' },
    { no: '02', title: 'WLC とは', desc: '自律型 AP との違い・WLC の役割・CAPWAP・9800 の種類' },
    { no: '03', title: 'WLC を使う目的とメリット', desc: 'なぜ WLC を使うのか ― 6 つの目的と気をつけること' },
    { no: '04', title: '無線 LAN を構成する要素', desc: 'WLC・AP・スイッチ・ISE・DHCP、AP のモード、WLC のポート' },
    { no: '05', title: 'WLC でできること', desc: 'SSID ごとの分離・802.1X・ゲスト・拠点・電波・冗長化・監視' },
    { no: '06', title: '9800 の基本概念', desc: 'AP の参加・オプション 43・プロファイルとタグ・スイッチング・RRM・HA' },
    { no: '07', title: '用語集・まとめ', desc: '覚えておきたい用語と振り返り' },
  ]);

  // ---------------- 01 無線 LAN のおさらい ----------------
  d.section('01', '無線 LAN のおさらい', 'WLC の前に、無線 LAN そのものの基本を確かめよう');

  S.cmp('有線 LAN と無線 LAN のちがい', '同じ LAN でも、電波を使う無線 LAN には有線にない「気をつけること」があります', {
    head: '有線 LAN', icon: 'FaNetworkWired', color: C.accent3, items: [
      { head: 'ケーブルでつなぐ', text: 'スイッチのポートに挿した端末だけが通信できる' },
      { head: '帯域はポートごと', text: 'となりのポートの端末と速さを分け合わない' },
      { head: '場所が決まる', text: 'どのポートにつないだかで、VLAN や設定が決まる' },
    ],
  }, {
    head: '無線 LAN', icon: 'FaWifi', color: C.accent1, items: [
      { head: '電波でつなぐ', text: 'AP(アクセスポイント)の電波が届く範囲なら、どこからでもつながる' },
      { head: '電波を分け合う', text: '同じチャネルの端末は、順番に電波を使う(同時には送れない)' },
      { head: '壁の外にも届く', text: 'だれでも電波を受け取れるので、暗号化と認証が欠かせない' },
      { head: '端末が動く', text: '歩きながら別の AP へ切りかわる(ローミング)' },
    ],
  }, { point: '無線 LAN は「電波を分け合う」「外にも届く」「端末が動く」。この 3 つに対応するのが WLC の大きな仕事です' });

  S.tbl('無線 LAN の規格(Wi-Fi の世代)', 'IEEE 802.11 の規格に「Wi-Fi 6」のような分かりやすい呼び名が付いています', ['呼び名', 'IEEE の規格', '使う周波数帯', '規格上の最大速度', '主な特徴'], [
    ['Wi-Fi 4', '802.11n', '2.4 GHz・5 GHz', '600 Mbps', '複数のアンテナで同時に送る(MIMO)'],
    ['Wi-Fi 5', '802.11ac', '5 GHz', '6.9 Gbps', 'チャネルを束ねて速くする(最大 160 MHz 幅)'],
    ['Wi-Fi 6', '802.11ax', '2.4 GHz・5 GHz', '9.6 Gbps', '多くの端末を同時にさばく(OFDMA)。混んだ場所に強い'],
    ['Wi-Fi 6E', '802.11ax', '6 GHz', '9.6 Gbps', '空いている 6 GHz 帯を使える。WPA3 が必須'],
    ['Wi-Fi 7', '802.11be', '2.4・5・6 GHz', '46 Gbps', '複数の帯域を同時に使う(MLO)'],
  ], { colW: [1.4, 1.7, 2.1, 2.0, 4.933], point: '本シリーズの AP は Catalyst 9120AX(Wi-Fi 6)。最大速度は規格上の値で、実際の速さは電波の状態と端末の数で決まります' });

  S.tbl('周波数帯とチャネル(日本)', '帯域ごとに「届きやすさ」「混みぐあい」「使えるチャネルの数」が違います', ['帯域', '使えるチャネル', 'よいところ', '気をつけること'], [
    ['2.4 GHz', '1〜13(重ならないのは 1・6・11 の 3 つだけ)', '遠くまで届く・壁に強い・ほとんどの端末が使える', '電子レンジや Bluetooth と干渉する。チャネルが少なく混みやすい'],
    ['5 GHz', 'W52(36〜48)・W53(52〜64)・W56(100 番台)', 'チャネルが多い・速い・干渉が少ない', 'W53・W56 は DFS(気象レーダーを見つけたらチャネルを変える)の対象'],
    ['6 GHz', '5925〜6425 MHz(屋内の低い電力)', 'とても空いている・速い', 'Wi-Fi 6E 以降の端末だけ。WPA3 が必須。届く距離は短め'],
  ], { colW: [1.3, 3.6, 3.4, 3.833], rowH: 0.95, point: '社内の無線は「5 GHz を中心に、2.4 GHz は古い端末のため」に使うのが一般的です' });

  S.cards('チャネルと電波の干渉', 'AP を増やせば速くなる、とは限りません。チャネルの選び方が大切です', [
    { icon: 'FaBroadcastTower', head: '同じチャネルの干渉', body: '近くの AP が同じチャネルだと、電波を分け合うので遅くなる(CCI)' },
    { icon: 'FaRandom', head: 'となりのチャネルの干渉', body: '一部が重なるチャネルどうしは雑音になる(ACI)。2.4 GHz は 1・6・11 を使う' },
    { icon: 'FaSignal', head: '電波の強さと雑音', body: 'RSSI(受け取った強さ)と SNR(雑音との差)で品質が決まる' },
    { icon: 'FaSlidersH', head: '自動で調整する', body: 'WLC はチャネルと送信の強さを自動で決める(RRM。06 章で説明)' },
  ], { cols: 4, layout: 'stack', point: 'となりあう AP は別のチャネル、送信の強さはほどほどに。これを AP 1 台ずつ手で決めるのは大変です' });

  S.flow('端末が無線 LAN につながるまで', 'スマホの Wi-Fi 一覧に SSID が出てから、通信できるまでの流れ', [
    { head: 'ビーコン', body: 'AP が「ここに SSID ○○ があります」と定期的に知らせる' },
    { head: '探す(プローブ)', body: '端末が「SSID ○○ はありますか」と問い合わせる' },
    { head: 'つなぐ約束', body: '端末と AP が「つなぎます」と約束する(認証・アソシエーション)' },
    { head: '鍵を作る', body: 'パスワードや認証の結果から、暗号の鍵を作る(4 ウェイ ハンドシェイク)' },
    { head: 'IP をもらう', body: 'DHCP で IP アドレスをもらい、通信を始める' },
  ], { below: [
    { head: 'SSID', text: '無線 LAN の名前(例:LAB-STAFF)。1 台の AP で複数の SSID を出せる' },
    { head: 'BSSID', text: 'AP の無線の MAC アドレス。SSID と帯域ごとに 1 つずつある' },
  ] });

  S.tbl('無線 LAN のセキュリティの方式', '「だれが使うか」で方式を選びます。WEP と WPA(TKIP)は古いので使いません', ['方式', 'つなぐときに使うもの', '向いている場面'], [
    ['WPA2-Personal(PSK)', 'みんなで同じパスワード(事前共有キー)', '小さな拠点・プリンターなどの機器'],
    ['WPA3-Personal(SAE)', '同じパスワード。PSK より盗み見に強い', 'PSK の置きかえ(WPA3 対応の端末)'],
    ['WPA2 / WPA3-Enterprise(802.1X)', '一人ひとりの ID とパスワードや証明書。RADIUS サーバーで確かめる', '社員の PC。人ごとに VLAN を変えられる'],
    ['オープン + Web 認証', 'つないだ後にブラウザーでログイン', 'ゲスト・来客'],
    ['OWE(Enhanced Open)', 'パスワードなしで暗号化だけする', 'カフェのようなだれでも使える無線'],
  ], { colW: [3.4, 5.0, 3.733], point: '本シリーズでは PSK(社員用)・802.1X(営業と開発)・Web 認証(ゲスト)の 3 つを作ります' });

  S.quiz('01', '無線 LAN のおさらい', Q['01']);

  // ---------------- 02 WLC とは ----------------
  d.section('02', 'WLC とは', 'たくさんの AP をまとめて動かす「ワイヤレス コントローラー」');

  S.cmp('自律型 AP とコントローラー型', 'AP が少ないうちは自律型でも足りますが、増えるとコントローラー型が欠かせません', {
    head: '自律型 AP(1 台ずつ)', icon: 'FaWifi', color: C.accent3, items: [
      'AP 1 台ずつに SSID・パスワード・VLAN を設定する',
      'チャネルや電波の強さも手で決める',
      'AP をまたぐと、つなぎ直しに時間がかかることがある',
      '台数が増えるほど作業と間違いが増える',
    ],
  }, {
    head: 'コントローラー型(WLC + AP)', icon: 'FaCogs', color: C.accent1, items: [
      'WLC に設定すると、すべての AP に配られる',
      'AP は設定を持たない(電源を入れると WLC から受け取る)',
      'チャネル・電波の強さは WLC が自動で決める',
      '認証・ローミング・監視も WLC がまとめて受け持つ',
    ],
  }, { point: 'コントローラー型の AP は「WLC の手足」。設定の入口は WLC だけになります(AP に入って設定することは、ふつうはありません)' });

  S.cards('WLC の役割', 'WLC(Wireless LAN Controller)は、無線 LAN 全体の「頭脳」です', [
    { icon: 'FaClipboardList', head: '設定を配る', body: 'SSID・セキュリティ・VLAN などを AP に配る' },
    { icon: 'FaWifi', head: 'AP を管理する', body: 'AP の参加・名前・ソフトウェアの版をそろえる' },
    { icon: 'FaSlidersH', head: '電波を調整する', body: 'チャネルと送信の強さを自動で決める(RRM)' },
    { icon: 'FaUserShield', head: '認証を取り次ぐ', body: '802.1X・Web 認証で RADIUS サーバー(ISE)とやり取りする' },
    { icon: 'FaUsers', head: '端末を管理する', body: 'どの端末がどの AP・VLAN にいるか、ローミングを追いかける' },
    { icon: 'FaEye', head: '見える化する', body: 'AP と端末の状態・電波・トラブルの記録を見せる' },
  ], { cols: 3, point: 'これらを AP 1 台ずつではなく、WLC 1 か所で受け持ちます' });

  s = d.content('CAPWAP:AP と WLC をつなぐトンネル', 'AP と WLC は CAPWAP という決まりで、2 本のトンネルを作ってやり取りします');
  {
    const y0 = TOP + 0.35;
    d.node(s, 'AP', { kind: 'ap', x: MX + 0.2, y: y0 + 0.9, w: 1.6, h: 1.4, fontSize: 18, sub: 'Catalyst 9120AX', subSize: 11 });
    d.node(s, 'WLC', { kind: 'wlc', x: MX + 5.6, y: y0 + 0.9, w: 1.6, h: 1.4, fontSize: 18, sub: 'Catalyst 9800', subSize: 11 });
    d.box(s, { x: MX + 1.9, y: y0 + 0.95, w: 3.6, h: 0.5, fill: C.accent1, transparency: 75, line: C.accent1, radius: 0.25 });
    d.text(s, '制御 UDP 5246(DTLS で暗号化)', { x: MX + 1.9, y: y0 + 0.95, w: 3.6, h: 0.5, fontSize: 13, bold: true, color: C.text2, align: 'center', valign: 'middle' });
    d.box(s, { x: MX + 1.9, y: y0 + 1.75, w: 3.6, h: 0.5, fill: C.accent4, transparency: 55, line: C.accent4, radius: 0.25 });
    d.text(s, 'データ UDP 5247(端末の通信)', { x: MX + 1.9, y: y0 + 1.75, w: 3.6, h: 0.5, fontSize: 13, bold: true, color: C.text2, align: 'center', valign: 'middle' });
    d.text(s, 'AP と WLC の間にルーターがあってもよい(IP で届けばつながる)', { x: MX, y: y0 + 2.6, w: 7.4, h: 0.4, fontSize: 13, color: C.accent3, align: 'center' });
    d.bullets(s, [
      { head: '制御のトンネル', text: '参加・設定・電波の指示・端末の状態などを WLC と AP がやり取りする' },
      { head: 'データのトンネル', text: '端末の通信を包んで WLC へ運ぶ(ローカルモードのとき)。FlexConnect では使わないこともできる' },
      { head: 'CAPWAP', text: 'Control And Provisioning of Wireless Access Points。標準の決まり(RFC 5415)' },
    ], { x: 8.0, y: TOP, w: 4.73, h: 4.1, fontSize: 14 });
    d.point(s, 'ファイアウォールが間にあるときは UDP 5246 と 5247 を通します。AP の IP から WLC の管理 IP へ届けば参加できます');
  }

  S.tbl('Catalyst 9800 シリーズの種類', '同じ IOS XE のソフトウェアで、大きさの違う機種がそろっています(数はデータシートの最大値)', ['機種', '形', 'AP の最大', '端末の最大', '向いている規模'], [
    ['Catalyst 9800-80', '2RU のアプライアンス', '6,000', '64,000', '大きなキャンパス・通信事業者'],
    ['Catalyst 9800-40', '1RU のアプライアンス', '2,000', '32,000', '中〜大規模のキャンパス(本シリーズのラボ)'],
    ['Catalyst 9800-L', '1RU の小型', '250', '5,000', '小さなキャンパス・拠点'],
    ['Catalyst 9800-CL', '仮想マシン(VMware・クラウドなど)', '6,000(サイズによる)', '64,000(サイズによる)', 'データセンターやクラウドに置く'],
    ['CW9800H1/H2・M・L', 'アプライアンス(新しい世代)', '6,000 / 3,000 / 500', '64,000 / 32,000 / 10,000', '9800-80・40・L の後継'],
  ], { colW: [2.4, 3.0, 2.0, 2.2, 2.533], point: 'ほかに、AP の中で WLC を動かす Embedded Wireless Controller(EWC)もあります。小さな拠点向けです' });

  S.cards('9800 は IOS XE で動く', 'Catalyst スイッチと同じ OS なので、CLI の経験がそのまま使えます', [
    { icon: 'FaTerminal', head: 'CLI がスイッチと同じ', body: ['configure terminal・show running-config・write memory', 'interface Vlan10 で管理 IP を付ける'] },
    { icon: 'FaDesktop', head: 'GUI(Web UI)もある', body: ['https://<管理 IP> で開く', 'Configuration › Tags & Profiles などのメニュー'] },
    { icon: 'FaCode', head: '版の名前', body: ['17.12 は「Dublin」。長く使う版(長期サポートの列車)', 'HA の 2 台は同じ版にそろえる'] },
  ], { cols: 3, layout: 'stack', point: '本シリーズの CLI は 17.12 を前提にしています。版が違うと、コマンドや画面が少し変わることがあります' });

  S.cmp('前の世代(AireOS)との違い', '古い WLC(3504・5520・8540)の知識がある人は、ここだけ気をつけます', {
    head: 'AireOS の WLC', color: C.accent3, items: [
      'WLC 専用の OS と CLI(config wlan …)',
      'AP グループで「どの AP にどの SSID」を決める',
      'FlexConnect グループで拠点の設定をまとめる',
      'インターフェースに VLAN を結び付けて SSID に割り当てる',
    ],
  }, {
    head: 'IOS XE の 9800', color: C.accent1, items: [
      'IOS XE(スイッチと同じ CLI)',
      'ポリシータグで「SSID とポリシー」の組を決める',
      'サイトタグ・Flex プロファイルで拠点の設定をまとめる',
      'ポリシープロファイルに VLAN を書く',
    ],
  }, { point: '9800 では「プロファイル(中身)」と「タグ(組み合わせ)」を AP に付けます。06 章でくわしく見ます' });

  S.quiz('02', 'WLC とは', Q['02']);

  // ---------------- 03 目的とメリット ----------------
  d.section('03', 'WLC を使う目的とメリット', 'なぜ WLC を使うのか、何がうれしいのか');

  S.cards('WLC を使う 6 つの目的', 'どれも「AP が増えても、手間と品質が変わらない」ことにつながります', [
    { num: 1, head: 'まとめて設定する', body: 'SSID を 1 回作れば、全部の AP に出せる。AP を足しても設定はほぼ要らない' },
    { num: 2, head: '電波を自動で整える', body: 'となりの AP とチャネルがぶつからないよう、WLC が自動で調整する' },
    { num: 3, head: 'ローミングをなめらかに', body: '歩きながら AP が切りかわっても、IP は変わらず通信が続く' },
    { num: 4, head: '人ごとに分ける', body: '802.1X で ID を確かめ、部署ごとに VLAN を分ける。ゲストは社内に入れない' },
    { num: 5, head: '止まらない無線', body: 'WLC を 2 台で組み(HA SSO)、1 台が止まっても AP と端末は切れない' },
    { num: 6, head: '見えてすぐ直せる', body: 'どの端末がどの AP で、どんな電波か。トラブルの原因を探しやすい' },
  ], { cols: 3, bs: 13.5 });

  S.flow('有線のネットワークとどうつながるか', 'SSID ごとに VLAN を決めるので、その先は有線と同じ考え方で守れます', [
    { head: 'SSID', body: 'LAB-STAFF・LAB-CORP・LAB-GUEST' },
    { head: 'ポリシー', body: 'SSID ごとに VLAN を決める(ISE の結果で上書きもできる)' },
    { head: 'VLAN', body: '社員 20・ゲスト 30・営業 40・開発 50' },
    { head: 'コアスイッチ', body: 'VLAN ごとのゲートウェイと DHCP。ACL でゲストを社内に入れない' },
  ], { h: 2.8, below: [
    { head: '無線だけで完結しない', text: 'VLAN・ゲートウェイ・DHCP・ACL は有線のスイッチ側に作る(Catalyst の知識が活きる)' },
    { head: 'WLC はトランクでつなぐ', text: 'WLC からコアへは、端末の VLAN をまとめて流す(ローカルモード)' },
  ], belowH: 1.6 });

  S.cards('気をつけること', 'WLC にも弱いところと準備が必要なところがあります', [
    { icon: 'FaKey', head: 'ライセンス', body: 'AP ごとにサブスクリプション(Cisco DNA や Cisco Wireless の Essentials・Advantage)が必要。WLC 本体には要らない' },
    { icon: 'FaPowerOff', head: 'WLC が止まると', body: 'ローカルモードの AP は通信できない。HA SSO で備える。FlexConnect の拠点は通信を続けられる' },
    { icon: 'FaSearch', head: '電波は見えない', body: '置く前に電波を調べる(サイトサーベイ)。壁・棚・人で電波は変わる' },
    { icon: 'FaCode', head: '版と対応', body: 'AP の機種ごとに使える WLC の版が決まっている。HA の 2 台は同じ機種・同じ版' },
  ], { cols: 4, layout: 'stack', bs: 13, point: 'ライセンスと版の対応は、使う前に必ず公式の資料(データシート・リリースノート)で確かめます' });

  S.quiz('03', 'WLC を使う目的とメリット', Q['03']);
};
