### エッジ（C8300）

enable → config-transaction で入り、全機器共通（お題 1。hostname は機器ごと）を入れてから、次のブロックを上から入れます。commit は 3 回です。① system と WAN 側のインターフェース・既定ルート → commit、② interface Tunnel と sdwan（tunnel-interface・omp）→ commit、③ LAN 側（VRF・インターフェース・OSPF）→ commit。最後に end。write memory は要りません（commit で保存されます）。

commit を分ける理由：シスコの手順では、WAN 側のインターフェースと既定ルートを先に commit してから、トンネルを入れます。interface Tunnel（tunnel mode sdwan）と sdwan の tunnel-interface は組で使うもので、片方だけでは commit できません（Tunnel だけを commit すると「Tunnel interface doesn't have corresponding sdwan GigabitEthernet0/0/0 interface.」で止まります）。LAN 側を分けておくと、つながらないときに WAN とトンネルの問題か、LAN 側の問題かを切り分けやすくなります。

DC-ED1：

```
system
 system-ip 10.255.1.1
 site-id 100
 organization-name Minato-SDWAN
 vbond 198.51.100.6
 exit
interface GigabitEthernet0/0/0
 description INET (biz-internet)
 ip address 203.0.113.2 255.255.255.252
 no shutdown
interface GigabitEthernet0/0/1
 description MPLS
 ip address 172.31.0.2 255.255.255.252
 no shutdown
ip route 0.0.0.0 0.0.0.0 203.0.113.1
ip route 0.0.0.0 0.0.0.0 172.31.0.1
commit
interface Tunnel0
 ip unnumbered GigabitEthernet0/0/0
 tunnel source GigabitEthernet0/0/0
 tunnel mode sdwan
 no shutdown
interface Tunnel1
 ip unnumbered GigabitEthernet0/0/1
 tunnel source GigabitEthernet0/0/1
 tunnel mode sdwan
 no shutdown
sdwan
 interface GigabitEthernet0/0/0
  tunnel-interface
   encapsulation ipsec
   color biz-internet
   exit
  exit
 interface GigabitEthernet0/0/1
  tunnel-interface
   encapsulation ipsec
   color mpls restrict
   max-control-connections 0
   exit
  exit
 omp
  no shutdown
  graceful-restart
  address-family ipv4
   advertise connected
   advertise static
   advertise ospf
   exit
  exit
 exit
commit
vrf definition 10
 description CORPORATE
 rd 1:10
 address-family ipv4
 exit-address-family
 exit
interface GigabitEthernet0/0/2
 description to DC-CORE
 vrf forwarding 10
 ip address 10.10.255.1 255.255.255.252
 ip ospf network point-to-point
 no shutdown
router ospf 10 vrf 10
 router-id 10.255.1.1
 network 10.10.255.0 0.0.0.3 area 0
 redistribute omp
commit
```

DC-ED2：

```
system
 system-ip 10.255.1.2
 site-id 100
 organization-name Minato-SDWAN
 vbond 198.51.100.6
 exit
interface GigabitEthernet0/0/0
 description INET (biz-internet)
 ip address 203.0.113.6 255.255.255.252
 no shutdown
interface GigabitEthernet0/0/1
 description MPLS
 ip address 172.31.0.6 255.255.255.252
 no shutdown
ip route 0.0.0.0 0.0.0.0 203.0.113.5
ip route 0.0.0.0 0.0.0.0 172.31.0.5
commit
interface Tunnel0
 ip unnumbered GigabitEthernet0/0/0
 tunnel source GigabitEthernet0/0/0
 tunnel mode sdwan
 no shutdown
interface Tunnel1
 ip unnumbered GigabitEthernet0/0/1
 tunnel source GigabitEthernet0/0/1
 tunnel mode sdwan
 no shutdown
sdwan
 interface GigabitEthernet0/0/0
  tunnel-interface
   encapsulation ipsec
   color biz-internet
   exit
  exit
 interface GigabitEthernet0/0/1
  tunnel-interface
   encapsulation ipsec
   color mpls restrict
   max-control-connections 0
   exit
  exit
 omp
  no shutdown
  graceful-restart
  address-family ipv4
   advertise connected
   advertise static
   advertise ospf
   exit
  exit
 exit
commit
vrf definition 10
 description CORPORATE
 rd 1:10
 address-family ipv4
 exit-address-family
 exit
interface GigabitEthernet0/0/2
 description to DC-CORE
 vrf forwarding 10
 ip address 10.10.255.5 255.255.255.252
 ip ospf network point-to-point
 no shutdown
router ospf 10 vrf 10
 router-id 10.255.1.2
 network 10.10.255.4 0.0.0.3 area 0
 redistribute omp
commit
```

