#!/usr/bin/env python3
"""お題ごとの構成図（draw.io）：1 ファイルに「物理構成図」（配線とポート）と「論理構成図」（セグメントとアドレス）の 2 シート。
   python3 gen_drawio.py [番号 ...]   入力は dump_topo.py の JSON（scratchpad/topo）、出力は scratchpad/drawio"""
import json, sys, os, re, glob, ipaddress, html
from collections import defaultdict, OrderedDict
SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out') + '/'
IN, OUT = SP + 'topo/', SP + 'drawio/'
SHORT = {121: "Linuxのファイル共有NFS・Samba", 122: "LinuxをActiveDirectoryに参加させる", 123: "運用の仕組み", 124: "パッチ適用", 125: "IISとADCS",
         126: "Windowsフェイルオーバークラスタ", 127: "メールとプロキシ", 128: "PacemakerのHAクラスター", 129: "Javaの3層",
         161: "JP1BaseとIM3の基本", 162: "ログの監視", 163: "JP1IM3の統合監視", 164: "JP1AJS3の基本", 165: "起動条件・リカバリー・再実行",
         166: "カレンダーと実行エージェントグループ", 167: "JP1PFMの性能監視", 168: "JP1NNMiの応用", 169: "JP1の総合演習と冗長化",
         179: "無線LANの基本", 180: "社員とゲストのSSID", 181: "802.1XとISE", 182: "拠点のFlexConnect", 183: "電波の設計とローミング",
         187: "BIG-IPの基本", 188: "HTTPSとパーシステンス", 189: "PaloAltoの基本", 190: "PaloAltoでDMZを公開", 191: "BIG-IPの冗長化とPaloAlto",
         195: "PythonとNetmikoで情報を集める", 196: "Jinja2とNetmikoで設定を配る", 197: "RESTCONF", 198: "NETCONF", 199: "AnsibleのリソースモジュールとGit",
         203: "Azureの仮想ネットワーク・NSG・VM", 204: "AzureLoadBalancerとNATゲートウェイ", 205: "ハブ＆スポークとAzureFirewall", 206: "VPNゲートウェイで社内とつなぐ", 207: "プライベートDNSとプライベートエンドポイント"}
os.makedirs(OUT, exist_ok=True)

# kind → (表示名, 塗り, 枠)
STY = OrderedDict([
    ('router', ('ルーター', '#DAE8FC', '#6C8EBF')), ('l3', ('L3 スイッチ', '#D5E8D4', '#82B366')), ('l2', ('L2 スイッチ', '#E8F5E3', '#82B366')),
    ('fw', ('ファイアウォール・LB', '#F8CECC', '#B85450')), ('wireless', ('無線（WLC・AP）', '#E0F7FA', '#00838F')), ('aci', ('ACI（APIC・スパイン・リーフ）', '#E1D5E7', '#9673A6')),
    ('server', ('サーバー', '#FFF2CC', '#D6B656')), ('pc', ('PC・端末', '#F5F5F5', '#666666')), ('cloud', ('クラウド・SD-WAN・その他', '#FFE6CC', '#D79B00'))])
def kind_of(d):
    k, t = d.get('kind') or '', d['type']
    if k in ('wlc', 'ap'): return 'wireless'
    if k == 'wifi': return 'pc'
    if k.startswith('aci'): return 'aci'
    if k.startswith('fw'): return 'fw'
    if k.startswith('az-'): return 'fw' if k == 'az-fw' else 'cloud'
    if k.startswith('aws') or k == 'inet' or k.startswith('sdw') or k == 'sda' or k == 'nfv': return 'cloud'
    if t in ('pc',): return 'pc'
    if t == 'server' or k == 'linux': return 'server'
    if t == 'l3switch' or k in ('stack', 'vss'): return 'l3'
    if t == 'switch': return 'l2'
    return 'router'
