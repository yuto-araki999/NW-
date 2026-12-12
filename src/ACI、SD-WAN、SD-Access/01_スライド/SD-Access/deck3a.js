// Deck 3 part A: 全体像・Phase 1〜6
const { MX, CW, TOP } = require('./lib');
module.exports = function (d, S) {
  const C = d.C;
  let s;
  d.title({
    kicker: 'Cisco SD-Access 学習シリーズ 3 / 3',
    title: 'Cisco SD-Access\n入門 ③',
    subtitle: '設定・構築の流れ',
    meta: '対象バージョン:Catalyst Center 2.3.7 / ISE 3.3 / Catalyst 9000(IOS XE)\n前提:資料①②/ 構築ラボ:統合サンドボックスの「SD-Access」タブ',
    notes: '工場出荷のエッジから SD-Access のファブリックを一から作る流れを、Phase 1〜9 に分けて説明します。値はすべて構築ラボ・構築手順書・Excel と同じです。',
  });

  S.intro('工場出荷のスイッチから、SD-Access のファブリックを一から作る流れが分かります', [
    '構築の Phase と、それぞれ「どこで・何をするか」が分かる',
    'シード・ISE・Catalyst Center の準備ができる',
    'LAN Automation・Policy・Fabric・Host Onboarding を順に設定できる',
    '各 Phase の確認方法と、よくあるトラブルが分かる',
  ], 2, 'この資料の値は、構築ラボ(統合サンドボックスの SD-Access タブ)・構築手順書(PDF)・詳細手順書とパラメータシート(Excel)と同じです。パスワードはすべてラボ用の架空の値です。');

  d.agenda('目次', 'この資料は 10 の章で構成されています', [
    { no: '01', title: '全体像と例のネットワーク', desc: 'Phase・役割分担・構成・決めておく値' },
    { no: '02', title: 'Phase 1 シードの CLI', desc: 'BORDER1・BORDER2 の最小限の設定' },
    { no: '03', title: 'Phase 2〜3 ISE と連携', desc: 'ISE の準備・Catalyst Center への登録' },
    { no: '04', title: 'Phase 4 Design', desc: 'サイト・共通設定・認証情報・IP プール' },
    { no: '05', title: 'Phase 5〜6 LAN Automation', desc: 'シードの登録・エッジの自動参加' },
    { no: '06', title: 'Phase 7 Policy', desc: 'VN・グループ・マトリクス' },
    { no: '07', title: 'Phase 8 Fabric', desc: 'CP+ボーダー・ハンドオフ・エッジ' },
    { no: '08', title: 'Phase 9 端末と外部接続', desc: 'Anycast GW・ISE 認可・FUSION' },
    { no: '09', title: '最終確認とトラブルシュート', desc: '通信テスト・確認コマンド・トラブル' },
    { no: '10', title: 'まとめ', desc: 'Phase の振り返り' },
  ]);

  // ---------------- 01 全体像 ----------------
  d.section('01', '全体像と例のネットワーク', 'まずは「どの順番で・どこで・何をするか」の地図を手に入れよう');

  S.tbl('構築の全体の流れ', 'Phase 1〜9 の順に進めます。前の Phase の確認が取れてから次へ', ['Phase', '内容', '作業する場所', '終わりの目安'], [
    ['1', 'シード(BORDER1・2)の最小限の CLI', '機器の CLI', 'CATC → Loopback0 に ping'],
    ['2', 'ISE の準備(ERS・グループ・ユーザー・エンドポイント)', 'ISE', 'ユーザー 3・エンドポイント 1'],
    ['3', 'Catalyst Center と ISE の連携', 'Catalyst Center・ISE', 'ACTIVE'],
    ['4', 'Design(サイト・共通設定・認証情報・IP プール)', 'Catalyst Center', 'プール 4 つ'],
    ['5', 'シードの Discovery と Provision', 'Catalyst Center', 'Managed・Provisioned'],
    ['6', 'LAN Automation とエッジの Provision', 'Catalyst Center', 'EDGE1・2 が Managed'],
    ['7', 'Policy(VN・スケーラブルグループ・マトリクス)', 'Catalyst Center', 'Deploy 済み'],
    ['8', 'Fabric(CP+ボーダー・ハンドオフ・エッジ)', 'Catalyst Center', 'LISP セッション Up'],
    ['9', 'Host Onboarding・ISE 認可・FUSION', 'Catalyst Center・ISE・CLI', '通信テストが期待どおり'],
  ], { colW: [1.0, 5.6, 2.8, 2.733], fs: 12.5 });

  S.cards('どこで・何をするか', '3 つの場所を行き来しながら作ります', [
    { icon: 'FaTerminal', head: '機器の CLI', body: ['Phase 1:シードの最小限の設定', 'Phase 9:FUSION(ファブリックの外)', '確認の show コマンド'] },
    { icon: 'FaUserShield', head: 'ISE の GUI', body: ['Phase 2:ERS・グループ・ユーザー・エンドポイント', 'Phase 3:pxGrid の承認', 'Phase 9:認可プロファイルとルール'] },
    { icon: 'FaCogs', head: 'Catalyst Center の GUI', body: ['Phase 3〜9 のほとんど', 'エッジの設定は CLI で一切しない', '(LAN Automation と Fabric が生成)'] },
  ], { cols: 3, layout: 'stack', point: 'ラボでは、CATC・ISE の機器をクリックして右のパネルから GUI を開きます(初回は admin のパスワードを設定)' });

  s = d.content('この資料の例のネットワーク', 'CP+ボーダー 2 台・エッジ 2 台の小規模サイト。ラボと同じ構成です');
  S.topo(s, { x: MX, y: TOP + 0.3, w: 7.3, h: 4.2 });
  d.bullets(s, [
    { head: 'FUSION', text: '設定済み(共有サービスの VLAN 100・DHCP・シードへの静的ルート)' },
    { head: 'BORDER1・2', text: 'Phase 1 で CLI。LAN Automation のシード' },
    { head: 'EDGE1・2', text: '工場出荷(9300 の 2 台スタック)。LAN Automation で参加' },
    { head: '端末', text: 'EMP-PC・GST-PC・PRN1(EDGE1)、CON-PC(EDGE2)' },
  ], { x: 8.6, y: TOP, w: 4.1, h: 4.4, fontSize: 13.5 });

  S.tbl('機器と IP アドレス', 'パラメータシート(Excel)の「機器一覧」と同じ値です', ['機器', '種類', '役割', 'アドレス'], [
    ['CATC', 'Catalyst Center 2.3.7.6', 'SDN コントローラー', '10.10.100.10/24'],
    ['ISE', 'ISE 3.3 patch 2', '認証・ポリシー', '10.10.100.20/24'],
    ['SRV1', 'サーバー', 'DNS(共有サービス)', '10.10.100.30/24'],
    ['FUSION', 'C9407R', 'フュージョン・DHCP(AS 65000)', 'Lo0 10.10.255.254 / Vlan100 10.10.100.1'],
    ['BORDER1 / 2', 'C9407R', 'CP+ボーダー・シード', 'Lo0 10.10.255.1 / .2'],
    ['EDGE1 / 2', 'C9300-48P × 2 スタック', 'エッジ(LAN Automation)', 'Lo0 10.10.240.1 / .2(自動)'],
    ['EMP-PC / CON-PC / PRN1', 'PC・プリンター', '社員・委託先・プリンター', 'DHCP 10.20.10.x(CORP_USERS)'],
    ['GST-PC', 'PC', 'ゲスト', 'DHCP 10.20.20.x(GUEST_USERS)'],
  ], { colW: [2.6, 2.9, 3.0, 3.633], fs: 12.5 });

  S.tbl('Phase 0 設計:決めておく値', '画面に入れる前に、値を決めてパラメータシートに書いておきます', ['分類', '決める値', 'ラボの値'], [
    ['サイト', '階層の名前', 'Global / JAPAN / TOKYO-HQ'],
    ['アドレス', 'LAN・Transit・端末用のプール', 'LAN_POOL・BORDER_HANDOFF・CORP_USERS・GUEST_USERS'],
    ['VN / グループ', 'VN 名、追加する SGT と番号', 'CORP・GUEST / Printers = 20'],
    ['ポリシー', '拒否するグループの組み合わせ', 'Contractors → Employees・Printers を Deny'],
    ['ハンドオフ', 'ボーダーと外部の AS 番号', 'ボーダー 65001 / FUSION 65000'],
    ['認証', 'テンプレート・ユーザーのグループ', 'Closed Authentication / EMPLOYEES・CONTRACTORS・GUESTS'],
    ['アカウント', 'CLI・SNMPv3・RADIUS・IS-IS の資格情報', '(Excel には記載しない。ラボは架空の値)'],
  ], { colW: [2.0, 4.0, 6.133], fs: 12.5, point: 'パスワード・共有鍵などの秘密情報は、パラメータシートに書かず別の安全な方法で管理します' });

  // ---------------- 02 Phase 1 ----------------
  d.section('02', 'Phase 1 シードの CLI', 'LAN Automation の起点になる 2 台だけ、手で最小限の設定を入れます');

  S.cli('シードの設定(BORDER1)', 'BORDER2 は Loopback0 10.10.255.2・Gi1/0/1 10.10.254.6・既定ルート 10.10.254.5',
    'enable\nconfigure terminal\nhostname BORDER1\nip routing\nip domain-name lab.local\nusername admin privilege 15 secret Lab#Admin2026\nenable secret Lab#Admin2026\ncrypto key generate rsa modulus 2048\nip ssh version 2\nsnmp-server group DNAC v3 priv\nsnmp-server user dnac DNAC v3 auth sha Lab#Snmp2026\n  priv aes 128 Lab#Priv2026\nline vty 0 4\n login local\n transport input ssh\ninterface Loopback0\n ip address 10.10.255.1 255.255.255.255\ninterface GigabitEthernet1/0/1\n no switchport\n ip address 10.10.254.2 255.255.255.252\n no shutdown\nip route 0.0.0.0 0.0.0.0 10.10.254.1\nend',
    [
      { head: 'Loopback0', text: '管理と RLOC に使う /32' },
      { head: 'Gi1/0/1', text: 'FUSION へのルーテッドリンク' },
      { head: '既定ルート', text: 'CATC・ISE(10.10.100.0/24)へ' },
      { head: 'SSH・SNMPv3', text: 'Catalyst Center が使う。Design の認証情報と同じ値' },
      { head: 'エッジ側のポート', text: 'Gi1/0/3・Gi1/0/4 は何も設定しない' },
    ], { label: 'BORDER1  CLI(パスワードはラボ用の架空の値。snmp-server user は 1 行で入力)', cfs: 10.5 });

  S.tbl('Phase 1 の確認', 'Catalyst Center から Loopback0 に届けば OK です', ['確認', 'コマンド / 操作', '期待する結果'], [
    ['FUSION へのリンク', 'BORDER1# ping 10.10.254.1', '!!!!!'],
    ['既定ルート', 'BORDER1# show ip route', 'S* 0.0.0.0/0 via 10.10.254.1'],
    ['CATC からの到達性', 'FUSION# ping 10.10.255.1 source Vlan100(ラボはチェックリストで自動確認)', '!!!!!'],
    ['ラボの進み具合', 'CATC のパネル → 構築ラボの進み具合', '「Phase 1」に ✓'],
  ], { colW: [2.8, 5.6, 3.733], fs: 13, point: 'FUSION にはシードの Loopback0 と LAN_POOL(10.10.240.0/24)への静的ルートが、最初から入っています' });

  // ---------------- 03 Phase 2〜3 ----------------
  d.section('03', 'Phase 2〜3 ISE と連携', 'ISE に必要なものを作り、Catalyst Center とつなぎます');

  S.steps('Phase 2 ISE の準備', 'ISE の機器をクリック → 右のパネルで admin のパスワードを設定してから GUI を開きます', [
    { head: 'ERS を有効化', body: 'Administration → System → Settings(ERS Settings):ERS を読み書き(Read/Write)で有効に' },
    { head: 'ユーザーのグループ', body: 'Identity Management → Groups:EMPLOYEES・CONTRACTORS・GUESTS' },
    { head: 'ユーザー', body: 'emp01(EMPLOYEES)・con01(CONTRACTORS)・guest01(GUESTS)。パスワード Lab#User2026(ラボ用)' },
    { head: 'エンドポイント', body: 'エンドポイントグループ PRINTERS を作り、PRN1 の MAC 52:54:00:DD:DD:15 を登録' },
  ], { headW: 3.0, bs: 13, point: '認可プロファイルとルールは、VLAN 名とグループができる Phase 9 で作ります' });

  S.gui('Phase 3 Catalyst Center に ISE を登録', 'CATC の機器をクリック → admin のパスワードを設定 → GUI', ['System', 'Authentication and Policy Servers', '→', 'Add'], ['項目', '入力する値', 'メモ'], [
    ['Server IP Address', '10.10.100.20', 'ISE'],
    ['Shared Secret', 'Lab#Radius26', 'RADIUS の共有鍵(ラボ用)'],
    ['Username', 'admin', 'ISE の管理者'],
    ['Password', 'Lab#Admin2026', 'ラボ用'],
  ], { colW: [3.0, 4.0, 5.133], fs: 14, point: '登録後は INPROGRESS。ISE の pxGrid Services で Catalyst Center のクライアントを承認(Approve)すると ACTIVE になります' });

  S.flow('Phase 3 の流れと確認', 'ISE が ACTIVE になれば、グループベースのポリシーが使えるようになります', [
    { head: 'CATC で追加', body: ['IP・共有鍵', '資格情報'] },
    { head: 'INPROGRESS', body: ['ERS で接続', '証明書の交換'] },
    { head: 'ISE で承認', body: ['pxGrid Services', 'Approve'] },
    { head: 'ACTIVE', body: ['グループと', 'マトリクスが使える'] },
  ], { below: ['FAILED のとき:ISE の ERS が無効、admin のパスワード違い、ISE の IP の打ち間違いが多い', '確認:Authentication and Policy Servers の Status が ACTIVE、構築ラボの進み具合の Phase 3 に ✓'] });

  // ---------------- 04 Phase 4 ----------------
  d.section('04', 'Phase 4 Design', 'サイト・共通設定・認証情報・IP プールを作ります');

  S.gui('サイトと共通設定', 'サイトを作り、ネットワーク設定と認証情報を入れます', ['Design', 'Network Hierarchy  /  Network Settings'], ['画面', '項目', '値'], [
    ['Network Hierarchy', 'Area / Building', 'JAPAN / TOKYO-HQ(→ Global/JAPAN/TOKYO-HQ)'],
    ['Network Settings', 'AAA Server(Client/Endpoint・RADIUS)', '10.10.100.20(ISE)'],
    ['Network Settings', 'DHCP Server / DNS Server', '10.10.100.1 / 10.10.100.30'],
    ['Device Credentials', 'CLI Username / Password / Enable', 'admin / Lab#Admin2026 / Lab#Admin2026'],
    ['Device Credentials', 'SNMPv3 Username / Auth(SHA)/ Privacy(AES128)', 'dnac / Lab#Snmp2026 / Lab#Priv2026'],
  ], { colW: [2.6, 4.4, 5.133], fs: 13, point: '認証情報は Phase 1 でシードに入れた値と同じにします(違うと Discovery で Managed になりません)' });

  S.gui('IP Address Pools', 'サイト TOKYO-HQ に 4 つのプールを作ります', ['Design', 'IP Address Pools', '→', 'Reserve IP Pool'], ['Name', 'Subnet', 'Type', 'Gateway', 'DHCP / DNS'], [
    ['LAN_POOL', '10.10.240.0/24', 'LAN', '—', '—'],
    ['BORDER_HANDOFF', '10.10.250.0/24', 'Transit', '—', '—'],
    ['CORP_USERS', '10.20.10.0/24', 'Generic', '10.20.10.1', '10.10.100.1 / 10.10.100.30'],
    ['GUEST_USERS', '10.20.20.0/24', 'Generic', '10.20.20.1', '10.10.99.1 /(サイトの DNS)'],
  ], { colW: [2.6, 2.4, 1.6, 2.2, 3.333], fs: 14, point: 'LAN のプールは /25 より大きい必要があります。GUEST の DHCP は FUSION の vrf GUEST にある 10.10.99.1' });

  // ---------------- 05 Phase 5〜6 ----------------
  d.section('05', 'Phase 5〜6 LAN Automation', 'シードを Discovery で登録し、エッジを PnP で自動的に参加させます');

  S.steps('Phase 5 シードの Discovery と Provision', 'シードを Catalyst Center の管理下に入れ、サイトに割り当てます', [
    { head: 'Discovery', body: 'Provision → Inventory → Discovery:10.10.255.1 〜 10.10.255.2' },
    { head: '状態を確認', body: 'BORDER1・BORDER2 が Reachable / Managed になるのを待つ' },
    { head: 'Provision', body: '各シードを選んで Provision(サイト Global/JAPAN/TOKYO-HQ)' },
    { head: '確認', body: 'Provisioning Status = Success。シードに AAA・RADIUS(ISE)の設定が入る' },
  ], { headW: 3.0, bs: 13.5, point: 'Managed にならないとき:シードの SSH・SNMPv3 と Design の認証情報が一致しているか確認' });

  S.gui('Phase 6 LAN Automation の開始', 'シード 2 台のエッジ側のポートから、工場出荷のスイッチを探します', ['Provision', 'LAN Automation', '→', 'Start'], ['項目', '値'], [
    ['Primary Device / Ports', 'BORDER1 / GigabitEthernet1/0/3・1/0/4'],
    ['Peer Device / Ports', 'BORDER2 / GigabitEthernet1/0/3・1/0/4'],
    ['Discovered Device Site', 'Global/JAPAN/TOKYO-HQ'],
    ['Main IP Pool', 'LAN_POOL(10.10.240.0/24)'],
    ['IS-IS Domain Password', 'Lab#Isis2026(ラボ用)'],
    ['Hostname Map', 'FOC2716Y0R2,EDGE1;FOC2716Y0S9,EDGE2(シリアル番号,ホスト名 を ; で区切る)'],
    ['Discovery Depth', '2'],
  ], { colW: [3.6, 8.533], fs: 13.5 });

  S.tbl('Phase 6 LAN Automation の結果', 'Start すると EDGE1・EDGE2 が PnP で参加し、次のアドレスが自動で割り当てられます', ['機器', 'Loopback0', 'BORDER1 とのリンク', 'BORDER2 とのリンク'], [
    ['EDGE1(FOC2716Y0R2)', '10.10.240.1/32', 'Gi1/0/8 10.10.240.129/31(相手 .128)', 'Gi2/0/8 10.10.240.131/31(相手 .130)'],
    ['EDGE2(FOC2716Y0S9)', '10.10.240.2/32', 'Gi1/0/8 10.10.240.133/31(相手 .132)', 'Gi2/0/8 10.10.240.135/31(相手 .134)'],
  ], { colW: [2.6, 2.0, 3.766, 3.767], fs: 13.5, point: '2 台の Status が Completed になったら Stop。その後 Provision → Inventory で EDGE1・EDGE2 を Provision(サイト)します' });

  S.cli('Phase 6 の確認(EDGE1)', 'エッジは LAN Automation で設定されたので、admin / Lab#Admin2026 でログインします',
    'User Access Verification\nUsername: admin\nPassword:\nEDGE1>enable\nPassword:\nEDGE1#show isis neighbors\nSystem Id   Type Interface  IP Address      State\nBORDER1     L2   Gi1/0/8    10.10.240.128   UP\nBORDER2     L2   Gi2/0/8    10.10.240.130   UP\n\nEDGE1#show ip route isis\ni*L2  0.0.0.0/0 [115/10] via 10.10.240.128, Gi1/0/8\n                [115/10] via 10.10.240.130, Gi2/0/8\ni L2  10.10.240.2/32 [115/30] via 10.10.240.128\ni L2  10.10.255.1/32 [115/20] via 10.10.240.128\ni L2  10.10.255.2/32 [115/20] via 10.10.240.130',
    [
      { head: '隣接', text: 'シード 2 台と UP(冗長)' },
      { head: '既定ルート', text: 'シードの default-information originate(ECMP)' },
      { head: '相手の Loopback0', text: 'EDGE2・BORDER の /32 が見えれば、アンダーレイは完成' },
    ], { label: 'EDGE1', cfs: 11 });
};
