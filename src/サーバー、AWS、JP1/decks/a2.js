// AWS 編 ② 概念と主要サービス
const { awsMap } = require("./aws-common");
const { frame, node, svc, arrow, legend } = require("./aws-draw");

module.exports = async (D) => {
  let s;
  D.titleSlide({
    series: "AWS 編 ②",
    title: "概念と主要サービス",
    subtitle: "リージョンと AZ、IAM、VPC、EC2、S3、RDS、監視とセキュリティ、構築の道具まで。サーバー編の知識と対応させて理解する",
  });

  s = D.slide("このシリーズの全体像", "②では、構成（③）と構築（④）で使う**部品をひとつずつ**理解する");
  await awsMap(D, s, "a2");

  s = D.slide("この資料で学ぶこと", "AWS の基本は「**どこに（リージョン）・誰が（IAM）・どんな網に（VPC）・何を置くか（EC2・S3・RDS）**」");
  await D.steps(s, [
    { n: "01", t: "グローバルインフラ", d: "リージョン・アベイラビリティゾーン・エッジロケーション、リージョンの選び方" },
    { n: "02", t: "アカウントと IAM", d: "ルートユーザー、IAM ユーザー・グループ・ロール・ポリシー、マルチアカウント" },
    { n: "03", t: "ネットワーク", d: "VPC・サブネット・ルートテーブル・IGW・NAT・SG・NACL・エンドポイント・接続・DNS・負荷分散" },
    { n: "04", t: "コンピューティング", d: "EC2・インスタンスタイプ・EBS・Auto Scaling、Lambda、コンテナ（ECS・Fargate・EKS）" },
    { n: "05", t: "ストレージと DB", d: "S3・EBS・EFS の使い分け、RDS・Aurora・DynamoDB" },
    { n: "06", t: "運用・セキュリティ・道具", d: "CloudWatch・CloudTrail・GuardDuty・KMS・Systems Manager、CLI と IaC" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.72, gap: 0.1, titleW: 2.9 });

  // ========== 01 ==========
  D.section("01", "グローバルインフラ", "リージョン・アベイラビリティゾーン（AZ）・エッジロケーション。AWS の「場所」の考え方");

  s = D.slide("リージョン・AZ・エッジロケーション", "**リージョン**の中に複数の **AZ**、AZ は1つ以上のデータセンター。**エッジ**は利用者の近くで配信する拠点",
    "リージョンは互いに独立していて、基本的にデータは利用者が選んだリージョンの外へ勝手に出ていかない。AZ は1つ以上のデータセンターの集まりで、電源・冷却・ネットワークが独立しており、同じリージョンの AZ どうしは高速・低遅延の回線でつながる。エッジロケーションは CloudFront や Route 53 が使う配信拠点で、リージョンよりずっと数が多い。");
  frame(D, s, 0.6, 1.9, 7.6, 4.9, "AWS クラウド", "cloud", { size: 13 });
  frame(D, s, 0.85, 2.35, 5.0, 4.25, "リージョン：ap-northeast-1（東京）", "region", { size: 12 });
  ["ap-northeast-1a", "ap-northeast-1c", "ap-northeast-1d"].forEach((az, i) => {
    const x = 1.05 + i * 1.6;
    frame(D, s, x, 2.8, 1.45, 3.0, "AZ\n" + az.slice(-2), "az", { size: 11, align: "center" });
    for (let k = 0; k < 2; k++) D.box(s, x + 0.15, 3.5 + k * 1.05, 1.15, 0.85, "DC", { fill: "accent3", color: "bg1", bold: true, size: 13 });
  });
  D.text(s, "AZ 間は低遅延の専用線（同期レプリケーションができる距離）", { x: 1.05, y: 5.9, w: 4.7, h: 0.55, size: 11, color: "accent3", margin: 0 });
  frame(D, s, 6.05, 2.35, 1.95, 1.9, "大阪 ap-northeast-3", "region", { size: 10 });
  D.text(s, "AZ × 3\nDR 先として使う", { x: 6.15, y: 2.8, w: 1.75, h: 1.3, size: 12, align: "center", valign: "middle", margin: 0 });
  frame(D, s, 6.05, 4.45, 1.95, 2.15, "エッジロケーション", "plain", { size: 10 });
  D.text(s, "世界の主要都市に多数\nCloudFront・Route 53", { x: 6.15, y: 4.9, w: 1.75, h: 1.5, size: 12, align: "center", valign: "middle", margin: 0 });
  D.table(s, [
    ["単位", "例", "障害への備え"],
    ["リージョン", "ap-northeast-1", "広域災害 → 別リージョンへ（DR）"],
    ["AZ", "ap-northeast-1a", "DC 障害 → 2つ以上の AZ に分散（基本）"],
    ["DC", "見えない", "AWS が管理"],
  ], { x: 8.45, y: 1.9, w: 4.28, colW: [1.2, 1.5, 1.58], size: 12, rowH: 0.75, boldFirst: true });
  await D.callout(s, "AZ の名前（1a・1c）は**アカウントごとに対応する実際の場所が違う**ことがある。アカウントをまたいで揃えるときは AZ ID（apne1-az1 など）で確認", { x: 8.45, y: 5.1, w: 4.28, h: 1.7, kind: "info", size: 12 });

  s = D.slide("リージョンの選び方とグローバルサービス", "日本の業務システムはまず**東京**。法令・遅延・サービスの有無・料金で決め、DR は**大阪**が定番",
    "ほとんどのサービスはリージョンごとに独立して作る（リージョナルサービス）が、IAM や Route 53、CloudFront のように全リージョン共通のサービス（グローバルサービス）もある。CloudFront に付ける SSL/TLS 証明書（ACM）や CloudFront 用の WAF はバージニア北部（us-east-1）で作る決まりがあるので、構築時に迷いやすい。");
  await D.cards(s, [
    { icon: "FaLandmark", title: "法令・社内規定", body: "個人情報や金融データは国内に置く、などの決まりを最初に確認", color: "accent1" },
    { icon: "FaGaugeHigh", title: "遅延（レイテンシ）", body: "利用者に近いほど速い。日本の利用者なら東京か大阪", color: "accent2" },
    { icon: "FaListCheck", title: "サービスの有無", body: "新しいサービスや機能は us-east-1 から始まり、東京・大阪に後から来ることがある", color: "accent5" },
    { icon: "FaCoins", title: "料金", body: "同じサービスでもリージョンで単価が違う。東京は米国より少し高め", color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.45, cols: 4, size: 13, titleSize: 15 });
  D.table(s, [
    ["種類", "サービスの例", "注意点"],
    ["リージョナル", "EC2・VPC・RDS・S3（バケットはリージョンに作る）・Lambda", "画面右上のリージョンを確認。違うリージョンで作ると「消えた」ように見える"],
    ["グローバル", "IAM・Route 53・CloudFront・Organizations", "リージョンを選ばない。権限や DNS はアカウント全体に効く"],
    ["us-east-1 で作るもの", "CloudFront 用の ACM 証明書・CloudFront 用 WAF・請求関連のメトリクス", "東京で作っても CloudFront から選べない"],
  ], { x: 0.6, y: 4.5, w: 12.13, colW: [2.2, 4.8, 5.13], size: 13, rowH: 0.58, boldFirst: true });

  // ========== 02 ==========
  D.section("02", "アカウントと IAM", "AWS を「誰が」「何を」できるようにするか。すべての構築は IAM から始まる");

  s = D.slide("ルートユーザーと IAM", "**ルートユーザーは金庫の鍵**。普段は使わず、権限を絞った IAM ユーザーやロールで作業する",
    "AWS アカウントを作ったときのメールアドレスでログインするのがルートユーザーで、請求情報やアカウントの解約を含むすべての操作ができる。乗っ取られると取り返しがつかないため、MFA（多要素認証）を設定してアクセスキーは作らず、普段は使わない。日常の作業は IAM（Identity and Access Management）で作ったユーザー、または IAM Identity Center のユーザーで行う。IAM は無料で使える。");
  D.box(s, 0.6, 1.9, 3.3, 1.2, "ルートユーザー\n（メールアドレスでログイン）", { fill: "accent4", color: "bg1", bold: true, size: 14 });
  D.text(s, ["MFA を必ず設定", "アクセスキーは作らない", "請求・解約など一部の操作だけで使う"], { x: 0.6, y: 3.2, w: 3.3, h: 1.2, size: 13 });
  arrow(D, s, 4.0, 2.5, 4.6, 2.5, { color: "accent3", width: 2 });
  const iam = [["IAM ユーザー", "人がログインに使う。パスワード・MFA・アクセスキー", "FaUser", "accent1"], ["IAM グループ", "ユーザーをまとめて権限を付ける（例：Admins・Developers）", "FaUsers", "accent2"], ["IAM ロール", "EC2・Lambda や別アカウントが一時的に借りる権限。キー不要", "FaIdCard", "accent5"], ["IAM ポリシー", "「何を許可するか」を書いた JSON。上の3つに付ける", "FaFileLines", "accent4"]];
  for (let i = 0; i < iam.length; i++) {
    const [t, d, ic, c] = iam[i];
    const y = 1.9 + i * 0.9;
    D.rect(s, 4.7, y, 8.03, 0.78, { fill: "bg2", round: true, radius: 0.06 });
    await D.icon(s, ic, 4.85, y + 0.14, 0.5, c);
    D.text(s, t, { x: 5.5, y, w: 2.0, h: 0.78, size: 15, bold: true, valign: "middle", margin: 0 });
    D.text(s, d, { x: 7.5, y, w: 5.1, h: 0.78, size: 13, valign: "middle", margin: 0 });
  }
  D.table(s, [
    ["オンプレミスで言うと", "AWS"],
    ["Active Directory のユーザー・グループ", "IAM ユーザー・グループ（会社では IAM Identity Center が主流）"],
    ["サービスアカウント・sudo の設定", "IAM ロール・ポリシー"],
  ], { x: 0.6, y: 5.7, w: 12.13, colW: [4.5, 7.63], size: 13, rowH: 0.42, boldFirst: true });

  s = D.slide("IAM ポリシーの読み方", "ポリシーは「**何を（Action）・どれに（Resource）・どんな条件で**」許可・拒否するかを書いた JSON",
    "評価のルールは、何も書かれていなければ拒否（暗黙の拒否）、Allow があれば許可、ただし明示的な Deny が1つでもあれば Allow より優先して拒否、の3つ。AWS が用意した管理ポリシー（AmazonS3ReadOnlyAccess、AmazonSSMManagedInstanceCore など）を使うことも多いが、本番では必要な操作だけを許可する「最小権限」に絞っていく。");
  D.code(s, `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",                 # 許可する
      "Action": ["s3:GetObject", "s3:PutObject"],   # 何を
      "Resource": "arn:aws:s3:::shop-assets-123/*", # どれに
      "Condition": {                     # 条件（任意）
        "IpAddress": { "aws:SourceIp": "203.0.113.0/24" }
      }
    }
  ]
}`, { x: 0.6, y: 1.9, w: 7.0, h: 4.3, size: 13, title: "例：特定のバケットの読み書きだけを許可" });
  D.text(s, "評価の順番", { x: 7.9, y: 1.9, w: 4.8, h: 0.4, size: 16, bold: true, margin: 0 });
  await D.steps(s, [
    { n: "1", t: "明示的な Deny", d: "1つでもあれば拒否（最優先）", color: "accent4" },
    { n: "2", t: "Allow がある", d: "許可される", color: "accent2" },
    { n: "3", t: "何もない", d: "拒否（暗黙の拒否）", color: "accent3" },
  ], { x: 7.9, y: 2.35, w: 4.83, rowH: 0.56, gap: 0.08, titleW: 1.75, size: 13 });
  D.table(s, [
    ["用語", "意味"],
    ["ARN", "リソースを一意に表す名前（arn:aws:s3:::バケット名 など）"],
    ["最小権限", "必要な操作だけを許可する原則"],
    ["管理ポリシー", "AWS が用意した部品。まずはこれを組み合わせる"],
  ], { x: 7.9, y: 4.4, w: 4.83, colW: [1.35, 3.48], size: 12, rowH: 0.5, boldFirst: true });

  s = D.slide("ロールと一時的な認証情報", "サーバーやプログラムには**アクセスキーを置かず、IAM ロールを付ける**。キーは自動で発行・更新される",
    "EC2 に IAM ロールを付ける（インスタンスプロファイル）と、EC2 の中のプログラムや AWS CLI は、インスタンスメタデータ（IMDS）から数時間で期限切れになる一時的な認証情報を自動で取得して使う。アクセスキーをファイルに書かなくてよいので、漏えいの心配がない。IMDS は必ずトークンが必要な IMDSv2 を使う設定にする。人の場合も、IAM Identity Center でログインすれば一時的な認証情報で作業できる。");
  await node(D, s, 0.7, 2.2, "EC2\n（web-1a）", "FaServer", "accent1", { w: 1.5 });
  D.box(s, 3.0, 2.0, 3.0, 0.9, "IAM ロール\nec2-web-role", { fill: "accent5", color: "bg1", bold: true, size: 14 });
  D.box(s, 3.0, 3.15, 3.0, 0.9, "ポリシー\nAmazonSSMManagedInstanceCore\nS3 読み取り", { fill: "bg2", bold: true, size: 10 });
  arrow(D, s, 4.5, 2.9, 4.5, 3.15, { color: "accent3" });
  arrow(D, s, 2.25, 2.45, 2.95, 2.45, { color: "accent5", width: 2 });
  D.text(s, "付ける", { x: 2.25, y: 2.05, w: 0.7, h: 0.3, size: 11, color: "accent5", bold: true, margin: 0, align: "center" });
  await node(D, s, 7.0, 2.2, "S3・Systems\nManager など", "FaCloud", "accent2", { w: 1.5 });
  arrow(D, s, 6.05, 2.45, 7.35, 2.45, { color: "accent2", width: 2 });
  D.text(s, "一時的な\n認証情報で", { x: 6.05, y: 2.55, w: 1.0, h: 0.5, size: 10, color: "accent2", bold: true, margin: 0, align: "center" });
  D.code(s, `$ aws sts get-caller-identity       # EC2 の中で実行
{
  "Arn": "arn:aws:sts::123456789012:assumed-role/ec2-web-role/i-0abc..."
}                                    # ロールで動いている`, { x: 0.6, y: 4.4, w: 7.9, h: 1.6, size: 12 });
  await D.cards(s, [
    { title: "ロールを使う場面", body: ["EC2・Lambda・ECS タスクに権限を付ける", "別のアカウントの操作（スイッチロール）", "外部の ID（社内の認証基盤）でログイン"], color: "accent5", titleColor: "accent5" },
    { title: "アクセスキーの扱い", body: ["なるべく作らない", "作るなら定期的に更新・使わなければ削除", "Git・設定ファイルに書かない"], color: "accent4", titleColor: "accent4" },
  ], { x: 8.8, y: 1.9, w: 3.93, h: 4.9, cols: 1, size: 13, titleSize: 15, gapP: 5 });
  D.text(s, "アクセスキー不要。漏えいしても数時間で無効になる", { x: 0.6, y: 6.15, w: 7.9, h: 0.5, size: 13, bold: true, color: "accent2", margin: 0 });

  s = D.slide("マルチアカウントと IAM Identity Center", "会社では**用途ごとにアカウントを分ける**のが定番。Organizations でまとめ、Identity Center でログイン",
    "1つのアカウントに本番も開発も入れると、権限の分け方が難しく、開発者の操作ミスが本番に影響するおそれがある。AWS Organizations でアカウントをまとめると、請求を一本化でき、SCP（サービスコントロールポリシー）で「このアカウントでは東京と大阪以外を使わせない」といった上限をかけられる。AWS Control Tower を使うと、推奨の構成（ログ集約用・監査用アカウントなど）を自動で作れる。");
  D.box(s, 0.6, 1.95, 3.0, 0.75, "管理アカウント\n（Organizations）", { fill: "text2", color: "bg1", bold: true, size: 13 });
  const ous = [["Security OU", ["ログ保管", "監査"], "accent4"], ["本番 OU", ["prod"], "accent1"], ["開発 OU", ["stg", "dev"], "accent2"], ["Sandbox OU", ["個人の検証"], "accent5"]];
  ous.forEach(([t, accs, c], i) => {
    const x = 0.6 + i * 1.95;
    D.box(s, x, 3.1, 1.8, 0.55, t, { fill: c, color: "bg1", bold: true, size: 12 });
    accs.forEach((a, k) => D.box(s, x + 0.1, 3.8 + k * 0.6, 1.6, 0.48, a, { fill: "bg2", line: c, size: 12, bold: true }));
    arrow(D, s, 2.1, 2.7, x + 0.9, 3.08, { color: "accent3", width: 1.25 });
  });
  D.box(s, 0.6, 5.35, 7.65, 0.6, "IAM Identity Center：社員は1回ログインして、権限セットでアカウントを選んで使う", { fill: "accent5", fillT: 80, bold: true, size: 13 });
  D.box(s, 0.6, 6.05, 7.65, 0.6, "SCP：OU ごとに「できることの上限」を決める（例：使えるリージョンを制限）", { fill: "accent4", fillT: 82, bold: true, size: 13 });
  await D.cards(s, [
    { icon: "FaSitemap", title: "AWS Organizations", body: "アカウントを OU（組織単位）でまとめ、請求を一本化。SCP で上限を決める", color: "accent1" },
    { icon: "FaIdCard", title: "IAM Identity Center", body: "人のログインを1か所に。権限セットを割り当てて各アカウントに入る", color: "accent5" },
    { icon: "FaListCheck", title: "AWS Control Tower", body: "推奨のマルチアカウント構成とガードレールを自動で用意する", color: "accent2" },
  ], { x: 8.5, y: 1.9, w: 4.23, h: 4.9, cols: 1, size: 13, titleSize: 15, layout: "row", iconSize: 0.45 });

  // ========== 03 ==========
  D.section("03", "ネットワーク", "VPC は AWS の中に作る自分専用の社内 LAN。サブネット・経路・出入口・ファイアウォールを設計する");

  s = D.slide("VPC の全体像", "VPC の中を**サブネット**で区切り、**ルートテーブル**で出口を決め、**セキュリティグループ**で通信を絞る",
    "VPC（Virtual Private Cloud）はリージョンの中に作る論理的に分離されたネットワークで、10.0.0.0/16 のように IP アドレスの範囲（CIDR）を決めて作る。サブネットは AZ ごとに作る VPC の中の区画。インターネットと直接やり取りするものはパブリックサブネット、外から直接触れさせないものはプライベートサブネットに置く。図は③④とサンドボックスで作る構成。");
  D.text(s, "インターネット", { x: 0.6, y: 1.8, w: 1.6, h: 0.32, size: 11, bold: true, color: "accent3", margin: 0 });
  frame(D, s, 0.6, 2.2, 9.0, 4.65, "VPC：prod-vpc（10.0.0.0/16）", "vpc", { size: 12 });
  const azs = ["AZ：ap-northeast-1a", "AZ：ap-northeast-1c"];
  const tiers = [["パブリック", "pub", "10.0.1.0/24", "10.0.2.0/24"], ["プライベート（アプリ）", "priv", "10.0.11.0/24", "10.0.12.0/24"], ["プライベート（DB）", "db", "10.0.21.0/24", "10.0.22.0/24"]];
  for (let a = 0; a < 2; a++) {
    const ax = 1.75 + a * 3.9;
    frame(D, s, ax, 2.55, 3.75, 4.2, azs[a], "az", { size: 11 });
    for (let t = 0; t < 3; t++) {
      const [tn, kind, c1, c2] = tiers[t];
      const ty = 2.9 + t * 1.27;
      frame(D, s, ax + 0.12, ty, 3.51, 1.15, tn + "  " + (a ? c2 : c1), kind, { size: 10 });
    }
    svc(D, s, ax + 0.3, 3.3, 1.3, 0.58, "NAT GW", "accent2", { size: 11 });
    svc(D, s, ax + 1.95, 3.3, 1.5, 0.58, "ALB（ノード）", "accent5", { size: 11 });
    svc(D, s, ax + 0.3, 4.57, 1.6, 0.58, "EC2 web-1" + (a ? "c" : "a"), "accent1", { size: 11 });
    svc(D, s, ax + 0.3, 5.84, 1.95, 0.58, "RDS " + (a ? "スタンバイ" : "プライマリ"), "accent5", { size: 11, fillT: a ? 40 : 0 });
  }
  D.box(s, 0.75, 2.9, 0.85, 1.15, "IGW", { fill: "accent2", color: "bg1", bold: true, size: 12 });
  arrow(D, s, 1.17, 2.12, 1.17, 2.88, { color: "accent3", both: true });
  D.table(s, [
    ["部品", "役割"],
    ["サブネット", "AZ ごとの区画。用途で分ける"],
    ["IGW", "VPC とインターネットの出入口"],
    ["NAT GW", "プライベートから外へ出るだけの出口"],
    ["ルートテーブル", "サブネットごとの道案内"],
    ["SG", "リソースごとのファイアウォール"],
    ["ALB", "2つの AZ にまたがって置く"],
  ], { x: 9.8, y: 2.2, w: 2.93, colW: [1.32, 1.61], size: 11, rowH: 0.66, boldFirst: true });

  s = D.slide("サブネットとルートテーブル", "**パブリックかプライベートかは、ルートテーブルで決まる**。0.0.0.0/0 の行き先が IGW ならパブリック",
    "どのルートテーブルにも VPC 内への経路（local）が自動で入り、消せない。0.0.0.0/0（それ以外のすべての宛先）を IGW に向けるとパブリックサブネット、NAT ゲートウェイに向けると「外へは出られるが外からは入れない」プライベートサブネット、どこにも向けなければ VPC の外と通信できない隔離されたサブネットになる。各サブネットでは先頭4つと最後の1つ、計5つの IP アドレスが AWS の予約で使えない。");
  D.table(s, [
    ["ルートテーブル", "宛先", "ターゲット", "付けるサブネット", "結果"],
    [{ t: "prod-public-rt", b: true }, "10.0.0.0/16\n0.0.0.0/0", "local\nigw-xxxx（IGW）", "パブリック 1a・1c", "インターネットと直接通信（ALB・NAT を置く）"],
    [{ t: "prod-app-rt", b: true }, "10.0.0.0/16\n0.0.0.0/0", "local\nnat-xxxx（NAT GW）", "アプリ 1a・1c", "外へ出られる（dnf update）が、外からは入れない"],
    [{ t: "prod-db-rt", b: true }, "10.0.0.0/16", "local", "DB 1a・1c", "VPC 内だけ。インターネットとは通信しない"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.1, 1.8, 2.5, 2.2, 3.53], size: 13, rowH: 0.78 });
  D.text(s, "/24 のサブネット（256個）で使える IP アドレス", { x: 0.6, y: 5.15, w: 6, h: 0.4, size: 15, bold: true, margin: 0 });
  const ips = [["10.0.1.0", "ネットワーク"], ["10.0.1.1", "VPC ルーター"], ["10.0.1.2", "DNS"], ["10.0.1.3", "予約"], ["10.0.1.4〜.254", "使える（251個）"], ["10.0.1.255", "予約"]];
  ips.forEach(([a, b], i) => {
    const x = 0.6 + i * 2.03, ok = i === 4;
    D.box(s, x, 5.6, 1.93, 0.55, a, { fill: ok ? "accent2" : "accent3", color: "bg1", bold: true, size: 12 });
    D.text(s, b, { x, y: 6.2, w: 1.93, h: 0.35, size: 12, align: "center", bold: ok, color: ok ? "accent2" : "text1", margin: 0 });
  });

  s = D.slide("NAT ゲートウェイ", "プライベートサブネットのサーバーが**外へ出るためだけ**の出口。外からの接続は受けない",
    "プライベートサブネットの EC2 がパッケージの更新（dnf update）や外部の API を呼ぶときに、送信元の IP アドレスを NAT ゲートウェイのパブリック IP（Elastic IP）に変換して外へ出す。これまでの NAT ゲートウェイは AZ ごとに作る（ゾーン NAT ゲートウェイ）必要があり、1つだけだとその AZ の障害で全 AZ のサーバーが外へ出られなくなった。2025年11月に、VPC に1つ作ればリージョンの複数の AZ をまたいで動くリージョナル NAT ゲートウェイが登場した。");
  await D.cards(s, [
    { icon: "FaRoute", title: "ゾーン NAT ゲートウェイ（従来）", body: ["パブリックサブネットに作り、Elastic IP を付ける", "AZ ごとに1つずつ置くのが本番の定番", "1つで済ませると安いが、その AZ の障害で全滅", "サンドボックスでもこちらを作る"], color: "accent2" },
    { icon: "FaEarthAsia", title: "リージョナル NAT ゲートウェイ（2025年11月〜）", body: ["VPC に1つ作れば、複数の AZ をまたいで動く", "AZ ごとに作って管理する手間が減る", "パブリックサブネットがなくても作れる", "新しいので、対応状況や料金はドキュメントで確認"], color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 7.6, h: 4.95, cols: 1, size: 13, titleSize: 15, gapP: 5, layout: "row", iconSize: 0.45 });
  D.table(s, [
    ["よくある疑問", "答え"],
    ["NAT はなぜ高い？", "1時間あたり約 $0.062 ＋ 通信 1GB あたり約 $0.062（東京）。使わなくても時間でかかる"],
    ["NAT なしで更新したい", "S3 なら無料のゲートウェイエンドポイント、AWS のサービスならインターフェイスエンドポイントで代用できる"],
    ["外から入れないのはなぜ？", "NAT は内側から始まった通信の返事だけを通すため"],
  ], { x: 8.45, y: 1.85, w: 4.28, colW: [1.5, 2.78], size: 12, rowH: 1.2, boldFirst: true });

  s = D.slide("セキュリティグループと NACL", "主役は**セキュリティグループ（SG）**。NACL はサブネット単位の追加の柵として、必要なときだけ使う",
    "SG はステートフルで、許可した通信の戻りは自動で通る。許可ルールだけを書き、書いていない通信はすべて拒否される。送信元に別の SG を指定できるので、「ALB の SG からだけ80番を許可」のように、IP アドレスが変わっても壊れないルールが書ける。NACL はステートレスなので、戻りの通信（エフェメラルポート 1024-65535）も明示的に許可する必要があり、設定ミスが起きやすい。");
  D.table(s, [
    ["", "セキュリティグループ（SG）", "ネットワーク ACL（NACL）"],
    ["付ける場所", "インスタンス・ALB・RDS など（ENI 単位）", "サブネット"],
    ["状態", "ステートフル（戻りは自動で許可）", "ステートレス（戻りも書く）"],
    ["ルール", "許可だけ", "許可と拒否"],
    ["評価", "すべてのルールを見て、どれかに合えば許可", "番号の小さい順に見て、最初に合ったもの"],
    ["既定の動き", "受信はすべて拒否、送信はすべて許可", "既定の NACL はすべて許可"],
    ["使いどころ", "基本はこれだけで制御する", "特定の IP を拒否したいなど"],
  ], { x: 0.6, y: 1.85, w: 7.1, colW: [1.5, 2.9, 2.7], size: 12, rowH: 0.58, boldFirst: true });
  D.text(s, "SG のつなぎ方（送信元に SG を指定）", { x: 8.0, y: 1.85, w: 4.7, h: 0.4, size: 15, bold: true, margin: 0 });
  const chain = [["インターネット", "0.0.0.0/0 → 443・80", "accent3"], ["alb-sg", "送信元 alb-sg → 80", "accent5"], ["web-sg", "送信元 web-sg → 3306", "accent1"], ["db-sg", "", "accent2"]];
  chain.forEach(([t, d, c], i) => {
    const y = 2.35 + i * 1.0;
    D.box(s, 8.0, y, 2.0, 0.6, t, { fill: c, color: "bg1", bold: true, size: 14 });
    if (d) { arrow(D, s, 9.0, y + 0.62, 9.0, y + 0.98, { color: c, width: 2 }); D.text(s, d, { x: 9.15, y: y + 0.6, w: 3.6, h: 0.4, size: 12, bold: true, color: c, margin: 0, valign: "middle" }); }
  });
  D.text(s, "IP アドレスではなく SG で指定するので、サーバーが増えても、IP が変わってもルールはそのまま", { x: 8.0, y: 6.1, w: 4.73, h: 0.7, size: 12, color: "accent3", margin: 0 });

  s = D.slide("VPC の外とつなぐ", "AWS のサービス・ほかの VPC・社内のデータセンター。**つなぐ相手によって使う部品が違う**",
    "VPC エンドポイントを使うと、インターネットや NAT を通らずに AWS のサービスへプライベートに接続できる。S3 と DynamoDB は無料のゲートウェイ型、それ以外（Systems Manager・ECR・Secrets Manager など）は時間課金のインターフェイス型（PrivateLink）。社内との接続は、すぐ作れるが速度が回線次第の Site-to-Site VPN と、専用線で安定した Direct Connect がある。VPC が増えたら Transit Gateway をハブにして、網の目のような接続を避ける。");
  D.table(s, [
    ["つなぐ相手", "部品", "特徴"],
    ["S3・DynamoDB", "ゲートウェイ型 VPC エンドポイント", "無料。ルートテーブルに経路が入る。NAT の通信料を減らせる"],
    ["そのほかの AWS サービス", "インターフェイス型 VPC エンドポイント", "サブネットに ENI ができる。時間課金。閉じた環境の SSM に必要"],
    ["別の VPC（少数）", "VPC ピアリング", "1対1で接続。CIDR が重なるとつなげない。数が増えると管理が大変"],
    ["別の VPC（多数）・社内", "AWS Transit Gateway", "ハブ＆スポーク型で多数の VPC と VPN・専用線をまとめる"],
    ["社内のデータセンター", "AWS Site-to-Site VPN", "ネット上の暗号化トンネル。すぐ作れて安い。2本で冗長"],
    ["社内のデータセンター", "AWS Direct Connect", "専用線。帯域と遅延が安定。開通に数週間〜。VPN を予備に"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.5, 3.75, 5.88], size: 13, rowH: 0.56, boldFirst: true });
  await D.callout(s, "VPC の CIDR は**社内ネットワークやほかの VPC と重ならないように**最初に決める。重なると後から VPN・ピアリング・Transit Gateway でつなげない", { x: 0.6, y: 6.2, w: 12.13, h: 0.65, kind: "warn" });

  s = D.slide("DNS・負荷分散・配信：Route 53・ELB・CloudFront", "利用者からの通信は、**Route 53（名前解決）→ CloudFront（配信）→ ELB（振り分け）**の順に通ることが多い",
    "Route 53 は DNS サービスで、ドメインのホストゾーンを管理する。ALB や CloudFront にはエイリアスレコードで名前を付ける（IP アドレスが変わっても追従する）。ELB は ALB（HTTP/HTTPS、パスやホスト名で振り分け）・NLB（TCP/UDP、高速、固定 IP）・GWLB（通信をファイアウォール製品に通す）の3種類。CloudFront は世界中のエッジから配信する CDN で、WAF（Web アプリケーションファイアウォール）と組み合わせて攻撃を手前で止める。");
  const flowN = [["FaUsers", "利用者", "accent3"], ["FaSignsPost", "Route 53\nshop.example.jp", "accent2"], ["FaGlobe", "CloudFront\n＋WAF・ACM", "accent5"], ["FaScaleBalanced", "ALB", "accent5"], ["FaServer", "EC2 × 2", "accent1"]];
  for (let i = 0; i < flowN.length; i++) {
    const [ic, t, c] = flowN[i];
    await node(D, s, 0.75 + i * 2.5, 1.95, t, ic, c, { w: 1.8, isz: 0.6, size: 12, lh: 0.6 });
    if (i < flowN.length - 1) arrow(D, s, 2.0 + i * 2.5, 2.25, 3.0 + i * 2.5, 2.25, { color: "accent3", width: 2 });
  }
  D.table(s, [
    ["サービス", "役割", "よく使う機能"],
    ["Route 53", "DNS（名前解決）・ドメイン登録", "エイリアスレコード、ヘルスチェックと切り替え（フェイルオーバー）、プライベートホストゾーン"],
    ["ALB", "L7 ロードバランサー", "HTTPS の終端（ACM の無料証明書）、パス・ホスト名での振り分け、ヘルスチェック"],
    ["NLB", "L4 ロードバランサー", "TCP/UDP、固定 IP（Elastic IP）、非常に高い性能"],
    ["CloudFront", "CDN（キャッシュ配信）", "エッジでのキャッシュ、S3 の非公開配信（OAC）、HTTPS 化"],
    ["AWS WAF", "Web アプリのファイアウォール", "SQL インジェクションなどを防ぐルール、IP 制限、回数制限"],
  ], { x: 0.6, y: 3.25, w: 12.13, colW: [1.8, 3.1, 7.23], size: 13, rowH: 0.6, boldFirst: true });

  // ========== 04 ==========
  D.section("04", "コンピューティング", "仮想サーバーの EC2 を中心に、自動で増減する Auto Scaling、サーバーを持たない Lambda、コンテナ");

  s = D.slide("Amazon EC2 とは", "EC2 は **AWS の上の VM**。仮想編で学んだ「テンプレートから VM を作る」と同じ流れで起動する",
    "EC2 インスタンスを起動するときは、AMI（OS イメージ）・インスタンスタイプ（CPU とメモリの組み合わせ）・ネットワーク（VPC・サブネット・SG）・ストレージ（EBS）・IAM ロール・ユーザーデータ（初回起動時に実行するスクリプト）を選ぶ。ログインは SSH のキーペアか、Systems Manager の Session Manager を使う。");
  D.table(s, [
    ["起動時に選ぶもの", "意味", "仮想編で言うと"],
    ["AMI", "OS とソフトが入ったイメージ（Amazon Linux 2023・Windows Server・RHEL など）", "VM テンプレート"],
    ["インスタンスタイプ", "vCPU とメモリの組み合わせ（t3.micro・m7i.large など）", "vCPU・メモリの割り当て"],
    ["VPC・サブネット", "どのネットワークのどの AZ に置くか", "ポートグループ（VLAN）"],
    ["セキュリティグループ", "許可する通信", "ゲスト OS の firewalld"],
    ["EBS ボリューム", "ディスク（gp3 が標準）。サイズと暗号化", "仮想ディスク（vmdk）"],
    ["IAM ロール", "インスタンスに与える AWS の権限", "（該当なし）"],
    ["ユーザーデータ", "初回起動時に実行するスクリプト（パッケージの導入など）", "キックスタート・cloud-init"],
    ["キーペア", "SSH ログイン用の鍵（Session Manager なら不要）", "SSH 鍵"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.6, 6.43, 3.1], size: 13, rowH: 0.53, boldFirst: true });

  s = D.slide("インスタンスタイプの読み方", "名前は**ファミリー・世代・特徴・サイズ**の組み合わせ。迷ったら汎用（m）か、小さければバースト（t）",
    "t 系（t3・t4g など）はバーストパフォーマンスインスタンスで、普段は低い CPU で動き、貯めた CPU クレジットを使って一時的に性能を上げる。検証や小さな Web サーバー向きだが、ずっと高負荷だとクレジットが尽きて遅くなる（unlimited モードでは追加料金で回避）。g が付く Graviton（AWS 製の Arm CPU）は同じ性能で安いことが多いが、Arm 版のソフトが必要。");
  const parts = [["m", "ファミリー", "用途", "accent1"], ["7", "世代", "大きいほど新しい", "accent2"], ["i", "特徴", "i=Intel・a=AMD\ng=Graviton", "accent5"], [".", "", "", ""], ["large", "サイズ", "nano〜48xlarge", "accent4"]];
  let px = 0.6;
  parts.forEach(([t, l, d, c]) => {
    if (t === ".") { D.text(s, ".", { x: px, y: 1.9, w: 0.35, h: 1.1, size: 54, bold: true, align: "center", margin: 0 }); px += 0.5; return; }
    const w = t.length > 2 ? 1.95 : 1.1;
    D.box(s, px, 1.95, w, 1.0, t, { fill: c, color: "bg1", bold: true, size: 40 });
    D.text(s, l, { x: px - 0.2, y: 3.05, w: w + 0.4, h: 0.35, size: 14, bold: true, align: "center", margin: 0 });
    D.text(s, d, { x: px - 0.2, y: 3.4, w: w + 0.4, h: 0.6, size: 11, color: "accent3", align: "center", margin: 0 });
    px += w + 0.25;
  });
  D.table(s, [
    ["ファミリー", "向いている用途", "例"],
    ["t（バースト）", "普段は軽い。検証・小規模 Web", "t3.micro・t4g.small"],
    ["m（汎用）", "CPU とメモリのバランス。迷ったらこれ", "m7i.large・m7g.xlarge"],
    ["c（計算）", "CPU が多い。計算・高負荷な Web", "c7i.xlarge"],
    ["r（メモリ）", "メモリが多い。DB・キャッシュ", "r7i.2xlarge"],
    ["g（GPU）", "機械学習・画像処理", "g6.xlarge"],
  ], { x: 7.4, y: 1.85, w: 5.33, colW: [1.35, 2.48, 1.5], size: 12, rowH: 0.62, boldFirst: true });
  D.table(s, [
    ["サイズ", "vCPU", "メモリ（m7i の場合）"],
    ["large", "2", "8 GiB"],
    ["xlarge", "4", "16 GiB"],
    ["2xlarge", "8", "32 GiB"],
  ], { x: 0.6, y: 4.3, w: 6.6, colW: [2.2, 1.6, 2.8], size: 13, rowH: 0.42, boldFirst: true });
  await D.callout(s, "サイズは**後から変更できる**（停止 → タイプ変更 → 起動）。最初は小さく始めて、CloudWatch で CPU やメモリを見ながら調整する", { x: 0.6, y: 6.1, w: 12.13, h: 0.72, kind: "tip" });

  s = D.slide("EC2 のライフサイクルとストレージ", "「停止」と「終了」は別物。**終了（terminate）すると EC2 は消え、ルートの EBS も既定で消える**",
    "停止（stop）中はインスタンスの料金はかからないが、EBS の料金はかかる。停止して起動するとパブリック IP アドレスは変わるため、固定したいときは Elastic IP を使う（ただし IPv4 は1個ごとに時間課金）。インスタンスストアは物理ホストに直結した高速なディスクだが、停止すると中身が消える一時的な領域。永続させたいデータは EBS か S3、EFS に置く。");
  const st = [["pending", "起動中", "accent3"], ["running", "実行中（課金）", "accent2"], ["stopping", "停止中", "accent3"], ["stopped", "停止（EBS のみ課金）", "accent5"], ["terminated", "終了（削除）", "accent4"]];
  st.forEach(([t, d, c], i) => {
    const x = 0.6 + i * 2.48;
    D.box(s, x, 1.95, 2.15, 0.7, t, { fill: c, color: "bg1", bold: true, size: 15 });
    D.text(s, d, { x, y: 2.7, w: 2.15, h: 0.35, size: 12, align: "center", margin: 0 });
    if (i < st.length - 1) arrow(D, s, x + 2.18, 2.3, x + 2.45, 2.3, { color: "accent3", width: 2 });
  });
  D.text(s, "start で running へ戻る", { x: 5.55, y: 3.05, w: 4, h: 0.3, size: 11, color: "accent5", bold: true, margin: 0 });
  D.table(s, [
    ["", "EBS", "インスタンスストア", "S3・EFS"],
    ["種類", "ブロックストレージ（ネットワーク越しのディスク）", "ホストに直結したローカルディスク", "オブジェクト・共有ファイル"],
    ["停止すると", "残る", "消える", "残る"],
    ["AZ", "1つの AZ に属する（同じ AZ の EC2 にだけ付く）", "そのホストだけ", "リージョン全体（EFS はマルチ AZ）"],
    ["バックアップ", "スナップショット（S3 に保存）→ 別 AZ で復元も", "なし（自分で退避）", "バージョニング・AWS Backup"],
    ["使いどころ", "OS とデータ（gp3 が標準、性能重視は io2）", "一時ファイル・キャッシュ", "共有・大容量・長期保管"],
  ], { x: 0.6, y: 3.5, w: 12.13, colW: [1.6, 4.2, 3.0, 3.33], size: 13, rowH: 0.55, boldFirst: true });

  s = D.slide("Auto Scaling：自動で増やす・減らす・入れ替える", "**起動テンプレート**（何を起動するか）と **Auto Scaling グループ**（何台を保つか）の2つで動く",
    "Auto Scaling グループには最小・希望・最大の台数を設定する。CPU 使用率などの目標値を決めるターゲット追跡ポリシーなら、平均 CPU 50% を保つように自動で増減する。ヘルスチェックに失敗したインスタンスは自動で終了して新しいものに入れ替えるので、台数を減らさない「自己修復」の仕組みとしても使う。ALB のヘルスチェックを使う設定（ELB ヘルスチェック）にすると、OS は動いていても Web が応答しないインスタンスも入れ替えられる。");
  D.box(s, 0.6, 1.95, 3.4, 1.65, "起動テンプレート web-lt\nAMI・タイプ・SG・ロール・\nユーザーデータ", { fill: "accent5", color: "bg1", bold: true, size: 13 });
  arrow(D, s, 4.05, 2.77, 4.6, 2.77, { color: "accent3", width: 2 });
  frame(D, s, 4.65, 1.95, 8.08, 2.6, "Auto Scaling グループ web-asg（最小 2・希望 2・最大 4）", "plain", { size: 12 });
  ["1a", "1c", "1a", "1c"].forEach((az, i) => {
    const x = 4.9 + i * 1.95, on = i < 2;
    D.box(s, x, 2.45, 1.75, 0.8, "EC2\n" + az, { fill: on ? "accent1" : "bg2", color: on ? "bg1" : "accent3", bold: true, size: 13, line: on ? null : "accent3" });
    D.text(s, on ? "通常時" : "負荷が高いとき", { x, y: 3.3, w: 1.75, h: 0.3, size: 11, align: "center", color: on ? "text1" : "accent3", margin: 0 });
  });
  D.text(s, "ALB のターゲットグループに自動で登録・解除される", { x: 4.9, y: 3.85, w: 7.6, h: 0.4, size: 12, color: "accent3", margin: 0 });
  await D.cards(s, [
    { icon: "FaUpRightAndDownLeftFromCenter", title: "スケールアウト・イン", body: "平均 CPU 50% を目標に、負荷に合わせて台数を増減（ターゲット追跡）", color: "accent1" },
    { icon: "FaHeartPulse", title: "自己修復", body: "ヘルスチェックに失敗した台を終了し、新しい台を起動して台数を保つ", color: "accent2" },
    { icon: "FaRotate", title: "入れ替え", body: "AMI を更新したら、インスタンスの更新で1台ずつ新しいものに置き換え", color: "accent5" },
  ], { x: 0.6, y: 4.8, w: 12.13, h: 2.05, cols: 3, size: 13, titleSize: 15, layout: "row", iconSize: 0.45 });

  s = D.slide("サーバーレスとコンテナ", "OS の管理まで任せたいなら **Lambda**、アプリをコンテナで動かすなら **ECS（Fargate）・EKS**",
    "AWS Lambda は、イベント（API の呼び出し、S3 へのファイル追加、時刻など）があったときだけコードを実行し、実行時間（ミリ秒単位）とリクエスト数で課金される。1回の実行は最大15分。コンテナは、アプリと必要なライブラリをまとめたイメージを ECR（コンテナレジストリ）に置き、ECS か EKS（Kubernetes）で動かす。Fargate を使うとコンテナを動かすサーバー（EC2）の管理も不要になる。");
  D.table(s, [
    ["", "EC2", "ECS on Fargate", "Lambda"],
    ["動かす単位", "サーバー（VM）", "コンテナ", "関数（コード）"],
    ["利用者が管理するもの", "OS・ミドル・アプリ", "コンテナイメージ・アプリ", "コードだけ"],
    ["課金", "起動している時間", "コンテナの vCPU・メモリ × 時間", "リクエスト数 × 実行時間"],
    ["起動の速さ", "数十秒〜分", "数十秒", "ミリ秒〜秒"],
    ["向いているもの", "既存アプリの移行・自由度が必要", "Web アプリ・API・常駐する処理", "イベント処理・小さな API・定期実行"],
    ["制限", "ほぼなし", "OS の細かい設定はできない", "最大15分・ローカルディスクは一時的"],
  ], { x: 0.6, y: 1.85, w: 8.3, colW: [2.0, 2.0, 2.15, 2.15], size: 12, rowH: 0.62, boldFirst: true });
  await D.cards(s, [
    { icon: "FaBolt", title: "AWS Lambda", body: "イベントで動く関数。使った分だけ。サーバーの管理なし", color: "accent1" },
    { icon: "FaCubes", title: "Amazon ECS", body: "AWS 独自のコンテナ管理。シンプルで現場で人気", color: "accent2" },
    { icon: "FaDocker", title: "Amazon EKS", body: "Kubernetes のマネージド版。大規模・マルチクラウド向け", color: "accent5" },
    { icon: "FaBoxesStacked", title: "Amazon ECR", body: "コンテナイメージの置き場（レジストリ）", color: "accent4" },
  ], { x: 9.15, y: 1.85, w: 3.58, h: 5.0, cols: 1, size: 12, titleSize: 14, layout: "row", iconSize: 0.4, gapY: 0.15 });

  // ========== 05 ==========
  D.section("05", "ストレージとデータベース", "置く S3・ディスクの EBS・共有の EFS。DB は RDS・Aurora・DynamoDB を使い分ける");

  s = D.slide("Amazon S3", "**容量無制限のオブジェクトストレージ**。バケットにオブジェクト（ファイル）をキーで置き、キーで取り出す",
    "S3 は 99.999999999%（イレブンナイン）の耐久性を持つように設計され、データは自動で複数の AZ に保存される。新しく作るバケットは、ブロックパブリックアクセスが有効、ACL は無効、SSE-S3 による暗号化が既定でオンになっている。バケット名は世界中で一意でなければならない。Web サイトの画像配信、ログやバックアップの保管、データ分析の置き場など用途が広い。");
  D.box(s, 0.6, 1.95, 3.8, 0.7, "バケット：shop-assets-123", { fill: "accent2", color: "bg1", bold: true, size: 14 });
  ["images/logo.png", "images/top.jpg", "logs/2026/11/28/app.log"].forEach((k, i) => D.box(s, 0.8, 2.8 + i * 0.6, 3.6, 0.5, k, { fill: "bg2", size: 12, bold: true, align: "left", margin: [0, 0.12, 0, 0.12] }));
  D.text(s, "「フォルダ」に見えるのはキーの一部（/ 区切り）", { x: 0.6, y: 4.65, w: 3.8, h: 0.35, size: 11, color: "accent3", margin: 0 });
  D.table(s, [
    ["ストレージクラス", "使いどころ"],
    ["S3 Standard", "よく使うデータ（既定）"],
    ["S3 Intelligent-Tiering", "アクセス頻度がわからない。自動で安い層へ"],
    ["S3 Standard-IA", "たまに使う（取り出しに料金）"],
    ["S3 Glacier 系", "アーカイブ。取り出しに分〜時間"],
  ], { x: 4.7, y: 1.95, w: 4.2, colW: [1.95, 2.25], size: 12, rowH: 0.6, boldFirst: true });
  await D.cards(s, [
    { title: "バージョニング", body: "上書き・削除しても前の版が残る。誤削除やランサムウェア対策", color: "accent1", titleColor: "accent1" },
    { title: "ライフサイクルルール", body: "30日後に IA へ、1年後に Glacier へ、古い版は削除、などを自動化", color: "accent2", titleColor: "accent2" },
    { title: "公開の制御", body: "ブロックパブリックアクセスとバケットポリシー。公開配信は CloudFront（OAC）経由", color: "accent4", titleColor: "accent4" },
  ], { x: 9.15, y: 1.95, w: 3.58, h: 4.9, cols: 1, size: 12, titleSize: 14, titleH: 0.32 });
  await D.callout(s, "S3 は**ファイルサーバーのように「マウントして書き換える」ものではない**。オブジェクト単位で丸ごと置く・取る（PUT・GET）API で使う", { x: 0.6, y: 5.25, w: 8.3, h: 1.0, kind: "info" });

  s = D.slide("ストレージの使い分け", "**1台のサーバーのディスクなら EBS、複数台で共有なら EFS、ファイルを置いておくなら S3**",
    "EBS は1つの EC2 に付けて使うブロックストレージ（OS のディスクやデータベースのデータ領域）。EFS は NFS で複数の EC2 から同時にマウントできる共有ファイルシステムで、容量は自動で増減する。Windows のファイルサーバーや NetApp ONTAP が必要なら Amazon FSx を使う。AWS Backup を使うと、EBS・EFS・RDS・S3 などのバックアップを1つの計画でまとめて管理できる。");
  await D.cards(s, [
    { icon: "FaHardDrive", title: "Amazon EBS", body: ["ブロック（ディスク）", "1つの EC2 に付ける", "同じ AZ のみ", "スナップショットで保護"], color: "accent1" },
    { icon: "FaFolderOpen", title: "Amazon EFS", body: ["ファイル（NFS）", "複数の EC2 で共有", "複数 AZ から使える", "容量は自動で増減"], color: "accent2" },
    { icon: "FaWindows", title: "Amazon FSx", body: ["Windows（SMB）・ONTAP など", "既存のファイルサーバーの移行", "AD と連携"], color: "accent5" },
    { icon: "FaBucket", title: "Amazon S3", body: ["オブジェクト", "容量無制限・高耐久", "API・URL でアクセス", "配信・保管・分析"], color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.0, cols: 4, size: 13, titleSize: 15, gapP: 4 });
  D.table(s, [
    ["オンプレミスで言うと", "AWS", "バックアップ"],
    ["サーバーの内蔵ディスク・SAN の LUN", "EBS（gp3）", "EBS スナップショット・AWS Backup"],
    ["NAS（NFS）", "EFS", "AWS Backup"],
    ["Windows ファイルサーバー", "FSx for Windows File Server", "自動バックアップ・AWS Backup"],
    ["バックアップ装置・テープ", "S3（Glacier 系）", "バージョニング・レプリケーション"],
  ], { x: 0.6, y: 5.05, w: 12.13, colW: [4.0, 3.6, 4.53], size: 13, rowH: 0.36, boldFirst: true });

  s = D.slide("Amazon RDS", "**マネージドのリレーショナル DB**。DB サーバーの OS・パッチ・バックアップ・切り替えを AWS に任せる",
    "RDS では MySQL・PostgreSQL・MariaDB・Oracle・SQL Server・Db2 が使える。マルチ AZ 配置にすると、別の AZ に同期レプリケーションされたスタンバイが置かれ、障害時には1〜2分程度で自動的に切り替わる（接続先のエンドポイント名は同じまま）。自動バックアップとトランザクションログにより、保持期間内の任意の時点に復元（ポイントインタイムリカバリ）できる。OS にはログインできない。MySQL は 8.0 の標準サポートが2026年7月に終わったため、新規なら 8.4 を選ぶ。");
  D.table(s, [
    ["作業", "EC2 に自分で DB を入れる", "RDS"],
    ["OS・DB の導入", "自分で（物理編③と同じ）", "画面で選ぶだけ"],
    ["パッチ適用", "自分で計画して実施", "メンテナンスウィンドウで自動"],
    ["バックアップ", "自分で仕組みを作る", "自動バックアップ（最大35日）＋ 任意の時点に復元"],
    ["冗長化", "レプリケーションと切り替えを自分で", "マルチ AZ を選ぶだけ。自動フェイルオーバー"],
    ["読み取りの負荷分散", "自分でレプリカを構築", "リードレプリカを追加"],
    ["自由度", "高い（OS も触れる）", "OS に入れない。一部の設定はパラメータグループで"],
  ], { x: 0.6, y: 1.85, w: 7.7, colW: [2.1, 2.7, 2.9], size: 12, rowH: 0.62, boldFirst: true });
  frame(D, s, 8.6, 1.85, 4.13, 3.2, "マルチ AZ 配置", "plain", { size: 12 });
  D.box(s, 8.8, 2.5, 1.7, 1.0, "プライマリ\n1a", { fill: "accent5", color: "bg1", bold: true, size: 13 });
  D.box(s, 10.85, 2.5, 1.7, 1.0, "スタンバイ\n1c", { fill: "accent5", fillT: 45, color: "bg1", bold: true, size: 13 });
  arrow(D, s, 10.52, 3.0, 10.83, 3.0, { color: "accent5", width: 2 });
  D.text(s, "同期レプリケーション。障害時はスタンバイが昇格し、エンドポイント（DNS 名）はそのまま", { x: 8.8, y: 3.65, w: 3.75, h: 1.3, size: 12, margin: 0 });
  await D.callout(s, "**Aurora** は AWS が作った MySQL・PostgreSQL 互換の DB。ストレージが3つの AZ に6重で保存され、切り替えが速い。性能と可用性が必要な本番で選ばれる", { x: 8.6, y: 5.25, w: 4.13, h: 1.6, kind: "info", size: 12 });

  s = D.slide("データベースの選び方", "業務システムの多くは **RDS・Aurora**。大量アクセスの単純な読み書きは **DynamoDB**、キャッシュは **ElastiCache**",
    "リレーショナル DB は表どうしを結合する SQL が使え、整合性が重要な業務データに向く。DynamoDB はキーで読み書きする NoSQL で、サーバーの管理がなく、アクセス数が非常に多くても安定した速さが出る。ElastiCache（Valkey・Redis OSS・Memcached）はメモリ上のキャッシュで、DB の負荷を減らしたりセッション情報を共有したりする。分析用の大量データは Redshift（DWH）か、S3 に置いて Athena で SQL を投げる。");
  D.table(s, [
    ["サービス", "種類", "向いている用途", "オンプレミスで言うと"],
    ["Amazon RDS", "リレーショナル（MySQL・PostgreSQL など）", "業務システム・EC サイトの注文データ", "MySQL・PostgreSQL・Oracle のサーバー"],
    ["Amazon Aurora", "リレーショナル（MySQL・PostgreSQL 互換）", "高い可用性と性能が必要な本番", "高価な商用 DB の冗長構成"],
    ["Amazon DynamoDB", "キー・バリュー型 NoSQL（サーバーレス）", "大量アクセスの単純な読み書き・セッション・ゲーム", "（相当するものが少ない）"],
    ["Amazon ElastiCache", "インメモリ（Valkey・Redis OSS・Memcached）", "キャッシュ・ランキング・セッション共有", "Redis・memcached サーバー"],
    ["Amazon Redshift", "データウェアハウス（列指向）", "大量データの集計・BI", "DWH アプライアンス"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.3, 3.6, 3.43, 2.8], size: 13, rowH: 0.68, boldFirst: true });
  await D.callout(s, "迷ったら **RDS（MySQL または PostgreSQL）＋ マルチ AZ** から。DB は後から変えるのが一番大変なので、アプリの作りとデータの性質で決める", { x: 0.6, y: 6.2, w: 12.13, h: 0.65, kind: "tip" });

  // ========== 06 ==========
  D.section("06", "運用・セキュリティ・構築の道具", "見張る・記録する・検知する・守る・操作する。運用とセキュリティの基本と、構築の道具");

  s = D.slide("Amazon CloudWatch：監視とアラーム", "**メトリクス**（数値）・**ログ**・**アラーム**・**ダッシュボード**。Zabbix などの監視サーバーの役割を担う",
    "EC2 の CPU 使用率やネットワーク量などは自動で CloudWatch に送られるが、メモリ使用率とディスク使用率は OS の中の情報なので、CloudWatch エージェントを入れないと取れない（ここはよくつまずく）。アラームはメトリクスがしきい値を一定時間超えたら状態が ALARM になり、SNS（通知サービス）経由でメールやチャットに知らせたり、Auto Scaling や EC2 の自動復旧を動かしたりできる。");
  const cw = [["FaServer", "EC2・RDS・ALB", "標準メトリクス\n（CPU・通信・5xx）", "accent3"], ["FaChartLine", "CloudWatch", "メトリクス・ログ\nダッシュボード", "accent1"], ["FaBell", "アラーム", "CPU > 80% が\n5分続いたら", "accent4"], ["FaEnvelope", "SNS トピック", "メール・チャット\nAuto Scaling", "accent2"]];
  for (let i = 0; i < cw.length; i++) {
    const [ic, t, d, c] = cw[i];
    const x = 0.6 + i * 3.1;
    D.rect(s, x, 1.9, 2.75, 1.95, { fill: "bg2", round: true });
    await D.icon(s, ic, x + 0.15, 2.05, 0.5, c);
    D.text(s, t, { x: x + 0.75, y: 2.05, w: 1.95, h: 0.5, size: 15, bold: true, valign: "middle", margin: 0 });
    D.text(s, d, { x: x + 0.15, y: 2.7, w: 2.5, h: 1.0, size: 13, margin: 0 });
    if (i < cw.length - 1) arrow(D, s, x + 2.78, 2.87, x + 3.07, 2.87, { color: "accent3", width: 2 });
  }
  D.table(s, [
    ["よく見るメトリクス", "取れる場所", "メモ"],
    ["CPUUtilization", "EC2・RDS（標準）", "Auto Scaling の基準にもよく使う"],
    ["StatusCheckFailed", "EC2（標準）", "ハードや OS の異常。自動復旧アクションと組み合わせる"],
    ["メモリ・ディスク使用率", "CloudWatch エージェント", "エージェントを入れないと取れない"],
    ["HTTPCode_Target_5XX_Count・UnHealthyHostCount", "ALB（標準）", "アプリの異常やヘルスチェック失敗"],
    ["FreeStorageSpace・DatabaseConnections", "RDS（標準）", "容量不足・接続数の上限"],
  ], { x: 0.6, y: 4.1, w: 12.13, colW: [4.6, 2.9, 4.63], size: 12, rowH: 0.45, boldFirst: true });

  s = D.slide("記録する・検知する", "**CloudTrail** は「誰がいつ何をしたか」の操作ログ。**GuardDuty** は怪しい動きを自動で見つける",
    "CloudTrail は AWS に対する API 操作（画面の操作も含む）を記録する。直近90日分はイベント履歴で無料で見られるが、それより長く保管するには証跡（トレイル）を作って S3 に保存する。AWS Config はリソースの設定の変更履歴を記録し、「暗号化されていない EBS がないか」などのルールで評価する。GuardDuty は CloudTrail・VPC フローログ・DNS ログなどを機械学習で分析し、不正アクセスやマイニングの兆候を検知する。Security Hub はこれらの結果をまとめて、ベストプラクティスに沿っているかを点数化する。");
  await D.cards(s, [
    { icon: "FaFileLines", title: "AWS CloudTrail", body: ["誰が・いつ・どこから・何をしたか", "90日分は無料で検索できる", "証跡で S3 に長期保管（全リージョン）"], color: "accent1" },
    { icon: "FaClipboardCheck", title: "AWS Config", body: ["リソースの設定変更の履歴", "ルールで違反を検出（例：公開された S3）", "監査や変更管理に使う"], color: "accent2" },
    { icon: "FaUserSecret", title: "Amazon GuardDuty", body: ["脅威を自動で検知", "不審な IP との通信・キーの不正利用", "有効にするだけ。30日間の無料試用"], color: "accent4" },
    { icon: "FaShieldHalved", title: "AWS Security Hub", body: ["検知結果を1か所に集約", "ベストプラクティスとの差を点検", "マルチアカウントでまとめて見る"], color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.1, cols: 4, size: 13, titleSize: 15, gapP: 5 });
  D.table(s, [
    ["その他", "役割"],
    ["VPC フローログ", "VPC 内の通信の記録（送信元・宛先・ポート・許可/拒否）。SG の切り分けに便利"],
    ["IAM Access Analyzer", "外部に公開されている S3 やロールを見つける。使っていない権限の洗い出し"],
    ["Amazon Inspector", "EC2・コンテナイメージ・Lambda の脆弱性（CVE）を自動でスキャン"],
  ], { x: 0.6, y: 5.15, w: 12.13, colW: [2.8, 9.33], size: 13, rowH: 0.42, boldFirst: true });

  s = D.slide("守る：暗号化・秘密情報・証明書・WAF", "データは**暗号化して保存**、パスワードは**コードに書かない**、通信は **HTTPS**、Web は **WAF** で守る",
    "KMS（Key Management Service）は暗号鍵を管理するサービスで、EBS・S3・RDS などの暗号化はチェック1つで KMS の鍵を使って行える。DB のパスワードや API キーは Secrets Manager に置き、アプリは起動時に取得する（自動ローテーションもできる）。ACM（Certificate Manager）は ALB や CloudFront で使う公開 SSL/TLS 証明書を無料で発行し、自動で更新する。Shield Standard（DDoS 対策）はすべての利用者に無料で自動適用される。");
  await D.cards(s, [
    { icon: "FaKey", title: "AWS KMS", body: "暗号鍵の作成・管理・使用の記録。EBS・S3・RDS の暗号化に使う", color: "accent1" },
    { icon: "FaLock", title: "AWS Secrets Manager", body: "DB のパスワードなどを安全に保管。自動で定期的に変更できる", color: "accent2" },
    { icon: "FaCertificate", title: "AWS Certificate Manager", body: "ALB・CloudFront 用の証明書を無料で発行・自動更新", color: "accent5" },
    { icon: "FaFilter", title: "AWS WAF", body: "SQL インジェクション・XSS・Bot・IP 制限を CloudFront や ALB の前で", color: "accent4" },
    { icon: "FaShieldHalved", title: "AWS Shield", body: "DDoS 対策。Standard は無料で自動。Advanced は有料で手厚い支援", color: "accent1" },
    { icon: "FaListCheck", title: "Parameter Store", body: "Systems Manager の機能。設定値やパスワードを階層で保存。標準は無料", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 3, size: 14, titleSize: 15 });

  s = D.slide("AWS Systems Manager", "**SSH も踏み台も使わずにサーバーへ入れる**（Session Manager）。パッチ適用やコマンド実行もまとめて行える",
    "Session Manager は、EC2 の中の SSM エージェントが Systems Manager に外向きの HTTPS（443）でつながることで動く。そのため、SG で22番を開ける必要がなく、パブリック IP も踏み台サーバーも不要で、操作の記録も残せる。動かすための条件は3つ：SSM エージェントが動いていること（Amazon Linux 2023 には最初から入っている）、EC2 に AmazonSSMManagedInstanceCore を含む IAM ロールが付いていること、SSM のエンドポイントまでの経路（NAT ゲートウェイか VPC エンドポイント）があること。");
  await D.cards(s, [
    { icon: "FaTerminal", title: "Session Manager", body: "ブラウザや CLI からシェルに入る。22番不要・ログ記録", color: "accent1" },
    { icon: "FaScrewdriverWrench", title: "Patch Manager", body: "OS のパッチ適用をメンテナンスウィンドウで自動化", color: "accent2" },
    { icon: "FaPlay", title: "Run Command", body: "複数のサーバーに同じコマンドを一斉に実行", color: "accent5" },
    { icon: "FaClipboardList", title: "Inventory", body: "入っているソフトや設定の一覧を集める", color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.25, cols: 4, size: 13, titleSize: 15 });
  D.text(s, "Session Manager でつながるための3つの条件", { x: 0.6, y: 4.3, w: 8, h: 0.4, size: 16, bold: true, margin: 0 });
  await D.steps(s, [
    { n: "1", t: "SSM エージェント", d: "Amazon Linux 2023・Windows の公式 AMI には最初から入っていて、起動している", color: "accent1" },
    { n: "2", t: "IAM ロール", d: "EC2 に AmazonSSMManagedInstanceCore を含むロールを付ける（④で作る ec2-web-role）", color: "accent5" },
    { n: "3", t: "外への経路", d: "プライベートサブネットなら NAT ゲートウェイ、または ssm・ssmmessages・ec2messages の VPC エンドポイント", color: "accent2" },
  ], { x: 0.6, y: 4.8, w: 12.13, rowH: 0.62, gap: 0.1, titleW: 2.3, size: 13 });

  s = D.slide("構築の道具：画面・CLI・IaC", "最初は**マネジメントコンソール（画面）**で理解し、現場では **CLI と IaC（コード）**で再現できるようにする",
    "マネジメントコンソールは Web ブラウザで操作する画面で、学習や確認に向く。AWS CLI はコマンドで操作するツールで、手順書にしやすく、繰り返しの作業を自動化できる。CloudShell はブラウザから使えるシェルで、CLI が最初から入っている。IaC（Infrastructure as Code）は構成をテンプレートやコードで書いて作る方法で、同じ環境を何度でも作れ、変更をレビューできる。CloudFormation は AWS 純正、CDK はプログラミング言語で書いて CloudFormation に変換、Terraform は HashiCorp 社のツールでマルチクラウドに対応する。");
  D.table(s, [
    ["道具", "書き方・使い方", "向いている場面"],
    ["マネジメントコンソール", "ブラウザの画面で操作", "学習・確認・一度きりの作業"],
    ["AWS CLI・CloudShell", "aws ec2 describe-instances のようなコマンド", "手順書・調査・小さな自動化"],
    ["AWS CloudFormation", "YAML / JSON のテンプレート → スタック", "AWS だけの環境をコードで管理"],
    ["AWS CDK", "TypeScript・Python などで書く → CloudFormation に変換", "アプリ開発者が多いチーム"],
    ["Terraform", "HCL という言語。plan で差分を確認して apply", "複数のクラウドや SaaS もまとめて管理"],
  ], { x: 0.6, y: 1.85, w: 6.9, colW: [2.2, 2.6, 2.1], size: 12, rowH: 0.62, boldFirst: true });
  D.code(s, `AWSTemplateFormatVersion: "2010-09-09"
Resources:
  ProdVpc:
    Type: AWS::EC2::VPC
    Properties:
      CidrBlock: 10.0.0.0/16
      Tags: [{ Key: Name, Value: prod-vpc }]
  PublicSubnet1a:
    Type: AWS::EC2::Subnet
    Properties:
      VpcId: !Ref ProdVpc     # 上の VPC を参照
      CidrBlock: 10.0.1.0/24
      AvailabilityZone: ap-northeast-1a`, { x: 7.75, y: 1.85, w: 4.98, h: 4.15, size: 11, title: "CloudFormation の例（VPC とサブネット）" });
  await D.callout(s, "IaC にすると**同じ構成を検証環境に何度でも作れ、消すのも一発**。④とサンドボックスの M-3 で体験する", { x: 0.6, y: 6.15, w: 12.13, h: 0.7, kind: "tip" });

  s = D.slide("オンプレミスとの対応表", "サーバー編で学んだものが、AWS では**どのサービス・機能になるか**をまとめて確認する",
    "完全に同じではない点に注意。たとえば VPC には VLAN の設定はなく、サブネットとルートテーブルで区切る。SG はサーバーの外側（ENI）で効くため、OS の中の firewalld とは別物で、Amazon Linux 2023 では firewalld は既定で入っていない。");
  D.table(s, [
    ["オンプレミス・仮想化", "AWS", "オンプレミス・仮想化", "AWS"],
    ["データセンター", "リージョン・AZ", "ロードバランサー", "ELB（ALB・NLB）"],
    ["物理サーバー・VM", "EC2 インスタンス", "DNS サーバー", "Route 53"],
    ["VM テンプレート", "AMI・起動テンプレート", "DB サーバー", "RDS・Aurora"],
    ["内蔵ディスク・LUN", "EBS", "ファイルサーバー（NAS）", "EFS・FSx"],
    ["社内 LAN・VLAN", "VPC・サブネット", "バックアップ装置", "S3・AWS Backup"],
    ["ルーター・経路設定", "ルートテーブル・IGW・NAT GW", "監視サーバー（Zabbix）", "CloudWatch"],
    ["ファイアウォール", "SG・NACL・Network Firewall", "操作ログ・監査", "CloudTrail・Config"],
    ["拠点間 VPN・専用線", "Site-to-Site VPN・Direct Connect", "踏み台サーバー", "Session Manager"],
    ["Active Directory", "IAM・Identity Center", "キックスタート", "ユーザーデータ（cloud-init）"],
    ["HA・vMotion", "マルチ AZ・Auto Scaling", "構築手順書", "CloudFormation・Terraform"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.75, 3.3, 2.75, 3.33], size: 13, rowH: 0.44 });

  s = D.slide("まとめ", "AWS の部品は、**場所（リージョン・AZ）・権限（IAM）・網（VPC）・中身（EC2・S3・RDS）・見張り（CloudWatch など）**");
  await D.cards(s, [
    { icon: "FaEarthAsia", title: "2つ以上の AZ に分ける", body: "AZ は独立したデータセンター群。冗長化の基本単位", color: "accent1" },
    { icon: "FaIdCard", title: "IAM は最小権限とロール", body: "ルートは封印。サーバーにはキーではなくロールを付ける", color: "accent5" },
    { icon: "FaNetworkWired", title: "ルートでパブリックが決まる", body: "0.0.0.0/0 → IGW ならパブリック、→ NAT ならプライベート", color: "accent2" },
    { icon: "FaShieldHalved", title: "SG は SG で指定してつなぐ", body: "インターネット → ALB → Web → DB の順に絞る", color: "accent4" },
    { icon: "FaServer", title: "EC2・S3・RDS を使い分け", body: "管理を任せるほど楽になる。迷ったらマネージド", color: "accent1" },
    { icon: "FaChartLine", title: "見張りと記録は最初から", body: "CloudWatch・CloudTrail・GuardDuty を有効に", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.1, cols: 3, size: 13, titleSize: 15 });
  await D.callout(s, "次は **AWS ③「現場でよく使われる構成」**：これらの部品を組み合わせた定番の構成（Web 3層・静的サイト・サーバーレス・コンテナ・ハイブリッド・DR）を見ていく", { x: 0.6, y: 6.1, w: 12.13, h: 0.75, kind: "info" });
};
