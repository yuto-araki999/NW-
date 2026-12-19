// 文字が枠に収まるかを見積もる（スマホで読める大きさに文字を上げたときの、はみ出しの点検用）
// 実際の描画とは少し違うので、少し大きめ（安全側）に見積もる。
const LINE = 1.5;      // 日本語フォント（メイリオ）の 1 行の高さ ≒ 文字の大きさ × 1.5
const LINE_MONO = 1.25; // Consolas

// 1 文字の幅（文字の大きさに対する比）
// 英数字の幅（文字の大きさに対する割合）。スマホ（Android の Noto Sans CJK）と LibreOffice の表示に合わせて、
// Noto Sans CJK JP の実際の字幅から作った表（U+0020〜U+007E）。iPhone のヒラギノもほぼ同じ幅
const LAT_R = [0.224, 0.323, 0.474, 0.555, 0.555, 0.921, 0.68, 0.278, 0.338, 0.338, 0.467, 0.555, 0.278, 0.347, 0.278, 0.392, 0.555, 0.555, 0.555, 0.555, 0.555, 0.555, 0.555, 0.555, 0.555, 0.555, 0.278, 0.278, 0.555, 0.555, 0.555, 0.474, 0.946, 0.608, 0.657, 0.638, 0.688, 0.589, 0.552, 0.689, 0.728, 0.293, 0.535, 0.646, 0.543, 0.812, 0.723, 0.742, 0.633, 0.742, 0.635, 0.596, 0.599, 0.721, 0.575, 0.878, 0.573, 0.531, 0.603, 0.338, 0.392, 0.338, 0.555, 0.559, 0.606, 0.563, 0.618, 0.51, 0.62, 0.554, 0.325, 0.564, 0.607, 0.275, 0.275, 0.552, 0.284, 0.926, 0.61, 0.606, 0.62, 0.62, 0.388, 0.468, 0.377, 0.607, 0.521, 0.802, 0.498, 0.521, 0.475, 0.338, 0.27, 0.338, 0.555];
const LAT_B = [0.227, 0.37, 0.574, 0.59, 0.59, 0.963, 0.74, 0.325, 0.378, 0.378, 0.507, 0.59, 0.325, 0.37, 0.325, 0.387, 0.59, 0.59, 0.59, 0.59, 0.59, 0.59, 0.59, 0.59, 0.59, 0.59, 0.325, 0.325, 0.59, 0.59, 0.59, 0.514, 1.007, 0.641, 0.681, 0.656, 0.714, 0.615, 0.585, 0.717, 0.757, 0.33, 0.568, 0.686, 0.578, 0.853, 0.749, 0.77, 0.667, 0.77, 0.682, 0.624, 0.625, 0.748, 0.619, 0.915, 0.627, 0.58, 0.613, 0.378, 0.387, 0.378, 0.59, 0.567, 0.626, 0.591, 0.644, 0.527, 0.644, 0.581, 0.372, 0.597, 0.64, 0.304, 0.306, 0.604, 0.315, 0.964, 0.641, 0.626, 0.644, 0.644, 0.436, 0.495, 0.421, 0.637, 0.576, 0.863, 0.562, 0.574, 0.511, 0.378, 0.296, 0.378, 0.59];
function charW(ch, mono, bold) {
  const c = ch.codePointAt(0);
  if (c >= 0x2e80 || (c >= 0x2010 && c <= 0x2027) || (c >= 0x2190 && c <= 0x23ff) || (c >= 0x2460 && c <= 0x27bf) || (c >= 0x3000 && c <= 0x30ff) || (c >= 0xff01 && c <= 0xff60)) {
    if (c >= 0xff61 && c <= 0xff9f) return 0.5; // 半角カナ
    return 1.0;
  }
  if (mono) return 0.55;
  if (c >= 0x20 && c <= 0x7e) return (bold ? LAT_B : LAT_R)[c - 0x20];
  return 0.6;
}

// 1 段落が何行になるか（英単語は途中で折り返さない）
function linesOf(text, widthPt, sizePt, mono, bold) {
  if (widthPt <= 0) return 99;
  const k = 1.0; // 太字の幅は表に入っている
  let lines = 1, cur = 0;
  const tokens = text.match(/[A-Za-z0-9_./:\-@#%=+~$*()\[\]{}"',;!?&<>|\\]+|\s+|./gu) || [];
  for (const t of tokens) {
    let w = 0;
    for (const ch of t) w += charW(ch, mono, bold) * sizePt * k;
    if (/^\s+$/.test(t)) { if (cur + w <= widthPt) cur += w; continue; }
    if (cur + w <= widthPt) { cur += w; continue; }
    if (w <= widthPt && t.length > 1) { lines++; cur = w; continue; }
    // 1 文字ずつ（日本語、または長すぎる単語）
    for (const ch of t) {
      const cw = charW(ch, mono, bold) * sizePt * k;
      if (cur + cw > widthPt) { lines++; cur = cw; } else cur += cw;
    }
  }
  return lines;
}

// paras: [{ text, size, indentPt, gapPt, mono, bold }]、widthIn: 中身の幅（インチ）→ 必要な高さ（インチ）
// 最後の行は文字の見た目の高さ（約 1.15 文字分）だけを数える
function measure(paras, widthIn, lsm = 1.0) {
  let hPt = 0, last = null;
  paras.forEach((p, i) => {
    const n = linesOf(p.text || " ", widthIn * 72 - (p.indentPt || 0), p.size, p.mono, p.bold);
    hPt += n * p.size * (p.mono ? LINE_MONO : LINE) * lsm;
    if (i < paras.length - 1) hPt += p.gapPt || 0;
    last = p;
  });
  if (last) hPt -= Math.max(0, last.size * ((last.mono ? LINE_MONO : LINE) * lsm - 1.15));
  return hPt / 72;
}

module.exports = { measure, linesOf, charW };
