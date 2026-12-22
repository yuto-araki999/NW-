// 資料②の確認問題(choices の先頭が正解)
module.exports = {
  '01': [
    { q: 'AP が CAPWAP で参加する先の IP を決めるコマンドは?', choices: ['wireless management interface Vlan10', 'ip route 0.0.0.0 0.0.0.0 10.30.10.1', 'ntp server 10.30.100.10'], exp: 'wireless management interface で、AP が参加する IP を持つ SVI(WMI)を指定します。ほかの 2 つは既定ルートと時刻の設定です。' },
    { q: 'WLAN・ポリシー・タグの設定があるのは GUI のどこ?', choices: ['Configuration › Tags & Profiles', 'Monitoring › Wireless', 'Licensing'], exp: '設定の多くは Configuration › Tags & Profiles にあります。Monitoring は状態を見る場所です。' },
  ],
  '02': [
    { q: '新しく作った WLAN の、最初のセキュリティは?', choices: ['WPA2 + 802.1X', 'オープン(暗号化なし)', 'WPA2-PSK'], exp: '9800 で作った WLAN は WPA2 + 802.1X になっています。PSK にするときは no security wpa akm dot1x で外してから PSK を入れます。' },
    { q: 'WLAN ID を 17 以上にすると、何がよい?', choices: ['default-policy-tag に自動で入らない', '電波が強くなる', 'パスワードが要らなくなる'], exp: 'default-policy-tag は WLAN ID 1〜16 を自動で既定のポリシーと組にします。17 以上なら、自分のタグに入れた AP だけで出せます。' },
  ],
  '03': [
    { q: 'ISE から返った VLAN で端末の VLAN を変えるために、ポリシープロファイルで有効にするのは?', choices: ['aaa-override', 'central dhcp', 'broadcast-ssid'], exp: 'aaa-override(Allow AAA Override)を有効にすると、ISE が返した VLAN などで上書きします。' },
    { q: 'ポリシープロファイルを作った直後の状態は?', choices: ['無効(no shutdown を入れるまで使われない)', '有効(すぐ使われる)', 'AP に自動で付く'], exp: '作った直後のポリシープロファイルは無効です。no shutdown を忘れると、その組の SSID は出ません。' },
    { q: 'ポリシータグに書くものは?', choices: ['WLAN プロファイルとポリシープロファイルの組', 'AP の名前と IP アドレス', 'RF プロファイルとチャネル'], exp: 'ポリシータグには「wlan STAFF policy PP-STAFF」のように、WLAN プロファイルとポリシープロファイルの組を並べます。' },
  ],
  '04': [
    { q: 'サイトタグで no local-site にした AP は、どのモードになる?', choices: ['FlexConnect', 'ローカル', 'モニター'], exp: 'Enable Local Site をオフ(no local-site)にしたサイトタグを付けた AP は、FlexConnect になります。' },
    { q: 'Flex プロファイルの native-vlan-id に入れるのは?', choices: ['AP 自身の VLAN(拠点のスイッチのトランクのネイティブ VLAN)', 'ゲストの VLAN', 'WLC の管理 VLAN'], exp: 'native-vlan-id は AP 自身が使う VLAN です。ラボでは拠点のスイッチのネイティブ VLAN 110 と同じにします。' },
  ],
  '05': [
    { q: 'WLC の AAA の設定の正しい並びは?', choices: ['RADIUS サーバー → サーバーグループ → メソッドリスト → WLAN で指定', 'WLAN → メソッドリスト → ISE → サーバーグループ', 'メソッドリストだけ作ればよい'], exp: 'radius server → aaa group server radius → aaa authentication dot1x → security dot1x authentication-list の順に指定していきます。' },
    { q: 'ISE で「SALES グループの人には VLAN SALES を返す」と決める場所は?', choices: ['Policy Sets の Authorization Policy(と認可プロファイル)', 'Network Devices', 'Identities の Users'], exp: '認可プロファイル(WL-SALES)で VLAN を決め、Policy Sets の Authorization Policy で「SALES → WL-SALES」のルールを作ります。' },
  ],
  '06': [
    { q: 'パラメータマップの仮想 IP に使うのにふさわしいアドレスは?', choices: ['192.0.2.1(RFC 5737 のルーティングされないアドレス)', '1.1.1.1', 'WLC の管理 IP と同じ 10.30.10.5'], exp: '仮想 IP はネットワークで使っていないアドレスにします。推奨は 192.0.2.1。1.1.1.1 は今はインターネットで使われています。' },
    { q: 'ローカル Web 認証で、ローカルのユーザーでログインできないとき、まず確かめる設定は?', choices: ['aaa authorization network default local', 'aaa authentication dot1x', 'wireless country JP'], exp: 'ローカルのユーザーを網に入れてよいかの確認に aaa authorization network default local が必要です。これがないとログインできません。' },
    { q: 'ログインした後のゲストを社内に入れないのは、どこの設定?', choices: ['コアスイッチの VLAN 30 の ACL(GUEST-IN)', 'WLAN の broadcast-ssid', 'ISE の Network Devices'], exp: 'ログインの後は Run になり通信できるので、ゲートウェイ(CORE)の ACL で社内(10.0.0.0/8)へ行かせないようにします。' },
  ],
  '07': [
    { q: 'ap name AP-HQ-01 dot11 5ghz channel 36 で固定すると、どうなる?', choices: ['その AP の 5 GHz は RRM(DCA)の対象外になる', 'すべての AP が ch36 になる', 'RRM が止まり、全 AP が固定になる'], exp: '手で固定した無線は RRM の対象外になります。channel global で RRM に戻せます。' },
    { q: 'TPC が調整するものは?', choices: ['AP の送信電力', 'AP のチャネル', '端末の VLAN'], exp: 'TPC(Transmit Power Control)は送信電力を調整します。チャネルは DCA です。' },
  ],
  '08': [
    { q: 'HA SSO の組で Active になるのはどちら?', choices: ['chassis の priority が大きい方', 'chassis の番号が大きい方', '後から電源を入れた方'], exp: '優先度(priority)が大きい方が Active になります。ラボでは WLC1 を chassis 1 priority 2 にします。' },
    { q: 'show chassis の IP 欄が 169.254.10.12 になる理由は?', choices: ['RMI(10.30.10.12)の 3 つ目と 4 つ目から自動で作られる', '手で設定した RP ポートの IP', 'DHCP でもらった IP'], exp: 'RP の IP は RMI から自動で作られ、169.254.<RMI の 3 つ目>.<4 つ目> になります。' },
    { q: 'redundancy force-switchover で切りかえたとき、記録される理由は?', choices: ['user forced', 'active unit removed', 'Active lost GW'], exp: '手で切りかえると user forced です。電源断や再起動は active unit removed、ゲートウェイに届かないときは Active lost GW です。' },
  ],
  '09': [
    { q: '端末がどの AP・WLAN につながり、Run かどうかを一覧で見るコマンドは?', choices: ['show wireless client summary', 'show ap summary', 'show wlan summary'], exp: 'show wireless client summary で端末の一覧と State を見ます。show ap summary は AP、show wlan summary は WLAN の一覧です。' },
    { q: '端末が IP Learn で止まっている。まず疑うのは?', choices: ['VLAN がトランクで流れているか・DHCP のプール', 'PSK のパスワード', 'Web 認証のログイン'], exp: 'IP Learn は認証が終わって IP を待っている状態です。VLAN・トランク・DHCP を確かめます。拠点ならネイティブ VLAN と Flex プロファイルも見ます。' },
  ],
};
