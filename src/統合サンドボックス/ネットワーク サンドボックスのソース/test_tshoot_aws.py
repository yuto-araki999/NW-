"""障害対応のお題 149〜159（AWS 編）：テンプレートを開くと申告どおりの症状が出て、解答例どおりに直すと戻ることを確かめる。
python3 test_tshoot_aws.py [ts150_1 ...]"""
import sys, re, time
from harness import H

T = {}


def t(f):
    T[f.__name__[1:]] = f
    return f


def ready(h, n=0):
    h.js("(async function(){ for(let i=0;i<240;i++){ const L=axInstList(App.net).filter(d=>d.ec2.state==='running'); if(L.length>=%d&&L.every(d=>!d.ec2.ud||d.ec2.udDone)) return 1; await new Promise(r=>setTimeout(r,250)); } return 0; })()" % n)


def trail(h, name):
    o = h.run("ADMIN", ["aws cloudtrail lookup-events --lookup-attributes AttributeKey=Username,AttributeValue=ope-sato --query 'Events[].EventName' --output text"])
    h.ok(name in o, "CloudTrail shows ope-sato's " + name, o)


V = ["MV=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)",
     "BIP=$(aws ec2 describe-addresses --filters Name=tag:Name,Values=bastion-eip --query 'Addresses[0].PublicIp' --output text)"]


# ---------------- 150 VPC と EC2
@t
def tts150_1(h):
    ready(h, 3)
    o = h.run("web1", ["aws sts get-caller-identity --query Account --output text; echo rc=$?", "aws s3 ls >/dev/null; echo rc=$?"])
    h.ok(("Connect timeout on endpoint URL" in o or "Could not connect to the endpoint URL" in o) and re.findall(r"rc=\d+", o) == ["rc=255", "rc=0"], "web1: sts times out, s3 works (gateway endpoint)", o)
    o = h.run("web2", ["aws sts get-caller-identity --query Account --output text"]); h.ok("123456789012" in o, "web2 is fine", o)
    trail(h, "ReplaceRoute")
    o = h.run("ADMIN", V + ["RT=$(aws ec2 describe-route-tables --filters Name=tag:Name,Values=private-rt-a --query 'RouteTables[0].RouteTableId' --output text)",
        "aws ec2 describe-route-tables --route-table-ids $RT --query \"RouteTables[0].Routes[?DestinationCidrBlock=='0.0.0.0/0'].GatewayId\" --output text",
        "NAT=$(aws ec2 describe-nat-gateways --filter Name=tag:Name,Values=nat-a --query 'NatGateways[0].NatGatewayId' --output text)",
        "aws ec2 replace-route --route-table-id $RT --destination-cidr-block 0.0.0.0/0 --nat-gateway-id $NAT"])
    h.ok(re.search(r"\nigw-0[0-9a-f]+\n", o), "private-rt-a sends 0.0.0.0/0 to the IGW", o)
    o = h.run("web1", ["aws sts get-caller-identity --query Account --output text"]); h.ok("123456789012" in o, "fix (route back to nat-a): web1 reaches sts", o)


@t
def tts150_2(h):
    ready(h, 3)
    o = h.run("ADMIN", V + ["ssh -o ConnectTimeout=3 -o StrictHostKeyChecking=no -i /root/minato-key.pem ec2-user@$BIP hostname; echo rc=$?"]); h.ok("timed out" in o and "rc=255" in o, "ADMIN -> bastion times out", o)
    trail(h, "AuthorizeSecurityGroupIngress")
    o = h.run("ADMIN", ["SG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=bastion-sg --query 'SecurityGroups[0].GroupId' --output text)",
        "aws ec2 describe-security-groups --group-ids $SG --query 'SecurityGroups[0].IpPermissions[].IpRanges[].CidrIp' --output text",
        "aws ec2 revoke-security-group-ingress --group-id $SG --protocol tcp --port 22 --cidr 198.51.100.20/32 --output text", "aws ec2 authorize-security-group-ingress --group-id $SG --protocol tcp --port 22 --cidr 198.51.100.2/32 --output text",
        "ssh -o ConnectTimeout=3 -o StrictHostKeyChecking=no -i /root/minato-key.pem ec2-user@$BIP hostname"])
    h.ok("198.51.100.20/32" in o and re.search(r"\nip-10-139-1-\d+", o), "fix (22 from 198.51.100.2/32): ssh works", o)


