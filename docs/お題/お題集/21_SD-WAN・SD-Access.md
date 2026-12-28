# SD-WAN・SD-Access

Catalyst SD-WAN と SD-Access（Catalyst Center・ISE）のお題です。構築のお題 127・128、障害対応のお題 129。

確かめる項目は、このタブには書かず「試験項目一覧\_SD-WAN・SD-Access.xlsx」（Excel、お題ごとのシート）にまとめています。正常系 23・セキュリティ 10・故障試験 10・直したあとの確認 8、合わせて 51 件。結果・実施日・実施者を書き込めます。

進め方・アドレス設計・共通の値・障害対応の進め方と報告書のひな形は はじめに タブ、設定の答えは 解答例 タブにあります。

構築のお題（127・128）の最後に、「考えてみよう」（なぜその設定・その順番にするのか）と「変更課題」（要件が変わったときに自分で設定を直す）があります。答えは解答例タブの各お題の最後です。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 127 SD-WAN で拠点 WAN を刷新 | Catalyst SD-WAN（コントローラー 4 台・エッジ 4 台）、MPLS とインターネットの 2 回線、ハブ＆スポーク、アプリケーション認識ルーティング、graceful restart | SD-WAN 一式・L3 スイッチ 1・ルーター 1 | ★★★ | 3〜4 時間 |
| 128 SD-Access で本社新館を構築 | Catalyst Center と ISE、LISP・VXLAN のファブリック、802.1X / MAB で VLAN と SGT、VN と SGACL によるセグメンテーション、ボーダー 2 台から VN ごとの BGP | Catalyst Center・ISE・L3 スイッチ 3・C9300 スタック 2 | ★★★★ | 4〜5 時間 |
| 129 障害対応 クラウドと SDN | 問い合わせ 4 件：AWS のルートテーブル、ACI の外部へのサブネット広告、SD-WAN の WAN Edge リスト、ISE の認可プロファイル | サンドボックスの完成済みテンプレート 4 つ（障害入り） | ★★★ | 1.5〜2 時間 |

## お題 127 SD-WAN で拠点 WAN を刷新（MPLS とインターネットの 2 回線）

データセンター（DC）と大阪・名古屋の拠点を結ぶ WAN を、Cisco Catalyst SD-WAN に置き換えます。コントローラー（Manager・Validator・Controller 2 台）はインターネット上のクラウドに置き、拠点のエッジ（Catalyst 8300）は MPLS 閉域網とインターネットの 2 回線の上にトンネルを張ります。拠点どうしの通信は DC を経由させ（DC で検査するため）、音声は MPLS を優先します。回線・エッジ・コントローラーのどれが 1 つ止まっても業務が続き、登録していない機器はオーバーレイに入れないことがゴールです。

*Diagram: 制御はクラウドのコントローラー、データは 2 回線の IPsec トンネル (お題 127 の構成 · コントローラーはクラウド、エッジは 2 回線)*

コントローラー（インターネット上のクラウド）\
MANAGER · GUI・WAN Edge リスト\
VALIDATOR · 最初の接続先・認証\
CONTROLLER1 · OMP・ポリシー\
CONTROLLER2 · OMP・ポリシー\
制御（DTLS）\
INTERNET · color biz-internet 制御とデータ\
MPLS-PE（閉域網） · color mpls restrict・データだけ\
データセンター（site 100）\
DC-ED1 · ハブ・10.255.1.1\
DC-ED2 · ハブ・10.255.1.2\
DC-CORE · OSPF・OMP を再配布\
DC-SRV1 10.10.10.10\
名古屋（site 300）\
NGY-ED1 · インターネット 1 回線\
NGY-PC1 10.3.10.0/24\
大阪（site 200）\
OSA-ED1 · インターネット＋MPLS\
OSA-PC1 10.2.10.0/24\
回線（トランスポート・VPN 0）。この上にエッジどうしの IPsec トンネル（BFD）が張られる · 拠点どうしは DC のエッジで折り返す（ハブ＆スポーク）。音声（DSCP 46）は mpls を優先

制御の接続（DTLS）はインターネット側だけで張り、MPLS 側はデータのトンネル専用にします。DC-ED1・DC-ED2 は OSPF で DC-CORE とつながり、OMP と OSPF のあいだで経路を再配布します。エッジは IOS XE のコントローラーモードなので、設定は config-transaction で入って commit で反映します。

### 機器と配線

