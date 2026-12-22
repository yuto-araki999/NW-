// ===== 管理ツールの画面（ファイル サーバー・WSUS・証明機関・NPS・Hyper-V）と、GPO の編集の画面のプリンター =====
TOOLS.push(["fsrv", "ファイル サーバー（FS01）"], ["wsus", "WSUS"], ["certsrv", "証明機関"], ["nps", "NPS"], ["hyperv", "Hyper-V マネージャー"]);
Object.assign(TOOL_HOST, { fsrv: "FS01", wsus: "APP01", certsrv: "APP01", nps: "APP01", hyperv: "HV01" });
Object.assign(TOOL_R, { fsrv: () => renderFsrv(), wsus: () => renderWsus(), certsrv: () => renderCertsrv(), nps: () => renderNps(), hyperv: () => renderHv() });
const notReady = (id, what) => { const m = M(id); return !m.power ? nt(`${id} の電源が入っていません。`, "warn") : nt(`${what}`, "warn"); };
const yn = (v) => (v ? pill("はい", "ok") : pill("いいえ", "ng"));

// ---- ファイル サーバー（FS01）：共有・DFS・FSRM・シャドウ コピー・印刷 ----
function renderFsrv() {
  const f = M("FS01");
  if (!f.power || !f.dom) return notReady("FS01", "FS01 がまだドメインに参加していません（E-1）。");
  const roles = [["FS-FileServer", "ファイル サーバー"], ["FS-DFS-Namespace", "DFS 名前空間"], ["FS-Resource-Manager", "FSRM"], ["Print-Server", "印刷サーバー"]].map(([k, l]) => pill(l, f.feat[k] ? "ok" : "")).join(" ");
  const shares = tbl(["共有名", "パス", "アクセス許可（共有）"], Object.values(f.shares).map((s) => [esc(s.name), esc(s.path), esc(s.acc.map((a) => `${a.who.replace(/^.*\\/, "")}: ${a.r}`).join("、"))]), { empty: "共有はまだありません（F-1）。" });
  const roots = Object.values((S.dfs || {}).roots || {});
  const dfs = roots.length ? roots.map((r) => `<h5>📚 ${esc(r.path)} <small class="muted">（名前空間サーバー ${esc(r.target)}）</small></h5>${tbl(["フォルダー", "ターゲット"], Object.values(r.folders).map((x) => [esc(x.name), esc(x.target)]), { empty: "フォルダーはまだありません。" })}`).join("") : `<p class="muted">名前空間はまだありません（J-1）。</p>`;
  const F2 = f.fsrm || { quotas: {}, screens: {} };
  const fsrm = f.feat["FS-Resource-Manager"] ? `<h5>クォータ</h5>${tbl(["パス", "上限", "使用量", "種類"], Object.entries(F2.quotas).map(([p, q]) => [esc(p), fmtSize(q.size), `${fmtSize(usage(f, p))}（${Math.round((usage(f, p) / q.size) * 100)}%）`, q.soft ? "ソフト（記録だけ）" : "ハード（超えると保存できない）"]), { empty: "クォータはありません。" })}<h5>ファイル スクリーン</h5>${tbl(["パス", "ブロックするファイル グループ", "種類"], Object.entries(F2.screens).map(([p, x]) => [esc(p), esc(x.groups.map((g) => FG[g].ja).join("、")), x.active ? "アクティブ（保存させない）" : "パッシブ（記録だけ）"]), { empty: "ファイル スクリーンはありません。" })}` : `<p class="muted">FSRM の役割が入っていません（J-2）。</p>`;
  const v = (f.vss || {})["D:"];
  const vss = `<div class="card"><h4>🕘 シャドウ コピー（ボリューム D:）</h4>${v && v.sched ? nt(`有効：平日 7:00 と 12:00 に自動で作成・記憶域の上限 ${esc(v.max)}・いま ${v.copies.length} 個（最大 64 個）`, "ok") : nt("無効です。有効にすると、平日 7:00 と 12:00 のスケジュールがタスク スケジューラに登録され、最初のシャドウ コピーがすぐに作られます。", "")}
    <div class="row">${v && v.sched ? "" : b("fsVssEnable", "有効にする", { pri: true, sm: true })}${b("fsVssNow", "今すぐ作成", { sm: true, dis: !(v && v.copies) })}</div>
    ${v && v.copies.length ? tbl(["#", "作成日時", "きっかけ", "ファイル数"], v.copies.slice().reverse().map((c) => [c.n, fmtT(c.t, { sec: false }), esc(c.why), Object.values(c.files).filter((e) => e.t === "f").length])) : ""}</div>`;
  const P = f.prn || { printers: {}, ports: {}, drivers: [] };
  const prn = `<h5>プリンター</h5>${tbl(["名前", "共有名", "ドライバー", "ポート", "場所"], Object.values(P.printers).map((p) => [esc(p.name), p.shared ? esc(p.share) : "（共有しない）", esc(p.driver), esc(p.port), esc(p.loc || "")]), { empty: "プリンターはありません（J-5）。" })}<h5>ポート</h5>${tbl(["名前", "プリンターの IP"], Object.values(P.ports).map((p) => [esc(p.name), esc(p.host)]), { empty: "ポートはありません。" })}`;
  return `<div class="mmcb2"><p>役割：${roles}</p>
  <details class="gpg" open><summary>共有フォルダー</summary>${shares}</details>
  <details class="gpg"${roots.length ? " open" : ""}><summary>DFS の管理（名前空間）</summary>${dfs}</details>
  <details class="gpg"${Object.keys(F2.quotas).length ? " open" : ""}><summary>ファイル サーバー リソース マネージャー</summary>${fsrm}</details>
  ${vss}
  <details class="gpg"${Object.keys(P.printers).length ? " open" : ""}><summary>印刷の管理</summary>${prn}</details>
  ${nt("この画面は FS01 の状態の確認と、シャドウ コピーの有効化に使います。ほかの設定は FS01 のターミナル（PowerShell）で行います。")}</div>`;
}
Object.assign(CA_TOOLS, {
  fsVssEnable() { const f = M("FS01"); if (!f.fs["D:\\"]) bad("D: が見つかりません"); guiPsOn("FS01", "vssadmin add shadowstorage /for=D: /on=D: /maxsize=10%"); vssEnable(f, "D:"); S.ui.psLog.push({ t: S.clock, host: f.name, line: "（タスク スケジューラ）ShadowCopyVolume{…}：平日 7:00・12:00 に vssadmin create shadow /for=D: を実行", ok: true }); return "D: のシャドウ コピーを有効にしました（平日 7:00・12:00）"; },
  fsVssNow() { guiPsOn("FS01", "vssadmin create shadow /for=D:"); return "シャドウ コピーを作りました"; },
});

