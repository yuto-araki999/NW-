"""お題 145：VPC ピアリング・Transit Gateway・Site-to-Site VPN・Direct Connect・Route 53 Resolver"""
from harness import H
import json, re, sys
h = H()
h.tpl("odai146")
h.js("(async function(){ for(let i=0;i<160;i++){ if(axInstList(App.net).every(d=>!d.ec2.ud||d.ec2.udDone)) return 1; await new Promise(r=>setTimeout(r,250)); } return 0; })()")
STOP = sys.argv[1] if len(sys.argv) > 1 else "all"
V = ["MV=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)",
     "DV=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=dev-vpc --query 'Vpcs[0].VpcId' --output text)",
     "SV=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=shared-vpc --query 'Vpcs[0].VpcId' --output text)",
     "WSG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=web-sg --query 'SecurityGroups[0].GroupId' --output text)",
     "SSG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=shared-sg --query 'SecurityGroups[0].GroupId' --output text)",
     "ACL=$(aws ec2 describe-network-acls --filters Name=tag:Name,Values=private-acl --query 'NetworkAcls[0].NetworkAclId' --output text)",
     "PRT=$(aws ec2 describe-route-tables --filters Name=vpc-id,Values=$MV Name=tag:Name,Values=private-rt-a,private-rt-c --query 'RouteTables[].RouteTableId' --output text)"]
h.run("ADMIN", V)

# ① peering minato-vpc <-> dev-vpc
o = h.run("ADMIN", [
 "PCX=$(aws ec2 create-vpc-peering-connection --vpc-id $MV --peer-vpc-id $DV --tag-specifications 'ResourceType=vpc-peering-connection,Tags=[{Key=Name,Value=minato-dev}]' --query VpcPeeringConnection.VpcPeeringConnectionId --output text); echo $PCX",
 "aws ec2 describe-vpc-peering-connections --vpc-peering-connection-ids $PCX --query 'VpcPeeringConnections[0].Status.Code' --output text",
 "aws ec2 accept-vpc-peering-connection --vpc-peering-connection-id $PCX --query VpcPeeringConnection.Status.Code --output text",
 "for r in $PRT; do aws ec2 create-route --route-table-id $r --destination-cidr-block 10.146.0.0/16 --vpc-peering-connection-id $PCX --query Return --output text; done"])
h.ok(re.search(r"pcx-0[0-9a-f]{16}", o) and "pending-acceptance" in o and "\nactive" in o, "peering requested and accepted", o[-900:])
o = h.run("dev1", ["curl -s -m 3 http://10.139.11.10/; echo rc=$?"])
h.ok("rc=28" in o, "only one side has a route: no answer", o)
o = h.run("ADMIN", ["DRT=$(aws ec2 describe-route-tables --filters Name=tag:Name,Values=dev-rt --query 'RouteTables[0].RouteTableId' --output text)",
 "aws ec2 create-route --route-table-id $DRT --destination-cidr-block 10.139.0.0/16 --vpc-peering-connection-id $PCX --query Return --output text",
 "aws ec2 authorize-security-group-ingress --group-id $WSG --protocol tcp --port 80 --cidr 10.146.0.0/16 --query Return --output text"])
o = h.run("dev1", ["curl -s -m 3 http://10.139.11.10/; echo rc=$?"])
h.ok("rc=28" in o, "routes and SG are not enough: the private-acl NACL drops 10.146.0.0/16", o)
o = h.run("ADMIN", ["aws ec2 create-network-acl-entry --network-acl-id $ACL --ingress --rule-number 120 --protocol -1 --cidr-block 10.146.0.0/16 --rule-action allow"])
o = h.run("dev1", ["curl -s -m 3 http://10.139.11.10/; echo rc=$?", "curl -s -m 3 https://www.example.com/ >/dev/null; echo rc=$?"])
h.ok("ip-10-139-11-10" in o and re.findall(r"^rc=\d+", o, re.M) == ["rc=0", "rc=28"], "dev1 reaches web1 over the peering, but not the internet through minato-vpc's NAT (no transit)", o)

