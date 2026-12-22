// 資料③ part A: 導入・全体像・Phase 1〜5
const { MX, CW, TOP } = require('./lib');
const Q = require('./quiz3');
module.exports = function (d, S) {
  const C = d.C;
  let s;
  d.title({
    kicker: 'Cisco 無線 LAN 学習シリーズ 3 / 3',
    title: 'Cisco 無線 LAN\n入門 ③',
    subtitle: '設定・構築の流れ\n(Catalyst 9800 を一から)',
    meta: '対象の版:Catalyst 9800(IOS XE Dublin 17.12)/ ISE 3.3\n想定読者:資料①②を読み終えた方・構築ラボで手を動かす方',
    notes: '資料③では、統合サンドボックスの「無線 LAN」タブ(構築ラボ)と同じ順番・同じ値で、無線 LAN を一から組み立てます。パスワードはすべてラボ用の架空の値です。',
  });

  S.intro('構築ラボと同じ Phase 1〜10 の順番で、コマンドと確かめ方を 1 つずつ追います', [
    '無線 LAN を組み立てる順番(スイッチ → WLC → HA → AP → SSID)が分かる',
    '各 Phase で入れるコマンドと、その意味が分かる',
    'Phase ごとに「何が見えれば成功か」を確かめられる',
    '切り替え試験で、HA SSO が動くことを自分の目で確かめられる',
  ], 2, 'ラボの WLC の画面に、12 項目の進み具合のチェックが出ます。資料のページと合わせて進めてください。');

  d.agenda('目次', '全体像のあとに Phase 1〜10 を順番に進めます', [
    { no: '01', title: '全体像と例のネットワーク', desc: '構成図・アドレス・SSID・Phase の地図' },
    { no: '02', title: 'Phase 1〜2 初期設定(スイッチと WLC)', desc: 'AP のポート・option 43・WLC の管理 IP・WMI' },
    { no: '03', title: 'Phase 3 冗長化(HA SSO)', desc: 'RMI・chassis の番号と優先度・再起動・確かめ方' },
    { no: '04', title: 'Phase 4〜5 AP の登録と社員用 SSID', desc: 'AP の名前・WLAN・ポリシー・タグ' },
    { no: '05', title: 'Phase 6〜7 ISE と 802.1X', desc: 'ISE の 4 つの設定・AAA・LAB-CORP' },
    { no: '06', title: 'Phase 8 ゲスト(Web 認証)', desc: 'パラメータマップ・ゲストのアカウント・コアの ACL' },
    { no: '07', title: 'Phase 9 拠点(FlexConnect)', desc: '拠点のスイッチ・Flex プロファイル・サイトタグ' },
    { no: '08', title: 'Phase 10 電波と切りかえ試験', desc: 'channel global・redundancy force-switchover' },
    { no: '09', title: 'トラブルシュートとまとめ', desc: 'よくある間違いと振り返り' },
  ]);

  // ---------------- 01 全体像 ----------------
  d.section('01', '全体像と例のネットワーク', 'まずは「何を・どの順番で・どこに」作るかの地図を手に入れよう');

  s = d.content('例のネットワーク(構築ラボ)', '統合サンドボックスの「無線 LAN」タブで「無線 LAN 構築ラボ(一から)」を開くと、この構成が出ます');
  {
    S.topo(s, { x: MX, y: TOP + 0.35, w: 7.9, h: 4.55, capwap: true });
    d.bullets(s, [
      { head: '初めの状態', text: 'WLC は工場出荷。AP は名前もタグもない' },
      { head: '設定済み', text: 'CORE(VLAN・SVI・DHCP)・ISE の admin・拠点のルーター・インターネット' },
      { head: 'ゴール', text: '12 項目のチェックがすべて ✓' },
      { head: '点線(青)', text: 'AP と WLC の CAPWAP(Phase 2 から)' },
      { head: '太線(黄)', text: 'WLC1 と WLC2 の RP ケーブル' },
    ], { x: 8.75, y: TOP, w: 3.98, h: 4.9, fontSize: 13.5 });
  }

  S.tbl('アドレスと VLAN', '10.30.x.0/24 が本社、10.31.x.0/24 が拠点です。ゲートウェイは .1(本社は CORE、拠点は BR-RTR)', ['VLAN', '名前', 'サブネット', '使う機器・端末'], [
    ['10', 'WLC-MGMT', '10.30.10.0/24', 'WMI 10.30.10.5・WLC2 の仮 .6・RMI .11 / .12'],
    ['11', 'AP', '10.30.11.0/24', '本社の AP(DHCP・option 43)'],
    ['20', 'STAFF', '10.30.20.0/24', 'NOTE-STAFF(PSK)・802.1X の既定'],
    ['30', 'GUEST', '10.30.30.0/24', 'GUEST1(Web 認証)。DNS は 198.51.100.10'],
    ['40 / 50', 'SALES / DEV', '10.30.40.0/24・10.30.50.0/24', 'SALES1・DEV1(ISE が割り当て)'],
    ['100', 'SERVER', '10.30.100.0/24', 'SRV1 .10・ISE .20'],
    ['110 / 120', 'BR-AP / BR-STAFF', '10.31.110.0/24・10.31.120.0/24', '拠点の AP / NOTE-BR(拠点で直接)'],
    ['—', 'インターネット', '198.51.100.0/24', 'EXT-SRV 198.51.100.10'],
  ], { colW: [1.4, 2.4, 3.6, 4.733], fs: 12.5 });

  S.tbl('作る SSID とパスワード(ラボ用の架空の値)', 'WLAN プロファイル・ポリシー・タグの名前もラボと同じにします', ['SSID(プロファイル・ID)', 'つなぎ方', 'ポリシー(VLAN)', 'タグ', 'パスワードなど'], [
    ['LAB-STAFF(STAFF・1)', 'WPA2-PSK', 'PP-STAFF(20)', 'PT-HQ', 'PSK:Lab#Staff2026'],
    ['LAB-CORP(CORP・2)', '802.1X(DOT1X-ISE)', 'PP-CORP(20・AAA)', 'PT-HQ', 'sales01 / dev01:Lab#User2026'],
    ['LAB-GUEST(GUEST・3)', 'Web 認証(WEBAUTH-LOCAL)', 'PP-GUEST(30)', 'PT-HQ', 'guest01:Lab#Guest2026'],
    ['LAB-STAFF(拠点)', 'WPA2-PSK', 'PP-BR-STAFF(BR-STAFF)', 'PT-BR・ST-BR', 'PSK:Lab#Staff2026'],
  ], { colW: [3.0, 2.6, 2.6, 1.6, 2.333], rowH: 0.62, point: 'WLC の admin・enable は Lab#Admin2026、RADIUS の共有シークレットは Lab#Radius26。どれもラボ用の架空の値です' });

  S.tbl('Phase の地図', 'どの機器で何をして、どう確かめるか。左から順に進めます', ['Phase', '機器', 'すること', '成功のしるし'], [
    ['1', 'ACC-HQ・CORE', 'AP のポート(VLAN 11)・option 43', 'AP が 10.30.11.x をもらう'],
    ['2', 'WLC1・WLC2', '管理 IP・トランク・ユーザー・WMI', 'CORE から .5 と .6 に ping が届く'],
    ['3', 'WLC1・WLC2', 'RMI・renumber・priority・reload', 'show redundancy で STANDBY HOT'],
    ['4', 'WLC(組)', 'AP の名前を付ける', 'AP-HQ-01・02 が Registered'],
    ['5', 'WLC', 'WLAN STAFF・PP-STAFF・PT-HQ・AP のタグ', 'NOTE-STAFF が 10.30.20.x'],
    ['6', 'ISE(GUI)', 'ネットワークデバイス・ユーザー・認可', 'ISE の 4 つの設定がそろう'],
    ['7', 'WLC', 'AAA・WLAN CORP・PP-CORP', 'SALES1 が 10.30.40.x、DEV1 が 10.30.50.x'],
    ['8', 'CORE・WLC', 'ACL・パラメータマップ・ゲスト・WLAN GUEST', 'ログイン後にインターネットだけ'],
    ['9', 'BR-SW・WLC', 'トランク・Flex・サイトタグ・PT-BR', 'NOTE-BR が 10.31.120.x'],
    ['10', 'WLC', 'channel global・force-switchover', '別のチャネル・切りかえても通信が続く'],
  ], { colW: [0.9, 2.0, 5.0, 4.233], fs: 12.5 });

  S.cards('ラボの使い方', '統合サンドボックスの「無線 LAN」タブで操作します', [
    { icon: 'FaTerminal', head: 'CLI', body: '機器をクリックしてコンソールを開く。WLC・スイッチ・ルーターは IOS XE と同じ書き方' },
    { icon: 'FaLaptop', head: '端末の Wi-Fi', body: '端末の画面の「見えるネットワーク」から SSID を選び、キーやユーザー名を入れて接続' },
    { icon: 'FaDesktop', head: 'ISE の GUI', body: 'ISE をクリックすると GUI。メニューの名前は本物の ISE 3.3 と同じ' },
    { icon: 'FaClipboardCheck', head: '進み具合', body: 'WLC の画面に 12 項目のチェック。✓ になれば次へ' },
  ], { cols: 4, layout: 'stack', bs: 13, point: '保存はクラウド(ブラウザーを閉じても続きから)。HA の同期は少し時間がかかるので、STANDBY HOT になるまで待ちます' });

  // ---------------- 02 Phase 1〜2 ----------------
  d.section('02', 'Phase 1〜2 初期設定', 'スイッチで AP が IP をもらえるようにし、WLC をネットワークにつなぐ');

  S.cli('Phase 1:AP のポートと option 43', 'ACC-HQ の AP のポートを VLAN 11 にし、CORE の DHCP に WLC の場所を足します',
    'ACC-HQ(config)#interface range GigabitEthernet1/0/1 - 2\nACC-HQ(config-if-range)#switchport mode access\nACC-HQ(config-if-range)#switchport access vlan 11\nACC-HQ(config-if-range)#spanning-tree portfast\n\nCORE(config)#ip dhcp pool AP-POOL\nCORE(dhcp-config)#option 43 hex f104.0a1e.0a05',
    [
      { head: 'Gi1/0/1・1/0/2', text: 'AP-HQ-01・AP-HQ-02 がつながるポート' },
      { head: 'portfast', text: 'AP がすぐ通信を始められるように' },
      { head: 'AP-POOL', text: 'CORE に作ってある AP 用の DHCP プール(ネットワーク・ゲートウェイは設定済み)' },
      { head: 'f104.0a1e.0a05', text: 'WLC 1 台、10.30.10.5(資料① 06 章)' },
      { head: '確かめる', text: 'AP をクリックして IP 設定を見る(10.30.11.x)' },
    ], { label: 'ACC-HQ・CORE(Phase 1)', codeW: 7.6 });

  S.cli('Phase 2:WLC1 の初期設定', 'VLAN・管理 IP・トランク・既定ルート・ユーザーを入れ、最後に WMI を決めます',
    'hostname WLC1\nvlan 10\n name WLC-MGMT\n! 20 STAFF・30 GUEST・40 SALES・50 DEV も同じように作る\ninterface Vlan10\n ip address 10.30.10.5 255.255.255.0\n no shutdown\ninterface TenGigabitEthernet0/0/0\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30,40,50\nip route 0.0.0.0 0.0.0.0 10.30.10.1\nusername admin privilege 15 secret Lab#Admin2026\nenable secret Lab#Admin2026\nline vty 0 4\n login local\n transport input ssh\nntp server 10.30.100.10\nwireless management interface Vlan10\nend\nwrite memory',
    [
      { head: 'VLAN に名前', text: 'ISE は VLAN を名前(SALES・DEV)で返すので、名前まで付ける' },
      { head: 'Te0/0/0', text: 'CORE の Gi1/0/1 へのトランク' },
      { head: 'WMI', text: '最後の行で、AP の参加先が 10.30.10.5 に決まる' },
      { head: 'パスワード', text: 'ラボ用の架空の値' },
    ], { label: 'WLC1(configure terminal のあと)', codeW: 7.9, h: 4.95 });

  S.cli('Phase 2:WLC2 の初期設定と確かめ方', 'WLC2 は HA を組むまでの仮の設定です(管理 IP は 10.30.10.6)',
    'hostname WLC2\nvlan 10\n name WLC-MGMT\ninterface Vlan10\n ip address 10.30.10.6 255.255.255.0\n no shutdown\ninterface TenGigabitEthernet0/0/0\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30,40,50\nip route 0.0.0.0 0.0.0.0 10.30.10.1\nusername admin privilege 15 secret Lab#Admin2026\nenable secret Lab#Admin2026\nend\nwrite memory\n\nCORE#ping 10.30.10.5\nCORE#ping 10.30.10.6',
    [
      { head: 'WLC2 の設定', text: 'HA を組むと消えて、WLC1 の設定に置きかわる。最小限でよい' },
      { head: 'ping', text: 'CORE から 2 台に届けば Phase 2 の ✓' },
      { head: 'AP', text: 'WMI ができると、AP が WLC1 に参加し始める(show ap summary)' },
    ], { label: 'WLC2・CORE(Phase 2)', codeW: 7.6, h: 4.95 });

  S.quiz('02', 'Phase 1〜2 初期設定', Q['02']);

  // ---------------- 03 Phase 3 ----------------
  d.section('03', 'Phase 3 冗長化(HA SSO)', '2 台に RMI を入れ、番号と優先度を決めて再起動する');

  S.steps('Phase 3 の流れ', '順番が大事です。WLC1 の設定が残るように、WLC1 を Active にします', [
    { head: '2 台に RMI', body: 'redun-management interface Vlan10 chassis 1 address 10.30.10.11 chassis 2 address 10.30.10.12(2 台とも同じ)' },
    { head: '保存', body: 'write memory(2 台とも)' },
    { head: 'WLC2 を 2 番に', body: 'WLC2# chassis 1 renumber 2(確認に yes)' },
    { head: 'WLC1 を Active に', body: 'WLC1# chassis 1 priority 2' },
    { head: '2 台を再起動', body: 'reload(2 台とも)。起動すると組になる' },
    { head: '待って確かめる', body: 'show chassis・show redundancy。STANDBY HOT になるまで少し待つ' },
  ], { headW: 3.0, bs: 13 });

  S.cli('Phase 3 のコマンド', 'RMI の行は 2 台でまったく同じにします(紙面では 2 行ですが 1 行で入れる)',
    'WLC2(config)#redun-management interface Vlan10 chassis 1\n  address 10.30.10.11 chassis 2 address 10.30.10.12\nWLC2(config)#end\nWLC2#write memory\nWLC2#chassis 1 renumber 2\nDo you want to continue?[y/n]? [yes]: yes\n\nWLC1(config)#redun-management interface Vlan10 chassis 1\n  address 10.30.10.11 chassis 2 address 10.30.10.12\nWLC1(config)#end\nWLC1#write memory\nWLC1#chassis 1 priority 2\n\nWLC1#reload\nWLC2#reload',
    [
      { head: 'renumber', text: '番号を変えたら再起動で反映' },
      { head: 'priority 2', text: '2 が最大。大きい方が Active' },
      { head: '再起動のあと', text: 'WLC2 のコンソールは「Standby console disabled」になる' },
      { head: '名前', text: '組になると Standby も WLC1 の設定(hostname WLC1)になる' },
    ], { label: 'WLC2・WLC1(Phase 3)', codeW: 7.9, h: 4.95 });

  S.cli('Phase 3 の確かめ方', 'Active と Standby がそろい、相手(2 行目)が STANDBY HOT なら ✓ です',
    'WLC1#show chassis\nChassis#   Role    Mac Address     Priority Version  State  IP\n*1       Active   00a3.8ef4.7449     2      V02     Ready  169.254.10.11\n 2       Standby  00a3.8e5a.e94c     1      V02     Ready  169.254.10.12\n\nWLC1#show redundancy | include Software state\n        Current Software state = ACTIVE\n        Current Software state = STANDBY HOT\n\nWLC2(コンソール)\nStandby console disabled',
    [
      { head: 'IP 欄', text: '169.254.10.11 / .12(RMI から自動で作られる)' },
      { head: '2 行目が相手', text: '相手(Standby)が STANDBY HOT なら同期が終わった。組んだ直後は少し待つ' },
      { head: 'AP', text: '組んだあとも AP は 10.30.10.5 に Registered(show ap summary)' },
      { head: 'show chassis rmi', text: 'RMI の IP も確かめられる' },
    ], { label: 'WLC1(出力は一部を省略)', codeW: 8.1 });

  S.quiz('03', 'Phase 3 冗長化(HA SSO)', Q['03']);

  // ---------------- 04 Phase 4〜5 ----------------
  d.section('04', 'Phase 4〜5 AP と SSID', 'AP に名前を付け、最初の SSID(社員用の LAB-STAFF)を出す');

  S.cli('Phase 4:AP の名前を付ける', '参加したばかりの AP は「AP + MAC アドレス」の名前です。分かりやすい名前に変えます',
    'WLC1#show ap summary\nAP Name            AP Model     Ethernet MAC    IP Address    State\nAP00A2.EE41.3204   C9120AXI-Q   00a2.ee41.3204  10.30.11.12   Registered\nAP00A2.EE7B.48C5   C9120AXI-Q   00a2.ee7b.48c5  10.30.11.11   Registered\n\nWLC1#show ap cdp neighbors\nAP Name            AP IP         Neighbor Name  Neighbor Port\nAP00A2.EE41.3204   10.30.11.12   ACC-HQ         GigabitEthernet1/0/2\nAP00A2.EE7B.48C5   10.30.11.11   ACC-HQ         GigabitEthernet1/0/1\n\nWLC1#ap name AP00A2.EE7B.48C5 name AP-HQ-01\nWLC1#ap name AP00A2.EE41.3204 name AP-HQ-02',
    [
      { head: 'ap name … name …', text: '特権モード(WLC1#)で打つ' },
      { head: 'どちらがどれ', text: 'show ap cdp neighbors でスイッチのポートが分かる。Gi1/0/1 の AP を AP-HQ-01 にする' },
      { head: '✓ の条件', text: 'AP-HQ-01・AP-HQ-02 が Registered' },
    ], { label: 'WLC1(Phase 4、出力は一部を省略)', codeW: 8.1 });

  S.cli('Phase 5:WLAN・ポリシー・タグ', 'STAFF を作り、PP-STAFF(VLAN 20)と組にして PT-HQ に入れ、本社の AP に付けます',
    'wlan STAFF 1 LAB-STAFF\n no security wpa akm dot1x\n security wpa akm psk\n security wpa psk set-key ascii 0 Lab#Staff2026\n no shutdown\nwireless profile policy PP-STAFF\n vlan 20\n no shutdown\nwireless tag policy PT-HQ\n wlan STAFF policy PP-STAFF\n exit\nap 00a2.ee7b.48c5\n policy-tag PT-HQ\n exit\nap 00a2.ee41.3204\n policy-tag PT-HQ\nend',
    [
      { head: 'ap <MAC>', text: '有線の MAC(Ethernet MAC)で指定する' },
      { head: 'no shutdown', text: 'WLAN とポリシーの両方に必要' },
      { head: 'PT-HQ', text: 'Phase 7・8 で CORP と GUEST も足していく' },
      { head: 'パスワード', text: 'ラボ用の架空の値' },
    ], { label: 'WLC1(configure terminal のあと)', codeW: 7.4, h: 4.95 });

  S.cli('Phase 5 の確かめ方', 'NOTE-STAFF の Wi-Fi で LAB-STAFF を選び、セキュリティ キーを入れて接続します',
    'WLC1#show wlan summary\nID   Profile Name   SSID        Status  Security\n1    STAFF          LAB-STAFF   UP      [WPA2][PSK][AES]\n\nWLC1#show wireless client summary\nMAC Address    AP Name    Type ID   State   Protocol  Method\n8c8d.28ab.bb58 AP-HQ-01   WLAN 1    Run     11ax(5)   None\n\nWLC1#show ap tag summary',
    [
      { head: '端末の画面', text: '「見えるネットワーク」→ LAB-STAFF → 接続… → キー' },
      { head: '✓ の条件', text: 'NOTE-STAFF が 10.30.20.x をもらう' },
      { head: 'Method 欄', text: 'PSK のときは None(802.1X ではない、の意味)' },
      { head: 'つながらない', text: 'タグが付いているか(show ap tag summary)・キーの打ち間違い' },
    ], { label: 'WLC1(出力は一部を省略)', codeW: 7.6 });

  S.quiz('04', 'Phase 4〜5 AP と SSID', Q['04']);
};
