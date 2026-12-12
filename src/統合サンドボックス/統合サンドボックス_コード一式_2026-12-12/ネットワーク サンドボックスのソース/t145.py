"""お題 145：Systems Manager（マネージドノード・Session Manager・Run Command・パラメータストア・エンドポイント・Patch Manager）"""
from harness import H
import json, re
h = H()
h.tpl("odai145")
WAIT = "(async function(){ for(let i=0;i<120;i++){ if(axInstList(App.net).every(d=>!d.ec2.ud||d.ec2.udDone)) return 1; await new Promise(r=>setTimeout(r,250)); } return 0; })()"
h.js(WAIT)
CMDWAIT = "(async function(){ for(let i=0;i<200;i++){ const X=axSsmX(App.net); if(Object.keys(X.cmds).every(k=>!/Pending|InProgress/.test(axSsmStatus(X.cmds[k])))) return 1; await new Promise(r=>setTimeout(r,100)); } return 0; })()"
iid = lambda n: h.js("axInst(App.net,'%s').ec2.id" % n)

# ① managed nodes; bastion has no role
o = h.run("ADMIN", ["aws ssm describe-instance-information --query 'InstanceInformationList[].InstanceId' --output text"])
h.ok(iid("web1") in o and iid("web2") in o and iid("bastion") not in o and iid("batch1") not in o, "web1/web2 are managed nodes, bastion and batch1 are not", o)
h.js("(awcOpen('ssm:nodes'),1)")
t = h.js("document.getElementById('awsWin').innerText")
h.ok("マネージドノードになっていないインスタンス" in t and "IAM ロール" in t and "443" in t, "console tells why bastion / batch1 are not managed", t[-700:])
trust = '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"ec2.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
o = h.run("ADMIN", [
 "aws iam create-role --role-name bastion-ssm-role --assume-role-policy-document '%s' --query Role.RoleName --output text" % trust,
 "aws iam attach-role-policy --role-name bastion-ssm-role --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore",
 "aws iam create-instance-profile --instance-profile-name bastion-ssm-role --query InstanceProfile.InstanceProfileName --output text",
 "aws iam add-role-to-instance-profile --instance-profile-name bastion-ssm-role --role-name bastion-ssm-role",
 "aws ec2 associate-iam-instance-profile --instance-id %s --iam-instance-profile Name=bastion-ssm-role --query IamInstanceProfileAssociation.State --output text" % iid("bastion"),
 "aws ssm describe-instance-information --filters Key=InstanceIds,Values=%s --query 'InstanceInformationList[0].PingStatus' --output text" % iid("bastion")])
h.ok("associating" in o and o.strip().endswith("Online"), "bastion becomes Online with the role", o[-800:])
o = h.run("bastion", ["sudo tail -3 /var/log/amazon/ssm/amazon-ssm-agent.log"])
h.ok("successfully registered the instance" in o, "agent log shows the registration", o)

# ② Session Manager from the CLI
o = h.run("ADMIN", ["aws ssm start-session --target %s; echo rc=$?" % iid("web1"),
                    "dnf install -y https://s3.amazonaws.com/session-manager-downloads/plugin/latest/linux_64bit/session-manager-plugin.rpm >/dev/null 2>&1; echo rc=$?",
                    "session-manager-plugin",
                    "aws ssm start-session --target %s" % iid("web1"), "whoami", "pwd", "sudo -i", "hostname", "exit", "exit"])
h.ok("SessionManagerPlugin is not found" in o and "rc=255" in o and "installed successfully" in o and "Starting session with SessionId: minato-admin-0" in o and "\nssm-user\n" in o and "\n/usr/bin\n" in o and "ip-10-139-11" in o and "Exiting session with sessionId" in o, "start-session needs the plugin, then a shell as ssm-user with sudo", o[-1800:])
o = h.run("ADMIN", ["hostname", "aws ssm describe-sessions --state History --query 'Sessions[0].[Target,Status]' --output text"])
h.ok("admin.minato.local" in o and iid("web1") + "\tTerminated" in o, "back on ADMIN, the session is in the history", o)

# ③ Run Command with output to S3
o = h.run("ADMIN", [
 "aws s3 mb s3://minato-ssm-out-123456789012",
 "aws iam put-role-policy --role-name web-role --policy-name ssm-output --policy-document '{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Action\":\"s3:PutObject\",\"Resource\":\"arn:aws:s3:::minato-ssm-out-123456789012/*\"}]}'",
 "CID=$(aws ssm send-command --document-name AWS-RunShellScript --targets Key=tag:Name,Values=web1,web2 --parameters 'commands=[\"hostname\",\"systemctl is-active httpd\",\"curl -s localhost/\"]' --output-s3-bucket-name minato-ssm-out-123456789012 --output-s3-key-prefix runcmd --comment 'check httpd' --query Command.CommandId --output text); echo $CID"])