if STOP == "1": h.done(); sys.exit()
# ② Transit Gateway with two route tables
o = h.run("ADMIN", [
 "TGW=$(aws ec2 create-transit-gateway --description minato --options AmazonSideAsn=64512,DefaultRouteTableAssociation=disable,DefaultRouteTablePropagation=disable --tag-specifications 'ResourceType=transit-gateway,Tags=[{Key=Name,Value=minato-tgw}]' --query TransitGateway.TransitGatewayId --output text); echo $TGW",
 "RA=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=private-a --query 'Subnets[0].SubnetId' --output text); RC=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=private-c --query 'Subnets[0].SubnetId' --output text)",
 "SA=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=shared-a --query 'Subnets[0].SubnetId' --output text); SC=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=shared-c --query 'Subnets[0].SubnetId' --output text)",
 "MATT=$(aws ec2 create-transit-gateway-vpc-attachment --transit-gateway-id $TGW --vpc-id $MV --subnet-ids $RA $RC --query TransitGatewayVpcAttachment.TransitGatewayAttachmentId --output text)",
 "SATT=$(aws ec2 create-transit-gateway-vpc-attachment --transit-gateway-id $TGW --vpc-id $SV --subnet-ids $SA $SC --query TransitGatewayVpcAttachment.TransitGatewayAttachmentId --output text)",
 "RTP=$(aws ec2 create-transit-gateway-route-table --transit-gateway-id $TGW --tag-specifications 'ResourceType=transit-gateway-route-table,Tags=[{Key=Name,Value=rt-prod}]' --query TransitGatewayRouteTable.TransitGatewayRouteTableId --output text)",
 "RTS=$(aws ec2 create-transit-gateway-route-table --transit-gateway-id $TGW --tag-specifications 'ResourceType=transit-gateway-route-table,Tags=[{Key=Name,Value=rt-shared}]' --query TransitGatewayRouteTable.TransitGatewayRouteTableId --output text)",
 "aws ec2 associate-transit-gateway-route-table --transit-gateway-route-table-id $RTP --transit-gateway-attachment-id $MATT --query Association.State --output text",
 "aws ec2 associate-transit-gateway-route-table --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $SATT --query Association.State --output text",
 "aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTP --transit-gateway-attachment-id $SATT --query Propagation.State --output text",
 "aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $MATT --query Propagation.State --output text",
 "aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $SATT --query Propagation.State --output text",
 "for r in $PRT; do aws ec2 create-route --route-table-id $r --destination-cidr-block 10.200.0.0/16 --transit-gateway-id $TGW --query Return --output text; done",
 "SRT=$(aws ec2 describe-route-tables --filters Name=tag:Name,Values=shared-rt --query 'RouteTables[0].RouteTableId' --output text)",
 "aws ec2 create-route --route-table-id $SRT --destination-cidr-block 10.139.0.0/16 --transit-gateway-id $TGW --query Return --output text",
 "aws ec2 authorize-security-group-ingress --group-id $SSG --protocol tcp --port 80 --cidr 10.139.0.0/16 --query Return --output text",
 "aws ec2 search-transit-gateway-routes --transit-gateway-route-table-id $RTP --filters Name=type,Values=propagated --query 'Routes[].[DestinationCidrBlock,State]' --output text"])
h.ok(re.search(r"tgw-0[0-9a-f]{16}", o) and o.count("associating") == 2 and o.count("enabled") == 3 and "10.200.0.0/16\tactive" in o and "An error occurred" not in o, "TGW, attachments, two route tables, VPC routes", o[-1500:])
o = h.run("web1", ["curl -s -m 3 http://10.200.1.10/; echo rc=$?"])
h.ok("ip-10-200-1-10" in o and "rc=0" in o, "web1 -> svc1 through the TGW", o)
o = h.run("dev1", ["curl -s -m 3 http://10.200.1.10/; echo rc=$?"])
h.ok("rc=28" in o, "dev1 cannot use the peering to reach the TGW (no transit)", o)

