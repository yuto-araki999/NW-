"""お題 279〜284（運用で起きること）の確認。解答例の手順をサンドボックスで流す。出力は out/v43/t_ops.txt"""
import os, sys, json, re, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
log = []
h = H(); J = h.js
EN = 'Minato#En4ble'
def R(d, c, a=None):
    o = h.run(d, c if isinstance(c, list) else [c], a or []); log.append('### %s %s\n%s' % (d, c, o[-3000:])); return o
def CFG(d, lines):
    return R(d, ['', 'enable', 'configure terminal'] + lines + ['end'], [EN])
def EX(d, lines):
    return R(d, ['', 'enable'] + lines, [EN])
def poll():
    J("App.net.zbxPoll('zbx1',true),1")
def probs():
    poll(); return json.loads(J("JSON.stringify(zbxRt(App.net,'zbx1').prob.filter(function(p){ return !p.end; }).map(function(p){ return [p.hname,p.name,p.sev,p.maint||null]; }))"))
def alog():
    return json.loads(J("JSON.stringify((zbxRt(App.net,'zbx1').alog||[]).map(function(e){ return [e.host,e.kind,e.status,e.pname]; }))"))
def chk(tid):
    return json.loads(J("(function(){ const T=TEMPLATES.find(function(t){ return t.id==='%s'; }); return JSON.stringify(T.tsCheck(App.net)); })()" % tid))
def allok(tid, label):
    c = chk(tid); h.ok(all(x[1] for x in c), label, json.dumps(c, ensure_ascii=False))
def zset(name, patch):
    J("App.net.zbxSetHost('zbx1',%s,%s),1" % (json.dumps(name), json.dumps(patch, ensure_ascii=False)))
def pw(label, on):
    power(h, label, on); time.sleep(0.3)
SNMP = ['access-list 99 permit 10.55.100.10', 'snmp-server community Minato#Mon RO 99', 'snmp-server location Tokyo-HQ', 'snmp-server contact netops@minato.local', 'snmp-server ifindex persist']
DEVS = ['HQ-WAN', 'HQ-CORE1', 'HQ-CORE2', 'HQ-ACC1', 'HQ-ACC2', 'BR-RTR', 'BR-SW']
HOSTS = [["HQ-WAN","10.55.255.1","snmp","本社",None],["HQ-CORE1","10.55.99.2","snmp","本社",None],["HQ-CORE2","10.55.99.3","snmp","本社",None],["HQ-ACC1","10.55.99.11","snmp","本社",None],["HQ-ACC2","10.55.99.12","snmp","本社",None],
  ["BR-RTR","10.56.255.1","snmp","支店","HQ-WAN"],["BR-SW","10.56.10.2","snmp","支店","BR-RTR"],["SRV1","10.55.100.20","none","サーバー",None],["MAIL1","10.55.100.25","none","サーバー",None],["ZBX1","10.55.100.10","agent","サーバー",None]]

# ---------------- 279 ----------------
h.tpl('odai279')
for d in DEVS:
    CFG(d, SNMP if not d.startswith('BR') else [x.replace('Tokyo-HQ', 'Osaka-BR') for x in SNMP])
for x in HOSTS:
    tpl = ["icmp", "ios-snmp"] if x[2] == "snmp" else ["icmp", "linux-agent"] if x[2] == "agent" else ["icmp"]
    r = J("JSON.stringify(App.net.zbxAddHost('zbx1',%s))" % json.dumps({"name": x[0], "ip": x[1], "iface": x[2], "comm": "Minato#Mon", "tpl": tpl}))
    zset(x[0], {"grp": x[3], "parent": x[4], "macros": {"{$SNMP_COMMUNITY}": "Minato#Mon"} if x[2] == "snmp" else {}})
