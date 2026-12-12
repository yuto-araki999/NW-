"""お題 148：Amazon EFS と AWS Backup"""
from harness import H
import json, re, sys
h = H()
h.tpl("odai148")
h.js("(async function(){ for(let i=0;i<200;i++){ const L=axInstList(App.net); if(L.length>=3&&L.every(d=>!d.ec2.ud||d.ec2.udDone)) return 1; await new Promise(r=>setTimeout(r,250)); } return 0; })()")
STOP = sys.argv[1] if len(sys.argv) > 1 else "all"
h.run("ADMIN", ["MV=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)",
 "RA=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=private-a --query 'Subnets[0].SubnetId' --output text); RC=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=private-c --query 'Subnets[0].SubnetId' --output text)",
 "WSG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=web-sg --query 'SecurityGroups[0].GroupId' --output text)",
 "W1=$(aws ec2 describe-instances --filters Name=tag:Name,Values=web1 --query 'Reservations[0].Instances[0].InstanceId' --output text)"])

# ① ② security group, file system, mount targets
o = h.run("ADMIN", [
 "ESG=$(aws ec2 create-security-group --group-name efs-sg --description 'EFS mount targets' --vpc-id $MV --query GroupId --output text)",
 "aws ec2 authorize-security-group-ingress --group-id $ESG --protocol tcp --port 2049 --source-group $WSG --query Return --output text",
 "FS=$(aws efs create-file-system --creation-token minato-efs --encrypted --performance-mode generalPurpose --throughput-mode elastic --tags Key=Name,Value=minato-efs Key=backup,Value=daily --query FileSystemId --output text); echo $FS",
 "aws efs describe-file-systems --file-system-id $FS --query 'FileSystems[0].[Name,LifeCycleState,Encrypted,ThroughputMode]' --output text",
 "for s in $RA $RC; do aws efs create-mount-target --file-system-id $FS --subnet-id $s --security-groups $ESG --query '[AvailabilityZoneName,IpAddress,LifeCycleState]' --output text; done",
 "aws efs create-mount-target --file-system-id $FS --subnet-id $RA --security-groups $ESG; echo rc=$?",
 "aws efs describe-mount-targets --file-system-id $FS --query 'length(MountTargets)'"])
fs = re.search(r"\n(fs-0[0-9a-f]{16})\n", o)
h.ok(fs and re.search(r"minato-efs\s+available\s+True\s+elastic", o) and re.search(r"ap-northeast-1a\s+10\.139\.11\.\d+\s+creating", o) and re.search(r"ap-northeast-1c\s+10\.139\.12\.\d+", o) and "MountTargetConflict" in o and re.search(r"^2$", o, re.M),
     "efs-sg, encrypted file system, one mount target per AZ", o)
FS = fs.group(1) if fs else "fs-x"
if STOP == "1": h.done(); sys.exit()

# ③ mount on web1 / web2 (TLS, fstab), shared files; bastion is not allowed by efs-sg
o = h.run("web1", ["dnf install -y amazon-efs-utils >/dev/null; echo rc=$?", "mkdir -p /var/www/html/shared",
 "mount -t efs -o tls %s:/ /var/www/html/shared; echo rc=$?" % FS, "df -h /var/www/html/shared | tail -1", "mount | grep shared",
 "echo '<h1>shared by web1</h1>' > /var/www/html/shared/hello.html", "echo '%s:/ /var/www/html/shared efs _netdev,tls 0 0' >> /etc/fstab" % FS, "getent hosts %s.efs.ap-northeast-1.amazonaws.com" % FS])
h.ok(re.findall(r"^rc=\d+", o, re.M) == ["rc=0", "rc=0"] and "127.0.0.1:/" in o and "8.0E" in o and "type nfs4" in o and re.search(r"10\.139\.11\.\d+\s+fs-", o), "web1 mounts with TLS (127.0.0.1:/, 8.0E), DNS gives the 1a mount target", o)
o = h.run("web2", ["dnf install -y amazon-efs-utils >/dev/null", "mkdir -p /var/www/html/shared", "echo '%s:/ /var/www/html/shared efs _netdev,tls 0 0' >> /etc/fstab" % FS, "mount -a; echo rc=$?",
 "cat /var/www/html/shared/hello.html", "getent hosts %s.efs.ap-northeast-1.amazonaws.com" % FS, "ls -l /var/www/html/shared"])