cid = o.strip().split("\n")[-1].strip()
h.js(CMDWAIT)
o = h.run("ADMIN", [
 "aws ssm list-command-invocations --command-id $CID --details --query 'CommandInvocations[].[InstanceId,Status,CommandPlugins[0].ResponseCode]' --output text",
 "aws ssm get-command-invocation --command-id $CID --instance-id %s --query StandardOutputContent --output text" % iid("web1"),
 "aws s3 ls s3://minato-ssm-out-123456789012/runcmd/$CID/ --recursive"])
h.ok(re.search(r"[0-9a-f-]{36}", cid) and o.count("Success\t0") == 2 and "active" in o and "ip-10-139-11" in o and "awsrunShellScript/0.awsrunShellScript/stdout" in o, "Run Command on web1/web2, output in S3", o[-1500:])
o = h.run("ADMIN", ["CID2=$(aws ssm send-command --document-name AWS-RunShellScript --instance-ids %s --parameters commands='ls /nothere' --query Command.CommandId --output text)" % iid("web1")])
h.js(CMDWAIT)
o = h.run("ADMIN", ["aws ssm get-command-invocation --command-id $CID2 --instance-id %s --query '[Status,ResponseCode,StandardErrorContent]' --output text" % iid("web1"),
                    "aws ssm send-command --document-name AWS-RunShellScript --instance-ids %s --parameters commands=hostname; echo rc=$?" % iid("batch1")])
h.ok("Failed\t2" in o and "No such file or directory" in o and "InvalidInstanceId" in o and "rc=254" in o, "a failing command is Failed with stderr; an unmanaged node is refused", o[-900:])

# ④ Parameter Store
o = h.run("ADMIN", ["aws ssm put-parameter --name /minato/web/message --type String --value 'welcome to minato'",
                    "aws ssm put-parameter --name /minato/db/password --type SecureString --value 'S3cret!2026'",
                    "aws ssm put-parameter --name /minato/web/message --type String --value 'hello'; echo rc=$?",
                    "aws ssm put-parameter --name /minato/web/message --value 'hello again' --overwrite --query Version --output text",
                    "aws ssm get-parameters-by-path --path /minato --recursive --query 'Parameters[].[Name,Type,Version]' --output text"])
h.ok("ParameterAlreadyExists" in o and "\n2\n" in o and "/minato/db/password\tSecureString\t1" in o and "/minato/web/message\tString\t2" in o, "String and SecureString, overwrite needs --overwrite, by-path", o[-1200:])
o = h.run("web1", ["aws ssm get-parameter --name /minato/web/message --query Parameter.Value --output text",
                   "aws ssm get-parameter --name /minato/db/password --query Parameter.Value --output text",
                   "aws ssm get-parameter --name /minato/db/password --with-decryption --query Parameter.Value --output text"])
h.ok("hello again" in o and "AQICAHh" in o and "S3cret!2026" in o, "web1 reads the parameters with its role (decryption needs --with-decryption)", o)

# ⑤ batch1 in a subnet without NAT: interface endpoints
o = h.run("ADMIN", [
 "VPC=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)",
 "ISO=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=isolated-a --query 'Subnets[0].SubnetId' --output text)",
 "ESG=$(aws ec2 create-security-group --group-name vpce-sg --description 'interface endpoints' --vpc-id $VPC --query GroupId --output text)",
 "for s in ssm ssmmessages ec2messages; do aws ec2 create-vpc-endpoint --vpc-id $VPC --vpc-endpoint-type Interface --service-name com.amazonaws.ap-northeast-1.$s --subnet-ids $ISO --security-group-ids $ESG --private-dns-enabled --query VpcEndpoint.VpcEndpointId --output text; done",
 "aws ssm describe-instance-information --filters Key=InstanceIds,Values=%s --query 'InstanceInformationList[0].PingStatus' --output text" % iid("batch1")])
