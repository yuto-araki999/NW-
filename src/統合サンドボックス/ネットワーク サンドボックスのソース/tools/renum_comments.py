"""コードのコメントに残っている前の番号（12/24 の振り直しの前）を新しい番号にする（12/24 夕方）。
   振り直しのコミット（06671b7）の時点で、そのファイルにすでにあったコメントだけを直す（それより後に書いたコメントは新しい番号なので触らない）。
   JS（add_*.js・base_v38.html の <script> の中）は /* */ と // 、Python は # と docstring。文字列・コードは触らない。
   使い方：python3 tools/renum_comments.py [--write]"""
import sys, os, re, subprocess, io, tokenize, ast
HERE = os.path.dirname(os.path.abspath(__file__)); LAB = os.path.join(HERE, '..')
sys.path.insert(0, HERE); import renum
REPO = '/home/claude/nw-'; RP = 'src/統合サンドボックス/ネットワーク サンドボックスのソース/'; COMMIT = '06671b7'
SKIP = {'add_renum.js'}  # 前と新しい番号の両方を書いている
PAT = re.compile(r'(お題[ （]|構築 |障害対応 |設計の比較 )\d')

def js_comments(s):
    """(start, end) の並び。文字列・テンプレート文字列・正規表現（簡単な判定）を飛ばす"""
    out = []; i = 0; L = len(s); prev = ''
    while i < L:
        c = s[i]
        if c in '"\'`':
            q = c; i += 1
            while i < L and s[i] != q:
                if s[i] == '\\': i += 1
                elif q != '`' and s[i] == '\n': break
                i += 1
            i += 1; prev = 'v'; continue
        if s.startswith('/*', i):
            j = s.find('*/', i + 2); j = L if j < 0 else j + 2; out.append((i, j)); i = j; continue
        if s.startswith('//', i):
            j = s.find('\n', i); j = L if j < 0 else j; out.append((i, j)); i = j; continue
        if c == '/' and prev in ('', 'op'):   # 正規表現の literal
            j = i + 1; cls = False
            while j < L and s[j] != '\n':
                if s[j] == '\\': j += 2; continue
                if s[j] == '[': cls = True
                elif s[j] == ']': cls = False
                elif s[j] == '/' and not cls: break
                j += 1
            i = j + 1; prev = 'v'; continue
        if c.isspace(): i += 1; continue
        prev = 'v' if (c.isalnum() or c in '_$)]}') else 'op'
        i += 1
    return out

def html_script_comments(s):
    out = []
    for m in re.finditer(r'<script\b[^>]*>(.*?)</script>', s, flags=re.S):
        b = m.start(1)
        out += [(b + a, b + e) for a, e in js_comments(m.group(1))]
    for m in re.finditer(r'<style\b[^>]*>(.*?)</style>', s, flags=re.S):
        b = m.start(1)
        out += [(b + x.start(), b + x.end()) for x in re.finditer(r'/\*.*?\*/', m.group(1), flags=re.S)]
    return out

def py_comments(s):
    out = []
    lines = s.split('\n'); starts = [0]
    for l in lines: starts.append(starts[-1] + len(l) + 1)
    pos = lambda rc: starts[rc[0] - 1] + rc[1]
    try:
        for t in tokenize.generate_tokens(io.StringIO(s).readline):
            if t.type == tokenize.COMMENT: out.append((pos(t.start), pos(t.end)))
        tree = ast.parse(s)
        for n in [tree] + [x for x in ast.walk(tree) if isinstance(x, (ast.FunctionDef, ast.ClassDef, ast.AsyncFunctionDef))]:
            b = n.body[0] if getattr(n, 'body', None) else None
            if isinstance(b, ast.Expr) and isinstance(getattr(b, 'value', None), ast.Constant) and isinstance(b.value.value, str):
                out.append((pos((b.lineno, b.col_offset)), pos((b.end_lineno, b.end_col_offset))))
    except Exception as e:
        print('  py parse fail', e)
    return out

SHORT = re.compile(r'(お題 |障害対応 )(\d{1,3})-(\d{1,2})〜(\d{1,2})(?![\d\-])')
BARE = {'add_mig_tpl.js', 'add_xe_tpl.js', 'add_rev_tpl.js', 'add_ir_tpl.js'}   # 1 行目に「   221 題名」と番号だけを並べたコメント

def tr(t, rel):
    """tr_text に、「N-1〜5」（枝番の範囲の略）と、行頭の番号だけの並びを足したもの"""
    keep = []
    def prot(m):
        keep.append(m.group(1) + renum.tick(m.group(2) + '-' + m.group(3)) + '〜' + m.group(4)); return '\x00%d\x00' % (len(keep) - 1)
    t = SHORT.sub(prot, t)
    # 試験の使い方の行（python3 t_xx.py [230 231-1 …]）の引数は、試験の中の前の番号のキーなので触らない
    t = re.sub(r'python3 [\w/.-]+\.py(?: \[[^\]\n]*\]| [^\s（。、]+)*', lambda m: (keep.append(m.group(0)), '\x00%d\x00' % (len(keep) - 1))[1], t)
    if os.path.basename(rel) in BARE:
        t = re.sub(r'(?m)^(\s+)(\d{3})( \S)', lambda m: m.group(1) + str(renum.m1(int(m.group(2)))) + m.group(3), t)
    t = renum.tr_text(t, code=False)
    return re.sub('\x00(\\d+)\x00', lambda m: keep[int(m.group(1))], t)

def comments(path, s):
    if path.endswith('.js'): return js_comments(s)
    if path.endswith('.html'): return html_script_comments(s)
    if path.endswith('.py'): return py_comments(s)
    return []

def old_version(rel):
    r = subprocess.run(['git', '-C', REPO, 'show', COMMIT + ':' + RP + rel], capture_output=True)
    return r.stdout.decode('utf8') if r.returncode == 0 else None

write = '--write' in sys.argv
files = [l.strip() for l in open('/tmp/files_at_renum.txt') if l.strip().endswith(('.js', '.py', '.html'))]
tot = 0; changed = []
for rel in files:
    if os.path.basename(rel) in SKIP or rel.startswith(('tools/renum', 'out/')): continue
    p = os.path.join(LAB, rel)
    if not os.path.exists(p): continue
    cur = open(p, encoding='utf8').read(); old = old_version(rel)
    if old is None: continue
    oldc = set(old[a:b] for a, b in comments(rel, old) if PAT.search(old[a:b]))
    if not oldc: continue
    segs = [(a, b) for a, b in comments(rel, cur) if cur[a:b] in oldc]
    if not segs: continue
    out = []; last = 0; n = 0
    for a, b in sorted(segs):
        t = cur[a:b]; u = tr(t, rel)
        out.append(cur[last:a]); out.append(u); last = b
        if u != t: n += 1
    out.append(cur[last:]); new = ''.join(out)
    if n and '--show' in sys.argv:
        for a, b in sorted(segs):
            t = cur[a:b]; u = tr(t, rel)
            for lt, lu in zip(t.split('\n'), u.split('\n')):
                if lt != lu: print(rel, '|', lt.strip()[:100], '=>', lu.strip()[:100])
    if n:
        tot += n; changed.append((rel, n))
        if write: open(p, 'w', encoding='utf8').write(new)
print('comments changed', tot, 'files', len(changed))
for r, n in changed: print(' ', n, r)
