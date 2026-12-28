# Packet Tracer で確かめる 20 題

2026年12月28日 · @優斗

サンドボックスで解いたお題を Packet Tracer でも組み、表示や動きが同じかを比べるための手引きです。対象は 20 題（構築 13・障害対応 5・パケットを見る 2）で、貼り付け用の設定はリポジトリの `artifacts/07_お題系/PacketTracer/` に、比べた結果は学習ログ（Sheets）の「Packet Tracer の比較」シートに書きます。Packet Tracer が受け付けるコマンドは、こちらでは試せていません。「要確認」と書いたところは、入らなかったら教えてください。

## 進め方

サンドボックスで解いて試験項目が OK になってから、Packet Tracer で同じ構成を組みます。

1. サンドボックスでお題を解き、試験項目一覧の項目をすべて OK にする
2. Packet Tracer で、その題の「置く機器」の表のとおりに機器を置き、名前（Display Name）をサンドボックスと同じにする
3. 3650 は電源モジュール（AC-POWER-SUPPLY）を差す。暗号（IPsec）を使う題の 2911 は、先に `license boot module c2900 technology-package securityk9` → `write` → `reload`
4. 「配線」の表のとおりにつなぐ
5. 機器ごとに CLI タブで `enable` → `configure terminal` と打ち、設定ファイル（機器名.txt）の中身を貼り付ける。最後の `end` のあとに `write memory`
6. 端末とサーバーは Desktop → IP Configuration で、「端末とサーバーのアドレス」の表のとおりにする
7. 学習ログの「Packet Tracer の比較」シートの、その題の行を上から試し、結果を「同じ・違う・Packet Tracer ではできない」から選ぶ。違ったら、何が違ったかを書く

貼り付けて `% Invalid input` が出た行は、Packet Tracer が受け付けない行です。その行は飛ばされ、残りは入ります。どの行だったかを教えてもらえれば、設定ファイルを直します。

## 機器とポートの置きかえ

サンドボックスの機種は、Packet Tracer にある近い機種に置きかえます。設定ファイルのポート名は、下の決まりで Packet Tracer の名前に直してあります。

| サンドボックス | Packet Tracer | ポート名の直し方 |
| --- | --- | --- |
| Catalyst 9400（C9407R） | 3650-24PS | Gi1/0/x はそのまま。2 枚目のカードの Gi2/0/x は Gi1/0/(20+x) |
| Catalyst 9300 のスタック | 3650-24PS（1 台） | 2 台目の Gi2/0/x は Gi1/0/(12+x) |
| Catalyst 2960 | 2960-24TT | そのまま（Fa0/1〜24・Gi0/1〜2） |
| ルーター（IOSv）・インターネット | 2911 | Gi0/0〜0/2 はそのまま。4 本目は HWIC-1GE-SFP を足して Gi0/0/0（足したあと show ip interface brief で名前を確かめる） |
| Firepower 1120（ASA） | ASA 5506-X（1 台） | Ethernet1/x は GigabitEthernet1/x |
| PC・サーバー・Linux・ISE | PC-PT・Server-PT | FastEthernet0 |

Packet Tracer の機種にないポート（3650 の Gi1/0/25 から先など）は、設定ファイルでコメントにしてあります。使っていないポートを VLAN 998 に入れて shutdown する設定は、残りのポートにも同じように入れてください。

## Packet Tracer でできないこと

入らないとわかっている行は、設定ファイルで「! \[Packet Tracer では入らない見込み\]」というコメントにしてあります。その機能に関わる試験項目は、比較シートで「Packet Tracer ではできない」を選びます。

| 機能 | Packet Tracer | この手引きでの扱い |
| --- | --- | --- |
| スタック・VSS・スーパーバイザーの冗長（SSO） | ない | 1 台にまとめる |
| ASA のフェイルオーバー・脅威検知・AnyConnect | ない | コメントにして 1 台で組む |
| IKEv2 | ない見込み | IKEv1（crypto isakmp）の行を足してある |
| SNMPv3・Flexible NetFlow・EEM・archive | ない見込み | コメントにしてある。SNMP は v2c で確かめる |
| ISE・NNMi・JP1・Linux のサービス | ない | Server-PT の AAA・Syslog・NTP・DNS・HTTP サービスで代わりにする |
| MST・VRRP・IP SLA・PBR・VRF・DAI・RA ガード・BGP の route-map | 版による（要確認） | そのまま残してある。入らなければ、各題の「変えること」のとおりにする |

PC の MAC アドレスは Packet Tracer で変わるので、ポートセキュリティで覚えた MAC（sticky の行）は設定ファイルから外してあります。パスワードは暗号化された形ではなく、ラボ用の平文に戻してあります。

## 20 題の一覧

| お題 | 種類 | 題名 | 確かめる項目 |
| --- | --- | --- | --- |
| 1 | 構築 | 本社キャンパス LAN | 12 |
| 2 | 構築 | ゲストネットワークの分離 | 11 |
| 4 | 構築 | 物流センターの L2 | 14 |
| 5 | 構築 | スタックと機器ログインの AAA | 11 |
| 9 | 障害対応 | 本社キャンパス LAN（問い合わせ 6 件） | 6 |
| 11 | 障害対応 | 切り替わらない ① | 6 |
| 14 | 障害対応 | STP と ARP | 6 |
| 17 | 構築 | 拠点間 WAN | 9 |
| 19 | 構築 | 拠点をつなぐ L3 | 10 |
| 20 | 構築 | 2 回線の拠点 VPN | 9 |
| 21 | 構築 | OSPF と EIGRP の統合 | 6 |
| 22 | 構築 | BGP マルチホーム | 6 |
| 23 | 構築 | IPv6 対応 | 10 |
| 28 | 構築 | 経路の出し入れ | 11 |
| 31 | 障害対応 | OSPF と EIGRP | 6 |
| 35 | 障害対応 | ACL と NAT | 6 |
| 45 | 構築 | 本社のインターネット境界（ASA） | 15 |
| 88 | 構築 | 運用監視の組み込み | 8 |
| 217 | パケット | キャプチャで通信を読む | 7 |
| 272 | パケット | 通信の流れを 1 台ずつたどる | 13 |

全部で 182 項目です。サンドボックスのお題のうち、ACI・SD-WAN・SD-Access・FortiGate・FTD・クラウド・サーバーのお題は Packet Tracer に機器がないので入れていません。

## お題 1 本社キャンパス LAN

設定ファイルは `artifacts/07_お題系/PacketTracer/お題01_本社キャンパスLAN/` の 5 本です。比べる項目は学習ログの「Packet Tracer の比較」シートのお題 1 の 12 行です。

**置く機器**

