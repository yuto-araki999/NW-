// Deck 2 part A: 導入・画面構成・System(ISE 連携)・Design・Discovery/Provision・LAN Automation
const { MX, CW, TOP } = require('./lib');
module.exports = function (d, S) {
  const C = d.C;
  let s;
  d.title({
    kicker: 'Cisco SD-Access 学習シリーズ 2 / 3',
    title: 'Cisco SD-Access\n入門 ②',
    subtitle: 'SD-Accessの各機能・各項目',
    meta: '対象バージョン:Catalyst Center 2.3.7 / ISE 3.3 / Catalyst 9000(IOS XE)\n前提:資料①(SD-Accessとは・構成要素・基本概念)',
    notes: '資料①で全体像をつかんだ方向けに、Catalyst Center と ISE の画面に出てくる項目と、生成される設定・確認コマンドを1つずつ解説します。',
  });

  S.intro('設定画面の項目の「意味」と「決め方」、生成される設定の読み方が分かるようになります', [
    'Catalyst Center のメニューと、作業の順番が分かる',
    'Design・Policy・Provision(Fabric)の各項目の意味と決め方が分かる',
    'ISE の認証・認可・TrustSec の項目が分かる',
    '生成された設定と show コマンドの見方が分かる',
  ], 1, '各章の最初に「どこで設定するか(GUI のメニュー)」を示しています。メニュー名は 2.3.7 のものです。ラボの画面は本物を簡略化しているので、項目が少ない場合があります。');

  d.agenda('目次', 'この資料は 12 の章で構成されています', [
    { no: '01', title: 'Catalyst Center の画面', desc: 'メニュー構成・作業の順番・タスク' },
    { no: '02', title: 'System と ISE 連携', desc: 'ISE の登録・pxGrid・ERS' },
    { no: '03', title: 'Design', desc: 'サイト・共通設定・認証情報・IP プール' },
    { no: '04', title: 'Discovery と Provision', desc: '機器の登録・Inventory・サイト' },
    { no: '05', title: 'LAN Automation', desc: 'シード・項目・生成される設定' },
    { no: '06', title: 'Policy', desc: 'VN・グループ・マトリクス' },
    { no: '07', title: 'Fabric Sites', desc: '役割・ボーダーのハンドオフ' },
    { no: '08', title: 'Host Onboarding', desc: '認証テンプレート・Anycast GW' },
    { no: '09', title: 'ISE の項目', desc: '認可プロファイル・ポリシーセット' },
    { no: '10', title: '生成される設定', desc: 'エッジ・ボーダーの設定の読み方' },
    { no: '11', title: '確認コマンドと運用', desc: 'show コマンド・Assurance・切り分け' },
    { no: '12', title: '用語集・まとめ', desc: '項目の振り返り' },
  ]);

  // ---------------- 01 画面 ----------------
  d.section('01', 'Catalyst Center の画面', '左上のメニュー(☰)から、目的ごとの画面に移動します');

  S.tbl('メニューの構成', '左上のメニュー(☰)に、仕事の種類ごとの画面が並んでいます', ['メニュー', '主な画面', '何をするか'], [
    ['Design', 'Network Hierarchy・Network Settings・Image Repository・Network Profiles', 'サイトの階層、共通設定(AAA・DHCP・DNS)、認証情報、IP プール'],
    ['Policy', 'Group-Based Access Control・Virtual Network', 'VN、スケーラブルグループ、コントラクト、マトリクス'],
    ['Provision', 'Inventory・Plug and Play・LAN Automation・Fabric Sites', '機器の登録とサイトへの割り当て、アンダーレイ、ファブリック'],
    ['Assurance', 'Health・Issues & Events・Dashboards', '機器・端末の健康状態、問題の検出'],
    ['Tools', 'Discovery・Topology・Command Runner・Template Hub', '機器の検出、構成図、コマンドの一斉実行、テンプレート'],
    ['System', 'Settings・Users & Roles・Software Management', 'ISE 連携・証明書・バックアップ・ユーザー・アップデート'],
    ['Activities', 'Tasks・Audit Logs', '実行中・完了した作業と、誰が何をしたかの記録'],
  ], { colW: [1.9, 5.4, 4.833], fs: 12.5, point: 'ラボの Catalyst Center は Design・Policy・Provision・Assurance・System の 5 つに絞った簡易版です' });

  S.steps('作業の順番', 'SD-Access の構築は、おおよそメニューの左から右への順番で進めます', [
    { head: 'System', body: 'ISE を登録して連携を ACTIVE にする(グループベースのポリシーの前提)' },
    { head: 'Design', body: 'サイト階層・共通設定(AAA・DHCP・DNS)・認証情報・IP プール' },
    { head: 'Discovery → Provision', body: 'シード(ボーダー)を登録してサイトに割り当てる' },
    { head: 'LAN Automation', body: 'エッジを PnP で参加させ、アンダーレイ(IS-IS)を自動で作る' },
    { head: 'Policy', body: 'VN・スケーラブルグループ・マトリクスを作って Deploy' },
    { head: 'Fabric → Host Onboarding', body: '役割とハンドオフ、エニーキャスト GW、ISE の認可ルール' },
  ], { headW: 3.3, bs: 13, point: '資料③と構築手順書は、この順番(Phase 1〜9)で進みます' });

  S.cards('タスクと監査ログ', 'Catalyst Center の作業は「タスク」として裏で実行されます。結果は必ず確認しましょう', [
    { icon: 'FaClock', head: 'Tasks', body: ['Provision・Deploy などの実行状況', 'Success / Failed と失敗の理由', '時間のかかる作業はここで待つ'] },
    { icon: 'FaHistory', head: 'Audit Logs', body: ['いつ・誰が・何をしたか', '機器に送った設定の記録', 'ラボでは System → Audit Logs'] },
    { icon: 'FaExclamationTriangle', head: '失敗したら', body: ['エラーの文面を読む(認証情報・到達性が多い)', '原因を直してから「Retry」や再 Provision'] },
  ], { cols: 3, layout: 'stack' });

  // ---------------- 02 System / ISE ----------------
  d.section('02', 'System と ISE 連携', 'グループベースのポリシーを使うには、最初に ISE とつなぎます');

  S.gui('Authentication and Policy Servers', 'Catalyst Center に ISE を登録する画面です', ['System', 'Settings', 'External Services', 'Authentication and Policy Servers', '→', 'Add'], ['項目', '意味', 'ラボの値'], [
    ['Server IP Address', 'ISE(PAN)の IP アドレス', '10.10.100.20'],
    ['Shared Secret', '機器と ISE の RADIUS の共有鍵。機器に自動で設定される', 'Lab#Radius26(ラボ用の架空の値)'],
    ['Cisco ISE server', 'ISE として登録する(pxGrid・ERS で連携する)', 'オン'],
    ['Username / Password', 'ISE の管理者アカウント(ERS で使う)', 'admin / Lab#Admin2026(ラボ用)'],
    ['FQDN', 'ISE のホスト名(証明書と一致させる)', '(ラボの画面にはない)'],
    ['Subscriber Name', 'pxGrid のクライアント名(ISE 側で承認する名前)', '(ラボの画面にはない)'],
    ['Protocol / Port', 'RADIUS(認証 1812・アカウンティング 1813)', '既定のまま'],
  ], { colW: [2.6, 6.0, 3.533], point: '状態が INPROGRESS → ACTIVE になれば完了。FAILED のときは IP・資格情報・証明書・pxGrid の承認を確認' });

  S.flow('ISE との連携の仕組み', '登録すると、Catalyst Center と ISE の間に 3 つのつながりができます', [
    { head: 'ERS(REST API)', body: ['Catalyst Center → ISE', 'ネットワーク機器・グループ・', 'ポリシーを書き込む'] },
    { head: 'pxGrid', body: ['ISE ⇄ Catalyst Center', 'グループや端末の情報を', 'お互いに通知'] },
    { head: '証明書の信頼', body: ['お互いの証明書を', '信頼して暗号化通信'] },
    { head: 'RADIUS', body: ['機器 → ISE', '端末の認証・認可', '(Shared Secret)'] },
  ], { below: ['ISE 側は「ERS を読み書き可能に有効化」と「pxGrid で Catalyst Center のクライアントを承認」が必要(資料③ Phase 2〜3)', 'グループ(SGT)とマトリクスは Catalyst Center で作り、ISE に書き込まれる → 機器は ISE からダウンロード'] });

  S.tbl('ISE のペルソナ(役割)', 'ISE は役割ごとにノードを分けられます(ラボは 1 台ですべて兼用)', ['ペルソナ', '役割', 'メモ'], [
    ['PAN(Policy Administration)', '設定の管理(ポリシー・ID・グループ)', 'Catalyst Center が登録するのはここ'],
    ['MnT(Monitoring)', 'ログ・レポート(Live Logs)', '認証の結果を確認する'],
    ['PSN(Policy Service)', '実際に RADIUS の認証を処理する', '機器はここに問い合わせる。規模に応じて複数台'],
    ['pxGrid', '他のシステムとの情報共有', 'Catalyst Center・FW などと連携'],
  ], { colW: [3.2, 4.8, 4.133], fs: 13.5, point: 'ノードの数は規模で決めます。小規模なら 1〜2 台にすべての役割をまとめる構成もよく使われます' });

  // ---------------- 03 Design ----------------
  d.section('03', 'Design', 'サイトを作り、サイトごとの共通設定と IP アドレスを決めます');

  S.gui('Network Hierarchy(サイト階層)', '設定はサイトの階層ごとに持ち、下の階層は上の設定を引き継ぎます', ['Design', 'Network Hierarchy', '→', 'Add Site'], ['階層', '意味', 'ラボの値'], [
    ['Global', '一番上(固定)。全体の共通設定を置く', 'Global'],
    ['Area', '地域・国・県など。入れ子にできる', 'JAPAN'],
    ['Building', '建物。住所(緯度・経度)を持つ。機器を割り当てる単位', 'TOKYO-HQ'],
    ['Floor', 'フロア。無線のヒートマップや AP の配置に使う', '(ラボでは使わない)'],
  ], { colW: [2.2, 6.6, 3.333], fs: 13.5, point: 'ファブリックサイトは「建物(または Area)」単位で作るのが基本。階層は運用の単位で決めます' });

  S.gui('Network Settings', 'サイトに属する機器へ Provision 時に配られる共通設定です', ['Design', 'Network Settings', '→', 'Network'], ['項目', '意味', 'ラボの値'], [
    ['AAA Server(Network)', '機器へのログイン(管理者)の認証先', '(ラボでは機器のローカルユーザー)'],
    ['AAA Server(Client/Endpoint)', '端末の 802.1X / MAB の認証先 = ISE', 'ISE 10.10.100.20'],
    ['DHCP Server', 'エニーキャスト GW が DHCP をリレーする先', '10.10.100.1(FUSION)'],
    ['DNS Server / Domain', '名前解決とドメイン名', '10.10.100.30 / lab.local'],
    ['NTP Server・Time Zone', '時刻(ログ・証明書に重要)', '(ラボでは省略)'],
    ['Banner / Telemetry', 'ログイン時の表示、Syslog・SNMP トラップ・NetFlow の送り先', '(ラボでは省略)'],
  ], { colW: [3.2, 5.6, 3.333], fs: 13, point: '下の階層で値を変えると「上書き(オーバーライド)」になります。どこで決めた値か意識しましょう' });

  S.gui('Device Credentials(機器の認証情報)', 'Catalyst Center が機器にログイン・監視するためのアカウントです', ['Design', 'Network Settings', '→', 'Device Credentials'], ['種類', '使い道', 'ラボの値'], [
    ['CLI', 'SSH でログインして設定を入れる(ユーザー名・パスワード・enable)', 'admin / Lab#Admin2026'],
    ['SNMPv3', '機器の情報の収集(インベントリ・監視)。auth と priv の 2 つのパスワード', 'dnac / Lab#Snmp2026 / Lab#Priv2026'],
    ['SNMPv2c', '古い方式(コミュニティ文字列)。v3 を推奨', '使わない'],
    ['NETCONF', 'モデルベースの設定(ポート 830)。無線や一部の機能で使う', '(ラボでは省略)'],
    ['HTTP(S)', '一部の機器の API・Web 管理', '使わない'],
  ], { colW: [2.0, 6.4, 3.733], fs: 13, point: 'Discovery・LAN Automation で同じ認証情報を使います。シードの CLI に設定した値と一致させること(パスワードは例。本番の値を資料に書かない)' });

  S.tbl('IP Address Pools:グローバルプールと予約', 'IP アドレスは「大きな箱(グローバル)」から「サイトごとの予約」を切り出します', ['段階', '画面', '例'], [
    ['① グローバルプール', 'Design → Network Settings → IP Address Pools(Global)', '10.10.0.0/16、10.20.0.0/16 など大きな範囲'],
    ['② 予約(Reserve)', 'サイトを選んで Reserve IP Pool', 'TOKYO-HQ に 10.20.10.0/24 を CORP_USERS として予約'],
    ['③ 使う', 'LAN Automation・ボーダー・Host Onboarding で選ぶ', 'CORP_USERS を CORP の Anycast GW に'],
  ], { colW: [2.4, 5.0, 4.733], fs: 13.5, point: 'ラボの IP Address Pools 画面は簡略化していて、サイトへの予約だけを作ります' });

  S.tbl('IP プールの種類(Type)', '予約するときに「何に使うプールか」を選びます', ['Type', '用途', 'ラボのプール'], [
    ['LAN', 'LAN Automation 用(Loopback0・/31 のリンク・一時 DHCP)。/25 以上の大きさが必要', 'LAN_POOL 10.10.240.0/24'],
    ['Transit', 'ボーダーのハンドオフ(VN ごとの /30)', 'BORDER_HANDOFF 10.10.250.0/24'],
    ['Generic', '端末用(エニーキャスト GW になる)。ゲートウェイ・DHCP・DNS を指定', 'CORP_USERS 10.20.10.0/24・GUEST_USERS 10.20.20.0/24'],
    ['Management', '機器の管理用のアドレス', '—'],
    ['Service', 'サービス用(無線の AP など、用途による)', '—'],
  ], { colW: [1.8, 6.4, 3.933], fs: 13, point: '端末用プールの「Gateway」がエニーキャスト GW の IP に、「DHCP Server」が ip helper-address になります' });

  S.tbl('ラボの IP アドレス計画', 'まず「何にどの範囲を使うか」を決めてから画面に入れていきます', ['名前', '範囲', 'Type', 'Gateway / DHCP / DNS', '使う場所'], [
    ['LAN_POOL', '10.10.240.0/24', 'LAN', '—', 'LAN Automation(エッジの Lo0 と /31)'],
    ['BORDER_HANDOFF', '10.10.250.0/24', 'Transit', '—', 'ボーダー ↔ FUSION の /30'],
    ['CORP_USERS', '10.20.10.0/24', 'Generic', '10.20.10.1 / 10.10.100.1 / 10.10.100.30', 'VN CORP(社員・委託先・プリンター)'],
    ['GUEST_USERS', '10.20.20.0/24', 'Generic', '10.20.20.1 / 10.10.99.1 / 10.10.100.30', 'VN GUEST(ゲスト)'],
    ['(手動)シード', '10.10.255.0/24', '—', '—', 'BORDER の Loopback0(Phase 1 で CLI)'],
  ], { colW: [2.1, 2.0, 1.3, 3.5, 3.233], fs: 12.5, point: 'GUEST_USERS の DHCP は FUSION の vrf GUEST の Loopback1(10.10.99.1)。VN ごとに DHCP への経路が必要です' });

  // ---------------- 04 Discovery / Provision ----------------
  d.section('04', 'Discovery と Provision', '機器を Catalyst Center の管理下に入れ、サイトに割り当てます');

  S.gui('Discovery の項目', 'IP アドレスの範囲や CDP で機器を探し、インベントリに登録します', ['Tools', 'Discovery', '→', 'Add Discovery'], ['項目', '意味', 'ラボの値'], [
    ['Discovery Type', 'IP Address/Range・CDP・LLDP', 'IP Address/Range'],
    ['IP Address Range', '探す範囲(シードの Loopback0)', '10.10.255.1 – 10.10.255.2'],
    ['Credentials', 'CLI と SNMP(Design で作ったものを選ぶ)', 'admin・SNMPv3 dnac'],
    ['Preferred Management IP', '管理に使う IP(Use Loopback を推奨)', 'Loopback0'],
    ['Protocol Order', 'SSH / Telnet の順番', 'SSH'],
  ], { colW: [3.0, 5.6, 3.533], fs: 13.5, point: 'ラボでは Provision → Inventory の画面から Discovery を実行します' });

  S.tbl('Inventory の見方', '登録された機器の状態を一覧で確認します', ['列', '意味', '正常な状態'], [
    ['Reachability', 'Catalyst Center から届くか(ping・SNMP・SSH)', 'Reachable'],
    ['Manageability', '情報の収集と設定ができるか', 'Managed(エラーなら認証情報を確認)'],
    ['Site', '割り当てたサイト', 'Global/JAPAN/TOKYO-HQ'],
    ['Provisioning Status', 'サイトの共通設定を入れたか', 'Success'],
    ['Device Role', 'ACCESS・DISTRIBUTION・CORE・BORDER ROUTER(構成図の配置用)', 'ボーダーは CORE、エッジは ACCESS'],
  ], { colW: [2.8, 5.8, 3.533], fs: 13.5 });

  S.flow('Provision(サイトへの割り当てと展開)', 'Managed になった機器をサイトに割り当て、共通設定を入れます', [
    { head: 'Assign to Site', body: ['機器をサイトに', '割り当てる'] },
    { head: 'Provision', body: ['Network Settings の値を', '機器に送る'] },
    { head: '送られる設定', body: ['AAA・RADIUS', 'DNS・NTP・SNMP', 'Telemetry'] },
    { head: '確認', body: ['Provisioning Status', '= Success'] },
  ], { point: 'ファブリックの役割を付けられるのは、Provision が終わった機器だけです' });

  // ---------------- 05 LAN Automation ----------------
  d.section('05', 'LAN Automation', 'シードから先のスイッチを、PnP で自動的にアンダーレイに参加させます');

  S.cards('シード(Seed)の条件', 'LAN Automation の起点になる機器です。シードだけは手で設定します', [
    { icon: 'FaPlug', head: '到達性', body: ['Loopback0(/32)を持つ', 'Catalyst Center から Loopback0 に届く', '(ラボは FUSION の静的ルート)'] },
    { icon: 'FaKey', head: '認証情報', body: ['CLI ユーザー・enable', 'SNMPv3', 'Design の Device Credentials と同じ値'] },
    { icon: 'FaCheckCircle', head: '登録済み', body: ['Discovery で Managed', 'サイトに Provision 済み'] },
    { icon: 'FaNetworkWired', head: '下流のポート', body: ['新しいスイッチとつながるポートは未設定のまま', '新しいスイッチは工場出荷の状態(設定なし)'] },
  ], { cols: 4, layout: 'stack', bs: 12.5, point: 'Primary と Peer の 2 台のシードを使うと、新しいスイッチは両方につながった状態で参加します(ラボは BORDER1・BORDER2)' });

  S.gui('LAN Automation の項目', '開始(Start)の前に、どこから・どのアドレスで・どんな名前で参加させるかを決めます', ['Provision', 'LAN Automation', '→', 'Start LAN Automation'], ['項目', '意味', 'ラボの値'], [
    ['Primary Site / Primary Device', 'シードのサイトと 1 台目のシード', 'TOKYO-HQ / BORDER1'],
    ['Peer Device', '2 台目のシード(任意)', 'BORDER2'],
    ['Primary / Peer Device Ports', '新しいスイッチがつながるシードのポート', 'Gi1/0/3・Gi1/0/4(両方)'],
    ['Discovered Device Site', '参加した機器を割り当てるサイト', 'TOKYO-HQ'],
    ['Main IP Pool', 'Type = LAN のプール', 'LAN_POOL'],
    ['IS-IS Domain Password', 'IS-IS の認証パスワード(全機器で共通)', 'Lab#Isis2026(ラボ用)'],
    ['Hostname Map / Prefix', 'シリアル番号 → ホスト名の対応(CSV)。なければ接頭辞+番号', 'FOC2716Y0R2,EDGE1 / FOC2716Y0S9,EDGE2'],
    ['Discovery Depth', 'シードから何段先まで探すか', '2'],
  ], { colW: [3.3, 5.2, 3.633], fs: 12, rowH: 0.42 });

  S.flow('LAN Automation の流れ', 'Start から Stop までに Catalyst Center が自動で行うこと', [
    { head: '一時設定', body: ['シードのポートに', 'PnP 用の DHCP'] },
    { head: 'PnP', body: ['新しいスイッチが', 'Catalyst Center へ'] },
    { head: '初期設定', body: ['ホスト名・ユーザー', 'SSH・SNMP・Lo0'] },
    { head: 'アンダーレイ', body: ['/31 のリンク', 'IS-IS を有効化'] },
    { head: 'Stop', body: ['一時設定を削除', 'Inventory へ'] },
  ], { below: ['新しいスイッチは DHCP でアドレスをもらい、Catalyst Center(PnP サーバー)に自分から問い合わせて設定を受け取る', 'すべての機器が Inventory に Managed で出てから Stop する。Stop の後にエッジを Provision(サイト)する'] });

  S.tbl('アドレスの割り当て(ラボの結果)', 'LAN のプールを「Loopback0」と「/31 のリンク」などに分けて自動で割り当てます', ['機器・リンク', 'シード側', 'エッジ側', 'メモ'], [
    ['EDGE1 Loopback0', '—', '10.10.240.1/32', 'RLOC になるアドレス'],
    ['EDGE2 Loopback0', '—', '10.10.240.2/32', ''],
    ['BORDER1 Gi1/0/3 ↔ EDGE1 Gi1/0/8', '10.10.240.128/31', '10.10.240.129/31', 'ルーテッドリンク(no switchport)'],
    ['BORDER2 Gi1/0/3 ↔ EDGE1 Gi2/0/8', '10.10.240.130/31', '10.10.240.131/31', 'スタックの 2 台目に分散'],
    ['BORDER1 Gi1/0/4 ↔ EDGE2 Gi1/0/8', '10.10.240.132/31', '10.10.240.133/31', ''],
    ['BORDER2 Gi1/0/4 ↔ EDGE2 Gi2/0/8', '10.10.240.134/31', '10.10.240.135/31', ''],
  ], { colW: [3.9, 2.6, 2.6, 3.033], fs: 13, point: '本物の Catalyst Center も、プールを一時 DHCP・Loopback・リンク用に分けて使います(順番はラボの簡易な決め方)' });

  S.cli('生成されるアンダーレイの設定(EDGE1)', 'LAN Automation がエッジに入れた設定です(ラボの show running-config から抜粋)',
    'interface Loopback0\n description Fabric Node Router ID\n ip address 10.10.240.1 255.255.255.255\n ip router isis\n!\ninterface GigabitEthernet1/0/8\n description Fabric Physical Link\n no switchport\n ip address 10.10.240.129 255.255.255.254\n ip router isis\n isis network point-to-point\n!\nrouter isis\n net 49.0000.0100.1024.0001.00\n is-type level-2-only\n domain-password Lab#Isis2026\n metric-style wide\n log-adjacency-changes\n nsf ietf',
    [
      { head: 'NET', text: 'Loopback0 の 10.10.240.1 を 12 桁(0100.1024.0001)にした ID' },
      { head: 'level-2-only', text: 'エリアを分けないシンプルな構成' },
      { head: 'point-to-point', text: '/31 の 1 対 1 リンク。DR 選出がなく速い' },
      { head: 'シード側', text: 'default-information originate で既定ルートをエッジへ' },
    ], { label: 'EDGE1  show running-config(抜粋)' });

  // ---------------- 06 Policy ----------------
  d.section('06', 'Policy', '「どんなネットワークに分けて」「どのグループ同士を通すか」を決めます');

  S.gui('Virtual Networks(VN)', 'ファブリックの中の論理的なネットワーク(VRF)を作ります', ['Policy', 'Virtual Network', '→', 'Create Virtual Network'], ['項目', '意味', 'ラボの値'], [
    ['Virtual Network Name', 'VN の名前 = スイッチの VRF 名(英数字)', 'CORP・GUEST'],
    ['Guest Virtual Network', 'ゲスト用の VN として扱う(ポータル認証など)', 'GUEST はゲスト用の考え方(ラボは 802.1X)'],
    ['DEFAULT_VN', '最初からある VN(グローバルではない)', '使わない'],
    ['INFRA_VN', 'アンダーレイ・AP・拡張ノード用(グローバル)', '自動'],
  ], { colW: [3.0, 5.6, 3.533], fs: 13.5, point: 'VN を作っただけでは機器に何も入りません。Fabric Sites で VN をファブリックに追加したときに VRF・LISP が作られます' });

  S.gui('Scalable Groups(スケーラブルグループ)', 'SGT の一覧です。ISE と同期しています', ['Policy', 'Group-Based Access Control', '→', 'Scalable Groups'], ['項目', '意味', 'ラボの値'], [
    ['Name', 'グループ名(英数字とアンダースコア)', 'Printers'],
    ['Tag Value', 'SGT の番号(2〜65519)。自動採番か手入力', '20'],
    ['Description', '説明', '社内のプリンター'],
    ['既定のグループ', 'Employees(4)・Contractors(5)・Guests(6)・Quarantined_Systems(255) など', 'Employees・Contractors・Guests を利用'],
  ], { colW: [2.6, 6.0, 3.533], fs: 13.5, point: 'グループの番号はスイッチの show コマンドに出てきます。番号の計画を決めておくと調査が楽になります' });

  S.tbl('Access Contracts(コントラクト)', 'マトリクスのセルに入れる「許可・拒否のルール」です', ['コントラクト', '意味', '使いどころ'], [
    ['Permit IP', 'すべて許可', '既定のポリシー(ラボ)'],
    ['Deny IP', 'すべて拒否', '委託先 → 社員など(ラボ)'],
    ['Permit_IP_Log / Deny_IP_Log', '許可・拒否してログを出す', '導入初期の確認用'],
    ['独自のコントラクト', 'プロトコル・ポートごとに Permit / Deny を並べる', '例:プリンターへは 9100/TCP と 631/TCP だけ許可'],
  ], { colW: [3.2, 4.6, 4.333], fs: 13.5, point: '細かいコントラクトは便利ですが、最初は Permit / Deny の 2 つで始めると分かりやすいです' });

  S.steps('Policy Matrix の操作', 'マトリクスで「送信元 × 宛先」のセルにコントラクトを入れ、Deploy で反映します', [
    { head: 'Default Policy', body: '空のセルに使う既定(Permit IP / Deny IP)。ラボは Permit IP' },
    { head: 'セルを選ぶ', body: '縦 = 送信元グループ、横 = 宛先グループ。Contractors × Employees など' },
    { head: 'コントラクトを入れる', body: 'Deny IP を選ぶ(Contractors → Employees、Contractors → Printers)' },
    { head: 'Deploy', body: 'ISE に書き込まれ、スイッチがダウンロードする(右上の Deploy を押すまで反映されない)' },
    { head: '確認', body: 'エッジで show cts role-based permissions' },
  ], { headW: 3.0, bs: 13, point: 'マトリクスは「一方向」です。社員 → 委託先は別のセル。戻りの通信が拒否されると、通信全体が成り立たないことに注意' });
};
