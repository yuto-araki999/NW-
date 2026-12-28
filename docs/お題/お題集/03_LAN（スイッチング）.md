# LAN（スイッチング）

キャンパス LAN のスイッチング（VLAN・STP・EtherChannel・HSRP／GLBP・スタックと VSS・L2 のセキュリティ・802.1X・機器ログインの AAA）のお題です。構築のお題 5〜12、障害対応のお題 13〜20。

確かめる項目は、このタブには書かず「試験項目一覧\_LAN.xlsx」（Excel、お題ごとのシート）にまとめています。正常系 68・セキュリティ 17・故障試験 30・直したあとの確認 99、合わせて 214 件。結果・実施日・実施者を書き込めます。

進め方・アドレス設計・共通の値・障害対応の進め方と報告書のひな形は はじめに タブ、設定の答えは 解答例 タブにあります。

構築のお題（5〜12）の最後に、「考えてみよう」（なぜその設定・その順番にするのか）と「変更課題」（要件が変わったときに自分で設定を直す）があります。答えは解答例タブの各お題の最後です。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 5 本社キャンパス LAN | HSRP・STP・EtherChannel・DHCP の冗長化、L2 のセキュリティ | L3 スイッチ 2・L2 スイッチ 2・ルーター 1 | ★★ | 3〜4 時間 |
| 6 ゲストネットワークの分離 | VRF-lite、VRF の DHCP・OSPF・HSRP、入口 ACL、NAT | お題 5 の構成＋ルーター 1 | ★★ | 2〜3 時間 |
| 7 止まらないコア | スーパーバイザー冗長（SSO・NSF）、スタック、クロススタック EtherChannel | L3 スイッチ 1・スタック 1・ルーター 1 | ★★ | 2 時間 |
| 8 物流センターの L2 | VTP v2・MST・EtherChannel（LACP）・HSRP と DHCP リレー、ポートセキュリティ・DHCP スヌーピング・DAI・ルートガード | ルーター 1・L3 スイッチ 2・L2 スイッチ 3 | ★★★ | 3〜4 時間 |
| 9 スタックと機器ログインの AAA | C9300 スタック（優先度・クロススタック EtherChannel・交換機の番号）、ISE の TACACS+（認証・認可・アカウンティング、コマンドの認可）、syslog の集約（送信元・時刻・操作の記録） | L3 スイッチ 1・C9300 スタック 1・ISE・Linux 1 | ★★★ | 3 時間 |
| 10 神戸営業所の LAN | 802.1X と MAB（ISE で VLAN を割り当て）、GLBP の weighting と track、音声の QoS（整形と優先）、時間帯の ACL、SPAN | ルーター 2・L3 スイッチ 1・L2 スイッチ 1・ISE | ★★★ | 3〜4 時間 |
| 11 本社 5 階のアクセス層を守る | プライベート VLAN（isolated・community・promiscuous）、保護ポート、DHCP スヌーピングと IP ソースガード、VLAN アクセスマップ、MAC ACL、UDLD aggressive とループガード、IGMP スヌーピングのクエリア | L3 スイッチ 2（C9400 1・C9300 1）・L2 スイッチ 1・Linux 1・PC 13 | ★★★★ | 3〜4 時間 |
| 12 本社と大阪を 3 階層ネットワークで作り直す | コア・ディストリビューション・アクセスの 3 階層、VSS（ドメイン・優先度・VSL・fast-hello とデュアルアクティブ）、スタックをまたぐ EtherChannel、ルーテッドリンクと ECMP（maximum-paths・CEF の負荷分散・exact-route）、reference-bandwidth、拠点間の WAN 2 系統 | コアスイッチ 2（C6807-XL の VSS）・L3 スイッチ 3（C9300 のスタック）・アクセススイッチ 4（C9200L）・ルーター 4・Linux 1・PC 4 | ★★★★ | 4〜5 時間 |
| 13 障害対応 本社キャンパス LAN | 問い合わせ 6 件：ポートセキュリティ、ACL、トランクの許可 VLAN、EtherChannel、OSPF の認証、管理アクセスの ACL | お題 5 の構成（障害入り） | ★★ | 2〜3 時間 |
| 14 障害対応 Catalyst の L2・L3 | 問い合わせ 6 件：VTP のリビジョン、EtherChannel のメンバーの不一致、DHCP スヌーピングの option 82、NSSA と stub、再配布のメトリック、IP SLA の監視先 | お題 8・25 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 15 障害対応 切り替わらない ① | 問い合わせ 6 件：HSRP の優先度と decrement、track の付け忘れ、preempt のない待機側、VRRP が戻らない、OSPF のタイマーの不一致、動いていない IP SLA | お題 5・8・25・26・58 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 16 障害対応 スタックと AAA | 問い合わせ 6 件：交換機のスイッチ番号、上りが片方のメンバーに寄った EtherChannel、TACACS+ の送信元、exec の認可、コマンドの認可のフォールバック、ISE のコマンドセット | お題 9 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 17 障害対応 営業所の LAN | 問い合わせ 6 件：ISE の認可ルール、交換した機器の MAB、QoS の trust、GLBP の track の付け忘れ、時間帯の ACL と時刻、トランクの許可 VLAN | お題 10 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 18 障害対応 STP と ARP | 問い合わせ 6 件：bpdufilter とループ、ルートガードと優先度、BPDU ガードの err-disabled、IP アドレスの重複、固定 ARP、マスクの誤りとプロキシ ARP | お題 5・6・8 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 19 障害対応 冗長化 | 問い合わせ 6 件：片方だけの HSRP、上りの許可 VLAN、VRRP の仮想アドレス、preempt delay の付け先、PBR の verify-availability、HSRP のバージョンの不一致 | お題 5・8・25 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 20 障害対応 アクセス層の保護 | 問い合わせ 6 件：secondary VLAN をトランクから外した、isolated と community の取り違え、静的バインディングのポート、MAC ACL のイーサタイプ、VACL の permit と deny の意味、片方向障害と UDLD・ループガード | お題 11 の構成（障害入り） | ★★★★ | 2〜3 時間 |

## お題 5 本社キャンパス LAN（コアの冗長化とアクセス層のセキュリティ）

東京本社の社員 PC とサーバーを収容する LAN です。コアスイッチのどちらが止まっても通信が続き、ユーザーポートからの不正（不正 DHCP・勝手な固定 IP・スイッチの持ち込み）を防ぐことがゴールです。

*Diagram: コア 2 台で VLAN ごとに役割を分け、どちらが止まっても通信が続く (お題 5 の構成 · コア 2 台・アクセス 2 台・端末 4 台)*

二重線＝EtherChannel、点線＝ルーテッドリンク（OSPF）、細線＝トランク\
HQ-WAN · 既定ルートを OSPF で配る\
OSPF・MD5 認証\
HQ-CORE1 · HSRP Active：VLAN 10・99・100 · STP ルート：VLAN 10・99・100\
HQ-CORE2 · HSRP Active：VLAN 20 · STP ルート：VLAN 20\
Po1（LACP・2 本）\
トランク・native 999\
HQ-ACC1 · VLAN 10（ユーザー）・99（管理） · ポートセキュリティ・BPDU ガード · DHCP スヌーピング・DAI\
HQ-ACC2 · VLAN 20（ユーザー）・100（サーバー） · ポートセキュリティ・BPDU ガード · DHCP スヌーピング・DAI\
PC1 · VLAN 10・DHCP\
ADM1 · VLAN 99\
PC2 · VLAN 20・DHCP\
SRV1 · VLAN 100

### 機器と配線

機器：HQ-WAN（ルーター）、HQ-CORE1・HQ-CORE2（L3 スイッチ）、HQ-ACC1・HQ-ACC2（L2 スイッチ）、PC1・PC2・ADM1（PC）、SRV1（サーバー）。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-WAN | Gi0/1 | HQ-CORE1 | Gi2/0/1 |
| 2 | HQ-WAN | Gi0/2 | HQ-CORE2 | Gi2/0/1 |
| 3 | HQ-CORE1 | Gi1/0/1 | HQ-CORE2 | Gi1/0/1 |
| 4 | HQ-CORE1 | Gi1/0/2 | HQ-CORE2 | Gi1/0/2 |
| 5 | HQ-CORE1 | Gi1/0/3 | HQ-ACC1 | Gi0/1 |
| 6 | HQ-CORE2 | Gi1/0/3 | HQ-ACC1 | Gi0/2 |
| 7 | HQ-CORE1 | Gi1/0/4 | HQ-ACC2 | Gi0/1 |
| 8 | HQ-CORE2 | Gi1/0/4 | HQ-ACC2 | Gi0/2 |
| 9 | HQ-ACC1 | Fa0/1 | PC1 | Ethernet0 |
| 10 | HQ-ACC1 | Fa0/8 | ADM1 | Ethernet0 |
| 11 | HQ-ACC2 | Fa0/1 | PC2 | Ethernet0 |
| 12 | HQ-ACC2 | Fa0/8 | SRV1 | Ethernet0 |

### 要件

冗長化

1. コア 2 台は EtherChannel（LACP、2 本）でつなぎ、1 本切れても止まらない
2. 各 VLAN のゲートウェイは HSRP の仮想 IP。VLAN 10・99・100 は CORE1、VLAN 20 は CORE2 を Active にして負荷を分ける
3. STP（Rapid PVST+）のルートブリッジを HSRP の Active と同じコアにそろえる
4. コアの上位リンクが切れたら、そのコアが持つ Active をもう片方へ譲る（HSRP のトラッキング）。復旧したら戻る
5. DHCP はコア 2 台で範囲を分けて払い出す（スプリットスコープ）。片方が止まってもアドレスを取れる
6. コアと HQ-WAN は OSPF（エリア 0）で経路を交換し、HQ-WAN が既定ルートを配る

セキュリティ

1. ユーザーポートはポートセキュリティ（最大 2 台・sticky・違反時 restrict）、PortFast＋BPDU ガード
2. DHCP スヌーピングで不正 DHCP サーバーを、DAI で勝手な固定 IP や ARP のなりすましを遮断する（ユーザー VLAN 10・20）
3. 未使用ポートは VLAN 998 に入れて shutdown。トランクはネイティブ VLAN 999・DTP 無効・必要な VLAN だけ許可
4. コアのアクセス向けポートにルートガード（ルートを奪われない）
5. ユーザー VLAN から管理 VLAN 99 への通信は禁止（管理端末からの ping の応答だけ通す）
6. OSPF は MD5 認証、機器へのログインは「共通の値」のとおり

### パラメータシート

| VLAN | 名前 | サブネット | 仮想 IP | CORE1 | CORE2 | Active・ルート |
| --- | --- | --- | --- | --- | --- | --- |
| 10 | SALES | 10.1.10.0/24 | .1 | .2 | .3 | CORE1 |
| 20 | DEV | 10.1.20.0/24 | .1 | .2 | .3 | CORE2 |
| 99 | MGMT | 10.1.99.0/24 | .1 | .2 | .3 | CORE1 |
| 100 | SERVER | 10.1.100.0/24 | .1 | .2 | .3 | CORE1 |
| 900 | CORE-TRANSIT | 10.0.1.8/30 | − | .9 | .10 | −（コア間の OSPF 用） |
| 998 | PARKING | − | − | − | − | 未使用ポート |
| 999 | NATIVE | − | − | − | − | トランクのネイティブ |

| 機器 | インターフェース | IP アドレス |
| --- | --- | --- |
| HQ-WAN | Loopback0 | 10.0.255.1/32 |
| HQ-WAN | Gi0/1 ・ Gi0/2 | 10.0.1.1/30 ・ 10.0.1.5/30 |
| HQ-CORE1 | Loopback0 | 10.0.255.11/32 |
| HQ-CORE1 | Gi2/0/1（ルーテッドポート） | 10.0.1.2/30 |
| HQ-CORE2 | Loopback0 | 10.0.255.12/32 |
| HQ-CORE2 | Gi2/0/1（ルーテッドポート） | 10.0.1.6/30 |
| HQ-ACC1 ・ HQ-ACC2 | Vlan99 | 10.1.99.21/24 ・ 10.1.99.22/24（既定ゲートウェイ 10.1.99.1） |
| ADM1（管理端末） | Ethernet0 | 10.1.99.100/24、GW 10.1.99.1 |
| SRV1（DNS サーバー想定） | Ethernet0 | 10.1.100.10/24、GW 10.1.100.1 |
| PC1 ・ PC2 | Ethernet0 | DHCP |

| 項目 | 値 |
| --- | --- |
| HSRP | version 2、グループ番号＝ VLAN 番号、Active 側は priority 110（相手は既定の 100）、両方 preempt、track 1（自分の Gi2/0/1 の line-protocol）で decrement 20 |
| STP | rapid-pvst、Active 側を root primary、相手を root secondary |
| EtherChannel | Port-channel1、LACP（mode active）、トランクで 10,20,99,100,900 を許可 |
| アクセス向けトランク | 10,20,99,100 を許可、native vlan 999、nonegotiate |
| OSPF | プロセス 1、エリア 0、router-id ＝ Loopback0、passive-interface default（Gi2/0/1 と Vlan900 だけ隣接）、リンクは point-to-point、HQ-WAN は default-information originate always |
| DHCP | プール VLAN10・VLAN20、default-router ＝ 仮想 IP、DNS 10.1.100.10、ドメイン minato.local。CORE1 は .11〜.130、CORE2 は .131〜.250 を払い出す（それ以外は除外） |
| ポートセキュリティ | ユーザーポート Fa0/1〜4：maximum 2、violation restrict、mac-address sticky。Fa0/8：maximum 1、sticky |
| DHCP スヌーピング・DAI | VLAN 10,20。アップリンク Gi0/1・Gi0/2 を trust、ユーザーポートは limit rate 15 |
| ACL-USER-IN | Vlan10・Vlan20 の in。管理 VLAN 宛ては echo-reply だけ許可して残りを拒否、その他は許可 |
| ユーザーポートの VLAN | HQ-ACC1 の Fa0/1〜4 は VLAN 10、HQ-ACC2 の Fa0/1〜4 は VLAN 20。Fa0/8 は HQ-ACC1 が VLAN 99、HQ-ACC2 が VLAN 100。Fa0/5〜7 は未使用 |

### つまずきやすい点

- アクセススイッチで DHCP スヌーピングを入れると Option 82 が付くため、コア側に ip dhcp relay information trust-all がないと払い出されない
- DAI は固定 IP の機器（ADM1・SRV1）がいる VLAN には入れない（入れるなら ARP ACL が必要）
- L3 スイッチは 802.1Q だけなので switchport trunk encapsulation は不要。リンクを L3 にするときは no switchport
- EtherChannel はメンバーと Port-channel のトランク設定をそろえる

### 考えてみよう

答えは「解答例」タブのお題 5 の最後にあります。

1. STP のルートブリッジを、HSRP の Active と同じコアにそろえるのはなぜですか。そろえないと、通信はどう流れますか。
2. HSRP のトラッキングで、上位リンク（Gi2/0/1）が切れたら priority を 20 下げるのはなぜですか。相手が preempt を持っていないとどうなりますか。
3. DHCP をコア 2 台で範囲を分けて払い出すのはなぜですか。同じ範囲を両方から払い出すと何が起きますか。

### 変更課題

総務部の VLAN 30（GA、10.1.30.0/24）を新しく作り、1 階の PC1（HQ-ACC1 の Fa0/1）を総務部の席に変えてください。ゲートウェイ・DHCP・セキュリティはほかのユーザー VLAN と同じ考え方にし、VLAN 30 は CORE1 を Active とルートにします（2 階の HQ-ACC2 には総務部の席がないので変えません）。

- 確かめ方：PC1 で ipconfig /renew をすると 10.1.30.11 以降のアドレスが付き、SRV1（10.1.100.10）に ping が通り、ADM1（10.1.99.100）には通らない。HQ-WAN の経路表に 10.1.30.0/24 が載る
- ヒント：VLAN を作る・トランクに足す（Po1 とアクセス向け、両端）・SVI と HSRP・STP のルート・DHCP のプール（範囲を分けて）・ACL-USER-IN・DHCP スヌーピングと DAI の VLAN。「足す」ときは allowed vlan add（add を忘れると、ほかの VLAN が全部消えます）

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_LAN.xlsx」の「お題 5」シートにあります。

## お題 6 ゲストネットワークの分離（お題 5 の LAN に来客用 VLAN を足す）

会議室の来客用ポートにつないだ端末を、社内とは交わらない経路表（VRF）に入れ、ゲスト専用の回線からインターネットだけに出します。ゲストから社内のサーバーもネットワーク機器の管理面も見えず、コアが 1 台止まってもゲストが使い続けられることがゴールです。お題 5 を保存した構成から始めます。

*Diagram: ゲストは VRF で社内と分け、専用回線の GUEST-RT からだけ外へ出る (お題 6 の構成 · コアの中で社内とゲストの経路表を分ける)*

コア 2 台の中で経路表を 2 つに分ける（グローバル＝社内、VRF GUEST＝ゲスト）\
PC1・PC2 · 社内 VLAN 10・20\
GUEST1・GUEST2 · ゲスト VLAN 50\
HQ-CORE1・HQ-CORE2\
グローバル（社内） · 10.1.0.0/16・OSPF 1\
経路は交わらない\
VRF GUEST · 192.168.50.0/24・HSRP 50\
入口 ACL でプライベート宛てを拒否\
HQ-WAN · 社内の回線\
GUEST-RT · NAT・ACL・OSPF 50\
DNS・HTTP・HTTPS・ping だけ\
INTERNET · 専用回線

### 機器と配線（お題 5 に追加）

機器：GUEST-RT（ルーター）、INTERNET（インターネット）、INET-WEB（サーバー、インターネット上の Web）、GUEST1・GUEST2（PC）。お題 5 で未使用にしたコアの Gi2/0/2 とアクセスの Fa0/5・Fa0/6 を使います。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 13 | HQ-CORE1 | Gi2/0/2 | GUEST-RT | Gi0/1 |
| 14 | HQ-CORE2 | Gi2/0/2 | GUEST-RT | Gi0/2 |
| 15 | GUEST-RT | Gi0/0 | INTERNET | port1 |
| 16 | INET-WEB | Ethernet0 | INTERNET | port2 |
| 17 | HQ-ACC1 | Fa0/5 | GUEST1 | Ethernet0 |
| 18 | HQ-ACC2 | Fa0/5 | GUEST2 | Ethernet0 |

