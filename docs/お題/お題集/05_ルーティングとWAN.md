# ルーティングと WAN

ルーティング（OSPF・EIGRP・BGP・再配布と経路フィルター・IPv6・マルチキャスト・MPLS と L3VPN）と、拠点間の WAN・VPN・QoSのお題です。構築のお題 23〜34、障害対応のお題 35〜49。

確かめる項目は、このタブには書かず「試験項目一覧\_ルーティングとWAN.xlsx」（Excel、お題ごとのシート）にまとめています。正常系 89・セキュリティ 13・故障試験 37・直したあとの確認 166、合わせて 305 件。結果・実施日・実施者を書き込めます。

進め方・アドレス設計・共通の値・障害対応の進め方と報告書のひな形は はじめに タブ、設定の答えは 解答例 タブにあります。

構築のお題（23〜34）の最後に、「考えてみよう」（なぜその設定・その順番にするのか）と「変更課題」（要件が変わったときに自分で設定を直す）があります。答えは解答例タブの各お題の最後です。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 23 拠点間 WAN | 閉域網＋インターネット VPN の二重化、BGP の経路制御、IPsec | ルーター 4・インターネット | ★★★ | 3〜4 時間 |
| 24 多拠点 VPN | DMVPN フェーズ 3 のデュアルハブ・デュアルクラウド、EIGRP、IKEv2 | ルーター 5・L3 スイッチ・インターネット | ★★★ | 3〜4 時間 |
| 25 拠点をつなぐ L3 | OSPF マルチエリアと totally NSSA・経路集約、EIGRP との相互再配布とタグ、VRRP、IP SLA と track、PBR | L3 スイッチ 3・ルーター 8 | ★★★ | 3〜4 時間 |
| 26 2 回線の拠点 VPN | 本線・予備の ISP と IPsec（IKEv2）トンネル 2 本、IP SLA と track の切り替え、DPD、再配布で戻りも切り替え | ルーター 6・L3 スイッチ 1・L2 スイッチ 1 | ★★★ | 3 時間 |
| 27 OSPF と EIGRP の統合 | OSPF のエリア 0 と totally stubby エリア、EIGRP（MD5・スタブ・集約）、タグを使った相互再配布 | L3 スイッチ 1・ルーター 5 | ★★★ | 3 時間 |
| 28 BGP マルチホーム | ISP 2 社との eBGP（MD5・タイマー・maximum-prefix）と iBGP、経路フィルター・ローカルプリファレンス・AS パスのプリペンド、トランジットの防止 | L3 スイッチ 1・ルーター 5（うち ISP 側 3） | ★★★★ | 3〜4 時間 |
| 29 本社と横浜の IPv6 対応 | デュアルスタック、SLAAC とステートレス・ステートフルの DHCPv6、OSPFv3、MP-BGP（/48 の広告と ::/0）、RA ガード、IPv6 の ACL | L3 スイッチ 1・L2 スイッチ 1・ルーター 4（うち ISP・試験用 2）・サーバー 2 | ★★★ | 3 時間 |
| 30 朝礼の配信とカメラの映像 | PIM スパースモード、静的 RP、IGMP の参加と制限、RPF と回線の切り替え、SPT | L3 スイッチ 1・L2 スイッチ 2・ルーター 2・サーバー 3 | ★★★ | 2〜3 時間 |
| 31 MPLS コア | LDP と BGP フリーコア、ルートリフレクター 2 台（cluster-id）、OSPF の仮想リンク、EIGRP の名前付きモードと再配布、TTL の伝播 | ルーター 9・L3 スイッチ 2 | ★★★★ | 4 時間 |
| 32 広島営業所の WAN の QoS | 分類とマーキング（ACL と DSCP）・信頼境界、LLQ と CBWFQ、親子のポリシーでシェーピング、ポリシング、iperf3 で帯域と混雑時の品質を測る | ルーター 3（うちキャリア 1）・L3 スイッチ 1・L2 スイッチ 1・Linux 4・PC 3 | ★★★ | 3 時間 |
| 33 グループ共通網の MPLS L3VPN | VRF と RD・RT、VPNv4 とルートリフレクター、PE-CE の eBGP と as-override・静的ルート、共通サービスへの経路漏らし、ラベル 2 段の転送、管理用 VRF（NTP・syslog・SSH の vrf-also） | ルーター 8（P 1・PE 3・CE 4）・L2 スイッチ 1・Linux 2・PC 5 | ★★★★ | 3〜4 時間 |
| 34 経路の出し入れを設計どおりに絞る | prefix-list（ge・le と暗黙の deny）、OSPF の area filter-list と distribute-list in、再配布の route-map とタグ、EIGRP の distribute-list と offset-list、BGP のネイバーごとの prefix-list と distribute-list | L3 スイッチ 1・ルーター 4・Linux 3・PC 4 | ★★★★ | 3 時間 |
| 35 障害対応 拠点間 WAN | 問い合わせ 4 件：BGP（管理停止・update-source・経路選択）、IKEv2 の事前共有キー、再配布のループ | お題 23 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 36 障害対応 切り替わらない ② | 問い合わせ 6 件：DPD のない IPsec、予備トンネルの事前共有キー、経路に付いていない track、予備トンネルが本線を通る、DMVPN の片側のクラウド、残った静的ルート | お題 23・24・26 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 37 障害対応 OSPF と EIGRP | 問い合わせ 6 件：/24 を並べた prefix-list、ルーター ID の重複、MTU の不一致、K 値の不一致、ハブのスタブ、認証キーの更新 | お題 27 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 38 障害対応 BGP | 問い合わせ 6 件：Null0 の静的ルート、route-map の向き、ポリシー変更後の soft clear、maximum-prefix で止まったセッション、MD5 のパスワード、他社の経路の広告（トランジット） | お題 28 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 39 障害対応 IPv6 | 問い合わせ 6 件：勝手な RA と RA ガード、DHCPv6 リレーの宛先、IPv6 の BGP の activate、established のない IPv6 の ACL、OSPFv3 のエリアの不一致、DNS を止めたサーバーの ACL | お題 29 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 40 障害対応 マルチキャスト | 問い合わせ 6 件：RP の指定漏れ、予備回線の PIM、送信元の VLAN の PIM、IGMP の ACL、ip multicast-routing、RP のループバックの広告 | お題 30 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 41 障害対応 ACL と NAT | 問い合わせ 6 件：deny の後ろに足した行、マスクとワイルドカード、ACL の向き、NAT の対象、ip nat inside の付け忘れ、NAT の前後のアドレス | お題 10・29・58 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 42 障害対応 established と DNS | 問い合わせ 6 件：established と DNS の返事、established と ICMP、DHCP で配る DNS サーバー、DNS のレコード、DNS サフィックス、社内向けの DNS（スプリット DNS） | お題 5・6・29・58 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 43 障害対応 MTU・MSS と NHRP | 問い合わせ 6 件：トンネルの MTU と adjust-mss、PPPoE の MTU と MSS、Packet Too Big を止める ACL、NHRP の unique、NHS の multicast、NHRP の redirect | お題 24・29 の構成（障害入り） | ★★★★ | 2〜3 時間 |
| 44 障害対応 distribute-list | 問い合わせ 6 件：deny だけの prefix-list、広すぎるワイルドカード、付け先のない distribute-list、le のない prefix-list、BGP の distribute-list と集約、OSPF の in のフィルターとループ | お題 23〜25・27 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 45 障害対応 再配布 | 問い合わせ 6 件：シードメトリックの付け忘れ、静的ルートの再配布とデフォルト、E1 と E2、iBGP の経路の再配布（redistribute-internal）、match のない deny、match internal | お題 25〜27・31 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 46 障害対応 IPsec の切り替えタイマー | 問い合わせ 6 件：IP SLA の frequency、track の delay の向き、DPD の間隔と戻りの経路、監視先の経路の固定、EIGRP の hold time（ハブの値）、hello と hold を入れる側 | お題 24・26 の構成（障害入り、タイマーは実時間） | ★★★★ | 2〜3 時間 |
| 47 障害対応 QoS のスループットと方式 | 問い合わせ 6 件：親のシェーパーのない子のポリシー、shape の単位、本社側の整形、ポリシングの bc、優先キューに入れた Web 会議、速度と duplex の不一致 | お題 32 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 48 障害対応 VRF と MPLS L3VPN | 問い合わせ 6 件：as-override の抜け、import の RT の書き間違い、片方向だけの経路漏らし、RR の send-community、LDP の抜け（経路はあるのに届かない）、管理用 VRF のない NTP・syslog | お題 33 の構成（障害入り） | ★★★★ | 2〜3 時間 |
| 49 障害対応 経路の出し入れ | 問い合わせ 6 件：prefix-list の最後の permit の消し忘れ、ge・le の範囲の書き間違い、offset-list を入れるインターフェース、BGP の distribute-list の ACL、le のない prefix-list、OSPF の distribute-list out | お題 34 の構成（障害入り） | ★★★★ | 2〜3 時間 |

## お題 23 拠点間 WAN（閉域網とインターネット VPN の二重化）

東京本社と大阪支店を、キャリアの閉域網（IP-VPN）を本線、インターネット VPN を予備線としてつなぎます。本線が切れたら自動で予備線に切り替わって戻れば本線に戻ること、インターネット側からはルーターに一切触れないことがゴールです。

*Diagram: 通常は閉域網、切れたらインターネット VPN に自動で切り替わる (お題 23 の構成 · 本線と予備の 2 経路)*

太線＝本線（閉域網）、点線＝予備（インターネット VPN）\
東京本社（AS 65001）\
大阪支店（AS 65002）\
HQ-CORE · 10.1.10.0/24\
HQ-WAN1 · 閉域網\
HQ-WAN2 · インターネット\
iBGP\
CARRIER-PE · 閉域網・AS 64512\
INTERNET · ISP-A・ISP-B\
OSA-RT1 · 回線 2 本\
OSA-SW1・OSA-PC1 · 10.2.10.0/24\
本線：閉域網の eBGP\
予備：IPsec VPN（IKEv2）の eBGP\
VPN 側は LocPrf 50

### 機器と配線

機器：HQ-CORE（L3 スイッチ）、HQ-WAN1・HQ-WAN2・OSA-RT1・CARRIER-PE・EXT（ルーター）、INTERNET（インターネット）、OSA-SW1（L2 スイッチ）、HQ-PC1・OSA-PC1（PC）。INTERNET はつないだ機器の /30 の反対側アドレス（203.0.113.1 など）を自動で持ちます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-CORE | Gi1/0/1 | HQ-WAN1 | Gi0/0 |
| 2 | HQ-CORE | Gi1/0/2 | HQ-WAN2 | Gi0/0 |
| 3 | HQ-CORE | Gi1/0/8 | HQ-PC1 | Ethernet0 |
| 4 | HQ-WAN1 | Gi0/1 | CARRIER-PE | Gi0/0 |
| 5 | CARRIER-PE | Gi0/1 | OSA-RT1 | Gi0/1 |
| 6 | HQ-WAN2 | Gi0/1 | INTERNET | port1 |
| 7 | OSA-RT1 | Gi0/2 | INTERNET | port2 |
| 8 | EXT | Gi0/0 | INTERNET | port3 |
| 9 | OSA-RT1 | Gi0/0 | OSA-SW1 | Gi0/1 |
| 10 | OSA-SW1 | Fa0/1 | OSA-PC1 | Ethernet0 |

### 要件

冗長化と経路制御

1. 本線は閉域網（キャリアと BGP）。予備はインターネット上の IPsec VPN（IKEv2、トンネルインターフェース）で、その上でも BGP を張る
2. 通常時は往復とも閉域網を通り、閉域網側が切れたら VPN に切り替わる。復旧したら閉域網に戻る
3. 本社は HQ-WAN1（閉域網）と HQ-WAN2（VPN）の 2 台構成。どちらかの電源が落ちても通信できる
4. 本社内は OSPF。WAN ルーター 2 台は iBGP（ループバック同士）でつなぎ、BGP の経路を OSPF に再配布する
5. どちらを通るかは BGP の local-preference で決める（VPN から受けた経路を 50 に下げる）

セキュリティ

1. 経路フィルター：各拠点は自分の集約経路（本社 10.1.0.0/16、大阪 10.2.0.0/16）だけを広報し、相手の集約経路だけを受け取る（経路の漏れと誤った広報を防ぐ）
2. IPsec は IKEv2、AES-CBC-256・SHA-256・DH グループ 14、事前共有鍵
3. インターネット側のインターフェースに ACL を入れ、VPN の相手からの IKE（UDP 500・4500）と ESP 以外はすべて捨てる（ping・telnet も通さない）
4. インターネットへの既定ルートは置かず、VPN の相手アドレスへのホストルートだけにする（社内の通信が暗号化されずに外へ出ない）
5. ログインは「共通の値」のとおり

### パラメータシート

| 機器 | インターフェース | IP アドレス | 用途 |
| --- | --- | --- | --- |
| HQ-CORE | Loopback0 | 10.0.255.10/32 |  |
| HQ-CORE | Gi1/0/1・Gi1/0/2（ルーテッド） | 10.0.2.2/30・10.0.2.6/30 | HQ-WAN1・HQ-WAN2 向け |
| HQ-CORE | Vlan10（Gi1/0/8 は VLAN 10 のアクセス） | 10.1.10.1/24 | 本社 LAN |
| HQ-WAN1 | Loopback0 | 10.0.255.21/32 |  |
| HQ-WAN1 | Gi0/0 / Gi0/1 | 10.0.2.1/30 / 10.0.2.18/30 | 本社内 / 閉域網 |
| HQ-WAN2 | Loopback0 | 10.0.255.22/32 |  |
| HQ-WAN2 | Gi0/0 / Gi0/1 | 10.0.2.5/30 / 203.0.113.2/30 | 本社内 / インターネット（ISP 側 .1） |
| HQ-WAN2 | Tunnel0 | 10.0.2.41/30 | VPN |
| OSA-RT1 | Gi0/0 / Gi0/1 / Gi0/2 | 10.2.10.1/24 / 10.0.2.22/30 / 198.51.100.2/30 | 支店 LAN / 閉域網 / インターネット（ISP 側 .1） |
| OSA-RT1 | Tunnel0 | 10.0.2.42/30 | VPN |
| HQ-PC1 ・ OSA-PC1 | Ethernet0 | 10.1.10.10/24 ・ 10.2.10.10/24（GW はそれぞれ .1） |  |

| 項目 | 値 |
| --- | --- |
| BGP の AS | 本社 65001、大阪 65002、キャリア 64512 |
| BGP ネイバー | HQ-WAN1 ↔ CARRIER-PE（10.0.2.17）、OSA-RT1 ↔ CARRIER-PE（10.0.2.21）、HQ-WAN2 ↔ OSA-RT1（トンネル 10.0.2.41 ↔ .42）、HQ-WAN1 ↔ HQ-WAN2（iBGP、Loopback0 同士、next-hop-self） |
| router-id | 各機器の Loopback0。OSA-RT1 は 10.0.255.31 |
| 広報する経路 | 本社 2 台は network 10.1.0.0 mask 255.255.0.0、大阪は 10.2.0.0 mask 255.255.0.0。どちらも Null0 への静的ルートで RIB に載せる |
| プレフィックスリスト | PL-HQ：10.1.0.0/16、PL-OSA：10.2.0.0/16 |
| ルートマップ | 外向き（RM-HQ-OUT・RM-OSA-OUT）：自拠点のリストだけ許可。内向き：閉域網からは相手拠点のリストだけ（RM-CARRIER-IN）、VPN からは相手拠点のリストだけで local-preference 50（RM-TUN-IN） |
| OSPF への再配布 | redistribute bgp 65001 subnets。BGP に bgp redistribute-internal（iBGP で受けた経路も再配布の対象にする）。HQ-WAN1 は metric 100、HQ-WAN2 は metric 200 |
| OSPF | プロセス 1、エリア 0、MD5 認証、リンクは point-to-point、passive-interface default |
| IKEv2 | proposal IKEV2-PROP（aes-cbc-256・sha256・group 14）、policy IKEV2-POL、keyring IKEV2-KEYS（事前共有鍵 Minato#Vpn2026）、profile IKEV2-PROF（相手のアドレスで照合、local・remote とも pre-share） |
| IPsec | transform-set TS-AES256（esp-aes 256 esp-sha256-hmac、mode tunnel）、ipsec profile IPSEC-PROF |
| トンネル | tunnel mode ipsec ipv4、source はインターネット側のインターフェース、ip mtu 1400、ip tcp adjust-mss 1360 |
| インターネット側 ACL | ACL-INET-IN（in）：相手の公開アドレスから自分宛ての UDP 500・4500 と ESP だけ許可し、残りは deny |
| 静的ルート | HQ-WAN2：198.51.100.2/32 → 203.0.113.1、OSA-RT1：203.0.113.2/32 → 198.51.100.1 |
| OSA-SW1 | 初期状態のまま（VLAN 1）でよい |

### キャリアと外部の設定（そのまま投入）

CARRIER-PE は通信事業者側、EXT はインターネット上の第三者です。この 2 台は次の設定を configure terminal で貼り付けます。

```
hostname CARRIER-PE
interface GigabitEthernet0/0
 ip address 10.0.2.17 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 ip address 10.0.2.21 255.255.255.252
 no shutdown
router bgp 64512
 bgp router-id 10.0.2.17
 neighbor 10.0.2.18 remote-as 65001
 neighbor 10.0.2.22 remote-as 65002
```

```
hostname EXT
interface GigabitEthernet0/0
 ip address 192.0.2.2 255.255.255.252
 no shutdown
ip route 0.0.0.0 0.0.0.0 192.0.2.1
```

### つまずきやすい点

- 内向きのルートマップは、BGP がつながったあとに付けても受信済みの経路には効かない。設定したら特権モードで clear ip bgp \* soft
- 集約経路を network で広報するには、その経路が RIB にある必要がある（Null0 への静的ルート）
- ACL を先に入れたら、UDP 500・4500 と ESP が許可されているか確かめる。IKE が通らないとトンネルは上がらない
- iBGP のネイバーは Loopback0 同士なので、先に OSPF でループバックへ届くようにしておく

### 考えてみよう

答えは「解答例」タブのお題 23 の最後にあります。

1. 各拠点が広報する経路を、細かい /24 ではなく集約経路（10.1.0.0/16 など）にし、Null0 への静的ルートで RIB に載せるのはなぜですか。
2. 本線と予備を AS パスの長さではなく local-preference（VPN から受けた経路を 50）で決めるのはなぜですか。どの機器の、どの向きの通信に効きますか。
3. インターネットへの既定ルートを置かず、VPN の相手アドレスへのホストルートだけにするのはなぜですか。

### 変更課題

本社に別館ができ、新しいネットワーク 10.11.0.0/16 を使うことになりました。大阪から別館に届くようにしてください。別館の機器はまだないので、HQ-CORE の Loopback11（10.11.0.1/24）を別館の代わりにします。

- 確かめ方：OSA-PC1 から 10.11.0.1 に ping が通る。OSA-RT1 の show ip bgp で 10.11.0.0/16 が閉域網（best）と VPN（local-preference 50）の 2 本で見える
- ヒント：本社の 2 台は「Null0 の静的ルート・network・プレフィックスリスト」の 3 つ。大阪の OSA-RT1 も受け取る側のプレフィックスリストを直さないと、届いた経路を捨てます。直したら clear ip bgp \* soft

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 23」シートにあります。

## お題 24 多拠点 VPN（DMVPN のデュアルハブ・デュアルクラウド）

大阪・名古屋・福岡の 3 支店を、インターネット回線だけで本社とつなぎます。支店同士は必要なときだけ直接トンネルを張り（DMVPN フェーズ 3）、ハブが 1 台止まっても全拠点がつながり続けることがゴールです。アドレス設計に名古屋 10.3.0.0/16・福岡 10.4.0.0/16 を足します。

*Diagram: 支店はハブ 2 台に常時登録し、支店同士は直接トンネルでつながる (お題 24 の構成 · ハブ 2 台・支店 3 拠点・クラウド 2 つ)*

実線＝クラウド 1（Tunnel0・本線）、破線＝クラウド 2（Tunnel1・予備）、点線＝支店間の直接トンネル\
東京本社\
INTERNET · IKEv2・IPsec で暗号化 · IKE と ESP だけ通す\
HQ-CORE · 10.1.10.0/24\
HQ-PC1 · 10.1.10.10\
HQ-HUB1 · Tunnel0（本線）\
HQ-HUB2 · Tunnel1（予備）\
OSA-RT1 · 大阪・10.2.10.0/24\
NGY-RT1 · 名古屋・10.3.10.0/24\
FUK-RT1 · 福岡・10.4.10.0/24\
直接トンネル\
（NHRP）

### 機器と配線

機器：HQ-CORE（L3 スイッチ）、HQ-HUB1・HQ-HUB2・OSA-RT1・NGY-RT1・FUK-RT1（ルーター）、HQ-PC1・OSA-PC1・NGY-PC1・FUK-PC1（PC）、INET-SRV（サーバー、インターネット上の第三者）、INTERNET（インターネット）。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-CORE | Gi1/0/1 | HQ-HUB1 | Gi0/0 |
| 2 | HQ-CORE | Gi1/0/2 | HQ-HUB2 | Gi0/0 |
| 3 | HQ-CORE | Gi1/0/8 | HQ-PC1 | Ethernet0 |
| 4 | HQ-HUB1 | Gi0/1 | INTERNET | port1 |
| 5 | HQ-HUB2 | Gi0/1 | INTERNET | port2 |
| 6 | OSA-RT1 | Gi0/1 | INTERNET | port3 |
| 7 | NGY-RT1 | Gi0/1 | INTERNET | port4 |
| 8 | FUK-RT1 | Gi0/1 | INTERNET | port5 |
| 9 | INET-SRV | Ethernet0 | INTERNET | port6 |
| 10 | OSA-RT1 | Gi0/0 | OSA-PC1 | Ethernet0 |
| 11 | NGY-RT1 | Gi0/0 | NGY-PC1 | Ethernet0 |
| 12 | FUK-RT1 | Gi0/0 | FUK-PC1 | Ethernet0 |

### 要件

冗長化

1. ハブは 2 台。HQ-HUB1 がクラウド 1（Tunnel0）、HQ-HUB2 がクラウド 2（Tunnel1）を受け持ち、各支店は両方に常に登録して EIGRP の隣接を 2 本持つ
2. 通常はクラウド 1 を使い、HQ-HUB1 が止まったらクラウド 2 に自動で切り替わる。戻ったらクラウド 1 に戻る（トンネルの delay で優先度を付ける）
3. 支店同士の通信は最初だけハブを経由し、NHRP のリダイレクトとショートカットで支店間の直接トンネルに切り替わる
4. 1 拠点の回線が切れても、ほかの拠点同士の通信は止まらない

セキュリティ

1. トンネルはすべて IPsec で暗号化（IKEv2、AES-256、SHA-256、DH グループ 14、事前共有鍵）
2. NHRP は認証文字列とネットワーク ID、GRE はトンネルキーをクラウドごとに分ける
3. インターネット側のインターフェースは、IKE（UDP 500・4500）と ESP 以外を入出力とも拒否する。インターネットから機器への ping も届かない
4. 支店の PC からインターネットへ直接は出さない
5. 機器へのログインは「共通の値」のとおり

### パラメータシート

| 機器 | インターフェース | IP アドレス |
| --- | --- | --- |
| HQ-CORE | Gi1/0/1 ・ Gi1/0/2（ルーテッドポート） | 10.0.9.2/30 ・ 10.0.9.6/30 |
| HQ-CORE | Vlan10（Gi1/0/8 は VLAN 10 のアクセス） | 10.1.10.1/24 |
| HQ-HUB1 | Gi0/0 ・ Gi0/1 ・ Loopback0 | 10.0.9.1/30 ・ 203.0.113.14/30（ISP 側 .13） ・ 10.0.255.51/32 |
| HQ-HUB2 | Gi0/0 ・ Gi0/1 ・ Loopback0 | 10.0.9.5/30 ・ 198.51.100.14/30（ISP 側 .13） ・ 10.0.255.52/32 |
| OSA-RT1 | Gi0/0 ・ Gi0/1 | 10.2.10.1/24 ・ 203.0.113.22/30（ISP 側 .21） |
| NGY-RT1 | Gi0/0 ・ Gi0/1 | 10.3.10.1/24 ・ 203.0.113.26/30（ISP 側 .25） |
| FUK-RT1 | Gi0/0 ・ Gi0/1 | 10.4.10.1/24 ・ 203.0.113.30/30（ISP 側 .29） |
| トンネル | Tunnel0 ・ Tunnel1 | 10.0.7.0/24 ・ 10.0.8.0/24。ハブ .1、OSA .2、NGY .3、FUK .4（ハブはそれぞれ自分のクラウドだけ） |
| PC | Ethernet0 | 各 LAN の .10、GW は .1（HQ-PC1 は 10.1.10.10） |
| INET-SRV | Ethernet0 | 192.0.2.2/30、GW 192.0.2.1 |

| 項目 | 値 |
| --- | --- |
| クラウド 1 | Tunnel0。NHRP network-id 1・authentication DMVPN1、tunnel key 101、delay 1000。ハブ HQ-HUB1（トンネル 10.0.7.1、NBMA 203.0.113.14） |
| クラウド 2 | Tunnel1。NHRP network-id 2・authentication DMVPN2、tunnel key 102、delay 2000。ハブ HQ-HUB2（トンネル 10.0.8.1、NBMA 198.51.100.14） |
| トンネル共通 | tunnel source Gi0/1、tunnel mode gre multipoint、ip mtu 1400、ip tcp adjust-mss 1360、tunnel protection ipsec profile DMVPN-PROF |
| ハブのトンネル | ip nhrp map multicast dynamic、ip nhrp redirect、no ip split-horizon eigrp 100 |
| 支店のトンネル | ip nhrp nhs ハブのトンネル IP nbma ハブの公開 IP multicast、ip nhrp shortcut |
| EIGRP | AS 100、全 6 台。router-id はハブがループバック、支店が LAN の .1、HQ-CORE は 10.0.255.10。ハブは network 10.0.0.0/8 で Gi0/1 を passive。支店はトンネル 2 つと自 LAN（LAN は passive）。HQ-CORE は 10.0.9.0/29 と 10.1.0.0/16（Vlan10 は passive） |
| IKEv2 | proposal IKEV2-PROP（aes-cbc-256・sha256・group 14）、policy IKEV2-POL。keyring DMVPN-KEYS の peer ANY（address 0.0.0.0 0.0.0.0、pre-shared-key Minato#Dmvpn26）。profile DMVPN-IKEV2（match identity remote address 0.0.0.0、authentication local・remote とも pre-share、keyring local DMVPN-KEYS） |
| IPsec | transform-set TS-DMVPN（esp-aes 256 esp-sha256-hmac、mode transport）、ipsec profile DMVPN-PROF（transform-set と ikev2-profile） |
| インターネット側 ACL | ACL-INET-IN：自分宛ての udp 500・4500 と esp だけ許可して in。ACL-INET-OUT：自分発の udp 500・4500 と esp だけ許可して out。Gi0/1 は no cdp enable |
| 既定ルート | 各ルーターの ISP 側ゲートウェイへ（ハブ・支店とも） |

### つまずきやすい点

- tunnel protection を付けると、インターネットを流れるのは GRE ではなく IKE（UDP 500）と ESP。ACL は GRE ではなくこの 2 つを通す
- 相手が増える DMVPN では、keyring の peer を address 0.0.0.0 0.0.0.0、profile を match identity remote address 0.0.0.0 にして全員に一致させる
- ハブの no ip split-horizon eigrp 100 を忘れると、支店がほかの支店の経路を学べない
- 支店の nhs に multicast を付けないと EIGRP の hello がハブに届かず、隣接が上がらない
- tunnel key・network-id・authentication はクラウドの中でそろえ、クラウド 1 と 2 では分ける

### 考えてみよう

答えは「解答例」タブのお題 24 の最後にあります。

1. ハブを 2 台にしたうえで、クラウド（トンネル）も 2 つに分けるのはなぜですか。1 つのクラウドにハブを 2 台入れる形と比べてください。
2. 本線と予備の優先度を、EIGRP の bandwidth ではなくトンネルの delay で付けるのはなぜですか。
3. ハブで no ip split-horizon eigrp 100 が必要なのはなぜですか。フェーズ 3 では、支店間の最初のパケットはどこを通りますか。

### 変更課題

来週 HQ-HUB1 を保守で止めます。止める前に、本社と支店の間の通信を往復ともクラウド 2（HQ-HUB2）に寄せてください（保守が終わったら元に戻す想定です）。

- 確かめ方：OSA-RT1 の show ip route 10.1.10.0 が Tunnel1（10.0.8.1）経由になり、HQ-CORE の show ip route 10.2.10.0 が HQ-HUB2（10.0.9.5）経由になる。HQ-PC1 から OSA-PC1 への tracert でも HQ-HUB2 を通る
- ヒント：支店の向き（行き）は支店の Tunnel0 の delay、本社の向き（帰り）は HQ-HUB1 の Tunnel0 の delay で決まります。クラウド 2 の delay（2000）より大きくします

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 24」シートにあります。

## お題 25 拠点をつなぐ L3（OSPF マルチエリアと NSSA・EIGRP との再配布・VRRP・IP SLA と PBR）

東京本社と大阪倉庫・工場・取引先・データセンターを L3 でつなぎます。大阪は OSPF の別エリア（totally NSSA）にして経路を最小限にし、EIGRP のままの工場とは再配布でつなぎ、DC へはキャリア 2 社の閉域網を IP SLA で切り替えます。大阪の上りやキャリア A の網内が止まっても業務が続き、各機器の経路表が必要な大きさに収まっていることがゴールです。

*Diagram: 大阪はデフォルトだけ、工場は 1 本にまとめて本社のエリア 0 につなぐ (お題 25 の構成 · エリア 0 の本社と、大阪（NSSA）・工場（EIGRP）・キャリア 2 社の先の DC)*

工場（EIGRP AS 100）\
本社：エリア 0（MD5）\
大阪倉庫：エリア 10（totally NSSA）\
キャリア 2 社の閉域網と DC\
EIGRP ⇄ OSPF、タグで戻さない\
FAC-RTR · FAC-PC・FAC-IOT\
FAC-BR · 再配布して 172.20.0.0/16 に集約\
HQ-CORE · SRV1 10.1.100.10\
ABR-OSK · 10.2.0.0/16 に集約\
EDGE · IP SLA と PBR\
OSK-SW1 · VLAN 110 の Master\
OSK-SW2 · VLAN 120 の Master\
PARTNER · 192.168.200.0/24 · 静的ルートを OSPF へ（N2） · 本社では O E2\
CARRIER-A · 本線・IP SLA で監視\
CARRIER-B · 予備・IoT はこちら\
DC-RTR · DC-SRV 10.10.200.10

