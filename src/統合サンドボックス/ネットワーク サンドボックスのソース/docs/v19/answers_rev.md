## 解答例 お題 226 設定のレビュー（新宿支店の業者の設定）

出力はシミュレーターのものです（日時・ハッシュ・パスワードはラボ用の値）。長い出力は（略）で省いています。

### 1. 読む（レビュー記録の例）

3 台の show running-config を社内の決まりと見比べると、次のものが見つかります。レビュー記録シートの「レビュー記録」には、この形で書きます。

| 番号 | 機器 | いまの設定 | 何がいけないか | 重さ | 直し方 |
| --- | --- | --- | --- | --- | --- |
| 1 | SJ-RTR | snmp-server community public RW | だれでも知っている public で、書きこみ（RW）までできる。設定を書きかえられるおそれ | 高 | no snmp-server community public。MINATO-RO の RO を ACL（MON だけ）付きで |
| 2 | SJ-RTR | ACL USER-IN が permit ip any any → deny（利用者 → 管理）の順 | 上から順に見るので、deny は一度も使われない（matches が付かない）。利用者の PC から機器の管理に入れる | 高 | deny を permit any any より上にする（作り直す） |
| 3 | SJ-RTR | line vty：transport input telnet ssh、access-class なし | telnet（暗号化なし）が使える。どこからでも入れる | 高 | transport input ssh、access-class VTY-MGMT in（10.226.100.0/24） |
| 4 | SJ-RTR | enable password Sj#2026、username admin password 0 Admin#26、no service password-encryption | パスワードが平文のまま。設定を見た人にわかる。業者のユーザーが残る | 高 | enable secret、username netadmin … secret、service password-encryption、no username admin |
| 5 | SJ-RTR | ip http server | 使わない Web 画面が開いている（PC1 から見える） | 中 | no ip http server |
| 6 | SJ-RTR | line vty：exec-timeout 0 0 | ずっと切れない。席を離れたままの画面が使われるおそれ | 中 | exec-timeout 10 0 |
| 7 | 3 台 | logging host・ntp server・clock timezone がない、service timestamps log に localtime がない | 事故のときにログが残らない。時刻が UTC で、機器ごとにずれる | 中 | logging host 10.226.100.10、ntp server 10.226.100.10、clock timezone JST 9 0 など |
| 8 | 3 台 | banner motd がない | 不正アクセスの警告がない | 低 | banner motd |
| 9 | SJ-SW1・SW2 | line vty：password cisco と login、enable password Sj#2026 | 2 台とも同じかんたんなパスワードで telnet。だれのログインかもわからない | 高 | netadmin で login local、SSH だけ、access-class、enable secret |
| 10 | SJ-SW1・SW2 | snmp-server community public RO（ACL なし） | だれでも読める（構成がもれる） | 高 | MINATO-RO と ACL |
| 11 | SJ-SW2 | spanning-tree vlan 1,10,99 priority 4096 | SJ-SW1 の設定をコピーしたまま。2 階のスイッチが STP のルートになり、1 階の通信も 2 階を通る形になる（ルートの選び方がアドレスの大きさだのみ） | 高 | SJ-SW2 から消し、SJ-SW1 に入れる |
| 12 | SJ-SW1 | Gi0/2：switchport mode dynamic desirable（SJ-SW2 側は何も書いていない＝dynamic auto） | DTP（相手まかせ）でトランクになっている。全部の VLAN が通る | 中 | 両側を mode trunk、allowed vlan 10,99、nonegotiate |
| 13 | SJ-SW1 | Gi0/1・Gi0/2：allowed vlan の指定なし | 使わない VLAN（1 など）もトランクを通る | 中 | allowed vlan 10,99 |
| 14 | SJ-SW1・SW2 | 空きポート（SW1 の Fa0/3〜Fa0/8、SW2 の Fa0/2〜Fa0/8・Gi0/2）が VLAN 1 で有効 | だれかが空きポートにつなぐと、そのまま使える | 中 | VLAN 999（UNUSED）、description UNUSED、shutdown |
| 15 | SJ-SW1・SW2 | PC のポートに portfast だけ（bpduguard なし） | PC のポートに小さなスイッチをつながれると、ループや STP の乱れのおそれ | 中 | spanning-tree bpduguard enable |
| 16 | SJ-SW1 | Gi0/2 の description SJ-RTR | 本当は SJ-SW2 へのポート（コピーのまま）。障害のときにまちがえる | 低 | description SJ-SW2 |

