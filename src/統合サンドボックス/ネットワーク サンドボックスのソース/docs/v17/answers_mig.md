## 解答例 お題 221 拠点のスイッチの入れ替え（Catalyst 2960 → 9200）

### 1. 現行調査

旧の BR-SW1 の show から分かったことです（移行作業シートの「現行調査」に書く内容）。

| 項目 | 調べた結果 | 見たコマンド |
| --- | --- | --- |
| ホスト名・ログイン | BR-SW1、enable secret、ユーザー netadmin（privilege 15）、vty は login local と SSH だけ | show running-config |
| 管理 | Vlan99 10.221.99.11/24、ip default-gateway 10.221.99.1 | show running-config |
| 監視 | snmp-server community MINATO-RO RO SNMP-RO（ACL SNMP-RO で 10.221.100.10 だけ）、logging host 10.221.100.10 | show running-config |
| VLAN | 10 USER・20 PRINTER・30 CAMERA・99 MGMT | show vlan brief |
| VTP | ドメイン MINATO-BR、バージョン 2、サーバー、Configuration Revision 4 | show vtp status |
| STP | pvst。VLAN 1・10・20・30・99 で優先度 4096（BR-SW1 がルート） | show spanning-tree root |
| QoS | mls qos。アップリンク（Gi0/1・Gi0/2）だけ mls qos trust dscp | show running-config |
| ポート | Fa0/1 PC1（VLAN 10）、Fa0/2 PC2（VLAN 10）、Fa0/3 PRN1（VLAN 20、speed 100・duplex full）、Fa0/4〜0/8 は shutdown | show interfaces status |
| トランク | Gi0/1（BR-RTR の Gi0/1）・Gi0/2（BR-SW2 の Gi0/1）。allowed vlan 10,20,30,99 | show interfaces trunk、show cdp neighbors |
| 設計書との違い | 設計書はトランクが VLAN 10・20・99。実際は 30（カメラ）も通している | — |

旧の BR-SW1 の設定（show running-config）

```
BR-SW1#show running-config
Building configuration...

Current configuration : 1965 bytes
!
version 15.0
service timestamps debug datetime msec
service timestamps log datetime msec
no service password-encryption
!
hostname BR-SW1
!
boot-start-marker
boot-end-marker
!
enable secret 5 $1$eVrn$88kS46/e22hDg/QyQ1O.YQ
!
no aaa new-model
!
no ip domain lookup
ip domain name minato.local
ip ssh version 2
!
spanning-tree mode pvst
spanning-tree extend system-id
!
vtp domain MINATO-BR
vtp version 2
spanning-tree vlan 1 priority 4096
spanning-tree vlan 10 priority 4096
spanning-tree vlan 20 priority 4096
spanning-tree vlan 30 priority 4096
spanning-tree vlan 99 priority 4096
!
username netadmin privilege 15 secret 5 $1$tr09$233nmOiZFgHx5BuGtqA9DR
!
mls qos
!
interface FastEthernet0/1
 description PC1
 switchport access vlan 10
 switchport mode access
 spanning-tree portfast
!
interface FastEthernet0/2
 description PC2
 switchport access vlan 10
 switchport mode access
 spanning-tree portfast
!
interface FastEthernet0/3
 description PRN1
 switchport access vlan 20
 switchport mode access
 spanning-tree portfast
 speed 100
 duplex full
!
interface FastEthernet0/4
 description unused
 shutdown
!
（Fa0/5〜0/8 も同じ）
!
interface GigabitEthernet0/1
 description BR-RTR
 switchport trunk allowed vlan 10,20,30,99
 switchport mode trunk
 mls qos trust dscp
!
interface GigabitEthernet0/2
 description BR-SW2
 switchport trunk allowed vlan 10,20,30,99
 switchport mode trunk
 mls qos trust dscp
!
interface Vlan1
 no ip address
 shutdown
!
interface Vlan99
 ip address 10.221.99.11 255.255.255.0
!
ip default-gateway 10.221.99.1
no ip http server
no ip http secure-server
!
ip access-list standard SNMP-RO
 permit 10.221.100.10
!
logging host 10.221.100.10
snmp-server community MINATO-RO RO SNMP-RO
!
line con 0
line vty 0 4
 login local
 transport input ssh
!
end
```

```
BR-SW1#show interfaces status

Port      Name               Status       Vlan       Duplex  Speed Type 
Fa0/1     PC1                connected    10         a-full  a-100 10/100BaseTX
Fa0/2     PC2                connected    10         a-full  a-100 10/100BaseTX
Fa0/3     PRN1               connected    20         full      100 10/100BaseTX
Fa0/4     unused             disabled     1          auto     auto 10/100BaseTX
（Fa0/5〜0/8 も disabled）
Gi0/1     BR-RTR             connected    trunk      a-full a-1000 10/100/1000BaseTX
Gi0/2     BR-SW2             connected    trunk      a-full a-1000 10/100/1000BaseTX
BR-SW1#show cdp neighbors
（略）
Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
BR-RTR           Gig 0/1           134              R B   IOSv      Gig 0/1
BR-SW2.minato.lo Gig 0/2           177              S I   WS-C2960  Gig 0/1
BR-SW1#show vtp status
（略）
VTP Operating Mode                : Server
Maximum VLANs supported locally   : 1005
Number of existing VLANs          : 5
Configuration Revision            : 4
```

切りかえ前の確認の結果（前後比較の「前」）

| 確認 | 結果 |
| --- | --- |
| PC1 → SRV1（ping 10.221.100.10） | Reply（1 発めは ARP のため Request timed out） |
| PC1 → PRN1（curl http://10.221.20.50） | PRN1（プリンター） |
| PC1 → PRN1 の速さ（iperf3 -c 10.221.20.50 -t 3） | 94.6 Mbits/sec（receiver） |
| CAM1 → SRV1（curl -s -m 3 http://10.221.100.10） | SRV1（録画サーバー） |
| SRV1 → BR-SW1 の SNMP（snmpwalk … 10.221.99.11 sysName） | STRING: BR-SW1.minato.local |
| SRV1 → BR-SW2 の SNMP（10.221.99.12） | STRING: BR-SW2.minato.local |

### 2. ポート対応表

| 旧のポート | つながっている相手 | 新のポート | 新の設定 |
| --- | --- | --- | --- |
| Fa0/1 | PC1 | Gi1/0/1 | アクセス VLAN 10、portfast、説明 PC1 |
| Fa0/2 | PC2 | Gi1/0/2 | アクセス VLAN 10、portfast、説明 PC2 |
| Fa0/3 | PRN1 | Gi1/0/3 | アクセス VLAN 20、portfast、speed 100・duplex full、説明 PRN1 |
| Fa0/4〜0/8 | （なし） | Gi1/0/4〜1/0/8 | shutdown、説明 unused |
| Gi0/1 | BR-RTR の Gi0/1 | Gi1/1/1 | トランク 10,20,30,99、説明 BR-RTR |
| Gi0/2 | BR-SW2 の Gi0/1 | Gi1/1/2 | トランク 10,20,30,99、説明 BR-SW2 |