ABR-OSK と FAC-BR が経路をまとめる場所です。DC へは平常時 CARRIER-A、IoT 機器だけはいつも CARRIER-B を通ります。

大阪倉庫は大阪支店と同じ 10.2.0.0/16、工場は 172.20.0.0/16（EIGRP）、取引先は 192.168.200.0/24、キャリアの回線は 100.64.0.0/16 を使います。PARTNER・CARRIER-A・CARRIER-B・DC-RTR は社外の機器なので、下の「キャリア・取引先・DC の設定」をそのまま入れます。共通の値は社内の 7 台（HQ-CORE・ABR-OSK・OSK-SW1・OSK-SW2・FAC-BR・FAC-RTR・EDGE）に入れます。

### 機器と配線

機器：HQ-CORE（L3 スイッチ）、SRV1（サーバー）、ABR-OSK（ルーター）、OSK-SW1・OSK-SW2（L3 スイッチ）、OSK-PC1・OSK-PC2（PC）、PARTNER（ルーター）、PARTNER-SRV（サーバー）、FAC-BR・FAC-RTR（ルーター）、FAC-PC（PC）、FAC-IOT（サーバー。IoT 機器の代わり）、EDGE・CARRIER-A・CARRIER-B・DC-RTR（ルーター）、DC-SRV（サーバー）。テンプレート「お題 25 拠点をつなぐ L3（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-CORE | Gi1/0/1 | ABR-OSK | Gi0/0 |
| 2 | HQ-CORE | Gi1/0/2 | FAC-BR | Gi0/0 |
| 3 | HQ-CORE | Gi1/0/3 | EDGE | Gi0/0 |
| 4 | HQ-CORE | Gi1/0/5 | SRV1 | Ethernet0 |
| 5 | ABR-OSK | Gi0/1 ・ Gi0/2 | OSK-SW1 ・ OSK-SW2 | Gi1/0/1 |
| 6 | OSK-SW1 | Gi1/0/3 | OSK-SW2 | Gi1/0/3 |
| 7 | OSK-SW1 ・ OSK-SW2 | Gi1/0/5 | OSK-PC1 ・ OSK-PC2 | Ethernet0 |
| 8 | OSK-SW1 | Gi1/0/6 | PARTNER | Gi0/0 |
| 9 | PARTNER | Gi0/1 | PARTNER-SRV | Ethernet0 |
| 10 | FAC-BR | Gi0/1 | FAC-RTR | Gi0/0 |
| 11 | FAC-RTR | Gi0/1 ・ Gi0/2 | FAC-PC ・ FAC-IOT | Ethernet0 |
| 12 | EDGE | Gi0/1 ・ Gi0/2 | CARRIER-A ・ CARRIER-B | Gi0/0 |
| 13 | CARRIER-A ・ CARRIER-B | Gi0/1 | DC-RTR | Gi0/1 ・ Gi0/2 |
| 14 | DC-RTR | Gi0/0 | DC-SRV | Ethernet0 |

### 要件

経路

1. 本社側（HQ-CORE・ABR-OSK・FAC-BR・EDGE）は OSPF エリア 0、大阪倉庫はエリア 10
2. エリア 10 は totally NSSA。大阪のスイッチには本社と工場の個別の経路を入れず、デフォルトだけを持たせる。取引先の経路は大阪から外部経路（type 7）として入れる
3. 大阪の経路は ABR で 10.2.0.0/16 の 1 本にまとめて本社に出す
4. 工場は EIGRP のまま。FAC-BR で OSPF と双方向に再配布し、工場の経路は 172.20.0.0/16 の 1 本にまとめる。タグを付け、工場から来た経路を工場に戻さない
5. DC へはキャリア 2 社の閉域網。本線は A、予備は B

冗長化

1. 大阪のゲートウェイは VRRP。VLAN 110 は OSK-SW1、VLAN 120 は OSK-SW2 がマスター。上りが切れたらもう 1 台に譲る
2. キャリア A は IP SLA で DC のルーターまで監視し、届かなくなったら（EDGE とキャリアの間の回線が生きていても）B に切り替える
3. 工場の IoT 機器（172.20.20.0/24）の通信は、平常時からキャリア B を通す（PBR）。本線の帯域を業務の端末に空ける

セキュリティ

1. エリア 0 は MD5 で認証する
2. OSPF は使うリンクだけで隣接し（passive-interface default）、EIGRP もユーザーの LAN は passive
3. OSPF に入れる取引先の経路は prefix-list で 192.168.200.0/24 の 1 本だけ

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| HQ-CORE | Lo0 10.0.255.21、Gi1/0/1 10.0.20.1/30（ABR-OSK）、Gi1/0/2 10.0.20.5/30（FAC-BR）、Gi1/0/3 10.0.20.9/30（EDGE）、Vlan100（SERVER）10.1.100.1/24。Gi1/0/1〜3 は no switchport、Gi1/0/5 は VLAN 100 のアクセス |
| ABR-OSK | Lo0 10.0.255.22、Gi0/0 10.0.20.2/30、Gi0/1 10.2.0.1/30（OSK-SW1）、Gi0/2 10.2.0.5/30（OSK-SW2） |
| OSK-SW1 ・ OSK-SW2 | Lo0 10.2.255.1 ・ .2、Gi1/0/1 10.2.0.2 ・ 10.2.0.6（/30、no switchport）、Vlan900（TRANSIT）10.2.254.1 ・ .2（/30）、Vlan110（WORK）10.2.110.2 ・ .3、Vlan120（OFFICE）10.2.120.2 ・ .3。Gi1/0/3 はトランク（allowed 110,120,900、nonegotiate）、Gi1/0/5 はアクセス（SW1 は 110、SW2 は 120） |
| OSK-SW1 の取引先向け | Gi1/0/6 10.2.250.1/30（no switchport）、ip route 192.168.200.0 255.255.255.0 10.2.250.2 |
| FAC-BR | Lo0 10.0.255.23、Gi0/0 10.0.20.6/30、Gi0/1 172.20.0.1/30 |
| FAC-RTR | Gi0/0 172.20.0.2/30、Gi0/1 172.20.10.1/24（FAC-PC）、Gi0/2 172.20.20.1/24（FAC-IOT） |
| EDGE | Lo0 10.0.255.24、Gi0/0 10.0.20.10/30、Gi0/1 100.64.1.2/30（CARRIER-A）、Gi0/2 100.64.2.2/30（CARRIER-B） |
| 端末 | SRV1 10.1.100.10、OSK-PC1 10.2.110.21、OSK-PC2 10.2.120.21、FAC-PC 172.20.10.21、FAC-IOT 172.20.20.21（どれも /24、ゲートウェイは .1） |

| 項目 | 値 |
| --- | --- |
| OSPF（共通） | プロセス 1、router-id ＝ Loopback0、リンクは ip ospf network point-to-point |
| エリア 0 | HQ-CORE：network 10.0.20.0/24・10.0.255.21/32・10.1.100.0/24、passive-interface default で Gi1/0/1〜3 だけ隣接。ABR-OSK・FAC-BR・EDGE：本社側の /30 とループバック（EDGE は passive-interface default で Gi0/0 だけ）。4 台とも area 0 authentication message-digest、エリア 0 のリンクに ip ospf message-digest-key 1 md5 Minato#Ospf1 |
| エリア 10 | ABR-OSK：network 10.2.0.0/29 をエリア 10、area 10 nssa no-summary、area 10 range 10.2.0.0 255.255.0.0。OSK-SW1・2：network 10.2.0.0 0.0.255.255 area 10、area 10 nssa、passive-interface default（Gi1/0/1 と Vlan900 だけ隣接。Vlan900 も point-to-point） |
| 取引先の経路（OSK-SW1） | ip prefix-list PFX-PARTNER seq 5 permit 192.168.200.0/24、route-map STATIC-TO-OSPF permit 10（match ip address prefix-list PFX-PARTNER、set tag 200）、redistribute static subnets route-map STATIC-TO-OSPF |
| VRRP | グループ番号 ＝ VLAN 番号、仮想 IP は各 VLAN の .1。マスター側（SW1 の 110、SW2 の 120）は priority 110。track 1 interface GigabitEthernet1/0/1 line-protocol、両台の両 VLAN に vrrp N track 1 decrement 20。プリエンプトは既定（有効）のまま |
| EIGRP | AS 100。FAC-RTR：network 172.20.0.0 0.0.255.255、Gi0/1・Gi0/2 は passive-interface。FAC-BR：network 172.20.0.0 0.0.0.3 |
| 再配布（FAC-BR） | EIGRP → OSPF：route-map EIGRP-TO-OSPF permit 10（set tag 100）、redistribute eigrp 100 subnets route-map EIGRP-TO-OSPF、summary-address 172.20.0.0 255.255.0.0 tag 100。OSPF → EIGRP：route-map OSPF-TO-EIGRP deny 10（match tag 100）・permit 20（set tag 1）、redistribute ospf 1 metric 100000 100 255 1 1500 route-map OSPF-TO-EIGRP |
| IP SLA と静的ルート（EDGE） | ip sla 1：icmp-echo 10.10.255.1 source-interface GigabitEthernet0/1、frequency 5。ip sla schedule 1 life forever start-time now。track 1 ip sla 1 reachability。ip route 10.10.255.1 255.255.255.255 100.64.1.1、ip route 0.0.0.0 0.0.0.0 100.64.1.1 track 1、ip route 0.0.0.0 0.0.0.0 100.64.2.1 250。OSPF に default-information originate |
| PBR（EDGE） | ip access-list extended ACL-IOT：permit ip 172.20.20.0 0.0.0.255 any。route-map PBR-IOT permit 10（match ip address ACL-IOT、set ip next-hop 100.64.2.1）。Gi0/0 に ip policy route-map PBR-IOT |

### キャリア・取引先・DC の設定（そのまま投入）

PARTNER-SRV は 192.168.200.10/24（GW .1）、DC-SRV は 10.10.200.10/24（GW .1）。DC-RTR の Loopback0（10.10.255.1）が IP SLA の監視先です。

```
hostname PARTNER
interface GigabitEthernet0/0
 ip address 10.2.250.2 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 ip address 192.168.200.1 255.255.255.0
 no shutdown
ip route 10.0.0.0 255.0.0.0 10.2.250.1
ip route 172.20.0.0 255.255.0.0 10.2.250.1
```

```
hostname CARRIER-A
interface GigabitEthernet0/0
 ip address 100.64.1.1 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 ip address 100.64.11.1 255.255.255.252
 no shutdown
ip route 10.0.0.0 255.255.0.0 100.64.1.2
ip route 10.1.0.0 255.255.0.0 100.64.1.2
ip route 10.2.0.0 255.255.0.0 100.64.1.2
ip route 172.20.0.0 255.255.0.0 100.64.1.2
ip route 192.168.200.0 255.255.255.0 100.64.1.2
ip route 10.10.0.0 255.255.0.0 100.64.11.2
```

CARRIER-B は CARRIER-A と同じ形で、100.64.1.x を 100.64.2.x、100.64.11.x を 100.64.12.x に読み替えます。

```
hostname DC-RTR
interface Loopback0
 ip address 10.10.255.1 255.255.255.255
interface GigabitEthernet0/0
 ip address 10.10.200.1 255.255.255.0
 no shutdown
interface GigabitEthernet0/1
 ip address 100.64.11.2 255.255.255.252
 no shutdown
interface GigabitEthernet0/2
 ip address 100.64.12.2 255.255.255.252
 no shutdown
ip route 10.0.0.0 255.0.0.0 100.64.11.1
ip route 172.20.0.0 255.255.0.0 100.64.11.1
ip route 192.168.200.0 255.255.255.0 100.64.11.1
ip route 100.64.1.0 255.255.255.252 100.64.11.1
ip route 10.0.0.0 255.0.0.0 100.64.12.1 250
ip route 172.20.0.0 255.255.0.0 100.64.12.1 250
ip route 192.168.200.0 255.255.255.0 100.64.12.1 250
ip route 100.64.2.0 255.255.255.252 100.64.12.1
```

### つまずきやすい点

- OSPF から EIGRP への再配布にメトリックを付け忘れると、何も入らない（EIGRP の既定のシードメトリックは無限大）。redistribute ospf 1 metric … か default-metric を入れる
- エリア 10 の機器は全台 nssa。1 台だけ stub だと Hello のフラグが合わず、隣接ができない
- EIGRP から OSPF への再配布に subnets がないと /24 の経路が入らず、まとめた 172.20.0.0/16 も出ない
- no-summary（totally NSSA）は ABR だけに書く。大阪のスイッチは area 10 nssa のまま
- 取引先の経路は大阪では O N2（type 7）、ABR で type 5 に変わって本社では O E2 に見える
- 再配布の両方向でタグを付けて止めないと、工場の経路が OSPF を回って EIGRP に戻り、ループの元になる
- IP SLA の監視先をキャリアの直結アドレス（100.64.1.1）にすると、キャリアの網内で切れても検知できない。監視先は DC の奥（10.10.255.1）にし、監視用の /32 を本線に固定する
- PBR は入ってくる側のインターフェース（EDGE の Gi0/0）に付ける

### 考えてみよう

答えは「解答例」タブのお題 25 の最後にあります。

1. 大阪のエリア 10 を totally NSSA にするのはなぜですか。ただの stub エリアでは何ができませんか。
2. FAC-BR の双方向の再配布で、タグを付けて「工場から来た経路を工場に戻さない」ようにするのはなぜですか。
3. IP SLA の監視先を、キャリアの直結アドレス（100.64.1.1）ではなく DC の奥（10.10.255.1）にするのはなぜですか。

### 変更課題

取引先が新しく 192.168.201.0/24 を使い始め、本社の SRV1 からもそこに届くようにしてほしいと連絡がありました。取引先の側では PARTNER に次の設定を入れてもらいました（あなたが configure terminal で入れてください）。

```
interface Loopback1
 ip address 192.168.201.1 255.255.255.0
```

- 確かめ方：HQ-CORE の show ip route 192.168.201.0 が O E2 になり、SRV1 から 192.168.201.1 に ping が通る
- ヒント：OSK-SW1 に静的ルートを足すだけでは本社に届きません。OSPF に入れる経路を prefix-list で絞っているところも直します

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 25」シートにあります。

## お題 26 2 回線の拠点 VPN（本線・予備の ISP、IPsec 2 本、IP SLA と track、DPD）

仙台営業所を新しく開き、本社とはインターネット VPN でつなぎます。回線は本線（ISP-A）と予備（ISP-B）の 2 本で、それぞれに本社への IPsec トンネルを張ります（Tunnel1 は HQ-VPN1、Tunnel2 は HQ-VPN2）。ふだんは Tunnel1 を使い、ISP-A の網内の障害や本社側の機器の停止でも Tunnel2 に切り替わり、本社からの戻りもいっしょに切り替わることがゴールです。「回線が切れたら切り替わる」だけでなく、「回線は生きているのにその先が切れた」ときに切り替えられるかが見どころです。

*Diagram: 本線の Tunnel1 が切れたら Tunnel2 へ、本社からの戻りも付いてくる (お題 26 の構成 · 回線 2 本とトンネル 2 本、切り替えを決めるのは SDJ-RT1)*

東京本社\
インターネット\
仙台営業所\
Tunnel1（本線）ISP-A 経由・10.0.25.8/30・DPD 10 秒\
Tunnel2（予備）ISP-B 経由・10.0.25.12/30・DPD 10 秒\
網内の障害\
Gi0/1 は up のまま\
→ DPD と IP SLA で検知\
HQ-VPN1 · 203.0.113.10 · 再配布 metric 10\
HQ-CORE · SRV1 10.1.100.10 · OSPF エリア 0（MD5）\
HQ-VPN2 · 203.0.113.14 · 再配布 metric 100\
ISP-A（本線） · SDJ 側 198.51.100.10\
INET · インターネット役\
ISP-B（予備） · SDJ 側 192.0.2.26\
SDJ-RT1 · IP SLA で本社の Lo0 を監視 · track 10 で Tunnel1 を本線 · Tunnel2 は AD 250 の予備 · LAN 10.8.10.0/24（PC 2 台）

ISP-A の網内が切れても SDJ-RT1 の Gi0/1 は up のままなので、インターフェースの状態では切り替えられません。IPsec の DPD で応答しなくなった相手に気づいてトンネルを落とし、IP SLA で本社の奥まで届くかを確かめます。

仙台営業所のアドレスは 10.8.0.0/16（LAN 10.8.10.0/24、Loopback0 10.8.255.1）。本社側の機器間リンクとトンネルは 10.0.25.0/24、ループバックは 10.0.255.51〜53 です。INET・ISP-A・ISP-B は社外（インターネットと ISP）の機器なので、下の設定をそのまま入れます。EXT はインターネットにいる第三者です。

### 機器と配線

機器：HQ-CORE（L3 スイッチ）、SRV1（サーバー）、HQ-VPN1・HQ-VPN2・SDJ-RT1（ルーター）、INET・ISP-A・ISP-B（ルーター。インターネットと ISP の代わり）、SDJ-SW1（L2 スイッチ）、SDJ-PC1・SDJ-PC2・EXT（PC）。テンプレート「お題 26 2 回線の拠点 VPN（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-CORE | Gi1/0/1 ・ Gi1/0/2 | HQ-VPN1 ・ HQ-VPN2 | Gi0/0 |
| 2 | HQ-CORE | Gi1/0/5 | SRV1 | Ethernet0 |
| 3 | HQ-VPN1 ・ HQ-VPN2 | Gi0/1 | INET | Gi0/2 ・ Gi0/3 |
| 4 | INET | Gi0/0 ・ Gi0/1 | ISP-A ・ ISP-B | Gi0/1 |
| 5 | ISP-A ・ ISP-B | Gi0/0 | SDJ-RT1 | Gi0/1 ・ Gi0/2 |
| 6 | ISP-A | Gi0/2 | EXT | Ethernet0 |
| 7 | SDJ-RT1 | Gi0/0 | SDJ-SW1 | Gi0/1 |
| 8 | SDJ-SW1 | Fa0/1 ・ Fa0/2 | SDJ-PC1 ・ SDJ-PC2 | Ethernet0 |

### 要件

切り替え

1. 仙台から本社（10.0.0.0/8）へはふだん Tunnel1（ISP-A 経由）。Tunnel2（ISP-B 経由）は予備で、Tunnel1 が使えないときだけ使う（静的ルートの AD で予備にする）
2. 切り替えの判断は IP SLA：SDJ-RT1 から本社の HQ-CORE の Loopback0（10.0.255.51）に 5 秒ごとに ping し、Tunnel1 を通って届かなければ予備へ。監視の ping は必ず Tunnel1 を通す（Tunnel1 が使えないときに Tunnel2 を通って成功しない）
3. ISP-A の網内の障害（SDJ-RT1 の回線は up のまま）でも、トンネルの両端が応答しなくなった相手に気づいてトンネルを落とす（IKEv2 の DPD。10 秒ごとに確かめ、応答がなければ 3 秒間隔で送り直す）
4. 本社から仙台への戻りも切り替わる：HQ-VPN1・HQ-VPN2 が仙台への静的ルート（10.8.0.0/16 → 自分のトンネル）を OSPF に再配布し、HQ-VPN1 を優先する（メトリック 10 と 100）。再配布するのは 10.8.0.0/16 だけ
5. トンネルの宛先（相手のグローバルアドレス）への経路は、それぞれの回線に固定する（Tunnel2 が ISP-A を通らない）

セキュリティ

1. IPsec は IKEv2（AES-256・SHA-256・グループ 14）と ESP（AES-256・SHA-256）。事前共有キーはトンネルごとに別
2. インターネット側のインターフェースは、相手の VPN ルーターからの IKE（udp 500・4500）と ESP だけを受け付ける。インターネットから SDJ-RT1・HQ-VPN1・HQ-VPN2 への ping・telnet・SSH は届かない
3. 本社のエリア 0 は MD5 認証、VTY は ACL-VTY（10.1.99.0/24）だけ、ログインはローカルユーザー（共通の値）
4. 仙台の LAN からインターネットには直接出ない（SDJ-RT1 にデフォルトルートを置かない）

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| SRV1 | 10.1.100.10/24、GW 10.1.100.1 |
| SDJ-PC1 ・ SDJ-PC2 | 10.8.10.11 ・ 10.8.10.12（/24、GW 10.8.10.1） |
| EXT | 198.51.100.66/30、GW 198.51.100.65 |
| HQ-CORE | Loopback0 10.0.255.51、Gi1/0/1 10.0.25.1/30、Gi1/0/2 10.0.25.5/30（no switchport、point-to-point）、Vlan100 10.1.100.1/24（Gi1/0/5 は VLAN 100 のアクセス） |
| HQ-VPN1 | Loopback0 10.0.255.52、Gi0/0 10.0.25.2/30、Gi0/1 203.0.113.10/30、Tunnel1 10.0.25.9/30 |
| HQ-VPN2 | Loopback0 10.0.255.53、Gi0/0 10.0.25.6/30、Gi0/1 203.0.113.14/30、Tunnel2 10.0.25.13/30 |
| SDJ-RT1 | Loopback0 10.8.255.1、Gi0/0 10.8.10.1/24、Gi0/1 198.51.100.10/30（ISP-A）、Gi0/2 192.0.2.26/30（ISP-B）、Tunnel1 10.0.25.10/30、Tunnel2 10.0.25.14/30 |
| SDJ-SW1 | Vlan10 10.8.10.5/24、ip default-gateway 10.8.10.1。Gi0/1 と Fa0/1・Fa0/2 は VLAN 10（SDJ-USER）のアクセス、Fa0/3〜8 は VLAN 998 で shutdown |

経路と切り替え：

| 項目 | 値 |
| --- | --- |
| HQ-CORE の OSPF | プロセス 1、router-id 10.0.255.51、passive-interface default（Gi1/0/1・Gi1/0/2 だけ隣接）、network 10.0.25.0/29・10.0.255.51/32・10.1.100.0/24 をエリア 0（MD5） |
| HQ-VPN1・HQ-VPN2 の OSPF | router-id はループバック、Gi0/0 とループバックをエリア 0（MD5）。redistribute static subnets metric 10（HQ-VPN2 は 100）route-map RM-STATIC-TO-OSPF（prefix-list PL-SDJ で 10.8.0.0/16 だけ） |
| HQ-VPN1・HQ-VPN2 の静的ルート | 仙台の回線のアドレスの /32 → INET（HQ-VPN1 は 198.51.100.10 → 203.0.113.9、HQ-VPN2 は 192.0.2.26 → 203.0.113.13）。10.8.0.0/16 → 自分のトンネル |
| SDJ-RT1 の静的ルート | 203.0.113.10/32 → 198.51.100.9（ISP-A）、203.0.113.14/32 → 192.0.2.25（ISP-B）、10.0.255.51/32 → Tunnel1 と Null0（AD 250）、10.0.0.0/8 → Tunnel1（track 10）と Tunnel2（AD 250） |
| SDJ-RT1 の IP SLA | ip sla 10：icmp-echo 10.0.255.51 source-interface Gi0/0、frequency 5、schedule は life forever start-time now。track 10 ip sla 10 reachability |

IPsec：

| 項目 | 値 |
| --- | --- |
| IKEv2 | proposal IKEV2-PROP（aes-cbc-256・sha256・group 14）、policy IKEV2-POL、keyring IKEV2-KEYS、profile IKEV2-PROF（match identity remote address 相手のアドレス、pre-share、dpd 10 3 periodic） |
| IPsec | transform-set TS-AES256（esp-aes 256 esp-sha256-hmac、mode tunnel）、ipsec profile IPSEC-PROF（TS-AES256 と IKEV2-PROF） |
| トンネル | tunnel mode ipsec ipv4、tunnel source は回線のインターフェース、tunnel protection ipsec profile IPSEC-PROF、ip mtu 1400、ip tcp adjust-mss 1360 |
| 事前共有キー | Tunnel1（SDJ-RT1 と HQ-VPN1）Minato#Sdj-A2026、Tunnel2（SDJ-RT1 と HQ-VPN2）Minato#Sdj-B2026。キーリングの peer の名前は SDJ-RT1 が HQ-VPN1・HQ-VPN2、本社側が SDJ-RT1-A・SDJ-RT1-B |
| インターネット側の ACL | SDJ-RT1 は ACL-ISPA-IN（Gi0/1）と ACL-ISPB-IN（Gi0/2）、HQ-VPN1・2 は ACL-INET-IN（Gi0/1）。相手のグローバルアドレスから自分への udp 500・udp 4500・esp だけ permit、ほかは deny。no cdp enable |

### インターネットと ISP の設定（そのまま投入）

INET はインターネットの代わりで、本社の回線（203.0.113.8/30・203.0.113.12/30）をつなぎ、ISP-A（198.51.100.0/24）と ISP-B（192.0.2.0/24）への経路を持ちます。ISP-A・ISP-B は顧客（SDJ-RT1・EXT）をつなぎ、INET にデフォルトを向けるだけです。

```
hostname INET
interface GigabitEthernet0/0
 description to ISP-A
 ip address 203.0.113.1 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 description to ISP-B
 ip address 203.0.113.5 255.255.255.252
 no shutdown
interface GigabitEthernet0/2
 description HQ line 1
 ip address 203.0.113.9 255.255.255.252
 no shutdown
interface GigabitEthernet0/3
 description HQ line 2
 ip address 203.0.113.13 255.255.255.252
 no shutdown
ip route 198.51.100.0 255.255.255.0 203.0.113.2
ip route 192.0.2.0 255.255.255.0 203.0.113.6
```

```
hostname ISP-A
interface GigabitEthernet0/0
 description customer SDJ-RT1
 ip address 198.51.100.9 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 description to INET
 ip address 203.0.113.2 255.255.255.252
 no shutdown
interface GigabitEthernet0/2
 description customer EXT
 ip address 198.51.100.65 255.255.255.252
 no shutdown
ip route 0.0.0.0 0.0.0.0 203.0.113.1
```

```
hostname ISP-B
interface GigabitEthernet0/0
 description customer SDJ-RT1
 ip address 192.0.2.25 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 description to INET
 ip address 203.0.113.6 255.255.255.252
 no shutdown
ip route 0.0.0.0 0.0.0.0 203.0.113.5
```

### 進める順番

1. INET・ISP-A・ISP-B（SDJ-RT1 から 198.51.100.9 と 192.0.2.25 に ping が通るところまで）
2. HQ-CORE・HQ-VPN1・HQ-VPN2 の OSPF（共通の値・MD5）
3. IKEv2・IPsec・トンネル（HQ-VPN1・HQ-VPN2・SDJ-RT1）。インターネット側の ACL はトンネルが上がってから入れると切り分けやすい
4. SDJ-RT1 の静的ルートと IP SLA・track、HQ-VPN1・HQ-VPN2 の再配布
5. 確認項目 → セキュリティ試験 → 障害試験

### つまずきやすい点

- IKEv2 の DPD は既定で無効。DPD がないと、回線の先で切れても SA が残り、トンネルは up/up のまま。仙台が Tunnel2 に移っても、DPD のない側（たとえば HQ-VPN1）は Tunnel1 への経路を持ち続けて再配布し、本社からの戻りが消える（clear crypto session で SA を消すまで戻らない）
- IP SLA の監視先をトンネルの相手（10.0.25.9）にすると、トンネルの先（HQ-VPN1 の LAN 側や HQ-CORE）が切れても気づかない。監視するのは「届けたい相手」の側
- 監視先への経路を Tunnel1 に固定しないと、Tunnel1 が使えないときに監視の ping が Tunnel2 を通って成功し、track が Up のままになる。Null0（AD 250）をいっしょに置いて、Tunnel1 がないときは必ず失敗させる
- ip sla は一度動かすと中身を変えられない。no ip sla 10 で作り直すと schedule も消えるので、ip sla schedule を入れ直す（入れないと track は Down のままで、ずっと予備を通る）
- track を作っても、静的ルートに track 10 を付けないと切り替わらない
- Tunnel2 の宛先（203.0.113.14）への経路を ISP-A に向けると、ふだんは Tunnel2 も up だが、ISP-A が切れると 2 本とも落ちる。トンネルの宛先の /32 はそのトンネルの回線へ
- HQ-VPN2 で再配布を忘れると、仙台からの行きは Tunnel2 に移るのに、本社からの戻りの経路がない
- インターネット側の ACL は相手の VPN ルーターしか許さないので、SDJ-RT1 から ISP のルーターへの ping の返事も落ちる（回線の確認は ACL を入れる前か、show interfaces で）

### 考えてみよう

答えは「解答例」タブのお題 26 の最後にあります。

1. 切り替えの判断に、Tunnel1 の up/down ではなく IP SLA（HQ-CORE の Loopback0 への ping）を使うのはなぜですか。
2. 監視の ping の宛先（10.0.255.51/32）を Tunnel1 と Null0（AD 250）に固定するのはなぜですか。
3. HQ-VPN1 と HQ-VPN2 で、再配布する 10.8.0.0/16 のメトリックを 10 と 100 に分けるのはなぜですか。

### 変更課題

切り替えをもっと速く、戻りは落ち着いてから行うことにしました。SDJ-RT1 の監視を 3 秒ごと（返事を待つのは 1 秒）にし、ISP-A が戻ってもすぐには Tunnel1 に戻さず、30 秒続けて届いてから戻すようにしてください。

- 確かめ方：show ip sla configuration 10 で frequency 3・timeout 1000。ISP-A の網内（ISP-A の Gi0/1）を止めると数秒で track 10 が Down になり Tunnel2 へ。戻すと 30 秒たってから Up になり Tunnel1 に戻る
- ヒント：動いている ip sla 10 は変えられません（作り直す）。timeout より短い frequency は入りません。戻りだけ遅らせるのは track の delay up（delay down を付けると、切れたときの切り替えまで遅れます）

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 26」シートにあります。

## お題 27 子会社の EIGRP 網を本社の OSPF に統合する（相互再配布・タグ・スタブ・集約）

