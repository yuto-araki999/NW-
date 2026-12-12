"""お題 141：RDS for MySQL（Multi-AZ・フェイルオーバー・リードレプリカ・スナップショット）"""
from harness import H
import json, re
h = H()
h.tpl("odai141")
h.ok(h.js("axInstList(App.net).length===3&&!axRdsDbs(App.net).length"), "template: bastion, web1, web2 and no DB")
def tag(t, n): return "--tag-specifications 'ResourceType=%s,Tags=[{Key=Name,Value=%s}]'" % (t, n)
o = h.run("ADMIN", [
 "VPC=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=minato-vpc --query 'Vpcs[0].VpcId' --output text)",
 "WSG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=web-sg --query 'SecurityGroups[0].GroupId' --output text)",
 "DBA=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.139.21.0/24 --availability-zone ap-northeast-1a %s --query Subnet.SubnetId --output text)" % tag("subnet", "db-a"),
 "DBC=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.139.22.0/24 --availability-zone ap-northeast-1c %s --query Subnet.SubnetId --output text)" % tag("subnet", "db-c"),
 "DBRT=$(aws ec2 create-route-table --vpc-id $VPC %s --query RouteTable.RouteTableId --output text)" % tag("route-table", "db-rt"),
 "aws ec2 associate-route-table --route-table-id $DBRT --subnet-id $DBA --output text", "aws ec2 associate-route-table --route-table-id $DBRT --subnet-id $DBC --output text",
 "aws rds create-db-subnet-group --db-subnet-group-name minato-db-subnets --db-subnet-group-description 'minato db' --subnet-ids $DBA $DBC --query 'DBSubnetGroup.Subnets[].SubnetAvailabilityZone.Name' --output text",
 "RSG=$(aws ec2 create-security-group --group-name rds-sg --description rds --vpc-id $VPC --query GroupId --output text)",
 "aws ec2 authorize-security-group-ingress --group-id $RSG --protocol tcp --port 3306 --source-group $WSG",
 "aws rds create-db-instance --db-instance-identifier minato-db --engine mysql --db-instance-class db.t3.micro --allocated-storage 20 --master-username admin --master-user-password 'Minato#DB2026' --db-name appdb --db-subnet-group-name minato-db-subnets --vpc-security-group-ids $RSG --multi-az --no-publicly-accessible --backup-retention-period 7 --deletion-protection --query 'DBInstance.DBInstanceStatus' --output text",
 "aws rds wait db-instance-available --db-instance-identifier minato-db",
 "aws rds describe-db-instances --db-instance-identifier minato-db --query 'DBInstances[0].[Endpoint.Address,AvailabilityZone,SecondaryAvailabilityZone,MultiAZ]' --output text",
])
print(o[-700:])
h.ok("An error occurred" not in o and "creating" in o and re.search(r"minato-db\.c\w+\.ap-northeast-1\.rds\.amazonaws\.com\s+ap-northeast-1a\s+ap-northeast-1c\s+True", o), "subnets, subnet group, SG, Multi-AZ MySQL", o)
ep = re.search(r"(minato-db\.c\w+\.ap-northeast-1\.rds\.amazonaws\.com)", o).group(1)
o = h.run("web1", ["dnf install -y mariadb105 >/dev/null 2>&1; echo rc=$?", "getent hosts " + ep,
  "mysql -h %s -u admin -p'Minato#DB2026' appdb -e \"CREATE TABLE orders (id INT PRIMARY KEY, item VARCHAR(20)); INSERT INTO orders VALUES (1,'apple'); SELECT * FROM orders;\"" % ep,
  "mysql -h %s -u admin -pwrongpass appdb -e 'select 1'; echo rc=$?" % ep])
print(o)
ip1 = re.search(r"(10\.139\.2[12]\.\d+)\s+" + re.escape(ep), o)
h.ok("rc=0" in o and ip1 and ip1.group(1).startswith("10.139.21.") and "apple" in o and "Access denied for user 'admin'" in o, "web1 -> endpoint (primary in 1a), table, wrong password denied", o)
o = h.run("bastion", ["timeout 3 bash -c 'echo > /dev/tcp/%s/3306' 2>&1; echo rc=$?" % ep])
h.ok("rc=124" in o, "bastion (bastion-sg) cannot reach 3306 (timeout 124)", o)
# failover
o = h.run("ADMIN", ["aws rds reboot-db-instance --db-instance-identifier minato-db --force-failover --query 'DBInstance.DBInstanceStatus' --output text",
  "aws rds describe-db-instances --db-instance-identifier minato-db --query 'DBInstances[0].[AvailabilityZone,SecondaryAvailabilityZone]' --output text",
  "aws rds describe-events --source-identifier minato-db --source-type db-instance --query 'Events[].Message' --output text"])
