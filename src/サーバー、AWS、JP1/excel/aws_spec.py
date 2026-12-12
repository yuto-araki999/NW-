# AWS 編：構築手順書とパラメータシートの中身
ENV = "AWS 演習サンドボックス（アカウント 123456789012・東京リージョン ap-northeast-1）"
P_COLS = ["ID", "分類", "対象", "設定項目", "設定値", "設定する画面（コンソールの場所）", "画面の項目名", "説明・決め方", "手順書"]
P_W = [12, 14, 16, 24, 32, 36, 30, 40, 12]
UD = '#!/bin/bash\ndnf install -y httpd\necho "<h1>Hello from $(hostname)</h1>" > /var/www/html/index.html\nsystemctl enable --now httpd'

def pr(i, cat, tgt, key, val, where, label, desc):
    return [i, cat, tgt, key, val, where, label, desc, ""]

def psheet(name, desc, rows):
    return {"name": name, "desc": desc, "cols": P_COLS, "widths": P_W, "value_cols": (5,), "center": (1, 9), "rows": rows}

COM = psheet("共通", "アカウント全体で使う値と、名前の付け方。", [
    pr("PS-COM-01", "アカウント", "－", "AWS アカウント ID", "123456789012", "右上のアカウント名", "－", "演習環境の値。本番は自社のアカウント"),
    pr("PS-COM-02", "リージョン", "－", "リージョン", "ap-northeast-1（アジアパシフィック（東京））", "右上のリージョン", "－", "すべてのリソースをこのリージョンに作る（CloudFront・IAM などはグローバル）"),
    pr("PS-COM-03", "リージョン", "－", "使うアベイラビリティーゾーン", "ap-northeast-1a・ap-northeast-1c", "サブネットの作成", "アベイラビリティーゾーン", "2 つの AZ に分けて、片方が止まっても動き続けるようにする"),
    pr("PS-COM-04", "命名", "－", "名前の付け方", "prod-<役割>-<AZ の末尾>（例：prod-app-1a）", "各リソースの「名前」「名前タグ」", "名前", "環境（prod）・役割・AZ が名前でわかるようにする"),
    pr("PS-COM-05", "通知", "－", "通知先のメールアドレス", "ops@example.com", "Budgets・SNS", "通知先メール／メールアドレス", "運用担当のメーリングリストにする"),
    pr("PS-COM-06", "パスワード", "－", "演習用のパスワード", "Passw0rd#2026", "IAM ユーザー", "コンソールのパスワード", "演習環境の値。本番ではここに書かず、パスワード管理の仕組みで管理する"),
])

IAM = psheet("アカウント・IAM", "ルートユーザーの保護、予算、作業用の管理者、EC2 のロール、操作ログと脅威検出。", [
    "ルートユーザーと予算",
    pr("PS-IAM-01", "ルート", "ルートユーザー", "MFA", "仮想 MFA デバイスを割り当てる", "コンソールホーム →「セキュリティ認証情報（ルートユーザー）」", "MFA コード 1／MFA コード 2", "本物：右上のアカウント名 → セキュリティ認証情報 → MFA デバイスの割り当て"),
    pr("PS-IAM-02", "ルート", "ルートユーザー", "アクセスキー", "なし（残っていれば削除）", "同上「アクセスキー」", "削除", "ルートのアクセスキーは作らないのが原則"),
    pr("PS-IAM-03", "予算", "アカウント", "予算名", "monthly-budget", "請求とコスト管理 →「AWS Budgets」", "予算名", ""),
    pr("PS-IAM-04", "予算", "アカウント", "月の予算額", "30（USD）", "同上", "月の予算額（USD）", "演習で使う上限の目安"),
    pr("PS-IAM-05", "予算", "アカウント", "通知するしきい値", "80（%）", "同上", "通知するしきい値（%）", "予算の 80% で通知"),
    pr("PS-IAM-06", "予算", "アカウント", "通知先", "ops@example.com", "同上", "通知先メール", "PS-COM-05"),
    "作業用の管理者",
    pr("PS-IAM-07", "IAM", "グループ", "グループ名と許可ポリシー", "Admins ／ AdministratorAccess", "IAM →「ユーザーグループ」→「グループを作成」", "グループ名／許可ポリシーを付ける", "権限はユーザーに直接付けず、グループに付ける"),
    pr("PS-IAM-08", "IAM", "ユーザー", "ユーザー名", "admin01", "IAM →「ユーザー」→「ユーザーを作成」", "ユーザー名", "日常の作業はこのユーザーで行う"),
    pr("PS-IAM-09", "IAM", "ユーザー", "コンソールへのアクセス", "提供する（パスワード Passw0rd#2026）", "同上", "AWS マネジメントコンソールへのアクセスを提供する／コンソールのパスワード（8 文字以上）", ""),
    pr("PS-IAM-10", "IAM", "ユーザー", "所属グループ", "Admins", "同上", "グループに追加", ""),
    pr("PS-IAM-11", "IAM", "ユーザー", "admin01 の MFA", "割り当てる", "IAM →「ユーザー」→ admin01", "MFA を割り当て", ""),
    "EC2 に付けるロール",
    pr("PS-IAM-12", "IAM", "ロール", "ロール名", "ec2-web-role", "IAM →「ロール」→「ロールを作成」", "ロール名", ""),
    pr("PS-IAM-13", "IAM", "ロール", "信頼されたエンティティ", "AWS のサービス：EC2", "同上", "信頼されたエンティティ（誰がこのロールを使うか）", "EC2 インスタンスがこのロールを引き受ける"),
    pr("PS-IAM-14", "IAM", "ロール", "許可ポリシー", "AmazonSSMManagedInstanceCore", "同上", "許可ポリシー", "Session Manager で入るために必要"),
    pr("PS-IAM-15", "IAM", "ロール", "追加の許可ポリシー（D）", "AmazonS3FullAccess", "IAM →「ロール」→ ec2-web-role のポリシー一覧", "（チェックを入れる）", "本番ではそのバケットだけを許可するポリシーを自分で書く"),
    "操作ログと脅威検出",
    pr("PS-IAM-16", "ログ", "CloudTrail", "証跡名", "org-trail", "CloudTrail・GuardDuty →「CloudTrail：証跡」", "証跡名", "保存用の S3 バケットは自動で作られる"),
    pr("PS-IAM-17", "ログ", "CloudTrail", "適用範囲・検証", "すべてのリージョンに適用：オン ／ ログファイルの検証：オン", "同上", "すべてのリージョンに適用／ログファイルの検証を有効にする", "改ざんされていないことを後から確かめられる"),
    pr("PS-IAM-18", "脅威検出", "GuardDuty", "GuardDuty", "有効", "同上「GuardDuty」", "GuardDuty を有効にする", ""),
])

VPC = psheet("VPC", "VPC 本体・インターネットゲートウェイ・Elastic IP・NAT ゲートウェイ。", [
    pr("PS-VPC-01", "VPC", "prod-vpc", "名前タグ", "prod-vpc", "VPC →「VPC を作成」", "名前タグ", ""),
    pr("PS-VPC-02", "VPC", "prod-vpc", "IPv4 CIDR ブロック", "10.0.0.0/16", "同上", "IPv4 CIDR ブロック", "社内やほかの VPC と重ならない範囲にする（重なると後でつなげない）"),
    pr("PS-VPC-03", "VPC", "prod-vpc", "DNS ホスト名", "有効", "同上", "DNS ホスト名を有効化", "本物：作成後に「アクション → VPC の設定を編集」で有効にする"),
    pr("PS-VPC-04", "IGW", "prod-igw", "名前", "prod-igw", "VPC →「インターネットゲートウェイを作成」", "名前", ""),
    pr("PS-VPC-05", "IGW", "prod-igw", "アタッチする VPC", "prod-vpc", "prod-igw の「VPC にアタッチ…」", "アタッチする VPC", "作っただけではどの VPC にもつながっていない"),
    pr("PS-VPC-06", "EIP", "NAT 用", "Elastic IP", "1 つ割り当てる（NAT ゲートウェイに付ける）", "VPC →「Elastic IP を割り当て」", "－", "使っていない Elastic IP にも料金がかかる"),
    pr("PS-VPC-07", "NAT", "prod-nat-1a", "名前", "prod-nat-1a", "VPC →「NAT ゲートウェイを作成」", "名前", ""),
    pr("PS-VPC-08", "NAT", "prod-nat-1a", "可用性モード", "ゾーン（1 つの AZ に置く・従来の方式）", "同上", "可用性モード", "本番で AZ 障害に備えるなら AZ ごとに 1 つ置くか、リージョナルにする"),
    pr("PS-VPC-09", "NAT", "prod-nat-1a", "サブネット", "prod-public-1a", "同上", "サブネット（パブリックを選ぶ）", "NAT はパブリックサブネットに置く"),
    pr("PS-VPC-10", "NAT", "prod-nat-1a", "Elastic IP", "PS-VPC-06 で割り当てたもの", "同上", "Elastic IP", "外から見えるアドレスはこの IP になる"),
])

