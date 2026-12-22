// 資料①の確認問題(choices の先頭が正解。スライドでは順番を入れ替えて並べる)
module.exports = {
  '01': [
    { q: '2.4 GHz 帯で、たがいに重ならないチャネルの組み合わせは?', choices: ['1・6・11', '1・2・3', '36・40・44'], exp: '2.4 GHz はチャネルの幅が広く、となりどうしが重なります。重ならないのは 1・6・11 の 3 つだけです(36〜44 は 5 GHz)。' },
    { q: '同じチャネルの AP が近くに何台もあると、どうなる?', choices: ['電波を分け合うので、それぞれが遅くなる', 'AP の台数分だけ速くなる', '端末が自動で有線につなぎかえる'], exp: '同じチャネルの端末と AP は順番に電波を使います。AP を増やしても、チャネルがぶつかると速くなりません。' },
    { q: '社員一人ひとりの ID で認証し、人ごとに VLAN を変えたい。合う方式は?', choices: ['WPA2 / WPA3-Enterprise(802.1X)', 'WPA2-Personal(PSK)', 'オープン(暗号化なし)'], exp: '802.1X なら RADIUS サーバー(ISE)が一人ひとりを確かめ、結果として VLAN を返せます。PSK はみんなで同じパスワードです。' },
  ],
  '02': [
    { q: 'コントローラー型の無線 LAN で、SSID の設定はどこに入れる?', choices: ['WLC(WLC がすべての AP に配る)', 'AP 1 台ずつ', '端末 1 台ずつ'], exp: 'コントローラー型の AP は設定を持たず、WLC から受け取ります。設定の入口は WLC です。' },
    { q: 'CAPWAP の制御のトンネルが使うポートは?', choices: ['UDP 5246', 'TCP 443', 'UDP 1812'], exp: '制御は UDP 5246(DTLS で暗号化)、データは UDP 5247 です。1812 は RADIUS の認証のポートです。' },
    { q: 'Catalyst 9800 の OS と CLI について正しいのは?', choices: ['Catalyst スイッチと同じ IOS XE で、CLI も似ている', 'WLC 専用の OS で、スイッチとはまったく違う', 'CLI はなく、GUI だけで設定する'], exp: '9800 は IOS XE で動きます。configure terminal や show running-config など、スイッチの経験がそのまま使えます。GUI もあります。' },
  ],
  '03': [
    { q: 'WLC の RRM がしてくれることは?', choices: ['AP のチャネルと送信電力を自動で調整する', '端末のウイルスを見つけて消す', 'インターネットの回線を速くする'], exp: 'RRM(Radio Resource Management)は、AP どうしの電波を見て、チャネル(DCA)と電力(TPC)を自動で決めます。' },
    { q: 'Catalyst 9800 のライセンスについて正しいのは?', choices: ['参加する AP ごとにサブスクリプションが必要', 'WLC 本体に 1 つあれば AP は何台でもよい', 'ライセンスはまったく要らない'], exp: '9800 では WLC 本体ではなく、参加する AP ごとにライセンス(Essentials か Advantage)が必要です。' },
  ],
  '04': [
    { q: '拠点の AP で、端末の通信を本社まで運ばずに拠点で直接出したい。使うモードは?', choices: ['FlexConnect', 'モニター', 'スニファー'], exp: 'FlexConnect ならローカル スイッチングで、端末の通信を拠点のスイッチへ直接出せます。モニターとスニファーは端末をつなぎません。' },
    { q: 'ワイヤレス管理インターフェース(WMI)とは?', choices: ['AP が CAPWAP で参加する WLC の IP を持つインターフェース', 'HA の 2 台をつなぐ専用のポート', '端末に IP を配る DHCP サーバー'], exp: 'WMI は AP が参加する先の IP です。ラボでは interface Vlan10(10.30.10.5)を wireless management interface に指定します。RP ポートは HA 用です。' },
  ],
  '05': [
    { q: '同じ SSID(LAB-CORP)なのに、営業と開発で VLAN を変えられるのはなぜ?', choices: ['ISE が認証の結果として VLAN を返し、WLC がそれで上書きするから', 'SSID を 2 つ作っているから', '端末が自分で VLAN を選ぶから'], exp: '802.1X で ISE がユーザーのグループを確かめ、認可プロファイルの VLAN を返します。ポリシープロファイルの AAA オーバーライドで上書きします。' },
    { q: 'Web 認証の SSID につないだ直後、ログインする前の端末の状態は?', choices: ['Webauth Pending(DHCP と DNS 以外は通れない)', 'Run(何でも通信できる)', 'つながらない(IP ももらえない)'], exp: 'つないだ直後は Webauth Pending です。IP はもらえますが、ログインして Run になるまでほかの通信はできません。' },
    { q: 'HA SSO で Active の WLC が止まったとき、AP と端末はどうなる?', choices: ['Standby が引きつぎ、つながったまま通信を続ける', 'すべての AP が再起動して参加し直す', '端末はつなぎ直しのためにパスワードを入れ直す'], exp: 'SSO は状態を引きついだ切りかえです。Standby が Active になり、AP も端末もつながったままです。' },
  ],
  '06': [
    { q: 'DHCP オプション 43 で AP に教えるものは?', choices: ['参加する WLC(WMI)の IP アドレス', 'SSID のパスワード', 'AP の名前'], exp: 'オプション 43 には WLC の IP を入れます。ラボの f104.0a1e.0a05 は「WLC 1 台、10.30.10.5」という意味です。' },
    { q: '9800 で「どの SSID を、どのポリシー(VLAN など)で出すか」の組を決めるのは?', choices: ['ポリシータグ', 'RF タグ', 'AP 参加プロファイル'], exp: 'ポリシータグに WLAN プロファイルとポリシープロファイルの組を書きます。RF タグは電波、AP 参加プロファイルは CAPWAP などの設定です。' },
    { q: '端末の通信を拠点で直接出すとき、ポリシープロファイルに入れる設定は?', choices: ['no central switching(と no central dhcp)', 'aaa-override', 'shutdown'], exp: 'ローカル スイッチングにするには no central switching を入れます。拠点の DHCP を使うなら no central dhcp も入れます。' },
  ],
};
