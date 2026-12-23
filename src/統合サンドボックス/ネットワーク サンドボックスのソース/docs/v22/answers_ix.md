## 解答例 お題 232 NEC IX2215 で営業所をつなぐ

出力はシミュレーターのものです（日時・クッキー・SPI・カウンターはラボ用の値で、開くたびに少し変わります）。長い出力は（略）で省いています。IX のコマンドは、行の先頭の空白があってもなくても同じです（show running-config に合わせて字下げしています）。

### 1. いま（工場出荷）

NAGOYA-IX のコンソールで Enter を押すと `Router#` です。工場出荷では、インタフェースはすべて `no ip address`・`shutdown` です。`Router#` のままでは設定コマンドは入りません。

```
Router# show running-config
Current configuration : 494 bytes

! NEC Portable Internetwork Core Operating System Software
! IX Series IX2215 (magellan-sec) Software, Version 10.7.18, RELEASE SOFTWARE
! Compiled Oct 25-Tue-2022 12:37:13 JST #2
!
（略）
interface GigaEthernet0.0
  no ip address
  shutdown
!
interface GigaEthernet1.0
  no ip address
  shutdown
!
interface GigaEthernet2.0
  no ip address
  shutdown
!
Router# ip address 192.168.232.1/24
% ip -- Invalid command.
```

### 2. LAN と DHCP

```
Router# configure
Enter configuration commands, one per line. End with CNTL/Z.
Router(config)# hostname NAGOYA-IX
NAGOYA-IX(config)# timezone +09 00
NAGOYA-IX(config)# username admin password plain 1 Nagoya#Adm1n administrator
% User 'admin' has been added.
NAGOYA-IX(config)# ip dhcp enable
NAGOYA-IX(config)# ip dhcp profile lan
NAGOYA-IX(config-dhcp-lan)# assignable-range 192.168.232.2 192.168.232.191
NAGOYA-IX(config-dhcp-lan)# dns-server 192.168.232.1
NAGOYA-IX(config-dhcp-lan)# exit
NAGOYA-IX(config)# interface GigaEthernet2.0
NAGOYA-IX(config-GigaEthernet2.0)# description LAN
NAGOYA-IX(config-GigaEthernet2.0)# ip address 192.168.232.1/24
NAGOYA-IX(config-GigaEthernet2.0)# ip dhcp binding lan
NAGOYA-IX(config-GigaEthernet2.0)# no shutdown
NAGOYA-IX(config-GigaEthernet2.0)# exit
NAGOYA-IX(config)# show ip address GigaEthernet2.0
Interface GigaEthernet2.0 is up, line protocol is up
  Internet address is 192.168.232.1/24
  Broadcast address is 192.168.232.255
  Address determined by config
```

- hostname を入れたとたんに、プロンプトが NAGOYA-IX に変わる
- ip dhcp profile にゲートウェイ（default-gateway）を書かないときは、binding したインタフェースのアドレス（192.168.232.1）を配る
- ip dhcp enable（全体で DHCP を使う）と ip dhcp binding lan（このインタフェースで lan の範囲を配る）の両方が要る

```
C:\>ipconfig /renew

   IP Address......................: 192.168.232.2
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 192.168.232.1
   DNS Server......................: 192.168.232.1
```

### 3. PPPoE

