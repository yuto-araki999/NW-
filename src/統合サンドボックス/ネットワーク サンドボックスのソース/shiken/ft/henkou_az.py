"""変更課題：お題 202〜206（Azure）。完成形（ftAzBase）から、変更課題の解答例を流して確かめる。
   結果は out/henkou/<お題>.txt（解答例に載せる出力）と、最後の OK/NG。"""
import sys, os, time; sys.path.insert(0, '.')
from ftlib import *
nos = [int(x) for x in sys.argv[1:]] or list(range(203, 208))
PW = "Minato#Azure2026"
ST = "stminato207lab"
OUTD = "/home/claude/lab/out/henkou"
os.makedirs(OUTD, exist_ok=True)


def rc(g, vm, script):
    return "az vm run-command invoke -g %s -n %s --command-id RunShellScript --scripts '%s' --query 'value[0].message' -o tsv" % (g, vm, script)


res = {}
for no in nos:
    h = H(); open_snap(h, 'ftAzBase', str(no)); R = lambda dev, cmds, ans=None: h.run(dev, cmds, ans or ["yes", PW])
    log = []
    if no == 203:
        # vm-db1 への SSH を vm-web1（10.203.1.4）からだけにする
        flow = 'az network watcher test-ip-flow -g rg-odai203 --vm vm-db1 --direction Inbound --protocol TCP --local 10.203.2.4:22 --remote %s:50000 -o tsv'
        before = R('ADMIN', [flow % '10.203.1.5'])
        o = R('ADMIN', ['az network nsg rule update -g rg-odai203 --nsg-name nsg-db -n Allow-SSH-Web --source-address-prefixes 10.203.1.4/32 --query "{name:name,src:sourceAddressPrefix,prio:priority,access:access}" -o tsv',
                        flow % '10.203.1.4', flow % '10.203.1.5'])
        log += [before, o]
        o2 = R('ADMIN', [rc('rg-odai203', 'vm-web1', 'timeout 3 bash -c "</dev/tcp/10.203.2.4/22" && echo ssh-open; timeout 3 bash -c "</dev/tcp/10.203.2.4/80"; echo rc=$?')])
        log += [o2]
        ok = 'Allow-SSH-Web' in before and 'Allow\tsecurityRules/Allow-SSH-Web' in o and 'Deny\tsecurityRules/Deny-Web-Other' in o and '\nssh-open' in o2
    if no == 204:
        # 同じ送信元からは同じ VM へ（セッション永続化：クライアント IP）
        R('ADMIN', ['LB=$(az network public-ip show -g rg-odai204 -n pip-lb --query ipAddress -o tsv)'])
        before = R('ADMIN', ['for i in 1 2 3 4 5 6 7 8; do curl -s http://$LB/; done | sort | uniq -c'])
        o = R('ADMIN', ['az network lb rule update -g rg-odai204 --lb-name lb-web -n rule-http --load-distribution SourceIP --query loadDistribution -o tsv',
                        'for i in 1 2 3 4 5 6 7 8; do curl -s http://$LB/; done | sort | uniq -c'])
        log += [before, o]
        tail = o.split('--query loadDistribution -o tsv')[-1]
        ok = 'SourceIP' in o and (('8 vm-web1' in tail) != ('8 vm-web2' in tail)) and 'vm-web1' in before and 'vm-web2' in before
    if no == 205:
        # vm-spoke1 に Web を立て、vm-spoke2 からだけ HTTP で見られるようにする（ネットワーク規則）
        o0 = R('ADMIN', [rc('rg-odai205', 'vm-spoke1', 'apt-get install -y nginx >/dev/null 2>&1; hostname > /var/www/html/index.html; systemctl is-active nginx'),
                         rc('rg-odai205', 'vm-spoke2', 'curl -s -m 5 http://10.215.1.4/')])
        o = R('ADMIN', ['az network firewall policy rule-collection-group collection rule add -g rg-odai205 --policy-name fwp-odai205 --rule-collection-group-name DefaultNetworkRuleCollectionGroup --collection-name net-spoke --rule-type NetworkRule --name allow-web-spoke1 --source-addresses 10.225.0.0/16 --destination-addresses 10.215.1.4 --ip-protocols TCP --destination-ports 80 -o none',
                        rc('rg-odai205', 'vm-spoke2', 'curl -s -m 5 http://10.215.1.4/'),
                        rc('rg-odai205', 'vm-spoke1', 'curl -s -m 5 http://10.225.1.4/')])
        log += [o0, o]
        seg2 = o.split('-n vm-spoke2')[1].split('-n vm-spoke1')[0]; seg1 = o.split('-n vm-spoke1')[-1]
        ok = 'active' in o0 and 'No rule matched' in o0.split('-n vm-spoke2')[-1] and '\nvm-spoke1' in seg2 and 'No rule matched' in seg1
    if no == 206:
        # 社内の新しいセグメント 192.168.2.0/24 を BGP で広告するだけで Azure から届く
        o0 = R('ADMIN', [rc('rg-odai206', 'vm-app1', 'ping -c 2 -W 1 192.168.2.1 | tail -2')])
        o1 = R('R1', ['', 'enable', 'configure terminal', 'interface Loopback2', 'ip address 192.168.2.1 255.255.255.0', 'exit',
                      'router bgp 65010', 'network 192.168.2.0 mask 255.255.255.0', 'end', 'write memory'])
        time.sleep(1)
        o = R('ADMIN', ['az network vnet-gateway list-learned-routes -g rg-odai206 -n vgw-odai206 --query "value[].{net:network,next:nextHop,origin:origin}" -o tsv',
                        rc('rg-odai206', 'vm-app1', 'ping -c 2 -W 1 192.168.2.1 | tail -2'),
                        rc('rg-odai206', 'vm-spoke1', 'ping -c 2 -W 1 192.168.2.1 | tail -2')])
        log += [o0, o1, o]
        ok = '0 received' in o0 and '192.168.2.0/24\t192.168.255.1\tEBgp' in o and o.count('2 received') >= 2
    if no == 207:
        # vnet-odai206-spoke の vm-spoke1 からもプライベート エンドポイント経由で
        sas = 'SAS=$(az storage container generate-sas --account-name %s -n docs --permissions r --expiry 2027-12-31T00:00Z -o tsv)' % ST
        R('ADMIN', [sas])
        url = 'https://%s.blob.core.windows.net/docs/hello.txt?$SAS' % ST
        rcd = lambda vm, script: "az vm run-command invoke -g rg-odai206 -n %s --command-id RunShellScript --scripts \"%s\" --query 'value[0].message' -o tsv" % (vm, script)
        o0 = R('ADMIN', [rcd('vm-spoke1', "nslookup %s.blob.core.windows.net | tail -3; curl -s -m 5 '%s' | head -3" % (ST, url))])
        o = R('ADMIN', ['az network private-dns link vnet create -g rg-odai207 -z privatelink.blob.core.windows.net -n link-vnet-odai206-spoke -v $(az network vnet show -g rg-odai206 -n vnet-odai206-spoke --query id -o tsv) -e false --query "{name:name,state:virtualNetworkLinkState}" -o tsv',
                        rcd('vm-spoke1', "nslookup %s.blob.core.windows.net | tail -3; curl -s -m 5 '%s'" % (ST, url))])
        log += [o0, o]
        ok = 'AuthorizationFailure' in o0 and 'Address: 10.206.2.4' in o and 'hello from on-prem' in o
    open(os.path.join(OUTD, '%d.txt' % no), 'w', encoding='utf8').write('\n\n=====\n\n'.join(log))
    res[no] = ok
    print(no, 'OK' if ok else 'NG')
    del h
print(res)
