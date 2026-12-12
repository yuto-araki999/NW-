// ===== コンソール操作（作成・変更・削除。入力チェックと依存関係のエラーを含む） =====
const OPS = {
  // --- アカウント・IAM ---
  rootMfa() { if (A.acct.signedIn !== "root") bad("ルートユーザーの MFA は、ルートユーザーでサインインして設定します"); A.acct.rootMfa = true; logEvent("EnableMFADevice", "root"); },
  delRootKey() { if (A.acct.signedIn !== "root") bad("ルートユーザーのアクセスキーは、ルートユーザーでサインインして削除します"); A.acct.rootKeys = false; logEvent("DeleteAccessKey", "root"); },
  budget(o) { need("budgets:CreateBudget"); if (!(+o.amount > 0)) bad("予算額を入れます"); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email || "")) bad("通知先のメールアドレスを入れます"); A.acct.budgets = [{ name: o.name || "monthly-budget", amount: +o.amount, pct: +o.pct || 80, email: o.email, fired: false }]; logEvent("CreateBudget", o.name); evalBudgets(); },
  group(o) { need("iam:CreateGroup"); if (!/^[\w+=,.@-]{1,128}$/.test(o.name || "")) bad("グループ名を入れます"); if (A.iam.groups.some((g) => g.name === o.name)) bad("同じ名前のグループがあります"); A.iam.groups.push({ name: o.name, policies: o.policies || [] }); logEvent("CreateGroup", o.name); },
  groupPolicy(g, p, on) { need("iam:AttachGroupPolicy"); const x = A.iam.groups.find((y) => y.name === g); if (on && !x.policies.includes(p)) x.policies.push(p); if (!on) x.policies = x.policies.filter((y) => y !== p); },
  user(o) {
    need("iam:CreateUser"); if (!/^[\w+=,.@-]{1,64}$/.test(o.name || "")) bad("ユーザー名を入れます"); if (A.iam.users.some((u) => u.name === o.name)) bad("同じ名前のユーザーがあります");
    if (o.console && (o.pw || "").length < 8) bad("コンソールのパスワードは 8 文字以上にします");
    A.iam.users.push({ name: o.name, groups: o.groups || [], policies: o.policies || [], console: !!o.console, pw: o.pw || "", mfa: false, keys: 0 }); logEvent("CreateUser", o.name);
  },
  userGroup(u, g, on) { need("iam:AddUserToGroup"); const x = A.iam.users.find((y) => y.name === u); if (on && !x.groups.includes(g)) x.groups.push(g); if (!on) x.groups = x.groups.filter((y) => y !== g); },
  userMfa(u) { const x = A.iam.users.find((y) => y.name === u); if (A.acct.signedIn !== "root" && A.acct.signedIn !== u && !can("iam:EnableMFADevice")) need("iam:EnableMFADevice"); x.mfa = true; logEvent("EnableMFADevice", u); },
  signIn(u, pw, code) {
    if (u === "root") { if (A.acct.rootMfa && !/^\d{6}$/.test(code || "")) bad("MFA コード（6 桁）を入れます"); A.acct.signedIn = "root"; logEvent("ConsoleLogin", "root"); return; }
    const x = A.iam.users.find((y) => y.name === u); if (!x || !x.console) bad("ユーザー名かパスワードが違います（またはコンソールアクセスが無効）"); if (x.pw !== pw) bad("ユーザー名かパスワードが違います");
    if (x.mfa && !/^\d{6}$/.test(code || "")) bad("MFA コード（6 桁）を入れます");
    A.acct.signedIn = u; logEvent("ConsoleLogin", u); A.track.signedUser = u;
  },
  role(o) {
    need("iam:CreateRole"); if (!/^[\w+=,.@-]{1,64}$/.test(o.name || "")) bad("ロール名を入れます"); if (A.iam.roles.some((r) => r.name === o.name)) bad("同じ名前のロールがあります");
    A.iam.roles.push({ name: o.name, trust: o.trust || "ec2", policies: o.policies || [] }); logEvent("CreateRole", o.name);
  },
  rolePolicy(r, p, on) { need("iam:AttachRolePolicy"); const x = A.iam.roles.find((y) => y.name === r); if (on && !x.policies.includes(p)) x.policies.push(p); if (!on) x.policies = x.policies.filter((y) => y !== p); logEvent(on ? "AttachRolePolicy" : "DetachRolePolicy", `${r} ← ${p}`); },
  trail(o) { need("cloudtrail:CreateTrail"); if (!o.name) bad("証跡名を入れます"); const b = `aws-cloudtrail-logs-${ACCT}-${hex(8)}`; A.s3.push({ ...newBucket(b), objects: [{ key: `AWSLogs/${ACCT}/CloudTrail/ap-northeast-1/2026/11/28/${ACCT}_CloudTrail_ap-northeast-1_${hex(8)}.json.gz`, size: 2048 }], system: true }); A.acct.trail = { name: o.name, bucket: b, multi: !!o.multi, validate: !!o.validate }; logEvent("CreateTrail", o.name); },
  guardduty() { need("guardduty:CreateDetector"); A.acct.guardduty = true; logEvent("CreateDetector", "GuardDuty"); },
  // --- VPC ---
  vpc(o) {
    need("ec2:CreateVpc"); const er = validCidr(o.cidr, 16, 28); if (er) bad(er);
    if (!/^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(o.cidr)) bad("VPC にはプライベートアドレス（10.0.0.0/8・172.16.0.0/12・192.168.0.0/16）の範囲を使います");
    const v = { id: rid("vpc"), name: o.name || "", cidr: o.cidr, dnsHost: o.dnsHost !== false, stack: o.stack || null };
    if (v.name === "prod-vpc") A.track.built = true;
    A.vpcs.push(v); A.rts.push({ id: rid("rtb"), name: "", vpc: v.id, main: true, routes: [], assoc: [], stack: o.stack || null }); A.sgs.push({ id: rid("sg"), name: "default", vpc: v.id, desc: "default VPC security group", in: [{ proto: "all", port: "all", src: "self" }], stack: o.stack || null });
    logEvent("CreateVpc", label(v)); return v;
  },
  subnet(o) {
    need("ec2:CreateSubnet"); const v = vpcOf(o.vpc) || bad("VPC を選びます"); const er = validCidr(o.cidr, 16, 28); if (er) bad(er);
    if (!within(o.cidr, v.cidr)) bad(`サブネットの CIDR は VPC の範囲（${v.cidr}）の中にします`);
    const ov = A.subnets.find((s) => s.vpc === v.id && overlap(s.cidr, o.cidr)); if (ov) bad(`${o.cidr} は既存のサブネット ${nm(ov)}（${ov.cidr}）と重なっています`);
    if (!AZS.includes(o.az)) bad("アベイラビリティーゾーンを選びます");
    const s = { id: rid("subnet"), name: o.name || "", vpc: v.id, cidr: o.cidr, az: o.az, mapPublic: !!o.mapPublic, stack: o.stack || null }; A.subnets.push(s); logEvent("CreateSubnet", label(s)); return s;
  },
  igw(o) { need("ec2:CreateInternetGateway"); const g = { id: rid("igw"), name: o.name || "", vpc: null, stack: o.stack || null }; A.igws.push(g); logEvent("CreateInternetGateway", label(g)); return g; },
  attachIgw(gid, vid) { need("ec2:AttachInternetGateway"); const g = find("igws", gid); if (g.vpc) bad("このインターネットゲートウェイはすでにアタッチされています"); if (igwOfVpc(vid)) bad("その VPC にはすでに別のインターネットゲートウェイがあります（1 VPC に 1 つ）"); g.vpc = vid; logEvent("AttachInternetGateway", `${label(g)} → ${label(vpcOf(vid))}`); },
  detachIgw(gid) { need("ec2:DetachInternetGateway"); const g = find("igws", gid); if (!g.vpc) return; if (A.instances.some((i) => i.vpc === g.vpc && pubIpOf(i)) || A.nats.some((n) => n.vpc === g.vpc && n.state === "available") || A.albs.some((a) => a.vpc === g.vpc && a.scheme === "internet-facing")) bad("Network " + g.vpc + " has some mapped public address(es). パブリック IP を持つリソース（EC2・NAT・ALB）を先に消します"); g.vpc = null; },
  rt(o) { need("ec2:CreateRouteTable"); const v = vpcOf(o.vpc) || bad("VPC を選びます"); const r = { id: rid("rtb"), name: o.name || "", vpc: v.id, main: false, routes: [], assoc: [], stack: o.stack || null }; A.rts.push(r); logEvent("CreateRouteTable", label(r)); return r; },
  route(rtid, dst, target) {
    need("ec2:CreateRoute"); const r = find("rts", rtid); const er = validCidr(dst, 0, 32); if (er) bad("送信先：" + er);
    if (!target) bad("ターゲットを選びます");
    if (target.startsWith("igw-")) { const g = find("igws", target); if (!g || g.vpc !== r.vpc) bad("そのインターネットゲートウェイはこの VPC にアタッチされていません"); }
    if (target.startsWith("nat-")) { const n = find("nats", target); if (!n || n.vpc !== r.vpc) bad("その NAT ゲートウェイは別の VPC です"); }
    r.routes = r.routes.filter((x) => x.dst !== dst); r.routes.push({ dst, target }); logEvent("CreateRoute", `${nm(r)}：${dst} → ${target}`);
  },
  delRoute(rtid, dst) { need("ec2:DeleteRoute"); const r = find("rts", rtid); r.routes = r.routes.filter((x) => x.dst !== dst); logEvent("DeleteRoute", `${nm(r)}：${dst}`); },
  assoc(rtid, sid, on) { need("ec2:AssociateRouteTable"); const r = find("rts", rtid); const s = sub(sid); if (s.vpc !== r.vpc) bad("別の VPC のサブネットです"); A.rts.forEach((x) => (x.assoc = x.assoc.filter((y) => y !== sid))); if (on) r.assoc.push(sid); logEvent("AssociateRouteTable", `${nm(r)} ↔ ${nm(s)}`); },
  eip() { need("ec2:AllocateAddress"); const e = { id: "eipalloc-0" + hex(16), ip: randPublic(), assoc: null }; A.eips.push(e); logEvent("AllocateAddress", e.ip); return e; },
  releaseEip(id) { need("ec2:ReleaseAddress"); const e = find("eips", id); if (e.assoc) bad(`この Elastic IP は ${e.assoc} に関連付けられています。先に関連付けを解除（NAT ゲートウェイなら NAT を削除）します`); A.eips = A.eips.filter((x) => x !== e); logEvent("ReleaseAddress", e.ip); },
  nat(o) {
    need("ec2:CreateNatGateway");
    if (o.mode === "regional") { const v = vpcOf(o.vpc) || bad("VPC を選びます"); const n = { id: "nat-0" + hex(16), name: o.name || "", vpc: v.id, mode: "regional", state: "available", ip: randPublic(), subnet: null, stack: o.stack || null }; A.nats.push(n); logEvent("CreateNatGateway", label(n) + "（リージョナル）"); return n; }
    const s = sub(o.subnet) || bad("サブネットを選びます（パブリックサブネットに置きます）");
    const e = find("eips", o.eip) || bad("Elastic IP を割り当てて選びます"); if (e.assoc) bad("その Elastic IP はほかで使われています");
    const n = { id: "nat-0" + hex(16), name: o.name || "", vpc: s.vpc, subnet: s.id, mode: "zonal", state: "available", eip: e.id, ip: e.ip, privateIp: allocIp(s.id), stack: o.stack || null };
    e.assoc = n.id; A.nats.push(n); logEvent("CreateNatGateway", label(n)); return n;
  },
  delNat(id) { need("ec2:DeleteNatGateway"); const n = find("nats", id); n.state = "deleted"; const e = A.eips.find((x) => x.assoc === n.id); if (e) e.assoc = null; A.nats = A.nats.filter((x) => x !== n); logEvent("DeleteNatGateway", label(n) + "（ルートは blackhole になります。Elastic IP は解放するまで課金）"); },
  sg(o) {
    need("ec2:CreateSecurityGroup"); const v = vpcOf(o.vpc) || bad("VPC を選びます"); if (!o.name) bad("セキュリティグループ名を入れます"); if (A.sgs.some((g) => g.vpc === v.id && g.name === o.name)) bad("この VPC に同じ名前のセキュリティグループがあります");
    const g = { id: rid("sg"), name: o.name, vpc: v.id, desc: o.desc || o.name, in: [], stack: o.stack || null }; A.sgs.push(g); logEvent("CreateSecurityGroup", label(g)); return g;
  },
  rule(gid, r) {
    need("ec2:AuthorizeSecurityGroupIngress"); const g = sgOf(gid);
    if (r.proto !== "icmp" && r.port !== "all" && !/^\d+(-\d+)?$/.test(String(r.port))) bad("ポートを入れます（例：80、3306、1024-65535）");
    if (!r.src) bad("ソースを入れます（CIDR か、セキュリティグループ）");
    if (r.src.startsWith("sg-")) { if (!sgOf(r.src) || sgOf(r.src).vpc !== g.vpc) bad("ソースのセキュリティグループは同じ VPC のものを選びます"); } else { const er = validCidr(r.src, 0, 32); if (er) bad("ソース：" + er); }
    if (g.in.some((x) => x.proto === r.proto && String(x.port) === String(r.port) && x.src === r.src)) bad("InvalidPermission.Duplicate：同じルールがすでにあります");
    g.in.push({ proto: r.proto, port: r.proto === "icmp" ? "all" : r.port === "all" ? "all" : String(r.port), src: r.src, desc: r.desc || "" }); logEvent("AuthorizeSecurityGroupIngress", `${nm(g)}：${r.proto}/${r.port} ← ${r.src}`);
  },
  delRule(gid, k) { need("ec2:RevokeSecurityGroupIngress"); const g = sgOf(gid); const x = g.in.splice(k, 1)[0]; logEvent("RevokeSecurityGroupIngress", `${nm(g)}：${x.proto}/${x.port} ← ${x.src}`); },
  endpoint(o) {
    need("ec2:CreateVpcEndpoint"); const v = vpcOf(o.vpc) || bad("VPC を選びます");
    if (o.svc === "s3") { const e = { id: "vpce-0" + hex(16), vpc: v.id, svc: "s3", kind: "gateway", rts: o.rts || [] }; if (!e.rts.length) bad("ゲートウェイ型は、使わせたいサブネットのルートテーブルを選びます"); A.endpoints.push(e); A.rts.filter((r) => e.rts.includes(r.id)).forEach((r) => r.routes.push({ dst: "pl-s3", target: e.id })); logEvent("CreateVpcEndpoint", "s3（ゲートウェイ）"); return e; }
    const e = { id: "vpce-0" + hex(16), vpc: v.id, svc: o.svc, kind: "interface" }; A.endpoints.push(e); logEvent("CreateVpcEndpoint", o.svc + "（インターフェイス）"); return e;
  },
  delEndpoint(id) { const e = find("endpoints", id); A.endpoints = A.endpoints.filter((x) => x !== e); A.rts.forEach((r) => (r.routes = r.routes.filter((x) => x.target !== id))); },
  delSubnet(id) { need("ec2:DeleteSubnet"); const s = sub(id); if (A.instances.some((i) => i.subnet === id && i.state !== "terminated") || A.nats.some((n) => n.subnet === id) || A.albs.some((a) => a.subnets.includes(id)) || A.rds.some((r) => r.subnet === id) || A.dbsgs.some((g) => g.subnets.includes(id))) bad(`DependencyViolation：サブネット ${nm(s)} の中にまだリソース（EC2・NAT・ALB・RDS・DB サブネットグループ）があります`); A.subnets = A.subnets.filter((x) => x !== s); A.rts.forEach((r) => (r.assoc = r.assoc.filter((y) => y !== id))); A.asgs.forEach((g) => (g.subnets = g.subnets.filter((y) => y !== id))); },
  delSg(id) { need("ec2:DeleteSecurityGroup"); const g = sgOf(id); if (g.name === "default") bad("default のセキュリティグループは削除できません（VPC と一緒に消えます）"); const used = [...A.instances.filter((i) => i.state !== "terminated" && i.sgs.includes(id)).map((i) => nm(i)), ...A.albs.filter((a) => a.sgs.includes(id)).map((a) => a.name), ...A.rds.filter((r) => r.sgs.includes(id)).map((r) => r.id), ...A.sgs.filter((x) => x.in.some((r) => r.src === id)).map((x) => "SG " + x.name), ...A.lts.filter((l) => l.cfg.sgs.includes(id)).map((l) => "起動テンプレート " + l.name)]; if (used.length) bad(`DependencyViolation：${nm(g)} はまだ使われています（${used.join("・")}）`); A.sgs = A.sgs.filter((x) => x !== g); },
  delVpc(id) {
    need("ec2:DeleteVpc"); const v = vpcOf(id);
    const left = [...A.instances.filter((i) => i.vpc === id && i.state !== "terminated").map((i) => "EC2 " + nm(i)), ...A.nats.filter((n) => n.vpc === id).map((n) => "NAT " + nm(n)), ...A.albs.filter((a) => a.vpc === id).map((a) => "ALB " + a.name), ...A.rds.filter((r) => r.vpc === id).map((r) => "RDS " + r.id), ...A.endpoints.filter((e) => e.vpc === id).map((e) => "エンドポイント " + e.svc)];
    if (left.length) bad(`この VPC の中にまだネットワークインターフェイスを持つリソースがあります：${left.join("・")}。先にそれらを削除します`);
    A.dbsgs = A.dbsgs.filter((g) => g.vpc !== id); A.subnets = A.subnets.filter((s) => s.vpc !== id); A.rts = A.rts.filter((r) => r.vpc !== id); A.sgs = A.sgs.filter((g) => g.vpc !== id); A.tgs = A.tgs.filter((t) => t.vpc !== id);
    A.igws.filter((g) => g.vpc === id).forEach((g) => (g.vpc = null)); A.vpcs = A.vpcs.filter((x) => x !== v); logEvent("DeleteVpc", label(v));
  },
  delIgw(id) { const g = find("igws", id); if (g.vpc) bad("アタッチ中のインターネットゲートウェイは削除できません。先にデタッチします"); A.igws = A.igws.filter((x) => x !== g); },
  delRt(id) { const r = find("rts", id); if (r.main) bad("メインルートテーブルは削除できません"); if (r.assoc.length) bad("サブネットが関連付けられています。先に関連付けを外します"); A.rts = A.rts.filter((x) => x !== r); },
  // --- EC2 ---
  lt(o) { need("ec2:CreateLaunchTemplate"); if (!o.name) bad("テンプレート名を入れます"); if (A.lts.some((l) => l.name === o.name)) bad("同じ名前のテンプレートがあります"); const t = { id: "lt-0" + hex(16), name: o.name, ver: 1, cfg: { ...o.cfg } }; delete t.cfg.subnet; A.lts.push(t); logEvent("CreateLaunchTemplate", o.name); return t; },
  delVol(id) { need("ec2:DeleteVolume"); const v = find("volumes", id); if (v.state === "in-use") bad("使用中のボリュームは削除できません（インスタンスからデタッチします）"); A.volumes = A.volumes.filter((x) => x !== v); logEvent("DeleteVolume", id); },
  // --- ELB ---
  tg(o) { need("elasticloadbalancing:CreateTargetGroup"); if (!/^[A-Za-z0-9-]{1,32}$/.test(o.name || "")) bad("ターゲットグループ名は英数字とハイフン 32 文字以内です"); if (A.tgs.some((t) => t.name === o.name)) bad("同じ名前のターゲットグループがあります"); const v = vpcOf(o.vpc) || bad("VPC を選びます"); const t = { id: "tg-" + hex(16), name: o.name, vpc: v.id, port: +o.port || 80, path: o.path || "/", targets: [] }; A.tgs.push(t); logEvent("CreateTargetGroup", o.name); return t; },
  register(tgid, iid, on) { const t = find("tgs", tgid); const i = instOf(iid); if (on && i.vpc !== t.vpc) bad("ターゲットグループと同じ VPC のインスタンスを選びます"); t.targets = t.targets.filter((x) => x !== iid); if (on) t.targets.push(iid); logEvent(on ? "RegisterTargets" : "DeregisterTargets", `${t.name} ↔ ${nm(i)}`); },
  alb(o) {
    need("elasticloadbalancing:CreateLoadBalancer"); if (!/^[A-Za-z0-9-]{1,32}$/.test(o.name || "")) bad("ロードバランサー名は英数字とハイフン 32 文字以内です"); if (A.albs.some((a) => a.name === o.name)) bad("同じ名前のロードバランサーがあります");
    const v = vpcOf(o.vpc) || bad("VPC を選びます"); const subs = (o.subnets || []).map(sub);
    if (new Set(subs.map((s) => s.az)).size < 2) bad("ALB は 2 つ以上の AZ のサブネットを選びます（1 AZ につき 1 サブネット）");
    if (new Set(subs.map((s) => s.az)).size !== subs.length) bad("同じ AZ のサブネットを 2 つ選ぶことはできません");
    if (!(o.sgs || []).length) bad("セキュリティグループを選びます");
    const t = find("tgs", o.tg) || bad("リスナーの転送先（ターゲットグループ）を選びます"); if (t.vpc !== v.id) bad("ターゲットグループは同じ VPC のものを選びます");
    const a = { id: hex(16), name: o.name, scheme: o.scheme || "internet-facing", vpc: v.id, subnets: o.subnets.slice(), sgs: o.sgs.slice(), listeners: [{ port: 80, proto: "HTTP", tg: t.id }], dns: `${o.name}-${Math.floor(1e8 + rnd() * 9e8)}.ap-northeast-1.elb.amazonaws.com`, state: "active" };
    A.albs.push(a); logEvent("CreateLoadBalancer", o.name); return a;
  },
  delAlb(id) { need("elasticloadbalancing:DeleteLoadBalancer"); const a = find("albs", id); A.albs = A.albs.filter((x) => x !== a); logEvent("DeleteLoadBalancer", a.name); },
  delTg(id) { const t = find("tgs", id); if (A.albs.some((a) => a.listeners.some((l) => l.tg === t.id))) bad("ResourceInUse：リスナーが使っているターゲットグループは削除できません。先にロードバランサーを削除します"); if (A.asgs.some((g) => g.tgs.includes(t.name))) bad("Auto Scaling グループが使っています"); A.tgs = A.tgs.filter((x) => x !== t); },
  asg(o) {
    need("autoscaling:CreateAutoScalingGroup"); if (!o.name) bad("グループ名を入れます"); if (A.asgs.some((g) => g.name === o.name)) bad("同じ名前のグループがあります");
    if (!A.lts.some((l) => l.name === o.lt)) bad("起動テンプレートを選びます"); if (!(o.subnets || []).length) bad("サブネットを選びます");
    const mn = +o.min, ds = +o.desired, mx = +o.max; if (!(mn <= ds && ds <= mx) || mx < 1) bad("最小 ≦ 希望 ≦ 最大 にします");
    const g = { name: o.name, lt: o.lt, subnets: o.subnets.slice(), min: mn, desired: ds, max: mx, tgs: o.tg ? [find("tgs", o.tg).name] : [], hc: o.hc || "EC2", policy: +o.policy || 0 };
    A.asgs.push(g); logEvent("CreateAutoScalingGroup", g.name); asgReconcile(g, false); return g;
  },
  asgUpdate(name, o) { const g = A.asgs.find((x) => x.name === name); Object.assign(g, o); if (!(g.min <= g.desired && g.desired <= g.max)) bad("最小 ≦ 希望 ≦ 最大 にします"); asgReconcile(g, false); logEvent("UpdateAutoScalingGroup", name); },
  delAsg(name) { const g = A.asgs.find((x) => x.name === name); asgInstances(g).forEach((i) => termInst(i, "Auto Scaling グループの削除")); A.asgs = A.asgs.filter((x) => x !== g); A.alarms.forEach((al) => { if (al.asg === name) al.asg = ""; }); logEvent("DeleteAutoScalingGroup", name); },
  // --- RDS ---
  dbsg(o) { need("rds:CreateDBSubnetGroup"); if (!o.name) bad("名前を入れます"); if (A.dbsgs.some((g) => g.name === o.name)) bad("同じ名前のグループがあります"); const v = vpcOf(o.vpc) || bad("VPC を選びます"); const subs = (o.subnets || []).map(sub); if (subs.some((s) => s.vpc !== v.id)) bad("同じ VPC のサブネットを選びます"); if (new Set(subs.map((s) => s.az)).size < 2) bad("DBSubnetGroupDoesNotCoverEnoughAZs：2 つ以上の AZ のサブネットを含めます"); A.dbsgs.push({ name: o.name, vpc: v.id, subnets: o.subnets.slice() }); logEvent("CreateDBSubnetGroup", o.name); },
  delRds(id, snap) { need("rds:DeleteDBInstance"); const r = A.rds.find((x) => x.id === id); if (r.delProt) bad("削除保護が有効です。先に変更で削除保護をオフにします"); if (snap) A.snaps.push({ id: `${id}-final-${hex(4)}`, size: r.storage, kind: "rds" }); A.rds = A.rds.filter((x) => x !== r); logEvent("DeleteDBInstance", id + (snap ? "（最終スナップショットあり）" : "")); },
  // --- S3 ---
  bucket(name) { need("s3:CreateBucket"); const er = bucketErr(name); if (er) bad(er); const b = newBucket(name); A.s3.push(b); logEvent("CreateBucket", name); return b; },
  bpa(bn, k, on) { const b = A.s3.find((x) => x.name === bn); b.bpa[k] = on; logEvent("PutPublicAccessBlock", `${bn}：${k}=${on}`); },
  putPolicy(bn, txt) {
    const b = A.s3.find((x) => x.name === bn); const p = parsePolicy(txt); if (p.err) bad("MalformedPolicy：" + p.err);
    const isPub = p.st.some((s) => s.Effect === "Allow" && (s.Principal === "*" || (s.Principal && s.Principal.AWS === "*")));
    if (isPub && b.bpa.blockPolicy) bad("アクセス拒否：このバケットポリシーはパブリックアクセスを許可しますが、ブロックパブリックアクセス（新しいパブリックバケットポリシーをブロック）が有効なので保存できません");
    for (const s of p.st) for (const r of arr(s.Resource)) if (!String(r).startsWith(`arn:aws:s3:::${bn}`)) bad(`MalformedPolicy：Policy has invalid resource（Resource ${r} はこのバケットではありません）`);
    b.policy = txt; logEvent("PutBucketPolicy", bn);
  },
  upload(bn, key, size, body) { const b = A.s3.find((x) => x.name === bn); b.objects = b.objects.filter((o) => o.key !== key || b.versioning === "有効"); b.objects.push({ key, size, body: body || "", cls: "STANDARD" }); logEvent("PutObject", `s3://${bn}/${key}`); },
  delBucket(bn) { need("s3:DeleteBucket"); const b = A.s3.find((x) => x.name === bn); if (b.objects.length) bad("BucketNotEmpty：バケットが空ではありません。先に「空にする」でオブジェクト（バージョンを含む）を削除します"); if (A.cf.some((d) => d.origin === bn)) bad("CloudFront のオリジンとして使われています"); A.s3 = A.s3.filter((x) => x !== b); logEvent("DeleteBucket", bn); },
  // --- CloudFront ---
  dist(o) { need("cloudfront:CreateDistribution"); const b = A.s3.find((x) => x.name === o.origin) || bad("オリジン（S3 バケット）を選びます"); const d = { id: "E" + hex(13).toUpperCase(), domain: `d${hex(13)}.cloudfront.net`, origin: b.name, oac: !!o.oac, root: o.root || "", state: "Deployed", enabled: true, waf: !!o.waf }; A.cf.push(d); logEvent("CreateDistribution", d.domain); return d; },
  cfPolicyText(d) { return JSON.stringify({ Version: "2008-10-17", Id: "PolicyForCloudFrontPrivateContent", Statement: [{ Sid: "AllowCloudFrontServicePrincipal", Effect: "Allow", Principal: { Service: "cloudfront.amazonaws.com" }, Action: "s3:GetObject", Resource: `arn:aws:s3:::${d.origin}/*`, Condition: { StringEquals: { "AWS:SourceArn": cfArn(d) } } }] }, null, 2); },
  disableDist(id) { const d = find("cf", id); d.enabled = false; d.state = "Deployed"; },
  delDist(id) { const d = find("cf", id); if (d.enabled) bad("有効なディストリビューションは削除できません。先に「無効化」してデプロイ完了を待ちます"); A.cf = A.cf.filter((x) => x !== d); logEvent("DeleteDistribution", d.domain); },
  // --- 監視・通知 ---
  topic(name) { need("sns:CreateTopic"); if (!/^[A-Za-z0-9_-]{1,256}$/.test(name || "")) bad("トピック名は英数字・ハイフン・アンダースコアです"); if (A.sns.some((t) => t.name === name)) bad("同じ名前のトピックがあります"); A.sns.push({ name, subs: [] }); logEvent("CreateTopic", name); },
  subscribe(tn, ep) { const t = A.sns.find((x) => x.name === tn); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ep || "")) bad("メールアドレスを入れます"); t.subs.push({ proto: "email", ep, confirmed: false }); mail(`AWS Notification - Subscription Confirmation`, `トピック ${tn} の通知を受け取るように申し込まれました。受け取るには下のリンクで確認してください（確認するまで通知は届きません）。\n宛先：${ep}`, `confirm:${tn}:${ep}`); logEvent("Subscribe", `${tn} ← ${ep}`); },
  confirm(tn, ep) { const t = A.sns.find((x) => x.name === tn); const s = t && t.subs.find((x) => x.ep === ep); if (s) { s.confirmed = true; A.track.snsConfirmed = true; } },
  alarm(o) { need("cloudwatch:PutMetricAlarm"); if (!o.name) bad("アラーム名を入れます"); if (A.alarms.some((x) => x.name === o.name)) bad("同じ名前のアラームがあります"); if (!o.asg && !o.inst) bad("対象（Auto Scaling グループかインスタンス）を選びます"); if (!(+o.th >= 0)) bad("しきい値を入れます"); A.alarms.push({ name: o.name, metric: o.metric || "CPUUtilization", asg: o.asg || "", inst: o.inst || "", th: +o.th, periods: +o.periods || 2, topic: o.topic || "", state: "INSUFFICIENT_DATA" }); logEvent("PutMetricAlarm", o.name); evalAlarms(); },
  // --- バックアップ ---
  plan(o) { need("backup:CreateBackupPlan"); if (!o.name) bad("プラン名を入れます"); if (!(+o.retain >= 1)) bad("保持期間（日）を入れます"); A.backup.plans = A.backup.plans.filter((p) => p.name !== o.name); A.backup.plans.push({ name: o.name, schedule: o.schedule || "毎日 05:00（UTC）", retain: +o.retain, tag: o.tag || "", resources: o.resources || [] }); logEvent("CreateBackupPlan", o.name); },
};
// 実行（エラーを画面メッセージにする）
function doOp(fn) { try { const r = fn(); return { ok: true, r }; } catch (e) { if (e instanceof Bad || e instanceof Denied) return { ok: false, e: e.message }; console.error(e); return { ok: false, e: "内部エラー：" + e.message }; } }