@t
def tts150_3(h):
    ready(h, 3)
    w2 = h.js("axInstNet(App.net,axInst(App.net,'web2')).ip"); w1 = h.js("axInstNet(App.net,axInst(App.net,'web1')).ip")
    o = h.run("bastion", ["ssh -o ConnectTimeout=3 -o BatchMode=yes -o StrictHostKeyChecking=no ec2-user@%s true; echo rc=$?" % w2, "ssh -o ConnectTimeout=3 -o BatchMode=yes -o StrictHostKeyChecking=no ec2-user@%s true; echo rc=$?" % w1, "curl -s -m 3 http://%s/" % w2])
    h.ok("timed out" in o and "Permission denied" in o and "ip-10-139-12" in o, "bastion: web2:22 times out, web1:22 answers, web2:80 answers", o)
    trail(h, "ReplaceNetworkAclAssociation")
    o = h.run("ADMIN", ["ACL=$(aws ec2 describe-network-acls --filters Name=tag:Name,Values=private-c-acl --query 'NetworkAcls[0].NetworkAclId' --output text)",
        "aws ec2 create-network-acl-entry --network-acl-id $ACL --ingress --rule-number 120 --protocol tcp --port-range From=22,To=22 --cidr-block 10.139.0.0/16 --rule-action allow"])
    o = h.run("bastion", ["ssh -o ConnectTimeout=3 -o BatchMode=yes -o StrictHostKeyChecking=no ec2-user@%s true" % w2]); h.ok("Permission denied" in o, "fix (NACL rule 120 for 22): web2 answers", o)


# ---------------- 151 ALB と Auto Scaling
@t
def tts151_1(h):
    ready(h, 3)
    time.sleep(3)
    o = h.run("ADMIN", ["ALB=$(aws elbv2 describe-load-balancers --names web-alb --query 'LoadBalancers[0].DNSName' --output text)", "curl -s -m 10 -o /dev/null -w '%{http_code}\\n' http://$ALB/",
        "TG=$(aws elbv2 describe-target-groups --names web-tg --query 'TargetGroups[0].TargetGroupArn' --output text)",
        "aws elbv2 describe-target-health --target-group-arn $TG --query 'TargetHealthDescriptions[].TargetHealth.[State,Reason]' --output text"])
    h.ok(re.search(r"^50[24]$", o, re.M) and "Target.Timeout" in o, "ALB 502/504, targets time out", o)
    trail(h, "RevokeSecurityGroupIngress")
    h.run("ADMIN", ["W=$(aws ec2 describe-security-groups --filters Name=group-name,Values=web-sg --query 'SecurityGroups[0].GroupId' --output text)",
        "A=$(aws ec2 describe-security-groups --filters Name=group-name,Values=alb-sg --query 'SecurityGroups[0].GroupId' --output text)",
        "B=$(aws ec2 describe-security-groups --filters Name=group-name,Values=bastion-sg --query 'SecurityGroups[0].GroupId' --output text)",
        "aws ec2 revoke-security-group-ingress --group-id $W --protocol tcp --port 80 --source-group $B --output text", "aws ec2 authorize-security-group-ingress --group-id $W --protocol tcp --port 80 --source-group $A --output text"])
    time.sleep(25); ready(h, 3)
    o = h.run("ADMIN", ["curl -s -m 10 http://$ALB/"]); h.ok(re.search(r"i-[0-9a-f]{17} ap-northeast-1[ac]", o), "fix (80 from alb-sg): the site answers", o)


@t
def tts151_2(h):
    ready(h, 3)
    time.sleep(4)
    o = h.run("ADMIN", ["TG=$(aws elbv2 describe-target-groups --names web-tg --query 'TargetGroups[0].TargetGroupArn' --output text)",
        "aws elbv2 describe-target-health --target-group-arn $TG --query 'TargetHealthDescriptions[].TargetHealth.[State,Reason,Description]' --output text",
        "aws elbv2 describe-target-groups --names web-tg --query 'TargetGroups[0].HealthCheckPath' --output text"])
    h.ok("Target.ResponseCodeMismatch" in o and "/healthz" in o, "targets unhealthy: 404 on /healthz", o)
    time.sleep(40)
    o = h.run("ADMIN", ["aws autoscaling describe-scaling-activities --auto-scaling-group-name web-asg --query 'Activities[].Cause' --output text | grep -c 'ELB system health check'"])
    h.ok(re.search(r"^[1-9]\d*$", o, re.M), "ASG terminates instances for the ELB health check", o)
    trail(h, "ModifyTargetGroup")
    h.run("ADMIN", ["aws elbv2 modify-target-group --target-group-arn $TG --health-check-path /health --query 'TargetGroups[0].HealthCheckPath' --output text"])
    time.sleep(30); ready(h, 2)
    o = h.run("ADMIN", ["aws elbv2 describe-target-health --target-group-arn $TG --query 'TargetHealthDescriptions[].TargetHealth.State' --output text"])
    h.ok("healthy" in o and "unhealthy" not in o, "fix (path /health): targets healthy", o)


