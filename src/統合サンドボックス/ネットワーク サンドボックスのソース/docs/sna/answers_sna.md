## お題 251 本社の通信を Cisco Secure Network Analytics で見る（Flexible NetFlow・ホスト グループ・アラーム）

出力はシミュレーターのものです（ポート番号・時刻はラボ用の値です）。SNA の設定は、SNA をクリックして右に出る Manager の画面で行います。

### 1. HQ-RT の Flexible NetFlow

```
flow record SNA-REC
 match ipv4 source address
 match ipv4 destination address
 match ipv4 protocol
 match transport source-port
 match transport destination-port
 match interface input
 collect counter bytes
 collect counter packets
 collect interface output
 collect timestamp sys-uptime first
 collect timestamp sys-uptime last
flow exporter SNA-EXP
 destination 10.251.10.50
 source GigabitEthernet0/1
 transport udp 2055
 export-protocol netflow-v9
flow monitor SNA-MON
 record SNA-REC
 exporter SNA-EXP
 cache timeout active 60
 cache timeout inactive 15
interface GigabitEthernet0/1
 ip flow monitor SNA-MON input
interface GigabitEthernet0/2
 ip flow monitor SNA-MON input
```

```
HQ-RT#show flow exporter SNA-EXP
Flow Exporter SNA-EXP:
  Export protocol:          NetFlow Version 9
    Destination IP address: 10.251.10.50
    Source IP address:      10.251.10.1
    Source Interface:       GigabitEthernet0/1
    Transport Protocol:     UDP
    Destination Port:       2055
（略）
```

WS01 で `nmap -p 1-30 10.251.10.30` を打つと、キャッシュにフローができます：

```
HQ-RT#show flow monitor SNA-MON cache
  Current entries:                              60
（略）
IPV4 SOURCE ADDRESS  IPV4 DESTINATION ADDRESS  TRNS SOURCE PORT  TRNS DESTINATION PORT  INTERFACE INPUT  IP PROT     intf output  bytes
10.251.20.21         10.251.10.30                         49369                      1  Gi0/2                     6  Gi0/1                74
10.251.10.30         10.251.20.21                             1                  49369  Gi0/1                     6  Gi0/2                74
（略）
```

WS01 から SRV-DB への行（Gi0/2 から入る）と、返事の行（Gi0/1 から入る）が両方あります。`clear flow monitor name SNA-MON force-export` で出力すると、SNA の Flow Search と Network Devices（Exporter HQ-RT、Interfaces Gi0/1・Gi0/2）に出ます。この時点では、アラームは出ません（ホスト グループがなく、WS01 も Outside Hosts（Catch All）と見なされる）。

### 2. Host Groups とアラーム

Host Groups の Inside Hosts に Servers（10.251.10.0/24）と Clients（10.251.20.0/24）を作ると、Alarms に「10.251.20.21（Inside Hosts › Clients）・Recon・短いフローで 30 個の宛先・ポートに触った」が出ます（保存しているフローから作り直すので、通信をやり直さなくても出ます）。

Custom Security Events に「DB-from-Clients」（Subject Clients・Peer Servers・TCP 3306）を作り、WS01 で：

```
[root@ws01 ~]# iperf3 -c 10.251.10.20 -R -t 10
Connecting to host 10.251.10.20, port 5201
Reverse mode, remote host 10.251.10.20 is sending
（略）
iperf Done.
[root@ws01 ~]# iperf3 -c 198.51.100.200 -t 10
（略）
[root@ws01 ~]# nmap -Pn -p 3306 10.251.10.30
PORT     STATE  SERVICE
3306/tcp closed mysql
```

HQ-RT で force-export すると、Alarms は：

| Host | Alarm | Category | Peer |
| --- | --- | --- | --- |
| 10.251.20.21 | Recon | Recon | — |
| 10.251.20.21 | Suspect Data Hoarding | Data Hoarding | 10.251.10.20 |
| 10.251.20.21 | Suspect Data Loss | Exfiltration | 198.51.100.200 |
| 10.251.20.21 | Custom Security Event：DB-from-Clients | Custom | 10.251.10.30:3306 |

Dashboard の Top Alarming Hosts は 10.251.20.21（Inside Hosts › Clients）。Flow Search で Subject 10.251.20.21・Port 3306 を探すと、そのフローが出ます。PC02 のふつうの通信（`Test-NetConnection 10.251.10.20 -Port 5201`）では、アラームは出ません。最後に HQ-RT で `copy running-config startup-config`。

### 3. 故障試験（SNA が止まる）