// ---- IaC ジェネレーター（いまの VPC 構成を CloudFormation テンプレートにする） ----
function iacTemplate(vname) {
  const v = A.vpcs.find((x) => x.name === vname); if (!v) return null;
  const L = (id) => id.replace(/[^A-Za-z0-9]/g, "").slice(0, 30);
  const key = (r, pre) => pre + L((r.name || r.id).replace(/(^|-)(\w)/g, (_, a, b) => b.toUpperCase()));
  let y = `AWSTemplateFormatVersion: "2010-09-09"\nDescription: ${vname} のネットワーク（演習環境の IaC ジェネレーターが出力）\nParameters:\n  EnvName:\n    Type: String\n    Default: prod\n  VpcCidr:\n    Type: String\n    Default: ${v.cidr}\nResources:\n  Vpc:\n    Type: AWS::EC2::VPC\n    Properties:\n      CidrBlock: !Ref VpcCidr\n      EnableDnsHostnames: true\n      Tags: [{ Key: Name, Value: !Sub "\${EnvName}-vpc" }]\n`;
  const subs = A.subnets.filter((s) => s.vpc === v.id);
  subs.forEach((s, k) => { const oct = s.cidr.split(".")[2]; y += `  ${key(s, "Subnet")}:\n    Type: AWS::EC2::Subnet\n    Properties:\n      VpcId: !Ref Vpc\n      CidrBlock: !Select [${k}, !Cidr [!Ref VpcCidr, ${subs.length}, ${32 - cp(s.cidr)[1]}]]   # 元は ${s.cidr}\n      AvailabilityZone: ${s.az}\n      Tags: [{ Key: Name, Value: !Sub "\${EnvName}-${(s.name || "subnet").replace(/^(prod-)?/, "")}" }]\n`; void oct; });
  const g = igwOfVpc(v.id); if (g) y += `  InternetGateway:\n    Type: AWS::EC2::InternetGateway\n  GatewayAttachment:\n    Type: AWS::EC2::VPCGatewayAttachment\n    Properties: { VpcId: !Ref Vpc, InternetGatewayId: !Ref InternetGateway }\n`;
  for (const r of A.rts.filter((x) => x.vpc === v.id && !x.main)) {
    const k = key(r, "Rt"); y += `  ${k}:\n    Type: AWS::EC2::RouteTable\n    Properties: { VpcId: !Ref Vpc }\n`;
    r.routes.filter((x) => x.dst !== "pl-s3").forEach((x, j) => { y += `  ${k}Route${j}:\n    Type: AWS::EC2::Route\n    Properties:\n      RouteTableId: !Ref ${k}\n      DestinationCidrBlock: ${x.dst}\n      ${x.target.startsWith("igw") ? "GatewayId: !Ref InternetGateway" : "NatGatewayId: !Ref " + key(A.nats.find((n) => n.id === x.target) || { id: "Nat" }, "Nat")}\n`; });
    r.assoc.forEach((s, j) => { y += `  ${k}Assoc${j}:\n    Type: AWS::EC2::SubnetRouteTableAssociation\n    Properties: { RouteTableId: !Ref ${k}, SubnetId: !Ref ${key(sub(s), "Subnet")} }\n`; });
  }
  for (const n of A.nats.filter((x) => x.vpc === v.id)) y += `  ${key(n, "Nat")}Eip:\n    Type: AWS::EC2::EIP\n  ${key(n, "Nat")}:\n    Type: AWS::EC2::NatGateway\n    Properties:\n      AllocationId: !GetAtt ${key(n, "Nat")}Eip.AllocationId\n      SubnetId: !Ref ${n.subnet ? key(sub(n.subnet), "Subnet") : "（リージョナル）"}\n`;
  for (const s of A.sgs.filter((x) => x.vpc === v.id && x.name !== "default")) y += `  ${key(s, "Sg")}:\n    Type: AWS::EC2::SecurityGroup\n    Properties:\n      GroupDescription: ${s.desc}\n      VpcId: !Ref Vpc\n      SecurityGroupIngress:\n${s.in.map((r) => `        - { IpProtocol: ${r.proto === "all" ? "-1" : r.proto}, FromPort: ${r.port === "all" ? -1 : String(r.port).split("-")[0]}, ToPort: ${r.port === "all" ? -1 : String(r.port).split("-").pop()}, ${String(r.src).startsWith("sg-") ? "SourceSecurityGroupId: !Ref " + key(sgOf(r.src), "Sg") : "CidrIp: " + r.src} }`).join("\n") || "        []"}\n`;
  return y + `Outputs:\n  VpcId:\n    Value: !Ref Vpc\n`;
}
function stackCreate(name, env, cidr) {
  need("cloudformation:CreateStack");
  if (!/^[A-Za-z][A-Za-z0-9-]{0,127}$/.test(name || "")) bad("スタック名は英字で始まる英数字とハイフンです"); if (A.stacks.some((s) => s.name === name && s.status !== "DELETE_COMPLETE")) bad("AlreadyExistsException：同じ名前のスタックがあります");
  const src = A.vpcs.find((x) => x.name === "prod-vpc") || bad("元にする prod-vpc がありません"); const er = validCidr(cidr, 16, 16); if (er) bad("VpcCidr：" + er + "（演習では /16 にします）");
  if (A.vpcs.some((v) => overlap(v.cidr, cidr) && !v.def)) bad(`VpcCidr ${cidr} が既存の VPC と重なっています（将来つなぐときに困るので、環境ごとに重ならない範囲にします）`);
  const st = { name, status: "CREATE_COMPLETE", params: { EnvName: env, VpcCidr: cidr }, res: [], at: nowStr() };
  const v = OPS.vpc({ name: `${env}-vpc`, cidr, stack: name }); st.res.push(["AWS::EC2::VPC", v.id]);
  const map = {}; const subs = A.subnets.filter((s) => s.vpc === src.id);
  for (const s of subs) { const parts = s.cidr.split("."); const nc = cidr.split(".").slice(0, 2).concat(parts.slice(2)).join("."); const ns = OPS.subnet({ name: s.name.replace(/^prod-?/, "").replace(/^/, env + "-"), vpc: v.id, cidr: nc, az: s.az, stack: name }); map[s.id] = ns.id; st.res.push(["AWS::EC2::Subnet", ns.id]); }
  if (igwOfVpc(src.id)) { const g = OPS.igw({ name: env + "-igw", stack: name }); OPS.attachIgw(g.id, v.id); st.res.push(["AWS::EC2::InternetGateway", g.id]); for (const r of A.rts.filter((x) => x.vpc === src.id && !x.main && x.routes.some((y) => y.target.startsWith("igw")))) { const nr = OPS.rt({ name: env + "-" + (r.name || "public-rt").replace(/^prod-?/, ""), vpc: v.id, stack: name }); OPS.route(nr.id, "0.0.0.0/0", g.id); r.assoc.forEach((s) => map[s] && OPS.assoc(nr.id, map[s], true)); st.res.push(["AWS::EC2::RouteTable", nr.id]); } }
  for (const s of A.sgs.filter((x) => x.vpc === src.id && x.name !== "default")) { const ng = OPS.sg({ name: s.name, vpc: v.id, desc: s.desc, stack: name }); st.res.push(["AWS::EC2::SecurityGroup", ng.id]); map[s.id] = ng.id; }
  for (const s of A.sgs.filter((x) => x.vpc === src.id && x.name !== "default")) for (const r of s.in) { try { OPS.rule(map[s.id], { ...r, src: String(r.src).startsWith("sg-") ? map[r.src] || r.src : r.src }); } catch (e) { /* 参照先がないルールは飛ばす */ } }
  A.stacks.push(st); logEvent("CreateStack", `${name}（リソース ${st.res.length} 個）`); A.track.stackCreated = name; return st;
}
function stackDelete(name) {
  const st = A.stacks.find((s) => s.name === name && s.status === "CREATE_COMPLETE"); if (!st) return;
  const v = A.vpcs.find((x) => x.stack === name);
  if (v) { const busy = A.instances.some((i) => i.vpc === v.id && i.state !== "terminated") || A.nats.some((n) => n.vpc === v.id) || A.albs.some((a) => a.vpc === v.id) || A.rds.some((r) => r.vpc === v.id); if (busy) { st.status = "DELETE_FAILED"; bad("DELETE_FAILED：スタックの外で追加したリソース（EC2 など）が VPC に残っているので削除できません"); } A.igws.filter((g) => g.stack === name).forEach((g) => { g.vpc = null; }); A.igws = A.igws.filter((g) => g.stack !== name); OPS.delVpc(v.id); }
  st.status = "DELETE_COMPLETE"; logEvent("DeleteStack", name); A.track.stackDeleted = true;
}