### 要件

冗長化

1. ゲスト VLAN 50 のゲートウェイも HSRP（グループ 50、CORE1 が Active）。CORE1 のゲスト用アップリンク Gi2/0/2 が切れたら CORE2 に譲る
2. コア 2 台とも GUEST-RT に直結し、VRF GUEST の中で OSPF（プロセス 50）を動かす。GUEST-RT が既定ルートを配る
3. ゲストの DHCP もコア 2 台のスプリットスコープ。片方が止まってもアドレスを取れる
4. ゲスト用回線は社内の回線と物理的に分ける（1 本。止まっても社内には影響しない）

セキュリティ

1. コアでは Vlan50 と GUEST-RT 向けポートを VRF GUEST に入れ、社内の経路表と分ける。社内の経路表にゲストの経路を載せない
2. Vlan50 の入口 ACL でプライベートアドレス宛てを拒否する（DHCP とゲートウェイへの ping だけ許可）。機器の管理アドレスにもゲストから届かない
3. GUEST-RT で NAT（PAT）。ゲストが使えるのは DNS・HTTP・HTTPS と ping だけ
4. ゲスト用ポートは DHCP スヌーピング・DAI（VLAN 50 を追加）、ポートセキュリティ（来客ごとに端末が変わるので sticky にせず aging）、BPDU ガード
5. ゲスト端末同士の分離（クライアント分離）は無線 AP 側で行う前提で、このお題では扱わない

### パラメータシート

| 機器 | インターフェース | IP アドレス |
| --- | --- | --- |
| HQ-CORE1 ・ HQ-CORE2 | Vlan50（VRF GUEST、VLAN 名 GUEST） | 192.168.50.2/24 ・ .3、仮想 IP 192.168.50.1 |
| HQ-CORE1 | Gi2/0/2（VRF GUEST のルーテッドポート） | 192.168.255.1/30 |
| HQ-CORE2 | Gi2/0/2（同上） | 192.168.255.5/30 |
| GUEST-RT | Gi0/1 ・ Gi0/2 | 192.168.255.2/30 ・ 192.168.255.6/30 |
| GUEST-RT | Gi0/0 | 198.51.100.42/30（ISP 側 .41） |
| INET-WEB | Ethernet0 | 192.0.2.2/30、GW 192.0.2.1 |
| GUEST1 ・ GUEST2 | Ethernet0 | DHCP |

| 項目 | 値 |
| --- | --- |
| VRF | vrf definition GUEST（address-family ipv4）。Vlan50 と Gi2/0/2 に vrf forwarding GUEST |
| HSRP | version 2、グループ 50、CORE1 は priority 110、両方 preempt、track 50（自分の Gi2/0/2 の line-protocol）で decrement 20 |
| STP | VLAN 50 のルートは CORE1（primary）、CORE2 は secondary |
| トランク | Po1 とメンバーに 50 を足して 10,20,50,99,100,900。アクセス向け（コアの Gi1/0/3・4、アクセスの Gi0/1・2）は 10,20,50,99,100 |
| OSPF（コア） | router ospf 50 vrf GUEST、router-id 192.168.255.1（CORE2 は .5）、passive-interface Vlan50、network は 192.168.50.0/24 と自分の /30、リンクは point-to-point、MD5（キー ID 1、Minato#Gst1） |
| OSPF（GUEST-RT） | router ospf 50、router-id 192.168.255.2、network 192.168.255.0/29、MD5 はコアと同じ、default-information originate |
| DHCP | プール GUEST：vrf GUEST、network 192.168.50.0/24、default-router 192.168.50.1、dns-server 192.0.2.53、lease 0 4（4 時間）。CORE1 は .11〜.130、CORE2 は .131〜.250 を払い出す |
| ACL-GUEST-IN（コアの Vlan50 の in） | permit udp any any eq bootps → permit icmp 192.168.50.0/24 から host 192.168.50.1 へ echo → deny ip any 10.0.0.0/8・172.16.0.0/12・192.168.0.0/16 → permit ip 192.168.50.0/24 any |
| ACL-GUEST-INET（GUEST-RT の Gi0/1・Gi0/2 の in） | permit ospf 192.168.255.0/29 any → 192.168.50.0/24 からの udp・tcp 53、tcp 80、tcp 443、icmp echo を許可 → deny ip any any log |
| NAT | ACL-NAT-GUEST（標準：192.168.50.0/24）を Gi0/0 のアドレスに overload。Gi0/1・Gi0/2 が inside、Gi0/0 が outside |
| GUEST-RT のそのほか | 既定ルートは 198.51.100.41。Gi0/0 は no cdp enable。「共通の値」も入れる（社内からは届かないので、管理はコンソール） |
| ゲスト用ポート | HQ-ACC1・HQ-ACC2 の Fa0/5〜6：VLAN 50、port-security maximum 3・violation restrict・aging time 10（sticky なし）、portfast、bpduguard、ip dhcp snooping limit rate 15、no shutdown。DHCP スヌーピングと DAI の VLAN に 50 を足す |

### つまずきやすい点

- vrf forwarding を入れるとそのインターフェースの IP アドレスは消える。先に vrf forwarding、あとから ip address
- VRF のインターフェースで配るプールには vrf GUEST が要る。除外も ip dhcp excluded-address vrf GUEST … と書く（vrf なしの除外は効かない）
- ACL-GUEST-IN で bootps（UDP 67）を許可し忘れると、ゲストはアドレスを取れない
- GUEST-RT の入口 ACL で OSPF を許可しないと、コアとの隣接が上がらない
- show ip route や ping は vrf を付けないと社内の経路表を見る（show ip route vrf GUEST、ping vrf GUEST 192.168.255.2）

### 考えてみよう

答えは「解答例」タブのお題 6 の最後にあります。

1. ゲストを ACL だけで止めるのではなく、VRF で経路表ごと分けるのはなぜですか。
2. ゲストの回線（GUEST-RT）を社内の回線（HQ-WAN）と物理的に分けるのはなぜですか。
3. ゲスト用ポートのポートセキュリティを sticky ではなく aging にするのはなぜですか。

### 変更課題

情報セキュリティの方針が変わり、ゲストから外への Web は暗号化された HTTPS（443）だけにすることになりました。平文の HTTP（80）を止めてください。DNS と ping はそのまま使えるようにします。

- 確かめ方：GUEST1 と GUEST2 から curl http://192.0.2.2 が通らなくなり、curl -k https://192.0.2.2 は通る
- ヒント：変えるのは GUEST-RT の ACL-GUEST-INET の 1 行だけ。名前付き ACL は、行の中身（または行番号）を指定して no で 1 行だけ消せます。Gi0/1 と Gi0/2 は同じ ACL を使っているので、1 回で両方に効きます

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_LAN.xlsx」の「お題 6」シートにあります。

## お題 7 止まらないコア（スーパーバイザー冗長・スタック・クロススタック EtherChannel）

お題 5 はコアを 2 台にして HSRP で守りましたが、このお題はコアをシャーシ 1 台（Catalyst 9400、スーパーバイザー 2 枚）にして、機器の中で冗長化します。スーパーバイザーが切り替わっても通信を落とさないこと、フロアのスタック（Catalyst 9300 × 2）のどちらが止まってもアップリンクが切れないことがゴールです。

*Diagram: 線はラインカードとスタックメンバーに必ず分けて張る (お題 7 の構成 · シャーシ 1 台とスタック 1 組の中で冗長化)*

太線＝Po1（クロススタック EtherChannel）。どの 1 枚・1 台が止まっても、もう片方の線が残る\
CORE-9400（Catalyst 9400） · SSO＋NSF：切り替え中も転送と OSPF 隣接を保つ\
FL3-STK · C9300 × 2\
WAN-RT · OSPF・NSF ヘルパー\
Gi1/0/8\
Gi2/0/8\
ラインカード 1 · Gi1/0/1・Gi1/0/8\
Sup 3：Active\
Sup 4：Standby\
ラインカード 2 · Gi2/0/1・Gi2/0/8\
Po1（LACP、2 本で 1 本）\
メンバー 1 · Active・優先度 15\
メンバー 2 · Standby・優先度 14\
PC1 · VLAN 10\
PC2 · VLAN 10\
ADM1 · VLAN 99

### 機器と配線

機器：CORE-9400（L3 スイッチ）、FL3-STK（パレットのスタック）、WAN-RT（ルーター）、PC1・PC2・ADM1（PC）。L3 スイッチの Gi1/0/x はラインカード 1、Gi2/0/x はラインカード 2。スタックの Gi1/0/x はメンバー 1、Gi2/0/x はメンバー 2 のポートです。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | CORE-9400 | Gi1/0/8 | WAN-RT | Gi0/1 |
| 2 | CORE-9400 | Gi2/0/8 | WAN-RT | Gi0/2 |
| 3 | CORE-9400 | Gi1/0/1 | FL3-STK | Gi1/0/1 |
| 4 | CORE-9400 | Gi2/0/1 | FL3-STK | Gi2/0/1 |
| 5 | FL3-STK | Gi1/0/5 | PC1 | Ethernet0 |
| 6 | FL3-STK | Gi2/0/5 | PC2 | Ethernet0 |
| 7 | FL3-STK | Gi2/0/7 | ADM1 | Ethernet0 |

### 要件

冗長化

1. CORE-9400 はスーパーバイザー 2 枚を SSO で動かし、切り替え中もルーティングを止めない（OSPF の NSF。WAN-RT は NSF ヘルパーとして隣接を保つ）
2. 線は 2 枚のラインカードに分ける。WAN-RT とは Gi1/0/8 と Gi2/0/8 の 2 本（OSPF の等コスト）、スタックとは Gi1/0/1 と Gi2/0/1 の EtherChannel
3. スタック側の EtherChannel も 2 メンバーにまたがる（クロススタック EtherChannel、LACP）。どちらのメンバーが止まってもアップリンクは残る
4. スタックの Active はメンバー 1（優先度 15）、Standby はメンバー 2（優先度 14）
5. ユーザーはメンバー 1 と 2 に分けて収容し、片方が止まっても半分は使い続けられるようにする

セキュリティ

1. 機器へのログインは「共通の値」のとおり、OSPF は MD5 認証
2. ユーザーポートはポートセキュリティ（最大 2・sticky・restrict）、PortFast＋BPDU ガード、DHCP スヌーピングと DAI（VLAN 10）
3. 未使用ポートは VLAN 998 で shutdown。トランクはネイティブ VLAN 999・DTP 無効・VLAN 10・99 だけ許可

### パラメータシート

| VLAN | 名前 | サブネット | ゲートウェイ |
| --- | --- | --- | --- |
| 10 | USER | 10.1.10.0/24 | 10.1.10.1（CORE-9400 の Vlan10） |
| 99 | MGMT | 10.1.99.0/24 | 10.1.99.1（CORE-9400 の Vlan99） |
| 998 | PARKING | − | 未使用ポート |
| 999 | NATIVE | − | トランクのネイティブ |

| 機器 | インターフェース | IP アドレス |
| --- | --- | --- |
| CORE-9400 | Loopback0 | 10.0.255.11/32 |
| CORE-9400 | Gi1/0/8 ・ Gi2/0/8（ルーテッドポート） | 10.0.1.2/30 ・ 10.0.1.6/30 |
| WAN-RT | Loopback0 | 10.0.255.1/32 |
| WAN-RT | Gi0/1 ・ Gi0/2 | 10.0.1.1/30 ・ 10.0.1.5/30 |
| FL3-STK | Vlan99 | 10.1.99.31/24（ip default-gateway 10.1.99.1） |
| ADM1 | Ethernet0 | 10.1.99.100/24、GW 10.1.99.1 |
| PC1 ・ PC2 | Ethernet0 | DHCP |

| 項目 | 値 |
| --- | --- |
| 冗長モード | CORE-9400 で redundancy → mode sso |
| NSF | CORE-9400 の router ospf 1 に nsf |
| スタックの優先度 | FL3-STK の特権モードで switch 1 priority 15、switch 2 priority 14 |
| EtherChannel | 両側とも Port-channel1、LACP（mode active）、トランク（10,99 を許可、native 999、nonegotiate）。メンバーは両側とも Gi1/0/1 と Gi2/0/1。CORE-9400 は port-channel load-balance src-dst-ip |
| STP | rapid-pvst、CORE-9400 が VLAN 10・99 の root primary |
| OSPF | プロセス 1、エリア 0、router-id ＝ Loopback0、passive-interface default（Gi1/0/8・Gi2/0/8 だけ隣接）、リンクは point-to-point、MD5（キー ID 1、Minato#Ospf1）。CORE-9400 は 10.0.1.0/29・ループバック・10.1.0.0/16 を広告 |
| DHCP | CORE-9400 にプール USER（10.1.10.0/24、default-router 10.1.10.1、DNS 10.1.100.10、ドメイン minato.local）、.1〜.10 は除外、ip dhcp relay information trust-all |
| ユーザーポート | FL3-STK の Gi1/0/5・Gi2/0/5：VLAN 10、port-security maximum 2・violation restrict・mac-address sticky、portfast、bpduguard、ip dhcp snooping limit rate 15 |
| 管理ポート | FL3-STK の Gi2/0/7：VLAN 99、portfast、bpduguard |
| DHCP スヌーピング・DAI | FL3-STK で VLAN 10。Port-channel1 を trust |
| 未使用ポート | CORE-9400 の Gi1/0/2〜7・Gi2/0/2〜7、FL3-STK の残りすべて：VLAN 998、shutdown |

### つまずきやすい点

- NSF を入れないと、SSO でも切り替え直後に OSPF の隣接が張り直しになり、数秒間経路が消える
- mode rpr にすると、切り替え中はスタンバイの起動を待つ間、シャーシの全ポートが落ちる
- スタックの優先度は特権モードのコマンド（configure terminal の中ではない）
- Catalyst 9000 は 802.1Q だけなので switchport trunk encapsulation は不要
- スタックで DHCP スヌーピングを入れると Option 82 が付くため、CORE-9400 に ip dhcp relay information trust-all がないと払い出されない
- EtherChannel のメンバーを同じラインカード・同じスタックメンバーに寄せると、1 枚・1 台の故障で両方切れる

### 考えてみよう

答えは「解答例」タブのお題 7 の最後にあります。

1. スーパーバイザーを 2 枚にしても、mode sso と OSPF の nsf がないと切り替えのときに何が起きますか。
2. スタックとの EtherChannel のメンバーを、1 号機と 2 号機に 1 本ずつ分けるのはなぜですか。
3. WAN-RT との 2 本を EtherChannel ではなく OSPF の等コストの 2 本（ルーテッドポート）にしていますが、それぞれの良いところは何ですか。

### 変更課題

WAN-RT との間にメディアコンバーターが入ることになり、相手が止まってもこちらのポートが up のままになる心配が出てきました。CORE-9400 と WAN-RT の 2 本の OSPF に BFD を入れ、1 秒ほどで切れたことに気づくようにしてください（間隔 300 ミリ秒・3 回）。

- 確かめ方：CORE-9400 と WAN-RT の show bfd neighbors で 2 本とも Up。show ip ospf interface GigabitEthernet1/0/8 に BFD が出る
- ヒント：インターフェースに bfd interval 300 min\_rx 300 multiplier 3、router ospf 1 に bfd all-interfaces。両端に入れないと BFD のセッションは上がりません

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_LAN.xlsx」の「お題 7」シートにあります。

## お題 8 物流センターの L2（VTP・MST・EtherChannel・L2 のセキュリティ）

物流センター（LC）の倉庫ネットワークを、ディストリビューション 2 台・アクセス 3 台で組みます。VLAN は VTP で 1 か所から配り、MST で上りを VLAN のグループごとに分け、HSRP のアクティブをそのルートにそろえます。ディストリビューションが 1 台止まっても全端末が本社のサーバーに届き、ユーザーポートでは偽の DHCP・勝手な固定アドレス・持ち込みのスイッチが使えないことがゴールです。

*Diagram: VLAN の半分ずつを LC-DIST1・2 が受け持ち、どちらが止まっても続く (お題 8 の構成 · ディストリビューション 2 台・アクセス 3 台、VLAN のグループごとの上り)*

MST1（VLAN 10・99）の上り · MST2（VLAN 20・40）の上り\
LC-WAN · DHCP サーバー\
HQ-SRV · 本社 10.1.100.10\
OSPF エリア 0（MD5）\
Po1（LACP 2 本）\
LC-DIST1（VTP サーバー） · MST1 ルート・HSRP Active · VLAN 10・99\
LC-DIST2（VTP サーバー） · MST2 ルート・HSRP Active · VLAN 20・40\
LC-ACC1 · VTP クライアント · PC1（VLAN 10） · ADM1（VLAN 99）\
LC-ACC2 · VTP クライアント · HT1（VLAN 20） · PC2（VLAN 10）\
LC-ACC3 · VTP クライアント · PC3（VLAN 20） · CAM1（VLAN 40）\
ユーザーポート：ポートセキュリティ・PortFast・BPDU ガード、DHCP スヌーピングと DAI · LC-DIST の下向きはルートガード、トランクはネイティブ 999・許可 10,20,40,99

VLAN 10・99 は LC-DIST1、VLAN 20・40 は LC-DIST2 がルートとゲートウェイを受け持ち、アクセスの上りは VLAN のグループごとに分かれます。

物流センターのアドレスは 10.6.0.0/16（第 3 オクテット＝ VLAN 番号）。LC-WAN の先にある本社は、サーバー HQ-SRV 1 台（10.1.100.10）で代用します。管理はこの拠点の VLAN 99 から行うので、共通の値のうち ACL-VTY の許可元だけは 10.6.99.0/24 にします。

### 機器と配線

