"""お題 139：ALB・ターゲットグループ・起動テンプレート・Auto Scaling（CLI で作って確かめる）"""
from harness import H
import json, re, time
h = H()
h.tpl("odai140")
h.ok(h.js("axVpcs(App.net).length===1&&axInstList(App.net).length===1"), "template: the お題 139 VPC and bastion only")
pre = [
 "VPC=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)",
 "PUBA=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=public-a --query 'Subnets[0].SubnetId' --output text)",
 "PUBC=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=public-c --query 'Subnets[0].SubnetId' --output text)",
 "PRIA=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=private-a --query 'Subnets[0].SubnetId' --output text)",
 "PRIC=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=private-c --query 'Subnets[0].SubnetId' --output text)",
 "WSG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=web-sg --query 'SecurityGroups[0].GroupId' --output text)",
 "echo $VPC $PUBA $PUBC $PRIA $PRIC $WSG",
 "ASG_SG=$(aws ec2 create-security-group --group-name alb-sg --description alb --vpc-id $VPC --query GroupId --output text)",
 "aws ec2 authorize-security-group-ingress --group-id $ASG_SG --protocol tcp --port 80 --cidr 0.0.0.0/0",
 "aws ec2 revoke-security-group-ingress --group-id $WSG --protocol tcp --port 80 --cidr 10.139.0.0/16",
 "aws ec2 authorize-security-group-ingress --group-id $WSG --protocol tcp --port 80 --source-group $ASG_SG",
 "TG=$(aws elbv2 create-target-group --name web-tg --protocol HTTP --port 80 --vpc-id $VPC --health-check-path /health --health-check-interval-seconds 10 --healthy-threshold-count 2 --matcher HttpCode=200 --query 'TargetGroups[0].TargetGroupArn' --output text)",
 "ALB=$(aws elbv2 create-load-balancer --name web-alb --subnets $PUBA $PUBC --security-groups $ASG_SG --query 'LoadBalancers[0].LoadBalancerArn' --output text)",
 "LIS=$(aws elbv2 create-listener --load-balancer-arn $ALB --protocol HTTP --port 80 --default-actions Type=forward,TargetGroupArn=$TG --query 'Listeners[0].ListenerArn' --output text)",
 "aws elbv2 create-rule --listener-arn $LIS --priority 10 --conditions Field=path-pattern,Values='/admin/*' --actions 'Type=fixed-response,FixedResponseConfig={StatusCode=403,ContentType=text/plain,MessageBody=forbidden}' --query 'Rules[0].Priority' --output text",
 "DNS=$(aws elbv2 describe-load-balancers --names web-alb --query 'LoadBalancers[0].DNSName' --output text)",
 "echo $DNS",
]
o = h.run("ADMIN", pre)
print(o[-600:])
h.ok("An error occurred" not in o and "usage:" not in o and ".ap-northeast-1.elb.amazonaws.com" in o, "SG, target group, ALB, listener, rule", o)
lt = [
 "cat > web.sh <<'EOF'", "#!/bin/bash", "dnf install -y httpd",
 "TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token -H \"X-aws-ec2-metadata-token-ttl-seconds: 300\")",
 "ID=$(curl -s -H \"X-aws-ec2-metadata-token: $TOKEN\" http://169.254.169.254/latest/meta-data/instance-id)",
 "AZ=$(curl -s -H \"X-aws-ec2-metadata-token: $TOKEN\" http://169.254.169.254/latest/meta-data/placement/availability-zone)",
 "echo \"$ID $AZ\" > /var/www/html/index.html", "echo ok > /var/www/html/health", "systemctl enable --now httpd", "EOF",
 "UD=$(base64 -w0 web.sh)",
 "AMI=$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 --query Parameter.Value --output text)",
 "cat > lt.json <<EOF", "{", "  \"ImageId\": \"$AMI\",", "  \"InstanceType\": \"t3.small\",", "  \"KeyName\": \"minato-key\",", "  \"SecurityGroupIds\": [\"$WSG\"],", "  \"IamInstanceProfile\": {\"Name\": \"web-role\"},",
 "  \"MetadataOptions\": {\"HttpTokens\": \"required\"},", "  \"UserData\": \"$UD\",", "  \"TagSpecifications\": [{\"ResourceType\": \"instance\", \"Tags\": [{\"Key\": \"Name\", \"Value\": \"web-asg\"}]}]", "}", "EOF",
 "aws ec2 create-launch-template --launch-template-name web-lt --version-description v1 --launch-template-data file://lt.json --query 'LaunchTemplate.LaunchTemplateId' --output text",
 "aws autoscaling create-auto-scaling-group --auto-scaling-group-name web-asg --launch-template LaunchTemplateName=web-lt,Version='$Latest' --min-size 2 --max-size 4 --desired-capacity 2 --vpc-zone-identifier \"$PRIA,$PRIC\" --target-group-arns $TG --health-check-type ELB --health-check-grace-period 60",
 "aws autoscaling put-scaling-policy --auto-scaling-group-name web-asg --policy-name cpu50 --policy-type TargetTrackingScaling --target-tracking-configuration '{\"PredefinedMetricSpecification\":{\"PredefinedMetricType\":\"ASGAverageCPUUtilization\"},\"TargetValue\":50.0}' --query 'Alarms[].AlarmName' --output text",
 "aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names web-asg --query 'AutoScalingGroups[0].Instances[].[InstanceId,AvailabilityZone,LifecycleState,HealthStatus]' --output text",
]
o = h.run("ADMIN", lt)
print(o[-900:])
h.ok("An error occurred" not in o and o.count("InService") == 2 and "ap-northeast-1a" in o and "ap-northeast-1c" in o and "TargetTracking-web-asg-AlarmHigh" in o, "launch template, ASG over 2 AZs, policy", o)
h.js("new Promise(r=>setTimeout(r,1500))")
o = h.run("ADMIN", ["aws elbv2 describe-target-health --target-group-arn $TG --query 'TargetHealthDescriptions[].[Target.Id,TargetHealth.State]' --output text",
                    "for i in 1 2 3 4; do curl -s http://$DNS/; done", "curl -s -o /dev/null -w '%{http_code}\\n' http://$DNS/admin/x", "curl -s http://$DNS/admin/x; echo",
                    "curl -sI http://$DNS/ | head -3"])
