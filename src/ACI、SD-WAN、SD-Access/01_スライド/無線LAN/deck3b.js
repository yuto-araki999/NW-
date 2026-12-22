// 資料③ part B: Phase 6〜10・トラブルシュート・まとめ
const { MX, CW, TOP } = require('./lib');
const Q = require('./quiz3');
const { SOURCES } = require('./wlcom');
module.exports = function (d, S) {
  const C = d.C;
  let s;

  // ---------------- 05 Phase 6〜7 ----------------
  d.section('05', 'Phase 6〜7 ISE と 802.1X', 'ISE にユーザーと VLAN のルールを作り、LAB-CORP を出す');

  S.tbl('Phase 6:ISE の設定(GUI)', 'ISE をクリックして GUI を開き、上から順に設定します(admin / Lab#Admin2026)', ['順番', 'GUI の場所', '入れる値'], [
    ['1', 'Administration › Network Resources › Network Devices › + Add', 'Name:WLC、IP:10.30.10.5、RADIUS の Shared Secret:Lab#Radius26'],
    ['2', 'Administration › Identity Management(User Identity Groups)', 'グループ SALES と DEV を作る'],
    ['3', 'Administration › Identity Management(Users)', 'sales01(グループ SALES)・dev01(グループ DEV)、パスワード Lab#User2026'],
    ['4', 'Policy › Policy Elements › Results › Authorization › Authorization Profiles', 'WL-SALES:VLAN SALES、WL-DEV:VLAN DEV(Access Type は ACCESS_ACCEPT)'],
    ['5', 'Policy › Policy Sets › Default › Authorization Policy', 'ルール WL-SALES(グループ SALES → WL-SALES)・WL-DEV(DEV → WL-DEV)'],
  ], { colW: [0.8, 5.0, 6.333], rowH: 0.62, fs: 12, point: 'Network Devices の IP は WMI(10.30.10.5)。HA で切りかわっても同じ IP なので、登録は 1 つでよい' });

  S.cli('Phase 7:AAA と LAB-CORP', 'RADIUS サーバー → グループ → リスト → WLAN の順に入れ、PT-HQ に CORP を足します',
    'aaa new-model\nradius server ISE\n address ipv4 10.30.100.20 auth-port 1812 acct-port 1813\n key Lab#Radius26\n exit\naaa group server radius ISE-GRP\n server name ISE\n exit\naaa authentication dot1x DOT1X-ISE group ISE-GRP\nwlan CORP 2 LAB-CORP\n security dot1x authentication-list DOT1X-ISE\n no shutdown\nwireless profile policy PP-CORP\n vlan 20\n aaa-override\n no shutdown\nwireless tag policy PT-HQ\n wlan CORP policy PP-CORP\nend',
    [
      { head: 'key', text: 'ISE の Shared Secret と同じ値(ラボ用の架空の値)' },
      { head: 'WLAN CORP', text: '既定の WPA2 + 802.1X のまま。リストだけ指定' },
      { head: 'aaa-override', text: 'これがないと、ISE の VLAN が使われず全員 VLAN 20 になる' },
    ], { label: 'WLC1(configure terminal のあと)', codeW: 7.9, h: 4.95 });

  S.cli('Phase 7 の確かめ方', 'SALES1 は sales01、DEV1 は dev01 で LAB-CORP につなぎます',
    'WLC1#show wireless client summary\nMAC Address    AP Name    Type ID   State   Protocol  Method\n8c8d.2855.27cf AP-HQ-01   WLAN 2    Run     11ax(5)   Dot1x\n8c8d.28ab.bb58 AP-HQ-01   WLAN 1    Run     11ax(5)   None\n8c8d.28dc.0b58 AP-HQ-02   WLAN 2    Run     11ax(5)   Dot1x\n\nWLC1#show wireless client mac-address 8c8d.2855.27cf detail\nClient IPv4 Address : 10.30.40.11\nClient Username : sales01\n  Server Policies:\n        VLAN       : SALES\n  Resultant Policies:\n        VLAN Name  : SALES\n        VLAN       : 40',
    [
      { head: '端末の画面', text: 'LAB-CORP → 接続… → ユーザー名とパスワード' },
      { head: '✓ の条件', text: 'SALES1 が 10.30.40.x、DEV1 が 10.30.50.x' },
      { head: 'ISE で見る', text: 'Operations › RADIUS › Live Logs に認証の結果' },
      { head: '20 番台になる', text: 'aaa-override・ISE のルール・WLC の VLAN 名を確かめる' },
    ], { label: 'WLC1(出力は一部を省略)', codeW: 7.8, h: 4.95 });

  S.quiz('05', 'Phase 6〜7 ISE と 802.1X', Q['05']);

  // ---------------- 06 Phase 8 ----------------
  d.section('06', 'Phase 8 ゲスト(Web 認証)', 'コアで社内を守り、WLC でログイン画面とゲストのアカウントを作る');

  S.cli('Phase 8:コアの ACL', 'ゲストの VLAN 30 のゲートウェイで、社内(10.0.0.0/8)へ行かせないようにします',
    'CORE(config)#ip access-list extended GUEST-IN\nCORE(config-ext-nacl)#permit udp any any eq bootps\nCORE(config-ext-nacl)#deny ip any 10.0.0.0 0.255.255.255\nCORE(config-ext-nacl)#permit ip any any\nCORE(config-ext-nacl)#exit\nCORE(config)#interface Vlan30\nCORE(config-if)#ip access-group GUEST-IN in',
    [
      { head: 'bootps', text: 'DHCP を通す(IP をもらうため)' },
      { head: '向き', text: 'in = ゲストの端末から入ってくる向き' },
      { head: '先に入れる', text: 'ゲストがつながる前に入れておく' },
    ], { label: 'CORE(Phase 8)', codeW: 7.9 });

  S.cli('Phase 8:WLC の設定(1)認証とログイン画面', 'ローカルの認証リスト・パラメータマップ・ゲストのアカウントを作ります',
    'aaa authentication login WEBAUTH-LOCAL local\naaa authorization network default local\n!\nparameter-map type webauth global\n type webauth\n virtual-ip ipv4 192.0.2.1\n exit\n!\nuser-name guest01\n description GUEST\n password 0 Lab#Guest2026\n type network-user description GUEST guest-user\n  lifetime year 0 month 0 day 1 hour 0\n exit',
    [
      { head: 'WEBAUTH-LOCAL', text: 'ゲストの ID を WLC の中(local)で確かめるリスト' },
      { head: 'authorization network', text: 'これがないとログインできない' },
      { head: 'virtual-ip', text: 'ログイン画面の IP(192.0.2.1)' },
      { head: 'type network-user …', text: '実際は 1 行(紙面の都合で折り返し)。1 日だけ使えるアカウント' },
    ], { label: 'WLC1(configure terminal のあと)', codeW: 7.6 });

  S.cli('Phase 8:WLC の設定(2)WLAN・ポリシー・タグ', 'LAB-GUEST をオープン + Web 認証にし、VLAN 30 のポリシーと組にして PT-HQ に足します',
    'wlan GUEST 3 LAB-GUEST\n no security wpa akm dot1x\n no security wpa wpa2\n no security wpa\n security web-auth\n security web-auth authentication-list WEBAUTH-LOCAL\n security web-auth parameter-map global\n no shutdown\nwireless profile policy PP-GUEST\n vlan 30\n no shutdown\nwireless tag policy PT-HQ\n wlan GUEST policy PP-GUEST\nend',
    [
      { head: 'WPA を外す', text: '3 行で WPA をすべて外してオープンにする' },
      { head: 'web-auth', text: '前のページのリストとパラメータマップを指定する' },
      { head: 'PT-HQ', text: 'これで PT-HQ は STAFF・CORP・GUEST の 3 組' },
    ], { label: 'WLC1(configure terminal のあと)', codeW: 7.6 });

  S.flow('Phase 8 の確かめ方', 'GUEST1 で LAB-GUEST につなぎ、ブラウザーでログインします', [
    { head: 'つなぐ', body: 'GUEST1 の Wi-Fi で LAB-GUEST(オープン)に接続。10.30.30.x をもらう' },
    { head: 'まだ使えない', body: '「Web 認証の待ち」と出る。EXT-SRV への ping は届かない(Webauth Pending)' },
    { head: 'ログイン', body: 'https://192.0.2.1/login.html で guest01 / Lab#Guest2026' },
    { head: '外だけ', body: 'EXT-SRV(198.51.100.10)に届き、SRV1(10.30.100.10)には届かない' },
  ], { h: 3.0, below: [
    { head: '✓ の条件', text: 'GUEST1 がログインして Run、インターネットに届き、社内には届かない' },
    { head: 'まちがったパスワード', text: 'ログインできない(%WEBAUTH のログに FAIL が出る)。正しいパスワードで入り直す' },
  ], belowH: 1.4 });

  S.quiz('06', 'Phase 8 ゲスト(Web 認証)', Q['06']);

  // ---------------- 07 Phase 9 ----------------
  d.section('07', 'Phase 9 拠点(FlexConnect)', '拠点の AP をつなぎ、通信を拠点で直接出す');

  S.cli('Phase 9:拠点のスイッチと AP の名前', 'BR-SW の AP のポートをトランクにします。AP が参加したら名前を付けます',
    'BR-SW(config)#interface FastEthernet0/1\nBR-SW(config-if)#description AP-BR-01\nBR-SW(config-if)#switchport mode trunk\nBR-SW(config-if)#switchport trunk native vlan 110\nBR-SW(config-if)#switchport trunk allowed vlan 110,120\nBR-SW(config-if)#end\n\nWLC1#show ap summary\nWLC1#ap name AP00A2.EEED.0E76 name AP-BR-01',
    [
      { head: 'ネイティブ 110', text: 'AP 自身は VLAN 110(10.31.110.x)。BR-RTR の DHCP に option 43 がある' },
      { head: '許可 120', text: '端末の VLAN(BR-STAFF)をトランクで流す' },
      { head: '参加まで', text: 'AP が WAN 越しに WLC1 へ参加するまで少し待つ' },
    ], { label: 'BR-SW・WLC1(Phase 9)', codeW: 7.9 });

  S.cli('Phase 9:Flex プロファイルとサイトタグ', '拠点の VLAN を番号で教え、FlexConnect にするサイトタグを作ります',
    'wireless profile flex FP-BR\n native-vlan-id 110\n vlan-name BR-STAFF\n  vlan-id 120\n  exit\n exit\n!\nwireless tag site ST-BR\n flex-profile FP-BR\n no local-site\n exit',
    [
      { head: 'native-vlan-id 110', text: 'BR-SW のトランクのネイティブと同じ' },
      { head: 'vlan-name BR-STAFF', text: 'ポリシーの VLAN 名を、拠点では 120 にする' },
      { head: 'no local-site', text: 'このサイトタグの AP は FlexConnect になる' },
    ], { label: 'WLC1(configure terminal のあと)', codeW: 7.4 });

  S.cli('Phase 9:ポリシーと AP のタグ', '拠点で出すポリシーを作り、PT-BR に入れて、AP-BR-01 に PT-BR と ST-BR を付けます',
    'wireless profile policy PP-BR-STAFF\n no central switching\n no central dhcp\n vlan BR-STAFF\n no shutdown\n exit\n!\nwireless tag policy PT-BR\n wlan STAFF policy PP-BR-STAFF\n exit\n!\nap 00a2.eeed.0e76\n policy-tag PT-BR\n site-tag ST-BR\nend',
    [
      { head: 'no central switching', text: '端末の通信を AP から拠点のスイッチへ出す' },
      { head: 'no central dhcp', text: '拠点の DHCP(BR-RTR)で IP をもらう' },
      { head: '同じ SSID', text: 'LAB-STAFF のまま、拠点では VLAN 120 で出る' },
      { head: 'ap <MAC>', text: 'AP-BR-01 の有線の MAC(show ap summary)' },
    ], { label: 'WLC1(configure terminal のあと)', codeW: 7.4 });

  S.cli('Phase 9 の確かめ方', 'NOTE-BR の Wi-Fi で LAB-STAFF につなぎます(キーは本社と同じ)',
    'WLC1#show ap summary\nAP Name    AP Model     Ethernet MAC    IP Address     State\nAP-BR-01   C9120AXI-Q   00a2.eeed.0e76  10.31.110.11   Registered\n\nWLC1#show ap dot11 5ghz summary\nAP Name    …  Txpwr          Channel   Mode\nAP-BR-01   …  *1/8 (20 dBm)  (40)*     Flex\n\nWLC1#show ap name AP-BR-01 tag info\nPolicy Tag      PT-BR\nSite Tag        ST-BR\nLocal-site      : No',
    [
      { head: '✓ の条件(2 つ)', text: 'AP-BR-01 が Flex で Registered / NOTE-BR が 10.31.120.x' },
      { head: '本社に来ない', text: 'NOTE-BR の通信は BR-RTR から出る(セントラルではない)' },
      { head: 'IP Learn で止まる', text: 'BR-SW の allowed vlan・Flex の vlan-id・no central dhcp' },
    ], { label: 'WLC1(出力は一部を省略)', codeW: 7.6 });

  S.quiz('07', 'Phase 9 拠点(FlexConnect)', Q['07']);

  // ---------------- 08 Phase 10 ----------------
  d.section('08', 'Phase 10 電波と切りかえ', 'チャネルを RRM に任せ、最後に HA SSO の切りかえを試す');

  S.cli('Phase 10:電波(channel global)', '本社の 2 台は 5 GHz ch36 に固定されていて、ぶつかっています。RRM に戻します',
    'WLC1#show ap dot11 5ghz summary\nAP Name    …  Txpwr          Channel   Mode\nAP-HQ-01   …  *1/8 (20 dBm)  (36)      Local\nAP-HQ-02   …  *1/8 (20 dBm)  (36)      Local\n\nWLC1#ap name AP-HQ-01 dot11 5ghz channel global\nWLC1#ap name AP-HQ-02 dot11 5ghz channel global\nWLC1#ap name AP-HQ-01 dot11 24ghz channel global\nWLC1#ap name AP-HQ-02 dot11 24ghz channel global\n\nWLC1#show ap dot11 5ghz summary\nAP-HQ-01   …  *1/8 (20 dBm)  (36)*     Local\nAP-HQ-02   …  *1/8 (20 dBm)  (40)*     Local',
    [
      { head: '* なし', text: '手で固定されている(RRM の対象外)' },
      { head: '* あり', text: 'RRM(DCA)が決めた。2 台が別のチャネルになる' },
      { head: '✓ の条件', text: '2 台の 5 GHz が global で、チャネルが違う' },
    ], { label: 'WLC1(Phase 10、出力は一部を省略)', codeW: 7.9 });

  S.cli('Phase 10:切り替え試験', '設定を保存してから、Active を手で切りかえます。端末の通信が続くことを確かめます',
    'WLC1#write memory\nWLC1#redundancy force-switchover\nProceed with switchover to standby RP? [confirm]y\n%RF-5-RF_RELOAD: Self reload. Reason: Redundancy Force Switchover\n\n(WLC2 のコンソールで)\nWLC1#show chassis\n 1       Standby  00a3.8ef4.7449  2  V02  Initializing\n*2       Active   00a3.8e5a.e94c  1  V02  Ready\n\nWLC1#show redundancy switchover history\nIndex  Previous  Current  Switchover     Switchover\n       active    active   reason         time\n   1       1        2     user forced    06:33:15 JST …',
    [
      { head: 'プロンプト', text: '新しい Active(chassis 2)も名前は WLC1' },
      { head: 'AP と端末', text: '3 台の AP は Registered のまま、端末は Run のまま' },
      { head: '戻ってきた方', text: 'もとの WLC1(chassis 1)は再起動して Standby になる' },
      { head: '✓ の条件', text: '切りかえの記録があり、組が STANDBY HOT、SALES1 から SRV1 に届く' },
    ], { label: 'WLC1 → WLC2(出力は一部を省略)', codeW: 7.9, h: 4.95 });

  S.quiz('08', 'Phase 10 電波と切りかえ', Q['08']);

  // ---------------- 09 トラブルシュートとまとめ ----------------
  d.section('09', 'トラブルシュートとまとめ', 'よくある間違いと、Phase の流れの振り返り');

  S.tbl('よくある間違い', '困ったら、まずここを確かめます', ['こまったこと', 'よくある原因', '確かめるコマンド'], [
    ['AP が参加しない', 'option 43 の 16 進数の間違い・AP のポートの VLAN・WMI がない', 'AP の画面(IP 設定)/ show wireless stats ap join summary'],
    ['HA が組めない', 'RMI の行が 2 台で違う・renumber を忘れた・RP ケーブル', 'show chassis / show chassis rmi'],
    ['SSID が出ない', 'AP にタグが付いていない・WLAN かポリシーが shutdown のまま', 'show ap tag summary / show wlan summary'],
    ['802.1X で VLAN 20 になる', 'aaa-override がない・ISE のルール・WLC に VLAN 名がない', 'show wireless client mac-address <MAC> detail'],
    ['ゲストがログインできない', 'aaa authorization network default local がない・パスワード', 'show running-config | section user-name'],
    ['NOTE-BR が IP をもらえない', 'BR-SW の allowed vlan・Flex の vlan-id・no central dhcp', 'show wireless profile flex detailed FP-BR'],
  ], { colW: [2.6, 5.1, 4.433], fs: 12.5 });

  S.cards('まとめ', 'Phase の流れの振り返り', [
    { num: 1, head: '土台(Phase 1〜3)', body: 'AP のポートと option 43 → WLC の管理 IP と WMI → HA SSO(RMI・renumber・priority)' },
    { num: 2, head: 'SSID(Phase 4〜8)', body: 'AP の名前 → PSK → ISE と 802.1X(動的 VLAN)→ ゲスト(LWA と ACL)' },
    { num: 3, head: '拠点と電波(Phase 9〜10)', body: 'FlexConnect(サイトタグ・Flex プロファイル)→ channel global' },
    { num: 4, head: '試験(Phase 10)', body: 'force-switchover で Active を切りかえても、AP と端末はそのまま' },
  ], { cols: 2, point: '同じ手順を、構築手順書(PDF)と詳細手順書(Excel)にもまとめています' });

  S.sources(SOURCES.target, SOURCES.items);

  d.end('おつかれさまでした', [
    '統合サンドボックスの「無線 LAN」タブで、12 項目を ✓ にしてみましょう',
    'うまくいかないときは、構築手順書の画面と show の出力と見比べます',
    'パラメータシート(Excel)で、値を自分の環境に書きかえて使えます',
  ]);
};
