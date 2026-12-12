P('ADMIN',['cd /root','URL=$(aws cloudformation describe-stacks --stack-name minato-app --query "Stacks[0].Outputs[?OutputKey==\'WebUrl\'].OutputValue" --output text); echo $URL','curl -s -m 5 -o /dev/null -w "%{http_code}\\n" $URL; echo rc=$?',
 "aws ec2 describe-instances --filters Name=tag:Name,Values=minato-app-web Name=instance-state-name,Values=running --query 'Reservations[].Instances[].[InstanceId,PublicIpAddress,InstanceType,State.Name]' --output text"])
P('minato-app-web',['systemctl is-active httpd','cat /var/www/html/index.html','ip -4 a | grep inet'])
