"""お題 149：AWS CloudFormation"""
from harness import H
import json, re, sys, time
h = H()
h.tpl("odai149")
STOP = sys.argv[1] if len(sys.argv) > 1 else "all"
# ① ② network stack
o = h.run("ADMIN", ["cd /root", "aws cloudformation validate-template --template-body file://cfn/network.yaml --query 'Parameters[].[ParameterKey,DefaultValue]' --output text",
 "aws cloudformation validate-template --template-body file://cfn/app.yaml --query '[Capabilities,CapabilitiesReason]' --output text",
 "aws cloudformation create-stack --stack-name minato-network --template-body file://cfn/network.yaml --query StackId --output text",
 "aws cloudformation describe-stacks --stack-name minato-network --query 'Stacks[0].StackStatus' --output text",
 "aws cloudformation wait stack-create-complete --stack-name minato-network; echo rc=$?",
 "aws cloudformation describe-stack-events --stack-name minato-network --query 'StackEvents[0].[LogicalResourceId,ResourceStatus]' --output text",
 "aws cloudformation list-stack-resources --stack-name minato-network --query 'length(StackResourceSummaries)'",
 "aws cloudformation describe-stacks --stack-name minato-network --query 'Stacks[0].Outputs[].[OutputKey,OutputValue,ExportName]' --output text",
 "aws ec2 describe-subnets --filters Name=tag:aws:cloudformation:stack-name,Values=minato-network --query 'Subnets[].CidrBlock' --output text; aws ec2 describe-subnets --filters Name=vpc-id,Values=$(aws cloudformation describe-stacks --stack-name minato-network --query \"Stacks[0].Outputs[?OutputKey=='VpcId'].OutputValue\" --output text) --query 'Subnets[].[CidrBlock,AvailabilityZone,MapPublicIpOnLaunch]' --output text"])
h.ok(re.search(r"VpcCidr\s+10\.149\.0\.0/16", o) and "CAPABILITY_IAM" in o and "\nCREATE_IN_PROGRESS" in o and "rc=0" in o and re.search(r"minato-network\s+CREATE_COMPLETE", o) and re.search(r"^9$", o, re.M) and re.search(r"VpcId\s+vpc-0[0-9a-f]+\s+minato-network-VpcId", o)
     and re.search(r"10\.149\.0\.0/24\s+ap-northeast-1a\s+True", o) and re.search(r"10\.149\.1\.0/24\s+ap-northeast-1c\s+True", o), "network stack: in progress -> complete, 9 resources, exported outputs, subnets from !Cidr/!GetAZs", o)
if STOP == "1": h.done(); sys.exit()
# ③ app stack
o = h.run("ADMIN", ["aws cloudformation create-stack --stack-name minato-app --template-body file://cfn/app.yaml; echo rc=$?",
 "aws cloudformation create-stack --stack-name minato-app --template-body file://cfn/app.yaml --capabilities CAPABILITY_IAM --query StackId --output text",
 "aws cloudformation wait stack-create-complete --stack-name minato-app; echo rc=$?",
 "URL=$(aws cloudformation describe-stacks --stack-name minato-app --query \"Stacks[0].Outputs[?OutputKey=='WebUrl'].OutputValue\" --output text); echo $URL",
 "aws cloudformation list-imports --export-name minato-network-VpcId --output text",
 "aws cloudformation describe-stack-resources --stack-name minato-app --query 'StackResources[].[LogicalResourceId,ResourceType,ResourceStatus]' --output text"])
