## 解答例 お題 236 Juniper SRX300 と EX2300 で営業所をつくる

出力はシミュレーターのものです（パスワードの hash・時刻はラボ用の値です）。長い出力は（略）で省いています。パスワードを聞かれたら（New password:・Retype new password:）、Minato#Adm1n を 2 回入れます（画面には出ません）。

### 1. いま（キッティングだけ）

```
root@FUK-SRX% cli

root@FUK-SRX> show configuration
## Last commit: 2026-12-20 11:57:12 UTC by root
version 21.4R3-S5.4;
system {
    host-name FUK-SRX;
    root-authentication {
        encrypted-password "$6$VCvhE/7s$aXB4…（略）"; ## SECRET-DATA
    }
}

root@FUK-SRX> show route

inet.0: 0 destinations, 0 routes (0 active, 0 holddown, 0 hidden)
+ = Active Route, - = Last Active, * = Both
```

- root でコンソールに入ると FreeBSD のシェル（%）。cli で Junos の CLI（>）に入る
- 設定はホスト名と root のパスワードだけ。時刻を設定していないので、時刻は UTC で出る
- PC はアドレスをもらえない（169.254.x.x）

### 2. EX（FUK-SW）

```
root@FUK-SW:RE:0% cli

{master:0}
root@FUK-SW> configure
Entering configuration mode

{master:0}[edit]
root@FUK-SW# set system time-zone Asia/Tokyo
root@FUK-SW# set system login user netadmin class super-user authentication plain-text-password
New password:
Retype new password:
root@FUK-SW# set system services ssh
root@FUK-SW# set vlans SALES vlan-id 10
root@FUK-SW# set vlans GUEST vlan-id 20
root@FUK-SW# set vlans MGMT vlan-id 99 l3-interface irb.99
root@FUK-SW# set interfaces interface-range SALES-PORTS member-range ge-0/0/0 to ge-0/0/7
root@FUK-SW# set interfaces interface-range SALES-PORTS unit 0 family ethernet-switching interface-mode access vlan members SALES
root@FUK-SW# set interfaces interface-range GUEST-PORTS member-range ge-0/0/8 to ge-0/0/9
root@FUK-SW# set interfaces interface-range GUEST-PORTS unit 0 family ethernet-switching interface-mode access vlan members GUEST
root@FUK-SW# set interfaces ge-0/0/11 description to-FUK-SRX
root@FUK-SW# set interfaces ge-0/0/11 unit 0 family ethernet-switching interface-mode trunk vlan members [ SALES GUEST MGMT ]
root@FUK-SW# set interfaces irb unit 99 family inet address 10.40.99.2/24
root@FUK-SW# set routing-options static route 0.0.0.0/0 next-hop 10.40.99.1
```

（コマンドとコマンドのあいだの `{master:0}[edit]` は省いています。）commit の前に、変更を見ます。

```
root@FUK-SW# show | compare
[edit system]
+    time-zone Asia/Tokyo;
+    login {
+        user netadmin {
+            class super-user;
+            authentication {
+                encrypted-password "$6$pRiVx1UW$…（略）"; ## SECRET-DATA
+            }
+        }
+    }
+    services {
+        ssh;
+    }
[edit]
+  interfaces {
+      interface-range SALES-PORTS {
+          member-range ge-0/0/0 to ge-0/0/7;
（略）
+  vlans {
+      GUEST {
+          vlan-id 20;
+      }
+      MGMT {
+          vlan-id 99;
+          l3-interface irb.99;
+      }
+      SALES {
+          vlan-id 10;
+      }
+  }

{master:0}[edit]
root@FUK-SW# commit check
configuration check succeeds

{master:0}[edit]
root@FUK-SW# commit
commit complete

{master:0}[edit]
root@FUK-SW# run show vlans

Routing instance        VLAN name             Tag          Interfaces
default-switch          GUEST                 20
                                                           ge-0/0/8.0*
                                                           ge-0/0/9.0
                                                           ge-0/0/11.0*
default-switch          MGMT                  99
                                                           ge-0/0/11.0*
default-switch          SALES                 10
                                                           ge-0/0/0.0*
                                                           ge-0/0/1.0*
（略：ge-0/0/2.0〜ge-0/0/7.0）
                                                           ge-0/0/11.0*
default-switch          default               1
```

