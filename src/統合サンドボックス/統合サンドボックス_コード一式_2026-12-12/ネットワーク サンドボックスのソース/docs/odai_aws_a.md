<!--SEC intro-->
# お題集（AWS 編）

AWS（Amazon Web Services）のお題です。お題 139〜149 で、東京リージョン（ap-northeast-1）の AWS アカウントに、2 つの AZ にまたがる VPC・Web サーバー・ロードバランサー・データベース・ストレージ・DNS・監視・運用の仕組み・社内との接続・HTTPS と WAF・共有ファイル・インフラのコード化を、ひとつずつ作ります。お題 150〜160 は、その完成形に入れた障害を直す障害対応です。

作業は 2 通りでできます。オンプレの管理端末 ADMIN（Amazon Linux の顔をした Linux。AWS CLI v2 と、管理者の IAM ユーザー minato-admin のアクセスキーが入っています）から aws コマンドで作る方法と、ヘッダーの「AWS」ボタン（またはパレットの「AWS コンソール」）で開くマネジメントコンソールで作る方法です。どちらで作っても同じアカウントの同じリソースになり、キャンバスに VPC・EC2・ALB などの機器として現れます。解答例は「解答例」タブの末尾（AWS CLI）、コンソールの画面の流れは手順書の「AWS 編」です。サンドボックスの「開く・新規」→「お題」に、お題ごとの配置テンプレートがあります。

