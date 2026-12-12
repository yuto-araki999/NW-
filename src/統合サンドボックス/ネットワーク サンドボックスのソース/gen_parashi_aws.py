"""AWS 編（お題 139〜149）のパラメータシートを作る。
入力：out/awsdump/odai<N>.json（確認項目が通った状態）と odai<N>.init.json（テンプレートを開いた直後）。
どちらも awsdump.py が ADMIN の AWS CLI の describe／list／get の出力を集めたもの。
出力：out/parashi/お題<N>_<短い名前>/お題<N>_<短い名前>_AWS.xlsx と out/parashi/index_rows_aws.json"""
import base64, json, os, re, sys
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from gen_parashi import sheet, FONT, F_COVER, BORDER, TODAY, NONE  # noqa: E402

DUMP = os.path.join(HERE, "out", "awsdump")
OUT = os.path.join(HERE, "out", "parashi")
TITLE = {139: "VPC の設計と EC2", 140: "ALB と Auto Scaling", 141: "RDS（Multi-AZ）", 142: "S3 と IAM", 143: "Route 53",
         144: "監視とログ（CloudWatch・SNS・VPC フローログ・CloudTrail）", 145: "Systems Manager", 146: "VPC 間と社内の接続",
         147: "ACM・HTTPS・AWS WAF", 148: "Amazon EFS と AWS Backup", 149: "AWS CloudFormation"}
SHORT = {139: "VPC設計とEC2", 140: "ALBとAutoScaling", 141: "RDS", 142: "S3とIAM", 143: "Route53", 144: "監視とログ", 145: "SystemsManager",
         146: "VPC間と社内の接続", 147: "ACM・HTTPS・WAF", 148: "EFSとAWSBackup", 149: "CloudFormation"}
AMI = {"ami-0a6fd4c92fc6ed7d5": "Amazon Linux 2023（al2023-ami-2023.6.20241121.0-kernel-6.1-x86_64）"}
# describe では読めない値（作成のときに指定したもの）
PASSWORDS = {"minato-db": "Minato#DB2026", "minato-pg": "Minato#PG2026"}
AWS_POL = "arn:aws:iam::aws:policy/"


def j(o, *path):
    for p in path:
        if o is None:
            return None
        o = o.get(p) if isinstance(o, dict) else None
    return o


def L(o, *path):
    return j(o, *path) or []


def tagd(o):
    t = o.get("Tags") or o.get("tags") or []
    if isinstance(t, dict):
        return t
    return {x.get("Key", x.get("key")): x.get("Value", x.get("value")) for x in t}


def pj(doc):
    if isinstance(doc, str):
        try:
            doc = json.loads(doc)
        except Exception:
            return doc
    return json.dumps(doc, ensure_ascii=False, indent=1)


def yn(b):
    return "有効" if b else "無効"


def short_arn(a):
    return a.split(":")[-1].split("/")[-1] if a else ""


class Ctx:
    def __init__(s, D):
        s.D = D
        s.name = {}
        for v in L(D, "vpcs", "Vpcs"):
            s.name[v["VpcId"]] = tagd(v).get("Name") or v["VpcId"]
        for x in L(D, "subnets", "Subnets"):
            s.name[x["SubnetId"]] = tagd(x).get("Name") or x["SubnetId"]
        for x in L(D, "sgs", "SecurityGroups"):
            s.name[x["GroupId"]] = x["GroupName"]
        for x in L(D, "igws", "InternetGateways"):
            s.name[x["InternetGatewayId"]] = tagd(x).get("Name") or x["InternetGatewayId"]
        for x in L(D, "nats", "NatGateways"):
            s.name[x["NatGatewayId"]] = tagd(x).get("Name") or x["NatGatewayId"]
            for a in x.get("NatGatewayAddresses") or []:
                s.name[a.get("NetworkInterfaceId")] = "NAT ゲートウェイ " + s.name[x["NatGatewayId"]]
        for x in L(D, "vpces", "VpcEndpoints"):
            s.name[x["VpcEndpointId"]] = tagd(x).get("Name") or x["VpcEndpointId"]
        s.inst = [i for r in L(D, "inst", "Reservations") for i in r.get("Instances", []) if j(i, "State", "Name") != "terminated"]
        for i in s.inst:
            s.name[i["InstanceId"]] = tagd(i).get("Name") or i["InstanceId"]
        for x in L(D, "eips", "Addresses"):
            s.name[x["AllocationId"]] = tagd(x).get("Name") or x["PublicIp"]
        for x in L(D, "pcx", "VpcPeeringConnections"):
            s.name[x["VpcPeeringConnectionId"]] = tagd(x).get("Name") or x["VpcPeeringConnectionId"]
        for x in L(D, "tgws", "TransitGateways"):
            s.name[x["TransitGatewayId"]] = tagd(x).get("Name") or x["TransitGatewayId"]
        for x in L(D, "tgwrts", "TransitGatewayRouteTables"):
            s.name[x["TransitGatewayRouteTableId"]] = tagd(x).get("Name") or x["TransitGatewayRouteTableId"]
        for x in L(D, "cgws", "CustomerGateways"):
            s.name[x["CustomerGatewayId"]] = tagd(x).get("Name") or x["CustomerGatewayId"]
        for x in L(D, "vpns", "VpnConnections"):
            s.name[x["VpnConnectionId"]] = tagd(x).get("Name") or "VPN（%s）" % s.name.get(x["CustomerGatewayId"], x["CustomerGatewayId"])
        for x in L(D, "vgws", "VpnGateways"):
            s.name[x["VpnGatewayId"]] = tagd(x).get("Name") or x["VpnGatewayId"]
        for x in L(D, "dxgw", "directConnectGateways"):
            s.name[x["directConnectGatewayId"]] = x["directConnectGatewayName"]
        for x in L(D, "rts", "RouteTables"):
            nm = tagd(x).get("Name")
            if not nm:
                nm = "（メイン：%s）" % s.name.get(x["VpcId"], x["VpcId"]) if any(a.get("Main") for a in x.get("Associations") or []) else x["RouteTableId"]
            s.name[x["RouteTableId"]] = nm
        for x in L(D, "nacls", "NetworkAcls"):
            s.name[x["NetworkAclId"]] = tagd(x).get("Name") or ("（既定：%s）" % s.name.get(x["VpcId"], x["VpcId"]) if x.get("IsDefault") else x["NetworkAclId"])
        for x in L(D, "tgwatt", "TransitGatewayAttachments"):
            nm = tagd(x).get("Name")
            rt = x.get("ResourceType")
            what = {"vpc": "VPC", "vpn": "VPN", "direct-connect-gateway": "DX ゲートウェイ", "peering": "ピアリング"}.get(rt, rt)
            res = s.n(x.get("ResourceId"))
            s.name[x["TransitGatewayAttachmentId"]] = "%s（%s：%s）" % (nm, what, res) if nm and nm != res else "%s：%s" % (what, res)
        for x in L(D, "lbs", "LoadBalancers"):
            s.name[x["LoadBalancerArn"]] = x["LoadBalancerName"]
        for x in L(D, "tgs", "TargetGroups"):
            s.name[x["TargetGroupArn"]] = x["TargetGroupName"]
        for x in L(D, "certs", "CertificateSummaryList"):
            s.name[x["CertificateArn"]] = "ACM の証明書 " + x["DomainName"]
        for x in L(D, "ipsets", "IPSets"):
            s.name[x["ARN"]] = x["Name"]
        for x in L(D, "topics", "Topics"):
            s.name[x["TopicArn"]] = "SNS " + short_arn(x["TopicArn"])
        for x in L(D, "efs", "FileSystems"):
            s.name[x["FileSystemId"]] = x.get("Name") or x["FileSystemId"]
        for x in L(D, "rslep", "ResolverEndpoints"):
            s.name[x["Id"]] = x.get("Name") or x["Id"]
        s.rolenames = {r["Arn"]: r["RoleName"] for r in L(D, "roles", "Roles")}

    def n(s, i):
        if i is None:
            return ""
        return s.name.get(i, i)

    def ns(s, ids):
        return "・".join(s.n(i) for i in ids or [])


# ------------------------------------------------------------------ 表の形の行
def proto(p):
    return {"-1": "すべて", "6": "TCP", "17": "UDP", "1": "ICMP", "tcp": "TCP", "udp": "UDP", "icmp": "ICMP"}.get(str(p), str(p))


def ports(f, t):
    if f in (None, -1) and t in (None, -1):
        return "すべて"
    return str(f) if f == t else "%s-%s" % (f, t)