```
NAGOYA-IX(config)# ppp profile isp
NAGOYA-IX(config-ppp-isp)# authentication myname nagoya232@isp.example
NAGOYA-IX(config-ppp-isp)# authentication password nagoya232@isp.example Pppoe-Nagoya232
NAGOYA-IX(config-ppp-isp)# exit
NAGOYA-IX(config)# interface GigaEthernet0.0
NAGOYA-IX(config-GigaEthernet0.0)# description WAN
NAGOYA-IX(config-GigaEthernet0.0)# no shutdown
NAGOYA-IX(config-GigaEthernet0.0)# exit
NAGOYA-IX(config)# interface GigaEthernet0.1
NAGOYA-IX(config-GigaEthernet0.1)# description ISP (PPPoE)
NAGOYA-IX(config-GigaEthernet0.1)# encapsulation pppoe
NAGOYA-IX(config-GigaEthernet0.1)# auto-connect
NAGOYA-IX(config-GigaEthernet0.1)# ppp binding isp
NAGOYA-IX(config-GigaEthernet0.1)# ip address ipcp
NAGOYA-IX(config-GigaEthernet0.1)# ip tcp adjust-mss auto
NAGOYA-IX(config-GigaEthernet0.1)# no shutdown
NAGOYA-IX(config-GigaEthernet0.1)# exit
NAGOYA-IX(config)# ip route default GigaEthernet0.1
NAGOYA-IX(config)# show ip address GigaEthernet0.1
Interface GigaEthernet0.1 is up, line protocol is up
  Internet address is 203.0.113.34/32
  Broadcast address is 255.255.255.255
  Peer address is 203.0.113.33
  Address determined by IPCP
NAGOYA-IX(config)# show ip route
IP Routing Table - 3 entries, 2 hidden, 2043 frees
Entries: 2 Connected, 1 Static, 0 RIP, 0 OSPF, 0 BGP
Codes: C - Connected, S - Static, R - RIP, O - OSPF, IA - OSPF inter area
       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2
       E1 - OSPF external type 1, E2 - OSPF external type 2, B - BGP
       * - Candidate default, s - Summary
Timers: Age
S*   0.0.0.0/0 [1/1] is directly connected, GigaEthernet0.1
C    192.168.232.0/24 [0/1] is directly connected, GigaEthernet2.0, 0:00:15
     203.0.113.0/24 is subnetted, 1 subnets
C      203.0.113.34/32 [0/1] is directly connected, GigaEthernet0.1, 0:00:00
```

- ppp profile の authentication password は「ID パスワード」の順に書く
- PPPoE のアドレスは /32（相手は Peer address の 203.0.113.33）。経路は「GigaEthernet0.1 に出す」と書けばよく、次のホップのアドレスは要らない
- この時点では、PC からインターネットに届きません。送信元が 192.168.232.2 のまま出ていくので、戻りがプロバイダーで迷子になります

### 4. NAPT とフィルター

先に deny の 3 行だけを書いて付けてみます。

```
NAGOYA-IX(config)# ip access-list wan-in deny ip src 10.0.0.0/8 dest any
NAGOYA-IX(config)# ip access-list wan-in deny ip src 172.16.0.0/12 dest any
NAGOYA-IX(config)# ip access-list wan-in deny ip src 192.168.0.0/16 dest any
NAGOYA-IX(config)# interface GigaEthernet0.1
NAGOYA-IX(config-GigaEthernet0.1)# ip napt enable
NAGOYA-IX(config-GigaEthernet0.1)# ip filter wan-in 1 in
NAGOYA-IX(config-GigaEthernet0.1)# exit
```

```
C:\>ping 198.51.100.130
（略）
Request timed out.
Request timed out.
Request timed out.
Request timed out.
```

NAPT で外に出られるようになったのに、届きません。戻り（198.51.100.130 から）は deny の 3 行のどれにも一致しないので、最後の「暗黙の deny」で捨てられています。最後に permit を足し、IPsec 用の静的 NAPT も入れます。

```
NAGOYA-IX(config)# ip access-list wan-in permit ip src any dest any
NAGOYA-IX(config)# interface GigaEthernet0.1
NAGOYA-IX(config-GigaEthernet0.1)# ip napt static GigaEthernet0.1 udp 500
NAGOYA-IX(config-GigaEthernet0.1)# ip napt static GigaEthernet0.1 50
NAGOYA-IX(config-GigaEthernet0.1)# exit
```

```
C:\>ping 198.51.100.130
Reply from 198.51.100.130: bytes=32 time=1ms TTL=126
（略）
C:\>curl http://198.51.100.130/
www.example.jp（インターネットの Web サイト）
```