J("(function(){ const D=zbxX(zbxDb(lxOf(App.net.dev('zbx1')))); D.media={smtp:'10.55.100.25',port:25,helo:'minato.local',from:'zabbix@minato.local',on:true}; D.users=[{name:'ops',email:'ops@minato.local',sev:[0,1,2,3,4,5],on:true}]; D.actions=[{id:D.aseq++,name:'障害を運用担当に通知',minSev:3,grp:null,users:['ops'],recovery:true,on:true}]; return 1; })()")
poll(); time.sleep(5.2)
p = probs(); h.ok(p == [], '279 登録した直後：障害なし', json.dumps(p, ensure_ascii=False))
av = json.loads(J("(function(){ const N=App.net, R=zbxRt(N,'zbx1'), D=zbxDb(lxOf(N.dev('zbx1'))); return JSON.stringify(D.hosts.map(function(H){ return [H.name,(R.st[H.id]||{}).avail]; })); })()"))
h.ok(all(all(v.values()) for n, v in av), '279 10 台とも ICMP・SNMP・エージェントが緑', json.dumps(av, ensure_ascii=False))
o = R('ZBX1', 'snmpwalk -v2c -c Minato#Mon 10.55.99.2 system')
h.ok('HQ-CORE1' in o, '279 ZBX1 から snmpwalk で HQ-CORE1 の system が読める', o[-800:])
o = R('ZBX1', 'snmpwalk -v2c -c Minato#Mon 10.55.99.2 system') ;
o2 = R('MAIL1', 'snmpwalk -v2c -c Minato#Mon 10.55.99.2 system')
pw('PC2', False); poll(); time.sleep(5.2); p = probs()
h.ok(any(x[0] == 'HQ-ACC1' and 'Fa0/2' in x[1] and 'Link down' in x[1] for x in p), '279 PC2 の電源を切る → HQ-ACC1 Fa0/2 の Link down（Average）', json.dumps(p, ensure_ascii=False))
a = alog(); h.ok(any(e[0] == 'HQ-ACC1' and e[1] == 'problem' and e[2] == 'Sent' for e in a), '279 アクションログ：ops へ Sent', json.dumps(a, ensure_ascii=False))
pw('PC2', True); time.sleep(5.2); p = probs(); a = alog()
h.ok(not any('Fa0/2' in x[1] for x in p) and any(e[1] == 'recovery' and e[2] == 'Sent' for e in a), '279 PC2 を戻す → 解決・復旧のメール Sent', json.dumps([p, a], ensure_ascii=False))
CFG('CARRIER', ['interface GigabitEthernet0/1', ' shutdown']); time.sleep(5.2); poll(); time.sleep(5.2); p = probs()
h.ok(any(x[0] == 'BR-RTR' and 'ICMP' in x[1] for x in p) and not any(x[0] == 'BR-SW' for x in p), '279 依存：キャリアが止まると BR-RTR だけ（BR-SW は出ない）', json.dumps(p, ensure_ascii=False))
CFG('CARRIER', ['interface GigabitEthernet0/1', ' no shutdown']); time.sleep(5.2); poll(); time.sleep(5.2)
p = probs(); h.ok(p == [], '279 キャリアが戻る → 障害なし', json.dumps(p, ensure_ascii=False))
J("(function(){ const now=Date.now(); return JSON.stringify(App.net.zbxAddMaint('zbx1',{name:'PC1 の交換',from:now-60000,to:now+3600000,hosts:['HQ-ACC1']})); })()")
n0 = len(alog()); pw('PC1', False); poll(); time.sleep(5.2); p = probs(); a = alog()
h.ok(any(x[0] == 'HQ-ACC1' and x[3] for x in p) and len(a) == n0, '279 メンテナンス中：障害は出る（メンテナンス中の印）がメールは出ない', json.dumps([p, a[n0:]], ensure_ascii=False))
pw('PC1', True); time.sleep(5.2); poll()
o = EX('HQ-CORE1', ['show running-config | include snmp-server|access-list 99'])
h.ok('snmp-server community Minato#Mon RO 99' in o, '279 show running-config に SNMP の設定', o[-600:])

