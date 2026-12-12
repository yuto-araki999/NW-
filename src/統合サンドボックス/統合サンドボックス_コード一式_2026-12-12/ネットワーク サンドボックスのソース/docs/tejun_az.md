「お題集（Azure 編）」のお題 203〜207 を、Azure ポータル（シミュレーター）で進める手順です。パラシ（パラメータシート）のどのシートの値を、ポータルのどの画面に入れるかを、作る順に並べています。az コマンドの手順は「解答例」タブにあります。障害対応（お題 208〜210）の原因と直し方も、解答例の表にあります。社内のルーター R1 は GUI がないので、お題 206 だけ R1 のコンソールで設定します。

### ポータルの使い方

- 開き方：サンドボックスのヘッダーの「Azure」ボタン（Azure のノードを選んで「Azure ポータルで開く」でも可）。taro@minato.onmicrosoft.com でサインイン済みです
- 画面の場所は「サービス ›「ボタン」」で書きます。たとえば「仮想ネットワーク ›「＋ 作成」」は、左のメニュー（スマートフォンは左上の ☰）の「仮想ネットワーク」で、上の「＋ 作成」を押す、という意味です。どこにいても、左上の「Azure ポータル」かパンくずの「ホーム」で最初の画面に戻れます
- 作成は「基本」「ネットワーク」…のタブを順に入れ、「確認および作成」で検証 →「作成」→「デプロイが完了しました」→「リソースに移動」
- リソースの画面では、左のメニュー（概要・設定の各項目）でブレードを切り替えます。規則・サブネット・ルートなどの追加と編集は、右に開くパネルで入れて「保存」（追加）します。一覧の名前を押すと編集・削除のパネルが開きます
- リソース グループは、作成の画面の「リソース グループ」で「＋ 新規作成」を選ぶと、その場で作れます
- VM の中のコマンドは、VM ›「実行コマンド」（root で実行、結果が下に出る）か、VM ›「接続」› Bastion でターミナル（azureuser）。ターミナルはキャンバスの VM をダブルクリックしても、ポータルの「接続」が開きます
- 確かめるとき：Network Watcher（IP フローの確認・次ホップ・有効なセキュリティ規則・ファイアウォールのログ）、VM ›「ネットワーク設定」›「有効なセキュリティ規則」「有効なルート」、各リソースの「アクティビティ ログ」、右上の 🔔（通知）
- ポータルで作っても ADMIN の az コマンドで作っても、同じサブスクリプションの同じリソースです。途中で az コマンドに替えても構いません
- パラシの左端の「区分」は、テンプレートを開いた直後と比べて 新規・変更・削除・既存 のどれかです

| お題 | パラシ（フォルダ） | おもに使う画面 |
| --- | --- | --- |
| 203 | お題203\_Azureの仮想ネットワーク・NSG・VM | リソース グループ・仮想ネットワーク・ネットワーク セキュリティ グループ・仮想マシン・Bastion・Network Watcher |
| 204 | お題204\_AzureLoadBalancerとNATゲートウェイ | NAT ゲートウェイ・仮想マシン（実行コマンド）・ロード バランサー・ネットワーク セキュリティ グループ |
| 205 | お題205\_ハブ＆スポークとAzureFirewall | 仮想ネットワーク（ピアリング）・ファイアウォール ポリシー・ファイアウォール・ルート テーブル |
| 206 | お題206\_VPNゲートウェイで社内とつなぐ | 仮想ネットワーク（サブネット・ピアリング）・仮想ネットワーク ゲートウェイ・ローカル ネットワーク ゲートウェイ・接続、R1 のコンソール |
| 207 | お題207\_プライベートDNSとプライベートエンドポイント | 仮想ネットワーク（サブネット）・ストレージ アカウント・プライベート エンドポイント・プライベート DNS ゾーン・DNS Private Resolver、ADMIN のコンソール |

## お題 203 Azure の仮想ネットワーク・NSG・VM

