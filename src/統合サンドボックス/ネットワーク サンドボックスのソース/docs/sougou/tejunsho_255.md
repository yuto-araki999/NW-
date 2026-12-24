# 総合演習 手順書（お題 255）

お題 255 の全社ネットワークを、13 の段階に分けて組む手順です。テンプレート「お題 255 総合演習（配置のみ）」を開いて上から順に進め、段階の終わりの「確かめる」がすべて通ったら保存してから次へ進みます。

全部の設定が入った形は、テンプレート「お題 255 総合演習（完成形）」で開けます。つまずいたときの見比べと、障害を入れて切り分ける練習に使います。

## この手順書の書き方

機器の種類によって、書いている細かさが違います。

| 機器の種類 | この手順書に書いていること | コマンドそのもの |
| --- | --- | --- |
| スイッチ・ルーター・ファイアウォール（CORE-9400・FL-STK・HQ-SRVSW・HQ-DMZSW・HQ-WAN・OSA-VR1・C8KV1・HQ-FW・OSA-FW1・DC-FW） | 使う値と、入れるときのポイント、確かめるコマンドと期待する結果 | 「解答例」タブのお題 255 |
| Cisco のファブリックと、そのほかの Cisco 製品（ACI・NFVIS・Meraki・Secure Email・Secure Web・Secure Endpoint・Secure Network Analytics・ThousandEyes） | 画面の操作とコマンドをすべて | この手順書 |
| Cisco 以外（IPCOM・Windows Server・Linux・JP1/NNMi・AWS） | 使う値（パラメータシート）と順番 | 「解答例」タブのお題 255 |

使う値は「総合演習」タブのパラメータシートと同じです。この手順書では、その段階で使う値をもう一度書いています。

## 始める前に

- IOS の機器（CORE-9400・FL-STK・HQ-SRVSW・HQ-DMZSW・HQ-WAN・OSA-VR1）には、はじめに タブの「共通の値」を最初に入れます。hostname は機器ごとです
- 共通の値を入れると、次からコンソールに入るときにユーザー名とパスワードを聞かれます（netadmin ／ Minato#Adm1n、enable は Minato#En4ble）
- 段階が終わるたびに保存しておくと、あとでつまずいたときにそこへ戻れます
- 確かめるときの ping は、1 回目が ARP の待ちで Request timed out になることがあります。2 回目から返れば問題ありません

## 段階の一覧

| 段階 | やること | おもな機器 | 終わったら確かめること |
| --- | --- | --- | --- |
| 1 | 本社 LAN | CORE-9400・FL-STK・HQ-SRVSW | PC1 が DHCP でアドレスを取る。ADM1 から OPS1 に届く |
| 2 | インターネット境界 | HQ-FW・HQ-LB・HQ-DMZSW | PC1 からインターネットへ。EXT-WEB から公開 Web へ |
| 3 | データセンター | APIC1・DC-FW | PC1 から DC-APP1 の HTTPS |
| 4 | 大阪支店 | OSA-NFV1・OSA-VR1・OSA-FW1・HQ-WAN | OSA-PC1 から本社へ |
| 5 | AWS | VPC-PROD・VPC-OLD・TGW1・VGW1・HQ-WAN・C8KV1 | PC1 から AWS の 2 台へ。APP-AWS からインターネットへ |
| 6 | 監視と自動化 | NFC1・NNMI1・JP1IM1・OPS1 | NNMi に 4 台。Ansible でバックアップ |
| 7 | 社内 DNS | HQ-SRVSW・FL-STK・DNS1 | PC1・PC2 から社内と社外の名前が引ける |
| 8 | メール | MAIL1・HQ-FW・ESA | 取引先とメールをやりとり。悪い添付は捨てる |
| 9 | Web のプロキシ | WSA | ニュースは見える。ゲームと悪いファイルは止まる |
| 10 | 端末の守り | SE-CLOUD・PC2 | PC2 がコンソールに出る。悪いファイルを隔離 |
| 11 | 名古屋営業所 | CORE-9400・MK-CLOUD・HQ-MX・NGY-MX・NGY-MS | NGY-PC1 から本社・DC・インターネットへ |
| 12 | 通信の分析 | CORE-9400・SNA | SNA にフローが届く。DC への SSH でアラーム |
| 13 | 見え方の監視 | TE-AGT-HQ・NGY-AGT・TE-CLOUD | 2 台のエージェントが Online。テストの結果が出る |

7〜13 は 1〜6 ができていることが前提です。とくに 7 の DNS1 は、8〜13 で名前を使うので先に作ります。

## 1 本社 LAN

CORE-9400 を中心に、ユーザーの VLAN・管理の VLAN・サーバーの VLAN をつくり、PC1 が DHCP でアドレスを取れるところまで進めます。

### 作業

1. FL-STK：設定を入れる前に、特権モード（configure terminal の外）でスタックのプライオリティを決める。switch 1 priority 15、switch 2 priority 14（確認は Enter）
2. CORE-9400：共通の値を入れてから、解答例の CORE-9400 のブロックを入れる
3. FL-STK：共通の値と、解答例の FL-STK のブロック
4. HQ-SRVSW：共通の値と、解答例の HQ-SRVSW のブロック
5. ADM1：ipconfig 10.1.99.100 255.255.255.0 10.1.99.1。PC1：ipconfig /renew
6. OPS1：アドレスだけ先に入れる（解答例の OPS1 の最初の 2 行。nmcli で 10.1.99.50/24、ゲートウェイ 10.1.99.1）。残りは 6 で入れる

