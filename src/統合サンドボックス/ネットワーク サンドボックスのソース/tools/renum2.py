# 12/26 番号の振り直し（2 回目）：お題 225〜255 → 235〜265（ファームウェア更新のお題 225〜234 を 223・224 の続きに入れるため）。
# tools/renum.py の変換（お題 N・構築 N・障害対応 N・枝番 N-k・お題の一覧の表）をそのまま使い、対応表だけ入れかえる。
import re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import renum as R
MAP2 = {n: n + 10 for n in range(225, 256)}
# 障害対応の枝番があるお題（振り直す前の番号）
TK2 = {226: set(range(1, 6)), 228: set(range(1, 6)), 230: set(range(1, 6)), 232: set(range(1, 6)), 234: set(range(1, 6)), 236: set(range(1, 6)),
       238: set(range(1, 6)), 240: set(range(1, 6)), 242: set(range(1, 6)), 244: set(range(1, 6)), 246: set(range(1, 6)), 248: set(range(1, 6)),
       250: set(range(1, 6)), 252: set(range(1, 6)), 254: set(range(1, 6))}
R.MAP = MAP2; R.TK = TK2; R.PRE = []; R.POST = []
_rl = R.render_list
def render_list(s):
    if not all(1 <= int(x) <= 255 for x in re.findall(r'(?<![-\d])\d{1,3}', s)):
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