対象のパラシ：「お題203\_Azureの仮想ネットワーク・NSG・VM\_Azure」（可変\_リソースグループ・可変\_VNet・可変\_サブネット・可変\_NSG・可変\_NSGの関連付け・可変\_パブリックIP・可変\_VM・可変\_Bastion）。Azure は空です。ネットワーク → NSG → VM → Bastion の順に作ります。

### 作業の順番

1. **リソース グループ**（可変\_リソースグループ）
   - リソース グループ ›「＋ 作成」：リソース グループ rg-odai203、リージョン (アジア太平洋) 東日本 →「確認および作成」→「作成」
2. **仮想ネットワークとサブネット**（可変\_VNet・可変\_サブネット）
   - 仮想ネットワーク ›「＋ 作成」：基本タブ：リソース グループ rg-odai203、仮想ネットワーク名 vnet-odai203
   - IP アドレス タブ：IPv4 アドレス空間 10.203.0.0/16。サブネットの行を snet-web・10.203.1.0/24 に書きかえ、「＋ サブネットの追加」で snet-db・10.203.2.0/24。どちらも「プライベート サブネット」は有効のまま
   - 「確認および作成」→「作成」
   - 確認：vnet-odai203 › サブネット に 2 つ、プライベート サブネット「はい」
   - ポイント：VM のアドレスは各サブネットの .4 から（.0〜.3 と最後は Azure が使う）
3. **NSG nsg-web と nsg-db**（可変\_NSG）
   - ネットワーク セキュリティ グループ ›「＋ 作成」：rg-odai203、名前 nsg-web →「作成」。同じように nsg-db
   - nsg-web › 受信セキュリティ規則 ›「＋ 追加」：ソース Service Tag、ソース サービス タグ Internet、サービス HTTP、アクション 許可、優先度 100、名前 Allow-HTTP →「保存」
   - もう一度「＋ 追加」：ソース IP Addresses、ソース IP アドレス 198.51.100.2、サービス SSH、許可、優先度 110、名前 Allow-SSH-Office
   - nsg-db › 受信セキュリティ規則 ›「＋ 追加」：ソース IP Addresses 10.203.1.0/24、サービス SSH、許可、優先度 100、Allow-SSH-Web
   - もう一度「＋ 追加」：ソース IP Addresses 10.203.1.0/24、サービス Custom、宛先ポート範囲 *、プロトコル Any、アクション 拒否、優先度 110、Deny-Web-Other
   - 確認：受信セキュリティ規則の一覧で、自分の規則の下に既定の規則（AllowVnetInBound 65000・AllowAzureLoadBalancerInBound 65001・DenyAllInBound 65500）
4. **NSG をサブネットに関連付ける**（可変\_NSGの関連付け）
   - nsg-web › サブネット ›「＋ 関連付け」：仮想ネットワーク vnet-odai203、サブネット snet-web →「OK」。nsg-db も同じように snet-db
   - （別の方法：vnet-odai203 › サブネット › snet-web を押して、ネットワーク セキュリティ グループを選んで保存）
5. **VM vm-web1・vm-db1**（可変\_VM・可変\_パブリックIP）
   - 仮想マシン ›「＋ 作成」：基本タブ：rg-odai203、仮想マシン名 vm-web1、可用性オプション「インフラストラクチャ冗長は必要ありません」、イメージ Ubuntu Server 24.04 LTS、サイズ Standard\_B1s、認証の種類 パスワード、ユーザー名 azureuser、パスワード Minato#Azure2026（確認も）、パブリック受信ポート なし
   - ネットワーク タブ：仮想ネットワーク vnet-odai203、サブネット snet-web、パブリック IP (新規)・名前 pip-vm-web1、NIC ネットワーク セキュリティ グループ なし →「確認および作成」→「作成」
   - vm-db1 も同じように：サブネット snet-db、パブリック IP なし、NIC ネットワーク セキュリティ グループ なし
   - 確認：仮想マシンの一覧で 2 台とも 実行中、vm-web1 にパブリック IP、プライベート IP 10.203.1.4・10.203.2.4
   - ポイント：NIC にも NSG を付けると、サブネットの NSG と両方で許可されないと通らない。このお題はサブネットの NSG だけ
