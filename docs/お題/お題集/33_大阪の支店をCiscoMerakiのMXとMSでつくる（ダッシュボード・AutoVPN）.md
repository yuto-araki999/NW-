# 大阪の支店を Cisco Meraki の MX と MS でつくる（ダッシュボード・Auto VPN）

Cisco Meraki は、機器の設定をすべてクラウドの「ダッシュボード」（Web の画面）で行う製品です。機器はインターネット経由でクラウドにつながり、ダッシュボードで保存した設定を受け取ります。MX はルーター・ファイアウォール・VPN の機器（セキュリティ アプライアンス）、MS はスイッチです。拠点の MX どうしは Auto VPN で、ダッシュボードの数クリックで VPN を張れます。このお題では、大阪の支店の MX と MS をダッシュボードで設定し、本社と Auto VPN でつなぎます。構築のお題 249、障害対応のお題 250（250-1〜250-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_Meraki.xlsx」（Excel、お題ごとのシート）にまとめています。設定を決めるときは「Meraki 設定シート.xlsx」（書きこみ用。シートは 使い方・VLAN とポート・Firewall と VPN・作業の手順）を使います。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 249 大阪の支店を Cisco Meraki の MX と MS でつくる（ダッシュボード・Auto VPN） | 機器をネットワークに足す（claim）、クラウドとの接続（オンライン）、Addressing & VLANs、Switch ports、L3 Firewall、Site-to-site VPN（Hub と Spoke）、Event log | Meraki Dashboard、MX67、MS120-8FP、Windows の PowerShell、Linux | ★★★ | 2 時間 |
| 250 障害対応 Meraki | お題 249 を終えた支店に起きた 5 つの障害 | オフライン（ローカルの DNS）、Use VPN、スイッチのポートの VLAN、ほかのネットワークに入った機器、サブネットの重なり | ★★★ | 1.5 時間 |

## Cisco Meraki のしくみ

### ダッシュボードと機器

- ダッシュボードは「Organization（会社）」の下に「Network（拠点）」があり、機器はどれか 1 つのネットワークに入ります。買った機器は Organization の Inventory に入り、ネットワークに足す（Add devices）と、そのネットワークの設定を受け取ります
- 機器はクラウドにつながっているあいだ「オンライン」（緑）です。オンラインでないと、ダッシュボードで保存した設定は機器に届きません（機器は前の設定のまま動き続けます）
- 機器がクラウドにつながるには、DNS（クラウドの名前を引く）と、クラウドへの通信（新しいファームウェアは TCP 443、前は UDP 7351 など）が要ります。必要な宛先とポートは、ダッシュボードの Help › Firewall info に出ます（Meraki の文書「Upstream Firewall Rules for Cloud Connectivity」）
- 機器ごとの WAN（MX の Uplink）や管理の IP は、機器に直接つないで開く「ローカル ステータス ページ」でも設定できます。ここをまちがえると、機器はクラウドにつながれません

### MX と MS の設定

- Addressing & VLANs（MX）：VLAN ごとに、サブネットと MX の IP（その VLAN のゲートウェイ）を決めます。MX の LAN ポートは Trunk（Native VLAN 1）で、VLAN 1 はタグなし、ほかの VLAN はタグ付きです
- Switch ports（MS）：ポートごとに Access（VLAN を 1 つ）か Trunk（Native VLAN と、通す VLAN）を決めます。初めは全部のポートが Trunk（Native VLAN 1・すべての VLAN）です
- MS の管理の IP は VLAN 1 にあります。MS もクラウドにつながるので、VLAN 1 のゲートウェイ（MX）とインターネットに届く必要があります
- L3 Firewall（MX の Outbound rules）：上から順に見て、最初に当たったルールになります。最後は「すべて Allow」の Default rule です。Source は VLAN でも指定できます

### Auto VPN（Site-to-site VPN）

- ネットワークごとに Type を Hub か Spoke にします。Spoke は選んだ Hub とトンネルを張ります。トンネルの相手の場所（WAN の IP）は、クラウド（VPN レジストリ）が教えてくれるので、IP を手で入れません
- Local networks の「Use VPN」が Yes のサブネットだけが、相手に知らされ、VPN を通ります。No のサブネットは、トンネルがあっても相手に届きません
- 拠点どうしでサブネットが重なると、そのサブネットは正しく VPN を通れません。拠点ごとに別のサブネットにします

### サンドボックスでの操作

