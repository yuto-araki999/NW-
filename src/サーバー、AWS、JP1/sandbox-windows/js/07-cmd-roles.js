// ===== AD 以外の役割（DFS・FSRM・シャドウ コピー・印刷・WSUS・証明書サービス・IIS・Hyper-V・DHCP フェールオーバー・リモート デスクトップ・NPS・UPN） =====
// core-sw01 に入っている 802.1X の設定（ネットワーク担当が設定済みという前提。架空の値）
const RADIUS_SW = { addr: "10.30.10.1", key: "Radius-Lab#2026", server: "10.30.10.31", port: "GigabitEthernet1/0/11" };
Object.assign(PW, { ops: "Ops-Lab#2026", radius: "Radius-Lab#2026", dhcpfo: "Dhcp-Fo#2026" });
Object.assign(MOD_OK, {
  dfs: (m) => !!m.feat["RSAT-DFS-Mgmt-Con"], fsrm: (m) => !!m.feat["RSAT-FSRM-Mgmt"], wsus: (m) => !!m.feat["UpdateServices-RSAT"],
  adcs: (m) => !!m.feat["ADCS-Cert-Authority"], iis: (m) => !!m.feat["Web-Server"], hv: (m) => !!m.feat["RSAT-Hyper-V-Tools"], nps: (m) => !!m.feat.NPAS,
});
const clone2 = (o) => JSON.parse(JSON.stringify(o));
function sizeOf(v) { const x = String(str(v)).trim().toUpperCase().match(/^([\d.]+)\s*(KB|MB|GB|TB)?$/); if (!x) return NaN; return Math.round(+x[1] * ({ KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 }[x[2]] || 1)); }
const fmtSize = (n) => (n >= 1024 ** 3 ? `${+(n / 1024 ** 3).toFixed(1)} GB` : n >= 1024 ** 2 ? `${+(n / 1024 ** 2).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`);
const fileSz = (e) => e.sz || Math.max(4096, (e.c || "").length);
const under2 = (p, base) => nk(p) === nk(base) || nk(p).startsWith(nk(base).replace(/\\$/, "") + "\\");
const usage = (m, p) => Object.entries(m.fs).filter(([k, e]) => e.t === "f" && under2(k, p)).reduce((s, [, e]) => s + fileSz(e), 0);
const machByName = (n) => { const r = String(str(n)).replace(/^\\\\/, "").split(/[\\.]/)[0]; return Object.values(S.m).find((x) => nk(x.name) === nk(r)) || null; };
// 画面の操作を、そのサーバーの PowerShell で実行する（管理ツールの画面から使う）
function guiPsOn(id, line) {
  const m = M(id); if (!m || !m.power) throw new Error(`${id} の電源が入っていません`);
  const r = runAuto(m, line, []); m.history.pop();
  const err = ((r && r.parts) || []).find((p) => p.c === "err");
  S.ui.psLog = [...(S.ui.psLog || []), { t: S.clock, host: m.name, line, ok: !err }].slice(-15);
  if (err) throw new Error(err.t.split("\n")[0].replace(/^\S+ : /, ""));
  return r;
}

// ---- 役割を入れたときの後処理（Install-WindowsFeature から呼ばれる） ----
function featHook(m, nw, ctx, a) {
  if (nw.includes("Hyper-V") && m.id !== "HV01") { for (const f of ["Hyper-V", "RSAT-Hyper-V-Tools"]) delete m.feat[f]; fail("Install-WindowsFeature", "Hyper-V をインストールできません: プロセッサに必要な仮想化機能がありません。（このサーバー自体が仮想マシンです。Hyper-V は物理サーバーの HV01 に入れます）", "InvalidOperation: (Hyper-V:String) [Install-WindowsFeature], Exception", "Alteration_PrerequisiteCheck_Failed,Microsoft.Windows.ServerManager.Commands.AddWindowsFeatureCommand"); }
  if (nw.includes("FS-DFS-Namespace")) svcSet(m, "Dfs", "Running", "Automatic");
  if (nw.includes("FS-DFS-Replication")) svcSet(m, "DFSR", "Running", "Automatic");
  if (nw.includes("FS-Resource-Manager")) svcSet(m, "SrmSvc", "Running", "Automatic");
  if (nw.includes("Web-Server")) { svcSet(m, "W3SVC", "Running", "Automatic"); m.iis = m.iis || { sites: { "Default Web Site": { id: 1, path: "%SystemDrive%\\inetpub\\wwwroot", bind: [{ proto: "http", ip: "*", port: 80, host: "" }] } } }; m.fs["C:\\inetpub"] = { t: "d" }; m.fs["C:\\inetpub\\wwwroot"] = { t: "d" }; m.fs["C:\\inetpub\\wwwroot\\iisstart.htm"] = { t: "f", c: "<!DOCTYPE html>\x3ctitle>IIS Windows Server\x3c/title>", mt: S.clock }; }
  if (nw.includes("UpdateServices")) { svcSet(m, "WsusService", "Stopped", "Automatic"); ctx.warn("追加の構成が必要です。WSUS のインストール後のタスク（wsusutil.exe postinstall CONTENT_DIR=…）を実行するまで、WSUS は使えません。"); }
  if (nw.includes("ADCS-Cert-Authority")) ctx.warn("この役割を入れただけでは、まだ証明機関として動きません。Install-AdcsCertificationAuthority で構成します。");
  if (nw.includes("NPAS")) { svcSet(m, "IAS", "Running", "Automatic"); m.nps = m.nps || { clients: {}, pols: [], dirty: false }; }
  if (nw.includes("Print-Server")) svcSet(m, "Spooler", "Running", "Automatic");
  if (nw.includes("Hyper-V")) {
    m.hvBoot = m.boot; m.hv = m.hv || { sw: {}, vms: {} }; ctx.warn("インストール処理を完了するには、このサーバーを再起動する必要があります。");
    const o = { objs: [{ _t: "featr", Success: true, "Restart Needed": "Yes", "Exit Code": "SuccessRestartRequired", "Feature Result": "{" + nw.map((f) => FEAT[f]).join(", ") + "}" }] };
    if (a.Restart) o.reboot = "restart"; return o;
  }
  return null;
}
function extListens(m, port) {
  if (port === 80) return !!(m.iis && svcUp(m, "W3SVC"));
  if (port === 443) return !!(m.iis && svcUp(m, "W3SVC") && m.iis.sites["Default Web Site"].bind.some((b) => b.proto === "https" && b.port === 443));
  if (port === 8530) return !!(S.wsus && S.wsus.host === m.id && svcUp(m, "WsusService"));
  if (port === 1812 || port === 1813) return svcUp(m, "IAS");
  return undefined;
}
const rdpOn = (m) => { const s = (m.gp.comp && m.gp.comp.set) || {}; if (s.rdpAllow === false) return false; return svcUp(m, "TermService") && (s.rdpAllow === true || !!m.rdp); };
// コンピューターのポリシーを処理したあとに動くもの（WSUS への報告・証明書の自動登録・有線 LAN の 802.1X）
function compHook(m) {
  const set = (m.gp.comp && m.gp.comp.set) || {};
  if (set.wuServer) wuReport(m);
  if (set.autoEnroll) autoEnroll(m, "gp");
  if (set.wired && m.kind === "client") svcSet(m, "dot3svc", "Running", "Automatic");
}
function extTick() {
  const t = jst(S.clock);
  if (t.mi === 0 && (t.h === 7 || t.h === 12) && t.wd >= 1 && t.wd <= 5)
    for (const m of Object.values(S.m)) for (const [vol, v] of Object.entries(m.vss || {})) if (v.sched && m.power) { const last = v.copies[v.copies.length - 1]; if (!last || S.clock - last.t > 30 * 60e3) vssSnap(m, vol, "スケジュール"); }
}

// ===== DFS 名前空間 =====
function dfsResolve(m, u) {
  if (![nk(LAB.domain), nk(LAB.nb)].includes(nk(u.host)) || !u.share || !S.dfs) return null;
  const root = S.dfs.roots[nk(u.share)]; if (!root) return null;
  const npath = `\\\\${u.host}\\${u.share} にアクセスできません。名前のつづりを確認してください。ネットワークに問題がある可能性があります。\n\nエラー コード: 0x80070035\nネットワーク パスが見つかりません。`;
  if (!locateDc(m).ok) return { ok: false, msg: npath, code: "dns" };
  const base = `\\\\${u.host}\\${u.share}`;
  if (!u.rest) return { ok: true, list: Object.values(root.folders).map((f) => ({ name: f.name, nav: `${base}\\${f.name}` })), srv: { name: `${u.host}\\${u.share}` }, dfsRoot: true };
  const [first, ...more] = u.rest.split("\\"); const f = root.folders[nk(first)];
  if (!f) return { ok: false, msg: `${base}\\${u.rest} が見つかりません。`, code: "nopath" };
  return { target: f.target + (more.length ? "\\" + more.join("\\") : ""), folder: f.name, path: `${base}\\${f.name}` };
}
const dfsPath = (p) => { const u = uncParse(p); if (!u || ![nk(LAB.domain), nk(LAB.nb)].includes(nk(u.host)) || !u.share) fail("New-DfsnRoot", `パス '${str(p)}' は、ドメイン ベースの名前空間のパス（\\\\${LAB.domain}\\名前）ではありません。`); return u; };
VIEWS.dfsr = { fmt: "table", props: ["Path", "Type", "Properties", "TimeToLiveSec", "State", "Description"] };
VIEWS.dfsf = { fmt: "table", props: ["Path", "State", "Flags", "Description"] };
VIEWS.dfst = { fmt: "table", props: ["Path", "TargetPath", "State", "ReferralPriorityClass", "ReferralPriorityRank"] };
const dfsRootView = (r) => ({ _t: "dfsr", Path: r.path, Type: "Domain V2", Properties: "{Site Costing}", TimeToLiveSec: 300, State: "Online", Description: r.desc || "", _str: r.path });
def("New-DfsnRoot", { params: ["Path", "TargetPath", "Type", "Description", "ComputerName"], mod: "dfs", admin: true, grp: "DFS 名前空間", syn: "New-DfsnRoot -Path \\\\corp.example.com\\Share -TargetPath \\\\FS01\\Share -Type DomainV2",
  run(m, a) {
    const C = "New-DfsnRoot"; const u = dfsPath(a.Path); const t = uncParse(str(a.TargetPath)); if (!t || !t.share) fail(C, "TargetPath は \\\\FS01\\Share のように、名前空間サーバーの共有で指定します。");
    if (!S.ad) fail(C, "ドメインが見つかりません。"); const ty = nk(a.Type || "");
    if (!["domainv2", "domainv1"].includes(ty)) fail(C, "-Type には DomainV2 を指定します（ドメイン ベースの名前空間。Windows Server 2008 モード）。Standalone は 1 台のサーバーに依存するので、この演習では使いません。");
    const srv = machByName(t.host); if (!srv || !svcUp(srv, "Dfs")) fail(C, `名前空間サーバー ${t.host} で DFS 名前空間のサービスが動いていません（FS-DFS-Namespace の役割を入れます）。`, `NotSpecified: (MSFT_DfsNamespace:ROOT/Microsoft/Windows/dfsn/MSFT_DfsNamespace) [${C}], CimException`, `Windows System Error 1722,${C}`);
    if (!Object.keys(srv.shares).some((k) => nk(k) === nk(t.share))) fail(C, `ターゲットの共有 \\\\${t.host}\\${t.share} が見つかりません。先に New-SmbShare で共有を作ります。`, `NotSpecified: (MSFT_DfsNamespace:ROOT/Microsoft/Windows/dfsn/MSFT_DfsNamespace) [${C}], CimException`, `Windows System Error 2,${C}`);
    if (S.dfs.roots[nk(u.share)]) fail(C, `名前空間 \\\\${LAB.domain}\\${u.share} は既に存在します。`, `ResourceExists: (MSFT_DfsNamespace:ROOT/Microsoft/Windows/dfsn/MSFT_DfsNamespace) [${C}], CimException`, `Windows System Error 183,${C}`);
    const r = { path: `\\\\${LAB.domain}\\${u.share}`, name: u.share, target: `\\\\${srv.name}\\${t.share}`, type: "DomainV2", desc: str(a.Description), folders: {} };
    S.dfs.roots[nk(u.share)] = r; return [dfsRootView(r)];
  } });
def("Get-DfsnRoot", { pos: ["Path"], params: ["Path", "Domain"], mod: "dfs", grp: "DFS 名前空間", run(m, a) { const L = Object.values(S.dfs.roots).filter((r) => !a.Path || nk(r.path) === nk(str(a.Path))); if (a.Path && !L.length) fail("Get-DfsnRoot", `名前空間 ${str(a.Path)} が見つかりません。`, "ObjectNotFound: (MSFT_DfsNamespace:ROOT/Microsoft/Windows/dfsn/MSFT_DfsNamespace) [Get-DfsnRoot], CimException", "Windows System Error 1168,Get-DfsnRoot"); return L.map(dfsRootView); } });
def("New-DfsnFolder", { params: ["Path", "TargetPath", "Description"], mod: "dfs", admin: true, grp: "DFS 名前空間", syn: "New-DfsnFolder -Path \\\\corp.example.com\\Share\\Sales -TargetPath \\\\FS01\\Sales",
  run(m, a) {
    const C = "New-DfsnFolder"; const u = dfsPath(a.Path); const r = S.dfs.roots[nk(u.share)];
    if (!r) fail(C, `名前空間 \\\\${LAB.domain}\\${u.share} が見つかりません。先に New-DfsnRoot で作ります。`, `ObjectNotFound: (MSFT_DfsNamespaceFolder:ROOT/Microsoft/Windows/dfsn/MSFT_DfsNamespaceFolder) [${C}], CimException`, `Windows System Error 1168,${C}`);
    if (!u.rest || u.rest.includes("\\")) fail(C, "Path は \\\\corp.example.com\\Share\\Sales のように、名前空間の 1 つ下のフォルダーで指定します。");
    const t = uncParse(str(a.TargetPath)); const srv = t && machByName(t.host);
    if (!t || !t.share || !srv || !Object.keys(srv.shares).some((k) => nk(k) === nk(t.share))) fail(C, `フォルダー ターゲット ${str(a.TargetPath)} の共有が見つかりません。`, `NotSpecified: (MSFT_DfsNamespaceFolder:ROOT/Microsoft/Windows/dfsn/MSFT_DfsNamespaceFolder) [${C}], CimException`, `Windows System Error 2,${C}`);
    if (r.folders[nk(u.rest)]) fail(C, `フォルダー ${str(a.Path)} は既に存在します。`, `ResourceExists: (MSFT_DfsNamespaceFolder:ROOT/Microsoft/Windows/dfsn/MSFT_DfsNamespaceFolder) [${C}], CimException`, `Windows System Error 183,${C}`);
    r.folders[nk(u.rest)] = { name: u.rest, target: `\\\\${srv.name}\\${t.share}`, desc: str(a.Description) };
    return [{ _t: "dfsf", Path: `${r.path}\\${u.rest}`, State: "Online", Flags: "", Description: str(a.Description) }];
  } });