- `*` はリンクが up のポート。トランクの ge-0/0/11.0 は 3 つの VLAN に入っている
- `set vlans MGMT vlan-id 99 l3-interface irb.99` のように、同じ階層の設定は 1 行にまとめて書ける

### 3. SRX のインタフェースと経路

```
root@FUK-SRX> configure
Entering configuration mode

[edit]
root@FUK-SRX# set system time-zone Asia/Tokyo
root@FUK-SRX# set system login user netadmin class super-user authentication plain-text-password
New password:
Retype new password:
root@FUK-SRX# set system services ssh
root@FUK-SRX# set interfaces ge-0/0/0 description to-ISP
root@FUK-SRX# set interfaces ge-0/0/0 unit 0 family inet address 203.0.113.42/30
root@FUK-SRX# set interfaces ge-0/0/1 description to-FUK-SW
root@FUK-SRX# set interfaces ge-0/0/1 vlan-tagging
root@FUK-SRX# set interfaces ge-0/0/1 unit 10 vlan-id 10 family inet address 10.40.10.1/24
root@FUK-SRX# set interfaces ge-0/0/1 unit 20 vlan-id 20 family inet address 10.40.20.1/24
root@FUK-SRX# set interfaces ge-0/0/1 unit 99 vlan-id 99 family inet address 10.40.99.1/24
root@FUK-SRX# set routing-options static route 0.0.0.0/0 next-hop 203.0.113.41
```

### 4. SRX のゾーンとポリシー

edit で階層に入ると、短く書けます。

```
[edit]
root@FUK-SRX# edit security zones security-zone trust

[edit security zones security-zone trust]
root@FUK-SRX# set host-inbound-traffic system-services ping

[edit security zones security-zone trust]
root@FUK-SRX# set host-inbound-traffic system-services ssh
root@FUK-SRX# set host-inbound-traffic system-services dhcp
root@FUK-SRX# set interfaces ge-0/0/1.10
root@FUK-SRX# set interfaces ge-0/0/1.99
root@FUK-SRX# top

[edit]
root@FUK-SRX# set security zones security-zone guest host-inbound-traffic system-services dhcp
root@FUK-SRX# set security zones security-zone guest interfaces ge-0/0/1.20
root@FUK-SRX# set security zones security-zone untrust interfaces ge-0/0/0.0
root@FUK-SRX# edit security policies from-zone trust to-zone untrust policy allow-out

[edit security policies from-zone trust to-zone untrust policy allow-out]
root@FUK-SRX# set match source-address any destination-address any application any
root@FUK-SRX# set then permit
root@FUK-SRX# top
```

trust-intra（from-zone trust to-zone trust）と guest-out（from-zone guest to-zone untrust）も、同じように作ります。

### 5. SRX の NAT と DHCP

```
[edit]
root@FUK-SRX# edit security nat source rule-set to-internet

[edit security nat source rule-set to-internet]
root@FUK-SRX# set from zone [ trust guest ]
root@FUK-SRX# set to zone untrust
root@FUK-SRX# set rule nat-all match source-address 0.0.0.0/0
root@FUK-SRX# set rule nat-all then source-nat interface
root@FUK-SRX# top

[edit]
root@FUK-SRX# set system services dhcp-local-server group LAN interface ge-0/0/1.10
root@FUK-SRX# set system services dhcp-local-server group LAN interface ge-0/0/1.20
root@FUK-SRX# edit access address-assignment pool SALES family inet

[edit access address-assignment pool SALES family inet]
root@FUK-SRX# set network 10.40.10.0/24
root@FUK-SRX# set range r1 low 10.40.10.100 high 10.40.10.199
root@FUK-SRX# set dhcp-attributes router 10.40.10.1
root@FUK-SRX# set dhcp-attributes name-server 198.51.100.53
root@FUK-SRX# top
```