// ---- WSUS（APP01） ----
function renderWsus() {
  const a = M("APP01"); const w = S.wsus;
  if (!w || !w.post) return notReady("APP01", a.feat.UpdateServices ? "WSUS のインストール後のタスクがまだです。APP01 のターミナルで wsusutil.exe postinstall CONTENT_DIR=D:\\WSUS を実行します（K-2）。" : "APP01 に WSUS の役割が入っていません（K-2：Install-WindowsFeature UpdateServices -IncludeManagementTools）。");
  const ck = (act, arg, on, label) => `<label class="chk"><input type="checkbox" data-act="${act}" data-arg="${esc(arg)}"${on ? " checked" : ""}><span>${esc(label)}</span></label>`;
  const opts = `<div class="card"><h4>オプション（同期の設定）</h4><p>同期元：${esc(w.upstream)}・更新プログラムの置き場所：${esc(w.content)}</p><h5>製品</h5><div class="chks">${WU_PRODS.map((p) => ck("wsusProd", p, w.prods.includes(p), p)).join("")}</div><h5>分類</h5><div class="chks">${WU_CLS.map((c) => ck("wsusCls", c, w.cls.includes(c), c)).join("")}</div><div class="row">${b("wsusSync", "今すぐ同期", { pri: true, sm: true })}<span class="muted">${w.sync ? "最後の同期：" + fmtT(w.sync.t, { sec: false }) + "・" + w.updates.length + " 件" : "まだ同期していません"}</span></div></div>`;
  const cl = Object.entries(w.clients);
  const ups = tbl(["更新プログラム", "分類", "承認", "必要な台数", ""], (w.updates || []).map((u) => { const need = cl.filter(([id]) => wsusNeed(M(id), u) && wuState(M(id), u.kb) !== "installed").length; const ap = WU_ALL.some((g) => u.appr[g]); return [`${esc(u.title)} <small class="muted">(${u.kb})</small>`, esc(u.cls), ap ? pill("承認済み（すべてのコンピューター）", "ok") : pill("未承認", ""), need, ap ? "" : b("wsusAppr", "承認", { sm: true, arg: u.kb })]; }), { empty: "同期すると、ここに更新プログラムが出ます。" });
  const cmp = tbl(["コンピューター", "IP", "最後の報告", "必要な更新", "再起動待ち"], cl.map(([id, c]) => { const L = (w.updates || []).filter((u) => wsusNeed(M(id), u) && WU_ALL.some((g) => u.appr[g])); return [esc(c.name), esc(c.ip), fmtT(c.t, { sec: false }), L.filter((u) => wuState(M(id), u.kb) === "needed").length, L.filter((u) => wuState(M(id), u.kb) === "reboot").length]; }), { empty: "まだどのコンピューターも報告してきていません（PC に GPO で WSUS の場所を配ります）。" });
  return `<div class="mmcb2">${nt("WSUS は 2024 年 9 月に非推奨（新しい機能は追加されない）になり、Windows Server 2028 では役割がなくなる予定です。今の版では、サポート期間中は使えます。", "")}${opts}<details class="gpg" open><summary>更新プログラム（すべての更新プログラム）</summary>${ups}</details><details class="gpg" open><summary>コンピューター（すべてのコンピューター）</summary>${cmp}</details></div>`;
}
Object.assign(CA_TOOLS, {
  wsusProd(p, el) { const w = S.wsus; w.prods = el.checked ? [...new Set([...w.prods, p])] : w.prods.filter((x) => x !== p); return `製品「${p}」を${el.checked ? "選びました" : "外しました"}（次の同期で反映）`; },
  wsusCls(c, el) { const w = S.wsus; w.cls = el.checked ? [...new Set([...w.cls, c])] : w.cls.filter((x) => x !== c); return `分類「${c}」を${el.checked ? "選びました" : "外しました"}（次の同期で反映）`; },
  wsusSync() { const n = wsusSync(); S.ui.psLog = [...(S.ui.psLog || []), { t: S.clock, host: "APP01", line: "$sub = (Get-WsusServer).GetSubscription(); $sub.StartSynchronization()", ok: true }].slice(-15); return `同期しました（${n} 件）`; },
  wsusAppr(kb) { guiPsOn("APP01", `Get-WsusUpdate -UpdateId ${kb} | Approve-WsusUpdate -Action Install -TargetGroupName "すべてのコンピューター"`); return `${kb} を承認しました`; },
});

