# Cisco SD-WAN 入門 コード別紙

資料のスライドにあるコード・コマンド・出力の例を、スマホでも読みやすいように 1 か所にまとめたものです。
見出しの「p.」は、資料(PPTX・PDF)のページ番号です。
パスワードや鍵はラボ用の架空の値です。本物の値は書かないでください。

## SD-WAN入門②_SD-WANの各機能・各項目

### p.8 System の CLI 設定例 ― コントローラー(Manager / Controller)

```
config
system
 host-name   CONTROLLER
 system-ip   1.1.1.3
 site-id     1
 organization-name MINATO-SDWAN
 vbond       198.51.100.6
!
commit and-quit
```

### p.8 System の CLI 設定例 ― エッジ(IOS XE コントローラーモード)

```
config-transaction
hostname BR1-ED
system
 system-ip          1.1.1.20
 site-id            200
 organization-name  MINATO-SDWAN
 vbond              198.51.100.6
commit
```

### p.8 System の CLI 設定例 ― Validator

```
system
 vbond 198.51.100.6 local      ← Validator だけ「local」を付ける
```

### p.13 トランスポートインターフェース(VPN 0) ― IOS XE の設定例(インターネット回線)

```
interface GigabitEthernet0/0/0
 description INET (biz-internet)
 ip address dhcp
 no shutdown
!
interface Tunnel0
 ip unnumbered GigabitEthernet0/0/0
 tunnel source GigabitEthernet0/0/0
 tunnel mode sdwan
!
sdwan
 interface GigabitEthernet0/0/0
  tunnel-interface
   encapsulation ipsec
   color biz-internet
   allow-service all
```

### p.15 サービス VPN とサービス側インターフェース ― IOS XE の設定例(VPN 10)

```
vrf definition 10
 rd 1:10
 address-family ipv4
 exit-address-family
!
interface GigabitEthernet0/0/2
 description LAN (VPN 10)
 vrf forwarding 10
 ip address 192.168.20.1 255.255.255.0
 no shutdown
!
sdwan
 omp
  address-family ipv4
   advertise connected
   advertise static
```

### p.41 OMP の確認コマンド ― エッジでの OMP ルートの例

```
BR1-ED# show sdwan omp routes vpn 10

         PATH                      ATTRIBUTE
VPN  PREFIX            FROM PEER  ID  LABEL  STATUS  TYPE       TLOC IP    COLOR          ENCAP
-------------------------------------------------------------------------------------------------
10   192.168.10.0/24   1.1.1.3    1   1003   C,I,R   installed  1.1.1.10   mpls           ipsec
10   192.168.10.0/24   1.1.1.3    2   1003   C,I,R   installed  1.1.1.10   biz-internet   ipsec
10   192.168.20.0/24   0.0.0.0    66  1003   C,Red,R installed  1.1.1.20   mpls           ipsec
```

### p.47 BFD セッションの確認 ― BFD セッションの例

```
BR1-ED# show sdwan bfd sessions
                                    SOURCE TLOC     REMOTE TLOC                    DST PUBLIC     DETECT  TX
SYSTEM IP   SITE ID  STATE  COLOR           COLOR           SOURCE IP     IP             MULTIPLIER INTERVAL UPTIME
-----------------------------------------------------------------------------------------------------------------
1.1.1.10    100      up     mpls            mpls            172.31.0.6    172.31.0.2     7      1000    0:02:14:51
1.1.1.10    100      up     biz-internet    biz-internet    203.0.113.6   203.0.113.2    7      1000    0:02:14:49
1.1.1.30    300      up     biz-internet    biz-internet    203.0.113.6   203.0.113.10   7      1000    0:02:13:02
```

### p.54 集中型データポリシー

```
sequence 10
 match  app-list OFFICE365
 action accept
  nat use-vpn 0        ← Microsoft 365 は拠点から直接インターネットへ
```

## SD-WAN入門③_設定・構築の流れ

### p.17 Manager の初回起動 ― Manager のコンソール(初回)

```
vmanage login: admin
Password: admin
Welcome! Password change is required.
Password: ********
Re-enter password: ********

1) COMPUTE_AND_DATA
2) DATA
3) COMPUTE
Select persona for vManage [1-3]: 1
You chose persona COMPUTE_AND_DATA. Are you sure? [y/n] y
Available storage devices:
hdb 100GB
1) hdb
Select storage device to use: 1
Would you like to format hdb? (y/n): y
```

### p.18 Manager の system と VPN 0 ― MANAGER

