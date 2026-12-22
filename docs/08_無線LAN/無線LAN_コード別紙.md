# Cisco 無線 LAN 入門 コード別紙

資料のスライドにあるコード・コマンド・出力の例を、スマホでも読みやすいように 1 か所にまとめたものです。
見出しの「p.」は、資料(PPTX・PDF)のページ番号です。
パスワードや鍵はラボ用の架空の値です。本物の値は書かないでください。

## 無線LAN_資料①_無線LAN・WLCとは・目的・構成要素・できること・基本概念

### p.49 DHCP オプション 43:WLC の場所を教える ― CORE の DHCP(IOS XE)

```
ip dhcp pool AP-POOL
 network 10.30.11.0 255.255.255.0
 default-router 10.30.11.1
 option 43 hex f104.0a1e.0a05

! f1       … 種類(WLC のアドレス)
! 04       … 長さ(4 バイト = WLC 1 台)
! 0a1e0a05 … 10.30.10.5 を 16 進数で
```

## 無線LAN_資料②_Catalyst9800の各機能・各項目

### p.6 初期設定の CLI ― WLC1(Phase 2)

```
hostname WLC1
vlan 10
 name WLC-MGMT
interface Vlan10
 ip address 10.30.10.5 255.255.255.0
 no shutdown
interface TenGigabitEthernet0/0/0
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30,40,50
ip route 0.0.0.0 0.0.0.0 10.30.10.1
username admin privilege 15 secret <パスワード>
ntp server 10.30.100.10
wireless management interface Vlan10
```

### p.13 WLAN の CLI(PSK と 802.1X) ― WLC1(Phase 5・7)

```
wlan STAFF 1 LAB-STAFF
 no security wpa akm dot1x
 security wpa akm psk
 security wpa psk set-key ascii 0 <PSK>
 no shutdown
!
wlan CORP 2 LAB-CORP
 security dot1x authentication-list DOT1X-ISE
 no shutdown
```

### p.18 ポリシープロファイルの CLI ― WLC1(Phase 5・7・9)

```
wireless profile policy PP-STAFF
 vlan 20
 no shutdown
!
wireless profile policy PP-CORP
 vlan 20
 aaa-override
 no shutdown
!
wireless profile policy PP-BR-STAFF
 no central switching
 no central dhcp
 vlan BR-STAFF
 no shutdown
```

### p.19 ポリシータグ:SSID とポリシーの組 ― CLI

```
wireless tag policy PT-HQ
 wlan STAFF policy PP-STAFF
 wlan CORP policy PP-CORP
 wlan GUEST policy PP-GUEST
!
wireless tag policy PT-BR
 wlan STAFF policy PP-BR-STAFF
```

### p.24 Flex プロファイルとサイトタグの CLI ― WLC1(Phase 9)

```
wireless profile flex FP-BR
 native-vlan-id 110
 vlan-name BR-STAFF
  vlan-id 120
!
wireless tag site ST-BR
 flex-profile FP-BR
 no local-site
```

### p.26 AP にタグを付ける ― WLC1(Phase 5・9)

```
ap 00a2.ee7b.48c5
 policy-tag PT-HQ
!
ap 00a2.eeed.0e76
 policy-tag PT-BR
 site-tag ST-BR
!
! 確かめる
show ap tag summary
show ap name AP-BR-01 tag info
```

### p.31 AAA の CLI ― WLC1(Phase 7)

```
aaa new-model
!
radius server ISE
 address ipv4 10.30.100.20 auth-port 1812 acct-port 1813
 key <共有シークレット>
!
aaa group server radius ISE-GRP
 server name ISE
!
aaa authentication dot1x DOT1X-ISE group ISE-GRP
```

### p.39 ゲストの CLI ― WLC1(Phase 8)

```
aaa authentication login WEBAUTH-LOCAL local
aaa authorization network default local
parameter-map type webauth global
 type webauth
 virtual-ip ipv4 192.0.2.1
user-name guest01
 password 0 <パスワード>
 type network-user description GUEST guest-user
  lifetime year 0 month 0 day 1 hour 0
wlan GUEST 3 LAB-GUEST
 no security wpa akm dot1x
 no security wpa wpa2
 no security wpa
 security web-auth
 security web-auth authentication-list WEBAUTH-LOCAL
 security web-auth parameter-map global
 no shutdown
```

### p.40 ゲストを社内に入れない(コアの ACL) ― CORE(Phase 8)

