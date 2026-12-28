# データセンター（ACI）

データセンターの Cisco ACI（EPG とコントラクト・既存網との L2／L3 接続・サービスグラフ・エンドポイント学習）のお題です。構築のお題 113〜119、障害対応のお題 120〜124。

確かめる項目は、このタブには書かず「試験項目一覧\_データセンターACI.xlsx」（Excel、お題ごとのシート）にまとめています。正常系 56・セキュリティ 11・故障試験 21・直したあとの確認 39、合わせて 127 件。結果・実施日・実施者を書き込めます。

進め方・アドレス設計・共通の値・障害対応の進め方と報告書のひな形は はじめに タブ、設定の答えは 解答例 タブにあります。

構築のお題（113〜119）の最後に、「考えてみよう」（なぜその設定・その順番にするのか）と「変更課題」（要件が変わったときに自分で設定を直す）があります。答えは解答例タブの各お題の最後です。

ACI がはじめての人は、先に ACI 入門 タブ（お題 106〜111）で、ファブリック・論理の部品・アクセスポリシー・コントラクトを 1 段ずつ確かめてから、このタブに進んでください。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 113 データセンターの ACI | EPG とコントラクト、L3Out 2 か所、スパイン・リーフの冗長 | ACI 一式・サーバー 5・ルーター 1 | ★★★ | 3 時間 |
| 114 ACI と既存網の L2 接続 | vPC とアクセスポリシー、L2 だけの BD で既存の VLAN を延長、ゲートウェイの移行と L3Out（OSPF） | ACI 一式・L3 スイッチ 1・サーバー 5 | ★★★ | 3 時間 |
| 115 ACI の L3Out と共有サービス | L3Out 2 か所（OSPF・BGP）、Import のルート制御とトランジット、tenant common の共有サービス（VRF 間の経路漏らし） | ACI 一式・L3 スイッチ 1・ルーター 2・サーバー 4 | ★★★★ | 4 時間 |
| 116 ACI のコントラクトの整理 | vzAny、Preferred Group、Intra EPG Isolation、Taboo、uSeg EPG（IP 属性）、ESG（IP セレクター） | ACI（APIC・スパイン 1・リーフ 2）・Linux 10 | ★★★★ | 3〜4 時間 |
| 117 ACI のサービスグラフと PBR | L4-L7 デバイス、PBR ポリシー、サービスグラフテンプレート、コントラクトへの適用、ASA の経路と ACL、行きと戻りの対称性 | ACI（APIC・スパイン 1・リーフ 2）・ファイアウォール 1（ASA）・Linux 3 | ★★★★ | 3〜4 時間 |
| 118 ACI の BD とエンドポイント学習 | ルーティングする BD と L2 だけの BD、Hardware Proxy と Flood、Limit IP Learning To Subnet、エンドポイントの移動、IP の重複（F3083） | ACI（APIC・スパイン 1・リーフ 2）・ルーター 1・スイッチ 1・Linux 5・PC 2 | ★★★ | 2〜3 時間 |
| 119 ACI の L3Out の経路制御と L2Out | BGP の L3Out、Advertised Externally と L3Out の関連付け、Import の強制、外部 EPG の分類、AS パスのプリペンド、L2Out と外部 EPG | ACI（APIC・スパイン 1・リーフ 2）・ルーター 1・スイッチ 2・Linux 2・PC 2 | ★★★★ | 3〜4 時間 |
| 120 障害対応 ACI | 問い合わせ 6 件：vPC のポリシーグループ、スタティックパスのモードと VLAN、Shared between VRFs、コントラクトの Scope、Import のルート制御 | お題 114・115 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 121 障害対応 ACI のコントラクト | 問い合わせ 6 件：Preferred Group の無効化、vzAny の利用の外れ、広すぎる Taboo、uSeg 属性の打ち間違い、ESG セレクターの打ち間違い、Taboo の付け忘れ | お題 116 の構成（障害入り） | ★★★★ | 2〜3 時間 |
| 122 障害対応 サービスグラフと PBR | 問い合わせ 6 件：provider 側の PBR の付け忘れ（非対称）、PBR の宛先の誤り、デバイスの VLAN がプールの外、FW の ACL、グラフの外れ、交換した FW の経路 | お題 117 の構成（障害入り） | ★★★★ | 2〜3 時間 |
| 123 障害対応 BD とエンドポイント | 問い合わせ 6 件：IP の重複（F3083）、Limit IP Learning のオフ、Unicast Routing のオフ、展開していないポートへの移設、ゲートウェイのポートの削除、VLAN プールの縮小 | お題 118 の構成（障害入り） | ★★★ | 2〜3 時間 |
| 124 障害対応 L3Out と L2Out | 問い合わせ 6 件：BD と L3Out の関連付けの漏れ、相手の AS のプリペンド、Remote AS の打ち間違い、L2Out の Encap の不一致、外部 EPG のコントラクトの漏れ、出してはいけないサブネットの広告 | お題 119 の構成（障害入り） | ★★★★ | 2〜3 時間 |

## お題 113 データセンターの ACI（3 層 Web を EPG とコントラクトで守る）

Web・AP・DB の 3 層アプリを Cisco ACI に載せ、必要な通信だけをコントラクトで開けます（ホワイトリスト）。スパイン・リーフ・外部接続のどれが 1 つ止まっても Web が続き、外からは Web の HTTPS しか見えないことがゴールです。設定は APIC の GUI（APIC1 をダブルクリック）で行います。

*Diagram: 通してよい通信だけをコントラクトで開け、それ以外はすべて落ちる (お題 113 の構成 · EPG とコントラクト、サーバーの置き場所)*

上＝テナント MINATO の EPG とコントラクト（矢印は利用→提供）、下＝サーバーと外部接続の置き場所\
WEB-SVC\
443・ping\
APP-SVC\
8443\
DB-SVC\
5432\
EXT-ALL · 外部 EPG\
WEB · 10.10.10.0/24\
APP · 10.10.20.0/24\
DB · 10.10.30.0/24\
WEB → DB はコントラクトがないので落ちる\
ACI ファブリック\
SPINE201（RR）\
SPINE202（RR）\
LEAF101 · WEB1・APP1\
LEAF102 · WEB2・APP2・DB1\
LEAF103 · 外部接続のみ\
L3Out（OSPF）\
DC-EDGE · EXT 172.16.0.0/24 へ

### 機器と配線

機器：APIC1・SPINE201・SPINE202・LEAF101〜103（パレットの ACI）、WEB1・WEB2・APP1・APP2・DB1（サーバー）、DC-EDGE（ルーター）、EXT（Linux、外の利用者）。テンプレート「お題 113 データセンターの ACI（配置のみ）」を開くと、この表の配線がすべてそろっています。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | APIC1 | eth2-1 | LEAF101 | Ethernet1/24 |
| 2 | APIC1 | eth2-2 | LEAF102 | Ethernet1/24 |
| 3 | LEAF101 | Ethernet1/49 ・ 1/50 | SPINE201 ・ SPINE202 | Ethernet1/1 |
| 4 | LEAF102 | Ethernet1/49 ・ 1/50 | SPINE201 ・ SPINE202 | Ethernet1/2 |
| 5 | LEAF103 | Ethernet1/49 ・ 1/50 | SPINE201 ・ SPINE202 | Ethernet1/3 |
| 6 | LEAF101 | Ethernet1/1 ・ 1/2 | WEB1 ・ APP1 | Ethernet0 |
| 7 | LEAF102 | Ethernet1/1 ・ 1/2 ・ 1/3 | WEB2 ・ APP2 ・ DB1 | Ethernet0 |
| 8 | LEAF103 | Ethernet1/10 | DC-EDGE | Gi0/0 |
| 9 | LEAF102 | Ethernet1/10 | DC-EDGE | Gi0/2 |
| 10 | DC-EDGE | Gi0/1 | EXT | Ethernet0 |

### 要件

冗長化

1. スパイン 2 台はどちらも BGP ルートリフレクター。スパインが 1 台止まってもリーフ間の通信と外部経路の配布が続く
2. WEB と APP は LEAF101・LEAF102 に 1 台ずつ分けて置く（リーフが 1 台止まっても半分が残る）
3. 外部接続（L3Out）は LEAF102 と LEAF103 の 2 か所。どちらが止まっても外から Web に届く

セキュリティ

1. VRF はポリシーを強制（enforced）。コントラクトで許可した通信以外は通さない
2. 外からは WEB の HTTPS と監視用の ping だけ。WEB→APP は TCP 8443、APP→DB は TCP 5432 だけ。WEB から DB へ直接は行けない
3. 外に広告するのは WEB-BD のサブネットだけ。APP・DB のサブネットは外のルーターに載せない
4. VLAN プールは使う範囲だけ、インターフェースセレクターは使うポートだけにする

### パラメータシート

| 機器 | IP アドレス |
| --- | --- |
| WEB1 ・ WEB2 | 10.10.10.11 ・ .12（/24、GW 10.10.10.1） |
| APP1 ・ APP2 | 10.10.20.11 ・ .12（/24、GW 10.10.20.1） |
| DB1 | 10.10.30.11/24、GW 10.10.30.1 |
| DC-EDGE | Gi0/0 10.99.0.2/30、Gi0/2 10.99.0.6/30（どちらも ip ospf network point-to-point）、Gi0/1 172.16.0.1/24 |
| EXT | 172.16.0.10/24、GW 172.16.0.1 |

ファブリックとアクセスポリシー（Fabric タブ・System タブ）：

| 項目 | 値 |
| --- | --- |
| ノード登録（Fabric Membership） | LEAF101＝101 leaf101、LEAF102＝102 leaf102、LEAF103＝103 leaf103、SPINE201＝201 spine201、SPINE202＝202 spine202 |
| BGP Route Reflector | ASN 65010、Route Reflector Nodes は 201・202 |
| VLAN プール | MINATO-VLANS（static、1000〜1099） |
| ドメイン | Physical Domain MINATO-PHYS、L3 Domain MINATO-L3（どちらも MINATO-VLANS） |
| AAEP | MINATO-AAEP（MINATO-PHYS・MINATO-L3） |
| ポリシーグループ | MINATO-SRV、MINATO-L3OUT（どちらも AAEP MINATO-AAEP） |
| セレクター | SRV-PORTS：ノード 101-102、ポート 1-3、MINATO-SRV。L3OUT-PORTS：ノード 102-103、ポート 10、MINATO-L3OUT |

テナント（Tenants タブ）：

| 項目 | 値 |
| --- | --- |
| テナント・VRF | MINATO、VRF PROD（Policy Control Enforcement：enforced） |
| BD | WEB-BD 10.10.10.1/24（Advertised Externally、L3Out L3OUT-CORE を関連付け）、APP-BD 10.10.20.1/24、DB-BD 10.10.30.1/24（この 2 つは外に出さない）。どれも VRF PROD・Unicast Routing |
| アプリケーションプロファイル | 3TIER。EPG は WEB（WEB-BD）・APP（APP-BD）・DB（DB-BD）、ドメインは MINATO-PHYS |
| スタティックポート | WEB：101 eth1/1・102 eth1/1、VLAN 1010。APP：101 eth1/2・102 eth1/2、VLAN 1020。DB：102 eth1/3、VLAN 1030。どれも untagged |
| フィルター | HTTPS（tcp 443）、APP-8443（tcp 8443）、PGSQL（tcp 5432）。icmp は common のものを使う |
| コントラクト | WEB-SVC（サブジェクト https：HTTPS・icmp）を WEB が提供、外部 EPG が利用。APP-SVC（app：APP-8443）を APP が提供、WEB が利用。DB-SVC（db：PGSQL）を DB が提供、APP が利用 |
| L3Out | L3OUT-CORE、VRF PROD、L3 Domain MINATO-L3、OSPF エリア 0。ノード 102（Router ID 10.255.0.102）と 103（10.255.0.103）。インターフェースは 103 eth1/10 routed 10.99.0.1/30 と 102 eth1/10 routed 10.99.0.5/30 |
| 外部 EPG | EXT-ALL：Subnet 0.0.0.0/0、WEB-SVC を利用 |
| DC-EDGE の OSPF | router ospf 1、router-id 10.255.0.1、network 10.99.0.0/29 と 172.16.0.0/24 をエリア 0、Gi0/1 は passive |

### つまずきやすい点

- 登録待ちには、APIC 直結のリーフ → スパイン → 残りのリーフの順にしか現れない。Node ID はキャンバスの名前を見て入れる
- BGP ルートリフレクターがないと、L3Out の経路がほかのリーフに配られず、LEAF101 のサーバーから外へ戻れない
- スタティックポートの VLAN がプールの範囲外だと invalid-vlan のフォルトになる
- BD のサブネットに Advertised Externally を付け、BD に L3Out を関連付けないと外に広告されない
- 外部 EPG にコントラクト（WEB-SVC の利用）がないと、経路があっても外からの通信は落ちる
- コントラクトには向きがある。利用側から提供側へ始まる通信だけが通り、DB から APP へは始められない
- シミュレーターのサーバーは 80 と 443 しか待ち受けない。curl http://アドレス:8443 がすぐに Couldn't connect to server なら「サーバーまで届いた＝コントラクトは通った」、Timed out なら「ファブリックで落ちた」

### 考えてみよう

答えは「解答例」タブのお題 113 の最後にあります。

1. VRF を enforced にして、コントラクトで許可した通信だけを通す（ホワイトリスト）のはなぜですか。ふつうの ACL（ブラックリスト）と比べて何がよいですか。
2. WEB-BD のサブネットだけに Advertised Externally を付け、APP・DB のサブネットを外に広告しないのはなぜですか。
3. スパイン 2 台をどちらも BGP ルートリフレクターにするのはなぜですか。ルートリフレクターがないと、L3Out の経路はどうなりますか。

