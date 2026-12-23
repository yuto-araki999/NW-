## 解答例 お題 238 Nexus の vPC と VXLAN EVPN でサーバーのネットワークをつくる

出力はシミュレーターのものです（時刻・MAC アドレス・hash はラボ用の値です）。長い出力は（略）で省いています。設定は、コンソールで `configure terminal` のあとに入れ、最後に `end` と `copy running-config startup-config` です（下の設定では、プロンプトと字下げを省いたところがあります）。

### 1. いま（アンダーレイだけ）

```
LEAF1# show ip route
IP Route Table for VRF "default"
'*' denotes best ucast next-hop
'**' denotes best mcast next-hop
'[x/y]' denotes [preference/metric]
'%<string>' in via output denotes VRF <string>

10.0.0.1/32, ubest/mbest: 1/0
    *via 10.1.1.0, Eth1/49, [110/2], 00:00:00, ospf-UNDERLAY, intra
10.0.0.11/32, ubest/mbest: 2/0, attached
    *via 10.0.0.11, Lo0, [0/0], 00:00:00, local
    *via 10.0.0.11, Lo0, [0/0], 00:00:00, direct
（略：10.0.0.12・10.0.0.13・10.0.1.12・10.0.1.13 も ospf-UNDERLAY）

LEAF1# show ip ospf neighbors
 OSPF Process ID UNDERLAY VRF default
 Total number of neighbors: 1
 Neighbor ID     Pri State            Up Time  Address         Interface
 10.0.0.1          1 FULL/ -          00:00:00 10.1.1.0        Eth1/49

LEAF1# show running-config | include feature
feature ospf
```

- アンダーレイ（OSPF）は動いていて、ほかのリーフの loopback0・loopback1 が見える
- 機能は ospf だけ。vPC も VXLAN もない。SRV1 から SRV2 には届かない

機能を入れないと、そのコマンドは使えません。工場出荷のポートはレイヤー 3 です。

```
LEAF1(config)# vpc domain 10
% （シミュレータ）この行は feature vpc を入れてから使えます（実機では、機能を入れていないと、このコマンド自体が見つからないエラーになります）
LEAF1(config)# interface ethernet1/1
LEAF1(config-if)# switchport mode trunk
% （シミュレータ）Ethernet1/1 はレイヤー 3 のポートです（工場出荷の N9K のポートはレイヤー 3）。先に switchport を入れます
```

### 2. LEAF1 の設定

```
feature bgp
feature fabric forwarding
feature interface-vlan
feature vn-segment-vlan-based
feature lacp
feature vpc
feature nv overlay
nv overlay evpn
fabric forwarding anycast-gateway-mac 2020.0000.00aa
vlan 10
  name SERVER-A
  vn-segment 10010
vlan 500
  name L3VNI-TENANT-A
  vn-segment 50000
vrf context TENANT-A
  vni 50000
  rd auto
  address-family ipv4 unicast
    route-target both auto
    route-target both auto evpn
vpc domain 10
  peer-switch
  role priority 10
  peer-keepalive destination 172.16.0.2 source 172.16.0.1 vrf management
  peer-gateway
interface Vlan10
  no shutdown
  vrf member TENANT-A
  ip address 192.168.10.1/24
  fabric forwarding mode anycast-gateway
interface Vlan500
  description L3VNI TENANT-A
  no shutdown
  vrf member TENANT-A
  ip forward
interface Ethernet1/53-54
  description vPC peer-link
  switchport
  switchport mode trunk
  switchport trunk allowed vlan 10,500
  channel-group 1 mode active
  no shutdown
interface port-channel1
  description vPC peer-link
  spanning-tree port type network
  vpc peer-link
interface Ethernet1/1
  description ACC1 Gi1/0/1
  switchport
  switchport mode trunk
  switchport trunk allowed vlan 10
  channel-group 11 mode active
  no shutdown
interface port-channel11
  description ACC1
  vpc 11
interface nve1
  no shutdown
  host-reachability protocol bgp
  source-interface loopback1
  member vni 10010
    ingress-replication protocol bgp
  member vni 50000 associate-vrf
interface loopback1
  ip address 10.0.1.112/32 secondary
router bgp 65000
  router-id 10.0.0.11
  address-family l2vpn evpn
  neighbor 10.0.0.1
    remote-as 65000
    update-source loopback0
    address-family l2vpn evpn
      send-community
      send-community extended
  vrf TENANT-A
    address-family ipv4 unicast
      advertise l2vpn evpn
evpn
  vni 10010 l2
    rd auto
    route-target import auto
    route-target export auto
```