```
NAGOYA-IX# show ip napt translation GigaEthernet0.1
Interface: GigaEthernet0.1
NAPT Cache - 3 entries, 65532 frees, 31 peak, 328 creates, 0 overflows, 0 errors
Codes: A - ALG, S - Static, Service
  Prot Inside Address:Port   Outside Address:Port  Dest Address:Port     Time
  icmp 192.168.232.2:3     203.0.113.34:1552     198.51.100.130:3      55
  icmp 192.168.232.2:4     203.0.113.34:8974     198.51.100.130:4      59
  tcp  192.168.232.2:49159 203.0.113.34:48990    198.51.100.130:80     3600
```

PC1（192.168.232.2）の通信が、PPPoE のアドレス 203.0.113.34 に変わって出ています。

### 5. DNS（プロキシ DNS）

proxy-dns の前は、PC が IX に聞いても答えが返りません。

```
C:\>nslookup www.example.jp
Server:  [192.168.232.1]
Address:  192.168.232.1

*** [192.168.232.1] can't find www.example.jp: No response from server
```

```
NAGOYA-IX(config)# proxy-dns ip enable
NAGOYA-IX(config)# proxy-dns interface GigaEthernet0.1 priority 100
```

```
C:\>nslookup www.example.jp
Server:  [192.168.232.1]
Address:  192.168.232.1

Name:    www.example.jp
Address:  198.51.100.130
```

IX は、GigaEthernet0.1 の PPPoE（IPCP）でもらった DNS（198.51.100.53）に聞いて、答えを PC に返します。

### 6. IPsec

```
NAGOYA-IX(config)# ike proposal ike-prop encryption aes-256 hash sha2-256 group 2048-bit lifetime 28800
NAGOYA-IX(config)# ike policy ike-pol peer 198.51.100.2 key Nagoya-Vpn-2026 ike-prop
NAGOYA-IX(config)# ike keepalive ike-pol 10 3
NAGOYA-IX(config)# ipsec autokey-proposal ipsec-prop esp-aes-256 esp-sha2-256
NAGOYA-IX(config)# ip access-list sec-list permit ip src any dest any
NAGOYA-IX(config)# ipsec autokey-map ipsec-pol sec-list peer 198.51.100.2 ipsec-prop
NAGOYA-IX(config)# interface Tunnel0.0
NAGOYA-IX(config-Tunnel0.0)# description VPN to HQ-RTR
NAGOYA-IX(config-Tunnel0.0)# tunnel mode ipsec
NAGOYA-IX(config-Tunnel0.0)# ip unnumbered GigaEthernet2.0
NAGOYA-IX(config-Tunnel0.0)# ip tcp adjust-mss auto
NAGOYA-IX(config-Tunnel0.0)# ipsec policy tunnel ipsec-pol out
NAGOYA-IX(config-Tunnel0.0)# no shutdown
NAGOYA-IX(config-Tunnel0.0)# exit
NAGOYA-IX(config)# ip route 10.230.0.0/16 Tunnel0.0
NAGOYA-IX(config)# show ike sa
ISAKMP SA - 1 configured, 1 created
Local address is 203.0.113.34, port is 500
Remote address is 198.51.100.2, port is 500
  IKE policy name is ike-pol
  Direction is initiator
  Initiator's cookie is 0xfbd04573aa57cb92
  Responder's cookie is 0xf61cf308670b5d5a
  Exchange type is main mode
  State is established
  Authentication method is pre-shared
  Encryption algorithm is aes-256
  Hash algorithm is sha2-256
  DH group is modp2048, lifetime is 28796 seconds
  #ph1 success: 1, #ph1 failure: 0
（略）
NAGOYA-IX(config)# show ipsec sa
IPsec SA - 1 configured, 2 created
Interface is Tunnel0.0
  Key policy map name is ipsec-pol
    Tunnel mode, 4-over-4, autokey-map
    Local address is 203.0.113.34
    Remote address is 198.51.100.2
    Outgoing interface is GigaEthernet0.1
（略）
    Inbound:
      ESP, SPI is 0x9eb85839(2662881337)
        Transform is ESP-AES-256
        Remaining lifetime is 28780 seconds
（略）
NAGOYA-IX(config)# show ip route
（略）
S*   0.0.0.0/0 [1/1] is directly connected, GigaEthernet0.1
     10.0.0.0/8 is subnetted, 1 subnets
S      10.230.0.0/16 [1/1] is directly connected, Tunnel0.0
C    192.168.232.0/24 [0/1] is directly connected, GigaEthernet2.0, 0:00:15
     203.0.113.0/24 is subnetted, 1 subnets
C      203.0.113.34/32 [0/1] is directly connected, GigaEthernet0.1, 0:00:12
```