def("Get-DfsnFolder", { pos: ["Path"], params: ["Path"], mod: "dfs", grp: "DFS 名前空間", run(m, a) { const u = dfsPath(a.Path); const r = S.dfs.roots[nk(u.share)]; if (!r) fail("Get-DfsnFolder", `名前空間 ${str(a.Path)} が見つかりません。`); const pat = (u.rest || "*").replace(/\*/g, ".*"); return Object.values(r.folders).filter((f) => new RegExp("^" + pat + "$", "i").test(f.name)).map((f) => ({ _t: "dfsf", Path: `${r.path}\\${f.name}`, State: "Online", Flags: "", Description: f.desc })); } });
def("Get-DfsnFolderTarget", { pos: ["Path"], params: ["Path"], mod: "dfs", grp: "DFS 名前空間", run(m, a) { const u = dfsPath(a.Path); const r = S.dfs.roots[nk(u.share)]; const f = r && r.folders[nk(u.rest || "")]; if (!f) fail("Get-DfsnFolderTarget", `フォルダー ${str(a.Path)} が見つかりません。`, "ObjectNotFound: (MSFT_DfsNamespaceFolderTarget:ROOT/Microsoft/Windows/dfsn/MSFT_DfsNamespaceFolderTarget) [Get-DfsnFolderTarget], CimException", "Windows System Error 1168,Get-DfsnFolderTarget"); return [{ _t: "dfst", Path: `${r.path}\\${f.name}`, TargetPath: f.target, State: "Online", ReferralPriorityClass: "sitecost-normal", ReferralPriorityRank: 0 }]; } });