### 2. 動かして確かめる

読んで見つけたことが、本当に起きることを確かめます（番号はレビュー記録の番号）。

```
（2・5・9）
C:\>ping 10.226.99.11
Reply from 10.226.99.11: bytes=32 time=2ms TTL=254
（略）
C:\>curl http://10.226.10.1
<!DOCTYPE html>
<html><head><title>SJ-RTR</title></head>
（略）
C:\>telnet 10.226.99.11
Trying 10.226.99.11 ...Open

User Access Verification

Password: 

SJ-SW1>

（1・10・7）
[root@mon ~]# snmpwalk -v2c -c public 10.226.255.2 sysName
SNMPv2-MIB::sysName.0 = STRING: SJ-RTR.minato.local
[root@mon ~]# snmpwalk -v2c -c public 10.226.99.12 sysName
SNMPv2-MIB::sysName.0 = STRING: SJ-SW2
[root@mon ~]# ls /var/log/network/
[root@mon ~]#

（2）
SJ-RTR#show access-lists USER-IN
Extended IP access list USER-IN
    20 permit ip any any (9 matches)
    30 deny ip 10.226.10.0 0.0.0.255 10.226.99.0 0.0.0.255

（11・12）
SJ-SW1#show interfaces trunk

Port        Mode             Encapsulation  Status        Native vlan
Gi0/1       on               802.1q         trunking      1
Gi0/2       desirable        n-802.1q       trunking      1

Port        Vlans allowed on trunk
Gi0/1       1-4094
Gi0/2       1-4094
（略）
SJ-SW1#show spanning-tree vlan 10

VLAN0010
  Spanning tree enabled protocol ieee
  Root ID    Priority    4106
             Address     5254.00e0.1bab
             Cost        4
             Port        10 (GigabitEthernet0/2)
（略）

（7）
SJ-RTR#show ntp associations
%NTP is not enabled.
```

USER-IN の番号が 20 から始まるのは、remark が 10 番を使っているからです。

### 3. 直す設定

機器ごとに、入れる設定を書き出します（レビュー記録シートの「直す設定」）。順番は SJ-RTR → SJ-SW2 → SJ-SW1 → SJ-SW2（nonegotiate）です。SJ-SW1 のトランクを先に nonegotiate にすると、SJ-SW2（dynamic auto）がトランクにならず、2 階が切れます。

SJ-RTR（ADMIN-PC から ssh -l admin 10.226.255.2）：

```
clock timezone JST 9 0
service timestamps log datetime msec localtime show-timezone
service password-encryption
no enable password
enable secret Minato#En4ble
username netadmin privilege 15 secret Minato#Adm1n
no username admin           ← netadmin で入れるのを確かめてから
no ip domain lookup
no ip http server
no ip http secure-server
no ip access-list extended USER-IN
ip access-list extended USER-IN
 remark USER VLAN must not reach MGMT VLAN
 deny ip 10.226.10.0 0.0.0.255 10.226.99.0 0.0.0.255
 permit ip any any
ip access-list standard VTY-MGMT
 permit 10.226.100.0 0.0.0.255
ip access-list standard SNMP-RO
 permit host 10.226.100.10
no snmp-server community public
snmp-server community MINATO-RO RO SNMP-RO
logging host 10.226.100.10
logging trap informational
ntp server 10.226.100.10
banner motd ^Authorized access only. All activity is logged.^
line vty 0 4
 access-class VTY-MGMT in
 exec-timeout 10 0
 login local
 transport input ssh
```

