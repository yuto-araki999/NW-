<!--SEC a203-->
## 解答例 お題 203 Azure の仮想ネットワーク・NSG・VM

ADMIN の Azure CLI（az コマンド、サインイン済み）で作る例です。ポータルで作るときは手順書（Azure 編）を見てください。同じリソースができます。

1. リソース グループと仮想ネットワーク（サブネット 2 つ、プライベート サブネット）

ADMIN：

```
az group create -n rg-odai203 -l japaneast -o table
az network vnet create -g rg-odai203 -n vnet-odai203 --address-prefixes 10.203.0.0/16 --subnet-name snet-web --subnet-prefixes 10.203.1.0/24 -o none
az network vnet subnet create -g rg-odai203 --vnet-name vnet-odai203 -n snet-db --address-prefixes 10.203.2.0/24 --default-outbound-access false -o none
```

確認：

```
[root@admin ~]# az network vnet subnet list -g rg-odai203 --vnet-name vnet-odai203 -o table
```

2. NSG nsg-web（HTTP はインターネット、SSH は事務所）と nsg-db（SSH は snet-web だけ）

ADMIN：

```
az network nsg create -g rg-odai203 -n nsg-web -o none
az network nsg rule create -g rg-odai203 --nsg-name nsg-web -n Allow-HTTP --priority 100 --direction Inbound --access Allow --protocol Tcp --source-address-prefixes Internet --destination-port-ranges 80 -o none
az network nsg rule create -g rg-odai203 --nsg-name nsg-web -n Allow-SSH-Office --priority 110 --direction Inbound --access Allow --protocol Tcp --source-address-prefixes 198.51.100.2 --destination-port-ranges 22 -o none
az network nsg create -g rg-odai203 -n nsg-db -o none
az network nsg rule create -g rg-odai203 --nsg-name nsg-db -n Allow-SSH-Web --priority 100 --direction Inbound --access Allow --protocol Tcp --source-address-prefixes 10.203.1.0/24 --destination-port-ranges 22 -o none
az network nsg rule create -g rg-odai203 --nsg-name nsg-db -n Deny-Web-Other --priority 110 --direction Inbound --access Deny --protocol '*' --source-address-prefixes 10.203.1.0/24 --destination-port-ranges '*' -o none
az network vnet subnet update -g rg-odai203 --vnet-name vnet-odai203 -n snet-web --network-security-group nsg-web -o none
az network vnet subnet update -g rg-odai203 --vnet-name vnet-odai203 -n snet-db --network-security-group nsg-db -o none
```

確認：

```
[root@admin ~]# az network nsg rule list -g rg-odai203 --nsg-name nsg-web -o table
[root@admin ~]# az network nsg rule list -g rg-odai203 --nsg-name nsg-db -o table
[root@admin ~]# az network vnet subnet show -g rg-odai203 --vnet-name vnet-odai203 -n snet-db --query networkSecurityGroup.id -o tsv
```

3. VM：vm-web1（パブリック IP）と vm-db1（パブリック IP なし）。NIC の NSG は付けない（サブネットの NSG で制御）

ADMIN：

```
az vm create -g rg-odai203 -n vm-web1 --image Ubuntu2404 --size Standard_B1s --vnet-name vnet-odai203 --subnet snet-web --public-ip-address pip-vm-web1 --public-ip-sku Standard --nsg '' --admin-username azureuser --authentication-type password --admin-password 'Minato#Azure2026' -o table
az vm create -g rg-odai203 -n vm-db1 --image Ubuntu2404 --size Standard_B1s --vnet-name vnet-odai203 --subnet snet-db --public-ip-address '' --nsg '' --admin-username azureuser --authentication-type password --admin-password 'Minato#Azure2026' -o table
```

確認：

```
[root@admin ~]# az vm list -d -g rg-odai203 -o table
```

4. vm-web1 に nginx（パブリック IP があるのでインターネットへ出られる）と ADMIN からの確認

ADMIN：

```
az vm run-command invoke -g rg-odai203 -n vm-web1 --command-id RunShellScript --scripts 'apt-get update -q >/dev/null; apt-get install -y nginx >/dev/null 2>&1; hostname > /var/www/html/index.html; systemctl is-active nginx' --query 'value[0].message' -o tsv
WEB=$(az network public-ip show -g rg-odai203 -n pip-vm-web1 --query ipAddress -o tsv); echo $WEB
```

確認：

```
[root@admin ~]# curl -s http://$WEB/
[root@admin ~]# ssh azureuser@$WEB
azureuser@（VM）:~$ hostname
azureuser@（VM）:~$ exit
```

5. vm-db1：snet-web からの SSH は通り、ping は通らない。インターネットへは出られない（プライベート サブネット）

確認：

```
[root@admin ~]# az vm run-command invoke -g rg-odai203 -n vm-web1 --command-id RunShellScript --scripts 'ping -c 2 -W 1 vm-db1 | tail -2; nslookup vm-db1 | tail -2' --query 'value[0].message' -o tsv
[root@admin ~]# az vm run-command invoke -g rg-odai203 -n vm-db1 --command-id RunShellScript --scripts 'apt-get update 2>&1 | tail -2' --query 'value[0].message' -o tsv
```

6. Bastion（Developer）を作る（接続はポータルの VM →「接続」→ Bastion）

ADMIN：

