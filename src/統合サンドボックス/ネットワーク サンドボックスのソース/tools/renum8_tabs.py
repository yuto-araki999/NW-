# 8 回目の振り直し：お題集の各タブを流し込み直すための Markdown（out/renum8/tabs/<tab>.first.md・.body.md・.blocks.json）
import re, json, sys, os
sys.path.insert(0, '/home/claude/lab/tools')
import renum8
O = '/home/claude/lab/out/renum8/'
J = json.load(open(O + 'map.json', encoding='utf8'))
INTRO, ANS1, ANS2, ROUTE, FLOW, ACI0 = 'df1d3d74-26fe', 'a3571d36-f523', '4cb89c59-6bb4', '461328cf-1fd4', '8c7e7f64-2417', '50bb133a-3694'
CUT = 129
REFS = {FLOW: ['6d11294b-3f03'], ACI0: ['97146934-b2b3', '37a6ff4b-3ee8']}
CHIPS = {  # タブ → 期待するチップの数（エクスポートの ref chip）
 '2f2b2680-c2a2': 2, 'bc9e4240-3d0f': 2, 'c33a8844-cec5': 2, '599491c5-8cd9': 2, '8b72d8af-426f': 2, 'f86eacf5-da70': 2,
 'de3a58a4-17b0': 2, '66707bea-a846': 2, '3f862795-d100': 2, 'b02671dd-d234': 2, 'af8e61df-2de4': 2, '35b09d0d-a369': 2,
 '1b1f2f08-7a47': 2, '5e9f6662-0b6a': 3}
SENT = '進め方・アドレス設計・共通の値・障害対応の進め方と報告書のひな形は はじめに タブ、設定の答えは 解答例 タブにあります。'
first_new = {t['tab']: t['new'][0] for t in J['tabs']}
group = {t['tab']: t['group'] for t in J['tabs']}
def refs_of(t):
    if t in REFS: return REFS[t]
    p = '/home/claude/lab/out/renum/tabs/%s.blocks.json' % t
    if not os.path.exists(p): return []
    B = json.load(open(p, encoding='utf8'))
    return [v['ref'].split('/', 1)[1] for k, v in sorted(B.items(), key=lambda kv: int(kv[0][1:]) if kv[0][1:].isdigit() else 0) if v['type'] == 'embed']
def build(t):
    src = open(O + 'exp/%s.md' % t, encoding='utf8').read()
    md = renum8.tr(src, route=(t == ROUTE))
    two = t in first_new and first_new[t] > CUT
    if two:
        md = md.replace('「解答例」タブ', '「解答例 2」タブ')
    md = md.replace('「解答例 2（お題 257〜）」タブ', '「解答例 2」タブ')
    B = {}
    # 図の埋め込み
    refs = refs_of(t); k = [0]
    def emb(m):
        cap = m.group(1)
        i = k[0]; k[0] += 1
        key = 'e%d' % (i + 1)
        B[key] = {'type': 'embed', 'ref': 'node/' + refs[i], 'caption': cap}
        return '<?claude block %s?>' % key
    md = re.sub(r'^\*Diagram: .*? \(((?:お題|ACI 入門)[^()]*)\)\*$', emb, md, flags=re.M)
    assert k[0] == len(refs), (t, k[0], len(refs))
    assert '*Diagram:' not in md, t
    # チップ
    n = 0
    if t in CHIPS:
        assert md.count(SENT) == 1, (t, md.count(SENT))
        B['c_intro'] = {'type': 'mention', 'ref': 'file/' + INTRO}
        B['c_ans'] = {'type': 'mention', 'ref': 'file/' + (ANS2 if two else ANS1)}
        md = md.replace(SENT, '進め方・アドレス設計・共通の値・障害対応の進め方と報告書のひな形は <?claude block c_intro?> タブ、設定の答えは <?claude block c_ans?> タブにあります。')
        n = 2
        if CHIPS[t] == 3:
            assert md.count('先に ACI 入門 タブ（') == 1
            B['c_aci0'] = {'type': 'mention', 'ref': 'file/' + ACI0}
            md = md.replace('先に ACI 入門 タブ（', '先に <?claude block c_aci0?> タブ（'); n = 3
        assert n == CHIPS[t]
    return md, B
