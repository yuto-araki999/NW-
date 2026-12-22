# 無線 LAN 構築ラボ（Catalyst 9800）の共通の値

統合サンドボックスの「無線 LAN」タブ（wlan.html）、資料③、構築手順書、詳細手順書・パラメータシート（Excel）で同じ値を使います。
パスワード・鍵はすべてラボ用の架空の値です（本物の値は書かない）。

## 機器と版

| 機器 | 型番・版 | 役割 | 初期状態 |
| --- | --- | --- | --- |
| WLC1・WLC2 | Catalyst 9800-40（IOS XE 17.12.4、Dublin） | ワイヤレス コントローラー（HA SSO の組） | 工場出荷（hostname WLC）。RP ポートどうしをケーブルでつないである |
| AP-HQ-01・AP-HQ-02 | Catalyst 9120AXI-Q（Wi-Fi 6） | 本社の AP（ローカルモード） | 工場出荷（名前は AP+MAC）。5 GHz ch36・2.4 GHz ch1 の固定が残っている |
| AP-BR-01 | Catalyst 9120AXI-Q | 拠点の AP（FlexConnect） | 工場出荷 |
| CORE | Catalyst 9400（L3） | 本社のコア。各 VLAN の SVI・DHCP | 設定済み（option 43 だけない） |
| ACC-HQ | Catalyst 9200 | 本社のアクセス（AP をつなぐ） | アップリンクだけ設定済み |
| ISE | ISE 3.3 | RADIUS（802.1X） | admin のパスワードだけ設定済み |
| SRV1 | サーバー | 社内のサーバー（DNS・NTP） | 設定済み |
| EDGE・EXT-SRV | ルーター・サーバー | インターネットの代わり | 設定済み |
| BR-RTR・BR-SW | ルーター・L2 スイッチ | 拠点（WAN・DHCP・option 43） | 設定済み（BR-SW の AP のポートだけない） |
| NOTE-STAFF・SALES1・DEV1・GUEST1・NOTE-BR | ノート PC（Wi-Fi 6 AX201） | 端末 | Wi-Fi オン、プロファイルなし |

## アドレスと VLAN

| VLAN | 名前 | サブネット | ゲートウェイ | 使う人・機器 |
| --- | --- | --- | --- | --- |
| 10 | WLC-MGMT | 10.30.10.0/24 | 10.30.10.1（CORE） | WLC の管理。WMI 10.30.10.5、WLC2 の仮の管理 10.30.10.6、RMI 10.30.10.11（chassis 1）・10.30.10.12（chassis 2） |
| 11 | AP | 10.30.11.0/24 | 10.30.11.1 | 本社の AP（DHCP、option 43） |
| 20 | STAFF | 10.30.20.0/24 | 10.30.20.1 | 社員（PSK）。802.1X の既定の VLAN |
| 30 | GUEST | 10.30.30.0/24 | 10.30.30.1 | ゲスト（Web 認証）。DNS は 198.51.100.10 |
| 40 | SALES | 10.30.40.0/24 | 10.30.40.1 | 営業（802.1X、ISE が割り当て） |
| 50 | DEV | 10.30.50.0/24 | 10.30.50.1 | 開発（802.1X、ISE が割り当て） |
| 100 | SERVER | 10.30.100.0/24 | 10.30.100.1 | SRV1 10.30.100.10、ISE 10.30.100.20 |
| 110 | BR-AP | 10.31.110.0/24 | 10.31.110.1（BR-RTR） | 拠点の AP（ネイティブ VLAN） |
| 120 | BR-STAFF | 10.31.120.0/24 | 10.31.120.1 | 拠点の社員（ローカルスイッチング） |
| — | CORE–EDGE | 10.30.255.0/30 | — | CORE .1、EDGE .2 |
| — | CORE–BR-RTR | 10.30.254.0/30 | — | CORE .1、BR-RTR .2 |
| — | インターネット | 198.51.100.0/24 | 198.51.100.1（EDGE） | EXT-SRV 198.51.100.10 |

DHCP option 43：`f104.0a1e.0a05`（f1＝WLC のアドレス、04＝長さ 4 バイト、0a1e0a05＝10.30.10.5）

## ポート

| 機器 | ポート | 相手 | 設定 |
| --- | --- | --- | --- |
| CORE | Gi1/0/1・1/0/2 | WLC1・WLC2 の Te0/0/0 | トランク（許可 10,20,30,40,50） |
| CORE | Gi1/0/3 | ACC-HQ の Gi1/1/1 | トランク（許可 11） |
| CORE | Gi1/0/4・1/0/5 | SRV1・ISE | access VLAN 100 |
| CORE | Gi1/0/7・1/0/8 | EDGE・BR-RTR | ルーテッド |
| ACC-HQ | Gi1/0/1・1/0/2 | AP-HQ-01・AP-HQ-02 | access VLAN 11・portfast（Phase 1 で設定） |
| BR-SW | Fa0/1 | AP-BR-01 | トランク（ネイティブ 110・許可 110,120）（Phase 9 で設定） |
| WLC1・WLC2 | RP | 相手の RP | HA の専用ケーブル |