```
az network bastion create -g rg-odai203 -n vnet-odai203-bastion --vnet-name vnet-odai203 --sku Developer -o table
```

確認：

```
[root@admin ~]# az network bastion list -g rg-odai203 --query '[].{name:name,sku:sku.name,state:provisioningState}' -o table
```

7. Network Watcher：IP フローの確認と次ホップ

確認：

```
[root@admin ~]# az network watcher test-ip-flow -g rg-odai203 --vm vm-db1 --direction Inbound --protocol TCP --local 10.203.2.4:22 --remote 10.203.1.4:50000 -o table
[root@admin ~]# az network watcher test-ip-flow -g rg-odai203 --vm vm-db1 --direction Inbound --protocol TCP --local 10.203.2.4:22 --remote 198.51.100.2:50000 -o table
[root@admin ~]# az network watcher show-next-hop -g rg-odai203 --vm vm-db1 --source-ip 10.203.2.4 --dest-ip 8.8.8.8 -o table
```

考え方：VNet の中は、ルーターを置かなくても Azure がパケットを運びます。通信を絞るのはサブネット（か NIC）に付けた NSG で、優先度の数字が小さい規則から順に見て、最初に合ったもので決まります。新しいサブネットはプライベート サブネット（既定の送信アクセスなし）なので、パブリック IP のない vm-db1 はインターネットに出られません。Bastion（Developer）は、パブリック IP のない VM にブラウザーから入る方法です（接続はポータルの VM →「接続」→ Bastion、ユーザー azureuser・パスワード Minato#Azure2026）。

<!--SEC a204-->
## 解答例 お題 204 Azure Load Balancer と NAT ゲートウェイ

1. いまは VM からインターネットに出られない（プライベート サブネット）

確認：

```
[root@admin ~]# az vm run-command invoke -g rg-odai204 -n vm-web1 --command-id RunShellScript --scripts 'apt-get update 2>&1 | tail -1' --query 'value[0].message' -o tsv
```

2. NAT ゲートウェイ natgw-odai204（パブリック IP pip-natgw）を snet-web に関連付ける

ADMIN：

```
az network public-ip create -g rg-odai204 -n pip-natgw --sku Standard -o none
az network nat gateway create -g rg-odai204 -n natgw-odai204 --public-ip-addresses pip-natgw --idle-timeout 4 -o none
az network vnet subnet update -g rg-odai204 --vnet-name vnet-odai204 -n snet-web --nat-gateway natgw-odai204 -o none
NAT=$(az network public-ip show -g rg-odai204 -n pip-natgw --query ipAddress -o tsv); echo $NAT
```

確認：

```
[root@admin ~]# az vm run-command invoke -g rg-odai204 -n vm-web1 --command-id RunShellScript --scripts 'curl -s ifconfig.me' --query 'value[0].message' -o tsv
[root@admin ~]# echo $NAT
```

3. 両方の VM に nginx（index.html は VM 名）

ADMIN：

```
az vm run-command invoke -g rg-odai204 -n vm-web1 --command-id RunShellScript --scripts 'apt-get install -y nginx >/dev/null 2>&1; hostname > /var/www/html/index.html; systemctl is-active nginx' --query 'value[0].message' -o tsv
az vm run-command invoke -g rg-odai204 -n vm-web2 --command-id RunShellScript --scripts 'apt-get install -y nginx >/dev/null 2>&1; hostname > /var/www/html/index.html; systemctl is-active nginx' --query 'value[0].message' -o tsv
```

確認：

```
[root@admin ~]# az vm run-command invoke -g rg-odai204 -n vm-web2 --command-id RunShellScript --scripts 'curl -s localhost' --query 'value[0].message' -o tsv
```

4. ロード バランサー lb-web（Standard・パブリック）：フロントエンド・バックエンド プール・プローブ・規則・インバウンド NAT 規則

ADMIN：

```
az network public-ip create -g rg-odai204 -n pip-lb --sku Standard -o none
az network lb create -g rg-odai204 -n lb-web --sku Standard --public-ip-address pip-lb --frontend-ip-name fe-web --backend-pool-name bepool-web -o none
for v in vm-web1 vm-web2; do az network nic ip-config address-pool add -g rg-odai204 --nic-name ${v}VMNic --ip-config-name ipconfig1 --lb-name lb-web --address-pool bepool-web -o none; done
az network lb probe create -g rg-odai204 --lb-name lb-web -n hp-http --protocol Http --port 80 --path / --interval 5 -o none
az network lb rule create -g rg-odai204 --lb-name lb-web -n rule-http --protocol Tcp --frontend-port 80 --backend-port 80 --frontend-ip-name fe-web --backend-pool-name bepool-web --probe-name hp-http --disable-outbound-snat true --enable-tcp-reset true -o none
az network lb inbound-nat-rule create -g rg-odai204 --lb-name lb-web -n nat-ssh-web1 --protocol Tcp --frontend-port 50001 --backend-port 22 --frontend-ip-name fe-web -o none
az network nic ip-config inbound-nat-rule add -g rg-odai204 --nic-name vm-web1VMNic --ip-config-name ipconfig1 --lb-name lb-web --inbound-nat-rule nat-ssh-web1 -o none
az network lb inbound-nat-rule create -g rg-odai204 --lb-name lb-web -n nat-ssh-web2 --protocol Tcp --frontend-port 50002 --backend-port 22 --frontend-ip-name fe-web -o none
az network nic ip-config inbound-nat-rule add -g rg-odai204 --nic-name vm-web2VMNic --ip-config-name ipconfig1 --lb-name lb-web --inbound-nat-rule nat-ssh-web2 -o none
```

