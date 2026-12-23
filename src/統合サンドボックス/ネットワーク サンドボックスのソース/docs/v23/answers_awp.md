## 解答例 お題 234 アライドテレシス x230 でフロアスイッチを入れる

出力はシミュレーターのものです（パスワードの hash はシミュレーターが作ったラボ用の値で、実機とはちがいます）。長い出力は（略）で省いています。「完成した設定」の字下げは show running-config の形です（入れるときは字下げしなくてかまいません）。

### 1. いま（工場出荷）

F3-SW のコンソールで Enter を押すと `awplus>` です。`enable` で特権モード（`awplus#`）にします。

```
awplus>enable
awplus#show running-config
!
service password-encryption
!
no banner motd
!
username manager privilege 15 password 8 $1$bJoVec4D$JwOJGPr7YqoExA0GVasdE0
!
no service ssh
!
service telnet
!
spanning-tree mode rstp
!
interface port1.0.1-1.0.18
 switchport
 switchport mode access
!
line con 0
line vty 0 4
!
end
awplus#show vlan all
VLAN ID  Name            Type    State   Member ports
                                         (u)-Untagged, (t)-Tagged
======= ================ ======= ======= ====================================
1       default          STATIC  ACTIVE  port1.0.1(u) port1.0.2(u) port1.0.3(u)
（略：port1.0.18(u) まで）
awplus#interface port1.0.1
       ^
% Invalid input detected at '^' marker.
```

- 全ポートが vlan1 のアクセスポート（同じ設定のポートは、running-config では `interface port1.0.1-1.0.18` のように 1 つにまとめて出る）
- 初期のユーザーは manager（パスワード friend）。telnet は有効、SSH は無効
- 設定は configure terminal のあと。特権モードのまま interface は入らない

### 2. 全体と VLAN

```
awplus#configure terminal
Enter configuration commands, one per line.  End with CNTL/Z.
awplus(config)#hostname F3-SW
F3-SW(config)#clock timezone JST plus 9:00
F3-SW(config)#username netadmin privilege 15 password Minato#Adm1n
F3-SW(config)#no username manager
F3-SW(config)#vlan database
F3-SW(config-vlan)#vlan 10 name SALES
F3-SW(config-vlan)#vlan 20 name DEV
F3-SW(config-vlan)#vlan 30 name GUEST
F3-SW(config-vlan)#vlan 99 name MGMT
F3-SW(config-vlan)#exit
```

### 3. アクセスポート

```
F3-SW(config)#interface port1.0.1-1.0.8
F3-SW(config-if)#switchport access vlan 10
F3-SW(config-if)#interface port1.0.9-1.0.12
F3-SW(config-if)#switchport access vlan 20
F3-SW(config-if)#interface port1.0.13-1.0.16
F3-SW(config-if)#switchport access vlan 30
F3-SW(config-if)#exit
F3-SW(config)#do show vlan all
VLAN ID  Name            Type    State   Member ports
                                         (u)-Untagged, (t)-Tagged
======= ================ ======= ======= ====================================
1       default          STATIC  ACTIVE  port1.0.17(u) port1.0.18(u)
10      SALES            STATIC  ACTIVE  port1.0.1(u) port1.0.2(u) port1.0.3(u)
                                         port1.0.4(u) port1.0.5(u) port1.0.6(u)
                                         port1.0.7(u) port1.0.8(u)
20      DEV              STATIC  ACTIVE  port1.0.9(u) port1.0.10(u) port1.0.11(u)
                                         port1.0.12(u)
30      GUEST            STATIC  ACTIVE  port1.0.13(u) port1.0.14(u) port1.0.15(u)
                                         port1.0.16(u)
99      MGMT             STATIC  ACTIVE
```

ポートは VLAN に入りましたが、コアへの上りがまだ vlan1 のアクセスなので、PC はまだアドレスをもらえません（ipconfig /renew で DHCP request failed）。

### 4. LACP とトランク

工場出荷のままの port1.0.17・1.0.18 は同じ設定なので、そのまま束ねられます。束ねたあとの VLAN の設定は po1 に入れます。

