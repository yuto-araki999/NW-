# AWS

AWS（VPC・EC2・ALB・RDS・S3・Route 53・監視・Systems Manager・社内との接続・WAF・EFS・CloudFormation）とオンプレからの VPNのお題です。構築のお題 175〜186、障害対応のお題 187〜197。

確かめる項目は、このタブには書かず「試験項目一覧\_AWS.xlsx」（Excel、お題ごとのシート）にまとめています。正常系 66・セキュリティ 3・故障試験 28・直したあとの確認 23、合わせて 120 件。結果・実施日・実施者を書き込めます。

進め方・アドレス設計・共通の値・障害対応の進め方と報告書のひな形は はじめに タブ、設定の答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 175 ハイブリッドクラウド | AWS との VPN を 2 台のルーターで二重化、経路フィルター、セキュリティグループ | ルーター 2・L3 スイッチ・AWS | ★★★ | 3 時間 |
| 176 VPC の設計と EC2 | 2 AZ・パブリック／プライベートの VPC を作り、踏み台と Web サーバー 2 台を置く | VPC・サブネット・IGW・NAT ゲートウェイ・ルートテーブル、S3 のゲートウェイ型エンドポイント、SG と NACL、キーペア、IAM ロール、ユーザーデータ、IMDSv2 | ★★★ | 3〜4 時間 |
| 177 ALB と Auto Scaling | ALB の後ろで Web サーバーを自動で増減させる | ALB・ターゲットグループ・ヘルスチェック・リスナーのルール、起動テンプレート、Auto Scaling グループ、ターゲット追跡 | ★★★ | 2〜3 時間 |
| 178 RDS | MySQL を Multi-AZ で作り、フェイルオーバーとリードレプリカを試す | DB サブネットグループ、SG の参照、Multi-AZ、エンドポイント、フェイルオーバー、リードレプリカ、スナップショット、削除保護 | ★★★ | 2〜3 時間 |
| 179 S3 と IAM | バケットを作り、だれがどこから何をできるかを絞る | ブロックパブリックアクセス、バージョニング、ID のポリシー・バケットポリシー・エンドポイントのポリシー、明示的な Deny、IAM ユーザーとグループ、署名付き URL | ★★★★ | 3〜4 時間 |
| 180 Route 53 | 自社ドメインの DNS と、ALB が止まったときの sorry ページへの切り替え | パブリック／プライベートホストゾーン、エイリアス、ヘルスチェック、フェイルオーバー、MX・TXT | ★★★ | 2〜3 時間 |
| 181 監視とログ | 通知・アラーム・ログ・操作の記録を作る | SNS、CloudWatch のメトリクスとアラーム、CloudWatch エージェント、Logs・メトリクスフィルター・Logs Insights、VPC フローログ、CloudTrail | ★★★★ | 3〜4 時間 |
| 182 Systems Manager | SSH を使わずにサーバーを管理する | マネージドノード、Session Manager、Run Command、パラメータストア、インターフェイス型エンドポイント、Patch Manager | ★★★ | 2〜3 時間 |
| 183 VPC 間と社内の接続 | 3 つの VPC と社内をつなぎ、名前解決も相互にする | VPC ピアリング、Transit Gateway のルートテーブル、Site-to-Site VPN（R1 と BGP）、Direct Connect、Route 53 Resolver | ★★★★★ | 4〜5 時間 |
| 184 ACM・HTTPS・WAF | ALB を HTTPS にし、Web アプリへの攻撃を止める | ACM（DNS 検証）、HTTPS リスナーとリダイレクト、AWS WAF（マネージドルール・レート制限・IP セット・ロックトークン・ログ） | ★★★★ | 3〜4 時間 |
| 185 EFS と AWS Backup | Web サーバー 2 台で同じファイルを使い、バックアップと復元をする | EFS・マウントターゲット・amazon-efs-utils（TLS）・アクセスポイント・ファイルシステムポリシー、AWS Backup（ボールト・プラン・ジョブ・復元） | ★★★ | 2〜3 時間 |
| 186 CloudFormation | テンプレートでネットワークとアプリを作り、更新・削除する | スタック・パラメータ・出力とエクスポート、変更セット、ドリフト検出、ロールバック、終了保護、DeletionPolicy | ★★★★ | 3〜4 時間 |
| 187 障害対応 VPC と EC2 | お題 176 の完成形に入れた 3 つの障害を直す | ルートテーブル、SG の許可元、NACL | ★★ | 1〜2 時間 |
| 188 障害対応 ALB と Auto Scaling | お題 177 の完成形に入れた 2 つの障害を直す | ターゲットの状態、SG の参照、ヘルスチェックのパス | ★★ | 1 時間 |
| 189 障害対応 RDS | お題 178 の完成形に入れた 2 つの障害を直す | rds-sg、マスターパスワード | ★★ | 1 時間 |
| 190 障害対応 S3 と IAM | お題 179 の完成形に入れた 2 つの障害を直す | バケットポリシーの条件、インスタンスプロファイル | ★★★ | 1 時間 |
| 191 障害対応 Route 53 | お題 180 の完成形に入れた 2 つの障害を直す | フェイルオーバーのヘルスチェック、VPC の DNS | ★★★ | 1 時間 |
| 192 障害対応 CloudWatch と SNS | お題 181 の完成形に入れた 2 つの障害を直す | アラームのアクション、エージェントの権限 | ★★ | 1 時間 |
| 193 障害対応 Systems Manager | お題 182 の完成形に入れた 2 つの障害を直す | SSM に要る権限、エンドポイントの SG | ★★★ | 1 時間 |
| 194 障害対応 VPC 間の接続 | お題 183 の完成形に入れた 2 つの障害を直す | ピアリングの帰りのルート、TGW の伝播 | ★★★ | 1 時間 |
| 195 障害対応 ACM と WAF | お題 184 の完成形に入れた 2 つの障害を直す | 証明書の名前（SAN）、レート制限 | ★★★ | 1 時間 |
| 196 障害対応 EFS と Backup | お題 185 の完成形に入れた 2 つの障害を直す | マウントターゲットと AZ、ロールの信頼ポリシー | ★★★ | 1 時間 |
| 197 障害対応 CloudFormation | お題 186 のテンプレートで起きた 2 つの障害を直す | ROLLBACK\_COMPLETE、DELETE\_FAILED | ★★ | 1 時間 |

## お題 175 ハイブリッドクラウド（AWS との VPN を 2 台で二重化）

本社と AWS の本番 VPC を Site-to-Site VPN でつなぎます。本社側のルーター（カスタマーゲートウェイ）と回線を 2 つずつにして、どれが止まっても VPC と通信できること、ふだんは往復とも HQ-CGW1 を通ること、VPC には必要な通信だけ入れることがゴールです。

*Diagram: VPN は 4 本、ふだんは HQ-CGW1 の 2 本を使い、HQ-CGW2 は控え (お題 175 の構成 · CGW 2 台と VGW の間の VPN 4 本)*

太線＝通常時、点線＝待機（HQ-CGW2 は AS パスを 2 回プリペンド）\
東京本社（AS 65001）\
INTERNET\
AWS（AS 64512）\
HQ-CORE · OSPF\
PC1・ADM1 · VLAN 10・99\
HQ-CGW1 · ISP-A · metric 100\
HQ-CGW2 · ISP-B · metric 200\
HQ-CGW1 の 2 本（通常）\
HQ-CGW2 の 2 本（待機）\
各トンネルで BGP\
VGW1 · VPN 接続 2 つ\
VPC1（10.100.0.0/16）\
APP1 · app-a・10.100.1.10\
APP2 · app-c・10.100.2.10\
app-sg：ICMP・443 ← 本社\
app-sg：SSH ← 管理 VLAN

### 機器と配線

機器：HQ-CORE（L3 スイッチ）、HQ-CGW1・HQ-CGW2（ルーター）、PC1・ADM1・EXT（PC）、INTERNET（インターネット）、VGW1（VGW）、VPC1（VPC）、APP1・APP2（Linux）。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | HQ-CGW1 | Gi0/1 | INTERNET | port1 |
| 2 | HQ-CGW2 | Gi0/1 | INTERNET | port2 |
| 3 | VGW1 | internet | INTERNET | port3 |
| 4 | EXT | Ethernet0 | INTERNET | port4 |
| 5 | VGW1 | vpc | VPC1 | vgw |
| 6 | APP1 | Ethernet0 | VPC1 | eni1 |
| 7 | APP2 | Ethernet0 | VPC1 | eni2 |
| 8 | HQ-CORE | Gi1/0/1 | HQ-CGW1 | Gi0/0 |
| 9 | HQ-CORE | Gi1/0/2 | HQ-CGW2 | Gi0/0 |
| 10 | HQ-CORE | Gi1/0/7 | ADM1 | Ethernet0 |
| 11 | HQ-CORE | Gi1/0/8 | PC1 | Ethernet0 |

### 要件

冗長化と経路制御

1. VPN 接続を 2 つ作る（CGW が 203.0.113.10 と 198.51.100.10、どちらも AS 65001）。1 つの VPN はトンネル 2 本なので、合計 4 トンネル・4 BGP セッション
2. 通常時は往復とも HQ-CGW1。AWS → 本社の向きは HQ-CGW2 で AS パスを 2 回プリペンドして遠回りに見せ、本社 → AWS の向きは OSPF の metric で決める
3. HQ-CGW1 の回線・トンネル・本体のどれが止まっても通信が続く（トンネル 1 本だけなら同じ CGW のもう 1 本で）
4. VPC のルートテーブルはルート伝播で本社の経路を受け取る（静的には書かない）

セキュリティ

1. 本社から広報するのは 10.1.0.0/16 だけ、受け取るのは VPC の 10.100.0.0/16 だけ。ダウンロードした設定に入っている network 行（リンクやループバック）は消す
2. インターネット側は ACL で AWS のトンネル外側アドレスからの IKE・ESP だけ許可。既定ルートは置かず、AWS 側アドレスへのホストルートだけ
3. VPC のインスタンスはセキュリティグループ app-sg だけ。ping と HTTPS は本社全体から、SSH は管理 VLAN からだけ
4. CGW のログインは「共通の値」のとおり。インターネット側は no cdp enable、no ip http server

### パラメータシート

| 機器 | インターフェース | IP アドレス |
| --- | --- | --- |
| HQ-CORE | Loopback0 / Gi1/0/1 / Gi1/0/2 | 10.0.255.10/32 / 10.0.6.2/30 / 10.0.6.6/30 |
| HQ-CORE | Vlan10（Gi1/0/8）/ Vlan99（Gi1/0/7） | 10.1.10.1/24 / 10.1.99.1/24 |
| HQ-CGW1 | Loopback0 / Gi0/0 / Gi0/1 | 10.0.255.41/32 / 10.0.6.1/30 / 203.0.113.10/30（ISP-A 側 .9） |
| HQ-CGW2 | Loopback0 / Gi0/0 / Gi0/1 | 10.0.255.42/32 / 10.0.6.5/30 / 198.51.100.10/30（ISP-B 側 .9） |
| PC1 ・ ADM1 | Ethernet0 | 10.1.10.10/24 ・ 10.1.99.100/24（GW はそれぞれ .1） |
| EXT | Ethernet0 | 192.0.2.6/30、GW 192.0.2.5 |
| APP1 ・ APP2 | Ethernet0 | ENI から自動（10.100.1.10 ・ 10.100.2.10） |

| 項目 | 値 |
| --- | --- |
| VPC1 | 名前 prod-vpc、CIDR 10.100.0.0/16、サブネット app-a 10.100.1.0/24（AZ a）・app-c 10.100.2.0/24（AZ c）、eni1 → app-a、eni2 → app-c |
| VGW1 | Amazon 側 AS 64512（既定） |
| VPN 接続 | 1 つ目：CGW 203.0.113.10・AS 65001、2 つ目：CGW 198.51.100.10・AS 65001 |
| ルートテーブル | main でルート伝播を ON |
| セキュリティグループ app-sg | icmp ・ 10.1.0.0/16、tcp 22 ・ 10.1.99.0/24、tcp 443 ・ 10.1.0.0/16。eni1・eni2 は app-sg だけにチェック |
| CGW の BGP | AS 65001、router-id ＝ Loopback0、network 10.1.0.0 mask 255.255.0.0（Null0 への静的ルート）、ネイバーはダウンロードした設定の 2 つ（169.254.x.1） |
| プレフィックスリスト | PL-HQ：10.1.0.0/16、PL-VPC：10.100.0.0/16 |
| ルートマップ | RM-AWS-IN（in）：PL-VPC だけ許可。RM-AWS-OUT（out）：PL-HQ だけ許可、HQ-CGW2 は set as-path prepend 65001 65001 |
| OSPF | 「共通の値」どおり（エリア 0、MD5、point-to-point、passive-interface default）。CGW は redistribute bgp 65001 subnets、metric は HQ-CGW1 が 100、HQ-CGW2 が 200 |
| ACL-INET-IN | CGW の Gi0/1 in：AWS の外側アドレス 2 つ（ダウンロードした設定の tunnel destination）から自分あての udp 500・udp 4500・esp を許可、残りは deny |
| 静的ルート | AWS の外側アドレス 2 つ（/32）→ ISP 側ゲートウェイ（.9）、10.1.0.0/16 → Null0 |
| IKE・IPsec | ダウンロードした設定のまま（IKEv1・AES-128・SHA-1・DH 14、鍵はトンネルごと）。実際の AWS はトンネルオプションで AES-256・SHA-2 に上げられる |