6. **vm-web1 に nginx**
   - vm-web1 › 実行コマンド：スクリプト「apt-get update; apt-get install -y nginx; hostname > /var/www/html/index.html」→「実行」（Enable succeeded と出力）
   - ADMIN：curl http://＜pip-vm-web1 の IP＞/ が vm-web1、ssh azureuser@＜IP＞（yes・パスワード）→ hostname → exit
   - vm-web1 の実行コマンドで ping -c 2 vm-db1（通らない）・nslookup vm-db1（10.203.2.4）、vm-db1 の実行コマンドで apt-get update（タイムアウト）
7. **Bastion で vm-db1 に入る**（可変\_Bastion）
   - vm-db1 › 接続 ›「Bastion をデプロイする（Developer）」→ 通知で vnet-odai203-bastion のデプロイ
   - 認証の種類 VM パスワード、ユーザー名 azureuser、VM パスワード →「接続」→ ターミナル（azureuser@vm-db1）が開く。ssh・hostname などを試す
8. **Network Watcher で確かめる**
   - Network Watcher › IP フローの確認：仮想マシン vm-db1、TCP、受信、ローカル ポート 22、リモート IP 10.203.1.4・リモート ポート 60000 →「確認」：許可（securityRules/Allow-SSH-Web）。リモート IP 198.51.100.2 → 拒否（defaultSecurityRules/DenyAllInBound）
   - Network Watcher › 次ホップ：vm-db1、宛先 8.8.8.8 → インターネット（System Route）。ルートはあるが、プライベート サブネットなので実際には出られない
   - vm-db1 › ネットワーク設定 ›「有効なセキュリティ規則」で、サブネットの NSG の規則の並び

## お題 204 Azure Load Balancer と NAT ゲートウェイ

対象のパラシ：「お題204\_AzureLoadBalancerとNATゲートウェイ\_Azure」（可変\_NATゲートウェイ・可変\_パブリックIP・可変\_ロードバランサー・可変\_NSG・可変\_サブネット）。VNet・NSG（規則なし）・VM 2 台はテンプレートにあります。

### 作業の順番

1. **出口がないことを確かめる**
   - vm-web1 › 実行コマンド：apt-get update → 「Could not connect to azure.archive.ubuntu.com:80 … connection timed out」
2. **NAT ゲートウェイ**（可変\_NATゲートウェイ）
   - NAT ゲートウェイ ›「＋ 作成」：基本タブ：rg-odai204、NAT ゲートウェイ名 natgw-odai204、TCP アイドル タイムアウト 4
   - 送信 IP タブ：新しいパブリック IP アドレスを作成 pip-natgw
   - ネットワーク タブ：仮想ネットワーク vnet-odai204、サブネット snet-web にチェック →「確認および作成」→「作成」
   - 確認：vm-web1 › 実行コマンド：curl -s ifconfig.me が pip-natgw の IP（pip-natgw の概要の IP アドレス）
3. **nginx**
   - vm-web1 と vm-web2 の実行コマンド：apt-get install -y nginx; hostname > /var/www/html/index.html; systemctl is-active nginx → active
