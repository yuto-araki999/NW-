// JP1 シリーズ共通スライド
const SERIES = [
  { id: "j1", k: "JP1 ①", t: "JP1とは", d: "運用管理の仕事・JP1 の歴史と V13・製品の全体像・できることとメリット・注意点" },
  { id: "j2", k: "JP1 ②", t: "製品と機能", d: "Base・AJS3・IM3・PFM・NNMi を中心に、各製品の役割・しくみ・用語" },
  { id: "j3", k: "JP1 ③", t: "連携と現場の構成", d: "マネージャー/エージェント/View・イベントの流れ・ポート・HA・クラウド・利用シーン" },
  { id: "j4", k: "JP1 ④", t: "構築の進め方と手順", d: "設計書の項目・インストール〜設定・テスト・運用手順・よくある障害" },
];
async function jp1Map(D, s, current) {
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
  D.text(s, "前提：サーバー編（Linux・ネットワーク）と AWS 編で学んだ OS・ポート・ファイアウォール・冗長化の知識を土台にする", { x: 0.6, y: 4.6, w: 12.13, h: 0.45, size: 14, color: "accent3", margin: 0 });
  await D.callout(s, "**JP1 構築サンドボックス**（ブラウザ演習）で、5 台のサーバーに JP1/Base・AJS3・IM3・PFM・NNMi を入れ、つなげて、ジョブ・監視・障害対応・バックアップまで 31 個のミッションで手を動かせる", { x: 0.6, y: 5.25, w: 12.13, h: 1.05, kind: "tip", icon: "FaTerminal" });
}
module.exports = { jp1Map, SERIES };