### AWS コンソールでの作業の順番

1. CGW 2 台のインターフェースと OSPF を先に設定する（ダウンロードする設定は CGW のアドレスを元に作られる）
2. VPC1 を選び、名前・CIDR・サブネット 2 つを作って eni1・eni2 をサブネットに入れる（APP1・APP2 に IP が入る）
3. セキュリティグループ app-sg を作ってルールを 3 つ足し、eni1・eni2 を app-sg だけにする
4. ルートテーブル main のルート伝播を ON
5. VGW1 を選び、VPN 接続を 2 つ作る → それぞれの設定をコピーし、network 行を消してから対応する CGW に貼る（「流し込む」を使ったら、あとで no network で消す）
6. CGW にプレフィックスリスト・ルートマップ・ACL・静的ルートを足し、clear ip bgp \* soft

### つまずきやすい点

- ダウンロードした設定にはインターネットへの経路が入っていない。AWS の外側アドレスへのルートがないと IKE が始まらない
- トンネル番号は CGW ごとに Tunnel1・Tunnel2。事前共有鍵と 169.254 のアドレスは VPN ごとに違うので、取り違えない
- AS パスのプリペンドは「相手から見た遠さ」なので、外向き（out）のルートマップに書く
- ルートマップを付けたら clear ip bgp \* soft

### 考えてみよう

答えは「解答例」タブのお題 175 の最後にあります。

1. VPN 接続 1 つにトンネルが 2 本あるのに、さらにカスタマーゲートウェイ（CGW）と回線を 2 つずつにするのはなぜですか。
2. AWS から本社への向きは HQ-CGW2 の AS パスのプリペンドで、本社から AWS への向きは OSPF の metric で決めます。なぜ向きによって使う道具が違うのですか。
3. VPC のルートテーブルに本社の経路を静的に書かず、ルート伝播で受け取るのはなぜですか。

### 変更課題

大阪支店（10.2.0.0/16、本社経由で WAN につながる）からも AWS の APP1・APP2 を使うことになりました。大阪の経路を AWS に広告し、APP に ping と HTTPS が届くようにしてください。大阪の機器はないので、HQ-CORE の Loopback2（10.2.0.1/24）を大阪の代わりにします。

- 確かめ方：HQ-CORE から ping 10.100.1.10 source Loopback2 と ping 10.100.2.10 source Loopback2 が通る。VGW1 の画面で学習した経路に 10.2.0.0/16 が出る
- ヒント：CGW 2 台で「Null0 の静的ルート・network・PL-HQ」に 10.2.0.0/16 を足して clear ip bgp \* soft。経路が届いても、セキュリティグループ app-sg が 10.1.0.0/16 しか許可していないので、10.2.0.0/16 のルールも足します

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_AWS.xlsx」の「お題 175」シートにあります。

## AWS のお題（176〜197）の進め方

AWS（Amazon Web Services）のお題です。お題 176〜186 で、東京リージョン（ap-northeast-1）の AWS アカウントに、2 つの AZ にまたがる VPC・Web サーバー・ロードバランサー・データベース・ストレージ・DNS・監視・運用の仕組み・社内との接続・HTTPS と WAF・共有ファイル・インフラのコード化を、ひとつずつ作ります。お題 187〜197 は、その完成形に入れた障害を直す障害対応です。

作業は 2 通りでできます。オンプレの管理端末 ADMIN（Amazon Linux の顔をした Linux。AWS CLI v2 と、管理者の IAM ユーザー minato-admin のアクセスキーが入っています）から aws コマンドで作る方法と、ヘッダーの「AWS」ボタン（またはパレットの「AWS コンソール」）で開くマネジメントコンソールで作る方法です。どちらで作っても同じアカウントの同じリソースになり、キャンバスに VPC・EC2・ALB などの機器として現れます。解答例は「解答例」タブの末尾（AWS CLI）、コンソールの画面の流れは手順書の「AWS 編」です。サンドボックスの「開く・新規」→「お題」に、お題ごとの配置テンプレートがあります。

ADMIN に入っているアクセスキーや、お題で作る IAM ユーザーのアクセスキーは、このサンドボックスの中だけの架空の値です。アクセスキーは期限のない認証情報なので、実際の AWS では、AWS のベストプラクティスに沿って次のようにします。

- 人が使うときは、IAM Identity Center などで一時的な認証情報を使う（長期のアクセスキーをなるべく作らない）
- EC2 などで動くプログラムには、アクセスキーを置かずに IAM ロールを使う
- 権限は、作業に必要な分だけを与える（最小権限）。どうしてもアクセスキーが要るときは、使わなくなったら消し、定期的に見直す

AWS アカウントは 123456789012、リージョンは東京（ap-northeast-1、AZ は 1a・1c）です。コンソールには minato-admin（パスワード Minato#2026）でサインイン済みです。会社（R1 の外側）のグローバル IP は 198.51.100.2 で、ADMIN（192.168.1.10）からインターネットや AWS へ出るときは、この IP になります。VPC は 10.139.0.0/16（お題 183 の dev-vpc は 10.146.0.0/16、shared-vpc は 10.200.0.0/16）です。

構築のお題（175〜186）の最後に、「考えてみよう」（なぜその設定・その順番にするのか）と「変更課題」（要件が変わったときに自分で設定を直す）があります。答えは解答例タブの各お題の最後です。

### AWS の考え方

| 言葉 | 意味 |
| --- | --- |
| リージョンと AZ | リージョンは地域（東京）、AZ はその中の独立したデータセンター群。2 つの AZ に分けて置くと、片方が止まっても動き続ける |
| VPC・サブネット | VPC は自分専用のネットワーク（CIDR）。サブネットは AZ ごとの区切り。IGW へのルートがあるのがパブリックサブネット |
| ルートテーブル | サブネットごとに「宛先 → 行き先（IGW・NAT・エンドポイント・ピアリング・TGW）」を決める。最長一致 |
| セキュリティグループ（SG） | ENI（インスタンスなど）に付けるファイアウォール。許可だけを書く。戻りのパケットは自動で通る（ステートフル）。許可元に別の SG を書ける |
| ネットワーク ACL（NACL） | サブネットの出入口のフィルター。番号の小さい順に評価し、拒否も書ける。戻りも別に許可が要る（ステートレス） |
| IAM | ユーザー（人）・ロール（サービスやインスタンスが引き受ける）・ポリシー（何を許すか）。明示的な Deny は Allow より強い。ロールは「信頼ポリシー」で、だれが引き受けられるかを決める |
| ARN | AWS のリソースの名前（arn:aws:サービス:リージョン:アカウント:リソース）。ポリシーの Resource に書く |
| エンドポイント | VPC から AWS のサービスへ、インターネットを通らずに行く道。S3・DynamoDB はゲートウェイ型（ルートテーブルに pl- の行）、ほかはインターフェイス型（サブネットに ENI、SG が要る） |
| CloudTrail | AWS の API の呼び出しの記録（だれが・いつ・どこから・何を）。コンソールの操作も残る。障害対応では最初に見る |
| 「ID」を変数に | aws コマンドは --query と --output text で ID だけを取り出し、VPC=$(…) のようにシェル変数に入れて次のコマンドで使う |

## お題 176 VPC の設計と EC2

AWS アカウントに、2 つの AZ にまたがる VPC minato-vpc を作ります。AZ ごとにパブリックサブネット（踏み台と NAT ゲートウェイ）とプライベートサブネット（Web サーバー）を置き、プライベートからのインターネットは AZ ごとの NAT ゲートウェイで、S3 へはゲートウェイ型エンドポイントで出します。踏み台 bastion に Elastic IP を付け、会社（198.51.100.2）からだけ SSH できるようにし、Web サーバー web1（1a）・web2（1c）は踏み台からだけ SSH できるようにします。

### 機器と配線

機器：INTERNET、R1（会社のルーター。設定済み。外側 198.51.100.2、NAT）、ADMIN（管理端末。192.168.1.10。AWS CLI v2・minato-admin の資格情報）。AWS 側はまだ何もありません。VPC・NAT ゲートウェイ・EC2 などは、作るとキャンバスに機器として現れ、自動で配線されます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | R1 | GigabitEthernet0/0 | INTERNET | port1 |
| 2 | R1 | GigabitEthernet0/1 | ADMIN | Ethernet0 |

### 要件

1. VPC minato-vpc（10.139.0.0/16、DNS ホスト名を有効）に、サブネット public-a（10.139.1.0/24、1a）・public-c（10.139.2.0/24、1c）・private-a（10.139.11.0/24、1a）・private-c（10.139.12.0/24、1c）
2. インターネットゲートウェイ minato-igw と public-rt（0.0.0.0/0 → IGW、public-a・public-c）
3. NAT ゲートウェイ nat-a（public-a）・nat-c（public-c）。private-rt-a（0.0.0.0/0 → nat-a、private-a）と private-rt-c（→ nat-c、private-c）。AZ が止まっても、もう片方の AZ のインターネットが止まらないように
4. S3 のゲートウェイ型エンドポイント s3-gw を private-rt-a・private-rt-c に
5. bastion-sg：22 番を会社（198.51.100.2/32）と EC2 Instance Connect（3.112.23.0/29）から。web-sg：80 番を VPC 内から、22 番を bastion-sg から
6. ネットワーク ACL private-acl（プライベートの 2 つのサブネット）：インバウンドは VPC 内からすべてと、戻りの 1024〜65535（TCP）。アウトバウンドはすべて
7. キーペア minato-key（ADMIN の minato-key.pem）。IAM ロール web-role（AmazonSSMManagedInstanceCore・AmazonS3ReadOnlyAccess）
8. bastion（t3.micro、public-a、Elastic IP bastion-eip）、web1（t3.small、private-a）・web2（t3.small、private-c）。Web はユーザーデータで httpd を入れ、「ホスト名 AZ」を表示。すべて IMDSv2 だけ（HttpTokens=required）
9. ADMIN → bastion → web1・web2 と SSH でき、web1 から NAT 経由で dnf、ロールで S3 が使える

### パラメータシート

| 項目 | 値 |
| --- | --- |
| VPC | minato-vpc 10.139.0.0/16、enableDnsHostnames true |
| サブネット | public-a 10.139.1.0/24（1a）、public-c 10.139.2.0/24（1c）、private-a 10.139.11.0/24（1a）、private-c 10.139.12.0/24（1c） |
| ルートテーブル | public-rt：0.0.0.0/0 → minato-igw。private-rt-a：0.0.0.0/0 → nat-a、S3 → s3-gw。private-rt-c：0.0.0.0/0 → nat-c、S3 → s3-gw |
| NAT ゲートウェイ | nat-a（public-a、EIP nat-a-eip）、nat-c（public-c、EIP nat-c-eip） |
| SG | bastion-sg：in tcp/22 198.51.100.2/32・3.112.23.0/29。web-sg：in tcp/80 10.139.0.0/16、tcp/22 bastion-sg |
| NACL | private-acl：in 100 all 10.139.0.0/16 allow、110 tcp 1024-65535 0.0.0.0/0 allow。out 100 all 0.0.0.0/0 allow |
| キーペア・ロール | minato-key、web-role（AmazonSSMManagedInstanceCore・AmazonS3ReadOnlyAccess） |
| EC2 | bastion t3.micro public-a bastion-sg EIP bastion-eip。web1 t3.small private-a web-sg web-role。web2 t3.small private-c web-sg web-role。AMI は al2023（SSM パラメータ /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86\_64）、IMDSv2 必須 |

### 進める順番

1. VPC → DNS ホスト名 → サブネット 4 つ
2. IGW を作ってアタッチ → public-rt（0.0.0.0/0 → IGW）→ パブリックの 2 つに関連付け
3. Elastic IP 2 つ → NAT ゲートウェイ 2 つ（available を待つ）→ private-rt-a・private-rt-c → 関連付け → S3 エンドポイント
4. SG 2 つ → NACL（エントリ → 関連付けの付け替え）→ キーペア
5. ロール（信頼ポリシーは ec2.amazonaws.com）→ ポリシー → インスタンスプロファイル
6. bastion を起動して Elastic IP → web1・web2（ユーザーデータ）
7. ADMIN から bastion に SSH、bastion から web1・web2 に curl と SSH（鍵は scp で bastion へ）

### つまずきやすい点