// ===== ファイル サーバー リソース マネージャー（クォータとファイル スクリーン） =====
const FG = {
  av: { en: "Audio and Video Files", ja: "オーディオ ファイルとビデオ ファイル", pat: ["*.aac", "*.avi", "*.flac", "*.m4a", "*.mkv", "*.mov", "*.mp3", "*.mp4", "*.mpeg", "*.mpg", "*.wav", "*.wma", "*.wmv"] },
  exe: { en: "Executable Files", ja: "実行可能ファイル", pat: ["*.bat", "*.cmd", "*.com", "*.cpl", "*.exe", "*.js", "*.msi", "*.msp", "*.pif", "*.ps1", "*.scr", "*.vbs", "*.wsf"] },
  img: { en: "Image Files", ja: "イメージ ファイル", pat: ["*.bmp", "*.gif", "*.jpeg", "*.jpg", "*.png", "*.tif", "*.tiff"] },
};
const FS_TPL = { av: ["Block Audio and Video Files", "オーディオ ファイルとビデオ ファイルのブロック"], exe: ["Block Executable Files", "実行可能ファイルのブロック"], img: ["Block Image Files", "イメージ ファイルのブロック"] };
const fgKey = (n) => Object.keys(FG).find((k) => nk(FG[k].en) === nk(n) || nk(FG[k].ja) === nk(n));
const tplKey = (n) => Object.keys(FS_TPL).find((k) => FS_TPL[k].some((x) => nk(x) === nk(n)));
const globRe = (p) => new RegExp("^" + p.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i");
const fsrmOf = (m) => (m.fsrm = m.fsrm || { quotas: {}, screens: {} });
function fsrmCheck(srv, dir, name, who, size) {
  if (!srv || !srv.fsrm || !svcUp(srv, "SrmSvc")) return null;
  const full = dir.replace(/\\$/, "") + "\\" + name;
  for (const [p, sc] of Object.entries(srv.fsrm.screens)) {
    if (!sc.active || !under2(dir, p)) continue;
    for (const g of sc.groups) if (FG[g].pat.some((x) => globRe(x).test(name))) {
      logEv(srv, "Application", 8215, "警告", "SRMSVC", `ユーザー ${who} が、ファイル ${full} を ${dir} に保存しようとしました。このファイルは、サーバー ${srv.name} で許可されていないファイル グループ "${FG[g].ja}" に一致します。`);
      S.track.screened = { name, who, t: S.clock };
      return { msg: "アクセスが拒否されました。", code: "screen", group: FG[g].ja };
    }
  }
  for (const [p, q] of Object.entries(srv.fsrm.quotas)) if (!q.soft && under2(dir, p) && usage(srv, p) + (size || 0) > q.size) return { msg: "ディスクに十分な空き領域がありません。", code: "quota" };
  return null;
}
VIEWS.fq = { fmt: "list", props: ["Description", "Disabled", "MatchesTemplate", "Path", "PeakUsage", "Size", "SoftLimit", "Template", "Threshold", "Usage"] };
const fqView = (m, p, q) => ({ _t: "fq", Description: q.desc || "", Disabled: false, MatchesTemplate: false, Path: p, PeakUsage: usage(m, p), Size: q.size, SoftLimit: !!q.soft, Template: "", Threshold: "", Usage: usage(m, p) });
def("New-FsrmQuota", { params: ["Path", "Size", "Template", "Description"], sw: ["SoftLimit", "Disabled"], mod: "fsrm", admin: true, grp: "ファイル サーバー リソース マネージャー", syn: "New-FsrmQuota -Path D:\\Share\\Sales -Size 10GB [-SoftLimit]",
  run(m, a) {
    const C = "New-FsrmQuota"; const p = normWinPath(m, str(a.Path)); const k = fsKey(m, p);
    if (!k || m.fs[k].t !== "d") fail(C, `パス '${p}' が見つかりません。`, `ObjectNotFound: (MSFT_FSRMQuota:Root/Microsoft/Windows/FSRM/MSFT_FSRMQuota) [${C}], CimException`, `HRESULT 0x80070003,${C}`);
    const sz = sizeOf(a.Size); if (!sz) fail(C, "Size を 10GB や 500MB のように指定します（テンプレートを使うときは -Template）。");
    if (fsrmOf(m).quotas[k]) fail(C, `パス '${k}' には既にクォータがあります。変えるときは Set-FsrmQuota を使います。`, `ResourceExists: (MSFT_FSRMQuota:Root/Microsoft/Windows/FSRM/MSFT_FSRMQuota) [${C}], CimException`, `HRESULT 0x80045303,${C}`);
    m.fsrm.quotas[k] = { size: sz, soft: !!a.SoftLimit, desc: str(a.Description) }; return [fqView(m, k, m.fsrm.quotas[k])];
  } });
def("Get-FsrmQuota", { pos: ["Path"], params: ["Path"], mod: "fsrm", grp: "ファイル サーバー リソース マネージャー", run(m, a) { const Q = fsrmOf(m).quotas; return Object.keys(Q).filter((p) => !a.Path || nk(p) === nk(normWinPath(m, str(a.Path)))).map((p) => fqView(m, p, Q[p])); } });
VIEWS.fsc = { fmt: "list", props: ["Active", "Description", "IncludeGroup", "MatchesTemplate", "Path", "Template"] };
const fscView = (p, s) => ({ _t: "fsc", Active: s.active, Description: s.desc || "", IncludeGroup: "{" + s.groups.map((g) => FG[g].ja).join(", ") + "}", MatchesTemplate: !!s.tpl, Path: p, Template: s.tpl ? FS_TPL[s.tpl][1] : "" });
def("New-FsrmFileScreen", { params: ["Path", "Template", "IncludeGroup", "Description"], sw: ["Active"], mod: "fsrm", admin: true, grp: "ファイル サーバー リソース マネージャー", syn: 'New-FsrmFileScreen -Path D:\\Share\\Sales -Template "Block Audio and Video Files"',
  run(m, a) {
    const C = "New-FsrmFileScreen"; const p = normWinPath(m, str(a.Path)); const k = fsKey(m, p);
    if (!k || m.fs[k].t !== "d") fail(C, `パス '${p}' が見つかりません。`, `ObjectNotFound: (MSFT_FSRMFileScreen:Root/Microsoft/Windows/FSRM/MSFT_FSRMFileScreen) [${C}], CimException`, `HRESULT 0x80070003,${C}`);
    let groups = [], tpl = null;
    if (a.Template) { tpl = tplKey(str(a.Template)); if (!tpl) fail(C, `テンプレート '${str(a.Template)}' が見つかりません。（例: "Block Audio and Video Files"・"オーディオ ファイルとビデオ ファイルのブロック"、"Block Executable Files"）`, `ObjectNotFound: (MSFT_FSRMFileScreen:Root/Microsoft/Windows/FSRM/MSFT_FSRMFileScreen) [${C}], CimException`, `HRESULT 0x80045306,${C}`); groups = [tpl]; }
    for (const g of arr(a.IncludeGroup)) { const x = fgKey(g); if (!x) fail(C, `ファイル グループ '${g}' が見つかりません（Get-FsrmFileGroup で一覧を見ます）。`); if (!groups.includes(x)) groups.push(x); }
    if (!groups.length) fail(C, "-Template か -IncludeGroup を指定します。");
    if (fsrmOf(m).screens[k]) fail(C, `パス '${k}' には既にファイル スクリーンがあります。`, `ResourceExists: (MSFT_FSRMFileScreen:Root/Microsoft/Windows/FSRM/MSFT_FSRMFileScreen) [${C}], CimException`, `HRESULT 0x80045304,${C}`);
    m.fsrm.screens[k] = { groups, tpl, active: tpl ? true : !!a.Active, desc: str(a.Description) }; return [fscView(k, m.fsrm.screens[k])];
  } });
def("Get-FsrmFileScreen", { pos: ["Path"], params: ["Path"], mod: "fsrm", grp: "ファイル サーバー リソース マネージャー", run(m, a) { const F2 = fsrmOf(m).screens; return Object.keys(F2).filter((p) => !a.Path || nk(p) === nk(normWinPath(m, str(a.Path)))).map((p) => fscView(p, F2[p])); } });
VIEWS.fgr = { fmt: "table", props: ["Name", "IncludePattern"] };
def("Get-FsrmFileGroup", { pos: ["Name"], params: ["Name"], mod: "fsrm", grp: "ファイル サーバー リソース マネージャー", run: () => Object.values(FG).map((g) => ({ _t: "fgr", Name: g.ja, IncludePattern: "{" + g.pat.join(", ") + "}" })) });
// New-Item でファイルを作るときも、ファイル スクリーンとクォータを確かめる
const _newItemRun = PS["new-item"].run;
PS["new-item"].run = function (m, a, ctx, input) {
  let p = str(a.Path); if (a.Name) p = p.replace(/\\?$/, "\\") + str(a.Name);
  if (nk(a.ItemType || "file") !== "directory") {
    const name = p.slice(p.lastIndexOf("\\") + 1); let srv = m, dir = null;
    if (p.startsWith("\\\\")) { const r = shareAccess(m, p.slice(0, p.lastIndexOf("\\")), true, m.kind === "client" ? null : termToken(m)); if (r.ok && r.srv && r.path) { srv = r.srv; dir = r.path; } } else dir = parentPath(normWinPath(m, p));
    if (dir) { const c = fsrmCheck(srv, dir, name, termUser(m), 0); if (c) fail("New-Item", c.code === "quota" ? "ディスクに十分な空き領域がありません。" : `パス '${p}' へのアクセスが拒否されました。`, `PermissionDenied: (${p}:String) [New-Item], UnauthorizedAccessException`, "NewItemUnauthorizedAccessError,Microsoft.PowerShell.Commands.NewItemCommand"); }
  }
  return _newItemRun.call(this, m, a, ctx, input);
};

// ===== シャドウ コピー（共有フォルダーの以前のバージョン） =====
const vssOf = (m) => (m.vss = m.vss || {});
function vssSnap(m, vol, why) {
  const v = vssOf(m)[vol] || (m.vss[vol] = { on: vol, max: "10%", sched: false, copies: [] });
  const files = {}; for (const [k, e] of Object.entries(m.fs)) if (nk(k).startsWith(nk(vol) + "\\") && k.length > 3) files[k] = clone2(e);
  const n = (S.vssN = (S.vssN || 0) + 1); const c = { id: "{" + guidStr() + "}", n, t: S.clock, why, files };
  v.copies.push(c); if (v.copies.length > 64) v.copies.shift();
  svcSet(m, "VSS", "Running", "Manual"); return c;
}
function vssEnable(m, vol) { const v = vssOf(m)[vol] || (m.vss[vol] = { on: vol, max: "10%", sched: false, copies: [] }); v.sched = true; if (!v.copies.length) vssSnap(m, vol, "有効にしたとき"); return v; }
// 共有のパス（\\FS01\Sales\…）について、シャドウ コピーの一覧を返す
function prevVersions(m, unc) { const r = shareAccess(m, unc, false); if (!r.ok || !r.srv || !r.path) return { ok: false, msg: r.msg || "このフォルダーでは以前のバージョンを使えません。" }; const vol = r.path.slice(0, 2).toUpperCase(); const v = (r.srv.vss || {})[vol]; return { ok: true, srv: r.srv, path: r.path, copies: v ? v.copies.slice().reverse() : [] }; }
function vssRestore(m, unc, copyN, file) {
  const pv = prevVersions(m, unc); if (!pv.ok) bad(pv.msg);
  const c = pv.copies.find((x) => x.n === +copyN); if (!c) bad("そのシャドウ コピーが見つかりません");
  const w = shareAccess(m, unc, true); if (!w.ok) bad("このフォルダーに書き込む権限がありません");
  const src = Object.keys(c.files).find((k) => nk(k) === nk(pv.path + "\\" + file)); if (!src) bad("そのファイルは、このシャドウ コピーにありません");
  pv.srv.fs[src] = { ...clone2(c.files[src]), mt: S.clock }; S.track.restored = { ...(S.track.restored || {}), [nk(file)]: { t: S.clock, by: m.sess && m.sess.user } }; return src;
}
const VSS_HEAD = "vssadmin 1.1 - ボリューム シャドウ コピー サービス管理コマンド ライン ツール\n(C) Copyright 2001-2013 Microsoft Corp.\n\n";
def("vssadmin", { raw: true, mod: "srv", grp: "シャドウ コピー", syn: "vssadmin list shadows | vssadmin create shadow /for=D: | vssadmin add shadowstorage /for=D: /on=D: /maxsize=10% | vssadmin list shadowstorage",
  run(m, args, ctx) {
    const w = args.map((x) => nk(x)); const opt = (k) => { const x = args.find((y) => nk(y).startsWith("/" + k + "=")); return x ? x.slice(k.length + 2).toUpperCase() : null; };
    if (!termIsAdmin(m)) nfail(VSS_HEAD + "エラー: このコマンドを実行するには管理者の権限が必要です。");
    const vol = (opt("for") || "").replace(/\\$/, "");
    if (w[0] === "list" && w[1] === "shadows") { const L = Object.entries(m.vss || {}).filter(([k]) => !vol || k === vol).flatMap(([k, v]) => v.copies.map((c) => ({ k, c }))); if (!L.length) return VSS_HEAD + "クエリに対する項目が見つかりません。\n"; ctx.mark("vss:list"); return VSS_HEAD + L.map(({ k, c }) => `シャドウ コピー セット ID: {${hex(8)}-${hex(4)}-${hex(4)}-${hex(4)}-${hex(12)}} の内容\n   1 個のシャドウ コピーが作成時刻 ${winDate(c.t)} に含まれていました\n      シャドウ コピー ID: ${c.id}\n         元のボリューム: (${k})\\\\?\\Volume{4c1d${hex(4)}-0000-0000-0000-100000000000}\\\n         シャドウ コピー ボリューム: \\\\?\\GLOBALROOT\\Device\\HarddiskVolumeShadowCopy${c.n}\n         元のコンピューター: ${fqdnOf(m)}\n         サービス コンピューター: ${fqdnOf(m)}\n         プロバイダー: 'Microsoft Software Shadow Copy provider 1.0'\n         種類: ClientAccessible\n         属性: 永続, クライアント アクセス可能, 自動解放なし, ライターなし, 差分\n`).join("\n"); }
    if (w[0] === "list" && w[1] === "shadowstorage") { const L = Object.entries(m.vss || {}); if (!L.length) return VSS_HEAD + "クエリに対する項目が見つかりません。\n"; return VSS_HEAD + L.map(([k, v]) => `シャドウ コピーの記憶域の関連付け\n   ボリューム: (${k})\n   シャドウ コピーの記憶域ボリューム: (${v.on})\n   使用済みのシャドウ コピーの記憶域: ${(v.copies.length * 0.12).toFixed(2)} GB\n   割り当て済みのシャドウ コピーの記憶域: ${(v.copies.length * 0.25).toFixed(2)} GB\n   最大シャドウ コピー記憶域: ${v.max}\n`).join("\n"); }
    if (w[0] === "add" && w[1] === "shadowstorage") { if (!vol || !m.fs[vol + "\\"]) nfail(VSS_HEAD + "エラー: /for= にボリューム（例: /for=D:）を指定します。"); const v = vssOf(m)[vol] || (m.vss[vol] = { on: vol, max: "10%", sched: false, copies: [] }); v.on = (opt("on") || vol).replace(/\\$/, ""); v.max = opt("maxsize") || "UNBOUNDED"; return VSS_HEAD + "ボリューム シャドウ コピーの記憶域の関連付けが正常に作成されました\n"; }
    if (w[0] === "create" && w[1] === "shadow") { if (!vol || !m.fs[vol + "\\"]) nfail(VSS_HEAD + "エラー: /for= にボリューム（例: /for=D:）を指定します。"); const c = vssSnap(m, vol, "手動"); return VSS_HEAD + `シャドウ コピーが正常に作成されました: '\\\\?\\Volume{4c1d${hex(4)}-0000-0000-0000-100000000000}\\'\n    シャドウ コピー ID: ${c.id}\n    シャドウ コピー ボリューム名: \\\\?\\GLOBALROOT\\Device\\HarddiskVolumeShadowCopy${c.n}\n`; }
    return VSS_HEAD + "---- サポートされているコマンド ----\n\nadd shadowstorage  - 新しいボリューム シャドウ コピーの記憶域の関連付けを追加します\ncreate shadow      - 新しいボリューム シャドウ コピーを作成します\nlist shadows       - 既存のボリューム シャドウ コピーを一覧表示します\nlist shadowstorage - ボリューム シャドウ コピーの記憶域の関連付けをすべて一覧表示します\n";
  } });

// ===== 印刷サーバー =====
const PRN_PKG = ["Example MFP PCL6"]; // サーバーに置いてあるメーカーのドライバー（架空のメーカー）
const prnOf = (m) => (m.prn = m.prn || { drivers: ["Microsoft Print To PDF", "Microsoft IPP Class Driver", ...(m.kind === "client" ? PRN_PKG : [])], ports: {}, printers: {} });
VIEWS.prn = { fmt: "table", props: ["Name", "ComputerName", "Type", "DriverName", "PortName", "Shared", "Published"] };
VIEWS.prd = { fmt: "table", props: ["Name", "PrinterEnvironment", "MajorVersion", "Manufacturer"] };
def("Add-PrinterDriver", { pos: ["Name"], params: ["Name", "ComputerName", "InfPath"], admin: true, grp: "印刷", syn: 'Add-PrinterDriver -Name "Example MFP PCL6"', run(m, a) { const n = str(a.Name); const P = prnOf(m); const ok = [...PRN_PKG, "Microsoft IPP Class Driver"].find((x) => nk(x) === nk(n)); if (!ok) fail("Add-PrinterDriver", `指定されたドライバー '${n}' がドライバー ストアにありません。先にメーカーのドライバー パッケージを入れます（演習のサーバーには "Example MFP PCL6" が置いてあります）。`, "ObjectNotFound: (MSFT_PrinterDriver:ROOT/StandardCimv2/MSFT_PrinterDriver) [Add-PrinterDriver], CimException", "HRESULT 0x80070705,Add-PrinterDriver"); if (!P.drivers.includes(ok)) P.drivers.push(ok); return ""; } });
def("Get-PrinterDriver", { params: ["Name", "ComputerName"], grp: "印刷", run: (m) => prnOf(m).drivers.map((d) => ({ _t: "prd", Name: d, PrinterEnvironment: "Windows x64", MajorVersion: d.startsWith("Microsoft") ? 4 : 3, Manufacturer: d.startsWith("Microsoft") ? "Microsoft" : "Example" })) });
def("Add-PrinterPort", { pos: ["Name"], params: ["Name", "PrinterHostAddress", "PortNumber", "ComputerName"], admin: true, grp: "印刷", syn: 'Add-PrinterPort -Name "IP_10.30.20.50" -PrinterHostAddress "10.30.20.50"', run(m, a) { const n = str(a.Name), h = str(a.PrinterHostAddress); if (!h) fail("Add-PrinterPort", "PrinterHostAddress（プリンターの IP アドレス）を指定します。"); const P = prnOf(m); if (P.ports[nk(n)]) fail("Add-PrinterPort", "指定されたポートは既に存在します。", "ResourceExists: (MSFT_PrinterPort:ROOT/StandardCimv2/MSFT_PrinterPort) [Add-PrinterPort], CimException", "HRESULT 0x80070b7,Add-PrinterPort"); P.ports[nk(n)] = { name: n, host: h, port: +(a.PortNumber || 9100) }; return ""; } });
def("Add-Printer", { pos: ["Name"], params: ["Name", "DriverName", "PortName", "ShareName", "Location", "Comment", "ComputerName", "ConnectionName"], sw: ["Shared", "Published"], grp: "印刷", syn: 'Add-Printer -Name "Sales-MFP01" -DriverName "Example MFP PCL6" -PortName "IP_10.30.20.50" -Shared -ShareName "Sales-MFP01"',
  run(m, a, ctx) {
    const C = "Add-Printer"; const P = prnOf(m);
    if (a.ConnectionName) { const r = printTest(m, str(a.ConnectionName), false); if (!r.ok) fail(C, r.msg); return ""; }
    if (!termIsAdmin(m)) fail(C, "アクセスが拒否されました。");
    const n = str(a.Name); if (!n) fail(C, "Name を指定します。");
    const drv = P.drivers.find((x) => nk(x) === nk(str(a.DriverName))); if (!drv) fail(C, `指定されたプリンター ドライバー '${str(a.DriverName)}' が見つかりません。先に Add-PrinterDriver で入れます。`, "ObjectNotFound: (MSFT_Printer:ROOT/StandardCimv2/MSFT_Printer) [Add-Printer], CimException", "HRESULT 0x80070705,Add-Printer");
    const port = P.ports[nk(str(a.PortName))]; if (!port) fail(C, `指定されたポート '${str(a.PortName)}' が見つかりません。先に Add-PrinterPort で作ります。`, "ObjectNotFound: (MSFT_Printer:ROOT/StandardCimv2/MSFT_Printer) [Add-Printer], CimException", "HRESULT 0x80070704,Add-Printer");
    if (P.printers[nk(n)]) fail(C, "プリンターは既に存在します。", "ResourceExists: (MSFT_Printer:ROOT/StandardCimv2/MSFT_Printer) [Add-Printer], CimException", "HRESULT 0x80070709,Add-Printer");
    P.printers[nk(n)] = { name: n, driver: drv, port: port.name, shared: !!a.Shared, share: a.Shared ? str(a.ShareName) || n : "", loc: str(a.Location), pub: !!a.Published };
    if (a.Shared && !m.feat["Print-Server"]) ctx.warn("共有はできましたが、多くの PC に配るプリンターは「印刷サーバー」の役割（Print-Server）を入れて、印刷の管理で管理するのが一般的です。");
    return "";
  } });
def("Get-Printer", { pos: ["Name"], params: ["Name", "ComputerName"], grp: "印刷", run(m, a) {
  const srv = a.ComputerName ? machByName(a.ComputerName) : m; if (!srv) fail("Get-Printer", `コンピューター ${str(a.ComputerName)} が見つかりません。`);
  const L = [{ _t: "prn", Name: "Microsoft Print to PDF", ComputerName: "", Type: "Local", DriverName: "Microsoft Print To PDF", PortName: "PORTPROMPT:", Shared: false, Published: false }];
  for (const p of Object.values(prnOf(srv).printers)) L.push({ _t: "prn", Name: p.name, ComputerName: srv === m ? "" : srv.name, Type: "Local", DriverName: p.driver, PortName: p.port, Shared: p.shared, Published: p.pub, ShareName: p.share });
  if (srv === m && m.sess && m.sess.printers) for (const x of Object.values(m.sess.printers)) { const u = uncParse(x.path); L.push({ _t: "prn", Name: x.path, ComputerName: u ? u.host : "", Type: "Connection", DriverName: PRN_PKG[0], PortName: "", Shared: false, Published: false }); }
  return L.filter((x) => !a.Name || new RegExp("^" + str(a.Name).replace(/\\/g, "\\\\").replace(/\*/g, ".*") + "$", "i").test(x.Name));
} });
// PC からプリンターに印刷する（\\FS01\Sales-MFP01）
function printTest(m, path, doPrint = true) {
  const u = uncParse(path); if (!u || !u.share) return { ok: false, msg: "プリンターのパスは \\\\FS01\\Sales-MFP01 のように指定します。" };
  const r = resolveName(m, u.host); const c = r.ok && r.ip ? tcp(m, r.ip, 445) : { ok: false };
  if (!c.ok) return { ok: false, msg: `プリンターに接続できません。\n\nWindows はプリンターに接続できません。（\\\\${u.host} に接続できません）` };
  const p = Object.values(prnOf(c.d).printers).find((x) => x.shared && nk(x.share) === nk(u.share));
  if (!p) return { ok: false, msg: "プリンターに接続できません。\n\nWindows はプリンターに接続できません。プリンター名が正しくないか、指定したプリンターがサーバーに接続されていません。" };
  if (!prnOf(m).drivers.includes(p.driver)) return { ok: false, msg: "プリンターに接続できません。\n\nこのプリンターのドライバーをインストールするには、管理者の権限が必要です。（PrintNightmare の対策以降、一般のユーザーはプリンター ドライバーを入れられません）" };
  if (!doPrint) return { ok: true, p, srv: c.d };
  const port = prnOf(c.d).ports[nk(p.port)]; const reach = port && ping(c.d, port.host).ok;
  if (!reach) return { ok: false, msg: `印刷できませんでした。印刷サーバー ${c.d.name} から、プリンター（${port ? port.host : "?"}）に届きません。` };
  if (m.sess) S.track.print = { ...(S.track.print || {}), [`${nk(m.sess.user)}|${nk(p.share)}`]: S.clock };
  return { ok: true, p, srv: c.d, msg: `テスト ページを ${p.name}（${c.d.name}）に送りました。` };
}

// ===== WSUS（Windows Server Update Services） =====
// 更新プログラムの一覧（KB 番号は演習用の架空の値。定義更新の KB2267602 だけは実在の番号）
const WU_CAT = [
  { kb: "KB5099001", title: "2026-12 x64 ベース システム用 Windows 11 Version 25H2 の累積更新プログラム", prod: "Windows 11", cls: "セキュリティ更新プログラム", os: "client" },
  { kb: "KB5099011", title: "2026-12 Windows 11 Version 25H2 用 .NET Framework 3.5 および 4.8.1 の累積更新プログラム", prod: "Windows 11", cls: "セキュリティ更新プログラム", os: "client" },
  { kb: "KB5099002", title: "2026-12 x64 ベース システム用 Microsoft server operating system version 24H2 の累積更新プログラム", prod: "Microsoft Server Operating System-24H2", cls: "セキュリティ更新プログラム", os: "server" },
  { kb: "KB5099021", title: "Windows 11 Version 25H2 用 Microsoft Edge の更新プログラム（重要）", prod: "Windows 11", cls: "重要な更新", os: "client" },
  { kb: "KB2267602", title: "Microsoft Defender Antivirus のセキュリティ インテリジェンス更新プログラム - KB2267602", prod: "Microsoft Defender Antivirus", cls: "定義更新", os: "both" },
  { kb: "KB5099031", title: "Example 社 ネットワーク アダプター ドライバー更新（演習用）", prod: "Windows 11", cls: "ドライバー", os: "client" },
];
const WU_PRODS = ["Windows 11", "Microsoft Server Operating System-24H2", "Microsoft Defender Antivirus", "Office 2016"];
const WU_CLS = ["重要な更新", "セキュリティ更新プログラム", "定義更新", "更新プログラム", "ドライバー", "機能更新プログラム"];
const WU_ALL = ["すべてのコンピューター", "All Computers"];
function wsusNeed(m, u) { return u.os === "both" || (u.os === "client") === (m.kind === "client"); }
function wsusUrlOk(m, url) {
  const x = String(url || "").match(/^https?:\/\/([^:/]+):(\d+)/i); if (!x) return { ok: false, why: "url" };
  const r = resolveName(m, x[1]); if (!r.ok || !r.ip) return { ok: false, why: "dns" };
  const c = tcp(m, r.ip, +x[2]); if (!c.ok) return { ok: false, why: "net" };
  if (!S.wsus || c.d.id !== S.wsus.host) return { ok: false, why: "net" };
  return { ok: true };
}
function wuReport(m) {
  const u = m.gp.comp && m.gp.comp.set.wuServer; if (!u) return false;
  const r = wsusUrlOk(m, u);
  if (!r.ok) { logEv(m, "System", 20, "エラー", "Microsoft-Windows-WindowsUpdateClient", `更新サーバー ${u} に接続できませんでした（${r.why === "url" ? "URL の形式が正しくありません" : r.why === "dns" ? "名前を解決できません" : "接続できません"}）。`); return false; }
  const c = S.wsus.clients[m.id] || (S.wsus.clients[m.id] = { inst: {} }); Object.assign(c, { t: S.clock, name: fqdnOf(m).toLowerCase(), ip: m.nic.ip, role: m.kind === "client" ? "Workstation" : "Server", os: m.os });
  return true;
}
const wuState = (m, kb) => { const c = S.wsus && S.wsus.clients[m.id]; const i = c && c.inst[kb]; return !i ? "needed" : m.boot > i.boot ? "installed" : "reboot"; };
// PC の「設定 > Windows Update」で更新を確かめてインストールする
function wuCheck(m, install) {
  const set = (m.gp.comp && m.gp.comp.set) || {};
  if (!set.wuServer) return { ok: false, msg: "問題が発生しました。後でもう一度やり直してください。\n\n0x8024402c\n（この演習のラボはインターネットにつながっていません。社内の WSUS を使う設定がまだ届いていないため、Microsoft Update に直接つなごうとして失敗しています）" };
  if (!wuReport(m)) return { ok: false, msg: `問題が発生しました。後でもう一度やり直してください。\n\n0x80072ee2\n（ポリシーで指定された更新サーバー ${set.wuServer} に接続できません）` };
  const L = (S.wsus.updates || []).filter((u) => wsusNeed(m, u) && WU_ALL.some((g) => u.appr && u.appr[g]));
  const need = L.filter((u) => wuState(m, u.kb) === "needed");
  if (install) for (const u of need) S.wsus.clients[m.id].inst[u.kb] = { boot: m.boot, t: S.clock };
  return { ok: true, list: L.map((u) => ({ ...u, st: wuState(m, u.kb) })), installed: install ? need.length : 0 };
}
function wsusSync() {
  const w = S.wsus; if (!w || !w.post) bad("WSUS のインストール後のタスクがまだです（wsusutil postinstall）");
  w.sync = { t: S.clock, ok: true }; const old = Object.fromEntries((w.updates || []).map((u) => [u.kb, u]));
  w.updates = WU_CAT.filter((u) => w.prods.includes(u.prod) && w.cls.includes(u.cls)).map((u) => ({ ...u, appr: (old[u.kb] || {}).appr || {} }));
  return w.updates.length;
}
def("wsusutil", { raw: true, admin: true, grp: "WSUS", syn: '& "C:\\Program Files\\Update Services\\Tools\\wsusutil.exe" postinstall CONTENT_DIR=D:\\WSUS',
  run(m, args) {
    if (!m.feat.UpdateServices) nfail("用語 'wsusutil.exe' は、コマンドレット、関数、スクリプト ファイル、または操作可能なプログラムの名前として認識されません。（WSUS の役割を入れると C:\\Program Files\\Update Services\\Tools にあります）");
    if (nk(args[0]) !== "postinstall") return "使用法: wsusutil.exe postinstall CONTENT_DIR=<更新プログラムを置くフォルダー>\n";
    const cd = (args.find((x) => /^content_dir=/i.test(x)) || "").split("=")[1];
    if (!cd) nfail("インストール後のタスクを開始しています\nエラー: CONTENT_DIR を指定してください（例: CONTENT_DIR=D:\\WSUS）。");
    const p = normWinPath(m, cd); if (!m.fs[p.slice(0, 3)]) nfail(`インストール後のタスクを開始しています\nエラー: ドライブ ${p.slice(0, 2)} が見つかりません。`);
    if (/^C:/i.test(p)) nfail("インストール後のタスクを開始しています\n（演習の注意）更新プログラムは大きくなるので、C: ではなくデータ用のドライブ（D:）に置きます。");
    m.fs[p] = m.fs[p] || { t: "d" }; m.fs[p + "\\WsusContent"] = { t: "d" };
    S.wsus = S.wsus && S.wsus.host === m.id ? { ...S.wsus, content: p, post: true } : { host: m.id, content: p, post: true, t: S.clock, upstream: "Microsoft Update", prods: [], cls: ["重要な更新", "セキュリティ更新プログラム", "定義更新"], updates: [], clients: {}, sync: null };
    svcSet(m, "WsusService", "Running", "Automatic");
    return `ログ ファイルは C:\\Users\\Administrator\\AppData\\Local\\Temp\\WSUS_PostInstall_${jst(S.clock).y}${pad2(jst(S.clock).mo)}${pad2(jst(S.clock).d)}.log にあります\nインストール後のタスクを開始しています\nインストール後のタスクが正常に完了しました\n`;
  } });
const wsusHost = (m, cmd) => { if (!S.wsus || !S.wsus.post) fail(cmd, "WSUS サーバーに接続できません。WSUS のインストール後のタスク（wsusutil postinstall）が完了しているか確認してください。", `ObjectNotFound: (:) [${cmd}], WebException`, `ServerNotAvailable,Microsoft.UpdateServices.Commands.${cmd.replace("-", "")}Command`); return S.wsus; };
VIEWS.wsrv = { fmt: "list" };
def("Get-WsusServer", { params: ["Name", "PortNumber"], mod: "wsus", grp: "WSUS", run(m) { const w = wsusHost(m, "Get-WsusServer"); return [{ _t: "wsrv", Name: M(w.host).name, PortNumber: 8530, UseSecureConnection: false, ServerProtocolVersion: "1.20", ContentDirectory: w.content, UpstreamServer: w.upstream, LastSynchronization: w.sync ? winDate(w.sync.t) : "（まだ同期していません）" }]; } });
def("Set-WsusServerSynchronization", { sw: ["SyncFromMU"], params: ["UpstreamServerName", "PortNumber"], mod: "wsus", grp: "WSUS", run(m, a) { const w = wsusHost(m, "Set-WsusServerSynchronization"); if (a.SyncFromMU) w.upstream = "Microsoft Update"; return ""; } });
VIEWS.wup = { fmt: "table", props: ["Title", "Classification", "InstalledOrNotApplicablePercentage", "Approved"] };
const WCLS_P = { critical: ["重要な更新"], security: ["セキュリティ更新プログラム"], wsus: [], all: WU_CLS };
const wupView = (u) => { const cl = Object.values(S.wsus.clients); const need = cl.filter((c) => wsusNeed({ kind: c.role === "Workstation" ? "client" : "server" }, u)); const done = need.filter((c) => c.inst[u.kb]).length; return { _t: "wup", Title: `${u.title} (${u.kb})`, Classification: u.cls, InstalledOrNotApplicablePercentage: need.length ? Math.round((done / need.length) * 100) : 100, Approved: WU_ALL.some((g) => u.appr[g]), UpdateId: u.kb, _kb: u.kb, _str: u.kb }; };
def("Get-WsusUpdate", { params: ["Classification", "Approval", "Status", "UpdateId"], mod: "wsus", grp: "WSUS", syn: "Get-WsusUpdate -Classification Security -Approval Unapproved -Status FailedOrNeeded",
  run(m, a) {
    const w = wsusHost(m, "Get-WsusUpdate"); let L = w.updates || [];
    if (a.Classification) { const k = nk(a.Classification); if (!WCLS_P[k]) fail("Get-WsusUpdate", "Classification には All・Critical・Security・WSUS を指定します。"); L = L.filter((u) => WCLS_P[k].includes(u.cls)); }
    if (a.Approval) { const k = nk(a.Approval); L = L.filter((u) => { const ap = WU_ALL.some((g) => u.appr[g]); return k === "approved" ? ap : k === "unapproved" ? !ap : true; }); }
    if (a.UpdateId) L = L.filter((u) => nk(u.kb) === nk(a.UpdateId));
    if (a.Status && ["needed", "failedorneeded"].includes(nk(a.Status))) L = L.filter((u) => Object.entries(w.clients).some(([id, c]) => wsusNeed(M(id), u) && !c.inst[u.kb]));
    return L.map(wupView);
  } });
def("Approve-WsusUpdate", { params: ["Action", "TargetGroupName", "Update"], consumes: true, mod: "wsus", grp: "WSUS", syn: 'Get-WsusUpdate ... | Approve-WsusUpdate -Action Install -TargetGroupName "すべてのコンピューター"',
  run(m, a, ctx, input) {
    const C = "Approve-WsusUpdate"; const w = wsusHost(m, C); const g = str(a.TargetGroupName);
    if (nk(a.Action) !== "install") fail(C, "Action には Install を指定します（演習では Install だけ）。");
    if (!WU_ALL.some((x) => nk(x) === nk(g))) fail(C, `コンピューター グループ '${g}' が見つかりません。（既定のグループは "すべてのコンピューター" / "All Computers"）`, `ObjectNotFound: (${g}:String) [${C}], ArgumentException`, `TargetGroupNotFound,Microsoft.UpdateServices.Commands.ApproveWsusUpdateCommand`);
    const L = (input || []).map((x) => (x && x._kb) || (x && x.UpdateId) || x).filter(Boolean);
    if (!L.length) fail(C, "承認する更新プログラムをパイプラインで渡します（Get-WsusUpdate … | Approve-WsusUpdate …）。");
    for (const kb of L) { const u = w.updates.find((x) => nk(x.kb) === nk(kb)); if (u) u.appr["すべてのコンピューター"] = S.clock; }
    ctx.mark("wsus:approve"); return "";
  } });
VIEWS.wcmp = { fmt: "table", props: ["FullDomainName", "IPAddress", "LastReportedStatusTime", "OSDescription"] };
def("Get-WsusComputer", { params: ["NameIncludes"], mod: "wsus", grp: "WSUS", run(m, a) { const w = wsusHost(m, "Get-WsusComputer"); const L = Object.values(w.clients).filter((c) => !a.NameIncludes || c.name.includes(nk(a.NameIncludes))); if (!L.length) return "クエリに一致するコンピューターがありません。\n"; S.track.ran[`${m.id}:wsus:computers`] = S.clock; return L.map((c) => ({ _t: "wcmp", FullDomainName: c.name, IPAddress: c.ip, LastReportedStatusTime: winDate(c.t), OSDescription: c.os })); } });

// ===== Active Directory 証明書サービス（エンタープライズ CA と証明書テンプレート） =====
const PKI_TPL0 = () => ({
  Machine: { disp: "コンピューター", eku: ["クライアント認証", "サーバー認証"], subj: "computer", days: 365, v: 1, perms: [{ who: "domain computers", e: true, a: false }, { who: "domain admins", e: true }, { who: "enterprise admins", e: true }] },
  WebServer: { disp: "Web サーバー", eku: ["サーバー認証"], subj: "request", days: 730, v: 1, perms: [{ who: "domain admins", e: true }, { who: "enterprise admins", e: true }] },
  User: { disp: "ユーザー", eku: ["暗号化ファイル システム", "電子メールの保護", "クライアント認証"], subj: "user", days: 365, v: 1, perms: [{ who: "domain users", e: true }, { who: "domain admins", e: true }] },
  DomainController: { disp: "ドメイン コントローラー", eku: ["クライアント認証", "サーバー認証"], subj: "computer", days: 365, v: 2, perms: [{ who: "domain controllers", e: true, a: true }, { who: "enterprise domain controllers", e: true, a: true }] },
  Workstation: { disp: "ワークステーション認証", eku: ["クライアント認証"], subj: "computer", days: 365, v: 2, perms: [{ who: "domain computers", e: true, a: false }, { who: "domain admins", e: true }] },
  SubCA: { disp: "下位証明機関", eku: ["（すべて）"], subj: "request", days: 1825, v: 1, perms: [{ who: "domain admins", e: true }, { who: "enterprise admins", e: true }] },
});
const PKI_PUB0 = ["Machine", "WebServer", "User", "DomainController", "SubCA"];
const caDn = () => `CN=${S.pki.ca.name}, DC=corp, DC=example, DC=com`;
const caUp = () => !!(S.pki && M(S.pki.ca.host).power && svcUp(M(S.pki.ca.host), "CertSvc"));
const caReach = (m) => caUp() && tcp(m, M(S.pki.ca.host).nic.ip, 135).ok;
const tplByName = (n) => S.pki && Object.keys(S.pki.tpls).find((k) => nk(k) === nk(n) || nk(S.pki.tpls[k].disp) === nk(n));
const tplCan = (t, tok, auto) => t.perms.some((p) => tok.has(nk(p.who)) && (auto ? p.a : p.e));
const trustsCa = (m) => !!(S.pki && (m.id === S.pki.ca.host || (m.dom && m.gp.comp && m.gp.comp.t >= S.pki.ca.t)));
const machTok = (m) => new Set(m.ctok || (compObj(m) ? [...tokenOf(compObj(m))] : []));
function mkCert(m, tn, o = {}) {
  const t = S.pki.tpls[tn]; const fq = fqdnOf(m).toLowerCase();
  const c = { thumb: hex(40).toUpperCase(), subj: o.subj || `CN=${fq}`, dns: o.dns || [fq], issuer: caDn(), tpl: tn, tplDisp: t.disp, eku: t.eku.slice(), nb: S.clock, na: S.clock + t.days * 86400e3, serial: hex(32) };
  (m.certs = m.certs || []).push(c); S.pki.issued.push({ serial: c.serial, tpl: tn, subj: c.subj, to: m.name, t: S.clock });
  return c;
}
function autoEnroll(m, why) {
  if (!S.pki || !m.dom) return 0;
  if (!caReach(m)) { logEv(m, "Application", 13, "エラー", "Microsoft-Windows-CertificateServicesClient-AutoEnrollment", `ローカル システムの証明書の登録で、証明機関 ${S.pki.ca.name} に接続できませんでした。`); return 0; }
  const tok = machTok(m); let n = 0;
  for (const tn of S.pki.pub) { const t = S.pki.tpls[tn]; if (!t || t.subj !== "computer" || !tplCan(t, tok, true)) continue; if ((m.certs || []).some((c) => c.tpl === tn && c.na > S.clock)) continue; const c = mkCert(m, tn); n++; logEv(m, "Application", 19, "情報", "Microsoft-Windows-CertificateServicesClient-AutoEnrollment", `ローカル システムの証明書の登録で、証明機関 ${S.pki.ca.name} から ${t.disp} の証明書を正常に受け取りました（要求 ID ${S.pki.issued.length}・拇印 ${c.thumb}）。`); }
  return n;
}
// テンプレートを複製する（証明書テンプレート コンソールの「テンプレートの複製」）
function tplDuplicate(base, name, disp, grant) {
  if (!S.pki) bad("証明機関がまだありません");
  const b = S.pki.tpls[base]; if (!b) bad("複製元のテンプレートが見つかりません");
  if (!/^[A-Za-z0-9-]+$/.test(name)) bad("テンプレート名は英数字とハイフンで入力します（例: CORP-PC-Auth）");
  if (S.pki.tpls[name] || Object.values(S.pki.tpls).some((t) => nk(t.disp) === nk(disp))) bad("同じ名前のテンプレートが既にあります");
  const t = clone2(b); t.disp = disp; t.v = 4; t.base = base; t.perms = [{ who: "domain admins", e: true }, { who: "enterprise admins", e: true }];
  for (const g of grant) { const k = pKey(g.who); const p = t.perms.find((x) => x.who === k); if (p) Object.assign(p, { e: p.e || g.e, a: p.a || g.a }); else t.perms.push({ who: k, e: !!g.e, a: !!g.a }); }
  S.pki.tpls[name] = t; return t;
}
VIEWS.adcsr = { fmt: "table", props: ["ErrorId", "ErrorString"] };
def("Install-AdcsCertificationAuthority", { params: ["CAType", "CACommonName", "KeyLength", "HashAlgorithmName", "ValidityPeriod", "ValidityPeriodUnits", "CryptoProviderName"], sw: ["Force"], mod: "adcs", admin: true, grp: "証明書サービス", syn: 'Install-AdcsCertificationAuthority -CAType EnterpriseRootCA -CACommonName "CORP-CA" -KeyLength 2048 -HashAlgorithmName SHA256 -ValidityPeriod Years -ValidityPeriodUnits 10',
  run(m, a, ctx) {
    const C = "Install-AdcsCertificationAuthority";
    if (S.pki) fail(C, "証明機関は既にインストールされています。", `InvalidOperation: (:) [${C}], CertificationAuthoritySetupException`, `Install-AdcsCertificationAuthority,Microsoft.CertificateServices.Deployment.Commands.CA.InstallADCSCertificationAuthority`);
    const ty = nk(a.CAType || "");
    if (!["enterpriserootca", "standalonerootca", "enterprisesubordinateca"].includes(ty)) fail(C, "CAType を指定します（この演習では EnterpriseRootCA）。");
    if (ty !== "enterpriserootca") fail(C, "（演習の注意）この演習では、1 階層の EnterpriseRootCA を作ります。本番では、オフラインのルート CA と発行用の下位 CA の 2 階層がおすすめです。");
    if (!m.dom) fail(C, "エンタープライズ CA は、ドメインに参加したサーバーにだけインストールできます。");
    const name = str(a.CACommonName) || `${LAB.nb}-${m.name}-CA`;
    if (!a.Force && !ctx.confirm(m.name, "Install-AdcsCertificationAuthority")) return "";
    const years = nk(a.ValidityPeriod || "years") === "years" ? +(a.ValidityPeriodUnits || 5) : 5;
    S.pki = { ca: { name, host: m.id, t: S.clock, key: +(a.KeyLength || 2048), hash: str(a.HashAlgorithmName) || "SHA256", years }, tpls: PKI_TPL0(), pub: PKI_PUB0.slice(), issued: [] };
    svcSet(m, "CertSvc", "Running", "Automatic");
    const cp = groupByName("Cert Publishers"), co = compObj(m); if (cp && co && !cp.members.includes(co.guid)) cp.members.push(co.guid);
    logEv(m, "Application", 100, "情報", "Microsoft-Windows-CertificationAuthority", `Active Directory 証明書サービスが ${name} について開始されました。`);
    return [{ _t: "adcsr", ErrorId: 0, ErrorString: "" }];
  } });
const caLocal = (m, cmd) => { if (!S.pki || S.pki.ca.host !== m.id) fail(cmd, "このサーバーには証明機関がありません（Install-AdcsCertificationAuthority を実行したサーバーで使います）。", `ObjectNotFound: (:) [${cmd}], ArgumentException`, `${cmd},Microsoft.CertificateServices.Administration.Commands.CA.${cmd.replace("-", "")}Command`); return S.pki; };
VIEWS.catpl = { fmt: "table", props: ["Name", "Oid"] };
def("Get-CATemplate", { mod: "adcs", grp: "証明書サービス", run(m) { const P = caLocal(m, "Get-CATemplate"); return P.pub.map((n) => ({ _t: "catpl", Name: n, Oid: "1.3.6.1.4.1.311.21.8." + (1000000 + n.length * 7919) % 9999999, DisplayName: P.tpls[n] ? P.tpls[n].disp : n })); } });
def("Add-CATemplate", { pos: ["Name"], params: ["Name"], sw: ["Force"], mod: "adcs", admin: true, grp: "証明書サービス", syn: 'Add-CATemplate -Name "CORP-PC-Auth" -Force',
  run(m, a, ctx) {
    const C = "Add-CATemplate"; const P = caLocal(m, C); const k = tplByName(str(a.Name));
    if (!k) fail(C, `テンプレート '${str(a.Name)}' が見つかりません。（テンプレートの複製は「証明書テンプレート」の画面で行います。名前は表示名ではなくテンプレート名）`, `ObjectNotFound: (:) [${C}], ArgumentException`, `Add-CATemplate,Microsoft.CertificateServices.Administration.Commands.CA.AddCATemplateCommand`);
    if (P.pub.includes(k)) fail(C, `テンプレート '${k}' は既に発行されています。`, `ResourceExists: (:) [${C}], ArgumentException`, "Add-CATemplate,Microsoft.CertificateServices.Administration.Commands.CA.AddCATemplateCommand");
    if (!a.Force && !ctx.confirm(k, "テンプレートを CA に追加")) return "";
    P.pub.push(k); return "";
  } });
// 証明書の一覧（Get-ChildItem Cert:\…）
VIEWS.cert = { fmt: "table", props: ["Thumbprint", "Subject"] };
const certView = (c) => ({ _t: "cert", Thumbprint: c.thumb, Subject: c.subj, Issuer: c.issuer, NotBefore: winDate(c.nb), NotAfter: winDate(c.na), EnhancedKeyUsageList: "{" + c.eku.join(", ") + "}", DnsNameList: "{" + c.dns.join(", ") + "}", Template: c.tplDisp || "", _str: c.thumb });
const ROOTS = [{ thumb: "8F43288AD272F3103B6FB1428485EA3014C0BCFE", subj: "CN=Microsoft Root Certificate Authority 2011, O=Microsoft Corporation, L=Redmond, S=Washington, C=US" }, { thumb: "DF3C24F9BFD666761B268073FE06D1CC8D4F82A4", subj: "CN=DigiCert Global Root G2, OU=www.digicert.com, O=DigiCert Inc, C=US" }];
function certList(m, p) {
  const x = p.replace(/\//g, "\\").replace(/\\+$/, "").split("\\").map((y) => nk(y));
  if (x.length < 3) return { text: "\nLocation   : CurrentUser\nStoreNames : {My, Root, CA, TrustedPublisher...}\n\nLocation   : LocalMachine\nStoreNames : {My, Root, CA, TrustedPublisher...}\n\n" };
  const loc = x[1] === "localmachine" ? "LocalMachine" : "CurrentUser", store = x[2];
  let L = [];
  if (store === "my" && loc === "LocalMachine") L = (m.certs || []).map(certView);
  else if (store === "root") { L = ROOTS.map((r) => ({ _t: "cert", Thumbprint: r.thumb, Subject: r.subj, _str: r.thumb })); if (trustsCa(m)) L.unshift({ _t: "cert", Thumbprint: S.pki.ca.thumb || (S.pki.ca.thumb = hex(40).toUpperCase()), Subject: caDn(), _str: "ca" }); }
  if (store === "root") S.track.ran[`${m.id}:cert:root`] = S.clock; else S.track.ran[`${m.id}:cert:my`] = S.clock;
  return L.length ? { text: `\n\n   PSParentPath: Microsoft.PowerShell.Security\\Certificate::${loc}\\${store === "my" ? "My" : store === "root" ? "Root" : store}\n\n`, objs: L } : "";
}
const _gciRun = PS["get-childitem"].run;
PS["get-childitem"].run = function (m, a, ctx, input) { const p = str(a.Path || ""); if (/^cert:/i.test(p)) return certList(m, p); return _gciRun.call(this, m, a, ctx, input); };
VIEWS.enr = { fmt: "list", props: ["Status", "Certificate", "Request"] };
def("Get-Certificate", { params: ["Template", "DnsName", "SubjectName", "CertStoreLocation", "Url"], grp: "証明書サービス", syn: 'Get-Certificate -Template "CORPWebServer" -DnsName intra.corp.example.com -SubjectName "CN=intra.corp.example.com" -CertStoreLocation Cert:\\LocalMachine\\My',
  run(m, a) {
    const C = "Get-Certificate"; const loc = str(a.CertStoreLocation || "Cert:\\CurrentUser\\My");
    const err = (t, code) => fail(C, `証明書を登録できません。登録ポリシー サーバーに接続できないか、要求が拒否されました。${t}${code ? ` ${code}` : ""}`, `NotSpecified: (:) [${C}], Exception`, `System.Exception,Microsoft.CertificateServices.Commands.GetCertificateCommand`);
    if (!S.pki || !m.dom) err("（ドメインにエンタープライズ CA がありません）", "0x80094800");
    if (!caReach(m)) err(`（証明機関 ${S.pki.ca.name} に接続できません）`, "0x800706ba (WIN32: 1722 RPC_S_SERVER_UNAVAILABLE)");
    const tn = tplByName(str(a.Template)); if (!tn || !S.pki.pub.includes(tn)) err(`（テンプレート '${str(a.Template)}' がこの CA で発行されていません）`, "0x80094800 (-2146875392 CERTSRV_E_UNSUPPORTED_CERT_TYPE)");
    const t = S.pki.tpls[tn]; const machine = /localmachine/i.test(loc);
    if (machine && !termIsAdmin(m)) fail(C, "アクセスが拒否されました。");
    const tok = machine ? machTok(m) : termToken(m);
    if (!tplCan(t, tok, false)) err(`（テンプレート「${t.disp}」のアクセス許可で、${machine ? "このコンピューターのアカウント（" + m.name + "$）" : "現在のユーザー"}に「登録」が許可されていません）`, "0x80094012 (-2146877422 CERTSRV_E_TEMPLATE_DENIED)");
    const dns = arr(a.DnsName); if (t.subj === "request" && !dns.length && !a.SubjectName) err("（このテンプレートは、要求でサブジェクト名を指定する必要があります。-SubjectName か -DnsName を付けます）", "0x80094001");
    const c = mkCert(m, tn, t.subj === "request" ? { subj: str(a.SubjectName) || `CN=${dns[0]}`, dns: dns.length ? dns : [str(a.SubjectName).replace(/^CN=/i, "")] } : {});
    return [{ _t: "enr", Status: "Issued", Certificate: { ...certView(c), _str: `[Subject]\n  ${c.subj}\n\n[Issuer]\n  ${c.issuer}\n\n[Thumbprint]\n  ${c.thumb}` }, Request: "" }];
  } });
def("certutil", { raw: true, grp: "証明書サービス", syn: "certutil -pulse（自動登録を今すぐ実行） | certutil -ping | certutil -catemplates",
  run(m, args) {
    const f = nk(args[0] || "");
    if (f === "-pulse") { if (!termIsAdmin(m)) nfail("CertUtil: -pulse コマンドは失敗しました: 0x80070005 (WIN32: 5 ERROR_ACCESS_DENIED)\nCertUtil: アクセスが拒否されました。"); if (m.dom && m.gp.comp && m.gp.comp.set.autoEnroll) autoEnroll(m, "pulse"); return "CertUtil: -pulse コマンドは正常に完了しました。\n"; }
    if (f === "-ping") { if (!S.pki) nfail("CertUtil: -ping コマンドは失敗しました: 0x800706ba (WIN32: 1722 RPC_S_SERVER_UNAVAILABLE)\nCertUtil: RPC サーバーを利用できません。"); if (!caReach(m)) nfail(`サーバー "${S.pki.ca.name}" ICertRequest2 インターフェイスに接続しています...失敗しました\nCertUtil: -ping コマンドは失敗しました: 0x800706ba (WIN32: 1722 RPC_S_SERVER_UNAVAILABLE)`); return `サーバー "${S.pki.ca.name}" ICertRequest2 インターフェイスに接続しています...\nサーバーはアクティブです (0ms)\nCertUtil: -ping コマンドは正常に完了しました。\n`; }
    if (f === "-catemplates") { if (!S.pki) nfail("CertUtil: -CATemplates コマンドは失敗しました: 0x80070002 (WIN32: 2 ERROR_FILE_NOT_FOUND)"); return S.pki.pub.map((n) => `${n}: ${S.pki.tpls[n] ? S.pki.tpls[n].disp : n} -- アクセスは許可されています`).join("\n") + "\nCertUtil: -CATemplates コマンドは正常に完了しました。\n"; }
    return "使用法: certutil -pulse | -ping | -catemplates\n（演習で使えるのはこの 3 つです。証明書の一覧は Get-ChildItem Cert:\\LocalMachine\\My）\n";
  } });

// ===== IIS（Web サーバー） =====
const iisSite = (m, cmd, n = "Default Web Site") => { if (!m.iis) fail(cmd, "IIS が入っていません（Install-WindowsFeature Web-Server -IncludeManagementTools）。"); const k = Object.keys(m.iis.sites).find((x) => nk(x) === nk(n)); if (!k) fail(cmd, `Web サイト '${n}' が見つかりません。`, `ObjectNotFound: (${n}:String) [${cmd}], ArgumentException`, `SiteNotFound,Microsoft.IIS.Powershell.Commands.${cmd.replace("-", "")}Command`); return m.iis.sites[k]; };
const bindStr = (b) => `${b.proto} ${b.ip}:${b.port}:${b.host || ""}`;
VIEWS.iiss = { fmt: "table", props: ["Name", "ID", "State", "Physical Path", "Bindings"] };
def("Get-IISSite", { pos: ["Name"], params: ["Name"], mod: "iis", grp: "IIS", run(m, a) { if (!m.iis) return ""; return Object.entries(m.iis.sites).filter(([n]) => !a.Name || nk(n) === nk(str(a.Name))).map(([n, s]) => ({ _t: "iiss", Name: n, ID: s.id, State: svcUp(m, "W3SVC") ? "Started" : "Stopped", "Physical Path": s.path, Bindings: s.bind.map(bindStr).join("\n") })); } });
VIEWS.iisb = { fmt: "table", props: ["protocol", "bindingInformation", "sslFlags", "certificateHash"] };
def("Get-IISSiteBinding", { pos: ["Name"], params: ["Name", "Protocol"], mod: "iis", grp: "IIS", run(m, a) { const s = iisSite(m, "Get-IISSiteBinding", str(a.Name) || "Default Web Site"); return s.bind.filter((b) => !a.Protocol || nk(b.proto) === nk(a.Protocol)).map((b) => ({ _t: "iisb", protocol: b.proto, bindingInformation: `${b.ip}:${b.port}:${b.host || ""}`, sslFlags: b.sni ? "Sni" : "None", certificateHash: b.thumb || "" })); } });
def("New-IISSiteBinding", { pos: ["Name", "BindingInformation", "Protocol"], params: ["Name", "BindingInformation", "Protocol", "CertificateThumbPrint", "CertStoreLocation", "SslFlag"], sw: ["Force", "Passthru"], mod: "iis", admin: true, grp: "IIS", syn: 'New-IISSiteBinding -Name "Default Web Site" -BindingInformation "*:443:intra.corp.example.com" -Protocol https -CertificateThumbPrint <拇印> -CertStoreLocation "Cert:\\LocalMachine\\My" -SslFlag Sni',
  run(m, a) {
    const C = "New-IISSiteBinding"; const s = iisSite(m, C, str(a.Name)); const bi = str(a.BindingInformation).split(":");
    if (bi.length !== 3 || !/^\d+$/.test(bi[1])) fail(C, "BindingInformation は \"*:443:intra.corp.example.com\" のように「IP:ポート:ホスト名」で指定します。");
    const proto = nk(a.Protocol || "http"); const b = { proto, ip: bi[0] || "*", port: +bi[1], host: bi[2] || "" };
    if (s.bind.some((x) => x.proto === proto && x.port === b.port && nk(x.host) === nk(b.host))) fail(C, "同じバインドが既に存在します。", `ResourceExists: (:) [${C}], ArgumentException`, `BindingAlreadyExists,Microsoft.IIS.Powershell.Commands.NewIISSiteBindingCommand`);
    if (proto === "https") { const th = str(a.CertificateThumbPrint).replace(/\s/g, "").toUpperCase(); const c = (m.certs || []).find((x) => x.thumb === th); if (!th || !c) fail(C, `拇印 '${th}' の証明書が Cert:\\LocalMachine\\My に見つかりません。`, `ObjectNotFound: (:) [${C}], ArgumentException`, `CertificateNotFound,Microsoft.IIS.Powershell.Commands.NewIISSiteBindingCommand`); b.thumb = th; b.sni = /sni/i.test(str(a.SslFlag)); }
    s.bind.push(b); return a.Passthru ? [{ _t: "iisb", protocol: b.proto, bindingInformation: `${b.ip}:${b.port}:${b.host}`, sslFlags: b.sni ? "Sni" : "None", certificateHash: b.thumb || "" }] : "";
  } });
def("Add-DnsServerResourceRecordCName", { params: ["ZoneName", "Name", "HostNameAlias", "ComputerName"], mod: "dns", grp: "DNS サーバー", syn: "Add-DnsServerResourceRecordCName -ZoneName corp.example.com -Name intra -HostNameAlias app01.corp.example.com",
  run(m, a) { const C = "Add-DnsServerResourceRecordCName"; if (!S.ad || !isDc(m)) fail(C, "DNS サーバー（DC）で実行します。"); if (nk(a.ZoneName) !== LAB.domain) fail(C, `（演習の注意）CNAME レコードは ${LAB.domain} ゾーンに追加します。`); const n = nk(a.Name), t = nk(a.HostNameAlias).replace(/\.$/, ""); if (!n || !t) fail(C, "Name と HostNameAlias を指定します。"); if (S.ad.dns.a[n]) fail(C, `名前 ${n} には既に A レコードがあります（同じ名前に CNAME と A は置けません）。`, `ResourceExists: (:) [${C}], CimException`, `WIN32 9709,${C}`); S.ad.dns.cname = S.ad.dns.cname || {}; S.ad.dns.cname[n] = t; return ""; } });
// URL に接続する（Invoke-WebRequest と、PC のブラウザーで使う）
function webFetch(m, url) {
  const x = String(url || "").trim().match(/^(https?):\/\/([^/:]+)(?::(\d+))?/i); if (!x) return { ok: false, kind: "bad" };
  const proto = nk(x[1]), host = nk(x[2]), port = +(x[3] || (proto === "https" ? 443 : 80));
  const r = resolveName(m, host); if (!r.ok || !r.ip) return { ok: false, kind: "dns", host, proto };
  const c = tcp(m, r.ip, port); if (!c.ok) return { ok: false, kind: "conn", host, proto };
  const srv = c.d; const site = srv.iis && srv.iis.sites["Default Web Site"]; if (!site) return { ok: false, kind: "conn", host, proto };
  if (proto === "https") {
    const L = site.bind.filter((b) => b.proto === "https" && b.port === port); const b = L.find((y) => nk(y.host) === host) || L.find((y) => !y.host || !y.sni);
    if (!b) return { ok: false, kind: "conn", host, proto };
    const cert = (srv.certs || []).find((y) => y.thumb === b.thumb);
    if (!cert) return { ok: false, kind: "untrusted", host, proto };
    if (!(S.pki && cert.issuer === caDn() && trustsCa(m))) return { ok: false, kind: "untrusted", host, proto, cert };
    if (!cert.dns.some((d) => nk(d) === host)) return { ok: false, kind: "name", host, proto, cert };
    S.track.web = { ...(S.track.web || {}), [`${m.id}|${host}|https`]: S.clock };
    return { ok: true, proto, host, cert, srv };
  }
  return { ok: true, proto, host, srv };
}
VIEWS.iwr = { fmt: "list", props: ["StatusCode", "StatusDescription", "Content", "RawContentLength"] };
def("Invoke-WebRequest", { alias: ["iwr", "curl", "wget"], pos: ["Uri"], params: ["Uri", "Method"], sw: ["UseBasicParsing"], grp: "ネットワーク", syn: "Invoke-WebRequest https://intra.corp.example.com -UseBasicParsing",
  run(m, a) {
    const C = "Invoke-WebRequest"; const r = webFetch(m, str(a.Uri));
    if (!r.ok) {
      const msg = { bad: "無効な URI: URI の形式を正しく判断できませんでした。", dns: `リモート名を解決できませんでした。: '${r.host}'`, conn: "リモート サーバーに接続できません。", untrusted: "基になる接続が閉じられました: SSL/TLS のセキュリティで保護されているチャネルに対する信頼関係を確立できませんでした。", name: "基になる接続が閉じられました: SSL/TLS のセキュリティで保護されているチャネルに対する信頼関係を確立できませんでした。" }[r.kind];
      fail(C, msg, "InvalidOperation: (System.Net.HttpWebRequest:HttpWebRequest) [Invoke-WebRequest], WebException", "WebCmdletWebResponseException,Microsoft.PowerShell.Commands.InvokeWebRequestCommand");
    }
    const body = "<!DOCTYPE html PUBLIC \"-//W3C//DTD XHTML 1.0 Strict//EN\" ...>\x3ctitle>IIS Windows Server\x3c/title>...";
    return [{ _t: "iwr", StatusCode: 200, StatusDescription: "OK", Content: body, RawContentLength: 703 }];
  } });

// ===== Hyper-V =====
const hvOk = (m, cmd) => { if (!m.feat["Hyper-V"] || !(m.boot > (m.hvBoot ?? 1e9))) fail(cmd, `コンピューター '${m.name}' で Hyper-V 仮想マシン管理サービスに接続できません。Hyper-V の役割を入れたあと、再起動が完了しているか確認してください。`, `NotSpecified: (:) [${cmd}], VirtualizationException`, `Unspecified,Microsoft.HyperV.PowerShell.Commands.${cmd.replace("-", "")}`); svcSet(m, "vmms", "Running", "Automatic"); return (m.hv = m.hv || { sw: {}, vms: {} }); };
const vmOf = (m, n, cmd) => { const H = hvOk(m, cmd); const k = Object.keys(H.vms).find((x) => nk(x) === nk(str(n))); if (!k) fail(cmd, `Hyper-V は、名前が '${str(n)}' の仮想マシンを見つけることができませんでした。`, `InvalidArgument: (${str(n)}:String) [${cmd}], VirtualizationException`, `InvalidParameter,Microsoft.HyperV.PowerShell.Commands.${cmd.replace("-", "")}`); return H.vms[k]; };
VIEWS.vmsw = { fmt: "table", props: ["Name", "SwitchType", "NetAdapterInterfaceDescription"] };
const swView = (s) => ({ _t: "vmsw", Name: s.name, SwitchType: s.type, NetAdapterInterfaceDescription: s.type === "External" ? "Intel(R) Ethernet Controller X710 for 10GbE SFP+" : "", AllowManagementOS: !!s.mgmt, _str: s.name });
def("New-VMSwitch", { pos: ["Name"], params: ["Name", "NetAdapterName", "SwitchType", "AllowManagementOS"], mod: "hv", admin: true, grp: "Hyper-V", syn: 'New-VMSwitch -Name "vSwitch-LAN" -NetAdapterName Ethernet -AllowManagementOS $true',
  run(m, a, ctx) {
    const C = "New-VMSwitch"; const H = hvOk(m, C); const n = str(a.Name); if (!n) fail(C, "Name を指定します。");
    if (Object.keys(H.sw).some((x) => nk(x) === nk(n))) fail(C, `仮想スイッチ '${n}' は既に存在します。`);
    let s;
    if (a.NetAdapterName) { if (!["ethernet", "イーサネット"].includes(nk(a.NetAdapterName))) fail(C, `ネットワーク アダプター '${str(a.NetAdapterName)}' が見つかりません（Get-NetAdapter で名前を確かめます）。`); if (Object.values(H.sw).some((x) => x.type === "External")) fail(C, "物理ネットワーク アダプター 'Ethernet' は、既に別の外部仮想スイッチにバインドされています。"); s = { name: n, type: "External", mgmt: a.AllowManagementOS === undefined ? true : truthy(a.AllowManagementOS) }; ctx.warn("外部仮想スイッチを作ると、ホストの通信は数秒止まり、IP アドレスの設定は管理用の仮想 NIC（vEthernet）に移ります。"); }
    else { const ty = nk(a.SwitchType || ""); if (!["internal", "private"].includes(ty)) fail(C, "外部スイッチは -NetAdapterName、内部・プライベートは -SwitchType Internal / Private を指定します。"); s = { name: n, type: ty === "internal" ? "Internal" : "Private", mgmt: ty === "internal" }; }
    H.sw[n] = s; return [swView(s)];
  } });
def("Get-VMSwitch", { pos: ["Name"], params: ["Name"], mod: "hv", grp: "Hyper-V", run(m, a) { const H = hvOk(m, "Get-VMSwitch"); return Object.values(H.sw).filter((s) => !a.Name || nk(s.name) === nk(str(a.Name))).map(swView); } });
VIEWS.vm = { fmt: "table", props: ["Name", "State", "CPUUsage(%)", "MemoryAssigned(M)", "Uptime", "Status", "Version"] };
const vmView = (v) => ({ _t: "vm", Name: v.name, State: v.state, "CPUUsage(%)": v.state === "Running" ? 2 : 0, "MemoryAssigned(M)": v.state === "Running" ? Math.round(v.mem / 1024 ** 2) : 0, Uptime: v.state === "Running" ? new Date(S.clock - v.up).toISOString().substr(11, 8) : "00:00:00", Status: "正常に動作中", Version: "12.0", Generation: v.gen, ProcessorCount: v.cpu, MemoryStartup: v.mem, Path: v.path, _str: v.name });
const parseBytes = (v, def) => { if (v == null) return def; const n = typeof v === "number" ? v : sizeOf(v); return Number.isFinite(n) && n > 0 ? n : NaN; };
def("New-VM", { pos: ["Name"], params: ["Name", "Generation", "MemoryStartupBytes", "NewVHDPath", "NewVHDSizeBytes", "VHDPath", "SwitchName", "Path"], mod: "hv", admin: true, grp: "Hyper-V", syn: "New-VM -Name WEB01 -Generation 2 -MemoryStartupBytes 4GB -NewVHDPath D:\\VM\\WEB01\\WEB01.vhdx -NewVHDSizeBytes 60GB -SwitchName vSwitch-LAN -Path D:\\VM",
  run(m, a) {
    const C = "New-VM"; const H = hvOk(m, C); const n = str(a.Name); if (!n) fail(C, "Name を指定します。");
    if (Object.keys(H.vms).some((x) => nk(x) === nk(n))) fail(C, `名前 '${n}' の仮想マシンは既に存在します。`);
    const gen = +(a.Generation || 1); if (![1, 2].includes(gen)) fail(C, "Generation は 1 か 2 を指定します。");
    const mem = parseBytes(a.MemoryStartupBytes, 1024 ** 3); if (!mem) fail(C, "MemoryStartupBytes は 4GB のように指定します。");
    let sw = ""; if (a.SwitchName) { sw = Object.keys(H.sw).find((x) => nk(x) === nk(str(a.SwitchName))); if (!sw) fail(C, `仮想スイッチ '${str(a.SwitchName)}' が見つかりません。先に New-VMSwitch で作ります。`, `ObjectNotFound: (:) [${C}], VirtualizationException`, "ObjectNotFound,Microsoft.HyperV.PowerShell.Commands.NewVM"); }
    let vhd = null;
    if (a.NewVHDPath) { const vp = normWinPath(m, str(a.NewVHDPath)); const sz = parseBytes(a.NewVHDSizeBytes, NaN); if (!sz) fail(C, "-NewVHDPath を使うときは -NewVHDSizeBytes（例: 60GB）も指定します。"); if (!m.fs[vp.slice(0, 3)]) fail(C, `ドライブ ${vp.slice(0, 2)} が見つかりません。`); if (/^C:/i.test(vp)) fail(C, "（演習の注意）仮想ディスクは OS の入った C: ではなく、データ用の D: に置きます。"); let cur = vp.slice(0, 2); for (const part of vp.slice(3).split("\\").slice(0, -1)) { cur += "\\" + part; m.fs[cur] = m.fs[cur] || { t: "d" }; } m.fs[vp] = { t: "f", sz: 4 * 1024 ** 2, mt: S.clock }; vhd = { path: vp, size: sz }; }
    const path = a.Path ? normWinPath(m, str(a.Path)) : "C:\\ProgramData\\Microsoft\\Windows\\Hyper-V";
    const v = { name: n, gen, mem, cpu: 1, vhd, sw, vlan: 0, state: "Off", up: 0, cps: [], path };
    H.vms[n] = v; return [vmView(v)];
  } });
def("Get-VM", { pos: ["Name"], params: ["Name"], mod: "hv", grp: "Hyper-V", run(m, a) { const H = hvOk(m, "Get-VM"); return Object.values(H.vms).filter((v) => !a.Name || nk(v.name) === nk(str(a.Name))).map(vmView); } });
def("Set-VMProcessor", { pos: ["VMName"], params: ["VMName", "Count"], mod: "hv", admin: true, grp: "Hyper-V", run(m, a) { const v = vmOf(m, a.VMName, "Set-VMProcessor"); if (v.state === "Running") fail("Set-VMProcessor", "仮想マシンが実行中のため、プロセッサの数を変更できません。先に停止します。"); v.cpu = +a.Count || 1; return ""; } });
def("Set-VMMemory", { pos: ["VMName"], params: ["VMName", "StartupBytes", "DynamicMemoryEnabled"], mod: "hv", admin: true, grp: "Hyper-V", run(m, a) { const v = vmOf(m, a.VMName, "Set-VMMemory"); if (a.StartupBytes) v.mem = parseBytes(a.StartupBytes, v.mem); if (a.DynamicMemoryEnabled !== undefined) v.dyn = truthy(a.DynamicMemoryEnabled); return ""; } });
VIEWS.vmvl = { fmt: "table", props: ["VMName", "VMNetworkAdapterName", "Mode", "VlanList"] };
def("Set-VMNetworkAdapterVlan", { pos: ["VMName"], params: ["VMName", "VlanId"], sw: ["Access", "Untagged"], mod: "hv", admin: true, grp: "Hyper-V", syn: "Set-VMNetworkAdapterVlan -VMName WEB01 -Access -VlanId 10", run(m, a) { const v = vmOf(m, a.VMName, "Set-VMNetworkAdapterVlan"); if (a.Untagged) v.vlan = 0; else { if (!a.Access) fail("Set-VMNetworkAdapterVlan", "-Access -VlanId <番号> か -Untagged を指定します。"); v.vlan = +a.VlanId; } return ""; } });
def("Get-VMNetworkAdapterVlan", { pos: ["VMName"], params: ["VMName"], mod: "hv", grp: "Hyper-V", run(m, a) { const v = vmOf(m, a.VMName, "Get-VMNetworkAdapterVlan"); return [{ _t: "vmvl", VMName: v.name, VMNetworkAdapterName: "ネットワーク アダプター", Mode: v.vlan ? "Access" : "Untagged", VlanList: v.vlan || "" }]; } });
def("Start-VM", { pos: ["Name"], params: ["Name"], mod: "hv", admin: true, grp: "Hyper-V", run(m, a) { const v = vmOf(m, a.Name, "Start-VM"); if (!v.vhd) fail("Start-VM", "仮想ハード ディスクがないため、起動するディスクがありません（New-VM の -NewVHDPath で作ります）。"); if (v.state !== "Running") { v.state = "Running"; v.up = S.clock; } return ""; } });
def("Stop-VM", { pos: ["Name"], params: ["Name"], sw: ["Force", "TurnOff"], mod: "hv", admin: true, grp: "Hyper-V", run(m, a) { const v = vmOf(m, a.Name, "Stop-VM"); v.state = "Off"; return ""; } });
VIEWS.vmcp = { fmt: "table", props: ["VMName", "Name", "SnapshotType", "CreationTime", "ParentSnapshotName"] };
def("Checkpoint-VM", { pos: ["Name"], params: ["Name", "SnapshotName"], mod: "hv", admin: true, grp: "Hyper-V", syn: 'Checkpoint-VM -Name WEB01 -SnapshotName "OS の初期設定のあと"', run(m, a) { const v = vmOf(m, a.Name, "Checkpoint-VM"); v.cps.push({ name: str(a.SnapshotName) || `${v.name} - (${winDate(S.clock)})`, t: S.clock, type: "Production" }); return ""; } });
def("Get-VMSnapshot", { alias: ["Get-VMCheckpoint"], pos: ["VMName"], params: ["VMName"], mod: "hv", grp: "Hyper-V", run(m, a) { const v = vmOf(m, a.VMName, "Get-VMSnapshot"); return v.cps.map((c, i) => ({ _t: "vmcp", VMName: v.name, Name: c.name, SnapshotType: c.type, CreationTime: winDate(c.t), ParentSnapshotName: i ? v.cps[i - 1].name : "" })); } });
// VM がネットワークにつながるか（ホストの外部スイッチ → core-sw01 のトランク ポート。VLAN 10・20 だけ通す）
const vmNet = (v, H) => { const s = H.sw[v.sw]; if (!s) return "スイッチにつながっていない"; if (s.type !== "External") return `${s.type === "Internal" ? "内部" : "プライベート"} スイッチ（外にはつながらない）`; if (![10, 20].includes(v.vlan)) return v.vlan ? `VLAN ${v.vlan}（core-sw01 のトランクで許可されていないので通らない）` : "タグなし（ネイティブ VLAN に入ってしまう）"; return `VLAN ${v.vlan}（${LAB.vlans[v.vlan][3]}）`; };

// ===== DHCP フェールオーバー =====
VIEWS.dfo = { fmt: "list", props: ["Name", "PartnerServer", "Mode", "LoadBalancePercent", "ServerRole", "ReservePercent", "MaxClientLeadTime", "StateSwitchInterval", "State", "ScopeId", "AutoStateTransition", "EnableAuth"] };
const foView = (s) => ({ _t: "dfo", Name: s.fo.name, PartnerServer: s.fo.partnerName, Mode: s.fo.mode, LoadBalancePercent: s.fo.mode === "LoadBalance" ? s.fo.pct : "", ServerRole: s.fo.mode === "HotStandby" ? "Active" : "", ReservePercent: s.fo.mode === "HotStandby" ? 5 : "", MaxClientLeadTime: s.fo.mclt, StateSwitchInterval: "", State: "Normal", ScopeId: s.id, AutoStateTransition: false, EnableAuth: !!s.fo.secret });
def("Add-DhcpServerv4Failover", { pos: ["Name", "PartnerServer", "ScopeId"], params: ["Name", "PartnerServer", "ScopeId", "LoadBalancePercent", "SharedSecret", "MaxClientLeadTime", "ServerRole", "ReservePercent", "AutoStateTransition", "ComputerName"], sw: ["Force", "PassThru"], mod: "dhcp", grp: "DHCP サーバー", syn: 'Add-DhcpServerv4Failover -Name "DC01-DC02" -PartnerServer dc02.corp.example.com -ScopeId 10.30.20.0 -LoadBalancePercent 50 -SharedSecret "Dhcp-Fo#2026"',
  run(m, a) {
    const C = "Add-DhcpServerv4Failover"; const d = dhcpSrv(m, a, C); const id = str(a.ScopeId); const s = S.dhcp.scopes[id];
    if (!s || s.server !== d.id) fail(C, `DHCP サーバー ${d.name} にスコープ ${id} がありません。`, `ObjectNotFound: (${id}:root/Microsoft/...cpServerv4Failover) [${C}], CimException`, `WIN32 20022,${C}`);
    if (s.fo) fail(C, `スコープ ${id} は既にフェールオーバー関係 '${s.fo.name}' に入っています。`, `ResourceExists: (:) [${C}], CimException`, `WIN32 20113,${C}`);
    const p = machByName(a.PartnerServer); if (!p || p === d || !svcUp(p, "DHCPServer")) fail(C, `パートナーの DHCP サーバー ${str(a.PartnerServer)} に接続できませんでした。DHCP サーバーの役割が入っていて、サービスが動いているか確認してください。`, `ConnectionError: (:) [${C}], CimException`, `WIN32 1753,${C}`);
    if (!S.dhcp.auth.some((x) => nk(x.dns) === nk(fqdnOf(p)))) fail(C, `パートナーの DHCP サーバー ${fqdnOf(p)} が AD で承認されていません（Add-DhcpServerInDC）。`, `PermissionDenied: (:) [${C}], CimException`, `WIN32 20070,${C}`);
    const hot = !!a.ServerRole; const pct = +(a.LoadBalancePercent ?? 50);
    s.fo = { name: str(a.Name), partnerName: fqdnOf(p).toLowerCase(), peers: [d.id, p.id], mode: hot ? "HotStandby" : "LoadBalance", pct, secret: secOf(a.SharedSecret) || "", mclt: str(a.MaxClientLeadTime) || "01:00:00" };
    return a.PassThru ? [foView(s)] : "";
  } });
def("Get-DhcpServerv4Failover", { pos: ["Name"], params: ["Name", "ScopeId", "ComputerName"], mod: "dhcp", grp: "DHCP サーバー", run(m, a) { const d = dhcpSrv(m, a, "Get-DhcpServerv4Failover"); return Object.values(S.dhcp.scopes).filter((s) => s.fo && s.fo.peers.includes(d.id) && (!a.Name || nk(s.fo.name) === nk(str(a.Name)))).map((s) => ({ ...foView(s), PartnerServer: d.id === s.fo.peers[0] ? s.fo.partnerName : fqdnOf(M(s.fo.peers[0])).toLowerCase() })); } });

// ===== リモート デスクトップ（だれが入れるか） =====
const rdpGroups = (m) => arr(((m.gp.comp && m.gp.comp.set) || {}).rdpUsers || "").map((x) => pKey(x));
function rdpConnect(pc, target, userTxt, pw) {
  const t = String(target || "").trim(); if (!t) return { ok: false, msg: "接続先のコンピューター名を入力します。" };
  const r = resolveName(pc, t);
  if (!r.ok || !r.ip) return { ok: false, msg: `リモート デスクトップは、リモート コンピューター "${t}" を見つけることができません。正しいコンピューター名またはアドレスが入力されていることを確認してから、接続し直してください。` };
  const c = tcp(pc, r.ip, 3389);
  if (!c.ok) return { ok: false, msg: "次のいずれかの理由により、リモート デスクトップはリモート コンピューターに接続できません:\n\n1) サーバーへのリモート アクセスが有効になっていない\n2) リモート コンピューターの電源が切れている\n3) リモート コンピューターがネットワークで利用できない\n\nリモート コンピューターの電源が入っていて、ネットワークに接続されていること、およびリモート アクセスが有効になっていることを確認してください。" };
  const srv = c.d; const p = parseLogon(pc, userTxt); const u = !p.local && !p.wrongDom && S.ad ? userByUpnOrSam(p.sam) : null;
  if (!u || u.pw !== pw) { if (u) badLogon(u, pc); return { ok: false, msg: "ログオンに失敗しました\n\n資格情報が機能しませんでした。" }; }
  if (u.locked) return { ok: false, msg: "参照されたアカウントは現在ロックアウトされているため、ログオンできない可能性があります。" };
  if (!u.enabled) return { ok: false, msg: "お使いのアカウントは無効になっています。" };
  if (u.mustChange) return { ok: false, msg: "ユーザーは次回ログオン時にパスワードを変更する必要があるため、ネットワーク レベル認証ではサインインできません。先に PC でサインインしてパスワードを変えます。" };
  const tok = tokenOf(u); const admin = tok.has("domain admins") || tok.has("enterprise admins");
  const ok = admin || rdpGroups(srv).some((g) => tok.has(g));
  S.track.rdp = { ...(S.track.rdp || {}), [`${nk(u.sam)}|${nk(srv.name)}`]: { ok, t: S.clock } };
  if (!ok) return { ok: false, denied: true, msg: "接続するには、リモート デスクトップ サービスを使ったサインインを許可されている必要があります。既定では、Remote Desktop Users グループのメンバーにこの権利があります。あなたが属しているグループにこの権利がない場合、またはこの権利が Remote Desktop Users グループから削除されている場合は、手動でこの権利を許可される必要があります。" };
  logEv(srv, "Security", 4624, "情報", "Microsoft-Windows-Security-Auditing", `アカウントが正常にログオンしました。\n\nログオン タイプ:\t\t10\n\n新しいログオン:\n\tアカウント名:\t\t${u.sam}\n\tアカウント ドメイン:\t\t${LAB.nb}\n\nネットワーク情報:\n\tワークステーション名:\t${pc.name}\n\tソース ネットワーク アドレス:\t${pc.nic.ip}`);
  return { ok: true, msg: `${srv.name} に ${LAB.nb}\\${u.sam} で接続しました（リモート デスクトップ）。` };
}
def("mstsc", { raw: true, grp: "ネットワーク", syn: "mstsc /v:FS01（クライアント PC の画面でリモート デスクトップ接続を開く）", run(m, args) { const v = (args.find((x) => /^\/v:/i.test(x)) || "").slice(3); if (m.kind !== "client") return "（演習では、リモート デスクトップ接続はクライアント PC の画面から使います）\n"; S.ui.pcApp = "rdp"; S.pcSel = m.id; F("rdp_" + m.id).host = v || fv("rdp_" + m.id, "host", ""); return `（${m.name} の画面で「リモート デスクトップ接続」を開きました。クライアント PC のタブで接続します）\n`; } });

// ===== NPS（RADIUS サーバー）と有線 LAN の 802.1X =====
const npsOf = (m, cmd) => { if (!m.feat.NPAS) fail(cmd, "ネットワーク ポリシー サーバーが入っていません（Install-WindowsFeature NPAS -IncludeManagementTools）。"); return (m.nps = m.nps || { clients: {}, pols: [], dirty: false }); };
VIEWS.npsc = { fmt: "list", props: ["Name", "Address", "AuthAttributeRequired", "SharedSecret", "VendorName", "Enabled"] };
const npscView = (c) => ({ _t: "npsc", Name: c.name, Address: c.addr, AuthAttributeRequired: false, SharedSecret: c.secret, VendorName: c.vendor || "RADIUS Standard", Enabled: true });
def("New-NpsRadiusClient", { pos: ["Name", "Address"], params: ["Name", "Address", "SharedSecret", "VendorName", "AuthAttributeRequired"], sw: ["Disabled"], mod: "nps", admin: true, grp: "NPS（RADIUS）", syn: 'New-NpsRadiusClient -Name core-sw01 -Address 10.30.10.1 -SharedSecret "Radius-Lab#2026"',
  run(m, a, ctx) { const C = "New-NpsRadiusClient"; const N = npsOf(m, C); const n = str(a.Name), ad = str(a.Address); if (!n || !ad) fail(C, "Name と Address を指定します。"); if (Object.values(N.clients).some((c) => c.addr === ad)) fail(C, `アドレス ${ad} の RADIUS クライアントは既に存在します。`); N.clients[nk(n)] = { name: n, addr: ad, secret: secOf(a.SharedSecret) || "", vendor: str(a.VendorName) }; N.dirty = true; ctx.warn("新しい RADIUS クライアントを使うには、ネットワーク ポリシー サーバーのサービス（IAS）を再起動します（Restart-Service IAS）。"); return [npscView(N.clients[nk(n)])]; } });
def("Get-NpsRadiusClient", { pos: ["Name"], params: ["Name"], mod: "nps", grp: "NPS（RADIUS）", run(m) { return Object.values(npsOf(m, "Get-NpsRadiusClient").clients).map(npscView); } });
def("Set-NpsRadiusClient", { pos: ["Name"], params: ["Name", "Address", "SharedSecret"], mod: "nps", admin: true, grp: "NPS（RADIUS）", run(m, a, ctx) { const N = npsOf(m, "Set-NpsRadiusClient"); const c = N.clients[nk(str(a.Name))]; if (!c) fail("Set-NpsRadiusClient", `RADIUS クライアント '${str(a.Name)}' が見つかりません。`); if (a.Address) c.addr = str(a.Address); if (a.SharedSecret !== undefined) c.secret = secOf(a.SharedSecret); N.dirty = true; ctx.warn("変更を反映するには Restart-Service IAS を実行します。"); return ""; } });
const _rsRun = PS["restart-service"].run;
PS["restart-service"].run = function (m, a, ctx, input) { const r = _rsRun.call(this, m, a, ctx, input); if (m.nps && arr(str((a.Name && a.Name.Name) || a.Name)).some((x) => nk(x) === "ias" || /network policy/i.test(x))) m.nps.dirty = false; return r; };
def("netsh", { raw: true, grp: "NPS（RADIUS）", syn: "netsh ras add registeredserver（NPS を AD に登録する）",
  run(m, args) {
    const w = args.map(nk).join(" ");
    if (w.startsWith("ras add registeredserver")) { if (!m.dom) nfail("このコンピューターはドメインに参加していません。"); const g = groupByName("RAS and IAS Servers"), c = compObj(m); if (g && c && !g.members.includes(c.guid)) g.members.push(c.guid); return `\nリモート アクセス サーバーとして ${m.name} がドメイン ${LAB.domain} に登録されました。\n\nOk\n\n`; }
    if (w.startsWith("ras show registeredserver")) { const g = groupByName("RAS and IAS Servers"), c = compObj(m); const ok = g && c && g.members.includes(c.guid); return `\n${m.name} は、ドメイン ${LAB.domain} のリモート アクセス サーバーとして${ok ? "登録されています" : "登録されていません"}。\n\n`; }
    return "使用法: netsh ras add registeredserver | netsh ras show registeredserver\n（演習で使える netsh はこの 2 つです）\n";
  } });
const npsRegistered = (m) => { const g = groupByName("RAS and IAS Servers"), c = compObj(m); return !!(g && c && g.members.includes(c.guid)); };
const EAP_TLS = "Microsoft: スマート カードまたはその他の証明書（EAP-TLS）", EAP_PEAP = "Microsoft: 保護された EAP（PEAP）・EAP-MSCHAP v2";
// PC の LAN ケーブルを差したときの 802.1X 認証（core-sw01 → NPS）
function dot1xAuth(pc) {
  const set = (pc.gp.comp && pc.gp.comp.set) || {}; const app = M("APP01");
  const fin = (ok, why, sw) => { pc.dot1x = { ok, why, t: S.clock, sw: sw || "" }; return pc.dot1x; };
  const fail6273 = (code, txt) => { logEv(app, "Security", 6273, "情報", "Microsoft-Windows-Security-Auditing", `ネットワーク ポリシー サーバーがユーザーのアクセスを拒否しました。\n\nユーザー:\n\tアカウント名:\t\thost/${fqdnOf(pc).toLowerCase()}\n\nNAS:\n\tNAS IPv4 アドレス:\t${RADIUS_SW.addr}\n\tNAS ポートの種類:\tイーサネット\n\nRADIUS クライアント:\n\tクライアントのフレンドリ名:\tcore-sw01\n\n認証の詳細:${code ? `\n\t理由コード:\t\t${code}` : ""}\n\t理由:\t\t\t${txt}`); return fin(false, `NPS がアクセスを拒否しました（イベント 6273${code ? "・理由コード " + code : ""}）：${txt}`, "Authc Failed"); };
  if (!set.wired || !svcUp(pc, "dot3svc")) return fin(false, "PC で有線 LAN の 802.1X が動いていません（Wired AutoConfig サービスと、有線ネットワーク ポリシーが PC に届いていない）。スイッチは EAPOL の応答がないまま待ち続けます。", "Unauthorized（dot1x: Not run）");
  if (set.wired === GSET.wired.o[1]) return fin(false, "PC が PEAP-MSCHAP v2 で認証しようとしましたが、Windows 11 の 2026 年 10 月の更新プログラム以降、MS-CHAP v2 のシングル サインオンは既定でブロックされます（NTLM/Operational のイベント 4025）。証明書を使う EAP-TLS に切りかえます。", "Authc Failed");
  if (!app.power || !svcUp(app, "IAS") || hostAt(RADIUS_SW.server) !== app || fwBlocks(app, 1812)) return fin(false, `RADIUS サーバー ${RADIUS_SW.server} から応答がありません（%RADIUS-4-RADIUS_DEAD）。`, "Authc Failed（RADIUS サーバーが応答しない）");
  const N = app.nps; const cl = N && Object.values(N.clients).find((c) => c.addr === RADIUS_SW.addr);
  if (!cl || N.dirty) { logEv(app, "System", 13, "警告", "NPS", `RADIUS メッセージを、無効な RADIUS クライアントの IP アドレス ${RADIUS_SW.addr} から受信しました。`); return fin(false, `NPS が core-sw01（${RADIUS_SW.addr}）を RADIUS クライアントとして知りません${cl ? "（登録後に IAS サービスを再起動していない）" : ""}（System のイベント 13）。`, "Authc Failed（RADIUS サーバーが応答しない）"); }
  if (cl.secret !== RADIUS_SW.key) { logEv(app, "System", 18, "警告", "NPS", `RADIUS クライアント core-sw01（${RADIUS_SW.addr}）から、無効な Message-Authenticator 属性を含む Access-Request メッセージを受信しました。共有シークレットが一致していることを確認してください。`); return fin(false, "RADIUS の共有シークレットが、core-sw01 の設定と一致していません（System のイベント 18）。", "Authc Failed"); }
  if (!npsRegistered(app)) return fail6273(0, "NPS が AD に登録されていないため、アカウントのダイヤルインのプロパティを読めません（netsh ras add registeredserver で登録します）。");
  const tok = machTok(pc);
  const pol = (N.pols || []).find((p) => p.en !== false && p.port === "イーサネット" && tok.has(pKey(p.group)));
  if (!pol) return fail6273(48, "接続要求が、構成されたネットワーク ポリシーのどれにも一致しませんでした。");
  if (pol.eap !== EAP_TLS) return fail6273(22, "サーバーが EAP の種類を処理できないため、クライアントを認証できませんでした。（ネットワーク ポリシーの認証方法と、PC の設定が違う）");
  const scert = (app.certs || []).find((c) => c.thumb === pol.cert);
  if (!scert) return fail6273(22, "NPS の証明書が選ばれていないか、見つかりません（ネットワーク ポリシーの EAP の設定で、APP01 のサーバー証明書を選びます）。");
  if (!trustsCa(pc)) return fin(false, "PC が NPS のサーバー証明書の発行元（CORP-CA）を信頼していません。", "Authc Failed");
  const ccert = (pc.certs || []).find((c) => c.eku.includes("クライアント認証") && c.na > S.clock);
  if (!ccert) return fail6273(16, "資格情報の不一致または認証の失敗。（PC にクライアント認証用のコンピューター証明書がありません。証明書の自動登録を確かめます）");
  logEv(app, "Security", 6272, "情報", "Microsoft-Windows-Security-Auditing", `ネットワーク ポリシー サーバーがユーザーにアクセスを許可しました。\n\nユーザー:\n\tアカウント名:\t\thost/${fqdnOf(pc).toLowerCase()}\n\nNAS:\n\tNAS IPv4 アドレス:\t${RADIUS_SW.addr}\n\tNAS ポートの種類:\tイーサネット\n\nRADIUS クライアント:\n\tクライアントのフレンドリ名:\tcore-sw01\n\n認証の詳細:\n\tネットワーク ポリシー名:\t${pol.name}\n\t認証の種類:\t\tEAP\n\tEAP の種類:\t\t${EAP_TLS}`);
  S.track.dot1x = { ...(S.track.dot1x || {}), [pc.id]: S.clock };
  return fin(true, `認証されました（ネットワーク ポリシー「${pol.name}」・EAP-TLS・コンピューター証明書 ${ccert.subj}）。`, "Authorized");
}
function swSessionText(pc) {
  const d = pc.dot1x || { ok: false, sw: "Unauthorized" }; const mac = pc.nic.mac.replace(/-/g, "").toLowerCase().replace(/(.{4})(?!$)/g, "$1.");
  return `core-sw01#show access-session interface ${RADIUS_SW.port} details\n            Interface:  ${RADIUS_SW.port}\n          MAC Address:  ${mac}\n         IPv4 Address:  ${pc.nic.apipa ? "Unknown" : pc.nic.ip}\n            User-Name:  ${d.ok ? "host/" + fqdnOf(pc).toLowerCase() : "Unknown"}\n               Status:  ${d.ok ? "Authorized" : "Unauthorized"}\n               Domain:  ${d.ok ? "DATA" : "UNKNOWN"}\n       Oper host mode:  multi-auth\n     Oper control dir:  both\n      Session timeout:  N/A\n    Common Session ID:  0A1E0A01000000${pad2(pc.boot)}1A2B3C4D\n\nMethod status list:\n       Method           State\n        dot1x           ${d.ok ? "Authc Success" : /Not run/.test(d.sw) ? "Not run" : "Authc Failed"}\n`;
}

// ===== UPN サフィックス（クラウド連携の準備） =====
def("Set-ADForest", { pos: ["Identity"], params: ["Identity", "UPNSuffixes", "Server"], mod: "ad", grp: "AD（ドメイン）", syn: 'Set-ADForest -Identity corp.example.com -UPNSuffixes @{Add="example.com"}',
  run(m, a) {
    const C = "Set-ADForest"; adDc(m, a.Server, C); const v = a.UPNSuffixes; if (!v) fail(C, "変更する内容（-UPNSuffixes @{Add=\"example.com\"} など）を指定します。");
    const L = (S.ad.upnSfx = S.ad.upnSfx || []);
    const add = arr(getProp(v, "Add")), rm = arr(getProp(v, "Remove"));
    if (typeof v === "string") add.push(...arr(v));
    for (const s of add) { if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(s)) fail(C, `UPN サフィックス '${s}' の形式が正しくありません。`); if (nk(s) === LAB.domain) continue; if (!L.some((x) => nk(x) === nk(s))) L.push(s.toLowerCase()); }
    S.ad.upnSfx = L.filter((x) => !rm.some((y) => nk(y) === nk(x))); return "";
  } });
