# 解答例の 2 つのタブ（振り直した md）を新しい番号の順に並べ直し、2 つに分ける。
import re, json, sys
O = '/home/claude/lab/out/renum8/'
def secs(p):
    L = open(p, encoding='utf8').read().split('\n'); code = False; hs = []
    for i, l in enumerate(L):
        if l.startswith('```'): code = not code
        if not code and l.startswith('## '): hs.append(i)
    hs.append(len(L))
    return L[:hs[0]], [L[a:b] for a, b in zip(hs, hs[1:])]
h1, s1 = secs(O + 'md/oda/99_解答例（全お題）.md')
h2, s2 = secs(O + 'md/oda/99-2_解答例（お題285〜）.md')
S = []
for s in s1 + s2:
    m = re.match(r'## お題 (\d+)(?:〜(\d+))? (.*)$', s[0])
    a = int(m.group(1)); b = int(m.group(2) or a)
    if '構成をコードにする（自動化トラック）' in s[0] and m.group(2) and len(s) < 12 and 'タブ' in '\n'.join(s):
        continue   # 解答例 2 への案内（いらなくなる）
    while s and not s[-1].strip(): s = s[:-1]
    S.append((a, b, s))
S.sort(key=lambda x: x[0])
cov = []
for a, b, s in S: cov += list(range(a, b + 1))
assert cov == list(range(1, 290)), [x for x in range(1, 290) if x not in cov][:10]
CUT = int(sys.argv[1]) if len(sys.argv) > 1 else 0
def size(lo, hi): return sum(len('\n'.join(s).encode()) for a, b, s in S if lo <= a <= hi)
if not CUT:
    tot = size(1, 289); acc = 0
    for a, b, s in S:
        acc += len('\n'.join(s).encode()); print(a, b, acc // 1024, 'KB', round(acc / tot, 2))
    sys.exit()
INTRO = ('この設定で、本文の確認項目・セキュリティ試験・障害試験がすべて通ることをサンドボックスで確かめています。'
         '書き方は一例なので、同じ動きになれば違う書き方でも正解です。')
t1 = ['# 解答例（お題 1〜%d）' % CUT, '', INTRO, '', 'お題 %d からの解答例は「解答例 2（お題 %d〜289）」タブにあります。' % (CUT + 1, CUT + 1), '']
t2 = ['# 解答例 2（お題 %d〜289）' % (CUT + 1), '', INTRO, '', 'お題 1〜%d の解答例は「解答例（お題 1〜%d）」タブにあります。' % (CUT, CUT), '']
for a, b, s in S:
    (t1 if a <= CUT else t2).extend(s + [''])
open(O + 'ans/99_解答例.md', 'w', encoding='utf8').write('\n'.join(t1))
open(O + 'ans/99-2_解答例2.md', 'w', encoding='utf8').write('\n'.join(t2))
print(len('\n'.join(t1).encode()) // 1024, len('\n'.join(t2).encode()) // 1024, 'KB')
