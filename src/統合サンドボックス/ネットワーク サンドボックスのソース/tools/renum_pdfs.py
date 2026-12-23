# 解答例・手順書の PDF を新しい番号で作り直す（中身は振り直した Markdown から、名前も新しい範囲に）
import sys, re, os, glob, subprocess
sys.path.insert(0, '/home/claude/lab/tools'); import renum
A = '/home/claude/nw-/artifacts/07_お題系/'
R = '/home/claude/lab/out/renum/'
def expand(s):
    ns = []
    for part in s.split('・'):
        if '〜' in part:
            a, b = part.split('〜'); ns += list(range(int(a), int(b) + 1))
        else: ns.append(int(part))
    return ns
import html as _html
def fix_lists(md):
    out = []; code = False
    for l in md.split('\n'):
        if l.lstrip().startswith('```'):
            code = not code; out.append(l); continue
        if code:
            out.append(l); continue
        # インラインのコードに < があると HTML のタグに読まれるので、<code> にしておく
        l = re.sub(r'`([^`]*<[^`]*)`', lambda mm: '<code>' + _html.escape(mm.group(1), quote=False) + '</code>', l)
        m = re.match(r'^( +)([-*] |\d+\. )', l)
        if m:
            n = len(m.group(1)); n2 = 4 * ((n + 1) // 2) if n < 4 else (8 if n < 8 else n)
            l = ' ' * n2 + l[n:]
        out.append(l)
    return '\n'.join(out)
ans = open(R + 'md/99_解答例（全お題）.md', encoding='utf8').read()
def split_secs(md):
    secs = []; cur = []; code = False
    for l in md.split('\n'):
        if l.lstrip().startswith('```'): code = not code
        if not code and l.startswith('## ') and cur:
            secs.append('\n'.join(cur) + '\n'); cur = []
        cur.append(l)
    secs.append('\n'.join(cur) + '\n')
    return secs
secs = split_secs(ans)
def sec_nums(h):
    m = re.match(r'## お題 ([\d〜・]+)', h)
    return expand(m.group(1)) if m else None
jobs = []
for f in sorted(glob.glob(A + 'お題集と解答/解答例（*.pdf')):
    b = os.path.basename(f)
    m = re.match(r'解答例（(.*)：お題 ([\d〜・]+)）\.pdf$', b)
    old = expand(m.group(2)); new = sorted(renum.MAP[x] for x in old)
    rng = renum.nums(new); title = '解答例（%s：お題 %s）' % (m.group(1), rng)
    body = [s for s in secs if (lambda ns: ns is not None and set(ns) <= set(new))(sec_nums(s))]
    got = sorted(set(x for s in body for x in sec_nums(s)))
    assert got == new, (b, got, new)
    md = '# ' + title + '\n\n' + ''.join(body)
    p = R + 'pdf/解答/' + title + '.md'; open(p, 'w', encoding='utf8').write(fix_lists(md))
    jobs.append((p, R + 'pdf/解答/' + title + '.pdf', title, b))
TEJ = {'手順書（AWS 編：お題 139〜149）.pdf': '03_AWS編（お題138〜148）.md', '手順書（Azure 編：お題 203〜207）.pdf': '09_Azure編（お題202〜206）.md',
       '手順書（BIG-IP と Palo Alto 編：お題 187〜191）.pdf': '07_BIG-IPとPaloAlto編（お題186〜190）.md', '手順書（JP1 編：お題 161〜169）.pdf': '05_JP1編（お題160〜168）.md',
       '手順書（サーバー編 3：お題 121〜129）.pdf': '14_サーバー編3（共有・AD・運用・パッチ・IIS・クラスター・メール・HA・Java）.md',
       '手順書（ネットワークの自動化編：お題 195〜199）.pdf': '08_ネットワークの自動化編（お題194〜198）.md', '手順書（無線 LAN 編：お題 179〜183）.pdf': '06_無線LAN編（お題178〜182）.md'}
for b, src in TEJ.items():
    m = re.match(r'手順書（(.*)：お題 ([\d〜・]+)）\.pdf$', b)
    new = sorted(renum.MAP[x] for x in expand(m.group(2))); title = '手順書（%s：お題 %s）' % (m.group(1), renum.nums(new))
    md = open('/home/claude/nw-/docs/お題/手順書/' + src, encoding='utf8').read()
    p = R + 'pdf/手順書/' + title + '.md'; open(p, 'w', encoding='utf8').write(fix_lists(md))
    jobs.append((p, R + 'pdf/手順書/' + title + '.pdf', title, b))
for p, o, t, b in jobs:
    r = subprocess.run(['python3', '/home/claude/lab/mkpdf_md.py', p, o, t], capture_output=True, text=True, timeout=300)
    print(b, '→', os.path.basename(o), r.returncode, (r.stdout + r.stderr).strip()[-80:])
