## お題 66 ACI 入門 ① ファブリックを立ち上げる

APIC1 をダブルクリックして GUI で、上から順に設定します。

1. Fabric → Inventory → Fabric Membership → Nodes Pending Registration：LEAF101（Node ID 101、Node Name leaf101）と LEAF102（102、leaf102）を Register
2. もう一度 Nodes Pending Registration を開く：現れた SPINE201（201、spine201）と SPINE202（202、spine202）を Register
3. System → System Settings → BGP Route Reflector：Autonomous System Number 65060、Route Reflector Nodes に 201 と 202 → Submit
4. Fabric → Inventory → Topology でスパイン 2 台・リーフ 2 台・APIC がつながっていることを見る

```
leaf101# show lldp neighbors
Device ID            Local Intf      Hold-time  Capability  Port ID
apic1                Eth1/24         120                    eth2-1
spine201             Eth1/49         120        BR          Eth1/1
spine202             Eth1/50         120        BR          Eth1/1
Total entries displayed: 3
leaf101# show isis adjacency vrf overlay-1
IS-IS process: isis_infra VRF:overlay-1
IS-IS adjacency database:
System ID         SNPA            Level  State  Hold Time  Interface
0A00.C940.0000    N/A             1      UP     00:00:59   eth1/49.1
0A00.CA40.0000    N/A             1      UP     00:00:58   eth1/50.1
leaf102# show ip interface brief vrf overlay-1
Interface            Address              Interface Status
lo0                  10.0.102.64          protocol-up/link-up/admin-up
eth1/49.1            unnumbered           protocol-up/link-up/admin-up
                     (lo0)
eth1/50.1            unnumbered           protocol-up/link-up/admin-up
                     (lo0)
```

Registered Nodes (4) で 4 台とも Active、System → Faults が 0 件なら完成です。lo0 のアドレス（10.0.102.64）が TEP（ファブリックの中でリーフを指す住所）で、APIC が登録のときに配ります。

### 考えてみよう の答え（お題 66）

1. スイッチは、すでにファブリックに入っている機器を通してしか APIC と話せないからです。最初は APIC に直接つながっているリーフだけが見え、そのリーフが登録されてファブリックに入ると、リーフの先にいるスパインが APIC から見えるようになります（APIC 直結のリーフ → スパイン → 残りのリーフの順）。
2. 止まりません。APIC は設定を配る係で、通信の通り道ではないからです。APIC1 の電源を切っても、WEB1 から WEB2 への ping は届きます（お題 68 の構成で確かめられます）。ただし、APIC が止まっている間は設定を変えられません。

## お題 67 ACI 入門 ② 論理の部品をつくる（Tenant・VRF・BD・AP・EPG）

APIC1 の GUI で、上から順に設定します。

1. Tenants → Add Tenant：Name TENANT01、VRF も作る（名前）VRF01 → Submit（VRF01 の Policy Control Enforcement は enforced）
2. Tenants → TENANT01 → Networking → Bridge Domains → Create Bridge Domain：BD-WEB（VRF VRF01、Gateway IP 10.60.10.1/24、Unicast Routing）、BD-AP（10.60.20.1/24）、BD-DB（10.60.30.1/24）
3. Application Profiles → Create Application Profile：AP-PROFILE01
4. AP-PROFILE01 → Create Application EPG：EPG-WEB（Bridge Domain BD-WEB）、EPG-AP（BD-AP）、EPG-DB（BD-DB）

作り終わっても、WEB1 からゲートウェイには届きません。

```
[root@web1 ~]# ping -c 2 -W 1 10.60.10.1
PING 10.60.10.1 (10.60.10.1) 56(84) bytes of data.

--- 10.60.10.1 ping statistics ---
2 packets transmitted, 0 received, 100% packet loss, time 1003ms
leaf101# show vlan extended

 VLAN Name                             Encap            Ports
 ---- -------------------------------- ---------------- ------------------------
 8    infra:default                    vxlan-16777209,  Eth1/24
                                       vlan-3967
```

