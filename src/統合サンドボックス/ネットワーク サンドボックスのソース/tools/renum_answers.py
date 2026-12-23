# 解答例タブ（99_解答例（全お題）.md）を新しい番号の順に並べ替え、見出しを「## お題 N 題名」にそろえる。
# 使い方: python3 renum_answers.py 元の.md 出力.md   （出力は振り直す前の番号のまま。あとで renum.tr_doc を通す）
import re, sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import renum

T = {int(k): v for k, v in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'out', 'renum', 'titles.json'), encoding='utf8')).items()}
src, dst = sys.argv[1], sys.argv[2]
L = open(src, encoding='utf8').read().split('\n')
code = False; hs = []
for i, l in enumerate(L):
    if l.startswith('```'):
        code = not code
    if not code and l.startswith('## '):
        hs.append(i)
head = L[:hs[0]]
secs = []   # (並べる鍵, 行のリスト)
hs.append(len(L))
for a, b in zip(hs, hs[1:]):
    h = L[a]; body = L[a + 1:b]
    m = re.match(r'## (?:解答例 )?お題 (\d+)〜(\d+) (.*)$', h)
    if m:
        lo, hi, rest = int(m.group(1)), int(m.group(2)), m.group(3)
        news = sorted(renum.MAP[n] for n in range(lo, hi + 1))
        if news == list(range(news[0], news[-1] + 1)):
            secs.append((news[0], ['## お題 %d〜%d %s' % (lo, hi, rest)] + body))
            continue
        # 新しい番号で続かないまとまり（114〜120）は、続く番号ごとに分ける。表の頭の 2 行は両方に付ける
        assert all((not x.strip()) or x.startswith('|') for x in body), h
        tbl = [x for x in body if x.startswith('|')]
        hdr, rows = tbl[:2], tbl[2:]
        groups = {}
        for r in rows:
            n = int(re.match(r'\| (\d+)-\d+ \|', r).group(1))
            groups.setdefault(n, []).append(r)
        runs = []
        for n in sorted(groups, key=lambda n: renum.MAP[n]):
            if runs and renum.MAP[n] == renum.MAP[runs[-1][-1]] + 1:
                runs[-1].append(n)
            else:
                runs.append([n])
        for run in runs:
            rr = [r for n in run for r in groups[n]]
            if len(run) == 1:
                hh = '## お題 %d %s' % (run[0], T[run[0]])
            else:
                hh = '## お題 %d〜%d 障害対応（%s）' % (run[0], run[-1], '仮想化・コンテナ・自動化編' if run[0] == 115 else rest)
            secs.append((renum.MAP[run[0]], [hh, ''] + hdr + rr + ['']))
        continue
    m = re.match(r'## (?:解答例 )?お題 (\d+)(?: の解答例(?:（障害対応）)?| .*)$', h)
    assert m, h
    n = int(m.group(1))
    secs.append((renum.MAP[n], ['## お題 %d %s' % (n, T[n])] + body))
secs.sort(key=lambda x: x[0])
keys = [k for k, _ in secs]
assert keys == sorted(set(keys)), 'dup'
out = head + [l for _, s in secs for l in s]
open(dst, 'w', encoding='utf8').write('\n'.join(out))
print(len(secs), 'sections')