| 機器 | サンドボックス | Packet Tracer |
| --- | --- | --- |
| HQ-WAN | IOSv | 2911 |
| HQ-CORE1 | C9407R | 3650-24PS |
| HQ-CORE2 | C9407R | 3650-24PS |
| HQ-ACC1 | 2960 | 2960-24TT |
| HQ-ACC2 | 2960 | 2960-24TT |
| PC1・ADM1・PC2・SRV1 | 端末・サーバー | PC-PT・Server-PT |

**配線**（Packet Tracer のポート名。線は自動で選ぶ稲妻のアイコンでよい）

| 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- |
| HQ-WAN | GigabitEthernet0/1 | HQ-CORE1 | GigabitEthernet1/0/21 |
| HQ-WAN | GigabitEthernet0/2 | HQ-CORE2 | GigabitEthernet1/0/21 |
| HQ-CORE1 | GigabitEthernet1/0/1 | HQ-CORE2 | GigabitEthernet1/0/1 |
| HQ-CORE1 | GigabitEthernet1/0/2 | HQ-CORE2 | GigabitEthernet1/0/2 |
| HQ-CORE1 | GigabitEthernet1/0/3 | HQ-ACC1 | GigabitEthernet0/1 |
| HQ-CORE2 | GigabitEthernet1/0/3 | HQ-ACC1 | GigabitEthernet0/2 |
| HQ-CORE1 | GigabitEthernet1/0/4 | HQ-ACC2 | GigabitEthernet0/1 |
| HQ-CORE2 | GigabitEthernet1/0/4 | HQ-ACC2 | GigabitEthernet0/2 |
| HQ-ACC1 | FastEthernet0/1 | PC1 | FastEthernet0 |
| HQ-ACC1 | FastEthernet0/8 | ADM1 | FastEthernet0 |
| HQ-ACC2 | FastEthernet0/1 | PC2 | FastEthernet0 |
| HQ-ACC2 | FastEthernet0/8 | SRV1 | FastEthernet0 |

**端末とサーバーのアドレス**（Desktop → IP Configuration）

| 端末 | アドレス | ゲートウェイ | DNS |
| --- | --- | --- | --- |
| PC1 | DHCP | （DHCP でもらう） | （DHCP でもらう） |
| ADM1 | 10.1.99.100（255.255.255.0） | 10.1.99.1 | − |
| PC2 | DHCP | （DHCP でもらう） | （DHCP でもらう） |
| SRV1 | 10.1.100.10（255.255.255.0） | 10.1.100.1 | − |

**Packet Tracer で変えること**

- コアの 3650 は電源モジュール（AC-POWER-SUPPLY）を差してから電源を入れる
- HSRP の上り監視は track オブジェクトをやめ、`standby N track <インターフェース> <減らす値>` に書きかえてある
- DAI（ip arp inspection）は Packet Tracer の 2960 で入らない可能性がある（要確認）。入らなければ試験項目 11 は「できない」にする
- 試験項目 10〜12 の ROGUE・持ち込みスイッチは、試すときに Packet Tracer で置く

## お題 2 ゲストネットワークの分離

設定ファイルは `artifacts/07_お題系/PacketTracer/お題02_ゲストネットワークの分離/` の 7 本です。比べる項目は学習ログの「Packet Tracer の比較」シートのお題 2 の 11 行です。

**置く機器**

| 機器 | サンドボックス | Packet Tracer |
| --- | --- | --- |
| HQ-WAN | IOSv | 2911 |
| HQ-CORE1 | C9407R | 3650-24PS |
| HQ-CORE2 | C9407R | 3650-24PS |
| HQ-ACC1 | 2960 | 2960-24TT |
| HQ-ACC2 | 2960 | 2960-24TT |
| INTERNET | Internet | 2911 |
| GUEST-RT | IOSv | 2911 |
| PC1・ADM1・PC2・SRV1・INET-WEB・GUEST1・GUEST2 | 端末・サーバー | PC-PT・Server-PT |

**配線**（Packet Tracer のポート名。線は自動で選ぶ稲妻のアイコンでよい）

| 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- |
| HQ-WAN | GigabitEthernet0/1 | HQ-CORE1 | GigabitEthernet1/0/21 |
| HQ-WAN | GigabitEthernet0/2 | HQ-CORE2 | GigabitEthernet1/0/21 |
| HQ-CORE1 | GigabitEthernet1/0/1 | HQ-CORE2 | GigabitEthernet1/0/1 |
| HQ-CORE1 | GigabitEthernet1/0/2 | HQ-CORE2 | GigabitEthernet1/0/2 |
| HQ-CORE1 | GigabitEthernet1/0/3 | HQ-ACC1 | GigabitEthernet0/1 |
| HQ-CORE2 | GigabitEthernet1/0/3 | HQ-ACC1 | GigabitEthernet0/2 |
| HQ-CORE1 | GigabitEthernet1/0/4 | HQ-ACC2 | GigabitEthernet0/1 |
| HQ-CORE2 | GigabitEthernet1/0/4 | HQ-ACC2 | GigabitEthernet0/2 |
| HQ-ACC1 | FastEthernet0/1 | PC1 | FastEthernet0 |
| HQ-ACC1 | FastEthernet0/8 | ADM1 | FastEthernet0 |
| HQ-ACC2 | FastEthernet0/1 | PC2 | FastEthernet0 |
| HQ-ACC2 | FastEthernet0/8 | SRV1 | FastEthernet0 |
| HQ-CORE1 | GigabitEthernet1/0/22 | GUEST-RT | GigabitEthernet0/1 |
| HQ-CORE2 | GigabitEthernet1/0/22 | GUEST-RT | GigabitEthernet0/2 |
| GUEST-RT | GigabitEthernet0/0 | INTERNET | GigabitEthernet0/0 |
| INET-WEB | FastEthernet0 | INTERNET | GigabitEthernet0/1 |
| HQ-ACC1 | FastEthernet0/5 | GUEST1 | FastEthernet0 |
| HQ-ACC2 | FastEthernet0/5 | GUEST2 | FastEthernet0 |

**端末とサーバーのアドレス**（Desktop → IP Configuration）

| 端末 | アドレス | ゲートウェイ | DNS |
| --- | --- | --- | --- |
| PC1・PC2・GUEST1・GUEST2 | DHCP | （DHCP でもらう） | （DHCP でもらう） |
| ADM1 | 10.1.99.100（255.255.255.0） | 10.1.99.1 | − |
| SRV1 | 10.1.100.10（255.255.255.0） | 10.1.100.1 | − |
| INET-WEB | 192.0.2.2（255.255.255.252） | 192.0.2.1 | − |

**Packet Tracer で変えること**

- 来客用の VRF（ip vrf GUEST）は 3650 で入らない可能性がある（要確認）。入らなければ VRF の行を外し、ACL で分ける形にして比べる

## お題 4 物流センターの L2

