# ヤマハ RTX830 で営業所をつなぐ

ヤマハの RTX は、中小の会社や拠点のルーターとしてよく使われています。インターフェースにアドレスを付ける・経路を書く・NAT・アクセスリスト・IPsec という考え方は Cisco と同じですが、コマンドの形と、設定が動きだすタイミングがちがいます。このお題では、まず Cisco との対応をつかんでから、営業所の RTX830 を工場出荷の状態から設定して、インターネット（PPPoE）と本社への VPN（IPsec）をつなぎます。構築のお題 230、障害対応のお題 231（231-1〜231-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_ヤマハRTX.xlsx」（Excel、お題ごとのシート）にまとめています。設定を決めるときは「RTX830 設定シート.xlsx」（書きこみ用。シートは 使い方・アドレスと回線・IP フィルター・NAT と IPsec・作業の手順）を使います。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 230 ヤマハ RTX830 で営業所をつなぐ | 工場出荷のままの RTX830 に、LAN と DHCP・PPPoE・IP フィルター・IP マスカレード・DNS・本社（Cisco）への IPsec を入れて、save する | ヤマハ RTX830（Rev.15.02）、pp select、pppoe use、ip filter・ip filter dynamic、nat descriptor、tunnel select・ipsec ike、Cisco ISR の VTI | ★★ | 2.5 時間 |
| 231 障害対応 ヤマハ RTX | お題 230 を終えた営業所に起きた 5 つの障害 | PPPoE の認証、事前共有鍵、トンネルへの経路、IPCP の DNS、save 忘れ | ★★ | 2 時間 |

## RTX の基本（Cisco とのちがい）

### 設定は入れたとたんに動く

- `configure terminal` のような設定モードはありません。`administrator` で管理ユーザー（プロンプト `#`）になれば、そのまま設定コマンドを入れられます。一般ユーザー（`>`）は show と ping だけです
- コマンドは入れたとたんに動きます（Cisco の running-config と同じ）。`save` で不揮発性メモリに書きます（Cisco の `copy running-config startup-config`）。**save しないと、再起動（restart・停電）で消えます**
- 管理ユーザーから出るとき（`quit`）、保存していない変更があると「新しい設定を保存しますか? (Y/N)」と聞かれます。`quit save` は保存して出ます
- PPPoE の相手や VPN のトンネルの設定は、先に「どれを設定するか」を選びます（`pp select 1`・`tunnel select 1`）。プロンプトが `pp1#`・`tunnel1#` に変わります。戻るときは `pp select none`
- 設定を消すときは `no` を前に付けます（`no ip route 10.230.0.0/16`）。同じ設定をもう一度入れると、上書きされます
- 設定の確認は `show config`（Cisco の show running-config）。一般ユーザーでも見られます

### Cisco との対応

| したいこと | Cisco（IOS） | ヤマハ RTX |
| --- | --- | --- |
| 管理者になる | enable | administrator |
| 設定を入れる | configure terminal のあとで入れる | `#` のまま入れる（すぐ動く） |
| 保存 | copy running-config startup-config | save |
| 設定を見る | show running-config | show config |
| 再起動 | reload | restart |
| ログ | show logging | show log |
| LAN のアドレス | interface Gi0/1 → ip address 192.168.230.1 255.255.255.0 | ip lan1 address 192.168.230.1/24 |
| 経路 | ip route 0.0.0.0 0.0.0.0 次のホップ | ip route default gateway pp 1 |
| PPPoE | interface Dialer1・pppoe-client | pp select 1 → pppoe use lan2 → pp auth myname ID パスワード → pp enable 1 |
| アクセスリスト | access-list・ip access-group | ip filter 番号 …（1 行ずつ番号）→ ip pp secure filter in／out 番号の並び |
| 戻りの通信だけ通す | ZBF の inspect・reflexive ACL | ip filter dynamic（動的フィルター） |
| NAT（PAT） | ip nat inside source list … overload | nat descriptor type 1000 masquerade → ip pp nat descriptor 1000 |
| 静的 NAT | ip nat inside source static … | nat descriptor masquerade static 1000 番号 内側のアドレス プロトコル ポート |
| IKE（フェーズ 1） | crypto isakmp policy・crypto isakmp key | ipsec ike encryption・group・hash・pre-shared-key・remote address |
| ESP（フェーズ 2） | crypto ipsec transform-set | ipsec sa policy 1 1 esp aes-cbc sha-hmac |
| トンネル | interface Tunnel1（tunnel mode ipsec ipv4） | tunnel select 1 → ipsec tunnel 1 → tunnel enable 1 |
| DHCP サーバー | ip dhcp pool | dhcp service server・dhcp scope 1 範囲/長さ |
| DNS のリレー | ip dns server | dns host lan1・dns server pp 1 |