SUBNETS = {
    "name": "サブネット", "desc": "2 つの AZ × 3 層（パブリック・アプリ・DB）の 6 つ。どのルートテーブルに関連付けるかで、インターネットとのつながり方が決まります。",
    "cols": ["ID", "サブネット名", "IPv4 CIDR", "アベイラビリティーゾーン", "層", "関連付けるルートテーブル", "インターネットへの出口", "置くもの", "手順書"],
    "widths": [12, 18, 14, 20, 12, 18, 22, 34, 12], "value_cols": (2, 3, 4), "center": (1, 5, 9), "code": (3,),
    "rows": [
        ["PS-SN-01", "prod-public-1a", "10.0.1.0/24", "ap-northeast-1a", "パブリック", "prod-public-rt", "インターネットゲートウェイ", "ALB・NAT ゲートウェイ", ""],
        ["PS-SN-02", "prod-public-1c", "10.0.2.0/24", "ap-northeast-1c", "パブリック", "prod-public-rt", "インターネットゲートウェイ", "ALB", ""],
        ["PS-SN-03", "prod-app-1a", "10.0.11.0/24", "ap-northeast-1a", "アプリ", "prod-app-rt", "NAT ゲートウェイ（出るだけ）", "EC2（web-1a・web-asg）", ""],
        ["PS-SN-04", "prod-app-1c", "10.0.12.0/24", "ap-northeast-1c", "アプリ", "prod-app-rt", "NAT ゲートウェイ（出るだけ）", "EC2（web-asg）", ""],
        ["PS-SN-05", "prod-db-1a", "10.0.21.0/24", "ap-northeast-1a", "DB", "prod-db-rt", "なし", "RDS（プライマリ／スタンバイ）", ""],
        ["PS-SN-06", "prod-db-1c", "10.0.22.0/24", "ap-northeast-1c", "DB", "prod-db-rt", "なし", "RDS（プライマリ／スタンバイ）", ""],
    ],
}

RT = {
    "name": "ルートテーブル", "desc": "ルートテーブルごとのルートと関連付け。10.0.0.0/16 → local は自動で入ります。",
    "cols": ["ID", "ルートテーブル", "送信先", "ターゲット", "関連付けるサブネット", "説明", "手順書"],
    "widths": [12, 18, 16, 20, 30, 44, 12], "value_cols": (3, 4, 5), "center": (1, 7), "code": (3,),
    "rows": [
        ["PS-RT-01", "prod-public-rt", "0.0.0.0/0", "prod-igw", "prod-public-1a、prod-public-1c", "インターネットと直接やり取りする", ""],
        ["PS-RT-02", "prod-app-rt", "0.0.0.0/0", "prod-nat-1a", "prod-app-1a、prod-app-1c", "外へ出るだけ（外から直接は入れない）。dnf やパッチの取得に使う", ""],
        ["PS-RT-03", "prod-db-rt", "（追加しない）", "－", "prod-db-1a、prod-db-1c", "インターネットへの経路を持たない", ""],
        ["PS-RT-04", "（3 つとも）", "10.0.0.0/16", "local", "－", "VPC の中どうしの通信。自動で入り、消せない", "－"],
    ],
}

SG = {
    "name": "セキュリティグループ", "desc": "3 層（ALB → Web → DB）を、前の層のセキュリティグループからだけ受け付けるようにつなぎます。アウトバウンドは既定（すべて許可）のまま。",
    "cols": ["ID", "セキュリティグループ名", "説明", "VPC", "方向", "タイプ", "ポート", "ソースの種類", "ソース", "理由", "手順書"],
    "widths": [12, 16, 14, 11, 9, 14, 8, 16, 16, 36, 12], "value_cols": (2, 6, 7, 9), "center": (1, 5, 7, 11),
    "rows": [
        ["PS-SG-01", "alb-sg", "ALB", "prod-vpc", "インバウンド", "HTTP", "80", "CIDR（IP アドレス）", "0.0.0.0/0", "インターネットのだれからでも受け付ける", ""],
        ["PS-SG-02", "web-sg", "Web servers", "prod-vpc", "インバウンド", "HTTP", "80", "セキュリティグループ", "alb-sg", "ALB からだけ受け付ける。22（SSH）は開けない（Session Manager を使う）", ""],
        ["PS-SG-03", "db-sg", "RDS", "prod-vpc", "インバウンド", "MYSQL/Aurora", "3306", "セキュリティグループ", "web-sg", "Web サーバーからだけ受け付ける", ""],
        ["PS-SG-04", "（3 つとも）", "－", "prod-vpc", "アウトバウンド", "すべてのトラフィック", "すべて", "CIDR", "0.0.0.0/0", "既定のまま", "－"],
    ],
}

EC2 = psheet("EC2・ALB・ASG", "Web サーバー（EC2）・ロードバランサー（ALB）・Auto Scaling。", [
    "EC2 インスタンス web-1a",
    pr("PS-EC2-01", "EC2", "web-1a", "名前", "web-1a", "EC2 →「インスタンスを起動」", "名前", ""),
    pr("PS-EC2-02", "EC2", "web-1a", "AMI", "Amazon Linux 2023 AMI（x86_64）", "同上", "AMI（OS イメージ）", ""),
    pr("PS-EC2-03", "EC2", "web-1a", "インスタンスタイプ", "t3.micro", "同上", "インスタンスタイプ", ""),
    pr("PS-EC2-04", "EC2", "web-1a", "キーペア", "キーペアなしで続行（Session Manager を使う）", "同上", "キーペア（SSH 用）", "鍵を配らずに済む"),
    pr("PS-EC2-05", "EC2", "web-1a", "VPC ／ サブネット", "prod-vpc ／ prod-app-1a", "同上「ネットワーク設定」", "VPC／サブネット", "VPC を変えないとデフォルト VPC に置かれる"),
    pr("PS-EC2-06", "EC2", "web-1a", "パブリック IP の自動割り当て", "無効化", "同上", "パブリック IP の自動割り当て", "プライベートに置く"),
    pr("PS-EC2-07", "EC2", "web-1a", "セキュリティグループ", "web-sg", "同上", "セキュリティグループ", ""),
    pr("PS-EC2-08", "EC2", "web-1a", "ルートボリューム", "8 GiB（gp3）・暗号化する", "同上「ストレージ」", "ルートボリューム（GiB・gp3）／EBS ボリュームを暗号化", ""),
    pr("PS-EC2-09", "EC2", "web-1a", "IAM インスタンスプロファイル", "ec2-web-role", "同上「高度な詳細」", "IAM インスタンスプロファイル（ロール）", "PS-IAM-12"),
    pr("PS-EC2-10", "EC2", "web-1a", "ユーザーデータ", UD, "同上「高度な詳細」", "ユーザーデータ（初回起動時に root で実行）", "初回起動時に httpd を入れて起動する"),
    "ターゲットグループと ALB",
    pr("PS-ELB-01", "ELB", "web-tg", "ターゲットグループ名", "web-tg", "ロードバランサー →「ターゲットグループを作成」", "ターゲットグループ名", ""),
    pr("PS-ELB-02", "ELB", "web-tg", "VPC ／ プロトコル・ポート", "prod-vpc ／ HTTP 80", "同上", "VPC／プロトコル HTTP・ポート", ""),
    pr("PS-ELB-03", "ELB", "web-tg", "ヘルスチェックのパス", "/", "同上", "ヘルスチェックのパス", "200 が返ると healthy"),
    pr("PS-ELB-04", "ELB", "web-tg", "登録するターゲット", "web-1a（のちに web-asg が自動で登録）", "web-tg →「ターゲットを登録」", "－", ""),
    pr("PS-ELB-05", "ELB", "web-alb", "ロードバランサー名", "web-alb", "ロードバランサー →「Application Load Balancer を作成」", "ロードバランサー名", ""),
    pr("PS-ELB-06", "ELB", "web-alb", "スキーム ／ VPC", "インターネット向け ／ prod-vpc", "同上", "スキーム／VPC", ""),
    pr("PS-ELB-07", "ELB", "web-alb", "マッピング", "prod-public-1a・prod-public-1c", "同上", "マッピング（AZ ごとに 1 つのサブネット）", "ALB には 2 つ以上の AZ が必要"),
    pr("PS-ELB-08", "ELB", "web-alb", "セキュリティグループ", "alb-sg", "同上", "セキュリティグループ", ""),
    pr("PS-ELB-09", "ELB", "web-alb", "リスナー", "HTTP:80 → web-tg", "同上", "リスナー HTTP:80 の転送先", "本番では HTTPS:443（ACM の証明書）を付ける"),
    "起動テンプレートと Auto Scaling",
    pr("PS-ASG-01", "ASG", "web-lt", "起動テンプレート", "web-lt（PS-EC2-02〜10 と同じ。サブネットは書かない）", "EC2 →「起動テンプレートを作成」", "テンプレート名", "「「インスタンスを起動」の入力内容をコピー」で写せる"),
    pr("PS-ASG-02", "ASG", "web-asg", "グループ名 ／ 起動テンプレート", "web-asg ／ web-lt", "Auto Scaling →「Auto Scaling グループを作成」", "グループ名／起動テンプレート", ""),
    pr("PS-ASG-03", "ASG", "web-asg", "サブネット", "prod-app-1a・prod-app-1c", "同上", "サブネット（複数の AZ を選ぶ）", ""),
    pr("PS-ASG-04", "ASG", "web-asg", "台数", "最小 2 ／ 希望 2 ／ 最大 4", "同上", "最小／希望／最大", ""),
    pr("PS-ASG-05", "ASG", "web-asg", "ターゲットグループ ／ ヘルスチェック", "web-tg ／ EC2 と ELB（推奨）", "同上", "ロードバランサーのターゲットグループ／ヘルスチェックの種類", "ELB のヘルスチェックで異常なら作り直す"),
    pr("PS-ASG-06", "ASG", "web-asg", "スケーリングポリシー", "ターゲット追跡：平均 CPU 50%", "同上", "スケーリングポリシー", "任意"),
])

