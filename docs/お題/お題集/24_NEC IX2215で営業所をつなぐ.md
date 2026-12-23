# NEC IX2215 で営業所をつなぐ

NEC の UNIVERGE IX は、日本の会社や拠点のルーターとしてよく使われています。コマンドの形は Cisco に近く（configure・interface・show running-config・write memory）、Cisco を知っていると読みやすい機械です。ただ、インタフェースの名前（GigaEthernet0.0・0.1）、PPPoE の書き方、NAPT とフィルターの考え方、IPsec の組み立て方がちがいます。このお題では、Cisco との対応をつかんでから、営業所の IX2215 を工場出荷の状態から設定して、インターネット（PPPoE）と本社への VPN（IPsec）をつなぎます。構築のお題 232、障害対応のお題 233（233-1〜233-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_NEC IX.xlsx」（Excel、お題ごとのシート）にまとめています。設定を決めるときは「IX2215 設定シート.xlsx」（書きこみ用。シートは 使い方・アドレスと回線・フィルターと NAPT・IPsec・作業の手順）を使います。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 232 NEC IX2215 で営業所をつなぐ | 工場出荷のままの IX2215 に、LAN と DHCP・PPPoE・NAPT・フィルター・プロキシ DNS・本社（Cisco）への IPsec を入れて、write memory する | NEC IX2215（Ver.10.7）、ppp profile・encapsulation pppoe、ip napt enable・ip napt static、ip access-list・ip filter、ike proposal・ipsec autokey-map・Tunnel0.0、Cisco ISR の VTI | ★★ | 2 時間 |
| 233 障害対応 NEC IX | お題 232 を終えた営業所に起きた 5 つの障害 | 親のインタフェースの shutdown、IKE の DH グループ、NAPT の静的変換、DHCP の割り当て、NAPT を入れるインタフェース | ★★ | 2 時間 |

## IX の基本（Cisco とのちがい）

### モードと保存

- 工場出荷の IX は、コンソールを開くと `Router#`（特権のモード）です。設定は `configure` でグローバル コンフィグ モード（`Router(config)#`）に入ってから入れます（Cisco の configure terminal）
- インタフェースの設定は `interface GigaEthernet2.0` のあと（プロンプト `Router(config-GigaEthernet2.0)#`）。PPPoE の ID は `ppp profile 名前`（`Router(config-ppp-名前)#`）、DHCP の範囲は `ip dhcp profile 名前`（`Router(config-dhcp-名前)#`）の中に書きます。`exit` で 1 つ上に戻ります
- コマンドは入れたとたんに動きます。保存は `write memory`（Cisco の copy running-config startup-config）。**write memory は config モードで入れます**。保存しないと、再起動で消えます
- 設定の確認は `show running-config`。show コマンドは config モードのままでも使えます
- 工場出荷では、インタフェースはすべて `no ip address`・`shutdown` です。使うインタフェースは `no shutdown` を忘れずに

### インタフェースの名前

IX2215 の物理ポートは GigaEthernet0（WAN）・GigaEthernet1・GigaEthernet2（LAN。8 ポートのスイッチ）です。設定ではポートの名前の後ろに「.番号」を付けます。

| 名前 | 何か |
| --- | --- |
| GigaEthernet0.0 | WAN のポートそのもの（親）。PPPoE を使うときもここを `no shutdown` にする |
| GigaEthernet0.1 | WAN のポートの上に作る PPPoE のインタフェース（`encapsulation pppoe`）。アドレス・NAPT・フィルターはここに書く |
| GigaEthernet2.0 | LAN（営業所の PC がつながる） |
| Tunnel0.0 | IPsec のトンネル（Cisco の VTI と同じく、経路でトンネルに入れる） |

**PPPoE の 0.1 は、親の 0.0 が shutdown だと動きません**（お題 233-1）。NAPT（`ip napt enable`）も、親の 0.0 ではなく PPPoE の 0.1 に入れます（お題 233-5）。

### Cisco との対応