### IP フィルターの読み方

```
ip filter 番号 動作 送信元 あて先 プロトコル 送信元ポート あて先ポート
ip filter 200030 pass * 192.168.230.0/24 icmp * *
```

- 動作は pass（通す）・reject（捨てる）・restrict（回線がつながっているときだけ通す）。`*` は「なんでも」
- フィルターは番号で作っておき、インターフェースに「並び」で付けます（`ip pp secure filter in 200003 200020 … 200101`）。**並びの順に見て、最初に一致したもので決まります。どれにも一致しなければ捨てます**（Cisco の ACL の最後の暗黙の deny と同じ）
- 受信（in）は NAT のあとの内側のアドレスで、送信（out）は NAT の前の内側のアドレスで見ます。どちらも「内側のアドレス」で書けばよい、と覚えます
- 動的フィルター（`ip filter dynamic`）は、out の並びの `dynamic` のあとに書きます。out で通した通信の戻りを、in の並びを見ずに通します。標準の動的フィルターには ping（ICMP）がないので、ping の戻りは in の 200030（内側への ICMP を通す）で通します

ヤマハの設定例で使われている標準のフィルター（このお題の営業所の LAN は 192.168.230.0/24）：

| 番号 | 中身 | 何のため |
| --- | --- | --- |
| 200000〜200003 | 送信元がプライベートのアドレス・自分の LAN | 外からのなりすましを捨てる（in に 200003） |
| 200010〜200013 | あて先がプライベートのアドレス・自分の LAN | 社内あての通信が外に漏れないように（out に 200013） |
| 200020〜200025 | 135・NetBIOS（137〜139）・445 | Windows のファイル共有の通信を外と行き来させない |
| 200026・200027 | restrict tcpfin・tcprst | 回線を無駄につながないため（常時接続では通す） |
| 200030〜200037 | 内側への ICMP・established・ident・ftpdata・DNS・NTP | 戻りの通信の一部を通す（in に 200030・200032） |
| 200099 | pass * * * * * | ここまでで止めなかったものは外に出してよい（out の最後） |
| 200100・200101 | 192.168.230.1 への UDP 500・ESP | 本社からの IPsec（IKE と ESP）を通す（in） |
| dynamic 200080〜200099 | ftp・domain・www・smtp・pop3・submission・tcp・udp | 外へ出た通信の戻りを通す（out の dynamic） |

### IPsec と IP マスカレード

ヤマハの設定例では、IPsec の IKE と ESP を、PP のアドレスではなく LAN のアドレス（`ipsec ike local address 1 192.168.230.1`）で受けます。PP には IP マスカレードがかかっているので、外から来た UDP 500 と ESP を 192.168.230.1 に向ける静的 IP マスカレード（`nat descriptor masquerade static`）と、in の並びでそれを通すフィルター（200100・200101）が必要です。どれか 1 つでも欠けると、本社からの IKE が RTX に届かず、トンネルがつながりません（お題 231-5）。

> このラボの値：PPPoE の ID・パスワード、事前共有鍵、外のアドレス（198.51.100.0/24・203.0.113.0/24 はドキュメント用のアドレス）はラボ用の値です。シミュレーターの PPPoE は簡単にしたもので、ISP のルーターの Gi0/1 が BAS（プロバイダー側の PPPoE の相手）の役をします。LCP・認証・IPCP のやりとりの中身は作っておらず、「ID とパスワードが合えばつながり、IPCP でアドレスと DNS をもらう」だけです。RTX の表示は、ヤマハの資料と実機の出力例（show config・show status pp・show ipsec sa・show ip route・show nat descriptor address・show environment・ping・ログ）に合わせてあります。確かめられなかったところは（シミュレータ）の注記にしています。RTX の Web GUI は作っていません（コンソールで設定します）。