| お題 | 内容 | おもな技術 | 難易度 | 目安 |
| --- | --- | --- | --- | --- |
| 139 VPC の設計と EC2 | 2 AZ・パブリック／プライベートの VPC を作り、踏み台と Web サーバー 2 台を置く | VPC・サブネット・IGW・NAT ゲートウェイ・ルートテーブル、S3 のゲートウェイ型エンドポイント、SG と NACL、キーペア、IAM ロール、ユーザーデータ、IMDSv2 | ★★★ | 3〜4 時間 |
| 140 ALB と Auto Scaling | ALB の後ろで Web サーバーを自動で増減させる | ALB・ターゲットグループ・ヘルスチェック・リスナーのルール、起動テンプレート、Auto Scaling グループ、ターゲット追跡 | ★★★ | 2〜3 時間 |
| 141 RDS | MySQL を Multi-AZ で作り、フェイルオーバーとリードレプリカを試す | DB サブネットグループ、SG の参照、Multi-AZ、エンドポイント、フェイルオーバー、リードレプリカ、スナップショット、削除保護 | ★★★ | 2〜3 時間 |
| 142 S3 と IAM | バケットを作り、だれがどこから何をできるかを絞る | ブロックパブリックアクセス、バージョニング、ID のポリシー・バケットポリシー・エンドポイントのポリシー、明示的な Deny、IAM ユーザーとグループ、署名付き URL | ★★★★ | 3〜4 時間 |
| 143 Route 53 | 自社ドメインの DNS と、ALB が止まったときの sorry ページへの切り替え | パブリック／プライベートホストゾーン、エイリアス、ヘルスチェック、フェイルオーバー、MX・TXT | ★★★ | 2〜3 時間 |
| 144 監視とログ | 通知・アラーム・ログ・操作の記録を作る | SNS、CloudWatch のメトリクスとアラーム、CloudWatch エージェント、Logs・メトリクスフィルター・Logs Insights、VPC フローログ、CloudTrail | ★★★★ | 3〜4 時間 |
| 145 Systems Manager | SSH を使わずにサーバーを管理する | マネージドノード、Session Manager、Run Command、パラメータストア、インターフェイス型エンドポイント、Patch Manager | ★★★ | 2〜3 時間 |
| 146 VPC 間と社内の接続 | 3 つの VPC と社内をつなぎ、名前解決も相互にする | VPC ピアリング、Transit Gateway のルートテーブル、Site-to-Site VPN（R1 と BGP）、Direct Connect、Route 53 Resolver | ★★★★★ | 4〜5 時間 |
| 147 ACM・HTTPS・WAF | ALB を HTTPS にし、Web アプリへの攻撃を止める | ACM（DNS 検証）、HTTPS リスナーとリダイレクト、AWS WAF（マネージドルール・レート制限・IP セット・ロックトークン・ログ） | ★★★★ | 3〜4 時間 |
| 148 EFS と AWS Backup | Web サーバー 2 台で同じファイルを使い、バックアップと復元をする | EFS・マウントターゲット・amazon-efs-utils（TLS）・アクセスポイント・ファイルシステムポリシー、AWS Backup（ボールト・プラン・ジョブ・復元） | ★★★ | 2〜3 時間 |
| 149 CloudFormation | テンプレートでネットワークとアプリを作り、更新・削除する | スタック・パラメータ・出力とエクスポート、変更セット、ドリフト検出、ロールバック、終了保護、DeletionPolicy | ★★★★ | 3〜4 時間 |
| 150 障害対応 68 VPC と EC2 | お題 139 の完成形に入れた 3 つの障害を直す | ルートテーブル、SG の許可元、NACL | ★★ | 1〜2 時間 |
| 151 障害対応 69 ALB と Auto Scaling | お題 140 の完成形に入れた 2 つの障害を直す | ターゲットの状態、SG の参照、ヘルスチェックのパス | ★★ | 1 時間 |
| 152 障害対応 70 RDS | お題 141 の完成形に入れた 2 つの障害を直す | rds-sg、マスターパスワード | ★★ | 1 時間 |
| 153 障害対応 71 S3 と IAM | お題 142 の完成形に入れた 2 つの障害を直す | バケットポリシーの条件、インスタンスプロファイル | ★★★ | 1 時間 |
| 154 障害対応 72 Route 53 | お題 143 の完成形に入れた 2 つの障害を直す | フェイルオーバーのヘルスチェック、VPC の DNS | ★★★ | 1 時間 |
| 155 障害対応 73 CloudWatch と SNS | お題 144 の完成形に入れた 2 つの障害を直す | アラームのアクション、エージェントの権限 | ★★ | 1 時間 |
| 156 障害対応 74 Systems Manager | お題 145 の完成形に入れた 2 つの障害を直す | SSM に要る権限、エンドポイントの SG | ★★★ | 1 時間 |
| 157 障害対応 75 VPC 間の接続 | お題 146 の完成形に入れた 2 つの障害を直す | ピアリングの帰りのルート、TGW の伝播 | ★★★ | 1 時間 |
| 158 障害対応 76 ACM と WAF | お題 147 の完成形に入れた 2 つの障害を直す | 証明書の名前（SAN）、レート制限 | ★★★ | 1 時間 |
| 159 障害対応 77 EFS と Backup | お題 148 の完成形に入れた 2 つの障害を直す | マウントターゲットと AZ、ロールの信頼ポリシー | ★★★ | 1 時間 |
| 160 障害対応 78 CloudFormation | お題 149 のテンプレートで起きた 2 つの障害を直す | ROLLBACK_COMPLETE、DELETE_FAILED | ★★ | 1 時間 |

AWS アカウントは 123456789012、リージョンは東京（ap-northeast-1、AZ は 1a・1c）です。コンソールには minato-admin（パスワード Minato#2026）でサインイン済みです。会社（R1 の外側）のグローバル IP は 198.51.100.2 で、ADMIN（192.168.1.10）からインターネットや AWS へ出るときは、この IP になります。VPC は 10.139.0.0/16（お題 146 の dev-vpc は 10.146.0.0/16、shared-vpc は 10.200.0.0/16）です。

### このタブで使う考え方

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

<!--SEC 139-->
## お題 139 VPC の設計と EC2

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
| EC2 | bastion t3.micro public-a bastion-sg EIP bastion-eip。web1 t3.small private-a web-sg web-role。web2 t3.small private-c web-sg web-role。AMI は al2023（SSM パラメータ /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64）、IMDSv2 必須 |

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

### 確認項目

