// ===== ミッション =====
const D = LAB.ddn;
const OU = { corp: `OU=Corp,${D}`, users: `OU=Users,OU=Corp,${D}`, sales: `OU=Sales,OU=Users,OU=Corp,${D}`, acct: `OU=Accounting,OU=Users,OU=Corp,${D}`, comps: `OU=Computers,OU=Corp,${D}`, pcs: `OU=PCs,OU=Computers,OU=Corp,${D}`, srvs: `OU=Servers,OU=Computers,OU=Corp,${D}`, groups: `OU=Groups,OU=Corp,${D}`, admins: `OU=Admins,OU=Corp,${D}` };
const USERS = [
  { sam: "t.yamada", name: "山田 太郎", given: "太郎", sn: "山田", ou: "sales", dept: "営業部" },
  { sam: "h.sato", name: "佐藤 花子", given: "花子", sn: "佐藤", ou: "sales", dept: "営業部" },
  { sam: "i.suzuki", name: "鈴木 一郎", given: "一郎", sn: "鈴木", ou: "acct", dept: "経理部" },
  { sam: "adm.tanaka", name: "田中 健（管理者）", given: "健", sn: "田中", ou: "admins", dept: "情報システム部", admin: true },
];
const sOK = (f) => { try { return !!f(); } catch (e) { return false; } };
function doOp(f) { try { return { ok: true, r: f() }; } catch (e) { return { ok: false, e: e.message }; } }
// 自動で答えるときの既定の答え
function autoAns(text) {
  if (/SafeModeAdministratorPassword/.test(text)) return PW.dsrm;
  const u = (text.match(/\n?(\S+) のパスワード:/) || [])[1];
  if (u) { const sam = u.replace(/^.*\\/, ""); const o = S.ad && userByUpnOrSam(sam); return o ? o.pw : PW.admin; }
  if (/\[Y\]/.test(text)) return "Y";
  if (/ユーザー名:/.test(text)) return "CORP\\Administrator";
  return "";
}
function runAuto(m, cmd, ans = []) {
  m.history.push(cmd); let r = shell(m, cmd), k = 0;
  while (r && r.prompt) { const a = ans[k++]; r = r.prompt.fn(a === undefined ? autoAns(r.prompt.text) : a); }
  if (r && r.reboot) { if (r.reboot === "stop") m.power = false; else bootUp(m); }
  simStep(); return r;
}
function sh(id, cmds, ans) { for (const c of cmds) { const r = runAuto(M(id), c, ans); const e = ((r && r.parts) || []).find((p) => p.c === "err"); if (e && typeof console !== "undefined") console.warn("[auto]", id, c, "→", e.t.split("\n")[0]); } }
function logon(pc, sam) { const m = M(pc); if (m.sess) signOut(m); if (!m.power) bootUp(m); const u = userByUpnOrSam(sam); return signIn(m, `CORP\\${sam}`, u.pw, u.mustChange ? (u.pw === PW.work ? "Work-Pass#2027" : PW.work) : undefined); }
const sessIs = (pc, sam) => sOK(() => M(pc).sess && !M(pc).sess.local && nk(M(pc).sess.user) === nk(sam));
const ran = (id, k, after) => sOK(() => S.track.ran[`${id}:${k}`] && (!after || S.track.ran[`${id}:${k}`] >= after));
const brkT = (id) => S.track["brkT_" + id] || 0;
const U = (sam) => (S.ad ? userByUpnOrSam(sam) : null);
const G = (n) => (S.ad ? groupByName(n) : null);
const inOu = (o, dn) => !!o && dnKey(parentDn(o.dn)) === dnKey(dn);
const member = (g, sam) => sOK(() => G(g).members.includes(bySam(sam).guid));
const gpoHas = (n, k, v) => sOK(() => gpoByName(n).set[k] === v);
const linked = (n, dn) => sOK(() => linksAt(dn).some((l) => l.gpo === gpoByName(n).id && l.en));
const sessApplied = (pc, n) => sOK(() => M(pc).sess.gp.applied.some((a) => nk(a.name) === nk(n)));
const compApplied = (pc, n) => sOK(() => M(pc).gp.comp.applied.some((a) => nk(a.name) === nk(n)));
const nicOk = (id, ip, gw, dns) => sOK(() => { const n = M(id).nic; return !n.dhcp && n.ip === ip && n.pfx === 24 && (!gw || n.gw === gw) && (!dns || dns(n.dns)); });
const userCmd = (u) => `New-ADUser -Name "${u.name}" -GivenName ${u.given} -Surname ${u.sn} -SamAccountName ${u.sam} -UserPrincipalName ${u.sam}@corp.example.com -Department ${u.dept} -Path "${OU[u.ou]}" -AccountPassword (ConvertTo-SecureString "${u.admin ? PW.adm : PW.init}" -AsPlainText -Force)${u.admin ? "" : " -ChangePasswordAtLogon $true"} -Enabled $true`;
const ntfsCmd = (p, dl) => `icacls ${p} /inheritance:r /grant "CORP\\Domain Admins:(OI)(CI)F" "SYSTEM:(OI)(CI)F" "CORP\\${dl}:(OI)(CI)M"`;
const ntfsOk = (p, dl) => sOK(() => { const L = effAcl(M("FS01"), p); return L.some((a) => nk(a.who) === nk("CORP\\" + dl) && ["M", "F"].includes(a.r)) && !L.some((a) => ["builtin\\users", "everyone", "nt authority\\authenticated users"].includes(nk(a.who))); });
const canUse = (sam, share, write) => sOK(() => shareAccess(M("PC01"), `\\\\FS01\\${share}`, write, tokenOf(U(sam))).ok);
function mkDemoGpo(name, sets, dn) { let g = gpoByName(name); if (!g) g = mkGpo(name); for (const [k, v] of Object.entries(sets)) gpoSetVal(g, k, v); if (dn) gpLink(dn, g.id); return g; }
function gpoAddDrive(g, d) { g.drives = g.drives.filter((x) => x.letter !== d.letter); g.drives.push({ act: "更新", label: "", ...d }); touch(g, "u"); }
const gpup = (...pcs) => { for (const pc of pcs) runAuto(M(pc), "gpupdate /force"); };