SUB = {'aci-apic': 'APIC', 'aci-spine': 'Spine', 'aci-leaf': 'Leaf', 'fw-asa': 'ASA', 'fw-ftd': 'FTD', 'fw-fgt': 'FortiGate', 'fw-ipcom': 'IPCOM', 'fw-f5': 'F5', 'fw-pan': 'Palo Alto', 'linux': 'Linux', 'stack': 'Stack', 'vss': 'VSS', 'inet': 'Internet', 'nfv': 'NFVIS', 'sda': 'SD-Access'}
def sub_of(d):
    k = d.get('kind') or ''
    if k == 'wlc': return 'WLC ' + (d.get('model') or 'C9800')
    if k == 'ap': return 'AP ' + (d.get('model') or '')
    if k == 'wifi': return 'Wi-Fi'
    if k in ('linux', 'win'): return d.get('model') or ('Linux' if k == 'linux' else 'Windows')
    if k in SUB: return SUB[k] + ((' ' + d['model']) if d.get('model') else '')
    if k.startswith('az-'): return {'az-vnet': 'Azure VNet', 'az-edge': 'Azure（東日本）', 'az-vgw': 'VPN ゲートウェイ', 'az-fw': 'Azure Firewall', 'az-pe': 'プライベート EP', 'az-dnsin': 'DNS Resolver'}.get(k, 'Azure')
    if k.startswith('aws'): return 'AWS ' + k[4:].upper()
    if k.startswith('sdw'): return 'SD-WAN ' + k[4:]
    return {'router': 'Router', 'l3switch': 'L3 Switch', 'switch': 'L2 Switch', 'pc': 'PC', 'server': 'Server'}.get(d['type'], d['type'])
def port(p):
    p = re.sub(r'^GigabitEthernet', 'Gi', p); p = re.sub(r'^TenGigabitEthernet', 'Te', p); p = re.sub(r'^FastEthernet', 'Fa', p)
    p = re.sub(r'^Ethernet', 'Eth', p); p = re.sub(r'^Port-channel', 'Po', p); p = re.sub(r'^Loopback', 'Lo', p); p = re.sub(r'^Tunnel', 'Tu', p)
    return p
E = lambda s: html.escape(str(s), quote=True)

class Page:
    def __init__(self, name): self.name, self.cells, self.n = name, [], 2
    def nid(self): self.n += 1; return 'c%d' % self.n
    def box(self, x, y, w, h, text, style):
        i = self.nid()
        self.cells.append('<mxCell id="%s" value="%s" style="%s" vertex="1" parent="1"><mxGeometry x="%d" y="%d" width="%d" height="%d" as="geometry"/></mxCell>' % (i, E(text), style, x, y, w, h)); return i
    def edge(self, a, b, la='', lb='', mid='', style='endArrow=none;html=1;strokeColor=#5B6B7A;strokeWidth=1.5;'):
        i = self.nid()
        self.cells.append('<mxCell id="%s" value="%s" style="%s" edge="1" parent="1" source="%s" target="%s"><mxGeometry relative="1" as="geometry"/></mxCell>' % (i, E(mid), style + 'fontSize=10;labelBackgroundColor=#FFFFFF;', a, b))
        for lab, pos in ((la, -0.62), (lb, 0.62)):
            if lab: self.cells.append('<mxCell id="%s" value="%s" style="edgeLabel;html=1;align=center;verticalAlign=middle;resizable=0;points=[];fontSize=9;fontColor=#33414E;labelBackgroundColor=#FFFFFF;" vertex="1" connectable="0" parent="%s"><mxGeometry x="%s" relative="1" as="geometry"><mxPoint as="offset"/></mxGeometry></mxCell>' % (self.nid(), E(lab), i, pos))
        return i
    def xml(self, w, h):
        return ('<diagram id="%s" name="%s"><mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="%d" pageHeight="%d" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>%s</root></mxGraphModel></diagram>'
                % (E(self.name), E(self.name), w, h, ''.join(self.cells)))
def node_style(k): return 'rounded=1;whiteSpace=wrap;html=1;fillColor=%s;strokeColor=%s;fontSize=11;arcSize=18;' % (STY[k][1], STY[k][2])
def legend(pg, x, y, kinds, extra=()):
    pg.box(x, y, 210, 24 + 20 * (len(kinds) + len(extra)), '', 'rounded=0;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#B0BEC5;')
    pg.box(x + 8, y + 2, 190, 20, '凡例', 'text;html=1;align=left;verticalAlign=middle;fontSize=11;fontStyle=1;')
    for i, k in enumerate(kinds):
        pg.box(x + 10, y + 26 + 20 * i, 22, 14, '', node_style(k)); pg.box(x + 40, y + 23 + 20 * i, 165, 20, STY[k][0], 'text;html=1;align=left;verticalAlign=middle;fontSize=10;')
    for j, (st, tx) in enumerate(extra):
        i = len(kinds) + j; pg.box(x + 10, y + 26 + 20 * i, 22, 14, '', st); pg.box(x + 40, y + 23 + 20 * i, 165, 20, tx, 'text;html=1;align=left;verticalAlign=middle;fontSize=10;')