- [ ] ADMIN から ssh -i minato-key.pem ec2-user@（bastion の EIP）で入れる。bastion から web1・web2 の curl に「ホスト名 AZ」（1a と 1c）
- [ ] web1 で sudo dnf install（NAT 経由）が通り、aws sts get-caller-identity が assumed-role/web-role/…
- [ ] web1 で aws ec2 describe-vpcs は UnauthorizedOperation（ロールに EC2 の権限がない）
- [ ] web1 から https://s3.ap-northeast-1.amazonaws.com/ が 200（エンドポイント経由）
- [ ] describe-route-tables で private-rt-a・private-rt-c に 0.0.0.0/0 → nat-… と pl-… → vpce-…

<!--SEC 140-->
## お題 140 ALB と Auto Scaling

お題 139 の VPC に、インターネット向けの ALB web-alb を置き、その後ろで Web サーバーを Auto Scaling グループ web-asg で動かします。Web サーバーは起動テンプレート web-lt から作られ、ユーザーデータで httpd と、ヘルスチェック用の /health を用意します。ALB のヘルスチェックで異常になったインスタンスは自動で入れ替わり、CPU が高くなると台数が増えます。

### 機器と配線

機器：お題 139 の完成形（minato-vpc・サブネット 4 つ・NAT ゲートウェイ 2 つ・bastion・web-sg・web-role・キーペア）。Web サーバー（web1・web2）は置いていません。R1・ADMIN はお題 139 と同じです。

### 要件