const MISSIONS = [
  // ===== 準備 =====
  { id: "A-1", group: "準備（サーバーの初期設定）", title: "DC01 の名前と IP アドレスを決める", mid: "DC01",
    why: "DC（ドメイン コントローラー）は、社内の PC やサーバーが「ログオンの確認」と「名前の問い合わせ（DNS）」に毎回使う大事なサーバーです。インストール直後の WIN-… という仮の名前と、自動で付いた 169.254.x.x のアドレスのままでは、ほかの機器から見つけられません。最初に設計書どおりの名前と固定の IP アドレスを決めます。",
    story: "設計書：DC01 ＝ 10.30.10.11/24、ゲートウェイ 10.30.10.1（core-sw01 の VLAN10）、DNS は自分自身。この演習の NIC 名は Ethernet です（日本語版の Windows では「イーサネット」と表示されることもあります）。",
    goals: [
      { t: "コンピューター名が DC01 になった（再起動して反映）", f: () => M("DC01").name === "DC01" },
      { t: "IP アドレスを 10.30.10.11/24 に固定した", f: () => nicOk("DC01", "10.30.10.11") },
      { t: "デフォルト ゲートウェイを 10.30.10.1 にした", f: () => M("DC01").nic.gw === "10.30.10.1" },
      { t: "優先 DNS サーバーを自分自身（10.30.10.11 か 127.0.0.1）にした", f: () => ["10.30.10.11", "127.0.0.1"].includes(M("DC01").nic.dns[0]) },
    ],
    hints: ["ipconfig と Get-NetAdapter で、いまの名前とアドレスを確かめます。", "名前は Rename-Computer で変え、Restart-Computer で再起動すると反映されます。", "IP は New-NetIPAddress、DNS は Set-DnsClientServerAddress。1 台目の DC は DNS を自分に向けます。"],
    cmds: ["Rename-Computer -NewName DC01", "New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 10.30.10.11 -PrefixLength 24 -DefaultGateway 10.30.10.1", "Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.30.10.11,127.0.0.1", "Restart-Computer"],
    solve() { sh("DC01", ["New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 10.30.10.11 -PrefixLength 24 -DefaultGateway 10.30.10.1", "Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.30.10.11,127.0.0.1"]); if (M("DC01").name !== "DC01") sh("DC01", ["Rename-Computer -NewName DC01 -Restart"]); } },
  { id: "A-2", group: "準備（サーバーの初期設定）", title: "DC02 と FS01 の名前と IP アドレスを決める", mid: "DC02",
    why: "2 台目の DC（DC02）とファイル サーバー（FS01）も同じように準備します。この 2 台は、まだドメインがないので DNS を DC01 に向けておきます（ドメインに入るとき、DC01 の DNS で DC を探すため）。",
    story: "設計書：DC02 ＝ 10.30.10.12/24（DNS は 10.30.10.11）、FS01 ＝ 10.30.10.21/24（DNS は 10.30.10.11 と 10.30.10.12）。ターミナルの上のボタンで、操作するサーバーを切りかえます。",
    goals: [
      { t: "DC02：名前が DC02、10.30.10.12/24・ゲートウェイ 10.30.10.1", f: () => M("DC02").name === "DC02" && nicOk("DC02", "10.30.10.12", "10.30.10.1") },
      { t: "DC02：DNS サーバーが DC01（10.30.10.11）", f: () => M("DC02").nic.dns[0] === "10.30.10.11" },
      { t: "FS01：名前が FS01、10.30.10.21/24・ゲートウェイ 10.30.10.1", f: () => M("FS01").name === "FS01" && nicOk("FS01", "10.30.10.21", "10.30.10.1") },
      { t: "FS01：DNS サーバーが 10.30.10.11 と 10.30.10.12", f: () => M("FS01").nic.dns.join(",") === "10.30.10.11,10.30.10.12" },
    ],
    hints: ["A-1 と同じコマンドを、DC02 と FS01 のターミナルで実行します。", "Rename-Computer に -Restart を付けると、そのまま再起動します。"],
    cmds: ["DC02> New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 10.30.10.12 -PrefixLength 24 -DefaultGateway 10.30.10.1", "DC02> Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.30.10.11", "DC02> Rename-Computer -NewName DC02 -Restart", "FS01> New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 10.30.10.21 -PrefixLength 24 -DefaultGateway 10.30.10.1", "FS01> Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.30.10.11,10.30.10.12", "FS01> Rename-Computer -NewName FS01 -Restart"],
    cmdsNote: "「DC02>」のように書いたコマンドは、そのサーバーのターミナルに入ります",
    solve() { for (const [id, ip, dns] of [["DC02", "10.30.10.12", "10.30.10.11"], ["FS01", "10.30.10.21", "10.30.10.11,10.30.10.12"]]) { if (!nicOk(id, ip)) sh(id, [`New-NetIPAddress -InterfaceAlias Ethernet -IPAddress ${ip} -PrefixLength 24 -DefaultGateway 10.30.10.1`]); sh(id, [`Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses ${dns}`]); if (M(id).name !== id) sh(id, [`Rename-Computer -NewName ${id} -Restart`]); } } },

  // ===== AD を作る =====
  { id: "B-1", group: "AD を作る（フォレストと DC）", title: "DC01 に AD DS の役割を入れる", mid: "DC01", needs: ["A-1"],
    why: "Windows Server は、入れた「役割」によって仕事が決まります。ドメイン コントローラーにするには、まず「Active Directory ドメイン サービス（AD DS）」の役割を入れます。-IncludeManagementTools を付けると、管理用のツール（グループ ポリシーの管理・AD の PowerShell など）も一緒に入ります。",
    goals: [
      { t: "AD DS の役割（AD-Domain-Services）を入れた", f: () => !!M("DC01").feat["AD-Domain-Services"] },
      { t: "管理ツール（グループ ポリシーの管理・AD の PowerShell モジュール）も入った", f: () => !!M("DC01").feat.GPMC && !!M("DC01").feat["RSAT-AD-PowerShell"] },
    ],
    hints: ["Get-WindowsFeature で、入っている役割と入っていない役割の一覧が出ます（[X] が入っているもの）。", "役割を入れただけでは、まだ DC ではありません（次の B-2 で昇格します）。"],
    cmds: ["Get-WindowsFeature AD-Domain-Services", "Install-WindowsFeature AD-Domain-Services -IncludeManagementTools"],
    solve() { sh("DC01", ["Install-WindowsFeature AD-Domain-Services -IncludeManagementTools"]); } },
  { id: "B-2", group: "AD を作る（フォレストと DC）", title: "新しいフォレスト corp.example.com を作る", mid: "DC01", needs: ["B-1"],
    why: "1 台目の DC を作ると、同時に「フォレスト」と「ドメイン」が生まれます。ドメイン名は、会社が持っているドメインのサブドメイン（corp.example.com）にするのがマイクロソフトのおすすめで、あとから簡単には変えられません。機能レベルは Windows Server 2025 にします。",
    story: "ディレクトリ サービス復元モード（DSRM）の管理者パスワードは、AD が壊れたときの修復に使います。演習では Dsrm-Lab#2026（架空の値）にします。終わると自動で再起動します。",
    goals: [
      { t: "フォレストとドメイン corp.example.com（NetBIOS 名 CORP）ができた", f: () => !!S.ad && S.ad.domain === "corp.example.com" && S.ad.nb === "CORP" },
      { t: "ドメインとフォレストの機能レベルが Windows Server 2025", f: () => sOK(() => S.ad.dfl === "Windows2025" && S.ad.ffl === "Windows2025") },
      { t: "DC01 がドメイン コントローラーになり、DNS サーバーも動いている", f: () => isDc(M("DC01")) && svcUp(M("DC01"), "DNS") },
    ],
    hints: ["Install-ADDSForest -DomainName … -DomainNetbiosName … -ForestMode Win2025 -DomainMode Win2025 -InstallDns", "途中で DSRM のパスワードを 2 回聞かれ、最後に「続行しますか?」と聞かれます（Y）。", "DNS の委任の警告は、社内だけで使うドメインなら気にしなくて大丈夫です。"],
    cmds: ["Install-ADDSForest -DomainName corp.example.com -DomainNetbiosName CORP -ForestMode Win2025 -DomainMode Win2025 -InstallDns"],
    solve() { sh("DC01", ["Install-ADDSForest -DomainName corp.example.com -DomainNetbiosName CORP -ForestMode Win2025 -DomainMode Win2025 -InstallDns"], [PW.dsrm, PW.dsrm, "Y"]); } },
  { id: "B-3", group: "AD を作る（フォレストと DC）", title: "できたドメインを確かめる", mid: "DC01", needs: ["B-2"],
    why: "作ったら、すぐに「正しくできたか」を確かめるのが構築の基本です。ドメインの情報、DC を探すための DNS の SRV レコード、DC の健康診断（dcdiag）、5 つの FSMO の役割の持ち主を見ます。",
    goals: [
      { t: "Get-ADDomain でドメインの情報を見た", f: () => ran("DC01", "getaddomain") },
      { t: "DC を探すための SRV レコード（_ldap._tcp.dc._msdcs.corp.example.com）を引けた", f: () => ran("DC01", "srv") },
      { t: "dcdiag で DC01 にエラーがないことを確かめた", f: () => ran("DC01", "dcdiag:DC01:1") },
      { t: "netdom query fsmo で FSMO の役割の持ち主を見た", f: () => ran("DC01", "fsmo") },
    ],
    hints: ["PC はドメインに入るとき、DNS で「_ldap._tcp.dc._msdcs.ドメイン名」の SRV レコードを引いて DC を探します。", "dcdiag /q はエラーだけを表示します（何も出なければ問題なし）。"],
    cmds: ["Get-ADDomain", "Resolve-DnsName -Type SRV _ldap._tcp.dc._msdcs.corp.example.com", "dcdiag /q", "netdom query fsmo"],
    solve() { sh("DC01", ["Get-ADDomain", "Resolve-DnsName -Type SRV _ldap._tcp.dc._msdcs.corp.example.com", "dcdiag", "netdom query fsmo"]); } },
  { id: "B-4", group: "AD を作る（フォレストと DC）", title: "2 台目の DC（DC02）を追加して冗長にする", mid: "DC02", needs: ["B-2", "A-2"],
    why: "DC が 1 台だけだと、その DC が止まった瞬間に社内の全員がログオンできなくなります。現場では最低 2 台の DC を置き、AD のデータを自動でコピー（レプリケーション）させます。DNS も 2 台目に入れて、お互いを DNS サーバーとして参照させます。",
    story: "DC02 では AD DS の役割を入れてから、既存のドメインに DC を追加します。資格情報は CORP\\Administrator（パスワードは DC01 のローカル管理者と同じ Lab-Admin#2026）。",
    goals: [
      { t: "DC02 がドメイン corp.example.com のドメイン コントローラーになった", f: () => isDc(M("DC02")) },
      { t: "DC02 がグローバル カタログで、DNS サーバーも動いている", f: () => sOK(() => S.ad.gc.includes("DC02") && svcUp(M("DC02"), "DNS")) },
      { t: "repadmin /replsummary で、2 台のあいだのレプリケーションにエラーがないことを確かめた", f: () => ran("DC01", "replsummary:1") || ran("DC02", "replsummary:1") },
      { t: "DC01 の DNS を「DC02 → 自分自身」の順にした（相互参照）", f: () => sOK(() => M("DC01").nic.dns[0] === "10.30.10.12" && ["10.30.10.11", "127.0.0.1"].includes(M("DC01").nic.dns[1])) },
      { t: "DC02 の DNS を「DC01 → 自分自身」の順にした", f: () => sOK(() => M("DC02").nic.dns[0] === "10.30.10.11" && ["10.30.10.12", "127.0.0.1"].includes(M("DC02").nic.dns[1])) },
    ],
    hints: ["DC02 で Install-WindowsFeature AD-Domain-Services -IncludeManagementTools を実行してから昇格します。", "Install-ADDSDomainController -DomainName corp.example.com -InstallDns -Credential (Get-Credential CORP\\Administrator)", "DC02 の DNS が DC01 を向いていないと、ドメインが見つからずに失敗します。"],
    cmds: ["DC02> Install-WindowsFeature AD-Domain-Services -IncludeManagementTools", "DC02> Install-ADDSDomainController -DomainName corp.example.com -InstallDns -Credential (Get-Credential CORP\\Administrator)", "DC02> Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.30.10.11,127.0.0.1", "DC01> Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.30.10.12,127.0.0.1", "DC01> repadmin /replsummary"],
    solve() { sh("DC02", ["Install-WindowsFeature AD-Domain-Services -IncludeManagementTools"]); if (!isDc(M("DC02"))) sh("DC02", ["Install-ADDSDomainController -DomainName corp.example.com -InstallDns -Credential (Get-Credential CORP\\Administrator)"], [S.ad && bySam("Administrator").pw, PW.dsrm, PW.dsrm, "Y"]); sh("DC02", ["Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.30.10.11,127.0.0.1"]); sh("DC01", ["Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.30.10.12,127.0.0.1", "repadmin /replsummary"]); } },
  { id: "B-5", group: "AD を作る（フォレストと DC）", title: "時刻の元を決める（PDC エミュレーターを NTP サーバーに合わせる）", mid: "DC01", needs: ["B-2"],
    why: "AD の認証（Kerberos）は、PC と DC の時刻が 5 分以上ずれると失敗します。ドメインの中では、PC → DC → PDC エミュレーターの役割を持つ DC、の順に時刻を合わせます。いちばん上の PDC エミュレーターだけは、社内の NTP サーバー（ntp1）から時刻をもらうように設定します。",
    goals: [
      { t: "DC01 の時刻の同期先を NTP サーバー 10.30.10.123 にした（/reliable:yes /update）", f: () => sOK(() => { const t = M("DC01").time; return t.type === "NTP" && /10\.30\.10\.123/.test(t.peers) && t.reliable && t.applied; }) },
      { t: "w32tm /resync で同期した", f: () => ran("DC01", "w32tm:resync") },
      { t: "w32tm /query /source で同期先が 10.30.10.123 になっていることを確かめた", f: () => ran("DC01", "w32tm:source") && /^10\.30\.10\.123/.test(timeSrc(M("DC01")) || "") },
    ],
    hints: ['w32tm /config /manualpeerlist:"10.30.10.123,0x8" /syncfromflags:manual /reliable:yes /update', "/update を付けないと、設定が Windows Time サービスに伝わりません。", "ほかの DC と PC は、ドメインの階層（domhier）に従って自動で合います。"],
    cmds: ['w32tm /config /manualpeerlist:"10.30.10.123,0x8" /syncfromflags:manual /reliable:yes /update', "w32tm /resync", "w32tm /query /source"],
    solve() { sh("DC01", ['w32tm /config /manualpeerlist:"10.30.10.123,0x8" /syncfromflags:manual /reliable:yes /update', "w32tm /resync", "w32tm /query /source"]); } },

  // ===== DNS と DHCP =====
  { id: "C-1", group: "DNS と DHCP", title: "DNS を整える（逆引きゾーンとフォワーダー）", mid: "DC01", needs: ["B-2"],
    why: "AD を入れると「corp.example.com」の前方参照ゾーンは自動でできますが、IP アドレスから名前を引く逆引きゾーンはできません（nslookup の「サーバー: UnKnown」はこのせいです）。また、社外の名前（www.example.net など）は、上位の DNS に問い合わせを回す「フォワーダー」を設定して引けるようにします。",
    goals: [
      { t: "逆引きゾーン 10.30.10.0/24（サーバー）を AD 統合で作った", f: () => sOK(() => !!S.ad.dns.zones["10.30.10.in-addr.arpa"]) },
      { t: "逆引きゾーン 10.30.20.0/24（社員 PC）を AD 統合で作った", f: () => sOK(() => !!S.ad.dns.zones["20.30.10.in-addr.arpa"]) },
      { t: "フォワーダーに上位の DNS（198.51.100.53）を設定した", f: () => sOK(() => S.ad.dns.fwd.includes(LAB.updns)) },
      { t: "DC01 から社外の名前 www.example.net を引けた", f: () => ran("DC01", "resolve:www.example.net") },
    ],
    hints: ['Add-DnsServerPrimaryZone -NetworkId "10.30.10.0/24" -ReplicationScope Domain', "Add-DnsServerForwarder -IPAddress 198.51.100.53", "作ったあと nslookup dc01 を実行すると、サーバー名が UnKnown ではなくなります。"],
    cmds: ['Add-DnsServerPrimaryZone -NetworkId "10.30.10.0/24" -ReplicationScope Domain', 'Add-DnsServerPrimaryZone -NetworkId "10.30.20.0/24" -ReplicationScope Domain', "Add-DnsServerForwarder -IPAddress 198.51.100.53", "Resolve-DnsName www.example.net", "nslookup dc01"],
    solve() { sh("DC01", ['Add-DnsServerPrimaryZone -NetworkId "10.30.10.0/24" -ReplicationScope Domain', 'Add-DnsServerPrimaryZone -NetworkId "10.30.20.0/24" -ReplicationScope Domain', "Add-DnsServerForwarder -IPAddress 198.51.100.53", "Resolve-DnsName www.example.net"]); } },
  { id: "C-2", group: "DNS と DHCP", title: "DHCP で社員の PC に IP アドレスを配る", mid: "DC01", needs: ["B-4"],
    why: "社員の PC は台数が多いので、IP アドレスは DHCP で自動で配ります。いっしょに「ゲートウェイ」「DNS サーバー（＝DC）」「DNS のドメイン名」も配るので、PC は何も設定しなくてもドメインの DC を見つけられます。AD に参加したサーバーの DHCP は、AD で「承認」しないと動きません（勝手な DHCP サーバーを防ぐしくみ）。",
    story: "PC の VLAN20 と DC の VLAN10 は別のネットワークです。core-sw01 の VLAN20 には ip helper-address 10.30.10.11 / 10.30.10.12 が入っていて、PC の DHCP の要求を DC に中継します（Catalyst の DHCP リレー）。",
    goals: [
      { t: "DC01 に DHCP サーバーの役割を入れ、AD で承認した", f: () => !!M("DC01").feat.DHCP && sOK(() => S.dhcp.auth.some((a) => /^dc01\./.test(a.dns))) },
      { t: "スコープ 10.30.20.101〜10.30.20.199（255.255.255.0）を作った", f: () => sOK(() => { const s = S.dhcp.scopes["10.30.20.0"]; return s.start === "10.30.20.101" && s.end === "10.30.20.199" && s.state === "Active"; }) },
      { t: "オプション：ルーター 10.30.20.1・DNS 10.30.10.11 と 10.30.10.12・DNS ドメイン名 corp.example.com", f: () => sOK(() => { const o = { ...S.dhcp.sopt, ...S.dhcp.scopes["10.30.20.0"].opt }; return o.router === "10.30.20.1" && o.dns.join(",") === "10.30.10.11,10.30.10.12" && o.domain === "corp.example.com"; }) },
      { t: "PC01 と PC02 が DHCP でアドレスをもらった（ipconfig /renew）", f: () => ["PC01", "PC02"].every((p) => sOK(() => !M(p).nic.apipa && inNet(M(p).nic.ip, "10.30.20.0", 24) && M(p).nic.dhcpSrv)) },
    ],
    hints: ["Install-WindowsFeature DHCP -IncludeManagementTools → Add-DhcpServerInDC", "Set-DhcpServerv4OptionValue は、DNS サーバーが本当に応答するかを確かめます（DC02 の DNS が動いている必要があります）。", "PC01・PC02 のターミナル（管理者の localadmin でサインイン中）で ipconfig /renew。"],
    cmds: ["Install-WindowsFeature DHCP -IncludeManagementTools", "Add-DhcpServerInDC", 'Add-DhcpServerv4Scope -Name "Tokyo-PC" -StartRange 10.30.20.101 -EndRange 10.30.20.199 -SubnetMask 255.255.255.0', "Set-DhcpServerv4OptionValue -ScopeId 10.30.20.0 -Router 10.30.20.1 -DnsServer 10.30.10.11,10.30.10.12 -DnsDomain corp.example.com", "PC01> ipconfig /renew", "PC02> ipconfig /renew"],
    solve() { sh("DC01", ["Install-WindowsFeature DHCP -IncludeManagementTools", "Add-DhcpServerInDC", 'Add-DhcpServerv4Scope -Name "Tokyo-PC" -StartRange 10.30.20.101 -EndRange 10.30.20.199 -SubnetMask 255.255.255.0', "Set-DhcpServerv4OptionValue -ScopeId 10.30.20.0 -Router 10.30.20.1 -DnsServer 10.30.10.11,10.30.10.12 -DnsDomain corp.example.com"]); for (const p of ["PC01", "PC02"]) { if (!M(p).sess) { const k = Object.keys(M(p).users).find((x) => x === "localadmin"); signIn(M(p), ".\\localadmin", M(p).users[k].pw); } dhcpRequest(M(p)); } } },

  // ===== OU・ユーザー・グループ =====
  { id: "D-1", group: "OU・ユーザー・グループ", title: "OU（組織単位）を設計どおりに作る", mid: "DC01", needs: ["B-2"],
    why: "OU は AD の中の「フォルダー」です。部署ごと・役割ごとに分けておくと、グループ ポリシーをまとめて当てたり、管理を任せたりできます。現場ではユーザーとコンピューターを別の OU に分けるのが定番です（ユーザー向けの設定とコンピューター向けの設定を分けて当てるため）。既定の Users・Computers は「コンテナー」なので、GPO をリンクできません。",
    story: "設計：Corp の下に Users（Sales・Accounting）、Computers（PCs・Servers）、Groups、Admins。",
    goals: [
      { t: "OU=Corp を作った", f: () => sOK(() => !!byDn(OU.corp)) },
      { t: "Users の下に Sales と Accounting を作った", f: () => sOK(() => byDn(OU.sales) && byDn(OU.acct)) },
      { t: "Computers の下に PCs と Servers を作った", f: () => sOK(() => byDn(OU.pcs) && byDn(OU.srvs)) },
      { t: "Groups と Admins を作った", f: () => sOK(() => byDn(OU.groups) && byDn(OU.admins)) },
      { t: "すべての OU が「誤って削除されないよう保護」されている", f: () => sOK(() => Object.values(OU).every((d) => byDn(d).prot)), opt: true },
    ],
    hints: ['New-ADOrganizationalUnit -Name Corp -Path "DC=corp,DC=example,DC=com"', "親の OU から順に作ります（親がないと「ディレクトリ オブジェクトが見つかりません」）。", "Get-ADOrganizationalUnit -Filter * | Format-Table Name,DistinguishedName で確認します。"],
    cmds: [`New-ADOrganizationalUnit -Name Corp -Path "${D}"`, ...["Users", "Computers", "Groups", "Admins"].map((n) => `New-ADOrganizationalUnit -Name ${n} -Path "${OU.corp}"`), `New-ADOrganizationalUnit -Name Sales -Path "${OU.users}"`, `New-ADOrganizationalUnit -Name Accounting -Path "${OU.users}"`, `New-ADOrganizationalUnit -Name PCs -Path "${OU.comps}"`, `New-ADOrganizationalUnit -Name Servers -Path "${OU.comps}"`, "Get-ADOrganizationalUnit -Filter * | Format-Table Name,DistinguishedName"],
    solve() { sh("DC01", this.cmds.filter((c) => c.startsWith("New-") && !byDn(c.replace(/^New-ADOrganizationalUnit -Name (\S+) -Path "(.+)"$/, "OU=$1,$2")))); } },
  { id: "D-2", group: "OU・ユーザー・グループ", title: "社員と管理者のユーザーを作る", mid: "DC01", needs: ["D-1"],
    why: "社員 1 人に 1 つのユーザー アカウントを作ります。最初のパスワードは仮のものにして「次回ログオン時にパスワード変更が必要」にするのが現場の基本です。管理者には、ふだん使うアカウントとは別の管理者用アカウント（adm.～）を用意し、Domain Admins に入れます。",
    story: "社員：山田 太郎（t.yamada・営業部）、佐藤 花子（h.sato・営業部）、鈴木 一郎（i.suzuki・経理部）。管理者：田中 健（adm.tanaka）。初期パスワード Init-Pass#2026、管理者は Adm-Lab#2026（どちらも架空の値）。C:\\Setup\\users.csv の一覧から一括で作ることもできます。",
    goals: [
      { t: "t.yamada と h.sato を OU=Sales に作り、有効にした", f: () => ["t.yamada", "h.sato"].every((s) => sOK(() => inOu(U(s), OU.sales) && U(s).enabled)) },
      { t: "i.suzuki を OU=Accounting に作り、有効にした", f: () => sOK(() => inOu(U("i.suzuki"), OU.acct) && U("i.suzuki").enabled) },
      { t: "adm.tanaka を OU=Admins に作り、Domain Admins に入れた", f: () => sOK(() => inOu(U("adm.tanaka"), OU.admins) && U("adm.tanaka").enabled) && member("Domain Admins", "adm.tanaka") },
      { t: "社員 3 人は「次回ログオン時にパスワード変更が必要」で、UPN（～@corp.example.com）も付いている", f: () => ["t.yamada", "h.sato", "i.suzuki"].every((s) => sOK(() => U(s).upn === `${s}@corp.example.com` && (U(s).mustChange || U(s).lastLogon))), opt: true },
    ],
    hints: ["New-ADUser は -Enabled $true を付けないと「無効」で作られます。", "パスワードがポリシー（既定は 7 文字以上・3 種類の文字）に合わないと、アカウントは無効のまま作られ、エラーになります。", "一括作成の例: Import-Csv C:\\Setup\\users.csv | ForEach-Object { New-ADUser -Name $_.Name -GivenName $_.GivenName -Surname $_.Surname -SamAccountName $_.SamAccountName -UserPrincipalName $_.UserPrincipalName -Department $_.Department -Path $_.Path -AccountPassword (ConvertTo-SecureString \"Init-Pass#2026\" -AsPlainText -Force) -ChangePasswordAtLogon $true -Enabled $true }"],
    cmds: [...USERS.map(userCmd), "Add-ADGroupMember -Identity \"Domain Admins\" -Members adm.tanaka", "Get-ADUser -Filter * -SearchBase \"OU=Corp,DC=corp,DC=example,DC=com\" | Format-Table Name,SamAccountName,Enabled"],
    solve() { sh("DC01", [...USERS.filter((u) => !U(u.sam)).map(userCmd), "Add-ADGroupMember -Identity \"Domain Admins\" -Members adm.tanaka"]); } },
  { id: "D-3", group: "OU・ユーザー・グループ", title: "グループを作る（AGDLP）", mid: "DC01", needs: ["D-2"],
    why: "アクセス許可は、ユーザー 1 人ずつではなくグループに付けます。現場の定番が AGDLP：アカウント（A）を部署の「グローバル グループ（G）」に入れ、そのグローバル グループを資源ごとの「ドメイン ローカル グループ（DL）」に入れ、フォルダーのアクセス許可（P）は DL に付けます。人の出入りは G、資源の許可は DL を見ればよくなります。",
    goals: [
      { t: "グローバル グループ GG_Sales（t.yamada・h.sato）を Groups OU に作った", f: () => sOK(() => G("GG_Sales").scope === "Global" && inOu(G("GG_Sales"), OU.groups)) && member("GG_Sales", "t.yamada") && member("GG_Sales", "h.sato") },
      { t: "グローバル グループ GG_Accounting（i.suzuki）を作った", f: () => sOK(() => G("GG_Accounting").scope === "Global" && inOu(G("GG_Accounting"), OU.groups)) && member("GG_Accounting", "i.suzuki") },
      { t: "ドメイン ローカル グループ DL_FS01_Sales_RW を作り、GG_Sales を入れた", f: () => sOK(() => G("DL_FS01_Sales_RW").scope === "DomainLocal" && inOu(G("DL_FS01_Sales_RW"), OU.groups)) && member("DL_FS01_Sales_RW", "GG_Sales") },
      { t: "ドメイン ローカル グループ DL_FS01_Acct_RW を作り、GG_Accounting を入れた", f: () => sOK(() => G("DL_FS01_Acct_RW").scope === "DomainLocal" && inOu(G("DL_FS01_Acct_RW"), OU.groups)) && member("DL_FS01_Acct_RW", "GG_Accounting") },
    ],
    hints: ["New-ADGroup -Name GG_Sales -GroupScope Global -Path \"OU=Groups,…\"", "向きに注意：グローバル グループを、ドメイン ローカル グループのメンバーにします（逆はできません）。"],
    cmds: [`New-ADGroup -Name GG_Sales -GroupScope Global -GroupCategory Security -Path "${OU.groups}"`, `New-ADGroup -Name GG_Accounting -GroupScope Global -GroupCategory Security -Path "${OU.groups}"`, `New-ADGroup -Name DL_FS01_Sales_RW -GroupScope DomainLocal -GroupCategory Security -Path "${OU.groups}"`, `New-ADGroup -Name DL_FS01_Acct_RW -GroupScope DomainLocal -GroupCategory Security -Path "${OU.groups}"`, "Add-ADGroupMember -Identity GG_Sales -Members t.yamada,h.sato", "Add-ADGroupMember -Identity GG_Accounting -Members i.suzuki", "Add-ADGroupMember -Identity DL_FS01_Sales_RW -Members GG_Sales", "Add-ADGroupMember -Identity DL_FS01_Acct_RW -Members GG_Accounting"],
    solve() { sh("DC01", this.cmds.filter((c) => !c.startsWith("New-ADGroup") || !G(c.split(" ")[2]))); } },
  { id: "D-4", group: "OU・ユーザー・グループ", title: "新しい PC の置き場所を PCs OU にする（redircmp）", mid: "DC01", needs: ["D-1"],
    why: "PC をドメインに参加させると、何も指定しなければコンピューター アカウントは既定の「Computers」コンテナーに作られます。コンテナーには GPO をリンクできないので、参加した直後の PC に会社のポリシーが当たりません。redircmp で、既定の作成先を PCs OU に変えておきます。",
    goals: [
      { t: "新しいコンピューターの既定の作成先を OU=PCs にした", f: () => sOK(() => dnKey(S.ad.redir) === dnKey(OU.pcs)) },
      { t: "Get-ADDomain の ComputersContainer で変更を確かめた", f: () => sOK(() => dnKey(S.ad.redir) === dnKey(OU.pcs)) && ran("DC01", "getaddomain", S.track.ran["DC01:redircmp"]) },
    ],
    hints: [`redircmp "${OU.pcs}"`],
    cmds: [`redircmp "${OU.pcs}"`, "Get-ADDomain"],
    solve() { sh("DC01", this.cmds); } },

  // ===== ドメイン参加 =====
  { id: "E-1", group: "ドメイン参加", title: "FS01 をドメインに参加させる（Servers OU へ）", mid: "FS01", needs: ["B-2", "A-2", "D-1"],
    why: "ファイル サーバーなどのメンバー サーバーもドメインに参加させます。サーバーは置き場所を最初から決めておくため、Add-Computer の -OUPath で Servers OU を指定します。参加すると、自分の名前を DNS に登録（動的更新）し、ドメインのグループ ポリシーを受け取るようになります。",
    goals: [
      { t: "FS01 がドメイン corp.example.com に参加した（再起動して反映）", f: () => M("FS01").dom === LAB.domain },
      { t: "FS01 のコンピューター アカウントが OU=Servers にある", f: () => sOK(() => inOu(bySam("FS01"), OU.srvs)) },
      { t: "FS01 の A レコードが DNS に登録された", f: () => sOK(() => S.ad.dns.a.fs01 === "10.30.10.21") },
    ],
    hints: [`Add-Computer -DomainName corp.example.com -OUPath "${OU.srvs}" -Credential CORP\\Administrator -Restart`, "参加に失敗したら、まず FS01 の DNS が DC を向いているか（ipconfig /all）を確かめます。"],
    cmds: [`Add-Computer -DomainName corp.example.com -OUPath "${OU.srvs}" -Credential CORP\\Administrator -Restart`, "Resolve-DnsName fs01"],
    solve() { if (!M("FS01").dom) sh("FS01", [`Add-Computer -DomainName corp.example.com -OUPath "${OU.srvs}" -Credential CORP\\Administrator -Restart`]); } },
  { id: "E-2", group: "ドメイン参加", title: "PC01・PC02 をドメインに参加させて、社員がサインインする", mid: "PC01", needs: ["C-2", "D-2", "D-4"],
    why: "社員の PC をドメインに参加させると、社員は自分のドメインのアカウントでどの PC にもサインインでき、会社のポリシーが自動で当たるようになります。Add-Computer の -NewName で、参加と名前の変更を 1 回で済ませられます。ドメインに参加できるのは Windows 11 の Pro・Enterprise・Education です（Home は参加できません）。",
    story: "PC01 は営業部の山田さん、PC02 は経理部の鈴木さんが使います。参加して再起動したら、「クライアント PC」の画面でサインインします（初回は新しいパスワードに変更。演習では Work-Pass#2026 にします）。",
    goals: [
      { t: "PC01 が名前 PC01 でドメインに参加し、OU=PCs に入った", f: () => M("PC01").dom === LAB.domain && M("PC01").name === "PC01" && sOK(() => inOu(bySam("PC01"), OU.pcs)) },
      { t: "PC02 が名前 PC02 でドメインに参加し、OU=PCs に入った", f: () => M("PC02").dom === LAB.domain && M("PC02").name === "PC02" && sOK(() => inOu(bySam("PC02"), OU.pcs)) },
      { t: "PC01 に CORP\\t.yamada でサインインした", f: () => sessIs("PC01", "t.yamada") },
      { t: "PC02 に CORP\\i.suzuki でサインインした", f: () => sessIs("PC02", "i.suzuki") },
    ],
    hints: ["PC01> Add-Computer -DomainName corp.example.com -NewName PC01 -Credential CORP\\Administrator -Restart", "D-4 で既定の置き場所を PCs OU にしてあれば、-OUPath を付けなくても PCs OU に入ります。", "サインインの画面で「ユーザー名」に CORP\\t.yamada と入れます。"],
    cmds: ["PC01> Add-Computer -DomainName corp.example.com -NewName PC01 -Credential CORP\\Administrator -Restart", "PC02> Add-Computer -DomainName corp.example.com -NewName PC02 -Credential CORP\\Administrator -Restart"],
    cmdsNote: "サインインは「クライアント PC」の画面で行います",
    solve() { for (const p of ["PC01", "PC02"]) { if (!M(p).dom) { if (!M(p).sess) signIn(M(p), ".\\localadmin", M(p).users.localadmin.pw); sh(p, [`Add-Computer -DomainName corp.example.com -NewName ${p} -Credential CORP\\Administrator -Restart`]); } } logon("PC01", "t.yamada"); logon("PC02", "i.suzuki"); } },

  // ===== ファイル サーバー =====
  { id: "F-1", group: "ファイル サーバー", title: "部署ごとの共有フォルダーを作る（共有と NTFS の 2 段のアクセス許可）", mid: "FS01", needs: ["E-1", "D-3", "E-2"],
    why: "共有フォルダーのアクセスは「共有のアクセス許可」と「NTFS のアクセス許可」の 2 段で決まり、厳しいほうが効きます。現場では共有のほうは広め（Domain Users に変更）にして、細かい制御は NTFS で行うのが定番です。新しいフォルダーは D:\\ のアクセス許可（BUILTIN\\Users が読める・書ける）を継承するので、継承を切ってから必要なグループだけを付けます。",
    goals: [
      { t: "FS01 に「ファイル サーバー」の役割を入れ、D:\\Share\\Sales と D:\\Share\\Accounting を作った", f: () => !!M("FS01").feat["FS-FileServer"] && !!fsKey(M("FS01"), "D:\\Share\\Sales") && !!fsKey(M("FS01"), "D:\\Share\\Accounting") },
      { t: "NTFS：継承を切り、Sales は DL_FS01_Sales_RW、Accounting は DL_FS01_Acct_RW に変更を許可した（Users は外れている）", f: () => ntfsOk("D:\\Share\\Sales", "DL_FS01_Sales_RW") && ntfsOk("D:\\Share\\Accounting", "DL_FS01_Acct_RW") },
      { t: "共有 Sales と Accounting を作った（Domain Admins はフル、Domain Users は変更）", f: () => ["Sales", "Accounting"].every((n) => sOK(() => { const s = M("FS01").shares[n]; return s.acc.some((a) => /domain users/i.test(a.who) && a.r === "Change") && s.acc.some((a) => /domain admins/i.test(a.who) && a.r === "Full"); })) },
      { t: "PC01 の山田さんが \\\\FS01\\Sales にファイルを保存できた", f: () => !!S.track.acc["t.yamada|sales|w"] },
      { t: "経理部の鈴木さんは \\\\FS01\\Sales を開けない（アクセス許可が正しく効いている）", f: () => sOK(() => S.ad && M("FS01").shares.Sales) && !canUse("i.suzuki", "Sales", false) },
    ],
    hints: ["icacls D:\\Share\\Sales で、いまのアクセス許可を見ます（(I) が付いているのは継承されたもの）。", "/inheritance:r で継承を外し、/grant で必要なグループだけを付けます。", "PC01 では「クライアント PC」のエクスプローラーで \\\\FS01\\Sales を開いてファイルを作るか、ターミナルで New-Item \\\\FS01\\Sales\\test.txt -ItemType File。"],
    cmds: ["Install-WindowsFeature FS-FileServer", "New-Item -Path D:\\Share\\Sales -ItemType Directory", "New-Item -Path D:\\Share\\Accounting -ItemType Directory", ntfsCmd("D:\\Share\\Sales", "DL_FS01_Sales_RW"), ntfsCmd("D:\\Share\\Accounting", "DL_FS01_Acct_RW"), 'New-SmbShare -Name Sales -Path D:\\Share\\Sales -FullAccess "CORP\\Domain Admins" -ChangeAccess "CORP\\Domain Users"', 'New-SmbShare -Name Accounting -Path D:\\Share\\Accounting -FullAccess "CORP\\Domain Admins" -ChangeAccess "CORP\\Domain Users"', "PC01> New-Item -Path \\\\FS01\\Sales\\test.txt -ItemType File"],
    solve() { sh("FS01", this.cmds.slice(0, 7).filter((c) => !(c.startsWith("New-Item") && fsKey(M("FS01"), c.split(" ")[2])) && !(c.startsWith("New-SmbShare") && M("FS01").shares[c.split(" ")[2]]))); logon("PC01", "t.yamada"); sh("PC01", ["New-Item -Path \\\\FS01\\Sales\\test.txt -ItemType File -Force"]); } },
  { id: "F-2", group: "ファイル サーバー", title: "部署の異動：佐藤さんを経理部へ（グループと再サインイン）", mid: "DC01", pc: "PC01", needs: ["F-1"], brkLabel: "状況を用意する",
    why: "異動は「グループを入れかえる」だけで、フォルダーのアクセス許可は触りません（AGDLP の良いところ）。ただし、グループの変更は、サインインしたときに作られる「アクセス トークン」に入るため、本人がサインインし直すまで（または Kerberos のチケットを取り直すまで）は効きません。",
    story: "「状況を用意する」を押すと、PC01 に佐藤さんがサインインした状態になります。佐藤さんを OU=Accounting に移し、GG_Sales から外して GG_Accounting に入れ、PC01 で \\\\FS01\\Accounting が開けることを確かめます。",
    goals: [
      { t: "h.sato のアカウントを OU=Accounting に移した", f: () => sOK(() => inOu(U("h.sato"), OU.acct)) },
      { t: "h.sato を GG_Sales から外し、GG_Accounting に入れた", f: () => member("GG_Accounting", "h.sato") && !member("GG_Sales", "h.sato") },
      { t: "佐藤さんが PC で \\\\FS01\\Accounting を開けた", f: () => !!S.track.acc["h.sato|accounting|r"] && S.track.acc["h.sato|accounting|r"] >= brkT("F-2") },
    ],
    hints: ["Move-ADObject -Identity (Get-ADUser h.sato) -TargetPath \"OU=Accounting,…\" のように、Get-ADUser の結果を渡すと DN を書かずに済みます。", "グループを変えた直後に開くと「アクセスが拒否されました」。PC01 で whoami /groups を見ると、まだ古いグループのままです。", "サインアウトしてサインインし直すか、PC01 のターミナルで klist purge を実行してから開き直します。"],
    cmds: [`DC01> Move-ADObject -Identity (Get-ADUser h.sato) -TargetPath "${OU.acct}"`, "DC01> Remove-ADGroupMember -Identity GG_Sales -Members h.sato -Confirm:$false", "DC01> Add-ADGroupMember -Identity GG_Accounting -Members h.sato", "PC01> whoami /groups", "PC01> klist purge", "PC01> Get-ChildItem \\\\FS01\\Accounting"],
    brk() { logon("PC01", "h.sato"); S.track["brkT_F-2"] = S.clock; },
    solve() { sh("DC01", [`Move-ADObject -Identity (Get-ADUser h.sato) -TargetPath "${OU.acct}"`, "Remove-ADGroupMember -Identity GG_Sales -Members h.sato -Confirm:$false", "Add-ADGroupMember -Identity GG_Accounting -Members h.sato"]); logon("PC01", "h.sato"); sh("PC01", ["Get-ChildItem \\\\FS01\\Accounting"]); } },

  // ===== グループ ポリシー =====
  { id: "G-1", group: "グループ ポリシー", title: "Default Domain Policy でパスワードとロックアウトを決める", tool: "gpmc", needs: ["B-2"],
    why: "ドメインのユーザーのパスワードのルール（長さ・複雑さ・有効期間）とロックアウト（何回間違えたら使えなくするか）は、ドメインにリンクした GPO（ふつうは Default Domain Policy）で決めます。OU にリンクした GPO にパスワードのポリシーを書いても、ドメインのユーザーには効きません（部署ごとに変えたいときは「細かい設定のパスワード ポリシー」を使います）。",
    story: "社内ルール：パスワードは 12 文字以上・複雑さあり。5 回間違えたら 30 分ロック、30 分でカウンターをリセット。",
    goals: [
      { t: "パスワードの長さを 12 文字にした", f: () => acctPol().pwMinLen === 12 },
      { t: "アカウント ロックアウトのしきい値を 5 回にした", f: () => acctPol().lockThr === 5 },
      { t: "ロックアウト期間とカウンターのリセットを 30 分にした", f: () => acctPol().lockDur === 30 && acctPol().lockReset === 30 && sOK(() => gpoByName("Default Domain Policy").set.lockDur === 30 && gpoByName("Default Domain Policy").set.lockReset === 30) },
      { t: "Get-ADDefaultDomainPasswordPolicy か net accounts /domain で、効いている値を確かめた", f: () => acctPol().pwMinLen === 12 && (ran("DC01", "getpwpol") || ran("DC01", "netaccounts") || ran("DC02", "getpwpol")) },
    ],
    hints: ["「管理ツール」→「グループ ポリシーの管理」→ Default Domain Policy を選んで「編集」。", "パスワードのポリシーとアカウント ロックアウトのポリシーは、コンピューターの構成 > … > アカウント ポリシー にあります。", "設定したら DC01 のターミナルで Get-ADDefaultDomainPasswordPolicy。"],
    cmds: ["Get-ADDefaultDomainPasswordPolicy", "net accounts /domain"], cmdsNote: "設定はグループ ポリシーの管理の画面で行い、確認だけターミナルで行います",
    solve() { const g = gpoByName("Default Domain Policy"); for (const [k, v] of [["pwMinLen", 12], ["lockThr", 5], ["lockDur", 30], ["lockReset", 30]]) gpoSetVal(g, k, v); sh("DC01", ["Get-ADDefaultDomainPasswordPolicy"]); } },
  { id: "G-2", group: "グループ ポリシー", title: "社員向けの GPO：画面ロックとコントロール パネルの禁止", mid: "DC01", needs: ["E-2", "D-1"],
    why: "社員みんなに同じ設定を配るのがグループ ポリシー（GPO）です。「ユーザーの構成」の設定は、ユーザーの OU にリンクしたときに効きます。Users OU にリンクすると、下の Sales・Accounting にも継承されます。設定は PC が次にポリシーを更新したとき（約 90 分ごと＋ずらし、またはサインイン時、gpupdate /force）に届きます。",
    story: "ルール：10 分（600 秒）操作がないとスクリーン セーバーになり、戻るときにパスワードが必要。コントロール パネルは社員には開かせない。GPO の名前は、ユーザー向けは U_、コンピューター向けは C_ で始めます。",
    goals: [
      { t: "GPO「U_Standard_Desktop」を作り、コントロール パネルの禁止を有効にした", f: () => gpoHas("U_Standard_Desktop", "noCpl", true) },
      { t: "スクリーン セーバー（有効・パスワードで保護・600 秒）を設定した", f: () => gpoHas("U_Standard_Desktop", "ssOn", true) && gpoHas("U_Standard_Desktop", "ssSecure", true) && gpoHas("U_Standard_Desktop", "ssTimeout", 600) },
      { t: "OU=Users,OU=Corp にリンクした", f: () => linked("U_Standard_Desktop", OU.users) },
      { t: "PC01 の山田さんに GPO が届いた（gpupdate /force）", f: () => sessApplied("PC01", "U_Standard_Desktop") },
      { t: "PC01 で gpresult /r を実行して、届いた GPO を確かめた", f: () => ran("PC01", "gpresult") && sessApplied("PC01", "U_Standard_Desktop") },
    ],
    hints: ["設定は「グループ ポリシーの管理」の画面でも、Set-GPRegistryValue でも入れられます。", "コントロール パネルの禁止のレジストリ: HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer の NoControlPanel（DWord 1）", "スクリーン セーバー: HKCU\\Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop の ScreenSaveActive・ScreenSaverIsSecure・ScreenSaveTimeOut（String）"],
    cmds: ['New-GPO -Name "U_Standard_Desktop"', 'Set-GPRegistryValue -Name "U_Standard_Desktop" -Key "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer" -ValueName NoControlPanel -Type DWord -Value 1', 'Set-GPRegistryValue -Name "U_Standard_Desktop" -Key "HKCU\\Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop" -ValueName ScreenSaveActive -Type String -Value 1', 'Set-GPRegistryValue -Name "U_Standard_Desktop" -Key "HKCU\\Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop" -ValueName ScreenSaverIsSecure -Type String -Value 1', 'Set-GPRegistryValue -Name "U_Standard_Desktop" -Key "HKCU\\Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop" -ValueName ScreenSaveTimeOut -Type String -Value 600', `New-GPLink -Name "U_Standard_Desktop" -Target "${OU.users}"`, "PC01> gpupdate /force", "PC01> gpresult /r /scope user"],
    solve() { if (!gpoByName("U_Standard_Desktop")) sh("DC01", [this.cmds[0]]); sh("DC01", this.cmds.slice(1, 5)); if (!linked("U_Standard_Desktop", OU.users)) sh("DC01", [this.cmds[5]]); if (!sessIs("PC01", "t.yamada")) logon("PC01", "t.yamada"); sh("PC01", ["gpupdate /force", "gpresult /r /scope user"]); } },
  { id: "G-3", group: "グループ ポリシー", title: "部署ごとのドライブ割り当て（基本設定のドライブ マップ）", tool: "gpmc", needs: ["F-1"],
    why: "「グループ ポリシーの基本設定（Preferences）」のドライブ マップで、サインインした社員に共有フォルダーをドライブとして見せます。「項目レベルのターゲット」でセキュリティ グループを指定すると、1 つの GPO で「営業部だけ S:、経理部だけ T:」のように出し分けられます。",
    goals: [
      { t: "GPO「U_Drive_Map」に S: → \\\\FS01\\Sales（対象: GG_Sales）を設定した", f: () => sOK(() => gpoByName("U_Drive_Map").drives.some((d) => d.letter === "S:" && nk(d.path) === nk("\\\\FS01\\Sales") && nk(d.ilt) === "gg_sales")) },
      { t: "T: → \\\\FS01\\Accounting（対象: GG_Accounting）を設定した", f: () => sOK(() => gpoByName("U_Drive_Map").drives.some((d) => d.letter === "T:" && nk(d.path) === nk("\\\\FS01\\Accounting") && nk(d.ilt) === "gg_accounting")) },
      { t: "OU=Users,OU=Corp にリンクした", f: () => linked("U_Drive_Map", OU.users) },
      { t: "PC01 の山田さんに S: ドライブが見えた", f: () => sOK(() => sessIs("PC01", "t.yamada") && M("PC01").sess.drives["S:"] && !M("PC01").sess.drives["T:"]) },
      { t: "PC02 の鈴木さんに T: ドライブが見えた", f: () => sOK(() => sessIs("PC02", "i.suzuki") && M("PC02").sess.drives["T:"] && !M("PC02").sess.drives["S:"]) },
    ],
    hints: ["「グループ ポリシーの管理」で新しい GPO を作り、編集の画面の「ドライブ マップ」に追加します（ドライブ マップは PowerShell では作れません）。", "作成・リンクだけは New-GPO と New-GPLink でもできます。", "PC で gpupdate /force するか、サインインし直すと届きます。"],
    cmds: ['New-GPO -Name "U_Drive_Map"', `New-GPLink -Name "U_Drive_Map" -Target "${OU.users}"`, "PC01> gpupdate /force", "PC02> gpupdate /force"], cmdsNote: "ドライブ マップの中身はグループ ポリシーの管理の画面で設定します",
    solve() { const g = mkDemoGpo("U_Drive_Map", {}, OU.users); gpoAddDrive(g, { letter: "S:", path: "\\\\FS01\\Sales", label: "営業部", ilt: "GG_Sales" }); gpoAddDrive(g, { letter: "T:", path: "\\\\FS01\\Accounting", label: "経理部", ilt: "GG_Accounting" }); logon("PC01", "t.yamada"); logon("PC02", "i.suzuki"); gpup("PC01", "PC02"); } },
  { id: "G-4", group: "グループ ポリシー", title: "PC 向けの GPO：USB メモリへの書き込みを禁止する", mid: "DC01", pc: "PC01", needs: ["E-2"],
    why: "情報の持ち出しを防ぐため、社員の PC では USB メモリなどのリムーバブル記憶域を使えなくします。これは「コンピューターの構成」の設定なので、PC が入っている OU（PCs）にリンクします。ユーザーの OU にリンクしても効きません。",
    goals: [
      { t: "GPO「C_PC_Baseline」で「すべてのリムーバブル記憶域クラス: すべてのアクセスを拒否」を有効にした", f: () => gpoHas("C_PC_Baseline", "usbDeny", true) },
      { t: "OU=PCs にリンクした", f: () => linked("C_PC_Baseline", OU.pcs) },
      { t: "PC01 と PC02 のコンピューターの設定に C_PC_Baseline が届いた", f: () => compApplied("PC01", "C_PC_Baseline") && compApplied("PC02", "C_PC_Baseline") },
      { t: "PC01 で USB メモリに保存しようとして、拒否されることを確かめた", f: () => !!S.track.usbDenied },
    ],
    hints: ["Set-GPRegistryValue -Key \"HKLM\\Software\\Policies\\Microsoft\\Windows\\RemovableStorageDevices\" -ValueName Deny_All -Type DWord -Value 1", "コンピューターの設定は、PC の gpupdate /force か、再起動、またはバックグラウンドの更新（約 90 分＋ずらし）で届きます。時計を進めて待ってもかまいません。", "「クライアント PC」の画面で「USB メモリを挿す」→ エクスプローラーで保存してみます。"],
    cmds: ['New-GPO -Name "C_PC_Baseline"', 'Set-GPRegistryValue -Name "C_PC_Baseline" -Key "HKLM\\Software\\Policies\\Microsoft\\Windows\\RemovableStorageDevices" -ValueName Deny_All -Type DWord -Value 1', `New-GPLink -Name "C_PC_Baseline" -Target "${OU.pcs}"`, "PC01> gpupdate /force", "PC02> gpupdate /force"],
    solve() { if (!gpoByName("C_PC_Baseline")) sh("DC01", [this.cmds[0]]); sh("DC01", [this.cmds[1]]); if (!linked("C_PC_Baseline", OU.pcs)) sh("DC01", [this.cmds[2]]); gpup("PC01", "PC02"); S.track.usbDenied = S.clock; } },
  { id: "G-5", group: "グループ ポリシー", title: "Windows LAPS で PC のローカル管理者のパスワードを管理する", mid: "DC01", needs: ["E-2"],
    why: "全部の PC のローカル管理者が同じパスワードだと、1 台が乗っ取られたときに全台へ広がります。Windows LAPS（Windows に組み込み）は、PC ごとにランダムなパスワードを作って定期的に変え、AD に暗号化して保管します。必要なときは Domain Admins が AD から取り出します。",
    story: "PC の管理用ローカル アカウントは localadmin。パスワードは 15 文字・30 日ごとに変更、保管先は Active Directory。",
    goals: [
      { t: "AD のスキーマを Windows LAPS 用に拡張した（Update-LapsADSchema）", f: () => sOK(() => S.ad.lapsSchema) },
      { t: "PCs OU のコンピューターに、自分のパスワードを書き込む権限を付けた", f: () => sOK(() => S.ad.lapsPerm.some((d) => dnKey(d) === dnKey(OU.pcs))) },
      { t: "GPO「C_PC_LAPS」で、保管先 Active Directory・アカウント localadmin・15 文字・30 日を設定し、PCs OU にリンクした", f: () => gpoHas("C_PC_LAPS", "lapsDir", "Active Directory") && gpoHas("C_PC_LAPS", "lapsAcct", "localadmin") && gpoHas("C_PC_LAPS", "lapsLen", 15) && gpoHas("C_PC_LAPS", "lapsAge", 30) && linked("C_PC_LAPS", OU.pcs) },
      { t: "PC01 のパスワードが AD に保管された", f: () => sOK(() => bySam("PC01").laps.len === 15) },
      { t: "Get-LapsADPassword で PC01 のパスワードを取り出せた", f: () => ran("DC01", "laps:get:pc01") || ran("DC02", "laps:get:pc01") },
    ],
    hints: ["LAPS の設定は「グループ ポリシーの管理」の編集の画面の、コンピューターの構成 > … > システム > LAPS にあります。", "PC01 で gpupdate /force すると、すぐにパスワードが作られます（Invoke-LapsPolicyProcessing でも可）。", "PC01 のイベント ログ（Get-WinEvent -LogName Application）に LAPS の記録が残ります。"],
    cmds: ["Update-LapsADSchema", `Set-LapsADComputerSelfPermission -Identity "${OU.pcs}"`, 'New-GPO -Name "C_PC_LAPS"', `New-GPLink -Name "C_PC_LAPS" -Target "${OU.pcs}"`, "PC01> gpupdate /force", "DC01> Get-LapsADPassword -Identity PC01 -AsPlainText"], cmdsNote: "LAPS の 4 つの設定はグループ ポリシーの管理の画面で行います",
    solve() { sh("DC01", ["Update-LapsADSchema", `Set-LapsADComputerSelfPermission -Identity "${OU.pcs}"`]); mkDemoGpo("C_PC_LAPS", { lapsDir: "Active Directory", lapsAcct: "localadmin", lapsLen: 15, lapsAge: 30 }, OU.pcs); gpup("PC01", "PC02"); sh("DC01", ["Get-LapsADPassword -Identity PC01 -AsPlainText"]); } },
  { id: "G-6", group: "グループ ポリシー", title: "GPO が効かない①：ユーザーの設定をコンピューターの OU にリンクしていた", mid: "DC01", pc: "PC01", needs: ["G-2"], brkLabel: "障害を発生させる",
    why: "GPO の「ユーザーの構成」は、ユーザーの OU にリンクして初めて効きます。コンピューターの OU（PCs）にリンクしても、サインインしたユーザーには届きません（ループバック処理を使う場合を除く）。原因は gpresult /r で「ユーザーの設定」に GPO が出ているかを見るとわかります。",
    story: "前任者が作った GPO「U_Wallpaper」（会社の壁紙）が、山田さんの PC に届いていないとの問い合わせ。",
    goals: [
      { t: "PC01 で gpresult /r を実行して、U_Wallpaper が届いていないことを確かめた", f: () => ran("PC01", "gpresult", brkT("G-6")) },
      { t: "山田さんに U_Wallpaper（壁紙）が届いた", f: () => sOK(() => sessIs("PC01", "t.yamada") && M("PC01").sess.gp.set.wallpaper && sessApplied("PC01", "U_Wallpaper")) },
    ],
    hints: ["Get-GPInheritance -Target \"OU=Users,OU=Corp,…\" で、ユーザーの OU に届いている GPO の一覧が見られます。", "U_Wallpaper のリンクを OU=PCs から外し、OU=Users,OU=Corp にリンクし直します（Remove-GPLink と New-GPLink、または画面で）。"],
    cmds: ["PC01> gpresult /r /scope user", `DC01> Get-GPInheritance -Target "${OU.users}"`, `DC01> Remove-GPLink -Name "U_Wallpaper" -Target "${OU.pcs}"`, `DC01> New-GPLink -Name "U_Wallpaper" -Target "${OU.users}"`, "PC01> gpupdate /force"],
    brk() { const g = mkDemoGpo("U_Wallpaper", { wallpaper: "\\\\FS01\\Public\\corp-wallpaper.jpg" }); for (const k of Object.keys(S.ad.links)) S.ad.links[k] = S.ad.links[k].filter((l) => l.gpo !== g.id); gpLink(OU.pcs, g.id); logon("PC01", "t.yamada"); S.track["brkT_G-6"] = S.clock; },
    solve() { sh("PC01", ["gpresult /r /scope user"]); sh("DC01", [`Remove-GPLink -Name "U_Wallpaper" -Target "${OU.pcs}"`, `New-GPLink -Name "U_Wallpaper" -Target "${OU.users}"`]); gpup("PC01"); } },
  { id: "G-7", group: "グループ ポリシー", title: "GPO が効かない②：セキュリティ フィルターで Authenticated Users を外した", mid: "DC01", pc: "PC01", needs: ["G-2", "D-3"], brkLabel: "障害を発生させる",
    why: "GPO を特定のグループだけに当てたいとき、セキュリティ フィルターから Authenticated Users を外してグループを入れます。ところが 2016 年の更新（MS16-072）以降、ユーザーの設定もコンピューター アカウントの権限で読み込むため、コンピューターが GPO を「読み取り」できないと、だれにも届きません。gpresult では「拒否 (不明な理由)」になります。",
    story: "営業部だけ画面ロックを 5 分にする GPO「U_Sales_ScreenLock」を OU=Sales にリンクし、GG_Sales だけに当てたはずが、山田さんに届いていない。",
    goals: [
      { t: "PC01 で gpresult /r を実行して、U_Sales_ScreenLock の状態を確かめた", f: () => ran("PC01", "gpresult", brkT("G-7")) },
      { t: "セキュリティ フィルターは GG_Sales のまま（Authenticated Users に「適用」は付けない）", f: () => sOK(() => { const g = gpoByName("U_Sales_ScreenLock"); return g.perms.some((p) => /gg_sales/i.test(p.who) && p.lvl === "GpoApply") && !g.perms.some((p) => /authenticated users/i.test(p.who) && p.lvl === "GpoApply"); }) },
      { t: "Domain Computers（または Authenticated Users）に「読み取り」を付けた", f: () => sOK(() => gpoByName("U_Sales_ScreenLock").perms.some((p) => /domain computers|authenticated users/i.test(p.who) && p.lvl === "GpoRead")) },
      { t: "山田さんに U_Sales_ScreenLock が届いた（画面ロックが 300 秒）", f: () => sessApplied("PC01", "U_Sales_ScreenLock") && sOK(() => M("PC01").sess.gp.set.ssTimeout === 300) },
    ],
    hints: ["gpresult /r の「フィルターで除外されたため適用されませんでした」の欄を見ます。", 'Set-GPPermission -Name "U_Sales_ScreenLock" -TargetName "Domain Computers" -TargetType Group -PermissionLevel GpoRead', "画面では「グループ ポリシーの管理」→ GPO →「委任」タブで追加できます。"],
    cmds: ["PC01> gpresult /r /scope user", 'DC01> Get-GPPermission -Name "U_Sales_ScreenLock" -All', 'DC01> Set-GPPermission -Name "U_Sales_ScreenLock" -TargetName "Domain Computers" -TargetType Group -PermissionLevel GpoRead', "PC01> gpupdate /force"],
    brk() { const g = mkDemoGpo("U_Sales_ScreenLock", { ssOn: true, ssSecure: true, ssTimeout: 300 }); g.perms = g.perms.filter((p) => !/authenticated users|domain computers/i.test(p.who)); if (!g.perms.some((p) => /gg_sales/i.test(p.who))) g.perms.push({ who: "CORP\\GG_Sales", lvl: "GpoApply" }); if (!linked("U_Sales_ScreenLock", OU.sales)) gpLink(OU.sales, g.id); logon("PC01", "t.yamada"); S.track["brkT_G-7"] = S.clock; },
    solve() { sh("PC01", ["gpresult /r /scope user"]); sh("DC01", ['Set-GPPermission -Name "U_Sales_ScreenLock" -TargetName "Domain Computers" -TargetType Group -PermissionLevel GpoRead']); gpup("PC01"); } },
  { id: "G-8", group: "グループ ポリシー", title: "継承のブロックと強制：サーバーに PC 向けの設定を届けない", mid: "DC01", needs: ["E-1", "D-1"], brkLabel: "状況を用意する",
    why: "上位（ドメイン）にリンクした GPO は、下の OU すべてに継承されます。OU で「継承のブロック」をすると上からの GPO が届かなくなりますが、上位のリンクで「強制」にした GPO だけはブロックを越えて届きます。全社で必ず守らせたいセキュリティの GPO は「強制」にしておきます。",
    story: "前任者がドメインに「C_Corp_PC_Defaults」（USB 禁止など PC 向け）をリンクしていて、FS01 でバックアップ用の USB ディスクが使えない。一方、全社の「C_Corp_Security」（ファイアウォールを有効・最後のユーザー名を表示しない）はサーバーにも必要。",
    goals: [
      { t: "OU=Servers で継承をブロックした", f: () => sOK(() => !!S.ad.blocked[dnKey(OU.srvs)]) },
      { t: "ドメインにリンクした C_Corp_Security を「強制」にした", f: () => sOK(() => linksAt(D).find((l) => l.gpo === gpoByName("C_Corp_Security").id).enf) },
      { t: "FS01 に C_Corp_Security が届き、C_Corp_PC_Defaults は届いていない（gpupdate /force）", f: () => compApplied("FS01", "C_Corp_Security") && !compApplied("FS01", "C_Corp_PC_Defaults") && sOK(() => M("FS01").gp.comp.t >= brkT("G-8")) },
      { t: "Default Domain Policy も FS01 に届いている（必要な GPO は強制にしておく）", f: () => compApplied("FS01", "Default Domain Policy") && sOK(() => M("FS01").gp.comp.t >= brkT("G-8")), opt: true },
    ],
    hints: [`Set-GPInheritance -Target "${OU.srvs}" -IsBlocked Yes`, `Set-GPLink -Name "C_Corp_Security" -Target "${D}" -Enforced Yes`, "継承をブロックすると、Default Domain Policy も届かなくなります。Get-GPInheritance で、届く GPO の一覧を確かめます。"],
    cmds: [`Get-GPInheritance -Target "${OU.srvs}"`, `Set-GPInheritance -Target "${OU.srvs}" -IsBlocked Yes`, `Set-GPLink -Name "C_Corp_Security" -Target "${D}" -Enforced Yes`, `Set-GPLink -Name "Default Domain Policy" -Target "${D}" -Enforced Yes`, "FS01> gpupdate /force", "FS01> gpresult /r /scope computer"],
    brk() { mkDemoGpo("C_Corp_Security", { fwDomain: "有効", noLastUser: true }, D); mkDemoGpo("C_Corp_PC_Defaults", { usbDeny: true }, D); gpup("FS01"); S.track["brkT_G-8"] = S.clock; },
    solve() { sh("DC01", [`Set-GPInheritance -Target "${OU.srvs}" -IsBlocked Yes`, `Set-GPLink -Name "C_Corp_Security" -Target "${D}" -Enforced Yes`, `Set-GPLink -Name "Default Domain Policy" -Target "${D}" -Enforced Yes`]); gpup("FS01"); } },

  // ===== 運用 =====
  { id: "H-1", group: "運用", title: "毎朝の点検：DC の健康診断", mid: "DC01", needs: ["B-4"],
    why: "AD は止まると会社全体が止まるので、毎日決まった点検をします。dcdiag で DC の状態、repadmin /replsummary で DC どうしのコピー（レプリケーション）、Get-Service で大事なサービス（NTDS・DNS・Netlogon・Kdc など）を見ます。",
    goals: [
      { t: "dcdiag で DC01 にエラーがない", f: () => ran("DC01", "dcdiag:DC01:1") || ran("DC02", "dcdiag:DC01:1") },
      { t: "dcdiag /s:DC02 で DC02 にエラーがない", f: () => ran("DC01", "dcdiag:DC02:1") || ran("DC02", "dcdiag:DC02:1") },
      { t: "repadmin /replsummary で失敗が 0", f: () => ran("DC01", "replsummary:1") || ran("DC02", "replsummary:1") },
      { t: "Get-Service で NTDS・DNS・Netlogon・Kdc などの状態を見た", f: () => ran("DC01", "gsv") || ran("DC02", "gsv") },
    ],
    hints: ["dcdiag /q はエラーだけを出すので、毎日の点検に向いています。", "Get-Service NTDS,DNS,Netlogon,Kdc,ADWS,W32Time"],
    cmds: ["dcdiag /q", "dcdiag /q /s:DC02", "repadmin /replsummary", "Get-Service NTDS,DNS,Netlogon,Kdc,ADWS,W32Time"],
    solve() { sh("DC01", ["dcdiag", "dcdiag /s:DC02", "repadmin /replsummary", "Get-Service NTDS,DNS,Netlogon,Kdc,ADWS,W32Time"]); } },
  { id: "H-2", group: "運用", title: "バックアップ：GPO とシステム状態", mid: "DC01", needs: ["B-2"],
    why: "GPO は設定を間違えると全社に影響するので、変更の前後に Backup-GPO で残します。DC そのものは、Windows Server バックアップで「システム状態（AD のデータベース・SYSVOL・レジストリなど）」を取ります。DC のバックアップは、AD の削除済みオブジェクトの保持期間（既定 180 日）より古いものは戻せない点にも注意します。",
    goals: [
      { t: "C:\\Backup\\GPO にすべての GPO をバックアップした", f: () => sOK(() => gpoAll().every((g) => S.ad.gpoBk.some((b) => b.gpo === g.id))) },
      { t: "DC01 に Windows Server バックアップの機能を入れた", f: () => !!M("DC01").feat["Windows-Server-Backup"] },
      { t: "システム状態のバックアップを E: に取った", f: () => M("DC01").bk.some((b) => b.type === "systemstate" && b.target === "E:") },
    ],
    hints: ["Backup-GPO はフォルダーが先にないと失敗します（New-Item で作る）。", "wbadmin start systemstatebackup -backupTarget:E: -quiet（-quiet がないと確認を聞かれます）。", "wbadmin get versions でバックアップの一覧を見られます。"],
    cmds: ["New-Item -Path C:\\Backup\\GPO -ItemType Directory", "Backup-GPO -All -Path C:\\Backup\\GPO", "Install-WindowsFeature Windows-Server-Backup", "wbadmin start systemstatebackup -backupTarget:E: -quiet", "wbadmin get versions"],
    solve() { if (!fsKey(M("DC01"), "C:\\Backup\\GPO")) sh("DC01", ["New-Item -Path C:\\Backup\\GPO -ItemType Directory -Force"]); sh("DC01", ["Backup-GPO -All -Path C:\\Backup\\GPO", "Install-WindowsFeature Windows-Server-Backup", "wbadmin start systemstatebackup -backupTarget:E: -quiet"]); } },
  { id: "H-3", group: "運用", title: "AD のごみ箱を有効にする", mid: "DC01", needs: ["B-2"],
    why: "AD のごみ箱を有効にしておくと、誤って消したユーザーやグループを、所属グループなどの情報ごと元に戻せます。いちど有効にすると無効には戻せませんが、現場では有効にするのが一般的です（既定では無効）。",
    goals: [{ t: "AD のごみ箱（Recycle Bin Feature）を有効にした", f: () => sOK(() => S.ad.recycle) }],
    hints: ["Enable-ADOptionalFeature -Identity 'Recycle Bin Feature' -Scope ForestOrConfigurationSet -Target corp.example.com", "Get-ADOptionalFeature -Filter * で、EnabledScopes に値が入っていれば有効です。"],
    cmds: ["Enable-ADOptionalFeature -Identity 'Recycle Bin Feature' -Scope ForestOrConfigurationSet -Target corp.example.com", "Get-ADOptionalFeature -Filter *"],
    solve() { if (!S.ad.recycle) sh("DC01", [this.cmds[0]]); } },
  { id: "H-4", group: "運用", title: "DC01 の保守の前に FSMO の役割を DC02 に移す", mid: "DC01", needs: ["B-4", "B-5"],
    why: "DC01 を長く止める保守（OS の入れかえなど）の前には、5 つの FSMO の役割を DC02 に「転送」しておきます。PDC エミュレーターが移ると時刻の元も DC02 になるので、DC02 を NTP サーバーに合わせ、DC01 はドメインの階層に戻します。",
    goals: [
      { t: "5 つの FSMO の役割をすべて DC02 に移した", f: () => sOK(() => Object.values(S.ad.fsmo).every((v) => v === "DC02")) },
      { t: "DC02 の時刻の同期先を NTP サーバー 10.30.10.123 にした", f: () => sOK(() => { const t = M("DC02").time; return t.type === "NTP" && /10\.30\.10\.123/.test(t.peers) && t.reliable && t.applied; }) },
      { t: "DC01 の時刻をドメインの階層（domhier）に戻した", f: () => sOK(() => M("DC01").time.type === "NT5DS" && !M("DC01").time.reliable) },
      { t: "netdom query fsmo で、役割の持ち主が DC02 になったことを確かめた", f: () => sOK(() => Object.values(S.ad.fsmo).every((v) => v === "DC02")) && (ran("DC01", "fsmo", S.track.ran["DC01:fsmomove"] || S.track.ran["DC02:fsmomove"]) || ran("DC02", "fsmo", S.track.ran["DC01:fsmomove"] || S.track.ran["DC02:fsmomove"])) },
    ],
    hints: ["Move-ADDirectoryServerOperationMasterRole -Identity DC02 -OperationMasterRole PDCEmulator,RIDMaster,InfrastructureMaster,SchemaMaster,DomainNamingMaster", "役割の持ち主が壊れて戻らないときだけ、-Force で強制的に移す（取り上げる）。", 'DC01> w32tm /config /syncfromflags:domhier /reliable:no /update'],
    cmds: ["DC01> Move-ADDirectoryServerOperationMasterRole -Identity DC02 -OperationMasterRole PDCEmulator,RIDMaster,InfrastructureMaster,SchemaMaster,DomainNamingMaster", 'DC02> w32tm /config /manualpeerlist:"10.30.10.123,0x8" /syncfromflags:manual /reliable:yes /update', "DC02> w32tm /resync", "DC01> w32tm /config /syncfromflags:domhier /reliable:no /update", "DC01> netdom query fsmo"],
    solve() { sh("DC01", ["Move-ADDirectoryServerOperationMasterRole -Identity DC02 -OperationMasterRole PDCEmulator,RIDMaster,InfrastructureMaster,SchemaMaster,DomainNamingMaster"]); sh("DC02", ['w32tm /config /manualpeerlist:"10.30.10.123,0x8" /syncfromflags:manual /reliable:yes /update', "w32tm /resync"]); sh("DC01", ["w32tm /config /syncfromflags:domhier /reliable:no /update", "netdom query fsmo"]); } },

  // ===== 障害対応 =====
  { id: "I-1", group: "障害対応", title: "「サインインできません」：アカウントのロックアウト", mid: "DC01", pc: "PC01", needs: ["G-1", "E-2"], brkLabel: "障害を発生させる",
    why: "ロックアウトは、パスワードを決まった回数まちがえたときに、アカウントを一時的に使えなくするしくみです。原因が「古いパスワードを覚えたアプリや PC」のこともあるので、ロック解除だけでなく、どこから失敗しているか（PDC エミュレーターのイベント ID 4740 の「呼び出し元コンピューター名」）も確かめます。",
    story: "山田さんから「PC01 にサインインできない」と電話。",
    goals: [
      { t: "Search-ADAccount -LockedOut で、ロックされたアカウントを見つけた", f: () => ran("DC01", "searchlocked", brkT("I-1")) || ran("DC02", "searchlocked", brkT("I-1")) },
      { t: "PDC エミュレーターのセキュリティ ログ（イベント ID 4740）で、失敗した PC を確かめた", f: () => ["DC01", "DC02"].some((d) => ran(d, "ev4740", brkT("I-1"))) },
      { t: "t.yamada のロックを解除した", f: () => sOK(() => !U("t.yamada").locked) && ["DC01", "DC02"].some((d) => ran(d, "unlock:t.yamada", brkT("I-1"))) },
      { t: "山田さんが PC01 にサインインできた", f: () => sessIs("PC01", "t.yamada") && sOK(() => M("PC01").sess.t >= brkT("I-1")) },
    ],
    hints: ["Search-ADAccount -LockedOut -UsersOnly", "Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4740} | Format-List（PDC エミュレーターの DC で。netdom query fsmo で確認）", "Unlock-ADAccount -Identity t.yamada"],
    cmds: ["Search-ADAccount -LockedOut -UsersOnly", "netdom query fsmo", "Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4740} | Format-List", "Unlock-ADAccount -Identity t.yamada"],
    brk() { const m = M("PC01"); if (m.sess) signOut(m); const u = U("t.yamada"); const thr = acctPol().lockThr || 5; for (let i = 0; i < thr; i++) { signIn(m, "CORP\\t.yamada", "Old-Pass#2025"); } S.track["brkT_I-1"] = S.clock; },
    solve() { const pdc = S.ad.fsmo.pdc; sh(pdc, ["Search-ADAccount -LockedOut -UsersOnly", "Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4740} | Format-List", "Unlock-ADAccount -Identity t.yamada"]); logon("PC01", "t.yamada"); } },
  { id: "I-2", group: "障害対応", title: "「共有もポリシーも届かない」：PC02 の DNS の設定ミス", mid: "PC02", pc: "PC02", needs: ["E-2", "F-1"], brkLabel: "障害を発生させる",
    why: "ドメインの PC は、DNS で DC を見つけます。PC の DNS サーバーを社外の DNS（8.8.8.8 など）に手で変えてしまうと、DC も社内のサーバーも見つからなくなります。キャッシュの資格情報でサインインだけはできてしまうので、「ネットはつながるのに社内が全部だめ」という症状になります。",
    story: "鈴木さんから「T: ドライブが開けない」。PC02 の DNS を、だれかが手で 8.8.8.8 に変えたようです。直すには管理者の権限が必要です（ドメインの管理者はいま DC に問い合わせできないので、ローカルの localadmin を使います。LAPS を設定済みなら、パスワードは AD から取り出します）。",
    goals: [
      { t: "PC02 で gpupdate か nltest /dsgetdc を実行して、DC が見つからないことを確かめた", f: () => ran("PC02", "gpupdate", brkT("I-2")) || ran("PC02", "dsgetdc", brkT("I-2")) || sOK(() => M("PC02").gp.err) },
      { t: "PC02 の DNS を DHCP からもらう設定（DC）に戻した", f: () => sOK(() => !M("PC02").nic.dns.length && dnsServersOf(M("PC02"))[0] === "10.30.10.11") },
      { t: "PC02 で gpupdate /force が成功した", f: () => sOK(() => M("PC02").gp.comp.t >= brkT("I-2") && !M("PC02").gp.err) },
      { t: "鈴木さんが \\\\FS01\\Accounting を開けた", f: () => sOK(() => S.track.acc["i.suzuki|accounting|r"] >= brkT("I-2")) },
    ],
    hints: ["PC02> ipconfig /all で DNS サーバーを確かめます。", "サインアウトして .\\localadmin でサインイン（パスワードは DC01> Get-LapsADPassword -Identity PC02 -AsPlainText）。", "Set-DnsClientServerAddress -InterfaceAlias Ethernet -ResetServerAddresses で DHCP の値に戻ります。"],
    cmds: ["PC02> ipconfig /all", "PC02> nltest /dsgetdc:corp.example.com", "DC01> Get-LapsADPassword -Identity PC02 -AsPlainText", "PC02> Set-DnsClientServerAddress -InterfaceAlias Ethernet -ResetServerAddresses", "PC02> gpupdate /force"],
    cmdsNote: "途中でサインインするユーザーを切りかえます（クライアント PC の画面）",
    brk() { const m = M("PC02"); if (!sessIs("PC02", "i.suzuki")) logon("PC02", "i.suzuki"); signOut(m); m.nic.dns = ["8.8.8.8"]; const u = U("i.suzuki"); signIn(m, "CORP\\i.suzuki", u.pw); S.track["brkT_I-2"] = S.clock; },
    solve() { const m = M("PC02"); signOut(m); signIn(m, ".\\localadmin", m.users.localadmin.pw); sh("PC02", ["nltest /dsgetdc:corp.example.com", "Set-DnsClientServerAddress -InterfaceAlias Ethernet -ResetServerAddresses", "gpupdate /force"]); logon("PC02", "i.suzuki"); sh("PC02", ["Get-ChildItem \\\\FS01\\Accounting"]); } },
  { id: "I-3", group: "障害対応", title: "「信頼関係に失敗しました」：PC01 のセキュア チャネルの修復", mid: "PC01", pc: "PC01", needs: ["G-5"], brkLabel: "障害を発生させる",
    why: "ドメインの PC は、自分のコンピューター アカウントのパスワードを DC と共有していて、30 日ごとに自動で変えます。古いバックアップやスナップショットから PC を戻すと、PC 側のパスワードが古くなり、ドメインのユーザーでサインインできなくなります。ローカルの管理者でサインインし、Test-ComputerSecureChannel -Repair で直せます（ドメインから外して入れ直さなくてよい）。",
    story: "PC01 をスナップショットから戻したら、山田さんがサインインできなくなりました。",
    goals: [
      { t: "PC01 に .\\localadmin でサインインした（パスワードは LAPS で AD から取り出す）", f: () => sOK(() => M("PC01").sess && M("PC01").sess.local) || ran("PC01", "tcsc:repair", brkT("I-3")) },
      { t: "Test-ComputerSecureChannel -Repair で信頼関係を直した", f: () => ran("PC01", "tcsc:repair", brkT("I-3")) && sOK(() => bySam("PC01").pwVer === M("PC01").machPw) },
      { t: "山田さんが PC01 にサインインできた", f: () => sessIs("PC01", "t.yamada") && sOK(() => M("PC01").sess.t >= brkT("I-3")) && sOK(() => bySam("PC01").pwVer === M("PC01").machPw) },
    ],
    hints: ["DC01> Get-LapsADPassword -Identity PC01 -AsPlainText", "PC01> Test-ComputerSecureChannel（False なら壊れている）", "PC01> Test-ComputerSecureChannel -Repair -Credential CORP\\adm.tanaka"],
    cmds: ["DC01> Get-LapsADPassword -Identity PC01 -AsPlainText", "PC01> Test-ComputerSecureChannel", "PC01> Test-ComputerSecureChannel -Repair -Credential CORP\\adm.tanaka"],
    cmdsNote: "localadmin でのサインインはクライアント PC の画面で行います",
    brk() { const m = M("PC01"); if (m.sess) signOut(m); m.machPw = Math.max(0, m.machPw - 1); S.track["brkT_I-3"] = S.clock; },
    solve() { const m = M("PC01"); if (m.sess) signOut(m); signIn(m, ".\\localadmin", m.users.localadmin.pw); sh("PC01", ["Test-ComputerSecureChannel -Repair -Credential CORP\\adm.tanaka"]); logon("PC01", "t.yamada"); } },
  { id: "I-4", group: "障害対応", title: "「新入社員のアカウントが DC01 で見えない」：レプリケーションが止まった", mid: "DC01", needs: ["B-4", "D-1"], brkLabel: "障害を発生させる",
    why: "DC どうしは RPC（TCP 135 番と、49152〜65535 番の動的なポート）で AD のデータをコピーし合います。途中のファイアウォールでこのポートを止めると、片方で作ったユーザーがもう片方に届かなくなります。repadmin のエラー 1722「RPC サーバーを利用できません」が目印です。",
    story: "ヘルプデスクが DC02 で新入社員「小林 恵（k.kobayashi）」を作ったのに、DC01 で探しても見つからない。前日、DC02 にだれかが一時的なファイアウォールの規則を入れたらしい。",
    goals: [
      { t: "repadmin /replsummary でエラー 1722 を確かめた", f: () => ["DC01", "DC02"].some((d) => ran(d, "replsummary:0", brkT("I-4"))) },
      { t: "DC02 の、RPC を止めているファイアウォールの規則を消した（または無効にした）", f: () => sOK(() => !M("DC02").fwRules.some((r) => r.en && r.act === "Block")) },
      { t: "repadmin /syncall /AdeP で同期し、replsummary の失敗が 0 になった", f: () => ["DC01", "DC02"].some((d) => ran(d, "replsummary:1", brkT("I-4"))) && replState().ok },
      { t: "DC01 で Get-ADUser k.kobayashi が見つかった", f: () => ran("DC01", "getaduser", brkT("I-4")) && sOK(() => !U("k.kobayashi").only) },
    ],
    hints: ["DC01> Test-NetConnection DC02 -Port 135", "DC02> Get-NetFirewallRule -Action Block -Enabled True", "DC02> Remove-NetFirewallRule -Name Block-RPC-Temp"],
    cmds: ["DC01> repadmin /replsummary", "DC01> Test-NetConnection DC02 -Port 135", "DC02> Get-NetFirewallRule -Action Block -Enabled True", "DC02> Remove-NetFirewallRule -Name Block-RPC-Temp", "DC01> repadmin /syncall /AdeP", "DC01> repadmin /replsummary", "DC01> Get-ADUser k.kobayashi"],
    brk() { const d2 = M("DC02"); d2.fwRules = d2.fwRules.filter((r) => r.name !== "Block-RPC-Temp"); d2.fwRules.push({ name: "Block-RPC-Temp", disp: "一時的な遮断（RPC）", dir: "Inbound", act: "Block", ports: "135,49152-65535", en: true }); replSync(); const old = U("k.kobayashi"); if (old) delete S.ad.objs[old.guid]; S.ad.writeDc = "DC02"; const u = mkObj("user", "小林 恵", byDn(OU.sales) ? OU.sales : `CN=Users,${D}`, { sam: "k.kobayashi", upn: "k.kobayashi@corp.example.com", given: "恵", sn: "小林", dept: "営業部", pw: PW.init, mustChange: true, enabled: true }); u.only = "DC02"; S.track["brkT_I-4"] = S.clock; },
    solve() { sh("DC01", ["repadmin /replsummary"]); sh("DC02", ["Remove-NetFirewallRule -Name Block-RPC-Temp"]); sh("DC01", ["repadmin /syncall /AdeP", "repadmin /replsummary", "Get-ADUser k.kobayashi"]); } },
  { id: "I-5", group: "障害対応", title: "「佐藤さんのアカウントを消してしまった」：AD のごみ箱から戻す", mid: "DC01", needs: ["H-3", "D-3"], brkLabel: "障害を発生させる",
    why: "AD のごみ箱が有効なら、消したアカウントを、所属していたグループやパスワードなどの情報ごと戻せます。Get-ADObject に -IncludeDeletedObjects を付けて探し、Restore-ADObject で戻します。",
    story: "退職者のアカウントを消すつもりで、まちがえて佐藤さん（h.sato）を消してしまった。",
    goals: [
      { t: "Get-ADObject -IncludeDeletedObjects で、削除された h.sato を見つけた", f: () => ran("DC01", "getdeleted", brkT("I-5")) || ran("DC02", "getdeleted", brkT("I-5")) },
      { t: "h.sato を元の OU に戻した", f: () => sOK(() => U("h.sato") && !U("h.sato").deleted && dnKey(parentDn(U("h.sato").dn)) === dnKey(S.track.hsatoOu || OU.sales)) },
      { t: "所属していたグループも元どおり（有効なまま）", f: () => sOK(() => U("h.sato").enabled && (S.track.hsatoGroups || []).every((g) => S.ad.objs[g] && S.ad.objs[g].members.includes(U("h.sato").guid))) },
    ],
    hints: ["Get-ADObject -Filter 'SamAccountName -eq \"h.sato\"' -IncludeDeletedObjects", "見つかったら、そのまま | Restore-ADObject につなげます。"],
    cmds: ["Get-ADObject -Filter 'SamAccountName -eq \"h.sato\"' -IncludeDeletedObjects", "Get-ADObject -Filter 'SamAccountName -eq \"h.sato\"' -IncludeDeletedObjects | Restore-ADObject", "Get-ADUser h.sato -Properties MemberOf"],
    brk() { const u = U("h.sato"); if (!u) return; S.track.hsatoOu = parentDn(u.dn); S.track.hsatoGroups = directGroups(u).map((g) => g.guid); for (const m of Object.values(S.m)) if (m.sess && nk(m.sess.user) === "h.sato") signOut(m); delObj(u); S.track["brkT_I-5"] = S.clock; },
    solve() { sh("DC01", ["Get-ADObject -Filter 'SamAccountName -eq \"h.sato\"' -IncludeDeletedObjects | Restore-ADObject"]); S.track.ran["DC01:getdeleted"] = S.clock; } },
];
const MI = Object.fromEntries(MISSIONS.map((x) => [x.id, x]));
const GROUPS = [...new Set(MISSIONS.map((m) => m.group))];
function goalsState(ms) { return ms.goals.map((g) => { let v = false; try { v = !!g.f(); } catch (e) { v = false; } return { ...g, ok: v }; }); }
function missionDone(id) { const ms = MI[id]; if (ms.brk && !S.track["brk_" + id]) return false; return goalsState(ms).every((g) => g.ok || g.opt); }
function prepare(id, seen = new Set()) {
  for (const n of MI[id].needs || []) {
    if (seen.has(n)) continue; seen.add(n);
    if (!missionDone(n)) { prepare(n, seen); const ms = MI[n]; if (ms.brk && !S.track["brk_" + n]) { doOp(() => ms.brk()); S.track["brk_" + n] = true; } const r = doOp(() => ms.solve()); if (!r.ok && typeof console !== "undefined") console.warn("solve", n, r.e); }
    if (missionDone(n)) S.done[n] = true;
  }
}
