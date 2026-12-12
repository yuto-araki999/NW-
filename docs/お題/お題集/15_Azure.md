# Azure

Microsoft Azure の仮想ネットワーク（VNet・NSG・Bastion・Load Balancer・NAT ゲートウェイ・ピアリングと UDR・Azure Firewall・VPN ゲートウェイと BGP・プライベート DNS とプライベート エンドポイント）と社内との接続のお題です。構築のお題 203〜207、障害対応のお題 208〜210。

確かめる項目は、このタブには書かず「試験項目一覧\_Azure.xlsx」（Excel、お題ごとのシート）にまとめています。正常系 27・セキュリティ 10・故障試験 11・直したあとの確認 9、合わせて 57 件。結果・実施日・実施者を書き込めます。

進め方・アドレス設計・共通の値・障害対応の進め方と報告書のひな形は はじめに タブ、設定の答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 203 仮想ネットワーク・NSG・VM | VNet とサブネット 2 つ、NSG で通信を絞り、Web と DB の VM を置く。Bastion で入り、Network Watcher で確かめる | リソース グループ、VNet・サブネット（プライベート サブネット）、NSG（優先度・サービス タグ）、パブリック IP、Bastion（Developer）、IP フローの確認・次ホップ | ★★ | 2 時間 |
| 204 Load Balancer と NAT ゲートウェイ | 2 台の Web を公開ロード バランサーで分け、VM からの送信は NAT ゲートウェイで出す | NAT ゲートウェイ、Standard Load Balancer（フロントエンド・バックエンド プール・正常性プローブ・負荷分散規則・インバウンド NAT 規則）、実行コマンド | ★★★ | 2〜3 時間 |
| 205 ハブ＆スポークと Azure Firewall | ハブの Azure Firewall を通して、スポーク間・インターネットへの通信を許可した分だけ通す | VNet ピアリング（転送されたトラフィック）、ファイアウォール ポリシー（DNAT・ネットワーク・アプリケーション規則）、ユーザー定義ルート（0.0.0.0/0 → 仮想アプライアンス） | ★★★★ | 3 時間 |
| 206 VPN ゲートウェイで社内とつなぐ | 社内の R1 と Azure を IPsec（IKEv2）でつなぎ、BGP で経路を交換する。スポークにもゲートウェイ転送で届ける | GatewaySubnet、仮想ネットワーク ゲートウェイ（VpnGw1AZ・ASN 65515）、ローカル ネットワーク ゲートウェイ、接続、IOS の IKEv2・トンネル・BGP、ゲートウェイ転送 | ★★★★ | 3〜4 時間 |
| 207 プライベート DNS とプライベート エンドポイント | ストレージをインターネットから閉じ、VNet の中（と VPN の向こうの社内）からだけ使う | ストレージ アカウント（パブリック アクセス無効）、プライベート エンドポイント、プライベート DNS ゾーン（privatelink・自動登録）、DNS Private Resolver の受信エンドポイント、SAS | ★★★★ | 3 時間 |
| 208 障害対応 97 NSG・ロード バランサー・NAT | お題 204 の完成形に入れた 3 つの障害を直す | NSG の優先度、正常性プローブ、NAT ゲートウェイの関連付け | ★★★ | 1〜2 時間 |
| 209 障害対応 98 ルート・ピアリング・Firewall | お題 205 の完成形に入れた 3 つの障害を直す | ルート テーブルの関連付け、ネクスト ホップ、アプリケーション規則 | ★★★ | 1〜2 時間 |
| 210 障害対応 99 VPN・ゲートウェイ転送・プライベート DNS | お題 206・207 の完成形に入れた 3 つの障害を直す | 共有キー、リモート ゲートウェイの使用、仮想ネットワーク リンク | ★★★★ | 1〜2 時間 |

## Azure のお題（203〜210）の進め方

Microsoft Azure（クラウド）の仮想ネットワークを作り、社内のネットワークとつなぐお題です。Azure では、ルーターもスイッチも見えません。仮想ネットワーク（VNet）・サブネット・ネットワーク セキュリティ グループ（NSG）・ルート テーブル・ゲートウェイなどの「リソース」を作ると、Azure がその通りにパケットを運びます。キャンバスの「Azure」「vnet-…」などのノードは、Azure の中の動きを見えるようにしたもので、中に入って設定するものではありません。

操作は Azure ポータル（画面の右上の「Azure」ボタン）か、社内の管理端末 ADMIN（Rocky Linux 9）の Azure CLI（az コマンド、サインイン済み）でします。手順書はポータルの手順、解答例は az コマンドの手順です。どちらで作っても同じリソースができます。VM（Ubuntu 24.04）の中は、ポータルの VM →「接続」→ Bastion でターミナルを開くか、VM の「実行コマンド」でコマンドを流します。社内のルーター R1 は IOS のコンソールです（お題 206）。

オンプレのアドレス・サブスクリプションなど、すべてのお題で同じもの：

| 項目 | 値 |
| --- | --- |
| サブスクリプション | Minato-Azure（5d2c8f41-7a3e-4b6d-9c1f-2e8a7b4d6c90）、ディレクトリ 湊ネットワークス（minato.onmicrosoft.com） |
| ポータルのユーザー | taro@minato.onmicrosoft.com（サインイン済み） |
| リージョン | 東日本（japaneast）だけ |
| VM の管理者 | azureuser ／ Minato#Azure2026（パスワード認証、Ubuntu Server 24.04 LTS、Standard\_B1s） |
| 社内 | R1：GigabitEthernet0/0 198.51.100.2/24（インターネット側、NAT の外側）・GigabitEthernet0/1 192.168.1.1/24。ADMIN：192.168.1.10（DNS 8.8.8.8） |
| リソースの名前 | お題ごとにリソース グループ rg-odaiNNN。アドレスは 10.NNN.0.0/16（お題の番号が第 2 オクテット。お題 205 のスポークは 10.215・10.225、お題 206 のスポークは 10.216） |

構築のお題（203〜207）の最後に、「考えてみよう」（なぜその値・その順番にするのか）と「変更課題」（要件が変わったときに自分で設定を直す）があります。答えは解答例タブの各お題の最後です。

### Azure の考え方

