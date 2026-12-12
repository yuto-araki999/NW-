"""AWS の状態を、ADMIN の AWS CLI（describe／list／get）で JSON に書き出す（パラシと構成図の入力）。
harness.py から呼ぶ：env SNAPN=<確認の番号>（その確認のあとで取る）・SNAPOUT=<出力 .json>。
テンプレートを開いた直後も SNAPOUT の .init.json に取る（差分を出すため）。"""
import json, re

P1 = {
    "vpcs": "ec2 describe-vpcs", "subnets": "ec2 describe-subnets", "rts": "ec2 describe-route-tables", "sgs": "ec2 describe-security-groups",
    "nacls": "ec2 describe-network-acls", "igws": "ec2 describe-internet-gateways", "nats": "ec2 describe-nat-gateways", "eips": "ec2 describe-addresses",
    "vpces": "ec2 describe-vpc-endpoints", "inst": "ec2 describe-instances", "keys": "ec2 describe-key-pairs", "lts": "ec2 describe-launch-templates",
    "pcx": "ec2 describe-vpc-peering-connections", "tgws": "ec2 describe-transit-gateways", "tgwatt": "ec2 describe-transit-gateway-attachments",
    "tgwrts": "ec2 describe-transit-gateway-route-tables", "vpns": "ec2 describe-vpn-connections", "cgws": "ec2 describe-customer-gateways",
    "vgws": "ec2 describe-vpn-gateways", "flows": "ec2 describe-flow-logs", "ipassoc": "ec2 describe-iam-instance-profile-associations",
    "roles": "iam list-roles", "users": "iam list-users", "groups": "iam list-groups", "policies": "iam list-policies --scope Local",
    "profiles": "iam list-instance-profiles",
    "lbs": "elbv2 describe-load-balancers", "tgs": "elbv2 describe-target-groups",
    "asgs": "autoscaling describe-auto-scaling-groups", "asgpol": "autoscaling describe-policies", "asgsch": "autoscaling describe-scheduled-actions",
    "dbs": "rds describe-db-instances", "dbsng": "rds describe-db-subnet-groups", "dbsnaps": "rds describe-db-snapshots",
    "buckets": "s3api list-buckets",
    "zones": "route53 list-hosted-zones", "hcs": "route53 list-health-checks",
    "rslep": "route53resolver list-resolver-endpoints", "rslrules": "route53resolver list-resolver-rules", "rslassoc": "route53resolver list-resolver-rule-associations",
    "alarms": "cloudwatch describe-alarms", "loggroups": "logs describe-log-groups", "mfilters": "logs describe-metric-filters",
    "topics": "sns list-topics", "subs": "sns list-subscriptions",
    "params": "ssm describe-parameters", "ssminfo": "ssm describe-instance-information", "baselines": "ssm describe-patch-baselines --filters Key=OWNER,Values=Self",
    "dxconn": "directconnect describe-connections", "dxvif": "directconnect describe-virtual-interfaces", "dxgw": "directconnect describe-direct-connect-gateways",
    "certs": "acm list-certificates", "webacls": "wafv2 list-web-acls --scope REGIONAL", "ipsets": "wafv2 list-ip-sets --scope REGIONAL",
    "efs": "efs describe-file-systems", "vaults": "backup list-backup-vaults", "plans": "backup list-backup-plans",
    "stacks": "cloudformation describe-stacks", "trails": "cloudtrail describe-trails", "exports": "cloudformation list-exports",
}


def j(o, *path):
    for p in path:
        if o is None:
            return None
        o = o.get(p) if isinstance(o, dict) else None
    return o


