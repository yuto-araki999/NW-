// JP1 構成図用の部品
// サーバーの箱（名前・役割・入っている製品のチップ）
const PCOL = { Base: "accent3", "AJS3-M": "accent1", "AJS3-A": "accent1", "AJS3-View": "accent1", "IM3-M": "accent2", "IM-View": "accent2", "PFM-M": "accent5", "PFM-WC": "accent5", "PFM-Agt": "accent5", NNMi: "text2", EG: "accent2", "IM-Agent": "accent2", ITDM2: "accent3" };
function host(D, s, x, y, w, h, name, role, prods = [], o = {}) {
  D.rect(s, x, y, w, h, { fill: o.fill || "bg1", line: o.line || "accent3", lineW: 1.25, round: true, radius: 0.06 });
  D.text(s, name, { x: x + 0.1, y: y + 0.06, w: w - 0.2, h: 0.3, size: o.size || 13, bold: true, margin: 0 });
  if (role) D.text(s, role, { x: x + 0.1, y: y + 0.36, w: w - 0.2, h: 0.28, size: 10, color: "accent3", margin: 0 });
  // 文字を 14pt 以上にしたので、チップも少し高くする（0.26 → 0.3）
  const cw = o.chipW || (w - 0.3) / 2, chh = 0.3;
  prods.forEach((p, i) => {
    const per = o.perRow || 2;
    const cx = x + 0.1 + (i % per) * (cw + 0.1), cy = y + (role ? 0.68 : 0.42) + Math.floor(i / per) * (chh + 0.06);
    D.chip(s, cx, cy, cw, chh, p, PCOL[p] || "accent1", { size: 10 });
  });
}
function arrow(D, s, x1, y1, x2, y2, o = {}) { D.line(s, x1, y1, x2, y2, { color: o.color || "accent3", width: o.width || 1.75, dash: o.dash, both: o.both, arrow: o.arrow }); }
function label(D, s, x, y, w, t, o = {}) { D.text(s, t, { x, y, w, h: o.h || 0.28, size: o.size || 10.5, color: o.color || "accent3", bold: o.bold, align: o.align || "center", margin: 0, fill: o.fill, valign: "middle" }); }
module.exports = { host, arrow, label, PCOL };
