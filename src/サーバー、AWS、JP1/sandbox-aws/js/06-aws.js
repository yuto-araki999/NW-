// ===== AWS の状態モデルと通信の判定 =====
let A;
const ACCT = "123456789012", REGION = "ap-northeast-1";
const AZS = ["ap-northeast-1a", "ap-northeast-1c", "ap-northeast-1d"];
const AZID = { "ap-northeast-1a": "apne1-az4", "ap-northeast-1c": "apne1-az1", "ap-northeast-1d": "apne1-az2" };
const KVER = "6.1.158-180.294.amzn2023.x86_64";
const rid = (p) => `${p}-0${hex(16)}`;
const AMIS = [
  { id: "ami-0f8a3c27d1b9e4a51", os: "al2023", arch: "x86_64", label: "Amazon Linux 2023 AMI（x86_64）", name: "al2023-ami-2023.9.20261110.0-kernel-6.1-x86_64" },
  { id: "ami-0b27e6f1c94d3a8e2", os: "al2023", arch: "arm64", label: "Amazon Linux 2023 AMI（arm64 / Graviton）", name: "al2023-ami-2023.9.20261110.0-kernel-6.1-arm64" },
  { id: "ami-07c91d5e2a3f6b804", os: "ubuntu", arch: "x86_64", label: "Ubuntu Server 24.04 LTS（x86_64）", name: "ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server" },
  { id: "ami-0d4e5a6b7c8f9e012", os: "windows", arch: "x86_64", label: "Microsoft Windows Server 2025 Base", name: "Windows_Server-2025-Japanese-Full-Base" },
];
// 料金は演習用の概算（東京リージョンのオンデマンド料金を目安にした USD/時間）
const ITYPES = {
  "t3.micro": { cpu: 2, mem: 1, arch: "x86_64", usd: 0.0136 }, "t3.small": { cpu: 2, mem: 2, arch: "x86_64", usd: 0.0272 }, "t3.medium": { cpu: 2, mem: 4, arch: "x86_64", usd: 0.0544 },
  "t4g.micro": { cpu: 2, mem: 1, arch: "arm64", usd: 0.0108 }, "t4g.small": { cpu: 2, mem: 2, arch: "arm64", usd: 0.0216 },
  "m7i.large": { cpu: 2, mem: 8, arch: "x86_64", usd: 0.13 }, "c7i.large": { cpu: 2, mem: 4, arch: "x86_64", usd: 0.107 }, "m7i.4xlarge": { cpu: 16, mem: 64, arch: "x86_64", usd: 1.04 },
};
const DBCLASS = { "db.t4g.micro": { usd: 0.025, cpu: 2, mem: 1 }, "db.t4g.small": { usd: 0.05, cpu: 2, mem: 2 }, "db.t4g.medium": { usd: 0.1, cpu: 2, mem: 4 }, "db.m7g.large": { usd: 0.23, cpu: 2, mem: 8 } };
const PRICE = { nat: 0.062, alb: 0.0243, ipv4: 0.005, ebsGB: 0.096 / 730, s3GB: 0.025 / 730, snapGB: 0.05 / 730, rdsGB: 0.138 / 730, vpce: 0.014 };
const POLICIES = [
  ["AdministratorAccess", "すべてのサービス・すべての操作を許可"], ["PowerUserAccess", "IAM・Organizations 以外のすべてを許可"], ["ReadOnlyAccess", "すべてのサービスを読み取りだけ許可"],
  ["AmazonSSMManagedInstanceCore", "EC2 を Systems Manager（Session Manager など）で管理するための最小限の権限"], ["AmazonS3ReadOnlyAccess", "S3 の読み取り"], ["AmazonS3FullAccess", "S3 のすべての操作"],
  ["CloudWatchAgentServerPolicy", "CloudWatch エージェントがメトリクスとログを送る権限"], ["AmazonEC2ReadOnlyAccess", "EC2 の読み取り"], ["AmazonRDSFullAccess", "RDS のすべての操作"],
];
const TAKEN_BUCKETS = ["test", "backup", "backups", "my-bucket", "mybucket", "web", "data", "logs", "aws-study", "example", "images", "static", "site", "website", "dev", "prod", "test-bucket", "my-site", "files", "share", "upload", "uploads", "assets"];

