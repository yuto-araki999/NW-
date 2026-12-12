"""AWS 編（お題 139〜149）の構成図（.drawio）を作る。入力は out/awsdump/odai<N>.json（確認項目が通った状態）。
AWS の図の決まりに寄せて、リージョン → VPC → AZ → サブネット → リソースの入れ子で描き、左に社内（オンプレ）を置く。"""
import html, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from gen_parashi_aws import Ctx, L, j, tagd, TITLE, SHORT  # noqa: E402

DUMP = os.path.join(HERE, "out", "awsdump")
OUT = os.path.join(HERE, "out", "drawio_aws")
E = lambda s: html.escape(str(s), quote=True)

ST = {
    "cloud": "rounded=0;whiteSpace=wrap;html=1;fillColor=none;strokeColor=#232F3E;strokeWidth=2;verticalAlign=top;align=left;spacingLeft=10;spacingTop=4;fontSize=13;fontStyle=1;fontColor=#232F3E;",
    "region": "rounded=0;whiteSpace=wrap;html=1;fillColor=none;strokeColor=#00A4A6;dashed=1;verticalAlign=top;align=left;spacingLeft=10;spacingTop=4;fontSize=12;fontColor=#147EBA;",
    "vpc": "rounded=0;whiteSpace=wrap;html=1;fillColor=#FBF8FF;strokeColor=#8C4FFF;strokeWidth=2;verticalAlign=top;align=left;spacingLeft=10;spacingTop=4;fontSize=12;fontStyle=1;fontColor=#8C4FFF;",
    "az": "rounded=0;whiteSpace=wrap;html=1;fillColor=none;strokeColor=#147EBA;dashed=1;verticalAlign=top;align=center;spacingTop=2;fontSize=11;fontColor=#147EBA;",
    "pub": "rounded=0;whiteSpace=wrap;html=1;fillColor=#F2F6E8;strokeColor=#7AA116;verticalAlign=top;align=left;spacingLeft=8;spacingTop=2;fontSize=11;fontColor=#248814;",
    "priv": "rounded=0;whiteSpace=wrap;html=1;fillColor=#E6F6F7;strokeColor=#00A4A6;verticalAlign=top;align=left;spacingLeft=8;spacingTop=2;fontSize=11;fontColor=#147EBA;",
    "onprem": "rounded=1;whiteSpace=wrap;html=1;fillColor=#F5F5F5;strokeColor=#7F8C8D;dashed=1;verticalAlign=top;align=left;spacingLeft=10;spacingTop=4;fontSize=12;fontColor=#33414E;arcSize=4;",
    "svcbox": "rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#AAB7B8;verticalAlign=top;align=left;spacingLeft=8;spacingTop=4;fontSize=10;fontColor=#232F3E;arcSize=6;",
}
RES = {  # 塗り・線（AWS のアイコンの色に合わせる）
    "ec2": ("#FFF2E6", "#ED7100"), "asg": ("#FFF2E6", "#ED7100"), "net": ("#F4EEFF", "#8C4FFF"), "db": ("#FBEAF8", "#C925D1"),
    "st": ("#EEF6E6", "#7AA116"), "dev": ("#EAF2FB", "#4A6FA5"), "inet": ("#FFFFFF", "#5B6B7A"),
}


def rstyle(k, fs=10):
    f, s = RES[k]
    return "rounded=1;whiteSpace=wrap;html=1;fillColor=%s;strokeColor=%s;fontSize=%d;arcSize=12;" % (f, s, fs)