4. **ロード バランサー**（可変\_ロードバランサー）
   - ロード バランサー ›「＋ 作成」：基本タブ：rg-odai204、名前 lb-web、SKU Standard、種類 パブリック、レベル 地域
   - フロントエンド IP 構成タブ：名前 fe-web、パブリック IP アドレス「(新規) 下の名前で作成」、新しいパブリック IP の名前 pip-lb
   - バックエンド プール タブ：名前 bepool-web →「確認および作成」→「作成」
   - lb-web › バックエンド プール › bepool-web の「編集」：IP 構成で vm-web1 と vm-web2 にチェック →「保存」
   - lb-web › 正常性プローブ ›「＋ 追加」：名前 hp-http、プロトコル HTTP、ポート 80、パス /、間隔 5 →「保存」
   - lb-web › 負荷分散規則 ›「＋ 追加」：名前 rule-http、フロントエンド fe-web、バックエンド プール bepool-web、プロトコル TCP、ポート 80、バックエンド ポート 80、正常性プローブ hp-http、TCP リセットを有効にします にチェック、アウトバウンド SNAT「（推奨）アウトバウンド規則を使用…」→「保存」
   - lb-web › インバウンド NAT 規則 ›「＋ 追加」：名前 nat-ssh-web1、ターゲット仮想マシン vm-web1、フロントエンド fe-web、フロントエンド ポート 50001、サービス タグ SSH →「保存」。同じように nat-ssh-web2（vm-web2、50002）
   - ポイント：アウトバウンド SNAT を使わない（送信は NAT ゲートウェイ）。インバウンド NAT 規則は正常性プローブと関係なく 1 台へ転送する
5. **NSG**（可変\_NSG）
   - nsg-web › 受信セキュリティ規則 ›「＋ 追加」：Service Tag Internet・サービス HTTP・優先度 100・Allow-HTTP、IP Addresses 198.51.100.2・サービス SSH・優先度 110・Allow-SSH-Office
6. **確かめる**
   - ADMIN：for i in 1 2 3 4 5 6; do curl -s http://＜pip-lb の IP＞/; done → vm-web1 と vm-web2 が混ざる
   - ADMIN：ssh -p 50001 azureuser@＜pip-lb の IP＞ → hostname が vm-web1 → exit。-p 50002 は vm-web2
   - lb-web › 分析情報（バックエンドの正常性）：2 台とも 正常
   - vm-web1 › 実行コマンド：systemctl stop nginx → 分析情報で vm-web1 が 異常 → ADMIN の curl が vm-web2 だけ → systemctl start nginx で戻す

## お題 205 ハブ＆スポークと Azure Firewall

対象のパラシ：「お題205\_ハブ＆スポークとAzureFirewall\_Azure」（可変\_ピアリング・可変\_ファイアウォール・可変\_パブリックIP・可変\_ルートテーブル・可変\_サブネット）。VNet 3 つ・VM 2 台はテンプレートにあります。

### 作業の順番

1. **ピアリング**（可変\_ピアリング）
   - 仮想ネットワーク › vnet-hub › ピアリング ›「＋ 追加」：リモート側のピアリング リンク名 peer-spoke1-hub、仮想ネットワーク vnet-spoke1、リモートの設定は「アクセス」「転送されたトラフィック」にチェック。ローカル側のピアリング リンク名 peer-hub-spoke1、「アクセス」「転送されたトラフィック」にチェック →「追加」
   - 同じように spoke2（peer-spoke2-hub・peer-hub-spoke2）
   - 確認：vnet-hub › ピアリング に 2 つ、ピアリングの状態 接続済み
2. **ファイアウォール ポリシーとファイアウォール**（可変\_ファイアウォール・可変\_パブリックIP）
   - ファイアウォール ポリシー ›「＋ 作成」：rg-odai205、名前 fwp-odai205、ポリシー レベル Standard →「作成」
   - ファイアウォール ›「＋ 作成」：rg-odai205、名前 fw-odai205、ファイアウォール SKU Standard、ファイアウォール管理「ファイアウォール ポリシーを使用して…」、ファイアウォール ポリシー fwp-odai205、仮想ネットワーク vnet-hub、パブリック IP アドレス「＋ 新規追加」・名前 pip-fw →「作成」
   - 確認：fw-odai205 の概要のプライベート IP 10.205.1.4、パブリック IP（pip-fw の IP、DNAT で使う）
