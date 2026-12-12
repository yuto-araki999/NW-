### マネジメントコンソール（お題 139〜160）

AWS 編のお題では、ヘッダーの「AWS」ボタン（またはパレットの「AWS コンソール」）でマネジメントコンソールが開きます。minato-admin でサインイン済みで、作ったリソースは ADMIN の AWS CLI からも同じに見えます。

| 画面の部分 | 使い方 |
| --- | --- |
| 上の「サービス」 | サービス名で探して開く（VPC・EC2・IAM・RDS・S3・Route 53・CloudWatch・SNS・CloudTrail・Systems Manager・Direct Connect・ACM・AWS WAF・Amazon EFS・AWS Backup・CloudFormation） |
| 左のメニュー | そのサービスの画面（VPC ならサブネット・ルートテーブル・セキュリティグループ…）。上に見出し、下に画面の名前 |
| 一覧と「…を作成」 | 一覧の右上のボタンで作成の画面。行を選ぶと下に詳細とタブが出る |
| 詳細のタブ | 「ルート」「インバウンドルール」「ターゲット」「アクティビティ」など。設定を変えるのはタブの「…を編集」 |
| 「アクション」 | 選んだリソースへの操作（関連付け・アタッチ・削除・再起動・IAM ロールを変更など） |
| 権限がないとき | 画面に「…する権限がありません」と出る（CLI の AccessDenied と同じ。CloudTrail にも残る） |

### AWS CLI の基本

| コマンド | 意味・使い方 |
| --- | --- |
| `aws configure`・`aws configure list`・`--profile ＜名前＞` | アクセスキー・リージョン・出力の形式を設定する。別の人の鍵は `aws configure --profile tanaka` で分けて、コマンドに `--profile tanaka` |
| `aws sts get-caller-identity` | いまの自分（ユーザーか、引き受けたロールか）。EC2 の中では assumed-role/＜ロール＞/＜インスタンス ID＞ |
| `--query '＜JMESPath＞'`・`--output text／table／json` | 出力から要るところだけを取り出す。`Vpcs[0].VpcId`・`Subnets[].[SubnetId,CidrBlock]`・`length(Reservations)` |
| `VPC=$(aws ec2 create-vpc … --query Vpc.VpcId --output text)` | 作った ID をシェルの変数に入れて、次のコマンドで使う（AWS の CLI での基本の書き方） |
| `--filters Name=tag:Name,Values=web1`・`Name=vpc-id,Values=…` | describe の絞り込み。複数の条件は AND |
| `aws ＜サービス＞ wait ＜状態＞`（nat-gateway-available・instance-running・db-instance-available・stack-create-complete など） | 状態になるまで待つ。失敗すると rc 255 と Waiter … failed |
| `--cli-input-json file://…`・`file://＜ファイル＞` | JSON のパラメータ（ポリシー・ルート 53 の変更・WAF のルール）をファイルから渡す |
| `jq`・`base64 -w0` | JSON の加工（WAF のルールの書き換えなど）。起動テンプレートのユーザーデータは base64 |
| エラーの読み方 | UnauthorizedOperation・AccessDenied（権限）、InvalidParameterValue（値）、DependencyViolation（使われていて消せない）、…NotFound（ID の間違いかリージョン違い） |

### サービスごとのコマンド（お題 139〜149）

