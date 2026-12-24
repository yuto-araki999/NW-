"""お題 202〜206（Azure）の解答例（ADMIN の Azure CLI で作る例）。run_answers_az.py でサンドボックスに流して確かめる。
ポータル（GUI）での手順は docs/tejun_az.md（手順書）。"""
from answers import D, C

PW = "Minato#Azure2026"
PSK = "MinatoVpnKey2026"
ST = "stminato207lab"
G3 = "-g rg-odai203"
G4 = "-g rg-odai204"
G5 = "-g rg-odai205"
G6 = "-g rg-odai206"
G7 = "-g rg-odai207"


def az(cmds, ans=None):
    return D("ADMIN", cmds, ans)


def rc(g, vm, script):
    """実行コマンド（VM の中で root としてスクリプトを流す）。出力だけを表示"""
    return "az vm run-command invoke %s -n %s --command-id RunShellScript --scripts '%s' --query 'value[0].message' -o tsv" % (g, vm, script)


ANS = {}

# ---------------------------------------------------------------- 203 仮想ネットワーク・NSG・VM
ANS[203] = {"tpl": "odai203", "title": "Azure の仮想ネットワーク・NSG・VM", "secs": [
    {"t": "① リソース グループと仮想ネットワーク（サブネット 2 つ、プライベート サブネット）", "do": [az([
        "az group create -n rg-odai203 -l japaneast -o table",
        "az network vnet create %s -n vnet-odai203 --address-prefixes 10.203.0.0/16 --subnet-name snet-web --subnet-prefixes 10.203.1.0/24 -o none" % G3,
        "az network vnet subnet create %s --vnet-name vnet-odai203 -n snet-db --address-prefixes 10.203.2.0/24 --default-outbound-access false -o none" % G3])],
     "check": [C("ADMIN", ["az network vnet subnet list %s --vnet-name vnet-odai203 -o table" % G3],
                 ["10.203.1.0/24", "snet-web", "10.203.2.0/24", "snet-db", "False"])]},
    {"t": "② NSG nsg-web（HTTP はインターネット、SSH は事務所）と nsg-db（SSH は snet-web だけ）", "do": [az([
        "az network nsg create %s -n nsg-web -o none" % G3,
        "az network nsg rule create %s --nsg-name nsg-web -n Allow-HTTP --priority 100 --direction Inbound --access Allow --protocol Tcp --source-address-prefixes Internet --destination-port-ranges 80 -o none" % G3,
        "az network nsg rule create %s --nsg-name nsg-web -n Allow-SSH-Office --priority 110 --direction Inbound --access Allow --protocol Tcp --source-address-prefixes 198.51.100.2 --destination-port-ranges 22 -o none" % G3,
        "az network nsg create %s -n nsg-db -o none" % G3,
        "az network nsg rule create %s --nsg-name nsg-db -n Allow-SSH-Web --priority 100 --direction Inbound --access Allow --protocol Tcp --source-address-prefixes 10.203.1.0/24 --destination-port-ranges 22 -o none" % G3,
        "az network nsg rule create %s --nsg-name nsg-db -n Deny-Web-Other --priority 110 --direction Inbound --access Deny --protocol '*' --source-address-prefixes 10.203.1.0/24 --destination-port-ranges '*' -o none" % G3,
        "az network vnet subnet update %s --vnet-name vnet-odai203 -n snet-web --network-security-group nsg-web -o none" % G3,
        "az network vnet subnet update %s --vnet-name vnet-odai203 -n snet-db --network-security-group nsg-db -o none" % G3])],
     "check": [C("ADMIN", ["az network nsg rule list %s --nsg-name nsg-web -o table" % G3, "az network nsg rule list %s --nsg-name nsg-db -o table" % G3,
                           "az network vnet subnet show %s --vnet-name vnet-odai203 -n snet-db --query networkSecurityGroup.id -o tsv" % G3],
                 ["Allow-HTTP", "Internet", "Allow-SSH-Office", "198.51.100.2", "Allow-SSH-Web", "Deny-Web-Other", "Deny", "networkSecurityGroups/nsg-db"])]},
    {"t": "③ VM：vm-web1（パブリック IP）と vm-db1（パブリック IP なし）。NIC の NSG は付けない（サブネットの NSG で制御）", "do": [az([
        "az vm create %s -n vm-web1 --image Ubuntu2404 --size Standard_B1s --vnet-name vnet-odai203 --subnet snet-web --public-ip-address pip-vm-web1 --public-ip-sku Standard --nsg '' --admin-username azureuser --authentication-type password --admin-password '%s' -o table" % (G3, PW),
        "az vm create %s -n vm-db1 --image Ubuntu2404 --size Standard_B1s --vnet-name vnet-odai203 --subnet snet-db --public-ip-address '' --nsg '' --admin-username azureuser --authentication-type password --admin-password '%s' -o table" % (G3, PW)])],
     "check": [C("ADMIN", ["az vm list -d %s -o table" % G3],
                 ["vm-web1", "VM running", "10.203.1.4", "vm-db1", "10.203.2.4"])]},
    {"t": "④ vm-web1 に nginx（パブリック IP があるのでインターネットへ出られる）と ADMIN からの確認", "do": [az([
        rc(G3, "vm-web1", "apt-get update -q >/dev/null; apt-get install -y nginx >/dev/null 2>&1; hostname > /var/www/html/index.html; systemctl is-active nginx"),
        "WEB=$(az network public-ip show %s -n pip-vm-web1 --query ipAddress -o tsv); echo $WEB" % G3])],
     "check": [C("ADMIN", ["curl -s http://$WEB/", "ssh azureuser@$WEB", "hostname", "exit"], ["vm-web1", "azureuser@vm-web1:~$ hostname", "Connection to"], ["yes", PW])]},
    {"t": "⑤ vm-db1：snet-web からの SSH は通り、ping は通らない。インターネットへは出られない（プライベート サブネット）", "do": [],
     "check": [C("ADMIN", [rc(G3, "vm-web1", "ping -c 2 -W 1 vm-db1 | tail -2; nslookup vm-db1 | tail -2"),
                           rc(G3, "vm-db1", "apt-get update 2>&1 | tail -2")],
                 ["2 packets transmitted, 0 received, 100% packet loss", "Address: 10.203.2.4", "Could not connect to azure.archive.ubuntu.com:80"])]},
    {"t": "⑥ Bastion（Developer）を作る（接続はポータルの VM →「接続」→ Bastion）", "do": [az([
        "az network bastion create %s -n vnet-odai203-bastion --vnet-name vnet-odai203 --sku Developer -o table" % G3])],
     "check": [C("ADMIN", ["az network bastion list %s --query '[].{name:name,sku:sku.name,state:provisioningState}' -o table" % G3], ["vnet-odai203-bastion", "Developer", "Succeeded"])]},
    {"t": "⑦ Network Watcher：IP フローの確認と次ホップ", "do": [],
     "check": [C("ADMIN", ["az network watcher test-ip-flow %s --vm vm-db1 --direction Inbound --protocol TCP --local 10.203.2.4:22 --remote 10.203.1.4:50000 -o table" % G3,
                           "az network watcher test-ip-flow %s --vm vm-db1 --direction Inbound --protocol TCP --local 10.203.2.4:22 --remote 198.51.100.2:50000 -o table" % G3,
                           "az network watcher show-next-hop %s --vm vm-db1 --source-ip 10.203.2.4 --dest-ip 8.8.8.8 -o table" % G3],
                 ["Allow", "securityRules/Allow-SSH-Web", "Deny", "defaultSecurityRules/DenyAllInBound", "Internet", "System Route"])]},
]}

