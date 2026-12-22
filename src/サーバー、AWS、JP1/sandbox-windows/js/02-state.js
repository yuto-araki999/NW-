// ===== 状態（サーバー・PC・AD・ネットワーク・DNS・DHCP）と時間の流れ =====
let S;
const M = (id) => S.m[id];
const isDc = (m) => !!m && m.role === "dc";
const fqdnOf = (m) => (m.dom ? `${m.name}.${m.dom}` : m.name);

// ---- ファイル（フォルダーとアクセス許可） ----
const ACE = (who, r, f = "(OI)(CI)") => ({ who, r, f });
function mkFs(id) {
  const fs = { "C:\\": { t: "d", acl: { prot: true, aces: [ACE("NT AUTHORITY\\SYSTEM", "F"), ACE("BUILTIN\\Administrators", "F"), ACE("BUILTIN\\Users", "RX")] } } };
  for (const p of ["C:\\Users", "C:\\Windows", "C:\\Program Files", `C:\\Users\\${MACH[id].kind === "client" ? "localadmin" : "Administrator"}`]) fs[p] = { t: "d" };
  for (const d of Object.keys(MACH[id].disks)) if (d !== "C:") fs[d + "\\"] = { t: "d", acl: { prot: true, aces: [ACE("NT AUTHORITY\\SYSTEM", "F"), ACE("BUILTIN\\Administrators", "F"), ACE("BUILTIN\\Users", "RX"), ACE("BUILTIN\\Users", "AD", "(CI)"), ACE("BUILTIN\\Users", "WD", "(CI)(IO)"), ACE("CREATOR OWNER", "F", "(OI)(CI)(IO)")] } };
  return fs;
}
const fsKey = (m, p) => Object.keys(m.fs).find((k) => nk(k) === nk(p)) || null;
function normWinPath(m, p) {
  p = String(p || "").replace(/\//g, "\\").replace(/^["']|["']$/g, "");
  if (/^[a-z]:$/i.test(p)) p += "\\";
  if (!/^[a-z]:\\/i.test(p) && !p.startsWith("\\\\")) p = (m.cwd.endsWith("\\") ? m.cwd : m.cwd + "\\") + p;
  const drv = p.slice(0, 3).toUpperCase(); const parts = [];
  for (const x of p.slice(3).split("\\")) { if (!x || x === ".") continue; if (x === "..") parts.pop(); else parts.push(x); }
  return parts.length ? drv + parts.join("\\") : drv;
}
const parentPath = (p) => { const i = p.lastIndexOf("\\"); return i <= 2 ? p.slice(0, 3) : p.slice(0, i); };
// 実際に効いているアクセス許可（明示＋親から継承）
function effAcl(m, p) {
  const k = fsKey(m, p); if (!k) return [];
  const own = ((m.fs[k].acl || {}).aces || []).map((a) => ({ ...a, inh: false }));
  if ((m.fs[k].acl || {}).prot || /^[A-Z]:\\$/.test(k)) return own;
  const up = effAcl(m, parentPath(k)).filter((a) => /\(CI\)/.test(a.f)).map((a) => ({ who: a.who, r: a.r, f: a.f.replace("(IO)", ""), inh: true }));
  return [...own, ...up];
}
const RD = ["F", "M", "RX", "R"], WR = ["F", "M", "W", "WD"];
function ntfsAllows(m, p, tok, write) { return effAcl(m, p).some((a) => !/\(IO\)/.test(a.f) && tok.has(pKey(a.who)) && (write ? WR : RD).includes(a.r)); }

// ---- サーバー・PC ----
function mkMachine(id) {
  const d = MACH[id], cl = d.kind === "client";
  const m = {
    id, kind: d.kind, os: d.os, build: d.build, name: d.tmp, newName: null, ws: "WORKGROUP", dom: null, role: null, pend: null,
    feat: {}, power: true, boot: 1, needReboot: false,
    nic: { alias: "Ethernet", idx: 6, mac: d.mac, dhcp: true, ip: "", pfx: 16, gw: "", dns: [], ddns: [], suffix: "", dhcpSrv: "", apipa: true },
    users: cl ? { localadmin: { pw: PW.local, admin: true, en: true }, Administrator: { pw: "", admin: true, en: false } } : { Administrator: { pw: PW.admin, admin: true, en: true } },
    sess: cl ? { user: "localadmin", local: true, admin: true, t: 0 } : null, cache: {},
    cwd: cl ? "C:\\Users\\localadmin" : "C:\\Users\\Administrator", history: [], vars: {},
    fs: mkFs(id), shares: {}, fwRules: [], time: { type: "NTP", peers: "time.windows.com,0x8", flags: "", reliable: false, src: "Local CMOS Clock" },
    svc: {}, gp: { next: 0, comp: null, err: "" }, machPw: 1, ctok: null, usb: false, laps: null, events: [], bk: [], dnsReg: false,
  };
  for (const s of ["W32Time", "LanmanServer", "LanmanWorkstation", "gpsvc", "Dnscache", "mpssvc", "Spooler"]) m.svc[s] = { st: "Running", start: "Automatic" };
  m.svc.Netlogon = { st: "Stopped", start: "Manual" }; m.svc.VSS = { st: "Stopped", start: "Manual" };
  if (cl) m.svc.dot3svc = { st: "Stopped", start: "Manual" }; else m.svc.TermService = { st: "Running", start: "Manual" };
  apipa(m);
  return m;
}
function apipa(m) { const b = m.nic.mac.split("-"); m.nic.ip = `169.254.${parseInt(b[4], 16)}.${parseInt(b[5], 16)}`; m.nic.pfx = 16; m.nic.gw = ""; m.nic.ddns = []; m.nic.suffix = ""; m.nic.dhcpSrv = ""; m.nic.apipa = true; }
function freshState() {
  S = {
    v: 1, clock: Date.UTC(2026, 11, 22, 0, 30, 0), cur: "A-1", ws: "diagram", termMid: "DC01", pcSel: "PC01",
    done: {}, track: { ran: {}, acc: {} }, term: {}, seen: {}, auto: false, dfs: { roots: {} }, wsus: null, pki: null,
    ui: { tool: "aduc", aducSel: "", aducObj: "", gpSel: "", gpTab: "links", gpEdit: "", dnsZone: "", f: {}, pcApp: "", pcPath: "", pcMsg: null, showAcct: false },
    m: Object.fromEntries(ALL_IDS.map((id) => [id, mkMachine(id)])), ad: null, dhcp: { scopes: {}, sopt: {}, auth: [] },
  };
  const d = S.m.DC01; d.fs["C:\\Setup"] = { t: "d" };
  d.fs["C:\\Setup\\users.csv"] = { t: "f", c: "Name,GivenName,Surname,SamAccountName,UserPrincipalName,Department,Path\n山田 太郎,太郎,山田,t.yamada,t.yamada@corp.example.com,営業部,\"OU=Sales,OU=Users,OU=Corp,DC=corp,DC=example,DC=com\"\n佐藤 花子,花子,佐藤,h.sato,h.sato@corp.example.com,営業部,\"OU=Sales,OU=Users,OU=Corp,DC=corp,DC=example,DC=com\"\n鈴木 一郎,一郎,鈴木,i.suzuki,i.suzuki@corp.example.com,経理部,\"OU=Accounting,OU=Users,OU=Corp,DC=corp,DC=example,DC=com\"\n" };
  return S;
}
function svcSet(m, n, st, start) { m.svc[n] = { st, start: start || (m.svc[n] && m.svc[n].start) || "Automatic" }; }
const svcUp = (m, n) => !!m.power && !!m.svc[n] && m.svc[n].st === "Running";
const localTime = (m) => S.clock + ((m.time && m.time.skew) || 0) * 1000;
function logEv(m, log, id, lvl, src, msg) { m.events.push({ t: S.clock, log, id, lvl, src, msg }); if (m.events.length > 300) m.events.shift(); }

// ---- ネットワーク（core-sw01 が VLAN10 と VLAN20 をルーティング） ----
function vlanOfIp(ip) { for (const [v, [n, p]] of Object.entries(LAB.vlans)) if (inNet(ip, n, p)) return +v; return null; }
const INFRA = { "10.30.10.1": "core-sw01（VLAN10 のゲートウェイ）", "10.30.20.1": "core-sw01（VLAN20 のゲートウェイ）", "10.30.20.50": "mfp01（営業部の複合機）", [LAB.ntp]: "ntp1（NTP サーバー）", [LAB.updns]: "上位の DNS（プロバイダー相当）" };
function hostAt(ip) { for (const m of Object.values(S.m)) if (m.power && !m.nic.apipa && m.nic.ip === ip && vlanOfIp(ip) === MACH[m.id].vlan) return m; return null; }
function route(src, dstIp) {
  if (!src.power) return { ok: false, why: "off" };
  const n = src.nic; if (!validIp(dstIp)) return { ok: false, why: "bad" };
  if (dstIp === n.ip || dstIp === "127.0.0.1") return { ok: true, local: true };
  if (n.apipa || !n.ip) return { ok: false, why: "noip" };
  const myV = MACH[src.id].vlan; if (vlanOfIp(n.ip) !== myV) return { ok: false, why: "wrongnet" };
  if (inNet(dstIp, netOf(n.ip, n.pfx), n.pfx)) { const v = vlanOfIp(dstIp); return v === myV ? { ok: true } : { ok: false, why: "unreach" }; }
  if (!n.gw || n.gw !== LAB.vlans[myV][2]) return { ok: false, why: "nogw" };
  if (vlanOfIp(dstIp) || dstIp === LAB.ntp || dstIp === LAB.updns) return { ok: true };
  return { ok: false, why: "unreach" };
}
function ping(src, dstIp) { const r = route(src, dstIp); if (!r.ok) return r; if (r.local || INFRA[dstIp]) return { ok: true }; return hostAt(dstIp) ? { ok: true } : { ok: false, why: "nohost" }; }
// 受け付けるポート（役割と Windows ファイアウォールの規則から決まる）
function listens(m, port) {
  const x = extListens(m, port); if (x !== undefined) return x;
  const dc = isDc(m) && svcUp(m, "NTDS");
  if (port === 53) return svcUp(m, "DNS");
  if (port === 67) return svcUp(m, "DHCPServer");
  if ([88, 464].includes(port)) return dc && svcUp(m, "Kdc");
  if ([389, 636, 3268, 3269].includes(port)) return dc;
  if (port === 9389) return dc && svcUp(m, "ADWS");
  if (port === 135 || port >= 49152) return true;
  if (port === 445) return svcUp(m, "LanmanServer") && (isDc(m) || Object.keys(m.shares).length > 0 || !!m.feat["FS-FileServer"]);
  if (port === 3389) return m.kind === "server" && rdpOn(m);
  return false;
}
const portIn = (spec, p) => String(spec).split(",").some((x) => { const [a, b] = x.split("-").map(Number); return b ? p >= a && p <= b : p === a; });
const fwBlocks = (m, port) => m.fwRules.some((r) => r.en && r.act === "Block" && r.dir === "Inbound" && portIn(r.ports, port));
function tcp(src, dstIp, port) {
  const r = route(src, dstIp); if (!r.ok) return { ok: false, why: r.why };
  if (dstIp === LAB.updns) return { ok: port === 53 };
  if (dstIp === LAB.ntp) return { ok: port === 123 };
  const d = r.local ? src : hostAt(dstIp); if (!d) return { ok: false, why: "nohost" };
  if (!listens(d, port)) return { ok: false, why: "closed", d };
  if (d !== src && fwBlocks(d, port)) return { ok: false, why: "fw", d };
  return { ok: true, d };
}

// ---- Active Directory のオブジェクト ----
const AD = () => S.ad || bad("ドメインが見つかりません（まだフォレストを作っていません）");
const dnKey = (dn) => String(dn).split(",").map((x) => x.trim()).join(",").toLowerCase();
const parentDn = (dn) => dn.slice(dn.indexOf(",") + 1);
const rdnVal = (dn) => dn.slice(dn.indexOf("=") + 1, dn.indexOf(",") > 0 ? dn.indexOf(",") : undefined);
function mkObj(cls, name, parent, x = {}) {
  const ad = S.ad; const g = x.guid || guidStr();
  const pre = cls === "organizationalUnit" ? "OU=" : "CN=";
  const rid = x.rid || (["user", "group", "computer"].includes(cls) ? ad.rid++ : 0);
  const o = { guid: g, cls, name, dn: `${pre}${name},${parent}`, created: S.clock, changed: S.clock, desc: "", deleted: false, ...x };
  if (rid) o.sid = x.sid || `${ad.sid}-${rid}`;
  if (cls === "group") { o.members = o.members || []; o.scope = o.scope || "Global"; o.cat = o.cat || "Security"; o.sam = o.sam || name; }
  if (cls === "user") { o.sam = o.sam || name; o.enabled = o.enabled ?? true; o.memberOf0 = []; o.badPw = 0; o.locked = false; }
  if (cls === "computer") { o.sam = o.sam || name.toUpperCase() + "$"; o.enabled = true; o.pwVer = 1; }
  if (cls === "organizationalUnit") o.prot = o.prot ?? true;
  if (S.ad.replBroken && S.ad.writeDc) o.only = S.ad.writeDc;
  ad.objs[g] = o; return o;
}
const adObjs = (dc) => Object.values(S.ad.objs).filter((o) => !o.deleted && (!dc || !o.only || o.only === dc));
const byDn = (dn, dc) => adObjs(dc).find((o) => dnKey(o.dn) === dnKey(dn)) || null;
const bySam = (sam, dc) => adObjs(dc).find((o) => o.sam && (nk(o.sam) === nk(sam) || (o.cls === "computer" && nk(o.sam) === nk(sam) + "$"))) || null;
const groupByName = (n) => adObjs().find((o) => o.cls === "group" && nk(o.sam) === nk(String(n).replace(/^.*\\/, ""))) || null;
const containerExists = (dn) => dnKey(dn) === dnKey(LAB.ddn) || !!adObjs().find((o) => ["organizationalUnit", "container", "builtinDomain"].includes(o.cls) && dnKey(o.dn) === dnKey(dn));
// 所属グループ（入れ子とプライマリ グループも含む）
function groupsOf(o) {
  const out = new Set(); const q = [o.guid];
  const prim = o.cls === "user" ? "Domain Users" : o.cls === "computer" ? (o.isDc ? "Domain Controllers" : "Domain Computers") : null;
  if (prim) { const p = groupByName(prim); if (p) q.push(p.guid), out.add(p.guid); }
  while (q.length) { const x = q.shift(); for (const g of adObjs()) if (g.cls === "group" && g.members.includes(x) && !out.has(g.guid)) { out.add(g.guid); q.push(g.guid); } }
  return [...out].map((g) => S.ad.objs[g]).filter(Boolean);
}
const directGroups = (o) => adObjs().filter((g) => g.cls === "group" && g.members.includes(o.guid));
function tokenOf(o) {
  const t = new Set(["everyone", "authenticated users", nk(o.sam)]);
  for (const g of groupsOf(o)) t.add(nk(g.sam));
  if (o.isDc) t.add("enterprise domain controllers");
  return t;
}
// アクセス許可の相手の名前をそろえる
const WK = { "authenticated users": "NT AUTHORITY\\Authenticated Users", everyone: "Everyone", system: "NT AUTHORITY\\SYSTEM", "creator owner": "CREATOR OWNER", "enterprise domain controllers": "NT AUTHORITY\\ENTERPRISE DOMAIN CONTROLLERS", administrators: "BUILTIN\\Administrators", users: "BUILTIN\\Users" };
const pKey = (s) => nk(String(s).replace(/^(corp|corp\.example\.com|builtin|nt authority)\\/i, ""));
function principal(s) {
  const k = pKey(s); if (WK[k]) return WK[k];
  if (!S.ad) return null; const o = bySam(k);
  if (!o || !["user", "group", "computer"].includes(o.cls)) return null;
  return (o.builtin ? "BUILTIN\\" : LAB.nb + "\\") + o.sam;
}

// ---- フォレストを作る（1 台目の DC） ----
function adInit(dc, o) {
  const ddn = LAB.ddn;
  S.ad = {
    domain: LAB.domain, nb: LAB.nb, ddn, sid: `S-1-5-21-${3000000000 + Math.floor(rnd() * 900000000)}-${1000000000 + Math.floor(rnd() * 900000000)}-${1000000000 + Math.floor(rnd() * 900000000)}`,
    dfl: o.dfl, ffl: o.ffl, rid: 1103, objs: {}, gpos: {}, links: {}, blocked: {}, recycle: false, lapsSchema: false, lapsPerm: [],
    fsmo: { schema: dc.id, naming: dc.id, pdc: dc.id, rid: dc.id, infra: dc.id }, dcs: [dc.id], gc: [dc.id], redir: `CN=Computers,${ddn}`,
    dns: { zones: { [LAB.domain]: { scope: "Domain" }, ["_msdcs." + LAB.domain]: { scope: "Forest" } }, a: {}, fwd: [] },
    replBroken: false, writeDc: null, created: S.clock, gpoBk: [],
  };
  const C = (n) => mkObj("container", n, ddn);
  C("Users"); C("Computers"); C("Managed Service Accounts"); C("ForeignSecurityPrincipals");
  mkObj("builtinDomain", "Builtin", ddn);
  mkObj("organizationalUnit", "Domain Controllers", ddn, { prot: true, sys: true, desc: "Default container for domain controllers" });
  const U = `CN=Users,${ddn}`, B = `CN=Builtin,${ddn}`;
  const adm = mkObj("user", "Administrator", U, { rid: 500, upn: "", pw: dc.users.Administrator.pw, pwT: S.clock, sys: true, desc: "コンピューター/ドメインの管理用 (ビルトイン アカウント)" });
  mkObj("user", "Guest", U, { rid: 501, enabled: false, sys: true, pw: "", desc: "コンピューター/ドメインへのゲスト アクセス用 (ビルトイン アカウント)" });
  mkObj("user", "krbtgt", U, { rid: 502, enabled: false, sys: true, pw: "", desc: "キー配布センター サービス アカウント" });
  const G = (n, rid, scope, members = [], x = {}) => mkObj("group", n, x.parent || U, { rid, scope, members, sys: true, ...x });
  const da = G("Domain Admins", 512, "Global", [adm.guid]), du = G("Domain Users", 513, "Global"), dco = G("Domain Computers", 515, "Global");
  G("Domain Guests", 514, "Global"); G("Domain Controllers", 516, "Global");
  const sa = G("Schema Admins", 518, "Universal", [adm.guid]), ea = G("Enterprise Admins", 519, "Universal", [adm.guid]);
  G("Group Policy Creator Owners", 520, "Global", [adm.guid]); G("Read-only Domain Controllers", 521, "Global"); G("Cloneable Domain Controllers", 522, "Global");
  G("Protected Users", 525, "Global"); G("Key Admins", 526, "Global"); G("Enterprise Key Admins", 527, "Universal"); G("Cert Publishers", 517, "DomainLocal");
  G("RAS and IAS Servers", 553, "DomainLocal"); G("DnsAdmins", 1101, "DomainLocal"); G("DnsUpdateProxy", 1102, "Global");
  const BG = (n, rid, members = []) => mkObj("group", n, B, { sid: `S-1-5-32-${rid}`, scope: "DomainLocal", builtin: true, sys: true, members, rid: -1 });
  BG("Administrators", 544, [adm.guid, da.guid, ea.guid]); BG("Users", 545, [du.guid]); BG("Guests", 546); BG("Account Operators", 548); BG("Server Operators", 549);
  BG("Print Operators", 550); BG("Backup Operators", 551); BG("Remote Desktop Users", 555); BG("Event Log Readers", 573);
  void sa; void dco;
  gpoInitDefaults();
  addDcObject(dc);
}
function addDcObject(dc) {
  const ad = S.ad; let c = bySam(dc.name);
  const dn = `OU=Domain Controllers,${ad.ddn}`;
  if (c) { c.dn = `CN=${dc.name},${dn}`; c.isDc = true; } else c = mkObj("computer", dc.name, dn, { isDc: true });
  c.os = dc.os; c.osv = "10.0 (" + dc.build + ")"; c.dns = `${dc.name}.${ad.domain}`; c.pwVer = dc.machPw;
  if (!ad.dcs.includes(dc.id)) ad.dcs.push(dc.id); if (!ad.gc.includes(dc.id)) ad.gc.push(dc.id);
  return c;
}
const dcMachines = () => (S.ad ? S.ad.dcs.map((id) => M(id)).filter((m) => isDc(m)) : []);
const dcsUp = () => dcMachines().filter((m) => m.power && svcUp(m, "NTDS"));
const compObj = (m) => (S.ad && m.dom ? bySam(m.name) : null);

// ---- DNS ----
const dnsServersOf = (m) => (m.nic.dns.length ? m.nic.dns : m.nic.dhcp ? m.nic.ddns : []);
const suffixesOf = (m) => [...new Set([m.dom, m.nic.suffix].filter(Boolean).map(nk))];
function revZoneFor(ip) { if (!S.ad) return null; return Object.keys(S.ad.dns.zones).find((z) => S.ad.dns.zones[z].net && inNet(ip, ...S.ad.dns.zones[z].net.split("/").map((x, i) => (i ? +x : x)))) || null; }
// いま DNS に入っているレコード（DC の SRV は自動で登録されたものとして作る）
function dnsRecords() {
  if (!S.ad) return [];
  const d = S.ad.domain, R = [];
  const add = (zone, name, type, data, ttl = 3600) => R.push({ zone, name: nk(name), type, data, ttl });
  add(d, d, "SOA", `[${S.ad.dcs.length}][dc01.${d}][hostmaster.${d}]`);
  for (const m of dcMachines()) {
    const h = nk(`${m.name}.${d}`);
    add(d, d, "NS", h); add(d, d, "A", m.nic.ip, 600); add(d, h, "A", m.nic.ip, 3600);
    if (!svcUp(m, "Netlogon")) continue;
    for (const [s, p] of [["_ldap._tcp", 389], ["_kerberos._tcp", 88], ["_kerberos._udp", 88], ["_kpasswd._tcp", 464], ["_gc._tcp", 3268], [`_ldap._tcp.${LAB.site}._sites`, 389]]) add(d, `${s}.${d}`, "SRV", { t: h, p, pr: 0, w: 100 }, 600);
    for (const [s, p] of [["_ldap._tcp.dc", 389], ["_kerberos._tcp.dc", 88], ["_ldap._tcp.gc", 3268], ["_ldap._tcp.pdc", 389]]) {
      if (s === "_ldap._tcp.pdc" && S.ad.fsmo.pdc !== m.id) continue;
      add("_msdcs." + d, `${s}._msdcs.${d}`, "SRV", { t: h, p, pr: 0, w: 100 }, 600);
    }
    add("_msdcs." + d, `gc._msdcs.${d}`, "A", m.nic.ip, 600);
    add("_msdcs." + d, "_msdcs." + d, "NS", h);
  }
  for (const [h, ip] of Object.entries(S.ad.dns.a)) add(d, `${h}.${d}`, "A", ip, 1200);
  for (const [h, t] of Object.entries(S.ad.dns.cname || {})) add(d, `${h}.${d}`, "CNAME", t, 3600);
  for (const r of R.filter((r) => r.type === "A" && r.name.split(".").length > 3 && !r.name.startsWith("gc."))) {
    const z = revZoneFor(r.data); if (z) add(z, r.data.split(".").reverse().join(".") + ".in-addr.arpa", "PTR", r.name, r.ttl);
  }
  return R;
}
const dnsHostsZone = (dst, name) => S.ad && dcMachines().includes(dst) && Object.keys(S.ad.dns.zones).some((z) => nk(name) === nk(z) || nk(name).endsWith("." + nk(z)));
// DNS サーバー serverIp に問い合わせる
function dnsAsk(from, serverIp, name, type) {
  name = nk(name).replace(/\.$/, "");
  if (serverIp === LAB.updns) { if (!route(from, LAB.updns).ok) return { to: true }; return EXT_DNS[name] && type === "A" ? { ans: [{ name, type: "A", data: EXT_DNS[name], ttl: 300 }] } : { nx: true }; }
  const c = tcp(from, serverIp, 53); if (!c.ok) return { to: true };
  const dst = c.d;
  if (dnsHostsZone(dst, name)) {
    const recs = dnsRecords().filter((r) => r.name === name);
    const hit = recs.filter((r) => r.type === type || (type === "A" && r.type === "CNAME"));
    if (hit.length) return { ans: hit, srv: dst };
    return recs.length ? { empty: true, srv: dst } : { nx: true, srv: dst };
  }
  for (const f of S.ad ? S.ad.dns.fwd : []) { const r = dnsAsk(dst, f, name, type); if (!r.to) return { ...r, srv: dst, fwd: f }; }
  return { sf: true, srv: dst };
}
function resolveName(m, name, type = "A") {
  name = String(name).replace(/\.$/, "");
  if (type === "A" && (nk(name) === nk(m.name) || nk(name) === nk(fqdnOf(m)) || nk(name) === "localhost")) return { ok: true, fqdn: fqdnOf(m), ans: [{ name: nk(fqdnOf(m)), type: "A", data: m.nic.ip }], self: true };
  if (validIp(name)) return { ok: true, ip: name, fqdn: name, ans: [{ type: "A", data: name }] };
  const cands = name.includes(".") ? [name] : suffixesOf(m).map((s) => `${name}.${s}`);
  const servers = dnsServersOf(m);
  if (!cands.length) return { ok: false, err: "nx" };
  if (!servers.length) return { ok: false, err: "noserver" };
  let last = { ok: false, err: "to" };
  for (const c of cands) {
    for (const sv of servers) {
      const r = dnsAsk(m, sv, c, type);
      if (r.to) continue;
      if (r.ans && r.ans[0].type === "CNAME" && type === "A") { const t = resolveName(m, r.ans[0].data, "A"); if (t.ok) return { ok: true, fqdn: nk(c), ans: [...r.ans, ...t.ans], server: sv, ip: t.ip, cname: r.ans[0].data }; }
      if (r.ans) return { ok: true, fqdn: nk(c), ans: r.ans, server: sv, ip: r.ans[0].type === "A" ? r.ans[0].data : null };
      last = { ok: false, err: r.nx ? "nx" : r.sf ? "sf" : "empty", server: sv, fqdn: c }; break;
    }
  }
  return last;
}
// DNS の動的更新（ドメインのメンバーが自分の A レコードを登録する）
function dnsRegister(m) {
  if (!S.ad || !m.dom || isDc(m) || !m.power || m.nic.apipa) return false;
  for (const sv of dnsServersOf(m)) { const c = tcp(m, sv, 53); if (c.ok && dcMachines().includes(c.d)) { S.ad.dns.a[nk(m.name)] = m.nic.ip; m.dnsReg = true; return true; } }
  return false;
}
// DC を探す（_ldap._tcp.dc._msdcs の SRV レコード → 389 番につながる DC）
function locateDc(m, dom = LAB.domain) {
  if (isDc(m) && svcUp(m, "NTDS") && nk(m.dom) === nk(dom)) return { ok: true, dc: m };
  const r = resolveName(m, `_ldap._tcp.dc._msdcs.${dom}`, "SRV");
  if (!r.ok) return { ok: false, why: r.err === "noserver" || r.err === "to" ? "dns" : "nodc", err: r.err };
  for (const a of r.ans) { const h = resolveName(m, a.data.t, "A"); if (!h.ok) continue; const c = tcp(m, h.ip, 389); if (c.ok) return { ok: true, dc: c.d }; }
  return { ok: false, why: "net" };
}

// ---- DHCP（VLAN20 は core-sw01 のリレー経由で DC01・DC02 に届く） ----
function dhcpRequest(m) {
  const n = m.nic; if (!n.dhcp || !m.power) return false;
  const vl = MACH[m.id].vlan; const net = LAB.vlans[vl][0];
  for (const d of Object.values(S.m)) {
    if (!svcUp(d, "DHCPServer") || d.nic.apipa) continue;
    if (!(MACH[d.id].vlan === vl || (vl === 20 && LAB.helper.includes(d.nic.ip)))) continue;
    if (S.ad && d.dom && !S.dhcp.auth.some((a) => nk(a.dns) === nk(fqdnOf(d)))) continue;
    const sc = Object.values(S.dhcp.scopes).find((s) => (s.server === d.id || (s.fo && s.fo.peers.includes(d.id))) && s.state === "Active" && s.id === net);
    if (!sc) continue;
    let ip = (sc.leases[n.mac] || {}).ip;
    if (!ip) { for (let x = ip2n(sc.start); x <= ip2n(sc.end); x++) { const c = n2ip(x); if (!Object.values(sc.leases).some((l) => l.ip === c) && !Object.values(S.m).some((o) => o !== m && o.nic.ip === c)) { ip = c; break; } } }
    if (!ip) continue;
    const opt = { ...S.dhcp.sopt, ...sc.opt };
    sc.leases[n.mac] = { ip, host: fqdnOf(m), t: S.clock };
    Object.assign(n, { ip, pfx: mask2pfx(sc.mask), gw: opt.router || "", ddns: opt.dns || [], suffix: opt.domain || "", dhcpSrv: d.nic.ip, apipa: false });
    if (sc.fo && d.id !== sc.server) S.track.foLease = { pc: m.id, t: S.clock, by: d.id, primaryDown: !svcUp(M(sc.server), "DHCPServer") };
    return true;
  }
  apipa(m); return false;
}

// ---- レプリケーション（DC どうしが RPC でつながるか） ----
function replState() {
  const dcs = dcMachines(); const errs = [];
  for (const a of dcs) for (const b of dcs) {
    if (a === b) continue;
    const ok = a.power && b.power && svcUp(a, "NTDS") && svcUp(b, "NTDS") && tcp(b, a.nic.ip, 135).ok && tcp(b, a.nic.ip, 49152).ok && tcp(b, a.nic.ip, 389).ok;
    if (!ok) errs.push({ src: a.id, dst: b.id, code: !a.power || !svcUp(a, "NTDS") ? 1722 : 1722 });
  }
  return { ok: !errs.length, errs, dcs };
}
function replSync() {
  if (!S.ad) return;
  const st = replState(); S.ad.replBroken = !st.ok;
  if (st.ok) { for (const o of Object.values(S.ad.objs)) delete o.only; S.ad.replLast = S.clock; }
}

// ---- 起動と時間 ----
function bootUp(m) {
  m.power = true; m.boot++;
  if (m.newName) { m.name = m.newName; m.newName = null; }
  if (m.pend) finishPending(m);
  m.needReboot = false; m.vars = {};
  if (m.kind === "client") { m.sess = null; m.cwd = "C:\\Users\\Public"; }
  if (m.nic.dhcp) dhcpRequest(m);
  if (isDc(m)) for (const s of ["NTDS", "DNS", "Kdc", "ADWS", "DFSR", "Netlogon"]) if (m.svc[s] && m.svc[s].start === "Automatic") m.svc[s].st = "Running";
  if (m.dom) {
    if (!isDc(m)) svcSet(m, "Netlogon", "Running", "Automatic");
    dnsRegister(m);
    const c = compObj(m); m.ctok = c ? [...tokenOf(c)] : null;
    applyComp(m, "boot");
  }
  replSync();
}
function finishPending(m) {
  const p = m.pend; m.pend = null;
  if (p.type === "forest") { m.dom = LAB.domain; m.ws = null; m.role = "dc"; adInit(m, p); svcDc(m); m.time = { ...m.time, type: "NT5DS", src: "Local CMOS Clock" }; }
  if (p.type === "dc") { m.dom = LAB.domain; m.ws = null; m.role = "dc"; addDcObject(m); svcDc(m); m.time = { ...m.time, type: "NT5DS", src: "" }; }
  if (p.type === "join") { m.dom = p.dom; m.ws = null; m.time = { ...m.time, type: "NT5DS", src: "" }; }
}
function svcDc(m) {
  m.feat.DNS = true; m.feat["RSAT-DNS-Server"] = true;
  for (const s of ["NTDS", "DNS", "Kdc", "ADWS", "DFSR", "Netlogon"]) svcSet(m, s, "Running", "Automatic");
  m.users = {}; m.cwd = "C:\\Users\\Administrator";
}
function nextGp(m) { return S.clock + (isDc(m) ? 5 : 90 + Math.floor(rnd() * 31)) * 60e3; }
function tick(sec) {
  const end = S.clock + sec * 1000;
  while (S.clock < end) {
    S.clock = Math.min(end, S.clock + 60e3);
    for (const m of Object.values(S.m)) {
      if (!m.power || !m.dom) continue;
      if (m.gp.next && S.clock >= m.gp.next) { applyComp(m, "bg"); if (m.sess && !m.sess.local) applyUser(m, "bg"); }
      if (m.laps && m.laps.exp && S.clock >= m.laps.exp) lapsProcess(m);
    }
    extTick();
    if (S.ad) {
      replSync();
      const pol = acctPol();
      for (const o of adObjs()) if (o.cls === "user" && o.locked && pol.lockDur > 0 && S.clock - o.lockT >= pol.lockDur * 60e3) { o.locked = false; o.badPw = 0; }
    }
  }
}
// コマンドや画面の操作のあとに毎回呼ぶ
function simStep() { replSync(); }