SNA の電源を切っているあいだに WS01 で通信して force-export すると、そのフローは SNA に残りません（NetFlow は UDP で、受け取れなくても送り直さない）。電源を入れたあとの通信のフローからは、また受け取ります。

### 考えてみよう（答えの例）

1. フローには「だれが・だれと・どれだけ（バイト数）」が入っているからです。ふだんとちがう量や相手（社内のサーバーから大量に集める、外へ大量に送る）で気づけます。中身が暗号化されていても関係ありません
2. このお題では、HQ-RT のサーバー側（Gi0/1）と PC 側（Gi0/2）の両方に input で付けたからです。PC からサーバーへの通信は Gi0/2 に入り、サーバーからの返事は Gi0/1 に入るので、両方向が記録されます
3. 「Clients から Servers の DB」のように、グループどうしの決まりを Custom Security Event で書けます。アラームを見たとき、どこのホストかもすぐわかります
4. よいところ：ルーターの負担が軽く、受け取る側を待たずに送れる。困るところ：途中で落ちたり、受け取る側が止まっていたりすると、そのフローは失われます（あとから送り直さない）

### 変更課題

Custom Security Events に「Telnet-to-Outside」（Subject Clients・Peer Outside Hosts・TCP 23）を作り、WS01 で `nmap -Pn -p 23 198.51.100.200` → force-export。Alarms に「Custom Security Event：Telnet-to-Outside」（Peer 198.51.100.200:23）が出ます。

## お題 252 障害対応 SNA

### 252-1 SNA にフローがひとつも出てこない

原因：flow exporter に `transport udp 2055` がなく、初めの UDP 9995 で送っていた。Flow Collector は 2055 で待っている。

```
HQ-RT#show flow exporter SNA-EXP
（略）
    Destination IP address: 10.251.10.50
    Destination Port:       9995
```

ルーターの Records sent は増えているのに、SNA には何もありません（ラボでは Network Devices の「ちがうポートに届いた NetFlow」に数が出ます）。直す：`flow exporter SNA-EXP` → `transport udp 2055`。force-export のあと、フローが届き Recon が出る。

### 252-2 外への大量の送信のアラームが出ない

原因：flow monitor が Gi0/1（サーバー側）にしか付いていない。WS01 が始めた通信（Gi0/2 から入る）が記録されず、WS01 から外への送信が SNA に見えない。

Network Devices の Interfaces は Gi0/1 だけ、`show flow interface` でも Gi0/2 に monitor がない。直す：`interface GigabitEthernet0/2` → `ip flow monitor SNA-MON input`。もう一度外へ送ると Suspect Data Loss が出る。

### 252-3 フローは出ているのに、アラームがひとつも出ない

原因：SNA を入れ直したときに、Host Groups の Inside Hosts が空になった。社内のホストも Outside Hosts（Catch All）と見なされ、アラームが出ない。

直す：Inside Hosts に Servers（10.251.10.0/24）と Clients（10.251.20.0/24）。Recon が出る。報告：SNA を入れ直したら、ホスト グループも作り直す。

### 252-4 大量の通信のアラームだけ出ない

原因：flow record SNA-REC に `collect counter bytes` がない。バイト数が 0 になり、量で判定するアラーム（Data Hoarding・Data Loss）が出ない（Recon は数で判定するので出る）。

```
HQ-RT#show flow record
flow record SNA-REC:
（略）
    collect interface output
    collect counter packets
    collect timestamp sys-uptime first
    collect timestamp sys-uptime last
```

使っている record は書きかえられないので（`% Flow Record: SNA-REC is in use by flow monitor SNA-MON; remove the monitor from the interfaces before changing the record`）、外してから直す：

```
interface GigabitEthernet0/1
 no ip flow monitor SNA-MON input
interface GigabitEthernet0/2
 no ip flow monitor SNA-MON input
flow record SNA-REC
 collect counter bytes
interface GigabitEthernet0/1
 ip flow monitor SNA-MON input
interface GigabitEthernet0/2
 ip flow monitor SNA-MON input
```

もう一度ファイル サーバーから集めると、Suspect Data Hoarding が出る。

### 252-5 DB への直接の接続のアラームが出ない

原因：Custom Security Event「DB-from-Clients」の Subject と Peer が逆（Subject Servers・Peer Clients）。WS01（Clients）が SRV-DB（Servers）の 3306 につなぐ通信に当たらない。

直す：Subject を Clients、Peer を Servers にして保存。保存しているフローから作り直すので、すぐに Custom Security Event：DB-from-Clients が出る。
