### Azure ポータル（お題 203〜210）

Azure 編のお題では、ヘッダーの「Azure」ボタンで Azure ポータル（シミュレーター）が開きます。taro@minato.onmicrosoft.com でサインイン済み（サブスクリプション Minato-Azure、リージョンは東日本だけ）で、作ったリソースは ADMIN の Azure CLI（az）からも同じに見えます。キャンバスの「Azure」「vnet-…」「vgw-…」「fw-…」などは Azure が自動で置くノードで、中には入れません（選ぶと「Azure ポータルで開く」）。

| 画面の部分 | 使い方 |
| --- | --- |
| 左のメニュー（スマートフォンは ☰） | サービスの一覧（仮想マシン・仮想ネットワーク・NSG・ロード バランサー・ファイアウォール・VPN・プライベート DNS・ストレージ・Network Watcher・アクティビティ ログ）。左上の「Azure ポータル」でホーム |
| 一覧と「＋ 作成」 | 名前を押すとリソースの画面。作成はタブ（基本・ネットワーク…）を入れて「確認および作成」→ 検証に成功 →「作成」→「デプロイが完了しました」→「リソースに移動」 |
| リソースの画面 | 左がリソースのメニュー（概要・アクティビティ ログ・設定の各項目・プロパティ）。概要の上に操作（接続・開始・停止・削除など）と基本情報 |
| 右のパネル | 「＋ 追加」や一覧の名前で開く編集の画面（NSG の規則・サブネット・ルート・ピアリング・プローブ・規則コレクションなど）。「保存」「削除」「キャンセル」 |
| 🔔 通知 | 作成・変更の結果とエラー（ARM のエラー コードと文） |
| 削除 | リソースの概要の「🗑 削除」。リソース グループは名前を入れて確認（中のリソースも全部消える） |
| VM に入る | VM ›「接続」› Bastion（Developer をデプロイ → ユーザー名・パスワード →「接続」でターミナル）。キャンバスで VM をダブルクリックしても同じ画面 |
| VM でコマンドを流す | VM ›「実行コマンド」› RunShellScript（root で実行、結果が下に出る）。SSH できない VM の設定・確認にも使える |
| 確かめる | Network Watcher（IP フローの確認・次ホップ・有効なセキュリティ規則・ファイアウォールのログ）、VM ›「ネットワーク設定」›「有効なセキュリティ規則」「有効なルート」、ロード バランサー ›「分析情報」、仮想ネットワーク ゲートウェイ ›「BGP ピア」 |

### Azure CLI（az コマンド）の基本

| コマンド | 意味・使い方 |
| --- | --- |
| `az login`・`az account show`・`az account list -o table` | サインインといまのサブスクリプション（ADMIN はサインイン済み） |
| `-g ＜リソース グループ＞`・`-n ＜名前＞` | ほとんどのコマンドで使う。`--resource-group`・`--name` の短い形 |
| `-o table／tsv／json／yaml／none` | 出力の形。`-o none` は何も出さない（作るだけ）。tsv は値だけ（シェルの変数に入れるとき） |
| `--query '＜JMESPath＞'` | 出力から要るところだけ。`ipAddress`・`[].name`・`'{state:provisioningState,bgp:bgpSettings.bgpPeeringAddress}'` |
| `IP=$(az network public-ip show -g … -n pip-lb --query ipAddress -o tsv)` | 値をシェルの変数に入れて、次のコマンドで使う |
| エラーの読み方 | `ERROR: (コード) 文`。ResourceNotFound（名前・リソース グループの間違い）、InUse…CannotBeDeleted（使われていて消せない）、SecurityRuleConflict（同じ優先度）、NetcfgSubnetRangesOverlap（範囲の重なり）、the following arguments are required（引数が足りない） |
| `az group create -n … -l japaneast`・`az group delete -n … --yes` | リソース グループ（消すと中身も全部） |

### リソースごとのコマンド（お題 203〜207）