print(o)
ids = re.findall(r"(i-[0-9a-f]{17}) ap-northeast-1[ac]", o)
h.ok(o.count("healthy") >= 2 and "unhealthy" not in o, "two healthy targets", o)
h.ok(len(set(ids)) == 2 and "\n403" in o and "forbidden" in o, "round robin over 2 instances, /admin/* -> 403", o)
# the instance logs show the ALB node address and X-Forwarded-For
inst = json.loads(h.js("JSON.stringify(axAsgBy(App.net,'web-asg').insts.map(i=>i.id))"))
lbl = h.js("axInst(App.net,'%s').label" % inst[0])
o = h.run(lbl, ["tail -1 /var/log/httpd/access_log"])
h.ok(re.search(r"^10\.139\.[12]\.\d+ ", o.split("\n")[-1]) is not None, "web log: client is the ALB node in a public subnet", o)
# break one: httpd down -> unhealthy -> ASG replaces it (ELB health check)
h.run(lbl, ["systemctl stop httpd"])
o = h.run("ADMIN", ["aws elbv2 describe-target-health --target-group-arn $TG --query 'TargetHealthDescriptions[].[Target.Id,TargetHealth.State,TargetHealth.Reason]' --output text"])
h.ok("unhealthy\tTarget.FailedHealthChecks" in o or "unhealthy Target.FailedHealthChecks" in o, "stopped httpd -> unhealthy (FailedHealthChecks)", o)
h.js("(function(){ const G=axAsgBy(App.net,'web-asg'); G.insts.forEach(i=>i.t-=120000); axAsgTick(App.net); return 1; })()")
h.js("new Promise(r=>setTimeout(r,1500))")
o = h.run("ADMIN", ["aws autoscaling describe-scaling-activities --auto-scaling-group-name web-asg --max-items 3 --query 'Activities[].[Description,Cause]' --output text",
                    "aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names web-asg --query 'AutoScalingGroups[0].Instances[].InstanceId' --output text"])
print(o)
h.ok("ELB system health check failure" in o and inst[0] not in o.split("\n")[-1] and len(re.findall(r"i-[0-9a-f]{17}", o.split("\n")[-1])) == 2, "ASG replaced the unhealthy instance", o)
# load: stress-ng on both -> target tracking scales out
inst = json.loads(h.js("JSON.stringify(axAsgBy(App.net,'web-asg').insts.map(i=>i.id))"))
for i in inst:
    h.run(h.js("axInst(App.net,'%s').label" % i), ["sudo dnf install -y stress-ng >/dev/null 2>&1; stress-ng --cpu 2 --timeout 600s &"])
cpu = h.js("axCwNow(App.net,'AWS/EC2','CPUUtilization',{AutoScalingGroupName:'web-asg'})")
h.js("(function(){ const N=App.net, G=axAsgBy(N,'web-asg'), t=Date.now(); axAsgTick(N,null,t); axAsgTick(N,null,t+61000); return 1; })()")
o = h.run("ADMIN", ["aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names web-asg --query 'AutoScalingGroups[0].[DesiredCapacity,length(Instances)]' --output text",
                    "aws autoscaling describe-scaling-activities --auto-scaling-group-name web-asg --max-items 2 --query 'Activities[].Cause' --output text"])
print(cpu, o)
h.ok(cpu and cpu > 50 and re.search(r"\n4\s+4", o) and "AlarmHigh" in o, "high CPU -> scale out to 4", [cpu, o])
# console pages
for p in ["ec2:lbs", "ec2:tgs", "ec2:lts", "ec2:asgs"]:
    h.js("(typeof AWC!=='undefined'&&AWC.res['%s']?(awcOpen('%s'),1):0)" % (p, p))
h.done()