| サービス | よく使うコマンド |
| --- | --- |
| VPC | `create-vpc`・`modify-vpc-attribute --enable-dns-hostnames`・`create-subnet`・`create-internet-gateway`／`attach-internet-gateway`・`create-route-table`／`create-route`／`replace-route`／`associate-route-table`・`allocate-address`・`create-nat-gateway`・`create-vpc-endpoint`（Gateway・Interface）・`create-network-acl-entry`／`replace-network-acl-association`・`create-flow-logs` |
| EC2 | `create-security-group`／`authorize-security-group-ingress`（`--source-group` で SG を許可元に）・`create-key-pair`・`run-instances`（`--metadata-options HttpTokens=required`・`--iam-instance-profile`・`--user-data file://…`）・`associate-address`・`associate-iam-instance-profile`／`replace-iam-instance-profile-association`・`describe-instances` |
| IAM | `create-role --assume-role-policy-document`・`attach-role-policy`／`put-role-policy`・`create-instance-profile`／`add-role-to-instance-profile`・`create-policy`・`create-group`／`create-user`／`add-user-to-group`／`create-access-key`・`update-assume-role-policy` |
| ELB・Auto Scaling | `elbv2 create-target-group`／`create-load-balancer`／`create-listener`／`create-rule`／`modify-listener`／`describe-target-health`（Reason で原因）・`ec2 create-launch-template`・`autoscaling create-auto-scaling-group`／`put-scaling-policy`／`set-desired-capacity`／`describe-scaling-activities` |
| RDS | `create-db-subnet-group`・`create-db-instance`（`--multi-az`・`--deletion-protection`）・`reboot-db-instance --force-failover`・`create-db-instance-read-replica`・`create-db-snapshot`・`describe-events`。つなぐのは `mysql -h ＜エンドポイント＞` |
| S3 | `s3api create-bucket --create-bucket-configuration LocationConstraint=ap-northeast-1`・`put-public-access-block`・`put-bucket-versioning`・`put-bucket-policy`・`s3 sync`／`s3 cp`／`s3 ls`・`s3 presign --expires-in 600` |
| Route 53 | `create-health-check`・`change-resource-record-sets --change-batch file://…`（UPSERT・エイリアス・フェイルオーバー）・`create-hosted-zone --vpc`（プライベート）・`get-health-check-status`。確かめるのは `dig +short` |
| 監視とログ | `sns create-topic`／`subscribe`／`publish`・`cloudwatch put-metric-alarm`／`set-alarm-state`／`enable-alarm-actions`・`logs put-metric-filter`／`tail`／`start-query`（Logs Insights）・`cloudtrail create-trail`／`start-logging`／`lookup-events` |
| Systems Manager | `ssm describe-instance-information`（Online）・`start-session --target`・`send-command --document-name AWS-RunShellScript`／`get-command-invocation`・`put-parameter`／`get-parameter --with-decryption`・`AWS-RunPatchBaseline`（Scan・Install） |
| VPC 間と社内 | `create-vpc-peering-connection`／`accept-vpc-peering-connection`・`create-transit-gateway`／`…-vpc-attachment`／`…-route-table`／`associate-…`／`enable-…-propagation`／`search-transit-gateway-routes`・`create-customer-gateway`／`create-vpn-connection`／`get-vpn-connection-device-sample-configuration`・`directconnect create-direct-connect-gateway`／`create-transit-virtual-interface`・`route53resolver create-resolver-endpoint`／`create-resolver-rule`／`associate-resolver-rule` |
| ACM・WAF | `acm request-certificate --validation-method DNS`／`describe-certificate`（検証用の CNAME）・`wafv2 create-ip-set`／`create-web-acl`／`get-web-acl`（LockToken）／`update-web-acl`／`associate-web-acl`／`put-logging-configuration`／`get-sampled-requests` |
| EFS・Backup | `efs create-file-system`／`create-mount-target`／`create-access-point`／`put-file-system-policy`／`put-lifecycle-configuration`・`mount -t efs -o tls`（amazon-efs-utils）・`backup create-backup-vault`／`create-backup-plan`／`create-backup-selection`／`start-backup-job`／`start-restore-job` |
| CloudFormation | `validate-template`・`create-stack`（`--capabilities CAPABILITY_IAM`）・`describe-stack-events`・`create-change-set`／`describe-change-set`／`execute-change-set`・`detect-stack-drift`／`describe-stack-resource-drifts`・`update-termination-protection`・`delete-stack`・`list-exports`／`list-imports` |

### 障害対応の調べ方（お題 150〜160）

- 最初に「だれが・いつ・何を変えたか」：`aws cloudtrail lookup-events --lookup-attributes AttributeKey=Username,AttributeValue=ope-sato --query 'Events[].[EventTime,EventName]' --output text`。コンソールなら CloudTrail ›「イベント履歴」
- 届かない（タイムアウト）ときは、外から順に：ルートテーブル（0.0.0.0/0 の行き先・帰りのルート）→ ネットワーク ACL（戻りの 1024〜65535）→ SG（許可元の CIDR か SG）→ インスタンスのサービス
- 名前が引けないときは VPC の DNS（enableDnsSupport・10.139.0.2）、Route 53 のレコードとヘルスチェック、Resolver のルールの関連付け
- 権限のエラーは、エラーの文の Action とロールを見る：`aws iam list-attached-role-policies --role-name ＜ロール＞`・`aws ec2 describe-iam-instance-profile-associations`。エージェントのログ（CloudWatch エージェント・SSM エージェント）にも AccessDenied が出る
- 状態の理由を見る：`describe-target-health` の Reason、`describe-stack-events` の ResourceStatusReason、`describe-vpn-connections` の VgwTelemetry、`describe-alarms` の ActionsEnabled