| したいこと | Cisco（IOS） | NEC IX |
| --- | --- | --- |
| 設定を入れる | configure terminal | configure |
| 保存 | copy running-config startup-config | write memory（config モードで） |
| 設定を見る | show running-config | show running-config |
| 再起動 | reload | reload・restart（同じ） |
| ログ | show logging | show logging |
| アドレス | ip address 192.168.232.1 255.255.255.0 | ip address 192.168.232.1/24（/長さで書く） |
| 経路 | ip route 0.0.0.0 0.0.0.0 Dialer1 | ip route default GigaEthernet0.1 |
| PPPoE | interface Dialer1・pppoe-client | ppp profile（ID とパスワード）→ interface GigaEthernet0.1 → encapsulation pppoe・auto-connect・ppp binding・ip address ipcp |
| NAT（PAT） | ip nat inside source list … overload | ip napt enable（外に出るインタフェースに入れるだけ） |
| 静的 NAT | ip nat inside source static … | ip napt static GigaEthernet0.1 udp 500 など |
| アクセスリスト | access-list・ip access-group | ip access-list 名前 permit／deny …・ip filter 名前 番号 in／out |
| DHCP サーバー | ip dhcp pool | ip dhcp enable・ip dhcp profile・ip dhcp binding（インタフェースで） |
| DNS のリレー | ip dns server | proxy-dns ip enable・proxy-dns interface GigaEthernet0.1 |
| IKE（フェーズ 1） | crypto isakmp policy・crypto isakmp key | ike proposal・ike policy |
| ESP（フェーズ 2） | crypto ipsec transform-set・crypto ipsec profile | ipsec autokey-proposal・ipsec autokey-map |
| トンネル | interface Tunnel1（tunnel mode ipsec ipv4・tunnel protection） | interface Tunnel0.0（tunnel mode ipsec・ipsec policy tunnel 名前 out） |

### フィルターの読み方

```
ip access-list 名前 permit|deny プロトコル src 送信元 [sport …] dest あて先 [dport …]
ip access-list wan-in deny ip src 10.0.0.0/8 dest any
interface GigaEthernet0.1
  ip filter wan-in 1 in
```

- アクセスリストを名前で作り、インタフェースに `ip filter 名前 番号 in|out` で付けます。番号の小さいものから見て、**最初に一致した行で決まります**
- **その向きにフィルターが 1 つでもあると、どの行にも一致しないものは捨てます（暗黙の deny）**。Cisco の ACL の最後と同じです。deny だけを書くと、戻りの通信まで捨てます
- 受信（in）は NAPT のあと、送信（out）は NAPT の前に見ます。どちらも「内側のアドレス」で書けばよい、と覚えます（NEC の FAQ の「NAT/NAPT とフィルターの処理順序」）
- NAPT は、内から外へ出た通信の戻りだけを通します。外から始まる通信は、NAPT の表にないので捨てます。このお題の受信のフィルター（wan-in）は、そのうえで「送信元がプライベートのアドレス（なりすまし）」を捨てるためのものです

### IPsec と NAPT

IX は、PPPoE でもらったアドレス（203.0.113.34）で本社と IKE をします。PPPoE のインタフェースには NAPT が入っているので、本社から来た IKE（UDP 500）と ESP（プロトコル 50）は、そのままでは NAPT の表にない通信として捨てられます。`ip napt static GigaEthernet0.1 udp 500` と `ip napt static GigaEthernet0.1 50` で、IX 自身が受けるようにします。これがないと、IKE が `State is negotiating` のまま進みません（お題 233-3）。

IKE の DH グループは、`ike proposal` に `group` を書かないと 768-bit（modp768）になります。本社の Cisco はグループ 14（2048 bit）なので、`group 2048-bit` を書きます（お題 233-2）。

> このラボの値：PPPoE の ID・パスワード、事前共有鍵、外のアドレス（198.51.100.0/24・203.0.113.0/24 はドキュメント用のアドレス）はラボ用の値です。シミュレーターの PPPoE は簡単にしたもので、ISP のルーターの Gi0/1 が BAS（プロバイダー側の PPPoE の相手）の役をします。LCP・認証・IPCP のやりとりの中身は作っておらず、「ID とパスワードが合えばつながり、IPCP でアドレスと DNS をもらう」だけです。IX の表示は、NEC の資料と実機の出力例（show running-config・show ip route・show ike sa・show ipsec sa・show ip napt translation・show pppoe status・show ip address・ping・ログ）に合わせてあります。確かめられなかったところ（show ip dhcp lease・reload の確認・名前での ping など）は（シミュレータ）の注記にしています。ログインは省略しています（コンソールはいつも `Router#` から始まります）。IX の Web GUI は作っていません（コンソールで設定します）。

