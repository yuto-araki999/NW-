# Nexus の vPC と VXLAN EVPN でサーバーのネットワークをつくる

Cisco Nexus 9000 は、データセンターで使う Cisco のスイッチです。OS は NX-OS で、コマンドの形は Catalyst（IOS）に近いのですが、機能を `feature` で入れてから使う、ポートが工場出荷でレイヤー 3、アドレスを `/24` の形で書く、などのちがいがあります。データセンターでは、2 台のスイッチを 1 台に見せる vPC と、ルーティングのネットワーク（アンダーレイ）の上に L2 を伸ばす VXLAN EVPN がよく使われます。このお題では、NX-OS の決まりをつかんでから、スパイン 1 台とリーフ 3 台のデータセンターに vPC と VXLAN EVPN を入れます。構築のお題 253、障害対応のお題 254（254-1〜254-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_Nexus.xlsx」（Excel、お題ごとのシート）にまとめています。設定を決めるときは「Nexus 設定シート.xlsx」（書きこみ用。シートは 使い方・vPC・VLAN と VNI・アンダーレイと BGP・作業の手順）を使います。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 253 Nexus の vPC と VXLAN EVPN でサーバーのネットワークをつくる | アンダーレイだけ入れたリーフに、vPC（ピアリンク・キープアライブ・vPC 11）と VXLAN EVPN（VNI・nve1・BGP EVPN・VRF と L3VNI・エニーキャスト ゲートウェイ）を入れる | Cisco Nexus 9000（NX-OS）、feature、vpc domain・vpc peer-link・vpc N、vn-segment、interface nve1、evpn、router bgp（l2vpn evpn）、vrf context、fabric forwarding | ★★★★ | 3 時間 |
| 254 障害対応 Nexus | お題 253 を終えたデータセンターに起きた 5 つの障害 | vPC と LACP、VNI の打ちまちがい、send-community extended、VTEP のループバックと OSPF、L3VNI | ★★★★ | 2 時間 |

## NX-OS の基本（Catalyst とのちがい）

### モードと保存

- コンソールに入ると、すぐ `LEAF1#` です（enable はありません。ユーザーの役割 network-admin で、すべてのコマンドが使えます）
- `configure terminal` で設定モードに入ります。入れた設定はすぐ動きます（Catalyst と同じ）。`copy running-config startup-config` で保存します（保存しないと、再起動で消えます）
- `show` は、設定モードのままでも使えます（`do` は要りません）。`show running-config interface ethernet1/1` のように、一部だけも見られます
- インタフェースは `Ethernet1/1`（`e1/1`・`eth1/1` と省略できる）、`port-channel11`（`po11`）、`loopback0`（`lo0`）、`Vlan10`、`nve1`、`mgmt0`。範囲は `interface ethernet1/53-54`
- アドレスは `ip address 10.1.1.1/31` のように、長さで書きます

### 機能（feature）

- NX-OS は、使う機能を `feature` で入れます。入れていない機能のコマンドは使えません（このお題では、ospf・bgp・interface-vlan（SVI）・vn-segment-vlan-based（VLAN と VNI の対応）・lacp・vpc・nv overlay（VXLAN）・fabric forwarding（エニーキャスト ゲートウェイ））
- `nv overlay evpn` で、VXLAN のコントロールプレーンに BGP EVPN を使うようにします
- `no feature …` で機能を外すと、その機能の設定も消えます

### ポート

- N9K-C93180YC-FX のポートは、工場出荷でレイヤー 3（ルーテッドポート）です。L2（アクセス・トランク）にするポートは、先に `switchport` を入れます。L3 のポートに `switchport mode trunk` を入れても使えません
- ポートは止まった状態から始まります。使うポートには `no shutdown` を入れます（SVI と nve1 も同じ）
- port-channel のメンバーは `channel-group 11 mode active`（LACP）。LACP の相手が来ないメンバーは止まります（suspended。`show port-channel summary` で `s`）

### Catalyst との対応

| したいこと | Catalyst（IOS XE） | Nexus（NX-OS） |
| --- | --- | --- |
| 特権モード | enable | なし（はじめから #） |
| 設定モードで show | do show … | show …（do なし） |
| 機能を使う | すぐ使える | feature 名前（feature lacp・feature vpc など） |
| ポートを L2 に | 最初から L2 | switchport（工場出荷は L3） |
| ポートを使う | 最初から動く | no shutdown（最初は止まっている） |
| アドレス | ip address 10.1.1.1 255.255.255.254 | ip address 10.1.1.1/31 |
| OSPF | router ospf 1 → network … area 0 | router ospf UNDERLAY → インタフェースで ip router ospf UNDERLAY area 0.0.0.0 |
| 2 台で 1 つの port-channel | StackWise Virtual など | vPC（vpc domain・vpc peer-link・vpc N） |
| port-channel の確認 | show etherchannel summary | show port-channel summary |
| VRF | vrf definition 名前 | vrf context 名前 |
| 保存 | copy running-config startup-config | copy running-config startup-config |

