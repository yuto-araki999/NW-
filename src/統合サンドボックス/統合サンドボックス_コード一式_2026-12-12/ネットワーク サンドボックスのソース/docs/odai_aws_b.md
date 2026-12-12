<!--SEC 145-->
## お題 145 Systems Manager（Session Manager・Run Command・パラメータストア・Patch Manager）

SSH の鍵と踏み台に頼らずに、Systems Manager でサーバーを管理します。インスタンスは SSM エージェントがロールの権限で Systems Manager に登録すると「マネージドノード」になり、Session Manager でシェルに入れ、Run Command で一斉にコマンドを流せます。設定値はパラメータストアに置き、インターネットに出られないサブネットのサーバーは、インターフェイス型エンドポイントで管理します。最後に Patch Manager でパッチの状態を調べて当てます。

### 機器と配線

機器：お題 139 の完成形（minato-vpc、bastion・web1・web2（ロール web-role：AmazonSSMManagedInstanceCore を含む））と、NAT ゲートウェイへのルートがないサブネット isolated-a（10.139.21.0/24、1a、ルートテーブル isolated-rt）の batch1（web-sg・web-role）。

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

### 確認項目

- [ ] describe-instance-information に bastion・web1・web2・batch1（PingStatus Online）
- [ ] start-session で web1 に入り、whoami が ssm-user、sudo -i で root。describe-sessions の履歴に残る
- [ ] send-command の結果が web1・web2 とも Success、S3 の runcmd/ に stdout
- [ ] web1 で /minato/db/password が --with-decryption で平文になる
- [ ] batch1 で ssm.ap-northeast-1.amazonaws.com が 10.139.21.x、インターネットの curl は失敗
- [ ] Scan で欠けているパッチの数、Install のあと web1 の MissingCount 0、カーネルが新しくなる

<!--SEC 146-->
## お題 146 VPC ピアリング・Transit Gateway・Site-to-Site VPN・Direct Connect・Route 53 Resolver

minato-vpc に加えて、開発用の dev-vpc と共有サービスの shared-vpc があります。dev-vpc とはピアリングで、shared-vpc と社内とは Transit Gateway でつなぎます。社内（R1）からは Site-to-Site VPN と Direct Connect の両方で TGW に入り、BGP で経路を交換します（Direct Connect を優先）。名前解決は Route 53 Resolver で、社内から minato.internal を、VPC から corp.minato.local を引けるようにします。

### 機器と配線

機器：お題 139 の minato-vpc（web1 10.139.11.10・web2）、dev-vpc（10.146.0.0/16、dev-a、dev1 10.146.1.10、dev-sg）、shared-vpc（10.200.0.0/16、shared-a・shared-c、svc1 10.200.1.10、shared-sg）。社内：R1・SW1・ADMIN（192.168.1.10、DNS は DNS1）・DNS1（192.168.1.53、BIND、ゾーン corp.minato.local、intranet 192.168.1.80）。R1 の Gi0/2 は Direct Connect のロケーションの DX-EqTY2 までつながっています（接続 minato-dx は使用可能）。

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

### 確認項目

- [ ] dev1 から curl http://10.139.11.10/ が web1。dev1 から https://www.example.com/ と 10.200.1.10 は届かない
- [ ] web1 から curl http://10.200.1.10/ が svc1
- [ ] describe-vpn-connections のトンネルが 2 本 UP、R1 の show ip bgp summary に 2 つの近隣、show ip route bgp に 10.139.0.0/16・10.200.0.0/16
- [ ] ADMIN から web1・svc1 の HTTP が届き、dev-vpc（10.146.1.10）には届かない
- [ ] DX の VIF の BGP が up、search-transit-gateway-routes で 192.168.1.0/24 の行き先が DX ゲートウェイ
- [ ] ADMIN で dig web1.minato.internal が 10.139.11.10、web1 で dig intranet.corp.minato.local が 192.168.1.80、dev1 では NXDOMAIN

<!--SEC 147-->
## お題 147 ACM・HTTPS・AWS WAF