RDS = psheet("RDS", "RDS for MySQL（マルチ AZ）と、アプリ用のテーブル。", [
    pr("PS-RDS-01", "RDS", "prod-db-subnets", "DB サブネットグループ", "prod-db-subnets（prod-vpc・prod-db-1a・prod-db-1c）", "RDS →「サブネットグループ」→「DB サブネットグループを作成」", "名前／VPC／サブネット", "2 つ以上の AZ が必要"),
    pr("PS-RDS-02", "RDS", "shop-db", "テンプレート ／ エンジン", "本番稼働用（マルチ AZ） ／ MySQL 8.4", "RDS →「データベースの作成」", "テンプレート／エンジン", "8.0 は 2026 年 7 月で標準サポート終了"),
    pr("PS-RDS-03", "RDS", "shop-db", "DB インスタンス識別子", "shop-db", "同上", "DB インスタンス識別子", "エンドポイント名の先頭になる"),
    pr("PS-RDS-04", "RDS", "shop-db", "マスターユーザー名 ／ パスワード", "admin ／ DbAdmin#2026", "同上", "マスターユーザー名／マスターパスワード（8 文字以上）", "Secrets Manager で管理するのが推奨（チェックすると自動生成）"),
    pr("PS-RDS-05", "RDS", "shop-db", "インスタンスクラス", "db.t4g.micro", "同上", "インスタンスクラス", ""),
    pr("PS-RDS-06", "RDS", "shop-db", "ストレージ", "20 GiB（gp3）", "同上", "ストレージ（GiB・gp3）", ""),
    pr("PS-RDS-07", "RDS", "shop-db", "DB サブネットグループ", "prod-db-subnets", "同上", "DB サブネットグループ", ""),
    pr("PS-RDS-08", "RDS", "shop-db", "パブリックアクセス", "なし", "同上", "パブリックアクセス", ""),
    pr("PS-RDS-09", "RDS", "shop-db", "マルチ AZ", "有効", "同上", "マルチ AZ DB インスタンス（別の AZ にスタンバイを置く）", "障害時は自動で切り替わる（エンドポイント名は同じ）"),
    pr("PS-RDS-10", "RDS", "shop-db", "VPC セキュリティグループ", "db-sg（default は外す）", "同上", "VPC セキュリティグループ", ""),
    pr("PS-RDS-11", "RDS", "shop-db", "最初のデータベース名", "shop", "同上", "最初のデータベース名", ""),
    pr("PS-RDS-12", "RDS", "shop-db", "自動バックアップの保持期間", "7（日）", "同上", "自動バックアップの保持期間（日）", ""),
    pr("PS-RDS-13", "RDS", "shop-db", "削除保護", "有効（任意）", "同上", "削除保護を有効にする", "片付けのときはオフにしてから削除"),
    pr("PS-RDS-14", "DB", "shop", "テーブル items", "id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50), price INT", "web-1a から mysql で作成", "－", ""),
    pr("PS-RDS-15", "DB", "shop", "初期データ", "('keyboard', 4800), ('mouse', 2200)", "同上", "－", ""),
])

S3 = psheet("S3・CloudFront", "バックアップ用のバケット、静的サイトのバケットと CloudFront。", [
    "バックアップ用バケット",
    pr("PS-S3-01", "S3", "バックアップ用", "バケット名", "acme-study-<日付や英数字>（例：acme-study-20261129）", "S3 →「バケットを作成」", "バケット名（全世界で一意）", "世界中で一意。短い名前は使われている"),
    pr("PS-S3-02", "S3", "バックアップ用", "ブロックパブリックアクセス", "4 つともオン（既定のまま）", "バケット →「アクセス許可」", "ブロックパブリックアクセス（バケット設定）", ""),
    pr("PS-S3-03", "S3", "バックアップ用", "バージョニング", "有効", "バケット →「プロパティ」", "バージョニング：有効にする", "誤って消しても前の版に戻せる"),
    pr("PS-S3-04", "S3", "バックアップ用", "ライフサイクルルール", "old-versions：Glacier へ 90 日 ／ 古いバージョンを 30 日で削除", "バケット →「管理：ライフサイクルルール」", "ルール名／Glacier へ移す日数／古いバージョンを消す日数", ""),
    pr("PS-S3-05", "S3", "バックアップ用", "EC2 から置くファイル", "s3://<バケット名>/backup/test.txt", "web-1a で aws s3 cp", "－", ""),
    "静的サイト",
    pr("PS-S3-06", "S3", "サイト用", "バケット名", "acme-site-<日付や英数字>", "S3 →「バケットを作成」", "バケット名（全世界で一意）", "非公開のまま使う"),
    pr("PS-S3-07", "S3", "サイト用", "置くファイル", "index.html", "バケット →「オブジェクト」", "index.html をアップロード", ""),
    pr("PS-CF-01", "CloudFront", "ディストリビューション", "オリジン", "acme-site-<…>（サイト用バケット）", "CloudFront →「ディストリビューションを作成」", "オリジン（S3 バケット）", ""),
    pr("PS-CF-02", "CloudFront", "ディストリビューション", "オリジンアクセスコントロール", "使う", "同上", "オリジンアクセスコントロール（OAC）を使う", "S3 を公開せず、CloudFront だけが読める"),
    pr("PS-CF-03", "CloudFront", "ディストリビューション", "デフォルトルートオブジェクト", "index.html", "同上", "デフォルトルートオブジェクト", ""),
    pr("PS-CF-04", "CloudFront", "ディストリビューション", "AWS WAF", "使わない（演習）", "同上", "AWS WAF でセキュリティ保護を有効にする", "本番では検討する（別料金）"),
    pr("PS-CF-05", "S3", "サイト用", "バケットポリシー", "CloudFront が表示したポリシー（OAC からの読み取りを許可）", "サイト用バケット →「アクセス許可」→「バケットポリシー」", "コピーしたポリシーを貼り付け／変更の保存", "手で書かずにコピーして貼る"),
])

OPSS = psheet("監視・バックアップ・IaC", "CloudWatch アラームと SNS、AWS Backup、CloudFormation。", [
    pr("PS-MON-01", "SNS", "ops-alerts", "トピック", "ops-alerts（スタンダード）", "SNS →「トピックの作成」", "名前（スタンダード）", ""),
    pr("PS-MON-02", "SNS", "ops-alerts", "サブスクリプション", "メール ops@example.com（確認済みにする）", "ops-alerts →「サブスクリプションの作成」", "メールアドレス", "届いたメールのリンクを押すまで有効にならない"),
    pr("PS-MON-03", "CloudWatch", "web-asg-cpu-high", "アラーム名", "web-asg-cpu-high", "CloudWatch →「アラームの作成」", "アラーム名", ""),
    pr("PS-MON-04", "CloudWatch", "web-asg-cpu-high", "メトリクス ／ 対象", "CPUUtilization ／ web-asg", "同上", "メトリクス／対象", ""),
    pr("PS-MON-05", "CloudWatch", "web-asg-cpu-high", "条件", "80 より大きい が 2 回連続（5 分ごと）", "同上", "しきい値（より大きい）／何回連続で超えたら（5 分ごと）", ""),
    pr("PS-MON-06", "CloudWatch", "web-asg-cpu-high", "通知先", "ops-alerts", "同上", "通知先の SNS トピック", ""),
    pr("PS-BK-01", "Backup", "daily-backup", "プラン名 ／ 頻度", "daily-backup ／ 毎日 05:00（UTC）", "AWS Backup →「バックアッププランを作成」", "プラン名／頻度", "05:00 UTC は日本時間 14:00"),
    pr("PS-BK-02", "Backup", "daily-backup", "保持期間", "35（日）", "同上", "保持期間（日）", ""),
    pr("PS-BK-03", "Backup", "daily-backup", "割り当て", "shop-db と web 系の EC2（またはタグ Backup=daily）", "同上", "リソースを選んで割り当て／タグで割り当て", ""),
    pr("PS-CFN-01", "CloudFormation", "IaC ジェネレーター", "テンプレートの元", "prod-vpc", "CloudFormation →「IaC ジェネレーター」", "prod-vpc のテンプレートを生成", "いまある構成から YAML を作る"),
    pr("PS-CFN-02", "CloudFormation", "stg-network", "スタック名", "stg-network", "CloudFormation →「スタックの作成」", "スタック名", "検証環境用のネットワーク"),
    pr("PS-CFN-03", "CloudFormation", "stg-network", "パラメータ", "EnvName=stg ／ VpcCidr=10.1.0.0/16", "同上", "パラメータ EnvName／パラメータ VpcCidr", "本番（10.0.0.0/16）と重ならない範囲"),
])

