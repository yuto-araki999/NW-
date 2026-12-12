// ===== ブラウザ（統合オペレーション・ビューアー・PFM - Web Console・NNMi）、構成図、受信箱 =====
const QUICK = [["統合オペレーション・ビューアー", "http://jp1mgr01:20703/login"], ["PFM - Web Console", "http://jp1mgr01:20358/PFMWebConsole/login.do"], ["NNMi", "http://nnmi01/nnm/"]];
function parseUrl(u) { const mm = String(u || "").trim().match(/^(?:(https?):\/\/)?([^/:\s]+)(?::(\d+))?(\/[^\s]*)?$/i); if (!mm) return null; return { sch: (mm[1] || "http").toLowerCase(), host: mm[2].toLowerCase(), port: mm[3] ? +mm[3] : (mm[1] || "").toLowerCase() === "https" ? 443 : 80, path: mm[4] || "/" }; }
function webOpen() {
  const b = S.pc.browser; const u = parseUrl(b.url); if (!u) return { err: "URL の形が正しくありません（例: http://jp1mgr01:20703/login）" };
  if (u.sch === "https") return { err: "この演習環境では https は使いません。http:// で開きます。" };
  const c = pcConnect(u.host, u.port);
  if (!c.ok) return { err: `${u.host}:${u.port} に接続できません。${c.e}`, tip: c.fw ? "宛先サーバーのファイアウォールでこのポートが許可されているかを確認します。" : c.refused ? "宛先でこのポートを使うサービス（製品）が起動しているかを確認します。" : "名前解決（運用 PC の hosts・DNS）と経路を確認します。" };
  const kind = { jddmain: "iov", jpcwebcon: "pfm", "nnm-jboss": "nnm" }[c.svc];
  if (!kind) return { err: `${u.host}:${u.port} は Web 画面を返しませんでした（${c.svc} が応答）。`, tip: "ポート番号を確認します。" };
  const okPath = { iov: /^\/(login)?\/?$/i, pfm: /^\/PFMWebConsole\//i, nnm: /^\/nnm\/?/i }[kind];
  if (!okPath.test(u.path)) return { err: `HTTP 404 Not Found（${esc(u.path)}）`, tip: `パスを確認します。例: ${QUICK.find((q) => q[1].includes(kind === "iov" ? "20703" : kind === "pfm" ? "20358" : "nnm"))[1]}` };
  return { kind, m: c.dst, u };
}
function renderBrowser() {
  const b = S.pc.browser; const r = b.url ? webOpen() : null;
  let body = "";
  if (!r) body = `<div class="bhome"><h2>運用 PC のブラウザー</h2><p class="muted">JP1 の Web 画面を開きます。名前で開くと、運用 PC の hosts ファイル → DNS の順に名前解決します。</p>${tbl(["画面", "URL", "製品・ポート"], [["統合オペレーション・ビューアー", "http://jp1mgr01:20703/login", "JP1/IM3 - Manager（20703/tcp）"], ["PFM - Web Console", "http://jp1mgr01:20358/PFMWebConsole/login.do", "JP1/PFM - Web Console（20358/tcp）"], ["NNMi コンソール", "http://nnmi01/nnm/", "JP1/NNMi（80/tcp）"]])}</div>`;
  else if (r.err) body = `<div class="berr2"><h2>このサイトにアクセスできません</h2><p>${esc(r.err)}</p>${r.tip ? `<p class="muted">${esc(r.tip)}</p>` : ""}</div>`;
  else body = { iov: pageIov, pfm: pagePfm, nnm: pageNnm }[r.kind](r);
  return `<div class="browser"><div class="bbar"><form id="bform" class="burl"><label class="sr" for="burl">URL</label><input id="burl" data-ui="burl" value="${esc(b.url || "")}" placeholder="http://jp1mgr01:20703/login" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit" class="btn pri">開く</button></form></div><div class="chips">${QUICK.map(([l, u]) => `<button type="button" class="chip" data-act="bQuick" data-arg="${esc(u)}">${esc(l)}</button>`).join("")}</div><div class="bpage">${body}</div></div>`;
}
const loginBox = (title, sub, form, err, act, uLabel = "ユーザー名") => `<div class="wlogin"><h2>${title}</h2><p class="muted">${sub}</p>${inF(form, "user", uLabel)}${inF(form, "pw", "パスワード", { type: "password" })}<p>${b(act, "ログイン", { pri: true })}</p>${err ? nt(esc(err), "warn") : ""}</div>`;
// ---- 統合オペレーション・ビューアー ----
function pageIov(r) {
  const s = S.pc.browser.sess; const i = J(r.m).im;
  if (!s.iov) return `<div class="webapp iov"><div class="wh">JP1/Integrated Management 3 - 統合オペレーション・ビューアー</div>${loginBox("ログイン", "JP1 ユーザーでログインします（認証サーバ jp1mgr01）。", "iovl", S.ui.iovErr, "iovLogin")}</div>`;
  const t = imTree();
  const evs = J(r.m).base.evdb.filter((e) => SEVS.indexOf(e.sev) <= 4).slice(-12).reverse();
  const treeHtml = t ? `<ul class="itree"><li><b>統合マネージャー</b><ul>${t.nodes.map((n) => `<li><span class="sevdot ${n.sev ? sevCls(n.sev) : "v-ok"}" aria-hidden="true"></span>${esc(n.h)} <span class="muted">${esc(n.role)}</span>${n.sev ? ` ${pill(SEVJ[n.sev], sevCls(n.sev) === "v-ng" ? "ng" : "warn")}` : ""}</li>`).join("")}</ul></li>${t.nets.length ? `<li><b>ジョブ（JP1/AJS3）</b><ul>${t.nets.map((n) => `<li><span class="st ${stCls(n.st)}">${esc(n.st)}</span> ${esc(n.p)}</li>`).join("")}</ul></li>` : ""}</ul>` : nt("まだシステムの構成（ツリー）が作られていません。マネージャーで jddcreatetree → jddupdatetree を実行します。", "warn");
  return `<div class="webapp iov"><div class="wh">統合オペレーション・ビューアー<span class="sp"></span><span>${esc(s.iov)}</span>${b("iovLogout", "ログアウト", { sm: true, ghost: true })}</div><div class="wgrid"><section class="card"><h3>システムの構成</h3>${treeHtml}<p class="muted">色はそのホストの未対処の重要イベント（警告以上）の重大度です。</p></section><section class="card"><h3>重要イベント（新しい順）</h3>${tbl(["重大度", "時刻", "ホスト", "メッセージ", "状況"], evs.map((e) => [`<span class="sev ${sevCls(e.sev)}">${SEVJ[e.sev]}</span>`, fmtT(e.arv, { time: true }), esc(e.host), esc(e.msg), esc(e.st)]), { cls: "evt" })}</section></div>${!i.cf ? nt("IM 構成管理が無効です。", "warn") : ""}</div>`;
}
// ---- PFM - Web Console ----
function pagePfm(r) {
  const s = S.pc.browser.sess; const p = J(r.m).pfm;
  if (!s.pfm) return `<div class="webapp pfm"><div class="wh">JP1/Performance Management - Web Console</div>${loginBox("ログイン", "PFM のユーザーでログインします。初期状態は ADMINISTRATOR（パスワードなし）です。", "pfml", S.ui.pfmErr, "pfmLogin")}</div>`;
  const tab = S.ui.pfmTab || "agt"; const tabs = [["agt", "エージェント"], ["alarm", "アラーム"], ["ev", "イベント"], ["rep", "レポート"]];
  let body = "";
  const ids = Object.keys(p.agents).sort();
  const live = (id) => { const ag = p.agents[id]; const am = S.m[ag.host]; return ag.conn && am && J(am).pfmagt && J(am).pfmagt.run; };
  if (tab === "agt") body = tbl(["エージェント（サービス ID）", "ホスト", "状態", "CPU", "メモリー", "ディスク", "アラームテーブル"], ids.map((id) => { const d = (p.data[p.agents[id].host] || []).slice(-1)[0]; const st = p.state[id] || {}; const worst = Object.values(st).includes("EXCEPTION") ? "EXCEPTION" : Object.values(st).includes("WARNING") ? "WARNING" : "OK"; return [esc(id), esc(p.agents[id].host), live(id) ? (p.bind[id] ? pill(worst, worst === "OK" ? "ok" : worst === "WARNING" ? "warn" : "ng") : pill("稼働中", "ok")) : pill("接続なし", "mute"), d ? d.cpu + "%" : "--", d ? d.mem + "%" : "--", d ? d.disk + "%" : "--", esc(p.bind[id] || "（なし）")]; }), { empty: "（接続しているエージェントはありません。エージェント側で jpcconf mgrhost define と jpcspm start を実行します）" });
  if (tab === "alarm") {
    const sel = S.ui.pfmSel && p.tables[S.ui.pfmSel] ? S.ui.pfmSel : Object.keys(p.tables)[0]; const t = p.tables[sel];
    body = `<div class="row">${Object.keys(p.tables).map((n) => b("pfmSel", esc(n) + (p.tables[n].tmpl ? "（テンプレート）" : ""), { sm: true, pri: n === sel, arg: n })).join("")}</div>
    <div class="card"><h4>${esc(sel)}${t.tmpl ? "（テンプレート・編集不可）" : ""}</h4>${tbl(["有効", "アラーム", "監視項目", "警告", "異常"], t.alarms.map((a, k) => t.tmpl ? [a.on ? "✓" : "", esc(a.name), esc({ cpu: "CPU 使用率", mem: "メモリー使用率", disk: "ディスク使用率" }[a.metric]), a.warn + a.unit, a.err + a.unit] : [`<input type="checkbox" data-f="pal_${esc(sel)}.on${k}" ${fv("pal_" + sel, "on" + k, a.on) ? "checked" : ""} aria-label="有効">`, esc(a.name), esc({ cpu: "CPU 使用率", mem: "メモリー使用率", disk: "ディスク使用率" }[a.metric]), `<input class="num" inputmode="numeric" data-f="pal_${esc(sel)}.w${k}" value="${esc(fv("pal_" + sel, "w" + k, a.warn))}" aria-label="警告のしきい値">`, `<input class="num" inputmode="numeric" data-f="pal_${esc(sel)}.e${k}" value="${esc(fv("pal_" + sel, "e" + k, a.err))}" aria-label="異常のしきい値">`]))}
    ${t.tmpl ? `<div class="row">${inF("pfmc", "name", "コピーして作るテーブル名", { ph: "LAB_UNIX" })}${b("pfmCopy", "コピー", { pri: true, arg: sel })}</div>` : `${chkF("pal_" + sel, "jp1", "アラームの状態が変わったら JP1 イベントを発行する", { def: t.jp1 })}<fieldset class="multi"><legend>バインドするエージェント</legend>${ids.map((id) => `<label class="chk"><input type="checkbox" data-farr="pbind_${esc(sel)}.ids" value="${esc(id)}"${(fv("pbind_" + sel, "ids", ids.filter((q) => p.bind[q] === sel)) || []).includes(id) ? " checked" : ""}><span>${esc(id)}${p.bind[id] && p.bind[id] !== sel ? `（いまは ${esc(p.bind[id])}）` : ""}</span></label>`).join("") || '<span class="muted">（エージェントがありません）</span>'}</fieldset><p>${b("pfmSave", "保存してバインド", { pri: true, arg: sel })}</p>`}</div>`;
  }
  if (tab === "ev") body = tbl(["時刻", "ホスト", "アラーム", "状態", "内容"], p.events.slice(0, 40).map((e) => [fmtT(e.at, { time: true }), esc(e.host), esc(e.alarm), pill(e.st, e.st === "OK" ? "ok" : e.st === "WARNING" ? "warn" : "ng"), esc(e.msg)]), { empty: "（アラームイベントはまだありません）" });
  if (tab === "rep") { const hs = Object.keys(p.data); const h = S.ui.pfmRep && p.data[S.ui.pfmRep] ? S.ui.pfmRep : hs[0]; body = hs.length ? `<div class="row">${hs.map((x) => b("pfmRep", esc(x), { sm: true, pri: x === h, arg: x })).join("")}</div>${pfmChart(p.data[h], h)}` : '<p class="muted">（まだ性能データがありません。エージェントがつながってから、時計を進めます）</p>'; }
  return `<div class="webapp pfm"><div class="wh">PFM - Web Console<span class="sp"></span><span>${esc(s.pfm)}</span>${b("pfmLogout", "ログアウト", { sm: true, ghost: true })}</div><div class="ptabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" aria-selected="${tab === k}" data-act="pfmTab" data-arg="${k}">${l}</button>`).join("")}</div>${body}</div>`;
}
function pfmChart(L, h) {
  const D = (L || []).slice(-60); if (D.length < 2) return '<p class="muted">（データが 2 点以上たまると、グラフを表示します）</p>';
  const W = 640, H = 200, px = (i) => 40 + (i / (D.length - 1)) * (W - 56), py = (v) => H - 24 - (v / 100) * (H - 40);
  const line = (k) => D.map((d, i) => `${i ? "L" : "M"}${px(i).toFixed(1)},${py(d[k]).toFixed(1)}`).join(" ");
  const tb = PFM().bind[svcIdOf(h)]; const al = tb && PFM().tables[tb].alarms.find((a) => a.metric === "cpu");
  return `<div class="scroll"><svg class="pchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(h)} の CPU とメモリーの使用率">${[0, 50, 100].map((v) => `<line x1="40" x2="${W - 16}" y1="${py(v)}" y2="${py(v)}" class="gl"/><text x="34" y="${py(v) + 4}" class="ax" text-anchor="end">${v}%</text>`).join("")}${al ? `<line x1="40" x2="${W - 16}" y1="${py(al.err)}" y2="${py(al.err)}" class="th"/><text x="${W - 16}" y="${py(al.err) - 4}" class="ax" text-anchor="end">異常 ${al.err}%</text>` : ""}<path d="${line("cpu")}" class="l1"/><path d="${line("mem")}" class="l2"/><text x="40" y="${H - 6}" class="ax">${fmtT(D[0].t, { time: true, sec: false })}</text><text x="${W - 16}" y="${H - 6}" class="ax" text-anchor="end">${fmtT(D[D.length - 1].t, { time: true, sec: false })}</text></svg></div><p class="legend"><span class="lg l1"></span>CPU 使用率 <span class="lg l2"></span>メモリー使用率（1 分ごと）</p>`;
}
// ---- NNMi ----
function pageNnm(r) {
  const s = S.pc.browser.sess; const n = J(r.m).nnmi; const eg = J(r.m).imeg;
  if (!s.nnm) return `<div class="webapp nnm"><div class="wh">JP1/Network Node Manager i</div>${loginBox("ログイン", "インストール時に決めた system ユーザーのパスワードでログインします。", "nnml", S.ui.nnmErr, "nnmLogin")}</div>`;
  const tab = S.ui.nnmTab || "node"; const tabs = [["node", "ノード"], ["inc", "インシデント"], ["cfg", "設定"]];
  let body = "";
  if (tab === "node") body = tbl(["名前", "IP アドレス", "機種", "状態", "SNMP", "インターフェイス"], Object.values(n.nodes).map((d) => [esc(d.id), esc(d.ip), esc(d.model || "--"), pill(d.st, d.st === "正常" ? "ok" : "warn"), d.snmp ? "応答あり" : "応答なし", esc(Object.entries(d.ifs).map(([f, v]) => `${f}:${v}`).join(" "))]), { empty: "（ノードはまだありません。「設定」でコミュニティ名とシードを登録し、検出します）" });
  if (tab === "inc") body = tbl(["時刻", "重大度", "ノード", "名前", "メッセージ", "ライフサイクル"], n.inc.slice(0, 40).map((i) => [fmtT(i.at, { time: true }), pill(i.sev, i.sev === "Normal" ? "ok" : i.sev === "Critical" || i.sev === "Major" ? "ng" : "warn"), esc(i.node), esc(i.name), esc(i.msg), esc(i.life)]), { empty: "（インシデントはありません）" });
  if (tab === "cfg") body = `<div class="card"><h4>通信の設定（SNMP コミュニティ文字列）</h4><ul class="plain">${n.comm.map((c) => `<li><code>${esc(c)}</code> ${b("nnmCommDel", "削除", { sm: true, ghost: true, arg: c })}</li>`).join("")}</ul><div class="row">${inF("nnmc", "c", "追加するコミュニティ文字列", { ph: "jp1-ro" })}${b("nnmCommAdd", "追加", { sm: true })}</div></div>
  <div class="card"><h4>検出の設定</h4><ul class="plain">${n.seeds.map((c) => `<li>シード: <code>${esc(c)}</code> ${b("nnmSeedDel", "削除", { sm: true, ghost: true, arg: c })}</li>`).join("") || '<li class="muted">（シードはありません）</li>'}</ul><div class="row">${inF("nnms", "h", "シードにするホスト名または IP", { ph: "core-sw01" })}${b("nnmSeedAdd", "追加", { sm: true })}</div>${chkF("nnmd", "auto", "自動検出を有効にする（シードとつながる機器も探す）", { def: n.auto })}<p>${b("nnmDisc", "設定を保存して、いま検出する", { pri: true })}</p></div>
  <div class="card"><h4>JP1/IM3 - EG for NNMi（演習用の簡略画面）</h4>${eg ? `${chkF("nnmeg", "conv", "NNMi のインシデントを JP1 イベントに変換して、JP1/Base に登録する", { def: eg.conv })}<fieldset class="multi"><legend>変換する重大度</legend>${["Critical", "Major", "Minor", "Warning", "Normal"].map((v) => `<label class="chk"><input type="checkbox" data-farr="nnmeg.sev" value="${v}"${(fv("nnmeg", "sev", eg.sev) || []).includes(v) ? " checked" : ""}><span>${v}</span></label>`).join("")}</fieldset><p>${b("nnmEg", "保存", { pri: true })}</p><p class="muted">本物では EG for NNMi の定義ファイルで設定します。変換後の JP1 イベント ID はこの演習用の値です。</p>` : nt("JP1/IM3 - EG for NNMi がインストールされていません。", "warn")}</div>`;
  return `<div class="webapp nnm"><div class="wh">NNMi コンソール<span class="sp"></span><span>${esc(s.nnm)}</span>${!n.run ? pill("NNMi 停止中", "ng") : ""}${b("nnmLogout", "ログアウト", { sm: true, ghost: true })}</div><div class="ptabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" aria-selected="${tab === k}" data-act="nnmTab" data-arg="${k}">${l}</button>`).join("")}</div>${body}</div>`;
}

