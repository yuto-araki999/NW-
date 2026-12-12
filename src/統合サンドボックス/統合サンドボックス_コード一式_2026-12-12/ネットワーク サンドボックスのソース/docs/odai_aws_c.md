<!--SEC 150-->
## お題 150 障害対応 68 VPC と EC2

お題 139 を解答例どおりに仕上げた minato-vpc（bastion・web1・web2）で起きた障害です。AWS の障害対応は、まず「だれが・いつ・何を変えたか」を CloudTrail のイベント履歴（aws cloudtrail lookup-events）で見ると早く絞れます。通り道は、ルートテーブル → ネットワーク ACL（行きと戻りの両方）→ セキュリティグループ（入ってくる側）の順に見ます。テンプレートは「開く・新規」→「障害対応」の「お題 150-1」〜「お題 150-3」です。

### 150-1 web1 だけ AWS の API がタイムアウト

> 申告（Web 担当）：web1 で aws sts get-caller-identity を実行すると、しばらく待ってタイムアウトする（aws s3 ls は動く）。Session Manager でも web1 だけ「オフライン」。web2 は全部正常。作業記録：昨夜、佐藤さんがルートテーブルのルートを整理した。

- [ ] web1 で aws sts get-caller-identity が 123456789012 を返す。aws s3 ls も今までどおり

ヒント：S3 だけ動くのはなぜか（ゲートウェイ型エンドポイントはルートテーブルの pl- の行）。web1 のサブネットのルートテーブルの 0.0.0.0/0 の行き先。プライベート IP しかないインスタンスは IGW からは出られない。

### 150-2 ADMIN から bastion に SSH できない

> 申告（インフラ担当）：ADMIN から ssh -i /root/minato-key.pem ec2-user@（bastion の Elastic IP）が Connection timed out になる。昨日まではつながっていた。作業記録：佐藤さんが bastion-sg のルールを見直した（不要なルールの削除と説明の追加）。

- [ ] ADMIN から bastion に SSH できる。許可元は会社の出口の IP だけのまま

ヒント：会社から AWS へ出ていくときの送信元は、ADMIN の IP ではなく R1 の外側（NAT）の IP。bastion-sg の 22 番の許可元と見比べる。

### 150-3 bastion から web2 にだけ SSH できない

> 申告（インフラ担当）：bastion から web2 に ssh すると Connection timed out（web1 にはつながる）。bastion から curl http://（web2 の IP）/ は表示される。作業記録：佐藤さんが「1c のサブネットだけ入口を絞る」作業をした。

- [ ] bastion から web2 に SSH できる。web2 の HTTP も今までどおり

ヒント：web1 と web2 は同じ web-sg。違うのはサブネット。private-c に関連付いたネットワーク ACL のインバウンドのルール（番号の小さい順に評価）。

<!--SEC 151-->
## お題 151 障害対応 69 ALB と Auto Scaling

お題 140 を解答例どおりに仕上げた web-alb・web-tg・web-asg で起きた障害です。ALB の障害は、ターゲットの状態（aws elbv2 describe-target-health の State と Reason）から見ます。Auto Scaling が入れ替えを続けているときは、アクティビティの Cause（理由）に何のヘルスチェックで外したかが書いてあります。

### 151-1 ALB が 504 Gateway Time-out

> 申告（Web 担当）：ADMIN から curl http://（web-alb の DNS 名）/ が 504 Gateway Time-out（今朝から）。Auto Scaling のアクティビティにはインスタンスの入れ替えが並んでいる。作業記録：佐藤さんが web-sg のルールを整理した（参照先の SG を選び直した）。

- [ ] ALB の URL に 2 台のインスタンス（1a・1c）が交互に応答し、ターゲットが healthy

ヒント：describe-target-health の Reason が Target.Timeout なら、ALB からターゲットへの 80 番が届いていない。ALB のノードが使う SG（alb-sg）と、web-sg の 80 番の許可元。

### 151-2 Auto Scaling がインスタンスを入れ替え続ける

> 申告（インフラ担当）：サイト（ALB）は表示されるが、Auto Scaling のアクティビティに「ELB のヘルスチェックで異常 → 終了 → 起動」が数分おきに並び、請求も増えている。作業記録：佐藤さんがターゲットグループのヘルスチェックのパスを社内標準に合わせた。

- [ ] ターゲットがすべて healthy になり、入れ替えが止まる

