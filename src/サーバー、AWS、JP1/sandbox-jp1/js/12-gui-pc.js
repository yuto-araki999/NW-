// ===== 運用 PC（Windows）：インストーラー・hosts・JP1/AJS3 - View・JP1/IM - View =====
const F = (k) => { const f = (S.ui.f = S.ui.f || {}); return (f[k] = f[k] || {}); };
const fv = (form, key, def = "") => (F(form)[key] ?? def);
const inF = (form, key, label, o = {}) => `<label class="fld${o.cls ? " " + o.cls : ""}"><span>${label}</span><input data-f="${form}.${key}" value="${esc(fv(form, key, o.def ?? ""))}" placeholder="${esc(o.ph || "")}" type="${o.type || "text"}" autocomplete="off" autocapitalize="off" spellcheck="false"${o.id ? ` id="${o.id}"` : ""}></label>`;
const selF = (form, key, label, opts, o = {}) => `<label class="fld${o.cls ? " " + o.cls : ""}"><span>${label}</span><select data-f="${form}.${key}">${opts.map((x) => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}"${String(fv(form, key, o.def ?? (Array.isArray(opts[0]) ? opts[0][0] : opts[0]))) === String(v) ? " selected" : ""}>${esc(l)}</option>`; }).join("")}</select></label>`;
const chkF = (form, key, label, o = {}) => `<label class="chk"><input type="checkbox" data-f="${form}.${key}"${fv(form, key, o.def ?? false) ? " checked" : ""}><span>${label}</span></label>`;
const arrF = (form, key, val, label) => `<label class="chk"><input type="checkbox" data-farr="${form}.${key}" value="${esc(val)}"${(fv(form, key, []) || []).includes(val) ? " checked" : ""}><span>${esc(label)}</span></label>`;
const b = (act, label, o = {}) => `<button type="button" class="btn${o.pri ? " pri" : ""}${o.sm ? " sm" : ""}${o.ghost ? " ghost" : ""}${o.danger ? " danger" : ""}" data-act="${act}"${o.arg != null ? ` data-arg="${esc(o.arg)}"` : ""}${o.dis ? " disabled" : ""}>${label}</button>`;
const pill = (t, k = "") => `<span class="pill ${k}">${esc(t)}</span>`;
const nt = (t, k = "info") => `<p class="note ${k}">${t}</p>`;
const stCls = (st) => ({ 正常終了: "s-ok", 実行中: "s-run", 異常検出終了: "s-ng", 起動失敗: "s-ng", 強制終了: "s-ng", 警告検出終了: "s-warn", 保留中: "s-hold", 開始時刻待ち: "s-wait", 未実行終了: "s-skip", 先行終了待ち: "s-wait", 実行待ち: "s-wait", 未登録: "s-none", 未計画: "s-none" }[st] || "s-wait");
const sevCls = (s) => (["Emergency", "Alert", "Critical", "Error"].includes(s) ? "v-ng" : s === "Warning" ? "v-warn" : "v-info");
function tbl(head, rows, o = {}) { return `<div class="scroll"><table class="tt${o.cls ? " " + o.cls : ""}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.length ? rows.map((r) => (typeof r === "string" ? r : `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)).join("") : `<tr><td colspan="${head.length}" class="muted">${o.empty || "（ありません）"}</td></tr>`}</tbody></table></div>`; }