機器：MANAGER・VALIDATOR・CONTROLLER1・CONTROLLER2（パレットの SD-WAN）、DC-ED1・DC-ED2・OSA-ED1・NGY-ED1（C8300）、INTERNET（インターネット）、MPLS-PE（ルーター。通信事業者の MPLS 網の代わり）、DC-CORE（L3 スイッチ）、DC-SRV1（サーバー）、OSA-SW・NGY-SW（L2 スイッチ）、OSA-PC1・NGY-PC1（PC）。テンプレート「お題 127 SD-WAN で拠点 WAN を刷新（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | MANAGER | eth0 | INTERNET | port1 |
| 2 | VALIDATOR | ge0/0 | INTERNET | port2 |
| 3 | CONTROLLER1 ・ CONTROLLER2 | eth0 | INTERNET | port3 ・ port4 |
| 4 | DC-ED1 ・ DC-ED2 ・ OSA-ED1 ・ NGY-ED1 | Gi0/0/0 | INTERNET | port5 ・ port6 ・ port7 ・ port8 |
| 5 | DC-ED1 ・ DC-ED2 ・ OSA-ED1 | Gi0/0/1 | MPLS-PE | Gi0/0 ・ Gi0/1 ・ Gi0/2 |
| 6 | DC-ED1 ・ DC-ED2 | Gi0/0/2 | DC-CORE | Gi1/0/1 ・ Gi1/0/2 |
| 7 | DC-SRV1 | Ethernet0 | DC-CORE | Gi1/0/3 |
| 8 | OSA-ED1 | Gi0/0/2 | OSA-SW | Gi0/1 |
| 9 | OSA-PC1 | Ethernet0 | OSA-SW | Fa0/1 |
| 10 | NGY-ED1 | Gi0/0/2 | NGY-SW | Gi0/1 |
| 11 | NGY-PC1 | Ethernet0 | NGY-SW | Fa0/1 |

### 要件

冗長化

1. DC のエッジは 2 台（DC-ED1・DC-ED2）。どちらが止まっても拠点から DC-SRV1 に届く（DC-CORE は両方から拠点の経路を受け取る）
2. DC と大阪は MPLS とインターネットの 2 回線。片方が切れても、もう片方のトンネルで通信が続く
3. Controller は 2 台。エッジは両方と制御接続を張り、1 台止まっても経路の配布が続く。2 台とも止まっても、受け取り済みの経路とトンネルで通信を続ける（graceful restart）
4. 名古屋はインターネット 1 回線だけ。回線が切れると孤立することを、障害試験で確かめておく

セキュリティ

1. 組織名と WAN Edge リストで、登録した 4 台のエッジだけがオーバーレイに入れる。リストで無効にしたエッジはすぐに切り離される
2. コントローラーの admin のパスワードは初期値から変える。コントローラーの VPN 0 で受け付けるサービスは NETCONF だけ（allow-service netconf）
3. エッジのインターネット側の tunnel-interface は既定の暗黙 ACL のまま（インターネットから SSH・NETCONF を受け付けない）
4. 業務の通信はサービス VPN 10 に分ける。VPN 0 は回線（トランスポート）専用
5. 拠点どうしの通信は DC のエッジを経由する（ハブ＆スポーク）。拠点どうしのトンネルは張らない
6. エッジ 4 台と DC-CORE には全機器共通の値（SSH・ACL-VTY など）を入れる

運用

1. 音声（DSCP 46）は MPLS のトンネルを優先し、MPLS が使えないときはインターネットへ（アプリケーション認識ルーティング）
2. コントローラーにはインターネットからだけ届く。MPLS の TLOC は制御接続を張らない

### パラメータシート

共通：

| 項目 | 値 |
| --- | --- |
| 組織名（Organization Name） | Minato-SDWAN |
| Validator | 198.51.100.6（ポート 12346） |
| コントローラーの admin のパスワード | Minato#Adm1n（最初のログインで admin から変える） |
| タイムゾーン（コントローラー） | Asia/Tokyo |
| サービス VPN | VPN 10（vrf definition 10、description CORPORATE、rd 1:10） |
| TLOC の色 | インターネット＝biz-internet、MPLS＝mpls（restrict、max-control-connections 0）。どちらも encapsulation ipsec |
| エッジと DC-CORE | 全機器共通の値（お題 5。hostname は機器ごと） |

コントローラー（Viptela CLI。system と VPN 0）：

| 機器 | system-ip | site-id | VPN 0 のインターフェース | 既定ルート |
| --- | --- | --- | --- | --- |
| MANAGER | 10.255.0.1 | 1 | eth0 198.51.100.2/30 | 198.51.100.1 |
| VALIDATOR | 10.255.0.2 | 1 | ge0/0 198.51.100.6/30（encapsulation ipsec）。system は vbond 198.51.100.6 local | 198.51.100.5 |
| CONTROLLER1 | 10.255.0.3 | 1 | eth0 198.51.100.10/30 | 198.51.100.9 |
| CONTROLLER2 | 10.255.0.4 | 1 | eth0 198.51.100.14/30 | 198.51.100.13 |

host-name は機器名と同じ。4 台とも organization-name Minato-SDWAN、vbond 198.51.100.6（VALIDATOR だけ local 付き）、VPN 0 のインターフェースに tunnel-interface と allow-service netconf。