def s_vpc(C):
    rows = []
    for v in L(C.D, "vpcs", "Vpcs"):
        vid = v["VpcId"]
        rows.append([C.n(vid), v["CidrBlock"], yn(j(C.D, "vpcdnss:" + vid, "EnableDnsSupport", "Value")),
                     yn(j(C.D, "vpcdns:" + vid, "EnableDnsHostnames", "Value")), vid])
    return ("可変_VPC", "VPC の CIDR と DNS の設定", ["VPC", "IPv4 CIDR", "DNS 解決", "DNS ホスト名", "ID（参考）"], 1, 1, rows)


def rt_of(C, sid, vpc):
    main = None
    for r in L(C.D, "rts", "RouteTables"):
        for a in r.get("Associations") or []:
            if a.get("SubnetId") == sid:
                return C.n(r["RouteTableId"])
            if a.get("Main") and r["VpcId"] == vpc:
                main = C.n(r["RouteTableId"])
    return main or ""


def acl_of(C, sid):
    for a in L(C.D, "nacls", "NetworkAcls"):
        for x in a.get("Associations") or []:
            if x.get("SubnetId") == sid:
                return C.n(a["NetworkAclId"])
    return ""


def s_subnet(C):
    rows = []
    for x in L(C.D, "subnets", "Subnets"):
        rows.append([C.n(x["SubnetId"]), C.n(x["VpcId"]), x["AvailabilityZone"], x["CidrBlock"], "はい" if x.get("MapPublicIpOnLaunch") else "いいえ",
                     rt_of(C, x["SubnetId"], x["VpcId"]), acl_of(C, x["SubnetId"]), x["SubnetId"]])
    rows.sort(key=lambda r: (r[1], r[3]))
    return ("可変_サブネット", "サブネットの AZ・CIDR と、使うルートテーブル・ネットワーク ACL",
            ["サブネット", "VPC", "AZ", "IPv4 CIDR", "パブリック IPv4 の自動割り当て", "ルートテーブル", "ネットワーク ACL", "ID（参考）"], 1, 1, rows)


def route_target(C, r):
    for k in ("GatewayId", "NatGatewayId", "VpcPeeringConnectionId", "TransitGatewayId", "NetworkInterfaceId", "InstanceId", "VpcEndpointId"):
        if r.get(k):
            v = r[k]
            if v == "local":
                return "local"
            label = {"NatGatewayId": "NAT ゲートウェイ ", "VpcPeeringConnectionId": "ピアリング ", "TransitGatewayId": "Transit Gateway "}.get(k, "")
            if k == "GatewayId" and v.startswith("vpce-"):
                label = "エンドポイント "
            elif k == "GatewayId" and v.startswith("igw-"):
                label = "インターネットゲートウェイ "
            elif k == "GatewayId" and v.startswith("vgw-"):
                label = "仮想プライベートゲートウェイ "
            return label + C.n(v)
    return "?"


def canonical_main(r):
    return all(x.get("GatewayId") == "local" for x in r.get("Routes") or []) and all(a.get("Main") for a in r.get("Associations") or [])


def s_rt(C):
    rows = []
    for r in L(C.D, "rts", "RouteTables"):
        if canonical_main(r):
            continue
        nm, vpc = C.n(r["RouteTableId"]), C.n(r["VpcId"])
        for x in r.get("Routes") or []:
            dst = x.get("DestinationCidrBlock") or x.get("DestinationPrefixListId") or x.get("DestinationIpv6CidrBlock")
            if x.get("DestinationPrefixListId"):
                dst += "（S3 のプレフィックスリスト）"
            tgt = route_target(C, x)
            if x.get("Origin") == "EnableVgwRoutePropagation":
                tgt += "（伝播）"
            rows.append([nm, vpc, "ルート", dst, tgt])
        for a in r.get("Associations") or []:
            if a.get("SubnetId"):
                rows.append([nm, vpc, "サブネットの関連付け", C.n(a["SubnetId"]), "明示的に関連付け"])
            elif a.get("GatewayId"):
                rows.append([nm, vpc, "ゲートウェイの関連付け", C.n(a["GatewayId"]), "エッジの関連付け"])
            elif a.get("Main"):
                rows.append([nm, vpc, "メインルートテーブル", "（明示的な関連付けのないサブネット）", "はい"])
        for p in r.get("PropagatingVgws") or []:
            rows.append([nm, vpc, "ルートの伝播", C.n(p.get("GatewayId")), "有効"])
    return ("可変_ルートテーブル", "ルートテーブルのルート（送信先 → ターゲット）と、関連付けるサブネット",
            ["ルートテーブル", "VPC", "種類", "送信先・サブネット", "ターゲット・設定"], 4, 2, rows)


def default_acl(a):
    e = sorted((x["Egress"], x["RuleNumber"], x["RuleAction"], x["Protocol"], x.get("CidrBlock")) for x in a.get("Entries") or [])
    return e == sorted([(True, 100, "allow", "-1", "0.0.0.0/0"), (True, 32767, "deny", "-1", "0.0.0.0/0"),
                        (False, 100, "allow", "-1", "0.0.0.0/0"), (False, 32767, "deny", "-1", "0.0.0.0/0")])


def s_nacl(C):
    rows = []
    for a in L(C.D, "nacls", "NetworkAcls"):
        if a.get("IsDefault") and default_acl(a):
            continue
        nm, vpc = C.n(a["NetworkAclId"]), C.n(a["VpcId"])
        for e in sorted(a.get("Entries") or [], key=lambda e: (e["Egress"], e["RuleNumber"])):
            if e["RuleNumber"] == 32767:
                continue
            pr = e.get("PortRange")
            rows.append([nm, vpc, "アウトバウンド" if e["Egress"] else "インバウンド", str(e["RuleNumber"]), proto(e["Protocol"]),
                         ports(pr["From"], pr["To"]) if pr else "すべて", e.get("CidrBlock") or e.get("Ipv6CidrBlock"), "許可" if e["RuleAction"] == "allow" else "拒否"])
        for x in a.get("Associations") or []:
            rows.append([nm, vpc, "サブネットの関連付け", C.n(x["SubnetId"]), NONE, NONE, NONE, NONE])
    return ("可変_NACL", "ネットワーク ACL のルール（番号の小さい順に評価。* の拒否は載せていません）と関連付け",
            ["ネットワーク ACL", "VPC", "方向", "ルール番号・サブネット", "プロトコル", "ポート範囲", "送信元・送信先", "許可・拒否"], 4, 2, rows)


def sg_rows(C, g):
    out = []
    for d, key in (("インバウンド", "IpPermissions"), ("アウトバウンド", "IpPermissionsEgress")):
        for p in g.get(key) or []:
            pr, pt = proto(p.get("IpProtocol")), ports(p.get("FromPort"), p.get("ToPort"))
            for r in p.get("IpRanges") or []:
                out.append((d, pr, pt, r["CidrIp"], r.get("Description") or ""))
            for r in p.get("UserIdGroupPairs") or []:
                out.append((d, pr, pt, "SG " + C.n(r["GroupId"]), r.get("Description") or ""))
            for r in p.get("PrefixListIds") or []:
                out.append((d, pr, pt, r["PrefixListId"], r.get("Description") or ""))
    return out


def s_sg(C):
    rows = []
    for g in L(C.D, "sgs", "SecurityGroups"):
        rr = sg_rows(C, g)
        if g["GroupName"] == "default" and sorted(x[:4] for x in rr) == sorted([("インバウンド", "すべて", "すべて", "SG default"), ("アウトバウンド", "すべて", "すべて", "0.0.0.0/0")]):
            continue
        nm, vpc = g["GroupName"], C.n(g.get("VpcId"))
        rows.append([nm, vpc, "（グループの説明）", NONE, NONE, g.get("Description") or "", g["GroupId"]])
        for d, pr, pt, src, desc in rr:
            rows.append([nm, vpc, d, pr, pt, src, desc or NONE])
    return ("可変_SG", "セキュリティグループのルール（許可だけ。戻りは自動で通る）",
            ["セキュリティグループ", "VPC", "方向", "プロトコル", "ポート範囲", "送信元・送信先", "説明・ID（参考）"], 6, 2, rows)


def s_keys(C):
    rows = [[k["KeyName"], k.get("KeyType", "rsa"), k.get("KeyFingerprint", ""), k.get("KeyPairId", "")] for k in L(C.D, "keys", "KeyPairs")]
    return ("可変_キーペア", "EC2 のキーペア（秘密鍵は作成のときに一度だけ受け取る）", ["キーペア", "種類", "フィンガープリント（参考）", "ID（参考）"], 1, 1, rows)


def topo_ec2(C, iid):
    for d in C.D["_topo"]["devs"]:
        if d.get("ec2") and d["ec2"].get("id") == iid:
            return d["ec2"]
    return {}


