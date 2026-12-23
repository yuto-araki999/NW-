## ヤマハ RTX830（お題 230・231）で使うコマンド

ヤマハ RTX830（Rev.15.02）のコンソールで使うコマンドです。`>` は一般ユーザー（show・ping だけ）、`#` は管理ユーザー（administrator で入る）、`pp1#`・`tunnel1#` は相手やトンネルを選んだところです。コマンドは入れたとたんに動き、save で保存します。アドレス・ID・パスワードはラボ用の値です。シミュレーターの PPPoE は簡単にしたもので（ID とパスワードが合えばつながり、IPCP でアドレスと DNS をもらうだけ）、RTX の Web GUI は作っていません。

基本：

| コマンド | すること |
| --- | --- |
| administrator | 管理ユーザーになる（Password: に管理パスワード。工場出荷ではなし）。保存していない変更があると「不揮発性メモリに保存されていない設定変更があります」 |
| save | 設定を保存する（セーブ中... CONFIG0 終了）。Cisco の copy running-config startup-config |
| quit・quit save | 管理ユーザーを出る。保存していない変更があると「新しい設定を保存しますか? (Y/N)」。quit save は保存して出る |
| restart | 再起動する。save した設定で起動する |
| no コマンド | 設定を消す（例：no ip route 10.230.0.0/16） |
| pp select 1・pp select none | PPPoE などの相手（pp 1）を選ぶ・やめる。pp の設定はこのあとで |
| tunnel select 1・tunnel select none | トンネル 1 を選ぶ・やめる |
| administrator password・login password | 管理パスワード・ログインパスワードを決める（Old_Password:・New_Password: を 2 回） |

LAN・経路・DHCP・DNS：

| コマンド | すること |
| --- | --- |
| ip lan1 address 192.168.230.1/24 | LAN1 のアドレス（/長さで書く） |
| ip route default gateway pp 1 | インターネットへの経路（PPPoE の相手） |
| ip route 10.230.0.0/16 gateway tunnel 1 | 本社への経路（トンネル） |
| dhcp service server・dhcp scope 1 192.168.230.2-192.168.230.191/24 | DHCP サーバー。ゲートウェイと DNS は RTX 自身を配る |
| dns host lan1・dns server pp 1・dns private address spoof on | LAN1 の PC からの DNS を受けて、PP でもらった DNS に聞く（リレー） |

PPPoE（pp select 1 のあと）：

| コマンド | すること |
| --- | --- |
| pppoe use lan2 | LAN2 で PPPoE を使う |
| pp always-on on・pppoe auto disconnect off | つなぎっぱなし（常時接続） |
| pp auth accept pap chap | プロバイダーから求められた PAP・CHAP の認証に応じる |
| pp auth myname ID パスワード | プロバイダーの ID とパスワード |
| ppp lcp mru on 1454 | MRU（フレッツの PPPoE は 1454） |
| ppp ipcp ipaddress on・ppp ipcp msext on | IPCP でアドレスをもらう・DNS ももらう（つなぐときに決まる） |
| ip pp secure filter in 番号…・ip pp secure filter out 番号… dynamic 番号… | PP の受信・送信のフィルターの並び |
| ip pp nat descriptor 1000 | PP で NAT ディスクリプター 1000 を使う |
| pp enable 1 | pp 1 を使う（これがないとつながらない） |
| disconnect 1 | pp 1 をいったん切る（常時接続なので、すぐつなぎなおす） |

IP フィルター・NAT：

| コマンド | すること |
| --- | --- |
| ip filter 番号 動作 送信元 あて先 プロトコル 送信元ポート あて先ポート | フィルターを作る。動作は pass・reject・restrict。* はなんでも。ポートは www・domain・netbios_ns-netbios_ssn などの名前も使える |
| ip filter dynamic 番号 * * www（ftp・domain・smtp・pop3・submission・tcp・udp） | 動的フィルター。out で通した通信の戻りを通す |
| nat descriptor type 1000 masquerade | IP マスカレード（Cisco の PAT） |
| nat descriptor masquerade static 1000 1 192.168.230.1 udp 500 | 静的 IP マスカレード（外から来た UDP 500 を 192.168.230.1 へ） |