相手の機器（BR-RTR・BR-SW2・PC・プリンター）のポートは変えません。ケーブルには新しいポートの番号のラベルも付けます（お題 223-1 の再発防止）。

### 3. 設定の変換

| 旧の行 | 新の行 | 分け方 | 理由 |
| --- | --- | --- | --- |
| hostname・enable secret・username・ip ssh version 2・line vty | 同じ | そのまま | 監視とログインを変えないため |
| crypto key（旧の running-config には出ない） | crypto key generate rsa modulus 2048 | 新しく足す | SSH の鍵は機器ごとに作る（設定をコピーしても移らない） |
| vtp domain MINATO-BR・vtp version 2（サーバー） | 事前投入は vtp mode transparent、つなぐ直前に vtp domain MINATO-BR・vtp version 2・vtp mode server | 書き方が変わる（順番） | Revision 0 でつなぎ、本番の VLAN を上書きしない |
| spanning-tree mode pvst・spanning-tree vlan … priority 4096 | spanning-tree mode pvst・spanning-tree vlan 1,10,20,30,99 priority 4096 | そのまま | モードは初期値に頼らず書く。ルートも旧と同じ |
| vlan 10・20・30・99（running-config には出ない。vlan.dat） | vlan 10・20・30・99 と name | 新しく足す | transparent で作るので running-config に入る。設計書ではなく show vlan brief から |
| mls qos・mls qos trust dscp | なし | いらなくなる | 9200 にはない（% Invalid input）。初期で DSCP を信頼する（考えてみよう 4） |
| interface FastEthernet0/1〜0/3 | interface GigabitEthernet1/0/1〜1/0/3 | 書き方が変わる | ポート対応表のとおり。speed 100・duplex full は Gi1/0/3 に残す |
| interface FastEthernet0/4〜0/8 | interface range GigabitEthernet1/0/4 - 8 | 書き方が変わる | 使わないポートは shutdown |
| interface GigabitEthernet0/1・0/2 | interface GigabitEthernet1/1/1・1/1/2 | 書き方が変わる | allowed vlan は 10,20,30,99（設計書の 10,20,99 ではない） |
| interface Vlan99・ip default-gateway | 同じ | そのまま | 9200 も初期で ip routing は無効 |
| ip access-list standard SNMP-RO・snmp-server community・logging host | 同じ | そのまま | 監視の設定を変えないため |

事前投入の設定（BR-SW1（新）のコンソールで、configure terminal のあとに貼る）

```
hostname BR-SW1
enable secret Minato#En4ble
username netadmin privilege 15 secret Minato#Adm1n
no ip domain lookup
ip domain name minato.local
crypto key generate rsa modulus 2048
ip ssh version 2
vtp mode transparent
spanning-tree mode pvst
spanning-tree vlan 1,10,20,30,99 priority 4096
vlan 10
 name USER
vlan 20
 name PRINTER
vlan 30
 name CAMERA
vlan 99
 name MGMT
interface GigabitEthernet1/0/1
 description PC1
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
interface GigabitEthernet1/0/2
 description PC2
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
interface GigabitEthernet1/0/3
 description PRN1
 switchport mode access
 switchport access vlan 20
 speed 100
 duplex full
 spanning-tree portfast
interface range GigabitEthernet1/0/4 - 8
 description unused
 shutdown
interface GigabitEthernet1/1/1
 description BR-RTR
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30,99
interface GigabitEthernet1/1/2
 description BR-SW2
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30,99
interface Vlan99
 ip address 10.221.99.11 255.255.255.0
 no shutdown
ip default-gateway 10.221.99.1
ip access-list standard SNMP-RO
 permit 10.221.100.10
snmp-server community MINATO-RO RO SNMP-RO
logging host 10.221.100.10
line vty 0 4
 login local
 transport input ssh
end
write memory
```

事前投入の確認

```
BR-SW1#show vtp status
（略）
VTP Operating Mode                : Transparent
Maximum VLANs supported locally   : 1005
Number of existing VLANs          : 5
Configuration Revision            : 0
BR-SW1#show interfaces status

Port      Name               Status       Vlan       Duplex  Speed Type 
Gi1/0/1   PC1                notconnect   10         auto     auto RJ45
Gi1/0/2   PC2                notconnect   10         auto     auto RJ45
Gi1/0/3   PRN1               notconnect   20         auto     auto RJ45
Gi1/0/4   unused             disabled     1          auto     auto RJ45
（Gi1/0/5〜1/0/8 も disabled）
Gi1/1/1   BR-RTR             notconnect   trunk      auto     auto RJ45
Gi1/1/2   BR-SW2             notconnect   trunk      auto     auto RJ45
```

mls qos を入れようとすると、9200 では入りません。

```
BR-SW1(config)#mls qos
               ^
% Invalid input detected at '^' marker.
```

### 4. 切替手順書

| 目安 | 手順 | 確認 |
| --- | --- | --- |
| 0 分 | 作業を始める連絡（支店と本社の監視担当） | 監視担当が「BR-SW1 の監視が止まる」ことを知っている |
| 5 分 | 切りかえ前の確認（1. の表）をもう一度して残す | 表と同じ結果 |
| 10 分 | 新しい BR-SW1 の VTP を本番に合わせる（vtp domain MINATO-BR・vtp version 2・vtp mode server）。write memory | show vtp status で Server・MINATO-BR・Configuration Revision 0 |
| 15 分 | ケーブルを差しかえる：Gi0/1 → Gi1/1/1、Gi0/2 → Gi1/1/2、Fa0/1 → Gi1/0/1、Fa0/2 → Gi1/0/2、Fa0/3 → Gi1/0/3 | show cdp neighbors で BR-RTR と BR-SW2、show interfaces trunk、show vtp status で Revision 4（BR-SW2 からもらった） |
| 25 分 | 判定（下の判定基準） | すべて満たす |
| 40 分 | 判定基準を満たせなければ、切り戻しを始める | — |
| 50 分 | 作業を終える連絡。旧の BR-SW1 は電源を切って、1 週間は保管する | 監視担当が BR-SW1 の監視が戻ったことを確かめる |

判定基準：PC1〜PC3 から SRV1 に ping が届く。PC1 から PRN1 の Web が見え、iperf3 が 90 Mbits/sec 以上。CAM1 から SRV1 の Web が見える。SRV1 から BR-SW1・BR-SW2 の snmpwalk が返る。SRV1 の /var/log/network/br-sw1.log に新しいログが入る。PC1 から ssh -l netadmin 10.221.99.11 で入れる。

切り戻し：ケーブルをポート対応表の逆に、旧の BR-SW1 のポートへ戻す（旧の設定は何も変えていないので、それで元どおり）。新しい BR-SW1 はどこにもつながない。戻したあとに 1. の確認をする。

### 5. 当日の作業の出力

つなぐ直前の VTP（Revision 0 のサーバー）

```
BR-SW1#show vtp status
VTP Version capable             : 1 to 3
VTP version running             : 2
VTP Domain Name                 : MINATO-BR
（略）
VTP Operating Mode                : Server
Maximum VLANs supported locally   : 1005
Number of existing VLANs          : 5
Configuration Revision            : 0
```