設定ファイルは `artifacts/07_お題系/PacketTracer/お題04_物流センターのL2/` の 6 本です。比べる項目は学習ログの「Packet Tracer の比較」シートのお題 4 の 14 行です。

**置く機器**

| 機器 | サンドボックス | Packet Tracer |
| --- | --- | --- |
| LC-WAN | IOSv | 2911 |
| LC-DIST1 | C9407R | 3650-24PS |
| LC-DIST2 | C9407R | 3650-24PS |
| LC-ACC1 | 2960 | 2960-24TT |
| LC-ACC2 | 2960 | 2960-24TT |
| LC-ACC3 | 2960 | 2960-24TT |
| HQ-SRV・PC1・ADM1・HT1・PC2・PC3・CAM1 | 端末・サーバー | PC-PT・Server-PT |

**配線**（Packet Tracer のポート名。線は自動で選ぶ稲妻のアイコンでよい）

| 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- |
| LC-WAN | GigabitEthernet0/1 | LC-DIST1 | GigabitEthernet1/0/21 |
| LC-WAN | GigabitEthernet0/2 | LC-DIST2 | GigabitEthernet1/0/21 |
| LC-WAN | GigabitEthernet0/0 | HQ-SRV | FastEthernet0 |
| LC-DIST1 | GigabitEthernet1/0/1 | LC-DIST2 | GigabitEthernet1/0/1 |
| LC-DIST1 | GigabitEthernet1/0/2 | LC-DIST2 | GigabitEthernet1/0/2 |
| LC-DIST1 | GigabitEthernet1/0/3 | LC-ACC1 | GigabitEthernet0/1 |
| LC-DIST2 | GigabitEthernet1/0/3 | LC-ACC1 | GigabitEthernet0/2 |
| LC-DIST1 | GigabitEthernet1/0/4 | LC-ACC2 | GigabitEthernet0/1 |
| LC-DIST2 | GigabitEthernet1/0/4 | LC-ACC2 | GigabitEthernet0/2 |
| LC-DIST1 | GigabitEthernet1/0/5 | LC-ACC3 | GigabitEthernet0/1 |
| LC-DIST2 | GigabitEthernet1/0/5 | LC-ACC3 | GigabitEthernet0/2 |
| LC-ACC1 | FastEthernet0/1 | PC1 | FastEthernet0 |
| LC-ACC1 | FastEthernet0/8 | ADM1 | FastEthernet0 |
| LC-ACC2 | FastEthernet0/1 | HT1 | FastEthernet0 |
| LC-ACC2 | FastEthernet0/2 | PC2 | FastEthernet0 |
| LC-ACC3 | FastEthernet0/1 | PC3 | FastEthernet0 |
| LC-ACC3 | FastEthernet0/5 | CAM1 | FastEthernet0 |

**端末とサーバーのアドレス**（Desktop → IP Configuration）

| 端末 | アドレス | ゲートウェイ | DNS |
| --- | --- | --- | --- |
| PC1・HT1・PC2・PC3 | DHCP | （DHCP でもらう） | （DHCP でもらう） |
| HQ-SRV | 10.1.100.10（255.255.255.0） | 10.1.100.1 | − |
| ADM1 | 10.6.99.100（255.255.255.0） | 10.6.99.1 | − |
| CAM1 | 10.6.40.11（255.255.255.0） | 10.6.40.1 | − |

**Packet Tracer で変えること**

- MST（spanning-tree mode mst）は Packet Tracer で入らない可能性がある（要確認）。入らなければ rapid-pvst にして、VLAN ごとのプライオリティで同じ分け方にする
- VTP は version 2 のまま入る見込み

## お題 5 スタックと機器ログインの AAA

設定ファイルは `artifacts/07_お題系/PacketTracer/お題05_スタックと機器ログインのAAA/` の 2 本です。比べる項目は学習ログの「Packet Tracer の比較」シートのお題 5 の 11 行です。

**置く機器**

| 機器 | サンドボックス | Packet Tracer |
| --- | --- | --- |
| HQ-CORE | C9407R | 3650-24PS |
| FL11-STK | C9300 ×2 | 3650-24PS |
| ISE-1・MON1・SRV1・ADM-PC・PC11-1・PC11-2 | 端末・サーバー | PC-PT・Server-PT |

**配線**（Packet Tracer のポート名）

| 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- |
| HQ-CORE | GigabitEthernet1/0/5 | ISE-1 | FastEthernet0 |
| HQ-CORE | GigabitEthernet1/0/6 | MON1 | FastEthernet0 |
| HQ-CORE | GigabitEthernet1/0/7 | SRV1 | FastEthernet0 |
| HQ-CORE | GigabitEthernet1/0/8 | ADM-PC | FastEthernet0 |
| HQ-CORE | GigabitEthernet1/0/1 | FL11-STK | GigabitEthernet1/0/1 |
| HQ-CORE | GigabitEthernet1/0/2 | FL11-STK | GigabitEthernet1/0/13 |
| FL11-STK | GigabitEthernet1/0/5 | PC11-1 | FastEthernet0 |
| FL11-STK | GigabitEthernet1/0/17 | PC11-2 | FastEthernet0 |

**端末とサーバーのアドレス**

| 端末 | アドレス | ゲートウェイ | DNS |
| --- | --- | --- | --- |
| PC11-1・PC11-2 | DHCP | （DHCP でもらう） | （DHCP でもらう） |
| ISE-1 | 10.1.100.30（255.255.255.0） | 10.1.100.1 | − |
| MON1 | 10.1.100.20（255.255.255.0） | 10.1.100.1 | − |
| SRV1 | 10.1.100.10（255.255.255.0） | 10.1.100.1 | − |
| ADM-PC | 10.1.99.10（255.255.255.0） | 10.1.99.1 | − |

**Packet Tracer で変えること**

- スタック（C9300 ×2）は 3650 1 台にする。2 台目のポート Gi2/0/x は Gi1/0/(12+x) に直してある
- ISE は Server-PT の AAA（TACACS+）で代わりにする。クライアントに HQ-CORE と FL11-STK、ユーザーに admin01・oper01 を作る（パスワードはお題集のとおり）
- コマンド認可（aaa authorization commands）は Packet Tracer で効かない可能性がある（要確認）
- MON1（syslog）と NTP は Server-PT の Syslog・NTP サービスを使う
- ファイルの中でコメントにした行：`aaa group server tacacs+`（Packet Tracer では tacacs-server host を使う）、`archive`

## お題 17 拠点間 WAN

設定ファイルは `artifacts/07_お題系/PacketTracer/お題17_拠点間WAN/` の 8 本です。比べる項目は学習ログの「Packet Tracer の比較」シートのお題 17 の 9 行です。

**置く機器**

