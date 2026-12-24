## お題 255 総合演習（このラボの機器をすべて使う全社ネットワーク）

IOS の機器（CORE-9400・FL-STK・HQ-SRVSW・HQ-DMZSW・HQ-WAN・OSA-VR1）は「全機器共通」（お題 1。hostname は機器ごと）を入れてから、次を入れます。最後に end と write memory。GUI で設定する部分（APIC・DC-FW・OSA-NFV1・AWS・NNMi と、ESA・WSA・SE-CLOUD・MK-CLOUD・SNA・TE-CLOUD）は、それぞれの場所に手順で書いています。順番は「総合演習 手順書」タブの 13 の段階のとおりです。

### 本社 LAN

CORE-9400：

```
vlan 10
 name USER
vlan 99
 name MGMT
vlan 100
 name SERVER
vlan 998
 name PARKING
vlan 999
 name NATIVE
redundancy
 mode sso
ip routing
spanning-tree mode rapid-pvst
spanning-tree vlan 10,99,100 root primary
port-channel load-balance src-dst-ip
interface GigabitEthernet1/0/1
 description to FL-STK Gi1/0/1
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,99
 switchport nonegotiate
 channel-group 1 mode active
interface GigabitEthernet2/0/1
 description to FL-STK Gi2/0/1
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,99
 switchport nonegotiate
 channel-group 1 mode active
interface Port-channel1
 description to FL-STK (cross-stack)
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,99
 switchport nonegotiate
interface GigabitEthernet1/0/2
 description to HQ-SRVSW
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 99,100
 switchport nonegotiate
interface GigabitEthernet1/0/8
 description to HQ-WAN
 no switchport
 ip address 10.0.1.2 255.255.255.252
 ip ospf network point-to-point
 ip ospf authentication message-digest
 ip ospf message-digest-key 1 md5 Minato#Ospf1
interface GigabitEthernet2/0/7
 description to DC-FW (FTD campus)
 no switchport
 ip address 10.0.3.2 255.255.255.252
 ip ospf network point-to-point
interface GigabitEthernet2/0/8
 description to HQ-FW (ASA inside)
 no switchport
 ip address 10.0.2.2 255.255.255.252
interface range GigabitEthernet1/0/3 - 7
 switchport mode access
 switchport access vlan 998
 shutdown
interface range GigabitEthernet2/0/2 - 6
 switchport mode access
 switchport access vlan 998
 shutdown
interface Loopback0
 ip address 10.0.255.11 255.255.255.255
interface Vlan10
 description USER
 ip address 10.1.10.1 255.255.255.0
 no shutdown
interface Vlan99
 description MGMT
 ip address 10.1.99.1 255.255.255.0
 no shutdown
interface Vlan100
 description SERVER
 ip address 10.1.100.1 255.255.255.0
 no shutdown
ip dhcp excluded-address 10.1.10.1 10.1.10.10
ip dhcp pool USER
 network 10.1.10.0 255.255.255.0
 default-router 10.1.10.1
 dns-server 10.1.100.10
 domain-name minato.local
ip dhcp relay information trust-all
ip route 0.0.0.0 0.0.0.0 10.0.2.1
router ospf 1
 router-id 10.0.255.11
 nsf
 passive-interface default
 no passive-interface GigabitEthernet1/0/8
 no passive-interface GigabitEthernet2/0/7
 network 10.0.1.0 0.0.0.3 area 0
 network 10.0.3.0 0.0.0.3 area 0
 network 10.0.255.11 0.0.0.0 area 0
 network 10.1.0.0 0.0.255.255 area 0
 default-information originate
ip access-list standard ACL-SNMP
 permit host 10.1.100.32
snmp-server community Mn#Ro2026 RO ACL-SNMP
snmp-server location Tokyo-HQ
snmp-server contact netops@minato.local
snmp-server host 10.1.100.32 version 2c Mn#Ro2026
snmp-server enable traps snmp linkdown linkup
flow record REC-USER
 match ipv4 protocol
 match ipv4 source address
 match ipv4 destination address
 match transport source-port
 match transport destination-port
 match interface input
 collect interface output
 collect counter bytes
 collect counter packets
flow exporter EXP-NFC1
 destination 10.1.100.31
 source Loopback0
 transport udp 9995
flow monitor MON-USER
 record REC-USER
 exporter EXP-NFC1
 cache timeout active 60
interface Vlan10
 ip flow monitor MON-USER input
```

FL-STK（PC2 のポート。PC2 はここで DHCP のアドレスと DNS1 を受け取る）：