機器：LC-WAN（ルーター）、LC-DIST1・LC-DIST2（L3 スイッチ）、LC-ACC1〜3（L2 スイッチ）、HQ-SRV（サーバー。本社のサーバーの代わり）、PC1・PC2（事務所の PC）、HT1・PC3（倉庫のハンディ端末）、CAM1（サーバー。監視カメラの代わり）、ADM1（PC。管理用）。テンプレート「お題 8 物流センターの L2（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | LC-WAN | Gi0/1 | LC-DIST1 | Gi2/0/1 |
| 2 | LC-WAN | Gi0/2 | LC-DIST2 | Gi2/0/1 |
| 3 | LC-WAN | Gi0/0 | HQ-SRV | Ethernet0 |
| 4 | LC-DIST1 | Gi1/0/1 ・ 1/0/2 | LC-DIST2 | Gi1/0/1 ・ 1/0/2（Po1） |
| 5 | LC-DIST1 ・ LC-DIST2 | Gi1/0/3 | LC-ACC1 | Gi0/1 ・ Gi0/2 |
| 6 | LC-DIST1 ・ LC-DIST2 | Gi1/0/4 | LC-ACC2 | Gi0/1 ・ Gi0/2 |
| 7 | LC-DIST1 ・ LC-DIST2 | Gi1/0/5 | LC-ACC3 | Gi0/1 ・ Gi0/2 |
| 8 | LC-ACC1 | Fa0/1 ・ Fa0/8 | PC1 ・ ADM1 | Ethernet0 |
| 9 | LC-ACC2 | Fa0/1 ・ Fa0/2 | HT1 ・ PC2 | Ethernet0 |
| 10 | LC-ACC3 | Fa0/1 ・ Fa0/5 | PC3 ・ CAM1 | Ethernet0 |

### 要件

冗長化

1. LC-DIST1 と LC-DIST2 の間は 2 本を LACP で束ねる（Po1）。1 本切れても止まらない
2. MST で VLAN を 2 グループに分け、VLAN 10・99 は LC-DIST1、VLAN 20・40 は LC-DIST2 をルートにする。もう 1 台はそれぞれのセカンダリ
3. ゲートウェイは HSRP。アクティブを MST のルートにそろえ、上り（LC-WAN 向け）が切れたら相手に譲る
4. DHCP は LC-WAN が配り、LC-DIST の SVI がリレーする。LC-DIST が 1 台止まっても全 VLAN でアドレスが取れる

VLAN の管理

1. VLAN は LC-DIST1 で作り、VTP バージョン 2（パスワード付き）で配る。アクセススイッチはクライアントで、VLAN を作れない
2. トランクはネイティブ VLAN 999、許可するのは 10・20・40・99 だけ、DTP は止める

セキュリティ

1. ユーザーポートはポートセキュリティ（最大 2 台、sticky、restrict）、PortFast と BPDU ガード。err-disable は 300 秒で自動復旧
2. DHCP スヌーピング（VLAN 10・20）と DAI。信頼するのはアップリンクだけ
3. LC-DIST のアクセス向けポートにルートガード。アクセス側からルートを奪えない
4. カメラのポートは 1 台に固定し、違反したらポートを止める
5. 未使用ポートは VLAN 998 に入れて shutdown
6. 機器への SSH は管理 VLAN 99（ADM1）からだけ

### パラメータシート

| VLAN | 名前 | サブネット | ゲートウェイ（HSRP） | アクティブ ・ MST |
| --- | --- | --- | --- | --- |
| 10 | OFFICE | 10.6.10.0/24 | 10.6.10.1（LC-DIST1 .2 ・ LC-DIST2 .3） | LC-DIST1 ・ MST1 |
| 20 | HANDY | 10.6.20.0/24 | 10.6.20.1（同上） | LC-DIST2 ・ MST2 |
| 40 | CAMERA | 10.6.40.0/24 | 10.6.40.1（同上） | LC-DIST2 ・ MST2 |
| 99 | MGMT | 10.6.99.0/24 | 10.6.99.1（同上） | LC-DIST1 ・ MST1 |
| 998 | PARKING | ー | ー | 未使用ポート |
| 999 | NATIVE | ー | ー | トランクのネイティブ VLAN |

| 項目 | 値 |
| --- | --- |
| VTP | ドメイン MINATO-LC、バージョン 2、パスワード Lc#Vtp2026。LC-DIST1・2 は server（VLAN を作るのは LC-DIST1）、LC-ACC1〜3 は client |
| MST | リージョン名 MINATO-LC、リビジョン 1、インスタンス 1＝VLAN 10,99、インスタンス 2＝VLAN 20,40。LC-DIST1 は MST 0・1 を priority 24576、MST 2 を 28672。LC-DIST2 はその逆 |
| トランク | mode trunk、native vlan 999、allowed vlan 10,20,40,99、nonegotiate。LC-DIST の Gi1/0/3〜5 に spanning-tree guard root |
| EtherChannel | Po1。LC-DIST1 の Gi1/0/1-2 は mode active、LC-DIST2 は mode passive。Port-channel1 もトランクと同じ設定 |
| HSRP | version 2、グループ番号＝ VLAN 番号、アクティブ側は priority 110、両方 preempt。track 1（Gi2/0/1 の line-protocol）で 20 下げる |
| リンクとループバック | LC-WAN Gi0/1 10.6.0.1/30 ↔ LC-DIST1 Gi2/0/1 10.6.0.2、LC-WAN Gi0/2 10.6.0.5/30 ↔ LC-DIST2 Gi2/0/1 10.6.0.6、LC-WAN Gi0/0 10.1.100.1/24。Loopback0：LC-WAN 10.6.255.1、LC-DIST1 10.6.254.1、LC-DIST2 10.6.254.2 |
| OSPF | プロセス 1、エリア 0、router-id ＝ Loopback0、リンクは point-to-point、MD5（キー ID 1、Minato#Ospf1）。LC-DIST は passive-interface default（Gi2/0/1 だけ隣接）で 10.6.0.0/16 を広告。LC-WAN は 10.6.0.0/29・ループバック・10.1.100.0/24（Gi0/0 は passive） |
| DHCP（LC-WAN） | プール VLAN10・VLAN20（default-router は各 VLAN の .1、dns-server 10.1.100.10、domain-name minato.local）。.1〜.10 は除外。LC-DIST の Vlan10・Vlan20 に ip helper-address 10.6.255.1 |
| ポートセキュリティ | ユーザーポート：maximum 2、mac-address sticky、violation restrict。ADM1（LC-ACC1 Fa0/8、VLAN 99）：maximum 1、sticky。CAM1（LC-ACC3 Fa0/5、VLAN 40）：maximum 1、sticky、violation shutdown |
| スヌーピングと DAI | ip dhcp snooping vlan 10,20、no ip dhcp snooping information option、ユーザーポートは limit rate 15。ip arp inspection vlan 10,20。Gi0/1-2 は snooping trust と arp inspection trust |
| err-disable | errdisable recovery cause bpduguard と psecure-violation、interval 300（LC-DIST・LC-ACC の全台） |
| アクセスの管理 | Vlan99 に 10.6.99.11〜13（LC-ACC1〜3）、ip default-gateway 10.6.99.1 |
| ポートの割り当て | LC-ACC1：Fa0/1-4 VLAN 10、Fa0/5-7 未使用、Fa0/8 ADM1。LC-ACC2：Fa0/1 VLAN 20、Fa0/2-4 VLAN 10、Fa0/5-8 未使用。LC-ACC3：Fa0/1-4 VLAN 20、Fa0/5 CAM1、Fa0/6-8 未使用。LC-DIST の Gi1/0/6-8 と Gi2/0/2-8 は未使用 |
| 端末 | HQ-SRV 10.1.100.10/24、ADM1 10.6.99.100/24、CAM1 10.6.40.11/24（ゲートウェイはどれも .1）。PC1・PC2・PC3・HT1 は DHCP |

### 進める順番

1. 全台の共通設定（ホスト名・ユーザー・SSH・ACL-VTY・バナー）
2. LC-DIST1・2 の間の Po1 と、アクセス向けのトランク → LC-DIST1 で VTP server と VLAN、LC-DIST2 は server、LC-ACC1〜3 は client（トランクが上がってから VLAN が配られる）
3. 全台に同じ MST の設定 → LC-DIST の priority → ルートガード
4. LC-WAN（リンク・OSPF・DHCP）→ LC-DIST の SVI・HSRP・ヘルパー・OSPF
5. アクセスのユーザーポート（ポートセキュリティ・PortFast・BPDU ガード）→ スヌーピングと DAI → 端末で ipconfig /renew

### つまずきやすい点

- DHCP スヌーピングを有効にすると、既定で option 82 が付く。リレー（ip helper-address）を通るこの構成では、LC-DIST が giaddr のない option 82 付きの要求を捨て、アドレスが取れない。no ip dhcp snooping information option を忘れない
- VTP のパスワードが 1 台だけ違うと、そのスイッチは更新を受け取らず古い VLAN のまま（エラーは出ない）。show vtp status の MD5 digest を全台で比べる
- VTP はリビジョン番号の大きいほうが勝つ。よそで使っていたスイッチをクライアントとしてつなぐと、そのスイッチの VLAN 一覧で全台が上書きされることがある。つなぐ前にリビジョンを 0 に戻す（ドメイン名を変えて戻す、または一度 transparent にする）
- MST はリージョン名・リビジョン・VLAN の割り当てが 1 つでも違うと別のリージョンになり、上りの分け方が崩れる。show spanning-tree mst configuration を全台で比べる
- spanning-tree mst 1 priority だけではインスタンス 0（IST）のルートが決まらない。0-1 のように 0 も入れる
- EtherChannel のメンバーは、許可 VLAN やネイティブ VLAN がそろっていないと suspended（s）になる。Port-channel と物理ポートの両方に同じ設定を入れる
- HSRP のアクティブと MST のルートがずれると、端末から上りへの通信が LC-DIST 間の Po1 を余計に渡る

### 考えてみよう

答えは「解答例」タブのお題 8 の最後にあります。

1. VLAN を VTP で 1 か所から配るとき、パスワードを付けてアクセススイッチをクライアントにするのはなぜですか。
2. MST で VLAN を 2 つのインスタンスに分けるのはなぜですか。PVST+ と比べて何がよいですか。
3. HSRP の Active を MST のルートと同じ機器にそろえるのはなぜですか。

### 変更課題

倉庫にネットワークプリンターを置くため、VLAN 30（PRINTER、10.6.30.0/24）を作ってください。VLAN 30 はハンディ端末と同じグループ（MST 2、ゲートウェイの Active は LC-DIST2）にします。プリンターの代わりに、LC-ACC2 の Fa0/2 の PC2 を VLAN 30 に入れ、固定アドレス 10.6.30.21（ゲートウェイ 10.6.30.1）にします。

- 確かめ方：LC-ACC2 の show vlan brief に 30 PRINTER が出る（VTP で届く）。show spanning-tree mst 2 で VLAN 30 が MST 2 に入り、PC2 から HQ-SRV（10.1.100.10）に ping が通り、tracert の最初が LC-DIST2（10.6.30.3）
- ヒント：VLAN は LC-DIST1 で作るだけで全台に届きますが、MST のインスタンスの割り当ては VTP（バージョン 2）では届かないので、5 台とも同じに直します（そろわないと別のリージョンになります）。トランクの allowed vlan も足します

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_LAN.xlsx」の「お題 8」シートにあります。

## お題 9 新フロアのスタックと機器ログインの AAA（TACACS+）・ログの集約

本社 11 階を新しく使い始めます。フロアスイッチは C9300 を 2 台つないだスタック FL11-STK で、本社のコア HQ-CORE に 2 本の上りでつなぎます。あわせて、ネットワーク機器へのログインを ISE の TACACS+ で一元管理し（誰が・いつ・何をしたかを残す）、機器のログを監視サーバー MON1 に集めます。スタックの 1 台が止まってもフロアが使えること、ISE が止まっても緊急用のローカルユーザーで作業できること、ログの時刻と送信元がそろっていて後から追えることがゴールです。

*Diagram: 上りは 2 台に 1 本ずつ、ログインは ISE、操作の記録は MON1 へ (お題 9 の構成 · 上りは 2 台のメンバーに 1 本ずつ、ログインは ISE、ログは MON1)*

FL11-STK · C9300 × 2 の · スタック · Vlan99 10.1.99.21\
スタックケーブル 2 本（リング）\
Po11（LACP）\
Gi1/0/1 と Gi2/0/1 に 1 本ずつ\
ADM-PC · 10.1.99.10（VLAN 99） · SSH で機器に入る\
ISE-1 · 10.1.100.30 · TACACS+（tcp 49）\
MON1 · 10.1.100.20 · syslog（udp 514）・NTP\
SRV1 · 10.1.100.10 · サーバー（VLAN 100）\
HQ-CORE · Loopback0 10.0.255.61（TACACS+・syslog の送信元） · VLAN 99・100・110 のゲートウェイ、VLAN 110 の DHCP\
1 号機（Active） · switch 1・priority 15 · ポートは Gi1/0/x\
2 号機（Standby） · switch 2・priority 14 · ポートは Gi2/0/x\
PC11-1 · Gi1/0/5・DHCP 10.13.110.x\
PC11-2 · Gi2/0/5・DHCP 10.13.110.x

上りの 2 本は 1 号機と 2 号機に 1 本ずつ（クロススタックの EtherChannel）なので、どちらのメンバーが止まっても Po11 は残ります。TACACS+ と syslog の送信元は、HQ-CORE は Loopback0、FL11-STK は管理用の Vlan99 に固定します。ISE と MON1 は、送ってきたアドレスで機器を見分けます。

11 階の利用者のアドレスは 10.13.110.0/24（VLAN 110。HQ-CORE が DHCP で配る）、管理用の VLAN 99 は 10.1.99.0/24、サーバーの VLAN 100 は 10.1.100.0/24 です。HQ-CORE の Loopback0 は 10.0.255.61。ISE-1 と MON1 はサーバーの VLAN にいます。

### 機器と配線

機器：HQ-CORE（L3 スイッチ）、FL11-STK（L3 スイッチ C9300 の 2 台スタック）、ISE-1（パレットの SD-Access の ISE）、MON1（Linux）、SRV1（サーバー）、ADM-PC・PC11-1・PC11-2（PC）。テンプレート「お題 9 スタックと機器ログインの AAA（配置のみ）」を開くと配線までそろいます（ISE-1 と MON1 のアドレスも未設定）。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-CORE | Gi1/0/1 ・ Gi1/0/2 | FL11-STK | Gi1/0/1 ・ Gi2/0/1 |
| 2 | HQ-CORE | Gi1/0/5 | ISE-1 | Ethernet0 |
| 3 | HQ-CORE | Gi1/0/6 | MON1 | Ethernet0 |
| 4 | HQ-CORE | Gi1/0/7 | SRV1 | Ethernet0 |
| 5 | HQ-CORE | Gi1/0/8 | ADM-PC | Ethernet0 |
| 6 | FL11-STK | Gi1/0/5 ・ Gi2/0/5 | PC11-1 ・ PC11-2 | Ethernet0 |

### 要件

スタック

1. FL11-STK は 2 台のスタック。1 号機を Active（priority 15）、2 号機を Standby（priority 14）にする
2. HQ-CORE への上りは 1 号機の Gi1/0/1 と 2 号機の Gi2/0/1 の 2 本で、LACP の EtherChannel（Po11）にする。どちらのメンバーが止まっても上りが残る
3. 利用者のポート（Gi1/0/5〜8・Gi2/0/5〜8）は VLAN 110 のアクセスで、PortFast と BPDU ガード
4. メンバーを交換したときは、新しい機器が同じスイッチ番号で参加し、そのポートの設定がそのまま使われること

AAA（機器へのログイン）

1. 機器への SSH ログインは ISE-1 の TACACS+ で認証する。ISE の ID グループ NW-ADMIN のユーザーはログインしてすぐ特権（レベル 15）で、どのコマンドも使える。NW-OPER のユーザーは確認のコマンド（show・ping・traceroute・terminal）だけ使える
2. ISE に届かないときだけ、機器のローカルユーザー netadmin でログインできる（ISE が「拒否」と答えたときはローカルを使わない）。ISE が止まっていても、netadmin なら SSH で設定を変えられる
3. コンソールはローカルユーザーだけで認証する（ISE が止まっていても入れる）
4. レベル 15 のコマンドは ISE で認可し、入力したコマンドと EXEC のログイン・ログアウトを ISE に記録する（アカウンティング）
5. TACACS+ の送信元は HQ-CORE が Loopback0、FL11-STK が Vlan99（ISE のネットワークデバイスに登録するアドレス）
6. VTY は ACL-VTY（10.1.99.0/24）からの SSH だけ、10 分で切断（共通の値）

ログと時刻

1. 時刻は MON1 に NTP で合わせ、ログには日本時間（JST）とミリ秒を付ける
2. ログは informational 以上を MON1 に送る（送信元は TACACS+ と同じ）。機器の中にも 64000 バイト・informational で残す
3. 設定の変更は、誰が何を入力したかを syslog に残す（パスワードなどは隠す）。ログインの成功と失敗も残す
4. MON1 は機器ごとのファイル（/var/log/network/hq-core.log・fl11-stk.log）に分けて保存する

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| ADM-PC | 10.1.99.10/24、GW 10.1.99.1 |
| SRV1 | 10.1.100.10/24、GW 10.1.100.1 |
| ISE-1 | 10.1.100.30/24、GW 10.1.100.1（機器のパネルで設定）。初期設定の admin のパスワードは Minato#Ise2026 |
| MON1 | 10.1.100.20/24、GW 10.1.100.1（nmcli で設定） |
| PC11-1 ・ PC11-2 | DHCP（10.13.110.11 から） |
| HQ-CORE | Loopback0 10.0.255.61、Vlan99 10.1.99.1/24、Vlan100 10.1.100.1/24、Vlan110 10.13.110.1/24。Gi1/0/1・Gi1/0/2 は Po11（トランク、VLAN 99,110）、Gi1/0/5〜7 は VLAN 100、Gi1/0/8 は VLAN 99 のアクセス |
| FL11-STK | Vlan99 10.1.99.21/24、ip default-gateway 10.1.99.1、no ip routing。Gi1/0/1・Gi2/0/1 は Po11（トランク、VLAN 99,110）、Gi1/0/5〜8・Gi2/0/5〜8 は VLAN 110 のアクセス |

VLAN・スタック・DHCP：

| 項目 | 値 |
| --- | --- |
| VLAN | 99 MGMT、100 SERVER、110 FL11-USER（FL11-STK には 99 と 110） |
| STP | rapid-pvst。HQ-CORE が VLAN 99・100・110 のルート（priority 4096） |
| スタック | switch 1 priority 15、switch 2 priority 14（特権モードのコマンド） |
| DHCP | HQ-CORE のプール FL11-USER：network 10.13.110.0/24、default-router 10.13.110.1、dns-server 10.1.100.10。10.13.110.1〜10 は除外 |

