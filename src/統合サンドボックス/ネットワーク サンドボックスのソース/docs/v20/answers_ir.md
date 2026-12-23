## 解答例 お題 228 セキュリティ事故の一次対応（準備と訓練）

出力はシミュレーターのものです（日時・MAC アドレス・ポート番号はラボ用の値で、開くたびに少し変わります）。長い出力は（略）で省いています。

### 1. いま（準備の前）

MON にはログがひとつも届いていません。EDGE-RTR の時刻は UTC のまま、OUT-FILTER の最後の deny に log がないので、止めた通信が記録されません。

```
[root@mon ~]# ls /var/log/network/
[root@mon ~]#
EDGE-RTR#show clock
*06:10:42.225 UTC Wed Dec 23 2026
EDGE-RTR#show access-lists OUT-FILTER
Extended IP access list OUT-FILTER
    20 permit tcp 10.228.0.0 0.0.255.255 any eq www
    30 permit tcp 10.228.0.0 0.0.255.255 any eq 443
    40 permit udp 10.228.0.0 0.0.255.255 any eq domain
    50 permit icmp 10.228.0.0 0.0.255.255 any
    60 permit ip 10.228.99.0 0.0.0.255 host 10.228.255.1
    70 deny ip any any
```

### 2. 準備（4 台に共通）

```
clock timezone JST 9 0
service timestamps log datetime msec localtime show-timezone
logging buffered 64000 informational
logging host 10.228.99.10
logging trap informational
ntp server 10.228.99.10
login on-failure log
login on-success log
login block-for 120 attempts 5 within 60
login quiet-mode access-class VTY-MGMT
archive
 log config
  logging enable
  notify syslog contenttype plaintext
  hidekeys
ip access-list standard VTY-MGMT
 permit 10.228.99.0 0.0.0.255
line vty 0 4
 access-class VTY-MGMT in
```

EDGE-RTR は、OUT-FILTER の最後の行を番号を付けて入れかえます（番号なしで足すと、log のない古い行の下に入ります）。

```
ip access-list extended OUT-FILTER
 no 70
 70 deny ip any any log
```

CORE-SW は、SRV-PROTECT の最後の行（50 番）を同じように入れかえ、NetFlow を足します。

```
ip access-list extended SRV-PROTECT
 no 50
 50 deny ip any any log
ip flow-export source Vlan99
ip flow-export version 9
ip flow-export destination 10.228.99.10 9995
interface Vlan10
 ip flow ingress
```

ACC-SW1・ACC-SW2 は、隔離用の VLAN を作ります。トランク（Gi0/1 の allowed vlan 10,99）には足しません。

```
vlan 999
 name QUARANTINE
```

最後に、4 台とも write memory と copy running-config flash:baseline.cfg（Destination filename はそのまま Enter）。

```
EDGE-RTR#show clock
15:10:42.404 JST Wed Dec 23 2026
EDGE-RTR#show ntp associations

  address         ref clock       st   when   poll reach  delay  offset   disp
*~10.228.99.10    LOCL             8     11     64   377  1.000   0.500  0.430
（略）
EDGE-RTR#show login
A default login delay of 1 seconds is applied.
% （シミュレータ）Quiet-Mode のあいだも入れる相手：access-list VTY-MGMT

Router enabled to watch for login Attacks.
If more than 5 login failures occur in 60 seconds or less,
logins will be disabled for 120 seconds.

Router presently in Normal-Mode.
EDGE-RTR#show archive log config all
 idx   sess           user@line      Logged command
    1     1        console@console|notify syslog contenttype plaintext
（略）
    9     1        console@console|70 deny ip any any log
```

### 3. 訓練：見つける

1〜2 分待つと、MON に 4 台のログのファイルができ、EDGE-RTR の拒否ログに、10.228.10.13 から 198.51.100.66 の 4444 番への通信が出ます。NetFlow では、同じ相手の 443 番（許可している）にも、1 分ごとに通信していることがわかります。

```
[root@mon ~]# ls /var/log/network/
acc-sw1.log  acc-sw2.log  core-sw.log  edge-rtr.log
[root@mon ~]# grep OUT-FILTER /var/log/network/edge-rtr.log | tail -2
（略）
Dec 23 15:11:51 10.228.255.1 10: Dec 23 15:11:51.362 JST: %SEC-6-IPACCESSLOGP: list OUT-FILTER denied tcp 10.228.10.13(49166) -> 198.51.100.66(4444), 1 packet
[root@mon ~]# nfdump -R /var/cache/nfdump -o line "src ip 10.228.10.13" | grep 198.51
2026-12-23 15:11:51.359     0.000 TCP      10.228.10.13:49159 ->     198.51.100.66:443        1       74     1
2026-12-23 15:11:51.361     0.000 TCP      10.228.10.13:49166 ->    198.51.100.66:4444        1       74     1
（略）
```