### 変更課題

外の監視サーバー（EXT の代わり）から、APP1・APP2 の死活監視（ping）をすることになりました。EXT から APP に ping だけが届くようにしてください（APP の HTTPS や DB には外から届かないまま）。

- 確かめ方：DC-EDGE の経路表に 10.10.20.0/24 が載り、EXT から 10.10.20.11・10.10.20.12 に ping が通る。EXT から https://10.10.20.11 は Timed out、DB（10.10.30.11）への経路は載らない
- ヒント：経路を出す（APP-BD のサブネットに Advertised Externally と L3OUT-CORE の関連付け）だけでは通信は通りません。icmp だけのコントラクトを作り、APP が提供・外部 EPG EXT-ALL が利用します

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_データセンターACI.xlsx」の「お題 113」シートにあります。

## お題 114 ACI と既存網の L2 接続（vPC・アクセスポリシー・L2 だけの BD、ゲートウェイの移行）

第 2 データセンター（DC2）の既存網を止めずに、新しく入れる ACI へサーバーを移していきます。第 1 段階では、既存の VLAN 110・120 を L2 だけの BD で ACI に延ばし、既存のコアとは vPC でつなぎます（ゲートウェイは既存のコアのまま）。第 2 段階で VLAN 120 のゲートウェイを ACI に移し、既存網とは L3Out の OSPF で経路を交換します。どちらの段階でも、既存のサーバーと ACI 側のサーバーが同じサブネットのまま通信でき、リーフが 1 台止まっても続くことがゴールです。設定は LEGACY-CORE が CLI、ACI は APIC の GUI（APIC1 をダブルクリック）です。

*Diagram: 既存の VLAN を vPC で ACI に延ばし、ゲートウェイは 2 段階で移す (お題 114 の構成 · LEGACY-CORE と LEAF101・102 の vPC、第 2 段階の L3Out)*

APIC1\
SPINE201\
SPINE202\
vPC ペア（ID 1）\
LEAF101 · NEW-WEB1（VLAN 110）\
LEAF102 · NEW-WEB2（VLAN 110）\
LEAF103 · NEW-DB1（VLAN 120）\
vPC · VLAN 110・120 を Trunk\
第 2 段階の L3Out（OSPF）\
LEGACY-CORE · Po10（LACP）・既存のゲートウェイ\
OLD-WEB1 · VLAN 110\
OLD-DB1 · VLAN 120\
USER1 · VLAN 50\
第 1 段階 · BD は L2 だけ（ルーティングなし） · ゲートウェイは LEGACY-CORE · 第 2 段階 · VLAN 120 の GW（10.11.120.1）を ACI へ

LEGACY-CORE からは LEAF101・102 が 1 台の相手に見え（vPC）、VLAN 110・120 が ACI の中までそのまま延びます。点線は第 2 段階で足す L3Out です。

DC2 のアドレスは 10.11.0.0/16（第 3 オクテット＝ VLAN 番号）。既存網の利用者 USER1 は VLAN 50 にいます。

### 機器と配線

機器：APIC1・SPINE201・SPINE202・LEAF101〜103（パレットの ACI）、LEGACY-CORE（L3 スイッチ。既存のコアで、スタック 2 台の想定で Gi1/0/x と Gi2/0/x）、OLD-WEB1・OLD-DB1（サーバー。既存網）、USER1（PC。既存網の利用者）、NEW-WEB1・NEW-WEB2・NEW-DB1（サーバー。ACI 側）。テンプレート「お題 114 ACI と既存網の L2 接続（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | APIC1 | eth2-1 ・ eth2-2 | LEAF101 ・ LEAF102 | Ethernet1/24 |
| 2 | LEAF101 | Ethernet1/49 ・ 1/50 | SPINE201 ・ SPINE202 | Ethernet1/1 |
| 3 | LEAF102 | Ethernet1/49 ・ 1/50 | SPINE201 ・ SPINE202 | Ethernet1/2 |
| 4 | LEAF103 | Ethernet1/49 ・ 1/50 | SPINE201 ・ SPINE202 | Ethernet1/3 |
| 5 | LEGACY-CORE | Gi1/0/1 ・ Gi2/0/1 | LEAF101 ・ LEAF102 | Ethernet1/1（vPC） |
| 6 | LEGACY-CORE | Gi1/0/2 ・ Gi2/0/2 | LEAF101 ・ LEAF102 | Ethernet1/10（第 2 段階の L3Out） |
| 7 | LEGACY-CORE | Gi1/0/5 ・ 1/0/6 ・ 1/0/7 | OLD-WEB1 ・ OLD-DB1 ・ USER1 | Ethernet0 |
| 8 | LEAF101 ・ LEAF102 | Ethernet1/3 | NEW-WEB1 ・ NEW-WEB2 | Ethernet0 |
| 9 | LEAF103 | Ethernet1/3 | NEW-DB1 | Ethernet0 |

### 要件

移行

1. 第 1 段階：VLAN 110（WEB）と VLAN 120（DB）を ACI に延ばす。BD は L2 だけ（ルーティングなし）で、ゲートウェイは LEGACY-CORE のまま
2. NEW-WEB1・2 は VLAN 110、NEW-DB1 は VLAN 120 に入れ、既存のサーバーと同じサブネットを使う
3. 移行中は VRF のポリシーを強制しない（unenforced）。EPG は VLAN と 1 対 1
4. 第 2 段階：VLAN 120 のゲートウェイ（10.11.120.1）を ACI に移す。LEGACY-CORE の Vlan120 は止め、既存網とは L3Out の OSPF で経路を交換する

冗長化

1. LEGACY-CORE とは LEAF101・102 の vPC（LACP）。片方の線やリーフが止まっても続く
2. NEW-WEB は 2 台を別のリーフに置く。L3Out もリーフ 2 台に 1 本ずつ

運用

1. VLAN プールは使う範囲（100〜199）だけ、インターフェースセレクターは使うポートだけ
2. vPC 用・サーバー用・L3Out 用でポリシーグループを分ける

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| OLD-WEB1 ・ NEW-WEB1 ・ NEW-WEB2 | 10.11.110.11 ・ .21 ・ .22（/24、GW 10.11.110.1） |
| OLD-DB1 ・ NEW-DB1 | 10.11.120.11 ・ .21（/24、GW 10.11.120.1） |
| USER1 | 10.11.50.21/24、GW 10.11.50.1 |
| LEGACY-CORE | Vlan50 10.11.50.1、Vlan110 10.11.110.1、Vlan120 10.11.120.1（どれも /24。Vlan120 は第 2 段階で shutdown）。第 2 段階：Loopback0 10.11.254.1、Gi1/0/2 10.11.255.2/30、Gi2/0/2 10.11.255.6/30 |

LEGACY-CORE（CLI。共通の値も入れる）：

| 項目 | 値 |
| --- | --- |
| VLAN と STP | 50 USER、110 WEB、120 DB。spanning-tree mode rapid-pvst |
| ACI 向け（vPC） | Gi1/0/1・Gi2/0/1 を channel-group 10 mode active。物理ポートと Port-channel10 はトランク（allowed vlan 110,120、nonegotiate） |
| サーバーと利用者 | Gi1/0/5 VLAN 110、Gi1/0/6 VLAN 120、Gi1/0/7 VLAN 50（access、portfast） |
| OSPF（第 2 段階） | プロセス 1、router-id 10.11.254.1、passive-interface default（Gi1/0/2・Gi2/0/2 だけ隣接、どちらも no switchport と point-to-point）、network 10.11.0.0 0.0.255.255 area 0。認証はなし（サンドボックスの L3Out が OSPF の認証に未対応のため、この区間は共通の値の例外） |

ファブリックとアクセスポリシー（Fabric タブ・System タブ）：

| 項目 | 値 |
| --- | --- |
| ノード登録 | LEAF101＝101 leaf101、LEAF102＝102 leaf102、LEAF103＝103 leaf103、SPINE201＝201 spine201、SPINE202＝202 spine202 |
| BGP Route Reflector | ASN 65030、Route Reflector Nodes は 201・202 |
| vPC | Explicit VPC Protection Groups：LEAF101-102、ID 1、ノード 101・102 |
| VLAN プール | DC2-VLANS（static、100〜199） |
| ドメイン | Physical Domain DC2-PHYS、L3 Domain DC2-L3（どちらも DC2-VLANS） |
| AAEP | DC2-AAEP（DC2-PHYS・DC2-L3） |
| ポリシーグループ | VPC-LEGACY-CORE（VPC Interface、LACP Active）、SRV-ACCESS（Leaf Access Port）。第 2 段階で L3OUT-PORTS（Leaf Access Port）。どれも AAEP は DC2-AAEP |
| セレクター | LEGACY-VPC：ノード 101-102、ポート 1、VPC-LEGACY-CORE。SRV-PORTS：ノード 101-103、ポート 3-8、SRV-ACCESS。第 2 段階で L3OUT-PORTS：ノード 101-102、ポート 10、L3OUT-PORTS |

テナント（Tenants タブ）：

| 項目 | 値 |
| --- | --- |
| テナント・VRF | MINATO-DC、VRF MIGRATION（Policy Control Enforcement：unenforced） |
| BD（第 1 段階） | BD-VLAN110・BD-VLAN120。どちらも VRF MIGRATION、Unicast Routing なし、L2 Unknown Unicast：Flood、ARP Flooding あり、サブネットなし |
| アプリケーションプロファイル | LEGACY。EPG は VLAN110（BD-VLAN110）・VLAN120（BD-VLAN120）、ドメインは DC2-PHYS |
| スタティックパス | VLAN110：Virtual Port Channel（101-102、VPC-LEGACY-CORE）VLAN 110 Trunk、101 eth1/3 と 102 eth1/3 は VLAN 110 Access (Untagged)。VLAN120：Virtual Port Channel（同上）VLAN 120 Trunk、103 eth1/3 は VLAN 120 Access (Untagged) |
| BD-VLAN120（第 2 段階） | Unicast Routing あり、L2 Unknown Unicast：Hardware Proxy、サブネット 10.11.120.1/24（Advertised Externally）、L3Out L3OUT-LEGACY を関連付け |
| L3Out（第 2 段階） | L3OUT-LEGACY、VRF MIGRATION、L3 Domain DC2-L3、OSPF エリア 0。ノード 101（Router ID 10.11.254.101）・102（10.11.254.102）。101 eth1/10 routed 10.11.255.1/30、102 eth1/10 routed 10.11.255.5/30。外部 EPG LEGACY-ALL：0.0.0.0/0 |

### 進める順番

1. LEGACY-CORE：共通の値・VLAN・SVI・サーバーのポート → ACI 向けの Po10（この時点では相手がいないので束ねられない）
2. APIC：ノード登録 → BGP Route Reflector → Explicit VPC Protection Group
3. アクセスポリシー：VLAN プール → ドメイン → AAEP → ポリシーグループ → セレクター（ここで Po10 が束ねられる）
4. テナント：VRF → L2 だけの BD → EPG とスタティックパス → 第 1 段階の確認項目
5. 第 2 段階：L3Out 用のポリシーグループとセレクター → L3Out → LEGACY-CORE の Vlan120 を shutdown し OSPF を入れる → BD-VLAN120 にルーティングとサブネット

### つまずきやすい点

- vPC のポリシーグループを Leaf Access Port で作ると、リーフ 2 台が別々の相手に見え、LEGACY-CORE の Po10 が束ねられない（I や s）。Type は VPC Interface。EPG のパスにもフォルトが出る
- vPC は Explicit VPC Protection Group（101 と 102 のペア）がないと上がらない
- vPC につなぐスタティックパスは Path Type「Virtual Port Channel」でノード 101-102 とポリシーグループを選ぶ。Port（101 eth1/1）で指定するとフォルトになる
- スタティックパスの VLAN がプールの範囲外だと invalid-vlan のフォルト
- 既存網とのトランクはタグ付き（Trunk）、サーバーは Access (Untagged)。サーバーを Trunk にすると、タグなしのフレームが EPG に入らない
- L2 だけの BD は、ACI がまだ知らない既存側の MAC にも届くよう L2 Unknown Unicast を Flood、ARP Flooding を有効にする（実機の推奨。サンドボックスでは Hardware Proxy のままでも届く）
- ゲートウェイを移すときは、既存側の SVI を止めてから BD にサブネットを入れる。両方が生きていると同じアドレスが 2 か所にあり、LEGACY-CORE に DUPADDR のログが出る

### 考えてみよう

答えは「解答例」タブのお題 114 の最後にあります。

1. 第 1 段階で、BD を L2 だけ（ルーティングなし）にして、ゲートウェイを LEGACY-CORE に残したのはなぜですか。
2. 移行中に VRF を unenforced（ポリシーを強制しない）にしたのはなぜですか。
3. LEGACY-CORE とのつなぎを vPC（LACP）にしたのはなぜですか。

### 変更課題

第 3 段階として、VLAN 110（WEB）のゲートウェイ 10.11.110.1 も ACI に移してください。LEGACY-CORE の Vlan110 は止め、既存網とは L3Out（OSPF）で経路を交換します。

- 確かめ方：LEGACY-CORE の `show ip route 10.11.110.0` が OSPF（10.11.255.1 と 10.11.255.5 経由）。USER1 から NEW-WEB1（10.11.110.21）と OLD-WEB1（10.11.110.11）に ping が通る。NEW-WEB2 から USER1 と NEW-DB1 にも通る
- ヒント：LEGACY-CORE で interface Vlan110 → shutdown。APIC で BD-VLAN110 を Unicast Routing オン、サブネット 10.11.110.1/24（Advertised Externally）、Associated L3 Outs に L3OUT-LEGACY。第 2 段階の BD-VLAN120 と同じ形です

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_データセンターACI.xlsx」の「お題 114」シートにあります。