リーフには APIC 用の infra:default しかなく、EPG はどのリーフにも作られていません。EP Tracker で 10.60.10.11 を探しても出てきません。EPG に「どのポートで、どの VLAN を使うか」（スタティックポート）をまだ付けていないからです（お題 68）。

### 考えてみよう の答え（お題 67）

1. BD は「サブネットとゲートウェイ（L2 の広がり）」、EPG は「同じルールを当てるサーバーのグループ」で、役割がちがうからです。分けてあるので、1 つのサブネット（BD）の中を、ルールのちがう複数のグループ（EPG）に分けられます（お題 70）。
2. まちがった設定がないからです。フォルトは「設定したのに実現できない」ときに出ます。EPG にポートを 1 つも付けていないので、リーフに作るものがなく、失敗もありません。フォルトが 0 件でも、つながるとは限りません。

## お題 68 ACI 入門 ③ サーバーをつなぐ（アクセスポリシーと EPG のポート）

APIC1 の GUI で、上から順に設定します。

1. Fabric → Access Policies → Pools → VLAN：Create VLAN Pool（Name VLAN-POOL01、From 100、To 199）
2. Physical and External Domains → Physical Domains：Name PHYS-DOM01、VLAN Pool VLAN-POOL01
3. Policies → Global → Attachable Access Entity Profiles：Create AAEP（Name AAEP01、Domains に PHYS-DOM01）
4. Interfaces → Leaf Interfaces → Policy Groups：Create Leaf Interface Policy Group（Name IPG-SRV、Type Leaf Access Port、Attached Entity Profile AAEP01）
5. Interfaces → Leaf Interfaces → Profiles：Create Interface Selector を 2 つ（LEAF101-SRV：Nodes 101、Interfaces 1-3、Policy Group IPG-SRV。LEAF102-SRV：Nodes 102、Interfaces 1-3、IPG-SRV）
6. Tenants → TENANT01 → EPG-WEB の Policy タブ → Domains に PHYS-DOM01。EPG-AP・EPG-DB も同じ
7. 各 EPG の Static Ports タブ → Deploy Static EPG on PC, VPC, or Interface（Path Type Port）：EPG-WEB は Node 101・eth1/1 と Node 102・eth1/1（Port Encap 110）、EPG-AP は 101・eth1/2（120）、EPG-DB は 102・eth1/2（130）。Mode はどれも Access (Untagged)

Static Ports の Status がすべて deployed になり、フォルトが 0 件なら完成です。

```
[root@web1 ~]# ping -c 2 -W 1 10.60.10.12
64 bytes from 10.60.10.12: icmp_seq=1 ...
2 packets transmitted, 2 received, 0% packet loss
[root@web1 ~]# ping -c 2 -W 1 10.60.20.11
2 packets transmitted, 0 received, 100% packet loss, time 1003ms
leaf101# show vlan extended
 VLAN Name                             Encap            Ports
 ---- -------------------------------- ---------------- ------------------------
 8    infra:default                    vxlan-16777209,  Eth1/24
                                       vlan-3967
 10   TENANT01:AP-PROFILE01:EPG-WEB    vlan-110         Eth1/1
 12   TENANT01:AP-PROFILE01:EPG-AP     vlan-120         Eth1/2
leaf101# show endpoint
...
10                                         vlan-110   5254.002d.0dd6 L                    eth1/1
TENANT01:VRF01                             vlan-110       10.60.10.11 L                   eth1/1
12                                         vlan-120   5254.006f.0811 L                    eth1/2
TENANT01:VRF01                             vlan-120       10.60.20.11 L                   eth1/2
TENANT01:VRF01                                            10.60.10.12                     tunnel8
TENANT01:VRF01                                            10.60.30.11                     tunnel8
spine201# show coop internal info ip-db
IP address : 10.60.10.12
...
Publisher Id : 10.0.102.64
Tunnel nh : 10.0.102.64
```

