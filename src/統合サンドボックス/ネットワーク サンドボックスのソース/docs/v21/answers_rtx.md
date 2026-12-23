## 解答例 お題 230 ヤマハ RTX830 で営業所をつなぐ

出力はシミュレーターのものです（日時・MAC アドレス・カウンターはラボ用の値で、開くたびに少し変わります）。長い出力は（略）で省いています。RTX のコマンドは、行の先頭の空白があってもなくても同じです（show config に合わせて字下げしています）。

### 1. いま（工場出荷）

OSAKA-RTX のコンソールで Enter を押すと Password: が出ます。工場出荷ではパスワードがないので、そのまま Enter でログインします。`>` は一般ユーザーで、設定はできません。

```
> show config
# RTX830 Rev.15.02.29 (Mon Mar 13 13:54:41 2023)
# MAC Address : ac:44:f2:47:1a:43, ac:44:f2:47:1a:44
# Memory 256Mbytes, 2LAN
# main:  RTX830 ver=00 serial=M5B010211 MAC-Address=ac:44:f2:47:1a:43 MAC-Address=ac:44:f2:47:1a:44
# Reporting Date: Dec 23 18:57:05 2026
ip lan1 address 192.168.100.1/24
telnetd host lan
dhcp service server
dhcp server rfc2131 compliant except remain-silent
dhcp scope 1 192.168.100.2-192.168.100.191/24
dashboard accumulate traffic on
> ip lan1 address 192.168.230.1/24
エラー: このコマンドは管理レベルでのみ使用できます
```

### 2. LAN と DHCP

```
> administrator
Password:
# ip lan1 address 192.168.230.1/24
# dhcp scope 1 192.168.230.2-192.168.230.191/24
```

入れたとたんに LAN1 のアドレスが変わります（コンソールではなく telnet で入っていたら、ここで切れます）。PC は古いアドレス（192.168.100.2）のままなので、もらいなおします。

```
C:\>ipconfig /renew

   IP Address......................: 192.168.230.2
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 192.168.230.1
   DNS Server......................: 192.168.230.1
```

pp の設定は、相手を選ぶ前には入りません。

```
# pppoe use lan2
エラー: このコマンドは相手を選択してから実行してください
```

### 3. PPPoE

```
# pp select 1
pp1# description pp ISP
pp1# pp keepalive interval 30 retry-interval=30 count=12
pp1# pp always-on on
pp1# pppoe use lan2
pp1# pppoe auto disconnect off
pp1# pp auth accept pap chap
pp1# pp auth myname osaka230@isp.example Pppoe-Osaka230
pp1# ppp lcp mru on 1454
pp1# ppp ipcp ipaddress on
pp1# ppp ipcp msext on
pp1# ppp ccp type none
pp1# ip pp secure filter in 200003 200020 200021 200022 200023 200024 200025 200030 200032 200100 200101
pp1# ip pp secure filter out 200013 200020 200021 200022 200023 200024 200025 200026 200027 200099 dynamic 200080 200081 200082 200083 200084 200085 200098 200099
pp1# ip pp nat descriptor 1000
pp1# pp enable 1
pp1# pp select none
# ip route default gateway pp 1
# show status pp 1
PP[01]:
説明: ISP
PPPoEセッションは接続されています
接続相手:
通信時間: 0秒
受信: 12 パケット [4944 オクテット]  負荷: 0.0%
送信: 13 パケット [4134 オクテット]  負荷: 0.0%
PPPオプション
    LCP Local: Magic-Number MRU, Remote: CHAP Magic-Number MRU
    IPCP Local: IP-Address Primary-DNS(198.51.100.53), Remote: IP-Address
    PP IP Address Local: 203.0.113.30, Remote: 203.0.113.29
    CCP: None
# show ip route
宛先ネットワーク    ゲートウェイ     インタフェース  種別  付加情報
default              -                    PP[01]    static
192.168.230.0/24     192.168.230.1          LAN1  implicit
```

- LCP の Remote に CHAP：プロバイダー（BAS）が CHAP で認証を求め、pp auth accept の chap で応じた
- IPCP の Primary-DNS：ppp ipcp msext on で DNS のアドレスももらった（dns server pp 1 で使う）
- PP IP Address：IPCP でもらったアドレス（Local）と、相手（BAS）のアドレス（Remote）

この時点では PC からインターネットに届きません。in の並びに書いた番号のフィルター（200003 など）がまだないので、戻りの通信がどれにも一致せず捨てられます。IP マスカレードもまだありません。

