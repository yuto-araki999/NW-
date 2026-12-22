// ===== 管理ツールの画面（AD ユーザーとコンピューター・グループ ポリシーの管理・DNS・DHCP） =====
const F = (k) => { const f = (S.ui.f = S.ui.f || {}); return (f[k] = f[k] || {}); };
const fv = (form, key, def = "") => F(form)[key] ?? def;
const inF = (form, key, label, o = {}) => `<label class="fld${o.cls ? " " + o.cls : ""}"><span>${label}</span><input data-f="${form}.${key}" value="${esc(fv(form, key, o.def ?? ""))}" placeholder="${esc(o.ph || "")}" type="${o.type || "text"}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`;
const selF = (form, key, label, opts, o = {}) => `<label class="fld${o.cls ? " " + o.cls : ""}"><span>${label}</span><select data-f="${form}.${key}">${opts.map((x) => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}"${String(fv(form, key, o.def ?? (Array.isArray(opts[0]) ? opts[0][0] : opts[0]))) === String(v) ? " selected" : ""}>${esc(l)}</option>`; }).join("")}</select></label>`;
const chkF = (form, key, label, o = {}) => `<label class="chk"><input type="checkbox" data-f="${form}.${key}"${fv(form, key, o.def ?? false) ? " checked" : ""}><span>${label}</span></label>`;
const b = (act, label, o = {}) => `<button type="button" class="btn${o.pri ? " pri" : ""}${o.sm ? " sm" : ""}${o.ghost ? " ghost" : ""}${o.danger ? " danger" : ""}" data-act="${act}"${o.arg != null ? ` data-arg="${esc(o.arg)}"` : ""}${o.dis ? " disabled" : ""}${o.title ? ` title="${esc(o.title)}"` : ""}>${label}</button>`;
const pill = (t, k = "") => `<span class="pill ${k}">${esc(t)}</span>`;
const nt = (t, k = "info") => `<p class="note ${k}">${t}</p>`;
function tbl(head, rows, o = {}) { return `<div class="scroll"><table class="tt${o.cls ? " " + o.cls : ""}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.length ? rows.map((r) => (typeof r === "string" ? r : `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)).join("") : `<tr><td colspan="${head.length}" class="muted">${o.empty || "（ありません）"}</td></tr>`}</tbody></table></div>`; }
const q = (s) => `"${String(s).replace(/"/g, '`"')}"`;

// 画面の操作は、裏で PowerShell のコマンドとして実行する（Active Directory 管理センターの「PowerShell の履歴」と同じ考え方）
function toolHost() { for (const id of ["DC01", "DC02"]) { const m = M(id); if (isDc(m) && m.power && m.feat.GPMC && svcUp(m, "NTDS")) return m; } return null; }
function guiPs(line) {
  const m = toolHost(); if (!m) throw new Error("管理ツールを動かせる DC がありません");
  const r = runAuto(m, line, []); m.history.pop();
  const err = ((r && r.parts) || []).find((p) => p.c === "err");
  S.ui.psLog = [...(S.ui.psLog || []), { t: S.clock, host: m.name, line, ok: !err }].slice(-15);
  if (err) { const ln = err.t.split("\n")[0]; throw new Error(ln.replace(/^\S+ : /, "")); }
  return r;
}
const TOOLS = [["aduc", "AD ユーザーとコンピューター"], ["gpmc", "グループ ポリシーの管理"], ["dns", "DNS マネージャー"], ["dhcp", "DHCP"]];
const TOOL_R = { aduc: () => renderAduc(), gpmc: () => renderGpmc(), dns: () => renderDnsMgr(), dhcp: () => renderDhcpMgr() };
const TOOL_HOST = {}; // DC 以外のサーバーで動く管理ツール（ツール名 → サーバー）
function renderTools() {
  const h = toolHost();
  if (!h) return `<div class="mmc-empty"><h2>管理ツール</h2>${nt(S.ad ? "管理ツールが入った DC が動いていません。" : "まだドメインがありません。B-1 で AD DS の役割（管理ツールつき）を入れ、B-2 でフォレストを作ると、ここで AD とグループ ポリシーを画面から管理できます。", "warn")}</div>`;
  const t = S.ui.tool || "aduc";
  const body = (TOOL_R[t] || TOOL_R.aduc)();
  const hn = TOOL_HOST[t] ? M(TOOL_HOST[t]).name + (M(TOOL_HOST[t]).dom ? "." + LAB.domain : "") : `${h.name}.${LAB.domain}`;
  const log = (S.ui.psLog || []).slice().reverse();
  return `<div class="mmc"><div class="mmcbar"><b>サーバー マネージャー &gt; ツール</b><span class="muted">${esc(hn)} で実行中</span><span class="sp"></span></div>
  <div class="ptabs" role="tablist">${TOOLS.map(([k, l]) => `<button type="button" role="tab" aria-selected="${t === k}" data-act="tool" data-arg="${k}">${l}</button>`).join("")}</div>
  <div class="mmcb">${body}</div>
  <details class="pslog"><summary>この画面が実行した PowerShell（${log.length}）</summary>${log.length ? `<ul>${log.map((x) => `<li class="${x.ok ? "" : "ng"}"><code>${esc(x.line)}</code></li>`).join("")}</ul>` : `<p class="muted">画面で操作すると、同じことをするコマンドがここに残ります。ターミナルで同じコマンドを打っても同じ結果になります。</p>`}</details></div>`;
}

// ---- Active Directory ユーザーとコンピューター ----
const CLS_ICON = { organizationalUnit: "📁", container: "🗂", builtinDomain: "🗂", user: "👤", group: "👥", computer: "🖥" };
const CLS_NAME = { organizationalUnit: "組織単位", container: "コンテナー", builtinDomain: "builtinDomain", user: "ユーザー", group: "セキュリティ グループ", computer: "コンピューター" };
const kidsOf = (dn) => adObjs().filter((o) => dnKey(parentDn(o.dn)) === dnKey(dn));
const isCont = (o) => ["organizationalUnit", "container", "builtinDomain"].includes(o.cls);
const sortObjs = (L) => L.sort((a, b) => (isCont(a) === isCont(b) ? (a.name < b.name ? -1 : 1) : isCont(a) ? -1 : 1));
function aducTree(dn, depth) {
  return sortObjs(kidsOf(dn).filter(isCont)).map((o) => `<li><button type="button" class="tu${dnKey(S.ui.aducSel || LAB.ddn) === dnKey(o.dn) ? " cur" : ""}" data-act="aducSel" data-arg="${esc(o.dn)}" style="padding-left:${8 + depth * 14}px"><span aria-hidden="true">${CLS_ICON[o.cls]}</span>${esc(o.name)}</button></li>${o.cls === "organizationalUnit" ? aducTree(o.dn, depth + 1) : ""}`).join("");
}
const OU_OPTS = () => [[LAB.ddn, LAB.domain], ...adObjs().filter((o) => ["organizationalUnit", "container"].includes(o.cls) && !o.sys).map((o) => [o.dn, o.dn.replace("," + LAB.ddn, "")])].sort((a, b) => (a[0].split(",").reverse().join(",") < b[0].split(",").reverse().join(",") ? -1 : 1));
function renderAduc() {
  const sel = S.ui.aducSel && containerExists(S.ui.aducSel) ? S.ui.aducSel : LAB.ddn;
  const list = sortObjs(kidsOf(sel));
  const fm = S.ui.aducForm || "";
  const canNew = !/^CN=Builtin/i.test(sel);
  const forms = {
    ou: () => `<div class="card"><h4>新しいオブジェクト - 組織単位（${esc(sel.split(",")[0])} の中）</h4>${inF("nou", "name", "名前", { ph: "例: Sales" })}${chkF("nou", "prot", "間違って削除されないようにコンテナーを保護する", { def: true })}<div class="row">${b("aducNewOu", "OK", { pri: true, sm: true })}${b("aducForm", "キャンセル", { sm: true, arg: "" })}</div></div>`,
    user: () => `<div class="card"><h4>新しいオブジェクト - ユーザー</h4><div class="grid2">${inF("nus", "sn", "姓")}${inF("nus", "given", "名")}${inF("nus", "sam", "ユーザー ログオン名", { ph: "例: k.kobayashi" })}${inF("nus", "dept", "部署（任意）")}${inF("nus", "pw", "パスワード", { type: "password", ph: "Init-Pass#2026" })}</div>${chkF("nus", "must", "ユーザーは次回ログオン時にパスワード変更が必要", { def: true })}<div class="row">${b("aducNewUser", "完了", { pri: true, sm: true })}${b("aducForm", "キャンセル", { sm: true, arg: "" })}</div></div>`,
    group: () => `<div class="card"><h4>新しいオブジェクト - グループ</h4>${inF("ngr", "name", "グループ名", { ph: "例: GG_Sales" })}${selF("ngr", "scope", "グループのスコープ", [["Global", "グローバル"], ["DomainLocal", "ドメイン ローカル"], ["Universal", "ユニバーサル"]])}<div class="row">${b("aducNewGroup", "OK", { pri: true, sm: true })}${b("aducForm", "キャンセル", { sm: true, arg: "" })}</div></div>`,
  };
  const obj = S.ad.objs[S.ui.aducObj]; const showObj = obj && !obj.deleted && dnKey(parentDn(obj.dn)) === dnKey(sel);
  return `<div class="mmcw"><ul class="atree" aria-label="ドメインのツリー"><li><button type="button" class="tu${dnKey(sel) === dnKey(LAB.ddn) ? " cur" : ""}" data-act="aducSel" data-arg="${esc(LAB.ddn)}"><span aria-hidden="true">🌐</span>${LAB.domain}</button></li>${aducTree(LAB.ddn, 1)}</ul>
  <div class="amain"><h3>${esc(sel === LAB.ddn ? LAB.domain : rdnVal(sel))} <small class="muted">${esc(sel)}</small></h3>
  ${canNew ? `<div class="aops">${b("aducForm", "新しい OU", { sm: true, arg: "ou", dis: /^CN=/i.test(sel) })}${b("aducForm", "新しいユーザー", { sm: true, arg: "user" })}${b("aducForm", "新しいグループ", { sm: true, arg: "group" })}</div>` : ""}
  ${fm && forms[fm] ? forms[fm]() : ""}
  ${tbl(["名前", "種類", "説明"], list.map((o) => `<tr class="${S.ui.aducObj === o.guid ? "sel" : ""}"><td><button type="button" class="link" data-act="${isCont(o) ? "aducSel" : "aducObj"}" data-arg="${esc(isCont(o) ? o.dn : o.guid)}">${CLS_ICON[o.cls]} ${esc(o.name)}</button>${o.cls === "user" && !o.enabled ? " " + pill("無効", "mute") : ""}${o.locked ? " " + pill("ロック", "ng") : ""}</td><td>${o.cls === "group" ? `セキュリティ グループ - ${{ Global: "グローバル", DomainLocal: "ドメイン ローカル", Universal: "ユニバーサル" }[o.scope]}` : CLS_NAME[o.cls]}</td><td>${esc(o.desc || o.dept || "")}</td></tr>`), { empty: "このコンテナーにはオブジェクトがありません。" })}
  ${showObj ? aducProps(obj) : ""}</div></div>`;
}
function aducProps(o) {
  const g = o.guid; let h = `<div class="card props"><h4>${CLS_ICON[o.cls]} ${esc(o.name)} のプロパティ</h4><p class="muted">${esc(o.dn)}</p>`;
  if (o.cls === "user") {
    const grs = directGroups(o);
    h += tbl(["項目", "値"], [["ログオン名", `${esc(o.sam)}${o.upn ? `（${esc(o.upn)}）` : ""}`], ["部署", esc(o.dept || "")], ["アカウント", `${o.enabled ? pill("有効", "ok") : pill("無効", "mute")} ${o.locked ? pill("ロックされています", "ng") : ""} ${o.mustChange ? pill("次回ログオン時に変更", "") : ""}`], ["最終ログオン", esc(tfmt(o.lastLogon) || "なし")], ["所属するグループ", `Domain Users（プライマリ）${grs.map((x) => `<br>${esc(x.sam)} ${b("aducRmMember", "外す", { sm: true, ghost: true, arg: x.guid + "|" + g })}`).join("")}`]]);
    const gopt = adObjs().filter((x) => x.cls === "group" && !x.builtin && !x.members.includes(g)).map((x) => [x.guid, x.sam]);
    h += `<div class="row">${o.locked ? b("aducUnlock", "アカウントのロックを解除する", { sm: true, pri: true, arg: g }) : ""}${b("aducToggle", o.enabled ? "アカウントを無効にする" : "アカウントを有効にする", { sm: true, arg: g })}</div>
    <div class="grid2">${gopt.length ? `<div>${selF("aducadd", "g", "グループに追加", gopt)}${b("aducAddMember", "追加", { sm: true, arg: g })}</div>` : ""}<div>${inF("aducpw", "pw", "パスワードのリセット", { type: "password" })}${chkF("aducpw", "must", "次回ログオン時に変更が必要", { def: true })}${b("aducReset", "リセット", { sm: true, arg: g })}</div></div>`;
  } else if (o.cls === "group") {
    h += tbl(["項目", "値"], [["スコープ / 種類", `${o.scope} / ${o.cat}`], ["メンバー", o.members.map((x) => S.ad.objs[x]).filter((x) => x && !x.deleted).map((x) => `${esc(x.sam)} ${o.sys ? "" : b("aducRmMember", "外す", { sm: true, ghost: true, arg: g + "|" + x.guid })}`).join("<br>") || "（なし）"], ["所属するグループ", directGroups(o).map((x) => esc(x.sam)).join("<br>") || "（なし）"]]);
    const mopt = adObjs().filter((x) => ["user", "group", "computer"].includes(x.cls) && x !== o && !o.members.includes(x.guid) && !x.builtin).map((x) => [x.guid, `${x.sam}（${CLS_NAME[x.cls]}）`]);
    if (!o.builtin && mopt.length) h += `<div class="row">${selF("aducmem", "x", "メンバーを追加", mopt)}${b("aducAddMember2", "追加", { sm: true, arg: g })}</div>`;
  } else if (o.cls === "computer") {
    h += tbl(["項目", "値"], [["DNS 名", esc(o.dns || "")], ["OS", esc(o.os || "")], ["LAPS", o.laps ? `管理中（${esc(o.laps.acct)}・有効期限 ${esc(fmtT(o.laps.exp, { sec: false }))}）` : "（LAPS のパスワードはありません）"]]);
  }
  if (["user", "computer", "group"].includes(o.cls) && !o.sys && !o.isDc) h += `<div class="row">${selF("aducmv", "to", "移動先", OU_OPTS().filter((x) => dnKey(x[0]) !== dnKey(parentDn(o.dn))))}${b("aducMove", "移動", { sm: true, arg: g })}${o.cls === "user" ? b("aducDel", "削除", { sm: true, danger: true, arg: g }) : ""}</div>`;
  return h + "</div>";
}
const CA_TOOLS = {
  tool(a) { S.ui.tool = a; },
  aducSel(a) { S.ui.aducSel = a; S.ui.aducObj = ""; S.ui.aducForm = ""; },
  aducObj(a) { S.ui.aducObj = a; },
  aducForm(a) { S.ui.aducForm = a || ""; },
  aducNewOu() { const n = fv("nou", "name").trim(); if (!n) bad("名前を入力します"); guiPs(`New-ADOrganizationalUnit -Name ${q(n)} -Path ${q(S.ui.aducSel || LAB.ddn)} -ProtectedFromAccidentalDeletion $${fv("nou", "prot", true) ? "true" : "false"}`); S.ui.aducForm = ""; F("nou").name = ""; return `OU ${n} を作りました`; },
  aducNewUser() { const f = F("nus"); const sam = (f.sam || "").trim(); if (!sam || !f.sn) bad("姓とログオン名を入力します"); const name = `${f.sn} ${f.given || ""}`.trim(); guiPs(`New-ADUser -Name ${q(name)} -GivenName ${q(f.given || "")} -Surname ${q(f.sn)} -SamAccountName ${q(sam)} -UserPrincipalName ${q(sam + "@" + LAB.domain)}${f.dept ? ` -Department ${q(f.dept)}` : ""} -Path ${q(S.ui.aducSel || "CN=Users," + LAB.ddn)} -AccountPassword (ConvertTo-SecureString ${q(f.pw || "")} -AsPlainText -Force) -ChangePasswordAtLogon $${fv("nus", "must", true) ? "true" : "false"} -Enabled $true`); S.ui.aducForm = ""; S.ui.f.nus = {}; return `ユーザー ${sam} を作りました`; },
  aducNewGroup() { const n = fv("ngr", "name").trim(); if (!n) bad("グループ名を入力します"); guiPs(`New-ADGroup -Name ${q(n)} -GroupScope ${fv("ngr", "scope", "Global")} -GroupCategory Security -Path ${q(S.ui.aducSel || LAB.ddn)}`); S.ui.aducForm = ""; F("ngr").name = ""; return `グループ ${n} を作りました`; },
  aducUnlock(g) { guiPs(`Unlock-ADAccount -Identity ${g}`); return "ロックを解除しました"; },
  aducToggle(g) { const o = S.ad.objs[g]; guiPs(`${o.enabled ? "Disable" : "Enable"}-ADAccount -Identity ${g}`); return o.enabled ? "有効にしました" : "無効にしました"; },
  aducReset(g) { guiPs(`Set-ADAccountPassword -Identity ${g} -Reset -NewPassword (ConvertTo-SecureString ${q(fv("aducpw", "pw"))} -AsPlainText -Force)`); guiPs(`Set-ADUser -Identity ${g} -ChangePasswordAtLogon $${fv("aducpw", "must", true) ? "true" : "false"}`); F("aducpw").pw = ""; return "パスワードをリセットしました"; },
  aducAddMember(g) { const gr = fv("aducadd", "g") || (adObjs().find((x) => x.cls === "group" && !x.builtin && !x.members.includes(g)) || {}).guid; guiPs(`Add-ADGroupMember -Identity ${gr} -Members ${g}`); return "グループに追加しました"; },
  aducAddMember2(g) { const x = fv("aducmem", "x") || (adObjs().find((y) => ["user", "group", "computer"].includes(y.cls) && y.guid !== g && !S.ad.objs[g].members.includes(y.guid) && !y.builtin) || {}).guid; guiPs(`Add-ADGroupMember -Identity ${g} -Members ${x}`); return "メンバーを追加しました"; },
  aducRmMember(a) { const [gr, x] = a.split("|"); guiPs(`Remove-ADGroupMember -Identity ${gr} -Members ${x} -Confirm:$false`); return "グループから外しました"; },
  aducMove(g) { const to = fv("aducmv", "to") || OU_OPTS().filter((x) => dnKey(x[0]) !== dnKey(parentDn(S.ad.objs[g].dn)))[0][0]; guiPs(`Move-ADObject -Identity ${g} -TargetPath ${q(to)}`); S.ui.aducObj = ""; return "移動しました"; },
  aducDel(g, el) { if (el && el.dataset.armed !== "1") { el.dataset.armed = "1"; el.textContent = "本当に削除？もう一度押す"; return "__keep"; } const o = S.ad.objs[g]; guiPs(`Remove-ADUser -Identity ${g} -Confirm:$false`); S.ui.aducObj = ""; return `${o.sam} を削除しました`; },
};

// ---- グループ ポリシーの管理（GPMC） ----
const STATUS_JA = [["AllSettingsEnabled", "有効"], ["UserSettingsDisabled", "ユーザーの構成の設定を無効にする"], ["ComputerSettingsDisabled", "コンピューターの構成の設定を無効にする"], ["AllSettingsDisabled", "すべての設定を無効にする"]];
function gpmcTree(dn, depth) {
  return sortObjs(kidsOf(dn).filter((o) => o.cls === "organizationalUnit")).map((o) => `<li><button type="button" class="tu${S.ui.gpSel === "som:" + dnKey(o.dn) ? " cur" : ""}" data-act="gpSel" data-arg="som:${esc(dnKey(o.dn))}" style="padding-left:${8 + depth * 14}px"><span aria-hidden="true">📁</span>${esc(o.name)}${S.ad.blocked[dnKey(o.dn)] ? ' <small title="継承のブロック">🚫</small>' : ""}</button></li>${linksAt(o.dn).map((l) => `<li><button type="button" class="tu lk${S.ui.gpSel === "gpo:" + l.gpo ? " cur" : ""}" data-act="gpSel" data-arg="gpo:${l.gpo}" style="padding-left:${22 + depth * 14}px"><span aria-hidden="true">${l.enf ? "🔒" : "🔗"}</span>${esc((S.ad.gpos[l.gpo] || {}).name)}${l.en ? "" : " <small>（無効）</small>"}</button></li>`).join("")}${gpmcTree(o.dn, depth + 1)}`).join("");
}
const somDn = (k) => (k === dnKey(LAB.ddn) ? LAB.ddn : (adObjs().find((o) => dnKey(o.dn) === k) || {}).dn);
function renderGpmc() {
  if (S.ui.gpEdit && S.ad.gpos[S.ui.gpEdit]) return renderGpoEditor(S.ad.gpos[S.ui.gpEdit]);
  const sel = S.ui.gpSel || "som:" + dnKey(LAB.ddn);
  const dl = linksAt(LAB.ddn);
  const tree = `<ul class="atree" aria-label="グループ ポリシーの管理のツリー"><li class="muted tl">フォレスト: ${LAB.domain} &gt; ドメイン</li><li><button type="button" class="tu${sel === "som:" + dnKey(LAB.ddn) ? " cur" : ""}" data-act="gpSel" data-arg="som:${esc(dnKey(LAB.ddn))}"><span aria-hidden="true">🌐</span>${LAB.domain}</button></li>${dl.map((l) => `<li><button type="button" class="tu lk${sel === "gpo:" + l.gpo ? " cur" : ""}" data-act="gpSel" data-arg="gpo:${l.gpo}" style="padding-left:22px"><span aria-hidden="true">${l.enf ? "🔒" : "🔗"}</span>${esc((S.ad.gpos[l.gpo] || {}).name)}${l.en ? "" : " <small>（無効）</small>"}</button></li>`).join("")}${gpmcTree(LAB.ddn, 1)}<li><button type="button" class="tu${sel === "gpos" ? " cur" : ""}" data-act="gpSel" data-arg="gpos"><span aria-hidden="true">🗄</span>グループ ポリシー オブジェクト（${gpoAll().length}）</button></li></ul>`;
  let main = "";
  if (sel === "gpos") main = `<h3>グループ ポリシー オブジェクト</h3>${tbl(["名前", "GPO の状態", "変更日時"], gpoAll().map((g) => [`<button type="button" class="link" data-act="gpSel" data-arg="gpo:${g.id}">${esc(g.name)}</button>`, esc((STATUS_JA.find((x) => x[0] === g.status) || [])[1]), esc(fmtT(g.changed, { sec: false }))]))}<div class="card"><h4>新しい GPO</h4>${inF("ngpo", "name", "名前", { ph: "例: U_Standard_Desktop" })}${b("gpNew", "OK", { sm: true, pri: true })}</div>`;
  else if (sel.startsWith("som:")) main = gpmcSom(somDn(sel.slice(4)) || LAB.ddn);
  else if (sel.startsWith("gpo:")) main = S.ad.gpos[sel.slice(4)] ? gpmcGpo(S.ad.gpos[sel.slice(4)]) : nt("GPO が見つかりません。");
  return `<div class="mmcw">${tree}<div class="amain">${main}</div></div>`;
}
function gpmcSom(dn) {
  const isDom = dnKey(dn) === dnKey(LAB.ddn); const L = linksAt(dn); const tab = S.ui.gpTab === "inh" ? "inh" : "links";
  const others = gpoAll().filter((g) => !L.some((l) => l.gpo === g.id)).map((g) => [g.id, g.name]);
  let h = `<h3>${isDom ? "🌐 " + LAB.domain : "📁 " + esc(rdnVal(dn))} <small class="muted">${esc(dn)}</small></h3>`;
  if (!isDom) h += `<label class="chk"><input type="checkbox" data-act="gpBlock" data-arg="${esc(dn)}"${S.ad.blocked[dnKey(dn)] ? " checked" : ""}><span>継承のブロック（上位からの GPO を受け取らない。強制のリンクは届く）</span></label>`;
  h += `<div class="ptabs" role="tablist"><button type="button" role="tab" aria-selected="${tab === "links"}" data-act="gpTab" data-arg="links">リンクされたグループ ポリシー オブジェクト</button><button type="button" role="tab" aria-selected="${tab === "inh"}" data-act="gpTab" data-arg="inh">グループ ポリシーの継承</button></div>`;
  if (tab === "links") {
    h += tbl(["リンクの順序", "GPO", "強制", "リンクの有効化", ""], L.map((l, i) => { const g = S.ad.gpos[l.gpo]; const k = esc(dn) + "|" + l.gpo; return [`${i + 1} ${b("gpOrder", "↑", { sm: true, ghost: true, arg: k + "|-1", dis: i === 0 })}${b("gpOrder", "↓", { sm: true, ghost: true, arg: k + "|1", dis: i === L.length - 1 })}`, `<button type="button" class="link" data-act="gpSel" data-arg="gpo:${l.gpo}">${esc(g ? g.name : l.gpo)}</button>`, b("gpEnf", l.enf ? "はい" : "いいえ", { sm: true, arg: k }), b("gpLinkEn", l.en ? "はい" : "いいえ", { sm: true, arg: k }), b("gpUnlink", "リンクの削除", { sm: true, ghost: true, arg: k })]; }), { empty: "リンクされた GPO はありません。" });
    h += `<div class="grid2">${others.length ? `<div class="card"><h4>既存の GPO のリンク</h4>${selF("gplink", "id", "GPO", others)}${b("gpLinkAdd", "OK", { sm: true, pri: true, arg: dn })}</div>` : ""}<div class="card"><h4>このドメインに GPO を作成し、ここにリンクする</h4>${inF("gpnl", "name", "名前", { ph: "例: C_PC_Baseline" })}${b("gpNewLink", "OK", { sm: true, pri: true, arg: dn })}</div></div>`;
  } else h += `<p class="muted">この場所のオブジェクトに届く GPO を、優先順位の高い順に並べたものです（上ほど強い）。</p>` + tbl(["優先順位", "GPO", "場所", "強制"], inheritList(dn).map((x) => [x.prec, esc(x.g.name), esc(dnKey(x.som) === dnKey(LAB.ddn) ? LAB.domain : rdnVal(x.som)), x.enf ? "はい" : "いいえ"]), { empty: "届く GPO はありません。" });
  return h;
}
function gpmcGpo(g) {
  const tab = ["scope", "detail", "settings", "deleg"].includes(S.ui.gpTab2) ? S.ui.gpTab2 : "scope";
  const links = Object.entries(S.ad.links).flatMap(([k, ls]) => ls.filter((l) => l.gpo === g.id).map((l) => ({ k, l })));
  const prinOpts = [["Authenticated Users", "Authenticated Users"], ["Domain Computers", "Domain Computers"], ...adObjs().filter((o) => ["group", "user", "computer"].includes(o.cls) && !o.builtin && !/^(Domain Computers)$/.test(o.sam)).map((o) => [o.sam, `${o.sam}（${CLS_NAME[o.cls]}）`])];
  let h = `<h3>🧾 ${esc(g.name)}</h3><div class="aops">${b("gpEditOpen", "編集", { pri: true, sm: true, arg: g.id })}${g.sys ? "" : b("gpDelete", "GPO の削除", { sm: true, danger: true, arg: g.id })}</div>
  <div class="ptabs" role="tablist">${[["scope", "スコープ"], ["detail", "詳細"], ["settings", "設定"], ["deleg", "委任"]].map(([k, l]) => `<button type="button" role="tab" aria-selected="${tab === k}" data-act="gpTab2" data-arg="${k}">${l}</button>`).join("")}</div>`;
  if (tab === "scope") {
    h += `<h4>リンク</h4>` + tbl(["場所", "強制", "リンクの有効化"], links.map(({ k, l }) => [esc((somDn(k) || "").replace("," + LAB.ddn, "") || LAB.domain), l.enf ? "はい" : "いいえ", l.en ? "はい" : "いいえ"]), { empty: "どこにもリンクされていません。" });
    const ap = g.perms.filter((p) => p.lvl === "GpoApply");
    h += `<h4>セキュリティ フィルター処理</h4><p class="muted">この GPO の設定は、次のグループ・ユーザー・コンピューターにだけ適用されます。</p>` + tbl(["名前", ""], ap.map((p) => [esc(p.who), b("gpFiltRm", "削除", { sm: true, ghost: true, arg: g.id + "|" + p.who })]), { empty: "（だれにも適用されません）" });
    h += `<div class="row">${selF("gpfilt", "who", "追加", prinOpts)}${b("gpFiltAdd", "追加", { sm: true, arg: g.id })}</div>`;
  } else if (tab === "detail") {
    h += tbl(["項目", "値"], [["作成日時", esc(winDate(g.created))], ["変更日時", esc(winDate(g.changed))], ["一意の ID", esc("{" + g.id + "}")], ["バージョン（コンピューター / ユーザー）", `${g.ver.c} / ${g.ver.u}`]]);
    h += `<label class="fld"><span>GPO の状態</span><select data-act2="gpStatus" data-arg="${g.id}">${STATUS_JA.map(([v, l]) => `<option value="${v}"${g.status === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>`;
  } else if (tab === "settings") {
    const L = gpoReportLines(g);
    h += L.length ? `<div class="rep">${L.map((x) => (x.h ? `<h5>${esc(x.h)}</h5>` : `<p><span>${esc(x.n)}</span><b>${esc(x.v)}</b></p>`)).join("")}</div>` : nt("設定はまだありません。「編集」で設定します。");
  } else {
    h += tbl(["グループとユーザー", "許可"], g.perms.map((p) => [esc(p.who), { GpoApply: "読み取り（セキュリティ フィルターから）", GpoRead: "読み取り", GpoEdit: "設定の編集", GpoEditDeleteModifySecurity: "設定の編集、削除、セキュリティの変更" }[p.lvl] || p.lvl]));
    h += `<div class="row">${selF("gpdeleg", "who", "追加（読み取り）", prinOpts)}${b("gpDelegAdd", "追加", { sm: true, arg: g.id })}</div>`;
  }
  return h;
}
function renderGpoEditor(g) {
  const ctl = (k) => {
    const d = GSET[k], v = g.set[k], a = g.id + "|" + k;
    if (d.t === "bool") return `<select data-act2="gpSet" data-arg="${a}"><option value=""${v == null ? " selected" : ""}>未構成</option><option value="true"${v === true ? " selected" : ""}>有効</option><option value="false"${v === false ? " selected" : ""}>無効</option></select>`;
    if (d.t === "sel") return `<select data-act2="gpSet" data-arg="${a}"><option value=""${v == null ? " selected" : ""}>未構成</option>${d.o.map((o) => `<option${v === o ? " selected" : ""}>${o}</option>`).join("")}</select>`;
    return `<span class="inl"><input data-f="gpv.${k}" value="${esc(fv("gpv", k, v ?? ""))}" ${d.t === "num" ? 'inputmode="numeric"' : ""} placeholder="${v == null ? "未構成" : ""}" aria-label="${esc(d.n)}">${d.u ? `<small>${d.u}</small>` : ""}${b("gpSetTxt", "設定", { sm: true, arg: a })}${v != null ? b("gpClr", "未構成に戻す", { sm: true, ghost: true, arg: a }) : ""}</span>`;
  };
  const sec = (side) => { const groups = [...new Set(Object.keys(GSET).filter((k) => GSET[k].s === side).map((k) => GSET[k].g))]; return groups.map((gr) => `<details class="gpg"${Object.keys(g.set).some((k) => GSET[k] && GSET[k].g === gr) ? " open" : ""}><summary>${esc(GGRP[gr].replace(/^(コンピューター|ユーザー)の構成 > /, ""))}</summary>${Object.keys(GSET).filter((k) => GSET[k].g === gr).map((k) => `<div class="gps"><span>${esc(GSET[k].n)}</span>${ctl(k)}</div>`).join("")}</details>`).join(""); };
  const groups = adObjs().filter((o) => o.cls === "group" && !o.builtin && !o.sys).map((o) => [o.sam, o.sam]);
  const drv = `<details class="gpg" open><summary>${esc(DRV_GRP.replace("ユーザーの構成 > ", ""))}</summary>${tbl(["ドライブ", "操作", "場所", "ラベル", "項目レベルのターゲット", ""], g.drives.map((d) => [d.letter, d.act, esc(d.path), esc(d.label), d.ilt ? "セキュリティ グループ " + esc(d.ilt) : "（なし）", b("gpDrvRm", "削除", { sm: true, ghost: true, arg: g.id + "|" + d.letter })]), { empty: "ドライブ マップはありません。" })}
  <div class="card"><h4>新しいドライブ マップ</h4><div class="grid2">${selF("gpd", "letter", "ドライブ文字", "STUVWXYZ".split("").map((x) => x + ":"))}${selF("gpd", "act", "操作", ["更新", "作成", "置換", "削除"])}${inF("gpd", "path", "場所", { ph: "\\\\FS01\\Sales" })}${inF("gpd", "label", "ラベル（任意）", { ph: "営業部" })}${selF("gpd", "ilt", "項目レベルのターゲット（セキュリティ グループ）", [["", "（なし：全員）"], ...groups])}</div>${b("gpDrvAdd", "OK", { sm: true, pri: true, arg: g.id })}</div></details>`;
  return `<div class="gped"><div class="mmcbar"><b>グループ ポリシー管理エディター</b><span>${esc(g.name)} [${esc(fqdnOf(toolHost()))}] ポリシー</span><span class="sp"></span>${b("gpEditClose", "閉じる", { sm: true })}</div>
  ${g.status !== "AllSettingsEnabled" ? nt(`この GPO の状態は「${esc((STATUS_JA.find((x) => x[0] === g.status) || [])[1])}」です。無効にした側の設定は届きません。`, "warn") : ""}
  <h4>コンピューターの構成</h4>${sec("c")}<h4>ユーザーの構成</h4>${sec("u")}${drv}${gpoEditorExtra(g, groups)}
  <p class="muted">変更はすぐに AD（SYSVOL）に保存されます。PC に届くのは、次のポリシーの更新（gpupdate /force・サインイン・再起動・バックグラウンドの更新）のときです。</p></div>`;
}
const linkOf = (a) => { const [dn, id] = a.split("|"); const L = linksAt(dn); const i = L.findIndex((l) => l.gpo === id); if (i < 0) bad("リンクが見つかりません"); return { L, i, l: L[i] }; };
Object.assign(CA_TOOLS, {
  gpSel(a) { S.ui.gpSel = a; S.ui.gpEdit = ""; },
  gpTab(a) { S.ui.gpTab = a; }, gpTab2(a) { S.ui.gpTab2 = a; },
  gpNew() { const n = fv("ngpo", "name").trim(); if (!n) bad("名前を入力します"); guiPs(`New-GPO -Name ${q(n)}`); F("ngpo").name = ""; return `GPO ${n} を作りました`; },
  gpNewLink(dn) { const n = fv("gpnl", "name").trim(); if (!n) bad("名前を入力します"); if (!gpoByName(n)) guiPs(`New-GPO -Name ${q(n)}`); guiPs(`New-GPLink -Name ${q(n)} -Target ${q(dn)}`); F("gpnl").name = ""; return `GPO ${n} を作ってリンクしました`; },
  gpLinkAdd(dn) { const id = fv("gplink", "id") || gpoAll().find((g) => !linksAt(dn).some((l) => l.gpo === g.id)).id; guiPs(`New-GPLink -Guid ${id} -Target ${q(dn)}`); return "リンクしました"; },
  gpUnlink(a) { const { L, i } = linkOf(a); L.splice(i, 1); return "リンクを削除しました（GPO そのものは残っています）"; },
  gpEnf(a) { const { l } = linkOf(a); l.enf = !l.enf; return l.enf ? "強制にしました" : "強制を外しました"; },
  gpLinkEn(a) { const { l } = linkOf(a); l.en = !l.en; return l.en ? "リンクを有効にしました" : "リンクを無効にしました"; },
  gpOrder(a) { const [dn, id, d] = a.split("|"); const { L, i } = linkOf(dn + "|" + id); const j = i + +d; if (j < 0 || j >= L.length) return ""; [L[i], L[j]] = [L[j], L[i]]; return "リンクの順序を変えました"; },
  gpBlock(dn, el) { if (el.checked) S.ad.blocked[dnKey(dn)] = true; else delete S.ad.blocked[dnKey(dn)]; return el.checked ? "継承をブロックしました" : "継承のブロックを外しました"; },
  gpEditOpen(id) { S.ui.gpEdit = id; S.ui.f.gpv = {}; },
  gpEditClose() { S.ui.gpEdit = ""; },
  gpDelete(id, el) { if (el && el.dataset.armed !== "1") { el.dataset.armed = "1"; el.textContent = "本当に削除？もう一度押す"; return "__keep"; } guiPs(`Remove-GPO -Guid ${id} -Confirm:$false`); S.ui.gpSel = "gpos"; return "GPO を削除しました"; },
  gpSetTxt(a) { const [id, k] = a.split("|"); const g = S.ad.gpos[id]; const v = fv("gpv", k, ""); if (String(v).trim() === "") bad("値を入力します"); if (GSET[k].t === "num" && !/^\d+$/.test(String(v).trim())) bad("数字で入力します"); gpoSetVal(g, k, String(v).trim()); return `「${GSET[k].n}」を設定しました`; },
  gpClr(a) { const [id, k] = a.split("|"); gpoSetVal(S.ad.gpos[id], k, null); F("gpv")[k] = ""; return "未構成に戻しました"; },
  gpDrvAdd(id) { const f = F("gpd"); const path = (f.path || "").trim(); if (!uncParse(path) || !uncParse(path).share) bad("場所は \\\\FS01\\Sales のように UNC パスで入力します"); gpoAddDrive(S.ad.gpos[id], { letter: f.letter || "S:", act: f.act || "更新", path, label: (f.label || "").trim(), ilt: f.ilt || "" }); F("gpd").path = ""; F("gpd").label = ""; return "ドライブ マップを追加しました"; },
  gpDrvRm(a) { const [id, l] = a.split("|"); const g = S.ad.gpos[id]; g.drives = g.drives.filter((d) => d.letter !== l); touch(g, "u"); return "削除しました"; },
  gpFiltAdd(id) { const g = S.ad.gpos[id]; const w = principal(fv("gpfilt", "who") || "Authenticated Users"); if (!w) bad("見つかりません"); const p = g.perms.find((x) => nk(x.who) === nk(w)); if (p) p.lvl = "GpoApply"; else g.perms.push({ who: w, lvl: "GpoApply" }); g.changed = S.clock; return `${w} をセキュリティ フィルターに追加しました`; },
  gpFiltRm(a) { const [id, w] = a.split("|"); const g = S.ad.gpos[id]; g.perms = g.perms.filter((x) => !(nk(x.who) === nk(w) && x.lvl === "GpoApply")); g.changed = S.clock; return `${w} を外しました（読み取りの許可もなくなります。必要なら「委任」で読み取りを付けます）`; },
  gpDelegAdd(id) { const g = S.ad.gpos[id]; const w = principal(fv("gpdeleg", "who") || "Authenticated Users"); if (!w) bad("見つかりません"); if (!g.perms.some((x) => nk(x.who) === nk(w))) g.perms.push({ who: w, lvl: "GpoRead" }); g.changed = S.clock; return `${w} に読み取りを付けました`; },
});
const CA2 = {
  gpStatus(id, v) { const g = S.ad.gpos[id]; g.status = v; g.changed = S.clock; return "GPO の状態を変えました"; },
  gpSet(a, v) { const [id, k] = a.split("|"); gpoSetVal(S.ad.gpos[id], k, v === "" ? null : GSET[k].t === "bool" ? v === "true" : v); return `「${GSET[k].n}」を${v === "" ? "未構成にしました" : "設定しました"}`; },
};

