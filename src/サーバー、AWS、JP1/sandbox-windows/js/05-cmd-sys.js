// ===== コマンド（OS・ネットワーク・サービス・ファイル・表示の整形） =====
const str = (v) => (Array.isArray(v) ? v.map(str).join(",") : v == null ? "" : typeof v === "object" ? v.DistinguishedName || v._str || v.Name || "" : String(v));
const NIC_DESC = "Microsoft Hyper-V Network Adapter";
const winDate = (t) => { const x = jst(t); return `${x.y}/${pad2(x.mo)}/${pad2(x.d)} ${x.h}:${pad2(x.mi)}:${pad2(x.s)}`; };
function nicOf(m, a, cmd) {
  const al = a.InterfaceAlias, ix = a.InterfaceIndex;
  if (al !== undefined && !["ethernet", "イーサネット"].includes(nk(str(al)))) fail(cmd, `'InterfaceAlias' プロパティが '${str(al)}' と等しい MSFT_NetIPInterface オブジェクトが見つかりません。Get-NetAdapter で名前を確認してください。`, `ObjectNotFound: (${str(al)}:String) [${cmd}], CimJobException`, "CmdletizationQuery_NotFound_InterfaceAlias," + cmd);
  if (ix !== undefined && +ix !== m.nic.idx) fail(cmd, `'InterfaceIndex' プロパティが '${ix}' と等しい MSFT_NetIPInterface オブジェクトが見つかりません。`, `ObjectNotFound: (${ix}:UInt32) [${cmd}], CimJobException`, "CmdletizationQuery_NotFound_InterfaceIndex," + cmd);
  if (al === undefined && ix === undefined && cmd !== "Get") fail(cmd, "InterfaceAlias か InterfaceIndex を指定してください（例: -InterfaceAlias Ethernet）。", "InvalidArgument: (:) [], ParameterBindingException", "AmbiguousParameterSet," + cmd);
  return m.nic;
}
const ipObj = (m) => ({ _t: "ip", IPAddress: m.nic.ip, InterfaceIndex: m.nic.idx, InterfaceAlias: "Ethernet", AddressFamily: "IPv4", Type: "Unicast", PrefixLength: m.nic.pfx, PrefixOrigin: m.nic.apipa ? "WellKnown" : m.nic.dhcp ? "Dhcp" : "Manual", SuffixOrigin: m.nic.apipa ? "Link" : m.nic.dhcp ? "Dhcp" : "Manual", AddressState: m.nic.dup ? "Duplicate" : m.nic.apipa ? "Tentative" : "Preferred", ValidLifetime: "Infinite ([TimeSpan]::MaxValue)", PreferredLifetime: "Infinite ([TimeSpan]::MaxValue)", SkipAsSource: false, PolicyStore: "ActiveStore" });
VIEWS.ip = { fmt: "list" };

// ---- ヘルプ・画面 ----
def("Get-Help", { alias: ["help", "man"], pos: ["Name"], params: ["Name"], sw: ["Examples", "Full"], grp: "基本", syn: "Get-Help [[-Name] <コマンド名>]",
  run(m, a) {
    if (a.Name) { const sp = lookupCmd(a.Name); if (!sp || !cmdAvail(m, sp)) return `Get-Help : '${a.Name}' のヘルプが見つかりません（このサンドボックスにないコマンドか、モジュールが入っていません）。\n`; return `\n名前\n    ${sp.name}\n\n構文\n    ${sp.syn || sp.name}\n${sp.alias ? `\n別名\n    ${sp.alias.join(", ")}\n` : ""}${sp.note ? `\n説明\n    ${sp.note}\n` : ""}\n`; }
    const g = {}; for (const sp of Object.values(PS)) { if (!cmdAvail(m, sp) || sp.hidden) continue; (g[sp.grp || "その他"] = g[sp.grp || "その他"] || []).push(sp.name); }
    return "\nこのサンドボックスで使えるコマンド（help <コマンド名> で構文を表示。Tab で補完できます）\n\n" + Object.entries(g).map(([k, v]) => `■ ${k}\n  ${v.sort().join("  ")}`).join("\n\n") + "\n\n入っていない役割のコマンド（Get-ADUser など）は、その管理ツールを入れると使えるようになります。\n";
  } });
def("Clear-Host", { alias: ["cls", "clear"], grp: "基本", run: () => ({ clear: true, text: "" }) });
def("hostname", { raw: true, grp: "基本", run: (m) => m.name + "\n" });
def("whoami", { raw: true, grp: "基本", syn: "whoami [/upn | /groups]",
  run(m, args) {
    const who = termUser(m).toLowerCase(); const f = nk(args[0] || "");
    if (f === "/upn") { if (m.kind === "client" && m.sess && !m.sess.local) { const u = S.ad.objs[m.sess.guid]; if (u && u.upn) return u.upn + "\n"; } nfail("エラー: 現在のログオン ユーザーはドメイン ユーザーではないため、ユーザー プリンシパル名 (UPN) を取得できません。"); }
    if (f === "/groups") {
      const tok = m.kind === "client" ? (m.sess && !m.sess.local ? m.sess.tok : ["everyone", "users", ...(m.sess && m.sess.admin ? ["administrators"] : [])]) : [...termToken(m)];
      const rows = tok.filter((k) => k !== nk(m.sess ? m.sess.user : "administrator")).map((k) => { const g = S.ad && adObjs().find((o) => o.cls === "group" && nk(o.sam) === k); const n = g ? (g.builtin ? "BUILTIN\\" : LAB.nb + "\\") + g.sam : WK[k] || k; return [n, g ? (g.builtin ? "エイリアス" : "グループ") : "既知のグループ", g ? g.sid : k === "everyone" ? "S-1-1-0" : k === "authenticated users" ? "S-1-5-11" : "", "固定グループ, 既定で有効, 有効なグループ"]; });
      const w = [Math.max(16, ...rows.map((r) => wcw(r[0]))), 14, Math.max(12, ...rows.map((r) => r[2].length))];
      return `\nグループ情報\n-----------------\n\n${padW("グループ名", w[0])} ${padW("種類", w[1])} ${padW("SID", w[2])} 属性\n${"=".repeat(w[0])} ${"=".repeat(w[1])} ${"=".repeat(w[2])} ${"=".repeat(30)}\n` + rows.map((r) => `${padW(r[0], w[0])} ${padW(r[1], w[1])} ${padW(r[2], w[2])} ${r[3]}`).join("\n") + "\n";
    }
    return who + "\n";
  } });
def("Get-Date", { grp: "基本", run(m) { const t = jst(localTime(m)); return `\n${t.y}年${t.mo}月${t.d}日 ${t.h}:${pad2(t.mi)}:${pad2(t.s)}\n\n`; } });
def("Write-Output", { alias: ["echo", "Write-Host"], rest: true, params: ["InputObject", "ForegroundColor"], pos: ["InputObject"], grp: "基本", run(m, a) { return [str(a.InputObject), ...(a._rest || []).map(str)].filter((x) => x !== "").join(" ") + "\n"; } });
def("systeminfo", { raw: true, grp: "基本", run(m) {
  const c = compObj(m); const loc = m.dom ? locateDc(m) : null;
  return `\nホスト名:               ${m.name}\nOS 名:                  Microsoft ${m.os}\nOS バージョン:          10.0.${m.build} N/A ビルド ${m.build}\nOS 構成:               ${isDc(m) ? "プライマリ ドメイン コントローラー" : m.kind === "server" ? (m.dom ? "メンバー サーバー" : "スタンドアロン サーバー") : m.dom ? "メンバー ワークステーション" : "スタンドアロン ワークステーション"}\nドメイン:               ${m.dom || "WORKGROUP"}\nログオン サーバー:       \\\\${loc && loc.ok ? loc.dc.name : m.name}\nネットワーク カード:     1 NIC(s) インストール済みです。\n                        [01]: ${NIC_DESC}\n                              IP アドレス\n                              [01]: ${m.nic.ip}\n${c ? "" : ""}`;
} });