グループに加わった子会社「港北ロジ」の拠点網（EIGRP 200）を、本社の OSPF 網とつなぎます。境界のルーター HQ-INT で両方向に再配布し、本社と DC からは子会社の LAN が、子会社の本部と拠点からは本社と DC の LAN が見えるようにします。再配布した経路が反対側から戻ってくるループを、タグで防ぐのが見どころです。子会社の拠点（新横浜の SUB-BR1・川崎の SUB-BR2）はスタブにして、本部の SUB-HUB から拠点へは集約した経路だけを送ります。DC はエリア 10 の totally stubby エリアで、デフォルトルートだけを受け取ります。

*Diagram: 境界の HQ-INT がタグで出どころを見分け、経路を元の側に戻さない (お題 27 の構成 · 本社の OSPF と子会社の EIGRP、境界は HQ-INT 1 台)*

本社：OSPF（エリア 0・MD5）\
子会社 港北ロジ：EIGRP 200（MD5）\
HQ-CORE · エリア 0 と 10 の ABR · SRV1 10.1.100.0/24 · Lo0 10.0.255.71\
HQ-INT · OSPF ⇔ EIGRP の再配布 · 子会社→本社 tag 200 · 本社→子会社 tag 110\
SUB-HUB（本部） · SUB-PC0 172.21.1.0/24 · 拠点へは 10.0.0.0/8 に集約 · Lo0 172.21.254.1\
DC-RTR · エリア 10 · （totally stubby） · DC-SRV 10.10.29.0/24\
SUB-BR1（新横浜） · eigrp stub connected · LAN 172.21.10.0/24\
SUB-BR2（川崎） · eigrp stub connected · LAN 172.21.20.0/24\
tag 110 の経路は OSPF に、tag 200 の経路は EIGRP に戻さない（ループ防止）

本社から子会社へ出す経路には tag 110、子会社から本社へ出す経路には tag 200 を付け、自分が付けたタグの経路が反対側から戻ってきたら再配布しません。再配布する経路は prefix-list で LAN（/24 まで）に絞り、子会社の回線（/30）やループバック（/32）は本社に入れません。

本社側の機器間リンクは 10.0.29.0/24（HQ-CORE—HQ-INT 10.0.29.0/30、HQ-INT—SUB-HUB 10.0.29.4/30、HQ-CORE—DC-RTR 10.0.29.8/30）、ループバックは 10.0.255.71〜73、DC の LAN は 10.10.29.0/24 です。子会社は 172.21.0.0/16（本部の LAN 172.21.1.0/24、拠点の LAN 172.21.10.0/24・172.21.20.0/24、拠点との回線 172.21.255.8/30・172.21.255.12/30、ループバック 172.21.254.x）を使っています。

### 機器と配線

機器：HQ-CORE（L3 スイッチ）、DC-RTR・HQ-INT・SUB-HUB・SUB-BR1・SUB-BR2（ルーター）、SRV1・DC-SRV（サーバー）、SUB-PC0・BR1-PC・BR2-PC（PC）。テンプレート「お題 27 OSPF と EIGRP の統合（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-CORE | Gi1/0/1 | HQ-INT | Gi0/0 |
| 2 | HQ-CORE | Gi1/0/2 | DC-RTR | Gi0/0 |
| 3 | HQ-CORE | Gi1/0/5 | SRV1 | Ethernet0 |
| 4 | DC-RTR | Gi0/1 | DC-SRV | Ethernet0 |
| 5 | HQ-INT | Gi0/1 | SUB-HUB | Gi0/0 |
| 6 | SUB-HUB | Gi0/1 ・ Gi0/2 | SUB-BR1 ・ SUB-BR2 | Gi0/0 |
| 7 | SUB-HUB | Gi0/3 | SUB-PC0 | Ethernet0 |
| 8 | SUB-BR1 ・ SUB-BR2 | Gi0/1 | BR1-PC ・ BR2-PC | Ethernet0 |

### 要件

本社（OSPF）

1. OSPF プロセス 1。HQ-CORE—HQ-INT のリンク・ループバック・SRV1 の LAN はエリア 0、HQ-CORE—DC-RTR のリンクと DC の LAN はエリア 10。HQ-CORE がエリア 0 と 10 の ABR
2. エリア 10 は totally stubby エリア（DC-RTR はデフォルトルートだけを受け取る）
3. エリアの認証は MD5（キー 1・Minato#Ospf1）。機器間リンクは point-to-point、隣接を作るインターフェース以外は passive
4. router-id はそれぞれの Loopback0

子会社（EIGRP）

1. EIGRP AS 200。隣接は MD5 で認証する（key chain KC-EIGRP、key 1、Minato#Eigrp29）
2. SUB-BR1・SUB-BR2 は eigrp stub connected（自分の LAN だけを広告し、ほかの経路を中継しない）
3. SUB-HUB から拠点へは、本社と DC の経路を 10.0.0.0/8 に集約して送る（拠点は本社の細かい経路を持たない）
4. eigrp router-id はループバック、隣接を作るインターフェース以外は passive

再配布（HQ-INT）

1. EIGRP の経路を OSPF に再配布する（subnets）。対象は 172.21.0.0/16 の /24 まで（PL-SUB）で、tag 200 を付ける。tag 110 の経路は出さない
2. OSPF の経路を EIGRP に再配布する（シードメトリック 100000 100 255 1 1500）。対象は 10.1.0.0/16 と 10.10.0.0/16 の /24 まで（PL-HQ）で、tag 110 を付ける。tag 200 の経路は出さない
3. 本社の 10.1.100.0/24 は、HQ-CORE で connected のまま（子会社から戻ってきた外部経路にならない）
4. ログインは共通の値（ローカルユーザー netadmin、ACL-VTY）

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| SRV1 | 10.1.100.10/24、GW 10.1.100.1 |
| DC-SRV | 10.10.29.10/24、GW 10.10.29.1 |
| SUB-PC0 | 172.21.1.10/24、GW 172.21.1.1 |
| BR1-PC ・ BR2-PC | 172.21.10.10 ・ 172.21.20.10（/24、GW はそれぞれの .1） |
| HQ-CORE | Loopback0 10.0.255.71、Gi1/0/1 10.0.29.1/30・Gi1/0/2 10.0.29.9/30（no switchport）、Vlan100 10.1.100.1/24（Gi1/0/5 は VLAN 100 のアクセス） |
| DC-RTR | Loopback0 10.0.255.73、Gi0/0 10.0.29.10/30、Gi0/1 10.10.29.1/24 |
| HQ-INT | Loopback0 10.0.255.72、Gi0/0 10.0.29.2/30（OSPF）、Gi0/1 10.0.29.5/30（EIGRP） |
| SUB-HUB | Loopback0 172.21.254.1、Gi0/0 10.0.29.6/30、Gi0/1 172.21.255.9/30（SUB-BR1）、Gi0/2 172.21.255.13/30（SUB-BR2）、Gi0/3 172.21.1.1/24 |
| SUB-BR1 | Loopback0 172.21.254.11、Gi0/0 172.21.255.10/30、Gi0/1 172.21.10.1/24 |
| SUB-BR2 | Loopback0 172.21.254.12、Gi0/0 172.21.255.14/30、Gi0/1 172.21.20.1/24 |

経路：

| 項目 | 値 |
| --- | --- |
| HQ-CORE の OSPF | router-id 10.0.255.71、network 10.0.29.0/30・10.0.255.71/32・10.1.100.0/24 をエリア 0、10.0.29.8/30 をエリア 10。area 0・area 10 authentication message-digest、area 10 stub no-summary |
| DC-RTR の OSPF | router-id 10.0.255.73、すべてエリア 10。area 10 authentication message-digest、area 10 stub |
| HQ-INT の OSPF | router-id 10.0.255.72、10.0.29.0/30 と 10.0.255.72/32 をエリア 0。redistribute eigrp 200 subnets route-map RM-EIGRP-TO-OSPF |
| HQ-INT の EIGRP | eigrp router-id 10.0.255.72、network 10.0.29.4 0.0.0.3。redistribute ospf 1 metric 100000 100 255 1 1500 route-map RM-OSPF-TO-EIGRP |
| SUB-HUB の EIGRP | eigrp router-id 172.21.254.1、network 10.0.29.4 0.0.0.3・172.21.0.0 0.0.255.255。Gi0/1・Gi0/2 に ip summary-address eigrp 200 10.0.0.0 255.0.0.0 |
| SUB-BR1・SUB-BR2 の EIGRP | eigrp router-id はループバック、network 172.21.0.0 0.0.255.255、eigrp stub connected |
| 認証 | OSPF：ip ospf message-digest-key 1 md5 Minato#Ospf1。EIGRP：key chain KC-EIGRP（key 1 key-string Minato#Eigrp29）、ip authentication mode eigrp 200 md5、ip authentication key-chain eigrp 200 KC-EIGRP |

再配布の部品（HQ-INT）：

| 名前 | 中身 |
| --- | --- |
| PL-HQ | seq 5 permit 10.1.0.0/16 le 24、seq 10 permit 10.10.0.0/16 le 24 |
| PL-SUB | seq 5 permit 172.21.0.0/16 le 24 |
| RM-OSPF-TO-EIGRP | deny 10：match tag 200。permit 20：match ip address prefix-list PL-HQ、set tag 110 |
| RM-EIGRP-TO-OSPF | deny 10：match tag 110。permit 20：match ip address prefix-list PL-SUB、set tag 200 |

### 進める順番

1. 共通の値とアドレス（隣どうしで ping が通るところまで）
2. 本社の OSPF（HQ-CORE・DC-RTR・HQ-INT の Gi0/0）。DC-RTR に O\*IA のデフォルトだけが入ることを確かめる
3. 子会社の EIGRP（SUB-HUB・SUB-BR1・SUB-BR2・HQ-INT の Gi0/1）。スタブと集約
4. HQ-INT の prefix-list・route-map・再配布。片方向ずつ入れて、反対側の経路表を見る
5. 確認項目 → 障害試験

### つまずきやすい点

- OSPF への再配布に subnets を付けないと、クラスフルの経路しか入らない（172.21.10.0/24 などは入らない）
- EIGRP への再配布はシードメトリックがないと経路が入らない（redistribute の metric か default-metric）
- prefix-list を /24 ごとに並べると、拠点に LAN を増やしたときに本社に届かない。範囲（172.21.0.0/16 le 24）で書く
- 拠点にだけ付けるはずの eigrp stub を SUB-HUB にも付けると、SUB-HUB が経路を中継しなくなり、拠点どうしも拠点と本社も通信できない
- area 10 stub は DC-RTR だけでなく ABR の HQ-CORE にも要る（片方だけだと隣接ができない）。no-summary は ABR の HQ-CORE だけに付ける
- MTU が両端でそろわないと、OSPF の隣接は EXSTART・EXCHANGE で止まる（FULL にならない）
- ルーター ID が重なると隣接ができない（OSPF-4-DUP\_RTRID）。router-id を直したら clear ip ospf process で反映する
- EIGRP の metric weights（K 値）が両端で違うと隣接ができない（K-value mismatch）。鍵の文字列が違っても隣接はできない

### 考えてみよう

答えは「解答例」タブのお題 27 の最後にあります。

1. 相互再配布で、それぞれの向きにタグ（110 と 200）を付け、反対側から戻ってきたタグを止めるのはなぜですか。
2. SUB-BR1・SUB-BR2 を eigrp stub connected にするのはなぜですか。stub にしないと、どんなときに困りますか。
3. 再配布する経路を prefix-list（PL-SUB・PL-HQ）で「/24 まで」に絞るのはなぜですか。

### 変更課題

本社の機器の経路表を小さくするため、子会社の経路は本社と DC では 172.21.0.0/16 の 1 本に見えるようにしてください。タグ 200 はそのまま付けます。

- 確かめ方：HQ-CORE の show ip route | include 172.21 が O E2 の 172.21.0.0/16 の 1 行だけになり、show ip ospf database external で Tag: 200。SRV1 と DC-SRV から子会社の PC（172.21.10.10・172.21.20.10）に ping が通る
- ヒント：外部経路（再配布した経路）をまとめるのは ASBR（HQ-INT）の summary-address。area range ではありません。tag を付けないと、まとめた経路にタグが付きません

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 27」シートにあります。

## お題 28 インターネット接続を 2 社の ISP で冗長化する（BGP マルチホーム）

当社（AS 64500）は 192.0.2.0/24 の割り当てを受け、公開 Web サーバー PUB-WEB（192.0.2.10）を DMZ に置いています。インターネットへの接続を ISP-A（AS 64501）と ISP-B（AS 64502）の 2 社にし、EDGE1 が ISP-A、EDGE2 が ISP-B と BGP でつながります。外へ出る通信も外から入ってくる通信もふだんは ISP-A を使い、ISP-B は予備です。どちらかの ISP や EDGE が止まっても 30 秒以内に切り替わり、当社の網が ISP どうしの中継（トランジット）にならないことがゴールです。

*Diagram: 外へも外からも ISP-A が主、ISP の先で切れても 30 秒で ISP-B へ (お題 28 の構成 · ISP 2 社と EDGE 2 台、太線がふだんの経路)*

iBGP\
Lo0 どうし\
eBGP（ONU 経由）\
eBGP（ONU 経由）\
HQ-CORE · OSPF エリア 0 · DMZ 192.0.2.0/26 · PUB-WEB .10\
EDGE1（主） · AS 64500・Lo0 .82 · ISP-A の経路を LP 200 · OSPF へ default 10\
EDGE2（予備） · AS 64500・Lo0 .83 · ISP-B へプリペンド ×2 · OSPF へ default 50\
ONU-A\
ONU-B\
ISP-A · AS 64501 · 198.51.100.1 · MD5・hold 30 秒\
ISP-B · AS 64502 · 203.0.113.1 · MD5・hold 30 秒\
INET · AS 64510 · EXT-WEB · EXT-PC\
192.0.2.0/24 は EDGE1・EDGE2 の両方から広告（Null0 の静的ルート）。ISP には自社の経路だけを出す\
外へ出る向きはローカルプリファレンス、外から入る向きは ISP-B へのプリペンドで ISP-A を主にする

外へ出る向きはローカルプリファレンス（ISP-A から受けた経路を 200）で、外から入る向きは ISP-B に送る経路の AS パスを長くする（プリペンド）ことで決めます。EDGE1 と EDGE2 は iBGP で互いの経路を教え合い、BGP でデフォルトを受けているときだけ OSPF にデフォルトルートを出すので、HQ-CORE は生きている方の EDGE を使います。回線は ONU 経由なので、ISP の側で切れても EDGE のポートは up のまま。BGP のタイマー（keepalive 10 秒・hold 30 秒）で気づきます。

当社の割り当ては 192.0.2.0/24（DMZ は 192.0.2.0/26）。機器間リンクは 10.0.30.0/24（HQ-CORE—EDGE1 10.0.30.0/30、HQ-CORE—EDGE2 10.0.30.4/30、EDGE1—EDGE2 10.0.30.8/30）、ループバックは 10.0.255.81〜83です。ISP との回線は 198.51.100.0/30（ISP-A）と 203.0.113.0/30（ISP-B）。ISP-A・ISP-B・INET は社外の機器なので、下の設定をそのまま入れます。ONU-A・ONU-B は回線の終端装置で、設定は要りません。

### 機器と配線

機器：HQ-CORE（L3 スイッチ）、EDGE1・EDGE2（ルーター）、ONU-A・ONU-B（L2 スイッチ。回線終端の代わりで設定なし）、ISP-A・ISP-B・INET（ルーター。ISP とインターネットの代わり）、PUB-WEB・EXT-WEB（サーバー）、EXT-PC（PC）。テンプレート「お題 28 BGP マルチホーム（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-CORE | Gi1/0/1 ・ Gi1/0/2 | EDGE1 ・ EDGE2 | Gi0/0 |
| 2 | HQ-CORE | Gi1/0/5 | PUB-WEB | Ethernet0 |
| 3 | EDGE1 | Gi0/2 | EDGE2 | Gi0/2 |
| 4 | EDGE1 ・ EDGE2 | Gi0/1 | ONU-A ・ ONU-B | Gi0/1 |
| 5 | ONU-A ・ ONU-B | Gi0/2 | ISP-A ・ ISP-B | Gi0/0 |
| 6 | ISP-A ・ ISP-B | Gi0/1 | INET | Gi0/0 ・ Gi0/1 |
| 7 | INET | Gi0/2 ・ Gi0/3 | EXT-WEB ・ EXT-PC | Ethernet0 |

### 要件

経路と切り替え

1. EDGE1 は ISP-A（198.51.100.1、AS 64501）、EDGE2 は ISP-B（203.0.113.1、AS 64502）と eBGP。EDGE1 と EDGE2 は Loopback0 どうしで iBGP（update-source Loopback0、next-hop-self）
2. 当社の 192.0.2.0/24 は EDGE1・EDGE2 の両方から広告する（network と Null0 の静的ルート。片方の EDGE が止まっても、もう片方が広告を続ける）
3. 外へ出る通信はふだん ISP-A：ISP-A から受けた経路のローカルプリファレンスを 200 にする
4. 外から入る通信もふだん ISP-A：ISP-B に送る 192.0.2.0/24 の AS パスに 64500 を 2 回足す（プリペンド）
5. EDGE1・EDGE2 は OSPF にデフォルトルートを出す（BGP でデフォルトを受けているときだけ。EDGE1 は metric 10、EDGE2 は 50）。HQ-CORE はふだん EDGE1 を使う
6. 回線の先の障害（EDGE のポートは up のまま）でも 30 秒以内に切り替わる：ISP との BGP は keepalive 10 秒・hold 30 秒（ISP と合意済み。ISP 側は既定のままで、当社の値に合わせる）

経路の制限とセキュリティ

1. ISP には自社の 192.0.2.0/24 だけを広告する（ISP-A の経路を ISP-B に、ISP-B の経路を ISP-A に流さない＝トランジットにならない）
2. ISP-A からはデフォルトと ISP-A の顧客の経路（100.64.0.0/16 の /24 まで）、ISP-B からはデフォルトだけを受け取る
3. ISP からの経路は 20 個まで（maximum-prefix 20、80% で警告）。ISP の設定ミスで大量の経路が来ても当社の機器を守る
4. ISP との BGP は MD5 で認証する（ISP-A：Minato#BgpA30、ISP-B：Minato#BgpB30）。ISP 向けのインターフェースでは CDP を止める
5. 本社内の OSPF は MD5（キー 1・Minato#Ospf1）、ログインは共通の値

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| PUB-WEB | 192.0.2.10/26、GW 192.0.2.1 |
| EXT-WEB | 203.0.113.100/28、GW 203.0.113.97 |
| EXT-PC | 203.0.113.115/29、GW 203.0.113.113 |
| HQ-CORE | Loopback0 10.0.255.81、Gi1/0/1 10.0.30.1/30・Gi1/0/2 10.0.30.5/30（no switchport、point-to-point）、Vlan200（DMZ）192.0.2.1/26（Gi1/0/5 は VLAN 200 のアクセス） |
| EDGE1 | Loopback0 10.0.255.82、Gi0/0 10.0.30.2/30、Gi0/1 198.51.100.2/30（ISP-A）、Gi0/2 10.0.30.9/30（EDGE2） |
| EDGE2 | Loopback0 10.0.255.83、Gi0/0 10.0.30.6/30、Gi0/1 203.0.113.2/30（ISP-B）、Gi0/2 10.0.30.10/30（EDGE1） |

BGP と OSPF：

| 項目 | 値 |
| --- | --- |
| AS と広告 | router bgp 64500、bgp router-id は Loopback0、bgp log-neighbor-changes。network 192.0.2.0 mask 255.255.255.0 と ip route 192.0.2.0 255.255.255.0 Null0 |
| eBGP | EDGE1：neighbor 198.51.100.1 remote-as 64501。EDGE2：neighbor 203.0.113.1 remote-as 64502。どちらも password・timers 10 30・maximum-prefix 20 80 |
| iBGP | neighbor 相手の Loopback0 remote-as 64500、update-source Loopback0、next-hop-self |
| EDGE1 のポリシー | out：prefix-list PL-OWN（192.0.2.0/24）。in：route-map RM-ISPA-IN（match ip address prefix-list PL-ISPA-IN：0.0.0.0/0 と 100.64.0.0/16 le 24、set local-preference 200） |
| EDGE2 のポリシー | out：route-map RM-ISPB-OUT（match ip address prefix-list PL-OWN、set as-path prepend 64500 64500）。in：prefix-list PL-ISPB-IN（0.0.0.0/0） |
| OSPF | プロセス 1、router-id は Loopback0、passive-interface default。HQ-CORE は 10.0.30.0/29・10.0.255.81/32・192.0.2.0/26、EDGE は Gi0/0・Gi0/2・Loopback0 をエリア 0（MD5、機器間は point-to-point）。EDGE1 は default-information originate metric 10、EDGE2 は metric 50 |

### ISP とインターネットの設定（そのまま投入）

ISP-A・ISP-B は当社にデフォルトルートを送り（default-originate）、当社からは 192.0.2.0/24 だけを受け取ります（ISP 側のフィルター）。INET はインターネットの代わりで、外の Web サーバーと PC のネットワークを広告します。ONU-A・ONU-B は設定しません。

```
hostname INET
interface GigabitEthernet0/0
 description to ISP-A
 ip address 198.51.100.10 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 description to ISP-B
 ip address 203.0.113.10 255.255.255.252
 no shutdown
interface GigabitEthernet0/2
 description EXT-WEB
 ip address 203.0.113.97 255.255.255.240
 no shutdown
interface GigabitEthernet0/3
 description EXT-PC
 ip address 203.0.113.113 255.255.255.248
 no shutdown
router bgp 64510
 bgp router-id 10.255.255.20
 neighbor 198.51.100.9 remote-as 64501
 neighbor 203.0.113.9 remote-as 64502
 network 203.0.113.96 mask 255.255.255.240
 network 203.0.113.112 mask 255.255.255.248
```

```
hostname ISP-A
interface GigabitEthernet0/0
 description customer MINATO (EDGE1)
 ip address 198.51.100.1 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 description to INET
 ip address 198.51.100.9 255.255.255.252
 no shutdown
interface Loopback1
 description ISP-A customer net 1
 ip address 100.64.1.1 255.255.255.0
interface Loopback2
 description ISP-A customer net 2
 ip address 100.64.2.1 255.255.255.0
ip prefix-list PL-MINATO seq 5 permit 192.0.2.0/24
router bgp 64501
 bgp router-id 10.255.255.11
 neighbor 198.51.100.2 remote-as 64500
 neighbor 198.51.100.2 password Minato#BgpA30
 neighbor 198.51.100.2 default-originate
 neighbor 198.51.100.2 prefix-list PL-MINATO in
 neighbor 198.51.100.10 remote-as 64510
 network 100.64.1.0 mask 255.255.255.0
 network 100.64.2.0 mask 255.255.255.0
```

```
hostname ISP-B
interface GigabitEthernet0/0
 description customer MINATO (EDGE2)
 ip address 203.0.113.1 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 description to INET
 ip address 203.0.113.9 255.255.255.252
 no shutdown
interface Loopback1
 description ISP-B customer net
 ip address 100.80.1.1 255.255.255.0
ip prefix-list PL-MINATO seq 5 permit 192.0.2.0/24
router bgp 64502
 bgp router-id 10.255.255.2
 neighbor 203.0.113.2 remote-as 64500
 neighbor 203.0.113.2 password Minato#BgpB30
 neighbor 203.0.113.2 default-originate
 neighbor 203.0.113.2 prefix-list PL-MINATO in
 neighbor 203.0.113.10 remote-as 64510
 network 100.80.1.0 mask 255.255.255.0
```

### 進める順番

1. INET・ISP-A・ISP-B（上の設定）
2. HQ-CORE・EDGE1・EDGE2 のアドレスと OSPF（PUB-WEB から EDGE のループバックに届くところまで）
3. EDGE の eBGP（MD5・タイマー）と iBGP、192.0.2.0/24 の広告
4. 経路フィルター・ローカルプリファレンス・プリペンド・maximum-prefix（セッションが上がってから入れたら clear ip bgp … soft）
5. OSPF へのデフォルトルート → 確認項目 → 障害試験

### つまずきやすい点

- route-map や prefix-list をあとから付け替えても、すでに上がっているセッションには効かない。clear ip bgp 相手 soft out（受信側なら soft in）で送り直す
- プリペンドの route-map を in に付けると、ISP-B から受けた経路の AS パスが長くなるだけで、外からの通信は ISP-B から入ってくる。外から入る向きを決めるのは out
- Null0 の静的ルートがないと、network 192.0.2.0 mask 255.255.255.0 は経路表に同じ経路がないので広告されない。EDGE2 は EDGE1 から iBGP で受けた経路を中継しているだけなので、EDGE1 が止まると誰も広告しない
- EDGE2 の route-map に match を書き忘れると、ISP-A の経路まで ISP-B に広告する（トランジット）
- maximum-prefix を超えるとセッションは Idle (PfxCt) のまま止まり、ISP が直しても戻らない。clear ip bgp 相手 で戻す
- MD5 のパスワードが違うと TCP-6-BADAUTH が出て、セッションは上がらない
- timers を入れないと hold は 180 秒（両端の小さい方。ISP 側は既定のまま）。回線の先が切れても 3 分間古い経路を持ち続け、その間の通信が消える。timers を変えたら clear ip bgp 相手 で張り直す（新しい値は次のセッションから）
- default-information originate に always を付けると、ISP との BGP が切れても EDGE1 がデフォルトを出し続け、HQ-CORE が EDGE1 に送り続ける

### 考えてみよう

答えは「解答例」タブのお題 28 の最後にあります。

1. 外へ出る向きはローカルプリファレンス、外から入る向きは AS パスのプリペンドで決めるのはなぜですか。逆にするとどうなりますか。
2. ISP に自社の 192.0.2.0/24 だけを広告するのはなぜですか（トランジットになると何が起きますか）。
3. maximum-prefix 20 80 と timers 10 30 は、それぞれどんな事故を防ぎますか。

### 変更課題

来週の夜、ISP-A が回線の工事をします。工事の前に、外へ出る通信も外から入る通信も ISP-B に寄せてください（工事が終わったら元に戻す想定です）。

- 確かめ方：INET の show ip bgp 192.0.2.0 で best が ISP-B 経由（64502 64500）になる。EDGE1 の show ip bgp 0.0.0.0 で best が EDGE2（10.0.255.83）経由。PUB-WEB から 203.0.113.100 への tracert が EDGE2（10.0.30.6）と ISP-B（203.0.113.1）を通る
- ヒント：出る向きは EDGE1 の RM-ISPA-IN の local-preference を 100 より小さく。入る向きは EDGE2 のプリペンドを外し、EDGE1 から ISP-A に送る経路にプリペンドを足す（新しい route-map を out に）。最後に clear ip bgp … soft

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 28」シートにあります。

## お題 29 本社と横浜営業所を IPv6 に対応させる（デュアルスタック・SLAAC と DHCPv6・OSPFv3・MP-BGP・RA ガード・IPv6 の ACL）

本社（HQ-CORE・HQ-ACC1・EDGE）と横浜営業所（YKH-RT）を、今の IPv4 を残したまま IPv6 でも使えるようにします（デュアルスタック）。当社は ISP（AS 64501）から 2001:DB8:100::/48 の割り当てを受け、EDGE から BGP で広告します。本社の PC は SLAAC でアドレスを作って DNS だけを DHCPv6 でもらい、横浜の PC は DHCPv6 でアドレスも DNS ももらいます。IPv6 には NAT がないので、外から始まる通信を EDGE の ACL で止め、勝手に置かれたルーターの RA を HQ-ACC1 で捨てることがゴールです。

*Diagram: 本社と横浜を IPv6 に：/48 を EDGE から広告し、外から始まる IPv6 は ACL で止める (お題 29 の構成 · 本社と横浜のデュアルスタック、IPv6 の出口は EDGE)*

ROGUE（試験用） · 勝手な RA を出す\
HQ-ACC1 · RA ガード（Fa0/1〜8）\
PC1・PC2 · SLAAC・GW fe80::1 · DNS は DHCPv6 で\
EDGE · AS 64500・2001:DB8:100::/48 · ::/0 を OSPFv3 へ · ACL6-INET-IN（外から）\
HQ-CORE · OSPFv3 エリア 0 · DHCPv6（HQ-USERS・YKH-LAN） · Vlan10 2001:DB8:100:10::/64 · ACL6-SERVERS\
ISP（AS 64501） · IPv4・IPv6 の eBGP · ::/0 を当社へ · INET-WEB …:100::100\
SRV1 · 2001:DB8:100:100::10 · DNS（A・AAAA）\
YKH-RT（横浜） · DHCPv6 リレー・M フラグ · 2001:DB8:100:1410::/64\
YKH-PC1 · DHCPv6（ステートフル）\
IPv4 は今までどおり（OSPF・NAT）。同じ機器・同じリンクで IPv4 と IPv6 を両方動かす（デュアルスタック）\
IPv6 には NAT がない：社内はグローバルアドレスのまま。外から始まる通信は EDGE の ACL6-INET-IN で止める

本社と横浜の経路は、IPv4 が今までどおり OSPF、IPv6 が OSPFv3（どちらもエリア 0）です。EDGE は ISP から IPv4・IPv6 それぞれのデフォルトルートを BGP で受け、OSPF と OSPFv3 にデフォルトを出します。IPv4 は今までどおり NAT（PAT）でインターネットに出ます。

IPv6 は 2001:DB8:100::/48 の第 4 ブロックで用途を分けます。VLAN 10 は 2001:DB8:100:10::/64、VLAN 100 は 2001:DB8:100:100::/64、横浜の LAN は 2001:DB8:100:1410::/64、機器間リンクは 2001:DB8:100:F001::/64（HQ-CORE—EDGE）・F002::/64（HQ-CORE—YKH-RT）、ループバックは 2001:DB8:100:FFFF::91〜93/128 です。IPv4 は機器間リンクが 10.0.35.0/24、ループバックが 10.0.255.91〜93、横浜の LAN が 10.14.10.0/24。ISP との回線は 198.51.100.16/30 と 2001:DB8:FFFF:1::/64 です。ISP・INET-WEB は社外の機器なので、下の設定をそのまま入れます。ROGUE は「勝手に置かれたルーター」の役で、セキュリティ試験でだけ設定します。

### 機器と配線