- ike proposal（フェーズ 1 の暗号）を ike policy（相手・事前共有鍵）が使い、ipsec autokey-proposal（フェーズ 2 の暗号）を ipsec autokey-map（相手と、トンネルに通す通信 sec-list）が使う。トンネル Tunnel0.0 は ipsec policy tunnel でこの map を使う
- sec-list は「何でも」（src any dest any）。本社の Cisco も VTI（トンネルに入れたものは何でも暗号化）なので合う。どこに通すかは経路（ip route 10.230.0.0/16 Tunnel0.0）で決める
- ip unnumbered GigaEthernet2.0：トンネルには自分のアドレスを付けず、LAN のアドレスを借りる。IX 自身から本社に ping するときの送信元になる

PC1 から本社の HQ-SRV に届きます。本社側（Cisco）も QM_IDLE・UP-ACTIVE です。

```
C:\>curl http://10.230.10.10/
HQ-SRV（本社の社内サイト）
```

```
HQ-RTR#show crypto isakmp sa
IPv4 Crypto ISAKMP SA
dst             src             state          conn-id status
203.0.113.34    198.51.100.2    QM_IDLE           1001 ACTIVE

HQ-RTR#show crypto session
Crypto session current status

Interface: Tunnel2
Session status: UP-ACTIVE
Peer: 203.0.113.34 port 500
  IKEv1 SA: local 198.51.100.2/500 remote 203.0.113.34/500 Active
  IPSEC FLOW: permit ip 0.0.0.0/0.0.0.0 0.0.0.0/0.0.0.0
        Active SAs: 2, origin: crypto map
```

### 7. 保存

```
NAGOYA-IX# configure
Enter configuration commands, one per line. End with CNTL/Z.
NAGOYA-IX(config)# write memory
Building configuration...
% Warning: do NOT enter CNTL/Z while saving to avoid config corruption.
NAGOYA-IX(config)# exit
NAGOYA-IX# show startup-config
（完成した設定と同じ）
```

write memory をしないで reload すると、startup-config（工場出荷のまま）で起動するので、ここまでの設定はすべて消えます（本社にもインターネットにも届かなくなります）。

### 完成した設定（show running-config）