- 作っただけのサブネットは、VPC のメインルートテーブル（VPC 内だけ）を使う。インターネットに出るには、IGW へのルートのあるルートテーブルに関連付ける
- パブリック IP（Elastic IP）がないインスタンスは、IGW へのルートがあっても外に出られない。プライベートサブネットは NAT ゲートウェイを使う
- NAT ゲートウェイはパブリックサブネットに置く。作ってすぐは pending（wait nat-gateway-available で待つ）
- ADMIN の送信元は、AWS から見ると R1 の NAT の 198.51.100.2。bastion-sg に 192.168.1.10 を書いても通らない
- NACL はステートレス。戻りのパケット（エフェメラルポート 1024〜65535）も許可しないと、外への通信の返事が入ってこない
- 鍵ファイルは 400 にしないと ssh が使わない（UNPROTECTED PRIVATE KEY FILE）
- IMDSv2 だけにしたインスタンスでは、トークンなしの curl http://169.254.169.254/… は 401

### 考えてみよう

答えは「解答例」タブのお題 176 の最後にあります。

1. NAT ゲートウェイを AZ ごとに 1 つずつ（nat-a・nat-c）置き、プライベートのルートテーブルも AZ ごとに分けたのはなぜですか。
2. web1・web2 をプライベートサブネットに置き、入るときは bastion を通すのはなぜですか。
3. S3 のゲートウェイ型エンドポイント（s3-gw）がないと、web1 から S3 への通信はどこを通りますか。あると何がよいですか。

### 変更課題

検証用の環境なので費用を下げることになりました。NAT ゲートウェイを nat-a の 1 つにまとめ、private-rt-c の既定ルートも nat-a に向けてから、nat-c を消してください。nat-c の Elastic IP も解放します。

- 確かめ方：private-rt-a・private-rt-c の 0.0.0.0/0 がどちらも nat-a の ID。動いている NAT ゲートウェイは nat-a だけ。web2（private-c）から `aws sts get-caller-identity` が通る
- ヒント：先にルートを付け替え（replace-route）、そのあとで消します。順番を逆にすると、そのあいだ web2 はインターネットに出られません。`describe-nat-gateways` の絞り込みは `--filter`（単数形）です

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_AWS.xlsx」の「お題 176」シートにあります。

## お題 177 ALB と Auto Scaling

お題 176 の VPC に、インターネット向けの ALB web-alb を置き、その後ろで Web サーバーを Auto Scaling グループ web-asg で動かします。Web サーバーは起動テンプレート web-lt から作られ、ユーザーデータで httpd と、ヘルスチェック用の /health を用意します。ALB のヘルスチェックで異常になったインスタンスは自動で入れ替わり、CPU が高くなると台数が増えます。

### 機器と配線

機器：お題 176 の完成形（minato-vpc・サブネット 4 つ・NAT ゲートウェイ 2 つ・bastion・web-sg・web-role・キーペア）。Web サーバー（web1・web2）は置いていません。R1・ADMIN はお題 176 と同じです。

### 要件

1. alb-sg：80 番を 0.0.0.0/0 から。web-sg の 80 番は alb-sg からだけ（VPC 全体からの許可は外す）
2. ターゲットグループ web-tg（HTTP:80、ヘルスチェックは /health・10 秒ごと・2 回で正常・200）
3. ALB web-alb（インターネット向け、public-a・public-c、alb-sg）、リスナー HTTP:80 → web-tg。/admin/\* は 403（forbidden）を ALB が返す
4. 起動テンプレート web-lt（t3.small、minato-key、web-sg、web-role、IMDSv2、ユーザーデータで httpd・index.html に「インスタンス ID と AZ」・/health に ok、タグ Name=web-asg）
5. Auto Scaling グループ web-asg（private-a・private-c、最小 2・最大 4・希望 2、web-tg、ELB のヘルスチェック、猶予 60 秒）、ターゲット追跡 cpu50（平均 CPU 50%）
6. ADMIN から ALB の DNS 名で、2 台に振り分けられることを確かめる
7. 1 台の httpd を止めると入れ替わり、負荷をかけると 4 台に増えることを確かめる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| alb-sg | in tcp/80 0.0.0.0/0 |
| web-sg | in tcp/80 alb-sg（10.139.0.0/16 は削除）、tcp/22 bastion-sg |
| web-tg | HTTP:80、ターゲットの種類 instance、ヘルスチェック /health・間隔 10 秒・正常 2 回・成功コード 200 |
| web-alb | internet-facing、public-a・public-c、alb-sg。リスナー HTTP:80 → web-tg、ルール 10：パス /admin/\* → 固定応答 403 text/plain forbidden |
| web-lt | AMI al2023、t3.small、minato-key、web-sg、web-role、HttpTokens required、ユーザーデータ（httpd・index.html・/health）、タグ Name=web-asg |
| web-asg | private-a・private-c、2〜4 台（希望 2）、web-tg、ヘルスチェック ELB・猶予 60 秒、ポリシー cpu50（ASGAverageCPUUtilization 50） |

### 進める順番

1. alb-sg → web-sg の 80 番の許可元を付け替え
2. ターゲットグループ → ALB → リスナー → ルール
3. ユーザーデータを書いて base64 → 起動テンプレート
4. Auto Scaling グループ → スケーリングポリシー
5. describe-target-health が healthy になるのを待って curl
6. 1 台の httpd を止める（bastion から SSH）→ アクティビティを見る。stress-ng で負荷 → 台数を見る

### つまずきやすい点

- ALB は 2 つ以上の AZ のサブネットが要る。ALB のノードはパブリックサブネットに置かれ、Web サーバーにはノードのプライベート IP から届く（web-sg は alb-sg を許可元にする）
- ターゲットが全部 unhealthy でも、ALB は全部のターゲットに送る。サイトが見えるからといって正常とは限らない
- Auto Scaling のヘルスチェックを ELB にしないと、httpd が止まっていてもインスタンスは入れ替わらない（EC2 の状態しか見ない）
- 猶予（grace period）より前のヘルスチェックの失敗では入れ替えない。短すぎると起動中に入れ替えが始まる
- 起動テンプレートのユーザーデータは base64 にして入れる（CLI の JSON の UserData）
- ターゲット追跡は、平均が目標を超えた状態が続いてから増やす（すぐには増えない）。減らすのはもっとゆっくり

### 考えてみよう

答えは「解答例」タブのお題 177 の最後にあります。

1. web-sg の 80 番を「VPC 全体から」ではなく「alb-sg から」にしたのはなぜですか。
2. ターゲットグループのヘルスチェックを / ではなく /health にしたのはなぜですか。
3. Auto Scaling グループのヘルスチェックを EC2 ではなく ELB にしたのはなぜですか。

### 変更課題

/admin/\* は ALB が 403 を返していますが、会社（198.51.100.2/32）からだけは管理画面を使えるようにしてください。リスナーに、パス /admin/\* かつ送信元 198.51.100.2/32 のときは web-tg に転送するルール（優先度 5）を足します。

- 確かめ方：describe-rules で 5（/admin/\*・forward）が 10（/admin/\*・fixed-response）より先。ADMIN から http://ALB の DNS 名/admin/ は Web サーバーの応答（このラボでは管理画面が無いので 404）、bastion から（送信元は bastion の Elastic IP）は 403 のまま
- ヒント：`create-rule` の `--conditions` に `Field=path-pattern` と `Field=source-ip,SourceIpConfig={Values=…}` を並べると、両方に合うとき（AND）だけ当たります

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_AWS.xlsx」の「お題 177」シートにあります。

## お題 178 RDS（Multi-AZ）

注文システムのデータベースとして、RDS for MySQL を Multi-AZ で作ります。DB 用のサブネットはインターネットへのルートを持たず、DB には web-sg を付けたインスタンスからだけつなげます。web1 からエンドポイントの名前でつなぎ、フェイルオーバーで AZ が変わってもデータが残ることと、読み取り専用のリードレプリカを確かめます。

### 機器と配線

機器：お題 176 の完成形（minato-vpc、bastion・web1（1a）・web2（1c）、web-sg・web-role）。DB 用のサブネットはまだありません。

### 要件

1. DB 用サブネット db-a（10.139.21.0/24、1a）・db-c（10.139.22.0/24、1c）と、ルートテーブル db-rt（VPC 内だけ）
2. DB サブネットグループ minato-db-subnets（db-a・db-c）
3. rds-sg：3306 を web-sg からだけ
4. RDS for MySQL minato-db（db.t3.micro・20 GB・Multi-AZ・マスター admin／Minato#DB2026・DB 名 appdb・パブリックアクセスなし・バックアップ 7 日・削除保護）
5. web1 に mariadb105 を入れ、エンドポイントでつないでテーブル orders を作って 1 行入れる。bastion からはつながらない
6. フェイルオーバーを伴う再起動で、プライマリの AZ とエンドポイントの IP が変わり、データは残る
7. リードレプリカ minato-db-ro（読み取りだけ）と手動スナップショット minato-db-snap1。削除保護で削除できないことを確かめる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| DB サブネット | db-a 10.139.21.0/24（1a）、db-c 10.139.22.0/24（1c）、db-rt（ローカルだけ） |
| サブネットグループ | minato-db-subnets（db-a・db-c） |
| rds-sg | in tcp/3306 web-sg |
| minato-db | mysql、db.t3.micro、gp2 20 GB、Multi-AZ、admin / Minato#DB2026、appdb、publicly accessible なし、バックアップ保持 7 日、削除保護 |
| リードレプリカ | minato-db-ro（ソース minato-db） |
| スナップショット | minato-db-snap1 |

### 進める順番

1. サブネット 2 つ → db-rt → 関連付け → サブネットグループ
2. rds-sg → create-db-instance → wait db-instance-available → エンドポイントを確かめる
3. web1：mariadb105 → mysql -h エンドポイント → テーブル
4. reboot-db-instance --force-failover → describe-db-instances で AZ → describe-events
5. create-db-instance-read-replica → レプリカで SELECT と INSERT（拒否）→ スナップショット → 削除を試す

### つまずきやすい点

- アプリは IP ではなくエンドポイントの名前でつなぐ。フェイルオーバーすると、名前は同じまま IP がスタンバイ側に変わる
- rds-sg の許可元を「web-sg」にすると、web-sg を付けたインスタンスだけが入れる。IP の範囲で書くより変更に強い
- ERROR 2002 / 2003 は届いていない（SG・ルート）、ERROR 1045 は届いたがユーザーかパスワードが違う
- Multi-AZ のスタンバイは読めない。読み取りを分けたいときはリードレプリカ（非同期でコピー、書き込みは拒否）
- 削除保護が付いている DB は、modify-db-instance --no-deletion-protection にしてからでないと消せない

### 考えてみよう

答えは「解答例」タブのお題 178 の最後にあります。

1. RDS を Multi-AZ にすると、何がよくなりますか。リードレプリカとはどう違いますか。
2. rds-sg の 3306 を「web-sg から」にしたのはなぜですか。アドレス（10.139.11.0/24 など）で書くのと比べてください。
3. アプリが RDS につなぐとき、IP アドレスではなくエンドポイント（名前）を使うのはなぜですか。

### 変更課題

アクセスが増えたので、minato-db のインスタンスクラスを db.t3.small に上げてください（すぐ反映する）。データは残ったままにします。

- 確かめ方：describe-db-instances で db.t3.small・MultiAZ True・available。web1 から orders を SELECT できる
- ヒント：`aws rds modify-db-instance … --db-instance-class db.t3.small --apply-immediately`。`--apply-immediately` を付けないと、次のメンテナンスウィンドウまで待ちます

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_AWS.xlsx」の「お題 178」シートにあります。

## お題 179 S3 と IAM

静的なファイルを置くバケット minato-assets-123456789012 を作ります。web/ は Web サーバーが VPC エンドポイント経由でだけ読めるように、share/ は署名付き URL で社外に渡せるように、dev/ は開発者の IAM ユーザーだけが読み書きできるようにします。ID のポリシー（ロール・ユーザー）・バケットポリシー・エンドポイントのポリシーを組み合わせて、「だれが・どこから・何を」できるかを絞ります。

### 機器と配線

機器：お題 176 の完成形（minato-vpc、bastion・web1・web2、web-role：AmazonSSMManagedInstanceCore・AmazonS3ReadOnlyAccess、S3 のゲートウェイ型エンドポイント）。ADMIN の /root/site にサイトのファイル、/root/report.txt に社外向けの資料があります。

### 要件

1. バケット minato-assets-123456789012（東京。パブリックアクセスはすべてブロック・バージョニング有効・既定の暗号化 SSE-S3）
2. ADMIN の site を web/ に同期、report.txt を share/ に置く
3. web-role の S3 の権限を「web/ の一覧と読み取りだけ」（ポリシー web-s3-read）に絞り、AmazonS3ReadOnlyAccess は外す
4. バケットポリシー：web/ の読み取りは S3 のエンドポイント（s3-gw）を通ったものだけ。暗号化なし（HTTP）の要求はすべて拒否
5. エンドポイントのポリシー：このバケットと、Amazon Linux のリポジトリのバケット（al2023-repos-ap-northeast-1-de612dc2）の読み取りだけ
6. グループ developers（ポリシー dev-s3：dev/ だけ読み書き）と IAM ユーザー dev-tanaka。ADMIN にプロファイル tanaka
7. share/report.txt の署名付き URL（10 分）を外から開ける

