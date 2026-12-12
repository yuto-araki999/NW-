"""お題 144：CloudWatch（SNS・アラーム・エージェント・メトリクスフィルター）・VPC フローログ・CloudTrail の証跡"""
from harness import H
import json, re
h = H()
h.tpl("odai144")
WAIT = "(async function(){ for(let i=0;i<120;i++){ if(axInstList(App.net).every(d=>!d.ec2.ud||d.ec2.udDone)) return 1; await new Promise(r=>setTimeout(r,250)); } return 0; })()"
h.js(WAIT)
tick = lambda n=1: h.js("(function(){ for(let i=0;i<%d;i++) axCwTick(App.net); return 1; })()" % n)

# ① SNS
o = h.run("ADMIN", [
 "TOPIC=$(aws sns create-topic --name ops-alerts --query TopicArn --output text); echo $TOPIC",
 "aws sns subscribe --topic-arn $TOPIC --protocol email --notification-endpoint ops@minato-shop.jp",
 "aws sns list-subscriptions-by-topic --topic-arn $TOPIC --query 'Subscriptions[].SubscriptionArn' --output text"])
h.ok("pending confirmation" in o and "PendingConfirmation" in o, "topic and a pending e-mail subscription", o)
h.js("(awcOpen('sns:mail'),1)")
t = h.js("document.getElementById('awsWin').innerText")
h.ok("Subscription Confirmation" in t, "the confirmation mail is in the sandbox inbox", t[-600:])
h.js("(document.querySelector('#awsWin [data-h^=\"cwx:mail|\"]').click(),1)")
h.js("(document.querySelector('#awsWin [data-h^=\"cwx:confirm|\"]').click(),1)")
o = h.run("ADMIN", ["aws sns list-subscriptions --query 'Subscriptions[0].SubscriptionArn' --output text", "aws sns publish --topic-arn $TOPIC --subject test --message 'hello from ADMIN' --query MessageId --output text"])
h.ok(re.search(r"arn:aws:sns:ap-northeast-1:123456789012:ops-alerts:[0-9a-f-]{36}", o) and "Subscription confirmed" in h.js("document.getElementById('awsWin').innerText"), "confirmed by clicking the link", o)
h.ok("hello from ADMIN" in h.js("JSON.stringify(axSns(App.net).mail[0])"), "a published message arrives")

# ② CPU alarm
o = h.run("ADMIN", [
 "W1=$(aws ec2 describe-instances --filters Name=tag:Name,Values=web1 Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].InstanceId' --output text)",
 "aws cloudwatch put-metric-alarm --alarm-name web1-cpu-high --alarm-description 'web1 CPU > 70%' --metric-name CPUUtilization --namespace AWS/EC2 --statistic Average --period 60 --evaluation-periods 2 --datapoints-to-alarm 2 --threshold 70 --comparison-operator GreaterThanThreshold --dimensions Name=InstanceId,Value=$W1 --alarm-actions $TOPIC --ok-actions $TOPIC",
 "aws cloudwatch describe-alarms --alarm-names web1-cpu-high --query 'MetricAlarms[0].[StateValue,StateReason]' --output text"])
h.ok("INSUFFICIENT_DATA" in o and "Initial alarm creation" in o, "alarm created", o)
tick(2)
o = h.run("ADMIN", ["aws cloudwatch describe-alarms --alarm-names web1-cpu-high --query 'MetricAlarms[0].StateValue' --output text"])
h.ok("OK" in o, "idle web1 -> OK", o)
o = h.run("web1", ["dnf install -y stress-ng >/dev/null 2>&1", "stress-ng --cpu 2 --timeout 300 &"])
tick(1)
o = h.run("ADMIN", ["aws cloudwatch describe-alarms --alarm-names web1-cpu-high --query 'MetricAlarms[0].StateValue' --output text"])
h.ok("OK" in o, "one breaching datapoint is not enough (2 of 2)", o)
tick(1)
o = h.run("ADMIN", ["aws cloudwatch describe-alarms --alarm-names web1-cpu-high --query 'MetricAlarms[0].[StateValue,StateReason]' --output text",
                    "aws cloudwatch describe-alarm-history --alarm-name web1-cpu-high --history-item-type Action --query 'AlarmHistoryItems[0].HistorySummary' --output text"])
