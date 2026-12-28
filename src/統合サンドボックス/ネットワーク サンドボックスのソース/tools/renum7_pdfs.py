# 7 回目の振り直し（総合演習 279 → 289）と、新しいお題 279〜288 の解答例 PDF をつくる
import sys, re, os, subprocess
src = open('/home/claude/lab/tools/renum_pdfs.py', encoding='utf8').read()
cut = src.index('ans = open(')
ns = {}; exec(src[:cut], ns)
expand, fix_lists = ns['expand'], ns['fix_lists']
O = '/home/claude/lab/out/v43/pdf_kaitou/'; os.makedirs(O, exist_ok=True)
D = '/home/claude/nw-/docs/お題/お題集/'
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
jobs = [("99_解答例（全お題）.md", "解答例（運用で起きること：お題 279〜284）", [279, 280, 281, 282, 283, 284]),
        ("99-2_解答例（お題285〜）.md", "解答例（構成をコードにする：お題 285〜288）", [285, 286, 287, 288]),
        ("99_解答例（全お題）.md", "解答例（総合演習：お題 289）", [289])]
for f, title, want in jobs:
    secs = split_secs(open(D + f, encoding='utf8').read())
    body = [s for s in secs if (lambda q: q is not None and set(q) <= set(want))(sec_nums(s))]
    got = sorted(set(x for s in body for x in sec_nums(s))); assert got == want, (title, got)
    p = O + title + '.md'; open(p, 'w', encoding='utf8').write(fix_lists('# ' + title + '\n\n' + ''.join(body)))
    r = subprocess.run(['python3', '/home/claude/lab/mkpdf_md.py', p, O + title + '.pdf', title], capture_output=True, text=True, timeout=600)
    print(title, r.returncode, (r.stdout + r.stderr).strip()[-80:], flush=True)