# ---------------- 280 ----------------
h.tpl('odai280'); poll()
o = R('ZBX1', 'true'); H0 = json.loads(J("JSON.stringify(zbxDb(lxOf(App.net.dev('zbx1'))).hosts.filter(function(x){ return !x.on; }).map(function(x){ return x.name; }))"))
h.ok(H0 == ['BR-SW'], '280 点検①：Zabbix のホストで BR-SW が無効のまま', json.dumps(H0))
o = EX('HQ-WAN', ['show logging | include LOGIN_FAILED']); h.ok(o.count('LOGIN_FAILED') >= 12 and '10.55.10.12' in o, '280 点検②：HQ-WAN に夜中 2 時のログイン失敗 12 回（10.55.10.12）', o[-900:])
o = EX('HQ-ACC1', ['show interfaces status err-disabled']); h.ok('Fa0/6' in o and 'bpduguard' in o, '280 点検③：HQ-ACC1 Fa0/6 が err-disabled（bpduguard）', o[-500:])
o = EX('HQ-CORE1', ['show standby brief']); h.ok(re.search(r'Vl10\s+10\s+100 P Standby', o) is not None, '280 点検④：Vlan10 だけ HQ-CORE1 が Standby（priority 100）', o[-700:])
o = EX('BR-RTR', ['show ntp status']); h.ok('unsynchronized' in o, '280 点検⑤：BR-RTR の時刻が同期していない', o[-500:])
o = EX('BR-RTR', ['show running-config | include ntp server']); h.ok('10.55.255.11' in o, '280 点検⑤：ntp server が 10.55.255.11（打ちまちがい）', o[-300:])
o = EX('BR-RTR', ['show archive config differences nvram:startup-config system:running-config']); h.ok('+ip access-list extended TEST-TMP' in o, '280 点検⑥：BR-RTR に保存していない変更（TEST-TMP）', o[-500:])
# 直す
zset('BR-SW', {"on": True})
J("(function(){ const N=App.net, l=N.linkAt('acc1','FastEthernet0/6'); if(l) N.removeLink(l.id); N.recompute(); return 1; })()")
CFG('HQ-ACC1', ['interface FastEthernet0/6', ' shutdown', ' no shutdown'])
CFG('HQ-CORE1', ['interface Vlan10', ' standby 10 priority 110'])
CFG('BR-RTR', ['no ntp server 10.55.255.11', 'ntp server 10.55.255.1', 'no ip access-list extended TEST-TMP'])
EX('BR-RTR', ['write memory'])
time.sleep(1)
o = EX('HQ-CORE1', ['show standby brief']); h.ok(re.search(r'Vl10\s+10\s+110 P Active', o) is not None, '280 直したあと：Vlan10 も HQ-CORE1 が Active', o[-700:])
o = EX('BR-RTR', ['show archive config differences nvram:startup-config system:running-config']); h.ok('No changes were found' in o, '280 直したあと：BR-RTR の差分なし', o[-300:])
o = EX('HQ-ACC1', ['show interfaces status err-disabled']); h.ok('Fa0/6' not in o, '280 直したあと：err-disabled なし', o[-300:])
J("(function(){ if(window.__T&&__T.adv) __T.adv(300000); return 1; })()")
o = EX('BR-RTR', ['show ntp status']); h.ok(' synchronized' in o or 'Clock is synchronized' in o, '280 直したあと：BR-RTR の時刻が同期', o[-400:])

# ---------------- 281 ----------------
h.tpl('odai281')
R('ZBX1', ["cat > /etc/rsyslog.d/remote.conf <<'EOF'", 'module(load="imudp")', 'input(type="imudp" port="514")', 'template(name="RemoteLogs" type="string" string="/var/log/remote/%FROMHOST-IP%.log")', "if $fromhost-ip != '127.0.0.1' then ?RemoteLogs", '& stop', 'EOF',
           'rsyslogd -N1', 'systemctl restart rsyslog', 'firewall-cmd --add-service=syslog --permanent', 'firewall-cmd --reload'])
LOGC = lambda src: ['service timestamps log datetime msec localtime show-timezone', 'service sequence-numbers', 'logging buffered 64000 informational', 'logging trap informational', 'logging source-interface ' + src, 'logging host 10.55.100.10']
for d in DEVS:
    src = 'Loopback0' if d in ('HQ-WAN', 'BR-RTR') else 'Vlan1' if d == 'BR-SW' else 'Vlan99'
    CFG(d, LOGC(src) + (['line vty 0 4', ' login local', ' transport input ssh', 'login on-failure log', 'ip ssh version 2'] if d == 'HQ-WAN' else []))
pw('PRN1', False); time.sleep(0.5); pw('PRN1', True); time.sleep(0.5)
pw('HQ-CORE1', False); time.sleep(1); pw('HQ-CORE1', True); time.sleep(1)
o = R('ZBX1', ['ls /var/log/remote/', 'cat /var/log/remote/10.55.99.12.log'])
h.ok('10.55.99.12.log' in o and re.search(r'\d{6}: \*?\w{3} +\d+ \d\d:\d\d:\d\d\.\d{3} JST: %LINK-3-UPDOWN: Interface FastEthernet0/5, changed state to down', o) is not None, '281 ZBX1：HQ-ACC2 のログに番号・ミリ秒・JST 付きの LINK-3-UPDOWN', o[-1500:])
o = R('ZBX1', ['grep -h "HSRP\\|OSPF\\|LINK-3" /var/log/remote/*.log'])
h.ok('%HSRP-5-STATECHANGE' in o and '%OSPF-5-ADJCHG' in o, '281 HQ-CORE1 を止めると HQ-CORE2 の HSRP と HQ-WAN の OSPF のログ', o[-2500:])
o = R('ZBX1', ['ls /var/log/remote/'])
h.ok('10.55.99.2.log' in o and '10.55.255.1.log' in o, '281 送信元ごとのファイル（HQ-CORE1 は Vlan99、HQ-WAN は Loopback0 のアドレス）', o[-600:])
o = EX('HQ-CORE2', ['show logging | include HSRP'])
h.ok(re.search(r'^\d{6}: ', o.split('HSRP')[0].split('\n')[-1] if 'HSRP' in o else '', re.M) is not None or re.search(r'\d{6}: .*HSRP', o) is not None, '281 show logging にも同じ番号', o[-800:])