AAA（HQ-CORE・FL11-STK）：

| 項目 | 値 |
| --- | --- |
| TACACS+ サーバー | tacacs server ISE-1（address ipv4 10.1.100.30、key Minato#Tacacs2026、timeout 5）。aaa group server tacacs+ ISE-GRP（server name ISE-1、ip tacacs source-interface は HQ-CORE が Loopback0、FL11-STK が Vlan99） |
| 認証 | aaa authentication login default group ISE-GRP local、aaa authentication login CON local（コンソール用）、aaa authentication enable default enable |
| 認可 | aaa authorization exec default group ISE-GRP local if-authenticated、aaa authorization commands 15 default group ISE-GRP local if-authenticated |
| アカウンティング | aaa accounting exec default start-stop group ISE-GRP、aaa accounting commands 15 default start-stop group ISE-GRP |
| ライン | line console 0：login authentication CON。line vty 0 4：access-class ACL-VTY in、transport input ssh。どちらも exec-timeout 10 0 |

ISE（GUI）：

| 項目 | 値 |
| --- | --- |
| Device Admin | Administration → System → Deployment で Enable Device Admin Service |
| ネットワークデバイス | HQ-CORE 10.0.255.61、FL11-STK 10.1.99.21。TACACS+ の共有シークレットは Minato#Tacacs2026 |
| ID グループとユーザー | NW-ADMIN：admin01 / Minato#Admin01。NW-OPER：oper01 / Minato#Oper01 |
| TACACS プロファイル | SHELL-PRIV15（Default Privilege 15、Maximum Privilege 15） |
| コマンドセット | CMD-PERMIT-ALL（Permit any command）、CMD-SHOW-ONLY（PERMIT：show・ping・traceroute・terminal） |
| Device Admin のポリシー | NW-ADMIN → コマンドセット CMD-PERMIT-ALL・プロファイル SHELL-PRIV15。NW-OPER → CMD-SHOW-ONLY・SHELL-PRIV15 |

ログと時刻：

| 項目 | 値 |
| --- | --- |
| 時刻 | clock timezone JST 9 0、ntp server 10.1.100.20。service timestamps log と debug は datetime msec localtime show-timezone |
| syslog | logging host 10.1.100.20、logging trap informational、logging source-interface（TACACS+ と同じ）、logging buffered 64000 informational |
| 操作の記録 | archive → log config → logging enable、notify syslog contenttype plaintext、hidekeys。login on-failure log、login on-success log |

### MON1 の設定（そのまま投入）

MON1 は rsyslog で UDP 514 を受け、送ってきたアドレスで機器ごとのファイルに分けます。NTP は chrony で自分の時計を配ります（実際の網では MON1 自身を上位の NTP に合わせます）。

```
mkdir -p /var/log/network
cat > /etc/rsyslog.d/network.conf <<'EOF'
module(load="imudp")
input(type="imudp" port="514")
if $fromhost-ip == '10.0.255.61' then /var/log/network/hq-core.log
& stop
if $fromhost-ip == '10.1.99.21' then /var/log/network/fl11-stk.log
& stop
if $fromhost-ip != '127.0.0.1' then /var/log/network/other.log
& stop
EOF
sed -i 's/^pool 2.rocky.pool.ntp.org iburst/#pool 2.rocky.pool.ntp.org iburst/' /etc/chrony.conf
echo 'local stratum 10' >> /etc/chrony.conf
echo 'allow 10.0.0.0/8' >> /etc/chrony.conf
systemctl restart rsyslog
systemctl restart chronyd
firewall-cmd --add-service=syslog --permanent
firewall-cmd --add-service=ntp --permanent
firewall-cmd --reload
```

### 進める順番

1. ISE-1 と MON1 のアドレス、ISE の初期設定（admin のパスワード）、MON1 の rsyslog・chrony（上の設定）
2. HQ-CORE と FL11-STK の VLAN・アドレス・Po11・DHCP（PC11-1・PC11-2 がアドレスを取れるところまで）。スタックの優先度
3. ISE の GUI：Device Admin を有効にし、ネットワークデバイス・ID グループ・ユーザー・TACACS プロファイル・コマンドセット・Device Admin のポリシー
4. 機器の AAA。コンソールでつないだまま入れ、ADM-PC から SSH で入れることを確かめてから write memory（締め出されないように）
5. ログと時刻 → 確認項目 → セキュリティ試験 → 障害試験

### つまずきやすい点

- ip tacacs source-interface がないと、HQ-CORE は出ていくインターフェースのアドレス（10.1.100.1）で ISE に問い合わせ、ISE は登録のない機器として捨てる（TACACS Live Logs に 13017）。応答がない扱いなので local に進み、netadmin だけが入れる
- aaa authorization exec がないと、ISE のプロファイルで特権 15 を返しても、ログイン後は > のまま（enable が要る）
- aaa authorization commands 15 に local if-authenticated を付けないと、ISE が止まったとき SSH では誰も設定を変えられない。コンソールはコマンドの認可を受けない（aaa authorization console がない限り）ので、そこから直す
- 方式リストが次の方式に進むのは、ISE が「答えなかった」ときだけ。ISE が「パスワードが違う」「そのユーザーはいない」と答えたら、ローカルのユーザーは試さない（ISE が動いている間は SSH で netadmin を使えない）
- 上りを 2 本とも 1 号機に挿すと、1 号機が止まったときに 2 号機の PC も全断する。クロススタックにするのは配線と設定の両方
- 予備機が別のスタックで使っていたスイッチ番号（たとえば 3）を覚えていると、3 号機として参加し、Gi2/0/x の設定は使われない（Gi3/0/x は何も設定のない状態）。switch 3 renumber 2 のあと reload slot 3
- service timestamps に localtime がないと、clock timezone を入れてもログの時刻は UTC（9 時間ずれる）
- logging trap を warnings にすると、スタックの状態変化（STACK\_LINK\_CHANGE は重要度 6）が MON1 に届かない
- logging source-interface がないと、MON1 は 10.1.100.1 から届いたログとして other.log に入れる

### 考えてみよう

答えは「解答例」タブのお題 9 の最後にあります。

1. 機器のログインを ISE の TACACS+ にまとめると、機器ごとのローカルユーザーと比べて何がよいですか。
2. aaa authentication login default group ISE-GRP local で、「ISE が拒否したとき」はローカルを使わないのはなぜですか。
3. スタックとの EtherChannel を 1 号機と 2 号機にまたがらせる（クロススタック）のはなぜですか。

### 変更課題

運用担当が 1 人増えました。ISE に oper02（パスワード Minato#Oper02）を NW-OPER のユーザーとして登録し、FL11-STK と HQ-CORE に SSH でログインして確認だけできる（設定はできない）ようにしてください。

- 確かめ方：ADM-PC から ssh -l oper02 10.1.99.21 と ssh -l oper02 10.1.99.1 でログインでき、show privilege が 15、configure terminal は「Command authorization failed.」
- ヒント：ISE の GUI の Administration → Identity Management → Identities → Users で、ID グループ NW-OPER のユーザーを足すだけです。FL11-STK と HQ-CORE の設定は変えません

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_LAN.xlsx」の「お題 9」シートにあります。

## お題 10 神戸営業所の LAN（802.1X と MAB・GLBP・音声の QoS・時間帯の ACL・SPAN）

神戸に営業所を開き、閉域網 2 回線（回線 A は KOB-RT1、回線 B は KOB-RT2）で本社とつなぎます。社員・派遣社員・来客を 1 台のスイッチ（KOB-SW1）で受け、誰がつないだかで VLAN を分けます（802.1X と ISE）。複合機は MAC アドレスで認証します（MAB）。ゲートウェイは GLBP で 2 台に振り分け、片方の回線が切れたらもう一方に寄せます。回線が混んでもソフトフォンの音声が途切れず、派遣社員は平日 8〜20 時だけ業務システムを使えることがゴールです。

*Diagram: 神戸営業所：誰がつないだかで VLAN を決め、2 回線を GLBP で使い分ける (お題 10 の構成 · 802.1X で VLAN を分け、GLBP で 2 回線を使い分ける)*

回線 A（主）\
回線 B（予備）\
HQ-CORE（本社） · DHCP・SRV1 10.1.100.10 · ISE-1 10.1.100.30\
KOB-RT1（回線 A） · GLBP priority 150（AVG） · track 1：HQ の Lo0 · 整形 10M・音声 EF 優先\
KOB-RT2（回線 B） · GLBP priority 100 · OSPF cost 20（予備） · 整形 10M・音声 EF 優先\
KOB-SW1（2960） · 802.1X・MAB → ISE で VLAN · mls qos trust dscp · SPAN Fa0/1 → Fa0/8\
社員・複合機 · VLAN 10 STAFF\
派遣社員 · VLAN 20（平日 8〜20 時）\
来客（会議室） · VLAN 99（社内は不可）\
KOB-MON · SPAN の宛先\
GLBP：仮想 10.15.V.1 を 2 台で振り分ける。回線が切れると weighting 100→60（lower 70 未満）で転送をやめ、もう一方に寄せる\
DHCP は本社の HQ-CORE からリレー。ISE に届かないときは、執務エリアのポートを VLAN 10 で通す

社員（emp36）は VLAN 10 STAFF、派遣社員（con36）は VLAN 20 CONTRACT、802.1X に応答しない会議室の端末は VLAN 99 GUEST、複合機は MAB で VLAN 10 に入ります。DHCP は本社の HQ-CORE が配り、KOB-RT1・KOB-RT2 がリレーします。GLBP は KOB-RT1 が AVG（仮想 MAC を配る役）で、2 台がそれぞれ転送を受け持ちます。各ルーターは本社の HQ-CORE の Loopback0 への経路を見張り、回線が切れると weighting を 40 下げて（100 → 60、lower 70 を下回る）転送をやめます。

神戸は 10.15.0.0/16 で、第 3 オクテットが VLAN 番号です（10.15.10.0/24 STAFF、10.15.20.0/24 CONTRACT、10.15.98.0/24 MGMT、10.15.99.0/24 GUEST。.1 が GLBP の仮想アドレス、.2 が KOB-RT1、.3 が KOB-RT2）。本社との回線は 10.0.36.0/30（回線 A）と 10.0.36.4/30（回線 B）、ループバックは 10.0.255.101〜103、ISE-1 は 10.1.100.30 です。

### 機器と配線

機器：HQ-CORE（L3 スイッチ）、KOB-RT1・KOB-RT2（ルーター）、KOB-SW1（L2 スイッチ）、ISE-1（ISE）、SRV1・KOB-MFP（サーバー。KOB-MFP は複合機の代わり）、HQ-PC1・KOB-PC1・KOB-PC2・KOB-GUEST・KOB-MON（PC）。テンプレート「お題 10 営業所の LAN（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-CORE | Gi1/0/5 ・ Gi1/0/6 ・ Gi1/0/7 | SRV1 ・ ISE-1 ・ HQ-PC1 | Ethernet0 |
| 2 | HQ-CORE | Gi1/0/1 ・ Gi1/0/2 | KOB-RT1 ・ KOB-RT2 | Gi0/1 |
| 3 | KOB-RT1 ・ KOB-RT2 | Gi0/0 | KOB-SW1 | Gi0/1 ・ Gi0/2 |
| 4 | KOB-SW1 | Fa0/1 ・ Fa0/2 ・ Fa0/3 | KOB-PC1 ・ KOB-PC2 ・ KOB-MFP | Ethernet0 |
| 5 | KOB-SW1 | Fa0/6 ・ Fa0/8 | KOB-GUEST ・ KOB-MON | Ethernet0 |

### 要件

認証と VLAN

1. KOB-SW1 の執務エリアのポート（Fa0/1〜5）は 802.1X、応答のない機器は MAB。ISE の認可で、社員は VLAN 10、派遣社員は VLAN 20、複合機は VLAN 10 に入れる
2. 会議室のポート（Fa0/6〜7）は、802.1X に応答しない端末を VLAN 99 に入れる
3. ISE に届かないときは、執務エリアのポートを VLAN 10 で通す（クリティカル VLAN）
4. ISE には、KOB-SW1 を NAD として、ユーザー・エンドポイント・認可プロファイル・認可ルールを登録する（下の表）。PC の 802.1X は PC のペインで設定する（KOB-PC1 は emp36、KOB-PC2 は con36）

ゲートウェイと回線

1. GLBP（グループ番号は VLAN 番号、仮想アドレスは各 VLAN の .1）。KOB-RT1 を AVG にし、回線が切れたルーターは転送をやめる（weighting と track）
2. 本社とは OSPF（エリア 0、MD5）。回線 A を主、回線 B を予備にする
3. DHCP は本社の HQ-CORE が配る（KOB-RT1・KOB-RT2 でリレー。管理用の VLAN 98 は固定アドレス）

音声と時間帯

1. ソフトフォンの音声（RTP は DSCP EF、SIP は CS3）を回線で優先する：回線への出口を 10 Mbps に整形し、その中で EF を 2000 kbps まで優先、CS3 に 256 kbps を確保、残りは fair-queue
2. KOB-SW1 で mls qos を有効にし、執務エリアのポートと上りのトランクで DSCP を信頼する（信頼しないポートでは DSCP が 0 に書き換わる）
3. 派遣社員（VLAN 20）は平日 8:00〜20:00 だけ SRV1 の Web（80・443）を使える。SRV1 の DNS と DHCP はいつでも。ほかはログを取って拒否する
4. 来客（VLAN 99）は社内（10.0.0.0/8）に入れない（SRV1 の DNS と DHCP だけ許可）
5. ルーターの時刻は日本時間にする（時間帯の ACL は機器の時刻で動く）

監視

1. KOB-SW1 の Fa0/1（社員の PC）の通信を、Fa0/8 の KOB-MON にミラーする（SPAN、両方向）

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| HQ-CORE | Loopback0 10.0.255.101、Gi1/0/1 10.0.36.1/30（回線 A）・Gi1/0/2 10.0.36.5/30（回線 B）、Vlan10 10.1.10.1/24（Gi1/0/7）、Vlan100 10.1.100.1/24（Gi1/0/5・6） |
| KOB-RT1 | Loopback0 10.0.255.102、Gi0/1 10.0.36.2/30、Gi0/0.10・.20・.98・.99 10.15.10.2・10.15.20.2・10.15.98.2・10.15.99.2/24 |
| KOB-RT2 | Loopback0 10.0.255.103、Gi0/1 10.0.36.6/30、Gi0/0.10・.20・.98・.99 10.15.10.3・10.15.20.3・10.15.98.3・10.15.99.3/24 |
| KOB-SW1 | Vlan98 10.15.98.11/24、GW 10.15.98.1 |
| ISE-1 | 10.1.100.30/24、GW 10.1.100.1（GUI は admin / Minato#Ise2026） |
| SRV1 ・ HQ-PC1 | 10.1.100.10/24（DNS）・10.1.10.11/24 |
| KOB-PC1・KOB-PC2・KOB-MFP・KOB-GUEST・KOB-MON | DHCP |

設定の値：

| 項目 | 値 |
| --- | --- |
| VLAN | 10 STAFF、20 CONTRACT、98 MGMT、99 GUEST。KOB-SW1 の Gi0/1・Gi0/2 はトランク（10,20,98,99）、ルーターはサブインターフェース（encapsulation dot1Q） |
| RADIUS（KOB-SW1） | aaa new-model、radius server ISE-1（10.1.100.30、1812/1813、key Minato#Rad36）、ip radius source-interface Vlan98、aaa authentication dot1x default group radius、aaa authorization network default group radius、dot1x system-auth-control。ログインはローカル（aaa authentication login default local・aaa authorization exec default local） |
| 執務エリア（Fa0/1〜5） | access vlan 10、authentication port-control auto、authentication event server dead action authorize vlan 10、mab、dot1x pae authenticator、mls qos trust dscp、portfast |
| 会議室（Fa0/6〜7） | access vlan 99、authentication port-control auto、authentication event no-response action authorize vlan 99、dot1x pae authenticator、portfast |
| ISE | NAD：KOB-SW1（10.15.98.11、共有シークレット Minato#Rad36）。ID グループ：EMPLOYEE・CONTRACTOR（ユーザー）、PRINTER（エンドポイント）。ユーザー：emp36 / Minato#Emp36（EMPLOYEE）、con36 / Minato#Con36（CONTRACTOR）。エンドポイント：KOB-MFP の MAC（PRINTER）。認可プロファイル：KOB\_STAFF（VLAN STAFF）・KOB\_CONTRACT（VLAN CONTRACT）。ルール：Employee → KOB\_STAFF、Contractor → KOB\_CONTRACT、Printer → KOB\_STAFF |
| GLBP | glbp V ip 10.15.V.1、priority 150（KOB-RT1）・100（KOB-RT2）、preempt、weighting 100 lower 70 upper 90、weighting track 1 decrement 40。track 1 ip route 10.0.255.101 255.255.255.255 reachability |
| OSPF | プロセス 1、エリア 0、MD5、passive-interface default（Gi0/1 だけ動かす）。network は Gi0/1・Loopback0・10.15.0.0/16。回線 A は ip ospf cost 10、回線 B は 20 |
| DHCP（HQ-CORE） | プール KOB-STAFF・KOB-CONTRACT・KOB-GUEST（network 10.15.V.0/24、default-router 10.15.V.1、dns-server 10.1.100.10）。10.15.V.1〜10 は除外。ルーターのサブインターフェース（VLAN 98 以外）に ip helper-address 10.0.255.101 |
| QoS（ルーター） | class-map match-any CM-VOICE（match dscp ef）・CM-SIGNAL（match dscp cs3）。policy-map PM-WAN-CHILD（CM-VOICE priority 2000、CM-SIGNAL bandwidth 256、class-default fair-queue）。policy-map PM-WAN-SHAPE（class-default shape average 10000000、service-policy PM-WAN-CHILD）を Gi0/1 に output |
| QoS（KOB-SW1） | mls qos、Gi0/1・Gi0/2 と Fa0/1〜5 に mls qos trust dscp |
| 時刻と時間帯 | clock timezone JST 9 0。time-range TR-WORKHOURS：periodic weekdays 8:00 to 20:00 |
| ACL-CONTRACT-IN（.20 の in） | permit udp any any eq bootps、permit udp 10.15.20.0 0.0.0.255 host 10.1.100.10 eq domain、permit tcp 10.15.20.0 0.0.0.255 host 10.1.100.10 eq 443 time-range TR-WORKHOURS、同じく eq www、deny ip any any log |
| ACL-GUEST-IN（.99 の in） | permit udp any any eq bootps、permit udp 10.15.99.0 0.0.0.255 host 10.1.100.10 eq domain、deny ip any 10.0.0.0 0.255.255.255 log、permit ip any any |
| SPAN | monitor session 1 source interface Fa0/1 both、destination interface Fa0/8 |