決まった間隔で、同じ外の相手に、ふつうは使わないポート（4444）と 443 で通信している、はマルウェアの「ビーコン」（外の指令サーバー C2 への定期連絡）によくある形です。

### 4. 訓練：突きとめる

```
CORE-SW#show ip arp 10.228.10.13
Protocol  Address          Age (min)  Hardware Addr   Type   Interface
Internet  10.228.10.13             0   5254.000c.f19f  ARPA   Vlan10
CORE-SW#show mac address-table address 5254.000c.f19f
（略）
  10    5254.000c.f19f    DYNAMIC     Gi1/0/2
ACC-SW1#show mac address-table address 5254.000c.f19f
（略）
  10    5254.000c.f19f    DYNAMIC     Fa0/3
ACC-SW1#show interfaces status | include Fa0/3
Fa0/3     PC3                connected    10         a-full  a-100 10/100BaseTX
```

アドレス 10.228.10.13 → MAC 5254.000c.f19f → CORE-SW の Gi1/0/2（ACC-SW1 へのトランク）→ ACC-SW1 の Fa0/3（説明 PC3）です。

### 5. 訓練：証拠を残す（変える前に）

```
EDGE-RTR#show clock
15:12:09.812 JST Wed Dec 23 2026
EDGE-RTR#show logging | include OUT-FILTER
（略）
EDGE-RTR#show ip nat translations
Pro  Inside global         Inside local          Outside local         Outside global
tcp  192.0.2.2:49159       10.228.10.13:49159    198.51.100.66:443     198.51.100.66:443
（略）
CORE-SW#show ip cache flow | include 198.51.100.66
Vl10          10.228.10.13    Gi1/0/1       198.51.100.66   06 C023 01BB     1
Vl10          10.228.10.13    Gi1/0/1       198.51.100.66   06 C02A 115C     1
[root@mon ~]# mkdir -p /root/ir-20261223
[root@mon ~]# cp /var/log/network/edge-rtr.log /root/ir-20261223/
[root@mon ~]# nfdump -R /var/cache/nfdump -o line "host 198.51.100.66" > /root/ir-20261223/flows.txt
[root@mon ~]# ls -l /root/ir-20261223/
total 8
-rw-r--r--. 1 root  root   1353 Dec 23 15:12 edge-rtr.log
-rw-r--r--. 1 root  root    849 Dec 23 15:12 flows.txt
```

show の結果は、ターミナルのログ（コピー）に残し、記録シートの「証拠の一覧」に、何を・いつ・どこに残したかを書きます。show ip cache flow の 01BB は 443、115C は 4444（16 進数）です。

### 6. 訓練：封じ込める

```
ACC-SW1(config)#interface FastEthernet0/3
ACC-SW1(config-if)# description PC3 QUARANTINE
ACC-SW1(config-if)# switchport access vlan 999
EDGE-RTR(config)#ip access-list extended OUT-FILTER
EDGE-RTR(config-ext-nacl)# 15 deny ip any host 198.51.100.66 log
EDGE-RTR#show access-lists OUT-FILTER
Extended IP access list OUT-FILTER
    15 deny ip any host 198.51.100.66 log
    20 permit tcp 10.228.0.0 0.0.255.255 any eq www
（略）
```

PC3 の電源は切りません（調査に使うメモリの情報が消えます）。隔離 VLAN 999 はどこにもつながっていないので、PC3 は社内にも外にも届かなくなります。198.51.100.66 への通信は、ほかの PC からも全社で止まります（同じマルウェアがほかにいても外に出られない。拒否ログで見つかる）。両方で write memory。

### 7. 訓練：確かめる

1 分待っても、10.228.10.13 からのログもフローも増えません。PC3 から ping 10.228.10.1 は届かず、PC1 からはインターネット（INET-WEB）もサーバーも使えます。

### 8. 第一報（例）