| 言葉 | 意味 |
| --- | --- |
| リソース グループ | リソースを入れる箱。まとめて消せる。場所（リージョン）を決めて作る |
| 仮想ネットワーク（VNet）とサブネット | Azure の中の自分専用のネットワーク。アドレス空間（10.203.0.0/16 など）を決め、その中をサブネットに分ける。各サブネットの最初の 4 つ（.0〜.3）と最後の 1 つは Azure が使うので、VM は .4 から |
| VNet の中のルーター | VNet にはルーターの機器はなく、Azure がパケットを運ぶ。各サブネットの .1 がゲートウェイ（VM から見た既定のゲートウェイ）。同じ VNet の中は、何もしなくても全部つながる |
| プライベート サブネット（既定の送信アクセス） | 新しく作るサブネットは、明示的な出口がないとインターネットへ出られない（既定の送信アクセスは使わない）。出口＝NAT ゲートウェイ・VM の NIC のパブリック IP・ロード バランサーの送信規則・ファイアウォールへのルート |
| パブリック IP アドレス | インターネットから見える IP。Standard SKU（Basic は廃止）。VM の NIC・ロード バランサー・NAT ゲートウェイ・VPN ゲートウェイ・ファイアウォールに付ける |
| NSG（ネットワーク セキュリティ グループ） | サブネットか NIC に付けるパケット フィルター。受信・送信の規則を優先度（100〜4096、小さいほど先）の順に見て、最初に合った規則で決まる。戻りのパケットは自動で通る（ステートフル）。最後に既定の規則（VNet 内は許可・ロード バランサーのプローブは許可・ほかは拒否） |
| サービス タグ | Internet・VirtualNetwork・AzureLoadBalancer などのアドレスの集まりの名前。VirtualNetwork は、VNet・ピアリング先・VPN の向こうのアドレス空間（と Azure の仮想 IP 168.63.129.16） |
| Bastion | ブラウザーから VM に SSH で入る仕組み。VM にパブリック IP がいらない。Developer SKU は無料で、専用のサブネット（AzureBastionSubnet）もいらない |
| Network Watcher | 通信の診断ツール。IP フローの確認（NSG のどの規則で許可・拒否か）、次ホップ（どのルートで送られるか）、有効なセキュリティ規則・有効なルート |
| NAT ゲートウェイ | サブネットからインターネットへの送信の出口。サブネットの VM は、NAT ゲートウェイのパブリック IP で外に出る（外からは入れない） |
| Load Balancer（Standard） | フロントエンド（パブリック IP）に来た通信を、バックエンド プールの VM に分ける。正常性プローブ（168.63.129.16 から）で応答しない VM は外す。インバウンド NAT 規則は、決まったポート（50001 など）を 1 台の VM の 22 番へ |
| VNet ピアリング | 2 つの VNet をつなぐ。両側に作る。ピアリングは隣どうしだけで、ピアリング先のピアリング先には届かない（推移しない）。「転送されたトラフィック」を許可すると、ファイアウォールなどを経由したパケットも受ける |
| ユーザー定義ルート（UDR）とルート テーブル | 既定のルート（システム ルート）を上書きするルート。ルート テーブルに書いてサブネットに関連付ける。0.0.0.0/0 → 仮想アプライアンス（ファイアウォールのプライベート IP）なら、そのサブネットの外向きの通信は全部ファイアウォールへ |
| Azure Firewall とファイアウォール ポリシー | Azure が管理するファイアウォール。規則はポリシーに書く：DNAT（外から中へ転送）・ネットワーク（IP・ポート）・アプリケーション（FQDN、HTTP/HTTPS）。規則コレクション グループ → 規則コレクションの優先度の順に、どれにも合わなければ拒否 |
| VPN ゲートウェイ（仮想ネットワーク ゲートウェイ） | VNet と社内を IPsec でつなぐ。GatewaySubnet（/27 以上）に作る。SKU は VpnGw1AZ〜（AZ の付かない SKU は作れない）。BGP の ASN は既定で 65515、BGP の相手の IP は GatewaySubnet の中の 1 つ（/27 なら .30） |
| ローカル ネットワーク ゲートウェイと接続 | 社内側の VPN 装置を表すリソース（グローバル IP・BGP の ASN と相手の IP）。接続（サイト対サイト）で VPN ゲートウェイとつなぎ、共有キー（PSK）を両側で同じにする |
| ゲートウェイ転送 | ピアリングしたスポークが、ハブの VPN ゲートウェイを使えるようにする。ハブ側「ゲートウェイ転送を許可」、スポーク側「リモート ゲートウェイを使用」 |
| プライベート エンドポイント | ストレージなどの PaaS に、VNet の中のプライベート IP を付ける。パブリック ネットワーク アクセスを無効にすれば、インターネットからは使えない |
| プライベート DNS ゾーン | VNet の中だけで使う DNS ゾーン。仮想ネットワーク リンクでつないだ VNet だけが名前解決できる。自動登録を有効にすると VM の名前が自動で A レコードになる |
| DNS Private Resolver（受信エンドポイント） | VNet の外（VPN の向こうの社内）からの DNS の問い合わせを受けて、VNet から見た答え（プライベート DNS ゾーン）を返す |
| 168.63.129.16 | Azure の仮想 IP。VM の DNS（Azure 提供の DNS）、ロード バランサーの正常性プローブの送信元など |

ポートとアドレス（このラボで使うもの）：

| ポート | 名前 | 向き |
| --- | --- | --- |
| 22/tcp | SSH | ADMIN → VM（パブリック IP・インバウンド NAT 規則 50001/50002・DNAT 50022・VPN 経由） |
| 80/tcp | HTTP（nginx、正常性プローブ） | インターネット → ロード バランサー → VM、168.63.129.16 → VM |
| 80・443/tcp | apt のミラー（azure.archive.ubuntu.com）・ifconfig.me | VM → インターネット（NAT ゲートウェイ・ファイアウォール経由） |
| 500・4500/udp | IKEv2・IPsec（NAT-T） | R1 ⇔ VPN ゲートウェイ |
| 179/tcp | BGP（トンネルの中） | R1（192.168.255.1）⇔ VPN ゲートウェイ（10.206.255.30） |
| 53/udp | DNS | VM → 168.63.129.16、ADMIN → DNS Private Resolver の受信エンドポイント |
| 443/tcp | ストレージ（BLOB） | ADMIN → プライベート エンドポイント（VPN 経由） |

## お題 203 Azure の仮想ネットワーク・NSG・VM（サブネット・NSG・Bastion・Network Watcher）

社内の Web サーバーを Azure に移す準備として、Web 用と DB 用のサブネットを持つ仮想ネットワークを作り、VM を 2 台置きます。Web の VM はインターネットから HTTP で見られるようにし、SSH は事務所（R1 のグローバル IP 198.51.100.2）からだけにします。DB の VM はパブリック IP を持たせず、Web のサブネットからの SSH だけを受けます。DB の VM には Bastion（Developer）でブラウザーから入ります。

### 機器と配線