機器：HQ-CORE（L3 スイッチ）、HQ-ACC1（L2 スイッチ）、EDGE・YKH-RT（ルーター）、ISP（ルーター。ISP の代わり）、ROGUE（ルーター。試験用）、SRV1・INET-WEB（サーバー）、PC1・PC2・YKH-PC1（PC）。テンプレート「お題 29 IPv6 対応（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | EDGE | Gi0/1 | ISP | Gi0/0 |
| 2 | ISP | Gi0/1 | INET-WEB | Ethernet0 |
| 3 | HQ-CORE | Gi1/0/2 | EDGE | Gi0/0 |
| 4 | HQ-CORE | Gi1/0/5 | SRV1 | Ethernet0 |
| 5 | HQ-CORE | Gi1/0/1 | HQ-ACC1 | Gi0/1 |
| 6 | HQ-ACC1 | Fa0/1 ・ Fa0/2 | PC1 ・ PC2 | Ethernet0 |
| 7 | HQ-ACC1 | Fa0/8 | ROGUE | Gi0/0 |
| 8 | HQ-CORE | Gi1/0/3 | YKH-RT | Gi0/0 |
| 9 | YKH-RT | Gi0/1 | YKH-PC1 | Ethernet0 |

### 要件

アドレスと配り方

1. HQ-CORE・EDGE・YKH-RT で IPv6 のルーティングを有効にする。IPv4 の設定と経路は今までどおり残す（デュアルスタック）
2. 本社の VLAN 10 の PC は SLAAC。ゲートウェイはリンクローカルの FE80::1 にそろえ、DNS サーバーとドメイン名はステートレス DHCPv6 で配る（RA の O フラグ）
3. 横浜の LAN はステートフル DHCPv6（RA の M フラグ）。DHCPv6 サーバーは HQ-CORE で、YKH-RT がリレーする
4. SRV1 は固定アドレス（2001:DB8:100:100::10）で、社内の DNS サーバーを兼ねる。srv1.minato.local と www.example.net の A と AAAA を登録する（サーバーのペインで設定）

経路

1. IPv6 の経路は OSPFv3（プロセス 1、エリア 0、router-id は IPv4 の Loopback0 と同じ）。機器間は point-to-point、PC とサーバーの VLAN・横浜の LAN は passive
2. EDGE は ISP と IPv4・IPv6 の 2 本の eBGP を張る（no bgp default ipv4-unicast、アドレスファミリーごとに activate）。IPv6 は 2001:DB8:100::/48 を広告し、ISP からはデフォルト（::/0）を受け取る
3. EDGE は OSPF と OSPFv3 の両方にデフォルトを出す。IPv4 は今までどおり NAT（PAT）

セキュリティ

1. EDGE の ISP 側で、IPv6 の外から始まる通信を止める（ACL6-INET-IN）。許可するのは戻りの TCP（established）と ICMPv6 の echo-reply・packet-too-big・time-exceeded・unreachable だけ。ほかの社内宛てはログを取って拒否する
2. サーバー VLAN の出口で、SRV1 へは Web（80・443）と DNS（UDP 53）と ICMPv6 だけを許可する（ACL6-SERVERS）
3. HQ-ACC1 の端末ポート（Fa0/1〜8）に RA ガード（device-role host）を付け、端末のポートから来る RA を捨てる
4. ログイン・OSPF の認証など共通の値は全お題と同じ

### パラメータシート

| 機器 | IPv4 | IPv6 |
| --- | --- | --- |
| HQ-CORE | Lo0 10.0.255.91、Gi1/0/2 10.0.35.1/30（EDGE）、Gi1/0/3 10.0.35.5/30（YKH-RT）、Vlan10 10.1.10.1/24、Vlan99 10.1.99.1/24、Vlan100 10.1.100.1/24 | Lo0 2001:DB8:100:FFFF::91/128、Gi1/0/2 2001:DB8:100:F001::1/64、Gi1/0/3 2001:DB8:100:F002::1/64、Vlan10 2001:DB8:100:10::1/64、Vlan100 2001:DB8:100:100::1/64（Vlan10・Vlan100 のリンクローカルは FE80::1） |
| EDGE | Lo0 10.0.255.92、Gi0/0 10.0.35.2/30、Gi0/1 198.51.100.18/30（ISP） | Lo0 2001:DB8:100:FFFF::92/128、Gi0/0 2001:DB8:100:F001::2/64、Gi0/1 2001:DB8:FFFF:1::2/64 |
| YKH-RT | Lo0 10.0.255.93、Gi0/0 10.0.35.6/30、Gi0/1 10.14.10.1/24 | Lo0 2001:DB8:100:FFFF::93/128、Gi0/0 2001:DB8:100:F002::2/64、Gi0/1 2001:DB8:100:1410::1/64（リンクローカル FE80::1） |
| HQ-ACC1 | Vlan99 10.1.99.21/24、GW 10.1.99.1（トランク Gi0/1 は 10・99、Fa0/1〜8 は VLAN 10） | −（RA ガードだけ） |
| SRV1 | 10.1.100.10/24、GW 10.1.100.1 | 2001:DB8:100:100::10/64、GW 2001:DB8:100:100::1 |
| PC1・PC2 | 10.1.10.11・10.1.10.12/24、GW 10.1.10.1 | SLAAC（2001:DB8:100:10::/64）、GW FE80::1 |
| YKH-PC1 | 10.14.10.11/24、GW 10.14.10.1 | DHCPv6（2001:DB8:100:1410::/64） |
| INET-WEB | 203.0.113.100/28、GW 203.0.113.97 | 2001:DB8:FFFF:100::100/64、GW 2001:DB8:FFFF:100::1 |

IPv6 の機能：

| 項目 | 値 |
| --- | --- |
| DHCPv6 | プール HQ-USERS（dns-server 2001:DB8:100:100::10、domain-name minato.local）を Vlan10 に付け、ipv6 nd other-config-flag。プール YKH-LAN（address prefix 2001:DB8:100:1410::/64、DNS とドメインは同じ）を HQ-CORE の Gi1/0/3 に付ける。YKH-RT の Gi0/1 は ipv6 nd managed-config-flag と ipv6 dhcp relay destination 2001:DB8:100:F002::1 |
| OSPF（IPv4・IPv6） | IPv4：プロセス 1、エリア 0、MD5、passive-interface default、機器間は point-to-point。IPv6：ipv6 router ospf 1、各インターフェースに ipv6 ospf 1 area 0、機器間は ipv6 ospf network point-to-point、HQ-CORE は Vlan10・Vlan100、YKH-RT は Gi0/1 を passive。EDGE は両方で default-information originate |
| BGP（EDGE） | router bgp 64500、bgp router-id 10.0.255.92、no bgp default ipv4-unicast。neighbor 198.51.100.17 と 2001:DB8:FFFF:1::1 を remote-as 64501。address-family ipv4 で 198.51.100.17 を activate、ipv6 で 2001:DB8:FFFF:1::1 を activate し network 2001:DB8:100::/48。ipv6 route 2001:DB8:100::/48 Null0 |
| NAT（IPv4） | ACL-NAT（10.0.0.0/8）、ip nat inside source list ACL-NAT interface Gi0/1 overload。Gi0/0 が inside、Gi0/1 が outside |
| ACL6-INET-IN（EDGE の Gi0/1 in） | permit tcp any 2001:DB8:100::/48 established、permit icmp any 2001:DB8:100::/48 echo-reply・packet-too-big・time-exceeded・unreachable（1 行ずつ）、deny ipv6 any 2001:DB8:100::/48 log、permit ipv6 any any |
| ACL6-SERVERS（HQ-CORE の Vlan100 out） | permit tcp any host 2001:DB8:100:100::10 eq www・443、permit udp any host 2001:DB8:100:100::10 eq domain、permit icmp any any、deny ipv6 any 2001:DB8:100:100::/64 log、permit ipv6 any any |
| RA ガード | ipv6 nd raguard policy HOST-PORTS（device-role host）を HQ-ACC1 の Fa0/1〜8 に attach-policy |
| DNS（SRV1） | srv1.minato.local：10.1.100.10・2001:DB8:100:100::10、www.example.net：203.0.113.100・2001:DB8:FFFF:100::100 |

### ISP と ROGUE の設定（そのまま投入）

ISP は当社に IPv4・IPv6 のデフォルトを送り（default-originate）、INET-WEB のネットワークを広告します。ROGUE はセキュリティ試験のときだけ入れます（優先度 High の RA を出す、勝手に置かれたルーターの役）。

```
hostname ISP
ipv6 unicast-routing
interface GigabitEthernet0/0
 description customer MINATO (EDGE)
 ip address 198.51.100.17 255.255.255.252
 ipv6 address 2001:DB8:FFFF:1::1/64
 no shutdown
interface GigabitEthernet0/1
 description INET-WEB
 ip address 203.0.113.97 255.255.255.240
 ipv6 address 2001:DB8:FFFF:100::1/64
 no shutdown
router bgp 64501
 bgp router-id 10.255.255.35
 no bgp default ipv4-unicast
 neighbor 198.51.100.18 remote-as 64500
 neighbor 2001:DB8:FFFF:1::2 remote-as 64500
 address-family ipv4
  network 203.0.113.96 mask 255.255.255.240
  neighbor 198.51.100.18 activate
  neighbor 198.51.100.18 default-originate
 exit-address-family
 address-family ipv6
  network 2001:DB8:FFFF:100::/64
  neighbor 2001:DB8:FFFF:1::2 activate
  neighbor 2001:DB8:FFFF:1::2 default-originate
 exit-address-family
```

```
hostname ROGUE
ipv6 unicast-routing
interface GigabitEthernet0/0
 ipv6 address 2001:DB8:BAD::1/64
 ipv6 nd router-preference High
 no shutdown
```

### 進める順番

1. ISP（上の設定）
2. IPv4 のアドレス・OSPF・NAT と、EDGE と ISP の IPv4 の BGP（PC1 から 203.0.113.100 に届くところまで）
3. ipv6 unicast-routing、各インターフェースの IPv6 アドレス、OSPFv3
4. DHCPv6（本社はステートレス、横浜はリレー）、SRV1・INET-WEB の IPv6 と DNS の登録（サーバーのペイン）、PC の IPv6 を自動（PC のペイン）
5. EDGE の IPv6 の BGP と ::/0 → ACL6-INET-IN・ACL6-SERVERS・RA ガード → 確認項目 → セキュリティ試験・障害試験

### つまずきやすい点

- no bgp default ipv4-unicast を入れると、IPv4 のネイバーも address-family ipv4 の中で activate しないと経路を交換しない
- IPv6 の network も、経路表に同じ経路が要る。ipv6 route 2001:DB8:100::/48 Null0 を忘れると広告されない
- SLAAC の PC のゲートウェイは、RA を出したルーターのリンクローカル。FE80::1 にそろえておくと、ルーターを入れ替えても PC から見たゲートウェイが変わらない
- ステートフル DHCPv6 は M フラグ（ipv6 nd managed-config-flag）がないと PC が使わない。DNS だけを配るステートレスは O フラグ（other-config-flag）
- IPv6 のルーターは途中で分割しない。ICMPv6 を全部止めると Packet Too Big が届かず、大きいパケットだけ通らなくなる。ACL6-INET-IN で packet-too-big を許可する
- established を外すと、中から始めた TCP の戻りまで止まる。ping（echo-reply）は通るので「ping は通るのに Web が開けない」になる
- RA ガードは端末のポートに付ける。上りのトランク（Gi0/1）に付けると HQ-CORE の RA まで捨てる
- OSPFv3 の default-information originate は、EDGE が BGP で ::/0 を受けているときだけ出す（always を付けない）

### 考えてみよう

答えは「解答例」タブのお題 29 の最後にあります。

1. 本社の PC はゲートウェイをリンクローカルの FE80::1 にそろえています。グローバルアドレスより何がよいですか。
2. RA の M フラグと O フラグは、それぞれ端末に何をさせますか。本社（SLAAC＋ステートレス DHCPv6）と横浜（ステートフル DHCPv6）の違いで説明してください。
3. 端末のポートに RA ガードを付けるのはなぜですか。付けないと ROGUE は何ができますか。

### 変更課題

横浜も本社と同じ配り方（アドレスは SLAAC、DNS とドメイン名だけ DHCPv6）に変えることにしました。YKH-PC1 は SLAAC で 2001:DB8:100:1410::/64 のアドレスを作り、DNS は今までどおり SRV1 にしてください。

- 確かめ方：YKH-PC1 で ipv6config autoconfig のあと ipv6config /all の DHCPv6 Server が stateless（other-config）になり、IPv6 Address が SLAAC のアドレス（後ろ半分が MAC アドレスから作った値）、DNS Servers が 2001:db8:100:100::10 のまま。2001:DB8:100:100::10 に ping が通る
- ヒント：YKH-RT の Gi0/1 の RA のフラグを M から O に。リレーと HQ-CORE のプール YKH-LAN はそのまま使えます（M フラグがなければ、端末はアドレスを DHCPv6 に求めません）

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 29」シートにあります。

## お題 30 朝礼のライブ配信とカメラの映像をマルチキャストで届ける（PIM スパースモード・静的 RP・IGMP・RPF・SPT）

毎朝の全社朝礼を本社の LIVE-SRV からライブ配信し（239.10.1.1）、本社・大阪・名古屋の社員の PC で見られるようにします。あわせて大阪倉庫のカメラ OSA-CAM1 の映像（239.20.2.1）を本社の録画サーバー NVR に届けます。同じ映像を見る人が何人いても、回線には 1 本だけ流れ、見ていない拠点や VLAN には流さないこと、大阪の回線 A が切れても配信と録画が回線 B で続くことがゴールです。

*Diagram: 朝礼のライブ配信とカメラの映像を、見る拠点にだけ 1 本ずつ届ける (お題 30 の構成 · RP は本社、配信は見る拠点にだけ流れる)*

LIVE-SRV · 10.1.100.50 → 239.10.1.1\
NVR（録画） · 239.20.2.1 を受信\
HQ-ACC1・HQ-PC1 · Vlan10 で配信を受信\
HQ-CORE · RP 10.0.255.110（Lo1） · PIM スパースモード · IGMP の ACL（239.10/16） · 10.0.37.0/28 で拠点へ\
OSA-RT（大阪） · A 回線が主・B が予備 · 利用者 VLAN 10 で受信 · カメラ VLAN 40\
OSA-CAM1 · 10.2.40.21 → 239.20.2.1\
NGY-RT（名古屋） · NGY-PC1 が受信\
RP は本社の 10.0.255.110（239.0.0.0/8）。最初は RP を通る共有ツリー、流れ始めると送信元からの最短ツリー（SPT）へ\
回線 A が切れると、ユニキャストの経路と一緒に RPF も回線 B へ移る（回線 B にも PIM が要る）

マルチキャストのルーティングは PIM スパースモードで、RP（集約点）は本社 HQ-CORE の Loopback1（10.0.255.110）に静的に決めます（239.0.0.0/8 のグループだけ）。受信する PC は IGMP で参加を知らせ、最初は RP を通る共有ツリーで届き、流れ始めると送信元から最短の経路（SPT）に切り替わります。ユニキャストの経路は OSPF（エリア 0）で、大阪は回線 A が主、回線 B が予備（cost 100）です。マルチキャストは送信元へのユニキャストの経路（RPF）で受ける向きが決まるので、回線 A が切れると配信も回線 B に移ります。

本社の利用者は VLAN 10（10.1.10.0/24）、サーバーは VLAN 100（10.1.100.0/24）、大阪は利用者が 10.2.10.0/24・カメラが 10.2.40.0/24、名古屋は 10.3.10.0/24 です。本社と拠点の回線は 10.0.37.0/28（HQ-CORE—OSA-RT の回線 A 10.0.37.0/30・回線 B 10.0.37.4/30、HQ-CORE—NGY-RT 10.0.37.8/30）、ループバックは 10.0.255.110〜113 です。

### 機器と配線

機器：HQ-CORE（L3 スイッチ）、HQ-ACC1・OSA-SW（L2 スイッチ）、OSA-RT・NGY-RT（ルーター）、LIVE-SRV・NVR・OSA-CAM1（サーバー。OSA-CAM1 はカメラの代わり）、HQ-PC1・HQ-PC2・OSA-PC1・NGY-PC1（PC）。テンプレート「お題 30 マルチキャスト（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-CORE | Gi1/0/5 ・ Gi1/0/6 | LIVE-SRV ・ NVR | Ethernet0 |
| 2 | HQ-CORE | Gi1/0/4 | HQ-ACC1 | Gi0/1 |
| 3 | HQ-ACC1 | Fa0/1 ・ Fa0/2 | HQ-PC1 ・ HQ-PC2 | Ethernet0 |
| 4 | HQ-CORE | Gi1/0/1 ・ Gi1/0/2 | OSA-RT | Gi0/0 ・ Gi0/2 |
| 5 | HQ-CORE | Gi1/0/3 | NGY-RT | Gi0/0 |
| 6 | OSA-RT | Gi0/1 | OSA-SW | Gi0/1 |
| 7 | OSA-SW | Fa0/1 ・ Fa0/5 | OSA-PC1 ・ OSA-CAM1 | Ethernet0 |
| 8 | NGY-RT | Gi0/1 | NGY-PC1 | Ethernet0 |

### 要件

配信の仕組み

1. HQ-CORE・OSA-RT・NGY-RT で ip multicast-routing を有効にし、マルチキャストを通すインターフェース（機器間リンク・利用者とサーバーの VLAN・カメラの VLAN・RP のループバック）すべてに PIM スパースモード
2. RP は HQ-CORE の Loopback1（10.0.255.110）。3 台とも静的に指定し、対象は 239.0.0.0/8 だけ（ACL-MCAST-GROUPS）。Loopback1 は OSPF で広告する
3. ユニキャストは OSPF（エリア 0、MD5）。大阪の回線 B は cost 100（予備）。回線 B にも PIM を入れ、回線 A が切れたら配信も回線 B へ移るようにする

受信の制限

1. 利用者の VLAN（本社 VLAN 10、大阪 VLAN 10、名古屋の LAN）で参加できるのは 239.10.0.0/16（朝礼の配信）だけ（ip igmp access-group ACL-IGMP-USERS）。カメラのグループに利用者の PC が参加しても流さない
2. カメラの映像は本社の NVR（VLAN 100）だけが受ける

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| HQ-CORE | Loopback0 10.0.255.111、Loopback1 10.0.255.110（RP）、Gi1/0/1 10.0.37.1/30（回線 A）・Gi1/0/2 10.0.37.5/30（回線 B）・Gi1/0/3 10.0.37.9/30（名古屋）、Vlan10 10.1.10.1/24（Gi1/0/4 は HQ-ACC1 へのトランク）、Vlan100 10.1.100.1/24（Gi1/0/5・6） |
| OSA-RT | Loopback0 10.0.255.112、Gi0/0 10.0.37.2/30（回線 A）・Gi0/2 10.0.37.6/30（回線 B）、Gi0/1.10 10.2.10.1/24・Gi0/1.40 10.2.40.1/24 |
| NGY-RT | Loopback0 10.0.255.113、Gi0/0 10.0.37.10/30、Gi0/1 10.3.10.1/24 |
| OSA-SW | トランク Gi0/1（10・40）、Fa0/1〜4 は VLAN 10、Fa0/5〜8 は VLAN 40 |
| LIVE-SRV ・ NVR | 10.1.100.50・10.1.100.60/24、GW 10.1.100.1 |
| HQ-PC1 ・ HQ-PC2 | 10.1.10.11・10.1.10.12/24、GW 10.1.10.1 |
| OSA-PC1 ・ OSA-CAM1 | 10.2.10.11/24・10.2.40.21/24、GW は各 .1 |
| NGY-PC1 | 10.3.10.11/24、GW 10.3.10.1 |

マルチキャストの値：

| 項目 | 値 |
| --- | --- |
| グループ | 朝礼の配信 239.10.1.1（送信元 LIVE-SRV）、カメラ 239.20.2.1（送信元 OSA-CAM1） |
| RP | ip access-list standard ACL-MCAST-GROUPS（permit 239.0.0.0 0.255.255.255）、ip pim rp-address 10.0.255.110 ACL-MCAST-GROUPS（3 台とも） |
| IGMP の制限 | ip access-list standard ACL-IGMP-USERS（permit 239.10.0.0 0.0.255.255）を、HQ-CORE の Vlan10・OSA-RT の Gi0/1.10・NGY-RT の Gi0/1 に ip igmp access-group |
| 受信する端末（PC・サーバーのペイン） | HQ-PC1・OSA-PC1・NGY-PC1 は igmp join 239.10.1.1、NVR は igmp join 239.20.2.1（HQ-PC2 は参加しない） |
| OSPF | プロセス 1、エリア 0、MD5、passive-interface default、機器間は point-to-point。HQ-CORE は 10.0.37.0/28・10.0.255.110/31・10.1.10.0/24・10.1.100.0/24 |

### 進める順番

1. ユニキャスト：アドレス・VLAN・トランク・OSPF（どの PC からも LIVE-SRV と NVR に ping が通るところまで）
2. ip multicast-routing と PIM（show ip pim neighbor で HQ-CORE から OSA-RT が 2 つ、NGY-RT が 1 つ）
3. RP と ACL-MCAST-GROUPS（show ip pim rp mapping で 3 台とも 10.0.255.110）
4. 受信する端末で igmp join → 送信元から ping でグループに送り、返事が来る PC を確かめる
5. IGMP の制限 → 確認項目 → 障害試験

### つまずきやすい点

- PIM は、送信元から受信者までの経路上のすべてのインターフェース（ループバックの RP も）に要る。1 か所でも抜けると、その先には届かない
- RPF：マルチキャストは「送信元へのユニキャストの経路が向いているインターフェース」からしか受けない。回線 B に PIM がないと、回線 A が切れたとき ping は通るのに配信だけ止まる
- RP の指定はすべてのルーターで同じにする。指定のないルーターは参加を RP に伝えられない（受信側のルーターが共有ツリーを作れない）
- ACL-MCAST-GROUPS を 239.10.0.0/16 だけにすると、カメラの 239.20.2.1 には RP がなく、NVR に届かない
- IGMP の制限の ACL は、標準 ACL ならグループのアドレスを書く（送信元ではない）
- 受信する端末が igmp join していないと、ルーターはその VLAN に流さない（show ip igmp groups に出ない）

### 考えてみよう

答えは「解答例」タブのお題 30 の最後にあります。

1. 配信が全拠点に流れる（デンスモード）のではなく、PIM スパースモードと RP で「見る拠点にだけ」流すのはなぜですか。
2. 利用者の VLAN に ip igmp access-group を付けるのはなぜですか。
3. 大阪の回線 B にも PIM を入れておかないと、回線 A が切れたときに何が起きますか（RPF の考え方で）。

### 変更課題

名古屋の警備室の PC（NGY-PC1）でも、大阪倉庫のカメラ（239.20.2.1）を見ることになりました。名古屋だけで、カメラのグループのうち 239.20.2.1 だけを許可してください。本社と大阪の利用者 VLAN は今までどおり朝礼の配信だけです。

- 確かめ方：NGY-PC1 で igmp join 239.20.2.1 のあと、NGY-RT の show ip igmp groups に 239.20.2.1 が出て、show ip mroute 239.20.2.1 の送り先（Outgoing interface list）に Gi0/1 が入る
- ヒント：直すのは NGY-RT の ACL-IGMP-USERS だけ（ACL は機器ごとにあるので、ほかの拠点には効きません）。RP やマルチキャストの経路は変えなくてよい

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 30」シートにあります。

## お題 31 自営の広域網を MPLS にする（LDP・BGP フリーコア・ルートリフレクター 2 台・OSPF の仮想リンク・EIGRP の名前付きモード）

当社は東京・大阪・名古屋を結ぶ自営の広域網（AS 65000）を持っています。拠点の経路は BGP で運び、コアのルーター（P）は BGP を持たずにラベル（MPLS）だけで転送します。BGP の全メッシュをやめてルートリフレクター（RR1・RR2）を 2 台置き、どちらが止まっても経路が届くようにします。名古屋のコア（NGY-CORE）はエリア 0 に直接つながらないので仮想リンクでつなぎ、大阪の拠点は EIGRP の名前付きモードで受けます。本社・大阪・名古屋 DC2 のどの組み合わせでも通信でき、traceroute にコアの中が見えないことがゴールです。

*Diagram: 自営の広域網を MPLS に：コアは BGP を持たず、PE と RR 2 台で拠点の経路を運ぶ (お題 31 の構成 · BGP フリーコアと RR 2 台、名古屋は仮想リンク、大阪は EIGRP)*

RR1 · cluster 10.0.255.130\
RR2 · cluster 10.0.255.130\
HQ-CORE · AS 65001 · eBGP\
PE-TKY · LDP・iBGP · AS 65000\
P-TKY · LDP · BGP なし\
P-OSA · LDP・BGP なし · 仮想リンク\
PE-OSA · EIGRP ⇔ BGP · 再配布\
PE-DC2 · エリア 2 · 10.20.10.0/24\
NGY-CORE · エリア 1・2 · 仮想リンク\
OSA-RT · EIGRP 名前付き · HMAC-SHA-256\
OSA-L3 · EIGRP（従来形式）\
PE は RR1・RR2 と Loopback0 で iBGP（next-hop-self）。P はラベルで転送するだけで、拠点の経路を持たない\
NGY-CORE はエリア 0 につながっていないので P-OSA との間に仮想リンク（MD5）。大阪は PE-OSA で EIGRP と BGP を再配布

コアの IGP は OSPF（エリア 0。NGY-CORE と P-OSA の間はエリア 1、NGY-CORE と PE-DC2 の間はエリア 2）で、ループバックどうしが届くようにします。ラベルは LDP で配り、P は mpls ldp autoconfig、PE はコア側のインターフェースに mpls ip を入れます。PE は RR1・RR2 と Loopback0 で iBGP を張り（next-hop-self）、RR は同じクラスター ID（10.0.255.130）を使います。本社（HQ-CORE、AS 65001）は PE-TKY と eBGP、名古屋 DC2 は PE-DC2 が直接 network で広告、大阪は OSA-RT と PE-OSA が EIGRP（名前付きモード、HMAC-SHA-256 の認証）で経路を交換し、PE-OSA が EIGRP と BGP を相互に再配布します。OSA-RT の先の OSA-L3 は従来形式の EIGRP 100 です。

コアの機器間リンクは 10.0.39.0/24（/30 ずつ）、ループバックは 10.0.255.131〜139、拠点との接続は 10.0.39.100/30（本社）・10.0.39.104/30（大阪）です。拠点の LAN は本社 10.1.10.0/24、大阪 10.2.10.0/24（OSA-RT と OSA-L3 の間は 10.2.255.0/30）、名古屋 DC2 10.20.10.0/24 です。

### 機器と配線

機器：PE-TKY・P-TKY・P-OSA・PE-OSA・NGY-CORE・PE-DC2・RR1・RR2・OSA-RT（ルーター）、HQ-CORE・OSA-L3（L3 スイッチ）、HQ-PC1・OSA-PC1（PC）、DC2-SRV（サーバー）。テンプレート「お題 31 MPLS コア（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-CORE | Gi1/0/1 | PE-TKY | Gi0/0 |
| 2 | HQ-CORE | Gi1/0/5 | HQ-PC1 | Ethernet0 |
| 3 | PE-TKY | Gi0/1 | P-TKY | Gi0/0 |
| 4 | P-TKY | Gi0/1 ・ Gi0/2 | P-OSA ・ RR1 | Gi0/0 |
| 5 | P-OSA | Gi0/1 ・ Gi0/2 ・ Gi0/3 | PE-OSA ・ NGY-CORE ・ RR2 | Gi0/1 ・ Gi0/0 ・ Gi0/0 |
| 6 | PE-OSA | Gi0/0 | OSA-RT | Gi0/0 |
| 7 | OSA-RT | Gi0/1 | OSA-L3 | Gi1/0/1 |
| 8 | OSA-L3 | Gi1/0/5 | OSA-PC1 | Ethernet0 |
| 9 | NGY-CORE | Gi0/1 | PE-DC2 | Gi0/1 |
| 10 | PE-DC2 | Gi0/0 | DC2-SRV | Ethernet0 |

### 要件

コア

1. OSPF：コアの機器間とループバックをエリア 0（NGY-CORE と P-OSA の間はエリア 1、NGY-CORE と PE-DC2 の間はエリア 2）。エリア 0 は MD5（キー 1）
2. エリア 2 をエリア 0 につなぐため、P-OSA と NGY-CORE の間に仮想リンク（エリア 1 経由、MD5 キー 1）
3. LDP：router-id は Loopback0（force）。P（P-TKY・P-OSA・NGY-CORE）は mpls ldp autoconfig、PE はコア側のインターフェースに mpls ip
4. P は BGP を動かさない（拠点の経路を持たない）。PE は no mpls ip propagate-ttl で、traceroute にコアの中を見せない

BGP

1. PE（PE-TKY・PE-OSA・PE-DC2）は RR1・RR2 の両方と Loopback0 で iBGP（AS 65000、next-hop-self）
2. RR1・RR2 は PE を route-reflector-client にし、クラスター ID は 10.0.255.130。RR どうしも iBGP を張る
3. 本社：HQ-CORE（AS 65001）と PE-TKY が eBGP、HQ-CORE は 10.1.10.0/24 を広告。名古屋 DC2：PE-DC2 が 10.20.10.0/24 を広告

大阪

