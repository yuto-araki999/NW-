// ===== EC2（Amazon Linux 2023）と CloudShell のマシン、VPC 内の通信 =====
const NOTFOUND_NOTE = {
  "firewall-cmd": "\n（Amazon Linux 2023 には firewalld が入っていません。EC2 の通信はセキュリティグループで制御するのが基本です）",
  nmcli: "\n（Amazon Linux 2023 は NetworkManager ではなく systemd-networkd です。IP は VPC の DHCP で自動設定されるので、OS で固定しません）",
  vim: "\n（vi なら最初から使えます。vim を使うなら sudo dnf install -y vim-enhanced）",
};
delete DYN["/var/log/messages"]; delete DYN["/var/log/secure"];
function newEc2Machine(i) {
  const host = `ip-${i.privateIp.replace(/\./g, "-")}.ap-northeast-1.compute.internal`;
  i.dns = host;
  const m = newLinux({ id: i.id, kind: "ec2", hostname: host, nics: { ens5: { mac: `06:${hex(2)}:${hex(2)}:${hex(2)}:${hex(2)}:${hex(2)}` } }, blk: { nvme0n1: { size: i.disk, parts: [], model: "Amazon Elastic Block Store" } }, layout: [], tz: "UTC", user: { name: "ec2-user", admin: true, pw: "" } });
  m.pkgs = BASE_PKGS.slice();
  m.svc = {}; ["sshd", "chronyd", "amazon-ssm-agent", "systemd-networkd", "systemd-resolved"].forEach((s) => (m.svc[s] = { enabled: true, active: false }));
  for (const k of Object.keys(m.fs)) if (/^\/etc\/(NetworkManager|firewalld)|^\/root\/anaconda|^\/etc\/redhat-release|rocky\.repo|^\/boot\/(vmlinuz|initramfs)|^\/etc\/default\/grub/.test(k)) delete m.fs[k];
  wfile(m, "/etc/os-release", 'NAME="Amazon Linux"\nVERSION="2023"\nID="amzn"\nID_LIKE="fedora"\nVERSION_ID="2023"\nPLATFORM_ID="platform:al2023"\nPRETTY_NAME="Amazon Linux 2023.9.20261110"\nANSI_COLOR="0;33"\nHOME_URL="https://aws.amazon.com/linux/amazon-linux-2023/"\nSUPPORT_END="2029-06-30"\n');
  wfile(m, "/etc/system-release", "Amazon Linux release 2023.9.20261110 (Amazon Linux)\n");
  wfile(m, "/etc/yum.repos.d/amazonlinux.repo", "[amazonlinux]\nname=Amazon Linux 2023 repository\nmirrorlist=https://al2023-repos-$awsregion-de612dc2.s3.dualstack.$awsregion.$awsdomain/core/mirrors/$releasever/$basearch/mirror.list\nenabled=1\ngpgcheck=1\n");
  wfile(m, "/etc/chrony.conf", "# Use public servers from the pool.ntp.org project.\n# Please consider joining the pool (https://www.pool.ntp.org/join.html).\n#pool 2.amazon.pool.ntp.org iburst\n\n# Use Amazon Time Sync Service (link-local, no internet needed)\nsourcedir /run/chrony.d\nsourcedir /etc/chrony.d\n\ndriftfile /var/lib/chrony/drift\nmakestep 1.0 3\nrtcsync\nlogdir /var/log/chrony\n");
  mkdirp(m, "/etc/chrony.d"); wfile(m, "/etc/chrony.d/link-local.sources", "# Amazon Time Sync Service\nserver 169.254.169.123 prefer iburst minpoll 4 maxpoll 4\n");
  wfile(m, "/etc/selinux/config", "# This file controls the state of SELinux on the system.\nSELINUX=permissive\nSELINUXTYPE=targeted\n");
  wfile(m, "/etc/sudoers.d/90-cloud-init-users", "# Created by cloud-init v. 22.2.2\n\n# User rules for ec2-user\nec2-user ALL=(ALL) NOPASSWD:ALL\n", { mode: "440" });
  wfile(m, `/boot/vmlinuz-${KVER}`, "", { size: 0.012 });
  mkdirp(m, "/var/log/amazon/ssm"); wfile(m, "/var/log/cloud-init-output.log", "");
  wfile(m, "/home/ec2-user/.ssh/authorized_keys", i.key ? `ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI${hex(30)} ${i.key}\n` : "", { mode: "600", u: "ec2-user", g: "ec2-user" });
  const sz = i.disk; m.blk.nvme0n1.parts = [{ name: "nvme0n1p1", size: sz - 0.011, type: "part" }, { name: "nvme0n1p127", size: 0.001, type: "part" }, { name: "nvme0n1p128", size: 0.01, type: "part" }];
  m.fsys = { "/dev/nvme0n1p1": { type: "xfs", uuid: uuid(), size: sz - 0.011, used: 1.6 }, "/dev/nvme0n1p128": { type: "vfat", uuid: hex(4).toUpperCase() + "-" + hex(4).toUpperCase(), size: 0.01, used: 0.001 } };
  wfile(m, "/etc/fstab", `#\nUUID=${m.fsys["/dev/nvme0n1p1"].uuid}     /           xfs    defaults,noatime  1   1\nUUID=${m.fsys["/dev/nvme0n1p128"].uuid}        /boot/efi       vfat    defaults,noatime,uid=0,gid=0,umask=0077,shortname=winnt,x-systemd.automount 0 2\n`);
  m.nm = []; m.fw = { perm: { services: [], ports: [], rich: [] }, run: { services: [], ports: [], rich: [] } };
  m.boot = 0; m.logs = []; m.history = [];
  bootUp(m);
  return m;
}
function newCloudShell() {
  const m = newLinux({ id: "cloudshell", kind: "cloudshell", hostname: `ip-10-138-${Math.floor(rnd() * 250)}-${Math.floor(rnd() * 250)}.ap-northeast-1.compute.internal`, nics: { eth0: { mac: "02:" + hex(2) + ":" + hex(2) + ":00:00:01" } }, blk: { xvda: { size: 1, parts: [], model: "CloudShell home (1 GB)" } }, layout: [], tz: "UTC", user: { name: "cloudshell-user", admin: true, pw: "" } });
  m.pkgs = [...BASE_PKGS, "git", "mariadb105", "nmap-ncat"]; m.svc = {}; m.nm = []; m.boot = 0; m.logs = []; m.history = [];
  wfile(m, "/home/cloudshell-user/README.txt", "CloudShell は、コンソールにサインインしている人の権限で AWS CLI を使えるブラウザ上のシェルです。\nVPC の外で動いているので、プライベートサブネットのサーバーや RDS には直接つながりません。\n", { u: "cloudshell-user", g: "cloudshell-user" });
  bootUp(m);
  return m;
}
function afterNet(m) {
  if (m.kind === "ec2") {
    const i = instOf(m.id); if (!i) return;
    const s = sub(i.subnet); const [n, p] = cp(s.cidr); const v = vpcOf(i.vpc); const [vn] = cp(v.cidr);
    m.ipRun = { ens5: [{ ip: i.privateIp, pfx: p }] }; m.gwRun = { ens5: n2ip(ip2n(n) + 1) }; m.dnsRun = [n2ip(ip2n(vn) + 2)]; m.active = { ens5: "ens5" };
  }
  if (m.kind === "cloudshell") { m.ipRun = { eth0: [{ ip: "10.138.1.20", pfx: 22 }] }; m.gwRun = { eth0: "10.138.0.1" }; m.dnsRun = ["10.138.0.2"]; m.active = { eth0: "eth0" }; }
  m.sudoOk = { "ec2-user": true, "ssm-user": true, "cloudshell-user": true };
}
const myIp = (m) => ((m.ipRun.ens5 || m.ipRun.eth0 || [])[0] || {}).ip || null;
function linkUp(m, ifn) { if (m.kind === "cloudshell") return true; const i = instOf(m.id); return !!i && i.state === "running" && ifn === "ens5"; }
function ifVlan() { return 0; }
function nmUp() { return { o: "", e: "" }; }
function myAddrs(m) { return Object.entries(m.ipRun).flatMap(([ifn, l]) => l.map((z) => ({ ifn, ip: z.ip, pfx: z.pfx }))); }
function defaultGw(m) { const k = Object.keys(m.gwRun)[0]; return k ? { gw: m.gwRun[k], ifn: k } : null; }
function l2If(m, ip) { const a = myAddrs(m).find((z) => inNet(ip, z.ip, z.pfx)); return a ? a.ifn : null; }
function srcIpFor(m) { return myIp(m) || "0.0.0.0"; }
function listening(m, port) { for (const [n, s] of Object.entries(SVC)) if (SVCactive(m, n) && (s.tcp || []).includes(port)) return n; if (port === 443 && SVCactive(m, "httpd") && m.pkgs.includes("mod_ssl")) return "httpd"; return null; }
function hostAt(ip) {
  const i = A.instances.find((x) => x.state === "running" && x.privateIp === ip); if (i) return { kind: "ec2", obj: A.m[i.id] || null, m: A.m[i.id] || null, sgs: i.sgs, vpc: i.vpc, inst: i };
  const r = A.rds.find((x) => x.ip === ip); if (r) return { kind: "rds", obj: r, r, sgs: r.sgs, vpc: r.vpc };
  return null;
}
const hostByIp = (ip) => { const h = hostAt(ip); return h ? h.obj : null; };
const INET = /(\.amazonaws\.com|\.cloudfront\.net|\.amazon\.com|\.github\.com|^github\.com|\.google\.com|^www\.|checkip\.amazonaws\.com|\.ntp\.org)$/;
function resolve(m, name) {
  if (!name) return "NXDOMAIN"; if (validIp(name)) return name;
  if (name === "localhost" || name === "localhost.localdomain") return "127.0.0.1";
  if (name === m.hostname || name === m.hostname.split(".")[0]) return myIp(m);
  const h = (readF(m, "/etc/hosts") || "").split("\n").map((l) => l.trim().split(/\s+/)).find((f) => f.slice(1).includes(name)); if (h) return h[0];
  const r = A.rds.find((x) => x.endpoint === name); if (r) return r.public && m.kind === "cloudshell" ? "ext:" + name : r.ip;
  const i = A.instances.find((x) => x.state === "running" && x.dns === name); if (i) return m.kind === "cloudshell" ? "NXDOMAIN" : i.privateIp;
  if (A.albs.some((a) => a.dns === name) || A.cf.some((d) => d.domain === name) || INET.test(name)) return "ext:" + name;
  return "NXDOMAIN";
}
function egressOf(m, host) {
  if (m.kind === "cloudshell") return { ok: true, via: "cloudshell", ip: "18.183.12.34" };
  const i = instOf(m.id); if (!i) return { ok: false, why: "インスタンスがありません" };
  if (/\.s3[.-]|^s3\.|al2023-repos/.test(host || "")) return s3Path(i.subnet, pubIpOf(i));
  return egress(i.subnet, pubIpOf(i));
}
function tcpConnect(src, host, port) {
  const ip = resolve(src, host);
  if (ip === "NXDOMAIN" || ip == null) return { ok: false, e: `名前を解決できません: ${host}` };
  if (ip === "127.0.0.1" || ip === myIp(src)) { const s = listening(src, port); return s ? { ok: true, dst: src, sip: "127.0.0.1", svc: s } : { ok: false, e: `Connection refused（ポート ${port} で待ち受けているサービスがありません）`, dst: src }; }
  if (String(ip).startsWith("ext:")) { const eg = egressOf(src, host); return eg.ok ? { ok: false, timeout: true, e: `Connection timed out（インターネット上の ${host}:${port} は演習環境の外です）` } : { ok: false, timeout: true, e: `Connection timed out（${eg.why}）` }; }
  if (src.kind === "cloudshell") return { ok: false, timeout: true, e: "Connection timed out（CloudShell は VPC の外で動いているので、VPC 内のプライベート IP には届きません。Session Manager で EC2 に入って確認します）" };
  const si = instOf(src.id); const t = hostAt(ip);
  if (!t) return { ok: false, timeout: true, e: `Connection timed out（${ip} に応答する機器がありません）` };
  if (t.vpc !== si.vpc) return { ok: false, timeout: true, e: "Connection timed out（別の VPC です。VPC ピアリングや Transit Gateway がないと届きません）" };
  if (!sgAllow(t.sgs, "tcp", port, { ip: si.privateIp, sgs: si.sgs })) return { ok: false, timeout: true, sg: true, e: `Connection timed out（宛先のセキュリティグループ ${t.sgs.map((x) => nm(sgOf(x))).join(", ")} がこのサーバーからのポート ${port} を許可していません）`, dst: t.obj };
  if (t.kind === "rds") { if (port !== 3306) return { ok: false, e: "Connection refused" }; return { ok: true, dst: t.r, sip: si.privateIp, svc: "mysql" }; }
  const s = listening(t.m, port); return s ? { ok: true, dst: t.m, sip: si.privateIp, svc: s } : { ok: false, e: `Connection refused（ポート ${port} で待ち受けているサービスがありません）`, dst: t.m };
}
function reach(src, dst) {
  if (dst === "127.0.0.1" || dst === myIp(src)) return { ok: true, local: true };
  if (String(dst).startsWith("ext:") || (!/^(10|172\.(1[6-9]|2\d|3[01])|192\.168|169\.254)\./.test(dst))) { const eg = egressOf(src, dst); return eg.ok ? { ok: true, infra: true } : { ok: false, why: eg.why }; }
  if (src.kind === "cloudshell") return { ok: false, why: "CloudShell は VPC の外です" };
  if (dst === "169.254.169.123" || dst === "169.254.169.254" || dst === "169.254.169.253") return { ok: true, infra: true };
  const si = instOf(src.id); const v = vpcOf(si.vpc); if (!inCidr(dst, v.cidr)) return { ok: false, why: "VPC の外のプライベート IP です" };
  const t = hostAt(dst);
  if (!t) return { ok: false, why: `${dst} に機器がない、または VPC ルーター（.1）・DNS（.2）などで ping に応答しないアドレスです` };
  if (t.kind === "rds") return { ok: false, why: "RDS は ping（ICMP）に応答しません。つながるかは nc -zv エンドポイント 3306 や mysql で確かめます" };
  if (!sgAllow(t.sgs, "icmp", 0, { ip: si.privateIp, sgs: si.sgs })) return { ok: false, why: "宛先のセキュリティグループが ICMP を許可していません（ping が通らない＝壊れている、ではありません）" };
  return { ok: true };
}
function chronyServers(m) { const t = (readF(m, "/etc/chrony.conf") || "") + "\n" + (readF(m, "/etc/chrony.d/link-local.sources") || ""); return t.split("\n").map((l) => l.trim()).filter((l) => /^(server|pool)\s+/.test(l)).map((l) => { const f = l.split(/\s+/); return { kind: f[0], host: f[1] }; }); }
function chronySynced(m) { return SVCactive(m, "chronyd") && chronyServers(m).some((s) => s.host === "169.254.169.123" || s.host === "fd00:ec2::123"); }
function repoReachable(m) { const eg = egressOf(m, "al2023-repos-ap-northeast-1-de612dc2.s3.dualstack.ap-northeast-1.amazonaws.com"); return eg.ok ? null : `Curl error (28): Timeout was reached for https://al2023-repos-ap-northeast-1-de612dc2.s3.dualstack.ap-northeast-1.amazonaws.com/core/mirrors/2023.9.20261110/x86_64/mirror.list [Connection timed out after 30000 milliseconds]\n（原因：${eg.why}）`; }
function awsHttp(src, url) {
  const mm = String(url).match(/^(https?):\/\/([^/:]+)(?::(\d+))?(\/.*)?$/); if (!mm) return null;
  const [, , host, , path = "/"] = mm;
  if (host === "169.254.169.254") return { code: 401, body: "", d: { track: {} }, note: "IMDSv2 が必須（トークン必須）なので 401 になりました。メタデータは ec2-metadata コマンドで簡単に見られます" };
  const ip = resolve(src, host); if (!String(ip).startsWith("ext:")) return null;
  const eg = egressOf(src, host);
  if (!eg.ok) return { e: `curl: (28) Failed to connect to ${host} port 80 after 130000 ms: Couldn't connect to server\n（原因：${eg.why}）` };
  const d = { track: {}, hostname: host };
  if (host === "checkip.amazonaws.com") { src.track.checkip = eg.ip; } if (host === "checkip.amazonaws.com") return { code: 200, body: eg.ip + "\n", d, note: `インターネットからは ${eg.ip}（${eg.via === "nat" ? "NAT ゲートウェイの Elastic IP" : eg.via === "igw" ? "このインスタンスのパブリック IP" : "CloudShell のアドレス"}）に見えています` };
  const r = inetHttp(url); if (r.e) return { e: "curl: (7) " + r.e };
  return { code: r.code, body: r.body, d, server: r.server, note: r.why };
}
function runUserData(i) {
  const m = A.m[i.id]; const ud = String(i.userData || "").replace(/\r/g, "");
  let out = `Cloud-init v. 22.2.2 running 'modules:final' at ${nowStr()}. Up 12.85 seconds.\n`;
  const t = ud.trim();
  if (t) {
    if (/^#cloud-config/.test(t)) out += "（cloud-config 形式は演習環境では扱いません。#!/bin/bash で始まるシェルスクリプトにします）\n";
    else if (!/^#!\s*\/bin\/(ba)?sh/.test(t)) { out += "（1 行目が #!/bin/bash ではないので、スクリプトとして実行されませんでした）\n"; i.udErr = "1 行目が #!/bin/bash ではない"; }
    else {
      const keep = m.cwd; m.cwd = "/";
      for (const raw of t.split("\n").slice(1)) { const line = raw.trim(); if (!line || line.startsWith("#")) continue; let r = shell(m, line, "root"); let g = 0; while (r && r.prompt && g++ < 4) r = r.prompt.fn("y"); out += (r.o || "") + (r.e || ""); if (r.c && /^set -e/m.test(t)) { out += "（set -e のためここで止まりました）\n"; break; } }
      m.cwd = keep;
    }
  }
  out += `Cloud-init v. 22.2.2 finished at ${nowStr()}. Datasource DataSourceEc2Local.  Up 48.21 seconds\n`;
  wfile(m, "/var/log/cloud-init-output.log", out, { mode: "644" });
}

// ---- EC2 用のコマンド ----
def("bash", (x) => { x.m.sh = false; return R(); });
def("sh", (x) => { x.m.sh = true; return R(); });
def("ping", (x, a) => {
  const m = x.m; const host = a.filter((v, i) => !v.startsWith("-") && !["-c", "-W", "-i"].includes(a[i - 1]))[0];
  if (!host) return E("ping: usage error: 宛先アドレスが必要です");
  const cj = a.find((v) => /^-c\d+$/.test(v)); const n = cj ? Math.min(+cj.slice(2) || 4, 5) : a.includes("-c") ? Math.min(+a[a.indexOf("-c") + 1] || 4, 5) : 4;
  let ip = resolve(m, host); if (ip === "NXDOMAIN") return E(`ping: ${host}: 名前またはサービスが不明です`, 2);
  const shown = String(ip).startsWith("ext:") ? "203.0.113." + (host.length % 200) : ip;
  const r = reach(m, ip);
  const hdr = `PING ${host} (${shown}) 56(84) bytes of data.\n`;
  if (!r.ok) return R(hdr + `\n--- ${host} ping statistics ---\n${n} packets transmitted, 0 received, 100% packet loss, time ${n * 1000 - 1}ms\n（理由：${r.why}）\n`, "", 1);
  let t = hdr; for (let k = 1; k <= n; k++) t += `64 bytes from ${shown}: icmp_seq=${k} ttl=${r.local ? 64 : r.infra ? 52 : 127} time=${(r.infra ? 2 + rnd() * 3 : 0.3 + rnd() * 0.4).toFixed(2)} ms\n`;
  return R(t + `\n--- ${host} ping statistics ---\n${n} packets transmitted, ${n} received, 0% packet loss, time ${n * 1000 - 1}ms\n`);
});
def("nc ncat", (x, a) => {
  const pos = a.filter((v) => !v.startsWith("-")); const [host, port] = pos; if (!host || !port) return E("使用法: nc -zv ホスト ポート（つながるかだけを確かめる）");
  const c = tcpConnect(x.m, host, +port);
  if (c.ok) { if (c.dst && c.dst.track) c.dst.track.ncOk = true; x.m.track.nc = (x.m.track.nc || []).concat(host + ":" + port); return R("", `Ncat: Version 7.93 ( https://nmap.org/ncat )\nNcat: Connected to ${resolve(x.m, host)}:${port}.\nNcat: 0 bytes sent, 0 bytes received in 0.02 seconds.\n`, 0); }
  return E(`Ncat: Version 7.93 ( https://nmap.org/ncat )\nNcat: ${c.timeout ? "TIMEOUT." : "Connection refused."}\n（${c.e}）`);
});
def("ec2-metadata", (x, a) => {
  const i = instOf(x.m.id); if (!i) return E("ec2-metadata: EC2 インスタンスの中で使うコマンドです");
  const f = { "-i": `instance-id: ${i.id}`, "-t": `instance-type: ${i.type}`, "-z": `placement: ${i.az}`, "-o": `local-ipv4: ${i.privateIp}`, "-v": `public-ipv4: ${pubIpOf(i) || "（なし）"}`, "-a": `ami-id: ${i.ami}`, "-h": `local-hostname: ${i.dns}` };
  const want = a.length && !a.includes("--all") ? a.filter((v) => f[v]) : Object.keys(f);
  return R(want.map((k) => f[k]).join("\n") + "\n" + (!a.length || a.includes("--all") ? `iam-role: ${i.role || "（なし）"}\n` : ""));
});
def("stress-ng", (x, a) => {
  const i = instOf(x.m.id); if (!i) return E("stress-ng: 演習環境では EC2 の中で使います");
  const ti = a.indexOf("--timeout"); const sec = ti >= 0 ? parseInt(a[ti + 1]) || 600 : 600;
  i.load = 95; i.loadUntil = A.clock + Math.ceil(sec / 60); logEvent("stress-ng", `${nm(i)} の CPU 使用率を上げました`);
  return R(`stress-ng: info:  [${3000 + Math.floor(rnd() * 900)}] setting to a ${sec} secs run per stressor\nstress-ng: info:  [${3000 + Math.floor(rnd() * 900)}] dispatching hogs: ${a.includes("--cpu") ? a[a.indexOf("--cpu") + 1] : 2} cpu\n（演習環境：この EC2 の CPU 使用率を 95% にしました。バックグラウンドで続きます。止めるときは pkill stress-ng）\n`);
});
def("pkill killall", (x, a) => { const i = instOf(x.m.id); const n = a.filter((v) => !v.startsWith("-"))[0]; if (n === "stress-ng" && i) { const was = i.load > 50; i.load = 0; return was ? R() : R("", "", 1); } const svc = Object.entries(SVC).find(([k, s]) => k === n || (s.proc || "").includes(n)); if (svc && SVCactive(x.m, svc[0])) { const nr = needRoot(x, "pkill"); if (nr) return nr; svcStop(x.m, svc[0]); return R(); } return R("", "", 1); });
def("uptime", (x) => { const i = instOf(x.m.id); const l = i && i.load > 50 ? "1.98, 1.85, 1.20" : "0.00, 0.01, 0.00"; return R(` ${new Date().toTimeString().slice(0, 8)} up ${Math.max(1, Math.round((Date.now() - x.m.uptimeBase) / 60000))} min,  1 user,  load average: ${l}\n`); });
def("top", (x) => { const i = instOf(x.m.id); const hi = i && i.load > 50; return R(`top - ${new Date().toTimeString().slice(0, 8)} up 3 min,  1 user,  load average: ${hi ? "1.98" : "0.01"}\nTasks: 112 total,   ${hi ? 3 : 1} running\n%Cpu(s): ${hi ? "95.3 us,  1.2 sy,  0.0 ni,  3.5 id" : " 0.7 us,  0.3 sy,  0.0 ni, 99.0 id"},  0.0 wa,  0.0 hi,  0.0 si,  0.0 st\n${hi ? "   PID USER      PR  NI    VIRT    RES  %CPU COMMAND\n  3122 root      20   0   43196   4120  95.0 stress-ng-cpu\n" : ""}（演習環境では 1 回分の表示です）\n`); });
def("chronyc", (x, a) => {
  const m = x.m; if (!SVCactive(m, "chronyd")) return E("506 Cannot talk to daemon（chronyd が動いていません）");
  if (a[0] === "tracking") return R(`Reference ID    : A9FEA97B (169.254.169.123)\nStratum         : 4\nSystem time     : 0.000004 seconds slow of NTP time\nLeap status     : Normal\n`);
  return R("MS Name/IP address         Stratum Poll Reach LastRx Last sample\n===============================================================================\n" + chronyServers(m).map((s, k) => (s.host === "169.254.169.123" ? `^* 169.254.169.123              3   4   377    11    -12us[  -15us] +/-  312us` : `^? ${s.host.padEnd(27)} 0   6     0     -     +0ns[   +0ns] +/-    0ns`)).join("\n") + "\n（169.254.169.123 は Amazon Time Sync Service。VPC 内のどこからでも、インターネットなしで使える時刻源です）\n");
});
def("aws", (x, a) => awsCli(x, a));

// ---- Session Manager でセッションを開く ----
function ssmOpen(i, quiet) {
  const st = ssmStatus(i); if (!st.ok) bad(st.why);
  const m = A.m[i.id];
  if (!m.users["ssm-user"]) { addUser(m, "ssm-user", { admin: true }); wfile(m, "/etc/sudoers.d/ssm-agent-users", "# User rules for ssm-user\nssm-user ALL=(ALL) NOPASSWD:ALL\n", { mode: "440" }); }
  m.userStack = []; m.user = "ssm-user"; m.cwd = "/usr/bin"; m.sh = true;
  (A.track.ssm = A.track.ssm || {})[i.id] = true;
  if (!quiet) logEvent("StartSession", `${A.acct.signedIn === "root" ? "root" : A.acct.signedIn} → ${label(i)}`);
  return m;
}
const HELP = `よく使うコマンド（演習環境で使えるもの）
  シェル     bash（Session Manager の sh から切り替え）/ whoami / sudo -i / sudo su - ec2-user / exit
  ファイル   ls -l / cd / cat / vi / cp / mv / rm / mkdir -p / grep / tail / head / tee
  パッケージ sudo dnf install -y 名前 / dnf list installed / rpm -q
  サービス   sudo systemctl start|stop|restart|enable|status 名前 / journalctl -u 名前 / ss -tlnp
  ネットワーク ip a / ip r / ping / nc -zv ホスト ポート / curl -I URL / curl https://checkip.amazonaws.com
  EC2       ec2-metadata -i -z -o / cat /var/log/cloud-init-output.log
  AWS CLI   aws sts get-caller-identity / aws s3 ls / aws s3 cp / aws ec2 describe-instances / aws help
  DB        mysql -h エンドポイント -u admin -p データベース名
  負荷      stress-ng --cpu 2 --timeout 600 / pkill stress-ng / uptime / top
  （↑↓で履歴、Tab でコマンド名とパスを補完）
`;
