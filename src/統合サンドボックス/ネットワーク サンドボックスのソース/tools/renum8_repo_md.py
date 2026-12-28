# 8 回目の振り直し：リポジトリの Markdown（お題集・解答例・手順書・機器ガイド・PT）と 対応表.json
import json, os, re, subprocess, shutil, sys
sys.path.insert(0, '/home/claude/lab/tools')
import renum
G = '/home/claude/nw-/'
L = '/home/claude/lab/out/renum8/'
M = json.load(open(L + 'map.json'))
MAP = {int(k): v for k, v in M['map'].items()}
src = open('/home/claude/lab/tools/renum_pdfs.py', encoding='utf8').read()
ns = {}; exec(src[:src.index('ans = open(')], ns); expand = ns['expand']
def git(*a): subprocess.run(['git', '-C', G] + list(a), check=True)
def put(rel, text_from):
    shutil.copyfile(text_from, G + rel)
ODA = 'docs/お題/お題集/'; TEJ = 'docs/お題/手順書/'
moves = []   # (old_rel, new_rel, content_src)
for t in M['tabs']:
    moves.append((t['md_old'], t['md_new'], L + 'md/oda/' + os.path.basename(t['md_old'])))
moves.append((ODA + '10-2_総合演習手順書.md', ODA + '45-2_総合演習手順書.md', L + 'md/oda/10-2_総合演習手順書.md'))
for f in ('00_はじめに.md', '00-1_テーマ別の道順.md'):
    moves.append((ODA + f, ODA + f, L + 'md/oda/' + f))
# 手順書：Docs のタブの順（b01〜b16）に番号を付けなおす
TEJ_ORDER = [  # (tab, 前のファイル名)
    ('fb30130b-4159', '00_はじめに.md'),
    ('2893a22e-cb10', '07_BIG-IPとPaloAlto編（お題193〜197）.md'),
    ('25cb09d0-c488', '06_無線LAN編（お題185〜189）.md'),
    ('e652765b-37cc', '01_ACI.md'),
    ('10be314b-23b2', '10_SD-WAN.md'),
    ('c28312a9-a7c4', '11_SD-Access・ISE.md'),
    ('654e18b1-6322', '12_Linux.md'),
    ('793e888a-626b', '15_Windows.md'),
    ('2d2d9848-54fa', '13_サーバー編2（Ubuntu・仮想化・コンテナ・自動化）.md'),
    ('e1d413f0-77fb', '14_サーバー編3（共有・AD・運用・パッチ・IIS・クラスター・メール・HA・Java）.md'),
    ('e4c24c1c-4ea9', '02_AWS.md'),
    ('bfa78064-8a02', '03_AWS編（お題145〜155）.md'),
    ('50c8d664-d977', '09_Azure編（お題209〜213）.md'),
    ('37d800e9-e786', '04_監視（JP1・NetFlow）.md'),
    ('1dd329e3-ed76', '05_JP1編（お題167〜175）.md'),
    ('7c5679f4-ca75', '08_ネットワークの自動化編（お題201〜205）.md'),
    ('188a204b-4a13', '16_総合演習（お題289）.md'),
]
tej_new = {}
for i, (tab, old) in enumerate(TEJ_ORDER):
    rest = old.split('_', 1)[1]
    rest = re.sub(r'お題([\d〜・]+)', lambda m: 'お題' + renum.nums(sorted(MAP[x] for x in expand(m.group(1)))).replace(' ', ''), rest)
    new = '%02d_%s' % (i, rest)
    tej_new[tab] = TEJ + new
    moves.append((TEJ + old, TEJ + new, L + 'md/tej/' + old))
if '--plan' in sys.argv:
    for a, b, c in moves:
        if a != b: print(os.path.basename(a), '→', os.path.basename(b))
    sys.exit()
# 2 段階の git mv（名前がぶつからないように）
for a, b, c in moves:
    assert os.path.exists(G + a), a
    assert os.path.exists(c), c
    if a != b: git('mv', a, a + '.__renum8__')
for a, b, c in moves:
    if a != b: git('mv', a + '.__renum8__', b)
    put(b, c)
# 解答例 2 本：名前を変えて中身を新しくする
git('mv', ODA + '99_解答例（全お題）.md', ODA + '99_解答例（お題1〜129）.md')
git('mv', ODA + '99-2_解答例（お題285〜）.md', ODA + '99-2_解答例2（お題130〜289）.md')
put(ODA + '99_解答例（お題1〜129）.md', L + 'ans/99_解答例.md')
put(ODA + '99-2_解答例2（お題130〜289）.md', L + 'ans/99-2_解答例2.md')
for f in ('機器ガイドとコマンド集.md', 'Packet Tracer で確かめる 20 題.md'):
    put('docs/お題/' + f, L + 'md/top/' + f)
# 対応表.json
P = G + 'docs/お題/正本のバックアップ/対応表.json'
d = json.load(open(P, encoding='utf8'))
oda_md = {t['tab']: t['md_new'] for t in M['tabs']}
oda_md['0e305766-c9d5'] = ODA + '45-2_総合演習手順書.md'
oda_pdf = {tab: 'artifacts/07_お題系/お題集と解答/' + new for tab, old, new in json.load(open(L + 'pdf_odai_plan.json'))}
tej_pdf = dict(json.load(open(L + 'pdf_tej/plan.json')))
tabs_now = {'a3571d36-f523': '解答例（お題 1〜129）', '4cb89c59-6bb4': '解答例 2（お題 130〜289）'}
for e in d['docs']:
    if e['doc'] == 'お題集':
        if e['tab'] in oda_md: e['md'] = oda_md[e['tab']]
        if e['tab'] in oda_pdf: e['pdf'] = oda_pdf[e['tab']]
        if e['tab'] == 'a3571d36-f523': e['md'] = ODA + '99_解答例（お題1〜129）.md'
        if e['tab'] == '4cb89c59-6bb4': e['md'] = ODA + '99-2_解答例2（お題130〜289）.md'
        if e['tab'] in tabs_now: e['name'] = tabs_now[e['tab']]
    elif e['doc'] == '手順書':
        e['md'] = tej_new[e['tab']]
        ob = os.path.basename(e['pdf']); e['pdf'] = 'artifacts/07_お題系/手順書/' + tej_pdf[ob]
        e['name'] = re.sub(r'お題 ([\d〜・]+)', lambda m: 'お題 ' + renum.nums(sorted(MAP[x] for x in expand(m.group(1)))), e['name'])
# 並びも新しい順に（お題集はタブの順、手順書もタブの順）
order = {t['tab']: t['order'] for t in M['tabs']}
order.update({'df1d3d74-26fe': 'a0', '461328cf-1fd4': 'a1', '0e305766-c9d5': 'b46', 'a3571d36-f523': 'c0', '4cb89c59-6bb4': 'c1'})
torder = {tab: i for i, (tab, old) in enumerate(TEJ_ORDER)}
docs_rank = {'お題集': 0, '手順書': 1, '機器ガイド': 2, 'Packet Tracer': 3}
d['docs'].sort(key=lambda e: (docs_rank.get(e['doc'], 9), order.get(e['tab'], '') if e['doc'] == 'お題集' else '%03d' % torder.get(e['tab'], 0)))
for e in d['docs']:
    for k in ('md', 'pdf'):
        if e.get(k): assert os.path.exists(G + e[k]), e[k]
open(P, 'w', encoding='utf8').write(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
print('ok', len(d['docs']))