確認：

```
[root@admin ~]# az network lb show -g rg-odai204 -n lb-web --query '{fe:frontendIPConfigurations[0].name,pool:backendAddressPools[0].name,members:length(backendAddressPools[0].backendIPConfigurations),probe:probes[0].port,rule:loadBalancingRules[0].name,nat:inboundNatRules[].frontendPort}' -o json
```

5. NSG nsg-web：HTTP（インターネット）と SSH（事務所）を許可

ADMIN：

```
az network nsg rule create -g rg-odai204 --nsg-name nsg-web -n Allow-HTTP --priority 100 --access Allow --protocol Tcp --source-address-prefixes Internet --destination-port-ranges 80 -o none
az network nsg rule create -g rg-odai204 --nsg-name nsg-web -n Allow-SSH-Office --priority 110 --access Allow --protocol Tcp --source-address-prefixes 198.51.100.2 --destination-port-ranges 22 -o none
LB=$(az network public-ip show -g rg-odai204 -n pip-lb --query ipAddress -o tsv); echo $LB
```

確認：

```
[root@admin ~]# for i in 1 2 3 4 5 6; do curl -s http://$LB/; done | sort | uniq -c
[root@admin ~]# ssh -p 50001 azureuser@$LB
azureuser@（VM）:~$ hostname
azureuser@（VM）:~$ exit
[root@admin ~]# ssh -p 50002 azureuser@$LB
azureuser@（VM）:~$ hostname
azureuser@（VM）:~$ exit
```

6. vm-web1 の nginx を止めると、正常性プローブで外れて vm-web2 だけに振り分けられる（確かめたら戻す）

ADMIN：

```
az vm run-command invoke -g rg-odai204 -n vm-web1 --command-id RunShellScript --scripts 'systemctl stop nginx; systemctl is-active nginx' --query 'value[0].message' -o tsv
```

確認：

```
[root@admin ~]# for i in 1 2 3 4; do curl -s http://$LB/; done
[root@admin ~]# az vm run-command invoke -g rg-odai204 -n vm-web1 --command-id RunShellScript --scripts 'systemctl start nginx; systemctl is-active nginx' --query 'value[0].message' -o tsv
[root@admin ~]# sleep 2
[root@admin ~]# for i in 1 2 3 4 5 6; do curl -s http://$LB/; done | sort -u
```

考え方：NAT ゲートウェイはサブネットの「出口」、ロード バランサーは「入口」です。ロード バランサーは正常性プローブ（168.63.129.16 から HTTP 80）で応答する VM にだけ新しい接続を送ります。負荷分散規則の暗黙の SNAT（アウトバウンド SNAT）は使わず、送信は NAT ゲートウェイに任せます。実行コマンドは、VM エージェントが root でスクリプトを流す仕組みで、SSH できない VM の設定にも使えます。

<!--SEC a205-->
## 解答例 お題 205 ハブ＆スポークと Azure Firewall

1. ピアリング：ハブ ⇔ スポーク 2 つ（転送されたトラフィックを許可）

ADMIN：

```
for s in spoke1 spoke2; do az network vnet peering create -g rg-odai205 -n peer-hub-$s --vnet-name vnet-hub --remote-vnet vnet-$s --allow-vnet-access --allow-forwarded-traffic -o none; az network vnet peering create -g rg-odai205 -n peer-$s-hub --vnet-name vnet-$s --remote-vnet vnet-hub --allow-vnet-access --allow-forwarded-traffic -o none; done
```

確認：

```
[root@admin ~]# az network vnet peering list -g rg-odai205 --vnet-name vnet-hub -o table
```

2. ファイアウォール ポリシー fwp-odai205 とファイアウォール fw-odai205（vnet-hub・pip-fw）

ADMIN：

```
az network firewall policy create -g rg-odai205 -n fwp-odai205 --sku Standard -o none
az network public-ip create -g rg-odai205 -n pip-fw --sku Standard -o none
az network firewall create -g rg-odai205 -n fw-odai205 --vnet-name vnet-hub --public-ip pip-fw --firewall-policy fwp-odai205 --tier Standard -o none
FW=$(az network firewall show -g rg-odai205 -n fw-odai205 --query 'ipConfigurations[0].privateIPAddress' -o tsv); FWPIP=$(az network public-ip show -g rg-odai205 -n pip-fw --query ipAddress -o tsv); echo $FW $FWPIP
```

確認：

```
[root@admin ~]# echo $FW
[root@admin ~]# az network firewall list -g rg-odai205 -o table
```

3. 規則：DNAT（50022 → vm-spoke1:22）・ネットワーク（スポーク間 ICMP・SSH）・アプリケーション（Ubuntu のミラーと ifconfig.me）

ADMIN：