function freshAws() {
  const dv = { id: rid("vpc"), name: "", cidr: "172.31.0.0/16", def: true };
  const dig = { id: rid("igw"), name: "", vpc: dv.id };
  const dsubs = [["ap-northeast-1a", "172.31.32.0/20"], ["ap-northeast-1c", "172.31.0.0/20"], ["ap-northeast-1d", "172.31.16.0/20"]].map(([az, c]) => ({ id: rid("subnet"), name: "", vpc: dv.id, cidr: c, az, mapPublic: true, def: true }));
  const drt = { id: rid("rtb"), name: "", vpc: dv.id, main: true, routes: [{ dst: "0.0.0.0/0", target: dig.id }], assoc: [] };
  const dsg = { id: rid("sg"), name: "default", vpc: dv.id, desc: "default VPC security group", in: [{ proto: "all", port: "all", src: "self" }] };
  return {
    v: 1, acct: { signedIn: "root", rootMfa: false, rootKeys: true, budgets: [], trail: null, guardduty: false, findings: [] },
    iam: { users: [], groups: [], roles: [] },
    vpcs: [dv], subnets: dsubs, igws: [dig], rts: [drt], sgs: [dsg], eips: [], nats: [], endpoints: [],
    instances: [], volumes: [], snaps: [], lts: [], tgs: [], albs: [], asgs: [], dbsgs: [], rds: [], s3: [], cf: [], sns: [], alarms: [],
    backup: { plans: [], points: [] }, stacks: [], events: [], mail: [], clock: 0,
    m: {}, track: {}, done: {}, cur: "A-1", ws: "console", page: "home", ui: {}, term: {}, termMid: null, seen: {},
  };
}
const nowStr = () => { const d = new Date(Date.UTC(2026, 10, 28, 0, 0) + (A.clock || 0) * 60000); return d.toISOString().replace("T", " ").slice(0, 16) + " UTC"; };
const find = (list, id) => (A[list] || []).find((x) => x.id === id || x.name === id) || null;
const sub = (id) => A.subnets.find((s) => s.id === id) || null;
const vpcOf = (id) => A.vpcs.find((v) => v.id === id) || null;
const sgOf = (id) => A.sgs.find((s) => s.id === id) || null;
const instOf = (id) => A.instances.find((i) => i.id === id) || null;
const label = (r) => (r ? (r.name ? `${r.name}（${r.id}）` : r.id) : "—");
const nm = (r) => (r ? r.name || r.id : "—");
function logEvent(name, detail) { A.events.unshift({ t: nowStr(), user: whoShort(), name, detail: detail || "" }); if (A.events.length > 200) A.events.length = 200; }
function mail(subject, body, action) { A.mail.unshift({ id: hex(8), at: nowStr(), subject, body, action: action || null, read: false }); }

// ---- 権限 ----
function whoShort() { return A.acct.signedIn === "root" ? "root" : A.acct.signedIn; }
function principalPolicies() {
  if (A.acct.signedIn === "root") return ["*root*"];
  const u = A.iam.users.find((x) => x.name === A.acct.signedIn); if (!u) return [];
  return [...u.policies, ...A.iam.groups.filter((g) => u.groups.includes(g.name)).flatMap((g) => g.policies)];
}
function can(action) {
  const p = principalPolicies();
  if (p.includes("*root*") || p.includes("AdministratorAccess")) return true;
  const svc = action.split(":")[0]; const write = !/^\w+:(Describe|List|Get)/.test(action);
  if (p.includes("PowerUserAccess") && !["iam", "organizations", "account"].includes(svc)) return true;
  if (!write && p.includes("ReadOnlyAccess")) return true;
  return false;
}
class Denied extends Error {}
function need(action) { if (!can(action)) throw new Denied(`アクセス拒否：ユーザー arn:aws:iam::${ACCT}:user/${A.acct.signedIn} には ${action} を実行する権限がありません（アイデンティティベースのポリシーで許可されていません）`); }
class Bad extends Error {}
const bad = (m) => { throw new Bad(m); };

// ---- CIDR ----
const cp = (c) => { const [n, p] = String(c).split("/"); return [n, +p]; };
const inCidr = (ip, c) => { const [n, p] = cp(c); return validIp(ip) && inNet(ip, n, p); };
function validCidr(c, min = 16, max = 28) { if (!/^\d+\.\d+\.\d+\.\d+\/\d+$/.test(c || "")) return "CIDR の形式で入力します（例：10.0.0.0/16）"; const [n, p] = cp(c); if (!validIp(n)) return "IP アドレスが正しくありません"; if (p < min || p > max) return `プレフィックス長は /${min}〜/${max} にします`; if (((ip2n(n) & maskOf(p)) >>> 0) !== ip2n(n)) return `ネットワークアドレスがずれています（${n}/${p} のネットワークアドレスは ${n2ip((ip2n(n) & maskOf(p)) >>> 0)}）`; return null; }
const n2ip = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");
const within = (inner, outer) => { const [n, p] = cp(inner), [, op] = cp(outer); return p >= op && inCidr(n, outer); };
const overlap = (a, b) => within(a, b) || within(b, a);
const hostCount = (c) => 2 ** (32 - cp(c)[1]) - 5;
function allocIp(sid, used) {
  const s = sub(sid); const [n, p] = cp(s.cidr); const base = ip2n(n); const size = 2 ** (32 - p);
  const taken = new Set([...A.instances.filter((i) => i.state !== "terminated").map((i) => i.privateIp), ...A.rds.map((r) => r.ip), ...A.nats.map((x) => x.privateIp), ...(used || [])]);
  for (let k = 0; k < 400; k++) { const off = 4 + Math.floor(rnd() * Math.min(size - 6, 240)); const ip = n2ip(base + off); if (!taken.has(ip)) return ip; }
  return n2ip(base + 10);
}
const randPublic = () => `${[13, 18, 35, 52, 54, 57][Math.floor(rnd() * 6)]}.${Math.floor(rnd() * 200) + 20}.${Math.floor(rnd() * 250) + 1}.${Math.floor(rnd() * 250) + 1}`;