機器：INTERNET、R1（社内のルーター、198.51.100.2 で NAT）、ADMIN（Rocky Linux 9、Azure CLI はサインイン済み）。Azure はサブスクリプション Minato-Azure だけで、リソースはまだありません。リソースを作ると、キャンバスに「Azure」（東日本リージョン）・vnet-odai203・VM が現れます（Azure が自動で置くもの）。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | R1 | GigabitEthernet0/0 | INTERNET | port1 |
| 2 | R1 | GigabitEthernet0/1 | ADMIN | Ethernet0 |

### 要件

1. リソース グループ rg-odai203（東日本）に、仮想ネットワーク vnet-odai203（10.203.0.0/16）とサブネット snet-web（10.203.1.0/24）・snet-db（10.203.2.0/24）を作る。どちらもプライベート サブネット（既定の送信アクセスを使わない）
2. NSG nsg-web：インターネットからの HTTP（80）を許可、事務所（198.51.100.2）からの SSH（22）を許可。snet-web に関連付ける
3. NSG nsg-db：snet-web からの SSH（22）を許可し、snet-web からのそれ以外の通信は拒否。snet-db に関連付ける
4. VM vm-web1（snet-web、パブリック IP pip-vm-web1）と vm-db1（snet-db、パブリック IP なし）。NIC には NSG を付けない（サブネットの NSG で制御）
5. vm-web1 に nginx を入れ、トップページを「vm-web1」にする。ADMIN から curl と ssh で確かめる
6. Bastion（Developer）を作り、ポータルから vm-db1 に入る
7. Network Watcher の IP フローの確認と次ホップで、NSG と経路を確かめる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| リソース グループ | rg-odai203（東日本 japaneast） |
| 仮想ネットワーク | vnet-odai203 10.203.0.0/16。snet-web 10.203.1.0/24・snet-db 10.203.2.0/24（プライベート サブネット） |
| nsg-web（受信） | Allow-HTTP：優先度 100、ソース サービス タグ Internet、宛先 Any、TCP 80、許可／Allow-SSH-Office：110、ソース 198.51.100.2、TCP 22、許可 |
| nsg-db（受信） | Allow-SSH-Web：優先度 100、ソース 10.203.1.0/24、TCP 22、許可／Deny-Web-Other：110、ソース 10.203.1.0/24、Any、拒否 |
| vm-web1 | Ubuntu Server 24.04 LTS、Standard\_B1s、snet-web（10.203.1.4）、パブリック IP pip-vm-web1（Standard、静的）、NIC の NSG なし |
| vm-db1 | Ubuntu Server 24.04 LTS、Standard\_B1s、snet-db（10.203.2.4）、パブリック IP なし、NIC の NSG なし |
| 管理者 | azureuser ／ Minato#Azure2026（パスワード） |
| Bastion | vnet-odai203-bastion（Developer、専用サブネットなし） |

### 進める順番

1. ポータル：リソース グループ → 仮想ネットワーク（IP アドレス タブでサブネット 2 つ）
2. NSG を 2 つ作り、受信セキュリティ規則を足して、サブネットに関連付ける
3. VM を 2 台作る（ネットワーク タブ：サブネット・パブリック IP・NIC の NSG は「なし」）
4. vm-web1 に nginx（実行コマンドか、ssh で入って sudo apt）→ ADMIN から curl・ssh
5. vm-db1 → 接続 → Bastion → Bastion をデプロイ → ユーザー名とパスワードで接続
6. Network Watcher：IP フローの確認（vm-db1、受信、TCP 22、リモート 10.203.1.4 と 198.51.100.2）、次ホップ（vm-db1 → 8.8.8.8）

### つまずきやすい点

- サブネットの最初の 4 つと最後の 1 つは Azure が使う。最初の VM は .4（10.203.1.4）
- NSG は「優先度の数字が小さい順」に見て、最初に合った規則で決まる。規則の名前や作った順ではない
- VirtualNetwork タグには VNet・ピアリング先・VPN の向こうのアドレスのほか Azure の仮想 IP 168.63.129.16 も入る。広く拒否すると、Azure のサービスからの接続まで止めることがある（このお題では送信元を 10.203.1.0/24 に絞る）
- プライベート サブネットの vm-db1 はインターネットに出られない（apt update が「Could not connect … connection timed out」）。このお題ではそれでよい（お題 204 で NAT ゲートウェイ）
- vm-web1 の SSH は NSG で 198.51.100.2 からだけ。ADMIN（192.168.1.10）は R1 の NAT で 198.51.100.2 になって届く
- Bastion の接続は、Bastion のデプロイが終わってから。ユーザー名・パスワードは VM の管理者

### 考えてみよう

答えは「解答例」タブのお題 203 の最後にあります。

1. nsg-db の Deny-Web-Other（優先度 110）を優先度 90 に変えると、vm-web1 から vm-db1 への SSH はどうなりますか。なぜですか。
2. vm-db1 にパブリック IP を付けなかったのはなぜですか。付けないで、どうやって中に入って作業しますか（このお題で用意した方法を 2 つ）。
3. NSG を VM の NIC ではなくサブネットに付けたのはなぜですか。サブネットと NIC の両方に NSG を付けると、受信の通信はどう判定されますか。

### 変更課題

DB の VM には、Web の VM のうち vm-web1 だけが SSH できるようにしてください。これから snet-web に Web の VM を増やしても、増えた VM からは vm-db1 に SSH できないようにするのが目的です。

- 確かめ方：Network Watcher の IP フローの確認で、vm-db1 の受信 TCP 22 を、リモート 10.203.1.4（vm-web1）と 10.203.1.5（増やした VM のつもり）で比べる。vm-web1 からは今までどおり 22 番につながること
- ヒント：変えるのは規則 1 つだけです

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_Azure.xlsx」の「お題 203」シートにあります。

## お題 204 Azure Load Balancer と NAT ゲートウェイ（負荷分散・正常性プローブ・送信の出口）

Web の VM を 2 台にして、インターネットからの HTTP を Standard ロード バランサーで振り分けます。VM にはパブリック IP を付けず、管理の SSH はロード バランサーのインバウンド NAT 規則（50001・50002 番）から入ります。VM からインターネットへの送信（apt など）は NAT ゲートウェイから出します。

### 機器と配線

テンプレートに、リソース グループ rg-odai204、仮想ネットワーク vnet-odai204（snet-web 10.204.1.0/24、プライベート サブネット、NSG nsg-web は規則なしで関連付け済み）、VM vm-web1（10.204.1.4）・vm-web2（10.204.1.5）があります。VM にパブリック IP はなく、nginx も入っていません。社内は R1・ADMIN（お題 203 と同じ）。

