"""お題 275（同じ要件を 3 社で組む：Cisco・Juniper・FortiGate）と 276-1〜3（障害対応 3 社の機器）の確認。
   出力は out/mv/t_mv.txt。python3 t_mv.py
   275 はキッティング済みのテンプレートに、解答例の設定（mvCiscoDone・mvSrxDone・mvFgtDone）をコンソールから 1 行ずつ打ちこみ、
   VRRP・VPN・OSPF・FW ポリシー・NAT・管理の SSH を確かめる。276 は症状が出ること、直すと自動の確認が全部 ○ になることを見る"""
import os, sys, json, re, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
OUTD = '/home/claude/lab/out/mv'; os.makedirs(OUTD, exist_ok=True)
log = []
def L(t, o): log.append('### ' + t + '\n' + str(o)); return o
h = H()
J = h.js
def R(d, c, a=None):
    o = h.run(d, c if isinstance(c, list) else [c], a or [])
    L(d + ' ' + (c if isinstance(c, str) else ' / '.join(c[:3])), o[-3000:]); return o
def lines(fn, n): return J("%s(%d)" % (fn, n)).split('\n')
def ping_ok(o): return bool(re.search(r'Reply from|bytes from|!!!', o)) and 'Lost = 4' not in o
def curl_ok(o): return 'curl:' not in o and 'Failed' not in o
def power(lbl, on): J("App.net.%s(__T.dev('%s').id), App.net.recompute(), 1" % ("powerOn" if on else "powerOff", lbl))
def check(tid): return json.loads(J("(function(){ const T=TEMPLATES.find(x=>x.id==='%s'); return JSON.stringify(T.tsCheck(App.net)); })()" % tid))

def common(v):
    """3 社で同じ確かめ（PC・サーバーから）"""
    o = R('BR-PC1', 'ping 192.168.10.1'); h.ok(ping_ok(o), v + ' BR-PC1 → ゲートウェイ 192.168.10.1（VRRP の仮想アドレス）に ping が通る', o[-400:])
    o = R('BR-PC1', 'ping 10.0.0.10'); h.ok(ping_ok(o), v + ' BR-PC1 → HQ-SV（VPN と OSPF）に ping が通る', o[-400:])
    o = R('BR-SV', 'curl -m 3 http://10.0.0.10/'); h.ok('HQ-SV' in o, v + ' BR-SV → HQ-SV の http（LAN → 本社はすべて許可）', o[-300:])
    o = R('BR-SV', 'curl -m 3 http://192.0.2.80/'); h.ok('www.example.com' in o, v + ' BR-SV → インターネットの Web（送信元 NAT）', o[-300:])
    o = R('BR-SV', 'ping -c 2 192.0.2.80'); h.ok(' 0% packet loss' not in o, v + ' BR-SV → インターネットへの ping は通らない（Web と DNS だけ）', o[-300:])
    o = R('HQ-SV', 'ping -c 2 192.168.10.20'); h.ok(' 0% packet loss' in o, v + ' HQ-SV → BR-SV に ping が通る（本社 → LAN は ping だけ）', o[-300:])
    o = R('HQ-SV', 'curl -m 3 http://192.168.10.20/'); h.ok('BR-SV' not in o, v + ' HQ-SV → BR-SV の http は通らない', o[-300:])
    o = R('INET-WEB', 'ssh -o ConnectTimeout=3 netadmin@203.0.113.2'); h.ok('password' not in o.lower(), v + ' インターネットから BR-1 に SSH できない', o[-300:])
    o = R('HQ-RTR', ['', 'show ip ospf neighbor']); h.ok(o.count('FULL') >= 2, v + ' HQ-RTR：BR-1 と BR-2 の両方と OSPF が FULL', o[-500:])
    o = R('HQ-RTR', 'show ip route 192.168.10.0'); h.ok('Tunnel1' in o, v + ' HQ-RTR：拠点の LAN へは Tunnel1（BR-1）を使う', o[-500:])
    # BR-1 を止める → BR-2 に切りかわる
    power('BR-1', False)
    o = R('BR-PC1', 'ping 10.0.0.10'); h.ok(ping_ok(o), v + ' BR-1 を止めても BR-PC1 → HQ-SV に届く（VRRP は BR-2、本社は Tunnel2）', o[-400:])
    o = R('HQ-RTR', 'show ip route 192.168.10.0'); h.ok('Tunnel2' in o, v + ' BR-1 を止めると HQ-RTR は Tunnel2 を使う', o[-500:])
    power('BR-1', True)