1. alb-sg：80 番を 0.0.0.0/0 から。web-sg の 80 番は alb-sg からだけ（VPC 全体からの許可は外す）
2. ターゲットグループ web-tg（HTTP:80、ヘルスチェックは /health・10 秒ごと・2 回で正常・200）
3. ALB web-alb（インターネット向け、public-a・public-c、alb-sg）、リスナー HTTP:80 → web-tg。/admin/* は 403（forbidden）を ALB が返す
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
| web-alb | internet-facing、public-a・public-c、alb-sg。リスナー HTTP:80 → web-tg、ルール 10：パス /admin/* → 固定応答 403 text/plain forbidden |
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

### 確認項目

- [ ] describe-target-health で 2 台が healthy
- [ ] ADMIN から curl http://（ALB の DNS 名）/ を繰り返すと、1a と 1c のインスタンスが交互に応答する
- [ ] /admin/x は 403 forbidden（ALB が返す）
- [ ] Web サーバーのアクセスログの送信元は ALB のノード（パブリックサブネットの IP）
- [ ] 1 台の httpd を止めると unhealthy になり、新しいインスタンスに入れ替わる
- [ ] 負荷をかけると希望が 4 台になり、アクティビティに TargetTracking のアラーム

<!--SEC 141-->
## お題 141 RDS（Multi-AZ）

注文システムのデータベースとして、RDS for MySQL を Multi-AZ で作ります。DB 用のサブネットはインターネットへのルートを持たず、DB には web-sg を付けたインスタンスからだけつなげます。web1 からエンドポイントの名前でつなぎ、フェイルオーバーで AZ が変わってもデータが残ることと、読み取り専用のリードレプリカを確かめます。

### 機器と配線

機器：お題 139 の完成形（minato-vpc、bastion・web1（1a）・web2（1c）、web-sg・web-role）。DB 用のサブネットはまだありません。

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

### 確認項目

- [ ] describe-db-instances で MultiAZ True、AvailabilityZone と SecondaryAvailabilityZone が 1a と 1c
- [ ] web1 から mysql でつながり、orders に apple。間違ったパスワードは ERROR 1045
- [ ] bastion から 3306 にはつながらない
- [ ] フェイルオーバーのあと、同じエンドポイントの IP が変わり（1c）、orders の行は残っている
- [ ] minato-db-ro で SELECT はできて、INSERT は read-only で拒否
- [ ] delete-db-instance は削除保護で拒否

<!--SEC 142-->
## お題 142 S3 と IAM

静的なファイルを置くバケット minato-assets-123456789012 を作ります。web/ は Web サーバーが VPC エンドポイント経由でだけ読めるように、share/ は署名付き URL で社外に渡せるように、dev/ は開発者の IAM ユーザーだけが読み書きできるようにします。ID のポリシー（ロール・ユーザー）・バケットポリシー・エンドポイントのポリシーを組み合わせて、「だれが・どこから・何を」できるかを絞ります。

### 機器と配線

機器：お題 139 の完成形（minato-vpc、bastion・web1・web2、web-role：AmazonSSMManagedInstanceCore・AmazonS3ReadOnlyAccess、S3 のゲートウェイ型エンドポイント）。ADMIN の /root/site にサイトのファイル、/root/report.txt に社外向けの資料があります。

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
| web-s3-read（web-role） | s3:ListBucket（s3:prefix web/*）、s3:GetObject arn:aws:s3:::minato-assets-123456789012/web/* |
| バケットポリシー | Deny s3:GetObject web/* 条件 StringNotEquals aws:SourceVpce ＝ s3-gw の ID。Deny s3:* 条件 Bool aws:SecureTransport false |
| エンドポイントのポリシー | Allow s3:* このバケット、Allow s3:GetObject arn:aws:s3:::al2023-repos-ap-northeast-1-de612dc2/* |
| dev-s3（developers） | s3:ListBucket（prefix dev/*）、s3:GetObject・PutObject・DeleteObject dev/* |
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
- s3:ListBucket の Resource はバケット（arn:aws:s3:::名前）、GetObject はオブジェクト（arn:aws:s3:::名前/*）
- 署名付き URL は、作った人の権限で読める URL。期限を過ぎると使えない

### 確認項目

- [ ] get-public-access-block がすべて True、list-object-versions で index.html の古い版が残る
- [ ] ADMIN から web/index.html は AccessDenied（明示的な拒否）。http:// の要求も拒否。署名付き URL では share/report.txt が読める
- [ ] web1 から web/ は読めて、share/ は読めない。dnf install も動く
- [ ] tanaka は dev/ に書けて、web/ には書けない。バケット直下の一覧も拒否

<!--SEC 143-->
## お題 143 Route 53

Route 53 で登録済みのドメイン minato-shop.jp の DNS を作ります。www は ALB のエイリアスにして、ALB が止まったら（ヘルスチェックで異常）メンテナンス用の sorry サーバーに切り替わるフェイルオーバーにします。頂点（minato-shop.jp）も www と同じにし、メールの MX と SPF の TXT も入れます。VPC の中だけで使う名前は、プライベートホストゾーン minato.internal に作ります。

### 機器と配線

機器：お題 140 の完成形（web-alb・web-asg）、Route 53 のパブリックホストゾーン minato-shop.jp（ドメインの登録とネームサーバーは設定済み）、sorry サーバー（public-c、sorry-sg で 80 番、Elastic IP sorry-eip、「ただいまメンテナンス中です」）。ADMIN に bind-utils（dig）があります。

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

### 確認項目

- [ ] dig +short www.minato-shop.jp と minato-shop.jp が ALB の IP。MX と TXT も返る
- [ ] curl http://www.minato-shop.jp/ にインスタンス ID と AZ
- [ ] 頂点に CNAME を作ろうとすると拒否（not permitted at apex）
- [ ] web-asg を 0 台にすると、ヘルスチェックが Failure（503）になり、www が sorry の IP、curl が「ただいまメンテナンス中です」。2 台に戻すと ALB に戻る
- [ ] bastion で dig bastion.minato.internal・web.minato.internal が返り、存在しない名前は NXDOMAIN。インターネットの名前も引ける

<!--SEC 144-->
## お題 144 監視とログ（CloudWatch・SNS・VPC フローログ・CloudTrail）

運用のための通知・監視・ログを作ります。SNS で運用チームのメールに通知し、web1 の CPU のアラームで確かめます。CloudWatch エージェントで httpd のログとメモリを送り、404 の多さをメトリクスフィルターで数えます。VPC フローログで拒否された通信を調べ、CloudTrail の証跡で API の操作を残し、セキュリティグループの変更を検知します。

### 機器と配線

機器：お題 139 の完成形（minato-vpc、bastion・web1・web2（httpd、ロール web-role））。ADMIN に jq があります。メールはコンソールの SNS ›「メールの受信トレイ」で読みます（ops@minato-shop.jp あて）。

### 要件

1. SNS トピック ops-alerts、ops@minato-shop.jp のメール購読（確認のリンクを開く）
2. アラーム web1-cpu-high（AWS/EC2 CPUUtilization、web1、平均・60 秒・2 回中 2 回 > 70）→ ALARM と OK で ops-alerts。stress-ng で負荷をかけてメールを確かめる
3. web-role に CloudWatchAgentServerPolicy。エージェントの設定はパラメータストア AmazonCloudWatch-web（access_log → /minato/web/httpd/access、error_log → /minato/web/httpd/error、保持 30 日、mem_used_percent）。web1・web2 にエージェント
4. メトリクスフィルター http-404（access_log の 404 → Minato/Web NotFoundCount）と、アラーム web-404（5 分の合計 ≧ 1、欠落は正常扱い）→ ops-alerts
5. VPC フローログ（minato-vpc、すべて、CloudWatch Logs /minato/vpc/flowlogs、ロール vpc-flowlogs-role）。Logs Insights で REJECT を調べる
6. CloudTrail の証跡 minato-trail（S3 バケット minato-trail-123456789012、全リージョン、ログファイルの検証、CloudWatch Logs /minato/cloudtrail）。SG の変更を数えるメトリクスフィルターとアラーム sg-changed → ops-alerts

### パラメータシート

| 項目 | 値 |
| --- | --- |
| SNS | ops-alerts、email ops@minato-shop.jp |
| web1-cpu-high | AWS/EC2 CPUUtilization InstanceId=web1、Average、60 秒、評価 2・2 回、> 70、ALARM・OK → ops-alerts |
| エージェント | パラメータ AmazonCloudWatch-web（agent.run_as_user root、logs：access_log・error_log、{instance_id}、30 日、metrics：CWAgent mem_used_percent、InstanceId を付ける） |
| http-404 | /minato/web/httpd/access、パターン [ip, id, user, timestamp, request, status_code=404, size]、Minato/Web NotFoundCount 値 1 既定 0 |
| web-404 | Minato/Web NotFoundCount、Sum、300 秒、1 回、≧ 1、notBreaching → ops-alerts |
| フローログ | VPC minato-vpc、ALL、/minato/vpc/flowlogs、vpc-flowlogs-role（vpc-flow-logs.amazonaws.com） |
| CloudTrail | minato-trail、S3 minato-trail-123456789012（バケットポリシー）、マルチリージョン、ログファイルの検証、/minato/cloudtrail（cloudtrail-cwl-role） |
| sg-changed | フィルター sg-changes（Authorize/Revoke SecurityGroupIngress・Create/Delete SecurityGroup）→ Minato/Security SecurityGroupChanges、Sum 300 秒 ≧ 1 → ops-alerts |

### 進める順番

1. トピック → 購読 → 受信トレイで確認 → publish で試す
2. アラーム → INSUFFICIENT_DATA → OK → web1 で stress-ng → ALARM とメール → 止めて OK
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

### 確認項目

- [ ] 受信トレイに確認のメールと、publish したメッセージ
- [ ] 負荷で web1-cpu-high が ALARM になり、「ALARM: "web1-cpu-high" in Asia Pacific (Tokyo)」のメール。止めると OK のメール
- [ ] aws logs tail /minato/web/httpd/access に web1 のアクセス、list-metrics に mem_used_percent
- [ ] 存在しないページへのアクセスで web-404 が ALARM
- [ ] フローログに ADMIN（198.51.100.2）から bastion の 80 番の REJECT、22 番の ACCEPT
- [ ] SG にルールを足すと、/minato/cloudtrail にそのイベント、sg-changed が ALARM。S3 の証跡ファイル（json.gz）も読める