- Eth1/53-54 に `channel-group 1` を入れると、port-channel1 ができます。メンバーの switchport の設定は、port-channel1 にも入ります（port-channel 側を変えると、メンバーにも入る）
- LEAF2 は、`role priority 20`、`peer-keepalive destination 172.16.0.1 source 172.16.0.2 vrf management`、`description ACC1 Gi1/0/2`、`router-id 10.0.0.12` のほかは同じです（VIP の 10.0.1.112 も同じ）

### 3. vPC を確かめる

```
LEAF2# show vpc brief
Legend:
                (*) - local vPC is down, forwarding via vPC peer-link

vPC domain id                     : 10
Peer status                       : peer adjacency formed ok
vPC keep-alive status             : peer is alive
Configuration consistency status  : success
Per-vlan consistency status       : success
Type-2 consistency status         : success
vPC role                          : secondary
Number of vPCs configured         : 1
Peer Gateway                      : Enabled
（略）

vPC Peer-link status
---------------------------------------------------------------------
id    Port   Status Active vlans
--    ----   ------ -------------------------------------------------
1     Po1    up     10,500

vPC status
----------------------------------------------------------------------------
Id    Port          Status Consistency Reason                Active vlans
--    ------------  ------ ----------- ------                ---------------
11    Po11          up     success     success               10

LEAF2# show port-channel summary
（略：Flags）
Group Port-       Type     Protocol  Member Ports
      Channel
--------------------------------------------------------------------------------
1     Po1(SU)     Eth      LACP      Eth1/53(P)   Eth1/54(P)
11    Po11(SU)    Eth      LACP      Eth1/1(P)

ACC1# show etherchannel summary
（略）
1      Po1(SU)       LACP        Gi1/0/1(P)  Gi1/0/2(P)
```

LEAF2 は role priority 20 なので secondary。ACC1 は、LEAF1 と LEAF2 を 1 台の相手と見て、2 本とも束ねます（P）。

### 4. LEAF3 の設定

LEAF1 とのちがいは、vPC がない（feature lacp・vpc、vpc domain、port-channel、VIP がない）こと、VLAN 20 がある（VNI 10020・Vlan20・nve1 と evpn の 10020）こと、サーバーのポートです。

```
interface Ethernet1/1
  description SRV2
  switchport
  switchport access vlan 10
  spanning-tree port type edge
  no shutdown
interface Ethernet1/2
  description SRV3
  switchport
  switchport access vlan 20
  spanning-tree port type edge
  no shutdown
interface nve1
  no shutdown
  host-reachability protocol bgp
  source-interface loopback1
  member vni 10010
    ingress-replication protocol bgp
  member vni 10020
    ingress-replication protocol bgp
  member vni 50000 associate-vrf
```

### 5. VXLAN EVPN を確かめる