## お題 232 NEC IX2215 で営業所をつなぐ

みなと商事は、名古屋営業所をつくりました。営業所には、箱から出したばかりの NEC IX2215（工場出荷の設定）とスイッチ・PC 2 台があります。プロバイダーとは PPPoE の契約（固定のアドレス 1 つ）をしました。本社の HQ-RTR（Cisco）は、名古屋との IPsec の設定をもう入れてあり、名古屋がつながるのを待っています。テンプレートは「お題 232 NEC IX2215 で営業所をつなぐ（PPPoE と本社への IPsec）」です。

### 機器と配線

| 機器 | 役割 | アドレス |
| --- | --- | --- |
| NAGOYA-IX | 名古屋営業所のルーター（NEC IX2215）。GigaEthernet2.0 が営業所の LAN、GigaEthernet0.0 がプロバイダー（PPPoE は 0.1） | GigaEthernet2.0 192.168.232.1/24、GigaEthernet0.1 は IPCP で 203.0.113.34 |
| NAGOYA-SW | 営業所のスイッチ（Catalyst 2960、設定なし） | - |
| NAGOYA-PC1・NAGOYA-PC2 | 営業所の PC（DHCP） | 192.168.232.2〜 |
| ISP | プロバイダー。Gi0/1 が PPPoE の相手（BAS） | BAS 203.0.113.33、本社側 198.51.100.1 |
| ISP-DNS | プロバイダーの DNS サーバー（IPCP で配る） | 198.51.100.53 |
| INET-WEB | インターネットの Web サイト（www.example.jp） | 198.51.100.130 |
| HQ-RTR | 本社のルーター（Cisco ISR）。名古屋とは VTI（Tunnel2）で IPsec | 外 198.51.100.2、本社の LAN 10.230.10.1、Tunnel2 172.16.232.1 |
| HQ-SRV | 本社の社内サイト（Web サーバー） | 10.230.10.10 |

プロバイダーの書類：PPPoE の ID は nagoya232@isp.example、パスワードは Pppoe-Nagoya232、DNS は IPCP で配る。本社の担当からのメモ：相手は 198.51.100.2、事前共有鍵は Nagoya-Vpn-2026、IKE は AES-256・SHA-256・DH グループ 14（IX では group 2048-bit）、ESP は AES-256・SHA-256、トンネルの中を通すのは本社 10.230.0.0/16 と名古屋 192.168.232.0/24。HQ-RTR のパスワード（ラボ用の値）：enable secret は Minato#En4ble。IX の管理ユーザー（ラボ用の値）：admin・Nagoya#Adm1n。

### 要件

- ホスト名は NAGOYA-IX、時刻は日本（timezone +09 00）。管理ユーザー admin を作る
- GigaEthernet2.0 を 192.168.232.1/24 にする。DHCP で 192.168.232.2〜192.168.232.191 を配る（ゲートウェイと DNS は IX）
- PPPoE（GigaEthernet0.1）でつなぐ。アドレスは IPCP でもらう。MSS は自動で調整する。インターネットへの経路は GigaEthernet0.1
- インターネットに出るときは NAPT する。受信のフィルターで、送信元がプライベートのアドレス（10.0.0.0/8・172.16.0.0/12・192.168.0.0/16）の通信を捨てる
- PC は IX に DNS を聞き、IX はプロバイダーの DNS（IPCP でもらったもの）に聞く（プロキシ DNS）
- 本社と IPsec（Tunnel0.0）でつなぐ。IKE と ESP は ip napt static で IX が受ける。キープアライブを使う。本社 10.230.0.0/16 への経路は Tunnel0.0
- 最後に write memory する

### 進める順番