// ---- ネットワーク ----
def("ipconfig", { raw: true, grp: "ネットワーク", syn: "ipconfig [/all | /release | /renew | /flushdns | /registerdns]",
  run(m, args) {
    const f = nk(args[0] || ""); const n = m.nic;
    if (f === "/release") { if (!n.dhcp) nfail("\nWindows IP 構成\n\n操作は失敗しました。アダプターで DHCP が有効になっていません。"); n.ip = ""; n.ddns = []; n.gw = ""; n.apipa = true; return "\nWindows IP 構成\n\n（アドレスを解放しました）\n"; }
    if (f === "/renew") { if (!n.dhcp) nfail("\nWindows IP 構成\n\nイーサネット アダプター Ethernet の更新中にエラーが発生しました: アダプターで DHCP が有効になっていません。"); const ok = dhcpRequest(m); if (m.dom) dnsRegister(m); if (!ok) return { text: "\nWindows IP 構成\n\n", err: "イーサネット アダプター Ethernet の更新中にエラーが発生しました: DHCP サーバーに接続できません。要求はタイムアウトしました。\n" }; }
    if (f === "/flushdns") return "\nWindows IP 構成\n\nDNS リゾルバー キャッシュは正常にフラッシュされました。\n";
    if (f === "/registerdns") { setTimeout(() => {}, 0); const ok = dnsRegister(m); return "\nWindows IP 構成\n\nこのコンピューターのすべてのアダプターの DHCP リースの更新と、DNS 名の再登録が開始されました。15 分以内に、エラーがイベント ビューアーに表示されます。\n" + (ok ? "" : ""); }
    const dns = dnsServersOf(m);
    let o = "\nWindows IP 構成\n\n";
    if (f === "/all") o += `   ホスト名. . . . . . . . . . . . . . .: ${m.name}\n   プライマリ DNS サフィックス . . . . .: ${m.dom || ""}\n   ノード タイプ . . . . . . . . . . . .: ハイブリッド\n   IP ルーティング有効 . . . . . . . . .: いいえ\n   WINS プロキシ有効 . . . . . . . . . .: いいえ\n${suffixesOf(m).length ? `   DNS サフィックス検索一覧. . . . . . .: ${suffixesOf(m).join("\n                                          ")}\n` : ""}\n`;
    o += `イーサネット アダプター Ethernet:\n\n   接続固有の DNS サフィックス . . . . .: ${n.suffix}\n`;
    if (f === "/all") o += `   説明. . . . . . . . . . . . . . . . .: ${NIC_DESC}\n   物理アドレス. . . . . . . . . . . . .: ${n.mac}\n   DHCP 有効 . . . . . . . . . . . . . .: ${n.dhcp ? "はい" : "いいえ"}\n   自動構成有効. . . . . . . . . . . . .: はい\n`;
    if (n.ip) o += `   ${n.apipa ? "自動構成 IPv4 アドレス. . . . . . . ." : "IPv4 アドレス . . . . . . . . . . . ."}: ${n.ip}${f === "/all" ? (n.dup ? "(重複)" : "(優先)") : ""}\n   サブネット マスク . . . . . . . . . .: ${pfx2mask(n.pfx)}\n`;
    if (f === "/all" && n.dhcp && !n.apipa) o += `   リース取得. . . . . . . . . . . . . .: ${fmtT(S.clock - 600e3)}\n   リースの有効期限. . . . . . . . . . .: ${fmtT(S.clock + 8 * 86400e3)}\n`;
    o += `   デフォルト ゲートウェイ . . . . . . .: ${n.gw}\n`;
    if (f === "/all") { if (n.dhcp && !n.apipa) o += `   DHCP サーバー . . . . . . . . . . . .: ${n.dhcpSrv}\n`; o += `   DNS サーバー. . . . . . . . . . . . .: ${dns.length ? dns.join("\n                                          ") : ""}\n   NetBIOS over TCP/IP . . . . . . . . .: 有効\n`; }
    return o;
  } });
def("ping", { raw: true, grp: "ネットワーク", syn: "ping <名前または IP> [-n 回数]",
  run(m, args) {
    const t = args.find((x) => !x.startsWith("-") && !/^\d+$/.test(x)) || ""; const nIx = args.findIndex((x) => nk(x) === "-n"); const cnt = Math.min(10, nIx >= 0 ? +args[nIx + 1] || 4 : 4);
    if (!t) nfail("使用法: ping [-n 回数] 宛先");
    const r = resolveName(m, t); if (!r.ok || !r.ip) nfail(`ping 要求ではホスト ${t} が見つかりませんでした。ホスト名を確認してもう一度実行してください。`);
    const ok = ping(m, r.ip).ok;
    const head = validIp(t) ? `${t} に ping を送信しています 32 バイトのデータ:` : `${r.fqdn} [${r.ip}]に ping を送信しています 32 バイトのデータ:`;
    const lines = Array.from({ length: cnt }, () => (ok ? `${r.ip} からの応答: バイト数 =32 時間 <1ms TTL=128` : "要求がタイムアウトしました。"));
    return `\n${head}\n${lines.join("\n")}\n\n${r.ip} の ping 統計:\n    パケット数: 送信 = ${cnt}、受信 = ${ok ? cnt : 0}、損失 = ${ok ? 0 : cnt} (${ok ? 0 : 100}% の損失)、\n${ok ? "ラウンド トリップの概算時間 (ミリ秒):\n    最小 = 0ms、最大 = 1ms、平均 = 0ms\n" : ""}`;
  } });
function ptrName(m, server, ip) { if (!S.ad) return null; const r = dnsAsk(m, server, ip.split(".").reverse().join(".") + ".in-addr.arpa", "PTR"); return r.ans ? r.ans[0].data : null; }
def("nslookup", { raw: true, grp: "ネットワーク", syn: "nslookup <名前> [DNS サーバー]",
  run(m, args) {
    const name = args[0]; const sv = args[1] || dnsServersOf(m)[0];
    if (!sv) nfail("*** 既定のサーバーを使用できません: No response from server\n既定のサーバー:  UnKnown\nAddress:  127.0.0.1");
    const sn = ptrName(m, sv, sv) || "UnKnown";
    let o = `サーバー:  ${sn}\nAddress:  ${sv}\n\n`;
    if (!name) return o + "（このサンドボックスでは対話モードは使えません。nslookup <名前> で調べます）\n";
    const ip = validIp(name);
    const cands = ip ? [name.split(".").reverse().join(".") + ".in-addr.arpa"] : name.includes(".") ? [name] : [...suffixesOf(m).map((s) => `${name}.${s}`), name];
    for (const c of cands) {
      const r = dnsAsk(m, sv, c, ip ? "PTR" : "A");
      if (r.to) return { text: `DNS request timed out.\n    timeout was 2 seconds.\nサーバー:  UnKnown\nAddress:  ${sv}\n\n`, err: `*** 要求は UnKnown にタイムアウトしました\n` };
      if (r.ans) return o + (r.fwd ? "権限のない回答:\n" : "") + (ip ? `名前:    ${r.ans[0].data}\nAddress:  ${name}\n` : `名前:    ${c}\nAddress:  ${r.ans.map((x) => x.data).join("\n          ")}\n`) + "\n";
      if (r.sf) return { text: o, err: `*** ${sn} が ${name} を見つけられません: Server failed\n` };
    }
    return { text: o, err: `*** ${sn} が ${name} を見つけられません: Non-existent domain\n` };
  } });