PARAM_SPEC = {
    "title": "AWS編 パラメータシート", "subtitle": "AWS 演習環境の設定値の一覧。構築手順書の「パラメータ参照」列の ID と対応しています。", "env": ENV,
    "howto": "1. 「共通」「サブネット」「ルートテーブル」「セキュリティグループ」で全体の形を確認する。\n2. 環境に合わせて黄色の列を書き換える（演習環境ではそのまま）。\n3. 構築手順書の「パラメータ参照」列の ID で、この表の値を引く。",
    "related": "AWS編_構築手順書.xlsx／AWS①〜④の解説資料／AWS 演習サンドボックス", "idex": "PS-SG-02",
    "sheets": [COM, IAM, VPC, SUBNETS, RT, SG, EC2, RDS, S3, OPSS],
}

# ================= 構築手順書 =================
def S(item, host, kind, op, where="", key="", val="", ref="", check="", expect="", note="", user="admin01", valcode=False):
    return dict(item=item, host=host, kind=kind, op=op, where=where, key=key, val=val, ref=ref, check=check, expect=expect, note=note, user=user, valcode=valcode)

CON = "コンソール"
W1 = "web-1a\n（SSM）"

A = {
    "id": "A", "sheet": "01_A_アカウント", "name": "アカウントの初期設定（ルート保護・予算・管理者・ログ）",
    "summary": "最初にルートユーザーを守り、使いすぎに気づける予算を付けます。日常の作業に使う IAM ユーザーを作って切り替え、操作ログ（CloudTrail）と脅威検出（GuardDuty）を有効にします。",
    "missions": "A-1〜A-3", "hosts": "マネジメントコンソール", "pre": "AWS アカウントがあり、ルートユーザーでサインインできる。",
    "after": "admin01（MFA 付き）で作業でき、操作が CloudTrail に記録される。", "rollback": "予算・証跡は削除できる。ルートの MFA は外さない。",
    "steps": [
        "ルートユーザーの保護",
        S("サインインしているユーザーを確認", CON, "確認", "コンソールホーム →「サインイン」カード", ref="PS-COM-01〜02", check="表示", expect="「ルートユーザー」でサインインしている", user="ルートユーザー"),
        S("ルートユーザーに MFA を付ける", CON, "画面", "コンソールホーム →「セキュリティ認証情報（ルートユーザー）」→「多要素認証（MFA）」→ 認証アプリの連続した 2 つのコードを入力 →「MFA を割り当てる」", where="セキュリティ認証情報（ルートユーザー）", key="MFA コード 1\nMFA コード 2", val="（認証アプリに表示された 6 桁 × 2）", ref="PS-IAM-01", check="同じカード", expect="「仮想 MFA デバイスを割り当て済み」", note="本物：右上のアカウント名 → セキュリティ認証情報 → MFA デバイスの割り当て → 認証アプリで QR コードを読む", user="ルートユーザー"),
        S("ルートユーザーのアクセスキーを削除", CON, "画面", "同じ画面の「アクセスキー」→ 残っているキーの「削除」", where="セキュリティ認証情報（ルートユーザー）", key="アクセスキー", val="なし", ref="PS-IAM-02", check="同じカード", expect="「アクセスキーはありません」", note="漏れるとアカウントの全権を渡すのと同じ", user="ルートユーザー"),
        S("予算アラートを作る", CON, "画面", "サービス「請求とコスト管理」→「AWS Budgets」→ 入力 →「予算を作成」", where="AWS Budgets", key="予算名\n月の予算額（USD）\n通知するしきい値（%）\n通知先メール", val="monthly-budget\n30\n80\nops@example.com", ref="PS-IAM-03〜06\nPS-COM-05", check="予算の一覧", expect="monthly-budget が表示される", user="ルートユーザー"),
        "作業用の管理者（IAM）",
        S("管理者グループを作る", CON, "画面", "サービス「IAM」→「ユーザーグループ」→「グループを作成」を開く → 入力 →「グループを作成」", where="IAM：グループを作成", key="グループ名\n許可ポリシーを付ける", val="Admins\nAdministratorAccess", ref="PS-IAM-07", check="グループの一覧", expect="Admins（AdministratorAccess）", user="ルートユーザー"),
        S("管理者ユーザーを作る", CON, "画面", "IAM →「ユーザー」→「ユーザーを作成」を開く → 入力 →「ユーザーを作成」", where="IAM：ユーザーを作成", key="ユーザー名\nAWS マネジメントコンソールへのアクセスを提供する\nコンソールのパスワード\nグループに追加", val="admin01\nチェックする\nPassw0rd#2026\nAdmins", ref="PS-IAM-08〜10\nPS-COM-06", check="ユーザーの一覧", expect="admin01・グループ Admins・コンソール あり", user="ルートユーザー"),
        S("admin01 に MFA を付ける", CON, "画面", "IAM →「ユーザー」→ admin01 の「MFA を割り当て」→ コードを入力", key="MFA", val="割り当てる", ref="PS-IAM-11", check="ユーザーの一覧", expect="admin01 の MFA が有効", user="ルートユーザー"),
        S("admin01 でサインインし直す", CON, "画面", "コンソールホーム →「サインイン」カード → 入力 →「サインアウトして、このユーザーでサインイン」", where="サインイン", key="サインインするユーザー\nパスワード\nMFA コード（6 桁）", val="IAM ユーザー admin01\nPS-IAM-09 のパスワード\n（認証アプリの 6 桁）", ref="PS-IAM-08〜11", check="右上の表示", expect="admin01 @ 123456789012", note="以降の作業はすべて admin01 で行う", user="admin01"),
        "操作ログと脅威検出",
        S("CloudTrail の証跡を作る", CON, "画面", "サービス「CloudTrail・GuardDuty」→「CloudTrail：証跡」→ 入力 →「証跡を作成」", where="CloudTrail：証跡", key="証跡名\nすべてのリージョンに適用\nログファイルの検証を有効にする", val="org-trail\nチェックする\nチェックする", ref="PS-IAM-16〜17", check="証跡の一覧", expect="org-trail・全リージョン・ログファイルの検証あり", note="保存用の S3 バケットも自動で作られる"),
        S("GuardDuty を有効にする", CON, "画面", "同じ画面の「GuardDuty」→「GuardDuty を有効にする」", key="GuardDuty", val="有効", ref="PS-IAM-18", check="表示", expect="「有効」", note="「サンプルの検出結果を生成」で、検出結果の見え方を確認できる"),
        S("操作の記録を確認", CON, "確認", "「CloudTrail：イベント履歴（直近 90 日）」", check="一覧", expect="CreateGroup・CreateUser・CreateTrail などが admin01／ルートの名前で並ぶ"),
    ],
}