- MERAKI（クラウド）をクリックすると、右に「Meraki Dashboard」の画面が出ます。上の Network でネットワークを選び、タブは Organization・Inventory・Addressing & VLANs・Firewall・Site-to-site VPN・Switch ports・Event log です（実際のダッシュボードを簡単にした画面です）
- MX・MS をクリックすると「ローカル ステータス ページ」（状態とオフラインの理由、Uplink／管理の IP の設定）が出ます
- （シミュレーター）このラボの MX・MS は、ダッシュボードの設定から IOS の設定を作って動いています。そのため MX・MS をダブルクリックすると IOS の CLI（`show ip route` など）で中のようすを見られますが、実機の MX・MS にこの CLI はありません。Auto VPN のトンネルは GRE（Tunnel1 など）で表しています（実機は UDP で暗号化したトンネル）。保存した設定は、オンラインの機器にすぐ届きます（実機は 1〜2 分かかることがあります）。PC は固定の IP で、DHCP は使いません。Meraki のクラウドのアドレス（192.0.2.40）はラボの値です

## お題 249 大阪の支店を Cisco Meraki の MX と MS でつくる（ダッシュボード・Auto VPN）

大阪に支店をつくります。機器は MX67（BR-MX）と MS120-8FP（BR-MS）で、Organization「Minato Networks」の Inventory に入っています。工事の人が BR-MX と BR-MS をつなぎ、ローカル ステータス ページで WAN と管理の IP を入れました。ダッシュボードには、本社のネットワーク Tokyo-HQ（HQ-MX。VLAN 1 は 10.249.10.0/24、Auto VPN の Hub）と、空の Osaka-Branch（VLAN 1 は初めの 192.168.128.0/24）があります。

### 機器と配線

| 機器 | ポート | つながる先 | アドレス |
| --- | --- | --- | --- |
| HQ-MX（本社） | Internet（Gi0/0） | INET | 203.0.113.2/30（ゲートウェイ 203.0.113.1） |
| HQ-MX | LAN（Gi0/1） | SRV01 | 10.249.10.1（VLAN 1） |
| SRV01 | Ethernet0 | HQ-MX | 10.249.10.10（Linux。SSH） |
| BR-MX（支店） | Internet（Gi0/0） | INET | 203.0.113.6/30（ゲートウェイ 203.0.113.5・DNS 192.0.2.53。ローカル ステータス ページで設定済み） |
| BR-MX | LAN（Gi0/1） | BR-MS のポート 9 | Trunk（Native VLAN 1） |
| BR-MS | ポート 1・2（Fa0/1・Fa0/2） | PC01・PC02 | 管理の IP は 10.249.99.2/24（ゲートウェイ 10.249.99.1・DNS 192.0.2.53。設定済み） |
| PC01・PC02 | Ethernet0 | BR-MS | 10.249.20.21・10.249.20.22（ゲートウェイ 10.249.20.1） |
| MERAKI | — | INET 側 | 192.0.2.40（Meraki のクラウドの代わり。ダッシュボード） |
| PUB-DNS・WEB・C2 | — | INET 側 | 192.0.2.53・198.51.100.80（ニュースのサイト）・198.51.100.66（悪い宛先） |

### 要件

- Inventory の BR-MX（Q2KN-7MXB-R249）と BR-MS（Q2HP-3MSW-B249）を Osaka-Branch に足す。両方オンラインになる
- Addressing & VLANs：VLAN 1「Default」10.249.99.0/24（MX 10.249.99.1。MS の管理）、VLAN 10「Users」10.249.20.0/24（MX 10.249.20.1）
- Switch ports：BR-MS のポート 1〜2 を Access VLAN 10（ポート 9 はアップリンクの Trunk のまま）
- Firewall：Deny・Any・Source VLAN 10・Destination 198.51.100.66・Any
- Site-to-site VPN：Type は Spoke、Hub は Tokyo-HQ。VLAN 10 の Use VPN は Yes（VLAN 1 は No）
- PC01・PC02 から、ゲートウェイ・インターネット（198.51.100.80）・本社の SRV01（10.249.10.10）に届き、C2 には届かない

### 進める順番

1. MERAKI の Organization と Inventory を見る（BR-MX と BR-MS は Unused・オフライン）
2. Inventory で 2 台を Osaka-Branch に Add to network → Organization で状態を見る（BR-MS だけオフラインのまま。理由はローカル ステータス ページ）
3. Addressing & VLANs：VLAN 1 を 10.249.99.0/24 に変える → BR-MS もオンライン。VLAN 10 を足す
4. PC01 で `ping 10.249.20.1`（まだ届かない）→ Switch ports でポート 1-2 を Access VLAN 10 → もう一度
5. Firewall のルールを足す
6. Site-to-site VPN：Spoke・Hub は Tokyo-HQ → PC01 から `ping 10.249.10.10`（まだ届かない）→ VLAN 10 の Use VPN を Yes → もう一度。VPN status を見る
7. PC01 で `tracert -d 10.249.10.10`・`Test-NetConnection 10.249.10.10 -Port 22`・`Test-NetConnection 198.51.100.66 -Port 443`
8. Event log を見る

