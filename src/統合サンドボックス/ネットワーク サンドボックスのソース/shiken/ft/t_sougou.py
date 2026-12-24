"""お題 255 総合演習（完成形 odai255）の確認。試験項目一覧_総合演習.xlsx の項目（もとの 25 件と、Cisco の 6 製品・社内 DNS の分）。
   出力は out/sougou/t_sougou.txt。python3 t_sougou.py [base fault new]"""
import os, sys, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
OUTD = '/home/claude/lab/out/sougou'; os.makedirs(OUTD, exist_ok=True)
only = sys.argv[1:] or ['base', 'new', 'fault']
log = []
def L(t, o): log.append('### ' + t + '\n' + o); return o
h = H()
LOGIN = ['', 'enable']
LANS = ['netadmin', 'Minato#Adm1n', 'Minato#En4ble']
def IOS(t, d, c): return L(t, h.run(d, LOGIN + c, list(LANS)))
def P(t, d, c):
    cmds, ans = [''], []
    for x in c:
        if isinstance(x, list): cmds.append(x[0]); ans += x[1:]
        else: cmds.append(x)
    return L(t, h.run(d, cmds, ans))
def J(js): return h.js(js)
def L_get(t):
    for x in log:
        if x.startswith('### ' + t + '\n'): return x
    return ''
def o_ping_ok(o, ips):
    for ip in ips:
        seg = o.split('ping ' + ip, 1)
        if len(seg) < 2: return False
        seg = seg[1].split('> ping ')[0].split('> curl ')[0]
        if not re.search(r'Reply from|bytes from|Received = [1-9]|[1-9] received', seg): return False
    return True
def tick(n=1):
    for _ in range(n): J("(function(){ App.net.recompute(); return 1; })()")
h.tpl('odai255'); tick(2)
if 'base' in only:
    o = IOS('CORE ospf', 'CORE-9400', ['show ip ospf neighbor', 'show ip route'])
    h.ok('10.0.255.1' in o and '10.0.255.21' in o and o.count('FULL') >= 2, '1 CORE-9400 の OSPF：HQ-WAN と DC-FW が FULL')
    h.ok(all(x in o for x in ['10.2.0.0/16', '10.10.10.0/24', '10.100.0.0/16', '10.101.0.0/16']) and '0.0.0.0/0 [1/0] via 10.0.2.1' in o, '2 CORE-9400 の経路（支店・DC・AWS 2 つ・既定ルート）')
    o = IOS('HQ-WAN bgp', 'HQ-WAN', ['show ip bgp summary', 'show ip bgp'])
    h.ok(o.count('10.0.5.2') >= 1 and len(re.findall(r'169\.254\.\d+\.1 ', o)) >= 4, '3 HQ-WAN の BGP：大阪と AWS の 4 本')
    o = P('PC1', 'PC1', ['ipconfig /renew', 'curl https://192.0.2.2', 'curl https://10.10.10.11', 'ping 10.100.1.11', 'ping 10.101.1.10'])
    h.ok(re.search(r'10\.1\.10\.(1[1-9]|[2-9]\d)', o) is not None, '4 PC1 が DHCP で 10.1.10.11 以降')
    h.ok('EXT-WEB' in o or 'title' in o, '5・7 PC1 から EXT-WEB と DC-APP1 の HTTPS')
    o2 = P('EXT-WEB', 'EXT-WEB', ['curl https://203.0.113.5', 'ping 10.1.10.1'])
    h.ok('WEB1' in o2 or 'WEB2' in o2, '6 EXT-WEB から公開 Web（WEB1 か WEB2）')
    o3 = P('OSA-PC1', 'OSA-PC1', ['ping 10.1.10.1', 'ping 10.100.1.11', 'curl https://10.10.10.11', 'ping 192.0.2.2'])
    L('PC1 ping', o); L('OSA', o3)
    o = P('APP-AWS', 'APP-AWS', ['curl -s -k https://192.0.2.2 | head -1'])
    h.ok('EXT' in o or 'html' in o.lower(), '10 APP-AWS から EXT-WEB（C8KV1 の NAT）')
    h.ok(o_ping_ok(L_get('PC1 ping'), ['10.100.1.11', '10.101.1.10']), '8 PC1 から APP-AWS と OLD-AWS に ping')
    h.ok(o_ping_ok(o3, ['10.1.10.1', '10.100.1.11']) and 'title' in o3.split('curl https://10.10.10.11')[1].split('ping 192.0.2.2')[0], '9 OSA-PC1 から本社・AWS へ ping、DC-APP1 に HTTPS')
    nn = J("JSON.stringify((function(){ var N=nnmDb(lxOf(App.net.dev('nnmi1'))); return Object.keys(N.nodes).map(function(k){ var n=N.nodes[k]; return [n.name||n.host,n.status||n.st]; }); })())")
    L('NNMi', nn)
    h.ok(all(x in nn for x in ['CORE-9400', 'FL-STK', 'HQ-SRVSW', 'HQ-WAN']), '11 NNMi のノード一覧に 4 台')
    P('PC1 curl x3', 'PC1', ['curl https://10.10.10.11'] * 3)
    IOS('CORE export nfc', 'CORE-9400', ['clear flow monitor name MON-USER force-export']); tick(2)
    o = P('NFC1', 'NFC1', ['nfdump -R /var/cache/nfdump -s srcip/bytes -n 5'])
    h.ok('10.1.10.' in o, '12 NFC1 の nfdump に PC1 の通信')
    o = P('OPS1 ansible', 'OPS1', ['cd /root/netauto', [ 'ansible-playbook backup.yml --ask-vault-pass', 'Minato#Vlt26'], 'ls backup', 'cat group_vars/ios/vault.yml | head -1'])
    h.ok('failed=0' in o and 'unreachable=0' in o and '$ANSIBLE_VAULT' in o, '13・19 Ansible のバックアップが 4 台とも ok、vault.yml は暗号文')
    o = P('EXT-WEB sec', 'EXT-WEB', ['ping 10.1.10.1', 'ssh -l netadmin 198.51.100.2'])
    h.ok('100% packet loss' in o or 'Destination' in o or 'timed out' in o.lower() or 'unreachable' in o.lower(), '14 EXT-WEB から 10.1.10.1 に届かない')
    h.ok('Connection refused' in o or 'timed out' in o or 'Connection timed out' in o, '15 EXT-WEB から HQ-WAN に SSH できない')
    o = P('PC1 sec', 'PC1', ['ping 10.10.10.11', 'ssh -l root 10.100.1.11'])
    h.ok('Request timed out' in o or 'unreachable' in o, '16・17 PC1 から DC-APP1 に ping が届かず、APP-AWS に SSH できない')
    h.ok('Destination' in o3.split('ping 192.0.2.2')[1] or 'timed out' in o3.split('ping 192.0.2.2')[1] or 'unreachable' in o3.split('ping 192.0.2.2')[1].lower(), '18 OSA-PC1 からインターネットに出られない')