### 要件

1. NAT ゲートウェイ natgw-odai204（パブリック IP pip-natgw）を作り、snet-web に関連付ける
2. 両方の VM に nginx を入れ、トップページを VM 名にする（VM の「実行コマンド」を使う）
3. ロード バランサー lb-web（Standard、パブリック、地域）：フロントエンド fe-web（pip-lb）、バックエンド プール bepool-web（両方の VM の NIC）、正常性プローブ hp-http（HTTP 80 /、5 秒）、負荷分散規則 rule-http（TCP 80 → 80、hp-http、アウトバウンド SNAT は使わない）
4. インバウンド NAT 規則 nat-ssh-web1（50001 → vm-web1:22）・nat-ssh-web2（50002 → vm-web2:22）
5. nsg-web：インターネットからの HTTP、事務所からの SSH を許可
6. ADMIN から curl を繰り返して両方の VM に振り分けられること、ssh -p 50001／50002 で入れることを確かめる
7. vm-web1 の nginx を止めると、正常性プローブで外れて vm-web2 だけになることを確かめる（確かめたら戻す）

### パラメータシート

| 項目 | 値 |
| --- | --- |
| NAT ゲートウェイ | natgw-odai204、パブリック IP pip-natgw（Standard）、TCP アイドル タイムアウト 4 分、サブネット snet-web |
| ロード バランサー | lb-web、SKU Standard、種類 パブリック、レベル 地域 |
| フロントエンド IP 構成 | fe-web、パブリック IP pip-lb（Standard） |
| バックエンド プール | bepool-web（NIC：vm-web1VMNic・vm-web2VMNic の ipconfig1） |
| 正常性プローブ | hp-http：HTTP、ポート 80、パス /、間隔 5 秒 |
| 負荷分散規則 | rule-http：fe-web、bepool-web、TCP 80 → バックエンド ポート 80、hp-http、セッション永続化なし、TCP リセット有効、アウトバウンド SNAT：送信規則を使う（暗黙の SNAT は使わない） |
| インバウンド NAT 規則 | nat-ssh-web1：TCP 50001 → vm-web1:22／nat-ssh-web2：TCP 50002 → vm-web2:22 |
| nsg-web（受信） | Allow-HTTP：100、Internet、TCP 80／Allow-SSH-Office：110、198.51.100.2、TCP 22 |
| nginx | /var/www/html/index.html に VM 名（vm-web1・vm-web2） |

### 進める順番

1. まず vm-web1 の実行コマンドで apt update → 失敗する（出口がない）ことを確かめる
2. NAT ゲートウェイ（送信 IP で pip-natgw を新規、ネットワークで snet-web）→ 実行コマンドで curl -s ifconfig.me が pip-natgw の IP
3. 実行コマンドで両方の VM に nginx（apt-get install -y nginx・hostname > /var/www/html/index.html）
4. ロード バランサー（フロントエンド・バックエンド プール）→ 作成後に正常性プローブ・負荷分散規則・インバウンド NAT 規則
5. nsg-web の受信規則 → ADMIN から curl・ssh -p
6. vm-web1 の nginx を止める → 分析情報で異常 → curl が vm-web2 だけ → nginx を起動して戻す

### つまずきやすい点

- NSG を付けたサブネットでは、ロード バランサー経由の HTTP も NSG の規則が要る（送信元はクライアントの IP のまま届く）。プローブ（168.63.129.16）は既定の規則 AllowAzureLoadBalancerInBound で通る
- HTTP の正常性プローブは 200 だけが正常。nginx が止まる・404 などは異常
- 全部の VM が異常だと、Standard ロード バランサーは新しい接続を送らない（タイムアウト）
- 負荷分散は送信元・宛先の IP とポートなどの組（5 タプル）で決まるので、きっちり交互にはならない。何回か繰り返すと両方出る
- 送信の出口が複数あるときの優先：NAT ゲートウェイ ＞ VM の NIC のパブリック IP ＞ ロード バランサーの送信（SNAT）
- インバウンド NAT 規則は「規則を作る」と「NIC に関連付ける」の 2 つ（ポータルでは作るときにターゲットの VM を選ぶ）

### 考えてみよう

答えは「解答例」タブのお題 204 の最後にあります。

1. 正常性プローブを HTTP（パス /）にしたのはなぜですか。TCP 80 のプローブにすると、どんな故障を見逃しますか。
2. インバウンド NAT 規則で、vm-web1 は 50001、vm-web2 は 50002 と、フロントエンドのポートを分けたのはなぜですか。
3. 負荷分散規則のアウトバウンド SNAT を使わずに、送信の出口を NAT ゲートウェイにしたのはなぜですか。

### 変更課題

同じ利用者からのアクセスは、いつも同じ VM に届くようにしてください（ログインの情報を VM の中に持っている古いアプリを載せる想定）。

- 確かめ方：変更の前と後で、ADMIN から curl を 8 回繰り返し、どの VM が何回返ったかを数える（`sort | uniq -c`）
- 考えること：この設定で、社内の利用者はどう振り分けられますか（社内からの通信は R1 の NAT で同じ IP になります）

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_Azure.xlsx」の「お題 204」シートにあります。

## お題 205 ハブ＆スポークと Azure Firewall（ピアリング・UDR・ファイアウォール ポリシー）

アプリごとに VNet を分け（スポーク）、共通の出口とチェックを中央の VNet（ハブ）の Azure Firewall に集めます。スポークどうしの通信とインターネットへの通信は、すべてファイアウォールを通し、許可したものだけを通します。社内からの管理用 SSH は、ファイアウォールのパブリック IP の 50022 番を vm-spoke1 の 22 番に転送（DNAT）します。

### 機器と配線

テンプレートに、リソース グループ rg-odai205、ハブ vnet-hub（10.205.0.0/16、AzureFirewallSubnet 10.205.1.0/26）、スポーク vnet-spoke1（10.215.0.0/16、snet-app 10.215.1.0/24、vm-spoke1 10.215.1.4）・vnet-spoke2（10.225.0.0/16、snet-app 10.225.1.0/24、vm-spoke2 10.225.1.4）があります。VM にパブリック IP はなく、ピアリングもまだありません。

### 要件