# ---------------- 152 RDS
@t
def tts152_1(h):
    ready(h, 3)
    o = h.run("web1", ["/usr/local/bin/order-check; echo rc=$?"]); h.ok("ERROR 2002" in o and "(110)" in o, "order-check: ERROR 2002 (110)", o)
    trail(h, "AuthorizeSecurityGroupIngress")
    h.run("ADMIN", ["R=$(aws ec2 describe-security-groups --filters Name=group-name,Values=rds-sg --query 'SecurityGroups[0].GroupId' --output text)",
        "W=$(aws ec2 describe-security-groups --filters Name=group-name,Values=web-sg --query 'SecurityGroups[0].GroupId' --output text)",
        "aws ec2 authorize-security-group-ingress --group-id $R --protocol tcp --port 3306 --source-group $W --output text"])
    o = h.run("web1", ["/usr/local/bin/order-check"]); h.ok("order-check ok" in o, "fix (3306 from web-sg): order-check ok", o)


@t
def tts152_2(h):
    ready(h, 3)
    o = h.run("web1", ["/usr/local/bin/order-check; echo rc=$?"]); h.ok("ERROR 1045" in o, "order-check: ERROR 1045", o)
    trail(h, "ModifyDBInstance")
    h.run("web1", ["sed -i \"s/^DB_PASS=.*/DB_PASS='Minato#DB2027'/\" /etc/minato/db.env"])
    o = h.run("web1", ["/usr/local/bin/order-check"]); h.ok("order-check ok" in o, "fix (db.env has the new password): order-check ok", o)


# ---------------- 153 S3 と IAM
@t
def tts153_1(h):
    ready(h, 3)
    o = h.run("web1", ["aws s3 cp s3://minato-assets-123456789012/web/index.html /tmp/; echo rc=$?"]); h.ok("(403) when calling the HeadObject operation: Forbidden" in o, "web1: HeadObject 403", o)
    trail(h, "PutBucketPolicy")
    o = h.run("ADMIN", ["aws s3api get-bucket-policy --bucket minato-assets-123456789012 --query Policy --output text | jq -r '.Statement[0].Condition'",
        "EP=$(aws ec2 describe-vpc-endpoints --filters Name=service-name,Values=com.amazonaws.ap-northeast-1.s3 --query 'VpcEndpoints[0].VpcEndpointId' --output text); echo $EP",
        "aws s3api get-bucket-policy --bucket minato-assets-123456789012 --query Policy --output text | sed \"s/vpce-0a1b2c3d4e5f60718/$EP/\" > p.json",
        "aws s3api put-bucket-policy --bucket minato-assets-123456789012 --policy file://p.json"])
    h.ok("vpce-0a1b2c3d4e5f60718" in o, "the policy names another endpoint", o)
    o = h.run("web1", ["aws s3 cp s3://minato-assets-123456789012/web/index.html /tmp/ && cat /tmp/index.html"]); h.ok("minato shop" in o, "fix (the right vpce id): web1 gets the object", o)


@t
def tts153_2(h):
    ready(h, 3)
    o = h.run("web2", ["aws s3 ls; echo rc=$?"]); h.ok("Unable to locate credentials" in o, "web2: no credentials", o)
    o = h.run("web1", ["aws s3 ls | head -1"]); h.ok("minato-assets" in o, "web1 is fine", o)
    trail(h, "DisassociateIamInstanceProfile")
    h.run("ADMIN", ["W2=$(aws ec2 describe-instances --filters Name=tag:Name,Values=web2 Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].InstanceId' --output text)",
        "aws ec2 associate-iam-instance-profile --instance-id $W2 --iam-instance-profile Name=web-role --output text"])
    o = h.run("web2", ["aws s3 ls | head -1"]); h.ok("minato-assets" in o, "fix (associate web-role): web2 lists the bucket", o)


# ---------------- 154 Route 53
Z = ["ZID=$(aws route53 list-hosted-zones-by-name --dns-name minato-shop.jp --query 'HostedZones[0].Id' --output text)",
     "ALB=$(aws elbv2 describe-load-balancers --names web-alb --query 'LoadBalancers[0].DNSName' --output text)",
     "HC=$(aws route53 list-health-checks --query \"HealthChecks[?CallerReference=='web-alb-hc-1'].Id\" --output text)"]