IPsec（tunnel select 1 のあと。ipsec ike・ipsec sa policy はどこで入れてもよい）：

| コマンド | すること |
| --- | --- |
| ipsec tunnel 1 | このトンネルで SA のポリシー 1 を使う |
| ipsec sa policy 1 1 esp aes-cbc sha-hmac | ポリシー 1（ゲートウェイ 1）。ESP の暗号と認証（Cisco の transform-set esp-aes esp-sha-hmac） |
| ipsec ike encryption 1 aes-cbc・ipsec ike hash 1 sha・ipsec ike group 1 modp2048 | IKE（フェーズ 1）。初期値は 3des-cbc・sha・modp1024。始動側のとき提案する値で、応答側のときは対応しているどれでも受ける |
| ipsec ike pre-shared-key 1 text 鍵 | 事前共有鍵 |
| ipsec ike remote address 1 198.51.100.2・ipsec ike local address 1 192.168.230.1 | 相手のアドレス・自分のアドレス（LAN のアドレスで受けるときは、静的 IP マスカレードとフィルターも要る） |
| ipsec ike keepalive use 1 on・ipsec auto refresh on | キープアライブ・SA を自動で作りなおす |
| ip tunnel tcp mss limit auto | トンネルを通る TCP の MSS を自動で小さくする |
| tunnel enable 1 | トンネル 1 を使う |

調べる：

| コマンド | わかること |
| --- | --- |
| show config | いまの設定（Cisco の show running-config）。一般ユーザーでも見られる |
| show environment | ファームウェア・起動時刻・起動からの経過時間（再起動したか） |
| show status pp 1 | PPPoE がつながっているか、IPCP でもらったアドレスと DNS、切断理由 |
| show status tunnel 1 | トンネルがつながっているか、パケット数 |
| show ipsec sa | IPsec の SA（isakmp・send・recv）。Total: isakmp:0 ならつながっていない |
| show ip route | 経路（default・TUNNEL[1]・LAN1） |
| show nat descriptor address | IP マスカレードの表（static・dynamic） |
| show status lan1・show status lan2 | LAN のアドレス・リンク |
| show log | ログ（PPPoE・IKE・トンネル） |
| ping -c 3 あて先 | ping（-c を付けないと止めるまで続く）。名前も使える（dns server で引く） |

よくある表示：

| 表示 | 意味 |
| --- | --- |
| エラー: このコマンドは管理レベルでのみ使用できます | `>` で設定しようとした。administrator で管理ユーザーに |
| エラー: このコマンドは相手を選択してから実行してください | pp の設定を pp select の前に入れた |
| エラー: コマンド名を確認してください・エラー: パラメータの数が不適当です | コマンドのつづり・パラメータの数がちがう |
| PPPoEセッションは接続されていません・切断理由: PPP: 認証失敗 | PPPoE の ID かパスワードがちがう（お題 231-1） |
| PPPOE[01] Disconnected, cause [PPP: Authentication failed] | 同じ（ログ） |
| IPCP Local: IP-Address, Remote: … （Primary-DNS がない） | DNS をもらっていない（ppp ipcp msext off、お題 231-4） |
| エラー: ドメイン名がみつかりません | 名前を引けない（dns server がない・DNS をもらっていない） |
| Total: isakmp:0 send:0 recv:0 | IPsec がつながっていない。相手（Cisco）の show crypto isakmp sa とログも見る（MM_KEY_EXCH・IKMP_BAD_MESSAGE なら事前共有鍵、MM_NO_STATE なら IKE が届いていない） |
| [IKE] initiate ISAKMP phase to … | IKE を始めた（つながらないと 30 秒ごとにくり返す） |
| IP Tunnel[1] Up | トンネルがつながった |