// ---- ルーティング ----
function rtOf(sid) { const s = sub(sid); if (!s) return null; return A.rts.find((r) => r.assoc.includes(sid)) || A.rts.find((r) => r.vpc === s.vpc && r.main) || null; }
function lookup(rt, ip) {
  if (!rt) return null; const v = vpcOf(rt.vpc);
  const c = [{ dst: v.cidr, target: "local" }, ...rt.routes.filter((r) => r.dst !== "pl-s3")].filter((r) => inCidr(ip, r.dst));
  c.sort((a, b) => cp(b.dst)[1] - cp(a.dst)[1]); return c[0] || null;
}
const igwOfVpc = (vid) => A.igws.find((g) => g.vpc === vid) || null;
function subnetPublic(sid) { const r = lookup(rtOf(sid), "8.8.8.8"); if (!r) return false; const g = A.igws.find((i) => i.id === r.target); return !!g && g.vpc === sub(sid).vpc; }
function natOk(n) {
  if (!n) return { ok: false, why: "ルートの宛先の NAT ゲートウェイがありません（削除されて blackhole になっています）" };
  if (n.state !== "available") return { ok: false, why: `NAT ゲートウェイ ${nm(n)} は ${n.state} です` };
  if (n.mode === "regional") return igwOfVpc(n.vpc) ? { ok: true, ip: n.ip } : { ok: false, why: "VPC にインターネットゲートウェイがありません（リージョナル NAT も最後は IGW から出ます）" };
  if (!subnetPublic(n.subnet)) return { ok: false, why: `NAT ゲートウェイ ${nm(n)} を置いたサブネットがパブリックではありません（そのサブネットのルートテーブルに IGW への経路がない）` };
  return { ok: true, ip: n.ip };
}
function egress(sid, publicIp) {
  const rt = rtOf(sid); if (!rt) return { ok: false, why: "サブネットがありません" };
  const r = lookup(rt, "8.8.8.8");
  if (!r) return { ok: false, why: `ルートテーブル ${nm(rt)} に 0.0.0.0/0（インターネット）への経路がありません` };
  if (r.target.startsWith("igw-")) {
    const g = A.igws.find((i) => i.id === r.target);
    if (!g || g.vpc !== sub(sid).vpc) return { ok: false, why: "ルートの宛先のインターネットゲートウェイが VPC にアタッチされていません（blackhole）" };
    if (!publicIp) return { ok: false, why: "パブリック IP がないので IGW からは出られません。プライベートサブネットからは NAT ゲートウェイ経由で出ます" };
    return { ok: true, via: "igw", ip: publicIp };
  }
  if (r.target.startsWith("nat-")) { const n = natOk(A.nats.find((x) => x.id === r.target)); return n.ok ? { ok: true, via: "nat", ip: n.ip } : n; }
  return { ok: false, why: "経路の宛先が正しくありません" };
}
function s3Path(sid, publicIp) { const rt = rtOf(sid); if (rt && A.endpoints.some((e) => e.kind === "gateway" && e.svc === "s3" && e.rts.includes(rt.id))) return { ok: true, via: "vpce" }; return egress(sid, publicIp); }
function hasIfEndpoints(vid, list) { return list.every((sv) => A.endpoints.some((e) => e.kind === "interface" && e.vpc === vid && e.svc === sv)); }
// セキュリティグループ（インバウンド）の判定。src = { ip, sgs }
function ruleMatch(r, proto, port, src, sgId) {
  if (r.proto !== "all" && r.proto !== proto) return false;
  if (r.port !== "all" && proto !== "icmp") { const [a, b] = String(r.port).split("-").map(Number); if (port < a || port > (b || a)) return false; }
  if (r.src === "self") return (src.sgs || []).includes(sgId);
  if (String(r.src).startsWith("sg-")) return (src.sgs || []).includes(r.src);
  return inCidr(src.ip, r.src);
}
function sgAllow(sgIds, proto, port, src) { return sgIds.some((id) => { const g = sgOf(id); return g && g.in.some((r) => ruleMatch(r, proto, port, src, id)); }); }