```
F3-SW(config)#interface port1.0.17-1.0.18
F3-SW(config-if)#channel-group 1 mode active
F3-SW(config-if)#exit
F3-SW(config)#interface po1
F3-SW(config-if)#description to HQ-CORE
F3-SW(config-if)#switchport mode trunk
F3-SW(config-if)#switchport trunk allowed vlan add 10,20,30,99
F3-SW(config-if)#exit
F3-SW(config)#do show etherchannel
LAG Maximum        : 128
LAG Static  Maximum: 96
LAG Dynamic Maximum: 32
LAG Static  Count  : 0
LAG Dynamic Count  : 1
LAG Total   Count  : 1
Lacp Aggregator: po1
Member:
 port1.0.17
 port1.0.18
F3-SW(config)#do show etherchannel summary
Aggregator po1 (IfIndex: 4601)
 Admin Key: 0001 - Oper Key 0001
  Link: port1.0.17 (IfIndex: 5017) synchronized
  Link: port1.0.18 (IfIndex: 5018) synchronized
F3-SW(config)#do show vlan all
（略）
1       default          STATIC  ACTIVE  po1(u)
10      SALES            STATIC  ACTIVE  port1.0.1(u) port1.0.2(u) port1.0.3(u)
                                         port1.0.4(u) port1.0.5(u) port1.0.6(u)
                                         port1.0.7(u) port1.0.8(u) po1(t)
（略）
99      MGMT             STATIC  ACTIVE  po1(t)
```

- `switchport mode trunk` だけでは、タグ付きの VLAN はどれも通らない。allowed vlan add で 10・20・30・99 を足す
- po1(t) は「po1 がこの VLAN にタグ付きで入っている」、VLAN 1 の po1(u) は「ネイティブ VLAN（タグなし）が 1」

コア側（Cisco）も、2 本とも束ねて使っています。

```
HQ-CORE#show etherchannel summary
（略：Flags の説明など）
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SU)       LACP        Gi1/0/1(P)  Gi1/0/2(P)
```

3 階の PC がアドレスをもらい、本社のサーバーに届きます。

```
C:\>ipconfig /renew

   IP Address......................: 10.1.10.100
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 10.1.10.1
   DNS Server......................: 10.1.100.10
（F3-PC2 は 10.1.20.x、F3-PC3 は 10.1.30.x）
```

### 5. 管理（アドレス・デフォルトルート・SSH）

この時点では、HQ-ADM から 10.1.99.31 に ping しても返りません（まだアドレスがない）。

```
F3-SW(config)#interface vlan99
F3-SW(config-if)#ip address 10.1.99.31/24
F3-SW(config-if)#exit
F3-SW(config)#ip route 0.0.0.0/0 10.1.99.1
F3-SW(config)#crypto key generate hostkey rsa
Generating host key (1024 bits rsa)
This may take a while. Please wait ... Done

WARNING: The SSH server must now be enabled with "service ssh"
F3-SW(config)#service ssh
F3-SW(config)#no service telnet
F3-SW(config)#do show ip interface
Interface             IP-Address         Status          Protocol
lo                    unassigned         admin up        running
vlan1                 unassigned         admin up        running
vlan99                10.1.99.31/24      admin up        running
F3-SW(config)#do show ip route
Codes: C - connected, S - static
       * - candidate default

S*      0.0.0.0/0 [1/0] via 10.1.99.1, vlan99
C       10.1.99.0/24 is directly connected, vlan99
```

HQ-ADM から ping と SSH が通り、telnet は断られます。

```
C:\>ping 10.1.99.31
Reply from 10.1.99.31: bytes=32 time=2ms TTL=254
（略）
C:\>telnet 10.1.99.31
Trying 10.1.99.31 ...
% Connection refused by remote host

C:\>ssh -l netadmin 10.1.99.31
Password:
F3-SW>enable
F3-SW#show interface brief
Interface             Status          Protocol
port1.0.1             admin up        running
port1.0.2             admin up        down
（略）
port1.0.17            admin up        running
port1.0.18            admin up        running
po1                   admin up        running
lo                    admin up        running
vlan1                 admin up        running
vlan99                admin up        running
F3-SW#exit

[Connection to 10.1.99.31 closed by foreign host]
```

### 6. 保存

```
F3-SW#copy running-config startup-config
Building configuration...
[OK]
```

保存しないで再起動すると、工場出荷の設定に戻ります（3 階の PC は本社に届かなくなります）。

### 完成した設定（show running-config）