# ---------------- 282〜284 障害対応 ----------------
def ts(tid):
    h.tpl(tid); poll(); time.sleep(5.2); poll()
    c = chk(tid); h.ok(not all(x[1] for x in c), '%s 開いた直後は確認が通らない（障害が入っている）' % tid, json.dumps(c, ensure_ascii=False))
def settle(n=2):
    for i in range(n): time.sleep(5.2); poll()

ts('ts282_1'); p = probs()
h.ok(sorted(x[0] for x in p) == ['BR-RTR', 'BR-SW'], '282-1 症状：BR-RTR と BR-SW が同時に High', json.dumps(p, ensure_ascii=False))
o = EX('HQ-WAN', ['show ip ospf neighbor', 'ping 172.16.55.2', 'ping 172.16.55.6']); h.ok('!!!!' in o.split('ping 172.16.55.6')[0] and '.....' in o.split('ping 172.16.55.6')[1], '282-1 切り分け：CARRIER（172.16.55.2）までは届き、BR-RTR（172.16.55.6）に届かない', o[-1200:])
CFG('CARRIER', ['interface GigabitEthernet0/1', ' no shutdown'])
zset('BR-SW', {"parent": "BR-RTR"}); zset('BR-RTR', {"parent": "HQ-WAN"}); settle()
allok('ts282_1', '282-1 直したあと：確認がすべて OK'); h.ok(probs() == [], '282-1 障害が解決', json.dumps(probs(), ensure_ascii=False))

ts('ts282_2'); p = probs()
h.ok(len(p) == 7 and sum(1 for x in p if 'Link down' in x[1]) == 6, '282-2 症状：HQ-CORE1 の High と Link down 6 件', json.dumps(p, ensure_ascii=False))
o = R('PC1', 'ping 10.55.100.20'); h.ok('Reply from' in o, '282-2 利用者（PC1 → SRV1）は使えている（HSRP で HQ-CORE2）', o[-500:])
o = EX('HQ-CORE2', ['show standby brief']); h.ok(o.count('Active  local') == 3, '282-2 HQ-CORE2 が 3 つの VLAN で Active', o[-600:])
pw('HQ-CORE1', True); time.sleep(2); settle(3)
allok('ts282_2', '282-2 HQ-CORE1 を戻したあと：確認がすべて OK')

ts('ts282_3'); p = probs()
h.ok(len(p) == 7 and all('No SNMP' in x[1] for x in p), '282-3 症状：7 台に No SNMP data collection', json.dumps(p, ensure_ascii=False))
o = R('ZBX1', ['snmpget -v2c -c Minato#Mon 10.55.99.2 sysName.0', 'snmpget -v2c -c Minato#Mon2 10.55.99.2 sysName.0'])
h.ok('Timeout' in o and 'HQ-CORE1' in o, '282-3 切り分け：古い community は Timeout、新しい community は答える', o[-800:])
for x in HOSTS:
    if x[2] == 'snmp': zset(x[0], {"macros": {"{$SNMP_COMMUNITY}": "Minato#Mon2"}})
settle(); allok('ts282_3', '282-3 Zabbix の {$SNMP_COMMUNITY} を直したあと：確認がすべて OK'); h.ok(probs() == [], '282-3 障害が解決', json.dumps(probs(), ensure_ascii=False))