お題 140 の ALB（HTTP:80 だけ）を、ACM の公開証明書で HTTPS にします。証明書は DNS 検証（Route 53 に CNAME）で発行し、www と頂点の両方の名前を入れます。HTTP は HTTPS にリダイレクトします。さらに AWS WAF の Web ACL を ALB に関連付け、マネージドルールで SQL インジェクション・XSS・既知の攻撃を止め、レート制限と IP のブロックリストを入れ、ログで何を止めたかを調べます。

### 機器と配線

機器：お題 140 の完成形（web-alb・web-tg・web-asg）、Route 53 のパブリックホストゾーン minato-shop.jp（www は ALB へのエイリアス）。インターネットに試験用の端末 ATTACKER（203.0.113.66）がいます。ADMIN に bind-utils と jq があります。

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
| リスナー | HTTPS:443 → web-tg、証明書 ACM、ELBSecurityPolicy-TLS13-1-2-2021-06。HTTP:80 → redirect HTTPS:443 HTTP_301 |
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

- DNS 検証は、ACM が出した CNAME が公開 DNS で見えるまで PENDING_VALIDATION。ACM は .internal・.local などの内部の名前には公開証明書を出さない
- 証明書に入っていない名前で開くとエラー（ALB の DNS 名そのものも入っていない）。www と頂点の両方を入れる
- 使用中の証明書は削除できない（ResourceInUseException）
- マネージドルールのグループは「OverrideAction」（None で中のルールのとおり、Count で数えるだけ）、自分のルールは「Action」
- update-web-acl は全体の置き換えで、直前に get-web-acl で取った LockToken が要る。古いトークンは WAFOptimisticLockException
- WAF のログの宛先のロググループ名は aws-waf-logs- で始める
- レート制限は IP ごとの数。NAT の内側の社員は 1 つの IP に見える

### 確認項目

- [ ] describe-certificate が ISSUED、発行者 Amazon
- [ ] ATTACKER の http:// が 301（Location: https://…）、https://www と https://minato-shop.jp がページを返し、証明書は CN=minato-shop.jp・SAN に両方・verify ok
- [ ] 通常は 200、XSS・User-Agent なし・Log4j は 403、SQLi は最初 200（カウント）、ブロックに変えたあと 403
- [ ] 110 回の連打で 100 回を超えた分が 403、ADMIN（別の IP）は 200
- [ ] aws-waf-logs-minato に BLOCK のログ、AWS/WAFV2 BlockedRequests にデータ
- [ ] blocklist に ATTACKER を入れると ATTACKER は 403、ADMIN は 200

<!--SEC 148-->
## お題 148 Amazon EFS と AWS Backup

Web サーバー 2 台（web1：1a、web2：1c）で同じファイルを使うために、EFS（NFS のマネージドサービス）を作ります。マウントは amazon-efs-utils の TLS で、再起動しても fstab で自動でマウントします。アプリ用にはアクセスポイントで決まったユーザーとディレクトリを使わせ、TLS なしのマウントはファイルシステムポリシーで拒否します。AWS Backup で毎日のバックアップを予定し、オンデマンドのバックアップから消したファイルを項目単位で戻します。

### 機器と配線

機器：お題 139 の完成形（minato-vpc、bastion・web1（1a）・web2（1c）（httpd、ロール web-role））。ADMIN に jq があります。

### 要件

1. efs-sg：NFS（2049）を web-sg からだけ
2. EFS minato-efs（暗号化・汎用・スループット Elastic・タグ Name=minato-efs・backup=daily）、マウントターゲットを private-a・private-c に（efs-sg）
3. web1・web2：amazon-efs-utils、/var/www/html/shared に TLS でマウント、fstab（_netdev,tls）にも書く。web1 で書いたファイルが web2 で見え、httpd でも出る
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
| マウント | ＜fs-ID＞:/ /var/www/html/shared efs _netdev,tls 0 0 |
| app-ap | PosixUser 1000:1000、RootDirectory /app（CreationInfo 1000:1000 0755）、タグ Name=app-ap |
| ポリシー | Deny（Principal *）elasticfilesystem:* 条件 Bool aws:SecureTransport false。ライフサイクル TransitionToIA AFTER_30_DAYS、TransitionToPrimaryStorageClass AFTER_1_ACCESS |
| minato-backup-role | 信頼 backup.amazonaws.com、AWSBackupServiceRolePolicyForBackup・AWSBackupServiceRolePolicyForRestores |
| minato-daily | ルール daily-2am-jst：minato-vault、cron(0 17 * * ? *)（UTC）、開始 60 分・完了 180 分、35 日で削除。選択 tag-daily：backup=daily |