USER-IN を消して作り直しているあいだ、ACL は空です（空の ACL は全部を通します）。短いあいだですが、利用者から管理に入れる時間ができます。気になるときは、番号を付けて入れかえる方法もあります（`ip access-list extended USER-IN` の中で `15 deny ip 10.226.10.0 0.0.0.255 10.226.99.0 0.0.0.255` を入れてから `no 30`）。その場合、番号は 10（remark）・15（deny）・20（permit）になるので、あとで間に入れる行の番号もそれに合わせます。

SJ-SW2（ADMIN-PC から telnet 10.226.99.12、1 回目）：

```
（共通：clock timezone・service timestamps・service password-encryption・no enable password・enable secret・username netadmin・no ip domain lookup）
ip domain name minato.local
crypto key generate rsa modulus 2048
ip ssh version 2
vlan 999
 name UNUSED
no spanning-tree vlan 1,10,99 priority 4096
interface FastEthernet0/1
 spanning-tree bpduguard enable
interface range FastEthernet0/2 - 8 , GigabitEthernet0/2
 description UNUSED
 switchport mode access
 switchport access vlan 999
 shutdown
interface GigabitEthernet0/1
 switchport mode trunk
 switchport trunk allowed vlan 10,99
（共通：VTY-MGMT・SNMP-RO・no snmp-server community public・snmp-server community MINATO-RO RO SNMP-RO・logging host・logging trap・ntp server・banner motd）
line vty 0 4
 no password
 access-class VTY-MGMT in
 exec-timeout 10 0
 login local
 transport input ssh
```

SJ-SW1（ADMIN-PC から telnet 10.226.99.11）：SJ-SW2 と同じ共通の部分に、次を足します。

```
spanning-tree vlan 1,10,99 priority 4096
interface range FastEthernet0/1 - 2
 spanning-tree bpduguard enable
interface range FastEthernet0/3 - 8
 description UNUSED
 switchport mode access
 switchport access vlan 999
 shutdown
interface GigabitEthernet0/1
 switchport trunk allowed vlan 10,99
 switchport nonegotiate
interface GigabitEthernet0/2
 description SJ-SW2
 switchport mode trunk
 switchport trunk allowed vlan 10,99
 switchport nonegotiate
```

SJ-SW2（2 回目、ADMIN-PC から ssh -l netadmin 10.226.99.12）：

```
interface GigabitEthernet0/1
 switchport nonegotiate
```

### 4. 直す（SJ-RTR の例）

控えを取り、保険をかけます。

```
C:\>ssh -l admin 10.226.255.2

Password: 

SJ-RTR>enable
Password: 
SJ-RTR#copy running-config flash:pre-review.cfg
Destination filename [pre-review.cfg]? 
Building configuration...
1448 bytes copied in 0.130 secs (11138 bytes/sec)
SJ-RTR#dir flash:
Directory of flash:/

   283  -rwx        1448  Dec 23 2026 04:41:06 +00:00  pre-review.cfg
（略）
SJ-RTR#reload in 15
Reload scheduled in 15 minutes by admin on vty0 (10.226.100.50)
Reload reason: Reload Command
Proceed with reload? [confirm]
SJ-RTR#show reload
Reload scheduled in 15 minutes by admin on vty0 (10.226.100.50)
Reload reason: Reload Command
```

直す設定を入れたら、何を変えたかを差分で見ます。+ は足した行、- は消した行、最後の注記は ACL の行の順番が変わったことです。

