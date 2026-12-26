# 4 回目の振り直し（71〜271 → 72〜272）の Docs 用 ops。renum3_ops の写しで、Docs の find が大文字と小文字を区別しないのに合わせて数える。renum_findops の改良版：
#  - ブロックを後ろから処理する（+6 ずらすと、前から変えたときに「まだ変えていない同じ番号」と重なるため）
#  - 1 ブロックの中の変更は、近ければ 1 つの op にまとめる（op の数を減らす）
#  - ほかと重なるときは nth（何番目か）を付ける。数えるときはコードブロックの行も入れる（Docs の find はコードの中も数える）
#  - 図の埋め込み（[embedded content: …]）の行は Docs の本文にない（キャプションは属性）ので外す
import re, sys, json, difflib
sys.path.insert(0, '/home/claude/lab/tools')
from renum_intro_lib import plain

def blocks_of(md):
    """(本文のブロック, 変えてよいか) を文書の順に"""
    out = []; code = False
    for l in md.split('\n'):
        if l.startswith('```'):
            code = not code; continue
        if code:
            if l.strip(): out.append((l, False))
            continue
        if not l.strip(): continue
        if l.startswith('&#91;embedded content') or l.startswith('\\[embedded content') or l.startswith('[embedded content'):
            out.append((None, False)); continue
        if l.startswith('|'):
            if re.match(r'^\|[\s:|-]+\|$', l): continue
            for c in [c.strip() for c in re.split(r'(?<!\\)\|', l.strip())[1:-1]]:
                out.append((plain(c), True))
        else:
            out.append((plain(l), True))
    return out

TOK = re.compile(r'\d+|.', re.S)

def ops_for(old_md, new_md, merge_gap=40):
    bo, bn = blocks_of(old_md), blocks_of(new_md)
    assert len(bo) == len(bn), (len(bo), len(bn))
    cur = [b[0] for b in bo]
    ops = []; info = {'nth': 0, 'embed_changes': []}
    def count(ctx):
        return sum(c.lower().count(ctx.lower()) for c in cur if c is not None)
    def nth_of(ctx, i, start):
        n = sum(cur[k].lower().count(ctx.lower()) for k in range(i) if cur[k] is not None)
        return n + cur[i][:start].lower().count(ctx.lower()) + 1
    for i in range(len(bo) - 1, -1, -1):
        (s, ok), (t, _) = bo[i], bn[i]
        if s is None:
            continue
        if s == t: continue
        if not ok:
            raise SystemExit('code changed: %r -> %r' % (s, t))
        while cur[i] != t:
            c = cur[i]
            A = TOK.findall(c); B = TOK.findall(t)
            sm = difflib.SequenceMatcher(None, A, B, autojunk=False)
            dif = [o for o in sm.get_opcodes() if o[0] != 'equal']
            off = lambda T, k: sum(len(x) for x in T[:k])
            # まとめられるところまで（変更どうしの間が merge_gap 文字以内）
            g = [dif[0]]
            for o in dif[1:]:
                if off(A, o[1]) - off(A, g[-1][2]) <= merge_gap: g.append(o)
                else: break
            a1, a2, b1, b2 = g[0][1], g[-1][2], g[0][3], g[-1][4]
            L, R = off(A, a1), off(A, a2); j1, j2 = off(B, b1), off(B, b2)
            l = max(0, a1 - 2); r = min(len(A), a2 + 2)
            while True:
                ctx = ''.join(A[l:r])
                if ctx and count(ctx) == 1: break
                if l == 0 and r == len(A): break
                if l > 0: l -= 1
                if r < len(A): r += 1
            ctx = ''.join(A[l:r])
            newc = c[:L] + t[j1:j2] + c[R:]
            newctx = ''.join(A[l:a1]) + t[j1:j2] + ''.join(A[a2:r])
            tgt = {"kind": "find", "text": ctx}
            if count(ctx) > 1:
                tgt["nth"] = nth_of(ctx, i, off(A, l)); info['nth'] += 1
            if newctx == '':
                raise SystemExit('empty replacement for %r' % ctx)
            ops.append({"op": "replace", "target": tgt, "with": {"as": "text", "from": {"kind": "inline", "content": newctx}}})
            cur[i] = newc
    # 埋め込みの行で変わるもの（キャプションは別に直す）
    lo = [l for l in old_md.split('\n') if 'embedded content' in l]; ln = [l for l in new_md.split('\n') if 'embedded content' in l]
    info['embed_changes'] = [(a, b) for a, b in zip(lo, ln) if a != b]
    return ops, info

if __name__ == '__main__':
    o, n, out = sys.argv[1:4]
    ops, info = ops_for(open(o, encoding='utf8').read(), open(n, encoding='utf8').read())
    json.dump(ops, open(out, 'w', encoding='utf8'), ensure_ascii=False)
    print(len(ops), info['nth'], len(info['embed_changes']))