| 機器 | サンドボックス | Packet Tracer |
| --- | --- | --- |
| HQ-CORE | C9407R | 3650-24PS |
| HQ-WAN1・HQ-WAN2・CARRIER-PE・OSA-RT1・EXT | IOSv | 2911 |
| INTERNET | Internet | 2911 |
| OSA-SW1 | 2960 | 2960-24TT |
| HQ-PC1・OSA-PC1 | 端末 | PC-PT |

**配線**（Packet Tracer のポート名）

| 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- |
| HQ-CORE | GigabitEthernet1/0/1 | HQ-WAN1 | GigabitEthernet0/0 |
| HQ-CORE | GigabitEthernet1/0/2 | HQ-WAN2 | GigabitEthernet0/0 |
| HQ-CORE | GigabitEthernet1/0/8 | HQ-PC1 | FastEthernet0 |
| HQ-WAN1 | GigabitEthernet0/1 | CARRIER-PE | GigabitEthernet0/0 |
| CARRIER-PE | GigabitEthernet0/1 | OSA-RT1 | GigabitEthernet0/1 |
| HQ-WAN2 | GigabitEthernet0/1 | INTERNET | GigabitEthernet0/0 |
| OSA-RT1 | GigabitEthernet0/2 | INTERNET | GigabitEthernet0/1 |
| EXT | GigabitEthernet0/0 | INTERNET | GigabitEthernet0/2 |
| OSA-RT1 | GigabitEthernet0/0 | OSA-SW1 | GigabitEthernet0/1 |
| OSA-SW1 | FastEthernet0/1 | OSA-PC1 | FastEthernet0 |

**端末のアドレス**

| 端末 | アドレス | ゲートウェイ | DNS |
| --- | --- | --- | --- |
| HQ-PC1 | 10.1.10.10（255.255.255.0） | 10.1.10.1 | − |
| OSA-PC1 | 10.2.10.10（255.255.255.0） | 10.2.10.1 | − |

**Packet Tracer で変えること**

- サンドボックスは IKEv2。Packet Tracer は IKEv1 だけの見込みなので、ファイルの最後に IKEv1 の行（crypto isakmp）を足してある。IKEv2 の行（crypto ikev2 proposal・policy・keyring・profile と set ikev2-profile）はコメントにしてある
- VTI（tunnel mode ipsec ipv4）が入らないときは、GRE（tunnel mode gre ip）＋crypto map にする（要確認）
- 2911 で暗号を使うには、先に `license boot module c2900 technology-package securityk9` → write → reload
- BGP の route-map（local-preference）が効くかは要確認

## お題 19 拠点をつなぐ L3

設定ファイルは `artifacts/07_お題系/PacketTracer/お題19_拠点をつなぐL3/` の 11 本です。比べる項目は学習ログの「Packet Tracer の比較」シートのお題 19 の 10 行です。

**置く機器**

| 機器 | サンドボックス | Packet Tracer |
| --- | --- | --- |
| HQ-CORE・OSK-SW1・OSK-SW2 | C9407R | 3650-24PS |
| ABR-OSK・PARTNER・FAC-BR・FAC-RTR・EDGE・CARRIER-A・CARRIER-B・DC-RTR | IOSv | 2911 |
| SRV1・OSK-PC1・OSK-PC2・PARTNER-SRV・FAC-PC・FAC-IOT・DC-SRV | 端末・サーバー | PC-PT・Server-PT |

**配線**（Packet Tracer のポート名）

| 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- |
| HQ-CORE | GigabitEthernet1/0/1 | ABR-OSK | GigabitEthernet0/0 |
| HQ-CORE | GigabitEthernet1/0/2 | FAC-BR | GigabitEthernet0/0 |
| HQ-CORE | GigabitEthernet1/0/3 | EDGE | GigabitEthernet0/0 |
| HQ-CORE | GigabitEthernet1/0/5 | SRV1 | FastEthernet0 |
| ABR-OSK | GigabitEthernet0/1 | OSK-SW1 | GigabitEthernet1/0/1 |
| ABR-OSK | GigabitEthernet0/2 | OSK-SW2 | GigabitEthernet1/0/1 |
| OSK-SW1 | GigabitEthernet1/0/3 | OSK-SW2 | GigabitEthernet1/0/3 |
| OSK-SW1 | GigabitEthernet1/0/5 | OSK-PC1 | FastEthernet0 |
| OSK-SW2 | GigabitEthernet1/0/5 | OSK-PC2 | FastEthernet0 |
| OSK-SW1 | GigabitEthernet1/0/6 | PARTNER | GigabitEthernet0/0 |
| PARTNER | GigabitEthernet0/1 | PARTNER-SRV | FastEthernet0 |
| FAC-BR | GigabitEthernet0/1 | FAC-RTR | GigabitEthernet0/0 |
| FAC-RTR | GigabitEthernet0/1 | FAC-PC | FastEthernet0 |
| FAC-RTR | GigabitEthernet0/2 | FAC-IOT | FastEthernet0 |
| EDGE | GigabitEthernet0/1 | CARRIER-A | GigabitEthernet0/0 |
| EDGE | GigabitEthernet0/2 | CARRIER-B | GigabitEthernet0/0 |
| CARRIER-A | GigabitEthernet0/1 | DC-RTR | GigabitEthernet0/1 |
| CARRIER-B | GigabitEthernet0/1 | DC-RTR | GigabitEthernet0/2 |
| DC-RTR | GigabitEthernet0/0 | DC-SRV | FastEthernet0 |

**端末とサーバーのアドレス**

| 端末 | アドレス | ゲートウェイ | DNS |
| --- | --- | --- | --- |
| SRV1 | 10.1.100.10（255.255.255.0） | 10.1.100.1 | − |
| OSK-PC1 | 10.2.110.21（255.255.255.0） | 10.2.110.1 | − |
| OSK-PC2 | 10.2.120.21（255.255.255.0） | 10.2.120.1 | − |
| PARTNER-SRV | 192.168.200.10（255.255.255.0） | 192.168.200.1 | − |
| FAC-PC | 172.20.10.21（255.255.255.0） | 172.20.10.1 | − |
| FAC-IOT | 172.20.20.21（255.255.255.0） | 172.20.20.1 | − |
| DC-SRV | 10.10.200.10（255.255.255.0） | 10.10.200.1 | − |

**Packet Tracer で変えること**

- VRRP は Packet Tracer で入らない見込み。入らなければ HSRP に置きかえて比べる（要確認）
- IP SLA と PBR（route-map の set ip next-hop）が入るかは要確認
- OSPF の NSSA と EIGRP との再配布は入る見込み

## お題 20 2 回線の拠点 VPN

設定ファイルは `artifacts/07_お題系/PacketTracer/お題20_2回線の拠点VPN/` の 8 本です。比べる項目は学習ログの「Packet Tracer の比較」シートのお題 20 の 9 行です。

**置く機器**