ts('ts282_4'); p = probs()
h.ok(sorted(x[0] for x in p) == ['HQ-ACC1', 'HQ-ACC2', 'HQ-CORE1', 'HQ-CORE2', 'HQ-WAN'], '282-4 症状：本社の 5 台が High（支店は依存で出ない、SRV1・MAIL1 は出ない）', json.dumps(p, ensure_ascii=False))
o = R('PC1', 'ping 10.55.255.1'); h.ok('Reply from' in o, '282-4 切り分け：PC1 から HQ-WAN には届く', o[-400:])
o = R('ZBX1', ['ip route']); h.ok('default via 10.55.100.254' in o, '282-4 切り分け：ZBX1 のデフォルトゲートウェイが 10.55.100.254', o[-400:])
R('ZBX1', ['nmcli con mod eth0 ipv4.gateway 10.55.100.1', 'nmcli con up eth0', 'ip route']); settle(2)
allok('ts282_4', '282-4 ゲートウェイを直したあと：確認がすべて OK')

ts('ts283_1')
sp = json.loads(J("JSON.stringify(zbxAllProb(zbxDb(lxOf(App.net.dev('zbx1'))),zbxRt(App.net,'zbx1')).map(function(p){ return [p.hname,p.name,p.maint||null]; }))"))
sl = json.loads(J("JSON.stringify(zbxAllLog(zbxDb(lxOf(App.net.dev('zbx1'))),zbxRt(App.net,'zbx1')).map(function(e){ return [e.host,e.kind,e.status]; }))"))
h.ok(len(sl) == 6, '283-1 症状：きのうのメールが 6 通（アクションログ）', json.dumps(sl, ensure_ascii=False))
J("(function(){ const a=opsDay(0,22), b=opsDay(1,0); return JSON.stringify(App.net.zbxAddMaint('zbx1',{name:'HQ-ACC1 の交換',from:a,to:b,hosts:['HQ-ACC1','HQ-CORE1','HQ-CORE2']})); })()")
allok('ts283_1', '283-1 今夜のメンテナンス（HQ-ACC1 と相手の HQ-CORE1・2）を入れたあと：確認がすべて OK')
J("(function(){ const now=Date.now(); return JSON.stringify(App.net.zbxAddMaint('zbx1',{name:'リハーサル',from:now-60000,to:now+600000,hosts:['HQ-ACC1','HQ-CORE1','HQ-CORE2']})); })()")
n0 = len(alog()); pw('HQ-ACC1', False); settle(); p = probs(); a = alog()
h.ok(len(p) >= 3 and all(x[3] for x in p) and len(a) == n0, '283-1 リハーサル：HQ-ACC1 を止めても、出る障害はすべてメンテナンス中でメールなし', json.dumps([p, a[n0:]], ensure_ascii=False))
pw('HQ-ACC1', True); settle(2)

ts('ts283_2')
pw('SRV1', False); settle(); a = alog(); p = probs()
h.ok(any(x[0] == 'HQ-ACC2' and 'Fa0/1' in x[1] for x in p) and not any(e[0] == 'HQ-ACC2' for e in a), '283-2 再現：SRV1 を外すと Link down は出るが、メールは SRV1 の High だけ', json.dumps([p, a], ensure_ascii=False))
pw('SRV1', True); settle()
J("(function(){ const D=zbxDb(lxOf(App.net.dev('zbx1'))); D.actions.forEach(function(a){ a.minSev=3; }); return 1; })()")
allok('ts283_2', '283-2 アクションの深刻度を Average 以上に戻したあと：確認がすべて OK')
pw('SRV1', False); settle(); a = alog()
h.ok(any(e[0] == 'HQ-ACC2' and e[1] == 'problem' and e[2] == 'Sent' for e in a), '283-2 直したあと：Link down（Average）もメールが届く', json.dumps(a, ensure_ascii=False))
pw('SRV1', True); settle()

ts('ts283_3')
n = json.loads(J("JSON.stringify(zbxAllProb(zbxDb(lxOf(App.net.dev('zbx1'))),zbxRt(App.net,'zbx1')).filter(function(p){ return /High bandwidth/.test(p.name); }).length)"))
h.ok(n >= 6, '283-3 症状：過去 7 日に毎晩の High bandwidth usage（>50%）', str(n))
mx = json.loads(J("(function(){ const D=zbxDb(lxOf(App.net.dev('zbx1'))), S=D.series['HQ-WAN|if.out[Gi0/0]']; return JSON.stringify(Math.max.apply(null,S.pts.map(function(p){ return p[1]; }))); })()"))
h.ok(6e8 <= mx <= 6.6e8, '283-3 グラフ：夜のバックアップは 600〜660 Mbps（1 Gbps の 60〜66%）', str(mx))
zset('HQ-WAN', {"macros": {"{$IF.UTIL.MAX}": ""}})
allok('ts283_3', '283-3 HQ-WAN のマクロを消して既定（90%）に戻したあと：確認がすべて OK')