```
az network firewall policy rule-collection-group create -g rg-odai205 --policy-name fwp-odai205 -n DefaultDnatRuleCollectionGroup --priority 100 -o none
az network firewall policy rule-collection-group create -g rg-odai205 --policy-name fwp-odai205 -n DefaultNetworkRuleCollectionGroup --priority 200 -o none
az network firewall policy rule-collection-group create -g rg-odai205 --policy-name fwp-odai205 -n DefaultApplicationRuleCollectionGroup --priority 300 -o none
az network firewall policy rule-collection-group collection add-nat-collection -g rg-odai205 --policy-name fwp-odai205 --rule-collection-group-name DefaultDnatRuleCollectionGroup -n dnat-ssh --collection-priority 100 --action DNAT --rule-name ssh-spoke1 --source-addresses 198.51.100.2 --destination-addresses $FWPIP --destination-ports 50022 --ip-protocols TCP --translated-address 10.215.1.4 --translated-port 22 -o none
az network firewall policy rule-collection-group collection add-filter-collection -g rg-odai205 --policy-name fwp-odai205 --rule-collection-group-name DefaultNetworkRuleCollectionGroup -n net-spoke --collection-priority 200 --action Allow --rule-type NetworkRule --rule-name allow-spoke-icmp-ssh --source-addresses 10.215.0.0/16 10.225.0.0/16 --destination-addresses 10.215.0.0/16 10.225.0.0/16 --destination-ports 22 --ip-protocols TCP ICMP -o none
az network firewall policy rule-collection-group collection add-filter-collection -g rg-odai205 --policy-name fwp-odai205 --rule-collection-group-name DefaultApplicationRuleCollectionGroup -n app-web --collection-priority 300 --action Allow --rule-type ApplicationRule --rule-name allow-ubuntu --source-addresses 10.215.0.0/16 10.225.0.0/16 --protocols Http=80 Https=443 --target-fqdns '*.ubuntu.com' ifconfig.me -o none
```

確認：

```
[root@admin ~]# az network firewall policy rule-collection-group list -g rg-odai205 --policy-name fwp-odai205 --query '[].{group:name,priority:priority}' -o table
[root@admin ~]# az network firewall policy rule-collection-group list -g rg-odai205 --policy-name fwp-odai205 --query '[].ruleCollections[].name' -o tsv
```

4. ルート テーブル rt-spoke：0.0.0.0/0 → ファイアウォール。両方のスポークのサブネットに関連付ける

ADMIN：

```
az network route-table create -g rg-odai205 -n rt-spoke --disable-bgp-route-propagation true -o none
az network route-table route create -g rg-odai205 --route-table-name rt-spoke -n default-to-fw --address-prefix 0.0.0.0/0 --next-hop-type VirtualAppliance --next-hop-ip-address $FW -o none
for s in spoke1 spoke2; do az network vnet subnet update -g rg-odai205 --vnet-name vnet-$s -n snet-app --route-table rt-spoke -o none; done
```

確認：

```
[root@admin ~]# az network nic show-effective-route-table -g rg-odai205 -n vm-spoke1VMNic -o table
```

5. 確かめる：スポーク間 ping、ifconfig.me（ファイアウォールの IP）、apt、許可していない宛先は 470、DNAT で SSH

確認：

```
[root@admin ~]# az vm run-command invoke -g rg-odai205 -n vm-spoke1 --command-id RunShellScript --scripts 'ping -c 2 -W 1 10.225.1.4 | tail -2; curl -s ifconfig.me; echo; apt-get update 2>&1 | tail -1; curl -s -o /dev/null -w "%{http_code}\n" http://www.example.com/' --query 'value[0].message' -o tsv
[root@admin ~]# echo $FWPIP
[root@admin ~]# ssh -p 50022 azureuser@$FWPIP
azureuser@（VM）:~$ hostname
azureuser@（VM）:~$ exit
```

考え方：ピアリングは隣どうしだけで推移しないので、スポーク間の通信はハブのファイアウォールを経由させます。スポークのサブネットに 0.0.0.0/0 → ファイアウォールのプライベート IP（ユーザー定義ルート）を入れると、インターネット向けもスポーク間も、行きも戻りもファイアウォールを通ります。ファイアウォールは既定で拒否で、DNAT → ネットワーク → アプリケーションの順に規則を見ます。シェル変数（`$FW`・`$FWPIP`）は同じ端末で続けて使います。

<!--SEC a206-->
## 解答例 お題 206 VPN ゲートウェイで社内とつなぐ

1. GatewaySubnet と仮想ネットワーク ゲートウェイ vgw-odai206（VpnGw1AZ・BGP 65515）

ADMIN：

```
az network vnet subnet create -g rg-odai206 --vnet-name vnet-odai206 -n GatewaySubnet --address-prefixes 10.206.255.0/27 -o none
az network public-ip create -g rg-odai206 -n pip-vgw --sku Standard -o none
az network vnet-gateway create -g rg-odai206 -n vgw-odai206 --vnet vnet-odai206 --public-ip-addresses pip-vgw --gateway-type Vpn --vpn-type RouteBased --sku VpnGw1AZ --vpn-gateway-generation Generation1 --asn 65515 --no-wait
az network vnet-gateway wait -g rg-odai206 -n vgw-odai206 --created
```

確認：

```
[root@admin ~]# az network vnet-gateway show -g rg-odai206 -n vgw-odai206 --query '{state:provisioningState,sku:sku.name,asn:bgpSettings.asn,bgp:bgpSettings.bgpPeeringAddress}' -o json
[root@admin ~]# VGWIP=$(az network public-ip show -g rg-odai206 -n pip-vgw --query ipAddress -o tsv); echo $VGWIP
```

2. ローカル ネットワーク ゲートウェイ lng-office（BGP）と接続 cn-office

ADMIN：