エッジ（C8300、IOS XE のコントローラーモード）：

| 機器 | system-ip | site-id | Gi0/0/0（インターネット） | Gi0/0/1（MPLS） | Gi0/0/2（VPN 10） |
| --- | --- | --- | --- | --- | --- |
| DC-ED1 | 10.255.1.1 | 100 | 203.0.113.2/30、GW .1 | 172.31.0.2/30、GW .1 | 10.10.255.1/30（DC-CORE へ） |
| DC-ED2 | 10.255.1.2 | 100 | 203.0.113.6/30、GW .5 | 172.31.0.6/30、GW .5 | 10.10.255.5/30（DC-CORE へ） |
| OSA-ED1 | 10.255.2.1 | 200 | 203.0.113.10/30、GW .9 | 172.31.0.10/30、GW .9 | 10.2.10.1/24（拠点 LAN） |
| NGY-ED1 | 10.255.3.1 | 300 | 203.0.113.14/30、GW .13 | なし | 10.3.10.1/24（拠点 LAN） |

その他：

| 機器・項目 | 値 |
| --- | --- |
| Tunnel インターフェース | Tunnel0 は Gi0/0/0、Tunnel1 は Gi0/0/1（ip unnumbered・tunnel source・tunnel mode sdwan） |
| VPN 0 の既定ルート | 回線ごとに 1 本ずつ（インターネットの GW と MPLS の GW） |
| OMP | 全エッジで advertise connected と advertise static。DC-ED1・DC-ED2 は advertise ospf も |
| DC の OSPF（エッジ） | router ospf 10 vrf 10、router-id は system-ip、Gi0/0/2 を area 0（ip ospf network point-to-point）、redistribute omp |
| DC-CORE | VLAN 10（SERVER）。Gi1/0/1 10.10.255.2/30・Gi1/0/2 10.10.255.6/30（no switchport、point-to-point）、Gi1/0/3 は access VLAN 10、Vlan10 10.10.10.1/24。router ospf 1、router-id 10.10.0.1、10.10.255.0/29 と 10.10.10.0/24 を area 0、Vlan10 は passive |
| MPLS-PE（通信事業者） | Gi0/0 172.31.0.1/30、Gi0/1 172.31.0.5/30、Gi0/2 172.31.0.9/30 |
| 端末 | DC-SRV1 10.10.10.10/24（GW 10.10.10.1）、OSA-PC1 10.2.10.11/24（GW 10.2.10.1）、NGY-PC1 10.3.10.11/24（GW 10.3.10.1） |

Manager（GUI）：

| 画面 | 値 |
| --- | --- |
| Administration → Settings | Organization Name Minato-SDWAN、Validator 198.51.100.6 |
| Configuration → Devices → Controllers | Validator 198.51.100.6、Controller 198.51.100.10 と 198.51.100.14（admin / Minato#Adm1n） |
| Configuration → Devices → WAN Edge List | 4 台（Smart Account と同期）を Valid にして Send to Controllers |
| Controller のテンプレート | CONTROLLER1・CONTROLLER2 に「テンプレートを適用」（vManage モード） |
| Configuration → Policies | ポリシー名 MINATO-POLICY。Hub-and-Spoke：VPN 10、Hub Sites 100、Spoke Sites 200,300。Application Aware Routing：VPN 10、DSCP 46、Preferred Color mpls。最後に Activate |

### 進める順番

1. コントローラー 4 台：コンソールで admin / admin でログイン → パスワードを変える → config → system・vpn 0 → commit and-quit
2. Manager の GUI（MANAGER を選んで「Manager の GUI を開く」）：Settings → Controllers（Validator → Controller 2 台）→ WAN Edge List（同期 → Send to Controllers）
3. MPLS-PE・DC-CORE・端末のアドレス
4. エッジ 4 台：enable → config-transaction → 全機器共通 → system → WAN 側のインターフェース → 既定ルート → commit → Tunnel と sdwan → commit → vrf definition 10 と LAN（DC は OSPF も）→ commit
5. ポリシー以外の確認項目を確かめる → Controller 2 台にテンプレートを適用 → Policies で作って Activate

### つまずきやすい点

