// ===== クライアント PC の画面（サインイン・デスクトップ・エクスプローラー）と構成図 =====
const pcM = () => M(S.pcSel || "PC01");
const ses = (m) => m.sess;
const gpSet = (m) => (m.sess && m.sess.gp ? m.sess.gp.set : {}) || {};
function pcDrives(m) {
  const L = [{ k: "C:", label: "ローカル ディスク", path: "C:\\" }];
  if (m.usbIn) L.push({ k: "E:", label: "USB ドライブ", path: "E:\\" });
  for (const [l, d] of Object.entries((m.sess && m.sess.drives) || {})) L.push({ k: l, label: `${d.label || uncParse(d.path).share} (${"\\\\" + uncParse(d.path).host})`, path: d.path, net: true });
  return L;
}
function lockScreen(m) {
  const t = jst(localTime(m)); const id = m.id; const f = F("si_" + id);
  const hideLast = m.gp.comp && m.gp.comp.set && m.gp.comp.set.noLastUser;
  const last = m.lastUser && !hideLast ? m.lastUser : "";
  if (f.user === undefined && last) f.user = last;
  const chg = S.ui.pcChange === id;
  return `<div class="lock"><div class="lk-time">${t.h}:${pad2(t.mi)}</div><div class="lk-date">${t.mo}月${t.d}日 ${DAYJ[t.wd]}曜日</div>
  <div class="signin"><div class="avatar" aria-hidden="true">👤</div>
  ${inF("si_" + id, "user", "ユーザー名", { ph: m.dom ? "CORP\\t.yamada" : ".\\localadmin" })}${inF("si_" + id, "pw", chg ? "古いパスワード" : "パスワード", { type: "password" })}
  ${chg ? `${nt("サインインする前にユーザーのパスワードを変更する必要があります。", "warn")}${inF("si_" + id, "npw", "新しいパスワード", { type: "password", ph: "Work-Pass#2026" })}${inF("si_" + id, "npw2", "パスワードの確認入力", { type: "password" })}` : ""}
  <div class="row">${b("pcSignIn", chg ? "パスワードを変更してサインイン" : "サインイン", { pri: true, arg: id })}</div>
  <p class="muted">${m.dom ? `サインイン先: ${LAB.nb}（ローカルのアカウントは .\\ を付けます）` : "このコンピューターはワークグループです（ローカルのアカウントでサインイン）"}${hideLast ? "<br>（ポリシーで、最後にサインインしたユーザー名を表示していません）" : ""}</p></div></div>`;
}
function desk(m) {
  const s = m.sess; const set = gpSet(m); const app = S.ui.pcApp || "";
  const wall = set.wallpaper ? `会社の壁紙（ポリシー）: ${set.wallpaper}` : "既定の壁紙";
  let body = "";
  if (app === "exp") body = explorer(m);
  else if (app === "set") body = `<div class="win"><div class="winh"><b>設定 &gt; 個人用設定 &gt; ロック画面</b></div><div class="winb">${Object.keys(set).length ? `<p class="org">⚠ 一部の設定は組織によって管理されています。</p>` : ""}${tbl(["項目", "いまの値"], [["スクリーン セーバー", set.ssOn ? "有効" : "（なし）"], ["待ち時間", set.ssTimeout ? `${set.ssTimeout} 秒（${Math.round(set.ssTimeout / 60)} 分）` : "（なし）"], ["再開時にサインイン画面に戻る", set.ssSecure ? "はい" : "いいえ"], ["壁紙", esc(wall)]])}</div></div>`;
  else if (PC_VIEWS[app]) body = PC_VIEWS[app](m);
  else if (app === "cpl") body = `<div class="win"><div class="winh"><b>コントロール パネル</b></div><div class="winb"><p>システムとセキュリティ / ネットワークとインターネット / ハードウェアとサウンド / プログラム / ユーザー アカウント</p><p class="muted">（演習では中身は省略しています）</p></div></div>`;
  return `<div class="desk${set.wallpaper ? " corp" : ""}"><div class="wall">🖼 ${esc(wall)}</div>
  <div class="apps">${b("pcApp", "📁 エクスプローラー", { sm: true, arg: "exp" })}${b("pcApp", "⚙ コントロール パネル", { sm: true, arg: "cpl" })}${b("pcApp", "🎨 設定（ロック画面）", { sm: true, arg: "set" })}${b("pcPs", "⌨ PowerShell", { sm: true })}${pcExtraApps(m)}${b("pcUsb", m.usbIn ? "⏏ USB メモリを抜く" : "🔌 USB メモリを挿す", { sm: true })}${b("pcSignOut", "サインアウト", { sm: true })}${b("pcRestart", "再起動", { sm: true })}</div>
  ${body}
  <div class="taskbar"><span>👤 ${esc(sessName(m))}${s.local ? "（ローカル アカウント）" : ""}${s.admin ? "・管理者" : ""}</span><span class="sp"></span><span>${fmtT(localTime(m), { time: true, sec: false })}</span></div></div>`;
}
function explorer(m) {
  const p = S.ui.pcPath || ""; let list = "";
  if (!p) list = `<div class="drv">${pcDrives(m).map((d) => `<button type="button" class="dv" data-act="pcNav" data-arg="${esc(d.path)}"><span aria-hidden="true">${d.net ? "🗄" : d.k === "E:" ? "💾" : "💽"}</span><b>${esc(d.label)} (${d.k})</b>${d.net ? `<small>${esc(d.path)}</small>` : ""}</button>`).join("")}</div>`;
  else {
    let srv = m, key = p;
    if (p.startsWith("\\\\")) { const r = shareAccess(m, p, false); if (r.ok && r.list) list = `<div class="drv">${r.list.map((s) => `<button type="button" class="dv" data-act="pcNav" data-arg="${esc(s.nav || "\\\\" + uncParse(p).host + "\\" + s.name)}">${s.nav ? "📁" : "🗂"} <b>${esc(s.name)}</b></button>`).join("") || "<p class='muted'>共有フォルダーはありません。</p>"}</div>`; else if (r.ok) { srv = r.srv; key = r.path; } else list = nt(esc(r.msg).replace(/\n/g, "<br>"), "warn"); }
    if (!list) { const L = listDir(srv, key); list = (L.length ? tbl(["名前", "種類", "更新日時"], L.map((k) => [esc(k.slice(k.lastIndexOf("\\") + 1)), srv.fs[k].t === "d" ? "ファイル フォルダー" : "テキスト ドキュメント", fmtT(srv.fs[k].mt || S.clock, { sec: false })])) : `<p class="muted">このフォルダーは空です。</p>`) + `<div class="row">${b("pcNewFile", "📄 新しいテキスト ドキュメントを作る", { sm: true })}</div>` + explorerExtra(m, p); }
  }
  return `<div class="win"><div class="winh"><b>エクスプローラー</b></div><div class="winb"><form class="addr" data-addr="1"><button type="button" class="btn sm" data-act="pcNav" data-arg="">PC</button><input data-f="exp.path" value="${esc(fv("exp", "path", p))}" placeholder="\\\\FS01\\Sales" aria-label="アドレス" autocapitalize="off" autocomplete="off" spellcheck="false">${b("pcGo", "移動", { sm: true })}</form>${list}</div></div>`;
}
function renderPcPane() {
  const m = pcM();
  const chips = PC_IDS.map((id) => `<button type="button" class="mchip${S.pcSel === id ? " cur" : ""}" data-act="pcSel" data-arg="${id}" aria-pressed="${S.pcSel === id}">${esc(M(id).name)}<small>${id}</small></button>`).join("");
  const c = m.gp.comp, u = m.sess && m.sess.gp;
  const st = `<div class="pcst"><span>${esc(m.os)}（ビルド ${m.build}）</span><span>IP ${esc(m.nic.ip || "なし")}${m.nic.apipa ? " ⚠ APIPA（DHCP からもらえていない）" : ""}</span><span>${m.dom ? "ドメイン " + m.dom : "ワークグループ"}</span>${m.dom ? `<span>ポリシー: コンピューター ${c ? fmtT(c.t, { time: true, sec: false }) : "—"}${m.gp.err ? " ⚠ 失敗" : ""} / ユーザー ${u ? fmtT(u.t, { time: true, sec: false }) : "—"}・次の自動更新 ${m.gp.next ? fmtT(m.gp.next, { time: true, sec: false }) : "—"}</span>` : ""}</div>`;
  let scr;
  if (!m.power) scr = `<div class="lock off"><p>電源が切れています。</p>${b("pcPower", "電源を入れる", { pri: true })}</div>`;
  else if (!m.sess) scr = lockScreen(m);
  else scr = desk(m);
  const msg = S.ui.pcMsg && S.ui.pcMsg.pc === m.id ? `<div class="dlg" role="alertdialog" aria-label="${esc(S.ui.pcMsg.title)}"><div class="dlgh">${S.ui.pcMsg.ng ? "⛔" : "ℹ"} ${esc(S.ui.pcMsg.title)}</div><p>${esc(S.ui.pcMsg.text).replace(/\n/g, "<br>")}</p><div class="row">${b("pcMsgOk", "OK", { sm: true, pri: true })}</div></div>` : "";
  return `<div class="pcwrap"><div class="tbar">${chips}<span class="sp"></span><span class="muted">${esc(MACH[m.id].role)}</span></div>${st}<div class="pcscr">${msg}${scr}</div>${acctHelp(m)}</div>`;
}
function acctHelp(m) {
  const rows = [];
  const c = compObj(m);
  rows.push([".\\localadmin（ローカルの管理者）", c && c.laps ? "LAPS で管理中（DC01 で Get-LapsADPassword -Identity " + m.name + " -AsPlainText）" : esc(m.users.localadmin.pw), ""]);
  if (S.ad && m.dom) {
    const a = bySam("Administrator"); rows.push(["CORP\\Administrator", esc(a.pw), "ドメインの管理者（ふだんは使わない）"]);
    for (const x of [...USERS, { sam: "k.kobayashi" }, { sam: "ops.kato" }]) { const u = U(x.sam); if (u && !u.deleted) rows.push([`CORP\\${u.sam}`, esc(u.pw || "（なし）"), `${u.mustChange ? "初回は新しいパスワードに変更（例: Work-Pass#2026）" : ""}${u.locked ? " ロック中" : ""}${!u.enabled ? " 無効" : ""}`]); }
  }
  return `<details class="acct"${S.ui.showAcct ? " open" : ""}><summary>演習用のアカウント（ラボの設定表・すべて架空の値）</summary>${tbl(["アカウント", "パスワード", "メモ"], rows)}</details>`;
}
function pcAccess(m, path, write) {
  if (/^E:\\?$/i.test(path) || /^E:\\/i.test(path)) { if (!m.usbIn) return { ok: false, msg: "USB メモリが挿さっていません。" }; if (m.usb) { S.track.usbDenied = S.clock; return { ok: false, msg: "E:\\ にアクセスできません。\n\nアクセスが拒否されました。" }; } m.fs["E:\\"] = m.fs["E:\\"] || { t: "d" }; return { ok: true, srv: m, path: "E:\\" }; }
  if (path.startsWith("\\\\")) return shareAccess(m, path, write);
  const k = fsKey(m, normWinPath(m, path)); return k ? { ok: true, srv: m, path: k } : { ok: false, msg: `'${path}' が見つかりません。名前を確認してから、やり直してください。` };
}
const CA_PC = {
  pcSel(a) { S.pcSel = a; S.ui.pcApp = ""; S.ui.pcPath = ""; S.ui.pcMsg = null; },
  pcPower() { bootUp(pcM()); return "電源を入れました"; },
  pcSignIn(id) {
    const m = M(id); const f = F("si_" + id); const chg = S.ui.pcChange === id;
    if (chg && f.npw !== f.npw2) bad("新しいパスワードと確認入力が一致しません");
    const r = signIn(m, f.user || "", f.pw || "", chg ? f.npw || "" : undefined);
    if (r.change) { S.ui.pcChange = id; if (chg) S.ui.pcMsg = { pc: id, title: "パスワードの変更", text: r.msg, ng: true }; return ""; }
    if (!r.ok) { S.ui.pcMsg = { pc: id, title: "サインイン", text: r.msg, ng: true }; return ""; }
    S.ui.pcChange = ""; m.lastUser = (f.user || "").trim(); S.ui.f["si_" + id] = {}; S.ui.pcApp = ""; S.ui.pcPath = "";
    return `${sessName(m)} でサインインしました${r.cached ? "（DC に接続できないため、キャッシュされた資格情報を使いました）" : ""}`;
  },
  pcSignOut() { signOut(pcM()); S.ui.pcApp = ""; S.ui.pcPath = ""; return "サインアウトしました"; },
  pcRestart() { const m = pcM(); bootUp(m); S.ui.pcApp = ""; S.ui.pcPath = ""; S.term[m.id] = []; return `${m.name} を再起動しました`; },
  pcApp(a) {
    const m = pcM(); if (a === "cpl" && gpSet(m).noCpl) { S.ui.pcMsg = { pc: m.id, title: "制限", text: "このコンピューターに対して有効になっている制限のため、この操作は取り消されました。システム管理者に問い合わせてください。", ng: true }; return ""; }
    S.ui.pcApp = a; if (a === "exp") { S.ui.pcPath = ""; F("exp").path = ""; } return "";
  },
  pcPs() { S.ws = "term"; S.termMid = pcM().id; return ""; },
  pcUsb() { const m = pcM(); m.usbIn = !m.usbIn; if (!m.usbIn && /^E:/i.test(S.ui.pcPath)) S.ui.pcPath = ""; return m.usbIn ? "USB メモリを挿しました（E: ドライブ）" : "USB メモリを抜きました"; },
  pcNav(p) {
    const m = pcM(); const s = m.sess; if (!s) return "";
    let path = String(p || "").trim(); const d = (s.drives || {})[path.toUpperCase().replace(/\\$/, "")]; if (d) path = d.path;
    if (/^[A-Z]:$/i.test(path)) path += "\\";
    if (!path) { S.ui.pcPath = ""; F("exp").path = ""; return ""; }
    const r = pcAccess(m, path, false);
    if (!r.ok) { S.ui.pcMsg = { pc: m.id, title: "ネットワーク エラー", text: r.msg, ng: true }; return ""; }
    S.ui.pcPath = path; F("exp").path = path; return "";
  },
  pcGo() { return CA_PC.pcNav(fv("exp", "path", "")); },
  pcNewFile() {
    const m = pcM(); const p = S.ui.pcPath; const r = pcAccess(m, p, true);
    if (!r.ok) { S.ui.pcMsg = { pc: m.id, title: "アクセス拒否", text: r.msg.replace(/^\\\\[^ ]+ にアクセスできません。/, "このフォルダーにファイルを保存できません。"), ng: true }; return ""; }
    let n = 1, k; do { k = `${r.path}${r.path.endsWith("\\") ? "" : "\\"}新しいテキスト ドキュメント${n > 1 ? ` (${n})` : ""}.txt`; n++; } while (fsKey(r.srv, k));
    const chk = fsrmCheck(r.srv, r.path, k.slice(k.lastIndexOf("\\") + 1), sessName(m), 0); if (chk) { S.ui.pcMsg = { pc: m.id, title: "ファイルの保存", text: chk.msg, ng: true }; return ""; }
    r.srv.fs[k] = { t: "f", c: "", mt: S.clock, owner: sessName(m) }; return "ファイルを作りました";
  },
  pcMsgOk() { S.ui.pcMsg = null; },
};