1. **いまを見る**：NAGOYA-IX のコンソールで Enter → `show running-config`（工場出荷。インタフェースは shutdown）。`Router#` のまま `ip address …` を入れると `% ip -- Invalid command.`
2. **LAN と DHCP**：`configure` → hostname・timezone・username → `ip dhcp enable` → `ip dhcp profile lan`（assignable-range・dns-server）→ `interface GigaEthernet2.0`（ip address・ip dhcp binding lan・no shutdown）。PC で `ipconfig /renew`
3. **PPPoE**：`ppp profile isp`（authentication myname・authentication password）→ `interface GigaEthernet0.0`（no shutdown）→ `interface GigaEthernet0.1`（encapsulation pppoe・auto-connect・ppp binding isp・ip address ipcp・ip tcp adjust-mss auto・no shutdown）→ `ip route default GigaEthernet0.1`。`show ip address GigaEthernet0.1`・`show ip route`
4. **NAPT とフィルター**：`ip access-list wan-in` の 4 行（deny 3 行と permit 1 行）→ GigaEthernet0.1 に `ip napt enable`・`ip napt static`（udp 500・50）・`ip filter wan-in 1 in`。PC から 198.51.100.130 に ping、`show ip napt translation`
5. **DNS**：`proxy-dns ip enable`・`proxy-dns interface GigaEthernet0.1 priority 100`。PC で `nslookup www.example.jp`
6. **IPsec**：`ike proposal`・`ike policy`・`ike keepalive` → `ipsec autokey-proposal`・`ip access-list sec-list`・`ipsec autokey-map` → `interface Tunnel0.0`（tunnel mode ipsec・ip unnumbered GigaEthernet2.0・ip tcp adjust-mss auto・ipsec policy tunnel ipsec-pol out・no shutdown）→ `ip route 10.230.0.0/16 Tunnel0.0`。`show ike sa`・`show ipsec sa`、PC から 10.230.10.10、HQ-RTR で `show crypto isakmp sa`
7. **保存**：config モードで `write memory` → `show startup-config`

### つまずきやすい点

- `Router#` のままでは設定できない。`configure` を忘れない。`write memory` も config モードで入れる
- 工場出荷ではインタフェースが shutdown。GigaEthernet2.0・0.0・0.1・Tunnel0.0 のどれも `no shutdown` が要る。**PPPoE の 0.1 だけ no shutdown しても、親の 0.0 が shutdown ならつながらない**
- `ip dhcp enable`（全体）と `ip dhcp binding lan`（インタフェース）の両方が要る。片方だけでは PC にアドレスが出ない
- フィルターは「どれにも一致しなければ捨てる」。deny だけ書いて permit を忘れると、何も通らない
- NAPT を入れたインタフェースで IPsec をするときは、`ip napt static … udp 500` と `ip napt static … 50` を忘れない
- `ike proposal` の `group` を省くと 768-bit になる。相手（Cisco のグループ 14）と合わない
- 入れたとたんに動くので、うまくいったあと write memory を忘れやすい。reload で消える

### 考えてみよう

答えは「解答例」タブのお題 232 の最後にあります。

1. フィルター wan-in の最後の `permit ip src any dest any` を消すと、どうなりますか。インターネットと本社への VPN の両方について考えてください。
2. 本社の HQ-RTR から来た IKE（198.51.100.2 → 203.0.113.34 の UDP 500）は、IX の中でどの順番で何を通って、IX 自身に届きますか（NAPT とフィルターの順番から考えます）。
3. Cisco では、トンネルを守る設定は `tunnel protection ipsec profile` でした。IX で、それにあたるのはどの行ですか。
4. PC の DNS サーバーは 192.168.232.1（IX）です。プロバイダーの DNS が変わったとき、PC や IX の設定を変える必要はありますか。

### 変更課題

本社の担当から「本社に新しいネットワーク 10.231.0.0/16 ができた。名古屋からも使えるようにしてほしい」と依頼がありました。HQ-RTR には、代わりに Loopback10（10.231.0.1 255.255.0.0）を作って試します（HQ-RTR の Tunnel2 の先は名古屋の 192.168.232.0/24 だけなので、本社側の設定はこれだけです）。