```
vlan 10
 name USER
vlan 99
 name MGMT
vlan 100
 name SERVER
vlan 998
 name PARKING
vlan 999
 name NATIVE
spanning-tree mode rapid-pvst
ip dhcp snooping vlan 10
ip dhcp snooping
ip arp inspection vlan 10
interface GigabitEthernet1/0/1
 description to CORE-9400 Gi1/0/1
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,99
 switchport nonegotiate
 channel-group 1 mode active
interface GigabitEthernet2/0/1
 description to CORE-9400 Gi2/0/1
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,99
 switchport nonegotiate
 channel-group 1 mode active
interface Port-channel1
 description to CORE-9400 (cross-stack)
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,99
 switchport nonegotiate
 ip dhcp snooping trust
 ip arp inspection trust
interface GigabitEthernet1/0/5
 description PC1
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 2
 switchport port-security violation restrict
 switchport port-security mac-address sticky
 spanning-tree portfast
 spanning-tree bpduguard enable
 ip dhcp snooping limit rate 15
 no shutdown
interface GigabitEthernet2/0/7
 description ADM1
 switchport mode access
 switchport access vlan 99
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
interface range GigabitEthernet1/0/2 - 4 , GigabitEthernet1/0/6 - 8
 switchport mode access
 switchport access vlan 998
 shutdown
interface range GigabitEthernet2/0/2 - 6 , GigabitEthernet2/0/8
 switchport mode access
 switchport access vlan 998
 shutdown
interface Vlan99
 ip address 10.1.99.31 255.255.255.0
 no shutdown
ip default-gateway 10.1.99.1
ip access-list standard ACL-SNMP
 permit host 10.1.100.32
snmp-server community Mn#Ro2026 RO ACL-SNMP
snmp-server location Tokyo-HQ-3F
snmp-server contact netops@minato.local
snmp-server host 10.1.100.32 version 2c Mn#Ro2026
snmp-server enable traps snmp linkdown linkup
```

FL-STK の特権モードで（configure terminal の外。確認には Enter）：

```
switch 1 priority 15
switch 2 priority 14
```

HQ-SRVSW：

```
vlan 10
 name USER
vlan 99
 name MGMT
vlan 100
 name SERVER
vlan 998
 name PARKING
vlan 999
 name NATIVE
spanning-tree mode rapid-pvst
interface GigabitEthernet0/1
 description to CORE-9400
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 99,100
 switchport nonegotiate
interface range FastEthernet0/1 - 3
 description MONITORING (NNMI1 / JP1IM1 / NFC1)
 switchport mode access
 switchport access vlan 100
 switchport port-security
 switchport port-security mac-address sticky
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
interface FastEthernet0/4
 description OPS1 (Ansible)
 switchport mode access
 switchport access vlan 99
 switchport port-security
 switchport port-security mac-address sticky
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
interface range FastEthernet0/5 - 8 , GigabitEthernet0/2
 switchport mode access
 switchport access vlan 998
 shutdown
interface Vlan99
 ip address 10.1.99.21 255.255.255.0
 no shutdown
ip default-gateway 10.1.99.1
ip access-list standard ACL-SNMP
 permit host 10.1.100.32
snmp-server community Mn#Ro2026 RO ACL-SNMP
snmp-server location Tokyo-HQ-ServerRoom
snmp-server contact netops@minato.local
snmp-server host 10.1.100.32 version 2c Mn#Ro2026
snmp-server enable traps snmp linkdown linkup
```

### インターネット境界

HQ-FW（ASA。enable のパスワードは最初は空のまま Enter）：

```
configure terminal
hostname HQ-FW
interface Ethernet1/1
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.240
 no shutdown
interface Ethernet1/2
 nameif inside
 security-level 100
 ip address 10.0.2.1 255.255.255.252
 no shutdown
interface Ethernet1/3
 nameif dmz
 security-level 50
 ip address 172.16.0.1 255.255.255.0
 no shutdown
object network HQ-USERS
 subnet 10.1.0.0 255.255.0.0
 nat (inside,outside) dynamic interface
object network WEB-VIP
 host 172.16.0.100
 nat (dmz,outside) static 203.0.113.5
access-list OUTSIDE_IN extended permit tcp any host 172.16.0.100 eq 443
access-group OUTSIDE_IN in interface outside
route outside 0.0.0.0 0.0.0.0 203.0.113.1
route inside 10.0.0.0 255.0.0.0 10.0.2.2
route dmz 172.16.10.0 255.255.255.0 172.16.0.2
policy-map global_policy
 class inspection_default
  inspect icmp
  exit
 exit
end
write memory
```

HQ-LB（IPCOM。最初に admin と入力してから。commit の確認は y）：

```
configure terminal
load running-config
hostname HQ-LB
interface lan0.0
    ip address 172.16.0.2 255.255.255.0
    ip-routing
    rule access 10 in CM-WEB-IN accept
    exit
interface lan0.1
    ip address 172.16.10.1 255.255.255.0
    ip-routing
    exit
class-map match-all CM-WEB-IN
    match destination-address ip 172.16.0.100/32
    match destination-port 443/tcp
    exit
slb real-server web1
    distribution-address 172.16.10.11
    exit
slb real-server web2
    distribution-address 172.16.10.12
    exit
slb-rule 100
    virtual-server 172.16.0.100 443/tcp
    distribution-rule 100
        monitor level port
        distribution-mode round-robin
        real-server web1
            exit
        real-server web2
            exit
        exit
    exit
ip route 0.0.0.0/0 172.16.0.1
commit
end
```

HQ-DMZSW：

```
interface range FastEthernet0/1 - 2
 description WEB1 / WEB2
 switchport mode access
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
interface range FastEthernet0/3 - 8 , GigabitEthernet0/2
 shutdown
```

### データセンター

APIC1 をダブルクリックして GUI で、上から順に設定します（お題 66 と同じ画面です）。

