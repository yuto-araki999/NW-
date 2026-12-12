#!/usr/bin/env python3
"""構成図用：out/topo/odai187〜191.json に BIG-IP の仮想サーバー（VIP）と Palo Alto の宛先 NAT の公開アドレスを足す（out/snap から）。"""
import json, re
for no in range(187, 192):
    p = 'out/topo/odai%d.json' % no
    J = json.load(open(p)); S = json.load(open('out/snap/odai%d.json' % no))
    J['l3'] = [x for x in J['l3'] if not x['n'].startswith(('VIP', 'NAT'))]
    for d in S['devs']:
        c = d.get('cfg') or {}
        if (d.get('fw') or {}).get('k') == 'f5' and d['label'].endswith('1'):
            F = c.get('f5') or {}
            for n, v in sorted((F.get('vs') or {}).items()):
                m = re.match(r'(\d+\.\d+\.\d+\.\d+):(\d+)', v.get('dest', ''))
                if m and not any(x['ip'] == m.group(1) and x['n'].startswith('VIP') for x in J['l3']):
                    J['l3'].append({'d': d['label'], 'n': 'VIP（%s）' % n, 'ip': m.group(1), 'len': 32, 'vrf': ''})
        if (d.get('fw') or {}).get('k') == 'pan':
            R = ((c.get('pan') or {}).get('run')) or {}
            for r in R.get('nat') or []:
                if r.get('dnat'):
                    for a in r.get('dst') or []:
                        A = (R.get('addr') or {}).get(a)
                        ip = (A or {}).get('v', a).split('/')[0]
                        J['l3'].append({'d': d['label'], 'n': 'NAT 公開（%s → %s）' % (r['name'], r['dnat'].get('ip')), 'ip': ip, 'len': 32, 'vrf': ''})
    for x in J['l3']:
        if x['n'].endswith(' floating'):
            x['n'] = x['n'].replace(' floating', '（Floating）')
    json.dump(J, open(p, 'w'), ensure_ascii=False)
    print(no, [(x['d'], x['n'], x['ip']) for x in J['l3'] if x['n'].startswith(('VIP', 'NAT')) or 'Floating' in x['n']])