h.ok(o.count("vpce-0") >= 3 and not o.strip().endswith("Online"), "endpoints created, but the SG has no 443 yet", o[-900:])
o = h.run("batch1", ["getent hosts ssm.ap-northeast-1.amazonaws.com", "curl -s -m 3 -o /dev/null -w '%{http_code}\\n' https://ssm.ap-northeast-1.amazonaws.com/; echo rc=$?"])
h.ok(re.search(r"10\.139\.21\.\d+\s+ssm\.ap-northeast-1\.amazonaws\.com", o) and "rc=28" in o, "private DNS points at the endpoint ENI; 443 is blocked by the SG", o)
o = h.run("ADMIN", ["aws ec2 authorize-security-group-ingress --group-id $ESG --protocol tcp --port 443 --cidr 10.139.0.0/16 --query Return --output text",
                    "aws ssm describe-instance-information --filters Key=InstanceIds,Values=%s --query 'InstanceInformationList[0].PingStatus' --output text" % iid("batch1")])
h.ok(o.strip().endswith("Online"), "with 443 open, batch1 is Online without NAT", o[-500:])
o = h.run("batch1", ["curl -s -o /dev/null -w '%{http_code}\\n' https://ssm.ap-northeast-1.amazonaws.com/", "curl -s -m 3 https://www.example.com/ >/dev/null; echo rc=$?"])
h.ok("404" in o and "rc=" in o and "rc=0" not in o, "the endpoint answers on 443, the internet is still out of reach", o)

# ⑥ Patch Manager
o = h.run("ADMIN", ["CID3=$(aws ssm send-command --document-name AWS-RunPatchBaseline --targets Key=tag:Name,Values=web1,web2 --parameters Operation=Scan --query Command.CommandId --output text)"])
h.js(CMDWAIT)
o = h.run("ADMIN", ["aws ssm describe-instance-patch-states --instance-ids %s %s --query 'InstancePatchStates[].[InstanceId,Operation,MissingCount,InstalledCount,NotApplicableCount]' --output text" % (iid("web1"), iid("web2")),
                    "aws ssm describe-instance-patches --instance-id %s --filters Key=State,Values=Missing --query 'Patches[].[KBId,Severity]' --output text" % iid("web1")])
h.ok("Scan\t5\t0\t1" in o and "ALAS2023-2026-1203\tCritical" in o and "ALAS2023-2026-1232" not in o, "scan: 5 missing, the 2-day-old advisory is not approved yet", o)
o = h.run("web1", ["dnf check-update --security; echo rc=$?", "uname -r"])
h.ok("rc=100" in o and "amzn2023" in o, "dnf on the instance sees the same updates", o)
o = h.run("ADMIN", ["CID4=$(aws ssm send-command --document-name AWS-RunPatchBaseline --instance-ids %s --parameters Operation=Install,RebootOption=RebootIfNeeded --query Command.CommandId --output text)" % iid("web1")])
h.js(CMDWAIT)
h.js("(async function(){ await new Promise(r=>setTimeout(r,1500)); return 1; })()")
o = h.run("ADMIN", ["aws ssm get-command-invocation --command-id $CID4 --instance-id %s --query StandardOutputContent --output text | tail -3" % iid("web1"),
                    "aws ssm send-command --document-name AWS-RunPatchBaseline --instance-ids %s --parameters Operation=Scan --query Command.Status --output text" % iid("web1")])
h.js(CMDWAIT)
o += h.run("ADMIN", ["aws ssm describe-instance-patch-states --instance-ids %s --query 'InstancePatchStates[0].[Operation,MissingCount,InstalledCount,InstalledPendingRebootCount]' --output text" % iid("web1")])
o += h.run("web1", ["uname -r", "rpm -q curl"])
h.ok("Rebooting the instance" in o and "Scan\t0\t5\t0" in o and "6.1.158-180.294.amzn2023" in o and "curl-8.11.1-4.amzn2023.0.2" in o, "install + reboot -> compliant, new kernel", o[-1500:])

# console
h.js("(awcOpen('ssm:run'),1)")
t = h.js("document.getElementById('awsWin').innerText")
h.ok("AWS-RunShellScript" in t and "成功" in t and "失敗" in t, "console: Run Command history", t[-500:])
h.js("(awcOpen('ssm:patch'),1)")
t = h.js("document.getElementById('awsWin').innerText")
h.ok("準拠" in t and "非準拠" in t, "console: patch compliance (web1 compliant, web2 not)", t[-500:])
h.js("(awcOpen('ssm:params','/minato/db/password'),1)")
t = h.js("document.getElementById('awsWin').innerText")
h.ok("SecureString" in t and "S3cret" not in t and "****" in t, "console: SecureString is masked", t[-400:])
h.js("(awcOpen('vpc:endpoints'),1)")
t = h.js("document.getElementById('awsWin').innerText")
h.ok("com.amazonaws.ap-northeast-1.ssmmessages" in t and "Interface" in t, "console: interface endpoints", t[-400:])
h.done()