見るところ：LEAF101 は、自分につながる WEB1・AP1 を L（ローカル）で、LEAF102 の先にいる WEB2・DB1 を tunnel（リーフの間のトンネル）で覚えています。スパインの COOP には、全部のサーバーが「どのリーフ（TEP）の先にいるか」が載っています。WEB1 から AP1 に届かないのは、EPG-WEB と EPG-AP の間にコントラクトがないからです（お題 69）。

### 考えてみよう の答え（お題 68）

1. リーフの間は VXLAN（元のフレームを包んで運ぶトンネル）で運ばれます。LEAF101 は WEB1 のフレームを包み、宛先を LEAF102 の TEP（10.0.102.64）にしてスパインに渡します。スパインはそれを LEAF102 に届け、LEAF102 が包みをはがして WEB2 に渡します。WEB2 の居場所は、スパインの COOP（どのサーバーがどのリーフの先にいるかの表）でわかります。
2. 届きます。VLAN の番号は「そのリーフのそのポートで、どの EPG のフレームかを見分ける印」で、リーフの中だけの意味です。リーフの間は VXLAN で EPG（BD）ごとに運ぶので、LEAF102 だけ 111 にしても、EPG-WEB の中として WEB1 と WEB2 は届き合います（111 もプールの範囲内なのでフォルトも出ません）。ただし、どのリーフも同じ番号にしておくほうが、まちがいが起きにくく運用が楽です。

## お題 69 ACI 入門 ④ コントラクトで EPG の間を開ける（Filter・Subject・Provider と Consumer）

APIC1 の GUI で、Tenants → TENANT01 から設定します。

1. Contracts → Filters → Create Filter：HTTP（IP Protocol tcp、Destination Port 80）、MYSQL（tcp、3306）
2. Contracts → Standard → Create Contract：AP-SVC（Scope VRF、Filters に HTTP）、DB-SVC（Scope VRF、Filters に MYSQL）
3. EPG-AP の Contracts タブ：Provided Contracts に AP-SVC、Consumed Contracts に DB-SVC
4. EPG-WEB の Contracts タブ：Consumed Contracts に AP-SVC
5. EPG-DB の Contracts タブ：Provided Contracts に DB-SVC

```
[root@web1 ~]# curl -s -m 3 http://10.60.20.11/
AP1（ACI 入門のサーバー）
[root@ap1 ~]# timeout 3 bash -c "</dev/tcp/10.60.30.11/3306"; echo rc=$?
rc=0
[root@web1 ~]# timeout 3 bash -c "</dev/tcp/10.60.30.11/3306"; echo rc=$?
rc=124
leaf101# show zoning-rule
| Rule ID | SrcEPG | DstEPG | FilterID |      Dir       |  operSt |  Scope  |  Name   |  Action  |    Priority     |
| 4096    | 0      | 0      | implicit | uni-dir        | enabled | 7340032 |         | deny,log | any_any_any(21) |
| 4097    | 0      | 0      | implicit | uni-dir        | enabled | 7340032 |         | deny,log | any_vrf_any_deny(22) |
| 4098    | 16391  | 16392  | 33       | bi-dir         | enabled | 7340032 | AP-SVC  | permit   | fully_qual(7)   |
| 4099    | 16392  | 16391  | 33       | uni-dir-ignore | enabled | 7340032 | AP-SVC  | permit   | fully_qual(7)   |
| 4100    | 16392  | 16393  | 98       | bi-dir         | enabled | 7340032 | DB-SVC  | permit   | fully_qual(7)   |
| 4101    | 16393  | 16392  | 98       | uni-dir-ignore | enabled | 7340032 | DB-SVC  | permit   | fully_qual(7)   |
```

（表は列を詰めて載せています。）SrcEPG・DstEPG の数字は EPG の番号（pcTag）で、この例では 16391 が EPG-WEB、16392 が EPG-AP、16393 が EPG-DB です（作った順で変わります）。1 つのコントラクトが、行き（Consumer → Provider、bi-dir）と戻り（Provider → Consumer、uni-dir-ignore）の 2 行になります。どれにも当たらない通信は、いちばん上の implicit の deny で落ちます。

### 考えてみよう の答え（お題 69）