mail = json.loads(h.js("JSON.stringify(axSns(App.net).mail[0])"))
h.ok("ALARM" in o and "2 out of the last 2 datapoints" in o and "Successfully executed action" in o and mail["subj"] == 'ALARM: "web1-cpu-high" in Asia Pacific (Tokyo)' and any("State Change:               OK -> ALARM" in l for l in mail["body"]), "under load -> ALARM and the e-mail", o + "\n" + mail["subj"])
o = h.run("web1", ["pkill stress-ng; sleep 1; echo done"])
tick(2)
mail = json.loads(h.js("JSON.stringify(axSns(App.net).mail[0])"))
h.ok(mail["subj"].startswith('OK: "web1-cpu-high"'), "load gone -> OK mail", mail["subj"])
o = h.run("ADMIN", ["aws cloudwatch set-alarm-state --alarm-name web1-cpu-high --state-value ALARM --state-reason 'test notification'", "aws cloudwatch describe-alarms --alarm-names web1-cpu-high --query 'MetricAlarms[0].StateValue' --output text"])
h.ok("ALARM" in o and "test notification" in h.js("JSON.stringify(axSns(App.net).mail[0])"), "set-alarm-state for a test notification", o)

# ③ CloudWatch agent with its config in Parameter Store
cfg = {"agent": {"run_as_user": "root"},
       "logs": {"logs_collected": {"files": {"collect_list": [
           {"file_path": "/var/log/httpd/access_log", "log_group_name": "/minato/web/httpd/access", "log_stream_name": "{instance_id}", "retention_in_days": 30},
           {"file_path": "/var/log/httpd/error_log", "log_group_name": "/minato/web/httpd/error", "log_stream_name": "{instance_id}", "retention_in_days": 30}]}}},
       "metrics": {"namespace": "CWAgent", "append_dimensions": {"InstanceId": "${aws:InstanceId}"}, "metrics_collected": {"mem": {"measurement": ["mem_used_percent"]}}}}
lines = json.dumps(cfg, indent=2).split("\n")
o = h.run("ADMIN", ["cat > cwagent.json <<'EOF'"] + lines + ["EOF",
 "aws ssm put-parameter --name AmazonCloudWatch-web --type String --value file://cwagent.json",
 "aws iam attach-role-policy --role-name web-role --policy-arn arn:aws:iam::aws:policy/CloudWatchAgentServerPolicy",
 "aws iam list-attached-role-policies --role-name web-role --query 'AttachedPolicies[].PolicyName' --output text"])
h.ok('"Version": 1' in o and "CloudWatchAgentServerPolicy" in o, "config in SSM, policy on web-role", o)
o = h.run("web1", ["dnf install -y amazon-cloudwatch-agent >/dev/null 2>&1; echo rc=$?",
 "/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl -a fetch-config -m ec2 -s -c ssm:AmazonCloudWatch-web",
 "/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl -a status", "systemctl is-active amazon-cloudwatch-agent"])
h.ok("Configuration validation succeeded" in o and '"status": "running"' in o and "\nactive" in o, "agent configured from SSM and running on web1", o[-1500:])
o = h.run("bastion", ["curl -s -o /dev/null -w '%{http_code}\\n' http://" + h.js("axInstNet(App.net,axInst(App.net,'web1')).ip") + "/",
                      "curl -s -o /dev/null -w '%{http_code}\\n' http://" + h.js("axInstNet(App.net,axInst(App.net,'web1')).ip") + "/admin.php"])
h.ok("200" in o and "404" in o, "traffic to web1 (200 and 404)", o)
tick(2)
o = h.run("ADMIN", ["aws logs describe-log-groups --log-group-name-prefix /minato/web --query 'logGroups[].[logGroupName,retentionInDays]' --output text",
                    "aws logs tail /minato/web/httpd/access --since 10m",
                    "aws logs filter-log-events --log-group-name /minato/web/httpd/access --filter-pattern '[ip, id, user, timestamp, request, status_code=404, size]' --query 'events[].message' --output text",
                    "aws cloudwatch list-metrics --namespace CWAgent --query 'Metrics[].[MetricName,Dimensions[0].Value]' --output text"])
