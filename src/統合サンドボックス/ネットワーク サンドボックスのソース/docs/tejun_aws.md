「お題集（AWS 編）」のお題 139〜149 を、マネジメントコンソールで進める手順です。パラシ（パラメータシート）のどのシートの値を、コンソールのどの画面に入れるかを、作る順に並べています。AWS CLI のコマンドは「解答例」タブの末尾にあります。障害対応（お題 150〜160）の原因と直し方も、解答例の表にあります。

### コンソールの使い方

- 開き方：サンドボックスのヘッダーの「AWS」ボタン（またはパレットの「AWS コンソール」）。minato-admin でサインイン済みです
- 画面の場所は「サービス › 左のメニュー ›「ボタン」」で書きます。たとえば「VPC › サブネット ›「サブネットを作成」」は、上の「サービス」で VPC を開き、左のメニューの「サブネット」で「サブネットを作成」を押す、という意味です
- 一覧で行を選ぶと、下に詳細とタブが出ます。設定を変えるのは、タブの「…を編集」のボタンか、右上の「アクション」です
- 作成の画面の「名前」は Name タグになります。パラシの名前（minato-vpc・public-a など）を入れます
- コンソールで作っても AWS CLI で作っても、同じアカウントの同じリソースです。途中で CLI に替えても構いません。コンソールにない操作（ドリフト検出・署名付き URL・VPN のサンプル設定の取り出しなど）は ADMIN の CLI で行います
- 作ったものはキャンバスに機器として現れます。EC2 のインスタンスはキャンバスでダブルクリックすると端末が開きます（SSH・Session Manager を使わずに直すときの最後の手段）
- パラシの右端の「区分」は、テンプレートを開いた直後と比べて 新規・追加・変更・削除 のどれかです。「削除」の行は、その設定を消す（または付け替える）という意味です

| お題 | パラシ（フォルダ） | おもに使う画面 |
| --- | --- | --- |
| 139 | お題139\_VPC設計とEC2 | VPC・EC2・IAM |
| 140 | お題140\_ALBとAutoScaling | EC2（ロードバランサー・ターゲットグループ・起動テンプレート・Auto Scaling グループ） |
| 141 | お題141\_RDS | VPC・RDS |
| 142 | お題142\_S3とIAM | S3・IAM・VPC（エンドポイント） |
| 143 | お題143\_Route53 | Route 53 |
| 144 | お題144\_監視とログ | SNS・CloudWatch・Systems Manager（パラメータストア）・VPC（フローログ）・CloudTrail |
| 145 | お題145\_SystemsManager | Systems Manager・IAM・VPC（エンドポイント） |
| 146 | お題146\_VPC間と社内の接続 | VPC（ピアリング・Transit Gateway・VPN）・Direct Connect・Route 53（Resolver）、R1 と DNS1 の CLI |
| 147 | お題147\_ACM・HTTPS・WAF | ACM・EC2（ロードバランサー）・Route 53・AWS WAF |
| 148 | お題148\_EFSとAWSBackup | VPC（SG）・Amazon EFS・AWS Backup、web1・web2 の CLI |
| 149 | お題149\_CloudFormation | CloudFormation と ADMIN の CLI |

## お題 139 VPC の設計と EC2

対象のパラシ：「お題139\_VPC設計とEC2\_AWS」（可変\_VPC・可変\_サブネット・可変\_ルートテーブル・可変\_ゲートウェイ・可変\_NACL・可変\_SG・可変\_キーペア・可変\_IAM・可変\_EC2）。AWS 側は空です。ネットワーク → 権限 → インスタンスの順に作ります。

### 作業の順番

1. **VPC とサブネット**（可変\_VPC・可変\_サブネット）
   - VPC › お使いの VPC ›「VPC を作成」：名前 minato-vpc、IPv4 CIDR 10.139.0.0/16 → 作った VPC の「アクション」›「VPC の設定を編集」で DNS ホスト名を有効
   - VPC › サブネット ›「サブネットを作成」：VPC に minato-vpc を選び、public-a・public-c・private-a・private-c を AZ と CIDR のとおりに 4 つ
   - 確認：サブネットの一覧の「AZ」「IPv4 CIDR」がシートのとおり
   - ポイント：作っただけのサブネットは、メインルートテーブル（VPC の中だけ）を使う
2. **インターネットゲートウェイと public-rt**（可変\_ゲートウェイ・可変\_ルートテーブル）
   - VPC › インターネットゲートウェイ ›「インターネットゲートウェイの作成」：minato-igw →「アクション」›「VPC にアタッチ」で minato-vpc
   - VPC › ルートテーブル ›「ルートテーブルを作成」：public-rt（minato-vpc）→ タブ「ルート」の「ルートを編集」で 0.0.0.0/0 → minato-igw → タブ「サブネットの関連付け」の「サブネットの関連付けを編集」で public-a・public-c
   - 確認：サブネット public-a の詳細のルートに 0.0.0.0/0 → igw-…