1. OSA-RT と PE-OSA は EIGRP の名前付きモード（MINATO、AS 100）。PE-OSA 向けのインターフェースは HMAC-SHA-256（Minato#Eigrp39）で認証し、ほかは passive を基本にする
2. OSA-L3 は従来形式の EIGRP 100（OSA-RT と隣接）
3. PE-OSA は EIGRP の大阪の経路（10.2.0.0/16 の /24 まで）だけを BGP に入れ、BGP の経路を EIGRP に入れる（metric 1000000 10 255 1 1500）

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| PE-TKY | Loopback0 10.0.255.135、Gi0/1 10.0.39.1/30（P-TKY）、Gi0/0 10.0.39.101/30（HQ-CORE） |
| P-TKY | Loopback0 10.0.255.133、Gi0/0 10.0.39.2/30、Gi0/1 10.0.39.5/30（P-OSA）、Gi0/2 10.0.39.13/30（RR1） |
| P-OSA | Loopback0 10.0.255.134、Gi0/0 10.0.39.6/30、Gi0/1 10.0.39.9/30（PE-OSA）、Gi0/2 10.0.39.21/30（NGY-CORE、エリア 1）、Gi0/3 10.0.39.17/30（RR2） |
| PE-OSA | Loopback0 10.0.255.136、Gi0/1 10.0.39.10/30、Gi0/0 10.0.39.105/30（OSA-RT） |
| NGY-CORE | Loopback0 10.0.255.137（エリア 1）、Gi0/0 10.0.39.22/30（エリア 1）、Gi0/1 10.0.39.25/30（エリア 2） |
| PE-DC2 | Loopback0 10.0.255.138（エリア 2）、Gi0/1 10.0.39.26/30、Gi0/0 10.20.10.1/24 |
| RR1 ・ RR2 | Loopback0 10.0.255.131・10.0.255.132、Gi0/0 10.0.39.14/30・10.0.39.18/30 |
| HQ-CORE | Gi1/0/1 10.0.39.102/30（no switchport）、Vlan10 10.1.10.1/24、bgp router-id 10.0.255.139 |
| OSA-RT | Gi0/0 10.0.39.106/30、Gi0/1 10.2.255.1/30、eigrp router-id 10.2.255.1 |
| OSA-L3 | Gi1/0/1 10.2.255.2/30、Vlan10 10.2.10.1/24 |
| HQ-PC1 ・ OSA-PC1 ・ DC2-SRV | 10.1.10.11・10.2.10.11・10.20.10.10/24、GW は各 .1 |

ルーティングの値：

| 項目 | 値 |
| --- | --- |
| OSPF | router ospf 1、router-id は Loopback0、network はインターフェースごとに 0.0.0.0、area 0 authentication message-digest、機器間は point-to-point と message-digest-key 1 md5 Minato#Ospf1 |
| 仮想リンク | P-OSA：area 1 virtual-link 10.0.255.137 と area 1 virtual-link 10.0.255.137 message-digest-key 1 md5 Minato#Ospf1。NGY-CORE：area 1 virtual-link 10.0.255.134 と同じ鍵 |
| LDP | mpls ldp router-id Loopback0 force。P は router ospf 1 に mpls ldp autoconfig、PE はコア側に mpls ip。PE に no mpls ip propagate-ttl |
| BGP（PE） | router bgp 65000、router-id は Loopback0。neighbor 10.0.255.131・10.0.255.132 remote-as 65000、update-source Loopback0、next-hop-self。PE-TKY は neighbor 10.0.39.102 remote-as 65001、PE-DC2 は network 10.20.10.0 mask 255.255.255.0 |
| BGP（RR） | router bgp 65000、bgp cluster-id 10.0.255.130。PE 3 台を remote-as 65000・update-source Loopback0・route-reflector-client。相手の RR を remote-as 65000・update-source Loopback0 |
| BGP（HQ-CORE） | router bgp 65001、router-id 10.0.255.139、neighbor 10.0.39.101 remote-as 65000、network 10.1.10.0 mask 255.255.255.0 |
| EIGRP（名前付き） | router eigrp MINATO → address-family ipv4 unicast autonomous-system 100。af-interface default で passive-interface、PE-OSA 向けは no passive-interface と authentication mode hmac-sha-256 Minato#Eigrp39。OSA-RT は Gi0/1 も no passive。network 10.0.39.104 0.0.0.3（OSA-RT は 10.2.0.0 0.0.255.255 も）、eigrp router-id |
| 再配布（PE-OSA） | ip prefix-list PL-OSA seq 5 permit 10.2.0.0/16 le 24、route-map RM-EIGRP-TO-BGP（match ip address prefix-list PL-OSA）。BGP で redistribute eigrp 100 route-map RM-EIGRP-TO-BGP。EIGRP の topology base で redistribute bgp 65000 metric 1000000 10 255 1 1500。BGP に bgp redistribute-internal（ルートリフレクターから iBGP で受けた本社と DC2 の経路を EIGRP に出すため。IOS は既定では iBGP の経路を IGP に再配布しない） |
| EIGRP（OSA-L3） | router eigrp 100、eigrp router-id 10.2.255.2、network 10.2.0.0 0.0.255.255、passive-interface Vlan10 |

### 進める順番

1. コアのアドレスと OSPF（エリア 0・1・2）、仮想リンク（PE-TKY から PE-DC2 のループバックに届くところまで）
2. LDP（show mpls ldp neighbor でコアの隣接がそろう）
3. RR1・RR2 と PE の iBGP、HQ-CORE と PE-TKY の eBGP、PE-DC2 の network
4. 大阪の EIGRP（名前付きと従来形式）と PE-OSA の再配布
5. 確認項目 → 障害試験

### つまずきやすい点

- 仮想リンクはエリア 0 の延長なので、エリア 0 の認証（MD5）がかかる。仮想リンクにも message-digest-key を入れないと上がらない（%OSPF-4-ERRRCV … OSPF\_VL0）
- PE のコア側に mpls ip がないと、その PE にはラベルが配られず、P がラベルを外して IP で転送しようとする。P は拠点の経路を持たないので、そこで捨てられる（BGP も OSPF も正常に見える）
- iBGP の next-hop-self を忘れると、PE-TKY が受けた 10.20.10.0/24 の次ホップが外の 10.0.39.x のままになる（PE 間ではループバックを次ホップにする）
- PE と RR の iBGP は update-source Loopback0 を両端に入れる。片方の RR とだけ張れていると、その RR が止まった瞬間に経路が消える（BGP の hold time の 180 秒あとに）
- RR を 2 台にするときは同じ cluster-id にする（同じ経路を互いに反射し合わない）
- EIGRP の名前付きモードと従来形式は、AS 番号と K 値が同じなら隣接できる。認証はインターフェース（af-interface）ごと
- no mpls ip propagate-ttl を入れないと、traceroute に P の 10.0.39.x が見える

### 考えてみよう

答えは「解答例」タブのお題 31 の最後にあります。

1. コアの P に BGP を持たせない（BGP フリーコア）と、何がうれしいですか。それでも拠点の通信が P を通れるのはなぜですか。
2. ルートリフレクターを 2 台にし、クラスター ID をそろえるのはなぜですか。
3. 名古屋（エリア 2）をエリア 0 につなぐのに仮想リンクが必要なのはなぜですか。

### 変更課題

本社に新しい VLAN 20（10.1.20.0/24）ができました。大阪と名古屋 DC2 から届くようにしてください。VLAN の機器はまだないので、HQ-CORE の Loopback20（10.1.20.1/24）を代わりにします。

- 確かめ方：OSA-PC1 と DC2-SRV から 10.1.20.1 に ping が通る。PE-OSA の show ip bgp 10.1.20.0 で経路が見え、P-OSA の show ip route 10.1.20.0 は「not in table」のまま
- ヒント：変えるのは HQ-CORE だけ（BGP の network。経路表と同じ長さで）。コアの P や RR は触りません

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 31」シートにあります。

## お題 32 広島営業所の WAN の QoS（マーキングと信頼境界・LLQ・CBWFQ・シェーピング・ポリシング、iperf3 で帯域を確かめる）

広島に営業所を開き、キャリアの IP-VPN（契約 50 Mbps）で本社とつなぎます。回線は本社側が 1 Gbps、広島側が 50 Mbps で、キャリアは契約の 50 Mbps を超えた分を捨てます（ポリシング）。NAS の夜間バックアップや大きなファイルの送受信で回線が埋まっても、ソフトフォンの声が途切れず、業務システムと Web 会議が使えることがゴールです。帯域は iperf3 で測って確かめます。

*Diagram: 広島営業所：LAN の入口で印を付け、WAN の出口で整形して優先する (お題 32 の構成 · LAN の入口で印を付け、WAN の出口で整形して優先する)*

本社のサーバー · BIZ-SRV .20（業務） · FILE-SRV .30（バックアップ） · VC-SRV .40（Web 会議）\
HQ-CORE · OSPF エリア 0 · HQ-PC1 10.1.10.21\
HQ-WAN · 入口 PM-LAN-IN（印を付ける） · 出口 広島あてを 47.5M に整形 · 中は PM-WAN-QUEUE · 1 Gbps\
CARRIER · キャリアの IP-VPN · 広島は 50 Mbps · 超えたら捨てる\
HRS-RT · 入口 PM-LAN-IN（印を付ける） · バックアップは 20M で police · 出口 47.5M に整形 · 中は PM-WAN-QUEUE\
HRS-SW · mls qos · 上り Gi0/1 trust dscp\
HRS-PC1・PC2 · ソフトフォン・業務 · Web 会議\
HRS-NAS · 夜間のバックアップ\
印（DSCP）：EF 電話・CS3 呼制御・AF41 Web 会議・AF31 業務・CS1 バックアップ・ほかは 0（端末の印は信じない）\
PM-WAN-QUEUE：EF は 2000 kbps まで最優先（LLQ）、CS3 2%・AF41 20%・AF31 40%・CS1 5%・ほか 25%（CBWFQ）\
整形は送る側の出口で効く：広島 → 本社は HRS-RT、本社 → 広島は HQ-WAN

通信の種類は、LAN から入ってくるところ（HRS-RT の Gi0/0 と HQ-WAN の Gi0/0）で ACL を使って見分け、DSCP の印を付けます。端末が自分で付けた印は信じません（どのクラスにも当たらない通信は 0 に戻す）。WAN への出口では、親のポリシーで契約より少し下の 47.5 Mbps に整形（シェーピング）し、キャリアに捨てられる前に自分のルーターで待たせます。その中の子のポリシーで、電話（EF）を 2 Mbps まで最優先（LLQ）にし、残りを用途ごとの割合（CBWFQ）で分けます。本社の HQ-WAN は回線が 1 Gbps なので、広島あての通信だけを選んで 47.5 Mbps に整形します。QoS は「送る側の出口」で効くので、行き（広島 → 本社）は HRS-RT、帰り（本社 → 広島）は HQ-WAN で設定します。

広島は 10.9.0.0/16 です（LAN 10.9.10.0/24。.1 が HRS-RT、.5 が HRS-SW）。リンクは 10.0.48.0/30（HQ-CORE と HQ-WAN）・10.0.48.4/30（HQ-WAN と CARRIER）・10.0.48.8/30（CARRIER と HRS-RT）、ループバックは 10.0.255.81（HQ-CORE）・10.0.255.82（HQ-WAN）です。CARRIER はキャリアの IP-VPN の代わりで、広島側の 50 Mbps の契約を、両方向とも 50 Mbps のポリシングで模擬します（片道の遅延 6 ミリ秒はテンプレートで設定済み）。

### 機器と配線

機器：HQ-CORE（L3 スイッチ）、HQ-WAN・HRS-RT（ルーター）、CARRIER（ルーター。キャリアの IP-VPN の代わり）、HRS-SW（L2 スイッチ）、BIZ-SRV・FILE-SRV・VC-SRV・HRS-NAS（Linux。業務システム・ファイルサーバー・Web 会議・NAS の代わりで、iperf3 のサーバーが動いている）、HQ-PC1・HRS-PC1・HRS-PC2（PC）。テンプレート「お題 32 WAN の QoS（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-CORE | Gi1/0/5 ・ Gi1/0/6 ・ Gi1/0/7 ・ Gi1/0/8 | BIZ-SRV ・ FILE-SRV ・ VC-SRV ・ HQ-PC1 | Ethernet0 |
| 2 | HQ-CORE | Gi1/0/1 | HQ-WAN | Gi0/0 |
| 3 | HQ-WAN | Gi0/1 | CARRIER | Gi0/0 |
| 4 | CARRIER | Gi0/1 | HRS-RT | Gi0/1 |
| 5 | HRS-RT | Gi0/0 | HRS-SW | Gi0/1 |
| 6 | HRS-SW | Fa0/1 ・ Fa0/2 ・ Gi0/2 | HRS-PC1 ・ HRS-PC2 ・ HRS-NAS | Ethernet0 |

### 要件

分類とマーキング（LAN の入口）

1. HRS-RT の Gi0/0（広島の LAN から）と HQ-WAN の Gi0/0（本社から）の input で、通信を ACL で見分けて DSCP を付ける（下の表）。どれにも当たらない通信は DSCP 0 に戻す（端末が付けた印は信じない）
2. HRS-SW は mls qos を有効にし、HRS-RT への上り（Gi0/1）だけ DSCP を信頼する。PC と NAS のポートは信頼しない（信頼境界）

WAN の出口（シェーピングとキューイング）

1. WAN のクラスは DSCP で分ける：EF（電話）・CS3（呼制御）・AF41（Web 会議）・AF31（業務システム）・CS1（バックアップ）・そのほか
2. 子のポリシー PM-WAN-QUEUE：EF は 2000 kbps まで最優先（LLQ）、CS3 は 2%、AF41 は 20%、AF31 は 40%、CS1 は 5%、そのほかは 25% で fair-queue（CBWFQ）
3. 親のポリシー PM-WAN-OUT：HRS-RT は Gi0/1 から出る全部を 47.5 Mbps（契約の 95%）に整形し、中に PM-WAN-QUEUE。HQ-WAN は広島あて（10.9.0.0/16）だけを 47.5 Mbps に整形し、中に PM-WAN-QUEUE。どちらも WAN 側のインターフェースの output
4. HRS-RT の Gi0/1 に回線の帯域（bandwidth 50000）を入れる

バックアップと経路

1. HRS-NAS と FILE-SRV の間のバックアップ（CS1）は、入口のマーキングと同時に 20 Mbps でポリシングする（超えた分は捨てる。バーストは 1 秒分）
2. 本社の HQ-CORE と HQ-WAN は OSPF（エリア 0、MD5）。HQ-WAN は広島（10.9.0.0/16）への静的ルートを OSPF に再配布する。HRS-RT はデフォルトルートを CARRIER に向ける

確かめ方

1. iperf3 で帯域を測る：1 本だけなら両方向とも 43〜47.5 Mbit/s、バックアップは 20 Mbit/s 弱
2. 混雑時（HRS-NAS から iperf3 を 3 本バックグラウンドで流す）でも、電話（call）は両方向とも loss 0%、業務システムは 12 Mbit/s 以上、Web 会議（UDP 4 Mbit/s）は loss なし

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| HQ-CORE | Loopback0 10.0.255.81、Gi1/0/1 10.0.48.1/30（no switchport）、Vlan10 10.1.10.1/24（Gi1/0/8）、Vlan100 10.1.100.1/24（Gi1/0/5〜7） |
| HQ-WAN | Loopback0 10.0.255.82、Gi0/0 10.0.48.2/30、Gi0/1 10.0.48.6/30（CARRIER、1 Gbps） |
| CARRIER | Gi0/0 10.0.48.5/30（本社）、Gi0/1 10.0.48.9/30（広島） |
| HRS-RT | Gi0/0 10.9.10.1/24（LAN）、Gi0/1 10.0.48.10/30（CARRIER、50 Mbps） |
| HRS-SW | Vlan10 10.9.10.5/24、ip default-gateway 10.9.10.1。Gi0/1・Gi0/2・Fa0/1〜2 は VLAN 10 のアクセス（使わない Fa0/3〜8 は VLAN 998 にして shutdown） |
| サーバー（Linux） | BIZ-SRV 10.1.100.20、FILE-SRV 10.1.100.30、VC-SRV 10.1.100.40（/24、GW 10.1.100.1）。iperf3 -s が待ち受け済み（VC-SRV はポート 3478） |
| 端末 | HQ-PC1 10.1.10.21（GW .1）、HRS-PC1 10.9.10.11・HRS-PC2 10.9.10.12・HRS-NAS 10.9.10.50（Linux。/24、GW 10.9.10.1） |

設定の値：

| 項目 | 値 |
| --- | --- |
| 分類の ACL（HRS-RT） | ACL-QOS-VOICE：permit udp 10.9.0.0 0.0.255.255 any range 16384 32767（RTP）。ACL-QOS-SIGNAL：permit udp と permit tcp 10.9.0.0 0.0.255.255 any eq 5060（SIP）。ACL-QOS-MEETING：permit udp 10.9.0.0 0.0.255.255 host 10.1.100.40 range 3478 3481。ACL-QOS-BUSINESS：permit tcp 10.9.0.0 0.0.255.255 host 10.1.100.20。ACL-QOS-BACKUP：permit ip host 10.9.10.50 host 10.1.100.30 |
| 分類の ACL（HQ-WAN） | 同じ名前で、送信元と宛先を入れ替える（例：permit udp any 10.9.0.0 0.0.255.255 range 16384 32767、permit tcp host 10.1.100.20 10.9.0.0 0.0.255.255、permit ip host 10.1.100.30 host 10.9.10.50） |
| マーキング（PM-LAN-IN、Gi0/0 の input） | class-map match-any CM-IN-VOICE・CM-IN-SIGNAL・CM-IN-MEETING・CM-IN-BUSINESS・CM-IN-BACKUP（それぞれ match access-group name ACL-QOS-…）。set dscp ef・cs3・af41・af31・cs1。CM-IN-BACKUP は police cir 20000000 bc 2500000 conform-action transmit exceed-action drop も。class-default は set dscp default |
| WAN のクラス（両ルーター） | class-map match-any CM-VOICE（match dscp ef）・CM-SIGNAL（cs3）・CM-MEETING（af41）・CM-BUSINESS（af31）・CM-BULK（cs1） |
| PM-WAN-QUEUE（子） | CM-VOICE priority 2000、CM-SIGNAL bandwidth percent 2、CM-MEETING bandwidth percent 20、CM-BUSINESS bandwidth percent 40、CM-BULK bandwidth percent 5、class-default bandwidth percent 25 と fair-queue |
| PM-WAN-OUT（親、Gi0/1 の output） | HRS-RT：class class-default に shape average 47500000 と service-policy PM-WAN-QUEUE。HQ-WAN：ip access-list extended ACL-TO-HRS（permit ip any 10.9.0.0 0.0.255.255）、class-map match-any CM-TO-HRS（match access-group name ACL-TO-HRS）、class CM-TO-HRS に shape average 47500000 と service-policy PM-WAN-QUEUE |
| HRS-RT の Gi0/1 | bandwidth 50000（kbps） |
| HRS-SW | mls qos、Gi0/1 に mls qos trust dscp。Fa0/1・Fa0/2・Gi0/2 は trust なし、速度と duplex は自動のまま |
| OSPF（HQ-CORE・HQ-WAN） | プロセス 1、router-id はループバック、エリア 0、area 0 authentication message-digest。リンク（Gi1/0/1・Gi0/0）は ip ospf network point-to-point と ip ospf message-digest-key 1 md5 Minato#Ospf1、passive-interface default でリンクだけ隣接。HQ-CORE は 10.0.48.0/30・ループバック・10.1.10.0/24・10.1.100.0/24、HQ-WAN は 10.0.48.0/30 とループバック |
| 静的ルート | HQ-WAN：ip route 10.9.0.0 255.255.0.0 10.0.48.5、OSPF に redistribute static subnets。HRS-RT：ip route 0.0.0.0 0.0.0.0 10.0.48.9 |
| iperf3 | サーバー：iperf3 -s -D（BIZ-SRV・FILE-SRV・HRS-NAS は 5201、VC-SRV は -p 3478）、firewalld でポートを許可済み。クライアント：iperf3 -c 宛先 ［-t 秒］［-R 逆向き］［-P 本数］［-u -b 帯域 UDP］［-p ポート］［--dscp 値］。Linux は行の末尾に & でバックグラウンド、PC は start /b。止めるのは pkill iperf3（NAS は止めたあと iperf3 -s -D で待ち受けに戻す） |

CARRIER はキャリアの機器の代わりで、次の設定をそのまま入れます。広島側（Gi0/1）は両方向とも 50 Mbps を超えた分を捨てます（バーストは 10 ミリ秒分の 62500 バイト）。本社側（Gi0/0）は 1 Gbps のまま制限しません。

```
hostname CARRIER
policy-map CONTRACT-50M
 class class-default
  police cir 50000000 bc 62500 conform-action transmit exceed-action drop
interface GigabitEthernet0/0
 description HQ (1 Gbps)
 ip address 10.0.48.5 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 description HIROSHIMA (50 Mbps)
 ip address 10.0.48.9 255.255.255.252
 service-policy input CONTRACT-50M
 service-policy output CONTRACT-50M
 no shutdown
ip route 10.1.0.0 255.255.0.0 10.0.48.6
ip route 10.0.255.0 255.255.255.0 10.0.48.6
ip route 10.9.0.0 255.255.0.0 10.0.48.10
```

### 進める順番

1. サーバーと端末のアドレス、CARRIER、HQ-CORE・HQ-WAN の OSPF と静的ルート、HRS-RT・HRS-SW（HRS-PC1 から BIZ-SRV と HQ-PC1 に ping が通るところまで）
2. QoS を入れる前に測っておく：HRS-PC1 で iperf3 -c 10.1.100.20 と -R、HRS-NAS で負荷（下の確認項目の 3 本）を流して HRS-PC1 で call 10.1.10.21。どこで捨てられているか（CARRIER の show policy-map interface Gi0/1）も見ておく
3. LAN の入口：分類の ACL、class-map、PM-LAN-IN を Gi0/0 の input に。HRS-SW の mls qos と trust
4. WAN の出口：WAN のクラス、PM-WAN-QUEUE（子）、PM-WAN-OUT（親）を Gi0/1 の output に。HRS-RT の bandwidth。HQ-WAN も同じように
5. 確認項目 → 障害試験。最後に HRS-NAS の iperf3 を止めて待ち受けに戻す

### つまずきやすい点

- 子のポリシー（PM-WAN-QUEUE）を直接ポートに付けると、出口は 1 Gbps のままで混まないので、キューが働かない。キャリアのポリシングで声も含めて区別なく捨てられ、TCP も再送で 40 Mbit/s を切る。親で契約より少し下に整形して、混雑を自分のルーターの中に作る
- shape average の単位は bps。47500 と書くと 47.5 kbps になる。show policy-map interface の target shape rate で確かめる
- bandwidth percent・shape average percent の基準：子の percent は親の shape の値（47.5 Mbps）、親の percent はインターフェースの bandwidth。bandwidth を入れ忘れると 1 Gbps が基準になる（shape average percent 95 が 950 Mbps）
- 本社側の整形を忘れると、本社 → 広島の向きだけ声が途切れる。QoS は向きごとに、送る側の出口で効く。HQ-WAN は 1 Gbps のほかの拠点もつなぐので、広島あてだけをクラスで選んで整形する
- priority 2000 は混雑時の上限で、超えた EF は捨てられる。Web 会議のように帯域の大きい通信を EF に入れると、声も一緒に捨てられる
- ポリシングの bc（バースト）が小さすぎると、TCP がまとめて送る分が超過になって捨てられ、CIR よりずっと遅くなる（bc 1500 は 1 パケット分）。ここでは CIR の 1 秒分（20000000 ÷ 8 = 2500000 バイト）
- mls qos を有効にすると、trust のないポートで受けた DSCP は 0 になる。端末のポートは信頼しない（ルーターの入口で付け直す）が、上りには trust dscp を入れないと、本社から届いた EF も 0 に書き換わる
- 速度と duplex を片側だけ固定すると、もう片側（自動）は半二重になり、遅くなる（全二重の側に CRC エラー、半二重の側に late collision が増える）。固定するなら両側とも、自動なら両側とも

### 考えてみよう

答えは「解答例」タブのお題 32 の最後にあります。

1. 契約は 50 Mbps なのに、シェーピングを 47.5 Mbps（95%）にするのはなぜですか。シェーピングをしないと、LLQ の優先は効きますか。
2. マーキングを LAN の入口（ルーターの Gi0/0 の input）で行い、端末が付けた DSCP を信じないのはなぜですか。
3. 本社の HQ-WAN では、Gi0/1 から出る全部ではなく広島あてだけを整形するのはなぜですか。

### 変更課題

広島の回線を 100 Mbps に増速しました。キャリアは次の設定に変えたと連絡がありました（CARRIER に configure terminal で入れてください）。両方向とも 85 Mbit/s 以上出るように、こちらのルーターを直してください。

```
policy-map CONTRACT-100M
 class class-default
  police cir 100000000 bc 125000 conform-action transmit exceed-action drop
interface GigabitEthernet0/1
 description HIROSHIMA (100 Mbps)
 no service-policy input CONTRACT-50M
 no service-policy output CONTRACT-50M
 service-policy input CONTRACT-100M
 service-policy output CONTRACT-100M
```

- 確かめ方：HRS-NAS から iperf3 -c 10.1.100.20 と iperf3 -c 10.1.100.20 -R が、どちらも 85〜95 Mbit/s（キャリアだけ変えた段階では 45 Mbit/s ほどのまま）
- ヒント：両方の PM-WAN-OUT の shape average を契約の 95%（95000000）に。HRS-RT の Gi0/1 の bandwidth も 100000 に。LLQ や CBWFQ の割合（percent）はそのまま使えます

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 32」シートにあります。

## お題 33 グループ共通網の MPLS L3VPN（VRF・RD と RT・VPNv4 とルートリフレクター・as-override・共通サービスへの経路漏らし・管理用 VRF）

港（MINATO）の情報システム部が、グループ会社の港北ロジ（LOGI）と一緒に使う「グループ共通網」を作ります。網は 1 つでも、会社ごとに経路を分けて（VRF）、お互いの通信が混ざらないようにします。どちらの会社からも、共通サービス（SH-SRV の NTP など）には届くようにし、網の機器は業務の経路とは別の管理用の経路（管理用 VRF）から運用します。網の中は MPLS で、会社の経路は PE だけが持ちます（P は会社の経路を知らない）。

*Diagram: グループ共通網：VRF で会社ごとに分け、RT で共通サービスにだけつなぐ (お題 33 の構成 · VRF で会社ごとに分け、RT で共通サービスにだけつなぐ)*

MN-TKY · 港 東京本社（AS 65110）\
LG-TKY · 港北ロジ 東京本部\
PE-TKY · VRF MINATO 10.0.255.142:10 · VRF LOGI 10.0.255.142:20 · as-override\
P-CORE · P（LDP） · VPNv4 のルートリフレクター\
PE-OSA · VRF MINATO 10.0.255.143:10 · VRF LOGI 10.0.255.143:20 · as-override\
MN-OSA · 港 大阪支店（AS 65110）\
LG-OSA · 港北ロジ 大阪拠点\
PE-DC · VRF SHARED · 10.0.255.144:90\
SH-SRV · 共通サービス（NTP）\
OOB-SW・NMS・ADM-PC · VRF MGMT · 10.0.54.128/25\
RT：MINATO 65000:10、LOGI 65000:20 は export・import。SHARED は 65000:90 を export、10 と 20 を import（経路漏らし）\
転送：外側 LDP のラベル（出口の PE まで）＋内側 VPN ラベル（出口の PE の VRF）。P-CORE は会社の経路を知らない\
管理用 VRF MGMT：Gi0/3（全ルーター）で NTP・syslog・SSH（vrf-also）

VRF は、ルーターの中に別々のルーティングテーブルを作る仕組みです。PE は VRF ごとの経路に RD（区別するための番号）を付けて VPNv4 の経路にし、RT（どの VRF に取り込むかの印）を付けて MP-BGP で配ります。受け取った PE は、自分の VRF の import の RT と一致する経路だけを取り込みます。会社ごとに RT を分ければ経路は混ざらず、共通サービスの VRF とだけ RT を交換すれば「両方の会社から共通サービスへ」の経路漏らしになります（会社どうしはつながらない）。転送はラベルを 2 段使います。外側は LDP のラベル（出口の PE まで）、内側は VPN ラベル（出口の PE が、どの VRF のどの経路かを見分ける）です。

アドレスは、コアのリンクが 10.0.54.0/30・.4/30・.8/30、ループバックが 10.0.255.141〜144、管理用 VRF が 10.0.54.128/25 です。港の LAN は 10.1.10.0/24（東京本社）・10.2.10.0/24（大阪支店）、港の PE-CE のリンクは 10.0.54.32/30・.36/30、港北ロジの LAN は 172.21.1.0/24（東京本部）・172.21.10.0/24（大阪拠点）、港北ロジの PE-CE は 172.21.250.0/30・.4/30、共通サービスは 10.16.100.0/24 です。

### 機器と配線

機器：P-CORE（ルーター。コアの P とルートリフレクター）、PE-TKY・PE-OSA・PE-DC（ルーター。PE）、MN-TKY・MN-OSA（ルーター。港の CE）、LG-TKY・LG-OSA（ルーター。港北ロジの CE）、MN-PC1・MN-PC2・LG-PC1・LG-PC2・ADM-PC（PC）、SH-SRV・NMS（Linux。共通サービスの NTP、管理用の NTP と syslog の受け口）、OOB-SW（L2 スイッチ。管理用のアウトオブバンド）。テンプレート「お題 33 MPLS L3VPN と VRF（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | P-CORE | Gi0/0 ・ Gi0/1 ・ Gi0/2 | PE-TKY ・ PE-OSA ・ PE-DC | Gi0/0 |
| 2 | PE-TKY | Gi0/1 ・ Gi0/2 | MN-TKY ・ LG-TKY | Gi0/0 |
| 3 | PE-OSA | Gi0/1 ・ Gi0/2 | MN-OSA ・ LG-OSA | Gi0/0 |
| 4 | MN-TKY ・ LG-TKY ・ MN-OSA ・ LG-OSA | Gi0/1 | MN-PC1 ・ LG-PC1 ・ MN-PC2 ・ LG-PC2 | Ethernet0 |
| 5 | PE-DC | Gi0/1 | SH-SRV | Ethernet0 |
| 6 | P-CORE ・ PE-TKY ・ PE-OSA ・ PE-DC | Gi0/3 | OOB-SW | Fa0/1 ・ Fa0/2 ・ Fa0/3 ・ Fa0/4 |
| 7 | OOB-SW | Fa0/7 ・ Fa0/8 | NMS ・ ADM-PC | Ethernet0 |

### 要件

コア（P と PE）

1. P-CORE と 3 台の PE は OSPF（プロセス 1、エリア 0、MD5）で、リンクとループバック（/32）だけを交換する。リンクは ip ospf network point-to-point
2. コアのリンクは LDP（mpls ip）。LDP の router-id はループバック（mpls ldp router-id Loopback0 force）
3. BGP（AS 65000）は VPNv4 だけを使う（no bgp default ipv4-unicast）。P-CORE をルートリフレクターにし、3 台の PE とループバックどうしでつなぐ（update-source Loopback0）。VPNv4 では RT を運ぶ拡張コミュニティを送る（send-community extended）
4. P-CORE は会社の経路を持たない（VRF なし。P-CORE の show ip route に 10.1.10.0 も 172.21.1.0 もない）

VRF（会社ごとの経路）

