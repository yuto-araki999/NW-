print(h.js("JSON.stringify(axInstList(App.net).map(d=>[d.label,d.ec2.id,d.ec2.tags&&d.ec2.tags.Name]))"))
CODE="curl -s -o /dev/null -w '%{http_code}\\n' "
P('ATTACKER',['for i in 1 2 3 4; do curl -s https://www.minato-shop.jp/; done'])
iid = h.js("(axAsgBy(App.net,'web-asg')||{insts:[{id:''}]}).insts[0].id"); print('asg first', iid)
P('ADMIN',['aws ec2 terminate-instances --instance-ids %s --query "TerminatingInstances[0].CurrentState.Name" --output text' % iid, "aws elbv2 describe-target-health --target-group-arn $TG --query 'TargetHealthDescriptions[].[Target.Id,TargetHealth.State]' --output text"])
P('ATTACKER',['for i in 1 2 3 4; do curl -s https://www.minato-shop.jp/; done', CODE+'https://www.minato-shop.jp/'])
P('ADMIN',['aws acm delete-certificate --certificate-arn $CERT; echo rc=$?'])