N = {
    "id": "N", "sheet": "02_N_ネットワーク", "name": "ネットワーク（VPC・サブネット・ルート・セキュリティグループ）",
    "summary": "本番用の VPC を作り、2 つの AZ に 3 層のサブネットを置きます。パブリックはインターネットゲートウェイ、アプリは NAT ゲートウェイを通して外へ出し、DB は外へ出しません。最後にセキュリティグループで 3 層をつなぎます。",
    "missions": "N-1〜N-5", "hosts": "マネジメントコンソール（VPC）", "pre": "01_A が完了し、admin01 でサインインしている。", "dep": "A",
    "after": "prod-vpc に 6 つのサブネット・3 つのルートテーブル・3 つのセキュリティグループがある。", "rollback": "作った順の逆に削除（NAT → EIP 解放 → RT → IGW デタッチ・削除 → サブネット → VPC）。",
    "steps": [
        "VPC とサブネット",
        S("VPC を作る", CON, "画面", "サービス「VPC」→「VPC を作成」を開く → 入力 →「VPC を作成」", where="VPC を作成", key="名前タグ\nIPv4 CIDR ブロック\nDNS ホスト名を有効化", val="prod-vpc\n10.0.0.0/16\nチェックする", ref="PS-VPC-01〜03\nPS-COM-04", check="VPC の一覧", expect="prod-vpc・10.0.0.0/16", note="本物：「VPC のみ」を選ぶ。DNS ホスト名は作成後に「アクション → VPC の設定を編集」で有効にする"),
    ] + [
        S(f"サブネット {n} を作る", CON, "画面", "VPC →「サブネットを作成」を開く → 入力 →「サブネットを作成」", where="サブネットを作成", key="VPC\nサブネット名\nアベイラビリティーゾーン\nIPv4 サブネット CIDR ブロック", val=f"prod-vpc\n{n}\n{az}\n{c}", ref=f"PS-SN-{i:02d}" + ("\nPS-COM-03" if i == 1 else ""), check="サブネットの一覧", expect=f"{n}・{c}・{az}", note=("同じ画面で 6 つ続けて作る" if i == 1 else ""))
        for i, (n, c, az) in enumerate([("prod-public-1a", "10.0.1.0/24", "ap-northeast-1a"), ("prod-public-1c", "10.0.2.0/24", "ap-northeast-1c"), ("prod-app-1a", "10.0.11.0/24", "ap-northeast-1a"), ("prod-app-1c", "10.0.12.0/24", "ap-northeast-1c"), ("prod-db-1a", "10.0.21.0/24", "ap-northeast-1a"), ("prod-db-1c", "10.0.22.0/24", "ap-northeast-1c")], start=1)
    ] + [
        "パブリック（インターネットゲートウェイ）",
        S("インターネットゲートウェイを作る", CON, "画面", "VPC →「インターネットゲートウェイを作成」→ 名前を入力 →「作成」", key="名前", val="prod-igw", ref="PS-VPC-04", check="一覧", expect="prod-igw・状態 detached"),
        S("VPC にアタッチする", CON, "画面", "prod-igw の「VPC にアタッチ…」→ アタッチする VPC を選ぶ", key="アタッチする VPC", val="prod-vpc", ref="PS-VPC-05", check="一覧", expect="状態 attached・prod-vpc"),
        S("パブリック用のルートテーブルを作る", CON, "画面", "VPC →「ルートテーブルを作成」→ 入力 →「ルートテーブルを作成」", key="名前\nVPC", val="prod-public-rt\nprod-vpc", ref="PS-RT-01", check="一覧", expect="prod-public-rt"),
        S("インターネットへのルートを追加", CON, "画面", "prod-public-rt →「ルート」→ 入力 →「ルートを追加」", where="prod-public-rt のルート", key="送信先\nターゲット", val="0.0.0.0/0\nprod-igw", ref="PS-RT-01\nPS-RT-04", check="ルートの一覧", expect="10.0.0.0/16 local と 0.0.0.0/0 → igw-…"),
        S("パブリックサブネットを関連付け", CON, "画面", "prod-public-rt →「サブネットの関連付け」で 2 つにチェック", key="関連付けるサブネット", val="prod-public-1a\nprod-public-1c", ref="PS-RT-01\nPS-SN-01〜02", check="サブネットの一覧の「ルート」列", expect="2 つとも「パブリック（IGW）」", note="関連付けていないサブネットはメインルートテーブルを使う"),
        "アプリ層の出口（NAT ゲートウェイ）",
        S("Elastic IP を割り当てる", CON, "画面", "VPC →「Elastic IP」→「Elastic IP を割り当て」", key="Elastic IP", val="1 つ", ref="PS-VPC-06", check="一覧", expect="パブリック IPv4 が 1 つ（関連付けなし）"),
        S("NAT ゲートウェイを作る", CON, "画面", "VPC →「NAT ゲートウェイを作成」→ 入力 →「NAT ゲートウェイを作成」", where="NAT ゲートウェイを作成", key="可用性モード\n名前\nVPC\nサブネット\nElastic IP", val="ゾーン\nprod-nat-1a\nprod-vpc\nprod-public-1a\n（割り当てたもの）", ref="PS-VPC-07〜10", check="一覧", expect="prod-nat-1a・状態 available", note="必ずパブリックサブネットに置く。1 時間あたりと通ったデータ量の料金がかかる"),
        S("アプリ用のルートテーブルを作る", CON, "画面", "「ルートテーブルを作成」", key="名前\nVPC", val="prod-app-rt\nprod-vpc", ref="PS-RT-02", check="一覧", expect="prod-app-rt"),
        S("NAT へのルートを追加", CON, "画面", "prod-app-rt →「ルート」→「ルートを追加」", key="送信先\nターゲット", val="0.0.0.0/0\nprod-nat-1a", ref="PS-RT-02", check="ルートの一覧", expect="0.0.0.0/0 → nat-…"),
        S("アプリサブネットを関連付け", CON, "画面", "prod-app-rt →「サブネットの関連付け」", key="関連付けるサブネット", val="prod-app-1a\nprod-app-1c", ref="PS-RT-02\nPS-SN-03〜04", check="サブネットの「ルート」列", expect="2 つとも NAT"),
        "DB 層（外へ出さない）",
        S("DB 用のルートテーブルを作る", CON, "画面", "「ルートテーブルを作成」（ルートは追加しない）", key="名前\nVPC", val="prod-db-rt\nprod-vpc", ref="PS-RT-03", check="一覧", expect="prod-db-rt（local だけ）"),
        S("DB サブネットを関連付け", CON, "画面", "prod-db-rt →「サブネットの関連付け」", key="関連付けるサブネット", val="prod-db-1a\nprod-db-1c", ref="PS-RT-03\nPS-SN-05〜06", check="サブネットの「ルート」列", expect="インターネットへの経路がない"),
        "セキュリティグループ（3 層）",
        S("ALB 用を作る", CON, "画面", "VPC →「セキュリティグループを作成」→ 入力 →「作成」", key="セキュリティグループ名\n説明\nVPC", val="alb-sg\nALB\nprod-vpc", ref="PS-SG-01", check="一覧", expect="alb-sg（インバウンドルールなし）"),
        S("ALB 用のルールを追加", CON, "画面", "alb-sg の「インバウンドルール」→ 入力 →「ルールを追加」", key="タイプ\nソースの種類\nソースの CIDR", val="HTTP\nCIDR（IP アドレス）\n0.0.0.0/0", ref="PS-SG-01\nPS-SG-04", check="ルールの一覧", expect="TCP 80・0.0.0.0/0"),
        S("Web 用を作る", CON, "画面", "「セキュリティグループを作成」", key="セキュリティグループ名\n説明\nVPC", val="web-sg\nWeb servers\nprod-vpc", ref="PS-SG-02", check="一覧", expect="web-sg"),
        S("Web 用のルールを追加", CON, "画面", "web-sg の「インバウンドルール」→「ルールを追加」", key="タイプ\nソースの種類\nソースのセキュリティグループ", val="HTTP\nセキュリティグループ\nalb-sg", ref="PS-SG-02", check="ルールの一覧", expect="TCP 80・alb-sg（22 は開けない）"),
        S("DB 用を作る", CON, "画面", "「セキュリティグループを作成」", key="セキュリティグループ名\n説明\nVPC", val="db-sg\nRDS\nprod-vpc", ref="PS-SG-03", check="一覧", expect="db-sg"),
        S("DB 用のルールを追加", CON, "画面", "db-sg の「インバウンドルール」→「ルールを追加」", key="タイプ\nソースの種類\nソースのセキュリティグループ", val="MYSQL/Aurora\nセキュリティグループ\nweb-sg", ref="PS-SG-03", check="ルールの一覧", expect="TCP 3306・web-sg"),
        S("ネットワーク全体を確認", CON, "確認", "VPC → サブネットの一覧（VPC を prod-vpc で絞る）", ref="PS-SN-01〜06", check="「ルート」列", expect="public 2 つ＝パブリック（IGW）、app 2 つ＝NAT、db 2 つ＝経路なし"),
    ],
}