def prof_of(C, iid):
    for a in L(C.D, "ipassoc", "IamInstanceProfileAssociations"):
        if a["InstanceId"] == iid and a.get("State") == "associated":
            return short_arn(j(a, "IamInstanceProfile", "Arn"))
    return short_arn(j(next((i for i in C.inst if i["InstanceId"] == iid), {}), "IamInstanceProfile", "Arn")) or NONE


def s_ec2(C):
    rows = []
    eip = {x.get("InstanceId"): x for x in L(C.D, "eips", "Addresses") if x.get("InstanceId")}
    for i in C.inst:
        t = tagd(i)
        if "aws:autoscaling:groupName" in t or "aws:cloudformation:stack-name" in t:
            continue
        iid = i["InstanceId"]
        e = topo_ec2(C, iid)
        pub = NONE
        if iid in eip:
            pub = "Elastic IP %s" % C.n(eip[iid]["AllocationId"])
        elif i.get("PublicIpAddress"):
            pub = "自動割り当て"
        ud = (e.get("ud") or "").strip() or NONE
        rows.append([C.n(iid), AMI.get(i["ImageId"], i["ImageId"]), i["InstanceType"], "%s（%s）" % (C.n(i.get("SubnetId")), j(i, "Placement", "AvailabilityZone")),
                     i.get("PrivateIpAddress", ""), pub, "・".join(g["GroupName"] for g in i.get("SecurityGroups") or []), i.get("KeyName") or NONE,
                     prof_of(C, iid), "必須（IMDSv2 だけ）" if j(i, "MetadataOptions", "HttpTokens") == "required" else "任意（v1 も可）",
                     "有効" if e.get("term") else "無効", ud, iid])
    return ("可変_EC2", "EC2 インスタンス（Auto Scaling と CloudFormation が作るものは、それぞれのシート）",
            ["名前", "AMI", "インスタンスタイプ", "サブネット（AZ）", "プライベート IP", "パブリック IP", "SG", "キーペア", "インスタンスプロファイル",
             "メタデータ（HttpTokens）", "終了保護", "ユーザーデータ", "ID（参考）"], 1, 1, rows)


# ------------------------------------------------------------------ 項目と値の形（リソース・名前・項目・設定値）
KV_HEAD = ["リソース", "名前", "項目", "設定値"]


def s_gw(C):
    rows = []
    for x in L(C.D, "igws", "InternetGateways"):
        rows.append(["インターネットゲートウェイ", C.n(x["InternetGatewayId"]), "アタッチする VPC", C.ns(a["VpcId"] for a in x.get("Attachments") or [])])
    for x in L(C.D, "eips", "Addresses"):
        nm = C.n(x["AllocationId"])
        rows.append(["Elastic IP", nm, "パブリック IP（参考）", x["PublicIp"]])
        tgt = C.n(x.get("InstanceId")) if x.get("InstanceId") else C.n(x.get("NetworkInterfaceId")) if x.get("NetworkInterfaceId") else "（関連付けなし）"
        rows.append(["Elastic IP", nm, "関連付け先", tgt])
    for x in L(C.D, "nats", "NatGateways"):
        if x.get("State") in ("deleted", "deleting"):
            continue
        nm = C.n(x["NatGatewayId"])
        rows.append(["NAT ゲートウェイ", nm, "サブネット", C.n(x["SubnetId"])])
        rows.append(["NAT ゲートウェイ", nm, "接続タイプ", x.get("ConnectivityType", "public")])
        rows.append(["NAT ゲートウェイ", nm, "Elastic IP", C.ns(a.get("AllocationId") for a in x.get("NatGatewayAddresses") or [])])
    for x in L(C.D, "vpces", "VpcEndpoints"):
        nm = C.n(x["VpcEndpointId"])
        rows.append(["VPC エンドポイント", nm, "サービス", x["ServiceName"]])
        rows.append(["VPC エンドポイント", nm, "タイプ", {"Gateway": "ゲートウェイ", "Interface": "インターフェイス"}.get(x["VpcEndpointType"], x["VpcEndpointType"])])
        rows.append(["VPC エンドポイント", nm, "VPC", C.n(x["VpcId"])])
        if x["VpcEndpointType"] == "Gateway":
            rows.append(["VPC エンドポイント", nm, "ルートテーブル", C.ns(x.get("RouteTableIds"))])
        else:
            rows.append(["VPC エンドポイント", nm, "サブネット", C.ns(x.get("SubnetIds"))])
            rows.append(["VPC エンドポイント", nm, "SG", "・".join(g.get("GroupName") or C.n(g.get("GroupId")) for g in x.get("Groups") or [])])
            rows.append(["VPC エンドポイント", nm, "プライベート DNS", yn(x.get("PrivateDnsEnabled"))])
        pol = x.get("PolicyDocument")
        if pol and json.loads(pol).get("Statement") != [{"Effect": "Allow", "Principal": "*", "Action": "*", "Resource": "*"}]:
            rows.append(["VPC エンドポイント", nm, "エンドポイントのポリシー", pj(pol)])
        elif pol:
            rows.append(["VPC エンドポイント", nm, "エンドポイントのポリシー", "フルアクセス（既定）"])
    return ("可変_ゲートウェイ", "インターネットゲートウェイ・Elastic IP・NAT ゲートウェイ・VPC エンドポイント", KV_HEAD, 3, 2, rows)


def s_iam(C):
    rows = []
    D = C.D
    prof = {}
    for p in L(D, "profiles", "InstanceProfiles"):
        for r in p.get("Roles") or []:
            prof.setdefault(r["RoleName"], []).append(p["InstanceProfileName"])
    for r in L(D, "roles", "Roles"):
        n = r["RoleName"]
        if "role:" + n not in D:
            continue
        doc = j(D, "role:" + n, "Role", "AssumeRolePolicyDocument") or {}
        pr = []
        for st in doc.get("Statement") or []:
            p = st.get("Principal") or {}
            for k in ("Service", "AWS", "Federated"):
                v = p.get(k)
                for x in ([v] if isinstance(v, str) else v or []):
                    pr.append(x)
        rows.append(["ロール", n, "信頼ポリシー（引き受けられるもの）", "・".join(pr)])
        aw = [p["PolicyName"] for p in L(D, "rolepol:" + n, "AttachedPolicies") if p["PolicyArn"].startswith(AWS_POL)]
        cu = [p["PolicyName"] for p in L(D, "rolepol:" + n, "AttachedPolicies") if not p["PolicyArn"].startswith(AWS_POL)]
        rows.append(["ロール", n, "AWS 管理ポリシー", "・".join(aw) or NONE])
        if cu:
            rows.append(["ロール", n, "カスタマー管理ポリシー", "・".join(cu)])
        for k, v in D.items():
            if k.startswith("roleinlp:%s:" % n) and v:
                rows.append(["ロール", n, "インラインポリシー " + v["PolicyName"], pj(v["PolicyDocument"])])
        if prof.get(n):
            rows.append(["ロール", n, "インスタンスプロファイル", "・".join(prof[n])])
    for p in L(D, "policies", "Policies"):
        doc = j(D, "polver:" + p["PolicyName"], "PolicyVersion", "Document")
        rows.append(["ポリシー（カスタマー管理）", p["PolicyName"], "ポリシーの中身", pj(doc) if doc else ""])
    for g in L(D, "groups", "Groups"):
        n = g["GroupName"]
        rows.append(["ユーザーグループ", n, "ポリシー", "・".join(p["PolicyName"] for p in L(D, "grppol:" + n, "AttachedPolicies")) or NONE])
    for u in L(D, "users", "Users"):
        n = u["UserName"]
        rows.append(["ユーザー", n, "グループ", "・".join(g["GroupName"] for g in L(D, "usergrp:" + n, "Groups")) or NONE])
        rows.append(["ユーザー", n, "ポリシー（直接）", "・".join(p["PolicyName"] for p in L(D, "userpol:" + n, "AttachedPolicies")) or NONE])
        for k, v in D.items():
            if k.startswith("userinlp:%s:" % n) and v:
                rows.append(["ユーザー", n, "インラインポリシー " + v["PolicyName"], pj(v["PolicyDocument"])])
    return ("可変_IAM", "IAM のロール（信頼ポリシーと付けるポリシー）・ポリシー・グループ・ユーザー", KV_HEAD, 3, 2, rows)


def act_text(C, a):
    t = a["Type"]
    if t == "forward":
        tgs = [x["TargetGroupArn"] for x in j(a, "ForwardConfig", "TargetGroups") or []] or [a.get("TargetGroupArn")]
        return "転送 → ターゲットグループ " + C.ns(tgs)
    if t == "redirect":
        r = a.get("RedirectConfig") or {}
        return "リダイレクト → %s:%s（%s）" % (r.get("Protocol"), r.get("Port"), r.get("StatusCode"))
    if t == "fixed-response":
        r = a.get("FixedResponseConfig") or {}
        return "固定レスポンス %s %s「%s」" % (r.get("StatusCode"), r.get("ContentType"), r.get("MessageBody", ""))
    return t