w1 = h.js("axInst(App.net,'web1').ec2.id")
h.ok("/minato/web/httpd/access\t30" in o and ("i-" in o and w1 + " " in o) and "GET /admin.php HTTP/1.1\" 404" in o and "mem_used_percent\t" + w1 in o, "access_log in CloudWatch Logs, 404 found by a filter, memory metric", o[-2500:])

# ④ metric filter + alarm
o = h.run("ADMIN", [
 "aws logs put-metric-filter --log-group-name /minato/web/httpd/access --filter-name http-404 --filter-pattern '[ip, id, user, timestamp, request, status_code=404, size]' --metric-transformations metricName=NotFoundCount,metricNamespace=Minato/Web,metricValue=1,defaultValue=0",
 "aws cloudwatch put-metric-alarm --alarm-name web-404 --metric-name NotFoundCount --namespace Minato/Web --statistic Sum --period 300 --evaluation-periods 1 --threshold 1 --comparison-operator GreaterThanOrEqualToThreshold --treat-missing-data notBreaching --alarm-actions $TOPIC",
 "aws logs describe-metric-filters --log-group-name /minato/web/httpd/access --query 'metricFilters[0].[filterName,metricTransformations[0].metricName]' --output text"])
h.ok("http-404\tNotFoundCount" in o, "metric filter", o)
tick(1)
o = h.run("ADMIN", ["aws cloudwatch describe-alarms --alarm-names web-404 --query 'MetricAlarms[0].StateValue' --output text"])
h.ok("OK" in o, "no 404 since the filter -> OK", o)
h.run("bastion", ["curl -s -o /dev/null http://" + h.js("axInstNet(App.net,axInst(App.net,'web1')).ip") + "/wp-login.php"])
tick(2)
o = h.run("ADMIN", ["aws cloudwatch describe-alarms --alarm-names web-404 --query 'MetricAlarms[0].StateValue' --output text"])
h.ok("ALARM" in o and 'ALARM: "web-404"' in h.js("axSns(App.net).mail[0].subj"), "a new 404 -> ALARM", o)

# ⑤ VPC flow logs + Logs Insights
trust = '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"vpc-flow-logs.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
pol = '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Action":["logs:CreateLogGroup","logs:CreateLogStream","logs:PutLogEvents","logs:DescribeLogGroups","logs:DescribeLogStreams"],"Resource":"*"}]}'
o = h.run("ADMIN", [
 "VPC=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)",
 "aws iam create-role --role-name vpc-flowlogs-role --assume-role-policy-document '%s' --query Role.Arn --output text" % trust,
 "aws iam put-role-policy --role-name vpc-flowlogs-role --policy-name flowlogs-to-cwl --policy-document '%s'" % pol,
 "aws ec2 create-flow-logs --resource-type VPC --resource-ids $VPC --traffic-type ALL --log-group-name /minato/vpc/flowlogs --deliver-logs-permission-arn arn:aws:iam::123456789012:role/vpc-flowlogs-role --max-aggregation-interval 60",
 "aws ec2 describe-flow-logs --query 'FlowLogs[0].[FlowLogStatus,DeliverLogsStatus,LogGroupName,TrafficType]' --output text",
 "BIP=$(aws ec2 describe-addresses --filters Name=tag:Name,Values=bastion-eip --query 'Addresses[0].PublicIp' --output text)",
 "curl -s -m 3 http://$BIP/; echo rc=$?",
 "ssh -i minato-key.pem -o StrictHostKeyChecking=no -o ConnectTimeout=3 ec2-user@$BIP hostname"])
h.ok("ACTIVE\tSUCCESS\t/minato/vpc/flowlogs\tALL" in o and "rc=28" in o, "flow logs active; curl to the bastion is blocked", o[-1500:])
o = h.run("ADMIN", [
 "aws logs describe-log-streams --log-group-name /minato/vpc/flowlogs --query 'logStreams[].logStreamName' --output text",
 "aws logs filter-log-events --log-group-name /minato/vpc/flowlogs --filter-pattern '[version, account, eni, src=198.51.100.2, dst, srcport, dstport=80, protocol, packets, bytes, start, end, action=REJECT, status]' --query 'events[0].message' --output text",
 "QID=$(aws logs start-query --log-group-name /minato/vpc/flowlogs --start-time $(($(date +%s)-900)) --end-time $(date +%s) --query-string 'filter action=\"REJECT\" | stats count(*) as n by srcAddr, dstPort | sort n desc' --query queryId --output text)",
 "aws logs get-query-results --query-id $QID --output json"])