3. **NAT ゲートウェイ（AZ ごと）と S3 のエンドポイント**（可変\_ゲートウェイ・可変\_ルートテーブル）
   - VPC › Elastic IP アドレス ›「Elastic IP アドレスを割り当てる」：nat-a-eip・nat-c-eip（あとで bastion-eip も）
   - VPC › NAT ゲートウェイ ›「NAT ゲートウェイを作成」：nat-a（public-a・nat-a-eip）、nat-c（public-c・nat-c-eip）。状態が Available になるまで待つ
   - ルートテーブル private-rt-a（0.0.0.0/0 → nat-a、private-a を関連付け）と private-rt-c（→ nat-c、private-c）
   - VPC › エンドポイント ›「エンドポイントを作成」：s3-gw、サービス com.amazonaws.ap-northeast-1.s3 の Gateway、ルートテーブル private-rt-a・private-rt-c
   - 確認：private-rt-a のルートに 0.0.0.0/0 → nat-… と pl-… → vpce-…
   - ポイント：NAT ゲートウェイはパブリックサブネットに置く。AZ ごとに置くと、片方の AZ が止まってももう片方のインターネットは止まらない
4. **セキュリティグループとネットワーク ACL**（可変\_SG・可変\_NACL）
   - VPC › セキュリティグループ ›「セキュリティグループを作成」：bastion-sg（22 番を 198.51.100.2/32 と 3.112.23.0/29）、web-sg（80 番を 10.139.0.0/16、22 番の送信元に bastion-sg）
   - VPC › ネットワーク ACL ›「ネットワーク ACL を作成」：private-acl → タブ「インバウンドルール」の「インバウンドルールを編集」で 100・110、「アウトバウンドルール」で 100 →「サブネットの関連付けを編集」で private-a・private-c
   - ポイント：SG はステートフル（戻りは自動）、NACL はステートレス（戻りの 1024〜65535 も許可）。ADMIN の送信元は R1 の NAT の 198.51.100.2
5. **キーペアとロール**（可変\_キーペア・可変\_IAM）
   - EC2 › キーペア ›「キーペアを作成」：minato-key（RSA・.pem）。秘密鍵は ADMIN の minato-key.pem に置き、`chmod 400 minato-key.pem`
   - IAM › ロール ›「ロールを作成」：信頼されたエンティティは AWS のサービスの EC2、ポリシー AmazonSSMManagedInstanceCore・AmazonS3ReadOnlyAccess、名前 web-role（同じ名前のインスタンスプロファイルもできる）
   - ポイント：コンソールでキーペアを作ると、秘密鍵はその場で一度だけ受け取る。CLI なら `--query KeyMaterial --output text > minato-key.pem`
6. **インスタンス**（可変\_EC2）
   - EC2 › インスタンス ›「インスタンスを起動」：bastion（AMI Amazon Linux 2023、t3.micro、minato-key、public-a、bastion-sg）。「高度な詳細」でメタデータのバージョンを V2 のみ（トークン必須）
   - Elastic IP bastion-eip を選び「アクション」›「Elastic IP アドレスの関連付け」で bastion に
   - web1（private-a）・web2（private-c）：t3.small、web-sg、IAM インスタンスプロファイル web-role、ユーザーデータに可変\_EC2 のスクリプト、メタデータは V2 のみ
   - 確認：インスタンスの一覧で 3 台が running、web1・web2 にパブリック IP がない
7. **つないで確かめる**
   - ADMIN：`ssh -i minato-key.pem ec2-user@＜bastion の EIP＞`。鍵を bastion に scp して、bastion から web1・web2 へ
   - bastion から `curl http://10.139.11.10/`（「ホスト名 ap-northeast-1a」）

### 確認

- お題集のお題 139 の確認項目（ADMIN → bastion → web1・web2 の SSH と curl、web1 の dnf と assumed-role/web-role、describe-vpcs が UnauthorizedOperation、private-rt-a・c の NAT と pl- のルート）

## お題 140 ALB と Auto Scaling

対象のパラシ：「お題140\_ALBとAutoScaling\_AWS」（可変\_SG・可変\_ELB・可変\_AutoScaling）。お題 139 の VPC に、ALB と Auto Scaling グループを足します。

### 作業の順番

1. **SG の付け替え**（可変\_SG）
   - VPC › セキュリティグループ ›「セキュリティグループを作成」：alb-sg（80 番を 0.0.0.0/0）
   - web-sg の「インバウンドルールを編集」：80 番の送信元を 10.139.0.0/16 から alb-sg に替える（区分「削除」の行を消し、「追加」の行を足す）