@t
def tts154_1(h):
    ready(h, 2)
    o = h.run("ADMIN", ["curl -s -o /dev/null -w 'code=%{http_code}\\n' http://www.minato-shop.jp/", "dig +short www.minato-shop.jp"])
    sorry = h.js("axEipBy(App.net,'sorry-eip').ip")
    h.ok("code=503" in o and sorry not in o, "www stays on the ALB (503) while web-asg is 0", o)
    trail(h, "ChangeResourceRecordSets")
    o = h.run("ADMIN", Z + ["echo HC=$HC",
        "aws route53 get-health-check-status --health-check-id $HC --query 'HealthCheckObservations[0].StatusReport.Status' --output text",
        "aws route53 list-resource-record-sets --hosted-zone-id $ZID --query \"ResourceRecordSets[?SetIdentifier=='primary'].[HealthCheckId,AliasTarget.EvaluateTargetHealth]\" --output text",
        "aws route53 change-resource-record-sets --hosted-zone-id $ZID --change-batch '{\"Changes\":[{\"Action\":\"UPSERT\",\"ResourceRecordSet\":{\"Name\":\"www.minato-shop.jp\",\"Type\":\"A\",\"SetIdentifier\":\"primary\",\"Failover\":\"PRIMARY\",\"HealthCheckId\":\"'$HC'\",\"AliasTarget\":{\"HostedZoneId\":\"Z14GRHDCWA56QT\",\"DNSName\":\"dualstack.'$ALB'\",\"EvaluateTargetHealth\":true}}}]}' --query ChangeInfo.Status --output text"])
    h.ok("Failure" in o and re.search(r"None\s+False", o) and "PENDING" in o, "the primary has no health check and no target evaluation; UPSERT accepted", o)
    o = h.run("ADMIN", ["dig +short www.minato-shop.jp", "curl -s http://www.minato-shop.jp/"])
    h.ok(sorry in o and "メンテナンス中" in o, "fix (health check on the primary): www fails over to sorry", o)


@t
def tts154_2(h):
    ready(h, 4)
    o = h.run("bastion", ["curl -sS -m 5 http://web.minato.internal/; echo rc=$?", "dig +short +tries=1 +time=2 bastion.minato.internal"])
    h.ok("Could not resolve host" in o and "rc=6" in o and "timed out" in o, "bastion: nothing resolves (the VPC resolver does not answer)", o)
    o = h.run("ADMIN", ["curl -s http://www.minato-shop.jp/"]); h.ok(re.search(r"i-[0-9a-f]{17} ap-northeast-1[ac]", o), "from outside www works", o)
    trail(h, "ModifyVpcAttribute")
    o = h.run("ADMIN", V + ["aws ec2 describe-vpc-attribute --vpc-id $MV --attribute enableDnsSupport --query EnableDnsSupport.Value --output text",
        "aws ec2 modify-vpc-attribute --vpc-id $MV --enable-dns-support '{\"Value\":true}'; echo rc=$?"])
    h.ok("False" in o and "rc=0" in o, "enableDnsSupport was False; turned back on", o)
    o = h.run("bastion", ["curl -s -m 5 http://web.minato.internal/", "dig +short bastion.minato.internal"])
    h.ok(re.search(r"i-[0-9a-f]{17} ap-northeast-1[ac]", o) and re.search(r"10\.139\.1\.\d+", o), "fix (DNS resolution on): names resolve again", o)


# ---------------- 155 CloudWatch と SNS
tick = lambda h, n=1: h.js("(function(){ for(let i=0;i<%d;i++) axCwTick(App.net); return 1; })()" % n)


@t
def tts155_1(h):
    ready(h, 3)
    tick(h, 1)
    o = h.run("ADMIN", ["aws cloudwatch describe-alarms --alarm-names web1-cpu-high --query 'MetricAlarms[0].[StateValue,ActionsEnabled]' --output text",
        "aws cloudwatch describe-alarm-history --alarm-name web1-cpu-high --history-item-type Action --query 'length(AlarmHistoryItems)'"])
    n = h.js("axSns(App.net).mail.filter(m=>/^ALARM/.test(m.subj)).length")
    h.ok(re.search(r"ALARM\s+False", o) and o.strip().endswith("0") and str(n) == "0", "ALARM with actions disabled, no mail", o + " mails=" + str(n))
    trail(h, "DisableAlarmActions")
    o = h.run("ADMIN", ["aws cloudwatch enable-alarm-actions --alarm-names web1-cpu-high",
        "aws cloudwatch set-alarm-state --alarm-name web1-cpu-high --state-value OK --state-reason 'notification test after enabling actions'"])
    time.sleep(7)
    tick(h, 1)
    m = h.js("JSON.stringify(axSns(App.net).mail.map(m=>m.subj))")
    h.ok('ALARM: \\"web1-cpu-high\\"' in m and 'OK: \\"web1-cpu-high\\"' in m, "fix (enable-alarm-actions): OK then ALARM mails arrive", m)
    o = h.run("web1", ["pkill stress-ng; echo rc=$?"]); h.ok("rc=0" in o, "the heavy job stopped", o)