# ---------------------------------------------------------------- 204 Load Balancer と NAT ゲートウェイ
ANS[204] = {"tpl": "odai204", "title": "Azure Load Balancer と NAT ゲートウェイ", "secs": [
    {"t": "① いまは VM からインターネットに出られない（プライベート サブネット）", "do": [],
     "check": [C("ADMIN", [rc(G4, "vm-web1", "apt-get update 2>&1 | tail -1")], ["Could not connect to azure.archive.ubuntu.com:80"])]},
    {"t": "② NAT ゲートウェイ natgw-odai204（パブリック IP pip-natgw）を snet-web に関連付ける", "do": [az([
        "az network public-ip create %s -n pip-natgw --sku Standard -o none" % G4,
        "az network nat gateway create %s -n natgw-odai204 --public-ip-addresses pip-natgw --idle-timeout 4 -o none" % G4,
        "az network vnet subnet update %s --vnet-name vnet-odai204 -n snet-web --nat-gateway natgw-odai204 -o none" % G4,
        "NAT=$(az network public-ip show %s -n pip-natgw --query ipAddress -o tsv); echo $NAT" % G4])],
     "check": [C("ADMIN", [rc(G4, "vm-web1", "curl -s ifconfig.me"), "echo $NAT"], ["20.210."])]},
    {"t": "③ 両方の VM に nginx（index.html は VM 名）", "do": [az([
        rc(G4, "vm-web1", "apt-get install -y nginx >/dev/null 2>&1; hostname > /var/www/html/index.html; systemctl is-active nginx"),
        rc(G4, "vm-web2", "apt-get install -y nginx >/dev/null 2>&1; hostname > /var/www/html/index.html; systemctl is-active nginx")])],
     "check": [C("ADMIN", [rc(G4, "vm-web2", "curl -s localhost")], ["vm-web2"])]},
    {"t": "④ ロード バランサー lb-web（Standard・パブリック）：フロントエンド・バックエンド プール・プローブ・規則・インバウンド NAT 規則", "do": [az([
        "az network public-ip create %s -n pip-lb --sku Standard -o none" % G4,
        "az network lb create %s -n lb-web --sku Standard --public-ip-address pip-lb --frontend-ip-name fe-web --backend-pool-name bepool-web -o none" % G4,
        "for v in vm-web1 vm-web2; do az network nic ip-config address-pool add %s --nic-name ${v}VMNic --ip-config-name ipconfig1 --lb-name lb-web --address-pool bepool-web -o none; done" % G4,
        "az network lb probe create %s --lb-name lb-web -n hp-http --protocol Http --port 80 --path / --interval 5 -o none" % G4,
        "az network lb rule create %s --lb-name lb-web -n rule-http --protocol Tcp --frontend-port 80 --backend-port 80 --frontend-ip-name fe-web --backend-pool-name bepool-web --probe-name hp-http --disable-outbound-snat true --enable-tcp-reset true -o none" % G4,
        "az network lb inbound-nat-rule create %s --lb-name lb-web -n nat-ssh-web1 --protocol Tcp --frontend-port 50001 --backend-port 22 --frontend-ip-name fe-web -o none" % G4,
        "az network nic ip-config inbound-nat-rule add %s --nic-name vm-web1VMNic --ip-config-name ipconfig1 --lb-name lb-web --inbound-nat-rule nat-ssh-web1 -o none" % G4,
        "az network lb inbound-nat-rule create %s --lb-name lb-web -n nat-ssh-web2 --protocol Tcp --frontend-port 50002 --backend-port 22 --frontend-ip-name fe-web -o none" % G4,
        "az network nic ip-config inbound-nat-rule add %s --nic-name vm-web2VMNic --ip-config-name ipconfig1 --lb-name lb-web --inbound-nat-rule nat-ssh-web2 -o none" % G4])],
     "check": [C("ADMIN", ["az network lb show %s -n lb-web --query '{fe:frontendIPConfigurations[0].name,pool:backendAddressPools[0].name,members:length(backendAddressPools[0].backendIPConfigurations),probe:probes[0].port,rule:loadBalancingRules[0].name,nat:inboundNatRules[].frontendPort}' -o json" % G4],
                 ['"fe": "fe-web"', '"members": 2', '"probe": 80', '"rule": "rule-http"', "50001", "50002"])]},
    {"t": "⑤ NSG nsg-web：HTTP（インターネット）と SSH（事務所）を許可", "do": [az([
        "az network nsg rule create %s --nsg-name nsg-web -n Allow-HTTP --priority 100 --access Allow --protocol Tcp --source-address-prefixes Internet --destination-port-ranges 80 -o none" % G4,
        "az network nsg rule create %s --nsg-name nsg-web -n Allow-SSH-Office --priority 110 --access Allow --protocol Tcp --source-address-prefixes 198.51.100.2 --destination-port-ranges 22 -o none" % G4,
        "LB=$(az network public-ip show %s -n pip-lb --query ipAddress -o tsv); echo $LB" % G4])],
     "check": [C("ADMIN", ["for i in 1 2 3 4 5 6; do curl -s http://$LB/; done | sort | uniq -c", "ssh -p 50001 azureuser@$LB", "hostname", "exit", "ssh -p 50002 azureuser@$LB", "hostname", "exit"],
                 ["vm-web1", "vm-web2", "azureuser@vm-web1:~$", "azureuser@vm-web2:~$"], ["yes", PW, "yes", PW])]},
    {"t": "⑥ vm-web1 の nginx を止めると、正常性プローブで外れて vm-web2 だけに振り分けられる（確かめたら戻す）", "do": [az([
        rc(G4, "vm-web1", "systemctl stop nginx; systemctl is-active nginx")])],
     "check": [C("ADMIN", ["for i in 1 2 3 4; do curl -s http://$LB/; done", rc(G4, "vm-web1", "systemctl start nginx; systemctl is-active nginx"), "sleep 2", "for i in 1 2 3 4 5 6; do curl -s http://$LB/; done | sort -u"],
                 ["vm-web2\nvm-web2\nvm-web2\nvm-web2", "active", "vm-web1\nvm-web2"])]},
]}

