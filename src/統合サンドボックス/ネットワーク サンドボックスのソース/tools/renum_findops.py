# 手順書など：元の md と振り直した md の差から、Docs の find（文字そのまま）で置き換える ops を作る。
# 置き換えを順に当てたときの本文を手元でまねて、毎回ほかと重ならない長さまで前後を広げる。
import re, sys, json, difflib
sys.path.insert(0, '/home/claude/lab/tools')
from renum_intro_lib import units

def ops_for(old_md, new_md):
    uo, un = units(old_md), units(new_md)
    assert len(uo) == len(un), (len(uo), len(un))
    blocks = []      # 手元でまねる本文（ブロックごとの文字）
    pairs = []
    for a, b in zip(uo, un):
        assert a[0] == b[0] and len(a[1]) == len(b[1]), (a, b)
        for s, t in zip(a[1], b[1]):
            blocks.append(s); pairs.append(t)
    ops = []; warn = []
    for i, t in enumerate(pairs):
        s = blocks[i]
        if s == t: continue
        # 1 ブロックのなかの変わった箇所を左から順に
        while blocks[i] != t:
            cur = blocks[i]
            A = re.findall(r'\d+|.', cur, re.S); B = re.findall(r'\d+|.', t, re.S)
            sm = difflib.SequenceMatcher(None, A, B, autojunk=False)
            _, a1, a2, b1, b2 = next(o for o in sm.get_opcodes() if o[0] != 'equal')
            off = lambda T, k: sum(len(x) for x in T[:k])
            L, R = off(A, a1), off(A, a2); j1, j2 = off(B, b1), off(B, b2)
            count = lambda ctx: sum(bb.count(ctx) for bb in blocks)
            l, r = a1, a2
            # 前後 1 トークンずつ広げる（最低でも前後 2 トークン）
            l = max(0, l - 2); r = min(len(A), r + 2)
            while True:
                ctx = ''.join(A[l:r])
                if ctx and count(ctx) == 1: break
                if l == 0 and r == len(A): break
                if l > 0: l -= 1
                if r < len(A): r += 1
            ctx = ''.join(A[l:r])
            newcur = cur[:L] + t[j1:j2] + cur[R:]
            newctx = ''.join(A[l:a1]) + t[j1:j2] + ''.join(A[a2:r])
            whole = (l == 0 and r == len(A))
            if whole and sum(1 for bb in blocks if bb == cur) == 1 and count(ctx) > 1:
                tgt = {"kind": "find", "pattern": "^" + re.sub(r'([\\.^$|?*+()\[\]{}])', r'\\\1', ctx) + "$"}
            elif count(ctx) == 1:
                tgt = {"kind": "find", "text": ctx}
            else:
                warn.append(ctx); tgt = {"kind": "find", "text": ctx}
            if newctx == '':
                warn.append('empty:' + ctx)
            ops.append({"op": "replace", "target": tgt, "with": {"as": "text", "from": {"kind": "inline", "content": newctx}}})
            blocks[i] = newcur
    return ops, warn

if __name__ == '__main__':
    o, n, out = sys.argv[1:4]
    ops, warn = ops_for(open(o, encoding='utf8').read(), open(n, encoding='utf8').read())
    json.dump(ops, open(out, 'w', encoding='utf8'), ensure_ascii=False)
    print(len(ops), 'warn', len(warn), warn[:5])
