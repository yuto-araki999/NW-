// ===== JP1 演習ラボ（サーバー・運用端末・ネットワーク機器・時計） =====
let S;
const SERVERS = [
  { id: "jp1mgr01", ip: "10.10.10.11", role: "JP1 マネージャー（統合管理・ジョブ管理・性能管理）", mem: 16 },
  { id: "ap01", ip: "10.10.10.21", role: "業務サーバー（AP）", mem: 8 },
  { id: "ap02", ip: "10.10.10.22", role: "業務サーバー（AP）", mem: 8 },
  { id: "db01", ip: "10.10.10.31", role: "業務サーバー（DB）", mem: 16 },
  { id: "nnmi01", ip: "10.10.10.41", role: "ネットワーク監視サーバー", mem: 16 },
];
const SV = Object.fromEntries(SERVERS.map((s) => [s.id, s]));
const NWDEV = [
  { id: "core-sw01", ip: "10.10.10.1", model: "Cisco Catalyst 9500", kind: "L3 スイッチ", ifs: ["Te1/0/1", "Te1/0/2", "Te1/0/3", "Vlan10", "Vlan20"] },
  { id: "acc-sw01", ip: "10.10.10.2", model: "Cisco Catalyst 9300", kind: "L2 スイッチ", ifs: ["Gi1/0/1", "Gi1/0/2", "Gi1/0/3", "Te1/1/1"] },
  { id: "acc-sw02", ip: "10.10.10.3", model: "Cisco Catalyst 9300", kind: "L2 スイッチ", ifs: ["Gi1/0/1", "Gi1/0/2", "Gi1/0/3", "Te1/1/1"] },
  { id: "fw01", ip: "10.10.10.254", model: "ファイアウォール装置", kind: "ファイアウォール", ifs: ["ge-0/0/0", "ge-0/0/1"] },
];
const SNMP_COMM = "jp1-ro";
const T0 = Date.parse("2026-11-30T09:00:00+09:00"); // 月曜 9:00 から始まる
const DAYJ = ["日", "月", "火", "水", "木", "金", "土"];
function pad2(n) { return String(n).padStart(2, "0"); }
function jst(ms) { const d = new Date(ms + 9 * 3600e3); return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds(), wd: d.getUTCDay() }; }
function fmtT(ms, o = {}) { const t = jst(ms); const date = `${t.y}/${pad2(t.mo)}/${pad2(t.d)}`; const tm = `${pad2(t.h)}:${pad2(t.mi)}${o.sec === false ? "" : ":" + pad2(t.s)}`; return o.time ? tm : o.date ? date : `${date} ${tm}`; }
const nowMs = () => S.clock;
function dayKey(ms) { const t = jst(ms); return `${t.y}-${pad2(t.mo)}-${pad2(t.d)}`; }
function atDay(key, hh, mm) { return Date.parse(`${key}T${pad2(hh)}:${pad2(mm)}:00+09:00`); }

