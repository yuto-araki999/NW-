# 3 回目の振り直し（66〜265 → 72〜271）の解答例 PDF と、ACI 入門（66〜71）の解答例 PDF をつくる
import sys, re, os, glob, subprocess
sys.path.insert(0, '/home/claude/lab/tools')
import renum3; import renum
src = open('/home/claude/lab/tools/renum_pdfs.py', encoding='utf8').read()
cut = src.index('ans = open(')
ns = {}; exec(src[:cut], ns)
expand, fix_lists = ns['expand'], ns['fix_lists']
A = '/home/claude/nw-/artifacts/07_お題系/'
O = '/home/claude/lab/out/v37/pdf_kaitou/'; os.makedirs(O, exist_ok=True)
ans = open('/home/claude/lab/out/renum3/99_解答例（全お題）.md', encoding='utf8').read()
def split_secs(md):
    secs = []; cur = []; code = False
    for l in md.split('\n'):
        if l.lstrip().startswith('```'): code = not code
        if not code and l.startswith('## ') and cur:
            secs.append('\n'.join(cur) + '\n'); cur = []
        cur.append(l)
    secs.append('\n'.join(cur) + '\n')
    return secs
def sec_nums(h):
    m = re.match(r'## お題 ([\d〜・]+)', h)
    return expand(m.group(1)) if m else None
secs = split_secs(ans)
jobs = []
for f in sorted(glob.glob(A + 'お題集と解答/解答例（*.pdf')):
    b = os.path.basename(f)
    m = re.match(r'解答例（(.*)：お題 ([\d〜・]+)）\.pdf$', b)
    old = expand(m.group(2))
    assert all(x in renum3.MAP3 for x in old), b
    new = sorted(renum3.MAP3[x] for x in old)
    title = '解答例（%s：お題 %s）' % (m.group(1), renum.nums(new))
    body = [s for s in secs if (lambda q: q is not None and set(q) <= set(new))(sec_nums(s))]
    got = sorted(set(x for s in body for x in sec_nums(s)))
    assert got == new, (b, got, new)
    p = O + title + '.md'; open(p, 'w', encoding='utf8').write(fix_lists('# ' + title + '\n\n' + ''.join(body)))
    jobs.append((p, O + title + '.pdf', title, b))
title = '解答例（ACI 入門：お題 66〜71）'
body = [s for s in secs if (lambda q: q is not None and set(q) <= set(range(66, 72)))(sec_nums(s))]
got = sorted(set(x for s in body for x in sec_nums(s))); assert got == list(range(66, 72)), got
p = O + title + '.md'; open(p, 'w', encoding='utf8').write(fix_lists('# ' + title + '\n\n' + ''.join(body)))
jobs.append((p, O + title + '.pdf', title, '(new)'))
only = sys.argv[1:] 
for p, o, t, b in jobs:
    if only and not any(k in t for k in only): continue
    r = subprocess.run(['python3', '/home/claude/lab/mkpdf_md.py', p, o, t], capture_output=True, text=True, timeout=300)
    print(b, '→', os.path.basename(o), r.returncode, (r.stdout + r.stderr).strip()[-60:], flush=True)