def s_elb(C):
    rows, D = [], C.D
    for lb in L(D, "lbs", "LoadBalancers"):
        n = lb["LoadBalancerName"]
        rows.append(["ロードバランサー", n, "種類・スキーム", "Application Load Balancer・%s" % ("インターネット向け" if lb["Scheme"] == "internet-facing" else "内部")])
        rows.append(["ロードバランサー", n, "VPC・サブネット", "%s：%s" % (C.n(lb["VpcId"]), C.ns(z["SubnetId"] for z in lb.get("AvailabilityZones") or []))])
        rows.append(["ロードバランサー", n, "SG", C.ns(lb.get("SecurityGroups"))])
        rows.append(["ロードバランサー", n, "DNS 名（参考）", lb["DNSName"]])
        for a in L(D, "lbattr:" + n, "Attributes"):
            if a["Key"] == "deletion_protection.enabled":
                rows.append(["ロードバランサー", n, "削除保護", yn(a["Value"] == "true")])
        for l in L(D, "lsn:" + n, "Listeners"):
            ln = "%s %s:%s" % (n, l["Protocol"], l["Port"])
            rows.append(["リスナー", ln, "デフォルトアクション", " ／ ".join(act_text(C, a) for a in l.get("DefaultActions") or [])])
            if l.get("Certificates"):
                rows.append(["リスナー", ln, "証明書", C.ns(c["CertificateArn"] for c in l["Certificates"])])
            if l.get("SslPolicy"):
                rows.append(["リスナー", ln, "セキュリティポリシー", l["SslPolicy"]])
            for r in L(D, "rules:%s:%s" % (n, l["Port"]), "Rules"):
                if r.get("IsDefault"):
                    continue
                cond = "・".join("%s %s" % ({"path-pattern": "パス", "host-header": "ホスト"}.get(c["Field"], c["Field"]), ",".join(c.get("Values") or [])) for c in r.get("Conditions") or [])
                rows.append(["リスナーのルール", "%s 優先度 %s" % (ln, r["Priority"]), "条件 → アクション", "%s → %s" % (cond, " ／ ".join(act_text(C, a) for a in r.get("Actions") or []))])
    for tg in L(D, "tgs", "TargetGroups"):
        n = tg["TargetGroupName"]
        rows.append(["ターゲットグループ", n, "プロトコル:ポート", "%s:%s" % (tg["Protocol"], tg["Port"])])
        rows.append(["ターゲットグループ", n, "ターゲットの種類・VPC", "%s・%s" % (tg.get("TargetType"), C.n(tg.get("VpcId")))])
        rows.append(["ターゲットグループ", n, "ヘルスチェック", "%s %s、間隔 %s 秒、タイムアウト %s 秒、正常 %s 回、異常 %s 回、成功コード %s" % (
            tg.get("HealthCheckProtocol"), tg.get("HealthCheckPath"), tg.get("HealthCheckIntervalSeconds"), tg.get("HealthCheckTimeoutSeconds"),
            tg.get("HealthyThresholdCount"), tg.get("UnhealthyThresholdCount"), j(tg, "Matcher", "HttpCode"))])
        asg_ids = {i["InstanceId"] for a in L(D, "asgs", "AutoScalingGroups") for i in a.get("Instances") or []}
        fixed = [h["Target"]["Id"] for h in L(D, "tgh:" + n, "TargetHealthDescriptions") if h["Target"]["Id"] not in asg_ids]
        tgt = C.ns(fixed) if fixed else "（Auto Scaling グループが登録する）" if any(tg["TargetGroupArn"] in a.get("TargetGroupARNs", []) for a in L(D, "asgs", "AutoScalingGroups")) else NONE
        rows.append(["ターゲットグループ", n, "ターゲット", tgt])
    return ("可変_ELB", "ALB・リスナー・ルール・ターゲットグループ", KV_HEAD, 3, 2, rows)


def ud_text(b):
    try:
        return base64.b64decode(b).decode("utf8").strip()
    except Exception:
        return b


def s_asg(C):
    rows, D = [], C.D
    for lt in L(D, "lts", "LaunchTemplates"):
        n = lt["LaunchTemplateName"]
        v = (L(D, "ltv:" + n, "LaunchTemplateVersions") or [{}])[0]
        d = v.get("LaunchTemplateData") or {}
        rows.append(["起動テンプレート", n, "バージョン（既定）", str(v.get("VersionNumber", lt.get("DefaultVersionNumber"))) + ("（%s）" % v["VersionDescription"] if v.get("VersionDescription") else "")])
        rows.append(["起動テンプレート", n, "AMI", AMI.get(d.get("ImageId"), d.get("ImageId"))])
        rows.append(["起動テンプレート", n, "インスタンスタイプ", d.get("InstanceType", NONE)])
        rows.append(["起動テンプレート", n, "キーペア", d.get("KeyName", NONE)])
        rows.append(["起動テンプレート", n, "SG", C.ns(d.get("SecurityGroupIds"))])
        rows.append(["起動テンプレート", n, "インスタンスプロファイル", j(d, "IamInstanceProfile", "Name") or short_arn(j(d, "IamInstanceProfile", "Arn")) or NONE])
        rows.append(["起動テンプレート", n, "メタデータ（HttpTokens）", j(d, "MetadataOptions", "HttpTokens") or NONE])
        tg = ["%s=%s" % (t["Key"], t["Value"]) for ts in d.get("TagSpecifications") or [] for t in ts.get("Tags") or []]
        if tg:
            rows.append(["起動テンプレート", n, "タグ（インスタンス）", "・".join(tg)])
        if d.get("UserData"):
            rows.append(["起動テンプレート", n, "ユーザーデータ（base64 を戻したもの）", ud_text(d["UserData"])])
    for a in L(D, "asgs", "AutoScalingGroups"):
        n = a["AutoScalingGroupName"]
        lt = a.get("LaunchTemplate") or {}
        rows.append(["Auto Scaling グループ", n, "起動テンプレート", "%s（%s）" % (lt.get("LaunchTemplateName"), lt.get("Version"))])
        rows.append(["Auto Scaling グループ", n, "サブネット", C.ns((a.get("VPCZoneIdentifier") or "").split(","))])
        rows.append(["Auto Scaling グループ", n, "最小・最大・希望", "%s・%s・%s" % (a["MinSize"], a["MaxSize"], a["DesiredCapacity"])])
        rows.append(["Auto Scaling グループ", n, "ターゲットグループ", C.ns(a.get("TargetGroupARNs")) or NONE])
        rows.append(["Auto Scaling グループ", n, "ヘルスチェック・猶予", "%s・%s 秒" % (a.get("HealthCheckType"), a.get("HealthCheckGracePeriod"))])
    for p in L(D, "asgpol", "ScalingPolicies"):
        c = p.get("TargetTrackingConfiguration") or {}
        m = j(c, "PredefinedMetricSpecification", "PredefinedMetricType") or ""
        rows.append(["スケーリングポリシー", "%s %s" % (p["AutoScalingGroupName"], p["PolicyName"]), "種類・メトリクス・目標値",
                     "%s・%s・%s" % ({"TargetTrackingScaling": "ターゲット追跡"}.get(p["PolicyType"], p["PolicyType"]), m, c.get("TargetValue"))])
    return ("可変_AutoScaling", "起動テンプレート・Auto Scaling グループ・スケーリングポリシー", KV_HEAD, 3, 2, rows)


