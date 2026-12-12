// AWS 編 ③ 現場でよく使われる構成
const { awsMap } = require("./aws-common");
const { frame, node, svc, arrow, legend } = require("./aws-draw");

module.exports = async (D) => {
  let s;
  D.titleSlide({
    series: "AWS 編 ③",
    title: "現場でよく使われる構成",
    subtitle: "Web 3層・静的サイト・サーバーレス・コンテナ・ハイブリッド・DR・マルチアカウント。定番の構成図を読み、選べるようになる",
  });

  s = D.slide("このシリーズの全体像", "③では、②の部品を組み合わせた**定番の構成**を学ぶ。④の構築とサンドボックスで作るのは「Web 3層構成」");
  await awsMap(D, s, "a3");

  s = D.slide("この資料で学ぶこと", "構成には「**定番の形**」がある。まず形を覚え、要件に合わせて足し引きする");
  await D.steps(s, [
    { n: "01", t: "構成を考える前に", d: "Well-Architected フレームワーク、構成図の読み方、定番構成の早見表" },
    { n: "02", t: "Web システムの定番", d: "最小構成 → Web 3層（冗長化）→ CloudFront・WAF を足した構成 → 静的サイト" },
    { n: "03", t: "モダンな構成", d: "サーバーレス API、イベント駆動、コンテナ（ECS on Fargate）と CI/CD、選び方" },
    { n: "04", t: "社内システムとハイブリッド", d: "社内とつなぐ（VPN・Direct Connect・Transit Gateway）、閉域の業務システム、移行" },
    { n: "05", t: "止めない・守る", d: "バックアップと災害対策（DR）、マルチアカウント、セキュリティと監視の定番" },
    { n: "06", t: "データ・AI と選び方", d: "分析基盤、生成 AI（RAG）、構成の選び方、コストの効き方、よくある失敗" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.72, gap: 0.1, titleW: 3.1 });

  // ========== 01 ==========
  D.section("01", "構成を考える前に", "AWS が示す設計の考え方（Well-Architected）と、構成図の読み方");

  s = D.slide("AWS Well-Architected フレームワーク", "AWS が公開している**良い設計の6つの柱**。構成を考えるとき・レビューするときのチェックリストになる",
    "AWS Well-Architected フレームワークは、AWS が多くの利用者の設計を見てきた経験をまとめた設計の考え方で、6つの柱ごとに質問とベストプラクティスが用意されている。マネジメントコンソールの Well-Architected Tool で質問に答えると、自分の構成のリスクを洗い出せる。すべての柱を最大にすることはできないので、要件に合わせてバランスを取る（たとえば信頼性を上げるとコストが上がる）。");
  await D.cards(s, [
    { icon: "FaGears", title: "運用上の優秀性", body: "変更を小さく安全に。監視・手順の自動化・振り返りで改善し続ける", color: "accent1" },
    { icon: "FaShieldHalved", title: "セキュリティ", body: "最小権限・すべての層で防御・暗号化・記録と検知・事故への備え", color: "accent4" },
    { icon: "FaHeartPulse", title: "信頼性", body: "複数 AZ・自動復旧・バックアップと復元の確認・上限値の管理", color: "accent2" },
    { icon: "FaGaugeHigh", title: "パフォーマンス効率", body: "用途に合うサービスとサイズを選ぶ。キャッシュ・マネージドを活用", color: "accent5" },
    { icon: "FaCoins", title: "コスト最適化", body: "使った分だけ。止める・小さくする・割引を使う・費用を見える化", color: "accent1" },
    { icon: "FaLeaf", title: "持続可能性", body: "無駄な資源を減らし、効率のよいサービスを使って環境負荷を下げる", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 3, size: 14, titleSize: 16 });

  s = D.slide("構成図の読み方", "枠は**入れ子**になっている。外から AWS クラウド → リージョン → VPC → AZ → サブネット、その中にサービスを置く",
    "AWS の構成図は、AWS が公開しているアーキテクチャアイコンを使って描くのが一般的。この資料では色つきの枠と丸いアイコンで簡略化している。パブリックサブネットは緑、プライベートサブネットは青で描く習慣がある。矢印は通信の向き（リクエストの流れ）を表すことが多い。");
  frame(D, s, 0.6, 1.9, 7.4, 4.95, "AWS クラウド", "cloud", { size: 13 });
  frame(D, s, 0.8, 2.3, 7.0, 4.4, "リージョン（東京）", "region", { size: 12 });
  frame(D, s, 1.0, 2.7, 6.6, 3.8, "VPC 10.0.0.0/16", "vpc", { size: 12 });
  frame(D, s, 1.2, 3.1, 3.0, 3.25, "AZ 1a", "az", { size: 11 });
  frame(D, s, 4.4, 3.1, 3.0, 3.25, "AZ 1c", "az", { size: 11 });
  [1.2, 4.4].forEach((x) => {
    frame(D, s, x + 0.12, 3.5, 2.76, 1.25, "パブリックサブネット", "pub", { size: 10 });
    frame(D, s, x + 0.12, 4.95, 2.76, 1.25, "プライベートサブネット", "priv", { size: 10 });
  });
  await node(D, s, 1.55, 3.82, "", "FaScaleBalanced", "accent5", { w: 0.6, isz: 0.42 });
  D.text(s, "ALB", { x: 2.15, y: 3.85, w: 1.0, h: 0.4, size: 12, bold: true, margin: 0, valign: "middle" });
  await node(D, s, 1.55, 5.28, "", "FaServer", "accent1", { w: 0.6, isz: 0.42 });
  D.text(s, "EC2", { x: 2.15, y: 5.3, w: 1.0, h: 0.4, size: 12, bold: true, margin: 0, valign: "middle" });
  await node(D, s, 4.75, 5.28, "", "FaServer", "accent1", { w: 0.6, isz: 0.42 });
  D.text(s, "EC2", { x: 5.35, y: 5.3, w: 1.0, h: 0.4, size: 12, bold: true, margin: 0, valign: "middle" });
  arrow(D, s, 1.85, 4.27, 1.85, 5.26, { color: "accent3" });
  arrow(D, s, 2.2, 4.1, 4.75, 5.4, { color: "accent3" });
  D.table(s, [
    ["枠・記号", "意味"],
    [{ t: "AWS クラウド（実線）", b: true }, "AWS の中。外側は利用者・インターネット・社内"],
    [{ t: "リージョン（点線）", b: true, color: "accent2" }, "東京・大阪などの地域"],
    [{ t: "VPC（青の実線）", b: true, color: "accent5" }, "自分専用のネットワーク"],
    [{ t: "AZ（灰色の点線）", b: true, color: "accent3" }, "独立したデータセンター群"],
    [{ t: "パブリック（緑）", b: true, color: "accent2" }, "インターネットと直接やり取り"],
    [{ t: "プライベート（青）", b: true, color: "accent5" }, "外から直接は入れない"],
    [{ t: "矢印", b: true }, "リクエストの流れ（向き）"],
  ], { x: 8.25, y: 1.9, w: 4.48, colW: [1.95, 2.53], size: 12, rowH: 0.6 });

  s = D.slide("定番構成の早見表", "現場の多くは、このどれか（または組み合わせ）。**何を動かすか**と**誰が使うか**で決まる",
    "月額は小さな規模での大まかな目安で、利用量によって大きく変わる。どの構成でも、IAM・CloudTrail・GuardDuty・Budgets といった土台（アカウントの初期設定）は共通で必要になる。");
  D.table(s, [
    ["構成", "こんなときに", "主なサービス", "費用の目安", "参照"],
    ["最小構成", "検証・個人のサイト", "EC2（パブリック）", "小（数ドル〜）", "①"],
    ["Web 3層（冗長化）", "業務システム・EC サイトの本番", "ALB・EC2（Auto Scaling）・RDS マルチ AZ・NAT", "中（数百ドル〜）", "②・資料④"],
    ["3層＋エッジ", "公開サイトを速く・安全に", "Route 53・CloudFront・WAF・ACM＋3層", "中", "③"],
    ["静的サイト", "コーポレートサイト・LP・SPA", "S3・CloudFront（OAC）・Route 53", "とても小", "④"],
    ["サーバーレス", "API・スマホアプリ・イベント処理", "API Gateway・Lambda・DynamoDB", "小（従量）", "03 章"],
    ["コンテナ", "開発が速いチーム・マイクロサービス", "ALB・ECS on Fargate・ECR・Aurora", "中", "03 章"],
    ["ハイブリッド・閉域", "社内システム・段階的な移行", "VPN・Direct Connect・Transit Gateway", "中〜大", "04 章"],
    ["DR（災害対策）", "止められないシステム", "AWS Backup・大阪リージョン・Route 53", "方式による", "05 章"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.2, 3.1, 4.13, 1.6, 1.1], size: 12, rowH: 0.55, boldFirst: true });

  // ========== 02 ==========
  D.section("02", "Web システムの定番", "1台から始めて、冗長化・エッジ・静的配信と、要件に合わせて足していく");

  s = D.slide("① 最小構成：EC2 1台", "パブリックサブネットに EC2 を1台置くだけ。**作るのは簡単だが、本番には足りないものが多い**",
    "AWS の入門記事やハンズオンでよく作る構成。EC2 にパブリック IP（固定したいなら Elastic IP）を付け、Web サーバーと DB を同じサーバーに入れる。検証や個人のサイトには十分だが、1台なので壊れたら止まり、AZ の障害にも弱い。SSH の22番をインターネットに開けたままにするのは危険なので、Session Manager を使うか、送信元 IP を自分だけに絞る。");
  await node(D, s, 0.45, 3.45, "利用者", "FaUsers", "accent3", { w: 0.8, isz: 0.45 });
  frame(D, s, 1.4, 1.9, 5.6, 4.95, "AWS クラウド（東京）", "region", { size: 12 });
  frame(D, s, 1.95, 2.35, 4.85, 4.3, "VPC", "vpc", { size: 12 });
  frame(D, s, 2.55, 2.75, 4.05, 3.7, "AZ 1a", "az", { size: 11 });
  frame(D, s, 2.7, 3.15, 3.75, 3.1, "パブリックサブネット", "pub", { size: 11 });
  D.box(s, 1.6, 3.4, 0.75, 0.75, "IGW", { fill: "accent2", color: "bg1", bold: true, size: 11 });
  D.rect(s, 2.95, 3.55, 3.25, 2.3, { fill: "bg1", round: true, line: "accent1", lineW: 1.5 });
  await D.icon(s, "FaServer", 3.15, 3.7, 0.5, "accent1");
  D.text(s, "EC2（t3.micro）\nElastic IP", { x: 3.75, y: 3.65, w: 2.35, h: 0.65, size: 13, bold: true, margin: 0, valign: "middle" });
  D.text(s, ["Apache（Web）", "MariaDB（DB）", "SG：80・443 を許可"], { x: 3.15, y: 4.4, w: 2.95, h: 1.4, size: 12 });
  arrow(D, s, 1.12, 3.72, 1.58, 3.77, { color: "accent3" });
  arrow(D, s, 2.37, 3.88, 2.93, 3.88, { color: "accent3" });
  await D.cards(s, [
    { icon: "FaCircleCheck", title: "よいところ", body: ["数分で作れて安い", "しくみが単純で理解しやすい", "学習・検証・個人サイトに十分"], color: "accent2", titleColor: "accent2" },
    { icon: "FaTriangleExclamation", title: "足りないところ", body: ["1台が壊れたら止まる（単一障害点）", "AZ の障害でも止まる", "アクセスが増えても増やせない", "DB と Web が同居（バックアップが大変）", "サーバーがインターネットに直接さらされる"], color: "accent4", titleColor: "accent4" },
  ], { x: 7.25, y: 1.9, w: 5.48, h: 4.95, cols: 1, size: 13, titleSize: 16, gapP: 5, layout: "row", iconSize: 0.42 });

  s = D.slide("② Web 3層構成（冗長化）", "現場の基本形。**ALB → EC2（Auto Scaling）→ RDS（マルチ AZ）を2つの AZ に分けて置く**",
    "Web 層（ALB）・アプリ層（EC2）・データ層（RDS）の3層に分け、それぞれを2つの AZ に配置する。利用者の通信は IGW から ALB に入り、ALB がヘルスチェックに合格している EC2 に振り分ける。EC2 と RDS はプライベートサブネットにあり、インターネットから直接は届かない。EC2 がパッケージの更新などで外へ出るときは NAT ゲートウェイを通る。④の構築手順とサンドボックスで作るのはこの構成。");
  await node(D, s, 0.55, 2.6, "利用者", "FaUsers", "accent3", { w: 0.8, isz: 0.45 });
  frame(D, s, 1.5, 1.85, 7.7, 5.0, "東京リージョン", "region", { size: 11 });
  frame(D, s, 1.7, 2.2, 7.35, 4.55, "VPC prod-vpc 10.0.0.0/16", "vpc", { size: 11 });
  D.box(s, 1.45, 3.1, 0.6, 0.6, "IGW", { fill: "accent2", color: "bg1", bold: true, size: 10 });
  arrow(D, s, 1.2, 3.0, 1.43, 3.3, { color: "accent3" });
  const azx = [2.2, 5.65];
  azx.forEach((ax, a) => {
    frame(D, s, ax, 2.5, 3.3, 4.15, "AZ " + (a ? "1c" : "1a"), "az", { size: 10 });
    frame(D, s, ax + 0.1, 2.82, 3.1, 1.3, "パブリック 10.0." + (a + 1) + ".0/24", "pub", { size: 9 });
    frame(D, s, ax + 0.1, 4.22, 3.1, 1.12, "アプリ 10.0.1" + (a + 1) + ".0/24", "priv", { size: 9 });
    frame(D, s, ax + 0.1, 5.44, 3.1, 1.12, "DB 10.0.2" + (a + 1) + ".0/24", "db", { size: 9 });
    svc(D, s, ax + (a ? 1.9 : 0.2), 3.62, 1.15, 0.4, "NAT GW", "accent2", { size: 10 });
    svc(D, s, ax + 0.3, 4.6, 1.5, 0.5, "EC2 web-1" + (a ? "c" : "a"), "accent1", { size: 11 });
    svc(D, s, ax + 0.3, 5.82, 1.9, 0.5, a ? "RDS スタンバイ" : "RDS プライマリ", "accent5", { size: 11, fillT: a ? 40 : 0 });
    arrow(D, s, ax + 1.05, 3.6, ax + 1.05, 4.58, { color: "accent5", width: 1.5 });
    arrow(D, s, ax + 1.05, 5.1, a ? 3.25 : ax + 1.05, 5.8, { color: "accent1", width: 1.25 });
  });
  svc(D, s, 2.55, 3.12, 6.2, 0.42, "Application Load Balancer（2つの AZ にまたがる）", "accent5", { size: 11 });
  arrow(D, s, 2.07, 3.35, 2.53, 3.35, { color: "accent3" });
  D.text(s, "Auto Scaling\n（最小2・最大4）", { x: 4.1, y: 4.58, w: 1.3, h: 0.55, size: 9, bold: true, color: "accent1", margin: 0 });
  D.text(s, "同期", { x: 4.65, y: 5.85, w: 0.6, h: 0.4, size: 10, bold: true, color: "accent5", margin: 0, align: "center" });
  await D.steps(s, [
    { n: "1", t: "ALB", d: "外からの入口。HTTPS 終端・ヘルスチェック", color: "accent5" },
    { n: "2", t: "EC2", d: "プライベート。台数は自動で増減・入れ替え", color: "accent1" },
    { n: "3", t: "RDS", d: "マルチ AZ。障害時は自動で切り替え", color: "accent5" },
    { n: "4", t: "NAT", d: "EC2 が外へ出るための出口", color: "accent2" },
    { n: "5", t: "SG", d: "alb-sg → web-sg → db-sg の順に許可", color: "accent4" },
  ], { x: 9.4, y: 1.85, w: 3.33, rowH: 0.92, gap: 0.1, titleW: 0.65, size: 11, titleSize: 13 });

  s = D.slide("Web 3層構成の設計ポイント", "「**どこか1つが止まっても動き続ける**」と「**外から触れる場所を最小にする**」の2つを意識する",
    "セッション（ログイン状態）を EC2 のメモリに持つと、Auto Scaling で台が入れ替わったときにログアウトしてしまうので、ElastiCache や DynamoDB に外出しするか、ALB のスティッキーセッションを使う。画像などの静的ファイルは S3 に置くと EC2 の負荷とディスク管理が減る。NAT ゲートウェイを AZ ごとに置くか1つにするかは、可用性とコストのトレードオフ（リージョナル NAT ゲートウェイという選択肢もある）。");
  D.table(s, [
    ["観点", "設計の定番", "理由"],
    ["AZ", "すべての層を2つ以上の AZ に置く", "AZ 単位の障害で止まらないため"],
    ["サブネット", "ALB・NAT はパブリック、EC2・RDS はプライベート", "サーバーを直接インターネットにさらさない"],
    ["SG", "送信元に SG を指定してつなぐ（alb-sg → web-sg → db-sg）", "IP が変わっても壊れない、必要な通信だけ"],
    ["EC2", "起動テンプレート＋Auto Scaling、AMI は定期的に更新", "壊れても自動で入れ替わる。台数を自動調整"],
    ["ログイン", "Session Manager（22番を開けない・踏み台なし）", "攻撃される入口を減らし、操作を記録する"],
    ["セッション", "ElastiCache・DynamoDB に外出し（EC2 に持たない）", "台が入れ替わってもログイン状態が消えない"],
    ["DB", "RDS マルチ AZ、自動バックアップ、削除保護、暗号化", "障害時の自動切り替えと復元"],
    ["NAT", "AZ ごとに1つ（費用重視なら1つ、またはリージョナル）", "1つだけだとその AZ の障害で全台が外へ出られない"],
    ["静的ファイル", "S3（＋CloudFront）に置く", "EC2 の負荷を下げ、ディスクの管理を減らす"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.7, 5.6, 4.83], size: 13, rowH: 0.49, boldFirst: true });

  s = D.slide("③ 3層構成＋エッジ（CloudFront・WAF）", "公開サイトでは、ALB の手前に **CloudFront と WAF** を置き、画像は **S3** から配信するのが定番",
    "利用者は Route 53 で名前解決し、最寄りのエッジにある CloudFront に接続する。CloudFront はパスで振り分け、/images/* は S3（OAC で CloudFront からだけ読めるようにしたバケット）、それ以外は ALB に送る。WAF は CloudFront に付けて、攻撃をエッジで止める。CloudFront 用の証明書は us-east-1 の ACM で、ALB 用の証明書は東京の ACM で発行する。ALB は CloudFront からの通信だけを受けるように、SG で CloudFront のプレフィックスリストに絞る。");
  const e = [["FaUsers", "利用者", "accent3", 0.6], ["FaSignsPost", "Route 53", "accent2", 2.25], ["FaGlobe", "CloudFront", "accent5", 3.9], ["FaScaleBalanced", "ALB", "accent5", 7.0]];
  for (const [ic, t, c, x] of e) await node(D, s, x, 2.35, t, ic, c, { w: 1.3, isz: 0.6, size: 12 });
  arrow(D, s, 1.65, 2.65, 2.5, 2.65, { color: "accent3", width: 2 });
  arrow(D, s, 3.3, 2.65, 4.15, 2.65, { color: "accent3", width: 2 });
  arrow(D, s, 4.95, 2.65, 7.25, 2.65, { color: "accent3", width: 2 });
  D.text(s, "それ以外（動的ページ）", { x: 5.2, y: 2.25, w: 2.0, h: 0.35, size: 11, bold: true, color: "accent3", margin: 0, align: "center" });
  svc(D, s, 3.75, 1.85, 1.6, 0.4, "AWS WAF", "accent4", { size: 11 });
  svc(D, s, 2.05, 1.85, 1.6, 0.4, "ACM（us-east-1）", "accent3", { size: 10 });
  arrow(D, s, 4.55, 3.55, 4.55, 4.3, { color: "accent3", width: 2 });
  D.text(s, "/images/*", { x: 4.65, y: 3.7, w: 1.2, h: 0.35, size: 11, bold: true, color: "accent3", margin: 0 });
  await node(D, s, 3.9, 4.35, "S3（OAC）\n画像・CSS", "FaBucket", "accent2", { w: 1.3, isz: 0.6, size: 12 });
  arrow(D, s, 7.65, 3.55, 7.65, 4.3, { color: "accent3", width: 2 });
  D.box(s, 6.4, 4.35, 2.5, 1.0, "EC2（Auto Scaling）\n× 2 AZ", { fill: "accent1", color: "bg1", bold: true, size: 13 });
  arrow(D, s, 7.65, 5.37, 7.65, 5.75, { color: "accent3", width: 2 });
  D.box(s, 6.4, 5.8, 2.5, 0.8, "RDS マルチ AZ", { fill: "accent5", color: "bg1", bold: true, size: 13 });
  frame(D, s, 6.2, 1.95, 2.9, 4.9, "VPC（②と同じ3層）", "vpc", { size: 10 });
  await D.cards(s, [
    { title: "速くなる", body: "画像や CSS をエッジでキャッシュ。ALB・EC2 の負荷も下がる", color: "accent5", titleColor: "accent5" },
    { title: "守れる", body: "WAF で SQL インジェクションや大量アクセスを手前で止める。Shield で DDoS 対策", color: "accent4", titleColor: "accent4" },
    { title: "HTTPS が簡単", body: "ACM の無料証明書。自動更新で期限切れの事故がない", color: "accent2", titleColor: "accent2" },
  ], { x: 9.4, y: 1.85, w: 3.33, h: 5.0, cols: 1, size: 12, titleSize: 15, titleH: 0.35 });

  s = D.slide("④ 静的サイト：S3＋CloudFront", "HTML・画像・JavaScript だけのサイトなら**サーバーは不要**。安く、速く、ほぼ止まらない",
    "S3 バケットは非公開のまま（ブロックパブリックアクセス有効）にして、CloudFront の OAC（Origin Access Control）からだけ読み取れるバケットポリシーを付ける。こうすると S3 の URL に直接アクセスしても 403（拒否）になり、必ず CloudFront を通る。React などで作ったシングルページアプリケーション（SPA）の配信にも使う。サンドボックスの D-4 でこの構成を作る。");
  const st = [["FaUsers", "利用者", "accent3"], ["FaSignsPost", "Route 53\nwww.example.jp", "accent2"], ["FaGlobe", "CloudFront\n＋ACM（HTTPS）", "accent5"], ["FaBucket", "S3（非公開）\nOAC だけ許可", "accent2"]];
  for (let i = 0; i < st.length; i++) {
    const [ic, t, c] = st[i];
    await node(D, s, 0.7 + i * 2.15, 2.1, t, ic, c, { w: 1.6, isz: 0.65, size: 12, lh: 0.6 });
    if (i < st.length - 1) arrow(D, s, 1.95 + i * 2.15, 2.42, 2.75 + i * 2.15, 2.42, { color: "accent3", width: 2 });
  }
  D.text(s, "S3 の URL へ直接 → 403 Forbidden", { x: 5.9, y: 3.4, w: 3.0, h: 0.35, size: 12, bold: true, color: "accent4", margin: 0 });
  D.code(s, `{
  "Effect": "Allow",
  "Principal": { "Service": "cloudfront.amazonaws.com" },
  "Action": "s3:GetObject",
  "Resource": "arn:aws:s3:::site-bucket-123/*",
  "Condition": { "StringEquals": {
    "AWS:SourceArn": "arn:aws:cloudfront::123456789012:distribution/E1ABC..."
  } }
}`, { x: 0.6, y: 3.9, w: 8.3, h: 2.95, size: 12, title: "バケットポリシー（CloudFront の OAC からだけ読み取りを許可）" });
  await D.cards(s, [
    { title: "費用", body: "S3 の保存料＋CloudFront の転送料。小さなサイトなら月数ドル", color: "accent1", titleColor: "accent1" },
    { title: "可用性", body: "サーバーがないので、OS の障害やパッチ適用の停止がない", color: "accent2", titleColor: "accent2" },
    { title: "注意", body: "問い合わせフォームなど動的な処理は、API Gateway＋Lambda（次の章）を組み合わせる", color: "accent4", titleColor: "accent4" },
  ], { x: 9.15, y: 1.85, w: 3.58, h: 5.0, cols: 1, size: 12, titleSize: 15, titleH: 0.35 });

  // ========== 03 ==========
  D.section("03", "モダンな構成", "サーバーを持たないサーバーレス、つなぎ目をゆるくするイベント駆動、コンテナと自動デプロイ");

  s = D.slide("サーバーレス API", "**API Gateway → Lambda → DynamoDB**。リクエストがない間はほぼ無料で、増えれば自動で伸びる",
    "画面（フロントエンド）は S3＋CloudFront で配信し、データのやり取りは API Gateway が受けて Lambda を呼び出し、Lambda が DynamoDB を読み書きする。ログインは Amazon Cognito（ユーザー登録・認証のサービス）に任せる。どのサービスも VPC やサーバーを管理する必要がなく、使った分だけの課金。スマホアプリのバックエンドや社内の小さなツールによく使われる。");
  const sl = [["FaMobileScreen", "ブラウザ・\nスマホアプリ", "accent3", 0.6, 2.4], ["FaUserCheck", "Cognito\n（ログイン）", "accent4", 2.7, 1.85], ["FaGlobe", "CloudFront\n＋S3（画面）", "accent5", 2.7, 3.85], ["FaDoorOpen", "API Gateway", "accent1", 5.0, 2.85], ["FaBolt", "Lambda", "accent1", 7.1, 2.85], ["FaDatabase", "DynamoDB", "accent5", 9.2, 2.85], ["FaBucket", "S3\n（ファイル）", "accent2", 9.2, 4.1]];
  for (const [ic, t, c, x, y] of sl) await node(D, s, x, y, t, ic, c, { w: 1.5, isz: 0.6, size: 12, lh: 0.6 });
  arrow(D, s, 1.9, 2.65, 2.95, 2.15, { color: "accent4" });
  arrow(D, s, 1.9, 2.8, 2.95, 4.1, { color: "accent5" });
  arrow(D, s, 1.9, 2.75, 5.25, 3.15, { color: "accent3", width: 2 });
  arrow(D, s, 6.35, 3.15, 7.35, 3.15, { color: "accent3", width: 2 });
  arrow(D, s, 8.45, 3.15, 9.45, 3.15, { color: "accent3", width: 2 });
  arrow(D, s, 8.3, 3.4, 9.6, 4.3, { color: "accent3" });
  D.text(s, "トークンを付けて呼ぶ", { x: 3.3, y: 3.05, w: 1.7, h: 0.3, size: 10, color: "accent3", margin: 0 });
  await D.cards(s, [
    { icon: "FaCoins", title: "使った分だけ", body: "リクエスト数と実行時間で課金。待機中のサーバー代がない", color: "accent1" },
    { icon: "FaUpRightAndDownLeftFromCenter", title: "自動で伸びる", body: "台数の設計が不要。急なアクセス増にも追従", color: "accent2" },
    { icon: "FaTriangleExclamation", title: "向かないもの", body: "15分を超える処理・常に高負荷・特殊な OS 設定が必要なもの", color: "accent4" },
  ], { x: 0.6, y: 5.55, w: 12.13, h: 1.3, cols: 3, size: 12, titleSize: 14, layout: "row", iconSize: 0.38 });

  s = D.slide("イベント駆動とつなぎ目の分離", "処理と処理の間に**キュー（SQS）や通知（SNS・EventBridge）**をはさむと、片方が止まっても全体が止まらない",
    "たとえば画像がアップロードされたら縮小画像を作る、注文が入ったらメールを送る、といった処理を「イベント」で連携させる。間に SQS（メッセージキュー）を置くと、受け手が一時的に止まったり遅くなったりしても、メッセージはキューにたまって後で処理される（疎結合）。SNS は1つのメッセージを複数の宛先に配る（ファンアウト）。EventBridge は AWS のサービスや自分のアプリのイベントをルールで振り分ける。");
  const ev = [["FaUpload", "S3 に画像を\nアップロード", "accent2"], ["FaBell", "イベント通知\n（EventBridge）", "accent5"], ["FaInbox", "SQS キュー\n（ためておく）", "accent4"], ["FaBolt", "Lambda\n縮小画像を作る", "accent1"], ["FaBucket", "S3 に保存", "accent2"]];
  for (let i = 0; i < ev.length; i++) {
    const [ic, t, c] = ev[i];
    await node(D, s, 0.6 + i * 2.5, 1.95, t, ic, c, { w: 1.8, isz: 0.6, size: 12, lh: 0.6 });
    if (i < ev.length - 1) arrow(D, s, 2.15 + i * 2.5, 2.25, 3.05 + i * 2.5, 2.25, { color: "accent3", width: 2 });
  }
  D.table(s, [
    ["サービス", "役割", "使いどころ"],
    ["Amazon SQS", "メッセージキュー。受け手が取りに来るまで保管", "処理の平準化・失敗時の再実行（デッドレターキュー）"],
    ["Amazon SNS", "通知・ファンアウト（1対多）", "アラームのメール通知、複数の処理への同時配信"],
    ["Amazon EventBridge", "イベントのルーティング・スケジュール実行", "AWS の変化（EC2 の停止など）に反応、定期実行（cron）"],
    ["AWS Step Functions", "複数の処理を順番・分岐・リトライつきでつなぐ", "注文処理などのワークフロー"],
  ], { x: 0.6, y: 3.4, w: 12.13, colW: [2.6, 4.6, 4.93], size: 13, rowH: 0.52, boldFirst: true });
  await D.callout(s, "同期（すぐ返事が必要）は API、非同期（後でよい）はキュー。**全部を API でつなぐと、一番遅い・弱いところに全体が引っ張られる**", { x: 0.6, y: 6.15, w: 12.13, h: 0.7, kind: "point" });

  s = D.slide("コンテナ：ECS on Fargate＋CI/CD", "アプリを**コンテナ**で動かし、**コードを push したら自動でビルド・デプロイ**する。開発の速いチームの定番",
    "コンテナイメージは ECR に置き、ECS（Elastic Container Service）が Fargate 上でタスク（コンテナ）を起動する。Fargate なので EC2 の管理やパッチ適用は不要。ALB はタスクに直接振り分ける。CI/CD は、GitHub などへの push をきっかけに CodePipeline・CodeBuild（または GitHub Actions）でイメージを作って ECR に入れ、ECS のサービスを新しいイメージに順番に入れ替える（ローリング更新・ブルー/グリーン）。DB は Aurora がよく組み合わされる。");
  const ci = [["FaCodeBranch", "Git に push", "accent3"], ["FaGears", "ビルド・テスト\nCodeBuild 等", "accent1"], ["FaBoxesStacked", "ECR\nイメージ保管", "accent4"], ["FaRotate", "ECS サービスを\n更新（デプロイ）", "accent2"]];
  for (let i = 0; i < ci.length; i++) {
    const [ic, t, c] = ci[i];
    await node(D, s, 0.6 + i * 1.95, 1.95, t, ic, c, { w: 1.5, isz: 0.5, size: 11, lh: 0.6 });
    if (i < ci.length - 1) arrow(D, s, 1.85 + i * 1.95, 2.2, 2.75 + i * 1.95, 2.2, { color: "accent3", width: 2 });
  }
  D.text(s, "CI/CD パイプライン（CodePipeline・GitHub Actions など）", { x: 0.6, y: 3.15, w: 7.5, h: 0.35, size: 12, bold: true, color: "accent3", margin: 0 });
  frame(D, s, 0.6, 3.6, 7.6, 3.25, "VPC（2つの AZ）", "vpc", { size: 11 });
  svc(D, s, 0.85, 4.05, 7.1, 0.5, "ALB（パブリックサブネット）", "accent5", { size: 12 });
  frame(D, s, 0.85, 4.7, 7.1, 1.15, "ECS クラスター（Fargate・プライベートサブネット）", "priv", { size: 10 });
  [0, 1, 2, 3].forEach((i) => svc(D, s, 1.05 + i * 1.72, 5.08, 1.55, 0.55, "タスク " + (i % 2 ? "1c" : "1a"), "accent1", { size: 11 }));
  svc(D, s, 0.85, 6.05, 7.1, 0.55, "Aurora（マルチ AZ）・ElastiCache", "accent5", { size: 12 });
  arrow(D, s, 7.75, 2.75, 7.0, 5.05, { color: "accent2", dash: "dash" });
  await D.cards(s, [
    { icon: "FaRocket", title: "デプロイが速く安全", body: "1日に何度でも。失敗したら前のイメージに戻す", color: "accent1" },
    { icon: "FaCubes", title: "環境の差が出ない", body: "開発 PC と本番で同じイメージが動く", color: "accent2" },
    { icon: "FaServer", title: "サーバー管理なし", body: "Fargate なら OS のパッチや台数の管理が不要", color: "accent5" },
    { icon: "FaTriangleExclamation", title: "必要な準備", body: "アプリのコンテナ化・ログの外出し・設定は環境変数や Secrets Manager", color: "accent4" },
  ], { x: 8.45, y: 1.85, w: 4.28, h: 5.0, cols: 1, size: 12, titleSize: 14, layout: "row", iconSize: 0.38, gapY: 0.15 });

  s = D.slide("EC2・コンテナ・サーバーレスの選び方", "「新しい方が偉い」ではない。**アプリの作り・チームの得意分野・処理の性質**で選ぶ。組み合わせてもよい",
    "既存の業務パッケージや、特定の OS 設定やミドルウェアが必要なシステムは EC2 が確実。自社開発の Web アプリで頻繁に更新するならコンテナ、イベントで動く小さな処理や、アクセスが少なく波があるものはサーバーレスが向く。1つのシステムの中で、画面は S3＋CloudFront、API はコンテナ、定期処理は Lambda、というように組み合わせることも多い。");
  D.table(s, [
    ["質問", "EC2", "コンテナ（ECS・EKS）", "サーバーレス（Lambda）"],
    ["既存のアプリをそのまま移したい", { t: "◎", align: "center", color: "accent2", b: true }, { t: "○（コンテナ化が必要）", align: "center" }, { t: "△（作り直し）", align: "center" }],
    ["OS やミドルを細かく設定したい", { t: "◎", align: "center", color: "accent2", b: true }, { t: "△", align: "center" }, { t: "×", align: "center", color: "accent4", b: true }],
    ["1日に何度もリリースしたい", { t: "△", align: "center" }, { t: "◎", align: "center", color: "accent2", b: true }, { t: "◎", align: "center", color: "accent2", b: true }],
    ["アクセスが少ない・波が大きい", { t: "△（待機中も課金）", align: "center" }, { t: "○", align: "center" }, { t: "◎（使った分だけ）", align: "center", color: "accent2", b: true }],
    ["15分を超える処理・常に高負荷", { t: "◎", align: "center", color: "accent2", b: true }, { t: "◎", align: "center", color: "accent2", b: true }, { t: "×", align: "center", color: "accent4", b: true }],
    ["運用（パッチ・台数）を減らしたい", { t: "△", align: "center" }, { t: "○（Fargate）", align: "center" }, { t: "◎", align: "center", color: "accent2", b: true }],
    ["インフラ担当が慣れている", { t: "◎（サーバー編の延長）", align: "center", color: "accent2", b: true }, { t: "○", align: "center" }, { t: "○", align: "center" }],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.9, 2.6, 2.8, 2.83], size: 13, rowH: 0.52, boldFirst: true });
  await D.callout(s, "インフラの仕事では、まず **EC2 の3層構成**を確実に作れることが基礎。コンテナやサーバーレスも、VPC・IAM・SG・監視の考え方は同じ", { x: 0.6, y: 6.2, w: 12.13, h: 0.65, kind: "tip" });

  // ========== 04 ==========
  D.section("04", "社内システムとハイブリッド", "社内のデータセンターと AWS をつなぎ、インターネットに出さない業務システムを作る");

  s = D.slide("ハイブリッド構成：社内と AWS をつなぐ", "社内の DC と AWS を **VPN か Direct Connect** でつなぎ、**Transit Gateway** で VPC をまとめる",
    "社内の AD や基幹システムは残したまま、新しいシステムや移行したシステムを AWS に置く構成。最初は Site-to-Site VPN ですぐにつなぎ、帯域や安定性が必要になったら Direct Connect（専用線）を引き、VPN を予備回線にするのが定番。VPC が増えると、VPC 同士・VPC と社内の接続を Transit Gateway に集約する。社内の DNS と AWS の名前解決をつなぐには Route 53 Resolver のエンドポイントを使う。");
  frame(D, s, 0.6, 1.9, 3.0, 4.95, "社内データセンター", "onp", { size: 12 });
  ["社内ネットワーク", "AD・DNS", "基幹システム", "利用者（社員）"].forEach((t, i) => D.box(s, 0.8, 2.4 + i * 0.85, 2.6, 0.65, t, { fill: "accent3", color: "bg1", bold: true, size: 13 }));
  D.box(s, 0.8, 5.85, 2.6, 0.7, "ルーター（カスタマー\nゲートウェイ）", { fill: "text2", color: "bg1", bold: true, size: 12 });
  svc(D, s, 4.0, 2.6, 2.3, 0.8, "Site-to-Site VPN\n（トンネル × 2）", "accent4", { size: 12 });
  svc(D, s, 4.0, 4.6, 2.3, 0.8, "Direct Connect\n（専用線）", "accent1", { size: 12 });
  arrow(D, s, 3.45, 6.0, 4.0, 3.0, { color: "accent4", width: 1.75 });
  arrow(D, s, 3.45, 6.2, 4.0, 5.0, { color: "accent1", width: 2.5 });
  frame(D, s, 6.6, 1.9, 6.13, 4.95, "AWS（東京リージョン）", "region", { size: 12 });
  svc(D, s, 6.85, 3.5, 1.9, 1.2, "Transit\nGateway", "accent2", { size: 13 });
  arrow(D, s, 6.33, 3.0, 6.83, 3.8, { color: "accent3" });
  arrow(D, s, 6.33, 5.0, 6.83, 4.4, { color: "accent3" });
  [["本番 VPC 10.10.0.0/16", 2.35], ["検証 VPC 10.20.0.0/16", 3.85], ["共有サービス VPC 10.30.0.0/16", 5.35]].forEach(([t, y]) => {
    frame(D, s, 9.2, y, 3.35, 1.25, t, "vpc", { size: 10 });
    svc(D, s, 9.4, y + 0.45, 2.95, 0.55, y > 5 ? "Route 53 Resolver・AD" : "EC2・RDS（プライベート）", y > 5 ? "accent2" : "accent1", { size: 11 });
    arrow(D, s, 8.78, 4.1, 9.18, y + 0.62, { color: "accent3", width: 1.25 });
  });

  s = D.slide("社内向けの業務システム（閉域）", "インターネットに公開しない業務システムは、**IGW を付けず、社内からだけ届く**ように作る",
    "社員だけが使う勤怠・経費・在庫などのシステムは、インターネット向けの入口を作らず、社内から VPN・Direct Connect 経由で内部向け（internal）の ALB に接続する。EC2 から AWS のサービス（S3・Systems Manager・CloudWatch など）を使うときは、NAT ではなく VPC エンドポイントを使えば、インターネットへの経路がまったくない VPC にできる。DNS は Route 53 のプライベートホストゾーンで社内向けの名前を付ける。");
  await D.flow(s, [
    { t: "社員の PC", d: "社内ネットワークから接続", icon: "FaLaptop", color: "accent3" },
    { t: "VPN・Direct Connect", d: "インターネットを通らない（または暗号化）", icon: "FaRoute", color: "accent4" },
    { t: "内部向け ALB", d: "プライベートサブネット。社内の IP だけ許可", icon: "FaScaleBalanced", color: "accent5" },
    { t: "EC2・RDS", d: "プライベート。IGW も NAT もない", icon: "FaServer", color: "accent1" },
    { t: "VPC エンドポイント", d: "S3・SSM・CloudWatch へ閉じた経路で", icon: "FaPlug", color: "accent2" },
  ], { x: 0.6, y: 1.9, w: 12.13, h: 2.15, size: 12 });
  D.table(s, [
    ["", "公開する Web（②）", "社内向け（閉域）"],
    ["入口", "インターネット向け ALB（パブリック）", "内部向け ALB（プライベート）"],
    ["IGW・NAT", "あり", "なし（VPC エンドポイントで代用）"],
    ["名前解決", "Route 53 パブリックホストゾーン", "Route 53 プライベートホストゾーン・Resolver"],
    ["サーバーへのログイン", "Session Manager", "Session Manager（ssm・ssmmessages のエンドポイント）"],
    ["パッチの取得", "NAT 経由でリポジトリへ", "S3 のゲートウェイエンドポイント経由（AL2023 のリポジトリは S3 上）"],
  ], { x: 0.6, y: 4.25, w: 12.13, colW: [2.4, 4.0, 5.73], size: 13, rowH: 0.42, boldFirst: true });

  s = D.slide("オンプレミスからの移行：7つの R", "移行は「全部そのまま持っていく」だけではない。**システムごとに7つの方針から選ぶ**",
    "AWS の移行戦略では、移行の方針を7つの R に分けて考える。まずは手早く Rehost（リフト＆シフト）で移し、落ち着いてからマネージドサービスへの置き換え（Replatform）や作り直し（Refactor）で最適化する二段階の進め方がよく取られる。サーバーの丸ごとコピーには AWS Application Migration Service、DB の移行には AWS DMS、VMware の VM をそのまま移すには Amazon Elastic VMware Service などが使える。AI で移行を支援する AWS Transform も登場している。");
  D.table(s, [
    ["方針", "内容", "例"],
    ["Rehost（リホスト）", "そのまま EC2 に移す（リフト＆シフト）", "Application Migration Service でサーバーを丸ごとコピー"],
    ["Replatform（リプラットフォーム）", "少しだけ変えて、マネージドを使う", "DB サーバーを RDS に、ファイルサーバーを FSx に"],
    ["Refactor（リファクタリング）", "クラウド向けに作り直す", "コンテナ化・サーバーレス化"],
    ["Repurchase（再購入）", "SaaS 製品に乗り換える", "自社メールサーバー → Microsoft 365 など"],
    ["Relocate（リロケート）", "仮想化基盤ごと移す", "VMware の VM を AWS 上の VMware 環境へ"],
    ["Retire（廃止）", "使っていないので捨てる", "棚卸しで見つかった不要なサーバー"],
    ["Retain（保持）", "今は移さない", "特殊な機器につながるシステム・更新予定のもの"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.2, 4.0, 4.93], size: 13, rowH: 0.5, boldFirst: true });
  await D.callout(s, "移行は **棚卸し（何があるか）→ 方針決め（7R）→ 小さく試す → 本番移行** の順。サーバー編で学んだ構成・パラメータ・テストの考え方がそのまま役立つ", { x: 0.6, y: 6.15, w: 12.13, h: 0.7, kind: "tip" });

  // ========== 05 ==========
  D.section("05", "止めない・守る", "バックアップと災害対策、マルチアカウント、セキュリティと監視の「定番の形」");

  s = D.slide("バックアップと災害対策（DR）", "**RPO（どこまで戻れればよいか）と RTO（どれだけで復旧したいか）**を先に決め、4つの方式から選ぶ",
    "RPO（目標復旧時点）は「障害が起きたとき、どの時点のデータまで戻せればよいか」、RTO（目標復旧時間）は「どれくらいの時間で再開したいか」。短くするほど費用が上がる。日本では東京リージョンを本番、大阪リージョンを DR 先にするのが定番。まずは AWS Backup で別リージョンへのバックアップのコピーから始め、重要度に応じてパイロットライトやウォームスタンバイに進める。どの方式でも、定期的に切り替えと復元の訓練をする。");
  const dr = [["バックアップ＆リストア", "バックアップを大阪にコピー。障害時に作り直して復元", "数時間〜1日", "数時間", "小", "accent2"], ["パイロットライト", "DB だけ大阪で常に複製。サーバーは止めておき、障害時に起動", "数十分〜", "数分", "中", "accent5"], ["ウォームスタンバイ", "大阪で小さな構成が常に動く。障害時に拡大して切り替え", "数分〜", "数秒〜数分", "中〜大", "accent1"], ["マルチサイト（アクティブ/アクティブ）", "東京と大阪の両方で本番が動く", "ほぼゼロ", "ほぼゼロ", "大", "accent4"]];
  D.table(s, [
    ["方式", "やり方", "RTO", "RPO", "費用"],
    ...dr.map(([a, b, c, d2, e2, col]) => [{ t: a, b: true, color: col }, b, { t: c, align: "center" }, { t: d2, align: "center" }, { t: e2, align: "center", b: true }]),
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.3, 5.0, 1.4, 1.4, 1.03], size: 13, rowH: 0.62 });
  D.text(s, "費用と復旧の速さはトレードオフ", { x: 0.6, y: 5.05, w: 6, h: 0.35, size: 14, bold: true, margin: 0 });
  D.line(s, 0.9, 5.65, 12.4, 5.65, { color: "accent3", width: 3, both: true });
  ["バックアップ", "パイロットライト", "ウォームスタンバイ", "マルチサイト"].forEach((t, i) => {
    const c = 1.7 + i * 3.2;
    D.rect(s, c - 0.12, 5.53, 0.24, 0.24, { fill: dr[i][5], ellipse: true });
    D.text(s, t, { x: c - 1.1, y: 5.85, w: 2.2, h: 0.35, size: 12, bold: true, align: "center", color: dr[i][5], margin: 0 });
  });
  D.text(s, "安い・復旧は遅い", { x: 0.6, y: 6.3, w: 3, h: 0.35, size: 12, color: "accent3", margin: 0 });
  D.text(s, "高い・ほぼ止まらない", { x: 9.7, y: 6.3, w: 3.03, h: 0.35, size: 12, color: "accent3", margin: 0, align: "right" });

  s = D.slide("マルチアカウント構成（ランディングゾーン）", "会社で AWS を使うなら、**最初にアカウントの「土台」を作る**。Control Tower で推奨の形を自動で用意できる",
    "ランディングゾーンは、複数のアカウントを安全に使うための土台のこと。AWS Control Tower を使うと、管理アカウント・ログ保管アカウント・監査アカウントと、全アカウントの CloudTrail・Config を集約する設定、ガードレール（禁止事項や検知ルール）が自動で作られる。新しいアカウントは Account Factory で同じ設定のまま払い出せる。社員は IAM Identity Center で1回ログインし、担当のアカウントにだけ入れる。");
  D.box(s, 0.6, 1.95, 7.6, 0.7, "管理アカウント：Organizations・Control Tower・Identity Center・請求", { fill: "text2", color: "bg1", bold: true, size: 13 });
  const lz = [["Security OU", [["ログ保管", "全アカウントの CloudTrail・Config を集約"], ["監査", "GuardDuty・Security Hub の管理者"]], "accent4"], ["Workloads OU", [["本番（prod）", "サービスごとに分けることも"], ["stg・dev", "検証・開発。本番と同じ構成を IaC で"]], "accent1"], ["Sandbox OU", [["個人の検証", "予算の上限・定期的に削除"]], "accent5"]];
  lz.forEach(([ou, accs, c], i) => {
    const x = 0.6 + i * 2.6;
    D.box(s, x, 2.95, 2.4, 0.55, ou, { fill: c, color: "bg1", bold: true, size: 13 });
    accs.forEach(([a, d], k) => {
      const y = 3.65 + k * 1.35;
      D.rect(s, x, y, 2.4, 1.2, { fill: "bg2", round: true, line: c });
      D.text(s, a, { x: x + 0.1, y: y + 0.08, w: 2.2, h: 0.35, size: 13, bold: true, color: c, margin: 0 });
      D.text(s, d, { x: x + 0.1, y: y + 0.45, w: 2.2, h: 0.7, size: 11, margin: 0 });
    });
    arrow(D, s, 4.4, 2.67, x + 1.2, 2.93, { color: "accent3", width: 1.25 });
  });
  D.box(s, 0.6, 6.4, 7.6, 0.45, "SCP（ガードレール）：東京・大阪以外のリージョン禁止、CloudTrail の停止禁止 など", { fill: "accent4", fillT: 82, bold: true, size: 12 });
  await D.cards(s, [
    { title: "なぜ分けるのか", body: ["本番を開発者の操作ミスから守る", "請求をシステム・部署ごとに分ける", "権限の範囲をアカウント単位で区切れる"], color: "accent1", titleColor: "accent1" },
    { title: "最初にそろえるもの", body: ["全アカウントの CloudTrail と Config", "GuardDuty・Security Hub の一括有効化", "Budgets とタグのルール", "ネットワーク（Transit Gateway）の共有"], color: "accent2", titleColor: "accent2" },
  ], { x: 8.45, y: 1.9, w: 4.28, h: 4.95, cols: 1, size: 12, titleSize: 15, gapP: 5, titleH: 0.35 });

  s = D.slide("セキュリティの定番構成", "**入口で防ぐ・中で絞る・記録する・検知する・直す**。1つの対策に頼らず、層を重ねる（多層防御）",
    "ここに挙げた多くはチェックを入れるだけで有効になる。特に CloudTrail（全リージョン）・GuardDuty・Security Hub・IAM Access Analyzer は、アカウントを作ったらすぐ有効にする（④の Day 0 作業）。検知した結果は EventBridge で拾って、SNS でメールやチャットに通知したり、Lambda で自動的に対処したりできる。");
  const sec = [
    ["入口で防ぐ", "WAF（CloudFront・ALB）・Shield・CloudFront（オリジンを隠す）", "FaFilter", "accent4"],
    ["中で絞る", "SG・NACL・プライベートサブネット・IAM 最小権限・SCP", "FaLock", "accent1"],
    ["データを守る", "KMS で暗号化（EBS・S3・RDS）・Secrets Manager・S3 ブロックパブリックアクセス", "FaKey", "accent5"],
    ["記録する", "CloudTrail（全リージョン・ログ保管アカウントへ）・Config・VPC フローログ・ALB アクセスログ", "FaFileLines", "accent2"],
    ["検知する", "GuardDuty（脅威）・Security Hub（設定の点検）・Inspector（脆弱性）・Access Analyzer", "FaUserSecret", "accent4"],
    ["直す・知らせる", "EventBridge → SNS（通知）・Lambda（自動対処）・Systems Manager（パッチ）", "FaBell", "accent1"],
  ];
  for (let i = 0; i < sec.length; i++) {
    const [t, d, ic, c] = sec[i];
    const y = 1.9 + i * 0.82;
    D.rect(s, 0.6, y, 12.13, 0.72, { fill: "bg2", round: true, radius: 0.06 });
    await D.icon(s, ic, 0.75, y + 0.12, 0.48, c);
    D.text(s, t, { x: 1.4, y, w: 2.2, h: 0.72, size: 15, bold: true, color: c, valign: "middle", margin: 0 });
    D.text(s, d, { x: 3.6, y, w: 9.0, h: 0.72, size: 14, valign: "middle", margin: 0 });
  }

  s = D.slide("監視と運用の定番構成", "**集める（メトリクス・ログ）→ 判定する（アラーム）→ 知らせる（SNS）→ 直す（自動復旧）**の流れを作る",
    "EC2 には CloudWatch エージェントを入れてメモリ・ディスクとアプリのログを集め、ALB・RDS は標準のメトリクスを使う。アラームは SNS トピックに通知し、メールやチャット（Slack・Teams 連携）に流す。外から定期的にサイトを確認する CloudWatch Synthetics（Canary）を加えると、利用者目線の死活監視になる。パッチは Systems Manager の Patch Manager、バックアップは AWS Backup で計画的に自動化する。");
  const mon = [["集める", ["CloudWatch エージェント（メモリ・ディスク・ログ）", "ALB・RDS の標準メトリクス", "CloudWatch Logs（保持期間を決める）"], "FaChartLine", "accent2"], ["判定する", ["CloudWatch アラーム（しきい値・期間）", "複合アラーム（複数条件）", "Synthetics で外形監視"], "FaBell", "accent4"], ["知らせる", ["SNS トピック（ops-alerts）", "メール・Slack・Teams", "重要度で宛先を分ける"], "FaEnvelope", "accent5"], ["直す", ["Auto Scaling の入れ替え", "EC2 の自動復旧アクション", "Systems Manager の自動化"], "FaWrench", "accent1"]];
  await D.flow(s, mon.map(([t, d, ic, c]) => ({ t, d, icon: ic, color: c })), { x: 0.6, y: 1.9, w: 12.13, h: 2.7, size: 12, bullet: true, titleH: 0.45 });
  D.table(s, [
    ["定期的な運用", "使うサービス", "頻度の例"],
    ["OS のパッチ適用", "Systems Manager Patch Manager・メンテナンスウィンドウ", "月1回（緊急時は随時）"],
    ["バックアップと復元テスト", "AWS Backup（EC2・EBS・RDS・EFS）", "毎日取得・四半期ごとに復元訓練"],
    ["費用の確認", "Cost Explorer・Budgets・Cost Anomaly Detection", "週1回・異常時は通知"],
    ["セキュリティの確認", "Security Hub・GuardDuty の検出結果", "毎日（重大なものは通知）"],
  ], { x: 0.6, y: 4.85, w: 12.13, colW: [3.0, 5.6, 3.53], size: 13, rowH: 0.4, boldFirst: true });

  // ========== 06 ==========
  D.section("06", "データ・AI と構成の選び方", "データをためて分析する基盤、生成 AI を使う構成、そして構成の選び方とよくある失敗");

  s = D.slide("データ分析基盤（データレイク）", "**S3 にとにかくためて、必要なときに SQL で分析**する。サーバーを持たずに始められる",
    "業務システムの DB・アプリのログ・外部データなどを S3 に集め（データレイク）、AWS Glue でデータの形式を整理してカタログ（どこに何があるかの台帳）を作る。Amazon Athena を使うと、S3 のファイルにそのまま SQL を投げて分析でき、読んだデータ量だけの課金。大量のデータを高速に集計し続けるなら Amazon Redshift（データウェアハウス）を使う。結果は Amazon Quick（旧 QuickSight を含む BI・AI のサービス群）などでグラフにして共有する。");
  const da = [["FaDatabase", "業務 DB・ログ\n外部データ", "accent3"], ["FaFileImport", "取り込み\nDMS・Kinesis・Glue", "accent1"], ["FaBucket", "S3\nデータレイク", "accent2"], ["FaTableList", "Glue\nカタログ・変換", "accent5"], ["FaMagnifyingGlass", "Athena・Redshift\nSQL で分析", "accent4"], ["FaChartPie", "Quick など\nBI・ダッシュボード", "accent1"]];
  for (let i = 0; i < da.length; i++) {
    const [ic, t, c] = da[i];
    await node(D, s, 0.6 + i * 2.08, 2.0, t, ic, c, { w: 1.7, isz: 0.62, size: 12, lh: 0.62 });
    if (i < da.length - 1) arrow(D, s, 2.02 + i * 2.08, 2.31, 2.76 + i * 2.08, 2.31, { color: "accent3", width: 2 });
  }
  await D.cards(s, [
    { title: "S3 に置く理由", body: ["容量無制限・安い・高耐久", "形式を問わず置ける（CSV・JSON・Parquet）", "分析ツールを後から選べる"], color: "accent2", titleColor: "accent2" },
    { title: "よくある工夫", body: ["日付ごとにフォルダ（パーティション）を分ける", "列指向の Parquet 形式にして Athena を安く速く", "生データ・整形済み・集計済みで層を分ける"], color: "accent5", titleColor: "accent5" },
    { title: "インフラの担当範囲", body: ["S3 のバケット設計と権限（Lake Formation）", "取り込みの経路（VPC エンドポイント・DMS）", "費用の監視（Athena は読んだ量で課金）"], color: "accent1", titleColor: "accent1" },
  ], { x: 0.6, y: 3.65, w: 12.13, h: 3.2, cols: 3, size: 13, titleSize: 15, gapP: 5, titleH: 0.35 });

  s = D.slide("生成 AI の構成（RAG）", "Amazon Bedrock で AI モデルを API として使い、**社内文書を検索して答えさせる（RAG）**のが現場で多い形",
    "Amazon Bedrock は、複数の会社の生成 AI モデル（Anthropic の Claude、Amazon Nova など）を同じ API で使えるマネージドサービス。RAG（検索拡張生成）では、社内のマニュアルや規程を S3 に置き、Bedrock のナレッジベースが文書を分割してベクトル化し、質問に近い文書を検索して AI に渡して回答させる。入力したデータがモデルの学習に使われない点や、VPC エンドポイント（PrivateLink）で閉じた経路から使える点が、企業で選ばれる理由。AI エージェントを動かす基盤として Amazon Bedrock AgentCore も登場している。");
  const rag = [["FaUsers", "社員\n（チャット画面）", "accent3", 0.6, 2.3], ["FaDoorOpen", "API Gateway\n＋Lambda", "accent1", 2.9, 2.3], ["FaBrain", "Amazon Bedrock\nAI モデル", "accent4", 5.4, 2.3], ["FaMagnifyingGlass", "ナレッジベース\n（ベクトル検索）", "accent5", 5.4, 4.3], ["FaBucket", "S3\n社内文書", "accent2", 2.9, 4.3]];
  for (const [ic, t, c, x, y] of rag) await node(D, s, x, y, t, ic, c, { w: 1.8, isz: 0.62, size: 12, lh: 0.62 });
  arrow(D, s, 2.05, 2.61, 3.25, 2.61, { color: "accent3", width: 2 });
  arrow(D, s, 4.35, 2.61, 5.75, 2.61, { color: "accent3", width: 2 });
  arrow(D, s, 6.3, 3.6, 6.3, 4.25, { color: "accent5", both: true });
  arrow(D, s, 4.35, 4.61, 5.75, 4.61, { color: "accent2", width: 2 });
  D.text(s, "① 質問", { x: 2.05, y: 2.2, w: 1.0, h: 0.3, size: 11, bold: true, color: "accent3", margin: 0 });
  D.text(s, "③ 回答を生成", { x: 4.4, y: 2.2, w: 1.3, h: 0.3, size: 11, bold: true, color: "accent4", margin: 0 });
  D.text(s, "② 関連する文書を検索", { x: 6.45, y: 3.75, w: 2.0, h: 0.3, size: 11, bold: true, color: "accent5", margin: 0 });
  D.text(s, "取り込み・ベクトル化", { x: 4.35, y: 4.22, w: 1.45, h: 0.3, size: 10, color: "accent2", margin: 0 });
  await D.callout(s, "① 社員が質問 → ② ナレッジベースが質問に近い社内文書を検索 → ③ 文書と質問をまとめて AI モデルに渡し、**根拠つきで回答**。AI が知らない社内の情報にも答えられる", { x: 0.6, y: 5.75, w: 7.95, h: 1.1, kind: "info", size: 12 });
  await D.cards(s, [
    { icon: "FaLock", title: "データの扱い", body: "入力はモデルの学習に使われない。PrivateLink で閉域から利用", color: "accent1" },
    { icon: "FaUserShield", title: "権限", body: "IAM で使えるモデルを制限。文書ごとのアクセス権も考える", color: "accent5" },
    { icon: "FaCoins", title: "費用", body: "入力・出力のトークン数で課金。Budgets で上限の監視を", color: "accent2" },
    { icon: "FaShieldHalved", title: "ガードレール", body: "Bedrock Guardrails で不適切な入出力や個人情報をブロック", color: "accent4" },
  ], { x: 8.8, y: 1.85, w: 3.93, h: 5.0, cols: 1, size: 12, titleSize: 14, layout: "row", iconSize: 0.38, gapY: 0.15 });

  s = D.slide("構成の選び方", "迷ったら、この順に質問して**候補をしぼる**。そのうえで可用性・セキュリティ・コストの要件で足し引きする",
    "ここで選んだ形をベースに、Well-Architected の6つの柱で見直す。たとえば社内向けなら閉域にする、止められないなら DR を足す、公開サイトなら CloudFront と WAF を足す、という具合。構成が決まったら、④の流れで設計書（パラメータシート）に落とし込む。");
  const q = [
    ["動的な処理がない（HTML・画像だけ）？", "④ 静的サイト（S3＋CloudFront）", "accent2"],
    ["既存のアプリやパッケージをそのまま動かす？", "② Web 3層構成（EC2）", "accent1"],
    ["コンテナで開発している・頻繁にリリースする？", "コンテナ（ECS on Fargate）", "accent5"],
    ["イベントで動く・アクセスが少なく波がある？", "サーバーレス（Lambda）", "accent4"],
  ];
  q.forEach(([qq, a, c], i) => {
    const y = 1.95 + i * 1.08;
    D.box(s, 0.6, y, 5.6, 0.82, qq, { fill: "bg2", line: c, bold: true, size: 14 });
    arrow(D, s, 6.25, y + 0.41, 6.95, y + 0.41, { color: c, width: 2 });
    D.text(s, "はい", { x: 6.25, y: y + 0.02, w: 0.7, h: 0.3, size: 11, bold: true, color: c, align: "center", margin: 0 });
    D.box(s, 7.0, y, 5.73, 0.82, a, { fill: c, color: "bg1", bold: true, size: 15 });
    if (i < q.length - 1) { arrow(D, s, 3.4, y + 0.84, 3.4, y + 1.06, { color: "accent3" }); D.text(s, "いいえ", { x: 3.5, y: y + 0.82, w: 0.8, h: 0.26, size: 10, bold: true, color: "accent3", margin: 0 }); }
  });
  D.text(s, "＋ 要件で足す", { x: 0.6, y: 6.25, w: 2.0, h: 0.5, size: 15, bold: true, valign: "middle", margin: 0 });
  [["公開 → CloudFront・WAF", "accent5"], ["社内だけ → 閉域・VPN", "accent3"], ["止められない → DR", "accent4"], ["会社で使う → マルチアカウント", "accent2"]].forEach(([t, c], i) => D.chip(s, 2.55 + i * 2.56, 6.27, 2.46, 0.46, t, c, { size: 11 }));

  s = D.slide("費用の効き方", "構成ごとに**お金がかかるポイントが違う**。見積もりでは「常時動くもの」と「量に比例するもの」を分けて考える",
    "常時動くもの（EC2・RDS・NAT ゲートウェイ・ALB・パブリック IPv4）は、使っていなくても時間で課金される。量に比例するもの（データ転送・Lambda のリクエスト・S3 の容量・Athena の読み取り量）は、アクセスやデータが増えると増える。本番では Savings Plans・リザーブドインスタンスで常時動くものを割り引き、検証環境は夜間・休日に止める（またはその都度作って消す）と効果が大きい。");
  D.table(s, [
    ["構成", "主にお金がかかるところ", "節約の定番"],
    ["Web 3層", "EC2・RDS（マルチ AZ で約2倍）・NAT ゲートウェイ・ALB", "Savings Plans・RI、検証環境の夜間停止、サイズの見直し"],
    ["3層＋エッジ", "上記＋CloudFront の転送量・WAF のルール数とリクエスト", "キャッシュ率を上げてオリジンへの通信を減らす"],
    ["静的サイト", "CloudFront の転送量（S3 の保存料は小さい）", "画像の圧縮・キャッシュ期間の設定"],
    ["サーバーレス", "リクエスト数・実行時間・DynamoDB の読み書き", "メモリ設定の調整、不要な呼び出しを減らす"],
    ["コンテナ", "Fargate の vCPU・メモリ × 時間・NAT", "タスクサイズの見直し、Fargate Spot、Savings Plans"],
    ["閉域・ハイブリッド", "Direct Connect・VPN・Transit Gateway・インターフェイス型エンドポイント", "エンドポイントを共有 VPC に集約"],
    ["分析・AI", "Athena の読み取り量・Redshift・Bedrock のトークン数", "Parquet 化・パーティション、プロンプトの短縮"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.2, 5.4, 4.53], size: 13, rowH: 0.6, boldFirst: true });

  s = D.slide("よくある失敗（アンチパターン）", "どれも**最初の設計で避けられる**。構成図を描いたら、このリストで見直す",
    "特に多いのが、AZ を1つしか使わない・DB をパブリックサブネットに置く・SSH を全開放する、の3つ。また、本番と開発を同じアカウント・同じ VPC に置くと、開発の操作ミスで本番が止まる事故につながる。バックアップは「取っている」だけでなく、実際に復元できるかを確かめるまでが対策。");
  D.table(s, [
    ["失敗", "何が起きるか", "こうする"],
    ["1つの AZ にしか置かない", "AZ の障害でサービス全体が停止", "すべての層を2つ以上の AZ に"],
    ["DB をパブリックサブネットに置く", "インターネットから DB に接続を試みられる", "DB 用のプライベートサブネット、db-sg は web-sg からだけ"],
    ["SG で 22番・3389番を 0.0.0.0/0 に開放", "総当たり攻撃・乗っ取り", "Session Manager、ポートは開けない"],
    ["本番と開発が同じアカウント", "開発の操作ミスで本番が止まる・消える", "アカウントを分ける（Organizations）"],
    ["VPC の CIDR を適当に決める", "社内や他の VPC と重なってつなげない", "全社の IP アドレス台帳で割り当てる"],
    ["バックアップを取るだけ", "いざというときに復元できない", "定期的に復元訓練。別リージョンにもコピー"],
    ["手作業だけで構築", "本番と検証で設定がずれる、再現できない", "設計書（パラメータシート）と IaC"],
    ["予算・アラームなし", "障害や高額請求に気づかない", "Budgets・CloudWatch アラーム・SNS を最初に"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.6, 3.9, 4.63], size: 13, rowH: 0.55, boldFirst: true });

  s = D.slide("まとめ", "定番の形を覚え、**要件（公開範囲・止められなさ・規模・チーム）**に合わせて足し引きする");
  await D.cards(s, [
    { icon: "FaLayerGroup", title: "基本は Web 3層", body: "ALB → EC2（Auto Scaling）→ RDS マルチ AZ を2つの AZ に。④で作る", color: "accent1" },
    { icon: "FaGlobe", title: "公開するなら手前を固める", body: "CloudFront・WAF・ACM。静的なものは S3 から", color: "accent5" },
    { icon: "FaBolt", title: "モダンな選択肢", body: "サーバーレスとコンテナ。アプリの作りとチームで選ぶ", color: "accent4" },
    { icon: "FaRoute", title: "社内とつなぐ", body: "VPN・Direct Connect・Transit Gateway。閉域ならエンドポイント", color: "accent2" },
    { icon: "FaBoxArchive", title: "止めないための DR", body: "RPO・RTO を決めて4方式から。東京＋大阪が定番", color: "accent1" },
    { icon: "FaSitemap", title: "会社ならマルチアカウント", body: "Control Tower・Identity Center・ガードレールで土台を作る", color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.1, cols: 3, size: 13, titleSize: 15 });
  await D.callout(s, "次は **AWS ④「構築の進め方と手順」**：Web 3層構成を、要件定義・設計からアカウントの初期設定、ネットワーク・サーバー・DB・監視・IaC・テスト・後片付けまで順番に作る", { x: 0.6, y: 6.1, w: 12.13, h: 0.75, kind: "info" });
};