### 4. IP フィルターと IP マスカレード

```
# ip filter 200000 reject 10.0.0.0/8 * * * *
# ip filter 200001 reject 172.16.0.0/12 * * * *
# ip filter 200002 reject 192.168.0.0/16 * * * *
# ip filter 200003 reject 192.168.230.0/24 * * * *
# ip filter 200010 reject * 10.0.0.0/8 * * *
# ip filter 200011 reject * 172.16.0.0/12 * * *
# ip filter 200012 reject * 192.168.0.0/16 * * *
# ip filter 200013 reject * 192.168.230.0/24 * * *
# ip filter 200020 reject * * udp,tcp 135 *
# ip filter 200021 reject * * udp,tcp * 135
# ip filter 200022 reject * * udp,tcp netbios_ns-netbios_ssn *
# ip filter 200023 reject * * udp,tcp * netbios_ns-netbios_ssn
# ip filter 200024 reject * * udp,tcp 445 *
# ip filter 200025 reject * * udp,tcp * 445
# ip filter 200026 restrict * * tcpfin * www,21,nntp
# ip filter 200027 restrict * * tcprst * www,21,nntp
# ip filter 200030 pass * 192.168.230.0/24 icmp * *
# ip filter 200031 pass * 192.168.230.0/24 established * *
# ip filter 200032 pass * 192.168.230.0/24 tcp * ident
# ip filter 200033 pass * 192.168.230.0/24 tcp ftpdata *
# ip filter 200034 pass * 192.168.230.0/24 tcp,udp domain *
# ip filter 200035 pass * 192.168.230.0/24 udp domain *
# ip filter 200036 pass * 192.168.230.0/24 udp * ntp
# ip filter 200037 pass * 192.168.230.0/24 udp ntp *
# ip filter 200099 pass * * * * *
# ip filter 200100 pass * 192.168.230.1 udp * 500
# ip filter 200101 pass * 192.168.230.1 esp * *
# ip filter dynamic 200080 * * ftp
# ip filter dynamic 200081 * * domain
# ip filter dynamic 200082 * * www
# ip filter dynamic 200083 * * smtp
# ip filter dynamic 200084 * * pop3
# ip filter dynamic 200085 * * submission
# ip filter dynamic 200098 * * tcp
# ip filter dynamic 200099 * * udp
# nat descriptor type 1000 masquerade
# nat descriptor masquerade static 1000 1 192.168.230.1 udp 500
# nat descriptor masquerade static 1000 2 192.168.230.1 esp
```

PC1 から ping と Web を試したあとの IP マスカレードの表です。static の 2 行（IPsec 用）と、PC1 の通信の dynamic の行があります。

```
# show nat descriptor address
NAT/IPマスカレード 動作タイプ : 2
参照NATディスクリプタ : 1000, 適用インタフェース : PP[01](1)
Masqueradeテーブル
    外側アドレス: ipcp/203.0.113.30
    ポート範囲: 60000-64095, 49152-59999, 44096-49151   4 セッション
    プロトコル      内側アドレス                  宛先   マスカレード    種別
    UDP      192.168.230.1.500                      *.*         500  static
    ESP      192.168.230.1                          *.*           *  static
    ICMP     192.168.230.2.3           198.51.100.130.3       62620  dynamic
    TCP      192.168.230.2.49159      198.51.100.130.80       64082  dynamic
---------------------
有効なNATディスクリプタテーブルが1個ありました
```

外（INET-WEB）から RTX の PP のアドレスに ping しても届きません。ICMP の静的 IP マスカレードはなく、変換表にない外からの通信は捨てられます。

```
[root@inet-web ~]# ping -c 2 203.0.113.30
PING 203.0.113.30 (203.0.113.30) 56(84) bytes of data.

--- 203.0.113.30 ping statistics ---
2 packets transmitted, 0 received, 100% packet loss, time 1003ms
```

### 5. DNS

```
# dns host lan1
# dns server pp 1
# dns private address spoof on
# ping -c 3 www.example.jp
198.51.100.130から受信: シーケンス番号=0 ttl=127 時間=3.757ミリ秒
198.51.100.130から受信: シーケンス番号=1 ttl=127 時間=3.938ミリ秒
198.51.100.130から受信: シーケンス番号=2 ttl=127 時間=4.399ミリ秒

3個のパケットを送信し、3個のパケットを受信しました。0.0%パケットロス
往復遅延 最低/平均/最大 = 3.757/4.031/4.399 ミリ秒
```

