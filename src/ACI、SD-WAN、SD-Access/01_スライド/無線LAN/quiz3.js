// 資料③の確認問題(choices の先頭が正解)
module.exports = {
  '02': [
    { q: 'Phase 1 で、AP がつながる ACC-HQ のポートに入れる VLAN は?', choices: ['11(AP の VLAN)', '10(WLC の管理)', '20(社員)'], exp: '本社の AP は VLAN 11(10.30.11.0/24)で IP をもらいます。CORE の AP-POOL が配ります。' },
    { q: 'Phase 2 の最後に入れる wireless management interface Vlan10 で決まるのは?', choices: ['AP が参加する WLC の IP(10.30.10.5)', 'WLC の既定ルート', 'WLC の時刻'], exp: 'WMI を指定すると、AP は 10.30.10.5 に CAPWAP で参加します。' },
  ],
  '03': [
    { q: 'Phase 3 で WLC2 に入れる chassis 1 renumber 2 の意味は?', choices: ['WLC2 の chassis 番号を 2 にする(再起動で反映)', 'WLC2 を Active にする', 'WLC2 の優先度を 2 にする'], exp: '2 台の番号を分けるため、WLC2 を chassis 2 にします。Active にするのは WLC1 の chassis 1 priority 2 です。' },
    { q: 'HA を組んだあと、WLC2(Standby)のコンソールはどうなる?', choices: ['「Standby console disabled」と出て使えない', 'WLC2 の設定のまま使える', 'WLC1 と同時に設定できる'], exp: 'Standby のコンソールは使えません。設定は Active で入れると Standby にうつります。' },
  ],
  '04': [
    { q: 'Phase 5 で、AP にポリシータグを付けるとき AP をどう指定する?', choices: ['ap <有線の MAC アドレス> で指定する', 'ap <IP アドレス> で指定する', 'interface で指定する'], exp: 'ap 00a2.ee7b.48c5 のように、AP の有線の MAC(Ethernet MAC)で指定して policy-tag を入れます。' },
    { q: 'WLAN STAFF を PSK にするために、最初に外すものは?', choices: ['no security wpa akm dot1x(既定の 802.1X)', 'no shutdown', 'broadcast-ssid'], exp: '新しい WLAN は WPA2 + 802.1X なので、802.1X を外してから security wpa akm psk と PSK を入れます。' },
  ],
  '05': [
    { q: 'Phase 6 で ISE の Network Devices に登録する WLC の IP は?', choices: ['10.30.10.5(WMI)', '10.30.10.11(RMI)', '169.254.10.11'], exp: 'RADIUS の問い合わせは WMI の 10.30.10.5 から来ます。HA で切りかわっても同じ IP です。' },
    { q: 'SALES1 が LAB-CORP でつながったのに 10.30.20.x になった。まず確かめるのは?', choices: ['PP-CORP の aaa-override', 'WLAN STAFF の PSK', 'CORE の GUEST-IN'], exp: 'aaa-override がないと ISE が返した VLAN が使われず、ポリシープロファイルの VLAN 20 のままになります。' },
  ],
  '06': [
    { q: 'ゲストがログインする画面のアドレスは?', choices: ['https://192.0.2.1/login.html(パラメータマップの仮想 IP)', 'https://10.30.10.5', 'https://10.30.100.20'], exp: 'ログイン画面はパラメータマップの仮想 IP 192.0.2.1 です。WLC の管理 IP(10.30.10.5)はゲストに見せません。' },
    { q: 'ログインしたゲストが SRV1(10.30.100.10)に届かないのはなぜ?', choices: ['CORE の GUEST-IN が 10.0.0.0/8 あてを拒否しているから(正しい動き)', 'Web 認証に失敗しているから', 'AP が FlexConnect だから'], exp: 'ゲストは社内に入れない設計です。CORE の VLAN 30 の ACL で社内あてを止めています。' },
  ],
  '07': [
    { q: '拠点の AP を FlexConnect にするのは、どの設定?', choices: ['サイトタグ ST-BR の no local-site', 'ポリシータグ PT-BR', 'BR-SW の native vlan 110'], exp: 'no local-site のサイトタグを付けた AP は FlexConnect になります。PT-BR は SSID とポリシーの組です。' },
    { q: 'PP-BR-STAFF の vlan BR-STAFF を、拠点で VLAN 120 にするのは?', choices: ['Flex プロファイル FP-BR の vlan-name BR-STAFF / vlan-id 120', 'WLC の vlan 120', 'BR-RTR のサブインターフェース'], exp: 'Flex プロファイルで VLAN 名と番号を結び付けます。拠点の AP はその番号で端末の通信を出します。' },
  ],
  '08': [
    { q: 'show ap dot11 5ghz summary の Channel 欄 (40)* の * の意味は?', choices: ['RRM(DCA)が決めたチャネル', '手で固定したチャネル', 'DFS のチャネル'], exp: '* は global(RRM に任せている)の印です。* がないのは手で固定されたチャネルです。' },
    { q: 'redundancy force-switchover のあと、もとの Active(chassis 1)はどうなる?', choices: ['再起動して Standby として組に戻る', 'Active のまま 2 台とも Active になる', '組から外れて単独の WLC になる'], exp: '切りかえ後、もとの Active は再起動して Standby になります。自動で Active に戻ることはありません。' },
  ],
};
