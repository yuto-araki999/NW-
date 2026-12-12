<!--SEC 203-->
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
| vm-web1 | Ubuntu Server 24.04 LTS、Standard_B1s、snet-web（10.203.1.4）、パブリック IP pip-vm-web1（Standard、静的）、NIC の NSG なし |
| vm-db1 | Ubuntu Server 24.04 LTS、Standard_B1s、snet-db（10.203.2.4）、パブリック IP なし、NIC の NSG なし |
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

### 確認項目

- [ ] サブネット一覧に snet-web 10.203.1.0/24・snet-db 10.203.2.0/24、既定の送信アクセスが無効（False）
- [ ] ADMIN：curl http://＜pip-vm-web1＞/ が vm-web1、ssh azureuser@＜pip-vm-web1＞ で入れる
- [ ] vm-web1 → vm-db1：ssh は入れる、ping は通らない。nslookup vm-db1 が 10.203.2.4
- [ ] vm-db1 で apt update がタイムアウトする（プライベート サブネット）
- [ ] Bastion（Developer）から vm-db1 のターミナルが開く（azureuser@vm-db1）
- [ ] IP フローの確認：vm-db1 受信 TCP 22、リモート 10.203.1.4 → 許可（Allow-SSH-Web）、リモート 198.51.100.2 → 拒否（DenyAllInBound）。次ホップ：vm-db1 → 8.8.8.8 がインターネット（システム ルート）

### セキュリティ試験

- [ ] インターネット（社内以外）から vm-web1 の 22 番に届かない：IP フローの確認で リモート 203.0.113.10 → 拒否
- [ ] vm-db1 にパブリック IP がない（VM の概要のパブリック IP アドレスが「–」）

<!--SEC 204-->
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

### 確認項目

- [ ] vm-web1 の実行コマンド：curl -s ifconfig.me が pip-natgw の IP
- [ ] ADMIN：curl http://＜pip-lb＞/ を繰り返すと vm-web1 と vm-web2 の両方が返る
- [ ] ssh -p 50001 azureuser@＜pip-lb＞ で vm-web1、-p 50002 で vm-web2 に入れる
- [ ] lb-web の分析情報（バックエンドの正常性）で 2 台とも正常
- [ ] vm-web1 の nginx を止めると、分析情報で vm-web1 が異常になり、curl は vm-web2 だけ。起動すると戻る

### セキュリティ試験

- [ ] VM にパブリック IP がない（VM の一覧のパブリック IP が「–」）
- [ ] 事務所以外からの SSH は届かない：IP フローの確認で vm-web1 受信 TCP 22、リモート 203.0.113.10 → 拒否

<!--SEC 205-->
## お題 205 ハブ＆スポークと Azure Firewall（ピアリング・UDR・ファイアウォール ポリシー）

アプリごとに VNet を分け（スポーク）、共通の出口とチェックを中央の VNet（ハブ）の Azure Firewall に集めます。スポークどうしの通信とインターネットへの通信は、すべてファイアウォールを通し、許可したものだけを通します。社内からの管理用 SSH は、ファイアウォールのパブリック IP の 50022 番を vm-spoke1 の 22 番に転送（DNAT）します。

### 機器と配線

テンプレートに、リソース グループ rg-odai205、ハブ vnet-hub（10.205.0.0/16、AzureFirewallSubnet 10.205.1.0/26）、スポーク vnet-spoke1（10.215.0.0/16、snet-app 10.215.1.0/24、vm-spoke1 10.215.1.4）・vnet-spoke2（10.225.0.0/16、snet-app 10.225.1.0/24、vm-spoke2 10.225.1.4）があります。VM にパブリック IP はなく、ピアリングもまだありません。

### 要件

1. ピアリング：vnet-hub ⇔ vnet-spoke1、vnet-hub ⇔ vnet-spoke2（どちら向きも、アクセスと転送されたトラフィックを許可）
2. ファイアウォール ポリシー fwp-odai205（Standard）と Azure Firewall fw-odai205（Standard、vnet-hub、パブリック IP pip-fw）
3. ポリシーの規則：DNAT dnat-ssh（198.51.100.2 から pip-fw:50022 → 10.215.1.4:22）、ネットワーク net-spoke（スポーク間の ICMP と TCP 22）、アプリケーション app-web（スポークから *.ubuntu.com・ifconfig.me の HTTP/HTTPS）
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
| アプリケーション規則 | コレクション app-web（優先度 300、許可）：allow-ubuntu、送信元 10.215.0.0/16・10.225.0.0/16、Http:80・Https:443、FQDN *.ubuntu.com・ifconfig.me |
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

### 確認項目

- [ ] vnet-hub のピアリング 2 つが 接続済み
- [ ] vm-spoke1 の有効なルート：0.0.0.0/0 インターネット が無効、ユーザー 0.0.0.0/0 → 仮想アプライアンス 10.205.1.4
- [ ] vm-spoke1 → vm-spoke2（10.225.1.4）の ping が通り、ファイアウォールのログに AZFWNetworkRule の Allow（net-spoke）
- [ ] vm-spoke1：curl -s ifconfig.me が pip-fw の IP、apt update が成功、curl http://www.example.com/ が 470
- [ ] ADMIN：ssh -p 50022 azureuser@＜pip-fw＞ で vm-spoke1 に入れる（ログに AZFWNatRule の DNAT）

### セキュリティ試験

- [ ] 許可していない FQDN（www.example.com）は 470、ログに AZFWApplicationRule の Deny（No rule matched）
- [ ] 社内以外の送信元からの 50022 は転送されない（DNAT の送信元が 198.51.100.2 だけ）

<!--SEC 206-->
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

### 確認項目

- [ ] vgw-odai206 のプロビジョニング状態が成功、BGP ピアの IP 10.206.255.30
- [ ] 接続 cn-office の状態が 接続済み
- [ ] R1：show crypto ikev2 sa が READY、show ip bgp summary で 10.206.255.30 の State/PfxRcd が数字（受信したプレフィックス）
- [ ] vgw-odai206 の BGP ピア：192.168.255.1 が接続済み、学習したルートに 192.168.1.0/24（EBgp）
- [ ] R1：show ip route bgp に 10.206.0.0/16 と 10.216.0.0/16（via 10.206.255.30）
- [ ] ADMIN：ping・ssh 10.206.1.4（vm-app1）と 10.216.1.4（vm-spoke1）

### セキュリティ試験

- [ ] 共有キーを片側だけ変えると接続が 未接続 になり、ADMIN から VM に届かない（戻すと復旧）
- [ ] VM にパブリック IP がない（社内からは VPN 経由だけ）

<!--SEC 207-->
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

### 確認項目

- [ ] プライベート エンドポイントの接続の状態が承認済み、privatelink のゾーンに A stminato207lab 10.206.2.4
- [ ] vm-app1：nslookup stminato207lab.blob.core.windows.net が canonical name …privatelink… → 10.206.2.4、nslookup vm-app1.minato.internal が 10.206.1.4
- [ ] ADMIN：nslookup ＜ストレージ＞ 10.206.3.4 が 10.206.2.4
- [ ] ADMIN（DNS 変更後）：コンテナー docs の作成・hello.txt のアップロード・一覧（hello.txt BlockBlob）
- [ ] ADMIN：SAS 付きの URL で curl すると「hello from on-prem」、SAS なしは PublicAccessNotPermitted

### セキュリティ試験

- [ ] インターネット経由（ADMIN の DNS が 8.8.8.8 のまま）では AuthorizationFailure（パブリック ネットワーク アクセス無効）
- [ ] SAS なしの匿名アクセスは拒否（PublicAccessNotPermitted）