1. ピアリング：vnet-hub ⇔ vnet-spoke1、vnet-hub ⇔ vnet-spoke2（どちら向きも、アクセスと転送されたトラフィックを許可）
2. ファイアウォール ポリシー fwp-odai205（Standard）と Azure Firewall fw-odai205（Standard、vnet-hub、パブリック IP pip-fw）
3. ポリシーの規則：DNAT dnat-ssh（198.51.100.2 から pip-fw:50022 → 10.215.1.4:22）、ネットワーク net-spoke（スポーク間の ICMP と TCP 22）、アプリケーション app-web（スポークから \*.ubuntu.com・ifconfig.me の HTTP/HTTPS）
4. ルート テーブル rt-spoke（ゲートウェイのルートを伝達しない）：0.0.0.0/0 → 仮想アプライアンス（ファイアウォールのプライベート IP）。両方のスポークの snet-app に関連付ける
5. vm-spoke1 から vm-spoke2 に ping、apt update、curl ifconfig.me（ファイアウォールの IP になる）、許可していない宛先（www.example.com）は 470 になることを確かめる
6. ADMIN から ssh -p 50022 azureuser@＜pip-fw＞ で vm-spoke1 に入れることを確かめる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| ピアリング | peer-hub-spoke1・peer-spoke1-hub、peer-hub-spoke2・peer-spoke2-hub（アクセス許可・転送されたトラフィックを許可） |
| ファイアウォール ポリシー | fwp-odai205、ポリシー レベル Standard |
| ファイアウォール | fw-odai205、SKU Standard、ポリシーで管理、vnet-hub（AzureFirewallSubnet）、パブリック IP pip-fw、プライベート IP 10.205.1.4 |
| 規則コレクション グループ | DefaultDnatRuleCollectionGroup 100・DefaultNetworkRuleCollectionGroup 200・DefaultApplicationRuleCollectionGroup 300 |
| DNAT 規則 | コレクション dnat-ssh（優先度 100）：ssh-spoke1、送信元 198.51.100.2、TCP、宛先 pip-fw の IP、ポート 50022 → 変換 10.215.1.4:22 |
| ネットワーク規則 | コレクション net-spoke（優先度 200、許可）：allow-spoke-icmp-ssh、送信元 10.215.0.0/16・10.225.0.0/16、宛先 10.215.0.0/16・10.225.0.0/16、TCP・ICMP、ポート 22 |
| アプリケーション規則 | コレクション app-web（優先度 300、許可）：allow-ubuntu、送信元 10.215.0.0/16・10.225.0.0/16、Http:80・Https:443、FQDN \*.ubuntu.com・ifconfig.me |
| ルート テーブル | rt-spoke、ゲートウェイのルートを伝達する：いいえ。default-to-fw：0.0.0.0/0 → 仮想アプライアンス 10.205.1.4。関連付け：vnet-spoke1/snet-app・vnet-spoke2/snet-app |

### 進める順番

1. vnet-hub → ピアリング → 追加（リモートの VNet の設定とローカルの設定を一度に作る）を 2 回
2. ファイアウォール ポリシー → ファイアウォール（ポリシー・vnet-hub・pip-fw を新規）→ 概要でプライベート IP を確かめる
3. ポリシーの DNAT 規則・ネットワーク規則・アプリケーション規則に規則コレクションを足す
4. ルート テーブル → ルート → サブネット（2 つ）
5. vm-spoke1 の実行コマンドで ping・apt・curl → ファイアウォールのログ（Network Watcher のファイアウォールのログ、またはファイアウォール → ログ）
6. ADMIN から ssh -p 50022

### つまずきやすい点

- ピアリングは推移しない：spoke1 と spoke2 は直接つながっていないので、ファイアウォール経由のルート（UDR）がないと届かない
- UDR 0.0.0.0/0 → 仮想アプライアンスを入れると、None の既定ルート（10.0.0.0/8 など）が消え、ピアリング先以外のプライベート アドレスもファイアウォールへ行く
- 戻りの通信も同じファイアウォールを通るようにする（両方のスポークに同じルート テーブル）。片方だけだと、行きは許可されても戻りが捨てられる
- ファイアウォールは既定で拒否。どれにも合わない HTTP は「470 Action: Deny. Reason: No rule matched」が返る
- アプリケーション規則で許可した通信は、送信元がファイアウォールの IP に変わる。ネットワーク規則でプライベート アドレスあては変わらない
- DNAT の宛先はファイアウォールのパブリック IP。転送された通信の送信元はファイアウォールのプライベート IP になる

### 考えてみよう

答えは「解答例」タブのお題 205 の最後にあります。

1. ルート テーブル rt-spoke を、spoke1 と spoke2 の両方の snet-app に関連付けたのはなぜですか。spoke1 だけに付けると、spoke1 から spoke2 への ping はどうなりますか。
2. rt-spoke で「ゲートウェイのルートを伝達する」を「いいえ」にしたのはなぜですか。ハブに VPN ゲートウェイを足したときを考えてください。
3. vm-spoke1 で curl ifconfig.me をすると、ファイアウォールのパブリック IP が返ります。一方、スポーク間の ping では、相手から見た送信元は vm-spoke1 のままです。この違いはどこから来ますか。

### 変更課題

vm-spoke1 に社内向けの Web（nginx、トップページは vm-spoke1）を立て、vm-spoke2 からだけ HTTP で見られるようにしてください。vm-spoke1 から vm-spoke2 への HTTP は、今までどおり止めたままにします。

- 確かめ方：規則を足す前に、vm-spoke2 から curl http://10.215.1.4/ がどう返るか → 規則を足したあと → 逆向き（vm-spoke1 から curl http://10.225.1.4/）は止まったまま
- ヒント：ファイアウォールは DNAT 規則 → ネットワーク規則 → アプリケーション規則の順に調べます。宛先が IP アドレスの通信を許可するのは、どちらの規則でしょうか

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_Azure.xlsx」の「お題 205」シートにあります。

## お題 206 VPN ゲートウェイで社内とつなぐ（IKEv2・BGP・ゲートウェイ転送）

社内（R1・ADMIN）と Azure を、インターネット越しの IPsec VPN でつなぎます。Azure 側は VPN ゲートウェイ（仮想ネットワーク ゲートウェイ）、社内側は R1（IOS）です。経路は BGP で交換します。ピアリングしたスポークの VNet も、ハブの VPN ゲートウェイを使って社内とつながるようにします（ゲートウェイ転送）。

### 機器と配線

テンプレートに、リソース グループ rg-odai206、vnet-odai206（10.206.0.0/16、snet-app 10.206.1.0/24、vm-app1 10.206.1.4）、vnet-odai206-spoke（10.216.0.0/16、snet-app 10.216.1.0/24、vm-spoke1 10.216.1.4）があります。ピアリングはまだありません。社内は R1（Gi0/0 198.51.100.2、Gi0/1 192.168.1.1、LAN の NAT）・ADMIN（192.168.1.10）。

### 要件