# ---------------------------------------------------------------- 205 ハブ＆スポークと Azure Firewall
ANS[205] = {"tpl": "odai205", "title": "ハブ＆スポークと Azure Firewall", "secs": [
    {"t": "① ピアリング：ハブ ⇔ スポーク 2 つ（転送されたトラフィックを許可）", "do": [az([
        "for s in spoke1 spoke2; do az network vnet peering create %s -n peer-hub-$s --vnet-name vnet-hub --remote-vnet vnet-$s --allow-vnet-access --allow-forwarded-traffic -o none; az network vnet peering create %s -n peer-$s-hub --vnet-name vnet-$s --remote-vnet vnet-hub --allow-vnet-access --allow-forwarded-traffic -o none; done" % (G5, G5)])],
     "check": [C("ADMIN", ["az network vnet peering list %s --vnet-name vnet-hub -o table" % G5],
                 ["peer-hub-spoke1  Connected", "peer-hub-spoke2  Connected"])]},
    {"t": "② ファイアウォール ポリシー fwp-odai205 とファイアウォール fw-odai205（vnet-hub・pip-fw）", "do": [az([
        "az network firewall policy create %s -n fwp-odai205 --sku Standard -o none" % G5,
        "az network public-ip create %s -n pip-fw --sku Standard -o none" % G5,
        "az network firewall create %s -n fw-odai205 --vnet-name vnet-hub --public-ip pip-fw --firewall-policy fwp-odai205 --tier Standard -o none" % G5,
        "FW=$(az network firewall show %s -n fw-odai205 --query 'ipConfigurations[0].privateIPAddress' -o tsv); FWPIP=$(az network public-ip show %s -n pip-fw --query ipAddress -o tsv); echo $FW $FWPIP" % (G5, G5)])],
     "check": [C("ADMIN", ["echo $FW", "az network firewall list %s -o table" % G5], ["10.205.1.4", "fw-odai205"])]},
    {"t": "③ 規則：DNAT（50022 → vm-spoke1:22）・ネットワーク（スポーク間 ICMP・SSH）・アプリケーション（Ubuntu のミラーと ifconfig.me）", "do": [az([
        "az network firewall policy rule-collection-group create %s --policy-name fwp-odai205 -n DefaultDnatRuleCollectionGroup --priority 100 -o none" % G5,
        "az network firewall policy rule-collection-group create %s --policy-name fwp-odai205 -n DefaultNetworkRuleCollectionGroup --priority 200 -o none" % G5,
        "az network firewall policy rule-collection-group create %s --policy-name fwp-odai205 -n DefaultApplicationRuleCollectionGroup --priority 300 -o none" % G5,
        "az network firewall policy rule-collection-group collection add-nat-collection %s --policy-name fwp-odai205 --rule-collection-group-name DefaultDnatRuleCollectionGroup -n dnat-ssh --collection-priority 100 --action DNAT --rule-name ssh-spoke1 --source-addresses 198.51.100.2 --destination-addresses $FWPIP --destination-ports 50022 --ip-protocols TCP --translated-address 10.215.1.4 --translated-port 22 -o none" % G5,
        "az network firewall policy rule-collection-group collection add-filter-collection %s --policy-name fwp-odai205 --rule-collection-group-name DefaultNetworkRuleCollectionGroup -n net-spoke --collection-priority 200 --action Allow --rule-type NetworkRule --rule-name allow-spoke-icmp-ssh --source-addresses 10.215.0.0/16 10.225.0.0/16 --destination-addresses 10.215.0.0/16 10.225.0.0/16 --destination-ports 22 --ip-protocols TCP ICMP -o none" % G5,
        "az network firewall policy rule-collection-group collection add-filter-collection %s --policy-name fwp-odai205 --rule-collection-group-name DefaultApplicationRuleCollectionGroup -n app-web --collection-priority 300 --action Allow --rule-type ApplicationRule --rule-name allow-ubuntu --source-addresses 10.215.0.0/16 10.225.0.0/16 --protocols Http=80 Https=443 --target-fqdns '*.ubuntu.com' ifconfig.me -o none" % G5])],
     "check": [C("ADMIN", ["az network firewall policy rule-collection-group list %s --policy-name fwp-odai205 --query '[].{group:name,priority:priority}' -o table" % G5, "az network firewall policy rule-collection-group list %s --policy-name fwp-odai205 --query '[].ruleCollections[].name' -o tsv" % G5],
                 ["DefaultDnatRuleCollectionGroup", "dnat-ssh", "net-spoke", "app-web"])]},
    {"t": "④ ルート テーブル rt-spoke：0.0.0.0/0 → ファイアウォール。両方のスポークのサブネットに関連付ける", "do": [az([
        "az network route-table create %s -n rt-spoke --disable-bgp-route-propagation true -o none" % G5,
        "az network route-table route create %s --route-table-name rt-spoke -n default-to-fw --address-prefix 0.0.0.0/0 --next-hop-type VirtualAppliance --next-hop-ip-address $FW -o none" % G5,
        "for s in spoke1 spoke2; do az network vnet subnet update %s --vnet-name vnet-$s -n snet-app --route-table rt-spoke -o none; done" % G5])],
     "check": [C("ADMIN", ["az network nic show-effective-route-table %s -n vm-spoke1VMNic -o table" % G5],
                 ["Invalid", "VirtualAppliance  10.205.1.4"])]},
    {"t": "⑤ 確かめる：スポーク間 ping、ifconfig.me（ファイアウォールの IP）、apt、許可していない宛先は 470、DNAT で SSH", "do": [],
     "check": [C("ADMIN", [rc(G5, "vm-spoke1", "ping -c 2 -W 1 10.225.1.4 | tail -2; curl -s ifconfig.me; echo; apt-get update 2>&1 | tail -1; curl -s -o /dev/null -w \"%{http_code}\\n\" http://www.example.com/"),
                           "echo $FWPIP", "ssh -p 50022 azureuser@$FWPIP", "hostname", "exit"],
                 ["2 packets transmitted, 2 received, 0% packet loss", "Reading package lists... Done", "470", "vm-spoke1"], ["yes", PW])]},
]}