### vPC（2 台を 1 台に見せる）

- vPC は、2 台の Nexus（vPC のピア）を、つながる相手（ACC1 など）から 1 台のスイッチに見せるしくみです。相手は、2 台への線を 1 つの port-channel（LACP）にまとめます。片方の Nexus が止まっても、もう片方で通信が続きます
- 2 台は `vpc domain 10`（同じ番号）にし、ピアリンク（2 台をつなぐ port-channel。`vpc peer-link`）とキープアライブ（mgmt0 どうしの、生きているかの確認。`peer-keepalive destination … source … vrf management`）でつながります
- 相手への port-channel には、2 台で同じ番号の `vpc 11` を入れます。2 台の設定（モード・ネイティブ VLAN・MTU・LACP の種類など）がそろっていないと、整合チェック（consistency check）で止まります。許可した VLAN がちがうときは、両方で許可した VLAN だけが動きます
- 役割は primary と secondary（`role priority` の小さいほうが primary）。ピアリンクが落ちてキープアライブが生きていると、secondary が vPC を止めます（両方が勝手に動いてループや二重になるのを防ぐ）
- 確かめるのは `show vpc brief`（Peer status・keep-alive・vPC status）と `show port-channel summary`

### VXLAN EVPN（ルーティングの上に L2 を伸ばす）

- スパインとリーフは、ルーティング（OSPF）だけでつなぎます。これをアンダーレイと呼びます。L2（VLAN）は、VXLAN でリーフのあいだを運びます（オーバーレイ）
- リーフの VXLAN の出入り口を VTEP と呼び、`interface nve1` で作ります。VTEP のアドレスは loopback1（`source-interface loopback1`）。ほかのリーフから届くように、loopback1 も OSPF に入れます
- VLAN は VNI（VXLAN の番号）に対応させます（`vlan 10` → `vn-segment 10010`）。同じ VNI のリーフどうしで、同じ L2 になります。L2 をつなぐ VNI を L2VNI と呼びます
- どのリーフに、どの MAC・IP があるかは、BGP EVPN で教えあいます。このお題では、リーフはスパイン（ルートリフレクター）とだけ BGP をつなぎます（`address-family l2vpn evpn`、`send-community extended` で route-target を送る）
- 経路を取りこむかは route-target で決まります。`route-target import auto`・`export auto` は「AS 番号:VNI」（65000:10010）になるので、同じ VNI どうしで取りこみます
- ちがうサブネットのあいだは、VRF ごとの L3VNI で運びます（`vrf context TENANT-A` → `vni 50000`、VLAN 500 → `vn-segment 50000`、SVI Vlan500 に `ip forward`、nve1 に `member vni 50000 associate-vrf`）。ホストの経路（/32）が、VRF の経路表に入ります
- ゲートウェイは、すべてのリーフで同じアドレス・同じ MAC のエニーキャスト ゲートウェイにします（`fabric forwarding anycast-gateway-mac 2020.0000.00aa`、SVI に `fabric forwarding mode anycast-gateway`）。サーバーは、つながったリーフをゲートウェイにします
- vPC のペアは、loopback1 に同じ secondary のアドレス（VIP、10.0.1.112）を付けて、ほかのリーフから 1 つの VTEP に見せます
- 確かめるのは `show nve peers`（相手の VTEP）・`show nve vni`・`show bgp l2vpn evpn summary`・`show l2route evpn mac all`・`show ip route vrf TENANT-A`

> 実機とのちがい（このシミュレーターでは簡単にしています）：ホストは、通信しなくても学習済みとあつかいます。BUM（ブロードキャストなど）はイングレス レプリケーション（BGP）だけで、マルチキャストのアンダーレイは作っていません。タイプ 5（プレフィックスの経路）と ARP 抑制は作っていません。スパインは 1 台にしています（実機は 2 台以上）。vPC の VTEP で実機に要るバックアップの経路（`system nve infra-vlans` とピアリンク越しの SVI）は、このお題では入れません。アドレスやパスワードは、ラボ用の値です。

## お題 253 Nexus の vPC と VXLAN EVPN でサーバーのネットワークをつくる