```
hostname NAGOYA-IX
timezone +09 00
!
username admin password hash 2f853c04f5bdb165 administrator
!
ip route default GigaEthernet0.1
ip route 10.230.0.0/16 Tunnel0.0
ip access-list wan-in deny ip src 10.0.0.0/8 dest any
ip access-list wan-in deny ip src 172.16.0.0/12 dest any
ip access-list wan-in deny ip src 192.168.0.0/16 dest any
ip access-list wan-in permit ip src any dest any
ip access-list sec-list permit ip src any dest any
!
ike proposal ike-prop encryption aes-256 hash sha2-256 group 2048-bit lifetime 28800
ike policy ike-pol peer 198.51.100.2 key Nagoya-Vpn-2026 ike-prop
ike keepalive ike-pol 10 3
!
ipsec autokey-proposal ipsec-prop esp-aes-256 esp-sha2-256
ipsec autokey-map ipsec-pol sec-list peer 198.51.100.2 ipsec-prop
!
ip dhcp enable
!
proxy-dns ip enable
proxy-dns interface GigaEthernet0.1 priority 100
!
ppp profile isp
  authentication myname nagoya232@isp.example
  authentication password nagoya232@isp.example Pppoe-Nagoya232
!
ip dhcp profile lan
  assignable-range 192.168.232.2 192.168.232.191
  dns-server 192.168.232.1
!
（略：device GigaEthernet0〜2）
interface GigaEthernet0.0
  description WAN
  no ip address
  no shutdown
!
interface GigaEthernet0.1
  description ISP (PPPoE)
  encapsulation pppoe
  auto-connect
  ppp binding isp
  ip address ipcp
  ip tcp adjust-mss auto
  ip napt enable
  ip napt static GigaEthernet0.1 udp 500
  ip napt static GigaEthernet0.1 50
  ip filter wan-in 1 in
  no shutdown
!
interface GigaEthernet1.0
  no ip address
  shutdown
!
interface GigaEthernet2.0
  description LAN
  ip address 192.168.232.1/24
  ip dhcp binding lan
  no shutdown
!
（略：Loopback0.0・Null0.0）
interface Tunnel0.0
  description VPN to HQ-RTR
  tunnel mode ipsec
  ip unnumbered GigaEthernet2.0
  ip tcp adjust-mss auto
  ipsec policy tunnel ipsec-pol out
  no shutdown
!
```

username のパスワードは、show running-config では hash（暗号にした形）で出ます。

### 変更課題の解答例

いまの名古屋から 10.231.0.1 への tracert：2 番目に ISP（203.0.113.33）が出ます。本社あての通信が、default（GigaEthernet0.1）でプロバイダーに出ていっています。

```
C:\>tracert 10.231.0.1

Tracing route to 10.231.0.1 over a maximum of 30 hops:

  1   0 ms      0 ms      1 ms      192.168.232.1
  2   0 ms      0 ms      1 ms      203.0.113.33
  3   *         *         *         Request timed out.
（略）
```

送信のフィルターで、社内あての通信を止めます（最後の permit を忘れると、インターネットにも出られなくなる）。

```
NAGOYA-IX(config)# ip access-list wan-out deny ip src any dest 10.0.0.0/8
NAGOYA-IX(config)# ip access-list wan-out deny ip src any dest 172.16.0.0/12
NAGOYA-IX(config)# ip access-list wan-out deny ip src any dest 192.168.0.0/16
NAGOYA-IX(config)# ip access-list wan-out permit ip src any dest any
NAGOYA-IX(config)# interface GigaEthernet0.1
NAGOYA-IX(config-GigaEthernet0.1)# ip filter wan-out 1 out
NAGOYA-IX(config-GigaEthernet0.1)# exit
```

```
C:\>tracert 10.231.0.1
（略）
  1   0 ms      0 ms      1 ms      192.168.232.1
  2   *         *         *         Request timed out.
（略）
```

IX で止まり、プロバイダーには出ていきません。インターネット（198.51.100.130）と本社（10.230.10.10）はそのまま届きます。最後に経路を足して保存します。

```
NAGOYA-IX(config)# ip route 10.231.0.0/16 Tunnel0.0
NAGOYA-IX(config)# write memory
NAGOYA-IX(config)# show ip route
（略）
     10.0.0.0/8 is subnetted, 2 subnets
S      10.230.0.0/16 [1/1] is directly connected, Tunnel0.0
S      10.231.0.0/16 [1/1] is directly connected, Tunnel0.0
（略）
```

```
C:\>ping 10.231.0.1
Reply from 10.231.0.1: bytes=32 time=1ms TTL=254
（略）
```

送信のフィルターは NAPT の前に見るので、あて先（10.231.0.1）も送信元（192.168.232.2）も内側のままで書けます。

### 考えてみよう（答え）