CORE-9400 のポイント：

| 項目 | 値とポイント |
| --- | --- |
| 冗長 | redundancy の mode sso。OSPF に nsf を付けると、スーパーバイザーが切り替わっても隣接が切れない |
| VLAN | 10 USER・99 MGMT・100 SERVER・998 PARKING・999 NATIVE。SVI は各 VLAN の .1 |
| FL-STK とのトランク | Po1（Gi1/0/1 と Gi2/0/1、LACP active）。ラインカード 1 と 2、スタックのメンバー 1 と 2 をまたぐので、どれか 1 つが止まっても続く。VLAN 10・99、ネイティブ 999、nonegotiate |
| HQ-SRVSW とのトランク | Gi1/0/2、VLAN 99・100 |
| ルーテッドポート | Gi1/0/8 10.0.1.2/30（HQ-WAN）、Gi2/0/7 10.0.3.2/30（DC-FW）、Gi2/0/8 10.0.2.2/30（HQ-FW） |
| OSPF | プロセス 1、router-id 10.0.255.11、nsf、passive-interface default にして Gi1/0/8 と Gi2/0/7 だけ外す。default-information originate |
| OSPF の認証 | Gi1/0/8（HQ-WAN との間）にだけ、インターフェースで MD5（キー 1、Minato#Ospf1）。area 0 全体にかけると認証のない DC-FW と切れる |
| 既定ルート | 0.0.0.0/0 → 10.0.2.1（HQ-FW） |
| DHCP | プール USER（10.1.10.0/24、ルーター 10.1.10.1、DNS 10.1.100.10、ドメイン minato.local）。.1〜.10 は除外。FL-STK が DHCP スヌーピングをするので ip dhcp relay information trust-all を忘れない |
| SNMP と NetFlow | 解答例のブロックに入っている。送り先のサーバーは 6 で作るので、今は入れておくだけでよい |

FL-STK と HQ-SRVSW のポイント：

| 項目 | 値とポイント |
| --- | --- |
| FL-STK の管理 | Vlan99 10.1.99.31、ip default-gateway 10.1.99.1 |
| FL-STK のセキュリティ | DHCP スヌーピングと DAI は VLAN 10、Po1 を trust。PC1 のポート Gi1/0/5 は port-security maximum 2・restrict・sticky、portfast、bpduguard、limit rate 15 |
| ADM1 のポート | FL-STK の Gi2/0/7、VLAN 99 |
| HQ-SRVSW | Vlan99 10.1.99.21（GW 10.1.99.1）。Fa0/1〜3 は VLAN 100（監視サーバー）、Fa0/4 は VLAN 99（OPS1） |
| 使わないポート | VLAN 998 に入れて shutdown |

### 確かめる

| どこで | コマンド | 期待する結果 |
| --- | --- | --- |
| CORE-9400 | show redundancy states | my state が ACTIVE、peer state が STANDBY HOT、Redundancy State が sso |
| CORE-9400 | show etherchannel summary | Po1(SU) に Gi1/0/1(P) と Gi2/0/1(P) |
| FL-STK | show switch | 1 が Active（Priority 15）、2 が Standby（14）、どちらも Ready |
| PC1 | ipconfig /renew | 10.1.10.11 以降のアドレス、ゲートウェイ 10.1.10.1 |
| CORE-9400 | show ip dhcp binding | PC1 の払い出しが Active で出る |
| ADM1 | ping 10.1.99.50 | Reply from 10.1.99.50（OPS1） |

## 2 インターネット境界

インターネットへの出口（HQ-FW）と公開 Web（HQ-LB と WEB1・WEB2）をつくります。

### 作業

1. HQ-FW：解答例の HQ-FW のブロック（enable のパスワードは最初は空のまま Enter）
2. HQ-LB（IPCOM）：最初に admin と入力してから、解答例の HQ-LB のブロック。commit の確認は y
3. HQ-DMZSW：共通の値と解答例のブロック
4. WEB1・WEB2・EXT-WEB のアドレス（パラメータシートのとおり）

HQ-FW のポイント：

| 項目 | 値とポイント |
| --- | --- |
| インターフェース | outside Ethernet1/1 203.0.113.2/28（security-level 0）、inside Ethernet1/2 10.0.2.1/30（100）、dmz Ethernet1/3 172.16.0.1/24（50） |
| ルート | 既定 → 203.0.113.1、10.0.0.0/8 → 10.0.2.2、172.16.10.0/24 → 172.16.0.2 |
| NAT | HQ-USERS（10.1.0.0/16）を outside のアドレスで PAT。WEB-VIP（172.16.0.100）を 203.0.113.5 に静的 NAT |
| ACL | OUTSIDE_IN は 172.16.0.100 の tcp 443 だけ。inspect icmp で ping の戻りを通す |

HQ-LB（IPCOM。Cisco 以外）の値：lan0.0 172.16.0.2/24、lan0.1 172.16.10.1/24、既定ルート 172.16.0.1。仮想サーバー 172.16.0.100 の 443/tcp（slb-rule 100）を web1 172.16.10.11・web2 172.16.10.12 にラウンドロビン、監視はポート。入口のクラスマップ CM-WEB-IN（宛先 172.16.0.100/32・443/tcp）を accept。

