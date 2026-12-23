## 解答例 お題 242 支店のインターネットを Cisco Secure Access 経由にする（SASE）

出力はシミュレーターのものです（時刻・カウンターはラボ用の値です）。Secure Access の操作は、SSE をクリックして右に出る「Secure Access のダッシュボード」で行います。BR-RT の設定は、`enable` → `configure terminal` のあとに入れ、最後に `end` です。

### 1. いま

PC01：`Resolve-DnsName casino.example` は 192.0.2.81、`Invoke-WebRequest http://casino.example` は StatusCode 200（開ける）。PC01 の DNS は Secure Access のリゾルバー（208.67.222.222）ですが、支店はトンネルの外（BR-RT の NAT 203.0.113.2）から聞いているので、ルールは当たりません（まだルールもありません）。

### 2. ネットワーク トンネル グループ

SSE の Network Tunnel Groups：名前「BR-OSAKA」、パスフレーズ「Lab2026SseTunnelKey01」、ルーティングの IP 範囲「10.20.10.0/24」→［追加］。「トンネル ID は br-osaka@8195165-622405748-sse.cisco.com、データセンターの IP は 198.18.10.10」と出ます。IP 範囲に 10.20.10.1/24 を入れると「ネットワークのアドレスで入れます（10.20.10.1/24 → 10.20.10.0/24）」です。

### 3. BR-RT のトンネル

```
crypto ikev2 proposal sse-prop
 encryption aes-gcm-256
 prf sha256
 group 19 20
crypto ikev2 policy sse
 match address local 203.0.113.2
 proposal sse-prop
crypto ikev2 keyring sse-kr
 peer sse
  address 198.18.10.10
  pre-shared-key Lab2026SseTunnelKey01
crypto ikev2 profile sse-profile
 match identity remote address 198.18.10.10 255.255.255.255
 identity local email br-osaka@8195165-622405748-sse.cisco.com
 authentication remote pre-share
 authentication local pre-share
 keyring local sse-kr
 dpd 10 2 periodic
crypto ipsec transform-set sse-ts esp-gcm 256
 mode tunnel
crypto ipsec profile sse
 set transform-set sse-ts
 set ikev2-profile sse-profile
interface Tunnel1
 ip address 169.254.0.10 255.255.255.252
 ip tcp adjust-mss 1350
 tunnel source GigabitEthernet0/0
 tunnel mode ipsec ipv4
 tunnel destination 198.18.10.10
 tunnel protection ipsec profile sse
```

確かめる：

```
BR-RT#show crypto ikev2 sa
 IPv4 Crypto IKEv2  SA 

Tunnel-id Local                 Remote                fvrf/ivrf            Status 
1         203.0.113.2/500       198.18.10.10/500      none/none            READY  
      Encr: AES-GCM, keysize: 256, PRF: SHA256, Hash: None, DH Grp:19, Auth sign: PSK, Auth verify: PSK
      Life/Active Time: 86400/1 sec

BR-RT#show crypto ikev2 profile
IKEv2 profile: sse-profile
（略）
 Local identity: email br-osaka@8195165-622405748-sse.cisco.com
（略）
 DPD: Interval 10 Retry 2 Periodic

BR-RT#show crypto ikev2 proposal sse-prop
 IKEv2 proposal: sse-prop 
     Encryption : AES-GCM-256
     Integrity  : none
     PRF        : SHA256
     DH Group   : DH_GROUP_256_ECP/Group 19 DH_GROUP_384_ECP/Group 20

BR-RT#show ip interface brief | include Tunnel
Tunnel1                    169.254.0.10    YES manual up                    up
```

ダッシュボードの BR-OSAKA が「接続済み」になります。この時点では、PC01 の `Resolve-DnsName casino.example` はまだ 192.0.2.81 です（LAN の通信がトンネルに入っていない）。

### 4. PBR