// ---- DNS マネージャーと DHCP ----
function renderDnsMgr() {
  const Z = Object.keys(S.ad.dns.zones); const cur = Z.includes(S.ui.dnsZone) ? S.ui.dnsZone : LAB.domain;
  const fw = Z.filter((z) => !S.ad.dns.zones[z].net), rv = Z.filter((z) => S.ad.dns.zones[z].net);
  const recs = dnsRecords().filter((r) => nk(r.zone) === nk(cur));
  const hn = (r) => (r.name === nk(cur) ? "（親フォルダーと同じ）" : r.name.slice(0, -(nk(cur).length + 1)));
  return `<div class="mmcw"><ul class="atree" aria-label="DNS のゾーン"><li class="muted tl">前方参照ゾーン</li>${fw.map((z) => `<li><button type="button" class="tu${cur === z ? " cur" : ""}" data-act="dnsZone" data-arg="${z}">📒 ${z}</button></li>`).join("")}<li class="muted tl">逆引き参照ゾーン</li>${rv.length ? rv.map((z) => `<li><button type="button" class="tu${cur === z ? " cur" : ""}" data-act="dnsZone" data-arg="${z}">📒 ${z}</button></li>`).join("") : `<li class="muted tl">（まだありません）</li>`}</ul>
  <div class="amain"><h3>${esc(cur)}</h3>${tbl(["名前", "種類", "データ"], recs.map((r) => [esc(hn(r)), r.type === "SRV" ? "サービス ロケーション (SRV)" : r.type === "A" ? "ホスト (A)" : r.type === "PTR" ? "ポインター (PTR)" : r.type === "NS" ? "ネーム サーバー (NS)" : "Start of Authority (SOA)", esc(typeof r.data === "object" ? `[${r.data.pr}][${r.data.w}][${r.data.p}] ${r.data.t}.` : r.data)]))}
  <div class="card"><h4>フォワーダー（このゾーンにない名前の問い合わせ先）</h4><p>${S.ad.dns.fwd.length ? S.ad.dns.fwd.map(esc).join(", ") : "（なし：ルート ヒントを使う。演習のラボはインターネットにつながっていないので、社外の名前は引けません）"}</p></div>
  ${nt("この画面は確認用です。ゾーンやフォワーダーの追加は、DC01 のターミナルで Add-DnsServerPrimaryZone・Add-DnsServerForwarder を使います。")}</div></div>`;
}
function renderDhcpMgr() {
  const sv = Object.values(S.m).filter((m) => m.feat.DHCP);
  if (!sv.length) return nt("DHCP サーバーの役割が入ったサーバーがありません（C-2 で DC01 に入れます）。", "warn");
  return sv.map((d) => { const auth = S.dhcp.auth.some((a) => nk(a.dns) === nk(fqdnOf(d))); const scs = Object.values(S.dhcp.scopes).filter((s) => s.server === d.id); return `<div class="card"><h4>🖧 ${esc(fqdnOf(d))} ${auth ? pill("AD で承認済み", "ok") : pill("未承認（アドレスを配らない）", "ng")}</h4>${tbl(["スコープ", "名前", "範囲", "状態"], scs.map((s) => [`[${s.id}]`, esc(s.name), `${s.start} 〜 ${s.end}`, s.state === "Active" ? "有効" : "無効"]), { empty: "スコープはありません。" })}${scs.map((s) => { const o = { ...S.dhcp.sopt, ...s.opt }; return `<h5>[${s.id}] のオプション</h5>${tbl(["オプション", "値"], [["003 ルーター", esc(o.router || "")], ["006 DNS サーバー", esc((o.dns || []).join(", "))], ["015 DNS ドメイン名", esc(o.domain || "")]])}<h5>アドレスのリース</h5>${tbl(["IP アドレス", "名前", "MAC アドレス"], Object.entries(s.leases).map(([mac, l]) => [l.ip, esc(l.host), mac]), { empty: "リースはまだありません。" })}`; }).join("")}</div>`; }).join("") + nt("この画面は確認用です。設定は DC01 のターミナルで Add-DhcpServerv4Scope などを使います。");
}
Object.assign(CA_TOOLS, { dnsZone(a) { S.ui.dnsZone = a; } });