GUEST の pool も同じように作ります（10.40.20.0/24、10.40.20.100〜199、router 10.40.20.1）。

### 6. commit

```
[edit]
root@FUK-SRX# show | compare
（略：system・security・interfaces・routing-options・access がすべて + で出る）

[edit]
root@FUK-SRX# commit
commit complete

[edit]
root@FUK-SRX# run show security zones

Security zone: trust
  Send reset for non-SYN session TCP packets: Off
  Policy configurable: Yes
  Interfaces bound: 2
  Interfaces:
    ge-0/0/1.10
    ge-0/0/1.99

Security zone: guest
（略）

[edit]
root@FUK-SRX# run show route

inet.0: 9 destinations, 9 routes (9 active, 0 holddown, 0 hidden)
+ = Active Route, - = Last Active, * = Both

0.0.0.0/0          *[Static/5] 00:00:00
                    > to 203.0.113.41 via ge-0/0/0.0
10.40.10.0/24      *[Direct/0] 00:00:00
                    > via ge-0/0/1.10
10.40.10.1/32      *[Local/0] 00:00:00
                      Local via ge-0/0/1.10
（略）
```

### 7. 確かめる

```
C:\>ipconfig /renew            （FUK-PC1）

   IP Address......................: 10.40.10.100
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 10.40.10.1
   DNS Server......................: 198.51.100.53

C:\>curl http://198.51.100.130/
www.example.jp（インターネットの Web サイト）

C:\>nslookup www.example.jp
Server:  [198.51.100.53]
Address:  198.51.100.53

Name:    www.example.jp
Address:  198.51.100.130
```

FUK-GUEST は 10.40.20.100 をもらい、Web と DNS に届きます。FUK-GUEST から営業部の 10.40.10.100 と、SRX の 10.40.20.1 への ping は返りません（guest → trust のポリシーがない。guest ゾーンの host-inbound-traffic は dhcp だけ）。

```
root@FUK-SRX> show security flow session
Session ID: 1215, Policy name: allow-out/4, Timeout: 1791, Valid
  In: 10.40.10.100/49159 --> 198.51.100.130/80;tcp, Conn Tag: 0x0, If: ge-0/0/1.10, Pkts: 1, Bytes: 310,
  Out: 198.51.100.130/80 --> 203.0.113.42/28359;tcp, Conn Tag: 0x0, If: ge-0/0/0.0, Pkts: 1, Bytes: 310,
Session ID: 1230, Policy name: allow-out/4, Timeout: 51, Valid
  In: 10.40.10.100/53704 --> 198.51.100.53/53;udp, Conn Tag: 0x0, If: ge-0/0/1.10, Pkts: 1, Bytes: 72,
  Out: 198.51.100.53/53 --> 203.0.113.42/11196;udp, Conn Tag: 0x0, If: ge-0/0/0.0, Pkts: 1, Bytes: 72,
（略）
Total sessions: 6

root@FUK-SRX> show dhcp server binding

IP address        Session Id  Hardware address   Expires     State      Interface
10.40.10.100      17          52:54:00:0a:f4:c5  86389       BOUND      ge-0/0/1.10
10.40.10.101      30          52:54:00:60:f0:0c  86390       BOUND      ge-0/0/1.10
10.40.20.100      19          52:54:00:9b:bc:43  86391       BOUND      ge-0/0/1.20
```

FUK-PC1 から SSH で入れます（EX の 10.40.99.2 は、trust → trust のポリシー trust-intra で通る）。

```
C:\>ssh -l netadmin 10.40.10.1
Password:
Last login: Wed Dec 23 20:31:52 2026 from 10.40.10.100
--- JUNOS 21.4R3-S5.4 built 2023-09-29 03:28:11 UTC

netadmin@FUK-SRX> show system commit
0   2026-12-23 21:59:38 JST by root via cli
1   2026-12-20 20:59:38 JST by root via cli

netadmin@FUK-SRX> exit
Connection to 10.40.10.1 closed.

C:\>ssh -l netadmin 10.40.99.2
Password:
（略）
{master:0}
netadmin@FUK-SW> show interfaces terse irb
Interface               Admin Link Proto    Local                 Remote
irb                     up    up
irb.99                  up    up   inet     10.40.99.2/24
```