### つまずきやすい点

- 機器は、ネットワークに足して、オンラインになってから設定を受け取ります。オフラインの理由は、ローカル ステータス ページで見ます
- MS の管理の VLAN（VLAN 1）のゲートウェイが MX にないと、MS はクラウドにつながれません
- スイッチのポートの初めは Trunk（Native VLAN 1）です。PC のポートは Access で VLAN を決めます
- Spoke にしただけでは、サブネットは VPN に入りません。Use VPN を Yes にします
- 拠点どうしでサブネットを重ねない

### 考えてみよう

答えは「解答例」タブにあります。

1. Meraki の機器が、ダッシュボードの IP を手で入れなくてもクラウドにつながれるのはなぜでしょう。会社の FW では何を許す必要があるでしょう
2. 機器がオフラインになっても、支店の PC はインターネットを使えるでしょうか
3. Auto VPN で、VPN の相手の WAN の IP を入れなくてよいのはなぜでしょう
4. VLAN 1（MS の管理）を VPN に入れないのはなぜでしょう

### 変更課題

支店の PC02 を、お客さま用の Guest にすることになりました。

- Addressing & VLANs：VLAN 30「Guest」10.249.30.0/24（MX 10.249.30.1。Use VPN は No）
- Switch ports：BR-MS のポート 2 を Access VLAN 30
- Firewall：Deny・Any・Source VLAN 30・Destination 10.249.20.0/24（ゲストから社内の VLAN に行かせない）
- PC02 の IP を 10.249.30.22/24（ゲートウェイ 10.249.30.1）にする。PC02 はインターネットに届き、VLAN 10 と本社には届かない

### 確かめる項目

確かめる項目は「試験項目一覧\_Meraki.xlsx」のお題 249 のシートにあります。

## お題 250 障害対応 Meraki

お題 249 を終えた支店で、5 つの障害の申告がありました。どれも、お題 249 の完成形に障害を 1 つ入れてあります。申告を読み、原因を見つけて直し、報告します。

Meraki の障害では、まずダッシュボードの Organization で機器がオンラインか、どのネットワークに入っているかを見ます。次に、PC の `ping`・`tracert`・`Test-NetConnection` で、どこまで届くかを確かめ、Addressing & VLANs・Switch ports・Firewall・Site-to-site VPN（VPN status）・Event log を見ます。

### 250-1 ダッシュボードで足したルールが効かない（BR-MX がオフライン）

> 情報システムから：「昨日ダッシュボードで、支店からニュースのサイト（198.51.100.80）を止めるルールを足したが、まだ見られる」。ダッシュボードでは BR-MX が赤（オフライン）。支店の担当のメモ：「BR-MX のローカルの設定で DNS を社内の DNS（10.249.10.53）に変えた」

ヒント：BR-MX のローカル ステータス ページのオフラインの理由と、Uplink の DNS を見ます。

### 250-2 支店から本社のサーバーにつながらない

> 支店から：「本社の SRV01（10.249.10.10）につながらない。インターネットは見られる」。情報システムのメモ：「Site-to-site VPN の画面は Spoke、Hub は Tokyo-HQ になっている」

ヒント：VPN status の、支店の VPN サブネットを見ます。

### 250-3 PC01 だけ、どこにもつながらない

> 支店から：「PC01 だけネットにつながらない。PC02 は大丈夫。PC01 は昨日つなぎ直した」

ヒント：Switch ports で BR-MS のポート 1 と 2 をくらべます。

### 250-4 スイッチの設定が出てこない、PC がつながらない

> 支店の担当から：「ダッシュボードの Osaka-Branch の Switch ports に BR-MS が出てこない。PC01・PC02 ともつながらない」。情報システムのメモ：「BR-MS は先週 claim した。オンラインになっている」

ヒント：Organization の Inventory で、BR-MS がどのネットワークに入っているかを見ます。

### 250-5 支店から本社のサーバーにだけつながらない（アドレスを変えたあと）

> 支店から：「本社の SRV01（10.249.10.10）につながらない。インターネットは見られる」。情報システムのメモ：「覚えやすいように、支店の VLAN 10 を本社と同じ 10.249.10.0/24 にそろえ、PC のアドレスも変えた」

ヒント：VPN status の警告と、PC01 の `ipconfig` を見ます。

### 直したあとの確認

申告ごとの確認（5 つの申告の確認の手順と期待する結果）は「試験項目一覧\_Meraki.xlsx」のお題 250 のシートにあります。どの障害でも、最後に BR-MX・BR-MS がオンラインで、PC01 から本社の SRV01 とインターネットに届き、C2 に届かないことを確かめます。