if 'new' in only:
    o = P('PC2 DNS', 'PC2', ['ipconfig', 'Resolve-DnsName mail1.minato.local', 'Resolve-DnsName www.minato.example'])
    h.ok('10.1.100.25' in o and '203.0.113.5' in o, '26 PC2：DNS1 で minato.local と、転送で www.minato.example が引ける')
    o = P('PARTNER → MAIL1', 'PARTNER', ['echo "hello from partner" | mail -s "Order 1" yamada@minato.example'])
    tick(3)
    o = P('MAIL1 の受信箱', 'MAIL1', ['cat /var/spool/mail/yamada'])
    h.ok('Order 1' in o, '27 取引先（PARTNER）から yamada@minato.example のメールが ESA を通って MAIL1 に届く')
    P('MAIL1 → PARTNER', 'MAIL1', ['echo "reply" | mail -s "Re: Order 1" tanaka@partner.example']); tick(3)
    o = P('PARTNER の受信箱', 'PARTNER', ['cat /var/spool/mail/tanaka'])
    h.ok('Re: Order 1' in o, '28 MAIL1 から取引先へのメールが ESA を通って届く')
    n0 = P('yamada 件数', 'MAIL1', ['grep -c "^From " /var/spool/mail/yamada']).count('\n')
    c0 = re.findall(r'^(\d+)\s*$', L_get('yamada 件数'), re.M)
    P('PARTNER 悪い添付', 'PARTNER', ['echo "please check" | mail -s "Invoice" -a /home/tanaka/invoice_2026.exe yamada@minato.example']); tick(3)
    c1 = re.findall(r'^(\d+)\s*$', P('yamada 件数 2', 'MAIL1', ['grep -c "^From " /var/spool/mail/yamada']), re.M)
    tr = J("JSON.stringify(ESAC(App.net.dev('esa').cfg).trk.slice(0,3).map(function(t){ return [t.subj||t.subject,t.status,(t.ver||{}).amp]; }))")
    L('ESA trk', tr)
    h.ok(c0 and c1 and c0[-1] == c1[-1] and 'AMP' in tr and 'MALICIOUS' in tr, '29 取引先からの悪い添付（invoice_2026.exe）は ESA の AMP で捨てられ、MAIL1 に届かない')
    o = P('PC2 プロキシ', 'PC2', ['(Invoke-WebRequest http://www.news.example -Proxy http://10.1.100.40:3128 -UseBasicParsing).StatusCode',
         'Invoke-WebRequest http://www.games.example -Proxy http://10.1.100.40:3128 -UseBasicParsing'])
    h.ok('200' in o and 'BLOCK-WEBCAT' in o, '30・31 PC2：WSA 経由でニュースは見え、ゲームはブロック')
    o = P('PC2 プロキシ AMP', 'PC2', ['Invoke-WebRequest http://dl.example/tools/invoice_2026.exe -Proxy http://10.1.100.40:3128 -OutFile C:\\Users\\admin\\Downloads\\inv_proxy.exe', 'Test-Path C:\\Users\\admin\\Downloads\\inv_proxy.exe'])
    h.ok(re.search(r'^False\s*$', o, re.M) and ('AMP' in o or 'Malware' in o or 'blocked' in o), '32 PC2：WSA 経由で悪いファイルを落とすと AMP で止まる')
    sc = J("JSON.stringify((function(){ var T=SEC(App.net.dev('secloud').cfg); return (T.comps||T.computers||[]).map(function(c){ return [c.host||c.name,c.grp||c.group]; }); })())")
    L('SE comps', sc)
    h.ok('PC2' in sc.upper() and 'TOKYO-PC' in sc, '33 PC2 が Secure Endpoint のコンピューター一覧に TOKYO-PC で出る')
    s = J("JSON.stringify((function(){ var T=SEC(App.net.dev('secloud').cfg); return (T.comps||T.computers||[]).map(function(c){ return [c.host||c.name,c.grp||c.group]; }); })())")
    L('SE computers', s)
    o = P('PC2 SE', 'PC2', ['Invoke-WebRequest http://dl.example/tools/invoice_2026.exe -OutFile C:\\Users\\admin\\Downloads\\invoice_2026.exe', 'Test-Path C:\\Users\\admin\\Downloads\\invoice_2026.exe'])
    import time
    for _ in range(5):
        tick(2)
        ev = J("JSON.stringify((SEC(App.net.dev('secloud').cfg).ev||[]).filter(function(e){ return e.pc==='PC2'&&e.type==='Quarantine'; }).map(function(e){ return e.file; }))")
        if 'invoice' in ev: break
        time.sleep(1)
    L('SE events', ev)
    h.ok(re.search(r'^False\s*$', o, re.M) and 'invoice_2026.exe' in ev and 'Could not find' not in o, '34 PC2 に悪いファイルを直接ダウンロードすると Secure Endpoint が隔離')
    m = J("JSON.stringify(App.net.data.devs.filter(function(d){ return d.mk; }).map(function(d){ return [d.label,d.mk.online,d.mk.why]; }))")
    L('Meraki', m); v = J("JSON.stringify(mkState(App.net).vpn||[])"); L('Meraki VPN', v)
    h.ok(m.count('true') == 3 and '"up":true' in v, '35 Meraki の 3 台がオンライン、Auto VPN')
    o = P('NGY-PC1', 'NGY-PC1', ['curl https://10.10.10.11', 'ping 10.1.10.1', 'curl https://192.0.2.2'])
    sg = o.split('ping 10.1.10.1')
    h.ok('<title>' in sg[0] and o_ping_ok(o, ['10.1.10.1']) and '<title>' in sg[1], '36 NGY-PC1 から DC-APP1（HTTPS）・本社・インターネット')
    IOS('CORE export sna', 'CORE-9400', ['clear flow monitor name MON-USER force-export']); tick(2)
    sn = J("JSON.stringify((function(){ var T=SNAC(App.net.dev('sna').cfg); return {flows:T.flows.length, exp:T.exp}; })())")
    L('SNA flows', sn)
    h.ok('"flows":0' not in sn and '"CORE-9400"' in sn, '37 SNA に CORE-9400 からのフローが届く')
    o = P('PC2 SSH to DC', 'PC2', ['Test-NetConnection 10.10.10.11 -Port 22'])
    IOS('CORE export', 'CORE-9400', ['clear flow monitor name MON-USER force-export']); tick(2)
    a = J("JSON.stringify((function(){ var S=SNAC(App.net.dev('sna').cfg); return {al:(S.alarms||[]).map(function(x){ return x.type+'|'+(x.name||'')+'|'+(x.src||''); }), devs:Object.keys(S.devs||{})}; })())")
    L('SNA', a)
    h.ok('SSH-to-DC' in a, '38 SNA に Custom Security Event SSH-to-DC のアラーム')
    t = J("JSON.stringify((function(){ var S=TEC(App.net.dev('tecloud').cfg); return {ag:S.agents.map(function(a){ return a.name+':'+a.on; }), res:S.res}; })())")
    L('TE', t[:3000])
    tj = json.loads(t)
    ok39 = all((tj['res'].get('DC-APP') or {}).get(a, {}).get('loss') == 0 for a in ['te-agt-hq', 'ngy-agt'])
    h.ok('te-agt-hq:true' in t and 'ngy-agt:true' in t and ok39 and (tj['res'].get('PUBLIC-WEB') or {}).get('Tokyo, Japan', {}).get('avail') == 100, '39・40 ThousandEyes：2 台が Online、DC-APP は Loss 0%、PUBLIC-WEB は 100%')