// ---- 構成図 ----
const DIAG_ROLE = { DC01: "DC・DNS・DHCP", DC02: "DC・DNS", FS01: "ファイル・DFS・印刷", APP01: "WSUS・CA・IIS・NPS", HV01: "Hyper-V ホスト（物理）" };
function renderDiagram() {
  const n = SRV_IDS.length, bw = 230, gap = 12, x0 = 16, W = x0 * 2 + n * bw + (n - 1) * gap, H = 520; let s = "", L0 = "";
  const rs = S.ad ? replState() : null;
  const box = (x, y, w, h, cls) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" class="${cls}"/>`;
  const tx = (x, y, t, cls = "t2") => `<text x="${x}" y="${y}" class="${cls}">${esc(t)}</text>`;
  const ln = (x1, y1, x2, y2, cls = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ln ${cls}"/>`;
  s += `<rect x="8" y="118" width="${W - 16}" height="206" rx="10" class="band"/>${tx(20, 138, "VLAN10 サーバー 10.30.10.0/24（ゲートウェイ 10.30.10.1）", "bl")}`;
  s += `<rect x="8" y="338" width="${W - 16}" height="172" rx="10" class="band v20"/>${tx(20, 358, "VLAN20 社員 PC 10.30.20.0/24（ip helper-address 10.30.10.11 / .12）", "bl")}`;
  const core = { x: W / 2 - 110, y: 14, w: 220, h: 54 };
  s += `<g class="nw">${box(core.x, core.y, core.w, core.h, "")}${tx(core.x + 10, core.y + 22, "core-sw01", "t1")}${tx(core.x + 10, core.y + 40, "Catalyst 9300・VLAN 間ルーティング")}</g>`;
  s += `<g class="inf">${box(40, 20, 230, 44, "")}${tx(50, 38, "ntp1  10.30.10.123", "t1")}${tx(50, 54, "社内の NTP サーバー")}</g>${ln(270, 42, core.x, 42)}`;
  s += `<g class="inf">${box(W - 270, 20, 230, 44, "")}${tx(W - 260, 38, "fw01 → 上位の DNS", "t1")}${tx(W - 260, 54, "198.51.100.53（プロバイダー相当）")}</g>${ln(core.x + core.w, 42, W - 270, 42)}`;
  const chipsOf = (m) => {
    const L = []; if (isDc(m)) { L.push(["DC", "on"]); if (S.ad.gc.includes(m.id)) L.push(["GC", "on"]); } else if (m.pend) L.push(["再起動待ち", "warn"]);
    if (svcUp(m, "DNS")) L.push(["DNS", "on"]); if (svcUp(m, "DHCPServer")) L.push(["DHCP" + (Object.values(S.dhcp.scopes).some((x) => x.fo && x.fo.peers.includes(m.id)) ? "（FO）" : ""), S.dhcp.auth.some((a) => nk(a.dns) === nk(fqdnOf(m))) ? "on" : "warn"]);
    if (S.ad) { const r = Object.entries(S.ad.fsmo).filter(([, v]) => v === m.id).map(([k]) => k); if (r.length === 5) L.push(["FSMO×5", "on"]); else if (r.length) L.push([r.includes("pdc") ? "PDC など" + r.length : "FSMO×" + r.length, "on"]); }
    if (Object.keys(m.shares).length) L.push(["共有 " + Object.keys(m.shares).length, "on"]);
    if (svcUp(m, "Dfs") && Object.values((S.dfs || {}).roots || {}).some((x) => x.target.includes(m.name))) L.push(["DFS", "on"]);
    if (m.fsrm && (Object.keys(m.fsrm.quotas).length || Object.keys(m.fsrm.screens).length)) L.push(["FSRM", "on"]);
    if (m.vss && Object.values(m.vss).some((v) => v.sched)) L.push(["VSS", "on"]);
    if (m.prn && Object.values(m.prn.printers).some((p) => p.shared)) L.push(["印刷", "on"]);
    if (S.wsus && S.wsus.host === m.id) L.push(["WSUS", svcUp(m, "WsusService") ? "on" : "warn"]);
    if (S.pki && S.pki.ca.host === m.id) L.push(["CA", "on"]);
    if (m.iis) L.push([listens(m, 443) ? "IIS（HTTPS）" : "IIS", "on"]);
    if (m.feat.NPAS) L.push(["NPS", svcUp(m, "IAS") ? "on" : "warn"]);
    if (m.hv && m.boot > (m.hvBoot ?? 1e9)) L.push([`Hyper-V・VM ${Object.keys(m.hv.vms).length}`, "on"]);
    if (m.kind === "server" && rdpOn(m)) L.push(["RDP", "on"]);
    if (m.fwRules.some((r) => r.en && r.act === "Block")) L.push(["遮断の規則", "ng"]);
    return L;
  };
  const chipRows = (x, y, L, maxW) => { let cx = x, cy = y; return L.map(([t, k]) => { const w = 12 + wcw(t) * 6.2; if (cx + w > x + maxW && cx > x) { cx = x; cy += 21; } const r = `<g class="ch ${k}"><rect x="${cx}" y="${cy}" width="${w}" height="18" rx="5"/><text x="${cx + 6}" y="${cy + 13}">${esc(t)}</text></g>`; cx += w + 4; return r; }).join(""); };
  const pos = {};
  SRV_IDS.forEach((id, i) => {
    const m = M(id), x = x0 + i * (bw + gap), y = 150, h = 166; pos[id] = x;
    L0 += ln(x + bw / 2, y, core.x + core.w / 2, core.y + core.h);
    s += `<g class="srv${m.power ? "" : " off"}">${box(x, y, bw, h, "")}${tx(x + 10, y + 22, m.name === id ? id : `${m.name}（→${id}）`, "t1")}${tx(x + 10, y + 40, m.nic.ip ? `${m.nic.ip}/${m.nic.pfx}${m.nic.apipa ? " ⚠ APIPA" : m.nic.dhcp ? "（DHCP）" : "（固定）"}` : "IP なし", m.nic.apipa ? "t2 bad" : "t2")}${tx(x + 10, y + 58, `DNS: ${dnsServersOf(m).join(", ") || "なし"}`)}${tx(x + 10, y + 76, m.dom ? `ドメイン: ${m.dom}` : "ワークグループ")}${chipRows(x + 10, y + 86, chipsOf(m), bw - 20)}${tx(x + 10, y + 156, DIAG_ROLE[id] || MACH[id].role)}</g>`;
  });
  if (rs && rs.dcs.length > 1) s += `<path d="M ${pos.DC01 + bw} 205 L ${pos.DC02} 205" class="ln ${rs.ok ? "rok" : "rng"}"/>${tx(pos.DC01 + 10, 332, rs.ok ? "DC01⇄DC02 レプリケーション 正常" : "DC01⇄DC02 レプリケーション エラー 1722", rs.ok ? "t2 ok" : "t2 bad")}`;
  PC_IDS.forEach((id, i) => {
    const m = M(id), w = 320, x = W / 2 - w - 40 + i * (w + 80), y = 372, h = 124;
    L0 += ln(x + w / 2, y, core.x + core.w / 2, core.y + core.h, "dim");
    const who = m.sess ? sessName(m) : "サインインしていない";
    const L = []; if (m.dom) L.push(["ドメイン参加", "on"]); if (m.usb) L.push(["USB 禁止", "on"]); if (compObj(m) && compObj(m).laps) L.push(["LAPS", "on"]); if ((m.certs || []).length) L.push(["証明書", "on"]); if (m.dot1x) L.push([m.dot1x.ok ? "802.1X 認証済み" : "802.1X 失敗", m.dot1x.ok ? "on" : "ng"]); if (m.gp.err) L.push(["ポリシー失敗", "ng"]); if (m.sess && m.sess.drives) for (const l of Object.keys(m.sess.drives)) L.push([l, "on"]); if (m.sess && m.sess.printers && Object.keys(m.sess.printers).length) L.push(["🖨", "on"]);
    s += `<g class="srv pc${m.power ? "" : " off"}">${box(x, y, w, h, "")}${tx(x + 10, y + 22, m.name === id ? id : `${m.name}（→${id}）`, "t1")}${tx(x + 10, y + 40, m.nic.ip ? `${m.nic.ip}${m.nic.apipa ? " ⚠ APIPA（DHCP なし）" : m.nic.dhcp ? `（DHCP・${m.nic.dhcpSrv || ""}）` : ""}` : "IP なし", m.nic.apipa ? "t2 bad" : "t2")}${tx(x + 10, y + 58, `DNS: ${dnsServersOf(m).join(", ") || "なし"}`)}${tx(x + 10, y + 76, "👤 " + who)}${chipRows(x + 10, y + 86, L, w - 20)}</g>`;
  });
  s += `<g class="inf">${box(W - 170, 400, 140, 44, "")}${tx(W - 160, 418, "mfp01", "t1")}${tx(W - 160, 434, "10.30.20.50 複合機")}</g>`;
  return `<div class="diag"><h2>構成図（いまの状態から自動で描いています）</h2><div class="scroll"><svg viewBox="0 0 ${W} ${H}" class="dsvg win" role="img" aria-label="Windows Server 演習ラボの構成図">${s.replace(/(<g class="srv)/, L0 + "$1")}</svg></div>${adLogical()}</div>`;
}
function adLogical() {
  if (!S.ad) return `<div class="card"><h3>AD の論理構成</h3><p class="muted">まだフォレストがありません。B-2 で corp.example.com を作ると、ここに OU と GPO のつながりが表示されます。</p></div>`;
  const cnt = (dn) => { const k = kidsOf(dn); const c = (cl) => k.filter((o) => o.cls === cl).length; return [["user", "👤"], ["group", "👥"], ["computer", "🖥"]].map(([cl, i]) => (c(cl) ? `${i}${c(cl)}` : "")).join(" "); };
  const lk = (dn) => linksAt(dn).map((l) => `<span class="gl${l.enf ? " enf" : ""}${l.en ? "" : " dis"}">${l.enf ? "🔒" : "🔗"} ${esc((S.ad.gpos[l.gpo] || {}).name)}</span>`).join("");
  const walk = (dn) => sortObjs(kidsOf(dn).filter((o) => o.cls === "organizationalUnit")).map((o) => `<li><span class="ou">📁 ${esc(o.name)}</span>${S.ad.blocked[dnKey(o.dn)] ? ' <span class="gl blk">🚫 継承のブロック</span>' : ""} <small>${cnt(o.dn)}</small> ${lk(o.dn)}<ul>${walk(o.dn)}</ul></li>`).join("");
  return `<div class="card"><h3>AD の論理構成（フォレスト ${LAB.domain}・機能レベル Windows Server ${S.ad.dfl === "Windows2025" ? "2025" : "2016"}）</h3><ul class="adt"><li><span class="ou">🌐 ${LAB.domain}</span> ${lk(LAB.ddn)}<ul><li><span class="ou muted">🗂 Users・Computers（コンテナー：GPO はリンクできない）</span> <small>${cnt(`CN=Users,${LAB.ddn}`)} ${cnt(`CN=Computers,${LAB.ddn}`)}</small></li>${walk(LAB.ddn)}</ul></li></ul><p class="legend"><span class="gl">🔗 GPO のリンク</span> <span class="gl enf">🔒 強制</span> <span class="gl blk">🚫 継承のブロック</span></p></div>`;
}
