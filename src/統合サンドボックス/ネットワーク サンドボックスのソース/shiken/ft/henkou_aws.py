"""変更課題：お題 139〜149（AWS）。完成形は t1xx.py を確認の番号まで流して作る。出力は out/henkou/<お題>.txt"""
import sys, os, re, json, time; sys.path.insert(0, '.')
from ftlib import *
SN = {139: 12, 140: 6, 141: 12, 142: 10, 143: 7, 144: 30, 145: 21, 146: 26, 147: 16, 148: 16, 149: 5}
nos = [int(x) for x in sys.argv[1:]] or sorted(SN)
OUTD = "/home/claude/lab/out/henkou"; os.makedirs(OUTD, exist_ok=True)
B = "minato-assets-123456789012"
for no in nos:
    h, ns = run_until('t%d.py' % no, SN[no]); R = h.run
    log = []; ok = False
    if no == 139:
        o = R('ADMIN', ["NATA=$(aws ec2 describe-nat-gateways --filter Name=tag:Name,Values=nat-a --query \"NatGateways[?State=='available'].NatGatewayId | [0]\" --output text); echo $NATA",
                        "NATC=$(aws ec2 describe-nat-gateways --filter Name=tag:Name,Values=nat-c --query \"NatGateways[?State=='available'].NatGatewayId | [0]\" --output text); echo $NATC",
                        'RTC=$(aws ec2 describe-route-tables --filters Name=tag:Name,Values=private-rt-c --query RouteTables[0].RouteTableId --output text)',
                        'aws ec2 replace-route --route-table-id $RTC --destination-cidr-block 0.0.0.0/0 --nat-gateway-id $NATA; echo rc=$?',
                        'aws ec2 delete-nat-gateway --nat-gateway-id $NATC --query NatGatewayId --output text',
                        'aws ec2 wait nat-gateway-deleted --nat-gateway-ids $NATC; echo rc=$?',
                        'EIPC=$(aws ec2 describe-addresses --filters Name=tag:Name,Values=nat-c-eip --query Addresses[0].AllocationId --output text)',
                        'aws ec2 release-address --allocation-id $EIPC; echo rc=$?',
                        "aws ec2 describe-route-tables --filters Name=tag:Name,Values=private-rt-a,private-rt-c --query \"RouteTables[].[Tags[?Key=='Name']|[0].Value,Routes[?DestinationCidrBlock=='0.0.0.0/0']|[0].NatGatewayId]\" --output text",
                        "aws ec2 describe-nat-gateways --filter Name=state,Values=available --query \"NatGateways[].Tags[?Key=='Name']|[].Value\" --output text"])
        o2 = R('web2', ['aws sts get-caller-identity --query Arn --output text; echo rc=$?'])
        log += [o, o2]
        nats = re.findall(r'private-rt-[ac]\s+(nat-\w+)', o)
        ok = len(nats) == 2 and nats[0] == nats[1] and 'assumed-role/web-role/' in o2 and o.count('rc=0') >= 3
    if no == 140:
        o = R('ADMIN', ['LIS=$(aws elbv2 describe-listeners --load-balancer-arn $ALB --query Listeners[0].ListenerArn --output text)',
                        'TG=$(aws elbv2 describe-target-groups --names web-tg --query TargetGroups[0].TargetGroupArn --output text)',
                        "aws elbv2 create-rule --listener-arn $LIS --priority 5 --conditions Field=path-pattern,Values='/admin/*' Field=source-ip,SourceIpConfig={Values=198.51.100.2/32} --actions Type=forward,TargetGroupArn=$TG --query 'Rules[0].Priority' --output text",
                        "aws elbv2 describe-rules --listener-arn $LIS --query 'Rules[].[Priority,Conditions[0].Values[0],Actions[0].Type]' --output text",
                        "curl -s -o /dev/null -w '%{http_code}\\n' http://$DNS/admin/", "curl -s http://$DNS/ | head -2", 'echo $DNS'])
        dns = re.findall(r'web-alb-[\w.-]+\.elb\.amazonaws\.com', o)
        o2 = R('bastion', ["curl -s -o /dev/null -w '%%{http_code}\\n' http://%s/admin/" % (dns[0] if dns else 'x')])
        log += [o, o2]
        ok = '\n404' in o and '\n403' in o2 and 'forward' in o
    if no == 141:
        o = R('ADMIN', ['aws rds modify-db-instance --db-instance-identifier minato-db --db-instance-class db.t3.small --apply-immediately --query "DBInstance.[DBInstanceStatus,PendingModifiedValues.DBInstanceClass]" --output text',
                        'aws rds wait db-instance-available --db-instance-identifier minato-db; echo rc=$?',
                        'aws rds describe-db-instances --db-instance-identifier minato-db --query "DBInstances[0].[DBInstanceClass,MultiAZ,DBInstanceStatus,AvailabilityZone]" --output text',
                        'EP=$(aws rds describe-db-instances --db-instance-identifier minato-db --query DBInstances[0].Endpoint.Address --output text); echo $EP'])
        ep = re.findall(r'minato-db\.[\w.-]+\.rds\.amazonaws\.com', o)
        o2 = R('web1', ["mysql -h %s -u admin -p'Minato#DB2026' appdb -e 'SELECT * FROM orders'" % (ep[0] if ep else 'x')])
        log += [o, o2]
        ok = 'db.t3.small\tTrue\tavailable' in o.replace(' ', '\t') or ('db.t3.small' in o.split('describe-db-instances')[-1] and 'available' in o.split('describe-db-instances')[-1])
        ok = ok and 'apple' in o2
    if no == 142:
        lc = '{"Rules":[{"ID":"share-30days","Filter":{"Prefix":"share/"},"Status":"Enabled","Expiration":{"Days":30}},{"ID":"old-versions-90days","Filter":{"Prefix":""},"Status":"Enabled","NoncurrentVersionExpiration":{"NoncurrentDays":90}}]}'
        o = R('ADMIN', ["cat > lifecycle.json <<'EOF'", lc, "EOF",
                        'aws s3api put-bucket-lifecycle-configuration --bucket %s --lifecycle-configuration file://lifecycle.json; echo rc=$?' % B,
                        'aws s3api get-bucket-lifecycle-configuration --bucket %s' % B])
        log += [o]
        ok = 'rc=0' in o and '"Days": 30' in o and '"NoncurrentDays": 90' in o
    if no == 143:
        o = R('ADMIN', ["ZID=$(aws route53 list-hosted-zones-by-name --dns-name minato-shop.jp --query 'HostedZones[0].Id' --output text)",
                        "ALB=$(aws elbv2 describe-load-balancers --names web-alb --query 'LoadBalancers[0].DNSName' --output text)",
                        "cat > api.json <<EOF",
                        '{"Changes": [{"Action": "CREATE", "ResourceRecordSet": {"Name": "api.minato-shop.jp", "Type": "A",',
                        '  "AliasTarget": {"HostedZoneId": "Z14GRHDCWA56QT", "DNSName": "dualstack.$ALB", "EvaluateTargetHealth": true}}}]}',
                        "EOF",
                        "aws route53 change-resource-record-sets --hosted-zone-id $ZID --change-batch file://api.json --query ChangeInfo.Status --output text",
                        "aws route53 list-resource-record-sets --hosted-zone-id $ZID --query \"ResourceRecordSets[?Name=='api.minato-shop.jp.'].[Name,Type,AliasTarget.DNSName]\" --output text",
                        "dig +short api.minato-shop.jp", "dig +short www.minato-shop.jp", "curl -s http://api.minato-shop.jp/"])
        log += [o]
        ok = 'api.minato-shop.jp.' in o and re.search(r'i-[0-9a-f]{17} ap-northeast-1[ac]', o.split('curl -s http://api')[-1]) is not None
    if no == 144:
        o = R('ADMIN', ['aws logs put-retention-policy --log-group-name /minato/web/httpd/access --retention-in-days 90; echo rc=$?',
                        'aws logs put-retention-policy --log-group-name /minato/web/httpd/error --retention-in-days 90; echo rc=$?',
                        "aws logs describe-log-groups --log-group-name-prefix /minato/web --query 'logGroups[].[logGroupName,retentionInDays]' --output text",
                        'TOPIC=$(aws sns list-topics --query "Topics[?ends_with(TopicArn,\':ops-alerts\')].TopicArn | [0]" --output text); echo $TOPIC',
                        'aws cloudwatch put-metric-alarm --alarm-name web-404 --namespace Minato/Web --metric-name NotFoundCount --statistic Sum --period 300 --evaluation-periods 1 --threshold 5 --comparison-operator GreaterThanOrEqualToThreshold --treat-missing-data notBreaching --alarm-actions $TOPIC; echo rc=$?',
                        "aws cloudwatch describe-alarms --alarm-names web-404 --query 'MetricAlarms[0].[AlarmName,Threshold,ComparisonOperator,TreatMissingData]' --output text"])
        log += [o]
        ok = o.count('rc=0') >= 3 and '/minato/web/httpd/access\t90' in o.replace(' ', '\t') and 'GreaterThanOrEqualToThreshold' in o.split('describe-alarms')[-1] and re.search(r'web-404\s+5(\.0)?\s', o.split('describe-alarms')[-1])
    if no == 145:
        o = R('ADMIN', ["aws ssm put-parameter --name /minato/web/message --type String --value 'year-end sale until 12/31' --overwrite --query Version --output text",
                        "aws ssm get-parameter-history --name /minato/web/message --query 'Parameters[].[Version,Value]' --output text",
                        "CID=$(aws ssm send-command --document-name AWS-RunShellScript --targets Key=tag:Name,Values=web1,web2 --parameters 'commands=[\"aws ssm get-parameter --name /minato/web/message --query Parameter.Value --output text > /var/www/html/message.txt\",\"cat /var/www/html/message.txt\"]' --query Command.CommandId --output text); echo $CID",
                        'sleep 3', "aws ssm list-command-invocations --command-id $CID --details --query 'CommandInvocations[].[InstanceId,Status,CommandPlugins[0].Output]' --output text"])
        o2 = R('bastion', ['curl -s http://10.139.11.10/message.txt', 'curl -s http://10.139.12.10/message.txt'])
        log += [o, o2]
        ok = o2.count('year-end sale until 12/31') == 2 and 'Success' in o
    if no == 146:
        o = R('R1', ['', 'enable', 'configure terminal', 'interface Loopback2', 'ip address 192.168.2.1 255.255.255.0', 'exit', 'router bgp 65000', 'network 192.168.2.0 mask 255.255.255.0', 'end', 'show ip bgp | include 192.168', 'write memory'])
        time.sleep(3)
        o2 = R('ADMIN', ["RTP=$(aws ec2 describe-transit-gateway-route-tables --filters Name=tag:Name,Values=rt-prod --query 'TransitGatewayRouteTables[0].TransitGatewayRouteTableId' --output text)",
                         "aws ec2 search-transit-gateway-routes --transit-gateway-route-table-id $RTP --filters Name=route-search.exact-match,Values=192.168.2.0/24 --query 'Routes[].[DestinationCidrBlock,TransitGatewayAttachments[0].ResourceType,State]' --output text"])
        o3 = R('web1', ['ping -c 2 192.168.2.1'])
        log += [o, o2, o3]
        ok = '192.168.2.0/24' in o2 and '2 received' in o3
    if no == 147:
        o = R('ADMIN', ["OID=$(aws wafv2 create-ip-set --name office --scope REGIONAL --ip-address-version IPV4 --addresses 198.51.100.2/32 --query Summary.ARN --output text); echo $OID",
                        "ID=$(aws wafv2 list-web-acls --scope REGIONAL --query \"WebACLs[?Name=='minato-web-acl'].Id | [0]\" --output text)",
                        "sed -i 's/\"Limit\": 100/\"Limit\": 50/' rules.json",
                        "cat > office.json <<EOF",
                        ' {"Name": "office-allow", "Priority": 1, "Statement": {"IPSetReferenceStatement": {"ARN": "$OID"}}, "Action": {"Allow": {}},',
                        '  "VisibilityConfig": {"SampledRequestsEnabled": true, "CloudWatchMetricsEnabled": true, "MetricName": "office-allow"}},',
                        "EOF",
                        "{ head -1 rules.json; cat office.json; tail -n +2 rules.json; } > rules2.json && mv rules2.json rules.json",
                        "aws wafv2 check-capacity --scope REGIONAL --rules file://rules.json --query Capacity",
                        "TOKEN=$(aws wafv2 get-web-acl --name minato-web-acl --scope REGIONAL --id $ID --query LockToken --output text)",
                        "aws wafv2 update-web-acl --name minato-web-acl --scope REGIONAL --id $ID --default-action Allow={} --visibility-config SampledRequestsEnabled=true,CloudWatchMetricsEnabled=true,MetricName=minato-web-acl --rules file://rules.json --lock-token $TOKEN --query NextLockToken --output text",
                        "aws wafv2 get-web-acl --name minato-web-acl --scope REGIONAL --id $ID --query 'WebACL.Rules[].[Priority,Name]' --output text",
                        "aws wafv2 get-web-acl --name minato-web-acl --scope REGIONAL --id $ID --query 'WebACL.Rules[?Name==`rate-limit`].Statement.RateBasedStatement.Limit' --output text",
                        "for i in $(seq 1 60); do curl -s -o /dev/null -w '%{http_code}\\n' https://www.minato-shop.jp/; done | sort | uniq -c"])
        log += [o]
        ok = 'office-allow' in o and re.search(r'\n\s*60 200', o) is not None and '\n50' in o
    if no == 148:
        o = R('ADMIN', ["PID=$(aws backup list-backup-plans --query \"BackupPlansList[?BackupPlanName=='minato-daily'].BackupPlanId | [0]\" --output text); echo $PID",
                        "cat > plan2.json <<'EOF'",
                        '{"BackupPlanName":"minato-daily","Rules":[{"RuleName":"daily","TargetBackupVaultName":"minato-vault","ScheduleExpression":"cron(0 17 * * ? *)","Lifecycle":{"DeleteAfterDays":35}},{"RuleName":"monthly","TargetBackupVaultName":"minato-vault","ScheduleExpression":"cron(0 18 1 * ? *)","Lifecycle":{"DeleteAfterDays":365}}]}',
                        "EOF",
                        'aws backup update-backup-plan --backup-plan-id $PID --backup-plan file://plan2.json --query VersionId --output text',
                        "aws backup get-backup-plan --backup-plan-id $PID --query 'BackupPlan.Rules[].[RuleName,ScheduleExpression,Lifecycle.DeleteAfterDays]' --output text"])
        log += [o]
        ok = 'monthly' in o.split('get-backup-plan')[-1] and '365' in o.split('get-backup-plan')[-1]
    if no == 149:
        o = R('ADMIN', ['aws cloudformation describe-stacks --stack-name minato-network --query "Stacks[0].Parameters" --output text',
                        'aws cloudformation create-change-set --stack-name minato-network --change-set-name cidr-change --use-previous-template --parameters ParameterKey=VpcCidr,ParameterValue=10.151.0.0/16 ParameterKey=EnvName,UsePreviousValue=true --query Id --output text',
                        'aws cloudformation wait change-set-create-complete --stack-name minato-network --change-set-name cidr-change; echo rc=$?',
                        "aws cloudformation describe-change-set --stack-name minato-network --change-set-name cidr-change --query 'Changes[].ResourceChange.[Action,LogicalResourceId,ResourceType,Replacement]' --output text",
                        'aws cloudformation delete-change-set --stack-name minato-network --change-set-name cidr-change; echo rc=$?',
                        'aws cloudformation list-change-sets --stack-name minato-network --query "Summaries[].ChangeSetName" --output text',
                        'aws cloudformation describe-stacks --stack-name minato-network --query "Stacks[0].StackStatus" --output text'])
        log += [o]
        ok = 'True' in o.split('describe-change-set')[-1] and 'rc=0' in o.split('delete-change-set')[-1]
    print(no, 'OK' if ok else 'NG')
    open(os.path.join(OUTD, '%d.txt' % no), 'w', encoding='utf8').write('\n\n=====\n\n'.join(log))