PC は RTX（192.168.230.1）に聞き、RTX がプロバイダーの DNS（IPCP でもらった 198.51.100.53）に聞きます。

```
C:\>nslookup www.example.jp
Server:  [192.168.230.1]
Address:  192.168.230.1

Name:    www.example.jp
Address:  198.51.100.130
```

### 6. IPsec

```
# tunnel select 1
tunnel1# description tunnel HQ
tunnel1# ipsec tunnel 1
tunnel1# ipsec sa policy 1 1 esp aes-cbc sha-hmac
tunnel1# ipsec ike encryption 1 aes-cbc
tunnel1# ipsec ike group 1 modp2048
tunnel1# ipsec ike hash 1 sha
tunnel1# ipsec ike keepalive use 1 on
tunnel1# ipsec ike local address 1 192.168.230.1
tunnel1# ipsec ike pre-shared-key 1 text Osaka-Vpn-2026
tunnel1# ipsec ike remote address 1 198.51.100.2
tunnel1# ip tunnel tcp mss limit auto
tunnel1# tunnel enable 1
tunnel1# tunnel select none
# ipsec auto refresh on
# ip route 10.230.0.0/16 gateway tunnel 1
# show ipsec sa
Total: isakmp:1 send:1 recv:1

sa   sgw isakmp connection   dir  life[s] remote-id
-----------------------------------------------------------------------------
1     1    -    isakmp       -    28797   198.51.100.2
2     1    1    tun[001]esp  send 28799   198.51.100.2
3     1    1    tun[001]esp  recv 28799   198.51.100.2
# show status tunnel 1
TUNNEL[1]:
説明: HQ
  インタフェースの種類: IPsec
  トンネルインタフェースは接続されています
（略）
# show log
（略）
2026/12/23 18:57:08: [IKE] initiate ISAKMP phase to 198.51.100.2 (local address 192.168.230.1)
2026/12/23 18:57:08: [IKE] add ISAKMP SA[1] (gateway[1])
2026/12/23 18:57:08: [IKE] setup IPsec SAs (gateway[1], ISAKMP SA[1])
2026/12/23 18:57:08: [IKE] add IPsec SA[2]
2026/12/23 18:57:08: [IKE] add IPsec SA[3]
2026/12/23 18:57:08: IP Tunnel[1] Up
```

- isakmp が 1 つ（IKE のフェーズ 1）、send と recv が 1 つずつ（ESP は行きと帰りで別の SA）
- ipsec ike の行は、どこで入れてもかまいません（ゲートウェイの番号 1 で決まる）。show config では tunnel select 1 の中に字下げして出ます

PC1 から本社の HQ-SRV に届きます。tracert の 2 番目は HQ-RTR の Tunnel1（172.16.230.1）です。

```
C:\>tracert 10.230.10.10

Tracing route to 10.230.10.10 over a maximum of 30 hops:

  1   0 ms      0 ms      1 ms      192.168.230.1
  2   0 ms      0 ms      1 ms      172.16.230.1
  3   0 ms      0 ms      1 ms      10.230.10.10

Trace complete.
```

本社側（Cisco）も QM_IDLE（フェーズ 1 ができてフェーズ 2 を使っている）です。

```
HQ-RTR#show crypto isakmp sa
IPv4 Crypto ISAKMP SA
dst             src             state          conn-id status
203.0.113.30    198.51.100.2    QM_IDLE           1001 ACTIVE

HQ-RTR#show crypto session
Crypto session current status

Interface: Tunnel1
Session status: UP-ACTIVE
Peer: 203.0.113.30 port 500
（略）
HQ-RTR#ping 192.168.230.2 source GigabitEthernet0/1
（略）
Success rate is 100 percent (5/5), round-trip min/avg/max = 1/3/6 ms
```

### 7. 保存と再起動

```
# save
セーブ中... CONFIG0 終了
# restart
（再起動）
Password:
> administrator
Password:
# show environment
RTX830 BootROM Ver. 1.01
（略）
起動時刻: 2026/12/23 18:58:32 +09:00
現在の時刻: 2026/12/23 18:58:32 +09:00
起動からの経過時間: 0日 00:00:00
セキュリティクラス レベル: 1, FORGET: ON, TELNET: OFF
```

再起動しても show config は同じで、PPPoE も VPN もつながります。保存していない変更があるまま管理ユーザーを出ようとすると、聞かれます。

