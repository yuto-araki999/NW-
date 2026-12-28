# 8 回目の振り直し（分野ごとの順）の解答例 PDF をつくる。名前の「：お題 …」も新しい番号に
import sys, re, os, glob, subprocess, json
sys.path.insert(0, '/home/claude/lab/tools')
import renum
src = open('/home/claude/lab/tools/renum_pdfs.py', encoding='utf8').read()
cut = src.index('ans = open(')
ns = {}; exec(src[:cut], ns)
expand, fix_lists = ns['expand'], ns['fix_lists']
MAP = {int(k): v for k, v in json.load(open('/home/claude/lab/out/renum8/map.json'))['map'].items()}
A = '/home/claude/nw-/artifacts/07_お題系/お題集と解答/'
O = '/home/claude/lab/out/renum8/pdf_kaitou/'; os.makedirs(O, exist_ok=True)
R8 = '/home/claude/lab/out/renum8/ans/'
ans = open(R8 + '99_解答例.md', encoding='utf8').read() + '\n' + open(R8 + '99-2_解答例2.md', encoding='utf8').read()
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
jobs = []; plan = []
for f in sorted(glob.glob(A + '解答例（*.pdf')):
    b = os.path.basename(f)
    m = re.match(r'解答例（(.*)：お題 ([\d〜・]+)）\.pdf$', b)
    old = expand(m.group(2))
    new = sorted(MAP.get(x, x) for x in old)
    title = '解答例（%s：お題 %s）' % (m.group(1), renum.nums(new))
    body = [s for s in secs if (lambda q: q is not None and set(q) <= set(new))(sec_nums(s))]
    got = sorted(set(x for s in body for x in sec_nums(s)))
    assert got == new, (b, got, new)
    # 新しい番号の順に並べる
    body.sort(key=lambda s: min(sec_nums(s)))
    p = O + title + '.md'; open(p, 'w', encoding='utf8').write(fix_lists('# ' + title + '\n\n' + ''.join(body)))
    jobs.append((p, O + title + '.pdf', title, b)); plan.append((b, title + '.pdf'))
json.dump(plan, open(O + 'plan.json', 'w'), ensure_ascii=False, indent=0)
if '--plan' in sys.argv:
    for b, t in plan: print(b, '→', t)
    sys.exit()
only = [a for a in sys.argv[1:] if not a.startswith('--')]
for p, o, t, b in jobs:
    if only and not any(k in t for k in only): continue
    if os.path.exists(o) and '--force' not in sys.argv: continue
    r = subprocess.run(['python3', '/home/claude/lab/mkpdf_md.py', p, o, t], capture_output=True, text=True, timeout=600)
    print(b, '→', os.path.basename(o), r.returncode, (r.stdout + r.stderr).strip()[-60:], flush=True)