- エッジは configure terminal が使えない。config-transaction で入り、commit で反映する（WAN 側と既定ルート → Tunnel と sdwan → LAN 側の 3 回に分ける。interface Tunnel と sdwan の tunnel-interface は組で、片方だけでは commit できない）。commit せずに end すると確認が出て、no と答えると入れた設定が消える
- コントローラーは最初に admin / admin でログインし、パスワードを変えるまで何もできない。Manager でコントローラーを追加するときは、変えたあとのパスワードを使う
- 組織名は大文字・小文字まで同じにする。1 文字でも違うと証明書が合わず（CTORGNMMIS）、Validator に入れない
- WAN Edge リストは追加・変更しただけではコントローラーに届かない。Send to Controllers を押すまで、エッジは SERNTPRES で断られる
- VALIDATOR は system に vbond 198.51.100.6 local（自分のアドレスに local）。ほかの機器は local なし
- MPLS の TLOC に max-control-connections 0 がないと、MPLS 側からも Validator につなごうとして失敗し続ける（connection-history に DCONFAIL）
- color mpls に restrict を付けないと、MPLS とインターネットの間にもトンネルを張ろうとして、down のセッションが並ぶ
- VPN 0 の既定ルートは回線ごとに要る。MPLS の GW への既定ルートがないと、MPLS のトンネルが張れない
- DC のエッジで advertise ospf がないと、DC-SRV1 の 10.10.10.0/24 が拠点に届かない。redistribute omp がないと、DC-CORE が拠点への戻り道を知らない
- Controller が CLI モードのままだとポリシーを Activate できない。先に Controller にテンプレートを適用する（適用後は Controller の CLI から設定を変えられない）
- DC-ED1 と DC-ED2 が、互いに OSPF へ再配布した経路を拾ってループしないのは、OMP から OSPF に入れた経路に DN ビットが付き、VRF の OSPF がそれを使わないため

### 考えてみよう

答えは「解答例」タブのお題 127 の最後にあります。

1. エッジを WAN Edge リスト（シャーシ番号とシリアル）で登録し、Validator・Controller に送ってからでないとオーバーレイに入れないのはなぜですか。
2. 業務の通信をサービス VPN 10 に分け、VPN 0 を回線（トランスポート）専用にするのはなぜですか。
3. Controller を 2 台にし、エッジで graceful restart を有効にしておくと、Controller が 2 台とも止まったときに何が起きますか。

### 変更課題

Web 会議の通信（DSCP 34、AF41）も、音声と同じように MPLS のトンネルを優先して通すことになりました。Manager の GUI でポリシーを直して、Controller に反映してください。

- 確かめ方：OSA-ED1 の show sdwan policy from-vsmart に dscp 34 の preferred-color mpls が出る。show sdwan policy service-path vpn 10 interface GigabitEthernet0/0/2 source-ip 10.2.10.11 dest-ip 10.10.10.10 protocol 17 dest-port 3478 dscp 34 の Local Color が mpls になる（同じ通信を dscp 0 にすると、今までどおり biz-internet のままのこともある）
- ヒント：Configuration → Policies → Application Aware Routing で、VPN List 10・Match DSCP 34・Preferred Color mpls のルールを足して、もう一度 Activate します。保存しただけではエッジに届きません

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_SD-WAN・SD-Access.xlsx」の「お題 127」シートにあります。

## お題 128 SD-Access で本社新館を構築（Catalyst Center と ISE）

本社の新館のフロアを Cisco SD-Access で作ります。スイッチのオーバーレイは Catalyst Center の GUI から配り、端末は ISE で 802.1X か MAB の認証を受けて VLAN と SGT（グループ）をもらいます。社員・IoT カメラ・来客を VN（VRF）と SGT で分け、ボーダー 2 台とフュージョンで共有サービス（DHCP・サーバー）につなぎます。ボーダー・アップリンク・ISE のどれが 1 つ止まっても業務が続き、認証を通らない端末は何もできないことがゴールです。

*Diagram: 端末は認証で VN と SGT が決まり、ボーダー 2 台からフュージョンへ出る (お題 128 の構成 · ボーダー 2 台・エッジ 2 台・共有サービス)*

共有サービス（FUSION の VLAN 100）\
CATC · Catalyst Center・設定を配る\
ISE · 認証・VLAN 名と SGT を返す\
SRV1 · 社内サーバー 10.5.100.30\
VLAN 100\
FUSION · CORP はグローバル・GUEST は vrf GUEST・DHCP\
OSPF（アンダーレイ）と VN ごとの BGP（ハンドオフ）\
ファブリック（Global/Tokyo/HQ-ANNEX）\
BORDER1 · CP + ボーダー・AS 65005\
BORDER2 · CP + ボーダー・AS 65005\
EDGE1 · Edge・C9300 ×2・802.1X / MAB\
EDGE2 · Edge・C9300 ×2・802.1X / MAB\
VXLAN RLOC＝Lo0\
PC1 · 社員・SGT 4\
GUEST1 · 来客・SGT 6\
PC2 · 社員・SGT 4\
CAM1 · IoT・SGT 20（MAB）\
VN CORP（社員と IoT カメラ）。中は SGACL：社員 → カメラは HTTPS だけ · VN GUEST（来客）。別の VRF なので社内にも共有サービスにも届かない（DHCP だけ）