ヒント：ターゲットが全部 unhealthy でも、ALB は全部に送る（fail open）のでサイトは見える。Reason が Target.ResponseCodeMismatch なら、ヘルスチェックのパスが返すコード。インスタンスの /var/www/html に何があるか（起動テンプレートのユーザーデータ）。

<!--SEC 152-->
## お題 152 障害対応 70 RDS

お題 141 の RDS（minato-db、MySQL、Multi-AZ）と、web1 の注文システムの DB 確認スクリプト /usr/local/bin/order-check（接続先とパスワードは /etc/minato/db.env）で起きた障害です。MySQL のエラーは、番号で「届いていない（2002・2003、(110) はタイムアウト）」と「届いたが断られた（1045 など）」に分けて考えます。

### 152-1 web1 から DB につながらない（タイムアウト）

> 申告（注文システム担当）：web1 の /usr/local/bin/order-check（注文システムの DB 確認）が ERROR 2002 (HY000): Can't connect to server on 'minato-db.…' (110) で止まる。RDS の minato-db は「利用可能」。作業記録：佐藤さんが DB のセキュリティグループを「踏み台からだけ」に絞った。

- [ ] web1 の order-check が order-check ok を返す。bastion からは DB につながらないまま

ヒント：RDS のエンドポイントの名前は引けて、3306 番が返ってこない。rds-sg のインバウンドの許可元と、web1 に付いている SG。

### 152-2 DB に Access denied

> 申告（注文システム担当）：web1 の order-check が ERROR 1045 (28000): Access denied for user 'admin' になる。RDS は「利用可能」、つながってはいる。作業記録：佐藤さんがセキュリティ点検で RDS のマスターパスワードを変更した（新しいパスワードは Minato#DB2027、アプリの設定はまだ）。

- [ ] order-check が order-check ok を返す。パスワードは新しいもの（Minato#DB2027）

ヒント：パスワードを変えた側と使う側が合っていない。使う側の設定はどこにあるか（/etc/minato/db.env の権限は 600）。RDS のイベント（describe-events）にパスワードの変更が残る。

<!--SEC 153-->
## お題 153 障害対応 71 S3 と IAM

お題 142 のバケット minato-assets-123456789012（web/index.html あり）と、web1・web2 のロール web-role で起きた障害です。S3 の 403 は、だれ（インスタンスのロール）が、どの API を、どの経路（VPC エンドポイント）で呼んだかを、ID のポリシー・バケットポリシー・エンドポイントのポリシーのそれぞれで見ます。明示的な Deny がどれか 1 つにあれば拒否です。

### 153-1 web1 がバケットから AccessDenied

> 申告（Web 担当）：web1 で aws s3 cp s3://minato-assets-123456789012/web/index.html /tmp/ が fatal error: An error occurred (403) when calling the HeadObject operation: Forbidden になる（昨日まで OK）。web1 のロールは web-role（AmazonS3ReadOnlyAccess）のまま。作業記録：佐藤さんがバケットポリシーを別環境のひな形から更新した。

- [ ] web1 で aws s3 cp が index.html を取ってこられる。エンドポイントを通らない取得は今までどおり拒否

ヒント：aws s3api get-bucket-policy の Condition にある VPC エンドポイントの ID と、この VPC のゲートウェイ型エンドポイント（describe-vpc-endpoints）の ID。

### 153-2 web2 で Unable to locate credentials

> 申告（Web 担当）：web2 で aws s3 ls を実行すると Unable to locate credentials. You can configure credentials by running "aws configure". になる（web1 は OK）。作業記録：佐藤さんが IAM ロールの棚卸しで web2 の設定を変更した。

- [ ] web2 で aws s3 ls にバケットが出る

ヒント：インスタンスの資格情報は IMDS の iam/security-credentials/ から来る。そこにロール名が出るか。インスタンスのプロファイルの関連付け（describe-iam-instance-profile-associations）。

<!--SEC 154-->
## お題 154 障害対応 72 Route 53

お題 143 を解答例どおりに仕上げたドメイン minato-shop.jp（www は ALB へのフェイルオーバーのプライマリと sorry のセカンダリ、頂点は www へのエイリアス）と、プライベートホストゾーン minato.internal（bastion・web）で起きた障害です。DNS は「どこに聞いているか（/etc/resolv.conf、VPC の DNS）」と「答えが何か（dig）」を分けて見ます。

### 154-1 メンテナンス中なのに sorry ページが出ない

> 申告（Web 担当）：予定どおりメンテナンスのため web-asg を 0 台にしたが、お客様の画面は sorry ページ（ただいまメンテナンス中です）ではなく 503 Service Temporarily Unavailable のまま。ヘルスチェック web-alb-hc-1 は「異常」になっている。作業記録：先週、佐藤さんが www のレコードを「見やすく整理」した。

