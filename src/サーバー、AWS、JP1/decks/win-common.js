// Windows Server シリーズ共通スライド
const SERIES = [
  { id: "w1", k: "Windows Server ①", t: "Windows Server とは・AD の全体像", d: "役割と版・AD を使う理由" },
  { id: "w2", k: "Windows Server ②", t: "AD の概念と機能", d: "DC・DNS・Kerberos・OU・GPO" },
  { id: "w3", k: "Windows Server ③", t: "現場でよく使われる構成", d: "DC 2 台・DNS と DHCP・共有・GPO" },
  { id: "w4", k: "Windows Server ④", t: "構築の進め方と手順", d: "PowerShell で構築・テスト・障害" },
  { id: "w5", k: "Windows Server ⑤", t: "AD 以外の役割と機能", d: "DFS・WSUS・証明書・Hyper-V・NPS" },
];
async function winMap(D, s, current) {
  const n = SERIES.length, x0 = 0.6, y0 = 1.85, gx = 0.17, cw = (12.13 - gx * (n - 1)) / n, ch = 2.55;
  SERIES.forEach((it, i) => {
    const x = x0 + i * (cw + gx), cur = it.id === current;
    D.rect(s, x, y0, cw, ch, { fill: cur ? "accent1" : "bg2", round: true, radius: 0.08 });
    D.text(s, it.k, { x: x + 0.16, y: y0 + 0.15, w: cw - 0.32, h: 0.32, size: 14, bold: true, color: cur ? "bg1" : "accent1", margin: 0 });
    D.text(s, it.t, { x: x + 0.16, y: y0 + 0.5, w: cw - 0.32, h: 0.86, size: 16, bold: true, color: cur ? "bg1" : "text1", margin: 0 });
    D.text(s, it.d, { x: x + 0.16, y: y0 + 1.4, w: cw - 0.32, h: 0.68, size: 14, color: cur ? "bg1" : "text1", margin: 0 });
    if (cur) D.text(s, "いまここ", { x: x + cw - 1.1, y: y0 + ch - 0.42, w: 0.95, h: 0.3, size: 11, bold: true, color: "accent1", fill: "bg1", shape: "round", align: "center", valign: "middle", margin: 0 });
    if (i < n - 1) D.line(s, x + cw + 0.02, y0 + ch / 2, x + cw + gx - 0.02, y0 + ch / 2, { color: "accent3", width: 2 });
  });
  D.text(s, "前提：サーバー編（物理・仮想サーバー、Windows Server の基本）と、ネットワーク（VLAN・ルーティング・DNS）の知識を土台にする", { x: 0.6, y: 4.6, w: 12.13, h: 0.45, size: 14, color: "accent3", margin: 0 });
  await D.callout(s, "**Windows Server 構築サンドボックス**（ブラウザ演習）で、DC 2 台・ファイル サーバー・業務サーバー・Hyper-V ホスト・社員の PC 2 台をゼロから作り、AD・GPO から WSUS・証明書・NPS・障害対応まで 48 個のミッションで練習できる", { x: 0.6, y: 5.2, w: 12.13, h: 1.0, kind: "tip" });
}
module.exports = { winMap, SERIES };
