// ===== AWS CLI（EC2 ではロール、CloudShell ではサインイン中のユーザーの権限で動く） =====
function roleAllows(pols, action) {
  const [svc, op] = action.split(":"); const read = /^(Describe|List|Get|Head)/.test(op);
  if (action === "sts:GetCallerIdentity") return true;
  if (pols.includes("AdministratorAccess")) return true;
  if (pols.includes("PowerUserAccess") && svc !== "iam") return true;
  if (pols.includes("ReadOnlyAccess") && read) return true;
  if (svc === "s3" && pols.includes("AmazonS3FullAccess")) return true;
  if (svc === "s3" && read && pols.includes("AmazonS3ReadOnlyAccess")) return true;
  if (svc === "ec2" && read && pols.includes("AmazonEC2ReadOnlyAccess")) return true;
  if (svc === "rds" && pols.includes("AmazonRDSFullAccess")) return true;
  return false;
}
function cliCtx(m) {
  if (m.kind === "cloudshell") { const root = A.acct.signedIn === "root"; return { ok: true, arn: root ? `arn:aws:iam::${ACCT}:root` : `arn:aws:iam::${ACCT}:user/${A.acct.signedIn}`, uid: root ? ACCT : "AIDA" + hex(16).toUpperCase(), allow: (a) => can(a), who: root ? "root" : `user/${A.acct.signedIn}` }; }
  const i = instOf(m.id); if (!i) return { ok: false, e: "Unable to locate credentials." };
  if (!i.role) return { ok: false, e: 'Unable to locate credentials. You can configure credentials by running "aws configure".\n（このインスタンスには IAM ロールが付いていません。EC2 ではアクセスキーを置かず、IAM ロールを付けます）' };
  const pols = rolePol(i);
  return { ok: true, arn: `arn:aws:sts::${ACCT}:assumed-role/${i.role}/${i.id}`, uid: "AROA" + hex(16).toUpperCase() + ":" + i.id, allow: (a) => roleAllows(pols, a), who: `assumed-role/${i.role}/${i.id}` };
}
const J = (o) => JSON.stringify(o, null, 4) + "\n";
function awsCli(x, a) {
  const m = x.m;
  if (!a.length || a[0] === "help") return R("usage: aws [options] <command> <subcommand> [<subcommand> ...] [parameters]\n演習環境で使える主なコマンド：\n  aws sts get-caller-identity\n  aws s3 ls / aws s3 ls s3://バケット / aws s3 cp ファイル s3://バケット/キー / aws s3 cp s3://バケット/キー ファイル / aws s3 mb s3://名前 / aws s3 rm s3://バケット/キー\n  aws ec2 describe-instances / describe-vpcs / describe-subnets / describe-security-groups\n  aws rds describe-db-instances\n  aws iam list-users\n  aws configure list\n");
  if (a[0] === "--version") return R(`aws-cli/2.27.31 Python/3.9.23 Linux/${KVER} source/x86_64.amzn.2023\n`);
  if (a[0] === "configure") { if (a[1] === "list") { const c = cliCtx(m); return R(`      Name                    Value             Type    Location\n      ----                    -----             ----    --------\n   profile                <not set>             None    None\naccess_key     ${c.ok ? "****************" + hex(4).toUpperCase() : "<not set>"} ${c.ok ? (m.kind === "cloudshell" ? "container-role" : "iam-role") : "None"}    \nsecret_key     ${c.ok ? "****************" + hex(4).toUpperCase() : "<not set>"} ${c.ok ? (m.kind === "cloudshell" ? "container-role" : "iam-role") : "None"}    \n    region           ap-northeast-1      imds    \n`); } return R("（演習環境では aws configure でアクセスキーを入れることはしません。EC2 では IAM ロール、CloudShell ではサインイン中の権限が自動で使われます。アクセスキーをサーバーに置くと、漏えいしたときに悪用されます）\n"); }
  const c = cliCtx(m); if (!c.ok) return E(c.e, 253);
  const svc = a[0], op = a[1];
  const ep = svc === "s3" ? "s3.ap-northeast-1.amazonaws.com" : `${svc}.ap-northeast-1.amazonaws.com`;
  const eg = egressOf(m, ep);
  if (!eg.ok && !(m.kind === "ec2" && hasIfEndpoints(instOf(m.id).vpc, [svc]))) return E(`\nCould not connect to the endpoint URL: "https://${ep}/"\n（原因：${eg.why}）`, 255);
  const deny = (act, call) => E(`\nAn error occurred (AccessDenied) when calling the ${call} operation: User: ${c.arn} is not authorized to perform: ${act} because no identity-based policy allows the ${act} action`, 254);
  const need2 = (act, call) => (c.allow(act) ? null : deny(act, call));
  if (svc === "sts" && op === "get-caller-identity") { m.track.callerId = c.arn; return R(J({ UserId: c.uid, Account: ACCT, Arn: c.arn })); }
  if (svc === "s3") {
    const uri = (s) => { const mm = String(s || "").match(/^s3:\/\/([^/]+)\/?(.*)$/); return mm ? { b: mm[1], k: mm[2] } : null; };
    if (op === "ls") {
      const u = uri(a[2]);
      if (!u) { const d = need2("s3:ListAllMyBuckets", "ListBuckets"); if (d) return d; m.track.s3ls = true; return R(A.s3.map((b) => `2026-11-28 09:00:00 ${b.name}`).join("\n") + (A.s3.length ? "\n" : "")); }
      const b = A.s3.find((x) => x.name === u.b); if (!b) return E("\nAn error occurred (NoSuchBucket) when calling the ListObjectsV2 operation: The specified bucket does not exist", 254);
      const d = need2("s3:ListBucket", "ListObjectsV2"); if (d) return d; m.track.s3ls = true;
      return R(b.objects.filter((o) => o.key.startsWith(u.k)).map((o) => `2026-11-28 09:00:00 ${String(o.size).padStart(10)} ${o.key}`).join("\n") + "\n");
    }
    if (op === "cp") {
      const [src, dst] = a.slice(2).filter((v) => !v.startsWith("--")); const us = uri(src), ud = uri(dst);
      if (ud && !us) {
        const p = normPath(m.cwd, src, (m.users[x.user] || {}).home || "/"); const body = readF(m, p); if (body == null) return E(`\nThe user-provided path ${src} does not exist.`, 255);
        const b = A.s3.find((y) => y.name === ud.b); if (!b) return E("upload failed: An error occurred (NoSuchBucket) when calling the PutObject operation: The specified bucket does not exist", 1);
        const d = need2("s3:PutObject", "PutObject"); if (d) return E(d.e.replace("\nAn error", "upload failed: " + src + " to " + dst + " An error"), 1);
        const key = !ud.k || ud.k.endsWith("/") ? ud.k + baseOf(p) : ud.k;
        const o = { key, size: (m.fs[p].size ? m.fs[p].size * 1e9 : body.length), body, ver: b.versioning === "有効" ? hex(8) : null, cls: "STANDARD" };
        b.objects = b.objects.filter((z) => z.key !== key || b.versioning === "有効"); b.objects.push(o); m.track.s3put = true; logEvent("PutObject", `s3://${b.name}/${key}`);
        return R(`upload: ${src} to s3://${b.name}/${key}\n`);
      }
      if (us && !ud) {
        const b = A.s3.find((y) => y.name === us.b); if (!b) return E("fatal error: An error occurred (404) when calling the HeadObject operation: Not Found", 1);
        const d = need2("s3:GetObject", "GetObject"); if (d) return E("fatal error: An error occurred (403) when calling the HeadObject operation: Forbidden", 1);
        const o = b.objects.filter((z) => z.key === us.k).pop(); if (!o) return E("fatal error: An error occurred (404) when calling the HeadObject operation: Key \"" + us.k + "\" does not exist", 1);
        const p = normPath(m.cwd, dst === "." ? baseOf(us.k) : dst, (m.users[x.user] || {}).home || "/"); const tp = m.fs[p] && m.fs[p].t === "d" ? p + "/" + baseOf(us.k) : p;
        if (!canWrite(m, x.user, tp)) return E(`download failed: s3://${b.name}/${us.k} to ${dst} [Errno 13] Permission denied`, 1);
        wfile(m, tp, o.body || "", { u: x.user, g: x.user }); m.track.s3get = true;
        return R(`download: s3://${b.name}/${us.k} to ${dst}\n`);
      }
      return E("usage: aws s3 cp <LocalPath> <S3Uri> または aws s3 cp <S3Uri> <LocalPath>");
    }
    if (op === "mb") { const u = uri(a[2]); if (!u) return E("usage: aws s3 mb s3://バケット名"); const d = need2("s3:CreateBucket", "CreateBucket"); if (d) return E("make_bucket failed: " + d.e.trim(), 1); const er = bucketErr(u.b); if (er) return E(`make_bucket failed: s3://${u.b} An error occurred (${er.split("：")[0].split(":")[0]}) when calling the CreateBucket operation: ${er}`, 1); A.s3.push(newBucket(u.b)); logEvent("CreateBucket", u.b); return R(`make_bucket: ${u.b}\n`); }
    if (op === "rm") { const u = uri(a[2]); const b = u && A.s3.find((y) => y.name === u.b); if (!b) return E("NoSuchBucket", 1); const d = need2("s3:DeleteObject", "DeleteObject"); if (d) return d; b.objects = b.objects.filter((z) => z.key !== u.k); return R(`delete: s3://${b.name}/${u.k}\n`); }
    return E(`aws s3 ${op || ""}：演習環境では ls / cp / mb / rm を使えます`);
  }
  if (svc === "ec2") {
    const map = { "describe-instances": "DescribeInstances", "describe-vpcs": "DescribeVpcs", "describe-subnets": "DescribeSubnets", "describe-security-groups": "DescribeSecurityGroups" };
    if (!map[op]) return E(`aws ec2 ${op || ""}：演習環境では ${Object.keys(map).join(" / ")} を使えます`);
    const d = need2("ec2:" + map[op], map[op]); if (d) return d;
    if (op === "describe-instances") return R(J({ Reservations: A.instances.filter((i) => i.state !== "terminated").map((i) => ({ Instances: [{ InstanceId: i.id, InstanceType: i.type, State: { Name: i.state }, PrivateIpAddress: i.privateIp, PublicIpAddress: pubIpOf(i) || undefined, SubnetId: i.subnet, VpcId: i.vpc, Placement: { AvailabilityZone: i.az }, IamInstanceProfile: i.role ? { Arn: `arn:aws:iam::${ACCT}:instance-profile/${i.role}` } : undefined, Tags: [{ Key: "Name", Value: i.name }] }] })) }));
    if (op === "describe-vpcs") return R(J({ Vpcs: A.vpcs.map((v) => ({ VpcId: v.id, CidrBlock: v.cidr, IsDefault: !!v.def, Tags: v.name ? [{ Key: "Name", Value: v.name }] : undefined })) }));
    if (op === "describe-subnets") return R(J({ Subnets: A.subnets.map((s) => ({ SubnetId: s.id, VpcId: s.vpc, CidrBlock: s.cidr, AvailabilityZone: s.az, MapPublicIpOnLaunch: !!s.mapPublic, Tags: s.name ? [{ Key: "Name", Value: s.name }] : undefined })) }));
    return R(J({ SecurityGroups: A.sgs.map((g) => ({ GroupId: g.id, GroupName: g.name, VpcId: g.vpc, IpPermissions: g.in.map((r) => ({ IpProtocol: r.proto === "all" ? "-1" : r.proto, FromPort: r.port === "all" ? undefined : +String(r.port).split("-")[0], Source: r.src })) })) }));
  }
  if (svc === "rds" && op === "describe-db-instances") { const d = need2("rds:DescribeDBInstances", "DescribeDBInstances"); if (d) return d; return R(J({ DBInstances: A.rds.map((r) => ({ DBInstanceIdentifier: r.id, Engine: "mysql", EngineVersion: r.ver, DBInstanceStatus: r.status, Endpoint: { Address: r.endpoint, Port: 3306 }, MultiAZ: r.multiAz, AvailabilityZone: r.az, PubliclyAccessible: r.public })) })); }
  if (svc === "iam" && op === "list-users") { const d = need2("iam:ListUsers", "ListUsers"); if (d) return d; return R(J({ Users: A.iam.users.map((u) => ({ UserName: u.name, Arn: `arn:aws:iam::${ACCT}:user/${u.name}` })) })); }
  return E(`aws ${svc} ${op || ""}：演習環境ではこのコマンドは扱いません（aws help で一覧）`, 252);
}
function newBucket(name) { return { name, bpa: { blockAcls: true, ignoreAcls: true, blockPolicy: true, restrict: true }, versioning: "無効", enc: "SSE-S3", policy: "", lifecycle: [], objects: [], website: false, at: nowStr() }; }