// ---- 証明機関（APP01）と証明書テンプレート ----
function renderCertsrv() {
  const P = S.pki;
  if (!P) return notReady("APP01", M("APP01").feat["ADCS-Cert-Authority"] ? "証明機関がまだ構成されていません。APP01 のターミナルで Install-AdcsCertificationAuthority を実行します（K-3）。" : "APP01 に証明機関の役割が入っていません（K-3：Install-WindowsFeature ADCS-Cert-Authority -IncludeManagementTools）。");
  const permTxt = (t) => t.perms.map((p) => `${p.who}${p.e ? "：登録" : ""}${p.a ? "・自動登録" : ""}`).join("、");
  const groups = [["Domain Computers", "Domain Computers"], ...adObjs().filter((o) => o.cls === "group" && !o.builtin && !o.sys).map((o) => [o.sam, o.sam])];
  const tpls = tbl(["表示名", "テンプレート名", "目的", "アクセス許可", "CA で発行", ""], Object.entries(P.tpls).map(([k, t]) => [esc(t.disp), esc(k), esc(t.eku.join("、")), `<small>${esc(permTxt(t))}</small>`, P.pub.includes(k) ? pill("発行中", "ok") : pill("発行していない", ""), P.pub.includes(k) ? "" : b("caPub", "発行する", { sm: true, arg: k })]));
  const dup = `<div class="card"><h4>テンプレートの複製（証明書テンプレート コンソール）</h4><div class="grid2">${selF("cadup", "base", "複製元", [["Workstation", "ワークステーション認証（PC 用）"], ["WebServer", "Web サーバー"], ["Machine", "コンピューター"], ["User", "ユーザー"]])}${inF("cadup", "disp", "表示名", { ph: "CORP PC 認証" })}${inF("cadup", "name", "テンプレート名（英数字）", { ph: "CORP-PC-Auth" })}${selF("cadup", "who", "［セキュリティ］タブで許可するグループ", groups)}</div>${chkF("cadup", "e", "登録", { def: true })}${chkF("cadup", "a", "自動登録")}<div class="row">${b("caDup", "OK", { pri: true, sm: true })}</div><p class="muted">既定のテンプレートは直接変えずに、複製して必要なグループだけに許可します。PC やサーバーの証明書ストアへの登録は、そのコンピューターのアカウントで行われます。</p></div>`;
  const iss = tbl(["要求 ID", "発行先", "テンプレート", "サブジェクト", "発行日時"], P.issued.slice().reverse().slice(0, 30).map((x, i) => [P.issued.length - i, esc(x.to), esc(x.tpl), esc(x.subj), fmtT(x.t, { sec: false })]), { empty: "まだ発行した証明書はありません。" });
  return `<div class="mmcb2"><div class="card"><h4>🔏 ${esc(P.ca.name)} <small class="muted">エンタープライズ ルート CA（${esc(M(P.ca.host).name)}）・RSA ${P.ca.key}・${esc(P.ca.hash)}・有効期間 ${P.ca.years} 年</small></h4>${caUp() ? pill("サービス実行中", "ok") : pill("停止", "ng")}</div>
  <details class="gpg" open><summary>証明書テンプレート</summary>${tpls}</details>${dup}<details class="gpg"><summary>発行した証明書</summary>${iss}</details></div>`;
}
Object.assign(CA_TOOLS, {
  caDup() { const f = F("cadup"); const name = (f.name || "").trim(), disp = (f.disp || "").trim(); if (!name || !disp) bad("表示名とテンプレート名を入力します"); const t = tplDuplicate(f.base || "Workstation", name, disp, [{ who: f.who || "Domain Computers", e: fv("cadup", "e", true), a: !!f.a }]); F("cadup").name = ""; F("cadup").disp = ""; return `テンプレート「${t.disp}」を作りました。使うには「発行する」を押します`; },
  caPub(k) { guiPsOn("APP01", `Add-CATemplate -Name "${k}" -Force`); return `テンプレート ${k} を発行しました`; },
});