def phase2(D):
    c = {}
    for r in j(D, "roles", "Roles") or []:
        n = r["RoleName"]
        if n.startswith("AWSServiceRole") or "/aws-service-role/" in r.get("Path", ""):
            continue
        c["role:" + n] = "iam get-role --role-name " + n
        c["rolepol:" + n] = "iam list-attached-role-policies --role-name " + n
        c["roleinl:" + n] = "iam list-role-policies --role-name " + n
    for u in j(D, "users", "Users") or []:
        n = u["UserName"]
        c["userpol:" + n] = "iam list-attached-user-policies --user-name " + n
        c["userinl:" + n] = "iam list-user-policies --user-name " + n
        c["usergrp:" + n] = "iam list-groups-for-user --user-name " + n
    for g in j(D, "groups", "Groups") or []:
        c["grppol:" + g["GroupName"]] = "iam list-attached-group-policies --group-name " + g["GroupName"]
    for p in j(D, "policies", "Policies") or []:
        c["polver:" + p["PolicyName"]] = "iam get-policy-version --policy-arn %s --version-id %s" % (p["Arn"], p.get("DefaultVersionId", "v1"))
    for lb in j(D, "lbs", "LoadBalancers") or []:
        c["lsn:" + lb["LoadBalancerName"]] = "elbv2 describe-listeners --load-balancer-arn " + lb["LoadBalancerArn"]
        c["lbattr:" + lb["LoadBalancerName"]] = "elbv2 describe-load-balancer-attributes --load-balancer-arn " + lb["LoadBalancerArn"]
    for tg in j(D, "tgs", "TargetGroups") or []:
        c["tgh:" + tg["TargetGroupName"]] = "elbv2 describe-target-health --target-group-arn " + tg["TargetGroupArn"]
    for lt in j(D, "lts", "LaunchTemplates") or []:
        c["ltv:" + lt["LaunchTemplateName"]] = "ec2 describe-launch-template-versions --launch-template-id %s --versions '$Default'" % lt["LaunchTemplateId"]
    for b in j(D, "buckets", "Buckets") or []:
        n = b["Name"]
        for k, sub in (("ver", "get-bucket-versioning"), ("bpa", "get-public-access-block"), ("pol", "get-bucket-policy"), ("enc", "get-bucket-encryption"),
                       ("lc", "get-bucket-lifecycle-configuration"), ("tag", "get-bucket-tagging")):
            c["s3%s:%s" % (k, n)] = "s3api %s --bucket %s" % (sub, n)
    for z in j(D, "zones", "HostedZones") or []:
        zid = z["Id"].split("/")[-1]
        c["rrs:" + zid] = "route53 list-resource-record-sets --hosted-zone-id " + zid
        c["zone:" + zid] = "route53 get-hosted-zone --id " + zid
    for cert in j(D, "certs", "CertificateSummaryList") or []:
        c["cert:" + cert["CertificateArn"].split("/")[-1]] = "acm describe-certificate --certificate-arn " + cert["CertificateArn"]
    for a in j(D, "webacls", "WebACLs") or []:
        c["wacl:" + a["Name"]] = "wafv2 get-web-acl --scope REGIONAL --name %s --id %s" % (a["Name"], a["Id"])
        c["waclres:" + a["Name"]] = "wafv2 list-resources-for-web-acl --web-acl-arn " + a["ARN"]
        c["wacllog:" + a["Name"]] = "wafv2 get-logging-configuration --resource-arn " + a["ARN"]
    for s in j(D, "ipsets", "IPSets") or []:
        c["ipset:" + s["Name"]] = "wafv2 get-ip-set --scope REGIONAL --name %s --id %s" % (s["Name"], s["Id"])
    for f in j(D, "efs", "FileSystems") or []:
        fid = f["FileSystemId"]
        c["efsmt:" + fid] = "efs describe-mount-targets --file-system-id " + fid
        c["efsap:" + fid] = "efs describe-access-points --file-system-id " + fid
        c["efslc:" + fid] = "efs describe-lifecycle-configuration --file-system-id " + fid
        c["efspol:" + fid] = "efs describe-file-system-policy --file-system-id " + fid
        c["efsbk:" + fid] = "efs describe-backup-policy --file-system-id " + fid
    for p in j(D, "plans", "BackupPlansList") or []:
        c["plan:" + p["BackupPlanName"]] = "backup get-backup-plan --backup-plan-id " + p["BackupPlanId"]
        c["sels:" + p["BackupPlanName"]] = "backup list-backup-selections --backup-plan-id " + p["BackupPlanId"]
    for v in j(D, "vaults", "BackupVaultList") or []:
        c["rps:" + v["BackupVaultName"]] = "backup list-recovery-points-by-backup-vault --backup-vault-name " + v["BackupVaultName"]
    for s in j(D, "stacks", "Stacks") or []:
        c["stres:" + s["StackName"]] = "cloudformation describe-stack-resources --stack-name " + s["StackName"]
        c["sttpl:" + s["StackName"]] = "cloudformation get-template --stack-name %s --query TemplateBody --output text" % s["StackName"]
    for r in j(D, "tgwrts", "TransitGatewayRouteTables") or []:
        rid = r["TransitGatewayRouteTableId"]
        c["tgwr:" + rid] = "ec2 search-transit-gateway-routes --transit-gateway-route-table-id %s --filters Name=state,Values=active,blackhole" % rid
        c["tgwas:" + rid] = "ec2 get-transit-gateway-route-table-associations --transit-gateway-route-table-id " + rid
        c["tgwpr:" + rid] = "ec2 get-transit-gateway-route-table-propagations --transit-gateway-route-table-id " + rid
    for t in j(D, "trails", "trailList") or []:
        c["trailst:" + t["Name"]] = "cloudtrail get-trail-status --name " + t["Name"]
    for v in j(D, "vpcs", "Vpcs") or []:
        c["vpcdns:" + v["VpcId"]] = "ec2 describe-vpc-attribute --vpc-id %s --attribute enableDnsHostnames" % v["VpcId"]
        c["vpcdnss:" + v["VpcId"]] = "ec2 describe-vpc-attribute --vpc-id %s --attribute enableDnsSupport" % v["VpcId"]
    for p in j(D, "params", "Parameters") or []:
        c["param:" + p["Name"]] = "ssm get-parameter --with-decryption --name " + p["Name"]
    for i in [x for r in j(D, "inst", "Reservations") or [] for x in r.get("Instances", [])]:
        if j(i, "State", "Name") == "terminated":
            continue
    for g in j(D, "dxgw", "directConnectGateways") or []:
        c["dxga:" + g["directConnectGatewayName"]] = "directconnect describe-direct-connect-gateway-associations --direct-connect-gateway-id " + g["directConnectGatewayId"]
    if j(D, "tgws", "TransitGateways"):
        c["tgwvpc"] = "ec2 describe-transit-gateway-vpc-attachments"
    for e in j(D, "rslep", "ResolverEndpoints") or []:
        c["rslip:" + e["Id"]] = "route53resolver list-resolver-endpoint-ip-addresses --resolver-endpoint-id " + e["Id"]
    for v in j(D, "dxvif", "virtualInterfaces") or []:
        pass
    return c