みなと商事のデータセンターに、Cisco Nexus 9000 を 4 台置きました。スパインの SPINE1（N9K-C9336C-FX2）と、リーフの LEAF1・LEAF2・LEAF3（N9K-C93180YC-FX）です。キッティングで、アンダーレイ（アップリンクの /31・loopback0 と loopback1・OSPF UNDERLAY）と、SPINE1 の BGP（AS 65000、EVPN のルートリフレクター）まで入れてあります。LEAF1 と LEAF2 を vPC のペアにして、サーバー用のスイッチ ACC1（Catalyst。設定済み）をつなぎ、3 台のリーフに VXLAN EVPN を入れて、サーバーをつなぎます。

### 機器と配線

| 機器 | ポート | つながる先 | アドレス |
| --- | --- | --- | --- |
| SPINE1 | Eth1/1・1/2・1/3 | LEAF1・LEAF2・LEAF3 の Eth1/49 | 10.1.1.0/31・10.1.1.2/31・10.1.1.4/31、loopback0 10.0.0.1 |
| LEAF1 | Eth1/49 | SPINE1 | 10.1.1.1/31、loopback0 10.0.0.11、loopback1 10.0.1.11（VIP 10.0.1.112） |
| LEAF1 | Eth1/53・1/54 | LEAF2 の Eth1/53・1/54（ピアリンク） | — |
| LEAF1 | mgmt0 | LEAF2 の mgmt0（キープアライブ） | 172.16.0.1/30（vrf management） |
| LEAF1 | Eth1/1 | ACC1 Gi1/0/1 | — |
| LEAF2 | Eth1/49・1/53・1/54・mgmt0・Eth1/1 | SPINE1・LEAF1・ACC1 Gi1/0/2 | 10.1.1.3/31、loopback0 10.0.0.12、loopback1 10.0.1.12（VIP 10.0.1.112）、mgmt0 172.16.0.2/30 |
| LEAF3 | Eth1/49 | SPINE1 | 10.1.1.5/31、loopback0 10.0.0.13、loopback1 10.0.1.13 |
| LEAF3 | Eth1/1・1/2 | SRV2・SRV3 | — |
| ACC1（Catalyst） | Gi1/0/1・1/0/2 → Po1、Gi1/0/3、Gi1/0/4 | LEAF1・LEAF2（vPC 11）、SRV1、SRV4 | — |

| VLAN | VNI | サブネット | ゲートウェイ | サーバー |
| --- | --- | --- | --- | --- |
| 10 SERVER-A | 10010（L2VNI） | 192.168.10.0/24 | 192.168.10.1（エニーキャスト、LEAF1・2・3） | SRV1 192.168.10.11（ACC1）、SRV2 192.168.10.12（LEAF3） |
| 20 SERVER-B | 10020（L2VNI） | 192.168.20.0/24 | 192.168.20.1（エニーキャスト、LEAF3） | SRV3 192.168.20.13（LEAF3）、SRV4 192.168.20.14（ACC1。変更課題で使う） |
| 500 L3VNI-TENANT-A | 50000（L3VNI、VRF TENANT-A） | — | — | — |

ログインは admin／Minato#Adm1n（ACC1 は enable のパスワード Minato#En4ble）。エニーキャスト ゲートウェイの MAC は 2020.0000.00aa。

### 要件

- LEAF1 と LEAF2：`feature lacp`・`feature vpc`、`vpc domain 10`（`peer-switch`、`role priority` は LEAF1 10・LEAF2 20、`peer-keepalive` は mgmt0 どうし、`peer-gateway`）
- LEAF1 と LEAF2：Eth1/53-54 を `port-channel1`（LACP、トランク、VLAN 10・500）にして `vpc peer-link`。Eth1/1 を `port-channel11`（LACP、トランク、VLAN 10）にして `vpc 11`
- 3 台のリーフ：`feature bgp`・`interface-vlan`・`vn-segment-vlan-based`・`nv overlay`・`fabric forwarding`、`nv overlay evpn`、`fabric forwarding anycast-gateway-mac 2020.0000.00aa`
- 3 台のリーフ：VLAN 10 → VNI 10010、VLAN 500 → VNI 50000（LEAF3 は VLAN 20 → VNI 10020 も）。`vrf context TENANT-A`（`vni 50000`・`rd auto`・`route-target both auto` と `both auto evpn`）
- 3 台のリーフ：SVI（Vlan10・LEAF3 は Vlan20）を VRF TENANT-A に入れ、エニーキャスト ゲートウェイにする。Vlan500 は VRF TENANT-A で `ip forward`
- 3 台のリーフ：`interface nve1`（`host-reachability protocol bgp`・`source-interface loopback1`・L2VNI は `ingress-replication protocol bgp`・`member vni 50000 associate-vrf`）、`evpn` で L2VNI ごとに `rd auto` と `route-target import auto`・`export auto`
- 3 台のリーフ：`router bgp 65000`（SPINE1 10.0.0.1 と、loopback0 から。`address-family l2vpn evpn` で `send-community` と `send-community extended`）、`vrf TENANT-A` で `advertise l2vpn evpn`
- LEAF1 と LEAF2：loopback1 に VIP 10.0.1.112/32 を secondary で付ける
- SRV1 ⇔ SRV2（同じサブネット、L2VNI）、SRV1 ⇔ SRV3（ちがうサブネット、L3VNI）、SRV2 ⇔ SRV3 が届く。LEAF1 を止めても、SRV1 が SRV2・SRV3 に届く
- 3 台のリーフで、設定を保存する