```
az network local-gateway create -g rg-odai206 -n lng-office --gateway-ip-address 198.51.100.2 --asn 65010 --bgp-peering-address 192.168.255.1 -o none
az network vpn-connection create -g rg-odai206 -n cn-office --vnet-gateway1 vgw-odai206 --local-gateway2 lng-office --shared-key MinatoVpnKey2026 --enable-bgp -o none
```

確認：

```
[root@admin ~]# az network vpn-connection list -g rg-odai206 -o table
```

3. R1：IKEv2・IPsec のトンネル（Tunnel1 = BGP の住所 192.168.255.1）と BGP 65010

R1（{PIP} は pip-vgw の IP）：

```
enable
configure terminal
crypto ikev2 proposal AZ-PROP
 encryption aes-cbc-256
 integrity sha256
 group 14
exit
crypto ikev2 policy AZ-POL
 proposal AZ-PROP
exit
crypto ikev2 keyring AZ-KR
 peer AZURE
  address {PIP}
  pre-shared-key MinatoVpnKey2026
 exit
exit
crypto ikev2 profile AZ-PROF
 match identity remote address {PIP} 255.255.255.255
 authentication remote pre-share
 authentication local pre-share
 keyring local AZ-KR
exit
crypto ipsec transform-set AZ-TS esp-aes 256 esp-sha256-hmac
 mode tunnel
exit
crypto ipsec profile AZ-IPSEC
 set transform-set AZ-TS
 set ikev2-profile AZ-PROF
exit
interface Tunnel1
 description to Azure vgw-odai206
 ip address 192.168.255.1 255.255.255.255
 tunnel source GigabitEthernet0/0
 tunnel destination {PIP}
 tunnel mode ipsec ipv4
 tunnel protection ipsec profile AZ-IPSEC
exit
ip route 10.206.255.30 255.255.255.255 Tunnel1
router bgp 65010
 bgp log-neighbor-changes
 neighbor 10.206.255.30 remote-as 65515
 neighbor 10.206.255.30 ebgp-multihop 255
 neighbor 10.206.255.30 update-source Tunnel1
 address-family ipv4
 network 192.168.1.0 mask 255.255.255.0
 neighbor 10.206.255.30 activate
 exit-address-family
end
write memory
```

確認：

```
R1# show crypto ikev2 sa
R1# show ip bgp summary
```

4. ハブ ⇔ スポークのピアリング（ハブ：ゲートウェイ転送を許可、スポーク：リモート ゲートウェイを使う）

ADMIN：

```
az network vnet peering create -g rg-odai206 -n peer-hub-spoke --vnet-name vnet-odai206 --remote-vnet vnet-odai206-spoke --allow-vnet-access --allow-forwarded-traffic --allow-gateway-transit -o none
az network vnet peering create -g rg-odai206 -n peer-spoke-hub --vnet-name vnet-odai206-spoke --remote-vnet vnet-odai206 --allow-vnet-access --allow-forwarded-traffic --use-remote-gateways -o none
```

確認：

```
[root@admin ~]# az network vnet peering list -g rg-odai206 --vnet-name vnet-odai206-spoke -o table
```

5. 確かめる：接続の状態・BGP・学習したルート、社内から両方の VM へ

確認：

```
[root@admin ~]# az network vpn-connection show -g rg-odai206 -n cn-office --query connectionStatus -o tsv
[root@admin ~]# az network vnet-gateway list-bgp-peer-status -g rg-odai206 -n vgw-odai206 -o table
[root@admin ~]# az network vnet-gateway list-learned-routes -g rg-odai206 -n vgw-odai206 -o table
[root@admin ~]# az network vnet-gateway list-advertised-routes -g rg-odai206 -n vgw-odai206 --peer 192.168.255.1 -o table
[root@admin ~]# ping -c 2 10.206.1.4 | tail -2
[root@admin ~]# ping -c 2 10.216.1.4 | tail -2
R1# show ip route bgp
```

考え方：Azure の VPN ゲートウェイの BGP の相手は GatewaySubnet の中の IP（10.206.255.30）で、トンネルの中に共通のサブネットはありません。そこで R1 は、相手の IP へのスタティック ルート（Tunnel1）と ebgp-multihop を使い、自分の BGP の住所（192.168.255.1、ローカル ネットワーク ゲートウェイに書いた IP）をトンネルに付けて update-source にします。R1 の設定の {PIP} は pip-vgw の IP（`$VGWIP`、ポータルでは vgw-odai206 の概要のパブリック IP アドレス）に置きかえます。スポークは、ハブの「ゲートウェイ転送を許可」とスポークの「リモート ゲートウェイを使用」で、ハブの VPN ゲートウェイを使えます。

<!--SEC a207-->
## 解答例 お題 207 プライベート DNS とプライベート エンドポイント

1. サブネット（snet-pe・snet-dnsin）とストレージ アカウント（パブリック アクセス無効）

ADMIN：

```
az group create -n rg-odai207 -l japaneast -o none
az network vnet subnet create -g rg-odai206 --vnet-name vnet-odai206 -n snet-pe --address-prefixes 10.206.2.0/24 -o none
az network vnet subnet create -g rg-odai206 --vnet-name vnet-odai206 -n snet-dnsin --address-prefixes 10.206.3.0/28 --delegations Microsoft.Network/dnsResolvers -o none
az storage account create -g rg-odai207 -n stminato207lab --sku Standard_LRS --kind StorageV2 --public-network-access Disabled --allow-blob-public-access false -o none
```