- まず、いまの名古屋から 10.231.0.1 への tracert を見る。どこへ出ていっているか（社内あての通信がプロバイダーに漏れていないか）
- 経路がまちがっていても社内あての通信（10.0.0.0/8・172.16.0.0/12・192.168.0.0/16）がプロバイダーに出ていかないように、GigaEthernet0.1 の送信（out）にフィルター wan-out を付ける（最後に permit を忘れない）
- そのうえで、10.231.0.0/16 を Tunnel0.0 に向ける経路を足して write memory する
- 確かめ方：NAGOYA-PC1 から 10.231.0.1 と 10.230.10.10 に届き、198.51.100.130 にも届く

### 確かめる項目

確かめる項目は「試験項目一覧\_NEC IX.xlsx」の「お題 232」シートにあります。

## お題 233 障害対応 NEC IX

お題 232 を終えた名古屋営業所に起きた障害です。テンプレートは「お題 233-N …（障害あり）」です。申告だけを手がかりに、原因を見つけて直し、直したあとに write memory してください。障害対応の進め方と報告書のひな形は はじめに タブにあります。

IX では、`show ip address`（インタフェースと PPPoE）・`show pppoe status`・`show ike sa`・`show ipsec sa`・`show ip route`・`show ip napt translation`・`show logging`・`show running-config` が大きな手がかりになります。本社側は HQ-RTR の `show crypto isakmp sa`・`show crypto isakmp policy`・`show crypto session` です。

### 233-1 名古屋営業所がインターネットにも本社にもつながらない

> 申告（名古屋営業所）：けさから、インターネットも本社のサーバーも使えない。前任者のメモ：「きのうの夜、回線の工事があったので、工事の前に WAN 側（GigaEthernet0.0 と GigaEthernet0.1）を shutdown し、工事が終わってから no shutdown した。write memory もした」。

ヒント：show ip address GigaEthernet0.1 で PPPoE は up か。show running-config で、WAN 側の 2 つのインタフェースをくらべる。

### 233-2 名古屋営業所から本社のサーバーに届かない（インターネットは見える）

> 申告（本社の担当）：暗号を強くするため、名古屋の IX の ike proposal を AES-256・SHA-256 で作り直してもらった。本社の HQ-RTR は前から AES-256・SHA-256・グループ 14 で待っている。そのあとから、名古屋の PC が本社の HQ-SRV（10.230.10.10）に届かない。インターネットのサイトは見える。

ヒント：show ike sa の State と、show logging の通知（notification）。ike proposal に書いていない値は、何になるか。

### 233-3 名古屋営業所から本社のサーバーに届かない（インターネットは見える）

> 申告（名古屋営業所）：本社の HQ-SRV（10.230.10.10）が開けない。インターネットは見える。前任者のメモ：「セキュリティの点検で『外から入れる穴はふさぐように』と言われたので、GigaEthernet0.1 の ip napt static を消した。write memory もした」。

ヒント：show ike sa の State と Responder's cookie。233-2 とはログがどうちがうか。本社からの IKE の返事は、IX の中で何に引っかかるか（NAPT とフィルターの順番）。

### 233-4 新しい PC がネットワークにつながらない

> 申告（名古屋営業所）：新しく入れた NAGOYA-PC2 が、インターネットにも本社にもつながらない。前からある NAGOYA-PC1 は使える。前任者のメモ：「LAN 側の説明（description）を直すついでに、GigaEthernet2.0 の設定を入れ直した」。

ヒント：PC2 の ipconfig /all のアドレス。PC1 はなぜ使えているのか（前にもらったリース）。IX の DHCP に要る 3 つ（ip dhcp enable・ip dhcp profile・ip dhcp binding）はそろっているか。

### 233-5 インターネットだけ見えない（本社は見える）

> 申告（名古屋営業所）：インターネットのサイト（www.example.jp）が開けない。名前（nslookup）は引ける。本社の HQ-SRV は開ける。前任者のメモ：「NAPT は WAN のポートに入れるものなので、ip napt enable を GigaEthernet0.0 に入れ直した」。

ヒント：名前は IX（プロキシ DNS）が引くので、IX 自身はインターネットに出られている。PC の通信はどのアドレスで出ていくか（show ip napt translation）。PPPoE の通信は 0.0 と 0.1 のどちらを通るか。

### 直したあとの確認

申告ごとの確認（5 件）は「試験項目一覧\_NEC IX.xlsx」の「お題 233」シートにあります。