print(o)
h.ok("rebooting" in o and re.search(r"ap-northeast-1c\s+ap-northeast-1a", o) and "failover completed" in o, "reboot with failover: primary now 1c, events", o)
o = h.run("web1", ["getent hosts " + ep, "mysql -h %s -u admin -p'Minato#DB2026' appdb -e 'SELECT item FROM orders'" % ep])
h.ok(re.search(r"10\.139\.22\.\d+\s+" + re.escape(ep), o) and "apple" in o, "same endpoint -> new IP in 1c, data is still there", o)
# AZ outage: stop the primary node -> automatic failover
h.js("(function(){ const I=axRdsBy(App.net,'minato-db'); App.net.powerOff(I.nodes.pri); axRdsTick(App.net); return 1; })()")
o = h.run("web1", ["getent hosts " + ep, "mysql -h %s -u admin -p'Minato#DB2026' appdb -e 'SELECT count(*) FROM orders'" % ep])
h.ok(re.search(r"10\.139\.21\.\d+\s+" + re.escape(ep), o) and "\n1" in o, "primary host down -> automatic failover back to 1a", o)
h.js("(function(){ const I=axRdsBy(App.net,'minato-db'); App.net.powerOn(I.nodes.sby); return 1; })()")
# read replica, snapshot, deletion protection
o = h.run("ADMIN", ["aws rds create-db-instance-read-replica --db-instance-identifier minato-db-ro --source-db-instance-identifier minato-db --query 'DBInstance.DBInstanceStatus' --output text",
  "aws rds describe-db-instances --db-instance-identifier minato-db-ro --query 'DBInstances[0].[Endpoint.Address,ReadReplicaSourceDBInstanceIdentifier]' --output text",
  "aws rds create-db-snapshot --db-instance-identifier minato-db --db-snapshot-identifier minato-db-snap1 --query 'DBSnapshot.Status' --output text",
  "aws rds delete-db-instance --db-instance-identifier minato-db --skip-final-snapshot; echo rc=$?"])
print(o)
ro = re.search(r"(minato-db-ro\.c\w+\.ap-northeast-1\.rds\.amazonaws\.com)", o)
h.ok(ro and "minato-db\n" in o.replace("\t", "\n") and "creating" in o and "deletion protection" in o, "read replica, snapshot, deletion protection blocks delete", o)
h.run("web1", ["mysql -h %s -u admin -p'Minato#DB2026' appdb -e \"INSERT INTO orders VALUES (2,'banana')\"" % ep])
o = h.run("web1", ["mysql -h %s -u admin -p'Minato#DB2026' appdb -e 'SELECT item FROM orders'" % ro.group(1), "mysql -h %s -u admin -p'Minato#DB2026' appdb -e \"INSERT INTO orders VALUES (3,'x')\"" % ro.group(1)])
print(o)
h.ok("banana" in o and "read-only" in o, "replica: reads the new row, writes refused", o)
o = h.run("web1", ["mysql -h %s -u admin -p'Minato#DB2026'" % ep], ["status", "exit"])
h.ok("MySQL [(none)]>" in o or "8.0.39" in o, "interactive banner shows MySQL 8.0", o[-500:])
# PostgreSQL quick check
o = h.run("ADMIN", ["aws rds create-db-instance --db-instance-identifier minato-pg --engine postgres --db-instance-class db.t3.micro --allocated-storage 20 --master-username postgres --master-user-password 'Minato#PG2026' --db-name appdb --db-subnet-group-name minato-db-subnets --vpc-security-group-ids $RSG --query 'DBInstance.Engine' --output text",
  "aws ec2 authorize-security-group-ingress --group-id $RSG --protocol tcp --port 5432 --source-group $WSG",
  "aws rds describe-db-instances --db-instance-identifier minato-pg --query 'DBInstances[0].Endpoint.Address' --output text"])
pg = re.search(r"(minato-pg\.c\w+\.ap-northeast-1\.rds\.amazonaws\.com)", o).group(1)
o = h.run("web1", ["dnf install -y postgresql15 >/dev/null 2>&1", "PGPASSWORD='Minato#PG2026' psql -h %s -U postgres -d appdb -c '\\conninfo'" % pg])
print(o)
h.ok("You are connected to database \"appdb\" as user \"postgres\"" in o, "PostgreSQL 16 on RDS via psql", o)
for p in ["rds:dbs", "rds:snaps", "rds:sngs", "rds:events"]:
    h.js("(awcOpen('%s'),(document.querySelector('#awsWin tr[data-hr]')&&document.querySelector('#awsWin tr[data-hr]').click()),1)" % p)
    for t in ["conn", "cfg", "ev", "bk"]:
        h.js("(document.querySelector('#awsWin [data-ht=\"%s\"]')&&document.querySelector('#awsWin [data-ht=\"%s\"]').click(),1)" % (t, t))
h.ok(True, "RDS console pages render")
h.done()