1. VRF01 が enforced なので、コントラクトで許したもの以外は EPG の間で全部止まるからです（show zoning-rule の implicit の deny）。EPG-WEB と EPG-DB の間にはコントラクトがないので、何も設定しなくても止まります。ACL の「最後の deny any」が最初から入っているようなものです。
2. Consumer（WEB）→ Provider（AP）の向きに「宛先ポート 80 を permit」、戻りに「送信元ポート 80 を permit（established のような戻りの許可）」を書くことになります。ACI は、コントラクトを付けるだけでこの 2 つを自動で作ります。

### 変更課題の解答例（お題 69）

APIC：Tenants → TENANT01 で次のとおり。

1. Contracts → Standard → Create Contract：WEB-MON（Scope VRF、Filters に icmp（common のもの））
2. EPG-WEB の Contracts タブ：Provided Contracts に WEB-MON
3. EPG-AP の Contracts タブ：Consumed Contracts に WEB-MON

```
[root@ap1 ~]# ping -c 2 -W 1 10.60.10.11
64 bytes from 10.60.10.11: icmp_seq=1 ...
2 packets transmitted, 2 received, 0% packet loss
[root@ap1 ~]# curl -s -m 3 -o /dev/null -w "%{http_code}\n" http://10.60.10.11/; echo rc=$?
000
rc=28
[root@db1 ~]# ping -c 2 -W 1 10.60.10.11
2 packets transmitted, 0 received, 100% packet loss, time 1003ms
```

考え方：ping を受ける側（WEB）が「ping に応える」というサービスを提供し、打つ側（AP）が利用します。icmp だけのフィルターなので、AP から WEB の HTTP は開きません。DB は WEB-MON を利用していないので届きません。なお、icmp にはポート番号がないので、戻りの向きのルールで WEB1 から AP1 への ping も通るようになります（このシミュレーターで確認。逆向きも止めたいときは、フィルターやサブジェクトの向きを分けて設定します）。

## お題 70 ACI 入門 ⑤ BD と EPG のちがいを確かめる（1 つの BD に 2 つの EPG・Intra EPG Isolation）

APIC1 の GUI で、Tenants → TENANT01 から設定します。

1. AP-PROFILE01 → Create Application EPG：EPG-MNT（Bridge Domain BD-WEB）
2. EPG-MNT の Policy タブ → Domains に PHYS-DOM01。Static Ports タブ → Node 101・eth1/3、Port Encap 150、Access (Untagged)

```
[root@mnt1 ~]# ping -c 2 -W 1 10.60.10.1
2 packets transmitted, 2 received, 0% packet loss
[root@mnt1 ~]# ping -c 2 -W 1 10.60.10.11
2 packets transmitted, 0 received, 100% packet loss, time 1003ms
```

同じサブネット（BD-WEB）なのでゲートウェイには届きますが、EPG がちがうので WEB1 には届きません。

3. Contracts → Filters → Create Filter：SSH（tcp、22）
4. Contracts → Standard → Create Contract：MNT-SVC（Scope VRF、Filters に SSH と icmp）
5. EPG-WEB の Contracts タブ：Provided Contracts に MNT-SVC。EPG-MNT の Contracts タブ：Consumed Contracts に MNT-SVC

```
[root@mnt1 ~]# ping -c 2 -W 1 10.60.10.11
2 packets transmitted, 2 received, 0% packet loss
[root@mnt1 ~]# timeout 3 bash -c "</dev/tcp/10.60.10.12/22"; echo rc=$?
rc=0
[root@web1 ~]# timeout 3 bash -c "</dev/tcp/10.60.10.50/22"; echo rc=$?
rc=124
```

6. EPG-WEB の Policy タブ → EPG の詳細設定：Intra EPG Isolation を Enforced → Submit

```
[root@web1 ~]# ping -c 2 -W 1 10.60.10.12
2 packets transmitted, 0 received, 100% packet loss, time 1003ms
[root@mnt1 ~]# ping -c 2 -W 1 10.60.10.12
2 packets transmitted, 2 received, 0% packet loss
[root@web1 ~]# curl -s -m 3 http://10.60.20.11/
AP1（ACI 入門のサーバー）
```