確認：

```
[root@admin ~]# az storage account show -g rg-odai207 -n stminato207lab --query '{pna:publicNetworkAccess,blob:primaryEndpoints.blob}' -o json
[root@admin ~]# az storage container list --account-name stminato207lab --auth-mode key -o table
```

2. プライベート エンドポイント（blob）と privatelink のプライベート DNS ゾーン（VNet にリンク、ゾーン グループ）

ADMIN：

```
SID=$(az storage account show -g rg-odai207 -n stminato207lab --query id -o tsv); SNET=$(az network vnet subnet show -g rg-odai206 --vnet-name vnet-odai206 -n snet-pe --query id -o tsv); VNET=$(az network vnet show -g rg-odai206 -n vnet-odai206 --query id -o tsv)
az network private-endpoint create -g rg-odai207 -n pe-stminato207lab --subnet $SNET --private-connection-resource-id $SID --group-id blob --connection-name pe-stminato207lab -o none
az network private-dns zone create -g rg-odai207 -n privatelink.blob.core.windows.net -o none
az network private-dns link vnet create -g rg-odai207 -z privatelink.blob.core.windows.net -n link-vnet-odai206 -v $VNET -e false -o none
az network private-endpoint dns-zone-group create -g rg-odai207 --endpoint-name pe-stminato207lab -n default --private-dns-zone privatelink.blob.core.windows.net --zone-name blob -o none
```

確認：

```
[root@admin ~]# az network private-dns record-set a list -g rg-odai207 -z privatelink.blob.core.windows.net -o table
[root@admin ~]# az vm run-command invoke -g rg-odai206 -n vm-app1 --command-id RunShellScript --scripts 'nslookup stminato207lab.blob.core.windows.net | tail -4' --query 'value[0].message' -o tsv
```

3. プライベート DNS ゾーン minato.internal（自動登録）

ADMIN：

```
az network private-dns zone create -g rg-odai207 -n minato.internal -o none
az network private-dns link vnet create -g rg-odai207 -z minato.internal -n link-vnet-odai206-reg -v $VNET -e true -o none
```

確認：

```
[root@admin ~]# az network private-dns record-set a list -g rg-odai207 -z minato.internal -o table
[root@admin ~]# az vm run-command invoke -g rg-odai206 -n vm-app1 --command-id RunShellScript --scripts 'nslookup vm-app1.minato.internal | tail -2' --query 'value[0].message' -o tsv
```

4. DNS Private Resolver と受信エンドポイント（社内からの問い合わせを受ける）

ADMIN：

```
az dns-resolver create -g rg-odai207 -n dnspr-odai207 --id $VNET -o none
az dns-resolver inbound-endpoint create -g rg-odai207 --dns-resolver-name dnspr-odai207 -n in-odai207 --ip-configurations '[{"private-ip-allocation-method":"Dynamic","id":"'$(az network vnet subnet show -g rg-odai206 --vnet-name vnet-odai206 -n snet-dnsin --query id -o tsv)'"}]' --query 'ipConfigurations[0].privateIpAddress' -o tsv
```

確認：

```
[root@admin ~]# nslookup stminato207lab.blob.core.windows.net 10.206.3.4 | tail -3
[root@admin ~]# nslookup vm-app1.minato.internal 10.206.3.4 | tail -2
```

5. ADMIN の DNS を受信エンドポイントへ。プライベート エンドポイント経由でコンテナー・BLOB・SAS

ADMIN：

```
nmcli connection modify eth0 ipv4.dns 10.206.3.4
nmcli connection up eth0
az storage container create --account-name stminato207lab -n docs --auth-mode key -o tsv
echo 'hello from on-prem' > hello.txt
az storage blob upload --account-name stminato207lab -c docs -f hello.txt -n hello.txt --auth-mode key -o none
SAS=$(az storage container generate-sas --account-name stminato207lab -n docs --permissions r --expiry 2027-12-31T00:00Z -o tsv)
```

確認：

```
[root@admin ~]# cat /etc/resolv.conf
[root@admin ~]# nslookup stminato207lab.blob.core.windows.net | tail -3
[root@admin ~]# az storage blob list --account-name stminato207lab -c docs --auth-mode key -o table
[root@admin ~]# curl -s "https://stminato207lab.blob.core.windows.net/docs/hello.txt?$SAS"
[root@admin ~]# curl -s https://stminato207lab.blob.core.windows.net/docs/hello.txt | head -1
```

考え方：プライベート エンドポイントは「ストレージにプライベート IP を付ける」もので、名前がその IP に解決されて初めて使われます。Azure はストレージの名前を ＜名前＞.privatelink.blob.core.windows.net への CNAME にしていて、リンクした VNet では privatelink のプライベート DNS ゾーンの A レコード（10.206.2.4）が答えになります。社内からは、DNS Private Resolver の受信エンドポイント（10.206.3.4）に問い合わせると、VNet から見た答えが返ります。

<!--SEC a208-->
## 解答例 お題 208〜210 障害対応（Azure 編）