```
SJ-RTR#show archive config differences flash:pre-review.cfg system:running-config
!Contextual Config Diffs:
+service timestamps log datetime msec localtime show-timezone
+service password-encryption
+enable secret 5 $1$eVrn$88kS46/e22hDg/QyQ1O.YQ
+clock timezone JST 9 0
+no ip domain lookup
+username netadmin privilege 15 secret 5 $1$tr09$233nmOiZFgHx5BuGtqA9DR
+no ip http server
+ip access-list standard SNMP-RO
 +permit 10.226.100.10
+ip access-list standard VTY-MGMT
 +permit 10.226.100.0 0.0.0.255
+logging host 10.226.100.10
+snmp-server community MINATO-RO RO SNMP-RO
+banner motd ^CAuthorized access only. All activity is logged.^C
line vty 0 4
 +exec-timeout 10 0
 +access-class VTY-MGMT in
 +transport input ssh
+ntp server 10.226.100.10
-service timestamps log datetime msec
-no service password-encryption
-enable password Sj#2026
-username admin password 0 Admin#26
-ip http server
-snmp-server community public RW
line vty 0 4
 -exec-timeout 0 0
 -transport input telnet ssh
!
!The following order-dependent line(s) were re-ordered
!ip access-list extended USER-IN
! permit ip any any
```

保険を取り消す前に、別の画面（MON）から、新しいユーザーで入れることを確かめます。

```
[root@mon ~]# ssh netadmin@10.226.255.2
The authenticity of host '10.226.255.2 (10.226.255.2)' can't be established.
（略）
Are you sure you want to continue connecting (yes/no/[fingerprint])? yes
Warning: Permanently added '10.226.255.2' (RSA) to the list of known hosts.
Password: 
Authorized access only. All activity is logged.

SJ-RTR#show privilege
Current privilege level is 15
```

入れたら、保険を取り消して保存します。

```
SJ-RTR#reload cancel

***
*** --- SHUTDOWN ABORTED ---
***

SJ-RTR#write memory
Building configuration...
[OK]
SJ-RTR#show archive config differences
!Contextual Config Diffs:
!No changes were found
```

スイッチも同じ流れです。telnet で入ったので、reload in は Reload scheduled in 15 minutes by vty0 (10.226.100.50) と、ユーザー名なしで出ます。

### 5. 直したあとの確かめ

```
C:\>ping 10.226.100.10
Reply from 10.226.100.10: bytes=32 time=1ms TTL=126
（略）
C:\>ping 10.226.99.11
Reply from 10.226.10.1: Destination host unreachable.
（略）
C:\>curl http://10.226.10.1
curl: (7) Failed to connect to 10.226.10.1 port 80 after 5 ms: Couldn't connect to server
C:\>ssh -l netadmin 10.226.10.1
% Connection refused by remote host
```

PC1 は本社に届き、管理 VLAN には届かず（USER-IN の deny）、ルーターの Web 画面も止まり、ルーターに SSH もできません（VTY-MGMT）。

```
C:\>telnet 10.226.99.11
Trying 10.226.99.11 ...
% Connection refused by remote host
C:\>ssh -l netadmin 10.226.99.12

Password: 
Authorized access only. All activity is logged.

SJ-SW2#

[root@mon ~]# snmpwalk -v2c -c public 10.226.255.2 sysName
Timeout: No Response from 10.226.255.2.
[root@mon ~]# snmpwalk -v2c -c MINATO-RO 10.226.99.11 sysName
SNMPv2-MIB::sysName.0 = STRING: SJ-SW1.minato.local
[root@mon ~]# ls /var/log/network/
sj-rtr.log  sj-sw1.log  sj-sw2.log
[root@mon ~]# tail -3 /var/log/network/sj-rtr.log
Dec 23 13:48:31 10.226.255.2 1: Dec 23 13:48:31.053 JST: %SYS-5-CONFIG_I: Configured from console by admin on vty0 (10.226.100.50)
Dec 23 13:48:31 10.226.255.2 2: Dec 23 13:48:31.322 JST: %SYS-5-SCHEDULED_RELOAD_CANCELLED: Scheduled reload cancelled at 13:48:31 JST Wed Dec 23 2026

SJ-RTR#show ntp associations

  address         ref clock       st   when   poll reach  delay  offset   disp
*~10.226.100.10   LOCL             8     18     64   377  1.000   0.500  0.430
 * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured
SJ-RTR#show clock
13:48:39.800 JST Wed Dec 23 2026
SJ-RTR#show running-config | include password|secret
service password-encryption
enable secret 5 $1$eVrn$88kS46/e22hDg/QyQ1O.YQ
username netadmin privilege 15 secret 5 $1$tr09$233nmOiZFgHx5BuGtqA9DR
```