### パラメータシート

| 項目 | 値 |
| --- | --- |
| バケット | minato-assets-123456789012、ap-northeast-1、BPA すべて有効、バージョニング Enabled、SSE-S3 |
| web-s3-read（web-role） | s3:ListBucket（s3:prefix web/\*）、s3:GetObject arn:aws:s3:::minato-assets-123456789012/web/\* |
| バケットポリシー | Deny s3:GetObject web/\* 条件 StringNotEquals aws:SourceVpce ＝ s3-gw の ID。Deny s3:\* 条件 Bool aws:SecureTransport false |
| エンドポイントのポリシー | Allow s3:\* このバケット、Allow s3:GetObject arn:aws:s3:::al2023-repos-ap-northeast-1-de612dc2/\* |
| dev-s3（developers） | s3:ListBucket（prefix dev/\*）、s3:GetObject・PutObject・DeleteObject dev/\* |
| IAM ユーザー | dev-tanaka（グループ developers、アクセスキーを ADMIN のプロファイル tanaka に） |

### 進める順番

1. create-bucket → BPA とバージョニング → sync・cp
2. web-s3-read を作って web-role に付け、AmazonS3ReadOnlyAccess を外す
3. エンドポイントの ID を確かめる → バケットポリシー → エンドポイントのポリシー
4. グループ → ポリシー → ユーザー → アクセスキー → aws configure --profile tanaka
5. ADMIN・web1・tanaka でそれぞれ試す → presign

### つまずきやすい点

- 拒否の判定は「明示的な Deny がどこかにある → 拒否」「どこかに Allow がある → 許可」「どこにもない → 拒否」。バケットポリシーの Deny は、管理者（minato-admin）にも効く
- aws:SourceVpce はゲートウェイ型エンドポイントを通った要求にだけ付く。ADMIN（インターネット経由）からの web/ は読めなくなる
- エンドポイントのポリシーを絞ると、そのエンドポイントを通る dnf（Amazon Linux のリポジトリは S3）も止まる
- s3:ListBucket の Resource はバケット（arn:aws:s3:::名前）、GetObject はオブジェクト（arn:aws:s3:::名前/\*）
- 署名付き URL は、作った人の権限で読める URL。期限を過ぎると使えない

### 考えてみよう

答えは「解答例」タブのお題 179 の最後にあります。

1. バケットの「パブリックアクセスをすべてブロック」を有効にしたまま、署名付き URL で外から report.txt を開けたのはなぜですか。
2. web-role の権限を AmazonS3ReadOnlyAccess から web-s3-read（web/ の一覧と読み取りだけ）に絞ったのはなぜですか。
3. バージョニングを有効にすると、何がよいですか。気をつけることは何ですか。

### 変更課題

share/ は一時的な受け渡し用なので、置いてから 30 日たったファイルは自動で消すことにします。また、バージョニングで残る古いバージョンは 90 日で消します。ライフサイクルルールを設定してください。

- 確かめ方：`aws s3api get-bucket-lifecycle-configuration` に、share/ の Expiration 30 日と、古いバージョン（NoncurrentVersionExpiration）90 日の 2 つのルール
- ヒント：`put-bucket-lifecycle-configuration` に JSON のファイルで渡します。ルールごとに ID・Filter（Prefix）・Status を書きます

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_AWS.xlsx」の「お題 179」シートにあります。

## お題 180 Route 53

Route 53 で登録済みのドメイン minato-shop.jp の DNS を作ります。www は ALB のエイリアスにして、ALB が止まったら（ヘルスチェックで異常）メンテナンス用の sorry サーバーに切り替わるフェイルオーバーにします。頂点（minato-shop.jp）も www と同じにし、メールの MX と SPF の TXT も入れます。VPC の中だけで使う名前は、プライベートホストゾーン minato.internal に作ります。

### 機器と配線

機器：お題 177 の完成形（web-alb・web-asg）、Route 53 のパブリックホストゾーン minato-shop.jp（ドメインの登録とネームサーバーは設定済み）、sorry サーバー（public-c、sorry-sg で 80 番、Elastic IP sorry-eip、「ただいまメンテナンス中です」）。ADMIN に bind-utils（dig）があります。

### 要件

1. ヘルスチェック web-alb-hc（HTTP、ALB の DNS 名・80 番・/health、10 秒ごと、2 回で異常）
2. www.minato-shop.jp：フェイルオーバー。プライマリ＝ALB へのエイリアス（ヘルスチェック web-alb-hc、ターゲットのヘルスを評価）、セカンダリ＝sorry の Elastic IP（A、TTL 60）
3. 頂点 minato-shop.jp は www へのエイリアス
4. MX（10 mail.minato-shop.jp）と TXT（"v=spf1 -all"）
5. プライベートホストゾーン minato.internal（minato-vpc）に bastion.minato.internal（A、bastion のプライベート IP）と web.minato.internal（CNAME、ALB の DNS 名）
6. ADMIN から dig と curl で確かめる。web-asg を 0 台にすると sorry に切り替わり、2 台に戻すと ALB に戻る

### パラメータシート

| 項目 | 値 |
| --- | --- |
| ヘルスチェック | web-alb-hc（呼び出し元の参照 web-alb-hc-1）：HTTP、FQDN ＝ ALB の DNS 名、ポート 80、パス /health、間隔 10 秒、失敗のしきい値 2 |
| www（プライマリ） | A エイリアス dualstack.＜ALB の DNS 名＞（ゾーン Z14GRHDCWA56QT）、SetIdentifier primary、Failover PRIMARY、HealthCheckId web-alb-hc、EvaluateTargetHealth true |
| www（セカンダリ） | A sorry-eip の IP、TTL 60、SetIdentifier secondary、Failover SECONDARY |
| 頂点 | A エイリアス www.minato-shop.jp（同じゾーン）、EvaluateTargetHealth true |
| MX・TXT | MX 10 mail.minato-shop.jp（TTL 3600）、TXT "v=spf1 -all"（TTL 3600） |
| minato.internal | プライベート、minato-vpc。bastion A ＜bastion のプライベート IP＞、web CNAME ＜ALB の DNS 名＞ |

### 進める順番

1. ゾーンの ID・ALB の DNS 名・sorry の IP を変数に
2. ヘルスチェックを作って状態を見る
3. レコードの変更（JSON）を 1 回の change-resource-record-sets で
4. dig・curl → web-asg を 0 台 → ヘルスチェックの状態と dig → 2 台に戻す
5. プライベートホストゾーン → レコード → bastion から dig

### つまずきやすい点

- 頂点（ゾーンの名前そのもの）には CNAME を置けない。Route 53 のエイリアス（A）を使う
- ALB の IP は変わる。ALB へは IP ではなくエイリアスで向ける
- フェイルオーバーのプライマリに、ヘルスチェックか EvaluateTargetHealth のどちらもないと、ALB が全部 503 でも切り替わらない
- Route 53 のヘルスチェッカーはインターネットから来る。ALB の SG（alb-sg）が 0.0.0.0/0 の 80 を許していないと異常になる
- プライベートホストゾーンは関連付けた VPC の中（VPC の DNS 10.139.0.2）からだけ見える。ADMIN からは引けない

### 考えてみよう

答えは「解答例」タブのお題 180 の最後にあります。

1. www のプライマリを ALB への「エイリアス」にしたのはなぜですか。CNAME と比べてください。
2. 頂点（minato-shop.jp）に CNAME を作れなかったのはなぜですか。
3. セカンダリ（sorry）の TTL を 60 秒と短くしたのはなぜですか。

### 変更課題

スマートフォンのアプリが使う API の名前 api.minato-shop.jp を作ってください。ALB へのエイリアス（ターゲットのヘルスを評価）で、www とは違い、障害のときも sorry には切り替えません（API に HTML の sorry ページを返しても、アプリは読めないため）。

- 確かめ方：list-resource-record-sets に api.minato-shop.jp. の A（エイリアス、ALB の DNS 名）。ADMIN から `dig +short api.minato-shop.jp` が ALB のアドレス、`curl http://api.minato-shop.jp/` がインスタンス ID と AZ
- ヒント：エイリアスの HostedZoneId は、ALB（東京リージョン）のもの（www のレコードと同じ）を使います

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_AWS.xlsx」の「お題 180」シートにあります。

## お題 181 監視とログ（CloudWatch・SNS・VPC フローログ・CloudTrail）

運用のための通知・監視・ログを作ります。SNS で運用チームのメールに通知し、web1 の CPU のアラームで確かめます。CloudWatch エージェントで httpd のログとメモリを送り、404 の多さをメトリクスフィルターで数えます。VPC フローログで拒否された通信を調べ、CloudTrail の証跡で API の操作を残し、セキュリティグループの変更を検知します。

### 機器と配線

機器：お題 176 の完成形（minato-vpc、bastion・web1・web2（httpd、ロール web-role））。ADMIN に jq があります。メールはコンソールの SNS ›「メールの受信トレイ」で読みます（ops@minato-shop.jp あて）。

### 要件

1. SNS トピック ops-alerts、ops@minato-shop.jp のメール購読（確認のリンクを開く）
2. アラーム web1-cpu-high（AWS/EC2 CPUUtilization、web1、平均・60 秒・2 回中 2 回 > 70）→ ALARM と OK で ops-alerts。stress-ng で負荷をかけてメールを確かめる
3. web-role に CloudWatchAgentServerPolicy。エージェントの設定はパラメータストア AmazonCloudWatch-web（access\_log → /minato/web/httpd/access、error\_log → /minato/web/httpd/error、保持 30 日、mem\_used\_percent）。web1・web2 にエージェント
4. メトリクスフィルター http-404（access\_log の 404 → Minato/Web NotFoundCount）と、アラーム web-404（5 分の合計 ≧ 1、欠落は正常扱い）→ ops-alerts
5. VPC フローログ（minato-vpc、すべて、CloudWatch Logs /minato/vpc/flowlogs、ロール vpc-flowlogs-role）。Logs Insights で REJECT を調べる
6. CloudTrail の証跡 minato-trail（S3 バケット minato-trail-123456789012、全リージョン、ログファイルの検証、CloudWatch Logs /minato/cloudtrail）。SG の変更を数えるメトリクスフィルターとアラーム sg-changed → ops-alerts

### パラメータシート

| 項目 | 値 |
| --- | --- |
| SNS | ops-alerts、email ops@minato-shop.jp |
| web1-cpu-high | AWS/EC2 CPUUtilization InstanceId=web1、Average、60 秒、評価 2・2 回、> 70、ALARM・OK → ops-alerts |
| エージェント | パラメータ AmazonCloudWatch-web（agent.run\_as\_user root、logs：access\_log・error\_log、{instance\_id}、30 日、metrics：CWAgent mem\_used\_percent、InstanceId を付ける） |
| http-404 | /minato/web/httpd/access、パターン \[ip, id, user, timestamp, request, status\_code=404, size\]、Minato/Web NotFoundCount 値 1 既定 0 |
| web-404 | Minato/Web NotFoundCount、Sum、300 秒、1 回、≧ 1、notBreaching → ops-alerts |
| フローログ | VPC minato-vpc、ALL、/minato/vpc/flowlogs、vpc-flowlogs-role（vpc-flow-logs.amazonaws.com） |
| CloudTrail | minato-trail、S3 minato-trail-123456789012（バケットポリシー）、マルチリージョン、ログファイルの検証、/minato/cloudtrail（cloudtrail-cwl-role） |
| sg-changed | フィルター sg-changes（Authorize/Revoke SecurityGroupIngress・Create/Delete SecurityGroup）→ Minato/Security SecurityGroupChanges、Sum 300 秒 ≧ 1 → ops-alerts |

### 進める順番

1. トピック → 購読 → 受信トレイで確認 → publish で試す
2. アラーム → INSUFFICIENT\_DATA → OK → web1 で stress-ng → ALARM とメール → 止めて OK
3. パラメータ → ロールにポリシー → web1・web2 でエージェントを入れて fetch-config → ログとメトリクス
4. メトリクスフィルター → アラーム → 404 を起こす
5. フローログのロール → create-flow-logs → 拒否される通信を起こす → filter-log-events・Logs Insights
6. 証跡のバケットとバケットポリシー → ロググループとロール → create-trail → start-logging → フィルターとアラーム → SG を変えて確かめる

### つまずきやすい点

- メールの購読は、確認のリンクを開くまで PendingConfirmation で、通知は届かない
- アラームは状態が変わったときだけ通知する。ALARM のままなら 2 通目は来ない。試すだけなら set-alarm-state
- エージェントが送れないとき、理由は /opt/aws/amazon-cloudwatch-agent/logs/amazon-cloudwatch-agent.log の E! の行（権限なら AccessDenied）
- メトリクスフィルターは、作ったあとに届いたログだけを数える
- CloudTrail の S3 への配信には、cloudtrail.amazonaws.com に書かせるバケットポリシーが要る。ないと create-trail が拒否される
- フローログの 1 行は「version account eni src dst srcport dstport protocol packets bytes start end action status」。スペース区切りのパターンで絞れる