```
!
service password-encryption
!
hostname F3-SW
!
no banner motd
!
username netadmin privilege 15 password 8 $1$LiiDS0rF$WJ8WN1laOd01fNEki/VdR9
!
service ssh
!
no service telnet
!
clock timezone JST plus 9:00
!
spanning-tree mode rstp
!
vlan database
 vlan 10 name SALES
 vlan 20 name DEV
 vlan 30 name GUEST
 vlan 99 name MGMT
 vlan 10,20,30,99 state enable
!
interface port1.0.1-1.0.8
 switchport
 switchport mode access
 switchport access vlan 10
!
interface port1.0.9-1.0.12
 switchport
 switchport mode access
 switchport access vlan 20
!
interface port1.0.13-1.0.16
 switchport
 switchport mode access
 switchport access vlan 30
!
interface port1.0.17-1.0.18
 switchport
 switchport mode trunk
 switchport trunk allowed vlan add 10,20,30,99
 channel-group 1 mode active
!
interface po1
 description to HQ-CORE
 switchport
 switchport mode trunk
 switchport trunk allowed vlan add 10,20,30,99
!
interface vlan99
 ip address 10.1.99.31/24
!
ip route 0.0.0.0/0 10.1.99.1
!
line con 0
line vty 0 4
!
end
```

po1 に入れた VLAN の設定は、メンバーの port1.0.17・1.0.18 にも入っています。パスワードは password 8（暗号にした形）で出ます。

### 変更課題の解答例

```
F3-SW(config)#interface port1.0.16
F3-SW(config-if)#description F3-AP
F3-SW(config-if)#switchport mode trunk
F3-SW(config-if)#switchport trunk native vlan 99
F3-SW(config-if)#switchport trunk allowed vlan add 10,30
F3-SW(config-if)#end
F3-SW#show interface port1.0.16 switchport
 Interface name         : port1.0.16
 Switchport mode        : trunk
 Ingress filter          : enable
 Acceptable frame types  : all
 Default Vlan            : 99
 Configured Vlans         :    10 30 99
F3-SW#show vlan all
（略）
30      GUEST            STATIC  ACTIVE  port1.0.13(u) port1.0.14(u) port1.0.15(u)
                                         port1.0.16(t) po1(t)
99      MGMT             STATIC  ACTIVE  port1.0.16(u) po1(t)
```

F3-AP（AP の代わり。10.1.99.40）から 10.1.99.1 に届きます。次に、わざとネイティブ VLAN を allowed に書きます。

```
F3-SW(config)#interface port1.0.16
F3-SW(config-if)#switchport trunk allowed vlan add 10,30,99
F3-SW(config-if)#end
F3-SW#show interface port1.0.16 switchport
 Interface name         : port1.0.16
 Switchport mode        : trunk
 Ingress filter          : enable
 Acceptable frame types  : vlan-tagged only
 Default Vlan            : none
 Configured Vlans         :    10 30 99
```

ネイティブ VLAN が none になり、AP のタグなしの通信（管理）が通らなくなりました（F3-AP から 10.1.99.1 に届かない）。AW+ では、allowed vlan add にネイティブ VLAN を書かないのが決まりです。元に戻して保存します。

```
F3-SW(config)#interface port1.0.16
F3-SW(config-if)#switchport trunk allowed vlan remove 99
F3-SW(config-if)#switchport trunk native vlan 99
F3-SW(config-if)#end
F3-SW#copy running-config startup-config
Building configuration...
[OK]
```

### 考えてみよう（答え）

1. タグ付きの VLAN がどれも通らないので、3 階の PC は DHCP でアドレスをもらえず、本社にも届きません。Cisco とちがい、AW+ のトランクは add した VLAN しか通しません。
2. po1 のネイティブ VLAN（タグなしで送る VLAN）が 1 であることです。コアの Po1 もネイティブ VLAN は 1 なので合っています（このお題では、どちらも VLAN 1 は使っていません）。
3. 1 本でも po1 は動くので、ふだんは通信できてしまうからです。F3-SW の show etherchannel の Member に 1 本しかないこと、HQ-CORE の show etherchannel summary で Gi1/0/2 が I（束ねられていない）になっていることで気づけます（お題 235-4）。
4. F3-SW の返事（あて先 10.1.100.50）は自分のネットワーク（10.1.99.0/24）ではないので、デフォルトルートで 10.1.99.1（HQ-CORE の Vlan99）に送り、HQ-CORE が VLAN 100 の HQ-ADM に届けます。デフォルトルートがないと、F3-SW の中で送り先がなく止まります（同じ VLAN 99 のコアからの ping は届くのに、HQ-ADM からは届かない）。

## 解答例 お題 235 障害対応 アライドテレシス

### 235-1 来客用の席の PC だけ、ネットワークにつながらない