if STOP == "2": h.done(); sys.exit()
# ③ Site-to-Site VPN to the TGW, BGP with R1
o = h.run("ADMIN", [
 "CGW=$(aws ec2 create-customer-gateway --type ipsec.1 --public-ip 198.51.100.2 --bgp-asn 65000 --tag-specifications 'ResourceType=customer-gateway,Tags=[{Key=Name,Value=minato-r1}]' --query CustomerGateway.CustomerGatewayId --output text); echo $CGW",
 "VPN=$(aws ec2 create-vpn-connection --type ipsec.1 --customer-gateway-id $CGW --transit-gateway-id $TGW --options StaticRoutesOnly=false --query VpnConnection.VpnConnectionId --output text); echo $VPN",
 "VATT=$(aws ec2 describe-transit-gateway-attachments --filters Name=resource-id,Values=$VPN --query 'TransitGatewayAttachments[0].TransitGatewayAttachmentId' --output text); echo $VATT",
 "aws ec2 associate-transit-gateway-route-table --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $VATT --query Association.State --output text",
 "aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTP --transit-gateway-attachment-id $VATT --query Propagation.State --output text",
 "aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $VATT --query Propagation.State --output text",
 "aws ec2 get-vpn-connection-device-sample-configuration --vpn-connection-id $VPN --vpn-connection-device-type-id 7125681a --output text > r1-vpn.txt; grep -c neighbor r1-vpn.txt",
 "aws ec2 describe-vpn-connections --vpn-connection-ids $VPN --query 'VpnConnections[0].VgwTelemetry[].Status' --output text"])
h.ok(re.search(r"vpn-0[0-9a-f]{16}", o) and "tgw-attach-0" in o and "\n2\n" in o and "DOWN\tDOWN" in o, "VPN to the TGW (tunnels down until R1 is configured)", o[-1200:])
cfg = h.js("(function(){ const x=axVpnAll(App.net)[0]; return App.net.awsCgwConfig(x.gw.id,x.v.id).join('\\n'); })()").split("\n")
o = h.run("R1", ["", "enable", "configure terminal"] + [l for l in cfg if not l.startswith("!")] + ["end", "show ip bgp summary", "show ip route bgp"])
h.ok("10.139.0.0/16" in o and "10.200.0.0/16" in o, "R1 learns minato-vpc and shared-vpc by BGP", o[-1800:])
o = h.run("ADMIN", ["aws ec2 describe-vpn-connections --vpn-connection-ids $VPN --query 'VpnConnections[0].VgwTelemetry[].[Status,StatusMessage]' --output text",
                    "aws ec2 search-transit-gateway-routes --transit-gateway-route-table-id $RTP --filters Name=attachment.resource-type,Values=vpn --query 'Routes[].DestinationCidrBlock' --output text"])
h.ok("UP\t1 BGP ROUTES" in o and "192.168.1.0/24" in o, "tunnels UP, the TGW learned 192.168.1.0/24", o)
o = h.run("ADMIN", ["for r in $PRT; do aws ec2 create-route --route-table-id $r --destination-cidr-block 192.168.0.0/16 --transit-gateway-id $TGW --query Return --output text; done",
                    "aws ec2 create-route --route-table-id $SRT --destination-cidr-block 192.168.0.0/16 --transit-gateway-id $TGW --query Return --output text",
                    "aws ec2 authorize-security-group-ingress --group-id $WSG --protocol tcp --port 80 --cidr 192.168.0.0/16 --query Return --output text",
                    "aws ec2 authorize-security-group-ingress --group-id $SSG --protocol tcp --port 80 --cidr 192.168.0.0/16 --query Return --output text",
                    "aws ec2 create-network-acl-entry --network-acl-id $ACL --ingress --rule-number 130 --protocol -1 --cidr-block 192.168.0.0/16 --rule-action allow",
                    "curl -s -m 5 http://10.139.11.10/; echo rc=$?", "curl -s -m 5 http://10.200.1.10/; echo rc=$?", "curl -s -m 3 http://10.146.1.10/; echo rc=$?"])
h.ok("ip-10-139-11-10" in o and "ip-10-200-1-10" in o and re.findall(r"^rc=\d+", o, re.M) == ["rc=0", "rc=0", "rc=28"], "ADMIN reaches web1 and svc1 over the VPN; dev-vpc stays out", o[-1200:])

