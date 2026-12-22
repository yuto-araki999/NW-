// Windows Server シリーズ共通スライド
const SERIES = [
  { id: "w1", k: "Windows Server ①", t: "Windows Server とは・AD の全体像", d: "役割と版、AD を使う理由、フォレスト・ドメイン・DC・OU・GPO の関係" },
  { id: "w2", k: "Windows Server ②", t: "AD の概念と機能", d: "DC と FSMO・DNS と Kerberos・OU と AGDLP・GPO の順番" },
  { id: "w3", k: "Windows Server ③", t: "現場でよく使われる構成", d: "DC 2 台・DNS と DHCP・共有フォルダー・GPO の設計・LAPS" },
  { id: "w4", k: "Windows Server ④", t: "構築の進め方と手順", d: "設計書・PowerShell での構築・テスト・点検・障害" },
];
async function winMap(D, s, current) {
  const x0 = 0.6, y0 = 1.85, cw = 2.88, ch = 2.55, gx = 0.2;
  SERIES.forEach((it, i) => {
    const x = x0 + i * (cw + gx), cur = it.id === current;
    D.rect(s, x, y0, cw, ch, { fill: cur ? "accent1" : "bg2", round: true, radius: 0.08 });
    D.text(s, it.k, { x: x + 0.2, y: y0 + 0.18, w: cw - 0.4, h: 0.35, size: 14, bold: true, color: cur ? "bg1" : "accent1", margin: 0 });
    D.text(s, it.t, { x: x + 0.2, y: y0 + 0.58, w: cw - 0.4, h: 0.75, size: 18, bold: true, color: cur ? "bg1" : "text1", margin: 0 });
    D.text(s, it.d, { x: x + 0.2, y: y0 + 1.38, w: cw - 0.4, h: cur ? 0.66 : 1.05, size: 13, color: cur ? "bg1" : "text1", margin: 0 });
    if (cur) D.text(s, "いまここ", { x: x + cw - 1.15, y: y0 + ch - 0.47, w: 0.95, h: 0.32, size: 11, bold: true, color: "accent1", fill: "bg1", shape: "round", align: "center", valign: "middle", margin: 0 });
    if (i < SERIES.length - 1) D.line(s, x + cw + 0.02, y0 + ch / 2, x + cw + gx - 0.02, y0 + ch / 2, { color: "accent3", width: 2 });
  });
  D.text(s, "前提：サーバー編（物理・仮想サーバー、Windows Server の基本）と、ネットワーク（VLAN・ルーティング・DNS）の知識を土台にする", { x: 0.6, y: 4.6, w: 12.13, h: 0.45, size: 14, color: "accent3", margin: 0 });
  await D.callout(s, "**Windows Server 構築サンドボックス**（ブラウザ演習）で、DC 2 台・ファイル サーバー・社員の PC 2 台の AD をゼロから作り、OU・ユーザー・グループ・GPO・LAPS・障害対応まで 34 個のミッションで練習できる", { x: 0.6, y: 5.2, w: 12.13, h: 1.0, kind: "tip" });
}
module.exports = { winMap, SERIES };
