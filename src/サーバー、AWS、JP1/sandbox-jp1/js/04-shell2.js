// ===== シェル（ネットワーク・FW・SELinux・ストレージ・編集） =====
// ---------- ネットワーク ----------
function ifList(m) { const bonds = m.nm.filter((x) => x.type === "bond").map((x) => x.ifname); return ["lo", ...Object.keys(m.nics), ...bonds.filter((b, i, a) => a.indexOf(b) === i)]; }
function ifState(m, ifn) { if (ifn === "lo") return "UNKNOWN"; if (m.nm.some((x) => x.type === "bond" && x.ifname === ifn)) return ifVlan(m, ifn) != null || m.nm.filter((x) => x.master === ifn).some((p) => linkUp(m, p.ifname)) ? "UP" : "DOWN"; return linkUp(m, ifn) ? "UP" : "DOWN"; }
def("ip", (x, a) => {
  const m = x.m; const br = a.includes("-br"); const args = a.filter((v) => !v.startsWith("-"));
  const obj = args[0] || "", sub = args[1] || "show";
  if (/^a(ddr(ess)?)?$/.test(obj) && sub === "add") {
    const nr = needRoot(x, "ip"); if (nr) return nr;
    const [ip, pf] = (args[2] || "").split("/"); const dev = args[args.indexOf("dev") + 1];
    if (!validIp(ip) || !m.nics[dev]) return E("Error: 例）ip addr add 192.168.10.11/24 dev ens1f0");
    (m.ipRun[dev] = m.ipRun[dev] || []).push({ ip, pfx: +(pf || 24) }); m.track.ipAddRuntime = true;
    return R("", "（注意）ip コマンドの設定は一時的です。再起動すると消えます。永続化するには nmcli を使います\n", 0);
  }
  if (/^a(ddr(ess)?)?$/.test(obj) || obj === "") {
    const list = ifList(m).filter((i) => !args[2] || i === args[args.indexOf("show") + 1] || i === args[2]);
    if (br) return R(list.map((i) => `${i.padEnd(16)} ${ifState(m, i).padEnd(14)} ${i === "lo" ? "127.0.0.1/8 ::1/128" : (m.ipRun[i] || []).map((z) => z.ip + "/" + z.pfx).join(" ")}`).join("\n") + "\n");
    return R(list.map((i, k) => { if (i === "lo") return `1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000\n    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00\n    inet 127.0.0.1/8 scope host lo\n       valid_lft forever preferred_lft forever`; const st = ifState(m, i); const isPort = m.nm.some((p) => p.ifname === i && p.master); return `${k + 1}: ${i}: <BROADCAST,MULTICAST${st === "UP" ? ",UP,LOWER_UP" : ",NO-CARRIER"}${isPort ? ",SLAVE" : ""}> mtu 1500 qdisc mq ${isPort ? "master bond0 " : ""}state ${st} group default qlen 1000\n    link/ether ${(m.nics[i] || {}).mac || "52:54:00:aa:bb:cc"} brd ff:ff:ff:ff:ff:ff` + (m.ipRun[i] || []).map((z) => `\n    inet ${z.ip}/${z.pfx} brd ${z.ip.replace(/\.\d+$/, ".255")} scope global noprefixroute ${i}\n       valid_lft forever preferred_lft forever`).join(""); }).join("\n") + "\n");
  }
  if (/^r(oute)?$/.test(obj)) { let t = ""; const g = defaultGw(m); if (g) t += `default via ${g.gw} dev ${g.ifn} proto static metric 100\n`; for (const z of myAddrs(m)) t += `${z.ip.split(".").slice(0, 3).join(".")}.0/${z.pfx} dev ${z.ifn} proto kernel scope link src ${z.ip} metric 100\n`; return R(t); }
  if (/^l(ink)?$/.test(obj)) return R(ifList(m).map((i, k) => (br ? `${i.padEnd(16)} ${ifState(m, i).padEnd(14)} ${(m.nics[i] || {}).mac || "00:00:00:00:00:00"}` : `${k + 1}: ${i}: <${ifState(m, i) === "UP" ? "BROADCAST,MULTICAST,UP,LOWER_UP" : "NO-CARRIER,BROADCAST,MULTICAST,UP"}> mtu 1500 state ${ifState(m, i)}`)).join("\n") + "\n");
  return E("使用法: ip a / ip -br a / ip r / ip link");
});
def("ifconfig", (x) => (x.m.pkgs.includes("net-tools") ? R(myAddrs(x.m).map((z) => `${z.ifn}: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500\n        inet ${z.ip}  netmask 255.255.255.0`).join("\n\n") + "\n") : E("-bash: ifconfig: コマンドが見つかりません（今は ip a を使います）", 127)));
function nmFind(m, key) { return m.nm.find((p) => p.name === key || p.uuid === key) || null; }
def("nmcli", (x, a) => {
  const m = x.m; let [obj, sub, ...rest] = a.filter((v) => v !== "-p" && v !== "--pretty");
  obj = obj || "general"; if (/^c(on(nection)?)?$/.test(obj)) obj = "con"; if (/^d(ev(ice)?)?$/.test(obj)) obj = "dev"; if (/^g(eneral)?$/.test(obj)) obj = "general";
  sub = sub || "show"; if (/^s(how)?$/.test(sub)) sub = "show"; if (/^mod(ify)?$/.test(sub)) sub = "mod";
  if (obj === "general") return R(`STATE      CONNECTIVITY  WIFI-HW  WIFI     WWAN-HW  WWAN\n${myAddrs(m).length ? "connected  limited " : "disconnected none    "}      missing  enabled  missing  enabled\n`);
  if (obj === "dev") {
    if (sub === "show" || sub === "status") return R("DEVICE   TYPE      STATE                   CONNECTION\n" + [...Object.keys(m.nics), ...m.nm.filter((p) => p.type === "bond").map((p) => p.ifname)].filter((v, i, ar) => ar.indexOf(v) === i).map((d) => { const act = m.active && m.active[d]; const port = m.nm.find((p) => p.ifname === d && p.master); const carrier = m.nics[d] ? linkUp(m, d) : true; const st = !carrier ? "利用不可（ケーブルなし）" : port ? "接続済み" : act ? ((m.ipRun[d] || []).length || !m.nics[d] ? "接続済み" : "接続中（IP 取得中）") : "切断済み"; return `${d.padEnd(8)} ${(m.nics[d] ? "ethernet" : "bond").padEnd(9)} ${st.padEnd(22)} ${act || (port ? port.name : "--")}`; }).join("\n") + "\nlo       loopback  接続済み (外部)         lo\n");
    return E("使用法: nmcli dev status");
  }
  if (obj !== "con") return E(`エラー: オブジェクト '${obj}' は不明です`);
  if (sub === "show" && !rest.length) return R("NAME       UUID                                  TYPE      DEVICE\n" + m.nm.map((p) => `${p.name.padEnd(10)} ${p.uuid}  ${(p.type === "bond" ? "bond" : "ethernet").padEnd(9)} ${m.active && Object.entries(m.active).find(([, v]) => v === p.name) ? p.ifname : p.master && m.active && m.active[p.master] ? p.ifname : "--"}`).join("\n") + "\nlo         " + uuid() + "  loopback  lo\n");
  if (sub === "show") { const p = nmFind(m, rest[0]); if (!p) return E(`エラー: ${rest[0]} - そのような接続プロファイルはありません。`, 10); return R(`connection.id:                          ${p.name}\nconnection.interface-name:              ${p.ifname}\nconnection.autoconnect:                 ${p.auto ? "はい" : "いいえ"}\nconnection.master:                      ${p.master || "--"}\nipv4.method:                            ${p.method}\nipv4.dns:                               ${p.dns.join(",") || "--"}\nipv4.addresses:                         ${p.addrs.join(", ") || "--"}\nipv4.gateway:                           ${p.gw || "--"}\n` + (p.bondOpts ? `bond.options:                           ${p.bondOpts}\n` : "") + (m.ipRun[p.ifname] ? `IP4.ADDRESS[1]:                         ${(m.ipRun[p.ifname][0] || {}).ip ? m.ipRun[p.ifname][0].ip + "/" + m.ipRun[p.ifname][0].pfx : ""}\n` : "")); }
  const nr = needRoot(x, "nmcli"); if (nr) return E("エラー: 権限が不十分です（sudo を付けてください）");
  if (sub === "mod") {
    const p = nmFind(m, rest[0]); if (!p) return E(`エラー: 不明な接続 '${rest[0]}'。`, 10);
    const kv = rest.slice(1);
    for (let i = 0; i < kv.length; i += 2) {
      let k = kv[i], v = kv[i + 1]; if (v === undefined) return E(`エラー: プロパティ '${k}' の値がありません`);
      const plus = k.startsWith("+"); k = k.replace(/^[+-]/, "");
      if (k === "ipv4.method") { if (!["auto", "manual", "disabled"].includes(v)) return E(`エラー: 'ipv4.method' の値 '${v}' は無効です（auto / manual）`); p.method = v; }
      else if (k === "ipv4.addresses" || k === "ip4") { const list = v.split(/[ ,]+/).filter(Boolean); for (const z of list) { const [ip, pf] = z.split("/"); if (!validIp(ip) || !pf || +pf > 32) return E(`エラー: 'ipv4.addresses' の値 '${z}' が無効です（例: 192.168.10.11/24）`); } p.addrs = plus ? [...p.addrs, ...list] : list; if (k === "ip4" || p.method === "auto") p.method = "manual"; }
      else if (k === "ipv4.gateway" || k === "gw4") { if (v && !validIp(v)) return E(`エラー: 'ipv4.gateway' の値 '${v}' が無効です`); p.gw = v; }
      else if (k === "ipv4.dns") { const list = v.split(/[ ,]+/).filter(Boolean); if (list.some((d) => !validIp(d))) return E(`エラー: 'ipv4.dns' の値 '${v}' が無効です`); p.dns = plus ? [...p.dns, ...list] : list; }
      else if (k === "connection.autoconnect" || k === "autoconnect") p.auto = /^(yes|true|on)$/.test(v);
      else if (k === "bond.options") p.bondOpts = v;
      else if (k === "connection.id" || k === "con-name") p.name = v;
      else if (/^ipv6\./.test(k)) {}
      else return E(`エラー: プロパティ '${k}' が無効です`);
    }
    if (p.method === "manual" && !p.addrs.length) return E("エラー: 接続の検証に失敗しました: ipv4.addresses: このプロパティは 'method=manual' に必要です");
    return R();
  }
  if (sub === "up") { const p = nmFind(m, rest[0] === "id" ? rest[1] : rest[0]); if (!p) return E(`エラー: 不明な接続 '${rest[0]}'。`, 10); const r = nmUp(m, p); return R(r.o ? r.o + "\n" : "", r.e ? r.e + "\n" : "", r.e ? 4 : 0); }
  if (sub === "down") { const p = nmFind(m, rest[0]); if (!p) return E(`エラー: '${rest[0]}' はアクティブな接続またはデバイスではありません`, 10); delete m.ipRun[p.ifname]; delete m.gwRun[p.ifname]; if (m.active) m.active[p.ifname] = null; return R(`接続 '${p.name}' が正常に非アクティブ化されました\n`); }
  if (sub === "reload") return R();
  if (sub === "delete" || sub === "del") { const p = nmFind(m, rest[0]); if (!p) return E(`エラー: 不明な接続 '${rest[0]}'。`, 10); m.nm = m.nm.filter((q) => q !== p); if (m.active && m.active[p.ifname] === p.name) { delete m.ipRun[p.ifname]; delete m.gwRun[p.ifname]; m.active[p.ifname] = null; } return R(`接続 '${p.name}' (${p.uuid}) が正常に削除されました。\n`); }
  if (sub === "add") {
    const o = {}; for (let i = 0; i < rest.length; i += 2) o[rest[i]] = rest[i + 1];
    const type = o.type; const ifn = o.ifname || o["connection.interface-name"]; const name = o["con-name"] || ifn;
    const master = o.master || o.controller; const st = o["slave-type"] || o["port-type"];
    if (!type || !ifn) return E("エラー: 'type' と 'ifname' が必要です（例: nmcli con add type bond con-name bond0 ifname bond0 bond.options \"mode=active-backup,miimon=100\"）");
    if (type === "bond") { if (m.nm.some((p) => p.ifname === ifn && p.type === "bond")) return E(`エラー: ${ifn} はすでにあります`); m.nm.push({ name, type: "bond", ifname: ifn, method: o["ipv4.method"] || "auto", addrs: o["ipv4.addresses"] ? [o["ipv4.addresses"]] : [], gw: o["ipv4.gateway"] || "", dns: o["ipv4.dns"] ? o["ipv4.dns"].split(/[ ,]+/) : [], auto: true, master: null, uuid: uuid(), bondOpts: o["bond.options"] || "mode=balance-rr" }); return R(`接続 '${name}' (${m.nm[m.nm.length - 1].uuid}) が正常に追加されました。\n`); }
    if (type === "ethernet" || type === "bond-slave") {
      if (!m.nics[ifn]) return E(`エラー: デバイス '${ifn}' がありません`);
      const pr = { name, type: master ? "ethernet-port" : "ethernet", ifname: ifn, method: "auto", addrs: [], gw: "", dns: [], auto: true, master: master || null, uuid: uuid() };
      if (master && st && st !== "bond") return E("エラー: slave-type は bond を指定します");
      // 同じNICの古いプロファイルは自動接続を止める（実機では自動では止まらないので注意喚起）
      m.nm.push(pr);
      if (master) { const old = m.nm.find((p) => p.ifname === ifn && !p.master); if (old) { old.auto = false; delete m.ipRun[ifn]; delete m.gwRun[ifn]; } }
      return R(`接続 '${name}' (${pr.uuid}) が正常に追加されました。` + (master ? `\n（元の '${ifn}' プロファイルの自動接続を止めました。実機では nmcli con delete ${ifn} などで整理します）` : "") + "\n");
    }
    return E(`エラー: type '${type}' は演習環境では扱いません（ethernet / bond）`);
  }
  return E("使用法: nmcli con show | con mod | con up | con down | con add | dev status");
});
def("nmtui", () => E("nmtui は画面操作のツールです。演習環境では nmcli を使ってください"));
def("ping", (x, a) => {
  const m = x.m; const pos = a.filter((v, i) => !v.startsWith("-") && a[i - 1] !== "-c" && a[i - 1] !== "-W" && a[i - 1] !== "-i"); const host = pos[0];
  if (!host) return E("ping: usage error: 宛先アドレスが必要です");
  const cj = a.find((v) => /^-c\d+$/.test(v)); const n = cj ? Math.min(+cj.slice(2) || 4, 5) : a.includes("-c") ? Math.min(+a[a.indexOf("-c") + 1] || 4, 5) : 4;
  const ip = resolve(m, host);
  if (ip === null || ip === "NXDOMAIN") return E(`ping: ${host}: 名前またはサービスが不明です`, 2);
  if (ip === "repo") return R(`PING ${host} 56(84) バイトのデータ\n--- ${host} ping 統計 ---\n${n} パケット送信, 0 受信, 100% packet loss（インターネット側は ICMP を返しません）\n`, "", 1);
  const r = reach(m, ip);
  if (!r.ok && (/ゲートウェイ未設定/.test(r.why) || (/ラボ外/.test(r.why) && !defaultGw(m)))) return E("ping: connect: ネットワークに到達できません（Network is unreachable）\n（宛先へ行く経路がありません。デフォルトゲートウェイが未設定か、IP が付いていません）", 2);
  if (!r.ok && /ラボ外/.test(r.why)) return R(`PING ${host} (${ip}) 56(84) バイトのデータ\n\n--- ${host} ping 統計 ---\n${n} パケット送信, 0 受信, 100% パケット損失, 時間 ${n * 1000 - 1}ms\n（ラボの外（インターネット）へは ICMP が通りません。外への疎通は dnf や curl で確かめます）\n`, "", 1);
  const hdr = `PING ${host}${host !== ip ? ` (${ip})` : ""} ${host !== ip ? "" : `(${ip}) `}56(84) バイトのデータ\n`;
  if (!r.ok) return R(hdr + (/ゲートウェイ未設定/.test(r.why) ? "" : `From ${srcIpFor(m, ip)} icmp_seq=1 Destination Host Unreachable\n`) + `\n--- ${host} ping 統計 ---\n${n} パケット送信, 0 受信, ${/ゲートウェイ未設定/.test(r.why) ? "" : "+" + n + " エラー, "}100% パケット損失, 時間 ${n * 1000 - 1}ms\n（原因の手がかり: ${r.why}）\n`, "", 1);
  const g = defaultGw(m); if (g && ip === g.gw) m.track.pingGw = true;
  m.track.pings = (m.track.pings || []).concat(ip).slice(-20);
  let t = hdr; for (let i = 1; i <= n; i++) t += `64 バイト応答 送信元 ${ip}: icmp_seq=${i} ttl=${r.local ? 64 : r.infra ? 255 : 63} 時間=${(0.2 + rnd() * 0.5).toFixed(3)} ミリ秒\n`;
  return R(t + `\n--- ${host} ping 統計 ---\n${n} パケット送信, ${n} 受信, 0% パケット損失, 時間 ${n * 1000 - 1}ms\n`);
});
def("ss netstat", (x, a) => {
  const m = x.m; let t = "State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process\n";
  const rows = [];
  for (const [n, s] of Object.entries(SVC)) if (SVCactive(m, n)) for (const p of s.tcp || []) rows.push([p, n]);
  if (SVCactive(m, "httpd") && m.pkgs.includes("mod_ssl")) rows.push([443, "httpd"]);
  if (typeof jp1SsRows === "function") rows.push(...jp1SsRows(m));
  if (a.join("").includes("u")) { if (SVCactive(m, "chronyd")) t += `UNCONN 0      0          127.0.0.1:323        0.0.0.0:*     users:(("chronyd",pid=${m.svc.chronyd.pid},fd=5))\n`; return R(t); }
  rows.sort((p, q) => p[0] - q[0]).forEach(([p, n]) => (t += `LISTEN 0      ${n === "mariadb" ? 80 : 128}          ${p === 3306 || p === 80 || p === 443 ? "*" : "0.0.0.0"}:${String(p).padEnd(5)}      ${p === 3306 || p === 80 || p === 443 ? "*" : "0.0.0.0"}:*     users:(("${n === "mariadb" ? "mariadbd" : n}",pid=${(m.svc[n] || {}).pid || 2000 + p % 997},fd=4))\n`));
  return R(t);
});
function httpGet(src, url) { const ext = typeof extHttp === "function" ? extHttp(src, url) : null; if (ext) return ext; return httpGet_local(src, url); }
function httpGet_local(src, url) {
  const mm = url.match(/^(https?):\/\/([^/:]+)(?::(\d+))?(\/.*)?$/); if (!mm) return { e: `curl: (3) URL using bad/illegal format or missing URL` };
  const [, scheme, host, port, path = "/"] = mm; const pt = +(port || (scheme === "https" ? 443 : 80));
  const c = tcpConnect(src, host, pt);
  if (!c.ok) { if (/名前を解決/.test(c.e)) return { e: `curl: (6) Could not resolve host: ${host}` }; if (c.timeout) return { e: `curl: (28) Failed to connect to ${host} port ${pt}: ${c.e}` }; if (c.fw) return { e: `curl: (7) Failed to connect to ${host} port ${pt}: No route to host\n（宛先 ${c.dst.hostname} のファイアウォールで拒否されています）` }; return { e: `curl: (7) Failed to connect to ${host} port ${pt}: Connection refused\n（${pt} 番ポートで待ち受けているサービスがありません）` }; }
  const d = c.dst;
  if (c.svc === "nginx") return { code: 200, body: readF(d, "/usr/share/nginx/html" + (path === "/" ? "/index.html" : path)) || "", d };
  const conf = readF(d, "/etc/httpd/conf/httpd.conf") || ""; const root = (conf.match(/^DocumentRoot\s+"?([^"\n]+)"?/m) || [, "/var/www/html"])[1];
  let fp = normPath("/", root + path, "/"); if (d.fs[fp] && d.fs[fp].t === "d") fp = fp.replace(/\/$/, "") + "/index.html";
  const n = d.fs[fp];
  if (!n) { if (path === "/" || path.endsWith("/")) return { code: 403, body: "<!doctype html>\n<html><head><title>HTTP Server Test Page powered by: Red Hat Enterprise Linux</title></head>\n<body><h1>HTTP Server <strong>Test Page</strong></h1>（index.html が無いのでテストページ）</body></html>\n", d, note: "index.html がまだ無いため、テストページ（403）が返りました" }; return { code: 404, body: "<!DOCTYPE HTML PUBLIC \"-//IETF//DTD HTML 2.0//EN\">\n<html><head><title>404 Not Found</title></head><body><h1>Not Found</h1><p>The requested URL was not found on this server.</p></body></html>\n", d }; }
  if (d.selinux === "enforcing" && !["httpd_sys_content_t", "httpd_sys_rw_content_t"].includes(n.ctx)) { d.avc = (d.avc || []).concat(`type=AVC msg=audit(${Math.floor(Date.now() / 1000)}.123:${400 + (d.avc || []).length}): avc:  denied  { read } for  pid=${d.svc.httpd.pid} comm="httpd" name="${baseOf(fp)}" dev="dm-0" ino=${10000 + Math.floor(rnd() * 9000)} scontext=system_u:system_r:httpd_t:s0 tcontext=unconfined_u:object_r:${n.ctx}:s0 tclass=file permissive=0`); log(d, "setroubleshoot", `SELinux is preventing /usr/sbin/httpd from read access on the file ${baseOf(fp)}.`, "err"); return { code: 403, body: "<!DOCTYPE HTML PUBLIC \"-//IETF//DTD HTML 2.0//EN\">\n<html><head><title>403 Forbidden</title></head><body><h1>Forbidden</h1><p>You don't have permission to access this resource.</p></body></html>\n", d }; }
  if (+String(n.mode).slice(-1) < 4 && n.u !== "apache") return { code: 403, body: "<html><head><title>403 Forbidden</title></head><body><h1>Forbidden</h1></body></html>\n", d };
  return { code: 200, body: n.c || "", d };
}
def("curl", (x, a) => {
  const m = x.m; const url0 = a.filter((v) => !v.startsWith("-"))[0]; if (!url0) return E("curl: try 'curl --help' for more information");
  const url = /^https?:\/\//.test(url0) ? url0 : "http://" + url0;
  const r = httpGet(m, url); if (r.e) return E(r.e, 7);
  const host = url.replace(/^https?:\/\//, "").split(/[/:]/)[0];
  const isLocal = ["localhost", "127.0.0.1"].includes(host) || r.d === m;
  if (r.code === 200) { if (isLocal) m.track.curlLocal = true; else (r.d.track.curlFrom = r.d.track.curlFrom || []).push(m.hostname); }
  const st = { 200: "200 OK", 403: "403 Forbidden", 404: "404 Not Found" }[r.code];
  const hdr = `HTTP/1.1 ${st}\nDate: ${new Date().toUTCString()}\nServer: Apache/2.4.57 (Red Hat Enterprise Linux)\nContent-Type: text/html; charset=UTF-8\n`;
  if (a.includes("-I") || a.includes("--head")) return R(hdr + "\n" + (r.note ? `（${r.note}）\n` : ""));
  return R((a.includes("-i") ? hdr + "\n" : "") + r.body + (r.note ? `（${r.note}）\n` : ""));
});
def("nslookup dig host", (x, a) => { const m = x.m; if (!m.pkgs.includes("bind-utils")) return E(`-bash: ${"nslookup"}: コマンドが見つかりません（dnf install bind-utils）`, 127); const n = a.filter((v) => !v.startsWith("+") && !v.startsWith("-"))[0]; const ip = resolve(m, n); if (!m.dnsRun.length) return E(";; connection timed out; no servers could be reached"); return R(`Server:\t\t${m.dnsRun[0]}\nAddress:\t${m.dnsRun[0]}#53\n\n` + (ip && ip !== "NXDOMAIN" && ip !== "repo" ? `Name:\t${n}\nAddress: ${ip}\n` : ip === "repo" ? `Non-authoritative answer:\nName:\t${n}\nAddress: 203.0.113.80\n` : `** server can't find ${n}: NXDOMAIN\n`)); });
def("getent", (x, a) => { if (a[0] === "hosts") { const ip = resolve(x.m, a[1]); return ip && ip !== "NXDOMAIN" ? R(`${ip === "repo" ? "203.0.113.80" : ip}     ${a[1]}\n`) : R("", "", 2); } if (a[0] === "passwd") return R(readF(x.m, "/etc/passwd")); if (a[0] === "group") return R(readF(x.m, "/etc/group")); return E("使用法: getent hosts 名前"); });

// ---------- firewalld ----------
def("firewall-cmd", (x, a) => {
  const m = x.m; const perm = a.includes("--permanent"); const z = perm ? m.fw.perm : m.fw.run;
  if (a.includes("--state")) return SVCactive(m, "firewalld") ? R("running\n") : E("not running", 252);
  if (!SVCactive(m, "firewalld")) return E("FirewallD is not running", 252);
  const get = (k) => { const i = a.findIndex((v) => v.startsWith(k + "=")); if (i >= 0) return a[i].slice(k.length + 1); const j = a.indexOf(k); return j >= 0 ? a[j + 1] : null; };
  const changing = a.some((v) => /^--(add|remove)-/.test(v)) || a.includes("--reload") || a.includes("--runtime-to-permanent");
  if (changing) { const nr = needRoot(x, "firewall-cmd"); if (nr) return E("Authorization failed.\n（sudo を付けてください）"); }
  const zone = get("--zone") || "public";
  if (zone !== "public") return E(`Error: INVALID_ZONE: ${zone}（演習環境では public ゾーンだけを扱います）`);
  if (a.includes("--reload")) { m.fw.run = clone(m.fw.perm); m.track.fwReload = true; return R("success\n"); }
  if (a.includes("--runtime-to-permanent")) { m.fw.perm = clone(m.fw.run); return R("success\n"); }
  if (a.includes("--get-default-zone")) return R("public\n");
  if (a.includes("--get-active-zones")) return R(`public\n  interfaces: ${Object.keys(m.ipRun).join(" ")}\n`);
  if (a.includes("--get-services")) return R(Object.keys(FW_SVC).join(" ") + " ftp ldap ldaps nfs samba smtp snmp syslog\n");
  if (a.includes("--list-services")) return R(z.services.join(" ") + "\n");
  if (a.includes("--list-ports")) return R(z.ports.join(" ") + "\n");
  if (a.includes("--list-rich-rules")) return R(z.rich.join("\n") + (z.rich.length ? "\n" : ""));
  if (a.includes("--list-all")) return R(`public (active)\n  target: default\n  icmp-block-inversion: no\n  interfaces: ${Object.keys(m.ipRun).join(" ")}\n  sources: \n  services: ${z.services.join(" ")}\n  ports: ${z.ports.join(" ")}\n  protocols: \n  forward: yes\n  masquerade: no\n  forward-ports: \n  source-ports: \n  icmp-blocks: \n  rich rules: ${z.rich.map((r) => "\n\t" + r).join("")}\n`);
  let out = "", warn = "";
  for (const v of a) {
    let mm;
    if ((mm = v.match(/^--(add|remove)-service=(.+)$/)) || ((mm = v.match(/^--(add|remove)-service$/)) && (mm = [v, mm[1], a[a.indexOf(v) + 1]]))) {
      const s = mm[2]; if (!FW_SVC[s] && !["ftp", "ldap", "nfs", "samba", "smtp", "snmp", "syslog"].includes(s)) return E(`Error: INVALID_SERVICE: ${s}`);
      if (mm[1] === "add") { if (z.services.includes(s)) warn += `Warning: ALREADY_ENABLED: ${s}\n`; else z.services.push(s); } else { if (!z.services.includes(s)) warn += `Warning: NOT_ENABLED: ${s}\n`; z.services = z.services.filter((q) => q !== s); }
      out = "success\n";
    } else if ((mm = v.match(/^--(add|remove)-port=(\d+(?:-\d+)?\/(tcp|udp))$/))) { if (mm[1] === "add") { if (!z.ports.includes(mm[2])) z.ports.push(mm[2]); } else z.ports = z.ports.filter((q) => q !== mm[2]); out = "success\n"; }
    else if ((mm = v.match(/^--(add|remove)-rich-rule=(.+)$/))) { const r = mm[2].replace(/^['"]|['"]$/g, ""); if (!/^rule /.test(r)) return E(`Error: INVALID_RULE: ${r}`); if (mm[1] === "add") { if (!z.rich.includes(r)) z.rich.push(r); } else z.rich = z.rich.filter((q) => q !== r); out = "success\n"; }
  }
  if (!out) return E("使用法: firewall-cmd [--permanent] --add-service=http | --list-all | --reload");
  return R(out, warn, 0);
});

// ---------- SELinux ----------
def("getenforce", (x) => R(x.m.selinux[0].toUpperCase() + x.m.selinux.slice(1) + "\n"));
def("setenforce", (x, a) => { const nr = needRoot(x, "setenforce"); if (nr) return nr; if (x.m.selinux === "disabled") return E("setenforce: SELinux is disabled"); x.m.selinux = /^(1|enforcing)$/i.test(a[0]) ? "enforcing" : "permissive"; return R("", x.m.selinux === "permissive" ? "（一時的に Permissive にしました。原因を確かめたら必ず setenforce 1 で戻します）\n" : "", 0); });
def("sestatus", (x) => R(`SELinux status:                 ${x.m.selinux === "disabled" ? "disabled" : "enabled"}\nSELinuxfs mount:                /sys/fs/selinux\nLoaded policy name:             targeted\nCurrent mode:                   ${x.m.selinux}\nMode from config file:          ${((readF(x.m, "/etc/selinux/config") || "").match(/^SELINUX=(\w+)/m) || [, "enforcing"])[1]}\n`));
def("restorecon", (x, a) => { const nr = needRoot(x, "restorecon"); if (nr) return nr; const m = x.m; const rec = a.some((v) => /^-\w*R/.test(v)); const vv = a.some((v) => /^-\w*v/.test(v)); let out = ""; for (const t of a.filter((v) => !v.startsWith("-"))) { const p = normPath(m.cwd, t, home(m, x.user)); for (const k of Object.keys(m.fs).filter((k) => k === p || (rec && k.startsWith(p + "/")))) { const nc = defCtx(m, k); if (m.fs[k].ctx !== nc) { if (vv) out += `Relabeled ${k} from unconfined_u:object_r:${m.fs[k].ctx}:s0 to unconfined_u:object_r:${nc}:s0\n`; m.fs[k].ctx = nc; } } } return R(out); });
def("chcon", (x, a) => { const nr = needRoot(x, "chcon"); if (nr) return nr; const ti = a.indexOf("-t"); const t = a[ti + 1]; for (const f of a.filter((v, i) => !v.startsWith("-") && i !== ti + 1)) { const p = normPath(x.m.cwd, f, home(x.m, x.user)); if (x.m.fs[p]) x.m.fs[p].ctx = t; } return R("", "（chcon の変更は restorecon で元に戻ります。恒久的にするなら semanage fcontext）\n", 0); });
def("semanage", (x, a) => { if (!x.m.pkgs.includes("policycoreutils-python-utils")) return E("-bash: semanage: コマンドが見つかりません（dnf install policycoreutils-python-utils）", 127); const nr = needRoot(x, "semanage"); if (nr) return nr; if (a[0] === "fcontext" && a.includes("-a")) { const t = a[a.indexOf("-t") + 1]; const re = a[a.length - 1]; x.m.fcontext.push({ re: re.replace(/\(\/\.\*\)\?$/, "(/.*)?"), t }); return R(); } if (a[0] === "fcontext" && a.includes("-l")) return R(x.m.fcontext.map((r) => `${r.re}    all files    system_u:object_r:${r.t}:s0`).join("\n") + "\n"); if (a[0] === "port") return R("（ポートのラベル追加。例: semanage port -a -t http_port_t -p tcp 8080）\n"); return E("使用法: semanage fcontext -a -t 型 '正規表現'"); });
def("getsebool", (x, a) => { const k = a.filter((v) => !v.startsWith("-"))[0]; if (a.includes("-a")) return R(Object.entries(x.m.boolsRun).map(([b, v]) => `${b} --> ${v ? "on" : "off"}`).join("\n") + "\nhttpd_can_network_connect --> off\nhttpd_enable_homedirs --> off\n"); if (!(k in x.m.boolsRun)) return E(`getsebool: SELinux boolean ${k} が存在しません`); return R(`${k} --> ${x.m.boolsRun[k] ? "on" : "off"}\n`); });
def("setsebool", (x, a) => { const nr = needRoot(x, "setsebool"); if (nr) return nr; const P = a.includes("-P"); const [k, v] = a.filter((q) => !q.startsWith("-")); if (!(k in x.m.boolsRun)) return E(`Boolean ${k} is not defined`); const on = /^(on|1|true)$/.test(v); x.m.boolsRun[k] = on; if (P) x.m.bools[k] = on; return R("", P ? "" : "（-P を付けないと再起動で元に戻ります）\n", 0); });
def("ausearch", (x, a) => { const nr = needRoot(x, "ausearch"); if (nr) return nr; const L = x.m.avc || []; return L.length ? R("----\n" + L.slice(-5).join("\n----\n") + "\n") : R("<no matches>\n", "", 1); });
def("sealert", (x) => R((x.m.avc || []).length ? "SELinux is preventing /usr/sbin/httpd from read access on the file.\n\n*****  Plugin restorecon (99.5 confidence) suggests   ************************\nIf you want to fix the label, you can run restorecon on the file.\n  # /sbin/restorecon -v /var/www/html/index.html\n" : "（アラートはありません）\n"));

// ---------- 権限 ----------
def("chmod", (x, a) => {
  const m = x.m; const pos = a.filter((v) => !/^-[Rv]+$/.test(v)); const mode = pos[0]; const rec = a.includes("-R");
  for (const f of pos.slice(1)) {
    const p = normPath(m.cwd, f, home(m, x.user)); const n = m.fs[p]; if (!n) return E(`chmod: '${f}' にアクセスできません: そのようなファイルやディレクトリはありません`);
    if (!isRoot(x) && n.u !== x.user) return E(`chmod: '${f}' の権限を変更しています: 許可されていない操作です`);
    const targets = rec ? Object.keys(m.fs).filter((k) => k === p || k.startsWith(p + "/")) : [p];
    for (const k of targets) {
      const nn = m.fs[k];
      if (/^[0-7]{3,4}$/.test(mode)) nn.mode = mode;
      else { const mm = mode.match(/^([ugoa]*)([+-=])([rwx]+)$/); if (!mm) return E(`chmod: 無効なモード: '${mode}'`); let d = String(nn.mode).slice(-3).split("").map(Number); const who = mm[1] || "a"; const bits = (mm[3].includes("r") ? 4 : 0) + (mm[3].includes("w") ? 2 : 0) + (mm[3].includes("x") ? 1 : 0); [["u", 0], ["g", 1], ["o", 2]].forEach(([w, i]) => { if (who.includes(w) || who.includes("a")) d[i] = mm[2] === "+" ? d[i] | bits : mm[2] === "-" ? d[i] & ~bits : bits; }); nn.mode = d.join(""); }
    }
  }
  return R();
});
def("chown", (x, a) => { const nr = needRoot(x, "chown"); if (nr) return E("chown: 所有者の変更: 許可されていない操作です"); const pos = a.filter((v) => v !== "-R"); const [u, g] = pos[0].split(/[:.]/); const m = x.m; for (const f of pos.slice(1)) { const p = normPath(m.cwd, f, home(m, x.user)); if (!m.fs[p]) return E(`chown: '${f}' にアクセスできません: そのようなファイルやディレクトリはありません`); for (const k of a.includes("-R") ? Object.keys(m.fs).filter((k) => k === p || k.startsWith(p + "/")) : [p]) { if (u) m.fs[k].u = u; if (g !== undefined) m.fs[k].g = g || u; } } return R(); });
def("find", (x, a) => { const m = x.m; const base = normPath(m.cwd, a[0] && !a[0].startsWith("-") ? a[0] : ".", home(m, x.user)); const ni = a.indexOf("-name"); const pat = ni >= 0 ? a[ni + 1] : "*"; const re = new RegExp("^" + pat.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$"); const sz = a.indexOf("-size"); return R(Object.keys(m.fs).filter((k) => (k === base || k.startsWith(base === "/" ? "/" : base + "/")) && re.test(baseOf(k)) && (sz < 0 || (m.fs[k].size && m.fs[k].size > 1))).sort().join("\n") + "\n"); });

// ---------- ストレージ ----------
function lsblkRows(m) {
  const rows = [];
  for (const [d, b] of Object.entries(m.blk)) {
    rows.push({ name: d, size: b.size, type: "disk", mnt: mntOfDev(m, "/dev/" + d) });
    if (m.lvm.pvs["/dev/" + d]) for (const [k, lv] of Object.entries(m.lvm.lvs).filter(([k]) => k.split("/")[0] === m.lvm.pvs["/dev/" + d].vg)) rows.push({ name: "└─" + k.replace("/", "-"), size: lv.size, type: "lvm", mnt: mntOfDev(m, "/dev/mapper/" + k.replace("/", "-")) });
    b.parts.forEach((p, i) => {
      const last = i === b.parts.length - 1;
      rows.push({ name: (last ? "└─" : "├─") + p.name, size: p.size, type: "part", mnt: mntOfDev(m, "/dev/" + p.name) });
      const pv = m.lvm.pvs["/dev/" + p.name];
      if (pv) { const lvs = Object.entries(m.lvm.lvs).filter(([k]) => k.split("/")[0] === pv.vg); lvs.forEach(([k, lv], j) => rows.push({ name: (last ? "  " : "│ ") + (j === lvs.length - 1 ? "└─" : "├─") + k.replace("/", "-"), size: lv.size, type: "lvm", mnt: mntOfDev(m, "/dev/mapper/" + k.replace("/", "-")) })); }
    });
  }
  return rows;
}
function mntOfDev(m, dev) { const x = m.mounts.find((q) => q.dev === dev); return x ? x.mnt : ""; }
def("lsblk", (x, a) => { const m = x.m; let t = "NAME            MAJ:MIN RM   SIZE RO TYPE MOUNTPOINTS\n"; if (a.includes("-f")) { t = "NAME            FSTYPE      UUID                                 MOUNTPOINTS\n"; for (const r of lsblkRows(m)) { const dev = r.type === "lvm" ? "/dev/mapper/" + r.name.replace(/^[│└├─ ]+/, "") : "/dev/" + r.name.replace(/^[│└├─ ]+/, ""); const f = m.fsys[dev]; t += `${r.name.padEnd(15)} ${(f ? f.type : m.lvm.pvs[dev] ? "LVM2_member" : "").padEnd(11)} ${(f ? f.uuid : "").padEnd(36)} ${r.mnt}\n`; } return R(t); } for (const r of lsblkRows(m)) t += `${r.name.padEnd(15)} ${r.type === "disk" ? "  8:0" : r.type === "part" ? "  8:1" : "253:0"}    0 ${gib(r.size).padStart(6)}  0 ${r.type.padEnd(4)} ${r.mnt}\n`; return R(t); });
def("blkid", (x, a) => { const m = x.m; const tgt = a.filter((v) => !v.startsWith("-") && !["UUID", "value"].includes(v))[0]; const val = a.includes("-o") && a[a.indexOf("-o") + 1] === "value"; let devs = Object.keys(m.fsys); if (tgt) { const c = canonDev(tgt); devs = devs.filter((d) => d === c); if (!devs.length) return R("", "", 2); } if (val) return R(devs.map((d) => m.fsys[d].uuid).join("\n") + "\n"); const pvl = tgt ? [] : Object.keys(m.lvm.pvs).map((p) => `${p}: UUID="${hex(6)}-${hex(4)}-${hex(4)}" TYPE="LVM2_member"`); return R([...devs.map((d) => `${d}: UUID="${m.fsys[d].uuid}" TYPE="${m.fsys[d].type}"`), ...pvl].join("\n") + "\n"); });
def("fdisk", (x, a) => { if (!a.includes("-l")) return E("演習環境では fdisk の対話操作は扱いません。fdisk -l で確認、LVM は pvcreate から始めます"); const m = x.m; return R(Object.entries(m.blk).map(([d, b]) => `ディスク /dev/${d}: ${gib(b.size)}iB, ${Math.round(b.size * 1073741824)} バイト\nディスクモデル: ${b.model}\nディスクラベルのタイプ: ${b.parts.length ? "gpt" : "（なし）"}\n` + (b.parts.length ? "\nデバイス     サイズ タイプ\n" + b.parts.map((p) => `/dev/${p.name}  ${gib(p.size).padStart(6)} ${p.lvm ? "Linux LVM" : p.name.endsWith("1") ? "EFI システム" : "Linux ファイルシステム"}`).join("\n") + "\n" : "")).join("\n")); });
def("pvcreate", (x, a) => { const nr = needRoot(x, "pvcreate"); if (nr) return nr; const m = x.m; let out = ""; for (const d of a.filter((v) => !v.startsWith("-"))) { if (!devExists(m, d)) return E(`  No device found for ${d}.`, 5); if (m.lvm.pvs[d]) return E(`  Can't initialize physical volume "${d}" of volume group "${m.lvm.pvs[d].vg}" without -ff`, 5); const disk = m.blk[d.slice(5)]; if (disk && disk.parts.length) return E(`  Cannot use ${d}: device is partitioned`, 5); if (m.fsys[d]) return E(`  Cannot use ${d}: device already has a filesystem (${m.fsys[d].type}). 本当に上書きするなら wipefs`); m.lvm.pvs[d] = { vg: null, size: devSize(m, d) }; out += `  Physical volume "${d}" successfully created.\n`; } return R(out); });
def("pvs", (x) => R("  PV         VG     Fmt  Attr PSize    PFree\n" + Object.entries(x.m.lvm.pvs).map(([p, v]) => `  ${p.padEnd(10)} ${(v.vg || "").padEnd(6)} lvm2 a--  ${gib(v.size).padStart(7)} ${gib(v.vg ? Math.max(0, vgSize(x.m, v.vg) - vgUsed(x.m, v.vg)) * (v.size / vgSize(x.m, v.vg)) : v.size).padStart(7)}`).join("\n") + "\n"));
def("pvdisplay", (x) => CMD.pvs(x, []));
def("vgcreate", (x, a) => { const nr = needRoot(x, "vgcreate"); if (nr) return nr; const m = x.m; const [vg, ...pvs] = a.filter((v) => !v.startsWith("-")); if (!vg || !pvs.length) return E("  使用法: vgcreate VG名 PV..."); if (m.lvm.vgs[vg]) return E(`  A volume group called ${vg} already exists.`, 5); for (const p of pvs) { if (!m.lvm.pvs[p]) { if (devExists(m, p)) { m.lvm.pvs[p] = { vg: null, size: devSize(m, p) }; } else return E(`  No device found for ${p}.`, 5); } if (m.lvm.pvs[p].vg) return E(`  Physical volume '${p}' is already in volume group '${m.lvm.pvs[p].vg}'`, 5); } pvs.forEach((p) => (m.lvm.pvs[p].vg = vg)); m.lvm.vgs[vg] = { pvs }; return R(`  Volume group "${vg}" successfully created\n`); });
def("vgextend", (x, a) => { const nr = needRoot(x, "vgextend"); if (nr) return nr; const m = x.m; const [vg, ...pvs] = a; if (!m.lvm.vgs[vg]) return E(`  Volume group "${vg}" not found`, 5); for (const p of pvs) { if (!m.lvm.pvs[p]) { if (!devExists(m, p)) return E(`  No device found for ${p}.`, 5); m.lvm.pvs[p] = { vg: null, size: devSize(m, p) }; } m.lvm.pvs[p].vg = vg; m.lvm.vgs[vg].pvs.push(p); } return R(`  Volume group "${vg}" successfully extended\n`); });
def("vgs vgdisplay", (x) => R("  VG     #PV #LV #SN Attr   VSize    VFree\n" + Object.entries(x.m.lvm.vgs).map(([v, o]) => `  ${v.padEnd(6)} ${String(o.pvs.length).padStart(3)} ${String(Object.keys(x.m.lvm.lvs).filter((k) => k.startsWith(v + "/")).length).padStart(3)}   0 wz--n- ${gib(vgSize(x.m, v)).padStart(7)} ${gib(vgSize(x.m, v) - vgUsed(x.m, v)).padStart(7)}`).join("\n") + "\n"));
function parseSize(s, free) { if (!s) return null; const mm = s.match(/^\+?(\d+(?:\.\d+)?)([KMGT]?)$/i); if (mm) return +mm[1] * { "": 1 / 1024, K: 1 / 1048576, M: 1 / 1024, G: 1, T: 1024 }[mm[2].toUpperCase()]; const pf = s.match(/^\+?(\d+)%FREE$/i); if (pf) return free * (+pf[1] / 100); return null; }
def("lvcreate", (x, a) => {
  const nr = needRoot(x, "lvcreate"); if (nr) return nr; const m = x.m;
  const n = a[a.indexOf("-n") + 1]; const L = a.includes("-L") ? a[a.indexOf("-L") + 1] : null; const l = a.includes("-l") ? a[a.indexOf("-l") + 1] : null;
  const vg = a.filter((v, i) => !v.startsWith("-") && !["-n", "-L", "-l"].includes(a[i - 1]))[0];
  if (!vg || !m.lvm.vgs[vg]) return E(`  Volume group "${vg || ""}" not found`, 5);
  if (!n || a.indexOf("-n") < 0) return E("  例）lvcreate -n datalv -l 100%FREE datavg");
  if (m.lvm.lvs[vg + "/" + n]) return E(`  Logical Volume "${n}" already exists in volume group "${vg}"`, 5);
  const free = vgSize(m, vg) - vgUsed(m, vg); const size = L ? parseSize(L) : parseSize(l, free);
  if (!size) return E("  サイズを -L 10G か -l 100%FREE で指定してください", 3);
  if (size > free + 1e-6) return E(`  Volume group "${vg}" has insufficient free space (${gib(free)} free, ${gib(size)} required).`, 5);
  m.lvm.lvs[vg + "/" + n] = { size }; return R(`  Logical volume "${n}" created.\n`);
});
def("lvs lvdisplay lvscan", (x) => R("  LV     VG     Attr       LSize\n" + Object.entries(x.m.lvm.lvs).map(([k, v]) => `  ${k.split("/")[1].padEnd(6)} ${k.split("/")[0].padEnd(6)} -wi-ao---- ${gib(v.size).padStart(7)}`).join("\n") + "\n"));
def("lvextend", (x, a) => {
  const nr = needRoot(x, "lvextend"); if (nr) return nr; const m = x.m;
  const dev = a.filter((v, i) => !v.startsWith("-") && !["-L", "-l"].includes(a[i - 1]))[0]; const k = lvKey(dev || "");
  if (!k || !m.lvm.lvs[k]) return E(`  Failed to find logical volume "${dev}"`, 5);
  const vg = k.split("/")[0]; const free = vgSize(m, vg) - vgUsed(m, vg);
  const Ls = a.includes("-L") ? a[a.indexOf("-L") + 1] : null; const ls = a.includes("-l") ? a[a.indexOf("-l") + 1] : null;
  let add = Ls ? (Ls.startsWith("+") ? parseSize(Ls) : parseSize(Ls) - m.lvm.lvs[k].size) : ls ? parseSize(ls, free) : null;
  if (!add || add <= 0) return E("  例）lvextend -r -L +20G /dev/rl/var", 3);
  if (add > free + 1e-6) return E(`  Insufficient free space: ${gib(add)} required, but only ${gib(free)} available`, 5);
  m.lvm.lvs[k].size += add;
  let t = `  Size of logical volume ${k} changed to ${gib(m.lvm.lvs[k].size)}.\n  Logical volume ${k} successfully resized.\n`;
  const d = "/dev/mapper/" + k.replace("/", "-");
  if (a.some((v) => /^-\w*r/.test(v)) && m.fsys[d]) { m.fsys[d].size = m.lvm.lvs[k].size; t += `meta-data=${d}  isize=512    agcount=4\ndata blocks changed（ファイルシステムも拡張しました）\n`; }
  else if (m.fsys[d]) t += "（ファイルシステムはまだ元の大きさです。xfs_growfs でマウントポイントを指定して広げます）\n";
  return R(t);
});
def("xfs_growfs resize2fs", (x, a) => { const nr = needRoot(x, "xfs_growfs"); if (nr) return nr; const m = x.m; const t = a.filter((v) => !v.startsWith("-"))[0]; const mo = m.mounts.find((q) => q.mnt === t || q.dev === canonDev(t)); if (!mo) return E(`xfs_growfs: ${t} is not a mounted XFS filesystem`); const k = lvKey(mo.dev); if (k) m.fsys[mo.dev].size = m.lvm.lvs[k].size; return R(`data blocks changed（${mo.mnt} を ${gib(m.fsys[mo.dev].size)} に広げました）\n`); });
def("mkfs.xfs mkfs.ext4 mkfs", (x, a, s, nm) => {
  const nr = needRoot(x, "mkfs"); if (nr) return nr; const m = x.m;
  let type = "xfs"; const ti = a.indexOf("-t"); if (ti >= 0) type = a[ti + 1];
  const dev = a.filter((v, i) => !v.startsWith("-") && a[i - 1] !== "-t")[0];
  if (!dev) return E("使用法: mkfs.xfs デバイス");
  if (!devExists(m, dev)) return E(`Error accessing specified device ${dev}: No such file or directory`);
  const c = canonDev(dev);
  if (m.lvm.pvs[dev]) return E(`mkfs.xfs: ${dev} は LVM の PV として使われています。lvcreate で作った LV（/dev/VG名/LV名）を指定します`);
  if (m.mounts.some((q) => q.dev === c)) return E(`mkfs.xfs: ${dev} contains a mounted filesystem`);
  if (m.fsys[c] && !a.includes("-f")) return E(`mkfs.xfs: ${dev} appears to contain an existing filesystem (${m.fsys[c].type}).\nmkfs.xfs: Use the -f option to force overwrite.`);
  m.fsys[c] = { type: type === "ext4" ? "ext4" : "xfs", uuid: uuid(), size: devSize(m, dev), used: 0.25 };
  return R(`meta-data=${dev}       isize=512    agcount=4, agsize=${Math.round(devSize(m, dev) * 65536)} blks\ndata     =                       bsize=4096   blocks=${Math.round(devSize(m, dev) * 262144)}, imaxpct=25\nlog      =internal log           bsize=4096   blocks=16384, version=2\nDiscarding blocks...Done.\n`);
});
CMD["mkfs.ext4"] = (x, a) => CMD["mkfs.xfs"](x, ["-t", "ext4", ...a]);
def("mount", (x, a) => {
  const m = x.m;
  if (!a.length) return R(m.mounts.filter((q) => q.type !== "swap").map((q) => `${q.dev} on ${q.mnt} type ${q.type} (rw,relatime,seclabel)`).join("\n") + "\n");
  const nr = needRoot(x, "mount"); if (nr) return E("mount: マウントは root だけができます");
  if (a.includes("-a")) { const errs = doMountAll(m); m.track.mountA = { boot: m.boot, ok: !errs.length }; const hint = (readF(m, "/etc/fstab") || "") !== m.fstabRef ? "mount: (hint) your fstab has been modified, but systemd still uses\n       the old version; use 'systemctl daemon-reload' to reload.\n" : ""; return errs.length ? E(errs.join("\n") + "\n" + hint) : R("", hint, 0); }
  if (a.includes("-o") && /remount/.test(a[a.indexOf("-o") + 1] || "")) return R();
  const pos = a.filter((v, i) => !v.startsWith("-") && a[i - 1] !== "-t" && a[i - 1] !== "-o");
  if (pos[0] && /:/.test(pos[0])) return E("mount: NFS は演習環境では扱いません（例として mount -t nfs nas01:/export /mnt を覚えておきます）");
  if (pos.length === 1) { const ent = parseFstab(m).find((e) => e.mnt === pos[0] || e.spec === pos[0]); if (!ent) return E(`mount: ${pos[0]}: fstab に見つかりません`); const errs = doMountAll(m); return errs.length ? E(errs.join("\n")) : R(); }
  const [dev, mnt] = pos; const d = resolveFsDev(m, dev);
  if (!devExists(m, dev) && !d) return E(`mount: ${mnt}: special device ${dev} does not exist.`, 32);
  if (!d) return E(`mount: ${mnt}: wrong fs type, bad option, bad superblock on ${dev}, missing codepage or helper program, or other error.\n（ファイルシステムがありません。先に mkfs.xfs を実行します）`, 32);
  const mp = normPath(m.cwd, mnt, home(m, x.user)); if (!m.fs[mp]) return E(`mount: ${mp}: マウントポイントが存在しません。`, 32);
  if (m.mounts.some((q) => q.mnt === mp)) return E(`mount: ${mp}: ${dev} はすでにマウントされています`, 32);
  m.mounts.push({ dev: d, mnt: mp, type: m.fsys[d].type }); return R();
});
def("umount", (x, a) => { const nr = needRoot(x, "umount"); if (nr) return nr; const m = x.m; const t = a[0]; const i = m.mounts.findIndex((q) => q.mnt === t || q.dev === canonDev(t || "")); if (i < 0) return E(`umount: ${t}: マウントされていません。`, 32); if (["/", "/var", "/boot"].includes(m.mounts[i].mnt)) return E(`umount: ${t}: target is busy.`, 32); if (m.cwd.startsWith(m.mounts[i].mnt + "/") || m.cwd === m.mounts[i].mnt) return E(`umount: ${t}: target is busy.（今いるディレクトリから出てください）`, 32); m.mounts.splice(i, 1); return R(); });
def("findmnt", (x, a) => { const m = x.m; const t = a.filter((v) => !v.startsWith("-"))[0]; const L = m.mounts.filter((q) => q.type !== "swap" && (!t || q.mnt === t)); if (t && !L.length) return R("", "", 1); return R("TARGET     SOURCE                       FSTYPE OPTIONS\n" + L.map((q) => `${q.mnt.padEnd(10)} ${q.dev.padEnd(28)} ${q.type.padEnd(6)} rw,relatime,seclabel`).join("\n") + "\n"); });
def("df", (x, a) => { const m = x.m; const h = a.some((v) => /h/.test(v)); const tgt = a.filter((v) => !v.startsWith("-"))[0]; let L = m.mounts.filter((q) => q.type !== "swap" && q.type !== "vfat" || (q.type === "vfat")); if (tgt) { const mp = mountOf(m, normPath(m.cwd, tgt, home(m, x.user))); L = L.filter((q) => q.mnt === mp); } let t = (a.includes("-i") ? "ファイルシス           Iノード  I使用  I残り I使用% マウント位置\n" : "ファイルシス                サイズ  使用  残り 使用% マウント位置\n") + "devtmpfs                       4.0M     0  4.0M    0% /dev\ntmpfs                           31G     0   31G    0% /dev/shm\n"; for (const q of L) { const f = m.fsys[q.dev]; const sz = f.size; const u = Math.min(mountUsage(m, q.mnt), sz); const pct = Math.round((u / sz) * 100); t += a.includes("-i") ? `${q.dev.padEnd(26)} ${String(Math.round(sz * 524288)).padStart(9)} ${String(Math.round(u * 2000)).padStart(6)} ${String(Math.round((sz - u) * 524288)).padStart(6)} ${String(Math.min(99, Math.round(pct / 10))).padStart(4)}% ${q.mnt}\n` : `${q.dev.padEnd(26)} ${(h ? gib(sz) : Math.round(sz * 1048576)).toString().padStart(6)} ${(h ? gib(u) : Math.round(u * 1048576)).toString().padStart(5)} ${(h ? gib(sz - u) : Math.round((sz - u) * 1048576)).toString().padStart(5)} ${String(pct).padStart(4)}% ${q.mnt}\n`; } return R(t); });
def("du", (x, a) => {
  const m = x.m; const targets = a.filter((v) => !v.startsWith("-")); if (!targets.length) targets.push(".");
  let t = "";
  for (const tg of targets) {
    const p = normPath(m.cwd, tg, home(m, x.user)); if (!m.fs[p]) { t += `du: '${tg}' にアクセスできません: そのようなファイルやディレクトリはありません\n`; continue; }
    if (!isRoot(x) && (p.startsWith("/root") || p.startsWith("/var/log"))) { t += `du: ディレクトリ '${tg}' を読み込めません: 許可がありません\n`; continue; }
    let sz = 0; for (const [k, n] of Object.entries(m.fs)) if ((k === p || k.startsWith(p === "/" ? "/" : p + "/")) && n.t === "f") sz += n.size || (n.c || "").length / 1073741824;
    if (p === "/usr") sz += 2.1; if (p === "/var/lib") sz += 0.3;
    t += `${gib(Math.max(sz, 0.000004)).padEnd(7)} ${tg}\n`;
  }
  return R(t);
});
def("truncate", (x, a) => { const m = x.m; const f = a.filter((v, i) => !v.startsWith("-") && a[i - 1] !== "-s")[0]; const p = normPath(m.cwd, f, home(m, x.user)); if (!canWrite(m, x.user, p)) return E(`truncate: '${f}' を開けません: 許可がありません`); if (!m.fs[p]) wfile(m, p, ""); m.fs[p].c = ""; delete m.fs[p].size; return R(); });
def("lsof", (x, a) => { const nr = needRoot(x, "lsof"); if (nr) return nr; const m = x.m; let t = "COMMAND    PID   USER   FD   TYPE DEVICE    SIZE/OFF NODE NAME\n"; for (const h of m.held) if (SVCactive(m, h.proc)) t += `${h.proc.padEnd(10)} ${String(m.svc[h.proc].pid).padStart(5)} root    3w   REG  253,2 ${String(Math.round(h.size * 1073741824)).padStart(12)} 4211 ${h.path} (deleted)\n`; for (const [k, n] of Object.entries(m.fs)) if (n.held && SVCactive(m, n.held)) t += `${n.held.padEnd(10)} ${String(m.svc[n.held].pid).padStart(5)} root    3w   REG  253,2 ${String(Math.round((n.size || 0) * 1073741824)).padStart(12)} 4211 ${k}\n`; return R(t); });
def("swapon", (x) => R("NAME      TYPE      SIZE USED PRIO\n" + x.m.mounts.filter((q) => q.type === "swap").map((q) => `${q.dev} partition ${gib(x.m.fsys[q.dev].size)}   0B   -2`).join("\n") + "\n"));
def("wipefs", (x, a) => { const nr = needRoot(x, "wipefs"); if (nr) return nr; const d = a.filter((v) => !v.startsWith("-"))[0]; const c = canonDev(d || ""); if (x.m.mounts.some((q) => q.dev === c)) return E(`wipefs: error: ${d}: probing initialization failed: デバイスまたはリソースがビジー状態です`); delete x.m.fsys[c]; return R(`${d}: シグネチャを消去しました\n`); });

// ---------- 編集 ----------
def("vi vim nano view", (x, a) => {
  const m = x.m; const f = a.filter((v) => !v.startsWith("-") && !v.startsWith("+"))[0]; if (!f) return E("編集するファイル名を指定してください（例: vi /etc/chrony.conf）");
  const p = normPath(m.cwd, f, home(m, x.user));
  if (m.fs[p] && m.fs[p].t === "d") return E(`"${f}" はディレクトリです`);
  if (p in DYN) return E(`${f}: 演習環境ではこのファイルは直接編集できません（useradd / passwd / nmcli などで変更します）`);
  if (!canRead(m, x.user, p)) return E(`"${f}" [許可がありません]`);
  if (m.fs[p] && m.fs[p].size) return E(`"${f}" は ${gib(m.fs[p].size)}B の大きなファイルなのでエディタで開けません`);
  return { o: "", c: 0, editor: { path: p, text: readF(m, p) || "", ro: !canWrite(m, x.user, p), user: x.user, isNew: !m.fs[p] } };
});
function saveEditor(m, ed, text) {
  if (ed.ro) return "書き込み権限がありません（sudo vi ... で開き直します）";
  if (!m.fs[parentOf(ed.path)]) return `ディレクトリ ${parentOf(ed.path)} がありません`;
  wfile(m, ed.path, text.endsWith("\n") || !text ? text : text + "\n", ed.isNew ? { u: ed.user, g: ed.user === "root" ? "root" : ed.user } : {});
  return null;
}
def("sed", (x, a, stdin) => {
  const m = x.m; const inplace = a.some((v) => /^-i/.test(v)); const pos = a.filter((v) => !/^-[ie]$/.test(v) && !/^-i/.test(v));
  const expr = pos[0]; const files = pos.slice(1);
  const mm = (expr || "").match(/^s(.)(.*?)\1(.*?)\1([gi]*)$/); if (!mm) return E("sed: 演習環境では s/置換前/置換後/g の形だけ使えます");
  const bre = mm[2].replace(/\\\?/g, "?").replace(/\\\+/g, "+").replace(/\\\(/g, "(").replace(/\\\)/g, ")").replace(/\\\|/g, "|").replace(/\\\{/g, "{").replace(/\\\}/g, "}");
  let re; try { re = new RegExp(bre, (mm[4].includes("g") ? "g" : "") + (mm[4].includes("i") ? "i" : "") + "m"); } catch { return E("sed: 正規表現が正しくありません"); }
  const repl = mm[3].replace(/\\(\d)/g, "$$$1").replace(/&/g, "$$&");
  if (!files.length) return R((stdin || "").split("\n").map((l) => l.replace(new RegExp(re.source, re.flags.replace("m", "")), repl)).join("\n"));
  let out = "";
  for (const f of files) {
    const p = normPath(m.cwd, f, home(m, x.user)); const c = readF(m, p); if (c == null) return E(`sed: ${f} を読み込めません: そのようなファイルやディレクトリはありません`);
    const nc = c.split("\n").map((l) => l.replace(new RegExp(re.source, re.flags.replace("m", "")), repl)).join("\n");
    if (inplace) { if (!canWrite(m, x.user, p)) return E(`sed: ${f}: 許可がありません`); wfile(m, p, nc); } else out += nc;
  }
  return R(out);
});