// ---- デスクトップ ----
const PCAPPS = [["desk", "デスクトップ"], ["inst", "プログラムのインストール"], ["hosts", "hosts ファイル"], ["aview", "JP1/AJS3 - View"], ["iview", "JP1/IM - View"]];
function renderPc() {
  const app = S.ui.app || "desk";
  const nav = `<nav class="pcnav" aria-label="運用 PC のアプリ">${PCAPPS.map(([k, l]) => `<button type="button" class="${app === k ? "cur" : ""}" data-act="pcapp" data-arg="${k}" aria-pressed="${app === k}">${l}${(k === "aview" && !S.pc.apps.aview) || (k === "iview" && !S.pc.apps.iview) ? " <small>（未インストール）</small>" : ""}</button>`).join("")}</nav>`;
  const body = { desk: pcDesk, inst: pcInst, hosts: pcHostsEd, aview: renderAview, iview: renderIview }[app]();
  return `<div class="pc"><div class="pcbar"><b>opepc01</b><span>Windows 11（運用端末・10.10.20.100）</span><span class="sp"></span><span class="muted">ログオン: LAB\\operator</span></div><div class="pcmain">${nav}<div class="pcbody">${body}</div></div></div>`;
}
function pcDesk() {
  return `<h2>運用端末 opepc01</h2><p>オペレーターが使う Windows の PC です。JP1 の画面（View）をここに入れて、サーバーにはネットワーク越しに接続します。</p>
  ${tbl(["アプリ", "状態", "接続先とポート"], [["JP1/AJS3 - View", S.pc.apps.aview ? pill("インストール済み " + S.pc.apps.aview, "ok") : pill("未インストール", "mute"), "JP1/AJS3 - Manager の 20244/tcp（jp1ajs2monitor）"], ["JP1/IM - View", S.pc.apps.iview ? pill("インストール済み " + S.pc.apps.iview, "ok") : pill("未インストール", "mute"), "JP1/IM - Manager の 20115/tcp（イベントコンソール）、20702/tcp（IM 構成管理）"], ["Web ブラウザー", pill("使えます", "ok"), "統合オペレーション・ビューアー 20703、PFM - Web Console 20358、NNMi 80"]])}
  ${nt("ブラウザーは上の「ブラウザ」タブで開きます。名前で接続するときは、この PC の名前解決（hosts ファイル → DNS）が使われます。")}`;
}
function pcInst() {
  const L = [["aview", "JP1/Automatic Job Management System 3 - View", "13-50"], ["iview", "JP1/Integrated Management 3 - View", "13-00"]];
  return `<h2>日立統合インストーラー（演習用）</h2><p>インストールする製品を選びます。View は Windows の PC にだけ入れる製品で、JP1/Base は不要です。</p>
  <div class="card">${L.map(([k, n, v]) => S.pc.apps[k] ? `<p>✓ ${n} ${v}（インストール済み）</p>` : arrF("pcinst", "sel", k, `${n} ${v}`)).join("")}<p>${b("pcInstall", "インストール", { pri: true })}</p></div>`;
}
function pcHostsEd() {
  return `<h2>hosts ファイル</h2><p class="muted">C:\\Windows\\System32\\drivers\\etc\\hosts（管理者として編集）。DNS で名前を引けるなら書かなくても構いません。</p><div class="card"><label class="fld"><span>内容</span><textarea data-f="pchosts.text" rows="10" spellcheck="false">${esc(fv("pchosts", "text", S.pc.hosts))}</textarea></label><p>${b("pcHostsSave", "保存", { pri: true })} <span class="muted">名前解決のテスト：</span>${inF("pcres", "name", "", { ph: "jp1mgr01", cls: "inline" })}${b("pcResolve", "名前を引く", { sm: true })}</p>${S.ui.resolveMsg ? `<p class="code">${esc(S.ui.resolveMsg)}</p>` : ""}</div>`;
}

