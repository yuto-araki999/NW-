// AWS 構成図用の部品（枠・サービスのノード・矢印）
// 枠の色分け：AWS Cloud=濃紺 / リージョン=teal 点線 / VPC=青 / AZ=灰色点線 / パブリック=緑 / プライベート=青
const FRAMES = {
  cloud: { line: "text2", dash: "solid", fill: null, label: "text2" },
  region: { line: "accent2", dash: "dash", fill: null, label: "accent2" },
  vpc: { line: "accent5", dash: "solid", fill: null, label: "accent5" },
  az: { line: "accent3", dash: "dash", fill: null, label: "accent3" },
  pub: { line: null, fill: "accent2", fillT: 88, label: "accent2" },
  priv: { line: null, fill: "accent5", fillT: 89, label: "accent5" },
  db: { line: null, fill: "accent5", fillT: 82, label: "accent5" },
  onp: { line: "accent3", dash: "solid", fill: "accent3", fillT: 92, label: "accent3" },
  plain: { line: "accent3", dash: "solid", fill: null, label: "accent3" },
};

function frame(D, s, x, y, w, h, label, kind = "plain", o = {}) {
  const f = FRAMES[kind];
  D.rect(s, x, y, w, h, { fill: f.fill, fillT: f.fillT, line: f.line, lineW: o.lineW || (kind === "cloud" ? 1.5 : 1.25), dash: f.dash, round: kind === "pub" || kind === "priv" || kind === "db", radius: 0.05 });
  if (label) D.text(s, label, { x: x + 0.08, y: y + 0.03, w: w - 0.16, h: 0.28, size: o.size || 11, bold: true, color: o.color || f.label, margin: 0, align: o.align || "left" });
}

// アイコン（丸）＋名前。x,y は中心ではなく左上。w は名前の幅
async function node(D, s, x, y, label, icon, color = "accent1", o = {}) {
  const w = o.w || 1.3, isz = o.isz || 0.5;
  await D.icon(s, icon, x + (w - isz) / 2, y, isz, color);
  if (label) D.text(s, label, { x: x - 0.1, y: y + isz + 0.03, w: w + 0.2, h: o.lh || 0.5, size: o.size || 11, bold: true, color: "text1", align: "center", margin: 0 });
  return { cx: x + w / 2, cy: y + isz / 2, top: y, bottom: y + isz, left: x + (w - isz) / 2, right: x + (w + isz) / 2 };
}

// 横長の小さな箱（サービス名つき）
function svc(D, s, x, y, w, h, t, color = "accent1", o = {}) {
  D.box(s, x, y, w, h, t, { fill: o.fill || color, fillT: o.fillT, color: o.color || "bg1", bold: true, size: o.size || 11, radius: 0.05, margin: 0.03, line: o.line });
}

function arrow(D, s, x1, y1, x2, y2, o = {}) {
  D.line(s, x1, y1, x2, y2, { color: o.color || "accent3", width: o.width || 1.75, dash: o.dash, both: o.both, arrow: o.arrow });
}

// 凡例
function legend(D, s, x, y, items) {
  items.forEach(([kind, t], i) => {
    const f = FRAMES[kind];
    const lx = x + i * 1.9;
    D.rect(s, lx, y + 0.05, 0.36, 0.22, { fill: f.fill, fillT: f.fillT, line: f.line, dash: f.dash, round: !!f.fill, radius: 0.03 });
    D.text(s, t, { x: lx + 0.42, y, w: 1.45, h: 0.32, size: 10, color: "accent3", margin: 0, valign: "middle" });
  });
}

module.exports = { frame, node, svc, arrow, legend, FRAMES };