2. **ターゲットグループ**（可変\_ELB のターゲットグループ）
   - EC2 › ターゲットグループ ›「ターゲットグループの作成」：インスタンス、web-tg、HTTP:80、minato-vpc、ヘルスチェック /health → 詳細設定で間隔 10 秒・正常のしきい値 2・成功コード 200。ターゲットは登録しない（ASG が登録する）
3. **ALB とリスナーのルール**（可変\_ELB のロードバランサー・リスナー）
   - EC2 › ロードバランサー ›「ロードバランサーの作成」› Application Load Balancer：web-alb、インターネット向け、public-a・public-c、alb-sg、リスナー HTTP:80 → web-tg
   - 作った ALB のタブ「リスナーとルール」で HTTP:80 を選び「ルールを追加」：優先度 10、パス /admin/\*、アクションは固定レスポンス 403 text/plain forbidden
   - ポイント：ALB は 2 つ以上の AZ のサブネットが要る。ノードはパブリックサブネットに置かれる
4. **起動テンプレート**（可変\_AutoScaling の起動テンプレート）
   - EC2 › 起動テンプレート ›「起動テンプレートを作成」：web-lt、Amazon Linux 2023、t3.small、minato-key、web-sg、高度な詳細で IAM インスタンスプロファイル web-role・メタデータ V2 のみ・ユーザーデータ（シートのスクリプト）、リソースタグ Name=web-asg
   - ポイント：コンソールのユーザーデータはそのまま貼る（base64 にするのは CLI の JSON だけ）
5. **Auto Scaling グループとポリシー**（可変\_AutoScaling）
   - EC2 › Auto Scaling グループ ›「Auto Scaling グループを作成する」：web-asg、web-lt、minato-vpc の private-a・private-c、既存のロードバランサーのターゲットグループ web-tg、ELB のヘルスチェック・猶予 60 秒、希望 2・最小 2・最大 4、ターゲット追跡 cpu50（平均 CPU 50）
   - 確認：ターゲットグループのタブ「ターゲット」で 2 台が healthy
6. **振り分けと入れ替え**
   - ADMIN：`curl http://＜ALB の DNS 名＞/` を何回か（1a と 1c が交互）、/admin/x は 403
   - bastion から 1 台に入って `sudo systemctl stop httpd` → Auto Scaling グループのタブ「アクティビティ」で入れ替え。stress-ng で負荷 →「グループサイズを編集」の希望が 4 に増える
   - ポイント：ヘルスチェックの種類が EC2 のままだと、httpd が止まっても入れ替わらない

### 確認

- お題集のお題 140 の確認項目（2 台が healthy、1a と 1c に振り分け、/admin/x が 403、アクセスログの送信元が ALB のノード、httpd を止めると入れ替わる、負荷で 4 台）

## お題 141 RDS（Multi-AZ）

対象のパラシ：「お題141\_RDS\_AWS」（可変\_サブネット・可変\_ルートテーブル・可変\_SG・可変\_RDS）。DB 用のサブネットはインターネットへのルートを持たせません。

### 作業の順番

1. **DB 用のサブネットとルートテーブル**（可変\_サブネット・可変\_ルートテーブル）
   - VPC › サブネット ›「サブネットを作成」：db-a（10.139.21.0/24、1a）・db-c（10.139.22.0/24、1c）
   - VPC › ルートテーブル ›「ルートテーブルを作成」：db-rt（ルートは local だけ）→ db-a・db-c を関連付け
2. **サブネットグループと SG**（可変\_RDS・可変\_SG）
   - RDS › サブネットグループ ›「DB サブネットグループを作成」：minato-db-subnets（minato-vpc、1a・1c の db-a・db-c）
   - VPC › セキュリティグループ ›「セキュリティグループを作成」：rds-sg（3306 の送信元に web-sg）
3. **DB インスタンス**（可変\_RDS の minato-db）
   - RDS › データベース ›「データベースの作成」：MySQL、db.t3.micro、20 GB、マルチ AZ、識別子 minato-db、マスター admin／Minato#DB2026、サブネットグループ minato-db-subnets、パブリックアクセスなし、rds-sg、最初のデータベース名 appdb、バックアップ保持 7 日、削除保護を有効
   - 確認：データベースの一覧で「利用可能」、詳細の「接続とセキュリティ」にエンドポイント
4. **web1 からつなぐ**
   - web1：`sudo dnf install -y mariadb105` → `mysql -h ＜エンドポイント＞ -u admin -p appdb` → テーブル orders を作って 1 行
   - ポイント：IP ではなくエンドポイントの名前でつなぐ。ERROR 2002・2003 は届いていない（SG・ルート）、ERROR 1045 はパスワード違い