WEB1 と WEB2 の間だけが止まり、MNT1 からの保守と WEB1 から AP1 の HTTP は今までどおりです。

### 考えてみよう の答え（お題 70）

1. BD は「どのサブネットにいるか（ゲートウェイとブロードキャストの範囲）」を決め、EPG は「どのルールを当てるか（だれと話してよいか）」を決めます。同じ BD でも EPG がちがえば、コントラクトがない限り話せません。Catalyst でいうと、BD が VLAN と SVI、EPG が「そのポートに当てる ACL のグループ」に近いものです。
2. 同じ役割のサーバーどうしが話す必要がないグループです。たとえば Web サーバーの群れ（ほかの Web サーバーとは話さない）、利用者の PC、カメラなどの IoT 機器。1 台が乗っ取られても、同じグループのほかの台に広がりにくくなります。

## お題 71 障害対応 ACI 入門

| No | 原因 | 直し方 |
| --- | --- | --- |
| 71-1 | EPG-WEB の LEAF102 eth1/1 の Port Encap を 210 にした。210 は VLAN プール（100〜199）の外で、展開に失敗（F0467 invalid-vlan） | Port Encap を 110 に（行を消して足し直す） |
| 71-2 | EPG-DB を作り直したときに、Domains（PHYS-DOM01）を付け忘れた（F0467 invalid-path） | EPG-DB の Domains に PHYS-DOM01 を足す |
| 71-3 | BD-AP のサブネット 10.60.20.1/24 を消した。ゲートウェイがなくなった（フォルトは出ない） | BD-AP の Subnets に 10.60.20.1/24 を足す |
| 71-4 | AP-SVC の Provider と Consumer を逆に付けた（EPG-WEB が提供、EPG-AP が利用） | EPG-AP が Provided、EPG-WEB が Consumed に直す |
| 71-5 | LEAF101-SRV のポートを 2-3 にして、eth1/1 がセレクターから外れた（F0467 invalid-path） | LEAF101-SRV を Interfaces 1-3 で作り直す |

APIC のスタティックポートとインターフェースセレクターは、後から値を変えられないので、その行を消して正しい値で足し直します。

### 71-1 WEB2 だけがゲートウェイにも届かない

切り分け

1. WEB2 から ping 10.60.10.1 → 応答なし。WEB1 からは届く → LEAF102 か WEB2 のポートの問題
2. System → Faults：F0467 minor「EPG EPG-WEB の展開に失敗（node-102 eth1/1 vlan-210）：invalid-vlan：VLAN 210 がドメインの VLAN プールにありません」
3. EPG-WEB の Static Ports：node-102 eth1/1 が vlan-210・failed。LEAF102 の show vlan extended に EPG-WEB の行がない

原因：WEB2 のポートの VLAN を 210 にしたが、ポートで使ってよい VLAN（VLAN-POOL01、100〜199）に 210 が入っていない。リーフにその EPG を作れなかった。

対処（APIC1）：EPG-WEB の Static Ports で node-102 eth1/1 の行を消し、Node 102・eth1/1・Port Encap 110・Access (Untagged) で足し直す。

確認：フォルトが消え、Status が deployed。WEB2 から 10.60.10.1 に届く。

再発防止：VLAN の番号を変えるときは、VLAN プールの範囲に入っているかを先に確かめる。210 を使いたいなら、先にプールに 200〜299 を足す。

### 71-2 DB1 がゲートウェイにも届かない

切り分け

1. DB1 から ping 10.60.30.1 → 応答なし。AP1 から DB1 の 3306 も rc=124
2. System → Faults：F0467 minor「EPG EPG-DB の展開に失敗（node-102 eth1/2 vlan-130）：invalid-path：EPG にドメインが関連付けられていません」
3. EPG-DB の Policy タブ：Domains (VMs and Bare-Metals) が「ドメインがありません」

原因：EPG-DB を作り直したときに、ドメイン（PHYS-DOM01）を付け忘れた。EPG がドメイン → AAEP → ポートとつながらないので、ポートに展開できない。