ケーブルを差しかえたあと

```
BR-SW1#show interfaces status

Port      Name               Status       Vlan       Duplex  Speed Type 
Gi1/0/1   PC1                connected    10         a-full a-1000 RJ45
Gi1/0/2   PC2                connected    10         a-full a-1000 RJ45
Gi1/0/3   PRN1               connected    20         full      100 RJ45
Gi1/0/4   unused             disabled     1          auto     auto RJ45
（Gi1/0/5〜1/0/8 も disabled）
Gi1/1/1   BR-RTR             connected    trunk      a-full a-1000 RJ45
Gi1/1/2   BR-SW2             connected    trunk      a-full a-1000 RJ45
BR-SW1#show vtp status
（略）
VTP Operating Mode                : Server
Maximum VLANs supported locally   : 1005
Number of existing VLANs          : 5
Configuration Revision            : 4
BR-SW1#show interfaces trunk

Port        Mode             Encapsulation  Status        Native vlan
Gi1/1/1     on               802.1q         trunking      1
Gi1/1/2     on               802.1q         trunking      1

Port        Vlans allowed on trunk
Gi1/1/1     10,20,30,99
Gi1/1/2     10,20,30,99
（略）
BR-SW1#show cdp neighbors
（略）
Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
BR-RTR           Gig 1/1/1         166              R B   IOSv      Gig 0/1
BR-SW2.minato.lo Gig 1/1/2         141              S I   WS-C2960  Gig 0/1
```

```
[root@srv1 ~]# snmpwalk -v2c -c MINATO-RO 10.221.99.11 sysName
SNMPv2-MIB::sysName.0 = STRING: BR-SW1.minato.local
[root@srv1 ~]# tail -n 3 /var/log/network/br-sw1.log
Dec 23 07:59:12 10.221.99.11 9: *Dec 22 22:59:12.340: %LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet1/0/2, changed state to up
Dec 23 07:59:12 10.221.99.11 10: *Dec 22 22:59:12.344: %LINK-3-UPDOWN: Interface GigabitEthernet1/0/3, changed state to up
Dec 23 07:59:12 10.221.99.11 11: *Dec 22 22:59:12.344: %LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet1/0/3, changed state to up
```

（時刻は流した時によって変わります。）

### 6. 前後比較

| 確認 | 前（2960） | 後（9200） |
| --- | --- | --- |
| PC1 → SRV1 | Reply | Reply |
| PC2 → ゲートウェイ（10.221.10.1） | Reply | Reply |
| PC1 → PRN1 | PRN1（プリンター） | PRN1（プリンター） |
| PC1 → PRN1 の速さ | 94.6 Mbits/sec | 94.8 Mbits/sec |
| CAM1 → SRV1 | SRV1（録画サーバー） | SRV1（録画サーバー） |
| SRV1 → BR-SW1 の SNMP | BR-SW1.minato.local | BR-SW1.minato.local |
| BR-SW1 の syslog | br-sw1.log に入る | br-sw1.log に入る（Gi1/0/x のログ） |
| VTP の Revision（BR-SW1・BR-SW2） | 4・4 | 4・4 |
| プリンターのポート | Fa0/3 full 100 | Gi1/0/3 full 100 |
| PC のポート | a-full a-100 | a-full a-1000（速くなった） |

### 考えてみよう の答え（お題 221）

1. 機器の show の結果（いま実際に動いているもの）をもとにします。設計書は 2 年前のもので、そのあと足したカメラの VLAN 30 が書いてありません。設計書のとおりに作ると、トランクに VLAN 30 が通らず、カメラが止まります（お題 223-2）。設計書は、移行が終わったら、現行調査と新しい設定をもとに書き直します（機器名・ポート名・VLAN）。
2. Revision が大きい方の VLAN の情報で、ドメインの全スイッチが上書きされます。新しいスイッチに VLAN 30 がなければ、BR-SW2 からも VLAN 30 が消え、カメラのポートが inactive になります（お題 223-4）。Revision が 0 でも、つないだあとに BR-SW1 で VLAN を作ったり消したりすると、Revision が 1 つ上がって BR-SW2 にも配られます。VLAN を消せば、BR-SW2 からも消えます。つないだあとの VLAN の変更は、ふつうの変更作業として扱います。
3. その場で「戻すか、もう少し調べるか」で迷い、時間が延びて、朝の業務が始まっても直っていない、ということが起きます。戻し方を決めていないと、戻す作業でさらに間違えることもあります。戻す作業と確認にかかる時間を、作業の終わりの時刻から引いて、「この時刻までに判定基準を満たさなければ戻す」を決めておきます（60 分の作業なら、40 分で判定）。
4. 2960 で mls qos を有効にすると、全ポートが「信頼しない」になり、届いたパケットの DSCP を 0 に書きかえます。mls qos trust dscp を入れたアップリンク（BR-RTR と BR-SW2 から届くもの）だけは、DSCP をそのまま使います。つまり「PC が自分で付けたマークは消し、ルーターやスイッチから届いたマークは残す」という動きでした。9200 は初期で全ポートの DSCP を信頼するので、PC が付けたマークもそのまま通ります。同じ動きにしたいなら、アクセスポートに DSCP を 0 にする policy-map（例：policy-map PC-MARK-DOWN → class class-default → set dscp default を作り、Gi1/0/1〜1/0/3 に service-policy input PC-MARK-DOWN）を入れます。この支店では優先制御（キュー）を使っていないので今は影響が小さいですが、本社の QoS の設計と合わせて決めます。

### 変更課題の解答例（お題 221）

```
BR-SW1#configure terminal
BR-SW1(config)#interface GigabitEthernet1/0/4
BR-SW1(config-if)# description MEETING
BR-SW1(config-if)# switchport mode access
BR-SW1(config-if)# switchport access vlan 10
BR-SW1(config-if)# spanning-tree portfast
BR-SW1(config-if)# no shutdown
BR-SW1(config-if)#end
BR-SW1#show interfaces status
（略）
Gi1/0/4   MEETING            connected    10         a-full a-1000 RJ45
（略）
BR-SW1#write memory
```

PC4（10.221.10.14/24、ゲートウェイ 10.221.10.1）から ping 10.221.100.10 が届きます。ポート対応表には「（新規）PC4 → Gi1/0/4、VLAN 10、MEETING」の行を足します。

## 解答例 お題 222 インターネットの出口の FW の入れ替え（ASA → FortiGate）

### 1. 現行調査

ASA の設定（show running-config から、関係する部分）

```
interface Ethernet1/1
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.248
!
interface Ethernet1/2
 nameif inside
 security-level 100
 ip address 10.222.10.1 255.255.255.0
!
interface Ethernet1/3
 nameif dmz
 security-level 50
 ip address 10.222.20.1 255.255.255.0
!
object network INSIDE-NET
 subnet 10.222.10.0 255.255.255.0
object network WEB
 host 10.222.20.10
access-list OUTSIDE-IN extended permit tcp any object WEB eq www
arp timeout 14400
object network INSIDE-NET
 nat (inside,outside) dynamic interface
object network WEB
 nat (dmz,outside) static 203.0.113.3
access-group OUTSIDE-IN in interface outside
route outside 0.0.0.0 0.0.0.0 203.0.113.1 1
aaa authentication ssh console LOCAL
ssh 10.222.10.0 255.255.255.0 inside
username admin password ***** pbkdf2 privilege 15
policy-map global_policy
 class inspection_default
  （略）
  inspect icmp
```