3. **規則**（可変\_ファイアウォール）
   - fwp-odai205 › DNAT 規則 ›「＋ 規則コレクションの追加」：名前 dnat-ssh、優先度 100、規則コレクション グループ DefaultDnatRuleCollectionGroup。規則：名前 ssh-spoke1、送信元 198.51.100.2、プロトコル TCP、宛先ポート 50022、宛先（FW のパブリック IP）、変換されたアドレス 10.215.1.4、変換されたポート 22 →「保存」
   - fwp-odai205 › ネットワーク規則 ›「＋ 規則コレクションの追加」：名前 net-spoke、優先度 200、アクション 許可、グループ DefaultNetworkRuleCollectionGroup。規則：allow-spoke-icmp-ssh、送信元 10.215.0.0/16,10.225.0.0/16、プロトコル TCP,ICMP、宛先ポート 22、宛先 10.215.0.0/16,10.225.0.0/16
   - fwp-odai205 › アプリケーション規則 ›「＋ 規則コレクションの追加」：名前 app-web、優先度 300、許可、グループ DefaultApplicationRuleCollectionGroup。規則：allow-ubuntu、送信元 10.215.0.0/16,10.225.0.0/16、プロトコル Http:80,Https:443、宛先 *.ubuntu.com,ifconfig.me
   - 確認：fwp-odai205 › 規則コレクション グループ に 3 つ（100・200・300）
4. **ルート テーブル**（可変\_ルートテーブル・可変\_サブネット）
   - ルート テーブル ›「＋ 作成」：rg-odai205、名前 rt-spoke、ゲートウェイのルートを伝達する いいえ →「作成」
   - rt-spoke › ルート ›「＋ 追加」：ルート名 default-to-fw、宛先 IP アドレス/CIDR 範囲 0.0.0.0/0、ネクスト ホップの種類 仮想アプライアンス、ネクスト ホップ アドレス 10.205.1.4 →「保存」
   - rt-spoke › サブネット ›「＋ 関連付け」：vnet-spoke1・snet-app → OK、vnet-spoke2・snet-app → OK
   - 確認：vm-spoke1 › ネットワーク設定 ›「有効なルート」：0.0.0.0/0 インターネット が 無効、ユーザー 0.0.0.0/0 仮想アプライアンス 10.205.1.4
5. **確かめる**
   - vm-spoke1 › 実行コマンド：ping -c 2 10.225.1.4（通る）、curl -s ifconfig.me（pip-fw の IP）、apt-get update（成功）、curl -s -o /dev/null -w "%{http_code}\n" http://www.example.com/（470）
   - Network Watcher › ファイアウォールのログ（または fw-odai205 › ログ）：AZFWNetworkRule Allow（net-spoke）、AZFWApplicationRule Allow（app-web）と Deny（No rule matched）
   - ADMIN：ssh -p 50022 azureuser@＜pip-fw の IP＞ → vm-spoke1 に入れる（ログに AZFWNatRule DNAT）

## お題 206 VPN ゲートウェイで社内とつなぐ

対象のパラシ：「お題206\_VPNゲートウェイで社内とつなぐ\_Azure」（可変\_サブネット・可変\_VPN・可変\_パブリックIP・可変\_ピアリング・可変\_社内の機器）。VNet 2 つ・VM 2 台はテンプレートにあります。Azure 側 → R1 → ピアリングの順です。

### 作業の順番

1. **GatewaySubnet**（可変\_サブネット）
   - vnet-odai206 › サブネット ›「＋ サブネット」：サブネットの目的 Virtual Network Gateway（名前は GatewaySubnet になる）、IPv4 アドレス範囲 10.206.255.0/27 →「保存」
