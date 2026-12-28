# 8 回目の振り直し（12/29）：分野ごとにタブを並べ直し、1〜289 を全部振り直す。
# 出力 out/renum8/map.json：map（旧 → 新）・tickets（障害対応の枝番）・tabs（新しい順のタブ：id・名前・旧番号・新番号・新しい order・md の新旧の名前）
import json, re, os, glob
D = '/home/claude/nw-/docs/お題/お題集/'
BK = json.load(open('/home/claude/nw-/docs/お題/正本のバックアップ/対応表.json', encoding='utf8'))
tab_md = {e['tab']: e['md'] for e in BK['docs'] if e['slug'] == 'GcZnrhmhL9WDS364bkWiKX'}
G = [  # (分野, [タブ id …])
 ('基礎', ['8c7e7f64-2417', '2c4b1b79-138e']),
 ('LAN', ['2f2b2680-c2a2', '3398aaf5-27d4']),
 ('ルーティングと WAN', ['bc9e4240-3d0f', '82751e95-a786', '4c7a896b-5058', 'f41e852f-0436', '563f121f-4ce7']),
 ('セキュリティ', ['c33a8844-cec5', '599491c5-8cd9', '97e45db6-145c', 'd0dc4da2-0a17', '8a206957-e17c', '9a8102cb-c4ec', '5bf69188-4bd3']),
 ('無線 LAN', ['8b72d8af-426f']),
 ('データセンター', ['50bb133a-3694', '5e9f6662-0b6a', '9bc60040-4a83', 'f86eacf5-da70']),
 ('サーバー・仮想化・コンテナ', ['de3a58a4-17b0', '66707bea-a846']),
 ('クラウド', ['3f862795-d100', 'b02671dd-d234', 'e079e7e4-ff52']),
 ('監視と運用', ['af8e61df-2de4', '1ee64e38-4b3a', '000d9672-3f7e', '35b09d0d-a369', '4eaeff17-d011']),
 ('自動化', ['1b1f2f08-7a47', '5cb38f56-3dbb', 'dd3413c8-5fa2']),
 ('現場の作業', ['0c371fd4-e385', 'fce537a2-df13', 'ebf77bc0-e4d4', '1a7a5f26-277d', '3a7e00a3-2965', 'de495b56-497f', '2793a1cf-3cf1', '91f02d75-c42c']),
 ('設計', ['b28322cd-1ded', 'f8ead70f-2e84']),
 ('総合演習', ['62d5d639-c9c7']),
]
names = {e['tab']: e['name'] for e in BK['docs']}
def odai_nums(md):
    return sorted(set(int(x) for x in re.findall(r'^## お題 (\d+)', md, re.M)))
MAP = {}; TK = {}; tabs = []; n = 0; k = 0
for g, ids in G:
    for t in ids:
        k += 1
        path = '/home/claude/nw-/' + tab_md[t]
        md = open(path, encoding='utf8').read()
        olds = odai_nums(md)
        for m in re.finditer(r'^#{2,4} (?:お題 )?(\d{1,3})-(\d{1,2})\b', md, re.M):
            TK.setdefault(int(m.group(1)), set()).add(int(m.group(2)))
        news = []
        for o in olds:
            n += 1; assert o not in MAP; MAP[o] = n; news.append(n)
        base = os.path.basename(path); rest = re.sub(r'^\d+(?:-\d+)?_', '', base)
        if t == '62d5d639-c9c7': no = '45'
        else: no = '%02d' % k
        tabs.append({'group': g, 'tab': t, 'name': names[t], 'old': olds, 'new': news, 'order': 'b' + no, 'md_old': tab_md[t], 'md_new': 'docs/お題/お題集/%s_%s' % (no, rest)})
assert sorted(MAP) == list(range(1, 290)), [x for x in range(1, 290) if x not in MAP]
assert sorted(MAP.values()) == list(range(1, 290))
json.dump({'map': MAP, 'tickets': {a: sorted(b) for a, b in TK.items()}, 'tabs': tabs}, open('/home/claude/lab/out/renum8/map.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for t in tabs: print(t['order'], t['group'], t['name'][:28], '%s→%s' % (t['old'][0], t['new'][0]), len(t['old']), t['md_new'].split('/')[-1][:40])
print('unchanged:', [o for o, v in MAP.items() if o == v])