1. Fabric → Inventory → Fabric Membership → Nodes Pending Registration：表示された順に登録（LEAF101＝101 leaf101、SPINE201＝201 spine201、LEAF102＝102 leaf102）
2. System → System Settings → BGP Route Reflector：Autonomous System Number 65010、Route Reflector Nodes に 201
3. Fabric → Access Policies：VLAN プール MINATO-VLANS（static、1000〜1099）→ Physical Domain MINATO-PHYS と L3 Domain MINATO-L3（プールは MINATO-VLANS）→ AAEP MINATO-AAEP（2 つのドメイン）→ ポリシーグループ MINATO-PORTS（AAEP は MINATO-AAEP）→ セレクター SRV-PORTS（Nodes 101、Interfaces 1、MINATO-PORTS）と L3OUT-PORTS（Nodes 102、Interfaces 10、MINATO-PORTS）
4. Tenants → Add Tenant：MINATO、VRF PROD（Policy Control Enforcement は enforced）
5. Bridge Domains：APP-BD（VRF PROD、Unicast Routing、Subnet 10.10.10.1/24 に Advertised Externally）
6. Contracts → Filters：HTTPS（tcp・Destination Port 443）。Contracts：APP-SVC（サブジェクト app に HTTPS と icmp）
7. Application Profiles：BIZ を作り、EPG APP（BD APP-BD）。Domains に MINATO-PHYS、Static Ports に 101 eth1/1（Port Encap 1010、untagged）、Contracts は Provided APP-SVC
8. Networking → L3Outs：L3OUT-DCFW（VRF PROD、L3 Domain MINATO-L3、OSPF Area ID 0）。Nodes に 102（Router ID 10.0.255.102）、Interfaces に 102 eth1/10 routed 10.0.4.1/30
9. L3OUT-DCFW の External EPG：CAMPUS、Subnet 0.0.0.0/0、Consumed Contracts に APP-SVC
10. APP-BD の Associated L3 Outs に L3OUT-DCFW を追加

DC-FW をダブルクリックして、FTD の管理画面で：

1. インターフェース：Ethernet1/1 を有効にして名前 campus、ゾーン CAMPUS、10.0.3.1/30。Ethernet1/2 を有効にして名前 dc、ゾーン DC、10.0.4.2/30
2. アクセスコントロール ポリシー：ルール Allow-HTTPS-to-DC（CAMPUS → DC、送信元 10.0.0.0/8、宛先 10.10.10.0/24、tcp/443、Allow）と Allow-Monitoring-ICMP（CAMPUS → DC、10.1.100.0/24 → 10.10.10.0/24、icmp、Allow）を追加。デフォルトアクションは Block All Traffic
3. ルーティング（OSPF・BGP）：OSPF を使う、プロセス ID 1、ルーター ID 10.0.255.21、ネットワーク 10.0.3.0/30 と 10.0.4.0/30 をエリア 0
4. 「展開」を押す（押すまで機器には反映されない）

最後にダッシュボードのフォルトが 0 件で、CORE-9400 の show ip ospf neighbor に DC-FW（10.0.255.21）が FULL で出れば DC は完成です。

### WAN と大阪支店

HQ-WAN：

```
crypto ikev2 proposal IKEV2-PROP
 encryption aes-cbc-256
 integrity sha256
 group 14
crypto ikev2 policy IKEV2-POL
 proposal IKEV2-PROP
crypto ikev2 keyring IKEV2-KEYS
 peer OSA-VR1
  address 203.0.113.22
  pre-shared-key Minato#Vpn2026
crypto ikev2 profile IKEV2-PROF
 match identity remote address 203.0.113.22 255.255.255.255
 authentication local pre-share
 authentication remote pre-share
 keyring local IKEV2-KEYS
crypto ipsec transform-set TS-AES256 esp-aes 256 esp-sha256-hmac
 mode tunnel
crypto ipsec profile IPSEC-PROF
 set transform-set TS-AES256
 set ikev2-profile IKEV2-PROF
ip access-list extended ACL-INET-IN
 permit udp host 203.0.113.22 host 198.51.100.2 eq 500
 permit udp host 203.0.113.22 host 198.51.100.2 eq 4500
 permit esp host 203.0.113.22 host 198.51.100.2
 permit udp 203.0.113.100 0.0.0.3 host 198.51.100.2 eq 500
 permit udp 203.0.113.100 0.0.0.3 host 198.51.100.2 eq 4500
 permit esp 203.0.113.100 0.0.0.3 host 198.51.100.2
 deny ip any any
interface Loopback0
 ip address 10.0.255.1 255.255.255.255
interface GigabitEthernet0/0
 description INTERNET (ISP-B)
 ip address 198.51.100.2 255.255.255.252
 ip access-group ACL-INET-IN in
 no cdp enable
 no shutdown
interface GigabitEthernet0/1
 description to CORE-9400
 ip address 10.0.1.1 255.255.255.252
 ip ospf network point-to-point
 ip ospf authentication message-digest
 ip ospf message-digest-key 1 md5 Minato#Ospf1
 no shutdown
interface Tunnel10
 description IPsec VTI to OSA-VR1
 ip address 10.0.5.1 255.255.255.252
 ip mtu 1400
 ip tcp adjust-mss 1360
 tunnel source GigabitEthernet0/0
 tunnel destination 203.0.113.22
 tunnel mode ipsec ipv4
 tunnel protection ipsec profile IPSEC-PROF
ip route 203.0.113.22 255.255.255.255 198.51.100.1
ip route 203.0.113.100 255.255.255.252 198.51.100.1
ip route 10.1.0.0 255.255.0.0 Null0
ip route 10.10.0.0 255.255.0.0 Null0
router ospf 1
 router-id 10.0.255.1
 passive-interface default
 no passive-interface GigabitEthernet0/1
 network 10.0.1.0 0.0.0.3 area 0
 network 10.0.255.1 0.0.0.0 area 0
 redistribute bgp 65000 subnets
router bgp 65000
 bgp router-id 10.0.255.1
 network 10.1.0.0 mask 255.255.0.0
 network 10.10.0.0 mask 255.255.0.0
 neighbor 10.0.5.2 remote-as 65002
 neighbor 10.0.5.2 description OSA-VR1
ip access-list standard ACL-SNMP
 permit host 10.1.100.32
snmp-server community Mn#Ro2026 RO ACL-SNMP
snmp-server location Tokyo-HQ
snmp-server contact netops@minato.local
snmp-server host 10.1.100.32 version 2c Mn#Ro2026
snmp-server enable traps snmp linkdown linkup
```

