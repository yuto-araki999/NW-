"""故障試験：お題 194〜198（ネットワークの自動化、完成形は AUTO_SNAP の 196・198・199）"""
import sys, time, json; sys.path.insert(0, '.')
from ftlib import *
nos = [int(x) for x in sys.argv[1:]] or list(range(195, 200))
PW, EN, VP = "Minato#Adm1n", "Minato#En4ble", "Vault#Pass1"
BASE = {195: "196", 196: "196", 197: "198", 198: "198", 199: "199"}


def W(s):
    time.sleep(s)


for no in nos:
    h = H(); open_snap(h, 'tsAutoBase', BASE[no]); t = T(h, no); R = h.run
    n = int(BASE[no])
    login = ["netadmin", PW, EN] if n == 198 else [EN]   # 198 の完成形は aaa new-model（コンソールもログイン）
    if no == 195:
        power(h, 'ACC1', False); W(1)
        o = R('AUTO1', ['cd /root/netauto', './collect.py', 'echo $?'], [PW])
        power(h, 'ACC1', True); W(1)
        o2 = R('AUTO1', ['./collect.py'], [PW])
        t.add('スイッチ 1 台の停止（ACC1）', 'ACC1 の電源を切る → AUTO1 で ./collect.py・echo $? → 電源を戻して ./collect.py',
              'ACC1 だけ NG  NetmikoTimeoutException になり、CORE・ACC2 は OK のまま最後まで進む（成功 2 台・失敗 2 台、終了コード 1）。戻すと ACC1 も OK',
              'NG  NetmikoTimeoutException' in o.split('--- ACC2')[0].split('--- ACC1')[1] and "成功 2 台・失敗 2 台 ['ACC1', 'ACC3']" in o and 'echo $?\n1' in o
              and "成功 3 台・失敗 1 台 ['ACC3']" in o2, o + o2)
        R('CORE', ['', 'enable', 'configure terminal', 'interface GigabitEthernet1/0/3', 'shutdown', 'end'], login)
        o = R('AUTO1', ['./collect.py'], [PW])
        R('CORE', ['configure terminal', 'interface GigabitEthernet1/0/3', 'no shutdown', 'end']); W(1)
        o2 = R('AUTO1', ['./collect.py'], [PW])
        t.add('ACC2 への上り（CORE Gi1/0/3）の切断', 'CORE で Gi1/0/3 を shutdown → ./collect.py → no shutdown → ./collect.py',
              'ACC2 の管理アドレスに届かず ACC2 だけ NG  NetmikoTimeoutException（ほかは OK）。戻すと ACC2 も OK',
              "失敗 2 台 ['ACC2', 'ACC3']" in o and "成功 3 台・失敗 1 台 ['ACC3']" in o2, o + o2)
    if no == 196:
        power(h, 'ACC2', False); W(1)
        o = R('AUTO1', ['cd /root/netauto', './deploy.py'], [PW])
        power(h, 'ACC2', True); W(1)
        o2 = R('AUTO1', ['./deploy.py'], [PW])
        t.add('配る途中で 1 台つながらない（ACC2 の停止）', 'ACC2 の電源を切る → ./deploy.py → 電源を戻して ./deploy.py',
              'CORE・ACC1 は（変更なし）のあと、ACC2 で Traceback（NetmikoTimeoutException）が出て止まる。戻してもう一度流すと、3 台とも（変更なし）（何回流しても同じ）',
              'NetmikoTimeoutException' in o and '===== ACC1' in o and o2.count('（変更なし）') == 3, o + o2)
        power(h, 'ACC1', False); W(1); power(h, 'ACC1', True); W(1)
        o = R('ACC1', ['', 'enable', 'show vlan brief | include PRINTER', 'show running-config | include ntp server|logging host', 'show interfaces status | include Gi1/0/2'], [EN])
        t.add('スイッチの再起動（ACC1）', 'ACC1 の電源を切って戻す → show vlan brief・show running-config | include ntp server|logging host・show interfaces status',
              'deploy.py の save_config（write memory）で保存してあるので、VLAN 30・NTP・syslog・Gi1/0/2 の説明が残っている',
              '30   PRINTER' in o and 'ntp server 10.196.99.10' in o and 'logging host 10.196.99.10' in o and 'PRINTER1' in o, o)
    if no == 197:
        power(h, 'CORE', False); W(1)
        o = R('AUTO1', ['cd /root/netauto', 'curl -k -s -o /dev/null -w "%{http_code}\\n" -u netadmin:' + PW.replace('#', '%23') + ' https://10.198.99.1/restconf/data/Cisco-IOS-XE-native:native/hostname', 'echo $?'])
        power(h, 'CORE', True); W(1)
        o2 = R('AUTO1', ['./restconf_if.py'], [PW])
        t.add('スイッチの再起動（CORE）', 'CORE の電源を切る → curl で hostname を GET → 電源を戻して ./restconf_if.py',
              '止まっている間は curl が 000（つながらない、終了コード 7 か 28）。戻すと保存した設定（aaa・ip http secure-server・restconf）で RESTCONF が動き、HTTP 200',
              '000' in o and '10.198.99.1  HTTP 200' in o2, o + o2)
        R('ACC1', ['', 'enable', 'configure terminal', 'no ip http secure-server', 'end'], ["netadmin", PW, EN])
        o = R('AUTO1', ['./restconf_vlan.py add 70 TEST'], [PW])
        R('ACC1', ['configure terminal', 'ip http secure-server', 'end']); W(1)
        o2 = R('AUTO1', ['./restconf_vlan.py add 70 TEST', './restconf_vlan.py delete 70'], [PW, PW])
        t.add('HTTPS サーバーの停止（ACC1）', 'ACC1 で no ip http secure-server → ./restconf_vlan.py add 70 TEST → ip http secure-server に戻す → もう一度 add と delete',
              'CORE は HTTP 204 のあと、ACC1 で requests.exceptions.ConnectionError が出て止まる（ACC2 には進まない）。戻すと 3 台とも 204',
              'CORE  add VLAN 70: HTTP 204 OK' in o and 'ConnectionError' in o and 'ACC2  add VLAN 70: HTTP 204 OK' in o2 and 'ACC2  delete VLAN 70: HTTP 204 OK' in o2, o + o2)
    if no == 198:
        R('CORE', ['', 'enable', 'configure terminal', 'no netconf-yang', 'end'], login)
        o = R('AUTO1', ['cd /root/netauto', './nc_vlan.py list'], [PW])
        R('CORE', ['configure terminal', 'netconf-yang', 'end']); W(1)
        o2 = R('AUTO1', ['./nc_vlan.py list'], [PW])
        t.add('NETCONF の停止（CORE）', 'CORE で no netconf-yang → ./nc_vlan.py list → netconf-yang に戻す → ./nc_vlan.py list',
              '最初の CORE で ncclient.transport.errors.SSHError（830 番につながらない）になり止まる。戻すと 3 台とも VLAN が出る',
              'SSHError: Could not open socket to 10.198.99.1:830' in o and 'ACC2  10:USERS, 30:PRINTER, 99:MGMT' in o2, o + o2)
        power(h, 'ACC1', False); W(1)
        o = R('AUTO1', ['rm -f backups/*.xml', './nc_backup.py', 'ls backups'], [PW])
        power(h, 'ACC1', True); W(1)
        o2 = R('AUTO1', ['./nc_backup.py', 'ls backups'], [PW])
        t.add('バックアップの途中で 1 台止まる（ACC1）', 'ACC1 の電源を切る → backups の XML を消して ./nc_backup.py・ls backups → 戻して ./nc_backup.py',
              'CORE の XML はでき、ACC1 で SSHError が出て止まる（ACC2 は取られない）。戻すと 3 台とも保存できる',
              'CORE  -> backups/CORE_' in o and 'SSHError' in o and 'ACC2_' not in o.split('ls backups')[-1] and 'ACC2  -> backups/ACC2_' in o2, o + o2)
    if no == 199:
        power(h, 'ACC1', False); W(1)
        o = R('AUTO1', ['cd /root/netops', 'ansible-playbook gather.yml --ask-vault-pass'], [VP])
        power(h, 'ACC1', True); W(1)
        o2 = R('AUTO1', ['ansible-playbook gather.yml --ask-vault-pass'], [VP])
        t.add('スイッチ 1 台の停止（ACC1）', 'ACC1 の電源を切る → ansible-playbook gather.yml → 戻してもう一度',
              'acc1 だけ fatal（つながらない）、core・acc2 は最後まで進む（PLAY RECAP で acc1 の failed=1）。戻すと 3 台とも ok',
              'fatal: [acc1]' in o and 'core                       : ok=2' in o and 'acc1                       : ok=2' in o2, o + o2)
        R('CORE', ['', 'enable', 'configure terminal', 'vlan 30', 'name PRINTER-OLD', 'end'], login)
        o = R('AUTO1', ['ansible-playbook vlans.yml --ask-vault-pass --check', 'ansible-playbook vlans.yml --ask-vault-pass'], [VP, VP])
        o2 = R('CORE', ['show vlan brief | include PRINTER'])
        t.add('設定のずれ（CORE の VLAN 30 の名前を手で変えた）', 'CORE で vlan 30 の name を PRINTER-OLD に → vlans.yml を --check、つづけて本番 → CORE で show vlan brief',
              '--check で core だけ changed=1（acc1・acc2 は 0）。流すと名前が PRINTER に戻る（データが正しい）',
              'core                       : ok=1    changed=1' in o and 'acc1                       : ok=1    changed=0' in o and 'PRINTER-OLD' not in o2 and '30   PRINTER' in o2, o + o2)
        o = R('AUTO1', ['ansible-playbook vlans.yml --ask-vault-pass'], ['Wrong#Pass'])
        t.add('vault のパスワードのまちがい', 'ansible-playbook vlans.yml --ask-vault-pass でちがうパスワードを入れる',
              'ERROR! Decryption failed で、どの機器にもつながらずに止まる（設定は何も変わらない）',
              'Decryption failed' in o and 'PLAY RECAP' not in o, o)
    t.save()
    h.done()