function mkServer(sp) {
  const m = newLinux({ id: sp.id, kind: "vm", hostname: sp.id, nics: { ens192: { mac: "00:50:56:8a:" + hex(2) + ":" + hex(2) } }, blk: { sda: { size: 100, parts: [], model: "VMware Virtual disk" } }, layout: [{ mnt: "/boot", size: 1 }, { mnt: "/", size: 60 }, { mnt: "swap", size: 8 }, { mnt: "/var", size: 30 }], tz: "Asia/Tokyo", rootPw: "Passw0rd!", rootSsh: true, extraPkgs: ["open-vm-tools", "bash-completion"] });
  const p = m.nm[0]; p.method = "manual"; p.addrs = [sp.ip + "/24"]; p.gw = "10.10.10.1"; p.dns = ["10.10.10.53"];
  wfile(m, "/etc/chrony.conf", "# JP1 演習ラボ：社内の NTP サーバーと同期する\nserver ntp1.lab.local iburst\n\ndriftfile /var/lib/chrony/drift\nmakestep 1.0 3\nrtcsync\nlogdir /var/log/chrony\n");
  wfile(m, "/etc/hosts", "127.0.0.1   localhost localhost.localdomain localhost4 localhost4.localdomain4\n::1         localhost localhost.localdomain localhost6 localhost6.localdomain6\n");
  m.vlan = 10; m.mem = sp.mem;
  m.jp1 = freshJp1();
  m.load = 0; m.loadUntil = 0;
  mediaSetup(m); labExtras(m, sp);
  bootUp(m, true);
  return m;
}
// 業務チームが用意したもの（ジョブで動かすスクリプト・アプリのログ）
function labExtras(m, sp) {
  const id = sp.id; if (!["ap01", "ap02", "db01"].includes(id)) return;
  addUser(m, "batch"); m.users.batch.pw = true;
  mkdirp(m, "/opt/batch");
  const sc = (n, body) => wfile(m, "/opt/batch/" + n, "#!/bin/bash\n" + body, { mode: "755" });
  if (id === "ap01") {
    sc("extract.sh", "# 売上データの抽出（演習用）\necho \"extract: 売上データを抽出します\"\nsleep 120\necho \"extract: 1,284 件を抽出しました\"\nexit 0\n");
    sc("report.sh", "# 日次レポートの作成（演習用）\necho \"report: 日次売上レポートを作成します\"\nsleep 60\necho \"report: /data/report/daily.pdf を出力しました\"\nexit 0\n");
    sc("import.sh", "# 受注ファイルの取り込み（演習用）\nset -e\ncat /data/in/order.csv\nsleep 60\necho \"import: 受注データを取り込みました\"\n");
    sc("notify_fail.sh", "# 取り込み失敗時の後処理（演習用）\necho \"recover: 取り込みに失敗したため、受注ファイルを退避します\"\nexit 0\n");
    mkdirp(m, "/data/in"); mkdirp(m, "/var/log/shop");
    wfile(m, "/var/log/shop/app.log", "2026-11-30 08:55:01 INFO  shop-app started (pid 2231)\n2026-11-30 08:58:12 INFO  order received id=100231\n2026-11-30 08:59:40 WARN  slow response 2.1s /api/cart\n");
  }
  if (id === "ap02") {
    sc("aggregate.sh", "# 売上の集計（設定ファイル /etc/batch/aggregate.conf を読む・演習用）\nset -e\necho \"aggregate: 設定を読み込みます\"\ncat /etc/batch/aggregate.conf\nsleep 180\necho \"aggregate: 集計が終わりました\"\n");
    mkdirp(m, "/etc/batch"); wfile(m, "/etc/batch/aggregate.conf", "# 集計の設定\nTARGET=daily\nCURRENCY=JPY\n", { mode: "644" });
  }
  if (id === "db01") sc("backup_db.sh", "# DB のバックアップ（演習用）\necho \"backup: オンラインバックアップを開始します\"\nsleep 240\necho \"backup: 完了しました（/backup/db/full.dmp）\"\nexit 0\n");
}
function freshJp1() {
  return {
    prod: {},
    base: { authSrv: null, users: {}, acl: {}, umap: [], run: false, auto: true, evdb: [], seq: 0, fwd: [], fwdq: [], traps: [], trapSeq: 0, umapLoaded: false },
    ajs: null, im: null, pfm: null, nnmi: null, imeg: null, pfmagt: null, ajsagt: null,
  };
}
function freshState() {
  const s = {
    v: 3, clock: T0, m: {}, done: {}, track: {}, cur: "B-1", ws: "diagram", termMid: "jp1mgr01", term: {}, seen: {}, ui: { app: "desk", url: "" },
    mail: [], auto: false,
    pc: { hosts: "# Copyright (c) 1993-2009 Microsoft Corp.\n#\n# This is a sample HOSTS file used by Microsoft TCP/IP for Windows.\n#\n# 127.0.0.1       localhost\n", apps: {}, aview: null, iview: null, browser: { url: "", hist: [], sess: {} } },
    net: { down: {} },
  };
  S = s;
  for (const sp of SERVERS) s.m[sp.id] = mkServer(sp);
  return s;
}
function curMachine() { return S.m[S.termMid] || null; }
const vmOf = () => null;
function LINK(m, ifn) { return !(m.powerOff); }
function VLAN(m, ifn) { return m.vlan || 10; }
function INFRA(ip) { return LAB.infra[ip] || null; }
// 運用端末（Windows）の通信用の見かけのマシン
function pcNode() { return { id: "opepc01", kind: "client", vlan: 20, hostname: "opepc01", nics: { eth0: {} }, nm: [], ipRun: { eth0: [{ ip: "10.10.20.100", pfx: 24 }] }, gwRun: { eth0: "10.10.20.1" }, dnsRun: ["10.10.10.53"], fs: { "/etc/hosts": { t: "f", c: winHosts() } }, svc: {}, users: {}, pkgs: [], track: {}, mounts: [], emergency: false, logs: [] }; }
function winHosts() { return S.pc.hosts.replace(/\r/g, ""); }
// PC から接続を試す（名前解決は Windows の hosts → DNS）
function pcConnect(host, port) { return tcpConnect(pcNode(), host, port); }