| 項目 | 内容 |
| --- | --- |
| いつ | 12/23 15:11 ごろ（MON のログで最初に確認）。それより前から続いていた可能性あり（準備の前はログがない） |
| どこで | 本社 1 階、PC3（10.228.10.13、MAC 5254.000c.f19f、ACC-SW1 Fa0/3） |
| 何が | 外の 198.51.100.66 に、1 分ごとに 443 番と 4444 番で通信。4444 番は出口の ACL で拒否、443 番は通っていた |
| どうした | 15:13 PC3 のポートを隔離 VLAN に移した（電源は入れたまま）。15:13 198.51.100.66 への通信を全社で拒否 |
| 証拠 | EDGE-RTR・CORE-SW の show の結果（15:12）、MON の /root/ir-20261223/（ログ・フロー） |
| わかっていないこと | 感染の原因と時期、443 番で何を送ったか、ほかの PC への広がり（いまのところ拒否ログなし） |
| お願い | セキュリティの担当に PC3 の調査を依頼。PC3 の利用者には代わりの PC |

### 考えてみよう の答え（お題 228）

1. 隔離 VLAN なら、リンクはつながったまま（PC の状態が変わりにくい）、MAC アドレステーブルや show interfaces で「いまそこにいる」ことを確かめ続けられ、戻すのも VLAN を変えるだけです。shutdown は、隔離 VLAN を用意していない・ポートを共有している（電話の先に PC がある）・Wi-Fi や VPN など VLAN を変えられないとき、とにかく早く止めたいときに使います。
2. NetFlow がなかったら気づけませんでした。443 番は許可している通信なので、ACL の拒否ログには出ません。拒否ログだけでは「止めた通信」しかわからず、通ってしまった通信は NetFlow（だれが・どこへ・いつ）でしか見えません。
3. 機器ごとのログを時刻で並べられず、「どちらが先か」がわからなくなります（ログインのあとに設定変更、などの順番）。外部の調査会社や他社のログとも突き合わせられません。MON の時刻がずれていると、MON が受け取った時刻（行の先頭）と機器の時刻（%… の前）がずれて、混乱します。全部を同じ NTP に合わせます。
4. 第一報は早さが大事で、すべてはわかっていません。わかっていないことを書いておくと、読む人が「まだ確定していない」と判断でき、次に何を調べるか・だれに頼むかが決まります。わかっていないことを書かないと、推測が事実として広まります。

### 変更課題の解答例（お題 228）

```
EDGE-RTR(config)#ip access-list extended OUT-FILTER
EDGE-RTR(config-ext-nacl)# 11 deny ip any host 198.51.100.66 log
EDGE-RTR(config-ext-nacl)# 12 deny ip any host 198.51.100.77 log
EDGE-RTR(config-ext-nacl)# 13 deny ip any host 203.0.113.50 log
EDGE-RTR(config-ext-nacl)#exit
EDGE-RTR(config)#ip access-list extended INET-IN
EDGE-RTR(config-ext-nacl)# deny ip host 198.51.100.66 any log
EDGE-RTR(config-ext-nacl)# deny ip host 198.51.100.77 any log
EDGE-RTR(config-ext-nacl)# deny ip host 203.0.113.50 any log
EDGE-RTR(config-ext-nacl)# permit ip any any
EDGE-RTR(config-ext-nacl)#exit
EDGE-RTR(config)#interface GigabitEthernet0/0
EDGE-RTR(config-if)# ip access-group INET-IN in
```

INET-IN の最後の permit ip any any がないと、暗黙の deny で、社内から外の Web への帰りの通信（INET-WEB からの返事）まで止まります。

```
[root@inet-pc ~]# ping -c 2 192.0.2.2
PING 192.0.2.2 (192.0.2.2) 56(84) bytes of data.
From 192.0.2.2 icmp_seq=1 Packet filtered
From 192.0.2.2 icmp_seq=2 Packet filtered
（略）
EDGE-RTR#show access-lists INET-IN
Extended IP access list INET-IN
    10 deny ip host 198.51.100.66 any log
    20 deny ip host 198.51.100.77 any log
    30 deny ip host 203.0.113.50 any log (3 matches)
    40 permit ip any any (1 match)
EDGE-RTR#show logging | include INET-IN
（略）
Dec 23 15:15:43.690 JST: %SEC-6-IPACCESSLOGDP: list INET-IN denied icmp 203.0.113.50 -> 192.0.2.2 (8/0), 1 packet
Dec 23 15:15:45.755 JST: %SEC-6-IPACCESSLOGP: list INET-IN denied tcp 203.0.113.50(51721) -> 192.0.2.2(22), 1 packet
```