## お題 115 ACI の L3Out と共有サービス（経路制御・トランジット・VRF 間の通信）

第 3 データセンター（DC3）の ACI に、本社キャンパスと WAN（インターネット）の 2 つの L3Out をつなぎ、経路の出し入れを絞ります。本番（PROD）と開発（DEV）は別のテナント・VRF に分け、DNS と NTP だけは tenant common の共有サービスとして両方から使わせます（VRF 間の経路漏らし）。外から見えるのは Web の HTTPS だけ、開発環境は共有サービスのほかにはどこにも出られず、キャンパスのインターネット通信は ACI を通り抜けて WAN に出る（トランジット）ことがゴールです。

*Diagram: 外から見えるのは BD-WEB だけ、VRF をまたぐのは共有サービスだけ (お題 115 の構成 · L3Out 2 つと VRF 3 つ、共有サービスへの経路漏らし)*

CAMPUS-CORE · 10.1.0.0/16（OSPF）\
WAN-RTR · AS 65100・デフォルト\
ISP · INET-HOST\
ACI ファブリック（AS 65040）\
L3OUT-CAMPUS（OSPF） · 受ける：10.1.0.0/16 · 出す：BD-WEB・0.0.0.0/0\
L3OUT-WAN（BGP） · 受ける：0.0.0.0/0 だけ（Import） · 出す：BD-WEB・10.1.0.0/16\
トランジット\
VRF PROD（テナント PROD）\
common:SHARED\
VRF DEV\
WEB1 · 10.12.40.0/24 · 外へ出す\
APP1 · 10.12.41.0/24 · 外へ出さない\
SHR1 · 10.12.99.0/24 · DNS・NTP\
DEV1 · 10.12.50.0/24 · 共有サービスだけ\
SHARED-SVC（Scope：Global）で PROD と DEV から SHR1 へ。経路は Shared between VRFs で漏らす

L3Out はどちらも VRF PROD にあり、キャンパスと WAN の間の通信は ACI を通り抜けます。DEV から出られるのは SHR1 だけです。

DC3 のアドレスは 10.12.0.0/16。キャンパスは東京本社の 10.1.0.0/16 で、VLAN 10（SALES）と VLAN 20（DEV）の 2 つを CAMPUS-CORE 1 台で代用します。ISP は社外の機器なので、下の設定をそのまま入れます。

### 機器と配線

機器：APIC1・SPINE201・SPINE202・LEAF101〜103（パレットの ACI）、CAMPUS-CORE（L3 スイッチ。本社のコアの代わり）、CAMPUS-PC1・CAMPUS-PC2（PC）、WAN-RTR・ISP（ルーター）、INET-HOST（Linux。インターネットの利用者）、WEB1・APP1・DEV1・SHR1（サーバー。SHR1 は DNS と NTP）。テンプレート「お題 115 ACI の L3Out と共有サービス（配置のみ）」を開くと配線までそろいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | APIC1 | eth2-1 ・ eth2-2 | LEAF101 ・ LEAF102 | Ethernet1/24 |
| 2 | LEAF101 | Ethernet1/49 ・ 1/50 | SPINE201 ・ SPINE202 | Ethernet1/1 |
| 3 | LEAF102 | Ethernet1/49 ・ 1/50 | SPINE201 ・ SPINE202 | Ethernet1/2 |
| 4 | LEAF103 | Ethernet1/49 ・ 1/50 | SPINE201 ・ SPINE202 | Ethernet1/3 |
| 5 | CAMPUS-CORE | Gi1/0/1 ・ Gi2/0/1 | LEAF101 ・ LEAF102 | Ethernet1/10 |
| 6 | WAN-RTR | Gi0/0 ・ Gi0/1 | LEAF101 ・ LEAF102 | Ethernet1/11 |
| 7 | WAN-RTR | Gi0/2 | ISP | Gi0/0 |
| 8 | ISP | Gi0/1 | INET-HOST | Ethernet0 |
| 9 | CAMPUS-CORE | Gi1/0/5 ・ Gi1/0/6 | CAMPUS-PC1 ・ CAMPUS-PC2 | Ethernet0 |
| 10 | LEAF103 | Ethernet1/3 ・ 1/4 ・ 1/5 ・ 1/6 | WEB1 ・ APP1 ・ DEV1 ・ SHR1 | Ethernet0 |

### 要件

経路

1. キャンパスとは OSPF（L3OUT-CAMPUS）、WAN とは eBGP（L3OUT-WAN。ファブリックは AS 65040、WAN-RTR は AS 65100）。どちらもリーフ 2 台に 1 本ずつ
2. 外に出す DC の経路は BD-WEB（10.12.40.0/24）だけ。APP・DEV・共有サービスのサブネットは出さない
3. WAN からはデフォルトルートだけを取り込む（Import のルート制御を強制）。WAN が持つほかの経路（192.0.2.0/24 など）はファブリックに入れない
4. キャンパスのインターネット通信は ACI を通り抜けて WAN へ（トランジット）。キャンパスにはデフォルトを、WAN にはキャンパスの経路（10.1.0.0/16 の中のすべて）を渡す

VRF とテナント

1. 本番（テナント PROD、VRF PROD）と開発（テナント DEV、VRF DEV）は別の VRF。お互いには届かない
2. DNS と NTP は tenant common の共有サービス（VRF SHARED の SHR1）。PROD と DEV の両方から使える

セキュリティ

1. どの VRF もポリシーを強制（enforced）
2. 外（キャンパス・インターネット）から見えるのは WEB の HTTPS と ping だけ。WEB → APP は TCP 8443 だけ
3. 共有サービスは DNS（udp・tcp 53）・NTP（udp 123）・ping だけ。SHR1 の側から利用者へは通信を始められない
4. DEV はインターネットにも本番にも出られない。WEB からもインターネットへは始められない

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| WEB1 ・ APP1 ・ DEV1 | 10.12.40.11 ・ 10.12.41.11 ・ 10.12.50.11（/24、GW はそれぞれの .1） |
| SHR1 | 10.12.99.10/24、GW 10.12.99.1 |
| CAMPUS-PC1 ・ CAMPUS-PC2 | 10.1.10.21 ・ 10.1.20.21（/24、GW .1） |
| INET-HOST | 198.51.100.10/24、GW 198.51.100.1 |
| CAMPUS-CORE | Vlan10 10.1.10.1/24、Vlan20 10.1.20.1/24、Loopback0 10.0.255.31、Gi1/0/1 10.12.252.2/30、Gi2/0/1 10.12.252.6/30（no switchport、point-to-point）。Gi1/0/5 は VLAN 10、Gi1/0/6 は VLAN 20 のアクセス |
| WAN-RTR | Gi0/0 10.12.253.2/30、Gi0/1 10.12.253.6/30、Gi0/2 203.0.113.2/30 |

CAMPUS-CORE と WAN-RTR（CLI。共通の値も入れる）：

| 項目 | 値 |
| --- | --- |
| CAMPUS-CORE の OSPF | プロセス 1、router-id 10.0.255.31、passive-interface default（Gi1/0/1・Gi2/0/1 だけ隣接）、network 10.1.0.0/16・10.0.255.31/32・10.12.252.0/29 をエリア 0。認証はなし（L3Out が未対応のため共通の値の例外） |
| WAN-RTR の BGP | router bgp 65100、bgp router-id 10.0.255.41、neighbor 10.12.253.1 と 10.12.253.5 は remote-as 65040。network 0.0.0.0 mask 0.0.0.0、192.0.2.0 mask 255.255.255.0、203.0.113.0 mask 255.255.255.252 |
| WAN-RTR の静的ルート | ip route 0.0.0.0 0.0.0.0 203.0.113.1、ip route 192.0.2.0 255.255.255.0 Null0（WAN 側のほかの経路の代わり。ファブリックには入れない） |

ファブリックとアクセスポリシー：

| 項目 | 値 |
| --- | --- |
| ノード登録 | 101 leaf101、102 leaf102、103 leaf103、201 spine201、202 spine202 |
| BGP Route Reflector | ASN 65040、Route Reflector Nodes は 201・202 |
| VLAN プール・ドメイン・AAEP | DC3-VLANS（static、100〜199）、Physical Domain DC3-PHYS、L3 Domain DC3-L3、AAEP DC3-AAEP（両方のドメイン） |
| ポリシーグループ | SRV-ACCESS、L3OUT-PORTS（どちらも Leaf Access Port、AAEP DC3-AAEP） |
| セレクター | SRV-PORTS：ノード 103、ポート 3-8、SRV-ACCESS。L3OUT-PORTS：ノード 101-102、ポート 10-11、L3OUT-PORTS |

テナント common（共有サービス）：

| 項目 | 値 |
| --- | --- |
| VRF・BD | VRF SHARED（enforced）。BD-SHARED（VRF SHARED、Unicast Routing、サブネット 10.12.99.1/24 Shared between VRFs） |
| フィルター | DNS（udp 53・tcp 53）、NTP（udp 123）。icmp は common にあるもの |
| コントラクト | SHARED-SVC、Scope：Global、サブジェクト svc（DNS・NTP・icmp） |
| EPG | アプリケーションプロファイル SERVICES、EPG SHARED-SVC（BD-SHARED、DC3-PHYS、103 eth1/6 VLAN 149 Access (Untagged)）。SHARED-SVC を提供。EPG にもサブネット 10.12.99.1/24（Shared between VRFs） |

テナント PROD と DEV：

| 項目 | 値 |
| --- | --- |
| PROD の VRF・BD | VRF PROD（enforced）。BD-WEB 10.12.40.1/24（Advertised Externally・Shared between VRFs、L3Out は L3OUT-CAMPUS と L3OUT-WAN）、BD-APP 10.12.41.1/24（Shared between VRFs だけ） |
| PROD の EPG | アプリケーションプロファイル SHOP。WEB（BD-WEB、103 eth1/3 VLAN 110）：WEB-HTTPS を提供、APP-API と SHARED-SVC を利用。APP（BD-APP、103 eth1/4 VLAN 120）：APP-API を提供、SHARED-SVC を利用。どちらも DC3-PHYS、Access (Untagged) |
| PROD のフィルターとコントラクト | HTTPS（tcp 443）、API（tcp 8443）。WEB-HTTPS（web：HTTPS・icmp）、APP-API（api：API）、INET-ACCESS（any：default） |
| L3OUT-CAMPUS | VRF PROD、L3 Domain DC3-L3、OSPF エリア 0。ノード 101（Router ID 10.12.254.101）・102（10.12.254.102）。101 eth1/10 routed 10.12.252.1/30、102 eth1/10 routed 10.12.252.5/30 |
| 外部 EPG CAMPUS-USERS | 10.1.0.0/16（External Subnets for External EPG）、0.0.0.0/0（Export Route Control Subnet）。WEB-HTTPS と INET-ACCESS を利用 |
| L3OUT-WAN | VRF PROD、L3 Domain DC3-L3、BGP、Route Control Enforcement：Import。ノード 101・102（Router ID は同上）。101 eth1/11 routed 10.12.253.1/30（ピア 10.12.253.2、AS 65100）、102 eth1/11 routed 10.12.253.5/30（ピア 10.12.253.6、AS 65100） |
| 外部 EPG WAN-ALL | 0.0.0.0/0（External Subnets for External EPG と Import Route Control Subnet）、10.1.0.0/16（Export Route Control Subnet と Aggregate）。INET-ACCESS を提供、WEB-HTTPS を利用 |
| DEV | VRF DEV（enforced）。BD-DEV 10.12.50.1/24（Shared between VRFs）。アプリケーションプロファイル TEST、EPG DEV（BD-DEV、DC3-PHYS、103 eth1/5 VLAN 130 Access (Untagged)）。SHARED-SVC を利用 |

### ISP の設定（そのまま投入）

```
hostname ISP
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 ip address 198.51.100.1 255.255.255.0
 no shutdown
ip route 10.0.0.0 255.0.0.0 203.0.113.2
```

### 進める順番

1. CAMPUS-CORE・WAN-RTR・ISP（この時点では隣接はできない）
2. APIC：ノード登録 → BGP Route Reflector → アクセスポリシー
3. tenant common：VRF SHARED・BD-SHARED・フィルター・SHARED-SVC（Global）・EPG SHARED-SVC
4. テナント PROD：VRF・BD・フィルター・コントラクト・EPG → L3OUT-CAMPUS → L3OUT-WAN と外部 EPG
5. テナント DEV → 確認項目

### つまずきやすい点

- 共有サービスのコントラクトの Scope を VRF（既定）のままにすると、ほかの VRF から使えず、経路も漏れない。テナントをまたぐなら Global
- 利用側の BD のサブネットに Shared between VRFs がないと、共有サービスの VRF に戻りの経路ができない（行きの経路はあるのに返事が戻らない）
- 提供側（SHR1）のサブネットは EPG にも置き、Shared between VRFs を付ける
- Route Control Enforcement の Import をオンにすると、外部 EPG で Import Route Control Subnet にした経路しか入らない。0.0.0.0/0 に付け忘れるとデフォルトがなくなり、インターネットからの通信の戻り道もなくなる
- 外部 EPG の分類（External Subnets for External EPG）にキャンパスの 10.1.0.0/16 がないと、経路はあってもキャンパスからの通信はコントラクトで落ちる
- 別の L3Out から受けた経路を外に出すのは Export Route Control Subnet。10.1.0.0/16 に Aggregate を付けないと、ちょうど 10.1.0.0/16 の経路しか出ず、/24 は出ない
- BD のサブネットを外に出すには、Advertised Externally と BD への L3Out の関連付けの両方が要る
- サーバーは 80 と 443 しか待ち受けない。curl http://10.12.99.10:53 がすぐに Couldn't connect to server なら「届いている」、Timed out なら「ファブリックで落ちた」