1. vnet-odai206 に GatewaySubnet（10.206.255.0/27）を作る
2. 仮想ネットワーク ゲートウェイ vgw-odai206：VPN、ルート ベース、VpnGw1AZ、Generation1、パブリック IP pip-vgw、アクティブ/アクティブ 無効、BGP 有効（ASN 65515）
3. ローカル ネットワーク ゲートウェイ lng-office：IP アドレス 198.51.100.2、アドレス空間なし、BGP（ASN 65010、BGP ピアの IP 192.168.255.1）
4. 接続 cn-office：サイト対サイト (IPsec)、vgw-odai206 ⇔ lng-office、IKEv2、共有キー MinatoVpnKey2026、BGP を有効にする
5. R1：IKEv2（プロポーザル・ポリシー・キーリング・プロファイル）、IPsec（トランスフォーム セット・プロファイル）、Tunnel1（IP 192.168.255.1/32、送信元 Gi0/0、宛先 pip-vgw、保護 IPsec）、Azure の BGP ピア 10.206.255.30 へのスタティック ルート、BGP 65010（ebgp-multihop・update-source Tunnel1、192.168.1.0/24 を広告）
6. ピアリング：vnet-odai206（ゲートウェイ転送を許可）⇔ vnet-odai206-spoke（リモート ゲートウェイを使用）
7. ADMIN から vm-app1・vm-spoke1 に ping と ssh が通ることを確かめる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| GatewaySubnet | 10.206.255.0/27（vnet-odai206） |
| 仮想ネットワーク ゲートウェイ | vgw-odai206、VPN・ルート ベース、VpnGw1AZ、Generation1、pip-vgw、BGP ASN 65515、BGP ピアの IP 10.206.255.30 |
| ローカル ネットワーク ゲートウェイ | lng-office、IP アドレス 198.51.100.2、アドレス空間なし、BGP ASN 65010・ピア 192.168.255.1 |
| 接続 | cn-office、サイト対サイト (IPsec)、IKEv2、共有キー MinatoVpnKey2026、BGP 有効、DPD 45 秒 |
| R1 IKEv2 | プロポーザル AZ-PROP（aes-cbc-256・sha256・group 14）、ポリシー AZ-POL、キーリング AZ-KR（peer AZURE、address＝pip-vgw、pre-shared-key）、プロファイル AZ-PROF（match identity remote address pip-vgw） |
| R1 IPsec | transform-set AZ-TS（esp-aes 256 esp-sha256-hmac、tunnel）、ipsec profile AZ-IPSEC |
| R1 Tunnel1 | ip address 192.168.255.1 255.255.255.255、tunnel source Gi0/0、tunnel destination pip-vgw、tunnel mode ipsec ipv4、tunnel protection ipsec profile AZ-IPSEC |
| R1 ルート・BGP | ip route 10.206.255.30 255.255.255.255 Tunnel1。router bgp 65010：neighbor 10.206.255.30 remote-as 65515・ebgp-multihop 255・update-source Tunnel1、network 192.168.1.0 mask 255.255.255.0 |
| ピアリング | peer-hub-spoke（vnet-odai206 側：転送を許可・ゲートウェイ転送を許可）、peer-spoke-hub（スポーク側：転送を許可・リモート ゲートウェイを使用） |

### 進める順番

1. vnet-odai206 → サブネット → ＋サブネット（目的 Virtual Network Gateway、10.206.255.0/27）
2. 仮想ネットワーク ゲートウェイを作る（本物の Azure では 30〜45 分。このシミュレーターでは数秒）→ 概要で BGP ピアの IP
3. ローカル ネットワーク ゲートウェイ（詳細タブで BGP）→ vgw-odai206 → 接続 → 追加
4. pip-vgw の IP を確かめ、R1 に設定（解答例・手順書の設定をそのまま）→ show crypto ikev2 sa・show ip bgp summary
5. vnet-odai206 → ピアリング → 追加（このVNet：ゲートウェイ転送、リモート：リモート ゲートウェイを使用）
6. 接続の状態・BGP ピア（学習したルート）・R1 の show ip route bgp → ADMIN から ping・ssh

### つまずきやすい点

- Azure の BGP の相手は GatewaySubnet の中の IP（/27 なら .30）。トンネルの中に直接の共通のサブネットはないので、R1 は ebgp-multihop と、相手の IP へのスタティック ルート（Tunnel1 へ）が要る
- R1 側の BGP の住所（192.168.255.1）は、ローカル ネットワーク ゲートウェイの BGP ピアの IP と同じにする。update-source をその IP を持つインターフェース（Tunnel1）にする
- 共有キーは両側で 1 文字でも違うと IKE が成立しない（接続が 接続済み にならない）
- R1 の NAT（overload）はインターネット向けだけ。VPN のトンネルの中の通信は変換されない
- スポークから社内へ：ハブ側の「ゲートウェイ転送を許可」とスポーク側の「リモート ゲートウェイを使用」の両方が要る。片方だけだと、R1 にスポークのルート（10.216.0.0/16）が来ない
- VPN ゲートウェイは非 AZ の VpnGw1 では作れない（VpnGw1AZ）

### 考えてみよう

答えは「解答例」タブのお題 206 の最後にあります。

1. ローカル ネットワーク ゲートウェイに、社内のアドレス（192.168.1.0/24）を書かなかったのはなぜですか。社内のアドレスは、どうやって Azure に伝わりますか。
2. R1 の Tunnel1 を 192.168.255.1/32 にして、Azure の BGP ピア 10.206.255.30 へのスタティック ルートを Tunnel1 に向けたのはなぜですか。ebgp-multihop が要るのはなぜですか。
3. スポークのピアリングで「リモート ゲートウェイを使用」にすると、スポークにはどんなルートが入り、社内には何が広告されますか。

### 変更課題

社内に新しいセグメント 192.168.2.0/24 ができました（ここでは R1 の Loopback2 192.168.2.1/24 で代わりにします）。Azure 側の設定は変えずに、vm-app1 と vm-spoke1 から 192.168.2.1 に ping が通るようにしてください。

- 確かめ方：変更の前に vm-app1 から ping（届かない）→ R1 を設定 → vgw-odai206 の学習したルートに 192.168.2.0/24 が出る → vm-app1・vm-spoke1 から ping
- 考えること：BGP を使わずに静的に設定していたら、Azure 側で何を変える必要がありましたか

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_Azure.xlsx」の「お題 206」シートにあります。

## お題 207 プライベート DNS とプライベート エンドポイント（ストレージを閉じる・社内からの名前解決）