```
F3-SW#show vlan all
（略）
20      DEV              STATIC  ACTIVE  port1.0.9(u) port1.0.10(u) port1.0.11(u)
                                         port1.0.12(u) po1(t)
30      GUEST            STATIC  ACTIVE  port1.0.13(u) port1.0.14(u) port1.0.15(u)
                                         port1.0.16(u)
99      MGMT             STATIC  ACTIVE  po1(t)
F3-SW#show interface po1 switchport
 Interface name         : po1
 Switchport mode        : trunk
 Ingress filter          : enable
 Acceptable frame types  : all
 Default Vlan            : 1
 Configured Vlans         :    1 10 20 99
F3-SW#show running-config interface po1
interface po1
 description to HQ-CORE
 switchport
 switchport mode trunk
 switchport trunk allowed vlan add 10,20,99
!
```

原因：VLAN 30 を足したとき、コアへの po1 に `switchport trunk allowed vlan add 30` を入れていなかった。AW+ のトランクは add した VLAN しか通さないので、VLAN 30 の通信がコアに届かず、PC3 は DHCP でアドレスをもらえません（Cisco のつもりで「トランクは全部通る」と考えると見落とす）。

```
F3-SW(config)#interface po1
F3-SW(config-if)#switchport trunk allowed vlan add 30
F3-SW(config-if)#end
F3-SW#copy running-config startup-config
Building configuration...
[OK]
```

F3-PC3 で ipconfig /renew をすると 10.1.30.x をもらい、10.1.30.1 に届きます。

報告のポイント：来客用 VLAN 30 がコアへのトランク（po1）に入っていなかった。po1 に VLAN 30 を足して、PC3 がアドレスをもらえることを確認、保存済み。今後 VLAN を足すときは、トランクの allowed vlan add もセットで行う。

### 235-2 本社の管理 PC から F3-SW に入れない

```
C:\>ping 10.1.99.31        （HQ-ADM から）
Request timed out.
（略）

HQ-CORE#ping 10.1.99.31
Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 10.1.99.31, timeout is 2 seconds:
!!!!!
Success rate is 100 percent (5/5), round-trip min/avg/max = 1/2/4 ms

F3-SW#show ip route
Codes: C - connected, S - static
       * - candidate default

S*      0.0.0.0/0 [1/0] via 10.1.99.254, vlan99
C       10.1.99.0/24 is directly connected, vlan99
```

原因：F3-SW のデフォルトルートが、古いゲートウェイの 10.1.99.254 のままだった。同じ VLAN 99 にいるコアからの ping には、経路を使わずに返事できるので届きます。別のネットワークの HQ-ADM への返事は、デフォルトルートで 10.1.99.254 に送ろうとしますが、そのアドレスはもうないので届きません。

```
F3-SW(config)#no ip route 0.0.0.0/0 10.1.99.254
F3-SW(config)#ip route 0.0.0.0/0 10.1.99.1
F3-SW(config)#end
F3-SW#show ip route
（略）
S*      0.0.0.0/0 [1/0] via 10.1.99.1, vlan99
C       10.1.99.0/24 is directly connected, vlan99
F3-SW#copy running-config startup-config
```

HQ-ADM から ping と `ssh -l netadmin 10.1.99.31` が通ります。

報告のポイント：F3-SW のデフォルトルートが入れ替え前のゲートウェイ（10.1.99.254）のままだった。10.1.99.1 に直して、HQ-ADM から ping・SSH を確認、保存済み。ゲートウェイを変えるときは、全フロアのスイッチの一覧で確かめる。

### 235-3 開発部の PC のアドレスが営業部のものになっている

```
F3-SW#show vlan all
（略）
10      SALES            STATIC  ACTIVE  port1.0.1(u) port1.0.2(u) port1.0.3(u)
                                         port1.0.4(u) port1.0.5(u) port1.0.6(u)
                                         port1.0.7(u) port1.0.8(u) port1.0.9(u)
                                         port1.0.10(u) po1(t)
20      DEV              STATIC  ACTIVE  port1.0.11(u) port1.0.12(u) po1(t)
F3-SW#show running-config
（略）
interface port1.0.1-1.0.10
 switchport
 switchport mode access
 switchport access vlan 10
!
interface port1.0.11-1.0.12
 switchport
 switchport mode access
 switchport access vlan 20
```

原因：営業部の範囲を `interface port1.0.1-1.0.10` で広げたので、開発部の port1.0.9・1.0.10 が VLAN 10 に上書きされた。範囲で設定するときは、ほかの部署のポートと重ならないか、先に show vlan all で確かめます。