- [ ] web-asg が 0 台のあいだ、www.minato-shop.jp が sorry の Elastic IP を返し、ページが「ただいまメンテナンス中です」

ヒント：フェイルオーバーのプライマリは、何を見て「異常」と判断するか。list-resource-record-sets で primary の HealthCheckId と AliasTarget.EvaluateTargetHealth。

### 154-2 VPC の中で名前が引けない

> 申告（インフラ担当）：bastion で curl http://web.minato.internal/ が Could not resolve host になる。dig bastion.minato.internal も応答がない（タイムアウト）。ADMIN から www.minato-shop.jp は見える。作業記録：佐藤さんが VPC の設定で「使っていない DNS の設定」をオフにした。

- [ ] bastion で web.minato.internal・bastion.minato.internal・インターネットの名前が引ける

ヒント：「応答がない」は「名前がない（NXDOMAIN）」とは違う。bastion が聞いている 10.139.0.2（VPC の DNS）は、VPC の属性 enableDnsSupport が有効のときだけ答える。describe-vpc-attribute。

<!--SEC 155-->
## お題 155 障害対応 73 CloudWatch と SNS

お題 144 の一部（SNS トピック ops-alerts と ops@minato-shop.jp のメール購読（確認済み）、アラーム web1-cpu-high、web1 の CloudWatch エージェント）で起きた障害です。通知が来ないときは、アラームの状態 → アラームの履歴（アクションを実行したか）→ SNS の購読の状態の順に、ログが来ないときは、エージェントの状態 → エージェントのログ → ロールの権限の順に見ます。メールはコンソールの SNS ›「メールの受信トレイ」で見ます。

### 155-1 アラームは ALARM なのにメールが来ない

> 申告（運用担当）：web1 の CPU が 100% 近くに張り付いている（夜間の集計が終わらない）。アラーム web1-cpu-high は「アラーム状態」なのに、ops@minato-shop.jp に通知メールが 1 通も来ていない。SNS のサブスクリプションは「確認済み」。作業記録：先週のメンテナンスのとき、佐藤さんがアラームの通知を一時的に止めた。

- [ ] アラームの通知が有効で、状態が変わるとメールが届く（set-alarm-state で試す）。web1 の重い処理を止める

ヒント：describe-alarm-history --history-item-type Action に何も無い。describe-alarms の ActionsEnabled。直したあと、いまの ALARM のままでは通知は出ない（状態が変わったときだけ）。

### 155-2 web1 のログが CloudWatch Logs に届かない

> 申告（運用担当）：CloudWatch Logs の /minato/web/httpd/access に、今朝から web1 のアクセスログが届いていない（それまでは届いていた）。web1 の httpd は動いていて、アクセスもある。エージェントの状態は running。作業記録：佐藤さんが IAM ロールの棚卸しで「使っていなさそうなポリシー」を外した。

- [ ] 新しいアクセスが /minato/web/httpd/access に届く（届いていなかった分も）

ヒント：エージェントのログ /opt/aws/amazon-cloudwatch-agent/logs/amazon-cloudwatch-agent.log の E! の行。だれ（assumed-role/…）が、どの API（logs:PutLogEvents など）を拒否されたか。web-role のポリシーの一覧。

<!--SEC 156-->
## お題 156 障害対応 74 Systems Manager

お題 145 の完成形の一部（web1・web2・isolated-a の batch1、インターフェイス型エンドポイント ssm・ssmmessages・ec2messages と vpce-sg）で起きた障害です。マネージドノードがオフライン（ConnectionLost）になる理由は 3 つ：エージェントが動いていない、ロール（AmazonSSMManagedInstanceCore）がない、443 で ssm・ec2messages・ssmmessages に届かない。エージェントのログ /var/log/amazon/ssm/amazon-ssm-agent.log に、どれかが出ています（web2・batch1 には bastion から SSH で入れます）。

### 156-1 web2 だけ Session Manager でつながらない

> 申告（インフラ担当）：Session Manager で web2 に接続できない（フリートマネージャーでは web2 だけ「接続が失われました」）。Run Command も web2 だけ届かない。web1・batch1 は正常。web2 の aws s3 ls は動く。作業記録：佐藤さんが「最小権限にする」ため、web2 の IAM ロールを app-role（S3 の読み取りだけ）に付け替えた。

- [ ] web2 の PingStatus が Online。web2 の S3 の読み取りも今までどおり

