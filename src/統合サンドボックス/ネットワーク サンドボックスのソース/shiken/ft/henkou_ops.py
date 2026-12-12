"""変更課題：監視と運用（5・38・55・58・59）。完成形は base_v38 の tsBase_*。出力は out/henkou/<お題>.txt
   1 回に 1 つのお題（python3 henkou_ops.py 5）。"""
import sys, os, re, time; sys.path.insert(0, '.')
from ftlib import *
no = int(sys.argv[1])
OUTD = "/home/claude/lab/out/henkou"; os.makedirs(OUTD, exist_ok=True)
FN = {5: 'tsBase_mon', 38: 'tsBase_prot', 55: 'tsBase_lic', 58: 'tsBase_vis', 59: 'tsBase_cap'}
h = H(); h.js("TEMPLATES.push({id:'hk%d',name:'hk%d',saved:true,build:function(B){ %s(B,{}); B.net.recompute(); }}),1" % (no, no, FN[no])); h.tpl('hk%d' % no)
R = h.run
C = ['netadmin', 'Minato#Adm1n', 'Minato#En4ble']
log = []; ok = False
if no == 5:
    o0 = R('NFC1', ['dnf install -y net-snmp-utils | tail -1', 'snmpget -v2c -c Mn#Ro2026 -t 1 -r 0 10.0.255.11 sysName.0; echo rc=$?'])
    o = R('HQ-CORE1', ['', 'enable', 'configure terminal', 'ip access-list standard ACL-SNMP', ' permit host 10.1.100.31', 'end', 'show ip access-lists ACL-SNMP'], C)
    o1 = R('HQ-CORE2', ['', 'enable', 'configure terminal', 'ip access-list standard ACL-SNMP', ' permit host 10.1.100.31', 'end'], C)
    o2 = R('NFC1', ['snmpget -v2c -c Mn#Ro2026 -t 1 -r 0 10.0.255.11 sysName.0; echo rc=$?', 'snmpget -v2c -c Mn#Ro2026 -t 1 -r 0 10.0.255.12 sysName.0; echo rc=$?',
                    'snmpget -v2c -c public -t 1 -r 0 10.0.255.11 sysName.0; echo rc=$?'])
    log += ['（変える前）\n' + o0, o, o2]; ok = 'Timeout' in o0 and o2.count('STRING: HQ-CORE') == 2 and o2.rstrip().endswith('rc=1')
if no == 38:
    o = R('HQ-CORE', ['', 'enable', 'configure terminal', 'event manager applet WAN-BFD-UP', ' event syslog pattern "BFD_SESS_UP"',
                      ' action 1.0 syslog priority warnings msg "WAN carrier link restored (BFD)"', 'end', 'show event manager policy registered'], C)
    R('CAR-A1', ['', 'enable', 'configure terminal', 'interface GigabitEthernet0/2', 'shutdown', 'end'])
    time.sleep(3)
    R('CAR-A1', ['configure terminal', 'interface GigabitEthernet0/2', 'no shutdown', 'end'])
    time.sleep(4)
    o2 = R('HQ-CORE', ['show logging | include BFD', 'show logging | include WAN carrier', 'show bfd neighbors'])
    o3 = R('MON1', ['grep -rh "WAN carrier" /var/log/network/ | tail -3'])
    log += [o, o2, o3]; ok = 'restored' in o2 and 'restored' in o3
if no == 55:
    o0 = R('HQ-CORE', ['', 'enable', 'show license status | include Transport|Type|Last ACK'], C)
    o = R('HQ-CORE', ['configure terminal', 'license smart transport cslu', 'license smart url cslu http://10.1.100.60:8182/cslu/v1/pi', 'end', 'license smart sync all',
                      'show license status | include Transport|Type|URL|Last ACK', 'show license summary'])
    log += ['（変える前）\n' + o0, o]; ok = 'cslu' in o.lower()
if no == 58:
    o = R('KNZ-RT', ['', 'enable', 'configure terminal', 'ip sla reaction-configuration 20 react rtt threshold-value 200 100 threshold-type consecutive 3 action-type trapOnly', 'end',
                     'show running-config | include reaction-configuration', 'show ip sla statistics 20'], C)
    log += [o]; ok = 'react rtt threshold-value 200 100' in o
if no == 59:
    o0 = R('HQ-CORE', ['', 'enable', 'show monitor session 1'], C)
    o = R('HQ-CORE', ['configure terminal', 'no monitor session 1 source interface GigabitEthernet1/0/6 both', 'monitor session 1 source interface GigabitEthernet1/0/6 tx', 'end', 'show monitor session 1'])
    log += ['（変える前）\n' + o0, o]; ok = 'TX Only' in o
print(no, 'OK' if ok else 'NG')
open(os.path.join(OUTD, '%d.txt' % no), 'w', encoding='utf8').write('\n\n=====\n\n'.join(log))