1. 受信のフィルターがどれにも一致しなくなり、暗黙の deny で全部捨てます。PC の通信の戻り（インターネット）も、本社からの IKE・ESP も捨てるので、インターネットにも本社にも届かなくなります。
2. 受信なので、まず NAPT を見ます。ip napt static GigaEthernet0.1 udp 500 があるので、NAPT の表になくても IX 自身あての通信として受けます。次にフィルター wan-in を見ます。送信元 198.51.100.2 はプライベートのアドレスではないので、deny の 3 行には一致せず、最後の permit で通ります。こうして IX の IKE に届きます。static がないと、最初の NAPT で捨てられます（お題 233-3）。
3. Tunnel0.0 の `ipsec policy tunnel ipsec-pol out` です。これでトンネルに入れた通信を、ipsec autokey-map ipsec-pol（相手 198.51.100.2・ipsec-prop）で暗号化します。
4. 要りません。PC は IX（192.168.232.1）に聞き、IX は `proxy-dns interface GigaEthernet0.1` で、PPPoE のたびに IPCP でもらった DNS に聞くので、プロバイダーの DNS が変わっても次につないだときから新しい DNS を使います。

## 解答例 お題 233 障害対応 NEC IX

### 233-1 名古屋営業所がインターネットにも本社にもつながらない

```
NAGOYA-IX# show ip address GigaEthernet0.1
Interface GigaEthernet0.1 is down, line protocol is down
NAGOYA-IX# show running-config
（略）
interface GigaEthernet0.0
  description WAN
  no ip address
  shutdown
!
interface GigaEthernet0.1
  description ISP (PPPoE)
  encapsulation pppoe
（略）
  no shutdown
```

原因：工事のあと、PPPoE の GigaEthernet0.1 は no shutdown したが、親の GigaEthernet0.0 を shutdown のままにした。PPPoE は 0.0 の上で動くので、0.0 が止まっていると PPPoE を始められません（write memory もしたので、再起動しても直りません）。

```
NAGOYA-IX(config)# interface GigaEthernet0.0
NAGOYA-IX(config-GigaEthernet0.0)# no shutdown
NAGOYA-IX(config-GigaEthernet0.0)# exit
NAGOYA-IX(config)# write memory
Building configuration...
% Warning: do NOT enter CNTL/Z while saving to avoid config corruption.
NAGOYA-IX(config)# show ip address GigaEthernet0.1
Interface GigaEthernet0.1 is up, line protocol is up
  Internet address is 203.0.113.34/32
（略）
```

報告のポイント：PPPoE（GigaEthernet0.1）が down。工事の作業で親の GigaEthernet0.0 を shutdown したまま戻していなかった。0.0 を no shutdown して PPPoE が接続、インターネット・本社とも確認、write memory 済み。

### 233-2 名古屋営業所から本社のサーバーに届かない（インターネットは見える）

```
NAGOYA-IX# show ike sa
ISAKMP SA - 1 configured, 1 created
Local address is 203.0.113.34, port is 500
Remote address is 198.51.100.2, port is 500
  IKE policy name is ike-pol
  Direction is initiator
  Initiator's cookie is 0xab3917d04810ca73
  Responder's cookie is 0x0000000000000000
  Exchange type is main mode
  State is negotiating
NAGOYA-IX# show logging
2026/12/23 19:50:58  IKE.001: Begin IKE phase 1 negotiation, destination 198.51.100.2
2026/12/23 19:50:58  IKE.047: Initiator negotiation using Main mode
2026/12/23 19:50:58  IKE.009: Receive notification data from 198.51.100.2, type 14:NO-PROPOSAL-CHOSEN, protocol ISAKMP
NAGOYA-IX# show running-config
（略）
ike proposal ike-prop encryption aes-256 hash sha2-256 lifetime 28800
```

```
HQ-RTR#show crypto isakmp policy

Global IKE policy
Protection suite of priority 20
        encryption algorithm:   AES - Advanced Encryption Standard (256 bit keys).
        hash algorithm:         Secure Hash Standard 2 (256 bit)
        authentication method:  Pre-Shared Key
        Diffie-Hellman group:   #14 (2048 bit)
        lifetime:               28800 seconds, no volume limit
```