## お題 230 ヤマハ RTX830 で営業所をつなぐ

みなと商事は、大阪営業所をつくりました。営業所には、箱から出したばかりのヤマハ RTX830（工場出荷の設定）とスイッチ・PC 2 台があります。プロバイダーとは PPPoE の契約（固定のアドレス 1 つ）をしました。本社の HQ-RTR（Cisco）は、大阪との IPsec の設定をもう入れてあり、大阪がつながるのを待っています。テンプレートは「お題 230 ヤマハ RTX830 で営業所をつなぐ（PPPoE と本社への IPsec）」です。

### 機器と配線

| 機器 | 役割 | アドレス |
| --- | --- | --- |
| OSAKA-RTX | 大阪営業所のルーター（ヤマハ RTX830）。LAN1 が営業所の LAN、LAN2 がプロバイダー（PPPoE） | LAN1 192.168.230.1/24（いまは工場出荷の 192.168.100.1/24）、PP は IPCP で 203.0.113.30 |
| OSAKA-SW | 営業所のスイッチ（Catalyst 2960、設定なし） | - |
| OSAKA-PC1・OSAKA-PC2 | 営業所の PC（DHCP） | 192.168.230.2〜 |
| ISP | プロバイダー。Gi0/1 が PPPoE の相手（BAS） | BAS 203.0.113.29、本社側 198.51.100.1 |
| ISP-DNS | プロバイダーの DNS サーバー（IPCP で配る） | 198.51.100.53 |
| INET-WEB | インターネットの Web サイト（www.example.jp） | 198.51.100.130 |
| HQ-RTR | 本社のルーター（Cisco ISR）。大阪とは VTI（Tunnel1）で IPsec | 外 198.51.100.2、本社の LAN 10.230.10.1、Tunnel1 172.16.230.1 |
| HQ-SRV | 本社の社内サイト（Web サーバー） | 10.230.10.10 |

プロバイダーの書類：PPPoE の ID は osaka230@isp.example、パスワードは Pppoe-Osaka230（PAP・CHAP）、DNS は IPCP で配る。本社の担当からのメモ：相手は 198.51.100.2、事前共有鍵は Osaka-Vpn-2026、IKE は AES（128）・SHA-1・DH グループ 14（RTX では modp2048）、ESP は AES（128）・SHA-1、トンネルの中を通すのは本社 10.230.0.0/16 と大阪 192.168.230.0/24。HQ-RTR のパスワード（ラボ用の値）：enable secret は Minato#En4ble。

### 要件

- LAN1 を 192.168.230.1/24 にする。DHCP で 192.168.230.2〜192.168.230.191 を配る（ゲートウェイと DNS は RTX）
- PPPoE で常時接続する（LAN2、相手は pp 1）。MRU は 1454。IPCP で DNS ももらう。インターネットへの経路は pp 1
- IP フィルターはヤマハの標準の形（上の表）。PP の in と out に付ける
- インターネットに出るときは、PP のアドレスに IP マスカレードする（NAT ディスクリプター 1000）
- PC は RTX に DNS を聞き、RTX はプロバイダーの DNS（IPCP でもらったもの）に聞く
- 本社と IPsec（tunnel 1）でつなぐ。IKE は LAN1 のアドレスで受ける（静的 IP マスカレードとフィルター 200100・200101）。キープアライブを使い、SA は自動で作りなおす。本社 10.230.0.0/16 への経路はトンネル
- 最後に save して、restart しても設定が残ることを確かめる

### 進める順番