// ---- NPS（APP01） ----
function renderNps() {
  const a = M("APP01");
  if (!a.feat.NPAS) return notReady("APP01", "APP01 にネットワーク ポリシー サーバーが入っていません（M-1：Install-WindowsFeature NPAS -IncludeManagementTools）。");
  const N = a.nps || { clients: {}, pols: [] };
  const groups = [["CORP\\Domain Computers", "Domain Computers（コンピューター）"], ["CORP\\Domain Users", "Domain Users（ユーザー）"], ...adObjs().filter((o) => o.cls === "group" && !o.builtin && !o.sys).map((o) => ["CORP\\" + o.sam, o.sam])];
  const certs = (a.certs || []).filter((c) => c.eku.includes("サーバー認証")).sort((x, y) => (x.tpl === "Machine" ? -1 : 0) - (y.tpl === "Machine" ? -1 : 0)).map((c) => [c.thumb, `${c.subj}（${c.tplDisp}・発行元 ${c.issuer.split(",")[0].replace("CN=", "")}）`]);
  const reg = npsRegistered(a);
  const cl = `<div class="card"><h4>NPS（ローカル）</h4><p>Active Directory への登録：${reg ? pill("登録済み（RAS and IAS Servers）", "ok") : pill("未登録", "ng")} ${reg ? "" : b("npsReg", "Active Directory にサーバーを登録", { sm: true })}</p><p>サービス：${svcUp(a, "IAS") ? pill("実行中", "ok") : pill("停止", "ng")} ${N.dirty ? pill("変更を反映するには再起動が必要", "ng") : ""} ${b("npsRestart", "NPS サービスを再起動", { sm: true })}</p></div>
  <details class="gpg" open><summary>RADIUS クライアント</summary>${tbl(["名前", "アドレス", "共有シークレット"], Object.values(N.clients).map((c) => [esc(c.name), esc(c.addr), "●".repeat(Math.min(12, c.secret.length))]), { empty: "RADIUS クライアントはありません。" })}<div class="grid2">${inF("npsc", "name", "フレンドリ名", { ph: "core-sw01" })}${inF("npsc", "addr", "アドレス", { ph: "10.30.10.1" })}${inF("npsc", "sec", "共有シークレット", { type: "password", ph: "Radius-Lab#2026" })}</div><div class="row">${b("npsClAdd", "追加", { sm: true })}</div></details>`;
  const pols = `<details class="gpg" open><summary>ネットワーク ポリシー（上から順に評価）</summary>${tbl(["順序", "名前", "条件", "認証方法", "サーバー証明書", "アクセス", ""], N.pols.map((p, i) => [i + 1, esc(p.name), `Windows グループ: ${esc(p.group.replace(/^CORP\\/, ""))}・NAS ポートの種類: ${esc(p.port)}`, esc(p.eap), esc(((a.certs || []).find((c) => c.thumb === p.cert) || { subj: "（なし）" }).subj), "許可", b("npsPolRm", "削除", { sm: true, ghost: true, arg: i })]), { empty: "ネットワーク ポリシーはありません。" })}
  <div class="card"><h4>新しいネットワーク ポリシー</h4><div class="grid2">${inF("npsp", "name", "ポリシー名", { ph: "有線 802.1X（社員 PC）" })}${selF("npsp", "group", "条件：Windows グループ", groups)}${selF("npsp", "port", "条件：NAS ポートの種類", ["イーサネット", "ワイヤレス - IEEE 802.11"])}${selF("npsp", "eap", "認証方法（EAP の種類）", [EAP_TLS, EAP_PEAP])}${selF("npsp", "cert", "NPS が使うサーバー証明書", certs.length ? certs : [["", "（サーバー認証の証明書がありません）"]])}</div><div class="row">${b("npsPolAdd", "OK（アクセスを許可する）", { pri: true, sm: true })}</div></div></details>`;
  const ev = a.events.filter((e) => e.log === "Security" && [6272, 6273].includes(e.id) || (e.log === "System" && [13, 18].includes(e.id) && e.src === "NPS")).slice(-6).reverse();
  const evs = `<details class="gpg"${ev.length ? " open" : ""}><summary>最近の認証の記録（イベント 6272 許可・6273 拒否・13・18）</summary>${ev.length ? ev.map((e) => `<pre class="evp">${fmtT(e.t, { sec: false })}  ID ${e.id}\n${esc(e.msg)}</pre>`).join("") : `<p class="muted">まだ記録はありません。</p>`}</details>`;
  return `<div class="mmcb2">${nt(`core-sw01 の設定（ネットワーク担当が設定済み）：radius server NPS01 / address ipv4 ${RADIUS_SW.server} auth-port 1812 acct-port 1813 / key ${RADIUS_SW.key}。PC のポートは authentication port-control auto・dot1x pae authenticator。`, "")}${cl}${pols}${evs}</div>`;
}
Object.assign(CA_TOOLS, {
  npsReg() { guiPsOn("APP01", "netsh ras add registeredserver"); return "NPS を Active Directory に登録しました"; },
  npsRestart() { guiPsOn("APP01", "Restart-Service IAS"); return "NPS のサービスを再起動しました"; },
  npsClAdd() { const f = F("npsc"); if (!f.name || !f.addr || !f.sec) bad("名前・アドレス・共有シークレットを入力します"); guiPsOn("APP01", `New-NpsRadiusClient -Name ${q(f.name)} -Address ${q(f.addr)} -SharedSecret ${q(f.sec)}`); F("npsc").sec = ""; return "RADIUS クライアントを追加しました（反映には NPS サービスの再起動が必要です）"; },
  npsPolAdd() { const a = M("APP01"); const f = F("npsp"); const name = (f.name || "").trim(); if (!name) bad("ポリシー名を入力します"); const cert = f.cert ?? ((a.certs || []).find((c) => c.tpl === "Machine") || (a.certs || []).find((c) => c.eku.includes("サーバー認証")) || {}).thumb; a.nps.pols.push({ name, group: f.group || "CORP\\Domain Computers", port: f.port || "イーサネット", eap: f.eap || EAP_TLS, cert: cert || "", en: true }); F("npsp").name = ""; return `ネットワーク ポリシー「${name}」を作りました`; },
  npsPolRm(i) { M("APP01").nps.pols.splice(+i, 1); return "ネットワーク ポリシーを削除しました"; },
});