```
ip access-list extended GUEST-IN
 permit udp any any eq bootps
 deny   ip any 10.0.0.0 0.255.255.255
 permit ip any any
!
interface Vlan30
 ip access-group GUEST-IN in
```

### p.45 AP ごとのチャネルと電力 ― WLC1(Phase 10)

```
! 固定する(RRM の対象外になる)
ap name AP-HQ-01 dot11 5ghz channel 36
!
! RRM に任せる(ラボの Phase 10)
ap name AP-HQ-01 dot11 5ghz channel global
ap name AP-HQ-02 dot11 5ghz channel global
ap name AP-HQ-01 dot11 24ghz channel global
ap name AP-HQ-02 dot11 24ghz channel global
!
show ap dot11 5ghz summary
```

### p.50 HA SSO の CLI ― WLC1・WLC2(Phase 3)

```
! 2 台とも(configure terminal で)
redun-management interface Vlan10 chassis 1
  address 10.30.10.11 chassis 2 address 10.30.10.12
!
! WLC2(特権モード):2 番にする
chassis 1 renumber 2
!
! WLC1(特権モード):Active にする
chassis 1 priority 2
!
! 保存して 2 台とも再起動
write memory
reload
```

### p.51 組めたかを確かめる ― WLC1(出力は一部を省略)

```
WLC1#show chassis
Chassis#   Role    Mac Address     Priority Version  State  IP
*1       Active   00a3.8ef4.7449     2      V02     Ready  169.254.10.11
 2       Standby  00a3.8e5a.e94c     1      V02     Ready  169.254.10.12

WLC1#show redundancy | include Software state
        Current Software state = ACTIVE
        Current Software state = STANDBY HOT
```

## 無線LAN_資料③_設定・構築の流れ

### p.11 Phase 1:AP のポートと option 43 ― ACC-HQ・CORE(Phase 1)

```
ACC-HQ(config)#interface range GigabitEthernet1/0/1 - 2
ACC-HQ(config-if-range)#switchport mode access
ACC-HQ(config-if-range)#switchport access vlan 11
ACC-HQ(config-if-range)#spanning-tree portfast

CORE(config)#ip dhcp pool AP-POOL
CORE(dhcp-config)#option 43 hex f104.0a1e.0a05
```

### p.12 Phase 2:WLC1 の初期設定 ― WLC1(configure terminal のあと)

```
hostname WLC1
vlan 10
 name WLC-MGMT
! 20 STAFF・30 GUEST・40 SALES・50 DEV も同じように作る
interface Vlan10
 ip address 10.30.10.5 255.255.255.0
 no shutdown
interface TenGigabitEthernet0/0/0
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30,40,50
ip route 0.0.0.0 0.0.0.0 10.30.10.1
username admin privilege 15 secret Lab#Admin2026
enable secret Lab#Admin2026
line vty 0 4
 login local
 transport input ssh
ntp server 10.30.100.10
wireless management interface Vlan10
end
write memory
```

### p.13 Phase 2:WLC2 の初期設定と確かめ方 ― WLC2・CORE(Phase 2)

```
hostname WLC2
vlan 10
 name WLC-MGMT
interface Vlan10
 ip address 10.30.10.6 255.255.255.0
 no shutdown
interface TenGigabitEthernet0/0/0
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30,40,50
ip route 0.0.0.0 0.0.0.0 10.30.10.1
username admin privilege 15 secret Lab#Admin2026
enable secret Lab#Admin2026
end
write memory

CORE#ping 10.30.10.5
CORE#ping 10.30.10.6
```

### p.18 Phase 3 のコマンド ― WLC2・WLC1(Phase 3)

```
WLC2(config)#redun-management interface Vlan10 chassis 1
  address 10.30.10.11 chassis 2 address 10.30.10.12
WLC2(config)#end
WLC2#write memory
WLC2#chassis 1 renumber 2
Do you want to continue?[y/n]? [yes]: yes

WLC1(config)#redun-management interface Vlan10 chassis 1
  address 10.30.10.11 chassis 2 address 10.30.10.12
WLC1(config)#end
WLC1#write memory
WLC1#chassis 1 priority 2

WLC1#reload
WLC2#reload
```

### p.19 Phase 3 の確かめ方 ― WLC1(出力は一部を省略)