1. **いまを見る**：OSAKA-RTX のコンソールで Enter（パスワードはまだない）→ `show config`（工場出荷）。`ip lan1 address …` を `>` で入れるとエラーになる（管理ユーザーでない）
2. **LAN と DHCP**：`administrator` → `ip lan1 address 192.168.230.1/24`・`dhcp scope 1 192.168.230.2-192.168.230.191/24`。PC で `ipconfig /renew`
3. **PPPoE**：`pp select 1` → pppoe use lan2・pp auth accept pap chap・pp auth myname・ppp lcp mru on 1454・ppp ipcp ipaddress on・ppp ipcp msext on・フィルターの並び・ip pp nat descriptor 1000・pp enable 1 → `pp select none` → `ip route default gateway pp 1`。`show status pp 1`
4. **IP フィルターと IP マスカレード**：ip filter（標準の形と 200100・200101）・ip filter dynamic・nat descriptor type 1000 masquerade・静的 IP マスカレード 2 行。PC から 198.51.100.130 に ping、`show nat descriptor address`
5. **DNS**：dns host lan1・dns server pp 1・dns private address spoof on。PC で `nslookup www.example.jp`
6. **IPsec**：`tunnel select 1` → ipsec tunnel 1・ipsec sa policy・ipsec ike（encryption・group・hash・keepalive use・local address・pre-shared-key・remote address）・ip tunnel tcp mss limit auto・tunnel enable 1 → `tunnel select none` → ipsec auto refresh on・`ip route 10.230.0.0/16 gateway tunnel 1`。`show ipsec sa`・`show status tunnel 1`、PC から 10.230.10.10、HQ-RTR で `show crypto isakmp sa`
7. **保存**：`save` → `restart` → もう一度ログインして `show environment`（起動からの経過時間）・`show config`・PC から本社とインターネット

### つまずきやすい点

- `>`（一般ユーザー）のままでは設定できない。`administrator` を忘れない
- pp の設定（pppoe use・pp auth myname・ip pp …）は `pp select 1` のあとで入れる。選ばずに入れると「エラー: このコマンドは相手を選択してから実行してください」
- `pp enable 1` を忘れると PPPoE はつながらない（トンネルの tunnel enable 1 も同じ）
- フィルターの並び（ip pp secure filter in）に書いた番号のフィルターがまだないと、何も通らない（どれにも一致しない＝捨てる）
- `ipsec ike local address` を LAN1 にしたら、静的 IP マスカレード（UDP 500・ESP）と、in の並びの 200100・200101 の 3 つがそろって初めて本社からの IKE が届く
- RTX の ping は `-c 回数` を付ける（付けないと止めるまで続く）
- 入れたとたんに動くので、うまくいったあと save を忘れやすい。restart や停電で消える（お題 231-5）

### 考えてみよう

答えは「解答例」タブのお題 230 の最後にあります。

1. 受信の IP フィルターは、NAT のあとの内側のアドレスで見ます。もし NAT の前（外側の 203.0.113.30）で見る機械だったら、200100 はどう書けばよいでしょうか。
2. out の並びの最後の 200099（pass * * * * *）を消すと、どうなりますか。動的フィルターだけで外に出られるでしょうか。
3. PC から外への ping の戻りは、動的フィルターでは通りません。どのフィルターが通していますか。
4. 本社の HQ-RTR は大阪の 203.0.113.30 に IKE を送ります。RTX の中で、その IKE はどの順番で何を通って 192.168.230.1 に届きますか。

### 変更課題

本社の担当から「本社に新しいネットワーク 10.231.0.0/16 ができた。大阪からも使えるようにしてほしい」と依頼がありました。HQ-RTR には、代わりに Loopback10（10.231.0.1 255.255.0.0）を作って試します（HQ-RTR の Tunnel1 の先は大阪の 192.168.230.0/24 だけなので、本社側の設定はこれだけです）。

- まず、いまの大阪から 10.231.0.1 への ping と tracert を見る。どこへ出ていっているか（社内あての通信がプロバイダーに漏れていないか）
- 経路がまちがっていても社内あての通信（10.0.0.0/8・172.16.0.0/12・192.168.0.0/16）がプロバイダーに出ていかないように、PP の out の並びに 200010・200011・200012 を足す（並びは 1 行で全部書きなおす）
- そのうえで、10.231.0.0/16 をトンネルに向ける経路を足して save する
- 確かめ方：OSAKA-PC1 から 10.231.0.1 と 10.230.10.10 に届き、www.example.jp も見える