| 機器 | サンドボックス | Packet Tracer |
| --- | --- | --- |
| HQ-CORE | C9407R | 3650-24PS |
| HQ-VPN1・HQ-VPN2・INET・ISP-A・ISP-B・SDJ-RT1 | IOSv | 2911 |
| SDJ-SW1 | 2960 | 2960-24TT |
| SRV1・EXT・SDJ-PC1・SDJ-PC2 | 端末・サーバー | PC-PT・Server-PT |

**配線**（Packet Tracer のポート名）

| 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- |
| HQ-CORE | GigabitEthernet1/0/5 | SRV1 | FastEthernet0 |
| HQ-CORE | GigabitEthernet1/0/1 | HQ-VPN1 | GigabitEthernet0/0 |
| HQ-CORE | GigabitEthernet1/0/2 | HQ-VPN2 | GigabitEthernet0/0 |
| HQ-VPN1 | GigabitEthernet0/1 | INET | GigabitEthernet0/2 |
| HQ-VPN2 | GigabitEthernet0/1 | INET | GigabitEthernet0/0/0 |
| INET | GigabitEthernet0/0 | ISP-A | GigabitEthernet0/1 |
| INET | GigabitEthernet0/1 | ISP-B | GigabitEthernet0/1 |
| ISP-A | GigabitEthernet0/2 | EXT | FastEthernet0 |
| ISP-A | GigabitEthernet0/0 | SDJ-RT1 | GigabitEthernet0/1 |
| ISP-B | GigabitEthernet0/0 | SDJ-RT1 | GigabitEthernet0/2 |
| SDJ-RT1 | GigabitEthernet0/0 | SDJ-SW1 | GigabitEthernet0/1 |
| SDJ-SW1 | FastEthernet0/1 | SDJ-PC1 | FastEthernet0 |
| SDJ-SW1 | FastEthernet0/2 | SDJ-PC2 | FastEthernet0 |

**端末とサーバーのアドレス**

| 端末 | アドレス | ゲートウェイ | DNS |
| --- | --- | --- | --- |
| SRV1 | 10.1.100.10（255.255.255.0） | 10.1.100.1 | − |
| EXT | 198.51.100.66（255.255.255.252） | 198.51.100.65 | − |
| SDJ-PC1 | 10.8.10.11（255.255.255.0） | 10.8.10.1 | − |
| SDJ-PC2 | 10.8.10.12（255.255.255.0） | 10.8.10.1 | − |

**Packet Tracer で変えること**

- IKEv2 の行はコメントにして、IKEv1 の行を足してある（お題 17 と同じ）。2911 は securityk9 のライセンスが必要
- IP SLA と track（予備のトンネルへの切りかえ）が入るかは要確認
- 4 本つなぐ INET は、電源を切って 2911 に HWIC-1GE-SFP を差し、4 本目を GigabitEthernet0/0/0 にする（名前は差したあと show ip interface brief で確かめる）

## お題 21 OSPF と EIGRP の統合

設定ファイルは `artifacts/07_お題系/PacketTracer/お題21_OSPFとEIGRPの統合/` の 6 本です。比べる項目は学習ログの「Packet Tracer の比較」シートのお題 21 の 6 行です。

**置く機器**

| 機器 | サンドボックス | Packet Tracer |
| --- | --- | --- |
| HQ-CORE | C9407R | 3650-24PS |
| DC-RTR・HQ-INT・SUB-HUB・SUB-BR1・SUB-BR2 | IOSv | 2911 |
| SRV1・DC-SRV・SUB-PC0・BR1-PC・BR2-PC | 端末・サーバー | PC-PT・Server-PT |

**配線**（Packet Tracer のポート名）

| 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- |
| HQ-CORE | GigabitEthernet1/0/5 | SRV1 | FastEthernet0 |
| HQ-CORE | GigabitEthernet1/0/1 | HQ-INT | GigabitEthernet0/0 |
| HQ-CORE | GigabitEthernet1/0/2 | DC-RTR | GigabitEthernet0/0 |
| DC-RTR | GigabitEthernet0/1 | DC-SRV | FastEthernet0 |
| HQ-INT | GigabitEthernet0/1 | SUB-HUB | GigabitEthernet0/0 |
| SUB-HUB | GigabitEthernet0/0/0 | SUB-PC0 | FastEthernet0 |
| SUB-HUB | GigabitEthernet0/1 | SUB-BR1 | GigabitEthernet0/0 |
| SUB-HUB | GigabitEthernet0/2 | SUB-BR2 | GigabitEthernet0/0 |
| SUB-BR1 | GigabitEthernet0/1 | BR1-PC | FastEthernet0 |
| SUB-BR2 | GigabitEthernet0/1 | BR2-PC | FastEthernet0 |

**端末とサーバーのアドレス**

| 端末 | アドレス | ゲートウェイ | DNS |
| --- | --- | --- | --- |
| SRV1 | 10.1.100.10（255.255.255.0） | 10.1.100.1 | − |
| DC-SRV | 10.10.29.10（255.255.255.0） | 10.10.29.1 | − |
| SUB-PC0 | 172.21.1.10（255.255.255.0） | 172.21.1.1 | − |
| BR1-PC | 172.21.10.10（255.255.255.0） | 172.21.10.1 | − |
| BR2-PC | 172.21.20.10（255.255.255.0） | 172.21.20.1 | − |

**Packet Tracer で変えること**

- 4 本つなぐ SUB-HUB は 2911 に HWIC-1GE-SFP を足す（お題 20 と同じ）
- 再配布の route-map で付けるタグ（set tag）が効くかは要確認

## お題 22 BGP マルチホーム

設定ファイルは `artifacts/07_お題系/PacketTracer/お題22_BGPマルチホーム/` の 8 本です。比べる項目は学習ログの「Packet Tracer の比較」シートのお題 22 の 6 行です。

**置く機器**

| 機器 | サンドボックス | Packet Tracer |
| --- | --- | --- |
| HQ-CORE | C9407R | 3650-24PS |
| EDGE1・EDGE2・ISP-A・ISP-B・INET | IOSv | 2911 |
| ONU-A・ONU-B | 2960 | 2960-24TT |
| PUB-WEB・EXT-WEB・EXT-PC | 端末・サーバー | PC-PT・Server-PT |

**配線**（Packet Tracer のポート名）