# ---------------------------------------------------------------- 206 VPN ゲートウェイ
R1VPN = ["", "enable", "configure terminal",
         "crypto ikev2 proposal AZ-PROP", " encryption aes-cbc-256", " integrity sha256", " group 14", "exit",
         "crypto ikev2 policy AZ-POL", " proposal AZ-PROP", "exit",
         "crypto ikev2 keyring AZ-KR", " peer AZURE", "  address {PIP}", "  pre-shared-key " + PSK, " exit", "exit",
         "crypto ikev2 profile AZ-PROF", " match identity remote address {PIP} 255.255.255.255", " authentication remote pre-share", " authentication local pre-share", " keyring local AZ-KR", "exit",
         "crypto ipsec transform-set AZ-TS esp-aes 256 esp-sha256-hmac", " mode tunnel", "exit",
         "crypto ipsec profile AZ-IPSEC", " set transform-set AZ-TS", " set ikev2-profile AZ-PROF", "exit",
         "interface Tunnel1", " description to Azure vgw-odai206", " ip address 192.168.255.1 255.255.255.255", " tunnel source GigabitEthernet0/0", " tunnel destination {PIP}", " tunnel mode ipsec ipv4", " tunnel protection ipsec profile AZ-IPSEC", "exit",
         "ip route 10.206.255.30 255.255.255.255 Tunnel1",
         "router bgp 65010", " bgp log-neighbor-changes", " neighbor 10.206.255.30 remote-as 65515", " neighbor 10.206.255.30 ebgp-multihop 255", " neighbor 10.206.255.30 update-source Tunnel1",
         " address-family ipv4", " network 192.168.1.0 mask 255.255.255.0", " neighbor 10.206.255.30 activate", " exit-address-family", "end", "write memory"]