STP とトランク（SJ-SW1）：

```
SJ-SW1#show spanning-tree root

                                        Root    Hello Max Fwd
Vlan                   Root ID          Cost    Time  Age Dly  Root Port
---------------- -------------------- --------- ----- --- ---  ------------
VLAN0001         4097 5254.003c.1d3e          0     2  20  15  
VLAN0010         4106 5254.003c.1d3e          0     2  20  15  
VLAN0099         4195 5254.003c.1d3e          0     2  20  15  
（略）
SJ-SW1#show interfaces trunk

Port        Mode             Encapsulation  Status        Native vlan
Gi0/1       on               802.1q         trunking      1
Gi0/2       on               802.1q         trunking      1

Port        Vlans allowed on trunk
Gi0/1       10,99
Gi0/2       10,99
（略）
```

### 6. 戻し方（configure replace）

直している途中でおかしくなったら、控えにまるごと戻せます。list を付けると、戻すために入れたコマンドが出ます。

```
SJ-SW2#configure replace flash:pre-review.cfg list force
!List of commands:
no service timestamps log datetime msec localtime show-timezone
no service password-encryption
no enable secret 5 $1$eVrn$88kS46/e22hDg/QyQ1O.YQ
（略）
interface GigabitEthernet0/1
 no switchport trunk allowed vlan 10,99
 no switchport mode trunk
 no switchport nonegotiate
（略）
enable password Sj#2026
spanning-tree vlan 1 priority 4096
（略）
line vty 0 4
 password cisco
 login
end

Total number of passes: 1
Rollback Done

SJ-SW2#show archive config differences flash:pre-review.cfg system:running-config
!Contextual Config Diffs:
!No changes were found
```

保存した設定に戻すときは `configure replace nvram:startup-config force` です。reload しないので、つながっている画面は切れません（ただし vty の設定も戻るので、戻したあとの決まりで入れるかは別の話です）。

### 考えてみよう の答え（お題 226）

1. いちばん先は、外からさわられる・書きかえられるもの：SNMP の public RW（1）、利用者から管理に入れる ACL（2）、telnet と共通のパスワード（3・9）です。重さは「起きたときの大きさ（止まる・もれる・書きかえられる）」と「起きやすさ（だれでもできるか）」で決めます。説明のまちがい（16）は、起きても困るのは調べる人だけなので低です。
2. 決まりを「あるべき行」の一覧にして、機器の設定と比べるスクリプトを作ります（例：Netmiko で show running-config を集め、logging host 10.226.100.10 があるか、snmp-server community public がないかを調べる。Ansible の ios_config で決まりの行を配り、check モードでちがいを出す）。お題 196〜199 のやり方がそのまま使えます。目で見るのは、機械で決めにくいところ（ACL の中身・STP の設計・説明）に集中できます。
3. ① Save? で yes と答えたとき（もどる先が今の設定になる）。② 予約したあとに write memory したとき（同じ）。③ 再起動しても直らない変更（VLAN のデータベース vlan.dat、フラッシュのファイルの削除、ほかの機器の設定）。④ 再起動そのものが困るとき（止まる時間が長い・業務時間中）。⑤ 予約の時間が短すぎて、作業の途中で再起動してしまうとき。
4. レビュー記録をそのまま渡し、番号ごとに「いまの設定」「なぜいけないか」「社内の決まり（あるべき設定）」を書きます。直したあとに、show running-config と、確かめた結果（どのコマンドで何が見えたか）を出してもらう約束にします。業者のユーザーとパスワードは、引きわたしのときにこちらで消すことも伝えます。

### 変更課題の解答例（お題 226）

SJ-SW1：

```
vlan 40
 name MEETING
interface FastEthernet0/5
 description PC4
 switchport access vlan 40
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
interface GigabitEthernet0/1
 switchport trunk allowed vlan add 40
```

SJ-RTR：