OSA-NFV1 をダブルクリックして、NFVIS の画面で：

1. ネットワーク（ブリッジ）：名前 service-net、ブリッジ service-br で作成（物理ポートはつながない）
2. VM をデプロイ：VM 名 OSA-VR1、イメージ Catalyst 8000V、フレーバー c8000v-small、GigabitEthernet1 を wan-net、GigabitEthernet2 を service-net
3. VM をデプロイ：VM 名 OSA-FW1、イメージ ASAv、フレーバー ASAv10、GigabitEthernet0/0 を service-net、GigabitEthernet0/1 を lan-net
4. キャンバスに出た OSA-VR1・OSA-FW1 をダブルクリックして、次の設定を入れる

OSA-VR1：

```
crypto ikev2 proposal IKEV2-PROP
 encryption aes-cbc-256
 integrity sha256
 group 14
crypto ikev2 policy IKEV2-POL
 proposal IKEV2-PROP
crypto ikev2 keyring IKEV2-KEYS
 peer HQ-WAN
  address 198.51.100.2
  pre-shared-key Minato#Vpn2026
crypto ikev2 profile IKEV2-PROF
 match identity remote address 198.51.100.2 255.255.255.255
 authentication local pre-share
 authentication remote pre-share
 keyring local IKEV2-KEYS
crypto ipsec transform-set TS-AES256 esp-aes 256 esp-sha256-hmac
 mode tunnel
crypto ipsec profile IPSEC-PROF
 set transform-set TS-AES256
 set ikev2-profile IKEV2-PROF
ip access-list extended ACL-INET-IN
 permit udp host 198.51.100.2 host 203.0.113.22 eq 500
 permit udp host 198.51.100.2 host 203.0.113.22 eq 4500
 permit esp host 198.51.100.2 host 203.0.113.22
 deny ip any any
interface GigabitEthernet1
 description WAN (wan-net) to INTERNET
 ip address 203.0.113.22 255.255.255.252
 ip access-group ACL-INET-IN in
 no cdp enable
 no shutdown
interface GigabitEthernet2
 description service-net to OSA-FW1
 ip address 10.2.0.1 255.255.255.252
 no shutdown
interface Tunnel10
 description IPsec VTI to HQ-WAN
 ip address 10.0.5.2 255.255.255.252
 ip mtu 1400
 ip tcp adjust-mss 1360
 tunnel source GigabitEthernet1
 tunnel destination 198.51.100.2
 tunnel mode ipsec ipv4
 tunnel protection ipsec profile IPSEC-PROF
ip route 198.51.100.2 255.255.255.255 203.0.113.21
ip route 10.2.10.0 255.255.255.0 10.2.0.2
ip route 10.2.0.0 255.255.0.0 Null0
router bgp 65002
 bgp router-id 10.0.255.32
 network 10.2.0.0 mask 255.255.0.0
 neighbor 10.0.5.1 remote-as 65000
 neighbor 10.0.5.1 description HQ-WAN
```

OSA-FW1（ASAv。enable のパスワードは最初は空のまま Enter）：

```
configure terminal
hostname OSA-FW1
interface GigabitEthernet0/0
 nameif outside
 security-level 0
 ip address 10.2.0.2 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 nameif inside
 security-level 100
 ip address 10.2.10.1 255.255.255.0
 no shutdown
route outside 0.0.0.0 0.0.0.0 10.2.0.1
access-list OUTSIDE_IN extended permit icmp 10.1.0.0 255.255.0.0 10.2.10.0 255.255.255.0
access-group OUTSIDE_IN in interface outside
policy-map global_policy
 class inspection_default
  inspect icmp
  exit
 exit
end
write memory
```

### AWS

VPC-PROD・VPC-OLD・TGW1・VGW1 をダブルクリックしたコンソールで：