```
LEAF1# show bgp l2vpn evpn summary
BGP summary information for VRF default, address family L2VPN EVPN
BGP router identifier 10.0.0.11, local AS number 65000
BGP table version is 26, L2VPN EVPN config peers 1, capable peers 1

Neighbor        V    AS    MsgRcvd    MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd
10.0.0.1        4 65000          3          3       26    0    0 00:00:00 3

LEAF1# show nve peers
Interface Peer-IP                                 State LearnType Uptime   Router-Mac
--------- --------------------------------------  ----- --------- -------- -----------------
nve1      10.0.1.13                               Up    CP        00:00:00 5254.008b.f2e4

LEAF1# show nve vni
（略：Codes）
Interface VNI      Multicast-group   State Mode Type [BD/VRF]      Flags
--------- -------- ----------------- ----- ---- ------------------ -----
nve1      10010    UnicastBGP        Up    CP   L2 [10]
nve1      50000    n/a               Up    CP   L3 [TENANT-A]

LEAF1# show l2route evpn mac all
（略：Flags）
Topology    Mac Address    Prod   Flags         Seq No     Next-Hops
----------- -------------- ------ ------------- ---------- ----------------
10          5254.0082.9a4b Local  L,            0          Po11
10          5254.00a4.9bde BGP    SplRcv        0          10.0.1.13 (Label: 10010)

LEAF1# show ip route vrf TENANT-A
（略：見出し）
192.168.10.0/24, ubest/mbest: 1/0, attached
    *via 192.168.10.1, Vlan10, [0/0], 00:00:00, direct
（略）
192.168.10.12/32, ubest/mbest: 1/0
    *via 10.0.1.13%default, [200/0], 00:00:00, bgp-65000, internal, tag 65000, segid: 50000 tunnelid: 0xa00010d encap: VXLAN
192.168.20.13/32, ubest/mbest: 1/0
    *via 10.0.1.13%default, [200/0], 00:00:00, bgp-65000, internal, tag 65000, segid: 50000 tunnelid: 0xa00010d encap: VXLAN

LEAF3# show nve peers
Interface Peer-IP                                 State LearnType Uptime   Router-Mac
--------- --------------------------------------  ----- --------- -------- -----------------
nve1      10.0.1.112                              Up    CP        00:00:00 5254.0050.f60a
```

- LEAF1 の NVE の相手は LEAF3（10.0.1.13）。LEAF3 から見ると、LEAF1 と LEAF2 は VIP の 10.0.1.112 の 1 つの VTEP です
- SRV2 の MAC は VNI 10010 で（L2）、SRV3 の経路は VRF TENANT-A の /32 で、L3VNI 50000（segid）を通って届きます

### 6. サーバーどうし・片方を止める

```
[root@srv1 ~]# ping -c 2 192.168.10.12
64 bytes from 192.168.10.12: icmp_seq=1 ttl=128 time=3.20 ms
（略）
[root@srv1 ~]# ping -c 2 192.168.20.13
64 bytes from 192.168.20.13: icmp_seq=1 ttl=127 time=2.00 ms
（略）
[root@srv1 ~]# ip neigh
192.168.10.1 dev eth0 lladdr 20:20:00:00:00:aa REACHABLE
（略）
```

ゲートウェイ（192.168.10.1）の MAC は、エニーキャストの 2020.0000.00aa です。LEAF1 の Eth1/1 を `shutdown` しても、LEAF1 を止めても、SRV1 は LEAF2 を通って SRV2・SRV3 に届きます（LEAF1 を止めると、LEAF2 の show vpc brief は `Peer status : peer link is down`）。確かめたら Eth1/1 は `no shutdown` に戻し、3 台で `copy running-config startup-config` します。

```
LEAF1# copy running-config startup-config
[########################################] 100%
Copy complete, now saving to disk (please wait)...
Copy complete.
```

### ピアリンクとキープアライブが落ちたとき

LEAF2 の Eth1/53-54 を止めて（ピアリンクを落とし）、キープアライブは生きているとき：

```
LEAF2# show vpc brief
（略）
Peer status                       : peer link is down
vPC keep-alive status             : peer is alive
Configuration consistency status  : failed
（略）
vPC role                          : secondary
（略）
1     Po1    down   -
（略）
11    Po11          down   failed      Peer-link is down     -

LEAF1# show vpc brief
（略）
vPC role                          : primary
（略）
11    Po11          up     failed      Peer-link is down     10
```

secondary（LEAF2）は vPC 11 を止め（Eth1/1 は s）、primary（LEAF1）だけで通信が続きます。キープアライブだけが落ちたとき（peer-keepalive の destination をまちがえたなど）は `vPC keep-alive status : peer is not reachable through peer-keepalive` と出ますが、ピアリンクが生きているので通信は止まりません。

### 変更課題の解答例

LEAF1 と LEAF2 に入れます。

```
vlan 20
  name SERVER-B
  vn-segment 10020
interface Vlan20
  no shutdown
  vrf member TENANT-A
  ip address 192.168.20.1/24
  fabric forwarding mode anycast-gateway
interface nve1
  member vni 10020
    ingress-replication protocol bgp
evpn
  vni 10020 l2
    rd auto
    route-target import auto
    route-target export auto
interface port-channel1
  switchport trunk allowed vlan add 20
interface port-channel11
  switchport trunk allowed vlan add 20
```

