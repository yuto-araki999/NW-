// 資料② part B: AAA と ISE・ゲスト・電波・HA SSO・監視・まとめ
const { MX, CW, TOP } = require('./lib');
const Q = require('./quiz2');
const { SOURCES } = require('./wlcom');
module.exports = function (d, S) {
  const C = d.C;
  let s;

  // ---------------- 05 AAA と ISE ----------------
  d.section('05', 'AAA と ISE', '802.1X の問い合わせ先(RADIUS)と、ISE 側の設定');

  S.flow('AAA の設定の並び', 'WLC では「サーバー → グループ → メソッドリスト → WLAN」の順に指定していきます', [
    { head: 'RADIUS サーバー', body: 'radius server ISE\nIP・ポート・共有シークレット' },
    { head: 'サーバーグループ', body: 'aaa group server radius ISE-GRP\n使うサーバーを並べる(冗長化)' },
    { head: 'メソッドリスト', body: 'aaa authentication dot1x DOT1X-ISE\n「802.1X は ISE-GRP に聞く」' },
    { head: 'WLAN で指定', body: 'security dot1x authentication-list DOT1X-ISE' },
  ], { h: 2.9, bs: 13, below: [
    { head: 'aaa new-model', text: 'AAA を使う前に一度だけ入れる(入れると、ログインの方法も AAA の設定に従う)' },
    { head: 'ISE 側にも登録', text: 'ISE のネットワークデバイスに WLC の IP と同じ共有シークレットを登録する' },
  ], belowH: 1.5 });

  S.cli('AAA の CLI', 'ラボの Phase 7 で入れる設定です',
    'aaa new-model\n!\nradius server ISE\n address ipv4 10.30.100.20 auth-port 1812 acct-port 1813\n key <共有シークレット>\n!\naaa group server radius ISE-GRP\n server name ISE\n!\naaa authentication dot1x DOT1X-ISE group ISE-GRP',
    [
      { head: '1812・1813', text: 'RADIUS の認証とアカウンティングのポート' },
      { head: 'key', text: 'ISE に登録する値と同じにする(ラボ用の架空の値)' },
      { head: '本番では', text: 'ISE を 2 台にしてグループに並べる。アカウンティングのリストも作ることが多い' },
    ], { label: 'WLC1(Phase 7)', codeW: 7.9 });

  S.tbl('ISE で設定すること', 'ISE の GUI(ラボの ISE タブ)で、4 つの場所を設定します', ['順番', 'GUI の場所', '設定すること', 'ラボの値'], [
    ['1', 'Administration › Network Resources › Network Devices', 'WLC を登録する(IP と共有シークレット)', 'WLC:10.30.10.5'],
    ['2', 'Administration › Identity Management › Groups / Identities', 'ユーザーのグループとユーザー', 'SALES:sales01、DEV:dev01'],
    ['3', 'Policy › Policy Elements › Results › Authorization › Authorization Profiles', 'VLAN を返す認可プロファイル', 'WL-SALES(SALES)・WL-DEV(DEV)'],
    ['4', 'Policy › Policy Sets › Default › Authorization Policy', 'グループ → 認可プロファイルのルール', 'SALES → WL-SALES、DEV → WL-DEV'],
  ], { colW: [0.9, 4.7, 3.5, 3.033], rowH: 0.85 });

  S.cards('ISE が返す VLAN と AAA オーバーライド', '認可プロファイルの VLAN は、RADIUS の属性として WLC に返ります', [
    { icon: 'FaIdCard', head: '返る属性', body: ['Tunnel-Type = VLAN', 'Tunnel-Medium-Type = 802', 'Tunnel-Private-Group-ID = SALES(名前か番号)'] },
    { icon: 'FaExchangeAlt', head: 'WLC で上書き', body: ['ポリシープロファイルの aaa-override がオンだと、返った VLAN に入れる', 'オフだと、ポリシープロファイルの VLAN のまま'] },
    { icon: 'FaTags', head: 'VLAN の名前', body: ['名前で返すときは、WLC に同じ名前の VLAN(vlan 40 / name SALES)を作る', '名前が見つからないと既定の VLAN になる'] },
  ], { cols: 3, layout: 'stack', bs: 13, point: 'ラボでは SALES1 が 10.30.40.x、DEV1 が 10.30.50.x をもらえれば成功です' });

  S.quiz('05', 'AAA と ISE', Q['05']);

  // ---------------- 06 ゲスト(Web 認証) ----------------
  d.section('06', 'ゲスト(Web 認証)', 'つないでからブラウザーでログインさせる。ゲスト用の SSID の作り方');

  S.tbl('Web 認証の種類', 'どこにログイン画面があり、どこで確かめるかの違いです', ['種類', 'ログイン画面', 'ID を確かめる場所', '向いている場面'], [
    ['ローカル Web 認証(LWA)', 'WLC の中のページ', 'WLC(ローカルのユーザー)か RADIUS', '小さめのゲスト無線(本シリーズ)'],
    ['外部 Web 認証(EWA)', '外の Web サーバーのページ', 'WLC か RADIUS', 'デザインした画面を出したい'],
    ['セントラル Web 認証(CWA)', 'ISE のゲストポータル', 'ISE', '大きなゲスト無線・スポンサーの承認'],
  ], { colW: [3.1, 2.9, 3.3, 2.833], rowH: 0.8, point: 'パラメータマップの type で、ID とパスワード(webauth)か、同意するだけ(consent)かも選べます' });

  S.gui('パラメータマップ(global)', 'Web 認証の動きを決める設定のかたまり。global が最初からあります', ['Configuration', 'Security', 'Web Auth', 'global'], ['項目', '意味', 'ラボの値'], [
    ['Type', 'webauth(ID とパスワード)・consent(同意)・webconsent(両方)', 'webauth'],
    ['Virtual IPv4 Address', 'ログイン画面の IP。ネットワークで使っていない、ルーティングされないアドレス', '192.0.2.1'],
    ['Trustpoint', 'ログイン画面の証明書(HTTPS)', '既定'],
    ['Web Auth intercept HTTPs / HTTP', '端末の HTTP・HTTPS を横取りしてログイン画面へ飛ばすか', '既定'],
  ], { colW: [3.4, 6.2, 2.533], point: '仮想 IP は RFC 5737 の 192.0.2.1 が推奨。昔よく使った 1.1.1.1 は、今はインターネットで使われているので使いません' });

  S.cli('ゲストの CLI', 'AAA(ローカル)・パラメータマップ・ゲストのアカウント・WLAN の 4 つです',
    'aaa authentication login WEBAUTH-LOCAL local\naaa authorization network default local\nparameter-map type webauth global\n type webauth\n virtual-ip ipv4 192.0.2.1\nuser-name guest01\n password 0 <パスワード>\n type network-user description GUEST guest-user\n  lifetime year 0 month 0 day 1 hour 0\nwlan GUEST 3 LAB-GUEST\n no security wpa akm dot1x\n no security wpa wpa2\n no security wpa\n security web-auth\n security web-auth authentication-list WEBAUTH-LOCAL\n security web-auth parameter-map global\n no shutdown',
    [
      { head: 'authorization network', text: 'ローカルのユーザーを網に入れてよいかの確認。ないとログインできない' },
      { head: 'lifetime', text: 'ゲストのアカウントの有効期限(最大 1 年)' },
      { head: 'WPA を外す', text: 'オープンにしてから web-auth を付ける' },
      { head: '1 行で入れる', text: 'type network-user … は実際は 1 行(紙面の都合で折り返し)' },
    ], { label: 'WLC1(Phase 8)', codeW: 7.9, h: 4.95 });

  S.cli('ゲストを社内に入れない(コアの ACL)', 'ゲストの VLAN 30 のゲートウェイ(CORE)で、社内あての通信を止めます',
    'ip access-list extended GUEST-IN\n permit udp any any eq bootps\n deny   ip any 10.0.0.0 0.255.255.255\n permit ip any any\n!\ninterface Vlan30\n ip access-group GUEST-IN in',
    [
      { head: '1 行目', text: 'DHCP(bootps)は通す。IP をもらえないと始まらない' },
      { head: '2 行目', text: '社内(10.0.0.0/8)へは行かせない' },
      { head: '3 行目', text: 'それ以外(インターネット)は通す' },
      { head: 'DNS', text: 'ゲストの DNS は外の 198.51.100.10 にしているので、社内の DNS は要らない' },
    ], { label: 'CORE(Phase 8)', codeW: 7.0, point: 'ログインの前は WLC が止め(Webauth Pending)、ログインの後はコアの ACL が社内を守ります' });

  S.quiz('06', 'ゲスト(Web 認証)', Q['06']);

  // ---------------- 07 電波(RRM) ----------------
  d.section('07', '電波(RRM)', 'チャネルと送信電力を自動で整える設定と、AP ごとの設定');

  S.tbl('RRM の機能と設定', 'Configuration › Radio Configurations › RRM で、帯域ごとに設定します', ['機能', '何をする', '主な設定'], [
    ['DCA(Dynamic Channel Assignment)', 'チャネルを選ぶ。干渉・雑音・混みぐあいを見る', '見直しの間隔・使うチャネルの一覧・チャネル幅'],
    ['TPC(Transmit Power Control)', '送信電力を決める。となりの AP の聞こえ方を見る', '電力の最小・最大(RF プロファイル)'],
    ['CHD(Coverage Hole Detection)', '電波の弱い端末が多い AP の電力を上げる', 'しきい値(既定のままが多い)'],
    ['FRA(Flexible Radio Assignment)', '2 つ目の 5 GHz にするなど、無線の役割を変える', '対応する AP だけ'],
  ], { colW: [3.6, 4.6, 3.933], point: 'まずは既定のまま動かし、困ったところだけ RF プロファイルや AP ごとの設定で調整します' });

  S.cli('AP ごとのチャネルと電力', '手で固定すると RRM の対象外。global に戻すと RRM に任せます',
    '! 固定する(RRM の対象外になる)\nap name AP-HQ-01 dot11 5ghz channel 36\n!\n! RRM に任せる(ラボの Phase 10)\nap name AP-HQ-01 dot11 5ghz channel global\nap name AP-HQ-02 dot11 5ghz channel global\nap name AP-HQ-01 dot11 24ghz channel global\nap name AP-HQ-02 dot11 24ghz channel global\n!\nshow ap dot11 5ghz summary',
    [
      { head: 'ap name … は特権モード', text: 'configure terminal ではなく、WLC1# で打つ' },
      { head: 'ラボの初期状態', text: '本社の 2 台が 5 GHz ch36 に固定されていて、ぶつかっている' },
      { head: 'global にすると', text: 'DCA が別のチャネル(例:36 と 40)に分ける' },
      { head: '確かめる', text: 'show ap dot11 5ghz summary の Channel 欄に * が付けば RRM が決めた値' },
    ], { label: 'WLC1(Phase 10)', codeW: 7.4 });

  S.quiz('07', '電波(RRM)', Q['07']);

  // ---------------- 08 HA SSO ----------------
  d.section('08', '冗長化(HA SSO)', '2 台の WLC を 1 台のように動かす設定と、切りかえの確かめ方');

  S.tbl('HA SSO の前提と部品', '組む前にそろえておくことと、設定で決める項目です', ['項目', '内容', 'ラボの値'], [
    ['同じ機種・同じ版', '2 台は同じハードウェアと同じ IOS XE の版', '9800-40・17.12.4'],
    ['RP ポート', '2 台を直接つなぐ(同期とおたがいの見張り)', 'WLC1 RP ↔ WLC2 RP'],
    ['RMI', '各 WLC の管理 VLAN の IP。WMI と同じサブネット', '10.30.10.11(chassis 1)・10.30.10.12(chassis 2)'],
    ['chassis の番号', '2 台で違う番号にする(WLC2 を 2 番にする)', 'WLC1 = 1、WLC2 = 2'],
    ['優先度(priority)', '大きい方が Active になる(1〜2、既定は 1)', 'WLC1 = 2'],
    ['ゲートウェイの見張り', 'RMI からゲートウェイに届かなくなると、切りかえの理由になる', '10.30.10.1'],
  ], { colW: [2.8, 5.6, 3.733] });

  S.cli('HA SSO の CLI', '2 台に同じ RMI の行を入れ、番号と優先度を決めて、2 台とも再起動します',
    '! 2 台とも(configure terminal で)\nredun-management interface Vlan10 chassis 1\n  address 10.30.10.11 chassis 2 address 10.30.10.12\n!\n! WLC2(特権モード):2 番にする\nchassis 1 renumber 2\n!\n! WLC1(特権モード):Active にする\nchassis 1 priority 2\n!\n! 保存して 2 台とも再起動\nwrite memory\nreload',
    [
      { head: 'RMI の行', text: '実際は 1 行。2 台でまったく同じ内容にする' },
      { head: 'WLC1 の設定が残る', text: 'Active になる WLC1 の設定が Standby にうつる。WLC2 の設定は消える' },
      { head: 'WMI は 1 つ', text: '組になると 10.30.10.5 だけ。WLC2 の仮の 10.30.10.6 は使わなくなる' },
    ], { label: 'WLC1・WLC2(Phase 3)', codeW: 7.5 });

  S.cli('組めたかを確かめる', 'show chassis と show redundancy で、Active と Standby、STANDBY HOT を見ます',
    'WLC1#show chassis\nChassis#   Role    Mac Address     Priority Version  State  IP\n*1       Active   00a3.8ef4.7449     2      V02     Ready  169.254.10.11\n 2       Standby  00a3.8e5a.e94c     1      V02     Ready  169.254.10.12\n\nWLC1#show redundancy | include Software state\n        Current Software state = ACTIVE\n        Current Software state = STANDBY HOT',
    [
      { head: '* の付いた行', text: '今つないでいる WLC(Active)' },
      { head: 'IP 欄', text: '169.254.<RMI の 3 つ目>.<4 つ目>。RMI から自動で作られる' },
      { head: 'STANDBY HOT', text: '2 行目(相手)の状態。同期が終わった印。組んだ直後は少し時間がかかる' },
      { head: 'Standby のコンソール', text: '「Standby console disabled」と出て使えない' },
    ], { label: 'WLC1(出力は一部を省略)', codeW: 8.1 });

  S.tbl('切りかわる場面', 'show redundancy switchover history に、理由が記録されます', ['場面', '記録される理由', 'どうなる'], [
    ['手で切りかえる', 'user forced', 'redundancy force-switchover。試験やソフトの更新で使う'],
    ['Active が止まる', 'active unit removed', '電源断・再起動・故障。Standby が Active になる'],
    ['ゲートウェイに届かない', 'Active lost GW', 'Active の RMI がゲートウェイに届かず、Standby は届くとき'],
  ], { colW: [3.0, 3.2, 5.933], rowH: 0.8, point: '切りかわった後、止まった WLC が戻ると Standby として組に入ります(自動で Active に戻ることはありません)' });

  S.quiz('08', '冗長化(HA SSO)', Q['08']);

  // ---------------- 09 監視と確かめ方 ----------------
  d.section('09', '監視と確かめ方', 'show コマンドと GUI のモニターで、AP・端末・電波・HA を確かめる');

  S.tbl('よく使う show コマンド', '構築ラボで使えるものを中心に並べました', ['見たいもの', 'コマンド', '見るところ'], [
    ['AP の一覧', 'show ap summary', 'State が Registered、IP・型番・MAC'],
    ['AP のタグ', 'show ap tag summary / show ap name <AP> tag info', 'どのタグが付いているか、SSID と VLAN'],
    ['WLAN の一覧', 'show wlan summary', 'WLAN ID・SSID・Status・セキュリティ'],
    ['タグとプロファイル', 'show wireless tag policy summary / show wireless profile policy summary', '作ったタグとプロファイル'],
    ['端末の一覧', 'show wireless client summary', 'どの AP・WLAN か、State が Run か'],
    ['端末の詳しい情報', 'show wireless client mac-address <MAC> detail', 'VLAN・IP・認証の方式・ISE の結果'],
    ['電波', 'show ap dot11 5ghz summary / show ap auto-rf dot11 5ghz', 'チャネル・電力・RRM が決めたか'],
    ['AP の参加の記録', 'show wireless stats ap join summary', '参加できない AP の理由'],
    ['HA', 'show chassis / show redundancy', 'Active・Standby・STANDBY HOT'],
  ], { colW: [2.4, 5.6, 4.133], fs: 12.5 });

  S.steps('つながらないときの見方', '端末の State と、どこまで進んだかで切り分けます', [
    { head: 'SSID が出ない', body: 'AP は Registered か / タグに WLAN が入っているか / WLAN とポリシーが no shutdown か' },
    { head: 'Authenticating で止まる', body: 'PSK の間違い / ISE に WLC が登録されているか / 共有シークレット / ユーザー' },
    { head: 'IP Learn で止まる', body: 'VLAN がトランクで流れているか / DHCP のプール / 拠点ならネイティブ VLAN と Flex プロファイル' },
    { head: 'Webauth Pending のまま', body: 'ログインしたか / authorization network default local / パラメータマップの仮想 IP' },
    { head: 'Run なのに通信できない', body: 'ゲートウェイ・ACL(ゲストは社内に行けないのが正しい)・DNS' },
  ], { headW: 3.2, bs: 13 });

  S.cards('GUI で見る', 'Monitoring メニューで、同じ情報を画面で見られます', [
    { icon: 'FaWifi', head: 'Monitoring › Wireless › AP Statistics', body: 'AP の一覧・参加の状態・電波' },
    { icon: 'FaLaptop', head: 'Monitoring › Wireless › Clients', body: '端末の一覧。クリックすると詳しい情報と接続の流れ' },
    { icon: 'FaHeartbeat', head: 'Monitoring › General › System › Redundancy', body: 'HA の状態(Active・Standby)' },
  ], { cols: 3, layout: 'stack', point: 'ラボの WLC の画面にも、AP・端末・HA の状態が出ます(進み具合のチェックと一緒に確かめましょう)' });

  S.quiz('09', '監視と確かめ方', Q['09']);

  // ---------------- まとめ ----------------
  d.section_('まとめ');
  S.cards('まとめ', 'この資料で押さえたこと', [
    { num: 1, head: '初期設定', body: 'SVI に管理 IP、wireless management interface で WMI を決める' },
    { num: 2, head: 'WLAN・ポリシー・タグ', body: 'SSID とセキュリティ → VLAN とスイッチング → 組にして AP に付ける' },
    { num: 3, head: 'AAA・ISE・ゲスト', body: 'サーバー → グループ → リスト → WLAN。ISE が VLAN を返す。ゲストは LWA と ACL' },
    { num: 4, head: '電波と HA', body: 'RRM に任せる(channel global)。RMI・番号・優先度で HA SSO を組む' },
  ], { cols: 2, point: '資料③では、これらをラボと同じ順番(Phase 1〜10)で組み立てます' });

  S.sources(SOURCES.target, SOURCES.items);

  d.end('おつかれさまでした', [
    '次は資料③「設定・構築の流れ」で、WLC を一から組み立てます',
    '統合サンドボックスの「無線 LAN」タブで、同じ設定を試せます',
    'コマンドの例は別紙「無線LAN_コード別紙.md」にもまとめています',
  ]);
};