```
HQ-FW#show nat detail
Auto NAT Policies (Section 2)
1 (dmz) to (outside) source static WEB 203.0.113.3
    translate_hits = 0, untranslate_hits = 0
    Source - Origin: 10.222.20.10/32, Translated: 203.0.113.3
2 (inside) to (outside) source dynamic INSIDE-NET interface
    translate_hits = 0, untranslate_hits = 0
    Source - Origin: 10.222.10.0/24, Translated: interface
HQ-FW#show access-list
（略）
access-list OUTSIDE-IN line 1 extended permit tcp any object WEB eq www (hitcnt=0) 0x1913acbc
  access-list OUTSIDE-IN line 1 extended permit tcp any host 10.222.20.10 eq www (hitcnt=0) 0xc21a4d9a
```

ISP-RTR は、ASA の外側の MAC で 203.0.113.2 と .3 を覚えています（.3 は、ASA が static NAT のアドレスとして ARP に答えている）。

```
ISP-RTR#show ip arp
Protocol  Address          Age (min)  Hardware Addr   Type   Interface
（略）
Internet  203.0.113.1              -   5254.00bd.0fc1  ARPA   GigabitEthernet0/0
Internet  203.0.113.2              0   5254.0020.9d4e  ARPA   GigabitEthernet0/0
Internet  203.0.113.3              7   5254.0020.9d4e  ARPA   GigabitEthernet0/0
```

いま通っている通信の一覧（ACL に書いていないものも）

| # | 通信 | ASA で通している設定 | NAT |
| --- | --- | --- | --- |
| 1 | 社内 → インターネット（全部） | セキュリティレベル（inside 100 → outside 0）。ping の戻りは inspect icmp | 送信元を 203.0.113.2（interface）に PAT |
| 2 | 外 → WEB の Web（80/tcp） | ACL OUTSIDE-IN（access-group で outside の入り口） | 宛先 203.0.113.3 → 10.222.20.10 |
| 3 | 社内 → WEB（全部） | セキュリティレベル（100 → 50） | なし |
| 4 | WEB → インターネット（全部） | セキュリティレベル（50 → 0） | 送信元を 203.0.113.3 に（static NAT は行きも帰りも） |
| 5 | 社内 → HQ-FW の SSH | ssh 10.222.10.0 255.255.255.0 inside、aaa authentication ssh console LOCAL | — |

切りかえ前の確認の結果：PC1 から ping 198.51.100.10・curl http://198.51.100.10（EXT-WEB（インターネットのサイト））・curl http://10.222.20.10（WEB（みなと商事の公開サイト））、CUST から curl http://203.0.113.3（WEB（みなと商事の公開サイト））、WEB から curl http://198.51.100.10（EXT-WEB（インターネットのサイト））。EXT-WEB のアクセスログでは、WEB からの通信は 203.0.113.3、PC1 からの通信は 203.0.113.2 から来ています。

### 2. 設定の変換

| ASA | FortiGate | 説明 |
| --- | --- | --- |
| Ethernet1/1 outside 203.0.113.2/29 | port1（alias outside、role wan）203.0.113.2/29、allowaccess ping | 外から管理はさせない |
| Ethernet1/2 inside 10.222.10.1/24 | port2（alias inside、role lan）10.222.10.1/24、allowaccess ping https ssh | 通信 5（社内からの管理） |
| Ethernet1/3 dmz 10.222.20.1/24 | port3（alias dmz、role dmz）10.222.20.1/24、allowaccess ping | — |
| object network INSIDE-NET | firewall address INSIDE-NET（10.222.10.0/24） | — |
| object network WEB | firewall address WEB-REAL（10.222.20.10/32） | 社内 → WEB・WEB → 外のポリシーで使う |
| nat (dmz,outside) static 203.0.113.3 | firewall vip VIP-WEB（extip 203.0.113.3、mappedip 10.222.20.10、extintf port1） | 外 → WEB は VIP をポリシーの宛先に。WEB → 外の送信元も extip になる（考えてみよう 4） |
| nat (inside,outside) dynamic interface | ポリシー 1 の set nat enable | 出ていく port1 のアドレス |
| セキュリティレベル 100 → 0 | ポリシー 1 inside-to-internet（port2 → port1、INSIDE-NET → all、ALL、NAT） | 通信 1 |
| セキュリティレベル 100 → 50 | ポリシー 2 inside-to-dmz（port2 → port3、INSIDE-NET → WEB-REAL、ALL） | 通信 3。ACL にないので忘れやすい |
| セキュリティレベル 50 → 0 | ポリシー 3 dmz-to-internet（port3 → port1、WEB-REAL → all、ALL、NAT） | 通信 4 |
| access-list OUTSIDE-IN permit tcp any object WEB eq www | ポリシー 4 internet-to-web（port1 → port3、all → VIP-WEB、HTTP） | 通信 2。宛先は VIP |
| inspect icmp | なし | FortiGate はポリシーで通した ping の戻りをステートフルに通す |
| route outside 0.0.0.0 0.0.0.0 203.0.113.1 | router static（gateway 203.0.113.1、device port1） | set dst を書かなければ 0.0.0.0/0 |
| username admin・aaa authentication ssh console LOCAL・ssh … inside | system admin admin（super_admin）、port2 の allowaccess ssh | 通信 5 |

FortiGate の設定（HQ-FW（新）のコンソールで貼る）

```
config system global
    set hostname "HQ-FW"
end
config system interface
    edit "port1"
        set alias "outside"
        set ip 203.0.113.2 255.255.255.248
        set allowaccess ping
        set role wan
    next
    edit "port2"
        set alias "inside"
        set ip 10.222.10.1 255.255.255.0
        set allowaccess ping https ssh
        set role lan
    next
    edit "port3"
        set alias "dmz"
        set ip 10.222.20.1 255.255.255.0
        set allowaccess ping
        set role dmz
    next
end
config system admin
    edit "admin"
        set accprofile "super_admin"
        set password Minato#Adm1n
    next
end
config firewall address
    edit "INSIDE-NET"
        set subnet 10.222.10.0 255.255.255.0
    next
    edit "WEB-REAL"
        set subnet 10.222.20.10 255.255.255.255
    next
end
config firewall vip
    edit "VIP-WEB"
        set extip 203.0.113.3
        set mappedip "10.222.20.10"
        set extintf "port1"
    next
end
config firewall policy
    edit 1
        set name "inside-to-internet"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "INSIDE-NET"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set nat enable
    next
    edit 2
        set name "inside-to-dmz"
        set srcintf "port2"
        set dstintf "port3"
        set srcaddr "INSIDE-NET"
        set dstaddr "WEB-REAL"
        set action accept
        set schedule "always"
        set service "ALL"
    next
    edit 3
        set name "dmz-to-internet"
        set srcintf "port3"
        set dstintf "port1"
        set srcaddr "WEB-REAL"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set nat enable
    next
    edit 4
        set name "internet-to-web"
        set srcintf "port1"
        set dstintf "port3"
        set srcaddr "all"
        set dstaddr "VIP-WEB"
        set action accept
        set schedule "always"
        set service "HTTP"
    next
end
config router static
    edit 1
        set gateway 203.0.113.1
        set device "port1"
    next
end
```