C = {
    "id": "C", "sheet": "03_C_サーバー", "name": "サーバー（IAM ロール・EC2・Session Manager・ALB・Auto Scaling）",
    "summary": "EC2 に付けるロールを作り、プライベートサブネットに Web サーバーを立てます。Session Manager で中に入って確かめ、ALB でインターネットに公開し、最後に Auto Scaling で 2 つの AZ に並べます。",
    "missions": "C-1〜C-5", "hosts": "コンソール（IAM・EC2・Systems Manager・ロードバランサー・Auto Scaling）・web-1a", "pre": "02_N が完了。", "dep": "N",
    "after": "ALB の DNS 名で Web ページが表示され、web-asg が 2 つの AZ で 2 台を保っている。", "rollback": "ASG 削除 → ALB 削除 → TG 削除 → インスタンス終了 → 起動テンプレート削除。",
    "steps": [
        "IAM ロール",
        S("EC2 用のロールを作る", CON, "画面", "IAM →「ロール」→「ロールを作成」を開く → 入力 →「ロールを作成」", where="IAM：ロールを作成", key="信頼されたエンティティ\nロール名\n許可ポリシー", val="AWS のサービス：EC2\nec2-web-role\nAmazonSSMManagedInstanceCore", ref="PS-IAM-12〜14", check="ロールの一覧", expect="ec2-web-role（AmazonSSMManagedInstanceCore）"),
        "EC2 インスタンス（web-1a）",
        S("名前・AMI・タイプ・キーペア", CON, "画面", "EC2 →「インスタンスを起動」を開く → 上段を入力", where="インスタンスを起動", key="名前\nAMI（OS イメージ）\nインスタンスタイプ\nキーペア（SSH 用）", val="web-1a\nAmazon Linux 2023 AMI（x86_64）\nt3.micro\nキーペアなしで続行", ref="PS-EC2-01〜04", check="入力欄", expect="左の値"),
        S("ネットワーク設定", CON, "画面", "同じ画面の「ネットワーク設定」", where="ネットワーク設定", key="VPC\nサブネット\nパブリック IP の自動割り当て\nセキュリティグループ", val="prod-vpc\nprod-app-1a\n無効化\nweb-sg", ref="PS-EC2-05〜07", check="入力欄", expect="左の値", note="VPC を変えないとデフォルト VPC に置かれる"),
        S("ストレージ・ロール・ユーザーデータ", CON, "画面", "同じ画面の下段（本物では「ストレージ」「高度な詳細」）", key="ルートボリューム（GiB・gp3）\nEBS ボリュームを暗号化\nIAM インスタンスプロファイル（ロール）\nユーザーデータ", val="8\nチェックする\nec2-web-role\n" + UD, valcode=True, ref="PS-EC2-08〜10", check="入力欄", expect="左の値", note="ユーザーデータは「サンプルを入れる」でも入る"),
        S("インスタンスを起動する", CON, "画面", "「インスタンスを起動」", check="インスタンスの一覧", expect="web-1a が running・パブリック IP なし・プライベート IP 10.0.11.x"),
        "Session Manager で中を確認",
        S("Session Manager で接続", CON, "画面", "サービス「Systems Manager」→「フリートマネージャー（マネージドノード）」→ web-1a が「オンライン」→「セッションを開始」", check="表示", expect="ターミナルが開き、sh-5.2$ のプロンプト", note="「接続できない」なら、ロール（C-01）と NAT への経路（N-15〜17）を確認"),
        S("シェルとユーザーを確認", W1, "コマンド", "bash\nwhoami", check="whoami の表示", expect="ssm-user", user="ssm-user"),
        S("Web サーバーを確認", W1, "コマンド", "sudo systemctl status httpd\ncurl -I http://localhost/", check="表示", expect="active (running)、HTTP/1.1 200 OK", note="入っていなければ cat /var/log/cloud-init-output.log でユーザーデータの結果を見る", user="ssm-user"),
        S("外へ出る経路を確認", W1, "コマンド", "curl https://checkip.amazonaws.com", ref="PS-VPC-06", check="表示された IP", expect="NAT ゲートウェイの Elastic IP と同じ", user="ssm-user"),
        S("自分の情報を確認（任意）", W1, "コマンド", "ec2-metadata -i -z\naws sts get-caller-identity", check="表示", expect="インスタンス ID・AZ ap-northeast-1a、ロール ec2-web-role の名前が入った Arn", user="ssm-user"),
        "ロードバランサー（ALB）",
        S("ターゲットグループを作る", CON, "画面", "サービス「ロードバランサー」→「ターゲットグループを作成」→ 入力 →「作成」", key="ターゲットグループ名\nVPC\nプロトコル HTTP・ポート\nヘルスチェックのパス", val="web-tg\nprod-vpc\n80\n/", ref="PS-ELB-01〜03", check="一覧", expect="web-tg"),
        S("web-1a を登録", CON, "画面", "web-tg →「ターゲットを登録」で web-1a", key="ターゲット", val="web-1a", ref="PS-ELB-04", check="ターゲットの一覧", expect="web-1a（しばらくして healthy）"),
        S("ALB を作る", CON, "画面", "「Application Load Balancer を作成」→ 入力 →「ロードバランサーを作成」", where="Application Load Balancer を作成", key="ロードバランサー名\nスキーム\nVPC\nマッピング\nセキュリティグループ\nリスナー HTTP:80 の転送先", val="web-alb\nインターネット向け\nprod-vpc\nprod-public-1a・prod-public-1c\nalb-sg\nweb-tg", ref="PS-ELB-05〜09", check="一覧", expect="web-alb・active・DNS 名 web-alb-….elb.amazonaws.com"),
        S("ヘルスチェックを確認", CON, "確認", "web-tg のターゲット", check="ヘルスの列", expect="healthy", note="unhealthy の理由が「タイムアウト」なら web-sg のルール（N-23）を確認"),
        S("ブラウザで開く", CON, "確認", "web-alb の「ブラウザで開く」（DNS 名）", check="ページ", expect="Hello from ip-10-0-11-…"),
        "Auto Scaling",
        S("起動テンプレートを作る", CON, "画面", "EC2 →「起動テンプレートを作成」→「「インスタンスを起動」の入力内容をコピー」→ テンプレート名を入力 →「起動テンプレートを作成」", key="テンプレート名\n中身", val="web-lt\nweb-1a と同じ（AMI・t3.micro・web-sg・ec2-web-role・ユーザーデータ）", ref="PS-ASG-01", check="一覧", expect="web-lt", note="サブネットは書かない（Auto Scaling グループで選ぶ）"),
        S("Auto Scaling グループを作る", CON, "画面", "サービス「Auto Scaling」→「Auto Scaling グループを作成」→ 入力 →「Auto Scaling グループを作成」", where="Auto Scaling グループを作成", key="グループ名\n起動テンプレート\nサブネット\n最小／希望／最大\nロードバランサーのターゲットグループ\nヘルスチェックの種類\nスケーリングポリシー", val="web-asg\nweb-lt\nprod-app-1a・prod-app-1c\n2／2／4\nweb-tg\nEC2 と ELB（推奨）\nターゲット追跡：平均 CPU 50%", ref="PS-ASG-02〜06", check="インスタンスの一覧", expect="1a と 1c に 1 台ずつ起動する"),
        S("2 つの AZ で healthy か確認", CON, "確認", "web-tg のターゲット", check="ヘルス・AZ", expect="web-asg の 2 台が healthy（1a と 1c）"),
        S("1 台を終了して自動復旧を確認", CON, "確認", "EC2 → web-asg のインスタンスを 1 台「終了」→ しばらく待つ", check="Auto Scaling の「アクティビティ」", expect="終了 → 新しいインスタンスの起動 が記録され、2 台に戻る"),
    ],
}