```
interface GigabitEthernet0/1.40
 description MEETING
 encapsulation dot1Q 40
 ip address 10.226.40.1 255.255.255.0
 ip access-group USER-IN in
ip access-list extended USER-IN
 25 deny ip 10.226.40.0 0.0.0.255 10.226.99.0 0.0.0.255
```

Fa0/5 は UNUSED（VLAN 999・shutdown・description UNUSED）にしてあったので、VLAN・説明・no shutdown を全部入れなおします。switchport mode access はもとのまま残ります。

```
SJ-SW1#show interfaces trunk
（略）
Port        Vlans allowed on trunk
Gi0/1       10,40,99
Gi0/2       10,99
（略）
SJ-RTR#show access-lists USER-IN
Extended IP access list USER-IN
    20 deny ip 10.226.10.0 0.0.0.255 10.226.99.0 0.0.0.255 (10 matches)
    25 deny ip 10.226.40.0 0.0.0.255 10.226.99.0 0.0.0.255
    30 permit ip any any (6 matches)
SJ-RTR#write memory
Building configuration...
[OK]
SJ-RTR#show archive config differences
!Contextual Config Diffs:
!No changes were found
```

PC4 から ping 10.226.40.1・10.226.100.10 が届き、ping 10.226.99.11 は Destination host unreachable です。2 階（Gi0/2）は 10,99 のままなので、PC3 もそのまま使えます。

## 解答例 お題 227 障害対応 レビューしないで入れた変更のトラブル

### 227-1

調べる：PC3 は SJ-RTR（10.226.10.1）に届きません。SJ-SW1 の show interfaces trunk で、Gi0/2 の Vlans allowed on trunk が 40 だけです。

```
SJ-SW1#show interfaces trunk

Port        Mode             Encapsulation  Status        Native vlan
Gi0/1       on               802.1q         trunking      1
Gi0/2       on               802.1q         trunking      1

Port        Vlans allowed on trunk
Gi0/1       10,40,99
Gi0/2       40
（略）
```

原因：switchport trunk allowed vlan 40 は、通す VLAN を「40 だけ」に置きかえるコマンドです。それまでの 10・99 が消えたので、2 階の利用者（VLAN 10）と SJ-SW2 の管理（VLAN 99）が通らなくなりました。足すときは switchport trunk allowed vlan add 40 です。

直す（SJ-SW1 と、SJ-SW2 はコンソールから）：

```
SJ-SW1(config)#interface GigabitEthernet0/2
SJ-SW1(config-if)# switchport trunk allowed vlan 10,40,99
SJ-SW2(config)#interface GigabitEthernet0/1
SJ-SW2(config-if)# switchport trunk allowed vlan 10,40,99
（両方で write memory）
```

確かめ：両側の Vlans allowed on trunk が 10,40,99。PC3 から ping 10.226.10.1・10.226.100.10 が届く。ADMIN-PC から ssh -l netadmin 10.226.99.12 で入れる。

再発防止：トランクの変更は、入れる前に「いま通っている VLAN」（show interfaces trunk）と、入れたあとにどうなるかを書いてレビューする。allowed vlan を変えるときは add・remove を使う。

### 227-2

調べる：ADMIN-PC から ssh で % Connection refused by remote host。コンソールから見ると、VTY-MGMT が 0.0.0.0, wildcard bits 255.255.255.0 になっています。

```
SJ-RTR#show access-lists VTY-MGMT
Standard IP access list VTY-MGMT
    10 permit 0.0.0.0, wildcard bits 255.255.255.0
SJ-RTR#show running-config | section line vty
line vty 0 4
 exec-timeout 10 0
 login local
 access-class VTY-MGMT in
 transport input ssh
```

原因：作業者は permit 10.226.100.0 255.255.255.0 と、wildcard のところにサブネットマスクを書きました。wildcard の 1 のところは「見ない」なので、255.255.255.0 は前の 3 つの数字を見ず、最後の数字が 0 かどうかだけを見ます。IOS はアドレスを 0.0.0.0 に直して保存し、最後が .0 のアドレス（ふつうは使わない）だけを許すことになりました。access-class は新しい接続だけを調べるので、作業中の画面は切れず、抜けたあとで気づきました。