5. **フェイルオーバー・リードレプリカ・スナップショット**
   - RDS › データベース › minato-db を選び「アクション」›「再起動」（フェイルオーバーで再起動にチェック）→ 詳細の AZ が 1c に、RDS › イベントに記録
   - 「アクション」›「リードレプリカを作成」：minato-db-ro。「アクション」›「スナップショットの取得」：minato-db-snap1
   - 「アクション」›「削除」が削除保護で拒否されることを確かめる

### 確認

- お題集のお題 141 の確認項目（MultiAZ と 2 つの AZ、web1 から orders、bastion からはつながらない、フェイルオーバーで IP が替わってもデータが残る、レプリカは読み取りだけ、削除保護）

## お題 142 S3 と IAM

対象のパラシ：「お題142\_S3とIAM\_AWS」（可変\_S3・可変\_IAM・可変\_ゲートウェイ）。バケットポリシーの Deny は管理者にも効くので、最後に入れます。

### 作業の順番

1. **バケット**（可変\_S3）
   - S3 › 汎用バケット ›「バケットを作成」：minato-assets-123456789012、東京、ブロックパブリックアクセスをすべてオン、バージョニング有効、既定の暗号化 SSE-S3
   - ADMIN：`aws s3 sync site s3://minato-assets-123456789012/web/` と `aws s3 cp report.txt s3://minato-assets-123456789012/share/`（コンソールの「アップロード」でもよい）
2. **web-role の権限を絞る**（可変\_IAM）
   - IAM › ポリシー ›「ポリシーの作成」：JSON にシートの web-s3-read を貼る
   - IAM › ロール › web-role：「許可を追加」で web-s3-read、AmazonS3ReadOnlyAccess を外す
3. **バケットポリシーとエンドポイントのポリシー**（可変\_S3・可変\_ゲートウェイ）
   - VPC › エンドポイント で s3-gw の ID（vpce-…）を確かめる
   - S3 › バケット › タブ「アクセス許可」の「バケットポリシーを編集」：シートの JSON（aws:SourceVpce は確かめた ID）
   - VPC › エンドポイント › s3-gw の「アクション」›「ポリシーを管理」：このバケットと al2023-repos-ap-northeast-1-de612dc2 の読み取りだけ
   - ポイント：エンドポイントのポリシーで Amazon Linux のリポジトリを外すと、dnf が止まる
4. **開発者のユーザー**（可変\_IAM）
   - IAM › ポリシー：dev-s3。IAM › ユーザーグループ ›「グループを作成」：developers（dev-s3）
   - IAM › ユーザー ›「ユーザーの作成」：dev-tanaka（developers）→「アクセスキーを作成」（CLI）→ ADMIN で `aws configure --profile tanaka`
5. **試す**
   - ADMIN・web1・tanaka のそれぞれで web/・share/・dev/ を読み書き。`aws s3 presign s3://minato-assets-123456789012/share/report.txt --expires-in 600`（署名付き URL は CLI）

### 確認

- お題集のお題 142 の確認項目（BPA とバージョニング、ADMIN の web/ が明示的な拒否、http:// の拒否、署名付き URL、web1 は web/ だけ、tanaka は dev/ だけ）

## お題 143 Route 53

対象のパラシ：「お題143\_Route53\_AWS」（可変\_Route53）。パブリックホストゾーン minato-shop.jp はあります。

### 作業の順番

1. **ヘルスチェック**（可変\_Route53 のヘルスチェック）
   - Route 53 › ヘルスチェック ›「ヘルスチェックの作成」：web-alb-hc、ドメイン名に ALB の DNS 名、HTTP・80・/health、間隔 10 秒、失敗のしきい値 2
   - 確認：状態が「正常」
2. **www のフェイルオーバーと頂点**（可変\_Route53 のレコード）
   - Route 53 › ホストゾーン › minato-shop.jp ›「レコードを作成」：www、A、エイリアス（Application Load Balancer・東京・web-alb）、ルーティング フェイルオーバー・プライマリ・ID primary・ヘルスチェック web-alb-hc・ターゲットのヘルスを評価
   - 同じく www、A、値 sorry-eip の IP、TTL 60、フェイルオーバー・セカンダリ・ID secondary
   - 頂点（名前を空欄）：A、エイリアス（同じゾーンのレコード www.minato-shop.jp）。MX（10 mail.minato-shop.jp）と TXT（"v=spf1 -all"）
   - ポイント：頂点に CNAME は置けない。ALB へは IP ではなくエイリアスで向ける
3. **プライベートホストゾーン**（可変\_Route53 の minato.internal）
   - Route 53 › ホストゾーン ›「ホストゾーンの作成」：minato.internal、プライベート、VPC minato-vpc（東京）→ bastion（A、bastion のプライベート IP）・web（CNAME、ALB の DNS 名）
