"""お題 139：AWS CLI（ADMIN）で VPC・サブネット・IGW・NAT×2・S3 エンドポイント・SG・NACL・キーペア・ロール・EC2 を作り、確認する。"""
from harness import H
import json, re
h = H()
h.tpl("odai139")
h.ok(h.js("!!__T.dev('ADMIN')&&!axVpcs(App.net).length"), "template: ADMIN and no VPC")
o = h.run("ADMIN", ["aws --version", "aws sts get-caller-identity --output text"])
h.ok("aws-cli/2" in o and "user/minato-admin" in o, "ADMIN: AWS CLI with minato-admin", o)

def tag(t, n):
    return "--tag-specifications 'ResourceType=%s,Tags=[{Key=Name,Value=%s}]'" % (t, n)

net = [
 "VPC=$(aws ec2 create-vpc --cidr-block 10.139.0.0/16 %s --query Vpc.VpcId --output text)" % tag("vpc", "minato-vpc"),
 "aws ec2 modify-vpc-attribute --vpc-id $VPC --enable-dns-hostnames '{\"Value\":true}'",
 "PUBA=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.139.1.0/24 --availability-zone ap-northeast-1a %s --query Subnet.SubnetId --output text)" % tag("subnet", "public-a"),
 "PUBC=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.139.2.0/24 --availability-zone ap-northeast-1c %s --query Subnet.SubnetId --output text)" % tag("subnet", "public-c"),
 "PRIA=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.139.11.0/24 --availability-zone ap-northeast-1a %s --query Subnet.SubnetId --output text)" % tag("subnet", "private-a"),
 "PRIC=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.139.12.0/24 --availability-zone ap-northeast-1c %s --query Subnet.SubnetId --output text)" % tag("subnet", "private-c"),
 "IGW=$(aws ec2 create-internet-gateway %s --query InternetGateway.InternetGatewayId --output text)" % tag("internet-gateway", "minato-igw"),
 "aws ec2 attach-internet-gateway --internet-gateway-id $IGW --vpc-id $VPC",
 "PUBRT=$(aws ec2 create-route-table --vpc-id $VPC %s --query RouteTable.RouteTableId --output text)" % tag("route-table", "public-rt"),
 "aws ec2 create-route --route-table-id $PUBRT --destination-cidr-block 0.0.0.0/0 --gateway-id $IGW",
 "aws ec2 associate-route-table --route-table-id $PUBRT --subnet-id $PUBA",
 "aws ec2 associate-route-table --route-table-id $PUBRT --subnet-id $PUBC",
 "EIPA=$(aws ec2 allocate-address --domain vpc %s --query AllocationId --output text)" % tag("elastic-ip", "nat-a-eip"),
 "EIPC=$(aws ec2 allocate-address --domain vpc %s --query AllocationId --output text)" % tag("elastic-ip", "nat-c-eip"),
 "NATA=$(aws ec2 create-nat-gateway --subnet-id $PUBA --allocation-id $EIPA %s --query NatGateway.NatGatewayId --output text)" % tag("natgateway", "nat-a"),
 "NATC=$(aws ec2 create-nat-gateway --subnet-id $PUBC --allocation-id $EIPC %s --query NatGateway.NatGatewayId --output text)" % tag("natgateway", "nat-c"),
 "aws ec2 wait nat-gateway-available --nat-gateway-ids $NATA $NATC",
 "RTA=$(aws ec2 create-route-table --vpc-id $VPC %s --query RouteTable.RouteTableId --output text)" % tag("route-table", "private-rt-a"),
 "RTC=$(aws ec2 create-route-table --vpc-id $VPC %s --query RouteTable.RouteTableId --output text)" % tag("route-table", "private-rt-c"),
 "aws ec2 create-route --route-table-id $RTA --destination-cidr-block 0.0.0.0/0 --nat-gateway-id $NATA",
 "aws ec2 create-route --route-table-id $RTC --destination-cidr-block 0.0.0.0/0 --nat-gateway-id $NATC",
 "aws ec2 associate-route-table --route-table-id $RTA --subnet-id $PRIA",
 "aws ec2 associate-route-table --route-table-id $RTC --subnet-id $PRIC",
 "aws ec2 create-vpc-endpoint --vpc-id $VPC --service-name com.amazonaws.ap-northeast-1.s3 --route-table-ids $RTA $RTC %s --query VpcEndpoint.VpcEndpointId --output text" % tag("vpc-endpoint", "s3-gw"),
]
o = h.run("ADMIN", net)
h.ok("An error occurred" not in o and "usage:" not in o, "network built with the CLI", o)
sec = [
 "BSG=$(aws ec2 create-security-group --group-name bastion-sg --description bastion --vpc-id $VPC --query GroupId --output text)",
 "aws ec2 authorize-security-group-ingress --group-id $BSG --protocol tcp --port 22 --cidr 198.51.100.2/32",
 "aws ec2 authorize-security-group-ingress --group-id $BSG --protocol tcp --port 22 --cidr 3.112.23.0/29",
 "WSG=$(aws ec2 create-security-group --group-name web-sg --description web --vpc-id $VPC --query GroupId --output text)",
 "aws ec2 authorize-security-group-ingress --group-id $WSG --protocol tcp --port 80 --cidr 10.139.0.0/16",
 "aws ec2 authorize-security-group-ingress --group-id $WSG --protocol tcp --port 22 --source-group $BSG",
 "ACL=$(aws ec2 create-network-acl --vpc-id $VPC %s --query NetworkAcl.NetworkAclId --output text)" % tag("network-acl", "private-acl"),
 "aws ec2 create-network-acl-entry --network-acl-id $ACL --ingress --rule-number 100 --protocol -1 --cidr-block 10.139.0.0/16 --rule-action allow",
 "aws ec2 create-network-acl-entry --network-acl-id $ACL --ingress --rule-number 110 --protocol tcp --port-range From=1024,To=65535 --cidr-block 0.0.0.0/0 --rule-action allow",
 "aws ec2 create-network-acl-entry --network-acl-id $ACL --egress --rule-number 100 --protocol -1 --cidr-block 0.0.0.0/0 --rule-action allow",
 "AIDA=$(aws ec2 describe-network-acls --filters Name=association.subnet-id,Values=$PRIA --query \"NetworkAcls[0].Associations[?SubnetId=='$PRIA'].NetworkAclAssociationId\" --output text)",
 "aws ec2 replace-network-acl-association --association-id $AIDA --network-acl-id $ACL",
 "AIDC=$(aws ec2 describe-network-acls --filters Name=association.subnet-id,Values=$PRIC --query \"NetworkAcls[0].Associations[?SubnetId=='$PRIC'].NetworkAclAssociationId\" --output text)",
 "aws ec2 replace-network-acl-association --association-id $AIDC --network-acl-id $ACL",
 "aws ec2 create-key-pair --key-name minato-key --query KeyMaterial --output text > minato-key.pem",
 "chmod 400 minato-key.pem",
]
o = h.run("ADMIN", sec)
h.ok("An error occurred" not in o and "usage:" not in o, "SG, NACL and key pair", o)
iam = [
 "cat > ec2-trust.json <<'EOF'", "{", "  \"Version\": \"2012-10-17\",", "  \"Statement\": [", "    {", "      \"Effect\": \"Allow\",", "      \"Principal\": { \"Service\": \"ec2.amazonaws.com\" },", "      \"Action\": \"sts:AssumeRole\"", "    }", "  ]", "}", "EOF",
 "aws iam create-role --role-name web-role --assume-role-policy-document file://ec2-trust.json --query Role.Arn --output text",
 "aws iam attach-role-policy --role-name web-role --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore",
 "aws iam attach-role-policy --role-name web-role --policy-arn arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess",
 "aws iam create-instance-profile --instance-profile-name web-role --query InstanceProfile.Arn --output text",
 "aws iam add-role-to-instance-profile --instance-profile-name web-role --role-name web-role",
 "cat > web.sh <<'EOF'", "#!/bin/bash", "dnf install -y httpd",
 "TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token -H \"X-aws-ec2-metadata-token-ttl-seconds: 300\")",
 "AZ=$(curl -s -H \"X-aws-ec2-metadata-token: $TOKEN\" http://169.254.169.254/latest/meta-data/placement/availability-zone)",
 "echo \"$(hostname -s) $AZ\" > /var/www/html/index.html", "systemctl enable --now httpd", "EOF",
 "AMI=$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 --query Parameter.Value --output text)",
 "echo $AMI",
]
o = h.run("ADMIN", iam)
h.ok("arn:aws:iam::123456789012:role/web-role" in o and "ami-0a6fd4c92fc6ed7d5" in o, "IAM role, instance profile, user data, AMI from SSM", o)
ec2 = [
 "BASTION=$(aws ec2 run-instances --image-id $AMI --instance-type t3.micro --key-name minato-key --subnet-id $PUBA --security-group-ids $BSG --metadata-options HttpTokens=required %s --query 'Instances[0].InstanceId' --output text)" % tag("instance", "bastion"),
 "BEIP=$(aws ec2 allocate-address --domain vpc %s --query AllocationId --output text)" % tag("elastic-ip", "bastion-eip"),
 "aws ec2 wait instance-running --instance-ids $BASTION",
 "aws ec2 associate-address --instance-id $BASTION --allocation-id $BEIP --output text",
 "aws ec2 run-instances --image-id $AMI --instance-type t3.small --key-name minato-key --subnet-id $PRIA --security-group-ids $WSG --iam-instance-profile Name=web-role --metadata-options HttpTokens=required --user-data file://web.sh %s --query 'Instances[0].InstanceId' --output text" % tag("instance", "web1"),
 "aws ec2 run-instances --image-id $AMI --instance-type t3.small --key-name minato-key --subnet-id $PRIC --security-group-ids $WSG --iam-instance-profile Name=web-role --metadata-options HttpTokens=required --user-data file://web.sh %s --query 'Instances[0].InstanceId' --output text" % tag("instance", "web2"),
 "aws ec2 describe-instances --filters Name=instance-state-name,Values=running --query 'Reservations[].Instances[].[Tags[?Key==`Name`]|[0].Value,Placement.AvailabilityZone,PrivateIpAddress,PublicIpAddress]' --output text",
]
o = h.run("ADMIN", ec2)
print(o[-800:])
h.ok("An error occurred" not in o, "instances launched", o)
I = json.loads(h.js("JSON.stringify(axInstList(App.net).map(d=>({n:d.ec2.tags.Name,ip:axInstNet(App.net,d).ip,pub:axInstNet(App.net,d).pub,az:axInstNet(App.net,d).az})))"))
by = {x["n"]: x for x in I}
h.ok(by["bastion"]["pub"] and by["bastion"]["pub"].startswith("52.68.") and not by["web1"]["pub"] and by["web1"]["az"] == "ap-northeast-1a" and by["web2"]["az"] == "ap-northeast-1c", "addresses and AZs", I)
eip = by["bastion"]["pub"]
o = h.run("ADMIN", ["ls -l minato-key.pem", "ssh -i minato-key.pem ec2-user@" + eip], ["yes"])
o += h.run("ADMIN", ["hostname", "curl -s http://%s/" % by["web1"]["ip"], "curl -s http://%s/" % by["web2"]["ip"], "exit"])
h.ok("-r--------" in o and "ip-10-139-1-" in o and "ap-northeast-1a" in o and "ap-northeast-1c" in o, "ADMIN -> bastion (EIP) -> web1/web2 HTTP", o)
o = h.run("ADMIN", ["scp -i minato-key.pem minato-key.pem ec2-user@%s:~/" % eip, "ssh -i minato-key.pem ec2-user@" + eip])
o += h.run("ADMIN", ["chmod 400 minato-key.pem", "ssh -i minato-key.pem ec2-user@" + by["web1"]["ip"]], ["yes"])
o += h.run("ADMIN", ["hostname", "sudo dnf -y install nano", "aws sts get-caller-identity --query Arn --output text", "aws ec2 describe-vpcs --query Vpcs[0].CidrBlock --output text; echo rc=$?",
                     "TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token -H 'X-aws-ec2-metadata-token-ttl-seconds: 60')", "curl -s -o /dev/null -w '%{http_code}\\n' http://169.254.169.254/latest/meta-data/", "curl -s -H \"X-aws-ec2-metadata-token: $TOKEN\" http://169.254.169.254/latest/meta-data/iam/security-credentials/; echo",
                     "curl -s -m 5 -o /dev/null -w '%{http_code}\\n' https://s3.ap-northeast-1.amazonaws.com/", "exit", "exit"])