### 考えてみよう

答えは「解答例」タブのお題 181 の最後にあります。

1. アラーム web1-cpu-high を「2 回中 2 回」にしたのはなぜですか。
2. web-404 で「欠落は正常扱い」（notBreaching）にしたのはなぜですか。
3. VPC フローログと CloudTrail は、それぞれ何を調べるときに使いますか。

### 変更課題

監査の求めで、httpd のログ（access・error）を 90 日残すことになりました。また web-404 の知らせが多すぎるので、5 分間に 5 回以上の 404 で知らせるように変えてください。

- 確かめ方：describe-log-groups で /minato/web/httpd/access・error が 90。describe-alarms で web-404 のしきい値が 5、GreaterThanOrEqualToThreshold、notBreaching のまま
- ヒント：`aws logs put-retention-policy`。アラームは同じ名前で `put-metric-alarm` を流すと上書きされます（ほかの値も全部書き直す）

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_AWS.xlsx」の「お題 181」シートにあります。

## お題 182 Systems Manager（Session Manager・Run Command・パラメータストア・Patch Manager）

SSH の鍵と踏み台に頼らずに、Systems Manager でサーバーを管理します。インスタンスは SSM エージェントがロールの権限で Systems Manager に登録すると「マネージドノード」になり、Session Manager でシェルに入れ、Run Command で一斉にコマンドを流せます。設定値はパラメータストアに置き、インターネットに出られないサブネットのサーバーは、インターフェイス型エンドポイントで管理します。最後に Patch Manager でパッチの状態を調べて当てます。

### 機器と配線

機器：お題 176 の完成形（minato-vpc、bastion・web1・web2（ロール web-role：AmazonSSMManagedInstanceCore を含む））と、NAT ゲートウェイへのルートがないサブネット isolated-a（10.139.21.0/24、1a、ルートテーブル isolated-rt）の batch1（web-sg・web-role）。

### 要件

1. フリートマネージャーで web1・web2 がマネージドノード。bastion がならない理由を調べ、ロール bastion-ssm-role（AmazonSSMManagedInstanceCore）を付けてオンラインにする
2. ADMIN に session-manager-plugin を入れ、aws ssm start-session で web1 に入る（ssm-user、sudo できる）
3. Run Command：AWS-RunShellScript で web1・web2 の httpd の状態を確かめ、出力を S3 バケット minato-ssm-out-123456789012（runcmd/）に残す（web-role に s3:PutObject を足す）
4. パラメータストア：/minato/web/message（String）と /minato/db/password（SecureString）。web1 から読む
5. isolated-a の batch1：インターフェイス型エンドポイント ssm・ssmmessages・ec2messages（プライベート DNS 有効、SG vpce-sg：443 を VPC から）でオンラインにする。インターネットには出られないまま
6. Patch Manager：AWS-RunPatchBaseline の Scan で欠けているパッチを見て、web1 に Install（RebootIfNeeded）

### パラメータシート

| 項目 | 値 |
| --- | --- |
| bastion-ssm-role | 信頼 ec2.amazonaws.com、AmazonSSMManagedInstanceCore、インスタンスプロファイル同名、bastion に関連付け |
| Run Command の出力 | S3 minato-ssm-out-123456789012、プレフィックス runcmd。web-role のインラインポリシー ssm-output（s3:PutObject） |
| パラメータ | /minato/web/message String "welcome to minato"、/minato/db/password SecureString（aws/ssm キー） |
| vpce-sg | in tcp/443 10.139.0.0/16 |
| エンドポイント | com.amazonaws.ap-northeast-1.ssm・ssmmessages・ec2messages、Interface、isolated-a、vpce-sg、プライベート DNS 有効 |
| パッチ | AWS-RunPatchBaseline（既定のベースライン：リリースから 7 日で承認）、Operation Scan / Install、RebootOption RebootIfNeeded |

### 進める順番

1. describe-instance-information → コンソールのフリートマネージャーで「マネージドノードになっていない理由」
2. ロール → プロファイル → associate-iam-instance-profile → オンラインを確かめる（bastion のエージェントのログ）
3. ADMIN：session-manager-plugin → start-session
4. バケットとロールの権限 → send-command → list-command-invocations・get-command-invocation
5. put-parameter（String・SecureString）→ web1 で get-parameter（--with-decryption）
6. vpce-sg → エンドポイント 3 つ → batch1 から名前と 443 → 443 を許可 → オンライン
7. Scan → describe-instance-patch-states・describe-instance-patches → Install

### つまずきやすい点

- マネージドノードになる条件は 3 つ：エージェントが動いている、ロールに AmazonSSMManagedInstanceCore、ssm・ec2messages・ssmmessages に 443 で届く（NAT かエンドポイント）
- start-session は ADMIN 側に session-manager-plugin が要る。入ると ssm-user（sh）。sudo -i で root
- Run Command の出力を S3 に置くのは、インスタンスのロールの権限。ロールに PutObject がないと、コマンドは成功しても出力が届かない
- SecureString は --with-decryption を付けないと暗号文のまま
- インターフェイス型エンドポイントは「ENI＋SG」。プライベート DNS を有効にすると、ssm.ap-northeast-1.amazonaws.com がエンドポイントの IP になる。SG で 443 を許さないと届かない
- 既定のパッチベースラインは、出てから 7 日たったパッチだけを承認する。新しすぎるものは Missing に数えない

### 考えてみよう

答えは「解答例」タブのお題 182 の最後にあります。

1. Session Manager で入ると、SSH（22 番）より何がよいですか。
2. /minato/db/password を SecureString にしたのはなぜですか。String と何が違いますか。
3. isolated-a の batch1 をオンラインにするのに、インターフェイス型エンドポイントが 3 つ（ssm・ssmmessages・ec2messages）要ったのはなぜですか。

### 変更課題

年末のセールのお知らせを Web に出します。パラメータ /minato/web/message を「year-end sale until 12/31」に更新し、Run Command で web1・web2 の /var/www/html/message.txt にその値を書き出してください（サーバーに入らずに）。

- 確かめ方：get-parameter-history で新しいバージョン。list-command-invocations で 2 台とも Success。bastion から `curl http://10.139.11.10/message.txt` と `http://10.139.12.10/message.txt` が新しい文
- ヒント：put-parameter は同じ名前に書くとき `--overwrite` が要ります。Run Command のコマンドの中で `aws ssm get-parameter` を使えば、値をコマンドに書かずに済みます

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_AWS.xlsx」の「お題 182」シートにあります。

## お題 183 VPC ピアリング・Transit Gateway・Site-to-Site VPN・Direct Connect・Route 53 Resolver

minato-vpc に加えて、開発用の dev-vpc と共有サービスの shared-vpc があります。dev-vpc とはピアリングで、shared-vpc と社内とは Transit Gateway でつなぎます。社内（R1）からは Site-to-Site VPN と Direct Connect の両方で TGW に入り、BGP で経路を交換します（Direct Connect を優先）。名前解決は Route 53 Resolver で、社内から minato.internal を、VPC から corp.minato.local を引けるようにします。

### 機器と配線

機器：お題 176 の minato-vpc（web1 10.139.11.10・web2）、dev-vpc（10.146.0.0/16、dev-a、dev1 10.146.1.10、dev-sg）、shared-vpc（10.200.0.0/16、shared-a・shared-c、svc1 10.200.1.10、shared-sg）。社内：R1・SW1・ADMIN（192.168.1.10、DNS は DNS1）・DNS1（192.168.1.53、BIND、ゾーン corp.minato.local、intranet 192.168.1.80）。R1 の Gi0/2 は Direct Connect のロケーションの DX-EqTY2 までつながっています（接続 minato-dx は使用可能）。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | R1 | GigabitEthernet0/0 | INTERNET | port1 |
| 2 | R1 | GigabitEthernet0/1 | SW1 | GigabitEthernet0/1 |
| 3 | SW1 | FastEthernet0/1 ・ 0/2 | ADMIN ・ DNS1 | Ethernet0 |
| 4 | R1 | GigabitEthernet0/2 | DX-EqTY2 | （Direct Connect） |

### 要件

1. ピアリング minato-dev（minato-vpc ↔ dev-vpc）。両側のルート、web-sg に 80 番を 10.146.0.0/16 から、private-acl にルール 120（10.146.0.0/16）。dev1 から web1 の HTTP。dev1 はピアリングの先の NAT や TGW は使えない（推移しない）
2. Transit Gateway minato-tgw（AS 64512、既定の関連付けと伝播は無効）。minato-vpc（private-a・private-c）と shared-vpc（shared-a・shared-c）をアタッチ
3. TGW のルートテーブル rt-prod（minato を関連付け、shared・VPN・DX を伝播）と rt-shared（shared・VPN・DX を関連付け、minato・shared・VPN・DX を伝播）。VPC のルート（minato → 10.200.0.0/16・192.168.0.0/16、shared → 10.139.0.0/16・192.168.0.0/16 を TGW へ）、shared-sg に 80 番
4. Site-to-Site VPN：カスタマーゲートウェイ minato-r1（198.51.100.2、AS 65000）、TGW への VPN 接続（動的ルーティング）。サンプル設定で R1 に IPsec トンネル 2 本と BGP（192.168.1.0/24 を広告）
5. Direct Connect：DX ゲートウェイ minato-dxgw（AS 64513）、トランジット VIF minato-tvif（VLAN 100、R1 169.254.100.1/30・AWS 169.254.100.2/30）、TGW と関連付け（許可するプレフィックス 10.139.0.0/16・10.200.0.0/16）。R1 の Gi0/2.100 と BGP。192.168.1.0/24 へは DX が優先
6. Route 53 Resolver：インバウンドエンドポイント minato-inbound（private-a・private-c、resolver-sg で 53 を社内から）。DNS1 に minato.internal の転送ゾーン
7. アウトバウンドエンドポイント minato-outbound とルール corp-forward（corp.minato.local → 192.168.1.53）を minato-vpc に関連付け。web1 から intranet.corp.minato.local が引ける（dev-vpc は引けない）

### パラメータシート

| 項目 | 値 |
| --- | --- |
| ピアリング | minato-dev：minato-vpc → dev-vpc。private-rt-a・c：10.146.0.0/16 → pcx。dev-rt：10.139.0.0/16 → pcx。web-sg in tcp/80 10.146.0.0/16。private-acl in 120 all 10.146.0.0/16 allow |
| TGW | minato-tgw、Amazon 側 AS 64512、DefaultRouteTableAssociation・Propagation disable |
| アタッチメント | minato（private-a・private-c）、shared（shared-a・shared-c）、VPN、DX ゲートウェイ |
| rt-prod | 関連付け minato。伝播 shared・VPN・DX |
| rt-shared | 関連付け shared・VPN・DX。伝播 minato・shared・VPN・DX |
| VPC のルート | private-rt-a・c：10.200.0.0/16・192.168.0.0/16 → TGW。shared-rt：10.139.0.0/16・192.168.0.0/16 → TGW |
| SG・NACL | shared-sg in tcp/80 10.139.0.0/16・192.168.0.0/16。web-sg in tcp/80 192.168.0.0/16。private-acl in 130 all 192.168.0.0/16 |
| VPN | CGW minato-r1 198.51.100.2 AS 65000、ipsec.1、StaticRoutesOnly false。R1：Tunnel1 169.254.10.2/30 → 203.0.113.100、Tunnel2 169.254.11.2/30 → 203.0.113.101、BGP 65000 ↔ 64512、network 192.168.1.0/24 |
| Direct Connect | minato-dxgw AS 64513、minato-tvif VLAN 100 ASN 65000 MTU 1500、169.254.100.1/30（R1）・.2（AWS）、許可プレフィックス 10.139.0.0/16・10.200.0.0/16。R1：Gi0/2.100 dot1Q 100、neighbor 169.254.100.2 remote-as 64513 |
| Resolver | resolver-sg in udp・tcp/53 192.168.0.0/16。minato-inbound（private-a・private-c）。minato-outbound（resolver-out-sg）、ルール corp-forward corp.minato.local → 192.168.1.53:53、minato-vpc に関連付け |
| DNS1 | zone "minato.internal" type forward、forward only、forwarders（インバウンドの 2 つの IP） |

### 進める順番

1. ID を変数に → ピアリングの作成と承認 → 片側ずつルートを足して確かめる → SG → NACL
2. TGW → アタッチメント 2 つ → ルートテーブル 2 つ → 関連付けと伝播 → VPC のルート → shared-sg
3. CGW → VPN 接続 → アタッチメントの関連付けと伝播 → サンプル設定（Cisco）→ R1 に入れる → トンネルと BGP を確かめる → 社内向けのルート・SG・NACL
4. DX ゲートウェイ → トランジット VIF → TGW と関連付け → アタッチメントの関連付けと伝播 → R1 のサブインターフェイスと BGP
5. resolver-sg → インバウンド → DNS1 の転送 → ADMIN から dig
6. アウトバウンド → ルール → 関連付け → web1・dev1 から dig