// ---- Hyper-V マネージャー（HV01） ----
function renderHv() {
  const h = M("HV01");
  if (!h.feat["Hyper-V"] || !(h.boot > (h.hvBoot ?? 1e9))) return notReady("HV01", "HV01 に Hyper-V がまだ入っていないか、再起動がまだです（L-1）。");
  const H = h.hv || { sw: {}, vms: {} };
  const sw = tbl(["名前", "種類", "物理 NIC", "管理 OS と共有"], Object.values(H.sw).map((s) => [esc(s.name), s.type === "External" ? "外部" : s.type === "Internal" ? "内部" : "プライベート", s.type === "External" ? "Ethernet" : "—", s.mgmt ? "はい" : "いいえ"]), { empty: "仮想スイッチはありません。" });
  const vms = tbl(["名前", "状態", "世代", "vCPU", "メモリ", "仮想ディスク", "ネットワーク", "チェックポイント", ""], Object.values(H.vms).map((v) => [esc(v.name), v.state === "Running" ? pill("実行中", "ok") : pill("オフ", ""), `第 ${v.gen} 世代`, v.cpu, fmtSize(v.mem), v.vhd ? `${esc(v.vhd.path)}（${fmtSize(v.vhd.size)}）` : "（なし）", esc(vmNet(v, H)), v.cps.length, b("hvToggle", v.state === "Running" ? "シャットダウン" : "起動", { sm: true, arg: v.name })]), { empty: "仮想マシンはありません。" });
  return `<div class="mmcb2"><div class="card"><h4>🖥 ${esc(h.name)}（物理サーバー・Windows Server 2025 Datacenter）</h4><p class="muted">core-sw01 の Gi1/0/24：switchport mode trunk・switchport trunk allowed vlan 10,20</p></div><details class="gpg" open><summary>仮想スイッチ マネージャー</summary>${sw}</details><details class="gpg" open><summary>仮想マシン</summary>${vms}</details>${nt("作成や設定の変更は HV01 のターミナル（New-VMSwitch・New-VM など）で行います。")}</div>`;
}
Object.assign(CA_TOOLS, { hvToggle(n) { const v = M("HV01").hv.vms[n]; guiPsOn("HV01", `${v.state === "Running" ? "Stop" : "Start"}-VM -Name ${n}`); return v.state === "Running" ? `${n} を起動しました` : `${n} をシャットダウンしました`; } });

