"""お題 12 の解答例「### エッジ（C8300）」を、commit 3 回の形に組み直す（out/answers_all.md から作る）"""
import re, sys
src = open('/home/claude/lab/out/answers_all.md', encoding='utf8').read()
i = src.index('### エッジ（C8300）', src.index('## お題 12'))
j = src.index('### ポリシー（Manager の GUI）', i)
sec = src[i:j]
INTRO = ("enable → config-transaction で入り、全機器共通（お題 1。hostname は機器ごと）を入れてから、次のブロックを上から入れます。"
         "commit は 3 回です。① system と WAN 側のインターフェース・既定ルート → commit、② interface Tunnel と sdwan（tunnel-interface・omp）→ commit、"
         "③ LAN 側（VRF・インターフェース・OSPF）→ commit。最後に end。write memory は要りません（commit で保存されます）。\n\n"
         "commit を分ける理由：シスコの手順では、WAN 側のインターフェースと既定ルートを先に commit してから、トンネルを入れます。"
         "interface Tunnel（tunnel mode sdwan）と sdwan の tunnel-interface は組で使うもので、片方だけでは commit できません"
         "（Tunnel だけを commit すると「Tunnel interface doesn't have corresponding sdwan GigabitEthernet0/0/0 interface.」で止まります）。"
         "LAN 側を分けておくと、つながらないときに WAN とトンネルの問題か、LAN 側の問題かを切り分けやすくなります。")
def regroup(code):
    segs, cur = [], None
    for ln in code.split('\n'):
        if not ln.strip(): continue
        if ln[0] != ' ':
            cur = [ln]; segs.append(cur)
        else:
            cur.append(ln)
    G = {'SYS': [], 'WAN': [], 'RT': [], 'TUN': [], 'SDW': [], 'REST': []}
    for s in segs:
        h = s[0]
        if h == 'commit': continue
        if h == 'system': k = 'SYS'
        elif h.startswith('interface Tunnel'): k = 'TUN'
        elif h.startswith('ip route'): k = 'RT'
        elif h == 'sdwan': k = 'SDW'
        elif h.startswith('interface ') and not any('vrf forwarding' in x for x in s) and any(x.strip().startswith('description') and ('INET' in x or 'MPLS' in x) for x in s): k = 'WAN'
        else: k = 'REST'
        G[k].append('\n'.join(s))
    out = G['SYS'] + G['WAN'] + G['RT'] + ['commit'] + G['TUN'] + G['SDW'] + ['commit'] + G['REST'] + ['commit']
    return '\n'.join(out)
first = sec.index('\n\n') + 2          # 見出しの次の段落
para_end = sec.index('\n\n', first)
body = sec[para_end:]
body = re.sub(r'```\n(.*?)```', lambda m: '```\n' + regroup(m.group(1)) + '\n```', body, flags=re.S)
new = '### エッジ（C8300）\n\n' + INTRO + body
open('/home/claude/lab/docs/v12/a12_edge.md', 'w', encoding='utf8').write(new)
if '--apply' in sys.argv:
    open('/home/claude/lab/out/answers_all.md', 'w', encoding='utf8').write(src[:i] + new + src[j:])
print(new[:3000])
