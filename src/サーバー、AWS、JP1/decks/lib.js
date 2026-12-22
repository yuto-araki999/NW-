// 共通スライド部品（pptxgenjs）
const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa6");
const JSZip = require(require.resolve("jszip", { paths: [require.resolve("pptxgenjs")] }));
const fs = require("fs");
// テーマの色を pptx に書き込む補助（Anthropic の pptx スキル同梱、Apache License 2.0：vendor/LICENSE-apply_theme.txt）
const { applyTheme } = require("./vendor/apply_theme.js");

const W = 13.333, H = 7.5;
const { measure, charW } = require("./fit");
// スマホでも読めるように、本文の文字はこの大きさより小さくしない（pt）
const MIN_FONT = parseFloat(process.env.MIN_FONT || "14");
const fz = (n) => Math.max(n, MIN_FONT);
const MONO = "Consolas";
const JFONT = "Meiryo";

const THEMES = {
  physical: {
    name: "Server Physical",
    colors: {
      dk1: "1F2937", lt1: "FFFFFF", dk2: "141B24", lt2: "F2F4F7",
      accent1: "C2410C", accent2: "0F766E", accent3: "526070", accent4: "B91C1C",
      accent5: "4338CA", accent6: "FBBF24", hlink: "C2410C", folHlink: "7C2D12",
    },
  },
  aws: {
    name: "AWS Study",
    colors: {
      dk1: "1B2430", lt1: "FFFFFF", dk2: "13202F", lt2: "F1F4F7",
      accent1: "D9480F", accent2: "0F766E", accent3: "536173", accent4: "B42318",
      accent5: "2F5BD3", accent6: "FDBA4D", hlink: "D9480F", folHlink: "9A3412",
    },
  },
  jp1: {
    name: "JP1 Study",
    colors: {
      dk1: "1C2230", lt1: "FFFFFF", dk2: "161B36", lt2: "F1F3F8",
      accent1: "4338CA", accent2: "0F766E", accent3: "545E70", accent4: "B42318",
      accent5: "B45309", accent6: "A5B4FC", hlink: "4338CA", folHlink: "312E81",
    },
  },
  windows: {
    name: "Windows Server Study",
    colors: {
      dk1: "1A2230", lt1: "FFFFFF", dk2: "0B1F33", lt2: "F0F4F9",
      accent1: "0067C0", accent2: "0F766E", accent3: "536173", accent4: "B42318",
      accent5: "B45309", accent6: "60CDFF", hlink: "0067C0", folHlink: "004A8C",
    },
  },
  virtual: {
    name: "Server Virtual",
    colors: {
      dk1: "1E1B2E", lt1: "FFFFFF", dk2: "18163A", lt2: "F2F1F9",
      accent1: "6D28D9", accent2: "0F766E", accent3: "565C70", accent4: "BE185D",
      accent5: "C2410C", accent6: "5EEAD4", hlink: "6D28D9", folHlink: "4C1D95",
    },
  },
};

// ---------- icons ----------
const iconCache = new Map();
async function iconData(name, hex) {
  const key = name + hex;
  if (iconCache.has(key)) return iconCache.get(key);
  const Comp = fa[name];
  if (!Comp) throw new Error("icon not found: " + name);
  const svg = RDS.renderToStaticMarkup(React.createElement(Comp, { color: "#" + hex, size: 256 }));
  const buf = await sharp(Buffer.from(svg)).resize(256, 256, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const d = "image/png;base64," + buf.toString("base64");
  iconCache.set(key, d);
  return d;
}

// ---------- markup: **bold**, `code`, {{accent}} ----------
function parseRuns(str, base, D) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\{\{[^}]+\}\})/g;
  let last = 0, m;
  while ((m = re.exec(str))) {
    if (m.index > last) out.push({ text: str.slice(last, m.index), options: { ...base } });
    const tok = m[0];
    if (tok.startsWith("**")) out.push({ text: tok.slice(2, -2), options: { ...base, bold: true } });
    else if (tok.startsWith("`")) out.push({ text: tok.slice(1, -1), options: { ...base, fontFace: MONO, color: base.codeColor || D.C.accent1 } });
    else out.push({ text: tok.slice(2, -2), options: { ...base, bold: true, color: base.hiColor || D.C.accent1 } });
    last = m.index + tok.length;
  }
  if (last < str.length) out.push({ text: str.slice(last), options: { ...base } });
  out.forEach((r) => { delete r.options.codeColor; delete r.options.hiColor; });
  return out;
}

// inch（数値 or [上,右,下,左]）→ pptxgenjs のテキスト枠 margin（pt, [左,右,下,上]）
function mIn(m) {
  if (m == null) m = 0.05;
  if (typeof m === "number") return Math.round(m * 72 * 10) / 10;
  const [t, r, b, l] = m;
  return [l * 72, r * 72, b * 72, t * 72];
}