アンダーレイ（OSPF と Loopback0）は CLI で作り、VRF・LISP・エニーキャストゲートウェイ・802.1X・BGP のハンドオフは Catalyst Center がスイッチに入れます。社員の VN（CORP）は FUSION のグローバルの経路表へ、来客の VN（GUEST）は FUSION の vrf GUEST へつなぎ、来客は DHCP 以外どこにも届かないようにします。

### 機器と配線

機器：CATC（Catalyst Center）・ISE（パレットの SD-Access）、FUSION・BORDER1・BORDER2（L3 スイッチ C9400）、EDGE1・EDGE2（C9300 スタック、2 台構成）、SRV1（サーバー）、CAM1（サーバー。IoT カメラの代わり）、PC1・PC2・GUEST1（PC）。テンプレート「お題 128 SD-Access で本社新館を構築（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | BORDER1 | Gi1/0/1 ・ Gi1/0/2 | FUSION | Gi1/0/1 ・ Gi1/0/2 |
| 2 | BORDER2 | Gi1/0/1 ・ Gi1/0/2 | FUSION | Gi1/0/3 ・ Gi1/0/4 |
| 3 | BORDER1 | Gi2/0/1 ・ Gi2/0/2 | EDGE1 ・ EDGE2 | Gi1/0/8 |
| 4 | BORDER2 | Gi2/0/1 ・ Gi2/0/2 | EDGE1 ・ EDGE2 | Gi2/0/8 |
| 5 | BORDER1 | Gi1/0/8 | BORDER2 | Gi1/0/8 |
| 6 | CATC ・ ISE ・ SRV1 | Ethernet0 | FUSION | Gi1/0/5 ・ Gi1/0/6 ・ Gi1/0/7 |
| 7 | PC1 ・ GUEST1 | Ethernet0 | EDGE1 | Gi1/0/1 ・ Gi1/0/2 |
| 8 | PC2 ・ CAM1 | Ethernet0 | EDGE2 | Gi1/0/1 ・ Gi2/0/1 |

ボーダーの Gi1/0/1 はアンダーレイ（ルーテッド）、Gi1/0/2 は L3 ハンドオフのトランク（ボーダー側は Catalyst Center が設定）。エッジのアップリンクはスタックのメンバー 1 と 2 から 1 本ずつです。

### 要件

冗長化

1. コントロールプレーン兼ボーダーは 2 台（BORDER1・BORDER2）。エッジは両方に登録し、1 台止まっても端末どうし・共有サービスへの通信と DHCP が続く
2. エッジのアップリンクはスタックのメンバー 1・2 から 1 本ずつ、別々のボーダーへ。1 本切れても通信が続く
3. フュージョンとは VN ごとに両方のボーダーと BGP を張る（社員の VN はグローバル、来客の VN は vrf GUEST）
4. Catalyst Center が止まってもファブリックは動き続ける。ISE が止まっても認証済みの端末は通信を続ける（新しくつないだ端末は認証できない）

セキュリティ

1. エッジのアクセスポートはすべて Closed Authentication（802.1X、サプリカントのない機器は MAB）。認証が通るまで何も通らない
2. 社員と来客は ISE のユーザー、IoT カメラは ISE のエンドポイント（MAC）で識別し、ISE が VLAN 名と SGT を返す
3. マクロセグメンテーション：社員と IoT カメラは VN CORP、来客は VN GUEST。来客は社内にも共有サービスにも届かない（DHCP だけ）
4. マイクロセグメンテーション：社員 → IoT カメラは HTTPS だけ、IoT カメラ → 社員は HTTPS の戻りだけ（SGACL）
5. 全機器共通の値（お題 5）に加えて ACL-VTY に Catalyst Center（10.5.100.10）を足す。Catalyst Center からの管理は SSH と SNMPv3（authPriv）
6. ISE と Catalyst Center の admin のパスワードは初期設定で決める。Catalyst Center と ISE は ERS と pxGrid（承認制）でつなぐ（登録に使う ISE の管理者は Super Admin のグループ。実機ではこのほか ISE の FQDN と証明書、TCP 443・5222・8910・9060 が通ることも要る）

運用

1. スイッチのオーバーレイは Catalyst Center から入れる（CLI で入れるのはアンダーレイとフュージョン）
2. 端末の状態は Catalyst Center の Assurance（Clients・Issues）と ISE の Live Logs で見る

### パラメータシート

共通：

| 項目 | 値 |
| --- | --- |
| 全機器共通 | お題 5 の値（hostname は機器ごと）。ACL-VTY に permit host 10.5.100.10 を足す |
| SNMPv3（BORDER・EDGE の 4 台） | snmp-server group DNAC-GRP v3 priv、ユーザー dnac-snmp（auth sha Minato#Snmp1・priv aes 128 Minato#Snmp2） |
| アンダーレイ | OSPF 1・area 0、MD5（キー 1 Minato#Ospf1）、リンクは /30・no switchport・point-to-point、Loopback0 は /32 で passive、router-id は Loopback0 |
| Catalyst Center（CATC） | 10.5.100.10/24（GW 10.5.100.1）、admin / Minato#Dnac1 |
| ISE | 10.5.100.20/24（GW 10.5.100.1）、admin / Minato#Ise1、RADIUS の共有シークレット Minato#Rad1us |
| SRV1 | 10.5.100.30/24（GW 10.5.100.1） |
| BGP | ボーダー AS 65005、FUSION AS 65000 |