```
F3-SW(config)#interface port1.0.9-1.0.10
F3-SW(config-if)#switchport access vlan 20
F3-SW(config-if)#end
F3-SW#copy running-config startup-config
```

F3-PC2 で ipconfig /renew をすると 10.1.20.x をもらいます。

報告のポイント：席替えで営業部のポートを広げたとき、開発部のポート（1.0.9・1.0.10）まで VLAN 10 にしていた。VLAN 20 に戻し、PC2 のアドレスを確認、保存済み。席替えのときは、ポートと部署の対応表（x230 設定シート）を先に直してから設定する。

### 235-4 コアの工事で 1 本止めたら、3 階が全部止まった

```
F3-SW#show etherchannel
（略）
Lacp Aggregator: po1
Member:
 port1.0.17
F3-SW#show etherchannel summary
Aggregator po1 (IfIndex: 4601)
 Admin Key: 0001 - Oper Key 0001
  Link: port1.0.17 (IfIndex: 5017) disabled
F3-SW#show interface brief
（略）
port1.0.17            admin up        down
port1.0.18            admin up        running
po1                   admin up        down

HQ-CORE#show etherchannel summary
（略：Flags の説明など）
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SD)       LACP        Gi1/0/1(D)  Gi1/0/2(I)
```

原因：port1.0.18 が po1 に入っていなかった（channel-group がない）。ふだんは port1.0.17 の 1 本で po1 が動いていたので気づかず、Gi1/0/1 を止めたら po1 が down になりました。port1.0.18 は vlan1 のアクセスポートのままで、コア側の Gi1/0/2 は I（束ねられていない）です。

po1 と VLAN の設定がちがうポートは、そのままでは束ねられません。先に同じ設定にしてから channel-group を入れます。

```
F3-SW(config)#interface port1.0.18
F3-SW(config-if)#channel-group 1 mode active
% （シミュレータ）port1.0.18 は po1 と VLAN の設定がちがうため、束ねられません。束ねるポートは同じ VLAN の設定にしておきます（実機のエラーの文言は確かめられませんでした）
F3-SW(config-if)#switchport mode trunk
F3-SW(config-if)#switchport trunk allowed vlan add 10,20,30,99
F3-SW(config-if)#channel-group 1 mode active
F3-SW(config-if)#end
F3-SW#show etherchannel summary
Aggregator po1 (IfIndex: 4601)
 Admin Key: 0001 - Oper Key 0001
  Link: port1.0.17 (IfIndex: 5017) disabled
  Link: port1.0.18 (IfIndex: 5018) synchronized
F3-SW#copy running-config startup-config
```

Gi1/0/1 を止めたままでも、port1.0.18（Gi1/0/2）だけで 3 階がつながります。工事が終わったら Gi1/0/1 を no shutdown して、2 本とも synchronized になることを確かめます。

報告のポイント：冗長のはずの上り 2 本のうち、port1.0.18 が LACP に入っていなかった。port1.0.18 を po1 に入れて、1 本でも通信できることを確認、保存済み。構築のときに show etherchannel の Member と、コア側の P を両方確かめる手順を足す。

### 235-5 来客用の席の PC が、試験のあとからつながらない

```
F3-SW#show interface port1.0.13 switchport
 Interface name         : port1.0.13
 Switchport mode        : access
 Ingress filter          : enable
 Acceptable frame types  : all
 Default Vlan            : 1
 Configured Vlans         :    1
F3-SW#show running-config
（略）
interface port1.0.13
 switchport
 switchport mode access
!
interface port1.0.14-1.0.16
 switchport
 switchport mode access
 switchport access vlan 30
```

原因：port1.0.13 を trunk にしてから access に戻したとき、AW+ では所属 VLAN が vlan1 に戻った（`switchport access vlan 30` が消えた）。Cisco はモードを変えても access vlan の設定が残るので、同じつもりで戻すとこうなります。vlan1 には DHCP がないので、PC3 はアドレスをもらえません。

```
F3-SW(config)#interface port1.0.13
F3-SW(config-if)#switchport access vlan 30
F3-SW(config-if)#end
F3-SW#copy running-config startup-config
```

F3-PC3 で ipconfig /renew をすると 10.1.30.x をもらいます。

報告のポイント：試験で trunk にしたポートを access に戻したとき、AW+ の動きで VLAN 30 の設定が消えていた。VLAN 30 を入れなおし、PC3 のアドレスを確認、保存済み。モードを切りかえたあとは show interface switchport で所属 VLAN を確かめる。