### 進める順番

1. いまを見る：LEAF1 で `show ip route`（OSPF で、ほかのリーフの loopback が見える）・`show ip ospf neighbors`、SRV1 から SRV2 に届かないこと
2. LEAF1・LEAF2 に vPC を入れる（feature → vpc domain → ピアリンク → vpc 11）。`show vpc brief` で Peer status・keep-alive・vPC 11 が up、ACC1 の `show etherchannel summary` で 2 本とも P
3. 3 台に VXLAN EVPN を入れる（feature → VLAN と VNI → VRF → SVI → nve1 → evpn → BGP）。LEAF1・LEAF2 は loopback1 に VIP
4. 確かめる：`show bgp l2vpn evpn summary`（SPINE1 と Established）・`show nve peers`・`show nve vni`・`show l2route evpn mac all`・`show ip route vrf TENANT-A`
5. サーバーどうしの ping。LEAF1 の Eth1/1 を止めて（または LEAF1 を止めて）、SRV1 が届くこと。戻す
6. 3 台で `copy running-config startup-config`

### つまずきやすい点

- feature を入れる前のコマンドは使えません。エラーが出たら、まず feature を見ます（`show running-config | include feature`）
- 工場出荷のポートはレイヤー 3 で、止まっています。L2 のポートは `switchport` と `no shutdown`、SVI と nve1 も `no shutdown` を忘れずに
- vPC 11 は、2 台の port-channel11 の設定（トランク・許可する VLAN など）をそろえます。片方だけ VLAN を足すと、その VLAN は動きません（`show vpc brief` の Active vlans）
- ピアリンクにも、VXLAN の VLAN（10・500 など）を通します
- loopback1 を OSPF に入れないと、ほかのリーフから VTEP に届かず、BGP の経路が使われません
- BGP で `send-community extended` がないと、route-target が付かず、ほかのリーフが経路を取りこみません（BGP は Established のまま）
- VLAN と VNI の対応（vn-segment）・nve1 の member vni・evpn の vni は、3 か所で同じ番号にします
- LEAF1・LEAF2 の VIP（loopback1 の secondary）は、2 台で同じアドレスにします
- 実機の vPC の VTEP では、片方のアップリンクが切れたときのために、ピアリンク越しのアンダーレイ（`system nve infra-vlans` とバックアップの SVI）も入れます（このお題では入れません）

### 考えてみよう

答えは「解答例」タブにあります。

1. vPC でキープアライブだけが落ちても、通信が止まらないのはなぜでしょう。キープアライブが落ちたまま、ピアリンクも落ちると何が起きるでしょう
2. SRV1（VLAN 10）から SRV3（VLAN 20）への ping は、どのリーフで、どの VNI を通るでしょう。行きと帰りでちがうことがありますか
3. LEAF3 から見ると、LEAF1 と LEAF2 は 1 つの VTEP（10.0.1.112）に見えます。VIP を使わないと、何が困るでしょう
4. VXLAN EVPN で、L2 をリーフのあいだに伸ばせるのに、なぜサブネットのあいだのルーティング（L3VNI）も使うのでしょう

### 変更課題

アプリの追加で、ACC1 につないだ SRV4（192.168.20.14、VLAN 20）を、LEAF3 の SRV3 と同じサブネットで使うことになりました。VLAN 20（VNI 10020）を LEAF1・LEAF2 にも作り、vPC 11 とピアリンクに VLAN 20 を通し、ACC1 の Po1 にも VLAN 20 を通します。