# ---------- ① Cisco ----------
h.tpl('odai2751')
for n in (1, 2):
    o = R('BR-%d' % n, ['', 'enable', 'configure terminal'] + lines('mvCiscoDone', n) + ['end', 'write memory'])
    bad = [x for x in o.split('\n') if x.startswith('%') and 'Invalid' in x or 'Incomplete' in x]
    h.ok(not bad, 'Cisco BR-%d の設定をエラーなしで入れられる' % n, '\n'.join(bad)[:800] or o[-600:])
o = R('BR-1', 'show vrrp brief'); h.ok('Master' in o and '192.168.10.1' in o, 'Cisco BR-1：show vrrp brief で Master', o[-500:])
o = R('BR-2', 'show vrrp brief'); h.ok('Backup' in o, 'Cisco BR-2：show vrrp brief で Backup', o[-500:])
o = R('BR-1', 'show crypto ikev2 sa'); h.ok('READY' in o, 'Cisco BR-1：IKEv2 の SA が READY', o[-500:])
o = R('BR-1', 'show zone-pair security'); h.ok('LAN-WAN' in o and 'VPN-LAN' in o, 'Cisco BR-1：show zone-pair security', o[-800:])
o = R('BR-1', 'show running-config | include zone-member'); h.ok(o.count('zone-member security') >= 3, 'Cisco BR-1：running-config に zone-member が 3 つ', o[-500:])
common('Cisco')
R('BR-SV', 'curl -m 3 http://192.0.2.80/')
o = R('BR-1', 'show policy-map type inspect zone-pair sessions'); h.ok('Established Sessions' in o and '192.0.2.80:80' in o, 'Cisco BR-1：inspect のセッションが見える', o[-1500:])
o = R('BR-1', 'show ip nat translations'); h.ok('203.0.113.2' in o, 'Cisco BR-1：NAT の変換（203.0.113.2）', o[-600:])

# ---------- ② Juniper ----------
h.tpl('odai2752')
for n in (1, 2):
    o = R('BR-%d' % n, ['cli', 'configure'] + lines('mvSrxDone', n) + ['commit and-quit'])
    h.ok('commit complete' in o and 'error' not in o.lower(), 'Juniper BR-%d の設定をコミットできる' % n, o[-800:])
o = R('BR-1', ['cli', 'show vrrp']); h.ok('master' in o and '192.168.10.1' in o, 'Juniper BR-1：show vrrp で master', o[-500:])
o = R('BR-2', ['cli', 'show vrrp']); h.ok('backup' in o, 'Juniper BR-2：show vrrp で backup', o[-500:])
o = R('BR-1', ['cli', 'show security ike security-associations']); h.ok(' UP ' in o and 'IKEv2' in o, 'Juniper BR-1：IKE の SA が UP（IKEv2）', o[-500:])
o = R('BR-1', ['cli', 'show security ipsec security-associations']); h.ok('Total active tunnels: 1' in o, 'Juniper BR-1：IPsec の SA', o[-500:])
o = R('BR-1', ['cli', 'show ospf neighbor']); h.ok(o.count('Full') >= 2 and 'st0.0' in o, 'Juniper BR-1：OSPF の隣接（st0.0 と LAN）', o[-500:])
o = R('BR-1', ['cli', 'show route 10.0.0.10']); h.ok('OSPF' in o and 'st0.0' in o, 'Juniper BR-1：本社へは OSPF の経路（st0.0）', o[-500:])
o = R('BR-1', ['cli', 'show configuration security ike policy IKE-POL']); h.ok('$9$' in o and 'Minato#Vpn1' not in o, 'Juniper BR-1：事前共有鍵は $9$ の形で表示', o[-500:])
common('Juniper')
# accept-data を外すと、仮想アドレスに ping が通らない
R('BR-1', ['cli', 'configure', 'delete interfaces ge-0/0/1 unit 0 family inet address 192.168.10.2/24 vrrp-group 10 accept-data', 'commit and-quit'])
o = R('BR-PC1', 'ping 192.168.10.1'); h.ok(not ping_ok(o), 'Juniper accept-data がないと、master でも仮想アドレスへの ping に答えない', o[-400:])
R('BR-1', ['cli', 'configure', 'set interfaces ge-0/0/1 unit 0 family inet address 192.168.10.2/24 vrrp-group 10 accept-data', 'commit and-quit'])
# version v2-only がないと IKE がつながらない
R('BR-1', ['cli', 'configure', 'delete security ike gateway GW-HQ version', 'commit and-quit'])
o = R('BR-1', ['cli', 'show security ike security-associations']); h.ok(' UP ' not in o and 'バージョン' in o, 'Juniper v2-only がないと IKE がつながらず、理由（バージョン）が出る', o[-500:])
R('BR-1', ['cli', 'configure', 'set security ike gateway GW-HQ version v2-only', 'commit and-quit'])

