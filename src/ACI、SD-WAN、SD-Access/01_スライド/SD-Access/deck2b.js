// Deck 2 part B: Fabric Sites・Host Onboarding・ISE・生成される設定・確認コマンド・用語集
const { MX, CW, TOP } = require('./lib');
module.exports = function (d, S) {
  const C = d.C;
  let s;
  // ---------------- 07 Fabric Sites ----------------
  d.section('07', 'Fabric Sites', 'サイトをファブリックにして、機器に役割を付けます');

  S.gui('ファブリックサイトの作成', 'どのサイトをファブリックにするか、全体の基本方針を決めます', ['Provision', 'Fabric Sites', '→', 'Create Fabric Site'], ['項目', '意味', 'ラボの値'], [
    ['Site', 'ファブリックにするサイト(Area か Building)', 'Global/JAPAN/TOKYO-HQ'],
    ['Authentication Template', 'アクセスポートの認証の方式(次の章)', 'Closed Authentication'],
    ['Control Plane の方式', 'LISP Pub/Sub(新規の推奨)か LISP/BGP', '(ラボの画面にはない)'],
    ['Virtual Networks', 'このファブリックで使う VN を追加', 'CORP・GUEST'],
  ], { colW: [3.0, 5.6, 3.533], fs: 13.5, point: 'VN を追加すると、ボーダー・エッジに VRF と LISP の instance-id(CORP 4099・GUEST 4100)が作られます' });

  S.tbl('機器への役割の付け方', 'Fabric Infrastructure(構成図)で機器を選び、役割を付けます', ['役割', '付ける機器', 'できること・注意'], [
    ['Control Plane', 'ボーダーと兼用が多い。2 台で冗長', 'LISP の Map Server / Resolver。最初に付ける'],
    ['Border', 'ファブリックの出口のスイッチ', 'Layer 3 Handoff の設定が必要(次のスライド)'],
    ['Edge', 'アクセススイッチ', 'Host Onboarding でポートと GW を設定'],
    ['Control Plane + Border', '小規模サイトでよく使う組み合わせ', 'ラボの BORDER1・BORDER2'],
    ['Fabric in a Box', '1 台で CP・Border・Edge を兼ねる', '小さな拠点向け'],
  ], { colW: [3.0, 4.4, 4.733], fs: 13.5, point: '順番は「コントロールプレーン → ボーダー → エッジ」。エッジは CP がいないと LISP に登録できません' });

  S.gui('ボーダーの Layer 3 Handoff', 'ボーダーの外側(フュージョン)と VN ごとにつなぐ設定です', ['Fabric Sites', 'TOKYO-HQ', 'BORDER1', '→', 'Border Node'], ['項目', '意味', 'ラボの値'], [
    ['Local Autonomous Number', 'ボーダーの BGP の AS 番号', '65001'],
    ['Default to all Virtual Networks', '外部ボーダーとして既定ルートの出口になる', 'オン(ラボの動き)'],
    ['Transit', 'IP-based(BGP で外へ)/ SD-Access Transit(拠点間)', 'IP-based、相手の AS 65000'],
    ['External Interface', 'フュージョンにつながるポート(トランク)', 'Gi1/0/2'],
    ['Virtual Network', 'ハンドオフする VN を選ぶ', 'CORP・GUEST'],
    ['VLAN / IP', 'VN ごとの VLAN と /30。Transit のプールから自動', 'VLAN 3001〜、BORDER_HANDOFF の /30'],
  ], { colW: [3.4, 5.2, 3.533], fs: 13, point: 'ハンドオフの番号は VN とボーダーを追加した順に決まります。資料③と同じ順(CORP → GUEST、BORDER1 → BORDER2)で作ると値が一致します' });

  S.tbl('ラボのハンドオフ(自動で割り当てられた値)', 'フュージョン側は、この表のとおりに手で設定します(資料③ Phase 9)', ['ボーダー', 'VN', 'VLAN', 'ボーダー側 IP', 'FUSION 側 IP', 'BGP'], [
    ['BORDER1', 'CORP', '3001', '10.10.250.1/30', '10.10.250.2', '65001 ↔ 65000'],
    ['BORDER1', 'GUEST', '3002', '10.10.250.5/30', '10.10.250.6(vrf GUEST)', '65001 ↔ 65000'],
    ['BORDER2', 'CORP', '3003', '10.10.250.9/30', '10.10.250.10', '65001 ↔ 65000'],
    ['BORDER2', 'GUEST', '3004', '10.10.250.13/30', '10.10.250.14(vrf GUEST)', '65001 ↔ 65000'],
  ], { colW: [1.8, 1.5, 1.2, 2.6, 3.1, 1.933], fs: 14, point: 'ラボでは CORP を FUSION のグローバルに、GUEST を FUSION の vrf GUEST に受けます(GUEST は社内へ行けない)' });

  // ---------------- 08 Host Onboarding ----------------
  d.section('08', 'Host Onboarding', '端末を収容するための認証・ゲートウェイ・ポートの設定');

  S.tbl('認証テンプレートの中身', 'ファブリックサイトで選んだテンプレートが、すべてのアクセスポートに入ります', ['項目', 'Closed Authentication の場合', '意味'], [
    ['First Authentication Order', '802.1X → MAB', 'まず 802.1X、応答がなければ MAC アドレスで認証'],
    ['802.1X to MAB fallback timeout', '21 秒(既定)', '802.1X をあきらめて MAB に移るまでの時間'],
    ['Number of hosts', 'Unlimited(multi-auth)', '1 ポートに複数の端末(電話+PC など)'],
    ['認証前の通信', 'DHCP・EAP など最小限', 'Open なら通る、Low Impact なら ACL で一部だけ'],
    ['BPDU Guard', 'オン', 'アクセスポートに スイッチがつながったら止める'],
  ], { colW: [3.6, 3.6, 4.933], fs: 13, point: '生成される設定:authentication port-control auto・mab・dot1x pae authenticator・access-session(ラボの EDGE の各ポート)' });

  S.gui('エニーキャストゲートウェイ(IP プールを VN に割り当てる)', '端末用の IP プールを VN に結び付けると、全エッジに同じゲートウェイができます', ['Fabric Sites', 'TOKYO-HQ', 'Anycast Gateways', '→', 'Add'], ['項目', '意味', 'ラボの値'], [
    ['Virtual Network', 'どの VN のゲートウェイか', 'CORP / GUEST'],
    ['IP Pool', 'Type = Generic の予約プール', 'CORP_USERS / GUEST_USERS'],
    ['VLAN Name / VLAN ID', 'ISE が返す VLAN 名と、エッジの VLAN 番号(1021〜で自動)', 'CORP_USERS = 1021、GUEST_USERS = 1022'],
    ['Traffic Type', 'Data / Voice', 'Data'],
    ['Critical Pool', 'ISE が止まったときに端末を入れるプール', '(ラボでは使わない)'],
    ['Layer 2 Flooding', 'ARP・ブロードキャストをファブリック内に流す(古い機器向け)', 'オフ'],
  ], { colW: [3.2, 5.4, 3.533], fs: 13, point: 'ラボでは Provision → Host Onboarding で「VN と IP プール」を選ぶだけの簡易版です' });

  S.tbl('ポートの割り当て(Port Assignment)', 'ポートごとに、つなぐ機器の種類や認証を個別に変えられます', ['項目', '意味', '例'], [
    ['Connected Device Type', 'User Devices and Endpoints / Access Point / Trunk / Server など', 'PC・プリンター = User Devices'],
    ['Authentication Template', 'サイトの既定と違う方式にしたいポートだけ変更', '認証できない機器は None'],
    ['Data Pool / Voice Pool', '認証なしのポートで固定にする IP プール', 'None のときに必要'],
    ['Security Group', '認証なしのポートに付ける固定の SGT', 'カメラ = Cameras など'],
  ], { colW: [3.2, 5.4, 3.533], fs: 13.5, point: 'ラボは全ポート Closed Authentication のまま。プリンターも MAB で認証し、ISE が VLAN と SGT を返します' });

  // ---------------- 09 ISE ----------------
  d.section('09', 'ISE の項目', '「誰か」を確かめ、「どの VLAN・どのグループか」を返す設定');

  S.tbl('ISE のメニューと設定する場所', 'SD-Access で触る ISE の画面です(ラボの ISE パネルも同じ名前)', ['画面', '場所', '設定すること'], [
    ['ERS Settings', 'Administration → System → Settings → API Settings', 'ERS(API)を読み書き可能にする(Catalyst Center が使う)'],
    ['pxGrid Services', 'Administration → pxGrid Services', 'Catalyst Center のクライアントを承認する'],
    ['Network Devices', 'Administration → Network Resources', 'RADIUS のクライアント(機器)。Catalyst Center が自動で登録'],
    ['Identity Groups / Users', 'Administration → Identity Management', 'ユーザーのグループと社内ユーザー(ラボ)'],
    ['Endpoints', 'Context Visibility / Identity Management', 'MAC アドレスとエンドポイントグループ(MAB)'],
    ['Authorization Profiles', 'Policy → Policy Elements → Results', '返す VLAN 名と SGT'],
    ['Policy Sets', 'Policy → Policy Sets', '認証ルール・認可ルール'],
    ['Live Logs', 'Operations → RADIUS → Live Logs', '認証の成功・失敗とその理由'],
  ], { colW: [2.8, 4.4, 4.933], fs: 12.5 });

  S.tbl('ID グループ・ユーザー・エンドポイント', '認可ルールの「条件」に使うグループを先に作ります', ['種類', 'ラボの値', 'メモ'], [
    ['User Identity Groups', 'EMPLOYEES・CONTRACTORS・GUESTS', '本番では AD のグループを使うことが多い'],
    ['Users', 'emp01(EMPLOYEES)・con01(CONTRACTORS)・guest01(GUESTS)', 'パスワードはラボ用の架空の値'],
    ['Endpoint Identity Groups', 'PRINTERS', 'MAB の端末をまとめる'],
    ['Endpoints', '52:54:00:DD:DD:15 → PRINTERS', 'PRN1 の MAC アドレス'],
  ], { colW: [3.0, 5.4, 3.733], fs: 13.5, point: '本番では社員を Active Directory、プリンターをプロファイリング(機器の種類の自動判定)で分類するのが一般的です' });

  S.tbl('Authorization Profiles(認可プロファイル)', '認証に成功した端末に「何を返すか」を決めます', ['プロファイル', 'VLAN(名前)', 'Security Group', '対象'], [
    ['EMPLOYEE', 'CORP_USERS', 'Employees(4)', '社員'],
    ['CONTRACTOR', 'CORP_USERS', 'Contractors(5)', '委託先'],
    ['GUEST', 'GUEST_USERS', 'Guests(6)', 'ゲスト'],
    ['PRINTER', 'CORP_USERS', 'Printers(20)', 'プリンター(MAB)'],
  ], { colW: [2.6, 2.8, 2.8, 3.933], fs: 14.5, point: 'VLAN は「番号」ではなく「名前」で返すのが SD-Access の流儀。どのエッジでも同じ名前のプールに入ります' });

  S.tbl('Policy Sets(認証ルールと認可ルール)', '上から順に評価され、最初に当たったルールが使われます', ['ルール', '条件(Condition)', '結果(Profile)'], [
    ['認証(Authentication)', 'Wired_802.1X → 内部ユーザー / Wired_MAB → 内部エンドポイント', '(既定のルールを使う)'],
    ['Employees', 'IdentityGroup = EMPLOYEES', 'EMPLOYEE'],
    ['Contractors', 'IdentityGroup = CONTRACTORS', 'CONTRACTOR'],
    ['Guests', 'IdentityGroup = GUESTS', 'GUEST'],
    ['Printers', 'EndPoint IdentityGroup = PRINTERS(MAB)', 'PRINTER'],
    ['Default', 'どれにも当たらない', 'DenyAccess'],
  ], { colW: [3.0, 5.6, 3.533], fs: 13.5, point: 'ルールの順番が大切。広い条件のルールを上に置くと、下のルールに届きません' });

  S.tbl('TrustSec(Work Centers)', 'Catalyst Center で作ったグループとマトリクスは、ISE ではここに見えます', ['画面', '中身', 'メモ'], [
    ['Security Groups', 'SGT の一覧(番号と名前)', 'Catalyst Center と同期。ISE で直接変えない'],
    ['Security Group ACLs', 'コントラクト(Permit IP・Deny IP など)', '同上'],
    ['Egress Policy Matrix', '送信元 × 宛先のマトリクス', 'スイッチはここからポリシーをダウンロード'],
    ['Network Devices の TrustSec', '機器ごとの TrustSec の認証情報', 'Catalyst Center が自動で設定'],
  ], { colW: [3.2, 4.4, 4.533], fs: 13.5, point: 'SD-Access では「グループとマトリクスは Catalyst Center で作る」が基本。ISE 側で編集すると食い違いの原因になります' });

  // ---------------- 10 生成される設定 ----------------
  d.section('10', '生成される設定', 'Catalyst Center が機器に入れた設定を読めるようになろう');

  S.cli('エッジ:VRF と エニーキャスト GW', 'Host Onboarding で作られる VN と SVI です(EDGE1 の設定から抜粋)',
    'vrf definition CORP\n rd 1:4099\n address-family ipv4\n!\ninterface Vlan1021\n description Configured from Catalyst Center\n mac-address 0000.0c9f.f45c\n vrf forwarding CORP\n ip address 10.20.10.1 255.255.255.0\n ip helper-address 10.10.100.1\n no ip redirects\n ip route-cache same-interface\n no lisp mobility liveness test\n lisp mobility CORP_USERS-IPV4',
    [
      { head: 'mac-address', text: '全エッジで同じ MAC(エニーキャスト GW)' },
      { head: 'ip address', text: 'プールの Gateway(全エッジで同じ IP)' },
      { head: 'ip helper-address', text: 'プールの DHCP Server' },
      { head: 'lisp mobility', text: 'このサブネットの端末を見つけたら CP に登録' },
    ], { label: 'EDGE1  show running-config(抜粋)' });

  S.cli('エッジ:LISP の設定', '端末の登録先(map-server)と、VN ごとの instance-id です',
    'router lisp\n locator-set rloc_xxxx\n  IPv4-interface Loopback0 priority 10 weight 10\n service ipv4\n  encapsulation vxlan\n  itr map-resolver 10.10.255.1\n  itr map-resolver 10.10.255.2\n  etr map-server 10.10.255.1 key 7 ****\n  etr map-server 10.10.255.2 key 7 ****\n  sgt\n  use-petr 10.10.255.1\n  use-petr 10.10.255.2\n instance-id 4099\n  dynamic-eid CORP_USERS-IPV4\n   database-mapping 10.20.10.0/24 locator-set rloc_xxxx\n  service ipv4\n   eid-table vrf CORP\n   map-cache 0.0.0.0/0 map-request\n instance-id 8188\n  service ethernet\n   eid-table vlan 1021',
    [
      { head: 'locator-set', text: 'RLOC = Loopback0' },
      { head: 'map-resolver / map-server', text: '問い合わせ先と登録先(= CP の BORDER1・2)' },
      { head: 'use-petr', text: '知らない宛先はボーダー(Proxy ETR)へ' },
      { head: 'instance-id 4099', text: 'L3(VN CORP)。8188 は L2(VLAN 1021)' },
      { head: 'sgt', text: 'VXLAN に SGT を載せる' },
    ], { label: 'EDGE1  show running-config | section router lisp(抜粋)', cfs: 10.5 });

  S.cli('エッジ:認証と TrustSec', 'ISE への問い合わせと、SGACL の適用を有効にする設定です',
    'aaa group server radius dnac-client-radius-group\n server name dnac-radius_10.10.100.20\n ip radius source-interface Loopback0\naaa authentication dot1x default group dnac-client-radius-group\naaa authorization network default group dnac-client-radius-group\ndot1x system-auth-control\n!\ncts role-based enforcement\ncts role-based enforcement vlan-list 1021-1022\n!\ninterface GigabitEthernet1/0/1\n switchport mode access\n spanning-tree portfast\n authentication host-mode multi-auth\n authentication port-control auto\n authentication periodic\n mab\n dot1x pae authenticator\n!\nradius server dnac-radius_10.10.100.20\n address ipv4 10.10.100.20 auth-port 1812 acct-port 1813\n key ****',
    [
      { head: 'dnac-…', text: '名前に旧名(DNA Center)が残っている' },
      { head: 'cts role-based enforcement', text: 'SGACL を適用する' },
      { head: 'port-control auto', text: '認証に成功するまで通さない(Closed)' },
      { head: 'mab', text: '802.1X に応答しない端末は MAC で認証' },
    ], { label: 'EDGE1  show running-config(抜粋)', cfs: 10.5 });

  S.cli('ボーダー:コントロールプレーンと BGP ハンドオフ', 'BORDER1 には、LISP の Map Server と、VN ごとの BGP が作られます',
    'router lisp\n service ipv4\n  proxy-etr\n  proxy-itr 10.10.255.1\n  map-server\n  map-resolver\n site site_uci\n  eid-record instance-id 4099 10.20.10.0/24 accept-more-specifics\n  eid-record instance-id 4100 10.20.20.0/24 accept-more-specifics\n!\ninterface Vlan3001\n vrf forwarding CORP\n ip address 10.10.250.1 255.255.255.252\n!\nrouter bgp 65001\n address-family ipv4 vrf CORP\n  aggregate-address 10.20.10.0 255.255.255.0 summary-only\n  redistribute lisp metric 10\n  neighbor 10.10.250.2 remote-as 65000\n  neighbor 10.10.250.2 activate',
    [
      { head: 'map-server / resolver', text: 'コントロールプレーンの役割' },
      { head: 'site / eid-record', text: '登録を受け付ける範囲(プールごと)' },
      { head: 'proxy-etr', text: 'ファブリックの外への出口' },
      { head: 'Vlan3001', text: 'CORP のハンドオフ(/30)' },
      { head: 'redistribute lisp', text: '端末のサブネットを BGP でフュージョンへ(集約して広告)' },
    ], { label: 'BORDER1  show running-config(抜粋)', cfs: 10.5 });

  // ---------------- 11 確認コマンドと運用 ----------------
  d.section('11', '確認コマンドと運用', 'うまく動かないときは「下から順に」確認します');

  S.tbl('確認の順番と主なコマンド', 'アンダーレイ → コントロールプレーン → 認証 → ポリシー → 外部 の順に確認します', ['確認すること', 'コマンド', 'どこで', '正常な状態'], [
    ['① アンダーレイ', 'show isis neighbors / show ip route isis', 'エッジ・ボーダー', '隣接が UP、相手の Loopback0 が見える'],
    ['② CP との接続', 'show lisp session', 'エッジ', 'CP 2 台とも Up'],
    ['③ 端末の登録', 'show lisp instance-id 4099 ipv4 server', 'CP(ボーダー)', '端末の /32 が yes で登録'],
    ['④ 宛先の解決', 'show lisp instance-id 4099 ipv4 map-cache', 'エッジ', '相手の /32 と RLOC'],
    ['⑤ 認証', 'show access-session (interface … details)', 'エッジ', 'Auth・VLAN 1021・SGT 値'],
    ['⑥ ポリシー', 'show cts role-based permissions / sgt-map all', 'エッジ', 'Deny のセルが見える'],
    ['⑦ 外部', 'show bgp vpnv4 unicast all summary / show ip route vrf CORP', 'ボーダー', 'BGP 確立、外部の経路'],
  ], { colW: [2.0, 4.6, 1.9, 3.633], fs: 12 });

  S.cli('アンダーレイとコントロールプレーンの確認', 'EDGE1 での実行例(ラボの出力)',
    'EDGE1#show isis neighbors\nSystem Id   Type Interface  IP Address      State Holdtime\nBORDER1     L2   Gi1/0/8    10.10.240.128   UP    29\nBORDER2     L2   Gi2/0/8    10.10.240.130   UP    25\n\nEDGE1#show lisp session\nSessions for VRF default, total: 2, established: 2\nPeer                 State   Up/Down    In/Out   Users\n10.10.255.1:4342     Up      00:00:00   28/25    6\n10.10.255.2:4342     Up      00:00:00   45/42    6\n\nEDGE1#show lisp instance-id 4099 ipv4 map-cache\n0.0.0.0/0, via static-send-map-request\n  Encapsulating to proxy ETR\n10.20.10.12/32, via map-reply, complete\n  Locator       State  Pri/Wgt\n  10.10.240.2   up     10/10',
    [
      { head: 'isis neighbors', text: '2 台のシードと隣接(冗長)' },
      { head: 'lisp session', text: 'CP(BORDER1・2)と Up' },
      { head: 'map-cache', text: 'CON-PC(10.20.10.12)は EDGE2 にいる' },
      { head: '0.0.0.0/0', text: '知らない宛先はボーダー(PETR)へ' },
    ], { label: 'EDGE1', cfs: 10.5 });

  S.cli('認証とポリシーの確認', 'EDGE1 での実行例(ラボの出力)',
    'EDGE1#show access-session\nInterface  MAC Address     Method  Domain  Status\nGi1/0/1    5254.00c8.ee1f  dot1x   DATA    Auth\nGi1/0/2    5254.009b.bc43  dot1x   DATA    Auth\nGi1/0/3    5254.00dd.dd15  mab     DATA    Auth\n\nEDGE1#show access-session interface Gi1/0/1 details\n   IPv4 Address:  10.20.10.11\n      User-Name:  emp01\n         Status:  Authorized\nServer Policies:\n     Vlan Group:  Vlan: 1021\n      SGT Value:  4\n\nEDGE1#show cts role-based permissions\nIPv4 Role-based permissions default:\n        Permit IP-00\nfrom group 5:Contractors to group 4:Employees:\n        Deny IP-00\nfrom group 5:Contractors to group 20:Printers:\n        Deny IP-00',
    [
      { head: 'Method', text: 'PC は dot1x、プリンターは mab' },
      { head: 'Server Policies', text: 'ISE が返した VLAN(1021)と SGT(4 = Employees)' },
      { head: 'permissions', text: 'マトリクスの Deny がダウンロードされている' },
    ], { label: 'EDGE1', cfs: 10.5 });

  S.cards('Assurance と運用の道具', '作った後の確認と日々の運用に使う機能', [
    { icon: 'FaHeartbeat', head: 'Health / Issues', body: '機器・端末の健康スコアと、自動で見つけた問題・推奨アクション' },
    { icon: 'FaUserCircle', head: 'Client 360', body: '端末ごとの接続・認証・DHCP の履歴(いつ・どこで失敗したか)' },
    { icon: 'FaRoute', head: 'Path Trace', body: '2 つの端末の間の経路を、アンダーレイ・オーバーレイで表示' },
    { icon: 'FaTerminal', head: 'Command Runner', body: '複数の機器に show コマンドを一斉に実行' },
    { icon: 'FaClipboardList', head: 'Compliance', body: 'Catalyst Center の意図と機器の設定のずれを検出' },
    { icon: 'FaSave', head: 'SWIM / Backup', body: 'OS イメージの一括更新と、Catalyst Center のバックアップ' },
  ], { cols: 3, bs: 12.5 });

  S.tbl('よくあるトラブルと見るところ', '症状から、どの層の問題かを当たりを付けます', ['症状', 'よくある原因', '確認'], [
    ['ISE 連携が ACTIVE にならない', 'ERS が無効・pxGrid 未承認・資格情報の誤り', 'ISE の ERS / pxGrid の画面'],
    ['Discovery で Managed にならない', 'CLI / SNMP の認証情報の不一致、Loopback0 に届かない', 'シードの CLI と Design の値を比べる'],
    ['LAN Automation で機器が出てこない', '新しいスイッチに設定が残っている、ポートの選び間違い', 'シードの CDP・ポート'],
    ['端末が認証されない', 'ISE のルール順・グループ違い・Closed で DHCP が来ない', 'ISE Live Logs・show access-session'],
    ['同じ VN なのに通信できない', 'マトリクスの Deny(戻りの通信も)', 'show cts role-based permissions'],
    ['共有サービス(DHCP・DNS)に届かない', 'フュージョンの BGP・VLAN・VRF の不足', 'ボーダーの BGP と show ip route vrf'],
  ], { colW: [3.4, 4.8, 3.933], fs: 12.5 });

  // ---------------- 12 用語集・まとめ ----------------
  d.section('12', '用語集・まとめ', '画面とコマンドで見る項目の振り返り');

  S.tbl('用語集(画面の項目)', '', ['用語', '意味'], [
    ['Network Hierarchy', 'サイトの階層(Global / Area / Building / Floor)'],
    ['Network Settings', 'サイトの共通設定(AAA・DHCP・DNS・NTP・認証情報・IP プール)'],
    ['Reserve IP Pool', 'グローバルプールからサイト用に切り出したプール(Type:LAN・Transit・Generic など)'],
    ['Seed(シード)', 'LAN Automation の起点。手で設定し、Discovery で登録する'],
    ['Authentication Template', 'アクセスポートの認証方式(Closed / Open / Low Impact / None)'],
    ['Anycast Gateway', 'IP プールを VN に割り当てて、全エッジに作るゲートウェイ'],
    ['Layer 3 Handoff', 'ボーダーから外部へ VN ごとに VLAN・/30・BGP でつなぐ設定'],
    ['Authorization Profile', 'ISE が返す結果(VLAN 名・SGT)'],
    ['Policy Set', 'ISE の認証ルール・認可ルールのまとまり'],
  ], { colW: [3.2, 8.933], fs: 12.5 });

  S.tbl('用語集(設定・コマンド)', '', ['用語', '意味'], [
    ['instance-id', 'LISP の VN の番号。L3 は 4099〜(VN)、L2 は 8188〜(VLAN)'],
    ['map-server / map-resolver', 'CP の役割。端末の登録を受け、問い合わせに答える'],
    ['map-cache', 'エッジが覚えている「宛先 → RLOC」の対応'],
    ['proxy-etr(PETR)', 'ボーダーの役割。ファブリックの外への出口'],
    ['dynamic-eid / lisp mobility', '端末を見つけたら CP に登録するしくみ'],
    ['access-session', '端末の認証の状態(Method・VLAN・SGT)'],
    ['cts role-based enforcement', 'SGACL を適用する設定'],
    ['SGACL / permissions', 'グループ同士の許可・拒否(マトリクス)'],
    ['domain-password', 'IS-IS の認証パスワード(LAN Automation で指定)'],
  ], { colW: [3.4, 8.733], fs: 12.5 });

  S.cards('まとめ', 'この資料で押さえたこと', [
    { num: 1, head: '画面の順番', body: 'System(ISE)→ Design → Discovery → LAN Automation → Policy → Fabric' },
    { num: 2, head: 'Design', body: 'サイト階層に、共通設定・認証情報・IP プール(LAN・Transit・Generic)' },
    { num: 3, head: 'LAN Automation', body: 'シードから PnP。Loopback0・/31・IS-IS を自動で' },
    { num: 4, head: 'Policy', body: 'VN と SGT、コントラクトとマトリクス。Deploy で ISE へ' },
    { num: 5, head: 'Fabric', body: 'CP・ボーダー(L3 ハンドオフ)・エッジ、エニーキャスト GW と認証テンプレート' },
    { num: 6, head: '確認', body: 'アンダーレイ → LISP → 認証 → SGACL → BGP の順に show コマンドで' },
  ], { cols: 3, bs: 13 });

  d.end('おつかれさまでした', [
    '次は 資料③ 設定・構築の流れ',
    '構築手順書と統合サンドボックスの「SD-Access」タブで、Phase 1〜9 を一から',
    '画面の項目で迷ったら、この資料に戻って確認しましょう',
  ]);
};