// ---- 時計 ----
function addMin(n) { tick(n * 60); }
function tick(sec) {
  const end = S.clock + sec * 1000;
  let guard = 0;
  while (S.clock < end && guard++ < 2000) {
    const nxt = Math.min(end, nextEventAt(S.clock, end));
    S.clock = Math.max(S.clock + 1000, nxt);
    if (S.clock > end) S.clock = end;
    simStep();
  }
}
// 次に何かが起こる時刻（ジョブの開始・終了、性能データ収集など）
function nextEventAt(now, end) {
  let t = end;
  const cand = [];
  if (typeof ajsNextEvent === "function") cand.push(ajsNextEvent(now));
  if (typeof pfmNextEvent === "function") cand.push(pfmNextEvent(now));
  if (typeof nnmNextEvent === "function") cand.push(nnmNextEvent(now));
  cand.push(Math.floor(now / 60000) * 60000 + 60000);
  for (const c of cand) if (c && c > now && c < t) t = c;
  return t;
}
function simStep() {
  for (const m of Object.values(S.m)) { if (m.loadUntil && S.clock >= m.loadUntil) { m.load = 0; m.loadUntil = 0; } if (m.jp1 && m.jp1.base.fwdq.length) retryForward(m); }
  if (typeof ajsStep === "function") ajsStep();
  if (typeof pfmStep === "function") pfmStep();
  if (typeof nnmStep === "function") nnmStep();
}
function sendMail(to, subj, body, from) { S.mail.unshift({ to, subj, body, from: from || "jp1admin@lab.local", at: S.clock, read: false }); }

// ---- 起動時（JP1 の自動起動） ----
function afterBoot(m) {
  if (!m.jp1 || typeof jp1AutoStart !== "function") return;
  jp1AutoStart(m);
}

// ---- コマンド：日時と負荷 ----
def("date", (x, a) => { if (a[0] === "+%F") return R(fmtT(S.clock, { date: true }).replace(/\//g, "-") + "\n"); if (a[0] === "+%Y%m%d") return R(fmtT(S.clock, { date: true }).replace(/\//g, "") + "\n"); const t = jst(S.clock); return R(`${t.y}年 ${t.mo}月 ${t.d}日 ${DAYJ[t.wd]}曜日 ${pad2(t.h)}:${pad2(t.mi)}:${pad2(t.s)} JST\n`); });
def("stress-ng", (x, a) => {
  const m = x.m; if (!m.pkgs.includes("stress-ng")) return E("-bash: stress-ng: コマンドが見つかりません\n（dnf install -y stress-ng でインストールします）", 127);
  const ti = a.indexOf("--timeout"); let sec = 600; if (ti >= 0) { const v = a[ti + 1] || ""; sec = /m$/.test(v) ? parseInt(v) * 60 : parseInt(v) || 600; }
  m.load = 97; m.loadUntil = S.clock + sec * 1000; (S.track.stressOn = S.track.stressOn || {})[m.id] = true;
  return R(`stress-ng: info:  [${3000 + m.history.length}] setting to a ${sec} second run per stressor\nstress-ng: info:  [${3000 + m.history.length}] dispatching hogs: 2 cpu\n（CPU 使用率がおよそ 97% になりました。演習の時計で ${Math.round(sec / 60)} 分間続きます。画面上部の「時間を進める」で時計を進めます）\n`);
});
def("nc", (x, a) => {
  const m = x.m; if (!m.pkgs.includes("nmap-ncat")) return E("-bash: nc: コマンドが見つかりません\n（dnf install -y nmap-ncat でインストールします）", 127);
  const pos = a.filter((v) => !v.startsWith("-")); const [h, p] = pos; if (!h || !p) return E("使用法: nc -zv ホスト ポート");
  const r = tcpConnect(m, h, +p);
  if (r.ok) return { o: "", e: `Ncat: Version 7.92 ( https://nmap.org/ncat )\nNcat: Connected to ${r.ip}:${p}.\nNcat: 0 bytes sent, 0 bytes received in 0.01 seconds.\n`, c: 0 };
  return E(`Ncat: Version 7.92 ( https://nmap.org/ncat )\nNcat: ${r.timeout || r.fw ? "TIMEOUT." : "Connection refused."}${r.e ? "（" + r.e + "）" : ""}`);
});