### 確かめる

| どこで | コマンド | 期待する結果 |
| --- | --- | --- |
| PC1 | curl https://192.0.2.2 | EXT-WEB のページ（HQ-FW の PAT で出られた） |
| EXT-WEB | curl -k https://203.0.113.5 を 2 回 | WEB1 と WEB2 が交互に返る |
| HQ-LB | show slb status | slb-rule 100 の status が active |
| EXT-WEB | ping 10.1.10.1 | 届かない（社内のアドレスは外に見えない） |

## 3 データセンター

APIC で ACI のファブリックとテナントをつくり、DC-FW（FTD）を通して本社とつなぎます。

### 作業（APIC1。画面の操作をすべて書きます）

APIC1 をダブルクリックして、APIC の GUI で上から順に設定します。画面ごとの細かい説明は「お題別 設定手順書」の総合演習のタブにもあります。

1. Fabric → Inventory → Fabric Membership → Nodes Pending Registration：出てきた順に登録する。LEAF101 は Node ID 101・名前 leaf101、SPINE201 は 201・spine201、LEAF102 は 102・leaf102
2. System → System Settings → BGP Route Reflector：Autonomous System Number 65010、Route Reflector Nodes に 201
3. Fabric → Access Policies：次の順に作る（あとのものが前のものを使う）
    1. Pools → VLAN：MINATO-VLANS（static、1000〜1099）
    2. Physical and External Domains：Physical Domains に MINATO-PHYS、L3 Domains に MINATO-L3（どちらも VLAN プールは MINATO-VLANS）
    3. Policies → Global → Attachable Access Entity Profiles：MINATO-AAEP（ドメインは MINATO-PHYS と MINATO-L3）
    4. Interfaces → Leaf Interfaces → Policy Groups：MINATO-PORTS（Leaf Access Port、AAEP は MINATO-AAEP）
    5. Interfaces → Leaf Interfaces → Profiles：セレクター SRV-PORTS（Nodes 101、Interfaces 1、ポリシーグループ MINATO-PORTS）と L3OUT-PORTS（Nodes 102、Interfaces 10、MINATO-PORTS）
4. Tenants → Add Tenant：名前 MINATO、VRF PROD（Policy Control Enforcement は enforced）
5. Bridge Domains：APP-BD（VRF は PROD、Unicast Routing）。Subnet 10.10.10.1/24 に Advertised Externally を付ける
6. Contracts → Filters：HTTPS（tcp、Destination Port 443）。Contracts：APP-SVC（サブジェクト app に HTTPS と icmp）
7. Application Profiles：BIZ を作り、EPG APP（BD は APP-BD）。Domains に MINATO-PHYS、Static Ports に 101 eth1/1（Port Encap 1010、untagged）、Contracts は Provided に APP-SVC
8. Networking → L3Outs：L3OUT-DCFW（VRF PROD、L3 Domain MINATO-L3、OSPF の Area ID 0）。Nodes に 102（Router ID 10.0.255.102）、Interfaces に 102 eth1/10 を routed で 10.0.4.1/30
9. L3OUT-DCFW の External EPGs：CAMPUS。Subnet 0.0.0.0/0、Consumed Contracts に APP-SVC
10. APP-BD に戻り、Associated L3 Outs に L3OUT-DCFW を足す（これがないと BD のサブネットが外に広告されない）

### 作業（DC-FW）

DC-FW をダブルクリックして、FTD の管理画面で設定します。

1. インターフェース：Ethernet1/1 を有効にして、名前 campus・ゾーン CAMPUS・10.0.3.1/30。Ethernet1/2 を有効にして、名前 dc・ゾーン DC・10.0.4.2/30
2. アクセスコントロール ポリシー：Allow-HTTPS-to-DC（CAMPUS → DC、10.0.0.0/8 → 10.10.10.0/24、tcp/443、Allow）と Allow-Monitoring-ICMP（CAMPUS → DC、10.1.100.0/24 → 10.10.10.0/24、icmp、Allow）。デフォルトアクションは Block All Traffic
3. ルーティング（OSPF・BGP）：OSPF を使う。プロセス ID 1、ルーター ID 10.0.255.21、10.0.3.0/30 と 10.0.4.0/30 をエリア 0
4. 「展開」を押す。押すまで機器には入らない

### 確かめる

| どこで | コマンド・画面 | 期待する結果 |
| --- | --- | --- |
| APIC1 | ダッシュボード | フォルトが 0 件 |
| CORE-9400 | show ip ospf neighbor | 10.0.255.21（DC-FW）が FULL、Gi2/0/7 |
| CORE-9400 | show ip route 10.10.10.0 | 10.10.10.0/24 が OSPF（O E2）で 10.0.3.1 向き |
| PC1 | curl https://10.10.10.11 | DC-APP1 のページ |
| PC1 | ping 10.10.10.11 | 届かない（PC からの ping は DC-FW が止める） |

## 4 大阪支店

NFVIS の上に仮想ルーターと仮想 ASA をつくり、HQ-WAN と IPsec でつなぎます。