### 考えてみよう

答えは「解答例」タブのお題 115 の最後にあります。

1. WAN からの経路の取り込みで、Import のルート制御を強制したのはなぜですか。
2. 共有サービス（SHR1）を tenant common の VRF SHARED に置き、PROD と DEV の両方から使えるようにしたのはなぜですか。
3. キャンパスのインターネット通信が ACI を通り抜ける（トランジット）とき、外部 EPG のサブネットの印（External Subnets for External EPG、Export Route Control Subnet）は、それぞれ何に使われますか。

### 変更課題

保守のため、キャンパスから APP1 の TCP 8443 に直接つなげるようにします。BD-APP のサブネット（10.12.41.0/24）をキャンパス（L3OUT-CAMPUS）にだけ出し、外部 EPG CAMPUS-USERS から APP の API を使えるようにしてください。WAN には出しません。

- 確かめ方：CAMPUS-CORE の `show ip route 10.12.41.0` が OSPF。WAN-RTR の `show ip bgp` に 10.12.41.0/24 はない。CAMPUS-PC1 の `curl http://10.12.41.11:8443` が、変える前は Timed out（ACI が止める）、変えたあとは Couldn't connect（APP1 まで届き、APP1 がすぐに断る。サンドボックスの APP1 は 8443 のアプリを動かしていません）
- ヒント：BD-APP のサブネットに Advertised Externally、BD-APP の Associated L3 Outs に L3OUT-CAMPUS、CAMPUS-USERS の Consumed Contracts に APP-API。どれか 1 つでも欠けると届きません

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_データセンターACI.xlsx」の「お題 115」シートにあります。

## お題 116 ACI のコントラクトを整理する（vzAny・Preferred Group・Intra EPG Isolation・Taboo・uSeg EPG・ESG）

EC サイトのテナント MINATO-EC は、EPG が増えるたびにコントラクトを足してきたため、どの EPG の間で何が通るのかが分かりにくくなっています。そこで、コントラクトのほかの仕組みも使って整理し直します。ping のように VRF の全員に許す通信は vzAny にまとめます。運用端末と DB の間はコントラクトを書かずに Preferred Group にします。同じ EPG の Web サーバーどうしは Intra EPG Isolation で隔離します。telnet は Taboo で止め、ほかのどの許可よりも先に捨てます。旧 DB サーバー DB-OLD は、アドレスで uSeg EPG に切り出して隔離します。決済系の VRF PCI では、同じ EPG にいるサーバーを ESG（Endpoint Security Group）で役割ごとに分けます。

*Diagram: VRF の中の通信を、コントラクト以外の仕組みも使って整理する (お題 116 の構成：VRF PROD はコントラクト・vzAny・Preferred Group・隔離・Taboo・uSeg EPG で、VRF PCI は ESG で整理する)*

VRF PROD：enforced・Preferred Group 有効・vzAny が COMMON-ICMP を提供と利用\
VRF PCI：EPG PCI-SRV（PAY1・PAY2・LOG1・TEMP）の中を ESG で分ける\
EPG WEB · WEB1・WEB2 は互いに隔離\
EPG APP · APP1・Taboo\
EPG DB · DB1・Preferred・Taboo\
EPG MGMT · OPS・Preferred\
uSeg EPG · DB-QUARANTINE（DB-OLD）\
ESG PAY-ESG · PAY1 .11・PAY2 .12（IP セレクタ）\
ESG LOG-ESG · LOG1 .20\
TEMP .30 · どの ESG にも入らない\
WEB → APP：WEB-TO-APP（http）\
APP → DB：APP-TO-DB（3306）\
DB と MGMT：Preferred Group（コントラクトなし）\
IP 10.79.30.66/32 で\
DB から切り出す\
コントラクトなし\
LOG-WEB\
Taboo NO-TELNET：APP と DB あての telnet（23）は、ほかのどの許可よりも先に捨てる\
ESG のメンバーは ESG のコントラクトで判定され、元の EPG（PCI-SRV）のコントラクトは使われない

| 仕組み | 何をまとめるか | 書く場所 | 使いどころ |
| --- | --- | --- | --- |
| vzAny | VRF の中のすべての EPG（外部 EPG を含む） | VRF の EPG Collection for VRF | ping・DNS など全員に許す通信。コントラクトの数を減らす |
| Preferred Group | Include にした EPG どうし | VRF で Enabled、EPG で Include | 管理系など、互いに自由に通信してよいグループ |
| Intra EPG Isolation | 同じ EPG の中 | EPG で Enforced | 同じ役割のサーバーどうしを話させない（横への広がりを防ぐ） |
| Taboo | その EPG あての特定の通信 | Taboo コントラクトを EPG に付ける | 何があっても止めたい通信（ほかの許可より先に判定） |
| uSeg EPG | IP などの属性に合う端末 | ベースの EPG と同じ BD に作る | 同じサブネット・同じポートのまま、一部の端末だけ扱いを変える |
| ESG | IP や EPG で選んだ端末（BD・EPG をまたげる） | アプリケーションプロファイルの下 | セキュリティの単位をネットワークの単位（EPG）から切り離す |

### 機器と配線

機器：APIC1、SPINE201、LEAF101・LEAF102（ACI ファブリック）、WEB1・WEB2・APP1（Rocky Linux。httpd）、DB1・DB-OLD（Rocky Linux。MariaDB）、OPS（Rocky Linux。運用端末）、PAY1・PAY2（Rocky Linux。決済サーバー）、LOG1（Rocky Linux。httpd でログを受ける）、TEMP（Rocky Linux。一時的に置いた検証用サーバー）。テンプレート「お題 116 ACI のコントラクトの整理（vzAny・Taboo・ESG）（配置のみ）」を開くと、配線・サーバーのアドレス・サーバーの準備までそろいます。APIC は初期状態です。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | APIC1 | eth2-1 ・ eth2-2 | LEAF101 ・ LEAF102 | Ethernet1/24 |
| 2 | LEAF101 ・ LEAF102 | Ethernet1/49 | SPINE201 | Ethernet1/1 ・ Ethernet1/2 |
| 3 | LEAF101 | Ethernet1/3 ・ Ethernet1/4 ・ Ethernet1/6 ・ Ethernet1/7 ・ Ethernet1/10 | WEB1 ・ APP1 ・ PAY1 ・ LOG1 ・ OPS | Ethernet0 |
| 4 | LEAF102 | Ethernet1/3 ・ Ethernet1/4 ・ Ethernet1/5 ・ Ethernet1/6 ・ Ethernet1/7 | WEB2 ・ DB1 ・ DB-OLD ・ PAY2 ・ TEMP | Ethernet0 |

### 要件

ファブリックと本番の VRF（PROD）

1. ファブリック MINATO-DC3：LEAF101（ノード 101）・LEAF102（102）・SPINE201（201）。BGP Route Reflector は AS 65079、スパイン 201
2. WEB → APP は http（80）だけ、APP → DB は MySQL（3306）だけ。どちらもふつうのコントラクトで許可する
3. VRF PROD のどの EPG の間でも ping が通る。EPG ごとにコントラクトを足さず、vzAny に 1 つだけ付ける
4. WEB1 と WEB2 は同じ EPG WEB にいるが、互いに通信できない（ping も http も）
5. 運用端末 OPS（EPG MGMT）と DB は、コントラクトなしで自由に通信できる。APP や WEB はこのグループに入れない
6. APP と DB あての telnet（23）は、ほかの許可（Preferred Group を含む）があっても必ず止める
7. 旧 DB サーバー DB-OLD（10.79.30.66）は DB1 と同じ BD・同じ EPG のポートにいるが、uSeg EPG DB-QUARANTINE に分類して隔離する（ping だけは監視のために通す）

決済系の VRF（PCI）

1. VRF PCI は PROD と別の VRF。EPG PCI-SRV にサーバー 4 台がいる
2. PAY1・PAY2 は ESG PAY-ESG、LOG1 は ESG LOG-ESG に、IP アドレスで入れる。PAY-ESG から LOG-ESG へは http と ping だけ（LOG1 からは始められない）
3. TEMP はどの ESG にも入れない。PAY・LOG のどちらとも通信できない

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| WEB1 ・ WEB2 | 10.79.10.11 ・ 10.79.10.12（/24、GW 10.79.10.1） |
| APP1 | 10.79.20.11/24（GW 10.79.20.1） |
| DB1 ・ DB-OLD | 10.79.30.11 ・ 10.79.30.66（/24、GW 10.79.30.1） |
| OPS | 10.79.99.10/24（GW 10.79.99.1） |
| PAY1 ・ PAY2 ・ LOG1 ・ TEMP | 10.79.50.11 ・ .12 ・ .20 ・ .30（/24、GW 10.79.50.1） |

ファブリックとアクセスポリシー：

| 項目 | 値 |
| --- | --- |
| ノード登録 | 101 leaf101、102 leaf102、201 spine201。ファブリック名 MINATO-DC3 |
| BGP Route Reflector | ASN 65079、Route Reflector Nodes は 201 |
| VLAN プール・ドメイン・AAEP | EC-VLANS（static、100〜199）、Physical Domain EC-PHYS、AAEP EC-AAEP |
| ポリシーグループ・セレクター | SRV-ACCESS（Leaf Access Port、AAEP EC-AAEP）。SRV-PORTS：ノード 101-102、ポート 3-10、SRV-ACCESS |

テナント MINATO-EC：

| 項目 | 値 |
| --- | --- |
| VRF | PROD（enforced、Preferred Group：Enabled、vzAny は COMMON-ICMP を提供と利用）、PCI（enforced） |
| BD（VRF PROD） | WEB-BD 10.79.10.1/24、APP-BD 10.79.20.1/24、DB-BD 10.79.30.1/24、MGMT-BD 10.79.99.1/24 |
| BD（VRF PCI） | PCI-BD 10.79.50.1/24 |
| フィルター | HTTP（tcp 80）、MYSQL（tcp 3306）、ICMP（icmp）、TELNET（tcp 23） |
| コントラクト（Scope は VRF） | WEB-TO-APP（http：HTTP）、APP-TO-DB（mysql：MYSQL）、COMMON-ICMP（icmp：ICMP）、LOG-WEB（web：HTTP・ICMP） |
| Taboo コントラクト | NO-TELNET（TELNET） |
| アプリケーションプロファイル EC | WEB（WEB-BD、101・102 eth1/3 VLAN 110、WEB-TO-APP を利用、Intra EPG Isolation：Enforced）、APP（APP-BD、101 eth1/4 VLAN 120、WEB-TO-APP を提供、APP-TO-DB を利用、Taboo NO-TELNET）、DB（DB-BD、102 eth1/4・eth1/5 VLAN 130、APP-TO-DB を提供、Preferred Group Member：Include、Taboo NO-TELNET）、MGMT（MGMT-BD、101 eth1/10 VLAN 199、Preferred Group Member：Include）。どれも EC-PHYS、Access (Untagged) |
| uSeg EPG | DB-QUARANTINE（アプリケーションプロファイル EC、DB-BD、EC-PHYS、uSeg 属性 IP 10.79.30.66/32、コントラクトなし） |
| アプリケーションプロファイル PCI | EPG PCI-SRV（PCI-BD、EC-PHYS、101・102 の eth1/6・eth1/7 VLAN 150、Access (Untagged)、コントラクトなし） |
| ESG（アプリケーションプロファイル PCI） | PAY-ESG（VRF PCI、IP セレクター 10.79.50.11/32・10.79.50.12/32、LOG-WEB を利用）、LOG-ESG（VRF PCI、IP セレクター 10.79.50.20/32、LOG-WEB を提供） |

サーバーの準備（済み）：WEB1・WEB2・APP1・LOG1 は httpd（80）、DB1・DB-OLD は MariaDB（3306）。どのサーバーも SSH（22）を受け付けます。このサンドボックスの uSeg EPG は、同じ BD の EPG にいる端末を IP 属性で分類します（uSeg EPG にスタティックポートは要りません）。

### 進める順番

1. APIC：ノード登録 → BGP Route Reflector → アクセスポリシー
2. テナント MINATO-EC：VRF・BD・フィルター・コントラクト → EPG WEB・APP・DB・MGMT。WEB1 → APP1 の http と APP1 → DB1 の MySQL を確かめる
3. VRF PROD の vzAny に COMMON-ICMP。どの EPG の間でも ping が通ることを確かめる
4. Preferred Group（VRF で Enabled、DB と MGMT で Include）→ Intra EPG Isolation（WEB）→ Taboo NO-TELNET（APP と DB）
5. uSeg EPG DB-QUARANTINE
6. アプリケーションプロファイル PCI：EPG PCI-SRV → ESG PAY-ESG・LOG-ESG → 確認項目

### つまずきやすい点

- vzAny は提供と利用の両方に付けて、はじめて「VRF の全員どうし」になる。提供だけでは誰も利用しないので、何も通らない
- Preferred Group は VRF で Enabled にしないと、EPG で Include にしても効かない。メンバーとメンバー以外の間は、ふつうのコントラクトが要る
- Intra EPG Isolation は同じ EPG の中を止めるだけ。WEB → APP のような EPG の間の通信には関係しない。同じ EPG の中で一部だけ通したいときは Intra EPG Contracts を使う
- Taboo はコントラクトや Preferred Group より先に判定される「禁止の一覧」。付けた EPG あての通信だけに効く（付けた EPG から出ていく通信には効かない）
- uSeg EPG の属性に合った端末は、元の EPG（DB）のコントラクトを使わなくなる。属性を打ち間違えると、隔離したつもりの端末が元の EPG のまま通信できてしまう
- ESG のメンバーになった端末は ESG のコントラクトだけで判定される。ESG と EPG の間にはコントラクトを結べないので、TEMP のように ESG に入らない端末は ESG と通信できない
- 「届いている」と「ファブリックで止まった」の見分け：curl http://10.79.30.11:23 がすぐに Couldn't connect to server（7）なら届いて断られた、時間がかかって（28）なら途中で落ちた