// ---- 構成図 ----
const PCHIP = { base: ["Base", (j) => j.base.run], ajsm: ["AJS3-M", (j) => j.ajs && j.ajs.run], ajsa: ["AJS3-A", (j) => j.ajsagt && j.ajsagt.run], imm: ["IM3-M", (j) => j.im && j.im.run], pfmm: ["PFM-M", (j) => j.pfm && j.pfm.run], pfmwc: ["PFM-WC", (j) => j.pfm && j.pfm.wc && j.pfm.wc.run], pfmb: ["PFM-Base", (j) => j.pfmagt && j.pfmagt.run], pfmu: ["PFM-Agt", (j) => j.pfmagt && j.pfmagt.run], nnmi: ["NNMi", (j) => j.nnmi && j.nnmi.run], imeg: ["EG", (j) => j.imeg && j.imeg.conv] };
function renderDiagram() {
  const W = 830, H = 470; let s = "";
  const box = (x, y, w, h, cls, t1, t2) => `<g class="${cls}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/><text x="${x + 10}" y="${y + 19}" class="t1">${esc(t1)}</text>${t2 ? `<text x="${x + 10}" y="${y + 35}" class="t2">${esc(t2)}</text>` : ""}</g>`;
  const ln = (x1, y1, x2, y2, cls = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ln ${cls}"/>`;
  // 機器
  const core = { x: 300, y: 92, w: 180, h: 44 }, a1 = { x: 120, y: 190, w: 170, h: 44 }, a2 = { x: 530, y: 190, w: 170, h: 44 }, fw = { x: 640, y: 92, w: 150, h: 44 }, pc = { x: 40, y: 10, w: 240, h: 58 }, inf = { x: 560, y: 14, w: 230, h: 50 };
  const nd = (id) => (NNM() && NNM().nodes[id]) || null;
  const devCls = (id) => { const n = nd(id); return "nw" + (n && n.snmp ? (n.st === "正常" ? " ok" : " warn") : ""); };
  s += ln(pc.x + pc.w / 2, pc.y + pc.h, core.x + 30, core.y) + ln(core.x + core.w, core.y + 22, fw.x, fw.y + 22) + ln(core.x + 30, core.y + core.h, a1.x + a1.w / 2, a1.y) + ln(core.x + core.w - 30, core.y + core.h, a2.x + a2.w / 2, a2.y) + ln(inf.x + 40, inf.y + inf.h, core.x + core.w - 20, core.y);
  s += box(pc.x, pc.y, pc.w, pc.h, "pc", "運用 PC opepc01", "VLAN20 10.10.20.100") + `<text x="${pc.x + 10}" y="${pc.y + 50}" class="t2">${S.pc.apps.aview || S.pc.apps.iview ? "View：" + [S.pc.apps.aview && "AJS3", S.pc.apps.iview && "IM"].filter(Boolean).join("・") : "View：未インストール"}</text>`;
  s += box(inf.x, inf.y, inf.w, inf.h, "inf", "dns1 / ntp1 / mail", "10.10.10.53・.123・.25");
  s += box(core.x, core.y, core.w, core.h, devCls("core-sw01"), "core-sw01", "Catalyst 9500・GW");
  s += box(fw.x, fw.y, fw.w, fw.h, devCls("fw01"), "fw01", "ファイアウォール");
  s += box(a1.x, a1.y, a1.w, a1.h, devCls("acc-sw01"), "acc-sw01", "Catalyst 9300");
  s += box(a2.x, a2.y, a2.w, a2.h, devCls("acc-sw02"), "acc-sw02", "Catalyst 9300");
  const down = !!S.net.down["acc-sw01:Gi1/0/3"];
  s += ln(a1.x + 10, a1.y + a1.h, 40, 300, down ? "down" : "") + box(4, 300, 88, 40, "ap" + (down ? " off" : ""), "無線 AP", "Gi1/0/3");
  // サーバー
  const sv = [["jp1mgr01", a1, "Gi1/0/1"], ["ap01", a1, "Gi1/0/2"], ["ap02", a2, "Gi1/0/1"], ["db01", a2, "Gi1/0/2"], ["nnmi01", a2, "Gi1/0/3"]];
  const sw = 134, sh2 = 112, sy = 300; const xs = [104, 250, 396, 542, 688];
  sv.forEach(([id, sw0], k) => {
    const m = M(id); const x = xs[k]; s += ln(sw0.x + sw0.w / 2, sw0.y + sw0.h, x + sw / 2, sy);
    const j = J(m); const off = m.powerOff;
    s += `<g class="srv${off ? " off" : ""}"><rect x="${x}" y="${sy}" width="${sw}" height="${sh2}" rx="8"/><text x="${x + 8}" y="${sy + 18}" class="t1">${id}</text><text x="${x + 8}" y="${sy + 33}" class="t2">${SV[id].ip}</text>`;
    const chips = PRODKEYS.filter((pk) => has(m, pk)); chips.forEach((pk, i) => { const [l, f] = PCHIP[pk]; const on = !off && !!f(j); const cx = x + 6 + (i % 2) * 62, cy = sy + 42 + Math.floor(i / 2) * 20; s += `<g class="pc2 ${on ? "on" : ""}"><rect x="${cx}" y="${cy}" width="58" height="16" rx="4"/><text x="${cx + 29}" y="${cy + 12}">${l}</text></g>`; });
    if (!chips.length) s += `<text x="${x + 8}" y="${sy + 58}" class="t2">（JP1 未導入）</text>`;
    s += `</g>`;
  });
  const fwd = AGTS.concat("nnmi01").filter((h) => J(M(h)).base.fwd.some((f) => f.hosts.includes("jp1mgr01")));
  return `<div class="diag"><h2>構成図（いまの状態から自動で描いています）</h2><div class="scroll"><svg viewBox="0 0 ${W} ${H}" class="dsvg jp1" role="img" aria-label="JP1 演習ラボの構成図">${s}</svg></div>
  <p class="legend"><span class="lg on"></span>起動中の製品 <span class="lg offc"></span>停止中・未設定 <span class="lg ok"></span>NNMi で検出済みの機器</p>
  ${down ? `<p>${nt("acc-sw01 の Gi1/0/3（無線 AP）のケーブルが抜けています。", "warn")}${b("linkUp", "ケーブルを戻す", { sm: true, arg: "acc-sw01:Gi1/0/3" })}</p>` : ""}
  <div class="card"><h3>JP1 の流れ（いまの設定）</h3><ul class="plain flow">
  <li><b>ジョブ</b>：jp1mgr01（AJS3 - Manager）→ 20242 → 実行エージェント ${AJS() ? Object.entries(AJS().agents).filter(([n]) => n !== "@SYSTEM").map(([n, a]) => `${esc(n)}（${esc(a.host)}）`).join("・") || "（未登録）" : "（AJS3 未導入）"}</li>
  <li><b>イベント</b>：${fwd.length ? fwd.map(esc).join("・") + " → 20098 → jp1mgr01（IM3 - Manager）" : "（マネージャーへの転送設定はまだありません）"}</li>
  <li><b>性能</b>：${PFM() ? Object.values(PFM().agents).filter((a) => a.conn).map((a) => esc(a.host)).join("・") || "（接続中のエージェントなし）" : "（PFM 未導入）"} → 22285 → PFM - Manager</li>
  <li><b>ネットワーク</b>：nnmi01（NNMi）→ SNMP → スイッチ・FW ${NNM() ? `（検出 ${Object.values(NNM().nodes).filter((x) => x.snmp).length} 台）` : ""}</li></ul></div></div>`;
}
// ---- 受信箱 ----
function renderMail() {
  return `<div class="mail"><h2>受信箱（ops@lab.local・練習用）</h2>${S.mail.length ? `<ul class="mlist2">${S.mail.map((m, k) => `<li class="${m.read ? "" : "unread"}"><button type="button" class="mrow" data-act="mailOpen" data-arg="${k}"><b>${esc(m.subj)}</b><span>${fmtT(m.at)}　${esc(m.from)}</span></button>${S.ui.mail === k ? `<div class="mbody"><pre>${esc(m.body)}</pre></div>` : ""}</li>`).join("")}</ul>` : '<p class="muted">メールはまだありません。JP1/IM の自動アクション（jimmail）で送ったメールがここに届きます。</p>'}</div>`;
}

// ---- 画面の操作 ----
const need = (c, t) => { if (!c) bad(t); };
const aGuard = () => need(aviewAlive(), "マネージャーに接続できません（ログインし直します）");
const defGuard = () => { aGuard(); need(canDef(), "この JP1 ユーザーには定義を変更する権限がありません"); };
const opGuard = () => { aGuard(); need(canOp(), "この JP1 ユーザーには操作の権限がありません"); };
function resetAForms() { for (const k of ["ajf", "anet", "asch", "acal", "anew"]) delete S.ui.f[k]; S.ui.ajob = null; S.ui.amonJob = null; }
const CA = {
  pcapp(a) { S.ui.app = a; },
  pcInstall() { const sel = fv("pcinst", "sel", []); need(sel.length, "インストールする製品を選びます"); for (const k of sel) S.pc.apps[k] = k === "aview" ? "13-50" : "13-00"; F("pcinst").sel = []; return "インストールが完了しました"; },
  pcHostsSave() { S.pc.hosts = fv("pchosts", "text", S.pc.hosts); return "hosts ファイルを保存しました"; },
  pcResolve() { const n = (fv("pcres", "name") || "").trim(); need(n, "名前を入力します"); const ip = resolve(pcNode(), n); S.ui.resolveMsg = ip && ip !== "NXDOMAIN" ? `${n} → ${ip}` : `${n} の名前を解決できません`; },
  // AJS3 - View
  aviewLogin() { const f = F("alog"); try { aviewLogin((f.user || "").trim(), f.pw || "", f.host || ""); S.ui.alogErr = ""; f.pw = ""; resetAForms(); return "ログインしました"; } catch (e) { S.ui.alogErr = e.message; throw e; } },
  aviewLogout() { S.pc.aview = null; resetAForms(); },
  aSel(a) { aGuard(); S.pc.aview.sel = a; S.pc.aview.gen = null; S.ui.atop = ""; resetAForms(); },
  aSelMon(a) { aGuard(); const [p, g] = a.split("|"); S.pc.aview.sel = p; S.pc.aview.tab = "mon"; S.pc.aview.gen = g; S.ui.atop = ""; resetAForms(); },
  aTop(a) { aGuard(); S.ui.atop = a; },
  aDay(a) { const d = S.ui.aday || dayKey(S.clock); S.ui.aday = a === "0" ? dayKey(S.clock) : addDays(d, +a); },
  aTab(a) { aGuard(); S.pc.aview.tab = a; S.ui.ajob = null; delete S.ui.f.ajf; },
  aNewUnit() { defGuard(); const f = F("anew"); const p = S.pc.aview.sel; const name = (f.name || "").trim(); need(name, "ユニット名を入力します"); const path = (p === "/" ? "" : p) + "/" + name; if ((f.ty || "g") === "g") ajsNewGroup(path, f.cmt); else ajsNewNet(path, f.cmt); S.pc.aview.sel = path; resetAForms(); return `${(f.ty || "g") === "g" ? "ジョブグループ" : "ジョブネット"} ${path} を作成しました`; },
  aSaveCal(p) { defGuard(); const f = F("acal"); const u = unitAt(p); const prev = u.cal; u.cal = { week: DAYJ.map((d, i) => !!fv("acal", "w" + i, prev ? prev.week[i] !== false : true)), off: String(f.off ?? (prev ? (prev.off || []).join(",") : "")).split(/[,\s]+/).filter(Boolean).map((d) => { need(/^\d{4}-\d{2}-\d{2}$/.test(d), `日付は 2026-12-31 の形で書きます（${d}）`); return d; }), on: [] }; return "カレンダーを保存しました"; },
  aClearCal(p) { defGuard(); unitAt(p).cal = null; delete S.ui.f.acal; return "カレンダーを外しました（毎日が運用日）"; },
  aDelUnit(p) { defGuard(); ajsDelUnit(p); S.pc.aview.sel = parentOf(p); resetAForms(); return `${p} を削除しました`; },
  aJob(name) { aGuard(); const v = S.pc.aview; if (v.tab === "mon") { S.ui.amonJob = name; S.track.jobDetail = true; const g = v.gen ? gensOf(v.sel).find((q) => q.gid === v.gen) || curGen(v.sel) : curGen(v.sel); if (g && g.jobs[name] && name === "AGGREGATE" && JST_BAD.includes(g.jobs[name].st)) S.track.sawAgg = true; return; } if (!canDef()) return; S.ui.ajob = { net: v.sel, name }; delete S.ui.f.ajf; },
  aJobNew() { defGuard(); S.ui.ajob = { net: S.pc.aview.sel, name: "" }; delete S.ui.f.ajf; },
  aJobCancel() { S.ui.ajob = null; delete S.ui.f.ajf; },
  aJobSave() {
    defGuard(); const ed = S.ui.ajob; const u = unitAt(ed.net); const f = F("ajf"); const orig = ed.name ? u.jobs.find((j) => j.name === ed.name) : null;
    const o = { name: (f.name || "").trim(), ty: f.ty || "uj", agent: f.agent || "", script: (f.script || "").trim(), params: (f.params || "").trim(), user: (f.user || "").trim(), warnTh: String(f.warnTh ?? "").trim(), errTh: String(f.errTh ?? "").trim(), file: (f.file || "").trim(), evid: (f.evid || "").trim(), evsev: f.evsev || "Information", evmsg: f.evmsg || "", prev: (f.prev || []).filter((p) => u.jobs.some((j) => j.name === p) && p !== (f.name || "").trim()), _orig: orig };
    ajsJob(ed.net, o);
    if (o.ty === "flwj") need(o.file.startsWith("/"), "監視するファイルをフルパスで指定します"); else if (o.ty !== "evsj") need(o.script.startsWith("/"), "スクリプトファイル名を実行先のフルパスで指定します（例: /opt/batch/extract.sh）");
    for (const k of ["warnTh", "errTh"]) need(o[k] === "" || /^\d+$/.test(o[k]), "しきい値は数字で指定します");
    delete o._orig;
    if (orig) { const ix = u.jobs.indexOf(orig); u.jobs[ix] = o; if (orig.name !== o.name) for (const j of u.jobs) j.prev = (j.prev || []).map((p) => (p === orig.name ? o.name : p)); } else u.jobs.push(o);
    S.ui.ajob = null; delete S.ui.f.ajf; return `ジョブ ${o.name} を保存しました`;
  },
  aJobDel() { defGuard(); const ed = S.ui.ajob; const u = unitAt(ed.net); u.jobs = u.jobs.filter((j) => j.name !== ed.name); for (const j of u.jobs) j.prev = (j.prev || []).filter((p) => p !== ed.name); S.ui.ajob = null; delete S.ui.f.ajf; return "ジョブを削除しました"; },
  aNetSave() { defGuard(); const u = unitAt(S.pc.aview.sel); const f = F("anet"); u.agent = fv("anet", "agent", u.agent || ""); const k = +fv("anet", "keep", u.keep || 5); need(k >= 1 && k <= 99, "保存世代数は 1〜99"); u.keep = k; u.cmt = fv("anet", "cmt", u.cmt || ""); return "ジョブネットの属性を保存しました"; },
  aSchSave() { defGuard(); const u = unitAt(S.pc.aview.sel); const sc = u.sched || {}; const d = fv("asch", "date", sc.date || dayKey(S.clock)); const t = fv("asch", "time", sc.time || "22:00"); need(/^\d{4}-\d{2}-\d{2}$/.test(d), "開始日を指定します"); need(/^\d{2}:\d{2}$/.test(t), "開始時刻を 22:00 の形で指定します"); u.sched = { date: d, time: t, cyc: fv("asch", "cyc", sc.cyc || "day"), hol: fv("asch", "hol", sc.hol || "skip") }; return "スケジュールを保存しました。計画実行で登録すると、この予定で動きます"; },
  aSchDel() { defGuard(); const u = unitAt(S.pc.aview.sel); u.sched = null; delete S.ui.f.asch; return "スケジュールを削除しました"; },
  aEntry(mode) { opGuard(); ajsEntry(S.pc.aview.sel, mode, S.pc.aview.user); S.pc.aview.tab = "mon"; S.pc.aview.gen = null; return mode === "now" ? "即時実行で登録しました" : "計画実行で登録しました"; },
  aLeave() { opGuard(); ajsLeave(S.pc.aview.sel); return "登録を解除しました"; },
  aHold(on) { opGuard(); ajsHold(S.pc.aview.sel, on === "1"); return on === "1" ? "保留にしました（予定の時刻になっても始まりません）" : "保留を解除しました"; },
  aKill() { opGuard(); ajsKill(S.pc.aview.sel); return "強制終了しました"; },
  aRerun() { opGuard(); const v = S.pc.aview; const g = v.gen ? gensOf(v.sel).find((q) => q.gid === v.gen) : null; if (g && JST_DONE.includes(g.st)) ajsRerunGen(g); else ajsRerun(v.sel); v.tab = "mon"; return "再実行しました"; },
  aRerunFrom(name) { opGuard(); const v = S.pc.aview; const g = v.gen ? gensOf(v.sel).find((q) => q.gid === v.gen) : lastGen(v.sel); need(g, "世代がありません"); const keep = AJS().gens.filter((x) => x.path === g.path && x !== g && JST_DONE.includes(x.st)); keep.forEach((x) => (x._st = x.st, x.st = "_hide")); try { ajsRerun(g.path, name); } finally { keep.forEach((x) => (x.st = x._st, delete x._st)); } return `${name} から再実行しました`; },
  // IM - View
  iviewLogin() { const f = F("ilog"); try { iviewLogin((f.user || "").trim(), f.pw || "", f.host || ""); S.ui.ilogErr = ""; f.pw = ""; return "ログインしました"; } catch (e) { S.ui.ilogErr = e.message; throw e; } },
  iviewLogout() { S.pc.iview = null; },
  iTab(a) { S.pc.iview.tab = a; },
  iFilt(a) { S.pc.iview.filt = a; },
  iEv(seq) { S.pc.iview.evSel = +seq; },
  iEvSt(st) { need(iviewAlive(), "マネージャーに接続できません"); const v = S.pc.iview; need(v.lv.some((l) => /Admin|Operator/.test(l)), "この JP1 ユーザーには対処状況を変更する権限がありません"); const e = J(MGR()).base.evdb.find((q) => q.seq === v.evSel); need(e, "イベントを選びます"); e.st = st; return `対処状況を「${st}」にしました`; },
  iActOn(ix, el) { need(iviewAlive(), "マネージャーに接続できません"); IM().actions[+ix].on = el.checked; return el.checked ? "有効にしました" : "無効にしました"; },
  iActDel(ix) { need(iviewAlive(), "マネージャーに接続できません"); IM().actions.splice(+ix, 1); return "削除しました"; },
  iActAdd() {
    need(iviewAlive(), "マネージャーに接続できません"); need(S.pc.iview.lv.includes("JP1_Console_Admin"), "自動アクションの設定には JP1_Console_Admin が必要です");
    const f = F("iact"); const id = (f.id || "").trim().replace(/^0x/i, ""); need(!id || /^[0-9A-Fa-f]{1,8}$/.test(id), "イベント ID は 16 進数で書きます（例: 00004107）"); need((f.cmd || "").trim(), "実行するコマンドを入力します");
    const target = (f.target || "jp1mgr01").trim(); need(S.m[target] || ALLSV.includes(target), `実行ホスト ${target} がありません`);
    IM().actions.push({ on: true, name: (f.name || "").trim() || "自動アクション" + (IM().actions.length + 1), cond: { id: id ? id.padStart(8, "0").toUpperCase() : "", sev: f.sev || [], host: (f.host || "").trim(), msg: (f.msg || "").trim() }, target, user: (f.user || "jp1admin").trim(), cmd: f.cmd.trim() }); S.ui.f.iact = {}; return "自動アクションを追加しました";
  },
  iHierAdd() { need(iviewAlive(), "マネージャーに接続できません"); const h = (fv("icf", "host") || "").trim(); need(ALLSV.includes(h) && h !== "jp1mgr01", "エージェントにするホスト名（ap01・ap02・db01・nnmi01）を入れます"); const i = IM(); if (!i.hier.includes(h)) i.hier.push(h); F("icf").host = ""; return `${h} を追加しました（まだ反映していません）`; },
  iHierDel(h) { const i = IM(); i.hier = i.hier.filter((x) => x !== h); return `${h} を外しました`; },
  iApply() { need(iviewAlive(), "マネージャーに接続できません"); const r = imApply(); const ng = r.filter((x) => !x.ok); return ng.length ? `${r.length - ng.length} 台に反映、${ng.length} 台で失敗しました` : `${r.length} 台に反映しました`; },
  // ブラウザ
  bQuick(u) { S.pc.browser.url = u; },
  iovLogin() { const r = webOpen(); need(r.kind === "iov", "ページを開き直します"); const f = F("iovl"); const lg = jp1Login(r.m, (f.user || "").trim(), f.pw || ""); if (!lg.ok) { S.ui.iovErr = lg.e; bad(lg.e); } if (!levelsOf(lg.auth, lg.user).some((l) => l.startsWith("JP1_Console_"))) { S.ui.iovErr = "JP1/IM の権限（JP1_Console_Admin など）がありません"; bad(S.ui.iovErr); } S.pc.browser.sess.iov = lg.user; S.ui.iovErr = ""; f.pw = ""; S.track.iovLogin = true; return "ログインしました"; },
  iovLogout() { S.pc.browser.sess.iov = null; },
  pfmLogin() { const r = webOpen(); need(r.kind === "pfm", "ページを開き直します"); const f = F("pfml"); if ((f.user || "").trim().toUpperCase() !== "ADMINISTRATOR" || (f.pw || "") !== "") { S.ui.pfmErr = "ユーザー名またはパスワードが正しくありません（初期ユーザーは ADMINISTRATOR・パスワードなし）"; bad(S.ui.pfmErr); } S.pc.browser.sess.pfm = "ADMINISTRATOR"; S.ui.pfmErr = ""; S.track.pfmLogin = true; return "ログインしました"; },
  pfmLogout() { S.pc.browser.sess.pfm = null; },
  pfmTab(a) { S.ui.pfmTab = a; },
  pfmSel(a) { S.ui.pfmSel = a; },
  pfmRep(a) { S.ui.pfmRep = a; },
  pfmCopy(src) { const n = (fv("pfmc", "name") || "").trim(); pfmCopyTable(src, n); S.ui.pfmSel = n; F("pfmc").name = ""; return `アラームテーブル ${n} を作りました`; },
  pfmSave(n) {
    const p = PFM(); const t = p.tables[n]; need(t && !t.tmpl, "テンプレートは編集できません"); const f = F("pal_" + n);
    t.alarms.forEach((a, k) => { const w = +fv("pal_" + n, "w" + k, a.warn), e = +fv("pal_" + n, "e" + k, a.err); need(w >= 0 && w <= 100 && e >= 0 && e <= 100 && w <= e, `${a.name}：しきい値は 0〜100 で、警告 ≦ 異常 にします`); a.warn = w; a.err = e; a.on = !!fv("pal_" + n, "on" + k, a.on); });
    t.jp1 = !!fv("pal_" + n, "jp1", t.jp1);
    const ids = fv("pbind_" + n, "ids", Object.keys(p.bind).filter((q) => p.bind[q] === n)) || [];
    for (const id of Object.keys(p.agents)) { if (ids.includes(id)) { if (p.bind[id] !== n) { p.bind[id] = n; p.state[id] = {}; } } else if (p.bind[id] === n) { delete p.bind[id]; delete p.state[id]; } }
    delete S.ui.f["pbind_" + n]; void f; return "保存しました";
  },
  nnmLogin() { const r = webOpen(); need(r.kind === "nnm", "ページを開き直します"); const f = F("nnml"); const n = J(r.m).nnmi; need(n.run, "NNMi が起動していません（ovstart）"); if ((f.user || "").trim() !== "system" || f.pw !== n.pw) { S.ui.nnmErr = "ユーザー名またはパスワードが正しくありません"; bad(S.ui.nnmErr); } S.pc.browser.sess.nnm = "system"; S.ui.nnmErr = ""; f.pw = ""; S.track.nnmLogin = true; return "ログインしました"; },
  nnmLogout() { S.pc.browser.sess.nnm = null; },
  nnmTab(a) { S.ui.nnmTab = a; },
  nnmCommAdd() { const c = (fv("nnmc", "c") || "").trim(); need(c, "コミュニティ文字列を入れます"); const n = NNM(); if (!n.comm.includes(c)) n.comm.push(c); F("nnmc").c = ""; return "追加しました"; },
  nnmCommDel(c) { const n = NNM(); n.comm = n.comm.filter((x) => x !== c); return "削除しました"; },
  nnmSeedAdd() { const h = (fv("nnms", "h") || "").trim(); need(h, "ホスト名か IP を入れます"); const n = NNM(); if (!n.seeds.includes(h)) n.seeds.push(h); F("nnms").h = ""; return "シードを追加しました"; },
  nnmSeedDel(h) { const n = NNM(); n.seeds = n.seeds.filter((x) => x !== h); return "削除しました"; },
  nnmDisc() { const n = NNM(); need(n.run, "NNMi が起動していません"); n.auto = !!fv("nnmd", "auto", n.auto); need(n.seeds.length, "シードを 1 つ以上登録します"); const f = nnmDiscover(); return f.length ? `${f.length} 台の機器を検出しました` : "機器を検出できませんでした（コミュニティ文字列とシードを確認します）"; },
  nnmEg() { const eg = J(M("nnmi01")).imeg; eg.conv = !!fv("nnmeg", "conv", eg.conv); eg.sev = fv("nnmeg", "sev", eg.sev) || []; delete S.ui.f.nnmeg; return eg.conv ? "JP1 イベントへの変換を有効にしました" : "変換を無効にしました"; },
  // 構成図・受信箱
  linkUp(a) { delete S.net.down[a]; return "ケーブルを戻しました。NNMi が次の確認（5 分ごと）で回復を検知します"; },
  mailOpen(k) { k = +k; const m = S.mail[k]; if (m) m.read = true; S.ui.mail = S.ui.mail === k ? null : k; },
};
const CA2 = { aGen(arg, v) { S.pc.aview.gen = v; S.ui.amonJob = null; return "世代を切り替えました"; } };