### 作業（OSA-NFV1。画面の操作をすべて書きます）

OSA-NFV1 をダブルクリックして、NFVIS の画面で設定します。

1. ネットワーク（ブリッジ）の追加：名前 service-net、ブリッジ service-br（物理ポートはつながない）。VM の vNIC をつなぐ先なので、VM より先に作る
2. VM をデプロイ：VM 名 OSA-VR1、イメージ Catalyst 8000V、フレーバー c8000v-small。GigabitEthernet1 を wan-net、GigabitEthernet2 を service-net
3. VM をデプロイ：VM 名 OSA-FW1、イメージ ASAv、フレーバー ASAv10。GigabitEthernet0/0 を service-net、GigabitEthernet0/1 を lan-net
4. キャンバスに OSA-VR1 と OSA-FW1 が出たら、それぞれダブルクリックしてコンソールを開く

### 作業（ルーターとファイアウォール）

1. HQ-WAN：共通の値と、解答例の HQ-WAN のブロック
2. OSA-VR1：共通の値と、解答例の OSA-VR1 のブロック
3. OSA-FW1：解答例の OSA-FW1 のブロック（enable は最初は空のまま Enter）
4. OSA-PC1：10.2.10.10/24、ゲートウェイ 10.2.10.1

| 機器 | 値とポイント |
| --- | --- |
| HQ-WAN | Gi0/0 198.51.100.2/30、Gi0/1 10.0.1.1/30、Lo0 10.0.255.1。OSPF は Gi0/1 だけ passive を外し、CORE-9400 との間に MD5。既定ルートは置かず、198.51.100.1 へのホストルートだけ |
| HQ-WAN の守り | ACL-INET-IN で、203.0.113.22 と AWS（203.0.113.100〜103）からの UDP 500・4500 と ESP だけ通す |
| IPsec | IKEv2（aes-cbc-256・sha256・group 14、事前共有キー Minato#Vpn2026）、ESP は esp-aes 256・esp-sha256-hmac。Tunnel10（HQ-WAN 10.0.5.1、OSA-VR1 10.0.5.2）に ip mtu 1400 と ip tcp adjust-mss 1360 |
| BGP | HQ-WAN は AS 65000。10.1.0.0/16 と 10.10.0.0/16 を Null0 の静的ルートで作って network で広告。OSA-VR1 は AS 65002 で 10.2.0.0/16。HQ-WAN は BGP の経路を OSPF に redistribute bgp 65000 subnets |
| OSA-VR1 | Gi1 203.0.113.22/30、Gi2 10.2.0.1/30。10.2.10.0/24 → 10.2.0.2。インターネットへは 198.51.100.2 へのホストルートだけ（支店から直接は出ない） |
| OSA-FW1 | outside 10.2.0.2/30、inside 10.2.10.1/24、既定ルート 10.2.0.1。OUTSIDE_IN で 10.1.0.0/16 → 10.2.10.0/24 の icmp だけ。inspect icmp |

### 確かめる

| どこで | コマンド | 期待する結果 |
| --- | --- | --- |
| HQ-WAN | show crypto ikev2 sa | 203.0.113.22 との SA が READY |
| HQ-WAN | show ip bgp summary | 10.0.5.2（AS 65002）の State/PfxRcd が 1 |
| CORE-9400 | show ip ospf neighbor | 10.0.255.1（HQ-WAN）も FULL、Gi1/0/8 |
| OSA-PC1 | ping 10.1.10.1 | 返る（戻りは OSA-FW1 の inspect icmp） |
| OSA-PC1 | ping 192.0.2.2 | 届かない（支店からインターネットへ直接は出ない） |

## 5 AWS

2 つの VPC をつくり、TGW1 と VGW1 の VPN で HQ-WAN とつなぎます。AWS は Cisco 以外なので値と順番だけ書きます。コンソールの操作は解答例にあります。

### 作業

1. VPC-PROD：prod-vpc（10.100.0.0/16）。サブネット public 10.100.0.0/24 と app 10.100.1.0/24
2. ルートテーブル：public-rt（public。0.0.0.0/0 → IGW）、app-rt（app。10.0.0.0/8 → TGW、0.0.0.0/0 → eni2）
3. セキュリティグループ：c8kv-public（なし）、c8kv-nat（すべて、ソース 10.100.1.0/24）、app（ICMP をソース 10.0.0.0/8、TCP 22 をソース 10.1.99.0/24）
4. ENI：eni1（public・c8kv-public・Elastic IP）、eni2（app・c8kv-nat・送信元/送信先チェックを外す）、eni3（app・app）
5. VPC-OLD：old-vpc（10.101.0.0/16）、サブネット old-a 10.101.1.0/24。メインのルートテーブルでルート伝播を有効。default のセキュリティグループに ICMP（ソース 10.1.0.0/16）と TCP 22（ソース 10.1.99.0/24）
6. TGW1：VPN 接続（カスタマーゲートウェイ 198.51.100.2、BGP AS 65000）を作り、設定をダウンロード（Cisco IOS）
7. HQ-WAN：ダウンロードした設定から router bgp の network 行を消して入れる
8. VGW1：同じく VPN 接続を作り、設定をダウンロードして HQ-WAN に入れる（7 のあとでダウンロードすると Tunnel3・Tunnel4 で出てくる）
9. C8KV1：解答例の C8KV1 のブロック。Gi1・Gi2 とも ip address dhcp、Gi1 が nat outside・Gi2 が nat inside、ACL-NAT-APP（10.100.1.0/24）を Gi1 のアドレスで PAT、既定ルート 10.100.0.1