ANS[206] = {"tpl": "odai206", "title": "VPN ゲートウェイで社内とつなぐ", "secs": [
    {"t": "① GatewaySubnet と仮想ネットワーク ゲートウェイ vgw-odai206（VpnGw1AZ・BGP 65515）", "do": [az([
        "az network vnet subnet create %s --vnet-name vnet-odai206 -n GatewaySubnet --address-prefixes 10.206.255.0/27 -o none" % G6,
        "az network public-ip create %s -n pip-vgw --sku Standard -o none" % G6,
        "az network vnet-gateway create %s -n vgw-odai206 --vnet vnet-odai206 --public-ip-addresses pip-vgw --gateway-type Vpn --vpn-type RouteBased --sku VpnGw1AZ --vpn-gateway-generation Generation1 --asn 65515 --no-wait" % G6,
        "az network vnet-gateway wait %s -n vgw-odai206 --created" % G6])],
     "check": [C("ADMIN", ["az network vnet-gateway show %s -n vgw-odai206 --query '{state:provisioningState,sku:sku.name,asn:bgpSettings.asn,bgp:bgpSettings.bgpPeeringAddress}' -o json" % G6,
                           "VGWIP=$(az network public-ip show %s -n pip-vgw --query ipAddress -o tsv); echo $VGWIP" % G6],
                 ['"state": "Succeeded"', '"sku": "VpnGw1AZ"', '"asn": 65515', '"bgp": "10.206.255.30"'])]},
    {"t": "② ローカル ネットワーク ゲートウェイ lng-office（BGP）と接続 cn-office", "do": [az([
        "az network local-gateway create %s -n lng-office --gateway-ip-address 198.51.100.2 --asn 65010 --bgp-peering-address 192.168.255.1 -o none" % G6,
        "az network vpn-connection create %s -n cn-office --vnet-gateway1 vgw-odai206 --local-gateway2 lng-office --shared-key %s --enable-bgp -o none" % (G6, PSK)])],
     "check": [C("ADMIN", ["az network vpn-connection list %s -o table" % G6], ["cn-office", "True"])]},
    {"t": "③ R1：IKEv2・IPsec のトンネル（Tunnel1 = BGP の住所 192.168.255.1）と BGP 65010", "do": [{"k": "r1vpn"}],
     "check": [C("R1", ["show crypto ikev2 sa", "show ip bgp summary"], ["READY", "10.206.255.30   4        65515"])]},
    {"t": "④ ハブ ⇔ スポークのピアリング（ハブ：ゲートウェイ転送を許可、スポーク：リモート ゲートウェイを使う）", "do": [az([
        "az network vnet peering create %s -n peer-hub-spoke --vnet-name vnet-odai206 --remote-vnet vnet-odai206-spoke --allow-vnet-access --allow-forwarded-traffic --allow-gateway-transit -o none" % G6,
        "az network vnet peering create %s -n peer-spoke-hub --vnet-name vnet-odai206-spoke --remote-vnet vnet-odai206 --allow-vnet-access --allow-forwarded-traffic --use-remote-gateways -o none" % G6])],
     "check": [C("ADMIN", ["az network vnet peering list %s --vnet-name vnet-odai206-spoke -o table" % G6], ["peer-spoke-hub", "Connected", "True"])]},
    {"t": "⑤ 確かめる：接続の状態・BGP・学習したルート、社内から両方の VM へ", "do": [],
     "check": [C("ADMIN", ["az network vpn-connection show %s -n cn-office --query connectionStatus -o tsv" % G6,
                           "az network vnet-gateway list-bgp-peer-status %s -n vgw-odai206 -o table" % G6,
                           "az network vnet-gateway list-learned-routes %s -n vgw-odai206 -o table" % G6,
                           "az network vnet-gateway list-advertised-routes %s -n vgw-odai206 --peer 192.168.255.1 -o table" % G6,
                           "ping -c 2 10.206.1.4 | tail -2", "ping -c 2 10.216.1.4 | tail -2"],
                 ["Connected", "192.168.255.1  65010  Connected", "192.168.1.0/24    192.168.255.1  EBgp", "10.216.0.0/16  10.206.255.30", "2 packets transmitted, 2 received"]),
               C("R1", ["show ip route bgp"], ["B        10.206.0.0/16 [20/0] via 10.206.255.30", "B        10.216.0.0/16 [20/0] via 10.206.255.30"])]},
]}