ヒント：エージェントのログの AccessDeniedException に出ている API（ssm:UpdateInstanceInformation）。最小権限でも、Systems Manager に必要な権限は要る。直し方は 2 通り（ロールを戻す／app-role にポリシーを足す）。

### 156-2 batch1 がマネージドノードとしてオフライン

> 申告（インフラ担当）：NAT のないサブネット isolated-a の batch1 が、フリートマネージャーで「接続が失われました」になった。Run Command の夜間ジョブも batch1 だけ失敗。web1・web2 は正常。インターフェイス型エンドポイント（ssm・ssmmessages・ec2messages）は「使用可能」。作業記録：佐藤さんが vpce-sg のルールを「Web のサブネットだけ」に絞った。

- [ ] batch1 の PingStatus が Online

ヒント：web1・web2 は NAT ゲートウェイで外の ssm に出ていける。batch1 はエンドポイントの ENI（isolated-a）に 443 で入るしかない。vpce-sg の 443 の許可元に batch1 のアドレス（10.139.21.0/24）は入っているか。

<!--SEC 157-->
## お題 157 障害対応 75 VPC ピアリングと Transit Gateway

お題 146 の完成形の一部で起きた障害です。157-1 は minato-vpc ↔ dev-vpc のピアリング（両側のルート・web-sg・private-acl のルール 120）、157-2 は Transit Gateway minato-tgw（rt-prod に minato を関連付けて shared を伝播、rt-shared に shared を関連付けて minato と shared を伝播）です。VPC の間の通信は「行き」と「帰り」の経路を別々に確かめます。TGW では、送信元のアタッチメントが関連付いているルートテーブルで宛先を探します。

### 157-1 dev1 から web1 に届かない（ピアリング）

> 申告（開発担当）：開発環境の dev1（dev-vpc）から web1（10.139.11.10）に curl すると タイムアウトする（昨日までは OK）。ピアリング接続 minato-dev は「アクティブ」。minato-vpc 側のルート・web-sg・private-acl は変えていない。作業記録：佐藤さんが dev-vpc のルートテーブルの「古いルート」を整理した。

- [ ] dev1 から curl http://10.139.11.10/ が web1 のページを返す

ヒント：dev1 のサブネットのルートテーブル（dev-rt）に、10.139.0.0/16 の行き先はあるか。ピアリングはルートがなければ使われない。

### 157-2 web1 から共有サービス（svc1）に届かない（Transit Gateway）

> 申告（Web 担当）：web1 から shared-vpc の svc1（10.200.1.10）に curl すると タイムアウトする（昨日までは OK）。minato-vpc のルートテーブルには 10.200.0.0/16 → minato-tgw がある。アタッチメントは両方「使用可能」。作業記録：佐藤さんが Transit Gateway のルートテーブルの伝播を整理した（VPN と DX の準備のため）。

- [ ] web1 から curl http://10.200.1.10/ が svc1 のページを返す

ヒント：行き（minato → shared）は rt-prod、帰り（shared → minato）は rt-shared。search-transit-gateway-routes で rt-shared に 10.139.0.0/16 があるか。get-transit-gateway-route-table-propagations。

<!--SEC 158-->
## お題 158 障害対応 76 ACM と AWS WAF

お題 147 の完成形の一部（ACM の証明書 minato-shop.jp＋www.minato-shop.jp で HTTPS:443、頂点も ALB へのエイリアス）で起きた障害です。証明書のエラーは「信頼できない（発行者）」「期限切れ」「名前が合わない（SAN）」のどれかを curl -v で見ます。WAF の 403 は、どのルールで止まったかをサンプルリクエスト（get-sampled-requests）かログで見ます。

### 158-1 https://minato-shop.jp だけ証明書エラー

> 申告（お客様窓口）：お客様から「https://minato-shop.jp/（www なし）を開くと、この接続ではプライバシーが保護されませんと出る」。https://www.minato-shop.jp/ は正常。curl では SSL: no alternative certificate subject name matches target host name 'minato-shop.jp'。作業記録：佐藤さんが ACM で証明書を取り直して、ALB の HTTPS リスナーに付け替えた。

- [ ] https://minato-shop.jp/ と https://www.minato-shop.jp/ の両方が証明書のエラーなしで開く

ヒント：いまリスナーに付いている証明書（describe-listeners の Certificates）の名前（SAN）。ACM の一覧（list-certificates）に、両方の名前を持つ証明書は残っているか（InUse）。