// ---- グループ ポリシー管理エディター：ユーザーの構成 > 基本設定 > プリンター ----
function gpoEditorExtra(g, groups) {
  const L = g.printers || [];
  return `<details class="gpg"${L.length ? " open" : ""}><summary>${esc(PRN_GRP.replace("ユーザーの構成 > ", ""))}</summary>${tbl(["共有プリンター", "操作", "通常使う", "項目レベルのターゲット", ""], L.map((p, i) => [esc(p.path), esc(p.act || "更新"), p.def ? "はい" : "", p.ilt ? "セキュリティ グループ " + esc(p.ilt) : "（なし）", b("gpPrnRm", "削除", { sm: true, ghost: true, arg: g.id + "|" + i })]), { empty: "プリンターはありません。" })}
  <div class="card"><h4>新しい共有プリンター</h4><div class="grid2">${inF("gpp", "path", "共有パス", { ph: "\\\\FS01\\Sales-MFP01" })}${selF("gpp", "act", "操作", ["更新", "作成", "置換", "削除"])}${selF("gpp", "ilt", "項目レベルのターゲット（セキュリティ グループ）", [["", "（なし：全員）"], ...groups])}</div>${chkF("gpp", "def", "このプリンターを通常使うプリンターに設定する", { def: true })}${b("gpPrnAdd", "OK", { sm: true, pri: true, arg: g.id })}</div></details>`;
}
Object.assign(CA_TOOLS, {
  gpPrnAdd(id) { const f = F("gpp"); const path = (f.path || "").trim(); const u = uncParse(path); if (!u || !u.share) bad("共有パスは \\\\FS01\\Sales-MFP01 のように入力します"); const g = S.ad.gpos[id]; g.printers = (g.printers || []).filter((p) => nk(p.path) !== nk(path)); g.printers.push({ path, act: f.act || "更新", def: fv("gpp", "def", true), ilt: f.ilt || "" }); touch(g, "u"); F("gpp").path = ""; return "プリンターを追加しました"; },
  gpPrnRm(a) { const [id, i] = a.split("|"); const g = S.ad.gpos[id]; g.printers.splice(+i, 1); touch(g, "u"); return "削除しました"; },
});
