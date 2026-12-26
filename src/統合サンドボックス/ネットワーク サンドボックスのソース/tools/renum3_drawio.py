# 構成図（drawio）のファイル名と中の「お題 N」を 3 回目の振り直し（66〜265 → +6）に合わせる
import re, os, glob
A = '/home/claude/nw-/artifacts/07_お題系/構成図/'
O = '/home/claude/lab/out/v37/drawio/'; os.makedirs(O, exist_ok=True)
sh = lambda n: n + 6 if 66 <= n <= 265 else n
for f in sorted(glob.glob(A + '*.drawio')):
    b = os.path.basename(f)
    nb = re.sub(r'^お題(\d+)_', lambda m: 'お題%d_' % sh(int(m.group(1))), b)
    s = open(f, encoding='utf8').read()
    t, k = re.subn(r'お題 (\d{2,3})(?!\d)', lambda m: 'お題 %d' % sh(int(m.group(1))), s)
    open(O + nb, 'w', encoding='utf8').write(t)
    print(b, '→', nb, k)