def s_rds(C):
    rows, D = [], C.D
    for g in L(D, "dbsng", "DBSubnetGroups"):
        rows.append(["DB サブネットグループ", g["DBSubnetGroupName"], "VPC・サブネット", "%s：%s" % (C.n(g["VpcId"]), C.ns(s["SubnetIdentifier"] for s in g.get("Subnets") or []))])
    for d in L(D, "dbs", "DBInstances"):
        n = d["DBInstanceIdentifier"]
        rd = "（リードレプリカ）" if d.get("ReadReplicaSourceDBInstanceIdentifier") else ""
        R = lambda k, v: rows.append(["DB インスタンス" + rd, n, k, v])
        if rd:
            R("ソース", d["ReadReplicaSourceDBInstanceIdentifier"])
        R("エンジン・バージョン", "%s %s" % (d["Engine"], d.get("EngineVersion", "")))
        R("インスタンスクラス", d["DBInstanceClass"])
        R("ストレージ", "%s %s GB" % (d.get("StorageType", ""), d.get("AllocatedStorage")))
        R("Multi-AZ", "はい" if d.get("MultiAZ") else "いいえ")
        R("サブネットグループ", j(d, "DBSubnetGroup", "DBSubnetGroupName") or NONE)
        R("SG", C.ns(g["VpcSecurityGroupId"] for g in d.get("VpcSecurityGroups") or []))
        R("パブリックアクセス", "あり" if d.get("PubliclyAccessible") else "なし")
        if not rd:
            R("マスターユーザー・パスワード", "%s ／ %s" % (d.get("MasterUsername"), PASSWORDS.get(n, "（作成のときに指定）")))
            R("最初のデータベース名", d.get("DBName") or NONE)
            R("バックアップの保持", "%s 日" % d.get("BackupRetentionPeriod"))
        R("削除保護", yn(d.get("DeletionProtection")))
        R("エンドポイント（参考）", "%s:%s" % (j(d, "Endpoint", "Address"), j(d, "Endpoint", "Port")))
    for s in L(D, "dbsnaps", "DBSnapshots"):
        if s.get("SnapshotType") == "manual":
            rows.append(["手動スナップショット", s["DBSnapshotIdentifier"], "元の DB", s["DBInstanceIdentifier"]])
    return ("可変_RDS", "DB サブネットグループ・DB インスタンス（パスワードは作成のときに指定した値）", KV_HEAD, 3, 2, rows)


def s_s3(C):
    rows, D = [], C.D
    for b in L(D, "buckets", "Buckets"):
        n = b["Name"]
        R = lambda k, v: rows.append(["バケット", n, k, v])
        R("リージョン", "ap-northeast-1")
        bpa = j(D, "s3bpa:" + n, "PublicAccessBlockConfiguration")
        R("ブロックパブリックアクセス", "すべて有効" if bpa and all(bpa.values()) else (json.dumps(bpa) if bpa else "なし"))
        R("バージョニング", j(D, "s3ver:" + n, "Status") or "無効")
        enc = L(D, "s3enc:" + n, "ServerSideEncryptionConfiguration", "Rules")
        R("既定の暗号化", "・".join(j(r, "ApplyServerSideEncryptionByDefault", "SSEAlgorithm") for r in enc).replace("AES256", "SSE-S3（AES256）") or NONE)
        pol = j(D, "s3pol:" + n, "Policy")
        R("バケットポリシー", pj(pol) if pol else NONE)
        lc = L(D, "s3lc:" + n, "Rules")
        if lc:
            R("ライフサイクル", pj(lc))
    return ("可変_S3", "S3 バケットの設定", KV_HEAD, 3, 2, rows)


def rr_value(C, r):
    if r.get("AliasTarget"):
        a = r["AliasTarget"]
        return "エイリアス → %s（ゾーン %s）" % (a["DNSName"], a["HostedZoneId"])
    return "・".join(x["Value"] for x in r.get("ResourceRecords") or [])


def s_r53(C):
    rows, D = [], C.D
    hcn = {}
    for h in L(D, "hcs", "HealthChecks"):
        c = h["HealthCheckConfig"]
        n = h.get("CallerReference") or h["Id"]
        hcn[h["Id"]] = n
        rows.append(["ヘルスチェック", n, "対象", "%s %s:%s%s" % (c["Type"], c.get("FullyQualifiedDomainName") or c.get("IPAddress"), c.get("Port"), c.get("ResourcePath", ""))])
        rows.append(["ヘルスチェック", n, "間隔・失敗のしきい値", "%s 秒・%s 回" % (c.get("RequestInterval"), c.get("FailureThreshold"))])
    for z in L(D, "zones", "HostedZones"):
        zid = z["Id"].split("/")[-1]
        zn = z["Name"]
        priv = j(z, "Config", "PrivateZone")
        rows.append(["ホストゾーン", zn, "種類", "プライベート" if priv else "パブリック"])
        if priv:
            rows.append(["ホストゾーン", zn, "関連付ける VPC", C.ns(v["VPCId"] for v in L(D, "zone:" + zid, "VPCs"))])
        for r in L(D, "rrs:" + zid, "ResourceRecordSets"):
            if r["Type"] in ("NS", "SOA") and r["Name"] == zn:
                continue
            rn = "%s %s%s" % (r["Name"], r["Type"], "（%s）" % r["SetIdentifier"] if r.get("SetIdentifier") else "")
            v = rr_value(C, r)
            if r.get("TTL") is not None:
                v += "、TTL %s" % r["TTL"]
            if r.get("Failover"):
                v += "、フェイルオーバー %s" % r["Failover"]
            if r.get("HealthCheckId"):
                v += "、ヘルスチェック %s" % hcn.get(r["HealthCheckId"], r["HealthCheckId"])
            if j(r, "AliasTarget", "EvaluateTargetHealth"):
                v += "、ターゲットのヘルスを評価"
            rows.append(["レコード（%s）" % zn, rn, "値", v])
    for e in L(D, "rslep", "ResolverEndpoints"):
        n = e.get("Name") or e["Id"]
        rows.append(["Resolver エンドポイント", n, "方向・VPC", "%s・%s" % ({"INBOUND": "インバウンド", "OUTBOUND": "アウトバウンド"}.get(e["Direction"]), C.n(e.get("HostVPCId")))])
        rows.append(["Resolver エンドポイント", n, "SG", C.ns(e.get("SecurityGroupIds"))])
        ips = L(D, "rslip:" + e["Id"], "IpAddresses")
        rows.append(["Resolver エンドポイント", n, "IP アドレス（サブネット）", "・".join("%s（%s）" % (i.get("Ip"), C.n(i.get("SubnetId"))) for i in ips)])
    assoc = {}
    for a in L(D, "rslassoc", "ResolverRuleAssociations"):
        assoc.setdefault(a["ResolverRuleId"], []).append(C.n(a["VPCId"]))
    for r in L(D, "rslrules", "ResolverRules"):
        if r.get("OwnerId") == "Route 53 Resolver":
            continue
        n = r.get("Name") or r["Id"]
        rows.append(["Resolver ルール", n, "ドメイン・種類", "%s・%s" % (r["DomainName"], r["RuleType"])])
        rows.append(["Resolver ルール", n, "転送先", "・".join("%s:%s" % (t["Ip"], t.get("Port", 53)) for t in r.get("TargetIps") or []) + "（%s）" % C.n(r.get("ResolverEndpointId"))])
        rows.append(["Resolver ルール", n, "関連付ける VPC", "・".join(assoc.get(r["Id"], [])) or NONE])
    return ("可変_Route53", "ヘルスチェック・ホストゾーンとレコード・Resolver", KV_HEAD, 3, 2, rows)


def s_cw(C):
    rows, D = [], C.D
    for t in L(D, "topics", "Topics"):
        n = short_arn(t["TopicArn"])
        subs = [s for s in L(D, "subs", "Subscriptions") if s["TopicArn"] == t["TopicArn"]]
        rows.append(["SNS トピック", n, "サブスクリプション", "・".join("%s %s" % (s["Protocol"], s["Endpoint"]) for s in subs) or NONE])
    for a in L(D, "alarms", "MetricAlarms"):
        n = a["AlarmName"]
        if n.startswith("TargetTracking-"):
            continue
        dims = "・".join("%s=%s" % (d["Name"], C.n(d["Value"])) for d in a.get("Dimensions") or [])
        rows.append(["アラーム", n, "メトリクス", "%s %s%s" % (a.get("Namespace"), a.get("MetricName"), "（%s）" % dims if dims else "")])
        cmp_ = {"GreaterThanThreshold": ">", "GreaterThanOrEqualToThreshold": "≧", "LessThanThreshold": "<", "LessThanOrEqualToThreshold": "≦"}.get(a.get("ComparisonOperator"), a.get("ComparisonOperator"))
        rows.append(["アラーム", n, "条件", "%s・%s 秒・%s 回中 %s 回 %s %s" % (a.get("Statistic"), a.get("Period"), a.get("EvaluationPeriods"), a.get("DatapointsToAlarm") or a.get("EvaluationPeriods"), cmp_, a.get("Threshold"))])
        rows.append(["アラーム", n, "欠落データ", a.get("TreatMissingData") or "missing"])
        acts = []
        for k, lab in (("AlarmActions", "ALARM"), ("OKActions", "OK"), ("InsufficientDataActions", "INSUFFICIENT_DATA")):
            if a.get(k):
                acts.append("%s → %s" % (lab, C.ns(a[k])))
        rows.append(["アラーム", n, "アクション", "・".join(acts) or NONE])
        rows.append(["アラーム", n, "アクションの有効化", yn(a.get("ActionsEnabled"))])
    for g in L(D, "loggroups", "logGroups"):
        rows.append(["ロググループ", g["logGroupName"], "保持期間", "%s 日" % g["retentionInDays"] if g.get("retentionInDays") else "失効しない"])
    for f in L(D, "mfilters", "metricFilters"):
        n = f["filterName"]
        rows.append(["メトリクスフィルター", n, "ロググループ", f["logGroupName"]])
        rows.append(["メトリクスフィルター", n, "パターン", f["filterPattern"]])
        for m in f.get("metricTransformations") or []:
            rows.append(["メトリクスフィルター", n, "メトリクス", "%s %s 値 %s%s" % (m["metricNamespace"], m["metricName"], m["metricValue"], "、既定 %s" % m["defaultValue"] if m.get("defaultValue") is not None else "")])
    return ("可変_CloudWatch", "SNS・アラーム・ロググループ・メトリクスフィルター", KV_HEAD, 3, 2, rows)