### 考えてみよう

答えは「解答例」タブのお題 116 の最後にあります。

1. ICMP を、EPG ごとのコントラクトではなく vzAny（VRF 全体）で許可したのはなぜですか。
2. Taboo コントラクト（NO-TELNET）は、ふつうのコントラクトとどう違いますか。
3. uSeg EPG（DB-QUARANTINE）に IP の属性を付けると、その IP のサーバーはどうなりますか。

### 変更課題

DB-OLD（10.79.30.66）の調査が終わり、問題がなかったので、隔離を解いて DB の EPG に戻してください。

- 確かめ方：APP1 から `timeout 3 bash -c "</dev/tcp/10.79.30.66/3306"; echo rc=$?` が rc=0（変える前は rc=124 で時間切れ）。DB1（10.79.30.11）は今までどおり rc=0
- ヒント：EPG DB-QUARANTINE の uSeg Attributes から 10.79.30.66/32 を消す。消すと DB-OLD は、つながっているポートの EPG（DB）に戻ります

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_データセンターACI.xlsx」の「お題 116」シートにあります。

## お題 117 ACI のサービスグラフと PBR（WEB と APP の間に ASA を挟む）

EC サイトのテナント MINATO-SG で、Web サーバーからアプリケーションサーバーへの通信だけを、ファイアウォール FW1（ASA）に通して検査することになりました。サーバーのアドレスやゲートウェイ（ACI の BD）は変えずに、コントラクト WEB-TO-APP に合った通信だけを、PBR（Policy-Based Redirect）で FW1 に寄り道させます。これがサービスグラフです。FW1 の 2 本の足はサービス用の 2 つの BD にいて、行き（WEB → APP）は consumer 側、戻り（APP → WEB）は provider 側の PBR で FW1 に送られます。運用端末 OPS から APP への SSH（別のコントラクト）は FW1 を通しません。

*Diagram: WEB → APP の通信だけを、PBR で FW1 に寄り道させる (お題 117 の構成：WEB-TO-APP に合った通信だけ、PBR で FW1 を通す)*

WEB1 10.80.10.11 · EPG WEB（consumer）\
OPS 10.80.99.10 · EPG MGMT\
APP1 10.80.20.11 · EPG APP（provider）\
LEAF101 · WEB1（eth1/3）・OPS（eth1/10）・FW1 の outside（eth1/20）\
LEAF102 · APP1・FW1 の inside\
FW1（ASA） · outside 10.80.91.10（SVC-CONS-BD） · inside 10.80.92.10（SVC-PROV-BD）\
スパイン\
consumer 側の PBR → 10.80.91.10\
provider 側の PBR → 10.80.92.10\
WEB-TO-APP（サービスグラフ FW-GRAPH）に合った通信：行きは consumer 側、戻りは provider 側の PBR で FW1 へ\
MGMT-SSH（グラフなし）の OPS → APP1 は、FW1 を通らずに直接届く

| 部品 | 役割 | このお題の値 |
| --- | --- | --- |
| L4-L7 デバイス | サービス装置（FW1）の 2 本の足が、どのリーフのどのポート・VLAN にいるか | consumer：101 eth1/20 VLAN 191、provider：102 eth1/20 VLAN 192 |
| PBR ポリシー | リダイレクト先（装置のその側のアドレス） | PBR-FW-CONS 10.80.91.10、PBR-FW-PROV 10.80.92.10 |
| サービスグラフテンプレート | 装置と、consumer・provider の各コネクタの BD と PBR | FW-GRAPH：SVC-CONS-BD＋PBR-FW-CONS、SVC-PROV-BD＋PBR-FW-PROV |
| コントラクト | どの通信をグラフに通すか | WEB-TO-APP にグラフ FW-GRAPH を適用 |

### 機器と配線

機器：APIC1、SPINE201、LEAF101・LEAF102（ACI ファブリック）、FW1（ASA）、WEB1（Rocky Linux）、APP1（Rocky Linux。httpd）、OPS（Rocky Linux。運用端末）。テンプレート「お題 117 ACI のサービスグラフと PBR（配置のみ）」を開くと、配線・サーバーのアドレス・サーバーの準備までそろいます。APIC と FW1 は初期状態です。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | APIC1 | eth2-1 ・ eth2-2 | LEAF101 ・ LEAF102 | Ethernet1/24 |
| 2 | LEAF101 ・ LEAF102 | Ethernet1/49 | SPINE201 | Ethernet1/1 ・ Ethernet1/2 |
| 3 | FW1 | Ethernet1/1（outside） ・ Ethernet1/2（inside） | LEAF101 ・ LEAF102 | Ethernet1/20 |
| 4 | LEAF101 | Ethernet1/3 ・ Ethernet1/10 | WEB1 ・ OPS | Ethernet0 |
| 5 | LEAF102 | Ethernet1/3 | APP1 | Ethernet0 |

### 要件

1. ファブリック MINATO-DC4：LEAF101（ノード 101）・LEAF102（102）・SPINE201（201）。BGP Route Reflector は AS 65080、スパイン 201
2. WEB → APP は http と ping（コントラクト WEB-TO-APP）。この通信は必ず FW1 を通し、FW1 でも http と ping だけを許可する
3. 運用端末 OPS → WEB・APP は SSH と ping（コントラクト MGMT-SSH）。FW1 は通さない
4. サーバーのアドレスとゲートウェイ（ACI の BD）は変えない。FW1 はサービス用の BD（SVC-CONS-BD・SVC-PROV-BD）にいる
5. FW1：outside（Ethernet1/1）10.80.91.10/24・security-level 0、inside（Ethernet1/2）10.80.92.10/24・security-level 100。WEB への経路は outside、APP への経路は inside（どちらも ACI の BD のゲートウェイへ）

このサンドボックスの APIC は、サービスグラフの作り方を簡単にしてあります（実機では L4-L7 デバイスの種類〈Firewall・Physical・GoTo〉を選び、Apply L4-L7 Service Graph Template のウィザードで、コントラクト・コネクタ・BD・PBR をまとめて指定します）。

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| WEB1 | 10.80.10.11/24（GW 10.80.10.1） |
| APP1 | 10.80.20.11/24（GW 10.80.20.1） |
| OPS | 10.80.99.10/24（GW 10.80.99.1） |
| FW1 | outside（Ethernet1/1）10.80.91.10/24、inside（Ethernet1/2）10.80.92.10/24 |

ファブリックとアクセスポリシー：

| 項目 | 値 |
| --- | --- |
| ノード登録 | 101 leaf101、102 leaf102、201 spine201。ファブリック名 MINATO-DC4 |
| BGP Route Reflector | ASN 65080、Route Reflector Nodes は 201 |
| VLAN プール・ドメイン・AAEP | SG-VLANS（static、100〜199）、Physical Domain SG-PHYS、AAEP SG-AAEP |
| ポリシーグループ | SRV-ACCESS、FW-ACCESS（どちらも Leaf Access Port、AAEP SG-AAEP） |
| セレクター | SRV-PORTS：ノード 101-102、ポート 3-10、SRV-ACCESS。FW-PORTS：ノード 101-102、ポート 20、FW-ACCESS |

テナント MINATO-SG：

| 項目 | 値 |
| --- | --- |
| VRF・BD | VRF PROD（enforced）。WEB-BD 10.80.10.1/24、APP-BD 10.80.20.1/24、MGMT-BD 10.80.99.1/24、SVC-CONS-BD 10.80.91.1/24、SVC-PROV-BD 10.80.92.1/24 |
| フィルターとコントラクト | HTTP（tcp 80）、SSH（tcp 22）、ICMP（icmp）。WEB-TO-APP（web：HTTP・ICMP）、MGMT-SSH（ssh：SSH・ICMP） |
| EPG（アプリケーションプロファイル SHOP） | WEB（WEB-BD、101 eth1/3 VLAN 110、WEB-TO-APP を利用、MGMT-SSH を提供）、APP（APP-BD、102 eth1/3 VLAN 120、WEB-TO-APP と MGMT-SSH を提供）、MGMT（MGMT-BD、101 eth1/10 VLAN 199、MGMT-SSH を利用）。どれも SG-PHYS、Access (Untagged) |
| L4-L7 デバイス | FW1：Physical Domain SG-PHYS、consumer 側 101 eth1/20 VLAN 191、provider 側 102 eth1/20 VLAN 192、Access (Untagged) |
| PBR ポリシー | PBR-FW-CONS（10.80.91.10）、PBR-FW-PROV（10.80.92.10） |
| サービスグラフ | FW-GRAPH：デバイス FW1。Consumer Connector は SVC-CONS-BD と PBR-FW-CONS、Provider Connector は SVC-PROV-BD と PBR-FW-PROV。コントラクト WEB-TO-APP に適用 |

FW1（CLI）：

| 項目 | 値 |
| --- | --- |
| 経路 | route outside 10.80.10.0 255.255.255.0 10.80.91.1、route inside 10.80.20.0 255.255.255.0 10.80.92.1 |
| ACL | OUTSIDE-IN：10.80.10.0/24 → 10.80.20.0/24 の tcp www と icmp を許可。access-group OUTSIDE-IN in interface outside |
| inspect | policy-map global\_policy の class inspection\_default に inspect icmp |
| 管理 | enable と netadmin のパスワードは共通の値 |

サーバーの準備（済み）：APP1 は httpd（80）。どのサーバーも SSH（22）を受け付けます。

### 進める順番

1. APIC：ノード登録 → BGP Route Reflector → アクセスポリシー
2. テナント MINATO-SG：VRF・BD・フィルター・コントラクト・EPG。この時点では WEB1 → APP1 は FW1 を通らずに届く
3. FW1 の設定（インターフェース・経路・ACL・inspect icmp）
4. PBR ポリシー → L4-L7 デバイス → サービスグラフテンプレート。LEAF101 の show endpoint に FW1 の 10.80.91.10 が出ることを確かめる
5. コントラクト WEB-TO-APP にサービスグラフを適用 → 確認項目

### つまずきやすい点

- PBR のリダイレクト先は、装置のその側の足のアドレス。装置がその BD のエンドポイントとして学習されていないと（足の VLAN の誤り・装置の停止）、リダイレクトできずに捨てられる
- consumer 側だけに PBR を付けると、戻り（APP → WEB）は FW1 を通らずに直接届く。ステートフルな FW1 は SYN+ACK を見ないので、TCP がつながらない（ping は 1 往復ごとに完結するので通ってしまう）
- FW1 の経路は ACI の BD のゲートウェイ（10.80.91.1・10.80.92.1）へ。FW1 から見た WEB と APP は、どちらも別のサブネット
- サービスグラフの通信も、FW1 の ACL で止められる。ACI のコントラクトと FW1 の ACL の両方で許可する
- グラフのないコントラクト（MGMT-SSH）の通信はそのまま届く。同じ WEB と APP の間でも、どのコントラクトに当たるかで FW1 を通るかが決まる
- L4-L7 デバイスの VLAN も、ドメインの VLAN プール（SG-VLANS）の範囲に入れる。範囲の外だと展開されず、フォルトになる

### 考えてみよう

答えは「解答例」タブのお題 117 の最後にあります。

1. PBR（Policy-Based Redirect）を使うと、WEB と APP のアドレスやゲートウェイを変えずに FW を挟めるのはなぜですか。
2. FW1 の outside・inside を、WEB や APP とは別の BD（SVC-CONS-BD・SVC-PROV-BD）に置いたのはなぜですか。
3. MGMT-SSH のコントラクトにはサービスグラフを付けていません。MGMT からの SSH はどこを通りますか。

### 変更課題

APP1 で HTTPS も使うことになりました。WEB から APP への HTTPS（tcp 443）も、FW1 を通して通れるようにしてください。APP1 では mod\_ssl を入れて 443 で待ち受けます。

- 確かめ方：WEB1 の `curl -s -k -o /dev/null -w "%{http_code}\n" https://10.80.20.11/` が 200。FW1 の `show conn` に 10.80.20.11:443 の接続、`show access-list OUTSIDE-IN` の 443 の行の hitcnt が増える
- ヒント：通り道の 3 か所すべてで許可が要ります。コントラクト WEB-TO-APP にフィルター HTTPS（tcp 443）を足す → FW1 の OUTSIDE-IN に 443 → APP1 で dnf install -y mod\_ssl・systemctl restart httpd・firewall-cmd で https。1 か所ずつ足して、どこで止まるかも見てみてください

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_データセンターACI.xlsx」の「お題 117」シートにあります。

## お題 118 ACI の BD とエンドポイント学習（ルーティングする BD と L2 だけの BD・Limit IP Learning・移動と IP の重複）

データセンターのテナント MINATO-BD に、性格の違う 2 つの BD を作り、ACI が端末（エンドポイント）をどう覚えるかを確かめます。APP-BD は ACI がゲートウェイ（エニーキャストゲートウェイ）を持つ、ルーティングする BD です。端末の IP も学習し、ARP はフラッディングせずにスパインの情報で目的のリーフに届けます。LEGACY-BD は、ゲートウェイを外の古いルーター OLD-GW に残したままの、L2 だけの BD です。端末は MAC だけを学習し、ARP や宛先の分からないフレームはフラッディングします。あわせて、BD のサブネットにない IP を覚えない設定（Limit IP Learning To Subnet）、端末を別のリーフにつなぎ替えたときの学習し直し、同じ IP を 2 台が使ったときのフォルトを確かめます。

