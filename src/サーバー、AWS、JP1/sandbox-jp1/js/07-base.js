// ===== JP1 製品のインストールと JP1/Base（認証・ユーザーマッピング・イベントサービス・ログファイルトラップ） =====
const PRODUCTS = {
  base: { name: "JP1/Base", ver: "13-50", dir: "/opt/jp1base" },
  ajsm: { name: "JP1/Automatic Job Management System 3 - Manager", ver: "13-50", needs: ["base"], excl: ["ajsa"], dir: "/opt/jp1ajs2" },
  ajsa: { name: "JP1/Automatic Job Management System 3 - Agent", ver: "13-50", needs: ["base"], excl: ["ajsm"], dir: "/opt/jp1ajs2" },
  imm: { name: "JP1/Integrated Management 3 - Manager", ver: "13-50", needs: ["base"], dir: "/opt/jp1cons" },
  pfmm: { name: "JP1/Performance Management - Manager", ver: "13-00", excl: ["pfmb"], dir: "/opt/jp1pc" },
  pfmwc: { name: "JP1/Performance Management - Web Console", ver: "13-00", dir: "/opt/jp1pcwebcon" },
  pfmb: { name: "JP1/Performance Management - Base", ver: "13-00", excl: ["pfmm"], dir: "/opt/jp1pc" },
  pfmu: { name: "JP1/Performance Management - Agent Option for Platform (UNIX)", ver: "13-00", needs: ["pfmb|pfmm"], dir: "/opt/jp1pc/agtu" },
  nnmi: { name: "JP1/Network Node Manager i", ver: "13-00", dir: "/opt/OV" },
  imeg: { name: "JP1/Integrated Management 3 - Event Gateway for Network Node Manager i", ver: "13-00", needs: ["base", "nnmi"], dir: "/opt/jp1imeg" },
};
const PRODKEYS = ["base", "ajsm", "ajsa", "imm", "pfmm", "pfmwc", "pfmb", "pfmu", "nnmi", "imeg"];
const has = (m, k) => !!(m && m.jp1 && m.jp1.prod[k]);
const J = (m) => m.jp1;
const hn = (m) => m.hostname.split(".")[0];
// JP1 のコマンド（製品が入っていないと「コマンドが見つかりません」）
const JCMD = {}; // コマンド名 → 必要な製品
function jdef(prods, names, fn) {
  const need = prods.split("|");
  for (const n of names.split(" ")) {
    JCMD[n] = need;
    CMD[n] = (x, a, stdin) => {
      if (!need.some((k) => has(x.m, k))) return E(`-bash: ${n}: コマンドが見つかりません`, 127);
      return fn(x, a, stdin);
    };
  }
}
const BIN = {
  base: ["/opt/jp1base/bin", "jbs_spmd_status jbs_spmd_stop jbs_spmd_reload jbssetusrsrv jbslistsrv jbsadduser jbsrmuser jbslistuser jbschgpasswd jbsaclreload jbslistacl jbsmkumap jbsgetumap jbsrmumap jevsend jevstat jevreload jevlogstart jevlogstat jevlogstop jbsgetcnf jbssetcnf jp1ping jbs_log.sh jevexport"],
  baseetc: ["/etc/opt/jp1base", "jbs_start jbs_stop"],
  ajsm: ["/opt/jp1ajs2/bin", "jajs_spmd jajs_spmd_stop jajs_spmd_status ajsagtadd ajsagtdel ajsagtshow ajsagtalt ajsentry ajsleave ajsshow ajsplan ajsrerun ajskill ajsprint ajsdefine ajsintrpt ajsstatus jajs_log.sh"],
  ajsmetc: ["/etc/opt/jp1ajs2", "jajs_start jajs_stop"],
  ajsa: ["/opt/jp1ajs2/bin", "jajs_spmd jajs_spmd_stop jajs_spmd_status jajs_log.sh"],
  ajsaetc: ["/etc/opt/jp1ajs2", "jajs_start jajs_stop"],
  imm: ["/opt/jp1cons/bin", "jco_spmd_status jco_spmd_stop jco_spmd_reload jcoimdef jimmail jcochstat jcoevtreport"],
  immetc: ["/etc/opt/jp1cons", "jco_start jco_stop"],
  immdb: ["/opt/jp1imm/bin/imdb", "jcodbsetup jcfdbsetup jimgndbsetup jimdbstatus"],
  immdd: ["/opt/jp1imm/bin", "jddcreatetree jddupdatetree"],
  pfmm: ["/opt/jp1pc/tools", "jpcspm jpctool jpcconf"],
  pfmb: ["/opt/jp1pc/tools", "jpcspm jpctool jpcconf"],
  pfmwc: ["/opt/jp1pcwebcon/tools", "jpcwstart jpcwstop"],
  nnmi: ["/opt/OV/bin", "ovstart ovstop ovstatus nnmversion.ovpl"],
};
function placeBins(m, key) {
  for (const k of [key, key + "etc", key + "db", key + "dd"]) {
    const b = BIN[k]; if (!b) continue;
    for (const c of b[1].split(" ")) wfile(m, `${b[0]}/${c}`, `#!jp1:${c}\n# ${PRODUCTS[key] ? PRODUCTS[key].name : ""} のコマンド（演習環境のスタブ）\n`, { mode: "755" });
  }
}
// フルパスで指定されたコマンドを探す（/opt/jp1base/bin/jbsadduser、./setup、自作スクリプト）
function pathCmd(x, name) {
  const m = x.m; const p = normPath(m.cwd, name, home(m, x.user));
  const n = m.fs[p];
  if (!n) return () => E(`-bash: ${name}: そのようなファイルやディレクトリはありません`, 127);
  if (n.t === "d") return () => E(`-bash: ${name}: ディレクトリです`, 126);
  const c = n.c || "";
  const mj = c.match(/^#!jp1:(\S+)/);
  if (mj) { const fn = CMD[mj[1]]; return fn || (() => E(`-bash: ${name}: 実行できません`, 126)); }
  if (!canExec(m, x.user, n)) return () => E(`-bash: ${name}: 許可がありません`, 126);
  return (xx, args) => { const r = runScript(m, p, xx.user, args); return { o: r.o, e: r.e, c: r.c }; };
}
function canExec(m, user, n) { const md = String(n.mode).padStart(3, "0").slice(-3); if (user === "root") return /[1357]/.test(md); const d = n.u === user ? md[0] : (m.users[user] && m.users[user].groups.includes(n.g)) ? md[1] : md[2]; return /[1357]/.test(d); }
// シェルスクリプトを1行ずつ実行する（簡易）。sleep の秒数は所要時間として返す
function runScript(m, path, user, args = []) {
  const txt = readF(m, path) || ""; let o = "", e = "", c = 0, dur = 0, setE = false;
  const lines = txt.split("\n");
  for (let raw of lines) {
    let l = raw.trim(); if (!l || l.startsWith("#")) continue;
    l = l.replace(/\$(\d)/g, (_, i) => args[+i - 1] || "").replace(/\$\?/g, String(c)).replace(/\$0/g, path);
    if (/^set\s+-e/.test(l)) { setE = true; continue; }
    const ex = l.match(/^exit(?:\s+(\d+))?\s*$/); if (ex) { c = ex[1] ? +ex[1] : c; return { o, e, c, dur }; }
    const sl = l.match(/^sleep\s+(\d+)\s*$/); if (sl) { dur += +sl[1]; c = 0; continue; }
    const r = shell(m, l, user); o += r.o || ""; e += r.e || ""; c = r.c || 0;
    if (setE && c !== 0) return { o, e, c, dur };
  }
  return { o, e, c, dur };
}

// ---- 製品のインストール（日立 PP インストーラーの簡略版） ----
function mediaSetup(m) {
  mkdirp(m, "/media/jp1/X64LIN");
  wfile(m, "/media/jp1/X64LIN/setup", "#!jp1:setup\n", { mode: "555" });
  wfile(m, "/media/jp1/README.txt", "JP1 Version 13 提供媒体（演習用）\n\nインストール方法：\n  # /media/jp1/X64LIN/setup /media/jp1\n\n表示された一覧から、インストールする製品の番号を入力します。\n", { mode: "444" });
}
def("setup", (x, a) => {
  const m = x.m; if (!isRoot(x)) return E("setup: root 権限で実行してください（sudo -i で root になります）");
  if (!a[0] && m.cwd !== "/media/jp1/X64LIN") return E("使用法: /media/jp1/X64LIN/setup /media/jp1");
  return ppMenu(m);
});
function ppMenu(m) {
  const rows = PRODKEYS.map((k, i) => `  ${String(i + 1).padStart(2)}  ${PRODUCTS[k].name.padEnd(74)} ${PRODUCTS[k].ver}  ${has(m, k) ? "インストール済み" : ""}`).join("\n");
  const txt = `Hitachi PP Installer（演習用の簡略表示）\n  ホスト: ${hn(m)}\n  番号  製品名${" ".repeat(70)}版\n${rows}\n`;
  return { o: txt, c: 0, prompt: { text: "インストールする製品の番号を , 区切りで入力（例: 1,2  /  q で終了）:", fn: (v) => ppInstall(m, v) } };
}
function ppInstall(m, v) {
  v = (v || "").trim(); if (!v || v === "q") return R("（インストーラーを終了しました）\n");
  const nums = v.split(/[,\s]+/).filter(Boolean).map((n) => +n);
  if (nums.some((n) => !(n >= 1 && n <= PRODKEYS.length))) return E(`番号が正しくありません: ${v}`);
  const keys = [...new Set(nums.map((n) => PRODKEYS[n - 1]))];
  const will = new Set([...PRODKEYS.filter((k) => has(m, k)), ...keys]);
  for (const k of keys) {
    const p = PRODUCTS[k];
    for (const x of p.excl || []) if (will.has(x)) return E(`${p.name} と ${PRODUCTS[x].name} は同じホストにインストールできません。`);
    for (const nd of p.needs || []) if (!nd.split("|").some((q) => will.has(q))) return E(`${p.name} の前提製品（${nd.split("|").map((q) => PRODUCTS[q].name).join(" または ")}）がインストールされていません。先に（または同時に）インストールします。`);
  }
  const order = PRODKEYS.filter((k) => keys.includes(k) && !has(m, k));
  if (!order.length) return R("選んだ製品はすべてインストール済みです。\n");
  if (order.includes("nnmi")) return { o: "", c: 0, prompt: { text: "JP1/NNMi のシステムアカウント（system）のパスワードを設定します:", secret: true, fn: (pw) => { if ((pw || "").length < 6) return E("パスワードは 6 文字以上にします。もう一度インストーラーを実行してください"); m._nnmPw = pw; return doInstall(m, order); } } };
  return doInstall(m, order);
}
function doInstall(m, order) {
  let t = "";
  for (const k of order) { installProd(m, k); t += `${PRODUCTS[k].name} ${PRODUCTS[k].ver} のインストールが正常終了しました。\n`; }
  log(m, "hitachi_setup", "installed: " + order.map((k) => PRODUCTS[k].name).join(", "));
  t += "\n次の作業：各製品のセットアップ（設定と起動）を行います。\n";
  return R(t);
}
function installProd(m, k) {
  const j = J(m); j.prod[k] = PRODUCTS[k].ver; placeBins(m, k);
  if (k === "base") {
    wfile(m, "/etc/opt/jp1base/conf/user_acl/JP1_UserLevel", "# JP1 ユーザーの操作権限（JP1 資源グループ=権限レベル）\n# 書式: JP1ユーザー名:JP1資源グループ名=権限レベル名[,権限レベル名...]\n#   例: jp1admin:*=JP1_AJS_Admin,JP1_Console_Admin\n# 編集したら jbsaclreload で反映します（認証サーバで実行）\n");
    wfile(m, "/etc/opt/jp1base/conf/user_acl/jp1BsUmap.conf", "# ユーザーマッピング定義（JP1 ユーザー → このホストの OS ユーザー）\n# 書式: JP1ユーザー名:サーバホスト名:OSユーザー名[:OSユーザー名...]\n#   サーバホスト名は、要求を出すホスト（マネージャーなど）。* はすべてのホスト\n#   例: jp1admin:*:root\n# 編集したら jbsmkumap で反映します\n");
    wfile(m, "/etc/opt/jp1base/conf/event/servers/default/forward", "# JP1 イベントの転送設定（イベントサーバ " + hn(m) + "）\n# 書式:\n#   to-upper\n#   転送先ホスト名\n#   転送条件（例: E.SEVERITY IN Emergency Alert Critical Error Warning）\n#   end-to\n# 編集したら jevreload で反映します\n");
    wfile(m, "/etc/opt/jp1base/conf/event/servers/default/conf", "# イベントサーバ設定（演習用の抜粋）\nports " + hn(m) + " jp1imevt jp1imevtapi\nremote-server " + hn(m) + " keep-alive\n");
    mkdirp(m, "/etc/opt/jp1base/conf/logtrap");
    wfile(m, "/etc/opt/jp1base/conf/logtrap/sample.conf.model", "# ログファイルトラップの動作定義ファイル（サンプル）\nFILETYPE=SEQ\n# ACTDEF=<重大度>イベントID \"抽出する正規表現\"\nACTDEF=<Error>00000111 \"ERROR\"\nACTDEF=<Warning>00000112 \"WARN\"\n");
    mkdirp(m, "/var/opt/jp1base/log");
  }
  if (k === "ajsm" || k === "ajsa") {
    wfile(m, "/etc/opt/jp1ajs2/jajs_start", "#!/bin/sh\n# JP1/AJS3 の自動起動（システム起動時に実行される）\n# 初期状態では起動処理がコメントアウトされています。\n# 自動起動するには、次の行の先頭の # を外します。\n#/opt/jp1ajs2/bin/jajs_spmd >/dev/null 2>/dev/null\n", { mode: "755" });
    mkdirp(m, "/etc/opt/jp1ajs2/conf"); mkdirp(m, "/var/opt/jp1ajs2/log");
    if (k === "ajsm") j.ajs = freshAjs(m); else j.ajsagt = { run: false, auto: false };
  }
  if (k === "imm") {
    wfile(m, "/etc/opt/jp1imm/conf/imdb/setup/jimdbsetupinfo.conf", "# IM データベースのセットアップ情報ファイル（演習用）\nIMDBDIR=/var/opt/jp1imm/database\nIMDBPORT=20700\nIMDBSIZE=S\n");
    wfile(m, "/etc/opt/jp1imm/conf/jimmail/jimmail.conf", "# jimmail（メール通知コマンド）の設定（演習用）\n# 送信に使う SMTP サーバー\nSMTPServer=\nSMTPPort=25\n# 差出人\nFromMailAddress=jp1-alert@lab.local\n");
    j.im = freshIm();
  }
  if (k === "pfmm") { wfile(m, "/opt/jp1pc/jpchosts", "# PFM のホスト情報（演習用）\n"); j.pfm = freshPfm(); }
  if (k === "pfmb") j.pfmagt = j.pfmagt || { mgrhost: null, run: false, auto: true, agt: false };
  if (k === "pfmu") { j.pfmagt = j.pfmagt || { mgrhost: null, run: false, auto: true, agt: false }; j.pfmagt.agt = true; if (has(m, "pfmm")) j.pfm.localAgt = true; }
  if (k === "pfmwc") { wfile(m, "/opt/jp1pcwebcon/conf/config.xml", "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<!-- PFM - Web Console の設定（演習用の抜粋） -->\n<vsa>\n  <vserver-connection>\n    <param name=\"host\" value=\"localhost\"/>\n    <param name=\"port\" value=\"22286\"/>\n  </vserver-connection>\n</vsa>\n"); if (j.pfm) j.pfm.wc = { run: false }; else j.pfmwc = { run: false }; }
  if (k === "nnmi") j.nnmi = freshNnm(m._nnmPw || "system"), delete m._nnmPw;
  if (k === "imeg") j.imeg = { conv: false, sev: ["Critical", "Major"] };
}

// ---- JP1 のポート（待ち受け） ----
const JP1PORT = {
  20098: "jp1imevt", 20099: "jp1imevtapi", 20237: "jp1imrt", 20238: "jp1imcmda", 20239: "jp1imcmdc", 20240: "jp1bsuser", 20306: "jp1bsplugin", 20600: "jp1bscom",
  20241: "jp1ajs2qman", 20242: "jp1ajs2qagt", 20243: "jp1ajs2qnfy", 20244: "jp1ajs2monitor", 20245: "jp1ajs2report", 20246: "jp1ajs2eamgr", 20247: "jp1ajs2eaagt",
  20115: "jp1imevtcon", 20305: "jp1imcss", 20702: "jp1imcf", 20703: "jddmain",
  22285: "jp1pcnsvr", 22286: "jp1pcvsvr", 22350: "jp1pcstatsvr", 20358: "pfm-webconsole", 80: "nnm-http", 162: "snmptrap",
};
function jp1Listen(m, port) {
  const j = m.jp1; if (!j) return null;
  const b = j.base.run;
  if (b && [20098, 20099, 20237, 20238, 20239, 20306, 20600].includes(port)) return "jbs_spmd";
  if (b && port === 20240 && j.base.authSrv && j.base.authSrv[0] === hn(m)) return "jbssessionmgr";
  if (j.ajs && j.ajs.run && [20241, 20242, 20243, 20244, 20245, 20246].includes(port)) return "jajs_spmd";
  if (j.ajsagt && j.ajsagt.run && [20242, 20247].includes(port)) return "jajs_spmd";
  if (j.im && j.im.run && [20115, 20305].includes(port)) return "jco_spmd";
  if (j.im && j.im.run && j.im.cf && port === 20702) return "jcfmain";
  if (j.im && j.im.run && j.im.gn && port === 20703) return "jddmain";
  if (j.pfm && j.pfm.run && [22285, 22286, 22350].includes(port)) return "jpcnsvr";
  if (j.pfm && j.pfm.wc && j.pfm.wc.run && port === 20358) return "jpcwebcon";
  if (j.nnmi && j.nnmi.run && port === 80) return "nnm-jboss";
  return null;
}
function jp1SsRows(m) { const r = []; for (const p of Object.keys(JP1PORT).map(Number)) { const n = jp1Listen(m, p); if (n) r.push([p, n]); } return r; }

// ---- 起動・停止 ----
function baseStart(m) {
  const b = J(m).base; if (b.run) return "JP1/Base はすでに起動しています。";
  b.run = true; b.since = S.clock; log(m, "jbs_spmd", "JP1/Base started"); return null;
}
function baseStop(m) {
  const j = J(m);
  if (j.ajs && j.ajs.run) return "JP1/AJS3 が起動中です。先に JP1/AJS3 を停止します（jajs_spmd_stop）。停止は「上位の製品から順に」が原則です";
  if (j.ajsagt && j.ajsagt.run) return "JP1/AJS3 が起動中です。先に JP1/AJS3 を停止します（jajs_spmd_stop）";
  if (j.im && j.im.run) return "JP1/IM - Manager が起動中です。先に停止します（jco_spmd_stop）";
  if (j.ajs || j.im) S.track.cleanStop = { boot: m.boot, at: S.clock };
  j.base.run = false; for (const t of j.base.traps) t.run = false; log(m, "jbs_spmd", "JP1/Base stopped"); return null;
}
function jp1AutoStart(m) {
  const j = J(m);
  if (has(m, "base") && j.base.auto) { j.base.run = true; for (const t of j.base.traps) if (t.auto) t.run = true; }
  if (j.ajs) j.ajs.run = j.base.run && autoLine(m, "/etc/opt/jp1ajs2/jajs_start") ? true : false;
  if (j.ajsagt) j.ajsagt.run = j.base.run && autoLine(m, "/etc/opt/jp1ajs2/jajs_start") ? true : false;
  if (j.im) j.im.run = j.base.run && j.im.auto && j.im.ever ? true : false;
  if (j.pfm) { j.pfm.run = j.pfm.auto !== false && j.pfm.setup; if (j.pfm.wc) j.pfm.wc.run = j.pfm.wc.auto && j.pfm.run; }
  if (j.pfmagt) { j.pfmagt.run = !!(j.pfmagt.auto && (has(m, "pfmm") ? j.pfm.run : !!j.pfmagt.mgrhost) && j.pfmagt.agt && j.pfmagt.ever); }
  if (j.nnmi) j.nnmi.run = true;
  if (j.ajs && j.ajs.run) ajsOnStart(m);
}
const autoLine = (m, p) => /^\s*\/opt\/jp1(ajs2|cons)\/bin\/(jajs_spmd|jco_spmd)\b/m.test(readF(m, p) || "");
jdef("base", "jbs_start", (x) => { const nr = needRoot(x, "jbs_start"); if (nr) return nr; const m = x.m; const e = baseStart(m); if (e) return E(e); for (const t of J(m).base.traps) if (t.auto) t.run = true; return R(`JP1/Base を起動しています...\n${baseStatusText(m)}`); });
jdef("base", "jbs_stop jbs_spmd_stop", (x) => { const nr = needRoot(x, "jbs_spmd_stop"); if (nr) return nr; const e = baseStop(x.m); if (e) return E(e); return R("JP1/Base を停止しました。\n"); });
jdef("base", "jbs_spmd_reload", (x) => { if (!J(x.m).base.run) return E("KAVB3691-I 全てのプロセスが停止しています。"); return R("JP1/Base の定義を再読み込みしました。\n"); });
function baseStatusText(m) {
  const b = J(m).base; if (!b.run) return "KAVB3691-I 全てのプロセスが停止しています。\n";
  const pid = (i) => 4000 + i * 7 + m.boot * 3;
  return `プロセス名        プロセスID\njbssessionmgr     ${pid(1)}\njbsroute          ${pid(2)}\njcocmd            ${pid(3)}\njbsplugind        ${pid(4)}\njbshcd            ${pid(5)}\nKAVB3690-I 稼働状態の通知処理が終了しました。\n`;
}
jdef("base", "jbs_spmd_status", (x) => { const r = baseStatusText(x.m); return J(x.m).base.run ? R(r) : { o: r, e: "", c: 4 }; });
jdef("base", "jevstat", (x) => { const b = J(x.m).base; if (!b.run) return { o: "イベントサーバ " + hn(x.m) + " は停止しています。\n", e: "", c: 1 }; return R(`イベントサーバ ${hn(x.m)} は稼働中です。\n  プロセス  jevservice  ${4100 + x.m.boot}\n  イベント数  ${b.evdb.length}\n  転送設定    ${b.fwd.length ? b.fwd.map((f) => f.to).join(", ") : "（なし）"}\n  転送待ち    ${b.fwdq.length} 件\n`); });

// ---- 認証サーバと JP1 ユーザー ----
jdef("base", "jbssetusrsrv", (x, a) => { const nr = needRoot(x, "jbssetusrsrv"); if (nr) return nr; const pos = a.filter((v) => !v.startsWith("-")); if (!pos[0]) return E("使用法: jbssetusrsrv プライマリ認証サーバ名 [セカンダリ認証サーバ名]"); if (validIp(pos[0])) return E("認証サーバはホスト名で指定します（IP アドレスは指定できません）"); J(x.m).base.authSrv = pos.slice(0, 2); return R(""); });
jdef("base", "jbslistsrv", (x) => { const b = J(x.m).base; if (!b.authSrv) return E("認証サーバが設定されていません（jbssetusrsrv で設定します）"); return R(b.authSrv.map((s, i) => `${i ? "セカンダリ" : "プライマリ"} 認証サーバ: ${s}  ${authReach(x.m, s).ok ? "（稼働中）" : "（接続できません）"}`).join("\n") + "\n"); });
// 認証サーバに接続できるか
function authReach(m, srv) {
  const sm = S.m[srv] || Object.values(S.m).find((q) => hn(q) === srv);
  if (sm === m) return J(m).base.run ? { ok: true, sm } : { ok: false, e: "JP1/Base が起動していません" };
  const c = tcpConnect(m, srv, 20240); if (!c.ok) return { ok: false, e: `認証サーバ ${srv} に接続できません（${c.e}）` };
  return { ok: true, sm: c.dst };
}
function authServerOf(m) { const b = J(m).base; if (!b.authSrv) return { ok: false, e: "認証サーバが設定されていません（jbssetusrsrv）" }; for (const s of b.authSrv) { const r = authReach(m, s); if (r.ok) return r; } return authReach(m, b.authSrv[0]); }
function isAuthServer(m) { const b = J(m).base; return !!(b.authSrv && b.authSrv[0] === hn(m)); }
jdef("base", "jbsadduser", (x, a) => {
  const m = x.m; const nr = needRoot(x, "jbsadduser"); if (nr) return nr;
  if (!isAuthServer(m)) return E("このホストは認証サーバではありません。認証サーバ（jbssetusrsrv で指定したホスト）で実行します");
  if (!J(m).base.run) return E("認証サーバに接続できません（JP1/Base が起動していません。jbs_start で起動します）");
  const pi = a.indexOf("-p"); const pw = pi >= 0 ? a[pi + 1] : null; const pos = a.filter((v, i) => !v.startsWith("-") && a[i - 1] !== "-p"); const u = (pos[0] || "").toLowerCase();
  if (!u) return E("使用法: jbsadduser [-p パスワード] JP1ユーザー名");
  if (!/^[a-z0-9_]{1,31}$/.test(u)) return E("JP1 ユーザー名は 1〜31 文字の英数字で指定します");
  if (J(m).base.users[u]) return E(`JP1 ユーザー ${u} はすでに登録されています`);
  const done = (p) => { if ((p || "").length < 6) return E("パスワードは 6 文字以上にします"); J(m).base.users[u] = { pw: p }; return R(`JP1 ユーザー ${u} を登録しました。\n`); };
  if (pw) return done(pw);
  return { o: "", c: 0, prompt: { text: "Password:", secret: true, fn: (p1) => ({ o: "", c: 0, prompt: { text: "Re-enter:", secret: true, fn: (p2) => (p1 !== p2 ? E("パスワードが一致しません。もう一度 jbsadduser を実行します") : done(p1)) } }) } };
});
jdef("base", "jbsrmuser", (x, a) => { const m = x.m; if (!isAuthServer(m)) return E("認証サーバで実行します"); const u = (a.filter((v) => !v.startsWith("-"))[0] || "").toLowerCase(); if (!J(m).base.users[u]) return E(`JP1 ユーザー ${u} は登録されていません`); delete J(m).base.users[u]; return R(`JP1 ユーザー ${u} を削除しました。\n`); });
jdef("base", "jbslistuser", (x) => { const m = x.m; if (!isAuthServer(m)) return E("認証サーバで実行します"); const us = Object.keys(J(m).base.users); return R(us.length ? us.join("\n") + "\n" : "（JP1 ユーザーは登録されていません）\n"); });
jdef("base", "jbschgpasswd", (x, a) => { const m = x.m; const u = (a.filter((v) => !v.startsWith("-"))[0] || "").toLowerCase(); if (!isAuthServer(m) || !J(m).base.users[u]) return E("認証サーバで、登録済みの JP1 ユーザーを指定します"); return { o: "", c: 0, prompt: { text: "New Password:", secret: true, fn: (p) => { J(m).base.users[u].pw = p; return R("パスワードを変更しました。\n"); } } }; });
const LEVELS = ["JP1_AJS_Admin", "JP1_AJS_Manager", "JP1_AJS_User", "JP1_AJS_Operator", "JP1_AJS_Guest", "JP1_Console_Admin", "JP1_Console_Operator", "JP1_Console_User", "JP1_PFM_Admin", "JP1_PFM_Operator"];
function parseUserLevel(t) {
  const acl = {}, err = [];
  t.split("\n").forEach((l, i) => { l = l.replace(/#.*/, "").trim(); if (!l) return; const mm = l.match(/^([A-Za-z0-9_]+):([^=]+)=(.+)$/); if (!mm) { err.push(`${i + 1} 行目: 書式が正しくありません「${l}」`); return; } const lv = mm[3].split(",").map((s) => s.trim()).filter(Boolean); const bad = lv.filter((v) => !LEVELS.includes(v)); if (bad.length) { err.push(`${i + 1} 行目: 権限レベル ${bad.join(",")} はありません`); return; } const u = mm[1].toLowerCase(); (acl[u] = acl[u] || {})[mm[2].trim()] = [...new Set([...((acl[u] || {})[mm[2].trim()] || []), ...lv])]; });
  return { acl, err };
}
jdef("base", "jbsaclreload", (x) => { const m = x.m; const nr = needRoot(x, "jbsaclreload"); if (nr) return nr; if (!isAuthServer(m)) return E("認証サーバで実行します"); if (!J(m).base.run) return E("JP1/Base が起動していません"); const r = parseUserLevel(readF(m, "/etc/opt/jp1base/conf/user_acl/JP1_UserLevel") || ""); if (r.err.length) return E("権限の定義に誤りがあります:\n" + r.err.join("\n")); J(m).base.acl = r.acl; const miss = Object.keys(r.acl).filter((u) => !J(m).base.users[u]); return R("操作権限の定義を反映しました。\n" + (miss.length ? `（注意：${miss.join(", ")} は JP1 ユーザーとして未登録です）\n` : "")); });
jdef("base", "jbslistacl", (x) => { const m = x.m; if (!isAuthServer(m)) return E("認証サーバで実行します"); const a = J(m).base.acl; const L = Object.entries(a).map(([u, g]) => Object.entries(g).map(([gr, lv]) => `${u}  資源グループ: ${gr}  権限: ${lv.join(",")}`).join("\n")); return R(L.length ? L.join("\n") + "\n" : "（操作権限は定義されていません）\n"); });
// 権限を持っているか（auth は認証サーバのマシン）
function hasLevel(authM, user, pfx) { const g = J(authM).base.acl[user] || {}; return Object.values(g).flat().some((l) => l.startsWith(pfx)); }
function levelsOf(authM, user) { return Object.values(J(authM).base.acl[user] || {}).flat(); }
function jp1Login(m, user, pw) {
  const a = authServerOf(m); if (!a.ok) return { ok: false, e: a.e };
  const u = J(a.sm).base.users[(user || "").toLowerCase()];
  if (!u || u.pw !== pw) return { ok: false, e: "JP1 ユーザー名またはパスワードが正しくありません" };
  return { ok: true, auth: a.sm, user: user.toLowerCase() };
}

// ---- ユーザーマッピング ----
function parseUmap(t) { const L = [], err = []; t.split("\n").forEach((l, i) => { l = l.replace(/#.*/, "").trim(); if (!l) return; const f = l.split(":"); if (f.length < 3 || !f[0] || !f[1] || !f[2]) { err.push(`${i + 1} 行目: 書式が正しくありません「${l}」`); return; } L.push({ jp1: f[0].toLowerCase(), host: f[1], os: f.slice(2).filter(Boolean) }); }); return { L, err }; }
jdef("base", "jbsmkumap", (x) => { const m = x.m; const nr = needRoot(x, "jbsmkumap"); if (nr) return nr; if (!J(m).base.run) return E("JP1/Base が起動していません（jbs_start で起動します）"); const r = parseUmap(readF(m, "/etc/opt/jp1base/conf/user_acl/jp1BsUmap.conf") || ""); if (r.err.length) return E(r.err.join("\n")); const bad = r.L.flatMap((e) => e.os).filter((u) => !m.users[u]); if (bad.length) return E(`OS ユーザー ${[...new Set(bad)].join(", ")} がこのホストにありません（useradd で作るか、正しい OS ユーザー名にします）`); J(m).base.umap = r.L; J(m).base.umapLoaded = true; return R(`ユーザーマッピングを ${r.L.length} 件登録しました。\n`); });
jdef("base", "jbsgetumap", (x) => { const L = J(x.m).base.umap; return R(L.length ? L.map((e) => `${e.jp1}:${e.host}:${e.os.join(":")}`).join("\n") + "\n" : "（ユーザーマッピングは登録されていません）\n"); });
jdef("base", "jbsrmumap", (x, a) => { const u = (a.filter((v) => !v.startsWith("-"))[0] || "").toLowerCase(); J(x.m).base.umap = J(x.m).base.umap.filter((e) => e.jp1 !== u); return R(""); });
// JP1 ユーザーが、要求元ホストから来たときに使う OS ユーザー
function mapUser(m, jp1user, fromHost) {
  if (!has(m, "base")) return { ok: false, e: "JP1/Base がインストールされていません" };
  const e = J(m).base.umap.find((q) => q.jp1 === jp1user && (q.host === "*" || q.host === fromHost));
  if (!e) return { ok: false, e: `ユーザーマッピングが定義されていません（JP1 ユーザー ${jp1user}、要求元 ${fromHost}）` };
  const os = e.os[0]; if (!m.users[os]) return { ok: false, e: `マッピング先の OS ユーザー ${os} がありません` };
  return { ok: true, os };
}

// ---- JP1 イベント ----
const SEVS = ["Emergency", "Alert", "Critical", "Error", "Warning", "Notice", "Information", "Debug"];
const SEVJ = { Emergency: "緊急", Alert: "警戒", Critical: "致命的", Error: "エラー", Warning: "警告", Notice: "通知", Information: "情報", Debug: "デバッグ" };
function registerEvent(m, ev) {
  const b = J(m).base; if (!has(m, "base") || !b.run) return false;
  const e = { seq: ++b.seq, at: ev.at || S.clock, arv: S.clock, host: ev.host || hn(m), user: ev.user || "root", id: ev.id, sev: ev.sev || "Information", msg: ev.msg || "", prod: ev.prod || "", attr: ev.attr || {}, st: "未対処", fwdFrom: ev.fwdFrom || null };
  b.evdb.push(e); if (b.evdb.length > 400) b.evdb.splice(0, b.evdb.length - 400);
  if (!ev.fwdFrom) forwardEvent(m, e);
  if (typeof imOnEvent === "function" && J(m).im) imOnEvent(m, e);
  return true;
}
function parseForward(t) {
  const L = [], err = []; let cur = null;
  t.split("\n").forEach((raw, i) => { const l = raw.replace(/#.*/, "").trim(); if (!l) return; if (l === "to-upper" || l === "to-lower" || l === "to") { cur = { hosts: [], cond: [] }; return; } if (l === "end-to") { if (cur) { if (!cur.hosts.length) err.push(`${i + 1} 行目: 転送先ホストがありません`); L.push(cur); } cur = null; return; } if (!cur) { err.push(`${i + 1} 行目: to-upper 〜 end-to の外に書かれています「${l}」`); return; } if (/^[EB]\.[A-Z_]+/.test(l)) cur.cond.push(l); else cur.hosts.push(l); });
  if (cur) err.push("end-to がありません");
  return { L, err };
}
function condMatch(conds, e) {
  return conds.every((c) => { const mm = c.match(/^([EB])\.([A-Z_]+)\s+(IN|=|BEGIN|SUBSTR)\s+(.+)$/i); if (!mm) return true; const k = mm[2], op = mm[3].toUpperCase(), vals = mm[4].trim().split(/\s+/); const v = k === "SEVERITY" ? e.sev : k === "ID" ? e.id : k === "MESSAGE" ? e.msg : k === "SOURCESERVER" ? e.host : e.attr[k] || ""; if (op === "IN" || op === "=") return vals.some((q) => q.toLowerCase() === String(v).toLowerCase() || (k === "ID" && parseInt(q, 16) === parseInt(v, 16))); if (op === "SUBSTR") return String(v).includes(mm[4].trim()); return String(v).startsWith(vals[0]); });
}
function forwardEvent(m, e) {
  for (const f of J(m).base.fwd) { if (!condMatch(f.cond, e)) continue; for (const h of f.hosts) { if (h === hn(m)) continue; if (!deliver(m, h, e)) J(m).base.fwdq.push({ to: h, e }); } }
}
function deliver(m, h, e) {
  const c = tcpConnect(m, h, 20098); if (!c.ok) return false;
  return registerEvent(c.dst, { ...e, fwdFrom: hn(m) });
}
function retryForward(m) { if (!J(m).base.run) return; const q = J(m).base.fwdq; J(m).base.fwdq = []; for (const it of q) if (!deliver(m, it.to, it.e)) J(m).base.fwdq.push(it); if (J(m).base.fwdq.length > 200) J(m).base.fwdq.splice(0, J(m).base.fwdq.length - 200); }
jdef("base", "jevreload", (x) => { const m = x.m; const nr = needRoot(x, "jevreload"); if (nr) return nr; if (!J(m).base.run) return E("イベントサービスが起動していません"); const r = parseForward(readF(m, "/etc/opt/jp1base/conf/event/servers/default/forward") || ""); if (r.err.length) return E("転送設定ファイルに誤りがあります:\n" + r.err.join("\n")); J(m).base.fwd = r.L.map((q) => ({ hosts: q.hosts, to: q.hosts.join(","), cond: q.cond })); retryForward(m); return R("転送設定を再読み込みしました。\n"); });
jdef("base", "jevsend", (x, a) => {
  const m = x.m; const gi = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const id = gi("-i"); if (!id) return E("使用法: jevsend -i イベントID [-m メッセージ] [-e SEVERITY=Error]");
  let sev = "Information"; a.forEach((v, i) => { if (a[i - 1] === "-e") { const mm = v.match(/^SEVERITY=(\w+)$/i); if (mm) sev = SEVS.find((s) => s.toLowerCase() === mm[1].toLowerCase()) || sev; } });
  if (!J(m).base.run) return E("イベントサーバに接続できません（JP1/Base が起動していません）");
  registerEvent(m, { id: id.replace(/^0x/i, "").padStart(8, "0").toUpperCase(), sev, msg: gi("-m") || "", user: x.user, prod: "jevsend" });
  return R("");
});
jdef("base", "jevexport", (x) => { const L = J(x.m).base.evdb.slice(-30); return R(L.map((e) => `${fmtT(e.arv)} ${e.host.padEnd(9)} ${e.id} ${e.sev.padEnd(11)} ${e.msg}`).join("\n") + "\n"); });
jdef("base", "jp1ping", (x, a) => { const h = a[0]; if (!h) return E("使用法: jp1ping ホスト名"); const ip = resolve(x.m, h); if (!ip || ip === "NXDOMAIN") return E(`${h} の名前を解決できません（hosts ファイルや DNS を確認します）`); const r = reach(x.m, ip); if (!r.ok) return E(`${h}(${ip}) に到達できません（${r.why}）`); return R(`${h}(${ip}) への接続確認が成功しました。\n`); });
jdef("base", "jbsgetcnf", (x) => { const m = x.m; const b = J(m).base; return R(`[JP1_DEFAULT\\JP1BASE]\n"HOSTNAME"="${hn(m)}"\n[JP1_DEFAULT\\JP1BASE\\USER_ACL]\n"PRIMARY_AUTH_SERVER"="${b.authSrv ? b.authSrv[0] : ""}"\n"SECONDARY_AUTH_SERVER"="${b.authSrv && b.authSrv[1] ? b.authSrv[1] : ""}"\n[JP1_DEFAULT\\JP1BASE\\USER_MAPPING]\n${b.umap.map((e, i) => `"MAP${i + 1}"="${e.jp1}:${e.host}:${e.os.join(":")}"`).join("\n")}\n${has(m, "ajsm") ? `[JP1_DEFAULT\\JP1AJSMANAGER\\AJSROOT1]\n"AJSSERVICENAME"="AJSROOT1"\n"AJSDBDIRECTORY"="/var/opt/jp1ajs2/database/schedule/AJSROOT1"\n` : ""}`); });
jdef("base", "jbssetcnf", (x, a) => (a[0] ? R("共通定義に登録しました。\n") : E("使用法: jbssetcnf 定義ファイル")));
jdef("base", "jbs_log.sh", (x) => R("資料採取を開始します...\n資料を /tmp/jp1base_log.tar.gz に出力しました。\n"));

// ---- ログファイルトラップ ----
function parseActdef(t) { const L = [], err = []; t.split("\n").forEach((l, i) => { l = l.trim(); if (!l || l.startsWith("#")) return; if (/^(FILETYPE|MARKSTR|HEADLINE|RETRY|REGEXP)=/.test(l)) return; const mm = l.match(/^ACTDEF=(?:\{\w+\})?<(\w+)>([0-9A-Fa-f]{1,8})\s+"(.+)"\s*$/); if (!mm) { err.push(`${i + 1} 行目: ACTDEF の書式が正しくありません「${l}」（例: ACTDEF=<Error>00000111 "ERROR"）`); return; } const sev = SEVS.find((s) => s.toLowerCase() === mm[1].toLowerCase()); if (!sev) { err.push(`${i + 1} 行目: 重大度 ${mm[1]} はありません`); return; } L.push({ sev, id: mm[2].padStart(8, "0").toUpperCase(), re: mm[3] }); }); return { L, err }; }
jdef("base", "jevlogstart", (x, a) => {
  const m = x.m; const nr = needRoot(x, "jevlogstart"); if (nr) return nr;
  const fi = a.indexOf("-f"); const act = fi >= 0 ? a[fi + 1] : null; const files = a.filter((v, i) => !v.startsWith("-") && a[i - 1] !== "-f" && a[i - 1] !== "-t");
  if (!act || !files.length) return E("使用法: jevlogstart -f 動作定義ファイル 監視するログファイル");
  if (!J(m).base.run) return E("JP1/Base（イベントサービス）が起動していません");
  const ap = normPath(m.cwd, act, home(m, x.user)); const at = readF(m, ap); if (at == null) return E(`動作定義ファイル ${act} がありません`);
  const r = parseActdef(at); if (r.err.length) return E("動作定義ファイルに誤りがあります:\n" + r.err.join("\n")); if (!r.L.length) return E("ACTDEF が 1 つもありません");
  const lp = normPath(m.cwd, files[0], home(m, x.user));
  const cur = readF(m, lp);
  const id = ++J(m).base.trapSeq;
  J(m).base.traps.push({ id, act: ap, file: lp, rules: r.L, pos: cur ? cur.split("\n").length - 1 : 0, run: true, auto: false });
  return R(`ログファイルトラップを起動しました。ID = ${id}\n`);
});
jdef("base", "jevlogstat", (x) => { const T = J(x.m).base.traps.filter((t) => t.run); return T.length ? R("ID   監視ファイル                     動作定義ファイル\n" + T.map((t) => `${String(t.id).padEnd(4)} ${t.file.padEnd(32)} ${t.act}`).join("\n") + "\n") : R("起動中のログファイルトラップはありません。\n"); });
jdef("base", "jevlogstop", (x, a) => { const i = a.indexOf("-a"); const id = i >= 0 ? +a[i + 1] : null; const T = J(x.m).base.traps; const t = T.find((q) => q.id === id && q.run); if (!t) return E("使用法: jevlogstop -a ID（ID は jevlogstat で確認します）"); t.run = false; J(x.m).base.traps = T.filter((q) => q !== t); return R(`ID ${id} のログファイルトラップを停止しました。\n`); });
function scanTraps() {
  for (const m of Object.values(S.m)) {
    if (!m.jp1 || !m.jp1.base.run) continue;
    for (const t of m.jp1.base.traps) {
      if (!t.run) continue; const c = readF(m, t.file); if (c == null) continue; const lines = c.split("\n"); if (lines[lines.length - 1] === "") lines.pop();
      if (lines.length < t.pos) t.pos = 0; // ローテートされた
      for (const l of lines.slice(t.pos)) { const r = t.rules.find((q) => { try { return new RegExp(q.re).test(l); } catch (e) { return l.includes(q.re); } }); if (r) registerEvent(m, { id: r.id, sev: r.sev, msg: l.slice(0, 200), prod: "logtrap", user: "root" }); }
      t.pos = lines.length;
    }
  }
}
