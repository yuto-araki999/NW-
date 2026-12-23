## Cisco Meraki（お題 249・250）で使う画面とコマンド

MERAKI（Meraki のクラウドの代わり）をクリックすると、右に「Meraki Dashboard」の画面が出ます（実際のダッシュボードを簡単にした画面です。メニューの名前は実機に合わせていますが、並びや見た目はちがいます）。MX・MS をクリックすると、機器の「ローカル ステータス ページ」が出ます。

ダッシュボード（MERAKI）：

| タブ | できること |
| --- | --- |
| 上の Network | 設定するネットワーク（拠点）を選ぶ |
| Organization | ネットワークごとの機器（モデル・シリアル・オンライン／オフラインと理由・IP）と、Site-to-site VPN の Type |
| Inventory | Organization の機器の一覧。Add to network（ネットワークに足す）・Remove from network（Inventory に戻す） |
| Addressing & VLANs | VLAN ID・Name・Subnet・MX IP（その VLAN のゲートウェイ）を足す・変える・消す |
| Firewall | Layer 3 の Outbound rules（Policy・Protocol・Source・Destination・Dst port）。上から順。最後は Default rule（すべて Allow） |
| Site-to-site VPN | Type（Off・Hub・Spoke）と Hub、Local networks の Use VPN（Yes／No）、VPN status（Connected・VPN サブネット・Subnet conflict） |
| Switch ports | MS のポートごとに Access（VLAN）か Trunk（Native VLAN・Allowed VLANs）。初めは全部 Trunk（Native VLAN 1） |
| Event log | 機器を足した・オンライン／オフラインになった・設定を保存した、の記録 |

ローカル ステータス ページ（MX・MS をクリック）：状態（オンライン／オフラインと理由）・入っているネットワーク・最後に設定を受け取った時刻、MX は Uplink（Internet）の IP・マスク・ゲートウェイ・DNS、MS は管理（VLAN 1）の IP・マスク・ゲートウェイ・DNS。

覚えておくこと：

- 機器は、ネットワークに入っていて、DNS とクラウドに届くときだけオンラインです。オンラインでないと、ダッシュボードの設定は届きません（前の設定のまま動く）
- クラウドとの通信に必要な宛先とポートは、ダッシュボードの Help › Firewall info に出ます（新しいファームウェアは TCP 443。Meraki の文書「Upstream Firewall Rules for Cloud Connectivity」）
- MX の LAN ポートは Trunk（Native VLAN 1）。MS の管理の IP は VLAN 1 にあります
- Auto VPN は、Spoke が Hub とトンネルを張ります。Use VPN が Yes のサブネットだけが VPN を通ります。拠点どうしでサブネットを重ねない
- L3 Firewall は上から順。Source に VLAN を書けます

PC（Windows の PowerShell）：

| コマンド | すること・見ること |
| --- | --- |
| ipconfig | 自分の IP とゲートウェイ |
| ping 10.249.20.1 | VLAN のゲートウェイ（MX）に届くか |
| ping 10.249.10.10・tracert -d 10.249.10.10 | 本社に届くか、どこを通るか |
| Test-NetConnection IP -Port ポート | TCP で届くか（Firewall のルールの確かめ） |
| `Remove-NetIPAddress -InterfaceAlias Ethernet -Confirm:$false` → `Remove-NetRoute -InterfaceAlias Ethernet -DestinationPrefix 0.0.0.0/0 -Confirm:$false` → `New-NetIPAddress -InterfaceAlias Ethernet -IPAddress IP -PrefixLength 24 -DefaultGateway GW` | 固定の IP を変える |

（シミュレーター）このラボの MX・MS は、ダッシュボードの設定から IOS の設定を作って動いています。MX・MS をダブルクリックすると IOS の CLI で中のようすを見られます（`show ip route`・`show running-config`・`show vlan brief`）が、実機の MX・MS にこの CLI はありません。Auto VPN のトンネルは GRE（Tunnel1・172.31.x.x）で表しています（実機は UDP で暗号化したトンネルで、VPN レジストリは UDP 9350〜9381）。保存した設定はオンラインの機器にすぐ届きます。DHCP・無線（MR）・Client VPN・Content filtering・Traffic shaping・SD-WAN の回線の切り替え・テンプレートは入れていません。Meraki のクラウドのアドレス（192.0.2.40）とシリアル番号はラボの値です。