### 進める順番

1. HQ-CORE と KOB-RT1・KOB-RT2 のアドレス・OSPF（回線 A・B の両方で FULL）
2. KOB-SW1 の VLAN とトランク、ルーターのサブインターフェースと GLBP、HQ-CORE の DHCP（まず 802.1X なしで、KOB-PC1 がアドレスを取って SRV1 に届くところまで）
3. ISE（GUI）の登録 → KOB-SW1 の RADIUS と 802.1X・MAB → PC のペインで 802.1X を設定し、ipconfig /renew
4. QoS（ルーターの整形と優先、KOB-SW1 の mls qos と trust）→ 時刻と time-range、ACL → SPAN
5. 確認項目 → 障害試験

### つまずきやすい点

- mls qos を有効にすると、trust のないポートで受けた通信の DSCP は 0 に書き換わる。PC のポートと上りのトランクの両方に trust を入れる
- GLBP の weighting の lower を既定（1）のままにすると、track で 40 下げても転送をやめず、切れた回線のルーターに送り続ける
- time-range は機器の時刻で動く。clock timezone を入れ忘れると UTC で判定し、9 時間ずれる
- 802.1X の待ち受けは、ポートの authentication port-control auto と dot1x pae authenticator の両方が要る。MAB は 802.1X が応答なしで終わってから試す
- ISE に NAD を登録し忘れる・共有シークレットが違うと、ISE はリクエストを捨てる（Live Logs にも出ない）。ip radius source-interface Vlan98 で送り元を NAD のアドレスにそろえる
- ACL の permit を足すときは、最後の deny ip any any log より前に（番号を付けて）入れる
- サブインターフェースの helper を VLAN 98 にも付けると、固定アドレスの管理 VLAN にも DHCP が流れる（害はないが設計と違う）

### 考えてみよう

答えは「解答例」タブのお題 10 の最後にあります。

1. 802.1X に応答しない機器のために MAB を使いますが、MAB は 802.1X より弱い認証です。なぜですか。複合機を MAB で通すときに気をつけることは何ですか。
2. ISE に届かないときにクリティカル VLAN（VLAN 10）で通すのはなぜですか。通さないと何が起きますか。
3. GLBP は HSRP と比べて何がよいですか。weighting と track で、回線が切れたルーターが転送をやめるのはなぜですか。

### 変更課題

神戸営業所の会議室で、来客に受付の案内ページを見てもらうことになりました。案内ページは SRV1（10.1.100.10）の Web（80）に置きます。来客（VLAN 99）から SRV1 の Web だけを通してください（社内のほかのアドレスと SRV1 への ping は今までどおり通さない）。

- 確かめ方：KOB-GUEST から curl http://10.1.100.10 で SRV1 のページが返り、ping 10.1.100.10 は通らない
- ヒント：ACL-GUEST-IN の deny ip any 10.0.0.0 0.255.255.255 log より前に、行番号を付けて 1 行差し込みます。来客の通信は GLBP でどちらのルーターを通るか分からないので、KOB-RT1 と KOB-RT2 の両方に入れます

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_LAN.xlsx」の「お題 10」シートにあります。

## お題 11 本社 5 階のアクセス層を守る（プライベート VLAN・保護ポート・IP ソースガード・VLAN アクセスマップ・MAC ACL・UDLD・ループガード・IGMP スヌーピング）

本社 5 階を、来客スペース・社員の席・個室ブース・デジタルサイネージがある新しいフロアに改装しました。来客どうしは通信させない、ブースの端末どうしも通信させない、手で IP アドレスを打った端末は通さない、プリンターの管理画面は管理 PC からだけ、といった「同じ VLAN の中」の制御を Catalyst の機能で入れます。あわせて、スイッチ間のケーブルの片方向の故障でループにならないようにし、L3 のないサイネージの VLAN でマルチキャストが止まらないようにします。

*Diagram: 同じ VLAN の中を Catalyst の機能で分け、片方向の故障でもループさせない (お題 11 の構成 · 5 階のスイッチ 3 台と端末のグループ)*

F5-DIST（C9400） · ゲートウェイ・DHCP・VACL（VLAN 10） · IGMP クエリア（VLAN 40）\
PRN・G-PRN · G-PRN は promiscuous\
F5-ACC1（C9300・L2） · プライベート VLAN（isolated・community） · DHCP スヌーピング・IP ソースガード\
F5-ACC2（2960） · 保護ポート・MAC ACL（ブース） · IP ソースガード・静的バインディング\
来客と社員の席 · G-1・G-2（isolated 131） · KIOSK-1・2（community 132） · PC-1・SIGN-SRV（VLAN 10・40）\
社員の席とブース · PC-2・ADM-PC（固定 IP） · BOOTH-1・BOOTH-2（保護ポート） · SIGN-1・SIGN-2（239.21.40.1 を受ける）\
UDLD aggressive・ループガード\
F5-ACC2 の Gi0/2 は代替ポート\
トランク 10・40・99・130〜132\
トランク 10・40・99\
来客は Vlan130（mapping 131,132）からインターネットへ。社内（10.0.0.0/8）へは入力 ACL で止める

| 機能 | 何をするか | このお題 |
| --- | --- | --- |
| プライベート VLAN | 1 つのサブネット（primary VLAN）の中を、isolated（ほかの端末と通信できない）・community（同じ community どうしだけ）・promiscuous（全員と通信できる。ゲートウェイやプリンター）に分ける | 来客 VLAN 130：G-1・G-2 は isolated（131）、KIOSK-1・KIOSK-2 は community（132）、G-PRN とゲートウェイ（Vlan130）は promiscuous |
| 保護ポート（switchport protected） | 同じスイッチの保護ポートどうしは L2 で通信できない（L3 を経由すれば届く）。2960 でも使える | F5-ACC2 の BOOTH-1・BOOTH-2 |
| IP ソースガード（ip verify source） | DHCP スヌーピングのバインディング（または静的なバインディング）にない送信元 IP のパケットを捨てる | 社員の席のポート。固定 IP の ADM-PC は ip source binding |
| VLAN アクセスマップ（VACL） | VLAN の中を通るパケット（同じ VLAN 内も、ルーティングされて出入りするものも）を IP ACL・MAC ACL で選び、forward か drop | F5-DIST の VLAN 10：PRN の管理画面（tcp 80）は ADM-PC からだけ |
| MAC ACL（mac access-group） | IP 以外のフレーム（ARP など）を MAC アドレスとイーサタイプで絞る。IP パケットには効かない | ブースのポートは ARP 以外の非 IP フレームを通さない |
| UDLD aggressive | リンクが片方向だけ通らなくなったら、ポートを err-disable にする | スイッチ間のリンク（銅線のポートはインターフェースで udld port aggressive） |
| ループガード | BPDU を受けていたポート（ルート・代替）が BPDU を受けなくなっても、転送に移らずブロックしたままにする（loop-inconsistent） | F5-ACC1・F5-ACC2 で spanning-tree loopguard default |
| IGMP スヌーピングのクエリア | ルーターのいない VLAN で、スイッチが IGMP の問い合わせ（Query）を出し、スヌーピングのエントリーを保つ | サイネージ VLAN 40：F5-DIST がクエリア |

プライベート VLAN は、VTP を transparent にしてから作ります。secondary VLAN（isolated・community）は primary VLAN と association で結び、端末のポートは host、ゲートウェイやプリンターのポートは promiscuous にします。ゲートウェイを SVI にするときは、primary VLAN の SVI に private-vlan mapping で secondary VLAN を結びます。別のスイッチの端末のフレームは secondary VLAN のままトランクを通るので、トランクには primary と secondary の両方を通します。

アドレスは本社 5 階を 10.21.0.0/16（第 3 オクテット＝ VLAN 番号）にします。社員 VLAN 10 は 10.21.10.0/24、サイネージ VLAN 40 は 10.21.40.0/24（L2 だけ。SVI なし）、管理 VLAN 99 は 10.21.99.0/24、来客 VLAN 130 は 10.21.130.0/24 です。本社のコアへの接続は、このお題では省きます。

### 機器と配線

機器：F5-DIST（L3 スイッチ。Catalyst 9400）、F5-ACC1（L3 スイッチ。Catalyst 9300 を L2 で使う）、F5-ACC2（L2 スイッチ。Catalyst 2960）、G-1・G-2・KIOSK-1・KIOSK-2（来客の PC。DHCP）、G-PRN（来客用のプリンターの代わりの PC）、PC-1・PC-2・BOOTH-1・BOOTH-2（社員の PC。DHCP）、ADM-PC（管理 PC。固定 IP）、PRN（Rocky Linux。プリンターの管理画面の代わりに Web）、SIGN-SRV・SIGN-1・SIGN-2（サイネージの配信サーバーと表示機の代わりの PC）。テンプレート「お題 11 5 階のアクセス層（配置のみ）」を開くと配線と固定 IP の端末のアドレスまでそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | F5-DIST | Gi1/0/1 | F5-ACC1 | Gi1/0/8 |
| 2 | F5-DIST | Gi1/0/2 | F5-ACC2 | Gi0/1 |
| 3 | F5-ACC1 | Gi1/0/7 | F5-ACC2 | Gi0/2 |
| 4 | F5-DIST | Gi1/0/3 ・ Gi1/0/4 | PRN ・ G-PRN | Ethernet0 |
| 5 | F5-ACC1 | Gi1/0/1 ・ Gi1/0/2 ・ Gi1/0/3 ・ Gi1/0/4 | G-1 ・ G-2 ・ KIOSK-1 ・ KIOSK-2 | Ethernet0 |
| 6 | F5-ACC1 | Gi1/0/5 ・ Gi1/0/6 | PC-1 ・ SIGN-SRV | Ethernet0 |
| 7 | F5-ACC2 | Fa0/1 ・ Fa0/2 ・ Fa0/3 ・ Fa0/4 | PC-2 ・ ADM-PC ・ BOOTH-1 ・ BOOTH-2 | Ethernet0 |
| 8 | F5-ACC2 | Fa0/5 ・ Fa0/6 | SIGN-1 ・ SIGN-2 | Ethernet0 |

### 要件

L2 と DHCP

1. VLAN 10 USERS・40 SIGNAGE・99 MGMT・130 GUEST（primary）・131 GUEST-ISOLATED（isolated）・132 GUEST-KIOSK（community）。プライベート VLAN は F5-DIST と F5-ACC1（VTP transparent）。F5-ACC2 は 10・40・99 だけ
2. トランク：F5-DIST と F5-ACC1 の間は 10・40・99・130〜132、ほかのスイッチ間は 10・40・99
3. STP は rapid-pvst。ルートは F5-DIST（priority 4096）。F5-ACC1 は VLAN 10・40・99 の priority 16384（F5-ACC2 の Gi0/2 が代替ポートになる）。端末のポートは portfast と BPDU ガード（default）
4. F5-DIST が VLAN 10 と 130 のゲートウェイと DHCP サーバー。VLAN 99 に各スイッチの管理アドレス

来客（プライベート VLAN）

1. G-1・G-2（F5-ACC1 Gi1/0/1-2）は isolated、KIOSK-1・KIOSK-2（Gi1/0/3-4）は community。G-PRN（F5-DIST Gi1/0/4）は promiscuous
2. ゲートウェイは F5-DIST の Vlan130（private-vlan mapping 131,132）。来客から社内（10.0.0.0/8）へは通さない（Vlan130 の入力 ACL。DHCP とゲートウェイへの ping は通す）

社員の席

1. 社員の席のポート（F5-ACC1 Gi1/0/5、F5-ACC2 Fa0/1-4）で DHCP スヌーピング（VLAN 10）と IP ソースガード。アップリンクは trust。F5-DIST が DHCP サーバーなので、アクセススイッチはオプション 82 を入れない
2. 固定 IP の ADM-PC（Fa0/2）は静的なバインディング（MAC 5254.0062.1969）で通す
3. ブース（F5-ACC2 Fa0/3-4）は保護ポートにし、ARP 以外の非 IP フレームを通さない（MAC ACL）
4. PRN の管理画面（tcp 80）は ADM-PC からだけ。F5-DIST の VLAN アクセスマップで VLAN 10 に適用する（ping など、ほかの通信は通す）

L2 の保護とマルチキャスト

1. スイッチ間のリンクの両端で UDLD aggressive（銅線なので udld port aggressive）
2. F5-ACC1・F5-ACC2 でループガード（spanning-tree loopguard default）
3. サイネージ（VLAN 40）は SIGN-SRV が 239.21.40.1 に送り、SIGN-1・SIGN-2 が受ける。VLAN 40 にはルーターがないので、F5-DIST を IGMP スヌーピングのクエリアにする（送信元 10.21.40.254）

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| F5-DIST | Vlan10 10.21.10.1/24、Vlan99 10.21.99.1/24、Vlan130 10.21.130.1/24 |
| F5-ACC1 | Vlan99 10.21.99.2/24、ip default-gateway 10.21.99.1 |
| F5-ACC2 | Vlan99 10.21.99.3/24、ip default-gateway 10.21.99.1 |
| 端末（設定済み） | ADM-PC 10.21.10.5（MAC 5254.0062.1969）、PRN 10.21.10.20、G-PRN 10.21.130.20、SIGN-SRV 10.21.40.10、SIGN-1 10.21.40.11、SIGN-2 10.21.40.12（ゲートウェイなし） |
| 端末（DHCP） | G-1・G-2・KIOSK-1・KIOSK-2（10.21.130.31 から）、PC-1・PC-2・BOOTH-1・BOOTH-2（10.21.10.31 から）。設定のあと各端末で ipconfig /renew |

設定の値：

| 項目 | 値 |
| --- | --- |
| VTP・プライベート VLAN（F5-DIST・F5-ACC1） | vtp mode transparent。vlan 131（private-vlan isolated）、vlan 132（private-vlan community）、vlan 130（private-vlan primary、private-vlan association 131,132） |
| 来客のポート（F5-ACC1） | Gi1/0/1-2：switchport mode private-vlan host、switchport private-vlan host-association 130 131。Gi1/0/3-4：host-association 130 132 |
| G-PRN のポート（F5-DIST Gi1/0/4） | switchport mode private-vlan promiscuous、switchport private-vlan mapping 130 131,132 |
| 来客のゲートウェイ（F5-DIST Vlan130） | private-vlan mapping 131,132、ip access-group ACL-GUEST-IN in（permit udp any any eq bootps、permit icmp any host 10.21.130.1、deny ip any 10.0.0.0 0.255.255.255、permit ip any any） |
| STP | spanning-tree mode rapid-pvst、portfast default、portfast bpduguard default。F5-DIST：spanning-tree vlan 10,40,99,130-132 priority 4096。F5-ACC1：spanning-tree vlan 10,40,99 priority 16384 |
| DHCP（F5-DIST） | excluded-address 10.21.10.1 10.21.10.30 と 10.21.130.1 10.21.130.30。pool F5-USERS（10.21.10.0/24、default-router 10.21.10.1、dns-server 10.1.100.53）。pool F5-GUEST（10.21.130.0/24、default-router 10.21.130.1、dns-server 8.8.8.8） |
| DHCP スヌーピング（F5-ACC1・F5-ACC2） | ip dhcp snooping、ip dhcp snooping vlan 10、no ip dhcp snooping information option。アップリンク（ACC1 Gi1/0/7-8、ACC2 Gi0/1-2）で ip dhcp snooping trust |
| IP ソースガード | 社員の席のポートで ip verify source。F5-ACC2：ip source binding 5254.0062.1969 vlan 10 10.21.10.5 interface FastEthernet0/2 |
| 保護ポートと MAC ACL（F5-ACC2 Fa0/3-4） | switchport protected。mac access-list extended MACL-BOOTH（permit any any 0x806 0x0）、mac access-group MACL-BOOTH in |
| VACL（F5-DIST） | ip access-list extended ACL-PRN-WEB（deny tcp host 10.21.10.5 host 10.21.10.20 eq www、permit tcp any host 10.21.10.20 eq www）。vlan access-map VM-USERS 10（match ip address ACL-PRN-WEB、action drop）、vlan access-map VM-USERS 20（action forward）。vlan filter VM-USERS vlan-list 10 |
| UDLD | スイッチ間のポートの両端で udld port aggressive |
| ループガード（F5-ACC1・F5-ACC2） | spanning-tree loopguard default |
| IGMP スヌーピング（F5-DIST） | ip igmp snooping querier address 10.21.40.254、ip igmp snooping querier（スヌーピング自体は既定で有効） |

### 進める順番

1. VTP・VLAN・プライベート VLAN・トランク・STP。F5-ACC2 の show spanning-tree vlan 10 で Gi0/2 が Altn BLK
2. F5-DIST の SVI と DHCP、アクセススイッチの DHCP スヌーピング。全員の ipconfig /renew
3. 来客のポートと G-PRN、Vlan130 の mapping と ACL。来客どうし・来客から G-PRN とゲートウェイに ping
4. 社員の席の IP ソースガードと ADM-PC のバインディング、ブースの保護ポートと MAC ACL
5. F5-DIST の VLAN アクセスマップ。PC-1 と ADM-PC から PRN の Web
6. UDLD とループガード。リンクの画面で F5-ACC1 → F5-ACC2 の片方向障害を起こして確かめ、直す（直したら F5-ACC2 の Gi0/2 を shutdown・no shutdown）
7. IGMP スヌーピングのクエリア。SIGN-1・SIGN-2 で igmp join 239.21.40.1、SIGN-SRV から ping 239.21.40.1

### つまずきやすい点