h.ok(re.search(r"eni-[0-9a-f]{17}-all", o) and re.search(r"2 123456789012 eni-[0-9a-f]{17} 198\.51\.100\.2 10\.139\.1\.\d+ \d+ 80 6 \d+ \d+ \d+ \d+ REJECT OK", o) and '"value": "198.51.100.2"' in o and '"Complete"' in o, "REJECT in the flow log, found with Logs Insights", o[-2500:])
ok22 = h.run("ADMIN", ["aws logs filter-log-events --log-group-name /minato/vpc/flowlogs --filter-pattern '[v, a, eni, src=198.51.100.2, dst, sp, dp=22, pr, pk, by, st, en, action=ACCEPT, s]' --query 'length(events)' --output text"])
h.ok(re.search(r"^[1-9]\d*$", ok22.strip().split("\n")[-1]), "ssh to the bastion is ACCEPT", ok22)

# ⑥ CloudTrail trail -> S3 and CloudWatch Logs, metric filter on SG changes
bp = {"Version": "2012-10-17", "Statement": [
  {"Sid": "AWSCloudTrailAclCheck", "Effect": "Allow", "Principal": {"Service": "cloudtrail.amazonaws.com"}, "Action": "s3:GetBucketAcl", "Resource": "arn:aws:s3:::minato-trail-123456789012"},
  {"Sid": "AWSCloudTrailWrite", "Effect": "Allow", "Principal": {"Service": "cloudtrail.amazonaws.com"}, "Action": "s3:PutObject", "Resource": "arn:aws:s3:::minato-trail-123456789012/AWSLogs/123456789012/*", "Condition": {"StringEquals": {"s3:x-amz-acl": "bucket-owner-full-control"}}}]}
ctrust = '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"cloudtrail.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
cpol = '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Action":["logs:CreateLogStream","logs:PutLogEvents"],"Resource":"arn:aws:logs:ap-northeast-1:123456789012:log-group:/minato/cloudtrail:*"}]}'
o = h.run("ADMIN", [
 "aws s3 mb s3://minato-trail-123456789012",
 "aws cloudtrail create-trail --name minato-trail --s3-bucket-name minato-trail-123456789012; echo rc=$?"])
h.ok("InsufficientS3BucketPolicyException" in o and "rc=254" in o, "without a bucket policy the trail is refused", o)
o = h.run("ADMIN", ["cat > trail-bucket.json <<'EOF'"] + json.dumps(bp, indent=2).split("\n") + ["EOF",
 "aws s3api put-bucket-policy --bucket minato-trail-123456789012 --policy file://trail-bucket.json",
 "aws logs create-log-group --log-group-name /minato/cloudtrail",
 "aws iam create-role --role-name cloudtrail-cwl-role --assume-role-policy-document '%s' --query Role.Arn --output text" % ctrust,
 "aws iam put-role-policy --role-name cloudtrail-cwl-role --policy-name to-cwl --policy-document '%s'" % cpol,
 "aws cloudtrail create-trail --name minato-trail --s3-bucket-name minato-trail-123456789012 --is-multi-region-trail --enable-log-file-validation --cloud-watch-logs-log-group-arn 'arn:aws:logs:ap-northeast-1:123456789012:log-group:/minato/cloudtrail:*' --cloud-watch-logs-role-arn arn:aws:iam::123456789012:role/cloudtrail-cwl-role --query TrailARN --output text",
 "aws cloudtrail start-logging --name minato-trail",
 "aws logs put-metric-filter --log-group-name /minato/cloudtrail --filter-name sg-changes --filter-pattern '{ ($.eventName = AuthorizeSecurityGroupIngress) || ($.eventName = RevokeSecurityGroupIngress) || ($.eventName = CreateSecurityGroup) || ($.eventName = DeleteSecurityGroup) }' --metric-transformations metricName=SecurityGroupChanges,metricNamespace=Minato/Security,metricValue=1",
 "aws cloudwatch put-metric-alarm --alarm-name sg-changed --metric-name SecurityGroupChanges --namespace Minato/Security --statistic Sum --period 300 --evaluation-periods 1 --threshold 1 --comparison-operator GreaterThanOrEqualToThreshold --treat-missing-data notBreaching --alarm-actions $TOPIC",
 "aws cloudtrail get-trail-status --name minato-trail --query IsLogging --output text"])
