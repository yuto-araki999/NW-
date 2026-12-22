// Windows Server 構成図用の部品
const RCOL = { DC: "accent1", GC: "accent1", DNS: "accent2", DHCP: "accent5", "ファイル": "accent2", PDC: "accent4", LAPS: "accent5", GPO: "accent5", "PC": "accent3" };
function host(D, s, x, y, w, h, name, role, chips = [], o = {}) {
  D.rect(s, x, y, w, h, { fill: o.fill || "bg1", line: o.line || "accent3", lineW: 1.25, round: true, radius: 0.06 });
  D.text(s, name, { x: x + 0.1, y: y + 0.06, w: w - 0.2, h: 0.32, size: o.size || 14, bold: true, margin: 0 });
  if (role) D.text(s, role, { x: x + 0.1, y: y + 0.4, w: w - 0.2, h: 0.3, size: 12, color: "accent3", margin: 0 });
  const per = o.perRow || 3, cw = o.chipW || (w - 0.2 - 0.08 * (per - 1)) / per, chh = 0.3;
  chips.forEach((p, i) => { const cx = x + 0.1 + (i % per) * (cw + 0.08), cy = y + (role ? 0.76 : 0.46) + Math.floor(i / per) * (chh + 0.06); D.chip(s, cx, cy, cw, chh, p, RCOL[p] || "accent1", { size: 11 }); });
}
function arrow(D, s, x1, y1, x2, y2, o = {}) { D.line(s, x1, y1, x2, y2, { color: o.color || "accent3", width: o.width || 1.75, dash: o.dash, both: o.both, arrow: o.arrow }); }
function label(D, s, x, y, w, t, o = {}) { D.text(s, t, { x, y, w, h: o.h || 0.3, size: o.size || 12, color: o.color || "accent3", bold: o.bold, align: o.align || "center", margin: 0, fill: o.fill, valign: "middle" }); }
// フォレスト > ドメイン > OU の木（OU にリンクした GPO つき）
function adTree(D, s, x, y, o = {}) {
  const W = o.w || 6.2;
  D.rect(s, x, y, W, o.h || 4.6, { fill: "bg2", round: true, radius: 0.06 });
  label(D, s, x + 0.15, y + 0.1, 3, "フォレスト corp.example.com", { align: "left", bold: true, color: "accent1", size: 13 });
  const dx = x + W / 2 - 1.8;
  D.box(s, dx, y + 0.5, 3.6, 0.5, "ドメイン corp.example.com", { fill: "accent1", color: "bg1", bold: true, size: 13 });
  const ous = o.ous || [["OU=Users", ["Sales", "Accounting"], "U_Standard_Desktop"], ["OU=Computers", ["PCs", "Servers"], "C_PC_Baseline"]];
  const n = ous.length, ow = (W - 0.3 - 0.15 * (n - 1)) / n;
  ous.forEach(([name, kids, gpo], i) => {
    const ox = x + 0.15 + i * (ow + 0.15), oy = y + 1.45;
    arrow(D, s, dx + 1.8, y + 1.0, ox + ow / 2, oy, { arrow: false, width: 1.25 });
    D.box(s, ox, oy, ow, 0.45, name, { fill: "bg1", line: "accent3", size: 12, bold: true });
    kids.forEach((k, j) => D.box(s, ox + 0.15, oy + 0.6 + j * 0.5, ow - 0.3, 0.4, k, { fill: "bg1", size: 12 }));
    if (gpo) D.box(s, ox + 0.05, oy + 0.6 + Math.max(kids.length, 1) * 0.5 + 0.1, ow - 0.1, 0.44, "GPO: " + gpo, { fill: "accent5", fillT: 80, size: 11, color: "text1" });
  });
  if (o.dcs !== false) D.box(s, x + 0.15, y + (o.h || 4.6) - 0.6, W - 0.3, 0.45, "OU=Domain Controllers（DC01・DC02）", { fill: "bg1", size: 12 });
}
// 演習ラボの構成図（DC 2 台・ファイル サーバー・PC 2 台）
function lab(D, s, x, y, o = {}) {
  const W = o.w || 12.1, sw = (W - 0.4 - 0.3) / 3;
  const srv = [["DC01  10.30.10.11", "ドメイン コントローラー", ["DC", "DNS", "DHCP"]], ["DC02  10.30.10.12", "ドメイン コントローラー", ["DC", "DNS", "GC"]], ["FS01  10.30.10.21", "ファイル サーバー", ["ファイル"]]];
  const pcs = [["PC01（Windows 11）", "営業部・DHCP"], ["PC02（Windows 11）", "経理部・DHCP"]];
  // 先に帯と線を描き、その上に箱を重ねる（線が文字にかからないように）
  D.rect(s, x, y + 0.85, W, 1.85, { fill: "accent1", fillT: 92, round: true, radius: 0.06 });
  D.rect(s, x, y + 2.95, W, 1.55, { fill: "accent2", fillT: 92, round: true, radius: 0.06 });
  srv.forEach((_, i) => { const hx = x + 0.2 + i * (sw + 0.15); arrow(D, s, hx + sw / 2, y + 1.25, x + W / 2, y + 0.55, { arrow: false, width: 1 }); });
  pcs.forEach((_, i) => { const hx = x + 1.6 + i * (W / 2 - 0.6); arrow(D, s, hx + (W / 2 - 1.6) / 2, y + 3.35, x + W / 2, y + 0.55, { arrow: false, width: 1, dash: "dash" }); });
  D.box(s, x + W / 2 - 1.6, y, 3.2, 0.55, "core-sw01（Catalyst 9300）", { fill: "accent3", color: "bg1", bold: true, size: 13 });
  label(D, s, x + 0.12, y + 0.9, 3.4, "VLAN10 サーバー 10.30.10.0/24", { align: "left", bold: true, color: "accent1", fill: "bg1" });
  srv.forEach(([n, r, c], i) => { const hx = x + 0.2 + i * (sw + 0.15); host(D, s, hx, y + 1.25, sw, 1.3, n, r, c); });
  label(D, s, x + 0.12, y + 3.0, 9.6, "VLAN20 社員 PC 10.30.20.0/24（ip helper-address で DHCP を DC へ中継）", { align: "left", bold: true, color: "accent2", fill: "bg1" });
  pcs.forEach(([n, r], i) => { const hx = x + 1.6 + i * (W / 2 - 0.6); host(D, s, hx, y + 3.35, W / 2 - 1.6, 1.0, n, r, []); });
}
module.exports = { host, arrow, label, adTree, lab, RCOL };