```
ip access-list extended SSE-ACL
 permit ip 10.20.10.0 0.0.0.255 any
route-map SSE-PBR permit 10
 match ip address SSE-ACL
 set interface Tunnel1
interface GigabitEthernet0/1
 ip policy route-map SSE-PBR
```

```
BR-RT#show route-map SSE-PBR
route-map SSE-PBR, permit, sequence 10
  Match clauses:
    ip address (access-lists): SSE-ACL 
  Set clauses:
    interface Tu1
  Policy routing matches: 2 packets, 200 bytes
BR-RT#show ip policy
Interface      Route map
Gi0/1          SSE-PBR
```

PC01 から www.example.com が見えます（Secure Access の出口 198.18.10.10 から出ます）。

### 5. ルールと宛先リスト

SSE の Internet Access のルール：名前「Block Gambling」、Block、宛先 カテゴリ「Gambling」→［追加］。名前「Block Destinations」、Block、宛先 宛先リスト「Blocked Destinations」→［追加］。宛先リスト タブで games.example を Blocked Destinations に足します。順番は Block Gambling → Block Destinations → Default（既定）です。

```
PS C:\Users\admin> Resolve-DnsName casino.example

Name           Type TTL Section IPAddress
----           ---- --- ------- ---------
casino.example A    0   Answer  146.112.61.106

PS C:\Users\admin> Resolve-DnsName games.example

Name          Type TTL Section IPAddress
----          ---- --- ------- ---------
games.example A    0   Answer  146.112.61.104

PS C:\Users\admin> Resolve-DnsName www.example.com

Name            Type TTL  Section IPAddress
----            ---- ---  ------- ---------
www.example.com A    3600 Answer  192.0.2.80
```

`Invoke-WebRequest http://casino.example` は、ブロック ページ（サンドボックスの注記のページ）になります。SSE の Activity Search に「Blocked・DNS・casino.example（Gambling）・ID BR-OSAKA・送信元 10.20.10.21・ルール Block Gambling」が出ます。

最後に BR-RT で `copy running-config startup-config`。

### 考えてみよう（答えの例）

1. Secure Access は、IP アドレスではなくトンネル ID で、どのトンネル グループかを見分けます。支店の回線の IP が変わっても、トンネル ID とパスフレーズが同じならつながります（ダッシュボードの設定を変えなくてよい）。IP アドレスで見分けると、回線の IP が変わるたびに直す必要があります
2. フェイル オープン：トンネルが落ちても仕事は止まらないが、そのあいだはルールが効かない（危ないサイトにも行ける）。フェイル クローズ：守りは保てるが、トンネルが落ちるとインターネットが使えない。どちらを取るかは会社の決まりで、監視（ダッシュボード・ルーターのログ）とトンネルの冗長化（2 つめのデータセンター）を合わせて考えます
3. IP アドレスで直接つなぐ通信、Secure Access 以外の DNS（DNS over HTTPS など）、名前を使わないアプリ。IP とポートのファイアウォールのルール、Web のプロキシ（SWG）での検査、端末側のエージェントを足します
4. IPsec のヘッダーの分だけ、パケットが大きくなるからです。TCP の MSS を小さくしておくと、大きなパケットが分割されたり、捨てられたりするのを防げます

### 変更課題

SSE のルール：名前「Block WEB 443」、Block、宛先 IP とポート「192.0.2.80/32」・ポート 443 →［追加］（既定のルールの上に入ります）。

```
PS C:\Users\admin> Test-NetConnection 192.0.2.80 -Port 443
（略）
TcpTestSucceeded : False

PS C:\Users\admin> Test-NetConnection 192.0.2.80 -Port 80
（略）
TcpTestSucceeded : True
```

## 解答例 お題 243 障害対応 SASE

### 243-1 支店のトンネルがつながらない

```
BR-RT#show crypto ikev2 sa
 IPv4 Crypto IKEv2  SA 

Tunnel-id Local                 Remote                fvrf/ivrf            Status 
 IPv6 Crypto IKEv2  SA 

BR-RT#show logging | include IKEV2
*Dec 23 16:59:52.312: %IKEV2-3-NEG_ABORT: Negotiation aborted due to ERROR: Auth exchange failed
BR-RT#show running-config | include identity local
 identity local email br-osaka@8195165-622405784-sse.cisco.com
```