| 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- |
| HQ-CORE | GigabitEthernet1/0/5 | PUB-WEB | FastEthernet0 |
| HQ-CORE | GigabitEthernet1/0/1 | EDGE1 | GigabitEthernet0/0 |
| HQ-CORE | GigabitEthernet1/0/2 | EDGE2 | GigabitEthernet0/0 |
| EDGE1 | GigabitEthernet0/2 | EDGE2 | GigabitEthernet0/2 |
| EDGE1 | GigabitEthernet0/1 | ONU-A | GigabitEthernet0/1 |
| ONU-A | GigabitEthernet0/2 | ISP-A | GigabitEthernet0/0 |
| EDGE2 | GigabitEthernet0/1 | ONU-B | GigabitEthernet0/1 |
| ONU-B | GigabitEthernet0/2 | ISP-B | GigabitEthernet0/0 |
| ISP-A | GigabitEthernet0/1 | INET | GigabitEthernet0/0 |
| ISP-B | GigabitEthernet0/1 | INET | GigabitEthernet0/1 |
| INET | GigabitEthernet0/2 | EXT-WEB | FastEthernet0 |
| INET | GigabitEthernet0/0/0 | EXT-PC | FastEthernet0 |

**端末とサーバーのアドレス**

| 端末 | アドレス | ゲートウェイ | DNS |
| --- | --- | --- | --- |
| PUB-WEB | 192.0.2.10（255.255.255.192） | 192.0.2.1 | − |
| EXT-WEB | 203.0.113.100（255.255.255.240） | 203.0.113.97 | − |
| EXT-PC | 203.0.113.115（255.255.255.248） | 203.0.113.113 | − |

**Packet Tracer で変えること**

- 4 本つなぐ INET は 2911 に HWIC-1GE-SFP を足す
- BGP の route-map（local-preference・AS パスのプリペンド）が効くかは要確認。効かなければ試験項目 1〜4 は「違う」にして、違いを書く

## お題 23 IPv6 対応

設定ファイルは `artifacts/07_お題系/PacketTracer/お題23_IPv6対応/` の 6 本です。比べる項目は学習ログの「Packet Tracer の比較」シートのお題 23 の 10 行です。

**置く機器**

| 機器 | サンドボックス | Packet Tracer |
| --- | --- | --- |
| ISP・EDGE・ROGUE・YKH-RT | IOSv | 2911 |
| HQ-CORE | C9407R | 3650-24PS |
| HQ-ACC1 | 2960 | 2960-24TT |
| INET-WEB・SRV1・PC1・PC2・YKH-PC1 | 端末・サーバー | PC-PT・Server-PT |

**配線**（Packet Tracer のポート名）

| 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- |
| EDGE | GigabitEthernet0/1 | ISP | GigabitEthernet0/0 |
| ISP | GigabitEthernet0/1 | INET-WEB | FastEthernet0 |
| HQ-CORE | GigabitEthernet1/0/2 | EDGE | GigabitEthernet0/0 |
| HQ-CORE | GigabitEthernet1/0/5 | SRV1 | FastEthernet0 |
| HQ-CORE | GigabitEthernet1/0/1 | HQ-ACC1 | GigabitEthernet0/1 |
| HQ-ACC1 | FastEthernet0/1 | PC1 | FastEthernet0 |
| HQ-ACC1 | FastEthernet0/2 | PC2 | FastEthernet0 |
| HQ-ACC1 | FastEthernet0/8 | ROGUE | GigabitEthernet0/0 |
| HQ-CORE | GigabitEthernet1/0/3 | YKH-RT | GigabitEthernet0/0 |
| YKH-RT | GigabitEthernet0/1 | YKH-PC1 | FastEthernet0 |

**端末とサーバーのアドレス**（IPv4。IPv6 は下の「変えること」を見る）

| 端末 | アドレス | ゲートウェイ | DNS |
| --- | --- | --- | --- |
| INET-WEB | 203.0.113.100（255.255.255.240） | 203.0.113.97 | − |
| SRV1 | 10.1.100.10（255.255.255.0） | 10.1.100.1 | − |
| PC1 | 10.1.10.11（255.255.255.0） | 10.1.10.1 | − |
| PC2 | 10.1.10.12（255.255.255.0） | 10.1.10.1 | − |
| YKH-PC1 | 10.14.10.11（255.255.255.0） | 10.14.10.1 | − |

**Packet Tracer で変えること**

- 端末の IPv6 は、IP Configuration の IPv6 の欄を Automatic にして、SLAAC か DHCPv6 でもらう。サーバーに決まったアドレスを付けるときは、お題集の解答例のアドレスを Static で入れる
- OSPFv3・SLAAC・DHCPv6（stateless と stateful のリレー）は入る見込み
- RA ガードと IPv6 の BGP（MP-BGP）は入らない可能性がある（要確認）

## お題 28 経路の出し入れ

設定ファイルは `artifacts/07_お題系/PacketTracer/お題28_経路の出し入れ/` の 5 本です。比べる項目は学習ログの「Packet Tracer の比較」シートのお題 28 の 11 行です。

**置く機器**

| 機器 | サンドボックス | Packet Tracer |
| --- | --- | --- |
| HQ-CORE | C9407R | 3650-24PS |
| DC-RT・LAB-RT・LOG-RT・PARTNER | IOSv | 2911 |
| HQ-PC・WEB-SRV・DC-SRV・LAB-PC・LOG-PC・CAM・PARTNER-SRV | 端末・サーバー | PC-PT・Server-PT |

**配線**（Packet Tracer のポート名）

| 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- |
| HQ-CORE | GigabitEthernet1/0/1 | DC-RT | GigabitEthernet0/0 |
| HQ-CORE | GigabitEthernet1/0/2 | LAB-RT | GigabitEthernet0/0 |
| HQ-CORE | GigabitEthernet1/0/3 | LOG-RT | GigabitEthernet0/0 |
| HQ-CORE | GigabitEthernet1/0/4 | LOG-RT | GigabitEthernet0/1 |
| HQ-CORE | GigabitEthernet1/0/5 | PARTNER | GigabitEthernet0/0 |
| HQ-CORE | GigabitEthernet1/0/6 | HQ-PC | FastEthernet0 |
| HQ-CORE | GigabitEthernet1/0/7 | WEB-SRV | FastEthernet0 |
| DC-RT | GigabitEthernet0/1 | DC-SRV | FastEthernet0 |
| LAB-RT | GigabitEthernet0/1 | LAB-PC | FastEthernet0 |
| LOG-RT | GigabitEthernet0/2 | LOG-PC | FastEthernet0 |
| LOG-RT | GigabitEthernet0/0/0 | CAM | FastEthernet0 |
| PARTNER | GigabitEthernet0/1 | PARTNER-SRV | FastEthernet0 |

**端末とサーバーのアドレス**

| 端末 | アドレス | ゲートウェイ | DNS |
| --- | --- | --- | --- |
| HQ-PC | 10.1.10.11（255.255.255.0） | 10.1.10.1 | − |
| WEB-SRV | 10.1.50.10（255.255.255.0） | 10.1.50.1 | − |
| DC-SRV | 10.18.20.10（255.255.255.0） | 10.18.20.1 | − |
| LAB-PC | 10.19.1.11（255.255.255.0） | 10.19.1.1 | − |
| LOG-PC | 10.22.1.11（255.255.255.0） | 10.22.1.1 | − |
| CAM | 10.22.200.10（255.255.255.0） | 10.22.200.1 | − |
| PARTNER-SRV | 172.30.1.10（255.255.255.0） | 172.30.1.1 | − |