def title(pg, text, sub):
    pg.box(20, 12, 900, 26, text, 'text;html=1;align=left;verticalAlign=middle;fontSize=16;fontStyle=1;')
    pg.box(20, 38, 900, 20, sub, 'text;html=1;align=left;verticalAlign=middle;fontSize=10;fontColor=#5B6B7A;')

def physical(J):
    pg = Page('物理構成図'); D = J['devs']; S = 1.55; W, H = 124, 46
    x0 = min(d['x'] for d in D); y0 = min(d['y'] for d in D)
    pos = {d['label']: (40 + (d['x'] - x0) * S, 80 + (d['y'] - y0) * S) for d in D}
    title(pg, '%s　物理構成図' % J['title'], '機器の配置と配線（ポート名は線の両端）。お題集の「機器と配線」の表と同じ内容です。')
    ids = {}
    for d in D:
        k = kind_of(d); x, y = pos[d['label']]
        ids[d['label']] = pg.box(x, y, W, H, '<b>%s</b><br><font style="font-size:9px" color="#5B6B7A">%s</font>' % (E(d['label']), E(sub_of(d))), node_style(k))
    pair = OrderedDict()
    for a, pa, b, pb in J['links']:
        if a not in ids or b not in ids: continue
        pair.setdefault((a, b), []).append((port(pa), port(pb)))
    for (a, b), ps in pair.items():
        pg.edge(ids[a], ids[b], '<br>'.join(p[0] for p in ps), '<br>'.join(p[1] for p in ps), style='endArrow=none;html=1;strokeColor=#5B6B7A;strokeWidth=%s;' % (2.5 if len(ps) > 1 else 1.5))
    mx = max(p[0] for p in pos.values()) + W; my = max(p[1] for p in pos.values()) + H
    WLS = 'endArrow=none;html=1;strokeColor=#00838F;strokeWidth=1.5;dashed=1;dashPattern=4 4;fontSize=9;'
    for c, ap, ss, vid, nd, band in J.get('wl', []):
        if c in ids and ap in ids:
            pg.edge(ids[c], ids[ap], mid='%s（%s）' % (E(ss), '5GHz' if band == '5' else '2.4GHz'), style=WLS)
    used = [k for k in STY if any(kind_of(d) == k for d in D)]
    ext = [('endArrow=none;html=1;rounded=0;fillColor=#5B6B7A;strokeColor=#5B6B7A;', '太線＝同じ機器の間に複数の配線')] if any(len(v) > 1 for v in pair.values()) else []
    if J.get('wl'): ext.append((WLS, '点線＝無線の接続（SSID・帯域）'))
    legend(pg, mx + 40, 80, used, ext)
    return pg.xml(int(mx + 290), int(my + 80))