原因：作り直した ike proposal に group を書かなかった。group を省くと 768-bit（modp768）で提案します。本社は 2048 bit（グループ 14）だけなので「合う提案がない」（NO-PROPOSAL-CHOSEN）と返しています。暗号（aes-256）とハッシュ（sha2-256）は合っています。

```
NAGOYA-IX(config)# ike proposal ike-prop encryption aes-256 hash sha2-256 group 2048-bit lifetime 28800
NAGOYA-IX(config)# write memory
NAGOYA-IX(config)# show ike sa
（略）
  State is established
（略）
  DH group is modp2048, lifetime is 28796 seconds
```

報告のポイント：IKE のフェーズ 1 が NO-PROPOSAL-CHOSEN で失敗。ike proposal の作り直しで DH グループ（group 2048-bit）が抜け、768-bit で提案していた。group を足して IKE 確立、HQ-SRV へ届くことを確認、write memory 済み。

### 233-3 名古屋営業所から本社のサーバーに届かない（インターネットは見える）

```
NAGOYA-IX# show ike sa
ISAKMP SA - 1 configured, 1 created
Local address is 203.0.113.34, port is 500
Remote address is 198.51.100.2, port is 500
  IKE policy name is ike-pol
  Direction is initiator
  Initiator's cookie is 0xae391c894810ca73
  Responder's cookie is 0x0000000000000000
  Exchange type is main mode
  State is negotiating
NAGOYA-IX# show ipsec sa
IPsec SA - 1 configured, 0 created
Interface is Tunnel0.0
  Key policy map name is ipsec-pol
    Tunnel mode, 4-over-4, autokey-map
    Local address is unknown
    Remote address is unknown
    Outgoing interface is unknown
NAGOYA-IX# show logging
（IKE.001 と IKE.047 だけが 30 秒ごとにくり返す。233-2 の NO-PROPOSAL-CHOSEN はない）
```

```
HQ-RTR#show crypto isakmp sa
IPv4 Crypto ISAKMP SA
dst             src             state          conn-id status
203.0.113.34    198.51.100.2    MM_NO_STATE          0 ACTIVE
```

原因：GigaEthernet0.1 の ip napt static（udp 500 と 50）を消した。本社は IKE を受けて返事を送っていますが（HQ-RTR に MM_NO_STATE の行がある）、返事が IX に着くと、まず NAPT を見ます。IX 自身あての static がないので「NAPT の表にない外からの通信」として捨てられ、IX の IKE は返事を待ったまま（Responder's cookie が 0）になります。233-2 とちがい、相手からの通知（NO-PROPOSAL-CHOSEN）もログに出ません（返事そのものが届いていないため）。

```
NAGOYA-IX(config)# interface GigaEthernet0.1
NAGOYA-IX(config-GigaEthernet0.1)# ip napt static GigaEthernet0.1 udp 500
NAGOYA-IX(config-GigaEthernet0.1)# ip napt static GigaEthernet0.1 50
NAGOYA-IX(config-GigaEthernet0.1)# exit
NAGOYA-IX(config)# write memory
NAGOYA-IX(config)# show ike sa
（略）
  State is established
```

報告のポイント：IKE が negotiating のまま（本社からの返事が NAPT で捨てられていた）。点検の対応で消した ip napt static（UDP 500・ESP）は IPsec に必要なもの。戻して IKE 確立、HQ-SRV へ届くことを確認、write memory 済み。static で外から入れるのは IX 自身の IKE（UDP 500）と ESP だけで、営業所の PC には届かないことを、点検の担当に説明する。

### 233-4 新しい PC がネットワークにつながらない

```
C:\>ipconfig
（略：NAGOYA-PC2）
   IPv4 Address....................: 169.254.53.105
   Subnet Mask.....................: 255.255.0.0
```