h.ok("InsufficientCapabilitiesException" in o and "Requires capabilities : [CAPABILITY_IAM]" in o and "rc=0" in o and re.search(r"http://54\.\d+\.\d+\.\d+/", o) and "minato-app" in o and re.search(r"Web\s+AWS::EC2::Instance\s+CREATE_COMPLETE", o), "app stack needs CAPABILITY_IAM, imports the network exports", o)
h.js("(async function(){ for(let i=0;i<120;i++){ if(axInstList(App.net).every(d=>!d.ec2.ud||d.ec2.udDone)) return 1; await new Promise(r=>setTimeout(r,250)); } return 0; })()")
o = h.run("ADMIN", ["curl -s $URL"])
h.ok(re.search(r"<h1>minato-app on ip-10-149-0-\d+</h1>", o), "the web server from the user data answers", o)
if STOP == "3": h.done(); sys.exit()
# ④ change set: instance type and an SSH rule
o = h.run("ADMIN", ["cp cfn/app.yaml cfn/app-v2.yaml",
 "sed -i 's/          CidrIp: 0.0.0.0\\/0/          CidrIp: 0.0.0.0\\/0\\n        - IpProtocol: tcp\\n          FromPort: 22\\n          ToPort: 22\\n          CidrIp: 198.51.100.2\\/32/' cfn/app-v2.yaml", "grep -c 198.51.100.2 cfn/app-v2.yaml",
 "aws cloudformation create-change-set --stack-name minato-app --change-set-name v2 --template-body file://cfn/app-v2.yaml --parameters ParameterKey=InstanceType,ParameterValue=t3.small --capabilities CAPABILITY_IAM --query Id --output text",
 "aws cloudformation wait change-set-create-complete --stack-name minato-app --change-set-name v2; echo rc=$?",
 "aws cloudformation describe-change-set --stack-name minato-app --change-set-name v2 --query 'Changes[].ResourceChange.[Action,LogicalResourceId,Replacement,join(`,`,Scope)]' --output text",
 "aws cloudformation execute-change-set --stack-name minato-app --change-set-name v2",
 "aws cloudformation wait stack-update-complete --stack-name minato-app; echo rc=$?",
 "aws ec2 describe-instances --filters Name=tag:Name,Values=minato-app-web Name=instance-state-name,Values=running --query 'Reservations[].Instances[].[InstanceType]' --output text",
 "SG=$(aws cloudformation describe-stacks --stack-name minato-app --query \"Stacks[0].Outputs[?OutputKey=='WebSgId'].OutputValue\" --output text)",
 "aws ec2 describe-security-groups --group-ids $SG --query 'SecurityGroups[0].IpPermissions[].FromPort' --output text",
 "aws cloudformation describe-stack-events --stack-name minato-app --query 'StackEvents[0].ResourceStatus' --output text",
 "aws cloudformation update-stack --stack-name minato-app --use-previous-template --parameters ParameterKey=InstanceType,UsePreviousValue=true --capabilities CAPABILITY_IAM; echo rc=$?"])
h.ok(re.search(r"^1$", o, re.M) and "changeSet/v2/" in o and re.search(r"Modify\s+Web\s+False\s+Properties", o) and re.search(r"Modify\s+WebSg\s+False\s+Properties", o) and re.findall(r"^rc=\d+", o, re.M)[:2] == ["rc=0", "rc=0"]
     and re.search(r"^t3\.small$", o, re.M) and re.search(r"^(80\s+22|22\s+80)$", o, re.M) and "\nUPDATE_COMPLETE" in o and "No updates are to be performed." in o, "change set: Web and WebSg modified in place; executed; t3.small and port 22; nothing more to update", o)
if STOP == "4": h.done(); sys.exit()
# ⑤ drift
o = h.run("ADMIN", ["aws ec2 authorize-security-group-ingress --group-id $SG --protocol tcp --port 8080 --cidr 0.0.0.0/0 --query Return --output text",
 "DID=$(aws cloudformation detect-stack-drift --stack-name minato-app --query StackDriftDetectionId --output text)",
 "aws cloudformation describe-stack-drift-detection-status --stack-drift-detection-id $DID --query '[DetectionStatus,StackDriftStatus,DriftedStackResourceCount]' --output text",
 "aws cloudformation describe-stack-resource-drifts --stack-name minato-app --stack-resource-drift-status-filters MODIFIED --query 'StackResourceDrifts[].[LogicalResourceId,PropertyDifferences[0].DifferenceType,PropertyDifferences[0].PropertyPath]' --output text",
 "aws ec2 revoke-security-group-ingress --group-id $SG --protocol tcp --port 8080 --cidr 0.0.0.0/0 --query Return --output text",
 "DID=$(aws cloudformation detect-stack-drift --stack-name minato-app --query StackDriftDetectionId --output text)",
 "aws cloudformation describe-stack-drift-detection-status --stack-drift-detection-id $DID --query StackDriftStatus --output text"])