// ---- JP1/AJS3 - View ----
function aviewLogin(user, pw, host) {
  host = (host || "").trim(); if (!host) throw new Error("接続ホスト名を入力します");
  const c = pcConnect(host, 20244); if (!c.ok) throw new Error(`接続先ホスト ${host} に接続できません。（${c.e}）`);
  const m = c.dst; const a = J(m).ajs; if (!a || !a.run) throw new Error("接続先で JP1/AJS3 - Manager が起動していません");
  const lg = jp1Login(m, user, pw); if (!lg.ok) throw new Error(lg.e);
  const lv = levelsOf(lg.auth, lg.user).filter((l) => l.startsWith("JP1_AJS_")); if (!lv.length) throw new Error(`JP1 ユーザー ${lg.user} に JP1/AJS3 の権限（JP1_AJS_Admin など）がありません（認証サーバの JP1_UserLevel と jbsaclreload）`);
  const um = mapUser(m, lg.user, hn(m)); if (!um.ok) throw new Error(`マネージャー ${hn(m)} で ${um.e}（jp1BsUmap.conf と jbsmkumap）`);
  S.pc.aview = { user: lg.user, host: hn(m), lv, sel: "/", tab: "def" }; S.track.aviewLogin = (S.track.aviewLogin || 0) + 1;
}
const canDef = () => S.pc.aview && S.pc.aview.lv.some((l) => /Admin|Manager|User/.test(l));
const canOp = () => S.pc.aview && S.pc.aview.lv.some((l) => /Admin|Manager|User|Operator/.test(l));
function aviewAlive() { const v = S.pc.aview; if (!v) return false; const c = pcConnect(v.host, 20244); return c.ok && J(c.dst).ajs && J(c.dst).ajs.run; }
function renderAview() {
  if (!S.pc.apps.aview) return `<h2>JP1/AJS3 - View</h2>${nt("まだインストールされていません。「プログラムのインストール」で入れます。", "warn")}`;
  const v = S.pc.aview;
  if (!v) return `<div class="win"><div class="winh">JP1/AJS3 - View ログイン</div><div class="winb login">${inF("alog", "user", "JP1 ユーザー名", { ph: "jp1admin" })}${inF("alog", "pw", "パスワード", { type: "password" })}${inF("alog", "host", "接続ホスト名", { ph: "jp1mgr01" })}<p>${b("aviewLogin", "ログイン", { pri: true })}</p>${S.ui.alogErr ? nt(esc(S.ui.alogErr), "warn") : ""}</div></div>`;
  if (!aviewAlive()) return `<div class="win"><div class="winh">JP1/AJS3 - View</div><div class="winb">${nt(`マネージャー ${v.host} との接続が切れました（JP1/AJS3 の停止、ネットワーク、ファイアウォールを確認します）。`, "warn")}${b("aviewLogout", "ログイン画面に戻る")}</div></div>`;
  const a = AJS();
  const tree = (p, depth) => { const u = a.units[p]; const kids = Object.keys(a.units).filter((k) => k !== p && parentOf(k) === p).sort(); return `<li><button type="button" class="tu${v.sel === p ? " cur" : ""}" data-act="aSel" data-arg="${esc(p)}"><i class="ic ${u.ty === "g" ? "ig" : "in"}"></i>${esc(p === "/" ? "AJSROOT1" : u.name)}${u.ty === "n" ? ` <span class="dot ${stCls(netStatus(p))}" title="${netStatus(p)}"></span>` : ""}</button>${kids.length ? `<ul>${kids.map((k) => tree(k, depth + 1)).join("")}</ul>` : ""}</li>`; };
  const u = a.units[v.sel] || a.units["/"]; if (!a.units[v.sel]) v.sel = "/";
  let main = "";
  if (S.ui.atop === "daily") main = aviewDaily();
  else if (u.ty === "g") main = aviewGroup(v.sel, u);
  else main = aviewNet(v.sel, u);
  return `<div class="win"><div class="winh">JP1/AJS3 - View　接続先: ${esc(v.host)}　ユーザー: ${esc(v.user)}（${esc(v.lv.join(","))}）<span class="sp"></span>${b("aTop", S.ui.atop === "daily" ? "ジョブ定義に戻る" : "日次スケジュール", { sm: true, arg: S.ui.atop === "daily" ? "" : "daily" })}${b("aviewLogout", "ログアウト", { sm: true, ghost: true })}</div><div class="ajsw"><ul class="atree" aria-label="ユニットのツリー">${tree("/", 0)}</ul><div class="amain">${main}</div></div></div>`;
}
function aviewGroup(p, u) {
  const a = AJS(); const kids = Object.keys(a.units).filter((k) => k !== p && parentOf(k) === p).sort();
  const cal = u.cal;
  return `<h3>ジョブグループ ${esc(p === "/" ? "AJSROOT1（スケジューラーサービス）" : p)}</h3>
  ${tbl(["ユニット", "種類", "状態", "次回の予定"], kids.map((k) => { const x = a.units[k]; const g = gensOf(k).find((q) => q.st === "開始時刻待ち"); return [`<button type="button" class="link" data-act="aSel" data-arg="${esc(k)}">${esc(x.name)}</button>`, x.ty === "g" ? "ジョブグループ" : "ルートジョブネット", x.ty === "n" ? `<span class="st ${stCls(netStatus(k))}">${netStatus(k)}</span>` : "", g ? fmtT(g.at, { sec: false }) : ""]; }), { empty: "（ユニットはありません。下から作成します）" })}
  ${canDef() ? `<details class="card" open><summary>新規作成</summary><div class="row">${selF("anew", "ty", "種類", [["g", "ジョブグループ"], ["n", "ジョブネット"]])}${inF("anew", "name", "ユニット名", { ph: p === "/" ? "営業" : "日次売上" })}${inF("anew", "cmt", "コメント")}</div><p>${b("aNewUnit", "作成", { pri: true })}</p></details>` : nt("この JP1 ユーザーには定義の権限がありません（参照のみ）。")}
  ${p !== "/" && canDef() ? `<details class="card"${cal ? " open" : ""}><summary>カレンダー（このジョブグループの運用日・休業日）</summary><p class="muted">下位のジョブネットのスケジュールは、このカレンダーの「運用日」を基準に決まります。チェックした曜日が運用日です。</p><div class="row wk">${DAYJ.map((d, i) => `<label class="chk"><input type="checkbox" data-f="acal.w${i}"${fv("acal", "w" + i, cal ? cal.week[i] !== false : true) ? " checked" : ""}><span>${d}</span></label>`).join("")}</div>${inF("acal", "off", "休業日にする日付（, 区切り）", { ph: "2026-12-31,2027-01-01", def: cal ? (cal.off || []).join(",") : "" })}<p>${b("aSaveCal", "カレンダーを保存", { pri: true, arg: p })} ${cal ? b("aClearCal", "カレンダーを使わない", { arg: p, sm: true }) : ""}</p></details>` : ""}
  ${p !== "/" && canDef() ? `<p>${b("aDelUnit", "このジョブグループを削除", { danger: true, sm: true, arg: p })}</p>` : ""}`;
}
function netDiagram(u, g) {
  const jobs = u.jobs; if (!jobs.length) return `<p class="muted">（ジョブはまだありません）</p>`;
  const depth = {}; const dep = (n, seen = new Set()) => { if (depth[n] != null) return depth[n]; if (seen.has(n)) return 0; seen.add(n); const j = jobs.find((q) => q.name === n); const ps = (j && j.prev) || []; depth[n] = ps.length ? Math.max(...ps.map((p) => dep(p, seen) + 1)) : 0; return depth[n]; };
  jobs.forEach((j) => dep(j.name)); const cols = Math.max(...Object.values(depth)) + 1; const byCol = Array.from({ length: cols }, () => []); jobs.forEach((j) => byCol[depth[j.name]].push(j));
  const W = 160, H = 64, GX = 46, GY = 22; const rows = Math.max(...byCol.map((c) => c.length)); const pos = {};
  byCol.forEach((c, ci) => c.forEach((j, ri) => (pos[j.name] = { x: 10 + ci * (W + GX), y: 10 + ri * (H + GY) })));
  const w = 20 + cols * (W + GX) - GX, h = 20 + rows * (H + GY) - GY;
  let svg = `<svg class="jsvg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="ジョブネットの流れ"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="ahd"/></marker></defs>`;
  for (const j of jobs) for (const p of j.prev || []) { if (!pos[p]) continue; const a = pos[p], c = pos[j.name]; svg += `<line x1="${a.x + W}" y1="${a.y + H / 2}" x2="${c.x - 2}" y2="${c.y + H / 2}" class="jl${j.ty === "ruj" ? " rec" : ""}" marker-end="url(#ah)"/>`; }
  for (const j of jobs) { const p = pos[j.name]; const st = g && g.jobs[j.name] ? g.jobs[j.name].st : ""; svg += `<g class="jb ${st ? stCls(st) : ""}${j.ty === "ruj" ? " rj" : ""}" data-act="aJob" data-arg="${esc(j.name)}" tabindex="0" role="button" aria-label="${esc(j.name)} ${st}"><rect x="${p.x}" y="${p.y}" width="${W}" height="${H}" rx="8"/><text x="${p.x + 10}" y="${p.y + 20}" class="jt1">${esc(j.name)}</text><text x="${p.x + 10}" y="${p.y + 38}" class="jt2">${esc(JTYPE[j.ty])}</text><text x="${p.x + 10}" y="${p.y + 54}" class="jt2">${esc(st || (j.agent || u.agent || "@SYSTEM"))}</text></g>`; }
  return `<div class="scroll jwrap">${svg}</svg></div>`;
}
function aviewNet(p, u) {
  const v = S.pc.aview; const tab = v.tab || "def"; const a = AJS(); const reg = a.reg[p];
  const gs = gensOf(p); const g = v.gen ? gs.find((q) => q.gid === v.gen) || curGen(p) : curGen(p);
  const tabs = [["def", "定義（ジョブネットエディター）"], ["sched", "スケジュール"], ["mon", "監視（ジョブネットモニター）"]];
  const ops = canOp() ? `<div class="aops">${reg ? `${pill(reg.mode === "plan" ? "計画実行で登録中" : "即時実行で登録", "ok")} ${b("aLeave", "登録解除", { sm: true, arg: p })}` : `${b("aEntry", "実行登録（即時実行）", { pri: true, sm: true, arg: "now" })} ${b("aEntry", "実行登録（計画実行）", { sm: true, arg: "plan" })}`} ${b("aHold", "保留", { sm: true, arg: "1" })} ${b("aHold", "保留解除", { sm: true, arg: "0" })} ${b("aKill", "強制終了", { sm: true, danger: true })} ${b("aRerun", "再実行（異常終了したジョブから）", { sm: true })}</div>` : "";
  let body = "";
  if (tab === "def") body = aviewDef(p, u);
  if (tab === "sched") body = aviewSched(p, u);
  if (tab === "mon") body = aviewMon(p, u, g, gs);
  return `<h3>ルートジョブネット ${esc(p)} <span class="st ${stCls(netStatus(p))}">${netStatus(p)}</span></h3>${ops}<div class="ptabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" aria-selected="${tab === k}" data-act="aTab" data-arg="${k}">${l}</button>`).join("")}</div>${body}`;
}
function agentOpts(u) { const a = AJS(); return [["", u ? `（ジョブネットの既定：${u.agent || "@SYSTEM"}）` : "@SYSTEM"], ...Object.keys(a.agents).map((n) => [n, `${n}（${a.agents[n].host}）`])]; }
function aviewDef(p, u) {
  const ed = S.ui.ajob; const editing = ed && ed.net === p;
  const job = editing && ed.name ? u.jobs.find((j) => j.name === ed.name) : null;
  if (editing && !F("ajf")._init) { Object.assign(F("ajf"), job ? { ...clone(job), prev: (job.prev || []).slice() } : { ty: "uj", name: "", agent: "", script: "", params: "", user: "", warnTh: "", errTh: "", prev: u.jobs.length ? [u.jobs[u.jobs.length - 1].name] : [], file: "" }); F("ajf")._init = true; }
  const f = F("ajf");
  const form = editing ? `<div class="card"><h4>${job ? `ジョブ ${esc(job.name)} の定義` : "ジョブを追加"}</h4><div class="row">${selF("ajf", "ty", "種類", Object.entries(JTYPE))}${inF("ajf", "name", "ユニット名", { ph: "extract" })}${selF("ajf", "agent", "実行エージェント", agentOpts(u))}</div>
    ${f.ty === "flwj" ? `<div class="row">${inF("ajf", "file", "監視するファイル（実行先のパス）", { ph: "/data/in/sales.csv" })}</div><p class="muted">ファイルが作られるまで「実行中」で待ち、作られたら正常終了します。</p>` : f.ty === "evsj" ? `<div class="row">${inF("ajf", "evid", "イベント ID（16 進）", { ph: "00000201" })}${selF("ajf", "evsev", "重大度", ["Information", "Warning", "Error"])}${inF("ajf", "evmsg", "メッセージ")}</div>` : `<div class="row">${inF("ajf", "script", "スクリプトファイル名（実行先のフルパス）", { ph: "/opt/batch/extract.sh" })}${inF("ajf", "params", "パラメーター")}${inF("ajf", "user", "実行ユーザー（空ならマッピング先）", { ph: "" })}</div><div class="row">${inF("ajf", "warnTh", "警告しきい値（この値を超えたら警告）", { ph: "なし" })}${inF("ajf", "errTh", "異常しきい値（この値を超えたら異常）", { ph: "0" })}</div>`}
    <fieldset class="multi"><legend>先行ジョブ（このジョブの前に終わっているジョブ）</legend>${u.jobs.filter((j) => !job || j.name !== job.name).map((j) => arrF("ajf", "prev", j.name, j.name)).join("") || '<span class="muted">（なし）</span>'}</fieldset>
    ${f.ty === "ruj" ? nt("リカバリージョブは、先行ジョブが異常終了したときだけ実行されます。正常に終わったときは「未実行終了」になります。") : ""}
    <p>${b("aJobSave", "保存", { pri: true })} ${b("aJobCancel", "キャンセル")} ${job ? b("aJobDel", "このジョブを削除", { danger: true }) : ""}</p></div>` : "";
  return `${netDiagram(u, null)}
  ${canDef() ? `<p>${b("aJobNew", "＋ ジョブを追加", { pri: !editing })} <span class="muted">図のジョブを押すと定義を開きます。</span></p>` : ""}${form}
  ${tbl(["ジョブ", "種類", "実行エージェント", "内容", "先行"], u.jobs.map((j) => [`<button type="button" class="link" data-act="aJob" data-arg="${esc(j.name)}">${esc(j.name)}</button>`, JTYPE[j.ty], esc(j.agent || `（既定 ${u.agent || "@SYSTEM"}）`), `<code>${esc(j.ty === "flwj" ? "監視: " + j.file : j.ty === "evsj" ? "イベント " + (j.evid || "") : j.script + (j.params ? " " + j.params : ""))}</code>`, esc((j.prev || []).join(", "))]))}
  ${canDef() ? `<details class="card"><summary>ジョブネットの属性</summary><div class="row">${selF("anet", "agent", "既定の実行エージェント", [["", "@SYSTEM（マネージャー）"], ...Object.keys(AJS().agents).filter((n) => n !== "@SYSTEM").map((n) => [n, n])], { def: u.agent })}${inF("anet", "keep", "保存世代数", { def: u.keep || 5 })}${inF("anet", "cmt", "コメント", { def: u.cmt })}</div><p>${b("aNetSave", "保存", { pri: true })} ${b("aDelUnit", "このジョブネットを削除", { danger: true, sm: true, arg: p })}</p></details>` : ""}`;
}
function aviewSched(p, u) {
  const sc = u.sched || {}; const cal = groupCal(p);
  const nx = u.sched ? nextRun(u, p, S.clock) : null; const L = []; if (u.sched) { let t = S.clock; for (let i = 0; i < 6; i++) { const n = nextRun(u, p, t); if (!n) break; L.push(n); t = n + 60000; } }
  return `<div class="card"><h4>スケジュール定義</h4><div class="row">${inF("asch", "date", "開始日", { type: "date", def: sc.date || fmtT(S.clock, { date: true }).replace(/\//g, "-") })}${inF("asch", "time", "開始時刻", { type: "time", def: sc.time || "22:00" })}${selF("asch", "cyc", "処理サイクル", [["day", "1 日ごと"], ["week", "1 週ごと"], ["month", "1 か月ごと"], ["none", "1 回だけ"]], { def: sc.cyc || "day" })}${selF("asch", "hol", "休業日の扱い", [["skip", "休業日は実行しない"], ["before", "前の運用日に振り替える"], ["after", "次の運用日に振り替える"], ["ignore", "休業日でも実行する"]], { def: sc.hol || "skip" })}</div>
  <p>${canDef() ? b("aSchSave", "スケジュールを保存", { pri: true }) : ""} ${u.sched && canDef() ? b("aSchDel", "スケジュールを削除", { sm: true }) : ""}</p>
  <p class="muted">使うカレンダー：${cal ? `上位ジョブグループのカレンダー（運用日: ${DAYJ.filter((d, i) => cal.week[i] !== false).join("・")}${(cal.off || []).length ? "、休業日の指定 " + cal.off.join(", ") : ""}）` : "なし（毎日が運用日）"}</p></div>
  <div class="card"><h4>この先の実行予定（シミュレーション）</h4>${L.length ? `<ul class="plain">${L.map((t) => `<li>${fmtT(t, { sec: false })}（${DAYJ[jst(t).wd]}）</li>`).join("")}</ul>` : '<p class="muted">（スケジュールが定義されていません）</p>'}${nt("スケジュールを定義しただけでは実行されません。「実行登録（計画実行）」をすると、予定の時刻に自動で始まります。")}</div>`;
}
function aviewMon(p, u, g, gs) {
  const v = S.pc.aview; const sel = S.ui.amonJob;
  const jj = g && sel && g.jobs[sel];
  return `<div class="row gens">${gs.length ? `<label class="fld inline"><span>世代</span><select data-act2="aGen">${gs.slice().reverse().map((x) => `<option value="${x.gid}"${g && g.gid === x.gid ? " selected" : ""}>${x.gid}  ${x.st}  ${fmtT(x.start || x.at, { sec: false })}</option>`).join("")}</select></label>` : '<p class="muted">まだ実行されていません（実行登録します）。</p>'}</div>
  ${g ? `<p>${g.gid}：<span class="st ${stCls(g.st)}">${g.st}</span>　予定 ${fmtT(g.at, { sec: false })}　開始 ${g.start ? fmtT(g.start) : "--"}　終了 ${g.end ? fmtT(g.end) : "--"}${g.hold ? "　" + pill("保留", "warn") : ""}${g.rerun ? "　（再実行 " + g.rerun + " 回）" : ""}</p>` : ""}
  ${netDiagram(u, g)}
  <div class="legend">${["実行中", "正常終了", "警告検出終了", "異常検出終了", "起動失敗", "未実行終了", "先行終了待ち"].map((s) => `<span class="st ${stCls(s)}">${s}</span>`).join("")}</div>
  ${jj ? `<div class="card"><h4>実行結果詳細：${esc(sel)}</h4>${tbl(["項目", "値"], [["状態", `<span class="st ${stCls(jj.st)}">${jj.st}</span>`], ["実行ホスト", esc(jj.host || "--")], ["OS ユーザー", esc(jj.os || "--")], ["開始・終了", `${jj.start ? fmtT(jj.start) : "--"} 〜 ${jj.end ? fmtT(jj.end) : "--"}`], ["戻り値", jj.rc == null ? "--" : String(jj.rc)], ["メッセージ", esc(jj.msg || "")]])}${jj.out ? `<p class="muted">標準出力</p><pre class="code">${esc(jj.out)}</pre>` : ""}${jj.err ? `<p class="muted">標準エラー出力</p><pre class="code">${esc(jj.err)}</pre>` : ""}
  ${canOp() && JST_DONE.includes(g.st) ? `<p>${b("aRerunFrom", "このジョブから再実行", { sm: true, arg: sel })}</p>` : ""}</div>` : g ? '<p class="muted">図のジョブを押すと、実行結果の詳細を表示します。</p>' : ""}`;
}
function aviewDaily() {
  const a = AJS(); const day = S.ui.aday || dayKey(S.clock);
  const rows = a.gens.filter((g) => dayKey(g.start || g.at) === day).sort((x, y) => (x.start || x.at) - (y.start || y.at));
  return `<h3>日次スケジュール</h3><div class="row">${b("aDay", "← 前日", { sm: true, arg: "-1" })}<b class="dayk">${day}（${DAYJ[new Date(day + "T12:00:00+09:00").getUTCDay()]}）</b>${b("aDay", "翌日 →", { sm: true, arg: "1" })}${b("aDay", "今日", { sm: true, arg: "0" })}</div>
  ${tbl(["ルートジョブネット", "予定", "開始", "終了", "状態"], rows.map((g) => [`<button type="button" class="link" data-act="aSelMon" data-arg="${esc(g.path)}|${g.gid}">${esc(g.path)}</button>`, fmtT(g.at, { time: true, sec: false }), g.start ? fmtT(g.start, { time: true }) : "--", g.end ? fmtT(g.end, { time: true }) : "--", `<span class="st ${stCls(g.st)}">${g.st}</span>`]), { empty: "（この日の予定・実績はありません）" })}`;
}

// ---- JP1/IM - View ----
function iviewLogin(user, pw, host) {
  host = (host || "").trim(); if (!host) throw new Error("接続ホスト名を入力します");
  const c = pcConnect(host, 20115); if (!c.ok) throw new Error(`接続先ホスト ${host} に接続できません（${c.e}）`);
  const m = c.dst; const i = J(m).im; if (!i || !i.run) throw new Error("接続先で JP1/IM - Manager が起動していません");
  const lg = jp1Login(m, user, pw); if (!lg.ok) throw new Error(lg.e);
  const lv = levelsOf(lg.auth, lg.user).filter((l) => l.startsWith("JP1_Console_")); if (!lv.length) throw new Error(`JP1 ユーザー ${lg.user} に JP1/IM の権限（JP1_Console_Admin など）がありません`);
  S.pc.iview = { user: lg.user, host: hn(m), lv, tab: "ev", filt: "imp" }; S.track.iviewLogin = (S.track.iviewLogin || 0) + 1;
}
function iviewAlive() { const v = S.pc.iview; if (!v) return false; const c = pcConnect(v.host, 20115); return c.ok && J(c.dst).im && J(c.dst).im.run; }
function renderIview() {
  if (!S.pc.apps.iview) return `<h2>JP1/IM - View</h2>${nt("まだインストールされていません。「プログラムのインストール」で入れます。", "warn")}`;
  const v = S.pc.iview;
  if (!v) return `<div class="win"><div class="winh">JP1/IM - View ログイン</div><div class="winb login">${inF("ilog", "user", "ユーザー名", { ph: "jp1admin" })}${inF("ilog", "pw", "パスワード", { type: "password" })}${inF("ilog", "host", "接続ホスト", { ph: "jp1mgr01" })}<p>${b("iviewLogin", "ログイン", { pri: true })}</p>${S.ui.ilogErr ? nt(esc(S.ui.ilogErr), "warn") : ""}</div></div>`;
  if (!iviewAlive()) return `<div class="win"><div class="winh">JP1/IM - View</div><div class="winb">${nt(`マネージャー ${v.host} との接続が切れました。`, "warn")}${b("iviewLogout", "ログイン画面に戻る")}</div></div>`;
  const tabs = [["ev", "イベントコンソール"], ["act", "自動アクション"], ["cf", "IM 構成管理"]];
  const body = v.tab === "act" ? iviewAct() : v.tab === "cf" ? iviewCf() : iviewEv();
  return `<div class="win"><div class="winh">JP1/IM - View　接続先: ${esc(v.host)}　ユーザー: ${esc(v.user)}（${esc(v.lv.join(","))}）<span class="sp"></span>${b("iviewLogout", "ログアウト", { sm: true, ghost: true })}</div><div class="winb"><div class="ptabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" aria-selected="${v.tab === k}" data-act="iTab" data-arg="${k}">${l}</button>`).join("")}</div>${body}</div></div>`;
}
function evRows(L, selSeq, act) { return L.map((e) => `<tr class="${sevCls(e.sev)}${selSeq === e.seq ? " sel" : ""}"><td><span class="sev ${sevCls(e.sev)}">${SEVJ[e.sev] || e.sev}</span></td><td class="nw">${fmtT(e.arv)}</td><td>${esc(e.host)}</td><td><code>${e.id}</code></td><td><button type="button" class="link msg" data-act="${act}" data-arg="${e.seq}">${esc(e.msg)}</button></td><td class="nw">${esc(e.st)}</td></tr>`); }
function iviewEv() {
  const v = S.pc.iview; const m = MGR(); const all = J(m).base.evdb.slice().reverse();
  const L = v.filt === "imp" ? all.filter((e) => SEVS.indexOf(e.sev) <= 4) : all;
  const sel = all.find((e) => e.seq === v.evSel);
  const unres = all.filter((e) => SEVS.indexOf(e.sev) <= 4 && e.st === "未対処").length;
  return `<div class="row">${b("iFilt", "重要イベント", { sm: true, pri: v.filt === "imp", arg: "imp" })}${b("iFilt", "すべてのイベント", { sm: true, pri: v.filt !== "imp", arg: "all" })}<span class="muted">未対処の重要イベント：${unres} 件（マネージャー ${hn(m)} のイベント DB）</span></div>
  ${tbl(["重大度", "登録時刻", "登録ホスト名", "イベント ID", "メッセージ", "対処状況"], evRows(L.slice(0, 60), v.evSel, "iEv"), { cls: "evt", empty: "（イベントはありません）" })}
  ${sel ? `<div class="card"><h4>イベント詳細（通番 ${sel.seq}）</h4>${tbl(["属性", "値"], [["重大度", SEVJ[sel.sev] + "（" + sel.sev + "）"], ["登録ホスト名", esc(sel.host) + (sel.fwdFrom ? `（${esc(sel.fwdFrom)} から転送）` : "")], ["発生時刻", fmtT(sel.at)], ["イベント ID", sel.id], ["プロダクト名", esc(sel.prod)], ["メッセージ", esc(sel.msg)], ["対処状況", esc(sel.st)]])}<p>${["処理中", "保留", "処理済み", "未対処"].map((s) => b("iEvSt", s + "にする", { sm: true, arg: s })).join(" ")}</p></div>` : '<p class="muted">メッセージを押すと詳細を表示し、対処状況を変更できます。</p>'}`;
}
function iviewAct() {
  const i = IM(); const f = F("iact");
  return `<p class="muted">条件に合う JP1 イベントがマネージャーに届いたら、指定したホストでコマンドを自動で実行します。コマンドの中では $EVHOST・$EVMSG・$EVID・$EVSEV が使えます。</p>
  ${tbl(["有効", "名前", "条件", "実行ホスト", "コマンド", ""], i.actions.map((a, ix) => [`<input type="checkbox" data-act="iActOn" data-arg="${ix}"${a.on ? " checked" : ""} aria-label="有効">`, esc(a.name), esc([a.cond.id && "ID=" + a.cond.id, a.cond.sev && a.cond.sev.length && "重大度=" + a.cond.sev.join("/"), a.cond.host && "ホスト=" + a.cond.host, a.cond.msg && "メッセージに「" + a.cond.msg + "」"].filter(Boolean).join("、") || "すべて"), esc(a.target), `<code>${esc(a.cmd)}</code>`, b("iActDel", "削除", { sm: true, danger: true, arg: ix })]), { empty: "（自動アクションはまだありません）" })}
  <details class="card" open><summary>自動アクションを追加</summary><div class="row">${inF("iact", "name", "名前", { ph: "異常時にメール" })}${inF("iact", "id", "イベント ID（空ならすべて）", { ph: "00004107" })}${inF("iact", "host", "登録ホスト（空ならすべて）")}${inF("iact", "msg", "メッセージに含む文字")}</div>
  <fieldset class="multi"><legend>重大度（選ばなければすべて）</legend>${["Emergency", "Alert", "Critical", "Error", "Warning", "Information"].map((s) => arrF("iact", "sev", s, SEVJ[s])).join("")}</fieldset>
  <div class="row">${inF("iact", "target", "実行ホスト", { ph: "jp1mgr01" })}${inF("iact", "user", "実行する JP1 ユーザー", { ph: "jp1admin" })}</div>${inF("iact", "cmd", "コマンド", { ph: 'jimmail -to ops@lab.local -s "JP1 障害 $EVHOST" -b "$EVMSG"', cls: "wide" })}<p>${b("iActAdd", "追加", { pri: true })}</p></details>
  <h4>アクション結果</h4>${tbl(["時刻", "名前", "実行ホスト", "状態", "コマンドと結果"], i.actLog.slice(0, 20).map((r) => [fmtT(r.at), esc(r.name), esc(r.host), r.st.startsWith("終了") ? (r.rc ? pill(r.st, "warn") : pill(r.st, "ok")) : pill(r.st, "ng"), `<code>${esc(r.cmd)}</code>${r.out ? `<br><span class="muted">${esc(r.out)}</span>` : ""}`]), { empty: "（まだ実行されていません）" })}`;
}
function iviewCf() {
  const i = IM(); const m = MGR();
  if (!i.cf) return nt("IM 構成管理が有効になっていません。マネージャーで jcfdbsetup -s -q → jcoimdef -cf ON → JP1/IM - Manager を再起動（jco_spmd_stop → jco_start）します。", "warn");
  const c = pcConnect(S.pc.iview.host, 20702); if (!c.ok) return nt(`IM 構成管理に接続できません（${esc(S.pc.iview.host)}:20702/tcp）：${esc(c.e)}`, "warn");
  const res = i.applied ? i.applied.res : [];
  return `<p class="muted">JP1 の「システムの階層」を管理します。マネージャーの下にエージェントを登録して反映すると、エージェントの JP1/Base に「マネージャーへイベントを転送する設定」が自動で入ります。</p>
  <div class="card"><h4>システム階層</h4><ul class="hier"><li><b>${hn(m)}</b>（統合マネージャー）<ul>${i.hier.map((h) => `<li>${esc(h)}（エージェント）${(() => { const r = res.find((q) => q.h === h); return r ? (r.ok ? " " + pill("反映済み", "ok") : " " + pill("失敗", "ng")) : " " + pill("未反映", "mute"); })()} ${b("iHierDel", "外す", { sm: true, ghost: true, arg: h })}</li>`).join("") || '<li class="muted">（エージェントはまだありません）</li>'}</ul></li></ul>
  <div class="row">${inF("icf", "host", "追加するホスト名", { ph: "ap01" })}${b("iHierAdd", "エージェントとして追加", { sm: true })}</div><p>${b("iApply", "システム構成を反映", { pri: true })}</p>
  ${res.filter((r) => !r.ok).map((r) => nt(esc(r.e), "warn")).join("")}${i.applied ? `<p class="muted">最終反映：${fmtT(i.applied.at)}</p>` : ""}</div>`;
}