*Diagram: ルーティングする BD と、ゲートウェイを外に置いた L2 だけの BD (お題 118 の構成：ACI がゲートウェイを持つ APP-BD と、外の OLD-GW を使う L2 だけの LEGACY-BD)*

APP-BD：Unicast Routing・Limit IP Learning\
LEGACY-BD：L2 だけ（Flood・ARP Flooding）\
エニーキャストゲートウェイ 10.81.10.1 · 両方のリーフにある（同じ IP と MAC）\
APP1 .11・APP2 .12・APP3 .13 · BAD1 10.81.11.20 は IP を学習しない\
LEG1 10.81.50.11・LEG2 .12 · ゲートウェイは OLD-GW 10.81.50.1\
OLD-GW（ファブリックの外） · 192.168.81.0/24 の OLD-SRV へ\
ルーティングする BD：端末の IP も学習し、どのリーフにいるかをスパインと共有する（ARP もフラッディングしない）\
L2 だけの BD：MAC だけを学習し、ARP や宛先の分からないフレームを BD の全ポートにフラッディングする\
つなぎ替えた端末は、移った先のポートに EPG が展開されていれば学習し直されて通信が続く

| BD の設定 | APP-BD（ルーティングする） | LEGACY-BD（L2 だけ） |
| --- | --- | --- |
| Unicast Routing | オン（サブネット 10.81.10.1/24 がゲートウェイ） | オフ（サブネットなし） |
| L2 Unknown Unicast | Hardware Proxy（スパインに問い合わせる） | Flood |
| ARP Flooding | オフ | オン |
| 学習するもの | MAC と IP | MAC だけ |
| Limit IP Learning To Subnet | オン（サブネットの外の IP は覚えない） | （IP を学習しないので関係なし） |

### 機器と配線

機器：APIC1、SPINE201、LEAF101・LEAF102（ACI ファブリック）、APP1・APP2・APP3・BAD1（Rocky Linux）、LEG1・LEG2（PC）、OLD-GW（ルーター。古いゲートウェイ）、OLD-SW（スイッチ）、OLD-SRV（Rocky Linux。httpd）。BAD1 は、アドレスを誤って 10.81.11.20 に設定してしまったサーバーの再現です。テンプレート「お題 118 ACI の BD とエンドポイント学習（配置のみ）」を開くと、配線・端末のアドレス・サーバーの準備までそろいます。APIC は初期状態、OLD-GW は下の設定をそのまま入れます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | APIC1 | eth2-1 ・ eth2-2 | LEAF101 ・ LEAF102 | Ethernet1/24 |
| 2 | LEAF101 ・ LEAF102 | Ethernet1/49 | SPINE201 | Ethernet1/1 ・ Ethernet1/2 |
| 3 | LEAF101 | Ethernet1/3 ・ Ethernet1/4 ・ Ethernet1/5 | APP1 ・ APP3 ・ LEG1 | Ethernet0 |
| 4 | LEAF102 | Ethernet1/3 ・ Ethernet1/4 ・ Ethernet1/5 | APP2 ・ BAD1 ・ LEG2 | Ethernet0 |
| 5 | OLD-GW | Gi0/0 | LEAF102 | Ethernet1/10 |
| 6 | OLD-GW | Gi0/1 | OLD-SW | Gi0/1 |
| 7 | OLD-SW | Fa0/1 | OLD-SRV | Ethernet0 |

### 要件

1. ファブリック MINATO-DC5：LEAF101（ノード 101）・LEAF102（102）・SPINE201（201）。BGP Route Reflector は AS 65081、スパイン 201
2. APP-BD：ACI がゲートウェイ 10.81.10.1 を持つ。どちらのリーフの APP サーバーも同じゲートウェイを使う。サブネットの外の IP は学習しない
3. LEGACY-BD：ACI はルーティングしない。LEG1・LEG2 のゲートウェイは OLD-GW（10.81.50.1）のまま。LEG1 と LEG2（別のリーフ）は L2 で通信でき、OLD-GW の先の OLD-SRV にも届く
4. APP サーバーと LEG の間は ACI でルーティングしない（BD も VRF のゲートウェイも別）
5. APP2 は、あとで LEAF101 の Ethernet1/7 につなぎ替える（EPG APP をそのポートにも展開しておく）
6. コントラクトは使わない（VRF PROD は enforced のまま。同じ EPG の中だけで通信する）

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| APP1 ・ APP2 ・ APP3 | 10.81.10.11 ・ .12 ・ .13（/24、GW 10.81.10.1） |
| BAD1 | 10.81.11.20/24（GW 10.81.11.1。誤ったアドレスの再現） |
| LEG1 ・ LEG2 | 10.81.50.11 ・ .12（/24、GW 10.81.50.1） |
| OLD-GW | Gi0/0 10.81.50.1/24、Gi0/1 192.168.81.1/24 |
| OLD-SRV | 192.168.81.10/24（GW 192.168.81.1） |

ファブリックとアクセスポリシー：

| 項目 | 値 |
| --- | --- |
| ノード登録 | 101 leaf101、102 leaf102、201 spine201。ファブリック名 MINATO-DC5 |
| BGP Route Reflector | ASN 65081、Route Reflector Nodes は 201 |
| VLAN プール・ドメイン・AAEP | BD-VLANS（static、100〜199）、Physical Domain BD-PHYS、AAEP BD-AAEP |
| ポリシーグループ・セレクター | SRV-ACCESS（Leaf Access Port、AAEP BD-AAEP）。SRV-PORTS：ノード 101-102、ポート 3-10、SRV-ACCESS |

テナント MINATO-BD：

| 項目 | 値 |
| --- | --- |
| VRF | PROD（enforced） |
| APP-BD | VRF PROD、Unicast Routing オン、L2 Unknown Unicast：Hardware Proxy、ARP Flooding オフ、Limit IP Learning To Subnet オン、サブネット 10.81.10.1/24 |
| LEGACY-BD | VRF PROD、Unicast Routing オフ、L2 Unknown Unicast：Flood、ARP Flooding オン、サブネットなし |
| EPG（アプリケーションプロファイル BDTEST） | APP（APP-BD、101 eth1/3・eth1/4・eth1/7、102 eth1/3・eth1/4、VLAN 110）、LEGACY（LEGACY-BD、101 eth1/5、102 eth1/5・eth1/10、VLAN 150）。どちらも BD-PHYS、Access (Untagged) |

OLD-GW の設定（既存の機器。そのまま投入）：

```
hostname OLD-GW
interface GigabitEthernet0/0
 ip address 10.81.50.1 255.255.255.0
 no shutdown
interface GigabitEthernet0/1
 ip address 192.168.81.1 255.255.255.0
 no shutdown
```

サーバーの準備（済み）：OLD-SRV は httpd（80）。OLD-SW は設定なし（すべて VLAN 1）のまま使います。

### 進める順番

1. OLD-GW に投入設定。APIC：ノード登録 → BGP Route Reflector → アクセスポリシー
2. テナント MINATO-BD：VRF → APP-BD・LEGACY-BD → EPG APP・LEGACY
3. APP1 から APP2・ゲートウェイ、LEG1 から LEG2・OLD-SRV を確かめる。LEAF102 の show endpoint で、BAD1 の IP が学習されていないことを見る
4. APP2 のケーブルを LEAF102 の Ethernet1/3 から LEAF101 の Ethernet1/7 につなぎ替える（キャンバスでリンクを消してつなぎ直す）→ 学習し直しを確かめる
5. 障害試験（IP の重複）

### つまずきやすい点

- ルーティングしない BD にサブネット（ゲートウェイ）は要らない。Unicast Routing をオフにするときは、L2 Unknown Unicast を Flood、ARP Flooding をオンにする（ゲートウェイがファブリックの外にあるので、ARP を全ポートに届ける）
- L2 だけの BD はファブリックの外（OLD-GW）でルーティングされる。APP-BD の端末から LEG には、ACI の中では届かない
- Limit IP Learning To Subnet がオンだと、サブネットの外の IP（BAD1 の 10.81.11.20）は覚えない。MAC だけは覚えるので、show endpoint には MAC の行だけ出る
- 端末を別のポートにつなぎ替えたら、そのポートにも EPG が展開されている（スタティックポートがある）必要がある。展開されていないポートでは、リンクが up でも何も学習しない
- 同じ IP を 2 台の端末が使うと、エンドポイントが 2 つの MAC の間を行き来し、APIC にフォルト F3083 が出る。どちらの端末にも安定して届かない

### 考えてみよう

答えは「解答例」タブのお題 118 の最後にあります。

1. APP-BD で L2 Unknown Unicast を Hardware Proxy にし、ARP Flooding をオフにできるのはなぜですか。LEGACY-BD ではなぜ Flood にしたのですか。
2. Limit IP Learning To Subnet がオンだと、BD のサブネットにない IP を名乗る端末はどう扱われますか。
3. APP2 を別のリーフにつなぎ替えても通信が続くのは、ACI が何をしているからですか。

### 変更課題

BAD1 は、本当は APP-BD のサーバーで、アドレスの設定を間違えていました（10.81.11.20）。正しいアドレス 10.81.10.20/24（ゲートウェイ 10.81.10.1）に直し、ACI がエンドポイントとして IP を学ぶことを確かめてください。

- 確かめ方：LEAF102 の `show endpoint ip 10.81.10.20` に IP の行が出る（変える前の 10.81.11.20 は IP の行がない）。APP1 から 10.81.10.20 に ping が通る
- ヒント：BAD1 のコンソールで nmcli（ACI の側は変えません）

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_データセンターACI.xlsx」の「お題 118」シートにあります。

## お題 119 ACI の L3Out の経路制御と L2Out（BGP・Advertised Externally・インポートの制御・AS パスのプリペンド・外部ブリッジネットワーク）

テナント MINATO-NET を、回線事業者のルーター EXT-RTR と BGP でつなぎ（L3Out）、出す経路と入れる経路を絞ります。外に出すのは Web の BD（WEB-BD）のサブネットだけで、AS パスに自分の AS を 2 回足して（プリペンド）広告します。この回線は将来バックアップになる予定で、本線ができたときに外からの行きの通信を本線に寄せるためです。取り込むのは、デフォルトルートと支店の 172.16.0.0/16 の中の経路だけにします（Route Control Enforcement の Import）。あわせて、古いスイッチ OLD-SW の VLAN 160 の端末を、L2Out で BD OLD-BD に入れます。旧端末のゲートウェイは ACI（10.82.60.1）で、外部 EPG OLD-HOSTS としてコントラクトで許可します。

*Diagram: BGP の L3Out で経路の出し入れを絞り、L2Out で旧ネットワークを BD につなぐ (お題 119 の構成：BGP の L3Out（広告・取り込み・プリペンド）と L2Out)*

ACI（AS 65082・VRF PROD）\
BR-PC · 172.16.82.10\
EXT-RTR（AS 65182） · 0/0・172.16.82.0/24・198.51.100.0/24\
OLD-SW・OLD1 · VLAN 160・10.82.60.21\
LEAF101：L3Out WAN-L3OUT · eth1/10 10.82.255.1/30・eBGP\
LEAF102：L2Out OLD-L2OUT · eth1/11 VLAN 160 → OLD-BD\
WEB-BD 10.82.10.0/24（広告する）・APP-BD 10.82.20.0/24（広告しない）・OLD-BD 10.82.60.0/24\
広告：WEB-BD だけ（65082 65082 65082）\
取り込み：0/0 と 172.16.0.0/16 の中だけ\
外部 EPG OLD-HOSTS\
外部 EPG WAN-ALL：0.0.0.0/0 で外の端末を分類して WEB-SVC を利用。OLD-HOSTS は OLD-TO-WEB を利用\
Import の強制：Import Route Control Subnet にしたものだけ取り込む（198.51.100.0/24 は入れない）

| 設定の場所 | 何を決めるか | このお題の値 |
| --- | --- | --- |
| BD のサブネット | 外に出してよいか（Advertised Externally）と、どの L3Out から出すか | WEB-BD だけ Advertised Externally、L3Out WAN-L3OUT を関連付け |
| L3Out | Route Control Enforcement の Import をオンにすると、Import Route Control Subnet にした経路だけ取り込む | 0.0.0.0/0 と 172.16.0.0/16（Aggregate） |
| 外部 EPG のサブネット | External Subnets for External EPG：外の端末をこの外部 EPG に分類する | 0.0.0.0/0 |
| Route Control（Set Rule） | 外へ出す経路の属性（AS パスのプリペンド） | 65082 65082 |
| L2Out | BD を外の L2 ネットワーク（VLAN）に延ばし、その先を外部 EPG にする | 102 eth1/11 VLAN 160 → OLD-BD、外部 EPG OLD-HOSTS |

### 機器と配線