if 'fault' in only:
    def reopen(): h.tpl('odai255'); tick(2)
    reopen()
    IOS('20 switchover', 'CORE-9400', ['redundancy force-switchover']); tick(2)
    o = P('20 PC1', 'PC1', ['curl https://10.10.10.11', 'ping 10.100.1.11'])
    h.ok('title' in o and o_ping_ok(o, ['10.100.1.11']), '20 CORE-9400 の SSO 切り替えのあとも PC1 から DC と AWS')
    J("(function(){ App.net.stackMemberPower(__T.dev('FL-STK').id,1,false); App.net.recompute(); return 1; })()"); tick(2)
    o = P('21 ADM1', 'ADM1', ['ping 10.1.99.50'])
    h.ok(o_ping_ok(o, ['10.1.99.50']), '21 FL-STK のメンバー 1 を止めても ADM1 から OPS1 に届く')
    reopen()
    power(h, 'WEB1', False); tick(2)
    o = P('22 EXT-WEB', 'EXT-WEB', ['curl https://203.0.113.5', 'curl https://203.0.113.5'])
    h.ok('WEB2' in o and 'WEB1' not in o.replace('curl', ''), '22 WEB1 を止めると WEB2 だけが応答')
    power(h, 'WEB1', True)
    IOS('23 shut tun1', 'HQ-WAN', ['configure terminal', 'interface Tunnel1', 'shutdown', 'end']); tick(2); bgp_hold_expire(h); tick(2)
    o = P('23 PC1', 'PC1', ['ping 10.100.1.11'])
    h.ok(o_ping_ok(o, ['10.100.1.11']), '23 TGW1 のトンネルを 1 本止めても AWS に届く')
    reopen()
    power(h, 'HQ-WAN', False); tick(2); bgp_hold_expire(h); tick(2)
    o = P('24 PC1', 'PC1', ['curl https://10.10.10.11', 'ping 10.100.1.11'])
    h.ok('title' in o and not o_ping_ok(o, ['10.100.1.11']), '24 HQ-WAN を止めると DC は続き、AWS には届かない')
    reopen()
    J("(function(){ var d=App.net.dev('c8kv1'); var A=null; App.net.data.devs.forEach(function(x){ if(x.aws&&x.aws.enis) Object.keys(x.aws.enis).forEach(function(k){ var E=x.aws.enis[k]; if(k==='eni2') E.sdc=true; }); }); App.net.recompute(); return 1; })()")
    o = P('25 APP-AWS', 'APP-AWS', ['curl -s -k --max-time 5 https://192.0.2.2 | head -1'])
    L('25 enis', J("JSON.stringify(App.net.data.devs.filter(function(x){ return x.aws&&x.aws.enis; }).map(function(x){ return [x.id,Object.keys(x.aws.enis).map(function(k){ var E=x.aws.enis[k]; return k+':'+E.ip+':'+E.sdc; })]; }))"))
    h.ok('EXT' not in o, '25 C8KV1 の送信元/送信先チェックを有効にすると APP-AWS から外に出られない')
    reopen()
    power(h, 'HQ-MX', False); tick(3); J("(function(){ mkSync(App.net); teSync(App.net); return 1; })()"); tick(2)
    o = P('41 NGY-PC1', 'NGY-PC1', ['curl https://10.10.10.11', 'curl https://192.0.2.2'])
    t = J("JSON.stringify(TEC(App.net.dev('tecloud').cfg).res['DC-APP'])"); L('41 TE', t)
    seg = o.split('curl https://192.0.2.2')
    h.ok('title' not in seg[0] and 'title' in seg[1] and '"loss":100' in t, '41 HQ-MX を止めると NGY-PC1 から DC には届かず（インターネットは続く）、TE の DC-APP で ngy-agt が Loss 100%')
    power(h, 'HQ-MX', True)
open(os.path.join(OUTD, 't_sougou.txt'), 'w', encoding='utf8').write('\n\n'.join(log))
h.done()