2. **仮想ネットワーク ゲートウェイ**（可変\_VPN・可変\_パブリックIP）
   - 仮想ネットワーク ゲートウェイ ›「＋ 作成」：名前 vgw-odai206、ゲートウェイの種類 VPN、SKU VpnGw1AZ、世代 Generation1、仮想ネットワーク vnet-odai206（リソース グループは rg-odai206 になる）、パブリック IP アドレス 新規作成・名前 pip-vgw、アクティブ/アクティブ 無効、BGP を構成する 有効、ASN 65515 →「作成」
   - vgw-odai206 の概要：プロビジョニング状態が 更新中 → 成功（本物の Azure では 30〜45 分）、BGP ピアの IP アドレス 10.206.255.30、パブリック IP アドレス（R1 の設定で使う）
3. **ローカル ネットワーク ゲートウェイ**（可変\_VPN）
   - ローカル ネットワーク ゲートウェイ ›「＋ 作成」：rg-odai206、名前 lng-office、エンドポイント IP アドレス、IP アドレス 198.51.100.2、アドレス空間は空
   - 詳細タブ：BGP 設定を構成する はい、ASN 65010、BGP ピアの IP アドレス 192.168.255.1 →「作成」
4. **接続**（可変\_VPN）
   - vgw-odai206 › 接続 ›「＋ 追加」：名前 cn-office、接続の種類 サイト対サイト (IPsec)、ローカル ネットワーク ゲートウェイ lng-office、共有キー MinatoVpnKey2026、IKE プロトコル IKEv2、BGP を有効にする にチェック →「OK」
   - この時点では 未接続（R1 がまだ）
5. **R1 の設定**（可変\_社内の機器）
   - R1 のコンソール：解答例・パラシの running-config（追加）の行を、＜pip-vgw の IP＞を自分の IP にして入れる（enable → configure terminal → … → end → write memory）
   - 確認：show crypto ikev2 sa（READY）、show ip bgp summary（10.206.255.30 の State/PfxRcd が 1）、show ip route bgp（B 10.206.0.0/16）
   - ポータル：cn-office の概要で 状態 接続済み、vgw-odai206 › BGP ピア で 192.168.255.1 が接続済み、学習したルートに 192.168.1.0/24（EBgp）
6. **ゲートウェイ転送のピアリング**（可変\_ピアリング）
   - vnet-odai206 › ピアリング ›「＋ 追加」：リモート側 peer-spoke-hub・vnet-odai206-spoke、リモートの設定は「アクセス」「転送されたトラフィック」「リモート ゲートウェイ（リモートの仮想ネットワークが 'vnet-odai206' のゲートウェイを使えるようにする）」。ローカル側 peer-hub-spoke、「アクセス」「転送されたトラフィック」「ゲートウェイ転送」→「追加」
   - 確認：R1 の show ip route bgp に B 10.216.0.0/16、vm-spoke1 › ネットワーク設定 ›「有効なルート」に 192.168.1.0/24（仮想ネットワーク ゲートウェイ）
7. **確かめる**
   - ADMIN：ping -c 2 10.206.1.4、ping -c 2 10.216.1.4、ssh azureuser@10.206.1.4

## お題 207 プライベート DNS とプライベート エンドポイント

対象のパラシ：「お題207\_プライベートDNSとプライベートエンドポイント\_Azure」（可変\_リソースグループ・可変\_サブネット・可変\_ストレージ・可変\_プライベートエンドポイント・可変\_プライベートDNS・可変\_DNSResolver・可変\_社内の機器）。お題 206 の完成形から始まります。

### 作業の順番

1. **サブネット**（可変\_サブネット）
   - vnet-odai206 › サブネット ›「＋ サブネット」：名前 snet-pe、10.206.2.0/24 →「保存」
   - もう一度：名前 snet-dnsin、10.206.3.0/28、サービスへのサブネットの委任 Microsoft.Network/dnsResolvers →「保存」