1. PE-TKY・PE-OSA に VRF MINATO（港）と LOGI（港北ロジ）、PE-DC に VRF SHARED（共通サービス）。RD は「PE のループバック:番号」（MINATO 10、LOGI 20、SHARED 90）
2. RT：MINATO は 65000:10 を export・import、LOGI は 65000:20 を export・import。SHARED は 65000:90 を export。MINATO と LOGI は 65000:90 も import し、SHARED は 65000:10 と 65000:20 を import する（共通サービスへの経路漏らし。港と港北ロジのあいだはつながらない）
3. 港（MINATO）は PE と CE が eBGP。CE は 2 拠点とも AS 65110（同じ AS）なので、PE は as-override で相手の AS を自分の AS に置き換えて広告する
4. 港北ロジ（LOGI）は PE と CE が静的ルート（PE は VRF の静的ルートで拠点の LAN へ、CE はデフォルトルートを PE へ）
5. 各 VRF の BGP（address-family ipv4 vrf）で redistribute connected（PE-CE のリンクと共通サービスの LAN）。LOGI は redistribute static も
6. 拠点の CE は、共通サービスの SH-SRV（10.16.100.10）を NTP サーバーにする

管理用 VRF（P-CORE と 3 台の PE）

1. VRF MGMT（RD なし）を作り、Gi0/3 を入れる（10.0.54.131〜134/25）。管理の通信（NTP・syslog・SSH）は MGMT を通す
2. NTP は NMS（10.0.54.140）、syslog も NMS に送る（どちらも vrf MGMT）。時刻は日本時間で表示する
3. ADM-PC（10.0.54.150）から SSH でログインできる。VTY の ACL（ACL-VTY）に 10.0.54.128/25 を足し、VRF から来た接続にも ACL を使う（vrf-also）

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| P-CORE | Loopback0 10.0.255.141、Gi0/0 10.0.54.1/30、Gi0/1 10.0.54.5/30、Gi0/2 10.0.54.9/30、Gi0/3 10.0.54.131/25（VRF MGMT） |
| PE-TKY | Loopback0 10.0.255.142、Gi0/0 10.0.54.2/30、Gi0/1 10.0.54.33/30（VRF MINATO）、Gi0/2 172.21.250.1/30（VRF LOGI）、Gi0/3 10.0.54.132/25（VRF MGMT） |
| PE-OSA | Loopback0 10.0.255.143、Gi0/0 10.0.54.6/30、Gi0/1 10.0.54.37/30（VRF MINATO）、Gi0/2 172.21.250.5/30（VRF LOGI）、Gi0/3 10.0.54.133/25（VRF MGMT） |
| PE-DC | Loopback0 10.0.255.144、Gi0/0 10.0.54.10/30、Gi0/1 10.16.100.1/24（VRF SHARED）、Gi0/3 10.0.54.134/25（VRF MGMT） |
| MN-TKY ・ MN-OSA | Gi0/0 10.0.54.34/30 ・ 10.0.54.38/30、Gi0/1 10.1.10.1/24 ・ 10.2.10.1/24 |
| LG-TKY ・ LG-OSA | Gi0/0 172.21.250.2/30 ・ 172.21.250.6/30、Gi0/1 172.21.1.1/24 ・ 172.21.10.1/24 |
| 端末 | MN-PC1 10.1.10.11、MN-PC2 10.2.10.11、LG-PC1 172.21.1.11、LG-PC2 172.21.10.11（/24、GW は .1）。ADM-PC 10.0.54.150/25（GW なし） |
| サーバー（Linux） | SH-SRV 10.16.100.10/24（GW .1。chronyd が 10.0.0.0/8 と 172.21.0.0/16 に NTP を返す）。NMS 10.0.54.140/25（chronyd が 10.0.54.128/25 に NTP を返し、rsyslog が 10.0.54.x から受けたログを /var/log/network/core.log に書く）。どちらも設定済み |

設定の値：

| 項目 | 値 |
| --- | --- |
| VRF（PE-TKY・PE-OSA） | vrf definition MINATO：rd 10.0.255.142:10（PE-OSA は 10.0.255.143:10）、address-family ipv4 に route-target export 65000:10、route-target import 65000:10、route-target import 65000:90。vrf definition LOGI：rd …:20、export 65000:20、import 65000:20 と 65000:90 |
| VRF（PE-DC） | vrf definition SHARED：rd 10.0.255.144:90、export 65000:90、import 65000:10 と 65000:20 |
| VRF MGMT（4 台） | vrf definition MGMT（description Out-of-band management）、address-family ipv4 だけ（RD なし）。Gi0/3 に vrf forwarding MGMT |
| OSPF・LDP | router ospf 1、router-id はループバック、リンクの /30 とループバック /32 をエリア 0、area 0 authentication message-digest。リンクは ip ospf message-digest-key 1 md5 Minato#Ospf1 と mpls ip。mpls ldp router-id Loopback0 force |
| BGP（P-CORE） | router bgp 65000、bgp router-id 10.0.255.141、no bgp default ipv4-unicast、neighbor 10.0.255.142〜144 remote-as 65000・update-source Loopback0。address-family vpnv4 で各 neighbor に activate・send-community extended・route-reflector-client |
| BGP（PE） | neighbor 10.0.255.141 remote-as 65000・update-source Loopback0、address-family vpnv4 で activate と send-community extended。address-family ipv4 vrf MINATO：redistribute connected、neighbor（CE）remote-as 65110・activate・as-override。address-family ipv4 vrf LOGI：redistribute connected・redistribute static。PE-DC は address-family ipv4 vrf SHARED に redistribute connected |
| CE（港） | router bgp 65110、bgp router-id は LAN の .1、network 10.1.10.0（大阪は 10.2.10.0）mask 255.255.255.0、neighbor（PE）remote-as 65000 |
| CE・PE の静的ルート（港北ロジ） | LG-TKY・LG-OSA：ip route 0.0.0.0 0.0.0.0 172.21.250.1（大阪は .5）。PE-TKY：ip route vrf LOGI 172.21.1.0 255.255.255.0 172.21.250.2。PE-OSA：ip route vrf LOGI 172.21.10.0 255.255.255.0 172.21.250.6 |
| 管理（4 台） | clock timezone JST 9 0、service timestamps log datetime msec localtime show-timezone、ntp server vrf MGMT 10.0.54.140、logging host 10.0.54.140 vrf MGMT、ip access-list standard ACL-VTY に 15 permit 10.0.54.128 0.0.0.127、line vty 0 4 に access-class ACL-VTY in vrf-also |
| CE の NTP | ntp server 10.16.100.10 |

### 進める順番

1. コア：P-CORE と PE のループバック・リンク・OSPF（P-CORE の show ip route に 3 台のループバック /32）、LDP（show mpls ldp neighbor が 3 台）
2. BGP：P-CORE をルートリフレクターにして VPNv4 だけでつなぐ（show bgp vpnv4 unicast all summary が 3 台とも Established。この時点では PfxRcd は 0）
3. VRF：PE に VRF MINATO・LOGI・SHARED（RD と RT）、PE-CE のインターフェースを VRF に入れ（vrf forwarding を入れるとアドレスが消えるので、そのあとでアドレスを入れる）、CE の設定と PE-CE の BGP・静的ルート
4. 確認：拠点どうし、共通サービスへの ping、会社どうしは届かないこと。traceroute のラベル
5. 管理用 VRF：Gi0/3 と NTP・syslog・VTY。ADM-PC から SSH、NMS のログ
6. 確認項目 → 障害試験

### つまずきやすい点

- インターフェースに vrf forwarding を入れると、そのインターフェースの IP アドレスが消える。VRF に入れてからアドレスを入れ直す
- RD は経路を区別するだけで、どの VRF に入るかは RT で決まる。export と import の RT が合っていないと、BGP が Established でも経路が入らない。PE は、どの VRF も import しない RT の経路を受け取ったときに捨てる（ルートリフレクターは捨てない）
- RT は拡張コミュニティで運ぶので、VPNv4 の neighbor には send-community extended が要る（activate すると自動で入る。消すと RT のない経路になり、受け取った PE で捨てられる）
- 港の 2 拠点は同じ AS 65110。PE がそのまま広告すると、受け取った CE は AS パスに自分の AS を見つけて捨てる（ループ防止）。PE で as-override（相手の AS を自分の AS 65000 に置き換える）。CE 側で allowas-in にする方法もある
- 経路漏らしは両方向が要る。共通サービス側（SHARED）が会社の RT を import しないと、行きの経路はあっても戻りの経路がなく、ping が返らない
- VPNv4 の経路の次ホップは相手の PE のループバックで、そこまでの LSP（LDP のラベル）がないと、経路はあるのに通信が落ちる（コアの P は VPN ラベルを知らない）。ループバックは /32 で OSPF に載せる
- 管理用 VRF に入れたインターフェースへの通信は、VRF のルーティングテーブルで返事をする。ntp server・logging host にも vrf MGMT を付けないと、グローバルの表を探して届かない
- access-class を vrf-also なしで付けると、VRF のインターフェースから来た SSH は ACL に関係なく拒否される

### 考えてみよう

答えは「解答例」タブのお題 33 の最後にあります。

1. RD と RT は、それぞれ何のための値ですか。RD だけでは会社を分けられないのはなぜですか。
2. 港の CE は 2 拠点とも AS 65110 です。as-override がないと、何が起きますか。
3. 管理の通信（NTP・syslog・SSH）を VRF MGMT に分けるのはなぜですか。

### 変更課題

港北ロジの大阪に、新しい LAN 172.21.20.0/24 ができました。港北ロジの東京から届くようにしてください（港の拠点からは今までどおり届かないこと）。新しい LAN の機器はまだないので、LG-OSA の Loopback20（172.21.20.1/24）を代わりにします。

- 確かめ方：LG-PC1 から 172.21.20.1 に ping が通り、MN-PC1 からは通らない。PE-TKY の show ip route vrf LOGI 172.21.20.0 で BGP の経路が見え、P-CORE の show ip route 172.21.20.0 は「not in table」
- ヒント：港北ロジの CE はデフォルトルートを PE に向けているので、CE の経路の設定は要りません。PE-OSA に VRF の静的ルートを足すと、redistribute static で VPNv4 に乗ります

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 33」シートにあります。

## お題 34 経路の出し入れを設計どおりに絞る（distribute-list・prefix-list・route-map・area filter-list・offset-list）

本社の HQ-CORE には、データセンター棟（OSPF エリア 0）、研究所（OSPF エリア 20）、川崎倉庫（EIGRP。主回線と予備回線の 2 本）、取引先（BGP）がつながっています。全部の経路を全部に配ると、研究所の実験ネットが社内に見えたり、倉庫のカメラのネットワークが外から届いたり、取引先に社内の経路を渡したりしてしまいます。「どの経路を、どこまで広げるか」を、場所に合った道具で絞ります。

*Diagram: HQ-CORE の境目ごとに、合った道具で経路の出し入れを絞る (お題 34 の構成 · HQ-CORE と 4 つの相手、境目ごとのフィルター)*

DC-RT（OSPF エリア 0） · DC-SRV・管理ネット 10.18.99 · distribute-list in で倉庫を入れない\
LAB-RT（OSPF エリア 20） · LAB-PC・実験ネット 10.19.99 · 実験ネットはエリアの外に出さない\
HQ-CORE（ABR・ASBR） · area 20 filter-list in・out · OSPF ⇄ EIGRP の再配布（route-map） · タグ 110・100 でループを防ぐ\
LOG-RT（EIGRP 100） · 倉庫 10.22.0.0/16・CAM · カメラ 10.22.200 は外に出さない\
PARTNER（AS 65062） · 受けるのは 172.30.1・172.30.2 · 出すのは 10.1.50（公開）だけ\
エリア 0\
エリア 20\
主回線\
予備回線（両端の offset-list で +1000）\
eBGP\
HQ-PC（VLAN 10）と WEB-SRV（VLAN 50 の公開セグメント）は HQ-CORE の直下

| 道具 | 止めるもの | 効く範囲 | このお題 |
| --- | --- | --- | --- |
| area filter-list（OSPF の ABR） | エリアの境目で作る Type 3（エリア間の経路） | out：そのエリアから外へ。in：ほかのエリアからそのエリアへ。外部経路（Type 5）は止まらない | エリア 20 の実験ネットを外へ出さない。DC の管理ネットをエリア 20 に入れない |
| distribute-list in（OSPF） | その機器のルーティングテーブルに入れること | その機器だけ。LSA は届くので、ほかの機器には影響しない | DC-RT に倉庫の経路を入れない |
| route-map（再配布） | 再配布する経路の選択とタグ | 再配布するその機器 | OSPF → EIGRP は LAN（/16〜/24）だけ。タグでループを防ぐ |
| distribute-list out・in（EIGRP） | ネイバーに送る・ネイバーから受ける経路 | そのプロセス（インターフェースごとにも絞れる） | 倉庫のカメラのネットワークを倉庫の外へ出さない |
| offset-list（EIGRP） | 経路は止めず、メトリックを足す | 指定した向きとインターフェース | 予備回線を「主回線が切れたときだけ」にする |
| prefix-list・distribute-list（BGP のネイバー） | ネイバーから受ける・ネイバーに送る経路 | そのネイバーだけ | 取引先から受けるのは 2 つだけ、出すのは公開セグメントだけ |

prefix-list は「ネットワーク番号」と「長さ」の両方で選べます。10.0.0.0/8 だけなら長さ 8 の 10.0.0.0/8 そのものしか合いません。ge と le を付けると、その範囲の中の長さで選べます（10.0.0.0/8 ge 16 le 24 は、10.x.x.x のうち長さ 16〜24 のもの）。どの行にも合わないものは最後に暗黙の deny で捨てられるので、「この経路だけ止める」ときは最後に permit 0.0.0.0/0 le 32（全部）を置きます。

アドレスは、本社が 10.1.10.0/24（VLAN 10）・10.1.50.0/24（公開セグメント VLAN 50）、データセンター棟が 10.18.20.0/24（サーバー）・10.18.99.0/24（管理）、研究所が 10.19.1.0/24・10.19.2.0/24・10.19.99.0/24（実験ネット）、川崎倉庫が 10.22.1.0/24・10.22.200.0/24（カメラ）、リンクが 10.0.62.0/24、ループバックが 10.0.255.180〜183 です。当社の AS は 64500、取引先は AS 65062（172.30.0.0/16）です。PARTNER は取引先の機器なので、お題の値をそのまま入れます。

### 機器と配線

機器：HQ-CORE（L3 スイッチ。Catalyst 9400）、DC-RT・LAB-RT・LOG-RT（ルーター）、PARTNER（ルーター。取引先の代わり）、HQ-PC・LAB-PC・LOG-PC・CAM（PC。CAM は倉庫のカメラの代わり）、WEB-SRV・DC-SRV・PARTNER-SRV（Rocky Linux。Web）。テンプレート「お題 34 経路の出し入れ（配置のみ）」を開くと配線と端末・サーバーのアドレスまでそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-CORE | Gi1/0/1 | DC-RT | Gi0/0 |
| 2 | HQ-CORE | Gi1/0/2 | LAB-RT | Gi0/0 |
| 3 | HQ-CORE | Gi1/0/3 ・ Gi1/0/4 | LOG-RT | Gi0/0 ・ Gi0/1 |
| 4 | HQ-CORE | Gi1/0/5 | PARTNER | Gi0/0 |
| 5 | HQ-CORE | Gi1/0/6 ・ Gi1/0/7 | HQ-PC ・ WEB-SRV | Ethernet0 |
| 6 | DC-RT | Gi0/1 | DC-SRV | Ethernet0 |
| 7 | LAB-RT | Gi0/1 | LAB-PC | Ethernet0 |
| 8 | LOG-RT | Gi0/2 ・ Gi0/3 | LOG-PC ・ CAM | Ethernet0 |
| 9 | PARTNER | Gi0/1 | PARTNER-SRV | Ethernet0 |

### 要件

ネットワーク

1. HQ-CORE：VLAN 10（HQ-PC）と VLAN 50（WEB-SRV）の SVI。DC-RT・LAB-RT・LOG-RT（2 本）・PARTNER へのリンクは no switchport
2. OSPF：HQ-CORE と DC-RT はエリア 0、HQ-CORE と LAB-RT の間と研究所はエリア 20（HQ-CORE が ABR）。MD5 認証。研究所の 10.19.2.0/24 と 10.19.99.0/24、DC の 10.18.99.0/24 はループバック（point-to-point で /24 のまま広告）
3. EIGRP 100：HQ-CORE と LOG-RT（Gi1/0/3 と Gi0/0 が主回線、Gi1/0/4 と Gi0/1 が予備回線）。HQ-CORE で OSPF と EIGRP を相互に再配布する
4. BGP：HQ-CORE（AS 64500）と PARTNER（AS 65062）。HQ-CORE は 10.1.10.0/24 と 10.1.50.0/24 を network で BGP に入れる（取引先以外のネイバーを将来つなぐため）

経路の出し入れ

1. 研究所の実験ネット 10.19.99.0/24 は、エリア 20 の外に広げない（HQ-CORE の area 20 filter-list out）
2. DC の管理ネット 10.18.99.0/24 は、研究所（エリア 20）に入れない（HQ-CORE の area 20 filter-list in）
3. DC-RT のルーティングテーブルに、倉庫（10.22.0.0/16）の経路を入れない。データセンターのサーバーと倉庫は通信させない（DC-RT の distribute-list in）
4. OSPF → EIGRP の再配布は、長さ /16〜/24 の LAN だけ（/30 のリンクと /32 のループバックは渡さない）。DC の管理ネットと研究所の実験ネットも渡さない。渡した経路にタグ 110 を付ける
5. EIGRP → OSPF の再配布は、タグ 110 の経路を戻さない（ループ防止）。ほかはタグ 100 を付けて E2 で入れる
6. 倉庫のカメラのネットワーク 10.22.200.0/24 は、倉庫の外に出さない（LOG-RT の distribute-list out）
7. 倉庫と本社の間は、行きも帰りも主回線だけを使い、予備回線は主回線が切れたときだけ使う（従量課金）。両端の offset-list で予備回線側のメトリックを足す
8. 取引先から受け取るのは 172.30.1.0/24 と 172.30.2.0/24 だけ（取引先の社内用 172.30.99.0/24 とプライベートアドレスは受け取らない）。prefix-list で絞る
9. 取引先に出すのは公開セグメント 10.1.50.0/24 だけ。BGP に入れた 10.1.10.0/24 は出さない（ACL 50 の distribute-list out）

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| HQ-CORE | Vlan10 10.1.10.1/24、Vlan50 10.1.50.1/24、Gi1/0/1 10.0.62.1/30（DC-RT）、Gi1/0/2 10.0.62.5/30（LAB-RT）、Gi1/0/3 10.0.62.9/30（LOG-RT 主）、Gi1/0/4 10.0.62.13/30（LOG-RT 予備）、Gi1/0/5 10.0.62.17/30（PARTNER）、Loopback0 10.0.255.180/32 |
| DC-RT | Gi0/0 10.0.62.2/30、Gi0/1 10.18.20.1/24、Loopback0 10.0.255.181/32、Loopback1 10.18.99.1/24（管理） |
| LAB-RT | Gi0/0 10.0.62.6/30、Gi0/1 10.19.1.1/24、Loopback0 10.0.255.182/32、Loopback2 10.19.2.1/24、Loopback99 10.19.99.1/24（実験ネット） |
| LOG-RT | Gi0/0 10.0.62.10/30（主）、Gi0/1 10.0.62.14/30（予備）、Gi0/2 10.22.1.1/24、Gi0/3 10.22.200.1/24（カメラ）、Loopback0 10.0.255.183/32 |
| PARTNER（そのまま入れる） | hostname PARTNER、Gi0/0 10.0.62.18/30、Gi0/1 172.30.1.1/24、Loopback2 172.30.2.1/24、Loopback99 172.30.99.1/24、Loopback50 192.168.150.1/24。router bgp 65062（bgp router-id 172.30.1.1、neighbor 10.0.62.17 remote-as 64500、network 172.30.1.0・172.30.2.0・172.30.99.0・192.168.150.0 の各 mask 255.255.255.0） |
| 端末・サーバー（設定済み） | HQ-PC 10.1.10.11、WEB-SRV 10.1.50.10、DC-SRV 10.18.20.10、LAB-PC 10.19.1.11、LOG-PC 10.22.1.11、CAM 10.22.200.10、PARTNER-SRV 172.30.1.10（それぞれ .1 がゲートウェイ） |

設定の値：

| 項目 | 値 |
| --- | --- |
| OSPF | プロセス 1、router-id はループバック、passive-interface default（リンクだけ no passive）。MD5（キー ID 1、Minato#Ospf1）。area 0 と area 20 で authentication message-digest |
| area filter-list（HQ-CORE） | area 20 filter-list prefix PL-AREA20-OUT out（seq 5 deny 10.19.99.0/24、seq 10 permit 0.0.0.0/0 le 32）。area 20 filter-list prefix PL-AREA20-IN in（seq 5 deny 10.18.99.0/24、seq 10 permit 0.0.0.0/0 le 32） |
| distribute-list in（DC-RT） | ip prefix-list PL-DC-IN seq 5 deny 10.22.0.0/16 le 32、seq 10 permit 0.0.0.0/0 le 32。router ospf 1 で distribute-list prefix PL-DC-IN in |
| 再配布 OSPF → EIGRP（HQ-CORE） | ip prefix-list PL-LAN seq 5 permit 10.0.0.0/8 ge 16 le 24。ip prefix-list PL-NO-REDIST seq 5 permit 10.18.99.0/24、seq 10 permit 10.19.99.0/24。route-map RM-OSPF-TO-EIGRP deny 10（match ip address prefix-list PL-NO-REDIST）、permit 20（match ip address prefix-list PL-LAN、set tag 110）。router eigrp 100 で redistribute ospf 1 metric 1000000 10 255 1 1500 route-map RM-OSPF-TO-EIGRP |
| 再配布 EIGRP → OSPF（HQ-CORE） | route-map RM-EIGRP-TO-OSPF deny 10（match tag 110）、permit 20（set tag 100）。router ospf 1 で redistribute eigrp 100 subnets route-map RM-EIGRP-TO-OSPF |
| EIGRP | AS 100（クラシックモード）。LOG-RT は Gi0/2・Gi0/3 を passive |
| distribute-list out（LOG-RT） | ip prefix-list PL-LOG-OUT seq 5 deny 10.22.200.0/24、seq 10 permit 0.0.0.0/0 le 32。router eigrp 100 で distribute-list prefix PL-LOG-OUT out |
| offset-list | LOG-RT：offset-list 0 in 1000 GigabitEthernet0/1。HQ-CORE：offset-list 0 in 1000 GigabitEthernet1/0/4（0 はすべての経路） |
| BGP（HQ-CORE） | router bgp 64500、bgp router-id 10.0.255.180、network 10.1.10.0 mask 255.255.255.0、network 10.1.50.0 mask 255.255.255.0、neighbor 10.0.62.18 remote-as 65062 |
| BGP のフィルター（HQ-CORE） | ip prefix-list PL-PARTNER-IN seq 5 deny 172.30.99.0/24、seq 10 permit 172.30.0.0/16 le 24 → neighbor 10.0.62.18 prefix-list PL-PARTNER-IN in。access-list 50 permit 10.1.50.0 0.0.0.255 → neighbor 10.0.62.18 distribute-list 50 out |

サーバーの準備（済み）：WEB-SRV・PARTNER-SRV は httpd（80）。

### 進める順番

1. PARTNER の設定、各機器のアドレスと OSPF・EIGRP・BGP（フィルターなし）。HQ-CORE の show ip route で全部の経路が見えること
2. area 20 の filter-list（out・in）。DC-RT と LAB-RT の show ip route と show ip ospf database summary
3. DC-RT の distribute-list in。DC-RT の show ip route と show ip ospf database external を比べる
4. 再配布の route-map と prefix-list。LOG-RT の show ip route eigrp と show ip eigrp topology
5. LOG-RT の distribute-list out と、両端の offset-list。show ip route で主回線だけになること
6. BGP の prefix-list と distribute-list。clear ip bgp 10.0.62.18 soft で反映し、両側の show ip bgp
7. 端末どうしの ping と、主回線を止めたときの切り替わり

### つまずきやすい点

- prefix-list の最後には暗黙の deny がある。「1 つだけ止める」prefix-list に permit 0.0.0.0/0 le 32 を書き忘れると、全部止まる
- 10.0.0.0/8 だけ（ge・le なし）は 10.0.0.0/8 という経路そのものにしか合わない。中の /24 を選ぶなら ge・le
- area filter-list が止めるのは ABR が作る Type 3 だけ。ABR 自身はエリア内の経路として持ち続ける（HQ-CORE からは実験ネットに届く）。再配布した外部経路（Type 5）は止まらない
- ABR で再配布すると、filter-list で止めたつもりの経路も ABR のルーティングテーブルから再配布される。再配布の route-map でも外す
- OSPF の distribute-list in はその機器のルーティングテーブルに入れないだけ。LSA は届いていて、ほかの機器へも流れる。行き先の機器で止めると、戻りの経路もなくなり、両方向とも通信できなくなる
- EIGRP の distribute-list は、in（受ける）と out（送る）、インターフェースの指定で効く範囲が変わる。受け取る側で止めると、その先の機器には自分からは渡らない
- offset-list を片側だけに入れると、その向きだけが主回線になり、逆向きは両方の回線を使う（非対称）。両端に入れる
- offset-list の 0 は「すべての経路」。ACL の番号を書くと、その ACL に合う経路だけが対象
- BGP のフィルターを変えたら clear ip bgp ネイバー soft（in・out）で反映する。ACL・prefix-list の名前の打ち間違いに注意（存在しない名前を指定すると、意図と違う結果になる）

### 考えてみよう

答えは「解答例」タブのお題 34 の最後にあります。

1. 研究所の実験ネットは area filter-list で止め、DC-RT に倉庫の経路を入れないのは distribute-list in で止めます。止める場所と効く範囲の違いを説明してください。
2. 予備回線を止める（distribute-list）のではなく offset-list でメトリックを足すのはなぜですか。
3. OSPF から EIGRP への再配布で、/30 のリンクと /32 のループバックを渡さないのはなぜですか。

### 変更課題

本社の警備担当（HQ-PC）が、倉庫のカメラ（CAM、10.22.200.10）を見ることになりました。カメラのネットワーク 10.22.200.0/24 を HQ-CORE までは届けますが、OSPF（データセンター棟・研究所）には入れないでください。

- 確かめ方：HQ-PC から 10.22.200.10 に ping が通り、LAB-PC からは通らない。HQ-CORE の show ip route 10.22.200.0 は D（EIGRP）、LAB-RT の show ip route 10.22.200.0 は「not in table」
- ヒント：倉庫から出さないようにしている LOG-RT の PL-LOG-OUT と、HQ-CORE の EIGRP → OSPF の再配布（RM-EIGRP-TO-OSPF）の 2 か所。route-map は上から順に見るので、deny の行は permit 20 より前に

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 34」シートにあります。

## お題 35 障害対応 拠点間 WAN（問い合わせ 4 件）

お題 23 で作った「閉域網（本線）＋インターネット VPN（予備）」の WAN です。構成・アドレス・BGP の方針はお題 23のとおり（平常時は往復とも閉域網、閉域網が止まったら VPN）。

### 35-1 大阪支店が本社とつながらない

> 申告（大阪支店）：朝から大阪支店（OSA-PC1）が本社（HQ-PC1）とまったくつながらない。作業記録：昨夜、閉域網の回線工事があり、作業者が OSA-RT1 で閉域網側の BGP を止めてから工事に入った（工事は完了の連絡あり）。閉域網が止まってもインターネット VPN に切り替わるはずだった。

ヒント：原因は 1 つとは限らない。まずつなげてから、予備が効かなかった理由を調べる。

### 35-2 本社から大阪に届かない（tracert が往復する）

> 申告（本社）：本社の HQ-PC1 から大阪支店の OSA-PC1 に届かない。tracert を取ると、同じ 2 つのアドレスを行ったり来たりしている。作業記録：昨日、HQ-WAN1 の OSPF の設定を見直した。

ヒント：往復している 2 台が、それぞれ 10.2.0.0/16 をどこへ送っているか。

### 35-3 本社の WAN ルーター間の BGP が上がらない

> 申告（監視）：HQ-WAN1 と HQ-WAN2 の間の BGP がダウンしたまま（どちらでも「%BGP-5-ADJCHANGE: neighbor … Down」）。利用者からの申告はない。作業記録：先週、HQ-WAN2 の BGP のネイバーを整理し直した。

ヒント：2 台の BGP の設定を並べて比べる。どのアドレス同士でつなぐ設計か。

### 35-4 大阪からの通信がインターネット VPN を通っている

> 申告（回線の利用状況・大阪支店）：3 日前から大阪支店のインターネット回線の使用率が上がり、閉域網はほとんど使われていない。大阪の利用者からは「本社のファイルサーバーが遅い」。作業記録：3 日前に OSA-RT1 のルートマップを修正した。

ヒント：行きと帰りで通る回線が違う。BGP のベストパスはどの順で選ばれるか（weight → local preference → AS パスの長さ …）。

### 直したあとの確認

申告ごとの確認（9 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 35」シートにあります。

## お題 36 障害対応 切り替わらない ②（IPsec と経路）

回線や VPN の切り替えにまつわる問い合わせです。36-1〜36-4 はお題 26、36-5 はお題 24、36-6 はお題 23の構成・アドレス・パラメータのとおりです。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。回線の故障や機器の停止は、テンプレートを開いた時点で起きています。行きと帰りを分けて、両方向から確かめるのがこつです。

### 36-1 ISP-A の障害中、仙台から本社の返事が返ってこない

> 申告（仙台営業所）：今朝 9 時ごろから ISP-A の網内で障害（SDJ-RT1 と ISP-A の間の回線は生きている）。SDJ-RT1 は予備の Tunnel2 に切り替わっているように見えるのに、仙台の PC から本社のサーバー SRV1 に ping が返ってこない。作業記録：先月、HQ-VPN1 を新しい機器に置き換えた（設定は手で入れ直した）。

ヒント：行きと帰りを分ける。SRV1 から仙台への tracert はどこで止まるか。止まった機器から見て、Tunnel1 はどう見えているか。

### 36-2 ISP-A の障害で仙台が本社と全断