### 完成した設定（`show configuration | display set`）

FUK-SW（version・system の行は省略）：

```
set interfaces interface-range SALES-PORTS member-range ge-0/0/0 to ge-0/0/7
set interfaces interface-range SALES-PORTS unit 0 family ethernet-switching interface-mode access
set interfaces interface-range SALES-PORTS unit 0 family ethernet-switching vlan members SALES
set interfaces interface-range GUEST-PORTS member-range ge-0/0/8 to ge-0/0/9
set interfaces interface-range GUEST-PORTS unit 0 family ethernet-switching interface-mode access
set interfaces interface-range GUEST-PORTS unit 0 family ethernet-switching vlan members GUEST
set interfaces ge-0/0/11 description to-FUK-SRX
set interfaces ge-0/0/11 unit 0 family ethernet-switching interface-mode trunk
set interfaces ge-0/0/11 unit 0 family ethernet-switching vlan members SALES
set interfaces ge-0/0/11 unit 0 family ethernet-switching vlan members GUEST
set interfaces ge-0/0/11 unit 0 family ethernet-switching vlan members MGMT
set interfaces irb unit 99 family inet address 10.40.99.2/24
set routing-options static route 0.0.0.0/0 next-hop 10.40.99.1
set vlans GUEST vlan-id 20
set vlans MGMT vlan-id 99
set vlans MGMT l3-interface irb.99
set vlans SALES vlan-id 10
```

FUK-SRX（version・system の時刻とユーザーの行は省略）：

```
set system services ssh
set system services dhcp-local-server group LAN interface ge-0/0/1.10
set system services dhcp-local-server group LAN interface ge-0/0/1.20
set security nat source rule-set to-internet from zone trust
set security nat source rule-set to-internet from zone guest
set security nat source rule-set to-internet to zone untrust
set security nat source rule-set to-internet rule nat-all match source-address 0.0.0.0/0
set security nat source rule-set to-internet rule nat-all then source-nat interface
set security policies from-zone trust to-zone untrust policy allow-out match source-address any
set security policies from-zone trust to-zone untrust policy allow-out match destination-address any
set security policies from-zone trust to-zone untrust policy allow-out match application any
set security policies from-zone trust to-zone untrust policy allow-out then permit
（trust-intra・guest-out も同じ形）
set security zones security-zone untrust interfaces ge-0/0/0.0
set security zones security-zone trust host-inbound-traffic system-services dhcp
set security zones security-zone trust host-inbound-traffic system-services ping
set security zones security-zone trust host-inbound-traffic system-services ssh
set security zones security-zone trust interfaces ge-0/0/1.10
set security zones security-zone trust interfaces ge-0/0/1.99
set security zones security-zone guest host-inbound-traffic system-services dhcp
set security zones security-zone guest interfaces ge-0/0/1.20
set interfaces ge-0/0/0 description to-ISP
set interfaces ge-0/0/0 unit 0 family inet address 203.0.113.42/30
set interfaces ge-0/0/1 description to-FUK-SW
set interfaces ge-0/0/1 vlan-tagging
set interfaces ge-0/0/1 unit 10 vlan-id 10
set interfaces ge-0/0/1 unit 10 family inet address 10.40.10.1/24
（unit 20・99 も同じ形）
set routing-options static route 0.0.0.0/0 next-hop 203.0.113.41
set access address-assignment pool SALES family inet network 10.40.10.0/24
set access address-assignment pool SALES family inet range r1 low 10.40.10.100
set access address-assignment pool SALES family inet range r1 high 10.40.10.199
set access address-assignment pool SALES family inet dhcp-attributes name-server 198.51.100.53
set access address-assignment pool SALES family inet dhcp-attributes router 10.40.10.1
（GUEST の pool も同じ形）
```

### commit を忘れたとき・まちがえたとき

commit しないで設定モードを出ると、聞かれます。出ても、変更は動きません（候補に残る）。