2. **ストレージ アカウント**（可変\_リソースグループ・可変\_ストレージ）
   - ストレージ アカウント ›「＋ 作成」：基本タブ：リソース グループ「＋ 新規作成」rg-odai207、ストレージ アカウント名 stminato207lab、パフォーマンス Standard、冗長性 ローカル冗長ストレージ (LRS)
   - 詳細タブ：「個々のコンテナーで匿名アクセスを有効にすることを許可する」はチェックなし
   - ネットワーク タブ：パブリック ネットワーク アクセス「パブリック アクセスを無効にし、プライベート アクセスを使用する」→「作成」
   - 確認：stminato207lab › コンテナー が「This request is not authorized…」（ポータルはインターネット側から見るため）。ADMIN の az storage container list --account-name stminato207lab --auth-mode key も AuthorizationFailure
3. **プライベート エンドポイント**（可変\_プライベートエンドポイント・可変\_プライベートDNS）
   - プライベート エンドポイント ›「＋ 作成」（または stminato207lab › プライベート エンドポイント接続 ›「＋ プライベート エンドポイント」）：基本タブ：rg-odai207、名前 pe-stminato207lab（NIC は pe-stminato207lab-nic）
   - リソース タブ：リソース stminato207lab、対象サブリソース blob
   - 仮想ネットワーク タブ：vnet-odai206、サブネット snet-pe、IP アドレスを動的に割り当てる
   - DNS タブ：プライベート DNS ゾーンと統合する はい（privatelink.blob.core.windows.net を作り、vnet-odai206 にリンク）→「作成」
   - 確認：pe-stminato207lab の概要で接続の状態 承認済み・プライベート IP 10.206.2.4。privatelink.blob.core.windows.net › レコード セット に A stminato207lab 10.206.2.4、仮想ネットワーク リンク に vnet-odai206
   - vm-app1 › 実行コマンド：nslookup stminato207lab.blob.core.windows.net → canonical name …privatelink… → 10.206.2.4
4. **プライベート DNS ゾーン minato.internal**（可変\_プライベートDNS）
   - プライベート DNS ゾーン ›「＋ 作成」：rg-odai207、名前 minato.internal →「作成」
   - minato.internal › 仮想ネットワーク リンク ›「＋ 追加」：リンク名 link-vnet-odai206-reg、仮想ネットワーク vnet-odai206、自動登録を有効にする にチェック →「OK」
   - 確認：minato.internal › レコード セット に vm-app1（自動登録 True）。vm-app1 の実行コマンドで nslookup vm-app1.minato.internal → 10.206.1.4
5. **DNS Private Resolver**（可変\_DNSResolver）
   - DNS Private Resolver ›「＋ 作成」：rg-odai207、名前 dnspr-odai207、仮想ネットワーク vnet-odai206 →「作成」
   - dnspr-odai207 › 受信エンドポイント ›「＋ 追加」：エンドポイント名 in-odai207、サブネット snet-dnsin、IP アドレスの割り当て 動的 →「保存」→ 10.206.3.4
   - ADMIN：nslookup stminato207lab.blob.core.windows.net 10.206.3.4 → 10.206.2.4、nslookup vm-app1.minato.internal 10.206.3.4 → 10.206.1.4
6. **ADMIN の DNS とストレージの操作**（可変\_社内の機器）
   - ADMIN：nmcli connection modify eth0 ipv4.dns 10.206.3.4 → nmcli connection up eth0 → cat /etc/resolv.conf
   - ADMIN：az storage container create --account-name stminato207lab -n docs --auth-mode key、echo 'hello from on-prem' > hello.txt、az storage blob upload --account-name stminato207lab -c docs -f hello.txt -n hello.txt --auth-mode key
   - ADMIN：`SAS=$(az storage container generate-sas --account-name stminato207lab -n docs --permissions r --expiry 2027-12-31T00:00Z -o tsv)` → `curl -s "https://stminato207lab.blob.core.windows.net/docs/hello.txt?$SAS"`（hello from on-prem）。SAS なしは PublicAccessNotPermitted
   - ポイント：データの操作（コンテナー・BLOB）は、プライベート エンドポイントに届く場所（VNet の中か VPN の向こう）から。ポータルの「Shared Access Signature」でもトークンは作れるが、URL を開くのは ADMIN から