h.ok("rc=0" in o and "shared by web1" in o and re.search(r"10\.139\.12\.\d+\s+fs-", o) and re.search(r"-rw-r--r--\.?\s+1 root\s+root\s+\d+ .* hello\.html", o), "web2 (fstab) sees web1's file through its own AZ's mount target", o)
w2 = h.js("axInstNet(App.net,axInst(App.net,'web2')).ip")
o = h.run("web1", ["curl -s http://%s/shared/hello.html" % w2])
h.ok("shared by web1" in o, "web2's httpd serves the shared file", o)
o = h.run("bastion", ["dnf install -y amazon-efs-utils >/dev/null", "mkdir -p /mnt/efs", "mount -t efs -o tls %s:/ /mnt/efs; echo rc=$?" % FS])
h.ok(re.search(r"Failed to resolve|timed out", o) and "rc=32" in o, "bastion: not reachable (public-a has no mount target in its AZ? / efs-sg)", o)
o = h.run("web1", ["su - ec2-user -c 'touch /var/www/html/shared/x.txt'; echo rc=$?"])
h.ok("Permission denied" in o and "rc=1" in o, "the file system root is root:root 755 (ec2-user cannot write)", o)
o = h.run("web1", ["reboot"])
o = h.run("web1", ["sudo mount | grep -c shared", "cat /var/www/html/shared/hello.html"])
h.ok("shared by web1" in o and re.search(r"^1$", o, re.M), "after a reboot the fstab line (_netdev) mounts again", o)
if STOP == "3": h.done(); sys.exit()

# ④ access point
o = h.run("ADMIN", [
 "AP=$(aws efs create-access-point --file-system-id $FS --posix-user Uid=1000,Gid=1000 --root-directory 'Path=/app,CreationInfo={OwnerUid=1000,OwnerGid=1000,Permissions=0755}' --tags Key=Name,Value=app-ap --query AccessPointId --output text); echo $AP",
 "aws efs describe-access-points --file-system-id $FS --query 'AccessPoints[0].[Name,PosixUser.Uid,RootDirectory.Path,RootDirectory.CreationInfo.Permissions]' --output text"])
ap = re.search(r"\n(fsap-0[0-9a-f]{16})\n", o)
h.ok(ap and re.search(r"app-ap\s+1000\s+/app\s+0755", o), "access point app-ap (/app, 1000:1000)", o)
AP = ap.group(1) if ap else "fsap-x"
o = h.run("web1", ["mkdir -p /mnt/app", "mount -t efs -o accesspoint=%s %s:/ /mnt/app; echo rc=$?" % (AP, FS), "mount -t efs -o tls,accesspoint=%s %s:/ /mnt/app; echo rc=$?" % (AP, FS),
 "touch /mnt/app/by-root.txt; ls -l /mnt/app", "ls -l /var/www/html/shared", "ls -l /var/www/html/shared/app"])
h.ok('The "tls" option is required' in o and re.findall(r"^rc=\d+", o, re.M)[-1] == "rc=0" and re.search(r"-rw-r--r--\.?\s+1 ec2-user\s+ec2-user\s+0 .* by-root\.txt", o) and re.search(r"drwxr-xr-x\.?\s+\d+ ec2-user\s+ec2-user\s+\d+ .* app", o),
     "through the access point root writes as 1000 into /app (ec2-user on the clients)", o)