1. VPC-PROD：名前 prod-vpc、CIDR 10.100.0.0/16。サブネットを作成で public 10.100.0.0/24 と app 10.100.1.0/24
2. ルートテーブルを作成：public-rt（サブネット public、0.0.0.0/0 → IGW）と app-rt（サブネット app、10.0.0.0/8 → TGW、0.0.0.0/0 → eni2）
3. セキュリティグループ：c8kv-public（ルールなし）、c8kv-nat（すべて、ソース 10.100.1.0/24）、app（ICMP をソース 10.0.0.0/8、TCP 22 をソース 10.1.99.0/24）
4. ENI：eni1 はサブネット public・c8kv-public にして「Elastic IP を割り当て」。eni2 はサブネット app・c8kv-nat にして送信元/送信先チェックを外す。eni3 はサブネット app・app
5. VPC-OLD：名前 old-vpc、CIDR 10.101.0.0/16、サブネット old-a 10.101.1.0/24（eni1 もここ）。メインのルートテーブルでルート伝播を有効。default のセキュリティグループに ICMP（ソース 10.1.0.0/16）と TCP 22（ソース 10.1.99.0/24）を追加
6. TGW1：VPN 接続を作成（カスタマーゲートウェイの IP 198.51.100.2、BGP AS 65000）→ 設定をダウンロード（Cisco IOS）
7. VGW1：同じく VPN 接続を作成 → 設定をダウンロード（Cisco IOS）

ダウンロードした 2 つの設定は、router bgp の network 行を消してから HQ-WAN に入れます。TGW1 の分は次の形です（鍵は自分の画面の値。VGW1 の分は Tunnel3・Tunnel4 と 203.0.113.102・103、169.254.12.x・13.x になる）：

```
crypto isakmp policy 200
 encryption aes 128
 authentication pre-share
 group 14
 hash sha
 lifetime 28800
exit
crypto isakmp key ＜トンネル 1 の鍵＞ address 203.0.113.100
crypto isakmp key ＜トンネル 2 の鍵＞ address 203.0.113.101
crypto ipsec transform-set AWS-TS esp-aes 128 esp-sha-hmac
 mode tunnel
exit
crypto ipsec profile AWS-VPN
 set transform-set AWS-TS
exit
interface Tunnel1
 description AWS vpn-xxxxxxxx tunnel 1
 ip address 169.254.10.2 255.255.255.252
 ip tcp adjust-mss 1379
 tunnel source GigabitEthernet0/0
 tunnel destination 203.0.113.100
 tunnel mode ipsec ipv4
 tunnel protection ipsec profile AWS-VPN
 no shutdown
exit
interface Tunnel2
 description AWS vpn-xxxxxxxx tunnel 2
 ip address 169.254.11.2 255.255.255.252
 ip tcp adjust-mss 1379
 tunnel source GigabitEthernet0/0
 tunnel destination 203.0.113.101
 tunnel mode ipsec ipv4
 tunnel protection ipsec profile AWS-VPN
 no shutdown
exit
router bgp 65000
 neighbor 169.254.10.1 remote-as 64512
 neighbor 169.254.11.1 remote-as 64512
exit
```

C8KV1：

```
hostname C8KV1
no ip domain-lookup
ip access-list standard ACL-NAT-APP
 permit 10.100.1.0 0.0.0.255
interface GigabitEthernet1
 description public subnet (EIP 203.0.113.16)
 ip address dhcp
 ip nat outside
 no shutdown
interface GigabitEthernet2
 description app subnet (NAT for APP-AWS)
 ip address dhcp
 ip nat inside
 no shutdown
ip nat inside source list ACL-NAT-APP interface GigabitEthernet1 overload
ip route 0.0.0.0 0.0.0.0 10.100.0.1
```

### 運用監視と自動化

NFC1・NNMI1・JP1IM1 の共通（x は 1・2・3）：

```
nmcli connection modify eth0 ipv4.addresses 10.1.100.3x/24 ipv4.gateway 10.1.100.1 ipv4.method manual
nmcli connection up eth0
```

NNMI1：

```
firewall-cmd --add-service=snmptrap --permanent
firewall-cmd --reload
```

JP1IM1：

```
firewall-cmd --add-port=20098/tcp --permanent
firewall-cmd --reload
```

NNMi コンソール（system / system）：設定 › 通信の設定で public を削除して Mn#Ro2026 を追加 → 設定 › 検出の設定でシード 10.0.255.11 を追加 → 設定 › JP1 イベント転送で「転送する」、転送先 10.1.100.33、警戒域以上、保存。

OPS1（ansible-vault encrypt では新しい vault のパスワード Minato#Vlt26 を 2 回、ansible-playbook では同じものを 1 回入れる）：