```
# description lan1 OSAKA-LAN
# quit
新しい設定を保存しますか? (Y/N)N
> administrator
Password:
不揮発性メモリに保存されていない設定変更があります
# quit save
セーブ中... CONFIG0 終了
```

### 完成した設定（show config）

```
ip route default gateway pp 1
ip route 10.230.0.0/16 gateway tunnel 1
ip lan1 address 192.168.230.1/24
pp select 1
 description pp ISP
 pp keepalive interval 30 retry-interval=30 count=12
 pp always-on on
 pppoe use lan2
 pppoe auto disconnect off
 pp auth accept pap chap
 pp auth myname osaka230@isp.example Pppoe-Osaka230
 ppp lcp mru on 1454
 ppp ipcp ipaddress on
 ppp ipcp msext on
 ppp ccp type none
 ip pp secure filter in 200003 200020 200021 200022 200023 200024 200025 200030 200032 200100 200101
 ip pp secure filter out 200013 200020 200021 200022 200023 200024 200025 200026 200027 200099 dynamic 200080 200081 200082 200083 200084 200085 200098 200099
 ip pp nat descriptor 1000
 pp enable 1
tunnel select 1
 description tunnel HQ
 ipsec tunnel 1
  ipsec sa policy 1 1 esp aes-cbc sha-hmac
  ipsec ike encryption 1 aes-cbc
  ipsec ike group 1 modp2048
  ipsec ike hash 1 sha
  ipsec ike keepalive use 1 on
  ipsec ike local address 1 192.168.230.1
  ipsec ike pre-shared-key 1 text Osaka-Vpn-2026
  ipsec ike remote address 1 198.51.100.2
 ip tunnel tcp mss limit auto
 tunnel enable 1
ip filter 200000 reject 10.0.0.0/8 * * * *
（略：4. の ip filter と ip filter dynamic）
nat descriptor type 1000 masquerade
nat descriptor masquerade static 1000 1 192.168.230.1 udp 500
nat descriptor masquerade static 1000 2 192.168.230.1 esp
ipsec auto refresh on
telnetd host lan
dhcp service server
dhcp server rfc2131 compliant except remain-silent
dhcp scope 1 192.168.230.2-192.168.230.191/24
dns host lan1
dns server pp 1
dns private address spoof on
dashboard accumulate traffic on
```

### 変更課題の解答例

いまは 10.231.0.0/16 の経路がないので、PC1 の通信は default（PP）でプロバイダーに出ていきます（社内あての通信が外に漏れている）。

```
C:\>tracert 10.231.0.1
  1   0 ms      0 ms      1 ms      192.168.230.1
  2   0 ms      0 ms      1 ms      203.0.113.29
  3   *         *         *         Request timed out.
（略）
```

PP の out の並びに 200010〜200012 を足します（並びは 1 行で全部書きなおす）。社内あての通信は RTX で止まり、プロバイダーには出ていきません。インターネットはそのままです。

```
# pp select 1
pp1# ip pp secure filter out 200010 200011 200012 200013 200020 200021 200022 200023 200024 200025 200026 200027 200099 dynamic 200080 200081 200082 200083 200084 200085 200098 200099
pp1# pp select none

C:\>tracert 10.231.0.1
  1   0 ms      0 ms      1 ms      192.168.230.1

Trace complete.
```

経路を足して保存します。

```
# ip route 10.231.0.0/16 gateway tunnel 1
# show ip route
宛先ネットワーク    ゲートウェイ     インタフェース  種別  付加情報
default              -                    PP[01]    static
10.230.0.0/16        -                 TUNNEL[1]    static
10.231.0.0/16        -                 TUNNEL[1]    static
192.168.230.0/24     192.168.230.1          LAN1  implicit
# save
セーブ中... CONFIG0 終了
```

### 考えてみよう（答え）

1. NAT の前（外側のアドレス）で見る機械なら、あて先は RTX の PP のアドレスになるので `pass * 203.0.113.30 udp * 500` のように書きます。RTX は受信のフィルターを NAT のあとで見るので、内側のアドレス（192.168.230.1）で書きます。PP のアドレスが変わる契約（動的なアドレス）でもフィルターを書きなおさなくてよい、という利点があります
2. out の並びのどれにも一致しなくなるので、外への通信は全部捨てられます。動的フィルターは「静的フィルターで通したもの」の戻りを通すしくみで、動的フィルターだけでは外に出られません
3. in の並びの 200030（`pass * 192.168.230.0/24 icmp * *`）です。標準の動的フィルターには ICMP がないので、ping の戻り（echo reply）は静的フィルターで通しています
4. LAN2 で受信 → PP のあて先が 203.0.113.30 の UDP 500 → 静的 IP マスカレード（1000 の 1 番）で 192.168.230.1 に変わる → in の並びを見る（200100 に一致して通す）→ RTX 自身（LAN1 のアドレス）あてなので IKE として受ける。どれか 1 つでも欠けると届きません