if STOP == "3": h.done(); sys.exit()
# ④ Direct Connect: DX gateway, transit VIF, association; R1 subinterface + BGP
o = h.run("ADMIN", [
 "DXC=$(aws directconnect describe-connections --query 'connections[0].connectionId' --output text); echo $DXC",
 "DXGW=$(aws directconnect create-direct-connect-gateway --direct-connect-gateway-name minato-dxgw --amazon-side-asn 64513 --query directConnectGateway.directConnectGatewayId --output text)",
 "aws directconnect create-transit-virtual-interface --connection-id $DXC --new-transit-virtual-interface-allocation virtualInterfaceName=minato-tvif,vlan=100,asn=65000,mtu=1500,amazonAddress=169.254.100.2/30,customerAddress=169.254.100.1/30,directConnectGatewayId=$DXGW --query virtualInterface.virtualInterfaceState --output text",
 "aws directconnect create-direct-connect-gateway-association --direct-connect-gateway-id $DXGW --gateway-id $TGW --add-allowed-prefixes-to-direct-connect-gateway cidr=10.139.0.0/16 cidr=10.200.0.0/16 --query directConnectGatewayAssociation.associationState --output text",
 "DATT=$(aws ec2 describe-transit-gateway-attachments --filters Name=resource-type,Values=direct-connect-gateway --query 'TransitGatewayAttachments[0].TransitGatewayAttachmentId' --output text); echo $DATT",
 "aws ec2 associate-transit-gateway-route-table --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $DATT --query Association.State --output text",
 "aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTP --transit-gateway-attachment-id $DATT --query Propagation.State --output text",
 "aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $DATT --query Propagation.State --output text"])
h.ok(re.search(r"dxcon-\w{8}", o) and "available" in o and "associating" in o and "tgw-attach-0" in o and "An error occurred" not in o, "DX gateway, transit VIF, association with the TGW", o[-1300:])
o = h.run("R1", ["configure terminal", "interface GigabitEthernet0/2", "no shutdown", "interface GigabitEthernet0/2.100", "encapsulation dot1Q 100", "ip address 169.254.100.1 255.255.255.252", "exit",
                 "router bgp 65000", "neighbor 169.254.100.2 remote-as 64513", "end", "show ip bgp summary", "show ip bgp 10.139.0.0", "show ip route 10.139.0.0"])
h.ok("169.254.100.2" in o and "64513" in o, "R1 peers with the DX router", o[-1800:])
o = h.run("ADMIN", ["aws directconnect describe-virtual-interfaces --query 'virtualInterfaces[0].bgpPeers[0].bgpStatus' --output text",
                    "aws ec2 search-transit-gateway-routes --transit-gateway-route-table-id $RTP --filters Name=route-search.exact-match,Values=192.168.1.0/24 --query 'Routes[0].TransitGatewayAttachments[0].ResourceType' --output text",
                    "curl -s -m 5 http://10.139.11.10/; echo rc=$?"])
h.ok(o.split("\n")[1].strip() == "up" or "\nup\n" in o, "VIF BGP up", o)
h.ok("direct-connect-gateway" in o and "ip-10-139-11-10" in o, "the TGW prefers Direct Connect over the VPN for 192.168.1.0/24", o)

if STOP == "4": h.done(); sys.exit()
# ⑤ Route 53 Resolver: inbound for minato.internal from DNS1, outbound rule for corp.minato.local
o = h.run("ADMIN", [
 "RSG=$(aws ec2 create-security-group --group-name resolver-sg --description 'route 53 resolver' --vpc-id $MV --query GroupId --output text)",
 "aws ec2 authorize-security-group-ingress --group-id $RSG --ip-permissions IpProtocol=udp,FromPort=53,ToPort=53,IpRanges=[{CidrIp=192.168.0.0/16}] IpProtocol=tcp,FromPort=53,ToPort=53,IpRanges=[{CidrIp=192.168.0.0/16}] --query Return --output text",
 "IN=$(aws route53resolver create-resolver-endpoint --name minato-inbound --creator-request-id in-1 --direction INBOUND --security-group-ids $RSG --ip-addresses SubnetId=$RA SubnetId=$RC --query ResolverEndpoint.Id --output text); echo $IN",
 "aws route53resolver list-resolver-endpoint-ip-addresses --resolver-endpoint-id $IN --query 'IpAddresses[].Ip' --output text",
 "aws route53resolver create-resolver-endpoint --name x --creator-request-id x --direction INBOUND --security-group-ids $RSG --ip-addresses SubnetId=$RA; echo rc=$?"])