### 確かめる

| どこで | コマンド | 期待する結果 |
| --- | --- | --- |
| HQ-WAN | show ip bgp summary | 169.254.10.1・11.1・12.1・13.1（AS 64512）の State/PfxRcd がどれも 1 |
| CORE-9400 | show ip route | 10.100.0.0/16 と 10.101.0.0/16 が OSPF（O E2）で 10.0.1.1 向き |
| PC1 | ping 10.100.1.11、ping 10.101.1.10 | どちらも返る（APP-AWS と OLD-AWS） |
| APP-AWS | curl -k https://192.0.2.2 | EXT-WEB のページ（C8KV1 の NAT で出られた） |

## 6 監視と自動化

NetFlow・NNMi・JP1/IM・Ansible のサーバーを動かします。どれも Cisco 以外なので、値と順番だけ書きます。

### 作業

1. NFC1・NNMI1・JP1IM1：アドレス 10.1.100.31・.32・.33（/24、GW 10.1.100.1）
2. NNMI1：firewalld で snmptrap を許可。NNMi コンソール（system ／ system）で、通信の設定の public を消して Mn#Ro2026 を足す → 検出のシードに 10.0.255.11 → JP1 イベント転送を「転送する」、転送先 10.1.100.33、警戒域以上
3. JP1IM1：firewalld で 20098/tcp を許可
4. OPS1：解答例の OPS1 の残り（Ansible を入れ、/root/netauto にインベントリ・変数・プレイブックを作る）。ansible-vault encrypt で vault.yml を暗号化（パスワード Minato#Vlt26 を 2 回）

### 確かめる

| どこで | コマンド・画面 | 期待する結果 |
| --- | --- | --- |
| NNMI1 | NNMi のノード一覧 | CORE-9400・FL-STK・HQ-SRVSW・HQ-WAN の 4 台が正常域 |
| PC1 → CORE-9400 → NFC1 | PC1 で curl https://10.10.10.11 を何回か → CORE-9400 で clear flow monitor name MON-USER force-export → NFC1 で nfdump -R /var/cache/nfdump -s srcip/bytes | Src IP に 10.1.10.11（PC1）が出る |
| OPS1 | cd /root/netauto → ansible-playbook backup.yml --ask-vault-pass | 4 台とも ok（failed=0）、backup に 4 つのファイル |
| OPS1 | head -1 group_vars/ios/vault.yml | $ANSIBLE_VAULT で始まる（暗号化されている） |

## 7 社内 DNS

社内の名前を引く DNS1 をつくります。あとの段階でメールサーバー・プロキシ・エージェントを名前で使うので、ここで先に作ります。

### 作業

1. HQ-SRVSW：解答例の「サーバーを足すポート」。Fa0/5〜8 と Gi0/2 を VLAN 100、port-security sticky・portfast・bpduguard
2. FL-STK：解答例の「PC2 のポート」。Gi1/0/6 を PC1 のポートと同じ設定にする（VLAN 10、port-security maximum 2・restrict・sticky、portfast、bpduguard、limit rate 15）
3. PC2：PowerShell で ipconfig /renew（DHCP で 10.1.10.x と DNS 10.1.100.10 を受け取る）
4. DNS1（Windows Server。Cisco 以外）：解答例の PowerShell を上から入れる

DNS1 の値：

| 項目 | 値 |
| --- | --- |
| アドレス | 10.1.100.10/24、GW 10.1.100.1、DNS は自分（127.0.0.1） |
| 役割 | DNS（Install-WindowsFeature DNS -IncludeManagementTools） |
| ゾーン minato.local | dns1 10.1.100.10、mail1 10.1.100.25、wsa 10.1.100.40、sna 10.1.100.50、te-agt-hq 10.1.100.60 |
| フォワーダー | 198.18.53.53（PUB-DNS。社外の名前はここに聞く） |

### 確かめる

| どこで | コマンド | 期待する結果 |
| --- | --- | --- |
| PC1 | nslookup mail1.minato.local | Server 10.1.100.10、Address 10.1.100.25 |
| PC2 | ipconfig | 10.1.10.x、Connection-specific DNS Suffix が minato.local |
| PC2 | Resolve-DnsName www.minato.example | 203.0.113.5（フォワーダー経由で社外の名前も引ける） |

## 8 メール

社内のメールサーバー MAIL1 と、メール用の DMZ に置く Secure Email Gateway（ESA）をつくります。外とのメールは必ず ESA を通ります。

### 作業（MAIL1。Cisco 以外）

解答例の MAIL1 のコマンドを入れます。値は次のとおりです。

| 項目 | 値 |
| --- | --- |
| アドレス | 10.1.100.25/24、GW 10.1.100.1、DNS 10.1.100.10 |
| Postfix | mydomain minato.example、mydestination に minato.example、mynetworks 127.0.0.0/8・10.1.0.0/16、relayhost [172.16.20.25]（外へは ESA に渡す） |
| ユーザー | yamada |
| firewalld | smtp を許可 |