VIEWS.dnsA = { fmt: "table", props: ["Name", "Type", "TTL", "Section", "IPAddress"] };
VIEWS.dnsSRV = { fmt: "table", props: ["Name", "Type", "TTL", "Section", "NameTarget", "Priority", "Weight", "Port"] };
VIEWS.dnsPTR = { fmt: "table", props: ["Name", "Type", "TTL", "Section", "NameHost"] };
def("Resolve-DnsName", { pos: ["Name", "Type"], params: ["Name", "Type", "Server"], sw: ["DnsOnly", "NoHostsFile"], grp: "ネットワーク", syn: "Resolve-DnsName [-Name] <名前> [[-Type] A|SRV|PTR] [-Server <DNS サーバー>]",
  run(m, a, ctx) {
    const name = str(a.Name), type = (str(a.Type) || "A").toUpperCase(); if (!name) fail("Resolve-DnsName", "名前を指定してください。");
    let r;
    if (a.Server) { const cands = name.includes(".") || validIp(name) ? [validIp(name) ? name.split(".").reverse().join(".") + ".in-addr.arpa" : name] : suffixesOf(m).map((s) => `${name}.${s}`); r = { ok: false, err: "nx" }; for (const c of cands) { const x = dnsAsk(m, str(a.Server), c, validIp(name) ? "PTR" : type); if (x.to) { r = { ok: false, err: "to" }; break; } if (x.ans) { r = { ok: true, ans: x.ans }; break; } r = { ok: false, err: x.sf ? "sf" : "nx" }; } }
    else if (validIp(name)) { const sv = dnsServersOf(m)[0]; const x = sv ? dnsAsk(m, sv, name.split(".").reverse().join(".") + ".in-addr.arpa", "PTR") : { to: true }; r = x.ans ? { ok: true, ans: x.ans } : { ok: false, err: x.to ? "to" : "nx" }; }
    else r = resolveName(m, name, type);
    if (!r.ok) fail("Resolve-DnsName", `${name} : ${r.err === "to" || r.err === "noserver" ? "この操作はタイムアウト期間が経過したため戻りました" : r.err === "sf" ? "DNS サーバーの障害です" : r.err === "empty" ? "DNS 名にレコードがありません" : "DNS 名が存在しません"}`, `${r.err === "nx" ? "ResourceUnavailable" : "OperationTimeout"}: (${name}:String) [Resolve-DnsName], Win32Exception`, `${r.err === "nx" ? "DNS_ERROR_RCODE_NAME_ERROR,9003" : "ERROR_TIMEOUT,1460"},Microsoft.DnsClient.Commands.ResolveDnsName`);
    if (type === "SRV" && /^_ldap\._tcp\.dc\._msdcs\./i.test(name)) ctx.mark("srv");
    ctx.mark("resolve:" + nk(name));
    return r.ans.map((x) => x.type === "SRV" ? { _t: "dnsSRV", Name: x.name, Type: "SRV", TTL: x.ttl || 600, Section: "Answer", NameTarget: x.data.t, Priority: x.data.pr, Weight: x.data.w, Port: x.data.p }
      : x.type === "PTR" ? { _t: "dnsPTR", Name: x.name, Type: "PTR", TTL: x.ttl || 1200, Section: "Answer", NameHost: x.data }
      : { _t: "dnsA", Name: x.name || nk(name), Type: "A", TTL: x.ttl || 1200, Section: "Answer", IPAddress: x.data });
  } });
def("Test-NetConnection", { alias: ["tnc"], pos: ["ComputerName"], params: ["ComputerName", "Port", "CommonTCPPort"], sw: ["InformationLevel"], grp: "ネットワーク", syn: "Test-NetConnection [-ComputerName] <名前> [-Port <番号>]",
  run(m, a, ctx) {
    const host = str(a.ComputerName) || "internetbeacon.msedge.net"; let port = a.Port !== undefined ? +a.Port : { rdp: 3389, smb: 445, http: 80, winrm: 5985 }[nk(a.CommonTCPPort)] ;
    const r = resolveName(m, host);
    if (!r.ok || !r.ip) { ctx.warn(`名前解決に失敗しました: ${host}`); return [{ _t: "tnc", ComputerName: host, RemoteAddress: "", InterfaceAlias: "Ethernet", SourceAddress: m.nic.ip, PingSucceeded: false }]; }
    const base = { _t: "tnc", ComputerName: host, RemoteAddress: r.ip };
    if (port === undefined) { const ok = ping(m, r.ip).ok; if (!ok) ctx.warn(`Ping to ${r.ip} failed with status: TimedOut`); return [{ ...base, InterfaceAlias: "Ethernet", SourceAddress: m.nic.ip, PingSucceeded: ok, PingReplyDetails_RTT: ok ? "0 ms" : "" }]; }
    const c = tcp(m, r.ip, port); if (!c.ok) ctx.warn(`TCP connect to (${r.ip} : ${port}) failed`);
    ctx.mark(`tnc:${nk(host)}:${port}:${c.ok ? 1 : 0}`);
    return [{ ...base, RemotePort: port, InterfaceAlias: "Ethernet", SourceAddress: m.nic.ip, TcpTestSucceeded: c.ok }];
  } });
VIEWS.tnc = { fmt: "list" };
VIEWS.nad = { fmt: "table", props: ["Name", "InterfaceDescription", "ifIndex", "Status", "MacAddress", "LinkSpeed"] };
def("Get-NetAdapter", { pos: ["Name"], params: ["Name"], grp: "ネットワーク", run: (m) => [{ _t: "nad", Name: "Ethernet", InterfaceDescription: NIC_DESC, ifIndex: m.nic.idx, Status: "Up", MacAddress: m.nic.mac, LinkSpeed: "10 Gbps" }] });
def("Get-NetIPAddress", { params: ["AddressFamily", "InterfaceAlias", "InterfaceIndex", "IPAddress"], grp: "ネットワーク", run(m) { return m.nic.ip ? [ipObj(m), { _t: "ip", IPAddress: "127.0.0.1", InterfaceIndex: 1, InterfaceAlias: "Loopback Pseudo-Interface 1", AddressFamily: "IPv4", Type: "Unicast", PrefixLength: 8, PrefixOrigin: "WellKnown", SuffixOrigin: "WellKnown", AddressState: "Preferred", PolicyStore: "ActiveStore" }] : []; } });
def("Get-NetIPConfiguration", { params: ["InterfaceAlias", "InterfaceIndex"], sw: ["All", "Detailed"], grp: "ネットワーク", run(m) { return [{ _t: "ipc", InterfaceAlias: "Ethernet", InterfaceIndex: m.nic.idx, InterfaceDescription: NIC_DESC, NetProfile_Name: m.dom && locateDc(m).ok ? m.dom : "識別されていないネットワーク", IPv4Address: m.nic.ip, IPv4DefaultGateway: m.nic.gw, DNSServer: dnsServersOf(m).join("\n") }]; } });
VIEWS.ipc = { fmt: "list", props: ["InterfaceAlias", "InterfaceIndex", "InterfaceDescription", "NetProfile_Name", "IPv4Address", "IPv4DefaultGateway", "DNSServer"] };
def("New-NetIPAddress", { params: ["InterfaceAlias", "InterfaceIndex", "IPAddress", "PrefixLength", "DefaultGateway", "AddressFamily"], admin: true, grp: "ネットワーク", syn: "New-NetIPAddress -InterfaceAlias Ethernet -IPAddress <IP> -PrefixLength <24 など> [-DefaultGateway <ゲートウェイ>]",
  run(m, a) {
    const n = nicOf(m, a, "New-NetIPAddress"); const ip = str(a.IPAddress), p = +a.PrefixLength;
    if (!validIp(ip)) fail("New-NetIPAddress", `IPAddress '${ip}' は有効な IP アドレスではありません。`, "InvalidArgument: (:) [New-NetIPAddress], ParameterBindingValidationException", "ParameterArgumentValidationError,New-NetIPAddress");
    if (!(p >= 1 && p <= 32)) fail("New-NetIPAddress", "PrefixLength には 1 から 32 の値を指定してください。");
    if (!n.dhcp && n.ip && n.ip !== ip) fail("New-NetIPAddress", "インスタンス MSFT_NetIPAddress は既に存在します（いまの IP アドレスを Remove-NetIPAddress で消してから付け直すか、Set-NetIPAddress を使います）。", `InvalidArgument: (MSFT_NetIPAddress:ROOT/StandardCimv2/MSFT_NetIPAddress) [New-NetIPAddress], CimException`, "Windows System Error 87,New-NetIPAddress");
    if (a.DefaultGateway && n.gw && !n.dhcp) fail("New-NetIPAddress", "インスタンス MSFT_NetRoute は既に存在します（既定のゲートウェイが設定済みです）。", "InvalidArgument: (MSFT_NetRoute:ROOT/StandardCimv2/MSFT_NetRoute) [New-NetIPAddress], CimException", "Windows System Error 87,New-NetIPAddress");
    const dupe = Object.values(S.m).some((o) => o !== m && o.power && o.nic.ip === ip);
    Object.assign(n, { dhcp: false, ip, pfx: p, apipa: false, dhcpSrv: "", ddns: [], suffix: "", dup: dupe }); if (a.DefaultGateway !== undefined) n.gw = str(a.DefaultGateway); else if (n.dhcp) n.gw = "";
    if (m.dom) dnsRegister(m);
    return [ipObj(m)];
  } });
