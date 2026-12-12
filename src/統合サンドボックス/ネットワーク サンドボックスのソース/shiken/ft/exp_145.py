iid = ns['iid']
B1 = iid('batch1')
P('ADMIN',["EP=$(aws ec2 describe-vpc-endpoints --filters Name=service-name,Values=com.amazonaws.ap-northeast-1.ssm --query 'VpcEndpoints[0].VpcEndpointId' --output text)","echo $EP","aws ec2 delete-vpc-endpoints --vpc-endpoint-ids $EP","aws ec2 describe-vpc-endpoints --query 'VpcEndpoints[].[ServiceName,State]' --output text","aws ssm describe-instance-information --filters Key=InstanceIds,Values=%s --query 'InstanceInformationList[0].PingStatus' --output text" % B1])
P('batch1',['getent hosts ssm.ap-northeast-1.amazonaws.com; echo rc=$?','curl -s -m 3 -o /dev/null https://ssm.ap-northeast-1.amazonaws.com/; echo rc=$?','tail -2 /var/log/amazon/ssm/amazon-ssm-agent.log'])