```
nmcli connection modify eth0 ipv4.addresses 10.1.99.50/24 ipv4.gateway 10.1.99.1 ipv4.method manual
nmcli connection up eth0
dnf install -y ansible-core
ansible-galaxy collection install cisco.ios
mkdir -p /root/netauto/group_vars/ios
cd /root/netauto
cat > ansible.cfg <<'EOF'
[defaults]
inventory = ./inventory.yml
host_key_checking = True
EOF
cat > inventory.yml <<'EOF'
all:
  children:
    ios:
      hosts:
        CORE-9400:
          ansible_host: 10.1.99.1
        HQ-WAN:
          ansible_host: 10.0.255.1
        FL-STK:
          ansible_host: 10.1.99.31
        HQ-SRVSW:
          ansible_host: 10.1.99.21
EOF
cat > group_vars/ios/vars.yml <<'EOF'
ansible_connection: ansible.netcommon.network_cli
ansible_network_os: cisco.ios.ios
ansible_user: netadmin
ansible_password: "{{ vault_ios_password }}"
ansible_become: true
ansible_become_method: enable
ansible_become_password: "{{ vault_enable_secret }}"
EOF
cat > group_vars/ios/vault.yml <<'EOF'
vault_ios_password: Minato#Adm1n
vault_enable_secret: Minato#En4ble
EOF
cat > backup.yml <<'EOF'
- name: Backup running-config
  hosts: ios
  gather_facts: false
  tasks:
    - name: Save running-config under ./backup
      cisco.ios.ios_config:
        backup: true
EOF
ssh-keyscan -t rsa 10.1.99.1 10.0.255.1 10.1.99.31 10.1.99.21 >> ~/.ssh/known_hosts
ansible-vault encrypt group_vars/ios/vault.yml
ansible-playbook backup.yml --ask-vault-pass
ls backup
```

### 社内の DNS（DNS1）

DNS1（Windows Server）の PowerShell で：

```
New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 10.1.100.10 -PrefixLength 24 -DefaultGateway 10.1.100.1
Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 127.0.0.1
Install-WindowsFeature DNS -IncludeManagementTools
Add-DnsServerPrimaryZone -Name minato.local -ZoneFile minato.local.dns
Add-DnsServerResourceRecordA -ZoneName minato.local -Name dns1 -IPv4Address 10.1.100.10
Add-DnsServerResourceRecordA -ZoneName minato.local -Name mail1 -IPv4Address 10.1.100.25
Add-DnsServerResourceRecordA -ZoneName minato.local -Name wsa -IPv4Address 10.1.100.40
Add-DnsServerResourceRecordA -ZoneName minato.local -Name sna -IPv4Address 10.1.100.50
Add-DnsServerResourceRecordA -ZoneName minato.local -Name te-agt-hq -IPv4Address 10.1.100.60
Set-DnsServerForwarder -IPAddress 198.18.53.53
```

HQ-SRVSW（サーバーを足すポート）：

```
interface range FastEthernet0/5 - 8 , GigabitEthernet0/2
 description SERVERS (DNS1 / MAIL1 / WSA / SNA / TE-AGT-HQ)
 switchport mode access
 switchport access vlan 100
 switchport port-security
 switchport port-security mac-address sticky
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
```

FL-STK：

```
interface GigabitEthernet1/0/6
 description PC2
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 2
 switchport port-security violation restrict
 switchport port-security mac-address sticky
 spanning-tree portfast
 spanning-tree bpduguard enable
 ip dhcp snooping limit rate 15
 no shutdown
```

### メール（MAIL1・Cisco Secure Email Gateway）

MAIL1（社内のメールサーバー。Postfix）：

```
nmcli connection modify eth0 ipv4.addresses 10.1.100.25/24 ipv4.gateway 10.1.100.1 ipv4.dns 10.1.100.10 ipv4.method manual
nmcli connection up eth0
dnf install -y postfix s-nail
useradd -m yamada
postconf -e 'inet_interfaces = all'
postconf -e 'mydomain = minato.example'
postconf -e 'mydestination = $myhostname, localhost.$mydomain, localhost, minato.example'
postconf -e 'mynetworks = 127.0.0.0/8, 10.1.0.0/16'
postconf -e 'relayhost = [172.16.20.25]'
systemctl enable --now postfix
firewall-cmd --permanent --add-service=smtp
firewall-cmd --reload
```

HQ-FW（メール用の DMZ。enable のあと）：

```
configure terminal
interface Ethernet1/4
 nameif maildmz
 security-level 50
 ip address 172.16.20.1 255.255.255.0
 no shutdown
object network ESA-PUB
 host 172.16.20.25
 nat (maildmz,outside) static 203.0.113.6
access-list OUTSIDE_IN extended permit tcp any host 172.16.20.25 eq smtp
access-list MAILDMZ_IN extended permit tcp host 172.16.20.25 host 10.1.100.25 eq smtp
access-list MAILDMZ_IN extended deny ip any 10.0.0.0 255.0.0.0
access-list MAILDMZ_IN extended permit ip host 172.16.20.25 any
access-group MAILDMZ_IN in interface maildmz
end
write memory
```

ESA をクリックして、右の画面（Secure Email Gateway）で：

1. Mail Policies › Recipient Access Table（RAT）：Add Entry で minato.example を Accept
2. Network › SMTP Routes：minato.example の送り先を 10.1.100.25（MAIL1）
3. Mail Policies › HAT Overview：送信者グループ RELAYLIST に 10.1.100.25（MAIL1 が外へ出すメールを中継させる）
4. Mail Policies › Incoming Mail Policies › Default Policy：Anti-Spam を有効（スパムは Spam Quarantine）、Anti-Virus を有効、Advanced Malware Protection を有効（悪い添付は Drop）
5. 画面の上の Commit Changes を押す（押すまで効かない）

### Web のプロキシ（Cisco Secure Web Appliance）

WSA をクリックして、右の画面（Secure Web Appliance）で：