def("Set-NetIPAddress", { params: ["InterfaceAlias", "InterfaceIndex", "IPAddress", "PrefixLength"], admin: true, grp: "ネットワーク", run(m, a) { const n = nicOf(m, a, "Set-NetIPAddress"); if (a.PrefixLength) n.pfx = +a.PrefixLength; if (a.IPAddress && validIp(str(a.IPAddress))) n.ip = str(a.IPAddress); return ""; } });
def("Remove-NetIPAddress", { params: ["InterfaceAlias", "InterfaceIndex", "IPAddress", "AddressFamily"], admin: true, grp: "ネットワーク", run(m, a, ctx) { const n = nicOf(m, a, "Remove-NetIPAddress"); if (!ctx.confirm(`MSFT_NetIPAddress (IPAddress = "${n.ip}")`, "削除")) return ""; n.ip = ""; n.dup = false; return ""; } });
def("Remove-NetRoute", { params: ["InterfaceAlias", "InterfaceIndex", "DestinationPrefix", "NextHop"], admin: true, grp: "ネットワーク", run(m, a, ctx) { const n = nicOf(m, a, "Remove-NetRoute"); if (!ctx.confirm(`MSFT_NetRoute (DestinationPrefix = "0.0.0.0/0", NextHop = "${n.gw}")`, "削除")) return ""; n.gw = ""; return ""; } });
def("Set-NetIPInterface", { params: ["InterfaceAlias", "InterfaceIndex", "Dhcp", "AddressFamily"], admin: true, grp: "ネットワーク", syn: "Set-NetIPInterface -InterfaceAlias Ethernet -Dhcp Enabled", run(m, a) { const n = nicOf(m, a, "Set-NetIPInterface"); if (nk(a.Dhcp) === "enabled") { n.dhcp = true; n.gw = ""; dhcpRequest(m); } else if (nk(a.Dhcp) === "disabled") n.dhcp = false; return ""; } });
def("Set-DnsClientServerAddress", { params: ["InterfaceAlias", "InterfaceIndex", "ServerAddresses"], sw: ["ResetServerAddresses"], admin: true, grp: "ネットワーク", syn: "Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses <DNS1>,<DNS2>  /  -ResetServerAddresses",
  run(m, a) {
    const n = nicOf(m, a, "Set-DnsClientServerAddress");
    if (a.ResetServerAddresses) { n.dns = []; return ""; }
    const L = arr(a.ServerAddresses); if (!L.length) fail("Set-DnsClientServerAddress", "ServerAddresses か ResetServerAddresses を指定してください。");
    for (const x of L) if (!validIp(x)) fail("Set-DnsClientServerAddress", `ServerAddresses の値 '${x}' は有効な IP アドレスではありません。`, "InvalidArgument: (:) [Set-DnsClientServerAddress], CimException", "Windows System Error 87,Set-DnsClientServerAddress");
    n.dns = L; if (m.dom) dnsRegister(m); return "";
  } });
def("Get-DnsClientServerAddress", { params: ["InterfaceAlias", "InterfaceIndex", "AddressFamily"], grp: "ネットワーク", run(m) { return [{ _t: "dcs", InterfaceAlias: "Ethernet", "Interface Index": m.nic.idx, "Address Family": "IPv4", ServerAddresses: "{" + dnsServersOf(m).join(", ") + "}" }]; } });
VIEWS.dcs = { fmt: "table", props: ["InterfaceAlias", "Interface Index", "Address Family", "ServerAddresses"] };
def("Clear-DnsClientCache", { grp: "ネットワーク", run: () => "" });
def("Register-DnsClient", { grp: "ネットワーク", run(m) { dnsRegister(m); return ""; } });

// ---- コンピューター名・再起動 ----
const nameOk = (n) => /^[A-Za-z0-9-]{1,15}$/.test(n) && !/^\d+$/.test(n);
def("Rename-Computer", { pos: ["NewName"], params: ["NewName", "DomainCredential", "LocalCredential", "ComputerName"], sw: ["Restart", "Force", "PassThru"], admin: true, grp: "コンピューター", syn: "Rename-Computer [-NewName] <新しい名前> [-Restart]",
  run(m, a, ctx) {
    const nn = str(a.NewName); if (!nameOk(nn)) fail("Rename-Computer", `コンピューター名 '${nn}' は使えません。15 文字以内の英数字とハイフンで指定してください。`, "InvalidArgument: (:) [Rename-Computer], InvalidOperationException", "InvalidNewName,Microsoft.PowerShell.Commands.RenameComputerCommand");
    if (isDc(m)) fail("Rename-Computer", "ドメイン コントローラーの名前は、このコマンドでは変更しないでください（netdom computername を使う手順が必要です）。");
    if (nk(nn) === nk(m.name) && !m.newName) fail("Rename-Computer", `新しい名前が、いまのコンピューター名 '${m.name}' と同じです。`, "InvalidArgument: (" + m.name + ":String) [Rename-Computer], InvalidOperationException", "NewNameIsOldName,Microsoft.PowerShell.Commands.RenameComputerCommand");
    if (m.dom && !a.DomainCredential) fail("Rename-Computer", "ドメインに参加しているコンピューターの名前を変えるには、-DomainCredential でドメインの管理者を指定します。");
    m.newName = nn; m.needReboot = true;
    if (a.Restart) return { text: "", reboot: "rename" };
    ctx.warn(`変更は、コンピューター ${m.name} を再起動した後に有効になります。`); return "";
  } });
def("Restart-Computer", { params: ["ComputerName"], sw: ["Force", "Wait"], admin: true, grp: "コンピューター", run: () => ({ text: "", reboot: "restart" }) });
def("Stop-Computer", { params: ["ComputerName"], sw: ["Force"], admin: true, grp: "コンピューター", run: () => ({ text: "", reboot: "stop" }) });
def("shutdown", { raw: true, grp: "コンピューター", syn: "shutdown /r /t 0（再起動）  shutdown /s /t 0（電源を切る）", run(m, args) { if (!termIsAdmin(m)) nfail("アクセスが拒否されました。(5)"); const r = args.some((x) => nk(x) === "/r"), s2 = args.some((x) => nk(x) === "/s"); if (!r && !s2) return "使用法: shutdown [/r | /s] [/t 秒]\n"; return { text: "", reboot: r ? "restart" : "stop" }; } });

// ---- サービス ----
VIEWS.svc = { fmt: "table", props: ["Status", "Name", "DisplayName"] };
const svcObj = (m, n) => ({ _t: "svc", Status: m.svc[n].st, Name: n, DisplayName: SVCN[n] || n, StartType: m.svc[n].start });
function svcFind(m, names, cmd) { const L = arr(names); if (!L.length) return Object.keys(m.svc).sort((x, y) => nk(x) < nk(y) ? -1 : 1); return L.map((x) => { const k = Object.keys(m.svc).find((s) => nk(s) === nk(x) || nk(SVCN[s] || "") === nk(x)); if (!k) fail(cmd, `サービス名 '${x}' のサービスが見つかりません。`, `ObjectNotFound: (${x}:String) [${cmd}], ServiceCommandException`, `NoServiceFoundForGivenName,Microsoft.PowerShell.Commands.${cmd.replace("-", "")}Command`); return k; }); }
def("Get-Service", { alias: ["gsv"], pos: ["Name"], params: ["Name", "DisplayName"], grp: "サービス", run: (m, a, ctx) => { ctx.mark("gsv"); return svcFind(m, a.Name, "Get-Service").map((n) => svcObj(m, n)); } });
function svcChange(m, n, st, ctx, force) {
  if (st === "Stopped" && n === "NTDS" && !force) fail("Stop-Service", "サービス 'Active Directory Domain Services (NTDS)' には依存するサービスがあるため停止できません。Force フラグを設定した場合にのみ停止できます。", "InvalidOperation: (System.ServiceProcess.ServiceController:ServiceController) [Stop-Service], ServiceCommandException", "ServiceHasDependentServices,Microsoft.PowerShell.Commands.StopServiceCommand");
  if (st === "Running" && m.svc[n].start === "Disabled") fail("Start-Service", `サービス '${SVCN[n] || n} (${n})' を開始できません。スタートアップの種類が無効になっています。`, "OpenError: (System.ServiceProcess.ServiceController:ServiceController) [Start-Service], ServiceCommandException", "CouldNotStartService,Microsoft.PowerShell.Commands.StartServiceCommand");
  m.svc[n].st = st; if (n === "DNS" || n === "Netlogon" || n === "NTDS") replSync();
}
def("Start-Service", { req: ["Name"], pos: ["Name"], params: ["Name", "InputObject"], admin: true, pipe: "Name", grp: "サービス", run(m, a, ctx) { for (const n of svcFind(m, str((a.Name && a.Name.Name) || a.Name), "Start-Service")) svcChange(m, n, "Running", ctx); if (svcUp(m, "W32Time") && m.time.wasStopped) m.time.wasStopped = false; return ""; } });
def("Stop-Service", { req: ["Name"], pos: ["Name"], params: ["Name"], sw: ["Force"], admin: true, pipe: "Name", grp: "サービス", run(m, a, ctx) { for (const n of svcFind(m, str((a.Name && a.Name.Name) || a.Name), "Stop-Service")) svcChange(m, n, "Stopped", ctx, a.Force); return ""; } });
def("Restart-Service", { req: ["Name"], pos: ["Name"], params: ["Name"], sw: ["Force"], admin: true, pipe: "Name", grp: "サービス", run(m, a, ctx) { for (const n of svcFind(m, str((a.Name && a.Name.Name) || a.Name), "Restart-Service")) { svcChange(m, n, "Stopped", ctx, true); svcChange(m, n, "Running", ctx); } return ""; } });
def("Set-Service", { pos: ["Name"], params: ["Name", "StartupType", "Status"], admin: true, grp: "サービス", run(m, a) { for (const n of svcFind(m, str(a.Name), "Set-Service")) { if (a.StartupType) m.svc[n].start = { automatic: "Automatic", manual: "Manual", disabled: "Disabled" }[nk(a.StartupType)] || m.svc[n].start; if (a.Status) m.svc[n].st = nk(a.Status) === "running" ? "Running" : "Stopped"; } return ""; } });

