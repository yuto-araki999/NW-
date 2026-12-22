// ===== コマンド（AD DS の構築・AD のオブジェクト・ドメイン参加・LAPS・診断ツール） =====
const ADNS = "Microsoft.ActiveDirectory.Management.Commands.";
const adFq = (cmd, k) => `${k},${ADNS}${cmd.replace("-", "")}`;
function adDc(m, server, cmd) {
  const none = () => fail(cmd, "Active Directory Web サービスを実行している既定のサーバーが見つかりません。", `ResourceUnavailable: (:) [${cmd}], ADServerDownException`, adFq(cmd, "ActiveDirectoryServer:1355"));
  if (!S.ad) none();
  if (server) { const r = resolveName(m, str(server)); const d = r.ok && r.ip ? hostAt(r.ip) || (r.self ? m : null) : null; if (!d || !isDc(d) || !svcUp(d, "NTDS") || !svcUp(d, "ADWS") || (d !== m && !tcp(m, d.nic.ip, 9389).ok)) fail(cmd, "サーバーが動作していないため、サーバーに接続できません。", `ResourceUnavailable: (:) [${cmd}], ADServerDownException`, adFq(cmd, "ActiveDirectoryServer:0")); return d; }
  if (isDc(m) && svcUp(m, "NTDS") && svcUp(m, "ADWS")) return m;
  const l = locateDc(m); if (l.ok && svcUp(l.dc, "ADWS") && tcp(m, l.dc.nic.ip, 9389).ok) return l.dc;
  none();
}
const notFound = (cmd, id) => fail(cmd, `ID: '${str(id)}' のオブジェクトが '${LAB.ddn}' の下に見つかりません。`, `ObjectNotFound: (${str(id)}:AD${cmd.split("-AD")[1] || "Object"}) [${cmd}], ADIdentityNotFoundException`, adFq(cmd, "ActiveDirectoryCmdlet:Microsoft.ActiveDirectory.Management.ADIdentityNotFoundException"));
function idObj(cls, id, dc, cmd) {
  if (id && typeof id === "object") { const g = id._guid || id.ObjectGUID; const o = S.ad.objs[g]; if (o && !o.deleted) return o; notFound(cmd, id._str || id.Name); }
  const s = str(id).trim(); if (!s) fail(cmd, "Identity を指定してください。");
  const L = adObjs(dc.id).filter((o) => (Array.isArray(cls) ? cls.includes(o.cls) : !cls || o.cls === cls));
  const o = L.find((o) => dnKey(o.dn) === dnKey(s)) || L.find((o) => nk(o.guid) === nk(s.replace(/[{}]/g, ""))) || L.find((o) => o.sid && o.sid === s) || (cls !== "organizationalUnit" && L.find((o) => o.sam && (nk(o.sam) === nk(s) || (o.cls === "computer" && nk(o.sam) === nk(s) + "$"))));
  if (!o) notFound(cmd, s);
  return o;
}
const under = (o, base, scope) => { const b = dnKey(base), d = dnKey(o.dn); if (nk(scope) === "base") return d === b; if (nk(scope) === "onelevel") return dnKey(parentDn(o.dn)) === b; return d === b || d.endsWith("," + b); };
function adFilter(L, filter, viewer) {
  const f = filter && typeof filter === "object" && "_sb" in filter ? filter._sb : str(filter);
  if (!f.trim() || f.trim() === "*") return L;
  return L.filter((o) => { const v = viewer(o, ["*"]); return f.split(/\s+-and\s+/i).every((p) => whereTest(v, p.trim())); });
}
const tfmt = (t) => (t ? winDate(t) : "");
function viewOf(o, props) {
  const all = props && arr(props).some((p) => p === "*"); const want = (p) => all || arr(props).some((x) => nk(x) === nk(p));
  const v = { DistinguishedName: o.dn, Name: o.name, ObjectClass: o.cls, ObjectGUID: o.guid };
  const ex = {};
  if (o.cls === "user") {
    Object.assign(v, { Enabled: o.enabled, GivenName: o.given || "", SamAccountName: o.sam, SID: o.sid, Surname: o.sn || "", UserPrincipalName: o.upn || "" });
    const X = { LockedOut: !!o.locked, MemberOf: directGroups(o).map((g) => g.dn), Department: o.dept || "", Title: o.title || "", Description: o.desc || "", DisplayName: o.display || "", PasswordLastSet: tfmt(o.pwT), LastLogonDate: tfmt(o.lastLogon), BadLogonCount: o.badPw || 0, Created: tfmt(o.created), Modified: tfmt(o.changed), PasswordNeverExpires: !!o.pwNever, CannotChangePassword: false, ProtectedFromAccidentalDeletion: !!o.prot };
    for (const [k, x] of Object.entries(X)) if (want(k)) ex[k] = x;
  } else if (o.cls === "group") {
    Object.assign(v, { GroupCategory: o.cat, GroupScope: o.scope, SamAccountName: o.sam, SID: o.sid });
    const X = { Members: o.members.map((g) => (S.ad.objs[g] || {}).dn).filter(Boolean), MemberOf: directGroups(o).map((g) => g.dn), Description: o.desc || "", Created: tfmt(o.created) };
    for (const [k, x] of Object.entries(X)) if (want(k)) ex[k] = x;
  } else if (o.cls === "computer") {
    Object.assign(v, { DNSHostName: o.dns || "", Enabled: o.enabled, SamAccountName: o.sam, SID: o.sid, UserPrincipalName: "" });
    const X = { OperatingSystem: o.os || "", OperatingSystemVersion: o.osv || "", IPv4Address: (Object.values(S.m).find((m) => nk(m.name) === nk(o.name)) || { nic: {} }).nic.ip || "", MemberOf: directGroups(o).map((g) => g.dn), Created: tfmt(o.created), LastLogonDate: tfmt(o.created), "msLAPS-PasswordExpirationTime": o.laps ? String(o.laps.exp * 10000 + 116444736000000000) : "" };
    for (const [k, x] of Object.entries(X)) if (want(k)) ex[k] = x;
  } else if (o.cls === "organizationalUnit") {
    Object.assign(v, { City: "", Country: "", LinkedGroupPolicyObjects: linksAt(o.dn).map((l) => `cn={${l.gpo}},cn=policies,cn=system,${LAB.ddn}`), ManagedBy: "", PostalCode: "", State: "", StreetAddress: "" });
    if (want("ProtectedFromAccidentalDeletion")) ex.ProtectedFromAccidentalDeletion = !!o.prot; if (want("Description")) ex.Description = o.desc || "";
  }
  const out = { ...v, ...ex }; const keys = Object.keys(out).sort((a, b) => (nk(a) < nk(b) ? -1 : 1));
  const r = Object.fromEntries(keys.map((k) => [k, out[k]])); r._v = keys; r._guid = o.guid; r._str = o.dn; r._t = "ad"; r.isDeleted = !!o.deleted;
  return r;
}
VIEWS.ad = { fmt: "list" };
const adWrite = (dc) => { S.ad.writeDc = dc.id; };
const credOk = (c, needAdmin) => { if (!c || !S.ad) return null; const sam = str(c.UserName || c).replace(/^.*\\/, "").replace(/@.*$/, ""); const u = userByUpnOrSam(sam); if (!u || !u.enabled || u.pw !== secOf(c)) return null; if (needAdmin && !tokenOf(u).has("domain admins")) return "noadmin"; return u; };
const pend = (m) => { if (m.needReboot) fail("", "コンピューター名の変更など、再起動が必要な変更が保留中です。先に再起動してください。"); };

// ---- AD DS の構築（ADDSDeployment モジュール） ----
const DSRM_ASK = (ctx) => { const p1 = ctx.ask("SafeModeAdministratorPassword:", true); const p2 = ctx.ask("SafeModeAdministratorPassword を確認してください:", true); if (p1 !== p2) fail("", "パスワードが一致しません。"); return p1; };
const MODE = (v) => { const x = nk(v || "default"); if (["win2025", "10", "default"].includes(x)) return "Windows2025"; if (["winthreshold", "win2016", "7"].includes(x)) return "Windows2016"; if (["win2012r2", "win2012", "win2008r2", "win2008", "6", "5", "4", "3"].includes(x)) return "old"; return null; };
const OK_OUT = (ctx, msg) => ({ objs: [{ _t: "dcp", Message: msg || "操作は正常に完了しました", Context: "DCPromo.General.3", RebootRequired: false, Status: "Success" }] });
VIEWS.dcp = { fmt: "table", props: ["Message", "Context", "RebootRequired", "Status"] };
def("Install-ADDSForest", { params: ["DomainName", "DomainNetbiosName", "ForestMode", "DomainMode", "SafeModeAdministratorPassword", "DatabasePath", "LogPath", "SysvolPath", "CreateDnsDelegation"], sw: ["InstallDns", "NoRebootOnCompletion", "Force", "SkipPreChecks"], mod: "adds", admin: true, grp: "AD DS の構築", syn: "Install-ADDSForest -DomainName corp.example.com -DomainNetbiosName CORP -ForestMode Win2025 -DomainMode Win2025 -InstallDns",
  run(m, a, ctx) {
    const C = "Install-ADDSForest"; const dn = str(a.DomainName);
    if (!dn) a.DomainName = ctx.ask("コマンド パイプライン位置 1 のコマンドレット Install-ADDSForest\n次のパラメーターに値を指定してください:\nDomainName:");
    const d = str(a.DomainName);
    if (!d.includes(".")) fail(C, "検証に失敗しました。単一ラベルのドメイン名（ドット のない名前）は使えません。corp.example.com のように、持っているドメインのサブドメインにします。", "NotSpecified: (:) [Install-ADDSForest], TestFailedException", "Test.VerifyDcPromoCore.DCPromo.General.77,Microsoft.DirectoryServices.Deployment.PowerShell.Commands.InstallADDSForestCommand");
    if (nk(d) !== LAB.domain) fail(C, `（演習の注意）この演習では、ドメイン名を ${LAB.domain} にします（設計書のとおり）。`);
    if (isDc(m)) fail(C, "このコンピューターは既にドメイン コントローラーです。");
    if (S.ad) fail(C, `フォレスト ${LAB.domain} は既にあります。2 台目以降は Install-ADDSDomainController を使います。`);
    pend(m);
    const nb = str(a.DomainNetbiosName) || "CORP"; if (nk(nb) !== "corp") fail(C, "（演習の注意）NetBIOS 名は CORP にします。");
    const fm = MODE(a.ForestMode), dm = MODE(a.DomainMode || a.ForestMode);
    if (!fm || !dm) fail(C, "ForestMode・DomainMode には Win2025 などを指定します。", "InvalidArgument: (:) [Install-ADDSForest], ParameterBindingException", "CannotConvertArgumentNoMessage,Microsoft.DirectoryServices.Deployment.PowerShell.Commands.InstallADDSForestCommand");
    if (fm === "old" || dm === "old") fail(C, "検証に失敗しました。Windows Server 2025 で新しいフォレストを作るときの機能レベルは、Windows Server 2016 以上にする必要があります。");
    const dsrm = secOf(a.SafeModeAdministratorPassword) ?? DSRM_ASK(ctx);
    if (pwProblemLocal(dsrm)) fail(C, "検証に失敗しました。ディレクトリ サービス復元モードの管理者パスワードが、パスワードの要件（長さ・複雑さ）を満たしていません。");
    if (!a.Force && !ctx.confirm("ターゲット サーバーはドメイン コントローラーとして構成され、この操作が完了すると再起動されます", "続行")) return "";
    if (m.nic.dhcp) ctx.warn("このコンピューターには、動的に割り当てられた IP アドレスがあります。DNS サーバーの役割を持つ DC には、固定の IP アドレスを設定してください。");
    ctx.warn('Windows Server 2025 ドメイン コントローラーでは、"Windows NT 4.0 と互換性のある暗号化アルゴリズムを許可する" セキュリティ設定の既定値により、セキュリティ チャネル セッションの確立時に強度の低い暗号化アルゴリズムは使われません。');
    ctx.warn(`権限のある親ゾーンが見つからないか、Windows DNS サーバーが実行されていないため、この DNS サーバーの委任を作成できません。既存の DNS インフラストラクチャと統合する場合は、ドメイン "${LAB.domain}" 外からの名前解決を確実にするために、親ゾーンでこの DNS サーバーへの委任を手動で作成する必要があります。それ以外の場合は、何もする必要はありません。`);
    m.pend = { type: "forest", dfl: dm, ffl: fm }; m.dsrm = dsrm;
    const r = OK_OUT(ctx); if (!a.NoRebootOnCompletion) r.reboot = "promote"; return r;
  } });
