// ===== JP1/AJS3（ユニット定義・スケジュール・実行エージェント・実行と監視） =====
function freshAjs(m) {
  return { run: false, svc: "AJSROOT1", agents: { "@SYSTEM": { host: hn(m), cmt: "マネージャー自身" } }, units: { "/": { ty: "g", name: "/", cal: null } }, reg: {}, gens: [], seq: 100, started: false };
}
const AJS = () => (S.m.jp1mgr01 && S.m.jp1mgr01.jp1.ajs) || null;
const MGR = () => S.m.jp1mgr01;
const JST_DONE = ["正常終了", "警告検出終了", "異常検出終了", "起動失敗", "強制終了", "未実行終了"];
const JST_BAD = ["異常検出終了", "起動失敗", "強制終了"];
const JTYPE = { uj: "UNIX ジョブ", flwj: "ファイル監視ジョブ", ruj: "リカバリー UNIX ジョブ", evsj: "JP1 イベント送信ジョブ" };
function unitPath(a) { const p = (a || "").replace(/^AJSROOT1:/, ""); return p.startsWith("/") ? p.replace(/\/+$/, "") || "/" : "/" + p; }
function unitAt(p) { const a = AJS(); return a && a.units[p]; }
function parentGroup(p) { const pp = parentOf(p); return unitAt(pp); }
function groupCal(p) { let q = parentOf(p); while (q) { const u = unitAt(q); if (u && u.ty === "g" && u.cal) return u.cal; if (q === "/") break; q = parentOf(q); } return null; }
// ---- ユニットの作成（View とコマンドで共通） ----
function ajsNewGroup(path, cmt) { const a = AJS(); path = unitPath(path); if (a.units[path]) throw new Error(`ユニット ${path} はすでにあります`); const par = unitAt(parentOf(path)); if (!par || par.ty !== "g") throw new Error("上位はジョブグループである必要があります"); if (!/^[^\/\s:]{1,30}$/.test(baseOf(path))) throw new Error("ユニット名は 30 バイト以内で、/ : 空白は使えません"); a.units[path] = { ty: "g", name: baseOf(path), cmt: cmt || "", cal: null }; }
function ajsNewNet(path, cmt) { const a = AJS(); path = unitPath(path); if (a.units[path]) throw new Error(`ユニット ${path} はすでにあります`); const par = unitAt(parentOf(path)); if (!par || par.ty !== "g") throw new Error("ルートジョブネットはジョブグループの下に作ります"); if (!/^[^\/\s:]{1,30}$/.test(baseOf(path))) throw new Error("ユニット名は 30 バイト以内で、/ : 空白は使えません"); a.units[path] = { ty: "n", name: baseOf(path), cmt: cmt || "", agent: "", jobs: [], sched: null, keep: 5 }; }
function ajsDelUnit(path) { const a = AJS(); path = unitPath(path); if (path === "/") throw new Error("ルートは削除できません"); if (Object.keys(a.reg).some((p) => p === path || p.startsWith(path + "/"))) throw new Error("実行登録されているジョブネットを含むため削除できません。先に登録解除します"); for (const k of Object.keys(a.units)) if (k === path || k.startsWith(path + "/")) delete a.units[k]; }
function ajsJob(net, o) { const u = unitAt(net); if (!u || u.ty !== "n") throw new Error("ジョブネットが見つかりません"); if (!/^[^\/\s:]{1,30}$/.test(o.name || "")) throw new Error("ジョブ名を指定します（30 バイト以内、/ : 空白は使えません）"); if (u.jobs.some((j) => j.name === o.name && j !== o._orig)) throw new Error(`ジョブ ${o.name} はすでにあります`); return u; }
// ---- スケジュール ----
function isOpen(cal, key) { if (!cal) return true; if ((cal.on || []).includes(key)) return true; if ((cal.off || []).includes(key)) return false; const d = new Date(Date.parse(key + "T12:00:00+09:00")).getUTCDay(); return cal.week[d] !== false; }
function addDays(key, n) { return dayKey(Date.parse(key + "T12:00:00+09:00") + n * 86400e3); }
function nextRun(u, path, from) {
  const sc = u.sched; if (!sc || !sc.date || !sc.time) return null;
  const cal = groupCal(path); const [hh, mm] = sc.time.split(":").map(Number);
  for (let i = 0; i < 800; i++) {
    let cand = null;
    if (sc.cyc === "none" && i > 0) return null;
    if (sc.cyc === "day" || sc.cyc === "none") cand = addDays(sc.date, i);
    else if (sc.cyc === "week") cand = addDays(sc.date, i * 7);
    else if (sc.cyc === "month") { const d = new Date(Date.parse(sc.date + "T12:00:00+09:00")); d.setUTCMonth(d.getUTCMonth() + i); cand = dayKey(d.getTime()); }
    let k = cand;
    if (!isOpen(cal, k)) {
      if (sc.hol === "skip") k = null;
      else if (sc.hol === "before") { let q = k; for (let n = 0; n < 30 && !isOpen(cal, q); n++) q = addDays(q, -1); k = q; }
      else if (sc.hol === "after") { let q = k; for (let n = 0; n < 30 && !isOpen(cal, q); n++) q = addDays(q, 1); k = q; }
    }
    if (k) { const t = atDay(k, hh, mm); if (t >= from) return t; }
  }
  return null;
}
// ---- 実行登録・世代 ----
function genId() { const a = AJS(); return "@A" + ++a.seq; }
function ajsEntry(path, mode, user) {
  const a = AJS(); path = unitPath(path); const u = unitAt(path);
  if (!a.run) throw new Error("JP1/AJS3 が起動していません");
  if (!u || u.ty !== "n") throw new Error(`ルートジョブネット ${path} がありません`);
  if (!u.jobs.length) throw new Error("ジョブネットにジョブが 1 つもありません");
  if (a.reg[path]) throw new Error("すでに実行登録されています（登録解除してから登録し直します）");
  if (mode === "plan") { const t = nextRun(u, path, S.clock); if (!t) throw new Error("スケジュールが定義されていないか、今後の実行予定がありません（スケジュール定義を確認します）"); a.reg[path] = { mode, user, at: S.clock }; a.gens.push(newGen(path, t, user)); }
  else { a.reg[path] = { mode: "now", user, at: S.clock }; const g = newGen(path, S.clock, user); a.gens.push(g); }
  ajsStep();
  return path;
}
function newGen(path, at, user) { const u = unitAt(path); return { gid: genId(), path, at, st: "開始時刻待ち", user, start: null, end: null, hold: !!(u && u.holdNext), jobs: {} }; }
function ajsLeave(path) { const a = AJS(); path = unitPath(path); if (!a.reg[path]) throw new Error("実行登録されていません"); if (a.gens.some((g) => g.path === path && g.st === "実行中")) throw new Error("実行中の世代があります。終了を待つか、強制終了してから登録解除します"); delete a.reg[path]; a.gens = a.gens.filter((g) => !(g.path === path && (g.st === "開始時刻待ち" || g.st === "保留中"))); }
function gensOf(path) { const a = AJS(); return a ? a.gens.filter((g) => g.path === path) : []; }
function curGen(path) { const L = gensOf(path); return L.find((g) => g.st === "実行中") || L.filter((g) => JST_DONE.includes(g.st) || g.st === "保留中").slice(-1)[0] || L.find((g) => g.st === "開始時刻待ち") || null; }
function netStatus(path) { const a = AJS(); if (!a.reg[path]) { const L = gensOf(path); return L.length ? L[L.length - 1].st : "未登録"; } const g = curGen(path); return g ? g.st : "未計画"; }
function evAjs(id, sev, code, msg) { const m = MGR(); if (m) registerEvent(m, { id, sev, msg: `${code} ${msg}`, prod: "/HITACHI/JP1/AJS2", user: "root" }); }
function startGen(g) {
  const u = unitAt(g.path); g.st = "実行中"; g.start = S.clock; g.jobs = {};
  for (const j of u.jobs) g.jobs[j.name] = { st: j.prev && j.prev.length ? "先行終了待ち" : "実行待ち", def: clone(j) };
  evAjs("00004102", "Information", "KAVS0260-I", `ジョブネットが開始しました。(ジョブネット名: AJSROOT1:${g.path} : ${g.gid})`);
}
function finishGen(g) {
  const L = Object.values(g.jobs);
  for (const j of L) if (!JST_DONE.includes(j.st)) j.st = "未実行終了";
  const bad = L.some((j) => JST_BAD.includes(j.st) && j.def.ty !== "ruj"), warn = L.some((j) => j.st === "警告検出終了");
  g.st = g.killed ? "強制終了" : bad ? "異常検出終了" : warn ? "警告検出終了" : "正常終了"; g.end = S.clock;
  if (g.st === "異常検出終了" || g.st === "強制終了") evAjs("00004104", "Error", "KAVS0262-E", `ジョブネットが異常終了しました。(ジョブネット名: AJSROOT1:${g.path} : ${g.gid})`);
  else if (warn) evAjs("00004108", "Warning", "KAVS0268-W", `ジョブネットが警告終了しました。(ジョブネット名: AJSROOT1:${g.path} : ${g.gid})`);
  else evAjs("00004103", "Information", "KAVS0261-I", `ジョブネットが正常終了しました。(ジョブネット名: AJSROOT1:${g.path} : ${g.gid})`);
  const a = AJS(); const r = a.reg[g.path]; const u = unitAt(g.path);
  if (r && r.mode === "plan" && u && !gensOf(g.path).some((x) => x.st === "開始時刻待ち")) { const t = nextRun(u, g.path, Math.max(S.clock, g.at) + 60000); if (t) a.gens.push(newGen(g.path, t, r.user)); }
  if (r && r.mode === "now") delete a.reg[g.path];
  // 古い世代を消す（保存世代数）
  const keep = (u && u.keep) || 5; const done = gensOf(g.path).filter((x) => JST_DONE.includes(x.st)); if (done.length > keep) { const drop = done.slice(0, done.length - keep); a.gens = a.gens.filter((x) => !drop.includes(x)); }
}
// ジョブを実行先に投入する
function submitJob(g, name) {
  const j = g.jobs[name]; const d = j.def; const a = AJS(); const mgr = MGR();
  j.start = S.clock; j.msg = ""; j.out = ""; j.err = ""; j.rc = null;
  const ag = d.agent || unitAt(g.path).agent || "@SYSTEM"; j.agent = ag;
  const fail = (msg) => { j.st = "起動失敗"; j.end = S.clock; j.msg = msg; evAjs("00004107", "Error", "KAVS0265-E", `ジョブが異常終了しました。(ジョブ名: AJSROOT1:${g.path}/${name} : ${g.gid}) ${msg}`); };
  const A_ = a.agents[ag]; if (!A_) return fail(`実行エージェント ${ag} が登録されていません（マネージャーで ajsagtadd を実行して追加します）`);
  const host = A_.host; j.host = host;
  let tm = null;
  if (host === hn(mgr)) tm = mgr;
  else {
    const c = tcpConnect(mgr, host, 20242); if (!c.ok) return fail(`実行エージェント ${ag}（${host}:20242）に接続できません：${c.e}`);
    tm = c.dst; if (!(tm.jp1.ajsagt && tm.jp1.ajsagt.run)) return fail(`実行先 ${host} で JP1/AJS3 - Agent が起動していません`);
    const back = tcpConnect(tm, hn(mgr), 20243); if (!back.ok) return fail(`実行先 ${host} からマネージャー（${hn(mgr)}:20243）へ接続できません：${back.e}`);
  }
  if (!J(tm).base.run) return fail(`実行先 ${host} で JP1/Base が起動していません`);
  const um = mapUser(tm, g.user, hn(mgr)); if (!um.ok) return fail(`実行先 ${host} で ${um.e}（jp1BsUmap.conf と jbsmkumap）`);
  let os = um.os;
  if (d.user) { const e = J(tm).base.umap.find((q) => q.jp1 === g.user && (q.host === "*" || q.host === hn(mgr))); if (!e.os.includes(d.user)) return fail(`実行ユーザー ${d.user} は、JP1 ユーザー ${g.user} のマッピング先に含まれていません`); os = d.user; }
  j.os = os; j.tm = tm.id;
  if (d.ty === "flwj") { j.st = "実行中"; j.watch = true; return; }
  if (d.ty === "evsj") { registerEvent(tm, { id: d.evid || "00000201", sev: d.evsev || "Information", msg: d.evmsg || `ジョブネット ${g.path} からの通知`, prod: "/HITACHI/JP1/AJS2", user: os }); j.st = "実行中"; j.res = { rc: 0, o: "", e: "" }; j.due = S.clock + 5000; return; }
  const sp = normPath("/", d.script || "", "/"); const n = tm.fs[sp];
  if (!d.script || !n || n.t !== "f") return fail(`実行先 ${host} に実行ファイル ${d.script || "（未指定）"} がありません`);
  if (!canExec(tm, os, n)) return fail(`実行ファイル ${d.script} に実行権限がありません（OS ユーザー ${os}）`);
  const r = runScript(tm, sp, os, (d.params || "").split(/\s+/).filter(Boolean));
  j.st = "実行中"; j.res = r; j.due = S.clock + Math.max(15, r.dur || 0) * 1000;
}
function endJob(g, name) {
  const j = g.jobs[name]; const d = j.def; const r = j.res || { rc: 0, o: "", e: "" };
  j.rc = r.c; j.out = r.o; j.err = r.e; j.end = S.clock;
  const errTh = d.errTh === "" || d.errTh == null ? 0 : +d.errTh, warnTh = d.warnTh === "" || d.warnTh == null ? null : +d.warnTh;
  j.st = r.c > errTh ? "異常検出終了" : warnTh != null && r.c > warnTh ? "警告検出終了" : "正常終了";
  if (j.st === "異常検出終了") evAjs("00004107", "Error", "KAVS0265-E", `ジョブが異常終了しました。(ジョブ名: AJSROOT1:${g.path}/${name} : ${g.gid}) 戻り値=${r.c}`);
  if (j.st === "警告検出終了") evAjs("00004109", "Warning", "KAVS0269-W", `ジョブが警告終了しました。(ジョブ名: AJSROOT1:${g.path}/${name} : ${g.gid}) 戻り値=${r.c}`);
  if (typeof scanTraps === "function") scanTraps();
}
function ajsStep() {
  const a = AJS(); if (!a || !a.run) return;
  for (let pass = 0; pass < 6; pass++) {
    let changed = false;
    for (const g of a.gens.slice()) {
      if (g.st === "開始時刻待ち" && S.clock >= g.at) { if (g.hold) { g.st = "保留中"; } else startGen(g); changed = true; }
      if (g.st !== "実行中") continue;
      for (const [name, j] of Object.entries(g.jobs)) {
        if (j.st === "実行中" && j.watch) { const tm = S.m[j.tm]; const f = j.def.file && tm && tm.fs[normPath("/", j.def.file, "/")]; if (f) { j.st = "正常終了"; j.end = S.clock; j.rc = 0; j.out = `ファイル ${j.def.file} の作成を検知しました。`; changed = true; } continue; }
        if (j.st === "実行中" && j.due && S.clock >= j.due) { endJob(g, name); changed = true; continue; }
        if (j.st === "先行終了待ち" || j.st === "実行待ち") {
          if (j.hold) continue;
          const prev = j.def.prev || []; const ps = prev.map((p) => g.jobs[p]).filter(Boolean);
          if (!ps.every((p) => JST_DONE.includes(p.st))) continue;
          const anyBad = ps.some((p) => JST_BAD.includes(p.st) || p.st === "未実行終了");
          if (j.def.ty === "ruj") { if (ps.some((p) => JST_BAD.includes(p.st))) { submitJob(g, name); } else { j.st = "未実行終了"; j.end = S.clock; } changed = true; continue; }
          if (anyBad) continue; // 先行が異常なら実行しない（ジョブネット終了時に未実行終了になる）
          submitJob(g, name); changed = true;
        }
      }
      const L = Object.values(g.jobs);
      const running = L.some((j) => j.st === "実行中");
      const runnable = L.some((j) => (j.st === "先行終了待ち" || j.st === "実行待ち") && !j.hold && (j.def.prev || []).every((p) => g.jobs[p] && JST_DONE.includes(g.jobs[p].st)) && (j.def.ty === "ruj" || !(j.def.prev || []).some((p) => JST_BAD.includes(g.jobs[p].st) || g.jobs[p].st === "未実行終了")));
      const heldWait = L.some((j) => j.hold && !JST_DONE.includes(j.st));
      if (!running && !runnable && !heldWait) { finishGen(g); changed = true; }
    }
    if (!changed) break;
  }
}
function ajsNextEvent(now) { const a = AJS(); if (!a || !a.run) return null; let t = null; for (const g of a.gens) { if (g.st === "開始時刻待ち" && g.at > now) t = t == null ? g.at : Math.min(t, g.at); if (g.st === "実行中") for (const j of Object.values(g.jobs)) if (j.st === "実行中" && j.due && j.due > now) t = t == null ? j.due : Math.min(t, j.due); } return t; }
function ajsOnStart(m) { const a = J(m).ajs; for (const [p, r] of Object.entries(a.reg)) { if (r.mode === "plan" && !a.gens.some((g) => g.path === p && (g.st === "開始時刻待ち" || g.st === "実行中"))) { const u = a.units[p]; const t = u && nextRun(u, p, S.clock); if (t) a.gens.push(newGen(p, t, r.user)); } } for (const g of a.gens) if (g.st === "実行中") for (const j of Object.values(g.jobs)) if (j.st === "実行中" && !j.watch) { j.st = "強制終了"; j.end = S.clock; j.msg = "JP1/AJS3 の停止中に実行していたため強制終了になりました"; } }
// ---- 操作 ----
function ajsRerun(path, from) {
  const g = gensOf(unitPath(path)).filter((x) => JST_DONE.includes(x.st)).slice(-1)[0]; if (!g) throw new Error("再実行できる世代（終了した世代）がありません");
  if (!["異常検出終了", "警告検出終了", "強制終了"].includes(g.st) && !from) throw new Error("正常終了した世代です。再実行するジョブを指定します");
  const u = unitAt(g.path); const down = new Set();
  const addDown = (n) => { if (down.has(n)) return; down.add(n); for (const j of u.jobs) if ((j.prev || []).includes(n)) addDown(j.name); };
  if (from) addDown(from); else for (const [n, j] of Object.entries(g.jobs)) if (JST_BAD.includes(j.st) && j.def.ty !== "ruj") addDown(n);
  for (const n of down) { const def = u.jobs.find((j) => j.name === n); g.jobs[n] = { st: (def.prev || []).filter((p) => !down.has(p)).every((p) => ["正常終了", "警告検出終了"].includes(g.jobs[p].st)) ? "実行待ち" : "先行終了待ち", def: clone(def) }; }
  for (const [n, j] of Object.entries(g.jobs)) if (j.st === "未実行終了" && !down.has(n) && j.def.ty !== "ruj") { const def = u.jobs.find((x) => x.name === n); g.jobs[n] = { st: "先行終了待ち", def: clone(def) }; }
  g.st = "実行中"; g.end = null; g.killed = false; g.rerun = (g.rerun || 0) + 1;
  evAjs("00004102", "Information", "KAVS0260-I", `ジョブネットが開始しました。(ジョブネット名: AJSROOT1:${g.path} : ${g.gid})（再実行）`);
  ajsStep(); return g;
}
function ajsKill(path) { const g = gensOf(unitPath(path)).find((x) => x.st === "実行中"); if (!g) throw new Error("実行中の世代がありません"); for (const j of Object.values(g.jobs)) if (j.st === "実行中") { j.st = "強制終了"; j.end = S.clock; j.msg = "強制終了されました"; } g.killed = true; finishGen(g); return g; }
function ajsHold(path, on) { path = unitPath(path); const u = unitAt(path); const L = gensOf(path).filter((g) => ["開始時刻待ち", "保留中"].includes(g.st)); if (!L.length && on) { u.holdNext = true; return; } for (const g of L) { g.hold = on; if (!on && g.st === "保留中") { startGen(g); } } u.holdNext = false; ajsStep(); }