対処（APIC1）：EPG-DB の Domains に PHYS-DOM01 を足す。

確認：フォルトが消え、DB1 から 10.60.30.1 に届く。AP1 から DB1 の 3306 が rc=0。

再発防止：EPG を作り直すときは、BD・ドメイン・スタティックポート・コントラクトの 4 つを控えてから消す。作ったあとは Static Ports の Status とフォルトを見る。

### 71-3 AP1 からどこにも届かない

切り分け

1. AP1 から ping 10.60.20.1 → 応答なし。フォルトは 0 件
2. LEAF101 の show endpoint：AP1（10.60.20.11、vlan-120、eth1/2）は覚えている → ポートと EPG は正しい
3. LEAF101 の show ip interface brief vrf TENANT01:VRF01：10.60.10.1/24 はあるが、10.60.20.1/24 がない
4. BD-AP の Subnets：サブネットがない

原因：BD-AP のサブネット（ゲートウェイ 10.60.20.1/24）を消した。ゲートウェイがないので、AP1 はほかのサブネットに出られない。設定としては正しい（ゲートウェイのない BD も作れる）ので、フォルトは出ない。

対処（APIC1）：BD-AP の Subnets に Gateway IP 10.60.20.1/24 を足す。

確認：LEAF101 の show ip interface brief vrf TENANT01:VRF01 に 10.60.20.1/24 が出る。AP1 から 10.60.20.1 と DB1 の 3306 に届く。

再発防止：フォルトが出ない障害もある。BD を見直したあとは、サーバーからゲートウェイへの ping まで確かめる。

### 71-4 WEB1 から AP1 の Web が見えない

切り分け

1. WEB1 から curl http://10.60.20.11 → 000（rc=28、時間切れ）。AP1 から DB1 の 3306 は rc=0。フォルトは 0 件
2. 逆向きを試す：AP1 から curl http://10.60.10.11 → 200（開けていないはずの向きが通る）
3. EPG-WEB の Contracts タブ：Provided に AP-SVC。EPG-AP の Contracts タブ：Consumed に AP-SVC（逆）

原因：AP-SVC を付け直したときに、Provider と Consumer を逆にした。AP（Consumer）→ WEB（Provider）の HTTP が許され、WEB → AP の HTTP は許されていない。

対処（APIC1）：EPG-WEB の Provided から AP-SVC を消して Consumed に足す。EPG-AP の Consumed から AP-SVC を消して Provided に足す。

確認：WEB1 から curl http://10.60.20.11 が 200。AP1 から WEB1 の HTTP は 000 に戻る。

再発防止：コントラクトは「サービスを出す側が Provider」と覚える。付けたあとは、許したい向きと、許してはいけない逆向きの両方を試す。

### 71-5 LEAF101 の WEB1 だけがつながらない

切り分け

1. WEB1 から ping 10.60.10.1 → 応答なし。MNT1 から WEB1 の SSH も rc=124。同じ LEAF101 の AP1 は届く
2. System → Faults：F0467 minor「EPG EPG-WEB の展開に失敗（node-101 eth1/1 vlan-110）：invalid-path：このポートを含むインターフェースセレクタ（ポリシーグループ・AAEP）がありません」
3. Fabric → Access Policies → Interfaces → Leaf Interfaces → Profiles：LEAF101-SRV の Interfaces が eth1/2-3

原因：LEAF101 のセレクターのポートの範囲を 2-3 にして、eth1/1（WEB1）が外れた。eth1/1 に AAEP がないので、EPG-WEB をそのポートに展開できない。

対処（APIC1）：LEAF101-SRV を消し、Name LEAF101-SRV、Nodes 101、Interfaces 1-3、Policy Group IPG-SRV で作り直す。

確認：フォルトが消え、WEB1 から 10.60.10.1 に届く。MNT1 から WEB1 の SSH が rc=0。

再発防止：セレクターの範囲を変える前に、その範囲のポートを使っている EPG（Static Ports）を確かめる。変えたあとはフォルトを見る。