### 作業（HQ-FW）

解答例の「メール用の DMZ」を入れます。

| 項目 | 値とポイント |
| --- | --- |
| インターフェース | Ethernet1/4、nameif maildmz、security-level 50、172.16.20.1/24 |
| NAT | ESA-PUB（172.16.20.25）を 203.0.113.6 に静的 NAT（PUB-DNS の mail.minato.example と MX はこのアドレス） |
| OUTSIDE_IN | 172.16.20.25 の smtp を足す（公開 Web の 443 はそのまま） |
| MAILDMZ_IN | 上から順に、ESA → MAIL1（10.1.100.25）の smtp を許可、ほかの 10.0.0.0/8 は deny、インターネットへは許可。maildmz の in に付ける |

### 作業（ESA。画面の操作をすべて書きます）

ESA をクリックして、右の画面（Secure Email Gateway）で設定します。ESA のアドレス（172.16.20.25、GW 172.16.20.1、DNS 198.18.53.53）は設定済みです。かっこの中は実機のメニューの場所です。

1. RAT タブ（Mail Policies › Recipient Access Table）：minato.example を Accept で足す
2. Network タブの SMTP Routes：ドメイン minato.example の送り先を 10.1.100.25（MAIL1）
3. HAT タブ（Mail Policies › HAT Overview）：送信者グループ RELAYLIST に 10.1.100.25 を足す（MAIL1 が外へ出すメールを中継させる）
4. Incoming Mail Policies タブの Default Policy：Anti-Spam を有効（スパムは Spam Quarantine）、Anti-Virus を有効、Advanced Malware Protection を有効（悪い添付は Drop）
5. 画面の上の Commit Changes を押す。押すまで効かない

### 確かめる

| どこで | コマンド・画面 | 期待する結果 |
| --- | --- | --- |
| PARTNER | echo "hello" \| mail -s "Order 1" yamada@minato.example | 送れる |
| MAIL1 | cat /var/spool/mail/yamada | Subject: Order 1。Received: from esa.minato.example（ESA を通った） |
| MAIL1 | echo "reply" \| mail -s "Re: Order 1" tanaka@partner.example | 送れる |
| PARTNER | cat /var/spool/mail/tanaka | Subject: Re: Order 1。Received: from esa.minato.example（203.0.113.6） |
| PARTNER | echo "check" \| mail -s "Invoice" -a /home/tanaka/invoice_2026.exe yamada@minato.example | 送れる（送った側には受け付けたように見える） |
| ESA | Message Tracking タブ | Order 1 と Re: Order 1 は「配送した」。Invoice は「捨てた（AMP：悪いファイル）」、AMP の判定は MALICIOUS（invoice_2026.exe） |

## 9 Web のプロキシ

社員の Web を Secure Web Appliance（WSA）に通し、カテゴリーと評判とマルウェアで止めます。

### 作業（WSA。画面の操作をすべて書きます）

WSA をクリックして、右の画面（Secure Web Appliance）で設定します。WSA のアドレス（10.1.100.40、GW 10.1.100.1、DNS 10.1.100.10）とプロキシのポート 3128 は設定済みです。かっこの中は実機のメニューの場所です。

1. Identification Profiles タブ（Web Security Manager › Identification Profiles）：名前 ID.HQ、サブネット 10.1.10.0/24 で足す
2. Access Policies タブ（Web Security Manager › Access Policies）：名前 AP.HQ、Identification Profile は ID.HQ で足す
3. AP.HQ の URL Filtering：定義済みのカテゴリー Games を Block
4. AP.HQ の Web Reputation と Anti-Malware：Use Global Policy settings（WBRS と AMP を使う）
5. Commit Changes を押す

PC2 からは、プロキシ 10.1.100.40:3128 を通して Web を見ます（このラボのコマンドでは Invoke-WebRequest に -Proxy http://10.1.100.40:3128 を付ける）。

### 確かめる