4. **切り替えを確かめる**
   - ADMIN：`dig +short www.minato-shop.jp`・`curl http://www.minato-shop.jp/`
   - EC2 › Auto Scaling グループ › web-asg の「グループサイズを編集」で希望・最小を 0 → ヘルスチェックが「異常」→ www が sorry の IP → 2 台に戻す
   - bastion：`dig bastion.minato.internal`（ADMIN からは引けない）

### 確認

- お題集のお題 143 の確認項目（dig と curl、頂点の CNAME の拒否、0 台で sorry に切り替わり 2 台で戻る、プライベートホストゾーンは VPC の中だけ）

## お題 144 監視とログ

対象のパラシ：「お題144\_監視とログ\_AWS」（可変\_CloudWatch・可変\_SystemsManager・可変\_IAM・可変\_ログ・可変\_S3・可変\_SG）。通知 → アラーム → エージェント → フローログ → 証跡の順です。

### 作業の順番

1. **SNS**（可変\_CloudWatch の SNS トピック）
   - SNS › トピック ›「トピックの作成」：スタンダード、ops-alerts →「サブスクリプションの作成」：E メール、ops@minato-shop.jp
   - SNS › メールの受信トレイ で確認のメールのリンクを開く → トピックの「メッセージの発行」で試す
   - ポイント：確認のリンクを開くまで PendingConfirmation で、通知は届かない
2. **CPU のアラーム**（可変\_CloudWatch のアラーム web1-cpu-high）
   - CloudWatch › すべてのアラーム ›「アラームの作成」：メトリクスに web1 の CPUUtilization、統計 平均、期間 1 分、しきい値 70（より大きい）、データポイント 2・評価期間 2、アラーム状態のとき ops-alerts へ通知、OK に戻ったときも同じトピックへ、アラーム名 web1-cpu-high
   - web1 で `stress-ng --cpu 2 --timeout 300` → ALARM のメール
3. **エージェント**（可変\_SystemsManager・可変\_IAM）
   - Systems Manager › パラメータストア ›「パラメータの作成」：AmazonCloudWatch-web（標準・String、値はシートの JSON）
   - IAM › ロール › web-role に CloudWatchAgentServerPolicy
   - web1・web2：`sudo dnf install -y amazon-cloudwatch-agent` → `sudo /opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl -a fetch-config -m ec2 -s -c ssm:AmazonCloudWatch-web`
   - 確認：CloudWatch › ロググループ に /minato/web/httpd/access・error（保持 30 日）
4. **メトリクスフィルターと 404 のアラーム**（可変\_CloudWatch）
   - CloudWatch › ロググループ › /minato/web/httpd/access ›「メトリクスフィルターを作成」：パターン・名前空間 Minato/Web・NotFoundCount・値 1・既定 0
   - アラーム web-404（合計・5 分・1 以上・欠落データは「良好」扱い）→ ops-alerts
5. **VPC フローログ**（可変\_ログ・可変\_IAM）
   - IAM › ロール：vpc-flowlogs-role（信頼 vpc-flow-logs.amazonaws.com、Logs への書き込み）
   - VPC › お使いの VPC › minato-vpc のタブ「フローログ」›「フローログを作成」：すべて、CloudWatch Logs の /minato/vpc/flowlogs、vpc-flowlogs-role
   - CloudWatch › Logs Insights で `filter action="REJECT"` を調べる
6. **CloudTrail**（可変\_ログ・可変\_S3・可変\_IAM・可変\_CloudWatch）
   - S3：minato-trail-123456789012（cloudtrail.amazonaws.com に書かせるバケットポリシー）
   - CloudTrail › 証跡 ›「証跡の作成」：minato-trail、既存のバケット、ログファイルの検証、CloudWatch Logs /minato/cloudtrail（cloudtrail-cwl-role）
   - /minato/cloudtrail にメトリクスフィルター sg-changes、アラーム sg-changed → SG にルールを足して確かめる

### 確認

- お題集のお題 144 の確認項目（受信トレイのメール、ALARM と OK のメール、ログとメモリのメトリクス、web-404、フローログの REJECT と ACCEPT、SG の変更で sg-changed）

## お題 145 Systems Manager

対象のパラシ：「お題145\_SystemsManager\_AWS」（可変\_IAM・可変\_EC2・可変\_S3・可変\_SystemsManager・可変\_ゲートウェイ・可変\_SG）。

### 作業の順番

1. **マネージドノード**（可変\_IAM・可変\_EC2）
   - Systems Manager › フリートマネージャー で web1・web2 だけがオンライン。bastion の理由（ロールがない）を見る
   - IAM › ロール ›「ロールを作成」：bastion-ssm-role（EC2・AmazonSSMManagedInstanceCore）
   - EC2 › インスタンス で bastion を選び「アクション」の「IAM ロールを変更」：bastion-ssm-role → しばらくしてオンライン