- LEAF1・LEAF2：vlan 20（vn-segment 10020）・SVI Vlan20（エニーキャスト）・nve1 の member vni 10020・evpn の vni 10020 l2、port-channel1 と port-channel11 に `switchport trunk allowed vlan add 20`
- ACC1：Port-channel1 に `switchport trunk allowed vlan add 20`
- SRV4 から SRV3（同じサブネット）と SRV1 に届くこと。LEAF1 だけ入れたところで `show vpc brief` を見て、Active vlans がどうなるかも確かめる

### 確かめる項目

確かめる項目は「試験項目一覧\_Nexus.xlsx」のお題 253 のシートにあります。

## お題 254 障害対応 Nexus

お題 253 を終えたデータセンターで、5 つの障害の申告がありました。どれも、お題 253 の完成形（254-5 以外は変更課題まで終えた形）に、障害を 1 つ入れてあります。申告を読み、原因を見つけて直し、報告します。

Nexus では `show vpc brief`（vPC）・`show port-channel summary`（LACP）・`show nve peers`（VTEP の相手）・`show nve vni`（VNI）・`show bgp l2vpn evpn summary`（BGP）・`show l2route evpn mac all`（EVPN の MAC）・`show ip route vrf TENANT-A`（VRF の経路）が大きな手がかりになります。設定は `show running-config` と、その一部（`show running-config interface nve1`・`show running-config bgp`・`| section vlan`）で見ます。ACC1（Catalyst）は `show etherchannel summary` です。

### 254-1 LEAF1 を止めたら、ACC1 のサーバーが全部止まった

> データセンターの運用から：「昨夜、LEAF1 のソフトウェアの更新で LEAF1 を止めたら、ACC1 につないだサーバー（SRV1 など）がすべて通信できなくなった。LEAF1 が戻ったら元に戻った。vPC で 2 本つないでいるので、片方を止めても大丈夫なはず。次の保守（来週）までに原因を見つけて直してほしい」

ヒント：LEAF2 の `show vpc brief` で vPC 11 の状態を、`show port-channel summary` でメンバーの状態を見ます。LEAF2 側だけでなく、ACC1 側の port-channel も見ます。

### 254-2 同じサブネットのサーバーどうしが届かない（ちがうサブネットは届く）

> アプリの担当から：「LEAF3 につないだ SRV2（192.168.10.12）から、同じサブネットの SRV1（192.168.10.11）に届かない。SRV3（192.168.20.13）から SRV1 には届く」。前任者のメモ：「LEAF3 の VXLAN の設定は、LEAF1 の設定を写して入れた」

ヒント：LEAF3 の `show nve vni` と、LEAF1 の `show nve vni` を比べます。

### 254-3 LEAF3 のサーバーだけ、ほかのリーフのサーバーと通信できない

> アプリの担当から：「LEAF3 の SRV2・SRV3 が、SRV1 と通信できない。LEAF3 の中（SRV2 と SRV3）は届く。BGP は Established になっている」。前任者のメモ：「LEAF3 の BGP の設定を作り直した」

ヒント：LEAF3 の `show nve peers` と、LEAF1 の `show nve peers` を比べます。BGP が Established なのに、片方からしか相手が見えないのは、経路は届いているのに取りこまれていないときです。

### 254-4 LEAF3 の VTEP が、ほかのリーフから見えない

> ネットワークの監視から：「LEAF1 の show nve peers に、LEAF3（10.0.1.13）が出てこない。SRV2・SRV3 から SRV1 に届かない。BGP のセッションはすべて Established」。前任者のメモ：「LEAF3 のループバックを作り直した」

ヒント：LEAF1 から、LEAF3 の VTEP のアドレス（10.0.1.13）への経路があるかを `show ip route 10.0.1.13` で見ます。

### 254-5 LEAF3 のサーバーに、ほかのサブネットから届かない（同じサブネットは届く）

> アプリの担当から：「SRV1（192.168.10.11）から SRV3（192.168.20.13）に届かない。SRV1 から SRV2（同じ 192.168.10.0/24）には届く。LEAF3 の中では、SRV2 から SRV3 に届く」

ヒント：LEAF1 の `show ip route vrf TENANT-A` に、SRV3 の経路（/32）があるかを見ます。LEAF3 の `show nve vni` に、L3VNI があるかも見ます。

### 直したあとの確認

申告ごとの確認（5 つの申告の確認の手順と期待する結果）は「試験項目一覧\_Nexus.xlsx」のお題 254 のシートにあります。どの障害でも、最後にサーバーどうしの ping（SRV1 ⇔ SRV2・SRV1 ⇔ SRV3）と、直したリーフの `copy running-config startup-config` をします。