| 件 | 原因 | 直し方 |
| --- | --- | --- |
| 208-1 | nsg-web に優先度 200 の Deny-Internet-Temp（Internet からすべて拒否）が入り、Allow-HTTP が優先度 300 に下げられていた（SSH の Allow-SSH-Office 110 は遮断より先なので通る） | Deny-Internet-Temp を削除（Allow-HTTP は 300 のままでも効く。100 に戻してもよい） |
| 208-2 | 正常性プローブ hp-http のポートが 8080 に変わり、nginx（80）が応答しないので 2 台とも異常 → 新しい接続を送らない。インバウンド NAT 規則はプローブと関係ないので SSH は通る | hp-http のポートを 80 に戻す |
| 208-3 | snet-web から NAT ゲートウェイの関連付けが外れていた。プライベート サブネットで、負荷分散規則のアウトバウンド SNAT も無効なので出口がない | snet-web に natgw-odai204 を関連付ける |
| 209-1 | vnet-spoke2 の snet-app から rt-spoke の関連付けが外れていた。vm-spoke2 から 10.215.1.4 への戻りは 10.0.0.0/8 None（ピアリング先でない）で捨てられる | vnet-spoke2/snet-app に rt-spoke を関連付ける |
| 209-2 | ルート default-to-fw のネクスト ホップが 10.205.1.5（存在しない IP）になっていた。ファイアウォールの IP は 10.205.1.4 | ネクスト ホップ アドレスを 10.205.1.4 に直す |
| 209-3 | アプリケーション規則 allow-ubuntu の送信元が 10.215.0.0/16 だけになり、vm-spoke2（10.225.1.4）の HTTP はどの規則にも合わず 470 | allow-ubuntu の送信元に 10.225.0.0/16 を戻す |
| 210-1 | 接続 cn-office の共有キーが MinatoVpnKey2027 に変わり、R1（MinatoVpnKey2026）と合わないので IKE が成立しない | 接続の共有キーを MinatoVpnKey2026 に戻す（R1 と同じに） |
| 210-2 | スポーク側のピアリング peer-spoke-hub の「リモート ゲートウェイを使用」が無効。VPN ゲートウェイがスポーク（10.216.0.0/16）を広告せず、スポークにも社内へのルートがない | peer-spoke-hub でリモート ゲートウェイを使用する |
| 210-3 | privatelink.blob.core.windows.net の vnet-odai206 へのリンクが消されていた。受信エンドポイントが VNet から見た名前を引いても privatelink のゾーンが見えず、パブリック IP（20.60.172.4）を返す → パブリック ネットワーク アクセス無効で AuthorizationFailure | privatelink.blob.core.windows.net に vnet-odai206 へのリンクを作り直す（自動登録なし） |

ポータルでは：208-1 nsg-web → 受信セキュリティ規則 → Deny-Internet-Temp → 削除／208-2 lb-web → 正常性プローブ → hp-http → ポート 80／208-3 vnet-odai204 → サブネット → snet-web → NAT ゲートウェイ／209-1 rt-spoke → サブネット → ＋関連付け／209-2 rt-spoke → ルート → default-to-fw → ネクスト ホップ アドレス／209-3 fwp-odai205 → アプリケーション規則 → app-web → 編集 → 送信元／210-1 cn-office → 共有キー／210-2 vnet-odai206-spoke → ピアリング → peer-spoke-hub → リモート ゲートウェイ／210-3 privatelink.blob.core.windows.net → 仮想ネットワーク リンク → ＋追加。

208-1 の確かめ方と直し方（az コマンド）：

再現：

```
[root@admin ~]# LB=$(az network public-ip show -g rg-odai204 -n pip-lb --query ipAddress -o tsv)
[root@admin ~]# curl -s --connect-timeout 3 http://$LB/; echo rc=$?
[root@admin ~]# az network watcher test-ip-flow -g rg-odai204 --vm vm-web1 --direction Inbound --protocol TCP --local 10.204.1.4:80 --remote 198.51.100.2:50000 -o tsv
```

ADMIN（直す）：

```
az network nsg rule delete -g rg-odai204 --nsg-name nsg-web -n Deny-Internet-Temp
```

確認：

```
[root@admin ~]# for i in 1 2 3 4; do curl -s http://$LB/; done | sort -u
```

208-2 の確かめ方と直し方（az コマンド）：

再現：

```
[root@admin ~]# LB=$(az network public-ip show -g rg-odai204 -n pip-lb --query ipAddress -o tsv)
[root@admin ~]# curl -s --connect-timeout 3 http://$LB/; echo rc=$?
[root@admin ~]# az network lb probe list -g rg-odai204 --lb-name lb-web --query '[].{name:name,port:port}' -o tsv
```

ADMIN（直す）：

```
az network lb probe update -g rg-odai204 --lb-name lb-web -n hp-http --port 80 -o none
```

確認：

```
[root@admin ~]# sleep 2
[root@admin ~]# for i in 1 2 3 4; do curl -s http://$LB/; done | sort -u
```

208-3 の確かめ方と直し方（az コマンド）：

再現：

```
[root@admin ~]# az vm run-command invoke -g rg-odai204 -n vm-web1 --command-id RunShellScript --scripts 'apt-get update 2>&1 | tail -1' --query 'value[0].message' -o tsv
[root@admin ~]# az network vnet subnet show -g rg-odai204 --vnet-name vnet-odai204 -n snet-web --query natGateway -o tsv
```

ADMIN（直す）：

```
az network vnet subnet update -g rg-odai204 --vnet-name vnet-odai204 -n snet-web --nat-gateway natgw-odai204 -o none
```

確認：