### つまずきやすい点

- ピアリングは承認しないと active にならない。ルートは両側に要る（片側だけだと行きしか届かない）。さらに相手側の SG と NACL も許可が要る
- ピアリングは推移しない。dev1 は minato-vpc の NAT ゲートウェイや TGW を使って先に行けない
- TGW は「送信元のアタッチメントが関連付いたルートテーブル」で宛先を探す。行き（rt-prod）と帰り（rt-shared）の両方に経路が要る
- VPN のトンネルは、R1 の設定が入るまで DOWN。BGP で 192.168.1.0/24 が来て初めて、TGW が社内への経路を持つ
- 同じプレフィックスを VPN と DX の両方から受けたら、TGW は DX を優先する
- インバウンドエンドポイントは 2 つ以上の IP（AZ）が要る。DNS1 から 53 番を許す SG も要る
- Resolver のルールは関連付けた VPC だけに効く

### 考えてみよう

答えは「解答例」タブのお題 183 の最後にあります。

1. ピアリングでは、dev1 から shared-vpc や本社へ行けないのはなぜですか（推移しない）。
2. Transit Gateway で、既定の関連付けと伝播を無効にし、ルートテーブルを rt-prod と rt-shared に分けたのはなぜですか。
3. 本社（192.168.1.0/24）へは VPN と Direct Connect の両方の経路がありますが、DX が使われるのはなぜですか。DX が切れるとどうなりますか。

### 変更課題

本社に新しいネットワーク 192.168.2.0/24 ができました（ここでは R1 の Loopback2 192.168.2.1 で代わりにします）。BGP で AWS に広告し、web1 から届くようにしてください。

- 確かめ方：TGW のルートテーブル rt-prod に 192.168.2.0/24（direct-connect-gateway、active）。web1 から `ping -c 2 192.168.2.1` が 2 received
- ヒント：AWS 側の設定（VPC のルートの 192.168.0.0/16、TGW の伝播）はそのままで足ります。直すのは R1 の BGP（network）だけです

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_AWS.xlsx」の「お題 183」シートにあります。

## お題 184 ACM・HTTPS・AWS WAF

お題 177 の ALB（HTTP:80 だけ）を、ACM の公開証明書で HTTPS にします。証明書は DNS 検証（Route 53 に CNAME）で発行し、www と頂点の両方の名前を入れます。HTTP は HTTPS にリダイレクトします。さらに AWS WAF の Web ACL を ALB に関連付け、マネージドルールで SQL インジェクション・XSS・既知の攻撃を止め、レート制限と IP のブロックリストを入れ、ログで何を止めたかを調べます。

### 機器と配線

機器：お題 177 の完成形（web-alb・web-tg・web-asg）、Route 53 のパブリックホストゾーン minato-shop.jp（www は ALB へのエイリアス）。インターネットに試験用の端末 ATTACKER（203.0.113.66）がいます。ADMIN に bind-utils と jq があります。

### 要件

1. ACM：minato-shop.jp と www.minato-shop.jp の公開証明書（DNS 検証）。検証用の CNAME を Route 53 に作り、ISSUED にする（内部の名前は要求できないことも確かめる）
2. alb-sg に 443、ALB に HTTPS:443（ACM の証明書・ELBSecurityPolicy-TLS13-1-2-2021-06）→ web-tg。HTTP:80 は HTTPS:443 へ 301 リダイレクト。頂点 minato-shop.jp も ALB へのエイリアス
3. IP セット blocklist（192.0.2.10/32）
4. Web ACL minato-web-acl（REGIONAL、既定は許可）：block-ip（0）、AWSManagedRulesCommonRuleSet（10）、AWSManagedRulesSQLiRuleSet（20、最初はカウント）、AWSManagedRulesKnownBadInputsRuleSet（30）、rate-limit（40、1 IP 5 分 100 回でブロック）
5. ログを CloudWatch Logs の aws-waf-logs-minato に出し、ALB に関連付ける
6. ATTACKER から SQLi・XSS・User-Agent なし・Log4j を試す。SQLi をカウントからブロックに変える（ロックトークン）
7. レート制限・ログ（Logs Insights・メトリクス）を確かめ、ATTACKER を blocklist に入れる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| 証明書 | minato-shop.jp（SAN www.minato-shop.jp）、DNS 検証、RSA 2048 |
| alb-sg | in tcp/443 0.0.0.0/0 を追加 |
| リスナー | HTTPS:443 → web-tg、証明書 ACM、ELBSecurityPolicy-TLS13-1-2-2021-06。HTTP:80 → redirect HTTPS:443 HTTP\_301 |
| DNS | 検証用 CNAME 2 つ、頂点 minato-shop.jp A エイリアス ALB |
| blocklist | REGIONAL、IPV4、192.0.2.10/32（あとで 203.0.113.66/32 を追加） |
| minato-web-acl | REGIONAL、既定 Allow。block-ip 0 Block、common 10、sqli 20（Count → None）、bad-inputs 30、rate-limit 40（Limit 100、300 秒、IP）Block。すべてメトリクスとサンプル有効 |
| ログ | aws-waf-logs-minato（名前は aws-waf-logs- で始める） |

### 進める順番

1. ID を変数に → request-certificate → describe-certificate で検証用の CNAME
2. CNAME を UPSERT → wait certificate-validated
3. alb-sg → HTTPS リスナー → HTTP を redirect に → 頂点のエイリアス
4. ATTACKER から 301・HTTPS・証明書を確かめる
5. IP セット → rules.json → check-capacity → create-web-acl → ロググループ → put-logging-configuration → associate-web-acl
6. ATTACKER から攻撃 → LockToken を取って SQLi をブロックに → サンプル
7. 110 回の連打 → ログとメトリクス → blocklist を更新

### つまずきやすい点

- DNS 検証は、ACM が出した CNAME が公開 DNS で見えるまで PENDING\_VALIDATION。ACM は .internal・.local などの内部の名前には公開証明書を出さない
- 証明書に入っていない名前で開くとエラー（ALB の DNS 名そのものも入っていない）。www と頂点の両方を入れる
- 使用中の証明書は削除できない（ResourceInUseException）
- マネージドルールのグループは「OverrideAction」（None で中のルールのとおり、Count で数えるだけ）、自分のルールは「Action」
- update-web-acl は全体の置き換えで、直前に get-web-acl で取った LockToken が要る。古いトークンは WAFOptimisticLockException
- WAF のログの宛先のロググループ名は aws-waf-logs- で始める
- レート制限は IP ごとの数。NAT の内側の社員は 1 つの IP に見える

### 考えてみよう

答えは「解答例」タブのお題 184 の最後にあります。

1. SQLi のルールを、最初は「カウント」で入れてから「ブロック」に変えたのはなぜですか。
2. Web ACL を変えるときにロックトークンが要るのはなぜですか。
3. レート制限（1 IP 5 分 100 回）は、どんな攻撃を防ぎますか。会社や大きな組織からのアクセスで困ることはありますか。

### 変更課題

攻撃が続くので、rate-limit を 5 分 50 回に下げます。ただし会社（198.51.100.2）からは負荷試験などで多くつなぐので、IP セット office を作り、ルール office-allow（優先度 1、許可）で会社のアクセスを先に通してください。

- 確かめ方：get-web-acl のルールが 0 block-ip → 1 office-allow → 10・20・30 → 40 rate-limit、rate-limit の Limit が 50。ADMIN から 60 回つないで、60 回とも 200
- ヒント：rules.json の先頭（block-ip の次）に office-allow を足し、`update-web-acl` はロックトークン付きで。許可（Allow）に当たると、その後ろのルールは見ません

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_AWS.xlsx」の「お題 184」シートにあります。

## お題 185 Amazon EFS と AWS Backup

Web サーバー 2 台（web1：1a、web2：1c）で同じファイルを使うために、EFS（NFS のマネージドサービス）を作ります。マウントは amazon-efs-utils の TLS で、再起動しても fstab で自動でマウントします。アプリ用にはアクセスポイントで決まったユーザーとディレクトリを使わせ、TLS なしのマウントはファイルシステムポリシーで拒否します。AWS Backup で毎日のバックアップを予定し、オンデマンドのバックアップから消したファイルを項目単位で戻します。

### 機器と配線

機器：お題 176 の完成形（minato-vpc、bastion・web1（1a）・web2（1c）（httpd、ロール web-role））。ADMIN に jq があります。

### 要件

1. efs-sg：NFS（2049）を web-sg からだけ
2. EFS minato-efs（暗号化・汎用・スループット Elastic・タグ Name=minato-efs・backup=daily）、マウントターゲットを private-a・private-c に（efs-sg）
3. web1・web2：amazon-efs-utils、/var/www/html/shared に TLS でマウント、fstab（\_netdev,tls）にも書く。web1 で書いたファイルが web2 で見え、httpd でも出る
4. アクセスポイント app-ap（POSIX ユーザー 1000:1000、ルート /app を 1000:1000・0755 で作る）。web1 で TLS ＋アクセスポイントでマウント
5. ファイルシステムポリシー：aws:SecureTransport が false の接続を拒否。ライフサイクル：30 日で IA、1 回のアクセスで標準に戻す
6. AWS Backup：ロール minato-backup-role（backup.amazonaws.com、AWSBackupServiceRolePolicyForBackup・ForRestores）、ボールト minato-vault、プラン minato-daily（毎日 2:00 JST、35 日保持）、タグ backup=daily で選択
7. オンデマンドで EFS（と web1）をバックアップし、消した hello.html を同じファイルシステムに項目単位で復元する

### パラメータシート

| 項目 | 値 |
| --- | --- |
| efs-sg | in tcp/2049 web-sg |
| minato-efs | 作成トークン minato-efs、暗号化、generalPurpose、elastic、タグ Name=minato-efs・backup=daily |
| マウントターゲット | private-a（1a）・private-c（1c）、efs-sg |
| マウント | ＜fs-ID＞:/ /var/www/html/shared efs \_netdev,tls 0 0 |
| app-ap | PosixUser 1000:1000、RootDirectory /app（CreationInfo 1000:1000 0755）、タグ Name=app-ap |
| ポリシー | Deny（Principal \*）elasticfilesystem:\* 条件 Bool aws:SecureTransport false。ライフサイクル TransitionToIA AFTER\_30\_DAYS、TransitionToPrimaryStorageClass AFTER\_1\_ACCESS |
| minato-backup-role | 信頼 backup.amazonaws.com、AWSBackupServiceRolePolicyForBackup・AWSBackupServiceRolePolicyForRestores |
| minato-daily | ルール daily-2am-jst：minato-vault、cron(0 17 \* \* ? \*)（UTC）、開始 60 分・完了 180 分、35 日で削除。選択 tag-daily：backup=daily |

### 進める順番

1. efs-sg → create-file-system → マウントターゲット 2 つ
2. web1：efs-utils → mkdir → mount -t efs -o tls → fstab → ファイルを書く。web2：fstab → mount -a → 読む
3. アクセスポイント → web1 でマウント（-o tls,accesspoint=…）
4. ファイルシステムポリシー → ライフサイクル → web2 で TLS なしのマウントが拒否されることを確かめる
5. ロール → ボールト → プラン → 選択 → start-backup-job → 復旧ポイント → start-restore-job

### つまずきやすい点

- EFS の名前（fs-….efs.ap-northeast-1.amazonaws.com）は、引いた AZ のマウントターゲットの IP を返す。その AZ にマウントターゲットがないとマウントできない
- マウントターゲットの SG で 2049 を許さないとタイムアウト。許可元は web-sg
- fstab の efs には \_netdev を付ける（ネットワークより先にマウントしようとして止まらない）
- ファイルシステムの最上位は root:root 755。一般ユーザーに書かせるならアクセスポイントで
- アクセスポイントは TLS と一緒に使う（-o tls,accesspoint=…）
- AWS Backup の cron は UTC。2:00 JST は cron(0 17 \* \* ? \*)。1 時間より短い間隔は作れない
- ロールの信頼ポリシーが backup.amazonaws.com でないと、ジョブは FAILED
- 項目単位の復元は、同じファイルシステムの aws-backup-restore\_＜時刻＞ に戻る

### 考えてみよう

答えは「解答例」タブのお題 185 の最後にあります。

1. EFS を TLS でマウントし、ファイルシステムポリシーで「aws:SecureTransport が false なら拒否」にしたのはなぜですか。
2. アクセスポイント app-ap で POSIX ユーザー 1000:1000 とルート /app を決めると、何がよいですか。
3. AWS Backup で、バックアップの対象をタグ（backup=daily）で選ぶと何がよいですか。

### 変更課題

毎日のバックアップ（35 日）に加えて、月初の締めのあとのバックアップを 1 年（365 日）残すことになりました。バックアッププラン minato-daily に月次のルール monthly（毎月 2 日 3:00 JST）を足してください。