```
config
system
 host-name          MANAGER
 system-ip          1.1.1.1
 site-id            1
 organization-name  MINATO-SDWAN
 vbond              198.51.100.6
!
vpn 0
 interface eth0
  ip address 198.51.100.2/30
  tunnel-interface
  no shutdown
 !
 ip route 0.0.0.0/0 198.51.100.1
!
vpn 512
 interface eth1
  ip dhcp-client
  no shutdown
!
commit and-quit
```

### p.19 Validator と Controller の初期設定 ― VALIDATOR

```
config
system
 host-name          VALIDATOR
 system-ip          1.1.1.2
 site-id            1
 organization-name  MINATO-SDWAN
 vbond              198.51.100.6 local
!
vpn 0
 interface ge0/0
  ip address 198.51.100.6/30
  tunnel-interface
   encapsulation ipsec
  no shutdown
 !
 ip route 0.0.0.0/0 198.51.100.5
commit and-quit
```

### p.19 Validator と Controller の初期設定 ― CONTROLLER

```
config
system
 host-name          CONTROLLER
 system-ip          1.1.1.3
 site-id            1
 organization-name  MINATO-SDWAN
 vbond              198.51.100.6
!
vpn 0
 interface eth0
  ip address 198.51.100.10/30
  tunnel-interface
  no shutdown
 !
 ip route 0.0.0.0/0 198.51.100.9
commit and-quit
```

### p.26 Phase 3 の確認 ― Controller での確認の例

```
CONTROLLER# show control connections
                                                PEER                    PEER
PEER    PEER PEER       SITE  DOMAIN  PEER      PRIV  PEER            PUB
TYPE    PROT SYSTEM IP  ID    ID      PRIVATE IP PORT  PUBLIC IP       PORT  STATE  UPTIME
-----------------------------------------------------------------------------------------
vbond   dtls 1.1.1.2    1     0       198.51.100.6  12346 198.51.100.6  12346 up     0:00:05:12
vmanage dtls 1.1.1.1    1     0       198.51.100.2  12346 198.51.100.2  12346 up     0:00:04:58
```

### p.37 Transport & Management Profile ― 配られる設定のイメージ(MPLS 側)

```
interface GigabitEthernet0/0/1
 ip address {{mpls_ip}} 255.255.255.252
sdwan
 interface GigabitEthernet0/0/1
  tunnel-interface
   encapsulation ipsec
   color mpls restrict
   max-control-connections 0
```

### p.41 Deploy のプレビュー:配られる CLI ― System・Transport の部分

```
hostname BR1-ED
system
 system-ip 1.1.1.20
 site-id 200
 organization-name MINATO-SDWAN
 vbond 198.51.100.6
clock timezone JST 9 0
interface GigabitEthernet0/0/0
 ip address dhcp
 no shutdown
interface GigabitEthernet0/0/1
 ip address 172.31.0.6 255.255.255.252
 no shutdown
interface Tunnel0
 ip unnumbered GigabitEthernet0/0/0
 tunnel source GigabitEthernet0/0/0
 tunnel mode sdwan
ip route 172.31.0.0 255.255.0.0 172.31.0.5
```

### p.41 Deploy のプレビュー:配られる CLI ― Tunnel・OMP・Service の部分

```
interface Tunnel1
 ip unnumbered GigabitEthernet0/0/1
 tunnel source GigabitEthernet0/0/1
 tunnel mode sdwan
sdwan
 interface GigabitEthernet0/0/0
  tunnel-interface
   encapsulation ipsec
   color biz-internet
 interface GigabitEthernet0/0/1
  tunnel-interface
   encapsulation ipsec
   color mpls restrict
   max-control-connections 0
 omp
  address-family ipv4
   advertise connected
   advertise static
vrf definition 10
 rd 1:10
interface GigabitEthernet0/0/2
 vrf forwarding 10
 ip address 192.168.20.1 255.255.255.0
```

### p.46 オンボーディング中のログ ― BR1-ED のコンソール(例)

```
%DHCP-6-ADDRESS_ASSIGN: Interface GigabitEthernet0/0/0 assigned DHCP address 203.0.113.6, mask 255.255.255.252
%PNP-6-PNP_DISCOVERY_STARTED: PnP Discovery started
%PNP-6-PNP_DISCOVERY_DONE: PnP Discovery done successfully (PnP-DNS-SERVER devicehelper.cisco.com)
%PNP-6-PNP_SDWAN_STARTED: PnP SDWAN started (vbond 198.51.100.6 org MINATO-SDWAN)
%Cisco-SDWAN-BR1-ED-OMPD-6-INFO: Configuration received from vManage (CG-BRANCH)
%Cisco-SDWAN-BR1-ED-OMPD-5-NTCE: Operational state changed to UP
%BFD-5-SESSION_STATE_UP: BFD session to 1.1.1.10 (mpls) is UP
```