```
[edit]
root@FUK-SRX# set security policies from-zone guest to-zone untrust policy guest-out then deny

[edit]
root@FUK-SRX# exit
The configuration has been changed but not committed
Exit with uncommitted changes? [yes,no] (yes) yes
Exiting configuration mode

root@FUK-SRX> configure
Entering configuration mode
The configuration has been changed but not committed

[edit]
root@FUK-SRX# show | compare
[edit security policies from-zone guest to-zone untrust policy guest-out then]
-    permit;
+    deny;

[edit]
root@FUK-SRX# rollback
load complete
```

then の permit・deny・reject は、どれか 1 つです（deny を set すると permit は消える）。rollback で、候補をコミット済みの設定に戻しました。まちがった設定は commit できません。

```
[edit]
root@FUK-SRX# delete interfaces ge-0/0/1 vlan-tagging

[edit]
root@FUK-SRX# commit
[edit interfaces ge-0/0/1]
  'unit 10'
    Only unit 0 is valid for this encapsulation
（略：unit 20・99 も同じ）
error: configuration check-out failed
```

1 つ前のコミットに戻すときは、`rollback 1` → `show | compare` → `commit` です。

### 変更課題の解答例

```
[edit]
root@FUK-SRX# set security policies from-zone guest to-zone untrust policy guest-out match application [ junos-http junos-https junos-dns-udp ]

[edit]
root@FUK-SRX# show | compare
[edit security policies from-zone guest to-zone untrust policy guest-out match]
-    application any;
+    application [ any junos-http junos-https junos-dns-udp ];

[edit]
root@FUK-SRX# delete security policies from-zone guest to-zone untrust policy guest-out match application any

[edit]
root@FUK-SRX# show | compare
[edit security policies from-zone guest to-zone untrust policy guest-out match]
-    application any;
+    application [ junos-http junos-https junos-dns-udp ];

[edit]
root@FUK-SRX# commit
commit complete

[edit]
root@FUK-SRX# run show security policies from-zone guest to-zone untrust
（略）
  Policy: guest-out, State: enabled, Index: 6, Scope Policy: 0, Sequence number: 1, Log Profile ID: 0
（略）
    Applications: junos-http, junos-https, junos-dns-udp
（略）
    Action: permit
```

set は足すだけなので、any が残ったままだと、何でも通ります。delete で any を消すのを忘れないこと。FUK-GUEST から curl と nslookup は通り、ping 198.51.100.130 は通らなくなります。

### 考えてみよう（答え）

1. よいところ：いくつもの設定をまとめて確かめてから一度に動かせる（途中の中途半端な状態がない）。`show | compare` で変更を見直せ、`rollback` で簡単に戻せる。commit の記録も残る。困るところ：commit を忘れると動かない。commit していない変更が候補に残っていると、次に作業した人がそれも一緒に commit してしまう（お題 237-4）。
2. guest → trust のポリシーがないので、既定の deny-all で捨てられます（SRX は、ポリシーで許可していない通信はすべて捨てる）。
3. In の行は PC から見た通信（10.40.10.100 → 198.51.100.130）、Out の行は戻りの通信で、あて先が 203.0.113.42（SRX の ge-0/0/0.0）になっています。送信元 NAT（rule-set to-internet）で、PC のアドレスを SRX のアドレスに変えています。
4. 営業部の PC（VLAN 10）から EX の管理（VLAN 99、10.40.99.2）に入れなくなります（どちらも trust ゾーンで、同じゾーンの中の通信にもポリシーが要る）。インターネットは allow-out で通るので見えます。

## 解答例 お題 237 障害対応 Juniper

### 237-1 来客用の PC が、アドレスをもらえない

```
C:\>ipconfig /renew            （FUK-GUEST）
DHCP request failed.

root@FUK-SRX> show dhcp server binding

IP address        Session Id  Hardware address   Expires     State      Interface
10.40.10.100      17          52:54:00:0a:f4:c5  86397       BOUND      ge-0/0/1.10
10.40.10.101      30          52:54:00:60:f0:0c  86397       BOUND      ge-0/0/1.10

root@FUK-SRX> show configuration security zones security-zone guest
host-inbound-traffic {
    system-services {
        ping;
    }
}
interfaces {
    ge-0/0/1.20;
}
```