直す（コンソールから）：

```
SJ-RTR(config)#ip access-list standard VTY-MGMT
SJ-RTR(config-std-nacl)# no 10
SJ-RTR(config-std-nacl)# permit 10.226.100.0 0.0.0.255
SJ-RTR#show access-lists VTY-MGMT
Standard IP access list VTY-MGMT
    10 permit 10.226.100.0, wildcard bits 0.0.0.255
SJ-RTR#write memory
```

確かめ：ADMIN-PC から ssh -l netadmin 10.226.255.2 で入れる（Current privilege level is 15）。PC1 からは % Connection refused by remote host のまま。

再発防止：vty を絞る作業は、reload in の保険をかけ、別の画面で新しく入れることを確かめてから保存する（お題 226 の手順）。ACL を入れたら show access-lists で、IOS が保存した形（wildcard bits）を読む。

### 227-3

調べる：PC1 から http://10.226.100.10 が開けます。USER-IN を見ると、足した deny は 40 番で、permit ip any any（30 番）の下にあります。curl のあとで見ると、30 番の matches だけが増えます。

```
SJ-RTR#show access-lists USER-IN
Extended IP access list USER-IN
    20 deny ip 10.226.10.0 0.0.0.255 10.226.99.0 0.0.0.255
    30 permit ip any any (1 match)
    40 deny tcp 10.226.10.0 0.0.0.255 host 10.226.100.10 eq www
```

原因：番号を付けずに足した行は、いちばん下（最後の番号 + 10）に入ります。ACL は上から順に見て、最初に一致した行で決まるので、Web の通信は 30 番の permit ip any any で通ってしまい、40 番まで来ません。

直す：

```
SJ-RTR(config)#ip access-list extended USER-IN
SJ-RTR(config-ext-nacl)# no 40
SJ-RTR(config-ext-nacl)# 25 deny tcp 10.226.10.0 0.0.0.255 host 10.226.100.10 eq www
SJ-RTR#write memory
```

確かめ：

```
C:\>curl http://10.226.100.10
curl: (7) Failed to connect to 10.226.100.10 port 80 after 2 ms: No route to host
C:\>ping 10.226.100.10
Reply from 10.226.100.10: bytes=32 time=1ms TTL=126
（略）
SJ-RTR#show access-lists USER-IN
Extended IP access list USER-IN
    20 deny ip 10.226.10.0 0.0.0.255 10.226.99.0 0.0.0.255
    25 deny tcp 10.226.10.0 0.0.0.255 host 10.226.100.10 eq www (1 match)
    30 permit ip any any (5 matches)
```

PC1 から Web は止まり（curl が Failed to connect）、ping はそのまま。本社の ADMIN-PC からは MON の Web 画面が見えます。

再発防止：ACL に行を足すときは、先に show access-lists で番号を見て、どこに入るかを決めて番号付きで書く。入れたあとに、止めたい通信を流して、その行の matches が増えるかを見る。

### 227-4

調べる：PC4 は SJ-RTR（10.226.40.1）に届きません。SJ-RTR は停電で起動しなおし、Gi0/1.40 がありません。SJ-SW1 には VLAN 40 も Gi0/1 の 40 も残っています。

```
SJ-RTR#show version | include uptime|returned
SJ-RTR uptime is 7 hours, 12 minutes
System returned to ROM by power-on
SJ-RTR#show ip interface brief
Interface                  IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0         10.226.255.2    YES NVRAM  up                    up
GigabitEthernet0/1         unassigned      YES unset  up                    up
（略）
GigabitEthernet0/1.10      10.226.10.1     YES NVRAM  up                    up
GigabitEthernet0/1.99      10.226.99.1     YES NVRAM  up                    up
SJ-RTR#show archive config differences
!Contextual Config Diffs:
!No changes were found
SJ-SW1#show vlan brief | include 40
40   MEETING                          active    Fa0/5
```