社内の資料置き場として Azure のストレージ（BLOB）を使います。ストレージはインターネットからは使えないようにし（パブリック ネットワーク アクセス無効）、VNet の中のプライベート IP（プライベート エンドポイント）から使います。社内の ADMIN からも VPN 経由で使えるように、DNS Private Resolver の受信エンドポイントで名前解決します。VM の名前を自動で登録する社内用のプライベート DNS ゾーン minato.internal も作ります。

### 機器と配線

お題 206 の完成形（VPN・BGP・ピアリングまで）から始まります。ADMIN の DNS は 8.8.8.8。

### 要件

1. vnet-odai206 にサブネット snet-pe（10.206.2.0/24）と snet-dnsin（10.206.3.0/28、Microsoft.Network/dnsResolvers に委任）を作る
2. リソース グループ rg-odai207 に、ストレージ アカウント stminato207lab（Standard、LRS、StorageV2、BLOB の匿名アクセスなし、パブリック ネットワーク アクセス無効）を作る
3. プライベート エンドポイント pe-stminato207lab（blob、snet-pe）を作り、プライベート DNS ゾーン privatelink.blob.core.windows.net と統合する（vnet-odai206 にリンク）
4. プライベート DNS ゾーン minato.internal を作り、vnet-odai206 にリンクする（自動登録を有効）
5. DNS Private Resolver dnspr-odai207（vnet-odai206）と受信エンドポイント in-odai207（snet-dnsin、動的）を作る
6. ADMIN の DNS を受信エンドポイントの IP にする
7. ADMIN からコンテナー docs を作り、hello.txt をアップロードし、SAS（読み取り）付きの URL で取り出す

### パラメータシート

| 項目 | 値 |
| --- | --- |
| サブネット | snet-pe 10.206.2.0/24、snet-dnsin 10.206.3.0/28（委任 Microsoft.Network/dnsResolvers） |
| ストレージ アカウント | stminato207lab（rg-odai207）、Standard・LRS・StorageV2、BLOB の匿名アクセスを許可しない、パブリック ネットワーク アクセス 無効 |
| プライベート エンドポイント | pe-stminato207lab、NIC pe-stminato207lab-nic、対象サブリソース blob、snet-pe（10.206.2.4）、プライベート DNS ゾーン グループ default |
| プライベート DNS ゾーン | privatelink.blob.core.windows.net（リンク link-vnet-odai206、自動登録なし）、A stminato207lab → 10.206.2.4 |
| プライベート DNS ゾーン | minato.internal（リンク link-vnet-odai206-reg、自動登録あり）→ vm-app1 10.206.1.4 |
| DNS Private Resolver | dnspr-odai207（vnet-odai206）、受信エンドポイント in-odai207（snet-dnsin、10.206.3.4） |
| ADMIN の DNS | nmcli connection modify eth0 ipv4.dns 10.206.3.4 → nmcli connection up eth0 |
| コンテナー・BLOB | docs（プライベート）、hello.txt（中身「hello from on-prem」） |
| SAS | コンテナー docs、読み取り（r）、期限 2027-12-31 |

### 進める順番

1. vnet-odai206 → サブネット（snet-pe、snet-dnsin は委任を選ぶ）
2. ストレージ アカウント（ネットワーク タブ：パブリック アクセスを無効にし、プライベート アクセスを使用する）
3. ADMIN から az storage container list → AuthorizationFailure（インターネット経由なので届かない）を確かめる
4. プライベート エンドポイント（リソース：ストレージと blob、仮想ネットワーク：snet-pe、DNS：統合する）
5. vm-app1 の実行コマンドで nslookup → privatelink 経由で 10.206.2.4
6. プライベート DNS ゾーン minato.internal → 仮想ネットワーク リンク（自動登録）
7. DNS Private Resolver → 受信エンドポイント → ADMIN から nslookup ＜名前＞ 10.206.3.4
8. ADMIN の DNS を変える → az storage container create・blob upload・container generate-sas → curl

### つまずきやすい点

- プライベート エンドポイントを作っても、名前（stminato207lab.blob.core.windows.net）がプライベート IP にならなければ、パブリック側に行って拒否される。DNS が要（privatelink のゾーン・VNet のリンク・ゾーン グループ）
- プライベート DNS ゾーンは、リンクした VNet からしか見えない。社内からは見えないので、受信エンドポイントに問い合わせる（社内の DNS の転送先にする、ここでは ADMIN の DNS を直接）
- ADMIN の /etc/resolv.conf は NetworkManager が書く。nmcli で DNS を変えて接続を上げ直す
- ポータルのストレージのコンテナー画面は、ポータル（インターネット）からデータにアクセスするので、パブリック ネットワーク アクセスが無効だと見られない（データの操作は ADMIN の az storage …）
- 受信エンドポイントのサブネットは /28 以上で、ほかのリソースを置かない（委任）
- 自動登録のリンクは、VNet ごとに 1 つのゾーンだけ

### 考えてみよう

答えは「解答例」タブのお題 207 の最後にあります。

1. ストレージ アカウントの「パブリック ネットワーク アクセス」を無効にしたのはなぜですか。SAS（鍵）が漏れたときを考えてください。
2. privatelink.blob.core.windows.net のゾーンは、Azure のプライベート DNS ゾーンにあります。社内の ADMIN から引くのに、DNS Private Resolver の受信エンドポイントを使ったのはなぜですか。
3. プライベート エンドポイントを作っても、名前がパブリックの IP に解決されると、どうなりますか（お題 210-3 の障害を思い出してください）。

### 変更課題

vnet-odai206-spoke の vm-spoke1 からも、ストレージ（stminato207lab）にプライベート エンドポイント経由で届くようにしてください。新しいプライベート エンドポイントは作りません。

- 確かめ方：変更の前に、vm-spoke1 で nslookup stminato207lab.blob.core.windows.net と、SAS 付きの URL への curl → 変更のあとにもう一度
- ヒント：プライベート エンドポイントの IP（10.206.2.4）には、ピアリングで今も届きます。足りないのは何でしょうか

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_Azure.xlsx」の「お題 207」シートにあります。

## お題 208 障害対応 97 NSG・ロード バランサー・NAT ゲートウェイ

お題 204 を解答例どおりに仕上げた環境（lb-web で vm-web1・vm-web2 に振り分け、NAT ゲートウェイで送信、nsg-web で HTTP と事務所の SSH を許可）で起きた障害です。クラウドの通信の障害は「どこで捨てられているか」を、部品の順に確かめます。タイムアウト（応答がない）は途中で捨てられていて、拒否・403・470 などは相手まで届いて断られています。ポータルの Network Watcher（IP フローの確認・次ホップ）、ロード バランサーの分析情報、アクティビティ ログ（だれが何を変えたか）を使います。

### 208-1 ロード バランサーの IP に届かない

