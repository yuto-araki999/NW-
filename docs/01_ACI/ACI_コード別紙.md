# Cisco ACI 入門 コード別紙

資料のスライドにあるコード・コマンド・出力の例を、スマホでも読みやすいように 1 か所にまとめたものです。
見出しの「p.」は、資料(PPTX・PDF)のページ番号です。
パスワードや鍵はラボ用の架空の値です。本物の値は書かないでください。

## ACI入門①_ACIとは・目的・機器・出来ること・概念

### p.33 Nexus 9000 を「ACI モード」で使う ― 手動で NX-OS → ACI モードへ変換する例

```
switch# copy <転送元> bootflash:aci-n9000-dk9.16.1.x.bin
switch# configure terminal
switch(config)# no boot nxos
switch(config)# copy running-config startup-config
switch(config)# boot aci bootflash:aci-n9000-dk9.16.1.x.bin
switch(config)# reload
```

### p.46 ⑦ 自動化・プログラマビリティ ― REST APIの例:テナントを作成

```
POST https://<APIC>/api/mo/uni.json
{"fvTenant": {"attributes": {"name": "TN_Sample"}}}
```

### p.53 すべては「オブジェクト」:MIT と DN ― DN の例

```
uni/tn-TN_Sample/BD-BD_Web
uni/tn-TN_Sample/ap-AP_WebShop/epg-EPG_Web
```

## ACI入門②_ACIの各項目

### p.14 宛先が分からないときの BD の動き ― 確認コマンド(例)

```
spine# show coop internal info ip-db       ← Spine の住所録
leaf# show endpoint ip 10.1.1.11           ← Leaf が学習した端末
leaf# show isis internal mcast routes ftag ← FTAG ツリー
```

## ACI入門③_設定・作成の流れ

### p.20 APIC1 コンソールでの初期設定 ― APIC1 コンソール(CIMC KVM)

```
APIC Version: 6.1(x)
Welcome to Cisco APIC Setup Utility
Press Enter Or Input JSON string to bootstrap your APIC node.

admin user configuration ...
  Enter the password for admin [None]: ********
  Reenter the password for admin [None]: ********
Out-of-band management configuration ...
  Enter the IP Address [192.168.10.1/24]: 192.168.10.11/24
  Enter the IP Address of default gateway [192.168.10.254]: 192.168.10.254
Would you like to edit the configuration? (y/n) [n]: n
System pre-configured successfully.
Use: https://192.168.10.11 to complete the bootstrapping
```

### p.24 クラスタ状態の確認 ― CLI での確認(出力は例)

```
apic1# acidiag avread
  appliance id=1 ... health=(applnc:255 ...)
  appliance id=2 ... health=(applnc:255 ...)
  appliance id=3 ... health=(applnc:255 ...)

apic1# show controller
  ID Pod OOB IPv4       Version Health
  1  1   192.168.10.11  6.1(x)  fully-fit
  2  1   192.168.10.12  6.1(x)  fully-fit
  3  1   192.168.10.13  6.1(x)  fully-fit
```

### p.30 登録の順番と確認 ― CLI での確認(出力は例)

```
apic1# acidiag fnvread
  ID  Pod  Name   Serial       IP           Role   State
  101  1   LF101  FDO2xxxxxx1  10.0.32.64/32  leaf   active
  102  1   LF102  FDO2xxxxxx2  10.0.32.65/32  leaf   active
  103  1   LF103  FDO2xxxxxx3  10.0.32.66/32  leaf   active
  104  1   LF104  FDO2xxxxxx4  10.0.32.67/32  leaf   active
  201  1   SP201  FDO2xxxxxx5  10.0.32.68/32  spine  active
  202  1   SP202  FDO2xxxxxx6  10.0.32.69/32  spine  active
```

### p.31 スイッチが見つからないとき(show discoveryissues) ― スイッチのコンソールで実行(出力は例)

```
leaf1# show discoveryissues
Check01 - System state - in-service          [ok]
Check02 - DHCP status                         [ok]
    TEP IP: 10.0.32.64 Node Id: 101 Name: LF101
Check03 - AV details check                    [ok]
Check04 - IP reachability to apic             [ok]
Check05 - infra VLAN received                 [ok]
Check06 - LLDP Adjacency                      [ok]
Check07 - Switch version                      [ok]
Check08 - FPGA/BIOS out of sync test          [ok]
Check09 - SSL check                           [ok]
Check10 - Downloading policies                [ok]
Check11 - Checking time                       [ok]
Check12 - Checking modules, power and fans    [ok]
```

### p.54 アクセスポリシーの確認 ― Leaf の CLI(SSH で LF101 にログイン)

```
LF101# show vpc brief
LF101# show port-channel summary
LF101# show lldp neighbors
LF101# show interface ethernet 1/10

# vPCペアの状態・ポートチャネルのメンバー・
# 隣接機器(サーバーやルーター)を確認する
```

### p.74 外部ルーター側の設定例(参考) ― 対向ルーターの設定例(NX-OS 風)

```
feature ospf
!
router ospf 1
  router-id 10.255.0.1
!
interface Ethernet1/1        ! ← LF103 eth1/48 と接続
  no switchport
  mtu 1500                   ! ← ACI 側の MTU と一致
  ip address 172.16.0.2/30
  ip ospf network point-to-point   ! ← ネットワークタイプ一致
  ip router ospf 1 area 0.0.0.0     ! ← エリア一致
  no shutdown
!
interface Ethernet1/2        ! ← LF104 eth1/48 と接続
  (同様に 172.16.0.6/30)
```

### p.75 参考:BGP で L3Out を作る場合 ― 確認コマンド

```
LF103# show bgp ipv4 unicast summary
         vrf TN_Sample:VRF_Prod
  → ピアの State/PfxRcd を確認

LF103# show ip route
         vrf TN_Sample:VRF_Prod
  → 外部経路を学習しているか

外部RT# show ip route
  → 10.1.1.0/24 を受信しているか
```

### p.90 付録:REST API で自動化する ― REST API:テナント・VRF・BD を一度に作成

```
POST https://192.168.10.11/api/mo/uni.json
{ "fvTenant": { "attributes": { "name": "TN_Sample" },
  "children": [
    { "fvCtx": { "attributes": { "name": "VRF_Prod" } } },
    { "fvBD":  { "attributes": { "name": "BD_Web" },
        "children": [
          { "fvRsCtx":  { "attributes": { "tnFvCtxName": "VRF_Prod" } } },
          { "fvSubnet": { "attributes": { "ip": "10.1.1.254/24",
                                          "scope": "public" } } } ] } } ] } }
```
