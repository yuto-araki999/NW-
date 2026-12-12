// AWS シリーズ共通スライド
const SERIES = [
  { id: "a1", k: "AWS ①", t: "AWSとは", d: "クラウドの考え方・他と比べたメリット・できること・料金・責任共有" },
  { id: "a2", k: "AWS ②", t: "概念と主要サービス", d: "リージョン/AZ・IAM・VPC・EC2・S3・RDS・監視とセキュリティ" },
  { id: "a3", k: "AWS ③", t: "現場でよく使われる構成", d: "Web 3 層・静的サイト・サーバーレス・コンテナ・ハイブリッド・DR" },
  { id: "a4", k: "AWS ④", t: "構築の進め方と手順", d: "要件定義〜設計・初期設定・ネットワーク・サーバー・監視・IaC・テスト" },
];
async function awsMap(D, s, current) {
  const x0 = 0.6, y0 = 1.85, cw = 2.88, ch = 2.55, gx = 0.2;
  SERIES.forEach((it, i) => {
    const x = x0 + i * (cw + gx), cur = it.id === current;
    D.rect(s, x, y0, cw, ch, { fill: cur ? "accent1" : "bg2", round: true, radius: 0.08 });
    D.text(s, it.k, { x: x + 0.2, y: y0 + 0.18, w: cw - 0.4, h: 0.35, size: 14, bold: true, color: cur ? "bg1" : "accent1", margin: 0 });
    D.text(s, it.t, { x: x + 0.2, y: y0 + 0.58, w: cw - 0.4, h: 0.75, size: 19, bold: true, color: cur ? "bg1" : "text1", margin: 0 });
    D.text(s, it.d, { x: x + 0.2, y: y0 + 1.38, w: cw - 0.4, h: 1.05, size: 13, color: cur ? "bg1" : "text1", margin: 0 });
    if (cur) D.text(s, "いまここ", { x: x + cw - 1.15, y: y0 + 0.18, w: 0.95, h: 0.32, size: 11, bold: true, color: "accent1", fill: "bg1", shape: "round", align: "center", valign: "middle", margin: 0 });
    if (i < SERIES.length - 1) D.line(s, x + cw + 0.02, y0 + ch / 2, x + cw + gx - 0.02, y0 + ch / 2, { color: "accent3", width: 2 });
  });
  D.text(s, "前提：サーバー編（物理・仮想）で学んだ OS・ネットワーク・ストレージ・冗長化の考え方は、AWS でもそのまま使う", { x: 0.6, y: 4.6, w: 12.13, h: 0.45, size: 14, color: "accent3", margin: 0 });
  await D.callout(s, "**AWS 構築サンドボックス**（ブラウザ演習）で、アカウントの初期設定から VPC・EC2・ALB・Auto Scaling・RDS・S3・CloudFront、監視・バックアップ・IaC・障害対応・後片付けまで、本物と同じ順番で手を動かせる（料金はかからない）", { x: 0.6, y: 5.25, w: 12.13, h: 1.05, kind: "tip", icon: "FaTerminal" });
}
module.exports = { awsMap, SERIES };