ts('ts283_4')
sl = json.loads(J("JSON.stringify(zbxAllLog(zbxDb(lxOf(App.net.dev('zbx1'))),zbxRt(App.net,'zbx1')).filter(function(e){ return e.status==='Failed'; }).length)"))
h.ok(sl >= 6, '283-4 症状：アクションログに Failed が並ぶ', str(sl))
o = R('ZBX1', ['curl -v telnet://10.55.100.24:25', 'curl -v telnet://10.55.100.25:25'])
J("(function(){ const D=zbxDb(lxOf(App.net.dev('zbx1'))); D.media.smtp='10.55.100.25'; return 1; })()")
allok('ts283_4', '283-4 SMTP サーバーを MAIL1 に直したあと：確認がすべて OK')
pw('PC2', False); settle(); a = alog()
h.ok(any(e[1] == 'problem' and e[2] == 'Sent' for e in a), '283-4 直したあと：メールが Sent', json.dumps(a, ensure_ascii=False))
pw('PC2', True); settle()

ts('ts284_1'); settle(3); p = probs()
h.ok(any('High error rate' in x[1] and 'Fa0/5' in x[1] for x in p), '284-1 症状：HQ-ACC2 Fa0/5 の High error rate', json.dumps(p, ensure_ascii=False))
o = EX('HQ-ACC2', ['show interfaces FastEthernet0/5'])
h.ok('Full-duplex, 100Mb/s' in o and re.search(r'\d+ CRC', o) is not None, '284-1 切り分け：スイッチ側は 100 Mbps 全二重（固定）で CRC が増える', o[-1500:])
o = R('PRN1', 'ipconfig /all') if False else ''
CFG('HQ-ACC2', ['interface FastEthernet0/5', ' speed auto', ' duplex auto'])
EX('HQ-ACC2', ['clear counters']); time.sleep(3)
o = EX('HQ-ACC2', ['show interfaces FastEthernet0/5'])
h.ok('Full-duplex, 100Mb/s' in o and ' 0 CRC' in o, '284-1 直したあと：自動で全二重、CRC が 0 のまま', o[-1500:])
settle(3); allok('ts284_1', '284-1 直したあと：確認がすべて OK'); p = probs()
h.ok(not any('High error rate' in x[1] for x in p), '284-1 直したあと：High error rate が解決', json.dumps(p, ensure_ascii=False))

ts('ts284_2')
o = EX('HQ-CORE1', ['show etherchannel summary', 'show interfaces GigabitEthernet1/0/3 switchport', 'show running-config interface GigabitEthernet1/0/3'])
h.ok('Gi1/0/3(s)' in o and 'allowed vlan 10,99' in o, '284-2 切り分け：Gi1/0/3 が suspended、Po1 と許可 VLAN が違う', o[-2500:])
CFG('HQ-CORE1', ['interface GigabitEthernet1/0/3', ' no switchport trunk allowed vlan'])
o = EX('HQ-CORE1', ['show etherchannel summary']); h.ok('Gi1/0/2(P)' in o and 'Gi1/0/3(P)' in o, '284-2 直したあと：2 本とも (P)', o[-800:])
allok('ts284_2', '284-2 直したあと：確認がすべて OK')

ts('ts284_3')
o = R('ZBX1', ['df -h /', 'du -sh /var/log/remote', 'ls -lh /var/log/remote/', 'ls /etc/logrotate.d/'])
h.ok('/var/log/remote' in o, '284-3 切り分け：/var/log/remote が大きい', o[-1500:])
R('ZBX1', ["cat > /etc/logrotate.d/remote <<'EOF'", '/var/log/remote/*.log {', '    daily', '    rotate 14', '    compress', '    missingok', '    notifempty', '    sharedscripts', '    postrotate', '        /usr/bin/systemctl kill -s HUP rsyslog.service >/dev/null 2>&1 || true', '    endscript', '}', 'EOF',
           'logrotate -d /etc/logrotate.d/remote', 'logrotate -f /etc/logrotate.d/remote', 'ls -lh /var/log/remote/', 'df -h /'])
settle(2); allok('ts284_3', '284-3 logrotate を入れて回したあと：確認がすべて OK'); p = probs()
h.ok(not any('FS [/]' in x[1] for x in p), '284-3 直したあと：FS [/] の Warning が解決', json.dumps(p, ensure_ascii=False))

open('/home/claude/lab/out/v43/t_ops.txt', 'w').write('\n\n'.join(log))
print('errors', h.errors[:8]); h.done()
