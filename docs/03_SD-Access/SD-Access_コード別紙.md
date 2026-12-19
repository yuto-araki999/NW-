# Cisco SD-Access 入門 コード別紙

資料のスライドにあるコード・コマンド・出力の例を、スマホでも読みやすいように 1 か所にまとめたものです。
見出しの「p.」は、資料(PPTX・PDF)のページ番号です。
パスワードや鍵はラボ用の架空の値です。本物の値は書かないでください。

## SD-Access_資料②_SD-Accessの各機能・各項目

### p.36 生成されるアンダーレイの設定(EDGE1) ― EDGE1  show running-config(抜粋)

```
interface Loopback0
 description Fabric Node Router ID
 ip address 10.10.240.1 255.255.255.255
 ip router isis
!
interface GigabitEthernet1/0/8
 description Fabric Physical Link
 no switchport
 ip address 10.10.240.129 255.255.255.254
 ip router isis
 isis network point-to-point
!
router isis
 net 49.0000.0100.1024.0001.00
 is-type level-2-only
 domain-password Lab#Isis2026
 metric-style wide
 log-adjacency-changes
 nsf ietf
```

### p.68 エッジ:VRF と エニーキャスト GW ― EDGE1  show running-config(抜粋)

```
vrf definition CORP
 rd 1:4099
 address-family ipv4
!
interface Vlan1021
 description Configured from Catalyst Center
 mac-address 0000.0c9f.f45c
 vrf forwarding CORP
 ip address 10.20.10.1 255.255.255.0
 ip helper-address 10.10.100.1
 no ip redirects
 ip route-cache same-interface
 no lisp mobility liveness test
 lisp mobility CORP_USERS-IPV4
```

### p.69 エッジ:LISP の設定 ― EDGE1  show running-config | section router lisp(抜粋)

```
router lisp
 locator-set rloc_xxxx
  IPv4-interface Loopback0 priority 10 weight 10
 service ipv4
  encapsulation vxlan
  itr map-resolver 10.10.255.1
  itr map-resolver 10.10.255.2
  etr map-server 10.10.255.1 key 7 ****
  etr map-server 10.10.255.2 key 7 ****
  sgt
  use-petr 10.10.255.1
  use-petr 10.10.255.2
 instance-id 4099
  dynamic-eid CORP_USERS-IPV4
   database-mapping 10.20.10.0/24 locator-set rloc_xxxx
  service ipv4
   eid-table vrf CORP
   map-cache 0.0.0.0/0 map-request
 instance-id 8188
  service ethernet
   eid-table vlan 1021
```

### p.70 エッジ:認証と TrustSec ― EDGE1  show running-config(抜粋)

```
aaa group server radius dnac-client-radius-group
 server name dnac-radius_10.10.100.20
 ip radius source-interface Loopback0
aaa authentication dot1x default group dnac-client-radius-group
aaa authorization network default group dnac-client-radius-group
dot1x system-auth-control
!
cts role-based enforcement
cts role-based enforcement vlan-list 1021-1022
!
interface GigabitEthernet1/0/1
 switchport mode access
 spanning-tree portfast
 authentication host-mode multi-auth
 authentication port-control auto
 authentication periodic
 mab
 dot1x pae authenticator
!
radius server dnac-radius_10.10.100.20
 address ipv4 10.10.100.20 auth-port 1812 acct-port 1813
 key ****
```

### p.71 ボーダー:コントロールプレーンと BGP ハンドオフ ― BORDER1  show running-config(抜粋)

```
router lisp
 service ipv4
  proxy-etr
  proxy-itr 10.10.255.1
  map-server
  map-resolver
 site site_uci
  eid-record instance-id 4099 10.20.10.0/24 accept-more-specifics
  eid-record instance-id 4100 10.20.20.0/24 accept-more-specifics
!
interface Vlan3001
 vrf forwarding CORP
 ip address 10.10.250.1 255.255.255.252
!
router bgp 65001
 address-family ipv4 vrf CORP
  aggregate-address 10.20.10.0 255.255.255.0 summary-only
  redistribute lisp metric 10
  neighbor 10.10.250.2 remote-as 65000
  neighbor 10.10.250.2 activate
```

### p.76 アンダーレイとコントロールプレーンの確認 ― EDGE1

```
EDGE1#show isis neighbors
System Id   Type Interface  IP Address      State Holdtime
BORDER1     L2   Gi1/0/8    10.10.240.128   UP    29
BORDER2     L2   Gi2/0/8    10.10.240.130   UP    25

EDGE1#show lisp session
Sessions for VRF default, total: 2, established: 2
Peer                 State   Up/Down    In/Out   Users
10.10.255.1:4342     Up      00:00:00   28/25    6
10.10.255.2:4342     Up      00:00:00   45/42    6

EDGE1#show lisp instance-id 4099 ipv4 map-cache
0.0.0.0/0, via static-send-map-request
  Encapsulating to proxy ETR
10.20.10.12/32, via map-reply, complete
  Locator       State  Pri/Wgt
  10.10.240.2   up     10/10
```

### p.77 認証とポリシーの確認 ― EDGE1

