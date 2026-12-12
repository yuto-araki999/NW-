"""故障試験：お題 139〜149（AWS。完成形は t1xx.py を確認の番号まで流して作る）"""
import sys, re, json; sys.path.insert(0, '.')
from ftlib import *
SN = {139: 12, 140: 6, 141: 12, 142: 10, 144: 30, 145: 21, 146: 26, 147: 16, 148: 16, 149: 5}
nos = [int(x) for x in sys.argv[1:]] or sorted(SN)
for no in nos:
    h, ns = run_until('t%d.py' % no, SN[no]); t = T(h, no); R = h.run
    if no == 139:
        o = R('ADMIN', ['NATA=$(aws ec2 describe-nat-gateways --filter Name=tag:Name,Values=nat-a --query NatGateways[0].NatGatewayId --output text)',
                        'aws ec2 delete-nat-gateway --nat-gateway-id $NATA --query NatGatewayId --output text', 'aws ec2 wait nat-gateway-deleted --nat-gateway-ids $NATA; echo rc=$?',
                        'aws ec2 describe-route-tables --filters Name=tag:Name,Values=private-rt-a --query "RouteTables[0].Routes[?DestinationCidrBlock==\'0.0.0.0/0\'].State" --output text'])
        o += R('web1', ['aws sts get-caller-identity --query Arn --output text; echo rc=$?', 'curl -s -m 5 -o /dev/null -w "%{http_code}\\n" https://s3.ap-northeast-1.amazonaws.com/'])
        o += R('web2', ['aws sts get-caller-identity --query Arn --output text; echo rc=$?'])
        o2 = R('ADMIN', ['PUBA=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=public-a --query Subnets[0].SubnetId --output text)',
                         'EIPA=$(aws ec2 describe-addresses --filters Name=tag:Name,Values=nat-a-eip --query Addresses[0].AllocationId --output text)',
                         'NATA=$(aws ec2 create-nat-gateway --subnet-id $PUBA --allocation-id $EIPA --tag-specifications "ResourceType=natgateway,Tags=[{Key=Name,Value=nat-a}]" --query NatGateway.NatGatewayId --output text)',
                         'aws ec2 wait nat-gateway-available --nat-gateway-ids $NATA; echo rc=$?',
                         'RTA=$(aws ec2 describe-route-tables --filters Name=tag:Name,Values=private-rt-a --query RouteTables[0].RouteTableId --output text)',
                         'aws ec2 replace-route --route-table-id $RTA --destination-cidr-block 0.0.0.0/0 --nat-gateway-id $NATA; echo rc=$?'])
        o2 += R('web1', ['aws sts get-caller-identity --query Arn --output text; echo rc=$?'])
        t.add('NAT ゲートウェイ（1a）の障害', 'ADMIN で nat-a を delete-nat-gateway → private-rt-a の 0.0.0.0/0 の State → web1・web2 で aws sts get-caller-identity、web1 で curl https://s3.ap-northeast-1.amazonaws.com/ → 同じ EIP（nat-a-eip）で public-a に NAT を作り直し、replace-route',
              'private-rt-a の 0.0.0.0/0 が blackhole になり、web1 は Could not connect to the endpoint URL（rc=255。STS などインターネット側の API に出られない）。S3 はゲートウェイ エンドポイント経由なので 200 のまま、web2 は nat-c を使うので影響なし（NAT を AZ ごとに置いた効果）。作り直して replace-route すると web1 も assumed-role/web-role/… に戻る',
              'blackhole' in o and 'Could not connect to the endpoint URL' in o and 'rc=255' in o and '\n200' in o and 'assumed-role/web-role/' in o.split('ip-10-139-12-10')[-1] and o2.count('rc=0') >= 3 and 'assumed-role/web-role/' in o2, o + o2)
        o = R('ADMIN', ['BID=$(aws ec2 describe-instances --filters Name=tag:Name,Values=bastion --query Reservations[0].Instances[0].InstanceId --output text)',
                        "aws ec2 describe-instances --instance-ids $BID --query 'Reservations[0].Instances[0].PublicIpAddress' --output text",
                        'aws ec2 stop-instances --instance-ids $BID --output text >/dev/null', 'aws ec2 wait instance-stopped --instance-ids $BID; echo rc=$?',
                        'aws ec2 start-instances --instance-ids $BID --output text >/dev/null', 'aws ec2 wait instance-running --instance-ids $BID; echo rc=$?',
                        "aws ec2 describe-instances --instance-ids $BID --query 'Reservations[0].Instances[0].[State.Name,PublicIpAddress]' --output text"])
        ips = re.findall(r'52\.68\.\d+\.\d+', o)
        o += R('ADMIN', ['ssh -i minato-key.pem ec2-user@%s hostname' % (ips[0] if ips else 'x')])
        t.add('踏み台の停止と起動', 'ADMIN で bastion を stop-instances → wait instance-stopped → start-instances → wait instance-running → パブリック IP を確かめて ssh',
              '起動し直してもパブリック IP は同じ（Elastic IP を関連付けてあるので変わらない）で、ssh でそのまま入れる',
              len(ips) >= 2 and len(set(ips)) == 1 and 'running' in o and 'ip-10-139-1-11' in o.split('ssh -i')[-1], o)
        R('web1', ['reboot'])
        o = R('web1', ['systemctl is-active httpd'], fresh=True) + R('bastion', ['curl -s http://10.139.11.10/'])
        t.add('Web サーバーの再起動', 'web1 で reboot → 起動したら systemctl is-active httpd → bastion から curl http://10.139.11.10/',
              'httpd は自動で起動し（ユーザーデータで enable 済み）、ip-10-139-11-10 ap-northeast-1a を返す', '\nactive' in o and 'ip-10-139-11-10 ap-northeast-1a' in o, o)
    if no == 140:
        inst = json.loads(h.js("JSON.stringify(axAsgBy(App.net,'web-asg').insts.map(i=>i.id))"))
        o = R('ADMIN', ['aws ec2 terminate-instances --instance-ids %s --query "TerminatingInstances[0].CurrentState.Name" --output text' % inst[0], 'for i in 1 2 3 4; do curl -s -m 3 http://$DNS/; done',
                        "aws elbv2 describe-target-health --target-group-arn $TG --query 'TargetHealthDescriptions[].[Target.Id,TargetHealth.State,TargetHealth.Reason]' --output text"])
        h.js("(function(){ const G=axAsgBy(App.net,'web-asg'); G.insts.forEach(i=>i.t-=120000); axAsgTick(App.net); return 1; })()")
        h.js("new Promise(r=>setTimeout(r,1500))")
        o2 = R('ADMIN', ["aws autoscaling describe-scaling-activities --auto-scaling-group-name web-asg --max-items 2 --query 'Activities[].Description' --output text",
                         "aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names web-asg --query 'AutoScalingGroups[0].Instances[].[InstanceId,AvailabilityZone,LifecycleState]' --output text",
                         'for i in 1 2 3 4; do curl -s -m 3 http://$DNS/; done'])
        served = re.findall(r'^(i-[0-9a-f]{17}) ap-northeast-1[ac]$', o, re.M)
        t.add('インスタンス 1 台の終了', 'ADMIN で ASG のインスタンスを 1 台 terminate-instances → すぐ curl http://（ALB の DNS 名）/ を 4 回と describe-target-health → 数分後に describe-scaling-activities と describe-auto-scaling-groups → もう一度 curl',
              '止めた直後から残りの 1 台だけが応答し、エラーにならない（ターゲットは unhealthy・Target.NotRegistered）。ASG が「Terminating EC2 instance」と「Launching a new EC2 instance」で入れ替え、InService が 2 台に戻ると 1a と 1c が交互に応答する',
              len(served) == 4 and len(set(served)) == 1 and inst[0] not in served and 'Target.NotRegistered' in o and 'Launching a new EC2 instance' in o2 and o2.count('InService') == 2 and 'ap-northeast-1a' in o2 and 'ap-northeast-1c' in o2, o + o2)
    if no == 141:
        ep = ns['ep']
        pri = h.js("(function(){ const I=axRdsBy(App.net,'minato-db'); return App.net.dev(I.nodes.pri).label; })()")
        o0 = R('ADMIN', ["aws rds describe-db-instances --db-instance-identifier minato-db --query 'DBInstances[0].[AvailabilityZone,SecondaryAvailabilityZone]' --output text"])
        power(h, pri, False); h.js("(axRdsTick(App.net),1)")
        o = R('web1', ['getent hosts ' + ep, "mysql -h %s -u admin -p'Minato#DB2026' appdb -e 'SELECT item FROM orders'" % ep])
        o += R('ADMIN', ["aws rds describe-db-instances --db-instance-identifier minato-db --query 'DBInstances[0].[AvailabilityZone,SecondaryAvailabilityZone,DBInstanceStatus]' --output text",
                         "aws rds describe-events --source-identifier minato-db --source-type db-instance --query 'Events[-3:].Message' --output text"])
        power(h, pri, True); h.js("(axRdsTick(App.net),1)")
        o += R('ADMIN', ["aws rds describe-db-instances --db-instance-identifier minato-db --query 'DBInstances[0].[AvailabilityZone,SecondaryAvailabilityZone]' --output text"])
        t.add('プライマリのノードの電源断（AZ 障害）', 'describe-db-instances でプライマリの AZ を確かめ、その AZ のノード（キャンバスの %s）の電源を切る → web1 で getent hosts（エンドポイント）と SELECT → describe-db-instances・describe-events → 電源を戻す' % pri,
              'エンドポイントの名前はそのままで IP がもう一方の AZ（10.139.22.x）に変わり、SELECT が返る（apple・banana）。AvailabilityZone が 1c・SecondaryAvailabilityZone が 1a になり、イベントに Multi-AZ instance failover started. (the primary host is unreachable) と failover completed。電源を戻しても自動では戻らない（1c がプライマリのまま）',
              'ap-northeast-1a\tap-northeast-1c' in o0 and re.search(r'10\.139\.22\.\d+\s+' + re.escape(ep), o) and 'banana' in o and 'ap-northeast-1c\tap-northeast-1a\tavailable' in o and 'the primary host is unreachable' in o and o.rstrip().endswith('ap-northeast-1c\tap-northeast-1a'), o0 + o)
        o = R('web1', ["mysql -h %s -u admin -p'Minato#DB2026' appdb -e 'DELETE FROM orders; SELECT count(*) FROM orders'" % ep])
        o += R('ADMIN', ['SG=$(aws rds describe-db-instances --db-instance-identifier minato-db --query "DBInstances[0].VpcSecurityGroups[0].VpcSecurityGroupId" --output text)',
                         'aws rds restore-db-instance-from-db-snapshot --db-instance-identifier minato-db-restore --db-snapshot-identifier minato-db-snap1 --db-subnet-group-name minato-db-subnets --vpc-security-group-ids $SG --query DBInstance.DBInstanceStatus --output text',
                         'aws rds wait db-instance-available --db-instance-identifier minato-db-restore; echo rc=$?',
                         'aws rds describe-db-instances --db-instance-identifier minato-db-restore --query "DBInstances[0].Endpoint.Address" --output text'])
        rep = re.findall(r'(minato-db-restore\.c\w+\.ap-northeast-1\.rds\.amazonaws\.com)', o)
        o += R('web1', ["mysql -h %s -u admin -p'Minato#DB2026' appdb -e 'SELECT item FROM orders'" % (rep[-1] if rep else 'x')])
        t.add('データの誤削除（スナップショットから復元）', 'web1 で DELETE FROM orders → ADMIN で restore-db-instance-from-db-snapshot（minato-db-snap1 から minato-db-restore、サブネットグループ minato-db-subnets・同じ SG）→ wait db-instance-available → web1 から新しいエンドポイントで SELECT',
              '復元は別の新しい DB インスタンス（別のエンドポイント）として作られ、スナップショットを取った時点の行（apple）が戻る。アプリは接続先を新しいエンドポイントに変える（DNS の CNAME を向け直すなど）必要がある',
              re.search(r'\|\s+0 \|', o) and 'creating' in o and 'rc=0' in o and rep and 'apple' in o.split(rep[-1])[-1], o)
    if no == 142:
        o = R('ADMIN', ['aws s3 rm s3://$B/share/report.txt', 'aws s3 ls s3://$B/share/ | grep -c report.txt',
                        "aws s3api list-object-versions --bucket $B --prefix share/report.txt --query '[length(Versions),DeleteMarkers[0].IsLatest]' --output text",
                        "MID=$(aws s3api list-object-versions --bucket $B --prefix share/report.txt --query 'DeleteMarkers[0].VersionId' --output text)",
                        'aws s3api delete-object --bucket $B --key share/report.txt --version-id $MID --output text', 'aws s3 cp s3://$B/share/report.txt -'])
        t.add('オブジェクトの誤削除（バージョニングで戻す）', 'ADMIN で aws s3 rm s3://（バケット）/share/report.txt → s3 ls と list-object-versions → 削除マーカーの VersionId を指定して delete-object → s3 cp で読む',
              's3 ls には出なくなるが、list-object-versions に元の版（Versions 1）と削除マーカー（IsLatest True）が残る。削除マーカーを消すと元に戻り、2026 Q3 report が読める（バージョニングでは削除も「版」の 1 つ）',
              'delete: s3://' in o and re.search(r'^0$', o, re.M) and re.search(r'^1\s+True$', o, re.M) and '2026 Q3 report' in o, o)
    if no == 144:
        tk = ns['tick']
        n0 = h.js("axSns(App.net).mail.length")
        o = R('ADMIN', ["aws cloudwatch set-alarm-state --alarm-name web1-cpu-high --state-value OK --state-reason reset", "aws ec2 stop-instances --instance-ids $W1 --query 'StoppingInstances[0].CurrentState.Name' --output text", "aws ec2 wait instance-stopped --instance-ids $W1; echo rc=$?"])
        n1 = h.js("axSns(App.net).mail.length")
        tk(3)
        o += R('ADMIN', ["aws cloudwatch describe-alarms --alarm-names web1-cpu-high --query 'MetricAlarms[0].[StateValue,StateReason]' --output text"])
        n2 = h.js("axSns(App.net).mail.length")
        o += R('ADMIN', ["aws ec2 start-instances --instance-ids $W1 --query 'StartingInstances[0].CurrentState.Name' --output text", "aws ec2 wait instance-running --instance-ids $W1; echo rc=$?"])
        tk(3)
        o += R('ADMIN', ["aws cloudwatch describe-alarms --alarm-names web1-cpu-high --query 'MetricAlarms[0].StateValue' --output text"])
        t.add('監視対象のインスタンスの停止', 'ADMIN で web1 を stop-instances → 3 分ほど待って describe-alarms（web1-cpu-high）と受信トレイ → start-instances → また数分待つ',
              '止めている間はデータが来ないので INSUFFICIENT_DATA（Insufficient Data: 2 datapoints were unknown.）になり、メールは来ない（アラームのアクションは ALARM と OK だけ）。止まったこと自体を知らせたいなら、--insufficient-data-actions を付けるか、StatusCheckFailed のアラームを別に作る。起動すると OK に戻る',
              'INSUFFICIENT_DATA' in o and '2 datapoints were unknown' in o and n2 == n1 and o.rstrip().endswith('OK'), o + '\nmail %s %s %s' % (n0, n1, n2))
        o = R('web1', ['systemctl stop amazon-cloudwatch-agent', 'curl -s -o /dev/null http://localhost/agent-stopped-test'])
        tk(2)
        o += R('ADMIN', ["aws logs filter-log-events --log-group-name /minato/web/httpd/access --filter-pattern agent-stopped-test --query 'length(events)'"])
        o += R('web1', ['systemctl start amazon-cloudwatch-agent'])
        tk(2)
        o += R('ADMIN', ["aws logs filter-log-events --log-group-name /minato/web/httpd/access --filter-pattern agent-stopped-test --query 'length(events)'"])
        nums = re.findall(r"length\(events\)'\s*\n(\d+)", o)
        t.add('CloudWatch エージェントの停止', 'web1 で systemctl stop amazon-cloudwatch-agent → curl http://localhost/agent-stopped-test → ADMIN で filter-log-events（agent-stopped-test）→ エージェントを start → もう一度 filter-log-events',
              '止めている間のアクセスは CloudWatch Logs に届かない（0 件。メトリクスの mem_used_percent も止まる）。起動するとファイルの続きから送るので、止めていた間の行も届く（1 件）',
              nums[-2:] == ['0', '1'], o)
    if no == 145:
        iid = ns['iid']; W1 = iid('web1'); B1 = iid('batch1')
        o = R('web1', ['systemctl stop amazon-ssm-agent']) + R('ADMIN', ["aws ssm describe-instance-information --filters Key=InstanceIds,Values=%s --query 'InstanceInformationList[0].PingStatus' --output text" % W1, "aws ssm start-session --target %s" % W1])
        o2 = R('web1', ['systemctl start amazon-ssm-agent']) + R('ADMIN', ["aws ssm describe-instance-information --filters Key=InstanceIds,Values=%s --query 'InstanceInformationList[0].PingStatus' --output text" % W1])
        t.add('SSM エージェントの停止', 'web1 で systemctl stop amazon-ssm-agent → ADMIN で describe-instance-information（PingStatus）と start-session --target（web1）→ エージェントを start',
              '止めると ConnectionLost になり、start-session は TargetNotConnected（Run Command も届かない）。start すると Online に戻る',
              'ConnectionLost' in o and 'TargetNotConnected' in o and o2.rstrip().endswith('Online'), o + o2)
        o = R('ADMIN', ["EP=$(aws ec2 describe-vpc-endpoints --filters Name=service-name,Values=com.amazonaws.ap-northeast-1.ssm --query 'VpcEndpoints[0].VpcEndpointId' --output text)", 'aws ec2 delete-vpc-endpoints --vpc-endpoint-ids $EP --output text',
                        "aws ssm describe-instance-information --filters Key=InstanceIds,Values=%s --query 'InstanceInformationList[0].PingStatus' --output text" % B1])
        o += R('batch1', ['getent hosts ssm.ap-northeast-1.amazonaws.com', 'curl -s -m 3 -o /dev/null https://ssm.ap-northeast-1.amazonaws.com/; echo rc=$?', 'tail -1 /var/log/amazon/ssm/amazon-ssm-agent.log'])
        o2 = R('ADMIN', ['aws ec2 create-vpc-endpoint --vpc-id $VPC --vpc-endpoint-type Interface --service-name com.amazonaws.ap-northeast-1.ssm --subnet-ids $ISO --security-group-ids $ESG --private-dns-enabled --query VpcEndpoint.State --output text',
                         "aws ssm describe-instance-information --filters Key=InstanceIds,Values=%s --query 'InstanceInformationList[0].PingStatus' --output text" % B1])
        t.add('インターフェイス エンドポイント（ssm）の削除', 'ADMIN で ssm のエンドポイントを delete-vpc-endpoints → batch1 の PingStatus → batch1 で getent hosts ssm.ap-northeast-1.amazonaws.com と curl、エージェントのログ → エンドポイントを作り直す',
              'batch1 が ConnectionLost になる。名前がパブリックの IP（54.239.x.x）に戻り、NAT のないサブネットからは届かない（curl の rc=28、ログに dial tcp …:443: i/o timeout）。作り直すと Online に戻る（ssmmessages・ec2messages も 1 つでも欠けると使えない）',
              'ConnectionLost' in o and re.search(r'54\.239\.\d+\.\d+\s+ssm\.', o) and 'rc=28' in o and 'i/o timeout' in o and o2.rstrip().endswith('Online'), o + o2)
    if no == 146:
        Q = ["aws directconnect describe-virtual-interfaces --query 'virtualInterfaces[0].bgpPeers[0].bgpStatus' --output text",
             "aws ec2 search-transit-gateway-routes --transit-gateway-route-table-id $RTP --filters Name=route-search.exact-match,Values=192.168.1.0/24 --query 'Routes[0].TransitGatewayAttachments[].ResourceType' --output text",
             "aws ec2 describe-vpn-connections --vpn-connection-ids $VPN --query 'VpnConnections[0].VgwTelemetry[].Status' --output text",
             "curl -s -m 5 http://10.139.11.10/; echo rc=$?"]
        o = R('R1', ['', 'enable', 'configure terminal', 'interface GigabitEthernet0/2', 'shutdown', 'end', 'show ip route 10.139.0.0']) + R('ADMIN', Q)
        t.add('Direct Connect の回線断', 'R1 で interface GigabitEthernet0/2（DX の回線）→ shutdown → R1 の show ip route 10.139.0.0、ADMIN で VIF の bgpStatus・TGW の 192.168.1.0/24 の行き先・curl http://10.139.11.10/',
              'R1 の行き先が VPN のトンネル（169.254.10.1 か .11.1）に、VIF の BGP が down、TGW の 192.168.1.0/24 が vpn に変わり、curl は通り続ける（DX が切れても VPN がバックアップ）',
              'down' in o and re.search(r'^vpn$', o, re.M) and 'ip-10-139-11-10' in o and re.search(r'\* 169\.254\.1[01]\.1', o), o)
        o = R('R1', ['configure terminal', 'interface Tunnel1', 'shutdown', 'end']) + R('ADMIN', Q)
        t.add('DX が切れたまま VPN のトンネル 1 本が停止', 'DX を切ったまま R1 で interface Tunnel1 → shutdown → ADMIN で describe-vpn-connections の VgwTelemetry と curl',
              'トンネルの状態が DOWN と UP になり、もう 1 本（Tunnel2）で curl が通り続ける（VPN は 2 本のトンネルで冗長）',
              'DOWN\tUP' in o and 'ip-10-139-11-10' in o, o)
        o = R('R1', ['configure terminal', 'interface Tunnel2', 'shutdown', 'end']) + R('ADMIN', Q)
        t.add('DX と VPN がすべて停止', 'さらに Tunnel2 も shutdown → ADMIN で TGW の 192.168.1.0/24 と curl',
              'TGW から 192.168.1.0/24 の経路が消え（None）、トンネルは DOWN・DOWN、curl は時間切れ（rc=28）。社内と AWS の間は全断',
              'DOWN\tDOWN' in o and 'None' in o and 'rc=28' in o, o)
        o = R('R1', ['configure terminal', 'interface range Tunnel1 - 2', 'no shutdown', 'interface GigabitEthernet0/2', 'no shutdown', 'end']) + R('ADMIN', Q)
        t.add('復旧（DX に戻る）', 'R1 で Tunnel1・Tunnel2・GigabitEthernet0/2 を no shutdown → ADMIN で同じ確認',
              'VIF の BGP が up、トンネルが UP・UP、TGW の 192.168.1.0/24 が direct-connect-gateway に戻る（DX が優先）。curl も通る',
              re.search(r'^up$', o, re.M) and 'UP\tUP' in o and 'direct-connect-gateway' in o and 'ip-10-139-11-10' in o, o)
        o = R('R1', ['configure terminal', 'interface GigabitEthernet0/2.100', 'shutdown', 'end']) + R('ADMIN', Q)
        n = bgp_hold_expire(h)
        o2 = R('ADMIN', Q)
        o3 = R('R1', ['configure terminal', 'interface GigabitEthernet0/2.100', 'no shutdown', 'end']) + R('ADMIN', Q)
        t.add('DX のサブインターフェイスだけ停止（ホールドタイム）', 'R1 で interface GigabitEthernet0/2.100 → shutdown → すぐに ADMIN で確認 → 3 分ほど待ってもう一度 → no shutdown',
              'すぐあとは AWS 側の VIF が up のまま（物理のリンクは生きているので、相手は切れたことを知らない）で TGW は DX に送り続け、戻りが届かず curl は時間切れ（rc=28）。BGP のホールドタイムが切れると VIF が down・192.168.1.0/24 が vpn になって通る。切り替えを速くするには BFD を使う。no shutdown で DX に戻る',
              re.search(r'^up$', o, re.M) and 'direct-connect-gateway' in o and 'rc=28' in o and n >= 1 and re.search(r'^down$', o2, re.M) and re.search(r'^vpn$', o2, re.M) and 'ip-10-139-11-10' in o2 and 'direct-connect-gateway' in o3, o + o2 + o3)
    if no == 147:
        iid = h.js("axAsgBy(App.net,'web-asg').insts[0].id")
        o = R('ADMIN', ['aws ec2 terminate-instances --instance-ids %s --query "TerminatingInstances[0].CurrentState.Name" --output text' % iid,
                        'for i in 1 2 3 4; do curl -s https://www.minato-shop.jp/; done', "curl -s -o /dev/null -w '%{http_code}\\n' https://www.minato-shop.jp/"])
        served = re.findall(r'^(i-[0-9a-f]{17}) ap-northeast-1[ac]', o, re.M)
        t.add('Web サーバー 1 台の終了（HTTPS）', 'ADMIN で web-asg のインスタンスを 1 台 terminate-instances → すぐに curl https://www.minato-shop.jp/ を 4 回',
              'HTTPS（ALB で終端）はそのまま 200 で、残りの 1 台だけが応答する。証明書は ALB にあるので、インスタンスが入れ替わっても設定し直さなくてよい',
              len(served) == 4 and len(set(served)) == 1 and iid not in served and '\n200' in o, o)
        o = R('ADMIN', ['aws acm delete-certificate --certificate-arn $CERT; echo rc=$?', 'aws acm describe-certificate --certificate-arn $CERT --query Certificate.Status --output text'])
        t.add('使っている証明書の誤削除', 'ADMIN で aws acm delete-certificate --certificate-arn（ALB のリスナーが使っている証明書）',
              'ResourceInUseException（is in use）で拒否され（rc=254）、証明書は ISSUED のまま。消すには先にリスナーから外す',
              'ResourceInUseException' in o and 'rc=254' in o and 'ISSUED' in o, o)
    if no == 148:
        FS = ns['FS']; w2 = h.js("axInstNet(App.net,axInst(App.net,'web2')).ip")
        o = R('ADMIN', ['aws ec2 stop-instances --instance-ids $W1 --query "StoppingInstances[0].CurrentState.Name" --output text', 'aws ec2 wait instance-stopped --instance-ids $W1; echo rc=$?'])
        o += R('bastion', ['curl -s -m 5 http://%s/shared/hello.html' % w2]) + R('web2', ['echo "<h1>written by web2</h1>" > /var/www/html/shared/w2.html; echo rc=$?'])
        o += R('ADMIN', ['aws ec2 start-instances --instance-ids $W1 --query "StartingInstances[0].CurrentState.Name" --output text', 'aws ec2 wait instance-running --instance-ids $W1; echo rc=$?'])
        o += R('web1', ['df -h /var/www/html/shared | tail -1', 'cat /var/www/html/shared/w2.html'], fresh=True)
        t.add('Web サーバー 1 台の停止（EFS は残る）', 'ADMIN で web1 を stop-instances → bastion から curl http://（web2）/shared/hello.html、web2 で shared に w2.html を書く → web1 を起動して df と cat',
              'web1 が止まっても web2 は共有のファイルを出し続け、書き込みもできる（EFS は AZ に依存しないリージョンのサービス）。起動した web1 は fstab で自動でマウントし、止まっていた間に web2 が書いた w2.html が見える',
              'shared by web1' in o and '127.0.0.1:/' in o and 'written by web2' in o.split('cat /var/www/html/shared/w2.html')[-1], o)
        o = R('ADMIN', ["MTA=$(aws efs describe-mount-targets --file-system-id %s --query \"MountTargets[?AvailabilityZoneName=='ap-northeast-1a'].MountTargetId\" --output text)" % FS, 'aws efs delete-mount-target --mount-target-id $MTA; echo rc=$?',
                        "aws efs describe-mount-targets --file-system-id %s --query 'MountTargets[].AvailabilityZoneName' --output text" % FS])
        o += R('web1', ['umount /var/www/html/shared; mount -a; echo rc=$?']) + R('web2', ['cat /var/www/html/shared/hello.html'])
        o2 = R('ADMIN', ["aws efs create-mount-target --file-system-id %s --subnet-id $RA --security-groups $ESG --query LifeCycleState --output text" % FS]) + R('web1', ['mount -a; echo rc=$?', 'cat /var/www/html/shared/hello.html'])
        t.add('1a のマウントターゲットの削除', 'ADMIN で 1a のマウントターゲットを delete-mount-target → web1 で umount してから mount -a、web2 で cat → マウントターゲットを作り直して web1 で mount -a',
              'web1 は Failed to resolve "fs-….efs.ap-northeast-1.amazonaws.com"（その AZ にマウントターゲットがない）で rc=32、web2 は 1c のマウントターゲットを使うので影響なし。作り直すと rc=0 でマウントでき、hello.html が読める（マウントターゲットは AZ ごとに必要）',
              'Failed to resolve' in o and 'rc=32' in o and 'shared by web1' in o.split('ip-10-139-12-10')[-1] and 'rc=0' in o2 and 'shared by web1' in o2, o + o2)
    if no == 149:
        o = R('ADMIN', ['cd /root', 'URL=$(aws cloudformation describe-stacks --stack-name minato-app --query "Stacks[0].Outputs[?OutputKey==\'WebUrl\'].OutputValue" --output text)',
                        'cp cfn/app.yaml cfn/app-bad.yaml', "sed -i 's/          CidrIp: 0.0.0.0\\/0/          CidrIp: 0.0.0.0\\/33/' cfn/app-bad.yaml",
                        'aws cloudformation update-stack --stack-name minato-app --template-body file://cfn/app-bad.yaml --parameters ParameterKey=InstanceType,UsePreviousValue=true --capabilities CAPABILITY_IAM --query StackId --output text >/dev/null',
                        'aws cloudformation wait stack-update-complete --stack-name minato-app; echo rc=$?',
                        "aws cloudformation describe-stacks --stack-name minato-app --query 'Stacks[0].StackStatus' --output text",
                        "aws cloudformation describe-stack-events --stack-name minato-app --query 'StackEvents[?ResourceStatus==`UPDATE_FAILED`].[LogicalResourceId,ResourceStatusReason]' --output text",
                        "curl -s -o /dev/null -w '%{http_code}\\n' $URL"])
        t.add('更新の失敗（自動ロールバック）', 'ADMIN で app.yaml をコピーして WebSg の CidrIp を 0.0.0.0/33（不正な値）にし、update-stack → wait stack-update-complete → describe-stacks・describe-stack-events → curl（WebUrl）',
              '待ちは Waiter … UPDATE_ROLLBACK_COMPLETE で失敗（rc=255）、状態は UPDATE_ROLLBACK_COMPLETE、イベントに WebSg の UPDATE_FAILED（Invalid IPv4 CIDR: 0.0.0.0/33）。前の状態に自動で戻るので、Web サーバーは 200 のまま',
              'rc=255' in o and '\nUPDATE_ROLLBACK_COMPLETE' in o and 'Invalid IPv4 CIDR: 0.0.0.0/33' in o and '\n200' in o, o)
    t.save()
    h.br.close(); h.pw.stop()
    print('== %d: %d/%d' % (no, sum(r['ok'] for r in t.rows), len(t.rows)))