| リソース | よく使うコマンド |
| --- | --- |
| 仮想ネットワーク | `az network vnet create --address-prefixes … --subnet-name … --subnet-prefixes …`・`vnet subnet create／update（--network-security-group・--route-table・--nat-gateway・--default-outbound-access false・--delegations）`・`vnet subnet list -o table` |
| NSG | `az network nsg create`・`nsg rule create --priority --direction --access --protocol --source-address-prefixes --destination-port-ranges`・`nsg rule list --include-default -o table` |
| VM | `az vm create --image Ubuntu2404 --size Standard_B1s --vnet-name --subnet --public-ip-address ＜名前＞か '' --nsg '' --admin-username azureuser --authentication-type password --admin-password …`・`vm list -d -o table`・`vm start／deallocate／restart`・`vm run-command invoke --command-id RunShellScript --scripts '…' --query 'value[0].message' -o tsv` |
| パブリック IP | `az network public-ip create --sku Standard`・`public-ip show --query ipAddress -o tsv` |
| NAT ゲートウェイ | `az network nat gateway create --public-ip-addresses …`・`vnet subnet update --nat-gateway …` |
| ロード バランサー | `az network lb create --sku Standard --public-ip-address --frontend-ip-name --backend-pool-name`・`lb probe create／update`・`lb rule create --disable-outbound-snat true`・`lb inbound-nat-rule create`・`nic ip-config address-pool add`・`nic ip-config inbound-nat-rule add` |
| ピアリング | `az network vnet peering create --remote-vnet --allow-vnet-access --allow-forwarded-traffic（--allow-gateway-transit・--use-remote-gateways）`・`vnet peering list -o table`・`vnet peering update --set useRemoteGateways=true` |
| ルート テーブル | `az network route-table create --disable-bgp-route-propagation true`・`route-table route create --address-prefix 0.0.0.0/0 --next-hop-type VirtualAppliance --next-hop-ip-address …`・`nic show-effective-route-table -o table` |
| Azure Firewall（拡張 azure-firewall、初回に自動で入る） | `az network firewall policy create`・`firewall create --vnet-name --public-ip --firewall-policy`・`firewall policy rule-collection-group create`・`… collection add-nat-collection／add-filter-collection（--rule-type NetworkRule／ApplicationRule）`・`… collection rule add／remove` |
| VPN | `az network vnet-gateway create --gateway-type Vpn --sku VpnGw1AZ --asn 65515 --no-wait`・`vnet-gateway wait --created`・`local-gateway create --gateway-ip-address --asn --bgp-peering-address`・`vpn-connection create --shared-key --enable-bgp`・`vpn-connection show --query connectionStatus`・`vpn-connection shared-key update`・`vnet-gateway list-bgp-peer-status／list-learned-routes／list-advertised-routes --peer` |
| ストレージ | `az storage account create --public-network-access Disabled --allow-blob-public-access false`・`storage container create／list --auth-mode key`・`storage blob upload／list`・`storage container generate-sas --permissions r --expiry …` |
| プライベート エンドポイント・DNS | `az network private-endpoint create --subnet ＜ID＞ --private-connection-resource-id --group-id blob`・`private-dns zone create`・`private-dns link vnet create -z -v -e true／false`・`private-endpoint dns-zone-group create`・`private-dns record-set a list` |
| DNS Private Resolver（拡張 dns-resolver） | `az dns-resolver create --id ＜VNet の ID＞`・`dns-resolver inbound-endpoint create --ip-configurations '[{"private-ip-allocation-method":"Dynamic","id":"＜サブネットの ID＞"}]'` |
| Network Watcher | `az network watcher test-ip-flow --vm --direction Inbound --protocol TCP --local ＜IP:ポート＞ --remote ＜IP:ポート＞`・`network watcher show-next-hop --vm --source-ip --dest-ip`・`nic list-effective-nsg` |

### VM（Ubuntu Server 24.04 LTS）

| 項目 | 内容 |
| --- | --- |
| ユーザー | azureuser（sudo はパスワードを聞かれる）。ホスト名は VM 名 |
| DNS | 168.63.129.16（Azure 提供）。同じ VNet の VM の名前（vm-db1 など）が引ける。`resolvectl status`・`nslookup` |
| パッケージ | `sudo apt-get update`・`sudo apt-get install -y nginx`（ミラーは azure.archive.ubuntu.com。プライベート サブネットで出口がないとタイムアウト） |
| よく使う | `ip addr`・`ip route`・`ping`・`curl -s ifconfig.me`（外から見た自分の IP）・`systemctl status nginx`・`sudo tail /var/log/waagent.log` |

### R1 の VPN（お題 206、IOS 15.9）

| 設定 | 意味 |
| --- | --- |
| `crypto ikev2 proposal`・`crypto ikev2 policy` | IKEv2 の暗号の組み合わせ（aes-cbc-256・sha256・group 14）。Azure の既定の組み合わせに含まれるもの |
| `crypto ikev2 keyring`（peer・address・pre-shared-key） | 相手（Azure の VPN ゲートウェイのパブリック IP）と共有キー |
| `crypto ikev2 profile`（match identity remote address・authentication・keyring local） | 相手の見分け方と認証のしかた |
| `crypto ipsec transform-set`・`crypto ipsec profile` | トンネルの中の暗号（esp-aes 256・esp-sha256-hmac） |
| `interface Tunnel1`（ip address・tunnel source・tunnel destination・tunnel mode ipsec ipv4・tunnel protection） | ルート ベースの VPN（VTI）。IP は BGP の住所（192.168.255.1/32） |
| `ip route 10.206.255.30 255.255.255.255 Tunnel1` | Azure の BGP の相手へはトンネルで |
| `router bgp 65010`（neighbor … remote-as 65515・ebgp-multihop 255・update-source Tunnel1・network） | 直接つながっていない相手との eBGP |
| 確認 | `show crypto ikev2 sa`（READY）・`show crypto ipsec sa`・`show ip bgp summary`・`show ip bgp`・`show ip route bgp`・`show interfaces tunnel 1` |

### 障害対応の見方（お題 208〜210）

| 症状 | 見る所 |
| --- | --- |
| タイムアウト | 途中で捨てられている：NSG（IP フローの確認）→ ルート（次ホップ・有効なルート）→ ピアリング（状態・転送・ゲートウェイ）→ ファイアウォールのログ → ロード バランサーの正常性 → VPN（接続の状態・R1 の IKE と BGP） |
| 470（HTTP） | Azure Firewall が拒否（アプリケーション規則に合わない）。本文に Reason |
| 403 AuthorizationFailure（ストレージ） | パブリックのエンドポイントに届いて拒否：名前がプライベート IP になっているか（nslookup） |
| 409 PublicAccessNotPermitted | SAS なしの匿名アクセス（BLOB の匿名アクセスが許可されていない） |
| 片方向だけ通る | 戻りのルート（UDR の関連付け）・NSG の送信規則 |
| 最近だれが変えたか | アクティビティ ログ（操作名・時刻・リソース・開始者） |