2. **Session Manager**
   - Systems Manager › セッションマネージャー ›「セッションの開始」で web1（コンソールの端末）
   - ADMIN：session-manager-plugin を入れて `aws ssm start-session --target ＜web1 の ID＞`。入ると ssm-user、`sudo -i` で root
3. **Run Command と出力の S3**（可変\_S3・可変\_IAM）
   - S3：minato-ssm-out-123456789012。web-role にインラインポリシー ssm-output（s3:PutObject）
   - Systems Manager › Run Command ›「コマンドを実行」：AWS-RunShellScript、`systemctl is-active httpd`、ターゲット web1・web2、出力の S3 バケットとプレフィックス runcmd
4. **パラメータストア**（可変\_SystemsManager）
   - 「パラメータの作成」：/minato/web/message（String）、/minato/db/password（SecureString）
   - web1：`aws ssm get-parameter --name /minato/db/password --with-decryption`
5. **インターフェイス型エンドポイント**（可変\_SG・可変\_ゲートウェイ）
   - VPC › セキュリティグループ：vpce-sg（443 を 10.139.0.0/16）
   - VPC › エンドポイント ›「エンドポイントを作成」×3：ssm・ssmmessages・ec2messages、Interface、isolated-a、vpce-sg、プライベート DNS 有効
   - 確認：batch1 がオンライン、batch1 で ssm.ap-northeast-1.amazonaws.com が 10.139.21.x
6. **Patch Manager**
   - Systems Manager › Patch Manager ›「今すぐパッチ適用」：スキャン → コンプライアンスの報告で欠けている数 → web1 にスキャンとインストール（必要なら再起動）

### 確認

- お題集のお題 145 の確認項目（4 台がオンライン、start-session と ssm-user、Run Command の Success と S3 の出力、SecureString、batch1 はエンドポイントだけで管理できる、パッチのあと MissingCount 0）

## お題 146 VPC ピアリング・Transit Gateway・VPN・Direct Connect・Resolver

対象のパラシ：「お題146\_VPC間と社内の接続\_AWS」（可変\_VPC間接続・可変\_ルートテーブル・可変\_SG・可変\_NACL・可変\_Route53・可変\_社内の機器）。社内の R1 と DNS1 は CLI です。

### 作業の順番

1. **ピアリング**（可変\_VPC間接続・可変\_ルートテーブル・可変\_SG・可変\_NACL）
   - VPC › ピアリング接続 ›「ピアリング接続を作成」：minato-dev（minato-vpc → dev-vpc）→「アクション」›「リクエストを承諾」
   - private-rt-a・c に 10.146.0.0/16 → pcx、dev-rt に 10.139.0.0/16 → pcx。web-sg に 80 番（10.146.0.0/16）、private-acl にルール 120
   - ポイント：ルートは両側に。ピアリングは推移しない
2. **Transit Gateway**（可変\_VPC間接続）
   - VPC › Transit Gateway ›「Transit Gateway を作成」：minato-tgw、AS 64512、既定のルートテーブルへの関連付けと伝播のチェックを外す
   - 「Transit Gateway アタッチメントを作成」：VPC minato-vpc（private-a・private-c）、shared-vpc（shared-a・shared-c）
   - 「Transit Gateway ルートテーブルを作成」：rt-prod・rt-shared →「関連付けを作成」「伝播を作成」をシートのとおり
   - VPC のルート（private-rt-a・c と shared-rt）と shared-sg
3. **Site-to-Site VPN と R1**（可変\_VPC間接続・可変\_社内の機器）
   - VPC › カスタマーゲートウェイ ›「カスタマーゲートウェイを作成」：minato-r1（198.51.100.2、AS 65000）
   - VPC › Site-to-Site VPN 接続 ›「VPN 接続を作成」：Transit Gateway minato-tgw、動的ルーティング
   - ADMIN：`aws ec2 get-vpn-connection-device-sample-configuration`（Cisco）で R1 の設定を取り出し、R1 に入れる（可変\_社内の機器の crypto・Tunnel1・Tunnel2・router bgp）
   - TGW のアタッチメント（VPN）を rt-shared に関連付け、rt-prod・rt-shared に伝播
   - 確認：VPN 接続のタブ「トンネルの詳細」で 2 本 UP、R1 の `show ip bgp summary`