- 確かめ方：get-backup-plan のルールが daily（cron(0 17 \* \* ? \*)・35）と monthly（cron(0 18 1 \* ? \*)・365）の 2 つ
- ヒント：`update-backup-plan` には、既存の daily も含めたプラン全体を渡します。スケジュールの cron は UTC で書きます（2 日 3:00 JST は、UTC では 1 日 18:00）

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_AWS.xlsx」の「お題 185」シートにあります。

## お題 186 AWS CloudFormation

インフラをテンプレート（YAML）で作り、同じ手順で何度でも作り直せるようにします。ADMIN の /root/cfn に 2 つのテンプレートがあります。network.yaml は VPC・パブリックサブネット 2 つ・IGW を作り、ID を「エクスポート」します。app.yaml はそれを読み込んで（ImportValue）、Web サーバー・SG・IAM ロール・ログ用バケットを作ります。スタックの作成・変更セットでの更新・手で変えた設定のドリフト検出・失敗したときのロールバック・正しい順番での削除を確かめます。

### 機器と配線

機器：INTERNET・R1・ADMIN だけ（AWS アカウントは空）。ADMIN の /root/cfn/network.yaml（パラメータ VpcCidr＝10.149.0.0/16・EnvName＝dev、出力 VpcId・PublicSubnets（2 つのサブネット ID をカンマでつないだもの）をエクスポート、Env は出力だけ）と /root/cfn/app.yaml（パラメータ NetworkStack・InstanceType・LatestAmiId、WebSg・ロール・インスタンスプロファイル・Web（ユーザーデータで httpd）・LogsBucket（DeletionPolicy: Retain）、出力 WebUrl・WebSgId）。

### 要件

1. validate-template で 2 つのテンプレートを確かめる（パラメータと、app に要る CAPABILITY\_IAM）
2. スタック minato-network を作り、イベント・リソース・出力とエクスポートを見る
3. スタック minato-app（CAPABILITY\_IAM）を作り、WebUrl に curl。エクスポートを読んでいるスタック（list-imports）を確かめる
4. 変更セット v2：InstanceType を t3.small に、SG に SSH（198.51.100.2/32）を足す。変更の内容（置き換えの有無）を見てから実行する
5. SG に手で 8080 を足し、ドリフト検出で DRIFTED を確かめ、戻して IN\_SYNC
6. VpcCidr を間違えた（10.150.0.0/33）スタック minato-bad は ROLLBACK\_COMPLETE。削除してからでないと同じ名前で作れない
7. minato-network に終了保護。エクスポートが使用中なら network は消せない。app → network の順に消す（ログ用バケットは残る）

### パラメータシート

| 項目 | 値 |
| --- | --- |
| minato-network | cfn/network.yaml、VpcCidr 10.149.0.0/16（既定）、EnvName dev。エクスポート minato-network-VpcId・minato-network-PublicSubnets（出力 Env はエクスポートなし） |
| minato-app | cfn/app.yaml、NetworkStack minato-network、InstanceType t3.micro → t3.small、--capabilities CAPABILITY\_IAM |
| 変更セット | v2：cfn/app-v2.yaml（WebSg に tcp/22 198.51.100.2/32）、InstanceType t3.small |
| ドリフト | WebSg に手で tcp/8080 0.0.0.0/0 → DRIFTED → 削除 → IN\_SYNC |
| 終了保護 | minato-network：有効 → 削除を試す → 無効 |
| 残るもの | LogsBucket（minato-app-logs-123456789012、DeletionPolicy: Retain） |

### 進める順番

1. cd /root → validate-template ×2
2. create-stack → describe-stacks（CREATE\_IN\_PROGRESS）→ wait stack-create-complete → イベント・リソース・出力
3. create-stack（CAPABILITY\_IAM なしで失敗を確かめてから）→ wait → WebUrl → list-imports
4. app-v2.yaml を作る → create-change-set → wait → describe-change-set → execute-change-set → wait stack-update-complete
5. SG に手で足す → detect-stack-drift → describe-stack-resource-drifts → 戻して再検出
6. minato-bad → wait（失敗）→ CREATE\_FAILED の理由 → delete-stack
7. 終了保護 → delete-stack（拒否）→ 解除 → network の削除（エクスポートが使用中で DELETE\_FAILED）→ app → network

### つまずきやすい点

- IAM のリソースを含むテンプレートは --capabilities CAPABILITY\_IAM（名前を付けるなら CAPABILITY\_NAMED\_IAM）を付けないと作れない
- 作成に失敗したスタックは ROLLBACK\_COMPLETE になり、更新できない。削除してから作り直す
- 変更セットの Replacement が True のリソースは、作り直される（ID が変わる）。実行の前に見る
- スタックの外で（手で）変えた設定は、ドリフト検出で見つかる。次の更新で上書きされることがある
- 他のスタックがインポートしているエクスポートは消せない。消す順番は「使う側（app）→ 使われる側（network）」
- DeletionPolicy: Retain のリソースは、スタックを消しても残る（DELETE\_SKIPPED）

### 考えてみよう

答えは「解答例」タブのお題 186 の最後にあります。

1. スタックを network と app に分け、エクスポートでつないだのはなぜですか。
2. 変更セットを作ってから実行したのはなぜですか。いきなり update-stack するのと比べてください。
3. ドリフトが出たとき（手で SG を変えた）、テンプレートに戻すのと、テンプレートを直すのは、どう使い分けますか。

### 変更課題

minato-network の VPC の CIDR を 10.151.0.0/16 に変えたら何が起きるかを、変更セットで確かめてください。中身を見て、置き換え（作り直し）が起きるなら実行せずに変更セットを消します。

- 確かめ方：describe-change-set で VPC・サブネットなどの Replacement が True。delete-change-set のあと list-change-sets は空で、スタックは CREATE\_COMPLETE のまま
- ヒント：`create-change-set --use-previous-template --parameters ParameterKey=VpcCidr,ParameterValue=… ParameterKey=EnvName,UsePreviousValue=true`。置き換えは「新しいものを作って古いものを消す」ことで、VPC なら中のサブネットやインスタンスも作り直しになります

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_AWS.xlsx」の「お題 186」シートにあります。

## お題 187 障害対応 VPC と EC2

お題 176 を解答例どおりに仕上げた minato-vpc（bastion・web1・web2）で起きた障害です。AWS の障害対応は、まず「だれが・いつ・何を変えたか」を CloudTrail のイベント履歴（aws cloudtrail lookup-events）で見ると早く絞れます。通り道は、ルートテーブル → ネットワーク ACL（行きと戻りの両方）→ セキュリティグループ（入ってくる側）の順に見ます。テンプレートは「開く・新規」→「障害対応」の「お題 187-1」〜「お題 187-3」です。

### 187-1 web1 だけ AWS の API がタイムアウト

> 申告（Web 担当）：web1 で aws sts get-caller-identity を実行すると、しばらく待ってタイムアウトする（aws s3 ls は動く）。Session Manager でも web1 だけ「オフライン」。web2 は全部正常。作業記録：昨夜、佐藤さんがルートテーブルのルートを整理した。

ヒント：S3 だけ動くのはなぜか（ゲートウェイ型エンドポイントはルートテーブルの pl- の行）。web1 のサブネットのルートテーブルの 0.0.0.0/0 の行き先。プライベート IP しかないインスタンスは IGW からは出られない。

### 187-2 ADMIN から bastion に SSH できない

> 申告（インフラ担当）：ADMIN から ssh -i /root/minato-key.pem ec2-user@（bastion の Elastic IP）が Connection timed out になる。昨日まではつながっていた。作業記録：佐藤さんが bastion-sg のルールを見直した（不要なルールの削除と説明の追加）。

ヒント：会社から AWS へ出ていくときの送信元は、ADMIN の IP ではなく R1 の外側（NAT）の IP。bastion-sg の 22 番の許可元と見比べる。

### 187-3 bastion から web2 にだけ SSH できない

> 申告（インフラ担当）：bastion から web2 に ssh すると Connection timed out（web1 にはつながる）。bastion から curl http://（web2 の IP）/ は表示される。作業記録：佐藤さんが「1c のサブネットだけ入口を絞る」作業をした。

ヒント：web1 と web2 は同じ web-sg。違うのはサブネット。private-c に関連付いたネットワーク ACL のインバウンドのルール（番号の小さい順に評価）。

### 直したあとの確認

申告ごとの確認（3 件）は「試験項目一覧\_AWS.xlsx」の「お題 187」シートにあります。

## お題 188 障害対応 ALB と Auto Scaling

お題 177 を解答例どおりに仕上げた web-alb・web-tg・web-asg で起きた障害です。ALB の障害は、ターゲットの状態（aws elbv2 describe-target-health の State と Reason）から見ます。Auto Scaling が入れ替えを続けているときは、アクティビティの Cause（理由）に何のヘルスチェックで外したかが書いてあります。

### 188-1 ALB が 504 Gateway Time-out

> 申告（Web 担当）：ADMIN から curl http://（web-alb の DNS 名）/ が 504 Gateway Time-out（今朝から）。Auto Scaling のアクティビティにはインスタンスの入れ替えが並んでいる。作業記録：佐藤さんが web-sg のルールを整理した（参照先の SG を選び直した）。

ヒント：describe-target-health の Reason が Target.Timeout なら、ALB からターゲットへの 80 番が届いていない。ALB のノードが使う SG（alb-sg）と、web-sg の 80 番の許可元。

### 188-2 Auto Scaling がインスタンスを入れ替え続ける

> 申告（インフラ担当）：サイト（ALB）は表示されるが、Auto Scaling のアクティビティに「ELB のヘルスチェックで異常 → 終了 → 起動」が数分おきに並び、請求も増えている。作業記録：佐藤さんがターゲットグループのヘルスチェックのパスを社内標準に合わせた。

ヒント：ターゲットが全部 unhealthy でも、ALB は全部に送る（fail open）のでサイトは見える。Reason が Target.ResponseCodeMismatch なら、ヘルスチェックのパスが返すコード。インスタンスの /var/www/html に何があるか（起動テンプレートのユーザーデータ）。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_AWS.xlsx」の「お題 188」シートにあります。

## お題 189 障害対応 RDS

お題 178 の RDS（minato-db、MySQL、Multi-AZ）と、web1 の注文システムの DB 確認スクリプト /usr/local/bin/order-check（接続先とパスワードは /etc/minato/db.env）で起きた障害です。MySQL のエラーは、番号で「届いていない（2002・2003、(110) はタイムアウト）」と「届いたが断られた（1045 など）」に分けて考えます。

### 189-1 web1 から DB につながらない（タイムアウト）

> 申告（注文システム担当）：web1 の /usr/local/bin/order-check（注文システムの DB 確認）が ERROR 2002 (HY000): Can't connect to server on 'minato-db.…' (110) で止まる。RDS の minato-db は「利用可能」。作業記録：佐藤さんが DB のセキュリティグループを「踏み台からだけ」に絞った。

ヒント：RDS のエンドポイントの名前は引けて、3306 番が返ってこない。rds-sg のインバウンドの許可元と、web1 に付いている SG。

### 189-2 DB に Access denied

> 申告（注文システム担当）：web1 の order-check が ERROR 1045 (28000): Access denied for user 'admin' になる。RDS は「利用可能」、つながってはいる。作業記録：佐藤さんがセキュリティ点検で RDS のマスターパスワードを変更した（新しいパスワードは Minato#DB2027、アプリの設定はまだ）。

ヒント：パスワードを変えた側と使う側が合っていない。使う側の設定はどこにあるか（/etc/minato/db.env の権限は 600）。RDS のイベント（describe-events）にパスワードの変更が残る。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_AWS.xlsx」の「お題 189」シートにあります。

## お題 190 障害対応 S3 と IAM

お題 179 のバケット minato-assets-123456789012（web/index.html あり）と、web1・web2 のロール web-role で起きた障害です。S3 の 403 は、だれ（インスタンスのロール）が、どの API を、どの経路（VPC エンドポイント）で呼んだかを、ID のポリシー・バケットポリシー・エンドポイントのポリシーのそれぞれで見ます。明示的な Deny がどれか 1 つにあれば拒否です。

### 190-1 web1 がバケットから AccessDenied

> 申告（Web 担当）：web1 で aws s3 cp s3://minato-assets-123456789012/web/index.html /tmp/ が fatal error: An error occurred (403) when calling the HeadObject operation: Forbidden になる（昨日まで OK）。web1 のロールは web-role（AmazonS3ReadOnlyAccess）のまま。作業記録：佐藤さんがバケットポリシーを別環境のひな形から更新した。

ヒント：aws s3api get-bucket-policy の Condition にある VPC エンドポイントの ID と、この VPC のゲートウェイ型エンドポイント（describe-vpc-endpoints）の ID。

### 190-2 web2 で Unable to locate credentials

> 申告（Web 担当）：web2 で aws s3 ls を実行すると Unable to locate credentials. You can configure credentials by running "aws configure". になる（web1 は OK）。作業記録：佐藤さんが IAM ロールの棚卸しで web2 の設定を変更した。