- プライベート VLAN は VTP が server・client のままだと作れない（Command rejected）。先に vtp mode transparent
- host-association の secondary VLAN が primary の association に入っていないと、ポートは動かない（show interfaces switchport の Operational private-vlan: none）
- 別のスイッチの来客のフレームは secondary VLAN（131・132）のままトランクを通る。トランクの許可 VLAN に secondary を入れ忘れると、その来客だけゲートウェイに届かない
- SVI をゲートウェイにするなら、primary VLAN の SVI に private-vlan mapping が要る。忘れると来客はゲートウェイに届かない（promiscuous のポートの G-PRN には届く）
- 保護ポートは同じスイッチの中だけで効く。別のスイッチのポートや L3 を経由した通信は止まらない。2960 はプライベート VLAN が使えないので保護ポートで代わりにする
- IP ソースガードは DHCP スヌーピングのバインディングを使う。スヌーピングを VLAN で有効にしていないと動かない（inactive-no-snooping-vlan）。固定 IP の端末には静的なバインディングが要る
- アクセススイッチがオプション 82 を入れたまま、DHCP サーバー（F5-DIST）が信頼しないと、DHCP が返ってこない
- VLAN アクセスマップの ACL の permit は「このエントリーに合う」という意味。deny の行は「合わない」なので次のエントリーへ進む。最後に action forward のエントリーがないと、IP のパケットは全部捨てられる
- VACL は、そのスイッチを通るパケットにだけ効く。同じアクセススイッチの中で完結する通信は F5-DIST の VACL では止まらない
- MAC ACL は IP パケットには効かない。IP の端末を止めたいなら IP の ACL。ARP は IP ではないので MAC ACL の対象。permit any any 0x800（IPv4）を書いても意味がなく、ARP（0x806）を許可し忘れると通信できなくなる
- グローバルの udld enable・udld aggressive は光ファイバーのポートだけに効く。銅線のポートはインターフェースで udld port aggressive
- UDLD の通常モード（udld port）は、片方向の故障を判定できず（undetermined）ポートを止めない。止めるのは aggressive モード
- UDLD で err-disable になったポートは、故障を直してから shutdown・no shutdown（または errdisable recovery）で戻す
- ルーターのいない VLAN でクエリアがいないと、スヌーピングのエントリーが数分でタイムアウトし、マルチキャストが届かなくなる

### 考えてみよう

答えは「解答例」タブのお題 11 の最後にあります。

1. 来客を別々の VLAN に分けるのではなく、プライベート VLAN の isolated にするのはなぜですか。
2. IP ソースガードは、DHCP スヌーピングがないと何もできません。なぜですか。固定 IP の ADM-PC に静的なバインディングが要るのはなぜですか。
3. ループガードと UDLD は、どちらも「片方向だけ通らなくなった」ときの対策です。それぞれ何を見て、どう守りますか。

### 変更課題

受付の端末 G-1 を、KIOSK と同じグループに入れることになりました（受付から KIOSK の画面を操作するため）。G-1 から KIOSK-1・KIOSK-2 に届くようにしてください。G-2 とはこれまでどおり通信させません。

- 確かめ方：G-1 から KIOSK-1 に ping が通り、G-2 には通らない。G-PRN（10.21.130.20）には今までどおり通る
- ヒント：F5-ACC1 の Gi1/0/1 の host-association を、isolated（131）から community（132）に変えるだけです。ゲートウェイ（Vlan130）と G-PRN の mapping にはもう 132 が入っています

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_LAN.xlsx」の「お題 11」シートにあります。

## お題 12 本社と大阪を 3 階層ネットワークで作り直す（コア VSS・ディストリビューション・アクセス・ECMP）

本社と大阪支社の LAN を、コア・ディストリビューション・アクセスの 3 階層で作り直します。コアは Catalyst 6807-XL を 2 台並べて VSS で 1 台のスイッチにし、ディストリビューションは Catalyst 9300 の 2 台スタック、アクセスは Catalyst 9200 です。拠点の間は 2 社の広域イーサ（WAN-A・WAN-B）で、ルーターを 2 台ずつ置きます。どの 1 台が止まっても通信が続き、ふだんは 2 本ずつある経路を両方使う（ECMP）ことがゴールです。

*Diagram: どの 1 台が止まっても続き、ふだんは 2 本ずつの経路を両方使う (お題 12 の構成 · 2 拠点の 3 階層と WAN 2 系統)*

本社\
大阪\
HQ-WAN2 · WAN-B\
HQ-WAN1 · WAN-A\
OSA-WAN1 · WAN-A\
OSA-WAN2 · WAN-B\
HQ-CORE（C6807-XL ×2 の VSS） · ドメイン 100・VSL・fast-hello\
OSA-CORE（C6807-XL ×2 の VSS） · ドメイン 200・VSL・fast-hello\
HQ-DIST-A · C9300 ×2\
HQ-DIST-B · C9300 ×2\
OSA-DIST · C9300 ×2 のスタック\
HQ-ACC-A · C9200L · HQ-PC-A\
HQ-ACC-B · C9200L · HQ-PC-B・HQ-SRV\
OSA-ACC1 · C9200L · OSA-PC1\
OSA-ACC2 · C9200L · OSA-PC2\
WAN-A\
WAN-B\
ルーテッド 2 本\
LACP 2 本\
各リンクはシャーシ（スタック）の 1 と 2 に 1 本ずつ。コア・ディストリビューション・WAN は OSPF エリア 0\
拠点間は WAN-A と WAN-B の等コストの 2 本を両方使う（CEF がフローごとに振り分ける）

| 層 | 機器 | 役割 | 冗長化 |
| --- | --- | --- | --- |
| コア | HQ-CORE・OSA-CORE（C6807-XL ×2 の VSS） | ディストリビューションと WAN をつなぐ高速な L3 の中心。利用者の VLAN は持たない | 2 台のシャーシが 1 台として動く（Active と Standby、SSO）。片方が止まっても、もう片方のポートで続く |
| ディストリビューション | HQ-DIST-A・HQ-DIST-B・OSA-DIST（C9300 ×2 のスタック） | 利用者の VLAN のゲートウェイ（SVI）、STP のルート、コアへの L3 | スタックの 2 台に 1 本ずつ、コアのシャーシ 1・2 へルーテッドリンク（ECMP）。アクセスへはスタックをまたぐ EtherChannel |
| アクセス | HQ-ACC-A・HQ-ACC-B・OSA-ACC1・OSA-ACC2（C9200L） | 端末をつなぐ L2 | ディストリビューションへの 2 本を LACP の EtherChannel にする（STP でブロックされない） |
| WAN | HQ-WAN1・HQ-WAN2・OSA-WAN1・OSA-WAN2（ルーター） | 拠点間の回線 | 回線もルーターも 2 系統。コアから見ると 2 本の等コストの経路（ECMP） |

VSS は 2 台のシャーシを VSL（Virtual Switch Link。スーパーバイザーの 10G ポートを束ねた Port-channel）でつなぎ、1 台のスイッチとして設定します。設定は Active のシャーシに入れ、ポートは「スイッチ番号/スロット/ポート」（Te1/1/1 はシャーシ 1、Te2/1/1 はシャーシ 2）。VSL が切れると、Standby のシャーシは相手が止まったと考えて Active になろうとし、両方が Active（デュアルアクティブ）になります。同じ IP アドレスとルーター ID のスイッチが 2 台できてしまうので、専用のケーブル（fast-hello）などで検知し、元の Active をリカバリーモード（VSL 以外のポートを全部止める）にします。

ECMP（Equal-Cost Multi-Path）は、コストの等しい経路を最大 4 本（OSPF の maximum-paths の既定値）まで同時に使います。どの通信がどの経路を通るかは CEF が決め、既定では送信元と宛先の IP アドレスの組（フロー）ごとに経路を選ぶので、1 つの通信の中でパケットの順序が入れ替わりません。ip cef load-sharing algorithm include-ports source destination にすると、L4 のポート番号も使うので、同じ端末どうしでもアプリケーションごとに経路が分かれます。

OSPF のコストは「参照帯域 ÷ インターフェースの帯域」です。既定の参照帯域は 100 Mbps なので、1G も 10G もコスト 1 になり、速さの違いが経路に表れません。全部の機器で auto-cost reference-bandwidth 100000（100 Gbps）にして、10G を 10、1G を 100 にします。

アドレスは、本社が 10.1.0.0/16（HQ-DIST-A の VLAN 10・HQ-DIST-B の VLAN 20 と サーバーの VLAN 100、管理 VLAN 99 は 10.1.99.0/27 と 10.1.99.32/27 に分ける）、大阪が 10.2.0.0/16（VLAN 10・20・99）、リンクが 10.0.66.0/24、ループバックが 10.0.255.200〜213 です。

### 機器と配線

機器：HQ-CORE・OSA-CORE（コアスイッチ。C6807-XL ×2 の VSS。ドメイン 100 と 200）、HQ-DIST-A・HQ-DIST-B・OSA-DIST（L3 スイッチ。C9300 ×2 のスタック。C9300-NM-8X の Te\<n>/1/1-2 がコアへ）、HQ-ACC-A・HQ-ACC-B・OSA-ACC1・OSA-ACC2（アクセススイッチ。C9200L-24T-4G。Gi1/1/1-2 がアップリンク）、HQ-WAN1・HQ-WAN2・OSA-WAN1・OSA-WAN2（ルーター）、HQ-PC-A・HQ-PC-B・OSA-PC1・OSA-PC2（PC）、HQ-SRV（Rocky Linux。Web）。テンプレート「お題 12 2 拠点の 3 階層ネットワーク（配置のみ）」を開くと配線と端末のアドレスまでそろいます。コアの VSS への変換（switch convert mode virtual と VSL）は業者が済ませています。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-CORE | Te1/1/1 ・ Te2/1/1 | HQ-DIST-A | Te1/1/1 ・ Te2/1/1 |
| 2 | HQ-CORE | Te1/1/2 ・ Te2/1/2 | HQ-DIST-B | Te1/1/1 ・ Te2/1/1 |
| 3 | HQ-CORE | Te1/1/8 ・ Te2/1/8 | HQ-WAN1 ・ HQ-WAN2 | Gi0/0 |
| 4 | HQ-WAN1 ・ HQ-WAN2 | Gi0/1 | OSA-WAN1 ・ OSA-WAN2 | Gi0/1 |
| 5 | OSA-CORE | Te1/1/8 ・ Te2/1/8 | OSA-WAN1 ・ OSA-WAN2 | Gi0/0 |
| 6 | OSA-CORE | Te1/1/1 ・ Te2/1/1 | OSA-DIST | Te1/1/1 ・ Te2/1/1 |
| 7 | HQ-DIST-A | Gi1/0/1 ・ Gi2/0/1 | HQ-ACC-A | Gi1/1/1 ・ Gi1/1/2 |
| 8 | HQ-DIST-B | Gi1/0/1 ・ Gi2/0/1 | HQ-ACC-B | Gi1/1/1 ・ Gi1/1/2 |
| 9 | OSA-DIST | Gi1/0/1 ・ Gi2/0/1 | OSA-ACC1 | Gi1/1/1 ・ Gi1/1/2 |
| 10 | OSA-DIST | Gi1/0/2 ・ Gi2/0/2 | OSA-ACC2 | Gi1/1/1 ・ Gi1/1/2 |
| 11 | HQ-ACC-A ・ HQ-ACC-B ・ HQ-ACC-B | Gi1/0/1 ・ Gi1/0/1 ・ Gi1/0/8 | HQ-PC-A ・ HQ-PC-B ・ HQ-SRV | Ethernet0 |
| 12 | OSA-ACC1 ・ OSA-ACC2 | Gi1/0/1 | OSA-PC1 ・ OSA-PC2 | Ethernet0 |

### 要件

コア（VSS）

1. シャーシ 1 を優先して Active にする（switch 1 priority 110、switch 2 priority 100）。プリエンプトはしない
2. デュアルアクティブを fast-hello で検知する（ドメインと、シャーシ間の専用ケーブルのポート Te1/3/3・Te2/3/3）。mac-address use-virtual で仮想 MAC を使う
3. ディストリビューション・WAN ルーターへのリンクは、シャーシ 1 と 2 に 1 本ずつ（no switchport のルーテッドリンク）
4. CEF の負荷分散は L4 のポート番号も使う（ip cef load-sharing algorithm include-ports source destination）

ディストリビューションとアクセス

1. ディストリビューションは利用者の VLAN と管理 VLAN 99 の SVI を持ち、STP（rapid-pvst）のルート（priority 4096）になる
2. アクセスへの 2 本はスタックの 2 台に 1 本ずつ。両側とも LACP（active）の EtherChannel にし、トランクで必要な VLAN だけを通す
3. アクセスは L2。端末のポートは portfast と BPDU ガード。管理アドレスは VLAN 99、ゲートウェイはディストリビューション

ルーティング

1. コア・ディストリビューション・WAN ルーターは OSPF エリア 0（MD5、リンクは point-to-point、passive-interface default）
2. 全部の機器で auto-cost reference-bandwidth 100000
3. ディストリビューションからコアへ 2 本、コアから相手の拠点へ 2 本（WAN-A と WAN-B）の等コストの経路を両方使う

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| HQ-CORE | Te1/1/1 10.0.66.1/30、Te2/1/1 10.0.66.5/30、Te1/1/2 10.0.66.9/30、Te2/1/2 10.0.66.13/30、Te1/1/8 10.0.66.17/30、Te2/1/8 10.0.66.21/30、Loopback0 10.0.255.200/32 |
| HQ-DIST-A | Te1/1/1 10.0.66.2/30、Te2/1/1 10.0.66.6/30、Vlan10 10.1.10.1/24、Vlan99 10.1.99.1/27、Loopback0 10.0.255.201/32 |
| HQ-DIST-B | Te1/1/1 10.0.66.10/30、Te2/1/1 10.0.66.14/30、Vlan20 10.1.20.1/24、Vlan99 10.1.99.33/27、Vlan100 10.1.100.1/24、Loopback0 10.0.255.202/32 |
| HQ-WAN1 ・ HQ-WAN2 | Gi0/0 10.0.66.18/30 ・ 10.0.66.22/30（コア側）、Gi0/1 10.0.66.25/30 ・ 10.0.66.29/30（WAN-A ・ WAN-B）、Loopback0 10.0.255.203 ・ 204 |
| OSA-WAN1 ・ OSA-WAN2 | Gi0/0 10.0.66.34/30 ・ 10.0.66.38/30（コア側）、Gi0/1 10.0.66.26/30 ・ 10.0.66.30/30、Loopback0 10.0.255.212 ・ 213 |
| OSA-CORE | Te1/1/8 10.0.66.33/30、Te2/1/8 10.0.66.37/30、Te1/1/1 10.0.66.41/30、Te2/1/1 10.0.66.45/30、Loopback0 10.0.255.210/32 |
| OSA-DIST | Te1/1/1 10.0.66.42/30、Te2/1/1 10.0.66.46/30、Vlan10 10.2.10.1/24、Vlan20 10.2.20.1/24、Vlan99 10.2.99.1/24、Loopback0 10.0.255.211/32 |
| アクセス（Vlan99） | HQ-ACC-A 10.1.99.2/27（GW .1）、HQ-ACC-B 10.1.99.34/27（GW .33）、OSA-ACC1 10.2.99.2/24、OSA-ACC2 10.2.99.3/24（GW 10.2.99.1） |
| 端末・サーバー（設定済み） | HQ-PC-A 10.1.10.11、HQ-PC-B 10.1.20.11、HQ-SRV 10.1.100.10、OSA-PC1 10.2.10.11、OSA-PC2 10.2.20.11 |

設定の値：

| 項目 | 値 |
| --- | --- |
| VSS（HQ-CORE・OSA-CORE） | switch virtual domain 100（OSA-CORE は 200）で switch 1 priority 110、switch 2 priority 100、dual-active detection fast-hello、mac-address use-virtual。interface range Te1/3/3, Te2/3/3 で dual-active fast-hello |
| CEF（コア） | ip cef load-sharing algorithm include-ports source destination |
| VLAN | HQ-DIST-A：10 USERS-A、99 MGMT。HQ-DIST-B：20 USERS-B、99 MGMT、100 SERVER。OSA-DIST：10 USERS-1、20 USERS-2、99 MGMT |
| STP | spanning-tree mode rapid-pvst。ディストリビューションは spanning-tree vlan （その VLAN） priority 4096。アクセスは portfast default と portfast bpduguard default |
| EtherChannel | ディストリビューション：Gi1/0/x と Gi2/0/x を channel-group N mode active（HQ は Po1、OSA は ACC1 が Po1・ACC2 が Po2）。アクセス：Gi1/1/1-2 を channel-group 1 mode active。どちらも Port-channel をトランク（allowed はそのブロックの VLAN） |
| OSPF | router ospf 1、router-id ＝ Loopback0、auto-cost reference-bandwidth 100000、passive-interface default、リンクだけ no passive-interface。network 10.0.0.0 0.0.255.255 area 0（ディストリビューションは拠点の 10.1.0.0 か 10.2.0.0 の /16 も）。area 0 authentication message-digest。リンクは ip ospf network point-to-point と ip ospf message-digest-key 1 md5 Minato#Ospf1 |

サーバーの準備（済み）：HQ-SRV は httpd（80）。

### 進める順番

1. コアの show switch virtual・show switch virtual role で VSS の状態を確かめ、優先度と fast-hello を入れる
2. アクセスとディストリビューションの VLAN・EtherChannel・STP・SVI。show etherchannel summary が Po1(SU) と (P)
3. 全部の機器の OSPF。show ip ospf neighbor と show ip route
4. ディストリビューションとコアの show ip route で、相手の拠点への経路が 2 本ずつあること
5. コアの CEF の設定。show ip cef exact-route で、いろいろなフローがどちらの WAN を通るかを見る
6. シャーシ・WAN ルーター・VSL を止めて、通信が続くことを確かめる（機器のペインのシャーシの電源、ルーターの電源、VSL の「切る」）

### つまずきやすい点