原因：guest ゾーンの host-inbound-traffic が ping だけになっていた。DHCP の要求は SRX 自身あての通信なので、dhcp を許可していないと SRX が捨てます（ポリシーでは許可できない）。

```
[edit]
root@FUK-SRX# set security zones security-zone guest host-inbound-traffic system-services dhcp

[edit]
root@FUK-SRX# show | compare
[edit security zones security-zone guest host-inbound-traffic system-services]
+    dhcp;

[edit]
root@FUK-SRX# commit
commit complete
```

FUK-GUEST で ipconfig /renew をすると 10.40.20.100 をもらい、Web に届きます。

報告のポイント：guest ゾーンで SRX に入れる通信を ping だけにしたため、DHCP の要求まで捨てていた。dhcp を戻し（ping は残した）、来客の PC がアドレスをもらえることを確認、commit 済み。最低限にするなら、残すのは dhcp（来客には ping も要らない）。

### 237-2 来客用の PC が、インターネットに出られない（アドレスはもらえる）

```
C:\>curl http://198.51.100.130/            （FUK-GUEST）
curl: (28) Failed to connect to 198.51.100.130 port 80 after 2500 ms: Connection timed out

root@FUK-SRX> show security flow session
Session ID: 1214, Policy name: guest-out/6, Timeout: 1798, Valid
  In: 10.40.20.100/49159 --> 198.51.100.130/80;tcp, Conn Tag: 0x0, If: ge-0/0/1.20, Pkts: 1, Bytes: 310,
  Out: 198.51.100.130/80 --> 10.40.20.100/49159;tcp, Conn Tag: 0x0, If: ge-0/0/0.0, Pkts: 1, Bytes: 310,
Total sessions: 1

root@FUK-SRX> show configuration security nat
source {
    rule-set to-internet {
        from {
            zone trust;
        }
        to {
            zone untrust;
        }
（略）
```

原因：NAT の rule-set の from に guest がなかった。ポリシー guest-out で通っても、NAT されないので 10.40.20.100 のままインターネットに出て、戻りが届きません（Out の行のあて先が 10.40.20.100 のまま）。

```
[edit]
root@FUK-SRX# set security nat source rule-set to-internet from zone guest

[edit]
root@FUK-SRX# show | compare
[edit security nat source rule-set to-internet from]
-    zone trust;
+    zone [ trust guest ];

[edit]
root@FUK-SRX# commit
commit complete
```

FUK-GUEST から Web に届き、新しいセッションの Out の行が `198.51.100.130/80 --> 203.0.113.42/…` になります。

報告のポイント：NAT の rule-set を作り直したとき、from に来客用の guest ゾーンを入れ忘れていた。guest を足し、来客の PC からインターネットに出られることを確認、commit 済み。

### 237-3 禁止したはずのファイル共有サイトが、営業部から開ける

```
C:\>curl http://198.51.100.70/            （FUK-PC1）
share.example.net（ファイル共有サイト）

root@FUK-SRX> show security policies from-zone trust to-zone untrust
（略）
From zone: trust, To zone: untrust
  Policy: allow-out, State: enabled, Index: 4, Scope Policy: 0, Sequence number: 1, Log Profile ID: 0
（略）
    Action: permit
  Policy: deny-share, State: enabled, Index: 5, Scope Policy: 0, Sequence number: 2, Log Profile ID: 0
（略）
    Destination addresses: SHARE
（略）
    Action: deny

root@FUK-SRX> show security flow session
Session ID: 1214, Policy name: allow-out/4, Timeout: 1800, Valid
  In: 10.40.10.100/49159 --> 198.51.100.70/80;tcp, Conn Tag: 0x0, If: ge-0/0/1.10, Pkts: 1, Bytes: 310,
  Out: 198.51.100.70/80 --> 203.0.113.42/33992;tcp, Conn Tag: 0x0, If: ge-0/0/0.0, Pkts: 1, Bytes: 310,
```