print(o[-1500:])
h.ok("scp" not in o.split("\n")[0] or "100%" in o, "scp -i the key to bastion", o[:400])
h.ok("ip-10-139-11-" in o and "Complete!" in o and "assumed-role/web-role/" in o and "UnauthorizedOperation" in o and "\n401" in o and "web-role" in o and "\n200" in o, "web1: dnf via NAT, role, S3 via the endpoint, IMDSv2 only", o)
# what got built
r = json.loads(h.js("""(function(){ const N=App.net, v=axVpcs(N)[0], A=v.aws; return JSON.stringify({dns:A.dns, rts:A.rts.map(r=>(r.name||'main')+':'+r.routes.map(x=>x.dst+'>'+x.tgt).join(',')+':'+A.subnets.filter(s=>s.rt===r.id).map(s=>s.name).join('/')), acl:A.subnets.map(s=>s.name+'='+axNaclOf(A,s).name), nat:axGws(N,'nat').map(d=>d.aws.name+'@'+d.aws.subnet)}); })()"""))
print(r)
h.ok(r["dns"]["hostnames"] and sum(1 for x in r["rts"] if "0.0.0.0/0>nat-" in x and "pl-61a54008>vpce-" in x) == 2 and "private-a=private-acl" in r["acl"] and "private-c=private-acl" in r["acl"] and "public-a=" in " ".join(r["acl"]), "routes, endpoint, NACL associations", r)
# console view of the same account
h.js("(awcOpen('vpc:rtbs'),1)")
t = h.js("document.getElementById('awsWin').innerText")
h.ok("private-rt-a" in t and "public-rt" in t and "minato-admin" in t, "console lists the CLI-made route tables (signed in as minato-admin)", t[:300])
h.done()