# ---------------------------------------------------------------- 207 プライベート DNS とプライベート エンドポイント
ANS[207] = {"tpl": "odai207", "title": "プライベート DNS とプライベート エンドポイント", "secs": [
    {"t": "① サブネット（snet-pe・snet-dnsin）とストレージ アカウント（パブリック アクセス無効）", "do": [az([
        "az group create -n rg-odai207 -l japaneast -o none",
        "az network vnet subnet create %s --vnet-name vnet-odai206 -n snet-pe --address-prefixes 10.206.2.0/24 -o none" % G6,
        "az network vnet subnet create %s --vnet-name vnet-odai206 -n snet-dnsin --address-prefixes 10.206.3.0/28 --delegations Microsoft.Network/dnsResolvers -o none" % G6,
        "az storage account create %s -n %s --sku Standard_LRS --kind StorageV2 --public-network-access Disabled --allow-blob-public-access false -o none" % (G7, ST)])],
     "check": [C("ADMIN", ["az storage account show %s -n %s --query '{pna:publicNetworkAccess,blob:primaryEndpoints.blob}' -o json" % (G7, ST),
                           "az storage container list --account-name %s --auth-mode key -o table" % ST],
                 ['"pna": "Disabled"', "ErrorCode:AuthorizationFailure"])]},
    {"t": "② プライベート エンドポイント（blob）と privatelink のプライベート DNS ゾーン（VNet にリンク、ゾーン グループ）", "do": [az([
        "SID=$(az storage account show %s -n %s --query id -o tsv); SNET=$(az network vnet subnet show %s --vnet-name vnet-odai206 -n snet-pe --query id -o tsv); VNET=$(az network vnet show %s -n vnet-odai206 --query id -o tsv)" % (G7, ST, G6, G6),
        "az network private-endpoint create %s -n pe-%s --subnet $SNET --private-connection-resource-id $SID --group-id blob --connection-name pe-%s -o none" % (G7, ST, ST),
        "az network private-dns zone create %s -n privatelink.blob.core.windows.net -o none" % G7,
        "az network private-dns link vnet create %s -z privatelink.blob.core.windows.net -n link-vnet-odai206 -v $VNET -e false -o none" % G7,
        "az network private-endpoint dns-zone-group create %s --endpoint-name pe-%s -n default --private-dns-zone privatelink.blob.core.windows.net --zone-name blob -o none" % (G7, ST)])],
     "check": [C("ADMIN", ["az network private-dns record-set a list %s -z privatelink.blob.core.windows.net -o table" % G7,
                           rc(G6, "vm-app1", "nslookup %s.blob.core.windows.net | tail -4" % ST)],
                 [ST, "10.206.2.4", "canonical name = %s.privatelink.blob.core.windows.net." % ST])]},
    {"t": "③ プライベート DNS ゾーン minato.internal（自動登録）", "do": [az([
        "az network private-dns zone create %s -n minato.internal -o none" % G7,
        "az network private-dns link vnet create %s -z minato.internal -n link-vnet-odai206-reg -v $VNET -e true -o none" % G7])],
     "check": [C("ADMIN", ["az network private-dns record-set a list %s -z minato.internal -o table" % G7, rc(G6, "vm-app1", "nslookup vm-app1.minato.internal | tail -2")],
                 ["vm-app1", "True", "Address: 10.206.1.4"])]},
    {"t": "④ DNS Private Resolver と受信エンドポイント（社内からの問い合わせを受ける）", "do": [az([
        "az dns-resolver create %s -n dnspr-odai207 --id $VNET -o none" % G7,
        "az dns-resolver inbound-endpoint create %s --dns-resolver-name dnspr-odai207 -n in-odai207 --ip-configurations '[{\"private-ip-allocation-method\":\"Dynamic\",\"id\":\"'$(az network vnet subnet show %s --vnet-name vnet-odai206 -n snet-dnsin --query id -o tsv)'\"}]' --query 'ipConfigurations[0].privateIpAddress' -o tsv" % (G7, G6)])],
     "check": [C("ADMIN", ["nslookup %s.blob.core.windows.net 10.206.3.4 | tail -3" % ST, "nslookup vm-app1.minato.internal 10.206.3.4 | tail -2"],
                 ["Address: 10.206.2.4", "Address: 10.206.1.4"])]},
    {"t": "⑤ ADMIN の DNS を受信エンドポイントへ。プライベート エンドポイント経由でコンテナー・BLOB・SAS", "do": [az([
        "nmcli connection modify eth0 ipv4.dns 10.206.3.4", "nmcli connection up eth0",
        "az storage container create --account-name %s -n docs --auth-mode key -o tsv" % ST,
        "echo 'hello from on-prem' > hello.txt",
        "az storage blob upload --account-name %s -c docs -f hello.txt -n hello.txt --auth-mode key -o none" % ST,
        "SAS=$(az storage container generate-sas --account-name %s -n docs --permissions r --expiry 2027-12-31T00:00Z -o tsv)" % ST])],
     "check": [C("ADMIN", ["cat /etc/resolv.conf", "nslookup %s.blob.core.windows.net | tail -3" % ST, "az storage blob list --account-name %s -c docs --auth-mode key -o table" % ST,
                           "curl -s \"https://%s.blob.core.windows.net/docs/hello.txt?$SAS\"" % ST, "curl -s https://%s.blob.core.windows.net/docs/hello.txt | head -1" % ST],
                 ["nameserver 10.206.3.4", "Address: 10.206.2.4", "hello.txt  BlockBlob", "hello from on-prem", "PublicAccessNotPermitted"])]},
]}