// ---- 役割と機能 ----
VIEWS.feat = { fmt: "table", props: ["Display Name", "Name", "Install State"] };
VIEWS.featr = { fmt: "table", props: ["Success", "Restart Needed", "Exit Code", "Feature Result"] };
def("Get-WindowsFeature", { pos: ["Name"], params: ["Name"], mod: "srv", grp: "役割と機能", run(m, a) { const L = arr(a.Name).length ? Object.keys(FEAT).filter((f) => arr(a.Name).some((x) => new RegExp("^" + x.replace(/\*/g, ".*") + "$", "i").test(f))) : Object.keys(FEAT); return L.map((f) => ({ _t: "feat", "Display Name": `${m.feat[f] ? "[X]" : "[ ]"} ${FEAT[f]}`, Name: f, "Install State": m.feat[f] ? "Installed" : "Available" })); } });
def("Install-WindowsFeature", { alias: ["Add-WindowsFeature"], pos: ["Name"], params: ["Name", "ComputerName", "Source"], sw: ["IncludeManagementTools", "IncludeAllSubFeature", "Restart"], admin: true, mod: "srv", grp: "役割と機能", syn: "Install-WindowsFeature [-Name] <名前>[,<名前>] [-IncludeManagementTools]",
  run(m, a, ctx) {
    const L = arr(a.Name); if (!L.length) fail("Install-WindowsFeature", "Name を指定してください。");
    const add = [];
    for (const x of L) { const f = Object.keys(FEAT).find((k) => nk(k) === nk(x)); if (!f) fail("Install-WindowsFeature", `ArgumentNotValid: 役割、役割サービス、または機能の名前が無効です: '${x}'。名前が見つかりませんでした。`, `InvalidArgument: (${x}:String) [Install-WindowsFeature], Exception`, "NameDoesNotExist,Microsoft.Windows.ServerManager.Commands.AddWindowsFeatureCommand"); add.push(f, ...(FEAT_DEPS[f] || [])); if (a.IncludeManagementTools) for (const g of [f, ...(FEAT_DEPS[f] || [])]) add.push(...(FEAT_TOOLS[g] || [])); }
    const nw = [...new Set(add)].filter((f) => !m.feat[f]);
    for (const f of nw) m.feat[f] = true;
    if (nw.includes("DHCP")) svcSet(m, "DHCPServer", "Running", "Automatic");
    if (nw.includes("Windows-Server-Backup")) svcSet(m, "wbengine", "Stopped", "Manual");
    if (nw.includes("DNS")) svcSet(m, "DNS", "Running", "Automatic");
    if (nw.includes("AD-Domain-Services") && !isDc(m)) ctx.warn("この役割を入れただけでは、まだドメイン コントローラーではありません。Install-ADDSForest（新しいフォレスト）か Install-ADDSDomainController（既存のドメインに追加）で昇格します。");
    if (nw.includes("DHCP") && m.dom) ctx.warn("DHCP サーバーを AD で承認するまで（Add-DhcpServerInDC）、このサーバーはアドレスを配りません。");
    const hk = featHook(m, nw, ctx, a); if (hk) return hk;
    return { objs: [{ _t: "featr", Success: true, "Restart Needed": "No", "Exit Code": nw.length ? "Success" : "NoChangeNeeded", "Feature Result": nw.length ? "{" + nw.map((f) => FEAT[f]).join(", ") + "}" : "{}" }] };
  } });

// ---- 時刻（w32tm） ----
function timeSrc(m) {
  const t = m.time; if (!svcUp(m, "W32Time")) return null;
  if (t.type === "NTP") { const peer = String(t.peers).split(/[\s]+/)[0]; const ip = peer.split(",")[0]; const r = validIp(ip) ? { ok: true, ip } : resolveName(m, ip); return r.ok && r.ip && route(m, r.ip).ok && (r.ip === LAB.ntp) ? peer : "Local CMOS Clock"; }
  if (!m.dom) return "Local CMOS Clock";
  if (isDc(m) && S.ad.fsmo.pdc === m.id) return "Local CMOS Clock";
  if (isDc(m)) { const p = M(S.ad.fsmo.pdc); return p && p.power ? `${p.name}.${LAB.domain}` : "Local CMOS Clock"; }
  const l = locateDc(m); return l.ok ? `${l.dc.name}.${LAB.domain}` : "Local CMOS Clock";
}
def("w32tm", { raw: true, grp: "時刻", syn: 'w32tm /query /source | /status   w32tm /config /manualpeerlist:"<NTP>,0x8" /syncfromflags:manual /reliable:yes /update   w32tm /resync',
  run(m, args, ctx) {
    const has = (x) => args.some((y) => nk(y).startsWith(x)); const val = (x) => { const y = args.find((z) => nk(z).startsWith(x + ":")); return y ? y.slice(x.length + 1) : null; };
    if (!svcUp(m, "W32Time")) nfail("次のエラーが発生しました: サービスは開始されていません。 (0x80070426)");
    if (has("/query")) {
      const src = timeSrc(m); ctx.mark("w32tm:source");
      if (has("/source")) return src + "\n";
      if (has("/configuration")) return `[構成]\n\nType: ${m.time.type} (ローカル)\nNtpServer: ${m.time.type === "NTP" ? m.time.peers : "（使われていません）"}\nAnnounceFlags: ${m.time.reliable ? "5" : "10"} (ローカル)\n`;
      const st = src === "Local CMOS Clock" ? 1 : m.time.type === "NTP" ? 4 : isDc(m) ? 5 : 6;
      return `閏インジケーター: 0 (警告なし)\n階層: ${st} (二次参照 - (S)NTP で同期)\n精度: -23 (ティックごとに 119.209ns)\nルート遅延: 0.0011s\nルート分散: 0.0103s\n参照 ID: 0x0A1E0A7B\n最終正常同期時刻: ${winDate(S.clock - 300e3)}\nソース: ${src}\nポーリング間隔: 10 (1024s)\n`;
    }
    if (has("/config")) {
      if (!termIsAdmin(m)) nfail("次のエラーが発生しました: アクセスが拒否されました。 (0x80070005)");
      const peers = val("/manualpeerlist"), flags = val("/syncfromflags"), rel = val("/reliable");
      if (flags) m.time.type = nk(flags) === "domhier" ? "NT5DS" : nk(flags) === "manual" ? "NTP" : m.time.type;
      if (peers) m.time.peers = peers.replace(/^"|"$/g, "");
      if (rel) m.time.reliable = nk(rel) === "yes";
      if (!has("/update")) return "コマンドは正しく完了しました。\n（注意: /update を付けないと、サービスに設定が伝わりません）\n";
      m.time.applied = true; return "コマンドは正しく完了しました。\n";
    }
    if (has("/resync")) {
      const src = timeSrc(m);
      if (src === "Local CMOS Clock" && !(isDc(m) && S.ad.fsmo.pdc === m.id && m.time.type !== "NTP")) return { text: "再同期コマンドをローカル コンピューターに送信しています\n", err: "利用可能な時刻データがなかったため、コンピューターは再同期されませんでした。\n" };
      m.time.skew = 0; ctx.mark("w32tm:resync"); return "再同期コマンドをローカル コンピューターに送信しています\nコマンドは正しく完了しました。\n";
    }
    return "w32tm [/query /source | /query /status | /config ... | /resync]\n";
  } });