def intro():
    t = INTRO
    md, B = build(t)
    L = md.split('\n')
    i0 = L.index('| 分類 | タブ | お題 | 試験項目一覧（Excel） |')
    i1 = i0
    while i1 < len(L) and L[i1].startswith('|'): i1 += 1
    rows = {}
    for l in L[i0 + 2:i1]:
        c = [x.strip() for x in re.split(r'(?<!\\)\|', l)[1:-1]]
        rows[c[1]] = c
    out = ['| 分野 | タブ | お題 | 試験項目一覧（Excel） |', '| --- | --- | --- | --- |']
    for x in J['tabs']:
        kk = [r for r in rows if x['name'] == r or (len(r) > 30 and x['name'].startswith(r))]
        assert len(kk) == 1, (x['name'], kk)
        c = rows.pop(kk[0])
        key = 't_' + x['tab'][:8]
        B[key] = {'type': 'mention', 'ref': 'file/' + x['tab']}
        c3 = c[2].replace('・283（245-1〜245-4）・284（246-1〜246-3）', '・245（245-1〜245-4）・246（246-1〜246-3）').replace('。解答例は 解答例 2 タブ', '')
        out.append('| %s | <?claude block %s?> | %s | %s |' % (x['group'], key, c3, c[3]))
    assert not rows, rows
    B['a_1'] = {'type': 'mention', 'ref': 'file/' + ANS1}; B['a_2'] = {'type': 'mention', 'ref': 'file/' + ANS2}
    note = ['', '答えは、お題 1〜%d が <?claude block a_1?> タブ、お題 %d〜289 が <?claude block a_2?> タブにあります。タブは分野ごと（基礎 → LAN → ルーティングと WAN → セキュリティ → 無線 LAN → データセンター → サーバー → クラウド → 監視と運用 → 自動化 → 現場の作業 → 設計 → 総合演習）に並べ、お題の番号もこの順です。' % (CUT, CUT + 1)]
    L = L[:i0] + out + note + L[i1:]
    md = '\n'.join(L)
    # 段落のチップ
    a = '1 つのテーマ（OSPF・FW など）を深めたいときは、テーマ別の道順 タブに'
    assert md.count(a) == 1; B['p_route'] = {'type': 'mention', 'ref': 'file/' + ROUTE}
    md = md.replace(a, '1 つのテーマ（OSPF・FW など）を深めたいときは、<?claude block p_route?> タブに')
    B['p_flow'] = {'type': 'mention', 'ref': 'file/' + FLOW}
    c = md.count('通信の流れと障害対応の進め方 タブ（お題') + md.count('通信の流れと障害対応の進め方 タブ。')
    assert c == 2, c
    md = md.replace('通信の流れと障害対応の進め方 タブ（お題', '<?claude block p_flow?> タブ（お題').replace('通信の流れと障害対応の進め方 タブ。', '<?claude block p_flow?> タブ。')
    d = '2026年10月17日 · @優斗'
    assert md.count(d) == 1
    B['d1'] = {'type': 'date', 'value': '2026-10-17'}; B['me'] = {'type': 'mention', 'user': 'me'}
    md = md.replace(d, '<?claude block d1?> · <?claude block me?>')
    return md, B
def save(t, md, B):
    first, rest = md.split('\n', 1)
    assert first.strip()
    open(O + 'tabs/%s.first.md' % t, 'w', encoding='utf8').write(first)
    open(O + 'tabs/%s.body.md' % t, 'w', encoding='utf8').write(rest.lstrip('\n'))
    json.dump(B, open(O + 'tabs/%s.blocks.json' % t, 'w', encoding='utf8'), ensure_ascii=False)
if __name__ == '__main__':
    todo = [x['tab'] for x in J['tabs'] if x['tab'] != '62d5d639-c9c7'] + [ROUTE]
    for t in todo:
        md, B = build(t); save(t, md, B)
        print(t, len(md.encode()) // 1024, 'KB', sorted(B))
    md, B = intro(); save(INTRO, md, B); print(INTRO, len(md.encode()) // 1024, 'KB', len(B))