事前投入の確認（show は FortiOS の設定の形で出る。uuid は機器が付ける）

```
HQ-FW # show firewall policy
config firewall policy
    edit 1
        set name "inside-to-internet"
        set uuid 293872ad-bcad-512d-0a50-d3e8f90dd470
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "INSIDE-NET"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set nat enable
    next
（edit 2〜4 も同じ形）
end
HQ-FW # show firewall vip
config firewall vip
    edit "VIP-WEB"
        set uuid a224492f-a46a-5189-6039-e26b7b5b79d3
        set extip 203.0.113.3
        set mappedip "10.222.20.10"
        set extintf "port1"
    next
end
HQ-FW # show router static
config router static
    edit 1
        set gateway 203.0.113.1
        set device "port1"
    next
end
HQ-FW # get router info routing-table all
Codes: K - kernel, C - connected, S - static, R - RIP, B - BGP
（略）
Routing table for VRF=0
```

ケーブルをつなぐ前なので、ルーティングテーブルには何も出ません（ポートが down）。

### 3. 切替手順書

| 目安 | 手順 | 確認 |
| --- | --- | --- |
| 前日まで | ISP に切りかえの日時を伝える。「当日、ISP-RTR の 203.0.113.2 と .3 の ARP を消してもらう」ことを頼み、電話の受付先を確かめる | ISP の受付番号・担当 |
| 0 分 | 作業を始める連絡（社内・公開サイトの担当） | — |
| 5 分 | 切りかえ前の確認（1. の結果）をもう一度して残す | 同じ結果 |
| 10 分 | ケーブルを差しかえる：ISP-SW の Fa0/2 → port1、IN-SW の Fa0/1 → port2、DMZ-SW の Fa0/1 → port3 | get router info routing-table all に S* 0.0.0.0/0 と C 3 本 |
| 15 分 | ISP に電話して、ISP-RTR の ARP（203.0.113.2・.3）を消してもらう | ISP-RTR の show ip arp で .2・.3 が FortiGate の MAC |
| 20 分 | 判定（下の判定基準） | すべて満たす |
| 35 分 | 判定基準を満たせなければ、切り戻しを始める | — |
| 50 分 | 作業を終える連絡。ASA は電源を切って保管する | — |

判定基準：要件の 1〜5 が通る（PC1 → EXT-WEB の Web と ping、CUST → http://203.0.113.3、PC1 → WEB の Web と ping、WEB → EXT-WEB の Web、PC1 から ssh -l admin 10.222.10.1）。外から WEB の Web 以外は通らない（CUST から ping 203.0.113.3 が届かない）。

切り戻し：ケーブル 3 本を ASA のポート（Ethernet1/1・1/2・1/3）に戻し、ISP にもう一度 ARP（.2・.3）を消してもらう。戻したあとに 1. の確認をする。

### 4. 当日の作業の出力

ケーブルを差しかえた直後：社内からは通るが、外から公開サイトが見えず、WEB から外にも出られません。

```
C:\>curl http://198.51.100.10
EXT-WEB（インターネットのサイト）

C:\>curl http://10.222.20.10
WEB（みなと商事の公開サイト）

[root@web ~]# curl -s -m 3 http://198.51.100.10
（何も返らない）
[root@cust ~]# curl -s -m 5 http://203.0.113.3; echo "終了コード $?"
終了コード 28
```

FortiGate の debug flow で CUST からの通信を見ても、何も出ません（パケットが FortiGate まで来ていない）。

```
HQ-FW # diagnose debug reset
HQ-FW # diagnose debug flow filter addr 198.51.100.20
HQ-FW # diagnose debug flow show function-name enable
show function name
HQ-FW # diagnose debug flow trace start 20
HQ-FW # diagnose debug enable
（CUST から curl しても、何も表示されない）
```

ISP-RTR の ARP：203.0.113.2 は FortiGate の MAC に変わったが、203.0.113.3 は ASA の MAC のまま

```
ISP-RTR#show ip arp
Protocol  Address          Age (min)  Hardware Addr   Type   Interface
（略）
Internet  203.0.113.2              0   5254.00de.a3c3  ARPA   GigabitEthernet0/0
Internet  203.0.113.3              7   5254.0020.9d4e  ARPA   GigabitEthernet0/0
```

原因：ISP-RTR は、203.0.113.3 宛てのパケット（CUST から公開サイトへ、EXT-WEB から WEB への戻り）を、ARP に残っている ASA の MAC に送っている。ASA はもうつながっていないので、パケットは捨てられる。.2 が直ったのは、FortiGate が ISP-RTR（203.0.113.1）を ARP で問い合わせたとき、送信元の .2 と FortiGate の MAC が ISP-RTR に届き、ISP-RTR が自分の ARP を書きかえたから。VIP の .3 については、FortiGate は自分から何も送らないので、古いままになる（Cisco の ARP は 4 時間残る）。

対処：ISP に、ISP-RTR の 203.0.113.3 の ARP を消してもらう。

```
ISP-RTR#clear ip arp 203.0.113.3
```

```
[root@cust ~]# curl -s -m 5 http://203.0.113.3
WEB（みなと商事の公開サイト）
[root@web ~]# curl -s -m 3 http://198.51.100.10
EXT-WEB（インターネットのサイト）
```

このときの debug flow（VIP で宛先を変え、ポリシー 4 で許可）

```
id=65308 trace_id=1 func=print_pkt_detail line=5939 msg="vd-root:0 received a packet(proto=6, 198.51.100.20:49278->203.0.113.3:80) tun_id=0.0.0.0 from port1. flag [S], seq 3790154622, ack 0, win 64240"
id=65308 trace_id=1 func=init_ip_session_common line=6120 msg="allocate a new session-0001a2b1, tun_id=0.0.0.0"
id=65308 trace_id=1 func=get_new_addr line=1219 msg="find DNAT: IP-10.222.20.10, port-80"
id=65308 trace_id=1 func=fw_pre_route_handler line=183 msg="VIP-10.222.20.10:80, outdev-port3"
id=65308 trace_id=1 func=__ip_session_run_tuple line=3533 msg="DNAT 203.0.113.3:80->10.222.20.10:80"
id=65308 trace_id=1 func=vf_ip_route_input_common line=2612 msg="find a route: flag=04000000 gw-10.222.20.10 via port3"
id=65308 trace_id=1 func=fw_forward_handler line=997 msg="Allowed by Policy-4:"
id=65308 trace_id=2 func=print_pkt_detail line=5939 msg="vd-root:0 received a packet(proto=6, 10.222.20.10:80->198.51.100.20:49278) tun_id=0.0.0.0 from port3. flag [S.], seq 2215894112, ack 3790154623, win 65160"
id=65308 trace_id=2 func=resolve_ip_tuple_fast line=5859 msg="Find an existing session, id-0001a2b1, reply direction"
HQ-FW # diagnose debug disable
HQ-FW # diagnose debug reset
```