D = {
    "id": "D", "sheet": "04_D_データ", "name": "データベースとストレージ（RDS・S3・CloudFront）",
    "summary": "RDS for MySQL をマルチ AZ で作り、EC2 からつないでデータを入れます。S3 を安全な設定で作って EC2 から使い、静的サイトを S3＋CloudFront（OAC）で配信します。",
    "missions": "D-1〜D-4", "hosts": "コンソール（RDS・S3・IAM・CloudFront）・web-1a", "pre": "02_N と 03_C（web-1a）が完了。", "dep": "N・C",
    "after": "shop-db にテーブルとデータがあり、S3 にバックアップを置け、CloudFront の URL でサイトが見える。", "rollback": "CloudFront 無効化 → 削除、バケットを空にして削除、RDS 削除（削除保護をオフ）。",
    "steps": [
        "RDS for MySQL",
        S("DB サブネットグループを作る", CON, "画面", "サービス「RDS」→「サブネットグループ」→「DB サブネットグループを作成」→ 入力 →「作成」", key="名前\nVPC\nサブネット", val="prod-db-subnets\nprod-vpc\nprod-db-1a・prod-db-1c", ref="PS-RDS-01", check="一覧", expect="prod-db-subnets（2 つのサブネット）"),
        S("DB の基本設定", CON, "画面", "RDS →「データベースの作成」を開く → 上段を入力", where="データベースの作成", key="テンプレート\nDB インスタンス識別子\nマスターユーザー名\nマスターパスワード\nインスタンスクラス\nストレージ（GiB・gp3）", val="本番稼働用（マルチ AZ）\nshop-db\nadmin\nDbAdmin#2026\ndb.t4g.micro\n20", ref="PS-RDS-02〜06", check="入力欄", expect="左の値", note="「パスワードを AWS Secrets Manager で管理する」にチェックすると、パスワードは自動で作られる（推奨）"),
        S("DB の接続設定", CON, "画面", "同じ画面の続き", key="DB サブネットグループ\nパブリックアクセス\nマルチ AZ DB インスタンス\nVPC セキュリティグループ", val="prod-db-subnets\nなし\nチェックする\ndb-sg", ref="PS-RDS-07〜10", check="入力欄", expect="左の値"),
        S("DB の追加設定と作成", CON, "画面", "同じ画面の続き → 入力 →「データベースの作成」", key="最初のデータベース名\n自動バックアップの保持期間（日）\n削除保護を有効にする", val="shop\n7\nチェックする（任意）", ref="PS-RDS-11〜13", check="データベースの一覧", expect="shop-db が「利用可能」・マルチ AZ あり", note="作成には数分かかる"),
        S("エンドポイントを控える", CON, "確認", "shop-db を開く", check="「エンドポイント：」の行", expect="shop-db.….ap-northeast-1.rds.amazonaws.com（ポート 3306）", note="接続先は IP ではなくこの名前を使う（フェイルオーバーで IP が変わっても同じ）"),
        S("MySQL クライアントを入れる", W1, "コマンド", "sudo dnf install -y mariadb105 nmap-ncat", check="終了メッセージ", expect="Complete!", note="Session Manager で web-1a に入って実行", user="ssm-user"),
        S("3306 番に届くか確認", W1, "コマンド", "nc -zv <RDS のエンドポイント> 3306", key="<RDS のエンドポイント>", val="D-05 で控えた名前", check="表示", expect="Connected to …", note="RDS は ping に応答しない。届かなければ db-sg（N-25）を確認", user="ssm-user"),
        S("テーブルを作ってデータを入れる", W1, "コマンド", "mysql -h <RDS のエンドポイント> -u admin -p shop\n（パスワードを入力して mysql> で）\nCREATE TABLE items (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50), price INT);\nINSERT INTO items (name, price) VALUES ('keyboard', 4800), ('mouse', 2200);\nSELECT * FROM items;\nexit", ref="PS-RDS-04\nPS-RDS-14〜15", check="SELECT の結果", expect="keyboard 4800 と mouse 2200 の 2 行", user="ssm-user"),
        "S3（バックアップ用）",
        S("バケットを作る", CON, "画面", "サービス「S3」→「バケットを作成」→ 名前を入力 →「バケットを作成」", key="バケット名（全世界で一意）", val="acme-study-<日付など>", ref="PS-S3-01", check="一覧", expect="アクセス「非公開」", note="「すでに使われています」と出たら名前を変える"),
        S("ブロックパブリックアクセスを確認", CON, "確認", "バケット →「アクセス許可」→「ブロックパブリックアクセス（バケット設定）」", ref="PS-S3-02", check="4 つのチェック", expect="4 つともオン"),
        S("バージョニングを有効にする", CON, "画面", "バケット →「プロパティ」→ バージョニング「有効にする」", key="バージョニング", val="有効", ref="PS-S3-03", check="表示", expect="バージョニング：有効"),
        S("ライフサイクルルールを作る", CON, "画面", "バケット →「管理：ライフサイクルルール」→ 入力 →「ルールを作成」", key="ルール名\nGlacier へ移す日数\n古いバージョンを消す日数", val="old-versions\n90\n30", ref="PS-S3-04", check="ルールの一覧", expect="old-versions"),
        S("EC2 のロールに S3 の権限を足す", CON, "画面", "IAM →「ロール」→ ec2-web-role のポリシー一覧で AmazonS3FullAccess にチェック", key="許可ポリシー", val="AmazonS3FullAccess", ref="PS-IAM-15", check="表示", expect="「AmazonS3FullAccess を付けました」", note="本番ではそのバケットだけを許可するポリシーを書く"),
        S("EC2 からファイルを置く", W1, "コマンド", "echo 'backup test' > /tmp/test.txt\naws s3 cp /tmp/test.txt s3://<バケット名>/backup/test.txt\naws s3 ls s3://<バケット名>/backup/", key="<バケット名>", val="D-09 で作った名前", ref="PS-S3-05", check="aws s3 ls の表示", expect="test.txt が表示される", note="AccessDenied ならロールの権限（D-13）を確認", user="ssm-user"),
        "静的サイト（S3＋CloudFront）",
        S("サイト用のバケットを作る", CON, "画面", "S3 →「バケットを作成」→ バケットを開く →「オブジェクト」→「index.html をアップロード」", key="バケット名\nファイル", val="acme-site-<日付など>\nindex.html", ref="PS-S3-06〜07", check="オブジェクトの一覧", expect="index.html（非公開のまま）"),
        S("ディストリビューションを作る", CON, "画面", "サービス「CloudFront」→「ディストリビューションを作成」→ 入力 →「ディストリビューションを作成」", key="オリジン（S3 バケット）\nOAC を使う\nデフォルトルートオブジェクト\nAWS WAF", val="acme-site-<…>\nチェックする\nindex.html\nチェックしない", ref="PS-CF-01〜04", check="表示", expect="「S3 バケットポリシーを更新する必要があります」と出る"),
        S("バケットポリシーを貼る", CON, "画面", "「ポリシーをコピー」→「S3 バケットのアクセス許可へ」→「コピーしたポリシーを貼り付け」→「変更の保存」", where="サイト用バケット →「アクセス許可」→「バケットポリシー」", key="ポリシー（JSON）", val="CloudFront が表示したもの", ref="PS-CF-05", check="表示", expect="保存される（Principal が cloudfront.amazonaws.com）"),
        S("配信を確認", CON, "確認", "CloudFront の「ブラウザで開く」、続けて S3 の URL を直接開く", check="ページ", expect="CloudFront：「ACME の静的サイト」が表示。S3 直接：403 AccessDenied"),
    ],
}

M = {
    "id": "M", "sheet": "05_M_運用", "name": "運用（監視・バックアップ・IaC）",
    "summary": "CPU が高いときにメールが届くようにし、毎日のバックアップを設定します。いまの VPC 構成をテンプレート（IaC）にして、別の環境をコードから作って消します。",
    "missions": "M-1〜M-3", "hosts": "コンソール（SNS・CloudWatch・AWS Backup・CloudFormation）", "pre": "03_C（web-asg）と 04_D（shop-db）が完了。", "dep": "C・D",
    "after": "負荷でアラームメールが届き、shop-db と EC2 の復旧ポイントがある。", "rollback": "アラーム・トピック・プランを削除。スタックは削除で中身ごと消える。",
    "steps": [
        "CloudWatch アラームと SNS",
        S("SNS トピックを作る", CON, "画面", "サービス「SNS」→「トピックの作成」→ 名前を入力 →「トピックの作成」", key="名前（スタンダード）", val="ops-alerts", ref="PS-MON-01", check="一覧", expect="ops-alerts"),
        S("メールの購読を作って確認する", CON, "画面", "ops-alerts →「サブスクリプションの作成」→ メールアドレスを入力 → 届いた確認メールのリンクを押す", key="メールアドレス", val="ops@example.com", ref="PS-MON-02", check="サブスクリプションの状態", expect="確認済み", note="演習環境は「受信箱」タブで確認メールを開く"),
        S("アラームを作る", CON, "画面", "サービス「CloudWatch」→「アラームの作成」→ 入力 →「アラームの作成」", key="アラーム名\nメトリクス\n対象\nしきい値（より大きい）\n何回連続で超えたら\n通知先の SNS トピック", val="web-asg-cpu-high\nCPUUtilization\nweb-asg\n80\n2\nops-alerts", ref="PS-MON-03〜06", check="アラームの一覧", expect="web-asg-cpu-high・状態 OK"),
        S("負荷をかけて通知を確認", "web-asg の\nインスタンス\n（SSM）", "コマンド", "sudo dnf install -y stress-ng\nstress-ng --cpu 2 --timeout 600", check="アラームの状態・受信箱", expect="ALARM になり、ops@example.com にメールが届く（Auto Scaling が台数を増やすこともある）", note="演習環境は「時間を進める」で 5 分ごとのデータを進める", user="ssm-user"),
        "AWS Backup",
        S("バックアッププランを作る", CON, "画面", "サービス「AWS Backup」→「バックアッププランを作成」→ 入力 →「プランを作成」", key="プラン名\n頻度\n保持期間（日）\nリソースを選んで割り当て", val="daily-backup\n毎日 05:00（UTC）\n35\nshop-db・web 系の EC2（またはタグ Backup=daily）", ref="PS-BK-01〜03", check="プランの一覧", expect="daily-backup・毎日・35 日"),
        S("今すぐバックアップして確認", CON, "画面", "daily-backup の「今すぐバックアップ」", check="「復旧ポイント」", expect="rds:shop-db などの復旧ポイントができる"),
        "IaC（CloudFormation）",
        S("いまの構成からテンプレートを作る", CON, "画面", "サービス「CloudFormation」→「IaC ジェネレーター」→「prod-vpc のテンプレートを生成」", ref="PS-CFN-01", check="表示", expect="YAML のテンプレートが表示される（Parameters に EnvName・VpcCidr）"),
        S("テンプレートからスタックを作る", CON, "画面", "「スタックの作成」→ 入力 →「スタックの作成」", key="スタック名\nパラメータ EnvName\nパラメータ VpcCidr", val="stg-network\nstg\n10.1.0.0/16", ref="PS-CFN-02〜03", check="スタックの一覧・VPC の一覧", expect="CREATE_COMPLETE。stg-vpc（10.1.0.0/16）とサブネットができている"),
        S("スタックを削除する", CON, "画面", "stg-network の「削除」", check="スタックの一覧・VPC の一覧", expect="DELETE_COMPLETE。stg の VPC がまとめて消える"),
    ],
}

F = {
    "id": "F", "sheet": "06_F_片付け", "name": "片付け（料金を止める）",
    "summary": "演習のあとに、料金のかかるリソースを依存関係の順（中身 → 入れ物）に消します。消せないときのエラーメッセージが、先に消すものを教えてくれます。",
    "missions": "F-1", "hosts": "マネジメントコンソール", "pre": "演習が終わっている。", "dep": "M",
    "after": "月の予測額（GuardDuty を除く）がほぼ 0。", "rollback": "－（削除したものは戻らない。必要ならバックアップや IaC から作り直す）",
    "steps": [
        S("Auto Scaling グループを削除", CON, "画面", "Auto Scaling → web-asg の「グループを削除（インスタンスも終了）」", check="一覧", expect="なくなり、インスタンスも終了する", note="先に消さないと、EC2 を消しても作り直される"),
        S("ALB とターゲットグループを削除", CON, "画面", "ロードバランサー → web-alb の「削除」→ web-tg の「削除」", check="一覧", expect="なくなる"),
        S("残りの EC2 を終了", CON, "画面", "EC2 → web-1a など残りの「終了」", check="一覧", expect="すべて terminated"),
        S("RDS を削除", CON, "画面", "RDS → shop-db の「削除保護をオフ」→「削除」", check="一覧", expect="なくなる", note="本番なら最後のスナップショットを残す"),
        S("NAT ゲートウェイを削除し、Elastic IP を解放", CON, "画面", "VPC → prod-nat-1a の「削除」→ Elastic IP の「解放」", check="一覧", expect="NAT・EIP がなくなる", note="NAT が消えるまで EIP は解放できない"),
        S("VPC を削除", CON, "画面", "VPC → prod-vpc の「削除」", check="一覧", expect="prod-vpc がなくなる（サブネット・ルートテーブル・IGW・SG もまとめて消える）"),
        S("S3 と CloudFront を片付ける", CON, "画面", "CloudFront を「無効化」→「削除」、S3 の各バケットを「空にする」→「バケットを削除」", check="一覧", expect="なくなる", note="CloudFront は無効化してから。バケットは空にしてから"),
        S("料金を確認", CON, "確認", "請求とコスト管理 →「リソース別の内訳」・今月の予測額", check="表示", expect="GuardDuty 以外がほぼ 0 USD"),
    ],
}

