#!/usr/bin/env python3
"""障害対応 207〜209（Azure）の 9 件：申告どおりに再現する → 直す（az コマンド）→ 確かめる。python3 ts_az.py [ts208_1 ...]"""
import sys
from harness import H
PW = "Minato#Azure2026"
ST = "stminato207lab"
G4, G5, G6, G7 = "-g rg-odai204", "-g rg-odai205", "-g rg-odai206", "-g rg-odai207"
LB = "LB=$(az network public-ip show %s -n pip-lb --query ipAddress -o tsv)" % G4


def rc(g, vm, script):
    return "az vm run-command invoke %s -n %s --command-id RunShellScript --scripts '%s' --query 'value[0].message' -o tsv" % (g, vm, script)


# id: (再現のコマンド, 再現で出る文, 直すコマンド, 確かめるコマンド, 確かめで出る文)
T = {
 "ts208_1": ([LB, "curl -s --connect-timeout 3 http://$LB/; echo rc=$?", "az network watcher test-ip-flow %s --vm vm-web1 --direction Inbound --protocol TCP --local 10.204.1.4:80 --remote 198.51.100.2:50000 -o tsv" % G4],
             ["rc=28", "Deny", "securityRules/Deny-Internet-Temp"],
             ["az network nsg rule delete %s --nsg-name nsg-web -n Deny-Internet-Temp" % G4],
             ["for i in 1 2 3 4; do curl -s http://$LB/; done | sort -u"], ["vm-web1", "vm-web2"]),
 "ts208_2": ([LB, "curl -s --connect-timeout 3 http://$LB/; echo rc=$?", "az network lb probe list %s --lb-name lb-web --query '[].{name:name,port:port}' -o tsv" % G4],
             ["rc=28", "hp-http\t8080"],
             ["az network lb probe update %s --lb-name lb-web -n hp-http --port 80 -o none" % G4],
             ["sleep 2", "for i in 1 2 3 4; do curl -s http://$LB/; done | sort -u"], ["vm-web1", "vm-web2"]),
 "ts208_3": ([rc(G4, "vm-web1", "apt-get update 2>&1 | tail -1"), "az network vnet subnet show %s --vnet-name vnet-odai204 -n snet-web --query natGateway -o tsv" % G4],
             ["Could not connect to azure.archive.ubuntu.com:80"],
             ["az network vnet subnet update %s --vnet-name vnet-odai204 -n snet-web --nat-gateway natgw-odai204 -o none" % G4],
             [rc(G4, "vm-web1", "apt-get update 2>&1 | tail -1; curl -s ifconfig.me")], ["Reading package lists... Done", "20.210."]),
 "ts209_1": ([rc(G5, "vm-spoke1", "ping -c 2 -W 1 10.225.1.4 | tail -2"), "az network nic show-effective-route-table %s -n vm-spoke2VMNic -o table" % G5],
             ["2 packets transmitted, 0 received", "10.0.0.0/8      None"],
             ["az network vnet subnet update %s --vnet-name vnet-spoke2 -n snet-app --route-table rt-spoke -o none" % G5],
             [rc(G5, "vm-spoke1", "ping -c 2 -W 1 10.225.1.4 | tail -2")], ["2 packets transmitted, 2 received"]),
 "ts209_2": ([rc(G5, "vm-spoke1", "apt-get update 2>&1 | tail -1"), "az network watcher show-next-hop %s --vm vm-spoke1 --source-ip 10.215.1.4 --dest-ip 8.8.8.8 -o tsv" % G5],
             ["Could not connect", "10.205.1.5"],
             ["az network route-table route update %s --route-table-name rt-spoke -n default-to-fw --next-hop-ip-address 10.205.1.4 -o none" % G5],
             [rc(G5, "vm-spoke1", "apt-get update 2>&1 | tail -1; ping -c 2 -W 1 10.225.1.4 | tail -2")], ["Reading package lists... Done", "2 packets transmitted, 2 received"]),
 "ts209_3": ([rc(G5, "vm-spoke2", "apt-get update 2>&1 | tail -3; curl -s http://azure.archive.ubuntu.com/")],
             ["470  status code 470", "Action: Deny. Reason: No rule matched"],
             ["az network firewall policy rule-collection-group collection rule remove %s --policy-name fwp-odai205 --rule-collection-group-name DefaultApplicationRuleCollectionGroup --collection-name app-web -n allow-ubuntu -o none" % G5,
              "az network firewall policy rule-collection-group collection rule add %s --policy-name fwp-odai205 --rule-collection-group-name DefaultApplicationRuleCollectionGroup --collection-name app-web -n allow-ubuntu --rule-type ApplicationRule --source-addresses 10.215.0.0/16 10.225.0.0/16 --protocols Http=80 Https=443 --target-fqdns '*.ubuntu.com' ifconfig.me -o none" % G5],
             [rc(G5, "vm-spoke2", "apt-get update 2>&1 | tail -1")], ["Reading package lists... Done"]),
 "ts210_1": (["ping -c 2 -W 1 10.206.1.4 | tail -2", "az network vpn-connection show %s -n cn-office --query connectionStatus -o tsv" % G6],
             ["2 packets transmitted, 0 received", "NotConnected"],
             ["az network vpn-connection shared-key update %s --connection-name cn-office --value MinatoVpnKey2026 -o none" % G6],
             ["az network vpn-connection show %s -n cn-office --query connectionStatus -o tsv" % G6, "ping -c 2 10.206.1.4 | tail -2"], ["Connected", "2 packets transmitted, 2 received"]),
 "ts210_2": (["ping -c 2 -W 1 10.216.1.4 | tail -2", "az network vnet peering show %s --vnet-name vnet-odai206-spoke -n peer-spoke-hub --query useRemoteGateways -o tsv" % G6],
             ["2 packets transmitted, 0 received", "False"],
             ["az network vnet peering update %s --vnet-name vnet-odai206-spoke -n peer-spoke-hub --set useRemoteGateways=true -o none" % G6],
             ["ping -c 2 10.216.1.4 | tail -2"], ["2 packets transmitted, 2 received"]),
 "ts210_3": (["az storage blob list --account-name %s -c docs --auth-mode key -o table" % ST, "nslookup %s.blob.core.windows.net | tail -3" % ST],
             ["ErrorCode:AuthorizationFailure", "20.60.172.4"],
             ["az network private-dns link vnet create %s -z privatelink.blob.core.windows.net -n link-vnet-odai206 -v $(az network vnet show %s -n vnet-odai206 --query id -o tsv) -e false -o none" % (G7, G6)],
             ["nslookup %s.blob.core.windows.net | tail -3" % ST, "az storage blob list --account-name %s -c docs --auth-mode key -o table" % ST], ["10.206.2.4", "hello.txt"]),
}
R1CHK = {"ts210_1": (["show crypto ikev2 sa"], []), "ts210_2": (["show ip bgp"], [])}

if __name__ == "__main__":
    ids = sys.argv[1:] or list(T)
    h = H()
    for tid in ids:
        rep, rexp, fix, cmd, cexp = T[tid]
        h.tpl(tid)
        o = h.run("ADMIN", rep, ["yes", PW], True)
        miss = [e for e in rexp if e not in o]
        h.ok(not miss, tid + " 再現", (o + "\nMISSING %r" % miss) if miss else None)
        if tid in R1CHK:
            o1 = h.run("R1", [""] + R1CHK[tid][0], None, True)
            print(o1[-600:])
        o = h.run("ADMIN", fix, ["yes", PW])
        bad = [w for w in ("ERROR", "command not found", "not recognized") if w in o]
        h.ok(not bad, tid + " 直す", (o + "\nFOUND %r" % bad) if bad else None)
        o = h.run("ADMIN", cmd, ["yes", PW])
        miss = [e for e in cexp if e not in o]
        h.ok(not miss, tid + " 確かめる", (o + "\nMISSING %r" % miss) if miss else None)
    h.done()