LEAF1 だけ入れたところ：

```
LEAF1# show vpc brief
（略）
11    Po11          up     success     success               10

LEAF1# show vpc consistency-parameters vpc 11
（略）
Allowed VLANs               -     10,20                  10
```

両方で許可した VLAN だけが動くので、Active vlans は 10 のままです。LEAF2 にも入れ、ACC1 でも `interface Port-channel1` → `switchport trunk allowed vlan add 20` を入れると、Active vlans が 10,20 になり、SRV4 から SRV3（192.168.20.13、同じサブネット）と SRV1 に届きます。

### 考えてみよう（答え）

1. キープアライブは、ピアリンクが落ちたときに「相手が生きているか」を確かめるためのものです。ふだんの通信はピアリンクと vPC のポートで動くので、キープアライブだけが落ちても止まりません。キープアライブが落ちたままピアリンクも落ちると、2 台ともが「相手は死んだ」と考えて primary のつもりで動き（dual-active）、ループや、二重の ARP・MAC の学習が起きることがあります。キープアライブは、ピアリンクとは別の線（mgmt0 など）にします
2. 行き：SRV1 → ACC1 → LEAF1 か LEAF2（ACC1 の port-channel の振り分け）→ VRF TENANT-A で SRV3 の /32 を見て、L3VNI 50000 で LEAF3 へ → LEAF3 が VLAN 20 で SRV3 へ。帰り：SRV3 → LEAF3（エニーキャスト ゲートウェイ）→ SRV1 の /32 は VIP（10.0.1.112）あてなので、スパインが LEAF1 か LEAF2 に振り分ける → VLAN 10 で SRV1 へ。行きと帰りで、通るリーフがちがうことがあります（シミュレーターの ping の道でも、行き LEAF1・帰り LEAF2 になります）
3. VIP を使わないと、vPC につないだホスト（SRV1）の経路が、LEAF1 と LEAF2 のどちらか一方の VTEP のアドレスで広告されます。そのリーフが止まると、ほかのリーフが経路を学び直すまで通信が止まります。VIP なら、どちらのリーフが受けてもよく、片方が止まってもアンダーレイ（OSPF）が残ったほうへ運びます
4. L2 だけで全部の VLAN を全部のリーフに伸ばすと、すべてのリーフにすべての VLAN と SVI が要り、ブロードキャストもファブリック全体に流れます。L3VNI（対称 IRB）なら、サブネットのあいだは入口のリーフでルーティングして、出口のリーフへ運ぶだけで済み、VLAN はサーバーがいるリーフにだけ作ればよくなります（お題 239-5 は、VLAN 20 が LEAF3 にしかない形です）

## 解答例 お題 239 障害対応 Nexus

### 239-1 LEAF1 を止めたら、ACC1 のサーバーが全部止まった

```
LEAF2# show vpc brief
（略）
Peer status                       : peer adjacency formed ok
（略）
11    Po11          down*  success     success               -

LEAF2# show port-channel summary
（略）
11    Po11(SD)    Eth      LACP      Eth1/1(s)

ACC1# show etherchannel summary
（略）
1      Po1(SU)       LACP        Gi1/0/1(P)

ACC1# show running-config interface GigabitEthernet1/0/2
（略）
interface GigabitEthernet1/0/2
 description to LEAF2 Eth1/1
 switchport trunk allowed vlan 10,20
 switchport mode trunk
 switchport nonegotiate
 negotiation auto
end
```

原因：ACC1 の Gi1/0/2 に `channel-group 1 mode active` がなかった。LEAF2 の Eth1/1 は LACP を待っていますが、ACC1 から LACP が来ないので止まっています（s。vPC 11 は down*＝LEAF2 では止まっていて、LEAF1 で動いている）。ふだんは LEAF1 だけで通信できるので気づかず、LEAF1 を止めると全部止まりました。

```
ACC1(config)# interface GigabitEthernet1/0/2
ACC1(config-if)# channel-group 1 mode active
```

LEAF2 の vPC 11 が `up  success  success  10,20`、ACC1 の Po1 が `Gi1/0/1(P)  Gi1/0/2(P)` になります。LEAF1 を止めても、SRV1 が SRV2・SRV3 に届くことを確かめ、ACC1 で `copy running-config startup-config` します。