- VSS の設定は Active のシャーシに入れる（Standby のコンソールでは設定できない）。インターフェースはスイッチ番号から書く（Te1/1/1・Te2/1/1）
- switch N priority は次に役割を決めるとき（両方の再起動など）に効く。プリエンプトしないので、Active のシャーシが戻ってきても役割は入れ替わらない
- デュアルアクティブの検知がないと、VSL が切れたときに両方のシャーシが Active になり、同じルーター ID・同じアドレスの機器が 2 台できる（OSPF の DUP\_RTRID が出て隣接がまとまらない）。fast-hello はドメインの設定とポートの設定の両方が要る
- auto-cost reference-bandwidth は全部の機器でそろえる。1 台だけ違うと、その機器の出すコストだけが変わり、等コストでなくなって ECMP が崩れる（片方の WAN に寄る）
- ECMP はフローごとに経路を選ぶ。ping を何回打っても同じ組の端末は同じ経路を通る。経路が分かれるのを見るには、別の端末の組や、include-ports で別のポートの通信を比べる（show ip cef exact-route）
- maximum-paths を 1 にすると ECMP しない。既定は 4
- EtherChannel のモードは両側をそろえる。片側が on、片側が LACP だと束ねられず、EtherChannel ガード（channel-misconfig）で on の側のポートが err-disable になる。直したあと shutdown・no shutdown で戻す
- スタックの 2 台に 1 本ずつつなぐと、スタックのメンバーが 1 台止まっても EtherChannel とコアへの経路が片方残る。同じメンバーに 2 本つなぐと、そのメンバーの故障で両方切れる

### 考えてみよう

答えは「解答例」タブのお題 12 の最後にあります。

1. コアを VSS にすると、2 台の別々のコア（HSRP など）と比べて何がよいですか。デュアルアクティブの検知（fast-hello）がないと、VSL が切れたときに何が起きますか。
2. 全部の機器で auto-cost reference-bandwidth 100000 にそろえるのはなぜですか。1 台だけ入れ忘れると、どうなりますか。
3. アクセスとディストリビューションの間を EtherChannel にすると、STP でブロックされるポートがなくなるのはなぜですか。

### 変更課題

WAN-B の回線が従量課金になりました。ふだんは WAN-A だけを使い、WAN-A が切れたときだけ WAN-B を使うようにしてください（ECMP をやめる）。行きも帰りも同じにします。

- 確かめ方：HQ-CORE の show ip route 10.2.10.0 と OSA-CORE の show ip route 10.1.10.0 が WAN-A 側の 1 本だけになる。HQ-WAN1 の Gi0/1 を止めると、HQ-CORE の経路が WAN-B（10.0.66.22）に切り替わり、HQ-PC-A から OSA-PC1 に ping が通る
- ヒント：WAN-B の回線の両端（HQ-WAN2 と OSA-WAN2 の Gi0/1）で ip ospf cost を大きくします。片側だけだと、片方の向きだけが WAN-A に寄ります

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_LAN.xlsx」の「お題 12」シートにあります。

## お題 13 障害対応 本社キャンパス LAN（問い合わせ 6 件）

お題 5 で作った本社 LAN の運用中に届いた問い合わせです。構成・アドレス・パラメータはお題 5のとおりで、13-1 だけ交換した PC（PC3、HQ-ACC1 の Fa0/2）が増えています。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。

### 13-1 新しい PC がつながらない

> 申告（営業部）：営業部の佐藤さんの PC を新しい PC（PC3）に交換したら、ネットワークにつながらなくなった。席も LAN ケーブルも前と同じ（HQ-ACC1 の Fa0/2）。

ヒント：交換したのは PC。スイッチはそのポートの「いつもの相手」を覚えている。

### 13-2 開発部から社内 Web が開けない

> 申告（開発部）：開発部（VLAN 20）の PC2 から社内サーバー SRV1 の Web（https://10.1.100.10）が開けない。ping は通る。営業部の PC1 からは開ける。作業記録：昨日、セキュリティ担当の依頼で「開発部から SRV1 への SSH を禁止する」設定をコアに入れた。

ヒント：ping は通るのに Web だけ通らない。L3 までは正常。

### 13-3 2 階（HQ-ACC2）の全員がつながらない

> 申告（2 階の利用者・監視）：2 階（HQ-ACC2 の配下）の PC2 も、サーバーの SRV1 も、まったくつながらない。1 階（HQ-ACC1）は問題ない。作業記録：来月の会議室用に VLAN 30 を用意する作業を、昨日 HQ-ACC2 で始めたところだった。

ヒント：2 階の全員に共通するのは HQ-ACC2 とその上り。SSH で入れないときはコンソール（機器をクリック）。

### 13-4 コアの作業のあと EtherChannel のエラーが出た

> 申告（監視）：夜間に HQ-CORE2 の Port-channel1（HQ-CORE1 との間）を作り直した。そのあと HQ-CORE1・HQ-CORE2 に EtherChannel とスパニングツリーのエラーが出た。今のところ利用者からの申告はない。

ヒント：err-disabled になった理由（Reason）を見る。両端の設定を並べる。

### 13-5 OSPF のネイバーがダウンしたまま

> 申告（監視）：HQ-WAN で「%OSPF-5-ADJCHG: … Nbr 10.0.255.12 … to DOWN」が出て、そのまま戻らない。利用者からの申告はない。作業記録：OSPF の認証キーを新しいものに切り替える作業を HQ-WAN から始めたが、途中で別の対応に呼ばれた。新しいキーは Minato#Ospf2。

ヒント：作業は「途中」だった。どこまで終わっていたか。

### 13-6 HQ-ACC2 に SSH で入れない

> 申告（ネットワーク管理者）：管理端末 ADM1 から HQ-ACC2（10.1.99.22）に SSH で入れなくなった。HQ-ACC1 には入れる。作業記録：先週、HQ-ACC2 の管理アクセス用の ACL を作り直した。

ヒント：SSH で入れない機器にはコンソールでつなぐ。ping は通るか。

### 直したあとの確認

申告ごとの確認（16 件）は「試験項目一覧\_LAN.xlsx」の「お題 13」シートにあります。

## お題 14 障害対応 Catalyst の L2・L3

お題 8 の物流センターと、お題 25 の拠点間ネットワークの運用中に届いた問い合わせです。14-1〜14-3 はお題 8、14-4〜14-6 はお題 25の構成・アドレス・パラメータのとおりです。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。

### 14-1 倉庫の作業端末とカメラが全部つながらない

> 申告（倉庫の現場リーダー）：朝から倉庫の作業端末（VLAN 20）と監視カメラ（VLAN 40）がすべてつながらない。事務所（VLAN 10）は問題ない。作業記録：今朝、故障した LC-ACC3 を予備のスイッチに交換し、前の設定を流し込んだ（予備機は以前、別の倉庫で使っていたもの）。

ヒント：消えたのはポートの設定ではなく VLAN そのもの。いまの VLAN の一覧は、どの機器から配られたものか（show vtp status）。

### 14-2 ディストリビューション間の Po1 が 1 本しか使われていない

> 申告（監視担当）：LC-DIST1 と LC-DIST2 の間の Port-channel1 で、メンバー 2 本のうち 1 本が使われていない。利用者からの申告はない。作業記録：昨夜、LC-DIST2 の Gi1/0/2 のケーブルを交換し、インターフェースの設定を打ち直した。

ヒント：束ねられないメンバーは、相手よりも自分の仲間と設定が違うことが多い。2 本の show running-config interface を見比べる。

### 14-3 交換したスイッチの配下でアドレスが取れない

> 申告（物流センターの事務所）：LC-ACC2 を新しいスイッチに交換したら、そこにつながる作業端末（HT1）と事務所の PC2 がアドレスを取れない（169.254.x.x になる）。ほかのスイッチの配下は問題ない。作業記録：交換後、保管していた設定を流し込み、DHCP スヌーピングを有効にし直した。

ヒント：LC-ACC2 の show ip dhcp snooping を、問題のない LC-ACC1 と見比べる。要求はリレーする LC-DIST まで届いているのに、なぜ捨てられるのか。

### 14-4 大阪の事務所（VLAN 120）だけ本社に届かない

> 申告（大阪倉庫の事務所）：大阪倉庫の事務所（VLAN 120、OSK-PC2）から本社のサーバー SRV1 に届かない。作業場（VLAN 110、OSK-PC1）は問題ない。作業記録：昨日、OSK-SW2 の OSPF の設定を見直した。

ヒント：VLAN 120 のゲートウェイはどちらのスイッチか（show vrrp brief）。そのスイッチは本社への経路を持っているか。

### 14-5 工場から本社にも DC にも届かない

> 申告（工場の生産管理）：工場の PC（FAC-PC）と IoT 機器から、本社のサーバー SRV1 にも DC の DC-SRV にも届かない。工場の中どうしは問題ない。作業記録：先週、FAC-BR の再配布の設定を整理した（route-map を付け直した）。

ヒント：工場の中は EIGRP。FAC-RTR は外への経路を誰から、どうやって教わるはずか。EIGRP の隣接があるのに経路が来ないなら、渡す側の設定を見る。

### 14-6 キャリア A の障害で DC に届かない

> 申告（情報システム部）：今朝からキャリア A の網内で障害が起きている（キャリアから連絡あり。EDGE とキャリア A の間の回線は生きている）。予備のキャリア B に切り替わるはずが、本社・大阪・工場のどこからも DC（DC-SRV）に届かない。作業記録：先月、EDGE の IP SLA の監視先を変えた。

ヒント：切り替えの引き金は IP SLA。いま何に ping を打っていて、その相手はキャリア A の網内が切れたときに応答しなくなるか。

### 直したあとの確認

申告ごとの確認（14 件）は「試験項目一覧\_LAN.xlsx」の「お題 14」シートにあります。

## お題 15 障害対応 切り替わらない ①（ゲートウェイの冗長とタイマー）

「冗長にしてあるのに切り替わらない」「切り替わったのに戻らない」という問い合わせです。15-1 はお題 5、15-2 はお題 8、15-3 はお題 58、15-4・15-6 はお題 25、15-5 はお題 26の構成・アドレス・パラメータのとおりです。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。切り替えの不具合は、ふだんの状態を見ても原因が出ないことが多いので、申告と同じ状態（回線を外す・戻す）を作って確かめます。

### 15-1 切替試験で HSRP が切り替わらない

> 申告（情報システム部）：昨夜の切替試験で、HQ-CORE1 の上り（Gi2/0/1、HQ-WAN との間）を shutdown したが、VLAN 10・99・100 の HSRP は HQ-CORE1 が Active のままで、手順書の期待値（HQ-CORE2 が Active になる）にならなかった。通信は止まらなかった。試験のあと Gi2/0/1 は no shutdown で戻してある。作業記録：先月、HQ-CORE1 を確実に Active にしたいと言われ、HSRP の優先度を上げた。

再現のしかた：HQ-CORE1 の Gi2/0/1 を shutdown する（試験と同じ）。確かめたら no shutdown で戻す。

ヒント：切り替わるかどうかは「下げた後の優先度」と「相手の優先度」の大小で決まる。優先度を上げたとき、いっしょに見直すべき値は何だったか。

### 15-2 上り回線の故障中、事務所だけ本社に届かない

> 申告（物流センターの事務所）：今朝から LC-DIST1 の上り回線（LC-WAN との間）が故障している（業者を手配済み）。倉庫の作業端末（VLAN 20）と管理端末 ADM1 は本社のサーバー HQ-SRV（10.1.100.10）に届くが、事務所の PC（VLAN 10）からは届かない。作業記録：先週、LC-DIST1 の Vlan10 の設定を作り直した（DHCP リレーの設定を整理するため）。

ヒント：VLAN 10 のゲートウェイはいまどちらのスイッチか。そのスイッチは本社への経路を持っているか。ほかの VLAN と何が違うのか。

### 15-3 切替試験で ISP-B に切り替わらない

> 申告（情報システム部）：今夜の切替試験。手順書どおり HQ-EDGE1 の ISP-A 側のケーブル（Gi0/0）を抜いたところ、社内からインターネットにまったく出られなくなった（ケーブルは抜いたまま。試験を続けたい）。手順書の期待値は「HQ-EDGE2 が HSRP の Active になり、ISP-B から出られる」。作業記録：先週、故障した HQ-EDGE2 を予備機に交換し、保管していた設定を流し込んだ。

ヒント：お題 70-2 と症状は同じだが、今回は HQ-EDGE1 の優先度はきちんと下がっている。下がったのに、なぜ相手が Active を取りにこないのか。

### 15-4 復旧したのに VRRP のマスターが戻らない

> 申告（大阪倉庫）：昨日、OSK-SW1 の上り回線（ABR-OSK との間）が 1 時間ほど切れた（復旧済み）。そのあとも作業場（VLAN 110）の通信は OSK-SW2 を通ったままで、設計（VLAN 110 は OSK-SW1 がマスター）に戻らない。通信はできている。作業記録：先月「VRRP が戻るときに一瞬通信が止まる」と言われ、OSK-SW1 の VRRP の設定を変えた。

ヒント：VRRP は何も設定しなければプリエンプトする。瞬断への対処として何を変えたのか、show vrrp の Preemption の行を見る。

### 15-5 タイマーを短くしたあと、ISP-A の障害で切り替わらない

> 申告（仙台営業所）：今朝から ISP-A の網内で障害が起きている（ISP-A から連絡あり。SDJ-RT1 と ISP-A の間の回線は生きている）。予備の ISP-B 側に切り替わるはずが、仙台の PC から本社のサーバー SRV1 に届かない。作業記録：先週、障害のときに早く切り替わるよう、本社の HQ-CORE と HQ-VPN1・HQ-VPN2 の間の OSPF のタイマーを短くした。

ヒント：仙台の側はきちんと Tunnel2 に移っている。ping の返事（Destination host unreachable）を返しているのは誰か。その機器はふだん使われていないので、問題があっても気づかれにくい。

### 15-6 DC 向けがずっと予備のキャリア B を通る

> 申告（情報システム部）：回線の利用状況を見ると、先週から DC 向けの通信がすべて予備のキャリア B を通っていて、本線のキャリア A はまったく使われていない（キャリア A に障害の連絡はない）。作業記録：先週、EDGE の IP SLA の監視の間隔を 5 秒から 10 秒に変えた（そのままでは変えられなかったので、一度消して作り直した）。

ヒント：track が Down になる理由は「監視先に届かない」だけではない。SLA そのものは動いているか（show ip sla summary の行頭の記号と Last Run）。

### 直したあとの確認

申告ごとの確認（17 件）は「試験項目一覧\_LAN.xlsx」の「お題 15」シートにあります。

## お題 16 障害対応 スタックと AAA

「スタックにしたのに止まった」「ISE のアカウントで入れない・入れすぎる」という問い合わせです。どれも お題 9 の構成・アドレス・パラメータのとおりです。ISE が動いている間、SSH は ISE のアカウント（admin01 / Minato#Admin01、oper01 / Minato#Oper01）で入り、コンソールはローカルの netadmin / Minato#Adm1n で入ります。enable は Minato#En4ble、ISE の GUI は admin / Minato#Ise2026。ADM-PC から SSH して症状を確かめ、ISE の TACACS Live Logs と機器の show logging を見比べます。

### 16-1 交換した 2 号機の PC がつながらない

> 申告（11 階の総務課）：昨日、故障した FL11-STK の 2 号機を予備機と交換した。交換後、2 号機のポートにつないでいる PC11-2 がネットワークにつながらない（アドレスも取れない）。1 号機側の PC11-1 は問題ない。show switch を見ると 2 台ともスタックには参加しているように見える。作業記録：予備機は倉庫にあったもので、以前は別のフロアのスタックで使っていた。

ヒント：show switch の番号の列を見る。予備機は以前のスタックで何番だったか。ポート名 GiN/0/x の N は何を表すか。

### 16-2 1 号機の故障で 2 号機の PC もつながらない

> 申告（11 階の総務課）：FL11-STK の 1 号機が故障で止まった（交換部品は手配中）。2 号機は動いているのに、2 号機につないでいる PC11-2 も含めてフロア全体が本社のサーバーにつながらない。スタックは冗長構成のはずなのに、なぜ全断したのか。作業記録：1 年前のフロア改装で、上りのケーブルを差し替えている。

ヒント：show etherchannel summary で、Po11 のメンバーはどのメンバースイッチのポートか。直すのは設定だけでなく配線も（キャンバスでケーブルをつなぎ替える）。

### 16-3 HQ-CORE に ISE のアカウントで入れない

> 申告（ネットワーク運用チーム）：HQ-CORE に SSH すると、ISE のアカウント（admin01 など）ではログインできない。緊急用のローカルユーザー（netadmin）なら入れる。FL11-STK には ISE のアカウントで問題なく入れる。作業記録：先週、HQ-CORE の AAA の設定を見直して入れ直した。ISE の設定は変えていない。

ヒント：ISE の TACACS Live Logs で、HQ-CORE からの要求はどのアドレスから来ているか。ISE に登録した HQ-CORE のアドレスと見比べる。netadmin で入れてしまうのはなぜか。

### 16-4 ログインできるが、すぐに # にならない

> 申告（ネットワーク運用チーム）：FL11-STK に admin01（ISE の管理者グループ）で SSH するとログインはできるが、プロンプトが FL11-STK> で、設定するには enable が要る。HQ-CORE ではログインしてすぐ HQ-CORE# になる。運用担当（oper01）も同じ。作業記録：先週、FL11-STK の AAA の設定を整理した。

ヒント：特権レベル 15 を返しているのは ISE の TACACS プロファイル。機器がそれを ISE に聞きにいくための設定は何か。HQ-CORE の show running-config | include aaa と見比べる。

### 16-5 ISE の停止中、緊急の設定変更ができない

> 申告（ネットワーク運用チーム）：ISE の定期メンテナンスで ISE が止まっている間に、HQ-CORE で緊急の設定変更が必要になった。手順どおり緊急用の netadmin で SSH ログインはできたが、configure terminal で「Command authorization failed.」と表示されて何もできない。ISE はあと 2 時間戻らない。

ヒント：ログインの認証とコマンドの認可は別々の方式リスト。ISE に届かないとき、コマンドの認可は次に何を試すか。SSH で直せないなら、どこからなら入れるか。

### 16-6 運用担当のアカウントで設定変更ができてしまう

> 申告（監査担当）：監査で、運用担当のアカウント（oper01）で FL11-STK の設定が変更されていたことがわかった。運用担当は show などの確認のコマンドだけを使える決まりのはず。実際に oper01 で入ると configure terminal ができてしまう。作業記録：先月、ISE の Device Admin のポリシーを作り直した。

ヒント：TACACS Live Logs の oper01 の Authorization の行と、Work Centers → Device Administration のポリシー。NW-OPER のルールは、どのコマンドセットを使っているか。

### 直したあとの確認

申告ごとの確認（12 件）は「試験項目一覧\_LAN.xlsx」の「お題 16」シートにあります。

## お題 17 障害対応 営業所の LAN