// ---- コマンド ----
const ajsSvcGuard = (x) => { const a = J(x.m).ajs; if (!a || !a.run) return E("スケジューラーサービス(AJSROOT1)が起動していません（jajs_spmd で起動します）"); return null; };
function ajsStatusText(m) {
  const j = J(m); const run = j.ajs ? j.ajs.run : j.ajsagt && j.ajsagt.run; if (!run) return "KNAD3691-I 全てのプロセスが停止しています。\n";
  const pid = (i) => 5000 + i * 9 + m.boot * 5;
  return j.ajs ? `プロセス名        プロセスID\njajs_dbmd_JF0     ${pid(1)}\njajs_hstd         ${pid(2)}\njajs_agtd         ${pid(3)}\njajs_schd         ${pid(4)}\nKNAD3690-I 稼働状態の通知処理が終了しました。\n` : `プロセス名        プロセスID\njajs_agtd         ${pid(3)}\nKNAD3690-I 稼働状態の通知処理が終了しました。\n`;
}
function ajsStart(m) { const j = J(m); const t = j.ajs || j.ajsagt; if (!j.base.run) return "JP1/Base が起動していません。先に JP1/Base を起動します（/etc/opt/jp1base/jbs_start）"; if (t.run) return "JP1/AJS3 はすでに起動しています"; t.run = true; if (j.ajs) { ajsOnStart(m); evAjs("00004100", "Information", "KAVS0200-I", "スケジューラーサービスが開始しました。(AJSROOT1)"); } log(m, "jajs_spmd", "JP1/AJS3 started"); return null; }
jdef("ajsm|ajsa", "jajs_spmd", (x) => { const nr = needRoot(x, "jajs_spmd"); if (nr) return nr; const e = ajsStart(x.m); if (e) return E(e); return R("KNAD3604-I JP1/AJS3 の起動が完了しました。\n"); });
jdef("ajsm|ajsa", "jajs_start", (x) => { const nr = needRoot(x, "jajs_start"); if (nr) return nr; if (!autoLine(x.m, "/etc/opt/jp1ajs2/jajs_start")) return R("（/etc/opt/jp1ajs2/jajs_start の起動処理がコメントアウトされているため、何もしませんでした。手動で起動するなら jajs_spmd、自動起動にするなら # を外します）\n"); const e = ajsStart(x.m); if (e) return E(e); return R("KNAD3604-I JP1/AJS3 の起動が完了しました。\n" + ajsStatusText(x.m)); });
jdef("ajsm|ajsa", "jajs_spmd_stop jajs_stop", (x) => { const nr = needRoot(x, "jajs_spmd_stop"); if (nr) return nr; const j = J(x.m); const t = j.ajs || j.ajsagt; if (!t.run) return E("KNAD3691-I 全てのプロセスが停止しています。"); t.run = false; log(x.m, "jajs_spmd", "JP1/AJS3 stopped"); return R("JP1/AJS3 を停止しました。\n"); });
jdef("ajsm|ajsa", "jajs_spmd_status", (x) => { const t = ajsStatusText(x.m); const j = J(x.m); return (j.ajs || j.ajsagt).run ? R(t) : { o: t, e: "", c: 4 }; });
jdef("ajsm|ajsa", "jajs_log.sh", () => R("資料を /tmp/jp1ajs2_log に採取しました。\n"));
jdef("ajsm", "ajsagtadd", (x, a) => { const g = ajsSvcGuard(x); if (g) return g; const gi = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; }; const n = gi("-a"), h = gi("-s"); if (!n || !h) return E("使用法: ajsagtadd -a 実行エージェント名 -s 実行ホスト名 [-c コメント]"); const ag = J(x.m).ajs.agents; if (ag[n]) return E(`実行エージェント ${n} はすでに登録されています`); if (resolve(x.m, h) == null || resolve(x.m, h) === "NXDOMAIN") return { o: "", e: `（注意）${h} の名前を解決できません。実行時に接続できないので、DNS か /etc/hosts を確認します\n`, c: 0, _a: (ag[n] = { host: h, cmt: gi("-c") || "" }) }; ag[n] = { host: h, cmt: gi("-c") || "" }; return R(""); });
jdef("ajsm", "ajsagtdel", (x, a) => { const i = a.indexOf("-a"); const n = i >= 0 ? a[i + 1] : null; const ag = J(x.m).ajs.agents; if (!ag[n]) return E(`実行エージェント ${n} は登録されていません`); if (n === "@SYSTEM") return E("@SYSTEM は削除できません"); delete ag[n]; return R(""); });
jdef("ajsm", "ajsagtalt", (x, a) => { const gi = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; }; const n = gi("-a"); const ag = J(x.m).ajs.agents; if (!ag[n]) return E(`実行エージェント ${n} は登録されていません`); if (gi("-s")) ag[n].host = gi("-s"); return R(""); });
jdef("ajsm", "ajsagtshow", (x, a) => { const g = ajsSvcGuard(x); if (g) return g; const ag = J(x.m).ajs.agents; const L = Object.entries(ag); return R("AGENT              HOST                 STATUS     COMMENT\n" + L.map(([n, v]) => { const st = v.host === hn(x.m) ? "Normal" : (() => { const c = tcpConnect(x.m, v.host, 20242); return c.ok && c.dst.jp1.ajsagt && c.dst.jp1.ajsagt.run ? "Normal" : "Disconnect"; })(); return `${n.padEnd(18)} ${v.host.padEnd(20)} ${st.padEnd(10)} ${v.cmt || ""}`; }).join("\n") + "\n"); });
function argUnit(a) { const pos = a.filter((v, i) => !v.startsWith("-") && !["-F", "-t", "-B"].includes(a[i - 1])); return pos[pos.length - 1]; }
jdef("ajsm", "ajsentry", (x, a) => { const g = ajsSvcGuard(x); if (g) return g; const p = argUnit(a); if (!p) return E("使用法: ajsentry [-F AJSROOT1] [-n] ルートジョブネット名"); try { ajsEntry(p, a.includes("-n") ? "now" : "plan", "jp1admin"); } catch (er) { return E(er.message); } return R(""); });
jdef("ajsm", "ajsleave", (x, a) => { const g = ajsSvcGuard(x); if (g) return g; try { ajsLeave(argUnit(a)); } catch (er) { return E(er.message); } return R(""); });
jdef("ajsm", "ajsrerun", (x, a) => { const g = ajsSvcGuard(x); if (g) return g; try { ajsRerun(argUnit(a)); } catch (er) { return E(er.message); } return R(""); });
jdef("ajsm", "ajskill", (x, a) => { const g = ajsSvcGuard(x); if (g) return g; try { ajsKill(argUnit(a)); } catch (er) { return E(er.message); } return R(""); });
jdef("ajsm", "ajsintrpt", (x, a) => { const g = ajsSvcGuard(x); if (g) return g; return R("（演習環境では中断の代わりに、View の「保留」を使います）\n"); });
jdef("ajsm", "ajsstatus", (x) => { const a = J(x.m).ajs; return R(`AJSROOT1  ${a.run ? "稼働中" : "停止"}  組み込みDB(_JF0) ${a.run ? "稼働中" : "停止"}\n`); });
jdef("ajsm", "ajsshow", (x, a) => {
  const g0 = ajsSvcGuard(x); if (g0) return g0; const p = unitPath(argUnit(a) || "/"); const A_ = J(x.m).ajs; const u = A_.units[p]; if (!u) return E(`指定されたユニット(${p})は存在しません。`);
  const rowNet = (q) => { const g = curGen(q); return `${q.padEnd(28)} ${netStatus(q).padEnd(10)} ${g && g.start ? fmtT(g.start, { sec: false }) : g && g.st === "開始時刻待ち" ? "予定 " + fmtT(g.at, { sec: false }) : "--"}  ${g && g.end ? fmtT(g.end, { sec: false }) : "--"}  ${g ? g.gid : ""}`; };
  let t = "ユニット名                    状態       開始日時            終了日時           実行ID\n";
  if (u.ty === "g") { const kids = Object.keys(A_.units).filter((k) => k !== p && parentOf(k) === p && A_.units[k].ty === "n"); t += kids.map(rowNet).join("\n") + (kids.length ? "\n" : "（ルートジョブネットはありません）\n"); }
  else { t += rowNet(p) + "\n"; const g = curGen(p); if (g && g.st !== "開始時刻待ち") for (const [n, j] of Object.entries(g.jobs)) t += `  ${(p + "/" + n).padEnd(26)} ${j.st.padEnd(10)} ${j.start ? fmtT(j.start, { sec: false }) : "--"}  ${j.end ? fmtT(j.end, { sec: false }) : "--"}  ${j.rc != null ? "戻り値=" + j.rc : ""}\n`; }
  return R(t);
});
function unitText(p, u) {
  if (u.ty === "g") return `unit=${p},,jp1admin,;\n{\n\tty=g;\n${u.cmt ? `\tcm="${u.cmt}";\n` : ""}${u.cal ? `\top=${u.cal.week.map((o, i) => (o === false ? "" : ["su", "mo", "tu", "we", "th", "fr", "sa"][i])).filter(Boolean).join(",")};\n${(u.cal.off || []).map((d) => `\tcl=${d.replace(/-/g, "/")};\n`).join("")}` : ""}}\n`;
  let t = `unit=${p},,jp1admin,;\n{\n\tty=n;\n${u.cmt ? `\tcm="${u.cmt}";\n` : ""}${u.sched ? `\tsd=1,${u.sched.date.replace(/-/g, "/")};\n\tst=1,${u.sched.time};\n\tcy=1,(1,${{ day: "d", week: "w", month: "m", none: "n" }[u.sched.cyc]});\n\tsh=1,${{ skip: "n", before: "b", after: "a", ignore: "i" }[u.sched.hol || "skip"]};\n` : ""}\tgty=${u.keep || 5};\n`;
  for (const j of u.jobs) for (const pv of j.prev || []) t += `\tar=(f=${pv},t=${j.name});\n`;
  t += "}\n";
  for (const j of u.jobs) t += `unit=${p}/${j.name},,jp1admin,;\n{\n\tty=${{ uj: "j", flwj: "flwj", ruj: "rj", evsj: "evsj" }[j.ty]};\n${j.agent ? `\tex="${j.agent}";\n` : ""}${j.script ? `\tsc="${j.script}";\n` : ""}${j.params ? `\tprm="${j.params}";\n` : ""}${j.user ? `\teu=${j.user};\n` : ""}${j.file ? `\tflwf="${j.file}";\n` : ""}${j.warnTh !== "" && j.warnTh != null ? `\twth=${j.warnTh};\n` : ""}\ttho=${j.errTh === "" || j.errTh == null ? 0 : j.errTh};\n}\n`;
  return t;
}
jdef("ajsm", "ajsprint", (x, a) => { const g0 = ajsSvcGuard(x); if (g0) return g0; const p = unitPath(argUnit(a) || "/"); const A_ = J(x.m).ajs; if (!A_.units[p]) return E(`指定されたユニット(${p})は存在しません。`); const keys = Object.keys(A_.units).filter((k) => k !== "/" && (p === "/" || k === p || k.startsWith(p + "/"))).sort(); return R(keys.map((k) => unitText(k, A_.units[k])).join("")); });
jdef("ajsm", "ajsdefine", (x, a) => {
  const g0 = ajsSvcGuard(x); if (g0) return g0; const f = a.filter((v) => !v.startsWith("-"))[0]; if (!f) return E("使用法: ajsdefine [-f] 定義ファイル"); const t = readF(x.m, normPath(x.m.cwd, f, home(x.m, x.user))); if (t == null) return E(`${f} がありません`);
  const A_ = J(x.m).ajs; const blocks = [...t.matchAll(/unit=([^,]+),[^;]*;\s*\{([^}]*)\}/g)]; if (!blocks.length) return E("定義ファイルにユニットがありません");
  let n = 0;
  for (const [, p, body] of blocks) {
    const kv = (k) => { const mm = body.match(new RegExp("\\t?" + k + "=([^;]*);")); return mm ? mm[1].replace(/^"|"$/g, "") : null; };
    const ty = kv("ty");
    if (ty === "g") { if (!A_.units[p]) A_.units[p] = { ty: "g", name: baseOf(p), cmt: kv("cm") || "", cal: null }; const op = kv("op"); if (op) A_.units[p].cal = { week: ["su", "mo", "tu", "we", "th", "fr", "sa"].map((d) => op.split(",").includes(d)), off: [...body.matchAll(/cl=([\d\/]+);/g)].map((q) => q[1].replace(/\//g, "-")), on: [] }; n++; }
    else if (ty === "n") { const u = (A_.units[p] = { ty: "n", name: baseOf(p), cmt: kv("cm") || "", agent: "", jobs: [], sched: null, keep: +(kv("gty") || 5) }); const sd = kv("sd"), st = kv("st"), cy = kv("cy"), sh = kv("sh"); if (sd && st) u.sched = { date: sd.split(",")[1].replace(/\//g, "-"), time: st.split(",")[1], cyc: { d: "day", w: "week", m: "month", n: "none" }[(cy || "").match(/,(\w)\)/)?.[1] || "d"], hol: { n: "skip", b: "before", a: "after", i: "ignore" }[(sh || "").split(",")[1] || "n"] }; u._ar = [...body.matchAll(/ar=\(f=([^,]+),t=([^)]+)\);/g)].map((q) => [q[1], q[2]]); n++; }
    else { const np = parentOf(p); const u = A_.units[np]; if (!u) continue; const jt = { j: "uj", flwj: "flwj", rj: "ruj", evsj: "evsj" }[ty] || "uj"; u.jobs = u.jobs.filter((q) => q.name !== baseOf(p)); u.jobs.push({ name: baseOf(p), ty: jt, agent: kv("ex") || "", script: kv("sc") || "", params: kv("prm") || "", user: kv("eu") || "", file: kv("flwf") || "", warnTh: kv("wth") ?? "", errTh: kv("tho") ?? "", prev: (u._ar || []).filter((q) => q[1] === baseOf(p)).map((q) => q[0]) }); n++; }
  }
  for (const u of Object.values(A_.units)) delete u._ar;
  return R(`${n} 個のユニットを定義しました。\n`);
});