> 申告（仙台営業所）：今朝から ISP-A の網内で障害。予備の ISP-B 側に切り替わるはずが、仙台営業所が本社とまったくつながらない。ISP-B の回線自体は生きている（SDJ-RT1 の Gi0/2 は up/up、ISP-B から障害の連絡はない）。作業記録：今月、定期の VPN の事前共有キーの変更を行った（本社側・仙台側を別々の担当者が実施。HQ-VPN2 とのキーは新しく Minato#Sdj-B2027 にする手順）。

ヒント：予備のトンネルは、障害の前から上がっていたか。show logging の IKEv2 のメッセージを見る。ふだん使わない経路は、壊れていても誰も気づかない。

### 36-3 本社のケーブル交換中、仙台が本社につながらない

> 申告（情報システム部）：本社で HQ-VPN1 の LAN 側（HQ-CORE の Gi1/0/1 との間）のケーブル交換をしている間、仙台営業所から本社につながらない（作業はまだ終わっていない）。IP SLA で予備の Tunnel2 に切り替わるはずだった。作業記録：仙台の切り替えの設定（IP SLA と track）は、先月別の担当者が入れた。

ヒント：SLA は失敗を検知しているか（show track 10）。検知しているのに経路が変わらないなら、track の結果を誰が使っているか（show track の Tracked by）。

### 36-4 予備回線があるのに ISP-A の障害で全断

> 申告（仙台営業所）：今朝から ISP-A の網内で障害。仙台営業所が本社とまったくつながらない。昨日までは Tunnel1・Tunnel2 とも up で、監視でも異常はなかった。ISP-B の回線は生きている。作業記録：先月、ISP-B の回線を増速した際に、SDJ-RT1 の静的ルートを入れ直した。

ヒント：36-2 と症状は同じ。今回は IKEv2 のエラーが出ているか。Tunnel2 のパケットは、どの回線から出ていくか。

### 36-5 ハブ 1 のメンテ中、福岡だけ本社に届かない

> 申告（福岡支店）：HQ-HUB1 の定期メンテ（OS の更新で停止中）の間、福岡（FUK-PC1）から本社の HQ-PC1 に届かない。大阪・名古屋は HQ-HUB2 を通ってつながっている。HQ-HUB1 はまだ止めたまま。作業記録：福岡は先月新しく追加した拠点で、大阪の設定をもとに作った。

ヒント：クラウド 2 の DMVPN は登録できているか（show dmvpn）。トンネルが上がっているのに経路が来ないなら、その上のルーティングを見る。大阪と見比べる。

### 36-6 閉域網の工事中、大阪から本社に届かない

> 申告（大阪支店）：本社側の閉域網の回線（HQ-WAN1 と CARRIER-PE の間）の工事の間、大阪支店から本社の HQ-PC1 に届かない（工事はまだ続いている）。インターネット VPN に切り替わるはずだった。本社の HQ-PC1 から大阪への tracert は、HQ-WAN2（10.0.2.5）の先で止まる。作業記録：半年前、閉域網の BGP を入れる前に、仮の経路で大阪と本社をつないでいた時期がある。

ヒント：本社から大阪への行きは VPN に切り替わっている。大阪からの戻りは、どの経路で決まっているか。BGP の表の行頭の記号を見る。

### 直したあとの確認

申告ごとの確認（14 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 36」シートにあります。

## お題 37 障害対応 OSPF と EIGRP

本社の OSPF と子会社の EIGRP をつないだ網の問い合わせです。どれも お題 27 の構成・アドレス・パラメータのとおりです（37-1 だけは川崎に LAN を 1 つ足してあります）。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。隣接はできているか（neighbor）、経路は届いているか（route）、どこで消えているか（再配布の境界）を順に見ます。

### 37-1 川崎の新しい LAN から本社にだけ届かない

> 申告（港北ロジ 川崎）：川崎（SUB-BR2）に新しい部署用の LAN 172.21.30.0/24 を増設した（BR2-PC3 を接続）。拠点の中と港北ロジの本部（SUB-PC0）とは通信できるが、本社のサーバー SRV1 にだけ届かない。ほかの LAN は今までどおり本社と通信できる。

ヒント：HQ-INT まで経路は届いているか。届いているなら、OSPF に出すときに何で絞っているか。

### 37-2 HQ-INT の交換後、本社と港北ロジがつながらない

> 申告（情報システム部）：本社と港北ロジをつなぐ HQ-INT を新しい機器に交換した（設定は HQ-CORE の設定をひな形にして作り、アドレスなどを書き換えた）。交換後、本社から港北ロジのどの拠点にも届かない。HQ-INT と SUB-HUB の EIGRP は上がっている。

ヒント：HQ-CORE の show logging に何が出ているか。ひな形から作ったとき、書き換え忘れやすい値は何か。直したあと、その値はいつから使われるか。

### 37-3 HQ-CORE の作業のあと、港北ロジに届かない

> 申告（情報システム部）：昨夜、HQ-CORE でストレージ用にジャンボフレームを使えるようにする作業（いくつかのポートの MTU を 9000 にする）と、HQ-INT 向けのケーブルの差し替えを行った。今朝から、本社から港北ロジのどの拠点にも届かない。HQ-CORE と HQ-INT の間のリンクは up/up。

ヒント：隣接の状態が FULL でないなら、どの状態で止まっているか。EXSTART・EXCHANGE で止まるのはどんなときか。両端の show interfaces の MTU を見比べる。

### 37-4 SUB-BR2 の交換後、川崎がどこにもつながらない

> 申告（港北ロジ 川崎）：川崎の SUB-BR2 を新しい機器に交換した（前の機器のコンフィグに、メーカーの推奨設定集から何行か足して作った）。交換後、川崎の BR2-PC から本部にも本社にも届かない。SUB-BR2 の Gi0/0 は up/up で、SUB-HUB への ping も通る。

ヒント：リンクと ping は問題ない。隣接ができない理由は SUB-HUB の show logging に出ている。足した「推奨設定」はどれか。

### 37-5 本部の設定の入れ直しのあと、拠点どうしも本社とも不通

> 申告（港北ロジ 情報システム）：本部の SUB-HUB の OS を上げたついでに、設定を社内の標準テンプレートから入れ直した。そのあと、新横浜（SUB-BR1）と川崎（SUB-BR2）は本部の LAN（SUB-PC0）とは通信できるが、拠点どうし、それに本社とは通信できなくなった。

ヒント：拠点は本部の LAN だけを知っていて、ほかの経路をもらっていない。経路を中継しないのはどんな設定の機器か。その標準テンプレートは何をもとにしたものか。

### 37-6 認証キーの更新のあと、新横浜だけ本部とつながらない

> 申告（港北ロジ 情報システム）：EIGRP の認証キーの更新作業（全ルーターの key chain KC-EIGRP に新しい鍵 key 2 を追加し、来週 key 1 を消す予定）を行った。作業後、新横浜（SUB-BR1）だけが本部とつながらない。作業は担当者が手分けして行った。新しい鍵の文字列は Minato#Eigrp30。

ヒント：show key chain で key 1 と key 2 の文字列を、ほかのルーターと見比べる。鍵が 2 つあるとき、いま使われているのはどちらか。

### 直したあとの確認

申告ごとの確認（12 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 37」シートにあります。

## お題 38 障害対応 BGP

ISP 2 社とつないだ BGP の問い合わせです。どれも お題 28 の構成・アドレス・パラメータのとおりです。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble（ISP-A・ISP-B・INET にも入れます。ISP の担当者に確認してもらう代わりです）。BGP は「セッション（show ip bgp summary）→ 受け取った経路 → 送った経路（advertised-routes）」の順に、両側から見ます。ポリシーを変えたら送り直し（soft clear）が要ることも忘れずに。

### 38-1 EDGE1 の保守中、外から公開 Web に届かない

> 申告（Web サービス担当）：EDGE1 の保守（電源を切っての部品交換、1 時間の予定）を始めてから、インターネットから公開 Web サーバー（PUB-WEB 192.0.2.10）に届かない（EXT-PC から確認）。PUB-WEB から外に ping しても返事が来ない。EDGE2 と ISP-B の BGP は上がっていて、ISP-B からデフォルトルートも届いている。半年前の切り替え試験では ISP-B 側に問題なく切り替わった。作業記録：先月、EDGE2 の不要な静的ルートを整理した。

ヒント：EDGE2 は自分で 192.0.2.0/24 を広告していたのか、EDGE1 の経路を中継していただけか。network コマンドで広告されるための条件は何か。

### 38-2 外からの通信が予備の ISP-B から入ってくる

> 申告（情報システム部）：ISP-B から「御社（AS 64500）宛ての通信の大半が当社経由で流れている」と連絡があった。設計では ISP-A が主回線で、ISP-B 向けには AS パスを長くして予備にしているはず。外の EXT-PC から tracert しても ISP-B（203.0.113.9）を通っている。作業記録：先月、EDGE2 の BGP の設定を作り直した。

ヒント：ISP-B が受け取った経路にプリペンドは付いているか。route-map はどちらの向きに付いているか。

### 38-3 プリペンドを増やしたのに ISP-B に伝わらない

> 申告（情報システム部）：ISP-B 経由の流入をさらに減らすため、EDGE2 の route-map RM-ISPB-OUT の set as-path prepend を 2 回から 3 回に増やした（設定は保存済み）。ISP-B に確認してもらったところ「受け取っている経路の AS パスは変わっていない（64500 が 3 つのまま）」と言われた。

ヒント：設定は正しく入っている。BGP は、ポリシーを変えたあと、いつ経路を送り直すか。

### 38-4 ISP-A との BGP が切れたまま戻らない

> 申告（情報システム部）：昨夜、ISP-A 側の設定ミスで EDGE1 と ISP-A の BGP が切れ、インターネット向けは ISP-B 経由になった。ISP-A からは「設定は戻した、こちらは正常」と連絡があったが、今朝になっても EDGE1 と ISP-A の BGP が上がらず、ISP-B 経由のまま。EDGE1 と ISP-A の間の ping は通る。

ヒント：show ip bgp summary の State の括弧の中と、show logging の BGP のメッセージを見る。相手が直しても、自分からは戻らない状態がある。

### 38-5 ISP-B のメンテナンス後、BGP が上がらない

> 申告（情報システム部）：昨夜の ISP-B の定期メンテナンスのあと、EDGE2 と ISP-B の BGP が上がらない（主回線の ISP-A は正常なので通信は止まっていない）。ISP-B からの作業案内：「メンテナンスにあわせて BGP の認証用パスワードを変更します。新しいパスワードは別途郵送のとおり」。郵送の通知：Minato#BgpB31。

ヒント：EDGE2 の show logging の TCP のメッセージ。ISP からの案内のとおりに、こちらで変えるべきものは何か。

### 38-6 ISP-B から「他社の経路を広告している」と連絡

> 申告（情報システム部）：ISP-B から「御社（AS 64500）から、御社以外の経路（100.64.1.0/24 など）が当社に広告されてきている。当社側のフィルターで落としているが、設定を確認してほしい」と連絡があった。作業記録：先週、EDGE2 の route-map RM-ISPB-OUT を整理した。

ヒント：route-map の permit の行に match がないと、どの経路に一致するか。直したあと送り直すのも忘れずに。

### 直したあとの確認

申告ごとの確認（14 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 38」シートにあります。

## お題 39 障害対応 IPv6

IPv6 に対応させてから起きた問い合わせです。39-1〜39-6 は お題 29 の構成・アドレス・パラメータのとおりです。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。IPv6 は「アドレスとゲートウェイ（ipv6config）→ 経路（OSPFv3・BGP）→ ACL → 名前」の順に確かめます。同じ通信が IPv4 ではできることが多いので、IPv4 と見比べると絞り込めます。

### 39-1 本社 1 階の PC だけ IPv6 で何も開けない

> 申告（本社 1 階の社員）：本社 1 階（HQ-ACC1 の配下）の PC1・PC2 で、IPv6 のサイト（www.example.net）も社内の SRV1 も開けなくなった。IPv4 のアドレスを直接指定すれば開ける。ipv6config を見ると、見慣れない IPv6 アドレス（2001:db8:bad:…）が付いている。作業記録：昨日、HQ-ACC1 の Fa0/8 を会議室の島ハブ用に設定し直した。

ヒント：見慣れないアドレスとゲートウェイは、どこから来た RA で作られたか。HQ-ACC1 の show ipv6 nd raguard policy HOST-PORTS で、ポリシーが付いているポートを見る。

### 39-2 横浜の PC に DHCPv6 のアドレスと DNS が来ない

> 申告（横浜営業所）：横浜営業所の YKH-PC1 で、IPv6 の名前（srv1.minato.local）が引けない。ipv6config を見ると、DHCPv6 のアドレスと DNS サーバーがなく、「DHCPv6 Server: (no reply)」になっている。IPv4 は使える。作業記録：先週、本社側の機器の更新に合わせて YKH-RT の設定を見直した。

ヒント：DHCPv6 のサーバーは HQ-CORE。YKH-RT はリクエストをどこへ中継しているか（show ipv6 dhcp interface）。そのアドレスを持つ機器はあるか。

### 39-3 IPv6 だけインターネットに出られない

> 申告（情報システム部）：本社・横浜とも、IPv6 でインターネット（www.example.net）に出られなくなった。社内の IPv6（SRV1）と IPv4 のインターネットは問題ない。作業記録：昨夜、ISP の依頼で EDGE の BGP の設定を入れ直した。

ヒント：社内のデフォルトはどこから来るはずか。EDGE の show bgp ipv6 unicast summary。neighbor の行はあるのに、IPv6 のアドレスファミリーで何が足りないか。

### 39-4 IPv6 のサイトが開けない（ping は通る）

> 申告（情報システム部）：昨日から、社内の PC で IPv6 のサイト（www.example.net）が開けない（タイムアウトする）。同じサイトへの ping（IPv6）は通る。IPv4 では開ける。作業記録：昨日、EDGE の IPv6 の ACL を「Web だけ許可する」ように見直した。

ヒント：ping の返事は echo-reply の行で通っている。Web の返事（送信元ポートが 80、宛先は PC の大きい番号のポート）はどの行に当たるか。eq www は宛先のポート。

### 39-5 横浜から IPv6 で本社に届かない

> 申告（横浜営業所）：横浜営業所の YKH-PC1 から、本社の SRV1 に IPv6 で届かない（ping がタイムアウト）。IPv4 では届く。YKH-PC1 には IPv6 のアドレスが付いている。作業記録：横浜を IPv6 の別エリアに分ける作業を、YKH-RT だけ先に済ませた。

ヒント：YKH-RT の show ipv6 ospf interface brief のエリア。隣接は、リンクの両端が同じエリアでないと上がらない。エリアを分ける作業は、両端をそろえて行う。

### 39-6 名前でサイトが開けない（アドレスなら開ける）

> 申告（情報システム部）：本社と横浜の PC で、名前（srv1.minato.local や www.example.net）でサイトが開けない（「ホストが見つからない」になる）。IPv6 のアドレスを直接指定すると開ける。作業記録：サーバー用 VLAN の IPv6 の ACL を整理した。

ヒント：名前の問い合わせは、どこへ何で行くか（SRV1 の UDP 53）。HQ-CORE の show ipv6 access-list ACL6-SERVERS で、カウンターが増えている行。

### 直したあとの確認

申告ごとの確認（12 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 39」シートにあります。

## お題 40 障害対応 マルチキャスト

朝礼の配信とカメラの映像の問い合わせです。40-1〜40-6 は お題 30 の構成・アドレス・パラメータのとおりで、受信する端末はテンプレートを開いた時点で igmp join 済みです。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。送信元から ping でグループに送ると、どの受信者に届いたかが返事で分かります（LIVE-SRV から ping 239.10.1.1、OSA-CAM1 から ping 239.20.2.1）。「受信側の参加（IGMP）→ RP への道（RP の指定と経路）→ 送信元から受信者への道（PIM と RPF）」の順に確かめます。

### 40-1 名古屋だけ朝礼の配信が見られない

> 申告（名古屋支店）：名古屋の社員だけ、全社朝礼のライブ配信（239.10.1.1）が見られない。本社と大阪では見られる。名古屋の NGY-PC1 は本社のサーバーに ping が通る。作業記録：RP のアドレスを専用のループバックに移す作業の後片付けで、名古屋の古い設定を消した。

ヒント：NGY-RT の show ip igmp groups には参加がある。参加を RP に伝えるには、RP がどこかを知っている必要がある。

### 40-2 回線工事の間、大阪で配信が見られなかった

> 申告（大阪支店）：昨夜の閉域網 A の工事（約 1 時間）の間、大阪で全社朝礼の配信が見られなかった。メールや業務システムは B 回線で問題なく使えた。工事が終わると配信も見られるようになった。

再現のしかた：HQ-CORE の Gi1/0/1（回線 A）のリンクを外す。確かめたら戻す。

ヒント：回線 A を外したときの OSA-RT の show ip rpf 10.1.100.50（どのインターフェースから受けるか）と show ip pim interface。

### 40-3 倉庫カメラの映像が NVR に届かない

> 申告（大阪倉庫）：大阪倉庫のカメラ（OSA-CAM1）を新しいカメラ用 VLAN（40）に移してから、本社の録画サーバー（NVR）に映像が届かない。朝礼の配信は大阪でも見られる。作業記録：OSA-RT にカメラ用のサブインターフェースを作り直した。

ヒント：送信元のすぐ隣のルーターは、流れ始めたことを RP に知らせる役（DR）。OSA-RT の show ip pim interface に、カメラの VLAN のインターフェースはあるか。

### 40-4 本社だけ朝礼の配信が見られない

> 申告（本社の社員）：本社の社員の PC（HQ-PC1）で全社朝礼の配信が見られない。大阪・名古屋では見られる。作業記録：本社の IGMP のフィルター用 ACL を見直した。

ヒント：HQ-CORE の show ip igmp interface Vlan10 の access group と、その ACL が許しているグループ。

### 40-5 名古屋のルーターを交換したら配信が見られない

> 申告（名古屋支店）：名古屋の NGY-RT を新しいルーター（IOS XE）に交換したら、名古屋だけ朝礼の配信が見られなくなった。ほかの通信は問題ない。設定は旧機の running-config を流し込んだ（エラーが出た行はそのままにした）。

ヒント：インターフェースには ip pim sparse-mode が入っている。ルーター全体でマルチキャストの転送を有効にする設定はあるか（show running-config | include multicast）。

### 40-6 大阪・名古屋で配信もカメラも届かない

> 申告（情報システム部）：大阪と名古屋で朝礼の配信が見られない。本社では見られる。大阪倉庫のカメラの映像も本社の NVR に届かない。作業記録：HQ-CORE の OSPF の network 文を、ループバックごとに書き直した。

ヒント：OSA-RT の show ip pim rp mapping の RP に、ユニキャストで届くか。HQ-CORE の OSPF の network 文が対象にしているループバックはどれか。

### 直したあとの確認

申告ごとの確認（11 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 40」シートにあります。

## お題 41 障害対応 ACL と NAT

41-1〜41-3 は お題 10、41-4・41-5 は お題 29、41-6 は お題 58 の構成・アドレス・パラメータのとおりで、申告に出てくる勤怠システム（KINTAI、10.1.100.20、HQ-CORE の Gi1/0/8）はテンプレートに置いてあります。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。ACL は show access-lists の行ごとのカウンター（matches）と show logging の拒否のログ（%SEC-6-IPACCESSLOGP）で、どの行に当たったかを確かめます。NAT は show ip nat translations に変換が出るかを見ます。

### 41-1 許可を足したのに派遣社員が勤怠システムを使えない

> 申告（神戸営業所）：今週から派遣社員にも勤怠システム（KINTAI、https://10.1.100.20）を使わせることになり、昨日 KOB-RT1・KOB-RT2 の ACL-CONTRACT-IN に許可を 1 行足した。ところが派遣社員の PC（KOB-PC2）から勤怠システムが開けない（業務時間内）。社員の PC（KOB-PC1）からは開ける。

ヒント：show access-lists ACL-CONTRACT-IN の行番号と、足した行の位置。番号を付けずに足した行はどこに入るか。

### 41-2 来客用ネットワークから社内のシステムが見える

> 申告（監査担当）：監査で「来客用ネットワーク（KOB-GUEST）から本社の業務システム（https://10.1.100.10）が開けてしまう」と指摘された。来客用ネットワークからは社内に入れない設計のはず。作業記録：先週、KOB-RT1・KOB-RT2 の ACL-GUEST-IN の社内向けの拒否の行を書き直した。

ヒント：show access-lists ACL-GUEST-IN の 30 の行が、書いたつもりの形で残っているか。ACL に書くのはサブネットマスクかワイルドカードか。

### 41-3 派遣社員の PC から何も使えない

> 申告（神戸営業所）：派遣社員の PC（KOB-PC2）から、業務システム（https://10.1.100.10）がまったく使えない（業務時間内）。アドレスは取れている。社員の PC は問題ない。作業記録：昨夜、KOB-RT1・KOB-RT2 の派遣社員用のサブインターフェース（Gi0/0.20）の設定を入れ直した。

ヒント：show ip interface Gi0/0.20 の Inbound access list と Outgoing access list。ACL-CONTRACT-IN の行の送信元は誰か、その向きで当たるか。

### 41-4 横浜だけ IPv4 のインターネットに出られない

> 申告（横浜営業所）：横浜営業所の YKH-PC1 から、IPv4 でインターネット（http://203.0.113.100）に出られない。IPv6（www.example.net）では出られる。本社の PC は IPv4 でも出られる。作業記録：先週、監査対応で EDGE の ACL を整理した。

ヒント：EDGE の show ip nat translations に横浜の PC が出るか。どの送信元を変換するかは何で決まるか（ACL-NAT）。

### 41-5 ポートを差し替えたら IPv4 だけインターネットに出られない

> 申告（情報システム部）：EDGE の Gi0/0（HQ-CORE 側）のポートが故障したため、昨夜ケーブルを Gi0/2 に差し替え、Gi0/0 の設定を Gi0/2 に入れ直した。今朝から、本社も横浜も IPv4 だけインターネット（http://203.0.113.100）に出られない。IPv6 のインターネットと社内の通信は問題ない。

ヒント：IPv6 と社内は通るので、経路は生きている。IPv4 のインターネットにだけ要るものは何か。Gi0/2 の設定を、パラメータシートの Gi0/0 と見比べる。

### 41-6 ACL を厳しくしたら公開 Web に届かない

> 申告（情報システム部）：昨日、セキュリティ診断の指摘を受けて、HQ-EDGE1・HQ-EDGE2 の ACL-INET-IN を厳しくした（外から始まる通信は公開 Web の HTTPS だけを許可する）。それ以来、社外の取引先（EXT）から公開 Web（https://203.0.113.6）に届かない。社内からインターネットへの通信は問題ない。

ヒント：HQ-EDGE1 の show logging の拒否のログに出る宛先のアドレス。外からの通信が ACL-INET-IN（外側のインターフェースの in）で調べられるのは、NAT で宛先を変える前か後か。HQ-EDGE2 も同じ。

### 直したあとの確認

申告ごとの確認（10 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 41」シートにあります。

## お題 42 障害対応 established と DNS

42-1 は お題 6、42-2 は お題 29、42-3〜42-5 は お題 5、42-6 は お題 58 の構成・アドレス・パラメータのとおりです。DNS サーバーは次のとおりテンプレートに置いてあります：42-1 はインターネット側の INET-DNS（192.0.2.53。来客用の DHCP で配る）、42-3〜42-5 は SRV1（10.1.100.10。intra.minato.local と srv1.minato.local を登録）、42-6 は社内の HQ-DNS（10.1.10.53、HQ-CORE の Gi1/0/7。HQ-PC1 の DNS サーバー）。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。名前の問題は「端末が使う DNS サーバー（ipconfig /all）→ 問い合わせに答えが返るか（nslookup）→ 返ってきたアドレスは正しいか → そのアドレスに届くか」の順に確かめます。

### 42-1 来客用ネットワークで名前のサイトが開けない

> 申告（総務部）：来客用ネットワーク（ゲスト VLAN）で、Web サイトを名前（http://www.example.net）で開けない。アドレス（http://192.0.2.2）を直接入れれば開ける。社員のネットワークは関係ない。作業記録：昨日、セキュリティ診断の指摘を受けて、GUEST-RT のインターネット側に「外から始まる通信を止める」ACL を入れた。

ヒント：GUEST-RT の show logging に出る拒否のログ。established は TCP の戻りだけを通す。DNS の返事は何で返ってくるか。

### 42-2 外のサイトに ping と tracert が通らない

> 申告（監視担当）：本社の監視で、インターネット側の監視対象（203.0.113.100）が昨日から「応答なし」になっている。PC から同じサイトの Web（http://203.0.113.100）は普通に見られる。tracert を取ると、EDGE（10.0.35.2）の先が \* になる。作業記録：昨日、IPv6 と同じ方針で、IPv4 にも外から始まる通信を止める ACL（ACL-INET-IN4）を EDGE の Gi0/1 に入れた。

ヒント：EDGE の show logging の拒否のログ。ping の返事と、tracert の途中のルーターからの返事は TCP か。IPv6 の ACL6-INET-IN では何を許可しているか。

### 42-3 開発部だけ名前で社内ポータルが開けない

> 申告（開発部）：開発部（2 階、VLAN 20）の PC で、社内ポータル（http://intra.minato.local）を名前で開けない（IP の http://10.1.100.10 なら開ける）。営業部（1 階）は名前で開ける。作業記録：先週、HQ-CORE1・HQ-CORE2 の開発部用の DHCP プールを、古い手順書を見ながら作り直した。

ヒント：PC2 の ipconfig /all の DNS サーバーを PC1 と比べる。そのアドレスはどこが配っているか。

### 42-4 全員、名前で社内ポータルが開けない

> 申告（情報システム部）：全員、社内ポータルを名前（http://intra.minato.local）で開けない（しばらく待ってタイムアウトになる）。IP（http://10.1.100.10）なら開ける。作業記録：昨日、DNS サーバー（SRV1）を入れ直し、名前の登録をやり直した。

ヒント：nslookup の答えのアドレスに、その機器はいるか。DNS サーバーの登録（SRV1 のサーバーのペイン）。

### 42-5 営業部だけ短い名前で開けない

> 申告（営業部）：営業部（1 階、VLAN 10）の PC で、社内ポータルを短い名前（http://intra）で開けなくなった。完全な名前（http://intra.minato.local）なら開ける。開発部は短い名前で開ける。作業記録：先週、HQ-CORE1・HQ-CORE2 の DHCP プールを VLAN ごとに見直し、要らなさそうな行を消した。

ヒント：短い名前を引くとき、PC は何を後ろに付けて問い合わせるか。PC1 と PC2 の ipconfig /all の DNS Suffix。

### 42-6 社内から自社の公開 Web が名前で開けない

> 申告（情報システム部）：社内の PC（HQ-PC1）から、自社の公開 Web を名前（https://www.minato-shoji.example）で開けない（すぐにエラーになる）。社外の取引先（EXT）からは名前で開ける。社内からも VIP のアドレス（https://10.0.3.100）なら開ける。作業記録：先週、社内 DNS サーバー（HQ-DNS）に公開 Web の名前を登録した（社外向けの DNS と同じ 203.0.113.6）。

ヒント：203.0.113.6 は HQ-EDGE1 の外側の公開用のアドレス（NAT）。社内からそのアドレスに向けると、HQ-EDGE1 はそれを公開 Web に転送するか。社内向けと社外向けで DNS の答えを変える。

### 直したあとの確認

申告ごとの確認（9 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 42」シートにあります。

## お題 43 障害対応 MTU・MSS と NHRP

43-1・43-4〜43-6 は お題 24、43-2・43-3 は お題 29 の構成・アドレス・パラメータのとおりで、申告に出てくるファイルサーバー（FILE-SRV、10.1.10.20、HQ-CORE の Gi1/0/7）と取引先（PARTNER-RT・PARTNER-WEB 203.0.113.130。ISP の Gi0/2 の先で、order.partner.example は SRV1 の DNS に登録）はテンプレートに置いてあります。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。「小さいものは通るのに大きいものが止まる」ときは MTU を疑い、ping -f -l（DF ビットを立てて大きさを指定）で通る大きさの上限を測ります。DMVPN は show dmvpn・show ip nhrp［nhs］・show logging で、登録と解決を確かめます。

### 43-1 拠点で本社のファイルのダウンロードが止まる

> 申告（情報システム部）：大阪・名古屋・福岡の各拠点で、本社のファイルサーバー（FILE-SRV、http://10.1.10.20）からのダウンロードや大きいページが途中で止まる（タイムアウト）。ping は通り、ヘッダーだけ（curl -I）なら返ってくる。作業記録：昨夜、セキュリティ診断の指摘を受けて、HQ-HUB1・HQ-HUB2 のすべてのインターフェースに no ip unreachables を入れた。

ヒント：OSA-PC1 で ping -f -l 1372 10.1.10.20 と ping -f -l 1373 10.1.10.20。大きいパケットを落としたルーターは、送信元に何を返すはずか。返せないなら、TCP の最初に何を決めておけば大きいパケットを送らせずに済むか。

### 43-2 回線切り替えのあと、取引先のサイトだけ表示されない

> 申告（情報システム部）：先週、インターネット回線を光回線の PPPoE 接続（MTU 1454）に切り替えた（サンドボックスでは EDGE の Gi0/1 と ISP の Gi0/0 の ip mtu 1454 で模擬）。切り替え後、取引先の受発注サイト（https://order.partner.example）だけ、ページが途中で止まって表示されない。ほかのサイト（http://203.0.113.100）は問題ない。取引先のサーバーには ping が届かない（取引先のファイアウォールで止めている）。

ヒント：PC1 で ping -f -l 1472 203.0.113.100 と、通る大きさの上限。取引先は ICMP を止めているので、Packet Too Big も取引先のサーバーには届かない。当社側でできることは、TCP の最初に何を伝えることか。

### 43-3 取引先のサイトにアップロードすると止まる

> 申告（営業部）：取引先の受発注サイト（https://order.partner.example）に見積書のファイルをアップロードすると、途中で止まる（タイムアウト）。サイトの閲覧やダウンロードはできる。取引先からは「当社の回線は途中に MTU 1400 の区間がある。当社の機器は Packet Too Big を正しく返している」と回答があった。作業記録：先月、EDGE に IPv4 の外から始まる通信を止める ACL（ACL-INET-IN4）を入れた（ping と tracert のために echo-reply と time-exceeded は許可してある）。