@t
def tts155_2(h):
    ready(h, 3)
    ip = h.js("axInstNet(App.net,axInst(App.net,'web1')).ip")
    o = h.run("ADMIN", ["aws logs tail /minato/web/httpd/access --since 1h"])
    h.ok("GET /items HTTP/1.1" in o and "/order" not in o, "old lines are there, the latest (/order) is not", o[-800:])
    o = h.run("web1", ["/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl -a status | grep status", "grep -c AccessDenied /opt/aws/amazon-cloudwatch-agent/logs/amazon-cloudwatch-agent.log", "grep -m1 'E! cloudwatchlogs' /opt/aws/amazon-cloudwatch-agent/logs/amazon-cloudwatch-agent.log"])
    h.ok("running" in o and "AccessDeniedException" in o and "logs:PutLogEvents" in o, "agent running, AccessDenied in its log", o)
    trail(h, "DetachRolePolicy")
    h.run("ADMIN", ["aws iam attach-role-policy --role-name web-role --policy-arn arn:aws:iam::aws:policy/CloudWatchAgentServerPolicy"])
    h.run("bastion", ["curl -s -o /dev/null http://%s/after-fix" % ip])
    tick(h, 2)
    o = h.run("ADMIN", ["aws logs tail /minato/web/httpd/access --since 1h"])
    h.ok("/order" in o and "/after-fix" in o, "fix (policy back on web-role): logs flow again (the backlog too)", o[-800:])


# ---------------- 156 Systems Manager
def iid(h, n):
    return h.js("axInst(App.net,'%s').ec2.id" % n)


def ping(h, n):
    return "aws ssm describe-instance-information --filters Key=InstanceIds,Values=%s --query 'InstanceInformationList[0].PingStatus' --output text" % iid(h, n)


@t
def tts156_1(h):
    ready(h, 4)
    o = h.run("ADMIN", [ping(h, "web2"), ping(h, "web1"), ping(h, "batch1")])
    h.ok(re.findall(r"^(Online|ConnectionLost)$", o, re.M) == ["ConnectionLost", "Online", "Online"], "web2 lost, web1/batch1 online", o)
    o = h.run("web2", ["aws s3 ls >/dev/null; echo rc=$?", "sudo tail -1 /var/log/amazon/ssm/amazon-ssm-agent.log"])
    h.ok("rc=0" in o and "assumed-role/app-role/" in o and "ssm:UpdateInstanceInformation" in o, "web2: S3 works, the agent log says app-role is denied", o)
    trail(h, "ReplaceIamInstanceProfileAssociation")
    o = h.run("ADMIN", ["AS=$(aws ec2 describe-iam-instance-profile-associations --filters Name=instance-id,Values=%s --query 'IamInstanceProfileAssociations[0].AssociationId' --output text)" % iid(h, "web2"),
        "aws ec2 replace-iam-instance-profile-association --association-id $AS --iam-instance-profile Name=web-role --query IamInstanceProfileAssociation.State --output text", ping(h, "web2")])
    h.ok("associating" in o and o.strip().endswith("Online"), "fix (web-role back on web2): Online", o)


@t
def tts156_2(h):
    ready(h, 4)
    o = h.run("ADMIN", [ping(h, "batch1"), ping(h, "web1")])
    h.ok(re.findall(r"^(Online|ConnectionLost)$", o, re.M) == ["ConnectionLost", "Online"], "batch1 lost, web1 online", o)
    o = h.run("batch1", ["sudo tail -1 /var/log/amazon/ssm/amazon-ssm-agent.log"])
    h.ok("i/o timeout" in o and ":443" in o, "batch1: the agent cannot reach the endpoint on 443", o)
    trail(h, "AuthorizeSecurityGroupIngress")
    o = h.run("ADMIN", V + ["ESG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=vpce-sg --query 'SecurityGroups[0].GroupId' --output text)",
        "aws ec2 describe-security-groups --group-ids $ESG --query 'SecurityGroups[0].IpPermissions[0].IpRanges[].CidrIp' --output text",
        "aws ec2 authorize-security-group-ingress --group-id $ESG --protocol tcp --port 443 --cidr 10.139.21.0/24 --query Return --output text", ping(h, "batch1")])
    h.ok("10.139.11.0/24" in o and "10.139.21.0/24" not in o.split("authorize")[0] and o.strip().endswith("Online"), "fix (443 from isolated-a): batch1 Online", o)


# ---------------- 157 peering / TGW
@t
def tts157_1(h):
    ready(h, 5)
    o = h.run("dev1", ["curl -s -m 3 http://10.139.11.10/; echo rc=$?"]); h.ok("rc=28" in o, "dev1 -> web1 times out", o)
    o = h.run("ADMIN", ["aws ec2 describe-vpc-peering-connections --query 'VpcPeeringConnections[0].Status.Code' --output text"]); h.ok("active" in o, "the peering is active", o)
    trail(h, "DeleteRoute")
    o = h.run("ADMIN", ["PCX=$(aws ec2 describe-vpc-peering-connections --query 'VpcPeeringConnections[0].VpcPeeringConnectionId' --output text)",
        "DRT=$(aws ec2 describe-route-tables --filters Name=tag:Name,Values=dev-rt --query 'RouteTables[0].RouteTableId' --output text)",
        "aws ec2 describe-route-tables --route-table-ids $DRT --query 'RouteTables[0].Routes[].DestinationCidrBlock' --output text",
        "aws ec2 create-route --route-table-id $DRT --destination-cidr-block 10.139.0.0/16 --vpc-peering-connection-id $PCX --query Return --output text"])
    h.ok("10.139.0.0/16" not in o.split("create-route")[0].split("--output text")[-1] and "True" in o, "dev-rt has no route back; added", o)
    o = h.run("dev1", ["curl -s -m 3 http://10.139.11.10/; echo rc=$?"]); h.ok("ip-10-139-11-10" in o and "rc=0" in o, "fix (route back to the peering): dev1 reaches web1", o)