def phase3(D):
    c = {}
    for k, v in list(D.items()):
        if k.startswith("lsn:"):
            for l in (v or {}).get("Listeners") or []:
                c["rules:%s:%s" % (k[4:], l["Port"])] = "elbv2 describe-rules --listener-arn " + l["ListenerArn"]
        if k.startswith("efsmt:"):
            for m in (v or {}).get("MountTargets") or []:
                c["efsmtsg:" + m["MountTargetId"]] = "efs describe-mount-target-security-groups --mount-target-id " + m["MountTargetId"]
        if k.startswith("sels:"):
            for s in (v or {}).get("BackupSelectionsList") or []:
                c["sel:%s:%s" % (k[5:], s["SelectionName"])] = "backup get-backup-selection --backup-plan-id %s --selection-id %s" % (s["BackupPlanId"], s["SelectionId"])
        if k.startswith("roleinl:"):
            for n in (v or {}).get("PolicyNames") or []:
                c["roleinlp:%s:%s" % (k[8:], n)] = "iam get-role-policy --role-name %s --policy-name %s" % (k[8:], n)
        if k.startswith("userinl:"):
            for n in (v or {}).get("PolicyNames") or []:
                c["userinlp:%s:%s" % (k[8:], n)] = "iam get-user-policy --user-name %s --policy-name %s" % (k[8:], n)
    return c