```
[root@admin ~]# az vm run-command invoke -g rg-odai204 -n vm-web1 --command-id RunShellScript --scripts 'apt-get update 2>&1 | tail -1; curl -s ifconfig.me' --query 'value[0].message' -o tsv
```

209-1 の確かめ方と直し方（az コマンド）：

再現：

```
[root@admin ~]# az vm run-command invoke -g rg-odai205 -n vm-spoke1 --command-id RunShellScript --scripts 'ping -c 2 -W 1 10.225.1.4 | tail -2' --query 'value[0].message' -o tsv
[root@admin ~]# az network nic show-effective-route-table -g rg-odai205 -n vm-spoke2VMNic -o table
```

ADMIN（直す）：

```
az network vnet subnet update -g rg-odai205 --vnet-name vnet-spoke2 -n snet-app --route-table rt-spoke -o none
```

確認：

```
[root@admin ~]# az vm run-command invoke -g rg-odai205 -n vm-spoke1 --command-id RunShellScript --scripts 'ping -c 2 -W 1 10.225.1.4 | tail -2' --query 'value[0].message' -o tsv
```

209-2 の確かめ方と直し方（az コマンド）：

再現：

```
[root@admin ~]# az vm run-command invoke -g rg-odai205 -n vm-spoke1 --command-id RunShellScript --scripts 'apt-get update 2>&1 | tail -1' --query 'value[0].message' -o tsv
[root@admin ~]# az network watcher show-next-hop -g rg-odai205 --vm vm-spoke1 --source-ip 10.215.1.4 --dest-ip 8.8.8.8 -o tsv
```

ADMIN（直す）：

```
az network route-table route update -g rg-odai205 --route-table-name rt-spoke -n default-to-fw --next-hop-ip-address 10.205.1.4 -o none
```

確認：

```
[root@admin ~]# az vm run-command invoke -g rg-odai205 -n vm-spoke1 --command-id RunShellScript --scripts 'apt-get update 2>&1 | tail -1; ping -c 2 -W 1 10.225.1.4 | tail -2' --query 'value[0].message' -o tsv
```

209-3 の確かめ方と直し方（az コマンド）：

再現：

```
[root@admin ~]# az vm run-command invoke -g rg-odai205 -n vm-spoke2 --command-id RunShellScript --scripts 'apt-get update 2>&1 | tail -3; curl -s http://azure.archive.ubuntu.com/' --query 'value[0].message' -o tsv
```

ADMIN（直す）：

```
az network firewall policy rule-collection-group collection rule remove -g rg-odai205 --policy-name fwp-odai205 --rule-collection-group-name DefaultApplicationRuleCollectionGroup --collection-name app-web -n allow-ubuntu -o none
az network firewall policy rule-collection-group collection rule add -g rg-odai205 --policy-name fwp-odai205 --rule-collection-group-name DefaultApplicationRuleCollectionGroup --collection-name app-web -n allow-ubuntu --rule-type ApplicationRule --source-addresses 10.215.0.0/16 10.225.0.0/16 --protocols Http=80 Https=443 --target-fqdns '*.ubuntu.com' ifconfig.me -o none
```

確認：

```
[root@admin ~]# az vm run-command invoke -g rg-odai205 -n vm-spoke2 --command-id RunShellScript --scripts 'apt-get update 2>&1 | tail -1' --query 'value[0].message' -o tsv
```

210-1 の確かめ方と直し方（az コマンド）：

再現：

```
[root@admin ~]# ping -c 2 -W 1 10.206.1.4 | tail -2
[root@admin ~]# az network vpn-connection show -g rg-odai206 -n cn-office --query connectionStatus -o tsv
```

ADMIN（直す）：

```
az network vpn-connection shared-key update -g rg-odai206 --connection-name cn-office --value MinatoVpnKey2026 -o none
```

確認：

```
[root@admin ~]# az network vpn-connection show -g rg-odai206 -n cn-office --query connectionStatus -o tsv
[root@admin ~]# ping -c 2 10.206.1.4 | tail -2
```

210-2 の確かめ方と直し方（az コマンド）：

再現：

```
[root@admin ~]# ping -c 2 -W 1 10.216.1.4 | tail -2
[root@admin ~]# az network vnet peering show -g rg-odai206 --vnet-name vnet-odai206-spoke -n peer-spoke-hub --query useRemoteGateways -o tsv
```

ADMIN（直す）：

```
az network vnet peering update -g rg-odai206 --vnet-name vnet-odai206-spoke -n peer-spoke-hub --set useRemoteGateways=true -o none
```

確認：

```
[root@admin ~]# ping -c 2 10.216.1.4 | tail -2
```

210-3 の確かめ方と直し方（az コマンド）：

再現：

```
[root@admin ~]# az storage blob list --account-name stminato207lab -c docs --auth-mode key -o table
[root@admin ~]# nslookup stminato207lab.blob.core.windows.net | tail -3
```

ADMIN（直す）：

```
az network private-dns link vnet create -g rg-odai207 -z privatelink.blob.core.windows.net -n link-vnet-odai206 -v $(az network vnet show -g rg-odai206 -n vnet-odai206 --query id -o tsv) -e false -o none
```

確認：

```
[root@admin ~]# nslookup stminato207lab.blob.core.windows.net | tail -3
[root@admin ~]# az storage blob list --account-name stminato207lab -c docs --auth-mode key -o table
```