ips = re.findall(r"10\.139\.1[12]\.\d+", o.split("\n")[-4] if o else "")
ins = re.findall(r"(10\.139\.1[12]\.\d+)", o)
h.ok(re.search(r"rslvr-in-[0-9a-f]{17}", o) and len(set(ins)) >= 2 and "RSLVR-00410" in o, "inbound endpoint with two IPs (one IP is refused)", o[-1200:])
fw = "; ".join(sorted(set(ins))[:2])
o = h.run("DNS1", ["cat >> /etc/named.conf <<'EOF'", "zone \"minato.internal\" IN {", "\ttype forward;", "\tforward only;", "\tforwarders { " + fw + "; };", "};", "EOF", "named-checkconf; echo rc=$?", "systemctl reload named", "dig +short @127.0.0.1 web1.minato.internal"])
h.ok("rc=0" in o and "10.139.11.10" in o, "DNS1 forwards minato.internal to the inbound endpoint", o[-700:])
o = h.run("ADMIN", ["dig +short web1.minato.internal", "curl -s -m 5 http://web1.minato.internal/; echo rc=$?"])
h.ok("10.139.11.10" in o and "ip-10-139-11-10" in o, "ADMIN uses the AWS private name through DNS1", o)
o = h.run("ADMIN", [
 "OSG=$(aws ec2 create-security-group --group-name resolver-out-sg --description 'resolver outbound' --vpc-id $MV --query GroupId --output text)",
 "OUT=$(aws route53resolver create-resolver-endpoint --name minato-outbound --creator-request-id out-1 --direction OUTBOUND --security-group-ids $OSG --ip-addresses SubnetId=$RA SubnetId=$RC --query ResolverEndpoint.Id --output text); echo $OUT",
 "RULE=$(aws route53resolver create-resolver-rule --name corp-forward --creator-request-id r-1 --rule-type FORWARD --domain-name corp.minato.local --resolver-endpoint-id $OUT --target-ips Ip=192.168.1.53,Port=53 --query ResolverRule.Id --output text); echo $RULE",
 "aws route53resolver associate-resolver-rule --resolver-rule-id $RULE --vpc-id $MV --query ResolverRuleAssociation.Status --output text"])
h.ok(re.search(r"rslvr-out-[0-9a-f]{17}", o) and re.search(r"rslvr-rr-[0-9a-f]{17}", o) and "CREATING" in o, "outbound endpoint, forwarding rule, association", o[-900:])
o = h.run("web1", ["dnf install -y bind-utils >/dev/null 2>&1", "dig +short intranet.corp.minato.local", "dig +short www.example.com | tail -1", "dig +short intranet.corp.minato.local @169.254.169.253"])
h.ok(o.count("192.168.1.80") >= 2, "web1 resolves corp.minato.local through the outbound endpoint", o)
o = h.run("dev1", ["dnf install -y bind-utils >/dev/null 2>&1", "dig intranet.corp.minato.local | grep status"])
h.ok("NXDOMAIN" in o, "dev-vpc has no rule associated: NXDOMAIN", o)

# console
h.js("(awcOpen('vpc:tgwrts'),1)"); t = h.js("document.getElementById('awsWin').innerText")
h.ok("rt-prod" in t and "rt-shared" in t, "console: TGW route tables", t[-500:])
rtp = h.js("axTgws(App.net)[0].aws.rtbs.filter(r=>r.name==='rt-prod')[0].id")
h.js("(awcOpen('vpc:tgwrts','%s'),1)" % rtp); t = h.js("document.getElementById('awsWin').innerText")
h.ok("192.168.1.0/24" in t and "伝播済み" in t and "10.200.0.0/16" in t, "console: rt-prod routes", t[-700:])
h.js("(awcOpen('vpc:vpns'),1)"); t = h.js("document.getElementById('awsWin').innerText")
h.ok("UP / UP" in t, "console: VPN tunnels", t[-400:])
h.js("(awcOpen('dx:vifs'),1)"); t = h.js("document.getElementById('awsWin').innerText")
h.ok("minato-tvif" in t and "up" in t, "console: DX VIF", t[-400:])
h.js("(awcOpen('route53:rules'),1)"); t = h.js("document.getElementById('awsWin').innerText")
h.ok("corp.minato.local." in t and "192.168.1.53:53" in t, "console: resolver rule", t[-400:])
h.done()
