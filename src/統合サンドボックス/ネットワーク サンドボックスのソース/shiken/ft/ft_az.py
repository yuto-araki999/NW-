"""故障試験：お題 203〜207（Azure、完成形は azDone203〜207）"""
import sys, time; sys.path.insert(0, '.')
from ftlib import *
nos = [int(x) for x in sys.argv[1:]] or list(range(203, 208))
PW = "Minato#Azure2026"
ST = "stminato207lab"


def rc(g, vm, script):
    return "az vm run-command invoke -g %s -n %s --command-id RunShellScript --scripts '%s' --query 'value[0].message' -o tsv" % (g, vm, script)


for no in nos:
    h = H(); open_snap(h, 'ftAzBase', str(no)); t = T(h, no); R = lambda dev, cmds, ans=None: h.run(dev, cmds, ans or ["yes", PW])
    if no == 203:
        R('ADMIN', ['WEB=$(az network public-ip show -g rg-odai203 -n pip-vm-web1 --query ipAddress -o tsv)'])
        o = R('ADMIN', ['az vm deallocate -g rg-odai203 -n vm-web1', 'az vm list -d -g rg-odai203 --query "[?name==\'vm-web1\'].powerState" -o tsv', 'curl -s --connect-timeout 3 http://$WEB/; echo rc=$?'])
        o2 = R('ADMIN', ['az vm start -g rg-odai203 -n vm-web1', 'curl -s http://$WEB/', 'az network public-ip show -g rg-odai203 -n pip-vm-web1 --query ipAddress -o tsv', 'echo $WEB'])
        ip = [l for l in o2.splitlines() if l.startswith('20.210.')]
        t.add('VM の停止（割り当て解除）と起動（vm-web1）', 'az vm deallocate（またはポータルの「停止」）→ curl http://＜pip-vm-web1＞/ → az vm start（「開始」）→ curl',
              '停止中は VM deallocated で curl がタイムアウト（rc=28）。開始すると nginx が自動で起動して vm-web1 が返る。パブリック IP（Standard・静的）は変わらない',
              'VM deallocated' in o and 'rc=28' in o and 'vm-web1' in o2.split('az vm start')[1] and len(set(ip)) == 1, o + o2)
        o = R('ADMIN', ['az network nsg rule delete -g rg-odai203 --nsg-name nsg-web -n Allow-HTTP', 'curl -s --connect-timeout 3 http://$WEB/; echo rc=$?',
                        'az network watcher test-ip-flow -g rg-odai203 --vm vm-web1 --direction Inbound --protocol TCP --local 10.203.1.4:80 --remote 198.51.100.2:50000 -o tsv'])
        o2 = R('ADMIN', ['az network nsg rule create -g rg-odai203 --nsg-name nsg-web -n Allow-HTTP --priority 100 --access Allow --protocol Tcp --source-address-prefixes Internet --destination-port-ranges 80 -o none', 'curl -s http://$WEB/'])
        t.add('NSG の規則の削除（Allow-HTTP）', 'nsg-web の Allow-HTTP を消す → curl・IP フローの確認 → 規則を作り直す → curl',
              '消すと既定の DenyAllInBound で拒否され curl がタイムアウト（IP フローの確認が Deny defaultSecurityRules/DenyAllInBound）。作り直すと vm-web1 が返る',
              'rc=28' in o and 'DenyAllInBound' in o and 'vm-web1' in o2.split('-o none')[-1], o + o2)
        power(h, 'vm-db1', False); time.sleep(0.5); power(h, 'vm-db1', True); time.sleep(0.5)
        o = R('ADMIN', [rc('rg-odai203', 'vm-web1', 'nslookup vm-db1 | tail -2; timeout 3 bash -c "</dev/tcp/10.203.2.4/22" && echo ssh-open')])
        t.add('VM の再起動（vm-db1）', 'vm-db1 を再起動 → vm-web1 から名前解決と 22 番への接続',
              '再起動後もプライベート IP は 10.203.2.4 のまま（NIC の IP は VM の再起動で変わらない）で、名前で引けて SSH の 22 番が開いている',
              'Address: 10.203.2.4' in o and '\nssh-open' in o, o)
    if no == 204:
        R('ADMIN', ['LB=$(az network public-ip show -g rg-odai204 -n pip-lb --query ipAddress -o tsv)'])
        o = R('ADMIN', ['az vm deallocate -g rg-odai204 -n vm-web2', 'sleep 1', 'for i in 1 2 3 4; do curl -s http://$LB/; done | sort -u'])
        o2 = R('ADMIN', ['az vm start -g rg-odai204 -n vm-web2', 'sleep 2', 'for i in 1 2 3 4 5 6 7 8; do curl -s http://$LB/; done | sort -u'])
        t.add('バックエンドの VM の停止（vm-web2）', 'vm-web2 を停止（割り当て解除）→ curl を繰り返す → 開始 → curl を繰り返す',
              '止めている間は正常性プローブで外れて vm-web1 だけが返る（つながらない接続はない）。開始すると両方に戻る',
              'vm-web1' in o.split('sort -u')[-1] and 'vm-web2' not in o.split('sort -u')[-1] and 'vm-web2' in o2.split('sort -u')[-1], o + o2)
        o = R('ADMIN', ['az network vnet subnet update -g rg-odai204 --vnet-name vnet-odai204 -n snet-web --nat-gateway "" -o none', rc('rg-odai204', 'vm-web1', 'apt-get update 2>&1 | tail -1'), 'curl -s http://$LB/'])
        o2 = R('ADMIN', ['az network vnet subnet update -g rg-odai204 --vnet-name vnet-odai204 -n snet-web --nat-gateway natgw-odai204 -o none', rc('rg-odai204', 'vm-web1', 'apt-get update 2>&1 | tail -1')])
        t.add('NAT ゲートウェイの関連付けを外す', 'snet-web から NAT ゲートウェイを外す → vm-web1 で apt update・ADMIN から LB に curl → 関連付けを戻す → apt update',
              '外すと VM からの送信（apt）がタイムアウト（負荷分散規則のアウトバウンド SNAT も無効のため）。ロード バランサー経由の受信の Web は影響なし。戻すと apt が成功',
              'Could not connect' in o and 'vm-web' in o.split('curl -s http://$LB/')[-1] and 'Reading package lists... Done' in o2, o + o2)
    if no == 205:
        o = R('ADMIN', ['az network firewall update -g rg-odai205 -n fw-odai205 --firewall-policy "" -o none', rc('rg-odai205', 'vm-spoke1', 'ping -c 2 -W 1 10.225.1.4 | tail -2; apt-get update 2>&1 | tail -1')])
        o2 = R('ADMIN', ['az network firewall update -g rg-odai205 -n fw-odai205 --firewall-policy fwp-odai205 -o none', rc('rg-odai205', 'vm-spoke1', 'ping -c 2 -W 1 10.225.1.4 | tail -2; apt-get update 2>&1 | tail -1')])
        t.add('ファイアウォールからポリシーを外す', 'fw-odai205 のファイアウォール ポリシーを「なし」→ スポーク間 ping・apt → ポリシーを戻す',
              'ポリシーがないとすべて拒否（既定は拒否）：ping が通らず apt は 470。戻すと両方成功',
              '0 received' in o and '470' in o and '2 received' in o2 and 'Reading package lists... Done' in o2, o + o2)
        o = R('ADMIN', ['az network vnet peering delete -g rg-odai205 --vnet-name vnet-spoke2 -n peer-spoke2-hub', 'az network vnet peering show -g rg-odai205 --vnet-name vnet-hub -n peer-hub-spoke2 --query peeringState -o tsv', rc('rg-odai205', 'vm-spoke1', 'ping -c 2 -W 1 10.225.1.4 | tail -2')])
        o2 = R('ADMIN', ['az network vnet peering delete -g rg-odai205 --vnet-name vnet-hub -n peer-hub-spoke2',
                         'az network vnet peering create -g rg-odai205 -n peer-hub-spoke2 --vnet-name vnet-hub --remote-vnet vnet-spoke2 --allow-vnet-access --allow-forwarded-traffic -o none',
                         'az network vnet peering create -g rg-odai205 -n peer-spoke2-hub --vnet-name vnet-spoke2 --remote-vnet vnet-hub --allow-vnet-access --allow-forwarded-traffic -o none',
                         'az network vnet peering show -g rg-odai205 --vnet-name vnet-hub -n peer-hub-spoke2 --query peeringState -o tsv', rc('rg-odai205', 'vm-spoke1', 'ping -c 2 -W 1 10.225.1.4 | tail -2')])
        t.add('ピアリングの片側の削除（peer-spoke2-hub）', 'vnet-spoke2 側のピアリングを消す → ハブ側の状態・スポーク間 ping → 両側を作り直す（ハブ側の Disconnected のピアリングも消して作る）',
              '片側を消すと、もう片側（peer-hub-spoke2）は Disconnected になり、spoke2 に届かない。Disconnected のピアリングは戻らないので両側を作り直すと Connected に戻り ping が通る',
              'Disconnected' in o and '0 received' in o and 'Connected' in o2.split('peeringState')[-1] and '2 received' in o2, o + o2)
    if no == 206:
        R('R1', ['', 'enable', 'configure terminal', 'interface Tunnel1', 'shutdown', 'end'])
        o = R('ADMIN', ['az network vpn-connection show -g rg-odai206 -n cn-office --query connectionStatus -o tsv', 'ping -c 2 -W 1 10.206.1.4 | tail -2'])
        o1 = R('R1', ['show ip bgp summary | include 10.206.255.30'])
        R('R1', ['configure terminal', 'interface Tunnel1', 'no shutdown', 'end']); time.sleep(1)
        o2 = R('ADMIN', ['az network vpn-connection show -g rg-odai206 -n cn-office --query connectionStatus -o tsv', 'ping -c 2 10.206.1.4 | tail -2'])
        t.add('トンネルの停止（R1 Tunnel1 shutdown）', 'R1 で interface Tunnel1 を shutdown → 接続の状態・ADMIN から ping・show ip bgp summary → no shutdown',
              '接続が NotConnected（未接続）になり、BGP が落ちて ping が通らない。no shutdown で 接続済み に戻り、BGP が上がって ping が通る',
              'NotConnected' in o and '0 received' in o and 'Connected' in o2.split('\n')[1] + o2 and '2 received' in o2, o + o1 + o2)
        power(h, 'R1', False); time.sleep(0.5); power(h, 'R1', True); time.sleep(1)
        o = R('R1', ['', 'enable', 'show crypto ikev2 sa', 'show ip route bgp | include 10.2'])
        o2 = R('ADMIN', ['ping -c 2 10.216.1.4 | tail -2'])
        t.add('R1 の再起動', 'R1 の電源を切って戻す → show crypto ikev2 sa・show ip route bgp → ADMIN から vm-spoke1 に ping',
              'write memory で保存してあるので、起動後に IKEv2 が READY、BGP で 10.206.0.0/16・10.216.0.0/16 を学び、ping が通る',
              'READY' in o and '10.216.0.0/16' in o and '2 received' in o2, o + o2)
    if no == 207:
        o = R('ADMIN', ['nmcli connection modify eth0 ipv4.dns 8.8.8.8', 'nmcli connection up eth0', 'nslookup %s.blob.core.windows.net | tail -2' % ST, 'az storage blob list --account-name %s -c docs --auth-mode key -o table' % ST])
        o2 = R('ADMIN', ['nmcli connection modify eth0 ipv4.dns 10.206.3.4', 'nmcli connection up eth0', 'az storage blob list --account-name %s -c docs --auth-mode key -o table' % ST])
        t.add('社内の DNS を受信エンドポイントから外す', 'ADMIN の DNS を 8.8.8.8 に戻す → nslookup・az storage blob list → 10.206.3.4 に戻す',
              '公開の DNS ではパブリック IP（20.60.172.4）になり、パブリック ネットワーク アクセス無効で AuthorizationFailure。戻すとプライベート エンドポイント経由で hello.txt が見える',
              '20.60.172.4' in o and 'AuthorizationFailure' in o and 'hello.txt' in o2, o + o2)
        o = R('ADMIN', ['az vm restart -g rg-odai206 -n vm-app1', 'nslookup vm-app1.minato.internal | tail -2', 'az network private-dns record-set a list -g rg-odai207 -z minato.internal --query "[].{n:name,ip:aRecords[0].ipv4Address,auto:isAutoRegistered}" -o tsv'])
        t.add('VM の再起動と自動登録（vm-app1）', 'vm-app1 を再起動 → ADMIN から nslookup vm-app1.minato.internal・レコードの一覧',
              '自動登録のレコード（vm-app1 10.206.1.4、自動登録 True）は残り、社内からも引ける',
              'Address: 10.206.1.4' in o and 'vm-app1\t10.206.1.4\tTrue' in o, o)
    t.save(); h.done() if False else None
    print(no, [(r['label'], r['ok']) for r in t.rows])