@t
def tts157_2(h):
    ready(h, 5)
    o = h.run("web1", ["curl -s -m 3 http://10.200.1.10/; echo rc=$?"]); h.ok("rc=28" in o, "web1 -> svc1 times out", o)
    trail(h, "DisableTransitGatewayRouteTablePropagation")
    o = h.run("ADMIN", V + ["RTS=$(aws ec2 describe-transit-gateway-route-tables --filters Name=tag:Name,Values=rt-shared --query 'TransitGatewayRouteTables[0].TransitGatewayRouteTableId' --output text); echo $RTS",
        "MATT=$(aws ec2 describe-transit-gateway-attachments --filters Name=resource-id,Values=$MV --query 'TransitGatewayAttachments[0].TransitGatewayAttachmentId' --output text); echo $MATT",
        "aws ec2 search-transit-gateway-routes --transit-gateway-route-table-id $RTS --filters Name=state,Values=active --query 'Routes[].DestinationCidrBlock' --output text",
        "aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $MATT --query Propagation.State --output text"])
    h.ok(re.search(r"tgw-rtb-0[0-9a-f]+", o) and re.search(r"tgw-attach-0[0-9a-f]+", o) and "\n10.200.0.0/16\n" in o and "enabled" in o, "rt-shared lacks 10.139.0.0/16; propagation enabled", o)
    o = h.run("web1", ["curl -s -m 3 http://10.200.1.10/; echo rc=$?"]); h.ok("ip-10-200-1-10" in o and "rc=0" in o, "fix (propagation back): web1 reaches svc1", o)


# ---------------- 158 ACM / WAF
@t
def tts158_1(h):
    ready(h, 2)
    o = h.run("ADMIN", ["curl -sS https://minato-shop.jp/ -o /dev/null; echo rc=$?", "curl -s https://www.minato-shop.jp/"])
    h.ok("no alternative certificate subject name matches target host name 'minato-shop.jp'" in o and "rc=60" in o and re.search(r"i-[0-9a-f]{17} ap-northeast-1[ac]", o), "apex: certificate name mismatch, www works", o)
    trail(h, "ModifyListener")
    o = h.run("ADMIN", ["LB=$(aws elbv2 describe-load-balancers --names web-alb --query 'LoadBalancers[0].LoadBalancerArn' --output text)",
        "L443=$(aws elbv2 describe-listeners --load-balancer-arn $LB --query 'Listeners[?Port==`443`].ListenerArn' --output text)",
        "aws acm list-certificates --query 'CertificateSummaryList[].[DomainName,join(`,`,SubjectAlternativeNameSummaries),InUse]' --output text",
        "OLD=$(aws acm list-certificates --query \"CertificateSummaryList[?DomainName=='minato-shop.jp'].CertificateArn\" --output text)",
        "aws elbv2 modify-listener --listener-arn $L443 --certificates CertificateArn=$OLD --query 'Listeners[0].Certificates[0].CertificateArn' --output text"])
    h.ok(re.search(r"www\.minato-shop\.jp\s+www\.minato-shop\.jp\s+True", o) and re.search(r"minato-shop\.jp\s+minato-shop\.jp,www\.minato-shop\.jp\s+False", o) and "certificate/" in o, "the new certificate has only www; the listener goes back to the apex+www one", o)
    o = h.run("ADMIN", ["curl -s https://minato-shop.jp/"]); h.ok(re.search(r"i-[0-9a-f]{17} ap-northeast-1[ac]", o), "fix: https://minato-shop.jp works", o)


