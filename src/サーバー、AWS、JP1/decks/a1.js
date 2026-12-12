// AWS 編 ① AWSとは（クラウドの考え方・メリット・できること）
const { awsMap } = require("./aws-common");
const { frame, node, svc, arrow } = require("./aws-draw");

module.exports = async (D) => {
  let s;
  const HX = D.T.colors;
  D.titleSlide({
    series: "AWS 編 ①",
    title: "AWSとは",
    subtitle: "クラウドの考え方、他と比べたメリットと注意点、何ができるか、料金と責任の分担を、はじめての人向けに整理する",
  });

  s = D.slide("このシリーズの全体像", "①で「AWSとは何か・なぜ使うのか」をつかみ、②でサービス、③で構成、④で構築の手順へ進む");
  await awsMap(D, s, "a1");

  s = D.slide("この資料で学ぶこと", "サーバー編で学んだ「物理サーバー → 仮想化」の**次の段階がクラウド**。違いを意識しながら読む");
  await D.steps(s, [
    { n: "01", t: "クラウドとは", d: "オンプレミス・仮想化との違い、IaaS / PaaS / SaaS、クラウドの5つの特徴" },
    { n: "02", t: "AWSとは", d: "Amazon のクラウド。歴史・規模・世界と日本のデータセンター・シェア" },
    { n: "03", t: "他と比べたメリット", d: "オンプレミスとの比較、Azure・Google Cloud との比較、デメリットと注意点" },
    { n: "04", t: "何ができるか", d: "サービスの分類、よくある使い道、最初に覚えるサービス" },
    { n: "05", t: "料金のしくみ", d: "従量課金・割引の種類・料金の目安・無料プラン・請求で驚かないための設定" },
    { n: "06", t: "責任共有と情報収集", d: "AWS と利用者の責任の分け方、よくある事故、最新情報の集め方と学び方" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.72, gap: 0.1, titleW: 2.7 });

  // ========== 01 ==========
  D.section("01", "クラウドとは", "サーバーやネットワークを「買って持つ」のではなく、ネット経由で「必要な分だけ借りる」");

  s = D.slide("クラウドのイメージ", "オンプレミスは**自家発電**、クラウドは**電力会社から電気を買う**のに近い。使った分だけ払い、設備の面倒は事業者が見る",
    "オンプレミス（on-premises）は「自社の敷地内」という意味。サーバーを購入し、データセンターやサーバールームに設置して自分たちで運用する形。クラウドでは、AWS などの事業者が世界中に持つ巨大なデータセンターの設備を、インターネット経由で必要な分だけ借りる。電気のように、使わないときは止めれば料金もほぼかからない。");
  D.text(s, "オンプレミス：買って、置いて、守る", { x: 0.6, y: 1.85, w: 5.9, h: 0.4, size: 16, bold: true, color: "accent3", margin: 0 });
  const onp = [["見積もり・購入", "数週間〜数か月"], ["ラックに設置・配線", "データセンター作業"], ["OS・ミドルの構築", "サーバー編③の手順"], ["保守・故障交換・更新", "5年ごとに買い替え"]];
  onp.forEach(([t, d], i) => {
    const y = 2.35 + i * 0.78;
    D.box(s, 0.6, y, 2.9, 0.62, t, { fill: "accent3", color: "bg1", bold: true, size: 14 });
    D.text(s, d, { x: 3.65, y, w: 2.8, h: 0.62, size: 13, valign: "middle", margin: 0 });
  });
  D.text(s, "クラウド：画面で選んで、すぐ使う", { x: 6.9, y: 1.85, w: 5.8, h: 0.4, size: 16, bold: true, color: "accent1", margin: 0 });
  const cld = [["画面・コマンドで注文", "数分で起動"], ["台数・性能を選ぶ", "後から変更できる"], ["OS・ミドルの構築", "マネージドなら不要"], ["使った分だけ支払い", "止めれば課金も止まる"]];
  cld.forEach(([t, d], i) => {
    const y = 2.35 + i * 0.78;
    D.box(s, 6.9, y, 2.9, 0.62, t, { fill: "accent1", color: "bg1", bold: true, size: 14 });
    D.text(s, d, { x: 9.95, y, w: 2.78, h: 0.62, size: 13, valign: "middle", margin: 0 });
  });
  await D.callout(s, "クラウドでも中で動いているのは**物理サーバーと仮想化**。サーバー編で学んだ CPU・メモリ・ディスク・ネットワーク・OS の知識は、そのまま使える", { x: 0.6, y: 5.6, w: 12.13, h: 1.05, kind: "point" });

  s = D.slide("オンプレミス・仮想化・クラウドの違い", "クラウドは「仮想化基盤を自分で持たずに、**できあがった仮想化基盤をサービスとして借りる**」もの",
    "仮想化（サーバー編の仮想編）では、物理サーバーとハイパーバイザーを自社で買って運用し、その上に VM を作った。クラウドでは、その仮想化基盤を AWS が用意・運用しており、利用者は VM（EC2）やデータベースなどを画面から借りるだけ。");
  D.table(s, [
    ["比べる点", "オンプレミス（物理）", "オンプレミス（仮想化）", "クラウド（AWS）"],
    ["サーバーの用意", "1台ずつ購入・設置", "ホストを購入、VM はすぐ作れる", "画面から数分で作れる"],
    ["初期費用", "大きい（機器・ラック・回線）", "大きい（ホスト・ストレージ）", "原則なし"],
    ["支払い方", "買い切り＋保守費", "買い切り＋保守費＋ライセンス", "使った分だけ（秒・時間・GB 単位）"],
    ["増やす・減らす", "買い足し。減らせない", "ホストの空きの範囲で", "ほぼ制限なく増減できる"],
    ["ハードの故障対応", "自分たち", "自分たち", "AWS（利用者は冗長化の設計）"],
    ["管理する範囲", "建物・電源からアプリまで全部", "ハードからアプリまで", "OS から上（サービスによってはもっと少ない）"],
    ["向いている場面", "特殊な機器・厳しい規制", "社内に基盤チームがいる", "変化が大きい・早く始めたい"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.0, 3.2, 3.2, 3.73], size: 13, rowH: 0.6, boldFirst: true });

  s = D.slide("IaaS・PaaS・SaaS", "クラウドは**どこまで事業者に任せるか**で3つに分かれる。任せるほど楽になり、自由度は下がる",
    "IaaS（Infrastructure as a Service）はサーバーやネットワークといったインフラを借りる形で、OS から上は利用者が管理する。PaaS（Platform as a Service）は OS やミドルウェアまで事業者が管理し、利用者はアプリとデータに集中する。SaaS（Software as a Service）は完成したソフトをそのまま使う形。AWS は主に IaaS と PaaS を提供している。");
  const layersT = ["物理サーバー・NW", "仮想化", "OS", "ミドルウェア", "アプリケーション", "データ"];
  const colsT = [["オンプレミス", 0], ["IaaS", 2], ["PaaS", 4], ["SaaS", 5]];
  colsT.forEach(([name, managed], ci) => {
    const x = 0.6 + ci * 1.95;
    D.text(s, name, { x, y: 2.35, w: 1.8, h: 0.38, size: 15, bold: true, align: "center", margin: 0 });
    layersT.forEach((L, li) => {
      const y = 5.85 - li * 0.6;
      const byVendor = li < managed;
      D.box(s, x, y, 1.8, 0.52, L, { fill: byVendor ? "accent3" : "accent1", fillT: byVendor ? 20 : 0, color: "bg1", bold: true, size: 12 });
    });
  });
  D.rect(s, 0.6, 6.5, 0.3, 0.22, { fill: "accent1" });
  D.text(s, "利用者が管理", { x: 0.95, y: 6.45, w: 1.6, h: 0.32, size: 11, margin: 0, valign: "middle" });
  D.rect(s, 2.6, 6.5, 0.3, 0.22, { fill: "accent3", fillT: 20 });
  D.text(s, "事業者が管理", { x: 2.95, y: 6.45, w: 1.6, h: 0.32, size: 11, margin: 0, valign: "middle" });
  D.table(s, [
    ["種類", "AWS での例"],
    ["IaaS", "Amazon EC2（仮想サーバー）、Amazon VPC（ネットワーク）、Amazon EBS（ディスク）"],
    ["PaaS", "Amazon RDS（データベース）、AWS Lambda（プログラムを動かすだけ）、AWS Elastic Beanstalk"],
    ["SaaS", "Amazon Connect（コールセンター）、Amazon WorkSpaces（仮想デスクトップ）"],
  ], { x: 8.5, y: 1.85, w: 4.23, colW: [0.9, 3.33], size: 12, rowH: 0.95, boldFirst: true });
  D.text(s, "SaaS でも**データと利用者の権限**は利用者の責任。AWS は IaaS と PaaS が中心で、同じ「DB を使う」でも、EC2 に自分で入れる（IaaS）か、RDS を借りる（PaaS）かを選べる", { x: 8.5, y: 5.95, w: 4.23, h: 0.95, size: 12, color: "accent3", margin: 0 });

  s = D.slide("クラウドの5つの特徴", "米国 NIST の定義。**「自分で・すぐに・必要な分だけ・測って払う」**のがクラウド",
    "NIST（米国国立標準技術研究所）が定めたクラウドの定義（SP 800-145）で挙げられている5つの特徴。オンプレミスの仮想化基盤との一番の違いは、申請や調達を待たずに利用者自身が画面から作れること、そして使った量が計測されてその分だけ支払うこと。");
  await D.cards(s, [
    { icon: "FaUserGear", title: "オンデマンド・セルフサービス", body: "担当者に頼まず、利用者が自分で画面やコマンドから作れる", color: "accent1" },
    { icon: "FaGlobe", title: "幅広いネットワークアクセス", body: "インターネット経由で、PC・スマホなどどこからでも使える", color: "accent2" },
    { icon: "FaPeopleGroup", title: "リソースの共有", body: "巨大な設備を多くの利用者で分け合う。だから安く、すぐ用意できる", color: "accent5" },
    { icon: "FaUpRightAndDownLeftFromCenter", title: "すばやい拡張と縮小", body: "アクセスが増えたら増やし、減ったら減らす。自動にもできる", color: "accent4" },
    { icon: "FaGauge", title: "計測されるサービス", body: "使った時間・量が測られ、その分だけ支払う。使い方も見える", color: "accent1" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.0, cols: 5, size: 13, titleSize: 15, titleH: 0.7 });
  D.table(s, [
    ["", "オンプレミスの仮想化基盤", "クラウド"],
    ["サーバーがほしいとき", "申請 → 基盤チームが VM を作る（数日）", "自分で作る（数分）"],
    ["ホストの空きがないとき", "ホストを買い足す（数か月）", "気にしなくてよい（上限緩和の申請はある）"],
    ["費用の決まり方", "基盤の購入費を部署で按分", "使った分が請求書にそのまま出る"],
  ], { x: 0.6, y: 5.05, w: 12.13, colW: [2.6, 4.8, 4.73], size: 13, rowH: 0.42, boldFirst: true });

  // ========== 02 ==========
  D.section("02", "AWSとは", "Amazon Web Services。Amazon.com の社内インフラから生まれた、世界最大級のクラウド");

  s = D.slide("AWS とは", "**Amazon Web Services**：Amazon が提供するクラウド。サーバー・ストレージ・DB・AI など**200を超えるサービス**をネット経由で借りられる",
    "AWS は Amazon.com が自社の EC サイトを運営するために作り上げたインフラと運用のノウハウを、外部の企業にも提供するサービスとして2006年に始まった。数字は2026年11月時点。リージョンとアベイラビリティゾーン（AZ）は②で詳しく扱う。シェアは Synergy Research Group による2026年第1四半期のクラウドインフラ市場の調査。");
  const stats = [["39", "リージョン", "世界の地域ごとのデータセンター群"], ["123", "アベイラビリティゾーン", "リージョンの中の独立した拠点"], ["200+", "サービス", "サーバーから AI まで"], ["28%", "世界シェア 1位", "クラウドインフラ市場（2026年1〜3月）"]];
  stats.forEach(([n, t, d], i) => {
    const x = 0.6 + i * 3.08;
    D.rect(s, x, 1.9, 2.88, 2.4, { fill: "bg2", round: true, radius: 0.08 });
    D.text(s, n, { x, y: 2.0, w: 2.88, h: 1.0, size: 54, bold: true, color: i === 3 ? "accent1" : "text2", align: "center", valign: "middle", margin: 0 });
    D.text(s, t, { x, y: 3.05, w: 2.88, h: 0.45, size: 16, bold: true, align: "center", margin: 0 });
    D.text(s, d, { x: x + 0.15, y: 3.5, w: 2.58, h: 0.7, size: 12, color: "accent3", align: "center", margin: 0 });
  });
  await D.cards(s, [
    { icon: "FaCartShopping", title: "Amazon の EC サイトから生まれた", body: "セールの急なアクセス増に耐えるために作ったインフラと運用の仕組みを、外部にも提供", color: "accent1", layout: "row" },
    { icon: "FaBuilding", title: "あらゆる規模・業種で使われる", body: "個人・スタートアップから大企業・金融・官公庁まで。日本のガバメントクラウドの対象の1つ", color: "accent2", layout: "row" },
    { icon: "FaBook", title: "情報が多い", body: "日本語のドキュメント・ブログ・事例・書籍・勉強会が豊富で、困ったときに調べやすい", color: "accent5", layout: "row" },
  ], { x: 0.6, y: 4.5, w: 12.13, h: 2.35, cols: 3, size: 13, titleSize: 15, iconSize: 0.45 });

  s = D.slide("AWS の歩み", "最初は**ストレージ（S3）と仮想サーバー（EC2）**から。今は AI やエージェントまで広がっている",
    "2006年に S3 と EC2 が登場し、2009年には仮想ネットワークの VPC とデータベースの RDS が加わった。日本では2011年に東京リージョン、2021年に大阪リージョンが開設され、国内で2つのリージョンを使った災害対策ができるようになった。近年は生成 AI（Amazon Bedrock）や AI エージェント関連のサービスが次々に登場している。");
  const tl = [["2006", "S3・EC2", "ストレージと仮想サーバーの提供開始"], ["2009", "VPC・RDS", "仮想ネットワークと DB のマネージドサービス"], ["2011", "東京リージョン", "日本のデータセンターで使えるように"], ["2014", "Lambda", "サーバーを意識しないサーバーレス"], ["2021", "大阪リージョン", "国内2リージョンで災害対策"], ["2023〜", "生成 AI", "Amazon Bedrock、AI エージェント"]];
  D.line(s, 0.9, 3.35, 12.45, 3.35, { color: "accent3", width: 3, arrow: true });
  tl.forEach(([y, t, d], i) => {
    const x = 0.6 + i * 2.05;
    D.rect(s, x + 0.82, 3.2, 0.3, 0.3, { fill: i >= 4 ? "accent1" : "accent2", ellipse: true });
    D.text(s, y, { x, y: 2.45, w: 1.95, h: 0.6, size: 24, bold: true, color: i >= 4 ? "accent1" : "accent2", align: "center", valign: "bottom", margin: 0 });
    D.box(s, x, 3.75, 1.95, 0.6, t, { fill: "text2", color: "bg1", bold: true, size: 14 });
    D.text(s, d, { x: x + 0.05, y: 4.45, w: 1.85, h: 0.95, size: 12, align: "center", margin: 0 });
  });
  await D.callout(s, "AWS は毎年数千件の機能追加・改善を発表する。**資料や記事は書かれた時期を必ず確認**し、最新情報は AWS 公式ブログやドキュメントで確かめる（例：Amazon Linux 2 は2026年6月にサポート終了 → 今は Amazon Linux 2023）", { x: 0.6, y: 5.65, w: 12.13, h: 1.1, kind: "warn" });

  s = D.slide("世界と日本のデータセンター", "**リージョン**＝国や地域ごとの拠点、**AZ**＝リージョン内の独立したデータセンター群。日本には東京と大阪がある",
    "リージョンは世界の地理的な地域ごとに置かれた拠点で、それぞれが独立している。1つのリージョンは複数のアベイラビリティゾーン（AZ）でできていて、AZ どうしは災害の影響を同時に受けないよう離れた場所にあり、高速な専用回線で結ばれている。東京リージョン（ap-northeast-1）は4つの AZ、大阪リージョン（ap-northeast-3）は3つの AZ を持つ。");
  frame(D, s, 0.6, 1.9, 5.6, 3.6, "リージョン：東京（ap-northeast-1）", "region", { size: 13 });
  ["1a", "1c", "1d"].forEach((az, i) => {
    const x = 0.85 + i * 1.78;
    frame(D, s, x, 2.4, 1.6, 2.2, "AZ " + az, "az", { size: 12 });
    for (let k = 0; k < 2; k++) D.box(s, x + 0.2, 2.85 + k * 0.85, 1.2, 0.65, "データ\nセンター", { fill: "accent3", color: "bg1", size: 10, bold: true });
  });
  D.line(s, 2.45, 3.55, 2.63, 3.55, { color: "accent1", width: 2, both: true });
  D.line(s, 4.23, 3.55, 4.41, 3.55, { color: "accent1", width: 2, both: true });
  D.text(s, "AZ 間は離れた場所にあり、低遅延の専用回線で接続。1つの AZ が止まっても、ほかの AZ で動き続けられるように設計する", { x: 0.85, y: 4.7, w: 5.2, h: 0.7, size: 12, color: "accent3", margin: 0 });
  D.table(s, [
    ["拠点", "数（2026年11月）", "使いどころ"],
    ["リージョン", "世界 39（サウジアラビア・チリなど計画中）", "データを置く国・地域を選ぶ"],
    ["AZ", "世界 123、東京 4・大阪 3", "2つ以上に分けて冗長化する"],
    ["エッジロケーション", "世界の主要都市に数百か所以上", "CloudFront・Route 53 で利用者の近くから配信"],
  ], { x: 6.5, y: 1.9, w: 6.23, colW: [1.6, 2.5, 2.13], size: 12, rowH: 0.8, boldFirst: true });
  await D.cards(s, [
    { title: "東京リージョン", body: "ap-northeast-1。日本の本番環境の多くはここ。サービスがそろう", color: "accent1" },
    { title: "大阪リージョン", body: "ap-northeast-3。東京の災害対策（DR）先として使われることが多い", color: "accent2" },
    { title: "米国東部（バージニア北部）", body: "us-east-1。新サービスが最初に出る。CloudFront 用の証明書などはここで作る", color: "accent5" },
  ], { x: 0.6, y: 5.7, w: 12.13, h: 1.15, cols: 3, size: 12, titleSize: 14, titleH: 0.32 });

  s = D.slide("クラウド市場のシェア", "AWS・Microsoft Azure・Google Cloud の**3社で約6割**。AWS は先行者として長く1位を保っている",
    "Synergy Research Group の調査による、2026年第1四半期のクラウドインフラサービス（IaaS・PaaS・ホスティング型プライベートクラウド）の世界シェア。市場全体は1四半期で1,290億ドル規模、前年同期比35%増と、生成 AI の需要もあって伸び続けている。");
  s.addChart(D.pres.charts.BAR, [{ name: "シェア", labels: ["AWS", "Microsoft", "Google", "その他"], values: [28, 21, 14, 37] }], {
    x: 0.6, y: 1.85, w: 6.6, h: 4.95, barDir: "bar", chartColors: [HX.accent1, HX.accent5, HX.accent2, HX.accent3], invertedColors: [HX.accent1],
    showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: '0"%"', dataLabelFontSize: 14, dataLabelFontBold: true, dataLabelColor: HX.dk1, dataLabelFontFace: "+mn-lt",
    catAxisLabelFontSize: 14, catAxisLabelColor: HX.dk1, catAxisLabelFontFace: "+mn-lt", catAxisOrientation: "maxMin",
    valAxisHidden: true, valAxisMaxVal: 45, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false,
    showTitle: true, title: "クラウドインフラ市場シェア（2026年1〜3月）", titleFontSize: 14, titleColor: HX.dk1, titleFontFace: "+mn-lt", varyColors: true,
  });
  D.text(s, "出典：Synergy Research Group（2026年第1四半期）", { x: 0.6, y: 6.75, w: 6.6, h: 0.25, size: 10, color: "accent3", margin: 0 });
  await D.cards(s, [
    { icon: "FaTrophy", title: "AWS が選ばれる理由", body: ["2006年からの実績と事例の多さ", "サービスの種類・機能の多さ", "日本語の情報・技術者・パートナーが多い"], color: "accent1" },
    { icon: "FaChartLine", title: "市場は伸び続けている", body: ["1四半期で約1,290億ドル（前年比 +35%）", "生成 AI 向けの基盤需要が後押し", "オンプレミスからの移行も続く"], color: "accent2" },
  ], { x: 7.5, y: 1.85, w: 5.23, h: 4.95, cols: 1, size: 13, titleSize: 16, gapP: 6 });

  // ========== 03 ==========
  D.section("03", "他と比べたメリット", "オンプレミスと比べて何がうれしいのか。ほかのクラウドと比べてどうか。そして注意すべき点");

  s = D.slide("オンプレミスと比べたメリット", "一番大きいのは**スピードと柔軟さ**。「とりあえず作って試し、だめなら消す」ができる",
    "オンプレミスでは、ピーク時のアクセスを見込んで数年分の機器を先に買う必要があった。クラウドなら最初は小さく始め、必要になったら増やせる。マネージドサービスを使えば、OS のパッチ適用やバックアップ、故障時の切り替えなども AWS に任せられ、少人数でも運用できる。");
  await D.cards(s, [
    { icon: "FaCoins", title: "初期費用なし・従量課金", body: "機器を買わずに始められる。使った分だけ払い、止めれば止まる", color: "accent1" },
    { icon: "FaBolt", title: "すぐ使える", body: "調達に数か月 → 数分。検証環境を作ってすぐ消すこともできる", color: "accent4" },
    { icon: "FaUpRightAndDownLeftFromCenter", title: "増やす・減らすが自在", body: "アクセスに合わせて台数や性能を変える。Auto Scaling で自動化", color: "accent2" },
    { icon: "FaGears", title: "運用を任せられる", body: "マネージドサービスなら、パッチ・バックアップ・切り替えを AWS が担当", color: "accent5" },
    { icon: "FaEarthAsia", title: "止まりにくく、世界に届く", body: "複数 AZ で冗長化、別リージョンで災害対策。海外拠点もすぐ作れる", color: "accent1" },
    { icon: "FaShieldHalved", title: "高いセキュリティ水準", body: "ISO 27001・SOC・ISMAP などの認証を取得済みの設備を使える", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 3, size: 14, titleSize: 16 });

  s = D.slide("お金の考え方：買う から 使う へ", "オンプレミスは**ピークに合わせて先に買う**（余りが無駄）。クラウドは**需要に合わせて増減**できる",
    "オンプレミスは数年先の需要を予測して機器を購入するため、普段は資源が余り、予想を超えると足りなくなる。クラウドでは需要に合わせて増減できるので、余りと不足の両方を減らせる。会計上も、資産として購入する設備投資（CAPEX）から、毎月の利用料という経費（OPEX）に変わる。");
  const months = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
  s.addChart(D.pres.charts.LINE, [
    { name: "実際の需要", labels: months, values: [20, 22, 25, 24, 30, 34, 31, 45, 38, 42, 58, 70] },
    { name: "オンプレミスの能力（先に購入）", labels: months, values: [60, 60, 60, 60, 60, 60, 60, 60, 60, 60, 60, 60] },
    { name: "クラウドの能力（需要に合わせる）", labels: months, values: [25, 27, 30, 29, 35, 39, 36, 50, 43, 47, 63, 75] },
  ], {
    x: 0.6, y: 1.85, w: 7.2, h: 4.95, chartColors: [HX.dk1, HX.accent3, HX.accent1], lineSize: 3, lineDataSymbol: "none",
    showLegend: true, legendPos: "b", legendFontSize: 12, legendFontFace: "+mn-lt", legendColor: HX.dk1,
    catAxisLabelFontSize: 11, catAxisLabelColor: HX.accent3, catAxisLabelFontFace: "+mn-lt", valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 80,
    valGridLine: { color: "E3E7EC", size: 0.5 }, catGridLine: { style: "none" },
    showTitle: true, title: "サーバーの能力と需要（イメージ）", titleFontSize: 14, titleColor: HX.dk1, titleFontFace: "+mn-lt",
  });
  await D.cards(s, [
    { title: "オンプレミス", body: ["数年分を見込んで先に購入", "普段は余る（無駄）", "予想を超えると足りない（機会損失）", "設備投資（CAPEX）"], color: "accent3", titleColor: "accent3" },
    { title: "クラウド", body: ["小さく始めて必要な分だけ", "繁忙期だけ増やせる", "やめるのも簡単", "毎月の経費（OPEX）"], color: "accent1", titleColor: "accent1" },
  ], { x: 8.1, y: 1.85, w: 4.63, h: 4.95, cols: 1, size: 13, titleSize: 17, gapP: 5 });

  s = D.slide("ほかのクラウドとの比べ方", "大手3社はどれも基本的なことはできる。**会社の既存環境・得意分野・技術者の多さ**で選ぶことが多い",
    "どのクラウドも仮想サーバー・ストレージ・DB・ネットワークといった基本サービスはそろっていて、できることの差は年々小さくなっている。実際の選定では、すでに Microsoft 365 や Active Directory を使っているなら Azure、データ分析が中心なら Google Cloud というように、既存の環境や使い道、社内外の技術者やパートナーの多さで決めることが多い。複数のクラウドを使い分けるマルチクラウドも増えている。");
  D.table(s, [
    ["", "AWS", "Microsoft Azure", "Google Cloud"],
    ["世界シェア", "28%（1位）", "21%（2位）", "14%（3位）"],
    ["得意なこと", "サービスの幅と深さ、実績・事例の多さ", "Microsoft 製品（Windows・365・Entra ID）との連携", "データ分析（BigQuery）・Kubernetes・AI"],
    ["こんな会社が選びがち", "Web サービス・幅広い業種・はじめてのクラウド", "Windows や Microsoft 365 中心の企業", "データ活用を重視する企業"],
    ["仮想サーバー", "Amazon EC2", "Azure Virtual Machines", "Compute Engine"],
    ["オブジェクトストレージ", "Amazon S3", "Azure Blob Storage", "Cloud Storage"],
    ["マネージド DB", "Amazon RDS / Aurora", "Azure SQL Database", "Cloud SQL"],
    ["日本のリージョン", "東京・大阪", "東日本・西日本", "東京・大阪"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.5, 3.21, 3.21, 3.21], size: 13, rowH: 0.5, boldFirst: true });
  await D.callout(s, "AWS で学んだ考え方（リージョン・ネットワーク・権限・冗長化・従量課金）は、**名前が違うだけでほかのクラウドにもほぼ通用する**", { x: 0.6, y: 6.2, w: 12.13, h: 0.65, kind: "tip" });

  s = D.slide("デメリットと注意点", "便利な反面、**お金と設定ミス**の失敗が起きやすい。知っていれば防げるものが多い",
    "クラウドの料金はドル建てが基本で、為替によって円での支払額が変わる。インターネットへのデータ送信（外向きの転送量）にも料金がかかる。AWS 自体が障害を起こすこともあり（例：2025年10月の米国東部リージョンの大規模障害）、そのときは復旧を待つしかないため、重要なシステムは複数 AZ や複数リージョンでの設計が必要になる。");
  await D.cards(s, [
    { icon: "FaYenSign", title: "コストが読みにくい", body: "従量課金・ドル建てで、使い方と為替で金額が変わる。消し忘れも課金される", color: "accent4" },
    { icon: "FaRightLeft", title: "データ転送料", body: "インターネットへ出ていくデータや AZ をまたぐ通信に料金がかかる", color: "accent1" },
    { icon: "FaBook", title: "覚えることが多い", body: "200以上のサービスと頻繁なアップデート。名前や画面もよく変わる", color: "accent5" },
    { icon: "FaTriangleExclamation", title: "設定ミスがそのまま事故に", body: "S3 の公開設定やアクセスキー漏えいは利用者の責任。すぐ外から狙われる", color: "accent4" },
    { icon: "FaLink", title: "AWS への依存（ロックイン）", body: "AWS 独自のサービスを多く使うほど、ほかへ移しにくくなる", color: "accent1" },
    { icon: "FaPowerOff", title: "障害時は待つしかない", body: "AWS 側の障害は自分では直せない。複数 AZ・リージョンで備える", color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 3, size: 14, titleSize: 16 });

  s = D.slide("クラウドに向いているもの・向いていないもの", "「全部クラウド」が正解とは限らない。**特徴に合うシステムから**移していく",
    "向いていないものでも、絶対にクラウドにできないわけではない。たとえば24時間一定の負荷で動き続けるシステムでも、割引プラン（Savings Plans など）を使えば費用を抑えられる。オンプレミスとクラウドを専用線や VPN でつないで併用する「ハイブリッド構成」も一般的（③で扱う）。");
  await D.cards(s, [
    { icon: "FaCircleCheck", title: "向いている", body: ["アクセスの増減が大きい（キャンペーン・EC サイト）", "早く始めたい・試したい（新規事業・検証環境）", "海外にも展開したい", "災害対策やバックアップの保管先", "データ分析や生成 AI（大量の計算を一時的に使う）", "社内にインフラの専任者が少ない"], color: "accent2", titleColor: "accent2" },
    { icon: "FaTriangleExclamation", title: "慎重に考える", body: ["特殊なハードウェアや機器に依存する", "工場の設備制御など、ごく低遅延が必要", "法令・契約でデータを置く場所が厳しく決まっている", "大量のデータを外へ出し続ける（転送料が高い）", "クラウドで動かせないライセンスの製品", "古い OS で動き続ける、変更できないシステム"], color: "accent4", titleColor: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.75, cols: 2, size: 15, titleSize: 18, gapP: 6, iconSize: 0.45 });
  await D.callout(s, "**「全部クラウド」か「全部オンプレミス」かの二択ではない**。社内のデータセンターと AWS を VPN や専用線（Direct Connect）でつなぎ、向いているものから順に移す「ハイブリッド構成」が現場では一般的（③で扱う）。向いていないものも、割引プランや構成の工夫で解決できることがある", { x: 0.6, y: 5.8, w: 12.13, h: 1.05, kind: "info" });

  // ========== 04 ==========
  D.section("04", "何ができるか", "サーバー・ネットワーク・DB といったインフラから、データ分析・AI・IoT まで。まずは全体の地図を持つ");

  s = D.slide("サービスの全体地図", "200を超えるサービスも、**分野ごとに見ればオンプレミスの何にあたるか**で整理できる",
    "ここに挙げたのは代表的なサービスのみ。インフラの仕事で最初に関わるのは、コンピューティング・ストレージ・データベース・ネットワーク・セキュリティ・運用管理の6分野。それぞれの詳しい説明は②で扱う。");
  const cats = [
    ["FaServer", "コンピューティング", "EC2・Lambda・ECS・Fargate", "accent1"],
    ["FaHardDrive", "ストレージ", "S3・EBS・EFS・Backup", "accent2"],
    ["FaDatabase", "データベース", "RDS・Aurora・DynamoDB", "accent5"],
    ["FaNetworkWired", "ネットワーク・配信", "VPC・ELB・Route 53・CloudFront", "accent1"],
    ["FaShieldHalved", "セキュリティ・ID", "IAM・WAF・GuardDuty・KMS", "accent4"],
    ["FaChartLine", "運用・監視", "CloudWatch・CloudTrail・Systems Manager", "accent2"],
    ["FaCode", "開発・自動化", "CloudFormation・CDK・CodePipeline", "accent5"],
    ["FaChartPie", "分析", "Athena・Redshift・Glue・Quick", "accent1"],
    ["FaBrain", "AI・機械学習", "Bedrock・SageMaker・AgentCore", "accent4"],
    ["FaTruckFast", "移行", "Application Migration Service・DMS", "accent2"],
  ];
  for (let i = 0; i < cats.length; i++) {
    const [ic, t, d, c] = cats[i];
    const col = i % 5, row = Math.floor(i / 5);
    const x = 0.6 + col * 2.46, y = 1.9 + row * 2.5;
    D.rect(s, x, y, 2.3, 2.3, { fill: "bg2", round: true, radius: 0.08 });
    await D.icon(s, ic, x + 0.85, y + 0.2, 0.6, c);
    D.text(s, t, { x: x + 0.1, y: y + 0.9, w: 2.1, h: 0.45, size: 15, bold: true, align: "center", margin: 0 });
    D.text(s, d, { x: x + 0.12, y: y + 1.38, w: 2.06, h: 0.82, size: 12, color: "accent3", align: "center", margin: 0 });
  }

  s = D.slide("AWS でできること", "「インフラを借りる」だけではない。**作る・守る・分析する・AI を使う**まで、組み合わせて実現できる",
    "現場の案件で多いのは、Web サイトや業務システムの構築と、オンプレミスからの移行。最近はデータ分析基盤や、生成 AI を使った社内向けのチャットや検索の仕組みづくりも増えている。どれも EC2・VPC・S3・RDS・IAM といった基本サービスの組み合わせが土台になる。");
  await D.cards(s, [
    { icon: "FaStore", title: "Web サイト・EC サイト", body: "アクセスの増減に合わせて自動でサーバーを増やす。世界中に高速配信", color: "accent1" },
    { icon: "FaBuilding", title: "業務システムの移行", body: "社内のサーバーを丸ごと移す。ハード更新のたびの買い替えが不要に", color: "accent2" },
    { icon: "FaBoxArchive", title: "バックアップ・災害対策", body: "遠く離れた大阪リージョンや S3 にデータを保管。安い保管クラスもある", color: "accent5" },
    { icon: "FaChartPie", title: "データ分析", body: "大量のログや売上データを S3 にためて、SQL で分析・可視化する", color: "accent4" },
    { icon: "FaRobot", title: "生成 AI・AI エージェント", body: "Bedrock で複数の AI モデルを API で使う。社内文書を使った検索・回答も", color: "accent1" },
    { icon: "FaMobileScreen", title: "アプリ・IoT のバックエンド", body: "スマホアプリや機器から送られるデータを受けて処理。サーバーレスで安く", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 3, size: 14, titleSize: 16 });

  s = D.slide("例：会社の Web サイトを AWS で動かすと", "オンプレミスで作っていた Web・DB サーバーが、**AWS のサービスに置き換わる**イメージ",
    "左はサーバー編で作ったオンプレミスの3層構成、右は同じことを AWS で作った場合の代表的な構成。ロードバランサーは ELB（ALB）、Web サーバーは EC2、DB サーバーは RDS に置き換わり、ファイアウォールの役割はセキュリティグループが担う。これが③で学ぶ「Web 3層構成」で、④の構築とサンドボックスでも作る。");
  D.text(s, "オンプレミス", { x: 0.6, y: 1.85, w: 4.6, h: 0.4, size: 16, bold: true, color: "accent3", margin: 0 });
  const onpL = [["インターネット回線・ルーター", "accent3"], ["ファイアウォール", "accent3"], ["ロードバランサー", "accent3"], ["Web サーバー × 2台", "accent3"], ["DB サーバー（＋待機系）", "accent3"]];
  onpL.forEach(([t, c], i) => { D.box(s, 0.6, 2.35 + i * 0.8, 4.6, 0.6, t, { fill: c, color: "bg1", bold: true, size: 14 }); if (i < onpL.length - 1) arrow(D, s, 2.9, 2.95 + i * 0.8, 2.9, 3.15 + i * 0.8); });
  const awsL = [["インターネットゲートウェイ（IGW）", "accent2"], ["セキュリティグループ（SG）", "accent4"], ["Application Load Balancer（ALB）", "accent5"], ["EC2 × 2台（Auto Scaling）", "accent1"], ["RDS（マルチ AZ）", "accent5"]];
  D.text(s, "AWS", { x: 7.0, y: 1.85, w: 5.7, h: 0.4, size: 16, bold: true, color: "accent1", margin: 0 });
  awsL.forEach(([t, c], i) => { D.box(s, 7.0, 2.35 + i * 0.8, 5.73, 0.6, t, { fill: c, color: "bg1", bold: true, size: 14 }); if (i < awsL.length - 1) arrow(D, s, 9.85, 2.95 + i * 0.8, 9.85, 3.15 + i * 0.8); });
  for (let i = 0; i < 5; i++) arrow(D, s, 5.35, 2.65 + i * 0.8, 6.85, 2.65 + i * 0.8, { color: "accent1", width: 2 });
  await D.callout(s, "機器を買う代わりに**画面で作る**。台数の増減・DB の切り替え・バックアップは AWS の機能で自動化できる", { x: 0.6, y: 6.3, w: 12.13, h: 0.58, kind: "point" });

  s = D.slide("最初に覚える 12 のサービス", "サーバー編の知識に置き換えると覚えやすい。**この 12 個でたいていの基本構成が組める**",
    "AWS のサービス名には「Amazon」が付くもの（Amazon EC2 など）と「AWS」が付くもの（AWS Lambda など）がある。現場では略称で呼ぶことが多い（EC2、S3、RDS など）。");
  D.table(s, [
    ["サービス", "ひとことで", "オンプレミスで言うと"],
    ["Amazon EC2", "仮想サーバー", "VM・物理サーバー"],
    ["Amazon EBS", "EC2 につなぐディスク", "サーバーの内蔵ディスク・SAN の LUN"],
    ["Amazon S3", "容量無制限のファイル置き場（オブジェクトストレージ）", "ファイルサーバー・バックアップ装置"],
    ["Amazon VPC", "自分専用の仮想ネットワーク", "社内 LAN・VLAN・ルーター"],
    ["セキュリティグループ", "サーバーごとのファイアウォール", "firewalld・ファイアウォール装置"],
    ["Elastic Load Balancing", "ロードバランサー（ALB・NLB）", "負荷分散装置"],
    ["Amazon RDS", "マネージドのデータベース", "DB サーバー（MySQL・PostgreSQL など）"],
    ["AWS IAM", "ユーザーと権限の管理", "Active Directory・sudo の権限設定"],
    ["Amazon CloudWatch", "監視・ログ・アラーム", "Zabbix などの監視サーバー"],
    ["Amazon Route 53", "DNS", "DNS サーバー（BIND）"],
    ["Amazon CloudFront", "コンテンツ配信（CDN）", "キャッシュサーバー"],
    ["AWS Systems Manager", "サーバーの遠隔操作・パッチ管理", "踏み台サーバー・運用管理ツール"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.0, 4.9, 4.23], size: 13, rowH: 0.385, boldFirst: true });

  // ========== 05 ==========
  D.section("05", "料金のしくみ", "従量課金の基本、割引の種類、料金の目安、無料プラン、そして「請求で驚かない」ための設定");

  s = D.slide("料金の基本", "料金は主に**「動かした時間」「ためた量」「外へ出したデータ量」**の3つで決まる",
    "多くのサービスは、EC2 なら秒単位（最低60秒）または時間単位、ストレージなら月あたりの GB 単位、データ転送なら GB 単位で課金される。AWS へ入ってくるデータ（インバウンド）は基本的に無料で、インターネットへ出ていくデータ（アウトバウンド）は月100GBまで無料、それを超えると課金される。");
  await D.cards(s, [
    { icon: "FaClock", title: "動かした時間", body: "EC2・RDS・NAT ゲートウェイ・ロードバランサーなど。止めれば止まる（ディスクは除く）", color: "accent1" },
    { icon: "FaHardDrive", title: "ためた量", body: "EBS・S3・スナップショットなど。サーバーを止めても残っていればかかる", color: "accent2" },
    { icon: "FaCloudArrowUp", title: "外へ出したデータ量", body: "インターネットへの送信。入ってくる通信は無料、外向きは月100GBまで無料", color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.3, cols: 3, size: 13, titleSize: 16 });
  D.text(s, "買い方（EC2 の例）", { x: 0.6, y: 4.35, w: 6, h: 0.4, size: 16, bold: true, margin: 0 });
  D.table(s, [
    ["買い方", "割引", "向いている使い方"],
    ["オンデマンド", "なし（定価）", "まずはここから。検証・短期・負荷が読めないもの"],
    ["Savings Plans / リザーブドインスタンス", "最大 72%", "1年または3年、一定量を使い続けると約束する。本番の常時稼働サーバー"],
    ["スポットインスタンス", "最大 90%", "AWS の空き資源を安く使う。中断されてもよい処理（バッチ・検証）"],
  ], { x: 0.6, y: 4.8, w: 12.13, colW: [3.6, 1.6, 6.93], size: 13, rowH: 0.52, boldFirst: true });

  s = D.slide("料金の目安", "小さな Web 構成でも、**常時動くものの積み重ね**で月数十ドルになる。数字は目安で、最新は料金計算ツールで確認",
    "東京リージョンのオンデマンド料金の目安（2026年11月時点、税抜、1か月＝730時間で計算）。実際の料金はリージョンや時期、為替で変わるため、見積もりは AWS Pricing Calculator（料金計算ツール）で行う。NAT ゲートウェイや未使用のパブリック IP アドレスのように、意外と高いものや、使っていなくてもかかるものがある。");
  D.table(s, [
    ["リソース", "単価の目安（東京）", "1か月つけっぱなしで", "メモ"],
    ["EC2 t3.micro（2 vCPU・1GB）", "約 $0.0136 / 時間", "約 $10", "小さな Web サーバー・検証用"],
    ["EC2 m7i.large（2 vCPU・8GB）", "約 $0.13 / 時間", "約 $95", "本番の一般的なサイズ"],
    ["EBS gp3", "約 $0.096 / GB・月", "30GB で約 $3", "サーバーを止めてもかかる"],
    ["パブリック IPv4 アドレス", "$0.005 / 時間", "1個 約 $3.6", "2024年2月から有料。未使用でもかかる"],
    ["NAT ゲートウェイ", "約 $0.062 / 時間＋通信量", "1個 約 $45〜", "意外と高い代表。AZ ごとに置くと倍に"],
    ["Application Load Balancer", "約 $0.0243 / 時間＋LCU", "約 $18〜", "通信量に応じて増える"],
    ["RDS db.t3.micro（マルチ AZ）", "約 $0.05 / 時間", "約 $37＋ストレージ", "シングル AZ ならほぼ半額"],
    ["S3 標準", "約 $0.025 / GB・月", "100GB で約 $2.5", "取り出し・リクエストにも少しかかる"],
    ["インターネットへの転送", "約 $0.114 / GB", "月100GBまで無料", "動画・大きなファイル配信で効いてくる"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.5, 2.7, 2.3, 3.63], size: 12, rowH: 0.44, boldFirst: true });
  D.text(s, "単価は目安。最新は AWS Pricing Calculator（calculator.aws）で見積もる", { x: 0.6, y: 6.5, w: 12.13, h: 0.3, size: 11, color: "accent3", margin: 0 });

  s = D.slide("無料で始める：無料プラン", "2025年7月15日以降に作ったアカウントは**最大 $200 のクレジット**で、6か月間お金をかけずに試せる",
    "2025年7月に AWS の無料利用枠が新しくなり、新規アカウントは「無料プラン」と「有料プラン」から選ぶ形になった。無料プランでは登録時に $100 のクレジットがもらえ、EC2 の起動や予算の設定などの所定の操作をすると最大 $100 が追加される。期間は6か月またはクレジットを使い切るまでで、その後も使い続けるには有料プランへの切り替えが必要。それ以前に作ったアカウントは従来の「12か月無料枠」が続く。Lambda の月100万リクエストなど、ずっと無料の枠もある。");
  await D.flow(s, [
    { t: "アカウント作成", d: "メールアドレス・クレジットカード・電話番号で登録", icon: "FaIdCard", color: "accent1" },
    { t: "$100 のクレジット", d: "無料プランを選ぶと、登録時にもらえる", icon: "FaCoins", color: "accent2" },
    { t: "最大 +$100", d: "EC2・Budgets・RDS などの操作を試すと追加される", icon: "FaListCheck", color: "accent5" },
    { t: "6か月で終了", d: "またはクレジットを使い切るまで。続けるなら有料プランへ", icon: "FaHourglassHalf", color: "accent4" },
  ], { x: 0.6, y: 1.9, w: 12.13, h: 2.4, size: 13 });
  await D.cards(s, [
    { icon: "FaCircleCheck", title: "無料プランで安心な点", body: ["クレジットの範囲を超えて請求されない", "使い切る・期限が近づくとメールで通知"], color: "accent2" },
    { icon: "FaTriangleExclamation", title: "気をつける点", body: ["一部のサービスは無料プランでは使えない", "有料プランに切り替えた後は従量課金になる"], color: "accent4" },
    { icon: "FaTerminal", title: "もっと安全に試すなら", body: ["この資料のサンドボックスは課金なしで、構築を何度でもやり直せる"], color: "accent5" },
  ], { x: 0.6, y: 4.5, w: 12.13, h: 2.35, cols: 3, size: 13, titleSize: 15, gapP: 5 });

  s = D.slide("請求で驚かないために", "クラウドの失敗で一番多いのは**消し忘れと想定外の課金**。最初に「見える化」と「通知」を設定する",
    "AWS Budgets は、設定した予算の何%に達したら（または達しそうになったら）メールで知らせてくれる。Cost Explorer はサービス別・日別の利用料をグラフで見られる。Cost Anomaly Detection は機械学習で「いつもと違う」課金を検知して通知する。どれもアカウントを作ったらすぐに設定しておく（④の Day 0 作業）。");
  await D.cards(s, [
    { icon: "FaBell", title: "AWS Budgets", body: "月の予算を決め、80%・100% などでメール通知。最初に必ず設定", color: "accent1" },
    { icon: "FaChartColumn", title: "Cost Explorer", body: "サービス別・日別に何にいくらかかったかをグラフで確認", color: "accent2" },
    { icon: "FaMagnifyingGlass", title: "Cost Anomaly Detection", body: "いつもと違う急な課金の増加を自動で見つけて知らせる", color: "accent5" },
    { icon: "FaCalendarDays", title: "Pricing Calculator", body: "作る前に月額を見積もる。構成ごとに保存・共有できる", color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.45, cols: 4, size: 13, titleSize: 15 });
  D.text(s, "止めても（使っていなくても）お金がかかる代表", { x: 0.6, y: 4.5, w: 8, h: 0.4, size: 16, bold: true, color: "accent4", margin: 0 });
  D.table(s, [
    ["リソース", "なぜかかるか", "対策"],
    ["停止した EC2 の EBS", "ディスクは容量で課金される", "不要ならインスタンスごと削除（終了）"],
    ["割り当てたままの Elastic IP", "パブリック IPv4 は1個ごとに時間課金", "使わないなら解放する"],
    ["NAT ゲートウェイ", "通信がなくても時間で課金", "検証が終わったらすぐ削除"],
    ["スナップショット・古い AMI", "保存している容量で課金", "AWS Backup の保持期間で自動削除"],
  ], { x: 0.6, y: 4.95, w: 12.13, colW: [3.4, 4.2, 4.53], size: 13, rowH: 0.38, boldFirst: true });

  // ========== 06 ==========
  D.section("06", "責任共有と情報収集", "AWS が守る範囲と、利用者が守る範囲。そして、変化の速い AWS の情報をどう追いかけるか");

  s = D.slide("責任共有モデル", "AWS は**クラウド「の」セキュリティ**、利用者は**クラウド「における」セキュリティ**に責任を持つ",
    "AWS はデータセンターの建物・電源・物理サーバー・ネットワーク機器・ハイパーバイザーといった基盤を守る。利用者は、その上に作るもの（OS の更新、セキュリティグループ、IAM の権限、データの暗号化や公開設定）に責任を持つ。たとえば S3 の中身を誤って公開してしまった場合、それは利用者の責任になる。");
  D.layers(s, [
    { t: "建物・電源・空調・物理的な入館管理", fill: "accent3" },
    { t: "物理サーバー・ストレージ・ネットワーク機器", fill: "accent3" },
    { t: "仮想化（ハイパーバイザー）・リージョン・AZ・エッジ", fill: "accent3" },
    { t: "OS（パッチ適用）・ミドルウェア・アプリ", fill: "accent1" },
    { t: "ネットワーク設定（SG・NACL・ルート）・暗号化の設定", fill: "accent1" },
    { t: "IAM（誰に何をさせるか）・データそのもの", fill: "accent1" },
  ], { x: 0.6, y: 1.9, w: 6.0, h: 4.9, size: 14, gap: 0.08 });
  D.rect(s, 6.75, 1.9, 0.12, 2.4, { fill: "accent1" });
  D.text(s, "利用者の責任\n（クラウドにおける\nセキュリティ）", { x: 6.95, y: 1.9, w: 1.9, h: 2.4, size: 13, bold: true, color: "accent1", valign: "middle", margin: 0 });
  D.rect(s, 6.75, 4.4, 0.12, 2.4, { fill: "accent3" });
  D.text(s, "AWS の責任\n（クラウドの\nセキュリティ）", { x: 6.95, y: 4.4, w: 1.9, h: 2.4, size: 13, bold: true, color: "accent3", valign: "middle", margin: 0 });
  D.table(s, [
    ["サービス", "利用者が見る範囲"],
    ["EC2（IaaS）", "OS から上すべて"],
    ["RDS（PaaS）", "DB の設定・権限・データ"],
    ["S3・Lambda", "データ・権限・コード"],
  ], { x: 9.0, y: 1.9, w: 3.73, colW: [1.55, 2.18], size: 12, rowH: 0.62, boldFirst: true });
  D.text(s, "マネージドサービスほど利用者の範囲は狭くなるが、**IAM とデータはどのサービスでも利用者の責任**", { x: 9.0, y: 4.6, w: 3.73, h: 2.1, size: 14, margin: 0 });

  s = D.slide("よくある事故と防ぎ方", "原因の多くは AWS の故障ではなく**利用者の設定ミス**。初期設定とルールで防げる",
    "アクセスキー（プログラムから AWS を操作するための ID とパスワードのようなもの）を GitHub などに公開してしまうと、数分で悪用されて高額な仮想通貨のマイニングなどに使われることがある。S3 は今では新しいバケットの公開がデフォルトでブロックされているが、設定を外して公開してしまう事故は続いている。");
  D.table(s, [
    ["よくある事故", "何が起きるか", "防ぎ方"],
    ["アクセスキーを GitHub に公開", "数分で乗っ取られ、高額な課金", "キーを使わず IAM ロールを使う。Git にキーを置かない"],
    ["ルートユーザーを普段使い", "乗っ取られると全権限を失う", "ルートに MFA、普段は権限を絞った IAM ユーザー・ロール"],
    ["S3 バケットを公開", "顧客データや個人情報の流出", "ブロックパブリックアクセスを有効のまま、CloudFront 経由で配信"],
    ["SSH（22番）を 0.0.0.0/0 に開放", "世界中から総当たり攻撃", "Session Manager を使い、22番を開けない"],
    ["DB をパブリックサブネットに置く", "インターネットから DB に接続される", "DB はプライベートサブネット、Web サーバーからだけ許可"],
    ["予算アラートなし", "消し忘れで高額請求", "Budgets・Cost Anomaly Detection を最初に設定"],
    ["ログを取っていない", "何が起きたかわからない", "CloudTrail と GuardDuty を全リージョンで有効化"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.3, 3.5, 5.33], size: 13, rowH: 0.6, boldFirst: true });

  s = D.slide("最新情報の集め方", "AWS は変化が速い。**公式ブログ（日本語）とドキュメント**を一次情報として習慣的に見る",
    "AWS ブログ（日本語）には新サービスや機能の解説、構築の手順、導入事例が日本語で載る。毎週の主なアップデートをまとめた「週刊AWS」もこのブログで読める。最近のブログでは、AWS Network Firewall の新機能、Amazon Cognito、Nitro システムの解説、AI 開発ツールの Kiro、AI エージェント基盤の Amazon Bedrock AgentCore、移行を AI で支援する AWS Transform などが取り上げられている。毎年11月末〜12月初めには最大のイベント re:Invent があり、大きな発表が集中する。");
  await D.cards(s, [
    { icon: "FaNewspaper", title: "AWS ブログ（日本語）", body: ["aws.amazon.com/jp/blogs/news/", "新機能の解説・手順・事例", "毎週の「週刊AWS」で要点をまとめて追える"], color: "accent1" },
    { icon: "FaRss", title: "What's New", body: ["すべての新機能・変更の一覧", "使っているサービスだけ追う"], color: "accent2" },
    { icon: "FaBook", title: "ドキュメント", body: ["各サービスのユーザーガイド", "制限値（クォータ）・料金ページ"], color: "accent5" },
    { icon: "FaChalkboardUser", title: "学習コンテンツ", body: ["AWS Skill Builder（無料コースあり）", "AWS Black Belt Online Seminar", "ハンズオン（初心者向けの動画と手順）"], color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.0, cols: 4, size: 13, titleSize: 15, gapP: 5 });
  D.text(s, "最近の主な動き（2025〜2026年）", { x: 0.6, y: 5.0, w: 8, h: 0.4, size: 16, bold: true, margin: 0 });
  D.table(s, [
    ["時期", "内容", "影響"],
    ["2025年7月", "無料プラン（最大 $200 クレジット）が始まる", "新しく始める人の試し方が変わった"],
    ["2025年11月", "リージョン単位の NAT ゲートウェイ（Regional NAT Gateway）", "AZ ごとに置かなくてよい選択肢が増えた"],
    ["2026年6月", "Amazon Linux 2 のサポート終了", "EC2 の OS は Amazon Linux 2023 を使う"],
  ], { x: 0.6, y: 5.45, w: 12.13, colW: [1.6, 5.8, 4.73], size: 12, rowH: 0.36, boldFirst: true });

  s = D.slide("学び方のロードマップ", "読むだけでは身につかない。**安全な環境で手を動かし → 実アカウントで試し → 資格で整理**する",
    "AWS 認定資格は、入門の「クラウドプラクティショナー」、設計の基礎を問う「ソリューションアーキテクト – アソシエイト」が最初の目標として定番。資格の勉強は、サービスの全体像と「なぜその構成にするか」を整理するのに役立つ。実アカウントで試すときは、最初に予算アラートを設定し、終わったらすぐ削除する。");
  await D.flow(s, [
    { t: "全体をつかむ", d: "この資料①〜④。用語とサービスの役割を知る", icon: "FaBook", color: "accent1" },
    { t: "サンドボックスで作る", d: "課金なしで、VPC から後片付けまで何度でも", icon: "FaTerminal", color: "accent2" },
    { t: "実アカウントで試す", d: "無料プラン＋Budgets。AWS のハンズオンをなぞる", icon: "FaCloud", color: "accent5" },
    { t: "資格で整理", d: "クラウドプラクティショナー → ソリューションアーキテクト アソシエイト", icon: "FaCertificate", color: "accent4" },
    { t: "現場・IaC へ", d: "CloudFormation・Terraform で構成をコード化", icon: "FaCode", color: "accent1" },
  ], { x: 0.6, y: 1.9, w: 12.13, h: 2.7, size: 13 });
  await D.cards(s, [
    { title: "勉強会・コミュニティ", body: "JAWS-UG（AWS の日本のユーザーグループ）。全国各地で初心者向けの会もある", color: "accent1", titleColor: "accent1" },
    { title: "公式のハンズオン", body: "画面の操作を動画と手順書で追える。ネットワーク・EC2・サーバーレスなど分野別", color: "accent2", titleColor: "accent2" },
    { title: "試したら消す", body: "作ったものは当日中に削除。翌日に Cost Explorer で課金が止まったか確認する", color: "accent4", titleColor: "accent4" },
  ], { x: 0.6, y: 4.85, w: 12.13, h: 2.0, cols: 3, size: 13, titleSize: 15, titleH: 0.35 });

  s = D.slide("まとめ", "AWS は「インフラを必要な分だけ借りる」サービス。**スピードと柔軟さ**が最大の価値で、**お金と設定**に気をつける");
  await D.cards(s, [
    { icon: "FaCloud", title: "クラウド＝借りるインフラ", body: "中身は物理サーバーと仮想化。サーバー編の知識がそのまま土台になる", color: "accent1" },
    { icon: "FaLayerGroup", title: "任せる範囲を選べる", body: "IaaS（EC2）から PaaS（RDS・Lambda）まで。任せるほど楽になる", color: "accent2" },
    { icon: "FaEarthAsia", title: "世界 39 リージョン", body: "日本は東京（4 AZ）と大阪（3 AZ）。AZ を分けて冗長化する", color: "accent5" },
    { icon: "FaBolt", title: "メリットはスピード", body: "数分で作れて、増減も自在。初期費用なしで小さく始められる", color: "accent4" },
    { icon: "FaYenSign", title: "お金は最初に見える化", body: "従量課金・転送料・消し忘れに注意。Budgets を最初に設定", color: "accent1" },
    { icon: "FaShieldHalved", title: "設定は利用者の責任", body: "IAM・公開設定・SG は自分で守る。ルートは MFA で封印", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.1, cols: 3, size: 13, titleSize: 15 });
  await D.callout(s, "次は **AWS ②「概念と主要サービス」**：リージョン・IAM・VPC・EC2・S3・RDS・CloudWatch などを、サーバー編の知識と対応させながら一つずつ見ていく", { x: 0.6, y: 6.1, w: 12.13, h: 0.75, kind: "info" });
};