アンダーレイ（CLI）：

| 機器 | Loopback0 | リンク |
| --- | --- | --- |
| FUSION | 10.5.255.254 | Gi1/0/1 10.5.0.2/30（BORDER1）、Gi1/0/3 10.5.0.6/30（BORDER2） |
| BORDER1 | 10.5.255.1 | Gi1/0/1 10.5.0.1/30、Gi2/0/1 10.5.0.9/30（EDGE1）、Gi2/0/2 10.5.0.13/30（EDGE2）、Gi1/0/8 10.5.0.25/30（BORDER2） |
| BORDER2 | 10.5.255.2 | Gi1/0/1 10.5.0.5/30、Gi2/0/1 10.5.0.17/30（EDGE1）、Gi2/0/2 10.5.0.21/30（EDGE2）、Gi1/0/8 10.5.0.26/30 |
| EDGE1 | 10.5.255.11 | Gi1/0/8 10.5.0.10/30（BORDER1）、Gi2/0/8 10.5.0.18/30（BORDER2） |
| EDGE2 | 10.5.255.12 | Gi1/0/8 10.5.0.14/30（BORDER1）、Gi2/0/8 10.5.0.22/30（BORDER2） |

FUSION（CLI）：

| 項目 | 値 |
| --- | --- |
| VLAN | 100（SHARED-SVC）、3001〜3004（ハンドオフ） |
| 共有サービス | Gi1/0/5〜7 は access VLAN 100、Vlan100 10.5.100.1/24（OSPF area 0、passive） |
| vrf GUEST | rd 65000:4100。Loopback1 10.5.99.1/32（来客の DHCP） |
| ハンドオフ | Gi1/0/2（BORDER1）はトランク 3001,3002、Gi1/0/4（BORDER2）はトランク 3003,3004。Vlan3001 10.5.250.2/30、Vlan3002 vrf GUEST 10.5.250.6/30、Vlan3003 10.5.250.10/30、Vlan3004 vrf GUEST 10.5.250.14/30 |
| BGP 65000 | router-id 10.5.255.254。neighbor 10.5.250.1・10.5.250.9 remote-as 65005、network 10.5.100.0/24。address-family ipv4 vrf GUEST：neighbor 10.5.250.5・10.5.250.13 remote-as 65005、network 10.5.99.1/32 |
| DHCP | SDA-CORP-USERS 10.5.10.0/24（GW .1、DNS 10.5.100.30、domain-name minato.local、.1〜.10 は除外）、SDA-GUEST（vrf GUEST）10.5.20.0/24（GW .1、DNS 8.8.8.8、.1〜.10 は除外） |

ISE（GUI）：

| 画面 | 値 |
| --- | --- |
| Administration → System | Deployment でノードの pxGrid が有効か確かめ、API Settings で ERS（Read/Write）を有効にする |
| Identity Management → Groups | ユーザーの ID グループ EMPLOYEES・GUESTS、エンドポイントの ID グループ IOT\_CAMERAS |
| Identity Management → Users | emp01 / Minato#Emp01・emp02 / Minato#Emp02（EMPLOYEES）、guest01 / Minato#Gst01（GUESTS） |
| Identity Management → Endpoints | CAM1 の MAC アドレス（CAM1 のコンソールで ipconfig /all の Physical Address）を IOT\_CAMERAS に |
| pxGrid Services | Catalyst Center（dnac-catc）を Approve |
| Policy → Results | 認可プロファイル CORP\_USERS\_PROFILE（VLAN CORP\_USERS・SGT Employees）、CORP\_IOT\_PROFILE（VLAN CORP\_IOT・SGT IoT\_Cameras）、GUEST\_PROFILE（VLAN GUEST\_USERS・SGT Guests） |
| Policy → Policy Sets | 認可ルール Employees（ID グループ EMPLOYEES → CORP\_USERS\_PROFILE）、Guests（GUESTS → GUEST\_PROFILE）、IoT\_Cameras（エンドポイント IOT\_CAMERAS → CORP\_IOT\_PROFILE） |

Catalyst Center（GUI）：