### 確かめる項目

確かめる項目は「試験項目一覧\_ヤマハRTX.xlsx」の「お題 230」シートにあります。

## お題 231 障害対応 ヤマハ RTX

お題 230 を終えた大阪営業所に起きた障害です。テンプレートは「お題 231-N …（障害あり）」です。申告だけを手がかりに、原因を見つけて直し、直したあとに save してください。障害対応の進め方と報告書のひな形は はじめに タブにあります。

RTX では、`show status pp 1`（PPPoE）・`show ipsec sa`・`show status tunnel 1`（VPN）・`show ip route`・`show nat descriptor address`・`show log`・`show environment`（起動時刻）が大きな手がかりになります。本社側は HQ-RTR の `show crypto isakmp sa`・`show crypto session`・`show logging` です。

### 231-1 大阪営業所がインターネットにも本社にもつながらない

> 申告（大阪営業所）：けさから、インターネットも本社のサーバーも使えない。きのうの夕方、前任者が「プロバイダーから届いた書類のとおりに、PPPoE のパスワードを入れ直した」と言っていた。プロバイダーの書類：ID osaka230@isp.example、パスワード Pppoe-Osaka230。

ヒント：show status pp 1 の「切断理由」。show config の pp auth myname を、書類と 1 文字ずつくらべる。

### 231-2 大阪営業所から本社のサーバーに届かない（インターネットは見える）

> 申告（本社の担当）：年に 1 回の作業で、きのう本社と大阪の VPN の事前共有鍵を新しくした（新しい鍵 Osaka-Vpn-2026）。本社の HQ-RTR は変えた。大阪の RTX も変えたと聞いている。けさから大阪の PC が本社の HQ-SRV（10.230.10.10）に届かない。インターネットのサイトは見える。

ヒント：RTX の show ipsec sa・show log。HQ-RTR の show crypto isakmp sa の state と show logging。片方のログだけでは原因がわからないことがある。

### 231-3 VPN はつながっているのに、本社のサーバーに届かない

> 申告（大阪営業所）：本社の HQ-SRV（10.230.10.10）が開けない。インターネットは見える。本社の担当：HQ-RTR から見ると、大阪との IPsec はつながっている（show crypto session で UP-ACTIVE）。前任者のメモ：「本社のネットワークが増えると聞いたので、OSAKA-RTX の経路を整理した」。

ヒント：トンネルがつながっていても、トンネルに入れる経路がなければ通信は入らない。PC の tracert で、通信がどこへ出ていくか。

### 231-4 新しい PC で Web サイトの名前が引けない

> 申告（大阪営業所）：新しく入れた OSAKA-PC2 で、www.example.jp が開けない。でも 198.51.100.130（www.example.jp の IP アドレス）を直接入れると開ける。本社の HQ-SRV も開ける。前任者のメモ：「先週、プロバイダーの変更の案内に合わせて、PPP の設定を見直した」。

ヒント：PC の DNS サーバーはどこか（ipconfig /all）。RTX 自身は名前を引けるか（ping -c 3 www.example.jp）。RTX は DNS をどこからもらう設定か（dns server pp 1）、もらえているか（show status pp 1 の IPCP の行）。IPCP は PPP がつながるときに決まる。

### 231-5 停電のあとから本社とつながらない

> 申告（大阪営業所）：けさ、ビルの電気工事で停電があった。そのあとから本社の HQ-SRV に届かない。インターネットは見える。前任者のメモ：「きのうの夕方、VPN の設定を足して、本社とつながるのを確かめてから帰った」。

ヒント：RTX はいつ起動したか（show environment）。いま動いている設定は、どの設定か。IPsec を LAN1 のアドレスで受けるのに必要な 3 つ（ipsec ike local address・静的 IP マスカレード・フィルター）はそろっているか。HQ-RTR の show crypto isakmp sa の state は 231-2 とどうちがうか。

### 直したあとの確認

申告ごとの確認（5 件）は「試験項目一覧\_ヤマハRTX.xlsx」の「お題 231」シートにあります。