class Page:
    def __init__(s, name):
        s.name, s.cells, s.n = name, [], 2

    def nid(s):
        s.n += 1
        return "c%d" % s.n

    def box(s, x, y, w, h, text, style, raw=None):
        # 値は HTML（html=1）。1 行目を太字、2 行目からは小さく。raw を渡したらそのまま
        if raw is None:
            ls = str(text).split("\n")
            if len(ls) == 1:
                raw = E(ls[0])
            else:
                raw = "<b>%s</b>" % E(ls[0]) + "".join('<br><font style="font-size:9px">%s</font>' % E(l) for l in ls[1:])
        i = s.nid()
        s.cells.append('<mxCell id="%s" value="%s" style="%s" vertex="1" parent="1"><mxGeometry x="%d" y="%d" width="%d" height="%d" as="geometry"/></mxCell>' % (i, E(raw), style, x, y, w, h))
        return i

    def edge(s, a, b, mid="", style="endArrow=none;html=1;strokeColor=#5B6B7A;strokeWidth=1.5;"):
        i = s.nid()
        s.cells.append('<mxCell id="%s" value="%s" style="%s" edge="1" parent="1" source="%s" target="%s"><mxGeometry relative="1" as="geometry"/></mxCell>'
                       % (i, E("<br>".join(E(l) for l in str(mid).split("\n"))), style + "fontSize=10;labelBackgroundColor=#FFFFFF;", a, b))
        return i

    def xml(s, w, h):
        return ('<diagram id="%s" name="%s"><mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="%d" pageHeight="%d" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>%s</root></mxGraphModel></diagram>'
                % (E(s.name), E(s.name), w, h, "".join(s.cells)))


RW, RH, GAP = 150, 46, 10   # リソースの箱
AZW = 520                     # AZ の列の幅


def tier(name):
    return re.sub(r"-(a|c|1a|1c)$", "", name)