**Packet Tracer で変えること**

- 4 本つなぐ LOG-RT は 2911 に HWIC-1GE-SFP を足す
- area filter-list と offset-list が入るかは要確認

## お題 45 本社のインターネット境界（ASA の Active/Standby）

設定ファイルは `artifacts/07_お題系/PacketTracer/お題45_本社のインターネット境界（ASAのActive／Standby）/` の 7 本です。比べる項目は学習ログの「Packet Tracer の比較」シートのお題 45 の 15 行です。

**置く機器**

| 機器 | サンドボックス | Packet Tracer |
| --- | --- | --- |
| ISP・BR-RTR | IOSv | 2911 |
| OUT-SW・IN-SW・DMZ-SW・EXT-SW | 2960 | 2960-24TT |
| HQ-ASA1 | FPR-1120 ASA | ASA 5506-X |
| HQ-ASA2 | FPR-1120 ASA | （置かない：Packet Tracer の ASA はフェイルオーバーがないので 1 台で組む） |
| HQ-PC1・NMS・ISE・WEB・BR-PC・TELE・ATTACKER | 端末・サーバー | PC-PT・Server-PT |

**配線**（Packet Tracer のポート名）

| 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- |
| ISP | GigabitEthernet0/0 | OUT-SW | GigabitEthernet0/1 |
| OUT-SW | FastEthernet0/1 | HQ-ASA1 | GigabitEthernet1/1 |
| HQ-ASA1 | GigabitEthernet1/2 | IN-SW | FastEthernet0/1 |
| HQ-ASA1 | GigabitEthernet1/3 | DMZ-SW | FastEthernet0/1 |
| IN-SW | FastEthernet0/3 | HQ-PC1 | FastEthernet0 |
| IN-SW | FastEthernet0/4 | NMS | FastEthernet0 |
| IN-SW | FastEthernet0/5 | ISE | FastEthernet0 |
| DMZ-SW | FastEthernet0/3 | WEB | FastEthernet0 |
| ISP | GigabitEthernet0/1 | BR-RTR | GigabitEthernet0/0 |
| BR-RTR | GigabitEthernet0/1 | BR-PC | FastEthernet0 |
| ISP | GigabitEthernet0/2 | EXT-SW | GigabitEthernet0/1 |
| EXT-SW | FastEthernet0/1 | TELE | FastEthernet0 |
| EXT-SW | FastEthernet0/2 | ATTACKER | FastEthernet0 |

（HQ-ASA2 につながる線は引かない）

**端末とサーバーのアドレス**

| 端末 | アドレス | ゲートウェイ | DNS |
| --- | --- | --- | --- |
| HQ-PC1 | 10.67.10.10（255.255.255.0） | 10.67.10.1 | − |
| NMS | 10.67.10.50（255.255.255.0） | 10.67.10.1 | − |
| ISE | 10.67.10.30（255.255.255.0） | 10.67.10.1 | − |
| WEB | 172.16.67.10（255.255.255.0） | 172.16.67.1 | − |
| BR-PC | 10.68.10.10（255.255.255.0） | 10.68.10.1 | − |
| TELE | 192.0.2.20（255.255.255.0） | 192.0.2.1 | − |
| ATTACKER | 192.0.2.66（255.255.255.0） | 192.0.2.1 | − |

**Packet Tracer で変えること**

- Packet Tracer の ASA 5506-X はフェイルオーバーがないので、HQ-ASA1 だけを置く（standby のアドレスは外してある）
- 脅威検知・NetFlow（NSEL）・SNMPv3・IKEv2 の VPN・AnyConnect はコメントにしてある。試験項目 1・2・6・7・9〜15 は「Packet Tracer ではできない」になる見込み
- ISE は Server-PT の AAA（TACACS+ と RADIUS）で代わりにする
- 外から WEB への公開（NAT と ACL）と、内から外への通信は Packet Tracer でも比べられる

## お題 88 運用監視の組み込み

設定ファイルは `artifacts/07_お題系/PacketTracer/お題88_運用監視の組み込み/` の 5 本です。比べる項目は学習ログの「Packet Tracer の比較」シートのお題 88 の 8 行です。

**置く機器**

| 機器 | サンドボックス | Packet Tracer |
| --- | --- | --- |
| HQ-WAN | IOSv | 2911 |
| HQ-CORE1・HQ-CORE2 | C9407R | 3650-24PS |
| HQ-ACC1・HQ-ACC2 | 2960 | 2960-24TT |
| PC1・ADM1・PC2・SRV1・NFC1・NNMI1・JP1IM1 | 端末・サーバー | PC-PT・Server-PT |

**配線**（Packet Tracer のポート名）

| 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- |
| HQ-WAN | GigabitEthernet0/1 | HQ-CORE1 | GigabitEthernet1/0/21 |
| HQ-WAN | GigabitEthernet0/2 | HQ-CORE2 | GigabitEthernet1/0/21 |
| HQ-CORE1 | GigabitEthernet1/0/1 | HQ-CORE2 | GigabitEthernet1/0/1 |
| HQ-CORE1 | GigabitEthernet1/0/2 | HQ-CORE2 | GigabitEthernet1/0/2 |
| HQ-CORE1 | GigabitEthernet1/0/3 | HQ-ACC1 | GigabitEthernet0/1 |
| HQ-CORE2 | GigabitEthernet1/0/3 | HQ-ACC1 | GigabitEthernet0/2 |
| HQ-CORE1 | GigabitEthernet1/0/4 | HQ-ACC2 | GigabitEthernet0/1 |
| HQ-CORE2 | GigabitEthernet1/0/4 | HQ-ACC2 | GigabitEthernet0/2 |
| HQ-ACC1 | FastEthernet0/1 | PC1 | FastEthernet0 |
| HQ-ACC1 | FastEthernet0/8 | ADM1 | FastEthernet0 |
| HQ-ACC2 | FastEthernet0/1 | PC2 | FastEthernet0 |
| HQ-ACC2 | FastEthernet0/8 | SRV1 | FastEthernet0 |
| HQ-ACC2 | FastEthernet0/5 | NFC1 | FastEthernet0 |
| HQ-ACC2 | FastEthernet0/6 | NNMI1 | FastEthernet0 |
| HQ-ACC2 | FastEthernet0/7 | JP1IM1 | FastEthernet0 |

**端末とサーバーのアドレス**