```
WLC1#show chassis
Chassis#   Role    Mac Address     Priority Version  State  IP
*1       Active   00a3.8ef4.7449     2      V02     Ready  169.254.10.11
 2       Standby  00a3.8e5a.e94c     1      V02     Ready  169.254.10.12

WLC1#show redundancy | include Software state
        Current Software state = ACTIVE
        Current Software state = STANDBY HOT

WLC2(コンソール)
Standby console disabled
```

### p.23 Phase 4:AP の名前を付ける ― WLC1(Phase 4、出力は一部を省略)

```
WLC1#show ap summary
AP Name            AP Model     Ethernet MAC    IP Address    State
AP00A2.EE41.3204   C9120AXI-Q   00a2.ee41.3204  10.30.11.12   Registered
AP00A2.EE7B.48C5   C9120AXI-Q   00a2.ee7b.48c5  10.30.11.11   Registered

WLC1#show ap cdp neighbors
AP Name            AP IP         Neighbor Name  Neighbor Port
AP00A2.EE41.3204   10.30.11.12   ACC-HQ         GigabitEthernet1/0/2
AP00A2.EE7B.48C5   10.30.11.11   ACC-HQ         GigabitEthernet1/0/1

WLC1#ap name AP00A2.EE7B.48C5 name AP-HQ-01
WLC1#ap name AP00A2.EE41.3204 name AP-HQ-02
```

### p.24 Phase 5:WLAN・ポリシー・タグ ― WLC1(configure terminal のあと)

```
wlan STAFF 1 LAB-STAFF
 no security wpa akm dot1x
 security wpa akm psk
 security wpa psk set-key ascii 0 Lab#Staff2026
 no shutdown
wireless profile policy PP-STAFF
 vlan 20
 no shutdown
wireless tag policy PT-HQ
 wlan STAFF policy PP-STAFF
 exit
ap 00a2.ee7b.48c5
 policy-tag PT-HQ
 exit
ap 00a2.ee41.3204
 policy-tag PT-HQ
end
```

### p.25 Phase 5 の確かめ方 ― WLC1(出力は一部を省略)

```
WLC1#show wlan summary
ID   Profile Name   SSID        Status  Security
1    STAFF          LAB-STAFF   UP      [WPA2][PSK][AES]

WLC1#show wireless client summary
MAC Address    AP Name    Type ID   State   Protocol  Method
8c8d.28ab.bb58 AP-HQ-01   WLAN 1    Run     11ax(5)   None

WLC1#show ap tag summary
```

### p.30 Phase 7:AAA と LAB-CORP ― WLC1(configure terminal のあと)

```
aaa new-model
radius server ISE
 address ipv4 10.30.100.20 auth-port 1812 acct-port 1813
 key Lab#Radius26
 exit
aaa group server radius ISE-GRP
 server name ISE
 exit
aaa authentication dot1x DOT1X-ISE group ISE-GRP
wlan CORP 2 LAB-CORP
 security dot1x authentication-list DOT1X-ISE
 no shutdown
wireless profile policy PP-CORP
 vlan 20
 aaa-override
 no shutdown
wireless tag policy PT-HQ
 wlan CORP policy PP-CORP
end
```

### p.31 Phase 7 の確かめ方 ― WLC1(出力は一部を省略)

```
WLC1#show wireless client summary
MAC Address    AP Name    Type ID   State   Protocol  Method
8c8d.2855.27cf AP-HQ-01   WLAN 2    Run     11ax(5)   Dot1x
8c8d.28ab.bb58 AP-HQ-01   WLAN 1    Run     11ax(5)   None
8c8d.28dc.0b58 AP-HQ-02   WLAN 2    Run     11ax(5)   Dot1x

WLC1#show wireless client mac-address 8c8d.2855.27cf detail
Client IPv4 Address : 10.30.40.11
Client Username : sales01
  Server Policies:
        VLAN       : SALES
  Resultant Policies:
        VLAN Name  : SALES
        VLAN       : 40
```

### p.35 Phase 8:コアの ACL ― CORE(Phase 8)

```
CORE(config)#ip access-list extended GUEST-IN
CORE(config-ext-nacl)#permit udp any any eq bootps
CORE(config-ext-nacl)#deny ip any 10.0.0.0 0.255.255.255
CORE(config-ext-nacl)#permit ip any any
CORE(config-ext-nacl)#exit
CORE(config)#interface Vlan30
CORE(config-if)#ip access-group GUEST-IN in
```

### p.36 Phase 8:WLC の設定(1)認証とログイン画面 ― WLC1(configure terminal のあと)