```
EDGE1#show access-session
Interface  MAC Address     Method  Domain  Status
Gi1/0/1    5254.00c8.ee1f  dot1x   DATA    Auth
Gi1/0/2    5254.009b.bc43  dot1x   DATA    Auth
Gi1/0/3    5254.00dd.dd15  mab     DATA    Auth

EDGE1#show access-session interface Gi1/0/1 details
   IPv4 Address:  10.20.10.11
      User-Name:  emp01
         Status:  Authorized
Server Policies:
     Vlan Group:  Vlan: 1021
      SGT Value:  4

EDGE1#show cts role-based permissions
IPv4 Role-based permissions default:
        Permit IP-00
from group 5:Contractors to group 4:Employees:
        Deny IP-00
from group 5:Contractors to group 20:Printers:
        Deny IP-00
```

## SD-Access_資料③_設定・構築の流れ

### p.13 シードの設定(BORDER1) ― BORDER1  CLI(パスワードはラボ用の架空の値。snmp-server user は 1 行で入力)

```
enable
configure terminal
hostname BORDER1
ip routing
ip domain-name lab.local
username admin privilege 15 secret Lab#Admin2026
enable secret Lab#Admin2026
crypto key generate rsa modulus 2048
ip ssh version 2
snmp-server group DNAC v3 priv
snmp-server user dnac DNAC v3 auth sha Lab#Snmp2026
  priv aes 128 Lab#Priv2026
line vty 0 4
 login local
 transport input ssh
interface Loopback0
 ip address 10.10.255.1 255.255.255.255
interface GigabitEthernet1/0/1
 no switchport
 ip address 10.10.254.2 255.255.255.252
 no shutdown
ip route 0.0.0.0 0.0.0.0 10.10.254.1
end
```

### p.32 Phase 6 の確認(EDGE1) ― EDGE1

```
User Access Verification
Username: admin
Password:
EDGE1>enable
Password:
EDGE1#show isis neighbors
System Id   Type Interface  IP Address      State
BORDER1     L2   Gi1/0/8    10.10.240.128   UP
BORDER2     L2   Gi2/0/8    10.10.240.130   UP

EDGE1#show ip route isis
i*L2  0.0.0.0/0 [115/10] via 10.10.240.128, Gi1/0/8
                [115/10] via 10.10.240.130, Gi2/0/8
i L2  10.10.240.2/32 [115/30] via 10.10.240.128
i L2  10.10.255.1/32 [115/20] via 10.10.240.128
i L2  10.10.255.2/32 [115/20] via 10.10.240.130
```

### p.44 Phase 8 の確認 ― EDGE1

```
EDGE1#show lisp session
Sessions for VRF default, total: 2, established: 2
Peer                 State   Up/Down    In/Out   Users
10.10.255.1:4342     Up      00:00:00   28/25    6
10.10.255.2:4342     Up      00:00:00   45/42    6

EDGE1#show vrf
  Name     Default RD   Protocols   Interfaces
  CORP     1:4099       ipv4
  GUEST    1:4100       ipv4

EDGE1#show cts role-based permissions
IPv4 Role-based permissions default:
        Permit IP-00
from group 5:Contractors to group 4:Employees:
        Deny IP-00
from group 5:Contractors to group 20:Printers:
        Deny IP-00
```

### p.50 FUSION の設定(VN の受け口) ― ① VLAN・トランク・SVI

```
configure terminal
vlan 3001-3004
interface GigabitEthernet1/0/2
 switchport mode trunk
 switchport trunk allowed vlan 3001,3002
interface GigabitEthernet1/0/4
 switchport mode trunk
 switchport trunk allowed vlan 3003,3004
interface Vlan3001
 ip address 10.10.250.2 255.255.255.252
interface Vlan3002
 vrf forwarding GUEST
 ip address 10.10.250.6 255.255.255.252
interface Vlan3003
 ip address 10.10.250.10 255.255.255.252
interface Vlan3004
 vrf forwarding GUEST
 ip address 10.10.250.14 255.255.255.252
```

### p.50 FUSION の設定(VN の受け口) ― ② BGP(CORP はグローバル、GUEST は vrf GUEST)

```
router bgp 65000
 bgp router-id 10.10.255.254
 neighbor 10.10.250.1 remote-as 65001
 neighbor 10.10.250.9 remote-as 65001
 network 10.10.100.0 mask 255.255.255.0
 address-family ipv4 vrf GUEST
  network 10.10.99.1 mask 255.255.255.255
  neighbor 10.10.250.5 remote-as 65001
  neighbor 10.10.250.5 activate
  neighbor 10.10.250.13 remote-as 65001
  neighbor 10.10.250.13 activate
  exit-address-family
end
```

### p.51 Phase 9 の確認 ― FUSION / EDGE1

```
FUSION#show ip bgp summary
Neighbor      V    AS  ... Up/Down  State/PfxRcd
10.10.250.1   4 65001 ... 00:44:43        1
10.10.250.9   4 65001 ... 00:43:51        1

FUSION#show ip route bgp
B  10.20.10.0/24 [20/0] via 10.10.250.1

EDGE1#show access-session
Interface  MAC Address     Method  Status
Gi1/0/1    5254.00c8.ee1f  dot1x   Auth
Gi1/0/2    5254.009b.bc43  dot1x   Auth
Gi1/0/3    5254.00dd.dd15  mab     Auth

EDGE1#show cts role-based sgt-map all
IP Address     SGT   Source
10.20.10.11    4     LOCAL
10.20.10.13    20    LOCAL
10.20.20.11    6     LOCAL
```
