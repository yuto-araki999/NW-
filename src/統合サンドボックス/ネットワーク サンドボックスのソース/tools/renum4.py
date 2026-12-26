# 12/26 番号の振り直し（4 回目）：お題 71〜271 → 72〜272（ACI 入門 ⑥ APIC の REST API を 71 に入れるため）。
# tools/renum.py の変換をそのまま使い、対応表だけ入れかえる。枝番の集合はお題集の「### N-k」の見出しから（3 回目のあとの番号）
import re, sys, os, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import renum as R
MAP4 = {n: n + 1 for n in range(71, 272)}
TK4 = {}
for f in glob.glob('/home/claude/lab/out/renum3/*.md'):
    for m in re.finditer(r'^#{2,4} (?:お題 )?(\d{2,3})-(\d{1,2})\b', open(f, encoding='utf8').read(), re.M):
        a, b = int(m.group(1)), int(m.group(2))
        if a in MAP4: TK4.setdefault(a, set()).add(b)
R.MAP = MAP4; R.TK = TK4; R.PRE = []; R.POST = []
def render_list(s):
    if not all(1 <= int(x) <= 271 for x in re.findall(r'(?<![-\d])\d{1,3}', s)):
        return None
    if '-' in s:
        return re.sub(R.ITEM, lambda m: R.tick(m.group(0)), s)
    ns = []
    for part in s.split('・'):
        if '〜' in part:
            a, b = part.split('〜'); a, b = int(a), int(b)
            if b < a: return None
            ns += [R.m1(x) for x in range(a, b + 1)]
        else:
            ns.append(R.m1(int(part)))
    return R.nums(ns)
R.render_list = render_list
def tr(md): return R.tr_doc(md)
if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    open(dst, 'w', encoding='utf8').write(tr(open(src, encoding='utf8').read()))