@t
def tts158_2(h):
    ready(h, 2)
    loop = "for i in $(seq 1 15); do curl -s -o /dev/null -w '%{http_code} ' https://www.minato-shop.jp/; done; echo"
    o = h.run("ADMIN", [loop]); codes = re.findall(r"\b(200|403)\b", o)
    h.ok(codes[:10] == ["200"] * 10 and "403" in codes[10:], "after 10 requests the office gets 403", o)
    trail(h, "UpdateWebACL")
    o = h.run("ADMIN", ["ID=$(aws wafv2 list-web-acls --scope REGIONAL --query \"WebACLs[?Name=='minato-web-acl'].Id\" --output text)",
        "aws wafv2 get-web-acl --name minato-web-acl --scope REGIONAL --id $ID > acl.json",
        "jq -c '.WebACL.Rules[] | select(.Name==\"rate-limit\") | .Statement' acl.json",
        "LOCK=$(jq -r .LockToken acl.json)",
        "jq '.WebACL.Rules | map(if .Name==\"rate-limit\" then .Statement.RateBasedStatement.Limit=100 | .Statement.RateBasedStatement.EvaluationWindowSec=300 else . end)' acl.json > rules.json",
        "aws wafv2 update-web-acl --name minato-web-acl --scope REGIONAL --id $ID --lock-token $LOCK --default-action Allow={} --visibility-config SampledRequestsEnabled=true,CloudWatchMetricsEnabled=true,MetricName=minato-web-acl --rules file://rules.json --query NextLockToken --output text"])
    h.ok('"Limit":10' in o and '"EvaluationWindowSec":60' in o and re.search(r"[0-9a-f-]{36}\s*$", o), "rate-limit was 10 per 60 s; updated with the lock token", o[-1200:])
    o = h.run("ADMIN", [loop]); codes = re.findall(r"\b(200|403)\b", o)
    h.ok(codes == ["200"] * 15, "fix (limit back to 100 / 5 min): no 403", o)


# ---------------- 159 EFS / Backup
@t
def tts159_1(h):
    ready(h, 3)
    w2 = h.js("axInstNet(App.net,axInst(App.net,'web2')).ip")
    o = h.run("web2", ["mount | grep -c shared", "mount -a; echo rc=$?"])
    h.ok(re.search(r"^0$", o, re.M) and "Failed to resolve" in o, "web2: not mounted, mount -a cannot resolve the file system", o)
    o = h.run("bastion", ["curl -s -o /dev/null -w 'code=%%{http_code}\\n' http://%s/shared/hello.html" % w2]); h.ok("code=404" in o, "web2 serves 404", o)
    o = h.run("web1", ["cat /var/www/html/shared/hello.html"]); h.ok("shared by web1" in o, "web1 still sees the file", o)
    trail(h, "DeleteMountTarget")
    o = h.run("ADMIN", V + ["FS=$(aws efs describe-file-systems --query \"FileSystems[?Name=='minato-efs'].FileSystemId\" --output text)",
        "aws efs describe-mount-targets --file-system-id $FS --query 'MountTargets[].AvailabilityZoneName' --output text",
        "RC=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=private-c --query 'Subnets[0].SubnetId' --output text)",
        "ESG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=efs-sg --query 'SecurityGroups[0].GroupId' --output text)",
        "aws efs create-mount-target --file-system-id $FS --subnet-id $RC --security-groups $ESG --query AvailabilityZoneName --output text"])
    h.ok("\nap-northeast-1a\n" in o and o.strip().endswith("ap-northeast-1c"), "only 1a had a mount target; 1c created", o)
    o = h.run("web2", ["mount -a; echo rc=$?", "cat /var/www/html/shared/hello.html"]); h.ok("rc=0" in o and "shared by web1" in o, "fix (mount target in 1c): web2 mounts again", o)


@t
def tts159_2(h):
    ready(h, 3)
    o = h.run("ADMIN", ["aws backup list-backup-jobs --by-state FAILED --query 'BackupJobs[].[ResourceType,StatusMessage]' --output text"])
    h.ok("EFS" in o and "sts:AssumeRole" in o and "backup.amazonaws.com" in o, "the nightly job FAILED: backup cannot assume the role", o)
    trail(h, "UpdateAssumeRolePolicy")
    o = h.run("ADMIN", ["aws iam get-role --role-name minato-backup-role --query 'Role.AssumeRolePolicyDocument.Statement[0].Principal.Service' --output text",
        "aws iam update-assume-role-policy --role-name minato-backup-role --policy-document '{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Principal\":{\"Service\":\"backup.amazonaws.com\"},\"Action\":\"sts:AssumeRole\"}]}'; echo rc=$?",
        "FSARN=$(aws efs describe-file-systems --query \"FileSystems[?Name=='minato-efs'].FileSystemArn\" --output text)",
        "JOB=$(aws backup start-backup-job --backup-vault-name minato-vault --resource-arn $FSARN --iam-role-arn arn:aws:iam::123456789012:role/minato-backup-role --query BackupJobId --output text)",
        "sleep 6", "aws backup describe-backup-job --backup-job-id $JOB --query State --output text"])
    h.ok("ec2.amazonaws.com" in o and "rc=0" in o and o.strip().endswith("COMPLETED"), "fix (trust backup.amazonaws.com): the on-demand job completes", o)