### 158-2 社内からサイトを開くと 403（AWS WAF）

> 申告（Web 担当）：本社（ADMIN）から https://www.minato-shop.jp/ の確認作業をしていると、途中から 403 Forbidden になる（1 分ほど待つと戻るが、また出る）。お客様からの申告はまだない。作業記録：佐藤さんが攻撃対策で Web ACL minato-web-acl のルールを「強化」した。

- [ ] 社内から 15 回続けて開いても 403 にならない。レート制限は残す（お題 147 の値：1 IP 5 分 100 回）

ヒント：社内の PC はすべて R1 の NAT（198.51.100.2）から出るので、WAF から見ると 1 つの IP。rate-limit ルールの Limit と EvaluationWindowSec。update-web-acl には get-web-acl の LockToken が要る。

<!--SEC 159-->
## お題 159 障害対応 77 EFS と AWS Backup

お題 148 の完成形の一部（efs-sg、EFS minato-efs とマウントターゲット 2 つ、web1・web2 が fstab で /var/www/html/shared にマウント、AWS Backup のボールト minato-vault・ロール minato-backup-role・プラン minato-daily）で起きた障害です。EFS の名前（fs-….efs.ap-northeast-1.amazonaws.com）は、同じ AZ のマウントターゲットの IP を返します。

### 159-1 web2 で共有フォルダーが空（EFS）

> 申告（Web 担当）：web2 の /var/www/html/shared が空で、http://（web2）/shared/hello.html が 404 になる。web1 では見える。web2 は今朝パッチ適用で再起動した。mount -a すると Failed to resolve … になる。作業記録：先週、佐藤さんが EFS の「使っていないマウントターゲット」を削除した。

- [ ] web2 で /var/www/html/shared がマウントされ、hello.html が web1 と同じ。再起動しても自動でマウントされる

ヒント：再起動するまでは、マウント済みの接続が使われていた。describe-mount-targets の AZ と、web2 の AZ（1c）。

### 159-2 AWS Backup のジョブが失敗する

> 申告（運用担当）：AWS Backup のプラン minato-daily の昨夜のジョブ（minato-efs）が「失敗」。オンデマンドで取り直しても失敗する。作業記録：佐藤さんが IAM ロールの信頼ポリシーを「ひな形に合わせて」更新した。

- [ ] オンデマンドのバックアップジョブが COMPLETED になる（復旧ポイントができる）

ヒント：list-backup-jobs --by-state FAILED の StatusMessage。AWS Backup がロールを「引き受けられる」には、信頼ポリシーのプリンシパルが backup.amazonaws.com でなければならない。

<!--SEC 160-->
## お題 160 障害対応 78 CloudFormation

お題 149 のテンプレート（ADMIN の /root/cfn/network.yaml・app.yaml）で作ったスタックで起きた障害です。スタックの失敗は、イベント（describe-stack-events）の *_FAILED の行の ResourceStatusReason に理由があります。ROLLBACK_COMPLETE と DELETE_FAILED は、それぞれ「次にできること」が決まっています。

### 160-1 スタックが ROLLBACK_COMPLETE で作り直せない

> 申告（インフラ担当）：検証環境用に cfn/network.yaml でスタック minato-stg を作ったら ROLLBACK_COMPLETE になった。VpcCidr を直して同じ名前で create-stack すると Stack [minato-stg] already exists、update-stack も「ROLLBACK_COMPLETE state and can not be updated」で進めない。作業記録：佐藤さんが VpcCidr=10.150.0.0/12 で作成した（/16 のつもり）。

- [ ] minato-stg が VpcCidr 10.150.0.0/16 で CREATE_COMPLETE

ヒント：VPC の CIDR は /16〜/28。作成で失敗してロールバックしたスタックは、更新できず、削除してから作り直すしかない（中のリソースはもう消えている）。

### 160-2 スタックの削除が DELETE_FAILED

> 申告（インフラ担当）：検証が終わったのでスタック minato-app を削除したら DELETE_FAILED で止まった。もう一度削除しても同じ。minato-network も消したいが、エクスポートが使用中で消せない。作業記録：佐藤さんが調査用のインスタンスを手で 1 台立てた（SG は既存のものを流用）。

- [ ] minato-app と minato-network が削除され（DeletionPolicy: Retain のログ用バケットは残る）、調査用のインスタンスも片づいている

ヒント：DELETE_FAILED のリソースと理由（has a dependent object）。その SG を使っているインスタンス（describe-instances の instance.group-id）。スタックの外で作ったものは、スタックを消しても消えない。