TEST = {
    "sheet": "07_結合テスト", "title": "結合テスト（通しで確かめる項目）",
    "sub": "構築の最後に、サービスをまたいだ流れが通るかを確かめます。結果の列はプルダウンで選びます。",
    "cols": ["No", "観点", "操作", "期待結果", "関連する手順", "結果", "備考"],
    "widths": [8, 22, 48, 44, 14, 8, 30], "result_col": 6, "center": (1, 5, 6),
    "rows": [
        "アカウント",
        ["ST-01", "ルートを使わない", "admin01 でサインインして作業する", "右上が admin01。操作が CloudTrail に admin01 で残る", "A-08、A-11"],
        "公開と分離",
        ["ST-02", "Web の公開", "ALB の DNS 名を開く", "ページが表示される", "C-15"],
        ["ST-03", "Web サーバーは直接見えない", "web-asg のインスタンスにパブリック IP がないことを確かめる", "パブリック IP なし。SSH（22）のルールもない", "C-03、N-23"],
        ["ST-04", "アプリ層は外へ出られる", "web-1a で curl https://checkip.amazonaws.com", "NAT の Elastic IP が返る", "C-09"],
        ["ST-05", "DB 層は外へ出られない", "prod-db-1a・1c のルート列を見る", "インターネットへの経路がない", "N-19"],
        "冗長化",
        ["ST-06", "AZ の片方が止まった想定", "web-asg のインスタンスを 1 台終了する", "自動で 2 台に戻り、ALB 経由のページは表示され続ける", "C-19"],
        ["ST-07", "DB のフェイルオーバー", "shop-db を「再起動（フェイルオーバーあり）」", "エンドポイント名は同じまま、mysql で再接続できる", "D-08"],
        "データ",
        ["ST-08", "DB への接続", "web-1a から mysql で SELECT * FROM items", "2 行が返る", "D-08"],
        ["ST-09", "S3 への保存", "web-1a から aws s3 cp", "バケットに置ける", "D-14"],
        ["ST-10", "静的サイトの非公開", "S3 の URL を直接開く", "403 AccessDenied（CloudFront 経由では表示）", "D-18"],
        "運用",
        ["ST-11", "高負荷の通知", "stress-ng で負荷をかける", "アラームメールが届く", "M-04"],
        ["ST-12", "バックアップ", "「今すぐバックアップ」", "復旧ポイントができる", "M-06"],
    ],
}

TROUBLE = {
    "sheet": "08_障害対応", "title": "障害対応の手順（よくある 4 つの症状）",
    "sub": "サンドボックスの T-1〜T-4 と同じ症状です。上から順に確認し、原因が見つかったら「対処」を行います。",
    "cols": ["No", "症状", "確認する順番", "原因の例", "対処", "対処後の確認", "関連"],
    "widths": [8, 24, 44, 30, 40, 30, 10], "center": (1, 7), "code": (),
    "rows": [
        ["TR-01", "サイトが 504 Gateway Timeout", "1. web-tg のターゲットのヘルスと理由\n2. web-sg のインバウンドルール", "web-sg のルールが 8080 に変わっていて、ALB からの 80 が届かない", "web-sg のルールを HTTP（80）・ソース alb-sg に戻す", "ターゲットが healthy、ページが表示される", "T-1"],
        ["TR-02", "サーバーで dnf が終わらない", "1. web-1a で curl https://checkip.amazonaws.com\n2. prod-app-rt のルート", "prod-app-rt の 0.0.0.0/0 がインターネットゲートウェイを向いている（パブリック IP がないので出られない）", "prod-app-rt の 0.0.0.0/0 のターゲットを prod-nat-1a に戻す", "sudo dnf install -y htop が終わる", "T-2"],
        ["TR-03", "アプリから DB につながらない", "1. web-1a で nc -zv <エンドポイント> 3306\n2. db-sg のインバウンドルール", "db-sg のソースが alb-sg に変わっていた", "db-sg のルールのソースを web-sg に戻す", "nc で Connected、mysql でつながる", "T-3"],
        ["TR-04", "請求が想定より高い", "1. 請求とコスト管理 → リソース別の内訳\n2. 各リソースの使われ方", "使っていない大きなインスタンス・関連付けのない Elastic IP・アタッチされていない EBS・デフォルト VPC の古い NAT", "不要なものを終了・解放・削除する", "今月の予測額が下がる", "T-4"],
        "切り分けの基本",
        ["TR-05", "（共通）つながらない", "1. 経路：ルートテーブル（どこへ出るか）\n2. 許可：セキュリティグループ（だれから受けるか）\n3. 相手：サービスが動いているか・名前が合っているか", "ルート・セキュリティグループ・相手の状態のどれか", "原因に合わせて直す", "同じ操作が成功する", "－"],
    ],
}

CHK = {
    "sheet": "09_確認の場所", "title": "状態を確認する場所とコマンド",
    "sub": "コンソールのどこを見ればよいか、EC2 の中で使う確認コマンド。どれも設定を変えません。",
    "cols": ["No", "対象", "確認したいこと", "見る場所（コンソール）／コマンド", "正常のとき"],
    "widths": [8, 18, 30, 56, 40], "center": (1,), "code": (),
    "rows": [
        ["CK-01", "アカウント", "セキュリティの状況", "コンソールホーム →「アカウントのセキュリティ状況」", "6 項目がすべて済"],
        ["CK-02", "料金", "今月の予測額", "請求とコスト管理 →「Cost Explorer：サービス別」「リソース別の内訳」", "想定どおりの額"],
        ["CK-03", "VPC", "サブネットの出口", "VPC → サブネットの一覧の「ルート」列", "public＝IGW、app＝NAT、db＝なし"],
        ["CK-04", "EC2", "Session Manager でつながるか", "Systems Manager →「フリートマネージャー」", "オンライン"],
        ["CK-05", "ALB", "振り分け先の状態", "ロードバランサー → web-tg のターゲット", "healthy"],
        ["CK-06", "Auto Scaling", "台数の変化", "Auto Scaling →「アクティビティ」", "希望の台数を保っている"],
        ["CK-07", "RDS", "DB の状態", "RDS → shop-db", "利用可能・マルチ AZ あり"],
        ["CK-08", "CloudWatch", "アラーム", "CloudWatch →「アラーム」", "OK（負荷時は ALARM）"],
        ["CK-09", "EC2 の中", "Web サーバー", "sudo systemctl status httpd ／ curl -I http://localhost/", "active (running)・200 OK"],
        ["CK-10", "EC2 の中", "外へ出られるか", "curl https://checkip.amazonaws.com", "NAT の Elastic IP"],
        ["CK-11", "EC2 の中", "DB に届くか", "nc -zv <RDS のエンドポイント> 3306", "Connected"],
        ["CK-12", "EC2 の中", "自分の権限", "aws sts get-caller-identity", "ec2-web-role の Arn"],
        ["CK-13", "EC2 の中", "ユーザーデータの結果", "cat /var/log/cloud-init-output.log", "エラーなく終わっている"],
    ],
}

PROC_SPEC = {
    "title": "AWS編 構築手順書", "subtitle": "AWS 演習環境（VPC・EC2・ALB・RDS・S3）を一から構築する手順。コンソールのどの画面の、どの項目に、何を入れるかを 1 行ずつ書いています。",
    "env": ENV, "code": "AWS",
    "purpose": "東京リージョンに 2 AZ × 3 層の VPC を作り、ALB・Auto Scaling の Web サーバー、マルチ AZ の RDS、S3・CloudFront を構築して、監視・バックアップ・片付けまで行う。",
    "pre": "・AWS アカウントがあり、ルートユーザーでサインインできる\n・リージョンは右上でアジアパシフィック（東京）を選ぶ\n・設定値はすべて「AWS編_パラメータシート.xlsx」に従う（参照列の ID）\n・画面名・項目名はサンドボックスの表示。本物のコンソールと違う箇所は備考に書いた",
    "related": "AWS編_パラメータシート.xlsx／AWS①〜④の解説資料／AWS 演習サンドボックス（ミッション A-1〜F-1）",
    "phases": [A, N, C, D, M, F], "extra": [TEST, TROUBLE, CHK],
}