### 5. 前後比較

| 確認 | 前（ASA） | 後（FortiGate） |
| --- | --- | --- |
| PC1 → EXT-WEB の Web・ping | 通る | 通る |
| CUST → http://203.0.113.3 | 通る | 通る（ISP-RTR の ARP を消したあと） |
| PC1 → WEB の Web・ping | 通る | 通る |
| WEB → EXT-WEB の Web | 通る（送信元 203.0.113.3） | 通る（送信元 203.0.113.3。ARP を消したあと） |
| PC1 → EXT-WEB の送信元 | 203.0.113.2 | 203.0.113.2 |
| PC1 → HQ-FW の SSH | 入れる | 入れる（admin） |
| CUST → ping 203.0.113.3 | 届かない | 届かない |

### 考えてみよう の答え（お題 222）

1. ISP-RTR の ARP に、203.0.113.3 の MAC として ASA の MAC が残っていたからです。外から公開サイトへの通信も、WEB から外への通信の戻りも、宛先が 203.0.113.3 なので、ISP-RTR はもういない ASA に送っていました。203.0.113.2 は、FortiGate が ISP-RTR（.1）を ARP で問い合わせたとき（社内から外へ出る通信を送るため）に、その ARP の送信元（.2 と FortiGate の MAC）で ISP-RTR の ARP が書きかわったので、困りませんでした。VIP の .3 は、FortiGate が自分から ARP を出すことがないので、ISP-RTR の古い情報が 4 時間（Cisco の初期値）残ります。debug flow に何も出ないのは、パケットが FortiGate に届いていないということなので、FortiGate より手前（ISP-RTR）を調べます。
2. FortiGate から、VIP のアドレスの gratuitous ARP（GARP）を出す方法があります。VIP に set gratuitous-arp-interval 10 を入れると、10 秒ごとに 203.0.113.3 の GARP を出し、ISP-RTR の ARP が FortiGate の MAC に書きかわります。注意点：直ったら 0（初期値、出さない）に戻すこと（出し続けると、回線に余計な通信が流れ続ける）。ISP の機器が GARP を受け入れる設定であることが前提です（受け入れない機器もあるので、ISP への依頼が確実）。

```
HQ-FW # config firewall vip
HQ-FW (vip) # edit "VIP-WEB"
HQ-FW (VIP-WEB) # set gratuitous-arp-interval 10
HQ-FW (VIP-WEB) # next
HQ-FW (vip) # end
（ISP-RTR）
ISP-RTR#show ip arp 203.0.113.3
Protocol  Address          Age (min)  Hardware Addr   Type   Interface
Internet  203.0.113.3              0   5254.00de.a3c3  ARPA   GigabitEthernet0/0
（直ったら 0 に戻す）
HQ-FW (VIP-WEB) # set gratuitous-arp-interval 0
```

3. 起きます。ASA に戻すと、今度は ISP-RTR の ARP に FortiGate の MAC が残ります。ASA も、ケーブルをつないだだけでは .3 の GARP を出しません。切り戻しの手順にも「ISP に .2・.3 の ARP を消してもらう」を書き、ISP にも「切り戻すときにも頼むことがある」と前もって伝えておきます。
4. FortiGate でも 203.0.113.3 です。ポリシー 3（dmz-to-internet）は NAT が有効で、出ていくインターフェース（port1）が VIP の extintf と同じなので、VIP の実サーバー（10.222.20.10）から出る通信の送信元は、VIP の外のアドレス（extip）になります。社内の PC（ポリシー 1）は、ふつうどおり port1 のアドレス（.2）です。EXT-WEB のアクセスログで確かめられます。

```
[root@ext-web ~]# tail -n 2 /var/log/httpd/access_log
203.0.113.3 - - [23/Dec/2026:08:33:45 +0900] "GET / HTTP/1.1" 200 20 "-" "curl/7.76.1"
203.0.113.2 - - [23/Dec/2026:08:33:45 +0900] "GET / HTTP/1.1" 200 20 "-" "curl/8.4.0"
```

外のサイトが送信元のアドレスで許可を決めているとき（取引先の API など）は、入れ替えの前後で送信元が変わらないことを、相手先のログや前後比較で確かめます。ポリシーに IP プールを付けたり、VIP の extintf を変えたりすると、送信元が変わることがあるので気をつけます。

### 変更課題の解答例（お題 222）

```
HQ-FW # config firewall address
HQ-FW (address) # edit "MONITOR"
HQ-FW (MONITOR) # set subnet 198.51.100.10 255.255.255.255
HQ-FW (MONITOR) # next
HQ-FW (address) # end
HQ-FW # config firewall policy
HQ-FW (policy) # edit 5
HQ-FW (5) # set name "monitor-ping-web"
HQ-FW (5) # set srcintf "port1"
HQ-FW (5) # set dstintf "port3"
HQ-FW (5) # set srcaddr "MONITOR"
HQ-FW (5) # set dstaddr "VIP-WEB"
HQ-FW (5) # set action accept
HQ-FW (5) # set schedule "always"
HQ-FW (5) # set service "PING"
HQ-FW (5) # next
HQ-FW (policy) # end
```

EXT-WEB から ping -c 2 203.0.113.3 が届き（0% packet loss）、CUST からは届きません（100% packet loss）。debug flow（filter addr 198.51.100.10、filter proto 1）には、DNAT のあとに Allowed by Policy-5: が出ます。

```
id=65308 trace_id=1 func=fw_pre_route_handler line=183 msg="VIP-10.222.20.10:0, outdev-port3"
id=65308 trace_id=1 func=__ip_session_run_tuple line=3533 msg="DNAT 203.0.113.3:8->10.222.20.10:8"
id=65308 trace_id=1 func=vf_ip_route_input_common line=2612 msg="find a route: flag=04000000 gw-10.222.20.10 via port3"
id=65308 trace_id=1 func=fw_forward_handler line=997 msg="Allowed by Policy-5:"
```

## 解答例 お題 223 障害対応 切りかえのあとのトラブル