h.ok(re.search(r"DETECTION_COMPLETE\s+DRIFTED\s+1", o) and re.search(r"WebSg\s+ADD\s+/SecurityGroupIngress/\d", o) and re.search(r"^IN_SYNC$", o, re.M), "a manual SG change is DRIFTED, undoing it is IN_SYNC", o)
# ⑥ rollback
o = h.run("ADMIN", ["aws cloudformation create-stack --stack-name minato-bad --template-body file://cfn/network.yaml --parameters ParameterKey=VpcCidr,ParameterValue=10.150.0.0/33 ParameterKey=EnvName,ParameterValue=test; echo rc=$?",
 "aws cloudformation create-stack --stack-name minato-bad --template-body file://cfn/network.yaml --parameters ParameterKey=VpcCidr,ParameterValue=10.150.0.0/33",
 "aws cloudformation wait stack-create-complete --stack-name minato-bad; echo rc=$?",
 "aws cloudformation describe-stack-events --stack-name minato-bad --query \"StackEvents[?ResourceStatus=='CREATE_FAILED'].[LogicalResourceId,ResourceStatusReason]\" --output text",
 "aws cloudformation describe-stacks --stack-name minato-bad --query 'Stacks[0].StackStatus' --output text",
 "aws cloudformation create-stack --stack-name minato-bad --template-body file://cfn/network.yaml; echo rc=$?",
 "aws cloudformation delete-stack --stack-name minato-bad", "aws cloudformation wait stack-delete-complete --stack-name minato-bad; echo rc=$?",
 "aws ec2 describe-vpcs --query 'length(Vpcs)'"])
h.ok("must be one of AllowedValues" in o and re.search(r"Vpc\s+Value \(10\.150\.0\.0/33\) for parameter cidrBlock is invalid", o) and "\nROLLBACK_COMPLETE" in o and "AlreadyExistsException" in o and re.search(r"^1$", o, re.M),
     "a bad CIDR fails and rolls back; the stack must be deleted before creating it again", o)
# ⑦ deletion order, termination protection, exports in use, DeletionPolicy Retain
o = h.run("ADMIN", ["aws cloudformation update-termination-protection --stack-name minato-network --enable-termination-protection --query StackId --output text",
 "aws cloudformation delete-stack --stack-name minato-network; echo rc=$?",
 "aws cloudformation update-termination-protection --stack-name minato-network --no-enable-termination-protection --query StackId --output text",
 "aws cloudformation delete-stack --stack-name minato-network", "aws cloudformation wait stack-delete-complete --stack-name minato-network; echo rc=$?",
 "aws cloudformation describe-stacks --stack-name minato-network --query 'Stacks[0].[StackStatus,StackStatusReason]' --output text",
 "aws cloudformation delete-stack --stack-name minato-app", "aws cloudformation wait stack-delete-complete --stack-name minato-app; echo rc=$?",
 "aws s3 ls | grep -c minato-app-logs", "aws ec2 describe-instances --filters Name=instance-state-name,Values=running --query 'length(Reservations)'",
 "aws cloudformation delete-stack --stack-name minato-network", "aws cloudformation wait stack-delete-complete --stack-name minato-network; echo rc=$?",
 "aws cloudformation list-stacks --stack-status-filter DELETE_COMPLETE --query 'StackSummaries[].StackName' --output text", "aws ec2 describe-vpcs --query 'length(Vpcs)'"])
h.ok("cannot be deleted while TerminationProtection is enabled" in o and re.search(r"DELETE_FAILED\s+Export minato-network-\w+ cannot be deleted as it is in use by minato-app", o) and re.search(r"^1$", o, re.M)
     and re.search(r"^0$", o, re.M) and "minato-network" in o.split("list-stacks")[-1] and "minato-app" in o.split("list-stacks")[-1], "protection, export in use, app then network; the Retain bucket stays", o)
h.done()