> 申告（Web 担当）：社内（ADMIN）からロード バランサー lb-web のパブリック IP（pip-lb）に curl するとタイムアウトする。ssh -p 50001 では vm-web1 に入れて、vm-web1 の中で curl -s localhost すると「vm-web1」が返る。作業記録：昨夜、不審なアクセスがあったので、ネットワーク セキュリティ グループに一時的な遮断の規則を入れた（いまはもう要らない）。その際、ほかの規則の優先度も入れ替えた。

ヒント：IP フローの確認（vm-web1、受信、TCP 80、リモート 198.51.100.2）はどの規則で決まる？ NSG の規則は名前ではなく優先度の数字の順。

### 208-2 Web だけ全部つながらない

> 申告（Web 担当）：社内からロード バランサー lb-web のパブリック IP に curl するとタイムアウトする（どちらの VM にも振り分けられない）。ssh -p 50001・50002 ではどちらの VM にも入れて、nginx は動いている（systemctl status nginx は active）。作業記録：昨日、正常性プローブの設定を見直した。

ヒント：インバウンド NAT 規則（SSH）は正常性プローブと関係なく転送される。HTTP の負荷分散規則は？ プローブはどのポートに何を送っている？ VM の中でそのポートに curl すると？

### 208-3 VM から apt update ができない

> 申告（Web 担当）：vm-web1 で apt update が失敗する（Could not connect to azure.archive.ubuntu.com:80 … connection timed out）。ロード バランサー経由の Web はふつうに見える。作業記録：先週、コスト見直しのため NAT ゲートウェイの設定を変えた。

ヒント：snet-web はプライベート サブネット。インターネットへの出口（NAT ゲートウェイ・パブリック IP・ロード バランサーの送信規則）は何が残っている？ 負荷分散規則のアウトバウンド SNAT は？

### 直したあとの確認

申告ごとの確認（3 件）は「試験項目一覧\_Azure.xlsx」の「お題 208」シートにあります。

## お題 209 障害対応 98 ルート・ピアリング・Azure Firewall

お題 205 を解答例どおりに仕上げた環境（スポーク間とインターネットへの通信は rt-spoke で fw-odai205 を通り、ポリシーで許可したものだけ通る）で起きた障害です。ファイアウォールを通す構成では「行きと戻りの両方が同じファイアウォールを通るか」「ルートのネクスト ホップがファイアウォールのプライベート IP か」「規則に合うか（ログ）」を確かめます。

### 209-1 スポーク間の ping が通らない

> 申告（アプリ担当）：vm-spoke1 から vm-spoke2（10.225.1.4）に ping が通らない（以前は通った）。ファイアウォールのログ（AZFWNetworkRule）には vm-spoke1 → vm-spoke2 の ICMP が許可（Allow）で出ている。作業記録：vnet-spoke2 のサブネットの設定を見直した。

ヒント：行きはファイアウォールで許可されて vm-spoke2 に届いている。vm-spoke2 から 10.215.1.4 への戻りは、どのルートで送られる？（vm-spoke2 の有効なルート）

### 209-2 スポークから外にも隣にも出られない

> 申告（アプリ担当）：両方のスポークの VM で apt update が失敗し、VM 同士の ping も通らなくなった。ファイアウォールのログには、そのころから何も出ていない。作業記録：昨日、ルート テーブル rt-spoke のルートを入れ直した。

ヒント：ログに何も出ない＝ファイアウォールまで届いていない。次ホップ（vm-spoke1 → 8.8.8.8）は何を指している？ ファイアウォールのプライベート IP は？

### 209-3 vm-spoke2 だけ apt が 470

> 申告（アプリ担当）：vm-spoke2 で apt update すると「470  status code 470」で失敗する（vm-spoke1 はできる）。作業記録：先週、ファイアウォール ポリシーのアプリケーション規則を整理した。

ヒント：470 はファイアウォールが返している（届いているが拒否）。vm-spoke2 から curl -s http://azure.archive.ubuntu.com/ の本文と、ファイアウォールのログ（AZFWApplicationRule）。アプリケーション規則の送信元は？

### 直したあとの確認

申告ごとの確認（3 件）は「試験項目一覧\_Azure.xlsx」の「お題 209」シートにあります。

## お題 210 障害対応 99 VPN・ゲートウェイ転送・プライベート DNS

お題 206・207 を解答例どおりに仕上げた環境（R1 ⇔ vgw-odai206 の IPsec と BGP、スポークはゲートウェイ転送、ストレージはプライベート エンドポイントだけ、ADMIN の DNS は受信エンドポイント 10.206.3.4）で起きた障害です。VPN は「IKE と IPsec（トンネル）→ BGP（経路）→ ルート（両側）」の順に、名前を使う通信は「名前解決の答え（nslookup）」から確かめます。

### 210-1 社内から Azure に届かない

> 申告（社内の利用者）：社内（ADMIN）から vm-app1（10.206.1.4）に ping が通らない。ポータルで接続 cn-office の状態を見ると「接続済み」ではない。R1 の設定は変えていない。作業記録：昨日、セキュリティ点検で接続の共有キーを変えた。

ヒント：R1 の show crypto ikev2 sa は？ 共有キーは両側で同じでなければならない。R1 の設定（変えていない）と Azure の接続の共有キーを比べる。

### 210-2 社内からスポークにだけ届かない

> 申告（社内の利用者）：社内（ADMIN）から vm-spoke1（10.216.1.4）にだけ ping が通らない（vm-app1 10.206.1.4 には通る）。作業記録：昨日、スポーク側のピアリングを作り直した。

ヒント：R1 は 10.216.0.0/16 を BGP で受け取っている？ VPN ゲートウェイがスポークの経路を広告するのは、どんなピアリングのとき？ vm-spoke1 の有効なルートに 192.168.1.0/24 はある？

### 210-3 ストレージに AuthorizationFailure

> 申告（社内の利用者）：社内の ADMIN で az storage blob list --account-name stminato207lab -c docs --auth-mode key を実行すると「This request is not authorized to perform this operation.（AuthorizationFailure）」になる。先週はできた。VPN（接続 cn-office）は接続済み。作業記録：昨日、使っていないプライベート DNS ゾーンのリンクを整理した。

ヒント：AuthorizationFailure は、パブリックのエンドポイントに届いて断られている（パブリック ネットワーク アクセス無効）。名前はプライベート IP になっている？ 受信エンドポイントが答えるのは、vnet-odai206 から見えるゾーンだけ。

### 直したあとの確認

申告ごとの確認（3 件）は「試験項目一覧\_Azure.xlsx」の「お題 210」シートにあります。
