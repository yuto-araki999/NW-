"""お題 137 の完成形（AWS との VPN を 2 台で二重化）を解答例どおりに組み、out/snap/odai4.json に書き出す。
   AWS コンソールの操作は、画面と同じデータ（VPC の aws）と関数（awsNewVpn・awsCgwConfig）で行う"""
import sys, os, json, re, time; sys.path.insert(0, '.')
from ftlib import *
from ansparse import blocks
h = H(); h.tpl('odai4')
C = ['netadmin', 'Minato#Adm1n', 'Minato#En4ble']
B = [(lab, b) for lab, b in blocks(4)]
def blk(prefix): return [b for lab, b in B if lab.startswith(prefix)][0]
log = []
def CF(d, lines): log.append(h.run(d, ['', 'enable', 'configure terminal'] + lines + ['end'], C))
CF('HQ-CORE', blk('HQ-CORE：')); CF('HQ-CGW1', blk('HQ-CGW1（まず')); CF('HQ-CGW2', blk('HQ-CGW2（まず'))
for d, cmd in [('PC1', 'ipconfig 10.1.10.10 255.255.255.0 10.1.10.1'), ('ADM1', 'ipconfig 10.1.99.100 255.255.255.0 10.1.99.1'), ('EXT', 'ipconfig 192.0.2.6 255.255.255.252 192.0.2.5')]:
    log.append(h.run(d, [cmd]))
r = h.js("""(function(){ const N=App.net, A=N.dev('vpc1').aws; A.name='prod-vpc'; A.cidr='10.100.0.0/16';
  A.subnets=[{id:'subnet-1',name:'app-a',cidr:'10.100.1.0/24',az:0,rt:null},{id:'subnet-2',name:'app-c',cidr:'10.100.2.0/24',az:1,rt:null}]; N.recompute();
  A.enis.eni1.subnet='subnet-1'; A.enis.eni1.ip=null; A.enis.eni2.subnet='subnet-2'; A.enis.eni2.ip=null;
  A.seq=Math.max(A.seq||1,2)+1; const sid='sg-'+A.seq;
  A.sgs.push({id:sid,name:'app-sg',rules:[{proto:'icmp',port:'',src:'10.1.0.0/16'},{proto:'tcp',port:'22',src:'10.1.99.0/24'},{proto:'tcp',port:'443',src:'10.1.0.0/16'}]});
  A.enis.eni1.sgs=[sid]; A.enis.eni2.sgs=[sid]; A.rts[0].prop=true; N.recompute();
  const v1=N.awsNewVpn('vgw1','203.0.113.10',65001), v2=N.awsNewVpn('vgw1','198.51.100.10',65001); N.recompute();
  return JSON.stringify({c1:N.awsCgwConfig('vgw1',v1.id),c2:N.awsCgwConfig('vgw1',v2.id)}); })()""")
cfg = json.loads(r)
for d, key, gw in [('HQ-CGW1', 'c1', '203.0.113.9'), ('HQ-CGW2', 'c2', '198.51.100.9')]:
    L = [l for l in cfg[key] if not l.startswith('!')]
    outs = []; peers = []
    for l in L:
        m = re.match(r'\s*tunnel destination (\S+)', l)
        if m and m.group(1) not in outs: outs.append(m.group(1))
        m = re.match(r'\s*neighbor (169\.254\.\S+) remote-as', l)
        if m and m.group(1) not in peers: peers.append(m.group(1))
    L2 = [l for l in L if not re.match(r'\s*network ', l)]
    CF(d, L2)
    add = blk(d + '（追加分')
    add = [x.replace('＜AWS 外側 1＞', outs[0]).replace('＜AWS 外側 2＞', outs[1]).replace('＜トンネル 1 の相手＞', peers[0]).replace('＜トンネル 2 の相手＞', peers[1]) for x in add]
    CF(d, [x for x in add if x not in ('end', 'clear ip bgp * soft')])
    log.append(h.run(d, ['clear ip bgp * soft', 'write memory']))
    log.append('## %s outs=%s peers=%s' % (d, outs, peers))
time.sleep(2)
log.append(h.run('HQ-CGW1', ['show ip bgp summary', 'show ip bgp']))
log.append(h.run('HQ-CORE', ['show ip route 10.100.0.0']))
log.append(h.run('PC1', ['ping 10.100.1.10', 'ping 10.100.2.10', 'tracert 10.100.1.10']))
txt = '\n'.join(log); open('/home/claude/lab/out/henkou/build4.log', 'w').write(txt); print(txt[-4500:])
snap = json.loads(h.js("JSON.stringify(App.net.data)")); snap.pop("notes", None)
json.dump(snap, open('/home/claude/lab/out/snap/odai4.json', 'w'), ensure_ascii=False, separators=(",", ":"))