機器：APIC1、SPINE201、LEAF101・LEAF102（ACI ファブリック）、EXT-RTR（回線事業者のルーター）、BR-SW（スイッチ）、BR-PC（支店の PC）、WEB1・APP1（Rocky Linux。httpd）、OLD-SW（古いスイッチ）、OLD1（旧ネットワークの PC）。テンプレート「お題 119 ACI の L3Out の経路制御と L2Out（配置のみ）」を開くと、配線・端末のアドレス・サーバーの準備までそろいます。APIC は初期状態、EXT-RTR と OLD-SW は下の設定をそのまま入れます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | APIC1 | eth2-1 ・ eth2-2 | LEAF101 ・ LEAF102 | Ethernet1/24 |
| 2 | LEAF101 ・ LEAF102 | Ethernet1/49 | SPINE201 | Ethernet1/1 ・ Ethernet1/2 |
| 3 | EXT-RTR | Gi0/0 | LEAF101 | Ethernet1/10 |
| 4 | EXT-RTR | Gi0/1 | BR-SW | Gi0/1 |
| 5 | BR-SW | Fa0/1 | BR-PC | Ethernet0 |
| 6 | LEAF101 ・ LEAF102 | Ethernet1/3 | WEB1 ・ APP1 | Ethernet0 |
| 7 | OLD-SW | Gi0/1 | LEAF102 | Ethernet1/11 |
| 8 | OLD-SW | Fa0/1 | OLD1 | Ethernet0 |

### 要件

1. ファブリック MINATO-DC6：LEAF101（ノード 101）・LEAF102（102）・SPINE201（201）。BGP Route Reflector は AS 65082、スパイン 201
2. L3Out WAN-L3OUT：LEAF101 の eth1/10 で EXT-RTR（AS 65182）と eBGP。ファブリックは AS 65082
3. 外に出す経路は WEB-BD（10.82.10.0/24）だけ。APP-BD・OLD-BD のサブネットは出さない
4. 外に出す経路には、AS パスに 65082 を 2 回足す（EXT-RTR からは 65082 65082 65082 に見える）
5. 取り込む経路はデフォルトルートと、支店の 172.16.0.0/16 の中の経路だけ。EXT-RTR が持つほかの経路（198.51.100.0/24）はファブリックに入れない
6. 外の端末（BR-PC など）から WEB1 へは http と ping だけ。APP1 へは届かない
7. L2Out OLD-L2OUT：OLD-SW の VLAN 160（LEAF102 の eth1/11 にトランク）を BD OLD-BD に入れる。旧端末のゲートウェイは ACI の 10.82.60.1
8. 旧端末（外部 EPG OLD-HOSTS）から WEB1 へは http と ping だけ。APP1 へは届かない

### パラメータシート

| 機器 | アドレス |
| --- | --- |
| WEB1 ・ APP1 | 10.82.10.11 ・ 10.82.20.11（/24、GW はそれぞれの .1） |
| BR-PC | 172.16.82.10/24（GW 172.16.82.1） |
| OLD1 | 10.82.60.21/24（GW 10.82.60.1） |
| EXT-RTR | Gi0/0 10.82.255.2/30、Gi0/1 172.16.82.1/24 |
| LEAF101（L3Out） | eth1/10 10.82.255.1/30、Router ID 10.82.254.101 |

ファブリックとアクセスポリシー：

| 項目 | 値 |
| --- | --- |
| ノード登録 | 101 leaf101、102 leaf102、201 spine201。ファブリック名 MINATO-DC6 |
| BGP Route Reflector | ASN 65082、Route Reflector Nodes は 201 |
| VLAN プール・ドメイン・AAEP | NET-VLANS（static、100〜199）、Physical Domain NET-PHYS、L3 Domain NET-L3、AAEP NET-AAEP（両方のドメイン） |
| ポリシーグループ | SRV-ACCESS、EXT-ACCESS（どちらも Leaf Access Port、AAEP NET-AAEP） |
| セレクター | SRV-PORTS：ノード 101-102、ポート 3-8、SRV-ACCESS。EXT-PORTS：ノード 101-102、ポート 10-11、EXT-ACCESS |

テナント MINATO-NET：

| 項目 | 値 |
| --- | --- |
| VRF・BD | VRF PROD（enforced）。WEB-BD 10.82.10.1/24（Advertised Externally、L3Out は WAN-L3OUT）、APP-BD 10.82.20.1/24（Private）、OLD-BD 10.82.60.1/24 |
| フィルターとコントラクト | HTTP（tcp 80）、ICMP（icmp）。WEB-SVC（web：HTTP・ICMP）、OLD-TO-WEB（web：HTTP・ICMP） |
| EPG（アプリケーションプロファイル SITE） | WEB（WEB-BD、101 eth1/3 VLAN 110、WEB-SVC と OLD-TO-WEB を提供）、APP（APP-BD、102 eth1/3 VLAN 120、コントラクトなし）。どちらも NET-PHYS、Access (Untagged) |
| L3Out WAN-L3OUT | VRF PROD、L3 Domain NET-L3、BGP、Route Control Enforcement：Import。ノード 101（Router ID 10.82.254.101）、101 eth1/10 routed 10.82.255.1/30（BGP ピア 10.82.255.2、Remote AS 65182） |
| 外部 EPG WAN-ALL | 0.0.0.0/0（External Subnets for External EPG と Import Route Control Subnet）、172.16.0.0/16（Import Route Control Subnet と Aggregate）。WEB-SVC を利用 |
| Route Control | default-export の Set Rule：AS パスのプリペンド 65082 65082 |
| L2Out OLD-L2OUT | BD OLD-BD、ドメイン NET-PHYS（実機では External Bridged Domain）、ノード 102 の eth1/11、Encap VLAN 160（Trunk）、外部 EPG OLD-HOSTS（OLD-TO-WEB を利用） |

EXT-RTR の設定（回線事業者の機器。そのまま投入）：

```
hostname EXT-RTR
interface GigabitEthernet0/0
 ip address 10.82.255.2 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 ip address 172.16.82.1 255.255.255.0
 no shutdown
ip route 0.0.0.0 0.0.0.0 Null0
ip route 198.51.100.0 255.255.255.0 Null0
router bgp 65182
 neighbor 10.82.255.1 remote-as 65082
 network 0.0.0.0 mask 0.0.0.0
 network 172.16.82.0 mask 255.255.255.0
 network 198.51.100.0 mask 255.255.255.0
```

OLD-SW の設定（既存の機器。そのまま投入）：

```
hostname OLD-SW
vlan 160
interface GigabitEthernet0/1
 switchport mode trunk
 switchport trunk allowed vlan 160
interface FastEthernet0/1
 switchport mode access
 switchport access vlan 160
```

サーバーの準備（済み）：WEB1・APP1 は httpd（80）。BR-SW は設定なしのまま使います。

### 進める順番

1. EXT-RTR と OLD-SW に投入設定。APIC：ノード登録 → BGP Route Reflector → アクセスポリシー
2. テナント MINATO-NET：VRF・BD・フィルター・コントラクト・EPG
3. L3Out WAN-L3OUT と外部 EPG WAN-ALL → WEB-BD の Associated L3 Outs。EXT-RTR の show ip bgp summary と show ip bgp
4. Route Control の Set Rule（プリペンド）。EXT-RTR の show ip bgp で AS パスを確かめる
5. L2Out OLD-L2OUT と外部 EPG OLD-HOSTS → 確認項目

### つまずきやすい点

- BD のサブネットを外に出すには、Advertised Externally と、BD への L3Out の関連付けの両方が要る。どちらかが欠けると広告されない
- Route Control Enforcement の Import をオンにすると、Import Route Control Subnet にした経路しか入らない。172.16.0.0/16 に Aggregate を付けないと、ちょうど 172.16.0.0/16 の経路しか入らず、172.16.82.0/24 は入らない
- 経路を取り込むことと、外の端末を外部 EPG に分類することは別。分類は External Subnets for External EPG（0.0.0.0/0）で、これがないとコントラクトで落ちる
- プリペンドするのは自分の AS（65082）。相手の AS 番号を入れると、相手のルーターは「自分の AS がパスにある」ためにその経路を捨てる（ループ防止）
- L2Out の Encap は、外のスイッチのトランクで流している VLAN（160）と合わせる。違うと、リンクは up でも何も届かない
- L2Out の外部 EPG もふつうの EPG と同じで、コントラクトがなければ BD のゲートウェイ（10.82.60.1）にしか届かない

### 考えてみよう

答えは「解答例」タブのお題 119 の最後にあります。

1. BD のサブネットを外に出すには、Advertised Externally のほかに何が要りますか。
2. 外への経路に AS パスのプリペンド（65082 65082）を付けたのはなぜですか。
3. L2Out（OLD-L2OUT）は、ふつうの EPG のスタティックポートとどう違いますか。

### 変更課題

取引先のネットワーク 198.51.100.0/24 も、EXT-RTR 経由でファブリックに取り込むことになりました。WAN-L3OUT の取り込みを広げてください（ほかの経路は今までどおり取り込まない）。

- 確かめ方：LEAF101 の `show ip route vrf MINATO-NET:PROD` に 198.51.100.0/24（via 10.82.255.2、bgp）が出る（変える前は出ない）
- ヒント：外部 EPG WAN-ALL に 198.51.100.0/24 を足し、Import Route Control Subnet にだけチェック。WAN-L3OUT は Import のルート制御を強制しているので、ここに書いた経路だけが入ります

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_データセンターACI.xlsx」の「お題 119」シートにあります。

## お題 120 障害対応 ACI

お題 114・115 の ACI の運用中に届いた問い合わせです。120-1〜120-3 はお題 114を第 2 段階まで終えた構成（VLAN 120 のゲートウェイは ACI、VLAN 110 は LEGACY-CORE）、120-4〜120-6 はお題 115の構成です。ACI の設定は APIC1 の GUI、リーフはコンソールの show コマンド、LEGACY-CORE など IOS の機器は netadmin / Minato#Adm1n。APIC で変えた設定は機器のログに残らないので、申告の作業記録と APIC のフォルト・設定を照らし合わせます。

### 120-1 既存網と ACI の間がつながらない

> 申告（サーバー担当）：ACI 側の新しいサーバー（NEW-WEB1・NEW-WEB2）から、既存網の OLD-WEB1 に届かなくなった。既存網の中どうしは問題ない。作業記録：昨日、APIC で vPC 用のインターフェースポリシーグループの設定を見直して作り直した。

ヒント：LEGACY-CORE から見て、ACI のリーフ 2 台は「1 台の相手」に見えているか。作り直したポリシーグループの種類（Type）を見る。

### 120-2 新しく置いた NEW-WEB2 だけがつながらない

> 申告（サーバー担当）：昨日 LEAF102 に置いた NEW-WEB2 だけが、どこにもつながらない（ゲートウェイの 10.11.110.1 にも届かない）。同じ作りの NEW-WEB1（LEAF101）は問題ない。

ヒント：NEW-WEB1 と NEW-WEB2 のスタティックパスを 1 行ずつ見比べる。サーバーは VLAN のタグを付けて送っているか。

### 120-3 既存網の OLD-DB1 がどこにもつながらない

> 申告（サーバー担当）：既存網の OLD-DB1（VLAN 120）が、どこにもつながらなくなった（ゲートウェイの 10.11.120.1 にも届かない）。ACI 側の NEW-DB1 は問題ない。作業記録：昨日、APIC で EPG VLAN120 のスタティックパス（vPC）を付け直した。

ヒント：ゲートウェイはもう ACI にある。OLD-DB1 のフレームは、どの VLAN のタグで ACI に届き、ACI はどのタグを待っているか（リーフの show vlan extended）。

### 120-4 開発環境から共有の DNS が引けない

> 申告（開発チーム）：開発環境の DEV1 から共有サービスの DNS（SHR1、10.12.99.10）が使えない。本番の WEB1・APP1 からは使える。作業記録：昨日、テナント DEV の BD（BD-DEV）を作り直した。

ヒント：DEV から共有サービスへの行きの経路はあるか。あるなら、戻り（common:SHARED から DEV へ）の経路はどこから来るはずか。

### 120-5 共有サービスがどこからも使えない

> 申告（情報システム部）：本番（WEB1・APP1）からも開発（DEV1）からも、共有サービス（SHR1 の DNS・NTP）がまったく使えなくなった。作業記録：昨日、common の SHARED-SVC コントラクトにフィルタを足そうとして作り直した。

ヒント：作り直したコントラクトは、フィルター以外にどんな値を持っていたか。VRF をまたぐ経路がどの VRF からも消えている。

### 120-6 インターネットから Web が見えない

> 申告（Web 担当）：インターネット（INET-HOST）から WEB1（https://10.12.40.11）が見えなくなった。社内（CAMPUS-PC1）からは見える。作業記録：昨日、L3OUT-WAN の外部 EPG のサブネットを整理した。

ヒント：影響の範囲を広げて確かめる（キャンパスからインターネットには出られるか）。WAN-RTR が送っている経路のうち、ファブリックに入っているのはどれか。

### 直したあとの確認

申告ごとの確認（15 件）は「試験項目一覧\_データセンターACI.xlsx」の「お題 120」シートにあります。

## お題 121 障害対応 ACI のコントラクト

お題 116 の構成・アドレス・パラメータのとおりです。ACI のコントラクトの切り分けは「送信元と宛先は、どの EPG（uSeg EPG・ESG）に分類されているか」「その組み合わせを許すルールはどれか（コントラクト・vzAny・Preferred Group）」「先に止めるもの（Taboo・Intra EPG Isolation）はないか」の順に確かめます。curl http://<相手>:<ポート> がすぐに Couldn't connect to server（7）なら相手まで届いて断られた、時間切れ（28）ならファブリックで落ちた、と見分けられます。

### 121-1 OPS から DB1 に SSH できない

> 申告（運用チーム）：運用端末 OPS（10.79.99.10）から DB1（10.79.30.11）に SSH できなくなった。APP1 から DB1 の MySQL は問題ない。作業記録：昨日、VRF PROD の設定画面で、使っていないと思われた項目を既定値に戻した。

ヒント：OPS と DB1 の間を許しているのは、どの仕組みだったか。LEAF102 の show zoning-rule に grp\_ ではじまるルールはあるか。APIC の VRF PROD の画面。

