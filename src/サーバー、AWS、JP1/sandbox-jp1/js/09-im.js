// ===== JP1/IM3 - Manager（統合コンソール・IM 構成管理・自動アクション・インテリジェント統合管理基盤） =====
function freshIm() { return { db: false, dbOn: false, cfdb: false, cf: false, gndb: false, gn: false, run: false, auto: true, ever: false, actions: [], actLog: [], hosts: [], hier: [], applied: null, tree: false, treeAt: null, actSeq: 0 }; }
const IM = () => (S.m.jp1mgr01 && S.m.jp1mgr01.jp1.im) || null;
const imGuard = (x) => { const i = J(x.m).im; if (!i) return E("JP1/IM - Manager がインストールされていません"); return null; };
jdef("imm", "jcodbsetup", (x, a) => { const nr = needRoot(x, "jcodbsetup"); if (nr) return nr; const i = J(x.m).im; if (!a.includes("-f")) return E("使用法: jcodbsetup -f セットアップ情報ファイル [-q]\n  例: /opt/jp1imm/bin/imdb/jcodbsetup -f /etc/opt/jp1imm/conf/imdb/setup/jimdbsetupinfo.conf -q"); const f = a[a.indexOf("-f") + 1]; if (readF(x.m, normPath(x.m.cwd, f, "/root")) == null) return E(`セットアップ情報ファイル ${f} がありません`); if (i.db) return E("統合監視 DB はすでにセットアップされています"); i.db = true; return R("統合監視 DB（IM データベース）を作成しています...\n統合監視 DB のセットアップが正常終了しました。\n次に jcoimdef -db ON で統合監視 DB を有効にします。\n"); });
jdef("imm", "jcfdbsetup", (x, a) => { const nr = needRoot(x, "jcfdbsetup"); if (nr) return nr; const i = J(x.m).im; if (!a.includes("-s")) return E("使用法: jcfdbsetup -s [-q]"); if (!i.db) return E("先に統合監視 DB をセットアップします（jcodbsetup）"); if (i.run) return E("JP1/IM - Manager を停止してから実行します（jco_spmd_stop）"); i.cfdb = true; return R("IM 構成管理 DB のセットアップが正常終了しました。\n次に jcoimdef -cf ON で IM 構成管理を有効にします。\n"); });
jdef("imm", "jimgndbsetup", (x, a) => { const nr = needRoot(x, "jimgndbsetup"); if (nr) return nr; const i = J(x.m).im; if (!i.db) return E("先に統合監視 DB をセットアップします（jcodbsetup）"); if (i.run) return E("JP1/IM - Manager を停止してから実行します（jco_spmd_stop）"); i.gndb = true; i.gn = true; return R("インテリジェント統合管理データベースのセットアップが正常終了しました。\n（統合オペレーション・ビューアーが使えるようになります）\n"); });
jdef("imm", "jimdbstatus", (x) => { const i = J(x.m).im; return R(`IM データベース: ${i.db ? (i.run ? "稼働中" : "停止") : "未セットアップ"}\n`); });
jdef("imm", "jcoimdef", (x, a) => {
  const i = J(x.m).im; const gi = (k) => { const ix = a.indexOf(k); return ix >= 0 ? (a[ix + 1] || "").toUpperCase() : null; };
  if (!a.length) return R(`統合監視 DB（-db）       : ${i.dbOn ? "ON" : "OFF"}\nIM 構成管理（-cf）       : ${i.cf ? "ON" : "OFF"}\nインテリジェント統合管理基盤 : ${i.gn ? "ON" : "OFF"}\n`);
  const nr = needRoot(x, "jcoimdef"); if (nr) return nr;
  if (gi("-db")) { if (gi("-db") === "ON" && !i.db) return E("統合監視 DB がセットアップされていません（jcodbsetup）"); i.dbOn = gi("-db") === "ON"; }
  if (gi("-cf")) { if (gi("-cf") === "ON" && !i.cfdb) return E("IM 構成管理 DB がセットアップされていません（jcfdbsetup）"); i.cf = gi("-cf") === "ON"; }
  return R("設定を変更しました。JP1/IM - Manager の再起動後に有効になります。\n");
});
function imStart(m) { const j = J(m); const i = j.im; if (!j.base.run) return "JP1/Base が起動していません。先に JP1/Base を起動します（jbs_start）"; if (!isAuthServer(m) && !(j.base.authSrv)) return "認証サーバが設定されていません（jbssetusrsrv）。JP1/IM - Manager は JP1 ユーザーの認証に認証サーバを使います"; if (i.run) return "JP1/IM - Manager はすでに起動しています"; i.run = true; i.ever = true; log(m, "jco_spmd", "JP1/IM - Manager started"); return null; }
jdef("imm", "jco_start", (x) => { const nr = needRoot(x, "jco_start"); if (nr) return nr; const e = imStart(x.m); if (e) return E(e); return R("JP1/IM - Manager を起動しています...\n" + imStatusText(x.m)); });
jdef("imm", "jco_spmd_stop jco_stop", (x) => { const nr = needRoot(x, "jco_spmd_stop"); if (nr) return nr; const i = J(x.m).im; if (!i.run) return E("KAVB3691-I 全てのプロセスが停止しています。"); i.run = false; return R("JP1/IM - Manager を停止しました。\n"); });
function imStatusText(m) { const i = J(m).im; if (!i.run) return "KAVB3691-I 全てのプロセスが停止しています。\n"; const p = (n) => 6000 + n * 11 + m.boot * 7; return `プロセス名        プロセスID\nevflow            ${p(1)}\njcamain           ${p(2)}\nevtcon            ${p(3)}\njcsmain           ${p(4)}\n${i.cf ? `jcfmain           ${p(5)}\n` : ""}${i.gn ? `jddmain           ${p(6)}\n` : ""}KAVB3690-I 稼働状態の通知処理が終了しました。\n`; }
jdef("imm", "jco_spmd_status", (x) => { const t = imStatusText(x.m); return J(x.m).im.run ? R(t) : { o: t, e: "", c: 4 }; });
jdef("imm", "jco_spmd_reload", (x) => (J(x.m).im.run ? R("定義を再読み込みしました。\n") : E("JP1/IM - Manager が起動していません")));
jdef("imm", "jcochstat", (x, a) => R("（演習環境では、対処状況は IM - View のイベントコンソールで変更します）\n"));
jdef("imm", "jcoevtreport", (x) => { const L = J(x.m).base.evdb.slice(-50); return R("重大度,登録時刻,登録ホスト名,イベントID,メッセージ,対処状況\n" + L.map((e) => `${e.sev},${fmtT(e.arv)},${e.host},${e.id},"${e.msg}",${e.st}`).join("\n") + "\n"); });
// ---- メール通知（jimmail） ----
function mailConf(m) { const t = readF(m, "/etc/opt/jp1imm/conf/jimmail/jimmail.conf") || ""; const g = (k) => ((t.match(new RegExp("^" + k + "=(.*)$", "m")) || [])[1] || "").trim(); return { srv: g("SMTPServer"), port: +(g("SMTPPort") || 25), from: g("FromMailAddress") || "jp1@lab.local" }; }
jdef("imm", "jimmail", (x, a) => {
  const m = x.m; const gi = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const to = gi("-to"); if (!to) return E("使用法: jimmail -to 宛先 -s 件名 -b 本文");
  const c = mailConf(m); if (!c.srv) return E("SMTP サーバーが設定されていません（/etc/opt/jp1imm/conf/jimmail/jimmail.conf の SMTPServer）");
  const ip = resolve(m, c.srv); if (!ip || ip === "NXDOMAIN") return E(`SMTP サーバー ${c.srv} の名前を解決できません`);
  const inf = LAB.infra[ip]; if (!inf || !inf.smtp || c.port !== 25 || !reach(m, ip).ok) return E(`SMTP サーバー ${c.srv}:${c.port} に接続できません`);
  sendMail(to, gi("-s") || "(件名なし)", (gi("-b") || "").replace(/\\n/g, "\n"), c.from); return R("");
});
// ---- 自動アクション ----
function actMatch(c, e) {
  if (c.id && parseInt(c.id, 16) !== parseInt(e.id, 16)) return false;
  if (c.sev && c.sev.length && !c.sev.includes(e.sev)) return false;
  if (c.host && c.host !== e.host) return false;
  if (c.msg && !e.msg.includes(c.msg)) return false;
  return true;
}
let actDepth = 0;
function imOnEvent(m, e) {
  const i = J(m).im; if (!i || !i.run || actDepth > 1) return;
  for (const ac of i.actions) {
    if (!ac.on || !actMatch(ac.cond, e)) continue;
    actDepth++;
    try { runAction(m, ac, e); } finally { actDepth--; }
  }
}
function runAction(m, ac, e) {
  const i = J(m).im; const rec = { seq: ++i.actSeq, at: S.clock, ev: e.seq, name: ac.name, host: ac.target || hn(m), cmd: "", st: "", out: "" };
  const cmd = (ac.cmd || "").replace(/\$EVID/g, e.id).replace(/\$EVHOST/g, e.host).replace(/\$EVSEV/g, e.sev).replace(/\$EVMSG/g, e.msg.replace(/"/g, "'")).replace(/\$EVDATE/g, fmtT(e.at, { date: true })).replace(/\$EVTIME/g, fmtT(e.at, { time: true }));
  rec.cmd = cmd;
  let tm = m;
  if (rec.host !== hn(m)) { const c = tcpConnect(m, rec.host, 20238); if (!c.ok) { rec.st = "実行失敗"; rec.out = `実行先 ${rec.host} の JP1/Base に接続できません（${c.e}）`; i.actLog.unshift(rec); return; } tm = c.dst; }
  if (!J(tm).base.run) { rec.st = "実行失敗"; rec.out = "実行先の JP1/Base が停止しています"; i.actLog.unshift(rec); return; }
  const um = mapUser(tm, ac.user || "jp1admin", hn(m)); if (!um.ok) { rec.st = "実行失敗"; rec.out = `実行先 ${rec.host} で ${um.e}`; i.actLog.unshift(rec); return; }
  const r = shell(tm, cmd, um.os); rec.st = r.c === 0 ? "終了" : "終了（戻り値 " + r.c + "）"; rec.out = ((r.o || "") + (r.e || "")).trim().slice(0, 300); rec.rc = r.c; i.actLog.unshift(rec);
  if (i.actLog.length > 100) i.actLog.length = 100;
}
// ---- IM 構成管理（システム階層の反映） ----
function imApply() {
  const m = MGR(); const i = IM(); const res = [];
  if (!i.run || !i.cf) throw new Error("IM 構成管理が使えません（jcfdbsetup → jcoimdef -cf ON → JP1/IM - Manager を再起動）");
  for (const h of i.hier) {
    const c = tcpConnect(m, h, 20306); if (!c.ok) { res.push({ h, ok: false, e: `${h} の JP1/Base（20306/tcp）に接続できません：${c.e}` }); continue; }
    const c2 = tcpConnect(m, h, 20600); if (!c2.ok) { res.push({ h, ok: false, e: `${h} の JP1/Base（20600/tcp）に接続できません：${c2.e}` }); continue; }
    const am = c.dst; const back = tcpConnect(am, hn(m), 20098); if (!back.ok) { res.push({ h, ok: false, e: `${h} からマネージャー（${hn(m)}:20098）へ接続できません：${back.e}` }); continue; }
    const txt = `# IM 構成管理が作成した転送設定（マネージャー ${hn(m)} へ転送）\nto-upper\n${hn(m)}\nE.SEVERITY IN Emergency Alert Critical Error Warning\nend-to\n`;
    wfile(am, "/etc/opt/jp1base/conf/event/servers/default/forward", txt); J(am).base.fwd = [{ hosts: [hn(m)], to: hn(m), cond: ["E.SEVERITY IN Emergency Alert Critical Error Warning"] }]; J(am).base.mgr = hn(m); retryForward(am);
    res.push({ h, ok: true });
  }
  i.applied = { at: S.clock, res };
  return res;
}
jdef("imm", "jddcreatetree", (x) => { const i = J(x.m).im; if (!i.run || !i.gn) return E("インテリジェント統合管理基盤が起動していません（jimgndbsetup のあと JP1/IM - Manager を起動）"); if (!i.applied) return E("IM 構成管理のシステム構成がまだ反映されていません（IM - View の IM 構成管理で反映します）"); i.treeDraft = true; return R("IM 管理ノードの関連ファイルを作成しました。\n次に jddupdatetree で反映します。\n"); });
jdef("imm", "jddupdatetree", (x) => { const i = J(x.m).im; if (!i.treeDraft) return E("先に jddcreatetree を実行します"); i.tree = true; i.treeAt = S.clock; return R("システムの構成（IM 管理ノード）を更新しました。統合オペレーション・ビューアーで確認できます。\n"); });
// 統合オペレーション・ビューアーのツリー
function imTree() {
  const m = MGR(); const i = IM(); if (!i || !i.tree) return null;
  const sevRank = (s) => SEVS.indexOf(s);
  const worst = (host) => { let w = null; for (const e of J(m).base.evdb) if (e.host === host && e.st !== "処理済み" && sevRank(e.sev) <= 4) if (w == null || sevRank(e.sev) < sevRank(w)) w = e.sev; return w; };
  const hosts = [hn(m), ...i.hier];
  const nodes = hosts.map((h) => ({ h, sev: worst(h), role: (SV[h] || {}).role || "" }));
  const a = AJS(); const nets = a ? Object.keys(a.units).filter((p) => a.units[p].ty === "n").map((p) => ({ p, st: netStatus(p) })) : [];
  return { nodes, nets };
}