## 解答例 お題 231 障害対応 ヤマハ RTX

### 231-1 大阪営業所がインターネットにも本社にもつながらない

```
> show status pp 1
PP[01]:
説明: ISP
PPPoEセッションは接続されていません
直前のPPPoEセッションの状態:
接続相手:
開始: 2026/12/23 19:03:33  終了: 2026/12/23 19:03:34
通信時間: 1秒
切断理由: PPP: 認証失敗
受信: 6 パケット [212 オクテット]
送信: 7 パケット [260 オクテット]
> show log
2026/12/23 19:03:33: PPPOE[01] Disconnected, cause [PPP: Authentication failed]
> show config
（略）
 pp auth myname osaka230@isp.example Pppoe-0saka230
```

原因：パスワードの「Osaka」の O が、数字の 0 になっている。書類と 1 文字ずつくらべると見つかります（字の形が似ている O と 0、l と 1 などは、入れなおすのがいちばん早い）。PPPoE がつながらないので、インターネットも、その上の VPN も使えません。

```
# pp select 1
pp1# pp auth myname osaka230@isp.example Pppoe-Osaka230
pp1# pp select none
# show status pp 1
PP[01]:
説明: ISP
PPPoEセッションは接続されています
（略）
# save
セーブ中... CONFIG0 終了
```

報告のポイント：PPPoE の認証失敗（切断理由 PPP: 認証失敗）。前日のパスワードの入れなおしで 1 文字ちがっていた。入れなおして接続、インターネット・本社とも確認、save 済み。

### 231-2 大阪営業所から本社のサーバーに届かない（インターネットは見える）

RTX ではトンネルがつながっておらず、IKE を始めては失敗しています。RTX のログだけでは理由がわかりません。

```
> show ipsec sa
Total: isakmp:0 send:0 recv:0
（略）
> show status tunnel 1
TUNNEL[1]:
説明: HQ
  インタフェースの種類: IPsec
  トンネルインタフェースは接続されていません
> show log
（略）
2026/12/23 19:06:12: [IKE] initiate ISAKMP phase to 198.51.100.2 (local address 192.168.230.1)
```

本社側では、フェーズ 1 が MM_KEY_EXCH（鍵の交換のところ）で止まり、%CRYPTO-4-IKMP_BAD_MESSAGE が出ています。事前共有鍵がちがうと、相手のメッセージを正しく読めないので、このログになります。

```
HQ-RTR#show crypto isakmp sa
IPv4 Crypto ISAKMP SA
dst             src             state          conn-id status
203.0.113.30    198.51.100.2    MM_KEY_EXCH          0 ACTIVE

HQ-RTR#show logging | include CRYPTO
*Dec 23 10:06:12.374: %CRYPTO-4-IKMP_BAD_MESSAGE: IKE message from 203.0.113.30 failed its sanity check or is malformed
```

RTX の show config では、鍵が古いまま（Osaka-Vpn-2025）でした。

```
# ipsec ike pre-shared-key 1 text Osaka-Vpn-2026
# show ipsec sa
Total: isakmp:1 send:1 recv:1
（略）
# save
セーブ中... CONFIG0 終了
```

報告のポイント：事前共有鍵の更新が大阪側で行われていなかった（本社側のログ IKMP_BAD_MESSAGE、MM_KEY_EXCH）。新しい鍵を入れてトンネル接続、save 済み。両側を同じ時間帯に変える手順にする。

### 231-3 VPN はつながっているのに、本社のサーバーに届かない

```
> show ipsec sa
Total: isakmp:1 send:1 recv:1
（略）
> show ip route
宛先ネットワーク    ゲートウェイ     インタフェース  種別  付加情報
default              -                    PP[01]    static
192.168.230.0/24     192.168.230.1          LAN1  implicit
```

トンネルはつながっていますが、10.230.0.0/16 をトンネルに向ける経路がありません。PC の通信は default（PP）でプロバイダーに出ていきます。