原因：deny-share が allow-out の下（Sequence number 2）にある。ポリシーは上から順に見るので、共有サイトへの通信も先に allow-out（何でも許可）に一致して通っていました。新しく作ったポリシーは一番下に足されます。

```
[edit]
root@FUK-SRX# insert security policies from-zone trust to-zone untrust policy deny-share before policy allow-out

[edit]
root@FUK-SRX# show | compare
[edit security policies from-zone trust to-zone untrust]
!    policy deny-share {...}
     policy allow-out {...}

[edit]
root@FUK-SRX# commit
commit complete
```

（! は順番が変わった行。）FUK-PC1 から共有サイトは開けなくなり、www.example.jp は開けます。commit する前からあるセッションは、そのまま残ります（新しい通信から止まる）。

報告のポイント：deny-share が allow-out より下にあったため、効いていなかった。insert で上に移し、共有サイトが止まること・ほかの Web は使えることを確認、commit 済み。拒否のポリシーは、許可のポリシーより上に置く。

### 237-4 来客用にしたはずの席で、営業部のアドレスが出る

```
{master:0}
root@FUK-SW> show vlans
（略）
default-switch          SALES                 10
（略）
                                                           ge-0/0/7.0*
                                                           ge-0/0/11.0*

{master:0}
root@FUK-SW> configure
Entering configuration mode
The configuration has been changed but not committed

{master:0}[edit]
root@FUK-SW# show interfaces ge-0/0/7
unit 0 {
    family ethernet-switching {
        interface-mode access;
        vlan {
            members GUEST;
        }
    }
}

{master:0}[edit]
root@FUK-SW# show | compare
[edit interfaces interface-range SALES-PORTS]
-    member-range ge-0/0/0 to ge-0/0/7;
+    member-range ge-0/0/0 to ge-0/0/6;
[edit interfaces]
+    ge-0/0/7 {
+        unit 0 {
+            family ethernet-switching {
+                interface-mode access;
+                vlan {
+                    members GUEST;
+                }
+            }
+        }
+    }
```

原因：前任者は設定を入れたが、commit していなかった。設定モードの show は候補の設定を見せるので「入っている」ように見えますが、動いているのはコミット済みの設定（ge-0/0/7 は SALES のまま）です。

`show | compare` の中身が、ほかの人の作業でないことを確かめてから commit します。

```
{master:0}[edit]
root@FUK-SW# commit
commit complete
```

FUK-GUEST2 で ipconfig /renew をすると 10.40.20.x をもらいます。

報告のポイント：ge-0/0/7 の変更が候補のまま commit されていなかった。変更の中身を確かめて commit し、ge-0/0/7 が GUEST になったことを確認。作業の最後に commit と、運用モードの show（コミット済みの設定）で確かめる。

### 237-5 スイッチの管理（SSH）に入れない

```
C:\>ping 10.40.99.2            （FUK-PC1）
Request timed out.
（略）

{master:0}
root@FUK-SW> show interfaces terse irb
Interface               Admin Link Proto    Local                 Remote
irb                     up    up
irb.99                  up    down inet     10.40.99.2/24

{master:0}
root@FUK-SW> show configuration vlans
GUEST {
    vlan-id 20;
}
MGMT {
    vlan-id 99;
}
SALES {
    vlan-id 10;
}
```

原因：vlans MGMT の l3-interface irb.99 が消えていた。irb.99 にアドレスがあっても、VLAN と結びついていないので Link が down（VLAN 99 の通信を受けられない）です。SRX からの ping 10.40.99.2 も返りません。

```
{master:0}[edit]
root@FUK-SW# set vlans MGMT l3-interface irb.99

{master:0}[edit]
root@FUK-SW# commit
commit complete
```

FUK-PC1 から ping 10.40.99.2 と ssh -l netadmin 10.40.99.2 が通ります。

報告のポイント：vlans の整理で、管理 VLAN と irb.99 の結びつき（l3-interface）を消していた。戻して、ping・SSH を確認、commit 済み。vlans を整理するときは、l3-interface の行も確かめる。
