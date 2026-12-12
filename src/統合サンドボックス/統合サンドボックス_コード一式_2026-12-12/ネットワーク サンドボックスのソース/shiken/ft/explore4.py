import sys; sys.path.insert(0,'.')
from ftlib import *
which=sys.argv[1]
h=H(); open_snap(h,'tsSv2Base',which)
P=lambda l,c,a=None,f=False: print(h.run(l,c,a,f))
if which=='108':
    P('CORE-SW',['','enable','configure terminal','interface range GigabitEthernet1/0/1 - 2','shutdown','end'])
    P('ADM01',['ping -c 2 -W 1 10.108.20.11; echo rc=$?'])
    P('CORE-SW',['configure terminal','interface range GigabitEthernet1/0/1 - 2','no shutdown','end'])
    P('ADM01',['ping -c 2 -W 1 10.108.20.11; echo rc=$?'])
if which=='109':
    P('CORE-SW',['','enable','configure terminal','interface GigabitEthernet1/0/1','shutdown','end'])
    P('ADM01',['ping -c 2 -W 1 10.109.20.11; echo rc=$?','ping -c 1 -W 1 10.109.10.20; echo rc=$?'])
    P('CORE-SW',['configure terminal','interface GigabitEthernet1/0/1','no shutdown','end'])
    P('ADM01',['ping -c 2 -W 1 10.109.20.11; echo rc=$?'])
if which=='110':
    P('DK01',['docker ps --format "{{.Names}} {{.Status}}"','docker stop blog-db-1'])
    P('CL01',['curl -s http://10.110.10.10/ | head -5'])
    P('DK01',['docker start blog-db-1','sleep 2'])
    P('CL01',['curl -s http://10.110.10.10/ | grep -o "DK01 Blog" | head -1'])
    P('DK01',['docker kill web','docker ps -a --format "{{.Names}} {{.Status}}"'])
if which=='111':
    P('WEB01',['ls -l /backup','cat /usr/local/bin/conf-backup.sh'])
    P('WEB01',['chattr +i /backup 2>&1; rm -rf /backup; touch /backup','/usr/local/bin/conf-backup.sh; echo rc=$?'])
    P('WEB01',['systemctl stop sshd crond','/usr/local/bin/svc-check.sh; echo rc=$?','tail -3 /var/log/svc-check.log','systemctl is-active sshd crond'])
if which=='112':
    P('K8S-CP',['kubectl -n shop get pods -o wide'])
    P('K8S-CP',['kubectl -n shop delete pod $(kubectl -n shop get pods -o name | head -1 | cut -d/ -f2)','kubectl -n shop get pods'])
    power(h,'K8S-W1',False)
    P('K8S-CP',['kubectl get nodes','kubectl -n shop get pods -o wide'])
    P('CL01',['curl -s -m 3 http://10.112.10.12:30080/ | head -2; echo rc=$?','curl -s -m 3 http://10.112.10.11:30080/ ; echo rc=$?'])
    P('K8S-CP',['sleep 310','kubectl get nodes','kubectl -n shop get pods -o wide'])
    power(h,'K8S-W1',True)
    P('K8S-CP',['kubectl get nodes'])
if which=='113':
    power(h,'WEB02',False)
    P('OPS01',['cd /root/ansible','ansible-playbook site.yml | tail -8'])
    power(h,'WEB02',True)
    P('OPS01',['ansible-playbook site.yml | tail -5'])
if which=='107':
    P('UBU01',['reboot'])
    P('UBU01',['ip -4 addr show | grep 10.107','systemctl is-active apache2','ufw status | head -5'],None,True)
    P('CL01',['curl -s http://10.107.10.21/ | head -2'])
    P('UBU01',['systemctl stop apache2'])
    P('CL01',['curl -s -m 3 http://10.107.10.21/; echo rc=$?'])
    P('OPS01',['ssh opsuser@10.107.10.21 hostname'])
h.done()