# ⑤ file system policy (TLS only), lifecycle
o = h.run("ADMIN", [
 "cat > fsp.json <<EOF",
 "{\"Version\": \"2012-10-17\", \"Statement\": [",
 " {\"Sid\": \"DenyWithoutTLS\", \"Effect\": \"Deny\", \"Principal\": {\"AWS\": \"*\"}, \"Action\": \"*\", \"Resource\": \"arn:aws:elasticfilesystem:ap-northeast-1:123456789012:file-system/$FS\", \"Condition\": {\"Bool\": {\"aws:SecureTransport\": \"false\"}}},",
 " {\"Sid\": \"MountTargetsOnly\", \"Effect\": \"Allow\", \"Principal\": {\"AWS\": \"*\"}, \"Action\": [\"elasticfilesystem:ClientMount\", \"elasticfilesystem:ClientWrite\", \"elasticfilesystem:ClientRootAccess\"], \"Condition\": {\"Bool\": {\"elasticfilesystem:AccessedViaMountTarget\": \"true\"}}}",
 "]}", "EOF",
 "aws efs put-file-system-policy --file-system-id $FS --policy file://fsp.json --query FileSystemId --output text",
 "aws efs put-lifecycle-configuration --file-system-id $FS --lifecycle-policies TransitionToIA=AFTER_30_DAYS TransitionToPrimaryStorageClass=AFTER_1_ACCESS --output text"])
h.ok("TransitionToIA" in o and "AFTER_30_DAYS" in o and "AFTER_1_ACCESS" in o and FS in o, "file system policy and lifecycle", o)
o = h.run("web2", ["mkdir -p /mnt/plain", "mount -t nfs4 -o nfsvers=4.1 %s.efs.ap-northeast-1.amazonaws.com:/ /mnt/plain; echo rc=$?" % FS, "cat /var/www/html/shared/hello.html"])
h.ok("access denied by server" in o and "shared by web1" in o, "plain NFS (no TLS) is refused, the TLS mount keeps working", o)
if STOP == "5": h.done(); sys.exit()

# ⑥ AWS Backup: role, vault, plan, selection by tag
o = h.run("ADMIN", [
 "aws iam create-role --role-name minato-backup-role --assume-role-policy-document '{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Principal\":{\"Service\":\"backup.amazonaws.com\"},\"Action\":\"sts:AssumeRole\"}]}' --query Role.Arn --output text",
 "aws iam attach-role-policy --role-name minato-backup-role --policy-arn arn:aws:iam::aws:policy/service-role/AWSBackupServiceRolePolicyForBackup",
 "aws iam attach-role-policy --role-name minato-backup-role --policy-arn arn:aws:iam::aws:policy/service-role/AWSBackupServiceRolePolicyForRestores",
 "ROLE=arn:aws:iam::123456789012:role/minato-backup-role",
 "aws backup create-backup-vault --backup-vault-name minato-vault --query BackupVaultArn --output text",
 "cat > plan.json <<'EOF'",
 "{\"BackupPlanName\": \"minato-daily\", \"Rules\": [{\"RuleName\": \"daily-2am-jst\", \"TargetBackupVaultName\": \"minato-vault\", \"ScheduleExpression\": \"cron(0 17 * * ? *)\",",
 "  \"StartWindowMinutes\": 60, \"CompletionWindowMinutes\": 180, \"Lifecycle\": {\"DeleteAfterDays\": 35}}]}",
 "EOF",
 "PLAN=$(aws backup create-backup-plan --backup-plan file://plan.json --query BackupPlanId --output text); echo $PLAN",
 "aws backup create-backup-selection --backup-plan-id $PLAN --backup-selection \"{\\\"SelectionName\\\":\\\"tag-daily\\\",\\\"IamRoleArn\\\":\\\"$ROLE\\\",\\\"ListOfTags\\\":[{\\\"ConditionType\\\":\\\"STRINGEQUALS\\\",\\\"ConditionKey\\\":\\\"backup\\\",\\\"ConditionValue\\\":\\\"daily\\\"}]}\" --query SelectionId --output text",
 "aws backup get-backup-plan --backup-plan-id $PLAN --query 'BackupPlan.Rules[0].[RuleName,ScheduleExpression,Lifecycle.DeleteAfterDays]' --output text",
 "sed 's/cron(0 17 \\* \\* ? \\*)/cron(0\\/5 * * * ? *)/' plan.json > plan5.json; aws backup create-backup-plan --backup-plan file://plan5.json; echo rc=$?"])
h.ok("role/minato-backup-role" in o and "backup-vault:minato-vault" in o and re.search(r"daily-2am-jst\s+cron\(0 17 \* \* \? \*\)\s+35", o) and "at least 1 hour" in o, "role, vault, plan (02:00 JST, 35 days), selection by tag; a 5-minute schedule is refused", o)

