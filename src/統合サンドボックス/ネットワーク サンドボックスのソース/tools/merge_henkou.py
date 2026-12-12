#!/usr/bin/env python3
"""解答例の Markdown（docs/answers_*.md）に、変更課題の答え（docs/henkou_*/aNNN.md）を各お題の最後に差し込み、PDF 用の Markdown を作る。
  python3 tools/merge_henkou.py 元.md henkouのフォルダ 出力.md "PDF の題" 195 196 ...
PDF（mkpdf_md）では、インラインコードの中の「</」で python-markdown が本文を切るので、そこだけ書きかえる。"""
import sys, re, os
src, hdir, out, title = sys.argv[1:5]
nos = [int(x) for x in sys.argv[5:]]
s = open(src, encoding="utf8").read()
heads = [(m.start(), int(m.group(1))) for m in re.finditer(r"(?m)^## 解答例 お題 (\d+)", s)]
res, last = [], 0
for i, (pos, n) in enumerate(heads):
    prev = heads[i - 1][1] if i else None
    if prev in nos:
        res.append(s[last:pos]); res.append(open(os.path.join(hdir, "a%d.md" % prev), encoding="utf8").read().rstrip() + "\n\n"); last = pos
res.append(s[last:])
if heads and heads[-1][1] in nos:
    res.append("\n\n" + open(os.path.join(hdir, "a%d.md" % heads[-1][1]), encoding="utf8").read().rstrip() + "\n")
t = "".join(res)
t = re.sub(r"`([^`\n]*)</([^`\n]*)`", lambda m: "`" + m.group(1) + "＜/" + m.group(2) + "`", t)   # PDF 用：「</」を全角の「＜/」に
open(out, "w", encoding="utf8").write("# %s\n\n" % title + t)
print("merged", sum(1 for _, n in heads if n in nos), "->", out)
