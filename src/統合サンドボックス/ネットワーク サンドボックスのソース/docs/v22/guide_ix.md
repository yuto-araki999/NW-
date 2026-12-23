## NEC IX2215（お題 232・233）で使うコマンド

NEC UNIVERGE IX2215（Ver.10.7）のコンソールで使うコマンドです。`Router#` は特権のモード（show・ping・configure）、`Router(config)#` はグローバル コンフィグ モード、`Router(config-GigaEthernet0.1)#` はインタフェース、`Router(config-ppp-isp)#`・`Router(config-dhcp-lan)#` は PPPoE と DHCP の設定の中です。コマンドは入れたとたんに動き、write memory で保存します。シミュレーターではログインを省略しています。

基本：

| コマンド | すること |
| --- | --- |
| configure | グローバル コンフィグ モードに入る（Cisco の configure terminal）。「Enter configuration commands, one per line. End with CNTL/Z.」 |
| write memory | 設定を保存する（config モードで入れる）。「Building configuration...」 |
| exit | 1 つ上のモードに戻る |
| reload・restart | 再起動する（どちらも同じ）。write memory した設定（startup-config）で起動する |
| no コマンド | 設定を消す（例：no ip napt enable） |
| hostname NAGOYA-IX・timezone +09 00 | ホスト名・時刻（日本） |
| username admin password plain 1 パスワード administrator | 管理ユーザーを作る（「% User 'admin' has been added.」）。show running-config では hash で出る |

インタフェース・経路・DHCP・DNS：

| コマンド | すること |
| --- | --- |
| interface GigaEthernet2.0 | LAN のインタフェースの設定に入る（0.0 は WAN の親、0.1 は PPPoE、Tunnel0.0 はトンネル） |
| ip address 192.168.232.1/24 | アドレス（/長さで書く） |
| no shutdown | インタフェースを使う（工場出荷ではすべて shutdown） |
| ip route default GigaEthernet0.1 | インターネットへの経路（PPPoE のインタフェースに出す） |
| ip route 10.230.0.0/16 Tunnel0.0 | 本社への経路（トンネル） |
| ip dhcp enable | DHCP サーバーを使う（全体） |
| ip dhcp profile lan → assignable-range 始め 終わり・dns-server アドレス | 配る範囲と DNS。default-gateway を書かないと、binding したインタフェースのアドレスを配る |
| ip dhcp binding lan | このインタフェースで lan の範囲を配る（インタフェースで） |
| proxy-dns ip enable・proxy-dns interface GigaEthernet0.1 priority 100 | PC からの DNS を受けて、PPPoE でもらった DNS に聞く（プロキシ DNS） |

PPPoE：

| コマンド | すること |
| --- | --- |
| ppp profile isp → authentication myname ID・authentication password ID パスワード | プロバイダーの ID とパスワード |
| interface GigaEthernet0.0 → no shutdown | 親（WAN のポート）を使う。これが shutdown だと PPPoE は動かない |
| interface GigaEthernet0.1 → encapsulation pppoe・auto-connect・ppp binding isp | 0.1 を PPPoE にして、自動でつなぐ。ID は ppp profile isp |
| ip address ipcp | アドレスを IPCP でもらう |
| ip tcp adjust-mss auto | 通る TCP の MSS を自動で小さくする |

NAPT・フィルター：

| コマンド | すること |
| --- | --- |
| ip napt enable | このインタフェースから出るとき、このインタフェースのアドレスに NAPT する（PPPoE なら 0.1 に） |
| ip napt static GigaEthernet0.1 udp 500・ip napt static GigaEthernet0.1 50 | 外から来た IKE（UDP 500）と ESP（プロトコル 50）を、IX 自身が受ける |
| ip access-list 名前 permit／deny プロトコル src 送信元 dest あて先 | アクセスリスト。送信元・あて先は any か 10.0.0.0/8 の形。udp・tcp は sport eq 500・dport eq 500 も書ける。プロトコルは番号（50）でもよい |
| ip filter 名前 番号 in／out | インタフェースにフィルターを付ける。番号の順に見て、最初に一致した行で決まる。どれにも一致しなければ捨てる（暗黙の deny） |
| ip access-list dynamic 名前 access アクセスリスト | 動的フィルター（ステートフル）。このお題では使っていない |

IPsec：

| コマンド | すること |
| --- | --- |
| ike proposal 名前 encryption aes-256 hash sha2-256 group 2048-bit lifetime 28800 | IKE（フェーズ 1）の暗号。group を省くと 768-bit。Cisco のグループ 14 は 2048-bit、グループ 2 は 1024-bit |
| ike policy 名前 peer 相手 key 事前共有鍵 ike proposal の名前 | IKE の相手と事前共有鍵 |
| ike keepalive ike policy の名前 10 3 | キープアライブ（相手が止まったら気づく） |
| ipsec autokey-proposal 名前 esp-aes-256 esp-sha2-256 | ESP（フェーズ 2）の暗号と認証 |
| ipsec autokey-map 名前 アクセスリスト peer 相手 autokey-proposal の名前 | どの通信（アクセスリスト）を、どの相手と、どの暗号で守るか |
| interface Tunnel0.0 → tunnel mode ipsec・ip unnumbered GigaEthernet2.0・ipsec policy tunnel map の名前 out | IPsec のトンネル。経路でこのトンネルに入れた通信を暗号化する |

調べる：

| コマンド | わかること |
| --- | --- |
| show running-config・show startup-config | いまの設定・保存した設定 |
| show ip address GigaEthernet0.1 | インタフェースが up か、アドレス（PPPoE なら IPCP でもらったアドレスと相手） |
| show pppoe status | PPPoE の発見（PADI・PADO）の状態。つながらないときに見る |
| show ip route | 経路（S* が default、C が直接つながっている） |
| show ike sa | IKE の SA。State is established ならつながっている。negotiating は相手と合っていない・返事が来ない |
| show ipsec sa | IPsec の SA（Inbound・Outbound の SPI）。Local address is unknown ならできていない |
| show ip napt translation GigaEthernet0.1 | NAPT の表（内側・外側・あて先） |
| show logging | ログ（IKE.001 など） |
| show version | ソフトウェアのバージョン |
| ping あて先 | ping。IP アドレスで指定する（このシミュレーターでは repeat 回数・source インタフェースで回数と送信元も指定できる） |

よくある表示：

| 表示 | 意味 |
| --- | --- |
| % ip -- Invalid command. | `Router#` のまま設定しようとした（configure を忘れた）か、つづりがちがう |
| Interface GigaEthernet0.1 is down, line protocol is down | PPPoE がつながっていない。0.1 と親の 0.0 が shutdown でないか（お題 233-1） |
| State is negotiating（Responder's cookie is 0x0000000000000000） | IKE の返事が来ていない。相手の設定・経路・ip napt static（お題 233-3） |
| IKE.009: Receive notification data from …, type 14:NO-PROPOSAL-CHOSEN | 相手が「合う提案がない」と返した。ike proposal の暗号・ハッシュ・group を相手とくらべる（お題 233-2） |
| IKE.001: Begin IKE phase 1 negotiation, destination … | IKE を始めた（つながらないと、くり返す） |
| Building configuration... / % Warning: do NOT enter CNTL/Z while saving to avoid config corruption. | write memory の保存中。終わるまで CNTL/Z を押さない |