function makeDeck(kind, meta) {
  const T = THEMES[kind];
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.author = "Claude";
  pres.title = meta.title;
  pres.theme = { headFontFace: JFONT, bodyFontFace: JFONT };
  const C = pres.SchemeColor;
  const hexOf = (k) => T.colors[{ text1: "dk1", text2: "dk2", background1: "lt1", background2: "lt2" }[k] || k];
  const col = (k) => ({ text1: C.text1, text2: C.text2, bg1: C.background1, bg2: C.background2, accent1: C.accent1, accent2: C.accent2, accent3: C.accent3, accent4: C.accent4, accent5: C.accent5, accent6: C.accent6 }[k] || k);
  const hexKey = (k) => T.colors[{ text1: "dk1", text2: "dk2", bg1: "lt1", bg2: "lt2" }[k] || k];

  // ----- layouts -----
  const motif = kind === "physical" ? "rack" : kind === "aws" ? "region" : kind === "jp1" ? "console" : kind === "windows" ? "domain" : "cube";
  const titleObjects = [];
  if (motif === "domain") {
    // フォレスト > ドメイン > OU の木と、OU にリンクした GPO のモチーフ
    const rx = 8.75, ry = 0.95;
    titleObjects.push({ rect: { x: rx, y: ry, w: 4.05, h: 5.45, fill: { color: C.background1, transparency: 95 }, line: { color: C.accent6, width: 1.25 } } });
    titleObjects.push({ text: { text: "forest", options: { x: rx + 0.15, y: ry + 0.08, w: 2, h: 0.3, fontSize: 11, bold: true, color: C.accent6, margin: 0 } } });
    titleObjects.push({ rect: { x: rx + 0.9, y: ry + 0.5, w: 2.25, h: 0.62, fill: { color: C.accent1 }, line: { color: C.background1, transparency: 70, width: 0.75 } } });
    titleObjects.push({ text: { text: "corp.example.com", options: { x: rx + 0.9, y: ry + 0.5, w: 2.25, h: 0.62, fontSize: 13, bold: true, color: C.background1, align: "center", valign: "middle", margin: 0 } } });
    const ous = [["Users", rx + 0.2], ["Computers", rx + 2.15]];
    for (const [n, ox] of ous) {
      titleObjects.push({ line: { x: rx + 2.025, y: ry + 1.12, w: ox + 0.85 - (rx + 2.025) || 0.001, h: 0.55, line: { color: C.accent6, width: 1.25 }, flipH: ox + 0.85 < rx + 2.025 } });
      titleObjects.push({ rect: { x: ox, y: ry + 1.67, w: 1.7, h: 0.55, fill: { color: C.background1, transparency: 85 }, line: { color: C.background1, transparency: 50, width: 0.75 } } });
      titleObjects.push({ text: { text: "OU=" + n, options: { x: ox, y: ry + 1.67, w: 1.7, h: 0.55, fontSize: 12, bold: true, color: C.background1, align: "center", valign: "middle", margin: 0 } } });
      for (let k = 0; k < 3; k++) titleObjects.push({ rect: { x: ox + 0.15, y: ry + 2.45 + k * 0.48, w: 1.4, h: 0.36, fill: { color: C.background1, transparency: 90 } } });
      titleObjects.push({ rect: { x: ox + 0.1, y: ry + 4.0, w: 1.5, h: 0.42, fill: { color: C.accent6, transparency: 10 } } });
      titleObjects.push({ text: { text: "GPO", options: { x: ox + 0.1, y: ry + 4.0, w: 1.5, h: 0.42, fontSize: 12, bold: true, color: C.text2, align: "center", valign: "middle", margin: 0 } } });
    }
    titleObjects.push({ rect: { x: rx + 0.2, y: ry + 4.7, w: 3.65, h: 0.5, fill: { color: C.accent2, transparency: 25 } } });
    titleObjects.push({ text: { text: "DC01 ⇄ DC02  replication", options: { x: rx + 0.2, y: ry + 4.7, w: 3.65, h: 0.5, fontSize: 12, bold: true, color: C.background1, align: "center", valign: "middle", margin: 0 } } });
  } else if (motif === "console") {
    // 上にジョブネット（ジョブを矢印でつないだ流れ）、下にイベントコンソール（重大度つきの行）のモチーフ
    const rx = 8.85, ry = 0.95, rw = 3.95;
    titleObjects.push({ rect: { x: rx, y: ry, w: rw, h: 2.05, fill: { color: C.background1, transparency: 94 }, line: { color: C.accent6, width: 1.25 } } });
    titleObjects.push({ text: { text: "jobnet", options: { x: rx + 0.15, y: ry + 0.08, w: 2, h: 0.3, fontSize: 11, bold: true, color: C.accent6, margin: 0 } } });
    const jb = [[0.2, 0.55], [1.45, 0.55], [2.7, 0.55], [1.45, 1.35]];
    jb.forEach(([x, y], i) => {
      titleObjects.push({ rect: { x: rx + x, y: ry + y, w: 1.05, h: 0.5, fill: { color: i === 3 ? C.accent2 : C.accent1, transparency: i === 3 ? 20 : 5 }, line: { color: C.background1, transparency: 70, width: 0.75 } } });
      titleObjects.push({ rect: { x: rx + x + 0.12, y: ry + y + 0.13, w: 0.6, h: 0.08, fill: { color: C.background1, transparency: 30 } } });
      titleObjects.push({ rect: { x: rx + x + 0.12, y: ry + y + 0.29, w: 0.4, h: 0.07, fill: { color: C.background1, transparency: 60 } } });
    });
    for (const [x1, x2] of [[1.25, 1.45], [2.5, 2.7]]) titleObjects.push({ line: { x: rx + x1, y: ry + 0.8, w: x2 - x1, h: 0, line: { color: C.accent6, width: 1.5, endArrowType: "triangle" } } });
    titleObjects.push({ rect: { x: rx, y: ry + 2.3, w: rw, h: 3.3, fill: { color: C.background1, transparency: 94 }, line: { color: C.accent6, width: 1.25 } } });
    titleObjects.push({ text: { text: "event console", options: { x: rx + 0.15, y: ry + 2.38, w: 2.5, h: 0.3, fontSize: 11, bold: true, color: C.accent6, margin: 0 } } });
    const sev = [C.accent4, C.accent6, C.accent5, C.accent6, C.accent2, C.accent6];
    sev.forEach((c, i) => {
      const y = ry + 2.8 + i * 0.45;
      titleObjects.push({ rect: { x: rx + 0.15, y, w: rw - 0.3, h: 0.36, fill: { color: C.background1, transparency: i === 0 ? 82 : 90 } } });
      titleObjects.push({ ellipse: { x: rx + 0.27, y: y + 0.1, w: 0.16, h: 0.16, fill: { color: c } } });
      titleObjects.push({ rect: { x: rx + 0.6, y: y + 0.14, w: 0.75, h: 0.08, fill: { color: C.background1, transparency: 50 } } });
      titleObjects.push({ rect: { x: rx + 1.5, y: y + 0.14, w: 1.6 - (i % 3) * 0.3, h: 0.08, fill: { color: C.background1, transparency: 70 } } });
    });
  } else if (motif === "region") {
    // リージョンの中に AZ が並び、それぞれにサブネットとリソースがあるモチーフ
    const rx = 8.9, ry = 0.85, rw = 3.9, rh = 5.6;
    titleObjects.push({ rect: { x: rx, y: ry, w: rw, h: rh, fill: { color: C.background1, transparency: 95 }, line: { color: C.accent6, width: 1.5 } } });
    titleObjects.push({ text: { text: "Region ap-northeast-1", options: { x: rx + 0.15, y: ry + 0.08, w: rw - 0.3, h: 0.35, fontSize: 12, bold: true, color: C.accent6, margin: 0 } } });
    for (let c = 0; c < 3; c++) {
      const ax = rx + 0.15 + c * 1.24, ay = ry + 0.55;
      titleObjects.push({ rect: { x: ax, y: ay, w: 1.12, h: rh - 0.75, fill: { color: C.background1, transparency: 92 }, line: { color: C.background1, transparency: 60, width: 0.75, dashType: "dash" } } });
      titleObjects.push({ text: { text: "AZ " + ["1a", "1c", "1d"][c], options: { x: ax, y: ay + 0.05, w: 1.12, h: 0.3, fontSize: 11, color: C.background1, align: "center", margin: 0 } } });
      const tiers = [[C.accent2, 20], [C.accent5, 25], [C.accent5, 45]];
      tiers.forEach(([colr, tr], k) => {
        const ty = ay + 0.45 + k * 1.5;
        titleObjects.push({ rect: { x: ax + 0.08, y: ty, w: 0.96, h: 1.3, fill: { color: colr, transparency: 70 + k * 5 } } });
        if (!(c === 2 && k === 2)) titleObjects.push({ rect: { x: ax + 0.2, y: ty + 0.3, w: 0.72, h: 0.55, fill: { color: k === 0 ? C.accent1 : C.background1, transparency: k === 0 ? 0 : 20 } } });
      });
    }
  } else if (motif === "rack") {
    // 右側にサーバーユニットを積んだラックのモチーフ
    const rx = 9.3, ry = 0.9, rw = 3.2;
    titleObjects.push({ rect: { x: rx - 0.15, y: ry - 0.2, w: rw + 0.3, h: 5.9, fill: { color: C.background1, transparency: 94 }, line: { color: C.background1, transparency: 80, width: 1 } } });
    for (let i = 0; i < 9; i++) {
      const uy = ry + i * 0.6;
      titleObjects.push({ rect: { x: rx, y: uy, w: rw, h: 0.46, fill: { color: C.background1, transparency: 88 }, line: { color: C.background1, transparency: 70, width: 0.75 } } });
      titleObjects.push({ ellipse: { x: rx + rw - 0.35, y: uy + 0.16, w: 0.14, h: 0.14, fill: { color: i % 3 === 1 ? C.accent2 : C.accent6 } } });
      titleObjects.push({ ellipse: { x: rx + rw - 0.6, y: uy + 0.16, w: 0.14, h: 0.14, fill: { color: C.background1, transparency: 60 } } });
      for (let k = 0; k < 6; k++) titleObjects.push({ rect: { x: rx + 0.15 + k * 0.32, y: uy + 0.1, w: 0.24, h: 0.26, fill: { color: C.background1, transparency: 80 } } });
    }
  } else {
    // 物理ホストの上に VM が並ぶモチーフ
    const rx = 9.0, ry = 1.0, rw = 3.6;
    const vmCols = [C.accent1, C.accent2, C.accent5, C.accent1, C.accent2, C.accent5];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      titleObjects.push({ rect: { x: rx + c * 1.22, y: ry + r * 1.3, w: 1.1, h: 1.15, fill: { color: vmCols[r * 3 + c], transparency: 15 }, line: { color: C.background1, transparency: 70, width: 0.75 } } });
      titleObjects.push({ text: { text: "VM", options: { x: rx + c * 1.22, y: ry + r * 1.3 + 0.35, w: 1.1, h: 0.45, align: "center", fontSize: 14, bold: true, color: C.background1 } } });
    }
    titleObjects.push({ rect: { x: rx, y: ry + 2.7, w: rw, h: 0.7, fill: { color: C.accent6, transparency: 10 } } });
    titleObjects.push({ text: { text: "Hypervisor", options: { x: rx, y: ry + 2.7, w: rw, h: 0.7, align: "center", fontSize: 16, bold: true, color: C.text2 } } });
    titleObjects.push({ rect: { x: rx, y: ry + 3.55, w: rw, h: 0.9, fill: { color: C.background1, transparency: 85 }, line: { color: C.background1, transparency: 60, width: 0.75 } } });
    titleObjects.push({ text: { text: "Physical Host", options: { x: rx, y: ry + 3.55, w: rw, h: 0.9, align: "center", fontSize: 16, color: C.background1 } } });
  }

  pres.defineSlideMaster({
    title: "TITLE",
    background: { color: C.text2 },
    objects: [
      ...titleObjects,
      { placeholder: { options: { name: "series", type: "body", x: 0.8, y: 1.55, w: 7.8, h: 0.5, fontSize: 16, bold: true, color: C.accent6, valign: "middle", align: "left", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.1, w: 8.0, h: 2.0, fontSize: 40, bold: true, color: C.background1, valign: "middle", align: "left", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "sub", type: "body", x: 0.8, y: 4.25, w: 7.8, h: 1.2, fontSize: 18, color: C.background1, valign: "top", align: "left", margin: 0 }, text: "" } },
    ],
  });
  pres.defineSlideMaster({
    title: "SECTION",
    background: { color: C.text2 },
    objects: [
      { placeholder: { options: { name: "num", type: "body", x: 0.8, y: 1.7, w: 4, h: 1.2, fontSize: 60, bold: true, color: C.accent6, valign: "bottom", align: "left", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 3.0, w: 11.7, h: 1.1, fontSize: 38, bold: true, color: C.background1, valign: "middle", align: "left", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "lead", type: "body", x: 0.8, y: 4.3, w: 11.0, h: 1.5, fontSize: 18, color: C.background1, valign: "top", align: "left", margin: 0 }, text: "" } },
      { text: { text: meta.footer, options: { x: 0.8, y: 6.85, w: 8, h: 0.35, fontSize: 12, color: C.accent6, margin: 0 } } },
    ],
  });
  pres.defineSlideMaster({
    title: "CONTENT",
    background: { color: C.background1 },
    margin: [0.5, 0.6, 0.6, 0.6],
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.32, w: 12.1, h: 0.72, fontSize: 30, bold: true, color: C.text1, valign: "middle", align: "left", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "lead", type: "body", x: 0.6, y: 1.06, w: 12.1, h: 0.62, fontSize: 18, color: C.accent3, valign: "middle", align: "left", margin: 0 }, text: "" } },
      { text: { text: meta.footer, options: { x: 0.6, y: 7.0, w: 9, h: 0.34, fontSize: 12, color: C.accent3, margin: 0 } } },
    ],
    slideNumber: { x: 11.9, y: 7.0, w: 0.8, h: 0.34, fontSize: 12, color: C.accent3, align: "right", margin: 0 },
  });

  let curSection = null;
  let pendingQuiz = null; // 章末の確認問題（次の章に入る前・まとめの前に出す）
  let nSlide = 0, curTitle = "";
  const report = [];
  const plain = (str) => String(str).replace(/\*\*|`|\{\{|\}\}/g, "");
  // スライドごとの部品の位置（はみ出したときに、ほかの部品や枠とぶつかるかを調べる）
  const slidesEl = [];
  let els = null;
  const reg = (e) => { if (els) els.push(e); return e; };
  const over = (kind, text, need, have, size, box) => {
    reg({ ...(box || { x: 0, y: 0, w: 0, h: have }), need, kind, size, valign: (box && box.valign) || "top", filled: !!(box && box.filled), txt: plain(text).replace(/\n/g, " ").slice(0, 46) });
  };
  const newSlide = () => { els = []; slidesEl.push({ n: nSlide, title: curTitle, els }); };
  function check() {
    const T = 0.03;
    const inside = (a, b) => a.x >= b.x - T && a.y >= b.y - T && a.x + a.w <= b.x + b.w + T && a.y + a.h <= b.y + b.h + T;
    const hit = (a, b) => a.x < b.x + b.w - T && b.x < a.x + a.w - T && a.y < b.y + b.h - T && b.y < a.y + a.h - T;
    for (const sl of slidesEl) {
      for (const e of sl.els) {
        if (e.need == null || e.need <= e.h + T) continue;
        const ext = { x: e.x, w: e.w, h: e.need, y: e.valign === "middle" ? e.y + e.h / 2 - e.need / 2 : e.valign === "bottom" ? e.y + e.h - e.need : e.y };
        const why = [];
        if (e.filled) why.push("枠からはみ出す");
        const conts = sl.els.filter((o) => o !== e && o.filled && o.w * o.h > e.w * e.h && inside(e, o));
        const c = conts.sort((a, b) => a.w * a.h - b.w * b.h)[0];
        if (c && (ext.y < c.y - T || ext.y + ext.h > c.y + c.h + T)) why.push("入れ物からはみ出す");
        for (const o of sl.els) {
          if (o === e || conts.includes(o) || inside(o, e)) continue;
          if (hit(ext, o) && !hit(e, o)) { why.push("ぶつかる:" + (o.txt || o.kind).slice(0, 14)); break; }
        }
        if (ext.y + ext.h > 6.97 && e.y + e.h <= 6.97 + T) why.push("下にはみ出す");
        if (why.length) report.push({ slide: sl.n, title: sl.title, kind: e.kind, size: e.size, need: +e.need.toFixed(2), have: +e.h.toFixed(2), text: e.txt, why: why.join("・") });
      }
    }
  }
  const D = {
    pres, C, T, col, hexKey, W, H, report, MIN_FONT,
    section_(name) { curSection = name; pres.addSection({ title: name }); },
    titleSlide({ series, title, subtitle }) {
      this.section_("表紙");
      nSlide++; curTitle = title; newSlide();
      const s = pres.addSlide({ masterName: "TITLE", sectionTitle: curSection });
      s.addText(series, { placeholder: "series" });
      s.addText(title, { placeholder: "title" });
      s.addText(subtitle, { placeholder: "sub" });
      return s;
    },
    section(num, title, lead) {
      this.quizFlush();
      pendingQuiz = { key: num, title };
      this.section_(num + " " + title);
      nSlide++; curTitle = num + " " + title; newSlide();
      const s = pres.addSlide({ masterName: "SECTION", sectionTitle: curSection });
      s.addText(num, { placeholder: "num" });
      s.addText(title, { placeholder: "title" });
      if (lead) s.addText(lead, { placeholder: "lead" });
      return s;
    },
    slide(title, lead, notes) {
      if (title === "まとめ") this.quizFlush();
      if (!curSection) this.section_("はじめに");
      nSlide++; curTitle = title; newSlide();
      const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: curSection });
      s.addText(title, { placeholder: "title" });
      over("title", title, measure([{ text: title, size: 30, bold: true }], 12.1), 0.72, 30, { x: 0.6, y: 0.32, w: 12.1, h: 0.72, valign: "middle" });
      if (lead) over("lead", lead, measure([{ text: plain(lead), size: 18 }], 12.1), 0.74, 18, { x: 0.6, y: 1.08, w: 12.1, h: 0.74, valign: "middle" });
      if (lead) s.addText(parseRuns(lead, { color: C.accent3 }, D), { placeholder: "lead" });
      if (notes) s.addNotes(notes);
      return s;
    },
    // ----- primitives -----
    text(s, content, o = {}) {
      const size = fz(o.size || 15);
      const base = { fontSize: size, color: o.color ? col(o.color) : C.text1, bold: !!o.bold };
      if (o.hiColor) base.hiColor = col(o.hiColor);
      if (o.codeColor) base.codeColor = col(o.codeColor);
      let runs;
      if (Array.isArray(content)) {
        runs = [];
        content.forEach((line, i) => {
          let lvl = 0, txt = line, bullet = o.bullet !== false;
          if (typeof line === "string" && line.startsWith("- ")) { lvl = 1; txt = line.slice(2); }
          if (typeof line === "string" && line.startsWith("# ")) { bullet = false; txt = line.slice(2); }
          const rr = parseRuns(txt, { ...base, fontSize: lvl ? fz(size - 1) : size }, D);
          if (!rr.length) rr.push({ text: " ", options: { ...base } });
          rr[0].options.bullet = bullet ? (lvl ? { indent: 14 } : { indent: 16 }) : false;
          if (lvl) rr[0].options.indentLevel = 1;
          rr[0].options.paraSpaceAfter = o.gap != null ? o.gap : 5;
          if (i < content.length - 1) rr[rr.length - 1].options.breakLine = true;
          runs.push(...rr);
        });
      } else {
        runs = [];
        String(content).split("\n").forEach((line, i, arr) => {
          const rr = parseRuns(line, base, D);
          if (rr.length === 0) rr.push({ text: "", options: { ...base } });
          if (o.gap) rr[0].options.paraSpaceAfter = o.gap;
          if (i < arr.length - 1) rr[rr.length - 1].options.breakLine = true;
          runs.push(...rr);
        });
      }
      const opts = { x: o.x, y: o.y, w: o.w, h: o.h, valign: o.valign || "top", align: o.align || "left", margin: mIn(o.margin != null ? o.margin : 0.05), isTextBox: true, fontSize: size, lineSpacingMultiple: o.lsm || 1.0 };
      if (o.h) {
        const mg = o.margin != null ? o.margin : 0.05;
        const [mt, mr, mb, ml] = typeof mg === "number" ? [mg, mg, mg, mg] : mg;
        const paras = Array.isArray(content)
          ? content.map((line) => { const sub = typeof line === "string" && line.startsWith("- "); const hd = typeof line === "string" && line.startsWith("# "); const t = sub || hd ? line.slice(2) : line; const bul = o.bullet !== false && !hd; return { text: plain(t), size: sub ? fz(size - 1) : size, indentPt: bul ? (sub ? 30 : 16) : 0, gapPt: o.gap != null ? o.gap : 5, bold: !!o.bold }; })
          : String(content).split("\n").map((t) => ({ text: plain(t), size, gapPt: o.gap || 0, bold: !!o.bold }));
        // 収まらないときは行の間隔を少しだけ詰める（文字は小さくしない）
        let lsm = o.lsm || 1.0, need = measure(paras, o.w - ml - mr, lsm) + mt + mb;
        for (const k of [0.92, 0.85]) {
          if (need <= o.h + 0.02 || o.lsm) break;
          lsm = k; need = measure(paras, o.w - ml - mr, lsm) + mt + mb;
        }
        opts.lineSpacingMultiple = lsm;
        over("text", Array.isArray(content) ? content.join(" / ") : content, need, o.h, size, { x: o.x, y: o.y, w: o.w, h: o.h, valign: o.valign || "top", filled: !!(o.fill || o.line) });
      }
      if (o.fill) opts.fill = { color: col(o.fill), transparency: o.fillT || 0 };
      if (o.line) opts.line = { color: col(o.line), width: o.lineW || 1 };
      if (o.shape === "round") { opts.shape = pres.shapes.ROUNDED_RECTANGLE; opts.rectRadius = o.radius || 0.08; }
      if (o.name) opts.objectName = o.name;
      s.addText(runs, opts);
    },
    rect(s, x, y, w, h, o = {}) {
      const shape = o.round ? pres.shapes.ROUNDED_RECTANGLE : (o.ellipse ? pres.shapes.OVAL : pres.shapes.RECTANGLE);
      const opts = { x, y, w, h, fill: o.fill ? { color: col(o.fill), transparency: o.fillT || 0 } : { type: "none" } };
      opts.line = o.line ? { color: col(o.line), width: o.lineW || 1, dashType: o.dash || "solid" } : { type: "none" };
      if (o.round) opts.rectRadius = o.radius || 0.08;
      s.addShape(shape, opts);
      reg({ x, y, w, h, kind: "shape", filled: !!(o.fill || o.line) && !(o.fillT >= 95 && !o.line) });
    },
    // テキスト入りの箱
    box(s, x, y, w, h, content, o = {}) {
      this.text(s, content, { x, y, w, h, size: o.size || 14, color: o.color || "text1", bold: o.bold, align: o.align || "center", valign: o.valign || "middle", fill: o.fill || "bg2", fillT: o.fillT, line: o.line, lineW: o.lineW, shape: o.square ? null : "round", radius: o.radius || 0.06, margin: o.margin != null ? o.margin : 0.06, hiColor: o.hiColor, gap: o.gap, bullet: o.bullet });
    },
    line(s, x1, y1, x2, y2, o = {}) {
      const x = Math.min(x1, x2), y = Math.min(y1, y2), w = Math.abs(x2 - x1), h = Math.abs(y2 - y1);
      const opts = { x, y, w: w || 0.0001, h: h || 0.0001, line: { color: col(o.color || "accent3"), width: o.width || 1.5, dashType: o.dash || "solid" } };
      if (o.arrow !== false) opts.line.endArrowType = "triangle";
      if (o.both) opts.line.beginArrowType = "triangle";
      if (x2 < x1) opts.flipH = true;
      if (y2 < y1) opts.flipV = true;
      s.addShape(pres.shapes.LINE, opts);
    },
    async icon(s, name, x, y, size, colorKey = "accent1", o = {}) {
      if (o.circle === false) reg({ x, y, w: size, h: size, kind: "icon", filled: true });
      if (o.circle !== false) {
        this.rect(s, x, y, size, size, { fill: o.circleFill || colorKey, fillT: o.circleT != null ? o.circleT : 0, ellipse: true });
        const pad = size * 0.24;
        s.addImage({ data: await iconData(name, o.iconHex || "FFFFFF"), x: x + pad, y: y + pad, w: size - 2 * pad, h: size - 2 * pad });
      } else {
        s.addImage({ data: await iconData(name, hexKey(colorKey)), x, y, w: size, h: size });
      }
    },
    // ----- components -----
    async cards(s, items, o) {
      const { x, y, w, h } = o;
      const cols = o.cols || items.length;
      const rows = Math.ceil(items.length / cols);
      const gx = o.gap != null ? o.gap : 0.25, gy = o.gapY != null ? o.gapY : 0.25;
      const cw = (w - gx * (cols - 1)) / cols, ch = (h - gy * (rows - 1)) / rows;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const cx = x + (i % cols) * (cw + gx), cy = y + Math.floor(i / cols) * (ch + gy);
        await this.card(s, { ...o, ...it, x: cx, y: cy, w: cw, h: ch });
      }
    },
    async card(s, o) {
      const color = o.color || "accent1";
      const fill = o.fill || "bg2";
      this.rect(s, o.x, o.y, o.w, o.h, { fill, fillT: o.fillT, round: true, radius: 0.08, line: o.cardLine });
      const pad = 0.18;
      const isz = o.iconSize || 0.5;
      let ty = o.y + pad;
      const horiz = o.layout === "row"; // アイコン左・本文右
      if (horiz) {
        if (o.icon) await this.icon(s, o.icon, o.x + pad, o.y + pad, isz, color);
        const tx = o.x + pad + (o.icon ? isz + 0.15 : 0);
        const tw = o.w - (tx - o.x) - pad;
        this.text(s, o.title, { x: tx, y: o.y + pad - 0.02, w: tw, h: Math.max(isz, 0.4), size: o.titleSize || 16, bold: true, color: o.titleColor || "text1", valign: "middle", margin: 0 });
        if (o.body) this.text(s, o.body, { x: o.x + pad, y: o.y + pad + Math.max(isz, 0.4) + 0.08, w: o.w - 2 * pad, h: o.h - Math.max(isz, 0.4) - 2 * pad - 0.08, size: o.size || 14, color: "text1", margin: 0, gap: o.gapP, bullet: o.bullet });
        return;
      }
      if (o.icon) { await this.icon(s, o.icon, o.x + pad, ty, isz, color); ty += isz + 0.12; }
      if (o.title) {
        const th = o.titleH || 0.4;
        this.text(s, o.title, { x: o.x + pad, y: ty, w: o.w - 2 * pad, h: th, size: o.titleSize || 16, bold: true, color: o.titleColor || "text1", valign: "top", margin: 0 });
        ty += th + 0.04;
      }
      if (o.body) this.text(s, o.body, { x: o.x + pad, y: ty, w: o.w - 2 * pad, h: o.y + o.h - ty - pad, size: o.size || 14, color: "text1", margin: 0, gap: o.gapP, bullet: o.bullet });
    },
    table(s, rows, o) {
      const size = fz(o.size || 13);
      const hdrFill = col(o.hdrFill || "text2");
      const data = rows.map((r, ri) => r.map((cell, ci) => {
        const isHdr = ri === 0 && o.header !== false;
        const c = typeof cell === "object" && cell !== null && !Array.isArray(cell) ? cell : { t: cell };
        const base = { fontSize: size, color: isHdr ? C.background1 : (c.color ? col(c.color) : C.text1), bold: isHdr || !!c.b || (o.boldFirst && ci === 0) };
        const lines = String(c.t).split("\n");
        const runs = [];
        lines.forEach((ln, li) => { const rr = c.url ? [{ text: ln, options: { ...base, color: C.accent5, hyperlink: { url: c.url } } }] : parseRuns(ln, base, D); if (!rr.length) rr.push({ text: "", options: { ...base } }); if (li < lines.length - 1) rr[rr.length - 1].options.breakLine = true; runs.push(...rr); });
        let fill = isHdr ? hdrFill : (c.fill ? col(c.fill) : (ri % 2 === 0 ? C.background2 : C.background1));
        const opt = { fill: { color: fill }, valign: "middle", align: c.align || (o.align && o.align[ci]) || "left", margin: o.cellMargin || [0.04, 0.08, 0.04, 0.08] };
        if (c.fillT) opt.fill.transparency = c.fillT;
        if (o.firstColFill && ci === 0 && !isHdr) opt.fill = { color: col(o.firstColFill), transparency: o.firstColT || 0 };
        if (c.colspan) opt.colspan = c.colspan;
        return { text: runs, options: opt };
      }));
      const opts = { x: o.x, y: o.y, w: o.w, colW: o.colW, border: { type: "solid", pt: 0.75, color: hexKey("bg2") === "F2F1F9" ? "D9D7E8" : "D5DAE1" }, fontSize: size, autoPage: false };
      // 行の高さの見積もり（文字が大きくなると行が伸び、表の下がはみ出す）→ 余白のある行を詰めて、表全体の高さを保つ
      const cm = o.cellMargin || [0.04, 0.08, 0.04, 0.08];
      const colW = o.colW || rows[0].map(() => o.w / rows[0].length);
      const rowHs = Array.isArray(o.rowH) ? o.rowH : rows.map(() => o.rowH || (o.h ? o.h / rows.length : 0.3));
      let need = 0, have = 0;
      const rowNeed = [];
      const tLsm = { v: 1.0 };
      const measureRows = () => { need = 0; have = 0; rowNeed.length = 0; rows.forEach((r, ri) => {
        let ci = 0, mx = 0;
        r.forEach((cell) => {
          const c = typeof cell === "object" && cell !== null && !Array.isArray(cell) ? cell : { t: cell };
          const span = c.colspan || 1;
          const w = colW.slice(ci, ci + span).reduce((a, b) => a + b, 0);
          ci += span;
          const bold = (ri === 0 && o.header !== false) || !!c.b || (o.boldFirst && ci === span);
          const hh = measure(String(c.t).split("\n").map((t) => ({ text: plain(t), size, bold })), w - cm[1] - cm[3], tLsm.v) + cm[0] + cm[2] + 0.03;
          mx = Math.max(mx, hh);
        });
        rowNeed.push(mx);
        need += Math.max(mx, rowHs[ri] || 0); have += rowHs[ri] || 0;
      }); };
      measureRows();
      const th = Math.max(have, o.h || 0);
      let rowH = o.rowH;
      if (need > th + 0.02) {
        if (rowNeed.reduce((a, b) => a + b, 0) > th) { tLsm.v = 0.9; measureRows(); data.forEach((r) => r.forEach((c) => c.text.forEach((run) => { run.options.lineSpacingMultiple = 0.9; }))); }
        const sumN = rowNeed.reduce((a, b) => a + b, 0);
        if (sumN <= th) {
          // 足りない行を伸ばし、その分を余裕のある行から詰める
          const extra = rowHs.map((h, i) => Math.max(0, h - rowNeed[i]));
          const totalExtra = extra.reduce((a, b) => a + b, 0) || 1;
          const slack = th - sumN;
          rowH = rowNeed.map((n, i) => +(n + slack * extra[i] / totalExtra).toFixed(3));
        } else rowH = rowNeed.map((n) => +n.toFixed(3));
        need = rowH.reduce((a, b) => a + b, 0);
      }
      if (rowH) opts.rowH = rowH;
      if (o.h && !Array.isArray(rowH)) opts.h = o.h;
      // 表の枠の高さを行の高さの合計にそろえる（指定がないと 1 インチになり、LibreOffice やスマホのアプリで行が詰められて文字が隠れる）
      if (!opts.h) {
        const rh = Array.isArray(opts.rowH) ? opts.rowH : rows.map(() => opts.rowH || 0.3);
        opts.h = +rh.reduce((a, b) => a + b, 0).toFixed(3);
      }
      s.addTable(data, opts);
      over("table", rows[0].map((c) => (typeof c === "object" && c ? c.t : c)).join("|"), need, th, size, { x: o.x, y: o.y, w: o.w, h: th, filled: true });
    },
    code(s, text, o) {
      const size = fz(o.size || 13);
      let y = o.y, h = o.h;
      if (o.title) {
        this.text(s, o.title, { x: o.x, y: o.y, w: o.w, h: 0.4, size: 14, bold: true, color: "bg1", fill: "accent3", shape: "round", radius: 0.05, margin: [0, 0.12, 0, 0.12], valign: "middle" });
        y += 0.4; h -= 0.4;
      }
      const lines = text.replace(/\n$/, "").split("\n");
      const runs = [];
      lines.forEach((ln, i) => {
        // コメント（# 以降）を色分け。"# " で始まる行や " # " 以降
        let m = ln.match(/^(.*?)(\s#\s.*|^#.*)$/);
        const br = i < lines.length - 1;
        if (m && !/^\s*#!/.test(ln)) {
          const pre = m[1], com = m[2];
          if (pre) runs.push({ text: pre, options: { fontFace: MONO, color: C.background1, fontSize: size } });
          runs.push({ text: com, options: { fontFace: MONO, color: C.accent6, fontSize: size, breakLine: br } });
        } else {
          runs.push({ text: ln || " ", options: { fontFace: MONO, color: C.background1, fontSize: size, breakLine: br } });
        }
      });
      const mParas = lines.map((t) => ({ text: t || " ", size, mono: true }));
      let lsm = 1.0, need = measure(mParas, o.w - 0.32) + 0.2;
      if (need > h + 0.02) { lsm = 0.9; need = measure(mParas, o.w - 0.32, lsm) + 0.2; }
      s.addText(runs, { x: o.x, y, w: o.w, h, fill: { color: C.text2 }, valign: "top", margin: mIn([0.1, 0.16, 0.1, 0.16]), isTextBox: true, fontSize: size, lineSpacingMultiple: lsm, objectName: o.name || "code" });
      over("code", lines[0], need, h, size, { x: o.x, y, w: o.w, h, filled: true });
    },
    async flow(s, steps, o) {
      const { x, y, w, h } = o;
      const n = steps.length, gap = o.gap || 0.32;
      const bw = (w - gap * (n - 1)) / n;
      for (let i = 0; i < n; i++) {
        const st = steps[i];
        const bx = x + i * (bw + gap);
        const color = st.color || o.color || "accent1";
        this.rect(s, bx, y, bw, h, { fill: o.fill || "bg2", round: true, radius: 0.08 });
        // 番号
        const nsz = 0.42;
        this.rect(s, bx + 0.14, y + 0.14, nsz, nsz, { fill: color, ellipse: true });
        this.text(s, st.n || String(i + 1), { x: bx + 0.14, y: y + 0.14, w: nsz, h: nsz, size: 14, bold: true, color: "bg1", align: "center", valign: "middle", margin: 0 });
        if (st.icon) await this.icon(s, st.icon, bx + bw - 0.14 - 0.4, y + 0.15, 0.4, color, { circle: false });
        this.text(s, st.t, { x: bx + 0.14, y: y + 0.14 + nsz + 0.08, w: bw - 0.28, h: o.titleH || 0.62, size: o.titleSize || 15, bold: true, color: "text1", margin: 0, valign: "top" });
        if (st.d) this.text(s, st.d, { x: bx + 0.14, y: y + 0.14 + nsz + 0.1 + (o.titleH || 0.62), w: bw - 0.28, h: h - (0.14 + nsz + 0.1 + (o.titleH || 0.62)) - 0.12, size: o.size || 13, color: "text1", margin: 0, bullet: o.bullet === true, gap: 3 });
        if (i < n - 1) this.line(s, bx + bw + 0.04, y + h / 2, bx + bw + gap - 0.04, y + h / 2, { color: "accent3", width: 2 });
      }
    },
    async callout(s, content, o) {
      const kind = o.kind || "point";
      const map = { point: ["accent1", "FaLightbulb"], warn: ["accent4", "FaTriangleExclamation"], tip: ["accent2", "FaCircleCheck"], info: ["accent5", "FaCircleInfo"] };
      const [color, ic] = map[kind];
      this.rect(s, o.x, o.y, o.w, o.h, { fill: color, fillT: 88, round: true, radius: 0.08 });
      const isz = 0.42;
      await this.icon(s, o.icon || ic, o.x + 0.16, o.y + (o.h - isz) / 2, isz, color);
      this.text(s, content, { x: o.x + 0.16 + isz + 0.16, y: o.y + 0.06, w: o.w - isz - 0.5, h: o.h - 0.12, size: o.size || 14, color: "text1", valign: "middle", margin: 0, hiColor: color, gap: o.gap });
    },
    // 縦積みのレイヤー図（下から上）
    layers(s, layers, o) {
      const { x, y, w, h } = o;
      const n = layers.length, gap = o.gap || 0.08;
      const lh = (h - gap * (n - 1)) / n;
      layers.forEach((L, i) => {
        const ly = y + h - (i + 1) * lh - i * gap;
        const lw = L.w || w, lx = x + (L.dx || 0);
        this.box(s, lx, ly, lw, lh, L.t, { fill: L.fill || "accent1", fillT: L.fillT, color: L.color || "bg1", bold: true, size: L.size || o.size || 14, radius: 0.05 });
      });
    },
    chip(s, x, y, w, h, t, colorKey, o = {}) {
      this.box(s, x, y, w, h, t, { fill: colorKey, color: o.color || "bg1", bold: true, size: o.size || 12, radius: 0.05, margin: 0.02 });
    },
    // 番号つき縦リスト
    async steps(s, items, o) {
      const { x, y, w } = o;
      const rh = o.rowH || 0.62, gap = o.gap != null ? o.gap : 0.1;
      items.forEach((it, i) => {
        const ry = y + i * (rh + gap);
        const color = it.color || o.color || "accent1";
        this.rect(s, x, ry, w, rh, { fill: "bg2", round: true, radius: 0.06 });
        const nsz = Math.min(0.42, rh - 0.12);
        this.rect(s, x + 0.12, ry + (rh - nsz) / 2, nsz, nsz, { fill: color, ellipse: true });
        this.text(s, it.n || String(i + 1), { x: x + 0.12, y: ry + (rh - nsz) / 2, w: nsz, h: nsz, size: 13, bold: true, color: "bg1", align: "center", valign: "middle", margin: 0 });
        const tw = o.titleW || 2.6;
        this.text(s, it.t, { x: x + 0.12 + nsz + 0.15, y: ry, w: tw, h: rh, size: o.titleSize || 15, bold: true, valign: "middle", margin: 0 });
        if (it.d) this.text(s, it.d, { x: x + 0.12 + nsz + 0.15 + tw + 0.1, y: ry, w: w - (0.12 + nsz + 0.15 + tw + 0.1) - 0.12, h: rh, size: o.size || 14, valign: "middle", margin: 0 });
      });
    },
    // ----- 章末の確認問題 -----
    useQuiz(map) { this._quiz = map || {}; },
    quizFlush() {
      if (!pendingQuiz || !this._quiz) return;
      const { key, title } = pendingQuiz;
      pendingQuiz = null;
      const qs = this._quiz[key];
      if (qs && qs.length) this.quizSlides(title, qs);
    },
    quizSlides(chTitle, qs) {
      // 正解の位置は問題文から決める（毎回同じ並びになるように）
      const hash = (t) => [...t].reduce((h, ch) => (h * 31 + ch.codePointAt(0)) >>> 0, 7);
      const items = qs.map((q) => {
        const pos = hash(q.q) % 3;
        const ch = [...q.ng];
        ch.splice(pos, 0, q.ok);
        return { ...q, ch, pos };
      });
      const L = ["A", "B", "C"];
      const x = 0.6, w = 12.13, bh = 1.5, gap = 0.12, y0 = 1.95;
      let s = this.slide("確認問題：" + chTitle, "答えは次のページ。**自分で選んでから**めくって確かめる");
      items.forEach((it, i) => {
        const y = y0 + i * (bh + gap);
        this.rect(s, x, y, w, bh, { fill: "bg2", round: true, radius: 0.08 });
        this.rect(s, x + 0.18, y + 0.16, 0.5, 0.5, { fill: "accent1", ellipse: true });
        this.text(s, "Q" + (i + 1), { x: x + 0.18, y: y + 0.16, w: 0.5, h: 0.5, size: 15, bold: true, color: "bg1", align: "center", valign: "middle", margin: 0 });
        this.text(s, it.q, { x: x + 0.85, y: y + 0.1, w: w - 1.05, h: 0.62, size: 17, bold: true, valign: "middle", margin: 0 });
        const cw = (w - 1.05 - 0.3) / 3;
        it.ch.forEach((c, k) => {
          const cx = x + 0.85 + k * (cw + 0.15), cy = y + 0.8;
          this.rect(s, cx, cy, cw, 0.6, { fill: "bg1", round: true, radius: 0.06 });
          this.text(s, L[k], { x: cx + 0.08, y: cy + 0.14, w: 0.32, h: 0.32, size: 14, bold: true, color: "bg1", fill: "accent3", shape: "round", radius: 0.16, align: "center", valign: "middle", margin: 0 });
          this.text(s, c, { x: cx + 0.48, y: cy + 0.02, w: cw - 0.56, h: 0.56, size: 15, valign: "middle", margin: 0 });
        });
      });
      s = this.slide("答え：" + chTitle, "まちがえた問題は、この章のページに戻って読み直す");
      items.forEach((it, i) => {
        const y = y0 + i * (bh + gap);
        this.rect(s, x, y, w, bh, { fill: "bg2", round: true, radius: 0.08 });
        this.rect(s, x + 0.18, y + 0.16, 0.5, 0.5, { fill: "accent2", ellipse: true });
        this.text(s, "Q" + (i + 1), { x: x + 0.18, y: y + 0.16, w: 0.5, h: 0.5, size: 15, bold: true, color: "bg1", align: "center", valign: "middle", margin: 0 });
        this.text(s, `{{正解 ${L[it.pos]}}}　${it.ok}`, { x: x + 0.85, y: y + 0.1, w: w - 1.05, h: 0.6, size: 17, bold: true, valign: "middle", margin: 0, hiColor: "accent2" });
        this.text(s, it.e || "", { x: x + 0.85, y: y + 0.72, w: w - 1.05, h: 0.7, size: 15, valign: "top", margin: 0 });
      });
    },
    // ----- 出典の一覧 -----
    sourcesSlides(list) {
      if (!list || !list.length) return;
      // 行ごとに必要な高さを見積もり、入るだけ 1 ページに詰める（URL は長いので折り返す）
      const colW = [3.5, 5.6, 1.75, 1.28], size = fz(14), cm = [0.04, 0.08, 0.04, 0.08];
      // URL は「/」などの区切りで自分で改行しておく（長い URL を 1 語とみなして行の高さを低く見積もるアプリがあるため）
      const show = (u) => {
        const t = u.replace(/^https?:\/\//, ""), maxPt = (colW[1] - cm[1] - cm[3]) * 72 - 4;
        const parts = t.match(/[^/\-_.]*[/\-_.]?/g).filter(Boolean);
        const lines = [""];
        const wpt = (x) => [...x].reduce((a, ch) => a + charW(ch, false, false) * size, 0);
        for (const p of parts) {
          if (lines[lines.length - 1] && wpt(lines[lines.length - 1] + p) > maxPt) lines.push("");
          lines[lines.length - 1] += p;
        }
        return lines.join("\n");
      };
      const rowNeed = (r) => Math.max(...[r.t, show(r.url), r.v || "－", r.d || "2026-12-19"].map((t, i) => measure(String(t).split("\n").map((x) => ({ text: x, size })), colW[i] - cm[1] - cm[3], 1.0) + cm[0] + cm[2] + 0.05));
      const top = 1.95, bottom = 6.85, hdr = 0.42;
      const pages = [];
      let cur = [], used = 0;
      for (const r of list) {
        const n = Math.max(0.5, rowNeed(r));
        if (cur.length && used + n > bottom - top - hdr) { pages.push(cur); cur = []; used = 0; }
        cur.push({ r, n }); used += n;
      }
      if (cur.length) pages.push(cur);
      pages.forEach((part, p) => {
        const s = this.slide("出典・参考資料" + (pages.length > 1 ? `（${p + 1}/${pages.length}）` : ""), "確認した日に公式サイトで内容を確かめた。**情報は変わる**ので、使うときは最新を確かめる");
        const rows = [["資料", "URL（押すと開く）", "対象の版", "確認した日"]].concat(part.map(({ r }) => [r.t, { t: show(r.url), url: r.url }, r.v || "－", r.d || "2026-12-19"]));
        this.table(s, rows, { x: 0.6, y: top, w: 12.13, colW, size, rowH: [hdr].concat(part.map(({ n }) => +n.toFixed(3))) });
      });
    },
    finish(sources) {
      this.quizFlush();
      this.sourcesSlides(sources);
    },
    async save(file) {
      check();
      await pres.writeFile({ fileName: file });
      await applyTheme(file, T);
      // 日本語フォント（東アジア文字）をテーマに設定
      const zip = await JSZip.loadAsync(fs.readFileSync(file));
      const p = "ppt/theme/theme1.xml";
      let xml = await zip.file(p).async("string");
      xml = xml.replace(/<a:ea typeface="[^"]*"\/>/g, `<a:ea typeface="${JFONT}"/>`).replace(/<a:font script="Jpan" typeface="[^"]*"\/>/g, `<a:font script="Jpan" typeface="${JFONT}"/>`);
      zip.file(p, xml);
      // pptxgenjs は1段落内の各ランに <a:pPr> を出力するため、先頭以外を除去（箇条書きが消える問題の対策）
      for (const name of Object.keys(zip.files)) {
        if (!/^ppt\/(slides|slideLayouts)\/[^/]+\.xml$/.test(name)) continue;
        let x = await zip.file(name).async("string");
        x = x.replace(/<a:p>([\s\S]*?)<\/a:p>/g, (m, inner) => {
          let first = true;
          const out = inner.replace(/<a:pPr\b[^>]*?(?:\/>|>[\s\S]*?<\/a:pPr>)/g, (pp) => { if (first) { first = false; return pp; } return ""; });
          return "<a:p>" + out + "</a:p>";
        });
        zip.file(name, x);
      }
      fs.writeFileSync(file, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
    },
  };
  return D;
}

module.exports = { makeDeck, W, H, MONO };