報告のポイント：ACC1 の LEAF2 向けのポート（Gi1/0/2）が port-channel に入っておらず、vPC が片方（LEAF1）だけで動いていた。Gi1/0/2 を Po1 に入れ、LEAF1 を止めても通信が続くことを確認、保存済み。vPC は、2 台とも up（show vpc brief で down* がない）かを、保守の前に確かめる。

### 239-2 同じサブネットのサーバーどうしが届かない（ちがうサブネットは届く）

```
LEAF3# show nve vni
（略）
nve1      10011    UnicastBGP        Up    CP   L2 [10]
nve1      10020    UnicastBGP        Up    CP   L2 [20]
nve1      50000    n/a               Up    CP   L3 [TENANT-A]

LEAF3# show running-config | section vlan
（略）
vlan 10
  name SERVER-A
  vn-segment 10011
（略）

LEAF1# show l2route evpn mac all
（略：LEAF3 の SRV2 の MAC（VLAN 10）がない。VLAN 20 の SRV3 はある）
```

原因：LEAF3 の VLAN 10 の VNI が 10011（10010 の打ちまちがい）。vn-segment・nve1 の member vni・evpn の vni の 3 か所とも 10011 でした。route-target（auto）が 65000:10011 になるので、LEAF1・LEAF2 の 10010 とつながりません。ちがうサブネット（SRV3 → SRV1）は、VRF の L3VNI 50000 で運ぶので届いていました。

```
LEAF3(config)# interface nve1
LEAF3(config-if-nve)# no member vni 10011
LEAF3(config-if-nve)# evpn
LEAF3(config-evpn)# no vni 10011 l2
LEAF3(config-evpn)# vlan 10
LEAF3(config-vlan)# no vn-segment
LEAF3(config-vlan)# vn-segment 10010
LEAF3(config-vlan)# interface nve1
LEAF3(config-if-nve)# member vni 10010
LEAF3(config-if-nve-vni)# ingress-replication protocol bgp
LEAF3(config-if-nve-vni)# evpn
LEAF3(config-evpn)# vni 10010 l2
LEAF3(config-evpn-evi)# rd auto
LEAF3(config-evpn-evi)# route-target import auto
LEAF3(config-evpn-evi)# route-target export auto
```

（使っている VNI を変えるときは、nve1 と evpn から外してから、vlan の vn-segment を変えます。）SRV2 ⇔ SRV1 が届き、LEAF1 の show l2route evpn mac all に SRV2 の MAC（10.0.1.13 (Label: 10010)）が出ます。保存します。

報告のポイント：LEAF3 の VLAN 10 の VNI が 10011 になっていた（設定を写したときの打ちまちがい）。10010 に直し、同じサブネットのサーバーどうしが届くことを確認、保存済み。VNI はリーフ全部で同じ番号にする（show nve vni で比べる）。

### 239-3 LEAF3 のサーバーだけ、ほかのリーフのサーバーと通信できない

```
LEAF3# show bgp l2vpn evpn summary
（略）
Neighbor        V    AS    MsgRcvd    MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd
10.0.0.1        4 65000          3          3       34    0    0 00:00:00 8

LEAF3# show nve peers
（略）
nve1      10.0.1.112                              Up    CP        00:00:00 5254.0050.f60a

LEAF3# show running-config bgp
（略）
  neighbor 10.0.0.1
    remote-as 65000
    update-source loopback0
    address-family l2vpn evpn
      send-community
（略）

LEAF1# show nve peers
Interface Peer-IP                                 State LearnType Uptime   Router-Mac
--------- --------------------------------------  ----- --------- -------- -----------------
```

原因：LEAF3 の BGP の neighbor に `send-community extended` がなかった。LEAF3 の経路は、route-target（拡張コミュニティ）が付かずにスパインへ送られ、スパインから LEAF1・LEAF2 に届いても、route-target が合わないので取りこまれません。LEAF3 は、スパインから route-target 付きの経路を受けるので、LEAF1・LEAF2（VIP）が見えています。片方からしか見えないので、L2 も L3 もつながりません。