def build(no):
    D = json.load(open(os.path.join(DUMP, "odai%d.json" % no)))
    C = Ctx(D)
    pg = Page("お題 %d" % no)
    T = D["_topo"]
    ONP = ("INTERNET", "ATTACKER", "R1", "SW1", "ADMIN", "DNS1", "DX-EqTY2")
    onp = [d for d in T["devs"] if not d.get("aws") and not d.get("ec2") and d["label"] in ONP]
    onl = {d["label"] for d in onp}

    # ---------------- サブネットごとのリソース
    inside = {}

    def put(sid, kind, text):
        inside.setdefault(sid, []).append((kind, text))

    for i in C.inst:
        t = tagd(i)
        if "aws:autoscaling:groupName" in t:
            continue
        put(i.get("SubnetId"), "ec2", "%s\n%s" % (C.n(i["InstanceId"]), i.get("PrivateIpAddress", "")))
    for a in L(D, "asgs", "AutoScalingGroups"):
        subs = [x for x in (a.get("VPCZoneIdentifier") or "").split(",") if x]
        for sid in subs:
            sub_az = next((x["AvailabilityZone"] for x in L(D, "subnets", "Subnets") if x["SubnetId"] == sid), "")
            n = len([x for x in a.get("Instances") or [] if x.get("AvailabilityZone") == sub_az])
            put(sid, "asg", "%s（Auto Scaling）\n%d 台" % (a["AutoScalingGroupName"], n))
    for x in L(D, "nats", "NatGateways"):
        if x.get("State") == "available":
            put(x["SubnetId"], "net", "%s\nNAT ゲートウェイ" % C.n(x["NatGatewayId"]))
    for lb in L(D, "lbs", "LoadBalancers"):
        for z in lb.get("AvailabilityZones") or []:
            put(z["SubnetId"], "net", "%s\nALB" % lb["LoadBalancerName"])
    sng = {g["DBSubnetGroupName"]: g for g in L(D, "dbsng", "DBSubnetGroups")}
    for d in L(D, "dbs", "DBInstances"):
        g = sng.get(j(d, "DBSubnetGroup", "DBSubnetGroupName")) or {}
        for s in g.get("Subnets") or []:
            az = j(s, "SubnetAvailabilityZone", "Name")
            if az == d.get("AvailabilityZone"):
                put(s["SubnetIdentifier"], "db", "%s\nRDS %s" % (d["DBInstanceIdentifier"], "リードレプリカ" if d.get("ReadReplicaSourceDBInstanceIdentifier") else "プライマリ"))
            elif d.get("MultiAZ") and az == d.get("SecondaryAvailabilityZone"):
                put(s["SubnetIdentifier"], "db", "%s\nRDS スタンバイ" % d["DBInstanceIdentifier"])
    for f in L(D, "efs", "FileSystems"):
        for m in L(D, "efsmt:" + f["FileSystemId"], "MountTargets"):
            put(m["SubnetId"], "st", "%s\nマウントターゲット %s" % (C.n(f["FileSystemId"]), m["IpAddress"]))
    ifep = {}
    for e in L(D, "vpces", "VpcEndpoints"):
        if e["VpcEndpointType"] == "Interface":
            for sid in e.get("SubnetIds") or []:
                ifep.setdefault(sid, []).append(e["ServiceName"].split(".")[-1])
    for sid, names in ifep.items():
        put(sid, "net", "IF エンドポイント\n" + "\n".join("・".join(names[i:i + 2]) for i in range(0, len(names), 2)))
    for e in L(D, "rslep", "ResolverEndpoints"):
        for ip in L(D, "rslip:" + e["Id"], "IpAddresses"):
            put(ip["SubnetId"], "net", "%s\nResolver %s" % (e.get("Name") or e["Id"], ip["Ip"]))

    # ---------------- レイアウト：左に社内、右に AWS
    pg.box(20, 10, 1200, 30, "お題 %d %s（構成図：確認項目が通った状態）" % (no, TITLE[no]), "text;html=1;fontSize=16;fontStyle=1;align=left;verticalAlign=middle;")
    ids = {}
    ox, oy = 30, 120
    pos = {"ATTACKER": (ox + 10, oy - 20), "INTERNET": (ox + 10, oy + 70), "R1": (ox + 10, oy + 230), "DX-EqTY2": (ox + 150, oy + 330),
           "SW1": (ox + 10, oy + 360), "ADMIN": (ox - 0, oy + 470), "DNS1": (ox + 140, oy + 470)}
    if "SW1" not in onl:
        pos["ADMIN"] = (ox + 10, oy + 360)
    has_corp = [x for x in ("R1", "SW1", "ADMIN", "DNS1") if x in onl]
    if has_corp:
        ys = [pos[x][1] for x in has_corp]
        pg.box(ox - 15, min(ys) - 35, 300, max(ys) - min(ys) + 110, "社内（本社）", ST["onprem"])
    lab = {"INTERNET": "INTERNET\nインターネット", "R1": "R1\n198.51.100.2（NAT）", "ADMIN": "ADMIN\n192.168.1.10（AWS CLI）", "DNS1": "DNS1\n192.168.1.53",
           "SW1": "SW1", "ATTACKER": "ATTACKER\n203.0.113.66", "DX-EqTY2": "DX-EqTY2\nDirect Connect ロケーション"}
    for d in onp:
        x, y = pos.get(d["label"], (ox + 10, oy + 580))
        ids[d["label"]] = pg.box(x, y, 130, 50, lab.get(d["label"], d["label"]), rstyle("inet" if d["label"] in ("INTERNET", "ATTACKER") else "dev", 10))
    for a, ai, b, bi in T["links"]:
        if a in onl and b in onl:
            pg.edge(ids[a], ids[b])

    # AWS
    vpcs = L(D, "vpcs", "Vpcs")
    tgws = L(D, "tgws", "TransitGateways")
    lane = 220 if tgws or L(D, "dxgw", "directConnectGateways") else 0
    cx, cy = 360, 60
    rx, ry = cx + 20, cy + 40
    vx = rx + 20 + lane
    y = ry + 40
    subs = L(D, "subnets", "Subnets")
    rts = L(D, "rts", "RouteTables")

    def is_public(sid, vpc):
        for r in rts:
            if r["VpcId"] != vpc:
                continue
            assoc = [a.get("SubnetId") for a in r.get("Associations") or []]
            main = any(a.get("Main") for a in r.get("Associations") or [])
            explicit = any(sid in [a.get("SubnetId") for a in x.get("Associations") or []] for x in rts)
            if sid in assoc or (main and not explicit):
                return any((x.get("GatewayId") or "").startswith("igw-") for x in r.get("Routes") or [])
        return False

    vbox = {}
    vright = vx + 600
    for v in vpcs:
        vid = v["VpcId"]
        vs = [s for s in subs if s["VpcId"] == vid]
        azs = sorted({s["AvailabilityZone"] for s in vs}) or ["ap-northeast-1a", "ap-northeast-1c"]
        tiers = {}
        for s in vs:
            tiers.setdefault(tier(C.n(s["SubnetId"])), []).append(s)
        order = sorted(tiers, key=lambda t: min(int(s["CidrBlock"].split(".")[2]) for s in tiers[t]))
        rowh = []
        for t in order:
            mx = max([len(inside.get(s["SubnetId"], [])) for s in tiers[t]] + [0])
            nr = max(1, (mx + 2) // 3)
            rowh.append(34 + nr * (RH + GAP) + 6)
        head = 70
        vh = head + 30 + sum(rowh) + 12 * len(rowh) + 20
        vw = 30 + len(azs) * (AZW + 20)
        vright = max(vright, vx + vw)
        vbox[vid] = pg.box(vx, y, vw, vh, "VPC %s（%s）" % (C.n(vid), v["CidrBlock"]), ST["vpc"])
        # VPC の上の帯：IGW・ゲートウェイ型エンドポイント
        bx = vx + 20
        for g in L(D, "igws", "InternetGateways"):
            if any(a["VpcId"] == vid for a in g.get("Attachments") or []):
                gi = pg.box(bx, y + 28, 150, 36, "%s\nインターネットゲートウェイ" % C.n(g["InternetGatewayId"]), rstyle("net", 9))
                if "INTERNET" in ids:
                    pg.edge(ids["INTERNET"], gi)
                bx += 170
        for e in L(D, "vpces", "VpcEndpoints"):
            if e["VpcId"] == vid and e["VpcEndpointType"] == "Gateway":
                pg.box(bx, y + 28, 170, 36, "%s\nゲートウェイ型エンドポイント（%s）" % (C.n(e["VpcEndpointId"]), e["ServiceName"].split(".")[-1]), rstyle("net", 9))
                bx += 190
        ay = y + head + 4
        for k, az in enumerate(azs):
            ax = vx + 15 + k * (AZW + 20)
            pg.box(ax, ay, AZW, vh - head - 14, "AZ %s" % az, ST["az"])
        sy = ay + 26
        for t, h in zip(order, rowh):
            for s in tiers[t]:
                k = azs.index(s["AvailabilityZone"])
                sx = vx + 25 + k * (AZW + 20)
                pub = is_public(s["SubnetId"], vid)
                pg.box(sx, sy, AZW - 20, h, "%s（%s）%s" % (C.n(s["SubnetId"]), s["CidrBlock"], "　パブリック" if pub else "　プライベート"), ST["pub" if pub else "priv"])
                for n, (kind, text) in enumerate(inside.get(s["SubnetId"], [])):
                    px = sx + 12 + (n % 3) * (RW + GAP)
                    py = sy + 28 + (n // 3) * (RH + GAP)
                    pg.box(px, py, RW, RH, text, rstyle(kind, 9))
            sy += h + 12
        y += vh + 40

    # VPC ピアリング
    for p in L(D, "pcx", "VpcPeeringConnections"):
        a, b = j(p, "RequesterVpcInfo", "VpcId"), j(p, "AccepterVpcInfo", "VpcId")
        if a in vbox and b in vbox and j(p, "Status", "Code") == "active":
            pg.edge(vbox[a], vbox[b], "ピアリング %s" % C.n(p["VpcPeeringConnectionId"]), "endArrow=none;html=1;strokeColor=#8C4FFF;strokeWidth=2;dashed=1;edgeStyle=orthogonalEdgeStyle;")
    # Transit Gateway・VPN・Direct Connect
    ly = ry + 120
    tid = {}
    for t in tgws:
        ti = tid[t["TransitGatewayId"]] = pg.box(rx + 30, ly, 160, 50, "%s\nTransit Gateway（AS %s）" % (C.n(t["TransitGatewayId"]), j(t, "Options", "AmazonSideAsn")), rstyle("net", 9))
        for a in L(D, "tgwatt", "TransitGatewayAttachments"):
            if a["TransitGatewayId"] == t["TransitGatewayId"] and a["ResourceType"] == "vpc" and a.get("ResourceId") in vbox:
                pg.edge(ti, vbox[a["ResourceId"]], "", "endArrow=none;html=1;strokeColor=#8C4FFF;strokeWidth=1.5;edgeStyle=orthogonalEdgeStyle;")
        for v in L(D, "vpns", "VpnConnections"):
            if v.get("TransitGatewayId") == t["TransitGatewayId"] and "R1" in ids:
                n = len(v.get("VgwTelemetry") or [])
                pg.edge(ids["R1"], ti, "Site-to-Site VPN（IPsec ×%d・BGP）\n%s" % (n, C.n(v["CustomerGatewayId"])), "endArrow=none;html=1;strokeColor=#D35400;strokeWidth=1.5;dashed=1;")
        ly += 110
    for g in L(D, "dxgw", "directConnectGateways"):
        gi = pg.box(rx + 30, ly, 160, 50, "%s\nDirect Connect ゲートウェイ（AS %s）" % (g["directConnectGatewayName"], g["amazonSideAsn"]), rstyle("net", 9))
        for v in L(D, "dxvif", "virtualInterfaces"):
            if v.get("directConnectGatewayId") == g["directConnectGatewayId"] and "DX-EqTY2" in ids:
                pg.edge(ids["DX-EqTY2"], gi, "%s（VLAN %s）" % (v["virtualInterfaceName"], v["vlan"]), "endArrow=none;html=1;strokeColor=#2E86C1;strokeWidth=2;")
        for a in L(D, "dxga:" + g["directConnectGatewayName"], "directConnectGatewayAssociations"):
            if j(a, "associatedGateway", "id") in tid:
                pg.edge(gi, tid[j(a, "associatedGateway", "id")], "許可 " + "・".join(p["cidr"] for p in a.get("allowedPrefixesToDirectConnectGateway") or []), "endArrow=none;html=1;strokeColor=#2E86C1;strokeWidth=1.5;")
        ly += 110
    if "R1" in ids and "DX-EqTY2" in ids:
        pg.edge(ids["R1"], ids["DX-EqTY2"], "Gi0/2（専用線）", "endArrow=none;html=1;strokeColor=#2E86C1;strokeWidth=2;")

    # リージョンのサービス
    sv = []
    roles = [r["RoleName"] for r in L(D, "roles", "Roles") if "role:" + r["RoleName"] in D]
    if roles:
        sv.append(("IAM ロール", roles))
    if L(D, "keys", "KeyPairs"):
        sv.append(("キーペア", [k["KeyName"] for k in L(D, "keys", "KeyPairs")]))
    if L(D, "buckets", "Buckets"):
        sv.append(("S3 バケット", [b["Name"] for b in L(D, "buckets", "Buckets")]))
    zl = ["%s（%s）" % (z["Name"].rstrip("."), "プライベート" if j(z, "Config", "PrivateZone") else "パブリック") for z in L(D, "zones", "HostedZones")]
    zl += ["ヘルスチェック " + (h.get("CallerReference") or h["Id"]) for h in L(D, "hcs", "HealthChecks")]
    zl += ["Resolver ルール " + (r.get("Name") or r["Id"]) for r in L(D, "rslrules", "ResolverRules") if r.get("OwnerId") != "Route 53 Resolver"]
    if zl:
        sv.append(("Route 53", zl))
    certs = [c["DomainName"] + "（%s）" % c["Status"] for c in L(D, "certs", "CertificateSummaryList")]
    if certs:
        sv.append(("ACM", certs))
    wl = ["Web ACL %s → %s" % (k[5:], C.ns(L(D, "waclres:" + k[5:], "ResourceArns"))) for k in D if k.startswith("wacl:") and D[k]]
    wl += ["IP セット " + s["Name"] for s in L(D, "ipsets", "IPSets")]
    if wl:
        sv.append(("AWS WAF", wl))
    al = [a["AlarmName"] for a in L(D, "alarms", "MetricAlarms") if not a["AlarmName"].startswith("TargetTracking-")]
    lg = [g["logGroupName"] for g in L(D, "loggroups", "logGroups")]
    if al or lg:
        sv.append(("CloudWatch", ["アラーム " + a for a in al] + ["ロググループ " + g for g in lg]))
    tp = ["%s → %s" % (t["TopicArn"].split(":")[-1], "・".join(s["Endpoint"] for s in L(D, "subs", "Subscriptions") if s["TopicArn"] == t["TopicArn"])) for t in L(D, "topics", "Topics")]
    if tp:
        sv.append(("SNS", tp))
    tl = [t["Name"] + " → s3://" + t["S3BucketName"] for t in L(D, "trails", "trailList")] + ["フローログ（%s）" % C.n(f["ResourceId"]) for f in L(D, "flows", "FlowLogs")]
    if tl:
        sv.append(("CloudTrail・フローログ", tl))
    sl = ["パラメータ " + p["Name"] for p in L(D, "params", "Parameters")]
    mn = L(D, "ssminfo", "InstanceInformationList")
    if mn and (sl or no == 145):
        sl.append("マネージドノード %d 台" % len(mn))
    if sl:
        sv.append(("Systems Manager", sl))
    ef = ["%s（%s）" % (f.get("Name") or f["FileSystemId"], f.get("ThroughputMode")) for f in L(D, "efs", "FileSystems")]
    if ef:
        sv.append(("Amazon EFS", ef))
    bl = [v["BackupVaultName"] for v in L(D, "vaults", "BackupVaultList") if v["BackupVaultName"] != "Default"] + [p["BackupPlanName"] for p in L(D, "plans", "BackupPlansList")]
    if bl:
        sv.append(("AWS Backup", ["ボールト・プラン " + "・".join(bl)]))
    st = ["%s（%s）" % (s["StackName"], s["StackStatus"]) for s in L(D, "stacks", "Stacks")]
    if st:
        sv.append(("CloudFormation", st))
    vmax = vright
    sx, sy0 = vmax + 40, ry + 40
    sy = sy0
    for title, lines in sv:
        h = 26 + 15 * len(lines)
        pg.box(sx, sy, 300, h, "", ST["svcbox"], raw="<b>%s</b><br>%s" % (E(title), "<br>".join(E(x) for x in lines)))
        sy += h + 12
    rw = sx + 300 + 20 - rx if sv else vmax + 20 - rx
    bottom = max(y, sy) + 10
    pg.box(cx, cy, rw + 40, bottom - cy + 20, "AWS クラウド（アカウント 123456789012）", ST["cloud"])
    pg.box(rx, ry, rw, bottom - ry, "東京リージョン ap-northeast-1", ST["region"])
    # 外枠は先に描きたいので、最後の 2 つを先頭へ
    pg.cells = pg.cells[-2:] + pg.cells[:-2]
    # 凡例
    lx, ly2 = 20, bottom + 50
    for k, t in (("ec2", "EC2・Auto Scaling"), ("net", "ネットワーク（ALB・NAT・エンドポイント・TGW）"), ("db", "RDS"), ("st", "EFS"), ("dev", "社内の機器")):
        pg.box(lx, ly2, 200 if len(t) > 12 else 150, 30, t, rstyle(k, 10))
        lx += (200 if len(t) > 12 else 150) + 15
    pg.box(lx, ly2, 150, 30, "パブリックサブネット", ST["pub"].replace("verticalAlign=top", "verticalAlign=middle"))
    pg.box(lx + 165, ly2, 160, 30, "プライベートサブネット", ST["priv"].replace("verticalAlign=top", "verticalAlign=middle"))
    W, H = max(rx + rw + 60, 1400), ly2 + 60
    os.makedirs(OUT, exist_ok=True)
    fn = os.path.join(OUT, "お題%d_%s.drawio" % (no, SHORT[no]))
    open(fn, "w", encoding="utf8").write('<mxfile host="app.diagrams.net" type="device">%s</mxfile>' % pg.xml(W, H))
    return fn, W, H


if __name__ == "__main__":
    for n in [int(x) for x in sys.argv[1:]] or range(139, 150):
        print(build(n))
