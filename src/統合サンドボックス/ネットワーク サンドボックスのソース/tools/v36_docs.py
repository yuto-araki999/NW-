# V36：リポジトリの文書を新しい番号（225〜255 → 235〜265）とファーム更新の 5 タブに合わせる
import os, re, shutil, subprocess, glob
N = '/home/claude/nw-/'; R2 = '/home/claude/lab/out/renum2/'; T = '/home/claude/lab/docs_fw/tab/'
OD = N + 'docs/お題/お題集/'
for f in sorted(glob.glob(R2 + '*.md')):
    b = os.path.basename(f)
    if re.match(r'^(00|10|10-2|2[1-9]|3[0-5])_', b):
        assert os.path.exists(OD + b), b
        shutil.copy(f, OD + b)
# 解答例：お題 235 の前に 225〜234
ans = open(R2 + '99_解答例（全お題）.md', encoding='utf8').read()
k = open(T + 'kaitou_all.md', encoding='utf8').read().rstrip('\n') + '\n\n'
i = ans.index('\n## お題 235 ') + 1
open(OD + '99_解答例（全お題）.md', 'w', encoding='utf8').write(ans[:i] + k + ans[i:])
for n, (key, name) in enumerate([('aci', 'ACI のファームウェア更新'), ('swim', 'Catalyst Center の SWIM'), ('sdwfw', 'Catalyst SD-WAN のソフトウェア更新'),
                                 ('mkfw', 'Meraki のファームウェア更新'), ('nxfw', 'Nexus の NX-OS の更新')], 1):
    shutil.copy(T + key + '.md', OD + '20-%d_%s.md' % (n, name))
shutil.copy(R2 + 'guide.md', N + 'docs/お題/機器ガイドとコマンド集.md')
old16 = N + 'docs/お題/手順書/16_総合演習（お題255）.md'; new16 = N + 'docs/お題/手順書/16_総合演習（お題265）.md'
if os.path.exists(old16): subprocess.run(['git', '-C', N, 'mv', old16, new16], check=True)
shutil.copy(R2 + 'tej16.md', new16)
# 成果物と正本の一覧
p = N + '成果物と正本の一覧.md'; s = open(p, encoding='utf8').read()
s = s.replace('（お題 1〜255）', '（お題 1〜265）'); open(p, 'w', encoding='utf8').write(s)
print('ok')