| 件 | 原因 | 直し方 |
| --- | --- | --- |
| 223-1 | 業者さんが、PC2 のケーブルを Gi1/0/3（VLAN 20）に、PRN1 のケーブルを Gi1/0/2（VLAN 10）に挿した（入れ違い） | ポート対応表どおりに差し直す（PC2 → Gi1/0/2、PRN1 → Gi1/0/3） |
| 223-2 | 2 年前の設計書をもとに作ったので、トランクの allowed vlan が 10,20,99（VLAN 30 がない） | Gi1/1/1・1/1/2 に switchport trunk allowed vlan add 30 |
| 223-3 | プリンターのポート（Gi1/0/3）に speed 100・duplex full を入れ忘れた。スイッチは自動、プリンターは固定なので、スイッチが半二重になった（デュプレックスの不一致） | Gi1/0/3 に speed 100・duplex full |
| 223-4 | 検証室で VTP サーバーとして使ったスイッチ（Revision 14、VLAN 30 なし）を、そのままつないだ。BR-SW2 の VLAN が上書きされ、VLAN 30 が消えた | BR-SW1（VTP サーバー）で vlan 30（name CAMERA）を作り直す。VLAN 20 の名前も PRINTER に戻す |
| 223-5 | ポリシー 4 の宛先を、VIP（VIP-WEB）から実アドレス（WEB-REAL）に変えてしまった。DNAT のあと、どのポリシーにも当たらず policy 0 で落ちる | ポリシー 4 の dstaddr を VIP-WEB に戻す |
| 223-6 | ASA ではセキュリティレベル（100 → 50）で通っていた inside → dmz を、FortiGate のポリシーに直し忘れた | ポリシー inside-to-dmz（port2 → port3）を足す |

### 223-1

切り分け

1. PC2 はアドレスもゲートウェイも正しいのに、ゲートウェイに届かない。PC1 から PRN1 にも届かない

```
C:\>ipconfig
（略）
   IPv4 Address....................: 10.221.10.12
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: ::
                                     10.221.10.1
C:\>ping 10.221.10.1
（略）
    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),
```

2. BR-SW1 で、どのポートに、だれの MAC があるかを見る。Gi1/0/2（VLAN 10）に PRN1 の MAC（PRN1 の ip link で 52:54:00:dd:dd:15）、Gi1/0/3（VLAN 20）に PC2 の MAC がある。Gi1/0/2 は a-half a-100（PRN1 の固定と自動の組み合わせ）

```
BR-SW1#show interfaces status
（略）
Gi1/0/2   PC2                connected    10         a-half  a-100 RJ45
Gi1/0/3   PRN1               connected    20         full      100 RJ45
（略）
BR-SW1#show mac address-table
（略）
  10    5254.00dd.dd15    DYNAMIC     Gi1/0/2
  20    5254.0060.f00c    DYNAMIC     Gi1/0/3
```

原因：PC2 と PRN1 のケーブルが入れ違っている。PC2 は VLAN 20 に、PRN1 は VLAN 10 に入ってしまった。旧のポートの番号のラベルだけを見て差したため、Fa0/2 と Fa0/3 の行を読み違えた。

対処：ポート対応表どおりに差し直す（PC2 → Gi1/0/2、PRN1 → Gi1/0/3）。

```
C:\>ping 10.221.10.1
Reply from 10.221.10.1: bytes=32 time=2ms TTL=255
C:\>curl http://10.221.20.50
PRN1（プリンター）
```

再発防止：ケーブルに、新しいポートの番号のラベルを差しかえの前に付ける。差しかえたあとの確認に、show interfaces status（説明・VLAN・速さ）と show mac address-table（だれがどのポートか）を入れる。

### 223-2

切り分け

1. CAM1 からゲートウェイ（10.221.30.1）に届かない

```
[root@cam1 ~]# ping -c 2 10.221.30.1
（略）
2 packets transmitted, 0 received, 100% packet loss, time 1003ms
```

2. BR-SW1 のトランクに VLAN 30 がない（BR-SW2 の Gi0/1 は 10,20,30,99）

```
BR-SW1#show interfaces trunk
（略）
Port        Vlans allowed on trunk
Gi1/1/1     10,20,99
Gi1/1/2     10,20,99
```

原因：新しい設定を 2 年前の設計書から作ったため、去年足したカメラの VLAN 30 がトランクから抜けた。BR-SW2 からの VLAN 30 は、BR-SW1 で止まって BR-RTR に届かない。

対処：

```
BR-SW1(config)#interface range GigabitEthernet1/1/1 - 2
BR-SW1(config-if-range)#switchport trunk allowed vlan add 30
BR-SW1(config-if-range)#end
BR-SW1#show interfaces trunk
（略）
Port        Vlans allowed on trunk
Gi1/1/1     10,20,30,99
Gi1/1/2     10,20,30,99
BR-SW1#write memory
[root@cam1 ~]# curl -s -m 3 http://10.221.100.10
SRV1（録画サーバー）
```

再発防止：設定は機器の show（現行調査）から作る。設計書はそのあとに直す。前後比較に「カメラから録画サーバー」を入れる（PC だけの確認では見つからない）。

### 223-3

切り分け

1. Gi1/0/3（PRN1）が a-half（自動で半二重）。印刷（iperf3）が 3 Mbits/sec ほど。印刷のあとに見ると、collision と late collision が増えている

```
BR-SW1#show interfaces status
（略）
Gi1/0/3   PRN1               connected    20         a-half  a-100 RJ45
C:\>iperf3 -c 10.221.20.50 -t 3
（略）
[  5]   0.00-3.00   sec  1.07 MBytes  3.00 Mbits/sec   155             sender
[  5]   0.00-3.04   sec  1.07 MBytes  2.96 Mbits/sec                  receiver
BR-SW1#show interfaces GigabitEthernet1/0/3 | include collision|errors|duplex
  Half-duplex, 100Mb/s, link type is auto, media type is 10/100/1000BaseTX
     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored
     162 output errors, 162 collisions, 0 interface resets
     0 babbles, 54 late collision, 0 deferred
```

2. 旧の設定（Fa0/3 に speed 100・duplex full）と比べると、新しい Gi1/0/3 にはない

原因：プリンター側は 100M 全二重に固定、スイッチ側は自動。自動の側は相手の速さ（100M）は分かるが、相手が自動のやりとりに答えないので全二重かどうか分からず、半二重になる（デュプレックスの不一致）。半二重の側で衝突（late collision）が起きて、送り直しが増え、とても遅くなる。

対処：

```
BR-SW1(config)#interface GigabitEthernet1/0/3
BR-SW1(config-if)#speed 100
BR-SW1(config-if)#duplex full
BR-SW1(config-if)#end
BR-SW1#show interfaces status
（略）
Gi1/0/3   PRN1               connected    20         full      100 RJ45
C:\>iperf3 -c 10.221.20.50 -t 3
（略）
[  5]   0.00-3.04   sec  34.4 MBytes  94.9 Mbits/sec                  receiver
```

再発防止：設定の変換で、旧のポートごとの設定（speed・duplex など）を 1 行ずつ確かめる。前後比較に、印刷の速さ（iperf3）を入れる。プリンターを自動にできる機種に替えるときは、両側を自動にそろえる。

### 223-4

切り分け

1. BR-SW2 の CAM1 のポート（Fa0/2）が inactive。BR-SW2 にも BR-SW1 にも VLAN 30 がない。BR-SW1 の VLAN 20 の名前が VLAN0020。2 台とも Revision 14（切りかえ前は 4）

```
BR-SW2#show interfaces status
（略）
Fa0/2     CAM1               inactive     30         a-full  a-100 10/100BaseTX
BR-SW2#show vlan brief
（略）
10   USER                             active    Fa0/1
20   VLAN0020                         active    
99   MGMT                             active    
BR-SW2#show vtp status
（略）
VTP Operating Mode                : Client
（略）
Configuration Revision            : 14
BR-SW1#show vtp status
（略）
VTP Operating Mode                : Server
Configuration Revision            : 14
```

