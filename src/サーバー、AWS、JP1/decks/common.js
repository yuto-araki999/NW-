// シリーズ共通スライド
const SERIES = [
  { id: "p1", row: 0, k: "物理 ①", t: "サーバーの概念と種類", d: "役割・ハードウェア・筐体・OS・設置環境・冗長化" },
  { id: "p2", row: 0, k: "物理 ②", t: "内部構造", d: "起動・ディレクトリ・権限・ストレージ・RAID・LVM・DB" },
  { id: "p3", row: 0, k: "物理 ③", t: "作り方", d: "要件定義・設計書・ラッキング・BIOS・RAID・OS・テスト" },
  { id: "v1", row: 1, k: "仮想 ①", t: "仮想化の概念と種類", d: "ハイパーバイザー・方式・製品・HA・クラウド・HCI" },
  { id: "v2", row: 1, k: "仮想 ②", t: "内部構造", d: "VMファイル・データストア・仮想NW・リソース・DB" },
  { id: "v3", row: 1, k: "仮想 ③", t: "作り方", d: "基盤設計・ESXi/KVM/Hyper-V・VM量産・テスト・運用" },
];

async function seriesMap(D, s, current) {
  const x0 = 2.2, y0 = 1.85, cw = 3.4, ch = 1.85, gx = 0.25, gy = 0.3;
  D.box(s, 0.6, y0, 1.4, ch, "物理\nサーバー編", { fill: "text2", color: "bg1", bold: true, size: 15 });
  D.box(s, 0.6, y0 + ch + gy, 1.4, ch, "仮想\nサーバー編", { fill: "text2", color: "bg1", bold: true, size: 15 });
  for (const it of SERIES) {
    const i = Number(it.id[1]) - 1;
    const x = x0 + i * (cw + gx), y = y0 + it.row * (ch + gy);
    const cur = it.id === current;
    D.rect(s, x, y, cw, ch, { fill: cur ? "accent1" : "bg2", round: true, radius: 0.08 });
    D.text(s, it.k, { x: x + 0.2, y: y + 0.15, w: cw - 0.4, h: 0.35, size: 13, bold: true, color: cur ? "bg1" : "accent1", margin: 0 });
    D.text(s, it.t, { x: x + 0.2, y: y + 0.5, w: cw - 0.4, h: 0.45, size: 18, bold: true, color: cur ? "bg1" : "text1", margin: 0 });
    D.text(s, it.d, { x: x + 0.2, y: y + 1.0, w: cw - 0.4, h: 0.7, size: 13, color: cur ? "bg1" : "text1", margin: 0 });
    if (cur) D.text(s, "いまここ", { x: x + cw - 1.15, y: y + 0.15, w: 0.95, h: 0.32, size: 11, bold: true, color: "accent1", fill: "bg1", shape: "round", align: "center", valign: "middle", margin: 0 });
  }
  const yb = y0 + 2 * ch + gy + 0.3;
  await D.callout(s, "**サーバー構築サンドボックス**（ブラウザ演習）で、物理はラッキング〜RAID〜OS、仮想はvSwitch〜VM作成、その後のLinux初期設定・LVM・Web/DB構築まで手を動かして確認できる", { x: 0.6, y: yb, w: 12.13, h: 0.85, kind: "tip", icon: "FaTerminal" });
}

module.exports = { seriesMap, SERIES };