## WLC

| 項目 | 値 |
| --- | --- |
| ホスト名 | WLC1（組になると 2 台とも WLC1。Standby のプロンプトは使えない） |
| 管理（WMI） | interface Vlan10 10.30.10.5/24、wireless management interface Vlan10、既定ルート 10.30.10.1 |
| ユーザー | admin（privilege 15）・enable secret：Lab#Admin2026 |
| RMI | redun-management interface Vlan10 chassis 1 address 10.30.10.11 chassis 2 address 10.30.10.12 |
| chassis | WLC1：chassis 1・priority 2（Active）、WLC2：chassis 1 renumber 2 → chassis 2・priority 1 |
| 国コード | JP（既定） |

## WLAN・プロファイル・タグ

| WLAN（プロファイル） | ID | SSID | セキュリティ | ポリシープロファイル | VLAN |
| --- | --- | --- | --- | --- | --- |
| STAFF | 1 | LAB-STAFF | WPA2-PSK（Lab#Staff2026） | PP-STAFF（本社）・PP-BR-STAFF（拠点） | 20・BR-STAFF（120、ローカルスイッチング） |
| CORP | 2 | LAB-CORP | WPA2-Enterprise（認証リスト DOT1X-ISE） | PP-CORP（aaa-override） | 20（ISE が 40・50 に上書き） |
| GUEST | 3 | LAB-GUEST | オープン＋Web 認証（認証リスト WEBAUTH-LOCAL、parameter-map global） | PP-GUEST | 30 |

| タグ | 中身 | 付ける AP |
| --- | --- | --- |
| ポリシータグ PT-HQ | STAFF→PP-STAFF、CORP→PP-CORP、GUEST→PP-GUEST | AP-HQ-01・AP-HQ-02 |
| ポリシータグ PT-BR | STAFF→PP-BR-STAFF | AP-BR-01 |
| サイトタグ ST-BR | no local-site、flex-profile FP-BR | AP-BR-01（本社の AP は default-site-tag） |
| Flex プロファイル FP-BR | native-vlan-id 110、vlan-name BR-STAFF → vlan-id 120 | — |

## AAA・ISE・Web 認証

| 項目 | 値 |
| --- | --- |
| RADIUS サーバー | radius server ISE：address ipv4 10.30.100.20 auth-port 1812 acct-port 1813、key Lab#Radius26 |
| サーバーグループ | aaa group server radius ISE-GRP（server name ISE） |
| 802.1X の認証リスト | aaa authentication dot1x DOT1X-ISE group ISE-GRP |
| ISE のネットワークデバイス | WLC（10.30.10.5、共有シークレット Lab#Radius26） |
| ISE のグループとユーザー | SALES：sales01、DEV：dev01（パスワード Lab#User2026） |
| ISE の認可プロファイル | WL-SALES（VLAN SALES）・WL-DEV（VLAN DEV） |
| ISE の認可ルール | Policy Sets › Default：WL-SALES（グループ SALES → WL-SALES）・WL-DEV（DEV → WL-DEV） |
| Web 認証のリスト | aaa authentication login WEBAUTH-LOCAL local、aaa authorization network default local |
| パラメータマップ | parameter-map type webauth global：type webauth、virtual-ip ipv4 192.0.2.1 |
| ゲストのアカウント | user-name guest01：password 0 Lab#Guest2026、type network-user description GUEST guest-user lifetime year 0 month 0 day 1 hour 0 |
| ゲストの ACL（CORE） | ip access-list extended GUEST-IN（bootps を許可 → 10.0.0.0/8 を拒否 → ほかを許可）を interface Vlan30 の in に |

## 確かめる項目（構築ラボの進み具合）

1. Phase 1 スイッチ：AP が 10.30.11.x を取る（ACC-HQ の AP のポート・CORE の option 43）
2. Phase 2 WLC の初期設定：CORE から 10.30.10.5（と 10.30.10.6）に ping が届く、wireless management interface Vlan10
3. Phase 3 冗長化：show chassis で Active と Standby、show redundancy で STANDBY HOT
4. Phase 4 AP の登録：show ap summary で AP-HQ-01・AP-HQ-02 が Registered
5. Phase 5 社員用 SSID：NOTE-STAFF が LAB-STAFF で 10.30.20.x
6. Phase 6 ISE：ネットワークデバイス・ユーザー・認可プロファイル・認可ルール
7. Phase 7 802.1X：SALES1 が 10.30.40.x、DEV1 が 10.30.50.x
8. Phase 8 ゲスト：GUEST1 が Web 認証でログイン、EXT-SRV に届き、SRV1 には届かない
9. Phase 9 拠点の AP：AP-BR-01 が FlexConnect で Registered
10. Phase 9 拠点の端末：NOTE-BR が LAB-STAFF で 10.31.120.x
11. Phase 10 電波：AP-HQ-01・02 の 5 GHz がどちらも自動（DCA）で、別のチャネル
12. Phase 10 切り替え試験：Active を止めても AP は Registered、SALES1 から SRV1 に届く。止めた WLC を戻すと Standby Hot