# ⑦ on-demand backups (a wrong role fails), deleted file restored item by item
o = h.run("ADMIN", [
 "FSARN=arn:aws:elasticfilesystem:ap-northeast-1:123456789012:file-system/$FS",
 "BAD=$(aws backup start-backup-job --backup-vault-name minato-vault --resource-arn $FSARN --iam-role-arn arn:aws:iam::123456789012:role/web-role --query BackupJobId --output text)",
 "JOB=$(aws backup start-backup-job --backup-vault-name minato-vault --resource-arn $FSARN --iam-role-arn $ROLE --lifecycle DeleteAfterDays=7 --query BackupJobId --output text)",
 "aws backup describe-backup-job --backup-job-id $JOB --query State --output text",
 "sleep 6",
 "aws backup describe-backup-job --backup-job-id $BAD --query '[State,StatusMessage]' --output text",
 "aws backup describe-backup-job --backup-job-id $JOB --query '[State,ResourceType,PercentDone]' --output text",
 "RP=$(aws backup list-recovery-points-by-backup-vault --backup-vault-name minato-vault --query 'RecoveryPoints[?ResourceType==`EFS`]|[0].RecoveryPointArn' --output text); echo $RP"])
h.ok(re.search(r"^(CREATED|RUNNING)$", o, re.M) and re.search(r"FAILED\s+IAM Role .*web-role", o) and re.search(r"COMPLETED\s+EFS\s+100\.0", o) and "recovery-point:" in o, "a role that backup cannot assume fails; the EFS backup completes", o)
o = h.run("web1", ["rm -f /var/www/html/shared/hello.html", "ls /var/www/html/shared"])
o = h.run("ADMIN", [
 "cat > restore.json <<EOF", "{\"file-system-id\": \"$FS\", \"newFileSystem\": \"false\", \"Encrypted\": \"true\", \"PerformanceMode\": \"generalPurpose\", \"CreationToken\": \"restore-1\", \"ItemsToRestore\": \"[\\\"/hello.html\\\"]\"}", "EOF",
 "RJ=$(aws backup start-restore-job --recovery-point-arn $RP --iam-role-arn $ROLE --resource-type EFS --metadata file://restore.json --query RestoreJobId --output text)",
 "sleep 6", "aws backup describe-restore-job --restore-job-id $RJ --query '[Status,CreatedResourceArn]' --output text"])
h.ok(re.search(r"COMPLETED\s+arn:aws:elasticfilesystem:.*file-system/fs-", o), "restore job (item /hello.html into the same file system)", o)
o = h.run("web2", ["ls /var/www/html/shared", "cat /var/www/html/shared/aws-backup-restore_*/hello.html", "cp /var/www/html/shared/aws-backup-restore_*/hello.html /var/www/html/shared/", "cat /var/www/html/shared/hello.html"])
h.ok(re.search(r"aws-backup-restore_20\d\d-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z", o) and o.count("shared by web1") == 2, "the restored file is in aws-backup-restore_<time>/, copied back", o)
o = h.run("ADMIN", [
 "J2=$(aws backup start-backup-job --backup-vault-name minato-vault --resource-arn arn:aws:ec2:ap-northeast-1:123456789012:instance/$W1 --iam-role-arn $ROLE --query BackupJobId --output text)", "sleep 5",
 "aws backup list-recovery-points-by-backup-vault --backup-vault-name minato-vault --query 'RecoveryPoints[].[ResourceType,ResourceName]' --output text",
 "aws ec2 describe-images --owners self --query 'Images[].Name' --output text",
 "aws backup list-protected-resources --query 'Results[].ResourceType' --output text",
 "aws backup delete-backup-vault --backup-vault-name minato-vault; echo rc=$?"])
h.ok(re.search(r"EC2\s+web1", o) and re.search(r"EFS\s+minato-efs", o) and "AwsBackup_i-" in o and "contains recovery points" in o, "EC2 backup (AMI), protected resources; a vault with recovery points cannot be deleted", o)
h.done()