```
aaa authentication login WEBAUTH-LOCAL local
aaa authorization network default local
!
parameter-map type webauth global
 type webauth
 virtual-ip ipv4 192.0.2.1
 exit
!
user-name guest01
 description GUEST
 password 0 Lab#Guest2026
 type network-user description GUEST guest-user
  lifetime year 0 month 0 day 1 hour 0
 exit
```

### p.37 Phase 8:WLC の設定(2)WLAN・ポリシー・タグ ― WLC1(configure terminal のあと)

```
wlan GUEST 3 LAB-GUEST
 no security wpa akm dot1x
 no security wpa wpa2
 no security wpa
 security web-auth
 security web-auth authentication-list WEBAUTH-LOCAL
 security web-auth parameter-map global
 no shutdown
wireless profile policy PP-GUEST
 vlan 30
 no shutdown
wireless tag policy PT-HQ
 wlan GUEST policy PP-GUEST
end
```

### p.42 Phase 9:拠点のスイッチと AP の名前 ― BR-SW・WLC1(Phase 9)

```
BR-SW(config)#interface FastEthernet0/1
BR-SW(config-if)#description AP-BR-01
BR-SW(config-if)#switchport mode trunk
BR-SW(config-if)#switchport trunk native vlan 110
BR-SW(config-if)#switchport trunk allowed vlan 110,120
BR-SW(config-if)#end

WLC1#show ap summary
WLC1#ap name AP00A2.EEED.0E76 name AP-BR-01
```

### p.43 Phase 9:Flex プロファイルとサイトタグ ― WLC1(configure terminal のあと)

```
wireless profile flex FP-BR
 native-vlan-id 110
 vlan-name BR-STAFF
  vlan-id 120
  exit
 exit
!
wireless tag site ST-BR
 flex-profile FP-BR
 no local-site
 exit
```

### p.44 Phase 9:ポリシーと AP のタグ ― WLC1(configure terminal のあと)

```
wireless profile policy PP-BR-STAFF
 no central switching
 no central dhcp
 vlan BR-STAFF
 no shutdown
 exit
!
wireless tag policy PT-BR
 wlan STAFF policy PP-BR-STAFF
 exit
!
ap 00a2.eeed.0e76
 policy-tag PT-BR
 site-tag ST-BR
end
```

### p.45 Phase 9 の確かめ方 ― WLC1(出力は一部を省略)

```
WLC1#show ap summary
AP Name    AP Model     Ethernet MAC    IP Address     State
AP-BR-01   C9120AXI-Q   00a2.eeed.0e76  10.31.110.11   Registered

WLC1#show ap dot11 5ghz summary
AP Name    …  Txpwr          Channel   Mode
AP-BR-01   …  *1/8 (20 dBm)  (40)*     Flex

WLC1#show ap name AP-BR-01 tag info
Policy Tag      PT-BR
Site Tag        ST-BR
Local-site      : No
```

### p.49 Phase 10:電波(channel global) ― WLC1(Phase 10、出力は一部を省略)

```
WLC1#show ap dot11 5ghz summary
AP Name    …  Txpwr          Channel   Mode
AP-HQ-01   …  *1/8 (20 dBm)  (36)      Local
AP-HQ-02   …  *1/8 (20 dBm)  (36)      Local

WLC1#ap name AP-HQ-01 dot11 5ghz channel global
WLC1#ap name AP-HQ-02 dot11 5ghz channel global
WLC1#ap name AP-HQ-01 dot11 24ghz channel global
WLC1#ap name AP-HQ-02 dot11 24ghz channel global

WLC1#show ap dot11 5ghz summary
AP-HQ-01   …  *1/8 (20 dBm)  (36)*     Local
AP-HQ-02   …  *1/8 (20 dBm)  (40)*     Local
```

### p.50 Phase 10:切り替え試験 ― WLC1 → WLC2(出力は一部を省略)

```
WLC1#write memory
WLC1#redundancy force-switchover
Proceed with switchover to standby RP? [confirm]y
%RF-5-RF_RELOAD: Self reload. Reason: Redundancy Force Switchover

(WLC2 のコンソールで)
WLC1#show chassis
 1       Standby  00a3.8ef4.7449  2  V02  Initializing
*2       Active   00a3.8e5a.e94c  1  V02  Ready

WLC1#show redundancy switchover history
Index  Previous  Current  Switchover     Switchover
       active    active   reason         time
   1       1        2     user forced    06:33:15 JST …
```