4. **Direct Connect**（可変\_VPC間接続・可変\_社内の機器）
   - Direct Connect › Direct Connect ゲートウェイ ›「Direct Connect ゲートウェイを作成」：minato-dxgw（AS 64513）→「ゲートウェイを関連付ける」：minato-tgw、許可するプレフィックス 10.139.0.0/16・10.200.0.0/16
   - 仮想インターフェイス ›「仮想インターフェイスを作成」：トランジット、minato-tvif、接続 minato-dx、VLAN 100、BGP ASN 65000、アドレス 169.254.100.1/30・.2/30
   - R1：`interface GigabitEthernet0/2.100`（dot1Q 100）と `neighbor 169.254.100.2 remote-as 64513`
   - ポイント：同じプレフィックスを VPN と DX から受けると、TGW は DX を優先する
5. **Route 53 Resolver**（可変\_Route53・可変\_SG・可変\_社内の機器）
   - VPC › セキュリティグループ：resolver-sg（53 番 UDP・TCP を 192.168.0.0/16）
   - Route 53 › Resolver エンドポイント ›「エンドポイントを作成」：インバウンド minato-inbound（private-a・private-c）
   - DNS1：/etc/named.conf に minato.internal の転送ゾーン（forwarders はインバウンドの 2 つの IP）→ `named-checkconf` → `systemctl reload named`
   - アウトバウンド minato-outbound（resolver-out-sg）→ Resolver ルール ›「ルールを作成」：corp-forward（corp.minato.local → 192.168.1.53）→「VPC を関連付ける」：minato-vpc

### 確認

- お題集のお題 146 の確認項目（dev1 から web1、推移しない、web1 から svc1、トンネル 2 本と BGP、ADMIN から web1・svc1、DX が優先、両方向の名前解決）

## お題 147 ACM・HTTPS・AWS WAF

対象のパラシ：「お題147\_ACM・HTTPS・WAF\_AWS」（可変\_ACM・WAF・可変\_ELB・可変\_SG・可変\_Route53・可変\_CloudWatch）。

### 作業の順番

1. **証明書**（可変\_ACM・WAF の証明書）
   - ACM › 証明書を一覧表示 ›「リクエスト」：パブリック、minato-shop.jp と www.minato-shop.jp、DNS 検証、RSA 2048
   - 証明書の詳細の「Route 53 でレコードを作成」（または検証用の CNAME を Route 53 に手で作る）→ ISSUED を待つ
2. **HTTPS とリダイレクト**（可変\_SG・可変\_ELB・可変\_Route53）
   - alb-sg に 443（0.0.0.0/0）
   - EC2 › ロードバランサー › web-alb の「リスナーを追加」：HTTPS:443 → web-tg、ACM の証明書、セキュリティポリシー ELBSecurityPolicy-TLS13-1-2-2021-06
   - HTTP:80 の「デフォルトアクションを編集」：リダイレクト HTTPS:443（301）
   - 頂点 minato-shop.jp の A エイリアスを ALB に
3. **IP セットと Web ACL**（可変\_ACM・WAF）
   - AWS WAF › IP セット ›「IP セットを作成」：blocklist（東京、IPv4、192.0.2.10/32）
   - AWS WAF › Web ACL ›「Web ACL を作成」：minato-web-acl、リージョン（東京）、関連付ける AWS リソースに web-alb、ルールを優先度の順に（IP セットのルール block-ip、マネージドルール Common・SQLi（最初はカウント）・KnownBadInputs、レートベースのルール rate-limit 100 回／5 分）、既定のアクションは許可
   - CloudWatch のロググループ aws-waf-logs-minato →「ログ記録を有効化」
4. **攻撃を試す**
   - ATTACKER：XSS・User-Agent なし・Log4j・SQLi の curl（解答例の順に）→ Web ACL の詳細のサンプルリクエストで、どのルールが止めたかを見る
   - SQLi のルールの上書きを「なし」に（コンソールは保存のとき、CLI は get-web-acl の LockToken を付けて update-web-acl）
5. **レート制限とブロックリスト**
   - ATTACKER から 110 回 → 100 回を超えた分が 403。blocklist に 203.0.113.66/32 を足す
   - ポイント：社員は R1 の NAT の 1 つの IP に見える。レート制限の値は社内の使い方を考えて決める

### 確認

- お題集のお題 147 の確認項目（ISSUED、301 と HTTPS、証明書の名前、攻撃が 403、レート制限、WAF のログとメトリクス、blocklist）

## お題 148 Amazon EFS と AWS Backup

対象のパラシ：「お題148\_EFSとAWSBackup\_AWS」（可変\_SG・可変\_EFS・可変\_IAM・可変\_Backup）。マウントは web1・web2 の CLI です。

### 作業の順番

1. **SG とファイルシステム**（可変\_SG・可変\_EFS）
   - VPC › セキュリティグループ：efs-sg（2049 の送信元に web-sg）
   - Amazon EFS › ファイルシステム ›「ファイルシステムの作成」：名前 minato-efs、VPC minato-vpc、暗号化、スループット Elastic・パフォーマンス 汎用、マウントターゲット private-a・private-c、SG efs-sg、タグ Name=minato-efs,backup=daily
   - 確認：タブ「ネットワーク」でマウントターゲットが 2 つとも利用可能
