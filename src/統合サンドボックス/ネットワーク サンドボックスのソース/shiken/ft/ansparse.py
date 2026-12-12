"""解答例タブの Markdown（out/answers_all.md）から、お題 N の「ラベル：」＋コードブロックを順に取り出す"""
import re
def blocks(no, path='/home/claude/lab/out/answers_all.md'):
    L = open(path, encoding='utf8').read().split('\n')
    s = next(i for i, l in enumerate(L) if l.startswith('## お題 %d の解答例' % no))
    e = next(i for i in range(s + 1, len(L)) if L[i].startswith('## '))
    out = []; lab = None; i = s + 1
    while i < e:
        l = L[i]
        if l.startswith('```'):
            j = i + 1
            while not L[j].startswith('```'): j += 1
            out.append((lab, L[i + 1:j])); i = j + 1; continue
        if l.strip(): lab = l.strip()
        i += 1
    return out
if __name__ == '__main__':
    import sys
    for lab, b in blocks(int(sys.argv[1])): print('##', lab, '|', len(b), '|', b[0][:60] if b else '')