ダッシュボード：BR-OSAKA は未接続で、「トンネル ID が合わない接続：203.0.113.2（br-osaka@8195165-622405784-sse.cisco.com）」。トンネルが落ちているので、PBR は使われず直接インターネットに出て（フェイル オープン）、casino.example も開けます。

原因：トンネル ID の組織 ID の数字が入れちがっている（622405748 → 622405784）。

直し方：

```
crypto ikev2 profile sse-profile
 identity local email br-osaka@8195165-622405748-sse.cisco.com
```

`show crypto ikev2 sa` が READY、ダッシュボードが接続済み、casino.example は 146.112.61.106。

### 243-2 パスフレーズを変えたら、トンネルが落ちた

`show crypto ikev2 sa` に SA がなく、`show logging` に `%IKEV2-3-NEG_ABORT: Negotiation aborted due to ERROR: Auth exchange failed`。トンネル ID は合っています（ダッシュボードの「合わない接続」に出ない）。casino.example は 192.0.2.81（フェイル オープン）。

原因：ダッシュボードのパスフレーズだけ変えて、BR-RT の keyring を変えていない。

直し方：

```
crypto ikev2 keyring sse-kr
 peer sse
  pre-shared-key Lab2026SseTunnelKey02
```

READY に戻り、ブロック ページになります。パスフレーズを変える作業は、ダッシュボードとルーターを続けて行います（変えているあいだはつながりません）。

### 243-3 ギャンブルのサイトが、支店から見えてしまう

```
BR-RT#show ip policy
Interface      Route map
BR-RT#show route-map SSE-PBR
（略）
  Policy routing matches: 0 packets, 0 bytes
BR-RT#show crypto ikev2 sa
（略）
1         203.0.113.2/500       198.18.10.10/500      none/none            READY  
```

トンネルは READY・接続済みですが、`show ip policy` に何もなく、route-map のヒットが 0。LAN の通信がトンネルを通らず、BR-RT の NAT で直接出ています。

原因：Gi0/1 に `ip policy route-map SSE-PBR` がない。

直し方：

```
interface GigabitEthernet0/1
 ip policy route-map SSE-PBR
```

`show ip policy` に `Gi0/1          SSE-PBR`、casino.example は 146.112.61.106。

### 243-4 PC01 だけ、ブロックのルールが効かない

```
PS C:\Users\admin> Get-DnsClientServerAddress -AddressFamily IPv4

InterfaceAlias Index AddressFamily ServerAddresses
-------------- ----- ------------- ---------------
Ethernet       10    IPv4          {192.0.2.53}

PS C:\Users\admin> Resolve-DnsName casino.example
（略）
casino.example A    3600 Answer  192.0.2.81
```

Activity Search に PC01 の問い合わせがありません。PC01 は、トンネルを通って PUB-DNS（192.0.2.53）に直接聞いているので、DNS のルールが当たりません。

原因：入れ替えた PC01 の DNS が 192.0.2.53 になっている。

直し方：`Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 208.67.222.222,208.67.220.220` → casino.example は 146.112.61.106。ほかの PC と同じように、DHCP で DNS を配るのが確実です。

### 243-5 ギャンブルのブロックが効かなくなった

SSE のルール：1. Allow All（検証用）（Allow・すべての宛先）→ 2. Block Gambling → 3. Block Destinations → 4. Default。Activity Search の casino.example は「Allowed・ルール Allow All（検証用）」です。

原因：検証用の Allow（すべて）を、いちばん上に足した。ルールは上から順なので、Block Gambling に届かない。

直し方：Allow All（検証用）を削除（検証を続けるなら、宛先をしぼって Block のルールより下へ）。casino.example は 146.112.61.106、Activity Search は Blocked・Block Gambling。