| 端末 | アドレス | ゲートウェイ | DNS |
| --- | --- | --- | --- |
| PC1・PC2 | DHCP | （DHCP でもらう） | （DHCP でもらう） |
| ADM1 | 10.1.99.100（255.255.255.0） | 10.1.99.1 | − |
| SRV1 | 10.1.100.10（255.255.255.0） | 10.1.100.1 | − |
| NFC1 | 10.1.100.31（255.255.255.0） | 10.1.100.1 | − |
| NNMI1 | 10.1.100.32（255.255.255.0） | 10.1.100.1 | − |
| JP1IM1 | 10.1.100.33（255.255.255.0） | 10.1.100.1 | − |

**Packet Tracer で変えること**

- NNMi・JP1/IM・NetFlow コレクターは Server-PT で代わりにする（Syslog・NTP・NetFlow のサービス。NetFlow のサービスがあるかは版による：要確認）
- NNMi の代わりは PC の MIB Browser（SNMP v2c のコミュニティ）で確かめる
- Flexible NetFlow の行（flow record・flow exporter・flow monitor）はコメントにしてある。入る版なら、古い書き方の `ip flow-export` で試す（要確認）

## 障害対応 5 題（お題 9・11・14・31・35）

障害対応のお題は、もとになる構築のお題の Packet Tracer 版に、解答例の「原因」と同じ障害を入れて比べます。比べる項目は「Packet Tracer の比較」シートに、問い合わせ 1 件につき 1 行あります。

**進め方**

1. まずサンドボックスで解く（解答例は見ない）
2. 解いたら解答例の「原因」を読み、下の表の Packet Tracer 版の設定を、同じように 1 か所だけ変える（これで障害が入る）
3. 申告と同じ症状（ping の結果、show の出力）が出るか比べる
4. 解答例の直し方で直るか確かめる
5. 比較シートの行に「同じ／違う／Packet Tracer ではできない」と、違ったところを書く

**もとにする Packet Tracer 版**

| 問い合わせ | もとにする版 | メモ |
| --- | --- | --- |
| 9-1〜9-6 | お題 1 |  |
| 11-1 | お題 1 | HSRP の上り監視は `standby N track` に書きかえた形で再現する |
| 11-2 | お題 4 |  |
| 11-3 | なし | お題 44 は Packet Tracer 版を作っていない。サンドボックスだけで解く |
| 11-4 | お題 19 | VRRP が入らず HSRP にしたときは、HSRP の preempt で同じ形を作る（要確認） |
| 11-5 | お題 20 | IP SLA と track が入らないと再現できない（要確認） |
| 11-6 | お題 19 | IP SLA が入らないと再現できない（要確認） |
| 14-1 | お題 2 |  |
| 14-2 | お題 4 | MST を rapid-pvst にしたときは、症状が違うことがある（違えば比較シートに書く） |
| 14-3〜14-6 | お題 1 |  |
| 31-1〜31-6 | お題 21 |  |
| 35-1〜35-3 | なし | お題 6 は Packet Tracer 版を作っていない。サンドボックスだけで解く |
| 35-4・35-5 | お題 23 |  |
| 35-6 | なし | お題 44 は Packet Tracer 版を作っていない |

障害を入れる前に、正しい状態のファイル（.pkt）を別の名前で保存しておくと、何度でもやり直せます。

## パケットの見方 2 題（お題 217・272）

お題 217（キャプチャで通信を読む）と 272（通信の流れを 1 台ずつたどる）は、Packet Tracer のシミュレーションモードで同じものを見ます。この 2 題の構成は Packet Tracer 版を作っていないので、**お題 1 の Packet Tracer 版**（NAT とファイアウォールは**お題 45 の Packet Tracer 版**）で見ます。アドレスはサンドボックスと違うので、比べるのは「パケットの種類・順番・フラグ」です。

**シミュレーションモードの使い方**

1. 右下の Realtime を Simulation に切りかえる
2. Simulation Panel の Edit Filters で、見たいプロトコル（ARP・DHCP・DNS・ICMP・TCP・HTTP など）だけを選ぶ
3. 端末で ping などを打ち、Capture/Forward で 1 歩ずつ進める
4. Event List の封筒をクリックすると、OSI Model・Inbound PDU Details・Outbound PDU Details のタブで中身（MAC・IP・TTL・802.1Q のタグ・TCP のフラグ）が見える

**見るもの**（お題 1 の Packet Tracer 版で）

| 確かめること | Packet Tracer でやること | 見るところ |
| --- | --- | --- |
| DHCP（217-2） | PC1 の Command Prompt で `ipconfig /release` → `ipconfig /renew` | Discover・Offer・Request・Ack の 4 つ。最初は送信元 0.0.0.0、宛先 255.255.255.255 |
| ARP（217-3・272-3） | PC1 で `arp -d` → `ping 10.1.100.10` | ARP の要求（Who has）と応答。そのあとの ICMP の宛先 MAC が応答の MAC と同じか |
| DNS（217-4・272-4） | SRV1 の Services → DNS で名前を 1 つ登録し、ADM1 の DNS Server を 10.1.100.10 にして `nslookup <名前>` | UDP 53 番への問い合わせと応答 |
| TCP の 3 ウェイ（217-5・272-5） | PC1 の Web Browser で http://10.1.100.10 を開く | TCP の SYN → SYN+ACK → ACK のあとに HTTP |
| 待ち受けていないポート（217-6・272-9） | SRV1 の Services → HTTP を Off にして、もう一度開く | 相手から RST が返るか（Packet Tracer で同じ形になるかは要確認） |
| TTL と VLAN のタグ（272-1・272-2） | PC1 から `ping 10.1.100.10`（VLAN 10 → VLAN 100） | アクセス SW とコアの間だけ 802.1Q のタグが付く。コアを通ると TTL が 1 減る |
| SPAN（217-1） | HQ-ACC1 で `monitor session 1 source interface Fa0/1` と `destination interface Fa0/24` | 入るかは要確認。Packet Tracer にはキャプチャ用の Sniffer もある（使い方は版による：要確認） |
| 保存と読み込み（217-7） | − | Packet Tracer では pcap を保存できない。「Packet Tracer ではできない」にする |

**お題 45 の Packet Tracer 版で見るもの**

- PAT・static NAT（272-6・272-7）：内の端末から外へ、外の端末から WEB へ ping か Web Browser。ASA で送信元・宛先のアドレスが変わるところを PDU Details で見る
- 外からの ping が止まる（272-12）：ATTACKER から WEB の公開アドレスへ ping。ASA で止まるか
- ACL で行き・帰りが止まる（272-10・272-11）：お題 1 の版に 1 行の ACL を足して試す（終わったら消す）

サンドボックスのシミュレーションモード（シミュレーター）と Packet Tracer のシミュレーションモードは別のものです。画面の作りと出る言葉は同じではないので、中身（どのパケットがどの順番で、どこで止まるか）で比べてください。