| どこで | コマンド | 期待する結果 |
| --- | --- | --- |
| PC2 | (Invoke-WebRequest http://www.news.example -Proxy http://10.1.100.40:3128 -UseBasicParsing).StatusCode | 200 |
| PC2 | Invoke-WebRequest http://www.games.example -Proxy http://10.1.100.40:3128 -UseBasicParsing | This Page Cannot Be Displayed。Category: Games、Reason: BLOCK-WEBCAT |
| PC2 | Invoke-WebRequest http://dl.example/tools/invoice_2026.exe -Proxy http://10.1.100.40:3128 -OutFile C:\Users\admin\Downloads\a.exe → Test-Path C:\Users\admin\Downloads\a.exe | 「malware」の画面で止まり（Reason: BLOCK-AMP-RESP）、Test-Path は False |

## 10 端末の守り

PC2 に Secure Endpoint のコネクターを入れ、プロキシを通らないファイルも端末で止めます。

### 作業（SE-CLOUD。画面の操作をすべて書きます）

SE-CLOUD をクリックして、Secure Endpoint のコンソールで設定します。

1. Policies タブ（Management › Policies）：Protect をもとに TOKYO-PC を作る。Files（ファイルの扱い）は Quarantine
2. Groups タブ（Management › Groups）：TOKYO-PC を作り、ポリシーは TOKYO-PC
3. Download Connector タブ（Management › Download Connector）：グループ TOKYO-PC を選んで［インストーラーを用意する］。出てきた URL を控える（＜コンソールに出た番号＞の所は毎回変わる）

### 作業（PC2）

PC2 の PowerShell で、控えた URL からインストーラーを落として入れます。

```
Invoke-WebRequest https://console.apjc.amp.cisco.com/download/＜コンソールに出た番号＞/TOKYO-PC/amp_TOKYO-PC.exe -OutFile amp_TOKYO-PC.exe
.\amp_TOKYO-PC.exe /R /S
```

/R /S は、画面を出さずに入れて登録まで済ませるという意味です。

### 確かめる

| どこで | コマンド・画面 | 期待する結果 |
| --- | --- | --- |
| SE-CLOUD | Computers タブ | PC2 が、グループ TOKYO-PC・ポリシー TOKYO-PC で出る |
| PC2 | Get-Service CiscoAMP | Running |
| PC2 | Invoke-WebRequest http://dl.example/tools/invoice_2026.exe -OutFile C:\Users\admin\Downloads\invoice_2026.exe → Test-Path C:\Users\admin\Downloads\invoice_2026.exe | False（プロキシを通さなくても、端末で隔離された） |
| SE-CLOUD | Events タブ | PC2 の「検知して隔離」、ファイルは C:\Users\admin\Downloads\invoice_2026.exe |
| PC2 | report_q3.pdf を同じように落として Test-Path | True（ふつうのファイルは止まらない） |

## 11 名古屋営業所

Meraki の MX と MS で名古屋営業所をつくり、本社の HQ-MX と Auto VPN でつなぎます。名古屋の機器の設定はダッシュボードだけで行います。

### 作業（CORE-9400）

解答例の「HQ-MX につなぐポートと、名古屋への経路」を入れます。

| 項目 | 値とポイント |
| --- | --- |
| Gi1/0/3 | no switchport で 10.0.6.2/29（HQ-MX の LAN 側とつなぐ） |
| 静的ルート | 10.3.0.0/16 → 10.0.6.1（HQ-MX） |
| OSPF | router ospf 1 に redistribute static subnets。これで DC-FW や HQ-FW も名古屋への戻り道を知る |

### 作業（MK-CLOUD。画面の操作をすべて書きます）

MK-CLOUD をクリックして、Meraki のダッシュボードで設定します。ネットワーク Tokyo-HQ と Nagoya-Branch は作ってあります。MX の WAN 側のアドレスは、それぞれのローカル ステータス ページで設定済みです。

画面の上の Network のボタンで、設定するネットワーク（Tokyo-HQ か Nagoya-Branch）を選んでからタブを開きます。

1. Inventory タブ（Organization › Inventory）：3 台のシリアルが Unused で並んでいる。HQ-MX（Q2KN-5HQM-T255）は Tokyo-HQ、NGY-MX（Q2KN-8NGY-X255）と NGY-MS（Q2HP-6NGS-W255）は Nagoya-Branch を選んで、それぞれ Add to network（実機では、買った機器のシリアルを Claim してからネットワークに入れる）
2. Tokyo-HQ の Addressing & VLANs タブ：VLAN 1 を Subnet 10.0.6.0/29・MX IP 10.0.6.1 にして保存
3. Tokyo-HQ の Addressing & VLANs タブの Static routes：HQ-LAN（10.1.0.0/16 → 10.0.6.2、In VPN に印）と DC（10.10.0.0/16 → 10.0.6.2、In VPN に印）を足す
4. Tokyo-HQ の Site-to-site VPN タブ：Type を Hub (Mesh) にして保存
5. Nagoya-Branch の Addressing & VLANs タブ：VLAN 1（Default）を Subnet 10.3.99.0/24・MX IP 10.3.99.1、VLAN 10（Users）を足して Subnet 10.3.10.0/24・MX IP 10.3.10.1
6. Nagoya-Branch の Site-to-site VPN タブ：Type を Spoke、Hubs に Tokyo-HQ にして保存。Local networks の Users（VLAN 10）の Use VPN を Yes にして保存
7. Nagoya-Branch の Switch ports タブ：NGY-MS のポート 1 と 2 を Access・VLAN 10

### 作業（NGY-PC1）

Command Prompt で ipconfig 10.3.10.21 255.255.255.0 10.3.10.1。

### 確かめる

| どこで | コマンド・画面 | 期待する結果 |
| --- | --- | --- |
| MK-CLOUD | Organization タブ | HQ-MX・NGY-MX・NGY-MS の 3 台がオンライン |
| MK-CLOUD | Nagoya-Branch の Site-to-site VPN タブの VPN status | Nagoya-Branch ⇄ Tokyo-HQ が Connected。Nagoya-Branch の VPN サブネットは 10.3.10.0/24、Tokyo-HQ は 10.1.0.0/16・10.10.0.0/16 |
| CORE-9400 | show ip route 10.3.0.0 | static、10.0.6.1 向き |
| NGY-PC1 | ping 10.1.10.1 | 返る（Auto VPN で本社へ） |
| NGY-PC1 | curl https://10.10.10.11 | DC-APP1 のページ |
| NGY-PC1 | curl https://192.0.2.2 | EXT-WEB のページ（NGY-MX から直接インターネットへ） |

## 12 通信の分析

CORE-9400 の NetFlow を Secure Network Analytics（SNA）にも送り、社員の PC から DC への SSH をアラームにします。

### 作業（CORE-9400）

解答例の「NetFlow の送り先を足す」を入れます。エクスポーター EXP-SNA（宛先 10.1.100.50、ソース Loopback0、udp 2055）を作り、今の MON-USER に足します。NFC1 への EXP-NFC1 はそのまま残します。

### 作業（SNA。画面の操作をすべて書きます）

SNA をクリックして、Manager の画面で設定します。SNA のアドレス（10.1.100.50）は設定済みです。

1. Host Groups タブ：Inside Hosts の下に HQ-Users（10.1.10.0/24）と DC-Servers（10.10.10.0/24）を足す
2. Custom Security Events タブ：SSH-to-DC を足す。Subject は HQ-Users、Peer は DC-Servers、Port は TCP 22
3. Network Devices タブ：CORE-9400（10.0.255.11）からフローが届いていることを確かめる

### 確かめる

| どこで | コマンド・画面 | 期待する結果 |
| --- | --- | --- |
| CORE-9400 | show flow exporter EXP-SNA | Destination IP address 10.1.100.50、Source IP address 10.0.255.11、Destination Port 2055 |
| PC1 → CORE-9400 | PC1 で curl https://10.10.10.11 → CORE-9400 で clear flow monitor name MON-USER force-export | すぐにフローが送られる |
| SNA | Network Devices タブ | CORE-9400（10.0.255.11）が出て、フローの数が増える |
| PC2 → CORE-9400 | PC2 で Test-NetConnection 10.10.10.11 -Port 22（DC-FW が止めるので False）→ CORE-9400 で force-export | 止められた通信もフローとして送られる |
| SNA | Alarms タブ | Custom Security Event：SSH-to-DC（PC2 の 10.1.10.x から 10.10.10.11 へ） |

## 13 見え方の監視

ThousandEyes の Enterprise Agent を本社と名古屋に入れ、利用者から見た DC-APP1 と公開 Web の見え方を測ります。

### 作業（エージェント。コマンドをすべて書きます）

TE-AGT-HQ：

```
nmcli connection modify eth0 ipv4.addresses 10.1.100.60/24 ipv4.gateway 10.1.100.1 ipv4.dns 10.1.100.10 ipv4.method manual
nmcli connection up eth0
curl -Os https://downloads.thousandeyes.com/agent/install_thousandeyes.sh
chmod +x install_thousandeyes.sh
sudo ./install_thousandeyes.sh -b te7q2m9x4k8w3v6b1n5c0z8l2p7r4t9a
```

NGY-AGT：

```
nmcli connection modify eth0 ipv4.addresses 10.3.10.31/24 ipv4.gateway 10.3.10.1 ipv4.dns 198.18.53.53 ipv4.method manual
nmcli connection up eth0
curl -Os https://downloads.thousandeyes.com/agent/install_thousandeyes.sh
chmod +x install_thousandeyes.sh
sudo ./install_thousandeyes.sh -b te7q2m9x4k8w3v6b1n5c0z8l2p7r4t9a
```

-b のあとはアカウントのトークンです（TE-CLOUD の Agent Settings › Enterprise Agents › + Add New Enterprise Agent に出ているもの。このラボの値は架空です）。NGY-AGT は名古屋にあるので、DNS は PUB-DNS（198.18.53.53）を直接使います。

### 作業（TE-CLOUD。画面の操作をすべて書きます）

TE-CLOUD をクリックして、ThousandEyes の画面で設定します。

1. Agent Settings タブ：te-agt-hq と ngy-agt が Online になったのを確かめる
2. Test Settings タブの Add New Test：名前 DC-APP、種類 Agent to Server、Target 10.10.10.11、Port 443、Agents に te-agt-hq と ngy-agt
3. Test Settings タブの Add New Test：名前 PUBLIC-WEB、種類 HTTP Server、URL https://www.minato.example/、Agents に Cloud Agent の Tokyo, Japan
4. Alerts タブのルールは初めのまま（Default のルール）
5. Views タブで結果と Path Visualization を見る

### 確かめる

| どこで | 画面 | 期待する結果 |
| --- | --- | --- |
| TE-CLOUD | Agent Settings タブ | te-agt-hq と ngy-agt が Online |
| TE-CLOUD | Views タブの DC-APP | 2 台とも Loss 0% |
| TE-CLOUD | DC-APP の Path Visualization（ngy-agt） | NGY-MX → HQ-MX → CORE-9400 → DC-FW → LEAF102 → SPINE201 → LEAF101 → DC-APP1 |
| TE-CLOUD | Views タブの PUBLIC-WEB | Tokyo, Japan から Availability 100%（応答 200）。経路は INTERNET → HQ-FW → HQ-LB → WEB1 か WEB2 |

## 最後に全体を確かめる

13 の段階が終わったら、「試験項目一覧_総合演習.xlsx」の「お題 255」シートの 41 件（正常系 23・セキュリティ 11・故障試験 7）を順に試します。故障試験は、試したあとに必ず元に戻してから次へ進みます。

うまくいかない所は、テンプレート「お題 255 総合演習（完成形）」を別に開いて、同じ機器の show コマンドや画面を見比べます。
