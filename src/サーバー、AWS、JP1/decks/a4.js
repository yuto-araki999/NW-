// AWS 編 ④ 構築の進め方と手順
const { awsMap } = require("./aws-common");
const { frame, node, svc, arrow } = require("./aws-draw");

module.exports = async (D) => {
  let s;
  D.titleSlide({
    series: "AWS 編 ④",
    title: "構築の進め方と手順",
    subtitle: "要件定義・設計から、アカウントの初期設定、ネットワーク・サーバー・DB・監視・IaC・テスト・後片付けまで。現場の順番で Web 3層構成を作る",
  });

  s = D.slide("このシリーズの全体像", "④では、③の「Web 3層構成」を**現場と同じ順番で**作る。手順はサンドボックスのミッションと対応している");
  await awsMap(D, s, "a4");

  s = D.slide("この資料で学ぶこと", "AWS の構築も、サーバー編と同じく「**決めてから作る・作ったら確かめる**」。違うのは、画面とコードで作ること");
  await D.steps(s, [
    { n: "01", t: "進め方と設計", d: "工程と成果物、要件定義で決めること、パラメータシート、名前とタグのルール" },
    { n: "02", t: "Day 0：アカウント", d: "ルートユーザーの保護、予算、管理者ユーザー、CloudTrail・GuardDuty" },
    { n: "03", t: "ネットワーク", d: "IP アドレス設計、VPC・サブネット・IGW・NAT・ルートテーブル、セキュリティグループ" },
    { n: "04", t: "サーバー", d: "IAM ロール、EC2 とユーザーデータ、Session Manager、ALB、Auto Scaling" },
    { n: "05", t: "DB・ストレージ・運用", d: "RDS マルチ AZ、EC2 からの接続、S3 と CloudFront、監視・バックアップ・パッチ" },
    { n: "06", t: "IaC・テスト・後片付け", d: "CloudFormation、テスト項目、障害の切り分け、削除の順番、ミッション対応表" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.72, gap: 0.1, titleW: 2.9 });

  s = D.slide("今回作る構成", "**prod-vpc** の2つの AZ に **ALB → EC2（Auto Scaling）→ RDS** を作り、監視・バックアップ・配信を足す",
    "この資料の名前（prod-vpc、web-alb、web-asg、shop-db など）は、サンドボックスのミッションと同じにしている。まず Day 0 のアカウント設定を行い、ネットワーク、サーバー、DB の順に作り、最後に運用の仕組み（アラーム・バックアップ）と IaC を加える。");
  D.box(s, 0.6, 1.85, 12.13, 0.5, "Day 0：ルート MFA・Budgets・管理者ユーザー admin01・CloudTrail・GuardDuty", { fill: "text2", color: "bg1", bold: true, size: 13 });
  await node(D, s, 0.5, 3.0, "利用者", "FaUsers", "accent3", { w: 0.8, isz: 0.45 });
  frame(D, s, 1.45, 2.5, 7.75, 4.35, "VPC prod-vpc 10.0.0.0/16（東京）", "vpc", { size: 11 });
  D.box(s, 1.3, 3.15, 0.55, 0.55, "IGW", { fill: "accent2", color: "bg1", bold: true, size: 9 });
  arrow(D, s, 1.15, 3.25, 1.28, 3.38, { color: "accent3" });
  [1.95, 5.55].forEach((ax, a) => {
    const z = a ? "1c" : "1a";
    frame(D, s, ax, 2.8, 3.45, 3.95, "AZ " + z, "az", { size: 10 });
    frame(D, s, ax + 0.1, 3.1, 3.25, 1.12, "prod-public-" + z, "pub", { size: 9 });
    frame(D, s, ax + 0.1, 4.3, 3.25, 1.12, "prod-app-" + z, "priv", { size: 9 });
    frame(D, s, ax + 0.1, 5.5, 3.25, 1.12, "prod-db-" + z, "db", { size: 9 });
    if (!a) svc(D, s, ax + 0.25, 3.72, 1.1, 0.4, "NAT GW", "accent2", { size: 10 });
    svc(D, s, ax + 0.3, 4.7, 1.7, 0.5, "EC2（web-asg）", "accent1", { size: 10 });
    svc(D, s, ax + 0.3, 5.9, 1.95, 0.5, "shop-db " + (a ? "スタンバイ" : "プライマリ"), "accent5", { size: 10, fillT: a ? 40 : 0 });
  });
  svc(D, s, 3.4, 3.28, 5.35, 0.38, "web-alb（alb-sg）→ web-tg", "accent5", { size: 11 });
  arrow(D, s, 1.87, 3.45, 3.38, 3.45, { color: "accent3" });
  D.text(s, "web-sg", { x: 4.15, y: 4.75, w: 1.2, h: 0.4, size: 11, bold: true, color: "accent1", margin: 0, valign: "middle" });
  D.text(s, "db-sg", { x: 4.35, y: 5.95, w: 1.0, h: 0.4, size: 11, bold: true, color: "accent5", margin: 0, valign: "middle" });
  const side = [["FaIdCard", "IAM ロール ec2-web-role", "SSM・S3 の権限", "accent5"], ["FaTerminal", "Session Manager", "22番を開けずにログイン", "accent1"], ["FaBucket", "S3＋CloudFront（OAC）", "静的サイト・ファイル置き場", "accent2"], ["FaBell", "CloudWatch → SNS ops-alerts", "CPU 80% でメール", "accent4"], ["FaBoxArchive", "AWS Backup daily-backup", "毎日・35日保持", "accent5"], ["FaCode", "CloudFormation stg-network", "同じ構成を検証環境に", "accent1"]];
  for (let i = 0; i < side.length; i++) {
    const [ic, t, d, c] = side[i];
    const y = 2.5 + i * 0.73;
    D.rect(s, 9.45, y, 3.28, 0.63, { fill: "bg2", round: true, radius: 0.06 });
    await D.icon(s, ic, 9.55, y + 0.1, 0.42, c);
    D.text(s, t, { x: 10.05, y: y + 0.03, w: 2.65, h: 0.3, size: 11, bold: true, margin: 0 });
    D.text(s, d, { x: 10.05, y: y + 0.32, w: 2.65, h: 0.28, size: 10, color: "accent3", margin: 0 });
  }

  // ========== 01 ==========
  D.section("01", "進め方と設計", "いきなり画面を触らない。要件を決め、設計書（パラメータシート）に値を書いてから作る");

  s = D.slide("構築の流れ：工程と成果物", "工程は**オンプレミスとほぼ同じ**。違うのは、構築が数分で終わること、設計書をそのまま IaC にできること",
    "要件定義で「何を・どのくらいの可用性・性能・セキュリティで」作るかを決め、基本設計で構成図とサービスの選定、詳細設計でパラメータシート（すべての設定値の一覧）を作る。構築は手順書またはテンプレートで行い、テストでは単体・結合・障害・性能を確かめる。最後に運用手順書と一緒に引き渡す。クラウドでは作り直しが簡単なので、検証環境で試しながら設計を固めることも多い。");
  await D.flow(s, [
    { t: "要件定義", d: ["業務・利用者数", "可用性・性能", "セキュリティ・予算"], icon: "FaClipboardList", color: "accent1" },
    { t: "基本設計", d: ["構成図", "サービスの選定", "アカウント・NW 方針"], icon: "FaDiagramProject", color: "accent2" },
    { t: "詳細設計", d: ["パラメータシート", "IP・SG・IAM 設計", "監視・バックアップ設計"], icon: "FaTableList", color: "accent5" },
    { t: "構築", d: ["手順書・CLI", "IaC テンプレート", "構築記録"], icon: "FaScrewdriverWrench", color: "accent4" },
    { t: "テスト", d: ["単体・結合", "障害（AZ・DB 切り替え）", "性能・セキュリティ"], icon: "FaVial", color: "accent1" },
    { t: "運用・引き渡し", d: ["運用手順書", "監視・アラート先", "費用の見える化"], icon: "FaHandshake", color: "accent2" },
  ], { x: 0.6, y: 1.9, w: 12.13, h: 2.85, size: 12, bullet: true, gap: 0.22 });
  D.table(s, [
    ["", "オンプレミス", "AWS"],
    ["機器の調達", "見積もり・発注・納品（数週間〜）", "不要（上限値＝クォータの確認だけ）"],
    ["構築の記録", "手順書と画面のスクリーンショット", "手順書に加えて CLI・IaC のコードそのもの"],
    ["検証環境", "機器が足りず作れないことも", "本番と同じ構成をテンプレートからすぐ作れる"],
  ], { x: 0.6, y: 5.0, w: 12.13, colW: [2.0, 4.8, 5.33], size: 13, rowH: 0.45, boldFirst: true });

  s = D.slide("要件定義で決めること", "機能だけでなく**非機能要件**（止まらなさ・速さ・守り・運用・費用）を数字で決める。これが構成を決める",
    "非機能要件は、IPA の「非機能要求グレード」の分類（可用性・性能拡張性・運用保守性・移行性・セキュリティ・システム環境）を使って整理することが多い。AWS では、たとえば「稼働率 99.9%・1つの AZ が止まっても継続」なら2つの AZ＋マルチ AZ の RDS、「RPO 24時間」なら日次バックアップ、のように要件がそのまま構成の選択になる。");
  D.table(s, [
    ["分類", "決めること（例）", "AWS での実現の例"],
    ["可用性", "稼働率 99.9%、AZ 障害でも継続、RPO 24時間・RTO 4時間", "2つの AZ・Auto Scaling・RDS マルチ AZ・AWS Backup"],
    ["性能・拡張性", "同時 500 人、ページ表示 2 秒以内、繁忙期は 2 倍", "インスタンスタイプ・Auto Scaling の最大数・CloudFront"],
    ["運用・保守", "監視項目と通知先、パッチの頻度、作業時間帯", "CloudWatch・SNS・Patch Manager・メンテナンスウィンドウ"],
    ["セキュリティ", "公開範囲、認証、暗号化、ログの保管期間", "SG・WAF・IAM・KMS・CloudTrail（S3 に1年保管）"],
    ["移行", "移行するデータ量、停止できる時間", "DMS・Application Migration Service・切り替え手順"],
    ["コスト", "月額の上限、検証環境の扱い", "Pricing Calculator・Budgets・夜間停止・Savings Plans"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.9, 5.1, 5.13], size: 13, rowH: 0.62, boldFirst: true });
  await D.callout(s, "「なんとなく冗長化」ではなく、**要件の数字から逆算**する。過剰な構成は毎月の費用として返ってくる", { x: 0.6, y: 6.3, w: 12.13, h: 0.55, kind: "point" });

  s = D.slide("パラメータシート（詳細設計）の例", "すべての設定値を**表に書いてから作る**。構築の手順書・テストの期待値・IaC の元になる",
    "物理編③で作ったパラメータシートと同じ考え方。AWS ではリソースの種類ごとにシート（またはタブ）を分けることが多い。あとから IaC に変えるときも、この表の値をテンプレートのパラメータにすればよい。リソース ID（vpc-0abc… など）は作ってから決まるので、構築記録に追記する。");
  D.table(s, [
    ["リソース", "項目", "値"],
    ["VPC", "名前・CIDR・DNS ホスト名", "prod-vpc・10.0.0.0/16・有効"],
    ["サブネット", "名前・CIDR・AZ", "prod-public-1a 10.0.1.0/24 1a ほか6つ（次の章）"],
    ["NAT ゲートウェイ", "種類・配置・Elastic IP", "ゾーン・prod-public-1a・新規割り当て"],
    ["EC2（起動テンプレート）", "名前・AMI・タイプ・ロール", "web-lt・Amazon Linux 2023・t3.micro・ec2-web-role"],
    ["", "ストレージ・IMDS・キーペア", "gp3 8GB 暗号化・IMDSv2 必須・なし（Session Manager）"],
    ["Auto Scaling", "名前・サブネット・台数・ヘルスチェック", "web-asg・prod-app-1a/1c・最小2/希望2/最大4・ELB"],
    ["ALB", "名前・種類・サブネット・リスナー", "web-alb・インターネット向け・public-1a/1c・HTTP:80→web-tg"],
    ["RDS", "識別子・エンジン・クラス・配置", "shop-db・MySQL 8.4・db.t3.micro・マルチ AZ・prod-db-subnets"],
    ["", "バックアップ・削除保護・パスワード", "自動 7日・有効・Secrets Manager で管理"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.6, 3.4, 6.13], size: 12, rowH: 0.47, boldFirst: true });

  s = D.slide("名前とタグのルール", "名前は**環境-用途-AZ**のように規則で付ける。タグは**誰の・何の・いつ消すか**がわかるように付ける",
    "AWS のリソースは ID（i-0abc123… など）で管理されるので、Name タグがないと画面の一覧で何のリソースかわからなくなる。Env（環境）・Project（案件）・Owner（担当者）のタグを付けておくと、Cost Explorer でタグごとに費用を分けたり、AWS Backup の対象をタグで指定したりできる。タグの付け忘れは、AWS Organizations のタグポリシーや AWS Config のルールで検出できる。");
  D.table(s, [
    ["種類", "規則", "例"],
    ["VPC", "{環境}-vpc", "prod-vpc・stg-vpc"],
    ["サブネット", "{環境}-{層}-{AZ}", "prod-public-1a・prod-app-1c・prod-db-1a"],
    ["ルートテーブル", "{環境}-{層}-rt", "prod-public-rt・prod-app-rt・prod-db-rt"],
    ["セキュリティグループ", "{用途}-sg", "alb-sg・web-sg・db-sg"],
    ["EC2・Auto Scaling", "{用途}-{AZ} / {用途}-asg", "web-1a・web-asg・web-lt"],
    ["RDS", "{システム名}-db", "shop-db"],
  ], { x: 0.6, y: 1.85, w: 7.2, colW: [2.1, 2.4, 2.7], size: 13, rowH: 0.6, boldFirst: true });
  D.table(s, [
    ["タグのキー", "値の例", "使いみち"],
    ["Name", "web-1a", "画面での表示名"],
    ["Env", "prod / stg / dev", "環境ごとの費用・権限"],
    ["Project", "shop", "案件ごとの費用"],
    ["Owner", "tanaka", "「これは誰の？」"],
    ["Backup", "daily", "AWS Backup の対象"],
  ], { x: 8.05, y: 1.85, w: 4.68, colW: [1.3, 1.6, 1.78], size: 13, rowH: 0.6, boldFirst: true });
  await D.callout(s, "タグはリソースを作るときに付ける（起動テンプレートや IaC に書いておく）。**後からまとめて付けるのは大変**", { x: 0.6, y: 6.25, w: 12.13, h: 0.6, kind: "tip" });

  // ========== 02 ==========
  D.section("02", "Day 0：アカウントの初期設定", "何かを作る前に、アカウントを守る・お金を見張る・操作を記録する");

  s = D.slide("アカウントを作ったら最初にやること", "この6つは**どの案件でも最初に**行う。サンドボックスの A-1〜A-3 がこの手順",
    "ルートユーザーは MFA を付けたら、請求の設定などルートにしかできない作業のとき以外は使わない。管理者用の IAM ユーザー（会社なら IAM Identity Center のユーザー）を作って、以後の作業はそちらで行う。CloudTrail はイベント履歴で90日分は見られるが、証跡を作って S3 に保存しないと長期の記録が残らない。");
  await D.steps(s, [
    { n: "1", t: "ルートに MFA", d: "ルートユーザーに MFA を設定し、アクセスキーは作らない（あれば削除）", color: "accent4" },
    { n: "2", t: "予算アラート", d: "AWS Budgets で月額予算（例：30 USD・80% で通知）。Cost Anomaly Detection も", color: "accent1" },
    { n: "3", t: "管理者ユーザー", d: "グループ Admins（AdministratorAccess）に admin01 を入れ、MFA を設定して切り替える", color: "accent5" },
    { n: "4", t: "操作ログ", d: "CloudTrail の証跡（全リージョン・S3 に保存・ログファイルの検証を有効）", color: "accent2" },
    { n: "5", t: "脅威検出", d: "GuardDuty を有効化（必要なら Security Hub・IAM Access Analyzer も）", color: "accent4" },
    { n: "6", t: "既定の安全設定", d: "S3 のブロックパブリックアクセス（アカウント単位）・EBS の既定の暗号化・代替の連絡先", color: "accent1" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.7, gap: 0.12, titleW: 2.2, size: 14 });

  s = D.slide("IAM の設計", "**人はグループ、サーバーはロール**。権限は最小限から始め、足りなければ足す",
    "管理者は Admins、開発者は Developers（PowerUserAccess など）、閲覧だけの人は ReadOnly のようにグループを作り、ユーザーはグループに入れる。サーバー（EC2）に付けるロールは、Session Manager に必要な AmazonSSMManagedInstanceCore と、アプリが使う S3 バケットへの権限だけにする。会社で複数のアカウントを使うなら、IAM ユーザーではなく IAM Identity Center の権限セットで同じことを行う。");
  D.table(s, [
    ["名前", "種類", "付けるポリシー", "使う人・もの"],
    ["Admins", "グループ", "AdministratorAccess", "インフラの管理者（admin01）"],
    ["Developers", "グループ", "PowerUserAccess（IAM の操作はできない）", "開発者"],
    ["ReadOnly", "グループ", "ReadOnlyAccess", "監査・閲覧だけの人"],
    ["ec2-web-role", "ロール（EC2）", "AmazonSSMManagedInstanceCore＋S3 の特定バケット", "Web サーバー（web-lt で付ける）"],
    ["backup-role", "ロール（AWS Backup）", "AWSBackupServiceRolePolicyForBackup", "AWS Backup（既定のロールでも可）"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.0, 2.1, 4.6, 3.43], size: 13, rowH: 0.6, boldFirst: true });
  await D.cards(s, [
    { title: "MFA を必須に", body: "管理者は必ず MFA。MFA なしでは操作できないポリシーにすることも", color: "accent4", titleColor: "accent4" },
    { title: "アクセスキーは最後の手段", body: "CLI は CloudShell や IAM Identity Center の一時的な認証で使う", color: "accent1", titleColor: "accent1" },
    { title: "サーバーに管理者権限を付けない", body: "AdministratorAccess のロールが乗っ取られると、アカウント全体を操作される", color: "accent5", titleColor: "accent5" },
  ], { x: 0.6, y: 5.6, w: 12.13, h: 1.25, cols: 3, size: 12, titleSize: 14, titleH: 0.32 });

  // ========== 03 ==========
  D.section("03", "ネットワーク", "IP を設計し、VPC → サブネット → 出入口 → ルート → SG の順に作る");

  s = D.slide("IP アドレスの設計", "VPC は **/16**、サブネットは **/24** が定番。**3つ目の数字で層と AZ がわかる**ように割り当てる",
    "10.0.1.x と 10.0.2.x がパブリック、10.0.11.x と 10.0.12.x がアプリ、10.0.21.x と 10.0.22.x が DB、のように規則を決めておくと、IP アドレスを見ただけで層と AZ がわかる。将来 AZ を増やす・コンテナ用のサブネットを足すことを考えて、番号を空けておく。社内ネットワークや他の VPC（検証環境の 10.1.0.0/16 など）と重ならないように、全社の IP アドレス台帳で管理する。");
  D.table(s, [
    ["サブネット", "CIDR", "AZ", "ルートテーブル", "置くもの"],
    [{ t: "prod-public-1a", b: true, color: "accent2" }, "10.0.1.0/24", "ap-northeast-1a", "prod-public-rt（→ IGW）", "ALB・NAT ゲートウェイ"],
    [{ t: "prod-public-1c", b: true, color: "accent2" }, "10.0.2.0/24", "ap-northeast-1c", "prod-public-rt（→ IGW）", "ALB"],
    [{ t: "prod-app-1a", b: true, color: "accent5" }, "10.0.11.0/24", "ap-northeast-1a", "prod-app-rt（→ NAT）", "EC2（web-asg）"],
    [{ t: "prod-app-1c", b: true, color: "accent5" }, "10.0.12.0/24", "ap-northeast-1c", "prod-app-rt（→ NAT）", "EC2（web-asg）"],
    [{ t: "prod-db-1a", b: true, color: "accent5" }, "10.0.21.0/24", "ap-northeast-1a", "prod-db-rt（local のみ）", "RDS（プライマリ）"],
    [{ t: "prod-db-1c", b: true, color: "accent5" }, "10.0.22.0/24", "ap-northeast-1c", "prod-db-rt（local のみ）", "RDS（スタンバイ）"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 1.9, 2.3, 3.0, 2.53], size: 14, rowH: 0.5 });
  await D.cards(s, [
    { title: "VPC は /16", body: "65,536 個。後から広げるのは面倒なので大きめに", color: "accent1", titleColor: "accent1" },
    { title: "サブネットは /24", body: "251 個使える（5 個は AWS の予約）", color: "accent2", titleColor: "accent2" },
    { title: "重ならないこと", body: "社内・他の VPC・検証環境と CIDR を分ける", color: "accent4", titleColor: "accent4" },
  ], { x: 0.6, y: 5.6, w: 12.13, h: 1.25, cols: 3, size: 12, titleSize: 14, titleH: 0.32 });

  s = D.slide("ネットワークの構築手順", "**VPC → サブネット → IGW → ルートテーブル → NAT → SG** の順。サンドボックスの N-1〜N-5",
    "「VPC など」を選ぶと VPC・サブネット・IGW・NAT・ルートテーブルを一度に作れるウィザードもあるが、最初は部品の意味を理解するために1つずつ作る。よくある間違いは、メインルートテーブルに 0.0.0.0/0 → IGW を追加してしまい、関連付けていないサブネットが全部パブリックになること。専用のルートテーブルを作って明示的に関連付ける。");
  await D.steps(s, [
    { n: "1", t: "VPC を作る", d: "prod-vpc・10.0.0.0/16。DNS ホスト名を有効にする", color: "accent5" },
    { n: "2", t: "サブネット × 6", d: "パブリック・アプリ・DB を 1a と 1c に（前のページの表）", color: "accent5" },
    { n: "3", t: "IGW をアタッチ", d: "作っただけでは「Detached」。prod-vpc にアタッチする", color: "accent2" },
    { n: "4", t: "パブリックのルート", d: "prod-public-rt に 0.0.0.0/0 → IGW、public-1a・1c を関連付け", color: "accent2" },
    { n: "5", t: "NAT ゲートウェイ", d: "prod-public-1a に作り Elastic IP を付ける（プライベートに置かない）", color: "accent1" },
    { n: "6", t: "プライベートのルート", d: "prod-app-rt に 0.0.0.0/0 → NAT、prod-db-rt は local のみ。それぞれ関連付け", color: "accent1" },
    { n: "7", t: "確認", d: "app から外へ出られる・db には外への経路がない（リソースマップで確認）", color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.62, gap: 0.09, titleW: 2.6, size: 14 });

  s = D.slide("CLI で書くと", "同じ作業をコマンドにすると、**手順書にそのまま貼れて、何度でも同じように作れる**",
    "CloudShell（マネジメントコンソールの右上のアイコン）を使うと、ログイン中のユーザーの権限で AWS CLI がすぐ使える。--query と --output text で ID だけを取り出して変数に入れると、次のコマンドにつなげやすい。実際の現場では、ここからさらに CloudFormation や Terraform のテンプレートにして管理する（後の章）。");
  D.code(s, `# VPC
VPC=$(aws ec2 create-vpc --cidr-block 10.0.0.0/16 \\
  --tag-specifications 'ResourceType=vpc,Tags=[{Key=Name,Value=prod-vpc}]' \\
  --query Vpc.VpcId --output text)
aws ec2 modify-vpc-attribute --vpc-id $VPC --enable-dns-hostnames '{"Value":true}'

# サブネット（1つ目。残りも同じ形で）
PUB1A=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.0.1.0/24 \\
  --availability-zone ap-northeast-1a --query Subnet.SubnetId --output text)

# インターネットゲートウェイ
IGW=$(aws ec2 create-internet-gateway --query InternetGateway.InternetGatewayId --output text)
aws ec2 attach-internet-gateway --internet-gateway-id $IGW --vpc-id $VPC

# パブリック用のルートテーブル
RT=$(aws ec2 create-route-table --vpc-id $VPC --query RouteTable.RouteTableId --output text)
aws ec2 create-route --route-table-id $RT --destination-cidr-block 0.0.0.0/0 --gateway-id $IGW
aws ec2 associate-route-table --route-table-id $RT --subnet-id $PUB1A

# NAT ゲートウェイ（Elastic IP を割り当ててから）
EIP=$(aws ec2 allocate-address --domain vpc --query AllocationId --output text)
aws ec2 create-nat-gateway --subnet-id $PUB1A --allocation-id $EIP`, { x: 0.6, y: 1.85, w: 12.13, h: 5.0, size: 12, title: "AWS CLI（CloudShell で実行）" });

  s = D.slide("セキュリティグループの設計", "**alb-sg → web-sg → db-sg** の順に、送信元を SG で指定して必要なポートだけ開ける",
    "セキュリティグループはステートフルなので、アウトバウンドは既定（すべて許可）のままでよい（厳しくする場合は宛先を絞る）。Session Manager を使うので SSH（22）は開けない。HTTPS で公開する場合は alb-sg に 443 を追加し、ALB に ACM の証明書を付ける。ルールには説明（Description）を書いておくと、後から見た人が目的を理解できる。");
  D.table(s, [
    ["SG", "インバウンドのルール", "送信元", "付ける先", "説明"],
    [{ t: "alb-sg", b: true, color: "accent5" }, "HTTP 80（・HTTPS 443）", "0.0.0.0/0", "web-alb", "インターネットから ALB へ"],
    [{ t: "web-sg", b: true, color: "accent1" }, "HTTP 80", "alb-sg", "web-lt（EC2）", "ALB からだけ Web サーバーへ"],
    [{ t: "db-sg", b: true, color: "accent2" }, "MySQL/Aurora 3306", "web-sg", "shop-db（RDS）", "Web サーバーからだけ DB へ"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.5, 2.9, 1.8, 2.3, 3.63], size: 14, rowH: 0.62 });
  const ch = [["インターネット", "accent3"], ["alb-sg\n（web-alb）", "accent5"], ["web-sg\n（EC2）", "accent1"], ["db-sg\n（shop-db）", "accent2"]];
  ch.forEach(([t, c], i) => {
    const x = 0.6 + i * 3.15;
    D.box(s, x, 4.7, 2.5, 0.95, t, { fill: c, color: "bg1", bold: true, size: 15 });
    if (i < ch.length - 1) { arrow(D, s, x + 2.55, 5.17, x + 3.1, 5.17, { color: "accent3", width: 2 }); D.text(s, ["80", "80", "3306"][i], { x: x + 2.5, y: 4.75, w: 0.65, h: 0.35, size: 13, bold: true, color: ["accent5", "accent1", "accent2"][i], align: "center", margin: 0 }); }
  });
  await D.callout(s, "やってはいけない：web-sg に **0.0.0.0/0** を許可する・**22番**を開ける・db-sg の送信元を **IP アドレス**で書く（Auto Scaling で IP が変わると漏れる）", { x: 0.6, y: 6.0, w: 12.13, h: 0.85, kind: "warn" });

  // ========== 04 ==========
  D.section("04", "サーバー（EC2・ALB・Auto Scaling）", "ロール → 1台で確認 → ALB で公開 → 起動テンプレートと Auto Scaling で量産");

  s = D.slide("EC2 の設計パラメータ", "**プライベートサブネット・パブリック IP なし・キーペアなし・IMDSv2 必須・EBS 暗号化**が今の定番",
    "AMI は Amazon Linux 2023 の最新を使う（Systems Manager のパラメータ /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 で常に最新の ID が取れる）。IMDSv2 を必須にすると、インスタンスメタデータの取得にトークンが必要になり、SSRF という攻撃で認証情報を盗まれるリスクを減らせる。まず web-1a を1台手で作り、動作を確かめてから起動テンプレートにする。");
  D.table(s, [
    ["項目", "値", "理由"],
    ["名前", "web-1a", "命名規則（用途-AZ）"],
    ["AMI", "Amazon Linux 2023（最新）", "Amazon Linux 2 は2026年6月にサポート終了"],
    ["インスタンスタイプ", "t3.micro（本番は負荷を見て m7i.large など）", "小さく始めて CloudWatch を見て調整"],
    ["キーペア", "なし", "Session Manager で入るので SSH 鍵は不要"],
    ["VPC・サブネット", "prod-vpc・prod-app-1a", "既定のままだとデフォルト VPC に置かれるので注意"],
    ["パブリック IP", "自動割り当てを無効", "外から直接届かないように。外へは NAT 経由"],
    ["セキュリティグループ", "web-sg", "ALB からの 80 だけ"],
    ["IAM インスタンスプロファイル", "ec2-web-role", "Session Manager と S3 の権限"],
    ["ストレージ", "gp3 8GB・暗号化", "AL2023 の既定サイズ。暗号化は既定で有効にしておく"],
    ["メタデータ", "IMDSv2 を必須（HttpTokens=required）", "認証情報の不正取得を防ぐ"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.9, 4.4, 4.83], size: 13, rowH: 0.455, boldFirst: true });

  s = D.slide("ユーザーデータ：起動時に自動で構築する", "初回起動時に root で実行されるスクリプト。**Web サーバーの導入をここに書けば、何台作っても同じになる**",
    "ユーザーデータは cloud-init が初回起動時に1回だけ実行する（物理編③で手で行った作業を自動化するイメージ）。実行のログは /var/log/cloud-init-output.log に残るので、うまく動かないときはここを見る。dnf でパッケージを入れるには、プライベートサブネットから外へ出る経路（NAT か S3 のゲートウェイエンドポイント）が必要。");
  D.code(s, `#!/bin/bash
dnf install -y httpd                       # Apache を入れる
TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token \\
  -H "X-aws-ec2-metadata-token-ttl-seconds: 300")       # IMDSv2 のトークン
AZ=$(curl -s -H "X-aws-ec2-metadata-token: $TOKEN" \\
  http://169.254.169.254/latest/meta-data/placement/availability-zone)
echo "<h1>Hello from $(hostname) ($AZ)</h1>" > /var/www/html/index.html
systemctl enable --now httpd               # 起動して自動起動も有効に`, { x: 0.6, y: 1.85, w: 7.6, h: 3.2, size: 12, title: "ユーザーデータ（web-1a・web-lt に設定）" });
  D.code(s, `$ sudo tail /var/log/cloud-init-output.log   # 実行結果
$ systemctl status httpd                     # 起動しているか
$ curl -I http://localhost/                  # 200 OK か`, { x: 0.6, y: 5.25, w: 7.6, h: 1.6, size: 12, title: "うまく動かないときの確認" });
  await D.cards(s, [
    { title: "どのサーバーにも同じ構築", body: "Auto Scaling で増えた台も、起動テンプレートのユーザーデータで自動で同じ状態になる", color: "accent1", titleColor: "accent1" },
    { title: "AMI に焼くか、毎回入れるか", body: "起動を速くしたい・外へ出られない環境なら、構築済みの AMI（ゴールデンイメージ）を作る", color: "accent5", titleColor: "accent5" },
    { title: "秘密情報は書かない", body: "ユーザーデータはメタデータから読める。パスワードは Secrets Manager から取得する", color: "accent4", titleColor: "accent4" },
  ], { x: 8.45, y: 1.85, w: 4.28, h: 5.0, cols: 1, size: 12, titleSize: 14, titleH: 0.55 });

  s = D.slide("Session Manager でサーバーに入って確かめる", "コンソールの「接続」→ Session Manager。**sh-5.2$ のプロンプト**で ssm-user として入り、sudo で作業する",
    "Session Manager の最初のシェルは sh で、ユーザーは ssm-user（sudo できる）。bash と打てばいつものプロンプトになる。「オンラインにならない」ときは、IAM ロールが付いているか、NAT などの外への経路があるかを確認する。ec2-metadata コマンドは Amazon Linux に入っていて、インスタンス ID や AZ をすぐ確認できる。");
  D.code(s, `sh-5.2$ whoami
ssm-user
sh-5.2$ bash                                   # いつものシェルへ
[ssm-user@ip-10-0-11-25 ~]$ sudo -i            # root で作業するとき
[root@ip-10-0-11-25 ~]# curl -I http://localhost/
HTTP/1.1 200 OK                                # Web サーバーが動いている
[root@ip-10-0-11-25 ~]# curl https://checkip.amazonaws.com
52.68.xxx.xxx                                  # 外から見える IP = NAT の EIP
[root@ip-10-0-11-25 ~]# ec2-metadata -i -z
instance-id: i-0abc1234def567890
placement: ap-northeast-1a
[root@ip-10-0-11-25 ~]# dnf check-update        # リポジトリに届くか`, { x: 0.6, y: 1.85, w: 7.9, h: 5.0, size: 12, title: "Session Manager のシェル" });
  await D.cards(s, [
    { icon: "FaCircleCheck", title: "確かめること", body: ["httpd が 200 を返す", "外へ出られる（NAT の EIP が見える）", "dnf が使える", "AZ・インスタンス ID"], color: "accent2", layout: "row" },
    { icon: "FaTriangleExclamation", title: "つながらないとき", body: ["IAM ロール（SSM の権限）", "NAT・VPC エンドポイント", "SSM エージェントの起動"], color: "accent4", layout: "row" },
  ], { x: 8.75, y: 1.85, w: 3.98, h: 5.0, cols: 1, size: 12, titleSize: 14, iconSize: 0.4, gapP: 4 });

  s = D.slide("Amazon Linux 2023 で変わること", "サーバー編の Rocky Linux（RHEL 系）とほぼ同じだが、**クラウド向けに既定が違う**ところがある",
    "Amazon Linux 2023（AL2023）は Fedora をもとにした RHEL 系の OS で、dnf・systemd など基本の操作はサーバー編と同じ。ファイアウォールはセキュリティグループが担うため firewalld は既定で入っていない。ログは rsyslog ではなく journald なので、/var/log/messages の代わりに journalctl を使う。時刻は Amazon Time Sync Service（169.254.169.123）に chrony で同期している。");
  D.table(s, [
    ["項目", "Rocky Linux（サーバー編）", "Amazon Linux 2023"],
    ["パッケージ", "dnf", "dnf（同じ）。リポジトリは AWS が提供"],
    ["既定のユーザー", "インストール時に作成", "ec2-user（Session Manager では ssm-user）"],
    ["ファイアウォール", "firewalld が有効", "既定では入っていない → セキュリティグループで制御"],
    ["SELinux", "enforcing", "permissive（記録のみ）が既定"],
    ["ログ", "/var/log/messages（rsyslog）", "journalctl（journald）。rsyslog は既定で入っていない"],
    ["ネットワーク設定", "NetworkManager（nmcli）", "systemd-networkd。IP は DHCP で自動（VPC が割り当て）"],
    ["時刻同期", "chrony（社内 NTP）", "chrony → 169.254.169.123（Amazon Time Sync）"],
    ["MySQL クライアント", "dnf install mysql", "dnf install mariadb105"],
    ["初期構築", "キックスタート・手作業", "cloud-init（ユーザーデータ）"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.5, 4.0, 5.63], size: 13, rowH: 0.5, boldFirst: true });

  s = D.slide("ALB とターゲットグループ", "**ターゲットグループ（どこへ送るか・どう確かめるか）**を作ってから、**ALB（入口）**を作ってつなぐ",
    "ALB を作るには2つ以上の AZ のサブネットが必要。ヘルスチェックに合格（healthy）したターゲットにだけ通信が振り分けられる。unhealthy の理由はターゲットグループの「ターゲット」タブに表示される（Target.Timeout ならセキュリティグループ、403・404 ならファイルがない、など）。正常なターゲットが0台になると、ALB はすべてのターゲットに送る（フェイルオープン）。");
  await D.steps(s, [
    { n: "1", t: "ターゲットグループ", d: "web-tg：インスタンス・HTTP:80・prod-vpc・ヘルスチェック / に web-1a を登録", color: "accent5" },
    { n: "2", t: "ALB", d: "web-alb：インターネット向け・prod-public-1a と 1c・alb-sg", color: "accent5" },
    { n: "3", t: "リスナー", d: "HTTP:80 → web-tg に転送（本番は HTTPS:443＋ACM、80 は 443 へリダイレクト）", color: "accent1" },
    { n: "4", t: "確認", d: "ターゲットが healthy → ALB の DNS 名をブラウザで開いてページが出る", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.6, gap: 0.08, titleW: 2.5, size: 13 });
  D.table(s, [
    ["エラー", "意味", "よくある原因"],
    ["502 Bad Gateway", "ターゲットが接続を拒否・不正な応答", "httpd が止まっている、ポートが違う"],
    ["503 Service Unavailable", "送れるターゲットがない", "ターゲットが未登録、ALB の AZ とターゲットの AZ が合わない"],
    ["504 Gateway Timeout", "ターゲットから応答がない", "web-sg が alb-sg からの 80 を許可していない"],
  ], { x: 0.6, y: 4.65, w: 12.13, colW: [2.9, 3.9, 5.33], size: 13, rowH: 0.52, boldFirst: true });

  s = D.slide("起動テンプレートと Auto Scaling", "web-1a で確かめた設定を**起動テンプレート web-lt** にし、**web-asg** が2つの AZ に台数を保つ",
    "起動テンプレートにはサブネットを書かず、Auto Scaling グループ側で prod-app-1a と 1c を選ぶ。ヘルスチェックの種類を ELB にすると、Web が応答しない台も入れ替え対象になる。ターゲット追跡のスケーリングポリシー（平均 CPU 50%）を付けると、負荷に合わせて台数が増減する。手で作った web-1a は Auto Scaling の台数に含まれないので、確認が終わったら停止・終了してよい。");
  D.table(s, [
    ["web-lt", "起動テンプレートの値"],
    ["AMI・タイプ", "Amazon Linux 2023・t3.micro"],
    ["SG・ロール", "web-sg・ec2-web-role"],
    ["ユーザーデータ", "httpd を入れる（前のページ）"],
    ["メタデータ・EBS", "IMDSv2 必須・gp3 暗号化"],
    ["タグ", "Name・Env・Backup=daily"],
  ], { x: 0.6, y: 1.85, w: 5.9, colW: [2.4, 3.5], size: 13, rowH: 0.52, boldFirst: true });
  D.table(s, [
    ["web-asg", "Auto Scaling グループの値"],
    ["サブネット", "prod-app-1a・prod-app-1c"],
    ["台数", "最小 2・希望 2・最大 4"],
    ["ロードバランサー", "web-tg に登録"],
    ["ヘルスチェック", "ELB（猶予期間 300 秒）"],
    ["スケーリング", "ターゲット追跡：平均 CPU 50%"],
  ], { x: 6.83, y: 1.85, w: 5.9, colW: [2.6, 3.3], size: 13, rowH: 0.52, boldFirst: true });
  await D.flow(s, [
    { t: "1台を終了してみる", d: "web-asg のインスタンスを1台、手で終了", icon: "FaPowerOff", color: "accent4" },
    { t: "台数が足りないと検知", d: "希望 2 に対して 1 台", icon: "FaMagnifyingGlass", color: "accent5" },
    { t: "新しい台を起動", d: "web-lt から自動で起動・ユーザーデータで構築", icon: "FaRotate", color: "accent1" },
    { t: "healthy で元どおり", d: "web-tg に自動登録。利用者は気づかない", icon: "FaCircleCheck", color: "accent2" },
  ], { x: 0.6, y: 5.25, w: 12.13, h: 1.6, size: 12, titleH: 0.4 });

  // ========== 05 ==========
  D.section("05", "DB・ストレージ・運用設計", "RDS・S3・CloudFront を作り、監視とバックアップを仕組みにする");

  s = D.slide("RDS の構築", "**DB サブネットグループ**（置いてよい場所）を先に作り、**マルチ AZ・非公開・db-sg** で作る",
    "DB サブネットグループは「この DB をどのサブネットに置いてよいか」のリストで、2つ以上の AZ が必要。マスターパスワードは Secrets Manager で管理する設定にすると、パスワードを人が持たずに済み、自動で更新もできる。作成には10分ほどかかる。エンドポイント（shop-db.xxxx.ap-northeast-1.rds.amazonaws.com）は「接続とセキュリティ」タブに表示される。");
  D.table(s, [
    ["項目", "値", "メモ"],
    ["DB サブネットグループ", "prod-db-subnets（prod-db-1a・1c）", "2つ以上の AZ が必要"],
    ["エンジン・バージョン", "MySQL 8.4", "8.0 は2026年7月に標準サポート終了"],
    ["識別子・初期 DB 名", "shop-db・shop", "命名規則に合わせる"],
    ["インスタンスクラス", "db.t3.micro（本番は db.m7g など）", "後から変更できる（再起動あり）"],
    ["配置", "マルチ AZ（スタンバイを別 AZ に）", "障害時に自動フェイルオーバー"],
    ["接続", "パブリックアクセスなし・db-sg", "Web サーバーからだけ"],
    ["認証情報", "Secrets Manager で管理", "パスワードを人が持たない・自動更新"],
    ["ストレージ", "gp3・暗号化（KMS）", "作成後に暗号化はできないので最初に"],
    ["バックアップ", "自動バックアップ 7日・削除保護 有効", "任意の時点に復元できる"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.8, 4.4, 4.93], size: 13, rowH: 0.5, boldFirst: true });

  s = D.slide("EC2 から RDS につないで確かめる", "RDS は **ping に応答しない**。`nc -zv` でポートに届くかを確かめ、`mysql` でつなぐ",
    "Amazon Linux 2023 の MySQL クライアントは mariadb105 パッケージで入る。つながらないときは症状で切り分ける：タイムアウト（応答なし）ならセキュリティグループ（db-sg が web-sg からの 3306 を許可しているか）、Access denied ならユーザー名とパスワード、Unknown host ならエンドポイントの書き間違い。Secrets Manager のパスワードは、コンソールのシークレットの画面で確認できる。");
  D.code(s, `[root@ip-10-0-11-25 ~]# dnf install -y mariadb105 nmap-ncat
[root@ip-10-0-11-25 ~]# EP=shop-db.xxxx.ap-northeast-1.rds.amazonaws.com
[root@ip-10-0-11-25 ~]# nc -zv $EP 3306
Ncat: Connected to 10.0.21.87:3306.          # 届いた（SG は OK）
[root@ip-10-0-11-25 ~]# mysql -h $EP -u admin -p
Enter password:                               # Secrets Manager の値
MySQL [(none)]> USE shop;
MySQL [shop]> CREATE TABLE items (id INT PRIMARY KEY, name VARCHAR(50));
MySQL [shop]> INSERT INTO items VALUES (1, 'apple');
MySQL [shop]> SELECT * FROM items;`, { x: 0.6, y: 1.85, w: 8.1, h: 3.7, size: 12, title: "web-1a（Session Manager）から" });
  D.table(s, [
    ["症状", "疑うところ"],
    ["タイムアウト", "db-sg（送信元 web-sg・3306）"],
    ["Access denied", "ユーザー名・パスワード"],
    ["Unknown host", "エンドポイント名"],
    ["切り替え中", "フェイルオーバーは1〜2分"],
  ], { x: 8.95, y: 1.85, w: 3.78, colW: [1.5, 2.28], size: 12, rowH: 0.6, boldFirst: true });
  await D.callout(s, "フェイルオーバーのテスト：`aws rds reboot-db-instance --db-instance-identifier shop-db --force-failover`。エンドポイント名は同じまま、プライマリが 1c に移る。アプリが**再接続できるか**も確かめる", { x: 0.6, y: 5.75, w: 12.13, h: 1.1, kind: "info" });

  s = D.slide("S3 と CloudFront を設定する", "S3 は**非公開のまま**使い、EC2 からはロールで、利用者には **CloudFront（OAC）** 経由で届ける",
    "バケット名は全世界で一意なので、会社名や日付を入れる。ブロックパブリックアクセスは4つとも有効のまま。EC2 から使うには、ec2-web-role にそのバケットへの権限を足す（演習では AmazonS3FullAccess、本番はバケットを絞ったポリシー）。S3 のゲートウェイエンドポイントを作ると、NAT を通らずに S3 に届き、NAT のデータ処理料金も節約できる。CloudFront を作ると、OAC 用のバケットポリシーが表示されるので、S3 のバケットポリシーに貼り付ける。");
  await D.steps(s, [
    { n: "1", t: "バケットを作る", d: "一意の名前・ブロックパブリックアクセス有効・SSE-S3（既定）", color: "accent2" },
    { n: "2", t: "保護の設定", d: "バージョニング有効・ライフサイクル（古い版を30日で削除など）", color: "accent2" },
    { n: "3", t: "EC2 から使う", d: "ec2-web-role に権限 → aws s3 cp でアップロード", color: "accent1" },
    { n: "4", t: "CloudFront", d: "オリジン＝バケット・OAC・既定のオブジェクト index.html", color: "accent5" },
    { n: "5", t: "確認", d: "CloudFront の URL → 200、S3 の URL を直接 → 403", color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 7.2, rowH: 0.66, gap: 0.08, titleW: 1.75, size: 12 });
  D.code(s, `$ aws s3 cp app.log s3://shop-assets-1128/logs/
upload: ./app.log to s3://shop-assets-1128/logs/app.log
$ aws s3 ls s3://shop-assets-1128/logs/
2026-11-28 16:40:12   2048 app.log`, { x: 8.05, y: 1.85, w: 4.68, h: 2.1, size: 10, title: "EC2 から（ロールの権限で）" });
  D.table(s, [
    ["よくあるエラー", "原因"],
    ["AccessDenied（EC2 から）", "ロールに S3 の権限がない"],
    ["BucketAlreadyExists", "名前がほかで使われている"],
    ["403（CloudFront）", "バケットポリシー未設定"],
  ], { x: 8.05, y: 4.15, w: 4.68, colW: [2.35, 2.33], size: 12, rowH: 0.55, boldFirst: true });

  s = D.slide("監視の設計", "**何を・どのしきい値で・誰に知らせるか**を表にする。通知が多すぎると無視されるので、本当に対応が必要なものだけ",
    "EC2 の標準メトリクスは5分間隔（詳細モニタリングを有効にすると1分間隔）。メモリとディスクの使用率は CloudWatch エージェントを入れないと取れない。アラームは「何分続いたら」を決めて、一時的な揺れで鳴らないようにする。通知先は SNS トピック（ops-alerts）にまとめ、メールやチャットを購読させる。メールの購読は、届いた確認メールのリンクを押すまで有効にならない。");
  D.table(s, [
    ["対象", "メトリクス", "しきい値", "通知・動作"],
    ["web-asg（EC2）", "CPUUtilization（平均）", "80% 以上が 5分 × 2回", "ops-alerts にメール"],
    ["EC2", "StatusCheckFailed", "1 以上", "通知・自動復旧"],
    ["EC2（エージェント）", "メモリ・ディスク使用率", "90% 以上", "ops-alerts にメール"],
    ["web-alb", "HTTPCode_Target_5XX_Count", "1分に 10 件以上", "ops-alerts にメール"],
    ["web-tg", "UnHealthyHostCount", "1 以上が 5分", "ops-alerts にメール"],
    ["shop-db", "CPUUtilization・FreeStorageSpace", "80% 以上・残り 10% 以下", "ops-alerts にメール"],
    ["アカウント", "Budgets（予測額）", "月額予算の 80%", "管理者にメール"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 3.6, 3.0, 3.13], size: 13, rowH: 0.5, boldFirst: true });
  await D.callout(s, "アラームは**わざと鳴らして確かめる**：Session Manager で `stress-ng --cpu 2 --timeout 600` をかけ、メールが届くか、Auto Scaling が台数を増やすかを見る（サンドボックスの M-1）", { x: 0.6, y: 6.1, w: 12.13, h: 0.75, kind: "tip" });

  s = D.slide("バックアップとパッチの設計", "バックアップは **AWS Backup** で自動化して**復元を確かめる**。パッチは **Patch Manager** で計画的に",
    "RDS の自動バックアップは最大35日で、任意の時点への復元ができる。それより長く残したい・別リージョン（大阪）にコピーしたい・EC2 の EBS もまとめて管理したい、といった場合は AWS Backup を使う。リソースの割り当てをタグ（Backup=daily）で指定すると、後から作ったサーバーもタグを付けるだけで対象に入る。パッチは Systems Manager の Patch Manager でメンテナンスウィンドウを決めて適用する。Auto Scaling の Web サーバーは、パッチ済みの新しい AMI に入れ替える方法もある。");
  D.table(s, [
    ["対象", "方法", "頻度・保持", "復元の確認"],
    ["shop-db（RDS）", "自動バックアップ＋AWS Backup daily-backup", "毎日・35日（月次は1年など）", "別名で復元して中身を確認"],
    ["EC2（EBS）", "AWS Backup（タグ Backup=daily）", "毎日・35日", "復元した AMI から起動"],
    ["S3", "バージョニング・（必要なら）レプリケーション", "古い版は30日で削除", "前の版を取り出す"],
    ["設定・構成", "IaC テンプレートを Git で管理", "変更のたび", "検証環境に作れるか"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.2, 4.4, 2.8, 2.73], size: 13, rowH: 0.58, boldFirst: true });
  D.table(s, [
    ["パッチの種類", "やり方"],
    ["OS（手で作った EC2）", "Patch Manager・メンテナンスウィンドウ（例：毎月第2水曜の夜）"],
    ["OS（Auto Scaling）", "新しい AMI で起動テンプレートを更新 → インスタンスの更新で1台ずつ入れ替え"],
    ["RDS", "マイナーバージョンの自動アップグレード・メンテナンスウィンドウ"],
  ], { x: 0.6, y: 4.95, w: 12.13, colW: [3.0, 9.13], size: 13, rowH: 0.47, boldFirst: true });

  // ========== 06 ==========
  D.section("06", "IaC・テスト・後片付け", "作った構成をコードにし、テストで確かめ、使い終わったら正しい順番で消す");

  s = D.slide("手作業から IaC へ", "画面で作った構成を**テンプレート（コード）**にすると、同じ構成を検証環境に何度でも作れ、消すのも一発",
    "CloudFormation の IaC ジェネレーターを使うと、画面で作った既存のリソースからテンプレートを作れる。テンプレートにパラメータ（環境名・CIDR）を持たせれば、同じテンプレートから本番（prod）と検証（stg）を作り分けられる。スタックで作ったリソースを画面で手変更すると「ドリフト（ずれ）」になるので、変更はテンプレート側で行い、変更セットで差分を確認してから反映する。");
  await D.flow(s, [
    { t: "画面で作る", d: "まず手で作り、動きを理解する", icon: "FaHandshake", color: "accent3" },
    { t: "テンプレート化", d: "IaC ジェネレーターで既存の構成から YAML を作る", icon: "FaFileLines", color: "accent1" },
    { t: "パラメータ化", d: "EnvName・VpcCidr を変えられるように", icon: "FaSliders", color: "accent5" },
    { t: "スタックを作る", d: "stg-network を EnvName=stg で作る", icon: "FaLayerGroup", color: "accent2" },
    { t: "削除もまとめて", d: "スタックを削除すると全部消える", icon: "FaTrashCan", color: "accent4" },
  ], { x: 0.6, y: 1.9, w: 12.13, h: 2.4, size: 12 });
  D.table(s, [
    ["よさ", "説明"],
    ["再現できる", "本番と同じ構成の検証環境を、手順ミスなく作れる"],
    ["レビューできる", "変更をコードの差分で確認でき、Git に履歴が残る"],
    ["消し忘れない", "スタックごと削除。検証が終わったら消して費用を止める"],
    ["設計書と一致する", "テンプレートが最新の設計書の役割も果たす"],
  ], { x: 0.6, y: 4.55, w: 12.13, colW: [2.6, 9.53], size: 13, rowH: 0.46, boldFirst: true });

  s = D.slide("CloudFormation テンプレートの例", "**Parameters**（変えたい値）・**Resources**（作るもの）・**Outputs**（作った結果）の3つで書く",
    "!Ref はパラメータや別のリソースの ID を参照し、!Sub は文字列に値を埋め込み、!Select と !GetAZs で AZ を選ぶ。このテンプレートを EnvName=prod・VpcCidr=10.0.0.0/16 で作れば本番、EnvName=stg・VpcCidr=10.1.0.0/16 で作れば検証環境になる。CLI なら aws cloudformation deploy --template-file network.yaml --stack-name stg-network --parameter-overrides EnvName=stg VpcCidr=10.1.0.0/16 で作れる。");
  D.code(s, `AWSTemplateFormatVersion: "2010-09-09"
Parameters:
  EnvName: { Type: String, Default: stg }
  VpcCidr: { Type: String, Default: 10.1.0.0/16 }
Resources:
  Vpc:
    Type: AWS::EC2::VPC
    Properties:
      CidrBlock: !Ref VpcCidr
      EnableDnsHostnames: true
      Tags: [{ Key: Name, Value: !Sub "\${EnvName}-vpc" }]
  PublicSubnet1a:
    Type: AWS::EC2::Subnet
    Properties:
      VpcId: !Ref Vpc
      CidrBlock: !Select [0, !Cidr [!Ref VpcCidr, 256, 8]]   # 10.1.0.0/24
      AvailabilityZone: !Select [0, !GetAZs ""]
      Tags: [{ Key: Name, Value: !Sub "\${EnvName}-public-1a" }]
  # ……ほかのサブネット・IGW・ルートテーブルも同じように書く
Outputs:
  VpcId: { Value: !Ref Vpc }`, { x: 0.6, y: 1.85, w: 8.2, h: 5.0, size: 11, title: "network.yaml（抜粋）" });
  await D.cards(s, [
    { title: "Parameters", body: "環境ごとに変えたい値。作るときに指定する", color: "accent5", titleColor: "accent5" },
    { title: "Resources", body: "作るリソース。Type と Properties を書く。依存関係は自動で解決", color: "accent1", titleColor: "accent1" },
    { title: "Outputs", body: "作った ID など。ほかのスタックから参照できる", color: "accent2", titleColor: "accent2" },
    { title: "変更セット", body: "反映前に「何が作られ・変わり・消えるか」を確認", color: "accent4", titleColor: "accent4" },
  ], { x: 9.05, y: 1.85, w: 3.68, h: 5.0, cols: 1, size: 12, titleSize: 14, titleH: 0.32, gapY: 0.15 });

  s = D.slide("テスト項目", "「作った」ではなく「**要件どおりに動き、壊れても戻る**」ことを確かめる。期待値はパラメータシートと要件から",
    "クラウドでは障害テストを本番と同じ構成の環境で気軽に行える。AZ 障害は、1つの AZ の EC2 をすべて停止する・RDS を強制フェイルオーバーするなどで模擬する。AWS Fault Injection Service（FIS）を使うと、障害を計画的に起こす実験を自動化できる。性能テストは、本番と同じインスタンスタイプで、Auto Scaling が増えるまでの時間も含めて測る。");
  D.table(s, [
    ["種類", "テスト内容", "期待する結果"],
    ["単体", "各サブネットの経路、SG のルール、EC2 の httpd、RDS への接続", "設計どおりの値・通信だけが通る"],
    ["結合", "ブラウザ → ALB → EC2 → RDS、CloudFront → S3", "ページ表示・データの読み書きができる"],
    ["障害（サーバー）", "web-asg のインスタンスを1台終了", "数分で自動で置き換わり、サービスは継続"],
    ["障害（AZ）", "1a の EC2 をすべて停止・RDS を強制フェイルオーバー", "1c で継続。DB は1〜2分で切り替わり再接続できる"],
    ["性能", "負荷ツールで同時 500 人相当のアクセス", "応答 2 秒以内、Auto Scaling で台数が増える"],
    ["セキュリティ", "EC2・RDS にインターネットから直接接続を試す、S3 の URL を直接開く", "どれも届かない・403"],
    ["運用", "アラームを鳴らす、バックアップから復元する、パッチを適用する", "通知が届く・復元できる・手順どおりに終わる"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.0, 5.6, 4.53], size: 13, rowH: 0.6, boldFirst: true });

  s = D.slide("障害の切り分け", "**症状 → どの層か → どの設定か**の順に絞る。AWS では原因の多くが **SG・ルートテーブル・IAM** のどれか",
    "サンドボックスの T-1〜T-4 は、現場でよくあるこれらの障害を再現している。切り分けには、ターゲットグループのヘルスステータスの詳細、VPC フローログ（通信が ACCEPT か REJECT か）、Reachability Analyzer（2点間の経路を設定から解析）、CloudTrail（誰がいつ何を変えたか）が役に立つ。「直前に何を変えたか」を CloudTrail で確認するのが近道になることも多い。");
  D.table(s, [
    ["症状", "まず見るところ", "よくある原因", "演習"],
    ["サイトが 504 Gateway Timeout", "ターゲットのヘルスステータス（Target.Timeout）", "web-sg のポートや送信元の変更ミス", "T-1"],
    ["サイトが 503", "ターゲットグループに healthy な台があるか", "ターゲット未登録・ALB とターゲットの AZ が不一致", "C-4"],
    ["サーバーで dnf が終わらない", "app のルートテーブル（0.0.0.0/0 の行き先）", "NAT ではなく IGW に向いている（パブリック IP がないので出られない）", "T-2"],
    ["アプリから DB につながらない", "db-sg の送信元・nc -zv の結果", "送信元が web-sg ではなく別の SG・IP になっている", "T-3"],
    ["Session Manager がオンラインにならない", "EC2 の IAM ロール・外への経路", "ロールが付いていない・NAT やエンドポイントがない", "C-3"],
    ["請求が想定より高い", "Cost Explorer（サービス別・リソース別）", "大きなインスタンスの放置・未使用の EIP・EBS・NAT", "T-4"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.1, 3.4, 4.73, 0.9], size: 12, rowH: 0.7, boldFirst: true });

  s = D.slide("後片付け：削除の順番", "**依存しているものから先に消す**。順番を間違えると「使用中のため削除できません（DependencyViolation）」になる",
    "Auto Scaling グループを先に消さないと、EC2 を終了しても自動で起動し直される。RDS は削除保護をオフにしてから、最終スナップショットを残すかを決めて削除する。NAT ゲートウェイを消したら Elastic IP を解放する。VPC をコンソールで削除すると、中のサブネット・ルートテーブル・IGW・セキュリティグループはまとめて消える。S3 は空にしてから削除し、CloudFront は無効化してから削除する。翌日に Cost Explorer で課金が止まったことを確認する。");
  const del = [["1", "Auto Scaling グループ", "accent1"], ["2", "ALB → ターゲットグループ", "accent5"], ["3", "EC2（手で作った web-1a）", "accent1"], ["4", "RDS（削除保護をオフ）", "accent5"], ["5", "NAT GW → Elastic IP 解放", "accent2"], ["6", "VPC（サブネット・RT・IGW・SG ごと）", "accent2"], ["7", "CloudFront 無効化 → 削除", "accent4"], ["8", "S3 を空に → 削除", "accent4"]];
  del.forEach(([n, t, c], i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 0.6 + col * 3.08, y = 1.95 + row * 1.25;
    D.rect(s, x, y, 2.85, 1.0, { fill: "bg2", round: true });
    D.rect(s, x + 0.12, y + 0.28, 0.44, 0.44, { fill: c, ellipse: true });
    D.text(s, n, { x: x + 0.12, y: y + 0.28, w: 0.44, h: 0.44, size: 14, bold: true, color: "bg1", align: "center", valign: "middle", margin: 0 });
    D.text(s, t, { x: x + 0.65, y, w: 2.12, h: 1.0, size: 13, bold: true, valign: "middle", margin: 0 });
    if (col < 3) arrow(D, s, x + 2.88, y + 0.5, x + 3.05, y + 0.5, { color: "accent3", width: 1.5 });
  });
  D.table(s, [
    ["忘れやすい残りもの", "確認する場所"],
    ["未使用の EBS ボリューム・スナップショット・AMI", "EC2 → ボリューム（available）・スナップショット・AMI"],
    ["割り当てたままの Elastic IP", "VPC → Elastic IP（関連付けなし）"],
    ["ほかのリージョンに作ったもの", "Cost Explorer をリージョン別に見る"],
    ["CloudWatch Logs・AWS Backup の復旧ポイント", "保持期間の設定・バックアップボールト"],
  ], { x: 0.6, y: 4.6, w: 12.13, colW: [5.2, 6.93], size: 13, rowH: 0.45, boldFirst: true });

  s = D.slide("サンドボックスのミッション対応表", "この資料の手順は、**AWS 構築サンドボックス**のミッションと同じ順番。読んだら手を動かして確かめる",
    "サンドボックスは本物の AWS とは別の、ブラウザだけで動く演習環境で、料金はかからない。マネジメントコンソール風の画面で操作し、Session Manager のシェルでは Amazon Linux 2023 のコマンドが使える。各ミッションには目標・ヒント・答えの例があり、「前提を自動で整える」で途中から始めることもできる。");
  D.table(s, [
    ["ID", "ミッション", "この資料の該当ページ"],
    ["A-1〜A-3", "ルート MFA・予算、管理者ユーザー、CloudTrail・GuardDuty", "アカウントを作ったら最初にやること・IAM の設計"],
    ["N-1〜N-5", "VPC、サブネット × 6、IGW とパブリックのルート、NAT、SG 3層", "IP アドレスの設計・ネットワークの構築手順・SG の設計"],
    ["C-1〜C-3", "IAM ロール、Web サーバー（ユーザーデータ）、Session Manager", "EC2 の設計・ユーザーデータ・Session Manager"],
    ["C-4・C-5", "ALB で公開、起動テンプレートと Auto Scaling", "ALB とターゲットグループ・起動テンプレートと Auto Scaling"],
    ["D-1〜D-4", "RDS マルチ AZ、EC2 から接続、S3、S3＋CloudFront", "RDS の構築・EC2 から RDS・S3 と CloudFront"],
    ["M-1〜M-3", "CloudWatch アラームとメール、AWS Backup、IaC", "監視の設計・バックアップ・IaC"],
    ["T-1〜T-4", "504・dnf が終わらない・DB につながらない・請求が高い", "障害の切り分け"],
    ["F-1", "全部片付ける", "後片付け：削除の順番"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.45, 5.9, 4.78], size: 12, rowH: 0.52, boldFirst: true });

  s = D.slide("まとめ", "AWS の構築は「**決める → 作る → 確かめる → コードにする → 片付ける**」。サーバー編と同じ流れを、より速く回せる");
  await D.cards(s, [
    { icon: "FaClipboardList", title: "要件の数字から設計", body: "可用性・性能・費用を決め、パラメータシートに全部の値を書く", color: "accent1" },
    { icon: "FaShieldHalved", title: "Day 0 を最初に", body: "ルート MFA・Budgets・管理者ユーザー・CloudTrail・GuardDuty", color: "accent4" },
    { icon: "FaNetworkWired", title: "ネットワークは規則で", body: "/16 と /24、層と AZ がわかる番号。ルートと SG は3層で", color: "accent2" },
    { icon: "FaServer", title: "サーバーは使い捨て", body: "ユーザーデータ・起動テンプレート・Auto Scaling。入るのは Session Manager", color: "accent5" },
    { icon: "FaBell", title: "運用は仕組みにする", body: "アラーム → SNS、AWS Backup、Patch Manager。鳴らして・戻して確かめる", color: "accent1" },
    { icon: "FaCode", title: "最後はコードと片付け", body: "IaC で再現・削除。依存の順に消し、翌日に費用を確認", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.1, cols: 3, size: 13, titleSize: 15 });
  await D.callout(s, "次の一歩：**AWS 構築サンドボックス**で A-1 から F-1 まで通してから、無料プランの実アカウントで同じ構成を作り、その日のうちに片付ける", { x: 0.6, y: 6.1, w: 12.13, h: 0.75, kind: "tip", icon: "FaTerminal" });
};