ヒント：EDGE の show logging の拒否のログに出る ICMP の (3/4) は何か。アップロードでは、大きいパケットを送るのはどちらか。

### 43-4 回線のアドレスが変わったら大阪だけつながらない

> 申告（大阪支店）：大阪支店のインターネット回線のアドレスが、ISP の設備更新で変わった（203.0.113.22 → 203.0.113.34、ゲートウェイは 203.0.113.33）。30 分前に、ISP の案内のとおり OSA-RT1 のアドレス・デフォルトルート・ACL を変更した。それ以来、大阪だけ本社ともほかの拠点ともつながらない。

ヒント：OSA-RT1 の show logging の NHRP のエラーの理由。ハブはまだ古いアドレスの登録を持っている（show ip nhrp）。その登録はいつまで残るか、すぐに消すには。

### 43-5 HQ-HUB2 の保守中、大阪だけ本社とつながらない

> 申告（大阪支店）：HQ-HUB2 の定期保守（電源を切っての作業、あと 1 時間）の間、大阪支店だけ本社とつながらない。名古屋・福岡は HQ-HUB1 経由でつながっている。作業記録：先週、OSA-RT1 の Tunnel0 の設定を入れ直した。

テンプレートを開いた時点で、HQ-HUB2 は電源が切れています。

ヒント：OSA-RT1 の show ip nhrp nhs では登録できている。EIGRP の hello（マルチキャスト）をハブへ送るには、NHRP に何が要るか。名古屋（NGY-RT1）の Tunnel0 と見比べる。

### 43-6 拠点間の通信がいつも本社経由になる

> 申告（大阪支店）：大阪と名古屋の間のテレビ会議が、先週から映像が乱れる。大阪から名古屋に tracert すると、何回取っても本社のハブ（10.0.7.1）を経由している。以前は 2 回目から名古屋に直接届いていた。作業記録：先週、HQ-HUB1・HQ-HUB2 の Tunnel の設定を整理した。

ヒント：スポーク間のトンネルは、ハブが「もっと近い道がある」と知らせ（redirect）、スポークが相手を聞き直す（shortcut）ことでできる。ハブとスポークの Tunnel の設定を見比べる。

### 直したあとの確認

申告ごとの確認（11 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 43」シートにあります。

## お題 44 障害対応 distribute-list

経路を絞るフィルター（distribute-list）を入れたあとに起きた問い合わせです。44-1・44-4 は お題 27、44-2・44-6 は お題 25、44-3 は お題 24、44-5 は お題 23 の構成・アドレス・パラメータのとおりです。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。フィルターは show ip protocols で「どのプロトコルの・どの向き（in／out）・どのインターフェース・どのリスト」かを確かめ、フィルターの手前（送る側）と後ろ（受ける側）の経路表を見比べます。ACL にも prefix-list にも、最後に「暗黙の拒否」があることを忘れずに。

### 44-1 本社から港北ロジのどの拠点にも届かない

> 申告（情報システム部）：昨日、港北ロジ本部（SUB-HUB）の回線工事のあと、SUB-HUB がデフォルトルート（0.0.0.0/0）を EIGRP に流してきたので、HQ-INT で受け取らないようにフィルターを入れた（SUB-HUB 側の設定はもう直っている）。今朝から、本社のサーバー SRV1 から港北ロジのどの拠点（SUB-PC0・BR1-PC・BR2-PC）にも届かない。

ヒント：HQ-INT の show ip protocols で、Gi0/1 の受信に付いているリスト。show ip prefix-list PL-FROM-SUB には何行あり、0.0.0.0/0 以外の経路はどの行に当たるか。

### 44-2 フィルターのあと、工場のどの端末にも本社から届かない

> 申告（情報システム部）：工場に検査装置用のネットワーク（172.30.10.0/24、工場の中だけで使う）を FAC-RTR に新設した。本社側の OSPF には広告しないよう、昨夜 FAC-BR にフィルターを入れた。今朝から、本社のサーバー SRV1 から工場の事務所の PC（FAC-PC）にも IoT 機器（FAC-IOT）にも届かない。

検査装置用のネットワーク（FAC-RTR の Loopback30、172.30.10.1/24）はテンプレートに入れてあります。

ヒント：FAC-BR の show ip protocols と show access-lists 10。ワイルドカード 0.15.255.255 は 172.16.0.0 から 172.何.255.255 までを指すか。工場のアドレス（172.20.0.0/16）はその中に入っていないか。

### 44-3 HQ-HUB2 の保守中、拠点から本社に届かない

> 申告（情報システム部）：今夜は HQ-HUB2 を保守のため停止している。停止してから、大阪・名古屋・福岡のどの拠点からも本社の HQ-PC1 に届かない（停止の前は問題なかった）。作業記録：先週、拠点から誤った経路が流れてきても本社に入らないよう、HQ-HUB1 で受け取る経路を拠点の LAN（10.2〜10.4 の /24）だけにした。

テンプレートを開いた時点で、HQ-HUB2 は電源が切れています。

ヒント：HQ-HUB1 の show ip route 10.1.10.0 と show ip protocols。distribute-list にインターフェースを書かないと、どのインターフェースで受ける経路に効くか。本社の経路は、HQ-HUB1 のどのインターフェースから EIGRP で届くか。

### 44-4 新横浜と川崎から本部にも拠点どうしにも届かない

> 申告（港北ロジ）：港北ロジ本部（SUB-HUB）から拠点（SUB-BR1・SUB-BR2）に送る経路を、本社向けの集約（10.0.0.0/8）と港北ロジの LAN（172.21.0.0/16 の中の /24）だけに絞るフィルターを入れた。そのあと、新横浜（BR1-PC）と川崎（BR2-PC）から本社の SRV1 には届くが、本部の SUB-PC0 と相手の拠点には届かない。

ヒント：SUB-BR1 の show ip route eigrp に何が届いているか。SUB-HUB の show ip prefix-list PL-TO-BR の 172.21.0.0/16 の行は、/24 の経路に当たるか（le を付けないと、どの長さだけに当たるか）。

### 44-5 閉域網の工事中、大阪から本社に届かない

> 申告（大阪支店）：今夜は閉域網（CARRIER-PE と OSA-RT1 の間）の工事で、大阪はインターネット VPN（HQ-WAN2 と OSA-RT1 の間）だけで本社とつながっているはず。ところが工事が始まってから、大阪の OSA-PC1 から本社の HQ-PC1 に届かない。VPN のトンネルと BGP は上がっている。作業記録：先月、VPN で広告する経路を本社のサーバー網だけにするため、HQ-WAN2 にフィルターを入れた。

テンプレートを開いた時点で、CARRIER-PE と OSA-RT1 の間は切れています（工事中）。

ヒント：OSA-RT1 の show ip bgp に本社の経路はあるか。HQ-WAN2 の show ip bgp で、本社の経路はどの長さで載っているか（10.1.100.0/24 という経路はあるか）。show ip bgp neighbors 10.0.2.42 advertised-routes と show access-lists 20。BGP の distribute-list の標準 ACL は、経路の何と比べるか。

### 44-6 DC から取引先のサーバーに届かない（tracert が往復する）

> 申告（情報システム部）：取引先（PARTNER）との契約の変更で、本社のサーバー網（10.1.100.0/24）から取引先のサーバーには通信させないことになり、昨日、HQ-CORE で取引先の経路を消すフィルターを入れた。今朝から DC（DC-SRV）から取引先のサーバー（PARTNER-SRV）に届かない（DC との連携は続ける必要がある）。tracert すると HQ-CORE と EDGE の間を行ったり来たりする。

ヒント：HQ-CORE と EDGE の show ip route 192.168.200.0。OSPF の distribute-list in は、LSA を止めるのか、自分の経路表に入れないだけか。経路を持たない HQ-CORE は、取引先あての通信をどこへ送るか。「通信させない」は経路と ACL のどちらで決めるものか。

### 直したあとの確認

申告ごとの確認（14 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 44」シートにあります。

## お題 45 障害対応 再配布

プロトコルの間で経路を受け渡す（再配布）ところで起きた問い合わせです。45-1・45-2・45-6 は お題 25、45-3 は お題 26、45-4 は お題 31、45-5 は お題 27 の構成・アドレス・パラメータのとおりです。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。再配布は「元のプロトコルの経路表にあるか → 再配布の行（メトリック・subnets・route-map・match）で選ばれるか → 受ける側にどの種類（E1・E2・D EX）で届くか」の順に、境界のルーターの前後で確かめます。OSPF の外部経路は show ip ospf database external で、誰がどのメトリックとタグで出したかが分かります。

### 45-1 工場からどこにも届かない

> 申告（工場）：昨夜、FAC-BR の設定を整理した（EIGRP の再配布の行が長かったので書き直した）。今朝から、工場の PC（FAC-PC）から本社にも大阪にも DC にも届かない。FAC-BR と FAC-RTR の EIGRP のネイバーは上がっている。

ヒント：FAC-RTR の show ip route に D EX の経路はあるか。FAC-BR の show running-config | section router eigrp と show ip protocols。EIGRP に OSPF の経路を入れるとき、メトリックを書かないと何になるか。

### 45-2 どこからも DC のサーバーに届かない

> 申告（情報システム部）：EDGE の OSPF の設定を見直し、デフォルトルートの広告を「静的ルートを再配布する」形にそろえた。そのあと本社・大阪・工場のどこからも DC のサーバー（DC-SRV、10.10.200.10）に届かない。DC-RTR のループバック（10.10.255.1）には届く。

ヒント：HQ-CORE の show ip route ospf にデフォルトルートはあるか。EDGE の show ip ospf database external に何が載っているか。redistribute static で、静的ルートのデフォルトは OSPF に出るか。

### 45-3 予備の ISP-B の通信量が急に増えた

> 申告（経理部）：予備の ISP-B（従量課金）の通信量が先月から急に増えたと請求で分かった。平常時は ISP-A だけを使う設計（障害の連絡は両社ともない）。利用者からの申告はない。作業記録：先月、HQ-VPN2 の OSPF の再配布の設定を見直した。

ヒント：SRV1 から仙台への tracert は、どちらの VPN ルーターを通るか。HQ-CORE の show ip route 10.8.0.0 の種類（E1・E2）とメトリック、show ip ospf database external 10.8.0.0。OSPF は E1 と E2 のどちらを先に選ぶか（メトリックの大小より先に決まる）。

### 45-4 PE-OSA の交換後、大阪から本社と DC2 に届かない

> 申告（大阪支店）：昨夜、故障した PE-OSA を新しい機器に交換した（設定はバックアップのコンフィグを見ながら打ち直した）。今朝から、大阪の OSA-PC1 から本社の HQ-PC1 にも名古屋 DC2 にも届かない。PE-OSA の BGP には本社と DC2 の経路があり、OSA-RT との EIGRP も上がっている。

ヒント：PE-OSA の show ip bgp で、本社と DC2 の経路は eBGP と iBGP のどちらで学んだものか。show ip eigrp topology に出ているか。IOS は BGP の経路を IGP に再配布するとき、iBGP で学んだ経路を既定で出すか。

### 45-5 タグの番号を直したあと、本社から港北ロジに届かない

> 申告（情報システム部）：相互再配布のタグの番号を社内の新しい規程に合わせるため、昨夜、HQ-INT の route-map を書き換えている途中で作業時間が終わり、残りは今日やることにした。今朝から、本社のサーバー SRV1 から港北ロジのどの拠点にも届かない（港北ロジから本社へは届いている）。

ヒント：HQ-INT の show route-map RM-EIGRP-TO-OSPF。deny 10 に match の行がないと、どの経路に当たるか。HQ-CORE の show ip route ospf に港北ロジの経路は届いているか。

### 45-6 工場から DC と取引先にだけ届かない

> 申告（工場）：工場の FAC-RTR に本社の不要な外部経路が入らないよう、昨夜 FAC-BR の OSPF から EIGRP への再配布を「OSPF の内部の経路だけ」にした。今朝から、工場の PC（FAC-PC）から DC（DC-SRV）と取引先（PARTNER-SRV）にだけ届かない。本社と大阪には届く。

ヒント：FAC-RTR の show ip route に、デフォルトルートと 192.168.200.0/24 はあるか。それらは OSPF の中でどの種類の経路か（HQ-CORE の show ip route）。match internal は、どの種類の経路を選ぶか。

### 直したあとの確認

申告ごとの確認（12 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 45」シートにあります。

## お題 46 障害対応 IPsec の切り替えタイマー

「切り替わるには切り替わるが、設計の秒数どおりにならない」問い合わせです。46-1〜46-4 は お題 26、46-5・46-6 は お題 24 の構成・アドレス・パラメータのとおりです。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。このお題はタイマー（IP SLA・track・DPD・EIGRP の hold time）が実際の時間で進みます。キャンバスでリンクを外す・電源を切ってから、SDJ-PC1（46-5・46-6 は OSA-PC1）で ping を 5 秒おきに打ち、何秒で戻るかを計ります。タイマーは「どの機器の・どの値が・どちら向きの切り替えに効くか」を show で確かめます。

### 46-1 HQ-VPN1 のケーブル交換中、1 分近く止まった

> 申告（仙台営業所）：昨日、HQ-VPN1 と HQ-CORE の間のケーブルを交換した（数分間の切断）。その間、仙台営業所から本社の SRV1 への通信が 1 分近く止まってから予備（Tunnel2・ISP-B）に切り替わった。設計では 15 秒以内に切り替わるはず。作業記録：先週、SDJ-RT1 の IP SLA を作り直した（監視先を確認するため）。

ヒント：SDJ-RT1 の show ip sla configuration の Operation frequency は何秒か。作り直したときに何を入れ忘れたか。

### 46-2 HQ-VPN1 の保守中、1 分間止まった

> 申告（仙台営業所）：昨夜、HQ-VPN1 を保守のため HQ-CORE から切り離した。そのとき、仙台営業所から本社の SRV1 への通信がちょうど 1 分ほど止まってから予備（Tunnel2）に切り替わった。設計では 15 秒以内。作業記録：先月、ISP-A が戻ったときの切り戻しのばたつき対策として、SDJ-RT1 の track に delay を入れた。

ヒント：SDJ-RT1 の show track 10 の Delay。delay down と delay up は、それぞれどちらへの変化を遅らせるか。ばたつき対策に要るのはどちらか。

### 46-3 ISP-A の障害で、本社からの返事が何分も来なかった

> 申告（仙台営業所）：今朝の ISP-A の網内障害（約 10 分。SDJ-RT1 と ISP-A の間の回線は生きていた）で、仙台営業所から本社の SRV1 への通信が 7 分ほど止まった。SDJ-RT1 のログでは 20 秒ほどで予備（Tunnel2）に切り替わっている。作業記録：先月、IKE の通信を減らすため HQ-VPN1 の DPD の間隔を見直した。

ヒント：行き（仙台 → 本社）は 20 秒で切り替わっている。帰り（本社 → 仙台）の経路は、どの機器が何をもとに決めているか（HQ-CORE の show ip route 10.8.0.0）。HQ-VPN1 が「Tunnel1 の相手がいない」と気づくのは何秒後か（show crypto ikev2 profile の DPD）。

### 46-4 HQ-VPN1 の保守中、つながったり止まったりを繰り返す

> 申告（仙台営業所）：今夜は HQ-VPN1 の保守中で、HQ-CORE との間のケーブルを外してある。その間、仙台から本社の SRV1 への通信が、数秒つながっては 10 秒ほど止まる、を繰り返している。SDJ-RT1 のログには TRACK の Up と Down が交互に並ぶ。作業記録：先週、SDJ-RT1 の静的ルートを整理した（不要に見えた /32 のルートを消した）。

テンプレートを開いた時点で、HQ-CORE と HQ-VPN1 の間は切れています。

ヒント：track 10 が Down になって経路が Tunnel2 に移ったあと、IP SLA の監視の ping（10.0.255.51 あて）はどこを通るか（show ip route 10.0.255.51）。監視の ping が成功すると何が起きるか。

### 46-5 HQ-HUB1 の回線障害で、拠点の切り替えに 3 分かかった

> 申告（情報システム部）：昨日の HQ-HUB1 の回線障害（ISP 側の故障で HQ-HUB1 のインターネット側が止まった）のとき、大阪・名古屋・福岡の各拠点から本社に 3 分ほど届かなかった。そのあと HQ-HUB2 経由に切り替わった。設計では 15 秒以内。作業記録：先月、HQ-HUB1 の Tunnel0 を古い設定集をもとに作り直した。

ヒント：OSA-RT1 の show ip eigrp neighbors で、10.0.7.1 の Hold（残り秒数）はいくつから数え始めているか。EIGRP の hold time は、自分と相手のどちらの設定で決まるか。

### 46-6 タイマーを短くしたのに、切り替えに 15 秒かかる

> 申告（情報システム部）：先週、HQ-HUB1 の回線障害のときの切り替えを 3 秒以内にするため、各拠点のトンネル（Tunnel0）で EIGRP の hello を 1 秒、hold を 3 秒にした。ところが今日の HQ-HUB1 の回線障害でも、拠点から本社に 15 秒ほど届かなかった。

ヒント：OSA-RT1 の show ip eigrp neighbors で、ハブ（10.0.7.1）の Hold はいくつから数え始めているか。拠点で入れた hold 3 は、誰が使う値か（HQ-HUB1 の show ip eigrp neighbors と見比べる）。

### 直したあとの確認

申告ごとの確認（12 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 46」シートにあります。

## お題 47 障害対応 QoS のスループットと方式

広島営業所の「遅い」「声が途切れる」問い合わせです。47-1〜47-6 は お題 32 の構成・アドレス・パラメータのとおりです。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。混雑は HRS-NAS で iperf3 をバックグラウンドで流して作ります（iperf3 -c 10.1.100.30 -t 120 &、iperf3 -c 10.1.100.20 -t 120 -P 2 &、iperf3 -c 10.1.100.20 -t 120 -R &。止めるのは pkill iperf3 と iperf3 -s -D）。QoS は「どこで印を付け → どの出口で整形し → どのクラスで捨てているか」を show policy-map interface のカウンター（offered rate・drop rate・exceeded）で追い、iperf3 の速さと call の loss で確かめます。call の sent は広島 → 本社、received は本社 → 広島の向きです。

### 47-1 混雑する時間帯、広島から本社への声が途切れる

> 申告（広島営業所）：NAS のバックアップや大きなファイルの送信が重なる時間帯に、本社との電話（ソフトフォン）で「広島の声が途切れる」と本社から言われる。本社から広島への声は問題ない。作業記録：先週、HRS-RT を交換して設定を入れ直した。

ヒント：HRS-RT の show policy-map interface Gi0/1 output に target shape rate は出ているか。Gi0/1 は 1 Gbps のポートで、キャリアは 50 Mbps を超えた分を捨てる（CARRIER の show policy-map interface Gi0/1 の input の exceeded）。混雑がどこで起きていれば、LLQ が働くか。

### 47-2 広島から本社の業務システムがとても遅い

> 申告（広島営業所）：今朝から、広島営業所の PC から本社の業務システム（BIZ-SRV）がとても遅い（画面が出るまで数十秒）。本社から広島へのファイル配布は普段どおりの速さ。作業記録：昨夜、回線の契約帯域（50 Mbps）に合わせて HRS-RT のシェーピングの値を見直した。

ヒント：HRS-PC1 で iperf3 -c 10.1.100.20 と -R の速さを比べる。HRS-RT の show policy-map interface Gi0/1 output の target shape rate。shape average の数字の単位は何か。

### 47-3 混雑する時間帯、本社から広島への声だけ途切れる

> 申告（広島営業所）：混雑する時間帯に「本社の人の声が途切れる」と言われる。広島から本社への声は問題ないと本社側は言っている。作業記録：先週、HQ-WAN の WAN 側インターフェースの設定を整理した。

ヒント：本社 → 広島の通信が、最初に 50 Mbps より細いところへ出ていく出口はどこか。HQ-WAN の show policy-map interface Gi0/1 output。HQ-WAN の Gi0/1 は 1 Gbps。

### 47-4 NAS の夜間バックアップが終わらない

> 申告（広島営業所）：広島営業所の NAS（HRS-NAS）から本社の FILE-SRV への夜間バックアップが、先週から朝までに終わらない。バックアップは 20 Mbps まで使ってよい設計（HRS-RT でポリシング）。作業記録：先週、HRS-RT のポリシングの設定を見直した（ほかの拠点とバーストの値をそろえた）。

ヒント：HRS-RT の show policy-map interface Gi0/0 input の CM-IN-BACKUP。police の bc は何バイトか、exceeded はどれくらい増えるか。iperf3 の Retr。TCP は一度に何バイトくらいまとめて送るか（iperf3 の Cwnd）。

### 47-5 Web 会議の時間帯、電話も会議も途切れる

> 申告（広島営業所）：Web 会議を使う時間帯に、電話（ソフトフォン）の声も Web 会議の音声・映像も途切れる（バックアップなどで回線が混んでいるとき）。作業記録：先週、Web 会議の品質を上げるため、HRS-RT で Web 会議の通信の優先度を上げた。

Web 会議は、HRS-PC2 で start /b iperf3 -c 10.1.100.40 -p 3478 -u -b 4M -t 120 を流すと再現できます。

ヒント：HRS-RT の show policy-map interface Gi0/1 output で、CM-VOICE の offered rate と b/w exceed drops、CM-MEETING のカウンター。priority 2000 は、混雑しているときに何 kbps を超えた分をどうするか。

### 47-6 NAS のバックアップが数 Mbps しか出ない

> 申告（広島営業所）：HRS-NAS から本社の FILE-SRV へのバックアップが、数 Mbps しか出ない（20 Mbps まで出るはず）。ほかの PC は普通の速さ。作業記録：先週、HRS-SW のポートの設定を「速度と全二重を固定する」社内の標準に合わせた（NAS は自動のまま）。

ヒント：HRS-NAS の ethtool eth0 の Speed と Duplex。HRS-SW の show interfaces status と show interfaces Gi0/2（duplex と、負荷をかけている間の CRC・input errors）。片側だけ固定すると、自動の側は相手をどう判断するか。

### 直したあとの確認

申告ごとの確認（10 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 47」シートにあります。

## お題 48 障害対応 VRF と MPLS L3VPN

グループ共通網（MPLS L3VPN）の問い合わせです。48-1〜48-6 は お題 33 の構成・アドレス・パラメータのとおりです。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。L3VPN は「経路が VRF に入っているか（制御）」と「ラベルで運べているか（転送）」を分けて追います。経路は show ip route vrf・show bgp vpnv4 unicast all（RD ごと）・show ip vrf detail（RT）、転送は traceroute のラベルと show mpls forwarding-table で確かめます。

### 48-1 大阪支店から本社に届かない（PE-OSA の交換後）

> 申告（港 大阪支店）：今朝から、大阪支店の PC（MN-PC2）から東京本社（MN-PC1）に届かない。大阪から共有サーバー（SH-SRV）には届く。作業記録：昨夜、故障した PE-OSA を新しい機器に交換し、設定を入れ直した（設定は手順書から写し、不要に見えた行は省いた）。

ヒント：MN-OSA の show ip bgp に本社の経路はあるか。PE-OSA は MN-OSA に何を広告しているか（show bgp vpnv4 unicast vrf MINATO neighbors 10.0.54.38 advertised-routes の Path）。MN-TKY と MN-OSA の AS 番号。

### 48-2 港北ロジの大阪拠点から東京本部に届かない

> 申告（港北ロジ 大阪拠点）：大阪拠点の PC（LG-PC2）から東京本部（LG-PC1）に届かない。東京から大阪に ping しても応答が返らない。両拠点とも共有サーバー（SH-SRV）には届く。作業記録：先週、PE-OSA の VRF LOGI の route-target を書き直した。

ヒント：PE-OSA の show ip route vrf LOGI に 172.21.1.0/24 はあるか。PE-OSA の show ip vrf detail LOGI の Import と、PE-TKY の Export の RT を比べる。PE-OSA の show bgp vpnv4 unicast all に、PE-TKY の RD（10.0.255.142:20）はあるか。

### 48-3 港北ロジだけ共有サーバーに届かない

> 申告（港北ロジ）：港北ロジの全拠点で、共有サーバー（SH-SRV）の NTP に同期できなくなり、ping も届かない。港（MINATO）の拠点からは届く。作業記録：先週、PE-DC の VRF SHARED に、来月つなぐグループ会社用の route-target（65000:30）を入れた。

ヒント：PE-TKY の show ip route vrf LOGI に 10.16.100.0/24 はあるか（行き）。PE-DC の show ip route vrf SHARED に 172.21.x はあるか（帰り）。PE-DC の show ip vrf detail SHARED の Import。

### 48-4 どの拠点からも共有サーバーに届かない

> 申告：朝から、港・港北ロジのどの拠点からも共有サーバー（SH-SRV）に届かない。拠点どうしの通信は問題ない。作業記録：昨夜、P-CORE（ルートリフレクター）の BGP の設定を整理した（使っていないように見えた send-community を消した）。

ヒント：PE-DC の show bgp vpnv4 unicast all summary の 10.0.255.141 の PfxRcd。PE-DC の show ip route vrf SHARED。PE-TKY の show bgp vpnv4 unicast vrf MINATO 10.1.10.0 の Extended Community と、P-CORE の address-family vpnv4 の neighbor の設定。

### 48-5 経路はあるのに共有サーバーに届かない

> 申告：どの拠点からも共有サーバー（SH-SRV）に届かない。PE-DC の BGP（VPNv4）は Established で、各 PE の VRF のルーティングテーブルにも 10.16.100.0/24 がある。作業記録：昨夜、PE-DC のコア側インターフェース（Gi0/0）の設定を入れ直した（説明と OSPF の設定をほかの PE にそろえた）。

ヒント：MN-TKY の traceroute 10.16.100.10 はどこで止まるか。P-CORE の show mpls ldp neighbor と show mpls forwarding-table 10.0.255.144（Outgoing Label）。PE-DC の show mpls interfaces。

### 48-6 NMS に PE-OSA のログが届かず、時刻もずれている

> 申告（運用）：NMS に PE-OSA の syslog が届かない。PE-OSA の show clock の時刻の前に \* が付き、ほかの機器と時刻がずれている。管理用 VRF からの SSH はできる。作業記録：昨夜、PE-OSA を交換し、NTP と syslog の設定を手順書から入れ直した。

ヒント：PE-OSA の show ntp associations（reach）。show ip route 10.0.54.140 と show ip route vrf MGMT 10.0.54.140 の違い。show running-config | include ntp|logging。

### 直したあとの確認

申告ごとの確認（10 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 48」シートにあります。

## お題 49 障害対応 経路の出し入れ

本社・データセンター棟・研究所・倉庫・取引先の経路の問い合わせです。49-1〜49-6 は お題 34 の構成・アドレス・パラメータのとおりです。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。経路のフィルターは「どこで（どの機器の、どの向き）」「何に合わせて（prefix-list・ACL の中身）」止めているかを順に確かめます。届かない機器の show ip route で経路があるか、隣の機器の show ip route・LSDB・トポロジーテーブル・BGP のテーブルで「受け取っているのに入れていない」のか「そもそも送られていない」のかを見分けます。

### 49-1 データセンターから研究所に届かない

> 申告（情報システム部）：データセンターの DC-SRV から研究所の LAB-PC に届かない（本社の HQ-PC からと、倉庫の LOG-PC からは届く）。作業記録：先週、研究所の実験ネットを外に出さない設定を見直し、HQ-CORE の prefix-list PL-AREA20-OUT を整理した。

ヒント：DC-RT の show ip route ospf と show ip ospf database summary（研究所の Type 3 が来ているか）。HQ-CORE の show ip prefix-list PL-AREA20-OUT。HQ-PC と LOG-PC から届くのはなぜか。

### 49-2 倉庫から社内のどこにも届かない

> 申告（倉庫）：倉庫の LOG-PC から、本社・データセンター・研究所のどこにも届かない。倉庫の中（LOG-PC から LOG-RT）は問題ない。作業記録：先週、HQ-CORE の再配布の prefix-list PL-LAN を「社内の LAN だけ」に絞り直した。

ヒント：LOG-RT の show ip route eigrp。HQ-CORE の show route-map RM-OSPF-TO-EIGRP と show ip prefix-list PL-LAN。prefix-list の「ネットワーク/長さ」と ge・le の意味。

### 49-3 倉庫の予備回線に毎日通信が流れている

> 申告（回線事業者）：倉庫の予備回線（従量課金）に毎日通信が流れている。倉庫と本社の通信に問題はない。作業記録：先月、HQ-CORE を交換し、EIGRP の設定を手順書から入れ直した。

ヒント：両方の向きを確かめる（HQ-CORE から倉庫へ、倉庫から HQ-CORE へ）。show ip protocols の offset-list の行（どのインターフェースで足しているか）。

### 49-4 取引先から当社の公開サーバーに届かない

> 申告（取引先）：当社の公開サーバー WEB-SRV（10.1.50.10）に届かないと連絡があった。本社の中からは WEB-SRV を開ける。HQ-CORE と PARTNER の BGP は Established のまま。作業記録：昨日、HQ-CORE の番号付き ACL を整理し、作り直した。

ヒント：HQ-CORE の show ip bgp neighbors 10.0.62.18 advertised-routes と show access-lists 50。BGP のフィルターを直したあと、何をすると反映されるか。

### 49-5 取引先のサーバーに届かない

> 申告（営業部）：WEB-SRV から取引先のサーバー PARTNER-SRV（172.30.1.10）に届かない。HQ-CORE と PARTNER の BGP は Established。作業記録：先週、取引先の社内用ネットワークを受け取らないように、HQ-CORE の prefix-list PL-PARTNER-IN を作り直した。

ヒント：HQ-CORE の show ip bgp summary の State/PfxRcd。show ip prefix-list PL-PARTNER-IN。172.30.0.0/16（ge・le なし）はどの経路に合うか。

### 49-6 データセンターから倉庫に ping が通ると指摘された

> 申告（監査）：データセンターの DC-SRV から倉庫の LOG-PC に ping が通る（データセンターと倉庫は通信させない決まり）。作業記録：先月、DC-RT を交換し、設定を手順書から入れ直した。

ヒント：DC-RT の show ip protocols（Incoming / Outgoing update filter list）。OSPF の distribute-list の in と out はそれぞれ何に効くか。

### 直したあとの確認

申告ごとの確認（6 件）は「試験項目一覧\_ルーティングとWAN.xlsx」の「お題 49」シートにあります。
