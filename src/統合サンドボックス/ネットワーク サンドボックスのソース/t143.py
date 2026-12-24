"""お題 142：Route 53（ヘルスチェック・フェイルオーバー・エイリアス・MX/TXT・プライベートホストゾーン）"""
from harness import H
import json, re
h = H()
h.tpl("odai143")
h.js("(async function(){ for(let i=0;i<120;i++){ if(axInstList(App.net).every(d=>!d.ec2.ud||d.ec2.udDone)) return 1; await new Promise(r=>setTimeout(r,250)); } return 0; })()")
o = h.run("ADMIN", [
 "ZID=$(aws route53 list-hosted-zones-by-name --dns-name minato-shop.jp --query 'HostedZones[0].Id' --output text)", "echo $ZID",
 "ALB=$(aws elbv2 describe-load-balancers --names web-alb --query 'LoadBalancers[0].DNSName' --output text)",
 "SORRY=$(aws ec2 describe-addresses --filters Name=tag:Name,Values=sorry-eip --query 'Addresses[0].PublicIp' --output text)", "echo $ALB $SORRY",
 "HC=$(aws route53 create-health-check --caller-reference web-alb-hc-1 --health-check-config Type=HTTP,FullyQualifiedDomainName=$ALB,Port=80,ResourcePath=/health,RequestInterval=10,FailureThreshold=2 --query HealthCheck.Id --output text)",
 "aws route53 get-health-check-status --health-check-id $HC --query 'HealthCheckObservations[0].StatusReport.Status' --output text",
 "cat > www.json <<EOF", "{\"Changes\": [",
 " {\"Action\": \"CREATE\", \"ResourceRecordSet\": {\"Name\": \"www.minato-shop.jp\", \"Type\": \"A\", \"SetIdentifier\": \"primary\", \"Failover\": \"PRIMARY\", \"HealthCheckId\": \"$HC\",",
 "   \"AliasTarget\": {\"HostedZoneId\": \"Z14GRHDCWA56QT\", \"DNSName\": \"dualstack.$ALB\", \"EvaluateTargetHealth\": true}}},",
 " {\"Action\": \"CREATE\", \"ResourceRecordSet\": {\"Name\": \"www.minato-shop.jp\", \"Type\": \"A\", \"SetIdentifier\": \"secondary\", \"Failover\": \"SECONDARY\", \"TTL\": 60, \"ResourceRecords\": [{\"Value\": \"$SORRY\"}]}},",
 " {\"Action\": \"CREATE\", \"ResourceRecordSet\": {\"Name\": \"minato-shop.jp\", \"Type\": \"A\", \"AliasTarget\": {\"HostedZoneId\": \"$(basename $ZID)\", \"DNSName\": \"www.minato-shop.jp\", \"EvaluateTargetHealth\": true}}},",
 " {\"Action\": \"CREATE\", \"ResourceRecordSet\": {\"Name\": \"minato-shop.jp\", \"Type\": \"MX\", \"TTL\": 3600, \"ResourceRecords\": [{\"Value\": \"10 mail.minato-shop.jp\"}]}},",
 " {\"Action\": \"CREATE\", \"ResourceRecordSet\": {\"Name\": \"minato-shop.jp\", \"Type\": \"TXT\", \"TTL\": 3600, \"ResourceRecords\": [{\"Value\": \"\\\"v=spf1 -all\\\"\"}]}}",
 "]}", "EOF",
 "aws route53 change-resource-record-sets --hosted-zone-id $ZID --change-batch file://www.json --query ChangeInfo.Status --output text",
 "aws route53 list-resource-record-sets --hosted-zone-id $ZID --query 'ResourceRecordSets[].[Name,Type,SetIdentifier]' --output text",
])
print(o[-1600:])
h.ok("Success: HTTP Status Code 200" in o and "PENDING" in o and "www.minato-shop.jp.\tA\tprimary" in o.replace(" ", "\t") and "An error occurred" not in o, "health check, failover records, apex alias, MX/TXT", o)
alb_ips = json.loads(h.js("JSON.stringify(axLbNodes(App.net,axLbBy(App.net,'web-alb')).map(n=>n.E.pub))"))
o = h.run("ADMIN", ["dig +short www.minato-shop.jp", "dig +short minato-shop.jp", "dig +short MX minato-shop.jp", "dig +short TXT minato-shop.jp", "curl -s http://www.minato-shop.jp/"])
print(o)
h.ok(all(ip in o for ip in alb_ips) and "10 mail.minato-shop.jp." in o and "v=spf1 -all" in o and re.search(r"i-[0-9a-f]{17} ap-northeast-1[ac]", o), "www and apex -> ALB, MX, TXT, curl through the name", o)
# error: CNAME at apex
o = h.run("ADMIN", ["aws route53 change-resource-record-sets --hosted-zone-id $ZID --change-batch '{\"Changes\":[{\"Action\":\"CREATE\",\"ResourceRecordSet\":{\"Name\":\"minato-shop.jp\",\"Type\":\"CNAME\",\"TTL\":300,\"ResourceRecords\":[{\"Value\":\"x.example.com\"}]}}]}'; echo rc=$?"])
h.ok("not permitted at apex" in o and "rc=254" in o, "CNAME at the apex is refused", o)
# failover: the ASG goes to 0 -> no healthy targets -> sorry
o = h.run("ADMIN", ["aws autoscaling update-auto-scaling-group --auto-scaling-group-name web-asg --min-size 0 --desired-capacity 0",
                    "aws route53 get-health-check-status --health-check-id $HC --query 'HealthCheckObservations[0].StatusReport.Status' --output text",
                    "dig +short www.minato-shop.jp", "curl -s http://www.minato-shop.jp/"])
