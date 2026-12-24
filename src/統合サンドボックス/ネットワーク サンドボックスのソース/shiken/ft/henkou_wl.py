"""変更課題：お題 178〜182（無線 LAN）。完成形（out/snap/odaiNNN.json）から流して確かめる。出力は out/henkou/<お題>.txt"""
import sys, os, time, json; sys.path.insert(0, '.')
from ftlib import *
nos = [int(x) for x in sys.argv[1:]] or list(range(179, 184))
OUTD = "/home/claude/lab/out/henkou"; os.makedirs(OUTD, exist_ok=True)
EN = ["", "enable", "configure terminal"]

for no in nos:
    h = H(); open_json_snap(h, "/home/claude/lab/out/snap/odai%d.json" % no); R = h.run
    def wifi(i, ssid, prof): h.js("wifiConnect(App.net,%s,%s,%s),1" % (json.dumps(i), json.dumps(ssid), json.dumps(prof)))
    log = []; ok = False
    if no == 179:
        o = R('WLC1', EN + ['wlan STAFF 1 MINATO-STAFF', 'shutdown', 'security wpa psk set-key ascii 0 Minato#Staff2027', 'no shutdown', 'end', 'show wlan id 1 | include Status|PSK', 'show wireless client summary'])
        time.sleep(1)
        o1 = R('NOTE2', ['netsh wlan show interfaces | findstr State'])
        wifi('pc1', 'MINATO-STAFF', {'key': 'Minato#Staff2027'}); wifi('pc2', 'MINATO-STAFF', {'key': 'Minato#Staff179'}); time.sleep(3)
        o2 = R('NOTE1', ['netsh wlan show interfaces', 'ping 10.179.100.10'])
        o3 = R('NOTE2', ['netsh wlan show interfaces'])
        wifi('pc2', 'MINATO-STAFF', {'key': 'Minato#Staff2027'}); time.sleep(3)
        o4 = R('NOTE2', ['ipconfig', 'ping 10.179.100.10'])
        o5 = R('WLC1', ['show wireless client summary', 'show running-config | section wlan'])
        log += [o, o1, o2, o3, o4, o5]
        ok = 'disconnected' in o1 and 'Reply from 10.179.100.10' in o2 and 'disconnected' in o3 and 'Reply from 10.179.100.10' in o4 and 'Number of Clients: 2' in o5 and 'Minato#Staff2027' in o5
    if no == 180:
        o0 = R('GUEST1', ['curl http://10.180.100.10/'])
        o = R('CORE', EN + ['ip access-list extended GUEST-IN', '15 permit tcp any host 10.180.100.10 eq www', 'end', 'show access-lists GUEST-IN', 'write memory'])
        o2 = R('GUEST1', ['curl http://10.180.100.10/', 'ping 10.180.100.10', 'curl http://198.51.100.10/'])
        o3 = R('CORE', ['show access-lists GUEST-IN'])
        log += [o0, o, o2, o3]
        ok = "Couldn't connect" in o0 and '<h1>SRV1</h1>' in o2 and 'Lost = 4' in o2 and '<h1>EXT-SRV</h1>' in o2 and '15 permit tcp any host 10.180.100.10 eq www (' in o3
    if no == 181:
        o = R('CORE', EN + ['vlan 60', 'name GA', 'exit', 'interface Vlan60', 'ip address 10.181.60.1 255.255.255.0', 'no shutdown', 'exit',
                           'ip dhcp excluded-address 10.181.60.1 10.181.60.10', 'ip dhcp pool GA-POOL', 'network 10.181.60.0 255.255.255.0', 'default-router 10.181.60.1', 'exit',
                           'interface GigabitEthernet1/0/1', 'switchport trunk allowed vlan add 60', 'end', 'write memory'])
        o1 = R('WLC1', EN + ['vlan 60', 'name GA', 'exit', 'interface TenGigabitEthernet0/0/0', 'switchport trunk allowed vlan add 60', 'end', 'show vlan brief | include GA', 'show interfaces trunk | include Te0/0/0', 'write memory'])
        h.js("""(function(){ const N=App.net, S=N.dev('ise').sda.ise; S.groups.push('GA');
          S.users.push({name:'ga01',pw:'Minato#Ga0001',group:'GA'}); S.profiles.push({name:'WL-GA',vlan:'GA',sgt:null});
          S.rules.push({name:'WL-GA',kind:'user',group:'GA',prof:'WL-GA'}); N.recompute(); return 1; })()""")
        wifi('pd1', 'MINATO-CORP', {'user': 'ga01', 'pw': 'Minato#Ga0001'}); time.sleep(3)
        o2 = R('DEV1', ['ipconfig', 'ping 10.181.100.10'])
        o3 = R('WLC1', ['show wireless client mac-address 8c8d.288d.4312 detail'])
        log += [o, o1, o2, o3]
        ok = '10.181.60.' in o2 and 'Reply from 10.181.100.10' in o2 and 'ga01' in o3 and 'VLAN : GA' in o3
    if no == 182:
        o = R('BR-SW', EN + ['vlan 130', 'name BR-GUEST', 'exit', 'interface range FastEthernet0/1 - 2 , GigabitEthernet0/1', 'switchport trunk allowed vlan add 130', 'end', 'show interfaces trunk', 'write memory'])
        o1 = R('BR-RTR', EN + ['ip access-list extended BR-GUEST-IN', 'permit udp any any eq bootps', 'deny ip any 10.0.0.0 0.255.255.255', 'permit ip any any', 'exit',
                             'interface GigabitEthernet0/1.130', 'description BR-GUEST', 'encapsulation dot1Q 130', 'ip address 10.182.130.1 255.255.255.0', 'ip access-group BR-GUEST-IN in', 'exit',
                             'ip dhcp excluded-address 10.182.130.1 10.182.130.99', 'ip dhcp pool BR-GUEST', 'network 10.182.130.0 255.255.255.0', 'default-router 10.182.130.1', 'end', 'write memory'])
        o2 = R('WLC1', EN + ['wlan GUEST 2 MINATO-GUEST', 'no security wpa akm dot1x', 'no security wpa wpa2 ciphers aes', 'no security wpa wpa2', 'no security wpa', 'no shutdown', 'exit',
                            'wireless profile flex FP-BRANCH', 'vlan-name BR-GUEST', 'vlan-id 130', 'exit', 'exit',
                            'wireless profile policy PP-BR-GUEST', 'no central switching', 'no central dhcp', 'no central association', 'vlan BR-GUEST', 'no shutdown', 'exit',
                            'wireless tag policy PT-BRANCH', 'wlan GUEST policy PP-BR-GUEST', 'end',
                            'show wireless profile flex detailed FP-BRANCH', 'show wireless tag policy detailed PT-BRANCH', 'write memory'])
        wifi('pb2', 'MINATO-GUEST', {'open': True}); time.sleep(3)
        o3 = R('NOTE-BR2', ['ipconfig', 'ping 10.182.120.50', 'ping 10.182.100.10'])
        o4 = R('WLC1', ['show wireless client mac-address 8c8d.28bc.f665 detail', 'show wireless client summary'])
        o5 = R('NOTE-BR1', ['ping 10.182.120.50'])
        log += [o, o1, o2, o3, o4, o5]
        ok = '10.182.130.' in o3 and 'Reply from 10.182.120.50' not in o3 and 'VLAN : BR-GUEST' in o4 and 'FlexConnect Data Switching : Local' in o4 and 'Reply from 10.182.120.50' in o5
    if no == 183:
        o = R('WLC1', ['', 'enable', 'ap name AP-2F-02 dot11 5ghz shutdown', 'ap name AP-2F-02 dot11 24ghz shutdown',
                       'ap name AP-2F-01 dot11 5ghz txpower 1', 'ap name AP-2F-03 dot11 5ghz txpower 1', 'ap name AP-2F-01 dot11 24ghz txpower 1', 'ap name AP-2F-03 dot11 24ghz txpower 1',
                       'show ap dot11 5ghz summary', 'show ap dot11 24ghz summary'])
        time.sleep(3)
        o1 = R('NOTE2', ['netsh wlan show interfaces', 'ping 10.183.100.10'])
        o2 = R('WLC1', ['show wireless client summary'])
        o3 = R('WLC1', ['ap name AP-2F-02 no dot11 5ghz shutdown', 'ap name AP-2F-02 no dot11 24ghz shutdown',
                        'ap name AP-2F-01 dot11 5ghz txpower 2', 'ap name AP-2F-03 dot11 5ghz txpower 2', 'ap name AP-2F-01 dot11 24ghz txpower 3', 'ap name AP-2F-03 dot11 24ghz txpower 3',
                        'show ap dot11 5ghz summary'])
        log += [o, o1, o2, o3]
        ok = 'Disabled       Down' in o and '1/8 (20 dBm)' in o and 'Reply from 10.183.100.10' in o1 and 'AP-2F-02' not in o2.split('MAC Address')[-1] and o3.count('Enabled        Up') == 3
    print(no, 'OK' if ok else 'NG')
    open(os.path.join(OUTD, '%d.txt' % no), 'w', encoding='utf8').write('\n\n=====\n\n'.join(log))