def s_trail(C):
    rows, D = [], C.D
    for f in L(D, "flows", "FlowLogs"):
        n = "フローログ（%s）" % C.n(f["ResourceId"])
        rows.append(["VPC フローログ", n, "対象・トラフィック", "%s・%s" % (C.n(f["ResourceId"]), f["TrafficType"])])
        rows.append(["VPC フローログ", n, "送信先", "%s %s" % (f.get("LogDestinationType"), f.get("LogGroupName") or f.get("LogDestination"))])
        rows.append(["VPC フローログ", n, "ロール", short_arn(f.get("DeliverLogsPermissionArn")) or NONE])
        rows.append(["VPC フローログ", n, "集約の間隔", "%s 秒" % f.get("MaxAggregationInterval")])
    for t in L(D, "trails", "trailList"):
        n = t["Name"]
        rows.append(["CloudTrail の証跡", n, "S3 バケット", t["S3BucketName"]])
        rows.append(["CloudTrail の証跡", n, "マルチリージョン・グローバルサービス", "%s・%s" % (yn(t.get("IsMultiRegionTrail")), yn(t.get("IncludeGlobalServiceEvents")))])
        rows.append(["CloudTrail の証跡", n, "ログファイルの検証", yn(t.get("LogFileValidationEnabled"))])
        if t.get("CloudWatchLogsLogGroupArn"):
            rows.append(["CloudTrail の証跡", n, "CloudWatch Logs", "%s（ロール %s）" % (t["CloudWatchLogsLogGroupArn"].split(":log-group:")[1].rstrip(":*"), short_arn(t.get("CloudWatchLogsRoleArn")))])
        rows.append(["CloudTrail の証跡", n, "ログ記録", "開始" if j(D, "trailst:" + n, "IsLogging") else "停止"])
    return ("可変_ログ", "VPC フローログ・CloudTrail の証跡", KV_HEAD, 3, 2, rows)


def s_ssm(C):
    rows, D = [], C.D
    for p in L(D, "params", "Parameters"):
        v = j(D, "param:" + p["Name"], "Parameter", "Value")
        rows.append(["パラメータ", p["Name"], "種類・値", "%s：%s" % (p["Type"], pj(v) if v and v.strip().startswith("{") else v)])
    for b in L(D, "baselines", "BaselineIdentities"):
        if ":patchbaseline/" in b["BaselineId"] and b["BaselineId"].split(":")[4] == "123456789012":
            rows.append(["パッチベースライン", b["BaselineName"], "OS・既定", "%s・%s" % (b["OperatingSystem"], "はい" if b.get("DefaultBaseline") else "いいえ")])
    return ("可変_SystemsManager", "パラメータストア（SecureString も平文で載せています）・パッチベースライン", KV_HEAD, 3, 2, rows)


def s_conn(C):
    rows, D = [], C.D
    for p in L(D, "pcx", "VpcPeeringConnections"):
        if j(p, "Status", "Code") in ("deleted", "rejected"):
            continue
        n = C.n(p["VpcPeeringConnectionId"])
        rows.append(["ピアリング接続", n, "リクエスタ → アクセプタ", "%s（%s）→ %s（%s）" % (C.n(j(p, "RequesterVpcInfo", "VpcId")), j(p, "RequesterVpcInfo", "CidrBlock"),
                                                                       C.n(j(p, "AccepterVpcInfo", "VpcId")), j(p, "AccepterVpcInfo", "CidrBlock"))])
        rows.append(["ピアリング接続", n, "状態", j(p, "Status", "Code")])
    for t in L(D, "tgws", "TransitGateways"):
        n = C.n(t["TransitGatewayId"])
        o = t.get("Options") or {}
        rows.append(["Transit Gateway", n, "Amazon 側の AS", str(o.get("AmazonSideAsn"))])
        rows.append(["Transit Gateway", n, "既定のルートテーブルへの関連付け・伝播", "%s・%s" % (o.get("DefaultRouteTableAssociation"), o.get("DefaultRouteTablePropagation"))])
        rows.append(["Transit Gateway", n, "DNS・VPN の ECMP", "%s・%s" % (o.get("DnsSupport"), o.get("VpnEcmpSupport"))])
    vpcatt = {a["TransitGatewayAttachmentId"]: a for a in L(D, "tgwvpc", "TransitGatewayVpcAttachments")}
    for a in L(D, "tgwatt", "TransitGatewayAttachments"):
        if a.get("State") in ("deleted", "deleting"):
            continue
        n = C.n(a["TransitGatewayAttachmentId"])
        v = "%s：%s" % (a["ResourceType"], C.n(a.get("ResourceId")))
        if a["TransitGatewayAttachmentId"] in vpcatt:
            v += "（サブネット %s）" % C.ns(vpcatt[a["TransitGatewayAttachmentId"]].get("SubnetIds"))
        rows.append(["TGW アタッチメント", n, "種類・リソース", v])
    for r in L(D, "tgwrts", "TransitGatewayRouteTables"):
        rid = r["TransitGatewayRouteTableId"]
        n = C.n(rid)
        rows.append(["TGW ルートテーブル", n, "関連付け", C.ns(x["TransitGatewayAttachmentId"] for x in L(D, "tgwas:" + rid, "Associations")) or NONE])
        rows.append(["TGW ルートテーブル", n, "伝播", C.ns(x["TransitGatewayAttachmentId"] for x in L(D, "tgwpr:" + rid, "TransitGatewayRouteTablePropagations") if x.get("State") == "enabled") or NONE])
        st = [x for x in L(D, "tgwr:" + rid, "Routes") if x.get("Type") == "static"]
        for x in st:
            rows.append(["TGW ルートテーブル", n, "静的ルート " + x["DestinationCidrBlock"], "ブラックホール" if x.get("State") == "blackhole" else C.ns(a["TransitGatewayAttachmentId"] for a in x.get("TransitGatewayAttachments") or [])])
    for g in L(D, "cgws", "CustomerGateways"):
        if g.get("State") == "deleted":
            continue
        n = C.n(g["CustomerGatewayId"])
        rows.append(["カスタマーゲートウェイ", n, "IP・BGP ASN", "%s・%s" % (g["IpAddress"], g["BgpAsn"])])
    for v in L(D, "vpns", "VpnConnections"):
        if v.get("State") == "deleted":
            continue
        n = C.n(v["VpnConnectionId"])
        o = v.get("Options") or {}
        rows.append(["Site-to-Site VPN", n, "種類・ゲートウェイ", "%s・%s → %s" % (v["Type"], C.n(v["CustomerGatewayId"]), C.n(v.get("TransitGatewayId") or v.get("VpnGatewayId")))])
        rows.append(["Site-to-Site VPN", n, "ルーティング", "静的" if o.get("StaticRoutesOnly") else "動的（BGP）"])
        for i, t in enumerate(o.get("TunnelOptions") or [], 1):
            rows.append(["Site-to-Site VPN", n, "トンネル %d" % i, "AWS 側 %s、内側 %s、事前共有キー %s" % (t.get("OutsideIpAddress"), t.get("TunnelInsideCidr"), t.get("PreSharedKey"))])
    for c in L(D, "dxconn", "connections"):
        rows.append(["Direct Connect 接続", c["connectionName"], "ロケーション・帯域", "%s・%s" % (c["location"], c["bandwidth"])])
    for g in L(D, "dxgw", "directConnectGateways"):
        n = g["directConnectGatewayName"]
        rows.append(["DX ゲートウェイ", n, "Amazon 側の AS", str(g["amazonSideAsn"])])
        for a in L(D, "dxga:" + n, "directConnectGatewayAssociations"):
            rows.append(["DX ゲートウェイ", n, "関連付け（%s）" % C.n(j(a, "associatedGateway", "id")), "許可するプレフィックス " + "・".join(p["cidr"] for p in a.get("allowedPrefixesToDirectConnectGateway") or [])])
    for v in L(D, "dxvif", "virtualInterfaces"):
        if v.get("virtualInterfaceState") == "deleted":
            continue
        n = v["virtualInterfaceName"]
        rows.append(["仮想インターフェイス", n, "種類・接続・VLAN", "%s・%s・%s" % (v["virtualInterfaceType"], next((c["connectionName"] for c in L(D, "dxconn", "connections") if c["connectionId"] == v["connectionId"]), v["connectionId"]), v["vlan"])])
        rows.append(["仮想インターフェイス", n, "BGP（お客様側 AS・アドレス）", "AS %s、お客様 %s、AWS %s" % (v["asn"], v.get("customerAddress"), v.get("amazonAddress"))])
        rows.append(["仮想インターフェイス", n, "MTU・ゲートウェイ", "%s・%s" % (v.get("mtu"), C.n(v.get("directConnectGatewayId")))])
    return ("可変_VPC間接続", "ピアリング・Transit Gateway・Site-to-Site VPN・Direct Connect（事前共有キーも平文で載せています）", KV_HEAD, 3, 2, rows)