### 121-2 サーバーどうしの ping がすべて通らない

> 申告（アプリケーションチーム）：本番のサーバーどうしで ping（疎通確認）がまったく通らなくなった（WEB1 → APP1、APP1 → DB1、OPS → WEB1 など）。Web（80）や MySQL（3306）の業務の通信は問題ない。作業記録：昨日、VRF PROD の EPG Collection for VRF（vzAny）のコントラクトを整理した。

ヒント：LEAF101 の show zoning-rule に COMMON-ICMP の行はあるか。vzAny はコントラクトを提供しているか、利用しているか。

### 121-3 WEB から APP の API につながらない

> 申告（アプリケーションチーム）：WEB1・WEB2 から APP1 の Web API（http://10.79.20.11/）につながらない。ping は通る。作業記録：昨日、セキュリティ診断の指摘を受けて、Taboo コントラクト NO-TELNET で止めるプロトコルを追加した。

ヒント：WEB1 で curl http://10.79.20.11/ はすぐに断られるか、時間切れか。show zoning-rule の WEB-TO-APP はあるか。EPG APP に付いている Taboo の中身。

### 121-4 隔離したはずの DB-OLD に APP からつながる

> 申告（セキュリティ監査）：隔離したはずの旧 DB サーバー DB-OLD（10.79.30.66）の MySQL（3306）に、APP1 から接続できると指摘された。作業記録：先週、uSeg EPG DB-QUARANTINE を作り直した。

ヒント：DB-OLD はいま、どの EPG に分類されているか。APIC の uSeg EPG DB-QUARANTINE の属性と、DB-OLD のアドレス。

### 121-5 PAY1 だけ LOG1 にログを送れない

> 申告（決済チーム）：決済サーバー PAY1（10.79.50.11）だけが、ログサーバー LOG1（http://10.79.50.20/）にログを送れなくなった。PAY2 は送れる。作業記録：昨日、ESG PAY-ESG のセレクターを打ち直した。

ヒント：APIC の ESG PAY-ESG の Members に、PAY1 は出ているか。ESG に入らなかった端末は、どこに分類されるか。

### 121-6 DB あての telnet がファブリックで止まっていない

> 申告（セキュリティ監査）：ポートスキャンで、運用端末 OPS から DB1（10.79.30.11）の telnet（23）が「filtered（応答なし）」ではなく「closed（接続拒否）」と出た。設計では、DB あての telnet はファブリックで止める。作業記録：先月、EPG DB を作り直した。

ヒント：「接続拒否」は、パケットが DB1 まで届いたということ。OPS と DB の間はなぜ通るのか（Preferred Group）。それより先に止める仕組みは EPG DB に付いているか。

### 直したあとの確認

申告ごとの確認（6 件）は「試験項目一覧\_データセンターACI.xlsx」の「お題 121」シートにあります。

## お題 122 障害対応 サービスグラフと PBR

お題 117 の構成・アドレス・パラメータのとおりです。サービスグラフの切り分けは「ACI は通信を FW1 に送っているか（コントラクトのグラフ・PBR の宛先・デバイスの足）」「FW1 は行きと戻りの両方を見ているか」「FW1 自身が止めていないか（経路・ACL）」の順に確かめます。WEB1 の tracepath -n 10.80.20.11 と、FW1 の show conn・packet-tracer が手がかりです。

### 122-1 Web は開けないが ping は通る（グラフを作り直したあと）

> 申告（アプリケーションチーム）：WEB1（10.80.10.11）から APP1 の Web（http://10.80.20.11/）が開けなくなった。ping は通る。APIC にフォルトはない。作業記録：昨日、サービスグラフ FW-GRAPH を作り直した。

ヒント：FW1 の show conn の flags と bytes。WEB1 と APP1 の両方で tracepath -n を打ち、ホップの数を比べる（FW1 は TTL を減らさないので出てこないが、FW1 を通ると、そのあとでもう一度リーフを通るので 1 ホップ多い）。

### 122-2 WEB から APP にまったく届かない

> 申告（アプリケーションチーム）：WEB1 から APP1 に、Web も ping も届かなくなった。運用端末 OPS から APP1 への SSH は問題ない。APIC にフォルトはない。作業記録：昨日、PBR ポリシー PBR-FW-CONS を作り直した。

ヒント：FW1 の show conn に何か出るか。PBR の宛先のアドレスは、LEAF101 の show endpoint に出ているか。

### 122-3 FW1 の VLAN を変えたら WEB から APP に届かない

> 申告（アプリケーションチーム）：WEB1 から APP1 に Web も ping も届かない。OPS から APP1 は問題ない。APIC にフォルトが出ている。作業記録：昨日、L4-L7 デバイス FW1 の consumer 側インターフェースの VLAN を、ネットワーク台帳に合わせて変えた。

ヒント：APIC の Faults の内容。LEAF101 の show vlan extended に FW1 の足はあるか。VLAN プール SG-VLANS の範囲。

### 122-4 Web だけ開けない（ping は通る）

> 申告（アプリケーションチーム）：WEB1 から APP1 の Web（http://10.80.20.11/）が開けない。ping は通る。APIC にフォルトはない。作業記録：昨日、FW1 のアクセスリストから使っていない行を消した。

ヒント：ACI と FW1 のどちらで止まっているか。FW1 の packet-tracer input outside tcp 10.80.10.11 40000 10.80.20.11 80 と show access-list。

### 122-5 WEB → APP の通信が FW1 を通っていない

> 申告（セキュリティ監査）：FW1 の接続（show conn）に、WEB1 から APP1 への通信がまったく出なくなった（通信そのものはできている）。WEB と APP の間は必ず FW を通す決まりになっている。作業記録：昨日、コントラクト WEB-TO-APP のフィルターを見直した。

ヒント：WEB1 の tracepath -n 10.80.20.11。LEAF101 の show zoning-rule の WEB-TO-APP の Action は permit か redir か。

### 122-6 FW1 を交換したら WEB から APP に届かない

> 申告（運用チーム）：故障した FW1 を保守部品と交換し、保管していた設定を流し込んだ。それから WEB1 から APP1 に Web も ping も届かない。OPS から APP1 は問題ない。APIC にフォルトはない。

ヒント：WEB1 の tracepath -n 10.80.20.11 はどこまで進むか。FW1 の packet-tracer と show route。

### 直したあとの確認

申告ごとの確認（6 件）は「試験項目一覧\_データセンターACI.xlsx」の「お題 122」シートにあります。

## お題 123 障害対応 BD とエンドポイント

お題 118 の構成・アドレス・パラメータのとおりです。ACI の L2 と L3 の切り分けは「端末はエンドポイントとして学習されているか（どのリーフ・ポート・VLAN）」「そのポートに EPG は展開されているか」「BD の設定（ルーティング・学習の制限）は設計どおりか」の順に確かめます。リーフの show endpoint・show vlan extended・show ip route vrf MINATO-BD:PROD と、APIC の Faults・EP Tracker が手がかりです。

### 123-1 APIC に F3083、APP2 の通信が不安定

> 申告（運用チーム）：昨日から APIC のダッシュボードにフォルト F3083 が出ている。APP2（10.81.10.12）の担当者から「APP1 からの ping の応答が APP2 から返っていないようだ」と言われている。作業記録：昨日、APP3 の OS を入れ直し、アドレスを手で設定した。

ヒント：APIC の Faults の説明に出ている 2 つの MAC。EP Tracker や各リーフの show endpoint ip 10.81.10.12 で、どのリーフ・ポートにいるか。

### 123-2 BD のサブネットにない IP がエンドポイントに載っている

> 申告（定期点検）：エンドポイントの一覧（LEAF102 の show endpoint）に、BD APP-BD のサブネット（10.81.10.0/24）にない 10.81.11.20 が載っていると報告があった。作業記録：先月、BD APP-BD を作り直した。

ヒント：10.81.11.20 は誰のアドレスか（eth1/4）。サブネットの外の IP を覚えないための BD の設定。

### 123-3 APP サーバーからゲートウェイに届かない

> 申告（アプリケーションチーム）：APP サーバー（APP1〜APP3）からゲートウェイの 10.81.10.1 に ping が通らない。APP サーバーどうしは通る。作業記録：昨日、BD APP-BD の設定を L2 だけの BD（LEGACY-BD）に合わせてそろえた。

ヒント：LEAF101 の show ip route vrf MINATO-BD:PROD に 10.81.10.1/32 はあるか。APP-BD の Unicast Routing。

### 123-4 ラックの移設のあと APP2 がつながらない

> 申告（運用チーム）：ラックの移設で、APP2 を LEAF101 の Ethernet1/8 につなぎ替えた。それから APP2 がどこにもつながらない（ゲートウェイの 10.81.10.1 にも届かない）。ポートのリンクは up している。

ヒント：LEAF101 の show vlan extended に Eth1/8 はあるか。show endpoint ip 10.81.10.12。EPG APP のスタティックポート。

### 123-5 L2 区間から OLD-SRV に届かない

> 申告（運用チーム）：L2 区間の LEG1・LEG2 から、旧ゲートウェイ OLD-GW の先の OLD-SRV（http://192.168.81.10/）に届かない。LEG1 と LEG2 の間は通る。作業記録：昨日、EPG LEGACY のスタティックポートを、使っていないものを中心に整理した。

ヒント：LEG1 から ping 10.81.50.1。OLD-GW はどのリーフのどのポートにいるか（配線表）。LEAF102 の show vlan extended。

### 123-6 L2 区間の通信がすべて止まった

> 申告（運用チーム）：L2 区間の LEG1・LEG2・OLD-GW の通信がすべて止まった（LEG1 と LEG2 の間も通らない）。APP サーバーは問題ない。APIC にフォルトが出ている。作業記録：昨日、アクセスポリシーの VLAN プール BD-VLANS の範囲を見直した。

ヒント：APIC の Faults の説明。EPG LEGACY の VLAN と、VLAN プール BD-VLANS の範囲。

### 直したあとの確認

申告ごとの確認（6 件）は「試験項目一覧\_データセンターACI.xlsx」の「お題 123」シートにあります。

## お題 124 障害対応 L3Out と L2Out

お題 119 の構成・アドレス・パラメータのとおりです。L3Out の切り分けは「BGP のネイバーは確立しているか」「ACI は何を広告し、相手は受け取ったか（EXT-RTR の show ip bgp）」「ACI は何を取り込んだか（リーフの show ip route vrf MINATO-NET:PROD）」「外の端末は外部 EPG に分類され、コントラクトで許可されているか」の順に確かめます。L2Out は「外のスイッチの VLAN と Encap が合っているか」「外部 EPG のコントラクト」です。

### 124-1 支店から Web が見えない（BD を作り直したあと）

> 申告（支店）：支店の BR-PC（172.16.82.10）から WEB1（http://10.82.10.11/）が見えなくなった。EXT-RTR と ACI の BGP は確立している。作業記録：昨日、BD WEB-BD を作り直した。

ヒント：EXT-RTR の show ip bgp に 10.82.10.0/24 はあるか。BD のサブネットを外に出すのに要る 2 つの設定。

### 124-2 プリペンドを変えたら支店から Web が見えない

> 申告（支店）：支店の BR-PC から WEB1 が見えなくなった。EXT-RTR と ACI の BGP は確立している。作業記録：昨日、WAN-L3OUT の AS パスのプリペンドを、回線事業者からの依頼に合わせて「相手の AS 番号を 2 回」に変えた。

ヒント：EXT-RTR の show ip bgp summary の PfxRcd と show ip bgp。ACI が付けた AS パスに、EXT-RTR 自身の AS 番号が入っていたら EXT-RTR はどうするか。

### 124-3 L3Out を作り直したら外とつながらない

> 申告（運用チーム）：L3Out WAN-L3OUT を作り直した。それから支店の BR-PC から WEB1 が見えない。EXT-RTR の show ip bgp summary で、ACI とのネイバーが Established にならない。EXT-RTR の設定は変えていない。

ヒント：EXT-RTR の show logging。LEAF101 の show bgp ipv4 unicast summary vrf all の AS の列。

### 124-4 旧スイッチの先の OLD1 がファブリックに届かない

> 申告（運用チーム）：旧スイッチ OLD-SW の先の OLD1（10.82.60.21）から、ゲートウェイの 10.82.60.1 にも WEB1 にも届かない。OLD-SW の設定は変えていない。作業記録：昨日、L2Out OLD-L2OUT を作り直した。

ヒント：OLD-SW の show interfaces trunk（Gi0/1 で流している VLAN）と、LEAF102 の show vlan extended の OLD-HOSTS の Encap。

### 124-5 OLD1 から WEB1 だけ届かない

> 申告（運用チーム）：旧スイッチの先の OLD1 から WEB1（http://10.82.10.11/）が開けない。OLD1 からゲートウェイの 10.82.60.1 には ping が通る。作業記録：昨日、L2Out OLD-L2OUT の外部 EPG を作り直した。

ヒント：ゲートウェイに届くなら L2Out の足は正しい。LEAF102 の show zoning-rule に OLD-TO-WEB はあるか。外部 EPG OLD-HOSTS のコントラクト。

### 124-6 外から APP の経路が見えている

> 申告（セキュリティ監査）：回線事業者の EXT-RTR の経路表に、外へ出さないはずの APP のサブネット（10.82.20.0/24）が載っていると指摘された。作業記録：先週、BD APP-BD を WEB-BD にそろえる形で作り直した。

ヒント：EXT-RTR の show ip bgp。APP-BD のサブネットの Scope（Private・Advertised Externally）と、Associated L3 Outs。

### 直したあとの確認

申告ごとの確認（6 件）は「試験項目一覧\_データセンターACI.xlsx」の「お題 124」シートにあります。