1. Web Security Manager › Identification Profiles：Add Profile で ID.HQ（Subnets に 10.1.10.0/24）
2. Web Security Manager › Access Policies：Add Policy で AP.HQ（Identification Profile は ID.HQ）
3. AP.HQ の URL Filtering：定義済みのカテゴリー Games を Block
4. AP.HQ の Web Reputation と Anti-Malware：Use Global Settings（WBRS と AMP を使う）
5. Commit Changes を押す

PC2 からは、プロキシ 10.1.100.40:3128 を通して Web を見ます（このラボのコマンドでは、Invoke-WebRequest の -Proxy http://10.1.100.40:3128）。

### 端末の守り（Cisco Secure Endpoint）

SE-CLOUD をクリックして、Secure Endpoint のコンソールで：

1. Management › Policies：Protect をもとに TOKYO-PC を作る（Files は Quarantine）
2. Management › Groups：TOKYO-PC を作り、ポリシーは TOKYO-PC
3. Management › Download Connector：グループ TOKYO-PC →［インストーラーを用意する］。出てきた URL を控える

PC2（DHCP で 10.1.10.x を取ったあと）の PowerShell で：

```
Invoke-WebRequest https://console.apjc.amp.cisco.com/download/＜コンソールに出た番号＞/TOKYO-PC/amp_TOKYO-PC.exe -OutFile amp_TOKYO-PC.exe
.\amp_TOKYO-PC.exe /R /S
```

コンソールの Management › Computers に PC2 が、グループ TOKYO-PC・ポリシー TOKYO-PC で出れば完成です。

### 名古屋営業所（Cisco Meraki）

CORE-9400（HQ-MX につなぐポートと、名古屋への経路）：

```
interface GigabitEthernet1/0/3
 description to HQ-MX (Meraki Auto VPN hub)
 no switchport
 ip address 10.0.6.2 255.255.255.248
 no shutdown
ip route 10.3.0.0 255.255.0.0 10.0.6.1
router ospf 1
 redistribute static subnets
```

MK-CLOUD をクリックして、Meraki のダッシュボードで：

1. Organization › Inventory：Claim で 3 台のシリアル（HQ-MX・NGY-MX・NGY-MS。機器のローカルの画面か、機器をクリックして見る）を入れ、HQ-MX は Tokyo-HQ、NGY-MX と NGY-MS は Nagoya-Branch に入れる
2. Tokyo-HQ › Addressing & VLANs：VLAN 1 を Subnet 10.0.6.0/29・MX IP 10.0.6.1
3. Tokyo-HQ › Addressing & VLANs › Static routes：HQ-LAN（10.1.0.0/16 → 10.0.6.2、In VPN）と DC（10.10.0.0/16 → 10.0.6.2、In VPN）
4. Tokyo-HQ › Site-to-site VPN：Hub
5. Nagoya-Branch › Addressing & VLANs：VLAN 1（Default）を Subnet 10.3.99.0/24・MX IP 10.3.99.1、VLAN 10（Users）を Subnet 10.3.10.0/24・MX IP 10.3.10.1
6. Nagoya-Branch › Site-to-site VPN：Spoke、Hubs に Tokyo-HQ。VLAN 10 を VPN に入れる（Yes）
7. Nagoya-Branch › Switch ports：NGY-MS の 1〜2 を Access・VLAN 10

NGY-PC1（Command Prompt）：

```
ipconfig 10.3.10.21 255.255.255.0 10.3.10.1
```

### 通信の分析（Cisco Secure Network Analytics）

CORE-9400（NetFlow の送り先を足す）：

```
flow exporter EXP-SNA
 destination 10.1.100.50
 source Loopback0
 transport udp 2055
flow monitor MON-USER
 exporter EXP-SNA
```

SNA をクリックして、Manager の画面で：

1. Host Groups：Inside Hosts の下に HQ-Users（10.1.10.0/24）と DC-Servers（10.10.10.0/24）を足す
2. Custom Security Events：SSH-to-DC（Subject は HQ-Users、Peer は DC-Servers、TCP 22）を足す
3. Network Devices：CORE-9400（10.0.255.11）からフローが届いていることを確かめる

### 見え方の監視（Cisco ThousandEyes）

TE-AGT-HQ：

```
nmcli connection modify eth0 ipv4.addresses 10.1.100.60/24 ipv4.gateway 10.1.100.1 ipv4.dns 10.1.100.10 ipv4.method manual
nmcli connection up eth0
curl -Os https://downloads.thousandeyes.com/agent/install_thousandeyes.sh
chmod +x install_thousandeyes.sh
sudo ./install_thousandeyes.sh -b te7q2m9x4k8w3v6b1n5c0z8l2p7r4t9a
```

NGY-AGT：

```
nmcli connection modify eth0 ipv4.addresses 10.3.10.31/24 ipv4.gateway 10.3.10.1 ipv4.dns 198.18.53.53 ipv4.method manual
nmcli connection up eth0
curl -Os https://downloads.thousandeyes.com/agent/install_thousandeyes.sh
chmod +x install_thousandeyes.sh
sudo ./install_thousandeyes.sh -b te7q2m9x4k8w3v6b1n5c0z8l2p7r4t9a
```

（トークンは TE-CLOUD の Agent Settings › Enterprise Agents › + Add New Enterprise Agent に出ているもの。このラボの値は架空です）