| 画面 | 値 |
| --- | --- |
| System → Settings → External Services → Authentication and Policy Servers | ISE 10.5.100.20、共有シークレット Minato#Rad1us、admin / Minato#Ise1 |
| Design → Network Hierarchy | Area Tokyo、Building HQ-ANNEX（Global/Tokyo/HQ-ANNEX） |
| Design → Network Settings | AAA（Client/Endpoint）は ISE 10.5.100.20、DHCP 10.5.100.1、DNS 10.5.100.30 |
| Design → Device Credentials | CLI netadmin / Minato#Adm1n、enable Minato#En4ble、SNMPv3 dnac-snmp（Minato#Snmp1・Minato#Snmp2） |
| Design → IP Address Pools | CORP\_USERS 10.5.10.0/24（GW .1）、CORP\_IOT 10.5.11.0/24（GW .1）、GUEST\_USERS 10.5.20.0/24（GW .1、DHCP 10.5.99.1）、SDA\_TRANSIT 10.5.250.0/24（Transit） |
| Policy → Virtual Networks | CORP、GUEST |
| Policy → Group-Based Access Control | グループ IoT\_Cameras（SGT 20）。コントラクト HTTPS\_ONLY（permit tcp 宛先 443、ほかは deny）、HTTPS\_REPLY（permit tcp 送信元 443、ほかは deny）。ポリシー Employees → IoT\_Cameras は HTTPS\_ONLY、IoT\_Cameras → Employees は HTTPS\_REPLY、既定は Permit。最後に Deploy |
| Provision → Inventory | Discovery 10.5.255.1〜10.5.255.12 → 4 台を Provision |
| Provision → Fabric Sites | VN は CORP と GUEST。BORDER1・BORDER2 は Control Plane + Border（Local AS 65005、Transit AS 65000、External Interface Gi1/0/2、Transit Pool SDA\_TRANSIT）、EDGE1・EDGE2 は Edge |
| Provision → Host Onboarding | Closed Authentication。CORP に CORP\_USERS と CORP\_IOT、GUEST に GUEST\_USERS |

Catalyst Center が決める値（確認用）：

| 項目 | 値 |
| --- | --- |
| VN の instance ID | CORP 4099、GUEST 4100（rd 1:4099・1:4100） |
| プールの VLAN | CORP\_USERS 1021、CORP\_IOT 1022、GUEST\_USERS 1023（VLAN 名はプール名） |
| L3 ハンドオフ | BORDER1：CORP は VLAN 3001・10.5.250.1/30、GUEST は VLAN 3002・10.5.250.5/30。BORDER2：CORP は VLAN 3003・10.5.250.9/30、GUEST は VLAN 3004・10.5.250.13/30 |

端末：PC1（emp01）・PC2（emp02）・GUEST1（guest01）は 802.1X（PC のパネルか dot1x enable）のあと ipconfig /renew。CAM1 は 10.5.11.10/24（GW 10.5.11.1）の固定で、MAB で認証されます。

### 進める順番

1. FUSION と BORDER・EDGE の 4 台：全機器共通・SNMPv3・Loopback0・リンク・OSPF。FUSION は VLAN 100・ハンドオフ・BGP・DHCP も
2. ISE と CATC：機器のパネルで admin のパスワード → ISE の GUI で ERS・グループ・ユーザー・エンドポイント
3. Catalyst Center の GUI：System で ISE を登録 → ISE の pxGrid Services で Approve（ACTIVE になる）
4. Design → Policy（VN・SGT・コントラクト・ポリシー → Deploy）
5. Provision：Discovery → 4 台を Provision → Fabric Sites → Host Onboarding
6. ISE の認可プロファイルと認可ルール → 端末で 802.1X と DHCP

### つまずきやすい点

- Catalyst Center は SSH でスイッチにつなぐ。ACL-VTY に 10.5.100.10 がないと、Discovery で「SSH が line vty の access-class で拒否されました」
- SNMPv3 の認証・暗号化のパスワードが 1 文字でも違うと Wrong Credentials（SNMP）になる
- ISE で ERS を有効にしないと連携が FAILED（ERS API の TCP 9060 に届かない）。Deployment でノードの pxGrid が無効でも FAILED（TCP 8910 に届かない）。pxGrid のクライアントを Approve するまでは INPROGRESS で、グループベースのアクセス制御が使えない
- ISE が ACTIVE になる前にプロビジョニングしたスイッチは ISE のネットワークデバイスに入らず、RADIUS が捨てられる（Live Logs に 11007）。ISE を連携してから Re-provision する
- 認可プロファイルの VLAN はプール名（CORP\_USERS など）と同じ綴りにする。違うと %DOT1X\_SWITCH-5-ERR\_VLAN\_NOT\_FOUND で認証が通らない
- SGACL はステートレス。IoT\_Cameras → Employees を deny にすると、社員から IoT カメラへの HTTPS の戻りも落ちる（送信元ポート 443 を許すコントラクトにする）
- エッジの Loopback0 は RLOC。OSPF に入れ忘れると LISP のセッションが張れず、端末がコントロールプレーンに登録されない
- FUSION で network 10.5.100.0 を BGP に入れないと、社員の VN から共有サービスに届かず、DHCP（helper 10.5.100.1）も失敗する
- BGP の address-family ipv4 vrf GUEST は、vrf definition GUEST に rd がないと作れない（% VRF GUEST does not have an RD configured.）
- 端末の DHCP は、エッジのエニーキャストゲートウェイ（どのエッジも 10.5.10.1）がリレーし、応答はボーダーがクライアントのいるエッジへ戻す