PC1 から curl http://198.51.100.10 は、そのまま INET-WEB の画面が出ます。

## 解答例 お題 229 障害対応 セキュリティ事故

### 229-1

調べる：まず入られたかどうか。LOGIN_SUCCESS はなく、show users にも自分のほかはいません。失敗は 203.0.113.50（外）から 15 分で 90 件、10 秒に 1 回で、ユーザー名を変えながら試しています（総当たり）。vty に access-class がないので、外から SSH のログイン画面まで届いています。

```
[root@mon ~]# grep -c LOGIN_FAILED /var/log/network/edge-rtr.log
90
[root@mon ~]# grep LOGIN_FAILED /var/log/network/edge-rtr.log | tail -2
（略）[user: test] [Source: 203.0.113.50] [localport: 22] [Reason: Login Authentication Failed] at 15:10:48 JST Wed Dec 23 2026
（略）[user: netadmin] [Source: 203.0.113.50] [localport: 22] [Reason: Login Authentication Failed] at 15:10:58 JST Wed Dec 23 2026
[root@mon ~]# grep -c LOGIN_SUCCESS /var/log/network/edge-rtr.log
0
EDGE-RTR#show users
    Line       User       Host(s)              Idle       Location
*  0 con 0                idle                 00:00:00
（略）
EDGE-RTR#show running-config | section line vty
line vty 0 4
 exec-timeout 10 0
 login local
 transport input ssh
```

直す：

```
EDGE-RTR(config)#line vty 0 4
EDGE-RTR(config-line)# access-class VTY-MGMT in
EDGE-RTR(config-line)#exit
EDGE-RTR(config)#login block-for 120 attempts 5 within 60
EDGE-RTR(config)#login quiet-mode access-class VTY-MGMT
EDGE-RTR#write memory
```

確かめ：access-class で、外からの SSH は TCP の段階で断られ、LOGIN_FAILED のログが増えなくなります。ADMIN-PC からは入れます。

login block-for だけで access-class がない場合（試験）：5 回失敗すると Quiet Mode になり、120 秒のあいだ、管理 LAN（quiet-mode access-class）以外からのログインを断ります。時間が来ると元にもどります。総当たりを遅くするだけで、外からログイン画面まで届くことは変わらないので、access-class と組み合わせます。

```
EDGE-RTR#show logging | include QUIET
Dec 23 15:11:11.184 JST: %SEC_LOGIN-1-QUIET_MODE_ON: Still timeleft for watching failures is 59 secs, [user: root] [Source: 203.0.113.50] [localport: 22] [Reason: Login Authentication Failed] [ACL: VTY-MGMT] at 15:11:11 JST Wed Dec 23 2026
（120 秒たつと、次の形のログが出る）
%SEC_LOGIN-5-QUIET_MODE_OFF: Quiet Mode is OFF, because block period timed out at （時刻）
```

第一報：入られていない（成功なし）、送信元は外の 203.0.113.50、15:xx に vty を管理 LAN だけにして止めた。外の相手の拒否（変更課題の INET-IN）は、セキュリティの担当と相談。

### 229-2

調べる：拒否ログの送信元は 10.228.10.15 だけで、あて先のアドレスとポート（21・22・23・80・135・139・443・445・3389・8080）を順に試しています（ポートスキャン）。

```
[root@mon ~]# grep -c "list SRV-PROTECT denied" /var/log/network/core-sw.log
290
[root@mon ~]# grep "list SRV-PROTECT denied" /var/log/network/core-sw.log | tail -3
（略）list SRV-PROTECT denied tcp 10.228.10.15(51588) -> 10.228.20.30(445), 1 packet
（略）list SRV-PROTECT denied tcp 10.228.10.15(51595) -> 10.228.20.30(3389), 1 packet
（略）list SRV-PROTECT denied tcp 10.228.10.15(51602) -> 10.228.20.30(8080), 1 packet
CORE-SW#show ip arp 10.228.10.15
（略）
Internet  10.228.10.15            10   5254.00e1.ee79  ARPA   Vlan10
CORE-SW#show mac address-table address 5254.00e1.ee79
（略）
  10    5254.00e1.ee79    DYNAMIC     Gi1/0/3
ACC-SW2#show mac address-table address 5254.00e1.ee79
（略）
  10    5254.00e1.ee79    DYNAMIC     Fa0/2
ACC-SW2#show interfaces status | include Fa0/2
Fa0/2     PC5                connected    10         a-full  a-100 10/100BaseTX
```