```
C:\>tracert 10.230.10.10
  1   0 ms      0 ms      1 ms      192.168.230.1
  2   0 ms      0 ms      1 ms      203.0.113.29
  3   *         *         *         Request timed out.
（略）
```

```
# ip route 10.230.0.0/16 gateway tunnel 1
# show ip route
宛先ネットワーク    ゲートウェイ     インタフェース  種別  付加情報
default              -                    PP[01]    static
10.230.0.0/16        -                 TUNNEL[1]    static
192.168.230.0/24     192.168.230.1          LAN1  implicit
# save
```

報告のポイント：経路の整理で本社への経路（ip route 10.230.0.0/16 gateway tunnel 1）が消えていた。トンネルはつながっていたので、本社側から見ると正常に見えた。経路をもどして save。社内あての通信が外に漏れないように、out の並びに 200010〜200012 を足すことも提案する（お題 230 の変更課題）。

### 231-4 新しい PC で Web サイトの名前が引けない

PC2 の DNS は RTX（192.168.230.1）。IP では届くのに名前が引けないので、RTX の DNS のところを見ます。

```
C:\>nslookup www.example.jp
Server:  [192.168.230.1]
Address:  192.168.230.1

*** [192.168.230.1] can't find www.example.jp: No response from server
```

RTX 自身も名前を引けません。PP の IPCP の行に Primary-DNS がなく、DNS をもらっていません（dns server pp 1 は「PP でもらった DNS を使う」なので、使う DNS がない）。

```
> ping -c 3 www.example.jp
エラー: ドメイン名がみつかりません
> show status pp 1
（略）
    IPCP Local: IP-Address, Remote: IP-Address
（略）
> show config
（略）
 ppp ipcp msext off
```

msext を on にしても、いまの PPP のつながりの DNS は変わりません（IPCP はつなぐときに決まる）。つなぎなおします。

```
# pp select 1
pp1# ppp ipcp msext on
pp1# pp select none
# show status pp 1
（略）
    IPCP Local: IP-Address, Remote: IP-Address
（略）
# disconnect 1
% （シミュレータ）いったん切りました。pp always-on on なので、すぐにつなぎ直しています
# show status pp 1
（略）
    IPCP Local: IP-Address Primary-DNS(198.51.100.53), Remote: IP-Address
（略）
# ping -c 3 www.example.jp
198.51.100.130から受信: シーケンス番号=0 ttl=127 時間=3.757ミリ秒
（略）
# save
```

報告のポイント：PPP の設定の見直しで ppp ipcp msext が off になり、プロバイダーの DNS をもらえていなかった（前からいた PC1 も、DNS のキャッシュが切れると同じになる）。on にしてつなぎなおし、save。つなぎなおすと数秒インターネットと VPN が切れるので、業務の時間をさけて行う。

### 231-5 停電のあとから本社とつながらない

けさ再起動しています。

```
> show environment
（略）
起動時刻: 2026/12/23 16:47:17 +09:00
現在の時刻: 2026/12/23 19:04:17 +09:00
起動からの経過時間: 0日 02:17:00
> show config
（略）
nat descriptor type 1000 masquerade
ipsec auto refresh on
（略）
> show nat descriptor address
（略）
    プロトコル      内側アドレス                  宛先   マスカレード    種別
---------------------
有効なNATディスクリプタテーブルが1個ありました
> show ipsec sa
Total: isakmp:0 send:0 recv:0
```

静的 IP マスカレード（UDP 500・ESP）がありません。前任者はきのう入れて確かめましたが、save しなかったので、停電の再起動で消えました。本社からの IKE（203.0.113.30 の UDP 500）は、IP マスカレードの変換表にないので RTX で捨てられます。本社側は相手から返事がないので MM_NO_STATE のままです（231-2 の MM_KEY_EXCH とのちがい）。

```
HQ-RTR#show crypto isakmp sa
dst             src             state          conn-id status
203.0.113.30    198.51.100.2    MM_NO_STATE          0 ACTIVE
```

```
# nat descriptor masquerade static 1000 1 192.168.230.1 udp 500
# nat descriptor masquerade static 1000 2 192.168.230.1 esp
# show ipsec sa
Total: isakmp:1 send:1 recv:1
（略）
# save
セーブ中... CONFIG0 終了
```

報告のポイント：きのうの VPN の設定変更が save されておらず、停電後の再起動で消えた。静的 IP マスカレードを入れなおして接続、save 済み。作業の手順書の最後に「save → show config で確認」を入れる。