原因：先週の作業で、SJ-RTR の設定（Gi0/1.40 と USER-IN の 25 番）を write memory しませんでした。停電で起動しなおしたとき、保存した設定（startup-config）で起動したので、その変更がなくなりました。show archive config differences が No changes なのは、いまの設定と保存した設定が同じ（どちらにもない）からです。手がかりは、作業記録の設定といまの設定のちがいです。

直す：お題 226 の変更課題の SJ-RTR の設定を入れなおして、write memory。

```
SJ-RTR(config)#interface GigabitEthernet0/1.40
SJ-RTR(config-subif)# description MEETING
SJ-RTR(config-subif)# encapsulation dot1Q 40
SJ-RTR(config-subif)# ip address 10.226.40.1 255.255.255.0
SJ-RTR(config-subif)# ip access-group USER-IN in
SJ-RTR(config-subif)#ip access-list extended USER-IN
SJ-RTR(config-ext-nacl)# 25 deny ip 10.226.40.0 0.0.0.255 10.226.99.0 0.0.0.255
SJ-RTR#write memory
Building configuration...
[OK]
SJ-RTR#show archive config differences
!Contextual Config Diffs:
!No changes were found
```

確かめ：PC4 から ping 10.226.40.1・10.226.100.10 が届く。ping 10.226.99.11 は届かない。

再発防止：作業の最後に、どの機器でも show archive config differences（引数なし）で !No changes were found を見てから終わる、を手順に入れる。作業記録の「保存」欄は、機器ごとにこの結果を書く。

### 227-5

調べる：SJ-SW2 のコンソールで、Gi0/1（SJ-SW1 へのトランク）が BPDU ガードで err-disabled です。

```
SJ-SW2#show interfaces status err-disabled

Port      Name               Status       Reason               Err-disabled Vlans
Gi0/1     SJ-SW1             err-disabled bpduguard
SJ-SW2#show logging | include BPDU|ERR
Dec 23 13:47:48.116 JST: %SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port GigabitEthernet0/1 with BPDU Guard enabled. Disabling port.
Dec 23 13:47:48.116 JST: %PM-4-ERR_DISABLE: bpduguard error detected on Gi0/1, putting Gi0/1 in err-disable state
```

原因：BPDU ガードは、BPDU（スイッチどうしが STP で送りあう知らせ）を受けたら、そのポートを止める機能です。PC のポートには BPDU は来ないので、来たら「スイッチがつながれた」とみなして止めます。interface range で全部のポートに入れたので、SJ-SW1（ルート）から BPDU が来る Gi0/1 にも入り、すぐに止まりました。2 階のスイッチは、このトランク 1 本で 1 階とつながっているので、PC3 も管理も切れました。

直す（コンソールから）：

```
SJ-SW2(config)#interface GigabitEthernet0/1
SJ-SW2(config-if)# no spanning-tree bpduguard enable
SJ-SW2(config-if)# shutdown
SJ-SW2(config-if)# no shutdown
SJ-SW2#write memory
```

err-disabled のポートは、原因を消してから shutdown → no shutdown で動かしなおします。

確かめ：

```
SJ-SW2#show interfaces status | include Gi0/1|Fa0/1
Fa0/1     PC3                connected    10         a-full  a-100 10/100BaseTX
Gi0/1     SJ-SW1             connected    trunk      a-full a-1000 10/100/1000BaseTX
SJ-SW2#show running-config interface FastEthernet0/1
（略）
interface FastEthernet0/1
 description PC3
 switchport access vlan 10
 switchport mode access
 spanning-tree portfast
 spanning-tree bpduguard enable
end
```

PC のポート（Fa0/1）には BPDU ガードを残します。PC3 から ping 10.226.10.1 が届きます。

再発防止：interface range は、入れる前に「どのポートが入るか」を show interfaces status で確かめ、PC のポートだけを書く。BPDU ガードは、portfast のポートだけに効く形（spanning-tree portfast bpduguard default）で入れると、トランクには入らない。