原因の見立て：PC5 がマルウェア（ワームなど）に感染して、社内のほかの機械を探している疑い。SRV-PROTECT で止まっているので、サーバーには届いていません（SRV の 80・443 への通信は許可しているので、SRV のアクセスログも見てもらう）。

封じ込め：証拠（show clock・show logging | include SRV-PROTECT、MON のログ）を残してから、PC5 のポートを隔離します。電源は切りません。

```
ACC-SW2(config)#interface FastEthernet0/2
ACC-SW2(config-if)# description PC5 QUARANTINE
ACC-SW2(config-if)# switchport access vlan 999
ACC-SW2#write memory
```

確かめ：拒否ログが増えなくなる。PC4 からはサーバー（curl http://10.228.20.10）を使える。

### 229-3

調べる：いま入っている人はいません。203.0.113.77 から古いユーザー admin で 3 回失敗したあとに成功し、support ユーザーを作り、SRV の SSH（22 番）を外の 2222 番に出す NAT を入れ、MON へのログの送り先を消しています。

```
EDGE-RTR#show users
    Line       User       Host(s)              Idle       Location
*  0 con 0                idle                 00:00:00
（略）
EDGE-RTR#show archive log config all
 idx   sess           user@line      Logged command
    1     1        admin@vty0     |username support privilege 15 secret *****
    2     1        admin@vty0     |ip nat inside source static tcp 10.228.20.10 22 192.0.2.2 2222
    3     1        admin@vty0     |no logging host 10.228.99.10
EDGE-RTR#show logging | include LOGIN|CONFIG_I
（略）%SEC_LOGIN-4-LOGIN_FAILED: Login failed [user: admin] [Source: 203.0.113.77] [localport: 22] （略）
（略 2 行）
Dec 23 15:07:24.725 JST: %SEC_LOGIN-5-LOGIN_SUCCESS: Login Success [user: admin] [Source: 203.0.113.77] [localport: 22] at 15:07:24 JST Wed Dec 23 2026
Dec 23 15:09:03.732 JST: %SYS-5-CONFIG_I: Configured from console by admin on vty0 (203.0.113.77)
EDGE-RTR#show archive config differences flash:baseline.cfg system:running-config
!Contextual Config Diffs:
+username support privilege 15 secret 5 $1$Uot4$MLX6yI0N3lZboS2KuCX.fP
+ip nat inside source static tcp 10.228.20.10 22 192.0.2.2 2222 extendable
-logging host 10.228.99.10
```

入られた原因：vty に access-class がなく外から SSH が届き、前の業者の古いユーザー admin（かんたんなパスワード）が残っていた。baseline.cfg にも admin がある（準備のときに見落としていた）ので、baseline.cfg にもどすだけでは入口がふさがりません。

証拠を残す：show の結果のほかに、いまの設定を控えます（攻撃者が入れた設定そのものが証拠）。

```
EDGE-RTR#copy running-config flash:incident-20261223.cfg
```

直す：

```
EDGE-RTR(config)#no username support
EDGE-RTR(config)#no username admin
EDGE-RTR(config)#no ip nat inside source static tcp 10.228.20.10 22 192.0.2.2 2222 extendable
EDGE-RTR(config)#logging host 10.228.99.10
EDGE-RTR(config)#line vty 0 4
EDGE-RTR(config-line)# access-class VTY-MGMT in
EDGE-RTR#show archive config differences flash:baseline.cfg system:running-config
!Contextual Config Diffs:
line vty 0 4
 +access-class VTY-MGMT in
-username admin privilege 15 password 7 1218011A1B055D5679
EDGE-RTR#write memory
```

確かめ：baseline.cfg とのちがいが、直した 2 か所だけになる。NAT の表に 2222 番がない。MON に EDGE-RTR のログ（CONFIG_I）がまた届く。INET-PC から ssh admin@192.0.2.2 は Connection refused。

第一報と次の手：netadmin のパスワードも変える（同じ人が知っている可能性）。SRV の SSH が 15:07〜いままで外に出ていたので、サーバーの担当に SRV の /var/log/secure などの調査を依頼（EDGE-RTR の OUT-FILTER が SRV からの帰りの通信を止めていた可能性もあるが、確かめるまでは「入られたかもしれない」として扱う）。ほかの機器にも古いユーザーがないか確かめる。

### 229-4

調べる：PC4 のアドレスは 192.168.1.10、DHCP サーバーは 192.168.1.1（社内のものではない）。その MAC は ACC-SW2 の Fa0/5（説明なし）にいます。