def waf_stmt(C, s):
    if "IPSetReferenceStatement" in s:
        return "IP セット " + C.n(s["IPSetReferenceStatement"]["ARN"])
    if "ManagedRuleGroupStatement" in s:
        m = s["ManagedRuleGroupStatement"]
        return "マネージドルール %s/%s" % (m["VendorName"], m["Name"])
    if "RateBasedStatement" in s:
        r = s["RateBasedStatement"]
        return "レート制限 %s 回／%s 秒（%s）" % (r["Limit"], r.get("EvaluationWindowSec", 300), r.get("AggregateKeyType"))
    return json.dumps(s, ensure_ascii=False)


def s_acmwaf(C):
    rows, D = [], C.D
    for k, v in D.items():
        if not k.startswith("cert:") or not v:
            continue
        c = v["Certificate"]
        n = c["DomainName"]
        rows.append(["証明書（ACM）", n, "名前（SAN）", "・".join(c.get("SubjectAlternativeNames") or [])])
        rows.append(["証明書（ACM）", n, "検証の方法", "・".join(sorted({o.get("ValidationMethod") for o in c.get("DomainValidationOptions") or []}))])
        for o in c.get("DomainValidationOptions") or []:
            rr = o.get("ResourceRecord")
            if rr:
                rows.append(["証明書（ACM）", n, "検証用の CNAME（%s）" % o["DomainName"], "%s → %s（参考）" % (rr["Name"], rr["Value"])])
        rows.append(["証明書（ACM）", n, "キーのアルゴリズム", c.get("KeyAlgorithm")])
    for k, v in D.items():
        if not k.startswith("ipset:") or not v:
            continue
        s = v["IPSet"]
        rows.append(["IP セット", s["Name"], "IP のバージョン・アドレス", "%s・%s" % (s["IPAddressVersion"], "・".join(s.get("Addresses") or []))])
    for k, v in D.items():
        if not k.startswith("wacl:") or not v:
            continue
        a = v["WebACL"]
        n = a["Name"]
        rows.append(["Web ACL", n, "スコープ・既定のアクション", "REGIONAL・%s" % ("許可" if "Allow" in a.get("DefaultAction", {}) else "ブロック")])
        for r in sorted(a.get("Rules") or [], key=lambda r: r["Priority"]):
            act = "アクション %s" % list(r["Action"])[0] if r.get("Action") else "上書き %s" % list(r.get("OverrideAction") or {"None": 1})[0]
            vis = r.get("VisibilityConfig") or {}
            rows.append(["Web ACL", n, "ルール %s（優先度 %s）" % (r["Name"], r["Priority"]),
                         "%s、%s、メトリクス %s・サンプル %s" % (waf_stmt(C, r["Statement"]), act, yn(vis.get("CloudWatchMetricsEnabled")), yn(vis.get("SampledRequestsEnabled")))])
        rows.append(["Web ACL", n, "関連付けるリソース", C.ns(L(D, "waclres:" + n, "ResourceArns")) or NONE])
        lg = L(D, "wacllog:" + n, "LoggingConfiguration", "LogDestinationConfigs")
        rows.append(["Web ACL", n, "ログの送信先", "・".join(x.split(":log-group:")[-1] for x in lg) or NONE])
    return ("可変_ACM・WAF", "ACM の証明書・WAF の IP セットと Web ACL", KV_HEAD, 3, 2, rows)


def s_efs(C):
    rows, D = [], C.D
    for f in L(D, "efs", "FileSystems"):
        fid = f["FileSystemId"]
        n = C.n(fid)
        rows.append(["ファイルシステム", n, "作成トークン", f.get("CreationToken")])
        rows.append(["ファイルシステム", n, "パフォーマンス・スループット", "%s・%s" % (f.get("PerformanceMode"), f.get("ThroughputMode"))])
        rows.append(["ファイルシステム", n, "暗号化", yn(f.get("Encrypted"))])
        rows.append(["ファイルシステム", n, "タグ", "・".join("%s=%s" % kv for kv in sorted(tagd(f).items()))])
        lc = L(D, "efslc:" + fid, "LifecyclePolicies")
        rows.append(["ファイルシステム", n, "ライフサイクル", "・".join("%s %s" % (list(x)[0], list(x.values())[0]) for x in lc) or NONE])
        rows.append(["ファイルシステム", n, "自動バックアップ", j(D, "efsbk:" + fid, "BackupPolicy", "Status") or NONE])
        pol = j(D, "efspol:" + fid, "Policy")
        rows.append(["ファイルシステム", n, "ファイルシステムポリシー", pj(pol) if pol else NONE])
        for m in L(D, "efsmt:" + fid, "MountTargets"):
            rows.append(["マウントターゲット", "%s %s" % (n, m["AvailabilityZoneName"]), "サブネット・IP・SG", "%s・%s・%s" % (C.n(m["SubnetId"]), m["IpAddress"], C.ns(L(D, "efsmtsg:" + m["MountTargetId"], "SecurityGroups")))])
        for a in L(D, "efsap:" + fid, "AccessPoints"):
            an = a.get("Name") or a["AccessPointId"]
            u, r = a.get("PosixUser") or {}, a.get("RootDirectory") or {}
            ci = r.get("CreationInfo") or {}
            rows.append(["アクセスポイント", an, "POSIX ユーザー", "%s:%s" % (u.get("Uid"), u.get("Gid")) if u else NONE])
            rows.append(["アクセスポイント", an, "ルートディレクトリ", "%s（作成 %s:%s %s）" % (r.get("Path"), ci.get("OwnerUid"), ci.get("OwnerGid"), ci.get("Permissions")) if ci else r.get("Path", "/")])
    return ("可変_EFS", "EFS のファイルシステム・マウントターゲット・アクセスポイント", KV_HEAD, 3, 2, rows)


def s_backup(C):
    rows, D = [], C.D
    for v in L(D, "vaults", "BackupVaultList"):
        if v["BackupVaultName"] == "Default":
            continue
        rows.append(["バックアップボールト", v["BackupVaultName"], "暗号化キー", short_arn(v.get("EncryptionKeyArn"))])
    for p in L(D, "plans", "BackupPlansList"):
        n = p["BackupPlanName"]
        for r in L(D, "plan:" + n, "BackupPlan", "Rules"):
            rows.append(["バックアッププラン", n, "ルール " + r["RuleName"], "ボールト %s、%s（%s）、開始 %s 分・完了 %s 分、%s 日で削除" % (
                r["TargetBackupVaultName"], r["ScheduleExpression"], r.get("ScheduleExpressionTimezone", "Etc/UTC"), r.get("StartWindowMinutes"),
                r.get("CompletionWindowMinutes"), j(r, "Lifecycle", "DeleteAfterDays"))])
        for k, v in D.items():
            if k.startswith("sel:%s:" % n) and v:
                s = v["BackupSelection"]
                cond = "・".join("%s %s=%s" % (t["ConditionType"], t["ConditionKey"], t["ConditionValue"]) for t in s.get("ListOfTags") or [])
                rows.append(["バックアッププラン", n, "リソースの割り当て " + s["SelectionName"], "ロール %s、%s%s" % (short_arn(s["IamRoleArn"]), cond, "、" + "・".join(s["Resources"]) if s.get("Resources") else "")])
    return ("可変_Backup", "AWS Backup のボールト・プラン・リソースの割り当て", KV_HEAD, 3, 2, rows)