print(o)
sorry = h.js("axEipBy(App.net,Object.keys(awx(App.net).ec2.eips).filter(k=>awx(App.net).ec2.eips[k].name==='sorry-eip')[0]).ip")
h.ok("Failure: HTTP Status Code 503" in o and sorry in o and "メンテナンス中" in o, "ALB down -> health check fails -> www answers the sorry server", o)
h.run("ADMIN", ["aws autoscaling update-auto-scaling-group --auto-scaling-group-name web-asg --min-size 2 --desired-capacity 2"])
h.js("(async function(){ for(let i=0;i<120;i++){ if(axInstList(App.net).every(d=>!d.ec2.ud||d.ec2.udDone)) return 1; await new Promise(r=>setTimeout(r,250)); } return 0; })()")
o = h.run("ADMIN", ["dig +short www.minato-shop.jp"])
h.ok(alb_ips[0] in o, "back to the ALB", o)
# private hosted zone
o = h.run("ADMIN", [
 "VPC=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)",
 "PZ=$(aws route53 create-hosted-zone --name minato.internal --caller-reference pz-1 --hosted-zone-config PrivateZone=true --vpc VPCRegion=ap-northeast-1,VPCId=$VPC --query HostedZone.Id --output text)",
 "BIP=$(aws ec2 describe-instances --filters Name=tag:Name,Values=bastion Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].PrivateIpAddress' --output text)",
 "aws route53 change-resource-record-sets --hosted-zone-id $PZ --change-batch \"{\\\"Changes\\\":[{\\\"Action\\\":\\\"CREATE\\\",\\\"ResourceRecordSet\\\":{\\\"Name\\\":\\\"bastion.minato.internal\\\",\\\"Type\\\":\\\"A\\\",\\\"TTL\\\":300,\\\"ResourceRecords\\\":[{\\\"Value\\\":\\\"$BIP\\\"}]}},{\\\"Action\\\":\\\"CREATE\\\",\\\"ResourceRecordSet\\\":{\\\"Name\\\":\\\"web.minato.internal\\\",\\\"Type\\\":\\\"CNAME\\\",\\\"TTL\\\":300,\\\"ResourceRecords\\\":[{\\\"Value\\\":\\\"$ALB\\\"}]}}]}\" --query ChangeInfo.Status --output text",
 "dig +short bastion.minato.internal; echo rc=$?",
])
print(o[-500:])
h.ok("PENDING" in o and "An error occurred" not in o, "private zone and records", o)
o = h.run("bastion", ["dnf install -y bind-utils >/dev/null 2>&1", "dig +short bastion.minato.internal", "dig +short web.minato.internal", "dig nothere.minato.internal | grep status", "dig +short www.minato-shop.jp"])
print(o)
bip = h.js("axInstNet(App.net,__T.dev('bastion')).ip")
h.ok(bip in o and ".elb.amazonaws.com." in o and "NXDOMAIN" in o and alb_ips[0] in o, "inside the VPC: private names, NXDOMAIN for unknown, public names still work", o)
# console
h.js("(awcOpen('route53:zones',axZoneBy(App.net,'minato-shop.jp').id),1)")
t = h.js("document.getElementById('awsWin').innerText")
h.ok("フェイルオーバー（プライマリ）" in t and "Application Load Balancer web-alb" in t, "console record list", t[-800:])
h.js("(awcOpen('route53:hcs'),document.querySelector('#awsWin tr[data-hr]').click(),1)")
h.ok("正常" in h.js("document.getElementById('awsWin').innerText"), "console health check status")
h.done()