神戸営業所の問い合わせです。17-1〜17-6 は お題 10 の構成・アドレス・パラメータのとおりです。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble、ISE の GUI は admin / Minato#Ise2026。認証がからむものは「スイッチの show authentication sessions → ISE の Live Logs → 割り当てられた VLAN と、その VLAN の通り道」の順に追います。

### 17-1 派遣社員の PC が社員用の VLAN に入っている

> 申告（監査担当）：監査で「派遣社員の PC（KOB-PC2、con36 でログイン）が社員用のアドレス（10.15.10.x）になっていて、業務時間外も業務システムに入れる」と指摘された。作業記録：先週、ISE の認可ルールを整理した。

ヒント：ISE の Live Logs で、con36 がどの認可ルールに当たり、どのプロファイルが返ったか。

### 17-2 交換した複合機がつながらない

> 申告（神戸営業所）：神戸営業所の複合機（KOB-MFP）を新しい機種に交換したら、ネットワークにつながらず印刷できない（アドレスが取れない）。LAN ケーブルとポート（KOB-SW1 の Fa0/3）は前と同じ。

ヒント：MAB の ID は MAC アドレス。show authentication sessions interface Fa0/3 details の MAC と、ISE に登録してあるエンドポイントの MAC。登録を直したら、ポートで認証をやり直させる。

### 17-3 ソフトフォンの音声が途切れる

> 申告（神戸営業所）：神戸営業所のソフトフォンで、閉域網が混む時間帯に音声が途切れる。音声を優先する QoS は入っているはず。作業記録：先週、KOB-SW1 の執務エリアのポート（Fa0/1〜5）の設定を整理した。

ヒント：call の結果に、相手に届いたときの DSCP が出る。KOB-SW1 の show mls qos interface Fa0/1 の trust state。mls qos を有効にしたスイッチは、信頼しないポートで受けた DSCP をどうするか。

### 17-4 回線 A の障害中、社員の PC の半分が本社につながらなかった

> 申告（神戸営業所）：先週、閉域網 A（KOB-RT1 側）の障害が 1 時間あった間、社員用 VLAN の PC の半分くらいが本社につながらなかった。派遣用・来客用の VLAN の PC は問題なかった。B 回線は生きていた。

再現のしかた：HQ-CORE の Gi1/0/1（回線 A）のリンクを外す。確かめたら戻す。

ヒント：GLBP は端末ごとに転送役を振り分ける。KOB-RT1 の show glbp を VLAN（グループ）ごとに見比べ、社員用（グループ 10）だけ違うところを探す。

### 17-5 派遣社員が昼間に業務システムを使えない

> 申告（神戸営業所）：派遣社員の KOB-PC2 から、平日の昼間なのに業務システム（https://10.1.100.10）が使えない。夕方 5 時を過ぎると使えるようになる、という声もある。作業記録：先週、KOB-RT1・KOB-RT2 の IOS を更新し、設定を入れ直した。

試すときの注意：時間帯の ACL なので、結果は試す時刻で変わる。平日の日本時間 8〜17 時に試す。

ヒント：show time-range の active／inactive と show clock。time-range は何の時刻で判定するか。

### 17-6 会議室で来客の PC がつながらない

> 申告（総務部）：会議室（KOB-SW1 の Fa0/6）で来客の PC（KOB-GUEST）をつないでも、ゲスト用のネットワークにつながらない（アドレスが 169.254.x.x になる）。社員の PC は会議室でもつながる。作業記録：KOB-SW1 のトランクの設定を見直した。

ヒント：KOB-SW1 の show authentication sessions interface Fa0/6 details では、来客用の VLAN 99 に入っている。その VLAN のフレームはルーターまで届いているか（show interfaces trunk）。

### 直したあとの確認

申告ごとの確認（12 件）は「試験項目一覧\_LAN.xlsx」の「お題 17」シートにあります。

## お題 18 障害対応 STP と ARP

L2 のループと、アドレスと MAC の対応（ARP）がからむ問い合わせです。18-1 は お題 6、18-2 は お題 8、18-3〜18-6 は お題 5 の構成・アドレス・パラメータのとおりで、申告に出てくる機器（MEET-SW・VISITOR・SPARE-SW・PC3・PRN1・ENT-CTL）はテンプレートに置いてあります。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。L2 は「ポートの状態（err-disabled・STP の役割）→ MAC アドレステーブル」、ARP は「返ってきた MAC は誰のものか → その MAC はどのポートにいるか」の順に追います。

### 18-1 会議室の小型スイッチのあと、来客用ネットワークが全館で不通

> 申告（総務部）：14 時ごろから、1 階・2 階どちらの会議室でも来客用ネットワーク（ゲスト VLAN 50）につながらない（アドレスが取れない）。社員の PC は問題ない。2 階の会議室（HQ-ACC2 の Fa0/5・Fa0/6）では、来客が持ち込んだ小型スイッチ（MEET-SW、設定のできない製品）に GUEST2 と VISITOR をつないでいる。作業記録：先月、「来客の機器をつなぐとポートが止まる」という苦情を受けて、会議室のポートの STP の設定を変えた。

ヒント：HQ-ACC2 の show logging の MACFLAP。設定のできない小型スイッチは BPDU を素通しする。bpdufilter を入れたポートは BPDU を送るか、受けたらどうするか。

### 18-2 交換したスイッチの配下が全部つながらない

> 申告（物流センター）：物流センターの LC-ACC3 を、故障のため予備機と入れ替えた。それ以来、LC-ACC3 につながる端末（PC3・カメラ CAM1）がまったく通信できない（PC3 はアドレスも取れない）。LC-ACC3 の上り 2 本のリンクは up。予備機は以前検証環境で使っていたもので、本番のコンフィグを流し込んで使った（エラーは出なかった）。

ヒント：LC-DIST1 の show logging と show spanning-tree inconsistentports。上りは up なのに、なぜ転送しないか。予備機に残っていた設定（LC-ACC3 の show running-config | include priority）。

### 18-3 席に増設したスイッチの先の PC がつながらない

> 申告（本社 1 階の社員）：1 階の島で席が足りず、倉庫にあった古いスイッチ（SPARE-SW）を HQ-ACC1 の Fa0/3 の床のジャックにつなぎ、そこに PC3 をつないだ。PC3 がネットワークにつながらない（アドレスが取れない）。いったん SPARE-SW の電源を入れ直したが変わらない。

ヒント：HQ-ACC1 の show interfaces status err-disabled と show logging。SPARE-SW の電源を入れ直しても戻らないのは、ポートを止めたのが HQ-ACC1 だから。止まったポートはどうすれば戻るか。

### 18-4 社内 Web が開けない（ping は通る）

> 申告（情報システム部）：今朝から、どの PC からも社内 Web（SRV1、https://10.1.100.10）が開けない（すぐにエラーになる）。ping は通る。サーバー担当によると SRV1 は正常に動いていて、設定も変えていない。作業記録：昨日、2 階にネットワークプリンター（PRN1）を新しく置き、HQ-ACC2 の Fa0/5 をサーバー VLAN で使えるようにした（プリンターには 10.1.100.50 を割り当てたとのこと）。

ヒント：ping に答えているのは本当に SRV1 か。HQ-CORE1 の show ip arp 10.1.100.10 の MAC と、その MAC がいるポート（HQ-ACC2 の show mac address-table address）。

### 18-5 マザーボード交換のあと SRV1 に届かない

> 申告（サーバー担当）：昨夜、SRV1 のマザーボード（NIC 一体型）を交換した。作業後、どの PC からも SRV1 に届かない（ping もタイムアウト）。サーバー担当によると、OS と IP アドレスの設定は交換前と同じ。HQ-ACC2 の Fa0/8 のポートセキュリティ（sticky）は、手順どおり新しい MAC アドレスで登録し直した。SRV1 のリンクは up。

ヒント：HQ-CORE1 の show ip arp 10.1.100.10 の Age（- は固定の登録）と、show running-config | include ^arp。

### 18-6 入退室管理装置の画面が各フロアから開けない

> 申告（総務部）：今朝から、各フロアの PC（PC1・PC2）からも管理端末（ADM1）からも、入退室管理装置（ENT-CTL、http://10.1.100.60）の管理画面が開けない（タイムアウト）。同じサーバー VLAN の SRV1 からは開ける。装置は 10 年前に業者が設定したもので、それ以来設定は変えていない。作業記録：昨夜、セキュリティ基準に合わせて HQ-CORE1・HQ-CORE2 の全 SVI に no ip proxy-arp を入れた。

ヒント：ENT-CTL の ipconfig のマスク。そのマスクだと、10.1.10.x の PC への返事をどこへ送ろうとするか。それに代わりに答えていたのは誰で、昨夜何を止めたか。

### 直したあとの確認

申告ごとの確認（11 件）は「試験項目一覧\_LAN.xlsx」の「お題 18」シートにあります。

## お題 19 障害対応 冗長化

「冗長にしてあるのに、片方が止まったら通信できない」問い合わせです。19-1・19-4・19-6 は お題 5、19-2 は お題 8、19-3・19-5 は お題 25 の構成・アドレス・パラメータのとおりです。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。止まった機器や切れた回線は、テンプレートを開いた時点でその状態になっています（19-4 と 19-6 を除く）。冗長化は「ふだん使っていない側の設定」が抜けていても、ふだんは通信できてしまいます。2 台の設定を見比べ、申告と同じ状態で確かめます。

### 19-1 HQ-CORE1 の停止試験で会議室の VLAN だけつながらない

> 申告（情報システム部）：今夜の停止試験で HQ-CORE1 の電源を切ったところ、先月追加した会議室の VLAN 30（PC3）だけ、本社のサーバー SRV1 にも WAN にも届かなかった。ほかの VLAN は HQ-CORE2 に切り替わった。HQ-CORE1 は止めたまま（試験を続けたい）。

会議室の PC3（10.1.30.21、HQ-ACC2 の Fa0/3）をテンプレートに置いてあります。

ヒント：HQ-CORE2 の show standby brief に Vl30 はあるか。ほかの VLAN と見比べる。PC3 のゲートウェイ（10.1.30.1）は、どの機器のどの設定で持っているアドレスか。

### 19-2 LC-DIST2 の保守中、カメラの映像だけ届かない

> 申告（物流センター）：今日は LC-DIST2 の部品交換のため、電源を切っている。そのあいだ、倉庫のカメラ CAM1（VLAN 40）の映像が本社（HQ-SRV）に届かない。ほかの端末は LC-DIST1 経由で問題なく使えている。作業記録：先月、LC-ACC3 の上りポート（Gi0/1）を設定し直した。

ヒント：CAM1 がつながる LC-ACC3 の show interfaces trunk と show running-config。上りの 2 本（Gi0/1・Gi0/2）で、VLAN 40 を通す設定になっているのはどちらか。ふだん気づかなかったのはなぜか（VLAN 40 はどの MST インスタンスで、ルートはどちらか）。

### 19-3 上りの切替試験で作業エリアの PC が本社に届かない

> 申告（大阪倉庫）：今夜の切替試験で、OSK-SW1 の上り（ABR-OSK との間）のケーブルを抜いたところ、作業エリア（VLAN 110）の OSK-PC1 から本社の SRV1 に届かなくなった。設計では VRRP で OSK-SW2 がマスターになり、OSK-SW2 経由で通信が続くはず（ケーブルは抜いたまま。試験を続けたい）。作業記録：先月、OSK-SW2 の Vlan110 を作り直した。

ヒント：OSK-SW1 と OSK-SW2 の show vrrp brief。グループ 110 の仮想アドレスは 2 台で同じか。OSK-PC1 のゲートウェイはどのアドレスか。

### 19-4 HQ-CORE1 の再起動後、十数秒 WAN に出られない

> 申告（情報システム部）：昨夜、HQ-CORE1 を OS 更新のため再起動した。再起動が終わって HQ-CORE1 が戻ってきた直後の十数秒、1 階の PC（VLAN 10）から WAN（HQ-WAN、10.0.255.1）に出られなかった。止まっている間は HQ-CORE2 に切り替わって問題なかった。HQ-CORE2 には「再起動後は 60 秒待ってから Active を取り返す」設定が入っている。作業記録：先月、HQ-CORE1 を交換した（設定は手順書から入れた）。

このお題はタイマーが実際の時間で進みます。キャンバスで HQ-CORE1 の電源を切って入れ直し、PC1 から ping 10.0.255.1 を数秒おきに打つと再現できます。

ヒント：入れ直した直後、HQ-CORE1 の OSPF の隣接は FULL か（show ip ospf neighbor）。そのとき HSRP の Active はどちらか。「60 秒待ってから取り返す」は、取り返す側と取り返される側のどちらに入れる設定か。

### 19-5 キャリア B の障害中、工場の IoT 機器から DC に届かない

> 申告（工場）：今朝からキャリア B の網内で障害が起きている（キャリア B から連絡あり。EDGE とキャリア B の間の回線は生きている）。工場の IoT 機器（FAC-IOT）から DC のサーバー（DC-SRV）にデータが届かない。ほかの通信（キャリア A 経由）は問題ない。IoT 機器のデータは平常時はキャリア B を通す設計。

テンプレートを開いた時点で、CARRIER-B と DC-RTR の間は切れています（キャリア B の網内の障害の代わり）。

ヒント：EDGE の show route-map PBR-IOT。次ホップ（100.64.2.1）は直結で生きているので、PBR はそこへ送り続ける。キャリア A のデフォルトルートは何で見張っているか（show track）。同じ仕組みを PBR の次ホップに付けるには。

### 19-6 監視で HSRP の Active が 2 台と出る

> 申告（情報システム部）：監視サーバーから「VLAN 10 の HSRP で、HQ-CORE1 と HQ-CORE2 の両方が Active」と通知が出ている。利用者からの申告はない。作業記録：先週、HQ-CORE2 の Vlan10 を作り直した（ほかの VLAN の設定をひな形にした）。

ヒント：HQ-CORE1 と HQ-CORE2 の show standby で、VLAN 10 の仮想 MAC とバージョンを見比べる。HSRP のバージョン 1 と 2 は、hello を同じ宛先に送るか。

### 直したあとの確認

申告ごとの確認（11 件）は「試験項目一覧\_LAN.xlsx」の「お題 19」シートにあります。

## お題 20 障害対応 アクセス層の保護

本社 5 階のアクセス層の問い合わせです。20-1〜20-6 は お題 11 の構成・アドレス・パラメータのとおりです（DHCP の端末はアドレスを取った状態から始まります）。ログインは netadmin / Minato#Adm1n、enable は Minato#En4ble。同じ VLAN の中の制御は、どのスイッチのどのポート（または VLAN）で効いているかを先に確かめます。show vlan private-vlan・show interfaces switchport・show ip verify source・show vlan access-map・show mac access-group・show spanning-tree・show udld が手がかりです。

### 20-1 来客の G-1・G-2 がつながらない

> 申告（総務部）：来客スペースの G-1・G-2 がネットワークにつながらない（アドレスが取れない）。展示コーナーの KIOSK-1・KIOSK-2 は使える。作業記録：先週、F5-ACC1 のアップリンクの許可 VLAN を見直した。

ヒント：G-1 と KIOSK-1 のフレームは、トランクをどの VLAN で通るか。F5-ACC1 の show interfaces trunk と show vlan private-vlan。

### 20-2 KIOSK-1 と KIOSK-2 の間でデータを共有できない

> 申告（広報部）：展示コーナーの KIOSK-1 と KIOSK-2 の間で、デモのデータを共有できなくなった（どちらもゲートウェイと G-PRN には届く）。作業記録：先週、来客スペースのレイアウト変更で、F5-ACC1 のポートの設定を入れ直した。

ヒント：F5-ACC1 の show vlan private-vlan（どのポートがどの secondary VLAN にいるか）と show interfaces Gi1/0/3 switchport。

### 20-3 管理 PC がどこにも通信できない

> 申告（情報システム部）：管理 PC（ADM-PC）がどこにも通信できない。リンクランプは点いていて、ほかの社員の PC は問題ない。作業記録：昨日、ADM-PC をブースの席に移す予定で F5-ACC2 の設定を変えたが、移設は中止になった（PC は元の席のまま）。

ヒント：F5-ACC2 の show ip verify source（Fa0/2 の Filter-mode と IP-address）と show ip source binding（どのインターフェースのバインディングか）。

### 20-4 個室ブースの PC がつながらない

> 申告（総務部）：個室ブースの BOOTH-1・BOOTH-2 がどこにもつながらない（アドレスは取れている）。作業記録：セキュリティ診断の指摘を受けて、ブースのポートの MAC ACL を「IPv4 だけ通す」内容に書き直した。

ヒント：BOOTH-1 の arp -a（ゲートウェイの MAC が入るか）。F5-ACC2 の show access-lists（MACL-BOOTH の中身）。MAC ACL はどんなフレームに効き、IPv4 のパケットには効くのか。

### 20-5 管理 PC からプリンターの管理画面が開けない

> 申告（情報システム部）：管理 PC（ADM-PC）からプリンター PRN の管理画面（http://10.21.10.20/）が開けない。しかも、ほかの社員の PC からは開けてしまうと報告があった。作業記録：先週、F5-DIST の ACL-PRN-WEB を「管理 PC を許可、ほかを拒否」と読みやすく書き直した。

ヒント：F5-DIST の show vlan access-map VM-USERS（どの ACL に合ったら、どうするか）と show access-lists ACL-PRN-WEB。VLAN アクセスマップの中の ACL の permit・deny は何を意味するか。

### 20-6 5 階の社員の席がほとんどつながらない

> 申告（総務部）：午後から 5 階の社員の席とサイネージがほとんどつながらない。スイッチのポートのランプが激しく点滅している。作業記録：午前中に 5 階で配線工事があり、F5-ACC1 と F5-ACC2 の間のケーブルを張り替えた。先月、「aggressive は誤検知が怖い」として、スイッチ間の UDLD を通常モードにし、F5-ACC2 のループガードも外した。

ヒント：F5-ACC2 の show spanning-tree vlan 10（Gi0/2 の役割と状態）と show udld Gi0/2。リンクの画面（F5-ACC1 と F5-ACC2 の間のリンク）。直すのはケーブルだけでよいか。

### 直したあとの確認

申告ごとの確認（6 件）は「試験項目一覧\_LAN.xlsx」の「お題 20」シートにあります。