### 進める順番

1. efs-sg → create-file-system → マウントターゲット 2 つ
2. web1：efs-utils → mkdir → mount -t efs -o tls → fstab → ファイルを書く。web2：fstab → mount -a → 読む
3. アクセスポイント → web1 でマウント（-o tls,accesspoint=…）
4. ファイルシステムポリシー → ライフサイクル → web2 で TLS なしのマウントが拒否されることを確かめる
5. ロール → ボールト → プラン → 選択 → start-backup-job → 復旧ポイント → start-restore-job

### つまずきやすい点

- EFS の名前（fs-….efs.ap-northeast-1.amazonaws.com）は、引いた AZ のマウントターゲットの IP を返す。その AZ にマウントターゲットがないとマウントできない
- マウントターゲットの SG で 2049 を許さないとタイムアウト。許可元は web-sg
- fstab の efs には _netdev を付ける（ネットワークより先にマウントしようとして止まらない）
- ファイルシステムの最上位は root:root 755。一般ユーザーに書かせるならアクセスポイントで
- アクセスポイントは TLS と一緒に使う（-o tls,accesspoint=…）
- AWS Backup の cron は UTC。2:00 JST は cron(0 17 * * ? *)。1 時間より短い間隔は作れない
- ロールの信頼ポリシーが backup.amazonaws.com でないと、ジョブは FAILED
- 項目単位の復元は、同じファイルシステムの aws-backup-restore_＜時刻＞ に戻る

### 確認項目

- [ ] web1 の df -h /var/www/html/shared が 127.0.0.1:/（TLS）・8.0E、web1 では 10.139.11.x、web2 では 10.139.12.x のマウントターゲット
- [ ] web1 で書いた hello.html が web2 と http://（web2）/shared/hello.html で見える
- [ ] 再起動しても自動でマウントされる
- [ ] アクセスポイント経由で root が書いたファイルの持ち主が 1000
- [ ] TLS なしの mount -t nfs4 が access denied by server、TLS のマウントは動いたまま
- [ ] ジョブが COMPLETED、EFS の復旧ポイント、aws-backup-restore_… に hello.html
- [ ] 復旧ポイントのあるボールトは削除できない

<!--SEC 149-->
## お題 149 AWS CloudFormation

インフラをテンプレート（YAML）で作り、同じ手順で何度でも作り直せるようにします。ADMIN の /root/cfn に 2 つのテンプレートがあります。network.yaml は VPC・パブリックサブネット 2 つ・IGW を作り、ID を「エクスポート」します。app.yaml はそれを読み込んで（ImportValue）、Web サーバー・SG・IAM ロール・ログ用バケットを作ります。スタックの作成・変更セットでの更新・手で変えた設定のドリフト検出・失敗したときのロールバック・正しい順番での削除を確かめます。

### 機器と配線

機器：INTERNET・R1・ADMIN だけ（AWS アカウントは空）。ADMIN の /root/cfn/network.yaml（パラメータ VpcCidr＝10.149.0.0/16・EnvName＝dev、出力 VpcId・PublicSubnets（2 つのサブネット ID をカンマでつないだもの）をエクスポート、Env は出力だけ）と /root/cfn/app.yaml（パラメータ NetworkStack・InstanceType・LatestAmiId、WebSg・ロール・インスタンスプロファイル・Web（ユーザーデータで httpd）・LogsBucket（DeletionPolicy: Retain）、出力 WebUrl・WebSgId）。

### 要件