TE-CLOUD をクリックして、ThousandEyes の画面で：

1. Agent Settings：te-agt-hq と ngy-agt が Online になったのを確かめる
2. Test Settings › Add New Test：DC-APP（Agent to Server、Target 10.10.10.11、Port 443、Agents は te-agt-hq と ngy-agt）
3. Test Settings › Add New Test：PUBLIC-WEB（HTTP Server、URL https://www.minato.example/、Agents は Tokyo, Japan）
4. Alerts のチェックは初めのまま（Default のルール）。Views で結果と Path Visualization を見る

### 考えてみよう の答え（お題 255）

1. 1 か所だけだと、その設定を間違えたり機器を入れ替えたりしたときに、DC が丸見えになります。FTD（網の境目）と ACI のコントラクト（サーバーのすぐ前）の 2 か所で絞ると、片方に穴があっても、もう片方で止まります（多層防御）。
2. 二重化には機器と回線の費用と時間がかかり、すぐにはできません。止まったことにすぐ気づければ、利用者から連絡が来る前に対応を始められ、止まっている時間を短くできます。二重化するまでの間の守りとして、監視を先に整えます。
3. プレイブックや変数のファイルはチームで共有し、Git に載せることもあります。平文のパスワードがあると、ファイルを見た人や持ち出した人に全部の機器のパスワードが知られます。暗号化しておけば、vault のパスワードを知っている人しか使えません。
4. メールの受け口をインターネットにそのまま出すと、迷惑メールや悪い添付が社内のメールサーバーに直接届き、MAIL1 が攻撃されたときに社内へ入り込まれます。DMZ の ESA でいったん受ければ、スパム・ウイルス・AMP で調べてから社内に入れられます。ESA が乗っ取られても、MAILDMZ_IN で社内へは MAIL1 の SMTP しか通りません。
5. プロキシは、プロキシを通る Web の通信しか見られません。メールの添付や USB メモリー、プロキシを通さない通信（設定し忘れた PC、社外に持ち出した PC）で入ったファイルは止められません。Secure Endpoint は、どこから来たファイルでも PC の上で調べて隔離します。逆に、コネクターを入れられない機器はプロキシで守ります。2 か所で止めるのは、片方をすり抜けても、もう片方で止めるためです（多層防御）。
6. 名古屋から直接出る通信には、本社の HQ-FW と WSA がかかりません。補い方は、① NGY-MX 自身のセキュリティ機能（コンテンツ フィルタリングや AMP。Meraki のライセンスで使える）を使う、② Secure Access のようなクラウドのプロキシ（SASE）を通す、③ インターネット向けも Auto VPN で本社に通して本社の守りにかける（そのぶん本社の回線と HQ-MX が混む）、のどれかか組み合わせです。どの場合も、PC には Secure Endpoint を入れておきます。
7. NNMi は、機器や回線が生きているか（SNMP とトラップ）を見て、止まったことに気づく道具です。SNA は、NetFlow で「だれがだれと、どのくらい通信したか」を見て、ふだんと違う通信や決まりに反する通信（社員の PC から DC への SSH など）に気づく道具です。ThousandEyes は、利用者のいる場所から実際にアプリへつないで、遅い・つながらない・どこで止まっているかを、社外の区間も含めて見る道具です。機器は動いているのに利用者は困っている、ということがあるので、3 つを組み合わせます。

### 変更課題の解答例（お題 255）

HQ-FW：

```
access-list OUTSIDE_IN extended permit tcp any host 172.16.0.100 eq www
write memory
```

HQ-LB（admin のあと）：

```
configure terminal
load running-config
class-map match-all CM-WEB-IN80
    match destination-address ip 172.16.0.100/32
    match destination-port 80/tcp
    exit
interface lan0.0
    rule access 20 in CM-WEB-IN80 accept
    exit
slb-rule 110
    virtual-server 172.16.0.100 80/tcp
    distribution-rule 110
        monitor level port
        distribution-mode round-robin
        real-server web1
            exit
        real-server web2
            exit
        exit
    exit
commit
end
```

```
C:\>curl http://203.0.113.5
<html><head><title>WEB1</title></head>
C:\>curl http://203.0.113.5
<html><head><title>WEB2</title></head>
HQ-FW#show access-list OUTSIDE_IN
access-list OUTSIDE_IN line 1 extended permit tcp any host 172.16.0.100 eq 443 (hitcnt=1) 0xfaf9cb51
access-list OUTSIDE_IN line 2 extended permit tcp any host 172.16.0.100 eq www (hitcnt=3) 0xaebf8763
```

（curl は EXT-WEB から。出力は一部を抜き出しています。HQ-FW だけ直した段階では、curl http は Timed out のままでした。確認は、本社 LAN と境界の機器を解答例どおりに組んだ状態で行いました。）

考え方：外から公開 Web までの通り道は「HQ-FW（静的 NAT と ACL）→ HQ-LB（入口のクラスマップと仮想サーバー）→ WEB1・WEB2」です。ポートを増やすときは、通り道の全部の機器で「通す」と「振り分ける」を足します。CM-WEB-IN は match-all（書いた条件の全部に一致したものだけ）なので、80 用のクラスマップを別に作り、rule access の行も 1 つ足します。HTTPS の入口（rule access 10）はそのまま残ります。