### 考えてみよう

答えは「解答例」タブのお題 128 の最後にあります。

1. 社員と来客は VN（CORP と GUEST）で分け、社員と IoT カメラは同じ VN の中で SGT（グループ）で分けています。VN で分けることと SGT で分けることは、それぞれ何に向いていますか。
2. エッジのアクセスポートを Closed Authentication にすると、認証が通るまで何も通りません。来客の端末や IoT カメラまで認証を受けさせるのはなぜですか。
3. Catalyst Center が止まってもファブリックが動き続けるのはなぜですか。ISE が止まったときに、つないだままの端末と新しくつないだ端末で違いが出るのはなぜですか。

### 変更課題

監視のため、社員（Employees）から IoT カメラ（IoT\_Cameras）へ、HTTPS に加えて ping も通すことになりました。Catalyst Center の Group-Based Access Control を直してください。IoT カメラから社員へ始める通信は、今までどおり通しません。

- 確かめ方：PC1 と PC2 から CAM1（10.5.11.10）に ping が通り、curl -k https://10.5.11.10 も今までどおり返る。EDGE2 の show cts role-based permissions に新しいコントラクトが出る
- ヒント：SGACL はステートレスです。Employees → IoT\_Cameras のコントラクトに icmp を足すだけでは、IoT カメラから返る echo-reply が IoT\_Cameras → Employees のコントラクト（送信元 443 だけ）で落ちます。両方向のコントラクトを直して Deploy します

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_SD-WAN・SD-Access.xlsx」の「お題 128」シートにあります。

## お題 129 障害対応 クラウドと SDN（問い合わせ 4 件）

サンドボックスの完成済みテンプレート「AWS Site-to-Site VPN と BGP」「Cisco ACI（APIC・スパイン・リーフ）」「Cisco SD-WAN」「Cisco SD-Access」に、障害を 1 件ずつ入れたものです。CLI だけでなく、クラウドやコントローラーの画面（VPC・APIC・SD-WAN Manager・ISE・Catalyst Center）も見て切り分けます。画面で変えた設定は機器のログに残らないので、申告の作業記録と画面の設定を照らし合わせます。正しい状態は、同じテンプレートを「新しく始める」から開けば見られます（いまの構成を「保存」してから開けば行き来できます）。機器のログインはどれも admin / Sandbox#1。

### 129-1 AWS の DB サーバーにだけ届かない

> 申告（アプリ担当）：社内（PC1）から AWS の DB1（10.10.2.10）に届かない。同じ VPC の WEB1（10.10.1.10）には届く。作業記録：先週、DB 用サブネット（db-c）専用のルートテーブル db-rt を作って関連付けた。

ヒント：VPN と BGP は張れているか（R1 の show ip bgp summary）。張れているなら、行きではなく戻り（DB1 から社内へ）の経路を決めているのはどこか。

### 129-2 社外から ACI の Web が見えない

> 申告（Web 担当）：社外の EXT から Web サーバー（http://192.168.10.10）が見えなくなった。ファブリックの中（WEB1 から APP1 など）は問題ない。作業記録：昨日、APIC で web-bd のサブネットを作り直した。

ヒント：外の R1 は、Web のサブネットをどうやって知るのか（L3Out の OSPF）。ブリッジドメインのサブネットには、外に広告するかどうかの設定がある。

### 129-3 SD-WAN の支店 BR2 がつながらない

> 申告（支店 BR2）：支店 BR2（BR2-PC）から本社のサーバー（HUB-SRV）に届かない。支店 BR1 は問題ない。作業記録：昨日、Manager の WAN Edge リストを整理して（使っていない機器を消して）Send to Controllers をした。

ヒント：BR2-ED の show sdwan control connection-history。LOCAL ERROR・REMOTE ERROR の略語の意味は、出力の下の凡例に出る。

### 129-4 SD-Access で社員の PC だけつながらない

> 申告（総務）：今朝から、社員（user01）の PC1 がネットワークにつながらない。協力会社（PC2）と来客（GUEST1）はつながる。作業記録：昨日、ISE の認可プロファイルを見直した。

ヒント：EDGE1 の show logging と show access-session interface GigabitEthernet1/0/1 details、ISE の Live Logs。認証（ユーザーとパスワード）は成功しているか、その後の認可（VLAN の割り当て）はどうか。

### 直したあとの確認

申告ごとの確認（8 件）は「試験項目一覧\_SD-WAN・SD-Access.xlsx」の「お題 129」シートにあります。