L2T = ('switch', 'l3switch')
def logical(J):
    pg = Page('論理構成図'); D = {d['label']: d for d in J['devs']}
    # ACI のスパイン・リーフ・APIC は 1 つの「ACI ファブリック」にまとめる
    acis = [d for d in J['devs'] if (d.get('kind') or '').startswith('aci')]
    alias = {d['label']: 'ACI ファブリック' for d in acis}
    name = lambda l: alias.get(l, l)
    eps = [e for e in J['l3'] if e.get('vrf') != 'overlay-1' and not e['ip'].startswith('127.')]
    # 物理的につながっているか（L2 機器だけを通る経路）
    adj = defaultdict(set)
    for a, _, b, _ in J['links']: adj[a].add(b); adj[b].add(a)
    for c, ap, ss, vid, nd, band in J.get('wl', []):   # 無線の端末は、出口（WLC か AP の先のスイッチ）につながっているとみなす
        if nd: adj[c].add(nd); adj[nd].add(c)
    def l2reach(src):
        seen = {src}; q = [src]
        while q:
            u = q.pop()
            for v in adj[u]:
                if v in seen: continue
                seen.add(v)
                dv = D.get(v)
                if dv and (dv['type'] in L2T or (dv.get('kind') or '') in ('stack', 'vss') or (dv.get('kind') or '').startswith('aci')): q.append(v)
        return seen
    reach = {}
    los = defaultdict(list); segs = defaultdict(list)
    for e in eps:
        if e['len'] >= 32 or re.match(r'(?i)loopback|lo\d', e['n']): los[name(e['d'])].append('%s %s/%d' % (port(e['n']), e['ip'], e['len'])); continue
        net = ipaddress.ip_network('%s/%d' % (e['ip'], e['len']), strict=False)
        segs[(str(net), e.get('vrf') or '')].append(e)
    final = []   # (net, vrf, [eps])
    for (net, vrf), mem in segs.items():
        comps = []
        for e in mem:
            if e['d'] not in reach: reach[e['d']] = l2reach(e['d'])
            for c in comps:
                if any(x['d'] == e['d'] or x['d'] in reach[e['d']] or name(x['d']) == name(e['d']) for x in c): c.append(e); break
            else: comps.append([e])
        single = [c[0] for c in comps if len(c) == 1]; multi = [c for c in comps if len(c) > 1]
        if len(single) > 1: multi.append(single); single = []
        for c in multi: final.append((net, vrf, c))
        for e in single: final.append((net, vrf, [e]))
    S = 2.0; W, H = 150, 50
    used = OrderedDict()
    for net, vrf, mem in final:
        for e in mem: used[name(e['d'])] = 1
    for l in los: used[l] = 1
    def xy(l):
        if l == 'ACI ファブリック':
            lf = [d for d in acis if d['kind'] != 'aci-apic'] or acis
            return sum(d['x'] for d in lf) / len(lf), sum(d['y'] for d in lf) / len(lf)
        return D[l]['x'], D[l]['y']
    if not used: return pg.xml(800, 600)
    x0 = min(xy(l)[0] for l in used); y0 = min(xy(l)[1] for l in used)
    pos = {l: [60 + (xy(l)[0] - x0) * S, 90 + (xy(l)[1] - y0) * S] for l in used}
    title(pg, '%s　論理構成図' % J['title'], 'セグメント（サブネット）と各機器のアドレス。L2 スイッチは省略し、同じセグメントの機器を 1 本の帯につないでいます。')
    ids = {}
    for l in used:
        if l == 'ACI ファブリック':
            bds = [a for a in J.get('aci', []) if a.get('bd')]
            sub = 'テナント ' + '・'.join(sorted(set(a['ten'] for a in J.get('aci', [])))) if J.get('aci') else 'ACI'
            k = 'aci'; txt = '<b>ACI ファブリック</b><br><font style="font-size:9px" color="#5B6B7A">%s</font>' % E(sub)
        else:
            d = D[l]; k = kind_of(d); txt = '<b>%s</b><br><font style="font-size:9px" color="#5B6B7A">%s</font>' % (E(l), E(sub_of(d)))
        if los.get(l): txt += '<br><font style="font-size:9px">%s</font>' % '<br>'.join(E(x) for x in los[l][:3])
        h = H + 12 * min(3, len(los.get(l, [])))
        ids[l] = pg.box(pos[l][0], pos[l][1], W, h, txt, node_style(k))
    SEG = 'rounded=1;whiteSpace=wrap;html=1;fillColor=#E3F2FD;strokeColor=#1E88E5;fontSize=10;arcSize=50;'
    P2P = 'rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#1E88E5;dashed=1;fontSize=9;arcSize=50;'
    taken = [(p[0], p[1], W, H + 36) for p in pos.values()]
    def place(cx, cy, w, h):
        for r in range(0, 40):
            for dx, dy in ((0, 0), (0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, 1), (1, -1), (-1, -1)):
                x, y = cx + dx * r * 34, cy + dy * r * 30
                if x < 20 or y < 70: continue
                if all(x + w + 8 < t[0] or t[0] + t[2] + 8 < x or y + h + 8 < t[1] or t[1] + t[3] + 8 < y for t in taken): taken.append((x, y, w, h)); return x, y
        taken.append((cx, cy, w, h)); return cx, cy
    bdname = {}
    for a in J.get('aci', []):
        if a.get('gw'): bdname[str(ipaddress.ip_network(a['gw'], strict=False))] = 'BD ' + a['bd']
    for net, vrf, mem in sorted(final, key=lambda t: (-len(set(name(e['d']) for e in t[2])), t[0])):
        ms = OrderedDict()
        for e in mem: ms.setdefault(name(e['d']), []).append(e)
        vl = sorted(set(m.group(1) for e in mem for m in [re.match(r'(?i)vlan(\d+)$', e['n']) or re.search(r'\.(\d+)$', e['n'])] if m))
        lab = '<b>%s</b>' % net + (('<br>VLAN ' + '・'.join(vl)) if vl else '') + (('<br>' + E(bdname[net])) if net in bdname else '') + (('<br>VRF ' + E(vrf)) if vrf else '')
        cx = sum(pos[l][0] for l in ms) / len(ms) + W / 2; cy = sum(pos[l][1] for l in ms) / len(ms) + H / 2
        nl = lab.count('<br>') + 1
        if len(ms) == 1:
            w, h = 130, 14 + 13 * nl; x, y = place(cx - w / 2, cy + H / 2 + 36, w, h)
        elif len(ms) == 2:
            w, h = 130, 14 + 13 * nl; x, y = place(cx - w / 2, cy - h / 2, w, h)
        else:
            w, h = max(180, min(520, 70 * len(ms))), 14 + 13 * nl; x, y = place(cx - w / 2, cy - h / 2 + 46, w, h)
        sid = pg.box(x, y, w, h, lab, P2P if len(ms) <= 2 and int(net.split('/')[1]) >= 29 else SEG)
        for l, es in ms.items():
            host = lambda e: '.' + '.'.join(e['ip'].split('.')[max(1, 4 - max(1, (32 - e['len'] + 7) // 8)):]) if e['len'] >= 8 else e['ip']
            t = '<br>'.join('%s%s' % (host(e), (' (%s)' % port(e['n'])) if not re.match(r'(?i)ethernet0$', e['n']) else '') for e in es[:4])
            pg.edge(ids[l], sid, mid=t, style='endArrow=none;html=1;strokeColor=#1E88E5;strokeWidth=1.2;')
    mx = max(t[0] + t[2] for t in taken); my = max(t[1] + t[3] for t in taken)
    kinds = [k for k in STY if any((l == 'ACI ファブリック' and k == 'aci') or (l in D and kind_of(D[l]) == k) for l in used)]
    legend(pg, mx + 40, 80, kinds, [(SEG, 'セグメント（サブネット）'), (P2P, '機器間リンク（/30 など）')])
    pg.box(mx + 40, 100 + 24 + 20 * (len(kinds) + 2), 210, 60, '線のラベル＝その機器のアドレスの下位（.1 など）とインターフェース。Loopback は機器の箱の中。', 'text;html=1;align=left;verticalAlign=top;whiteSpace=wrap;fontSize=9;fontColor=#5B6B7A;')
    return pg.xml(int(mx + 290), int(my + 80))

def add_vips(J):
    """クラスターの仮想 IP（WSFC のクラスター IP・役割の IP、Pacemaker の IPaddr2）を、いま持っているノードの線に足す"""
    try: S = json.load(open(SP + 'snap/odai%d.json' % J['no']))
    except Exception: return
    labs = {d['label'].upper(): d['label'] for d in J['devs']}
    for cname, CL in (S.get('wsfc') or {}).items():
        own = CL['groups'].get('Cluster Group', {}).get('owner')
        if CL.get('ip') and own: J['l3'].append({'d': labs.get(own.upper(), own), 'n': cname + ' のクラスター IP', 'ip': CL['ip'], 'len': 24, 'vrf': ''})
        for gn, G in CL['groups'].items():
            if G.get('ip') and not G.get('core') and G.get('owner'): J['l3'].append({'d': labs.get(G['owner'].upper(), G['owner']), 'n': gn + ' の IP', 'ip': G['ip'], 'len': 24, 'vrf': ''})
    for cname, P in (S.get('pcm') or {}).items():
        for rn, R in (P.get('res') or {}).items():
            ip = (R.get('params') or {}).get('ip'); on = (P.get('run') or {}).get(rn)
            if ip and on:
                host = on.split('.')[0].upper()
                J['l3'].append({'d': labs.get(host, host), 'n': 'VIP（%s・%s）' % (cname, rn), 'ip': ip, 'len': int((R.get('params') or {}).get('cidr_netmask', 24)), 'vrf': ''})
def safe(s): return re.sub(r'[\\/:*?"<>|]', '／', s).replace(' ', '')
def main():
    nums = sys.argv[1:]
    files = sorted(glob.glob(IN + 'odai*.json'))
    for f in files:
        J = json.load(open(f))
        if nums and str(J['no']) not in nums: continue
        add_vips(J)
        xml = '<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="app.diagrams.net" agent="network-sandbox" version="24.0.0">' + physical(J) + logical(J) + '</mxfile>\n'
        t = SHORT.get(J['no']) or re.sub(r'^お題\s*\d+\s*', '', J['title'])
        out = OUT + 'お題%02d_%s.drawio' % (J['no'], safe(t))
        open(out, 'w', encoding='utf-8').write(xml); print(os.path.basename(out), len(xml))
if __name__ == '__main__': main()