```
LEAF3(config)# router bgp 65000
LEAF3(config-router)# neighbor 10.0.0.1
LEAF3(config-router-neighbor)# address-family l2vpn evpn
LEAF3(config-router-neighbor-af)# send-community extended
```

LEAF1 の show nve peers に 10.0.1.13 が出て、SRV1 ⇔ SRV2・SRV3 が届きます。保存します。

報告のポイント：LEAF3 の BGP の設定を作り直したとき、send-community extended が抜けていた（BGP は Established でも、route-target が付かないと取りこまれない）。入れなおし、通信を確認、保存済み。EVPN の BGP は、send-community と send-community extended を両方入れる。

### 239-4 LEAF3 の VTEP が、ほかのリーフから見えない

```
LEAF1# show nve peers
Interface Peer-IP                                 State LearnType Uptime   Router-Mac
--------- --------------------------------------  ----- --------- -------- -----------------

LEAF1# show ip route 10.0.1.13
（略：見出し）
Route not found

LEAF3# show running-config interface loopback1
（略）
interface loopback1
  description NVE source
  ip address 10.0.1.13/32
```

原因：LEAF3 の loopback1（VTEP のアドレス、10.0.1.13）が OSPF に入っていなかった。LEAF1 から 10.0.1.13 への経路がないので、LEAF3 の EVPN の経路は、次の宛先（next-hop）に届かない経路として使われません（show bgp l2vpn evpn でも、LEAF3 の経路に * が付かない）。BGP は loopback0 でつながっているので Established のままでした。

```
LEAF3(config)# interface loopback1
LEAF3(config-if)# ip router ospf UNDERLAY area 0.0.0.0
```

LEAF1 の show ip route 10.0.1.13 に ospf-UNDERLAY の経路が出て、show nve peers に 10.0.1.13 が出ます。SRV2・SRV3 ⇔ SRV1 が届きます。保存します。

報告のポイント：LEAF3 のループバックを作り直したとき、loopback1（VTEP）を OSPF に入れ忘れていた。入れなおし、ほかのリーフから VTEP が見えること、通信を確認、保存済み。VTEP の loopback は、アンダーレイの経路で全リーフから届くようにする。

### 239-5 LEAF3 のサーバーに、ほかのサブネットから届かない（同じサブネットは届く）

この申告は、変更課題の前の形（VLAN 20 は LEAF3 にだけある）です。

```
LEAF1# show ip route vrf TENANT-A
（略）
192.168.10.0/24, ubest/mbest: 1/0, attached
（略：192.168.10.12/32 も 192.168.20.13/32 もない）

LEAF3# show nve vni
（略）
nve1      10010    UnicastBGP        Up    CP   L2 [10]
nve1      10020    UnicastBGP        Up    CP   L2 [20]

LEAF3# show running-config interface nve1
（略）
interface nve1
  no shutdown
  host-reachability protocol bgp
  source-interface loopback1
  member vni 10010
    ingress-replication protocol bgp
  member vni 10020
    ingress-replication protocol bgp
```

原因：LEAF3 の nve1 に `member vni 50000 associate-vrf`（L3VNI）がなかった。LEAF3 のホストの経路が、VRF TENANT-A の経路（L3VNI 50000）として広告されないので、LEAF1・LEAF2 の VRF に SRV3 の /32 が入りません。VLAN 20 は LEAF3 にしかないので、LEAF1 からは L3VNI でしか届きません。同じサブネット（L2VNI 10010）は動いているので、SRV1 ⇔ SRV2 は届いていました。

```
LEAF3(config)# interface nve1
LEAF3(config-if-nve)# member vni 50000 associate-vrf
```

LEAF3 の show nve vni に `50000  n/a  Up  CP  L3 [TENANT-A]`、LEAF1 の show ip route vrf TENANT-A に 192.168.20.13/32（segid: 50000、encap: VXLAN）が出て、SRV1 → SRV3 が届きます。保存します。

報告のポイント：LEAF3 の nve1 に L3VNI（50000 associate-vrf）が入っていなかった。入れて、ちがうサブネットのあいだの通信を確認、保存済み。L3VNI は、vrf context の vni・VLAN 500 の vn-segment・SVI Vlan500・nve1 の associate-vrf の 4 つがそろって動く。