# ---------------- 160 CloudFormation
@t
def tts160_1(h):
    o = h.run("ADMIN", ["aws cloudformation describe-stacks --stack-name minato-stg --query 'Stacks[0].StackStatus' --output text",
        "aws cloudformation describe-stack-events --stack-name minato-stg --query \"StackEvents[?ResourceStatus=='CREATE_FAILED'].[LogicalResourceId,ResourceStatusReason]\" --output text",
        "aws cloudformation create-stack --stack-name minato-stg --template-body file://cfn/network.yaml --parameters ParameterKey=VpcCidr,ParameterValue=10.150.0.0/16; echo rc=$?",
        "aws cloudformation update-stack --stack-name minato-stg --template-body file://cfn/network.yaml --parameters ParameterKey=VpcCidr,ParameterValue=10.150.0.0/16; echo rc=$?"])
    h.ok("\nROLLBACK_COMPLETE" in o and re.search(r"Vpc\s+The CIDR '10\.1\d\d\.0\.0/12' is invalid", o) and "AlreadyExistsException" in o and "ROLLBACK_COMPLETE state and can not be updated" in o, "ROLLBACK_COMPLETE, cannot be created again or updated", o)
    trail(h, "CreateStack")
    o = h.run("ADMIN", ["aws cloudformation delete-stack --stack-name minato-stg", "aws cloudformation wait stack-delete-complete --stack-name minato-stg; echo rc=$?",
        "aws cloudformation create-stack --stack-name minato-stg --template-body file://cfn/network.yaml --parameters ParameterKey=VpcCidr,ParameterValue=10.150.0.0/16 ParameterKey=EnvName,ParameterValue=dev --query StackId --output text",
        "aws cloudformation wait stack-create-complete --stack-name minato-stg; echo rc=$?",
        "aws cloudformation describe-stacks --stack-name minato-stg --query 'Stacks[0].StackStatus' --output text"])
    h.ok(o.count("rc=0") == 2 and o.strip().endswith("CREATE_COMPLETE"), "fix (delete, then create again): CREATE_COMPLETE", o)


@t
def tts160_2(h):
    o = h.run("ADMIN", ["aws cloudformation describe-stacks --stack-name minato-app --query 'Stacks[0].StackStatus' --output text",
        "aws cloudformation describe-stack-events --stack-name minato-app --query \"StackEvents[?ResourceStatus=='DELETE_FAILED'].[LogicalResourceId,ResourceStatusReason]\" --output text",
        "aws cloudformation delete-stack --stack-name minato-network", "aws cloudformation wait stack-delete-complete --stack-name minato-network; echo rc=$?",
        "aws cloudformation describe-stacks --stack-name minato-network --query 'Stacks[0].[StackStatus,StackStatusReason]' --output text"])
    h.ok("\nDELETE_FAILED" in o and re.search(r"WebSg\s+.*(dependent object|DependencyViolation)", o) and "rc=255" in o and re.search(r"DELETE_FAILED\s+Export minato-network-\w+ cannot be deleted as it is in use by minato-app", o), "app DELETE_FAILED on WebSg, network export in use", o)
    trail(h, "DeleteStack")
    o = h.run("ADMIN", ["SG=$(aws cloudformation describe-stack-resource --stack-name minato-app --logical-resource-id WebSg --query StackResourceDetail.PhysicalResourceId --output text); echo $SG",
        "aws ec2 describe-instances --filters Name=instance.group-id,Values=$SG Name=instance-state-name,Values=running --query 'Reservations[].Instances[].[InstanceId,Tags[?Key==`Name`]|[0].Value]' --output text",
        "DBG=$(aws ec2 describe-instances --filters Name=tag:Name,Values=debug Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].InstanceId' --output text)",
        "aws ec2 terminate-instances --instance-ids $DBG --query 'TerminatingInstances[0].CurrentState.Name' --output text", "aws ec2 wait instance-terminated --instance-ids $DBG; echo rc=$?",
        "aws cloudformation delete-stack --stack-name minato-app", "aws cloudformation wait stack-delete-complete --stack-name minato-app; echo rc=$?",
        "aws cloudformation delete-stack --stack-name minato-network", "aws cloudformation wait stack-delete-complete --stack-name minato-network; echo rc=$?",
        "aws s3 ls | grep -c minato-app-logs"])
    h.ok(re.search(r"i-[0-9a-f]{17}\s+debug", o) and o.count("rc=0") == 3 and o.strip().endswith("1"), "fix (terminate debug, delete app then network): both deleted, the Retain bucket stays", o[-1500:])


def main():
    ids = sys.argv[1:] or list(T)
    h = H()
    cons = []
    h.pg.on("console", lambda m: cons.append(m.text) if m.type == "error" else None)
    for i in ids:
        print("==", i)
        n = len(cons)
        h.tpl(i)
        h.pg.evaluate("()=>__T.ev('TS_SV3_Q.then(function(){ App.net.recompute(); return 1; })')")
        h.js("__T.sh={},1")
        h.ok(len(cons) == n, i + ": template opens without console errors", "\n".join(cons[n:]))
        T[i](h)
    h.done()


if __name__ == "__main__":
    main()