const pwProblemLocal = (pw) => { pw = String(pw || ""); return pw.length < 8 || [/[A-Z]/, /[a-z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length < 3; };
def("Install-ADDSDomainController", { params: ["DomainName", "Credential", "SafeModeAdministratorPassword", "SiteName", "DatabasePath", "LogPath", "SysvolPath", "ReplicationSourceDC"], sw: ["InstallDns", "NoGlobalCatalog", "NoRebootOnCompletion", "Force"], mod: "adds", admin: true, grp: "AD DS の構築", syn: "Install-ADDSDomainController -DomainName corp.example.com -InstallDns -Credential (Get-Credential CORP\\Administrator)",
  run(m, a, ctx) {
    const C = "Install-ADDSDomainController"; const d = str(a.DomainName) || ctx.ask("コマンド パイプライン位置 1 のコマンドレット Install-ADDSDomainController\n次のパラメーターに値を指定してください:\nDomainName:");
    if (isDc(m)) fail(C, "このコンピューターは既にドメイン コントローラーです。");
    pend(m);
    const l = S.ad && nk(d) === LAB.domain ? locateDc(m, d) : { ok: false };
    if (!l.ok) fail(C, `ドメイン コントローラーの昇格の前提条件の検証に失敗しました。ドメイン "${d}" の Active Directory ドメイン コントローラーに接続できませんでした。DNS 名が正しく入力されていること、このコンピューターの DNS サーバーが DC を指していることを確認してください。`, "NotSpecified: (:) [Install-ADDSDomainController], TestFailedException", "Test.VerifyDcPromoCore.DCPromo.General.25,Microsoft.DirectoryServices.Deployment.PowerShell.Commands.InstallADDSDomainControllerCommand");
    if (!a.Credential && !m.dom) fail(C, "ドメインの管理者の資格情報を -Credential で指定してください（例: -Credential (Get-Credential CORP\\Administrator)）。");
    const u = a.Credential ? credOk(a.Credential, true) : bySam("Administrator");
    if (!u) fail(C, "ドメイン コントローラーの昇格の前提条件の検証に失敗しました。ユーザー名またはパスワードが正しくありません。");
    if (u === "noadmin") fail(C, "ドメイン コントローラーの昇格の前提条件の検証に失敗しました。指定した資格情報には、ドメイン コントローラーを追加する権限がありません（Domain Admins のメンバーで実行します）。");
    const dsrm = secOf(a.SafeModeAdministratorPassword) ?? DSRM_ASK(ctx);
    if (pwProblemLocal(dsrm)) fail(C, "検証に失敗しました。ディレクトリ サービス復元モードの管理者パスワードが要件を満たしていません。");
    if (!a.Force && !ctx.confirm("ターゲット サーバーはドメイン コントローラーとして構成され、この操作が完了すると再起動されます", "続行")) return "";
    if (m.nic.dhcp) ctx.warn("このコンピューターには、動的に割り当てられた IP アドレスがあります。DC には固定の IP アドレスを設定してください。");
    m.pend = { type: "dc" }; m.dsrm = dsrm;
    const r = OK_OUT(ctx); if (!a.NoRebootOnCompletion) r.reboot = "promote"; return r;
  } });

// ---- ドメイン情報 ----
const DM = { Windows2025: "Windows2025Domain", Windows2016: "Windows2016Domain" }, FM = { Windows2025: "Windows2025Forest", Windows2016: "Windows2016Forest" };
def("Get-ADDomain", { pos: ["Identity"], params: ["Identity", "Server"], mod: "ad", grp: "AD（ドメイン）", run(m, a, ctx) { adDc(m, a.Server, "Get-ADDomain"); const ad = S.ad; ctx.mark("getaddomain"); return [{ _t: "addom", AllowedDNSSuffixes: "{}", ChildDomains: "{}", ComputersContainer: ad.redir, DeletedObjectsContainer: `CN=Deleted Objects,${ad.ddn}`, DistinguishedName: ad.ddn, DNSRoot: ad.domain, DomainControllersContainer: `OU=Domain Controllers,${ad.ddn}`, DomainMode: DM[ad.dfl], DomainSID: ad.sid, Forest: ad.domain, InfrastructureMaster: `${M(ad.fsmo.infra).name}.${ad.domain}`, LinkedGroupPolicyObjects: "{" + linksAt(ad.ddn).map((l) => `cn={${l.gpo}},cn=policies,cn=system,${ad.ddn}`).join(", ") + "}", Name: "corp", NetBIOSName: ad.nb, ObjectClass: "domainDNS", ParentDomain: "", PDCEmulator: `${M(ad.fsmo.pdc).name}.${ad.domain}`, ReplicaDirectoryServers: "{" + dcMachines().map((d) => `${d.name}.${ad.domain}`).join(", ") + "}", RIDMaster: `${M(ad.fsmo.rid).name}.${ad.domain}`, UsersContainer: `CN=Users,${ad.ddn}` }]; } });
VIEWS.addom = { fmt: "list" };
def("Get-ADForest", { pos: ["Identity"], params: ["Identity", "Server"], mod: "ad", grp: "AD（ドメイン）", run(m, a) { adDc(m, a.Server, "Get-ADForest"); const ad = S.ad; return [{ _t: "addom", ApplicationPartitions: `{DC=ForestDnsZones,${ad.ddn}, DC=DomainDnsZones,${ad.ddn}}`, DomainNamingMaster: `${M(ad.fsmo.naming).name}.${ad.domain}`, Domains: `{${ad.domain}}`, ForestMode: FM[ad.ffl], GlobalCatalogs: "{" + ad.gc.map((g) => `${M(g).name}.${ad.domain}`).join(", ") + "}", Name: ad.domain, RootDomain: ad.domain, SchemaMaster: `${M(ad.fsmo.schema).name}.${ad.domain}`, Sites: `{${LAB.site}}`, UPNSuffixes: "{" + (ad.upnSfx || []).join(", ") + "}" }]; } });
const ROLE_NAMES = { schema: "SchemaMaster", naming: "DomainNamingMaster", pdc: "PDCEmulator", rid: "RIDMaster", infra: "InfrastructureMaster" };
def("Get-ADDomainController", { pos: ["Identity"], params: ["Identity", "Filter", "Server", "Service", "DomainName"], sw: ["Discover", "ForceDiscover"], mod: "ad", grp: "AD（ドメイン）", run(m, a, ctx) {
  adDc(m, a.Server, "Get-ADDomainController");
  let L = dcMachines(); if (a.Identity) L = L.filter((d) => nk(d.name) === nk(str(a.Identity)) || nk(fqdnOf(d)) === nk(str(a.Identity))); else if (!a.Filter && !a.Discover) L = [adDc(m, null, "Get-ADDomainController")];
  ctx.mark("getaddc");
  return L.map((d) => ({ _t: "addc", ComputerObjectDN: `CN=${d.name},OU=Domain Controllers,${LAB.ddn}`, Domain: LAB.domain, Enabled: true, Forest: LAB.domain, HostName: `${d.name}.${LAB.domain}`, IPv4Address: d.nic.ip, IsGlobalCatalog: S.ad.gc.includes(d.id), IsReadOnly: false, Name: d.name, OperatingSystem: d.os, OperatingSystemVersion: `10.0 (${d.build})`, OperationMasterRoles: "{" + Object.entries(S.ad.fsmo).filter(([, v]) => v === d.id).map(([k]) => ROLE_NAMES[k]).join(", ") + "}", Site: LAB.site }));
} });
VIEWS.addc = { fmt: "list" };
def("Get-ADDefaultDomainPasswordPolicy", { pos: ["Identity"], params: ["Identity", "Server"], mod: "ad", grp: "AD（ドメイン）", run(m, a, ctx) { adDc(m, a.Server, "Get-ADDefaultDomainPasswordPolicy"); const p = acctPol(); ctx.mark("getpwpol"); const hm = (min) => `${pad2(Math.floor(min / 60))}:${pad2(min % 60)}:00`; return [{ _t: "addom", ComplexityEnabled: p.pwComplex, DistinguishedName: LAB.ddn, LockoutDuration: hm(p.lockDur), LockoutObservationWindow: hm(p.lockReset), LockoutThreshold: p.lockThr, MaxPasswordAge: `${p.pwMaxAge}.00:00:00`, MinPasswordAge: `${p.pwMinAge}.00:00:00`, MinPasswordLength: p.pwMinLen, objectClass: "{domainDNS}", PasswordHistoryCount: p.pwHistory, ReversibleEncryptionEnabled: false }]; } });
def("Set-ADDefaultDomainPasswordPolicy", { pos: ["Identity"], params: ["Identity", "MinPasswordLength", "LockoutThreshold", "LockoutDuration", "LockoutObservationWindow", "ComplexityEnabled", "MaxPasswordAge", "MinPasswordAge", "PasswordHistoryCount"], mod: "ad", grp: "AD（ドメイン）", run() { fail("Set-ADDefaultDomainPasswordPolicy", "（演習の注意）このサンドボックスでは、ドメインのパスワードとロックアウトのポリシーは「グループ ポリシーの管理」で Default Domain Policy を編集して設定します。現場でも Default Domain Policy で管理し、変更の記録を残すのが基本です。"); } });

// ---- ユーザー ----
def("Get-ADUser", { pos: ["Identity"], params: ["Identity", "Filter", "LDAPFilter", "SearchBase", "SearchScope", "Properties", "Server"], mod: "ad", pipe: "Identity", grp: "AD（ユーザー）", syn: "Get-ADUser [-Identity] <SamAccountName> [-Properties *]  /  Get-ADUser -Filter * [-SearchBase <OU の DN>]",
  run(m, a, ctx) {
    const dc = adDc(m, a.Server, "Get-ADUser");
    if (a.Identity !== undefined) { ctx.mark("getaduser"); return [viewOf(idObj("user", a.Identity, dc, "Get-ADUser"), a.Properties)]; }
    if (a.Filter === undefined && a.LDAPFilter === undefined) a.Filter = ctx.ask("コマンド パイプライン位置 1 のコマンドレット Get-ADUser\n次のパラメーターに値を指定してください:\nFilter:");
    let L = adObjs(dc.id).filter((o) => o.cls === "user"); if (a.SearchBase) { if (!containerExists(str(a.SearchBase))) fail("Get-ADUser", "ディレクトリ オブジェクトが見つかりません", "ObjectNotFound: (:) [Get-ADUser], ADIdentityNotFoundException", adFq("Get-ADUser", "ActiveDirectoryCmdlet:Microsoft.ActiveDirectory.Management.ADIdentityNotFoundException")); L = L.filter((o) => under(o, str(a.SearchBase), a.SearchScope)); }
    ctx.mark("getaduser");
    return adFilter(L, a.Filter, (o, p) => viewOf(o, p)).map((o) => viewOf(o, a.Properties));
  } });
def("New-ADUser", { pos: ["Name"], req: ["Name"], params: ["Name", "GivenName", "Surname", "DisplayName", "SamAccountName", "UserPrincipalName", "Path", "AccountPassword", "Enabled", "ChangePasswordAtLogon", "Department", "Title", "Description", "PasswordNeverExpires", "EmailAddress", "Server", "Company", "Office"], sw: ["PassThru"], mod: "ad", grp: "AD（ユーザー）", syn: 'New-ADUser -Name "山田 太郎" -SamAccountName t.yamada -UserPrincipalName t.yamada@corp.example.com -Path "OU=Sales,..." -AccountPassword (ConvertTo-SecureString "..." -AsPlainText -Force) -Enabled $true',
  run(m, a, ctx) {
    const C = "New-ADUser"; const dc = adDc(m, a.Server, C); const name = str(a.Name); const path = str(a.Path) || `CN=Users,${LAB.ddn}`; const sam = str(a.SamAccountName) || name;
    if (!containerExists(path)) fail(C, "ディレクトリ オブジェクトが見つかりません", `ObjectNotFound: (CN=${name},${path}:String) [New-ADUser], ADIdentityNotFoundException`, adFq(C, "ActiveDirectoryCmdlet:Microsoft.ActiveDirectory.Management.ADIdentityNotFoundException"));
    if (sam.length > 20 || /["\/\\\[\]:;|=,+*?<>]/.test(sam)) fail(C, `SamAccountName '${sam}' は使えません（20 文字以内で、" / \\ [ ] : ; | = , + * ? < > を含まない名前にします）。`);
    if (bySam(sam) || adObjs().some((o) => nk(o.upn || "") === nk(str(a.UserPrincipalName)) && str(a.UserPrincipalName))) fail(C, "指定されたアカウントは既に存在します", `ResourceExists: (CN=${name},${path}:String) [New-ADUser], ADIdentityAlreadyExistsException`, adFq(C, "ActiveDirectoryServer:1316"));
    if (byDn(`CN=${name},${path}`)) fail(C, "ディレクトリに既に使用されている名前のオブジェクトを追加しようとしました。", `ResourceExists: (CN=${name},${path}:String) [New-ADUser], ADIdentityAlreadyExistsException`, adFq(C, "ActiveDirectoryServer:8305"));
    adWrite(dc);
    const pw = secOf(a.AccountPassword);
    const o = mkObj("user", name, path, { sam, upn: str(a.UserPrincipalName), given: str(a.GivenName), sn: str(a.Surname), display: str(a.DisplayName), dept: str(a.Department), title: str(a.Title), desc: str(a.Description), enabled: false, pw: "", pwNever: truthy(a.PasswordNeverExpires) && a.PasswordNeverExpires !== undefined, mustChange: a.ChangePasswordAtLogon !== undefined ? truthy(a.ChangePasswordAtLogon) : false });
    const wantOn = a.Enabled !== undefined && truthy(a.Enabled);
    if (pw !== undefined) { if (pwProblem(pw, sam)) fail(C, PW_POLICY_MSG + "（アカウントは無効の状態で作成されています。Set-ADAccountPassword でパスワードを設定してから有効にします）", `InvalidData: (CN=${name},${path}:String) [New-ADUser], ADPasswordComplexityException`, adFq(C, "ActiveDirectoryServer:1325")); setUserPw(o, pw); }
    if (wantOn) { if (!o.pw) fail(C, PW_POLICY_MSG + "（パスワードを設定していないため有効にできません。アカウントは無効の状態で作成されています）", `InvalidData: (CN=${name},${path}:String) [New-ADUser], ADPasswordComplexityException`, adFq(C, "ActiveDirectoryServer:1325")); o.enabled = true; }
    else if (a.Enabled === undefined) ctx.warn("-Enabled $true を付けていないため、アカウントは無効（Enabled: False）で作成されました。");
    return a.PassThru ? [viewOf(o)] : "";
  } });
const ADSET = { Department: "dept", Title: "title", Description: "desc", DisplayName: "display", GivenName: "given", Surname: "sn", UserPrincipalName: "upn", EmailAddress: "mail", Office: "office" };
def("Set-ADUser", { pos: ["Identity"], params: ["Identity", ...Object.keys(ADSET), "ChangePasswordAtLogon", "Enabled", "PasswordNeverExpires", "Server"], sw: ["PassThru"], mod: "ad", pipe: "Identity", grp: "AD（ユーザー）", run(m, a) { const dc = adDc(m, a.Server, "Set-ADUser"); const o = idObj("user", a.Identity, dc, "Set-ADUser"); for (const [k, f] of Object.entries(ADSET)) if (a[k] !== undefined) o[f] = str(a[k]); if (a.ChangePasswordAtLogon !== undefined) o.mustChange = truthy(a.ChangePasswordAtLogon); if (a.Enabled !== undefined) o.enabled = truthy(a.Enabled); if (a.PasswordNeverExpires !== undefined) o.pwNever = truthy(a.PasswordNeverExpires); o.changed = S.clock; return a.PassThru ? [viewOf(o)] : ""; } });
function delObj(o) {
  const groups = directGroups(o).map((g) => g.guid);
  for (const g of adObjs()) if (g.cls === "group") g.members = g.members.filter((x) => x !== o.guid);
  o.del = { recycled: !!S.ad.recycle, groups, lkp: parentDn(o.dn), t: S.clock, dn: o.dn };
  o.deleted = true; o.dn = `CN=${o.name}\\0ADEL:${o.guid},CN=Deleted Objects,${LAB.ddn}`;
}
def("Remove-ADUser", { pos: ["Identity"], params: ["Identity", "Server"], mod: "ad", pipe: "Identity", grp: "AD（ユーザー）", run(m, a, ctx) { const dc = adDc(m, a.Server, "Remove-ADUser"); const o = idObj("user", a.Identity, dc, "Remove-ADUser"); if (o.sys) fail("Remove-ADUser", "アクセスが拒否されました"); if (!ctx.confirm(o.dn, "Remove")) return ""; delObj(o); return ""; } });
const acctCmd = (name, f) => def(name, { pos: ["Identity"], params: ["Identity", "Server"], mod: "ad", pipe: "Identity", grp: "AD（ユーザー）", run(m, a, ctx) { const dc = adDc(m, a.Server, name); const o = idObj(["user", "computer"], a.Identity, dc, name); f(o, ctx); o.changed = S.clock; return ""; } });
acctCmd("Enable-ADAccount", (o) => { if (o.cls === "user" && !o.pw) fail("Enable-ADAccount", PW_POLICY_MSG, "InvalidData: (:) [Enable-ADAccount], ADPasswordComplexityException", adFq("Enable-ADAccount", "ActiveDirectoryServer:1325")); o.enabled = true; });
acctCmd("Disable-ADAccount", (o) => { o.enabled = false; });
acctCmd("Unlock-ADAccount", (o, ctx) => { o.locked = false; o.badPw = 0; ctx.mark("unlock:" + nk(o.sam)); });
def("Set-ADAccountPassword", { pos: ["Identity"], params: ["Identity", "NewPassword", "OldPassword", "Server"], sw: ["Reset", "PassThru"], mod: "ad", pipe: "Identity", grp: "AD（ユーザー）", syn: 'Set-ADAccountPassword -Identity t.yamada -Reset -NewPassword (ConvertTo-SecureString "..." -AsPlainText -Force)',
  run(m, a, ctx) { const C = "Set-ADAccountPassword"; const dc = adDc(m, a.Server, C); const o = idObj("user", a.Identity, dc, C); let pw = secOf(a.NewPassword); if (pw === undefined) pw = ctx.ask("新しいパスワード:", true); if (!a.Reset && secOf(a.OldPassword) !== o.pw) fail(C, "パスワードを変更するには -Reset を付けるか、正しい -OldPassword を指定します。"); if (pwProblem(pw, o.sam, o)) fail(C, PW_POLICY_MSG, `InvalidData: (${o.sam}:ADAccount) [${C}], ADPasswordComplexityException`, adFq(C, "ActiveDirectoryServer:1325")); setUserPw(o, pw); ctx.mark("pwreset:" + nk(o.sam)); return ""; } });
VIEWS.acct = { fmt: "list" };
def("Search-ADAccount", { params: ["SearchBase", "Server", "TimeSpan"], sw: ["LockedOut", "AccountDisabled", "PasswordExpired", "AccountInactive", "UsersOnly", "ComputersOnly"], mod: "ad", grp: "AD（ユーザー）", run(m, a, ctx) {
  const dc = adDc(m, a.Server, "Search-ADAccount"); let L = adObjs(dc.id).filter((o) => (o.cls === "user" && !a.ComputersOnly) || (o.cls === "computer" && !a.UsersOnly));
  const pol = acctPol(); for (const o of L) if (o.locked && pol.lockDur > 0 && S.clock - o.lockT >= pol.lockDur * 60e3) { o.locked = false; o.badPw = 0; }
  if (a.LockedOut) { L = L.filter((o) => o.locked); ctx.mark("searchlocked"); } else if (a.AccountDisabled) L = L.filter((o) => !o.enabled); else if (a.PasswordExpired) L = []; else if (a.AccountInactive) L = L.filter((o) => o.cls === "user" && !o.lastLogon && !o.sys); else fail("Search-ADAccount", "-LockedOut・-AccountDisabled などの検索条件を指定してください。");
  return L.map((o) => ({ _t: "acct", AccountExpirationDate: "", DistinguishedName: o.dn, Enabled: o.enabled, LastLogonDate: tfmt(o.lastLogon), LockedOut: !!o.locked, Name: o.name, ObjectClass: o.cls, ObjectGUID: o.guid, PasswordExpired: false, PasswordNeverExpires: !!o.pwNever, SamAccountName: o.sam, SID: o.sid, UserPrincipalName: o.upn || "", _guid: o.guid, _str: o.dn }));
} });

// ---- グループ ----
const SCOPE = (v) => ({ global: "Global", "0": "Global", domainlocal: "DomainLocal", "1": "DomainLocal", universal: "Universal", "2": "Universal" }[nk(v)]);
def("Get-ADGroup", { pos: ["Identity"], params: ["Identity", "Filter", "SearchBase", "SearchScope", "Properties", "Server"], mod: "ad", pipe: "Identity", grp: "AD（グループ）", run(m, a, ctx) { const dc = adDc(m, a.Server, "Get-ADGroup"); if (a.Identity !== undefined) return [viewOf(idObj("group", a.Identity, dc, "Get-ADGroup"), a.Properties)]; if (a.Filter === undefined) a.Filter = ctx.ask("Filter:"); let L = adObjs(dc.id).filter((o) => o.cls === "group"); if (a.SearchBase) L = L.filter((o) => under(o, str(a.SearchBase), a.SearchScope)); return adFilter(L, a.Filter, viewOf).map((o) => viewOf(o, a.Properties)); } });
def("New-ADGroup", { pos: ["Name", "GroupScope"], req: ["Name", "GroupScope"], params: ["Name", "GroupScope", "GroupCategory", "Path", "Description", "SamAccountName", "DisplayName", "Server"], sw: ["PassThru"], mod: "ad", grp: "AD（グループ）", syn: 'New-ADGroup -Name GG_Sales -GroupScope Global -GroupCategory Security -Path "OU=Groups,OU=Corp,DC=corp,DC=example,DC=com"',
  run(m, a) { const C = "New-ADGroup"; const dc = adDc(m, a.Server, C); const name = str(a.Name), path = str(a.Path) || `CN=Users,${LAB.ddn}`; const sc = SCOPE(str(a.GroupScope)); if (!sc) fail(C, "GroupScope には Global・DomainLocal・Universal のどれかを指定します。", "InvalidArgument: (:) [New-ADGroup], ParameterBindingException", "CannotConvertArgumentNoMessage," + ADNS + "NewADGroup"); if (!containerExists(path)) fail(C, "ディレクトリ オブジェクトが見つかりません", "ObjectNotFound: (:) [New-ADGroup], ADIdentityNotFoundException", adFq(C, "ActiveDirectoryCmdlet:Microsoft.ActiveDirectory.Management.ADIdentityNotFoundException")); if (bySam(str(a.SamAccountName) || name)) fail(C, "指定されたグループは既に存在します", "ResourceExists: (:) [New-ADGroup], ADIdentityAlreadyExistsException", adFq(C, "ActiveDirectoryServer:1318")); adWrite(dc); const o = mkObj("group", name, path, { scope: sc, cat: nk(a.GroupCategory) === "distribution" ? "Distribution" : "Security", desc: str(a.Description), sam: str(a.SamAccountName) || name }); return a.PassThru ? [viewOf(o)] : ""; } });
def("Remove-ADGroup", { pos: ["Identity"], params: ["Identity", "Server"], mod: "ad", grp: "AD（グループ）", run(m, a, ctx) { const dc = adDc(m, a.Server, "Remove-ADGroup"); const o = idObj("group", a.Identity, dc, "Remove-ADGroup"); if (o.sys) fail("Remove-ADGroup", "アクセスが拒否されました"); if (!ctx.confirm(o.dn, "Remove")) return ""; delObj(o); return ""; } });
function canNest(g, x) {
  if (g.scope === "Global") return x.cls !== "group" || x.scope === "Global";
  if (g.scope === "Universal") return x.cls !== "group" || x.scope !== "DomainLocal";
  return true;
}
def("Add-ADGroupMember", { pos: ["Identity", "Members"], params: ["Identity", "Members", "Server"], mod: "ad", grp: "AD（グループ）", syn: "Add-ADGroupMember -Identity GG_Sales -Members t.yamada,h.sato",
  run(m, a, ctx) { const C = "Add-ADGroupMember"; const dc = adDc(m, a.Server, C); const g = idObj("group", a.Identity, dc, C); let L = a.Members; if (L === undefined) L = ctx.ask("Members[0]:"); for (const x of Array.isArray(L) ? L : arr(L)) { const o = idObj(["user", "group", "computer"], x, dc, C); if (!canNest(g, o)) fail(C, `${g.scope === "Global" ? "グローバル" : "ユニバーサル"} グループ '${g.sam}' には、${o.scope === "DomainLocal" ? "ドメイン ローカル" : "その種類の"} グループ '${o.sam}' をメンバーにできません（AGDLP では、グローバル グループをドメイン ローカル グループに入れます）。`, `InvalidOperation: (${g.sam}:ADGroup) [${C}], ADException`, adFq(C, "ActiveDirectoryServer:1371")); if (o === g) fail(C, "グループを自分自身のメンバーにはできません。"); if (!g.members.includes(o.guid)) g.members.push(o.guid); } g.changed = S.clock; return ""; } });
def("Remove-ADGroupMember", { pos: ["Identity", "Members"], params: ["Identity", "Members", "Server"], mod: "ad", grp: "AD（グループ）", run(m, a, ctx) { const C = "Remove-ADGroupMember"; const dc = adDc(m, a.Server, C); const g = idObj("group", a.Identity, dc, C); const L = (Array.isArray(a.Members) ? a.Members : arr(a.Members)).map((x) => idObj(["user", "group", "computer"], x, dc, C)); if (!ctx.confirm(g.dn, "Set")) return ""; g.members = g.members.filter((x) => !L.some((o) => o.guid === x)); return ""; } });
VIEWS.mem = { fmt: "list", props: ["distinguishedName", "name", "objectClass", "objectGUID", "SamAccountName", "SID"] };
const memView = (o) => ({ _t: "mem", distinguishedName: o.dn, name: o.name, objectClass: o.cls, objectGUID: o.guid, SamAccountName: o.sam, SID: o.sid, _guid: o.guid, _str: o.dn, Name: o.name });
def("Get-ADGroupMember", { pos: ["Identity"], params: ["Identity", "Server"], sw: ["Recursive"], mod: "ad", pipe: "Identity", grp: "AD（グループ）", run(m, a) { const dc = adDc(m, a.Server, "Get-ADGroupMember"); const g = idObj("group", a.Identity, dc, "Get-ADGroupMember"); const out = new Map(); const walk = (gr) => { for (const x of gr.members) { const o = S.ad.objs[x]; if (!o || o.deleted) continue; if (o.cls === "group" && a.Recursive) walk(o); else out.set(o.guid, o); } }; walk(g); return [...out.values()].map(memView); } });
def("Get-ADPrincipalGroupMembership", { pos: ["Identity"], params: ["Identity", "Server"], mod: "ad", pipe: "Identity", grp: "AD（グループ）", run(m, a) { const dc = adDc(m, a.Server, "Get-ADPrincipalGroupMembership"); const o = idObj(["user", "group", "computer"], a.Identity, dc, "Get-ADPrincipalGroupMembership"); const prim = groupByName(o.cls === "user" ? "Domain Users" : o.isDc ? "Domain Controllers" : "Domain Computers"); return [...new Set([prim, ...directGroups(o)].filter(Boolean))].map((g) => ({ ...viewOf(g), _t: "ad" })); } });

// ---- コンピューター・OU・移動 ----
def("Get-ADComputer", { pos: ["Identity"], params: ["Identity", "Filter", "SearchBase", "SearchScope", "Properties", "Server"], mod: "ad", pipe: "Identity", grp: "AD（コンピューター）", run(m, a, ctx) { const dc = adDc(m, a.Server, "Get-ADComputer"); if (a.Identity !== undefined) return [viewOf(idObj("computer", a.Identity, dc, "Get-ADComputer"), a.Properties)]; if (a.Filter === undefined) a.Filter = ctx.ask("Filter:"); let L = adObjs(dc.id).filter((o) => o.cls === "computer"); if (a.SearchBase) L = L.filter((o) => under(o, str(a.SearchBase), a.SearchScope)); ctx.mark("getadcomputer"); return adFilter(L, a.Filter, viewOf).map((o) => viewOf(o, a.Properties)); } });
def("Get-ADOrganizationalUnit", { pos: ["Identity"], params: ["Identity", "Filter", "SearchBase", "SearchScope", "Properties", "Server"], mod: "ad", grp: "AD（OU）", run(m, a, ctx) { const dc = adDc(m, a.Server, "Get-ADOrganizationalUnit"); if (a.Identity !== undefined) return [viewOf(idObj("organizationalUnit", a.Identity, dc, "Get-ADOrganizationalUnit"), a.Properties)]; if (a.Filter === undefined) a.Filter = ctx.ask("Filter:"); let L = adObjs(dc.id).filter((o) => o.cls === "organizationalUnit"); if (a.SearchBase) L = L.filter((o) => under(o, str(a.SearchBase), a.SearchScope)); ctx.mark("getadou"); return adFilter(L, a.Filter, viewOf).sort((x, y) => (x.dn.split(",").length - y.dn.split(",").length) || (x.dn < y.dn ? -1 : 1)).map((o) => viewOf(o, a.Properties)); } });
def("New-ADOrganizationalUnit", { pos: ["Name"], req: ["Name"], params: ["Name", "Path", "ProtectedFromAccidentalDeletion", "Description", "Server"], sw: ["PassThru"], mod: "ad", grp: "AD（OU）", syn: 'New-ADOrganizationalUnit -Name "Corp" -Path "DC=corp,DC=example,DC=com"',
  run(m, a) { const C = "New-ADOrganizationalUnit"; const dc = adDc(m, a.Server, C); const name = str(a.Name), path = str(a.Path) || LAB.ddn; if (!containerExists(path)) fail(C, "ディレクトリ オブジェクトが見つかりません", `ObjectNotFound: (OU=${name},${path}:String) [${C}], ADIdentityNotFoundException`, adFq(C, "ActiveDirectoryCmdlet:Microsoft.ActiveDirectory.Management.ADIdentityNotFoundException")); if (/^CN=/i.test(path) && !/^CN=/i.test(LAB.ddn)) { const p = byDn(path); if (p && p.cls === "container") fail(C, "このコンテナーの下には OU を作れません（OU はドメインのすぐ下か、ほかの OU の下に作ります）。"); } if (byDn(`OU=${name},${path}`)) fail(C, "ディレクトリに既に使用されている名前のオブジェクトを追加しようとしました。", `ResourceExists: (OU=${name},${path}:String) [${C}], ADIdentityAlreadyExistsException`, adFq(C, "ActiveDirectoryServer:8305")); adWrite(dc); const o = mkObj("organizationalUnit", name, path, { prot: a.ProtectedFromAccidentalDeletion === undefined ? true : truthy(a.ProtectedFromAccidentalDeletion), desc: str(a.Description) }); return a.PassThru ? [viewOf(o)] : ""; } });
def("Set-ADOrganizationalUnit", { pos: ["Identity"], params: ["Identity", "ProtectedFromAccidentalDeletion", "Description", "Server"], mod: "ad", pipe: "Identity", grp: "AD（OU）", run(m, a) { const dc = adDc(m, a.Server, "Set-ADOrganizationalUnit"); const o = idObj("organizationalUnit", a.Identity, dc, "Set-ADOrganizationalUnit"); if (a.ProtectedFromAccidentalDeletion !== undefined) o.prot = truthy(a.ProtectedFromAccidentalDeletion); if (a.Description !== undefined) o.desc = str(a.Description); return ""; } });
def("Remove-ADOrganizationalUnit", { pos: ["Identity"], params: ["Identity", "Server"], sw: ["Recursive"], mod: "ad", pipe: "Identity", grp: "AD（OU）", run(m, a, ctx) { const C = "Remove-ADOrganizationalUnit"; const dc = adDc(m, a.Server, C); const o = idObj("organizationalUnit", a.Identity, dc, C); if (o.prot) fail(C, "アクセスが拒否されました", `PermissionDenied: (${o.dn}:ADOrganizationalUnit) [${C}], UnauthorizedAccessException`, adFq(C, "ActiveDirectoryCmdlet:System.UnauthorizedAccessException")); const kids = adObjs().filter((x) => x !== o && dnKey(x.dn).endsWith("," + dnKey(o.dn))); if (kids.length && !a.Recursive) fail(C, "子オブジェクトが存在するため、この操作を実行できません。この操作はリーフ オブジェクトでのみ実行できます。", `NotSpecified: (${o.dn}:ADOrganizationalUnit) [${C}], ADException`, adFq(C, "ActiveDirectoryServer:8213")); if (!ctx.confirm(o.dn, "Remove")) return ""; for (const k of [...kids, o]) delObj(k); delete S.ad.links[dnKey(o.dn)]; return ""; } });
def("Move-ADObject", { pos: ["Identity", "TargetPath"], params: ["Identity", "TargetPath", "Server"], sw: ["PassThru"], mod: "ad", pipe: "Identity", grp: "AD（コンピューター）", syn: 'Move-ADObject -Identity "CN=PC01,CN=Computers,DC=corp,DC=example,DC=com" -TargetPath "OU=PCs,..."',
  run(m, a, ctx) { const C = "Move-ADObject"; const dc = adDc(m, a.Server, C); const o = idObj(null, a.Identity, dc, C); const t = str(a.TargetPath) || ctx.ask("TargetPath:"); if (!containerExists(t)) fail(C, "ディレクトリ オブジェクトが見つかりません", `ObjectNotFound: (:) [${C}], ADIdentityNotFoundException`, adFq(C, "ActiveDirectoryCmdlet:Microsoft.ActiveDirectory.Management.ADIdentityNotFoundException")); if (o.cls === "organizationalUnit" || o.cls === "container" || o.isDc) fail(C, "アクセスが拒否されました（この演習では、OU・コンテナー・DC は移動しません）"); if (byDn(`CN=${o.name},${t}`)) fail(C, "ディレクトリに既に使用されている名前のオブジェクトを追加しようとしました。"); o.dn = `CN=${o.name},${t}`; o.changed = S.clock; return a.PassThru ? [viewOf(o)] : ""; } });

// ---- 削除したオブジェクトとごみ箱 ----
const delView = (o, props) => { const v = { _t: "ad", Deleted: !!o.deleted, DistinguishedName: o.dn, Name: o.deleted ? `${o.name}\nDEL:${o.guid}` : o.name, ObjectClass: o.cls, ObjectGUID: o.guid, _guid: o.guid, _str: o.dn }; if (props && (arr(props).includes("*") || arr(props).some((p) => nk(p) === "lastknownparent"))) v.LastKnownParent = o.del ? o.del.lkp : ""; if (props && arr(props).some((p) => p === "*" || nk(p) === "samaccountname")) v.SamAccountName = o.sam || ""; v._v = Object.keys(v).filter((k) => !k.startsWith("_")); v.isDeleted = !!o.deleted; v.samaccountname = o.sam || ""; return v; };
def("Get-ADObject", { pos: ["Identity"], params: ["Identity", "Filter", "LDAPFilter", "SearchBase", "Properties", "Server"], sw: ["IncludeDeletedObjects"], mod: "ad", grp: "AD（ごみ箱）", syn: "Get-ADObject -Filter 'SamAccountName -eq \"h.sato\"' -IncludeDeletedObjects",
  run(m, a, ctx) { const dc = adDc(m, a.Server, "Get-ADObject"); let L = Object.values(S.ad.objs).filter((o) => (a.IncludeDeletedObjects ? true : !o.deleted) && (!o.only || o.only === dc.id)); if (a.Identity !== undefined) { const s = str(a.Identity); const o = L.find((x) => dnKey(x.dn) === dnKey(s) || nk(x.guid) === nk(s.replace(/[{}]/g, ""))); if (!o) notFound("Get-ADObject", s); return [delView(o, a.Properties)]; } if (a.Filter === undefined) a.Filter = ctx.ask("Filter:"); if (a.SearchBase) L = L.filter((o) => under(o, str(a.SearchBase))); if (a.IncludeDeletedObjects) ctx.mark("getdeleted"); return adFilter(L, a.Filter, (o) => ({ ...delView(o, ["*"]), name: o.name, displayName: o.display || "" })).map((o) => delView(o, a.Properties)); } });
def("Restore-ADObject", { pos: ["Identity"], params: ["Identity", "TargetPath", "NewName", "Server"], sw: ["PassThru"], mod: "ad", pipe: "Identity", grp: "AD（ごみ箱）",
  run(m, a) { const C = "Restore-ADObject"; adDc(m, a.Server, C); const id = a.Identity; const g = id && typeof id === "object" ? id._guid || id.ObjectGUID : str(id).replace(/[{}]/g, ""); const o = Object.values(S.ad.objs).find((x) => nk(x.guid) === nk(g) || dnKey(x.dn) === dnKey(str(id))); if (!o || !o.deleted) notFound(C, str(id && id._str ? id._str : id)); const tp = str(a.TargetPath) || o.del.lkp; if (!containerExists(tp)) fail(C, "復元先のコンテナー（LastKnownParent）がありません。先に親の OU を戻すか、-TargetPath で復元先を指定します。", `ObjectNotFound: (:) [${C}], ADIdentityNotFoundException`, adFq(C, "ActiveDirectoryServer:8329")); o.deleted = false; o.dn = `CN=${o.name},${tp}`; if (o.del.recycled) { for (const gg of o.del.groups) { const gr = S.ad.objs[gg]; if (gr && !gr.deleted && !gr.members.includes(o.guid)) gr.members.push(o.guid); } } else { o.enabled = false; } o.del = null; return a.PassThru ? [viewOf(o)] : ""; } });
def("Get-ADOptionalFeature", { pos: ["Identity"], params: ["Identity", "Filter", "Server"], mod: "ad", grp: "AD（ごみ箱）", run(m, a) { adDc(m, a.Server, "Get-ADOptionalFeature"); return [{ _t: "ad", DistinguishedName: `CN=Recycle Bin Feature,CN=Optional Features,CN=Directory Service,CN=Windows NT,CN=Services,CN=Configuration,${LAB.ddn}`, EnabledScopes: S.ad.recycle ? `{CN=Partitions,CN=Configuration,${LAB.ddn}, CN=NTDS Settings,CN=DC01,...}` : "{}", FeatureScope: "{ForestOrConfigurationSet}", IsDisableable: false, Name: "Recycle Bin Feature", ObjectClass: "msDS-OptionalFeature", RequiredDomainMode: "", RequiredForestMode: "Windows2008R2Forest" }, { _t: "ad", DistinguishedName: `CN=Privileged Access Management Feature,...`, EnabledScopes: "{}", FeatureScope: "{ForestOrConfigurationSet}", IsDisableable: false, Name: "Privileged Access Management Feature", ObjectClass: "msDS-OptionalFeature", RequiredDomainMode: "", RequiredForestMode: "Windows2016Forest" }]; } });
def("Enable-ADOptionalFeature", { pos: ["Identity"], params: ["Identity", "Scope", "Target", "Server"], mod: "ad", grp: "AD（ごみ箱）", syn: "Enable-ADOptionalFeature -Identity 'Recycle Bin Feature' -Scope ForestOrConfigurationSet -Target corp.example.com",
  run(m, a, ctx) { const C = "Enable-ADOptionalFeature"; adDc(m, a.Server, C); if (!/recycle bin/i.test(str(a.Identity))) fail(C, "（演習の注意）このサンドボックスで有効にできるのは 'Recycle Bin Feature'（AD のごみ箱）だけです。"); if (nk(a.Scope) !== "forestorconfigurationset") fail(C, "Scope には ForestOrConfigurationSet を指定します。"); if (nk(a.Target) !== LAB.domain) fail(C, `Target にはフォレスト名（${LAB.domain}）を指定します。`); if (S.ad.recycle) fail(C, "機能 'Recycle Bin Feature' は既にスコープで有効になっています。", "ResourceExists: (:) [Enable-ADOptionalFeature], ADException", adFq(C, "ActiveDirectoryServer:8212")); if (!ctx.confirm("Recycle Bin Feature（いちど有効にすると無効に戻せません）", "Enable")) return ""; S.ad.recycle = true; return ""; } });

// ---- FSMO ----
const ROLE_KEY = { schemamaster: "schema", "3": "schema", domainnamingmaster: "naming", "4": "naming", pdcemulator: "pdc", "0": "pdc", ridmaster: "rid", "1": "rid", infrastructuremaster: "infra", "2": "infra" };
def("Move-ADDirectoryServerOperationMasterRole", { pos: ["Identity", "OperationMasterRole"], params: ["Identity", "OperationMasterRole", "Server"], sw: ["Force"], mod: "ad", grp: "AD（ドメイン）", syn: "Move-ADDirectoryServerOperationMasterRole -Identity DC02 -OperationMasterRole PDCEmulator,RIDMaster,InfrastructureMaster,SchemaMaster,DomainNamingMaster",
  run(m, a, ctx) { const C = "Move-ADDirectoryServerOperationMasterRole"; adDc(m, a.Server, C); const t = dcMachines().find((d) => nk(d.name) === nk(str(a.Identity))); if (!t || !t.power || !svcUp(t, "NTDS")) fail(C, `ドメイン コントローラー '${str(a.Identity)}' に接続できません。`, `ResourceUnavailable: (${str(a.Identity)}:ADDirectoryServer) [${C}], ADServerDownException`, adFq(C, "ActiveDirectoryServer:0")); const roles = arr(a.OperationMasterRole).map((r) => ROLE_KEY[nk(r)]); if (!roles.length || roles.some((r) => !r)) fail(C, "OperationMasterRole には PDCEmulator,RIDMaster,InfrastructureMaster,SchemaMaster,DomainNamingMaster（または 0〜4）を指定します。"); for (const r of roles) { const cur = M(S.ad.fsmo[r]); if (cur === t) continue; if ((!cur.power || !svcUp(cur, "NTDS") || !replState().ok) && !a.Force) fail(C, `いまの役割の持ち主 ${cur.name} に接続できないため、転送できません（どうしても取り上げるときは -Force で強制的に移します）。`); } if (!ctx.confirm(`${roles.map((r) => ROLE_NAMES[r]).join(", ")} を ${t.name} に移動`, "Move")) return ""; for (const r of roles) S.ad.fsmo[r] = t.id; ctx.mark("fsmomove"); return ""; } });

// ---- ドメイン参加とセキュア チャネル ----
def("Add-Computer", { params: ["DomainName", "Credential", "OUPath", "NewName", "Server", "WorkgroupName"], sw: ["Restart", "Force", "PassThru"], admin: true, grp: "ドメイン参加", syn: "Add-Computer -DomainName corp.example.com -NewName PC01 -Credential CORP\\Administrator -Restart",
  run(m, a, ctx) {
    const C = "Add-Computer"; const d = str(a.DomainName) || ctx.ask("DomainName:");
    const msg = (t) => `コンピューター '${m.name}' は、次のエラー メッセージで、現在のワークグループ '${m.ws || "WORKGROUP"}' からドメイン '${d}' に参加できませんでした: ${t}`;
    if (m.dom) fail(C, `コンピューター '${m.name}' は既にドメイン '${m.dom}' に参加しているため、追加できません。`, `InvalidOperation: (${m.name}:String) [Add-Computer], InvalidOperationException`, "AddComputerToSameDomain,Microsoft.PowerShell.Commands.AddComputerCommand");
    if (m.needReboot) fail(C, msg("コンピューター名の変更が保留中です。先に再起動してください。"));
    if (isDc(m)) fail(C, "ドメイン コントローラーです。");
    const l = S.ad && nk(d) === LAB.domain ? locateDc(m, d) : { ok: false };
    if (!l.ok) fail(C, msg("指定されたドメインが存在しないか、またはアクセスできません。"), `OperationStopped: (${m.name}:String) [Add-Computer], InvalidOperationException`, "FailToJoinDomainFromWorkgroup,Microsoft.PowerShell.Commands.AddComputerCommand");
    let cr = a.Credential; if (cr && typeof cr !== "object") cr = mkCred(str(cr), ctx.ask(`（資格情報の入力ダイアログ）\n${str(cr)} のパスワード:`, true));
    if (!cr) { const u = ctx.ask("（資格情報の入力ダイアログ）\nユーザー名:"); cr = mkCred(u, ctx.ask(`（資格情報の入力ダイアログ）\n${u} のパスワード:`, true)); }
    const u = credOk(cr);
    if (!u) fail(C, msg("ユーザー名またはパスワードが正しくありません。"), `OperationStopped: (${m.name}:String) [Add-Computer], InvalidOperationException`, "FailToJoinDomainFromWorkgroup,Microsoft.PowerShell.Commands.AddComputerCommand");
    const ou = str(a.OUPath) || S.ad.redir;
    if (!containerExists(ou)) fail(C, msg("指定された組織単位 (OU) が見つかりません。"), `OperationStopped: (${m.name}:String) [Add-Computer], InvalidOperationException`, "FailToJoinDomainFromWorkgroup,Microsoft.PowerShell.Commands.AddComputerCommand");
    const nn = str(a.NewName) || m.name; if (a.NewName && !nameOk(nn)) fail(C, `コンピューター名 '${nn}' は使えません。`);
    let c = bySam(nn);
    if (c && c.cls === "computer") { if (!tokenOf(u).has("domain admins")) fail(C, msg("このアカウントは既に存在します。")); } else { adWrite(l.dc); c = mkObj("computer", nn, ou, {}); }
    c.os = m.os; c.osv = `10.0 (${m.build})`; c.dns = `${nn}.${LAB.domain}`; c.pwVer = (c.pwVer || 0) + 1; c.enabled = true;
    m.machPw = c.pwVer; m.pend = { type: "join", dom: LAB.domain }; if (a.NewName) m.newName = nn; m.needReboot = true;
    if (a.Restart) return { text: "", reboot: "join" };
    ctx.warn(`変更は、コンピューター ${m.name} を再起動した後に有効になります。`); return "";
  } });
def("Test-ComputerSecureChannel", { params: ["Credential", "Server"], sw: ["Repair"], admin: true, grp: "ドメイン参加", syn: "Test-ComputerSecureChannel [-Repair -Credential CORP\\Administrator]",
  run(m, a, ctx) {
    const C = "Test-ComputerSecureChannel";
    if (!m.dom) fail(C, `コンピューター '${m.name}' はドメインに参加していません。`, `InvalidOperation: (${m.name}:String) [${C}], InvalidOperationException`, "ComputerNotInDomain,Microsoft.PowerShell.Commands.TestComputerSecureChannelCommand");
    if (isDc(m)) return [true];
    const c = compObj(m); const l = locateDc(m);
    if (!l.ok) fail(C, "ドメインのドメイン コントローラーに接続できませんでした。", "", "");
    const ok = !!c && c.pwVer === m.machPw;
    if (!a.Repair) { ctx.mark("tcsc"); return [ok]; }
    let cr = a.Credential; if (cr && typeof cr !== "object") cr = mkCred(str(cr), ctx.ask(`（資格情報の入力ダイアログ）\n${str(cr)} のパスワード:`, true));
    if (!cr) fail(C, "修復するには、ドメインの管理者を -Credential で指定します（このコンピューターはいまドメインに入れないため）。");
    const u = credOk(cr, true); if (!u || u === "noadmin") fail(C, "セキュリティで保護されたチャネルをリセットできませんでした。ユーザー名またはパスワードが正しくないか、権限がありません。", `InvalidOperation: (${m.name}:String) [${C}], InvalidOperationException`, "FailToResetSecureChannel,Microsoft.PowerShell.Commands.TestComputerSecureChannelCommand");
    const nv = Math.max(c.pwVer, m.machPw) + 1; c.pwVer = nv; m.machPw = nv; ctx.mark("tcsc:repair");
    return [true];
  } });

// ---- Windows LAPS（Windows に組み込まれた LAPS モジュール） ----
def("Update-LapsADSchema", { sw: ["Force"], grp: "LAPS", run(m, a, ctx) { adDc(m, null, "Update-LapsADSchema"); if (!termToken(m).has("schema admins")) fail("Update-LapsADSchema", "アクセスが拒否されました（Schema Admins のメンバーで実行します）。"); if (!a.Force && !ctx.confirm("Active Directory のスキーマ（msLAPS-Password などの属性を追加）", "スキーマの拡張")) return ""; S.ad.lapsSchema = true; ctx.mark("lapsschema"); return ""; } });
def("Set-LapsADComputerSelfPermission", { pos: ["Identity"], params: ["Identity", "Server"], grp: "LAPS", syn: 'Set-LapsADComputerSelfPermission -Identity "OU=PCs,OU=Computers,OU=Corp,DC=corp,DC=example,DC=com"',
  run(m, a) { const dc = adDc(m, a.Server, "Set-LapsADComputerSelfPermission"); if (!S.ad.lapsSchema) fail("Set-LapsADComputerSelfPermission", "スキーマに msLAPS 属性がありません。先に Update-LapsADSchema を実行します。"); const o = idObj("organizationalUnit", a.Identity, dc, "Set-LapsADComputerSelfPermission"); if (!S.ad.lapsPerm.some((d) => dnKey(d) === dnKey(o.dn))) S.ad.lapsPerm.push(o.dn); return { objs: [{ _t: "lapsp", Name: o.name, DistinguishedName: o.dn }] }; } });
VIEWS.lapsp = { fmt: "table", props: ["Name", "DistinguishedName"] };
def("Get-LapsADPassword", { pos: ["Identity"], params: ["Identity", "Domain", "DomainController"], sw: ["AsPlainText", "IncludeHistory"], grp: "LAPS", syn: "Get-LapsADPassword -Identity PC01 -AsPlainText",
  run(m, a, ctx) { const dc = adDc(m, null, "Get-LapsADPassword"); const c = idObj("computer", a.Identity, dc, "Get-LapsADPassword"); if (!termToken(m).has("domain admins")) fail("Get-LapsADPassword", "アクセスが拒否されました（LAPS パスワードを読み取る権限がありません）。"); if (!c.laps) return ""; ctx.mark("laps:get:" + nk(c.name)); return [{ _t: "laps", ComputerName: c.name, DistinguishedName: c.dn, Account: c.laps.acct, Password: a.AsPlainText ? c.laps.pw : "System.Security.SecureString", PasswordUpdateTime: winDate(c.laps.t), ExpirationTimestamp: winDate(c.laps.exp), Source: "EncryptedPassword", DecryptionStatus: "Success", AuthorizedDecryptor: `${LAB.nb}\\Domain Admins` }]; } });
VIEWS.laps = { fmt: "list" };
def("Invoke-LapsPolicyProcessing", { admin: true, grp: "LAPS", run(m) { const r = lapsProcess(m); if (!r.ok && r.why !== "nopol") return { text: "", err: "Windows LAPS の処理に失敗しました。イベント ログ（Application, ソース Microsoft-Windows-LAPS）を確認してください。\n" }; return ""; } });
def("Reset-LapsPassword", { admin: true, grp: "LAPS", run(m) { const r = lapsProcess(m, true); if (!r.ok) return { text: "", err: "Windows LAPS のポリシーが適用されていないため、パスワードを変更できません。\n" }; return ""; } });

// ---- 診断ツール（dcdiag・repadmin・netdom・nltest・redircmp・klist・net） ----
const dcTool = (m) => { if (!m.feat["RSAT-ADDS"]) nfail(`'${"dcdiag"}' は、内部コマンドまたは外部コマンド、操作可能なプログラムまたはバッチ ファイルとして認識されていません。`); };
function dcdiagRun(m, target) {
  const R = [];
  const t = (n, ok, d) => R.push({ n, ok, d });
  const rs = replState();
  t("Connectivity", target.power && svcUp(target, "NTDS"), `${target.name} に接続できません。`);
  t("Advertising", svcUp(target, "Netlogon") && svcUp(target, "Kdc"), `致命的なエラー: DsGetDcName (${target.name}) の呼び出しはエラー 1355 で失敗しました\n         ${target.name} は DC としてアドバタイズしていません。Netlogon サービスを確認してください。`);
  t("FrsEvent", true); t("DFSREvent", true); t("SysVolCheck", true); t("KccEvent", true);
  t("KnowsOfRoleHolders", Object.values(S.ad.fsmo).every((id) => M(id).power), "役割の持ち主の一部に接続できません。");
  t("MachineAccount", true); t("NCSecDesc", true);
  t("NetLogons", svcUp(target, "Netlogon"), "Netlogon が動いていません。");
  t("ObjectsReplicated", true);
  const fe = rs.errs.filter((e) => e.dst === target.id);
  t("Replications", !fe.length, fe.map((e) => `[Replications チェック,${M(e.dst).name}] 最近のレプリケーションの試行が失敗しました:\n            ${M(e.src).name} から ${M(e.dst).name} へ\n            名前付けコンテキスト: ${LAB.ddn}\n            レプリケーションでエラーが発生しました (1722):\n            RPC サーバーを利用できません。`).join("\n"));
  t("RidManager", true);
  const down = ["DNS", "Netlogon", "NTDS", "Kdc", "ADWS", "DFSR", "W32Time", "LanmanServer", "LanmanWorkstation"].filter((s) => !svcUp(target, s) && (s !== "DNS" || target.feat.DNS));
  t("Services", !down.length, down.map((s) => `            ${s} サービスが停止しています: [${target.name}]`).join("\n"));
  t("SystemLog", true); t("VerifyReferences", true);
  return R;
}
def("dcdiag", { raw: true, mod: "addst", grp: "AD の診断", syn: "dcdiag [/q] [/s:<DC>]", run(m, args, ctx) {
  if (!S.ad) nfail("\nディレクトリ サーバー診断\n\n初期セットアップを実行しています:\n   ホーム サーバーを見つけようとしています...\n   * DC が見つかりません。\n");
  const q = args.some((x) => nk(x) === "/q"); const sv = (args.find((x) => nk(x).startsWith("/s:")) || "").slice(3);
  const target = sv ? dcMachines().find((d) => nk(d.name) === nk(sv)) : isDc(m) ? m : locateDc(m).dc;
  if (!target) nfail(`\nディレクトリ サーバー診断\n\n初期セットアップを実行しています:\n   ホーム サーバーを見つけようとしています...\n   * ${sv || "DC"} に接続できません。\n`);
  const R = dcdiagRun(m, target); const bad = R.filter((r) => !r.ok);
  ctx.mark(`dcdiag:${target.id}:${bad.length ? 0 : 1}`);
  const line = (r) => `      テストを開始しています: ${r.n}\n${r.ok ? "" : r.d + "\n"}         ......................... ${target.name} はテスト ${r.n} に${r.ok ? "合格しました" : "失敗しました"}`;
  if (q) return bad.length ? { text: "", err: bad.map((r) => `${r.d}\n         ......................... ${target.name} はテスト ${r.n} に失敗しました`).join("\n") + "\n" } : "";
  return `\nディレクトリ サーバー診断\n\n初期セットアップを実行しています:\n   ホーム サーバーを見つけようとしています...\n   ホーム サーバー = ${target.name}\n   * AD フォレストが識別されました。\n   初期情報の収集が完了しました。\n\n必要なテストを実行しています\n\n   サーバーをテストしています: ${LAB.site}\\${target.name}\n${line(R[0])}\n\nプライマリ テストを実行しています\n\n   サーバーをテストしています: ${LAB.site}\\${target.name}\n${R.slice(1).map(line).join("\n")}\n\n   パーティション テストを実行しています: ${LAB.ddn.replace(/,.*/, "")}\n      ......................... ${LAB.ddn.split(",")[0].slice(3)} はテスト CheckSDRefDom に合格しました\n\n   エンタープライズ テストを実行しています: ${LAB.domain}\n      ......................... ${LAB.domain} はテスト LocatorCheck に合格しました\n      ......................... ${LAB.domain} はテスト Intersite に合格しました\n`;
} });
def("repadmin", { raw: true, mod: "addst", grp: "AD の診断", syn: "repadmin /replsummary | /showrepl [DC] | /syncall /AdeP", run(m, args, ctx) {
  if (!S.ad) nfail("repadmin 実行エラー: ドメイン コントローラーが見つかりません。");
  const f = nk(args[0] || ""); const rs = replState(); const dcs = rs.dcs;
  if (f === "/replsummary") {
    ctx.mark(`replsummary:${rs.ok ? 1 : 0}`);
    if (dcs.length < 2) return `レプリケーションの概要の開始時刻: ${fmtT(S.clock).replace(/\//g, "-")}\n\nレプリケーションの概要データの収集を開始しています。これには時間がかかる場合があります:\n  .\n\nソース DSA          最大デルタ    失敗/合計 %%   エラー\n\n宛先 DSA            最大デルタ    失敗/合計 %%   エラー\n\n（DC が 1 台なので、レプリケーションの相手がいません）\n`;
    const row = (d, side) => { const e = rs.errs.filter((x) => (side === "src" ? x.src : x.dst) === d.id); const delta = e.length ? ">60 日  " : `${pad2(Math.floor((S.clock - (S.ad.replLast || S.clock)) / 60e3) % 60)}m:${pad2(17 + (d.id === "DC01" ? 0 : 9))}s`; return ` ${padW(d.name, 18)}  ${padW(delta, 11)}  ${e.length ? 5 : 0} /   5  ${e.length ? "100" : "  0"}${e.length ? "  (1722) RPC サーバーを利用できません。" : ""}`; };
    return `レプリケーションの概要の開始時刻: ${fmtT(S.clock).replace(/\//g, "-")}\n\nレプリケーションの概要データの収集を開始しています。これには時間がかかる場合があります:\n  ${".".repeat(dcs.length * 3)}\n\n\nソース DSA          最大デルタ    失敗/合計 %%   エラー\n${dcs.map((d) => row(d, "src")).join("\n")}\n\n宛先 DSA            最大デルタ    失敗/合計 %%   エラー\n${dcs.map((d) => row(d, "dst")).join("\n")}\n\n${rs.ok ? "" : "\n操作中に以下のエラーが発生しました:\n  (1722) RPC サーバーを利用できません。\n"}`;
  }
  if (f === "/showrepl") {
    const t = args[1] ? dcMachines().find((d) => nk(d.name) === nk(args[1])) : isDc(m) ? m : dcs[0];
    if (!t) nfail("repadmin 実行エラー: 指定した DC に接続できません。");
    const others = dcs.filter((d) => d !== t);
    return `\n${LAB.site}\\${t.name}\nDSA オプション: IS_GC\nサイト オプション: (none)\nDSA オブジェクト GUID: ${t.id === "DC01" ? "5e2c7a10-3f1b-4d2e-9a77-0b1c2d3e4f50" : "8a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d"}\nDSA 起動 ID: ${t.id === "DC01" ? "c0ffee00-1111-4222-8333-444455556666" : "d00dfeed-7777-4888-9999-aaaabbbbcccc"}\n\n==== 受信側の近隣サーバー ======================================\n\n${others.length ? others.map((o) => { const e = rs.errs.find((x) => x.src === o.id && x.dst === t.id); return ["DC=ForestDnsZones," + LAB.ddn, LAB.ddn, "CN=Configuration," + LAB.ddn, "CN=Schema,CN=Configuration," + LAB.ddn, "DC=DomainDnsZones," + LAB.ddn].map((nc) => `${nc}\n    ${LAB.site}\\${o.name} (RPC 経由)\n        DSA オブジェクト GUID: ...\n        ${e ? `前回の試行 @ ${fmtT(S.clock).replace(/\//g, "-")} は失敗しました。結果 1722 (0x6ba):\n            RPC サーバーを利用できません。\n        最後の成功 @ ${fmtT(S.ad.replLast || S.ad.created).replace(/\//g, "-")}。` : `前回の試行 @ ${fmtT(S.clock - 120e3).replace(/\//g, "-")} は成功しました。`}`).join("\n\n"); }).join("\n\n") : "（受信側の近隣サーバーはありません）"}\n`;
  }
  if (f === "/syncall") {
    const t = isDc(m) ? m : dcs[0]; ctx.mark("syncall");
    if (!rs.ok) return { text: `${t.name}.${LAB.domain} で保持されているすべての NC を同期しています。\nパーティションを同期しています: ${LAB.ddn}\n`, err: `SyncAll が次のエラーを報告しました:\n    ${rs.errs.map((e) => `${M(e.src).name} から ${M(e.dst).name} への同期中にエラーが発生しました:\n    エラー 1722 (RPC サーバーを利用できません。)`).join("\n    ")}\n` };
    replSync();
    return `${t.name}.${LAB.domain} で保持されているすべての NC を同期しています。\nパーティションを同期しています: ${LAB.ddn}\n${dcs.filter((d) => d !== t).map((d) => `コールバック メッセージ: 次のレプリケーションが正常に完了しました:\n    差出人: ${d.name}\n    宛先  : ${t.name}`).join("\n")}\nコールバック メッセージ: SyncAll はエラーなしで終了しました。\n\nSyncAll はエラーなしで終了しました。\n`;
  }
  return "使い方: repadmin /replsummary | repadmin /showrepl [DC 名] | repadmin /syncall /AdeP\n";
} });
def("netdom", { raw: true, mod: "addst", grp: "AD の診断", syn: "netdom query fsmo | netdom query dc", run(m, args, ctx) {
  if (!S.ad) nfail("ドメインのドメイン コントローラーが見つかりませんでした。\nコマンドは正しく完了しませんでした。");
  if (nk(args[0]) === "query" && nk(args[1]) === "fsmo") { ctx.mark("fsmo"); const f = S.ad.fsmo, d = (k) => `${M(f[k]).name}.${LAB.domain}`; return `スキーマ マスター               ${d("schema")}\nドメイン名前付けマスター        ${d("naming")}\nPDC                             ${d("pdc")}\nRID プール マネージャー         ${d("rid")}\nインフラストラクチャ マスター   ${d("infra")}\nコマンドは正しく完了しました。\n`; }
  if (nk(args[0]) === "query" && nk(args[1]) === "dc") return `ドメインのドメイン コントローラーの一覧:\n\n${dcMachines().map((d) => d.name).join("\n")}\nコマンドは正しく完了しました。\n`;
  return "使い方: netdom query fsmo | netdom query dc\n";
} });
def("nltest", { raw: true, grp: "AD の診断", syn: "nltest /dsgetdc:corp.example.com | /sc_verify:corp.example.com | /dclist:corp.example.com", run(m, args, ctx) {
  const a0 = args[0] || ""; const [op, dom] = [nk(a0.split(":")[0]), (a0.split(":")[1] || "").trim()];
  if (op === "/dsgetdc") { const l = S.ad && nk(dom) === LAB.domain ? locateDc(m, dom) : { ok: false }; if (!l.ok) nfail("DsGetDcName の取得に失敗しました: 状態 = 1355 0x54b ERROR_NO_SUCH_DOMAIN"); ctx.mark("dsgetdc"); const d = l.dc; const pdc = S.ad.fsmo.pdc === d.id; return `           DC: \\\\${d.name}.${LAB.domain}\n      アドレス: \\\\${d.nic.ip}\n     Dom Guid: 7f3e2d1c-0b9a-4876-a5f4-e3d2c1b0a998\n     Dom 名: ${LAB.domain}\n  フォレスト名: ${LAB.domain}\n DC サイト名: ${LAB.site}\nクライアントのサイト名: ${LAB.site}\n        フラグ: ${pdc ? "PDC " : ""}GC DS LDAP KDC TIMESERV WRITABLE DNS_DC DNS_DOMAIN DNS_FOREST CLOSE_SITE FULL_SECRET WS DS_8 DS_9 DS_10 KEYLIST\nコマンドは正しく完了しました\n`; }
  if (op === "/sc_verify" || op === "/sc_query") { if (!m.dom) nfail("I_NetLogonControl の取得に失敗しました: 状態 = 1355 0x54b ERROR_NO_SUCH_DOMAIN"); const c = compObj(m); const l = locateDc(m); const ok = c && c.pwVer === m.machPw && l.ok; ctx.mark("scverify"); return `フラグ: b0 HAS_IP  HAS_TIMESERV\n信頼された DC 名 \\\\${l.ok ? l.dc.name + "." + LAB.domain : ""}\n信頼された DC 接続状態 Status = ${l.ok ? "0 0x0 NERR_Success" : "1311 0x51f ERROR_NO_LOGON_SERVERS"}\n${op === "/sc_verify" ? `信頼の検証 状態 = ${ok ? "0 0x0 NERR_Success" : "5 0x5 ERROR_ACCESS_DENIED"}\n` : ""}コマンドは正しく完了しました\n`; }
  if (op === "/dclist") { if (!S.ad) nfail("DC の一覧を取得できませんでした: 状態 = 1355 0x54b ERROR_NO_SUCH_DOMAIN"); return `ドメイン ${LAB.domain} の DC の一覧を取得しています。\n${dcMachines().map((d) => `    ${d.name}.${LAB.domain}${S.ad.fsmo.pdc === d.id ? " [PDC]" : ""}  [DS] サイト: ${LAB.site}`).join("\n")}\nコマンドは正しく完了しました\n`; }
  return "使い方: nltest /dsgetdc:<ドメイン> | /sc_verify:<ドメイン> | /dclist:<ドメイン>\n";
} });
def("redircmp", { raw: true, mod: "addst", grp: "AD の診断", syn: 'redircmp "OU=PCs,OU=Computers,OU=Corp,DC=corp,DC=example,DC=com"', run(m, args, ctx) {
  const dn = args.join(" "); if (!S.ad) nfail("リダイレクトに失敗しました。ドメイン コントローラーが見つかりません。");
  if (!dn) return "使い方: redircmp <コンテナーの DN>\n";
  if (!containerExists(dn)) nfail(`エラー、${dn} が見つかりません。リダイレクトは失敗しました。`);
  S.ad.redir = byDn(dn).dn; ctx.mark("redircmp"); return "リダイレクトは成功しました。\n";
} });
def("klist", { raw: true, grp: "ドメイン参加", syn: "klist | klist purge | klist -li 0x3e7 purge", run(m, args, ctx) {
  const purge = args.some((x) => nk(x) === "purge"); const sys = args.some((x) => nk(x) === "0x3e7");
  if (purge) {
    if (sys) { if (!termIsAdmin(m)) nfail("klist が失敗しました: 0xc0000022/-1073741790"); const c = compObj(m); if (c) m.ctok = [...tokenOf(c)]; ctx.mark("klist:sys"); return "\n現在のログオン ID は 0:0x3e7 です\n\tすべてのチケットを削除しています:\n\tチケットが削除されました。\n"; }
    if (m.sess && !m.sess.local && S.ad && S.ad.objs[m.sess.guid] && locateDc(m).ok) { m.sess.nt = [...tokenOf(S.ad.objs[m.sess.guid])]; }
    ctx.mark("klist:purge"); return "\n現在のログオン ID は 0:0x3e4c2 です\n\tすべてのチケットを削除しています:\n\tチケットが削除されました。\n";
  }
  if (!m.dom || (m.kind === "client" && (!m.sess || m.sess.local))) return "\n現在のログオン ID は 0:0x3e4c2 です\n\nキャッシュされたチケット: (0)\n";
  const who = (termUser(m).split("\\")[1]); const R = LAB.domain.toUpperCase(); const l = locateDc(m); const kdc = l.ok ? `${l.dc.name}.${LAB.domain}` : "";
  return `\n現在のログオン ID は 0:0x3e4c2 です\n\nキャッシュされたチケット: (2)\n\n#0>\tクライアント: ${who} @ ${R}\n\tサーバー: krbtgt/${R} @ ${R}\n\tKerbTicket (暗号化) の種類: AES-256-CTS-HMAC-SHA1-96\n\tチケット フラグ 0x40e10000 -> forwardable renewable initial pre_authent name_canonicalize\n\t開始時刻: ${winDate(S.clock - 1800e3)} (ローカル)\n\t終了時刻: ${winDate(S.clock + 8 * 3600e3)} (ローカル)\n\t更新時間: ${winDate(S.clock + 7 * 86400e3)} (ローカル)\n\tセッション キーの種類: AES-256-CTS-HMAC-SHA1-96\n\tキャッシュ フラグ: 0x1 -> PRIMARY\n\t呼び出された KDC: ${kdc}\n\n#1>\tクライアント: ${who} @ ${R}\n\tサーバー: ldap/${kdc} @ ${R}\n\tKerbTicket (暗号化) の種類: AES-256-CTS-HMAC-SHA1-96\n\t呼び出された KDC: ${kdc}\n`;
} });
def("gpupdate", { raw: true, grp: "グループ ポリシー", syn: "gpupdate [/force] [/target:computer|user]", run(m, args, ctx) { ctx.mark("gpupdate"); return gpUpdate(m); } });
def("gpresult", { raw: true, grp: "グループ ポリシー", syn: "gpresult /r [/scope user|computer]  /  gpresult /h <ファイル>", run(m, args, ctx) {
  const lo = args.map(nk); const si = lo.findIndex((x) => x.startsWith("/scope")); let sc = si >= 0 ? (lo[si].includes(":") ? lo[si].split(":")[1] : lo[si + 1]) : "";
  if (!lo.some((x) => ["/r", "/v", "/z", "/h", "/x"].includes(x))) return "\nGPRESULT [/S システム [/U ユーザー名 [/P [パスワード]]]] [/SCOPE スコープ]\n           [/USER ターゲット ユーザー名] [/R | /V | /Z] [(/X | /H) <ファイル名> [/F]]\n\n説明:\n    このコマンド ライン ツールは、対象のユーザーとコンピューターのポリシーの結果 (RSoP) 情報を表示します。\n";
  if (sc === "computer" && m.kind === "client" && !termIsAdmin(m)) nfail("エラー: アクセスが拒否されました。");
  const t = gpresultText(m, sc); ctx.mark("gpresult");
  const hi = lo.indexOf("/h"); if (hi >= 0) { const f = args[hi + 1]; if (!f) nfail("エラー: /h オプションにファイル名がありません。"); writeFile(m, f, "<!-- gpresult の HTML レポート（演習では gpresult /r の内容を保存しています） -->\n" + t); return ""; }
  return t;
} });
def("net", { raw: true, grp: "基本", syn: "net user [名前] /domain | net group \"名前\" /domain | net accounts /domain | net use | net share", run(m, args, ctx) {
  const sub = nk(args[0]); const dom = args.some((x) => nk(x) === "/domain"); const rest = args.slice(1).filter((x) => !x.startsWith("/"));
  const needDom = () => { if (!S.ad || !(m.dom || isDc(m)) || !locateDc(m).ok) nfail("この要求は、ドメイン corp.example.com のドメイン コントローラーで処理されます。\n\nシステム エラー 1355 が発生しました。\n\n指定されたドメインが存在しないか、またはアクセスできません。"); };
  if (sub === "user") {
    if (dom || isDc(m)) { needDom(); if (!rest.length) return `\n\\\\${M(S.ad.fsmo.pdc).name}.${LAB.domain} のユーザー アカウント\n\n-------------------------------------------------------------------------------\n${adObjs().filter((o) => o.cls === "user").map((o) => padW(o.sam, 25)).join("").replace(/(.{75})/g, "$1\n")}\nコマンドは 1 つ以上のエラーで完了しました。\n`.replace("1 つ以上のエラーで", "正常に"); const u = userByUpnOrSam(rest[0]); if (!u) nfail("ユーザー名が見つかりません。\n\nNET HELPMSG 2221 と入力すると、ヘルプが表示されます。"); return `ユーザー名                         ${u.sam}\nフル ネーム                        ${u.display || u.name}\nコメント                           ${u.desc || ""}\nアカウント有効                     ${u.enabled ? "Yes" : "No"}\nアカウントの期限                   無期限\n\n最終パスワード変更日時             ${tfmt(u.pwT)}\n\nパスワード変更可                   ${u.mustChange ? "次回ログオン時に変更が必要" : ""}\nユーザーによるパスワード変更可能   Yes\n\n最終ログオン日時                   ${u.lastLogon ? tfmt(u.lastLogon) : "なし"}\nロックアウト                       ${u.locked ? "Yes" : "No"}\n\nローカル グループ メンバー         ${groupsOf(u).filter((g) => g.scope === "DomainLocal").map((g) => "*" + g.sam).join("  ")}\nグローバル グループ メンバーシップ ${groupsOf(u).filter((g) => g.scope !== "DomainLocal").map((g) => "*" + g.sam).join("  ")}\nコマンドは正常に終了しました。\n`; }
    return `\n\\\\${m.name} のユーザー アカウント\n\n-------------------------------------------------------------------------------\n${Object.keys(m.users).join("    ")}\nコマンドは正常に終了しました。\n`;
  }
  if (sub === "group") { needDom(); const g = rest.length ? groupByName(rest.join(" ")) : null; if (rest.length && !g) nfail("グループが見つかりません。"); if (!g) return adObjs().filter((o) => o.cls === "group" && !o.builtin).map((o) => "*" + o.sam).join("\n") + "\nコマンドは正常に終了しました。\n"; return `グループ名     ${g.sam}\nコメント       ${g.desc || ""}\n\nメンバー\n\n-------------------------------------------------------------------------------\n${g.members.map((x) => (S.ad.objs[x] || {}).sam).filter(Boolean).join("    ")}\nコマンドは正常に終了しました。\n`; }
  if (sub === "accounts") { if (dom) needDom(); const p = dom || m.dom ? acctPol() : { pwMinLen: 0, pwMaxAge: 42, pwMinAge: 0, pwHistory: 0, lockThr: 10, lockDur: 10, lockReset: 10 }; ctx.mark("netaccounts"); return `強制ログオフまでの時間:                                   なし\nパスワードの有効期間 (日):                                ${p.pwMinAge}\nパスワードの最長有効期間 (日):                            ${p.pwMaxAge}\nパスワードの最小の長さ:                                   ${p.pwMinLen}\nパスワードの履歴の長さ:                                   ${p.pwHistory || "なし"}\nロックアウトのしきい値:                                   ${p.lockThr || "なし"}\nロックアウト期間 (分):                                    ${p.lockDur}\nロックアウト監視ウィンドウ (分):                          ${p.lockReset}\nコンピューターの役割:                                     ${isDc(m) ? (S.ad.fsmo.pdc === m.id ? "PRIMARY" : "BACKUP") : "WORKSTATION"}\nコマンドは正常に終了しました。\n`.replace("パスワードの有効期間 (日)", "パスワードの最短有効期間 (日)"); }
  if (sub === "use") { const s = m.sess; const dv = s && s.drives ? Object.entries(s.drives) : []; if (rest.length === 2) { const r = shareAccess(m, rest[1], false); if (!r.ok) nfail("システム エラー 5 が発生しました。\n\nアクセスが拒否されました。"); s.drives = { ...s.drives, [rest[0].toUpperCase()]: { path: rest[1], label: "" } }; return "コマンドは正常に終了しました。\n"; } return `新しい接続は記憶されます。\n\n\nステータス  ローカル名 リモート名                ネットワーク名\n\n-------------------------------------------------------------------------------\n${dv.map(([l, d]) => `OK          ${padW(l, 10)} ${padW(d.path, 25)} Microsoft Windows Network`).join("\n")}\nコマンドは正常に終了しました。\n`; }
  if (sub === "share") { const L = Object.values(m.shares); return `\n共有名       リソース                        注釈\n\n-------------------------------------------------------------------------------\nC$           C:\\                             既定の共有\nIPC$                                         リモート IPC\nADMIN$       C:\\Windows                      リモート管理\n${isDc(m) ? "NETLOGON     C:\\Windows\\SYSVOL\\sysvol\\corp.example.com\\SCRIPTS ログオン サーバー共有\nSYSVOL       C:\\Windows\\SYSVOL\\sysvol        ログオン サーバー共有\n" : ""}${L.map((s) => `${padW(s.name, 12)} ${padW(s.path, 31)}`).join("\n")}\nコマンドは正常に終了しました。\n`; }
  if (sub === "localgroup") { return `エイリアス名     ${rest[0] || "administrators"}\nコメント         コンピューター/ドメインに完全なアクセスがあります\n\nメンバー\n\n-------------------------------------------------------------------------------\nAdministrator\n${m.dom ? "CORP\\Domain Admins\n" : ""}${m.kind === "client" ? "localadmin\n" : ""}コマンドは正常に終了しました。\n`; }
  return "このコマンドの構文は次のとおりです:\n\nNET\n    [ ACCOUNTS | GROUP | LOCALGROUP | SHARE | USE | USER ]\n";
} });