```
C:\>ipconfig /all
（略）
   IPv4 Address....................: 192.168.1.10
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: ::
                                     192.168.1.1
   DHCP Server.....................: 192.168.1.1
（略）
C:\>ping 192.168.1.1
Reply from 192.168.1.1: bytes=32 time=1ms TTL=255
（略）
C:\>arp -a
  Internet Address      Physical Address      Type
  192.168.1.1           5254.0016.2f9f        dynamic
ACC-SW2#show mac address-table address 5254.0016.2f9f
（略）
  10    5254.0016.2f9f    DYNAMIC     Fa0/5
```

原因：来客（または社員）が、家庭用の無線ルーターを Fa0/5 につないだ。そのルーターの DHCP サーバーが社内の DHCP（CORE-SW）より先に答え、PC4 がそのアドレスとゲートウェイを使った。悪意があれば、通信をのぞかれる（中間者）おそれもある。

直す：

```
ACC-SW2(config)#interface FastEthernet0/5
ACC-SW2(config-if)# description ROGUE-DHCP 1223
ACC-SW2(config-if)# shutdown
ACC-SW2(config-if)#exit
ACC-SW2(config)#ip dhcp snooping vlan 10
ACC-SW2(config)#no ip dhcp snooping information option
ACC-SW2(config)#ip dhcp snooping
ACC-SW2(config)#interface GigabitEthernet0/1
ACC-SW2(config-if)# ip dhcp snooping trust
ACC-SW2#write memory
```

DHCP snooping は、trust にしたポート（CORE-SW へのアップリンク）から来た DHCP の返事だけを通します。no ip dhcp snooping information option を忘れると、ACC-SW2 が要求に option 82 を足し、CORE-SW の DHCP サーバーがそれを受け取らないので、だれもアドレスをもらえなくなります（試験で確かめられます：DHCP request failed.）。

確かめ：PC4 で ipconfig /renew → 10.228.10.x、サーバーに届く。show ip dhcp snooping binding に PC4 が出る。

```
ACC-SW2#show ip dhcp snooping binding
MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface
------------------  ---------------  ----------  -------------  ----  --------------------
52:54:00:9C:EC:E6   10.228.10.101    86397       dhcp-snooping  10    FastEthernet0/1
Total number of bindings: 1
```

ルーターは、持ち主がわかるまで電源を入れたまま保管し、セキュリティの担当に引きわたします。

### 229-5

調べる：ACC-SW1 の Fa0/3 には何もつながっていません（notconnect）。10.228.10.13 の MAC は、CORE-SW の Gi1/0/3（ACC-SW2）の先、ACC-SW2 の Fa0/4（説明 FREE-SEAT）にいます。

```
ACC-SW1#show interfaces status | include Fa0/3
Fa0/3     PC3                notconnect   999        auto     auto 10/100BaseTX
CORE-SW#show ip arp 10.228.10.13
（略）
Internet  10.228.10.13             （略）  5254.000c.f19f  ARPA   Vlan10
CORE-SW#show mac address-table address 5254.000c.f19f
（略）
  10    5254.000c.f19f    DYNAMIC     Gi1/0/3
ACC-SW2#show mac address-table address 5254.000c.f19f
（略）
  10    5254.000c.f19f    DYNAMIC     Fa0/4
ACC-SW2#show interfaces status | include Fa0/4
Fa0/4     FREE-SEAT          connected    10         a-full  a-100 10/100BaseTX
```

原因：PC3 はノート PC で、きょうは 2 階のフリー席（ACC-SW2 の Fa0/4）にいた。台帳とポートの説明（PC3 = ACC-SW1 の Fa0/3）を信じて、だれもいないポートを隔離していた。

直す：

```
ACC-SW2(config)#interface FastEthernet0/4
ACC-SW2(config-if)# description PC3 QUARANTINE
ACC-SW2(config-if)# switchport access vlan 999
ACC-SW1(config)#interface FastEthernet0/3
ACC-SW1(config-if)# description FREE-SEAT
ACC-SW1(config-if)# switchport access vlan 10
（両方で write memory）
```

確かめ：1 分待っても、10.228.10.13 の拒否ログが増えない。

再発防止：隔離の前に、必ず MAC アドレスでいまのポートを確かめる（説明や台帳は古いことがある）。隔離したら、そのポートの MAC アドレステーブルに端末の MAC が消えて、隔離 VLAN 999 に出ることを確かめる。