1. validate-template で 2 つのテンプレートを確かめる（パラメータと、app に要る CAPABILITY_IAM）
2. スタック minato-network を作り、イベント・リソース・出力とエクスポートを見る
3. スタック minato-app（CAPABILITY_IAM）を作り、WebUrl に curl。エクスポートを読んでいるスタック（list-imports）を確かめる
4. 変更セット v2：InstanceType を t3.small に、SG に SSH（198.51.100.2/32）を足す。変更の内容（置き換えの有無）を見てから実行する
5. SG に手で 8080 を足し、ドリフト検出で DRIFTED を確かめ、戻して IN_SYNC
6. VpcCidr を間違えた（10.150.0.0/33）スタック minato-bad は ROLLBACK_COMPLETE。削除してからでないと同じ名前で作れない
7. minato-network に終了保護。エクスポートが使用中なら network は消せない。app → network の順に消す（ログ用バケットは残る）

### パラメータシート

| 項目 | 値 |
| --- | --- |
| minato-network | cfn/network.yaml、VpcCidr 10.149.0.0/16（既定）、EnvName dev。エクスポート minato-network-VpcId・minato-network-PublicSubnets（出力 Env はエクスポートなし） |
| minato-app | cfn/app.yaml、NetworkStack minato-network、InstanceType t3.micro → t3.small、--capabilities CAPABILITY_IAM |
| 変更セット | v2：cfn/app-v2.yaml（WebSg に tcp/22 198.51.100.2/32）、InstanceType t3.small |
| ドリフト | WebSg に手で tcp/8080 0.0.0.0/0 → DRIFTED → 削除 → IN_SYNC |
| 終了保護 | minato-network：有効 → 削除を試す → 無効 |
| 残るもの | LogsBucket（minato-app-logs-123456789012、DeletionPolicy: Retain） |

### 進める順番

1. cd /root → validate-template ×2
2. create-stack → describe-stacks（CREATE_IN_PROGRESS）→ wait stack-create-complete → イベント・リソース・出力
3. create-stack（CAPABILITY_IAM なしで失敗を確かめてから）→ wait → WebUrl → list-imports
4. app-v2.yaml を作る → create-change-set → wait → describe-change-set → execute-change-set → wait stack-update-complete
5. SG に手で足す → detect-stack-drift → describe-stack-resource-drifts → 戻して再検出
6. minato-bad → wait（失敗）→ CREATE_FAILED の理由 → delete-stack
7. 終了保護 → delete-stack（拒否）→ 解除 → network の削除（エクスポートが使用中で DELETE_FAILED）→ app → network

### つまずきやすい点

- IAM のリソースを含むテンプレートは --capabilities CAPABILITY_IAM（名前を付けるなら CAPABILITY_NAMED_IAM）を付けないと作れない
- 作成に失敗したスタックは ROLLBACK_COMPLETE になり、更新できない。削除してから作り直す
- 変更セットの Replacement が True のリソースは、作り直される（ID が変わる）。実行の前に見る
- スタックの外で（手で）変えた設定は、ドリフト検出で見つかる。次の更新で上書きされることがある
- 他のスタックがインポートしているエクスポートは消せない。消す順番は「使う側（app）→ 使われる側（network）」
- DeletionPolicy: Retain のリソースは、スタックを消しても残る（DELETE_SKIPPED）

### 確認項目

- [ ] minato-network が CREATE_COMPLETE、リソース 9 つ、出力 3 つ（VpcId・PublicSubnets は ExportName 付き、Env は development）、サブネットが !Cidr・!GetAZs のとおり
- [ ] minato-app は CAPABILITY_IAM なしだと InsufficientCapabilitiesException、付けると CREATE_COMPLETE、WebUrl に Web のページ
- [ ] 変更セットで Web と WebSg が Modify・置き換えなし、実行後に t3.small と 22 番
- [ ] 手で 8080 を足すと DRIFTED（WebSg が MODIFIED）、戻すと IN_SYNC
- [ ] minato-bad が ROLLBACK_COMPLETE（Vpc の CREATE_FAILED に理由）、同じ名前の create-stack は AlreadyExistsException
- [ ] 終了保護で削除が拒否、エクスポートの使用中で DELETE_FAILED、app → network の順で消え、minato-app-logs-123456789012 は残る