ヒント：インスタンスの資格情報は IMDS の iam/security-credentials/ から来る。そこにロール名が出るか。インスタンスのプロファイルの関連付け（describe-iam-instance-profile-associations）。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_AWS.xlsx」の「お題 190」シートにあります。

## お題 191 障害対応 Route 53

お題 180 を解答例どおりに仕上げたドメイン minato-shop.jp（www は ALB へのフェイルオーバーのプライマリと sorry のセカンダリ、頂点は www へのエイリアス）と、プライベートホストゾーン minato.internal（bastion・web）で起きた障害です。DNS は「どこに聞いているか（/etc/resolv.conf、VPC の DNS）」と「答えが何か（dig）」を分けて見ます。

### 191-1 メンテナンス中なのに sorry ページが出ない

> 申告（Web 担当）：予定どおりメンテナンスのため web-asg を 0 台にしたが、お客様の画面は sorry ページ（ただいまメンテナンス中です）ではなく 503 Service Temporarily Unavailable のまま。ヘルスチェック web-alb-hc-1 は「異常」になっている。作業記録：先週、佐藤さんが www のレコードを「見やすく整理」した。

ヒント：フェイルオーバーのプライマリは、何を見て「異常」と判断するか。list-resource-record-sets で primary の HealthCheckId と AliasTarget.EvaluateTargetHealth。

### 191-2 VPC の中で名前が引けない

> 申告（インフラ担当）：bastion で curl http://web.minato.internal/ が Could not resolve host になる。dig bastion.minato.internal も応答がない（タイムアウト）。ADMIN から www.minato-shop.jp は見える。作業記録：佐藤さんが VPC の設定で「使っていない DNS の設定」をオフにした。

ヒント：「応答がない」は「名前がない（NXDOMAIN）」とは違う。bastion が聞いている 10.139.0.2（VPC の DNS）は、VPC の属性 enableDnsSupport が有効のときだけ答える。describe-vpc-attribute。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_AWS.xlsx」の「お題 191」シートにあります。

## お題 192 障害対応 CloudWatch と SNS

お題 181 の一部（SNS トピック ops-alerts と ops@minato-shop.jp のメール購読（確認済み）、アラーム web1-cpu-high、web1 の CloudWatch エージェント）で起きた障害です。通知が来ないときは、アラームの状態 → アラームの履歴（アクションを実行したか）→ SNS の購読の状態の順に、ログが来ないときは、エージェントの状態 → エージェントのログ → ロールの権限の順に見ます。メールはコンソールの SNS ›「メールの受信トレイ」で見ます。

### 192-1 アラームは ALARM なのにメールが来ない

> 申告（運用担当）：web1 の CPU が 100% 近くに張り付いている（夜間の集計が終わらない）。アラーム web1-cpu-high は「アラーム状態」なのに、ops@minato-shop.jp に通知メールが 1 通も来ていない。SNS のサブスクリプションは「確認済み」。作業記録：先週のメンテナンスのとき、佐藤さんがアラームの通知を一時的に止めた。

ヒント：describe-alarm-history --history-item-type Action に何も無い。describe-alarms の ActionsEnabled。直したあと、いまの ALARM のままでは通知は出ない（状態が変わったときだけ）。

### 192-2 web1 のログが CloudWatch Logs に届かない

> 申告（運用担当）：CloudWatch Logs の /minato/web/httpd/access に、今朝から web1 のアクセスログが届いていない（それまでは届いていた）。web1 の httpd は動いていて、アクセスもある。エージェントの状態は running。作業記録：佐藤さんが IAM ロールの棚卸しで「使っていなさそうなポリシー」を外した。

ヒント：エージェントのログ /opt/aws/amazon-cloudwatch-agent/logs/amazon-cloudwatch-agent.log の E! の行。だれ（assumed-role/…）が、どの API（logs:PutLogEvents など）を拒否されたか。web-role のポリシーの一覧。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_AWS.xlsx」の「お題 192」シートにあります。

## お題 193 障害対応 Systems Manager

お題 182 の完成形の一部（web1・web2・isolated-a の batch1、インターフェイス型エンドポイント ssm・ssmmessages・ec2messages と vpce-sg）で起きた障害です。マネージドノードがオフライン（ConnectionLost）になる理由は 3 つ：エージェントが動いていない、ロール（AmazonSSMManagedInstanceCore）がない、443 で ssm・ec2messages・ssmmessages に届かない。エージェントのログ /var/log/amazon/ssm/amazon-ssm-agent.log に、どれかが出ています（web2・batch1 には bastion から SSH で入れます）。

### 193-1 web2 だけ Session Manager でつながらない

> 申告（インフラ担当）：Session Manager で web2 に接続できない（フリートマネージャーでは web2 だけ「接続が失われました」）。Run Command も web2 だけ届かない。web1・batch1 は正常。web2 の aws s3 ls は動く。作業記録：佐藤さんが「最小権限にする」ため、web2 の IAM ロールを app-role（S3 の読み取りだけ）に付け替えた。

ヒント：エージェントのログの AccessDeniedException に出ている API（ssm:UpdateInstanceInformation）。最小権限でも、Systems Manager に必要な権限は要る。直し方は 2 通り（ロールを戻す／app-role にポリシーを足す）。

### 193-2 batch1 がマネージドノードとしてオフライン

> 申告（インフラ担当）：NAT のないサブネット isolated-a の batch1 が、フリートマネージャーで「接続が失われました」になった。Run Command の夜間ジョブも batch1 だけ失敗。web1・web2 は正常。インターフェイス型エンドポイント（ssm・ssmmessages・ec2messages）は「使用可能」。作業記録：佐藤さんが vpce-sg のルールを「Web のサブネットだけ」に絞った。

ヒント：web1・web2 は NAT ゲートウェイで外の ssm に出ていける。batch1 はエンドポイントの ENI（isolated-a）に 443 で入るしかない。vpce-sg の 443 の許可元に batch1 のアドレス（10.139.21.0/24）は入っているか。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_AWS.xlsx」の「お題 193」シートにあります。

## お題 194 障害対応 VPC ピアリングと Transit Gateway

お題 183 の完成形の一部で起きた障害です。194-1 は minato-vpc ↔ dev-vpc のピアリング（両側のルート・web-sg・private-acl のルール 120）、194-2 は Transit Gateway minato-tgw（rt-prod に minato を関連付けて shared を伝播、rt-shared に shared を関連付けて minato と shared を伝播）です。VPC の間の通信は「行き」と「帰り」の経路を別々に確かめます。TGW では、送信元のアタッチメントが関連付いているルートテーブルで宛先を探します。

### 194-1 dev1 から web1 に届かない（ピアリング）

> 申告（開発担当）：開発環境の dev1（dev-vpc）から web1（10.139.11.10）に curl すると タイムアウトする（昨日までは OK）。ピアリング接続 minato-dev は「アクティブ」。minato-vpc 側のルート・web-sg・private-acl は変えていない。作業記録：佐藤さんが dev-vpc のルートテーブルの「古いルート」を整理した。

ヒント：dev1 のサブネットのルートテーブル（dev-rt）に、10.139.0.0/16 の行き先はあるか。ピアリングはルートがなければ使われない。

### 194-2 web1 から共有サービス（svc1）に届かない（Transit Gateway）

> 申告（Web 担当）：web1 から shared-vpc の svc1（10.200.1.10）に curl すると タイムアウトする（昨日までは OK）。minato-vpc のルートテーブルには 10.200.0.0/16 → minato-tgw がある。アタッチメントは両方「使用可能」。作業記録：佐藤さんが Transit Gateway のルートテーブルの伝播を整理した（VPN と DX の準備のため）。

ヒント：行き（minato → shared）は rt-prod、帰り（shared → minato）は rt-shared。search-transit-gateway-routes で rt-shared に 10.139.0.0/16 があるか。get-transit-gateway-route-table-propagations。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_AWS.xlsx」の「お題 194」シートにあります。

## お題 195 障害対応 ACM と AWS WAF

お題 184 の完成形の一部（ACM の証明書 minato-shop.jp＋www.minato-shop.jp で HTTPS:443、頂点も ALB へのエイリアス）で起きた障害です。証明書のエラーは「信頼できない（発行者）」「期限切れ」「名前が合わない（SAN）」のどれかを curl -v で見ます。WAF の 403 は、どのルールで止まったかをサンプルリクエスト（get-sampled-requests）かログで見ます。

### 195-1 https://minato-shop.jp だけ証明書エラー

> 申告（お客様窓口）：お客様から「https://minato-shop.jp/（www なし）を開くと、この接続ではプライバシーが保護されませんと出る」。https://www.minato-shop.jp/ は正常。curl では SSL: no alternative certificate subject name matches target host name 'minato-shop.jp'。作業記録：佐藤さんが ACM で証明書を取り直して、ALB の HTTPS リスナーに付け替えた。

ヒント：いまリスナーに付いている証明書（describe-listeners の Certificates）の名前（SAN）。ACM の一覧（list-certificates）に、両方の名前を持つ証明書は残っているか（InUse）。

### 195-2 社内からサイトを開くと 403（AWS WAF）

> 申告（Web 担当）：本社（ADMIN）から https://www.minato-shop.jp/ の確認作業をしていると、途中から 403 Forbidden になる（1 分ほど待つと戻るが、また出る）。お客様からの申告はまだない。作業記録：佐藤さんが攻撃対策で Web ACL minato-web-acl のルールを「強化」した。

ヒント：社内の PC はすべて R1 の NAT（198.51.100.2）から出るので、WAF から見ると 1 つの IP。rate-limit ルールの Limit と EvaluationWindowSec。update-web-acl には get-web-acl の LockToken が要る。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_AWS.xlsx」の「お題 195」シートにあります。

## お題 196 障害対応 EFS と AWS Backup

お題 185 の完成形の一部（efs-sg、EFS minato-efs とマウントターゲット 2 つ、web1・web2 が fstab で /var/www/html/shared にマウント、AWS Backup のボールト minato-vault・ロール minato-backup-role・プラン minato-daily）で起きた障害です。EFS の名前（fs-….efs.ap-northeast-1.amazonaws.com）は、同じ AZ のマウントターゲットの IP を返します。

### 196-1 web2 で共有フォルダーが空（EFS）

> 申告（Web 担当）：web2 の /var/www/html/shared が空で、http://（web2）/shared/hello.html が 404 になる。web1 では見える。web2 は今朝パッチ適用で再起動した。mount -a すると Failed to resolve … になる。作業記録：先週、佐藤さんが EFS の「使っていないマウントターゲット」を削除した。

ヒント：再起動するまでは、マウント済みの接続が使われていた。describe-mount-targets の AZ と、web2 の AZ（1c）。

### 196-2 AWS Backup のジョブが失敗する

> 申告（運用担当）：AWS Backup のプラン minato-daily の昨夜のジョブ（minato-efs）が「失敗」。オンデマンドで取り直しても失敗する。作業記録：佐藤さんが IAM ロールの信頼ポリシーを「ひな形に合わせて」更新した。

ヒント：list-backup-jobs --by-state FAILED の StatusMessage。AWS Backup がロールを「引き受けられる」には、信頼ポリシーのプリンシパルが backup.amazonaws.com でなければならない。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_AWS.xlsx」の「お題 196」シートにあります。

## お題 197 障害対応 CloudFormation

お題 186 のテンプレート（ADMIN の /root/cfn/network.yaml・app.yaml）で作ったスタックで起きた障害です。スタックの失敗は、イベント（describe-stack-events）の \*\_FAILED の行の ResourceStatusReason に理由があります。ROLLBACK\_COMPLETE と DELETE\_FAILED は、それぞれ「次にできること」が決まっています。

### 197-1 スタックが ROLLBACK\_COMPLETE で作り直せない

> 申告（インフラ担当）：検証環境用に cfn/network.yaml でスタック minato-stg を作ったら ROLLBACK\_COMPLETE になった。VpcCidr を直して同じ名前で create-stack すると Stack \[minato-stg\] already exists、update-stack も「ROLLBACK\_COMPLETE state and can not be updated」で進めない。作業記録：佐藤さんが VpcCidr=10.150.0.0/12 で作成した（/16 のつもり）。

ヒント：VPC の CIDR は /16〜/28。作成で失敗してロールバックしたスタックは、更新できず、削除してから作り直すしかない（中のリソースはもう消えている）。

### 197-2 スタックの削除が DELETE\_FAILED

> 申告（インフラ担当）：検証が終わったのでスタック minato-app を削除したら DELETE\_FAILED で止まった。もう一度削除しても同じ。minato-network も消したいが、エクスポートが使用中で消せない。作業記録：佐藤さんが調査用のインスタンスを手で 1 台立てた（SG は既存のものを流用）。

ヒント：DELETE\_FAILED のリソースと理由（has a dependent object）。その SG を使っているインスタンス（describe-instances の instance.group-id）。スタックの外で作ったものは、スタックを消しても消えない。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_AWS.xlsx」の「お題 197」シートにあります。