原因：新しいスイッチを検証室で VTP サーバー（ドメイン MINATO-BR）として使い、VLAN を作ったり消したりしたので Revision が 14 まで上がっていた。VLAN の情報には 10 と 99 しかなかった（VLAN 20 は、Gi1/0/3 に switchport access vlan 20 を入れたとき VLAN0020 という名前で自動で作られた）。Revision 4 の BR-SW2 より大きいので、つないだとたん BR-SW2 の VLAN が上書きされ、VLAN 30 が消えた。インターフェースの設定（switchport access vlan 30）は残っているが、VLAN がないのでポートが inactive になる。トランクの allowed vlan は正しいので、トランクを見ても分からない。

対処：VTP サーバーの BR-SW1 で VLAN 30 を作り直し、VLAN 20 の名前も戻す（Revision が上がって BR-SW2 に配られる）。

```
BR-SW1(config)#vlan 30
BR-SW1(config-vlan)# name CAMERA
BR-SW1(config-vlan)#vlan 20
BR-SW1(config-vlan)# name PRINTER
BR-SW1(config-vlan)#exit
BR-SW2#show vlan brief
（略）
20   PRINTER                          active    
30   CAMERA                           active    Fa0/2
BR-SW2#show vtp status
（略）
Configuration Revision            : 16
BR-SW2#show interfaces status
（略）
Fa0/2     CAM1               connected    30         a-full  a-100 10/100BaseTX
[root@cam1 ~]# curl -s -m 3 http://10.221.100.10
SRV1（録画サーバー）
```

再発防止：検証に使ったスイッチは、本番につなぐ前に vtp mode transparent にして Revision を 0 にする（そのあとサーバーに戻しても 0 のまま）。つなぐ直前に show vtp status で Revision 0 を確かめる手順を、切替手順書に入れる。

### 223-5

切り分け

1. CUST から公開サイトに届かない。debug flow では、DNAT（10.222.20.10）のあと policy 0 で拒否されている

```
[root@cust ~]# curl -s -m 5 http://203.0.113.3; echo "終了コード $?"
終了コード 28
HQ-FW # diagnose debug flow filter addr 198.51.100.20
HQ-FW # diagnose debug flow show function-name enable
HQ-FW # diagnose debug flow trace start 10
HQ-FW # diagnose debug enable
id=65308 trace_id=1 func=print_pkt_detail line=5939 msg="vd-root:0 received a packet(proto=6, 198.51.100.20:49194->203.0.113.3:80) tun_id=0.0.0.0 from port1. flag [S], seq 3790154622, ack 0, win 64240"
id=65308 trace_id=1 func=init_ip_session_common line=6120 msg="allocate a new session-0001a2b1, tun_id=0.0.0.0"
id=65308 trace_id=1 func=get_new_addr line=1219 msg="find DNAT: IP-10.222.20.10, port-80"
id=65308 trace_id=1 func=vf_ip_route_input_common line=2612 msg="find a route: flag=04000000 gw-10.222.20.10 via port3"
id=65308 trace_id=1 func=fw_forward_handler line=815 msg="Denied by forward policy check (policy 0)"
HQ-FW # diagnose debug disable
```

2. ポリシー 4 の宛先が実アドレスの WEB-REAL になっている

```
HQ-FW # show firewall policy 4
config firewall policy
    edit 4
        set name "internet-to-web"
        set uuid 81d27211-41f6-51d6-a542-c32faa0be57b
        set srcintf "port1"
        set dstintf "port3"
        set srcaddr "all"
        set dstaddr "WEB-REAL"
        set action accept
        set schedule "always"
        set service "HTTP"
    next
end
```

原因：名前と並びをそろえる作業のとき、ポリシー 4 の宛先を「実アドレスの方が分かりやすい」と WEB-REAL に変えた。FortiGate では、VIP で宛先を変える通信は、宛先に VIP を書いたポリシーにしか当たらない（ASA 8.3 以降の ACL は実アドレスで書くので、ASA に慣れていると間違えやすい）。VIP は作ってあるので DNAT は行われるが、許すポリシーがなく policy 0（暗黙の拒否）で落ちる。

対処：

```
HQ-FW # config firewall policy
HQ-FW (policy) # edit 4
HQ-FW (4) # set dstaddr "VIP-WEB"
HQ-FW (4) # next
HQ-FW (policy) # end
[root@cust ~]# curl -s -m 5 http://203.0.113.3
WEB（みなと商事の公開サイト）
```

再発防止：ポリシーを直す作業も変更作業として扱い、作業のあとに外からの確認（CUST から curl）を入れる。ASA と FortiGate の書き方の違い（外からの宛先は VIP）を手順書に書いておく。

### 223-6

切り分け

1. PC1 から WEB だけ届かない（インターネットは使える）。debug flow では、PC1 → WEB が policy 0 で拒否されている

```
C:\>ping 10.222.20.10
（略）
    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),
C:\>curl http://198.51.100.10
EXT-WEB（インターネットのサイト）
id=65308 trace_id=1 func=print_pkt_detail line=5939 msg="vd-root:0 received a packet(proto=1, 10.222.10.11:1->10.222.20.10:2048) tun_id=0.0.0.0 from port2. type=8, code=0, id=1, seq=1."
id=65308 trace_id=1 func=init_ip_session_common line=6120 msg="allocate a new session-0001a2b1, tun_id=0.0.0.0"
id=65308 trace_id=1 func=vf_ip_route_input_common line=2612 msg="find a route: flag=04000000 gw-10.222.20.10 via port3"
id=65308 trace_id=1 func=fw_forward_handler line=815 msg="Denied by forward policy check (policy 0)"
```

2. show firewall policy に port2 → port3 のポリシーがない（edit 1・3・4 だけ）

原因：ASA では、inside（100）→ dmz（50）はセキュリティレベルで通っていて、ACL には書いてなかった。ACL だけを見て FortiGate のポリシーを作ったので、この通信のポリシーがない。FortiGate は書いたポリシーしか通さない。

対処：

```
HQ-FW # config firewall policy
HQ-FW (policy) # edit 2
HQ-FW (2) # set name "inside-to-dmz"
HQ-FW (2) # set srcintf "port2"
HQ-FW (2) # set dstintf "port3"
HQ-FW (2) # set srcaddr "INSIDE-NET"
HQ-FW (2) # set dstaddr "WEB-REAL"
HQ-FW (2) # set action accept
HQ-FW (2) # set schedule "always"
HQ-FW (2) # set service "ALL"
HQ-FW (2) # next
HQ-FW (policy) # end
C:\>ping 10.222.20.10
Reply from 10.222.20.10: bytes=32 time=2ms TTL=127
C:\>curl http://10.222.20.10
WEB（みなと商事の公開サイト）
```

再発防止：現行調査で「ACL に書いていないが、セキュリティレベルで通っている通信」も一覧にする（インターフェースの組み合わせごとに、高い → 低いを全部書き出す）。前後比較に、その一覧の通信を全部入れる。