# ---------- ③ FortiGate ----------
h.tpl('odai2753')
for n in (1, 2):
    o = R('BR-%d' % n, [''] + lines('mvFgtDone', n))
    h.ok('Command fail' not in o and 'not found' not in o, 'FortiGate BR-%d の設定をエラーなしで入れられる' % n, o[-800:])
o = R('BR-1', ['', 'get router info vrrp']); h.ok('state: PRIMARY' in o, 'FortiGate BR-1：get router info vrrp で PRIMARY', o[-600:])
o = R('BR-2', ['', 'get router info vrrp']); h.ok('state: BACKUP' in o, 'FortiGate BR-2：BACKUP', o[-600:])
o = R('BR-1', ['', 'get vpn ipsec tunnel summary']); h.ok("selectors(total,up): 1/1" in o, 'FortiGate BR-1：トンネルが up', o[-500:])
o = R('BR-1', ['', 'get router info ospf neighbor']); h.ok(o.count('Full') >= 2 and 'to-HQ' in o, 'FortiGate BR-1：OSPF の隣接（to-HQ と port2）', o[-500:])
o = R('BR-1', ['', 'get router info routing-table all']); h.ok(re.search(r'O\s+10\.0\.0\.0/24.*to-HQ', o) is not None, 'FortiGate BR-1：本社の経路は O（to-HQ）', o[-800:])
o = R('BR-1', ['', 'show vpn ipsec phase1-interface']); h.ok('psksecret ENC' in o and 'Minato#Vpn1' not in o, 'FortiGate BR-1：psksecret は ENC の形で表示', o[-500:])
common('FortiGate')
# ike-version 1（既定）にすると IKE がつながらない
R('BR-1', ['', 'config vpn ipsec phase1-interface', 'edit "to-HQ"', 'unset ike-version', 'next', 'end'])
o = R('BR-1', ['', 'get vpn ipsec tunnel summary']); h.ok('1/0' in o and 'バージョン' in o, 'FortiGate ike-version を既定（1）にすると、つながらない理由が出る', o[-500:])

# ---------- 276 障害対応 ----------
h.tpl('ts276_1')
c = check('ts276_1'); h.ok(not c[0][1] and c[2][1], '276-1 症状：拠点 → 本社だけ NG（インターネットは OK）', json.dumps(c, ensure_ascii=False))
o = R('BR-1', ['', 'show zone security']); h.ok(re.search(r'zone VPN\s*\n\s*\n', o + '\n\n') is not None or 'Tunnel1' not in o, '276-1 show zone security：VPN ゾーンにメンバーがいない', o[-600:])
R('BR-1', ['', 'enable', 'configure terminal', 'interface Tunnel1', ' zone-member security VPN', 'end'])
c = check('ts276_1'); h.ok(all(x[1] for x in c), '276-1 Tunnel1 を VPN ゾーンに入れると全部 ○', json.dumps(c, ensure_ascii=False))

h.tpl('ts276_2')
c = check('ts276_2'); h.ok(not c[0][1] and c[2][1], '276-2 症状：BR-1 を止めると本社に届かない（インターネットは OK）', json.dumps(c, ensure_ascii=False))
o = R('BR-2', ['cli', 'show ospf neighbor']); h.ok('st0.0' not in o, '276-2 BR-2：st0.0 に OSPF の隣接がない', o[-400:])
o = R('BR-2', ['cli', 'show security ike security-associations']); h.ok(' UP ' in o, '276-2 BR-2：VPN（IKE）は UP のまま', o[-400:])
R('BR-2', ['cli', 'configure', 'set security zones security-zone vpn host-inbound-traffic protocols ospf', 'commit and-quit'])
c = check('ts276_2'); h.ok(all(x[1] for x in c), '276-2 vpn ゾーンに protocols ospf を足すと全部 ○', json.dumps(c, ensure_ascii=False))

h.tpl('ts276_3')
c = check('ts276_3'); h.ok(not c[0][1] and c[2][1] and c[3][1], '276-3 症状：本社 → 拠点の ping だけ NG', json.dumps(c, ensure_ascii=False))
for b in ('BR-1', 'BR-2'):
    R(b, ['', 'config firewall policy', 'move 4 before 3', 'end'])
c = check('ts276_3'); h.ok(all(x[1] for x in c), '276-3 ポリシー 4 を 3 の前に動かすと全部 ○（http は止まったまま）', json.dumps(c, ensure_ascii=False))

open(os.path.join(OUTD, 't_mv.txt'), 'w').write('\n\n'.join(log))
print('errors', h.errors[:5])
h.done()