// ---- インスタンス ----
const pubIpOf = (i) => (i && i.state === "running" ? (A.eips.find((e) => e.assoc === i.id) || {}).ip || i.pubIp || null : null);
const roleOf = (i) => (i && i.role ? A.iam.roles.find((r) => r.name === i.role) : null);
const rolePol = (i) => (roleOf(i) ? roleOf(i).policies : []);
function ssmStatus(i) {
  if (!i || i.state !== "running") return { ok: false, why: "インスタンスが実行中ではありません" };
  const ami = AMIS.find((x) => x.id === i.ami);
  if (ami.os === "windows") return { ok: false, why: "演習環境では Windows の操作は扱いません（Fleet Manager の RDP 接続などで操作します）" };
  if (!rolePol(i).includes("AmazonSSMManagedInstanceCore")) return { ok: false, why: "SSM Agent が AWS に登録できません：インスタンスの IAM ロールに AmazonSSMManagedInstanceCore がありません（IAM ロールなし、またはポリシー不足）" };
  const e = egress(i.subnet, pubIpOf(i));
  if (!e.ok && !hasIfEndpoints(i.vpc, ["ssm", "ssmmessages", "ec2messages"])) return { ok: false, why: "SSM Agent が Systems Manager のエンドポイントに届きません：" + e.why + "（または ssm・ssmmessages・ec2messages の VPC エンドポイントを作ります）" };
  return { ok: true };
}
function launch(cfg, quiet) {
  const ami = AMIS.find((x) => x.id === cfg.ami) || bad("AMI を選びます");
  const it = ITYPES[cfg.type] || bad("インスタンスタイプを選びます");
  if (it.arch !== ami.arch) bad(`インスタンスタイプ ${cfg.type} は ${it.arch === "arm64" ? "Arm（Graviton）" : "x86_64"} です。AMI のアーキテクチャ（${ami.arch}）と合いません`);
  const s = sub(cfg.subnet) || bad("サブネットを選びます");
  if (!cfg.sgs || !cfg.sgs.length) bad("セキュリティグループを 1 つ以上選びます");
  for (const g of cfg.sgs) if (!sgOf(g) || sgOf(g).vpc !== s.vpc) bad("セキュリティグループはサブネットと同じ VPC のものを選びます");
  if (cfg.role && !A.iam.roles.find((r) => r.name === cfg.role)) bad("IAM ロールが見つかりません");
  if (cfg.role && A.iam.roles.find((r) => r.name === cfg.role).trust !== "ec2") bad("このロールは EC2 から使える（信頼されたエンティティが ec2.amazonaws.com の）ロールではありません");
  if (!(+cfg.disk >= 8)) bad("ルートボリュームは 8 GiB 以上にします（AMI のスナップショットの大きさ）");
  const pub = cfg.publicIp === "enable" || (cfg.publicIp !== "disable" && s.mapPublic);
  const i = { id: rid("i"), name: cfg.name || "", ami: ami.id, type: cfg.type, subnet: s.id, vpc: s.vpc, az: s.az, sgs: cfg.sgs.slice(), privateIp: allocIp(s.id), pubIp: pub ? randPublic() : null, role: cfg.role || "", key: cfg.key || "", userData: cfg.userData || "", state: "running", wantPub: pub, disk: +cfg.disk, enc: !!cfg.enc, at: A.clock, asg: cfg.asg || null, load: 0, tags: cfg.tags || {} };
  A.instances.push(i);
  A.volumes.push({ id: rid("vol"), size: i.disk, type: "gp3", state: "in-use", inst: i.id, enc: i.enc, root: true, az: i.az });
  if (ami.os === "al2023") { A.m[i.id] = newEc2Machine(i); runUserData(i); }
  if (!quiet) logEvent("RunInstances", label(i));
  return i;
}
function stopInst(i) { if (i.state !== "running") return; i.state = "stopped"; i.pubIp = null; logEvent("StopInstances", label(i)); }
function startInst(i) { if (i.state !== "stopped") return; i.state = "running"; if (i.wantPub) i.pubIp = randPublic(); if (A.m[i.id]) bootUp(A.m[i.id]); logEvent("StartInstances", label(i)); }
function termInst(i, why) {
  if (i.state === "terminated") return; i.state = "terminated"; i.pubIp = null; i.termAt = A.clock; i.termWhy = why || "";
  A.volumes = A.volumes.filter((v) => !(v.inst === i.id && v.root));
  A.volumes.filter((v) => v.inst === i.id).forEach((v) => { v.inst = null; v.state = "available"; });
  A.eips.filter((e) => e.assoc === i.id).forEach((e) => (e.assoc = null));
  A.tgs.forEach((t) => (t.targets = t.targets.filter((x) => x !== i.id)));
  delete A.m[i.id];
  logEvent("TerminateInstances", label(i) + (why ? `（${why}）` : ""));
}

// ---- ロードバランサー ----
function albNodeIp(a, az) { const sid = a.subnets.find((s) => sub(s) && sub(s).az === az) || a.subnets[0]; const s = sub(sid); const [n] = cp(s.cidr); return n2ip(ip2n(n) + 37); }
function tgHealth(tg, iid) {
  const i = instOf(iid);
  if (!i || i.state !== "running") return { state: "unused", reason: "Target.InvalidState：インスタンスが実行中ではありません" };
  const a = A.albs.find((x) => x.listeners.some((l) => l.tg === tg.id));
  if (!a) return { state: "unused", reason: "Target.NotInUse：このターゲットグループはロードバランサーのリスナーで使われていません" };
  if (!a.subnets.some((s) => sub(s) && sub(s).az === i.az)) return { state: "unused", reason: `Target.NotInUse：${i.az} はロードバランサーで有効になっていない AZ です` };
  if (i.vpc !== tg.vpc) return { state: "unused", reason: "ターゲットグループと別の VPC のインスタンスです" };
  if (!sgAllow(i.sgs, "tcp", tg.port, { ip: albNodeIp(a, i.az), sgs: a.sgs })) return { state: "unhealthy", reason: `Target.Timeout：ヘルスチェックがタイムアウトしました（インスタンスのセキュリティグループが ALB からのポート ${tg.port} を許可していない）` };
  const m = A.m[i.id];
  if (!m || !listening(m, tg.port)) return { state: "unhealthy", reason: `Target.FailedHealthChecks：接続が拒否されました（ポート ${tg.port} で待ち受けているサービスがない）` };
  const r = httpGet_local(m, "http://localhost:" + tg.port + (tg.path || "/"));
  if (r.code !== 200) return { state: "unhealthy", reason: `Target.ResponseCodeMismatch：ヘルスチェック ${tg.path || "/"} の応答が ${r.code || "エラー"} でした（成功コードは 200）` };
  return { state: "healthy", reason: "" };
}
function albRespond(a, path) {
  const cli = { ip: "203.0.113.50", sgs: [] };
  if (a.scheme !== "internet-facing") return { e: "ERR_NAME_NOT_RESOLVED 相当：内部向け（internal）の ALB はインターネットからは使えません" };
  if (!a.subnets.some(subnetPublic)) return { e: "ERR_CONNECTION_TIMED_OUT：ALB を置いたサブネットにインターネットゲートウェイへの経路がありません" };
  const l = a.listeners.find((x) => x.port === 80);
  if (!sgAllow(a.sgs, "tcp", 80, cli)) return { e: "ERR_CONNECTION_TIMED_OUT：ALB のセキュリティグループがインターネット（0.0.0.0/0）からの HTTP:80 を許可していません" };
  if (!l) return { e: "ERR_CONNECTION_REFUSED：ALB にポート 80 のリスナーがありません" };
  const tg = A.tgs.find((t) => t.id === l.tg);
  const targets = tg ? tg.targets.map((t) => ({ t, h: tgHealth(tg, t) })) : [];
  if (!targets.length) return { code: 503, body: "<html><body><h1>503 Service Temporarily Unavailable</h1></body></html>\n", server: "awselb/2.0", why: "ターゲットグループに登録されたターゲットがありません" };
  let pool = targets.filter((x) => x.h.state === "healthy");
  const failOpen = !pool.length; if (failOpen) pool = targets.filter((x) => x.h.state !== "unused");
  if (!pool.length) return { code: 503, body: "<html><body><h1>503 Service Temporarily Unavailable</h1></body></html>\n", server: "awselb/2.0", why: "使えるターゲットがありません（AZ が有効になっていない・停止中など）" };
  a.rr = ((a.rr || 0) + 1) % 1000; const pick = pool[a.rr % pool.length]; const i = instOf(pick.t); const m = A.m[i.id];
  if (!sgAllow(i.sgs, "tcp", tg.port, { ip: albNodeIp(a, i.az), sgs: a.sgs })) return { code: 504, body: "<html><body><h1>504 Gateway Time-out</h1></body></html>\n", server: "awselb/2.0", why: "ALB からターゲットへの接続がタイムアウト（ターゲットのセキュリティグループ）" + (failOpen ? "。正常なターゲットが 0 台なので、ALB は全ターゲットに送っています（フェイルオープン）" : "") };
  if (!m || !listening(m, tg.port)) return { code: 502, body: "<html><body><h1>502 Bad Gateway</h1></body></html>\n", server: "awselb/2.0", why: "ターゲットが接続を拒否（Web サーバーが動いていない）" };
  const r = httpGet_local(m, "http://localhost:" + tg.port + path);
  return { code: r.code, body: r.body, server: "Apache/2.4.65 (Amazon Linux)", target: i.id, why: failOpen ? "正常なターゲットが 0 台なので、ALB は全ターゲットに送っています（フェイルオープン）" : "" };
}