READ_JS = r"""(function(){ const N=App.net, dv=N.data.devs.filter(function(d){ return d.label==="ADMIN"; })[0]; const L=lxOf(dv), o={};
  Object.keys(L.fs).forEach(function(p){ if(p.indexOf("/tmp/awsdump/")===0) o[p.slice(13)]=L.fs[p]; }); return JSON.stringify(o); })()"""
CLEAN_JS = r"""(function(){ const N=App.net, dv=N.data.devs.filter(function(d){ return d.label==="ADMIN"; })[0]; const L=lxOf(dv);
  Object.keys(L.fs).forEach(function(p){ if(p.indexOf("/tmp/awsdump")===0) delete L.fs[p]; }); return 1; })()"""
TOPO_JS = r"""(function(){ const N=App.net, lab={}; N.data.devs.forEach(function(d){ lab[d.id]=d.label; });
  const devs=N.data.devs.map(function(d){ return {label:d.label,type:d.type,aws:d.aws?{k:d.aws.k,name:d.aws.name||"",id:d.aws.id||""}:null,ec2:d.ec2?{id:d.ec2.id,ud:d.ec2.ud||"",term:!!d.ec2.term,state:d.ec2.state}:null,lx:!!d.lx,x:d.x,y:d.y,hidden:!!d.hidden}; });
  const links=N.data.links.map(function(l){ return [lab[l.a.d],l.a.i,lab[l.b.d],l.b.i]; });
  const l3=N.view.eps.filter(function(e){ return e.ip!=null&&e.up; }).map(function(e){ return {d:lab[e.d],n:e.n,ip:n2ip(e.ip),len:e.len}; });
  return JSON.stringify({devs:devs,links:links,l3:l3}); })()"""


def run_batch(h, cmds):
    keys = list(cmds)
    lines = ["mkdir -p /tmp/awsdump"]
    for i, k in enumerate(keys):
        cmd = cmds[k]
        out = "" if "--output" in cmd else " --output json"
        lines.append("aws %s%s > /tmp/awsdump/%d 2>/dev/null" % (cmd, out, i))
    h.js(CLEAN_JS)
    h.run("ADMIN", lines)
    got = json.loads(h.js(READ_JS))
    h.js(CLEAN_JS)
    res = {}
    for i, k in enumerate(keys):
        t = got.get(str(i))
        if t is None or not t.strip():
            res[k] = None
            continue
        if "--output text" in cmds[k]:
            res[k] = t
            continue
        try:
            res[k] = json.loads(t)
        except Exception:
            res[k] = {"_raw": t}
    return res


def dump(h, extra_devs=("R1", "DNS1")):
    D = run_batch(h, P1)
    D.update(run_batch(h, phase2(D)))
    D.update(run_batch(h, phase3(D)))
    D["_topo"] = json.loads(h.js(TOPO_JS))
    # オンプレの機器の設定（差分を見る）
    labels = [d["label"] for d in D["_topo"]["devs"]]
    on = {}
    if "R1" in labels and "R1" in extra_devs:
        o = h.run("R1", ["", "enable", "terminal length 0", "show running-config", "disable"])
        on["R1"] = o
    if "DNS1" in labels and "DNS1" in extra_devs:
        o = h.run("DNS1", ["cat /etc/named.conf"])
        on["DNS1"] = o
    D["_onprem"] = on
    return D