2. **マウント**
   - web1：`sudo dnf install -y amazon-efs-utils` → `sudo mkdir -p /var/www/html/shared` → `sudo mount -t efs -o tls ＜fs-ID＞:/ /var/www/html/shared` → fstab に `_netdev,tls`
   - web2：同じ fstab → `sudo mount -a` → web1 で書いたファイルを読む
   - ポイント：その AZ にマウントターゲットがないとマウントできない
3. **アクセスポイントとポリシー**（可変\_EFS）
   - Amazon EFS › アクセスポイント ›「アクセスポイントを作成」：app-ap、POSIX ユーザー 1000:1000、ルート /app（作成 1000:1000・0755）
   - ファイルシステムのタブ「ファイルシステムポリシー」の「編集」：TLS なしを拒否（シートの JSON）。ライフサイクルは 30 日で IA、1 回のアクセスで標準
4. **AWS Backup**（可変\_IAM・可変\_Backup）
   - IAM › ロール：minato-backup-role（信頼 backup.amazonaws.com、AWSBackupServiceRolePolicyForBackup・ForRestores）
   - AWS Backup › バックアップボールト ›「バックアップボールトを作成」：minato-vault
   - バックアッププラン ›「バックアッププランを作成」：minato-daily、ルール daily-2am-jst（`cron(0 17 * * ? *)` は UTC、35 日）→「リソースを割り当てる」：tag-daily、ロール minato-backup-role、タグ backup=daily
5. **バックアップと復元**
   - AWS Backup ›「オンデマンドバックアップを作成」（または CLI の start-backup-job）：minato-efs、minato-vault、ロール minato-backup-role → バックアップジョブ が完了
   - web1 で hello.html を消す → ボールト minato-vault の EFS の復旧ポイントで「バックアップを復元」：ソースファイルシステムに復元、復元する項目 /hello.html → aws-backup-restore\_… に戻る

### 確認

- お題集のお題 148 の確認項目（TLS のマウントと AZ ごとの IP、2 台で同じファイル、再起動で自動マウント、アクセスポイントの持ち主、TLS なしの拒否、ジョブと復元、ボールトは消せない）

## お題 149 AWS CloudFormation

対象のパラシ：「お題149\_CloudFormation\_AWS」（可変\_CloudFormation）。テンプレートは ADMIN の /root/cfn にあります。CloudFormation が作ったリソースはスタックのシートにだけ載せています。

### 作業の順番

1. **テンプレートの検査とネットワークのスタック**
   - ADMIN：`cd /root` → `aws cloudformation validate-template --template-body file://cfn/network.yaml`
   - CloudFormation › スタック ›「スタックの作成」：テンプレートに ADMIN の cfn/network.yaml を選ぶ（パラメータの既定値が入る）、スタックの名前 minato-network（CLI なら create-stack）
   - 確認：タブ「イベント」「リソース」「出力」。CloudFormation › エクスポート に minato-network-VpcId・minato-network-PublicSubnets
2. **アプリのスタック**
   - 「スタックの作成」：cfn/app.yaml、minato-app。IAM のリソースがあるので CAPABILITY\_IAM の確認にチェック（CLI は `--capabilities CAPABILITY_IAM`。チェックなしだと InsufficientCapabilitiesException）
   - 確認：出力 WebUrl を開く（ADMIN で curl）
3. **変更セット**
   - 「スタックの更新」または「変更セットを作成」：cfn/app-v2.yaml、InstanceType t3.small
   - 変更の一覧で Web と WebSg が「変更」・置き換えなしを確かめてから実行
4. **ドリフト検出**（CLI）
   - VPC › セキュリティグループ で WebSg に 8080 を手で足す → ADMIN：`aws cloudformation detect-stack-drift --stack-name minato-app` → `describe-stack-resource-drifts` で MODIFIED → 8080 を消して IN\_SYNC
5. **失敗と削除の順番**
   - VpcCidr 10.150.0.0/33 で minato-bad を作る → ROLLBACK\_COMPLETE → 削除してから作り直す
   - minato-network に終了保護（CLI の update-termination-protection。作るときなら「スタックの作成」の「終了保護」）→ 削除が拒否 → 解除
   - 削除は minato-app → minato-network の順。LogsBucket（DeletionPolicy: Retain）は残る
   - ポイント：ほかのスタックがインポートしているエクスポートは消せない（DELETE\_FAILED）

### 確認

- お題集のお題 149 の確認項目（network の出力とエクスポート、CAPABILITY\_IAM、変更セット、ドリフト、ROLLBACK\_COMPLETE、終了保護と削除の順番、バケットが残る）