OSA-ED1：

```
system
 system-ip 10.255.2.1
 site-id 200
 organization-name Minato-SDWAN
 vbond 198.51.100.6
 exit
interface GigabitEthernet0/0/0
 description INET (biz-internet)
 ip address 203.0.113.10 255.255.255.252
 no shutdown
interface GigabitEthernet0/0/1
 description MPLS
 ip address 172.31.0.10 255.255.255.252
 no shutdown
ip route 0.0.0.0 0.0.0.0 203.0.113.9
ip route 0.0.0.0 0.0.0.0 172.31.0.9
commit
interface Tunnel0
 ip unnumbered GigabitEthernet0/0/0
 tunnel source GigabitEthernet0/0/0
 tunnel mode sdwan
 no shutdown
interface Tunnel1
 ip unnumbered GigabitEthernet0/0/1
 tunnel source GigabitEthernet0/0/1
 tunnel mode sdwan
 no shutdown
sdwan
 interface GigabitEthernet0/0/0
  tunnel-interface
   encapsulation ipsec
   color biz-internet
   exit
  exit
 interface GigabitEthernet0/0/1
  tunnel-interface
   encapsulation ipsec
   color mpls restrict
   max-control-connections 0
   exit
  exit
 omp
  no shutdown
  graceful-restart
  address-family ipv4
   advertise connected
   advertise static
   exit
  exit
 exit
commit
vrf definition 10
 description CORPORATE
 rd 1:10
 address-family ipv4
 exit-address-family
 exit
interface GigabitEthernet0/0/2
 description LAN
 vrf forwarding 10
 ip address 10.2.10.1 255.255.255.0
 no shutdown
commit
```

NGY-ED1：

```
system
 system-ip 10.255.3.1
 site-id 300
 organization-name Minato-SDWAN
 vbond 198.51.100.6
 exit
interface GigabitEthernet0/0/0
 description INET (biz-internet)
 ip address 203.0.113.14 255.255.255.252
 no shutdown
ip route 0.0.0.0 0.0.0.0 203.0.113.13
commit
interface Tunnel0
 ip unnumbered GigabitEthernet0/0/0
 tunnel source GigabitEthernet0/0/0
 tunnel mode sdwan
 no shutdown
sdwan
 interface GigabitEthernet0/0/0
  tunnel-interface
   encapsulation ipsec
   color biz-internet
   exit
  exit
 omp
  no shutdown
  graceful-restart
  address-family ipv4
   advertise connected
   advertise static
   exit
  exit
 exit
commit
vrf definition 10
 description CORPORATE
 rd 1:10
 address-family ipv4
 exit-address-family
 exit
interface GigabitEthernet0/0/2
 description LAN
 vrf forwarding 10
 ip address 10.3.10.1 255.255.255.0
 no shutdown
commit
```

確認：show sdwan control connections（vsmart 2 本と vmanage）、show sdwan bfd sessions、show sdwan omp routes、show ip route vrf 10。つながらないときは show sdwan control connection-history のエラー（SERNTPRES なら WAN Edge リストの Send、CTORGNMMIS なら組織名、DCONFAIL なら回線と既定ルート）。