h.ok("arn:aws:cloudtrail:ap-northeast-1:123456789012:trail/minato-trail" in o and "True" in o and "An error occurred" not in o, "trail with S3 and CloudWatch Logs, metric filter and alarm", o[-2000:])
o = h.run("ADMIN", [
 "SG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=web-sg --query 'SecurityGroups[0].GroupId' --output text)",
 "aws ec2 authorize-security-group-ingress --group-id $SG --protocol tcp --port 8080 --cidr 10.139.0.0/16 --query Return --output text",
 "aws logs filter-log-events --log-group-name /minato/cloudtrail --filter-pattern '{ $.eventName = \"AuthorizeSecurityGroupIngress\" }' --query 'events[0].message' --output text | jq -r '.userIdentity.arn, .sourceIPAddress, .eventSource'"])
h.ok("arn:aws:iam::123456789012:user/minato-admin\n198.51.100.2\nec2.amazonaws.com" in o, "the API call is in CloudWatch Logs as a CloudTrail record", o[-1200:])
tick(1)
o = h.run("ADMIN", ["aws cloudwatch describe-alarms --alarm-names sg-changed --query 'MetricAlarms[0].StateValue' --output text"])
h.ok("ALARM" in o and 'ALARM: "sg-changed"' in h.js("axSns(App.net).mail[0].subj"), "SG change -> alarm -> mail", o)
h.js("(axTrailFlush(App.net,true),1)")
o = h.run("ADMIN", [
 "KEY=$(aws s3api list-objects-v2 --bucket minato-trail-123456789012 --prefix AWSLogs/123456789012/CloudTrail/ --query 'Contents[-1].Key' --output text); echo $KEY",
 "aws s3 cp s3://minato-trail-123456789012/$KEY ./trail.json.gz",
 "zcat trail.json.gz | jq -r '.Records[] | select(.eventName==\"AuthorizeSecurityGroupIngress\") | .requestID != null, .userIdentity.userName'",
 "aws cloudtrail get-trail-status --name minato-trail --query '[IsLogging,LatestDeliveryError]' --output text"])
h.ok(re.search(r"AWSLogs/123456789012/CloudTrail/ap-northeast-1/\d{4}/\d{2}/\d{2}/123456789012_CloudTrail_ap-northeast-1_\d{8}T\d{4}Z_\w{16}\.json\.gz", o) and "true\nminato-admin" in o and "True\tNone" in o, "trail files in S3 (json.gz), read with zcat and jq", o[-1500:])

# console
h.js("(awcOpen('cloudwatch:alarms'),1)")
t = h.js("document.getElementById('awsWin').innerText")
h.ok("web1-cpu-high" in t and "sg-changed" in t and "アラーム状態" in t, "console: alarm list", t[-600:])
h.js("(awcOpen('cloudwatch:lgs','/minato/vpc/flowlogs'),1)")
t = h.js("document.getElementById('awsWin').innerText")
h.ok("ログストリーム" in t and "-all" in t, "console: flow log group and streams", t[-500:])
h.js("(awcOpen('cloudwatch:insights'),App.awsw.f.igs=['/minato/vpc/flowlogs'],App.awsw.f.iq='filter action=\"REJECT\" | stats count(*) as n by srcAddr',awcRender(),document.querySelector('#awsWin [data-h=\"cwx:ins\"]').click(),1)")
t = h.js("document.getElementById('awsWin').innerText")
h.ok("198.51.100.2" in t and "件一致" in t, "console: Logs Insights", t[-500:])
h.js("(awcOpen('cloudtrail:trails','minato-trail'),1)")
t = h.js("document.getElementById('awsWin').innerText")
h.ok("ログ記録" in t and "/minato/cloudtrail" in t, "console: trail", t[-600:])
vpcid = h.js("axVpcs(App.net)[0].aws.id")
h.js("(awcOpen('vpc:vpcs','%s'),1)" % vpcid)
t = h.js("document.getElementById('awsWin').innerText")
h.ok("フローログ" in t and "アクティブ" in t, "console: flow logs on the VPC", t[-500:])
h.done()