// ---- Windows ファイアウォール ----
function fwBuiltin(m) {
  const L = [{ Name: "FPS-SMB-In-TCP", DisplayName: "ファイルとプリンターの共有 (SMB 受信)", Enabled: listens(m, 445), Direction: "Inbound", Action: "Allow", ports: "445", sys: true }, { Name: "RemoteDesktop-UserMode-In-TCP", DisplayName: "リモート デスクトップ - ユーザー モード (TCP 受信)", Enabled: m.kind === "server", Direction: "Inbound", Action: "Allow", ports: "3389", sys: true }];
  if (isDc(m)) L.push({ Name: "ADDS-LDAP-TCP-In", DisplayName: "Active Directory ドメイン コントローラー - LDAP (TCP 受信)", Enabled: true, Direction: "Inbound", Action: "Allow", ports: "389", sys: true }, { Name: "ADDS-Kerberos-TCP-In", DisplayName: "Kerberos キー配布センター (TCP 受信)", Enabled: true, Direction: "Inbound", Action: "Allow", ports: "88", sys: true }, { Name: "ADDS-RPCEPMAP-TCP-In", DisplayName: "Active Directory ドメイン コントローラー (RPC-EPMAP)", Enabled: true, Direction: "Inbound", Action: "Allow", ports: "135", sys: true }, { Name: "ADDS-RPC-TCP-In", DisplayName: "Active Directory ドメイン コントローラー (RPC)", Enabled: true, Direction: "Inbound", Action: "Allow", ports: "49152-65535", sys: true }, { Name: "DNSSrv-TCP-In", DisplayName: "DNS (TCP 受信)", Enabled: svcUp(m, "DNS"), Direction: "Inbound", Action: "Allow", ports: "53", sys: true });
  return L;
}
const fwAll = (m) => [...fwBuiltin(m), ...m.fwRules.map((r) => ({ Name: r.name, DisplayName: r.disp, Enabled: r.en, Direction: r.dir, Action: r.act, ports: r.ports, ref: r }))];
VIEWS.fwr = { fmt: "list", props: ["Name", "DisplayName", "Enabled", "Profile", "Direction", "Action"] };
const fwObj = (r) => ({ _t: "fwr", Name: r.Name, DisplayName: r.DisplayName, Enabled: r.Enabled, Profile: "Any", Direction: r.Direction, Action: r.Action, _ports: r.ports, _ref: r.ref || null, _str: r.Name });
function fwSel(m, a, cmd, input) {
  let L = input && input.length ? input.map((x) => fwAll(m).find((r) => r.Name === (x.Name || x))).filter(Boolean) : fwAll(m);
  const pat = (v) => new RegExp("^" + String(v).replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$", "i");
  if (a.DisplayName) L = L.filter((r) => arr(a.DisplayName).some((x) => pat(x).test(r.DisplayName)));
  if (a.Name) L = L.filter((r) => arr(a.Name).some((x) => pat(x).test(r.Name)));
  if (a.Enabled !== undefined) L = L.filter((r) => String(r.Enabled) === String(truthy(a.Enabled) && nk(a.Enabled) !== "false"));
  if (a.Action) L = L.filter((r) => nk(r.Action) === nk(a.Action)); if (a.Direction) L = L.filter((r) => nk(r.Direction) === nk(a.Direction));
  if (!L.length && (a.DisplayName || a.Name)) fail(cmd, `'${str(a.DisplayName || a.Name)}' と等しい 'DisplayName' プロパティを持つ MSFT_NetFirewallRule オブジェクトが見つかりません。`, `ObjectNotFound: (${str(a.DisplayName || a.Name)}:String) [${cmd}], CimJobException`, "CmdletizationQuery_NotFound," + cmd);
  return L;
}
def("Get-NetFirewallRule", { pos: ["Name"], params: ["Name", "DisplayName", "Enabled", "Direction", "Action"], grp: "ファイアウォール", run: (m, a, c, input) => fwSel(m, a, "Get-NetFirewallRule", input).map(fwObj) });
def("Get-NetFirewallPortFilter", { consumes: true, params: ["AssociatedNetFirewallRule"], grp: "ファイアウォール", run(m, a, c, input) { return (input || []).filter((x) => x && x._t === "fwr").map((r) => ({ _t: "fwp", Protocol: "TCP", LocalPort: r._ports, RemotePort: "Any", IcmpType: "Any", DynamicTarget: "Any" })); } });
VIEWS.fwp = { fmt: "list" };
def("New-NetFirewallRule", { params: ["DisplayName", "Name", "Direction", "Protocol", "LocalPort", "Action", "Profile", "RemoteAddress"], admin: true, grp: "ファイアウォール", run(m, a) { const r = { name: str(a.Name) || "{" + guidStr() + "}", disp: str(a.DisplayName), dir: nk(a.Direction) === "outbound" ? "Outbound" : "Inbound", act: nk(a.Action) === "block" ? "Block" : "Allow", ports: str(a.LocalPort), en: true }; m.fwRules.push(r); replSync(); return [fwObj({ Name: r.name, DisplayName: r.disp, Enabled: true, Direction: r.dir, Action: r.act, ports: r.ports })]; } });
function fwMod(m, a, cmd, input, f) { const L = fwSel(m, a, cmd, input); for (const r of L) { if (r.sys && cmd === "Remove-NetFirewallRule") continue; if (r.ref || r._ref) f(r.ref || r._ref); } replSync(); return ""; }
def("Remove-NetFirewallRule", { pos: ["Name"], params: ["Name", "DisplayName"], admin: true, consumes: true, grp: "ファイアウォール", run(m, a, c, input) { const L = fwSel(m, a, "Remove-NetFirewallRule", input); m.fwRules = m.fwRules.filter((r) => !L.some((x) => x.ref === r || x.Name === r.name)); replSync(); return ""; } });
def("Disable-NetFirewallRule", { pos: ["Name"], params: ["Name", "DisplayName"], admin: true, consumes: true, grp: "ファイアウォール", run: (m, a, c, input) => fwMod(m, a, "Disable-NetFirewallRule", input, (r) => (r.en = false)) });
def("Enable-NetFirewallRule", { pos: ["Name"], params: ["Name", "DisplayName"], admin: true, consumes: true, grp: "ファイアウォール", run: (m, a, c, input) => fwMod(m, a, "Enable-NetFirewallRule", input, (r) => (r.en = true)) });
def("Get-NetFirewallProfile", { params: ["Name"], grp: "ファイアウォール", run: (m) => ["Domain", "Private", "Public"].map((n) => ({ _t: "fwprof", Name: n, Enabled: true, DefaultInboundAction: "NotConfigured", DefaultOutboundAction: "NotConfigured" })) });
VIEWS.fwprof = { fmt: "table", props: ["Name", "Enabled"] };

// ---- イベント ログ ----
VIEWS.ev = { fmt: "table", props: ["TimeCreated", "Id", "LevelDisplayName", "Message"] };
def("Get-WinEvent", { pos: ["LogName"], params: ["LogName", "FilterHashtable", "MaxEvents", "ComputerName"], grp: "イベント ログ", syn: "Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4740} [-MaxEvents 10]",
  run(m, a, ctx) {
    const h = a.FilterHashtable || {}; const log = str(getProp(h, "LogName") || a.LogName); const id = getProp(h, "Id");
    if (!log) fail("Get-WinEvent", "LogName か FilterHashtable を指定してください。");
    let L = m.events.filter((e) => nk(e.log) === nk(log) && (id === undefined || arr(id).map(Number).includes(e.id))).slice().reverse();
    if (a.MaxEvents) L = L.slice(0, +a.MaxEvents);
    if (!L.length) fail("Get-WinEvent", "指定された選択条件に一致するイベントが見つかりませんでした。", "ObjectNotFound: (:) [Get-WinEvent], Exception", "NoMatchingEventsFound,Microsoft.PowerShell.Commands.GetWinEventCommand");
    if (id) for (const x of arr(id).map(Number)) ctx.mark("ev" + x);
    return { objs: L.map((e) => ({ _t: "ev", TimeCreated: winDate(e.t), Id: e.id, LevelDisplayName: e.lvl, ProviderName: e.src, Message: e.msg })), text: `\n\n   ProviderName: ${L[0].src}\n` };
  } });

// ---- ファイル ----
VIEWS.fi = { fmt: "table", props: ["Mode", "LastWriteTime", "Length", "Name"] };
const fiObj = (k, e) => ({ _t: "fi", Mode: e.t === "d" ? "d-----" : "-a----", LastWriteTime: fmtT(e.mt || S.ad?.created || S.clock - 86400e3, { sec: false }).replace(" ", "     "), Length: e.t === "f" ? (e.c || "").length : "", Name: k.slice(k.lastIndexOf("\\") + 1) || k, FullName: k });
function resolvePathAny(m, p, write) {
  const s = str(p); if (s.startsWith("\\\\")) { const r = shareAccess(m, s, write, m.kind === "client" ? null : termToken(m)); if (!r.ok) fail("Get-ChildItem", r.msg.split("\n").pop() + (r.code === "denied" ? "" : ""), "PermissionDenied: (:) [], UnauthorizedAccessException", "ItemExistsUnauthorizedAccessError"); return r; }
  return { local: true, path: normWinPath(m, s || ".") };
}
def("Get-ChildItem", { alias: ["dir", "ls", "gci"], pos: ["Path"], params: ["Path", "Filter"], sw: ["Recurse", "Force", "Directory", "File"], grp: "ファイル",
  run(m, a) {
    const r = resolvePathAny(m, a.Path || ".");
    if (r.list) return { text: "\n" + r.list.map((s) => `\\\\${r.srv.name}\\${s.name}`).join("\n") + "\n" };
    const fsm = r.local ? m : r.srv; const p = r.local ? r.path : r.path; const k = fsKey(fsm, p);
    if (!k) fail("Get-ChildItem", `パス '${str(a.Path)}' が存在しないため検出できません。`, `ObjectNotFound: (${str(a.Path)}:String) [Get-ChildItem], ItemNotFoundException`, "PathNotFound,Microsoft.PowerShell.Commands.GetChildItemCommand");
    const L = listDir(fsm, k).map((x) => fiObj(x, fsm.fs[x]));
    return L.length ? { text: `\n\n    ディレクトリ: ${r.local ? k : str(a.Path)}\n\n`, objs: L } : "";
  } });
def("Set-Location", { alias: ["cd", "sl", "chdir"], pos: ["Path"], params: ["Path"], grp: "ファイル", run(m, a) { const p = normWinPath(m, str(a.Path) || "~"); const k = fsKey(m, p); if (str(a.Path) === "~" || !a.Path) { m.cwd = m.kind === "client" && m.sess ? `C:\\Users\\${m.sess.user}` : "C:\\Users\\Administrator"; return ""; } if (!k || m.fs[k].t !== "d") fail("Set-Location", `パス '${p}' が存在しないため検出できません。`, `ObjectNotFound: (${p}:String) [Set-Location], ItemNotFoundException`, "PathNotFound,Microsoft.PowerShell.Commands.SetLocationCommand"); m.cwd = k; return ""; } });
def("Get-Location", { alias: ["pwd"], grp: "ファイル", run: (m) => `\nPath\n----\n${m.cwd}\n\n` });
def("New-Item", { alias: ["ni"], pos: ["Path"], params: ["Path", "ItemType", "Name", "Value"], sw: ["Force"], grp: "ファイル", syn: "New-Item -Path <パス> -ItemType Directory | File",
  run(m, a) {
    let p = str(a.Path); if (a.Name) p = p.replace(/\\?$/, "\\") + str(a.Name);
    const dir = nk(a.ItemType || "file") === "directory";
    if (p.startsWith("\\\\")) {
      const par = p.slice(0, p.lastIndexOf("\\")); const r = shareAccess(m, par, true, m.kind === "client" ? null : termToken(m));
      if (!r.ok) fail("New-Item", `パス '${p}' へのアクセスが拒否されました。`, `PermissionDenied: (${p}:String) [New-Item], UnauthorizedAccessException`, "NewItemUnauthorizedAccessError,Microsoft.PowerShell.Commands.NewItemCommand");
      const k = r.path + "\\" + p.slice(p.lastIndexOf("\\") + 1); r.srv.fs[k] = { t: dir ? "d" : "f", c: str(a.Value), mt: S.clock, owner: termUser(m) };
      return { text: `\n\n    ディレクトリ: ${par}\n\n`, objs: [fiObj(k, r.srv.fs[k])] };
    }
    const k0 = normWinPath(m, p); if (fsKey(m, k0) && !a.Force) fail("New-Item", `パス '${k0}' の項目は既に存在します。`, `ResourceExists: (${k0}:String) [New-Item], IOException`, "DirectoryExist,Microsoft.PowerShell.Commands.NewItemCommand");
    const drv = k0.slice(0, 3); if (!m.fs[drv]) fail("New-Item", `ドライブが見つかりません。名前 '${k0.slice(0, 1)}' のドライブは存在しません。`, `ObjectNotFound: (${k0.slice(0, 1)}:String) [New-Item], DriveNotFoundException`, "DriveNotFound,Microsoft.PowerShell.Commands.NewItemCommand");
    const parts = k0.slice(3).split("\\"); let cur = drv.slice(0, 2);
    for (let i = 0; i < parts.length; i++) { cur += "\\" + parts[i]; if (!fsKey(m, cur)) { if (i < parts.length - 1 && !a.Force && !dir) fail("New-Item", `パス '${cur}' の一部が見つかりませんでした。`); m.fs[cur] = { t: i === parts.length - 1 && !dir ? "f" : "d", c: i === parts.length - 1 ? str(a.Value) : undefined, mt: S.clock }; } }
    return { text: `\n\n    ディレクトリ: ${parentPath(k0)}\n\n`, objs: [fiObj(k0, m.fs[k0])] };
  } });
def("mkdir", { alias: ["md"], pos: ["Path"], params: ["Path"], sw: ["Force"], grp: "ファイル", run: (m, a) => PS["new-item"].run(m, { Path: a.Path, ItemType: "Directory", Force: true }) });
def("Test-Path", { pos: ["Path"], params: ["Path"], grp: "ファイル", run(m, a) { const s = str(a.Path); if (s.startsWith("\\\\")) { const r = shareAccess(m, s, false, m.kind === "client" ? null : termToken(m)); return [!!r.ok]; } return [!!fsKey(m, normWinPath(m, s))]; } });
def("Get-Content", { alias: ["cat", "type", "gc"], pos: ["Path"], params: ["Path"], grp: "ファイル", run(m, a) { const k = fsKey(m, normWinPath(m, str(a.Path))); if (!k || m.fs[k].t !== "f") fail("Get-Content", `パス '${str(a.Path)}' が存在しないため検出できません。`, `ObjectNotFound: (${str(a.Path)}:String) [Get-Content], ItemNotFoundException`, "PathNotFound,Microsoft.PowerShell.Commands.GetContentCommand"); return (m.fs[k].c || "").replace(/\n?$/, "\n"); } });
def("Remove-Item", { alias: ["rm", "del", "ri"], pos: ["Path"], params: ["Path"], sw: ["Recurse", "Force"], grp: "ファイル", run(m, a) { const k = fsKey(m, normWinPath(m, str(a.Path))); if (!k) fail("Remove-Item", `パス '${str(a.Path)}' が存在しないため検出できません。`); for (const x of Object.keys(m.fs)) if (x === k || nk(x).startsWith(nk(k) + "\\")) delete m.fs[x]; return ""; } });
def("Out-File", { pos: ["FilePath"], params: ["FilePath", "Encoding"], sw: ["Append"], consumes: true, grp: "表示と整形", run(m, a, ctx, input) { writeFile(m, str(a.FilePath), render({ objs: input || [] }), a.Append); return ""; } });
def("Export-Csv", { pos: ["Path"], params: ["Path", "Encoding"], sw: ["NoTypeInformation"], consumes: true, grp: "表示と整形", run(m, a, ctx, input) { const L = (input || []).filter((o) => o && typeof o === "object"); const ps = L.length ? propsOf(L[0]) : []; writeFile(m, str(a.Path), [ps.map((p) => `"${p}"`).join(","), ...L.map((o) => ps.map((p) => `"${vstr(getProp(o, p))}"`).join(","))].join("\n") + "\n"); return ""; } });
def("Import-Csv", { pos: ["Path"], params: ["Path", "Encoding", "Delimiter"], grp: "表示と整形", run(m, a) { const k = fsKey(m, normWinPath(m, str(a.Path))); if (!k) fail("Import-Csv", `ファイル '${str(a.Path)}' が見つかりません。`, "OpenError: (:) [Import-Csv], FileNotFoundException", "FileOpenFailure,Microsoft.PowerShell.Commands.ImportCsvCommand"); const lines = (m.fs[k].c || "").split("\n").filter((l) => l.trim()); const cells = (l) => { const o = []; let cur = "", q = false; for (const c of l) { if (c === '"') { q = !q; continue; } if (c === "," && !q) { o.push(cur.trim()); cur = ""; continue; } cur += c; } o.push(cur.trim()); return o; }; const h = cells(lines[0]); return lines.slice(1).map((l) => { const c = cells(l); return Object.fromEntries(h.map((x, i) => [x, c[i] || ""])); }); } });

// ---- 表示の整形・絞り込み ----
const propList = (a) => [...arr(a.Property), ...(a._rest || []).flatMap(arr)];
def("Format-Table", { alias: ["ft"], pos: ["Property"], params: ["Property", "GroupBy"], sw: ["AutoSize", "Wrap", "HideTableHeaders"], rest: true, consumes: true, grp: "表示と整形", run(m, a, c, input) { const L = (input || []).filter((o) => o && typeof o === "object"); const ps = propList(a); return { objs: L, fmt: "table", cols: ps.length ? ps : L.length ? ((L[0]._t && VIEWS[L[0]._t] && VIEWS[L[0]._t].props) || propsOf(L[0])).slice(0, 8) : [] }; } });
def("Format-List", { alias: ["fl"], pos: ["Property"], params: ["Property"], rest: true, consumes: true, grp: "表示と整形", run(m, a, c, input) { const L = (input || []).filter((o) => o && typeof o === "object"); const ps = propList(a); return { objs: L, fmt: "list", cols: ps.length && ps[0] !== "*" ? ps : L.length ? propsOf(L[0]) : [] }; } });
def("Select-Object", { alias: ["select"], pos: ["Property"], params: ["Property", "First", "Last", "ExpandProperty"], rest: true, consumes: true, grp: "表示と整形", run(m, a, c, input) {
  let L = input || []; if (a.First) L = L.slice(0, +a.First); if (a.Last) L = L.slice(-a.Last);
  if (a.ExpandProperty) return L.flatMap((o) => { const v = getProp(o, str(a.ExpandProperty)); return Array.isArray(v) ? v : [v]; });
  const ps = propList(a); if (!ps.length || ps[0] === "*") return L;
  return L.map((o) => Object.fromEntries(ps.map((p) => [Object.keys(o).find((k) => nk(k) === nk(p)) || p, getProp(o, p)])));
} });
function whereTest(o, expr) {
  const x = String(expr).trim().match(/^\$_\.([\w.]+)\s*(?:(-eq|-ne|-like|-notlike|-match|-gt|-lt|-ge|-le)\s*(.+))?$/i) || String(expr).trim().match(/^([\w.]+)\s+(-eq|-ne|-like|-notlike|-match|-gt|-lt|-ge|-le)\s+(.+)$/i);
  if (!x) return true;
  const v = getProp(o, x[1]); if (!x[2]) return truthy(v);
  let w = x[3].trim().replace(/^["']|["']$/g, ""); if (nk(w) === "$true") w = true; else if (nk(w) === "$false") w = false; else if (nk(w) === "$null") w = null;
  const sv = vstr(v), sw = vstr(w);
  switch (nk(x[2])) { case "-eq": return typeof w === "boolean" ? v === w : nk(sv) === nk(sw); case "-ne": return typeof w === "boolean" ? v !== w : nk(sv) !== nk(sw); case "-like": return new RegExp("^" + sw.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$", "i").test(sv); case "-notlike": return !new RegExp("^" + sw.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$", "i").test(sv); case "-match": return new RegExp(sw, "i").test(sv); case "-gt": return +v > +w; case "-lt": return +v < +w; case "-ge": return +v >= +w; case "-le": return +v <= +w; }
  return true;
}
def("Where-Object", { alias: ["where", "?"], pos: ["FilterScript"], params: ["FilterScript", "Property", "Value"], sw: ["EQ"], rest: true, consumes: true, grp: "表示と整形", run(m, a, c, input) {
  const L = input || []; const fsb = a.FilterScript;
  if (fsb && fsb._sb !== undefined) return L.filter((o) => fsb._sb.split(/\s+-and\s+/i).every((p) => whereTest(o, p)));
  const expr = [str(a.FilterScript), ...(a._rest || []).map(str)].join(" "); return L.filter((o) => whereTest(o, expr));
} });
def("Sort-Object", { alias: ["sort"], pos: ["Property"], params: ["Property"], sw: ["Descending"], consumes: true, grp: "表示と整形", run(m, a, c, input) { const p = str(a.Property); const L = [...(input || [])].sort((x, y) => (vstr(p ? getProp(x, p) : x) > vstr(p ? getProp(y, p) : y) ? 1 : -1)); return a.Descending ? L.reverse() : L; } });
def("Measure-Object", { alias: ["measure"], consumes: true, grp: "表示と整形", run: (m, a, c, input) => [{ _t: "meas", Count: (input || []).length, Average: "", Sum: "", Maximum: "", Minimum: "", Property: "" }] });
VIEWS.meas = { fmt: "list" };
def("ForEach-Object", { alias: ["%", "foreach"], pos: ["Process"], params: ["Process"], consumes: true, grp: "表示と整形", syn: "... | ForEach-Object { New-ADUser -Name $_.Name ... }", run(m, a, ctx, input) {
  const sb = a.Process && a.Process._sb; if (sb === undefined) fail("ForEach-Object", "スクリプト ブロック { } を指定してください。");
  const out = { objs: [], text: "" };
  for (const o of input || []) { const src = sb.replace(/\$_\.([\w]+)/g, (mm, p) => `"${String(vstr(getProp(o, p))).replace(/"/g, '`"')}"`).replace(/\$_(?![\w.])/g, `"${vstr(o)}"`); const r = runStatement(src, ctx); if (r.objs) out.objs.push(...r.objs); if (r.text) out.text += r.text; }
  return out.objs.length ? out : { text: out.text };
} });

// ---- 資格情報・入力 ----
VIEWS.cred = { fmt: "table", props: ["UserName", "Password"] };
const mkCred = (u, p) => ({ _t: "cred", UserName: u, Password: { _t: "SecureString" }, _sec: p, _str: u });
def("Get-Credential", { pos: ["Credential"], params: ["Credential", "UserName", "Message"], grp: "基本", syn: "Get-Credential [[-Credential] <ユーザー名>]", run(m, a, ctx) { let u = str(a.UserName || a.Credential); if (!u) u = ctx.ask("（資格情報の入力ダイアログ）\nユーザー名:"); const p = ctx.ask(`（資格情報の入力ダイアログ）\n${u} のパスワード:`, true); return [mkCred(u, p)]; } });
def("Read-Host", { pos: ["Prompt"], params: ["Prompt"], sw: ["AsSecureString"], grp: "基本", run(m, a, ctx) { const v = ctx.ask(`${str(a.Prompt) || ""}:`, !!a.AsSecureString); return a.AsSecureString ? [{ _t: "SecureString", _sec: v }] : v + "\n"; } });
def("ConvertTo-SecureString", { pos: ["String"], params: ["String", "Key"], sw: ["AsPlainText", "Force"], grp: "基本", run(m, a) { if (!a.AsPlainText) fail("ConvertTo-SecureString", "入力された文字列は暗号化された文字列ではありません。平文から変換するときは -AsPlainText -Force を付けます。"); if (!a.Force) fail("ConvertTo-SecureString", "システムはプレーン テキストの入力を保護できません。この警告を表示せずにプレーン テキストを SecureString に変換するには、Force パラメーターを指定してコマンドを再実行してください。", "InvalidArgument: (:) [ConvertTo-SecureString], ArgumentException", "ImportSecureString_InvalidArgument,Microsoft.PowerShell.Commands.ConvertToSecureStringCommand"); return [{ _t: "SecureString", _sec: str(a.String) }]; } });
