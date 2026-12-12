"""変更課題：仮想化・コンテナ・自動化（108〜113）。完成形は tsSv2Base。出力は out/henkou/<お題>.txt
   1 回に 1 つのお題（python3 henkou_virt.py 108）。"""
import sys, os, re, time; sys.path.insert(0, '.')
from ftlib import *
no = int(sys.argv[1])
OUTD = "/home/claude/lab/out/henkou"; os.makedirs(OUTD, exist_ok=True)
h = H(); open_snap(h, 'tsSv2Base', str(no)); R = h.run
log = []; ok = False
if no == 108:
    # Host Client の「設定の編集」で web02 のネットワーク アダプタを VM-DMZ に（画面と同じ処理を呼ぶ）
    o0 = R('ADM01', ['ping -c 1 -W 1 10.108.20.12; echo rc=$?'])
    h.js("(function(){ const N=App.net; const id=N.data.devs.find(function(d){return d.label==='ESXI01'}).id; return hvEsxiOp(N,id,'vmEdit',{vm:'web02',net:'VM-DMZ'}).ok; })()")
    o1 = R('ADM01', ['ping -c 1 -W 1 10.108.20.12; echo rc=$?'])
    o2 = R('web02', ['nmcli con mod eth0 ipv4.addresses 10.108.30.12/24 ipv4.gateway 10.108.30.1', 'nmcli con up eth0', 'ip -4 -br addr show eth0', 'ip route'])
    o3 = R('ADM01', ['ping -c 2 -W 1 10.108.30.12; echo rc=$?', 'ssh root@10.108.10.20', 'esxcli network vswitch standard portgroup list', 'exit'], ['VMware1!'])
    log += ['（設定の編集の前）\n' + o0, '（web02 のネットワーク アダプタを VM-DMZ にした直後。IP はまだ VLAN 20 のまま）\n' + o1, o2, o3]
    ok = 'rc=0' in o0 and 'rc=1' in o1 and 'rc=0' in o3 and re.search(r'VM-DMZ\s+vSwitch0\s+1\s+30', o3) is not None
if no == 109:
    o = R('ADM01', ['ssh root@10.109.10.20', 'qm clone 9000 103 --name web03 --full 1', 'qm set 103 --ipconfig0 ip=10.109.20.13/24,gw=10.109.20.1 --onboot 1 --startup order=3',
                    'qm config 103', 'qm start 103', 'qm list', 'exit'], ['Proxmox#1'])
    o2 = R('ADM01', ['ping -c 1 -W 1 10.109.20.13; echo rc=$?'])
    log += [o, o2]; ok = 'vm-103-disk-0' in o and 'order=3' in o and 'rc=0' in o2 and 'base-9000' not in o.split('qm config')[1].split('qm start')[0]
if no == 110:
    o = R('DK01', ['docker ps --filter name=web', 'docker stop web', 'docker rm web',
                   'docker run -d --name web --restart unless-stopped -p 8088:80 -v /srv/www:/usr/share/nginx/html:ro nginx:1.27', 'docker ps --filter name=web'])
    o2 = R('CL01', ['curl -s http://10.110.10.10:8088/', 'curl -s -o /dev/null -w "%{http_code}\\n" http://10.110.10.10:8080/; echo rc=$?', 'curl -s http://10.110.10.10/ | head -3'])
    o3 = R('DK01', ['sudo reboot']); time.sleep(3)
    o4 = R('DK01', ['docker ps --filter name=web'], fresh=True)
    log += [o, o2, o4]; ok = '0.0.0.0:8088->80' in o and 'static site on DK01' in o2 and 'rc=7' in o2 and '000' in o2 and '8088->80' in o4
if no == 111:
    o = R('WEB01', ["sed -i 's/^SERVICES=\"httpd sshd crond\"/SERVICES=\"httpd sshd crond chronyd\"/' /usr/local/bin/svc-check.sh", 'grep ^SERVICES /usr/local/bin/svc-check.sh',
                    'systemctl stop chronyd', '/usr/local/bin/svc-check.sh; echo rc=$?', 'tail -4 /var/log/svc-check.log', 'systemctl is-active chronyd', '/usr/local/bin/svc-check.sh; echo rc=$?'])
    log += [o]; ok = 'NG chronyd -> start' in o and re.search(r'rc=1[\s\S]*rc=0', o) is not None
if no == 112:
    o0 = R('K8S-CP', ['kubectl -n shop get deploy shop-web'])
    o = R('K8S-CP', ["sed -i 's/APP_MODE: production/APP_MODE: maintenance/' /root/k8s/shop.yaml", 'grep APP_MODE /root/k8s/shop.yaml', 'kubectl apply -f /root/k8s/shop.yaml',
                     'P=$(kubectl -n shop get pods -l app=shop-web -o name | head -1); echo $P; kubectl -n shop exec $P -- printenv APP_MODE',
                     'kubectl -n shop rollout restart deployment shop-web', 'kubectl -n shop rollout status deployment shop-web', 'kubectl -n shop get pods -l app=shop-web',
                     'P=$(kubectl -n shop get pods -l app=shop-web -o name | head -1); echo $P; kubectl -n shop exec $P -- printenv APP_MODE'])
    o2 = R('CL01', ['curl -s http://10.112.10.11:30080/'])
    log += [o0, o, o2]
    tail = o.split('rollout restart')[1]
    ok = 'maintenance' in tail and 'production' in o.split('rollout restart')[0].split('printenv APP_MODE')[-1] and 'Minato Shop' in o2
if no == 113:
    o = R('OPS01', ['cd /root/ansible', 'mkdir -p host_vars', "echo 'site_title: Minato Branch' > host_vars/web02.yml", 'cat group_vars/web.yml host_vars/web02.yml', 'ansible-playbook site.yml', 'ansible-playbook site.yml | tail -4'])
    o2 = R('CL01', ['curl -s http://10.113.10.11:8080/', 'curl -s http://10.113.10.12:8080/'])
    log += [o, o2]
    ok = 'Minato Branch' in o2.split('10.113.10.12')[1] and 'Minato Corp' in o2.split('10.113.10.12')[0] and re.search(r'web02\s+: ok=\d+\s+changed=0', o.split('tail -4')[1]) is not None
print(no, 'OK' if ok else 'NG')
open(os.path.join(OUTD, '%d.txt' % no), 'w', encoding='utf8').write('\n\n=====\n\n'.join(log))