```
NAGOYA-IX# show running-config
（略）
ip dhcp enable
（略）
ip dhcp profile lan
  assignable-range 192.168.232.2 192.168.232.191
  dns-server 192.168.232.1
（略）
interface GigaEthernet2.0
  description LAN
  ip address 192.168.232.1/24
  no shutdown
NAGOYA-IX# show ip dhcp lease
% （シミュレータ）show ip dhcp lease の表示の形は実機と少しちがいます
  192.168.232.2   5254.000a.f4c5  NAGOYA-PC1
```

原因：GigaEthernet2.0 を入れ直したときに `ip dhcp binding lan` が抜けた。ip dhcp enable と ip dhcp profile lan はあるが、どのインタフェースで配るかが決まっていないので、DHCP の要求に答えません。PC2 は 169.254（自分で決めたアドレス）になりました。PC1 は前にもらったリースがまだ残っているので使えていますが、リースが切れると PC1 も同じになります。

```
NAGOYA-IX(config)# interface GigaEthernet2.0
NAGOYA-IX(config-GigaEthernet2.0)# ip dhcp binding lan
NAGOYA-IX(config-GigaEthernet2.0)# exit
NAGOYA-IX(config)# write memory
```

```
C:\>ipconfig /renew

   IP Address......................: 192.168.232.3
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 192.168.232.1
   DNS Server......................: 192.168.232.1
```

報告のポイント：PC2 が DHCP でアドレスをもらえない（169.254）。GigaEthernet2.0 の入れ直しで ip dhcp binding lan が抜けていた。戻して PC2 が 192.168.232.3 をもらい、本社・インターネットとも確認、write memory 済み。PC1 も、リースが切れる前に直せた。

### 233-5 インターネットだけ見えない（本社は見える）

```
C:\>nslookup www.example.jp
Server:  [192.168.232.1]
Address:  192.168.232.1

Name:    www.example.jp
Address:  198.51.100.130

C:\>ping 198.51.100.130
（略）
Request timed out.
（略）
C:\>ping 10.230.10.10
Reply from 10.230.10.10: bytes=32 time=2ms TTL=126
（略）
```

```
NAGOYA-IX# show ip napt translation
Interface: GigaEthernet0.0
NAPT Cache - 0 entries, 65535 frees, 28 peak, 325 creates, 0 overflows, 0 errors
Codes: A - ALG, S - Static, Service
  Prot Inside Address:Port   Outside Address:Port  Dest Address:Port     Time
NAGOYA-IX# show running-config
（略）
interface GigaEthernet0.0
  description WAN
  ip napt enable
  no shutdown
!
interface GigaEthernet0.1
  description ISP (PPPoE)
（略：ip napt enable がない）
```

原因：ip napt enable を、PPPoE の 0.1 から親の 0.0 に移した。インターネットへの通信は PPPoE（0.1）から出ていくので、0.0 の NAPT は使われず（表が 0 件）、PC の通信は送信元 192.168.232.2 のまま出ていきます。戻りはプロバイダーで行き先がなく、届きません。名前が引けるのは、IX 自身（PPPoE のアドレス 203.0.113.34）がプロバイダーの DNS に聞いているからです。本社への通信はトンネルを通るので NAPT は関係なく、届きます。

```
NAGOYA-IX(config)# interface GigaEthernet0.0
NAGOYA-IX(config-GigaEthernet0.0)# no ip napt enable
NAGOYA-IX(config-GigaEthernet0.0)# exit
NAGOYA-IX(config)# interface GigaEthernet0.1
NAGOYA-IX(config-GigaEthernet0.1)# ip napt enable
NAGOYA-IX(config-GigaEthernet0.1)# exit
NAGOYA-IX(config)# write memory
```

報告のポイント：インターネットへの通信だけ NAPT されていなかった。ip napt enable が PPPoE の親（GigaEthernet0.0）に入っていた。PPPoE のインタフェース（GigaEthernet0.1）に入れ直し、インターネット・本社とも確認、write memory 済み。IX では、PPPoE のアドレス・NAPT・フィルターはすべて 0.1 に書く。