def s_cfn(C):
    rows, D = [], C.D
    for s in L(D, "stacks", "Stacks"):
        n = s["StackName"]
        rows.append(["スタック", n, "テンプレート（説明）", s.get("Description") or NONE])
        for p in s.get("Parameters") or []:
            rows.append(["スタック", n, "パラメータ " + p["ParameterKey"], p["ParameterValue"] + ("（%s）" % p["ResolvedValue"] if p.get("ResolvedValue") else "")])
        rows.append(["スタック", n, "機能（Capabilities）", "・".join(s.get("Capabilities") or []) or NONE])
        rows.append(["スタック", n, "終了保護", yn(s.get("EnableTerminationProtection"))])
        for o in s.get("Outputs") or []:
            rows.append(["スタック", n, "出力 " + o["OutputKey"], "%s%s" % (o["OutputValue"], "（エクスポート %s）" % o["ExportName"] if o.get("ExportName") else "")])
        for r in L(D, "stres:" + n, "StackResources"):
            rows.append(["スタックのリソース", n, r["LogicalResourceId"], "%s → %s" % (r["ResourceType"], r.get("PhysicalResourceId", ""))])
    return ("可変_CloudFormation", "スタックのパラメータ・出力・リソース（テンプレートは ADMIN の /root/cfn）", KV_HEAD, 3, 2, rows)


def conf_lines(txt, dev):
    out = []
    if dev == "R1":
        m = re.search(r"(?s)(Building configuration.*?\nend)", txt)
        body = m.group(1) if m else txt
        for l in body.split("\n"):
            if l.startswith("Building") or l.startswith("Current configuration") or not l.strip() or l.strip().startswith("!"):
                continue
            out.append(l.rstrip())
    else:
        lines = txt.split("\n")
        for l in lines:
            if "cat /etc/named.conf" in l or re.match(r"^\[.*\]# ?$", l.strip()):
                continue
            if l.strip():
                out.append(l.rstrip())
    return out


def s_onprem(C, I):
    rows = []
    for dev, where in (("R1", "running-config"), ("DNS1", "/etc/named.conf")):
        s, i = C.D.get("_onprem", {}).get(dev), (I.get("_onprem") or {}).get(dev)
        if not s or not i:
            continue
        sl, il = conf_lines(s, dev), conf_lines(i, dev)
        blk = ""
        cnt = {}
        for l in il:
            cnt[l] = cnt.get(l, 0) + 1
        for l in sl:
            top = not l.startswith(" ") and not l.startswith("\t") and l.strip() not in ("};", "}")
            if top:
                blk = l
            if cnt.get(l, 0) > 0:
                cnt[l] -= 1
                continue
            rows.append([dev, where, "（最上位）" if top else blk, l])
    return ("可変_社内の機器", "社内の機器（R1・DNS1）に足した設定（初期の設定と比べて増えた行）", ["機器", "設定箇所", "ブロック", "足した行"], 4, 1, rows)


BUILDERS = [s_vpc, s_subnet, s_rt, s_gw, s_nacl, s_sg, s_keys, s_iam, s_ec2, s_elb, s_asg, s_rds, s_s3, s_r53, s_cw, s_trail, s_ssm, s_conn, s_acmwaf, s_efs, s_backup, s_cfn]


def diff(rs, ri, kl, rl):
    ki = {tuple(r[:kl]): r for r in ri}
    ks = {tuple(r[:kl]) for r in rs}
    resI = {tuple(r[:rl]) for r in ri}
    out = []
    for r in rs:
        k = tuple(r[:kl])
        if k not in ki:
            out.append(list(r) + ["追加" if tuple(r[:rl]) in resI else "新規"])
        elif list(ki[k]) != list(r):
            out.append(list(r) + ["変更"])
    for r in ri:
        k = tuple(r[:kl])
        if k in ks:
            continue
        row = list(r) + ["削除"]
        pos = max([n for n, x in enumerate(out) if tuple(x[:rl]) == tuple(r[:rl])], default=None)
        if pos is None:
            out.append(row)
        else:
            out.insert(pos + 1, row)
    return out


def cover(wb, odai, sheets):
    ws = wb.active; ws.title = "表紙"
    ws["A1"] = "パラメータシート"; ws["A1"].font = Font(name=FONT, size=14, bold=True)
    rows = [("構成", odai), ("機種", "AWS（アカウント 123456789012・東京リージョン ap-northeast-1）"),
            ("出典", "お題集「%s」の解答例をサンドボックスに入れ、確認項目がすべて通った状態で、ADMIN の AWS CLI（describe・list・get）の出力から作成" % odai),
            ("作成日", TODAY), (None, None), ("シート", None)] + [(n, d) for n, d in sheets] + [
            (None, None), ("凡例", None),
            ("・テンプレートを開いた直後の状態と比べて、作った・変えたリソースの項目だけを載せています。右端の「区分」は 新規（リソースごと作った）・追加（あるリソースに足した）・変更・削除 です。", None),
            ("・名前は Name タグ（ないものは ID）です。ID・DNS 名・パブリック IP は作るたびに変わるので「参考」です。", None),
            ("・VPC を作ると自動でできる既定のセキュリティグループ・ネットワーク ACL・メインルートテーブルは、既定のままなら載せていません。", None),
            ("・「−」は設定しない（既定のまま）ことを表します。パスワードと事前共有キーは確認しやすいよう平文で載せています。", None)]
    for i, (a, b) in enumerate(rows, 3):
        ca, cb = ws.cell(row=i, column=1, value=a), ws.cell(row=i, column=2, value=b)
        ca.font = Font(name=FONT, size=10, bold=bool(a and b is not None or a in ("シート", "凡例"))); cb.font = Font(name=FONT, size=10)
        cb.alignment = Alignment(wrap_text=True, vertical="top"); ca.alignment = Alignment(vertical="top")
        if a and (b is not None or a in ("シート", "凡例")) and not a.startswith("・"):
            ca.fill = F_COVER; ca.border = BORDER; cb.border = BORDER
    ws.column_dimensions["A"].width = 26; ws.column_dimensions["B"].width = 100
    ws.page_setup.orientation = "landscape"


def common_rows():
    return [["アカウント", "アカウント ID", "−", "123456789012"],
            ["アカウント", "リージョン・AZ", "aws configure の region", "ap-northeast-1（東京）・ap-northeast-1a・ap-northeast-1c"],
            ["作業", "IAM ユーザー", "ADMIN の ~/.aws/credentials（default）・コンソールのサインイン", "minato-admin（AdministratorAccess）"],
            ["作業", "AWS CLI の出力", "aws configure の output", "json（ID は --query と --output text で取り出す）"],
            ["作業", "会社の出口の IP", "R1 の NAT（Gi0/0）", "198.51.100.2（SG・ポリシーで「会社から」を表すときに使う）"],
            ["命名", "名前の付け方", "Name タグ（--tag-specifications ResourceType=…,Tags=[{Key=Name,Value=…}]）", "お題集のパラメータシートの名前（minato-vpc・public-a など）"]]


def build(no):
    S = json.load(open(os.path.join(DUMP, "odai%d.json" % no)))
    I = json.load(open(os.path.join(DUMP, "odai%d.init.json" % no)))
    CS, CI = Ctx(S), Ctx(I)
    odai = "お題 %d %s" % (no, TITLE[no])
    folder = "お題%d_%s" % (no, SHORT[no])
    os.makedirs(os.path.join(OUT, folder), exist_ok=True)
    out = []
    for b in ([s_cfn] if no == 149 else BUILDERS):
        name, desc, head, kl, rl, rs = b(CS)
        ri = b(CI)[5]
        rows = diff(rs, ri, kl, rl)
        if rows:
            out.append((name, desc, head + ["区分"], rows))
    on = s_onprem(CS, I)
    if on[5]:
        out.append((on[0], on[1], on[2] + ["区分"], [r + ["追加"] for r in on[5]]))
    wb = Workbook()
    cover(wb, odai, [("共通設定", "この構成のすべての作業に共通する値")] + [(o[0], o[1]) for o in out])
    sheet(wb, "共通設定", "共通設定（AWS）", "アカウント・リージョン・作業する IAM ユーザー", ["分類", "項目", "コマンド・設定箇所", "設定値"], common_rows(), [14, 22, 50, 60])
    for name, desc, head, rows in out:
        kv = head[:4] == KV_HEAD
        widths = [22, 30, 30, 90, 8] if kv else None
        sheet(wb, name, "可変設定：" + name.split("_", 1)[1], desc, head, rows, widths)
    fn = "%s_AWS.xlsx" % folder
    wb.save(os.path.join(OUT, folder, fn))
    print(fn, [(o[0], len(o[3])) for o in out])
    return [[odai, folder, fn, "AWS", "・".join(o[0].split("_", 1)[1] for o in out)]]


if __name__ == "__main__":
    nums = [int(x) for x in sys.argv[1:]] or list(range(139, 150))
    allrows = []
    for n in nums:
        allrows += build(n)
    json.dump(allrows, open(os.path.join(OUT, "index_rows_aws.json"), "w"), ensure_ascii=False, indent=1)