// ---- S3 ----
function bucketErr(name) {
  if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(name)) return "バケット名は 3〜63 文字の英小文字・数字・ハイフン（-）・ドット（.）で、英数字で始まり英数字で終わる必要があります";
  if (/\.\.|^\d+\.\d+\.\d+\.\d+$/.test(name)) return "ドットの連続や IP アドレスの形の名前は使えません";
  if (TAKEN_BUCKETS.includes(name) || name.length < 6) return `BucketAlreadyExists：「${name}」はすでに世界のどこかで使われています。バケット名は全世界（全アカウント）で一意です。会社名や日付を入れて長めにします`;
  if (A.s3.some((b) => b.name === name)) return "BucketAlreadyOwnedByYou：同じ名前のバケットをすでに持っています";
  return null;
}
function parsePolicy(txt) { if (!txt || !txt.trim()) return { st: [] }; try { const j = JSON.parse(txt); const st = Array.isArray(j.Statement) ? j.Statement : j.Statement ? [j.Statement] : []; return { st }; } catch (e) { return { err: "JSON の形式が正しくありません：" + e.message, st: [] }; } }
const arr = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
function policyAllows(b, who, action, key) {
  const { st } = parsePolicy(b.policy);
  return st.some((s) => {
    if (s.Effect !== "Allow") return false;
    const acts = arr(s.Action); if (!acts.some((a) => a === "s3:*" || a === action || a === "*")) return false;
    const res = arr(s.Resource); if (!res.some((r) => r === `arn:aws:s3:::${b.name}/*` || r === `arn:aws:s3:::${b.name}/${key}` || r === "*")) return false;
    const pr = s.Principal;
    if (who.cf) { const svcs = pr && pr.Service ? arr(pr.Service) : []; if (!svcs.includes("cloudfront.amazonaws.com")) return false; const c = s.Condition && (s.Condition.StringEquals || s.Condition.ArnLike); if (c && c["AWS:SourceArn"] && arr(c["AWS:SourceArn"]).every((x) => x !== who.cf)) return false; return true; }
    if (who.anon) return pr === "*" || (pr && pr.AWS === "*");
    return false;
  });
}
function s3Read(b, key, who) {
  const o = b.objects.find((x) => x.key === key);
  const blocked = b.bpa.restrict;
  if (who.anon && (blocked || !policyAllows(b, who, "s3:GetObject", key))) return { code: 403, body: `<?xml version="1.0" encoding="UTF-8"?>\n<Error><Code>AccessDenied</Code><Message>Access Denied</Message></Error>\n`, why: blocked ? "ブロックパブリックアクセスが有効なので、公開ポリシーがあっても匿名アクセスは拒否されます（これが安全な状態）" : "バケットポリシーで匿名の読み取りが許可されていません" };
  if (who.cf && !policyAllows(b, who, "s3:GetObject", key)) return { code: 403, body: `<?xml version="1.0" encoding="UTF-8"?>\n<Error><Code>AccessDenied</Code><Message>Access Denied</Message></Error>\n`, why: "S3 のバケットポリシーが、この CloudFront ディストリビューション（OAC）からの読み取りを許可していません" };
  if (!o) return { code: who.cf || who.anon ? 403 : 404, body: `<Error><Code>${who.cf || who.anon ? "AccessDenied" : "NoSuchKey"}</Code></Error>\n`, why: `オブジェクト ${key} がありません` };
  return { code: 200, body: o.body || `（${o.key}：${o.size} バイト）\n` };
}
const cfArn = (d) => `arn:aws:cloudfront::${ACCT}:distribution/${d.id}`;
function cfRespond(d, path) {
  if (d.state !== "Deployed") return { e: "ディストリビューションはまだデプロイ中です" };
  const b = A.s3.find((x) => x.name === d.origin); if (!b) return { code: 502, body: "502 ERROR\nThe request could not be satisfied.\n", why: "オリジンの S3 バケットが見つかりません" };
  let key = path.replace(/^\//, ""); if (!key) key = d.root || "";
  if (!key) return { code: 403, body: "<Error><Code>AccessDenied</Code></Error>\n", why: "デフォルトルートオブジェクト（index.html）が設定されていません" };
  if (!d.oac) return { ...s3Read(b, key, { anon: true }), why: "OAC を使っていないので、CloudFront は匿名として S3 を読みに行っています" };
  const r = s3Read(b, key, { cf: cfArn(d) }); return { ...r, server: "AmazonS3", via: "CloudFront" };
}
// ---- インターネット側からの HTTP ----
function inetHttp(url) {
  const mm = String(url).trim().match(/^(?:(https?):\/\/)?([^/:\s]+)(?::(\d+))?(\/[^\s]*)?$/); if (!mm) return { e: "URL の形式が正しくありません" };
  const [, scheme = "http", host, port, path = "/"] = mm;
  const a = A.albs.find((x) => x.dns === host); if (a) { if (scheme === "https") return { e: "ERR_CONNECTION_REFUSED：ALB に HTTPS:443 のリスナーがありません（証明書と独自ドメインが必要。演習環境では HTTP を使います）" }; return albRespond(a, path); }
  const d = A.cf.find((x) => x.domain === host); if (d) return cfRespond(d, path);
  let b = null, key = "";
  let m2 = host.match(/^(.+)\.s3(?:\.ap-northeast-1)?\.amazonaws\.com$/); if (m2) { b = A.s3.find((x) => x.name === m2[1]); key = path.slice(1); if (!b) return { code: 404, body: "<Error><Code>NoSuchBucket</Code></Error>\n" }; return s3Read(b, key, { anon: true }); }
  m2 = host.match(/^(.+)\.s3-website-ap-northeast-1\.amazonaws\.com$/); if (m2) { b = A.s3.find((x) => x.name === m2[1]); if (!b || !b.website) return { code: 404, body: "404 Not Found\nCode: NoSuchWebsiteConfiguration\n" }; return s3Read(b, path.slice(1) || "index.html", { anon: true }); }
  const ip = /^\d+\.\d+\.\d+\.\d+$/.test(host) ? host : (host.match(/^ec2-(\d+)-(\d+)-(\d+)-(\d+)\.ap-northeast-1\.compute\.amazonaws\.com$/) || []).slice(1).join(".");
  const i = ip && A.instances.find((x) => pubIpOf(x) === ip);
  if (i) {
    const pt = +(port || (scheme === "https" ? 443 : 80));
    if (!subnetPublic(i.subnet)) return { e: "ERR_CONNECTION_TIMED_OUT：インスタンスのサブネットに IGW への経路がありません" };
    if (!sgAllow(i.sgs, "tcp", pt, { ip: "203.0.113.50", sgs: [] })) return { e: `ERR_CONNECTION_TIMED_OUT：セキュリティグループがインターネットからのポート ${pt} を許可していません` };
    const m = A.m[i.id]; if (!m || !listening(m, pt)) return { e: `ERR_CONNECTION_REFUSED：ポート ${pt} で待ち受けているサービスがありません` };
    const r = httpGet_local(m, `http://localhost:${pt}${path}`); return { code: r.code, body: r.body, server: "Apache/2.4.65 (Amazon Linux)", target: i.id };
  }
  if (/\d+\.\d+\.\d+\.\d+/.test(host) && /^(10|172|192)\./.test(host)) return { e: "ERR_CONNECTION_TIMED_OUT：プライベート IP にはインターネットからは届きません" };
  return { e: "DNS_PROBE_FINISHED_NXDOMAIN：その名前のサーバーが見つかりません" };
}

// ---- RDS ----
function newRds(cfg) {
  const g = A.dbsgs.find((x) => x.name === cfg.sng) || bad("DB サブネットグループを選びます");
  const azs = [...new Set(g.subnets.map((s) => sub(s).az))];
  if (azs.length < 2) bad("DB サブネットグループには 2 つ以上の AZ のサブネットが必要です");
  if (!cfg.sgs || !cfg.sgs.length) bad("セキュリティグループを選びます");
  for (const s of cfg.sgs) if (sgOf(s).vpc !== g.vpc) bad("セキュリティグループは DB サブネットグループと同じ VPC のものを選びます");
  if (!/^[a-z][a-z0-9-]{0,62}$/.test(cfg.id || "")) bad("DB 識別子は英小文字で始まる英小文字・数字・ハイフンにします");
  if (A.rds.some((r) => r.id === cfg.id)) bad("同じ DB 識別子があります");
  if (!/^[A-Za-z][A-Za-z0-9_]{0,15}$/.test(cfg.user || "")) bad("マスターユーザー名は英字で始まる 16 文字以内にします");
  if (!cfg.managedPw && (cfg.pw || "").length < 8) bad("マスターパスワードは 8 文字以上にします（または Secrets Manager で管理）");
  if (cfg.public && !g.subnets.some(subnetPublic)) bad("パブリックアクセスを「あり」にするには、パブリックサブネットを含む DB サブネットグループが必要です");
  const az = cfg.az && azs.includes(cfg.az) ? cfg.az : azs[0];
  const sid = g.subnets.find((s) => sub(s).az === az);
  const pw = cfg.managedPw ? "Sm-" + hex(12) : cfg.pw;
  const r = { id: cfg.id, engine: "MySQL", ver: "8.4.7", cls: cfg.cls, multiAz: !!cfg.multiAz, sng: g.name, vpc: g.vpc, sgs: cfg.sgs.slice(), public: !!cfg.public, user: cfg.user, pw, managedPw: !!cfg.managedPw, dbName: cfg.dbName || "", storage: +cfg.storage || 20, backup: +cfg.backup, status: "available", az, standbyAz: cfg.multiAz ? azs.find((x) => x !== az) : null, subnet: sid, ip: allocIp(sid), endpoint: `${cfg.id}.c${hex(10)}.ap-northeast-1.rds.amazonaws.com`, dbVer: "8.4.7 Source distribution", track: {}, delProt: !!cfg.delProt };
  r.hostname = r.endpoint;
  r.mysql = { users: [{ user: r.user, host: "%", pw }, { user: "rdsadmin", host: "localhost", pw: null, locked: true }], grants: [{ user: r.user, host: "%", db: "*", privs: ["SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, RELOAD, PROCESS, REFERENCES, INDEX, ALTER, SHOW DATABASES, CREATE TEMPORARY TABLES, LOCK TABLES, EXECUTE, REPLICATION SLAVE, REPLICATION CLIENT, CREATE VIEW, SHOW VIEW, CREATE ROUTINE, ALTER ROUTINE, CREATE USER, EVENT, TRIGGER"], opt: true }], dbs: { mysql: { sys: true, tables: {} }, sys: { sys: true, tables: {} }, performance_schema: { sys: true, tables: {} } }, secured: true };
  if (r.dbName) r.mysql.dbs[r.dbName] = { tables: {} };
  if (r.managedPw) A.secrets = (A.secrets || []).concat({ name: `rds!db-${hex(8)}-${hex(4)}`, rds: r.id, value: pw });
  A.rds.push(r); logEvent("CreateDBInstance", r.id);
  return r;
}
function rdsFailover(r) { if (!r.multiAz) bad("シングル AZ の DB はフェイルオーバーできません（再起動のみ）"); const old = r.az; r.az = r.standbyAz; r.standbyAz = old; r.subnet = A.dbsgs.find((g) => g.name === r.sng).subnets.find((s) => sub(s).az === r.az); r.ip = allocIp(r.subnet); A.track.rdsFailover = true; logEvent("RebootDBInstance", `${r.id}（フェイルオーバー：${old} → ${r.az}）`); }

// ---- Auto Scaling ----
function asgInstances(g) { return A.instances.filter((i) => i.asg === g.name && i.state === "running"); }
function asgLaunchOne(g) {
  const lt = A.lts.find((x) => x.name === g.lt); if (!lt) return null;
  const cnt = (sid) => asgInstances(g).filter((i) => i.subnet === sid).length;
  const sid = g.subnets.slice().sort((a, b) => cnt(a) - cnt(b))[0];
  const i = launch({ ...lt.cfg, subnet: sid, name: lt.cfg.name || g.name, asg: g.name }, true);
  for (const t of g.tgs) { const tg = A.tgs.find((x) => x.name === t); if (tg && !tg.targets.includes(i.id)) tg.targets.push(i.id); }
  logEvent("Launching a new EC2 instance", `${g.name} → ${i.id}（${i.az}）`);
  return i;
}
function asgReconcile(g, healthPass) {
  if (healthPass && g.hc === "ELB") {
    for (const i of asgInstances(g)) for (const t of g.tgs) { const tg = A.tgs.find((x) => x.name === t); if (tg && tg.targets.includes(i.id) && tgHealth(tg, i.id).state === "unhealthy") { termInst(i, "ELB ヘルスチェックで異常と判定され、Auto Scaling が置き換え"); A.track.asgReplaced = true; break; } }
  }
  let guard = 0;
  while (asgInstances(g).length < g.desired && guard++ < 6) asgLaunchOne(g);
  while (asgInstances(g).length > g.desired && guard++ < 12) { const v = asgInstances(g).sort((a, b) => b.at - a.at)[0]; termInst(v, "Auto Scaling のスケールイン"); }
}
function avgCpu(list) { return list.length ? list.reduce((a, i) => a + (i.load || 3), 0) / list.length : 0; }

// ---- 時間を進める（ヘルスチェック・スケーリング・アラーム・予算） ----
function tick(min) {
  A.clock += min;
  for (const i of A.instances) if (i.load > 50 && i.loadUntil != null && A.clock > i.loadUntil) i.load = 0;
  evalAlarms();
  for (const g of A.asgs) {
    asgReconcile(g, true);
    if (g.policy) { const c = avgCpu(asgInstances(g)); if (c > g.policy + 10 && g.desired < g.max) { g.desired++; A.track.scaleOut = true; logEvent("Auto Scaling", `${g.name}：平均 CPU ${Math.round(c)}% > 目標 ${g.policy}% → 希望数を ${g.desired} に`); } else if (c < g.policy / 2 && g.desired > g.min && min >= 15) { g.desired--; A.track.scaleIn = true; logEvent("Auto Scaling", `${g.name}：平均 CPU ${Math.round(c)}% → 希望数を ${g.desired} に`); } asgReconcile(g, false); }
  }
  evalAlarms();
  evalBudgets();
  if (min >= 1440) for (const p of A.backup.plans) backupRun(p, "スケジュール");
}
function metricVal(al) {
  if (al.metric === "CPUUtilization") { const list = al.asg ? asgInstances(A.asgs.find((g) => g.name === al.asg) || { name: "" }) : [instOf(al.inst)].filter((i) => i && i.state === "running"); if (!list.length) return null; return avgCpu(list); }
  if (al.metric === "StatusCheckFailed") { const i = instOf(al.inst); return i && i.state === "running" ? (i.broken ? 1 : 0) : null; }
  return null;
}
function evalAlarms() {
  for (const al of A.alarms) {
    const v = metricVal(al); const st = v == null ? "INSUFFICIENT_DATA" : v > al.th ? "ALARM" : "OK";
    if (st !== al.state) {
      const prev = al.state; al.state = st; al.history = (al.history || []).concat({ t: nowStr(), from: prev, to: st, v });
      if (st === "ALARM") A.track.alarmFired = true;
      const tp = A.sns.find((t) => t.name === al.topic);
      if (tp && (st === "ALARM" || (st === "OK" && prev === "ALARM"))) for (const s of tp.subs.filter((x) => x.confirmed)) { mail(`${st === "ALARM" ? "ALARM" : "OK"}: "${al.name}" in Asia Pacific (Tokyo)`, `アラーム ${al.name} が ${prev} から ${st} に変わりました。\n理由：${al.metric} の値 ${v == null ? "-" : Math.round(v)} が しきい値 ${al.th} を${st === "ALARM" ? "超えました" : "下回りました"}（${al.periods} 期間 × 5 分）。\n宛先：${s.ep}`); if (st === "ALARM") A.track.alarmMailed = true; }
    }
  }
}
function costLines() {
  const L = [];
  const h = 730;
  for (const i of A.instances.filter((x) => x.state === "running")) L.push({ svc: "EC2", item: `${nm(i)}（${i.type}）`, usd: ITYPES[i.type].usd * h });
  for (const v of A.volumes) L.push({ svc: "EBS", item: `${v.id}（${v.size} GiB ${v.state === "available" ? "・未使用" : ""}）`, usd: v.size * PRICE.ebsGB * h });
  for (const s of A.snaps) L.push({ svc: "EBS", item: `スナップショット ${s.id}`, usd: s.size * PRICE.snapGB * h * 0.5 });
  for (const n of A.nats.filter((x) => x.state === "available")) L.push({ svc: "VPC", item: `NAT ゲートウェイ ${nm(n)}`, usd: PRICE.nat * h });
  const ips = A.instances.filter((x) => x.state === "running" && x.pubIp).length + A.eips.length + A.albs.filter((a) => a.scheme === "internet-facing").length * 2;
  if (ips) L.push({ svc: "VPC", item: `パブリック IPv4 アドレス ${ips} 個${A.eips.some((e) => !e.assoc) ? "（未割り当ての EIP を含む）" : ""}`, usd: ips * PRICE.ipv4 * h });
  for (const e of A.endpoints.filter((x) => x.kind === "interface")) L.push({ svc: "VPC", item: `インターフェイスエンドポイント ${e.svc}（2 AZ）`, usd: PRICE.vpce * 2 * h });
  for (const a of A.albs) L.push({ svc: "ELB", item: `ALB ${a.name}`, usd: PRICE.alb * h + 6 });
  for (const r of A.rds) L.push({ svc: "RDS", item: `${r.id}（${r.cls}${r.multiAz ? "・マルチ AZ" : ""}）`, usd: DBCLASS[r.cls].usd * h * (r.multiAz ? 2 : 1) + r.storage * PRICE.rdsGB * h * (r.multiAz ? 2 : 1) });
  for (const b of A.s3) { const gb = b.objects.reduce((a, o) => a + o.size, 0) / 1e9; L.push({ svc: "S3", item: `バケット ${b.name}`, usd: Math.max(0.01, gb * PRICE.s3GB * h) }); }
  for (const d of A.cf) L.push({ svc: "CloudFront", item: d.domain, usd: 0.5 });
  if (A.acct.guardduty) L.push({ svc: "GuardDuty", item: "脅威検出", usd: 3 });
  if (A.backup.points.length) L.push({ svc: "Backup", item: `復旧ポイント ${A.backup.points.length} 個`, usd: A.backup.points.length * 0.4 });
  return L;
}
const costTotal = () => costLines().reduce((a, x) => a + x.usd, 0);
function evalBudgets() { for (const b of A.acct.budgets) { const f = costTotal(); if (f > b.amount * (b.pct / 100) && !b.fired) { b.fired = true; mail(`AWS Budgets: ${b.name} の予測額がしきい値を超えました`, `今月の予測額 $${f.toFixed(2)} が、予算 $${b.amount} の ${b.pct}%（$${(b.amount * b.pct / 100).toFixed(2)}）を超える見込みです。\nCost Explorer で何にお金がかかっているか確認してください。`); A.track.budgetMail = true; } if (f <= b.amount * (b.pct / 100)) b.fired = false; } }
function backupRun(p, why) {
  const res = backupTargets(p);
  for (const r of res) A.backup.points.unshift({ id: hex(8), plan: p.name, res: r, at: nowStr(), why, keep: p.retain });
  if (res.length) logEvent("StartBackupJob", `${p.name}：${res.join(", ")}（${why}）`);
  return res;
}
function backupTargets(p) {
  const out = [];
  if (p.tag) { const [k, v] = p.tag.split("="); A.instances.filter((i) => i.state !== "terminated" && i.tags && i.tags[k] === v).forEach((i) => out.push(i.id)); A.rds.filter((r) => r.tags && r.tags[k] === v).forEach((r) => out.push("rds:" + r.id)); }
  for (const r of p.resources || []) if (!out.includes(r) && (instOf(r) || A.rds.some((x) => "rds:" + x.id === r))) out.push(r);
  return out;
}
